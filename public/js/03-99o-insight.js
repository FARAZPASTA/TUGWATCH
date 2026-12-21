/* ═══════════════════════════════════════════════════════════════════════
   9.91 — Insight
   14 · 💹 Tug profitability per month: income (invoices) against diesel
        actually used, crew pay, port dues, repairs & dry dock, spares /
        materials and other expenses — per tug, per month, with cost per
        running hour.
   39 · 📈 This year vs last year: same dates compared per tug — income,
        cost, profit, diesel per running hour, breakdowns, off hire.
   20 · 💾 Backup status on the dashboard: nightly cloud backup, e-mail,
        restore point — red if nothing for a week.
   5  · 📲 Monday summary: first open on Monday shows the week's summary
        (expiries, waiting at the port office, fuel alerts, off hire,
        where each tug is, maintenance due) — share on WhatsApp in one tap.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function addD(d, n) { return new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
  function fd(d) { try { return d ? fmtDate(String(d).slice(0, 10)) : '—'; } catch (e) { return d || '—'; } }
  function vn(id) { try { return vname(id); } catch (e) { return id; } }
  function vs() { return (DB.vessels || []).filter(Boolean); }
  function num(v) { var n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isNaN(n) ? 0 : n; }
  function inr(n) { var neg = n < 0; n = Math.abs(Math.round(n || 0)); return (neg ? '−' : '') + '₹ ' + n.toLocaleString('en-IN'); }
  function L(k) { return (DB[k] || []).filter(Boolean); }
  function boss() { return !!(window.CU && /master|admin/i.test(CU.role || '')); }
  function dateOf(r) { var d = r.date || r.month || r.dockOut || r.dockIn || r.fixedOn || ''; if (!d && r._ts) { var m = String(r._ts).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (m) d = m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2); } return String(d).slice(0, 10); }
  function inRange(d, a, b) { if (!d) return false; if (d.length === 7) return d >= a.slice(0, 7) && d <= b.slice(0, 7); return d >= a && d <= b; }
  function addPage(id, label, after, hook, icon, kw) {
    var t = setInterval(function () {
      var dash = $i('p-dashboard'), anchor = document.querySelector('.nav-item[data-page="' + after + '"]'); if (!dash || !anchor) return;
      if (!$i('p-' + id)) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-' + id; dash.parentNode.appendChild(d); }
      if (!document.querySelector('.nav-item[data-page="' + id + '"]')) { var n = document.createElement('div'); n.className = 'nav-item'; n.setAttribute('data-page', id); n.textContent = label; anchor.parentNode.insertBefore(n, anchor.nextSibling); }
      try { PAGE_HOOKS[id] = hook; PAGE_TITLES[id] = label; } catch (e) {}
      try { if (typeof SYSTEM_SEARCH_PAGES !== 'undefined') SYSTEM_SEARCH_PAGES.push({ name: label, keywords: kw, icon: icon, page: id, sub: label }); } catch (e) {}
      clearInterval(t);
    }, 800);
  }

  /* ═════════════ 14 · PROFITABILITY ═════════════ */
  var HEADS = [['income', 'Income (invoiced)'], ['diesel', 'Diesel used'], ['crew', 'Crew pay'], ['port', 'Port dues'], ['repairs', 'Repairs & dry dock'], ['spares', 'Spares & materials'], ['other', 'Other expenses']];
  function money(vid, a, b) {
    var x = { income: 0, diesel: 0, crew: 0, port: 0, repairs: 0, spares: 0, other: 0, meHrs: 0, litres: 0, dieselNote: '' };
    L('invoices').forEach(function (r) { if (r.vessel === vid && inRange(dateOf(r), a, b)) x.income += num(r.subtotal != null && r.subtotal !== '' ? r.subtotal : r.total); });
    try { var R = window.TWFuelCore.costs(DB.hsd || {}, DB.bunkerReceipts || [], vs(), (DB.masterConfig && DB.masterConfig.fuelCost) || {}, a, b); var p = (R.per || []).filter(function (q) { return q.vid === vid; })[0]; if (p) { x.diesel = p.cost || 0; x.litres = p.litres; x.meHrs = p.meHrs; if (p.cost == null && p.litres) x.dieselNote = 'no diesel rate'; } } catch (e) {}
    L('salaries').forEach(function (r) { if (r.vessel === vid && inRange(r.month || dateOf(r), a, b)) x.crew += num(r.net != null ? r.net : r.gross); });
    L('portDues').forEach(function (r) { if (r.vessel === vid && inRange(dateOf(r), a, b)) x.port += num(r.total); });
    L('engBreakdowns').forEach(function (r) { if (r.vessel === vid && inRange(r.date, a, b)) x.repairs += num(r.cost); });
    L('workOrders').forEach(function (r) { if (r.vessel === vid && inRange(r.due || dateOf(r), a, b)) x.repairs += num(r.cost); });
    L('drydocks').forEach(function (r) { if (r.vessel === vid && inRange(dateOf(r), a, b)) x.repairs += typeof drydockWorkCost === 'function' ? num(drydockWorkCost(r)) : num(r.totalCost); });
    L('materials').forEach(function (r) { if (r.vessel === vid && inRange(dateOf(r), a, b)) x.spares += num(r.cost); });
    L('vesselPOs').forEach(function (r) { if (r.vessel === vid && inRange(dateOf(r), a, b)) x.spares += num(r.total); });
    L('expenses').forEach(function (r) { if (r.vessel === vid && inRange(dateOf(r), a, b)) x.other += num(r.total != null ? r.total : r.amount); });
    x.cost = x.diesel + x.crew + x.port + x.repairs + x.spares + x.other; x.profit = x.income - x.cost;
    return x;
  }
  window.twTugMoney = money;
  function months(y) { var out = []; for (var i = 1; i <= 12; i++) { var m = y + '-' + ('0' + i).slice(-2), last = new Date(y, i, 0).getDate(); out.push([m, m + '-01', m + '-' + ('0' + last).slice(-2)]); } return out; }
  var PST = { y: new Date().getFullYear(), v: '', view: 'tugs' };
  window.twRenderProfit = function () {
    var host = $i('p-tug-profit'); if (!host) return;
    if (!boss()) { host.innerHTML = '<div class="data-card" style="padding:24px">🔒 Only the Master and Admins can see this.</div>'; return; }
    var y = PST.y, a = y + '-01-01', b = (y === new Date().getFullYear() ? td() : y + '-12-31');
    var rows = vs().filter(function (v) { return !PST.v || v.id === PST.v; }).map(function (v) { return { v: v, x: money(v.id, a, b) }; });
    var T = { income: 0, cost: 0, profit: 0 }; rows.forEach(function (r) { T.income += r.x.income; T.cost += r.x.cost; T.profit += r.x.profit; });
    var h = '<div class="page-hdr"><div><div class="page-hdr-title">💹 Tug Profitability</div><div style="font-size:11.5px;color:var(--t3)">Income (invoices without GST) against what each tug costs: diesel actually used (fuel log × bunker rate), crew pay, port dues, repairs & dry dock, spares and expenses. 🔒 Master & Admins.</div></div><div style="display:flex;gap:6px;flex-wrap:wrap">'
      + '<select class="fi" style="width:auto" onchange="twProfitSet(\'y\',+this.value)">' + [y - 2, y - 1, y, y + 1].map(function (x) { return '<option' + (x === y ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>'
      + '<select class="fi" style="width:auto" onchange="twProfitSet(\'v\',this.value)"><option value="">All tugs</option>' + vs().map(function (v) { return '<option value="' + E(v.id) + '"' + (v.id === PST.v ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select><button class="btn btn-outline btn-sm" onclick="twProfitExcel()">📊 Excel</button></div></div>';
    h += '<div class="tw-pf-k"><div><span>Income ' + y + '</span><b style="color:#166534">' + inr(T.income) + '</b></div><div><span>Cost</span><b style="color:#b91c1c">' + inr(T.cost) + '</b></div><div><span>Profit</span><b style="color:' + (T.profit >= 0 ? '#166534' : '#b91c1c') + '">' + inr(T.profit) + '</b></div><div><span>Margin</span><b>' + (T.income ? Math.round(T.profit / T.income * 100) + '%' : '—') + '</b></div></div>';
    var mx = Math.max.apply(null, rows.map(function (r) { return Math.max(r.x.income, r.x.cost); }).concat([1]));
    h += '<div class="data-card" style="padding:0;overflow:auto;margin-bottom:12px"><table class="tw-brc-t"><thead><tr><th>Tug</th>' + HEADS.map(function (k) { return '<th>' + k[1] + '</th>'; }).join('') + '<th>Total cost</th><th>Profit</th><th>Cost / M/E hour</th><th></th></tr></thead><tbody>'
      + rows.map(function (r) { var x = r.x; return '<tr><td><b>' + E(r.v.name) + '</b></td>' + HEADS.map(function (k) { return '<td>' + (x[k[0]] ? inr(x[k[0]]) : '—') + (k[0] === 'diesel' && x.litres ? '<small>' + Math.round(x.litres).toLocaleString('en-IN') + ' L' + (x.dieselNote ? ' · ' + x.dieselNote : '') + '</small>' : '') + '</td>'; }).join('') + '<td><b>' + inr(x.cost) + '</b></td><td><b style="color:' + (x.profit >= 0 ? '#166534' : '#b91c1c') + '">' + inr(x.profit) + '</b></td><td>' + (x.meHrs ? inr(x.cost / x.meHrs) : '—') + '</td><td style="min-width:140px"><div class="tw-pf-b"><i style="width:' + (x.income / mx * 100) + '%;background:#22c55e"></i></div><div class="tw-pf-b"><i style="width:' + (x.cost / mx * 100) + '%;background:#ef4444"></i></div></td></tr>'; }).join('') + '</tbody></table></div>';
    var ms = months(y).filter(function (m) { return m[1] <= td(); });
    h += '<div class="data-card" style="padding:0;overflow:auto"><div style="padding:10px 14px;font-weight:800">Month by month' + (PST.v ? ' — ' + E(vn(PST.v)) : ' — all tugs') + '</div><table class="tw-brc-t"><thead><tr><th>Month</th><th>Income</th><th>Diesel</th><th>Crew</th><th>Port dues</th><th>Repairs</th><th>Spares</th><th>Other</th><th>Total cost</th><th>Profit</th></tr></thead><tbody>'
      + ms.map(function (m) { var s = { income: 0, diesel: 0, crew: 0, port: 0, repairs: 0, spares: 0, other: 0, cost: 0, profit: 0 }; vs().filter(function (v) { return !PST.v || v.id === PST.v; }).forEach(function (v) { var x = money(v.id, m[1], m[2] < td() ? m[2] : td()); Object.keys(s).forEach(function (k) { s[k] += x[k] || 0; }); }); return '<tr><td><b>' + m[0] + '</b></td>' + ['income', 'diesel', 'crew', 'port', 'repairs', 'spares', 'other', 'cost'].map(function (k) { return '<td>' + (s[k] ? inr(s[k]) : '—') + '</td>'; }).join('') + '<td><b style="color:' + (s.profit >= 0 ? '#166534' : '#b91c1c') + '">' + inr(s.profit) + '</b></td></tr>'; }).join('') + '</tbody></table></div>'
      + '<div style="font-size:11.5px;color:var(--t3);margin-top:8px">Income is taken from invoices that have a tug selected. Trips in the Trip Register are not counted as income until they are invoiced.</div>';
    host.innerHTML = h;
  };
  window.twProfitSet = function (k, v) { PST[k] = v; twRenderProfit(); };
  window.twProfitExcel = function () {
    var y = PST.y, rows = [['Tug', 'Month'].concat(HEADS.map(function (k) { return k[1]; })).concat(['Diesel litres', 'M/E hours', 'Total cost', 'Profit'])];
    vs().forEach(function (v) { months(y).forEach(function (m) { if (m[1] > td()) return; var x = money(v.id, m[1], m[2]); rows.push([v.name, m[0]].concat(HEADS.map(function (k) { return Math.round(x[k[0]]); })).concat([Math.round(x.litres), Math.round(x.meHrs), Math.round(x.cost), Math.round(x.profit)])); }); });
    if (typeof twExcelDownload === 'function') twExcelDownload([{ name: 'Profitability ' + y, rows: rows }], 'TugWatch_Tug_Profitability_' + y);
  };
  addPage('tug-profit', 'Tug Profitability', 'financials', 'twRenderProfit', '💹', 'profit profitability income cost per tug margin earnings');

  /* ═════════════ 39 · YEAR ON YEAR ═════════════ */
  function ops(vid, a, b) {
    var x = money(vid, a, b), bdH = 0, bdN = 0, ohH = 0;
    L('engBreakdowns').forEach(function (r) { if (r.vessel === vid && inRange(r.date, a, b)) { bdN++; bdH += num(r.downHrs); } });
    try { ohH = twOffHireHours(vid, a, b); } catch (e) {}
    x.bdN = bdN; x.bdH = bdH; x.ohD = ohH / 24; x.lph = x.meHrs ? x.litres / x.meHrs : 0;
    return x;
  }
  var YST = { v: '' };
  window.twRenderYoY = function () {
    var host = $i('p-yoy'); if (!host) return;
    var t = td(), y = +t.slice(0, 4), a1 = y + '-01-01', b1 = t, a0 = (y - 1) + '-01-01', b0 = (y - 1) + t.slice(4);
    var M = [['income', 'Income', 'money', 1], ['cost', 'Total cost', 'money', -1], ['profit', 'Profit', 'money', 1], ['litres', 'Diesel used (L)', 'n', -1], ['meHrs', 'M/E running hours', 'n', 0], ['lph', 'Diesel per M/E hour (L)', 'd', -1], ['bdN', 'Breakdowns', 'n', -1], ['bdH', 'Breakdown hours', 'n', -1], ['ohD', 'Off hire days', 'd', -1]];
    var money_ok = boss();
    if (!money_ok) M = M.filter(function (m) { return m[2] !== 'money'; });
    var fmtv = function (v, k) { return k === 'money' ? inr(v) : k === 'd' ? (Math.round(v * 10) / 10).toLocaleString('en-IN') : Math.round(v).toLocaleString('en-IN'); };
    var list = vs().filter(function (v) { return !YST.v || v.id === YST.v; });
    var h = '<div class="page-hdr"><div><div class="page-hdr-title">📈 This year vs last year</div><div style="font-size:11.5px;color:var(--t3)">1 Jan – ' + fd(t) + ' ' + y + ' compared with the same dates in ' + (y - 1) + '. Green = better, red = worse.</div></div><div style="display:flex;gap:6px"><select class="fi" style="width:auto" onchange="window.__yy=1;twYoYSet(this.value)"><option value="">Whole fleet</option>' + vs().map(function (v) { return '<option value="' + E(v.id) + '"' + (v.id === YST.v ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select></div></div>';
    var sum = function (a, b) { var s = {}; list.forEach(function (v) { var x = ops(v.id, a, b); M.forEach(function (m) { s[m[0]] = (s[m[0]] || 0) + (m[0] === 'lph' ? 0 : x[m[0]] || 0); }); s.litres2 = (s.litres2 || 0) + x.litres; s.me2 = (s.me2 || 0) + x.meHrs; }); s.lph = s.me2 ? s.litres2 / s.me2 : 0; return s; };
    var A = sum(a0, b0), B = sum(a1, b1);
    h += '<div class="tw-yy">' + M.map(function (m) {
      var o = A[m[0]] || 0, n = B[m[0]] || 0, ch = o ? (n - o) / Math.abs(o) * 100 : (n ? 100 : 0), good = m[3] === 0 ? null : (m[3] > 0 ? n >= o : n <= o);
      return '<div><span>' + m[1] + '</span><b>' + fmtv(n, m[2]) + '</b><small>' + (y - 1) + ': ' + fmtv(o, m[2]) + '</small><em style="color:' + (good == null || n === o ? 'var(--t3)' : good ? '#16a34a' : '#dc2626') + '">' + (n === o ? '=' : (ch > 0 ? '▲ ' : '▼ ') + Math.abs(Math.round(ch)) + '%') + '</em></div>';
    }).join('') + '</div>';
    if (!YST.v) h += '<div class="data-card" style="padding:0;overflow:auto;margin-top:12px"><table class="tw-brc-t"><thead><tr><th>Tug</th>' + M.map(function (m) { return '<th>' + m[1] + '<small>' + (y - 1) + ' → ' + y + '</small></th>'; }).join('') + '</tr></thead><tbody>' + vs().map(function (v) { var o = ops(v.id, a0, b0), n = ops(v.id, a1, b1); return '<tr><td><b>' + E(v.name) + '</b></td>' + M.map(function (m) { var good = m[3] === 0 ? null : (m[3] > 0 ? n[m[0]] >= o[m[0]] : n[m[0]] <= o[m[0]]); return '<td>' + fmtv(o[m[0]] || 0, m[2]) + ' → <b style="color:' + (good == null || n[m[0]] === o[m[0]] ? 'inherit' : good ? '#16a34a' : '#dc2626') + '">' + fmtv(n[m[0]] || 0, m[2]) + '</b></td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    var mm = [], mo = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], key = money_ok ? 'profit' : 'litres';
    for (var i = 1; i <= 12; i++) { var p = ('0' + i).slice(-2), l0 = new Date(y - 1, i, 0).getDate(), l1 = new Date(y, i, 0).getDate(); var s0 = sum((y - 1) + '-' + p + '-01', (y - 1) + '-' + p + '-' + l0), s1 = (y + '-' + p + '-01') <= t ? sum(y + '-' + p + '-01', y + '-' + p + '-' + l1 < t ? y + '-' + p + '-' + l1 : t) : null; mm.push([mo[i - 1], s0[key] || 0, s1 ? s1[key] || 0 : null]); }
    var mx = Math.max.apply(null, mm.map(function (r) { return Math.max(Math.abs(r[1]), Math.abs(r[2] || 0)); }).concat([1]));
    h += '<div class="data-card" style="padding:12px 14px;margin-top:12px"><b>' + (money_ok ? 'Profit' : 'Diesel used') + ' by month</b> <span style="font-size:11.5px;color:var(--t3)">grey ' + (y - 1) + ' · blue ' + y + '</span><div class="tw-yy-ch">' + mm.map(function (r) { return '<div><div class="bars"><i style="height:' + (Math.abs(r[1]) / mx * 100) + '%;background:#cbd5e1' + (r[1] < 0 ? ';opacity:.5' : '') + '" title="' + (y - 1) + ': ' + fmtv(r[1], money_ok ? 'money' : 'n') + '"></i>' + (r[2] == null ? '' : '<i style="height:' + (Math.abs(r[2]) / mx * 100) + '%;background:' + (r[2] < 0 ? '#ef4444' : '#2563eb') + '" title="' + y + ': ' + fmtv(r[2], money_ok ? 'money' : 'n') + '"></i>') + '</div><span>' + r[0] + '</span></div>'; }).join('') + '</div></div>';
    host.innerHTML = h;
  };
  window.twYoYSet = function (v) { YST.v = v; twRenderYoY(); };
  addPage('yoy', 'Year on Year', 'tug-profit', 'twRenderYoY', '📈', 'year on year compare last year trend improvement');

  /* ═════════════ 20 · BACKUP STATUS ═════════════ */
  var BK = { at: 0, meta: null, latest: null, loaded: 0 };
  function loadBk() {
    if (!boss() || typeof FB_DB === 'undefined' || !FB_DB || Date.now() - BK.loaded < 10 * 60 * 1000) return;
    BK.loaded = Date.now();
    try { FB_DB.ref('tugwatch_backups_meta/auto').once('value').then(function (s) { BK.meta = s.val(); draw(); }).catch(function () {}); } catch (e) {}
    try { FB_DB.ref('tugwatch_backups_meta/latest').once('value').then(function (s) { BK.latest = s.val(); draw(); }).catch(function () {}); } catch (e) {}
  }
  function bkState() {
    var last = BK.meta && BK.meta.last && BK.meta.last.at, rp = BK.latest && Date.parse(BK.latest.timestamp || ''), local = localStorage.getItem('tw_last_cloud_backup_date');
    var best = Math.max(last || 0, rp || 0, local ? Date.parse(local + 'T12:00:00') : 0), age = best ? (Date.now() - best) / 864e5 : null;
    var mail = BK.meta && BK.meta.mail;
    return { best: best, age: age, last: last, rp: rp, mail: mail, col: age == null || age > 7 ? 'red' : age > 1.6 ? 'amber' : 'green' };
  }
  function draw() {
    var dash = $i('p-dashboard'); if (!dash || !boss()) return;
    var s = bkState(), box = $i('tw-bk-dash');
    if (!box) { box = document.createElement('div'); box.id = 'tw-bk-dash'; dash.appendChild(box); }
    var when = function (t) { return t ? new Date(t).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'never'; };
    box.className = 'tw-bk ' + s.col;
    box.innerHTML = '<b>' + (s.col === 'green' ? '💾 Backups OK' : s.col === 'amber' ? '💾 Backup is ' + Math.floor(s.age) + ' days old' : '⛔ No backup for ' + (s.age == null ? 'a long time' : Math.floor(s.age) + ' days')) + '</b>'
      + '<span>Nightly cloud backup: <b>' + when(s.last) + '</b>' + (s.mail ? ' · e-mail ' + (s.mail.ok ? '✓ sent' + (s.mail.at ? ' ' + when(s.mail.at) : '') : '✗ ' + E(s.mail.error || 'failed')) : '') + '</span>'
      + '<span>Restore point: <b>' + when(s.rp) + '</b></span>'
      + '<a href="#" onclick="event.preventDefault();go(\'backup\')">Backups →</a>';
  }
  setInterval(function () { try { loadBk(); var d = $i('p-dashboard'); if (d && d.classList.contains('on') && !$i('tw-bk-dash')) draw(); } catch (e) {} }, 3000);
  window.twBackupState = bkState;

  /* ═════════════ 5 · MONDAY SUMMARY ═════════════ */
  function summaryText() {
    var lines = ['*TugWatch — week of ' + fd(td()) + '*'], it = [];
    try { it = twAlertItems().filter(function (i) { return !i.ack && !i.done; }); } catch (e) {}
    var sec = function (title, arr, f) { if (!arr.length) return; lines.push('', '*' + title + '* (' + arr.length + ')'); arr.slice(0, 12).forEach(function (x) { lines.push('• ' + f(x)); }); if (arr.length > 12) lines.push('• … and ' + (arr.length - 12) + ' more'); };
    var isE = window.twIsExpiry || function (i) { return i.days != null; }, when = function (i) { return i.what + ' — ' + i.who + ' (' + (i.days < 0 ? Math.abs(i.days) + ' d overdue' : i.days === 0 ? 'TODAY' : 'in ' + i.days + ' d · ' + fd(i.date)) + ')'; };
    var big = function (title, arr) { if (!arr.length) return; lines.push('', '*' + title + '* (' + arr.length + ')'); arr.slice(0, 40).forEach(function (x) { lines.push('• ' + when(x)); }); if (arr.length > 40) lines.push('• … and ' + (arr.length - 40) + ' more — open Alerts'); };
    big('🟠 Expiring in the next 30 days', it.filter(function (i) { return isE(i) && i.days >= 0 && i.days <= 30; }).sort(function (a, b) { return a.days - b.days; }));
    big('🔴 Already expired', it.filter(function (i) { return isE(i) && i.days < 0; }).sort(function (a, b) { return b.days - a.days; }));
    sec('🟣 Waiting at the port office', it.filter(function (i) { return i.app; }), function (i) { return i.what + ' — ' + i.who + (i.note ? ' (' + i.note + ')' : ''); });
    sec('⛽ Fuel log', it.filter(function (i) { return /Fuel log/.test(i.kind); }), function (i) { return i.what + ' — ' + i.who; });
    var off = vs().map(function (v) { try { return [v, twOffHireNow(v.id)]; } catch (e) { return [v, null]; } }).filter(function (x) { return x[1]; });
    sec('🔴 Off hire', off, function (x) { return x[0].name + ' — ' + x[1].reason + ' since ' + String(x[1].from).replace('T', ' '); });
    sec('🗓 Maintenance due', it.filter(function (i) { return i.kind === 'Planned maintenance'; }), function (i) { return i.who + ': ' + i.what; });
    try { var wn = TWPC.whereNow(); if (wn.length) { lines.push('', '*📍 Where the tugs are*'); wn.forEach(function (w) { lines.push('• ' + w.v.name + ' — ' + (w.t === 'at' ? 'at ' + w.port + ' since ' + fd(w.since) : w.t === 'sail' ? 'sailing ' + w.from + ' → ' + w.port : 'left ' + w.port + (w.next ? ' for ' + w.next : ''))); }); } } catch (e) {}
    if (lines.length === 1) lines.push('', 'All clear ✓');
    return lines.join('\n');
  }
  window.twWeekSummaryText = summaryText;
  window.twWeekSummary = function () {
    var t = summaryText(), old = $i('tw-wk'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-wk'; m.className = 'overlay on'; m.style.zIndex = 10070;
    var html = E(t).replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
    m.innerHTML = '<div class="modal" style="max-width:620px;max-height:90vh;display:flex;flex-direction:column"><div class="modal-title">📲 Week summary</div><div class="modal-sub">Shown on the first open every Monday. Send it to the team on WhatsApp in one tap.</div><div style="overflow:auto;flex:1;min-height:0;font-size:13px;line-height:1.55;background:var(--s2,#f8fafc);border-radius:12px;padding:12px 14px">' + html + '</div>'
      + '<div class="modal-footer"><label style="display:flex;gap:6px;align-items:center;font-size:12px;margin-right:auto"><input type="checkbox" id="wk-off"' + (localStorage.getItem('tw_wk_off') ? ' checked' : '') + '> Don’t show on Mondays</label><button class="btn btn-ghost" onclick="document.getElementById(\'tw-wk\').remove()">Close</button><button class="btn btn-outline" id="wk-copy">📋 Copy</button><button class="btn btn-primary" id="wk-wa" style="background:#16a34a;border-color:#16a34a">💬 WhatsApp</button></div></div>';
    document.body.appendChild(m);
    $i('wk-off').onchange = function () { if (this.checked) localStorage.setItem('tw_wk_off', '1'); else localStorage.removeItem('tw_wk_off'); };
    $i('wk-copy').onclick = function () { try { navigator.clipboard.writeText(t); toast('Copied ✓', 'var(--ok)'); } catch (e) {} };
    $i('wk-wa').onclick = function () { window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank'); try { audit('Week summary shared on WhatsApp', 'var(--t3)'); } catch (e) {} };
  };
  setInterval(function () {
    if (!window.DB || !window.CU || !boss() || localStorage.getItem('tw_wk_off')) return;
    var d = new Date(); if (d.getDay() !== 1) return;
    var k = 'tw_wk_' + (CU.username || '') + '_' + td(); if (localStorage.getItem(k)) return;
    if (document.querySelector('.overlay.on, #tw-pin-lock')) return;
    localStorage.setItem(k, '1'); twWeekSummary();
  }, 15000);
  setInterval(function () {
    if (!boss()) return;
    var due = $i('p-due'), hd = due && due.querySelector('.page-hdr > div:last-child');
    if (hd && !hd.querySelector('.tw-wk-btn')) hd.insertAdjacentHTML('afterbegin', '<button class="btn btn-outline btn-sm tw-wk-btn" onclick="twWeekSummary()">📲 Week summary</button>');
    var bk = $i('tw-bk-dash'); if (bk && !bk.querySelector('.tw-wk-btn')) bk.insertAdjacentHTML('beforeend', '<button class="btn btn-outline btn-sm tw-wk-btn" onclick="twWeekSummary()">📲 Week summary</button>');
  }, 2000);

  var st = document.createElement('style');
  st.textContent = '.tw-pf-k{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:0 0 12px}.tw-pf-k>div{background:var(--s1,#fff);border:1px solid var(--b1,#eef0f3);border-radius:12px;padding:10px 14px}.tw-pf-k span{display:block;font-size:11.5px;color:var(--t3);font-weight:700}.tw-pf-k b{font-size:20px}@media(max-width:700px){.tw-pf-k{grid-template-columns:1fr 1fr}}'
    + '.tw-pf-b{height:6px;background:var(--s2,#f1f5f9);border-radius:6px;overflow:hidden;margin:2px 0}.tw-pf-b i{display:block;height:100%}'
    + '.tw-yy{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px}.tw-yy>div{background:var(--s1,#fff);border:1px solid var(--b1,#eef0f3);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:2px}.tw-yy span{font-size:11.5px;color:var(--t3);font-weight:700}.tw-yy b{font-size:19px}.tw-yy small{font-size:11.5px;color:var(--t3)}.tw-yy em{font-style:normal;font-weight:800;font-size:12.5px}'
    + '.tw-yy-ch{display:grid;grid-template-columns:repeat(12,1fr);gap:6px;height:150px;align-items:end;margin-top:10px}.tw-yy-ch>div{display:flex;flex-direction:column;align-items:center;height:100%}.tw-yy-ch .bars{flex:1;width:100%;display:flex;gap:2px;align-items:flex-end;justify-content:center}.tw-yy-ch i{width:42%;border-radius:3px 3px 0 0;min-height:2px}.tw-yy-ch span{font-size:10.5px;color:var(--t3);margin-top:3px}'
    + '.tw-bk{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center;border-radius:12px;padding:9px 14px;margin:12px 0;font-size:12.5px;border:1px solid}.tw-bk.green{background:#f0fdf4;border-color:#bbf7d0;color:#166534}.tw-bk.amber{background:#fffbeb;border-color:#fde68a;color:#92400e}.tw-bk.red{background:#fef2f2;border-color:#fecaca;color:#991b1b}.tw-bk a{margin-left:auto;font-weight:800}';
  document.head.appendChild(st);
})();
