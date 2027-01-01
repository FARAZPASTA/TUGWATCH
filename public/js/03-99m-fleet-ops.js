/* ═══════════════════════════════════════════════════════════════════════
   9.90 — Fleet operations
   10 · 🔴 Off hire: one switch per tug (breakdown, dry dock, repairs,
        survey, waiting orders, weather …) with start / end time. Shows on
        the vessel, the dashboard and its own page with hours per month;
        a breakdown can be put straight into the breakdown log, and the
        hours go back into it when the tug is on hire again.
        twOffHireHours(vid, from, to, [reasons]) gives the hours for the
        charter month close.
   23 · 🗓 Planned maintenance by running hours: jobs per engine every N
        hours and / or N days, counted from the hour meters in the fuel log
        (or the logged running hours). Due soon / overdue alerts, "Done"
        with the meter reading, "Make work order".
   24 · 🔧 Engine history: every breakdown, PMS job, oil change and off-hire
        per engine on one timeline, with downtime, cost and repeat failures.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function J(s) { return String(s == null ? '' : s).replace(/[^A-Za-z0-9_\-|.:]/g, ''); }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function addD(d, n) { return new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
  function fd(d) { try { return d ? fmtDate(String(d).slice(0, 10)) : '—'; } catch (e) { return d || '—'; } }
  function fdt(s) { if (!s) return '—'; return fd(s.slice(0, 10)) + (s.length > 10 ? ' ' + s.slice(11, 16) : ''); }
  function vn(id) { try { return vname(id); } catch (e) { return id; } }
  function vs() { return (DB.vessels || []).filter(Boolean); }
  function num(v) { var n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isNaN(n) ? 0 : n; }
  function hrs(v) { try { return twHrs(v); } catch (e) { var m = String(v || '').match(/^(\d+):(\d+)$/); return m ? +m[1] + +m[2] / 60 : +v || 0; } }
  function arr(k) { if (!Array.isArray(DB[k])) DB[k] = (DB[k] && typeof DB[k] === 'object' ? Object.keys(DB[k]).map(function (q) { return DB[k][q]; }).filter(Boolean) : []); /* 9.99.76: convert, never wipe */ if (DB[k].some(function (x) { return !x; })) DB[k] = DB[k].filter(Boolean); return DB[k]; }
  function nid() { return typeof uid === 'function' ? uid() : 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function me() { return (window.CU && CU.name) || ''; }
  function save(cols, what) { try { saveDB(); } catch (e) {} try { TWSync.syncNow(cols || []); } catch (e) {} if (what) try { audit(what, 'var(--accent)'); } catch (e) {} }
  function boss() { return !!(window.CU && /master|admin/i.test(CU.role || '')); }
  function nowLocal() { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); }
  function ms(s) { return s ? Date.parse(s.length === 10 ? s + 'T00:00' : s) : NaN; }
  function hm(h) { if (h == null) return '—'; var H = Math.floor(h), M = Math.round((h - H) * 60); if (M === 60) { H++; M = 0; } return H + ':' + (M < 10 ? '0' : '') + M + ' h'; }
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

  /* ═════════════ 10 · OFF HIRE ═════════════ */
  var OH = 'off-hire', REASONS = ['Breakdown', 'Repairs / maintenance', 'Dry dock', 'Survey / inspection', 'Waiting for orders', 'Weather', 'Crew shortage', 'Documents / permission', 'Other'];
  function ohList() { return arr('offHire'); }
  function ohOpen(vid) { return ohList().filter(function (r) { return r.vessel === vid && !r.to; })[0] || null; }
  function ohHoursOf(r, from, to) { var a = ms(r.from), b = r.to ? ms(r.to) : Date.now(); var A = from ? Math.max(a, ms(from)) : a, B = to ? Math.min(b, ms(to.length === 10 ? to + 'T23:59' : to)) : b; return B > A ? (B - A) / 36e5 : 0; }
  window.twOffHireHours = function (vid, from, to, reasons) { return ohList().filter(function (r) { return r.vessel === vid && (!reasons || reasons.indexOf(r.reason) >= 0); }).reduce(function (s, r) { return s + ohHoursOf(r, from, to); }, 0); };
  window.twOffHireNow = function (vid) { return ohOpen(vid); };
  window.twOffHire = function (vid) {
    var open = ohOpen(vid), v = vs().filter(function (x) { return x.id === vid; })[0]; if (!v) return;
    var old = $i('tw-oh'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-oh'; m.className = 'overlay on'; m.style.zIndex = 10070;
    if (!open) {
      m.innerHTML = '<div class="modal" style="max-width:520px"><div class="modal-title">🔴 ' + E(v.name) + ' — off hire</div><div class="modal-sub">From now (or the time below) the tug counts as off hire until you put it back on hire.</div>'
        + '<div class="tw-oh-g"><div class="fg"><label class="fl">Reason *</label><select class="fi" id="oh-r">' + REASONS.map(function (r) { return '<option>' + r + '</option>'; }).join('') + '</select></div>'
        + '<div class="fg"><label class="fl">Off hire from *</label><input class="fi" type="datetime-local" id="oh-f" value="' + nowLocal() + '"></div></div>'
        + '<div class="fg"><label class="fl">What happened / remarks</label><input class="fi" id="oh-w" data-nocaps placeholder="e.g. port M/E overheating, waiting for spares"></div>'
        + '<label class="tw-oh-c" id="oh-bdw"><input type="checkbox" id="oh-bd" checked> Also record it in the breakdown log (Engines & Spares)</label>'
        + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-oh\').remove()">Cancel</button><button class="btn btn-danger" id="oh-ok" style="background:#dc2626;color:#fff">🔴 Put off hire</button></div></div>';
      document.body.appendChild(m);
      var sync = function () { $i('oh-bdw').style.display = $i('oh-r').value === 'Breakdown' ? '' : 'none'; }; $i('oh-r').onchange = sync; sync();
      $i('oh-ok').onclick = function () {
        var r = { id: nid(), vessel: vid, reason: $i('oh-r').value, from: $i('oh-f').value, what: $i('oh-w').value.trim(), by: me(), at: new Date().toISOString() };
        if (!r.from) { uiAlert('Enter the time it went off hire.'); return; }
        if (r.reason === 'Breakdown' && $i('oh-bd').checked) { var b = { id: nid(), date: r.from.slice(0, 10), vessel: vid, machine: '', what: r.what || 'Breakdown (off hire)', status: 'Open', parts: [], files: [], by: me(), offHireId: r.id }; arr('engBreakdowns').push(typeof meta === 'function' ? meta(b) : b); r.bdId = b.id; }
        ohList().push(r); save(['offHire', 'engBreakdowns'], '🔴 ' + v.name + ' OFF HIRE from ' + r.from.replace('T', ' ') + ' — ' + r.reason + (r.what ? ' (' + r.what + ')' : ''));
        try { pushNotification('🔴 ' + v.name + ' is OFF HIRE — ' + r.reason + (r.what ? ': ' + r.what : ''), 'warn', 'all'); } catch (e) {}
        m.remove(); toast('🔴 ' + v.name + ' is off hire', 'var(--err)'); refresh();
      };
    } else {
      m.innerHTML = '<div class="modal" style="max-width:520px"><div class="modal-title">🟢 ' + E(v.name) + ' — back on hire</div><div class="modal-sub">Off hire since ' + fdt(open.from) + ' · ' + E(open.reason) + (open.what ? ' — ' + E(open.what) : '') + '</div>'
        + '<div class="fg"><label class="fl">On hire again from *</label><input class="fi" type="datetime-local" id="oh-t" value="' + nowLocal() + '"></div>'
        + '<div class="fg"><label class="fl">What was done / remarks</label><input class="fi" id="oh-d" data-nocaps value="' + E(open.done || '') + '"></div>'
        + '<div id="oh-h" style="font-size:13px;margin:6px 0"></div>'
        + (open.bdId ? '<label class="tw-oh-c"><input type="checkbox" id="oh-fx" checked> Mark the breakdown as fixed and put these hours in the breakdown log</label>' : '')
        + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-oh\').remove()">Cancel</button><button class="btn btn-outline" onclick="twOffHireEdit(\'' + open.id + '\')">✏️ Edit</button><button class="btn btn-primary" id="oh-ok" style="background:#16a34a;border-color:#16a34a">🟢 Back on hire</button></div></div>';
      document.body.appendChild(m);
      var sh = function () { var h = (ms($i('oh-t').value) - ms(open.from)) / 36e5; $i('oh-h').innerHTML = h > 0 ? 'Off hire for <b>' + hm(h) + '</b> (' + (Math.round(h / 24 * 10) / 10) + ' days)' : '<span style="color:var(--err)">The time is before it went off hire.</span>'; }; $i('oh-t').oninput = sh; sh();
      $i('oh-ok').onclick = function () {
        var t = $i('oh-t').value; if (!t || ms(t) <= ms(open.from)) { uiAlert('Enter a time after ' + fdt(open.from) + '.'); return; }
        open.to = t; open.done = $i('oh-d').value.trim(); open.closedBy = me();
        var h = ohHoursOf(open);
        if (open.bdId && $i('oh-fx') && $i('oh-fx').checked) { var b = arr('engBreakdowns').filter(function (x) { return x.id === open.bdId; })[0]; if (b) { b.downHrs = Math.round(h * 10) / 10; b.status = 'Fixed'; b.fixedOn = t.slice(0, 10); if (open.done) b.rem = (b.rem ? b.rem + '; ' : '') + open.done; } }
        save(['offHire', 'engBreakdowns'], '🟢 ' + v.name + ' back ON HIRE ' + t.replace('T', ' ') + ' — off hire ' + hm(h) + ' (' + open.reason + ')');
        try { pushNotification('🟢 ' + v.name + ' is back on hire (off hire ' + hm(h) + ')', 'info', 'all'); } catch (e) {}
        m.remove(); toast('🟢 ' + v.name + ' back on hire', 'var(--ok)'); refresh();
      };
    }
  };
  window.twOffHireEdit = function (id) {
    var r = ohList().filter(function (x) { return x.id === id; })[0]; if (!r) return;
    var old = $i('tw-oh'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-oh'; m.className = 'overlay on'; m.style.zIndex = 10070;
    m.innerHTML = '<div class="modal" style="max-width:520px"><div class="modal-title">✏️ Off hire — ' + E(vn(r.vessel)) + '</div><div class="tw-oh-g">'
      + '<div class="fg"><label class="fl">Reason</label><select class="fi" id="ohe-r">' + REASONS.map(function (x) { return '<option' + (x === r.reason ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></div><div></div>'
      + '<div class="fg"><label class="fl">From</label><input class="fi" type="datetime-local" id="ohe-f" value="' + E(r.from) + '"></div><div class="fg"><label class="fl">To <small>(blank = still off hire)</small></label><input class="fi" type="datetime-local" id="ohe-t" value="' + E(r.to || '') + '"></div></div>'
      + '<div class="fg"><label class="fl">What happened</label><input class="fi" id="ohe-w" data-nocaps value="' + E(r.what || '') + '"></div><div class="fg"><label class="fl">What was done</label><input class="fi" id="ohe-d" data-nocaps value="' + E(r.done || '') + '"></div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" style="color:var(--err)" id="ohe-x">🗑 Delete</button><span style="flex:1"></span><button class="btn btn-ghost" onclick="document.getElementById(\'tw-oh\').remove()">Cancel</button><button class="btn btn-primary" id="ohe-ok">Save</button></div></div>';
    document.body.appendChild(m);
    $i('ohe-ok').onclick = function () { var f = $i('ohe-f').value, t = $i('ohe-t').value; if (!f || (t && ms(t) <= ms(f))) { uiAlert('Check the times.'); return; } Object.assign(r, { reason: $i('ohe-r').value, from: f, to: t, what: $i('ohe-w').value.trim(), done: $i('ohe-d').value.trim(), editedBy: me() }); save(['offHire'], 'Off hire edited: ' + vn(r.vessel) + ' ' + f.replace('T', ' ') + ' → ' + (t ? t.replace('T', ' ') : 'still off hire')); m.remove(); refresh(); };
    $i('ohe-x').onclick = function () { if (!confirm('Delete this off-hire record?')) return; var L = ohList(), i = L.indexOf(r); if (i >= 0) { L.splice(i, 1); save(['offHire'], 'Off hire record deleted: ' + vn(r.vessel) + ' ' + r.from); } m.remove(); refresh(); };
  };
  var OST = { y: new Date().getFullYear(), v: '' };
  window.twRenderOffHire = function () {
    var host = $i('p-' + OH); if (!host) return;
    var y = OST.y, rows = ohList().filter(function (r) { return (!OST.v || r.vessel === OST.v) && String(r.from).slice(0, 4) <= String(y) && (!r.to || String(r.to).slice(0, 4) >= String(y)); }).sort(function (a, b) { return a.from < b.from ? 1 : -1; });
    var mons = []; for (var i = 0; i < 12; i++) mons.push(y + '-' + ('0' + (i + 1)).slice(-2));
    var h = '<div class="page-hdr"><div><div class="page-hdr-title">🔴 Off Hire</div><div style="font-size:11.5px;color:var(--t3)">When each tug was not available, why, and for how long. Breakdown hours feed the charter month close.</div></div><div style="display:flex;gap:6px;flex-wrap:wrap">'
      + '<select class="fi" style="width:auto" onchange="window.__ohY=1;twOffHireSet(\'y\',+this.value)">' + [y - 2, y - 1, y, y + 1].map(function (x) { return '<option' + (x === y ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>'
      + '<select class="fi" style="width:auto" onchange="twOffHireSet(\'v\',this.value)"><option value="">All tugs</option>' + vs().map(function (v) { return '<option value="' + E(v.id) + '"' + (v.id === OST.v ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select><button class="btn btn-outline btn-sm" onclick="twOffHireExcel()">📊 Excel</button></div></div>';
    h += '<div class="tw-oh-now">' + vs().map(function (v) { var o = ohOpen(v.id); return '<div class="' + (o ? 'off' : 'on') + '"><b>' + E(v.name) + '</b><span>' + (o ? '🔴 OFF HIRE · ' + E(o.reason) + '<br><small>since ' + fdt(o.from) + ' (' + hm(ohHoursOf(o)) + ')</small>' : '🟢 On hire') + '</span><button class="btn btn-sm ' + (o ? 'btn-primary' : 'btn-outline') + '" onclick="twOffHire(\'' + J(v.id) + '\')">' + (o ? '🟢 Back on hire' : '🔴 Off hire') + '</button></div>'; }).join('') + '</div>';
    h += '<div class="data-card" style="padding:0;overflow:auto;margin:10px 0"><table class="tw-brc-t"><thead><tr><th>Tug</th>' + mons.map(function (m) { return '<th>' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+m.slice(5) - 1] + '</th>'; }).join('') + '<th>Year</th></tr></thead><tbody>'
      + vs().filter(function (v) { return !OST.v || v.id === OST.v; }).map(function (v) { var tot = 0; return '<tr><td><b>' + E(v.name) + '</b></td>' + mons.map(function (m) { var last = new Date(+m.slice(0, 4), +m.slice(5), 0).getDate(); var hh = twOffHireHours(v.id, m + '-01', m + '-' + last); tot += hh; return '<td' + (hh ? ' style="color:var(--err);font-weight:700"' : '') + '>' + (hh ? (Math.round(hh / 24 * 10) / 10) + ' d' : '') + '</td>'; }).join('') + '<td><b>' + (tot ? (Math.round(tot / 24 * 10) / 10) + ' d' : '—') + '</b></td></tr>'; }).join('') + '</tbody></table></div>';
    h += rows.length ? '<div class="data-card" style="padding:0;overflow:auto"><table class="tw-brc-t"><thead><tr><th>Tug</th><th>Reason</th><th>From</th><th>To</th><th>Hours</th><th>What happened</th><th>What was done</th><th>By</th><th></th></tr></thead><tbody>' + rows.map(function (r) { return '<tr><td><b>' + E(vn(r.vessel)) + '</b></td><td>' + E(r.reason) + '</td><td>' + fdt(r.from) + '</td><td>' + (r.to ? fdt(r.to) : '<b style="color:var(--err)">still off hire</b>') + '</td><td><b>' + hm(ohHoursOf(r)) + '</b></td><td>' + E(r.what || '') + '</td><td>' + E(r.done || '') + '</td><td><small>' + E(r.by || '') + '</small></td><td><button class="btn btn-ghost btn-sm" onclick="twOffHireEdit(\'' + J(r.id) + '\')">✏️</button></td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="empty">No off hire in ' + y + '.</div>';
    host.innerHTML = h;
  };
  window.twOffHireSet = function (k, v) { OST[k] = v; twRenderOffHire(); };
  window.twOffHireExcel = function () {
    var rows = [['Tug', 'Reason', 'From', 'To', 'Hours', 'Days', 'What happened', 'What was done', 'Recorded by']];
    ohList().slice().sort(function (a, b) { return a.from < b.from ? -1 : 1; }).forEach(function (r) { var h = ohHoursOf(r); rows.push([vn(r.vessel), r.reason, r.from.replace('T', ' '), r.to ? r.to.replace('T', ' ') : 'still off hire', Math.round(h * 10) / 10, Math.round(h / 24 * 100) / 100, r.what || '', r.done || '', r.by || '']); });
    var y = OST.y, sum = [['Tug', 'Month', 'Breakdown h', 'Other off hire h', 'Total h']];
    vs().forEach(function (v) { for (var i = 1; i <= 12; i++) { var m = y + '-' + ('0' + i).slice(-2), last = new Date(y, i, 0).getDate(), b = twOffHireHours(v.id, m + '-01', m + '-' + last, ['Breakdown']), t = twOffHireHours(v.id, m + '-01', m + '-' + last); if (t) sum.push([v.name, m, Math.round(b * 10) / 10, Math.round((t - b) * 10) / 10, Math.round(t * 10) / 10]); } });
    if (typeof twExcelDownload === 'function') twExcelDownload([{ name: 'Off hire', rows: rows }, { name: 'By month ' + y, rows: sum }], 'TugWatch_Off_Hire_' + y);
  };
  /* chips on the vessel list + dashboard strip */
  function chipOne(card, v) {
    (function () {
      var hdr = card.querySelector('.vacc-hdr-r'); if (!hdr) return;
      var o = ohOpen(v.id), sig = o ? 'off' + o.id : 'on', c = hdr.querySelector('.tw-oh-chip');
      if (c && c.getAttribute('data-s') === sig) return; if (c) c.remove();
      hdr.insertAdjacentHTML('afterbegin', '<button class="tw-oh-chip ' + (o ? 'off' : 'on') + '" data-s="' + sig + '" onclick="event.stopPropagation();twOffHire(\'' + J(v.id) + '\')" title="' + (o ? 'Off hire since ' + fdt(o.from) + ' — tap to put back on hire' : 'On hire — tap to put off hire') + '">' + (o ? '🔴 OFF HIRE' : '🟢 On hire') + '</button>');
    })();
  }
  if (window.TWCard) TWCard.use('offhire', chipOne);
  function chips() {
    if (!window.TWCard) vs().forEach(function (v) { var c = document.querySelector('#vc-' + CSS.escape(v.id)); if (c) chipOne(c, v); });
    var dash = $i('p-dashboard'); if (!dash || !dash.classList.contains('on')) return;
    var offs = vs().map(function (v) { return [v, ohOpen(v.id)]; }).filter(function (x) { return x[1]; }), bar = $i('tw-oh-dash'), sig2 = offs.map(function (x) { return x[1].id; }).join(',');
    if (!offs.length) { if (bar) bar.remove(); return; }
    if (bar && bar.getAttribute('data-s') === sig2) return;
    if (!bar) { bar = document.createElement('div'); bar.id = 'tw-oh-dash'; var f = dash.firstElementChild; dash.insertBefore(bar, f ? f.nextSibling : null); }
    bar.setAttribute('data-s', sig2);
    bar.innerHTML = offs.map(function (x) { return '<span onclick="twOffHire(\'' + J(x[0].id) + '\')">🔴 <b>' + E(x[0].name) + '</b> off hire · ' + E(x[1].reason) + ' · since ' + fdt(x[1].from) + '</span>'; }).join('') + '<a href="#" onclick="event.preventDefault();go(\'' + OH + '\')">Off Hire page →</a>';
  }
  function refresh() { try { chips(); } catch (e) {} var p = $i('p-' + OH); if (p && p.classList.contains('on')) twRenderOffHire(); try { if (typeof renderAlertsCentre === 'function' && $i('p-due') && $i('p-due').classList.contains('on')) renderAlertsCentre(); } catch (e) {} }
  setInterval(function () { try { chips(); } catch (e) {} }, 1500);   /* dashboard strip only (cheap when the dashboard is closed) */
  addPage(OH, 'Off Hire', 'drydock', 'twRenderOffHire', '🔴', 'off hire breakdown downtime not available on hire idle');

  /* ═════════════ 23 · PLANNED MAINTENANCE ═════════════ */
  var PM = 'pms', ENG = ['M/E Port', 'M/E Stbd', 'D.G 1', 'D.G 2', 'Gearbox Port', 'Gearbox Stbd', 'Hull / deck', 'Other'];
  var TEMPL = {
    'M/E': [['Lube oil & oil filter change', 250, 0], ['Fuel filters change', 500, 0], ['Air filter clean / change', 500, 0], ['Valve clearance check', 1000, 0], ['Injectors test', 2000, 0], ['Coolant / heat exchanger clean', 2000, 365], ['Top overhaul', 6000, 0], ['Major overhaul', 12000, 0]],
    'D.G': [['Lube oil & oil filter change', 250, 0], ['Fuel filters change', 500, 0], ['Air filter clean', 500, 0], ['Valve clearance check', 1000, 0], ['Alternator check / insulation test', 2000, 365], ['Top overhaul', 6000, 0]],
    'Gearbox': [['Gearbox oil change', 2000, 365], ['Oil filter / strainer clean', 500, 0]],
    'Hull / deck': [['Anchor & chain inspection', 0, 180], ['Towing hook / winch service', 0, 90], ['Fire pump test', 0, 30], ['Life-saving appliances check', 0, 30]]
  };
  function pms() { return arr('pmsTasks'); }
  function pmsLog() { return arr('pmsLog'); }
  var METER = { 'M/E Port': ['me', 'pr'], 'M/E Stbd': ['me', 'sr'], 'D.G 1': ['dg', 'pr'], 'D.G 2': ['dg', 'sr'], 'Gearbox Port': ['me', 'pr'], 'Gearbox Stbd': ['me', 'sr'] };
  function meterNow(vid, eng) {
    var k = METER[eng]; if (!k) return null; var best = null, H = DB.hsd || {};
    Object.keys(H).forEach(function (x) { var e = H[x]; if (!e || e.vessel !== vid || !e.date) return; (e.trips || []).forEach(function (t) { var v = num(t && t[k[0]] && t[k[0]][k[1]]); if (v > 0 && (!best || e.date > best.d || (e.date === best.d && v > best.v))) best = { d: e.date, v: v }; }); });
    return best;
  }
  function loggedHrs(vid, eng, from) {
    var me = /^M\/E|Gearbox/.test(eng), dg1 = eng === 'D.G 1', dg2 = eng === 'D.G 2', H = DB.hsd || {}, tot = 0;
    Object.keys(H).forEach(function (x) { var e = H[x]; if (!e || e.vessel !== vid || !e.date || (from && e.date <= from)) return; (e.trips || []).forEach(function (t) { if (!t) return; tot += me ? hrs(t.me && t.me.hrs) : dg1 && t.dg && t.dg.phrs ? hrs(t.dg.phrs) : dg2 && t.dg && t.dg.shrs ? hrs(t.dg.shrs) : hrs(t.dg && t.dg.hrs); }); });
    return tot;
  }
  function pmsState(t) {
    var cur = meterNow(t.vessel, t.engine), used = null, how = '';
    if (t.everyHrs) {
      if (cur && num(t.lastHm) > 0 && cur.v >= num(t.lastHm)) { used = cur.v - num(t.lastHm); how = 'hour meter ' + cur.v + ' (' + fd(cur.d) + ')'; }
      else if (t.lastDate) { used = loggedHrs(t.vessel, t.engine, t.lastDate); how = 'running hours in the fuel log since ' + fd(t.lastDate); }
    }
    var days = t.lastDate ? Math.round((Date.parse(td()) - Date.parse(t.lastDate)) / 864e5) : null;
    var pH = t.everyHrs && used != null ? used / num(t.everyHrs) : 0, pD = t.everyDays && days != null ? days / num(t.everyDays) : 0, p = Math.max(pH, pD);
    var never = !t.lastDate;
    var st = never ? 'unknown' : p >= 1 ? 'overdue' : p >= (num(t.warnPct) || 90) / 100 ? 'soon' : 'ok';
    var left = [];
    if (t.everyHrs && used != null) left.push((num(t.everyHrs) - used >= 0 ? Math.round(num(t.everyHrs) - used) + ' h left' : Math.round(used - num(t.everyHrs)) + ' h over'));
    if (t.everyDays && days != null) left.push((num(t.everyDays) - days >= 0 ? (num(t.everyDays) - days) + ' days left' : (days - num(t.everyDays)) + ' days over'));
    return { st: st, p: p, used: used, days: days, how: how, cur: cur, left: left.join(' · ') };
  }
  var PST = { v: '', f: '' };
  window.twRenderPms = function () {
    var host = $i('p-' + PM); if (!host) return;
    var L = pms().filter(function (t) { return !PST.v || t.vessel === PST.v; }).map(function (t) { return { t: t, s: pmsState(t) }; });
    var cnt = { overdue: 0, soon: 0, ok: 0, unknown: 0 }; L.forEach(function (x) { cnt[x.s.st]++; });
    var show = L.filter(function (x) { return !PST.f || x.s.st === PST.f; }).sort(function (a, b) { var r = { overdue: 0, soon: 1, unknown: 2, ok: 3 }; return (r[a.s.st] - r[b.s.st]) || (b.s.p - a.s.p); });
    var h = '<div class="page-hdr"><div><div class="page-hdr-title">🗓 Planned Maintenance</div><div style="font-size:11.5px;color:var(--t3)">Jobs every so many running hours and / or days. Hours come from the hour meters in the daily fuel log (or the logged running hours).</div></div><div style="display:flex;gap:6px;flex-wrap:wrap">'
      + '<select class="fi" style="width:auto" onchange="twPmsSet(\'v\',this.value)"><option value="">All tugs</option>' + vs().map(function (v) { return '<option value="' + E(v.id) + '"' + (v.id === PST.v ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select>'
      + '<button class="btn btn-outline btn-sm" onclick="twPmsTemplates()">📋 Add standard jobs</button><button class="btn btn-outline btn-sm" onclick="twPmsExcel()">📊 Excel</button><button class="btn btn-primary btn-sm" onclick="twPmsForm()">＋ New job</button></div></div>';
    h += '<div class="tw-pm-t">' + [['', 'All', L.length, '#64748b'], ['overdue', '🔴 Overdue', cnt.overdue, '#dc2626'], ['soon', '🟠 Due soon', cnt.soon, '#f59e0b'], ['unknown', '❔ Never done', cnt.unknown, '#7c3aed'], ['ok', '🟢 OK', cnt.ok, '#16a34a']].map(function (x) { return '<div class="' + (PST.f === x[0] ? 'on' : '') + '" style="border-left-color:' + x[3] + '" onclick="twPmsSet(\'f\',\'' + x[0] + '\')"><b style="color:' + x[3] + '">' + x[2] + '</b><span>' + x[1] + '</span></div>'; }).join('') + '</div>';
    if (!pms().length) h += '<div style="text-align:center;padding:30px;border:2px dashed var(--b2);border-radius:16px;color:var(--t3)"><div style="font-size:30px">🗓</div><b style="color:var(--t1)">No maintenance jobs yet</b><br>Press <b>📋 Add standard jobs</b> to load the usual engine jobs for a tug, then set when each was last done.</div>';
    else h += '<div class="data-card" style="padding:0;overflow:auto"><table class="tw-brc-t"><thead><tr><th>Tug</th><th>Engine</th><th>Job</th><th>Every</th><th>Last done</th><th>Since then</th><th>Status</th><th></th></tr></thead><tbody>' + show.map(function (x) {
      var t = x.t, s = x.s, col = { overdue: '#dc2626', soon: '#d97706', ok: '#16a34a', unknown: '#7c3aed' }[s.st];
      return '<tr><td><b>' + E(vn(t.vessel)) + '</b></td><td>' + E(t.engine) + '</td><td>' + E(t.task) + (t.notes ? '<small>' + E(t.notes) + '</small>' : '') + '</td><td>' + [t.everyHrs ? t.everyHrs + ' h' : '', t.everyDays ? t.everyDays + ' days' : ''].filter(Boolean).join(' / ') + '</td>'
        + '<td>' + (t.lastDate ? fd(t.lastDate) + (t.lastHm ? '<small>meter ' + E(t.lastHm) + '</small>' : '') : '<span style="color:#7c3aed">not set</span>') + '</td>'
        + '<td>' + (s.used != null ? Math.round(s.used) + ' h' : '') + (s.days != null ? (s.used != null ? ' · ' : '') + s.days + ' d' : '') + (s.how ? '<small>' + E(s.how) + '</small>' : '') + '</td>'
        + '<td><div class="tw-pm-bar"><i style="width:' + Math.min(100, s.p * 100) + '%;background:' + col + '"></i></div><b style="color:' + col + ';font-size:12px">' + ({ overdue: 'OVERDUE', soon: 'Due soon', ok: 'OK', unknown: 'Set last done' })[s.st] + '</b>' + (s.left ? '<small>' + E(s.left) + '</small>' : '') + '</td>'
        + '<td style="white-space:nowrap"><button class="btn btn-primary btn-sm" onclick="twPmsDone(\'' + J(t.id) + '\')">✓ Done</button><button class="btn btn-ghost btn-sm" title="Make a work order" onclick="twPmsWO(\'' + J(t.id) + '\')">🛠</button><button class="btn btn-ghost btn-sm" onclick="twPmsForm(\'' + J(t.id) + '\')">✏️</button></td></tr>';
    }).join('') + '</tbody></table></div>';
    host.innerHTML = h;
  };
  window.twPmsSet = function (k, v) { PST[k] = v; twRenderPms(); };
  window.twPmsForm = function (id) {
    var t = id ? pms().filter(function (x) { return x.id === id; })[0] : { vessel: PST.v || (vs()[0] || {}).id, engine: 'M/E Port', warnPct: 90 }; if (!t) return;
    var old = $i('tw-pm'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-pm'; m.className = 'overlay on'; m.style.zIndex = 10070;
    m.innerHTML = '<div class="modal" style="max-width:600px"><div class="modal-title">🗓 ' + (id ? 'Edit' : 'New') + ' maintenance job</div><div class="tw-oh-g">'
      + '<div class="fg"><label class="fl">Tug *</label><select class="fi" id="pm-v">' + vs().map(function (v) { return '<option value="' + E(v.id) + '"' + (v.id === t.vessel ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select></div>'
      + '<div class="fg"><label class="fl">Engine / area *</label><select class="fi" id="pm-e">' + ENG.map(function (x) { return '<option' + (x === t.engine ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></div>'
      + '<div class="fg" style="grid-column:1/-1"><label class="fl">Job *</label><input class="fi" id="pm-t" data-nocaps value="' + E(t.task || '') + '" placeholder="e.g. Lube oil & oil filter change"></div>'
      + '<div class="fg"><label class="fl">Every … running hours</label><input class="fi" type="number" id="pm-h" value="' + E(t.everyHrs || '') + '" placeholder="e.g. 250"></div>'
      + '<div class="fg"><label class="fl">and / or every … days</label><input class="fi" type="number" id="pm-d" value="' + E(t.everyDays || '') + '" placeholder="e.g. 180"></div>'
      + '<div class="fg"><label class="fl">Last done on</label><input class="fi" type="date" id="pm-ld" value="' + E(t.lastDate || '') + '"></div>'
      + '<div class="fg"><label class="fl">Hour meter when last done</label><input class="fi" type="number" step="0.1" id="pm-lh" value="' + E(t.lastHm || '') + '"></div>'
      + '<div class="fg"><label class="fl">Warn when … % used</label><input class="fi" type="number" id="pm-w" value="' + E(t.warnPct || 90) + '"></div>'
      + '<div class="fg"><label class="fl">Notes / parts needed</label><input class="fi" id="pm-n" data-nocaps value="' + E(t.notes || '') + '"></div></div>'
      + '<div class="modal-footer">' + (id ? '<button class="btn btn-ghost" style="color:var(--err)" id="pm-x">🗑 Delete</button><span style="flex:1"></span>' : '') + '<button class="btn btn-ghost" onclick="document.getElementById(\'tw-pm\').remove()">Cancel</button><button class="btn btn-primary" id="pm-ok">💾 Save</button></div></div>';
    document.body.appendChild(m);
    $i('pm-ok').onclick = function () {
      var x = { vessel: $i('pm-v').value, engine: $i('pm-e').value, task: $i('pm-t').value.trim(), everyHrs: num($i('pm-h').value) || '', everyDays: num($i('pm-d').value) || '', lastDate: $i('pm-ld').value, lastHm: $i('pm-lh').value, warnPct: num($i('pm-w').value) || 90, notes: $i('pm-n').value.trim() };
      if (!x.task || (!x.everyHrs && !x.everyDays)) { uiAlert('Enter the job and how often (hours and / or days).'); return; }
      if (id) Object.assign(t, x); else pms().push(Object.assign({ id: nid(), by: me() }, x));
      save(['pmsTasks'], 'PMS job ' + (id ? 'updated' : 'added') + ': ' + vn(x.vessel) + ' ' + x.engine + ' — ' + x.task); m.remove(); twRenderPms();
    };
    if ($i('pm-x')) $i('pm-x').onclick = function () { if (!confirm('Delete this job?')) return; var L = pms(), i = L.indexOf(t); if (i >= 0) L.splice(i, 1); save(['pmsTasks'], 'PMS job deleted: ' + t.task); m.remove(); twRenderPms(); };
  };
  window.twPmsTemplates = function () {
    var old = $i('tw-pm'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-pm'; m.className = 'overlay on'; m.style.zIndex = 10070;
    var groups = [['M/E Port', 'M/E'], ['M/E Stbd', 'M/E'], ['D.G 1', 'D.G'], ['D.G 2', 'D.G'], ['Gearbox Port', 'Gearbox'], ['Gearbox Stbd', 'Gearbox'], ['Hull / deck', 'Hull / deck']];
    m.innerHTML = '<div class="modal" style="max-width:640px;max-height:90vh;display:flex;flex-direction:column"><div class="modal-title">📋 Add standard jobs</div><div class="modal-sub">Untick what does not apply and change the hours to your engine maker’s figures. You can edit each job later.</div>'
      + '<div class="fg"><label class="fl">Tug</label><select class="fi" id="pmt-v">' + vs().map(function (v) { return '<option value="' + E(v.id) + '"' + (v.id === PST.v ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select></div>'
      + '<div style="overflow:auto;flex:1;min-height:0">' + groups.map(function (g, gi) { return '<div class="tw-pmt-g"><label><input type="checkbox" class="pmt-g" data-g="' + gi + '" checked onchange="[].forEach.call(document.querySelectorAll(\'.pmt-i[data-g=\\\'' + gi + '\\\']\'),function(c){c.checked=this.checked}.bind(this))"> <b>' + g[0] + '</b></label>' + TEMPL[g[1]].map(function (x, i) { return '<div class="tw-pmt-r"><input type="checkbox" class="pmt-i" data-g="' + gi + '" data-i="' + i + '" checked><span>' + E(x[0]) + '</span><input class="fi pmt-h" type="number" value="' + (x[1] || '') + '" placeholder="h"><input class="fi pmt-d" type="number" value="' + (x[2] || '') + '" placeholder="days"></div>'; }).join('') + '</div>'; }).join('') + '</div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-pm\').remove()">Cancel</button><button class="btn btn-primary" id="pmt-ok">＋ Add ticked jobs</button></div></div>';
    document.body.appendChild(m);
    $i('pmt-ok').onclick = function () {
      var vid = $i('pmt-v').value, n = 0;
      [].forEach.call(document.querySelectorAll('#tw-pm .tw-pmt-r'), function (r) {
        var c = r.querySelector('.pmt-i'); if (!c.checked) return; var g = groups[+c.getAttribute('data-g')], x = TEMPL[g[1]][+c.getAttribute('data-i')];
        if (pms().some(function (t) { return t.vessel === vid && t.engine === g[0] && t.task === x[0]; })) return;
        pms().push({ id: nid(), vessel: vid, engine: g[0], task: x[0], everyHrs: num(r.querySelector('.pmt-h').value) || '', everyDays: num(r.querySelector('.pmt-d').value) || '', lastDate: '', lastHm: '', warnPct: 90, by: me() }); n++;
      });
      save(['pmsTasks'], 'PMS: ' + n + ' standard jobs added for ' + vn(vid)); m.remove(); PST.v = vid; twRenderPms(); toast(n + ' jobs added — now set “last done” for each', 'var(--ok)');
    };
  };
  window.twPmsDone = function (id) {
    var t = pms().filter(function (x) { return x.id === id; })[0]; if (!t) return; var cur = meterNow(t.vessel, t.engine);
    var old = $i('tw-pm'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-pm'; m.className = 'overlay on'; m.style.zIndex = 10070;
    m.innerHTML = '<div class="modal" style="max-width:480px"><div class="modal-title">✓ Done — ' + E(t.task) + '</div><div class="modal-sub">' + E(vn(t.vessel)) + ' · ' + E(t.engine) + '</div>'
      + '<div class="tw-oh-g"><div class="fg"><label class="fl">Done on</label><input class="fi" type="date" id="pmd-d" value="' + td() + '"></div><div class="fg"><label class="fl">Hour meter reading</label><input class="fi" type="number" step="0.1" id="pmd-h" value="' + (cur ? cur.v : '') + '"></div></div>'
      + '<div class="fg"><label class="fl">Remarks / parts used</label><input class="fi" id="pmd-r" data-nocaps></div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-pm\').remove()">Cancel</button><button class="btn btn-primary" id="pmd-ok">✓ Save</button></div></div>';
    document.body.appendChild(m);
    $i('pmd-ok').onclick = function () {
      var d = $i('pmd-d').value || td(), h = $i('pmd-h').value; t.lastDate = d; t.lastHm = h;
      pmsLog().push({ id: nid(), taskId: t.id, vessel: t.vessel, engine: t.engine, task: t.task, date: d, hm: h, remarks: $i('pmd-r').value.trim(), by: me() });
      if (t.woId) { var w = (DB.workOrders || []).filter(function (x) { return x && x.id === t.woId; })[0]; if (w && w.status !== 'Done' && w.status !== 'Closed') { w.status = 'Done'; (w.updates = w.updates || []).push({ at: new Date().toISOString(), by: me(), text: 'Done (planned maintenance)' }); } t.woId = ''; }
      save(['pmsTasks', 'pmsLog', 'workOrders'], 'PMS done: ' + vn(t.vessel) + ' ' + t.engine + ' — ' + t.task + ' on ' + d + (h ? ' at ' + h + ' h' : '')); m.remove(); twRenderPms();
    };
  };
  window.twPmsWO = function (id) {
    var t = pms().filter(function (x) { return x.id === id; })[0]; if (!t) return;
    if (t.woId && (DB.workOrders || []).some(function (w) { return w && w.id === t.woId && w.status === 'Open'; })) { toast('A work order is already open for this job', 'var(--warn)'); try { go('workorders'); } catch (e) {} return; }
    var s = pmsState(t), wo = { id: nid(), title: t.engine + ' — ' + t.task, cat: 'Planned maintenance', vessel: t.vessel, priority: s.st === 'overdue' ? 'High' : 'Medium', desc: 'Planned maintenance. ' + (s.left || '') + (t.notes ? '\nParts / notes: ' + t.notes : ''), assignedId: '', assignedTo: '', due: td(), cost: 0, status: 'Open', updates: [] };
    arr('workOrders').push(typeof meta === 'function' ? meta(wo) : wo); t.woId = wo.id;
    save(['workOrders', 'pmsTasks'], 'Work order made from PMS: ' + vn(t.vessel) + ' ' + wo.title); toast('🛠 Work order made', 'var(--ok)'); twRenderPms();
  };
  window.twPmsExcel = function () {
    var rows = [['Tug', 'Engine', 'Job', 'Every hours', 'Every days', 'Last done', 'Meter at last done', 'Hours since', 'Days since', 'Status', 'Left', 'Notes']];
    pms().forEach(function (t) { var s = pmsState(t); rows.push([vn(t.vessel), t.engine, t.task, t.everyHrs || '', t.everyDays || '', t.lastDate || '', t.lastHm || '', s.used == null ? '' : Math.round(s.used), s.days == null ? '' : s.days, s.st, s.left, t.notes || '']); });
    var log = [['Date', 'Tug', 'Engine', 'Job', 'Meter', 'Remarks', 'By']]; pmsLog().forEach(function (l) { log.push([l.date, vn(l.vessel), l.engine, l.task, l.hm || '', l.remarks || '', l.by || '']); });
    if (typeof twExcelDownload === 'function') twExcelDownload([{ name: 'Jobs', rows: rows }, { name: 'Done history', rows: log }], 'TugWatch_Planned_Maintenance_' + td());
  };
  addPage(PM, 'Planned Maintenance', 'maintenance', 'twRenderPms', '🗓', 'planned maintenance pms running hours oil change overhaul filter due schedule');

  /* ═════════════ 24 · ENGINE HISTORY ═════════════ */
  var EH = 'engine-history';
  function engKey(s) {
    s = String(s || '').toUpperCase();
    var side = /\b(PORT|PS|P\/S|LEFT)\b/.test(s) ? 'Port' : /\b(STBD|STARBOARD|SB|S\/B|RIGHT)\b/.test(s) ? 'Stbd' : '';
    if (/D\.?\s?G|GENERATOR|GENSET|ALTERNATOR/.test(s)) return 'D.G' + (/\b(1|BIG|PORT)\b/.test(s) ? ' 1' : /\b(2|SMALL|STBD)\b/.test(s) ? ' 2' : '');
    if (/GEAR/.test(s)) return 'Gearbox' + (side ? ' ' + side : '');
    if (/M\/?E\b|MAIN|ENGINE|CUMMINS|CAT|KTA|YANMAR|MTU|VOLVO/.test(s)) return 'M/E' + (side ? ' ' + side : '');
    return s ? s.charAt(0) + s.slice(1).toLowerCase() : 'Other';
  }
  function history(vid) {
    var ev = [];
    (DB.engBreakdowns || []).forEach(function (b) { if (b && b.vessel === vid) ev.push({ d: b.date, eng: engKey(b.machine || b.what), ic: '🔧', k: 'Breakdown', t: b.what, down: num(b.downHrs), cost: num(b.cost), parts: (b.parts || []).map(function (p) { return p.name; }), open: b.status !== 'Fixed', src: b }); });
    pmsLog().forEach(function (l) { if (l.vessel === vid) ev.push({ d: l.date, eng: engKey(l.engine), ic: '🗓', k: 'Planned maintenance', t: l.task + (l.hm ? ' at ' + l.hm + ' h' : '') + (l.remarks ? ' — ' + l.remarks : '') }); });
    (DB.lubeOil || []).forEach(function (l) { if (l && l.vessel === vid && l.type === 'Oil change') ev.push({ d: l.date, eng: engKey(l.engine), ic: '🛢️', k: 'Oil change', t: l.litres + ' L' + (l.grade ? ' ' + l.grade : '') + (l.hm ? ' at ' + l.hm + ' h' : '') }); });
    ohList().forEach(function (r) { if (r.vessel === vid && !r.bdId) ev.push({ d: String(r.from).slice(0, 10), eng: r.reason === 'Breakdown' ? engKey(r.what) : 'Whole tug', ic: '🔴', k: 'Off hire — ' + r.reason, t: (r.what || '') + (r.done ? ' → ' + r.done : ''), down: ohHoursOf(r) }); });
    (DB.maint || []).forEach(function (m) { if (m && m.vessel === vid && (m.done || m.date)) ev.push({ d: m.done || m.date, eng: engKey((m.type || '') + ' ' + (m.desc || '')), ic: '🛠', k: 'Maintenance', t: (m.type || '') + (m.desc ? ' — ' + m.desc : ''), cost: num(m.cost) }); });
    return ev.filter(function (e) { return e.d; }).sort(function (a, b) { return a.d < b.d ? 1 : -1; });
  }
  function repeats(ev) {
    var bd = ev.filter(function (e) { return e.k === 'Breakdown'; }), out = {}, cut = addD(td(), -365);
    bd.forEach(function (e) { if (e.d < cut) return; var words = (e.parts.length ? e.parts : String(e.t || '').toUpperCase().split(/[^A-Z]+/).filter(function (w) { return w.length >= 5 && !/ENGINE|BREAKDOWN|PROBLEM|WORKING|REPAIR|CHECK/.test(w); })).map(function (w) { return String(w).toUpperCase(); }); words.forEach(function (w) { var k = e.eng + '|' + w; (out[k] = out[k] || []).push(e.d); }); });
    return Object.keys(out).filter(function (k) { return out[k].length >= 2; }).map(function (k) { return { eng: k.split('|')[0], what: k.split('|')[1], n: out[k].length, last: out[k].sort().pop() }; });
  }
  var EST = { v: '' };
  window.twRenderEngHist = function () {
    var host = $i('p-' + EH); if (!host) return; if (!EST.v) EST.v = (vs()[0] || {}).id || '';
    var ev = history(EST.v), engs = {}, yr = addD(td(), -365);
    ev.forEach(function (e) { var g = engs[e.eng] = engs[e.eng] || { n: 0, bd: 0, down: 0, cost: 0, open: 0 }; g.n++; if (e.k === 'Breakdown' && e.d >= yr) { g.bd++; g.down += e.down || 0; g.cost += e.cost || 0; if (e.open) g.open++; } });
    var rep = repeats(ev);
    var h = '<div class="page-hdr"><div><div class="page-hdr-title">🔧 Engine History</div><div style="font-size:11.5px;color:var(--t3)">Breakdowns, planned maintenance, oil changes and off hire per engine — what keeps failing and what it costs.</div></div><div style="display:flex;gap:6px"><select class="fi" style="width:auto" onchange="window.__twEH=1;twEngHistSet(this.value)">' + vs().map(function (v) { return '<option value="' + E(v.id) + '"' + (v.id === EST.v ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select><button class="btn btn-outline btn-sm" onclick="twEngHistExcel()">📊 Excel</button></div></div>';
    if (rep.length) h += '<div class="tw-eh-rep"><b>🔁 Keeps failing (last 12 months)</b>' + rep.map(function (r) { return '<span>' + E(r.eng) + ': <b>' + E(r.what.toLowerCase()) + '</b> × ' + r.n + ' (last ' + fd(r.last) + ')</span>'; }).join('') + '</div>';
    h += '<div class="tw-eh-g">' + Object.keys(engs).sort().map(function (k) { var g = engs[k]; return '<div onclick="twEngHistFilter(\'' + E(k).replace(/'/g, '') + '\')" class="' + (window.__twEHf === k ? 'on' : '') + '"><b>' + E(k) + '</b><span>' + g.bd + ' breakdown' + (g.bd === 1 ? '' : 's') + ' / yr' + (g.open ? ' · <b style="color:var(--err)">' + g.open + ' open</b>' : '') + '</span><span>⏱ ' + hm(g.down) + ' down · ₹ ' + Math.round(g.cost).toLocaleString('en-IN') + '</span><small>' + g.n + ' events in all</small></div>'; }).join('') + '</div>';
    var shown = ev.filter(function (e) { return !window.__twEHf || e.eng === window.__twEHf; });
    h += shown.length ? '<div class="tw-eh-tl">' + shown.map(function (e) { return '<div class="' + (e.k === 'Breakdown' ? 'bd' : '') + (e.open ? ' op' : '') + '"><i>' + e.ic + '</i><div><b>' + fd(e.d) + ' · ' + E(e.eng) + ' · ' + E(e.k) + (e.open ? ' (still open)' : '') + '</b><span>' + E(e.t || '') + '</span>' + ((e.parts || []).length ? '<small>🔩 ' + E(e.parts.join(', ')) + '</small>' : '') + ((e.down || e.cost) ? '<small>' + (e.down ? '⏱ ' + hm(e.down) + ' ' : '') + (e.cost ? '₹ ' + Math.round(e.cost).toLocaleString('en-IN') : '') + '</small>' : '') + '</div></div>'; }).join('') + '</div>' : '<div class="empty">Nothing recorded for this tug yet. Breakdowns come from Engines & Spares, jobs from Planned Maintenance, oil changes from Lube Oil.</div>';
    host.innerHTML = h;
  };
  window.twEngHistSet = function (v) { EST.v = v; window.__twEHf = ''; twRenderEngHist(); };
  window.twEngHistFilter = function (k) { window.__twEHf = window.__twEHf === k ? '' : k; twRenderEngHist(); };
  window.twEngHistExcel = function () {
    var rows = [['Tug', 'Date', 'Engine', 'What', 'Details', 'Parts', 'Downtime h', 'Cost']];
    vs().forEach(function (v) { history(v.id).forEach(function (e) { rows.push([v.name, e.d, e.eng, e.k, e.t || '', (e.parts || []).join(', '), e.down ? Math.round(e.down * 10) / 10 : '', e.cost || '']); }); });
    if (typeof twExcelDownload === 'function') twExcelDownload([{ name: 'Engine history', rows: rows }], 'TugWatch_Engine_History_' + td());
  };
  window.twEngHistory = history;
  addPage(EH, 'Engine History', PM, 'twRenderEngHist', '🔧', 'engine history breakdown repeat failure downtime cost timeline');

  /* alerts: off hire > 2 days, PMS due */
  if (typeof twAlertItems === 'function') {
    var oAI = twAlertItems;
    twAlertItems = window.twAlertItems = function () {
      var l = oAI.apply(this, arguments), seen = {}; l.forEach(function (i) { seen[i.key] = 1; });
      var push = function (it) { if (seen[it.key]) return; seen[it.key] = 1; it.icon = it.icon || '🔧'; it.ack = typeof twAlAckOf === 'function' ? twAlAckOf(it.key) : null; l.push(it); };
      try {
        vs().forEach(function (v) { var o = ohOpen(v.id); if (o && ohHoursOf(o) >= 48) push({ key: 'offhire|' + o.id, kind: 'Off hire', icon: '🔴', who: v.name, vid: v.id, date: o.from.slice(0, 10), days: null, sev: 'urgent', page: OH, open: "twOffHire('" + J(v.id) + "')", what: v.name + ' off hire ' + Math.round(ohHoursOf(o) / 24 * 10) / 10 + ' days — ' + o.reason + (o.what ? ': ' + o.what : ''), note: 'since ' + fdt(o.from) }); });
        pms().forEach(function (t) { var s = pmsState(t); if (s.st !== 'overdue' && s.st !== 'soon') return; push({ key: 'pms|' + t.id + '|' + (t.lastDate || '') + '|' + s.st, kind: 'Planned maintenance', icon: '🗓', who: vn(t.vessel), vid: t.vessel, date: null, days: null, sev: s.st === 'overdue' ? 'urgent' : 'soon', page: PM, open: "go('" + PM + "')", what: t.engine + ' — ' + t.task + (s.st === 'overdue' ? ' OVERDUE' : ' due soon'), note: s.left }); });
      } catch (e) { console.warn('fleet alerts', e); }
      return l;
    };
  }
  try { TW_AL_KINDS['Off hire'] = '🔴'; TW_AL_KINDS['Planned maintenance'] = '🗓'; } catch (e) {}

  var st = document.createElement('style');
  st.textContent = '.tw-oh-g{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}@media(max-width:640px){.tw-oh-g{grid-template-columns:1fr}}.tw-oh-c{display:flex;gap:8px;align-items:center;font-size:12.5px;margin:6px 0}'
    + '.tw-oh-chip{border:0;border-radius:999px;padding:3px 9px;font-size:10.5px;font-weight:800;cursor:pointer;white-space:nowrap}.tw-oh-chip.on{background:#dcfce7;color:#166534}.tw-oh-chip.off{background:#dc2626;color:#fff;animation:twohp 1.6s infinite}@keyframes twohp{50%{opacity:.75}}'
    + '#tw-oh-dash{display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:#fef2f2;border:1px solid #fecaca;border-radius:12px;padding:8px 12px;margin:0 0 12px;font-size:12.5px;color:#991b1b}#tw-oh-dash span{cursor:pointer;background:#fff;border-radius:999px;padding:3px 10px;border:1px solid #fecaca}#tw-oh-dash a{margin-left:auto;font-weight:800}'
    + '.tw-oh-now{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px}.tw-oh-now>div{border:1px solid var(--b1,#eef0f3);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:6px;background:var(--s1,#fff)}.tw-oh-now>div.off{border-color:#fca5a5;background:#fef2f2}.tw-oh-now span{font-size:12px}.tw-oh-now small{color:var(--t3)}.tw-oh-now button{align-self:flex-start}'
    + '.tw-pm-t{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin:0 0 10px}.tw-pm-t>div{border:1px solid var(--b1,#eef0f3);border-left:5px solid;border-radius:12px;padding:8px 12px;cursor:pointer;background:var(--s1,#fff)}.tw-pm-t>div.on{box-shadow:0 0 0 2px var(--accent,#2563eb)}.tw-pm-t b{display:block;font-size:20px}.tw-pm-t span{font-size:11.5px;color:var(--t3);font-weight:700}@media(max-width:700px){.tw-pm-t{grid-template-columns:repeat(3,1fr)}}'
    + '.tw-pm-bar{height:6px;background:var(--s2,#f1f5f9);border-radius:6px;overflow:hidden;width:110px;margin-bottom:3px}.tw-pm-bar i{display:block;height:100%}'
    + '.tw-pmt-g{border:1px solid var(--b1,#eef0f3);border-radius:12px;padding:8px 10px;margin:0 0 8px}.tw-pmt-r{display:grid;grid-template-columns:auto 1fr 80px 80px;gap:6px;align-items:center;font-size:12.5px;margin-top:4px}.tw-pmt-r .fi{padding:4px 6px}'
    + '.tw-eh-rep{display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:#fff7ed;border:1px solid #fed7aa;border-radius:12px;padding:8px 12px;margin:0 0 10px;font-size:12.5px}.tw-eh-rep span{background:#fff;border-radius:999px;padding:2px 10px;border:1px solid #fed7aa}'
    + '.tw-eh-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px;margin:0 0 12px}.tw-eh-g>div{border:1px solid var(--b1,#eef0f3);border-radius:12px;padding:10px 12px;cursor:pointer;background:var(--s1,#fff);display:flex;flex-direction:column;gap:2px;font-size:12px}.tw-eh-g>div.on{box-shadow:0 0 0 2px var(--accent,#2563eb)}.tw-eh-g b{font-size:14px}.tw-eh-g small{color:var(--t3)}'
    + '.tw-eh-tl>div{display:grid;grid-template-columns:34px 1fr;gap:8px;padding:8px 10px;border-left:3px solid var(--b2,#e5e7eb);margin-left:14px;background:var(--s1,#fff)}.tw-eh-tl>div.bd{border-left-color:#f59e0b}.tw-eh-tl>div.op{border-left-color:#dc2626}.tw-eh-tl i{font-style:normal;font-size:18px}.tw-eh-tl b{display:block;font-size:12.5px}.tw-eh-tl span{display:block;font-size:13px}.tw-eh-tl small{display:block;font-size:11.5px;color:var(--t3)}';
  document.head.appendChild(st);
  window.TWFLEET = { pmsState: pmsState, meterNow: meterNow, ohList: ohList, history: history, repeats: repeats };
})();
