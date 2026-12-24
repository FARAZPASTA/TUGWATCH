/* ═══════════════════════════════════════════════════════════════════════
   9.87 — ⚓ Port of Call register
   • One entry per port visit: vessel, port, arrived → sailed (date + time),
     anchorage / berth, purpose, last / next port, charterer, agent, dues,
     the NDC (picked from the NDC register or uploaded) and port clearance.
   • Build from NDCs: every NDC "A → B" gives the sailing from A and the
     arrival at B. Nothing is added until you tick and confirm.
   • Report from date → to date (one vessel or all): print / PDF with every
     NDC copy behind it, and Excel.
   • Where each vessel is now · timeline · totals by port · warnings
     (no NDC, overlapping dates, wrong next port, arrival not confirmed).
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var PG = 'port-calls', COL = 'portCalls';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function U(s) { return String(s || '').trim().toUpperCase().replace(/\s+PORT$/, '').replace(/\s+/g, ' '); }
  function me() { return (window.CU && (CU.name || CU.username)) || ''; }
  function td() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function fd(d) { if (!d) return ''; try { return typeof fmtDate === 'function' ? fmtDate(d) : d; } catch (e) { return d; } }
  function vn(id) { try { return vname(id); } catch (e) { var v = (DB.vessels || []).filter(function (x) { return x && x.id === id; })[0]; return v ? v.name : ''; } }
  function L(c) { return (DB[c] || []).filter(Boolean); }
  function list() { DB[COL] = Array.isArray(DB[COL]) ? DB[COL].filter(Boolean) : []; return DB[COL]; }
  function byId(id) { return list().filter(function (r) { return r.id === id; })[0] || null; }
  function ndc(id) { return id ? L('ndcRecords').filter(function (r) { return r.id === id; })[0] || null : null; }
  function pcr(id) { return id ? L('portClearances').filter(function (r) { return r.id === id; })[0] || null : null; }
  function save() { try { saveDB(); } catch (e) {} try { TWSync.syncNow([COL]); } catch (e) {} }
  function newId() { return typeof uid === 'function' ? uid() : 'pc' + Date.now() + Math.random().toString(36).slice(2, 6); }
  function ms(d, t, end) { if (!d) return null; var x = new Date(d + 'T' + (t || (end ? '23:59' : '00:00')) + ':00'); return isNaN(x) ? null : x.getTime(); }
  function arrOf(r) { return r.arrival || r.departure || ''; }
  function depOf(r) { return r.departure || ''; }
  function days(r) {
    var a = ms(arrOf(r), r.arrTime), b = r.departure ? ms(r.departure, r.depTime, !r.depTime) : Date.now();
    if (a == null || b == null) return null;
    if (!r.arrTime && !r.depTime) return Math.max(1, Math.round((ms(r.departure || td(), null) - ms(arrOf(r), null)) / 864e5) + 1);
    return Math.max(0, Math.round((b - a) / 36e5) / 24);
  }
  function dTxt(n) { if (n == null) return ''; return (Math.round(n * 10) / 10) + (n === 1 ? ' day' : ' days'); }
  var PURPOSES = ['Towage / tow job', 'Charter work', 'Waiting for orders', 'Bunkering', 'Crew change', 'Stores / provisions', 'Repair / maintenance', 'Survey', 'Dry dock', 'Lay-by / idle', 'Shelter (weather)', 'Mobilisation', 'Other'];
  var AT = ['Anchorage', 'Berth / jetty', 'Outer anchorage', 'Beached', 'Dry dock', 'Yard', 'Other'];
  function cfg() { DB.masterConfig = DB.masterConfig || {}; var c = DB.masterConfig.portCalls = DB.masterConfig.portCalls || {}; c.purposes = c.purposes || PURPOSES.slice(); c.at = c.at || AT.slice(); return c; }
  function portNames() {
    var s = {};
    try { (window.TWWF && TWWF.portNames ? TWWF.portNames() : []).forEach(function (p) { s[U(p)] = 1; }); } catch (e) {}
    ['ndcRecords', 'portClearances', 'voyages', COL].forEach(function (c) { L(c).forEach(function (r) { [r.fromPort, r.toPort, r.from, r.to, r.port, r.lastPort, r.nextPort].forEach(function (p) { if (p && U(p).length > 1) s[U(p)] = 1; }); }); });
    return Object.keys(s).sort();
  }
  function sorted(rs) { return rs.slice().sort(function (a, b) { var x = (arrOf(a) + (a.arrTime || '')), y = (arrOf(b) + (b.arrTime || '')); return x < y ? -1 : x > y ? 1 : 0; }); }

  /* ───────────── checks ───────────── */
  function problems(rs) {
    var out = {}, add = function (id, t) { (out[id] = out[id] || []).push(t); };
    var byV = {}; rs.forEach(function (r) { (byV[r.vessel] = byV[r.vessel] || []).push(r); });
    Object.keys(byV).forEach(function (v) {
      var s = sorted(byV[v]);
      s.forEach(function (r, i) {
        if (r.departure && !r.ndcOut && !(r.docs || []).some(function (d) { return d.key === 'ndc'; })) add(r.id, 'Sailed without an NDC attached');
        if (r.departure && arrOf(r) && r.departure < arrOf(r)) add(r.id, 'Sailed before it arrived — check the dates');
        if (r.arrEst) add(r.id, 'Arrival date not confirmed (taken from the NDC sailing date)');
        var n = s[i + 1];
        if (n) {
          var ov;
          if (!r.departure) ov = true;
          else if (r.depTime && n.arrTime) ov = ms(r.departure, r.depTime) > ms(arrOf(n), n.arrTime);
          else ov = r.departure > arrOf(n);
          if (arrOf(n) && ov) add(n.id, 'Dates overlap with the call at ' + U(r.port) + (r.departure ? '' : ' (that call has no sailing date)'));
          var nx = U(r.nextPort || (ndc(r.ndcOut) || {}).toPort);
          if (nx && n.port && nx !== U(n.port)) add(n.id, 'Previous call says next port ' + nx + ' but the vessel arrived at ' + U(n.port));
        }
      });
    });
    return out;
  }
  function whereNow() {
    return L('vessels').map(function (v) {
      var s = sorted(list().filter(function (r) { return r.vessel === v.id; })), last = s[s.length - 1];
      var nd = L('ndcRecords').filter(function (r) { return r.vessel === v.id && r.sailDate; }).sort(function (a, b) { return a.sailDate < b.sailDate ? 1 : -1; })[0];
      if (!last && !nd) return null;
      if (last && !last.departure) return { v: v, t: 'at', port: U(last.port), since: arrOf(last), r: last };
      var lastEnd = last ? (last.departure || '') : '';
      if (nd && nd.sailDate >= lastEnd && (!last || nd.id !== last.ndcIn)) return { v: v, t: 'sail', port: U(nd.toPort), from: U(nd.fromPort), since: nd.sailDate };
      return last ? { v: v, t: 'left', port: U(last.port), next: U(last.nextPort || (ndc(last.ndcOut) || {}).toPort), since: last.departure } : null;
    }).filter(Boolean);
  }

  /* ───────────── state + page ───────────── */
  var ST = window.__twPc = window.__twPc || { tab: 'list', vessel: '', port: '', from: '', to: '', q: '', only: '' };
  function inRange(r) {
    var a = arrOf(r) || r.departure, b = r.departure || td();
    if (ST.from && b < ST.from) return false;
    if (ST.to && a > ST.to) return false;
    return true;
  }
  function shown() {
    var pr = problems(list());
    return { rows: sorted(list()).reverse().filter(function (r) {
      if (ST.vessel && r.vessel !== ST.vessel) return false;
      if (ST.port && U(r.port) !== ST.port) return false;
      if (!inRange(r)) return false;
      if (ST.only === 'warn' && !pr[r.id]) return false;
      if (ST.only === 'nondc' && !(pr[r.id] || []).some(function (t) { return /NDC/.test(t); })) return false;
      if (ST.only === 'open' && r.departure) return false;
      if (ST.q && JSON.stringify(r).toUpperCase().indexOf(ST.q.toUpperCase()) < 0 && vn(r.vessel).toUpperCase().indexOf(ST.q.toUpperCase()) < 0) return false;
      return true;
    }), pr: pr };
  }
  function pendingFromNdc() { return buildFromNdc(true).length; }

  window.twRenderPortCalls = function () {
    var host = $i('p-' + PG); if (!host) return;
    var S = shown(), rs = S.rows, pr = S.pr, nWarn = Object.keys(pr).length, pend = pendingFromNdc();
    var vOpts = '<option value="">All vessels</option>' + L('vessels').map(function (v) { return '<option value="' + E(v.id) + '"' + (v.id === ST.vessel ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('');
    var pOpts = '<option value="">All ports</option>' + portNames().map(function (p) { return '<option' + (p === ST.port ? ' selected' : '') + '>' + E(p) + '</option>'; }).join('');
    var h = '<div class="page-hdr" style="flex-wrap:wrap;gap:10px"><div><div class="page-hdr-title">⚓ Port of Call Register</div><div style="font-size:11.5px;color:var(--t3)">POC = Port of Call: one line for each stay of a tug at a port — when it arrived, when it sailed, why it was there (charter or own work), and the NDC papers.</div></div>'
      + '<div class="pc-hb"><button class="btn btn-outline btn-sm" onclick="twPcBuild()">⚓ Build from NDCs' + (pend ? ' <b class="pc-n">' + pend + '</b>' : '') + '</button>'
      + (splitPairs().length ? '<button class="btn btn-primary btn-sm" onclick="twPcJoin()" title="One trip saved as two entries">🔗 Join split trips <b class="pc-n">' + splitPairs().length + '</b></button>' : '') + '<button class="btn btn-outline btn-sm" onclick="twPcReport()">🖨 Report from → to</button><button class="btn btn-outline btn-sm" onclick="twPcExcel()">📊 Excel</button>'
      + '<button class="btn btn-ghost btn-sm" onclick="twPcLists()" title="Change the purpose and anchorage/berth lists">⚙️</button><button class="btn btn-primary btn-sm" onclick="twPcEdit()">＋ New port call</button></div></div>';
    /* where now */
    var wn = whereNow();
    if (wn.length) h += '<div class="pc-now">' + wn.map(function (w) {
      var t = w.t === 'at' ? '📍 at <b>' + E(w.port) + '</b> since ' + fd(w.since) + ' <span>(' + dTxt(days(w.r)) + ')</span>'
        : w.t === 'sail' ? '🧭 sailing <b>' + E(w.from) + ' → ' + E(w.port) + '</b> since ' + fd(w.since)
        : '⛵ left <b>' + E(w.port) + '</b> on ' + fd(w.since) + (w.next ? ' for ' + E(w.next) : '');
      return '<div><i>' + E(w.v.name) + '</i>' + t + '</div>';
    }).join('') + '</div>';
    if (pend) h += '<div class="pc-tip">⚓ ' + pend + ' sailing(s) in the NDC register are not in this register yet. <a href="#" onclick="event.preventDefault();twPcBuild()">Review and add them</a></div>';
    /* filters */
    h += '<div class="pc-f"><select class="fi" onchange="twPcSet(\'vessel\',this.value)">' + vOpts + '</select><select class="fi" onchange="twPcSet(\'port\',this.value)">' + pOpts + '</select>'
      + '<label>From <input class="fi" type="date" value="' + E(ST.from) + '" onchange="twPcSet(\'from\',this.value)"></label><label>To <input class="fi" type="date" value="' + E(ST.to) + '" onchange="twPcSet(\'to\',this.value)"></label>'
      + '<select class="fi" onchange="twPcQuick(this.value)"><option value="">Quick range…</option><option value="m0">This month</option><option value="m1">Last month</option><option value="q">Last 3 months</option><option value="fy">This financial year</option><option value="y">Last 12 months</option><option value="all">All dates</option></select>'
      + '<select class="fi" onchange="twPcSet(\'only\',this.value)"><option value="">All calls</option><option value="open"' + (ST.only === 'open' ? ' selected' : '') + '>Still in port</option><option value="nondc"' + (ST.only === 'nondc' ? ' selected' : '') + '>No NDC</option><option value="warn"' + (ST.only === 'warn' ? ' selected' : '') + '>With warnings (' + nWarn + ')</option></select>'
      + '<input class="fi" id="pc-q" placeholder="Search…" data-nocaps value="' + E(ST.q) + '" oninput="twPcSet(\'q\',this.value,1)" style="width:170px"><span class="pc-cnt">' + rs.length + ' call(s)</span></div>';
    h += '<div class="pc-tabs">' + [['list', '📋 Register'], ['time', '📅 Timeline'], ['ports', '🏁 Totals by port']].map(function (t) { return '<button class="' + (ST.tab === t[0] ? 'on' : '') + '" onclick="twPcSet(\'tab\',\'' + t[0] + '\')">' + t[1] + '</button>'; }).join('') + '</div>';
    if (!list().length) h += '<div class="pc-empty"><div style="font-size:34px">⚓</div><b>No port calls yet</b>Click <b>⚓ Build from NDCs</b> to fill it from your NDC register, or <b>＋ New port call</b>.</div>';
    else if (!rs.length) h += '<div class="empty">Nothing matches the filter.</div>';
    else if (ST.tab === 'time') h += timeline(rs);
    else if (ST.tab === 'ports') h += totals(rs);
    else h += table(rs, pr);
    host.innerHTML = h;
  };
  function ndcLinks(r) {
    var out = [], o = ndc(r.ndcOut), i = ndc(r.ndcIn);
    if (o) out.push('<a href="#" onclick="event.preventDefault();twPcNdc(\'' + o.id + '\')" title="Sailing NDC ' + E(o.fromPort + ' → ' + o.toPort) + '">📎 NDC ' + E(o.ndcNo || '') + '</a>');
    if (i && i !== o) out.push('<a href="#" class="pc-in" onclick="event.preventDefault();twPcNdc(\'' + i.id + '\')" title="Arrived on NDC ' + E(i.fromPort + ' → ' + i.toPort) + '">⤵ NDC ' + E(i.ndcNo || '') + '</a>');
    (r.docs || []).forEach(function (d, k) { out.push('<a href="#" onclick="event.preventDefault();twPcDoc(\'' + r.id + '\',' + k + ')">📎 ' + E(d.label || d.name) + '</a>'); });
    var p = pcr(r.pcOut); if (p) out.push('<a href="#" onclick="event.preventDefault();twPcPcDoc(\'' + p.id + '\')">🛃 PC ' + E(p.pcNo || '') + '</a>');
    return out.join('<br>') || '<span style="color:var(--t3)">—</span>';
  }
  function table(rs, pr) {
    return '<div class="data-card" style="padding:0;overflow:auto"><table class="pc-t"><thead><tr><th>Vessel</th><th>Port</th><th>Arrived</th><th>Sailed</th><th>Days</th><th>At</th><th>Purpose</th><th>From → Next</th><th>NDC &amp; papers</th><th></th></tr></thead><tbody>'
      + rs.map(function (r) {
        var w = pr[r.id];
        return '<tr' + (w ? ' class="pc-w"' : '') + '><td><b>' + E(vn(r.vessel)) + '</b></td><td><b>' + E(U(r.port)) + '</b>' + (r.berth ? '<small>' + E(r.berth) + '</small>' : '') + '</td>'
          + '<td>' + fd(arrOf(r)) + (r.arrTime ? ' <small>' + E(r.arrTime) + '</small>' : '') + (r.arrEst ? ' <span class="pc-est" title="Not confirmed">≈</span>' : '') + '</td>'
          + '<td>' + (r.departure ? fd(r.departure) + (r.depTime ? ' <small>' + E(r.depTime) + '</small>' : '') : '<span class="pc-open">in port</span>') + '</td>'
          + '<td>' + dTxt(days(r)) + '</td><td>' + E(r.at || '') + '</td><td>' + E(r.purpose || '') + (onCh(r) === 'yes' ? '<small class="pc-chb">🤝 ' + E(r.charterer || 'charter') + '</small>' : onCh(r) === 'no' ? '<small>🏠 own work</small>' : '') + (r.job ? '<small>' + E(r.job) + '</small>' : '') + '</td>'
          + '<td><small>' + E(U(r.lastPort) || '—') + (r.lastDep ? ' (sailed ' + fd(r.lastDep) + ')' : '') + ' → ' + E(U(r.nextPort || (ndc(r.ndcOut) || {}).toPort) || '—') + '</small></td>'
          + '<td class="pc-docs">' + ndcLinks(r) + (w ? '<div class="pc-wt">⚠ ' + w.map(E).join('<br>⚠ ') + '</div>' : '') + '</td>'
          + '<td style="white-space:nowrap">' + (!r.departure ? '<button class="btn btn-ok btn-sm" title="Record sailing" onclick="twPcSail(\'' + r.id + '\')">⛵</button>' : '')
          + '<button class="btn btn-ghost btn-sm" title="Edit" onclick="twPcEdit(\'' + r.id + '\')">✏️</button><button class="btn btn-ghost btn-sm" title="Print this call with its NDC" onclick="twPcReport(\'' + r.id + '\')">🖨</button><button class="btn btn-ghost btn-sm" title="Delete" onclick="twPcDel(\'' + r.id + '\')">🗑</button></td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  var COLORS = ['#2563eb', '#0f766e', '#c2410c', '#7c3aed', '#be123c', '#15803d', '#0e7490', '#a16207', '#334155', '#db2777'];
  function pcolor(p) { var n = portNames().indexOf(U(p)); return COLORS[(n < 0 ? 0 : n) % COLORS.length]; }
  function timeline(rs) {
    var a = ST.from, b = ST.to || td();
    if (!a) { a = rs.map(arrOf).filter(Boolean).sort()[0] || td(); }
    var A = ms(a), B = ms(b, null, 1), span = Math.max(B - A, 864e5);
    var byV = {}; rs.forEach(function (r) { (byV[r.vessel] = byV[r.vessel] || []).push(r); });
    var used = {};
    var rows = Object.keys(byV).map(function (v) {
      return '<div class="pc-tl-r"><div class="pc-tl-v">' + E(vn(v)) + '</div><div class="pc-tl-bar">' + byV[v].map(function (r) {
        var s = Math.max(A, ms(arrOf(r), r.arrTime) || A), e = Math.min(B, r.departure ? ms(r.departure, r.depTime, 1) : Date.now()); if (e < s) e = s + 36e5 * 6;
        used[U(r.port)] = 1;
        return '<i style="left:' + ((s - A) / span * 100).toFixed(2) + '%;width:' + Math.max(0.6, (e - s) / span * 100).toFixed(2) + '%;background:' + pcolor(r.port) + '" title="' + E(U(r.port) + ' · ' + fd(arrOf(r)) + ' → ' + (r.departure ? fd(r.departure) : 'in port') + ' · ' + dTxt(days(r))) + '" onclick="twPcEdit(\'' + r.id + '\')"><span>' + E(U(r.port)) + '</span></i>';
      }).join('') + '</div></div>';
    }).join('');
    return '<div class="data-card pc-tl"><div class="pc-tl-h"><span>' + fd(a) + '</span><span>' + fd(b) + '</span></div>' + rows
      + '<div class="pc-leg">' + Object.keys(used).map(function (p) { return '<span><i style="background:' + pcolor(p) + '"></i>' + E(p) + '</span>'; }).join('') + '<span style="color:var(--t3)">Gaps = at sea or not recorded. Tap a bar to open it.</span></div></div>';
  }
  function totals(rs) {
    var t = {};
    rs.forEach(function (r) { var p = U(r.port), x = t[p] = t[p] || { calls: 0, days: 0, v: {}, dues: 0, nondc: 0 }; x.calls++; x.days += days(r) || 0; x.v[vn(r.vessel)] = 1; x.dues += +r.dues || 0; if (r.departure && !r.ndcOut && !(r.docs || []).some(function (d) { return d.key === 'ndc'; })) x.nondc++; });
    var keys = Object.keys(t).sort(function (a, b) { return t[b].days - t[a].days; }), tot = keys.reduce(function (s, k) { return s + t[k].days; }, 0) || 1;
    return '<div class="data-card" style="padding:0;overflow:auto"><table class="pc-t"><thead><tr><th>Port</th><th>Calls</th><th>Days in port</th><th>Share</th><th>Vessels</th><th>Port dues (₹)</th><th>Sailings without NDC</th></tr></thead><tbody>'
      + keys.map(function (k) { var x = t[k]; return '<tr><td><b>' + E(k) + '</b></td><td>' + x.calls + '</td><td>' + (Math.round(x.days * 10) / 10) + '</td><td><div class="pc-sh"><i style="width:' + (x.days / tot * 100).toFixed(1) + '%;background:' + pcolor(k) + '"></i></div></td><td><small>' + E(Object.keys(x.v).join(', ')) + '</small></td><td>' + (x.dues ? x.dues.toLocaleString('en-IN') : '') + '</td><td' + (x.nondc ? ' style="color:var(--err);font-weight:700"' : '') + '>' + (x.nondc || '') + '</td></tr>'; }).join('')
      + '</tbody></table></div>';
  }
  window.twPcSet = function (k, v, keep) { ST[k] = v; twRenderPortCalls(); if (keep) { var i = $i('pc-q'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } } };
  window.twPcQuick = function (k) {
    var d = new Date(), y = d.getFullYear(), m = d.getMonth(), f = function (x) { return x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2); };
    if (k === 'm0') { ST.from = f(new Date(y, m, 1)); ST.to = f(new Date(y, m + 1, 0)); }
    else if (k === 'm1') { ST.from = f(new Date(y, m - 1, 1)); ST.to = f(new Date(y, m, 0)); }
    else if (k === 'q') { ST.from = f(new Date(y, m - 3, d.getDate())); ST.to = td(); }
    else if (k === 'fy') { var fy = m >= 3 ? y : y - 1; ST.from = fy + '-04-01'; ST.to = (fy + 1) + '-03-31'; }
    else if (k === 'y') { ST.from = f(new Date(y - 1, m, d.getDate())); ST.to = td(); }
    else if (k === 'all') { ST.from = ''; ST.to = ''; }
    twRenderPortCalls();
  };
  window.twPcNdc = function (id) { var r = ndc(id); if (!r) return; var d = (r.docs || []).filter(function (x) { return x.key === 'ndcCopy'; })[0] || (r.docs || [])[0]; if (d) twViewFile(d.url, d.name); else uiAlert('This NDC has no copy attached. Add it in the NDC register.'); };
  window.twPcPcDoc = function (id) { var r = pcr(id); var d = r && ((r.docs || []).filter(function (x) { return x.key === 'pcCopy'; })[0] || (r.docs || [])[0]); if (d) twViewFile(d.url, d.name); };
  window.twPcDoc = function (id, k) { var r = byId(id), d = r && (r.docs || [])[k]; if (d) twViewFile(d.url, d.name); };

  /* ───────────── add / edit ───────────── */
  function ndcOptions(vid, cur, mode, port) {
    var rs = L('ndcRecords').filter(function (r) { return !vid || r.vessel === vid; }).sort(function (a, b) { return String(b.sailDate || b.issueDate || '') < String(a.sailDate || a.issueDate || '') ? -1 : 1; });
    var P = U(port);
    var good = rs.filter(function (r) { return !P || U(mode === 'out' ? r.fromPort : r.toPort) === P; }), rest = rs.filter(function (r) { return good.indexOf(r) < 0; });
    var o = function (r) { return '<option value="' + E(r.id) + '"' + (r.id === cur ? ' selected' : '') + '>NDC ' + E(r.ndcNo || '?') + ' · ' + E(U(r.fromPort)) + ' → ' + E(U(r.toPort)) + ' · ' + fd(r.sailDate || r.issueDate) + ((r.docs || []).length ? ' 📎' : '') + '</option>'; };
    return '<option value="">— none —</option>' + (good.length ? '<optgroup label="' + (P ? (mode === 'out' ? 'Sailing from ' : 'Sailing to ') + E(P) : 'This vessel') + '">' + good.map(o).join('') + '</optgroup>' : '') + (rest.length ? '<optgroup label="Other NDCs">' + rest.map(o).join('') + '</optgroup>' : '');
  }
  function pcOptions(vid, cur, port) {
    var rs = L('portClearances').filter(function (r) { return !vid || r.vessel === vid; }).sort(function (a, b) { return String(b.sailDate || '') < String(a.sailDate || '') ? -1 : 1; });
    return '<option value="">— none —</option>' + rs.map(function (r) { return '<option value="' + E(r.id) + '"' + (r.id === cur ? ' selected' : '') + '>PC ' + E(r.pcNo || '?') + ' · ' + E(U(r.fromPort)) + ' → ' + E(U(r.toPort)) + ' · ' + fd(r.sailDate) + '</option>'; }).join('');
  }
  window.twPcEdit = function (id, preset) {
    var r = id ? byId(id) : Object.assign({ vessel: ST.vessel || '', arrival: td() }, preset || {}); if (!r) return;
    var c = cfg(), old = $i('pc-ed'); if (old) old.remove();
    var vs = L('vessels').map(function (v) { return '<option value="' + E(v.id) + '"' + (v.id === r.vessel ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('');
    var sel = function (idn, opts, cur) { if (cur && opts.indexOf(cur) < 0) opts = opts.concat([cur]); return '<select class="fi" id="' + idn + '"><option value="">—</option>' + opts.map(function (o) { return '<option' + (o === cur ? ' selected' : '') + '>' + E(o) + '</option>'; }).join('') + '</select>'; };
    var inp = function (idn, v, t, ph) { return '<input class="fi" id="' + idn + '" type="' + (t || 'text') + '" value="' + E(v || '') + '"' + (ph ? ' placeholder="' + E(ph) + '"' : '') + (t === 'text' || !t ? ' list="pc-ports"' : '') + '>'; };
    var fg = function (l, x, full) { return '<div class="fg"' + (full ? ' style="grid-column:1/-1"' : '') + '><label class="fl">' + l + '</label>' + x + '</div>'; };
    var m = document.createElement('div'); m.id = 'pc-ed'; m.className = 'overlay on'; m.style.zIndex = 10050;
    m.innerHTML = '<div class="modal" style="max-width:780px;max-height:92vh;display:flex;flex-direction:column"><div class="modal-title">⚓ ' + (id ? 'Edit' : 'New') + ' port call</div>'
      + '<div class="modal-sub">Pick the sailing NDC and the sailing date and next port fill in by themselves.</div>'
      + '<div style="overflow-y:auto;flex:1;min-height:0;padding:4px 2px"><datalist id="pc-ports">' + portNames().map(function (p) { return '<option value="' + E(p) + '">'; }).join('') + '</datalist>'
      + '<div class="pc-g">'
      + fg('Vessel <span class="req">*</span>', '<select class="fi" id="pc-vessel" onchange="twPcRefill()"><option value="">— select —</option>' + vs + '</select>')
      + fg('Port <span class="req">*</span>', '<input class="fi" id="pc-port" list="pc-ports" value="' + E(U(r.port)) + '" placeholder="e.g. SIKKA" onchange="this.value=this.value.toUpperCase().replace(/\\s+PORT$/,\'\');twPcRefill()">')
      + fg('Arrived on <span class="req">*</span>', '<div class="pc-dt">' + inp('pc-arr', arrOf(r), 'date') + inp('pc-arrt', r.arrTime, 'time') + '</div>' + (r.arrEst ? '<label class="pc-chk"><input type="checkbox" id="pc-arrest" checked> date not confirmed yet</label>' : ''))
      + fg('Sailed on <small style="color:var(--t3)">(blank = still in port)</small>', '<div class="pc-dt">' + inp('pc-dep', r.departure, 'date') + inp('pc-dept', r.depTime, 'time') + '</div>')
      + fg('At', sel('pc-at', c.at, r.at)) + fg('Berth / anchorage name', '<input class="fi" id="pc-berth" value="' + E(r.berth || '') + '" placeholder="e.g. Jetty 3, Inner anchorage">')
      + fg('Purpose', sel('pc-purpose', c.purposes, r.purpose)) + fg('Went there on charter?', '<select class="fi" id="pc-onch" onchange="twPcCh()"><option value="">—</option><option value="yes"' + (onCh(r) === 'yes' ? ' selected' : '') + '>🤝 Yes — on charter</option><option value="no"' + (onCh(r) === 'no' ? ' selected' : '') + '>🏠 No — our own work</option></select>')
      + fg('Charterer', '<input class="fi" id="pc-charterer" list="pc-chs" value="' + E(r.charterer || '') + '" placeholder="Pick or type the charterer"><datalist id="pc-chs">' + charterers().map(function (x) { return '<option value="' + E(x) + '">'; }).join('') + '</datalist>') + fg('Work / job', '<input class="fi" id="pc-job" value="' + E(r.job || '') + '" placeholder="e.g. AFCONS site support">')
      + fg('Came from (last port)', inp('pc-last', U(r.lastPort))) + fg('Sailing to (next port)', inp('pc-next', U(r.nextPort)))
      + fg('Sailing NDC (issued at this port)', '<select class="fi" id="pc-ndcout" onchange="twPcNdcPick()">' + ndcOptions(r.vessel, r.ndcOut, 'out', r.port) + '</select>')
      + fg('Arrived on NDC (from the last port)', '<select class="fi" id="pc-ndcin" onchange="twPcNdcPick(1)">' + ndcOptions(r.vessel, r.ndcIn, 'in', r.port) + '</select>')
      + fg('Port clearance (customs)', '<select class="fi" id="pc-pc">' + pcOptions(r.vessel, r.pcOut, r.port) + '</select>')
      + fg('Agent', '<input class="fi" id="pc-agent" value="' + E(r.agent || '') + '">')
      + fg('Port dues paid (₹)', '<input class="fi" id="pc-dues" type="number" min="0" value="' + E(r.dues || '') + '">') + fg('Master on board', '<input class="fi" id="pc-master" value="' + E(r.master || '') + '">')
      + fg('Upload NDC copy <small style="color:var(--t3)">(if it is not in the NDC register)</small>', '<input class="fi fi-file" type="file" id="pc-f-ndc" accept=".pdf,.jpg,.jpeg,.png" multiple>', 1)
      + fg('Other papers (port dues receipt, estimate, clearance…)', '<input class="fi fi-file" type="file" id="pc-f-oth" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx" multiple>' + ((r.docs || []).length ? '<div style="font-size:11px;margin-top:4px">' + r.docs.map(function (d, k) { return '📎 ' + E(d.label + ': ' + d.name) + ' <a href="#" onclick="event.preventDefault();twPcDocDel(\'' + r.id + '\',' + k + ')" style="color:var(--err)">remove</a>'; }).join(' · ') + '</div>' : ''), 1)
      + fg('Remarks', '<textarea class="fi" id="pc-rem" rows="2">' + E(r.remarks || '') + '</textarea>', 1)
      + '</div></div><div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'pc-ed\').remove()">Cancel</button><button class="btn btn-primary" id="pc-save" onclick="twPcSave(\'' + (id || '') + '\')">💾 Save</button></div></div>';
    document.body.appendChild(m);
    if (!id && !r.charterer) { var chx = typeof twCharterOf === 'function' && r.vessel ? twCharterOf(r.vessel) : null; if (chx && chx.charterer) { $i('pc-charterer').value = chx.charterer; $i('pc-onch').value = 'yes'; } }
    twPcCh(); emptyNote();
  };
  window.twPcRefill = function () {
    var v = ($i('pc-vessel') || {}).value, p = ($i('pc-port') || {}).value;
    var o = $i('pc-ndcout'), i = $i('pc-ndcin'), c = $i('pc-pc');
    if (o) o.innerHTML = ndcOptions(v, o.value, 'out', p); if (i) i.innerHTML = ndcOptions(v, i.value, 'in', p); if (c) c.innerHTML = pcOptions(v, c.value, p); emptyNote();
    var chx = typeof twCharterOf === 'function' && v ? twCharterOf(v) : null, ce = $i('pc-charterer'); if (chx && chx.charterer && ce && !ce.value) { ce.value = chx.charterer; $i('pc-onch').value = 'yes'; twPcCh(); }
    /* came from: the last call of this vessel */
    var last = $i('pc-last'); if (last && !last.value && v) { var s = sorted(list().filter(function (r) { return r.vessel === v; })); if (s.length) last.value = U(s[s.length - 1].port); }
  };
  function onCh(r) { return r.onCharter || (r.charterer ? 'yes' : /charter/i.test(r.purpose || '') ? 'yes' : ''); }
  function charterers() {
    var n = {}; list().forEach(function (r) { if (r.charterer) n[U(r.charterer)] = 1; }); L('vesselPOs').forEach(function (p) { if (p.charter) n[U(p.charter)] = 1; }); L('voyages').forEach(function (v) { if (v.charter) n[U(v.charter)] = 1; });
    try { if (typeof twCharterOf === 'function') L('vessels').forEach(function (v) { var c = twCharterOf(v.id); if (c && c.charterer) n[U(c.charterer)] = 1; (c && c.history || []).forEach(function (x) { if (x.charterer) n[U(x.charterer)] = 1; }); }); } catch (e) {}
    return Object.keys(n).sort();
  }
  window.twPcCh = function () { var v = ($i('pc-onch') || {}).value, f = $i('pc-charterer'); if (!f) return; var fg = f.closest('.fg'); if (fg) fg.style.display = v === 'no' ? 'none' : ''; };
  /* the dropdowns say why they are empty and how to fill them */
  function emptyNote() {
    [['pc-ndcout', 'No NDC issued at this port is in the NDC register yet. Add it there, or upload the NDC copy below.'], ['pc-ndcin', 'No NDC for this vessel is in the NDC register yet.'], ['pc-pc', 'No customs port clearance is in the register yet — leave it as none, or upload the paper below.']].forEach(function (x) {
      var s = $i(x[0]); if (!s) return; var fg = s.closest('.fg'), n = fg && fg.querySelector('.pc-emp'), empty = s.options.length <= 1;
      s.options[0].text = empty ? '— nothing recorded yet —' : '— none —';
      if (empty && !n && fg) fg.insertAdjacentHTML('beforeend', '<div class="pc-emp">' + x[1] + '</div>'); else if (!empty && n) n.remove();
    });
  }
  window.twPcNdcPick = function (inb) {
    var r = ndc(($i(inb ? 'pc-ndcin' : 'pc-ndcout') || {}).value); if (!r) return;
    var set = function (id, v) { var e = $i(id); if (e && v && (!e.value || ((id === 'pc-arr' || id === 'pc-dep') && e.value === td()))) e.value = v; };
    if (!$i('pc-vessel').value) $i('pc-vessel').value = r.vessel;
    if (inb) { set('pc-port', U(r.toPort)); set('pc-last', U(r.fromPort)); set('pc-arr', r.sailDate); }
    else { set('pc-port', U(r.fromPort)); set('pc-next', U(r.toPort)); set('pc-dep', r.sailDate); set('pc-master', r.master); }
  };
  window.twPcDocDel = function (id, k) { var r = byId(id); if (!r || !confirm('Remove this paper from the port call?')) return; r.docs.splice(k, 1); save(); twPcEdit(id); };
  window.twPcSave = function (id) {
    var g = function (k) { var e = $i('pc-' + k); return e ? String(e.value || '').trim() : ''; };
    var rec = { vessel: g('vessel'), port: U(g('port')), arrival: g('arr'), arrTime: g('arrt'), departure: g('dep'), depTime: g('dept'), at: g('at'), berth: g('berth'), purpose: g('purpose'), charterer: g('onch') === 'no' ? '' : U(g('charterer')), onCharter: g('onch'), job: g('job'),
      lastPort: U(g('last')), nextPort: U(g('next')), ndcOut: g('ndcout'), ndcIn: g('ndcin'), pcOut: g('pc'), agent: g('agent'), dues: g('dues'), master: g('master'), remarks: g('rem') };
    rec.arrEst = !!($i('pc-arrest') && $i('pc-arrest').checked);
    var old0 = id ? byId(id) : null; if (rec.arrEst && old0 && (rec.arrTime && rec.arrTime !== (old0.arrTime || '') || rec.arrival !== arrOf(old0))) rec.arrEst = false;
    if (rec.onCharter === 'yes' && !rec.charterer) { uiAlert('It went on charter — please pick or type the charterer.'); return; }
    if (rec.ndcOut && rec.ndcOut === rec.ndcIn) { var nn = ndc(rec.ndcOut) || {}; uiAlert('The same NDC is picked as both the sailing NDC and the arrival NDC.\n\nNDC ' + (nn.ndcNo || '') + ' is ' + U(nn.fromPort) + ' → ' + U(nn.toPort) + ': it is the ' + (U(nn.toPort) === rec.port ? 'ARRIVAL NDC for ' + rec.port + ' — set “Sailing NDC” to none until the tug leaves ' + rec.port : 'SAILING NDC from ' + U(nn.fromPort)) + '.'); return; }
    var miss = []; if (!rec.vessel) miss.push('Vessel'); if (!rec.port) miss.push('Port'); if (!rec.arrival) miss.push('Arrived on');
    if (miss.length) { uiAlert('Please fill in:\n\n• ' + miss.join('\n• ')); return; }
    if (rec.departure && rec.departure < rec.arrival) { uiAlert('The sailing date is before the arrival date.'); return; }
    var files = [];
    [['ndc', 'NDC copy'], ['oth', 'Paper']].forEach(function (x) { var e = $i('pc-f-' + x[0]); [].slice.call((e && e.files) || []).forEach(function (f) { files.push({ file: f, key: x[0] === 'ndc' ? 'ndc' : 'other', label: x[0] === 'ndc' ? 'NDC copy' : f.name.replace(/\.[^.]+$/, '') }); }); });
    var b = $i('pc-save'); if (b) { b.disabled = true; b.textContent = files.length ? 'Uploading ' + files.length + ' file(s)…' : 'Saving…'; }
    var done = function (up) {
      var cur = id ? byId(id) : null, isNew = !cur;
      var r = cur || { id: newId(), docs: [], _created: new Date().toISOString(), _createdBy: me() };
      Object.assign(r, rec); r.docs = (r.docs || []).concat(up || []); r._by = me(); r._ts = new Date().toISOString(); delete r.auto;
      if (isNew) list().push(r);
      save();
      try { audit((isNew ? 'Port call added: ' : 'Port call updated: ') + vn(r.vessel) + ' at ' + r.port + ' ' + r.arrival + (r.departure ? ' → ' + r.departure : ''), 'var(--accent)'); } catch (e) {}
      var m = $i('pc-ed'); if (m) m.remove(); twRenderPortCalls(); toast('Port call saved ✓', 'var(--ok)');
    };
    if (files.length && typeof twUploadMany === 'function') twUploadMany(files, 'port-calls/' + rec.vessel, done); else done([]);
  };
  window.twPcSail = function (id) {
    var r = byId(id); if (!r) return;
    var o = L('ndcRecords').filter(function (n) { return n.vessel === r.vessel && U(n.fromPort) === U(r.port) && (n.sailDate || '') >= arrOf(r); }).sort(function (a, b) { return a.sailDate < b.sailDate ? -1 : 1; })[0];
    twPcEdit(id);
    setTimeout(function () { var d = $i('pc-dep'); if (o) { $i('pc-ndcout').value = o.id; twPcNdcPick(); } else if (d && !d.value) d.value = td(); if (d) d.focus(); }, 30);
  };
  window.twPcDel = function (id) {
    var l = list(), i = -1; l.forEach(function (x, j) { if (x.id === id) i = j; }); if (i < 0) return;
    if (typeof delItem === 'function') delItem(DB[COL], i, twRenderPortCalls, 'Port call — ' + vn(l[i].vessel) + ' at ' + l[i].port + ' ' + fd(arrOf(l[i])));
    else if (confirm('Delete this port call?')) { l.splice(i, 1); save(); twRenderPortCalls(); }
  };
  window.twPcLists = function () {
    var c = cfg(), old = $i('pc-ls'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'pc-ls'; m.className = 'overlay on'; m.style.zIndex = 10060;
    m.innerHTML = '<div class="modal" style="max-width:560px"><div class="modal-title">⚙️ Port call lists</div><div class="modal-sub">One per line. Used in the Purpose and At boxes.</div>'
      + '<div class="pc-g"><div class="fg"><label class="fl">Purpose</label><textarea class="fi" id="pc-l-p" rows="12">' + E(c.purposes.join('\n')) + '</textarea></div><div class="fg"><label class="fl">At</label><textarea class="fi" id="pc-l-a" rows="12">' + E(c.at.join('\n')) + '</textarea></div></div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'pc-ls\').remove()">Cancel</button><button class="btn btn-primary" onclick="twPcListsSave()">💾 Save</button></div></div>';
    document.body.appendChild(m);
  };
  window.twPcListsSave = function () {
    var c = cfg(), sp = function (id) { return $i(id).value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); };
    c.purposes = sp('pc-l-p'); c.at = sp('pc-l-a'); save(); $i('pc-ls').remove(); toast('Lists saved ✓', 'var(--ok)');
  };

  /* ───────────── build from NDCs ───────────── */
  function buildFromNdc(dry) {
    var have = list(), out = [];
    var usedOut = {}, usedIn = {}; have.forEach(function (r) { if (r.ndcOut) usedOut[r.ndcOut] = 1; if (r.ndcIn) usedIn[r.ndcIn] = 1; });
    var byV = {}; L('ndcRecords').forEach(function (n) { if (n.vessel && n.sailDate && n.fromPort && n.toPort) (byV[n.vessel] = byV[n.vessel] || []).push(n); });
    Object.keys(byV).forEach(function (v) {
      var s = byV[v].sort(function (a, b) { return a.sailDate < b.sailDate ? -1 : a.sailDate > b.sailDate ? 1 : 0; });
      s.forEach(function (n, i) {
        var prev = s[i - 1], next = s[i + 1];
        /* the call this NDC sails FROM */
        if (!usedOut[n.id]) {
          var cameOn = prev && U(prev.toPort) === U(n.fromPort) ? prev : null;
          var ex = have.filter(function (r) { return r.vessel === v && U(r.port) === U(n.fromPort) && !r.ndcOut && arrOf(r) <= n.sailDate && (!r.departure || r.departure >= n.sailDate); })[0];
          if (ex) out.push({ kind: 'link', id: ex.id, ndcOut: n.id, departure: ex.departure || n.sailDate, nextPort: U(n.toPort), text: 'Add sailing NDC ' + (n.ndcNo || '') + ' to the call at ' + U(n.fromPort) + ' (sailed ' + fd(n.sailDate) + ')', v: v });
          else if (cameOn && !usedIn[cameOn.id])
            out.push({ kind: 'new', rec: { vessel: v, port: U(n.fromPort), arrival: cameOn ? cameOn.sailDate : n.sailDate, arrEst: 1, departure: n.sailDate, ndcOut: n.id, ndcIn: cameOn ? cameOn.id : '', lastPort: cameOn ? U(cameOn.fromPort) : '', nextPort: U(n.toPort), master: n.master || '', purpose: '', auto: 1 },
              text: 'Call at ' + U(n.fromPort) + ': ' + (cameOn ? 'arrived ≈ ' + fd(cameOn.sailDate) + ' on NDC ' + (cameOn.ndcNo || '') + ', ' : '') + 'sailed ' + fd(n.sailDate) + ' on NDC ' + (n.ndcNo || '') + ' → ' + U(n.toPort), v: v });
        }
        /* arrival at the last destination (no NDC out of it yet) */
        if (!next || U(next.fromPort) !== U(n.toPort)) {
          if (!usedIn[n.id] && !have.some(function (r) { return r.vessel === v && r.ndcIn === n.id; })) {
            var ex2 = have.filter(function (r) { return r.vessel === v && U(r.port) === U(n.toPort) && !r.ndcIn && arrOf(r) >= n.sailDate; })[0];
            if (ex2) out.push({ kind: 'link', id: ex2.id, ndcIn: n.id, text: 'Add arrival NDC ' + (n.ndcNo || '') + ' to the call at ' + U(n.toPort), v: v });
            else out.push({ kind: 'new', rec: { vessel: v, port: U(n.toPort), arrival: n.sailDate, arrEst: 1, departure: '', ndcIn: n.id, lastPort: U(n.fromPort), lastDep: n.sailDate, master: n.master || '', auto: 1 },
              text: 'Call at ' + U(n.toPort) + ': arrived ≈ ' + fd(n.sailDate) + ' on NDC ' + (n.ndcNo || '') + ' from ' + U(n.fromPort) + ' — still in port', v: v });
          }
        }
      });
    });
    return out;
  }
  /* one trip saved as two entries: a guessed call at the port it left (arrival ≈ the sailing day, nothing else filled)
     + the real call at the port it arrived. Join them: the arrival keeps everything, the guess goes. */
  function splitPairs() {
    var out = [];
    list().forEach(function (st) {
      if (!st || !st.ndcOut || st.purpose || st.charterer || st.agent || st.dues || (st.docs || []).length || st.remarks) return;
      if (!(st.arrEst && arrOf(st) === st.departure)) return;
      if (list().some(function (r) { return r !== st && r.vessel === st.vessel && r.ndcOut && r.ndcOut === st.ndcIn; })) return;
      var nx = list().filter(function (r) { return r !== st && r.vessel === st.vessel && (r.ndcIn === st.ndcOut || r.ndcOut === st.ndcOut) && U(r.port) !== U(st.port); })[0];
      if (nx) out.push([st, nx]);
    });
    return out;
  }
  window.twPcJoin = function () {
    var P = splitPairs(); if (!P.length) return toast('Nothing to join ✓', 'var(--ok)');
    if (!confirm(P.map(function (p) { return vn(p[0].vessel) + ': ' + U(p[0].port) + ' → ' + U(p[1].port); }).join('\n') + '\n\nJoin each trip into one entry? The guessed entry at the port it left is removed; the arrival entry keeps “came from … sailed on …” and the NDC.')) return;
    P.forEach(function (p) {
      var st = p[0], nx = p[1];
      if (nx.ndcOut === st.ndcOut) { nx.ndcIn = nx.ndcIn || st.ndcOut; nx.ndcOut = ''; }
      if (nx.ndcOut && nx.ndcOut === nx.ndcIn) nx.ndcOut = '';
      nx.ndcIn = nx.ndcIn || st.ndcOut; nx.lastPort = nx.lastPort || U(st.port); nx.lastDep = nx.lastDep || st.departure; if (!nx.master && st.master) nx.master = st.master;
      DB[COL] = list().filter(function (r) { return r !== st; });
    });
    save(); try { audit('Port call register: ' + P.length + ' split trip(s) joined into one entry', 'var(--accent)'); } catch (e) {} twRenderPortCalls(); toast('🔗 ' + P.length + ' joined', 'var(--ok)');
  };
  window.twPcBuild = function () {
    var items = buildFromNdc(), old = $i('pc-bd'); if (old) old.remove();
    window.__twPcBuild = items;
    var m = document.createElement('div'); m.id = 'pc-bd'; m.className = 'overlay on'; m.style.zIndex = 10050;
    m.innerHTML = '<div class="modal" style="max-width:760px;max-height:90vh;display:flex;flex-direction:column"><div class="modal-title">⚓ Build from the NDC register</div>'
      + '<div class="modal-sub">Each NDC is a sailing from one port to the next. Arrival dates are taken as the sailing date and marked ≈ until you confirm them.</div>'
      + '<div style="overflow-y:auto;flex:1;min-height:0">' + (items.length ? '<label class="pc-chk" style="margin:4px 0 8px"><input type="checkbox" checked onchange="[].forEach.call(document.querySelectorAll(\'#pc-bd .pc-bi\'),function(c,i){c.checked=this.checked}.bind(this))"> <b>Select all (' + items.length + ')</b></label>'
        + items.map(function (it, i) { return '<label class="pc-brow"><input type="checkbox" class="pc-bi" data-i="' + i + '" checked><span><b>' + E(vn(it.v)) + '</b> — ' + E(it.text) + '</span><em>' + (it.kind === 'new' ? 'new' : 'link') + '</em></label>'; }).join('')
        : '<div class="empty">Everything in the NDC register is already here ✓</div>') + '</div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'pc-bd\').remove()">Close</button>' + (items.length ? '<button class="btn btn-primary" onclick="twPcBuildGo()">＋ Add the ticked ones</button>' : '') + '</div></div>';
    document.body.appendChild(m);
  };
  window.twPcBuildGo = function () {
    var items = window.__twPcBuild || [], n = 0;
    [].forEach.call(document.querySelectorAll('#pc-bd .pc-bi'), function (c) {
      if (!c.checked) return; var it = items[+c.getAttribute('data-i')]; if (!it) return;
      if (it.kind === 'new') { list().push(Object.assign({ id: newId(), docs: [], _created: new Date().toISOString(), _createdBy: me() + ' (from NDC)' }, it.rec)); n++; }
      else { var r = byId(it.id); if (!r) return; ['ndcOut', 'ndcIn', 'departure', 'nextPort'].forEach(function (k) { if (it[k] && !r[k]) r[k] = it[k]; }); n++; }
    });
    save(); try { audit('Port call register: ' + n + ' entr' + (n === 1 ? 'y' : 'ies') + ' built from the NDC register', 'var(--accent)'); } catch (e) {}
    $i('pc-bd').remove(); twRenderPortCalls(); toast(n + ' added ✓ — check the ≈ arrival dates', 'var(--ok)');
  };

  /* ───────────── report from → to ───────────── */
  window.twPcReport = function (oneId) {
    if (oneId) return printReport({ ids: [oneId], ndc: 1, pc: 1, docs: 1 });
    var old = $i('pc-rp'); if (old) old.remove();
    var vs = L('vessels').map(function (v) { return '<label class="pc-chk"><input type="checkbox" class="pc-rv" value="' + E(v.id) + '"' + (!ST.vessel || ST.vessel === v.id ? ' checked' : '') + '> ' + E(v.name) + '</label>'; }).join('');
    var m = document.createElement('div'); m.id = 'pc-rp'; m.className = 'overlay on'; m.style.zIndex = 10050;
    m.innerHTML = '<div class="modal" style="max-width:600px"><div class="modal-title">🖨 Port of call report</div>'
      + '<div class="pc-g"><div class="fg"><label class="fl">From date</label><input class="fi" type="date" id="pc-r-from" value="' + E(ST.from || '') + '"></div><div class="fg"><label class="fl">To date</label><input class="fi" type="date" id="pc-r-to" value="' + E(ST.to || td()) + '"></div>'
      + '<div class="fg" style="grid-column:1/-1"><label class="fl">Vessels</label><div class="pc-vs">' + vs + '</div></div>'
      + '<div class="fg" style="grid-column:1/-1"><label class="fl">Attach behind the list</label><label class="pc-chk"><input type="checkbox" id="pc-r-ndc" checked> NDC copies</label><label class="pc-chk"><input type="checkbox" id="pc-r-pc"> Port clearance copies</label><label class="pc-chk"><input type="checkbox" id="pc-r-docs"> Other papers of each call</label><label class="pc-chk"><input type="checkbox" id="pc-r-split"> Each vessel on its own page</label></div></div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'pc-rp\').remove()">Cancel</button><button class="btn btn-outline" onclick="twPcReportGo(1)">📊 Excel</button><button class="btn btn-primary" onclick="twPcReportGo()">🖨 Print / PDF</button></div></div>';
    document.body.appendChild(m);
  };
  window.twPcReportGo = function (xl) {
    var o = { from: $i('pc-r-from').value, to: $i('pc-r-to').value, vessels: [].map.call(document.querySelectorAll('#pc-rp .pc-rv:checked'), function (c) { return c.value; }), ndc: $i('pc-r-ndc').checked, pc: $i('pc-r-pc').checked, docs: $i('pc-r-docs').checked, split: $i('pc-r-split').checked };
    if (o.from && o.to && o.to < o.from) { uiAlert('"To" date is before "From" date.'); return; }
    if (!o.vessels.length) { uiAlert('Tick at least one vessel.'); return; }
    $i('pc-rp').remove();
    if (xl) excel(o); else printReport(o);
  };
  function pick(o) {
    if (o.ids) return list().filter(function (r) { return o.ids.indexOf(r.id) >= 0; });
    return sorted(list().filter(function (r) {
      if (o.vessels && o.vessels.indexOf(r.vessel) < 0) return false;
      var a = arrOf(r), b = r.departure || td();
      return (!o.from || b >= o.from) && (!o.to || a <= o.to);
    }));
  }
  function company() { var v = (DB.vessels || []).filter(Boolean)[0]; return (DB.companies || []).filter(function (c) { return c && v && c.id === v.company; })[0] || null; }
  function printReport(o) {
    var rs = pick(o); if (!rs.length) { uiAlert('No port calls in this period.'); return; }
    var W = window.TWWF || {}, w = window.open('about:blank#tw-pack', '_blank'); if (!w) { uiAlert('Allow pop-ups for this site to print the report.'); return; }
    try { w.document.write('<p style="font:15px system-ui;padding:30px">⏳ Putting the report together…</p>'); } catch (e) {}
    var title = 'Port of call register' + (o.ids ? ' — ' + vn(rs[0].vessel) + ' at ' + U(rs[0].port) : '') + (o.from || o.to ? ' — ' + (o.from ? fd(o.from) : 'start') + ' to ' + (o.to ? fd(o.to) : 'today') : '');
    var byV = {}; rs.forEach(function (r) { (byV[r.vessel] = byV[r.vessel] || []).push(r); });
    var enc = [], n = 0, encOf = {};
    var addEnc = function (label, d) { if (!d || !d.url) return null; var key = d.url; if (encOf[key]) return encOf[key]; n++; encOf[key] = n; enc.push({ no: n, label: label, d: d }); return n; };
    var refs = {};
    rs.forEach(function (r) {
      var x = refs[r.id] = [];
      if (o.ndc) [['ndcOut', 'Sailing NDC'], ['ndcIn', 'Arrival NDC']].forEach(function (k) { var nd = ndc(r[k[0]]); if (!nd) return; (nd.docs || []).filter(function (d) { return d.key === 'ndcCopy'; }).forEach(function (d) { var e = addEnc('NDC ' + (nd.ndcNo || '') + ' — ' + vn(nd.vessel) + ' — ' + U(nd.fromPort) + ' → ' + U(nd.toPort) + ', ' + fd(nd.sailDate), d); if (e) x.push(e); }); });
      if (o.ndc) (r.docs || []).filter(function (d) { return d.key === 'ndc'; }).forEach(function (d) { var e = addEnc('NDC copy — ' + vn(r.vessel) + ' at ' + U(r.port), d); if (e) x.push(e); });
      if (o.pc) { var p = pcr(r.pcOut); if (p) (p.docs || []).filter(function (d) { return d.key === 'pcCopy'; }).forEach(function (d) { var e = addEnc('Port clearance ' + (p.pcNo || '') + ' — ' + vn(p.vessel), d); if (e) x.push(e); }); }
      if (o.docs) (r.docs || []).filter(function (d) { return d.key !== 'ndc'; }).forEach(function (d) { var e = addEnc((d.label || d.name) + ' — ' + vn(r.vessel) + ' at ' + U(r.port), d); if (e) x.push(e); });
    });
    var co = company();
    var head = function () { try { return co && typeof twLhHeaderHtml === 'function' ? '<div class="lh">' + twLhHeaderHtml(co) + '</div>' : ''; } catch (e) { return ''; } };
    var tbl = function (vid, rows) {
      var tot = rows.reduce(function (s, r) { return s + (days(r) || 0); }, 0);
      return '<p style="margin:10px 0 4px"><b style="font-size:15px">' + E(vn(vid)) + '</b> — ' + rows.length + ' call(s), ' + (Math.round(tot * 10) / 10) + ' days in port</p>'
        + '<table><tr><th>No.</th><th>Port</th><th>Arrived</th><th>Sailed</th><th>Days</th><th>At / berth</th><th>Purpose</th><th>From → Next</th><th>NDC No.</th><th>Encl.</th></tr>'
        + rows.map(function (r, i) {
          var no = ndc(r.ndcOut), ni = ndc(r.ndcIn);
          return '<tr><td>' + (i + 1) + '</td><td><b>' + E(U(r.port)) + '</b></td><td>' + fd(arrOf(r)) + (r.arrTime ? ' ' + E(r.arrTime) : '') + (r.arrEst ? ' ≈' : '') + '</td><td>' + (r.departure ? fd(r.departure) + (r.depTime ? ' ' + E(r.depTime) : '') : 'in port') + '</td><td>' + dTxt(days(r)) + '</td>'
            + '<td>' + E([r.at, r.berth].filter(Boolean).join(', ')) + '</td><td>' + E(r.purpose || '') + (r.charterer ? '<br><small>' + E(r.charterer) + '</small>' : '') + '</td><td>' + E((U(r.lastPort) || '—') + ' → ' + (U(r.nextPort || (no || {}).toPort) || '—')) + '</td>'
            + '<td>' + [no ? 'Sail: ' + E(no.ndcNo || '') : '', ni ? 'Arr: ' + E(ni.ndcNo || '') : ''].filter(Boolean).join('<br>') + (!no && r.departure && !(r.docs || []).some(function (d) { return d.key === 'ndc'; }) ? '<b style="color:#b91c1c">NO NDC</b>' : '') + '</td><td>' + E(refs[r.id].join(', ')) + '</td></tr>';
        }).join('') + '</table>';
    };
    var vids = Object.keys(byV), pages = [];
    var top = '<div class="wf-c"><b style="font-size:16px">PORT OF CALL REGISTER</b><br>' + (o.ids ? '' : 'Period: ' + (o.from ? fd(o.from) : 'from the start') + ' to ' + (o.to ? fd(o.to) : fd(td())) + '<br>') + 'Printed ' + fd(td()) + ' by ' + E(me()) + '</div>';
    if (o.split) vids.forEach(function (v) { pages.push('<div class="pg">' + head() + top + tbl(v, byV[v]) + '</div>'); });
    else pages.push('<div class="pg">' + head() + top + vids.map(function (v) { return tbl(v, byV[v]); }).join('') + (enc.length ? '<p style="margin-top:12px"><b>Enclosures</b></p><table class="idx"><tr><th style="width:9%">No.</th><th>Document</th></tr>' + enc.map(function (e) { return '<tr><td>' + e.no + '</td><td>' + E(e.label) + '</td></tr>'; }).join('') + '</table>' : '') + '</div>');
    var isImg = W.isImg || function (f) { return /^image\//.test(f.type || '') || /\.(png|jpe?g|gif|webp)/i.test(f.name || ''); };
    var isPdf = W.isPdf || function (f) { return /pdf/i.test((f.type || '') + (f.name || '')); };
    enc.reduce(function (pr, e) {
      return pr.then(function () {
        var f = e.d, cap = '<span class="encl">Encl. ' + e.no + ' — ' + E(e.label) + '</span>';
        if (isImg(f)) { pages.push('<div class="pg att">' + cap + '<img src="' + E(String(f.url).split('#')[0]) + '"></div>'); return; }
        if (isPdf(f) && W.pdfImages) return W.pdfImages(f.url).then(function (imgs) {
          if (imgs && imgs.length) imgs.forEach(function (d) { pages.push('<div class="pg att">' + cap + '<img src="' + d + '"></div>'); });
          else pages.push('<div class="pg">' + cap + '<p>Could not be added here — print separately: ' + E(f.name) + '</p></div>');
        });
        pages.push('<div class="pg">' + cap + '<p>Print this file separately: ' + E(f.name) + '</p></div>');
      });
    }, Promise.resolve()).then(function () {
      var css = (W.PACK_CSS || '') + 'table td,table th{font-size:11px;padding:3px 4px}';
      var html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + E(title) + '</title><style>' + css + '</style></head><body><div id="bar"><b>⚓ ' + E(title) + '</b><span style="flex:1"></span><span>' + rs.length + ' call(s) · ' + enc.length + ' enclosure(s)</span><button onclick="print()">🖨 Print / Save as PDF</button></div>' + pages.join('') + '</body></html>';
      try { w.document.open(); w.document.write(html); w.document.close(); } catch (e) {}
      try { audit('Port of call report printed (' + rs.length + ' calls)', 'var(--t3)'); } catch (e) {}
    });
  }
  function excel(o) {
    var rs = pick(o); if (!rs.length) { uiAlert('No port calls in this period.'); return; }
    var hdr = ['Sr.', 'Vessel', 'Port', 'Arrived', 'Arr. time', 'Arrival confirmed', 'Sailed', 'Sail time', 'Days in port', 'At', 'Berth / anchorage', 'Purpose', 'Charterer / job', 'Came from', 'Sailing to', 'Sailing NDC No.', 'NDC date', 'Arrival NDC No.', 'Port clearance No.', 'Agent', 'Port dues (₹)', 'Master', 'Papers', 'Remarks', 'Warnings', 'Entered by'];
    var pr = problems(list());
    var data = rs.map(function (r, i) { var no = ndc(r.ndcOut), ni = ndc(r.ndcIn), p = pcr(r.pcOut), d = days(r);
      return [i + 1, vn(r.vessel), U(r.port), arrOf(r), r.arrTime || '', r.arrEst ? 'No' : 'Yes', r.departure || 'in port', r.depTime || '', d == null ? '' : Math.round(d * 10) / 10, r.at || '', r.berth || '', r.purpose || '', r.charterer || '', U(r.lastPort), U(r.nextPort || (no || {}).toPort), no ? no.ndcNo : '', no ? no.issueDate || no.sailDate : '', ni ? ni.ndcNo : '', p ? p.pcNo : '', r.agent || '', r.dues ? +r.dues : '', r.master || '', (r.docs || []).map(function (x) { return x.label + ': ' + x.name; }).join('; '), r.remarks || '', (pr[r.id] || []).join('; '), r._createdBy || r._by || '']; });
    var t = {}; rs.forEach(function (r) { var k = U(r.port), x = t[k] = t[k] || [0, 0, 0]; x[0]++; x[1] += days(r) || 0; x[2] += +r.dues || 0; });
    var tot = [['Port', 'Calls', 'Days in port', 'Port dues (₹)']].concat(Object.keys(t).sort().map(function (k) { return [k, t[k][0], Math.round(t[k][1] * 10) / 10, t[k][2] || '']; }));
    twExcelDownload([{ name: 'Port calls', rows: [hdr].concat(data) }, { name: 'Totals by port', rows: tot }], 'TugWatch_Port_Calls' + (o.from ? '_' + o.from : '') + (o.to ? '_to_' + o.to : ''));
  }
  window.twPcExcel = function () { excel({ from: ST.from, to: ST.to, vessels: ST.vessel ? [ST.vessel] : L('vessels').map(function (v) { return v.id; }) }); };

  /* ───────────── NDC register: link back ───────────── */
  if (typeof renderRegisterPage === 'function') {
    var oRR = renderRegisterPage;
    renderRegisterPage = window.renderRegisterPage = function (page) {
      var r = oRR.apply(this, arguments);
      if (page === 'ndc') try {
        var hb = document.querySelector('#p-ndc .page-hdr > div:last-child');
        if (hb && !hb.querySelector('.pc-link')) hb.insertAdjacentHTML('afterbegin', '<button class="btn btn-outline btn-sm pc-link" onclick="showPage(\'' + PG + '\')">⚓ Port of Call register' + (pendingFromNdc() ? ' <b class="pc-n">' + pendingFromNdc() + '</b>' : '') + '</button>');
      } catch (e) {}
      return r;
    };
  }

  /* ───────────── menu + page + search ───────────── */
  var addNav = setInterval(function () {
    var dash = $i('p-dashboard'), anchor = document.querySelector('.nav-item[data-page="ndc"]');
    if (!dash || !anchor) return;
    if (!$i('p-' + PG)) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-' + PG; dash.parentNode.appendChild(d); }
    if (!document.querySelector('.nav-item[data-page="' + PG + '"]')) { var n = document.createElement('div'); n.className = 'nav-item'; n.setAttribute('data-page', PG); n.innerHTML = '<span style="width:18px;text-align:center;font-size:14px">⚓</span>Port of Call'; anchor.parentNode.insertBefore(n, anchor.nextSibling); }
    try { PAGE_HOOKS[PG] = 'twRenderPortCalls'; PAGE_TITLES[PG] = 'Port of Call Register'; if (typeof TW_PAGE_COLLECTIONS !== 'undefined') TW_PAGE_COLLECTIONS[PG] = [COL, 'ndcRecords', 'portClearances']; } catch (e) {}
    try { if (typeof ALWAYS_VISIBLE_PAGES !== 'undefined' && ALWAYS_VISIBLE_PAGES.indexOf('ndc') >= 0 && ALWAYS_VISIBLE_PAGES.indexOf(PG) < 0) ALWAYS_VISIBLE_PAGES.push(PG); } catch (e) {}
    try { if (typeof SYSTEM_SEARCH_PAGES !== 'undefined' && !SYSTEM_SEARCH_PAGES.some(function (p) { return p && p.page === PG; })) SYSTEM_SEARCH_PAGES.push({ name: 'Port of Call Register', keywords: 'port of call calls arrival departure arrived sailed anchorage berth ndc where is vessel timeline port days dues', icon: '⚓', page: PG, sub: 'Every port each vessel called at, with the NDC' }); } catch (e) {}
    try { if (typeof TW_SEARCH_EXTRA !== 'undefined' && !TW_SEARCH_EXTRA.some(function (e) { return e[0] === COL; })) TW_SEARCH_EXTRA.push([COL, PG, '⚓', 'Port call', function (r) { return [vn(r.vessel) + ' at ' + U(r.port), fd(arrOf(r)) + ' → ' + (r.departure ? fd(r.departure) : 'in port')]; }]); } catch (e) {}
    clearInterval(addNav);
  }, 700);
  var lastSig = '';
  TWUI.ensure('port-calls-refresh', function () { var p = $i('p-' + PG); if (!p || !p.classList.contains('on') || document.querySelector('#pc-ed,#pc-bd,#pc-rp,#pc-ls') || document.activeElement && /pc-q/.test(document.activeElement.id || '')) return; var s = JSON.stringify(DB[COL] || []).length + '|' + (DB.ndcRecords || []).length; if (s !== lastSig) { var first = !lastSig; lastSig = s; if (!first) twRenderPortCalls(); } });

  var st = document.createElement('style');
  st.textContent = '.pc-hb{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.pc-n{display:inline-block;background:var(--err,#dc2626);color:#fff;border-radius:999px;padding:0 6px;font-size:10.5px;margin-left:3px}'
    + '.pc-now{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px;margin:0 0 10px}.pc-now>div{background:var(--s1,#fff);border:1px solid var(--b1,#eef0f3);border-radius:12px;padding:8px 12px;font-size:12.5px}.pc-now i{display:block;font-style:normal;font-weight:800;font-size:13px;margin-bottom:2px}.pc-now span{color:var(--t3)}'
    + '.pc-tip{background:#fff7ed;border:1px solid #fed7aa;border-radius:12px;padding:8px 12px;font-size:12.5px;margin:0 0 10px;color:#9a3412}.pc-tip a{font-weight:800}'
    + '.pc-f{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 10px}.pc-f .fi{width:auto}.pc-f label{display:flex;gap:6px;align-items:center;font-size:12px;color:var(--t3)}.pc-cnt{font-size:12px;color:var(--t3)}'
    + '.pc-tabs{display:flex;gap:6px;margin:0 0 10px;flex-wrap:wrap}.pc-tabs button{border:1px solid var(--b2);background:var(--s1,#fff);border-radius:999px;padding:5px 12px;font-size:12.5px;font-weight:700;cursor:pointer;color:inherit}.pc-tabs button.on{background:var(--accent,#2563eb);color:#fff;border-color:transparent}'
    + '.pc-t{width:100%;border-collapse:collapse}.pc-t th,.pc-t td{padding:8px 10px;border-bottom:1px solid var(--b1,#eef0f3);font-size:12.5px;text-align:left;vertical-align:top}.pc-t small{display:block;color:var(--t3);font-size:11px}.pc-t tr.pc-w td{background:#fffbeb}'
    + '.pc-emp{font-size:11px;color:var(--t3);margin-top:4px}.pc-chb{color:#15803d;font-weight:700}.pc-open{font-weight:800;color:#15803d}.pc-est{color:#b45309;font-weight:800;cursor:help}.pc-docs a{font-size:12px;white-space:nowrap}.pc-docs a.pc-in{color:var(--t3)}.pc-wt{margin-top:4px;font-size:11px;color:#b45309;font-weight:700}'
    + '.pc-empty{text-align:center;padding:40px 20px;border:2px dashed var(--b2,#e5e7eb);border-radius:18px;color:var(--t3)}.pc-empty b{color:var(--t1)}.pc-empty>b:first-of-type{display:block;font-size:16px;margin:6px 0}'
    + '.pc-g{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}.pc-dt{display:grid;grid-template-columns:1fr 110px;gap:6px}.pc-chk{display:inline-flex;gap:6px;align-items:center;font-size:12.5px;margin:4px 12px 0 0;cursor:pointer}.pc-vs{display:flex;flex-wrap:wrap}'
    + '.pc-brow{display:grid;grid-template-columns:auto 1fr auto;gap:8px;align-items:center;padding:7px 4px;border-bottom:1px solid var(--b1,#eef0f3);font-size:12.5px;cursor:pointer}.pc-brow em{font-style:normal;font-size:10.5px;font-weight:800;background:var(--s2,#f1f5f9);border-radius:999px;padding:2px 8px}'
    + '.pc-tl{padding:12px 14px}.pc-tl-h{display:flex;justify-content:space-between;font-size:11px;color:var(--t3);margin:0 0 6px 130px}.pc-tl-r{display:grid;grid-template-columns:120px 1fr;gap:10px;align-items:center;margin:0 0 6px}.pc-tl-v{font-size:12.5px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.pc-tl-bar{position:relative;height:26px;background:var(--s2,#f1f5f9);border-radius:6px;overflow:hidden}.pc-tl-bar i{position:absolute;top:2px;bottom:2px;border-radius:4px;cursor:pointer;overflow:hidden}.pc-tl-bar i span{color:#fff;font-size:10px;font-weight:800;padding:0 4px;line-height:22px;white-space:nowrap}'
    + '.pc-leg{display:flex;flex-wrap:wrap;gap:12px;margin-top:10px;font-size:11.5px}.pc-leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px;vertical-align:-1px}.pc-sh{width:120px;height:8px;background:var(--s2,#f1f5f9);border-radius:6px;overflow:hidden}.pc-sh i{display:block;height:100%}'
    + '@media(max-width:700px){#p-port-calls .pc-hb{flex-wrap:wrap!important;overflow:visible!important;white-space:normal!important}#p-port-calls .page-hdr>div{min-width:0;max-width:100%}.pc-g{grid-template-columns:1fr}.pc-tl-r{grid-template-columns:80px 1fr}.pc-tl-h{margin-left:90px}}';
  document.head.appendChild(st);
  window.TWPC = { list: list, problems: problems, whereNow: whereNow, buildFromNdc: buildFromNdc, days: days };
})();
