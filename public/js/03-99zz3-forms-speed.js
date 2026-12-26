/* ═══════════════════════════════════════════════════════════════════════
   TugWatch 9.99.31 — forms look finished, and every tap answers at once
   📝 FORMS (every pop-up form, old and new)
      • coloured header band in the page's colour, with the form's icon
      • "3 of 5 required filled" bar under the header (forms that don't have one)
      • bigger, clearer fields: label on top, soft tint, coloured ring while typing,
        green edge once a required field is filled
      • choice cards (One vessel / STS …) become proper tiles
      • frosted Save bar that stays at the bottom while you scroll the form
   ⚡ INSTANT ANSWER
      • NProgress (github.com/rstacruz/nprogress, MIT) — thin bar at the very top
        the moment you tap a page or Save, gone when the work is done
      • photos and scans load only when scrolled into view (browser's own lazy
        loading — what lazysizes does, with no library) and are decoded off the
        main thread
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__twForms3) return; window.__twForms3 = 1;
  var raf = window.requestAnimationFrame || function (f) { return setTimeout(f, 16); };
  function OV() { return document.querySelectorAll('.overlay.on, .modal-overlay'); }

  /* ═════════ 📝 forms ═════════ */
  function isReq(fg) { var l = fg.querySelector('.fl, label'); return !!(fg.querySelector('[required]') || (l && (/\*\s*$/.test(l.textContent.trim()) || l.querySelector('.req')))); }
  function field(fg) { return fg.querySelector('input.fi:not([type=checkbox]):not([type=radio]), select.fi, textarea.fi, input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, textarea'); }
  function filled(el) { if (!el) return true; if (el.tagName === 'SELECT') { var v = el.value; return !!v && !/^(—|-|select|__none|0)?$/i.test(v.trim()) && !/^—/.test((el.options[el.selectedIndex] || {}).text || ''); } return String(el.value || '').trim() !== ''; }
  function dress(o) {
    var m = o.querySelector('.modal'); if (!m || m.__twF) return; m.__twF = 1;
    m.classList.add('tw-f3'); o.classList.add('tw-f3o');
    /* choice tiles: classes instead of :has() (cheaper to keep up to date while typing) */
    var rad = function () { [].forEach.call(m.querySelectorAll('input[type=radio]'), function (r) { var l = r.parentElement; if (l && l.tagName === 'LABEL') { l.classList.add('tw-rad'); l.classList.toggle('tw-chk', r.checked); } }); };
    rad(); m.addEventListener('change', function (e) { if (e.target && e.target.type === 'radio') rad(); });
    var cs = getComputedStyle(m); m.style.setProperty('--mpt', cs.paddingTop); m.style.setProperty('--mpx', cs.paddingLeft);
    var t = m.firstElementChild;
    if (t && t.classList.contains('modal-title') && !m.querySelector('.x-mhd')) {
      m.classList.add('tw-f3h');
      var sub = t.nextElementSibling; if (sub && sub.classList.contains('modal-sub')) t.appendChild(sub);   /* the line under the title rides in the band */
    }
    /* required-filled bar, for forms without the designed one */
    var R = [].filter.call(m.querySelectorAll('.fg'), function (fg) { return isReq(fg) && field(fg) && fg.offsetParent !== null; });
    if (R.length >= 2 && m.classList.contains('tw-f3h') && !m.querySelector('.x-prog')) {
      var bar = document.createElement('div'); bar.className = 'tw-f3p'; bar.innerHTML = '<span></span><b><i></i></b>';
      var after = m.classList.contains('tw-f3h') ? t : null;
      if (after) after.insertAdjacentElement('afterend', bar); else m.insertBefore(bar, m.firstChild);
      var upd = function () {
        var vis = R.filter(function (fg) { return fg.offsetParent !== null; }), n = vis.filter(function (fg) { return filled(field(fg)); }).length;
        bar.firstChild.textContent = n + ' of ' + vis.length + ' required filled'; bar.querySelector('i').style.width = (vis.length ? 100 * n / vis.length : 0) + '%';
        bar.classList.toggle('done', n === vis.length && vis.length > 0);
        R.forEach(function (fg) { fg.classList.toggle('tw-ok', filled(field(fg))); });
      };
      m.addEventListener('input', upd); m.addEventListener('change', upd); upd();
    } else {
      var mark = function () { [].forEach.call(m.querySelectorAll('.fg'), function (fg) { if (isReq(fg)) fg.classList.toggle('tw-ok', filled(field(fg))); }); };
      m.addEventListener('input', mark); m.addEventListener('change', mark); mark();
    }
  }
  function scan() { var O = OV(); for (var i = 0; i < O.length; i++) try { dress(O[i]); } catch (e) {} }
  document.addEventListener('click', function () { setTimeout(scan, 0); setTimeout(scan, 200); }, true);
  try { TWUI.ensure('forms-3', scan); } catch (e) { setInterval(scan, 800); }

  /* ═════════ ⚡ NProgress: answer every tap at once ═════════ */
  var NP = window.NProgress, npOn = false, npT = 0;
  if (NP) try { NP.configure({ showSpinner: false, trickleSpeed: 120, minimum: 0.12, speed: 220, easing: 'ease-out' }); } catch (e) {}
  function start() { if (!NP || window.__twNoFx) return; clearTimeout(npT); if (!npOn) { npOn = true; try { NP.start(); } catch (e) {} } npT = setTimeout(done, 6000); }
  function done() { if (!NP || !npOn) return; clearTimeout(npT); npOn = false; try { NP.done(); } catch (e) {} }
  function afterPaint(f) { raf(function () { raf(f); }); }
  /* page taps: the same top bar drawn by CSS alone (NProgress measures the page when it starts, which would slow the tap) */
  var navT = 0, html = document.documentElement;
  document.addEventListener('pointerdown', function (e) {
    var t = e.target.closest && e.target.closest('#sidebar .nav-item, #mobile-bottom-nav .mob-nav-item, .tw-md-tile, .kpi[onclick], .tw-sx-row, .tw-jump-it, .tw-hero-t');
    if (!t || window.__twNoFx) return;
    html.classList.remove('tw-nav-done'); html.classList.add('tw-nav'); clearTimeout(navT); navT = setTimeout(navDone, 5000);
  }, true);
  function navDone() { if (!html.classList.contains('tw-nav')) return; clearTimeout(navT); html.classList.add('tw-nav-done'); navT = setTimeout(function () { html.classList.remove('tw-nav', 'tw-nav-done'); }, 380); }
  try { TWBus.on('page', function () { afterPaint(function () { setTimeout(navDone, 40); }); if (npOn) afterPaint(function () { setTimeout(done, 60); }); }); } catch (e) {}
  /* Save in a form: bar runs until the saving is done and the screen redrawn */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.overlay.on .btn-primary, .modal-overlay .btn-primary, .modal-footer .btn-primary');
    if (!b || /cancel|close/i.test(b.textContent)) return;
    start(); setTimeout(function () { afterPaint(done); }, 30);
  }, true);
  /* a slow hand-made page change (go() from code) also shows it */
  (function hook() {
    var g = window.go; if (typeof g !== 'function') return setTimeout(hook, 500); if (g.__twNP) return;
    var w = function () { var t0 = performance.now(), r = g.apply(this, arguments); if (performance.now() - t0 > 80 && !npOn) { start(); afterPaint(done); } return r; };
    Object.keys(g).forEach(function (k) { w[k] = g[k]; }); w.__twNP = 1; window.go = w; try { go = w; } catch (e) {}
  })();

  /* ═════════ 🖼 photos load when seen ═════════ */
  function lazyImgs() {
    var I = document.querySelectorAll('.page.on img:not([loading]), .overlay.on img:not([loading])');
    for (var i = 0; i < I.length && i < 400; i++) {
      var im = I[i]; im.loading = 'lazy'; im.decoding = 'async';
      /* 9.99.35: a soft moving shade while a photo loads, then it fades in */
      if (!im.complete && (im.width > 40 || im.offsetWidth > 40 || !im.width)) { im.classList.add('tw-imgl'); var dn = function () { this.classList.remove('tw-imgl'); this.classList.add('tw-imgin'); }; im.addEventListener('load', dn, { once: true }); im.addEventListener('error', function () { this.classList.remove('tw-imgl'); }, { once: true }); }
    }
  }
  try { TWUI.ensure('lazy-img', lazyImgs); } catch (e) {}

  /* ═════════ styles ═════════ */
  var S = ':is(.overlay.on,.modal-overlay) .modal.tw-f3';
  var st = document.createElement('style'); st.id = 'tw-forms3-css';
  st.textContent = ''
    /* backdrop + card */
    + ':is(.overlay.on,.modal-overlay).tw-f3o{background:rgba(15,23,42,.55)!important}'
    /* 9.99.32: no frosted-glass blur anywhere — it re-drew the whole screen on every key press (typing went from ~100 ms to ~30 ms a key) */
    + '*,*::before,*::after{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}'
    + S + '{border-radius:20px!important;box-shadow:0 24px 60px rgba(15,23,42,.28),0 2px 6px rgba(15,23,42,.08)!important;border:1px solid color-mix(in srgb,var(--sec,#2563eb) 14%,transparent)!important;border-top-width:1px!important}'
    /* header band (plain forms) */
    + S + '.tw-f3h>.modal-title:first-child{margin:calc(-1 * var(--mpt,20px)) calc(-1 * var(--mpx,20px)) 0!important;padding:18px var(--mpx,22px) 16px!important;border-radius:19px 19px 0 0;color:#fff!important;font-size:19px!important;font-weight:800!important;letter-spacing:-.2px;'
    + 'background:linear-gradient(120deg,var(--sec,#2563eb),color-mix(in srgb,var(--sec,#2563eb) 62%,#0f172a));box-shadow:inset 0 -1px 0 rgba(255,255,255,.12);position:relative;overflow:hidden}'
    + S + '.tw-f3h>.modal-title:first-child::after{content:"";position:absolute;right:-30px;top:-40px;width:160px;height:160px;border-radius:50%;background:rgba(255,255,255,.09);pointer-events:none}'
    + S + '.tw-f3h>.modal-title:first-child .modal-sub{display:block;color:rgba(255,255,255,.82)!important;font-size:12.5px;font-weight:500;margin-top:3px}'
    /* designed header (Add Vessel etc.): tint in the page colour */
    + S + ' .x-mhd{background:linear-gradient(120deg,var(--sec,#2563eb),color-mix(in srgb,var(--sec,#2563eb) 62%,#0f172a))!important;color:#fff;border-bottom:0!important;position:relative;overflow:hidden}'
    + S + ' .x-mhd::after{content:"";position:absolute;right:-30px;top:-50px;width:180px;height:180px;border-radius:50%;background:rgba(255,255,255,.08);pointer-events:none}'
    + S + ' .x-mhd .modal-title{color:#fff!important}' + S + ' .x-mhd .modal-sub{color:rgba(255,255,255,.82)!important}'
    + S + ' .x-mhd .x-ic{background:rgba(255,255,255,.18)!important;color:#fff!important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.25)}'
    + S + ' .x-mhd .modal-close{background:rgba(255,255,255,.16)!important;color:#fff!important;z-index:2}' + S + ' .x-mhd .modal-close svg{stroke:#fff!important}'
    + S + ' .x-mhd .x-t{color:rgba(255,255,255,.9)!important}' + S + ' .x-mhd .x-bar{background:rgba(255,255,255,.22)!important}'
    + S + ' .x-bar i{background:linear-gradient(90deg,#a7f3d0,#22c55e)!important}'
    /* required bar */
    + '.tw-f3p{display:flex;align-items:center;gap:10px;margin:0 calc(-1 * var(--mpx,20px)) 16px;padding:9px var(--mpx,22px);background:color-mix(in srgb,var(--sec,#2563eb) 6%,var(--s1,#fff));border-bottom:1px solid var(--b1,#e2e8f0);font-size:12px;font-weight:700;color:var(--t2,#475569)}'
    + '.tw-f3p span{white-space:nowrap}.tw-f3p b{flex:1;height:6px;border-radius:6px;background:color-mix(in srgb,var(--sec,#2563eb) 14%,transparent);overflow:hidden}.tw-f3p i{display:block;height:100%;width:0;border-radius:6px;background:linear-gradient(90deg,var(--sec,#2563eb),#22c55e);transition:width .3s ease}'
    + '.tw-f3p.done{color:#15803d}.tw-f3p.done span::before{content:"✓ "}'
    /* labels + fields */
    + S + ' .fl{font-size:11.5px!important;font-weight:800!important;letter-spacing:.045em;text-transform:uppercase;margin-bottom:6px!important;color:color-mix(in srgb,var(--sec,#2563eb) 55%,var(--t2,#475569))!important}'
    + S + ' .fi{min-height:44px;border-radius:12px!important;border:1.5px solid color-mix(in srgb,var(--sec,#2563eb) 16%,var(--b1,#e2e8f0))!important;background:color-mix(in srgb,var(--sec,#2563eb) 3%,var(--s1,#fff))!important;font-size:14.5px!important;padding:10px 13px!important;transition:border-color .15s,box-shadow .15s,background .15s}'
    + S + ' textarea.fi{min-height:84px}'
    + '@media (max-width:768px){' + S + ' .fl{text-transform:none;letter-spacing:0;font-size:11.5px!important;line-height:1.3}}'   /* long labels stay on one line on phones */
    + S + ' .fi:hover{border-color:color-mix(in srgb,var(--sec,#2563eb) 40%,var(--b1,#e2e8f0))!important}'
    + S + ' .fi:focus{background:var(--s1,#fff)!important;border-color:var(--sec,#2563eb)!important;box-shadow:0 0 0 4px color-mix(in srgb,var(--sec,#2563eb) 16%,transparent)!important;outline:0}'
    + S + ' .fi::placeholder{color:color-mix(in srgb,var(--t3,#94a3b8) 85%,transparent)}'
    + S + ' .fg.tw-ok .fi{border-left:4px solid #22c55e!important}'
    + S + ' .fg.tw-ok .fl::after{content:" ✓";color:#16a34a}'
    /* choice tiles */
    + S + ' label.tw-rad{border-radius:12px!important;border:1.5px solid var(--b1,#e2e8f0)!important;padding:10px 14px!important;background:var(--s1,#fff)!important;transition:all .15s;cursor:pointer}'
    + S + ' label.tw-rad:hover{border-color:color-mix(in srgb,var(--sec,#2563eb) 45%,transparent)!important;transform:translateY(-1px)}'
    + S + ' label.tw-rad.tw-chk{border-color:var(--sec,#2563eb)!important;background:color-mix(in srgb,var(--sec,#2563eb) 11%,var(--s1,#fff))!important;box-shadow:0 4px 12px color-mix(in srgb,var(--sec,#2563eb) 18%,transparent);font-weight:800}'
    + S + ' input[type=radio],' + S + ' input[type=checkbox]{accent-color:var(--sec,#2563eb);width:17px;height:17px}'
    /* Save bar */
    + S + '.tw-f3h>.modal-footer{position:sticky;bottom:calc(-1 * var(--mpt,20px));margin:18px calc(-1 * var(--mpx,20px)) calc(-1 * var(--mpt,20px))!important;padding:12px var(--mpx,22px)!important;background:var(--s1,#fff)!important;border-top:1px solid var(--b1,#e2e8f0);border-radius:0 0 19px 19px;z-index:4;display:flex;gap:10px;justify-content:flex-end}'
    + S + ' .modal-footer .btn-primary{background:linear-gradient(120deg,var(--sec,#2563eb),color-mix(in srgb,var(--sec,#2563eb) 70%,#0f172a))!important;border:0!important;border-radius:12px!important;padding:11px 26px!important;font-weight:800!important;font-size:14.5px!important;box-shadow:0 8px 18px color-mix(in srgb,var(--sec,#2563eb) 32%,transparent)!important;transition:transform .12s,box-shadow .12s}'
    + S + ' .modal-footer .btn-primary:hover{transform:translateY(-1px);box-shadow:0 10px 22px color-mix(in srgb,var(--sec,#2563eb) 40%,transparent)!important}'
    + S + ' .modal-footer .btn-primary:active{transform:translateY(1px)}'
    + S + ' .modal-footer .btn-ghost,' + S + ' .modal-footer .btn-outline{border-radius:12px!important;padding:11px 20px!important;font-weight:700!important}'
    + '[data-theme=dark] ' + S + '{border-color:rgba(148,163,184,.18)!important}'
    + 'html.tw-nav::before{content:"";position:fixed;top:0;left:0;width:100%;height:3px;z-index:2147483000;pointer-events:none;transform-origin:0 50%;background:linear-gradient(90deg,#38bdf8,#2563eb,#7c3aed);box-shadow:0 0 10px rgba(37,99,235,.55);animation:twNav 2.2s cubic-bezier(.1,.7,.2,1) forwards}'
    + 'html.tw-nav.tw-nav-done::before{animation:twNavDone .35s ease-out forwards}'
    + '@keyframes twNav{from{transform:scaleX(.04)}to{transform:scaleX(.86)}}@keyframes twNavDone{0%{transform:scaleX(.9);opacity:1}60%{transform:scaleX(1);opacity:1}100%{transform:scaleX(1);opacity:0}}'
    + 'img.tw-imgl{background:linear-gradient(100deg,rgba(148,163,184,.18) 30%,rgba(148,163,184,.38) 50%,rgba(148,163,184,.18) 70%) 0 0/300% 100%;animation:twImgSh 1.2s linear infinite;min-height:40px;border-radius:8px}'
    + '@keyframes twImgSh{from{background-position:100% 0}to{background-position:0 0}}img.tw-imgin{animation:twImgIn .35s ease-out}@keyframes twImgIn{from{opacity:0}to{opacity:1}}'
    /* NProgress bar, in TugWatch colours */
    + '#nprogress{pointer-events:none}#nprogress .bar{background:linear-gradient(90deg,#38bdf8,#2563eb,#7c3aed);position:fixed;z-index:2147483000;top:0;left:0;width:100%;height:3px;border-radius:0 3px 3px 0;box-shadow:0 0 10px rgba(37,99,235,.55)}'
    + '#nprogress .peg{display:block;position:absolute;right:0;width:100px;height:100%;box-shadow:0 0 10px #2563eb,0 0 5px #2563eb;opacity:1;transform:rotate(3deg) translate(0,-4px)}'
    + '@media (prefers-reduced-motion: reduce){' + S + ' .fi,' + S + ' label,.tw-f3p i{transition:none!important}}';
  (document.head || document.documentElement).appendChild(st);
})();
