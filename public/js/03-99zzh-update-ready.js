/* ═══════════════════════════════════════════════════════════════════════
   🔄 New version downloaded before you're asked to reload (9.99.46)
   Before: "New version available — Reload now" appeared at once, and the
   reload then downloaded the whole new app (slow on mobile data).
   Now: when a new version is found, the background helper (sw.js) quietly
   downloads it first — the app files are part of what it saves — and only
   then the bar says "ready". Reloading then opens from the saved copy.
   Also checks every 15 minutes while TugWatch is open, not only when you
   come back to it.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var ready = null, busy = false;
  function newer() {
    return fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (v) {
      if (!v || !v.version || typeof twVerNum !== 'function') return null;
      return twVerNum(v.version) > twVerNum(window.TW_APP_VERSION) ? v.version : null;
    }).catch(function () { return null; });
  }
  function prepare() {
    return new Promise(function (res) {
      if (!('serviceWorker' in navigator)) return res();
      var done = false, fin = function () { if (!done) { done = true; res(); } };
      setTimeout(fin, 120000);   /* never wait more than 2 minutes */
      navigator.serviceWorker.getRegistration().then(function (reg) {
        if (!reg) return fin();
        var watch = function (w) { if (!w) return; if (w.state === 'activated') return fin(); w.addEventListener('statechange', function () { if (w.state === 'activated' || w.state === 'redundant') fin(); }); };
        reg.addEventListener('updatefound', function () { watch(reg.installing); });
        reg.update().then(function () { if (reg.installing) watch(reg.installing); else if (reg.waiting) watch(reg.waiting); else setTimeout(fin, 3000); }).catch(fin);
      }).catch(fin);
    });
  }
  var t = setInterval(function () {
    var o = window.twCheckForUpdate; if (typeof o !== 'function') return; clearInterval(t); if (o.__twReady) return;
    var w = function () {
      if (busy) return;
      newer().then(function (ver) {
        if (!ver) return;
        if (ready === ver) return o();
        busy = true;
        prepare().then(function () { ready = ver; busy = false; o(); var b = document.getElementById('tw-update-bar'); if (b) { var s = b.querySelector('span'); if (s && !/required/i.test(s.textContent)) s.textContent = '🚀 TugWatch ' + ver + ' is downloaded and ready'; } });
      });
    };
    w.__twReady = 1; window.twCheckForUpdate = w; try { twCheckForUpdate = w; } catch (e) {}
  }, 500);
  setInterval(function () { if (!document.hidden && typeof window.twCheckForUpdate === 'function') window.twCheckForUpdate(); }, 900000);
})();
