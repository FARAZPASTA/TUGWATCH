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
    + 'html.tw-ff .ticker-pulse{box-shadow:none!important}';
  document.head.appendChild(st);

  /* floating buttons hide while a form is open */
  var SEL = '#twmf,#tw-trip,#tw-crx,#tw-matv,#tw-reqv,#tw-dupf,#tw-dupc,#tw-matl,#tw-mati,.overlay.on';
  function mark() { var on = !!document.querySelector(SEL), b = document.body; if (b && b.classList.contains('tw-ovl') !== on) b.classList.toggle('tw-ovl', on); }
  try { TWUI.ensure('ovl-mark', mark); } catch (e) {}
  document.addEventListener('click', function () { setTimeout(mark, 0); setTimeout(mark, 350); }, true);
  var q = 0; function soon() { if (!q) q = requestAnimationFrame(function () { q = 0; mark(); }); }
  function obs() { if (!document.body) return setTimeout(obs, 200); try { new MutationObserver(soon).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] }); } catch (e) {} mark(); }
  obs(); setInterval(mark, 3000);
})();
