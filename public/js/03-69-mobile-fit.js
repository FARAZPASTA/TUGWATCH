/* ═══════════════════════════════════════════════════════════════════════
   9.62 — Android / phone fit
   • Wide tables turn into neat cards on a phone: every row becomes a card,
     every value has its column name beside it — nothing runs off the screen,
     no sideways scrolling, no zooming. Forms with item lines (Material
     Provided, pending requests, …) stack the same way.
   • Headers, button rows, tabs and chips wrap onto the next line instead of
     being cut off; vessel cards' buttons wrap under the name.
   • Pop-up forms fill the phone screen; side-by-side fields become one or two
     columns; inputs are 16 px (easy to read and tap).
   • Pinch-zoom is allowed again (it was blocked).
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var MQ = window.matchMedia ? window.matchMedia('(max-width: 768px)') : { matches: window.innerWidth <= 768, addListener: function () {} };
  /* allow zoom */
  try { var vp = document.querySelector('meta[name="viewport"]'); if (vp) vp.setAttribute('content', 'width=device-width,initial-scale=1,maximum-scale=5,viewport-fit=cover'); } catch (e) {}

  var css = '@media (max-width:768px){'
    + 'html,body{overflow-x:hidden;max-width:100vw}'
    + '.page,.page>*{max-width:100%;min-width:0}'
    + '.page-hdr,.page-header,.filter-bar,.modal-footer{flex-wrap:wrap!important;gap:6px!important;row-gap:6px!important}'
    + '.page-hdr>*,.filter-bar>*{max-width:100%}'
    + '.page-hdr-title,.page-title{font-size:18px!important;line-height:1.25}'
    + '.page-hdr .btn{flex:0 1 auto}'
    + '.search-input,.filter-bar .fi{min-width:0!important;flex:1 1 100%!important;width:100%!important}'
    /* any inline fixed widths / min-widths inside pages and pop-ups */
    + '.page [style*="min-width"],.modal [style*="min-width"],#twmf [style*="min-width"]{min-width:0!important}'
    + '.page img,.modal img{max-width:100%;height:auto}'
    + '.page input,.page select,.page textarea,.modal input,.modal select,.modal textarea{font-size:16px!important;max-width:100%}'
    + '.page [style*="display:flex"],.modal [style*="display:flex"]{flex-wrap:wrap}'
    + '.chip,.btn{white-space:normal}'
    /* pop-ups: full screen sheet */
    + '.overlay .modal,#twmf .modal,#tw-trip .modal,#tw-crx .modal,#tw-matv .modal,#tw-reqv .modal,#tw-dupf .modal,#tw-dupc .modal,#tw-matl .modal,#tw-mati .modal,[id^="tw-"] > .modal{max-width:100vw!important;width:100%!important;max-height:100dvh!important;border-radius:14px 14px 0 0!important;padding:14px!important;margin:0!important}'
    + '#twmf,#tw-trip,#tw-crx,#tw-matv,#tw-reqv,#tw-dupf,#tw-dupc,#tw-matl,#tw-mati{align-items:flex-end!important;padding:0!important;z-index:10060!important}'
    + 'body:has(#twmf,#tw-trip,#tw-crx,#tw-matv,#tw-reqv,#tw-dupf,#tw-dupc,#tw-matl,#tw-mati,.overlay.on) #fab-container,body:has(#twmf,#tw-trip,#tw-crx,#tw-matv,#tw-reqv,#tw-dupf,#tw-dupc,#tw-matl,#tw-mati,.overlay.on) [class*="fab"],body:has(#twmf,#tw-trip,#tw-crx,#tw-matv,#tw-reqv,#tw-dupf,#tw-dupc,#tw-matl,#tw-mati,.overlay.on) .tw-chat-btn{display:none!important}'
    + '.modal{padding-bottom:calc(14px + env(safe-area-inset-bottom))!important}'
    /* vessel cards */
    + '.vacc-hdr{flex-wrap:wrap!important;gap:6px}.vacc-hdr-l{min-width:0;flex:1 1 100%}.vacc-hdr-r{flex-wrap:wrap!important;width:100%!important;justify-content:flex-start!important;gap:4px!important}.vacc-hdr-r>*{flex:0 0 auto}'
    + '.vacc-tabs,.tvx-tabs,.tw-tabs{overflow-x:auto;white-space:nowrap;-webkit-overflow-scrolling:touch}'
    /* tables → cards */
    + 'table.tw-mstack,table.tw-mstack>tbody,table.tw-mstack>tbody>tr,table.tw-mstack>tr,table.tw-mstack>thead{display:block;width:100%!important}'
    + 'table.tw-mstack{border:0!important;min-width:0!important}'
    + 'table.tw-mstack tr.tw-mhead,table.tw-mstack>thead{display:none!important}'
    + 'table.tw-mstack tr:not(.tw-mhead){border:1px solid var(--b1,#e5e7eb)!important;border-radius:12px;margin:0 0 10px;padding:6px 10px;background:var(--bg1,#fff);box-shadow:0 1px 2px rgba(0,0,0,.04)}'
    + 'table.tw-mstack td{display:flex!important;gap:10px;align-items:flex-start;justify-content:space-between;width:auto!important;max-width:none!important;min-width:0!important;padding:5px 0!important;border:0!important;border-top:1px dashed rgba(148,163,184,.35)!important;text-align:right!important;white-space:normal!important;word-break:break-word}'
    + 'table.tw-mstack td:first-child{border-top:0!important}'
    + 'table.tw-mstack td[data-label]::before{content:attr(data-label);flex:0 0 38%;text-align:left;color:var(--t3,#64748b);font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.4px;padding-top:2px}'
    + 'table.tw-mstack td>*{max-width:100%}'
    + 'table.tw-mstack td:not([data-label]){justify-content:flex-end}'
    + 'table.tw-mstack td.tw-mempty{display:none!important}'
    + 'table.tw-mstack td input:not([type=checkbox]):not([type=radio]),table.tw-mstack td select,table.tw-mstack td textarea{width:62%!important;min-width:0!important;flex:1 1 auto}'
    + 'table.tw-mstack td[colspan]{display:block!important;text-align:left!important}table.tw-mstack td[colspan]::before{display:none}'
    + '.data-card{overflow:visible!important}'
    + '.tw-mpb>div,.data-card>div{max-width:100%}'
    + '.page [style*="display:flex"]>.fg,.modal [style*="display:flex"]>.fg{flex:1 1 140px!important}'
    + '.page [style*="display:flex"]>input.fi,.page [style*="display:flex"]>select.fi{flex:1 1 160px!important}'
    + '#tw-crx-btn .tw-crx-txt{display:none}#tw-crx-btn{padding-left:8px!important;padding-right:8px!important}'
    /* top bar */
    + '.topbar,.top-bar,header{max-width:100vw}'
    + '#tw-at,#tw-af{max-width:calc(100vw - 16px);left:8px!important}'
    + '}';
  var st = document.createElement('style'); st.id = 'tw-mobile-fit'; st.textContent = css; document.head.appendChild(st);

  /* label every cell with its column name, so a row can show as a card */
  function headers(t) {
    var hr = t.tHead && t.tHead.rows[0];
    if (!hr) for (var i = 0; i < Math.min(2, t.rows.length); i++) if (t.rows[i].querySelector('th')) { hr = t.rows[i]; break; }
    if (!hr) return null;
    var H = []; [].forEach.call(hr.cells, function (c) { var span = +c.colSpan || 1, txt = c.textContent.replace(/\s+/g, ' ').trim(); if (c.querySelector('input[type=checkbox]') && !txt) txt = ''; for (var k = 0; k < span; k++) H.push(txt); });
    return { row: hr, H: H };
  }
  function stack(t) {
    if (t.classList.contains('tw-mkeep') || t.closest('.tw-mkeep, #tw-cview, .mdn-print, [data-print]')) return;
    var h = headers(t); if (!h) { if (t.getBoundingClientRect().right > window.innerWidth + 2) { t.style.tableLayout = 'fixed'; t.style.width = '100%'; t.style.setProperty('min-width', '0', 'important'); [].forEach.call(t.querySelectorAll('td'), function (c) { c.style.wordBreak = 'break-word'; if (/px/.test(c.style.width)) c.style.width = 'auto'; }); } return; }
    var cols = h.H.length; if (cols < 4 && t.offsetWidth <= window.innerWidth) return;
    var wide = t.scrollWidth > (t.parentElement ? t.parentElement.clientWidth : window.innerWidth) + 4 || cols >= 5 || t.getBoundingClientRect().right > window.innerWidth + 2;
    if (!wide) return;
    if (!t.classList.contains('tw-mstack')) t.classList.add('tw-mstack');
    h.row.classList.add('tw-mhead');
    [].forEach.call(t.rows, function (r) {
      if (r === h.row || r.__twm === r.cells.length + ':' + r.textContent.length) return;
      if (r.querySelector('th') && !r.querySelector('td')) { r.classList.add('tw-mhead'); return; }
      var ci = 0;
      [].forEach.call(r.cells, function (c) {
        var lab = h.H[ci] || ''; ci += +c.colSpan || 1;
        if (lab && !c.hasAttribute('colspan')) c.setAttribute('data-label', lab); else c.removeAttribute('data-label');
        var empty = !c.textContent.trim() && !c.querySelector('input,select,textarea,button,img,svg,a');
        c.classList.toggle('tw-mempty', empty);
      });
      r.__twm = r.cells.length + ':' + r.textContent.length;
    });
  }
  /* side-by-side form grids with 3+ fixed columns → fit the phone */
  function grids(root) {
    root.querySelectorAll('[style*="grid-template-columns"]').forEach(function (g) {
      if (g.__twg) return; var v = g.style.gridTemplateColumns || ''; if (/auto-fit|auto-fill/.test(v)) return;
      var n = v.trim().split(/\s+(?![^(]*\))/).length; if (n < 3 && g.scrollWidth <= g.clientWidth + 2) return;
      g.__twg = 1; g.style.gridTemplateColumns = 'repeat(auto-fit,minmax(' + (n >= 4 ? 130 : 150) + 'px,1fr))';
    });
  }
  function run() {
    if (!MQ.matches) return;
    var roots = [].slice.call(document.querySelectorAll('.page.on, .overlay.on, #twmf, #tw-trip, #tw-crx, #tw-matv, #tw-reqv, #tw-dupf, #tw-dupc, #tw-matl, #tw-mati, #tw-fcost, #tw-eng, #tw-chat-panel'));
    roots.forEach(function (r) { r.querySelectorAll('table').forEach(stack); grids(r); });
  }
  var pend = false;
  var mo = new MutationObserver(function () { if (pend || !MQ.matches) return; pend = true; requestAnimationFrame(function () { pend = false; try { run(); } catch (e) {} }); });
  function start() { if (!document.body) return setTimeout(start, 200); mo.observe(document.body, { childList: true, subtree: true }); run(); }
  start();
  try { MQ.addEventListener ? MQ.addEventListener('change', run) : MQ.addListener(run); } catch (e) {}
  window.twMobileFit = run;
})();

/* 9.65 — phones: hide the bottom menu bar while any pop-up is open, so it
   never sits on top of a pop-up's Save / Cancel buttons. */
(function () {
  'use strict';
  var st = document.createElement('style');
  st.textContent = 'body.tw-pop-open #mobile-bottom-nav{display:none!important}';
  document.head.appendChild(st);
  function isPop(el) {
    if (!el || el.nodeType !== 1 || el.id === 'mobile-bottom-nav' || el.id === 'tw-af') return false;
    if (el.classList.contains('overlay')) return el.classList.contains('on');
    var s = el.style; if (s.position !== 'fixed' || s.display === 'none') return false;
    return (s.inset === '0px' || s.inset === '0') && /rgba\(/.test(s.background || s.backgroundColor || '');
  }
  function check() { var on = [].some.call(document.body.children, isPop); document.body.classList.toggle('tw-pop-open', on); }
  var t; function soon() { clearTimeout(t); t = setTimeout(check, 30); }
  function start() { new MutationObserver(soon).observe(document.body, { childList: true, subtree: false, attributes: true, attributeFilter: ['class', 'style'] }); [].forEach.call(document.querySelectorAll('.overlay'), function (o) { new MutationObserver(soon).observe(o, { attributes: true, attributeFilter: ['class'] }); }); check(); }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  setInterval(check, 1500);
})();
