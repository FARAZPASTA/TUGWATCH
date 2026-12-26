/* ═══════════════════════════════════════════════════════════════════════
   📱 Phone side menu that scrolls (9.99.45)
   The phone menu had 12 tool tiles on top, the menu list squeezed into a
   thin strip in the middle, and the bottom bar covering the end — so it
   looked like it would not scroll. Now:
   • the whole menu scrolls as one, top to bottom;
   • the tool tiles fold into one “🧰 Tools” row (tap to open; remembered);
   • the end of the menu stays above the bottom bar.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var KEY = 'tw_mob_tools_open';
  var st = document.createElement('style');
  st.textContent = '@media (max-width:768px){'
    + '#sidebar.mob-open{overflow-y:auto!important;overflow-x:hidden!important;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-y;padding-bottom:calc(84px + env(safe-area-inset-bottom))!important}'
    + '#sidebar.mob-open>*{flex-shrink:0!important}'
    + '#sidebar.mob-open>.tw-mm-list{flex:none!important;height:auto!important;max-height:none!important;overflow:visible!important}'
    + '#tw-mob-tools-t{display:flex;align-items:center;gap:8px;width:calc(100% - 28px);margin:8px 14px 4px;padding:10px 12px;border:1px solid var(--b2);border-radius:12px;background:var(--bg1,#fff);color:var(--t1);font-size:14px;font-weight:700;cursor:pointer}'
    + '#tw-mob-tools-t .c{margin-left:auto;font-size:12px;color:var(--t3);font-weight:600}'
    + '#tw-mob-extra.tw-fold{display:none!important}'
    + '}';
  document.head.appendChild(st);

  function isOpen() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function tidy() {
    var sb = document.getElementById('sidebar'); if (!sb) return;
    /* the menu list: the child that scrolled on its own */
    [].forEach.call(sb.children, function (c) {
      if (c.id === 'tw-mob-extra' || c.id === 'tw-mob-tools-t' || c.classList.contains('tw-mm-list')) return;
      var k = getComputedStyle(c); if (/auto|scroll/.test(k.overflowY)) c.classList.add('tw-mm-list');
    });
    var ex = document.getElementById('tw-mob-extra'); if (!ex) return;
    var t = document.getElementById('tw-mob-tools-t');
    if (!t) {
      t = document.createElement('button'); t.type = 'button'; t.id = 'tw-mob-tools-t';
      t.onclick = function () { var o = !isOpen(); try { localStorage.setItem(KEY, o ? '1' : '0'); } catch (e) {} paint(); };
    }
    if (t.nextElementSibling !== ex) ex.parentNode.insertBefore(t, ex);
    paint();
  }
  function paint() {
    var ex = document.getElementById('tw-mob-extra'), t = document.getElementById('tw-mob-tools-t'); if (!ex || !t) return;
    var n = ex.querySelectorAll('button').length, o = isOpen();
    var h = '🧰 Tools <span class="c">' + n + ' · ' + (o ? 'hide ▴' : 'show ▾') + '</span>';
    if (t.innerHTML !== h) t.innerHTML = h;
    ex.classList.toggle('tw-fold', !o);
  }
  try { TWUI.ensure('phone-menu-scroll', function () { if (window.matchMedia('(max-width:768px)').matches) tidy(); }); } catch (e) {}
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.mob-nav-item[data-p="menu"]')) setTimeout(tidy, 30); }, true);
})();
