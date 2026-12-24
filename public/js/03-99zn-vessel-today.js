/* ═══════════════════════════════════════════════════════════════════════
   10.0 clean-up · part 1 — the vessel card “Today” strip (P1.1)
   One row under each vessel’s name, from one reading of the data:
     ⛽ last fuel log (date + last job)   🔧 open breakdowns
     📜 certificates expired / due in 30 days (and how many are in renewal)
     ⚠️ open deficiencies                 📅 planned trips today / tomorrow
   Each part opens the page behind it. Nothing is shown when all is clear.
   Certificates “in renewal”: a document submission for that vessel whose
   status is still pending / acknowledged / resubmitted (P1.2).
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (!window.TWCard) return;
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function L(k) { return (window.DB && Array.isArray(DB[k]) ? DB[k] : []).filter(Boolean); }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function addD(d, n) { var x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); }
  function fd(d) { try { return fmtDate(d); } catch (e) { return d; } }
  function ago(d) { var n = Math.round((new Date(td() + 'T12:00:00') - new Date(d + 'T12:00:00')) / 864e5); return n <= 0 ? 'today' : n === 1 ? 'yesterday' : n + ' days ago'; }
  var RENEW = /pending|acknowledged|resubmitted/i;

  /* one reading of the data for all vessels, redone only when data changes */
  var IX = { rev: -2, m: null };
  function index() {
    if (IX.m && IX.rev === window.__twDataRev) return IX.m;
    var t = td(), t30 = addD(t, 30), t1 = addD(t, 1), m = {}, g = function (vid) { return m[vid] = m[vid] || { log: null, bd: [], exp: 0, due: 0, ren: 0, defs: 0, plan: [] }; };
    var H = (window.DB && DB.hsd) || {};
    Object.keys(H).forEach(function (k) { var e = H[k]; if (!e || !e.vessel || !e.date) return; var x = g(e.vessel); if (x.log && x.log.date >= e.date) return; var tr = (e.trips || []).filter(Boolean), last = tr[tr.length - 1] || {}; x.log = { date: e.date, job: [last.job || last.status, last.assisted].filter(Boolean).join(' · '), loc: last.loc || last.location || '' }; });
    L('engBreakdowns').forEach(function (b) { if (b.vessel && b.status === 'Open') g(b.vessel).bd.push(b); });
    L('certs').forEach(function (c) { if (!c.vessel || !c.expiry) return; var x = g(c.vessel); if (c.expiry < t) x.exp++; else if (c.expiry <= t30) x.due++; });
    L('docSubmissions').forEach(function (s) { if (s.vessel && RENEW.test(s.status || 'Submitted — Pending')) g(s.vessel).ren++; });
    L('defs').forEach(function (d) { if (d.vessel && d.status === 'Open') g(d.vessel).defs++; });
    L('tripRegister').forEach(function (r) { if (r.vid && r.plan && !r.cancelled && (r.date === t || r.date === t1)) g(r.vid).plan.push(r); });
    IX = { rev: window.__twDataRev, m: m };
    return m;
  }
  function pill(cls, icon, txt, go, title) { return '<button type="button" class="tw-td-p ' + cls + '" onclick="event.stopPropagation();' + go + '" title="' + E(title || '') + '">' + icon + ' ' + txt + '</button>'; }
  function strip(v) {
    var x = index()[v.id] || { log: null, bd: [], exp: 0, due: 0, ren: 0, defs: 0, plan: [] }, t = td(), h = [];
    if (x.log) { var old = x.log.date < addD(t, -2); h.push(pill(old ? 'warn' : '', '⛽', (old ? 'Last log ' : 'Log ') + E(ago(x.log.date)) + (x.log.job ? ' · ' + E(x.log.job.slice(0, 40)) : ''), "go('fuel')", 'Last fuel log: ' + fd(x.log.date) + (x.log.loc ? ' at ' + x.log.loc : ''))); }
    else h.push(pill('warn', '⛽', 'No fuel log yet', "go('fuel')"));
    if (x.bd.length) h.push(pill('bad', '🔧', x.bd.length === 1 ? E(String(x.bd[0].machine || 'Breakdown').trim().slice(0, 30)) + ' broken down' : x.bd.length + ' breakdowns open', "go('engine-book')", x.bd.map(function (b) { return (b.machine || '') + ' — ' + (b.what || '') + ' since ' + fd(b.date); }).join('\n')));
    if (x.exp || x.due) h.push(pill(x.exp ? 'bad' : 'warn', '📜', (x.exp ? x.exp + ' certificate' + (x.exp > 1 ? 's' : '') + ' expired' : '') + (x.exp && x.due ? ' · ' : '') + (x.due ? x.due + ' due in 30 days' : '') + (x.ren ? ' · ' + x.ren + ' in renewal' : ''), "go('certificates')", 'In renewal = a document submission for this vessel that is still pending'));
    else if (x.ren) h.push(pill('', '📜', x.ren + ' in renewal', "go('doc-submissions')"));
    if (x.defs) h.push(pill('warn', '⚠️', x.defs + ' open deficienc' + (x.defs > 1 ? 'ies' : 'y'), "go('deficiency')"));
    if (x.plan.length) h.push(pill('', '📅', x.plan.length + ' planned trip' + (x.plan.length > 1 ? 's' : '') + ' ' + (x.plan.some(function (r) { return r.date === t; }) ? 'today' : 'tomorrow'), "go('trip-register')", x.plan.map(function (r) { return fd(r.date) + ' ' + (r.start || '') + ' ' + (r.purpose || '') + ' ' + (r.ship || ''); }).join('\n')));
    return h.join('');
  }
  TWCard.use('today', function (card, v) {
    var html = strip(v), el = card.querySelector('.tw-td');
    if (el && el.__h === html) return;
    if (!el) { var anchor = card.querySelector('.tw-st-chip') || card.querySelector('.vacc-desc'); if (!anchor) return; el = document.createElement('div'); el.className = 'tw-td'; anchor.parentNode.appendChild(el); }
    el.innerHTML = html; el.__h = html;
  });

  var st = document.createElement('style');
  st.textContent = '.tw-td{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}'
    + '.tw-td-p{font:inherit;font-size:11px;font-weight:600;line-height:1.3;padding:3px 8px;border-radius:999px;border:1px solid var(--b2,#e2e8f0);background:var(--s1,#f8fafc);color:var(--t2,#334155);cursor:pointer;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}'
    + '.tw-td-p:hover{border-color:var(--accent)}.tw-td-p.warn{background:#fffbeb;border-color:#fcd34d;color:#92400e}.tw-td-p.bad{background:#fef2f2;border-color:#fca5a5;color:#991b1b}'
    + '[data-theme=dark] .tw-td-p.warn{background:#422006;color:#fde68a;border-color:#a16207}[data-theme=dark] .tw-td-p.bad{background:#450a0a;color:#fecaca;border-color:#b91c1c}';
  document.head.appendChild(st);
})();
