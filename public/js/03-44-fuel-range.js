/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.36.0 — Fuel summary & From–To view
   • 📊 Monthly / Quarterly Summary works again (its window was missing): one window with
     vessel + period (this month, last month, Q1–Q4, whole year, or any From–To dates).
   • Shows on screen: totals per vessel, a month-by-month table and every day in the range
     with opening / received / used / closing and ⚠ where the figures do not add up or the
     opening differs from the day before. Tap a day to open it (and edit it).
   • 📥 Excel: Summary, Monthly and Daily sheets, in date order. 🖨 Print. 📲 WhatsApp text.
   • The 📥 Excel button on HSD / Fuel uses the same export (all days, in date order).
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var esc = function (s) { return typeof twEsc === 'function' ? twEsc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var pad = function (n) { return ('0' + n).slice(-2); };
  var n = function (v) { var x = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isNaN(x) ? 0 : x; };
  var hrs = function (v) { return typeof twHrs === 'function' ? twHrs(v) : n(v); };
  var hm = function (h) { var m = Math.round((h || 0) * 60); return Math.floor(m / 60) + ':' + pad(m % 60); };
  var L = function (v) { return Math.round(v).toLocaleString('en-IN'); };
  var fd = function (d) { return typeof fmtDate === 'function' ? fmtDate(d) : d; };
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function vn(id) { var v = (DB.vessels || []).filter(function (x) { return x && x.id === id; })[0]; return v ? v.name : (typeof vname === 'function' ? vname(id) : id); }
  function todayS() { return typeof today === 'function' ? today() : new Date().toISOString().slice(0, 10); }
  function addDays(d, k) { return new Date(Date.parse(d + 'T00:00:00Z') + k * 864e5).toISOString().slice(0, 10); }

  /* every day of every vessel, in date order, with its totals */
  function days(from, to, vid) {
    var out = [];
    Object.keys(DB.hsd || {}).forEach(function (k) {
      var e = DB.hsd[k]; if (!e || !e.date || !e.vessel) return;
      if (from && e.date < from) return; if (to && e.date > to) return; if (vid && e.vessel !== vid) return;
      var t = (Array.isArray(e.trips) ? e.trips : []).filter(Boolean); if (!t.length) return;
      var d = { key: k, date: e.date, vid: e.vessel, trips: t.length, meH: 0, meL: 0, dgH: 0, dgL: 0, recv: 0, out: 0, open: null, close: null, what: [], warn: [] };
      t.forEach(function (x, i) {
        var me = x.me || {}, dg = x.dg || {}, h = x.hsd || {};
        d.meH += hrs(me.hrs); d.meL += n(me.cons); d.dgH += hrs(dg.hrs); d.dgL += n(dg.cons); d.recv += n(h.recv); d.out += n(h.out); (h.outTo || []).forEach(function (o) { d.what.push('⛽ ' + o.qty + ' L given to ' + o.to); });
        if (i === 0 && h.open !== '' && h.open != null) d.open = n(h.open);
        if (h.close !== '' && h.close != null) d.close = n(h.close);
        var w = [x.job || x.status, x.assisted].filter(Boolean).join(' — '); if (w) d.what.push(w);
        (x.checks || []).forEach(function (c) { d.warn.push(c); });
      });
      d.used = d.meL + d.dgL;
      if (d.open != null && d.close != null && Math.abs(d.open + d.recv - d.used - d.out - d.close) > 0.5) d.warn.unshift('closing ' + d.close + ' L ≠ opening + received − used' + (d.out ? ' − given out' : '') + ' (' + (d.open + d.recv - d.used - d.out) + ' L)');
      out.push(d);
    });
    out.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : vn(a.vid).localeCompare(vn(b.vid)); });
    /* opening vs the day before (same vessel) — look back before the range too */
    var last = {};
    var before = from ? days0(from, vid) : {};
    out.forEach(function (d) {
      var p = last[d.vid] || before[d.vid];
      if (p && p.close != null && d.open != null && Math.abs(p.close - d.open) > 0.5) d.warn.unshift('opening ' + d.open + ' L ≠ closing of ' + fd(p.date) + ' (' + p.close + ' L)');
      last[d.vid] = d;
    });
    return out;
  }
  /* last day before "from" for each vessel */
  function days0(from, vid) {
    var best = {};
    Object.keys(DB.hsd || {}).forEach(function (k) {
      var e = DB.hsd[k]; if (!e || !e.date || e.date >= from || (vid && e.vessel !== vid)) return;
      var t = (Array.isArray(e.trips) ? e.trips : []).filter(Boolean); if (!t.length) return;
      var h = t[t.length - 1].hsd || {}; if (h.close === '' || h.close == null) return;
      if (!best[e.vessel] || best[e.vessel].date < e.date) best[e.vessel] = { date: e.date, close: n(h.close) };
    });
    return best;
  }
  function summarise(list, from, to) {
    var by = {};
    list.forEach(function (d) {
      var s = by[d.vid] || (by[d.vid] = { vid: d.vid, days: 0, meH: 0, meL: 0, dgH: 0, dgL: 0, recv: 0, out: 0, open: null, close: null, first: d.date, last: d.date, warn: 0, moving: 0 });
      s.days++; s.meH += d.meH; s.meL += d.meL; s.dgH += d.dgH; s.dgL += d.dgL; s.recv += d.recv; s.out += d.out || 0; if (d.meH > 0) s.moving++;
      if (s.open == null && d.open != null) s.open = d.open; if (d.close != null) s.close = d.close; s.last = d.date; if (d.warn.length) s.warn++;
    });
    Object.keys(by).forEach(function (k) {
      var s = by[k]; s.used = s.meL + s.dgL;
      var a = Date.parse(((from && from > s.first) ? from : s.first) + 'T00:00:00Z'), b = Date.parse(((to && to < todayS()) ? to : (to ? todayS() : s.last)) + 'T00:00:00Z');
      s.span = Math.max(1, Math.round((b - a) / 864e5) + 1); s.missing = Math.max(0, s.span - s.days);
      s.bookDiff = s.open != null && s.close != null ? Math.round(s.open + s.recv - s.used - s.out - s.close) : null;
    });
    return Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return vn(a.vid).localeCompare(vn(b.vid)); });
  }
  function monthly(list) {
    var by = {};
    list.forEach(function (d) {
      var k = d.vid + '|' + d.date.slice(0, 7), m = by[k] || (by[k] = { vid: d.vid, ym: d.date.slice(0, 7), days: 0, meH: 0, meL: 0, dgH: 0, dgL: 0, recv: 0, open: null, close: null });
      m.days++; m.meH += d.meH; m.meL += d.meL; m.dgH += d.dgH; m.dgL += d.dgL; m.recv += d.recv; if (m.open == null && d.open != null) m.open = d.open; if (d.close != null) m.close = d.close;
    });
    return Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return a.ym < b.ym ? -1 : a.ym > b.ym ? 1 : vn(a.vid).localeCompare(vn(b.vid)); });
  }
  var ymLabel = function (ym) { return MON[+ym.slice(5) - 1] + ' ' + ym.slice(0, 4); };
  var rate = function (l, h) { return h > 0 ? (l / h).toFixed(1) : '—'; };

  /* ───────────── the window ───────────── */
  var S = { vid: '', type: 'this-month', from: '', to: '', show: 'all', y: new Date().getFullYear() };
  function setRange() {
    var now = new Date(), y = S.y, m = now.getMonth();
    var last = function (yy, mm) { return new Date(Date.UTC(yy, mm + 1, 0)).getUTCDate(); };
    if (S.type === 'this-month') { S.from = now.getFullYear() + '-' + pad(m + 1) + '-01'; S.to = now.getFullYear() + '-' + pad(m + 1) + '-' + last(now.getFullYear(), m); }
    else if (S.type === 'last-month') { var d = new Date(now.getFullYear(), m - 1, 1); S.from = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-01'; S.to = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + last(d.getFullYear(), d.getMonth()); }
    else if (/^q[1-4]$/.test(S.type)) { var q = +S.type[1]; S.from = y + '-' + pad(q * 3 - 2) + '-01'; S.to = y + '-' + pad(q * 3) + '-' + last(y, q * 3 - 1); }
    else if (S.type === 'year') { S.from = y + '-01-01'; S.to = y + '-12-31'; }
    else if (S.type === 'fy') { S.from = y + '-04-01'; S.to = (y + 1) + '-03-31'; }
    else if (S.type === 'all') { S.from = ''; S.to = ''; }
  }
  window.openPeriodHSDModal = window.twFuelRange = function (preset) {
    if (preset && typeof preset === 'object') Object.assign(S, preset);
    var old = document.getElementById('tw-frange'); if (old) old.remove();
    var vs = (DB.vessels || []).filter(Boolean);
    var years = {}; Object.keys(DB.hsd || {}).forEach(function (k) { var e = DB.hsd[k]; if (e && e.date) years[e.date.slice(0, 4)] = 1; }); years[new Date().getFullYear()] = 1;
    var m = document.createElement('div'); m.id = 'tw-frange'; m.className = 'overlay on'; m.style.zIndex = 10050;
    m.innerHTML = '<div class="modal" style="max-width:1180px;width:96vw;max-height:94vh;overflow:auto">'
      + '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div class="modal-title" style="margin:0">📊 Fuel summary — monthly, quarterly or any From–To dates</div><button class="btn btn-ghost btn-sm" onclick="document.getElementById(\'tw-frange\').remove()">✕</button></div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin:10px 0;padding:10px;border:1px solid var(--b2);border-radius:10px;background:var(--bg2)">'
      + '<div><label class="fl">Vessel</label><select class="fi" id="fr-v" style="min-width:170px"><option value="">All vessels</option>' + vs.map(function (v) { return '<option value="' + esc(v.id) + '"' + (v.id === S.vid ? ' selected' : '') + '>' + esc(v.name) + '</option>'; }).join('') + '</select></div>'
      + '<div><label class="fl">Period</label><select class="fi" id="fr-t">' + [['this-month', 'This month'], ['last-month', 'Last month'], ['q1', 'Q1 (Jan–Mar)'], ['q2', 'Q2 (Apr–Jun)'], ['q3', 'Q3 (Jul–Sep)'], ['q4', 'Q4 (Oct–Dec)'], ['year', 'Whole year'], ['fy', 'Financial year (Apr–Mar)'], ['custom', 'From – To dates'], ['all', 'Everything']].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === S.type ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>'
      + '<div id="fr-yw"><label class="fl">Year</label><select class="fi" id="fr-y">' + Object.keys(years).sort().map(function (y) { return '<option' + (+y === S.y ? ' selected' : '') + '>' + y + '</option>'; }).join('') + '</select></div>'
      + '<div><label class="fl">From</label><input type="date" class="fi" id="fr-from"></div><div><label class="fl">To</label><input type="date" class="fi" id="fr-to"></div>'
      + '<div><label class="fl">Days shown</label><select class="fi" id="fr-show"><option value="all">All days</option><option value="warn">Only days with ⚠</option><option value="move">Only days with M/E running</option><option value="recv">Only fuel received</option></select></div>'
      + '<div style="margin-left:auto;display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-primary btn-sm" onclick="twFuelRangeExcel()">📥 Excel</button><button class="btn btn-outline btn-sm" onclick="twFuelRangePrint()">🖨 Print</button><button class="btn btn-success btn-sm" onclick="twFuelRangeWA()">📲 WhatsApp</button></div></div>'
      + '<div id="fr-body"></div></div>';
    document.body.appendChild(m);
    var g = function (id) { return document.getElementById(id); };
    var sync = function (fromInputs) {
      S.vid = g('fr-v').value; S.show = g('fr-show').value; S.y = +g('fr-y').value || S.y;
      var t = g('fr-t').value;
      if (fromInputs) { S.type = 'custom'; g('fr-t').value = 'custom'; S.from = g('fr-from').value; S.to = g('fr-to').value; }
      else { S.type = t; if (t !== 'custom') setRange(); }
      g('fr-from').value = S.from; g('fr-to').value = S.to;
      g('fr-yw').style.display = /^(q[1-4]|year|fy)$/.test(S.type) ? '' : 'none';
      draw();
    };
    ['fr-v', 'fr-t', 'fr-y', 'fr-show'].forEach(function (id) { g(id).onchange = function () { sync(false); }; });
    ['fr-from', 'fr-to'].forEach(function (id) { g(id).onchange = function () { sync(true); }; });
    g('fr-show').value = S.show;
    sync(false);
  };
  function draw() {
    var body = document.getElementById('fr-body'); if (!body) return;
    var list = days(S.from, S.to, S.vid), sum = summarise(list, S.from, S.to), mon = monthly(list);
    var shown = list.filter(function (d) { return S.show === 'warn' ? d.warn.length : S.show === 'move' ? d.meH > 0 : S.show === 'recv' ? d.recv > 0 : true; });
    if (!list.length) { body.innerHTML = '<div class="empty" style="padding:30px">No fuel logs in this period' + (S.from ? ' (' + fd(S.from) + ' – ' + fd(S.to) + ')' : '') + '.</div>'; return; }
    var th = 'style="position:sticky;top:0;background:var(--s2,#f4f6fa);text-align:right;padding:6px 8px;font-size:11px;white-space:nowrap"', tl = th.replace('right', 'left');
    var td = function (v, s) { return '<td style="text-align:right;padding:5px 8px;white-space:nowrap' + (s || '') + '">' + v + '</td>'; };
    var html = '<div style="font-size:12.5px;color:var(--t3);margin-bottom:6px">' + (S.from ? fd(S.from) + ' → ' + fd(S.to) : 'All dates') + ' · ' + list.length + ' day logs</div>';
    /* summary cards */
    html += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px;margin-bottom:14px">' + sum.map(function (s) {
      var row = function (a, b, c) { return '<div style="display:flex;justify-content:space-between;padding:3px 0;border-top:1px solid var(--b1)"><span style="color:var(--t3)">' + a + '</span><b' + (c ? ' style="color:' + c + '"' : '') + '>' + b + '</b></div>'; };
      return '<div style="border:1px solid var(--b2);border-radius:12px;padding:12px;font-size:12.5px"><div style="font-weight:800;font-size:14px;margin-bottom:6px">' + esc(vn(s.vid)) + '</div>'
        + row('Days logged', s.days + (s.missing ? ' <span style="color:#b45309;font-weight:600">(' + s.missing + ' missing)</span>' : ''))
        + row('M/E running', hm(s.meH) + ' h · ' + L(s.meL) + ' L · ' + rate(s.meL, s.meH) + ' L/h')
        + row('D.G running', hm(s.dgH) + ' h · ' + L(s.dgL) + ' L · ' + rate(s.dgL, s.dgH) + ' L/h')
        + row('Total used', L(s.used) + ' L')
        + row('Fuel received', L(s.recv) + ' L')
        + row('Opening → closing', (s.open == null ? '—' : L(s.open)) + ' → ' + (s.close == null ? '—' : L(s.close)) + ' L')
        + row('Books check', s.bookDiff == null ? '—' : (Math.abs(s.bookDiff) < 1 ? '✓ adds up' : (s.bookDiff > 0 ? s.bookDiff + ' L unaccounted' : -s.bookDiff + ' L extra')), s.bookDiff == null || Math.abs(s.bookDiff) < 1 ? '#15803d' : '#b45309')
        + row('Days with ⚠', s.warn ? '<a href="javascript:void 0" onclick="document.getElementById(\'fr-show\').value=\'warn\';document.getElementById(\'fr-show\').onchange()">' + s.warn + ' — show</a>' : '0', s.warn ? '#b45309' : '#15803d') + '</div>';
    }).join('') + '</div>';
    /* monthly table */
    if (mon.length > 1 || S.type !== 'this-month') {
      html += '<div style="font-weight:800;margin:4px 0 6px">Month by month</div><div style="overflow:auto;max-height:260px;border:1px solid var(--b2);border-radius:10px;margin-bottom:14px"><table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead><tr><th ' + tl + '>Month</th><th ' + tl + '>Vessel</th><th ' + th + '>Days</th><th ' + th + '>M/E h</th><th ' + th + '>M/E L</th><th ' + th + '>L/h</th><th ' + th + '>D.G h</th><th ' + th + '>D.G L</th><th ' + th + '>Received</th><th ' + th + '>Opening</th><th ' + th + '>Closing</th></tr></thead><tbody>'
        + mon.map(function (r) { return '<tr style="border-top:1px solid var(--b1)"><td style="padding:5px 8px">' + ymLabel(r.ym) + '</td><td style="padding:5px 8px">' + esc(vn(r.vid)) + '</td>' + td(r.days) + td(hm(r.meH)) + td(L(r.meL)) + td(rate(r.meL, r.meH)) + td(hm(r.dgH)) + td(L(r.dgL)) + td(r.recv ? L(r.recv) : '') + td(r.open == null ? '' : L(r.open)) + td(r.close == null ? '' : L(r.close)) + '</tr>'; }).join('') + '</tbody></table></div>';
    }
    /* daily table */
    html += '<div style="font-weight:800;margin:4px 0 6px">Day by day <span style="font-weight:400;color:var(--t3);font-size:12px">— tap a day to open it (you can edit it there)</span></div>'
      + '<div style="overflow:auto;max-height:52vh;border:1px solid var(--b2);border-radius:10px"><table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead><tr><th ' + tl + '>Date</th>' + (S.vid ? '' : '<th ' + tl + '>Vessel</th>') + '<th ' + tl + '>Work</th><th ' + th + '>M/E h</th><th ' + th + '>M/E L</th><th ' + th + '>L/h</th><th ' + th + '>D.G h</th><th ' + th + '>D.G L</th><th ' + th + '>Opening</th><th ' + th + '>Received</th><th ' + th + '>Used</th><th ' + th + '>Closing</th><th ' + tl + '>Check</th></tr></thead><tbody>'
      + shown.map(function (d) {
        var bad = d.warn.length;
        return '<tr style="border-top:1px solid var(--b1);cursor:pointer' + (bad ? ';background:#fffbeb' : '') + '" onclick="twFuelRangeOpen(\'' + d.date + '\')" title="' + esc(d.warn.join('\n')) + '">'
          + '<td style="padding:5px 8px;white-space:nowrap">' + fd(d.date) + '</td>' + (S.vid ? '' : '<td style="padding:5px 8px;white-space:nowrap">' + esc(vn(d.vid)) + '</td>')
          + '<td style="padding:5px 8px;max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(d.what.join('; ') || (d.meH ? '' : 'No movement')) + '</td>'
          + td(d.meH ? hm(d.meH) : '') + td(d.meL ? L(d.meL) : '') + td(d.meH ? rate(d.meL, d.meH) : '') + td(d.dgH ? hm(d.dgH) : '') + td(d.dgL ? L(d.dgL) : '')
          + td(d.open == null ? '' : L(d.open)) + td(d.recv ? '<b style="color:#15803d">+' + L(d.recv) + '</b>' : '') + td(d.used ? L(d.used) : '') + td(d.close == null ? '' : '<b>' + L(d.close) + '</b>')
          + '<td style="padding:5px 8px;font-size:11.5px;color:' + (bad ? '#b45309' : '#15803d') + '">' + (bad ? '⚠ ' + esc(d.warn[0]) + (d.warn.length > 1 ? ' (+' + (d.warn.length - 1) + ')' : '') : '✓') + '</td></tr>';
      }).join('') + '</tbody>'
      + '<tfoot><tr style="border-top:2px solid var(--b2);font-weight:800"><td style="padding:6px 8px" colspan="' + (S.vid ? 2 : 3) + '">Total (' + shown.length + ' days)</td>'
      + (function () { var t = shown.reduce(function (a, d) { a.mh += d.meH; a.ml += d.meL; a.dh += d.dgH; a.dl += d.dgL; a.r += d.recv; a.u += d.used; return a; }, { mh: 0, ml: 0, dh: 0, dl: 0, r: 0, u: 0 }); return td(hm(t.mh)) + td(L(t.ml)) + td(rate(t.ml, t.mh)) + td(hm(t.dh)) + td(L(t.dl)) + td('') + td(t.r ? L(t.r) : '') + td(L(t.u)) + td('') + '<td></td>'; })()
      + '</tr></tfoot></table></div>';
    body.innerHTML = html;
  }
  window.twFuelRangeOpen = function (date) {
    var m = document.getElementById('tw-frange'); if (m) m.remove();
    try { go('fuel'); } catch (e) {}
    setTimeout(function () { var di = document.getElementById('hsd-date'); if (di) { di.value = date; try { renderHSD(); } catch (e) {} } }, 150);
  };

  /* ───────────── Excel ───────────── */
  function sheetRows(list, from, to) {
    var sum = summarise(list, from, to), mon = monthly(list);
    var S1 = [['TugWatch — fuel summary', from ? fd(from) + ' to ' + fd(to) : 'All dates'], [],
      ['Vessel', 'Days logged', 'Days missing', 'M/E hours', 'M/E litres', 'M/E L/h', 'D.G hours', 'D.G litres', 'D.G L/h', 'Total used (L)', 'Received (L)', 'Opening (L)', 'Closing (L)', 'Books difference (L)', 'Days with warnings']]
      .concat(sum.map(function (s) { return [vn(s.vid), s.days, s.missing, +s.meH.toFixed(2), s.meL, s.meH ? +(s.meL / s.meH).toFixed(1) : '', +s.dgH.toFixed(2), s.dgL, s.dgH ? +(s.dgL / s.dgH).toFixed(1) : '', s.used, s.recv, s.open == null ? '' : s.open, s.close == null ? '' : s.close, s.bookDiff == null ? '' : s.bookDiff, s.warn]; }));
    var S2 = [['Month', 'Vessel', 'Days', 'M/E hours', 'M/E litres', 'M/E L/h', 'D.G hours', 'D.G litres', 'Received (L)', 'Opening (L)', 'Closing (L)']]
      .concat(mon.map(function (r) { return [ymLabel(r.ym), vn(r.vid), r.days, +r.meH.toFixed(2), r.meL, r.meH ? +(r.meL / r.meH).toFixed(1) : '', +r.dgH.toFixed(2), r.dgL, r.recv, r.open == null ? '' : r.open, r.close == null ? '' : r.close]; }));
    var S3 = [['Date', 'Vessel', 'Location', 'Work / ship', 'M/E start', 'M/E stop', 'M/E hours (h:mm)', 'M/E hours (decimal)', 'M/E litres', 'M/E port meter', 'M/E stbd meter', 'Port RPM counter', 'Stbd RPM counter', 'D.G hours (h:mm)', 'D.G litres', 'Opening (L)', 'Received (L)', 'Used (L)', 'Closing (L)', 'Warnings', 'Remarks', 'Entered by']];
    list.forEach(function (d) {
      var e = DB.hsd[d.key]; (e.trips || []).filter(Boolean).forEach(function (t, i) {
        var me = t.me || {}, dg = t.dg || {}, h = t.hsd || {};
        S3.push([d.date, vn(d.vid), t.loc || '', [t.job || t.status, t.assisted].filter(Boolean).join(' — '), me.st || '', me.sp || '', me.hrs || '', +hrs(me.hrs).toFixed(2), n(me.cons), n(me.pr) || '', n(me.sr) || '', n(me.prpm) || '', n(me.srpm) || '', dg.hrs || '', n(dg.cons), h.open === '' || h.open == null ? '' : n(h.open), n(h.recv), n(me.cons) + n(dg.cons), h.close === '' || h.close == null ? '' : n(h.close), i === 0 ? d.warn.join(' | ') : '', t.remarks || t.rem || '', t._by || '']);
      });
    });
    return [['Summary', S1], ['Monthly', S2], ['Daily log', S3]];
  }
  function writeX(sheets, fname) {
    if (!window.XLSX) { (window.uiAlert || alert)('Excel library not loaded — check the internet connection and try again.'); return; }
    var wb = XLSX.utils.book_new();
    sheets.forEach(function (s) {
      var ws = XLSX.utils.aoa_to_sheet(s[1]);
      var w = []; s[1].forEach(function (r) { r.forEach(function (c, i) { var l = String(c == null ? '' : c).length; w[i] = Math.min(Math.max(w[i] || 8, l + 2), 48); }); });
      ws['!cols'] = w.map(function (x) { return { wch: x }; });
      XLSX.utils.book_append_sheet(wb, ws, s[0]);
    });
    XLSX.writeFile(wb, fname);
    try { audit('Excel exported: ' + fname, 'var(--ok)'); } catch (e) {}
    try { toast('Excel file downloaded'); } catch (e) {}
  }
  window.twFuelRangeExcel = function () {
    if (typeof canExportData === 'function' && !canExportData()) { (window.uiAlert || alert)('Export is switched off for your account. Ask the Master Admin.'); return; }
    var list = days(S.from, S.to, S.vid);
    if (!list.length) { try { toast('No fuel logs in this period', 'var(--warn)'); } catch (e) {} return; }
    writeX(sheetRows(list, S.from, S.to), 'TugWatch_Fuel_' + (S.vid ? vn(S.vid).replace(/[^A-Za-z0-9]+/g, '_') + '_' : '') + (S.from ? S.from + '_to_' + S.to : 'all') + '.xlsx');
  };
  /* the HSD page's 📥 Excel button: everything, in date order, with summary sheets */
  if (typeof exportExcel === 'function') {
    var oX = exportExcel;
    exportExcel = window.exportExcel = function (type) {
      if (type !== 'hsd') return oX.apply(this, arguments);
      if (typeof canExportData === 'function' && !canExportData()) { (window.uiAlert || alert)('Export is switched off for your account. Ask the Master Admin.'); return; }
      try { var list = days('', '', ''); if (!list.length) { toast('No fuel logs yet', 'var(--warn)'); return; } writeX(sheetRows(list, '', ''), 'TugWatch_HSD_Fuel_Log_' + todayS() + '.xlsx'); }
      catch (e) { console.error(e); (window.uiAlert || alert)('Excel export failed: ' + e.message); }
    };
  }
  window.twFuelRangePrint = function () {
    var b = document.getElementById('fr-body'); if (!b) return;
    var title = 'Fuel summary — ' + (S.vid ? vn(S.vid) : 'all vessels') + ' — ' + (S.from ? fd(S.from) + ' to ' + fd(S.to) : 'all dates');
    var html = '<h2 style="margin:0 0 8px;font-size:18px">' + esc(title) + '</h2>' + b.innerHTML.replace(/max-height:[^;"]+;?/g, '').replace(/position:sticky;top:0;/g, '').replace(/overflow:auto;?/g, '');
    if (typeof twPrintHtml === 'function') twPrintHtml('<div style="font-size:11px">' + html + '</div>', title, true);
  };
  window.twFuelRangeWA = function () {
    var list = days(S.from, S.to, S.vid), sum = summarise(list, S.from, S.to);
    var t = ['📊 *FUEL SUMMARY* — ' + (S.from ? fd(S.from) + ' to ' + fd(S.to) : 'all dates'), ''];
    sum.forEach(function (s) {
      t.push('⚓ *' + vn(s.vid) + '* (' + s.days + ' days' + (s.missing ? ', ' + s.missing + ' missing' : '') + ')');
      t.push('M/E: ' + hm(s.meH) + ' h · ' + L(s.meL) + ' L (' + rate(s.meL, s.meH) + ' L/h)');
      t.push('D.G: ' + hm(s.dgH) + ' h · ' + L(s.dgL) + ' L');
      t.push('Received: ' + L(s.recv) + ' L · Used: ' + L(s.used) + ' L');
      t.push('Opening ' + (s.open == null ? '—' : L(s.open)) + ' L → Closing ' + (s.close == null ? '—' : L(s.close)) + ' L' + (s.bookDiff != null && Math.abs(s.bookDiff) >= 1 ? ' ⚠ books differ by ' + s.bookDiff + ' L' : ''));
      t.push('');
    });
    var txt = t.join('\n');
    try { navigator.clipboard.writeText(txt); toast('Copied — paste it in WhatsApp'); } catch (e) {}
    window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank');
  };
  window.twFuelRangeData = { days: days, summarise: summarise, monthly: monthly, sheetRows: sheetRows, writeX: writeX };
})();
