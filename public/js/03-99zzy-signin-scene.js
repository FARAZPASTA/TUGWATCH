/* ═══════════════════════════════════════════════════════════════════════
   🌊 Sign-in scene — loader (9.99.59)
   Shows the underwater tug-thruster scene behind the sign-in card on
   DESKTOPS only (wide screen + mouse). Phones and tablets keep the plain,
   fast sign-in and never download the scene (js/x-signin-scene.js).
   Master controls → "🌊 Sign-in scene: On / Off" turns it off for every
   computer (it takes effect on each computer after its next sign-in; until
   then that computer remembers its last setting).
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var KEY = 'tw_signin_scene';
  function on() { try { return localStorage.getItem(KEY) !== 'off'; } catch (e) { return true; } }
  function desktop() { try { return matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)').matches; } catch (e) { return false; } }
  function loginShown() { var l = document.getElementById('login-screen'); if (!l) return false; var cs = getComputedStyle(l); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05; }
  var loaded = false;
  function load() {
    if (loaded || window.__twScene || !on() || !desktop() || !loginShown()) return; loaded = true;
    var s = document.createElement('script'); s.src = 'js/x-signin-scene.js?v=' + (window.TW_APP_VERSION || '1'); s.async = true;
    s.onerror = function () { loaded = false; };
    document.head.appendChild(s);
  }
  /* the sign-in screen can appear at start or after signing out */
  var t = setInterval(function () { if (!window.CU || loginShown()) load(); if (window.CU && !loginShown()) loaded = false; }, 700);
  if (document.readyState !== 'loading') setTimeout(load, 50); else document.addEventListener('DOMContentLoaded', function () { setTimeout(load, 50); });

  /* the Master's setting follows every computer after it signs in */
  setInterval(function () {
    try { if (!window.CU || !window.DB || !DB.masterConfig) return; var v = DB.masterConfig.signinScene === false ? 'off' : 'on'; if (localStorage.getItem(KEY) !== v) localStorage.setItem(KEY, v); } catch (e) {}
  }, 5000);
  window.twSigninScene = function (want) {
    DB.masterConfig = DB.masterConfig || {}; DB.masterConfig.signinScene = !!want;
    try { localStorage.setItem(KEY, want ? 'on' : 'off'); saveDB(); audit('Sign-in scene turned ' + (want ? 'on' : 'off'), 'var(--accent)'); toast('🌊 Sign-in scene ' + (want ? 'on' : 'off') + ' — every computer follows after its next sign-in', 'var(--ok)'); } catch (e) {}
    var b = document.querySelector('.tw-scene-btn'); if (b) b.textContent = '🌊 Sign-in scene: ' + (want ? 'On' : 'Off');
  };
  try { TWUI.ensure('signin-scene-btn', function () {
    if (!window.CU || CU.role !== 'master') return;
    var l = document.querySelector('#p-master-controls.on .tw-mc-links'); if (!l || l.querySelector('.tw-scene-btn')) return;
    var isOn = !(DB.masterConfig && DB.masterConfig.signinScene === false);
    l.insertAdjacentHTML('beforeend', '<button class="tw-mc-l tw-scene-btn" title="Underwater tug-thruster scene behind the sign-in card on desktops">🌊 Sign-in scene: ' + (isOn ? 'On' : 'Off') + '</button>');
    l.querySelector('.tw-scene-btn').onclick = function () { twSigninScene(!(DB.masterConfig && DB.masterConfig.signinScene !== false)); };
  }); } catch (e) {}

  /* ── option C: compact pill sign-in bar (desktop + scene on) — the same real sign-in boxes, moved and restyled ── */
  function barOn() { return on() && desktop(); }
  function setBar() {
    var h = document.documentElement, want = barOn(); if (h.classList.contains('tw-bar') !== want) h.classList.toggle('tw-bar', want);
    if (!want) return;
    var ls = document.getElementById('login-screen'); if (!ls) return;
    if (!document.getElementById('tw-bar-brand')) {
      var b = document.createElement('div'); b.id = 'tw-bar-brand';
      b.innerHTML = '<img src="icons/favicon.svg" alt="" width="32" height="32"><span>TugWatch</span><small>' + String(window.TW_APP_VERSION ? 'v' + TW_APP_VERSION : '') + '</small>';
      ls.appendChild(b);
    }
    var f = ls.querySelector('form'); if (f && !f.querySelector('.tw-bar-logo')) { var i = document.createElement('img'); i.className = 'tw-bar-logo'; i.src = 'icons/favicon.svg'; i.alt = ''; f.insertBefore(i, f.firstChild); }
    var u = document.getElementById('l-user'), pw = document.getElementById('l-pass');
    if (u && !u.__twPh) { u.__twPh = 1; u.setAttribute('data-ph', u.placeholder); }
    if (pw && !pw.__twPh) { pw.__twPh = 1; pw.setAttribute('data-ph', pw.placeholder); }
    /* shake the bar once when the "wrong password" line appears */
    var e = document.getElementById('l-err');
    if (e && !e.__twShake) { e.__twShake = 1; new MutationObserver(function () { if (e.style.display !== 'none' && f && document.documentElement.classList.contains('tw-bar')) { f.classList.remove('tw-shake'); void f.offsetWidth; f.classList.add('tw-shake'); } }).observe(e, { attributes: true, attributeFilter: ['style'] }); }
  }
  setInterval(setBar, 700); if (document.readyState !== 'loading') setBar(); else document.addEventListener('DOMContentLoaded', setBar);
  try { matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)').addEventListener('change', setBar); } catch (e) {}

  var st = document.createElement('style');
  st.textContent = '#login-screen.tw-scene-on{background:#02060d!important}#login-screen.tw-scene-on > [aria-hidden]:not(#tw-scene){display:none!important}'
    + '#login-screen.tw-scene-on > :not(#tw-scene){position:relative;z-index:1}'
    + 'html:not([data-theme=dark]) #login-screen.tw-scene-on{background:#0b3d4c!important}'
    + '@media (min-width:1200px){#login-screen.tw-scene-on{justify-content:flex-end!important;padding-right:6vw!important}}'
    + '#tw-keep-row{color:#334155}'
    /* ── pill bar ── */
    + '#tw-bar-brand{display:none}'
    + '@media (min-width:1024px) and (hover:hover) and (pointer:fine){'
    + 'html.tw-bar #login-screen{justify-content:center!important;align-items:flex-end!important;padding:0 0 26px!important}'
    + 'html.tw-bar #login-screen .login-card-wrap{max-width:none!important;width:auto!important}'
    + 'html.tw-bar #login-screen .login-card{background:transparent!important;box-shadow:none!important;border:0!important;padding:0!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;animation:none!important;position:static!important}'
    + 'html.tw-bar #login-screen .login-card > div:not(.theme-toggle-btn){display:none!important}'
    + 'html.tw-bar #login-screen form{position:relative;display:flex!important;align-items:center;gap:8px;width:800px;max-width:calc(100vw - 48px);box-sizing:border-box;padding:7px 7px 7px 9px;border-radius:999px;background:rgba(246,251,255,.94);border:1px solid rgba(12,46,72,.16);box-shadow:0 24px 50px -20px rgba(0,0,0,.55)}'
    + 'html.tw-bar[data-theme=dark] #login-screen form{background:rgba(4,14,26,.88);border-color:rgba(186,230,253,.2)}'
    + 'html.tw-bar #login-screen .tw-bar-logo{width:40px;height:40px;border-radius:999px;flex:none}'
    + 'html.tw-bar #login-screen form > div:not(#l-err){flex:1;min-width:0;margin:0!important;position:relative}'
    + 'html.tw-bar #login-screen .login-card-lbl{position:absolute;top:6px;left:20px;z-index:2;font-size:10px!important;font-weight:800!important;letter-spacing:.4px;text-transform:uppercase;color:#0284c7!important;margin:0!important;pointer-events:none}'
    + 'html.tw-bar[data-theme=dark] #login-screen .login-card-lbl{color:#38bdf8!important}'
    + 'html.tw-bar #login-screen .login-input{height:48px!important;border-radius:999px!important;padding:17px 18px 3px 19px!important;font-size:14px!important;margin:0!important;background:#fff!important;border:1px solid rgba(12,46,72,.18)!important;color:#0b2239!important;box-shadow:none!important}'
    + 'html.tw-bar #login-screen #l-pass{padding-right:44px!important}'
    + 'html.tw-bar[data-theme=dark] #login-screen .login-input{background:rgba(2,8,16,.7)!important;border-color:rgba(186,230,253,.24)!important;color:#f0f9ff!important}'
    + 'html.tw-bar #login-screen .login-input::placeholder{color:transparent!important}'
    + 'html.tw-bar #login-screen #login-btn{flex:none;width:124px!important;height:48px!important;margin:0!important;border-radius:999px!important;padding:0!important}'
    + 'html.tw-bar #login-screen #l-err{position:absolute;left:50%;bottom:calc(100% + 12px);transform:translateX(-50%);white-space:nowrap;margin:0!important;border-radius:999px!important;border-left:0!important;padding:8px 16px!important;box-shadow:0 10px 24px -10px rgba(0,0,0,.5)}'
    + 'html.tw-bar #login-screen #tw-keep-row{position:absolute;left:50%;top:calc(100% + 10px);transform:translateX(-50%);white-space:nowrap;margin:0!important;padding:4px 12px!important;border-radius:999px;background:rgba(246,251,255,.92);font-size:12px!important;color:#334155!important;flex:none}'
    + 'html.tw-bar[data-theme=dark] #login-screen #tw-keep-row{background:rgba(4,14,26,.85);color:#cbd5e1!important}'
    + 'html.tw-bar #login-screen #tw-keep-row span{display:none!important}'
    + 'html.tw-bar #login-screen form{margin-bottom:34px!important}'
    + 'html.tw-bar #login-screen .theme-toggle-btn{position:fixed!important;top:18px!important;right:18px!important;border-radius:999px!important;padding:9px 12px!important}'
    + 'html.tw-bar #login-screen #tw-bar-brand{display:flex!important;position:fixed!important;top:18px!important;left:22px!important;z-index:2!important;align-items:center;gap:10px;color:#fff;font:800 18px/1 Inter,system-ui,sans-serif;text-shadow:0 1px 8px rgba(0,0,0,.5)}'
    + 'html.tw-bar #login-screen #tw-bar-brand img{border-radius:9px}html.tw-bar #login-screen #tw-bar-brand small{font:700 11px/1 Inter,system-ui,sans-serif;opacity:.75}'
    + '@keyframes twBarShake{0%,100%{transform:none}18%{transform:translateX(-8px)}36%{transform:translateX(8px)}54%{transform:translateX(-5px)}72%{transform:translateX(5px)}88%{transform:translateX(-2px)}}'
    + 'html.tw-bar #login-screen form.tw-shake{animation:twBarShake .42s cubic-bezier(.36,.07,.19,.97) 1}'
    + '}';
  document.head.appendChild(st);
})();
