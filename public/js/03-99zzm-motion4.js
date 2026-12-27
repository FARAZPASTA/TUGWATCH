/* ═══════════════════════════════════════════════════════════════════════
   ✨ Calmer, clearer motion (9.99.50)
   1  ✓ on the Save button itself — a small green tick where you pressed,
      instead of the big tick in the middle of the screen
   2  (existing) a just-added / edited row glows softly
   3  (motion2) numbers only count when they really changed (68 → 67)
   4  Full dashboard opens smoothly
   5  a required field left empty nudges once when you press Save
   6  (existing) the loading placeholder only shows if a page takes > 0.35 s
   Sign-in: no big ✓ for "Welcome back"; the ticker light starts only once
   the Dashboard is on screen and fades instead of growing (Safari drew a
   tall green streak from it for a moment).
   Everything here is short, one-off and off with "reduce motion".
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* ── 1 · tick on the button ── */
  var lastBtn = null;
  document.addEventListener('pointerdown', function (e) {
    var b = e.target.closest && e.target.closest('.modal .btn-primary, .modal-footer .btn, .btn-primary, .btn-success');
    if (!b || b.closest('#login-screen')) return;
    var r = b.getBoundingClientRect(); if (!r.width) return;
    lastBtn = { r: r, t: Date.now(), el: b };
  }, true);
  window.twBtnTick = function () {
    if (reduce || !lastBtn || Date.now() - lastBtn.t > 4000) return false;
    var r = lastBtn.r, d = document.createElement('div'); lastBtn = null;
    d.className = 'tw-btick'; d.textContent = '✓';
    d.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 1000);
    return true;
  };

  /* ── 4 · Full dashboard opens smoothly ── */
  document.addEventListener('click', function (e) {
    if (!(e.target.closest && e.target.closest('#tw-dash-tg'))) return;
    setTimeout(function () { if (!document.body.classList.contains('tw-dash-full')) return; document.body.classList.add('tw-dash-anim'); setTimeout(function () { document.body.classList.remove('tw-dash-anim'); }, 450); }, 0);
  }, true);

  /* ── 5 · empty required field nudges once ── */
  function isReq(fg) { var l = fg.querySelector('.fl, label'); return !!(fg.querySelector('[required]') || (l && (/\*\s*$/.test(l.textContent.trim()) || l.querySelector('.req')))); }
  function emptyF(fg) { var i = fg.querySelector('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]), select, textarea'); return i && !String(i.value || '').trim() ? i : null; }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.modal-footer .btn-primary, .modal .btn-primary'); if (!b || reduce) return;
    var m = b.closest('.modal'); if (!m) return;
    setTimeout(function () {
      if (!m.isConnected || !m.offsetParent) return;   /* it saved and closed */
      var bad = [].slice.call(m.querySelectorAll('.fg')).filter(function (fg) { return fg.offsetParent && isReq(fg) && emptyF(fg); });
      if (!bad.length) return;
      bad.slice(0, 6).forEach(function (fg) { fg.classList.remove('tw-nudge'); void fg.offsetWidth; fg.classList.add('tw-nudge'); setTimeout(function () { fg.classList.remove('tw-nudge'); }, 500); });
      try { var f = emptyF(bad[0]); if (f && document.activeElement !== f) f.focus({ preventScroll: false }); } catch (er) {}
    }, 250);
  }, false);

  /* ── alert handled: the row slides away (9.99.52) ── */
  document.addEventListener('click', function (e) {
    if (reduce) return;
    var row = e.target.closest && e.target.closest('.tal-row[data-k]'); if (!row || !e.target.closest('button, .btn, a')) return;
    var k = row.getAttribute('data-k'), r = row.getBoundingClientRect(), html = row.outerHTML;
    setTimeout(function () {
      var still = [].some.call(document.querySelectorAll('.tal-row[data-k]'), function (x) { return x.getAttribute('data-k') === k && x.offsetParent; });
      if (still) return;
      var g = document.createElement('div'); g.className = 'tw-alg'; g.innerHTML = html;
      g.style.cssText = 'position:fixed;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;z-index:60;pointer-events:none;overflow:hidden';
      document.body.appendChild(g); requestAnimationFrame(function () { g.classList.add('go'); }); setTimeout(function () { g.remove(); }, 450);
    }, 380);
  }, true);

  /* ── sign-in: ticker light waits for the Dashboard ── */
  document.documentElement.classList.add('tw-boot');
  function ready() { if (window.CU && document.querySelector('.page.on')) setTimeout(function () { document.documentElement.classList.remove('tw-boot'); }, 1200); else setTimeout(ready, 300); }
  ready();

  var st = document.createElement('style');
  st.textContent = '.tw-btick{position:fixed;z-index:100000;pointer-events:none;display:flex;align-items:center;justify-content:center;border-radius:10px;background:#16a34a;color:#fff;font-weight:800;font-size:18px;animation:twBtick .95s ease-out forwards}'
    + '@keyframes twBtick{0%{opacity:0;transform:scale(.92)}15%{opacity:1;transform:scale(1)}75%{opacity:1}100%{opacity:0}}'
    + 'body.tw-dash-anim #p-dashboard>*:not(#tw-home):not(#tw-dash-tg){animation:twSecIn .3s ease-out backwards}'
    + '@keyframes twSecIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}'
    + '.tw-nudge{animation:twNudge .42s ease-in-out}.tw-nudge .fi,.tw-nudge input,.tw-nudge select,.tw-nudge textarea{border-color:#dc2626!important;box-shadow:0 0 0 3px rgba(220,38,38,.15)!important}'
    + '@keyframes twNudge{0%,100%{transform:none}20%{transform:translateX(-5px)}40%{transform:translateX(5px)}60%{transform:translateX(-3px)}80%{transform:translateX(2px)}}'
    /* ticker light: fades instead of growing, and only once the app is on screen */
    + '.ticker-pulse{animation-name:twTkFade!important;transform:none!important}@keyframes twTkFade{0%,100%{opacity:.45}50%{opacity:1}}'
    + 'html.tw-boot .ticker-pulse{animation:none!important}'
    + '.tw-alg{transition:transform .35s cubic-bezier(.4,0,.9,.5),opacity .35s;background:var(--s1,#fff);border-radius:12px;box-shadow:0 6px 18px rgba(15,23,42,.12)}.tw-alg.go{transform:translateX(110%);opacity:0}'
    + '@media (prefers-reduced-motion: reduce){.tw-btick,.tw-nudge,body.tw-dash-anim #p-dashboard>*{animation:none!important}}';
  document.head.appendChild(st);
})();
