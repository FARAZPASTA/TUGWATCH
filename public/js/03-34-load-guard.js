/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.29.1 — no more scary "No vessels added yet" right after sign-in
   The page you land on was drawn before your data had arrived from the cloud, and it was not
   drawn again afterwards (only the Dashboard was). Now:
   • until the cloud data has arrived, empty lists say "Loading your data…" (with a thin bar on top)
   • as soon as it arrives, the page you are on is drawn again with the real data
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  var st = document.createElement('style');
  st.textContent = 'body.tw-loading .page.on .empty{font-size:0!important;color:transparent!important}'
    + 'body.tw-loading .page.on .empty:after{content:"⏳ Loading your data…";font-size:14px;color:var(--t3);font-weight:600}'
    + '#tw-loadbar{position:fixed;top:0;left:0;right:0;height:3px;z-index:200000;overflow:hidden;pointer-events:none;display:none}'
    + 'body.tw-loading #tw-loadbar{display:block}'
    + '#tw-loadbar:before{content:"";position:absolute;top:0;bottom:0;width:35%;background:#1877f2;animation:twLoadbar 1.1s ease-in-out infinite}'
    + '@keyframes twLoadbar{0%{left:-35%}100%{left:100%}}';
  document.head.appendChild(st);
  var hydrated = function () { try { return typeof _cloudHydrated !== 'undefined' && !!_cloudHydrated; } catch (e) { return false; } };
  var start = function () {
    if (!document.getElementById('tw-loadbar')) { var b = document.createElement('div'); b.id = 'tw-loadbar'; document.body.appendChild(b); }
    if (!hydrated()) document.body.classList.add('tw-loading');
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);

  var redrawn = false;
  var redraw = function () {
    document.body.classList.remove('tw-loading');
    if (redrawn) return; redrawn = true;
    try {
      var p = document.querySelector('.page.on'), id = p && p.id ? p.id.replace(/^p-/, '') : '';
      var sy = window.scrollY;
      if (id && id !== 'dashboard' && typeof showPage === 'function') { showPage(id); window.scrollTo(0, sy); }
      if (typeof updateBadges === 'function') updateBadges();
    } catch (e) { console.warn('redraw after load', e); }
  };
  if (typeof loadFromFirebase === 'function') {
    var o = loadFromFirebase;
    loadFromFirebase = window.loadFromFirebase = function (cb) {
      return o.call(this, function (ok) {
        try { if (ok && hydrated()) redraw(); } catch (e) {}
        if (cb) return cb.apply(this, arguments);
      });
    };
  }
  /* safety: no signal / very slow line — stop saying "Loading" after 25 s and show what this device has */
  var t0 = Date.now(), iv = setInterval(function () {
    if (hydrated()) { clearInterval(iv); redraw(); return; }
    if (Date.now() - t0 > 25000) {
      clearInterval(iv); document.body.classList.remove('tw-loading');
      if (window.CU && typeof toast === 'function') toast('Could not reach the cloud yet — showing the data saved on this device. It will update by itself when the connection is back.', 'var(--warn)');
    }
  }, 300);
})();
