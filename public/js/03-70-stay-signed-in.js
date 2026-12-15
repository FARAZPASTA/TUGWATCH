/* ═══════════════════════════════════════════════════════════════════════
   9.63 — Stay signed in
   Until now a sign-in was kept only for the open tab: closing the browser,
   or swiping the app away on a phone, meant typing the password again
   every time. Now:
   • "Keep me signed in on this device" (ticked by default) on the sign-in
     page keeps you signed in for 30 days on that phone / computer.
     Untick it on a shared computer.
   • The secure cloud sign-in is checked when the app opens; if it has ended
     (password changed, access removed, signed out elsewhere) you are asked
     to sign in again.
   • Sign Out ends it on that device at once.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var DAYS = 30, KEY = 'tw_keep_signed_in';
  function $i(id) { return document.getElementById(id); }
  function keep() { try { var k = JSON.parse(localStorage.getItem(KEY) || 'null'); return k && k.until > Date.now() ? k : null; } catch (e) { return null; } }
  function pref() { try { return localStorage.getItem('tw_keep_pref') !== '0'; } catch (e) { return true; } }

  /* the tick box on the sign-in page */
  function addBox() {
    var btn = $i('login-btn'); if (!btn || $i('tw-keep')) return;
    var d = document.createElement('label'); d.id = 'tw-keep-row';
    d.style.cssText = 'display:flex;align-items:center;gap:8px;font-size:12.5px;margin:0 0 12px;cursor:pointer;user-select:none';
    d.innerHTML = '<input type="checkbox" id="tw-keep" ' + (pref() ? 'checked' : '') + ' style="width:16px;height:16px"> Keep me signed in on this device <span style="color:#94a3b8;font-size:11px">(' + DAYS + ' days · untick on a shared computer)</span>';
    btn.parentNode.insertBefore(d, btn);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addBox); else addBox();
  setTimeout(addBox, 1500);

  /* after a successful sign-in, remember it if asked */
  if (typeof completeLoginSuccess === 'function') {
    var oC = completeLoginSuccess;
    completeLoginSuccess = window.completeLoginSuccess = function (found) {
      var r = oC.apply(this, arguments);
      try {
        var box = $i('tw-keep'), on = box ? box.checked : pref();
        localStorage.setItem('tw_keep_pref', on ? '1' : '0');
        if (on && window.CU) {
          localStorage.setItem(KEY, JSON.stringify({ u: CU.username, until: Date.now() + DAYS * 86400000 }));
          localStorage.setItem('tw_session_user', sessionStorage.getItem('tw_session_user') || JSON.stringify(CU));
        } else { localStorage.removeItem(KEY); localStorage.removeItem('tw_session_user'); }
      } catch (e) {}
      return r;
    };
  }
  /* an old saved session without "keep" is not used any more; an expired one is removed */
  try { if (!keep() && !sessionStorage.getItem('tw_session_user')) localStorage.removeItem('tw_session_user'); } catch (e) {}

  /* keep the saved copy in step (role changes etc.) */
  setInterval(function () {
    var k = keep(); if (!k || !window.CU) return;
    try { var s = sessionStorage.getItem('tw_session_user'); if (s) localStorage.setItem('tw_session_user', s); else sessionStorage.setItem('tw_session_user', localStorage.getItem('tw_session_user') || JSON.stringify(CU)); } catch (e) {}
  }, 5000);

  /* check the secure sign-in is still valid when the app opens from a kept session */
  var checked = false;
  setInterval(function () {
    if (checked || !window.CU || typeof FB_AUTH === 'undefined' || !FB_AUTH || !window.__twAuthChecked) return;
    checked = true;
    var u = FB_AUTH.currentUser;
    if (u) return;
    if (navigator.onLine === false) return;              /* offline: keep working, sync later */
    if (typeof TWAuth !== 'undefined' && TWAuth.ready && !TWAuth.ready()) return;
    if (!keep() && !sessionStorage.getItem('tw_session_user')) return;
    /* the cloud sign-in has ended — ask for the password once */
    try { localStorage.removeItem(KEY); localStorage.removeItem('tw_session_user'); sessionStorage.removeItem('tw_session_user'); } catch (e) {}
    try { toast('🔐 Your sign-in has ended on this device — please sign in again', 'var(--warn)'); } catch (e) {}
    setTimeout(function () { location.reload(); }, 1600);
  }, 1500);

  /* a restored session must not be covered by the sign-in screen (an older start-up step showed it again) */
  function unhideApp() {
    if (!window.CU) return;
    var ls = $i('login-screen'), app = $i('app');
    if (app && app.style.display !== 'none' && ls && getComputedStyle(ls).display !== 'none') ls.style.display = 'none';
  }
  window.addEventListener('load', unhideApp);
  var tries = 0, ut = setInterval(function () { unhideApp(); if (++tries > 20) clearInterval(ut); }, 300);

  /* sign-out ends it */
  ['doLogout', 'twLogout', 'logout'].forEach(function (fn) {
    if (typeof window[fn] !== 'function') return; var o = window[fn];
    window[fn] = function () { try { localStorage.removeItem(KEY); localStorage.removeItem('tw_session_user'); } catch (e) {} return o.apply(this, arguments); };
    try { eval(fn + ' = window.' + fn); } catch (e) {}
  });
})();
