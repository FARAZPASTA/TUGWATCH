/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.40
   1. Tide Tables: real predicted water level (Open-Meteo global tide model) instead of the old made-up
      "astro model". High / low water times and heights for 7 days, a curve with "now", top-bar level.
   2. 📱 Phone widgets: tiles at the top of the dashboard on phones (fuel on board, tide, alerts per vessel,
      fuel logs, certificates) + app-icon shortcuts (long-press the TugWatch icon).
   3. Company documents: the same file was added again on every company save (ACE Marine IEC ×4) — fixed,
      and the extra copies are removed.
   4. "Log HSD Trip" opens the 📋 Daily log form, which takes several running periods (ran 1 h, stopped, ran 2 h).
   5. Alerts: vessel buttons with counts on top + "Send this list on WhatsApp" for that vessel.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayS() { return ymd(new Date()); }
  function addD(s, n) { var d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return ymd(d); }
  function isPhone() { return window.innerWidth <= 768; }
  function fdt(s) { try { return fmtDate(s); } catch (e) { return s; } }
  function hm(h) { var m = Math.round(h * 60); return pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60); }

  /* ───────────── 1. real tides ───────────── */
  var PORTS = {
    sikka: ['Sikka (Gulf of Kutch)', 22.47, 69.80], bedi: ['Bedi / Rozi', 22.56, 70.00], kandla: ['Deendayal (Kandla)', 22.93, 70.15],
    navlakhi: ['Navlakhi', 22.95, 70.40], vadinar: ['Vadinar', 22.50, 69.70], okha: ['Okha', 22.47, 69.08], pipavav: ['Pipavav', 20.90, 71.51], dahej: ['Dahej', 21.70, 72.53], mundra: ['Mundra', 22.70, 69.70], mumbai: ['Mumbai / JNPT', 18.92, 72.88],
    cochin: ['Cochin', 9.97, 76.20], chennai: ['Chennai', 13.10, 80.33], vizag: ['Visakhapatnam', 17.68, 83.32], kolkata: ['Haldia (Hooghly)', 21.95, 88.10]
  };
  window.TW_TIDE_PORTS = PORTS;
  var mem = {};
  function fetchTide(port, from, to) { return fetchTide0(port, addD(from, -2), addD(to, 2)).then(function (d) { return typeof window.twTideCorrect === 'function' ? window.twTideCorrect(port, d, from, to) : d; }); }
  function fetchTide0(port, from, to) {
    var key = port + '|' + from + '|' + to, P = PORTS[port] || PORTS.sikka;
    if (mem[key] && Date.now() - mem[key].t < 6 * 36e5) return Promise.resolve(mem[key].d);
    try { var c = JSON.parse(localStorage.getItem('tw_tide_' + key) || 'null'); if (c && Date.now() - c.t < 6 * 36e5) { mem[key] = c; return Promise.resolve(c.d); } } catch (e) {}
    var url = 'https://marine-api.open-meteo.com/v1/marine?latitude=' + P[1] + '&longitude=' + P[2] + '&hourly=sea_level_height_msl&timezone=Asia%2FKolkata&start_date=' + from + '&end_date=' + to;
    return fetch(url).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (j) {
      var t = (j.hourly && j.hourly.time) || [], h = (j.hourly && j.hourly.sea_level_height_msl) || [];
      if (!t.length || h.every(function (x) { return x == null; })) throw new Error('No tide data for this port');
      var d = { t: t, h: h };
      mem[key] = { t: Date.now(), d: d }; try { localStorage.setItem('tw_tide_' + key, JSON.stringify(mem[key])); } catch (e) {}
      return d;
    });
  }
  /* high and low waters: turning points of the hourly curve, refined with a parabola */
  function extremes(d) {
    var out = [], h = d.h;
    for (var i = 1; i < h.length - 1; i++) {
      var a = h[i - 1], b = h[i], c = h[i + 1]; if (a == null || b == null || c == null) continue;
      var hi = b >= a && b > c, lo = b <= a && b < c; if (!hi && !lo) continue;
      var den = a - 2 * b + c, off = den ? 0.5 * (a - c) / den : 0; off = Math.max(-0.5, Math.min(0.5, off));
      var ht = b - 0.25 * (a - c) * off, base = new Date(d.t[i] + ':00'), at = new Date(base.getTime() + off * 36e5);
      out.push({ type: hi ? 'HW' : 'LW', at: at, date: ymd(at), time: pad(at.getHours()) + ':' + pad(at.getMinutes()), h: ht });
    }
    return out;
  }
  function levelAt(d, when) {
    var t0 = new Date(d.t[0] + ':00').getTime(), x = (when.getTime() - t0) / 36e5, i = Math.floor(x);
    if (i < 0 || i >= d.h.length - 1 || d.h[i] == null || d.h[i + 1] == null) return null;
    return d.h[i] + (d.h[i + 1] - d.h[i]) * (x - i);
  }
  function moon(dateStr) { try { var a = getAstroLunarState(dateStr); return a ? (a.phaseIcon + ' ' + a.phaseName + (a.isSpring ? ' · spring tides (bigger range)' : a.isNeap ? ' · neap tides (smaller range)' : '')) : ''; } catch (e) { return ''; } }

  window.twTideData = function (port, date) { return fetchTide(port, addD(date, -1), addD(date, 7)); };
  var drawing = 0;
  function render() {
    var host = $i('lunar-hud-container'); if (!host) return;
    var ps = $i('lunar-port-sel'), di = $i('lunar-date-picker');
    if (di && !di.value) di.value = todayS();
    var port = (ps && ps.value) || 'sikka', date = (di && di.value) || todayS(), P = PORTS[port] || PORTS.sikka, my = ++drawing;
    var qb = $i('lunar-quick-badge'); if (qb) qb.innerHTML = '<span class="chip" style="font-size:11px">' + E(moon(date)) + '</span>';
    host.innerHTML = '<div style="padding:30px;text-align:center;color:var(--t3)">Loading tide prediction for ' + E(P[0]) + '…</div>';
    twTideData(port, date).then(function (d) {
      if (my !== drawing) return;
      var ex = extremes(d), now = new Date(), isToday = date === todayS();
      var day = ex.filter(function (x) { return x.date === date; });
      /* curve for the chosen day */
      var W = 760, H = 230, L = 40, R = 12, T = 14, B = 28, pts = [], lo = 99, hi = -99;
      d.t.forEach(function (t, i) { if (t.slice(0, 10) === date && d.h[i] != null) { var hr = +t.slice(11, 13); pts.push([hr, d.h[i]]); lo = Math.min(lo, d.h[i]); hi = Math.max(hi, d.h[i]); } });
      var nx = d.t.indexOf(addD(date, 1) + 'T00:00'); if (nx >= 0 && d.h[nx] != null) { pts.push([24, d.h[nx]]); lo = Math.min(lo, d.h[nx]); hi = Math.max(hi, d.h[nx]); }
      lo = Math.floor(lo * 2) / 2 - 0.5; hi = Math.ceil(hi * 2) / 2 + 0.5;
      var X = function (h) { return L + h * (W - L - R) / 24; }, Y = function (v) { return T + (H - T - B) * (hi - v) / (hi - lo || 1); };
      var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto">';
      for (var g = Math.ceil(lo); g <= hi; g++) svg += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(g) + '" y2="' + Y(g) + '" stroke="' + (g === 0 ? '#94a3b8' : '#e2e8f0') + '"' + (g === 0 ? ' stroke-dasharray="4 3"' : '') + '/><text x="' + (L - 6) + '" y="' + (Y(g) + 4) + '" font-size="11" text-anchor="end" fill="#64748b">' + (g > 0 ? '+' : '') + g + ' m</text>';
      for (var hh = 0; hh <= 24; hh += 3) svg += '<text x="' + X(hh) + '" y="' + (H - 8) + '" font-size="11" text-anchor="middle" fill="#64748b">' + pad(hh % 24) + ':00</text>';
      if (pts.length > 1) {
        var line = pts.map(function (p) { return X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1); }).join(' ');
        svg += '<polygon fill="rgba(37,99,235,.10)" points="' + X(pts[0][0]) + ',' + Y(lo) + ' ' + line + ' ' + X(pts[pts.length - 1][0]) + ',' + Y(lo) + '"/><polyline fill="none" stroke="#2563eb" stroke-width="2.5" points="' + line + '"/>';
      }
      day.forEach(function (x) { var hr = x.at.getHours() + x.at.getMinutes() / 60; svg += '<circle cx="' + X(hr) + '" cy="' + Y(x.h) + '" r="4.5" fill="' + (x.type === 'HW' ? '#2563eb' : '#ea580c') + '"/><text x="' + X(hr) + '" y="' + (Y(x.h) + (x.type === 'HW' ? -9 : 17)) + '" font-size="11.5" font-weight="700" text-anchor="middle" fill="#0f172a">' + x.type + ' ' + x.time + ' (' + (x.h > 0 ? '+' : '') + x.h.toFixed(1) + ')</text>'; });
      var lvl = isToday ? levelAt(d, now) : null, rising = isToday ? levelAt(d, new Date(now.getTime() + 9e5)) > lvl : null;
      if (isToday && lvl != null) { var nh = now.getHours() + now.getMinutes() / 60; svg += '<line x1="' + X(nh) + '" x2="' + X(nh) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="#dc2626" stroke-width="1.5"/><text x="' + (X(nh) + 4) + '" y="' + (T + 10) + '" font-size="11" fill="#dc2626">now</text>'; }
      svg += '</svg>';
      var next = ex.filter(function (x) { return x.at > now; }).slice(0, 2);
      var head = '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin-bottom:10px">'
        + (isToday && lvl != null ? '<div class="card" style="padding:10px 12px"><div style="font-size:11.5px;color:var(--t3)">Water level now</div><div style="font-size:22px;font-weight:800">' + (lvl > 0 ? '+' : '') + lvl.toFixed(2) + ' m</div><div style="font-size:12px;color:' + (rising ? 'var(--ok)' : 'var(--warn)') + '">' + (rising ? '📈 Rising (flood)' : '📉 Falling (ebb)') + '</div></div>' : '')
        + next.map(function (x) { return '<div class="card" style="padding:10px 12px"><div style="font-size:11.5px;color:var(--t3)">Next ' + (x.type === 'HW' ? 'high water' : 'low water') + '</div><div style="font-size:22px;font-weight:800">' + x.time + '</div><div style="font-size:12px;color:var(--t2)">' + (x.date !== todayS() ? fdt(x.date) + ' · ' : '') + (x.h > 0 ? '+' : '') + x.h.toFixed(2) + ' m</div></div>'; }).join('')
        + '<div class="card" style="padding:10px 12px"><div style="font-size:11.5px;color:var(--t3)">Moon</div><div style="font-size:14px;font-weight:700;margin-top:4px">' + E(moon(date)) + '</div></div></div>';
      var days = []; for (var k = 0; k < 7; k++) days.push(addD(date, k));
      var table = '<table style="width:100%;border-collapse:collapse;font-size:13px;margin-top:10px"><tr style="color:var(--t3);text-align:left"><th style="padding:6px">Date</th><th style="padding:6px">High water</th><th style="padding:6px">Low water</th><th style="padding:6px">Range</th></tr>'
        + days.map(function (dd) {
          var xs = ex.filter(function (x) { return x.date === dd; }), hw = xs.filter(function (x) { return x.type === 'HW'; }), lw = xs.filter(function (x) { return x.type === 'LW'; });
          var rng = hw.length && lw.length ? Math.max.apply(null, hw.map(function (x) { return x.h; })) - Math.min.apply(null, lw.map(function (x) { return x.h; })) : null;
          var cell = function (l) { return l.map(function (x) { return '<b>' + x.time + '</b> <span style="color:var(--t3)">' + (x.h > 0 ? '+' : '') + x.h.toFixed(2) + ' m</span>'; }).join('<br>') || '—'; };
          return '<tr style="border-top:1px solid var(--b1)' + (dd === date ? ';background:var(--accent-dim,#eef5ff)' : '') + '"><td style="padding:6px;white-space:nowrap">' + fdt(dd) + '</td><td style="padding:6px">' + cell(hw) + '</td><td style="padding:6px">' + cell(lw) + '</td><td style="padding:6px">' + (rng != null ? rng.toFixed(1) + ' m' : '—') + '</td></tr>';
        }).join('') + '</table>';
      host.innerHTML = '<div class="card" style="padding:14px 16px">' + head
        + '<div style="font-weight:800;margin:4px 0">' + E(P[0]) + ' — ' + fdt(date) + '</div>' + svg + table
        + '<div style="font-size:11.5px;color:var(--t3);margin-top:10px;line-height:1.55">' + (d.note || 'Heights are above <b>mean sea level</b> (not chart datum), from the Open-Meteo global tide model for the sea next to the port. Times are India time. Good for planning; for berthing and under-keel clearance use the port\'s official tide table — or enter it with <b>📋 Your tide table</b> so TugWatch matches it.') + '</div></div>';
      window.__twTideLast = { port: port, date: date, ex: ex, d: d };
    }).catch(function (e) {
      if (my !== drawing) return;
      host.innerHTML = '<div class="card" style="padding:20px;text-align:center"><div style="font-weight:700">Could not load the tide prediction</div><div style="font-size:12.5px;color:var(--t3);margin-top:6px">' + E(e.message || e) + ' — check the internet connection and try again.</div><button class="btn btn-primary btn-sm" style="margin-top:10px" onclick="renderTides()">Try again</button></div>';
    });
  }
  function topbar() {
    fetchTide('sikka', addD(todayS(), -1), addD(todayS(), 2)).then(function (d) {
      var now = new Date(), l = levelAt(d, now); if (l == null) return;
      var up = levelAt(d, new Date(now.getTime() + 9e5)) > l, ex = extremes(d).filter(function (x) { return x.at > now; })[0];
      var a = $i('tb-tide-height'); if (a) a.textContent = (l > 0 ? '+' : '') + l.toFixed(2) + ' m';
      var b = $i('tb-tide-status'); if (b) { b.textContent = up ? '📈 Rising' : '📉 Falling'; b.className = 'chip ' + (up ? 'chip-ok' : 'chip-warn'); }
      var c = $i('tb-tide-stream'); if (c) c.textContent = ex ? 'Next ' + ex.type + ' ' + ex.time : '';
      window.__twTideNow = { l: l, up: up, next: ex };
    }).catch(function () {});
  }
  renderTides = window.renderTides = function () { render(); topbar(); };
  try { eval('renderTides = window.renderTides'); } catch (e) {}
  exportLunarTideSchedule = window.exportLunarTideSchedule = function () {
    var L = window.__twTideLast; if (!L) { uiAlert('Open the tide table first.'); return; }
    var rows = [['Port', 'Date', 'Type', 'Time (IST)', 'Height above MSL (m)']].concat(L.ex.filter(function (x) { return x.date >= L.date; }).map(function (x) { return [(PORTS[L.port] || [])[0], x.date, x.type === 'HW' ? 'High water' : 'Low water', x.time, x.h.toFixed(2)]; }));
    var csv = rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'Tides_' + L.port + '_' + L.date + '.csv'; a.click();
  };
  try { eval('exportLunarTideSchedule = window.exportLunarTideSchedule'); } catch (e) {}
  setTimeout(topbar, 4000); setInterval(topbar, 10 * 60000);
  /* the old engine also showed made-up current speed and eclipse "surge" — hide those top-bar bits */
  var st0 = document.createElement('style'); st0.textContent = '#tb-lunar-phase{display:none!important}'; document.head.appendChild(st0);

  /* ───────────── 2. phone widgets ───────────── */
  function vs() { return (DB.vessels || []).filter(Boolean); }
  function widgets() {
    if (!isPhone() || !window.CU || !window.DB) return;
    var dash = $i('p-dashboard'); if (!dash || !dash.classList.contains('active') && dash.style.display === 'none') return;
    var w = $i('tw-mw'); if (!w) { w = document.createElement('div'); w.id = 'tw-mw'; var hdr = dash.querySelector('.page-hdr'); if (hdr) hdr.insertAdjacentElement('afterend', w); else dash.insertBefore(w, dash.firstChild); }
    var items = []; try { items = (typeof twAlertItems === 'function' ? twAlertItems() : []).filter(function (i) { return !i.ack && !i.done && (i.sev === 'overdue' || i.sev === 'urgent'); }); } catch (e) {}
    var tile = function (icon, title, body, onclick, wide) { return '<div class="tw-mw-t' + (wide ? ' wide' : '') + '" onclick="' + onclick + '"><div class="tw-mw-h">' + icon + ' ' + title + '</div>' + body + '</div>'; };
    var fuel = vs().map(function (v) { var b = typeof twHsdBalanceOf === 'function' ? twHsdBalanceOf(v.id) : null; if (!b || b.rob == null) return ''; return '<div class="tw-mw-r"><span>' + E(v.name) + '</span><b>' + Math.round(b.rob).toLocaleString('en-IN') + ' L</b></div><div class="tw-mw-s">' + fdt(b.robDate) + (b.left != null ? ' · ~' + b.left + ' days left' : '') + '</div>'; }).join('') || '<div class="tw-mw-s">No fuel logs yet</div>';
    var tn = window.__twTideNow, tide = tn ? '<div class="tw-mw-big">' + (tn.l > 0 ? '+' : '') + tn.l.toFixed(2) + ' m</div><div class="tw-mw-s">' + (tn.up ? '📈 Rising' : '📉 Falling') + (tn.next ? ' · next ' + tn.next.type + ' ' + tn.next.time : '') + '</div>' : '<div class="tw-mw-s">Loading…</div>';
    var byV = {}; items.forEach(function (i) { var k = i.who || 'Office'; byV[k] = (byV[k] || 0) + 1; });
    var al = Object.keys(byV).sort(function (a, b) { return byV[b] - byV[a]; }).slice(0, 4).map(function (k) { return '<div class="tw-mw-r"><span>' + E(k) + '</span><b style="color:var(--err)">' + byV[k] + '</b></div>'; }).join('') || '<div class="tw-mw-s" style="color:var(--ok)">✅ Nothing urgent</div>';
    var y = addD(todayS(), -1), logs = vs().map(function (v) { var ok = !!(DB.hsd || {})[y + '_' + v.id] || !!(DB.hsd || {})[todayS() + '_' + v.id]; return '<div class="tw-mw-r"><span>' + E(v.name) + '</span><b style="color:' + (ok ? 'var(--ok)' : 'var(--t3)') + '">' + (ok ? '✓' : '—') + '</b></div>'; }).join('');
    var cert = 0; try { (DB.certs || DB.certificates || []).forEach(function (c) { var e = c && (c.expiry || c.exp || c.validTill); if (e) { var n = (Date.parse(e) - Date.now()) / 864e5; if (n < 30) cert++; } }); } catch (e) {}
    w.innerHTML = tile('⛽', 'Fuel on board', fuel, "go('fuel')", true) + tile('🌊', 'Tide · Sikka', tide, "go('tides')") + tile('🔔', 'Urgent alerts', al, "go('due')")
      + tile('📋', 'Fuel log yesterday/today', logs, "go('fuel')") + tile('📜', 'Certificates', '<div class="tw-mw-big">' + cert + '</div><div class="tw-mw-s">expired or due in 30 days</div>', "go('certificates')");
  }
  var st = document.createElement('style');
  st.textContent = '#tw-mw{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 12px}#tw-mw .tw-mw-t{background:var(--s0,#fff);border:1px solid var(--b1);border-radius:14px;padding:10px 12px;box-shadow:0 1px 2px rgba(0,0,0,.04);cursor:pointer;min-width:0}'
    + '#tw-mw .wide{grid-column:1/-1}#tw-mw .tw-mw-h{font-size:11.5px;font-weight:800;color:var(--t3);text-transform:uppercase;letter-spacing:.04em;margin-bottom:6px}#tw-mw .tw-mw-r{display:flex;justify-content:space-between;gap:8px;font-size:13.5px;padding:1px 0}#tw-mw .tw-mw-r span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '#tw-mw .tw-mw-s{font-size:11.5px;color:var(--t3)}#tw-mw .tw-mw-big{font-size:22px;font-weight:800}@media(min-width:769px){#tw-mw{display:none}}';
  document.head.appendChild(st);
  setInterval(widgets, 15000); setTimeout(widgets, 5000);
  window.addEventListener('resize', function () { if (!isPhone()) { var w = $i('tw-mw'); if (w) w.remove(); } });
  if (typeof go === 'function') { var oGo = go; go = window.go = function (p) { var r = oGo.apply(this, arguments); if (p === 'dashboard') setTimeout(widgets, 300); return r; }; try { eval('go = window.go'); } catch (e) {} }
  /* app-icon shortcuts: /?go=fuel etc. */
  var gt = setInterval(function () {
    if (!window.CU) return; clearInterval(gt);
    var p = new URLSearchParams(location.search).get('go'); if (p && /^[a-z-]+$/.test(p)) setTimeout(function () { try { go(p); } catch (e) {} if (p === 'fuel-log' && typeof twEngForm === 'function') { try { go('fuel'); } catch (e) {} twEngForm({}); } }, 1200);
  }, 1000);

  /* ───────────── 3. company documents added again on every save ───────────── */
  function dedupe(list) { var seen = {}; return (list || []).filter(function (d) { if (!d) return false; var k = d.id || (d.name + '|' + (d.data ? d.data.length : '') + '|' + (d.url || '')); if (seen[k]) return false; seen[k] = 1; return true; }); }
  window.twDedupeCompanyDocs = function () {
    var n = 0; (DB.companies || []).forEach(function (c) { if (c && Array.isArray(c.docs)) { var b = dedupe(c.docs); if (b.length !== c.docs.length) { n += c.docs.length - b.length; c.docs = b; } } });
    if (n) { try { saveDB(); } catch (e) {} try { syncCollectionToCloud('companies'); } catch (e) {} try { audit('Removed ' + n + ' repeated company document entr' + (n === 1 ? 'y' : 'ies'), 'var(--accent)'); } catch (e) {} }
    return n;
  };
  var dt = setInterval(function () {
    if (!window.CU || !window.DB || !DB.companies) return; clearInterval(dt);
    if (CU.role === 'master' || CU.role === 'admin') setTimeout(twDedupeCompanyDocs, 5000);
  }, 2000);

  /* ───────────── 4. Log HSD Trip → daily log form with several running periods ───────────── */
  var hsdT = setInterval(function () {
    if (typeof openHSDModal !== 'function' || typeof twEngForm !== 'function') return; clearInterval(hsdT);
    openHSDModal = window.openHSDModal = function (vid) {
      var d = $i('hsd-date'), v = typeof vid === 'string' ? vid : ((window.__twAl && __twAl.vessel) || '');
      twEngForm({ date: (d && d.value) || todayS(), vid: v || undefined });
    };
    try { eval('openHSDModal = window.openHSDModal'); } catch (e) {}
    window.openAddHSDModal = function () { openHSDModal(); };
  }, 500);

  /* ───────────── 5. alerts: vessel buttons ───────────── */
  if (typeof renderAlertsCentre === 'function') {
    var oR = renderAlertsCentre;
    renderAlertsCentre = window.renderAlertsCentre = function () {
      var r = oR.apply(this, arguments);
      try {
        var host = $i('p-due'); if (!host) return r;
        var all = (window.__twAlLast || []).filter(function (i) { return !i.ack && !i.done; }), S = window.__twAl || {};
        var vnames = vs().map(function (v) { return v.name; }), cnt = {}, office = 0;
        all.forEach(function (i) { if (vnames.indexOf(i.who) >= 0) cnt[i.who] = (cnt[i.who] || 0) + 1; else office++; });
        var cur = S.vessel ? (vs().filter(function (v) { return v.id === S.vessel; })[0] || {}).name : '';
        var chip = function (label, n, val, on) { return '<button class="btn btn-sm ' + (on ? 'btn-primary' : 'btn-outline') + '" style="border-radius:999px" onclick="__twAl.vessel=\'' + val + '\';renderAlertsCentre()">' + E(label) + ' <span style="opacity:.75;font-weight:800">' + n + '</span></button>'; };
        var bar = document.createElement('div'); bar.id = 'tw-al-vbar';
        bar.style.cssText = 'display:flex;gap:6px;flex-wrap:nowrap;overflow-x:auto;padding:2px 0 10px;margin-bottom:4px;-webkit-overflow-scrolling:touch';
        bar.innerHTML = chip('All', all.length, '', !S.vessel) + vs().map(function (v) { return chip('🚢 ' + v.name, cnt[v.name] || 0, v.id, S.vessel === v.id); }).join('')
          + (office ? '<span style="align-self:center;font-size:12px;color:var(--t3);white-space:nowrap;padding:0 4px">+ ' + office + ' office / company</span>' : '')
          + (cur ? '<button class="btn btn-sm" style="background:#25d366;color:#fff;border-radius:999px;white-space:nowrap" onclick="twAlVesselWA()">📲 Send ' + E(cur) + ' list on WhatsApp</button>' : '');
        var old = $i('tw-al-vbar'); if (old) old.remove();
        var hdr = host.querySelector('.page-hdr'); if (hdr) hdr.insertAdjacentElement('afterend', bar); else host.insertBefore(bar, host.firstChild);
      } catch (e) { console.warn('al vbar', e); }
      return r;
    };
    try { eval('renderAlertsCentre = window.renderAlertsCentre'); } catch (e) {}
  }
  window.twAlVesselWA = function () {
    var S = window.__twAl || {}, v = vs().filter(function (x) { return x.id === S.vessel; })[0]; if (!v) return;
    var list = (window.__twAlLast || []).filter(function (i) { return !i.ack && !i.done && i.who === v.name; });
    var txt = '*' + v.name + ' — pending items (' + fdt(todayS()) + ')*\n\n' + list.map(function (i, k) { return (k + 1) + '. ' + (i.sev === 'overdue' ? '🔴 ' : i.sev === 'urgent' ? '🟠 ' : '') + String(i.what || '').replace(/<[^>]+>/g, '') + (i.date ? ' — ' + fdt(i.date) : ''); }).join('\n') + '\n\nPlease update. — TugWatch';
    window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank');
  };
})();
