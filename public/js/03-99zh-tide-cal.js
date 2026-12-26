/* ═══════════════════════════════════════════════════════════════════════
   9.99.8 — Tide table that matches your chart
   Why it differed: the tide page used a global ocean model for the sea next
   to the port. Inside the Gulf of Kutch the tide is much bigger and later
   than the open sea, and the model gives heights above mean sea level,
   while a port tide table gives heights above chart datum.
   Now:
   • 📋 Your tide table — paste the port’s official high / low waters
     (e.g. “24/12/2026 0200 6.1  0810 1.4  1340 4.9  2000 -0.2”). Those days
     show exactly your figures; the curve is drawn through them.
   • From the days you enter, TugWatch learns how far off the model is for
     that port (minutes late / early, range and datum) and corrects every
     other day the same way — so the more days you enter, the closer it gets.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function fd(d) { try { return fmtDate(d); } catch (e) { return d; } }
  function off() { if (!DB.tideOfficial || typeof DB.tideOfficial !== 'object') DB.tideOfficial = {}; return DB.tideOfficial; }
  function cals() { if (!DB.tideCal || typeof DB.tideCal !== 'object') DB.tideCal = {}; return DB.tideCal; }
  function at(date, time) { return new Date(date + 'T' + time + ':00'); }

  /* model high / low waters from the hourly curve */
  function modelEx(d) {
    var out = [], h = d.h;
    for (var i = 1; i < h.length - 1; i++) {
      var a = h[i - 1], b = h[i], c = h[i + 1]; if (a == null || b == null || c == null) continue;
      var hi = b >= a && b > c, lo = b <= a && b < c; if (!hi && !lo) continue;
      var den = a - 2 * b + c, o = den ? 0.5 * (a - c) / den : 0; o = Math.max(-0.5, Math.min(0.5, o));
      out.push({ type: hi ? 'HW' : 'LW', at: new Date(new Date(d.t[i] + ':00').getTime() + o * 36e5), h: b - 0.25 * (a - c) * o });
    }
    return out;
  }
  function median(a) { a = a.slice().sort(function (x, y) { return x - y; }); return a.length ? a[Math.floor(a.length / 2)] : 0; }
  /* learn how far off the model is, from the official days inside this data */
  function learn(port, d, M) {
    var O = off()[port] || {}, pairs = [];
    Object.keys(O).forEach(function (date) { (O[date] || []).forEach(function (x) {
      var t = at(date, x.time), best = null; M.forEach(function (m) { if (m.type !== x.type) return; var dm = (t - m.at) / 6e4; if (Math.abs(dm) <= 330 && (!best || Math.abs(dm) < Math.abs(best.dm))) best = { m: m, dm: dm }; });
      if (best) pairs.push({ dm: best.dm, hm: best.m.h, ho: x.h });
    }); });
    if (pairs.length < 2) return cals()[port] || null;
    var dt = median(pairs.map(function (p) { return p.dm; })), n = pairs.length, sx = 0, sy = 0, sxx = 0, sxy = 0;
    pairs.forEach(function (p) { sx += p.hm; sy += p.ho; sxx += p.hm * p.hm; sxy += p.hm * p.ho; });
    var den = n * sxx - sx * sx, a = den > 1e-6 ? (n * sxy - sx * sy) / den : 1; if (!(a > 0.3 && a < 8)) a = 1; var b = (sy - a * sx) / n;
    var c = { dt: Math.round(dt), a: Math.round(a * 1000) / 1000, b: Math.round(b * 100) / 100, n: n, at: ymd(new Date()) }, old = cals()[port];
    if (!old || old.n !== c.n || old.dt !== c.dt || old.a !== c.a || old.b !== c.b) { cals()[port] = c; try { saveDB(); } catch (e) {} try { TWSync.syncNow(['tideCal']); } catch (e) {} }
    return c;
  }
  /* the corrected curve: your figures on your days, the corrected model elsewhere, a smooth tide curve through them */
  window.twTideCorrect = function (port, d, from, to) {
    try {
      var M = modelEx(d), O = off()[port] || {}, cal = learn(port, d, M), X = [], offDays = {};
      var t0 = d.t[0].slice(0, 10), t1 = d.t[d.t.length - 1].slice(0, 10);
      Object.keys(O).forEach(function (date) { if (date < t0 || date > t1) return; offDays[date] = 1; (O[date] || []).forEach(function (x) { X.push({ type: x.type, at: at(date, x.time), h: x.h, off: 1 }); }); });
      if (!cal && !X.length) return d;
      M.forEach(function (m) {
        var t = cal ? new Date(m.at.getTime() + cal.dt * 6e4) : m.at, h = cal ? m.h * cal.a + cal.b : m.h;
        if (offDays[ymd(t)]) return; if (X.some(function (x) { return x.off && Math.abs(x.at - t) < 3 * 36e5; })) return;
        X.push({ type: m.type, at: t, h: h });
      });
      X.sort(function (a, b) { return a.at - b.at; });
      var H = d.t.map(function (ts, i) {
        var T = new Date(ts + ':00');
        for (var k = 0; k < X.length - 1; k++) { var a = X[k], b = X[k + 1]; if (T >= a.at && T <= b.at) { var f = (T - a.at) / (b.at - a.at || 1); return Math.round(((a.h + b.h) / 2 + (a.h - b.h) / 2 * Math.cos(Math.PI * f)) * 1000) / 1000; } }
        return d.h[i] == null ? null : (cal ? d.h[i] * cal.a + cal.b : d.h[i]);
      });
      var nd = { t: d.t, h: H, corrected: true };
      var inR = Object.keys(offDays).filter(function (x) { return (!from || x >= from) && (!to || x <= to); }).length;
      nd.note = 'Heights are above <b>chart datum</b>, matched to <b>your tide table</b>' + (inR ? ' — ' + inR + ' day' + (inR > 1 ? 's' : '') + ' this week are exactly your figures' : '') + (cal ? '; other days are the tide model corrected for this port (' + (cal.dt ? Math.abs(cal.dt) + ' min ' + (cal.dt > 0 ? 'later' : 'earlier') : 'same time') + ', range × ' + cal.a + ', datum ' + (cal.b >= 0 ? '+' : '') + cal.b + ' m — learned from ' + cal.n + ' high / low waters you entered).' : '.') + ' Enter more days with <b>📋 Your tide table</b> to make it closer. Times are India time.';
      return nd;
    } catch (e) { console.warn('tide correct', e); return d; }
  };

  /* read pasted tide lines */
  function parse(txt) {
    var days = {}, cur = null, T = String(txt || '').replace(/\(\s*-\s*\)/g, '-').replace(/[–—]/g, '-');
    T.split(/\n/).forEach(function (line) {
      var dm = line.match(/\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})\b|\b(\d{4})-(\d{2})-(\d{2})\b/);
      if (dm) { var y, mo, da; if (dm[4]) { y = dm[4]; mo = dm[5]; da = dm[6]; } else { da = dm[1]; mo = dm[2]; y = dm[3].length === 2 ? '20' + dm[3] : dm[3]; } cur = y + '-' + pad(+mo) + '-' + pad(+da); line = line.replace(dm[0], ' '); days[cur] = days[cur] || []; }
      if (!cur) return;
      var re = /\b(\d{1,2})[:.]?(\d{2})\s*(?:hrs?|h)?\s*[-:=]?\s*(-?\s?\d{1,2}(?:\.\d{1,2})?)\s*(?:m(?:trs?|eters?|etres?)?)?\b/gi, m;
      while ((m = re.exec(line))) { var hh = +m[1], mm = +m[2], ht = parseFloat(String(m[3]).replace(/\s/g, '')); if (hh > 24 || mm > 59 || isNaN(ht) || Math.abs(ht) > 15) continue; days[cur].push({ time: pad(hh % 24) + ':' + pad(mm), h: ht }); }
    });
    Object.keys(days).forEach(function (k) {
      var L = days[k].sort(function (a, b) { return a.time < b.time ? -1 : 1; }); if (!L.length) { delete days[k]; return; }
      var mean = L.reduce(function (a, x) { return a + x.h; }, 0) / L.length;
      L.forEach(function (x, i) { var p = L[i - 1], n = L[i + 1]; x.type = p && n ? (x.h > p.h && x.h > n.h ? 'HW' : x.h < p.h && x.h < n.h ? 'LW' : x.h >= mean ? 'HW' : 'LW') : p ? (x.h > p.h ? 'HW' : 'LW') : n ? (x.h > n.h ? 'HW' : 'LW') : (x.h >= mean ? 'HW' : 'LW'); });
    });
    return days;
  }
  window.twTideParse = parse;
  function portName(p) { var P = window.TW_TIDE_PORTS || {}; return P[p] ? P[p][0] : p; }
  window.twTideOfficial = function () {
    var port = ($i('lunar-port-sel') || {}).value || 'sikka', O = off()[port] || {}, old = $i('tw-tdo'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-tdo'; m.className = 'overlay on'; m.style.zIndex = 10070;
    var have = Object.keys(O).sort();
    m.innerHTML = '<div class="modal" style="max-width:640px"><div class="modal-title">📋 Your tide table — ' + E(portName(port)) + '</div><div class="modal-sub">Paste the high and low waters from the port’s tide table or chart (heights above chart datum). Any layout works — one day per line or the date on its own line. Those days will show exactly these figures, and TugWatch corrects the other days from them.</div>'
      + '<textarea class="fi" id="tdo-txt" rows="7" style="font-family:monospace" placeholder="24/12/2026\n0200 - 6.1mtr\n0810 - 1.4mtr\n1340 - 4.9mtr\n2000 - (-)0.2mtr"></textarea>'
      + '<div id="tdo-prev" style="font-size:12.5px;margin:8px 0"></div>'
      + (have.length ? '<div class="oc-h" style="font-weight:800;font-size:12px;margin:10px 0 4px;color:var(--t3)">ALREADY ENTERED (' + have.length + ' day' + (have.length > 1 ? 's' : '') + ')</div><div style="max-height:180px;overflow:auto;font-size:12.5px">' + have.slice(-60).reverse().map(function (d) { return '<div style="display:flex;gap:8px;border-top:1px solid var(--b1);padding:4px 0"><b style="min-width:90px">' + fd(d) + '</b><span style="flex:1">' + O[d].map(function (x) { return x.type + ' ' + x.time + ' ' + x.h.toFixed(1) + ' m'; }).join(' · ') + '</span><a href="#" onclick="event.preventDefault();twTideOffDel(\'' + E(port) + '\',\'' + d + '\')">remove</a></div>'; }).join('') + '</div>' : '')
      + (cals()[port] ? '<div style="font-size:12px;color:var(--t3);margin-top:8px">Learned for this port: model ' + (cals()[port].dt ? Math.abs(cals()[port].dt) + ' min ' + (cals()[port].dt > 0 ? 'late' : 'early') : 'on time') + ', range × ' + cals()[port].a + ', datum ' + cals()[port].b + ' m (from ' + cals()[port].n + ' high / low waters).</div>' : '')
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-tdo\').remove()">Close</button><button class="btn btn-primary" onclick="twTideOffSave(\'' + E(port) + '\')">💾 Save</button></div></div>';
    document.body.appendChild(m);
    $i('tdo-txt').addEventListener('input', function () { var D = parse(this.value), ks = Object.keys(D); $i('tdo-prev').innerHTML = ks.length ? ks.map(function (k) { return '<div><b>' + fd(k) + ':</b> ' + D[k].map(function (x) { return '<span style="color:' + (x.type === 'HW' ? '#2563eb' : '#ea580c') + '">' + (x.type === 'HW' ? 'High' : 'Low') + ' ' + x.time + ' ' + x.h.toFixed(1) + ' m</span>'; }).join(' · ') + '</div>'; }).join('') : (this.value.trim() ? '<span style="color:#b45309">Could not read a date with times and heights yet.</span>' : ''); });
  };
  window.twTideOffSave = function (port) {
    var D = parse(($i('tdo-txt') || {}).value), ks = Object.keys(D); if (!ks.length) return uiAlert('Nothing to save — paste a date with its high and low waters.');
    var O = off()[port] = off()[port] || {}; ks.forEach(function (k) { O[k] = D[k]; });
    try { saveDB(); } catch (e) {} try { TWSync.syncNow(['tideOfficial']); } catch (e) {} try { audit('🌊 Tide table entered for ' + portName(port) + ': ' + ks.map(fd).join(', '), 'var(--accent)'); } catch (e) {}
    try { localStorage.removeItem('tw_tide_x'); Object.keys(localStorage).forEach(function (k) { if (/^tw_tide_/.test(k)) localStorage.removeItem(k); }); } catch (e) {}
    $i('tw-tdo').remove(); toast('🌊 Saved — ' + ks.length + ' day' + (ks.length > 1 ? 's' : ''), 'var(--ok)');
    var dp = $i('lunar-date-picker'); if (dp && ks.length === 1) dp.value = ks[0]; try { renderTides(); } catch (e) {}
  };
  window.twTideOffDel = function (port, date) { var O = off()[port] || {}; delete O[date]; delete cals()[port]; try { saveDB(); } catch (e) {} twTideOfficial(); try { renderTides(); } catch (e) {} };
  TWUI.ensure('tide-table-btn', function () { var s = $i('lunar-port-sel'); if (!s || $i('tw-tdo-btn') || !s.isConnected || (s.closest('.page') && !s.closest('.page.on'))) return;   /* 9.99.44: no offsetParent — it forced the whole page to be measured on every change */ s.insertAdjacentHTML('afterend', '<button class="btn btn-outline btn-sm" id="tw-tdo-btn" style="margin-left:6px" onclick="twTideOfficial()">📋 Your tide table</button>'); });
})();
