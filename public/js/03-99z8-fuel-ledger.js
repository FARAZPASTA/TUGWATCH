/* ═══════════════════════════════════════════════════════════════════════
   9.98.5 — Fuel ledger & averages (in the layout of the tugs’ own sheets)
   F1 running hours from the hour meters (today − yesterday); typed hours
      that do not match the meters are flagged, “use meter hours” fixes them
   F2 averages, as in the sheet: Average = main litres ÷ RPM running,
      Hour average = main litres ÷ hour-meter hours (both engines),
      RPM / HM ratio; DG litres per hour; month averages per tug and a
      fleet table that shows which tug burns more than its own normal
   F3 the month ledger — one tug, one month: opening readings on top, a
      line per day, totals and closing — and Excel in the same layout,
      one sheet per month, with the same formulas
   F4 ⚡ Quick day — a few numbers (meters, RPM, litres) and TugWatch
      works out hours, closing and averages
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var PG = 'fuel-ledger';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function n(x) { var v = parseFloat(String(x == null ? '' : x).replace(/,/g, '')); return isNaN(v) ? 0 : v; }
  function has(x) { return x !== '' && x != null && !isNaN(parseFloat(x)) && +x !== 0; }
  function r1(x) { return Math.round(x * 10) / 10; }
  function r2(x) { return Math.round(x * 100) / 100; }
  function vs() { return (DB.vessels || []).filter(function (v) { return v && v.name; }); }
  function vn(id) { var v = vs().filter(function (x) { return x.id === id; })[0]; return v ? v.name : id; }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function fd(d) { try { return fmtDate(d); } catch (e) { return d; } }
  function ym(d) { return String(d || '').slice(0, 7); }
  function addM(y, k) { var d = new Date(y + '-01T00:00:00'); d.setMonth(d.getMonth() + k); return d.toISOString().slice(0, 7); }
  function mname(y) { var d = new Date(y + '-01T00:00:00'); return d.toLocaleString('en-GB', { month: 'short' }).toUpperCase() + '-' + String(d.getFullYear()).slice(2); }
  function hmT(h) { if (h == null) return ''; var m = Math.round(h * 60); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); }
  function typedH(s) { try { var m = TWEngLog.hoursTyped(s); return m == null ? null : m / 60; } catch (e) { return null; } }
  function num(x) { return x == null || x === '' ? '' : (Math.round(x * 10) / 10).toLocaleString('en-IN'); }

  /* ───────── one day of one tug, from the fuel log ───────── */
  function dayOf(e) {
    var T = (e.trips || []).filter(Boolean); if (!T.length) return null;
    var mx = function (f) { var v = 0; T.forEach(function (t) { var x = n(f(t)); if (x > v) v = x; }); return v || null; };
    var sum = function (f) { return T.reduce(function (a, t) { return a + n(f(t)); }, 0); };
    var typed = 0, anyT = false, dgT = 0; T.forEach(function (t) { var h = typedH((t.me || {}).hrs); if (h != null) { typed += h; anyT = true; } var g = typedH((t.dg || {}).hrs); if (g != null) dgT += g; });
    var h0 = T[0].hsd || {}, hl = T[T.length - 1].hsd || {};
    return { date: e.date, vid: e.vessel, trips: T.length, pHM: mx(function (t) { return (t.me || {}).pr; }), sHM: mx(function (t) { return (t.me || {}).sr; }), pRPM: mx(function (t) { return (t.me || {}).prpm; }), sRPM: mx(function (t) { return (t.me || {}).srpm; }),
      main: sum(function (t) { return (t.me || {}).cons; }), dg: sum(function (t) { return (t.dg || {}).cons; }), recv: sum(function (t) { return (t.hsd || {}).recv; }), given: sum(function (t) { return (t.hsd || {}).out; }),
      open: h0.open !== '' && h0.open != null ? n(h0.open) : null, close: hl.close !== '' && hl.close != null ? n(hl.close) : null, typed: anyT ? typed : null, dgH: dgT, key: e.date + '_' + e.vessel,
      loc: T.map(function (t) { return t.loc || t.job || ''; }).filter(Boolean).join(' / ') };
  }
  function daysOf(vid, from, to) {
    var H = DB.hsd || {}, out = [];
    Object.keys(H).forEach(function (k) { var e = H[k]; if (!e || e.vessel !== vid || !e.date || e.date < from || e.date > to) return; var d = dayOf(e); if (d) out.push(d); });
    return out.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  }
  /* the readings on the last day before `date` that had them */
  function readingsBefore(vid, date) {
    var from = new Date(new Date(date + 'T00:00:00').getTime() - 200 * 864e5).toISOString().slice(0, 10);
    var D = daysOf(vid, from, new Date(new Date(date + 'T00:00:00').getTime() - 864e5).toISOString().slice(0, 10)), o = { pHM: null, sHM: null, pRPM: null, sRPM: null, close: null, date: '' };
    D.forEach(function (d) { ['pHM', 'sHM', 'pRPM', 'sRPM'].forEach(function (k) { if (d[k]) o[k] = d[k]; }); if (d.close != null) o.close = d.close; o.date = d.date; });
    return o;
  }
  /* the ledger lines for a tug and month, with the sheet’s arithmetic */
  function ledger(vid, y) {
    var from = y + '-01', to = addM(y, 1) + '-01'; to = new Date(new Date(to + 'T00:00:00').getTime() - 864e5).toISOString().slice(0, 10);
    var op = readingsBefore(vid, from), prev = { pHM: op.pHM, sHM: op.sHM, pRPM: op.pRPM, sRPM: op.sRPM }, lines = [];
    var diff = function (a, b, cap) { if (!a || !b) return { v: null }; var d = a - b; if (d < -0.05) return { v: null, reset: true }; if (cap && d > cap) return { v: null, big: true }; return { v: d }; };
    daysOf(vid, from, to).forEach(function (d) {
      var L = Object.assign({}, d), fl = [];
      var pr = diff(d.pRPM, prev.pRPM), sr = diff(d.sRPM, prev.sRPM), ph = diff(d.pHM, prev.pHM, 30), sh = diff(d.sHM, prev.sHM, 30);
      L.pRun = pr.v; L.sRun = sr.v; L.rpmRun = pr.v != null || sr.v != null ? (pr.v || 0) + (sr.v || 0) : null;
      L.pH = ph.v; L.sH = sh.v; L.hmRun = ph.v != null || sh.v != null ? (ph.v || 0) + (sh.v || 0) : null;
      if (ph.reset || sh.reset) fl.push('hour meter went back (changed / reset?)'); if (ph.big || sh.big) fl.push('hour meter jumped more than 30 h');
      if (pr.reset || sr.reset) fl.push('RPM counter went back');
      L.avgRpm = L.rpmRun ? d.main / L.rpmRun : null; L.hourAvg = L.hmRun ? d.main / L.hmRun : null; L.ratio = L.rpmRun && L.hmRun ? L.rpmRun / L.hmRun : null;
      /* F1 — typed running hours against the meters (both engines run together: take the larger) */
      L.meterH = ph.v != null || sh.v != null ? Math.max(ph.v || 0, sh.v || 0) : null;
      if (L.meterH != null) {
        if (d.typed == null && L.meterH > 0.2) { L.f1 = 'no running hours typed — meters say ' + hmT(L.meterH); L.fix = true; }
        else if (d.typed != null && Math.abs(d.typed - L.meterH) > 0.75 && Math.abs(d.typed - L.meterH) > 0.25 * Math.max(d.typed, L.meterH)) { L.f1 = 'typed ' + hmT(d.typed) + ' h, meters say ' + hmT(L.meterH) + ' h'; L.fix = d.trips === 1; }
      }
      L.flags = fl;
      ['pHM', 'sHM', 'pRPM', 'sRPM'].forEach(function (k) { if (d[k]) prev[k] = d[k]; });
      lines.push(L);
    });
    var tot = lines.reduce(function (a, L) { a.main += L.main; a.dg += L.dg; a.recv += L.recv; a.given += L.given; a.rpm += L.rpmRun || 0; a.hm += L.hmRun || 0; a.dgH += L.dgH || 0; a.typed += L.typed || 0; a.f1 += L.f1 ? 1 : 0; a.mainHm += L.hmRun ? L.main : 0; a.mainRpm += L.rpmRun ? L.main : 0; return a; }, { main: 0, dg: 0, recv: 0, given: 0, rpm: 0, hm: 0, dgH: 0, typed: 0, f1: 0, mainHm: 0, mainRpm: 0 });
    tot.avgRpm = tot.rpm ? tot.mainRpm / tot.rpm : null; tot.hourAvg = tot.hm ? tot.mainHm / tot.hm : null; tot.ratio = tot.rpm && tot.hm ? tot.rpm / tot.hm : null; tot.dgLph = tot.dgH ? tot.dg / tot.dgH : null; tot.lphTyped = tot.typed ? tot.main / tot.typed : null;
    var first = lines[0], last = lines[lines.length - 1];
    tot.open = first ? (first.open != null ? first.open : op.close) : op.close; tot.close = last ? last.close : null;
    return { vid: vid, month: y, opening: op, lines: lines, tot: tot };
  }
  window.twFuelLedger = ledger;
  window.twFl = { dayOf: dayOf, daysOf: daysOf, readingsBefore: readingsBefore, typedH: typedH, hmT: hmT };

  /* ───────── page ───────── */
  (function () {
    var t = setInterval(function () {
      var dash = $i('p-dashboard'), anchor = document.querySelector('#sidebar .nav-item[data-page="fuel"]') || document.querySelector('.nav-item[data-page="hsd-balance"]'); if (!dash || !anchor || !window.CU) return;
      clearInterval(t);
      if (!$i('p-' + PG)) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-' + PG; dash.parentNode.appendChild(d); }
      if (!document.querySelector('.nav-item[data-page="' + PG + '"]')) { var x = document.createElement('div'); x.className = 'nav-item'; x.setAttribute('data-page', PG); x.textContent = 'Fuel ledger & averages'; anchor.parentNode.insertBefore(x, anchor.nextSibling); }
      try { PAGE_HOOKS[PG] = 'twRenderFuelLedger'; PAGE_TITLES[PG] = 'Fuel ledger & averages'; } catch (e) {}
      try { if (typeof SYSTEM_SEARCH_PAGES !== 'undefined') SYSTEM_SEARCH_PAGES.push({ name: 'Fuel ledger & averages', keywords: 'fuel ledger monthly sheet hour meter rpm average hour average ratio efficiency litres per hour quick day', icon: '📒', page: PG, sub: 'Fuel ledger' }); } catch (e) {}
    }, 900);
  })();
  var S = { vid: '', month: '', view: 'ledger' };
  window.twRenderFuelLedger = function () {
    var p = $i('p-' + PG); if (!p) return;
    if (!S.vid) S.vid = (vs()[0] || {}).id || ''; if (!S.month) S.month = ym(td());
    var tabs = [['ledger', '📒 Month ledger'], ['avg', '📈 Averages — all tugs']];
    p.innerHTML = '<div class="page-hdr" style="flex-wrap:wrap;gap:8px"><div><div class="page-hdr-title">📒 Fuel ledger & averages</div><div style="font-size:12px;color:var(--t3)">One tug, one month — like your monthly sheet: meters, RPM, diesel, and the averages. Hours are worked out from the hour meters.</div></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-primary" onclick="twQuickDay()">⚡ Quick day</button><button class="btn btn-outline" onclick="twLedgerExcel()">⬇ Excel (sheet layout)</button></div></div>'
      + '<div class="fl-tabs">' + tabs.map(function (t) { return '<button class="' + (S.view === t[0] ? 'on' : '') + '" onclick="twFlSet(\'view\',\'' + t[0] + '\')">' + t[1] + '</button>'; }).join('') + '</div>'
      + '<div id="fl-body"></div>';
    if (S.view === 'avg') return avgView();
    var L = ledger(S.vid, S.month), T = L.tot, o = L.opening;
    var c = function (x, k) { return '<td class="r">' + (x == null || x === '' ? '' : k === 'h' ? hmT(x) : num(x)) + '</td>'; };
    var avg = function (x, d) { return '<td class="r fl-av">' + (x == null ? '' : x.toFixed(d || 2)) + '</td>'; };
    $i('fl-body').innerHTML = '<div class="fl-bar"><select class="fi" onchange="twFlSet(\'vid\',this.value)">' + vs().map(function (v) { return '<option value="' + E(v.id) + '"' + (v.id === S.vid ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select>'
      + '<button class="btn btn-ghost btn-sm" onclick="twFlSet(\'month\',\'' + addM(S.month, -1) + '\')">◀</button><input class="fi" type="month" value="' + E(S.month) + '" onchange="twFlSet(\'month\',this.value)" style="width:160px"><button class="btn btn-ghost btn-sm" onclick="twFlSet(\'month\',\'' + addM(S.month, 1) + '\')">▶</button></div>'
      + '<div class="fl-cards"><div><b>' + num(T.main) + ' L</b><span>main engines</span></div><div><b>' + num(T.dg) + ' L</b><span>generators</span></div><div><b>' + hmT(T.hm) + '</b><span>engine hours (meters, both)</span></div>'
      + '<div class="hi"><b>' + (T.hourAvg != null ? T.hourAvg.toFixed(1) : '—') + '</b><span>hour average · L per engine-hour</span></div><div><b>' + (T.avgRpm != null ? T.avgRpm.toFixed(2) : '—') + '</b><span>average · L per RPM</span></div><div><b>' + (T.ratio != null ? T.ratio.toFixed(2) : '—') + '</b><span>RPM / HM ratio</span></div><div><b>' + (T.dgLph != null ? T.dgLph.toFixed(1) : '—') + '</b><span>D.G litres per hour</span></div>'
      + '<div class="' + (T.f1 ? 'warn' : '') + '"><b>' + T.f1 + '</b><span>days where typed hours ≠ meters</span></div></div>'
      + (L.lines.length ? '<div class="fl-tw"><table class="fl-t"><thead><tr><th rowspan="2">Date</th><th colspan="5">RPM readings</th><th colspan="5">Hour meter</th><th colspan="6">Diesel (L)</th><th colspan="3">Averages</th><th rowspan="2">Hours check</th></tr>'
        + '<tr><th>Port</th><th>STBD</th><th>Port running</th><th>STBD running</th><th>Total running</th><th>PHM</th><th>STBD</th><th>Port hrs</th><th>STBD hrs</th><th>Total hrs</th><th>Opening</th><th>Main</th><th>DG</th><th>Received</th><th>Given</th><th>Closing</th><th>Average</th><th>Hour avg.</th><th>RPM/HM</th></tr></thead><tbody>'
        + '<tr class="op"><td>Opening' + (o.date ? '<br><small>' + E(fd(o.date)) + '</small>' : '') + '</td>' + c(o.pRPM) + c(o.sRPM) + '<td></td><td></td><td></td>' + c(o.pHM) + c(o.sHM) + '<td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td>' + c(o.close) + '<td></td><td></td><td></td><td></td></tr>'
        + L.lines.map(function (x) { return '<tr' + (x.flags.length ? ' class="fl-bad"' : '') + '><td><a href="#" onclick="event.preventDefault();twFlOpen(\'' + x.key + '\')">' + E(fd(x.date)) + '</a>' + (x.loc ? '<br><small>' + E(x.loc).slice(0, 30) + '</small>' : '') + '</td>' + c(x.pRPM) + c(x.sRPM) + c(x.pRun) + c(x.sRun) + c(x.rpmRun) + c(x.pHM) + c(x.sHM) + c(x.pH) + c(x.sH) + c(x.hmRun)
          + c(x.open) + c(x.main) + c(x.dg) + c(x.recv || '') + c(x.given || '') + c(x.close) + avg(x.avgRpm) + avg(x.hourAvg, 1) + avg(x.ratio)
          + '<td class="fl-chk">' + (x.f1 ? '<span class="fl-w">⚠ ' + E(x.f1) + '</span>' + (x.fix ? ' <button class="btn btn-ghost btn-sm" onclick="twFlUseMeter(\'' + x.key + '\',' + x.meterH + ')">use meter hours</button>' : '') : x.meterH != null ? '<span class="fl-ok">✓ ' + (x.typed != null ? hmT(x.typed) : '') + '</span>' : '') + (x.flags.length ? '<div class="fl-w">⚠ ' + E(x.flags.join('; ')) + '</div>' : '') + '</td></tr>'; }).join('')
        + '<tr class="tot"><td>Total</td><td></td><td></td>' + c(L.lines.reduce(function (a, x) { return a + (x.pRun || 0); }, 0)) + c(L.lines.reduce(function (a, x) { return a + (x.sRun || 0); }, 0)) + c(T.rpm) + '<td></td><td></td>' + c(L.lines.reduce(function (a, x) { return a + (x.pH || 0); }, 0)) + c(L.lines.reduce(function (a, x) { return a + (x.sH || 0); }, 0)) + c(T.hm)
        + c(T.open) + c(T.main) + c(T.dg) + c(T.recv) + c(T.given) + c(T.close) + avg(T.avgRpm) + avg(T.hourAvg, 1) + avg(T.ratio) + '<td></td></tr></tbody></table></div>'
        + '<div class="fl-note"><b>Average</b> = main litres ÷ total RPM running · <b>Hour average</b> = main litres ÷ total hour-meter hours (port + stbd) · <b>RPM/HM</b> = RPM running ÷ hour-meter hours. Days are taken from the fuel log; tap a date to open it.</div>'
        : '<div class="empty" style="padding:30px">No fuel-log days for ' + E(vn(S.vid)) + ' in ' + E(mname(S.month)) + '. Use <b>⚡ Quick day</b> to add one.</div>');
  };
  window.twFlSet = function (k, v) { S[k] = v; twRenderFuelLedger(); };
  window.twFlOpen = function (key) { try { go('fuel'); setTimeout(function () { if (typeof twHsdEdit === 'function') twHsdEdit(key, 0); }, 400); } catch (e) {} };
  window.twFlUseMeter = function (key, h) {
    var e = (DB.hsd || {})[key]; if (!e || !e.trips || e.trips.length !== 1) return; var t = e.trips[0], old = (t.me || {}).hrs || '—';
    if (!confirm('Set the main engine running hours of ' + fd(e.date) + ' to ' + hmT(h) + ' (from the hour meters)? It was ' + old + '.')) return;
    t.me = t.me || {}; t.me.hrs = hmT(h); (t.edits = t.edits || []).push({ at: new Date().toLocaleString('en-IN'), by: (window.CU && CU.name) || '', what: 'running hours ' + old + ' → ' + hmT(h) + ' (from hour meters)' });
    try { saveDB(); TWSync.syncNow(['hsd']); } catch (x) {} try { audit('⏱ Running hours set from hour meters: ' + vn(e.vessel) + ' ' + fd(e.date) + ' ' + old + ' → ' + hmT(h), 'var(--accent)'); } catch (x) {}
    toast('⏱ Running hours set to ' + hmT(h), 'var(--ok)'); twRenderFuelLedger();
  };

  /* ───────── F2 fleet averages ───────── */
  function avgView() {
    var M = []; for (var i = 5; i >= 0; i--) M.push(addM(ym(td()), -i));
    var rows = vs().map(function (v) {
      var C = M.map(function (m) { return ledger(v.id, m).tot; }), hav = C.map(function (t) { return t.hourAvg; }).filter(function (x) { return x != null; }).sort(function (a, b) { return a - b; });
      var med = hav.length ? hav[Math.floor(hav.length / 2)] : null; return { v: v, C: C, med: med };
    }).filter(function (r) { return r.C.some(function (t) { return t.main > 0; }); });
    var cell = function (t, med, m, v) { if (!t.main) return '<td class="r" style="color:var(--t3)">—</td>'; var hv = t.hourAvg, up = hv != null && med ? (hv / med - 1) * 100 : null, cls = up == null ? '' : up > 15 ? 'bad' : up < -15 ? 'good' : '';
      return '<td class="r fl-c ' + cls + '" onclick="twFlSet(\'vid\',\'' + v + '\');twFlSet(\'month\',\'' + m + '\');twFlSet(\'view\',\'ledger\')" title="' + E(num(t.main)) + ' L main · ' + hmT(t.hm) + ' engine hrs · L/RPM ' + (t.avgRpm != null ? t.avgRpm.toFixed(2) : '—') + ' · RPM/HM ' + (t.ratio != null ? t.ratio.toFixed(2) : '—') + '"><b>' + (hv != null ? hv.toFixed(1) : '—') + '</b>' + (up != null && Math.abs(up) >= 5 ? '<small>' + (up > 0 ? '+' : '') + Math.round(up) + '%</small>' : '') + '<div class="fl-sub">' + (t.avgRpm != null ? t.avgRpm.toFixed(2) + ' /RPM' : '') + (t.ratio != null ? ' · ' + t.ratio.toFixed(2) : '') + '</div></td>'; };
    var warn = []; rows.forEach(function (r) { var t = r.C[r.C.length - 1], p = r.C[r.C.length - 2]; [t, p].forEach(function (x, j) { if (x && x.hourAvg != null && r.med && x.hourAvg > r.med * 1.15) warn.push('<b>' + E(r.v.name) + '</b> ' + mname(M[M.length - 1 - j]) + ': ' + x.hourAvg.toFixed(1) + ' L per engine-hour — ' + Math.round((x.hourAvg / r.med - 1) * 100) + '% above its usual ' + r.med.toFixed(1)); }); });
    $i('fl-body').innerHTML = (warn.length ? '<div class="fl-alert">⚠ Burning more than usual:<br>' + warn.join('<br>') + '</div>' : '')
      + (rows.length ? '<div class="fl-tw"><table class="fl-t avg"><thead><tr><th>Tug</th>' + M.map(function (m) { return '<th>' + mname(m) + '</th>'; }).join('') + '<th>Usual (median)</th><th>D.G L/h (this month)</th><th>Hours ≠ meters (this month)</th></tr></thead><tbody>'
        + rows.map(function (r) { var t = r.C[r.C.length - 1]; return '<tr><td><b>' + E(r.v.name) + '</b></td>' + r.C.map(function (x, i) { return cell(x, r.med, M[i], r.v.id); }).join('') + '<td class="r">' + (r.med != null ? r.med.toFixed(1) : '—') + '</td><td class="r">' + (t.dgLph != null ? t.dgLph.toFixed(1) : '—') + '</td><td class="r">' + (t.f1 || '') + '</td></tr>'; }).join('') + '</tbody></table></div>'
        + '<div class="fl-note">Big number = <b>hour average</b> (main litres per engine-hour, from the hour meters). Small = average per RPM · RPM/HM ratio. Red = more than 15% above that tug’s usual; green = more than 15% below. Tap a month to open its ledger.</div>'
        : '<div class="empty" style="padding:30px">No fuel-log data with hour meters for the last 6 months.</div>');
  }

  /* ───────── F3 Excel in the sheet layout ───────── */
  window.twLedgerExcel = function () {
    if (typeof XLSX === 'undefined') return uiAlert('Excel tool not loaded yet — try again in a moment.');
    var old = $i('tw-flx'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-flx'; m.className = 'overlay on'; m.style.zIndex = 10060;
    m.innerHTML = '<div class="modal" style="max-width:460px"><div class="modal-title">⬇ Excel — monthly sheet layout</div><div class="modal-sub">One sheet per month, like your BURAQ sheets: RPM readings, hour meter, diesel, average, hour average, given, RPM/HM ratio — with the same formulas.</div>'
      + '<div class="fg"><label class="fl">Tug</label><select class="fi" id="flx-v"><option value="*">All tugs (one file each)</option>' + vs().map(function (v) { return '<option value="' + E(v.id) + '"' + (v.id === S.vid ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select></div>'
      + '<div style="display:flex;gap:8px"><div class="fg" style="flex:1"><label class="fl">From month</label><input class="fi" type="month" id="flx-a" value="' + E(addM(S.month || ym(td()), -2)) + '"></div><div class="fg" style="flex:1"><label class="fl">To month</label><input class="fi" type="month" id="flx-b" value="' + E(S.month || ym(td())) + '"></div></div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-flx\').remove()">Cancel</button><button class="btn btn-primary" id="flx-go">⬇ Download</button></div></div>';
    document.body.appendChild(m);
    $i('flx-go').onclick = function () { var a = $i('flx-a').value, b = $i('flx-b').value, v = $i('flx-v').value; if (!a || !b || a > b) return uiAlert('Pick the months.'); (v === '*' ? vs().map(function (x) { return x.id; }) : [v]).forEach(function (id) { book(id, a, b); }); m.remove(); };
  };
  function book(vid, a, b) {
    var wb = XLSX.utils.book_new(), any = false;
    for (var y = a; y <= b; y = addM(y, 1)) {
      var L = ledger(vid, y), o = L.opening, A = [], f = function (s) { return { t: 'n', f: s }; };
      A.push(['', 'RPM Readings', '', '', '', '', 'HM', '', '', '', '', 'Diesel', '', '', '', '', '', 'HMA', '', '', 'TugWatch']);
      A.push(['Date', 'Port', 'STBD', 'Port Running', 'STBD Running', 'Total Running', 'PHM', 'STBD', 'Port Hour Running', 'STBD Hour Running', 'Total Running', 'Opening', 'Main', 'DG', 'Average', 'Received', 'Closing', 'HOUR AVERAGE', 'GIVEN', 'RPM/HM RATIO', 'Hours typed']);
      var q0 = function (v) { return v ? Math.round(v * 100) / 100 : ''; };
      A.push(['', q0(o.pRPM), q0(o.sRPM), '', '', '', q0(o.pHM), q0(o.sHM), '', '', '', '', '', '', '', '', o.close != null ? o.close : '', '', '', '', '']);
      L.lines.forEach(function (x, i) {
        var r = i + 4, p = r - 1; any = true;
        var q = function (v) { return v ? Math.round(v * 100) / 100 : ''; };
        A.push([new Date(x.date + 'T00:00:00'), q(x.pRPM), q(x.sRPM), f('IF(AND(B' + r + '<>"",B' + p + '<>""),B' + r + '-B' + p + ',"")'), f('IF(AND(C' + r + '<>"",C' + p + '<>""),C' + r + '-C' + p + ',"")'), f('IF(D' + r + '="","",D' + r + '+E' + r + ')'),
          q(x.pHM), q(x.sHM), f('IF(AND(G' + r + '<>"",G' + p + '<>""),G' + r + '-G' + p + ',"")'), f('IF(AND(H' + r + '<>"",H' + p + '<>""),H' + r + '-H' + p + ',"")'), f('IF(I' + r + '="","",I' + r + '+J' + r + ')'),
          x.open != null ? x.open : f('Q' + p), x.main || 0, x.dg || 0, f('IF(N(F' + r + ')>0,M' + r + '/F' + r + ',"")'), x.recv || 0, f('L' + r + '-M' + r + '-N' + r + '+P' + r + '-S' + r), f('IF(N(K' + r + ')>0,M' + r + '/K' + r + ',"")'), x.given || 0, f('IF(N(K' + r + ')>0,F' + r + '/K' + r + ',"")'), x.typed != null ? hmT(x.typed) : '']);
      });
      if (L.lines.length) { var e = L.lines.length + 3; A.push(['TOTAL', '', '', f('SUM(D4:D' + e + ')'), f('SUM(E4:E' + e + ')'), f('SUM(F4:F' + e + ')'), '', '', f('SUM(I4:I' + e + ')'), f('SUM(J4:J' + e + ')'), f('SUM(K4:K' + e + ')'), '', f('SUM(M4:M' + e + ')'), f('SUM(N4:N' + e + ')'), f('IF(N(F' + (e + 1) + ')>0,M' + (e + 1) + '/F' + (e + 1) + ',"")'), f('SUM(P4:P' + e + ')'), '', f('IF(N(K' + (e + 1) + ')>0,M' + (e + 1) + '/K' + (e + 1) + ',"")'), f('SUM(S4:S' + e + ')'), f('IF(N(K' + (e + 1) + ')>0,F' + (e + 1) + '/K' + (e + 1) + ',"")'), '']); }
      var ws = XLSX.utils.aoa_to_sheet(A, { cellDates: true });
      ws['!merges'] = [{ s: { r: 0, c: 1 }, e: { r: 0, c: 5 } }, { s: { r: 0, c: 6 }, e: { r: 0, c: 10 } }, { s: { r: 0, c: 11 }, e: { r: 0, c: 16 } }];
      ws['!cols'] = [{ wch: 11 }].concat(new Array(20).fill({ wch: 10 }));
      for (var rr = 3; rr < A.length; rr++) { var cA = ws[XLSX.utils.encode_cell({ r: rr, c: 0 })]; if (cA && cA.t === 'd') cA.z = 'dd-mm-yyyy'; ['O', 'R', 'T'].forEach(function (col) { var cc = ws[col + (rr + 1)]; if (cc) cc.z = '0.00'; }); }
      XLSX.utils.book_append_sheet(wb, ws, mname(y));
    }
    if (!any) { toast('No fuel-log days for ' + vn(vid) + ' in those months', 'var(--warn)'); return; }
    XLSX.writeFile(wb, vn(vid).replace(/[^\w]+/g, '_') + '_fuel_' + a + '_to_' + b + '.xlsx');
  }

  /* ───────── F4 quick day ───────── */
  window.twQuickDay = function (vid, date, paste) {
    vid = vid || S.vid || (function () { try { var l = localStorage.getItem('tw_qd_v_' + ((window.CU && CU.username) || '')); if (l && vs().some(function (v) { return v.id === l; })) return l; } catch (e) {} return window.CU && (CU.vessel || CU.vesselId); })() || (vs()[0] || {}).id; date = date || td();
    var old = $i('tw-qd'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-qd'; m.className = 'overlay on'; m.style.zIndex = 10060;
    var f = function (id, l, ph, extra) { return '<div class="fg"><label class="fl">' + l + '</label><input class="fi" id="qd-' + id + '" inputmode="decimal"' + (ph ? ' placeholder="' + E(ph) + '"' : '') + (extra || '') + '></div>'; };
    m.innerHTML = '<div class="modal" style="max-width:720px"><div class="modal-title">⚡ Quick day — fuel & engines</div><div class="modal-sub">Just the readings, like your monthly sheet. TugWatch works out running hours, closing stock and the averages.</div>'
      + '<div class="qd-g"><div class="fg"><label class="fl">Tug</label><select class="fi" id="qd-v">' + vs().map(function (v) { return '<option value="' + E(v.id) + '"' + (v.id === vid ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select></div><div class="fg"><label class="fl">Date</label><input class="fi" type="date" id="qd-d" value="' + E(date) + '"></div><div class="fg" style="grid-column:span 2"><label class="fl">Where / job (optional)</label><input class="fi" id="qd-loc" data-nocaps placeholder="e.g. Kandla — berthing"></div></div>'
      + '<div class="fg" style="margin-top:8px"><label class="fl">🧾 Jobs today — one per line (goes into the fuel log)</label><textarea class="fi" id="qd-job" rows="2" data-nocaps placeholder="STS MV OCEAN / MV SEA 0800-1130\nCREW DV BW LESMES 1300-1700"></textarea><div id="qd-jobn" class="fl-note" style="margin:4px 2px 0"></div></div>'
      + '<div class="fg" style="margin-top:8px"><label class="fl">📲 Paste the WhatsApp reading (optional)</label><textarea class="fi" id="qd-wa" rows="2" data-nocaps placeholder="PHM 133 STBD 235 MAIN 150 DG 22"></textarea><div id="qd-wan" class="fl-note" style="margin:4px 2px 0">Short readings are fine: the last digits of a meter are completed from yesterday’s reading.</div></div>'
      + '<div class="qd-h">Hour meter</div><div class="qd-g">' + f('phm', 'Port (PHM)') + f('shm', 'STBD') + f('prpm', 'Port RPM counter') + f('srpm', 'STBD RPM counter') + f('dg1', 'D.G 1 hour meter', 'optional') + f('dg2', 'D.G 2 hour meter', 'optional') + '</div>'
      + '<div class="qd-h">Diesel (litres)</div><div class="qd-g">' + f('main', 'Main engines') + f('dg', 'D.G') + f('dgh', 'D.G hours (h:mm)', 'optional', ' inputmode="text"') + f('recv', 'Received') + f('given', 'Given out') + '<div class="fg"><label class="fl">Given to</label><input class="fi" id="qd-gto" placeholder="crane / tug name"></div>' + f('close', 'Closing (auto)', 'auto') + f('hrs', 'M/E running hours (auto)', 'from meters', ' inputmode="text"') + '</div>'
      + '<div id="qd-calc" class="qd-calc"></div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-qd\').remove()">Cancel</button><button class="btn btn-primary" onclick="twQuickDaySave()">💾 Save day</button></div></div>';
    document.body.appendChild(m);
    $i('qd-wa').addEventListener('input', function () { twQdPaste(this.value); });
    $i('qd-job').addEventListener('input', twQdJobs);
    m.addEventListener('input', qdCalc); $i('qd-v').addEventListener('change', qdCalc); $i('qd-d').addEventListener('change', qdCalc); qdCalc();
    if (paste) { $i('qd-wa').value = paste; twQdPaste(paste); }
  };
  /* T2 — job lines: “STS MV A / MV B 0800-1130”, “CREW DV BW LESMES 1300-1700”, “TOW BARGE X 0600-1400” */
  var JOBRX = /^\s*(?:\d+[.)]\s*)?(STS|SHIP\s*TO\s*SHIP|CREW(?:\s*TRANSFER|\s*CHANGE)?|TOW(?:ING)?|BERTH(?:ING)?|UN-?BERTH(?:ING)?|SHIFT(?:ING)?|DE-?FENDER(?:ING)?|FENDER(?:ING)?|STAND\s*BY|STANDBY|ASSIST(?:ANCE)?|ESCORT|PILOT(?:AGE)?|MOOR(?:ING)?|UNMOOR(?:ING)?)\b[\s:\-–]*(.*)$/i;
  window.twJobLines = function (txt) {
    var out = [];
    String(txt || '').split(/\n|;/).forEach(function (line) {
      var m = line.match(JOBRX); if (!m) return;
      var kind = m[1].toUpperCase().replace(/\s+/g, ' '), rest = m[2], tm = rest.match(/(\d{1,2}[:.]?\d{2})\s*(?:-|–|TO)\s*(\d{1,2}[:.]?\d{2})/i), st = '', sp = '';
      var t2 = function (x) { x = String(x).replace('.', ':'); if (x.indexOf(':') < 0) x = x.slice(0, -2) + ':' + x.slice(-2); var p = x.split(':'); return String(+p[0]).padStart(2, '0') + ':' + p[1]; };
      if (tm) { st = t2(tm[1]); sp = t2(tm[2]); rest = rest.replace(tm[0], ' '); }
      var ships = rest.replace(/\b(FOR|AT|WITH|BY)\b.*$/i, '').split(/\s*(?:\/|⇄|&|\+|\bAND\b|\bX\b)\s*/i).map(function (x) { return x.trim().replace(/[,.]+$/, ''); }).filter(function (x) { return x.length > 1; });
      var type = /^STS|SHIP TO SHIP/.test(kind) ? 'sts' : /^CREW/.test(kind) ? 'crew' : /FENDER/.test(kind) ? 'fend' : 'one';
      out.push({ raw: line.trim(), kind: kind, type: type, ships: ships, st: st, sp: sp, defend: /^DE-?FENDER/.test(kind) });
    });
    return out;
  };
  window.twQdJobs = function () {
    var J = twJobLines(($i('qd-job') || {}).value), n = $i('qd-jobn'); if (!n) return J;
    n.innerHTML = J.length ? '✓ ' + J.map(function (j) { return '<b>' + E(j.kind) + '</b> ' + E(j.ships.join(' ⇄ ') || '(vessel?)') + (j.st ? ' ' + j.st + '–' + j.sp : ''); }).join(' · ') : (($i('qd-job') || {}).value.trim() ? '<span class="fl-w">Start each line with the job: STS, CREW, TOW, BERTHING, UNBERTHING, SHIFTING, FENDERING, DEFENDERING, STANDBY…</span>' : '');
    return J;
  };
  /* after the day is saved: the jobs go into the fuel log trip and the Trip Register */
  function jobsAfterSave(vid, date, loc, J) {
    if (!J.length) return 0;
    var e = (DB.hsd || {})[date + '_' + vid], t = e && e.trips && e.trips[e.trips.length - 1];
    if (t) {
      t.job = t.job || J.map(function (j) { return j.kind; }).join(' + '); t.assisted = t.assisted || J[0].ships.join(' ⇄ '); t.jobs = J.map(function (j) { return { kind: j.kind, ships: j.ships, st: j.st, sp: j.sp }; });
      var P = J.filter(function (j) { return j.st && j.sp; }).map(function (j) { return { s: j.st, e: j.sp, note: j.kind + ' ' + j.ships.join(' / ') }; }); t.me = t.me || {}; if (P.length && !(t.me.periods || []).length) { t.me.periods = P; t.me.st = P[0].s; t.me.sp = P[P.length - 1].e; }
    }
    if (!(window.twAutoTrips && twAutoTrips())) return 0;   /* the Trip Register is filled by hand */
    if (!Array.isArray(DB.tripRegister)) DB.tripRegister = (DB.tripRegister && typeof DB.tripRegister === 'object' ? Object.keys(DB.tripRegister).map(function (q) { return DB.tripRegister[q]; }).filter(Boolean) : []);
    var nm = function (s) { return String(s || '').toUpperCase().replace(/\b(M\.?\s?V|M\.?\s?T|MV|MT|DV|TUG)\b\.?/g, ' ').replace(/[^A-Z0-9]+/g, ' ').trim(); }, same = function (a, b) { a = nm(a); b = nm(b); return !!a && !!b && (a === b || (' ' + a + ' ').indexOf(' ' + b + ' ') >= 0 || (' ' + b + ' ').indexOf(' ' + a + ' ') >= 0); };
    var made = 0;
    J.forEach(function (j) {
      var x = DB.tripRegister.filter(function (r) { return r && !r.cancelled && r.vid === vid && r.date === date && j.ships.some(function (s) { return [r.ship, r.ship1, r.ship2].some(function (q) { return same(q, s); }); }); })[0];
      if (x) { if (!x.start) x.start = j.st; if (!x.end) x.end = j.sp; if (!x.location) x.location = loc || ''; if (x.plan) { x.plan = 0; x.doneFromHsd = 1; } return; }
      var r = { id: typeof uid === 'function' ? uid() : '_' + Math.random().toString(36).slice(2, 9), vid: vid, date: date, location: loc || '', purpose: j.kind.charAt(0) + j.kind.slice(1).toLowerCase(), agent: '', start: j.st, end: j.sp, wait: '', remarks: 'From Quick day: ' + j.raw, by: String((window.CU && CU.username) || '').toUpperCase(), byName: (window.CU && CU.name) || '', at: Date.now(), src: 'quick-day', hsdLink: e ? { key: date + '_' + vid, ti: e.trips.length - 1 } : null };
      if (j.type === 'sts' && j.ships.length >= 2) { r.sts = 1; r.ship1 = j.ships[0]; r.ship2 = j.ships[1]; r.ship = j.ships[0] + ' ⇄ ' + j.ships[1]; } else { r.ship = j.ships.join(' / '); if (j.type === 'crew') { r.crewT = 1; r.crewRoute = 'Jetty → vessel'; } if (j.type === 'fend') { r.fend = 1; r.fendAct = j.defend ? 'Defendering — return with fenders from the vessel' : 'Fendering — taking fenders to the vessel'; } }
      DB.tripRegister.push(r); made++;
    });
    return made;
  }

  /* N12 — a WhatsApp short reading → the Quick day boxes */
  var WA = [['dg1', /\b(?:P\.?\s?D\.?\s?G|D\.?\s?G\.?\s?-?\s?1\b)\s*(?:HM|H\.M|METER|MTR)?\s*[:=\-]?\s*(\d[\d,]*(?:\.\d+)?)/i], ['dg2', /\b(?:S\.?\s?D\.?\s?G|D\.?\s?G\.?\s?-?\s?2\b)\s*(?:HM|H\.M|METER|MTR)?\s*[:=\-]?\s*(\d[\d,]*(?:\.\d+)?)/i],
    ['dgh', /\bD\.?\s?G\.?\s*(?:HRS|HOURS|HR|RUN)\s*[:=\-]?\s*(\d{1,2}(?:[:.]\d{1,2})?)/i],
    ['prpm', /\b(?:P\.?\s?RPM|PORT\s*RPM)\s*[:=\-]?\s*(\d[\d,]*(?:\.\d+)?)/i], ['srpm', /\b(?:S\.?\s?RPM|STBD\s*RPM|STARBOARD\s*RPM)\s*[:=\-]?\s*(\d[\d,]*(?:\.\d+)?)/i],
    ['phm', /\b(?:P\.?\s?H\.?\s?M|PORT(?:\s*(?:HM|SIDE|METER|M\/E))?)\b(?!\s*RPM)\s*[:=\-]?\s*(\d[\d,]*(?:\.\d+)?)/i], ['shm', /\b(?:S\.?\s?H\.?\s?M|STBD|STARBOARD|STB)(?:\s*(?:HM|SIDE|METER|M\/E))?\b(?!\s*RPM)\s*[:=\-]?\s*(\d[\d,]*(?:\.\d+)?)/i],
    ['main', /\b(?:MAIN|M\.?\/?\s?E|ME\s*CONS|MAIN\s*ENG(?:INE)?S?)\b(?!\s*(?:HM|HRS|HOURS))\s*(?:CONS|LTRS?|L)?\s*[:=\-]?\s*(\d[\d,]*(?:\.\d+)?)/i],
    ['dg', /\bD\.?\s?G\.?(?!\s*-?\s*[12]\b)(?!\s*(?:HRS|HOURS|HR|RUN|HM))\s*(?:CONS|LTRS?|L)?\s*[:=\-]?\s*(\d[\d,]*(?:\.\d+)?)/i],
    ['recv', /\b(?:RECV?D?|RECEIVED|RCVD|RECD|BUNKER(?:ED)?)\s*[:=\-]?\s*(\d[\d,]*(?:\.\d+)?)/i], ['given', /\b(?:GIVEN|GAVE|OUT|TRANSFER(?:RED)?|SUPPLIED)\s*[:=\-]?\s*(\d[\d,]*(?:\.\d+)?)/i],
    ['close', /\b(?:CLOSE|CLOSING|ROB|BAL(?:ANCE)?|STOCK)\s*[:=\-]?\s*(\d[\d,]*(?:\.\d+)?)/i], ['hrs', /\b(?:M\.?\/?E\s*)?(?:RUNNING\s*)?(?:HRS|HOURS)\s*[:=\-]?\s*(\d{1,2}(?:[:.]\d{1,2})?)/i]];
  /* the last digits of a meter → the full reading, from yesterday's (12,120 + "133" → 12,133) */
  function complete(prev, typed, cap) {
    if (!prev || !typed) return { v: typed };
    if (typed >= prev && typed - prev <= cap) return { v: typed };
    var s = String(Math.floor(typed)), k = Math.pow(10, s.length); if (typed >= prev || s.length >= String(Math.floor(prev)).length) return { v: typed };
    var c = Math.floor(prev / k) * k + typed; if (c < prev - 0.05) c += k;
    return c - prev <= cap ? { v: Math.round(c * 10) / 10, from: typed } : { v: typed };
  }
  window.twQdParse = function (txt, vid, date) {
    var T = String(txt || '').toUpperCase().replace(/[–—]/g, '-'), out = {}, notes = [];
    var V = vs().filter(function (v) { return v.name && T.indexOf(String(v.name).toUpperCase()) >= 0; }).sort(function (a, b) { return b.name.length - a.name.length; })[0];
    if (V) { out.vid = V.id; T = T.split(String(V.name).toUpperCase()).join(' '); }
    var dm = T.match(/\b(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](\d{2,4}))?\b(?!\s*(?:L|LTR|H))/);
    if (dm && +dm[1] <= 31 && +dm[2] <= 12) { var y = dm[3] ? (dm[3].length === 2 ? '20' + dm[3] : dm[3]) : String(new Date().getFullYear()); out.date = y + '-' + String(dm[2]).padStart(2, '0') + '-' + String(dm[1]).padStart(2, '0'); T = T.replace(dm[0], ' '); }
    WA.forEach(function (w) { var m = T.match(w[1]); if (!m) return; out[w[0]] = String(m[1]).replace(/,/g, ''); T = T.replace(m[0], ' '); });
    var o = readingsBefore(out.vid || vid, out.date || date || td()), last = {};
    try { var e = TWEngLog.prevDay(out.vid || vid, out.date || date || td()); } catch (x) {}
    [['phm', 'pHM', 30], ['shm', 'sHM', 30]].forEach(function (k) { if (out[k[0]] == null) return; var c = complete(o[k[1]], n(out[k[0]]), k[2]); if (c.from != null) notes.push(k[0].toUpperCase() + ' ' + c.from + ' → ' + num(c.v) + ' (yesterday ' + num(o[k[1]]) + ')'); out[k[0]] = String(c.v); });
    [['dg1', 'dgPr'], ['dg2', 'dgSr']].forEach(function (k) { if (out[k[0]] == null) return; var pv = 0; try { var D = daysOf(out.vid || vid, addDs(out.date || date || td(), -60), addDs(out.date || date || td(), -1)); D.forEach(function (d) { (DB.hsd[d.key].trips || []).forEach(function (t) { var x = n((t.dg || {})[k[0] === 'dg1' ? 'pr' : 'sr']); if (x) pv = x; }); }); } catch (x) {} var c = complete(pv, n(out[k[0]]), 30); if (c.from != null) notes.push(k[0].toUpperCase() + ' ' + c.from + ' → ' + num(c.v)); out[k[0]] = String(c.v); });
    if (out.hrs) out.hrs = out.hrs.replace('.', ':'); if (out.dgh) out.dgh = out.dgh.replace('.', ':');
    out.notes = notes; return out;
  };
  function addDs(d, k) { return new Date(new Date(d + 'T00:00:00').getTime() + k * 864e5).toISOString().slice(0, 10); }
  window.twQdPaste = function (txt) {
    var cur = qd(), P = twQdParse(txt, cur.vid, cur.date), got = [], note = $i('qd-wan');
    var J = twJobLines(txt); if (J.length && $i('qd-job') && !$i('qd-job').value.trim()) { $i('qd-job').value = J.map(function (j) { return j.raw; }).join('\n'); twQdJobs(); got.push(J.length + ' job' + (J.length > 1 ? 's' : '')); }
    if (P.vid && $i('qd-v')) { $i('qd-v').value = P.vid; got.push('tug'); }
    if (P.date && $i('qd-d')) { $i('qd-d').value = P.date; got.push('date ' + fd(P.date)); }
    ['phm', 'shm', 'prpm', 'srpm', 'dg1', 'dg2', 'main', 'dg', 'dgh', 'recv', 'given', 'close', 'hrs'].forEach(function (k) { if (P[k] == null) return; var el = $i('qd-' + k); if (el) { el.value = P[k]; got.push(k.toUpperCase() + ' ' + P[k]); } });
    if (note) note.innerHTML = txt.trim() ? (got.length ? '✓ Read: ' + E(got.join(' · ')) + (P.notes.length ? '<br>🔢 ' + E(P.notes.join(' · ')) : '') : '<span class="fl-w">Could not read it — write it like “PHM 133 STBD 235 MAIN 150 DG 22”</span>') : 'Short readings are fine: the last digits of a meter are completed from yesterday’s reading.';
    qdCalc();
  };

  function qd() { var g = function (k) { var e = $i('qd-' + k); return e ? e.value.trim() : ''; }; return { vid: g('v'), date: g('d'), loc: g('loc'), dg1: g('dg1'), dg2: g('dg2'), phm: g('phm'), shm: g('shm'), prpm: g('prpm'), srpm: g('srpm'), main: g('main'), dg: g('dg'), dgh: g('dgh'), recv: g('recv'), given: g('given'), gto: g('gto'), close: g('close'), hrs: g('hrs') }; }
  function qdCalc() {
    var q = qd(), o = readingsBefore(q.vid, q.date), out = [], box = $i('qd-calc'); if (!box) return;
    var ph = has(q.phm) && o.pHM ? n(q.phm) - o.pHM : null, sh = has(q.shm) && o.sHM ? n(q.shm) - o.sHM : null, pr = has(q.prpm) && o.pRPM ? n(q.prpm) - o.pRPM : null, sr = has(q.srpm) && o.sRPM ? n(q.srpm) - o.sRPM : null;
    var meterH = ph != null || sh != null ? Math.max(ph || 0, sh || 0) : null, hmRun = ph != null || sh != null ? (ph || 0) + (sh || 0) : null, rpmRun = pr != null || sr != null ? (pr || 0) + (sr || 0) : null;
    var open = o.close, close = open != null ? open + n(q.recv) - n(q.main) - n(q.dg) - n(q.given) : null;
    var ce = $i('qd-close'); if (ce) ce.placeholder = close != null ? 'auto: ' + num(close) : 'auto'; var he = $i('qd-hrs'); if (he) he.placeholder = meterH != null ? 'auto: ' + hmT(meterH) : 'from meters';
    out.push('Yesterday’s readings' + (o.date ? ' (' + fd(o.date) + ')' : '') + ': PHM ' + (o.pHM ? num(o.pHM) : '—') + ', STBD ' + (o.sHM ? num(o.sHM) : '—') + ', RPM ' + (o.pRPM ? num(o.pRPM) : '—') + ' / ' + (o.sRPM ? num(o.sRPM) : '—') + ', closing ' + (o.close != null ? num(o.close) + ' L' : '—'));
    if ((ph != null && ph < 0) || (sh != null && sh < 0)) out.push('<span class="fl-w">⚠ an hour meter is lower than yesterday — check it</span>');
    if (meterH != null && meterH >= 0) out.push('Running hours from meters: <b>' + hmT(meterH) + '</b> (port ' + hmT(ph || 0) + ', stbd ' + hmT(sh || 0) + ')');
    if (has(q.main) && hmRun > 0) out.push('Hour average: <b>' + (n(q.main) / hmRun).toFixed(1) + ' L per engine-hour</b>');
    if (has(q.main) && rpmRun > 0) out.push('Average: <b>' + (n(q.main) / rpmRun).toFixed(2) + ' L per RPM</b> · RPM/HM ' + (hmRun > 0 ? (rpmRun / hmRun).toFixed(2) : '—'));
    if (close != null) out.push('Closing: ' + num(open) + ' + ' + num(n(q.recv)) + ' − ' + num(n(q.main)) + ' − ' + num(n(q.dg)) + (n(q.given) ? ' − ' + num(n(q.given)) : '') + ' = <b>' + num(close) + ' L</b>' + (has(q.close) && Math.abs(n(q.close) - close) > 5 ? ' <span class="fl-w">⚠ you wrote ' + num(n(q.close)) + ' L — difference ' + num(n(q.close) - close) + ' L</span>' : ''));
    if ((DB.hsd || {})[q.date + '_' + q.vid]) out.push('<span class="fl-w">⚠ this tug already has a fuel log for this day — open it from the Fuel page to change it</span>');
    box.innerHTML = out.map(function (x) { return '<div>' + x + '</div>'; }).join('');
    box.__c = { meterH: meterH, open: open, close: close };
  }
  window.twQuickDaySave = function () {
    var q = qd(), c = ($i('qd-calc') || {}).__c || {}, v = vs().filter(function (x) { return x.id === q.vid; })[0];
    if (!v || !q.date) return uiAlert('Pick the tug and the date.');
    if (q.date > td()) return uiAlert('The date is in the future.');
    if ((DB.hsd || {})[q.date + '_' + q.vid]) return uiAlert('This tug already has a fuel log for ' + fd(q.date) + '. Open it from the Fuel page to change it.');
    if (!has(q.main) && !has(q.dg) && !has(q.phm) && !has(q.recv)) return uiAlert('Fill at least the meters or the litres.');
    var hrs = q.hrs || (c.meterH != null && c.meterH >= 0 ? hmT(c.meterH) : '');
    var Ent = { vesselName: v.name, vid: v.id, date: q.date, location: q.loc, status: q.loc ? '' : (has(q.main) ? 'WORKING' : 'NO MOVEMENT'), purpose: '', assisted: '', route: '', mePeriods: [], dgPeriods: [], meTotalTyped: hrs || '0:00', pdgTyped: q.dgh || undefined,
      mePr: n(q.phm) || 0, meSr: n(q.shm) || 0, dgPr: n(q.dg1) || 0, dgSr: n(q.dg2) || 0, meCons: n(q.main), dgCons: n(q.dg), open: c.open != null ? c.open : null, recv: n(q.recv), close: has(q.close) ? n(q.close) : (c.close != null ? c.close : null),
      xferOut: has(q.given) ? [{ to: q.gto || 'Other', qty: n(q.given) }] : [], raw: 'Quick day entry', src: 'quick', remarks: 'Quick day entry', warnings: [] };
    var JOBS = twJobLines(($i('qd-job') || {}).value); if (JOBS.length) { Ent.purpose = JOBS.map(function (j) { return j.kind; }).join(' + '); Ent.assisted = JOBS[0].ships.join(' ⇄ '); }
    try { TWEngLog.finish(Ent); TWEngLog.save([Ent]); } catch (e) { return uiAlert('Could not save: ' + e.message); }
    var madeT = 0; try { madeT = jobsAfterSave(q.vid, q.date, q.loc, JOBS); } catch (x) { console.warn('quick day jobs', x); }
    var e = (DB.hsd || {})[q.date + '_' + q.vid], t = e && e.trips && e.trips[e.trips.length - 1];
    if (t) { t.me = t.me || {}; if (has(q.prpm)) t.me.prpm = n(q.prpm); if (has(q.srpm)) t.me.srpm = n(q.srpm); }
    try { saveDB(); TWSync.syncNow(['hsd', 'tripRegister']); } catch (x) {}
    if (madeT) setTimeout(function () { toast('🧾 ' + madeT + ' trip' + (madeT > 1 ? 's' : '') + ' added to the Trip Register — add the agent there', 'var(--accent)'); }, 900);
    try { audit('⚡ Quick day: ' + v.name + ' ' + fd(q.date) + ' — main ' + n(q.main) + ' L, DG ' + n(q.dg) + ' L', 'var(--accent)'); } catch (x) {}
    try { localStorage.setItem('tw_qd_v_' + ((window.CU && CU.username) || ''), q.vid); } catch (x) {}
    $i('tw-qd').remove(); toast('⚡ ' + v.name + ' ' + fd(q.date) + ' saved', 'var(--ok)');
    if ($i('p-' + PG) && $i('p-' + PG).classList.contains('on')) { S.vid = q.vid; S.month = ym(q.date); twRenderFuelLedger(); }
  };
  /* ⚡ Quick day next to the daily-log button on the Fuel page */
  TWUI.ensure('quick-day-btn', function () { var b = document.querySelector('.tw-eng-btn'); if (b && !document.querySelector('.tw-qd-btn')) b.insertAdjacentHTML('afterend', '<button class="btn btn-outline btn-sm tw-qd-btn" style="margin-left:6px" onclick="twQuickDay()">⚡ Quick day</button><button class="btn btn-ghost btn-sm tw-qd-btn2" style="margin-left:4px" onclick="go(\'fuel-ledger\')">📒 Ledger & averages</button>'); });

  var st = document.createElement('style');
  st.textContent = '.fl-tabs{display:flex;gap:6px;margin:6px 0 10px}.fl-tabs button{border:1px solid var(--b2);background:transparent;border-radius:999px;padding:7px 14px;cursor:pointer;font-weight:600;font-size:13px;color:inherit}.fl-tabs button.on{background:#1877f2;color:#fff;border-color:#1877f2}'
    + '.fl-bar{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:10px}.fl-bar .fi{width:auto}'
    + '.fl-cards{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}.fl-cards>div{background:var(--bg1,#fff);border:1px solid var(--b1);border-radius:12px;padding:8px 12px;min-width:120px}.fl-cards b{display:block;font-size:18px}.fl-cards span{font-size:11px;color:var(--t3)}.fl-cards .hi{border-color:#1877f2;background:#f0f7ff}.fl-cards .warn b{color:#b45309}'
    + '.fl-tw{overflow:auto;background:var(--bg1,#fff);border:1px solid var(--b1);border-radius:12px;max-height:70vh}.fl-t{border-collapse:collapse;font-size:12px;min-width:100%}.fl-t th{position:sticky;top:0;background:#0b2545;color:#fff;padding:5px 6px;font-size:11px;white-space:nowrap;border:1px solid #1e3a5f;z-index:1}.fl-t thead tr:nth-child(2) th{top:25px}'
    + '.fl-t td{padding:4px 6px;border-bottom:1px solid var(--b1);white-space:nowrap}.fl-t td.r{text-align:right}.fl-t .fl-av{background:#f0f7ff;font-weight:700}.fl-t tr.op td{background:#fff7ed;font-weight:600}.fl-t tr.tot td{background:#0b2545;color:#fff;font-weight:800}.fl-t tr.fl-bad td{background:#fef2f2}.fl-t small{color:var(--t3)}.fl-chk{white-space:normal!important;min-width:200px;font-size:11.5px}'
    + '.fl-w{color:#b45309}.fl-ok{color:#15803d}.fl-note{font-size:11.5px;color:var(--t3);margin:8px 2px}.fl-alert{background:#fef2f2;border:1px solid #fecaca;border-radius:12px;padding:9px 12px;margin-bottom:10px;font-size:13px}'
    + '.fl-t.avg td{vertical-align:top}.fl-c{cursor:pointer}.fl-c:hover{background:var(--s2,#f1f5f9)}.fl-c small{display:block;font-size:10.5px}.fl-c.bad{background:#fee2e2}.fl-c.good{background:#dcfce7}.fl-sub{font-size:10px;color:var(--t3)}'
    + '.qd-g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.qd-g .fg{margin:0}.qd-h{font-weight:800;font-size:12.5px;margin:12px 0 6px;color:var(--t3);text-transform:uppercase;letter-spacing:.04em}.qd-calc{background:#f0f7ff;border:1px solid #bfdbfe;border-radius:12px;padding:9px 12px;margin-top:12px;font-size:12.5px;display:flex;flex-direction:column;gap:3px}'
    + '@media(max-width:760px){.qd-g{grid-template-columns:1fr 1fr}.fl-cards>div{min-width:44%}}'
    + '[data-theme=dark] .fl-cards .hi,[data-theme=dark] .fl-t .fl-av,[data-theme=dark] .qd-calc{background:#0b1f3a}[data-theme=dark] .fl-t tr.op td{background:#2a1d0b}[data-theme=dark] .fl-t tr.fl-bad td{background:#2a0b0b}';
  document.head.appendChild(st);
})();
