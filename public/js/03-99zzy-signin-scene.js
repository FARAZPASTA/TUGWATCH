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

  var st = document.createElement('style');
  st.textContent = '#login-screen.tw-scene-on{background:#02060d!important}#login-screen.tw-scene-on > [aria-hidden]:not(#tw-scene){display:none!important}'
    + '#login-screen.tw-scene-on > :not(#tw-scene){position:relative;z-index:1}'
    + 'html:not([data-theme=dark]) #login-screen.tw-scene-on{background:#0b3d4c!important}'
    + '@media (min-width:1200px){#login-screen.tw-scene-on{justify-content:flex-end!important;padding-right:6vw!important}}'
    + '#tw-keep-row{color:#334155}';
  document.head.appendChild(st);
})();
