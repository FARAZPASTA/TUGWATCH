/* TugWatch cloud jobs
   dailyDigest  — every morning at 08:00 India time, emails the expiry summary
   monthlyReport — 1st of every month at 08:30: last month's fleet report, Excel attached
   weeklySummary — every Monday at 08:15: last week + the next 2 weeks
   mailCompose  — "✉️ Prepare email" in the app: sends a message with attachments to registered addresses only
   digestNow    — "Send … now" buttons in Master Control (Master / Admin only)
   nightlyBackup — every night at 02:30: full data copy to file storage, last 30 kept (read back and counted)
   chatMediaCleanup — every night at 03:15: Team chat photos/files older than 30 days are removed (messages stay)
   restorePoints — every 6 hours: a restore point for 🔎 Data check; e-mails the Master if a list loses records
   mfa           — two-step login codes for Master / Admin (the secret stays in the cloud)
   Apart from chatMediaCleanup (which only removes old chat files), nothing here changes your data. */
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const admin = require('firebase-admin');
const nodemailer = require('nodemailer');
const XLSX = require('xlsx');
const TWPack = require('./pack-core');
const FuelCore = require('./fuel-core');
/* db.json (written by SG_MOVE.command) points the cloud jobs at the Singapore database; without it, the original one is used */
let DB_URL = ''; try { DB_URL = String(require('./db.json').url || ''); } catch (e) {}
if (DB_URL) admin.initializeApp({ ...JSON.parse(process.env.FIREBASE_CONFIG || '{}'), databaseURL: DB_URL }); else admin.initializeApp();
const GMAIL_PASS = defineSecret('DIGEST_GMAIL_PASS');
const OPTS = { region: 'asia-south1', secrets: [GMAIL_PASS], timeoutSeconds: 120, memory: '512MiB' };

const arr = (v) => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : []).filter(Boolean);
const STATUTORY = [['registry', 'Registry Certificate'], ['survey', 'Survey Certificate'], ['fire', 'Fire Extinguisher'], ['insurance', 'H&M Insurance'], ['pi', 'P&I Insurance']];
const CRIT_DEFAULT = [['crit-hcl', 'Harbour Craft Licence'], ['crit-cbl', 'Cargo Boat Licence'], ['crit-gtl', 'GTL'], ['crit-csr', 'CSR (Continuous Synopsis Record)'], ['crit-callsign', 'Call Sign'], ['crit-itc', 'ITC'], ['crit-msl', 'Mobile Station Licence']];
const CRIT_MATCH = { 'crit-hcl': /HARBOU?R\s*CRAFT/, 'crit-cbl': /CARGO\s*BOAT/, 'crit-gtl': /\bGTL\b/, 'crit-csr': /\bCSR\b|CONTINUOUS\s*SYNOPSIS/, 'crit-callsign': /CALL\s*SIGN/, 'crit-itc': /\bITC\b|TONNAGE\s*CERT/, 'crit-msl': /MOBILE\s*STATION|SHIP\s*STATION|RADIO\s*(STATION\s*)?LICEN/ };
function folderOf(c, critKeys) {
  if (c.folder && c.folder !== 'auto') return c.folder;
  const n = String(c.name || '').toUpperCase();
  for (const k of critKeys) if (CRIT_MATCH[k] && CRIT_MATCH[k].test(n)) return k;
  if (/REGIST(RY|RATION)/.test(n)) return 'registry';
  if (/P\s*&\s*I|P AND I|PROTECTION.*INDEMNITY/.test(n)) return 'pi';
  if (/H\s*&\s*M|HULL/.test(n)) return 'insurance';
  if (/FIRE|EXTINGUISH|FFA\b/.test(n)) return 'fire';
  if (/SURVEY|LOAD\s*LINE|SAFETY CONSTRUCTION|SEAWORTH/.test(n)) return 'survey';
  return 'certs';
}
function todayIST() { return new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10); }
function daysTo(d) { const t = new Date(todayIST() + 'T00:00:00Z'), x = new Date(String(d).slice(0, 10) + 'T00:00:00Z'); return isNaN(x) ? null : Math.round((x - t) / 864e5); }
function fmt(d) { const x = new Date(String(d).slice(0, 10) + 'T00:00:00Z'); return isNaN(x) ? String(d) : x.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }); }
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

async function load() {
  const db = admin.database(), keys = ['vessels', 'certs', 'crew', 'vehicles', 'masterConfig', 'masterName', 'ndcRecords', 'portClearances', 'voyagePermissions', 'mobilisations', 'surveyApplications', 'defs', 'maint', 'certCatalog', 'alertAcks', 'voyages', 'hsd', 'bunkerReceipts', 'rhManualEntries', 'crewMovements', 'expenses', 'invoices', 'salaries', 'drydocks', 'companies', 'swachhSagar', 'safetyItems', 'incidents'];
  const snaps = await Promise.all(keys.map((k) => db.ref('tugwatch/' + k).once('value')));
  const D = {}; keys.forEach((k, i) => (D[k] = snaps[i].val())); return D;
}
function build(D, ahead) {
  const vessels = arr(D.vessels), certs = arr(D.certs), cfg = D.masterConfig || {};
  /* 9.84: same alert settings as the app — types switched off, days per type, rules for single documents */
  const ac = cfg.alertCfg || {}, baseAhead = ahead;
  ahead = Math.min(400, Math.max(ahead, ...Object.values(ac.lead || {}).map(Number).filter(Boolean), ...arr(ac.rules).map((x) => +(x && x.days) || 0)));
  const normT = (x) => String(x || '').toUpperCase().replace(/[^A-Z0-9&]+/g, ' ').trim();
  const ruleOf = (what) => { let r = null; arr(ac.rules).forEach((x) => { const n = normT(x && x.name); if (n && normT(what).indexOf(n) >= 0 && (!r || n.length > normT(r.name).length)) r = x; }); return r; };
  const keepItem = (i) => { const r = ruleOf(i.what); if (r ? r.on === false : (ac.off || {})[i.kind]) return false; const L = (r && +r.days) || +((ac.lead || {})[i.kind]) || baseAhead; return i.n < 0 || i.n <= L; };
  const offKind = (k) => !!(ac.off || {})[k];
  const crit = Array.isArray(cfg.critCats) && cfg.critCats.length ? cfg.critCats.filter((c) => c && c.key).map((c) => [c.key, c.name]) : CRIT_DEFAULT;
  const critKeys = crit.map((c) => c[0]), vname = (id) => (vessels.find((v) => v.id === id) || {}).name || '—';
  const items = [], missing = [];
  const add = (date, what, who, kind) => { if (!date) return; const n = daysTo(date); if (n === null || n > ahead) return; items.push({ date, n, what, who, kind }); };
  certs.forEach((c) => {
    if (c.expiry) {
      const n = daysTo(c.expiry), A = +c.winAfter || 0, B = +c.winBefore || 0;
      if (n !== null && n < 0 && A && -n <= A) items.push({ date: c.expiry, n: Math.max(0, A + n), what: c.name, who: vname(c.vessel), kind: 'Certificate', note: 'expired, in grace until ' + fmt(new Date(Date.parse(c.expiry) + A * 864e5).toISOString()) });
      else if (n !== null && n > ahead && B && n <= B) items.push({ date: c.expiry, n, what: c.name, who: vname(c.vessel), kind: 'Certificate', note: 'survey window open' });
      else add(c.expiry, c.name, vname(c.vessel), 'Certificate');
    } if (c.renewal && c.renewal.status === 'applied') items.forEach((i) => { if (i.what === c.name && i.who === vname(c.vessel)) i.note = 'renewal applied'; }); });
  vessels.forEach((v) => {
    const md = v.mandatoryDocs || {};
    STATUTORY.forEach(([k, label]) => { if (md[k] && md[k].expiry && !md[k].bypassed) add(md[k].expiry, label, v.name, 'Certificate'); });
    add(v.hmTo || v.insexp, 'H&M insurance cover', v.name, 'Insurance'); add(v.piExpiry, 'P&I cover', v.name, 'Insurance');
    STATUTORY.concat(crit).forEach(([k, label]) => {
      if (v.critNA && v.critNA[k]) return;
      const hasMd = md[k] && !md[k].bypassed && (md[k].data || md[k].url);
      const hasCert = certs.some((c) => c.vessel === v.id && (c.fileData || c.file) && folderOf(c, critKeys) === k);
      if (!hasMd && !hasCert) missing.push({ who: v.name, what: label });
    });
  });
  arr(D.crew).forEach((m) => [['cexp', 'COC'], ['mexp', 'Medical'], ['pexp', 'Passport'], ['cdcexp', 'CDC']].forEach(([k, l]) => add(m[k], l + ' — ' + (m.name || ''), m.vessel ? vname(m.vessel) : 'Crew', 'Crew')));
  arr(D.vehicles).forEach((v) => { const who = v.regNo || v.model || 'Vehicle'; [['rcExpiry', 'RC'], ['insExpiry', 'Insurance'], ['insuranceExpiry', 'Insurance'], ['pucExpiry', 'PUC'], ['fitExpiry', 'Fitness'], ['fitnessExpiry', 'Fitness']].forEach(([k, l]) => add(v[k], l, who, 'Vehicle')); });
  /* applications waiting (NDC / port clearance / voyage permission / survey) and validity of received ones */
  const apps = [];
  [['ndcRecords', 'NDC', 'sailDate'], ['portClearances', 'Port clearance', 'sailDate'], ['voyagePermissions', 'Voyage permission', 'voyageDate'], ['surveyApplications', 'Survey', 'surveyDate'], ['mobilisations', 'Mobilisation', 'mobDate']].forEach(([col, label, sk]) => arr(D[col]).forEach((r) => {
    const st = String(r.status || '').toUpperCase(), route = r.fromPort || r.toPort ? ' ' + (r.fromPort || '?') + ' → ' + (r.toPort || '?') : (r.surveyType ? ' ' + r.surveyType : '');
    if (st === 'APPLIED') { const w = r.appliedDate ? -daysTo(r.appliedDate) : null, s = r[sk] ? daysTo(r[sk]) : null; apps.push({ what: label + route + (r.appliedTo ? ' · ' + r.appliedTo : ''), who: vname(r.vessel), since: r.appliedDate || '', w, sail: label === 'Survey' ? null : s }); }
    else if (st === 'RECEIVED' && r.validTill) add(r.validTill, label + ' validity' + route, vname(r.vessel), label);
  }));
  /* annual endorsements (survey-type certificates) — same rule as the app */
  const cat = arr(D.certCatalog);
  const rule = (name) => { const n = String(name || '').toUpperCase().trim(); const hit = cat.find((x) => x.name && String(x.name).toUpperCase().trim() === n); if (hit) return hit; if (/\bSURVEY\b/.test(n) && /CERTIFICATE|CERT\b/.test(n)) return { years: 5, annual: true }; return {}; };
  const cutoff = new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10);
  certs.forEach((c) => {
    const r = rule(c.name); if (!r.annual || !c.issue) return;
    const done = arr(c.endorsements); let last = 0; const sch = [];
    for (let y = 1; y < (r.years || 5); y++) { const a = new Date(c.issue + 'T00:00:00Z'); a.setUTCFullYear(a.getUTCFullYear() + y); const e = done.find((x) => +x.year === y); if (e) last = Math.max(last, y); sch.push({ y, due: a.toISOString().slice(0, 10), done: !!e }); }
    const nx = sch.find((x) => !x.done && x.y > last && (last || x.due >= cutoff)); if (nx) add(nx.due, c.name + ' — annual endorsement ' + nx.y, vname(c.vessel), 'Endorsement');
  });
  /* maintenance due */
  arr(D.maint).forEach((m) => { if (m.next && !/cancel/i.test(m.status || '')) add(m.next, (m.type || 'Maintenance') + (m.desc ? ' — ' + String(m.desc).slice(0, 60) : ''), vname(m.vessel), 'Maintenance'); });
  /* Swachh Sagar monthly uploads (fuel consumption, single-use plastic) — same rule as the Alerts page */
  { const sc = cfg.swachh || {}; if (sc.on !== false) {
    const dueDay = Math.min(28, +sc.dueDay || 10), skip = sc.skip || {}, done = D.swachhSagar || {}, t0 = todayIST();
    const pad = (n) => String(n).padStart(2, '0'), prev = (ym) => { let y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1; if (m < 1) { m = 12; y--; } return y + '-' + pad(m); };
    const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const months = [prev(t0.slice(0, 7))]; const p2 = prev(months[0]); if (sc.since && p2 >= sc.since) months.unshift(p2);
    months.forEach((ym) => { const nm = +ym.slice(5) === 12 ? (+ym.slice(0, 4) + 1) + '-01' : ym.slice(0, 4) + '-' + pad(+ym.slice(5) + 1), due = nm + '-' + pad(dueDay);
      vessels.forEach((v) => { if (!v || !v.id) return; if (sc.vessels ? !sc.vessels[v.id] : (!sc.chosen || skip[v.id])) return; [['fuel', 'fuel consumption data'], ['sup', 'single-use plastic data']].forEach(([ty, label]) => {
        if (!done[v.id + '_' + ym + '_' + ty]) add(due, 'Swachh Sagar — upload ' + label + ' for ' + MON[+ym.slice(5) - 1] + ' ' + ym.slice(0, 4), v.name, 'Swachh Sagar'); }); }); });
  } }
  /* safety equipment on board (flares, SCBA, extinguishers, batteries…) expiring within the window */
  arr(D.safetyItems).forEach((it) => {
    let due = it.expiry || '';
    if (!due && it.lastDone && +it.months) { const d = new Date(it.lastDone + 'T00:00:00'); d.setMonth(d.getMonth() + +it.months); due = d.toISOString().slice(0, 10); }
    if (due) add(due, 'Safety equipment — ' + it.item + (it.qty ? ' (qty ' + it.qty + ')' : ''), vname(it.vessel), 'Safety equipment');
  });
  /* open deficiencies: critical ones, or open longer than the set days */
  const defDays = +((cfg.alertCfg || {}).defDays) || 14, defs = [];
  arr(D.defs).forEach((d) => { if (/clos|done|rectif|complete/i.test(d.status || '')) return; const age = d.date ? -daysTo(d.date) : 0, crit = /crit|high/i.test(d.sev || ''); if (crit || age >= defDays) defs.push({ what: String(d.desc || 'Deficiency').slice(0, 100), who: vname(d.vessel), age, crit }); });
  /* HSD daily log missing for yesterday (vessels that use the log) */
  /* fuel logs not received (same rule and settings as the Alerts page) + fuel checks of the last 7 days */
  const tIST = todayIST(), acked = (k) => arr(D.alertAcks).some((a) => a.id === k && (a.until === 'done' || String(a.until || '') >= tIST));
  const hsdMiss = FuelCore.missing(D.hsd || {}, vessels, cfg.fuelLog || {}, tIST, null).filter((m) => !acked(m.key)).map((m) => ({ who: m.who, date: m.date }));
  const fuelChk = (cfg.fuelCheck || {}).on === false ? [] : FuelCore.checks(D.hsd || {}, vessels, { today: tIST, lookback: 7, tolerance: +((cfg.fuelCheck || {}).tol) || 20 }).filter((c) => !acked(c.key));
  /* data health: port calls still open, NDCs with no port call (last 30 days) */
  const vnm = (id) => ((vessels.find((v) => v && v.id === id) || {}).name || id || '?');
  const d10 = (x) => String(x || '').slice(0, 10), pcs = arr(D.portCalls), used = {};
  pcs.forEach((c) => { if (c.ndcOut) used[c.ndcOut] = 1; if (c.ndcIn) used[c.ndcIn] = 1; });
  const pcOpen = pcs.filter((c) => d10(c.arrival || c.arrDate || c.date) && !d10(c.departure || c.depDate) && d10(c.arrival || c.arrDate || c.date) <= tIST).map((c) => ({ who: vnm(c.vessel), port: c.port || '', since: d10(c.arrival || c.arrDate || c.date), n: -daysTo(d10(c.arrival || c.arrDate || c.date)) })).sort((a, b) => b.n - a.n);
  const ndcLoose = arr(D.ndcRecords).filter((r) => { const d = d10(r.sailDate || r.issueDate || r.date); return d && !used[r.id] && daysTo(d) >= -30 && daysTo(d) <= 0; }).map((r) => ({ who: vnm(r.vessel), no: r.ndcNo || '', route: (r.fromPort || '?') + ' → ' + (r.toPort || '?'), date: d10(r.sailDate || r.issueDate || r.date) }));
  /* received in the last day (good news) */
  const got = [];
  [['ndcRecords', 'NDC', 'ndcNo'], ['portClearances', 'Port clearance', 'pcNo'], ['voyagePermissions', 'Voyage permission', 'permNo'], ['surveyApplications', 'Survey', '']].forEach(([col, label, no]) => arr(D[col]).forEach((r) => {
    if (/RECEIVED|COMPLETED|APPROVED/i.test(r.status || '') && r._ts && Date.now() - Date.parse(r._ts) < 26 * 3600e3) got.push({ what: label + ' ' + String(r.status).toLowerCase() + (r.fromPort || r.toPort ? ' ' + (r.fromPort || '?') + ' → ' + (r.toPort || '?') : '') + (no && r[no] ? ' · No. ' + r[no] : ''), who: vname(r.vessel) });
  }));
  /* the same item can come from two places (vessel record and certificate): keep one */
  const seen = {}, uniq = items.filter((i) => { const key = i.who + '|' + i.what.toUpperCase() + '|' + i.date; if (seen[key]) return false; seen[key] = 1; return true; }).sort((a, b) => a.n - b.n);
  /* snoozed / marked handled on the Alerts page: same vessel + same date + same name */
  const today = todayIST(), acks = arr(D.alertAcks).filter((a) => a.until === 'done' || String(a.until || '') >= today);
  const snoozed = (i) => acks.some((a) => a.who === i.who && a.what && (String(a.what).toUpperCase().indexOf(String(i.what).toUpperCase()) >= 0 || String(i.what).toUpperCase().indexOf(String(a.what).toUpperCase().replace(/ (EXPIRES|EXPIRED|DUE).*$/, '')) >= 0));
  const live = uniq.filter((i) => !snoozed(i)).filter(keepItem);
  const apps2 = apps.filter((x) => !Object.keys(ac.off || {}).some((k) => ac.off[k] && String(x.what || '').indexOf(k) === 0));
  return { expired: live.filter((i) => i.n < 0), soon: live.filter((i) => i.n >= 0), missing: offKind('Missing document') ? [] : missing, apps: apps2, defs: offKind('Deficiency') ? [] : defs, got, hsdMiss, fuelChk, pcOpen, ndcLoose, snoozedCount: uniq.length - uniq.filter((i) => !snoozed(i)).length };
}
function html(r, ahead, company) {
  const row = (i, bad) => `<tr><td style="padding:6px 8px;border-bottom:1px solid #eee"><b>${esc(i.what)}</b>${i.note ? ' <span style="color:#2563eb">(' + esc(i.note) + ')</span>' : ''}</td><td style="padding:6px 8px;border-bottom:1px solid #eee">${esc(i.who)}</td><td style="padding:6px 8px;border-bottom:1px solid #eee;white-space:nowrap">${fmt(i.date)}</td><td style="padding:6px 8px;border-bottom:1px solid #eee;white-space:nowrap;color:${bad ? '#b91c1c' : i.n <= 7 ? '#c2410c' : '#334155'};font-weight:700">${bad ? 'Expired ' + -i.n + ' d ago' : i.n === 0 ? 'Today' : i.n + ' days'}</td></tr>`;
  const table = (title, list, bad, color) => list.length ? `<h3 style="margin:18px 0 6px;color:${color}">${title} (${list.length})</h3><table style="border-collapse:collapse;width:100%;font-size:13px"><tr style="text-align:left;color:#64748b;font-size:11px"><th style="padding:4px 8px">Item</th><th style="padding:4px 8px">Vessel / who</th><th style="padding:4px 8px">Date</th><th style="padding:4px 8px"></th></tr>${list.map((i) => row(i, bad)).join('')}</table>` : '';
  const byV = {}; r.missing.forEach((m) => (byV[m.who] = byV[m.who] || []).push(m.what));
  const miss = r.missing.length ? `<h3 style="margin:18px 0 6px;color:#be123c">Missing certificates / licences (${r.missing.length})</h3><table style="border-collapse:collapse;width:100%;font-size:13px">${Object.keys(byV).map((v) => `<tr><td style="padding:6px 8px;border-bottom:1px solid #eee;font-weight:700;white-space:nowrap;vertical-align:top">${esc(v)}</td><td style="padding:6px 8px;border-bottom:1px solid #eee">${byV[v].map(esc).join(' · ')}</td></tr>`).join('')}</table><div style="font-size:11px;color:#64748b;margin-top:4px">If a vessel does not need one, open that folder in TugWatch and click “Not applicable”.</div>` : '';
  const apps = (r.apps || []).length ? `<h3 style="margin:18px 0 6px;color:#7c3aed">Applications waiting (${r.apps.length})</h3><table style="border-collapse:collapse;width:100%;font-size:13px">${r.apps.map((a) => `<tr><td style="padding:6px 8px;border-bottom:1px solid #eee"><b>${esc(a.what)}</b></td><td style="padding:6px 8px;border-bottom:1px solid #eee">${esc(a.who)}</td><td style="padding:6px 8px;border-bottom:1px solid #eee;white-space:nowrap">applied ${a.since ? fmt(a.since) : '—'}${a.w != null ? ' · ' + a.w + ' d waiting' : ''}</td><td style="padding:6px 8px;border-bottom:1px solid #eee;white-space:nowrap;font-weight:700;color:${a.sail != null && a.sail <= 2 ? '#b91c1c' : '#334155'}">${a.sail != null ? (a.sail < 0 ? 'sailed ' + -a.sail + ' d ago' : a.sail === 0 ? 'sailing TODAY' : 'sailing in ' + a.sail + ' d') : ''}</td></tr>`).join('')}</table>` : '';
  const td = 'padding:6px 8px;border-bottom:1px solid #eee';
  const defsH = (r.defs || []).length ? `<h3 style="margin:18px 0 6px;color:#b45309">Open deficiencies (${r.defs.length})</h3><table style="border-collapse:collapse;width:100%;font-size:13px">${r.defs.map((d) => `<tr><td style="${td}"><b>${d.crit ? '⚠ ' : ''}${esc(d.what)}</b></td><td style="${td}">${esc(d.who)}</td><td style="${td};white-space:nowrap">open ${d.age} d</td></tr>`).join('')}</table>` : '';
  const gotH = (r.got || []).length ? `<h3 style="margin:18px 0 6px;color:#15803d">Received since yesterday (${r.got.length})</h3><table style="border-collapse:collapse;width:100%;font-size:13px">${r.got.map((g) => `<tr><td style="${td}"><b>✅ ${esc(g.what)}</b></td><td style="${td}">${esc(g.who)}</td></tr>`).join('')}</table>` : '';
  const hsdH = (r.hsdMiss || []).length ? `<h3 style="margin:18px 0 6px;color:#b45309">HSD daily log missing (${r.hsdMiss.length})</h3><p style="font-size:13px;margin:4px 0">${r.hsdMiss.map((m) => esc(m.who) + ' — ' + fmt(m.date)).join('<br>')}</p>` : '';
  const chkH = (r.fuelChk || []).length ? `<h3 style="margin:18px 0 6px;color:#be123c">⛽ Fuel checks — last 7 days (${r.fuelChk.length})</h3><table style="border-collapse:collapse;width:100%;font-size:13px">${r.fuelChk.map((c) => `<tr><td style="${td};width:120px"><b>${esc(c.who)}</b></td><td style="${td}">${esc(c.what)}</td></tr>`).join('')}</table>` : '';
  const pcH = (r.pcOpen || []).length ? `<h3 style="margin:18px 0 6px;color:#0369a1">⚓ Port calls still open (${r.pcOpen.length})</h3><p style="font-size:13px;margin:4px 0">${r.pcOpen.map((p) => `<b>${p.who}</b> at ${p.port || '?'} since ${fmt(p.since)} (${p.n} d)`).join('<br>')}</p><p style="font-size:12px;color:#64748b">If the boat has left, enter the departure in Port calls.</p>` : '';
  const ndcH = (r.ndcLoose || []).length ? `<h3 style="margin:18px 0 6px;color:#0369a1">📄 NDCs not joined to a port call (${r.ndcLoose.length})</h3><p style="font-size:13px;margin:4px 0">${r.ndcLoose.map((n) => `<b>${n.who}</b> ${n.no} ${n.route} · ${fmt(n.date)}`).join('<br>')}</p>` : '';
  const snz = r.snoozedCount ? `<p style="font-size:12px;color:#64748b">${r.snoozedCount} item(s) snoozed or marked handled in TugWatch are not listed.</p>` : '';
  const none = !r.expired.length && !r.soon.length && !r.missing.length && !(r.apps || []).length && !(r.defs || []).length ? `<p style="font-size:14px">✅ Nothing expired, nothing due in the next ${ahead} days, nothing missing.</p>` : '';
  return `<div style="font-family:system-ui,Segoe UI,Arial,sans-serif;max-width:720px;color:#0f172a"><div style="background:#0B2545;color:#fff;padding:14px 18px;border-radius:10px 10px 0 0"><b style="font-size:16px">TugWatch — daily alerts</b><div style="font-size:12px;opacity:.8">${esc(company || '')} · ${fmt(todayIST())}</div></div><div style="border:1px solid #e2e8f0;border-top:none;padding:6px 18px 18px;border-radius:0 0 10px 10px">${none}${table('Expired', r.expired, true, '#b91c1c')}${apps}${gotH}${table('Due in the next ' + ahead + ' days', r.soon, false, '#c2410c')}${miss}${hsdH}${pcH}${ndcH}${chkH}${defsH}${snz}<p style="margin-top:18px"><a href="https://tugwatch.saarvin.in" style="background:#1877f2;color:#fff;padding:9px 14px;border-radius:8px;text-decoration:none;font-weight:700">Open TugWatch</a></p><div style="font-size:11px;color:#94a3b8">Sent automatically every morning. Change who receives it in Master Control › Daily expiry email.</div></div></div>`;
}
async function send(force, onlyTo) {
  const D = await load(), cfg = (D.masterConfig && D.masterConfig.digest) || {};
  const meta = admin.database().ref('tugwatch_meta/digest');
  if (!force && cfg.on === false) { await meta.update({ skipped: Date.now(), why: 'turned off' }); return { sent: false, why: 'turned off' }; }
  const from = String(cfg.from || '').trim(), to = onlyTo ? [onlyTo] : arr(cfg.emails).map((e) => String(e).trim()).filter((e) => /@/.test(e));
  if (!from || !to.length) { await meta.update({ error: 'Sender or recipients not set', at: Date.now() }); throw new Error('Set the sender email and at least one recipient in Master Control › Daily expiry email.'); }
  const ahead = Math.min(120, Math.max(1, +cfg.days || 30)), r = build(D, ahead);
  if (!force && cfg.onlyWhenNeeded && !r.expired.length && !r.soon.filter((i) => i.n <= 7 || i.n === 15 || i.n === 30).length && !r.missing.length && !(r.apps || []).length && !(r.defs || []).filter((d) => d.crit).length && !(r.got || []).length) { await meta.update({ skipped: Date.now(), why: 'nothing urgent' }); return { sent: false, why: 'nothing urgent' }; }
  const subj = `TugWatch: ${r.expired.length ? r.expired.length + ' expired, ' : ''}${r.soon.length} due in ${ahead} days${r.apps.length ? ', ' + r.apps.length + ' applications waiting' : ''}${r.missing.length ? ', ' + r.missing.length + ' missing' : ''}`;
  /* Gmail (app password) or any mailbox by its outgoing server — Titan, GoDaddy, Zoho, Outlook… */
  const pw = String(GMAIL_PASS.value() || '').trim(), host = String(cfg.smtpHost || '').trim(), port = +cfg.smtpPort || 465;
  const tx = host
    ? nodemailer.createTransport({ host, port, secure: port === 465, requireTLS: port !== 465, auth: { user: from, pass: pw } })
    : nodemailer.createTransport({ service: 'gmail', auth: { user: from, pass: pw.replace(/\s+/g, '') } });
  await tx.sendMail({ from: `TugWatch <${from}>`, to: to.join(', '), subject: subj, html: html(r, ahead, D.masterName) });
  await meta.set({ at: Date.now(), ok: true, to: to.length, expired: r.expired.length, soon: r.soon.length, missing: r.missing.length, test: !!force });
  return { sent: true, to: to.length, expired: r.expired.length, soon: r.soon.length, missing: r.missing.length };
}
function mailer(cfg) {
  const from = String(cfg.from || '').trim(), pw = String(GMAIL_PASS.value() || '').trim(), host = String(cfg.smtpHost || '').trim(), port = +cfg.smtpPort || 465;
  return host ? nodemailer.createTransport({ host, port, secure: port === 465, requireTLS: port !== 465, auth: { user: from, pass: pw } })
    : nodemailer.createTransport({ service: 'gmail', auth: { user: from, pass: pw.replace(/\s+/g, '') } });
}
function recipients(cfg, onlyTo) {
  const from = String(cfg.from || '').trim(), to = onlyTo ? [onlyTo] : arr(cfg.emails).map((e) => String(e).trim()).filter((e) => /@/.test(e));
  if (!from || !to.length) throw new Error('Set the sender email and at least one recipient in Master Control › Daily alerts email.');
  return { from, to };
}
async function sendMonthly(force, onlyTo, month) {
  const D = await load(), cfg = (D.masterConfig && D.masterConfig.digest) || {}, meta = admin.database().ref('tugwatch_meta/monthly');
  if (!force && (cfg.on === false || cfg.monthly === false)) { await meta.update({ skipped: Date.now(), why: 'turned off' }); return { sent: false, why: 'turned off' }; }
  const { from, to } = recipients(cfg, onlyTo);
  const t = new Date(Date.now() + 5.5 * 3600e3); t.setUTCDate(1); t.setUTCMonth(t.getUTCMonth() - 1);
  const m = month || t.toISOString().slice(0, 7), co = (arr(D.companies)[0] || {}).name || D.masterName || '';
  const P = TWPack.monthly(D, m, { today: todayIST(), company: co });
  const wb = XLSX.utils.book_new(), used = {};
  P.sheets.forEach((sh) => { let n = String(sh.name).replace(/[\\/?*[\]:]/g, ' ').slice(0, 28), k = 2; const base = n; while (used[n.toLowerCase()]) n = base.slice(0, 25) + ' ' + k++; used[n.toLowerCase()] = 1; const ws = XLSX.utils.aoa_to_sheet(sh.rows); ws['!cols'] = (sh.rows[3] || sh.rows[0] || []).map(() => ({ wch: 18 })); XLSX.utils.book_append_sheet(wb, ws, n); });
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  await mailer(cfg).sendMail({ from: `TugWatch <${from}>`, to: to.join(', '), subject: `TugWatch monthly report — ${P.range.label}`, html: TWPack.monthlyHtml(P, co), attachments: [{ filename: `TugWatch_Monthly_${m}.xlsx`, content: buf }] });
  await meta.set({ at: Date.now(), ok: true, to: to.length, month: m, test: !!force });
  return { sent: true, to: to.length, month: m };
}
async function sendWeekly(force, onlyTo) {
  const D = await load(), cfg = (D.masterConfig && D.masterConfig.digest) || {}, meta = admin.database().ref('tugwatch_meta/weekly');
  if (!force && (cfg.on === false || cfg.weekly === false)) { await meta.update({ skipped: Date.now(), why: 'turned off' }); return { sent: false, why: 'turned off' }; }
  const { from, to } = recipients(cfg, onlyTo), co = (arr(D.companies)[0] || {}).name || D.masterName || '';
  const W = TWPack.weekly(D, todayIST(), {});
  await mailer(cfg).sendMail({ from: `TugWatch <${from}>`, to: to.join(', '), subject: `TugWatch weekly summary — ${TWPack.fmt(W.from)} to ${TWPack.fmt(W.to)}`, html: TWPack.weeklyHtml(W, co) });
  await meta.set({ at: Date.now(), ok: true, to: to.length, test: !!force });
  return { sent: true, to: to.length };
}
const BIG = { ...OPTS, timeoutSeconds: 300, memory: '1GiB' };
exports.monthlyReport = onSchedule({ ...BIG, schedule: '30 8 1 * *', timeZone: 'Asia/Kolkata' }, async () => {
  try { await sendMonthly(false); } catch (e) { await admin.database().ref('tugwatch_meta/monthly').update({ error: String(e.message || e), at: Date.now(), ok: false }); throw e; }
});
exports.weeklySummary = onSchedule({ ...OPTS, schedule: '15 8 * * 1', timeZone: 'Asia/Kolkata' }, async () => {
  try { await sendWeekly(false); } catch (e) { await admin.database().ref('tugwatch_meta/weekly').update({ error: String(e.message || e), at: Date.now(), ok: false }); throw e; }
});
/* ✉️ Prepare email: only to addresses registered in TugWatch (team members, the master, daily-email list) */
async function registeredEmails() {
  const db = admin.database(), keys = ['masterEmail', 'users', 'dynamicAdmins', 'officeStaff', 'masterConfig'];
  const v = await Promise.all(keys.map((k) => db.ref('tugwatch/' + k).once('value').then((x) => x.val())));
  const out = new Set(), addE = (e) => { e = String(e || '').trim().toLowerCase(); if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) out.add(e); };
  addE(v[0]); [v[1], v[2], v[3]].forEach((l) => arr(l).forEach((u) => addE(u.email)));
  const dg = (v[4] && v[4].digest) || {}; arr(dg.emails).forEach(addE); addE(dg.from);
  return { list: out, cfg: dg };
}
const MAX_ATTACH = 22 * 1024 * 1024;
exports.mailCompose = onCall({ ...BIG, timeoutSeconds: 300 }, async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Please sign in again.');
  const role = (await admin.database().ref('tugwatch_roles/' + req.auth.uid).once('value')).val();
  if (!role) throw new HttpsError('permission-denied', 'Your account is not allowed to send email from TugWatch.');
  const d = req.data || {}, R = await registeredEmails();
  const to = arr(d.to).map((e) => String(e).trim().toLowerCase()).filter(Boolean);
  if (!to.length) throw new HttpsError('invalid-argument', 'Choose at least one address.');
  const bad = to.filter((e) => !R.list.has(e));
  if (bad.length) throw new HttpsError('permission-denied', 'Only registered TugWatch addresses can receive this. Not registered: ' + bad.join(', '));
  if (!R.cfg.from) throw new HttpsError('failed-precondition', 'Set up the sending mailbox first (Master Governance › Security › Daily alerts email).');
  const files = arr(d.files).slice(0, 60), attachments = [], links = [];
  let total = 0;
  for (const f of files) {
    const name = String(f.name || 'file').replace(/[\\/:*?"<>|]/g, '-').slice(0, 120);
    try {
      let buf;
      if (/^data:/.test(f.data || '')) buf = Buffer.from(String(f.data).split(',')[1] || '', 'base64');
      else if (/^https:\/\/(firebasestorage\.googleapis\.com|storage\.googleapis\.com)\/.*tugwatch/.test(f.url || '')) { const r = await fetch(String(f.url).split('#')[0]); if (!r.ok) throw new Error('HTTP ' + r.status); buf = Buffer.from(await r.arrayBuffer()); }
      else { links.push({ name, url: '', why: 'not a TugWatch file' }); continue; }
      if (total + buf.length > MAX_ATTACH) { links.push({ name, url: f.url || '', why: 'too large to attach' }); continue; }
      total += buf.length; attachments.push({ filename: name, content: buf });
    } catch (e) { links.push({ name, url: f.url || '', why: 'could not be read' }); }
  }
  const esc2 = (x) => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const who = String(d.byName || role.name || role.username || 'TugWatch user');
  const body = '<div style="font-family:system-ui,Segoe UI,Arial,sans-serif;font-size:14px;color:#0f172a;white-space:pre-wrap">' + esc2(d.body || '') + '</div>'
    + (links.length ? '<p style="font-size:13px;margin-top:16px"><b>Not attached (open the link):</b><br>' + links.map((l) => esc2(l.name) + ' — ' + esc2(l.why) + (l.url ? ' — <a href="' + esc2(l.url) + '">open</a>' : '')).join('<br>') + '</p>' : '')
    + '<p style="font-size:11px;color:#94a3b8;margin-top:18px">Prepared in TugWatch by ' + esc2(who) + '</p>';
  await mailer(R.cfg).sendMail({ from: `TugWatch <${R.cfg.from}>`, to: to.join(', '), replyTo: d.replyTo && R.list.has(String(d.replyTo).toLowerCase()) ? d.replyTo : undefined, subject: String(d.subject || 'From TugWatch').slice(0, 200), html: body, attachments });
  await admin.database().ref('tugwatch_meta/mails').push({ at: Date.now(), by: who, to: to.join(', '), subject: String(d.subject || '').slice(0, 200), files: attachments.length, links: links.length, bytes: total });
  return { sent: true, to: to.length, attached: attachments.length, linked: links.length, bytes: total };
});

/* ═══ 9.79 — phone notifications (Web Push) ═══
   Keys are made by the cloud the first time (private key in tugwatch_server — closed to every app user; public key in
   tugwatch_meta/pushKey). Each phone / computer that switches notifications on stores its subscription under
   tugwatch_meta/push/<USER>/<id> = { sub, role, dev, at }. "notify" (called by TugWatch after a chat message, a task,
   an approval request…) sends to the people named; dead subscriptions are removed. */
const webpush = require('web-push');
async function vapid() {
  const db = admin.database(), ref = db.ref('tugwatch_server/vapid');
  let v = (await ref.once('value')).val();
  if (!v || !v.publicKey) { v = webpush.generateVAPIDKeys(); await ref.set(v); }
  await db.ref('tugwatch_meta/pushKey').set(v.publicKey);
  return v;
}
async function pushTo(target, payload, exceptUser) {
  const db = admin.database(), v = await vapid();
  webpush.setVapidDetails('mailto:noreply@saarvin.in', v.publicKey, v.privateKey);
  const all = (await db.ref('tugwatch_meta/push').once('value')).val() || {};
  const U = (x) => String(x || '').toUpperCase().replace(/[.#$\/\[\]]/g, '_');
  const want = (user, s) => {
    if (U(user) === U(exceptUser)) return false;
    if (target === 'ALL') return true;
    if (target === 'BOSSES') return s && (s.role === 'master' || s.role === 'admin');
    return Array.isArray(target) && target.map(U).indexOf(U(user)) >= 0;
  };
  const body = JSON.stringify({ title: String(payload.title || 'TugWatch').slice(0, 80), body: String(payload.body || '').slice(0, 220), url: String(payload.url || '/').slice(0, 200), tag: String(payload.tag || '').slice(0, 60) });
  let sent = 0, gone = 0; const jobs = [];
  Object.keys(all).forEach((user) => Object.keys(all[user] || {}).forEach((id) => {
    const s = all[user][id]; if (!s || !s.sub || !s.sub.endpoint || !want(user, s)) return;
    jobs.push(webpush.sendNotification(s.sub, body, { TTL: 86400, urgency: payload.urgent ? 'high' : 'normal' })
      .then(() => { sent++; })
      .catch((e) => { if (e && (e.statusCode === 404 || e.statusCode === 410)) { gone++; return db.ref('tugwatch_meta/push/' + user + '/' + id).remove(); } }));
  }));
  await Promise.all(jobs);
  return { sent, gone };
}
exports.pushKey = onCall({ region: 'asia-south1', timeoutSeconds: 30, memory: '256MiB' }, async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Please sign in again.');
  const r = (await admin.database().ref('tugwatch_roles/' + req.auth.uid).once('value')).val(); if (!r || !r.role) throw new HttpsError('permission-denied', 'No access.');
  return { key: (await vapid()).publicKey };
});
exports.notify = onCall({ region: 'asia-south1', timeoutSeconds: 60, memory: '256MiB' }, async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Please sign in again.');
  const r = (await admin.database().ref('tugwatch_roles/' + req.auth.uid).once('value')).val(); if (!r || !r.role) throw new HttpsError('permission-denied', 'No access.');
  const d = req.data || {}; let to = d.to;
  if (to !== 'ALL' && to !== 'BOSSES') to = (Array.isArray(to) ? to : [to]).filter(Boolean).slice(0, 60);
  if (d.test) return await pushTo([d.me], { title: 'TugWatch', body: '🔔 Notifications are working on this device.', url: '/', tag: 'test' }, null);
  return await pushTo(to, d, d.me);
});
exports.dailyDigest = onSchedule({ ...OPTS, schedule: '0 8 * * *', timeZone: 'Asia/Kolkata' }, async () => {
  try { await send(false); } catch (e) { await admin.database().ref('tugwatch_meta/digest').update({ error: String(e.message || e), at: Date.now(), ok: false }); throw e; }
  finally {
    /* 9.79: the same morning summary as a phone notification to Master / Admin */
    try { const D = await load(), cfg = (D.masterConfig && D.masterConfig.digest) || {}, r = build(D, Math.min(120, Math.max(1, +cfg.days || 30)));
      const parts = []; if (r.expired.length) parts.push(r.expired.length + ' expired'); const wk = r.soon.filter((i) => i.n <= 7).length; if (wk) parts.push(wk + ' due this week'); if ((r.apps || []).length) parts.push(r.apps.length + ' waiting for approval');
      if (parts.length && cfg.push !== false) await pushTo('BOSSES', { title: '☀️ TugWatch — today', body: parts.join(' · '), url: '/?go=alerts', tag: 'digest', urgent: r.expired.length > 0 });
    } catch (e) { /* notification is a bonus — the e-mail already went */ } }
});
exports.digestNow = onCall(BIG, async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Please sign in again.');
  const r = (await admin.database().ref('tugwatch_roles/' + req.auth.uid).once('value')).val();
  if (!r || (r.role !== 'master' && r.role !== 'admin')) throw new HttpsError('permission-denied', 'Only Master / Admin can send the test email.');
  const kind = req.data && req.data.kind;
  try {
    if (kind === 'monthly') return await sendMonthly(true, req.data.to, req.data.month);
    if (kind === 'weekly') return await sendWeekly(true, req.data.to);
    if (kind === 'backup') { if (r.role !== 'master') throw new Error('Only the Master can e-mail a backup.'); return await runBackup(true, req.data.to); }
    return await send(true, req.data && req.data.to);
  } catch (e) { throw new HttpsError('failed-precondition', String(e.message || e)); }
});
/* nightlyBackup — every night at 02:30 India time: a full copy of the TugWatch data is saved as a compressed file in
   file storage (backups/auto/YYYY-MM-DD.json.gz). The last 30 nights are kept; older ones are deleted. The list (with a
   download link) is written to tugwatch_backups_meta/auto, which only Master / Admin can read.
   9.78: the same file is also e-mailed (attached when under 18 MB, otherwise as a download link) to the backup
   addresses — or the daily-alerts addresses — unless "Email the nightly backup" is switched off. A small Google
   Apps Script in the owner's Google account can then save every one of these e-mails to Google Drive. */
async function runBackup(force, onlyTo) {
  const zlib = require('zlib'), crypto = require('crypto');
  const db = admin.database(), day = todayIST();
  const data = await withAdminLists(db, (await db.ref('tugwatch').once('value')).val() || {});
  const adminAll = (await db.ref('tugwatch_admin').once('value')).val() || {};   /* charter details and other admin-only data */
  const json = JSON.stringify({ app: 'TugWatch', kind: 'nightly-backup', at: new Date().toISOString(), data, admin: adminAll });
  const gz = zlib.gzipSync(Buffer.from(json, 'utf8'));
  const bucket = admin.storage().bucket(JSON.parse(process.env.FIREBASE_CONFIG || '{}').storageBucket || 'tugwatch.firebasestorage.app'), path = 'backups/auto/' + day + '.json.gz', token = crypto.randomUUID();
  await bucket.file(path).save(gz, { contentType: 'application/gzip', resumable: false, metadata: { metadata: { firebaseStorageDownloadTokens: token } } });
  const url = 'https://firebasestorage.googleapis.com/v0/b/' + bucket.name + '/o/' + encodeURIComponent(path) + '?alt=media&token=' + token;
  const metaRef = db.ref('tugwatch_backups_meta/auto');
  const list = (await metaRef.child('list').once('value')).val() || {};
  list[day] = { at: Date.now(), path, url, bytes: gz.length, raw: json.length, sections: Object.keys(data).length };
  const days = Object.keys(list).sort(), old = days.slice(0, Math.max(0, days.length - 30));
  for (const d of old) { try { await bucket.file(list[d].path).delete({ ignoreNotFound: true }); } catch (e) {} delete list[d]; }
  await metaRef.set({ list, last: list[day], ok: true });
  /* 9.99.37: prove the file can be restored — read it back, unpack, count */
  try { const v = await checkBackup(path, countsOf(data)); await metaRef.update({ verify: v }); } catch (e) { await metaRef.update({ verify: { ok: false, at: Date.now(), error: String(e.message || e) } }); }
  /* e-mail it */
  const cfg = ((data.masterConfig || {}).digest) || {};
  if (!force && cfg.backupMail === false) return { sent: false, why: 'turned off', bytes: gz.length };
  const from = String(cfg.from || '').trim();
  const to = onlyTo ? [onlyTo] : (arr(cfg.backupEmails).length ? arr(cfg.backupEmails) : arr(cfg.emails)).map((e) => String(e).trim()).filter((e) => /@/.test(e));
  if (!from || !to.length) { await metaRef.update({ mail: { error: 'Sender or recipients not set', at: Date.now() } }); if (force) throw new Error('Set the sender and recipients in Master Control › Daily alerts email first.'); return { sent: false }; }
  const mb = (gz.length / 1048576).toFixed(1), attach = gz.length < 18 * 1048576, fname = 'TugWatch_backup_' + day + '.json.gz';
  const html = `<div style="font-family:system-ui,Segoe UI,Arial,sans-serif;max-width:640px;color:#0f172a"><div style="background:#0B2545;color:#fff;padding:14px 18px;border-radius:10px 10px 0 0"><b style="font-size:16px">TugWatch backup — ${day}</b></div><div style="border:1px solid #e2e8f0;border-top:0;padding:16px 18px;border-radius:0 0 10px 10px;font-size:14px;line-height:1.6">A full copy of all TugWatch data (${Object.keys(data).length} sections, ${mb} MB compressed).<br>${attach ? 'The file is attached.' : 'The file is too big to attach — <a href="' + url + '">download it here</a> (link works for 30 days).'}<br><br><b>Keep this e-mail.</b> To restore: TugWatch › Backup › Restore, and choose this file.<br><span style="color:#64748b;font-size:12px">Files and photos stay in file storage; this backup holds every record and the links to them.</span><div style="display:none">TWBACKUPURL:${url}</div></div></div>`;
  await mailer(cfg).sendMail({ from: `TugWatch <${from}>`, to: to.join(', '), subject: `TugWatch backup ${day}`, html, attachments: attach ? [{ filename: fname, content: gz, contentType: 'application/gzip' }] : [] });
  await metaRef.update({ mail: { at: Date.now(), ok: true, to: to.length, attached: attach, bytes: gz.length, test: !!force } });
  return { sent: true, to: to.length, attached: attach, bytes: gz.length };
}
exports.nightlyBackup = onSchedule({ region: 'asia-south1', schedule: '30 2 * * *', timeZone: 'Asia/Kolkata', timeoutSeconds: 300, memory: '1GiB', secrets: [GMAIL_PASS] }, async () => {
  try { await runBackup(false); } catch (e) { await admin.database().ref('tugwatch_backups_meta/auto').update({ mail: { error: String(e.message || e), at: Date.now(), ok: false } }); throw e; }
});

/* ═══════════════════════════════════════════════════════════════════════
   9.99.37 — stronger back end
   restorePoints — every 6 hours: a cloud restore point of the live data (logs left out),
                   the same kind 🔎 Data check already reads; last 14 kept. If any list
                   suddenly lost a lot of records since the last point, the Master is e-mailed.
   backup check  — after each nightly backup the file is read back, unpacked and counted
                   (a real test that it can be restored); the result shows in the app.
   two-step login — Master / Admin can switch on a 6-digit code from an authenticator app
                   (Google Authenticator, Microsoft Authenticator …). The secret never leaves
                   the cloud. While it is on, the database refuses Master / Admin changes
                   (logins, roles, settings) until the code has been entered (12 h).
   ═══════════════════════════════════════════════════════════════════════ */
/* 9.99.68: admin-only lists (tugwatch_admin/data, e.g. bank statements) count and back up with the rest */
async function withAdminLists(db, data) { try { const adm = (await db.ref('tugwatch_admin/data').once('value')).val() || {}; for (const k of Object.keys(adm)) if (k[0] !== '_' && data[k] == null) data[k] = adm[k]; } catch (e) {} return data; }
const RP_SKIP = ['log', 'activityLog', 'changeLog', 'loginHistory', 'signOnLog', 'notifications', 'threads', 'masterPass', 'savedPasswords', 'backups'];
function countsOf(data) { const c = {}; for (const k of Object.keys(data || {})) { const v = data[k]; c[k] = Array.isArray(v) ? v.filter(Boolean).length : v && typeof v === 'object' ? Object.keys(v).length : 0; } return c; }
async function serverRestorePoint(reason) {
  const db = admin.database();
  const data = await withAdminLists(db, (await db.ref('tugwatch').once('value')).val() || {});
  for (const k of RP_SKIP) delete data[k];
  const size = JSON.stringify(data).length;
  if (size > 60e6) { await db.ref('tugwatch_backups_meta/cloudLast').update({ skipped: 'data is ' + Math.round(size / 1e6) + ' MB — move files to Storage first', at: Date.now() }); return { skipped: true }; }
  const now = new Date(), key = 'snapshot_' + now.toISOString().replace(/[:.]/g, '-') + '_cloud';
  const counts = countsOf(data), stats = {};
  ['vessels', 'crew', 'certs', 'voyages', 'invoices', 'dorEntries'].forEach((k) => { stats[k] = counts[k] || 0; });
  const meta = { key, timestamp: now.toISOString(), formattedTime: now.toLocaleString('en-GB', { timeZone: 'Asia/Kolkata' }), by: 'Cloud (every 6 h)', reason: reason || 'automatic', stats, counts };
  const prev = (await db.ref('tugwatch_backups_meta/cloudLast').once('value')).val();
  await db.ref('tugwatch_backups/' + key).set({ _generator: 'TugWatch Restore Point', _exportedAt: meta.timestamp, stats, data });
  await db.ref('tugwatch_backups_meta/history/' + key).set(meta);
  await db.ref('tugwatch_backups_meta/latest').set(meta);
  await db.ref('tugwatch_backups_meta/cloudLast').set({ key, at: Date.now(), counts });
  /* keep the newest 14 */
  const hist = (await db.ref('tugwatch_backups_meta/history').once('value')).val() || {};
  const keys = Object.keys(hist).sort(), extra = keys.slice(0, Math.max(0, keys.length - 14));
  for (const k of extra) { await db.ref('tugwatch_backups/' + k).remove(); await db.ref('tugwatch_backups_meta/history/' + k).remove(); }
  /* a list that suddenly lost records? */
  const drops = [];
  if (prev && prev.counts) for (const k of Object.keys(prev.counts)) { const a = prev.counts[k] || 0, b = counts[k] || 0; if (a >= 10 && a - b >= 5 && (a - b) / a >= 0.2) drops.push([k, a, b]); }
  if (drops.length) {
    await db.ref('tugwatch_meta/dataAlarms').push({ at: Date.now(), drops, point: key, prev: prev.key });
    try {
      const cfg = ((await db.ref('tugwatch/masterConfig/digest').once('value')).val()) || {};
      const from = String(cfg.from || '').trim(), to = arr(cfg.emails).map((e) => String(e).trim()).filter((e) => /@/.test(e));
      if (from && to.length) await mailer(cfg).sendMail({ from: `TugWatch <${from}>`, to: to.join(', '), subject: '⚠️ TugWatch — records missing since the last restore point',
        html: `<div style="font-family:system-ui,Arial;max-width:600px"><h3 style="margin:0 0 8px">Some lists lost records in the last 6 hours</h3><table style="border-collapse:collapse">${drops.map((d) => `<tr><td style="padding:4px 10px;border-bottom:1px solid #e2e8f0"><b>${d[0]}</b></td><td style="padding:4px 10px;border-bottom:1px solid #e2e8f0">${d[1]} → ${d[2]}</td></tr>`).join('')}</table><p>If this was not on purpose, open TugWatch › 🔎 Data check and put them back from restore point <b>${prev.key}</b>.</p></div>` });
    } catch (e) { console.warn('alarm mail', e.message); }
  }
  return { key, drops: drops.length };
}
exports.restorePoints = onSchedule({ region: 'asia-south1', schedule: '15 */6 * * *', timeZone: 'Asia/Kolkata', timeoutSeconds: 300, memory: '1GiB', secrets: [GMAIL_PASS] }, async () => { await serverRestorePoint('every 6 h'); });

/* read the nightly file back and count it */
async function checkBackup(path, liveCounts) {
  const zlib = require('zlib');
  const bucket = admin.storage().bucket(JSON.parse(process.env.FIREBASE_CONFIG || '{}').storageBucket || 'tugwatch.firebasestorage.app');
  const [buf] = await bucket.file(path).download();
  const pkg = JSON.parse(zlib.gunzipSync(buf).toString('utf8'));
  const c = countsOf(pkg.data || {}); let bad = [];
  for (const k of Object.keys(liveCounts || {})) if ((liveCounts[k] || 0) !== (c[k] || 0)) bad.push(k);
  const records = Object.values(c).reduce((a, b) => a + b, 0);
  return { ok: bad.length === 0, at: Date.now(), sections: Object.keys(c).length, records, mismatch: bad.slice(0, 10) };
}

/* two-step login */
const crypto2 = require('crypto');
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function b32enc(buf) { let bits = ''; for (const b of buf) bits += b.toString(2).padStart(8, '0'); let out = ''; for (let i = 0; i + 5 <= bits.length; i += 5) out += B32[parseInt(bits.slice(i, i + 5), 2)]; return out; }
function b32dec(s) { let bits = ''; for (const ch of String(s).toUpperCase().replace(/[^A-Z2-7]/g, '')) bits += B32.indexOf(ch).toString(2).padStart(5, '0'); const out = []; for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2)); return Buffer.from(out); }
function hotp(key, counter) { const b = Buffer.alloc(8); b.writeBigUInt64BE(BigInt(counter)); const h = crypto2.createHmac('sha1', key).update(b).digest(); const o = h[h.length - 1] & 15; const n = ((h[o] & 127) << 24 | h[o + 1] << 16 | h[o + 2] << 8 | h[o + 3]) % 1000000; return String(n).padStart(6, '0'); }
function totpOk(secret, code) { code = String(code || '').replace(/\D/g, ''); if (code.length !== 6) return false; const key = b32dec(secret), t = Math.floor(Date.now() / 30000); let ok = false; for (const w of [-1, 0, 1]) { const c = hotp(key, t + w); if (crypto2.timingSafeEqual(Buffer.from(c), Buffer.from(code))) ok = true; } return ok; }
exports._totp = { b32enc, b32dec, hotp, totpOk };   /* local test only */
const MFA_TTL = 12 * 3600 * 1000;
async function mfaRole(uid) { const r = (await admin.database().ref('tugwatch_roles/' + uid).once('value')).val(); return r && r.role; }
async function setMfaClaim(uid, until) { const u = await admin.auth().getUser(uid); const c = Object.assign({}, u.customClaims || {}); if (until) c.mfaUntil = until; else delete c.mfaUntil; await admin.auth().setCustomUserClaims(uid, c); }
async function tooMany(uid) {
  const ref = admin.database().ref('tugwatch_mfa_secrets/' + uid + '/fails'), f = (await ref.once('value')).val() || { n: 0, t: 0 };
  if (Date.now() - f.t > 15 * 60000) return false; return f.n >= 6;
}
async function failed(uid) { const ref = admin.database().ref('tugwatch_mfa_secrets/' + uid + '/fails'); await ref.transaction((f) => { f = f || { n: 0, t: 0 }; if (Date.now() - f.t > 15 * 60000) f = { n: 0, t: Date.now() }; f.n++; return f; }); }
const MFA_OPTS = { region: 'asia-south1', timeoutSeconds: 30, memory: '256MiB' };
exports.mfa = onCall(MFA_OPTS, async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Sign in first');
  const uid = req.auth.uid, role = await mfaRole(uid), d = req.data || {}, db = admin.database();
  if (role !== 'master' && role !== 'admin') throw new HttpsError('permission-denied', 'Two-step login is for Master and Admin');
  const secRef = db.ref('tugwatch_mfa_secrets/' + uid), pubRef = db.ref('tugwatch_mfa/' + uid);
  const s = (await secRef.once('value')).val() || {};
  if (d.op === 'status') return { on: !!s.secret, until: (req.auth.token && req.auth.token.mfaUntil) || 0 };
  if (d.op === 'start') {
    const secret = b32enc(crypto2.randomBytes(20)), name = String(d.name || 'TugWatch').replace(/[^\w .@-]/g, '').slice(0, 40) || 'TugWatch';
    await secRef.update({ pending: secret, pendingAt: Date.now() });
    return { secret, uri: 'otpauth://totp/' + encodeURIComponent('TugWatch:' + name) + '?secret=' + secret + '&issuer=TugWatch&algorithm=SHA1&digits=6&period=30' };
  }
  if (await tooMany(uid)) throw new HttpsError('resource-exhausted', 'Too many wrong codes — wait 15 minutes');
  if (d.op === 'confirm') {
    if (!s.pending || Date.now() - (s.pendingAt || 0) > 15 * 60000) throw new HttpsError('failed-precondition', 'Start again');
    if (!totpOk(s.pending, d.code)) { await failed(uid); throw new HttpsError('invalid-argument', 'Wrong code'); }
    await secRef.set({ secret: s.pending, at: Date.now() }); await pubRef.set({ on: true, at: Date.now() });
    const until = Date.now() + MFA_TTL; await setMfaClaim(uid, until); return { ok: true, until };
  }
  if (d.op === 'verify') {
    if (!s.secret) return { ok: true, off: true };
    if (!totpOk(s.secret, d.code)) { await failed(uid); throw new HttpsError('invalid-argument', 'Wrong code'); }
    await secRef.child('fails').remove(); const until = Date.now() + MFA_TTL; await setMfaClaim(uid, until); return { ok: true, until };
  }
  if (d.op === 'off') {
    if (!s.secret || !totpOk(s.secret, d.code)) { await failed(uid); throw new HttpsError('invalid-argument', 'Wrong code'); }
    await secRef.remove(); await pubRef.remove(); await setMfaClaim(uid, 0); return { ok: true };
  }
  throw new HttpsError('invalid-argument', 'Unknown');
});

/* chatMediaCleanup — every night at 03:15 India time: photos and files sent in Team chat more than 30 days ago are
   deleted from file storage; the message itself stays, with "file removed after 30 days" in place of the file.
   Master can change the days (Master Control › chat media) or turn it off with masterConfig.chatMedia.on === false. */
function storagePath(url) { const m = String(url || '').match(/\/o\/([^?#]+)/); return m ? decodeURIComponent(m[1]) : ''; }
async function cleanChatMedia(dry) {
  const db = admin.database(), mc = (await db.ref('tugwatch/masterConfig/chatMedia').once('value')).val() || {};
  if (mc.on === false && !dry) return { off: true };
  const days = Math.max(7, Math.min(365, +mc.days || 30)), cut = Date.now() - days * 864e5;
  const ref = db.ref('tugwatch/chatMessages'), raw = (await ref.once('value')).val();
  if (!raw) return { checked: 0, removed: 0 };
  const bucket = admin.storage().bucket(JSON.parse(process.env.FIREBASE_CONFIG || '{}').storageBucket || 'tugwatch.firebasestorage.app');
  const when = (m) => { const t = Date.parse(m.at || m.ts || m.time || m.date || ''); return isNaN(t) ? +m.ts || +m.at || 0 : t; };
  const upd = {}; let removed = 0, checked = 0, bytes = 0;
  for (const k of Object.keys(raw)) {
    const m = raw[k]; if (!m || typeof m !== 'object') continue;
    const at = when(m); if (!at || at > cut) continue;
    const list = Array.isArray(m.att) ? m.att.map((a, i) => ['att/' + i, a]) : m.att && typeof m.att === 'object' ? [['att', m.att]] : [];
    if (m.file && typeof m.file === 'object') list.push(['file', m.file]);
    if (Array.isArray(m.images)) m.images.forEach((im, i) => list.push(['images/' + i, im]));
    else if (m.images && typeof m.images === 'object') Object.keys(m.images).forEach((i) => list.push(['images/' + i, m.images[i]]));
    for (const [key, a] of list) {
      checked++; if (!a || !a.url || a.expired) continue;
      const path = storagePath(a.url); if (!/^tugwatch\/attachments\/chat\//.test(path)) continue; /* only Team chat uploads, never anything else */
      const paths = [path]; const tp = storagePath(a.thumb); if (/^tugwatch\/attachments\/chat\//.test(tp)) paths.push(tp);
      if (!dry) { let ok = true; for (const pth of paths) { try { const f = bucket.file(pth); const [md] = await f.getMetadata().catch(() => [{}]); bytes += +md.size || 0; await f.delete({ ignoreNotFound: true }); } catch (e) { ok = false; } } if (!ok) continue; }
      upd[k + '/' + key + '/url'] = null; if (a.thumb) upd[k + '/' + key + '/thumb'] = null; upd[k + '/' + key + '/expired'] = new Date().toISOString().slice(0, 10); removed++;
    }
  }
  if (!dry && removed) await ref.update(upd);
  await db.ref('tugwatch_meta/chatMedia').set({ at: Date.now(), days, checked, removed, mb: +(bytes / 1048576).toFixed(1), dry: !!dry });
  return { checked, removed, days };
}
exports.chatMediaCleanup = onSchedule({ region: 'asia-south1', schedule: '15 3 * * *', timeZone: 'Asia/Kolkata', timeoutSeconds: 300, memory: '512MiB' }, async () => {
  try { await cleanChatMedia(false); } catch (e) { await admin.database().ref('tugwatch_meta/chatMedia').update({ error: String(e.message || e), at: Date.now() }); throw e; }
});
exports._cleanChat = cleanChatMedia;
/* findLost (9.99.78) — Master only. Looks through every cloud restore point and the last 30 nightly backups and
   returns the entries of the chosen lists that are not in TugWatch now. Reads only; changes nothing. */
exports.findLost = onCall(BIG, async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Please sign in again.');
  const r = (await admin.database().ref('tugwatch_roles/' + req.auth.uid).once('value')).val();
  if (!r || r.role !== 'master') throw new HttpsError('permission-denied', 'Master only.');
  const db = admin.database(), zlib = require('zlib');
  const toList = (v) => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.keys(v).map((k) => v[k]) : []).filter((x) => x && typeof x === 'object');
  const want = arr((req.data || {}).cols).map(String).filter((c) => /^[A-Za-z0-9_]{1,40}$/.test(c)).slice(0, 60);
  if (!want.length) throw new HttpsError('invalid-argument', 'Choose a list.');
  const live = await withAdminLists(db, (await db.ref('tugwatch').once('value')).val() || {});
  const have = {}, found = {}, sources = [];
  want.forEach((c) => { have[c] = {}; found[c] = {}; toList(live[c]).forEach((x) => { if (x.id != null) have[c][x.id] = 1; }); });
  const bin = {}; toList(live.recentDeletions).forEach((t) => { if (t && t.item && t.item.id != null) bin[t.col + '|' + t.item.id] = t.deletedBy || t.by || 'someone'; });
  const take = (data, label, at) => {
    want.forEach((c) => {
      toList((data || {})[c]).forEach((x) => {
        if (x.id == null || have[c][x.id]) return;
        const f = found[c][x.id];
        if (!f) found[c][x.id] = { rec: x, first: label, last: label, lastAt: at, n: 1, binBy: bin[c + '|' + x.id] || '' };
        else { f.n++; if (at > f.lastAt) { f.rec = x; f.last = label; f.lastAt = at; } }
      });
    });
  };
  /* 1) restore points in the database */
  const H = (await db.ref('tugwatch_backups_meta/history').once('value')).val() || {};
  for (const k of Object.keys(H).sort().reverse().slice(0, 40)) {
    try { const d = (await db.ref('tugwatch_backups/' + k + '/data').once('value')).val(); if (d) { take(d, 'Restore point ' + (H[k].formattedTime || k), Date.parse(H[k].timestamp) || +H[k].at || 0); sources.push('rp'); } } catch (e) {}
  }
  /* 2) nightly backups in file storage (last 30 days) */
  const L = ((await db.ref('tugwatch_backups_meta/auto/list').once('value')).val()) || {};
  const bucket = admin.storage().bucket(JSON.parse(process.env.FIREBASE_CONFIG || '{}').storageBucket || 'tugwatch.firebasestorage.app');
  for (const day of Object.keys(L).sort().reverse().slice(0, 30)) {
    try {
      const [buf] = await bucket.file(L[day].path).download();
      const pkg = JSON.parse(zlib.gunzipSync(buf).toString('utf8'));
      take(pkg.data || {}, 'Nightly backup ' + day, +L[day].at || Date.parse(day) || 0); sources.push('nb');
    } catch (e) {}
  }
  const out = {};
  want.forEach((c) => { out[c] = Object.keys(found[c]).map((id) => found[c][id]).sort((a, b) => b.lastAt - a.lastAt).slice(0, 500); });
  return { lists: out, restorePoints: sources.filter((s) => s === 'rp').length, nightly: sources.filter((s) => s === 'nb').length };
});
exports._build = build; exports._html = html; exports._pack = TWPack; /* used by the local test only */

/* 9.99.52 — WhatsApp alerts: only after WHATSAPP_SETUP.command (creates whatsapp-on.txt and the WA_TOKEN secret) */
try { if (require('fs').existsSync(__dirname + '/whatsapp-on.txt')) require('./whatsapp')(exports, { admin, load, build, onSchedule, onCall, HttpsError, defineSecret }); } catch (e) { console.error('whatsapp setup', e); }
