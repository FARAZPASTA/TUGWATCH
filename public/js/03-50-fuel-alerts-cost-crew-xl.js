/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.39
   1. Alerts: ⛽ Fuel checks (fuel up with no delivery, fuel missing, closing that does not add up, meter not moving,
      litres per hour far from normal) and 📭 Fuel log not received — with ⚙ settings.
   2. HSD / Fuel: 📈 Litres per hour (monthly trend, every vessel) and 💰 Fuel cost per vessel / per job (Master & Admin only).
   3. Crew: 📊 Excel upload of the whole crew list (template, check, save).
   4. 📱 Log-only logins for vessel Masters: the login opens straight into the daily fuel log of their vessel.
   5. Typing never waits for incoming updates: changes from others are held while you type and applied when you pause.
   6. ☁️ Nightly backups list for Master / Admin (made by the cloud every night at 02:30) + alert if they stop.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function todayS() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function nowHM() { var d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function fd(d) { try { return fmtDate(d); } catch (e) { return d; } }
  function n0(x) { return Math.round(x || 0).toLocaleString('en-IN'); }
  function rs(x) { return x == null ? '—' : '₹' + Math.round(x).toLocaleString('en-IN'); }
  function isBoss() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin')); }
  function vs() { return (DB.vessels || []).filter(Boolean); }
  function vn(id) { var v = vs().filter(function (x) { return x.id === id; })[0]; return v ? v.name : id; }
  function cfg() { DB.masterConfig = DB.masterConfig || {}; return DB.masterConfig; }
  function saveCfg() { try { saveDB(); } catch (e) {} try { if (typeof syncCollectionToCloud === 'function') syncCollectionToCloud('masterConfig'); } catch (e) {} }
  function overlay(id, maxw, html, z) {
    var o = $i(id); if (o) o.remove(); var w = document.createElement('div'); w.id = id; w.className = 'overlay on'; w.style.zIndex = z || 10060;
    w.innerHTML = '<div class="modal" style="max-width:' + maxw + 'px;max-height:92vh;overflow:auto">' + html + '</div>';
    document.body.appendChild(w); w.addEventListener('click', function (e) { if (e.target === w) w.remove(); }); return w;
  }
  var C = window.TWFuelCore;

  /* ───────────── 1. alerts ───────────── */
  function fcCfg() { return (DB.masterConfig && DB.masterConfig.fuelCheck) || {}; }
  function flCfg() { return (DB.masterConfig && DB.masterConfig.fuelLog) || {}; }
  var KIND = { gain: '⛽ Fuel went up', loss: '⛽ Fuel missing', arith: '⛽ Closing does not add up', stuck: '⛽ Meter not moving', lph: '⛽ Unusual litres per hour' };
  window.twFuelAlertItems = function () {
    if (!C) return [];
    var out = [], t = todayS();
    try {
      if (fcCfg().on !== false) C.checks(DB.hsd || {}, vs(), { today: t, lookback: +fcCfg().days || 30, tolerance: +fcCfg().tol || 20, hi: +fcCfg().hi || 1.6, lo: +fcCfg().lo || 0.5 }).forEach(function (c) {
        out.push({ key: c.key, kind: 'Fuel check', icon: '⛽', who: c.who, vid: c.vid, date: c.date, page: 'fuel', what: c.what, note: KIND[c.kind] || '', fc: { vid: c.vid, date: c.date } });
      });
      C.missing(DB.hsd || {}, vs(), flCfg(), t, nowHM()).forEach(function (m) {
        out.push({ key: m.key, kind: 'Fuel log missing', icon: '📭', who: m.who, vid: m.vid, date: m.date, page: 'fuel', what: m.what, note: 'Ask the Master to send the daily fuel log', fc: { vid: m.vid, date: m.date, miss: 1 } });
      });
    } catch (e) { console.warn('fuel alerts', e); }
    return out;
  };
  if (typeof TW_AL_KINDS !== 'undefined') { TW_AL_KINDS['Fuel check'] = '⛽'; TW_AL_KINDS['Fuel log missing'] = '📭'; TW_AL_KINDS['Backup'] = '☁️'; }
  function backupItem() {
    if (!isBoss() || !window.__twAutoBk) return [];
    var last = window.__twAutoBk.last; if (!last || !last.at) return [];
    var hrs = (Date.now() - last.at) / 36e5; if (hrs < 36) return [];
    return [{ key: 'backup|stale|' + todayS(), kind: 'Backup', icon: '☁️', who: 'TugWatch', date: new Date(last.at).toISOString().slice(0, 10), page: 'dashboard', what: 'The nightly backup has not run for ' + Math.floor(hrs / 24) + ' days', note: 'Run UPDATE_DAILY_EMAIL again or tell Claude' }];
  }
  if (typeof twAlertItems === 'function') {
    var oA = twAlertItems;
    twAlertItems = window.twAlertItems = function () {
      var list = oA.apply(this, arguments), seen = {};
      /* the older HSD alerts (missing day, fuel up, does not add up) are replaced by the checks below, which have settings and match the daily email */
      list = list.filter(function (i) { var k = String(i.key || ''); return !((k.indexOf('hsdmiss|') === 0 && flCfg().on !== false) || ((k.indexOf('hsdup|') === 0 || k.indexOf('hsdbal|') === 0) && fcCfg().on !== false)); });
      list.forEach(function (i) { seen[i.key] = 1; });
      twFuelAlertItems().concat(backupItem()).forEach(function (it) {
        if (seen[it.key]) return;
        it.days = typeof twAlDays === 'function' ? twAlDays(it.date) : null;
        it.sev = it.kind === 'Fuel check' ? (/gain|loss/.test(it.key) ? 'overdue' : 'urgent') : 'urgent';
        it.ack = typeof twAlAckOf === 'function' ? twAlAckOf(it.key) : null; list.push(it);
      });
      var rank = { overdue: 0, urgent: 1, pending: 2, soon: 3, later: 4, done: 5 };
      return list.sort(function (a, b) { return (rank[a.sev] - rank[b.sev]) || ((a.days == null ? 999 : a.days) - (b.days == null ? 999 : b.days)); });
    };
    try { eval('twAlertItems = window.twAlertItems'); } catch (e) {}
  }
  if (typeof twAlRow === 'function') {
    var oRow = twAlRow;
    twAlRow = window.twAlRow = function (it) {
      var h = oRow.apply(this, arguments); if (!it || !it.fc) return h;
      var b = '<button class="btn btn-primary btn-sm" onclick="twFuelGoDay(\'' + it.fc.vid + '\',\'' + it.fc.date + '\')">' + (it.fc.miss ? '➕ Enter log' : '🔍 Open the log') + '</button>'
        + '<button class="btn btn-outline btn-sm" title="Fuel alert settings" onclick="twFuelAlertSettings()">⚙</button>';
      var i = h.lastIndexOf('</div>'), j = i > 0 ? h.lastIndexOf('</div>', i - 1) : -1; return j > 0 ? h.slice(0, j) + b + h.slice(j) : h + b;
    };
    try { eval('twAlRow = window.twAlRow'); } catch (e) {}
  }
  window.twFuelGoDay = function (vid, date) {
    try { go('fuel'); } catch (e) {}
    setTimeout(function () {
      var d = $i('hsd-date'); if (d) { d.value = date; d.dispatchEvent(new Event('change', { bubbles: true })); }
      try { renderHSD(); } catch (e) {}
      if (!(DB.hsd || {})[date + '_' + vid] && typeof twEngForm === 'function') twEngForm({ date: date, vid: vid });
    }, 250);
  };
  window.twFuelAlertSettings = function () {
    if (!isBoss()) { uiAlert('Only Master / Admin can change these settings.'); return; }
    var fc = fcCfg(), fl = flCfg(), exp = C ? C.expected(DB.hsd || {}, vs(), {}, todayS()).map(function (v) { return v.id; }) : [];
    var sel = fl.vessels && Object.keys(fl.vessels).length ? fl.vessels : null;
    var w = overlay('tw-fuelset', 560, '<div class="modal-title">⚙ Fuel alert settings</div>'
      + '<div class="tal-sec">⛽ Fuel checks</div>'
      + '<label style="display:flex;gap:8px;font-size:13px;margin:6px 0"><input type="checkbox" id="fs-on"' + (fc.on === false ? '' : ' checked') + '> Check the fuel logs and show problems on the Alerts page and in the daily email</label>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div class="fg"><label class="fl">Ignore differences up to (litres)</label><input class="fi" type="number" id="fs-tol" value="' + (+fc.tol || 20) + '"></div>'
      + '<div class="fg"><label class="fl">Look back (days)</label><input class="fi" type="number" id="fs-days" value="' + (+fc.days || 30) + '"></div></div>'
      + '<div class="tal-sec" style="margin-top:10px">📭 Fuel log not received</div>'
      + '<label style="display:flex;gap:8px;font-size:13px;margin:6px 0"><input type="checkbox" id="fl-on"' + (fl.on === false ? '' : ' checked') + '> Remind when a vessel has not sent its daily fuel log</label>'
      + '<div class="fg"><label class="fl">Yesterday\'s log is late after (time today)</label><input class="fi" type="time" id="fl-by" value="' + (fl.by || '11:00') + '" style="max-width:160px"></div>'
      + '<div style="font-size:12.5px;color:var(--t2);margin:6px 0 4px">Vessels that must send a log every day' + (sel ? '' : ' (now: every vessel that sent a log in the last 30 days)') + ':</div>'
      + vs().map(function (v) { var on = sel ? !!sel[v.id] : exp.indexOf(v.id) >= 0; return '<label style="display:inline-flex;gap:6px;margin:3px 14px 3px 0;font-size:13px"><input type="checkbox" data-fv="' + E(v.id) + '"' + (on ? ' checked' : '') + '> ' + E(v.name) + '</label>'; }).join('')
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-fuelset\').remove()">Cancel</button><button class="btn btn-primary" id="fs-ok">Save</button></div>', 10080);
    $i('fs-ok').onclick = function () {
      var c0 = cfg(); fc = c0.fuelCheck = Object.assign({}, c0.fuelCheck || {}); fl = c0.fuelLog = Object.assign({}, c0.fuelLog || {});
      fc.on = $i('fs-on').checked; fc.tol = +$i('fs-tol').value || 20; fc.days = +$i('fs-days').value || 30;
      fl.on = $i('fl-on').checked; fl.by = $i('fl-by').value || '11:00'; fl.vessels = {};
      w.querySelectorAll('[data-fv]').forEach(function (c) { fl.vessels[c.getAttribute('data-fv')] = c.checked; });
      saveCfg(); w.remove(); toast('Saved ✓', 'var(--ok)'); try { renderAlertsCentre(); } catch (e) {} try { updateBadges(); } catch (e) {}
    };
  };

  /* ───────────── 2a. litres per hour trend ───────────── */
  var COLORS = ['#2563eb', '#ea580c', '#16a34a', '#9333ea', '#0891b2', '#be123c'];
  window.twFuelLph = function () {
    if (!C) return;
    var M = C.lphMonthly(DB.hsd || {}), vids = Object.keys(M).filter(function (v) { return Object.keys(M[v]).length; });
    var months = {}; vids.forEach(function (v) { Object.keys(M[v]).forEach(function (m) { months[m] = 1; }); });
    var ms = Object.keys(months).sort().slice(-12);
    if (!ms.length) { uiAlert('No M/E running hours with litres in the fuel logs yet.'); return; }
    var W = 700, H = 280, L = 46, R = 16, T = 14, B = 34, max = 0;
    vids.forEach(function (v) { ms.forEach(function (m) { if (M[v][m]) max = Math.max(max, M[v][m].lph); }); });
    max = Math.ceil(max / 10) * 10 + 10;
    var x = function (i) { return L + (ms.length === 1 ? (W - L - R) / 2 : i * (W - L - R) / (ms.length - 1)); }, y = function (v) { return T + (H - T - B) * (1 - v / max); };
    var MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;font-family:inherit">';
    for (var g = 0; g <= max; g += max > 80 ? 20 : 10) svg += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(g) + '" y2="' + y(g) + '" stroke="#e2e8f0"/><text x="' + (L - 6) + '" y="' + (y(g) + 4) + '" font-size="11" text-anchor="end" fill="#64748b">' + g + '</text>';
    ms.forEach(function (m, i) { svg += '<text x="' + x(i) + '" y="' + (H - 12) + '" font-size="11" text-anchor="middle" fill="#64748b">' + MN[+m.slice(5) - 1] + ' ' + m.slice(2, 4) + '</text>'; });
    vids.forEach(function (v, k) {
      var col = COLORS[k % COLORS.length], pts = []; ms.forEach(function (m, i) { if (M[v][m]) pts.push([x(i), y(M[v][m].lph), M[v][m], m]); });
      if (pts.length > 1) svg += '<polyline fill="none" stroke="' + col + '" stroke-width="2.5" points="' + pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '"/>';
      pts.forEach(function (p) { svg += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4" fill="' + col + '"><title>' + E(vn(v)) + ' ' + p[3] + ': ' + p[2].lph.toFixed(1) + ' L/hr (' + n0(p[2].L) + ' L in ' + p[2].hrs.toFixed(1) + ' h)</title></circle>'; });
    });
    svg += '</svg>';
    var legend = vids.map(function (v, k) { return '<span style="display:inline-flex;align-items:center;gap:6px;margin-right:16px;font-size:13px"><span style="width:14px;height:4px;border-radius:2px;background:' + COLORS[k % COLORS.length] + '"></span>' + E(vn(v)) + '</span>'; }).join('');
    var table = '<table style="width:100%;border-collapse:collapse;font-size:12.5px;margin-top:10px"><tr style="color:var(--t3);text-align:right"><th style="text-align:left;padding:4px">Month</th>' + vids.map(function (v) { return '<th style="padding:4px">' + E(vn(v)) + '</th>'; }).join('') + '</tr>'
      + ms.slice().reverse().map(function (m) { return '<tr style="border-top:1px solid var(--b1);text-align:right"><td style="text-align:left;padding:4px">' + MN[+m.slice(5) - 1] + ' ' + m.slice(0, 4) + '</td>' + vids.map(function (v) { var r = M[v][m]; return '<td style="padding:4px;font-family:var(--fm)">' + (r ? '<b>' + r.lph.toFixed(1) + '</b> <span style="color:var(--t3)">L/hr · ' + n0(r.L) + ' L · ' + r.hrs.toFixed(0) + ' h</span>' : '—') + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
    overlay('tw-lph', 820, '<div class="modal-title">📈 M/E litres per running hour — by month</div><div class="modal-sub">A slow rise month after month can mean engine wear or a leak; a sudden jump is worth asking the Master about. Only days with M/E hours and M/E litres are counted.</div>'
      + '<div style="margin:6px 0">' + legend + '</div>' + svg + table
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-lph\').remove()">Close</button></div>');
  };

  /* ───────────── 2b. fuel cost (Master / Admin only) ───────────── */
  function fcost() { return (DB.masterConfig && DB.masterConfig.fuelCost) || {}; }
  window.twFuelCost = function (from, to) {
    if (!isBoss()) { uiAlert('Fuel cost is visible to Master and Admins only.'); return; }
    var t = todayS(); if (!from) { from = t.slice(0, 8) + '01'; to = t; }
    var R = C.costs(DB.hsd || {}, DB.bunkerReceipts || [], vs(), fcost(), from, to);
    var tot = R.per.reduce(function (a, p) { return { L: a.L + p.litres, c: a.c + (p.cost || 0), h: a.h + p.meHrs }; }, { L: 0, c: 0, h: 0 });
    var noRate = R.per.some(function (p) { return !p.rate; });
    var th = 'style="padding:5px 6px;text-align:right"', td = 'style="padding:5px 6px;text-align:right;font-family:var(--fm)"';
    var w = overlay('tw-fcost', 900, '<div class="modal-title">💰 Fuel cost <span style="font-size:11px;font-weight:600;color:var(--warn);background:var(--warn-dim,#fff7ed);padding:2px 8px;border-radius:10px;margin-left:6px">Master & Admin only</span></div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin:6px 0 10px"><div class="fg" style="margin:0"><label class="fl">From</label><input class="fi" type="date" id="fco-f" value="' + from + '"></div><div class="fg" style="margin:0"><label class="fl">To</label><input class="fi" type="date" id="fco-t" value="' + to + '"></div>'
      + '<button class="btn btn-primary btn-sm" onclick="twFuelCost(document.getElementById(\'fco-f\').value,document.getElementById(\'fco-t\').value)">Show</button>'
      + '<button class="btn btn-outline btn-sm" onclick="twFuelCostPreset(\'month\')">This month</button><button class="btn btn-outline btn-sm" onclick="twFuelCostPreset(\'last\')">Last month</button><button class="btn btn-outline btn-sm" onclick="twFuelCostPreset(\'q\')">Last 3 months</button>'
      + '<div class="fg" style="margin:0 0 0 auto"><label class="fl">Rate when no receipt (₹/L)</label><input class="fi" type="number" step="0.01" id="fco-rate" value="' + (fcost().rate || '') + '" style="width:120px" onchange="twFuelCostRate(this.value)"></div></div>'
      + (noRate ? '<div style="background:var(--warn-dim,#fff7ed);border-radius:8px;padding:8px 10px;font-size:12.5px;margin-bottom:8px">⚠ Some vessels have no price: add bunker receipts with a rate, or type a rate per litre above.</div>' : '')
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin-bottom:10px">'
      + [['Fuel used', n0(tot.L) + ' L'], ['Fuel cost', rs(tot.c)], ['M/E hours', tot.h.toFixed(1) + ' h'], ['Cost per M/E hour', tot.h ? rs(tot.c / tot.h) : '—']].map(function (k) { return '<div style="border:1px solid var(--b1);border-radius:10px;padding:9px 12px"><div style="font-size:11.5px;color:var(--t3)">' + k[0] + '</div><div style="font-size:19px;font-weight:800">' + k[1] + '</div></div>'; }).join('') + '</div>'
      + '<div class="tal-sec">By vessel</div><table style="width:100%;border-collapse:collapse;font-size:13px"><tr style="color:var(--t3)"><th style="text-align:left;padding:5px 6px">Vessel</th><th ' + th + '>Days</th><th ' + th + '>Litres</th><th ' + th + '>M/E h</th><th ' + th + '>₹ / L</th><th ' + th + '>Cost</th><th style="text-align:left;padding:5px 6px">Price from</th></tr>'
      + R.per.map(function (p) { return '<tr style="border-top:1px solid var(--b1)"><td style="padding:5px 6px;font-weight:700">' + E(p.vessel) + '</td><td ' + td + '>' + p.days + '</td><td ' + td + '>' + n0(p.litres) + '</td><td ' + td + '>' + p.meHrs.toFixed(1) + '</td><td ' + td + '>' + (p.rate ? p.rate.toFixed(2) : '—') + '</td><td ' + td + '><b>' + rs(p.cost) + '</b></td><td style="padding:5px 6px;font-size:11.5px;color:var(--t3)">' + E(p.rateFrom) + '</td></tr>'; }).join('') + '</table>'
      + '<div class="tal-sec" style="margin-top:12px">By purpose of work</div><table style="width:100%;border-collapse:collapse;font-size:13px"><tr style="color:var(--t3)"><th style="text-align:left;padding:5px 6px">Purpose</th><th ' + th + '>Entries</th><th ' + th + '>Litres</th><th ' + th + '>Cost</th></tr>'
      + R.byJob.map(function (j) { return '<tr style="border-top:1px solid var(--b1)"><td style="padding:5px 6px">' + E(j.job) + '</td><td ' + td + '>' + j.n + '</td><td ' + td + '>' + n0(j.litres) + '</td><td ' + td + '>' + rs(j.cost || null) + '</td></tr>'; }).join('') + '</table>'
      + '<div class="tal-sec" style="margin-top:12px">Every job (' + R.jobs.length + ')</div><div style="max-height:320px;overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:12.5px"><tr style="color:var(--t3);position:sticky;top:0;background:var(--s0,#fff)"><th style="text-align:left;padding:4px 6px">Date</th><th style="text-align:left;padding:4px 6px">Vessel</th><th style="text-align:left;padding:4px 6px">Purpose</th><th style="text-align:left;padding:4px 6px">Ship assisted</th><th ' + th + '>M/E h</th><th ' + th + '>Litres</th><th ' + th + '>Cost</th></tr>'
      + R.jobs.map(function (j) { return '<tr style="border-top:1px solid var(--b1)"><td style="padding:4px 6px;white-space:nowrap">' + fd(j.date) + '</td><td style="padding:4px 6px">' + E(j.vessel) + '</td><td style="padding:4px 6px">' + E(j.job || '—') + '</td><td style="padding:4px 6px">' + E(j.assisted || '—') + '</td><td ' + td + '>' + j.meHrs.toFixed(1) + '</td><td ' + td + '>' + n0(j.litres) + '</td><td ' + td + '>' + rs(j.cost) + '</td></tr>'; }).join('') + '</table></div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-fcost\').remove()">Close</button><button class="btn btn-primary" id="fco-xl">📥 Excel</button></div>');
    $i('fco-xl').onclick = function () {
      if (typeof XLSX === 'undefined') { uiAlert('Excel tool not loaded yet — try again in a moment.'); return; }
      var wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Fuel cost ' + from + ' to ' + to], [], ['Vessel', 'Days', 'Litres', 'M/E hours', 'Rs per litre', 'Cost (Rs)', 'Price from']].concat(R.per.map(function (p) { return [p.vessel, p.days, Math.round(p.litres), +p.meHrs.toFixed(1), p.rate ? +p.rate.toFixed(2) : '', p.cost != null ? Math.round(p.cost) : '', p.rateFrom]; }))), 'By vessel');
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Purpose', 'Entries', 'Litres', 'Cost (Rs)']].concat(R.byJob.map(function (j) { return [j.job, j.n, Math.round(j.litres), Math.round(j.cost || 0)]; }))), 'By purpose');
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Date', 'Vessel', 'Purpose', 'Ship assisted', 'Route', 'M/E hours', 'Litres', 'Rs per litre', 'Cost (Rs)']].concat(R.jobs.map(function (j) { return [j.date, j.vessel, j.job, j.assisted, j.route, +j.meHrs.toFixed(2), Math.round(j.litres), j.rate ? +j.rate.toFixed(2) : '', j.cost != null ? Math.round(j.cost) : '']; }))), 'Every job');
      XLSX.writeFile(wb, 'TugWatch_Fuel_Cost_' + from + '_to_' + to + '.xlsx');
    };
  };
  window.twFuelCostPreset = function (k) {
    var d = new Date(), y = d.getFullYear(), m = d.getMonth(), f, t;
    var ymd = function (dt) { return dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate()); };
    if (k === 'month') { f = ymd(new Date(y, m, 1)); t = todayS(); }
    else if (k === 'last') { f = ymd(new Date(y, m - 1, 1)); t = ymd(new Date(y, m, 0)); }
    else { f = ymd(new Date(y, m - 3, 1)); t = ymd(new Date(y, m, 0)); }
    twFuelCost(f, t);
  };
  window.twFuelCostRate = function (v) { if (!isBoss()) return; var c0 = cfg(); c0.fuelCost = Object.assign({}, c0.fuelCost || {}, { rate: +v || 0 }); saveCfg(); twFuelCost($i('fco-f').value, $i('fco-t').value); };

  /* header buttons on HSD / Fuel */
  TWUI.ensure('fuel-lph-btns', function () {
    var hdr = document.querySelector('#p-fuel .page-hdr > div:last-child'); if (!hdr) return;
    if (!$i('tw-lph-btn')) { var b = document.createElement('button'); b.id = 'tw-lph-btn'; b.className = 'btn btn-outline btn-sm'; b.textContent = '📈 Litres / hour'; b.onclick = function () { twFuelLph(); }; hdr.appendChild(b); }
    var c = $i('tw-fcost-btn');
    if (isBoss() && !c) { c = document.createElement('button'); c.id = 'tw-fcost-btn'; c.className = 'btn btn-outline btn-sm'; c.textContent = '💰 Fuel cost'; c.onclick = function () { twFuelCost(); }; hdr.appendChild(c); }
    if (!isBoss() && c) c.remove();
  });

  /* ───────────── 3. crew Excel upload ───────────── */
  var CX = [['Name *', 'name'], ['Rank', 'role'], ['Vessel *', 'vessel'], ['Crew No', 'crewno'], ['Mobile', 'mob'], ['Date of birth', 'dob', 'd'], ['Sign-on date', 'son', 'd'], ['Home station', 'station'],
    ['CDC No', 'cdc'], ['CDC expiry', 'cdcexp', 'd'], ['COC No', 'coc'], ['COC expiry', 'cexp', 'd'], ['INDOS No', 'indos'], ['Passport No', 'passno'], ['Passport expiry', 'pexp', 'd'], ['Medical valid until', 'mexp', 'd'],
    ['Salary per month', 'sal', 'n'], ['Bank name', 'b.bank'], ['Account No', 'b.acc'], ['IFSC', 'b.ifsc'], ['Account holder', 'b.holder']];
  window.twCrewTemplate = function () {
    if (typeof XLSX === 'undefined') { uiAlert('Excel tool not loaded yet — try again in a moment.'); return; }
    var rows = [CX.map(function (c) { return c[0]; }), ['EXAMPLE — RAMESH KUMAR', 'Chief Engineer', vs()[0] ? vs()[0].name : 'BURAQ 12', '07', '98765 43210', '15/03/1985', '01/12/2026', 'KUTCH', 'MUM123456', '10/05/2030', 'MEO-II/123', '31/08/2028', '12AB3456', 'Z1234567', '20/06/2031', '30/04/2027', 55000, 'SBI', '12345678901', 'SBIN0001234', 'RAMESH KUMAR']];
    var help = [['How to fill'], ['One person per line. Name and Vessel are needed; everything else can be left empty and added later.'], ['Vessel: write the name exactly as in TugWatch: ' + vs().map(function (v) { return v.name; }).join(', ')], ['Dates: DD/MM/YYYY (or pick a date in Excel).'], ['Delete the EXAMPLE line or leave it — it is skipped.'], ['If a person with the same name is already on that vessel, only the empty boxes of that person are filled in; nothing is overwritten.'], ['Aadhaar, passport and certificate scans: upload them later in 👁 Profile › Documents.']];
    var wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(rows); ws['!cols'] = CX.map(function (c) { return { wch: Math.max(12, c[0].length + 2) }; });
    XLSX.utils.book_append_sheet(wb, ws, 'Crew'); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(help), 'How to fill');
    XLSX.writeFile(wb, 'TugWatch_Crew_Template.xlsx');
  };
  function cDate(x) {
    if (x instanceof Date && !isNaN(x)) { var d = new Date(x.getTime() - x.getTimezoneOffset() * 60000); return d.toISOString().slice(0, 10); }
    if (typeof x === 'number' && x > 20000 && x < 80000) return new Date(Math.round((x - 25569) * 864e5)).toISOString().slice(0, 10);
    var m = String(x || '').trim().match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/); if (m) { var y = +m[3]; if (y < 100) y += 2000; return y + '-' + pad(+m[2]) + '-' + pad(+m[1]); }
    m = String(x || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[0] : '';
  }
  var key = function (s) { return String(s || '').toUpperCase().replace(/^(MR|MRS|MS|CAPT)\.?\s+/, '').replace(/[^A-Z0-9]/g, ''); };
  window.twCrewExcel = function () {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.xlsx,.xls,.csv'; inp.style.display = 'none'; document.body.appendChild(inp);
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; inp.remove(); if (!f) return;
      var r = new FileReader(); r.onload = function () {
        try {
          var wb = XLSX.read(new Uint8Array(r.result), { type: 'array', cellDates: true }), ws = wb.Sheets.Crew || wb.Sheets[wb.SheetNames[0]];
          var aoa = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' }), head = (aoa[0] || []).map(function (h) { return String(h).replace(/\s*\*$/, '').trim().toLowerCase(); });
          var idx = CX.map(function (c) { return head.indexOf(c[0].replace(/\s*\*$/, '').toLowerCase()); });
          if (idx[0] < 0 || idx[2] < 0) { uiAlert('This is not the TugWatch crew template (no "Name" and "Vessel" columns). Download the template and fill that.'); return; }
          var rows = [];
          aoa.slice(1).forEach(function (row, i) {
            if (!row || !row.some(function (c) { return c !== '' && c != null; })) return;
            if (/^EXAMPLE/i.test(String(row[idx[0]] || ''))) return;
            var o = { _line: i + 2, _warn: [] }, bank = {};
            CX.forEach(function (c, j) {
              if (idx[j] < 0) return; var v = row[idx[j]]; if (v === '' || v == null) return;
              v = c[2] === 'd' ? cDate(v) : c[2] === 'n' ? (+String(v).replace(/[^\d.]/g, '') || '') : String(v).trim();
              if (c[2] === 'd' && !v) { o._warn.push(c[0] + ' not understood'); return; }
              if (c[1].indexOf('b.') === 0) bank[c[1].slice(2)] = v; else o[c[1]] = v;
            });
            if (Object.keys(bank).length) o.bank = bank;
            var vv = vs().filter(function (x) { return key(x.name) === key(o.vessel); })[0];
            if (!o.name) o._warn.push('no name'); if (!vv) o._warn.push('vessel "' + (o.vessel || '') + '" not found'); else o.vessel = vv.id;
            o.name = String(o.name || '').toUpperCase();
            var ex = (DB.crew || []).filter(function (c) { return c && key(c.name) === key(o.name) && (!vv || c.vessel === vv.id); })[0];
            o._existing = ex ? ex.id : ''; rows.push(o);
          });
          preview(rows, f.name);
        } catch (e) { uiAlert('Could not read this file: ' + e.message); }
      };
      r.readAsArrayBuffer(f);
    };
    inp.click();
  };
  function preview(rows, fname) {
    var ok = rows.filter(function (r) { return r.name && r.vessel && !/not found|no name/.test(r._warn.join()); });
    var w = overlay('tw-crxl', 860, '<div class="modal-title">📊 Crew from Excel — check before saving</div><div class="modal-sub">' + E(fname) + ' · ' + rows.length + ' line(s): ' + ok.filter(function (r) { return !r._existing; }).length + ' new, ' + ok.filter(function (r) { return r._existing; }).length + ' already in TugWatch (only their empty boxes are filled), ' + (rows.length - ok.length) + ' with problems (not saved)</div>'
      + '<div style="max-height:55vh;overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:12.5px"><tr style="color:var(--t3);text-align:left"><th style="padding:4px">Line</th><th style="padding:4px">Name</th><th style="padding:4px">Rank</th><th style="padding:4px">Vessel</th><th style="padding:4px">Sign-on</th><th style="padding:4px">Expiries</th><th style="padding:4px">Check</th></tr>'
      + rows.map(function (r) {
        var bad = ok.indexOf(r) < 0;
        return '<tr style="border-top:1px solid var(--b1);' + (bad ? 'background:var(--err-dim,#fef2f2)' : '') + '"><td style="padding:4px">' + r._line + '</td><td style="padding:4px;font-weight:700">' + E(r.name) + '</td><td style="padding:4px">' + E(r.role || '') + '</td><td style="padding:4px">' + E(vn(r.vessel) || '') + '</td><td style="padding:4px">' + (r.son ? fd(r.son) : '—') + '</td>'
          + '<td style="padding:4px;font-size:11.5px">' + [['COC', r.cexp], ['CDC', r.cdcexp], ['Pass', r.pexp], ['Med', r.mexp]].filter(function (x) { return x[1]; }).map(function (x) { return x[0] + ' ' + fd(x[1]); }).join(' · ') + '</td>'
          + '<td style="padding:4px;font-size:11.5px">' + (bad ? '❌ ' : r._existing ? '🔁 already in TugWatch ' : '✅ new ') + E(r._warn.join('; ')) + '</td></tr>';
      }).join('') + '</table></div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-crxl\').remove()">Cancel</button><button class="btn btn-primary" id="crxl-ok"' + (ok.length ? '' : ' disabled') + '>Save ' + ok.length + '</button></div>');
    $i('crxl-ok').onclick = function () {
      DB.crew = DB.crew || []; var added = 0, filled = 0, who = window.CU ? CU.name : '', ts = new Date().toLocaleString('en-IN');
      ok.forEach(function (r) {
        var rec = {}; Object.keys(r).forEach(function (k) { if (k[0] !== '_') rec[k] = r[k]; });
        if (r._existing) {
          var c = DB.crew.filter(function (x) { return x && x.id === r._existing; })[0]; if (!c) return; var ch = 0;
          Object.keys(rec).forEach(function (k) {
            if (k === 'bank') { c.bank = c.bank || {}; Object.keys(rec.bank).forEach(function (b) { if (!c.bank[b]) { c.bank[b] = rec.bank[b]; ch++; } }); }
            else if (c[k] === undefined || c[k] === '' || c[k] === null) { c[k] = rec[k]; ch++; }
          });
          if (ch) { c._edited_by = who; c._edited_ts = ts; filled++; }
        } else {
          rec.id = typeof uid === 'function' ? uid() : '_' + Math.random().toString(36).slice(2, 9); rec._by = who; rec._role = window.CU ? CU.role : ''; rec._ts = ts; rec._src = 'excel';
          DB.crew.push(rec); added++;
        }
      });
      try { saveDB(); } catch (e) {} try { if (typeof syncCollectionToCloud === 'function') syncCollectionToCloud('crew'); } catch (e) {}
      try { audit('Crew from Excel: ' + added + ' added, ' + filled + ' updated', 'var(--ok)'); } catch (e) {}
      w.remove(); toast(added + ' added, ' + filled + ' updated ✓', 'var(--ok)'); try { renderCrew(); } catch (e) {}
    };
  }
  TWUI.ensure('crew-excel-btn', function () {
    var hdr = document.querySelector('#p-crew .page-hdr > div:last-child'); if (!hdr || $i('tw-crxl-btn')) return;
    var r = isBoss() ? { a: 1 } : (typeof twAccRights === 'function' && twAccRights('crew')) || (window.CU && (CU.permissions || []).indexOf('crew') >= 0 ? { a: 1 } : {});
    if (!r.a) return;
    var b = document.createElement('button'); b.id = 'tw-crxl-btn'; b.className = 'btn btn-outline btn-sm'; b.textContent = '📊 Excel upload';
    b.onclick = function () {
      overlay('tw-crxl0', 460, '<div class="modal-title">📊 Add the whole crew from Excel</div><div style="font-size:13px;line-height:1.6;color:var(--t2)">1. Download the template.<br>2. One person per line (Name and Vessel are needed).<br>3. Upload it — you will see a check before anything is saved.</div>'
        + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-crxl0\').remove()">Close</button><button class="btn btn-outline" onclick="twCrewTemplate()">⬇ Template</button><button class="btn btn-primary" onclick="document.getElementById(\'tw-crxl0\').remove();twCrewExcel()">⬆ Upload filled file</button></div>');
    };
    hdr.insertBefore(b, hdr.firstChild);
  });

  /* ───────────── 4. log-only logins for vessel Masters ───────────── */
  function accMap() { return typeof twAccMap === 'function' ? twAccMap() : ((cfg().access = cfg().access || {})); }
  function myLogVessel() { if (!window.CU || CU.role === 'master' || CU.role === 'admin') return null; var a = typeof twAccOf === 'function' ? twAccOf() : null; return a && a.logOnly && a.vessel ? a.vessel : null; }
  window.twLogOnlySetup = function () {
    if (!window.CU || CU.role !== 'master' && CU.role !== 'admin') return;
    var users = []; ['accounts', 'users'].forEach(function (col) { var a = DB[col]; a = Array.isArray(a) ? a : a ? Object.keys(a).map(function (k) { return a[k]; }) : []; a.forEach(function (u) { if (u && u.role !== 'master' && u.role !== 'admin' && (u.username || u.user)) users.push(u); }); });
    var map = accMap();
    var rows = users.map(function (u) { var n = String(u.username || u.user).toUpperCase(), a = map[n] || {}; return '<tr style="border-top:1px solid var(--b1)"><td style="padding:6px"><b>' + E(u.name || n) + '</b><div style="font-size:11px;color:var(--t3)">' + E(n) + '</div></td><td style="padding:6px"><select class="fi" data-lu="' + E(n) + '"><option value="">— normal login —</option>' + vs().map(function (v) { return '<option value="' + E(v.id) + '"' + (a.logOnly && a.vessel === v.id ? ' selected' : '') + '>Daily log only: ' + E(v.name) + '</option>'; }).join('') + '</select></td></tr>'; }).join('');
    var w = overlay('tw-logonly', 600, '<div class="modal-title">📱 Daily-log logins for vessel Masters</div>'
      + '<div style="font-size:13px;line-height:1.6;color:var(--t2)">1. Make a login for each Master in <b>Users</b> as usual (for example BURAQ12MASTER).<br>2. Choose here which vessel it is for.<br>That login then opens straight into the 📋 daily engine & fuel log of that vessel on the phone — nothing else. Changing it back to “normal login” removes this.</div>'
      + (users.length ? '<table style="width:100%;border-collapse:collapse;font-size:13px;margin-top:10px">' + rows + '</table>' : '<div style="padding:14px;color:var(--t3)">No staff logins yet — add them in Users first.</div>')
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-logonly\').remove()">Cancel</button><button class="btn btn-primary" id="lo-ok">Save</button></div>');
    $i('lo-ok').onclick = function () {
      var ch = []; map = accMap();
      w.querySelectorAll('[data-lu]').forEach(function (s) {
        var n = s.getAttribute('data-lu'), a = map[n];
        if (s.value) { map[n] = { pages: { fuel: { v: 1, a: 1, e: 1 }, hsd: { v: 1, a: 1, e: 1 } }, sens: { bank: false, salary: false, insValue: false, export: false }, logOnly: true, vessel: s.value, updatedAt: new Date().toISOString(), updatedBy: CU.name }; ch.push(n + ' → ' + vn(s.value)); }
        else if (a && a.logOnly) { delete map[n]; ch.push(n + ' → normal'); }
      });
      saveCfg(); try { audit('Daily-log logins: ' + ch.join(', '), 'var(--accent)'); } catch (e) {}
      w.remove(); toast(ch.length ? 'Saved ✓' : 'Nothing changed', 'var(--ok)');
    };
  };
  var loT = setInterval(function () {
    if (!window.CU || !window.DB || !DB.masterConfig) return;
    var vid = myLogVessel(); if (!vid) { if (window.CU) clearInterval(loT); return; }
    clearInterval(loT);
    document.body.classList.add('tw-logonly');
    var st = document.createElement('style'); st.textContent = 'body.tw-logonly #te-vessel{pointer-events:none;background:var(--s1,#f1f5f9)}body.tw-logonly #tw-eng .modal{max-width:100%!important;margin:0;border-radius:0;min-height:100vh}';
    document.head.appendChild(st);
    var open = function () { if ($i('tw-eng')) return; try { go('fuel'); } catch (e) {} if (typeof twEngForm === 'function') twEngForm({ vid: vid, date: (function () { var d = new Date(Date.now() - 864e5); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); })() }); var s = $i('te-vessel'); if (s) s.value = vid; };
    setTimeout(open, 800);
    setInterval(function () { if (!$i('tw-eng') && !document.querySelector('.overlay.on')) { var bar = $i('tw-lo-bar'); if (!bar) { bar = document.createElement('div'); bar.id = 'tw-lo-bar'; bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:9000;padding:12px;background:var(--accent);text-align:center'; bar.innerHTML = '<button class="btn" style="background:#fff;color:var(--accent);font-weight:800;font-size:16px;padding:12px 22px" onclick="this.parentNode.remove()">📋 Enter today\'s fuel log — ' + E(vn(vid)) + '</button>'; bar.firstChild.addEventListener('click', open); document.body.appendChild(bar); } } }, 1500);
  }, 2000);
  /* button for Master in the Users page header */
  TWUI.ensure('log-logins-btn', function () {
    if (!window.CU || CU.role !== 'master' && CU.role !== 'admin' || $i('tw-lo-btn')) return;
    var hdr = document.querySelector('#p-users .page-hdr > div:last-child') || document.querySelector('#p-accounts .page-hdr > div:last-child') || document.querySelector('#p-fuel .page-hdr > div:last-child');
    if (!hdr) return; var b = document.createElement('button'); b.id = 'tw-lo-btn'; b.className = 'btn btn-outline btn-sm'; b.textContent = '📱 Masters\' log logins'; b.onclick = twLogOnlySetup; hdr.appendChild(b);
  });

  /* ───────────── 5. hold incoming updates while someone is typing ───────────── */
  var lastKey = 0, held = {}, heldT = null;
  document.addEventListener('keydown', function () { lastKey = Date.now(); }, true);
  document.addEventListener('input', function () { lastKey = Date.now(); }, true);
  function typing() { var a = document.activeElement; return Date.now() - lastKey < 1500 && a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a && a.isContentEditable && Date.now() - lastKey < 1500; }
  function flush() {
    heldT = null; if (typing()) { heldT = setTimeout(flush, 600); return; }
    var cols = held; held = {};
    Object.keys(cols).forEach(function (col) { var before = TWSync.hashOf(DB[col]); __twApply(col, cols[col]); if (TWSync.hashOf(DB[col]) !== before && typeof twLiveChanged === 'function') twLiveChanged(col); });
  }
  var __twApply = null;
  var hookT = setInterval(function () {
    if (typeof TWSync === 'undefined' || !TWSync.applyIncoming || TWSync.__held) return; clearInterval(hookT);
    __twApply = TWSync.applyIncoming; TWSync.__held = true;
    TWSync.applyIncoming = function (col, val) {
      if (typing() && window.CU) { held[col] = val; if (!heldT) heldT = setTimeout(flush, 600); return; }
      if (held[col] !== undefined) delete held[col];
      return __twApply.apply(this, arguments);
    };
  }, 300);

  /* ───────────── 6. nightly backups (Master / Admin) ───────────── */
  var bkT = setInterval(function () {
    if (!window.CU || typeof FB_DB === 'undefined' || !FB_DB) return; clearInterval(bkT); if (!isBoss()) return;
    try { FB_DB.ref('tugwatch_backups_meta/auto').on('value', function (s) { window.__twAutoBk = s.val() || null; }); } catch (e) {}
  }, 3000);
  window.twNightlyBackups = function () {
    if (!isBoss()) return; var b = window.__twAutoBk, L = b && b.list ? Object.keys(b.list).sort().reverse() : [];
    overlay('tw-nbk', 560, '<div class="modal-title">☁️ Nightly backups</div><div class="modal-sub">Made automatically every night at 02:30 (India time). The last 30 nights are kept. Each file is the complete TugWatch data, compressed.</div>'
      + (L.length ? '<table style="width:100%;border-collapse:collapse;font-size:13px">' + L.map(function (d) { var x = b.list[d]; return '<tr style="border-top:1px solid var(--b1)"><td style="padding:6px">' + fd(d) + '</td><td style="padding:6px;color:var(--t3)">' + (x.bytes / 1048576).toFixed(2) + ' MB · ' + (x.sections || '') + ' sections</td><td style="padding:6px;text-align:right"><a class="btn btn-outline btn-sm" href="' + E(x.url) + '" download="TugWatch_backup_' + d + '.json.gz" target="_blank" rel="noopener">⬇ Download</a></td></tr>'; }).join('') + '</table>'
        : '<div style="padding:14px;color:var(--t3)">No nightly backup yet. The first one is made the night after the cloud jobs are updated (UPDATE_DAILY_EMAIL).</div>')
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-nbk\').remove()">Close</button></div>');
  };
  TWUI.ensure('nightly-backups-btn', function () {
    if (!isBoss() || $i('tw-nbk-btn')) return;
    var hdr = document.querySelector('#p-backup .page-hdr > div:last-child') || document.querySelector('#p-master .page-hdr > div:last-child') || document.querySelector('#p-dashboard .page-hdr > div:last-child');
    if (!hdr) return; var b = document.createElement('button'); b.id = 'tw-nbk-btn'; b.className = 'btn btn-outline btn-sm'; b.textContent = '☁️ Nightly backups'; b.onclick = twNightlyBackups; hdr.appendChild(b);
  });
})();
