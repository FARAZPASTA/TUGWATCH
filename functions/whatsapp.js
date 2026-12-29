/* TugWatch — WhatsApp alerts (9.99.52)
   Switched on only by WHATSAPP_SETUP.command (it creates whatsapp-on.txt next to this file and stores the
   access token as the locked cloud secret WA_TOKEN). Settings come from masterConfig.whatsapp, set in
   Master controls › 📲 WhatsApp alerts: people, who gets what, time and days, Phone number ID, template.
   Each person gets one approved Utility template message:  "TugWatch alert: {{1}}". */
module.exports = function attach(exports, h) {
  const { admin, load, build, onSchedule, onCall, HttpsError, defineSecret } = h;
  const WA_TOKEN = defineSecret('WA_TOKEN');
  const OPT = { region: 'asia-south1', secrets: [WA_TOKEN], timeoutSeconds: 120, memory: '512MiB' };
  const arr = (v) => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : []).filter(Boolean);
  const CATS = { certs: 'Certificates', crew: 'Crew documents', vehicles: 'Vehicle papers', fuelmiss: 'Fuel logs missing', fuelchk: 'Fuel watch', defs: 'Open deficiencies', apps: 'Applications waiting', incidents: 'Open incidents', monthly: 'Monthly summary' };
  const clean = (s) => String(s == null ? '' : s).replace(/[\r\n\t]+/g, ' ').replace(/ {4,}/g, '   ').trim();
  const line = (i) => clean((i.who ? i.who + ': ' : '') + (i.what || (i.date ? 'log for ' + i.date : '')) + (i.n == null ? '' : i.n < 0 ? ' (expired ' + -i.n + 'd ago)' : ' (in ' + i.n + 'd)'));
  const vname = (D, id) => { const v = arr(D.vessels).find((x) => x.id === id); return v ? v.name : ''; };
  /* on the 1st of the month: one line summing up last month (the full report with Excel goes out by email) */
  function monthlyLine(D, r) {
    const ist = new Date(Date.now() + 5.5 * 3600e3); if (ist.getUTCDate() !== 1) return [];
    const t = new Date(ist); t.setUTCDate(1); t.setUTCMonth(t.getUTCMonth() - 1); const m = t.toISOString().slice(0, 7);
    const lab = t.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    const inc = arr(D.incidents).filter((x) => String(x.date || '').slice(0, 7) === m), nm = inc.filter((x) => x.sev === 'nm' || /near/i.test(x.severity || '')).length;
    const voy = arr(D.voyages).filter((x) => String(x.date || x.from || x.start || '').slice(0, 7) === m).length;
    return [{ what: lab + ': ' + voy + ' voyages · ' + (inc.length - nm) + ' incidents, ' + nm + ' near misses · ' + (r.expired || []).length + ' items expired, ' + (r.soon || []).length + ' due soon · ' + (r.defs || []).length + ' open deficiencies. Full report with Excel is in your email.' }];
  }
  function lists(D, w) {
    const ahead = Math.max(1, ...Object.values(w.rules || {}).map((r) => +(r && r.days) || 30));
    const r = build(D, Math.min(120, ahead)), all = r.expired.concat(r.soon);
    const crewRx = /^(COC|Medical|Passport|CDC) —/;
    const within = (c) => (i) => i.n == null || i.n <= (+((w.rules || {})[c] || {}).days || 30);
    return {
      certs: all.filter((i) => /certificate|insurance|endorse|survey/i.test(i.kind || '') && !crewRx.test(i.what || '')).filter(within('certs')),
      crew: all.filter((i) => crewRx.test(i.what || '')).filter(within('crew')),
      vehicles: all.filter((i) => /vehicle|rc|puc/i.test(i.kind || '') && !crewRx.test(i.what || '')).filter(within('vehicles')),
      fuelmiss: r.hsdMiss || [], fuelchk: r.fuelChk || [], defs: r.defs || [], apps: r.apps || [],
      incidents: arr(D.incidents).filter((x) => x.status !== 'Closed').map((x) => ({ who: vname(D, x.vessel), what: (x.type || 'Incident') + ' on ' + (x.date || '') + (arr(x.actions).filter((a) => !a.done).length ? ' — ' + arr(x.actions).filter((a) => !a.done).length + ' action(s) open' : '') })),
      monthly: monthlyLine(D, r)
    };
  }
  function compose(L, w, pid) {
    const parts = [];
    Object.keys(CATS).forEach((c) => {
      const rule = (w.rules || {})[c] || {}; if (!arr(rule.to).includes(pid)) return;
      const X = L[c] || []; if (!X.length) return;
      parts.push(CATS[c] + ' (' + X.length + '): ' + X.slice(0, 8).map(line).join(' • ') + (X.length > 8 ? ' • +' + (X.length - 8) + ' more in TugWatch' : ''));
    });
    let t = parts.join(' ║ '); if (t.length > 900) t = t.slice(0, 880) + '… (open TugWatch for the rest)';
    return t;
  }
  async function sendOne(w, to, text) {
    const res = await fetch('https://graph.facebook.com/v21.0/' + encodeURIComponent(w.phoneId) + '/messages', {
      method: 'POST', headers: { Authorization: 'Bearer ' + String(WA_TOKEN.value() || '').trim(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'template', template: { name: w.template || 'tugwatch_alert', language: { code: w.lang || 'en' }, components: [{ type: 'body', parameters: [{ type: 'text', text: text }] }] } })
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((j.error && (j.error.message || j.error.type)) || ('HTTP ' + res.status));
    return j;
  }
  async function run(force, onlyPid) {
    const D = await load(), w = (D.masterConfig && D.masterConfig.whatsapp) || {}, meta = admin.database().ref('tugwatch_meta/whatsapp');
    if (!w.phoneId) throw new Error('Phone number ID is not set (Master controls › WhatsApp alerts).');
    const L = lists(D, w); let sent = 0; const errs = [];
    for (const p of arr(w.people)) {
      if (onlyPid && p.id !== onlyPid) continue;
      const to = String(p.wa || '').replace(/\D/g, ''); if (to.length < 11) continue;
      let t = compose(L, w, p.id);
      if (!t) { if (onlyPid) t = 'Test from TugWatch — nothing is due for you right now ✓'; else if (w.onlyWhenSomething !== false) continue; else t = 'Nothing due today ✓'; }
      try { await sendOne(w, to, t); sent++; } catch (e) { errs.push((p.name || '?') + ': ' + e.message); }
    }
    await meta.child('lastRun').set({ at: Date.now(), sent, error: errs.join(' | ').slice(0, 400) || null, test: !!force });
    if (errs.length && !sent) throw new Error(errs.join(' | '));
    return { sent, errors: errs };
  }
  /* every hour at :05 — sends when the set time and day match, once a day */
  exports.whatsappAlerts = onSchedule({ ...OPT, schedule: '5 * * * *', timeZone: 'Asia/Kolkata' }, async () => {
    const D = await load(), w = (D.masterConfig && D.masterConfig.whatsapp) || {};
    if (!w.on || !w.phoneId) return;
    const ist = new Date(Date.now() + 5.5 * 3600e3), hr = +(String(w.time || '09:00').split(':')[0]), day = ist.getUTCDay(), today = ist.toISOString().slice(0, 10);
    if (ist.getUTCHours() !== hr || !(Array.isArray(w.days) ? w.days : w.days && typeof w.days === 'object' ? Object.values(w.days) : [1, 2, 3, 4, 5, 6]).map(Number).includes(day)   /* 0 = Sunday must not be dropped */) return;
    const meta = admin.database().ref('tugwatch_meta/whatsapp/lastDay');
    if ((await meta.once('value')).val() === today) return;
    await meta.set(today);
    await run(false);
  });
  /* Master: send now to one person (test) */
  exports.waTest = onCall(OPT, async (req) => {
    if (!req.auth) throw new HttpsError('unauthenticated', 'Please sign in again.');
    const r = (await admin.database().ref('tugwatch_roles/' + req.auth.uid).once('value')).val();
    if (!r || r.role !== 'master') throw new HttpsError('permission-denied', 'Only the Master can send a WhatsApp test.');
    try { return await run(true, req.data && req.data.personId); } catch (e) { throw new HttpsError('failed-precondition', String(e.message || e)); }
  });
};
