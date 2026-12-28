/* ═══════════════════════════════════════════════════════════════════════
   9.99.56 — five fixes from the office
   1 🔔 Alerts: a filter bar that stays on screen while you scroll —
        search, show, vessel, type, and SORT (most overdue first, latest
        first = descending, vessel A–Z, name A–Z, type).
   2 👷 Hiring: 📊 Excel of every candidate with all details (and the
        "📁 Keep on file" decision added in 01-05 / index.html).
   3 🚢 Rename a vessel → shows everywhere at once: every saved copy of the
        old name in a vessel field is updated, certificate / document titles
        that contain the old name are offered for renaming, and every list,
        count and the ticker redraw immediately.
   4 📜 New certificate or policy replacing an expired one → the old one
        moves to "📁 Previous versions": it is kept (never deleted), stops
        raising alerts and leaves the main list. A check finds old ones that
        were already replaced before this version.
   5 🧭 The logo fills its tile exactly (sidebar, sign-in, loading screen).
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function fd(d) { try { return d ? fmtDate(d) : '—'; } catch (e) { return d || '—'; } }
  function vn(id) { try { return vname(id); } catch (e) { return id; } }
  function boss() { return !!(window.CU && /master|admin/.test(CU.role || '')); }
  function bump() { window.__twDataRev = (window.__twDataRev || 0) + 1; try { if (window.TWBus) TWBus.emit('data'); } catch (e) {} }
  function redraw() {
    try { var p = document.querySelector('.page.on'); var id = p && p.id.replace(/^p-/, ''); if (id && typeof showPage === 'function') showPage(id); } catch (e) {}
    ['renderLiveTickerBar', 'updateBadges', 'renderVessels'].forEach(function (f) { try { if (typeof window[f] === 'function') window[f](); } catch (e) {} });
  }

  /* ═══════════════ 4 · replaced certificates ═══════════════ */
  function isRep(c) { return !!(c && c.replaced && c.replaced.by); }
  window.twCertReplaced = isRep;
  function certKey(c) {
    var v = (window.DB && DB.vessels || []).filter(function (x) { return x && x.id === c.vessel; })[0], n = String(c.name || '').toUpperCase();
    if (v && v.name) n = n.split(String(v.name).toUpperCase()).join(' ');
    (c.__oldNames || []).forEach(function (o) { n = n.split(String(o).toUpperCase()).join(' '); });
    n = n.replace(/\b(19|20)\d\d(-\d\d)?\b/g, ' ').replace(/\b(M\.?\s?T|M\.?\s?L|M\.?\s?V|TUG)\b\.?/g, ' ').replace(/\b(CERT|CERTIFICATE|EXPIRES|NEW|RENEWED|RENEWAL|COPY)\b/g, ' ').replace(/[^A-Z0-9]+/g, ' ').trim();
    return (c.vessel || '') + '|' + n;
  }
  function dupesOf(nc) {
    var k = certKey(nc);
    return (DB.certs || []).filter(function (c) { return c && c !== nc && c.id !== nc.id && !isRep(c) && c.expiry && nc.expiry && String(c.expiry) < String(nc.expiry) && certKey(c) === k; });
  }
  function retire(old, nw, how) {
    old.replaced = { by: nw.id, on: td(), user: window.CU ? CU.name : '', how: how || 'new entry' };
    nw.history = nw.history || [];
    if (!nw.history.some(function (h) { return h.fromId === old.id; }))
      nw.history.push({ fromId: old.id, name: old.name, issue: old.issue, expiry: old.expiry, fileData: old.fileData, file: old.file, extraFiles: old.extraFiles || [], certNo: old.certNo || '', archivedAt: new Date().toISOString(), by: window.CU ? CU.name : '' });
  }
  /* after a save: any NEW certificate that renews an older one? ask once */
  var seen = null, asked = {};
  function checkNew() {
    var C = (window.DB && DB.certs) || []; if (!seen) { seen = {}; C.forEach(function (c) { if (c && c.id) seen[c.id] = 1; }); return; }
    var fresh = C.filter(function (c) { return c && c.id && !seen[c.id]; }); fresh.forEach(function (c) { seen[c.id] = 1; });
    fresh.forEach(function (nc) {
      if (asked[nc.id] || !nc.expiry) return; var d = dupesOf(nc); if (!d.length) return; asked[nc.id] = 1;
      setTimeout(function () { askReplace(nc, d); }, 400);
    });
  }
  function askReplace(nc, olds) {
    var o = $i('tw-rep'); if (o) o.remove(); o = document.createElement('div'); o.id = 'tw-rep'; o.className = 'overlay on'; o.style.zIndex = 10080;
    o.innerHTML = '<div class="modal" style="max-width:520px"><div class="modal-title">📜 Is this the renewal?</div><div class="modal-sub"><b>' + E(nc.name) + '</b> · ' + E(vn(nc.vessel)) + ' · valid to ' + fd(nc.expiry) + '</div>'
      + '<div style="font-size:13px;margin:10px 0 6px">It looks like it replaces:</div>' + olds.map(function (c) { return '<label style="display:flex;gap:8px;align-items:center;padding:6px 0"><input type="checkbox" class="tw-rep-c" value="' + E(c.id) + '" checked> <span><b>' + E(c.name) + '</b> — expired ' + fd(c.expiry) + '</span></label>'; }).join('')
      + '<div style="font-size:12px;color:var(--t3);margin-top:8px">The old one is <b>kept</b> under 📁 Previous versions (with its file), stops raising alerts and leaves the main list.</div>'
      + '<div class="modal-footer"><button class="btn btn-outline" onclick="document.getElementById(\'tw-rep\').remove()">No, they are different</button><button class="btn btn-primary" onclick="twRepDo(\'' + E(nc.id) + '\')">📁 Yes — move the old one to Previous versions</button></div></div>';
    document.body.appendChild(o);
  }
  window.twRepDo = function (nid) {
    var nc = (DB.certs || []).filter(function (c) { return c && c.id === nid; })[0]; if (!nc) return;
    var ids = [].map.call(document.querySelectorAll('#tw-rep .tw-rep-c:checked'), function (x) { return x.value; });
    (DB.certs || []).forEach(function (c) { if (c && ids.indexOf(c.id) >= 0) retire(c, nc, 'renewed by a new entry'); });
    var m = $i('tw-rep'); if (m) m.remove();
    try { saveDB(); audit('Old certificate moved to previous versions: ' + ids.length + ' — replaced by ' + nc.name + ' (' + vn(nc.vessel) + ')', 'var(--accent)'); toast('📁 Moved to Previous versions', 'var(--ok)'); } catch (e) {}
    bump(); redraw();
  };
  /* already replaced before 9.99.56: find pairs, tick, move (restore point first) */
  window.twRepCheck = function () {
    var pairs = [];
    (DB.certs || []).forEach(function (c) { if (!c || isRep(c) || !c.expiry) return; var d = dupesOf(c); d.forEach(function (o) { if (!pairs.some(function (p) { return p.o === o; })) pairs.push({ o: o, n: c }); }); });
    pairs = pairs.filter(function (p) { return !pairs.some(function (q) { return q.o === p.o && String(q.n.expiry) > String(p.n.expiry); }); });
    var o = $i('tw-repc'); if (o) o.remove(); o = document.createElement('div'); o.id = 'tw-repc'; o.className = 'overlay on';
    o.innerHTML = '<div class="modal" style="max-width:820px"><div class="modal-title">📁 Old certificates & policies already replaced</div><div class="modal-sub">Each old one below has a newer entry with the same name for the same tug. Ticked ones move to 📁 Previous versions — kept with their files, no more alerts.</div>'
      + '<div style="max-height:56vh;overflow:auto">' + (pairs.length ? '<table class="tbl" style="width:100%"><thead><tr><th></th><th>Tug</th><th>Old (expired)</th><th>Replaced by</th></tr></thead><tbody>' + pairs.map(function (p) {
        return '<tr><td><input type="checkbox" class="tw-repc-c" value="' + E(p.o.id) + '|' + E(p.n.id) + '" checked></td><td>' + E(vn(p.o.vessel)) + '</td><td>' + E(p.o.name) + '<div style="font-size:11px;color:var(--err)">expired ' + fd(p.o.expiry) + '</div></td><td>' + E(p.n.name) + '<div style="font-size:11px;color:var(--ok)">valid to ' + fd(p.n.expiry) + '</div></td></tr>'; }).join('') + '</tbody></table>' : '<div style="padding:16px">✅ Nothing to tidy — no old entries with a newer one.</div>') + '</div>'
      + '<div class="modal-footer"><button class="btn btn-outline" onclick="document.getElementById(\'tw-repc\').remove()">Close</button>' + (pairs.length ? '<button class="btn btn-primary" onclick="twRepCheckDo()">📁 Move ticked to Previous versions</button>' : '') + '</div></div>';
    o.onclick = function (e) { if (e.target === o) o.remove(); };
    document.body.appendChild(o);
  };
  window.twRepCheckDo = function () {
    var sel = [].map.call(document.querySelectorAll('#tw-repc .tw-repc-c:checked'), function (x) { return x.value.split('|'); }); if (!sel.length) return;
    var go2 = function () {
      var by = {}; (DB.certs || []).forEach(function (c) { if (c && c.id) by[c.id] = c; });
      sel.forEach(function (p) { if (by[p[0]] && by[p[1]]) retire(by[p[0]], by[p[1]], 'tidy check'); });
      try { saveDB(); audit('Tidy: ' + sel.length + ' old certificate(s) moved to previous versions', 'var(--accent)'); toast('📁 ' + sel.length + ' moved to Previous versions', 'var(--ok)'); } catch (e) {}
      var m = $i('tw-repc'); if (m) m.remove(); bump(); redraw();
    };
    var no = function () { uiAlert('Could not save a restore point first — nothing was changed. Try again when online.'); };
    if (typeof twCreateCloudRestorePoint !== 'function') return no();
    try { toast('Saving a restore point first…'); } catch (e) {}
    Promise.resolve(twCreateCloudRestorePoint('before moving old certificates to previous versions')).then(function (ok) { ok ? go2() : no(); }, no);
  };
  window.twRepList = function () {
    var L = (DB.certs || []).filter(isRep), by = {}; (DB.certs || []).forEach(function (c) { if (c && c.id) by[c.id] = c; });
    L.sort(function (a, b) { return String(b.expiry || '').localeCompare(String(a.expiry || '')); });
    var o = $i('tw-repl'); if (o) o.remove(); o = document.createElement('div'); o.id = 'tw-repl'; o.className = 'overlay on';
    o.innerHTML = '<div class="modal" style="max-width:860px"><div class="modal-title">📁 Previous versions (' + L.length + ')</div><div class="modal-sub">Old certificates and policies that were renewed. Kept with their files for records and inspections.</div>'
      + '<div style="max-height:60vh;overflow:auto">' + (L.length ? '<table class="tbl" style="width:100%"><thead><tr><th>Tug</th><th>Old certificate</th><th>Valid</th><th>File</th><th>Replaced by</th></tr></thead><tbody>' + L.map(function (c) { var n = by[c.replaced.by] || {};
        return '<tr><td>' + E(vn(c.vessel)) + '</td><td>' + E(c.name) + '</td><td style="white-space:nowrap">' + fd(c.issue) + ' → ' + fd(c.expiry) + '</td><td>' + (c.fileData ? '<a href="' + E(c.fileData) + '" target="_blank" rel="noopener">📄 Open</a>' : '—') + '</td><td>' + E(n.name || '—') + '<div style="font-size:11px;color:var(--t3)">' + fd(c.replaced.on) + (c.replaced.user ? ' · ' + E(c.replaced.user) : '') + ' <a href="#" onclick="event.preventDefault();twRepUndo(\'' + E(c.id) + '\')">↩ put back</a></div></td></tr>'; }).join('') + '</tbody></table>' : '<div style="padding:16px">None yet.</div>') + '</div>'
      + '<div class="modal-footer">' + (boss() ? '<button class="btn btn-outline" onclick="document.getElementById(\'tw-repl\').remove();twRepCheck()">🔎 Find old ones already replaced</button>' : '') + '<button class="btn btn-primary" onclick="document.getElementById(\'tw-repl\').remove()">Close</button></div></div>';
    o.onclick = function (e) { if (e.target === o) o.remove(); };
    document.body.appendChild(o);
  };
  window.twRepUndo = function (id) {
    var c = (DB.certs || []).filter(function (x) { return x && x.id === id; })[0]; if (!c) return;
    delete c.replaced; try { saveDB(); toast('↩ Put back in the main list', 'var(--ok)'); } catch (e) {} bump(); var m = $i('tw-repl'); if (m) m.remove(); twRepList(); redraw();
  };
  /* replaced ones raise no alerts: skipped in twDueItems (03-07) and the renewals board (03-99zzu) */
  /* certificates page: hide replaced rows, add the buttons */
  try { TWUI.ensure('cert-replaced', function () {
    var p = $i('p-certificates'); if (!p || !p.classList.contains('on')) return;
    var rep = {}, n = 0; (DB.certs || []).forEach(function (c) { if (isRep(c)) { rep[c.id] = 1; n++; } });
    p.querySelectorAll('tr[data-cv-id]').forEach(function (tr) { var h = !!rep[tr.getAttribute('data-cv-id')]; if ((tr.style.display === 'none') !== h) tr.style.display = h ? 'none' : ''; });
    var b = $i('tw-rep-b');
    if (!b) { var h = p.querySelector('.page-hdr > div:last-child') || p.querySelector('.page-hdr'); if (!h) return; b = document.createElement('button'); b.id = 'tw-rep-b'; b.className = 'btn btn-outline btn-sm'; b.onclick = twRepList; b.style.margin = '0 6px 6px 0'; h.appendChild(b); }
    var t = '📁 Previous versions' + (n ? ' (' + n + ')' : ''); if (b.textContent !== t) b.textContent = t;
  }); } catch (e) {}

  /* ═══════════════ 3 · vessel renamed → everywhere at once ═══════════════ */
  var names = null;
  function snap() { var m = {}; ((window.DB && DB.vessels) || []).forEach(function (v) { if (v && v.id) m[v.id] = String(v.name || ''); }); return m; }
  var FIELD = /^(vessel|vesselname|vname|tug|tugname|boat|boatname|vesselnm)$/i;
  function sweep(oldN, newN, vid) {
    var o = oldN.trim().toUpperCase(), n = 0;
    Object.keys(DB).forEach(function (k) {
      var A = DB[k]; if (!Array.isArray(A) || k === 'vessels') return;
      A.forEach(function (r) { if (!r || typeof r !== 'object') return; Object.keys(r).forEach(function (f) { if (FIELD.test(f) && typeof r[f] === 'string' && r[f].trim().toUpperCase() === o) { r[f] = newN; n++; } }); });
    });
    var rx = new RegExp('(^|[^A-Z0-9])' + o.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Z0-9])', 'i');
    var titles = (DB.certs || []).filter(function (c) { return c && c.vessel === vid && rx.test(String(c.name || '')); });
    return { fields: n, titles: titles, rx: rx };
  }
  function onRename(vid, oldN, newN) {
    var r = sweep(oldN, newN, vid);
    var done = function (t) {
      try { audit('Vessel renamed: ' + oldN + ' → ' + newN + ' — ' + r.fields + ' saved name(s) updated' + (t ? ', ' + t + ' title(s) renamed' : ''), 'var(--accent)'); } catch (e) {}
      try { toast('🚢 ' + oldN + ' → ' + newN + ' — updated everywhere', 'var(--ok)'); } catch (e) {}
      bump(); redraw();
      if (r.fields || t) try { saveDB(); } catch (e) {}
    };
    if (!r.titles.length) return done(0);
    var o = $i('tw-ren'); if (o) o.remove(); o = document.createElement('div'); o.id = 'tw-ren'; o.className = 'overlay on'; o.style.zIndex = 10080;
    o.innerHTML = '<div class="modal" style="max-width:560px"><div class="modal-title">🚢 ' + E(oldN) + ' → ' + E(newN) + '</div><div class="modal-sub">The new name already shows everywhere the tug is linked. These ' + r.titles.length + ' certificate / document title(s) have the old name written in them:</div>'
      + '<div style="max-height:40vh;overflow:auto;font-size:13px">' + r.titles.map(function (c) { return '<div style="padding:4px 0">• ' + E(c.name) + '<br><span style="color:var(--ok)">→ ' + E(String(c.name).replace(r.rx, function (m, p1) { return p1 + newN; })) + '</span></div>'; }).join('') + '</div>'
      + '<div class="modal-footer"><button class="btn btn-outline" id="tw-ren-no">Keep the old titles</button><button class="btn btn-primary" id="tw-ren-yes">Rename them too</button></div></div>';
    document.body.appendChild(o);
    $i('tw-ren-no').onclick = function () { o.remove(); done(0); };
    $i('tw-ren-yes').onclick = function () { r.titles.forEach(function (c) { c.__oldNames = (c.__oldNames || []).concat(oldN); c.name = String(c.name).replace(r.rx, function (m, p1) { return p1 + newN; }); }); o.remove(); done(r.titles.length); };
  }
  function preSave() {
    try {
      var now = snap(), ren = []; if (!names) { names = now; return ren; }
      Object.keys(now).forEach(function (id) { var a = names[id], b = now[id]; if (a && b && a !== b) ren.push([id, a, b]); });
      names = now; return ren;
    } catch (e) { console.warn('rename', e); return []; }
  }
  function afterSave(ren) {
    try { checkNew(); } catch (e) { console.warn('rep', e); }
    (ren || []).forEach(function (x) { setTimeout(function () { try { onRename(x[0], x[1], x[2]); } catch (e) { console.warn('rename', e); } }, 50); });
  }
  var tS = setInterval(function () {
    if (typeof window.saveDB !== 'function' || window.saveDB.__twTidy || !window.DB || !DB.vessels) return; clearInterval(tS);
    names = snap(); checkNew();
    var oS = window.saveDB;
    window.saveDB = function () { var ren = preSave(); var r; try { r = oS.apply(this, arguments); } finally { afterSave(ren); } return r; };
    window.saveDB.__twTidy = 1; try { saveDB = window.saveDB; } catch (e) {}
  }, 300);
  /* names changed on another device (arrives by sync) → accept and redraw here; the renaming device already updated the records */
  var tL = setInterval(function () {
    if (typeof window.twLiveChanged !== 'function' || window.twLiveChanged.__twTidy) return; clearInterval(tL);
    var oL = window.twLiveChanged, wL = function (col) {
      var r = oL.apply(this, arguments);
      if (col === 'vessels') try { var now = snap(), ch = names && Object.keys(now).some(function (id) { return names[id] && now[id] !== names[id]; }); names = now; if (ch) { bump(); setTimeout(redraw, 30); } } catch (e) {}
      return r;
    };
    Object.keys(oL).forEach(function (k) { wL[k] = oL[k]; }); wL.__twTidy = 1; window.twLiveChanged = wL; try { twLiveChanged = wL; } catch (e) {}
  }, 500);
  setTimeout(function () { clearInterval(tL); }, 60000);

  /* ═══════════════ 2 · hiring Excel ═══════════════ */
  window.twHireExcel = function () {
    var L = (DB.hireRequests || []).filter(Boolean);
    if (window.CU && CU.role === 'staff') L = L.filter(function (h) { return h.submittedBy === CU.name; });
    if (!L.length) return uiAlert('No candidates yet.');
    var rows = [['Status', 'Name', 'Mobile', 'Role applied for', 'Vessel', 'Date of birth', 'Address', 'Experience', 'Previous employer', 'INDOS', 'CDC', 'Asking salary (₹/mo)', 'Recommended (₹/mo)', 'Agreed salary (₹/mo)', 'Joining date', 'Assessment', 'Decision notes', 'Decided by', 'Decided on', 'Submitted by', 'Submitted on', 'CV file', 'Certificate file']];
    L.slice().sort(function (a, b) { return String(b.submittedOn || '').localeCompare(String(a.submittedOn || '')); }).forEach(function (h) {
      rows.push([h.status || '', h.name || '', h.mob || '', h.role || '', h.vessel ? vn(h.vessel) : '', h.dob || '', h.addr || '', h.exp || '', h.prevEmployer || '', h.indos || '', h.cdc || '', h.askingSal || '', h.offerSal || '', h.finalSal || '', h.joining || '', h.notes || '', h.adminNotes || '', h.decidedBy || '', h.decidedAt || '', h.submittedBy || '', h.submittedOn || '', h.cvFile || '', h.certFile || '']);
    });
    var onfile = rows.filter(function (r, i) { return i === 0 || r[0] === 'On file' || r[0] === 'Rejected'; });
    twExcelDownload([{ name: 'All candidates', rows: rows }, { name: 'For future openings', rows: onfile }], 'TugWatch_Candidates_' + td());
    try { audit('Candidates Excel downloaded (' + L.length + ')', 'var(--t3)'); } catch (e) {}
  };

  /* ═══════════════ 1 · Alerts: sticky filter bar + sort ═══════════════ */
  var SORTS = [['soon', 'Most overdue first'], ['late', 'Latest first (descending)'], ['vessel', 'Vessel A–Z'], ['name', 'Name A–Z'], ['type', 'Type']];
  function dd(i) { return i.days == null ? null : +i.days; }
  function cmp(s) {
    var byD = function (a, b, dir) { var x = dd(a), y = dd(b); if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return dir * (x - y); };
    var t = function (x) { return String(x || '').toUpperCase(); };
    if (s === 'late') return function (a, b) { return byD(a, b, -1); };
    if (s === 'vessel') return function (a, b) { return t(a.who).localeCompare(t(b.who)) || byD(a, b, 1); };
    if (s === 'name') return function (a, b) { return t(a.what).localeCompare(t(b.what)); };
    if (s === 'type') return function (a, b) { return t(a.kind).localeCompare(t(b.kind)) || byD(a, b, 1); };
    return function (a, b) { return byD(a, b, 1); };
  }
  window.twAlSorter = function () { var S = window.__twAl || {}; return cmp(S.sort || 'soon'); };
  var tR = setInterval(function () {
    if (typeof window.renderAlertsCentre !== 'function' || window.renderAlertsCentre.__twBar || typeof window.twAlertItems !== 'function') return; clearInterval(tR);
    var oR = window.renderAlertsCentre;
    window.renderAlertsCentre = function () {
      var S = window.__twAl = window.__twAl || {}, oI = window.twAlertItems;
      var q = String(S.q || '').trim().toUpperCase();
      window.twAlertItems = function () {
        var l = oI.apply(this, arguments);
        if (q) l = l.filter(function (i) { return [i.what, i.who, i.kind, i.note].join(' ').toUpperCase().indexOf(q) >= 0; });
        return l.slice().sort(cmp(S.sort || 'soon'));
      };
      try { twAlertItems = window.twAlertItems; } catch (e) {}
      var r;
      try { r = oR.apply(this, arguments); } finally { window.twAlertItems = oI; try { twAlertItems = oI; } catch (e) {} }
      try { bar(); } catch (e) { console.warn('al bar', e); }
      return r;
    };
    window.renderAlertsCentre.__twBar = 1; try { renderAlertsCentre = window.renderAlertsCentre; } catch (e) {}
  }, 300);
  setTimeout(function () { clearInterval(tR); }, 30000);
  function bar() {
    var host = $i('p-due'); if (!host) return; var S = window.__twAl || {};
    var all = window.__twAlLast || [], kinds = {}; all.forEach(function (i) { kinds[i.kind] = 1; });
    var shows = [['', 'Everything open'], ['overdue', '🔴 Expired'], ['week', '🟠 Expiring in 7 days'], ['month', '🔵 Expiring in 30 days'], ['apps', '🟣 Applications waiting'], ['missing', '❗ Documents missing'], ['checks', '⛽ Fuel log & checks'], ['done', '✅ Received this week'], ['snoozed', '🔕 Snoozed']];
    var opt = function (L, cur) { return L.map(function (o) { return '<option value="' + E(o[0]) + '"' + (o[0] === (cur || '') ? ' selected' : '') + '>' + E(o[1]) + '</option>'; }).join(''); };
    var b = document.createElement('div'); b.id = 'tw-albar';
    b.innerHTML = '<input class="fi" id="tw-alq" placeholder="🔎 Search alerts…" value="' + E(S.q || '') + '">'
      + '<select class="fi" data-k="tile" title="Show">' + opt(shows, S.tile) + '</select>'
      + '<select class="fi" data-k="vessel" title="Vessel">' + opt([['', 'All vessels']].concat((DB.vessels || []).filter(Boolean).map(function (v) { return [v.id, v.name]; })), S.vessel) + '</select>'
      + '<select class="fi" data-k="kind" title="Type">' + opt([['', 'All types']].concat(Object.keys(kinds).sort().map(function (k) { return [k, k]; })), S.kind) + '</select>'
      + '<select class="fi" data-k="sort" title="Sort">' + opt(SORTS.map(function (s) { return [s[0], '↕ ' + s[1]]; }), S.sort || 'soon') + '</select>'
      + ((S.q || S.tile || S.vessel || S.kind || (S.sort && S.sort !== 'soon')) ? '<button class="btn btn-ghost btn-sm" data-k="clear">✕ Clear</button>' : '');
    var chips = host.querySelector('.tal-chips'); if (chips) chips.insertAdjacentElement('afterend', b); else host.insertBefore(b, host.firstChild);
    b.querySelectorAll('select').forEach(function (s) { s.onchange = function () { S[s.getAttribute('data-k')] = s.value; if (s.getAttribute('data-k') === 'tile') S.kind = ''; renderAlertsCentre(); }; });
    var cl = b.querySelector('[data-k=clear]'); if (cl) cl.onclick = function () { S.q = ''; S.tile = ''; S.vessel = ''; S.kind = ''; S.sort = 'soon'; renderAlertsCentre(); };
    var q = $i('tw-alq'), t;
    q.oninput = function () { clearTimeout(t); t = setTimeout(function () { S.q = q.value; window.__twAlQF = 1; renderAlertsCentre(); }, 280); };
    if (window.__twAlQF) { window.__twAlQF = 0; q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  }

  /* ═══════════════ 5 · logo fills its tile ═══════════════ */
  try { TWUI.ensure('logo-fit', function () {
    var b = {}; try { b = (DB.masterConfig && DB.masterConfig.branding) || JSON.parse(localStorage.getItem('tw_brand') || '{}') || {}; } catch (e) {}
    if (b.logoImg || (b.logo && b.logo !== 'course')) return;
    var src = '/icons/favicon.svg';
    [['#sidebar .logo-mark', 0], ['.logo-wrap .logo-mark', 0], ['#login-screen .tw-lg-login', 0], ['.splash-icon', 0]].forEach(function (s) {
      document.querySelectorAll(s[0]).forEach(function (el) {
        if (el.querySelector('img[data-tw-fit]')) return;
        el.innerHTML = '<img data-tw-fit="1" src="' + src + '" alt="TugWatch" style="width:100%;height:100%;display:block;border-radius:inherit">';
        ['background', 'padding', 'border', 'box-shadow'].forEach(function (p) { el.style.setProperty(p, p === 'padding' ? '0' : 'none', 'important'); });
        el.style.setProperty('overflow', 'hidden', 'important');
      });
    });
    var lt = document.querySelector('#login-screen .login-card-title'), lb = lt && lt.previousElementSibling;
    if (lb && !lb.querySelector('img[data-tw-fit]')) { lb.innerHTML = '<img data-tw-fit="1" src="' + src + '" alt="TugWatch" style="width:100%;height:100%;display:block">'; ['background', 'box-shadow', 'padding'].forEach(function (p) { lb.style.setProperty(p, p === 'padding' ? '0' : 'none', 'important'); }); lb.style.setProperty('overflow', 'hidden', 'important'); }
  }); } catch (e) {}

  var st = document.createElement('style');
  st.textContent = '#tw-albar{position:sticky;top:0;z-index:30;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 12px;margin:4px 0 12px;border:1px solid var(--b1);border-radius:14px;background:var(--s1,#fff);box-shadow:0 6px 18px -12px rgba(15,23,42,.35)}'
    + '#tw-albar .fi{width:auto;min-width:130px;height:36px;padding:4px 10px;font-size:13px}#tw-albar #tw-alq{flex:1 1 200px;min-width:160px}'
    + '@media (max-width:700px){#tw-albar .fi{flex:1 1 45%;min-width:0}#tw-albar #tw-alq{flex-basis:100%}}';
  document.head.appendChild(st);
})();
