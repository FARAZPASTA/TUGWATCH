/* ═══════════════════════════════════════════════════════════════════════
   9.55
   1. Edit user / staff login: the old "Module Access" checklist (48 fixed items,
      written before many sections existed, and no longer the one the app obeys)
      is replaced by the real access table — EVERY section in the menu × View /
      Add / Edit / Delete / Upload / Open files, plus the sensitive-information
      questions. Saved straight to the cloud.
   2. The list of sections is complete: every menu item ever shown is
      remembered, even if a staff member's menu hides it.
   3. "View only" pages tell the person why the add button is missing, with a
      one-tap "Ask for Add permission".
   4. Link a login (user) to an Office Staff member: chosen in the user form;
      the staff card shows 🔑 the login, the user form shows the staff member,
      and name / phone / e-mail / designation can be filled from the staff record.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  var EMO = /^[\s←-⯿☀-➿⌀-⏿️‍\u{1F000}-\u{1FAFF}]+/u;
  var ACTS = (typeof TW_ACC_ACTIONS !== 'undefined' ? TW_ACC_ACTIONS : [['v', 'View'], ['a', 'Add'], ['e', 'Edit'], ['d', 'Delete'], ['u', 'Upload'], ['f', 'Open files']]);

  /* ───────────── 2. complete module list ───────────── */
  var REG = window.__twNavReg = window.__twNavReg || [];
  function label(n) {
    var t = ''; n.childNodes.forEach(function (c) { if (c.nodeType === 3) t += c.textContent; else if (c.nodeType === 1 && !/nav-badge|tw-unread|tw-nemo/.test(c.className || '') && c.tagName !== 'svg') t += c.textContent; });
    return t.replace(EMO, '').replace(/\s*\d+\s*$/, '').replace(/[🔒📡]/g, '').replace(/\s+/g, ' ').trim();
  }
  function scan() {
    var sec = '';
    document.querySelectorAll('#sidebar .nav-section, #sidebar .nav-item[data-page], .sidebar .nav-section, .sidebar .nav-item[data-page]').forEach(function (n) {
      if (n.classList.contains('nav-section')) { sec = n.textContent.trim(); return; }
      var p = n.getAttribute('data-page'), l = label(n); if (!p || !l) return;
      var ex = REG.filter(function (m) { return m.page === p; })[0];
      if (!ex) REG.push({ page: p, label: l, sec: sec || 'Other' }); else if (!ex.label) ex.label = l;
    });
    try { localStorage.setItem('tw_nav_reg', JSON.stringify(REG)); } catch (e) {}
  }
  try { (JSON.parse(localStorage.getItem('tw_nav_reg') || '[]') || []).forEach(function (m) { if (m && m.page && !REG.some(function (x) { return x.page === m.page; })) REG.push(m); }); } catch (e) {}
  setTimeout(scan, 300); setInterval(scan, 4000);
  if (typeof twAccModules === 'function') {
    twAccModules = window.twAccModules = function () {
      scan();
      var NEV = typeof TW_ACC_NEVER !== 'undefined' ? TW_ACC_NEVER : [], FREE = typeof TW_ACC_FREE !== 'undefined' ? TW_ACC_FREE : [];
      return REG.filter(function (m) { return NEV.indexOf(m.page) < 0 && FREE.indexOf(m.page) < 0; }).map(function (m) { return { page: m.page, label: m.label, sec: m.sec }; });
    };
  }

  /* ───────────── 1. real access table in the user form ───────────── */
  var M = null;   /* working copy while the form is open */
  function uname() { return String((($i('acc-user') || {}).value || '')).trim().toUpperCase(); }
  function fromLegacy(perms) {
    var p = {}; (perms || []).forEach(function (k) { if (k && typeof k === 'string') p[k] = { v: 1, a: 1, e: 1 }; }); return p;
  }
  function build() {
    var sec = $i('acc-permissions-section'); if (!sec) return;
    var role = ($i('acc-role') || {}).value || 'staff', U = uname();
    var cur = (typeof twAccOf === 'function' && U) ? twAccOf(U) : null;
    if (!M || M.user !== U) {
      var acct = (DB.accounts || []).filter(function (a) { return a && String(a.username || '').toUpperCase() === U; })[0];
      var lp = (acct && acct.permissions) || [], fullP = role === 'admin' || lp.indexOf('all_operational') >= 0;
      var init = cur || { pages: {}, sens: { bank: !!fullP, salary: !!fullP, insValue: !!fullP, export: role === 'admin' }, approve: false };
      if (!cur) { if (fullP) twAccModules().forEach(function (m) { init.pages[m.page] = { v: 1, a: 1, e: 1, d: 1, u: 1, f: 1 }; }); else init.pages = fromLegacy(lp); }
      M = { user: U, had: !!cur, touched: false, data: JSON.parse(JSON.stringify(init)), q: '' };
      M.data.pages = M.data.pages || {}; M.data.sens = M.data.sens || {};
    }
    /* hide the old checklist, keep it in the page so older code still finds it */
    [].slice.call(sec.children).forEach(function (c) { if (c.id !== 'tw-accx') c.style.display = 'none'; });
    var box = $i('tw-accx'); if (!box) { box = document.createElement('div'); box.id = 'tw-accx'; sec.appendChild(box); }
    /* remember where the person was scrolled, so a tick does not jump to the top */
    var keep = [], tbl0 = box.querySelector('.tw-accx-scroll');
    if (tbl0) keep.push([function () { return box.querySelector('.tw-accx-scroll'); }, tbl0.scrollTop]);
    for (var pe = sec.parentNode; pe && pe !== document.body; pe = pe.parentNode) if (pe.scrollTop) { (function (el) { keep.push([function () { return el; }, el.scrollTop]); })(pe); }
    if (role === 'master') { box.innerHTML = '<div style="font-size:12px;color:var(--t3);padding:8px 0">👑 The Master has full access to everything.</div>'; return; }
    var mods = twAccModules(), q = M.q.toLowerCase(), pages = M.data.pages;
    var shown = mods.filter(function (m) { return !q || (m.label + ' ' + m.sec).toLowerCase().indexOf(q) >= 0; });
    var n = mods.filter(function (m) { var r = pages[m.page]; return r && (r.v || r.a); }).length;
    var th = 'style="padding:5px 4px;font-size:10px;color:var(--t3);text-align:center;font-weight:800;position:sticky;top:0;background:var(--bg2,#f8fafc)"';
    var lastSec = '';
    box.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;border-left:3px solid var(--accent);padding-left:6px"><div style="font-size:11.5px;font-weight:800;color:var(--accent);text-transform:uppercase;letter-spacing:.5px">🔑 Access — what ' + E(U || 'this user') + ' can do</div><span class="chip chip-accent" style="font-size:9.5px;font-weight:800">' + n + ' / ' + mods.length + ' sections</span></div>'
      + '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:6px"><button type="button" class="btn btn-outline btn-sm" onclick="twAccX(\'preset\',\'view\')">👁 View all</button><button type="button" class="btn btn-outline btn-sm" onclick="twAccX(\'preset\',\'work\')">✍️ View + Add + Edit all</button><button type="button" class="btn btn-outline btn-sm" onclick="twAccX(\'preset\',\'full\')">⚡ Full</button><button type="button" class="btn btn-ghost btn-sm" style="color:var(--err)" onclick="twAccX(\'preset\',\'none\')">✕ None</button>'
      + '<input class="fi" data-nocaps autocomplete="off" style="flex:1;min-width:160px;font-size:12px" placeholder="🔍 Find a section…" value="' + E(M.q) + '" oninput="twAccX(\'q\',this.value)"></div>'
      + '<div class="tw-accx-scroll" style="max-height:62vh;overflow:auto;border:1px solid var(--b2);border-radius:8px;background:var(--bg2)"><table style="width:100%;border-collapse:collapse;font-size:12px"><tr><th ' + th + ' style="text-align:left;padding:5px 8px;position:sticky;top:0;background:var(--bg2,#f8fafc);font-size:10px;color:var(--t3)">Section</th>'
      + ACTS.map(function (a) { return '<th ' + th + '><a href="#" onclick="event.preventDefault();twAccX(\'col\',\'' + a[0] + '\')" title="Tick / untick the whole column" style="color:inherit">' + a[1] + '</a></th>'; }).join('') + '<th ' + th + '>All</th></tr>'
      + shown.map(function (m) {
          var r = pages[m.page] || {}, head = m.sec !== lastSec ? '<tr><td colspan="' + (ACTS.length + 2) + '" style="padding:6px 8px 3px;font-size:10px;font-weight:800;color:var(--accent);text-transform:uppercase;letter-spacing:.6px">' + E(m.sec) + '</td></tr>' : ''; lastSec = m.sec;
          var all = ACTS.every(function (a) { return r[a[0]]; });
          return head + '<tr style="border-top:1px solid var(--b2)"><td style="padding:4px 8px">' + E(m.label) + (m.page === 'trip-register' ? ' <span title="Add without View = record trips and see only their own" style="color:var(--t3)">ⓘ</span>' : '') + '</td>'
            + ACTS.map(function (a) { return '<td style="text-align:center"><input type="checkbox" ' + (r[a[0]] ? 'checked ' : '') + 'onchange="twAccX(\'tick\',\'' + m.page + '\',\'' + a[0] + '\',this.checked)"></td>'; }).join('')
            + '<td style="text-align:center"><input type="checkbox" ' + (all ? 'checked ' : '') + 'onchange="twAccX(\'row\',\'' + m.page + '\',null,this.checked)"></td></tr>';
        }).join('') + extraRows(q) + '</table></div>'
      + '<div style="margin-top:8px;font-size:12px"><div style="font-weight:800;font-size:11px;color:var(--t3);margin-bottom:4px">SENSITIVE INFORMATION</div>'
      + (typeof TW_ACC_SENSITIVE !== 'undefined' ? TW_ACC_SENSITIVE : []).map(function (s) { return '<label style="display:flex;gap:6px;align-items:center;margin:3px 0"><input type="checkbox" ' + ((s[0] === 'stamp' ? M.data.sens[s[0]] === true : M.data.sens[s[0]] !== false) ? 'checked ' : '') + 'onchange="twAccX(\'sens\',\'' + s[0] + '\',null,this.checked)">' + E(s[1]) + '</label>'; }).join('')
      + (role === 'admin' ? '<label style="display:flex;gap:6px;align-items:center;margin:3px 0"><input type="checkbox" ' + (M.data.approve ? 'checked ' : '') + 'onchange="twAccX(\'approve\',null,null,this.checked)">✅ Can approve requests (Approval Panel)</label>' : '')
      + '</div><div style="font-size:11px;color:var(--t3);margin-top:6px">Ticking Add, Edit, Delete, Upload or Open files also ticks View. Saved with the user and sent to the cloud at once.</div>';
    keep.forEach(function (k) { var el = k[0](); if (el) el.scrollTop = k[1]; });
  }
  /* sections that are not in the table above: open to everyone (can be switched off per person) and Master / admin only */
  function regLabel(p) { var m = REG.filter(function (x) { return x.page === p; })[0]; var t = (typeof PAGE_TITLES !== 'undefined' && PAGE_TITLES[p]) || ''; return (m && m.label) || t || p; }
  function extraRows(q) {
    var FREE = (typeof TW_ACC_FREE !== 'undefined' ? TW_ACC_FREE : []).filter(function (p) { return p !== 'dashboard'; }), NEV = typeof TW_ACC_NEVER !== 'undefined' ? TW_ACC_NEVER : [], off = M.data.off || {}, n = ACTS.length + 2, h = '';
    var match = function (l, sec) { return !q || (l + ' ' + sec).toLowerCase().indexOf(q) >= 0; };
    var fr = FREE.filter(function (p) { return match(regLabel(p), 'open to everyone'); });
    if (fr.length) h += '<tr><td colspan="' + n + '" style="padding:6px 8px 3px;font-size:10px;font-weight:800;color:var(--accent);text-transform:uppercase;letter-spacing:.6px">Open to everyone</td></tr>' + fr.map(function (p) { var on = !off[p]; return '<tr style="border-top:1px solid var(--b2)"><td style="padding:4px 8px">' + E(regLabel(p)) + '</td><td style="text-align:center"><input type="checkbox" ' + (on ? 'checked ' : '') + 'onchange="twAccX(\'free\',\'' + p + '\',null,this.checked)"></td><td colspan="' + (n - 2) + '" style="font-size:11px;color:var(--t3);padding:0 8px">' + (on ? '✓ open — ' + (p === 'pw-vault' ? 'each person sees only their own passwords and the ones shared with them' : 'everyone has it') + '; untick to hide it from this person' : '🚫 hidden from this person') + '</td></tr>'; }).join('');
    var nv = NEV.filter(function (p) { return p !== 'passwords' && match(regLabel(p), 'master admin only'); });
    if (nv.length) h += '<tr><td colspan="' + n + '" style="padding:6px 8px 3px;font-size:10px;font-weight:800;color:var(--accent);text-transform:uppercase;letter-spacing:.6px">Master &amp; admins only</td></tr>' + nv.map(function (p) { var ap = p === 'approvals'; return '<tr style="border-top:1px solid var(--b2);color:var(--t3)"><td style="padding:4px 8px">' + E(regLabel(p)) + '</td><td colspan="' + (n - 1) + '" style="font-size:11px;padding:0 8px">🔒 ' + (ap ? 'admins with “Can approve requests” ticked' : 'never for staff — only the Master' + (p === 'users' ? ' and admins' : '')) + '</td></tr>'; }).join('');
    return h;
  }
  window.twAccX = function (k, p, a, on) {
    if (!M) return; var P = M.data.pages, mods = twAccModules();
    if (k !== 'q') M.touched = true;
    if (k === 'q') {
      /* filter the rows that are already there — rebuilding the table took the cursor out of the box after one letter */
      M.q = p; var sc = document.querySelector('#tw-accx .tw-accx-scroll'); if (!sc) { build(); return; }
      var ql = String(p || '').toLowerCase().trim(), sec = null, secs = [];
      [].forEach.call(sc.querySelectorAll('tr'), function (tr) {
        if (tr.querySelector('th')) return;
        if (tr.cells.length === 1 && tr.cells[0].colSpan > 1) { sec = { tr: tr, any: false }; secs.push(sec); return; }
        var show = !ql || ((tr.cells[0].textContent || '') + ' ' + (sec ? sec.tr.textContent : '')).toLowerCase().indexOf(ql) >= 0;
        tr.style.display = show ? '' : 'none'; if (show && sec) sec.any = true;
      });
      secs.forEach(function (x) { x.tr.style.display = x.any ? '' : 'none'; });
      return;
    }
    if (k === 'tick') { var r = P[p] = P[p] || {}; if (on) { r[a] = 1; if (a !== 'v' && !(p === 'trip-register' && a === 'a')) r.v = 1; } else { delete r[a]; if (a === 'v') ACTS.forEach(function (x) { if (!(p === 'trip-register' && x[0] === 'a')) delete r[x[0]]; }); } }
    if (k === 'row') { P[p] = {}; if (on) ACTS.forEach(function (x) { P[p][x[0]] = 1; }); }
    if (k === 'col') { var allOn = mods.every(function (m) { return (P[m.page] || {})[p]; }); mods.forEach(function (m) { var r = P[m.page] = P[m.page] || {}; if (allOn) delete r[p]; else { r[p] = 1; r.v = 1; } }); }
    if (k === 'preset') mods.forEach(function (m) { P[m.page] = p === 'none' ? {} : p === 'view' ? { v: 1 } : p === 'work' ? { v: 1, a: 1, e: 1 } : { v: 1, a: 1, e: 1, d: 1, u: 1, f: 1 }; });
    if (k === 'sens') M.data.sens[p] = !!on;
    if (k === 'approve') M.data.approve = !!on;
    if (k === 'free') { M.data.off = M.data.off || {}; if (on) delete M.data.off[p]; else M.data.off[p] = 1; }
    build();
  };
  function clean(d) {
    var out = JSON.parse(JSON.stringify(d)); Object.keys(out.pages || {}).forEach(function (p) { var r = out.pages[p]; if (!r || !Object.keys(r).some(function (x) { return r[x]; })) delete out.pages[p]; });
    out.updatedAt = new Date().toISOString(); out.updatedBy = window.CU ? CU.name : ''; return out;
  }
  function writeAccess(U, data) {
    if (!U) return;
    var map = twAccMap(); map[U] = data;
    var acct = (DB.accounts || []).filter(function (a) { return a && String(a.username || '').toUpperCase() === U; })[0];
    if (acct) { acct.permissions = Object.keys(data.pages).filter(function (p) { return data.pages[p].v; }); if (acct.role === 'admin') { DB.masterConfig.adminPagePerms = DB.masterConfig.adminPagePerms || {}; DB.masterConfig.adminPagePerms[acct.id] = acct.permissions; } }
    saveDB();
    try { if (typeof FB_DB !== 'undefined' && FB_DB) FB_DB.ref('tugwatch/masterConfig/access/' + U).set(JSON.parse(JSON.stringify(data))).catch(function (e) { toast('⚠ Access saved here but not yet in the cloud: ' + (e && e.message), 'var(--warn)'); }); } catch (e) {}
    try { audit('Access updated for @' + U + ' (' + Object.keys(data.pages).length + ' sections)', 'var(--accent)'); } catch (e) {}
  }
  if (typeof toggleAccountRolePerms === 'function') {
    var oT = toggleAccountRolePerms;
    toggleAccountRolePerms = window.toggleAccountRolePerms = function () { var r = oT.apply(this, arguments); try { build(); staffBox(); } catch (e) { console.warn('access table', e); } return r; };
  }
  ['openEditAccountModal', 'openAccountModal'].forEach(function (fn) {
    if (typeof window[fn] !== 'function') return; var o = window[fn];
    window[fn] = function () { M = null; var r = o.apply(this, arguments); try { build(); staffBox(); } catch (e) {} return r; };
    try { eval(fn + ' = window.' + fn); } catch (e) {}
  });
  document.addEventListener('change', function (e) { if (e.target && (e.target.id === 'acc-user' || e.target.id === 'acc-role')) { if (M && e.target.id === 'acc-user') M.user = uname(); try { build(); } catch (x) {} } }, true);
  if (typeof saveUnifiedAccountModal === 'function') {
    var oS = saveUnifiedAccountModal;
    saveUnifiedAccountModal = window.saveUnifiedAccountModal = function () {
      var U = uname(), role = ($i('acc-role') || {}).value, data = M ? clean(M.data) : null, sid = ($i('tw-acc-staff') || {}).value;
      var had = M && M.had, touched = M && M.touched;
      var r = oS.apply(this, arguments);
      Promise.resolve(r).then(function () {
        var still = $i('m-unified-account-modal') && $i('m-unified-account-modal').classList.contains('on');
        if (still) return;
        if (data && role !== 'master' && (had || touched)) writeAccess(U, data);
        linkStaff(U, sid);
        M = null;
      });
      return r;
    };
  }

  /* ───────────── 4. link a login with an Office Staff member ───────────── */
  function staffList() { return (DB.officeStaff || []).filter(Boolean); }
  function staffOfUser(U) { var a = (DB.accounts || []).filter(function (x) { return x && String(x.username || '').toUpperCase() === U; })[0]; var sid = a && a.staffId; return sid ? staffList().filter(function (s) { return s.id === sid; })[0] || null : staffList().filter(function (s) { return String(s.loginUser || '').toUpperCase() === U && U; })[0] || null; }
  function userOfStaff(s) { if (!s) return null; return (DB.accounts || []).filter(function (a) { return a && (a.staffId === s.id || (s.loginUser && String(a.username || '').toUpperCase() === String(s.loginUser).toUpperCase())); })[0] || null; }
  window.twStaffOfUser = staffOfUser; window.twUserOfStaff = userOfStaff;
  function staffBox() {
    var d = $i('acc-desig'); if (!d) return; var fg = d.closest('.fg') || d.parentNode;
    var cur = staffOfUser(uname()), box = $i('tw-acc-staff-box');
    if (!box) { box = document.createElement('div'); box.id = 'tw-acc-staff-box'; box.className = 'fg'; box.style.gridColumn = '1 / -1'; fg.parentNode.insertBefore(box, fg.nextSibling); }
    var taken = {}; (DB.accounts || []).forEach(function (a) { if (a && a.staffId && String(a.username || '').toUpperCase() !== uname()) taken[a.staffId] = a.username; });
    box.innerHTML = '<label class="fl">👤 Linked Office Staff member</label><div style="display:flex;gap:6px"><select class="fi" id="tw-acc-staff" onchange="twAccStaffPick(this.value)"><option value="">— not linked —</option>'
      + staffList().map(function (s) { return '<option value="' + E(s.id) + '"' + (cur && cur.id === s.id ? ' selected' : '') + '>' + E(s.name) + (s.role ? ' · ' + E(s.role) : '') + (s.company ? ' · ' + E(s.company) : '') + (taken[s.id] ? ' (login: ' + E(taken[s.id]) + ')' : '') + '</option>'; }).join('')
      + '</select><button type="button" class="btn btn-outline btn-sm" title="Copy name, phone, e-mail and designation from the staff record" onclick="twAccStaffFill()">⇩ Fill from staff</button></div><div style="font-size:10.5px;color:var(--t3);margin-top:3px">Shows who this login belongs to — on the staff card, in this form and in approvals.</div>';
  }
  window.twAccStaffPick = function (id) { if (id) { var s = staffList().filter(function (x) { return x.id === id; })[0]; var n = $i('acc-name'); if (s && n && !n.value.trim()) twAccStaffFill(); } };
  window.twAccStaffFill = function () {
    var id = ($i('tw-acc-staff') || {}).value, s = staffList().filter(function (x) { return x.id === id; })[0]; if (!s) { uiAlert('Choose the staff member first.'); return; }
    var set = function (k, v) { var e = $i(k); if (e && v) e.value = v; };
    set('acc-name', s.name); set('acc-phone', s.mob || s.phone); set('acc-whatsapp', s.whatsapp || s.mob); set('acc-email', s.email); set('acc-desig', s.role); set('acc-address', s.address);
    toast('Filled from ' + s.name, 'var(--ok)');
  };
  function linkStaff(U, sid) {
    if (!U) return;
    var acct = (DB.accounts || []).filter(function (a) { return a && String(a.username || '').toUpperCase() === U; })[0]; if (!acct) return;
    var changed = false;
    if ((acct.staffId || '') !== (sid || '')) { acct.staffId = sid || ''; changed = true; }
    staffList().forEach(function (s) {
      var want = s.id === sid ? U : (String(s.loginUser || '').toUpperCase() === U ? '' : s.loginUser);
      if ((s.loginUser || '') !== (want || '')) { s.loginUser = want || ''; changed = true; }
    });
    if (changed) { saveDB(); try { audit('Login @' + U + (sid ? ' linked to staff ' + (staffList().filter(function (s) { return s.id === sid; })[0] || {}).name : ' unlinked from staff'), 'var(--accent)'); } catch (e) {} }
  }
  /* staff cards: show the login */
  if (typeof window.renderOfficeStaff === 'function') {
    var oR = window.renderOfficeStaff;
    window.renderOfficeStaff = function () {
      var r = oR.apply(this, arguments);
      try {
        var boss = window.CU && (CU.role === 'master' || CU.role === 'admin');
        document.querySelectorAll('#office-staff-grid .tw-os-card').forEach(function (c) {
          if (c.querySelector('.tw-os-login')) return;
          var nm = (c.querySelector('.tw-os-name') || {}).textContent || '', s = staffList().filter(function (x) { return x.name === nm; })[0]; if (!s) return;
          var a = userOfStaff(s), det = c.querySelector('.tw-os-det') || c;
          det.insertAdjacentHTML('beforeend', '<div class="tw-os-login">' + (a ? '<span>🔑 Login:</span> <b>' + E(String(a.username).toUpperCase()) + '</b> <span style="color:var(--t3)">(' + E(a.role) + ')</span>' + (boss ? ' <a href="#" onclick="event.preventDefault();openEditAccountModal(\'' + E(a.id) + '\')">edit login & access</a>' : '') : '<span style="color:var(--t3)">🔑 No login linked</span>') + '</div>');
        });
      } catch (e) {}
      return r;
    };
    try { renderOfficeStaff = window.renderOfficeStaff; } catch (e) {}
  }

  /* ───────────── 3. "view only" note with Ask for Add ───────────── */
  setInterval(function () {
    if (!window.CU || CU.role === 'master') return;
    var pg = document.querySelector('.page.on, .page.active'); if (!pg || !pg.id) return;
    var page = pg.id.replace(/^p-/, ''), r = typeof twAccRights === 'function' ? twAccRights(page) : null;
    var note = pg.querySelector('.tw-viewonly');
    var hasAddBtn = pg.querySelector('.page-hdr .btn-primary:not(.tw-ro-ok)');
    if (r && r.v && !r.a && hasAddBtn) {
      if (!note) { var h = pg.querySelector('.page-hdr'); if (!h) return; h.insertAdjacentHTML('afterend', '<div class="tw-viewonly" style="background:#eff6ff;border:1px solid #bfdbfe;color:#1e3a8a;border-radius:10px;padding:8px 12px;margin:0 0 10px;font-size:12.5px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">👁 You can <b>view</b> this section but not add to it — that is why the add / raise button is hidden.<button class="btn btn-primary btn-sm tw-ro-ok" style="margin-left:auto" onclick="twAskAdd(\'' + page + '\')">🙋 Ask for Add permission</button></div>'); }
    } else if (note) note.remove();
  }, 1500);
  window.twAskAdd = function (page) {
    twRequestAccess(page);
    setTimeout(function () { document.querySelectorAll('#tw-req .twr-act').forEach(function (c) { c.checked = c.value === 'a' || c.value === 'v'; }); var w = $i('twr-why'); if (w && !w.value) w.value = 'I need to add / raise entries here.'; }, 50);
  };
})();
