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

/* After adding a person (or setting a new password) in Team Directory: a countdown until their
   secure login is ready, so you know exactly when they can sign in. */
function twLoginCountdown(username, pw) {
  var u = TWAuth.norm(username), key = TWAuth.keyOf(username), start = Date.now(), LIMIT = 45;
  var old = document.getElementById('tw-lcd'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-lcd'; m.className = 'overlay on'; m.style.zIndex = 10096;
  m.innerHTML = '<div class="modal" style="max-width:420px;text-align:center"><div class="modal-title">🔐 Creating the secure login for @' + twEsc(u) + '</div>'
    + '<div style="position:relative;width:120px;height:120px;margin:16px auto"><svg width="120" height="120" style="transform:rotate(-90deg)"><circle cx="60" cy="60" r="52" fill="none" stroke="var(--b2)" stroke-width="10"/><circle id="tw-lcd-arc" cx="60" cy="60" r="52" fill="none" stroke="#1877f2" stroke-width="10" stroke-linecap="round" stroke-dasharray="326.7" stroke-dashoffset="0" style="transition:stroke-dashoffset 1s linear"/></svg>'
    + '<div id="tw-lcd-n" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:800">' + LIMIT + '</div></div>'
    + '<div id="tw-lcd-msg" style="font-size:13px;color:var(--t2);min-height:40px">Please keep this page open — they can sign in when this turns green.</div>'
    + '<div class="modal-footer" style="justify-content:center"><button class="btn btn-ghost" id="tw-lcd-x">Close</button></div></div>';
  document.body.appendChild(m);
  var done = false, iv, close = function () { clearInterval(iv); m.remove(); };
  document.getElementById('tw-lcd-x').onclick = close;
  var msg = function (h, c) { var e = document.getElementById('tw-lcd-msg'); if (e) { e.innerHTML = h; e.style.color = c || 'var(--t2)'; } };
  var finish = function (ok, h) {
    done = true; clearInterval(iv);
    var arc = document.getElementById('tw-lcd-arc'), n = document.getElementById('tw-lcd-n');
    if (arc) { arc.style.stroke = ok ? '#16a34a' : '#dc2626'; arc.style.strokeDashoffset = '0'; }
    if (n) n.textContent = ok ? '✓' : '!';
    msg(h, ok ? 'var(--ok)' : 'var(--err)');
    var x = document.getElementById('tw-lcd-x'); if (x) x.textContent = ok ? 'Done' : 'Close';
    try { renderSecurityCenter(); } catch (e) {} try { renderUnifiedAccountsTable(); } catch (e) {}
  };
  /* problems we can see straight away */
  if (String(pw || '').length < 6) return finish(false, 'The password is shorter than 6 characters — secure sign-in refuses it. Edit @' + twEsc(u) + ' and set a longer one.');
  if (!(FB_AUTH && FB_AUTH.currentUser)) return finish(false, 'This computer is not using secure sign-in, so it cannot create logins for others. Use <b>🔐 Secure my login now</b> (Master Governance › Security) first, then save @' + twEsc(u) + ' again.');
  try { TWAuth.scheduleReconcile(0); } catch (e) {}
  var tick = 0;
  iv = setInterval(function () {
    if (done) return;
    tick++;
    var left = Math.max(0, LIMIT - tick), arc = document.getElementById('tw-lcd-arc'), n = document.getElementById('tw-lcd-n');
    if (n) n.textContent = left; if (arc) arc.style.strokeDashoffset = String(326.7 * (1 - left / LIMIT));
    if (tick % 8 === 0) { try { TWAuth.scheduleReconcile(0); } catch (e) {} }
    FB_DB.ref('tugwatch_logins/' + key).once('value').then(function (s) {
      var l = s.val(); if (done) return;
      if (l && l.uid && (+l.updatedAt || 0) >= start - 3000) finish(true, '✅ Ready. <b>@' + twEsc(u) + '</b> can sign in now with the password you set. At the first sign-in they will be asked to choose their own.');
    }).catch(function () {});
    if (!left && !done) {
      var acc = [].concat(DB.accounts || [], DB.dynamicAdmins || [], DB.users || []).filter(function (a) { return a && TWAuth.norm(a.username) === u; })[0];
      finish(false, acc && acc.securityNote ? twEsc(acc.securityNote) : 'Not ready yet. Check the internet, keep TugWatch open on this computer for a minute and look at the Team Directory — or save @' + twEsc(u) + ' again. (Before Stage 2 they can still sign in now with this password.)');
    }
  }, 1000);
}
window.twLoginCountdown = twLoginCountdown;
(function () {
  if (typeof saveUnifiedAccountModal !== 'function') return;
  var o = saveUnifiedAccountModal;
  saveUnifiedAccountModal = window.saveUnifiedAccountModal = async function () {
    var un = String((document.getElementById('acc-user') || {}).value || '').trim(), pw = String((document.getElementById('acc-pass') || {}).value || '').trim();
    var res = await o.apply(this, arguments);
    try {
      var saved = un && [].concat(DB.accounts || []).some(function (a) { return a && TWAuth.norm(a.username) === TWAuth.norm(un); });
      var closed = !(document.getElementById('m-unified-account-modal') || { classList: { contains: function () { return false; } } }).classList.contains('on');
      if (saved && closed && pw && TWAuth.isPlain(pw)) twLoginCountdown(un, pw);
    } catch (e) { console.warn('login countdown', e); }
    return res;
  };
})();
