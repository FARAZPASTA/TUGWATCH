/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.17.0 — lock-down readiness, test site, install as app, data health,
   "who can see what"
   ═══════════════════════════════════════════════════════════════════════ */

/* ───────── 1. Lock-down readiness (Master Control › Security Center) ─────────
   Checks, in plain words, whether it is safe to publish the locked rules, and whether
   the database is still open to anyone on the internet. */
var TW_DB_URL = (typeof FIREBASE_CONFIG !== 'undefined' && FIREBASE_CONFIG.databaseURL) || 'https://tugwatch-default-rtdb.firebaseio.com';
function twDbIsOpen() {
  /* ask the database WITHOUT signing in: if it answers with data, anyone can read it */
  return fetch(TW_DB_URL + '/tugwatch/masterName.json?shallow=true', { cache: 'no-store', credentials: 'omit' })
    .then(function (r) { return r.status === 200 ? 'open' : (r.status === 401 || r.status === 403 ? 'locked' : 'unknown'); })
    .catch(function () { return 'unknown'; });
}
window.twDbIsOpen = twDbIsOpen;
function twLockReadiness() {
  var out = { checks: [], ready: false };
  if (!TWAuth.ready()) return Promise.resolve(out);
  var user = FB_AUTH.currentUser;
  return Promise.all([
    twDbIsOpen(),
    user ? FB_DB.ref('tugwatch_roles/' + user.uid).once('value').then(function (s) { return s.val(); }).catch(function () { return null; }) : Promise.resolve(null),
    TWAuth.status().catch(function () { return []; })
  ]).then(function (r) {
    var open = r[0], myRole = r[1], rows = r[2] || [];
    var notReady = rows.filter(function (x) { return !x.secure; });
    out.open = open;
    out.checks = [
      { ok: !!user, t: 'This computer uses secure sign-in', fix: 'Sign out and sign in again.' },
      { ok: !!(myRole && myRole.role === 'master'), t: 'Your Master role is registered in the cloud', fix: 'Click “Convert stored passwords now”, wait a minute, then sign out and in again.' },
      { ok: !notReady.length, t: 'Every person has a secure login' + (notReady.length ? ' (' + notReady.length + ' not yet: ' + notReady.map(function (x) { return '@' + x.username; }).slice(0, 6).join(', ') + ')' : ''), fix: 'Ask them to sign in once, or set a new password for them in Team Directory. Delete accounts nobody uses.' },
      { ok: TWAuth.authOnly(), t: 'Stage 2 finished (stored passwords removed)', fix: 'Click “Finish security setup (Stage 2)” below.' }
    ];
    out.ready = out.checks.every(function (c) { return c.ok; });
    return out;
  });
}
window.twLockReadiness = twLockReadiness;
(function () {
  if (typeof renderSecurityCenter !== 'function') return;
  var o = renderSecurityCenter;
  renderSecurityCenter = window.renderSecurityCenter = function () {
    var r = o.apply(this, arguments);
    var el = document.getElementById('tw-security-center'); if (!el || !CU || CU.role !== 'master') return r;
    var box = document.getElementById('tw-lock-box');
    if (!box) { box = document.createElement('div'); box.id = 'tw-lock-box'; el.parentNode.insertBefore(box, el); }
    box.innerHTML = '<div style="font-size:12px;color:var(--t3);padding:8px 0">Checking lock-down readiness…</div>';
    twLockReadiness().then(function (s) {
      var head = s.open === 'open'
        ? '<div style="background:#fef2f2;border:1px solid #fecaca;color:#991b1b;border-radius:10px;padding:10px 12px;font-weight:700;margin-bottom:10px">🔓 Your database is OPEN — anyone who finds its address can read and change all data (salaries, bank details, crew). Lock it as soon as the checks below are green.</div>'
        : s.open === 'locked'
          ? '<div style="background:#f0fdf4;border:1px solid #bbf7d0;color:#166534;border-radius:10px;padding:10px 12px;font-weight:700;margin-bottom:10px">🔒 Database is locked — only your signed-in team can read it.</div>'
          : '<div style="background:#f8fafc;border:1px solid var(--b2);border-radius:10px;padding:10px 12px;margin-bottom:10px">Could not check whether the database is open (offline?).</div>';
      box.innerHTML = '<div class="data-card" style="padding:14px;margin-bottom:12px"><div style="font-weight:800;font-size:14px;margin-bottom:8px">🛡️ Lock-down</div>' + head
        + s.checks.map(function (c) { return '<div style="display:flex;gap:8px;align-items:flex-start;font-size:12.5px;padding:4px 0"><span>' + (c.ok ? '✅' : '⏳') + '</span><div><b>' + esc(c.t) + '</b>' + (c.ok ? '' : '<div style="color:var(--t3);font-size:11.5px">' + esc(c.fix) + '</div>') + '</div></div>'; }).join('')
        + (s.open === 'locked' ? '' : s.ready
          ? '<div style="margin-top:10px;padding:10px 12px;border-radius:10px;background:#eff6ff;border:1px solid #bfdbfe;font-size:12.5px"><b>All green — ready to lock.</b> On your Mac run:<br><code style="user-select:all">bash ~/Downloads/TugWatch_update_9.20.0/LOCK_SECURITY.command</code><br><span style="color:var(--t3)">If anything goes wrong afterwards, <code>UNLOCK_SECURITY.command</code> in the same folder puts the old rules back.</span></div>'
          : '<div style="margin-top:10px;font-size:12px;color:var(--t3)">Do not lock yet — people who are not ready would be shut out.</div>')
        + '</div>';
    });
    return r;
  };
})();

/* ───────── 2. Test site label ───────── */
(function () {
  var h = location.hostname;
  if (!/--|staging|localhost|127\.0\.0\.1/.test(h)) return;
  window.TW_IS_TEST_SITE = true;
  var add = function () {
    if (document.getElementById('tw-test-flag')) return;
    var b = document.createElement('div'); b.id = 'tw-test-flag';
    b.style.cssText = 'position:fixed;left:50%;top:0;transform:translateX(-50%);z-index:200000;background:#f59e0b;color:#111;font:800 11px system-ui;padding:3px 12px;border-radius:0 0 8px 8px;pointer-events:none';
    b.textContent = 'TEST VERSION — uses your real data';
    document.body.appendChild(b);
  };
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
})();

/* ───────── 3. Install as an app ───────── */
(function () {
  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; twInstallOffer(); });
  var standalone = function () { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone; };
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent), mac = /Macintosh/.test(navigator.userAgent) && !('ontouchend' in document);
  window.twInstallApp = function () {
    if (deferred) { deferred.prompt(); deferred.userChoice.then(function () { deferred = null; var b = document.getElementById('tw-install'); if (b) b.remove(); }); return; }
    var how = ios ? 'On iPhone / iPad: tap the Share button (square with an arrow) in Safari, then “Add to Home Screen”.'
      : mac ? 'On Mac: in Safari choose File › Add to Dock. In Chrome or Edge click the install icon at the right of the address bar. (Firefox cannot install apps.)'
        : 'On Android: open the browser menu (⋮) and tap “Install app” or “Add to Home screen”. On Windows: click the install icon at the right of the address bar in Chrome or Edge.';
    uiAlert('📲 Install TugWatch\n\n' + how + '\n\nIt then opens full screen from its own icon, like a normal app.');
  };
  function twInstallOffer() {
    if (standalone() || !window.CU) return;
    try { if (localStorage.getItem('tw-install-no') && Date.now() - +localStorage.getItem('tw-install-no') < 14 * 864e5) return; } catch (e) {}
    if (document.getElementById('tw-install')) return;
    var b = document.createElement('div'); b.id = 'tw-install';
    b.style.cssText = 'position:fixed;left:12px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:10050;background:#0B2545;color:#fff;border-radius:12px;padding:9px 10px 9px 12px;display:flex;gap:8px;align-items:center;font:600 12.5px system-ui;box-shadow:0 8px 24px rgba(0,0,0,.3)';
    b.innerHTML = '<img src="/icons/icon-32.png" width="22" height="22" style="border-radius:5px"> Install TugWatch as an app <button style="background:#38bdf8;color:#0B2545;border:none;border-radius:8px;padding:5px 10px;font-weight:800;cursor:pointer">Install</button><button title="Not now" style="background:none;border:none;color:#94a3b8;cursor:pointer;font-size:15px">✕</button>';
    b.children[1].onclick = function () { twInstallApp(); };
    b.children[2].onclick = function () { try { localStorage.setItem('tw-install-no', Date.now()); } catch (e) {} b.remove(); };
    document.body.appendChild(b);
  }
  /* phones that never fire the browser prompt (iPhone) get the tip once after sign-in */
  setTimeout(function () { if (ios && window.innerWidth < 900) twInstallOffer(); }, 20000);
})();

/* ───────── 4. Data health checklist ───────── */
function twDataHealth() {
  var vs = (DB.vessels || []).filter(Boolean), rows = [];
  var add = function (sev, area, text, go, lab) { rows.push({ sev: sev, area: area, text: text, go: go || '', lab: lab }); };
  vs.forEach(function (v) {
    var vn = v.name || 'Vessel';
    if (typeof TVX_FOLDERS !== 'undefined' && typeof twFolderStatus === 'function') TVX_FOLDERS.filter(function (f) { return f[3]; }).forEach(function (f) {
      var s = twFolderStatus(v, f[0]);
      if (s.s === 'miss') add(2, vn, f[2] + ' is missing — upload it, or mark Not applicable', "twCritGo('" + v.id + "','" + f[0] + "')", 'Missing');
      else if (s.s === 'bad') add(3, vn, f[2] + ' EXPIRED on ' + fmtDate(s.d), "twCritGo('" + v.id + "','" + f[0] + "')");
      else if (s.s === 'soon') add(2, vn, f[2] + ' expires ' + fmtDate(s.d) + ' (' + s.days + ' days)', "twCritGo('" + v.id + "','" + f[0] + "')");
    });
    if (!v.imo && !v.officialNo) add(1, vn, 'No IMO / official number entered', "showPage('vessels')");
    if (!(v.photos || []).filter(function (p) { return p && !/^blob:/.test(String(p.url || p.data || p)); }).length) add(1, vn, 'No vessel photo', "showPage('vessels')");
    ['anchorNos', 'anchorWeight', 'fuelCap', 'fwCap'].forEach(function (k) { /* only flag when the field exists in this setup */ if (k in v && !String(v[k] || '').trim()) add(1, vn, 'Empty: ' + k.replace(/([A-Z])/g, ' $1').toLowerCase(), "showPage('vessels')"); });
  });
  (DB.certs || []).forEach(function (c) {
    if (!c) return;
    var undated = !c.expiry && !c.noExpiry;
    var folder = typeof twCertFolderOf === 'function' ? twCertFolderOf(c.name, c) : '';
    if (undated && /registry|survey|fire|insurance|pi|crit-/.test(folder) && c.fileData) add(1, vname(c.vessel), '“' + c.name + '” has no expiry date — open it and click ＋ Add expiry', "twCritGo('" + c.vessel + "','" + folder + "')");
    if (!c.fileData && c.name) add(1, vname(c.vessel), 'Certificate “' + c.name + '” has no file attached', "showPage('certificates')");
  });
  /* duplicate companies */
  try {
    var seen = {}; (DB.companies || DB.companyProfiles || []).forEach(function (co) { if (!co) return; var k = (typeof twCoKey === 'function' ? twCoKey(co.name || co.companyName || '') : String(co.name || '').toUpperCase().replace(/[^A-Z0-9]/g, '')); if (!k) return; seen[k] = (seen[k] || 0) + 1; });
    Object.keys(seen).forEach(function (k) { if (seen[k] > 1) add(1, 'Companies', seen[k] + ' copies of the same company (' + k + ') — merge them', "typeof twMergeCompanies==='function'&&twMergeCompanies()"); });
  } catch (e) {}
  /* people */
  [].concat(DB.accounts || [], DB.dynamicAdmins || [], DB.users || []).forEach(function (a) { if (a && a.securityNote) add(2, 'Users', '@' + a.username + ': ' + a.securityNote, "showPage('usermgmt')"); });
  /* sync */
  try { var tl = TWSync.tooLarge ? Object.keys(TWSync.tooLarge() || {}) : []; if (tl.length) add(3, 'Cloud', 'Too large to save to the cloud: ' + tl.join(', ') + ' — open Tools › Move files to Storage', "typeof twMoveFilesTool==='function'&&twMoveFilesTool()"); } catch (e) {}
  return rows.sort(function (a, b) { return b.sev - a.sev; });
}
function twDataHealthOpen() {
  var rows = twDataHealth(), old = document.getElementById('tw-health'); if (old) old.remove();
  var col = { 3: ['#fee2e2', '#991b1b', 'Urgent'], 2: ['#ffedd5', '#9a3412', 'Soon'], 1: ['#f1f5f9', '#334155', 'Tidy up'] };
  var m = document.createElement('div'); m.id = 'tw-health'; m.className = 'overlay on'; m.style.zIndex = 10060;
  m.innerHTML = '<div class="modal" style="max-width:760px;max-height:90vh;display:flex;flex-direction:column"><div style="display:flex;align-items:center;gap:8px"><div class="modal-title" style="flex:1;margin:0">🩺 Data health</div><button class="btn btn-ghost btn-sm" onclick="document.getElementById(\'tw-health\').remove()">✕</button></div>'
    + '<div class="modal-sub">' + (rows.length ? rows.length + ' thing(s) to look at. Click a line to go there.' : 'Everything looks complete. 👍') + '</div>'
    + '<div style="overflow:auto;flex:1;min-height:0">' + rows.map(function (r) {
      var c = col[r.sev];
      return '<div style="display:flex;gap:10px;align-items:center;padding:8px 6px;border-bottom:1px solid var(--b1);cursor:' + (r.go ? 'pointer' : 'default') + '" ' + (r.go ? 'onclick="document.getElementById(\'tw-health\').remove();' + esc(r.go) + '"' : '') + '><span style="background:' + c[0] + ';color:' + c[1] + ';border-radius:6px;font-size:10px;font-weight:800;padding:2px 7px;flex:none;width:58px;text-align:center">' + (r.lab || c[2]) + '</span><span style="font-weight:700;flex:none;min-width:90px;font-size:12px">' + esc(r.area) + '</span><span style="font-size:12.5px">' + esc(r.text) + '</span></div>';
    }).join('') + '</div></div>';
  document.body.appendChild(m);
}
Object.assign(window, { twDataHealth: twDataHealth, twDataHealthOpen: twDataHealthOpen });

/* ───────── 5. Who can see what ───────── */
function twAccessMatrix() {
  if (!window.CU || !/master|admin/.test(CU.role)) return uiAlert('Only Master / Fleet Admin can see this.');
  var pages = [].map.call(document.querySelectorAll('.nav-item[data-page]'), function (n) { return { p: n.getAttribute('data-page'), t: (n.textContent || '').replace(/\s+/g, ' ').trim().replace(/\s*\d+$/, '') }; })
    .filter(function (x, i, a) { return x.t && a.map(function (y) { return y.p; }).indexOf(x.p) === i; });
  var people = [].concat(DB.accounts || [], DB.dynamicAdmins || [], DB.users || []).filter(function (a, i, arr) { return a && a.username && arr.map(function (b) { return b && String(b.username).toUpperCase(); }).indexOf(String(a.username).toUpperCase()) === i; });
  var acc = (DB.masterConfig && DB.masterConfig.access) || {};
  var cell = function (a, p) {
    if (a.role === 'admin') return ['✓', '#166534', 'Full (admin)'];
    var x = acc[String(a.username).toUpperCase()] || acc[a.username];
    if (x && x.pages && x.pages[p]) { var q = x.pages[p]; if (!q.v) return ['—', '#9ca3af', 'No access']; var f = (q.a ? 'add ' : '') + (q.e ? 'edit ' : '') + (q.d ? 'delete ' : ''); return [f ? '✓' : '👁', f ? '#166534' : '#1d4ed8', f ? 'View + ' + f.trim() : 'View only']; }
    var perms = a.permissions || [];
    if (perms.indexOf(p) >= 0 || perms.indexOf('all_operational') >= 0) return ['✓', '#166534', 'Allowed by role'];
    return x ? ['—', '#9ca3af', 'Not given'] : ['?', '#9a3412', 'Default access (no wizard answers saved)'];
  };
  var old = document.getElementById('tw-accm'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-accm'; m.className = 'overlay on'; m.style.zIndex = 10060;
  m.innerHTML = '<div class="modal" style="max-width:min(1200px,98vw);width:98vw;max-height:92vh;display:flex;flex-direction:column"><div style="display:flex;align-items:center;gap:8px"><div class="modal-title" style="flex:1;margin:0">👥 Who can see what</div><button class="btn btn-ghost btn-sm" onclick="document.getElementById(\'tw-accm\').remove()">✕</button></div>'
    + '<div class="modal-sub">✓ can work in it · 👁 view only · — hidden · ? not set up (uses old defaults — open the person and run the access questions). Hover a mark for details.</div>'
    + '<div style="overflow:auto;flex:1;min-height:0;border:1px solid var(--b1);border-radius:10px"><table style="border-collapse:separate;border-spacing:0;font-size:11.5px;width:100%"><thead><tr><th style="position:sticky;top:0;left:0;z-index:2;background:var(--bg1,#fff);text-align:left;padding:6px">Section</th>'
    + people.map(function (a) { return '<th style="position:sticky;top:0;background:var(--bg1,#fff);padding:6px;font-size:10.5px;white-space:nowrap">' + esc(a.name || a.username) + '<div style="font-weight:500;color:var(--t3)">@' + esc(a.username) + ' · ' + esc(a.role || 'staff') + '</div></th>'; }).join('') + '</tr></thead><tbody>'
    + pages.map(function (pg) { return '<tr><td style="position:sticky;left:0;background:var(--bg1,#fff);padding:5px 6px;font-weight:700;white-space:nowrap;border-top:1px solid var(--b1)">' + esc(pg.t) + '</td>' + people.map(function (a) { var c = cell(a, pg.p); return '<td title="' + esc(c[2]) + '" style="text-align:center;border-top:1px solid var(--b1);color:' + c[1] + ';font-weight:800">' + c[0] + '</td>'; }).join('') + '</tr>'; }).join('')
    + '</tbody></table></div><div style="font-size:11px;color:var(--t3);margin-top:6px">Sensitive items (bank, salary, insured values, export) follow each person’s answers in the access questions.</div></div>';
  document.body.appendChild(m);
}
window.twAccessMatrix = twAccessMatrix;

/* buttons: Tools menu gets Data health; Master Control gets Data health + Who can see what */
setInterval(function () {
  var tm = document.querySelector('#tw-tools .tw-tools-menu');
  if (tm && !tm.querySelector('.tw-dh')) {
    tm.insertAdjacentHTML('beforeend', '<button class="btn btn-ghost btn-sm tw-dh" onclick="twDataHealthOpen()">🩺 Data health</button>'
      + '<button class="btn btn-ghost btn-sm tw-dh2 admin-only" onclick="twAccessMatrix()">👥 Who can see what</button>'
      + '<button class="btn btn-ghost btn-sm tw-dh3" onclick="twInstallApp()">📲 Install as app</button>');
    var ex = document.getElementById('tw-mob-extra'); if (ex) ex.remove(); /* phone menu rebuilds with the new buttons */
  }
}, 2000);

/* the rules shown in the Security Center are the same ones LOCK_SECURITY.command publishes
   (Master Control settings — masterConfig — can now only be changed by Master / Admin) */
try { TW_SECURE_RULES_JSON = window.TW_SECURE_RULES_JSON = TW_SECURE_RULES_JSON.replace("$section !== 'disabledAdmins'", "$section !== 'disabledAdmins' && $section !== 'masterConfig'"); } catch (e) {}
