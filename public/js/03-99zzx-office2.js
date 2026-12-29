/* ═══════════════════════════════════════════════════════════════════════
   9.99.57
   👷 Hiring — CV / certificates / ID are really uploaded now (several files),
      shown on the card and in the review window; ✏️ Edit fixes any detail
      and adds or removes attachments (admins any time, the person who
      submitted while it is pending).
   ⚓ Drydock log & report — for a docking in progress, add small entries as
      things are found: date · engine / area · what kind (finding, work done,
      part needed, part received, waiting, test, note) · one line · photos.
      Findings and parts get "fixed" / "received" ticks. The report writes
      itself from the log: summary, open points, each area's story, timeline,
      photos, and (Master / Admins) costs. Print / PDF or a WhatsApp update.
   ✨ Sign-in — the logo settles into place once after signing in.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function fd(d) { try { return d ? fmtDate(d) : '—'; } catch (e) { return d || '—'; } }
  function vn(id) { try { return vname(id); } catch (e) { return id; } }
  function money() { return window.twSeesMoney ? twSeesMoney() : !!(window.CU && /master|admin/.test(CU.role || '')); }
  function boss() { return !!(window.CU && /master|admin/.test(CU.role || '')); }
  function nid() { try { return uid(); } catch (e) { return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); } }
  function up(files, folder, cb) {
    if (!files.length) return cb([]);
    if (typeof twUploadMany !== 'function') { uiAlert('Upload is not available right now.'); return cb([]); }
    try { toast('Uploading ' + files.length + ' file' + (files.length > 1 ? 's' : '') + '…'); } catch (e) {}
    twUploadMany(files.map(function (f) { return { file: f, key: 'doc', label: f.name }; }), folder, function (u) { cb((u || []).map(function (x) { return { name: x.name, url: x.url, type: x.type, at: new Date().toISOString(), by: window.CU ? CU.name : '' }; })); });
  }
  function filesOf(id) { var el = $i(id); return el && el.files ? [].slice.call(el.files) : []; }

  /* ═══════════════ 👷 hiring ═══════════════ */
  var tH = setInterval(function () {
    if (typeof window.submitHireRequest !== 'function' || window.submitHireRequest.__tw57) return; clearInterval(tH);
    var oS = window.submitHireRequest;
    window.submitHireRequest = function () {
      var cv = filesOf('hc-cv'), ct = filesOf('hc-cert'), n0 = (DB.hireRequests || []).length;
      var r = oS.apply(this, arguments);
      var L = DB.hireRequests || [], h = L.length > n0 ? L[L.length - 1] : null;
      if (h && (cv.length || ct.length)) {
        up(cv, 'hiring/' + h.id, function (a) { up(ct, 'hiring/' + h.id, function (b) {
          h.files = (h.files || []).concat(a.map(function (f) { f.label = 'CV'; return f; }), b.map(function (f) { f.label = 'Certificate / ID'; return f; }));
          try { saveDB(); renderHiring('All'); } catch (e) {}
          if (a.length + b.length < cv.length + ct.length) uiAlert('Some files did not upload — open ✏️ Edit on the card to attach them again.');
        }); });
      }
      ['hc-cv', 'hc-cert'].forEach(function (k) { if ($i(k)) $i(k).value = ''; });
      return r;
    };
    window.submitHireRequest.__tw57 = 1; try { submitHireRequest = window.submitHireRequest; } catch (e) {}
    var oR = window.openHireReview;
    if (typeof oR === 'function') {
      window.openHireReview = function (id) {
        var r = oR.apply(this, arguments), h = (DB.hireRequests || []).filter(function (x) { return x && x.id === id; })[0], d = $i('hr-candidate-details');
        if (h && d && (h.files || []).length) d.insertAdjacentHTML('beforeend', '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">' + h.files.map(function (f) { return '<a href="' + E(f.url) + '" target="_blank" rel="noopener" class="chip chip-muted" style="font-size:11px">📎 ' + E(f.label ? f.label + ': ' : '') + E(f.name) + '</a>'; }).join('') + '</div>');
        return r;
      };
      try { openHireReview = window.openHireReview; } catch (e) {}
    }
  }, 400);
  setTimeout(function () { clearInterval(tH); }, 30000);

  var HF = [['name', 'Name *'], ['mob', 'Mobile *'], ['role', 'Role'], ['vessel', 'Vessel', 'v'], ['dob', 'Date of birth', 'date'], ['addr', 'Address'], ['exp', 'Experience'], ['prevEmployer', 'Previous employer'], ['indos', 'INDOS'], ['cdc', 'CDC'], ['askingSal', 'Asking salary ₹/mo', 'num'], ['offerSal', 'Recommended ₹/mo', 'num'], ['notes', 'Assessment', 'area']];
  window.twHireEdit = function (id) {
    var h = (DB.hireRequests || []).filter(function (x) { return x && x.id === id; })[0]; if (!h) return;
    if (!(boss() || (h.status === 'Pending' && window.CU && h.submittedBy === CU.name))) return uiAlert('Only Admins, or the person who submitted it while it is pending, can edit.');
    var o = $i('tw-he'); if (o) o.remove(); o = document.createElement('div'); o.id = 'tw-he'; o.className = 'overlay on';
    var fld = function (f) {
      var v = h[f[0]] == null ? '' : h[f[0]], inp;
      if (f[2] === 'v') inp = '<select class="fi" data-f="vessel"><option value="">—</option>' + (DB.vessels || []).filter(Boolean).map(function (x) { return '<option value="' + E(x.id) + '"' + (x.id === v ? ' selected' : '') + '>' + E(x.name) + '</option>'; }).join('') + '</select>';
      else if (f[2] === 'area') inp = '<textarea class="fi" rows="2" data-f="' + f[0] + '">' + E(v) + '</textarea>';
      else inp = '<input class="fi" data-f="' + f[0] + '" type="' + (f[2] === 'date' ? 'date' : f[2] === 'num' ? 'number' : 'text') + '" value="' + E(v) + '">';
      return '<div class="fg"' + (f[2] === 'area' || f[0] === 'addr' ? ' style="grid-column:1/-1"' : '') + '><label class="fl">' + f[1] + '</label>' + inp + '</div>';
    };
    var files = function () { return (h.files || []).map(function (f, i) { return '<div style="display:flex;gap:8px;align-items:center;font-size:13px;padding:3px 0"><a href="' + E(f.url) + '" target="_blank" rel="noopener">📎 ' + E(f.label ? f.label + ': ' : '') + E(f.name) + '</a><button class="btn btn-ghost btn-sm" onclick="twHireRmFile(\'' + E(h.id) + '\',' + i + ')" title="Remove">✕</button></div>'; }).join('') || '<div style="font-size:12px;color:var(--t3)">No files attached yet.</div>'; };
    o.innerHTML = '<div class="modal" style="max-width:640px"><div class="modal-title">✏️ ' + E(h.name) + ' <span class="chip" style="font-size:11px">' + E(h.status) + '</span></div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:0 12px">' + HF.map(fld).join('') + '</div>'
      + '<div style="font-weight:700;margin:10px 0 4px">📎 Attachments</div><div id="tw-he-files">' + files() + '</div>'
      + '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px"><select class="fi" id="tw-he-lab" style="width:auto"><option>CV</option><option>Certificate / ID</option><option>COC</option><option>CDC</option><option>Medical</option><option>Other</option></select><input type="file" id="tw-he-up" multiple accept=".pdf,.jpg,.jpeg,.png,.heic,.doc,.docx" class="fi fi-file" style="flex:1"></div>'
      + '<div class="modal-footer"><button class="btn btn-outline" onclick="document.getElementById(\'tw-he\').remove()">Cancel</button><button class="btn btn-primary" onclick="twHireEditSave(\'' + E(h.id) + '\')">💾 Save</button></div></div>';
    o.onclick = function (e) { if (e.target === o) o.remove(); };
    document.body.appendChild(o);
  };
  window.twHireRmFile = function (id, i) {
    var h = (DB.hireRequests || []).filter(function (x) { return x && x.id === id; })[0]; if (!h || !h.files) return;
    var f = h.files.splice(i, 1)[0]; (h.removedFiles = h.removedFiles || []).push(Object.assign({}, f, { removedAt: new Date().toISOString(), removedBy: window.CU ? CU.name : '' }));
    try { saveDB(); } catch (e) {} var o = $i('tw-he'); if (o) { o.remove(); twHireEdit(id); }
  };
  window.twHireEditSave = function (id) {
    var h = (DB.hireRequests || []).filter(function (x) { return x && x.id === id; })[0], o = $i('tw-he'); if (!h || !o) return;
    var ch = [];
    o.querySelectorAll('[data-f]').forEach(function (el) {
      var k = el.getAttribute('data-f'), v = el.value.trim(); if (/Sal$/.test(k)) v = v === '' ? 0 : +v;
      if (String(h[k] == null ? '' : h[k]) !== String(v)) { ch.push(k); h[k] = v; }
    });
    if (!String(h.name || '').trim() || !String(h.mob || '').trim()) return uiAlert('Name and mobile are needed.');
    var fs = filesOf('tw-he-up'), lab = ($i('tw-he-lab') || {}).value || 'Other';
    var fin = function (a) {
      if (a.length) { h.files = (h.files || []).concat(a.map(function (f) { f.label = lab; return f; })); ch.push(a.length + ' file(s)'); }
      (h.edits = h.edits || []).push({ by: window.CU ? CU.name : '', at: new Date().toISOString(), what: ch });
      try { saveDB(); audit('Hiring request edited: ' + h.name + (ch.length ? ' — ' + ch.join(', ') : ''), 'var(--accent)'); toast('💾 Saved', 'var(--ok)'); renderHiring('All'); } catch (e) {}
      o.remove();
    };
    if (fs.length) up(fs, 'hiring/' + h.id, function (a) { if (a.length < fs.length) uiAlert('Some files did not upload — please try again.'); fin(a); }); else fin([]);
  };

  /* ═══════════════ ⚓ drydock log & report ═══════════════ */
  var AREAS = ['Main engine — port', 'Main engine — starboard', 'Generator', 'Gearbox', 'Propeller & shaft', 'Rudder & steering', 'Hull & paint', 'Deck & fittings', 'Electrical', 'Pumps & piping', 'Fire & safety', 'Accommodation', 'Other'];
  var TYPES = [['find', '🔍', 'Finding'], ['work', '🔧', 'Work done'], ['part', '📦', 'Part needed'], ['got', '✅', 'Part received'], ['wait', '⏳', 'Waiting'], ['test', '🧪', 'Test / trial'], ['note', '📝', 'Note']];
  function T(k) { return TYPES.filter(function (t) { return t[0] === k; })[0] || TYPES[6]; }
  /* custom areas come from the log entries themselves — staff can not write Master settings (security rules), so nothing is saved there */
  var EXTRA = [];
  function areas() { var m = (DB.masterConfig && DB.masterConfig.ddAreas) || [], seen = {}; (DB.drydocks || []).forEach(function (d) { ((d && d.log) || []).forEach(function (x) { if (x && x.area) seen[x.area] = 1; }); }); var all = m.concat(Object.keys(seen), EXTRA); return AREAS.concat(all.filter(function (a, i) { return AREAS.indexOf(a) < 0 && all.indexOf(a) === i; })); }
  function dd(id) { return (DB.drydocks || []).filter(function (x) { return x && x.id === id; })[0]; }
  function daysSo(d) { if (!d.dockIn) return null; var e = d.dockOut || td(); return Math.round((Date.parse(e) - Date.parse(d.dockIn)) / 864e5) + 1; }
  function last() { try { return JSON.parse(localStorage.getItem('tw_ddlast') || '{}'); } catch (e) { return {}; } }
  function remember(o) { try { localStorage.setItem('tw_ddlast', JSON.stringify(o)); } catch (e) {} }
  var OPEN = null;
  window.twDdLog = function (id) {
    var d = dd(id); if (!d) return; OPEN = id; d.log = d.log || [];
    var L = last(), lg = d.log.slice().sort(function (a, b) { return (b.date + b.at).localeCompare(a.date + a.at); });
    var openF = d.log.filter(function (x) { return x.type === 'find' && x.st !== 'fixed'; }).length, openP = d.log.filter(function (x) { return x.type === 'part' && x.st !== 'got'; }).length;
    var byDate = {}; lg.forEach(function (x) { (byDate[x.date] = byDate[x.date] || []).push(x); });
    var rows = Object.keys(byDate).sort().reverse().map(function (dt) {
      return '<div class="tw-dl-day">' + fd(dt) + '</div>' + byDate[dt].map(function (x) {
        var t = T(x.type), tick = x.type === 'find' ? (x.st === 'fixed' ? '<button class="btn btn-ghost btn-sm tw-dl-ok" onclick="twDdSt(\'' + E(x.id) + '\',\'\')">✔ fixed</button>' : '<button class="btn btn-outline btn-sm" onclick="twDdSt(\'' + E(x.id) + '\',\'fixed\')">Mark fixed</button>')
          : x.type === 'part' ? (x.st === 'got' ? '<button class="btn btn-ghost btn-sm tw-dl-ok" onclick="twDdSt(\'' + E(x.id) + '\',\'\')">✔ received</button>' : '<button class="btn btn-outline btn-sm" onclick="twDdSt(\'' + E(x.id) + '\',\'got\')">Mark received</button>') : '';
        return '<div class="tw-dl-e' + ((x.type === 'find' && x.st !== 'fixed') || (x.type === 'part' && x.st !== 'got') ? ' open' : '') + '"><div class="tw-dl-i">' + t[1] + '</div><div style="flex:1;min-width:0"><div><b>' + E(x.area) + '</b> · <span style="color:var(--t3)">' + t[2] + '</span></div><div>' + E(x.text) + '</div>'
          + ((x.photos || []).length ? '<div class="tw-dl-ph">' + x.photos.map(function (p) { return '<a href="' + E(p.url) + '" target="_blank" rel="noopener"><img src="' + E(p.url) + '" alt="" loading="lazy"></a>'; }).join('') + '</div>' : '')
          + '<div class="tw-dl-by">' + E(x.by || '') + (x.cost && money() ? ' · ₹' + Number(x.cost).toLocaleString('en-IN') : '') + '</div></div><div class="tw-dl-a">' + tick + ((boss() || (window.CU && x.by === CU.name)) ? '<button class="btn btn-ghost btn-sm" title="Delete" onclick="twDdDel(\'' + E(x.id) + '\')">🗑</button>' : '') + '</div></div>';
      }).join('');
    }).join('');
    var o = $i('tw-ddl'); if (o) o.remove(); o = document.createElement('div'); o.id = 'tw-ddl'; o.className = 'overlay on';
    o.innerHTML = '<div class="modal" style="max-width:820px;width:96vw"><div class="modal-hdr"><div class="modal-title">⚓ ' + E(vn(d.vessel)) + ' — ' + E(d.yard || 'drydock') + '</div><button class="modal-close" onclick="document.getElementById(\'tw-ddl\').remove()">✕</button></div>'
      + '<div class="modal-body" style="max-height:80vh;overflow:auto"><div style="font-size:12.5px;color:var(--t3);margin-bottom:10px">' + (d.dockIn ? 'In ' + fd(d.dockIn) : '') + (d.dockOut ? ' · out ' + fd(d.dockOut) : ' · still in dock') + (daysSo(d) ? ' · day ' + daysSo(d) : '') + ' · <b style="color:' + (openF ? '#b45309' : 'var(--ok)') + '">' + openF + ' open finding' + (openF === 1 ? '' : 's') + '</b> · <b style="color:' + (openP ? '#b45309' : 'var(--ok)') + '">' + openP + ' part' + (openP === 1 ? '' : 's') + ' awaited</b></div>'
      + '<div class="tw-dl-add"><input class="fi" type="date" id="ddl-date" value="' + td() + '"><select class="fi" id="ddl-area">' + areas().map(function (a) { return '<option' + (a === L.area ? ' selected' : '') + '>' + E(a) + '</option>'; }).join('') + '<option value="__new">➕ Other area…</option></select>'
      + '<select class="fi" id="ddl-type">' + TYPES.map(function (t) { return '<option value="' + t[0] + '"' + (t[0] === (L.type || 'find') ? ' selected' : '') + '>' + t[1] + ' ' + t[2] + '</option>'; }).join('') + '</select>'
      + '<input class="fi" id="ddl-text" placeholder="One line — e.g. crankshaft bearing No. 3 worn, liner scored" style="flex:1 1 280px">'
      + (money() ? '<input class="fi" id="ddl-cost" type="number" min="0" placeholder="₹ (optional)" style="width:120px">' : '')
      + '<label class="btn btn-outline btn-sm" style="cursor:pointer">📷 Photos<input type="file" id="ddl-ph" accept="image/*" multiple capture="environment" style="display:none" onchange="this.parentNode.firstChild.textContent=this.files.length?\'📷 \'+this.files.length+\' \':\'📷 Photos\'"></label>'
      + '<button class="btn btn-primary" onclick="twDdAdd()">➕ Add</button></div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0"><button class="btn btn-primary btn-sm" onclick="twDdReport(\'' + E(id) + '\')">📄 Report (print / PDF)</button><button class="btn btn-outline btn-sm" onclick="twDdWa(\'' + E(id) + '\',1)">📲 Today\'s update</button><button class="btn btn-outline btn-sm" onclick="twDdWa(\'' + E(id) + '\',0)">📲 Full summary</button></div>'
      + (rows || '<div class="empty" style="padding:16px">Nothing logged yet. Add the first line above — e.g. "🔧 Work done · Main engine — port · both engines taken to the workshop".</div>') + '</div></div>';
    o.onclick = function (e) { if (e.target === o) o.remove(); };
    document.body.appendChild(o);
    var a = $i('ddl-area'); a.onchange = function () { if (a.value !== '__new') return; var n = prompt('Name of the area / machinery:'); if (!n) { a.selectedIndex = 0; return; } n = n.trim(); EXTRA.push(n); var op = document.createElement('option'); op.textContent = n; a.insertBefore(op, a.lastChild); a.value = n; };
    var t = $i('ddl-text'); t.onkeydown = function (e) { if (e.key === 'Enter') twDdAdd(); }; setTimeout(function () { t.focus(); }, 50);
  };
  window.twDdAdd = function () {
    var d = dd(OPEN); if (!d) return; var g = function (k) { return (($i(k) || {}).value || '').trim(); };
    var text = g('ddl-text'); if (!text) { uiAlert('Write one line about it.'); return; }
    var e = { id: nid(), date: g('ddl-date') || td(), area: g('ddl-area'), type: g('ddl-type') || 'note', text: text, cost: +g('ddl-cost') || 0, by: window.CU ? CU.name : '', at: new Date().toISOString(), photos: [] };
    remember({ area: e.area, type: e.type });
    var ph = filesOf('ddl-ph');
    up(ph, 'drydock/' + d.id, function (a) {
      e.photos = a; d.log = d.log || []; d.log.push(e);
      if (ph.length && a.length < ph.length) uiAlert('Some photos did not upload — the entry was saved.');
      try { saveDB(); audit('Drydock log — ' + vn(d.vessel) + ': ' + T(e.type)[2] + ' · ' + e.area + ' · ' + text, 'var(--accent)'); } catch (er) {}
      twDdLog(d.id);
    });
  };
  window.twDdSt = function (eid, st) { var d = dd(OPEN); if (!d) return; (d.log || []).forEach(function (x) { if (x.id === eid) { x.st = st; x.stOn = td(); x.stBy = window.CU ? CU.name : ''; } }); try { saveDB(); } catch (e) {} twDdLog(d.id); };
  window.twDdDel = function (eid) {
    var d = dd(OPEN); if (!d) return; var x = (d.log || []).filter(function (y) { return y.id === eid; })[0]; if (!x) return;
    var go = function () { d.log = d.log.filter(function (y) { return y.id !== eid; }); (d.logDeleted = d.logDeleted || []).push(Object.assign({}, x, { deletedBy: window.CU ? CU.name : '', deletedAt: new Date().toISOString() })); try { saveDB(); } catch (e) {} twDdLog(d.id); };
    if (typeof uiConfirm === 'function') uiConfirm('Delete this line? "' + x.text + '"', go); else if (confirm('Delete this line?')) go();
  };
  function summary(d) {
    var lg = (d.log || []).slice().sort(function (a, b) { return (a.date + a.at).localeCompare(b.date + b.at); }), by = {};
    lg.forEach(function (x) { (by[x.area] = by[x.area] || []).push(x); });
    return { lg: lg, by: by, openF: lg.filter(function (x) { return x.type === 'find' && x.st !== 'fixed'; }), openP: lg.filter(function (x) { return x.type === 'part' && x.st !== 'got'; }), fixed: lg.filter(function (x) { return x.type === 'find' && x.st === 'fixed'; }), work: lg.filter(function (x) { return x.type === 'work'; }), cost: lg.reduce(function (s, x) { return s + (+x.cost || 0); }, 0) };
  }
  window.twDdWa = function (id, onlyToday) {
    var d = dd(id); if (!d) return; var S = summary(d), t = td();
    var L = onlyToday ? S.lg.filter(function (x) { return x.date === t; }) : S.lg;
    var lines = ['*⚓ ' + vn(d.vessel) + ' — ' + (d.yard || 'drydock') + '*' + (daysSo(d) ? ' · day ' + daysSo(d) : ''), onlyToday ? '_Update ' + fd(t) + '_' : '_Summary to ' + fd(t) + '_', ''];
    if (onlyToday) { if (!L.length) lines.push('No entries today.'); L.forEach(function (x) { lines.push(T(x.type)[1] + ' ' + x.area + ': ' + x.text); }); }
    else Object.keys(S.by).forEach(function (a) { lines.push('*' + a + '*'); S.by[a].forEach(function (x) { lines.push(T(x.type)[1] + ' ' + x.text + (x.st === 'fixed' ? ' ✔ fixed' : x.st === 'got' ? ' ✔ received' : '')); }); lines.push(''); });
    lines.push('', 'Open findings: ' + S.openF.length + ' · Parts awaited: ' + S.openP.length);
    var txt = lines.join('\n');
    try { navigator.clipboard.writeText(txt); toast('Copied — paste it in WhatsApp', 'var(--ok)'); } catch (e) {}
    window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(txt), '_blank');
  };
  window.twDdReport = function (id) {
    var d = dd(id); if (!d) return; var S = summary(d), M = money();
    var li = function (x, showArea) { return '<li>' + T(x.type)[1] + ' ' + (showArea ? '<b>' + E(x.area) + ':</b> ' : '') + E(x.text) + ' <span class="m">' + fd(x.date) + (x.st === 'fixed' ? ' · fixed ' + fd(x.stOn) : x.st === 'got' ? ' · received ' + fd(x.stOn) : '') + (M && x.cost ? ' · ₹' + Number(x.cost).toLocaleString('en-IN') : '') + '</span></li>'; };
    var h = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Drydock report — ' + E(vn(d.vessel)) + '</title><style>body{font-family:Arial,Helvetica,sans-serif;color:#0f172a;margin:26px;font-size:12.5px}h1{font-size:21px;margin:0;color:#0b2545}h2{font-size:15px;margin:18px 0 6px;color:#0b2545;border-bottom:2px solid #e2e8f0;padding-bottom:3px}'
      + '.sub{color:#64748b;margin-top:3px}.ks{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.k{border:1px solid #cbd5e1;border-radius:10px;padding:7px 12px;color:#475569}.k b{display:block;font-size:17px;color:#0f172a}ul{margin:4px 0 8px;padding-left:20px}li{margin:3px 0}.m{color:#64748b;font-size:11px}'
      + '.ph{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.ph img{width:150px;height:110px;object-fit:cover;border-radius:6px;border:1px solid #e2e8f0}table{border-collapse:collapse;width:100%}td,th{border:1px solid #cbd5e1;padding:4px 6px;text-align:left;vertical-align:top}th{background:#f1f5f9}'
      + '@media print{.np{display:none}body{margin:12mm}h2{break-after:avoid}li,tr{break-inside:avoid}}</style></head><body>'
      + '<div class="np" style="margin-bottom:10px"><button onclick="print()" style="padding:8px 14px;font-size:14px">🖨 Print / Save as PDF</button></div>'
      + '<div style="display:flex;align-items:center;gap:12px"><img src="' + location.origin + '/icons/favicon.svg" width="44" height="44" alt=""><div><h1>Drydock report — ' + E(vn(d.vessel)) + '</h1><div class="sub">' + E(d.yard || '') + (d.location ? ', ' + E(d.location) : '') + ' · ' + E(d.type || '') + ' · in ' + fd(d.dockIn) + (d.dockOut ? ' · out ' + fd(d.dockOut) : ' · still in dock') + ' · report of ' + fd(td()) + '</div></div></div>'
      + (d.reason ? '<p><b>Reason for docking:</b> ' + E(d.reason) + '</p>' : '')
      + '<div class="ks"><div class="k"><b>' + (daysSo(d) || '—') + '</b>days in dock</div><div class="k"><b>' + S.openF.length + '</b>open findings</div><div class="k"><b>' + S.fixed.length + '</b>findings fixed</div><div class="k"><b>' + S.openP.length + '</b>parts awaited</div><div class="k"><b>' + S.work.length + '</b>jobs done</div>' + (M && S.cost ? '<div class="k"><b>₹' + S.cost.toLocaleString('en-IN') + '</b>costs logged</div>' : '') + '</div>';
    if (S.openF.length || S.openP.length) h += '<h2>⚠️ Still open</h2><ul>' + S.openF.concat(S.openP).map(function (x) { return li(x, 1); }).join('') + '</ul>';
    Object.keys(S.by).forEach(function (a) {
      var L = S.by[a], ph = []; L.forEach(function (x) { (x.photos || []).forEach(function (p) { ph.push(p); }); });
      h += '<h2>' + E(a) + '</h2><ul>' + L.map(function (x) { return li(x, 0); }).join('') + '</ul>' + (ph.length ? '<div class="ph">' + ph.slice(0, 12).map(function (p) { return '<img src="' + E(p.url) + '" alt="">'; }).join('') + '</div>' : '');
    });
    if (!S.lg.length) h += '<p>Nothing logged yet.</p>';
    if ((d.works || []).length) h += '<h2>Works list</h2><table><tr><th>Job</th><th>Status</th>' + (M ? '<th>Cost</th>' : '') + '</tr>' + d.works.map(function (w) { return '<tr><td>' + E(w.job || '') + '</td><td>' + E(w.status || '') + '</td>' + (M ? '<td>' + (w.cost ? '₹' + Number(w.cost).toLocaleString('en-IN') : '') + '</td>' : '') + '</tr>'; }).join('') + '</table>';
    h += '<h2>Day by day</h2><table><tr><th>Date</th><th>Area</th><th>What</th><th>By</th></tr>' + S.lg.map(function (x) { return '<tr><td style="white-space:nowrap">' + fd(x.date) + '</td><td>' + E(x.area) + '</td><td>' + T(x.type)[1] + ' ' + E(x.text) + '</td><td>' + E(x.by || '') + '</td></tr>'; }).join('') + '</table>';
    var w = window.open('', '_blank'); if (!w) return uiAlert('Allow pop-ups to open the report.'); w.document.write(h + '</body></html>'); w.document.close();
  };
  /* "📓 Log & report" on every docking card */
  try { TWUI.ensure('dd-log-btn', function () {
    var p = $i('p-drydock'); if (!p || !p.classList.contains('on')) return;
    p.querySelectorAll('[onclick*="editDrydock(\'"]').forEach(function (b) {
      if (b.__twDl) return; b.__twDl = 1; var m = (b.getAttribute('onclick') || '').match(/editDrydock\('([^']+)'\)/); if (!m) return;
      var d = dd(m[1]); if (!d) return; var n = (d.log || []).length, of = (d.log || []).filter(function (x) { return (x.type === 'find' && x.st !== 'fixed') || (x.type === 'part' && x.st !== 'got'); }).length;
      var nb = document.createElement('button'); nb.className = 'btn ' + (d.status === 'Completed' ? 'btn-outline' : 'btn-primary') + ' btn-sm'; nb.style.marginRight = '6px';
      nb.textContent = '📓 Log & report' + (n ? ' (' + n + (of ? ' · ' + of + ' open' : '') + ')' : ''); nb.onclick = function (e) { e.stopPropagation(); twDdLog(d.id); };
      b.parentNode.insertBefore(nb, b);
    });
  }); } catch (e) {}

  /* ═══════════════ 🗑 one Recycle-bin entry per delete ═══════════════
     Some delete paths sent the same record to the bin twice → "2 items deleted"
     and a duplicate in the bin. A second copy of the same record within 8 s is ignored. */
  var tB = setInterval(function () {
    var f = window.recordToRecentDeletes; if (typeof f !== 'function' || !f.__tw || f.__tw57) return; clearInterval(tB);
    var recent = {};
    var w = function (col, item) {
      if (item) { var k = col + '|' + (item.id != null ? item.id : JSON.stringify(item).slice(0, 200)), now = Date.now();
        if (recent[k] && now - recent[k] < 8000) return; recent[k] = now; }
      return f.apply(this, arguments);
    };
    Object.keys(f).forEach(function (k) { w[k] = f[k]; }); w.__tw57 = 1; window.recordToRecentDeletes = w; try { recordToRecentDeletes = w; } catch (e) {}
  }, 500);
  setTimeout(function () { clearInterval(tB); }, 60000);

  /* ═══════════════ ✨ sign-in ═══════════════ */
  var typed = false;   /* only after a real sign-in on this screen — not on every refresh */
  function loginVisible() { var l = $i('login-screen'); if (!l) return false; var cs = getComputedStyle(l); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05; }
  ['pointerdown', 'keydown'].forEach(function (ev) { document.addEventListener(ev, function (e) { if (e.target && e.target.closest && e.target.closest('#login-screen')) typed = true; }, true); });
  function play() {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    window.__twHelloAt = Date.now(); var o = document.createElement('div'); o.id = 'tw-hello';
    o.innerHTML = '<div class="tw-hello-in"><div class="tw-hello-lg"><i></i><img src="/icons/favicon.svg" alt=""></div><div class="tw-hello-n">' + E(window.CU && CU.name ? 'Welcome, ' + String(CU.name).charAt(0) + String(CU.name).slice(1).toLowerCase() : 'Welcome') + '</div></div>';
    document.body.appendChild(o);
    setTimeout(function () { o.classList.add('out'); }, 950);
    setTimeout(function () { o.remove(); }, 1400);
  }
  /* once per opening of TugWatch in a tab (sign-in, PIN, fingerprint or saved session) — and again after a fresh sign-in; never on a plain refresh */
  function seen() { try { return sessionStorage.getItem('tw_hello') === '1'; } catch (e) { return false; } }
  function mark() { try { sessionStorage.setItem('tw_hello', '1'); } catch (e) {} }
  setInterval(function () {
    if (!typed && seen()) return;   /* nothing to do: no work while the app is in use */
    var ready = window.CU && !loginVisible() && document.querySelector('.page.on');
    if (!ready) return;
    typed = false; mark(); play();
  }, 150);

  var st = document.createElement('style');
  st.textContent = '.tw-dl-add{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px;border:1px solid var(--b1);border-radius:12px;background:var(--bg2,#f8fafc)}.tw-dl-add .fi{width:auto;height:38px}'
    + '.tw-dl-day{font-weight:800;font-size:12.5px;color:var(--t3);margin:14px 0 6px;text-transform:uppercase;letter-spacing:.4px}'
    + '.tw-dl-e{display:flex;gap:10px;align-items:flex-start;padding:9px 11px;border:1px solid var(--b1);border-radius:12px;margin-bottom:7px;background:var(--s1,#fff);font-size:13px}.tw-dl-e.open{border-left:4px solid #f59e0b}.tw-dl-i{font-size:18px;line-height:1.2}'
    + '.tw-dl-by{font-size:11px;color:var(--t3);margin-top:2px}.tw-dl-a{display:flex;gap:4px;align-items:center}.tw-dl-ok{color:var(--ok)!important}.tw-dl-ph{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.tw-dl-ph img{width:72px;height:56px;object-fit:cover;border-radius:6px;border:1px solid var(--b1)}'
    + '#tw-hello{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;background:rgba(10,31,61,.55);animation:twHiBg .35s ease-out;pointer-events:none}#tw-hello.out{opacity:0;transition:opacity .4s ease}'
    + '.tw-hello-in{display:flex;flex-direction:column;align-items:center;gap:14px}.tw-hello-in img{width:96px;height:96px;border-radius:24px;box-shadow:0 18px 40px -12px rgba(0,0,0,.45);animation:twHiLogo .75s cubic-bezier(.2,.9,.25,1.15)}'
    + '.tw-hello-lg{position:relative;width:96px;height:96px}.tw-hello-lg img{position:relative}.tw-hello-lg i{position:absolute;inset:0;border-radius:28px;border:2px solid rgba(255,255,255,.7);animation:twHiRing .9s .35s ease-out backwards;opacity:0}'
    + '@keyframes twHiRing{from{opacity:.9;transform:scale(1)}to{opacity:0;transform:scale(1.7)}}'
    + '.tw-hello-n{color:#fff;font:700 20px/1.2 Inter,system-ui,sans-serif;animation:twHiTxt .5s .25s ease-out backwards}'
    + '@keyframes twHiBg{from{opacity:0}to{opacity:1}}@keyframes twHiLogo{from{opacity:0;transform:scale(.6) rotate(-90deg)}to{opacity:1;transform:none}}@keyframes twHiTxt{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}'
    + '@media (prefers-reduced-motion: reduce){#tw-hello{display:none}}';
  document.head.appendChild(st);
})();
