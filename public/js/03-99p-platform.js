/* ═══════════════════════════════════════════════════════════════════════
   9.91 — Platform
   37 · 🕘 Change history on the record: every edit to vessels, certificates,
        crew, registers, port calls, trips, bunker, invoices, work orders …
        is kept per record (who, when, old → new). "🕘 History" button in
        the edit forms.
   38 · 🔤 Name guard: ship / agent / supplier / port names — "Did you mean
        MT ALPHA?" while typing, and a tidy-up tool that merges spellings.
   35 · 📱 Quick entry: big-button home screen for tug masters — fuel log,
        trip, defect, lube oil, photos, port call, off hire.
   18 · 📴 Offline: clear "no signal — n waiting to send" bar; entries are
        kept on the phone and sent when the signal returns.
   8  · 🆕 Access check for the new sections, right on the Access Map.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function J(s) { return String(s == null ? '' : s).replace(/[^A-Za-z0-9_\-|.:]/g, ''); }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function fd(d) { try { return d ? fmtDate(String(d).slice(0, 10)) : '—'; } catch (e) { return d || '—'; } }
  function vn(id) { try { return vname(id); } catch (e) { return id; } }
  function vs() { return (DB.vessels || []).filter(Boolean); }
  function me() { return (window.CU && CU.name) || ''; }
  function boss() { return !!(window.CU && /master|admin/i.test(CU.role || '')); }
  function master() { return !!(window.CU && CU.role === 'master'); }

  /* ═════════════ 37 · CHANGE HISTORY ═════════════ */
  var HC = ['vessels', 'certs', 'crew', 'ndcRecords', 'portClearances', 'voyagePermissions', 'surveyApplications', 'mobilisations', 'portCalls', 'tripRegister', 'bunkerReceipts', 'invoices', 'expenses', 'paymentAdvices', 'workOrders', 'defs', 'maint', 'vehicles', 'officeDocs', 'pmsTasks', 'offHire', 'engBreakdowns', 'workFiles', 'safetyItems', 'companies', 'lubeOil', 'portDues', 'salaries', 'vendors', 'drydocks', 'crewAttendance'];
  var SKIPK = /^(_ts|_by|_role|_sync\w*|upd|updAt|updBy|at|editedBy|chasedOn|_upd)$/;
  var SNAP = null;
  function sj(r) { var o = {}; Object.keys(r).sort().forEach(function (k) { if (!SKIPK.test(k)) o[k] = r[k]; }); return JSON.stringify(o); }
  function short(v) {
    if (v == null || v === '') return '—';
    if (Array.isArray(v)) return v.length + ' item' + (v.length === 1 ? '' : 's');
    if (typeof v === 'object') return '(details)';
    var s = String(v); if (/^data:|^https?:\/\/firebasestorage/.test(s)) return '(file)'; return s.length > 90 ? s.slice(0, 87) + '…' : s;
  }
  function takeSnap() { var S = {}; HC.forEach(function (c) { var m = S[c] = {}; (Array.isArray(DB[c]) ? DB[c] : []).forEach(function (r) { if (r && r.id != null) m[r.id] = sj(r); }); }); return S; }
  function hist() { if (!DB.recHistory || typeof DB.recHistory !== 'object' || Array.isArray(DB.recHistory)) DB.recHistory = {}; return DB.recHistory; }
  function labelOf(r) { return String(r.name || r.title || r.ndcNo || r.pcNo || r.permNo || r.receiptNo || r.no || r.adviceNo || r.task || r.port || r.ship || r.type || r.item || r.what || r.id).slice(0, 60); }
  function diff() {
    if (!window.DB || !window.CU || window.__twLocalReady === false) return;
    if (!SNAP) { SNAP = takeSnap(); return; }
    var H = hist(), now = new Date().toISOString(), by = me(), changed = false, NEW = {};
    HC.forEach(function (c) {
      var old = SNAP[c] || {}, cur = NEW[c] = {}, objs = {};
      (Array.isArray(DB[c]) ? DB[c] : []).forEach(function (r) { if (!r || r.id == null) return; var j = sj(r); cur[r.id] = j; objs[r.id] = r; });
      Object.keys(cur).forEach(function (id) {
        if (old[id] === cur[id]) return;
        var entry;
        if (old[id] == null) entry = { at: now, by: by, c: c, ev: 'created', n: labelOf(objs[id]) };
        else {
          var a = JSON.parse(old[id]), b = JSON.parse(cur[id]), ch = [];
          Object.keys(Object.assign({}, a, b)).forEach(function (k) { var x = JSON.stringify(a[k]), y = JSON.stringify(b[k]); if (x !== y) ch.push([k, short(a[k]), short(b[k])]); });
          if (!ch.length) return; entry = { at: now, by: by, c: c, ev: 'changed', n: labelOf(objs[id]), ch: ch.slice(0, 25) };
        }
        var L = H[id] = Array.isArray(H[id]) ? H[id] : []; L.push(entry); if (L.length > 30) L.splice(0, L.length - 30); changed = true;
      });
      Object.keys(old).forEach(function (id) { if (cur[id] == null) { var a = {}; try { a = JSON.parse(old[id]); } catch (e) {} var L = H[id] = Array.isArray(H[id]) ? H[id] : []; L.push({ at: now, by: by, c: c, ev: 'deleted', n: labelOf(a) }); if (L.length > 30) L.splice(0, L.length - 30); changed = true; } });
    });
    SNAP = NEW;
    if (changed) { window.__twHistSaving = 1; try { oSave(); } catch (e) {} window.__twHistSaving = 0; }
  }
  var oSave = window.saveDB, dT = null;
  if (typeof saveDB === 'function') {
    saveDB = window.saveDB = function () { var r = oSave.apply(this, arguments); if (!window.__twHistSaving) { clearTimeout(dT); dT = setTimeout(function () { try { diff(); } catch (e) { console.warn('history', e); } }, 300); } return r; };
  }
  /* incoming changes from other devices are not "ours": refresh the snapshot quietly */
  setInterval(function () { if (!SNAP && window.DB && window.CU && window.__twLocalReady !== false) SNAP = takeSnap(); }, 3000);
  try { if (window.TWSync && TWSync.afterIncomingRender) { var oAIR = TWSync.afterIncomingRender; TWSync.afterIncomingRender = function () { var r = oAIR.apply(this, arguments); try { SNAP = takeSnap(); } catch (e) {} return r; }; } } catch (e) {}
  var CTX = null;
  [['openEdit', function (m, i) { var cm = { cert: 'certs', maint: 'maint', def: 'defs', voyage: 'voyages', visit: 'visits', mat: 'materials', crew: 'crew', vessel: 'vessels' }[m], a = DB[cm] || [], r = typeof i === 'number' ? a[i] : a.filter(function (x) { return x && (x.id === i || x.name === i); })[0]; return r && r.id; }],
   ['twRegEdit', function (pg, id) { return id; }], ['twPcEdit', function (id) { return id; }], ['twTripForm', function (id) { return id; }], ['twOdForm', function (id) { return id; }], ['twPmsForm', function (id) { return id; }], ['twLubeForm', function (id) { return id; }], ['twOffHireEdit', function (id) { return id; }], ['editVehicle', function (i) { var v = (DB.vehicles || [])[i]; return v && v.id; }]
  ].forEach(function (x) {
    var t = setInterval(function () {
      var f = window[x[0]]; if (typeof f !== 'function' || f.__twH) { if (f && f.__twH) clearInterval(t); return; }
      var w = function () { try { CTX = { id: x[1].apply(null, arguments) || null, at: Date.now() }; } catch (e) { CTX = null; } return f.apply(this, arguments); }; w.__twH = 1;
      window[x[0]] = w; try { eval(x[0] + ' = window.' + x[0]); } catch (e) {} clearInterval(t);
    }, 600);
  });
  window.twRecHistory = function (id) {
    var L = (hist()[id] || []).slice().reverse(), old = $i('tw-rh'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-rh'; m.className = 'overlay on'; m.style.zIndex = 10090;
    m.innerHTML = '<div class="modal" style="max-width:620px;max-height:88vh;display:flex;flex-direction:column"><div class="modal-title">🕘 Change history</div><div class="modal-sub">' + (L[0] ? E(L[0].n) : '') + ' — every change, newest first. Kept for the last 30 changes.</div><div style="overflow:auto;flex:1;min-height:0">'
      + (L.length ? L.map(function (h) { return '<div class="tw-rh-i"><b>' + new Date(h.at).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' · ' + E(h.by || '?') + '</b><span class="ev ' + h.ev + '">' + h.ev + '</span>' + (h.ch ? '<table>' + h.ch.map(function (c) { return '<tr><td>' + E(c[0]) + '</td><td><s>' + E(c[1]) + '</s></td><td>→ <b>' + E(c[2]) + '</b></td></tr>'; }).join('') + '</table>' : '') + '</div>'; }).join('') : '<div class="empty">No changes recorded yet — history starts from this update.</div>')
      + '</div><div class="modal-footer"><button class="btn btn-primary" onclick="document.getElementById(\'tw-rh\').remove()">Close</button></div></div>';
    document.body.appendChild(m);
  };
  setInterval(function () {
    if (!CTX || !CTX.id) return;
    var ov = [].filter.call(document.querySelectorAll('.overlay.on, .modal-overlay.on, #tw-reg-ed, #pc-ed, #tw-trip, #tw-od, #tw-pm, #tw-lube, #tw-oh'), function (o) { return o.querySelector('.modal') && !o.closest('#tw-rh'); }).pop();
    if (!ov || ov.querySelector('.tw-rh-btn')) return; if (Date.now() - CTX.at > 15000 && !ov.__twRhId) return;
    ov.__twRhId = ov.__twRhId || CTX.id; var id = ov.__twRhId, n = (hist()[id] || []).length;
    var foot = ov.querySelector('.modal-footer') || ov.querySelector('.modal'); if (!foot) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-ghost btn-sm tw-rh-btn'; b.textContent = '🕘 History' + (n ? ' (' + n + ')' : ''); b.onclick = function (e) { e.preventDefault(); e.stopPropagation(); twRecHistory(id); };
    foot.insertBefore(b, foot.firstChild);
  }, 700);
  window.twHistDiff = diff;

  /* ═════════════ 38 · NAME GUARD ═════════════ */
  function nm(s) { return String(s || '').toUpperCase().replace(/\b(M\.?\s?V|M\.?\s?T|MV|MT|M\/V|M\/T|SS|TUG|PVT|LTD|LIMITED|PRIVATE|CO|COMPANY|AND|&|PORT)\b\.?/g, ' ').replace(/[^A-Z0-9]+/g, '').trim(); }
  function digitsOk(a, b) { return (a.match(/\d+/g) || []).join(',') === (b.match(/\d+/g) || []).join(','); }
  function near(n0, n1) { if (!n0 || !n1 || !digitsOk(n0, n1)) return false; if (n0 === n1) return true; if (n0.length < 5 || n1.length < 5) return false; return lev(n0, n1) <= (Math.min(n0.length, n1.length) >= 8 ? 2 : Math.min(n0.length, n1.length) >= 5 ? 2 : 1); }
  function lev(a, b) { if (a === b) return 0; if (Math.abs(a.length - b.length) > 3) return 9; var p = [], i, j; for (j = 0; j <= b.length; j++) p[j] = j; for (i = 1; i <= a.length; i++) { var q = [i]; for (j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[b.length]; }
  var SRC = {
    ship: [['tripRegister', ['ship1', 'ship2']], ['tripRegister', ['ship'], function (r) { return !r.sts; }], ['portCalls', []], ['__hsd', ['assisted']]],
    agent: [['tripRegister', ['agent', 'agent2']], ['portCalls', ['agent']]],
    supplier: [['bunkerReceipts', ['supplier']], ['vendors', ['name']], ['paymentAdvices', ['vendorName']]],
    port: [['ndcRecords', ['fromPort', 'toPort']], ['portClearances', ['fromPort', 'toPort']], ['portCalls', ['port', 'lastPort', 'nextPort']], ['voyagePermissions', ['fromPort', 'toPort']]]
  };
  var FIELD = { 'tr-ship': 'ship', 'tr-ship1': 'ship', 'tr-ship2': 'ship', 'te-assisted': 'ship', 'he-ship': 'ship', 'tr-agent': 'agent', 'tr-agent2': 'agent', 'pc-agent': 'agent', 'br-supplier': 'supplier', 'pc-port': 'port', 'pc-last': 'port', 'pc-next': 'port', 'trg-fromPort': 'port', 'trg-toPort': 'port' };
  function each(kind, fn) {
    (SRC[kind] || []).forEach(function (s) {
      if (s[0] === '__hsd') { var H = DB.hsd || {}; Object.keys(H).forEach(function (k) { (H[k] && H[k].trips || []).forEach(function (t) { if (t) fn(t, 'assisted', true); }); }); return; }
      (DB[s[0]] || []).forEach(function (r) { if (!r || (s[2] && !s[2](r))) return; s[1].forEach(function (f) { fn(r, f); }); });
    });
  }
  function names(kind) { var c = {}; each(kind, function (r, f, multi) { var v = String(r[f] || '').trim(); if (!v) return; (multi ? v.split(/\s*\/\s*/) : [v]).forEach(function (x) { x = x.trim(); if (x) c[x] = (c[x] || 0) + 1; }); }); return c; }
  function closest(kind, v) {
    var c = names(kind), n0 = nm(v); if (!n0 || n0.length < 3) return null;
    if (Object.keys(c).some(function (k) { return k.toUpperCase() === v.trim().toUpperCase(); })) return null;
    var best = null;
    Object.keys(c).forEach(function (k) { var n1 = nm(k); if (!near(n0, n1)) return; var d = n0 === n1 ? 0 : lev(n0, n1); if (!best || d < best.d || (d === best.d && c[k] > best.n)) best = { k: k, d: d, n: c[k] }; });
    return best;
  }
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el || !el.id || !FIELD[el.id]) return; var kind = FIELD[el.id];
    var old = el.parentNode.querySelector('.tw-ng'); if (old) old.remove();
    var vals = kind === 'ship' && /assisted|he-ship/.test(el.id) ? el.value.split(/\s*\/\s*/) : [el.value];
    var last = vals[vals.length - 1]; var b = closest(kind, last); if (!b) return;
    var hint = document.createElement('div'); hint.className = 'tw-ng';
    hint.innerHTML = '🔤 Did you mean <b>' + E(b.k) + '</b>? <small>(used ' + b.n + '×)</small> <button type="button">Use it</button><button type="button" class="x">No, keep mine</button>';
    el.insertAdjacentElement('afterend', hint);
    hint.querySelector('button').onclick = function () { vals[vals.length - 1] = b.k; el.value = vals.join(' / '); el.dispatchEvent(new Event('input', { bubbles: true })); hint.remove(); };
    hint.querySelector('.x').onclick = function () { hint.remove(); };
  }, true);
  function clusters(kind) {
    var c = names(kind), keys = Object.keys(c), used = {}, out = [];
    keys.sort(function (a, b) { return c[b] - c[a]; }).forEach(function (k) {
      if (used[k]) return; var n0 = nm(k), g = [k]; used[k] = 1;
      keys.forEach(function (o) { if (used[o]) return; if (near(n0, nm(o))) { g.push(o); used[o] = 1; } });
      if (g.length > 1) out.push(g.map(function (x) { return { name: x, n: c[x] }; }));
    });
    return out;
  }
  window.twNameTidy = function (kind) {
    kind = kind || 'ship'; var G = clusters(kind), old = $i('tw-nt'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-nt'; m.className = 'overlay on'; m.style.zIndex = 10080; m.setAttribute('data-nocaps', '');
    var tabs = [['ship', '🚢 Ships'], ['agent', '🤝 Agents'], ['supplier', '🏪 Suppliers'], ['port', '⚓ Ports']];
    m.innerHTML = '<div class="modal" style="max-width:640px;max-height:90vh;display:flex;flex-direction:column"><div class="modal-title">🔤 Tidy up names</div><div class="modal-sub">The same name written different ways. Pick the right spelling and merge — every record is changed to it.</div>'
      + '<div style="display:flex;gap:6px;margin:0 0 8px;flex-wrap:wrap">' + tabs.map(function (t) { return '<button class="btn btn-sm ' + (t[0] === kind ? 'btn-primary' : 'btn-outline') + '" onclick="twNameTidy(\'' + t[0] + '\')">' + t[1] + '</button>'; }).join('') + '</div>'
      + '<div style="overflow:auto;flex:1;min-height:0">' + (G.length ? G.map(function (g, gi) { return '<div class="tw-nt-g" data-g="' + gi + '">' + g.map(function (x, i) { return '<label><input type="radio" name="nt' + gi + '" value="' + E(x.name) + '"' + (i === 0 ? ' checked' : '') + '> ' + E(x.name) + ' <small>(' + x.n + '×)</small></label>'; }).join('') + '<button class="btn btn-primary btn-sm" onclick="twNameMerge(\'' + kind + '\',' + gi + ')">Merge into the ticked one</button></div>'; }).join('') : '<div class="empty">No look-alike names found ✓</div>') + '</div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-nt\').remove()">Close</button></div></div>';
    document.body.appendChild(m); window.__twNT = G;
  };
  window.twNameMerge = function (kind, gi) {
    var g = (window.__twNT || [])[gi]; if (!g) return; var box = document.querySelector('#tw-nt .tw-nt-g[data-g="' + gi + '"]'), to = (box.querySelector('input:checked') || {}).value; if (!to) return;
    var from = g.map(function (x) { return x.name; }).filter(function (x) { return x !== to; }), n = 0;
    if (!confirm('Change ' + from.join(', ') + ' → ' + to + ' everywhere?')) return;
    each(kind, function (r, f, multi) { var v = String(r[f] || ''); if (!v) return; if (multi) { var parts = v.split(/\s*\/\s*/), ch = false; parts = parts.map(function (p) { if (from.indexOf(p.trim()) >= 0) { ch = true; return to; } return p; }); if (ch) { r[f] = parts.join(' / '); n++; } } else if (from.indexOf(v.trim()) >= 0) { r[f] = to; n++; } });
    if (kind === 'ship') (DB.tripRegister || []).forEach(function (t) { if (t && t.sts && t.ship1 && t.ship2) t.ship = t.ship1 + ' ⇄ ' + t.ship2; });
    try { saveDB(); } catch (e) {} try { audit('Names merged (' + kind + '): ' + from.join(', ') + ' → ' + to + ' in ' + n + ' place(s)', 'var(--accent)'); } catch (e) {}
    toast('✓ ' + n + ' changed to ' + to, 'var(--ok)'); twNameTidy(kind);
  };
  window.twNameClosest = closest;

  /* ═════════════ 35 · QUICK ENTRY ═════════════ */
  var QE = 'quick';
  function myVessel() {
    var v = localStorage.getItem('tw_qe_v'); if (v && vs().some(function (x) { return x.id === v; })) return v;
    var c = (DB.crew || []).filter(function (m) { return m && window.CU && String(m.name || '').toUpperCase() === String(CU.name || '').toUpperCase(); })[0];
    return (c && c.vessel) || ((vs()[0] || {}).id || '');
  }
  function logged(vid, d) { var H = DB.hsd || {}; return Object.keys(H).some(function (k) { var e = H[k]; return e && e.vessel === vid && e.date === d && (e.trips || []).length; }); }
  window.twRenderQuick = function () {
    var host = $i('p-' + QE); if (!host) return; var vid = myVessel(), y = new Date(Date.parse(td()) - 864e5).toISOString().slice(0, 10);
    var off = null; try { off = twOffHireNow(vid); } catch (e) {}
    var B = [
      ['⛽', 'Fuel log — today', "twQeGo('fuel')", logged(vid, td()) ? '✓ entered' : 'not entered yet', logged(vid, td()) || null],
      ['⛽', 'Fuel log — yesterday', "twQeGo('fuely')", logged(vid, y) ? '✓ entered' : '⚠ missing', logged(vid, y)],
      ['🧾', 'Record a trip', "twQeGo('trip')", 'agent, ship, STS', null],
      ['⚓', 'Arrived / sailed', "twQeGo('port')", 'port of call', null],
      ['⚠️', 'Report a defect', "twQeGo('def')", 'something broken', null],
      ['🛢️', 'Lube oil', "twQeGo('lube')", 'top-up or oil change', null],
      ['📷', 'Send photos', "twQeGo('photo')", 'to the office', null],
      [off ? '🟢' : '🔴', off ? 'Back on hire' : 'Off hire', "twQeGo('off')", off ? 'off hire since ' + String(off.from).replace('T', ' ') : 'breakdown, repairs…', off ? false : null]
    ];
    host.innerHTML = '<div class="tw-qe"><div class="tw-qe-h"><div><b>📱 Quick entry</b><small>Hello ' + E(me()) + '</small></div><select class="fi" onchange="localStorage.setItem(\'tw_qe_v\',this.value);twRenderQuick()">' + vs().map(function (v) { return '<option value="' + E(v.id) + '"' + (v.id === vid ? ' selected' : '') + '>🚢 ' + E(v.name) + '</option>'; }).join('') + '</select></div>'
      + '<div class="tw-qe-g">' + B.map(function (b) { return '<button class="' + (b[4] === true ? 'ok' : b[4] === false ? 'warn' : '') + '" onclick="' + b[2] + '"><i>' + b[0] + '</i><b>' + b[1] + '</b><small>' + E(b[3]) + '</small></button>'; }).join('') + '</div>'
      + '<label class="tw-qe-s"><input type="checkbox"' + (localStorage.getItem('tw_qe_start') ? ' checked' : '') + ' onchange="if(this.checked)localStorage.setItem(\'tw_qe_start\',\'1\');else localStorage.removeItem(\'tw_qe_start\')"> Open this screen first on this phone</label></div>';
  };
  window.twQeGo = function (k) {
    var vid = myVessel(), set = function (id, v) { setTimeout(function () { var e = $i(id); if (e) { e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); } }, 350); };
    if (k === 'fuel' || k === 'fuely') { try { twEngForm({ date: k === 'fuel' ? td() : new Date(Date.parse(td()) - 864e5).toISOString().slice(0, 10), vid: vid }); } catch (e) { go('fuel'); } }
    else if (k === 'trip') { try { go('trip-register'); setTimeout(function () { twTripForm(); set('tr-vid', vid); }, 300); } catch (e) {} }
    else if (k === 'port') { try { twPcEdit(null, { vessel: vid }); } catch (e) {} }
    else if (k === 'def') { try { openModal('m-def'); ['def-vessel', 'd-vessel', 'df-vessel'].forEach(function (id) { set(id, vid); }); } catch (e) { go('deficiency'); } }
    else if (k === 'lube') { try { twLubeForm(); set('lo-v', vid); } catch (e) {} }
    else if (k === 'off') { try { twOffHire(vid); } catch (e) {} }
    else if (k === 'photo') {
      var i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.multiple = true; i.capture = 'environment';
      i.onchange = function () {
        var fs = [].slice.call(i.files || []); if (!fs.length) return; toast('⏳ Sending ' + fs.length + ' photo(s)…');
        twUploadMany(fs.map(function (f) { return { file: f, key: 'photo', label: 'Photo' }; }), 'vault/' + vid, function (up) {
          DB.vaultFolders = DB.vaultFolders || []; var name = 'PHOTOS FROM TUG', F = DB.vaultFolders.filter(function (f) { return f && f.vessel === vid && f.name === name; })[0];
          if (!F) { F = { id: typeof uid === 'function' ? uid() : 'vf' + Date.now(), vessel: vid, name: name, files: [] }; DB.vaultFolders.push(F); }
          (up || []).forEach(function (u) { F.files.push({ name: u.name, url: u.url, data: u.url, type: u.type, at: new Date().toISOString(), by: me() }); });
          try { saveDB(); } catch (e) {} try { audit('📷 ' + (up || []).length + ' photo(s) sent from ' + vn(vid), 'var(--accent)'); } catch (e) {}
          try { twNotify('BOSSES', '📷 Photos from ' + vn(vid), (up || []).length + ' new photo(s) from ' + me(), '/?go=vault', 'ph-' + vid); } catch (e) {}
          toast('✓ ' + (up || []).length + ' photo(s) sent', 'var(--ok)');
        });
      };
      i.click();
    }
  };
  (function () {
    var t = setInterval(function () {
      var dash = $i('p-dashboard'), anchor = document.querySelector('.nav-item[data-page="dashboard"]'); if (!dash || !anchor) return;
      if (!$i('p-' + QE)) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-' + QE; dash.parentNode.appendChild(d); }
      if (!document.querySelector('.nav-item[data-page="' + QE + '"]')) { var n = document.createElement('div'); n.className = 'nav-item'; n.setAttribute('data-page', QE); n.textContent = 'Quick Entry'; anchor.parentNode.insertBefore(n, anchor.nextSibling); }
      try { PAGE_HOOKS[QE] = 'twRenderQuick'; PAGE_TITLES[QE] = 'Quick Entry'; if (typeof ALWAYS_VISIBLE_PAGES !== 'undefined' && ALWAYS_VISIBLE_PAGES.indexOf(QE) < 0) ALWAYS_VISIBLE_PAGES.push(QE); if (typeof TW_ACC_FREE !== 'undefined' && TW_ACC_FREE.indexOf(QE) < 0) TW_ACC_FREE.push(QE); } catch (e) {}
      try { if (typeof SYSTEM_SEARCH_PAGES !== 'undefined') SYSTEM_SEARCH_PAGES.push({ name: 'Quick Entry', keywords: 'quick entry phone crew master fuel log trip defect photo', icon: '📱', page: QE, sub: 'Big buttons for the tug' }); } catch (e) {}
      clearInterval(t);
    }, 800);
    var st0 = setInterval(function () { if (!window.CU || !document.querySelector('.nav-item[data-page="' + QE + '"]')) return; clearInterval(st0); if (localStorage.getItem('tw_qe_start') && !/[?&]go=/.test(location.search)) setTimeout(function () { try { go(QE); } catch (e) {} }, 600); }, 700);
  })();

  /* ═════════════ 18 · OFFLINE ═════════════ */
  var wasOff = false, lastPending = 0;
  function pending() { try { return window.TWSync && TWSync.pendingCount ? TWSync.pendingCount() : 0; } catch (e) { return 0; } }
  setInterval(function () {
    if (!window.CU) return;
    var off = navigator.onLine === false || (window.TWSync && TWSync.isConnected && TWSync.isConnected() === false && navigator.onLine === false), n = (off || wasOff) ? pending() : 0, bar = $i('tw-off');   /* 9.99.48: counting waiting entries re-read every record — only needed while offline (it froze Firefox every 1.5 s) */
    if (off) {
      if (!bar) { bar = document.createElement('div'); bar.id = 'tw-off'; document.body.appendChild(bar); }
      bar.className = 'off'; bar.innerHTML = '📴 <b>No signal</b> — keep working. Entries are saved on this ' + (innerWidth < 800 ? 'phone' : 'device') + ' and sent by themselves when the signal returns.' + (n ? ' <b>' + n + ' waiting to send.</b>' : '') + ' <small>Photos and files need signal.</small>';
      wasOff = true; lastPending = Math.max(lastPending, n);
    } else if (wasOff) {
      if (n > 0) { if (bar) { bar.className = 'sync'; bar.innerHTML = '📡 Signal back — sending ' + n + ' waiting entr' + (n === 1 ? 'y' : 'ies') + '…'; } try { TWSync.syncNow(); } catch (e) {} }
      else { if (bar) { bar.className = 'done'; bar.innerHTML = '✓ All entries sent'; setTimeout(function () { var b = $i('tw-off'); if (b && b.className === 'done') b.remove(); }, 4000); } wasOff = false; lastPending = 0; }
    } else if (bar && bar.className === 'done') { /* leave */ }
  }, 1500);
  window.addEventListener('online', function () { try { TWSync.syncNow(); } catch (e) {} });

  /* ═════════════ 8 · ACCESS CHECK FOR NEW SECTIONS ═════════════ */
  var NEWP = [['work-files', 'Work Files'], ['port-calls', 'Port of Call'], ['lube-oil', 'Lube Oil'], ['off-hire', 'Off Hire'], ['pms', 'Planned Maintenance'], ['engine-history', 'Engine History'], ['crew-attendance', 'Crew Attendance'], ['office-docs', 'Office Documents'], ['tug-profit', 'Tug Profitability'], ['yoy', 'Year on Year'], ['trip-register', 'Trip Register']];
  function accPanel() {
    var host = $i('p-access-map'); if (!host || !master() || !window.TWAM || host.querySelector('#tw-acc-new')) return;
    var ps = TWAM.people(); if (!ps.length) return;
    var pages = NEWP.filter(function (p) { return document.querySelector('.nav-item[data-page="' + p[0] + '"]'); });
    var ackd = ((DB.masterConfig || {}).accNewSeen || []), todo = 0;
    var rows = pages.map(function (p) { return '<tr' + (ackd.indexOf(p[0]) >= 0 ? ' class="seen"' : '') + '><td><b>' + E(p[1]) + '</b></td>' + ps.map(function (u) { var c = TWAM.cellInfo(u, p[0]); if (ackd.indexOf(p[0]) < 0) todo++; return '<td><select class="fi" onchange="twAmSetCell(\'' + J(u.username) + '\',\'' + J(p[0]) + '\',this.value)">' + TWAM.levels.map(function (l) { return '<option value="' + l[0] + '"' + (c.lvl === l[0] ? ' selected' : '') + '>' + l[1] + ' ' + l[2] + '</option>'; }).join('') + '</select></td>'; }).join('') + '<td><label style="font-size:11.5px;white-space:nowrap"><input type="checkbox"' + (ackd.indexOf(p[0]) >= 0 ? ' checked' : '') + ' onchange="twAccNewSeen(\'' + J(p[0]) + '\',this.checked)"> checked</label></td></tr>'; }).join('');
    var d = document.createElement('details'); d.id = 'tw-acc-new'; d.className = 'data-card'; d.open = pages.some(function (p) { return ackd.indexOf(p[0]) < 0; });
    d.innerHTML = '<summary>🆕 New sections — decide who sees them <small>' + pages.filter(function (p) { return ackd.indexOf(p[0]) < 0; }).length + ' not checked yet</small></summary><div style="overflow:auto"><table class="tw-brc-t"><thead><tr><th>Section</th>' + ps.map(function (u) { return '<th>' + E(u.name) + '<small>' + E(u.role) + '</small></th>'; }).join('') + '<th></th></tr></thead><tbody>' + rows + '</tbody></table></div>';
    var hdr = host.querySelector('.page-hdr'); if (hdr) hdr.insertAdjacentElement('afterend', d); else host.insertBefore(d, host.firstChild);
  }
  window.twAccNewSeen = function (pg, on) { DB.masterConfig = DB.masterConfig || {}; var L = DB.masterConfig.accNewSeen = DB.masterConfig.accNewSeen || []; var i = L.indexOf(pg); if (on && i < 0) L.push(pg); if (!on && i >= 0) L.splice(i, 1); try { saveDB(); } catch (e) {} var d = $i('tw-acc-new'); if (d) d.remove(); accPanel(); };
  setInterval(function () { try { accPanel(); } catch (e) {} }, 1200);
  if (typeof twAlertItems === 'function') {
    var oAI = twAlertItems;
    twAlertItems = window.twAlertItems = function () {
      var l = oAI.apply(this, arguments);
      try { if (master()) { var ack = ((DB.masterConfig || {}).accNewSeen || []), left = NEWP.filter(function (p) { return ack.indexOf(p[0]) < 0 && document.querySelector('.nav-item[data-page="' + p[0] + '"]'); }); if (left.length && (DB.accounts || []).some(function (a) { return a && a.role !== 'master'; })) { var key = 'accnew|' + left.map(function (p) { return p[0]; }).join(','); if (!l.some(function (i) { return i.key === key; })) l.push({ key: key, kind: 'Access', icon: '🔷', who: 'Access Map', date: null, days: null, sev: 'soon', page: 'access-map', open: "go('access-map')", what: left.length + ' new section(s) — decide who can see them', note: left.map(function (p) { return p[1]; }).join(', '), ack: typeof twAlAckOf === 'function' ? twAlAckOf(key) : null }); } } } catch (e) {}
      return l;
    };
  }

  var st = document.createElement('style');
  st.textContent = '.tw-rh-i{border-bottom:1px solid var(--b1,#eef0f3);padding:8px 2px;font-size:12.5px}.tw-rh-i .ev{margin-left:8px;font-size:10.5px;font-weight:800;border-radius:6px;padding:1px 6px;background:#e0f2fe;color:#075985}.tw-rh-i .ev.created{background:#dcfce7;color:#166534}.tw-rh-i .ev.deleted{background:#fee2e2;color:#991b1b}.tw-rh-i table{width:100%;margin-top:4px;border-collapse:collapse}.tw-rh-i td{padding:2px 6px;font-size:12px;vertical-align:top}.tw-rh-i td:first-child{color:var(--t3);width:28%}'
    + '.tw-ng{background:#fefce8;border:1px solid #fde68a;border-radius:10px;padding:5px 8px;margin-top:4px;font-size:12px;color:#713f12}.tw-ng button{border:0;border-radius:999px;padding:2px 9px;margin-left:6px;font-weight:800;cursor:pointer;background:#ca8a04;color:#fff;font-size:11px}.tw-ng button.x{background:transparent;color:#713f12}'
    + '.tw-nt-g{border:1px solid var(--b1,#eef0f3);border-radius:12px;padding:8px 10px;margin:0 0 8px;display:flex;flex-direction:column;gap:4px;font-size:13px}.tw-nt-g button{align-self:flex-start;margin-top:4px}'
    + '.tw-qe{max-width:640px;margin:0 auto}.tw-qe-h{display:flex;gap:10px;align-items:center;justify-content:space-between;margin:0 0 12px}.tw-qe-h b{display:block;font-size:20px}.tw-qe-h small{color:var(--t3)}.tw-qe-h select{width:auto;font-size:15px;font-weight:700}'
    + '.tw-qe-g{display:grid;grid-template-columns:1fr 1fr;gap:10px}.tw-qe-g button{border:1px solid var(--b1,#e5e7eb);background:var(--s1,#fff);border-radius:18px;padding:18px 12px;display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer;min-height:118px;box-shadow:0 2px 6px rgba(15,23,42,.05)}.tw-qe-g button:active{transform:scale(.98)}.tw-qe-g i{font-style:normal;font-size:34px}.tw-qe-g b{font-size:15px;color:var(--t1)}.tw-qe-g small{font-size:11.5px;color:var(--t3);text-align:center}.tw-qe-g button.ok{border-color:#86efac;background:#f0fdf4}.tw-qe-g button.warn{border-color:#fca5a5;background:#fef2f2}.tw-qe-s{display:flex;gap:8px;align-items:center;justify-content:center;margin:14px 0;font-size:12.5px;color:var(--t3)}'
    + '#tw-off{position:fixed;left:50%;bottom:12px;transform:translateX(-50%);z-index:10095;border-radius:14px;padding:9px 14px;font-size:12.5px;max-width:94vw;box-shadow:0 12px 30px rgba(15,23,42,.25)}#tw-off.off{background:#1f2937;color:#fff}#tw-off.sync{background:#1d4ed8;color:#fff}#tw-off.done{background:#16a34a;color:#fff}#tw-off small{opacity:.75}'
    + '#tw-acc-new{margin:0 0 12px;padding:0}#tw-acc-new>summary{cursor:pointer;padding:10px 14px;font-weight:800;list-style:none}#tw-acc-new>summary small{font-weight:600;color:#b45309;margin-left:8px}#tw-acc-new tr.seen td{opacity:.6}#tw-acc-new select{padding:3px 6px;font-size:11.5px;min-width:120px}#tw-acc-new th small{display:block;font-weight:500}';
  document.head.appendChild(st);
})();
