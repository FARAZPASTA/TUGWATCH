/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.32.1 — “🔐 Secure my login now”
   On the Lock-down card, when this computer is not using secure sign-in, the signed-in person can
   create their secure login right there and see the exact reason if Firebase refuses.
   ═══════════════════════════════════════════════════════════════════════ */
function twSecureMe() {
  if (!window.CU) return;
  var old = document.getElementById('tw-secme'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-secme'; m.className = 'overlay on'; m.style.zIndex = 10095;
  m.innerHTML = '<div class="modal" style="max-width:440px"><div class="modal-title">🔐 Secure my login</div>'
    + '<div class="modal-sub">Creates the secure sign-in for <b>@' + twEsc(CU.username || '') + '</b>. Type the password you use to sign in to TugWatch. If it is shorter than 6 characters, also choose a new one.</div>'
    + '<div class="fg"><label class="fl">Current TugWatch password</label><input class="fi" type="password" id="tw-secme-p" data-nocaps autocomplete="current-password"></div>'
    + '<div class="fg"><label class="fl">New password (optional — needed if the current one is under 6 characters)</label><input class="fi" type="password" id="tw-secme-n" data-nocaps autocomplete="new-password"></div>'
    + '<div id="tw-secme-msg" style="font-size:12.5px;min-height:18px"></div>'
    + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-secme\').remove()">Cancel</button><button class="btn btn-primary" id="tw-secme-go">Secure my login</button></div></div>';
  document.body.appendChild(m);
  var msg = function (t, bad) { var e = document.getElementById('tw-secme-msg'); e.style.color = bad ? 'var(--err)' : 'var(--ok)'; e.textContent = t; };
  document.getElementById('tw-secme-go').onclick = function () {
    var cur = document.getElementById('tw-secme-p').value, nw = document.getElementById('tw-secme-n').value, b = this;
    if (!cur) return msg('Type your current password.', true);
    var pw = nw || cur;
    if (pw.length < 6) return msg('Secure sign-in needs at least 6 characters — type a new password in the second box.', true);
    if (!TWAuth.ready()) return msg('Not connected to the cloud yet — wait a few seconds and try again.', true);
    /* the current password must match the stored one — same check as signing in */
    var u = TWAuth.norm(CU.username), role = CU.role === 'master' ? 'master' : CU.role === 'admin' ? 'admin' : 'staff';
    var ds = Object.assign({}, DB);
    var check = (typeof findUserInDataset === 'function') ? Promise.resolve(FB_DB.ref('tugwatch/masterPass').once('value').then(function (s) { if (s.val()) ds.masterPass = s.val(); }).catch(function () {})).then(function () { return !!findUserInDataset(ds, u, cur); }) : Promise.resolve(true);
    b.disabled = true; b.textContent = 'Working…'; msg('', false);
    check.then(function (ok) {
      if (!ok) throw Object.assign(new Error('That is not your current TugWatch password.'), { code: 'tw/wrong' });
      return TWAuth.provision(u, pw, role, { self: true });
    }).then(function (res) {
      try { TWAuth.markPwChanged(res.uid); } catch (e) {}
      try { TWAuth.rememberOffline(u, pw, CU); } catch (e) {}
      try { audit('🔐 Secure login created for @' + u + (nw ? ' (new password)' : ''), 'var(--ok)'); } catch (e) {}
      msg('✅ Done. Your secure login is active' + (nw ? ' — from now on sign in with the NEW password.' : '.'), false);
      b.textContent = 'Close'; b.disabled = false; b.onclick = function () { m.remove(); try { renderSecurityCenter(); } catch (e) {} };
    }).catch(function (e) {
      b.disabled = false; b.textContent = 'Secure my login';
      var c = (e && e.code) || '', t = (e && e.message) || String(e);
      var why = {
        'auth/operation-not-allowed': 'Email/Password sign-in is switched OFF in Firebase (Authentication › Sign-in method).',
        'auth/weak-password': 'Password too short — at least 6 characters.',
        'auth/network-request-failed': 'No connection to Firebase — check the internet and try again.',
        'auth/too-many-requests': 'Too many tries — wait 10 minutes.',
        'auth/admin-restricted-operation': 'New accounts are blocked in Firebase (Authentication › Settings › User actions › enable "Create").',
        'auth/configuration-not-found': 'Authentication is not set up in Firebase (Authentication › Get started).',
        'PERMISSION_DENIED': 'The database refused to save the login (rules locked?) — run UNLOCK_SECURITY.command, then try again.'
      }[c] || (/permission/i.test(t) ? 'The database refused to save the login — run UNLOCK_SECURITY.command, then try again.' : '');
      msg('Not done: ' + (why || t) + (c ? '  [' + c + ']' : ''), true);
      console.warn('Secure my login:', c, t);
    });
  };
}
window.twSecureMe = twSecureMe;
(function () {
  if (typeof renderSecurityCenter !== 'function') return;
  var o = renderSecurityCenter;
  renderSecurityCenter = window.renderSecurityCenter = function () {
    var r = o.apply(this, arguments), n = 0;
    var iv = setInterval(function () {
      var box = document.getElementById('tw-lock-box'); n++;
      if (n > 40) return clearInterval(iv);
      if (!box || !/Lock-down/.test(box.textContent) || box.querySelector('.tw-secme-btn')) return;
      clearInterval(iv);
      if (FB_AUTH && FB_AUTH.currentUser) return;
      var card = box.querySelector('.data-card') || box;
      card.insertAdjacentHTML('beforeend', '<div style="margin-top:10px;padding:10px 12px;border-radius:10px;background:#fff7ed;border:1px solid #fed7aa;font-size:12.5px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="flex:1;min-width:200px"><b>This computer is not using secure sign-in.</b> Create your secure login here — it tells you exactly what is wrong if it cannot.</span><button class="btn btn-primary btn-sm tw-secme-btn" onclick="twSecureMe()">🔐 Secure my login now</button></div>');
    }, 250);
    return r;
  };
})();

/* Sign-in: wait for the cloud connection before checking the password (pressing Sign In right after
   the page opened skipped the secure check and said "Invalid user ID or password" for a new password),
   and ignore a second press while the first is still running. */
(function () {
  if (typeof doLogin !== 'function') return;
  var o = doLogin, busy = false;
  doLogin = window.doLogin = async function () {
    if (busy) return; busy = true;
    try {
      if (navigator.onLine !== false && !(window.TWAuth && TWAuth.ready())) {
        var btn = document.getElementById('login-btn'); if (btn) { btn.textContent = 'Connecting…'; btn.disabled = true; }
        var t0 = Date.now();
        while (!(window.TWAuth && TWAuth.ready()) && Date.now() - t0 < 12000) await new Promise(function (r) { setTimeout(r, 200); });
        if (btn) { btn.textContent = 'Sign In'; btn.disabled = false; }
      }
      return await o.apply(this, arguments);
    } finally { busy = false; }
  };
})();
/* one secure-login creation at a time per person (several at once made duplicate logins) */
(function () {
  if (!window.TWAuth || !TWAuth.provision) return;
  var op = TWAuth.provision, running = {};
  TWAuth.provision = function (u, p, role, opts) {
    var k = TWAuth.norm(u) + (opts && opts.self ? ':self' : '');
    if (running[k]) return running[k];
    running[k] = op.apply(this, arguments).then(function (r) { delete running[k]; return r; }, function (e) { delete running[k]; throw e; });
    return running[k];
  };
})();
