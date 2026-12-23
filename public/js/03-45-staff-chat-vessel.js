/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.36.0 — Office staff, chat with the Master, vessel type
   • Office staff cards tidied: passport photo, name, designation, details, then one row of
     buttons (👁 View · ✏️ Edit · 🪪 ID · ↪ Out · 🗑). 👁 View shows everything with the photo
     and the ID documents; 🖨 Print ID card.
   • Passport-size photo when adding / editing staff (cropped and made small automatically).
   • Editing a staff member no longer wipes the ID files already uploaded.
   • Staff who have the Office Staff section (e.g. MAHEBOOB) can add staff — the button was
     hidden from everyone except admins.
   • Chat: everyone can message the Master directly (👑 name), not only through 🛡 Admins.
   • Edit vessel: Type now has all the tug types (Harbour Tug, Ocean Tug …) like Add Vessel —
     before, editing a tug quietly changed it to "IRS Classed Vessel".
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var esc = function (s) { return typeof twEsc === 'function' ? twEsc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var $i = function (id) { return document.getElementById(id); };
  var fd = function (d) { return d ? (typeof fmtDate === 'function' ? fmtDate(d) : d) : ''; };
  function isBoss() { return !!(window.CU && /master|admin/.test(CU.role || '')); }
  function canAddStaff() {
    if (!window.CU) return false; if (isBoss()) return true;
    var perms = Array.isArray(CU.permissions) ? CU.permissions : [];
    var r = typeof twAccRights === 'function' ? twAccRights('office-staff') : null;
    if (r) return !!r.a;
    return perms.indexOf('office-staff') >= 0;
  }
  function canDelStaff() { if (isBoss()) return true; var r = typeof twAccRights === 'function' ? twAccRights('office-staff') : null; return !!(r && r.d); }
  function list() { DB.officeStaff = DB.officeStaff || []; DB.prevOfficeStaff = DB.prevOfficeStaff || []; return (window._currentOSTab === 'prev' || (typeof _currentOSTab !== 'undefined' && _currentOSTab === 'prev')) ? DB.prevOfficeStaff : DB.officeStaff; }
  function curTab() { try { return _currentOSTab; } catch (e) { return 'curr'; } }
  function initials(n) { return String(n || '?').trim().split(/\s+/).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase(); }
  function photoBox(s, w, h, r) {
    return s.photo ? '<img src="' + esc(s.photo) + '" style="width:' + w + 'px;height:' + h + 'px;object-fit:cover;border-radius:' + (r || 8) + 'px;border:1px solid var(--b2);flex-shrink:0;background:#fff">'
      : '<div style="width:' + w + 'px;height:' + h + 'px;border-radius:' + (r || 8) + 'px;background:var(--accent-dim,#e0ecff);color:var(--accent);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:' + Math.round(w / 3) + 'px;flex-shrink:0">' + esc(initials(s.name)) + '</div>';
  }

  /* ───────────── cards ───────────── */
  var st = document.createElement('style');
  st.textContent = '.tw-os-card{border:1px solid var(--b2);border-radius:14px;padding:14px;background:var(--bg1,#fff);display:flex;flex-direction:column;gap:10px}'
    + '.tw-os-top{display:flex;gap:12px;align-items:flex-start}.tw-os-name{font-size:14.5px;font-weight:800;color:var(--t1);line-height:1.25;word-break:normal;overflow-wrap:break-word}'
    + '.tw-os-role{font-size:12px;color:var(--accent);margin-top:2px}.tw-os-det{font-size:12px;color:var(--t2);line-height:1.7}.tw-os-det span{color:var(--t3)}'
    + '.tw-os-act{display:flex;gap:5px;flex-wrap:nowrap;align-items:center;border-top:1px solid var(--b1);padding-top:10px}.tw-os-act .btn{font-size:12px!important;padding:5px 9px!important;white-space:nowrap;flex:0 0 auto}.tw-os-act [data-os-del]{margin-left:auto}'
    + '#office-staff-grid{grid-template-columns:repeat(auto-fill,minmax(340px,1fr))!important;gap:14px!important}';
  document.head.appendChild(st);

  window.renderOfficeStaff = function () {
    var grid = $i('office-staff-grid'); if (!grid) return;
    DB.officeStaff = DB.officeStaff || []; DB.prevOfficeStaff = DB.prevOfficeStaff || [];
    var nb = $i('nb-office-staff'); if (nb) nb.textContent = DB.officeStaff.filter(Boolean).length;
    /* the Add Staff button for everyone allowed to add */
    var addBtn = document.querySelector('#p-office-staff .page-hdr .btn-primary'); if (addBtn) { addBtn.style.display = canAddStaff() ? '' : 'none'; addBtn.classList.add('tw-ro-ok'); addBtn.onclick = function (e) { twStaffNew(); return false; }; }
    var L = list(), tab = curTab();
    if (!L.filter(Boolean).length) { grid.innerHTML = '<div class="empty"><strong>No ' + (tab === 'prev' ? 'ex-staff' : 'office staff') + ' yet</strong>' + (tab !== 'prev' && canAddStaff() ? '<button class="btn btn-primary" onclick="twStaffNew()" style="margin:10px auto 0">+ Add Staff</button>' : '') + '</div>'; return; }
    grid.innerHTML = L.map(function (s, i) {
      if (!s) return '';
      return '<div class="tw-os-card"><div class="tw-os-top">' + photoBox(s, 64, 80) + '<div style="min-width:0;flex:1"><div class="tw-os-name">' + esc(s.name) + '</div><div class="tw-os-role">' + esc(s.role || '') + (s.dept ? ' · ' + esc(s.dept) : '') + '</div>' + (function () { var c = (DB.companies || []).filter(function (x) { return x && x.id === s.company; })[0]; return c ? '<div style="font-size:11px;color:var(--accent);font-weight:700;margin-top:2px">🏢 ' + esc(c.name) + '</div>' : ''; })()
        + '<div style="margin-top:6px;display:flex;gap:4px;flex-wrap:wrap">' + (s.govtIdFile || s.govtIdData ? '<span class="chip chip-ok" style="font-size:10px">✓ Govt ID</span>' : '<span class="chip chip-err" style="font-size:10px">No ID</span>') + (s.compIdFile || s.compIdData ? '<span class="chip chip-accent" style="font-size:10px">✓ Co. ID</span>' : '') + (s.photo ? '' : '<span class="chip" style="font-size:10px">No photo</span>') + '</div></div></div>'
        + '<div class="tw-os-det">' + (s.empid ? '<div><span>Staff ID:</span> <b>' + esc(s.empid) + '</b></div>' : '') + (s.mob ? '<div><span>📞</span> ' + esc(s.mob) + '</div>' : '') + (s.email ? '<div style="overflow:hidden;text-overflow:ellipsis"><span>✉</span> ' + esc(s.email) + '</div>' : '')
        + '<div><span>Joined:</span> ' + esc(fd(s.doj) || '—') + (s.dol ? ' · <span>Left:</span> ' + esc(fd(s.dol)) : '') + '</div></div>'
        + '<div class="tw-os-act"><button class="btn btn-primary btn-sm tw-ro-ok" onclick="twStaffView(' + i + ')">👁 View</button>'
        + (canAddStaff() ? '<button class="btn btn-outline btn-sm" onclick="twStaffEdit(' + i + ')">✏️ Edit</button>' : '')
        + (s.govtIdData ? '<button class="btn btn-outline btn-sm tw-ro-ok" onclick="twStaffDoc(' + i + ',\'govt\')">🪪 ID</button>' : '')
        + (tab !== 'prev' && canAddStaff() ? '<button class="btn btn-warn btn-sm" data-os-moveout="' + i + '">↪ Out</button>' : '')
        + (canDelStaff() ? '<button class="btn btn-danger btn-sm" data-os-del="' + i + '" title="Delete">🗑</button>' : '') + '</div></div>';
    }).join('');
  };
  window.twStaffDoc = function (i, type) {
    var s = list()[i]; if (!s) return; var data = type === 'govt' ? s.govtIdData : type === 'comp' ? s.compIdData : s.photo;
    if (!data) { toast('No file stored', 'var(--warn)'); return; }
    var fname = (type === 'govt' ? s.govtIdFile : type === 'comp' ? s.compIdFile : 'Photo') || 'Document';
    if (typeof twViewFile === 'function') { twViewFile(data, s.name + ' — ' + fname); return; }
    if (/^https?:/.test(data)) { window.open(data, '_blank'); return; }
    var w = window.open('', '_blank'); if (!w) { var a = document.createElement('a'); a.href = data; a.download = (type === 'govt' ? s.govtIdFile : s.compIdFile) || 'document'; a.click(); return; }
    w.document.write('<title>' + esc(s.name) + '</title><body style="margin:0;background:#111;display:flex;align-items:center;justify-content:center;min-height:100vh">' + (/^data:application\/pdf/.test(data) ? '<iframe src="' + data + '" style="width:100vw;height:100vh;border:0"></iframe>' : '<img src="' + data + '" style="max-width:98vw;max-height:98vh">') + '</body>');
  };

  /* ───────────── view ───────────── */
  window.twStaffView = function (i) {
    var s = list()[i]; if (!s) return;
    var old = $i('tw-os-view'); if (old) old.remove();
    var row = function (a, b) { return b ? '<div style="display:flex;gap:10px;padding:6px 0;border-top:1px solid var(--b1);font-size:13.5px"><div style="width:150px;color:var(--t3);flex-shrink:0">' + a + '</div><div style="font-weight:600;word-break:break-word">' + b + '</div></div>' : ''; };
    var doc = function (label, has, type, file) { return has ? '<button class="btn btn-outline btn-sm" onclick="twStaffDoc(' + i + ',\'' + type + '\')">📄 ' + label + (file ? ' — ' + esc(file) : '') + '</button>' : '<span style="color:var(--t3);font-size:12px">No ' + label + ' uploaded</span>'; };
    var m = document.createElement('div'); m.id = 'tw-os-view'; m.className = 'overlay on'; m.style.zIndex = 10060;
    m.innerHTML = '<div class="modal" style="max-width:640px"><div style="display:flex;gap:16px;align-items:flex-start;margin-bottom:10px">' + photoBox(s, 110, 140, 10)
      + '<div style="flex:1;min-width:0"><div style="font-size:20px;font-weight:800">' + esc(s.name) + '</div><div style="color:var(--accent);font-size:14px;margin-top:2px">' + esc(s.role || '') + (s.dept ? ' · ' + esc(s.dept) : '') + '</div>'
      + '<div style="margin-top:8px;font-size:12.5px;color:var(--t3)">' + (curTab() === 'prev' ? 'Ex-staff' : 'Current staff') + '</div>'
      + (canAddStaff() ? '<div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-outline btn-sm" onclick="document.getElementById(\'tw-os-view\').remove();twStaffEdit(' + i + ')">✏️ Edit</button>' + (s.photo ? '' : '<button class="btn btn-outline btn-sm" onclick="document.getElementById(\'tw-os-view\').remove();twStaffEdit(' + i + ',1)">📷 Add photo</button>') + '</div>' : '') + '</div></div>'
      + row('Staff ID', esc(s.empid || '')) + row('Mobile', esc(s.mob || '')) + row('Email', esc(s.email || '')) + row('Department', esc(s.dept || '')) + row('Date of joining', esc(fd(s.doj))) + row('Date of leaving', esc(fd(s.dol))) + row('Remarks', esc(s.rem || ''))
      + row('Added by', esc([s._by, s._ts].filter(Boolean).join(', ')))
      + '<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">' + doc('Govt photo ID', !!s.govtIdData, 'govt', s.govtIdFile) + doc('Company ID', !!s.compIdData, 'comp', s.compIdFile) + '</div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-os-view\').remove()">Close</button><button class="btn btn-primary" onclick="twStaffIdCard(' + i + ')">🖨 Print ID card</button></div></div>';
    document.body.appendChild(m);
  };
  window.twStaffIdCard = function (i) {
    var s = list()[i]; if (!s) return;
    var cl = (DB.companies || []).filter(Boolean), co = cl.filter(function (c) { return c.id === s.company; })[0] || cl[0] || {}, logo = co.logo || co.logoData || '';
    var card = '<div style="width:86mm;height:54mm;border:1px solid #cbd5e1;border-radius:3mm;overflow:hidden;font-family:Arial,sans-serif;display:flex;flex-direction:column;margin:10mm auto">'
      + '<div style="background:#1e40af;color:#fff;padding:2mm 3mm;display:flex;align-items:center;gap:2mm;font-weight:700;font-size:9pt">' + (logo ? '<img src="' + esc(logo) + '" style="height:7mm;background:#fff;border-radius:1mm;padding:.5mm">' : '') + esc(co.name || 'Staff Identity Card') + '</div>'
      + '<div style="display:flex;gap:3mm;padding:3mm;flex:1">' + (s.photo ? '<img src="' + esc(s.photo) + '" style="width:22mm;height:28mm;object-fit:cover;border:1px solid #94a3b8;border-radius:1mm">' : '<div style="width:22mm;height:28mm;border:1px dashed #94a3b8;display:flex;align-items:center;justify-content:center;font-size:7pt;color:#64748b">PHOTO</div>')
      + '<div style="font-size:8pt;line-height:1.5"><div style="font-size:11pt;font-weight:800">' + esc(s.name) + '</div><div style="color:#1e40af;font-weight:700">' + esc(s.role || '') + '</div>'
      + (s.empid ? '<div>ID: <b>' + esc(s.empid) + '</b></div>' : '') + (s.dept ? '<div>' + esc(s.dept) + '</div>' : '') + (s.mob ? '<div>📞 ' + esc(s.mob) + '</div>' : '') + (s.doj ? '<div>Since ' + esc(fd(s.doj)) + '</div>' : '') + '</div></div></div>';
    if (typeof twPrintHtml === 'function') twPrintHtml(card, 'ID card — ' + s.name, false);
  };

  /* ───────────── add / edit with passport photo ───────────── */
  function ensurePhotoField() {
    var m = $i('m-office-staff'); if (!m) return;
    var coSel = $i('os-company');
    if (!coSel) { var dept = $i('os-dept'), dfg = dept && dept.closest('.fg'); if (dfg) dfg.insertAdjacentHTML('beforebegin', '<div class="fg"><label class="fl">Company (employer)</label><select class="fi" id="os-company"></select></div>'); coSel = $i('os-company'); }
    if (coSel) { var cur = coSel.value; coSel.innerHTML = (DB.companies || []).filter(Boolean).map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.name) + '</option>'; }).join(''); if (cur) coSel.value = cur; }
    if ($i('os-photo-wrap')) return;
    var name = $i('os-name'), fg = name && name.closest('.fr2'); if (!fg) return;
    fg.insertAdjacentHTML('beforebegin', '<div id="os-photo-wrap" style="display:flex;gap:12px;align-items:center;margin-bottom:10px"><div id="os-photo-prev" style="width:84px;height:106px;border:1.5px dashed var(--b2);border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:11px;color:var(--t3);overflow:hidden;background:var(--bg2);text-align:center">Passport<br>photo</div>'
      + '<div><label class="fl">Passport-size photo <span style="font-weight:400;color:var(--t3)">(shown on the card and the ID card)</span></label><input type="file" id="os-photo" accept="image/*" class="fi" style="padding:6px"><div style="display:flex;gap:6px;margin-top:6px"><button type="button" class="btn btn-ghost btn-sm" id="os-photo-clear">Remove photo</button></div></div></div>');
    $i('os-photo').onchange = function () {
      var f = this.files && this.files[0]; if (!f) return;
      var r = new FileReader(); r.onload = function () {
        var img = new Image(); img.onload = function () {
          var W = 300, H = 385, c = document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d');
          var sc = Math.max(W / img.width, H / img.height), w = img.width * sc, h = img.height * sc;
          g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(img, (W - w) / 2, Math.max(0, (H - h) / 2 - (h - H) * 0.15), w, h);
          window.__twOsPhoto = c.toDataURL('image/jpeg', 0.82); showPrev();
        }; img.src = r.result;
      }; r.readAsDataURL(f);
    };
    $i('os-photo-clear').onclick = function () { window.__twOsPhoto = ''; $i('os-photo').value = ''; showPrev(); };
  }
  function showPrev() { var p = $i('os-photo-prev'); if (p) p.innerHTML = window.__twOsPhoto ? '<img src="' + window.__twOsPhoto + '" style="width:100%;height:100%;object-fit:cover">' : 'Passport<br>photo'; }
  function openForm(s, title) {
    ensurePhotoField();
    var set = function (id, v) { var e = $i(id); if (e) e.value = v == null ? '' : v; };
    set('os-edit-id', s ? s.id : ''); setTimeout(function () { var cs = $i('os-company'); if (cs) { var def = (typeof getActiveOrFirstCompany === 'function' ? (getActiveOrFirstCompany() || {}).id : '') || (cs.options[0] || {}).value; cs.value = (s && s.company) || def || ''; } }, 0); ['name', 'role', 'dept', 'empid', 'mob', 'email', 'doj', 'dol', 'rem'].forEach(function (k) { set('os-' + k, s ? s[k] : ''); });
    ['os-govtid', 'os-compid', 'os-photo'].forEach(function (id) { var e = $i(id); if (e) e.value = ''; });
    ['os-govtid-prev', 'os-compid-prev'].forEach(function (id, j) { var e = $i(id); if (e) e.textContent = s && (j ? s.compIdFile : s.govtIdFile) ? '📎 On file: ' + (j ? s.compIdFile : s.govtIdFile) + ' (choose a file only to replace it)' : ''; });
    window.__twOsPhoto = s && s.photo || ''; showPrev();
    var t = document.querySelector('#m-office-staff .modal-title'); if (t) t.textContent = title;
    if (typeof _doOpenModal === 'function') _doOpenModal('m-office-staff'); else if (typeof openModal === 'function') openModal('m-office-staff');
  }
  window.twStaffNew = function () { if (!canAddStaff()) { toast('You do not have permission to add staff', 'var(--err)'); return; } openForm(null, 'Add Office Staff Member'); };
  window.twStaffEdit = function (i, photoFirst) { var s = list()[i]; if (!s) return; openForm(s, 'Edit — ' + s.name); if (photoFirst) setTimeout(function () { var p = $i('os-photo'); if (p) p.click(); }, 300); };

  window.saveOfficeStaff = function () {
    try {
      var v = function (id) { var e = $i(id); return e ? String(e.value || '').trim() : ''; };
      var name = v('os-name'), role = v('os-role');
      if (!name) { uiAlert('Enter staff name'); return; } if (!role) { uiAlert('Enter designation / role'); return; }
      if (!canAddStaff()) { uiAlert('You do not have permission to add or change office staff.'); return; }
      DB.officeStaff = DB.officeStaff || []; DB.prevOfficeStaff = DB.prevOfficeStaff || [];
      var editId = v('os-edit-id'), old = null, where = null, idx = -1;
      if (editId) { idx = DB.officeStaff.findIndex(function (s) { return s && s.id === editId; }); where = DB.officeStaff; if (idx < 0) { idx = DB.prevOfficeStaff.findIndex(function (s) { return s && s.id === editId; }); where = DB.prevOfficeStaff; } if (idx >= 0) old = where[idx]; }
      var rec = Object.assign({}, old || {}, typeof meta === 'function' ? meta({}) : {}, {
        id: editId || (typeof uid === 'function' ? uid() : 's' + Date.now()), name: name, role: role, dept: v('os-dept'), empid: v('os-empid'), mob: v('os-mob'), email: v('os-email'), doj: v('os-doj'), dol: v('os-dol'), rem: v('os-rem'), company: v('os-company') || (old && old.company) || '', photo: window.__twOsPhoto || ''
      });
      if (old && old._by) { rec._by = old._by; rec._ts = old._ts; rec._editedBy = (window.CU && CU.name) || ''; rec._editedAt = new Date().toLocaleString('en-IN'); }
      var files = [['os-govtid', 'govtIdFile', 'govtIdData'], ['os-compid', 'compIdFile', 'compIdData']].map(function (f) { var e = $i(f[0]); return e && e.files && e.files[0] ? [e.files[0], f[1], f[2]] : null; }).filter(Boolean);
      var commit = function () {
        if (old) { if (rec.dol && where === DB.officeStaff) { where.splice(idx, 1); DB.prevOfficeStaff.push(rec); } else if (!rec.dol && where === DB.prevOfficeStaff) { where.splice(idx, 1); DB.officeStaff.push(rec); } else where[idx] = rec; }
        else (rec.dol ? DB.prevOfficeStaff : DB.officeStaff).push(rec);
        saveDB(); if (typeof closeModal === 'function') closeModal('m-office-staff'); renderOfficeStaff();
        try { audit('Staff ' + (old ? 'updated' : 'added') + ': ' + name, 'var(--ok)'); } catch (e) {}
        toast('Staff record saved: ' + name); window.__twOsPhoto = '';
      };
      if (!files.length) { commit(); return; }
      var left = files.length;
      files.forEach(function (f) { var r = new FileReader(); r.onload = function (e) { rec[f[1]] = f[0].name; rec[f[2]] = e.target.result; if (--left === 0) commit(); }; r.onerror = function () { if (--left === 0) commit(); }; r.readAsDataURL(f[0]); });
    } catch (err) { uiAlert('Error saving staff: ' + err.message); console.error(err); }
  };
  try { eval('saveOfficeStaff = window.saveOfficeStaff; renderOfficeStaff = window.renderOfficeStaff;'); } catch (e) {}

  /* ───────────── chat: direct line to the Master ───────────── */
  function masterU() { return String(DB.masterUsername || (typeof MASTER !== 'undefined' && MASTER && MASTER.username) || 'FARAZ').toUpperCase(); }
  function masterN() { return DB.masterName || (typeof MASTER !== 'undefined' && MASTER && MASTER.name) || 'Master'; }
  if (typeof twChatConvs === 'function') {
    var oc = twChatConvs;
    twChatConvs = window.twChatConvs = function () {
      var r = oc.apply(this, arguments);
      try { var me = twMe(), mu = masterU(); if (me && mu && me !== mu) { var k = twConvKey(me, mu); if (r.indexOf(k) < 0) r.splice(Math.min(2, r.length), 0, k); } } catch (e) {}
      return r;
    };
  }
  if (typeof twConvName === 'function') {
    var on = twConvName;
    twConvName = window.twConvName = function (k) {
      var r = on.apply(this, arguments);
      try { if (k && k.indexOf('DM:') === 0) { var mu = masterU(), p = k.slice(3).split('|'); if (p.indexOf(mu) >= 0 && p.indexOf(twMe()) >= 0 && twMe() !== mu) return '👑 ' + masterN() + ' (Master)'; } } catch (e) {}
      return r;
    };
  }

  /* ───────────── edit vessel: full type list ───────────── */
  var TYPES = [['Tug Boats', ['Harbour Tug', 'Ocean Tug', 'Anchor Handling Tug', 'Salvage Tug', 'River Tug', 'Push Tug', 'Tug']], ['Barges', ['Cargo Barge', 'Deck Barge', 'Split Hopper Barge', 'Dumb Barge', 'Self-Propelled Barge', 'Barge']], ['Jack Up / Pontoon', ['Jack Up Barge', 'Pontoon', 'Spud Pontoon', 'Self-Elevating Platform', 'Work Platform']], ['Small Craft', ['Steel Boat', 'Wooden Boat', 'Fiber / FRP Boat', 'Speed Boat', 'Crew Boat', 'Survey Boat', 'Pilot Boat', 'Patrol Boat']], ['Survey Boats', ['Survey Boat', 'Survey Launch', 'Hydrographic Survey Boat']], ['Specialised', ['Dredger', 'Crane Barge', 'Floating Crane', 'Survey Vessel', 'Offshore Support Vessel', 'Supply Vessel', 'AHTS']], ['Other', ['IRS Classed Vessel', 'Inland Vessel (IWT)', 'Coastal Vessel', 'Non-IRS / Local Craft', 'Other']]];
  window.TW_VESSEL_TYPES = TYPES;
  function fixTypeSelect(sel, cur) {
    if (!sel || sel.__twTypes) return; sel.__twTypes = 1;
    var all = []; TYPES.forEach(function (g) { all = all.concat(g[1]); });
    sel.innerHTML = (cur && all.indexOf(cur) < 0 ? '<option>' + esc(cur) + '</option>' : '') + TYPES.map(function (g) { return '<optgroup label="' + g[0] + '">' + g[1].map(function (t) { return '<option' + (t === cur ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</optgroup>'; }).join('');
    if (cur) sel.value = cur;
  }
  if (typeof openEdit === 'function') {
    var oe = openEdit;
    openEdit = window.openEdit = function (module) {
      var r = oe.apply(this, arguments);
      try { if (module === 'vessel' && typeof editCtx !== 'undefined' && editCtx) { var v = DB.vessels[editCtx.idx]; fixTypeSelect($i('ed-type'), v && v.type); } } catch (e) {}
      return r;
    };
  }
  /* Add Vessel: if the category list has no "Tug" entry, the type list still offers all tugs */
  setInterval(function () { var c = $i('v-cat'); if (c && !c.__twTug) { c.__twTug = 1; if (![].some.call(c.options, function (o) { return /tug/i.test(o.text); })) c.insertAdjacentHTML('afterbegin', '<option>Tug Boat</option>'); } }, 2000);
})();
