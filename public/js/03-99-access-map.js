/* ═══════════════════════════════════════════════════════════════════════
   TugWatch 9.85 — one access rule + 🔐 Access Map
   Why people saw things they were not given (and missed things they were):
   • the menu used its own old rules — Fleet Admins saw EVERY menu item; staff menus
     ignored the access table, "all operational", approved requests and courier rights
   • sections added in newer versions appeared for everyone (added after the menu filter ran)
   • a signed-in person kept the access they had at sign-in until they signed out
   Now: menu, opening a page and the Access Map all use the same rule (canAccessPage),
   checked again every few seconds and whenever the menu changes, and the signed-in
   person's access is refreshed from the cloud.
   🔐 Access Map (Master): every person × every section, coloured by what they really
   see. Tap a square: Can't see / View only / View + add + edit / Full. Preview any
   person's menu. Fix a whole row or column at once.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  var $i = function (id) { return document.getElementById(id); };
  var E = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var arr = function (v) { return Array.isArray(v) ? v.filter(Boolean) : (v && typeof v === 'object' ? Object.values(v).filter(Boolean) : []); };
  var U = function (s) { return String(s || '').trim().toUpperCase(); };
  function isMasterNow() { return !!(window.CU && (CU.role === 'master' || (typeof isTempMaster === 'function' && isTempMaster()))); }

  /* ───────────── people ───────────── */
  function records(un) {
    var out = []; ['accounts', 'dynamicAdmins', 'users'].forEach(function (col) { arr(DB[col]).forEach(function (a) { if (a.username && U(a.username) === U(un)) out.push({ col: col, a: a }); }); });
    return out;
  }
  function people() {
    var seen = {}, out = [];
    ['accounts', 'dynamicAdmins', 'users'].forEach(function (col) {
      arr(DB[col]).forEach(function (a) {
        if (!a.username || a.disabled || a.deleted) return; var k = U(a.username); if (seen[k]) return;
        var role = a.role || (col === 'dynamicAdmins' ? 'admin' : 'staff'); if (role === 'master' || k === U(DB.masterUsername || 'FARAZ')) return;
        seen[k] = 1; out.push({ username: k, name: a.name || a.username, role: role, id: a.id, permissions: Array.isArray(a.permissions) ? a.permissions.slice() : [] });
      });
    });
    return out.sort(function (x, y) { return (x.role === y.role ? 0 : x.role === 'admin' ? -1 : 1) || x.name.localeCompare(y.name); });
  }
  /* run the real rule as somebody else, without changing anything */
  function asUser(p, fn) {
    var keep = window.CU, keepL = CU;
    var prof = { id: p.id, username: p.username, name: p.name, role: p.role, permissions: p.permissions };
    try { window.CU = prof; CU = prof; return fn(); } catch (e) { return null; } finally { window.CU = keep; CU = keepL; }
  }
  function sees(p, page) { return !!asUser(p, function () { return canAccessPage(page); }); }

  /* ───────────── 1. one rule for the menu ───────────── */
  var NEVER_STAFF = ['godpanel', 'users', 'seclog', 'backup', 'passwords', 'access-map'];
  function applyMenu() {
    if (!window.CU || isMasterNow() || typeof canAccessPage !== 'function') return;
    document.querySelectorAll('#sidebar .nav-item[data-page], nav .nav-item[data-page]').forEach(function (n) {
      var pg = n.getAttribute('data-page'); if (!pg) return;
      var ok = !n.classList.contains('master-only') && NEVER_STAFF.indexOf(pg) < 0 && !!canAccessPage(pg);
      var want = ok ? '' : 'none';
      if (n.style.display !== want) n.style.display = want;
      n.classList.toggle('tw-noacc', !ok);
    });
    /* section titles with nothing left under them */
    document.querySelectorAll('#sidebar .nav-section').forEach(function (s) {
      var x = s.nextElementSibling, any = false;
      while (x && !x.classList.contains('nav-section')) { if (x.classList.contains('nav-item') && x.style.display !== 'none' && !x.classList.contains('tw-c-hide')) { any = true; break; } x = x.nextElementSibling; }
      s.classList.toggle('tw-acc-empty', !any);
    });
  }
  window.twApplyMenuAccess = applyMenu;
  ['enforcePermissions', 'updateRoleVisibility', 'twHideLimitedNav'].forEach(function (fn) {
    if (typeof window[fn] !== 'function') return; var o = window[fn];
    window[fn] = function () { var r = o.apply(this, arguments); try { applyMenu(); } catch (e) {} return r; };
    try { eval(fn + ' = window.' + fn); } catch (e) {}
  });
  /* refresh the signed-in person's own copy of their access */
  function refreshMe() {
    if (!window.CU || isMasterNow()) return;
    var r = records(CU.username)[0]; if (!r) return;
    var p = Array.isArray(r.a.permissions) ? r.a.permissions : [];
    if (JSON.stringify(p) !== JSON.stringify(CU.permissions || [])) { CU.permissions = p.slice(); try { localStorage.setItem('tw_cu_perms_at', Date.now()); } catch (e) {} }
  }
  var lastSig = '';
  setInterval(function () {
    try {
      refreshMe();
      var sig = JSON.stringify([(DB.masterConfig || {}).access && (DB.masterConfig.access[U(window.CU && CU.username)] || null), (window.CU || {}).permissions, ((DB.masterConfig || {}).userLimits || {})[U(window.CU && CU.username)] || null]);
      applyMenu();
      if (sig !== lastSig && lastSig && window.CU && !isMasterNow()) {
        try { toast('🔐 Your access was updated by the Master', 'var(--accent)'); } catch (e) {}
        var on = document.querySelector('.page.on'), pg = on && on.id.replace(/^p-/, '');
        if (pg && pg !== 'dashboard' && document.querySelector('.nav-item[data-page="' + pg + '"]') && !canAccessPage(pg)) showPage('dashboard');
      }
      lastSig = sig;
    } catch (e) {}
  }, 3000);
  var mo = new MutationObserver(function () { clearTimeout(mo.t); mo.t = setTimeout(function () { try { applyMenu(); } catch (e) {} }, 60); });
  var watch = setInterval(function () { var sb = $i('sidebar') || document.querySelector('nav'); if (sb) { mo.observe(sb, { childList: true, subtree: true }); clearInterval(watch); } }, 500);
  /* opening a page you were not given (search, links, old buttons) */
  if (typeof showPage === 'function') {
    var oShow = showPage;
    showPage = window.showPage = function (page) {
      try {
        if (window.CU && !isMasterNow() && page && page !== 'dashboard' && document.querySelector('.nav-item[data-page="' + page + '"]') && typeof canAccessPage === 'function' && !canAccessPage(page)) {
          var t = (typeof PAGE_TITLES !== 'undefined' && PAGE_TITLES[page]) || page;
          try { toast('🔒 ' + t + ' — you have not been given access. Ask the Master in ✅ Approvals.', 'var(--err)'); } catch (e) {}
          page = 'dashboard';
        }
      } catch (e) {}
      return oShow.apply(this, [page].concat([].slice.call(arguments, 1)));
    };
  }

  /* ───────────── 2. 🔐 Access Map ───────────── */
  var FREE = typeof TW_ACC_FREE !== 'undefined' ? TW_ACC_FREE : ['dashboard', 'chat', 'due', 'signin-register', 'tides'];
  var LEVELS = [
    ['none', '⛔', "Can't see", {}],
    ['view', '👁', 'View only', { v: 1, f: 1 }],
    ['edit', '✏️', 'View + add + edit + upload', { v: 1, a: 1, e: 1, u: 1, f: 1 }],
    ['full', '⭐', 'Full (also delete)', { v: 1, a: 1, e: 1, d: 1, u: 1, f: 1 }]
  ];
  function modules() {
    var mods = typeof twAccModules === 'function' ? twAccModules() : [];
    return mods.filter(function (m) { return m.page !== 'access-map' && NEVER_STAFF.indexOf(m.page) < 0; });
  }
  function accOfU(un) { var m = (DB.masterConfig && DB.masterConfig.access) || {}; var e = m[U(un)]; return e && e.pages ? e : null; }
  function levelOf(r) { if (!r || !r.v) return 'none'; if (r.d) return 'full'; if (r.a || r.e) return 'edit'; return 'view'; }
  function why(p, page, vis) {
    var acc = accOfU(p.username), L = ((DB.masterConfig || {}).userLimits || {})[p.username] || {};
    if (FREE.indexOf(page) >= 0) return 'Everyone always has this';
    if ((L.hide || []).indexOf(page) >= 0) return 'Hidden by “user limits”';
    if (acc) return vis ? ((acc.seededDefault || []).indexOf(page) >= 0 ? 'Shown to every staff member by default' : 'Given in the access table') : 'Not given in the access table';
    if (p.role === 'admin') { var ap = ((DB.masterConfig || {}).adminPagePerms || {})[p.id]; return !ap || ap === 'all' ? 'Fleet Admin — all sections (nothing limited yet)' : (vis ? 'In the admin’s section list' : 'Not in the admin’s section list'); }
    if (p.permissions.indexOf('all_operational') >= 0) return 'Old setting “all operational” — sees everything';
    if (p.permissions.indexOf(page) >= 0) return 'Ticked in the old permission list';
    if (typeof ALWAYS_VISIBLE_PAGES !== 'undefined' && ALWAYS_VISIBLE_PAGES.indexOf(page) >= 0) return 'Shown to every staff member by default';
    return vis ? 'Special rights (e.g. courier)' : 'Not given';
  }
  function cellInfo(p, page) {
    var vis = sees(p, page), acc = accOfU(p.username), lvl = vis ? (acc ? levelOf(acc.pages[page]) : (p.role === 'admin' ? 'full' : 'edit')) : 'none';
    if (vis && lvl === 'none') lvl = 'view';
    var w = why(p, page, vis); return { vis: vis, lvl: lvl, why: w, free: FREE.indexOf(page) >= 0, fromDefault: vis && w === 'Shown to every staff member by default' };
  }
  /* write one change — into the access table that the app obeys, plus the old copies */
  function seedFull(p) {
    /* first change for this person: copy what they see today, so nothing else changes */
    var pages = {}, dflt = [];
    modules().forEach(function (m) { if (sees(p, m.page)) { pages[m.page] = { v: 1, a: 1, e: 1, d: p.role === 'admin' ? 1 : 0, u: 1, f: 1 }; if (why(p, m.page, true) === 'Shown to every staff member by default') dflt.push(m.page); } });
    return { pages: pages, sens: {}, seededDefault: dflt, createdBy: window.CU ? CU.name : '', createdAt: new Date().toISOString() };
  }
  function write(p, changes) {
    DB.masterConfig = DB.masterConfig || {}; var map = DB.masterConfig.access = DB.masterConfig.access || {};
    var e = map[p.username] && map[p.username].pages ? map[p.username] : seedFull(p);
    Object.keys(changes).forEach(function (pg) { var r = changes[pg]; if (r && r.v) e.pages[pg] = JSON.parse(JSON.stringify(r)); else delete e.pages[pg]; });
    if (Array.isArray(e.seededDefault)) e.seededDefault = e.seededDefault.filter(function (pg) { return !(pg in changes); });
    e.updatedAt = new Date().toISOString(); e.updatedBy = window.CU ? CU.name : '';
    map[p.username] = e;
    /* user limits must not hide something just given */
    var L = (DB.masterConfig.userLimits || {})[p.username]; if (L && Array.isArray(L.hide)) L.hide = L.hide.filter(function (pg) { return !(changes[pg] && changes[pg].v); });
    /* the old copies agree too */
    var list = Object.keys(e.pages).filter(function (pg) { return e.pages[pg].v; });
    records(p.username).forEach(function (r) { r.a.permissions = list.slice(); });
    if (p.role === 'admin') { DB.masterConfig.adminPagePerms = DB.masterConfig.adminPagePerms || {}; records(p.username).forEach(function (r) { if (r.a.id) DB.masterConfig.adminPagePerms[r.a.id] = list.slice(); }); }
    try { saveDB(); } catch (x) {}
    try { if (typeof FB_DB !== 'undefined' && FB_DB) FB_DB.ref('tugwatch/masterConfig/access/' + p.username).set(JSON.parse(JSON.stringify(e))).catch(function () {}); } catch (x) {}
    try { TWSync.syncNow(['masterConfig', 'accounts', 'dynamicAdmins', 'users']); } catch (x) {}
  }
  function lvlRights(l) { return (LEVELS.filter(function (x) { return x[0] === l; })[0] || LEVELS[0])[3]; }
  var ST = { q: '', who: '', sec: '' };
  function render() {
    var host = $i('p-access-map'); if (!host) return;
    if (!isMasterNow()) { host.innerHTML = '<div class="empty">Only the Master can open the Access Map.</div>'; return; }
    var ps = people(), mods = modules(), q = ST.q.toLowerCase();
    if (ST.who) ps = ps.filter(function (p) { return p.username === ST.who; });
    var shown = mods.filter(function (m) { return (!q || (m.label + ' ' + m.sec).toLowerCase().indexOf(q) >= 0) && (!ST.sec || m.sec === ST.sec); });
    var secs = []; mods.forEach(function (m) { if (secs.indexOf(m.sec) < 0) secs.push(m.sec); });
    var info = {}, cnt = {};
    ps.forEach(function (p) { cnt[p.username] = 0; shown.forEach(function (m) { var c = info[p.username + '|' + m.page] = cellInfo(p, m.page); if (c.vis) cnt[p.username]++; }); });
    var head = '<div class="page-hdr"><div><div class="page-hdr-title">🔐 Access Map</div><div style="font-size:12px;color:var(--t3)">What every person really sees in the menu. Tap a square to change it — it applies to them within seconds, no sign-out needed.</div></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><input class="fi tw-am-q" type="search" data-nocaps style="width:190px" placeholder="Search sections…" value="' + E(ST.q) + '" oninput="twAmQ(this.value)" onsearch="twAmQ(this.value)">'
      + '<select class="fi" style="width:auto" onchange="twAmSet(\'sec\',this.value)"><option value="">All menu groups</option>' + secs.map(function (s) { return '<option' + (s === ST.sec ? ' selected' : '') + '>' + E(s) + '</option>'; }).join('') + '</select>'
      + '<select class="fi" style="width:auto" onchange="twAmSet(\'who\',this.value)"><option value="">Everyone</option>' + people().map(function (p) { return '<option value="' + E(p.username) + '"' + (p.username === ST.who ? ' selected' : '') + '>' + E(p.name) + '</option>'; }).join('') + '</select></div></div>';
    var legend = '<div class="am-leg">' + LEVELS.map(function (l) { return '<span class="am-c am-' + l[0] + '">' + l[1] + '</span> ' + l[2]; }).join(' &nbsp; ') + ' &nbsp; <span class="am-c am-free">🔓</span> Everyone always &nbsp; <span class="am-dot"></span> by an old default, not given by you</div>';
    if (!ps.length) { host.innerHTML = head + '<div class="empty">No staff or admin logins yet.</div>'; return; }
    var dflt = 0; Object.keys(info).forEach(function (k) { if (info[k].fromDefault) dflt++; });
    if (dflt) legend += '<div class="am-warn">⚠ <b>' + dflt + '</b> square' + (dflt > 1 ? 's are' : ' is') + ' visible only because of an old “everyone sees it” default (orange dot) — not because you gave it. <button class="btn btn-sm btn-outline" onclick="twAmClearDefaults(\'\',this)">Remove all of them</button> <span style="opacity:.75">or use ⋯ on one person.</span></div>';
    var t = '<div class="am-wrap"><table class="am-t"><thead><tr><th class="am-sec">Section</th>' + ps.map(function (p) {
      return '<th><div class="am-u"><b>' + E(p.name) + '</b><small>' + (p.role === 'admin' ? 'Fleet Admin' : 'Staff') + ' · sees ' + cnt[p.username] + '</small>'
        + '<div class="am-ua"><button class="btn btn-ghost btn-sm" title="See their menu" onclick="twAmPreview(\'' + E(p.username) + '\')">👁 Menu</button><button class="btn btn-ghost btn-sm" title="Whole column" onclick="twAmCol(\'' + E(p.username) + '\')">⋯</button></div></div></th>';
    }).join('') + '</tr></thead><tbody>';
    var sec = null;
    shown.forEach(function (m) {
      if (m.sec !== sec) { sec = m.sec; t += '<tr class="am-gr"><td colspan="' + (ps.length + 1) + '">' + E(sec) + '</td></tr>'; }
      t += '<tr><td class="am-sec"><div class="am-sn"><span>' + E(m.label) + '</span><button class="btn btn-ghost btn-sm" title="Whole row" onclick="twAmRow(\'' + E(m.page) + '\')">⋯</button></div></td>' + ps.map(function (p) {
        var c = info[p.username + '|' + m.page], L = LEVELS.filter(function (x) { return x[0] === c.lvl; })[0];
        if (c.free) return '<td><span class="am-c am-free" title="' + E(c.why) + '">🔓</span></td>';
        return '<td><button class="am-c am-' + c.lvl + '" title="' + E(p.name + ' — ' + m.label + ': ' + L[2] + ' · ' + c.why) + '" onclick="twAmPick(this,\'' + E(p.username) + '\',\'' + E(m.page) + '\')">' + L[1] + (c.fromDefault ? '<i class="am-dot"></i>' : '') + '</button></td>';
      }).join('') + '</tr>';
    });
    t += '</tbody></table></div>';
    host.innerHTML = head + legend + t;
  }
  var qT = null;
  window.twAmQ = function (v) { clearTimeout(qT); qT = setTimeout(function () { if (ST.q === v) return; ST.q = v; render(); var i = document.querySelector('#p-access-map .tw-am-q'); if (i) { i.focus(); try { i.setSelectionRange(i.value.length, i.value.length); } catch (e) {} } }, 350); };
  window.twAmSet = function (k, v, keep) { ST[k] = v; render(); if (keep) { var i = document.querySelector('#p-access-map .tw-am-q'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } } };
  function pop(anchor, html) {
    var old = $i('am-pop'); if (old) old.remove();
    var d = document.createElement('div'); d.id = 'am-pop'; d.innerHTML = html; document.body.appendChild(d);
    var r = anchor.getBoundingClientRect(), w = d.offsetWidth, h = d.offsetHeight;
    d.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    d.style.top = (r.bottom + h + 8 > innerHeight ? Math.max(8, r.top - h - 6) : r.bottom + 6) + 'px';
    setTimeout(function () { document.addEventListener('click', function cl(ev) { if (!d.contains(ev.target)) { d.remove(); document.removeEventListener('click', cl, true); } }, true); }, 0);
  }
  function person(un) { return people().filter(function (p) { return p.username === un; })[0]; }
  function label(pg) { var m = modules().filter(function (x) { return x.page === pg; })[0]; return m ? m.label : pg; }
  window.twAmPick = function (btn, un, pg) {
    var p = person(un); if (!p) return; var c = cellInfo(p, pg);
    pop(btn, '<div class="am-ph"><b>' + E(p.name) + '</b> · ' + E(label(pg)) + '<small>' + E(c.why) + '</small></div>' + LEVELS.map(function (l) {
      return '<button class="am-po' + (l[0] === c.lvl ? ' on' : '') + '" onclick="twAmSetCell(\'' + E(un) + '\',\'' + E(pg) + '\',\'' + l[0] + '\')"><span class="am-c am-' + l[0] + '">' + l[1] + '</span> ' + l[2] + '</button>';
    }).join(''));
  };
  window.twAmSetCell = function (un, pg, lvl) {
    var p = person(un); if (!p) return; var ch = {}; ch[pg] = lvlRights(lvl); write(p, ch);
    var ok = sees(p, pg) === (lvl !== 'none');
    try { audit('Access Map: ' + p.name + ' — ' + label(pg) + ' → ' + LEVELS.filter(function (l) { return l[0] === lvl; })[0][2], 'var(--accent)'); } catch (e) {}
    var x = $i('am-pop'); if (x) x.remove(); render();
    try { toast(ok ? '✓ ' + p.name + ': ' + label(pg) + ' — ' + LEVELS.filter(function (l) { return l[0] === lvl; })[0][2] : '⚠ Saved, but another rule still decides this square — tell me which one', ok ? 'var(--ok)' : 'var(--warn)'); } catch (e) {}
  };
  window.twAmRow = function (pg) {
    var b = event && event.target;
    pop(b, '<div class="am-ph"><b>' + E(label(pg)) + '</b><small>for everyone listed</small></div>' + LEVELS.map(function (l) { return '<button class="am-po" onclick="twAmBulk(\'row\',\'' + E(pg) + '\',\'' + l[0] + '\')"><span class="am-c am-' + l[0] + '">' + l[1] + '</span> ' + l[2] + ' for everyone</button>'; }).join(''));
  };
  window.twAmCol = function (un) {
    var b = event && event.target, p = person(un); if (!p) return;
    pop(b, '<div class="am-ph"><b>' + E(p.name) + '</b><small>every section shown in the map</small></div>'
      + LEVELS.map(function (l) { return '<button class="am-po" onclick="twAmBulk(\'col\',\'' + E(un) + '\',\'' + l[0] + '\')"><span class="am-c am-' + l[0] + '">' + l[1] + '</span> ' + l[2] + ' everywhere</button>'; }).join('')
      + '<button class="am-po" onclick="twAmClearDefaults(\'' + E(un) + '\',this)"><span class="am-c am-none">🧹</span> Remove the old defaults (keep what I gave)</button>'
      + '<div class="am-ph" style="margin-top:6px"><small>Copy the access of…</small></div>' + people().filter(function (x) { return x.username !== un; }).map(function (x) { return '<button class="am-po" onclick="twAmCopy(\'' + E(x.username) + '\',\'' + E(un) + '\')">📋 ' + E(x.name) + '</button>'; }).join(''));
  };
  window.twAmBulk = function (kind, key, lvl) {
    var mods = modules().filter(function (m) { return FREE.indexOf(m.page) < 0 && (!ST.sec || m.sec === ST.sec) && (!ST.q || (m.label + ' ' + m.sec).toLowerCase().indexOf(ST.q.toLowerCase()) >= 0); });
    var R = lvlRights(lvl), n = 0;
    if (kind === 'row') people().filter(function (p) { return !ST.who || p.username === ST.who; }).forEach(function (p) { var ch = {}; ch[key] = R; write(p, ch); n++; });
    else { var p = person(key), ch = {}; mods.forEach(function (m) { ch[m.page] = R; }); if (p) { write(p, ch); n = mods.length; } }
    try { audit('Access Map: ' + (kind === 'row' ? label(key) + ' for everyone' : 'all sections of ' + key) + ' → ' + lvl, 'var(--accent)'); } catch (e) {}
    var x = $i('am-pop'); if (x) x.remove(); render(); try { toast('Updated ' + n + (kind === 'row' ? ' people' : ' sections') + ' ✓', 'var(--ok)'); } catch (e) {}
  };
  window.twAmClearDefaults = function (un, btn) {
    if (btn && !btn.dataset.sure) { btn.dataset.sure = 1; btn.textContent = 'Tap again to confirm'; setTimeout(function () { if (btn) { delete btn.dataset.sure; } }, 4000); return; }
    var n = 0; people().filter(function (p) { return !un || p.username === un; }).forEach(function (p) {
      var ch = {}; modules().forEach(function (m) { if (cellInfo(p, m.page).fromDefault) ch[m.page] = {}; });
      if (Object.keys(ch).length) { write(p, ch); n += Object.keys(ch).length; }
    });
    try { audit('Access Map: removed ' + n + ' default-visible sections' + (un ? ' for ' + un : ' for everyone'), 'var(--accent)'); } catch (e) {}
    var x = $i('am-pop'); if (x) x.remove(); render(); try { toast(n + ' square' + (n === 1 ? '' : 's') + ' removed ✓', 'var(--ok)'); } catch (e) {}
  };
  window.twAmCopy = function (from, to) {
    var a = person(from), b = person(to); if (!a || !b) return; var ch = {};
    modules().forEach(function (m) { if (FREE.indexOf(m.page) >= 0) return; var acc = accOfU(a.username); ch[m.page] = sees(a, m.page) ? (acc && acc.pages[m.page] ? acc.pages[m.page] : lvlRights('edit')) : {}; });
    write(b, ch); try { audit('Access Map: copied access of ' + a.name + ' to ' + b.name, 'var(--accent)'); } catch (e) {}
    var x = $i('am-pop'); if (x) x.remove(); render(); try { toast(b.name + ' now has the same access as ' + a.name + ' ✓', 'var(--ok)'); } catch (e) {}
  };
  window.twAmPreview = function (un) {
    var p = person(un); if (!p) return; var old = $i('am-pv'); if (old) old.remove();
    var groups = [], cur = null;
    modules().concat(FREE.map(function (f) { return { page: f, label: (typeof PAGE_TITLES !== 'undefined' && PAGE_TITLES[f]) || f, sec: 'Always' }; })).forEach(function (m) {
      if (!sees(p, m.page)) return; if (!cur || cur.sec !== m.sec) { cur = { sec: m.sec, items: [] }; groups.push(cur); } cur.items.push(m.label);
    });
    var m = document.createElement('div'); m.id = 'am-pv'; m.className = 'overlay on'; m.style.zIndex = 10080;
    m.innerHTML = '<div class="modal" style="max-width:420px"><div class="modal-title">👁 ' + E(p.name) + '’s menu</div><div class="modal-sub">Exactly what ' + E(p.name) + ' sees (' + (p.role === 'admin' ? 'Fleet Admin' : 'Staff') + ')</div><div class="modal-body am-pvb">'
      + groups.map(function (g) { return '<div class="am-pvs">' + E(g.sec) + '</div>' + g.items.map(function (i) { return '<div class="am-pvi">' + E(i) + '</div>'; }).join(''); }).join('')
      + '</div><div class="modal-footer"><button class="btn btn-outline" onclick="document.getElementById(\'am-pv\').remove()">Close</button></div></div>';
    document.body.appendChild(m);
  };
  window.twRenderAccessMap = render;
  window.TWAM = { people: people, cellInfo: cellInfo, levels: LEVELS, sees: sees };
  /* page + master-only menu item */
  var addNav = setInterval(function () {
    var dash = $i('p-dashboard'), anchor = document.querySelector('.nav-item[data-page="users"]') || document.querySelector('.nav-item[data-page="godpanel"]');
    if (!dash || !anchor) return;
    if (!$i('p-access-map')) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-access-map'; dash.parentNode.appendChild(d); }
    if (!document.querySelector('.nav-item[data-page="access-map"]')) {
      var n = document.createElement('div'); n.className = 'nav-item master-only'; n.setAttribute('data-page', 'access-map');
      n.innerHTML = '<span style="width:18px;text-align:center;font-size:14px">🔐</span>Access Map'; n.style.display = isMasterNow() ? '' : 'none';
      anchor.parentNode.insertBefore(n, anchor.nextSibling);
    }
    try { PAGE_HOOKS['access-map'] = 'twRenderAccessMap'; PAGE_TITLES['access-map'] = 'Access Map'; } catch (e) {}
    clearInterval(addNav);
  }, 700);
  /* the old admin "Rights" screen saved to a list nothing used — point it at the map */
  if (typeof saveAdminRights === 'function') {
    var oSar = saveAdminRights;
    saveAdminRights = window.saveAdminRights = function () {
      var id = (($i('ar-admin-id') || {}).value || ''), r = oSar.apply(this, arguments);
      try { var p = people().filter(function (x) { return x.id === id; })[0]; if (p) { var ch = {}; var on = [].map.call(document.querySelectorAll('.ar-right'), function (cb) { return [cb.value, cb.checked]; }); on.forEach(function (x) { if (modules().some(function (m) { return m.page === x[0]; })) ch[x[0]] = x[1] ? lvlRights('full') : {}; }); if (Object.keys(ch).length) write(p, ch); } } catch (e) {}
      return r;
    };
  }

  var st = document.createElement('style');
  st.textContent = '.nav-section.tw-acc-empty{display:none!important}'
    + '#p-access-map .page-hdr{flex-wrap:wrap;gap:10px}.am-leg{font-size:12px;color:var(--t3);margin:4px 0 10px;display:flex;flex-wrap:wrap;gap:6px;align-items:center}'
    + '.am-wrap{overflow:auto;max-height:calc(100vh - 230px);border:1px solid var(--b1,#eef0f3);border-radius:16px;background:var(--s1,#fff)}'
    + '.am-t{border-collapse:separate;border-spacing:0;width:max-content;min-width:100%;font-size:12.5px}.am-t th,.am-t td{padding:5px 6px!important;border-bottom:1px solid var(--b1,#eef0f3);text-align:center;background:var(--s1,#fff)}'
    + '.am-t thead th{position:sticky;top:0;z-index:3;vertical-align:bottom;min-width:104px}.am-t .am-sec{position:sticky;left:0;z-index:2;text-align:left;min-width:200px;max-width:240px;box-shadow:1px 0 0 var(--b1,#eef0f3)}.am-t thead .am-sec{z-index:4}'
    + '.am-u b{display:block;font-size:12.5px;white-space:nowrap}.am-u small{display:block;font-size:10.5px;color:var(--t3);font-weight:600}.am-ua{display:flex;justify-content:center;gap:2px;margin-top:3px}.am-ua .btn{padding:2px 6px!important;font-size:11px!important;min-height:0!important}'
    + '.am-gr td{text-align:left!important;font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.6px;color:var(--t3);background:var(--s2,#f8fafc)!important;position:sticky;left:0}'
    + '.am-sn{display:flex;justify-content:space-between;align-items:center;gap:6px}.am-sn span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.am-sn .btn{padding:0 6px!important;min-height:0!important;opacity:.5}.am-sn .btn:hover{opacity:1}'
    + '.am-c{position:relative;display:inline-flex;align-items:center;justify-content:center;width:34px;height:28px;border-radius:9px;border:0;font-size:14px;cursor:pointer;transition:transform .12s}button.am-c:hover{transform:scale(1.12)}'
    + '.am-none{background:#f1f5f9;filter:grayscale(1);opacity:.55}.am-view{background:#dbeafe}.am-edit{background:#dcfce7}.am-full{background:#fef3c7}.am-free{background:#ede9fe;cursor:default}'
    + '.am-dot,i.am-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#f97316}i.am-dot{position:absolute;top:2px;right:2px}'
    + '#am-pop{position:fixed;z-index:10090;background:var(--s1,#fff);border:1px solid var(--b2,#e5e7eb);border-radius:14px;box-shadow:0 16px 40px rgba(15,23,42,.18);padding:8px;min-width:240px;max-width:300px;max-height:70vh;overflow:auto}'
    + '.am-ph{padding:4px 6px 8px;font-size:12.5px}.am-ph small{display:block;color:var(--t3);font-size:11px;margin-top:2px}.am-po{display:flex;gap:8px;align-items:center;width:100%;border:0;background:transparent;padding:6px;border-radius:9px;font-size:13px;text-align:left;cursor:pointer;color:inherit}.am-po:hover,.am-po.on{background:var(--s2,#f1f5f9)}.am-po.on{font-weight:800}.am-po .am-c{width:28px;height:24px}'
    + '.am-warn{font-size:12.5px;background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;border-radius:12px;padding:8px 12px;margin:0 0 10px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}.am-pvb{max-height:60vh;overflow:auto}.am-pvs{font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.6px;color:var(--t3);margin:10px 0 4px}.am-pvi{padding:6px 10px;border-radius:9px;background:var(--s2,#f8fafc);margin-bottom:4px;font-size:13px}';
  document.head.appendChild(st);
})();
