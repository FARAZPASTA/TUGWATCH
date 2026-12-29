/* ═══════════════════════════════════════════════════════════════════════
   🦊 Firefox speed (9.99.47)
   TugWatch lagged only in Firefox. Firefox handles some effects far worse
   than Chrome, so on Firefox:
   • the four faint background pictures (ship, compass, waves, texture —
     3–4 % strength) stop blurring and drifting; they stay where they are
   • the floating buttons hide while a form is open using a simple class
     on the page (body.tw-ovl) instead of a rule that made Firefox re-check
     the whole page after every change (also used in other browsers now)
   • nothing else changes — all other animations stay
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var ff = /Firefox\//.test(navigator.userAgent);
  if (ff) document.documentElement.classList.add('tw-ff');
  var st = document.createElement('style');
  st.textContent = 'html.tw-ff .px-layer,html.tw-ff #px-ship,html.tw-ff #px-compass,html.tw-ff #px-waves,html.tw-ff #px-texture{animation:none!important;filter:none!important;transition:none!important;transform:none!important;will-change:auto!important}'
    + 'html.tw-ff #content-parallax-bg{clip-path:none!important}'
    + 'html.tw-ff .ticker-pulse{box-shadow:none!important;animation:none!important;opacity:1!important}'
    /* 9.99.49: nonstop animations made Firefox redraw ~50 times a second (seen in the recording) — on Firefox they
       pulse 3 times and rest, or stay still; loading spinners and the loading placeholder are unchanged */
    + 'html.tw-ff .tw-oh-chip.off,html.tw-ff .tw-pulse1,html.tw-ff #sidebar .nav-item.tw-pulse-nav .nav-badge,html.tw-ff #sidebar .nav-item.tw-pulse-nav .nb{animation-iteration-count:3!important}'
    + 'html.tw-ff .tw-emp-i,html.tw-ff #tw-sync-lab.tw-sync-ok,html.tw-ff .tw-mic.on{animation:none!important}';
  document.head.appendChild(st);

  /* floating buttons hide while a form is open */
  var SEL = '#twmf,#tw-trip,#tw-crx,#tw-matv,#tw-reqv,#tw-dupf,#tw-dupc,#tw-matl,#tw-mati,.overlay.on';
  function mark() { var on = !!document.querySelector(SEL), b = document.body; if (b && b.classList.contains('tw-ovl') !== on) b.classList.toggle('tw-ovl', on); }
  try { TWUI.ensure('ovl-mark', mark); } catch (e) {}
  document.addEventListener('click', function () { setTimeout(mark, 0); setTimeout(mark, 350); }, true);
  var q = 0; function soon() { if (!q) q = requestAnimationFrame(function () { q = 0; mark(); }); }
  /* 9.99.68: only look again when the change is a form window opening or closing — before, every class change anywhere
     (clocks, tickers, hover effects) re-checked the whole page, about 60 times a second (≈6 % of the processor at rest) */
  var IDS = /^(twmf|tw-trip|tw-crx|tw-matv|tw-reqv|tw-dupf|tw-dupc|tw-matl|tw-mati)$/;
  function hit(n) { return n && n.nodeType === 1 && ((n.classList && n.classList.contains('overlay')) || IDS.test(n.id || '')); }
  function relevant(list) {
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (m.type === 'attributes') { if (hit(m.target)) return true; continue; }
      var a = m.addedNodes, r = m.removedNodes, j;
      for (j = 0; j < a.length; j++) if (hit(a[j])) return true;
      for (j = 0; j < r.length; j++) if (hit(r[j])) return true;
    }
    return false;
  }
  function obs() { if (!document.body) return setTimeout(obs, 200); try { new MutationObserver(function (l) { if (relevant(l)) soon(); }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] }); } catch (e) {} mark(); }
  obs(); setInterval(mark, 3000);
})();
