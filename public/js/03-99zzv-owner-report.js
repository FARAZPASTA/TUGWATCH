/* ═══════════════════════════════════════════════════════════════════════
   📄 Monthly owner report (9.99.54) — one PDF per month for the owners
   1  Headline: utilisation, working tug-days, breakdowns, off-hire days,
      diesel burnt, renewals due / expired, (admins) running cost
   2  Utilisation per tug (same numbers as Fleet status)
   3  Breakdowns and off-hire in the month
   4  Diesel per tug (from the monthly diesel report)
   5  Renewals: certificates + crew documents expired / due in 60 days,
      with where each renewal stands
   6  (Master & Admins only) Running cost per tug — the same figures and
      cost types as 📊 Cost per vessel; Materials provided listed alongside
   Print → "Save as PDF", or copy a short summary for WhatsApp.
   Opens from Reports (card), Dashboard quick row and Master controls.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function L(k) { return (window.DB && Array.isArray(DB[k]) ? DB[k] : []).filter(Boolean); }
  function n(x) { var v = parseFloat(x); return isNaN(v) ? 0 : v; }
  function n0(x) { return Math.round(n(x)).toLocaleString('en-IN'); }
  function inr(x) { return '₹' + Math.round(n(x)).toLocaleString('en-IN'); }
  function d10(x) { return String(x || '').slice(0, 10); }
  function td() { return typeof today === 'function' ? today() : new Date().toISOString().slice(0, 10); }
  function fd(d) { return d ? (typeof fmtDate === 'function' ? fmtDate(d) : d) : '—'; }
  function vn(id) { try { return typeof vname === 'function' ? vname(id) : id; } catch (e) { return id; } }
  function A() { return window.twSeesMoney ? twSeesMoney() : !!(window.CU && /master|admin/i.test(CU.role || '')); }
  function mname(y) { return new Date(y + '-15').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }); }
  function range(y) { var a = y + '-01', l = new Date(Date.UTC(+y.slice(0, 4), +y.slice(5, 7), 0)).getUTCDate(); return [a, y + '-' + ('0' + l).slice(-2)]; }
  function ov(a1, a2, b1, b2) { return a1 <= b2 && a2 >= b1; }
  function daysIn(a1, a2, F, T) { var A1 = a1 > F ? a1 : F, A2 = a2 < T ? a2 : T; return A2 >= A1 ? Math.round((Date.parse(A2) - Date.parse(A1)) / 864e5) + 1 : 0; }

  function data(y) {
    var R = range(y), F = R[0], T = R[1], end = T > td() ? td() : T, o = { y: y, F: F, T: T };
    o.util = typeof twUtilisation === 'function' ? twUtilisation(F, T) : [];
    o.uw = o.util.reduce(function (s, x) { return s + x.c.work; }, 0); o.un = o.util.reduce(function (s, x) { return s + x.n; }, 0);
    o.bd = L('engBreakdowns').filter(function (b) { var a = d10(b.date); return a && ov(a, d10(b.fixedOn) || end, F, T); }).map(function (b) { return { v: b.vessel, what: (b.machine ? b.machine + ' — ' : '') + (b.what || ''), from: d10(b.date), to: d10(b.fixedOn), days: daysIn(d10(b.date), d10(b.fixedOn) || end, F, end) }; });
    o.oh = L('offHire').filter(function (r) { var a = d10(r.from); return a && ov(a, d10(r.to) || end, F, T); }).map(function (r) { return { v: r.vessel, what: (r.reason || '') + (r.what ? ' — ' + r.what : ''), from: d10(r.from), to: d10(r.to), days: daysIn(d10(r.from), d10(r.to) || end, F, end) }; });
    o.ohDays = o.oh.reduce(function (s, x) { return s + x.days; }, 0);
    try { o.fuel = typeof twMonthReport === 'function' ? twMonthReport(y) : null; } catch (e) { o.fuel = null; }
    o.ren = typeof twRenewItems === 'function' ? twRenewItems(60) : [];
    o.exp = o.ren.filter(function (x) { return x.days != null && x.days < 0; }).length;
    if (A()) {
      try { o.cost = twDayCost(F, end); o.cols = (window.__twDcCols ? __twDcCols() : []); } catch (e) { o.cost = null; }
      o.mat = {}; L('materials').forEach(function (m) { var d = d10(m.date); if (d >= F && d <= T && n(m.cost)) o.mat[m.vessel] = (o.mat[m.vessel] || 0) + n(m.cost); });
    }
    return o;
  }

  function html(y) {
    var o = data(y), co = ''; try { co = ((DB.companies || []).filter(Boolean)[0] || {}).name || ''; } catch (e) {}
    var ft = o.fuel && o.fuel.tot, M = o.fuel ? o.fuel.M : [];
    var k = function (big, lab) { return '<div class="k"><b>' + big + '</b>' + lab + '</div>'; };
    var h = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>TugWatch owner report ' + E(mname(y)) + '</title><style>'
      + 'body{font-family:Arial,Helvetica,sans-serif;color:#0f172a;margin:26px;font-size:12px}h1{font-size:22px;margin:0;color:#0b2545}h2{font-size:15px;margin:20px 0 6px;color:#0b2545;border-bottom:2px solid #e2e8f0;padding-bottom:3px}'
      + '.sub{color:#64748b;margin-top:3px}.ks{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.k{border:1px solid #cbd5e1;border-radius:10px;padding:8px 12px;min-width:120px;color:#475569}.k b{display:block;font-size:18px;color:#0f172a}'
      + 'table{border-collapse:collapse;width:100%;margin:6px 0}th,td{border:1px solid #cbd5e1;padding:4px 6px;text-align:left;vertical-align:top}th{background:#f1f5f9;font-size:11px}td.r,th.r{text-align:right}'
      + '.bar{display:flex;height:10px;border-radius:5px;overflow:hidden;background:#f1f5f9;min-width:160px}.bar i{display:block;height:100%}.bad{color:#b91c1c;font-weight:bold}.note{color:#64748b;font-size:11px}'
      + '@media print{body{margin:12mm}.np{display:none}h2{break-after:avoid}tr{break-inside:avoid}}</style></head><body>'
      + '<div class="np" style="margin-bottom:12px"><button onclick="print()" style="padding:8px 14px;font-size:14px">🖨 Print / Save as PDF</button></div>'
      + '<div style="display:flex;align-items:center;gap:12px"><svg width="46" height="46" viewBox="0 0 64 64" style="flex:none"><rect width="64" height="64" rx="14" fill="#1680B0"></rect><circle cx="32" cy="32" r="24" fill="none" stroke="#FFFFFF" stroke-width="2.6"></circle><path d="M32 5V11M32 53V59M5 32H11M53 32H59" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"></path><g transform="rotate(45 32 32)"><path d="M32 13C38 19 39 24 39 29V47Q39 51 35 51H29Q25 51 25 47V29C25 24 26 19 32 13Z" fill="#FFFFFF"></path><rect x="28.5" y="31" width="7" height="8" rx="1.5" fill="#1680B0"></rect></g></svg><div>' + '<h1>Monthly report — ' + E(mname(y)) + '</h1><div class="sub">' + E(co) + ' · made by TugWatch on ' + fd(td()) + (o.T > td() ? ' · month to date' : '') + '</div></div></div>'
      + '<div class="ks">' + k((o.un ? Math.round(100 * o.uw / o.un) : 0) + '%', 'fleet utilisation') + k(o.uw + ' / ' + o.un, 'tug-days working') + k(o.bd.length, 'breakdowns') + k(o.ohDays, 'off-hire days')
      + (ft ? k(n0(ft.main + ft.dg) + ' L', 'diesel burnt') : '') + k(o.ren.length, 'renewals due (60 days)') + (o.exp ? k('<span class="bad">' + o.exp + '</span>', 'expired now') : '')
      + (o.cost ? k(inr(o.cost.rows.reduce(function (s, r) { return s + r.total; }, 0)), 'running cost') : '') + '</div>';

    h += '<h2>📊 Utilisation per tug</h2><table><thead><tr><th>Tug</th><th class="r">Utilisation</th><th>Days</th><th class="r">Working</th><th class="r">At port</th><th class="r">Off-hire</th><th class="r">Breakdown</th></tr></thead><tbody>'
      + o.util.map(function (x) { var w = function (c, col) { return x.n ? '<i style="width:' + (100 * x.c[c] / x.n).toFixed(1) + '%;background:' + col + '"></i>' : ''; };
        return '<tr><td><b>' + E(x.v.name) + '</b></td><td class="r"><b>' + (x.pct == null ? '—' : x.pct + '%') + '</b></td><td><div class="bar">' + w('work', '#16a34a') + w('port', '#60a5fa') + w('off', '#f59e0b') + w('down', '#dc2626') + '</div></td><td class="r">' + x.c.work + '</td><td class="r">' + x.c.port + '</td><td class="r">' + x.c.off + '</td><td class="r">' + x.c.down + '</td></tr>'; }).join('')
      + '</tbody></table><div class="note">Working = engine running in the fuel log, or a job in the Trip Register / daily report that day.</div>';

    var ev = o.bd.map(function (x) { x.t = '🔴 Breakdown'; return x; }).concat(o.oh.map(function (x) { x.t = '🟠 Off-hire'; return x; })).sort(function (a, b) { return a.from < b.from ? -1 : 1; });
    h += '<h2>🔧 Breakdowns and off-hire</h2>' + (ev.length ? '<table><thead><tr><th>Tug</th><th>Type</th><th>What</th><th>From</th><th>To</th><th class="r">Days this month</th></tr></thead><tbody>' + ev.map(function (x) { return '<tr><td>' + E(vn(x.v)) + '</td><td>' + x.t + '</td><td>' + E(x.what) + '</td><td>' + fd(x.from) + '</td><td>' + (x.to ? fd(x.to) : '<b>still open</b>') + '</td><td class="r">' + x.days + '</td></tr>'; }).join('') + '</tbody></table>' : '<div>✅ None this month.</div>');

    h += '<h2>⛽ Diesel</h2>' + (M.length ? '<table><thead><tr><th>Tug</th><th class="r">Days working</th><th class="r">Engine-hours</th><th class="r">Diesel burnt (L)</th><th class="r">Received (L)</th><th class="r">L / engine-hour</th><th class="r">Usual</th></tr></thead><tbody>' + M.map(function (m) {
        var hi = m.t.hourAvg && m.usual && m.t.hourAvg > m.usual * 1.15;
        return '<tr><td><b>' + E(vn(m.vid)) + '</b></td><td class="r">' + m.work + ' / ' + m.days + '</td><td class="r">' + (Math.round(m.t.hm * 10) / 10) + '</td><td class="r">' + n0(m.t.main + m.t.dg) + '</td><td class="r">' + n0(m.t.recv) + '</td><td class="r' + (hi ? ' bad' : '') + '">' + (m.t.hourAvg ? m.t.hourAvg.toFixed(1) : '—') + '</td><td class="r">' + (m.usual ? m.usual.toFixed(1) : '—') + '</td></tr>'; }).join('') + '</tbody></table><div class="note">Red = more than 15% above the tug\'s own usual. Full detail: Fuel → monthly diesel report.</div>' : '<div>No fuel logs this month.</div>');

    var stl = { '': '🔄 not started', applied: '📨 applied', issued: '🆕 new received' };
    h += '<h2>📜 Renewals — certificates and crew documents</h2>' + (o.ren.length ? '<table><thead><tr><th>What</th><th>Tug / person</th><th>Expires</th><th>Renewal</th></tr></thead><tbody>' + o.ren.map(function (x) {
        return '<tr><td>' + x.icon + ' ' + E(x.what) + '</td><td>' + E(x.who) + '</td><td class="' + (x.days < 0 ? 'bad' : '') + '">' + fd(x.exp) + (x.days < 0 ? ' (expired)' : x.days != null ? ' (' + x.days + ' d)' : '') + '</td><td>' + stl[x.st || ''] + (x.on ? ' ' + fd(x.on) : '') + '</td></tr>'; }).join('') + '</tbody></table>' : '<div>✅ Nothing expired or due in the next 60 days.</div>');

    if (o.cost) {
      var cols = (o.cols || []).filter(function (c) { return o.cost.rows.some(function (r) { return r[c[0]]; }); }), tot = {};
      h += '<h2>💰 Running cost per tug</h2><table><thead><tr><th>Tug</th>' + cols.map(function (c) { return '<th class="r">' + E(c[1]) + '</th>'; }).join('') + '<th class="r">Total</th><th class="r">Per day</th><th class="r">Materials provided*</th></tr></thead><tbody>'
        + o.cost.rows.map(function (r) { cols.forEach(function (c) { tot[c[0]] = (tot[c[0]] || 0) + r[c[0]]; }); return '<tr><td><b>' + E(r.name) + '</b></td>' + cols.map(function (c) { return '<td class="r">' + (r[c[0]] ? inr(r[c[0]]) : '—') + '</td>'; }).join('') + '<td class="r"><b>' + inr(r.total) + '</b></td><td class="r">' + inr(r.perDay) + '</td><td class="r">' + (o.mat[r.vid] ? inr(o.mat[r.vid]) : '—') + '</td></tr>'; }).join('')
        + '<tr><td><b>Total</b></td>' + cols.map(function (c) { return '<td class="r"><b>' + inr(tot[c[0]]) + '</b></td>'; }).join('') + '<td class="r"><b>' + inr(o.cost.rows.reduce(function (s, r) { return s + r.total; }, 0)) + '</b></td><td></td><td class="r">' + inr(Object.keys(o.mat).reduce(function (s, k) { return s + o.mat[k]; }, 0)) + '</td></tr></tbody></table>'
        + '<div class="note">Same figures and cost types as 📊 Cost per vessel (the Master chooses which costs count). *Materials provided is shown alongside, not added to the total — it may already be paid through purchase orders.</div>';
    }
    return { html: h + '</body></html>', o: o };
  }
  window.twOwnerReportHTML = html;
  window.twOwnerReport = function (y) {
    if (!y) return pick();
    var R = html(y), w = window.open('', '_blank'); if (!w) return uiAlert('Allow pop-ups to open the report.');
    w.document.write(R.html); w.document.close();
  };
  window.twOwnerReportText = function (y) {
    var o = html(y).o, ft = o.fuel && o.fuel.tot;
    var t = '*TugWatch — ' + mname(y) + '*\n• Utilisation: ' + (o.un ? Math.round(100 * o.uw / o.un) : 0) + '% (' + o.uw + ' of ' + o.un + ' tug-days working)\n'
      + o.util.filter(function (x) { return x.n; }).map(function (x) { return '   – ' + x.v.name + ': ' + x.pct + '%'; }).join('\n') + '\n'
      + '• Breakdowns: ' + o.bd.length + ' · Off-hire days: ' + o.ohDays + '\n' + (ft ? '• Diesel burnt: ' + n0(ft.main + ft.dg) + ' L\n' : '')
      + '• Renewals due in 60 days: ' + o.ren.length + (o.exp ? ' (' + o.exp + ' expired)' : '');
    try { navigator.clipboard.writeText(t); toast('Summary copied — paste it in WhatsApp', 'var(--ok)'); } catch (e) { prompt('Copy this:', t); }
    return t;
  };
  function pick() {
    var o = $i('tw-orp'); if (o) o.remove(); o = document.createElement('div'); o.id = 'tw-orp'; o.className = 'overlay on';
    var opts = []; for (var i = 0; i < 12; i++) { var dt = new Date(); dt.setDate(1); dt.setMonth(dt.getMonth() - i); var k = dt.getFullYear() + '-' + ('0' + (dt.getMonth() + 1)).slice(-2); opts.push('<option value="' + k + '"' + (i === (new Date().getDate() <= 7 ? 1 : 0) ? ' selected' : '') + '>' + mname(k) + (i === 0 ? ' (so far)' : '') + '</option>'); }
    o.innerHTML = '<div class="modal" style="max-width:460px"><div class="modal-title">📄 Monthly owner report</div><div class="modal-sub">Utilisation, breakdowns, diesel and renewals' + (A() ? ', and running cost per tug' : '') + ' — one page to print or save as PDF.</div>'
      + '<div class="fg"><label class="fl">Month</label><select class="fi" id="orp-m">' + opts.join('') + '</select></div>'
      + '<div class="modal-footer"><button class="btn btn-outline" onclick="twOwnerReportText(document.getElementById(\'orp-m\').value)">📲 Copy summary</button><button class="btn btn-primary" onclick="twOwnerReport(document.getElementById(\'orp-m\').value)">📄 Open report</button></div></div>';
    o.onclick = function (e) { if (e.target === o) o.remove(); };
    document.body.appendChild(o);
  }
  try { TWUI.ensure('owner-report-btn', function () {
    var q = document.querySelector('#tw-home .tw-hero-q'); if (q && !$i('tw-or-bq')) { var b = document.createElement('button'); b.id = 'tw-or-bq'; b.textContent = '📄 Owner report'; b.onclick = function () { twOwnerReport(); }; q.appendChild(b); }
    var p = $i('p-reports'); if (p && p.classList.contains('on') && !$i('tw-or-card')) {
      var g = [].filter.call(p.querySelectorAll('div'), function (d) { return /grid-template-columns:repeat\(auto-fill/.test(d.getAttribute('style') || ''); })[0];
      if (g) { var c = document.createElement('div'); c.id = 'tw-or-card'; c.className = 'data-card'; c.style.padding = '16px'; c.innerHTML = '<div style="font-size:22px;margin-bottom:6px">📄</div><div style="font-size:13px;font-weight:700;color:var(--t1)">Monthly owner report</div><div style="font-size:10px;color:var(--t3);margin:4px 0 10px">Utilisation, breakdowns, diesel, renewals' + (A() ? ', running cost' : '') + ' — print / PDF</div><button class="btn btn-primary btn-sm" style="width:100%">📄 Open</button>'; c.querySelector('button').onclick = function () { twOwnerReport(); }; g.insertBefore(c, g.firstChild); }
    }
  }); } catch (e) {}
})();
