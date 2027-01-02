/* ═══════════════════════════════════════════════════════════════════════
   Motion & feel (9.99.27)
   👆 Tap      — a soft ripple where you press (buttons, menu items, tiles)
   💊 Pill     — the sidebar highlight glides to the item you press, at once
   🦴 Skeleton — while a page is being built, a shimmering outline shows
                 (only if it takes longer than a blink)
   🤝 Handoff  — the new page's parts slide in one after another
   🔍 Search   — the top search box widens when you click it and shows
                 results while you type (Enter opens the first one)
   🖱 Cursor   — a hand on everything clickable; a "working" cursor while
                 a page is being built
   All of it moves only position/opacity (cheap), and is off for "reduce
   motion" and when the Master turns animations off (Look & feel).
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function animOn() { return document.body && document.body.classList.contains('tw-lf-a'); }
  var raf = window.requestAnimationFrame || function (f) { return setTimeout(f, 16); };

  /* ═════════ 👆 tap ripple (drawn in its own layer, never inside the button) ═════════ */
  document.addEventListener('pointerdown', function (e) {
    if (!animOn() || e.button > 0 || window.__twNoFx) return;
    var el = e.target.closest && e.target.closest('.btn, .nav-item, .mob-nav-item, .tw-md-tile, .tw-mc-l, .tw-tb-btn, #tw-sx, .tw-gs-row, .tw-sx-row, .kpi[onclick], .data-card[onclick]');
    if (!el) return;
    var r = el.getBoundingClientRect(); if (!r.width || r.width > 900) return;
    var box = document.createElement('div'), dot = document.createElement('i'), d = Math.max(r.width, r.height) * 2.2;
    box.className = 'tw-rip'; box.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;border-radius:' + (el.classList.contains('nav-item') || el.classList.contains('btn') ? '12px' : '14px');
    dot.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + (e.clientX - r.left - d / 2) + 'px;top:' + (e.clientY - r.top - d / 2) + 'px';
    box.appendChild(dot); document.body.appendChild(box); setTimeout(function () { box.remove(); }, 560);
  }, true);

  /* ═════════ 💊 gliding pill in the sidebar ═════════ */
  var pill = null;
  function navBox() { return document.querySelector('#sidebar nav'); }
  function placePill(item, instant) {
    var nav = navBox(); if (!nav) return;
    if (!pill || !nav.contains(pill)) { pill = document.createElement('div'); pill.id = 'tw-pill'; var o = document.createElement('div'); o.id = 'tw-pill-o'; nav.insertBefore(o, nav.firstChild); nav.insertBefore(pill, nav.firstChild); if (getComputedStyle(nav).position === 'static') nav.style.position = 'relative'; }
    if (!item || !item.offsetParent || !nav.contains(item)) { pill.style.opacity = '0'; return; }
    var org = $i('tw-pill-o').getBoundingClientRect(), ir = item.getBoundingClientRect();   /* measured from a fixed marker at the pill's own origin */
    var k = nav.offsetWidth ? nav.getBoundingClientRect().width / nav.offsetWidth : 1; if (!(k > 0.2 && k < 5)) k = 1;   /* the sidebar can be zoomed (text size setting) */
    var y = (ir.top - org.top) / k, x = (ir.left - org.left) / k;
    if (instant || !animOn()) pill.style.transition = 'none'; else pill.style.transition = '';
    pill.style.transform = 'translate(' + x + 'px,' + y + 'px)'; pill.style.width = (ir.width / k) + 'px'; pill.style.height = (ir.height / k) + 'px'; pill.style.opacity = '1';
    if (instant) { void pill.offsetWidth; pill.style.transition = ''; }
    document.body.classList.add('tw-pill');
  }
  function syncPill(instant) { var on = document.querySelector('#sidebar .nav-item.on'); if (on) placePill(on, instant); else if (pill) pill.style.opacity = '0'; }
  var pre = null;
  /* 9.99.42: on a phone a finger touching the screen may be the start of a scroll, not a tap — so there we wait for the tap itself */
  function tapEv(e) { return e.type === 'click' ? !e.__twMouse : e.pointerType === 'mouse' || e.pointerType === 'pen'; }
  function onTap(fn) { document.addEventListener('pointerdown', function (e) { if (tapEv(e)) fn(e); }, true); document.addEventListener('click', function (e) { if (e.pointerType === 'mouse' || (e.detail && !e.pointerType && window.matchMedia && matchMedia('(pointer:fine)').matches)) return; fn(e); }, true); }
  onTap(function (e) {
    var n = e.target.closest && e.target.closest('#sidebar .nav-item[data-page]'); if (!n || e.button > 0 || window.__twNoFx) return;
    if (pre) pre.classList.remove('tw-pre'); pre = n; n.classList.add('tw-pre');   /* white text at once, before the page is built */
    placePill(n, false); busy(true, n.getAttribute('data-page'));
  });
  try { TWBus.on('page', function () { raf(function () { if (pre) { pre.classList.remove('tw-pre'); pre = null; } syncPill(false); }); }); } catch (e) {}
  window.addEventListener('resize', function () { syncPill(true); });
  document.addEventListener('scroll', function (e) { if (e.target === navBox()) return; }, true);
  try { TWUI.ensure('tw-pill', function () { var on = document.querySelector('#sidebar .nav-item.on'); if (!pill || !on) return syncPill(true); var nv = navBox(), nr = nv.getBoundingClientRect(), ir = on.getBoundingClientRect(), k = on.getAttribute('data-page') + '|' + Math.round(ir.top - nr.top + nv.scrollTop) + '|' + Math.round(ir.width); if (pill.__k !== k) { pill.__k = k; syncPill(false); } }); } catch (e) {}

  /* ═════════ 🦴 skeleton + 🖱 busy cursor while a page is built ═════════ */
  var skel = null, skelT = 0;
  function busy(on, page) {
    clearTimeout(skelT); if (on && window.__twNoFx) return;
    var b = document.body; if (!b) return;
    if (on) {
      var cur = document.querySelector('.page.on'); if (cur && cur.id === 'p-' + page) return;
      document.documentElement.classList.add('tw-busy');
      var c = $i('content'); if (c && !skel) {
        var cr = c.getBoundingClientRect();
        skel = document.createElement('div'); skel.id = 'tw-skel'; skel.style.cssText = 'left:' + cr.left + 'px;top:' + Math.max(cr.top, 0) + 'px;width:' + cr.width + 'px;height:' + (window.innerHeight - Math.max(cr.top, 0)) + 'px';
        skel.innerHTML = '<div class="sk sk-t"></div><div class="sk-row"><div class="sk sk-c"></div><div class="sk sk-c"></div><div class="sk sk-c"></div><div class="sk sk-c"></div></div>' + new Array(7).join('<div class="sk sk-l"></div>');
        document.body.appendChild(skel);
      }
      /* 9.99.42: hide it as soon as the new page is on screen — some buttons (the phone's bottom bar) change page
         without announcing it, and the grey boxes then stayed for 4 seconds over a page that was already there */
      var want = 'p-' + page, t0 = Date.now();
      (function watch() { if (!skel) return; var on = document.querySelector('.page.on'); if ((on && on.id === want) || Date.now() - t0 > 1500) { raf(function () { busy(false); }); return; } skelT = setTimeout(watch, 60); })();
    } else {
      document.documentElement.classList.remove('tw-busy');
      if (skel) { var s = skel; skel = null; s.classList.add('out'); setTimeout(function () { s.remove(); }, 180); }
    }
  }
  window.twBusy = busy;
  try { TWBus.on('page', function () { raf(function () { raf(function () { busy(false); }); }); }); } catch (e) {}
  /* handoff: only the top few parts of the new page slide in, and only for a moment */
  try { TWBus.on('page', function () { var p = document.querySelector('.page.on'); if (!p || !animOn()) return; p.classList.add('tw-in'); setTimeout(function () { p.classList.remove('tw-in'); }, 520); }); } catch (e) {}
  /* a page opened from anywhere else (bottom bar, search, links): the same, from the moment of the tap */
  onTap(function (e) {
    var t = e.target.closest && e.target.closest('.mob-nav-item[data-p], [onclick*="go(\'"], [onclick*="showPage(\'"]'); if (!t || t.closest('#sidebar')) return;
    var m = (t.getAttribute('onclick') || '').match(/(?:go|showPage)\('([a-z0-9-]+)'/) || [0, t.getAttribute('data-p')];
    if (m[1] && m[1] !== 'menu') busy(true, m[1]);
  });

  /* ═════════ 🔍 search that widens and answers while you type ═════════ */
  function pages() {
    var out = [], seen = {};
    document.querySelectorAll('.nav-item[data-page]').forEach(function (n) {
      var p = n.getAttribute('data-page'); if (!p || seen[p] || n.style.display === 'none' || (document.body.classList.contains('tw-simple') && !n.classList.contains('tw-sok'))) return; seen[p] = 1;
      var t = (n.textContent || '').replace(/\s+/g, ' ').replace(/\s*\d+\s*$/, '').trim(); if (!t) return;
      out.push({ ic: '📄', t: t, s: 'Page', run: function () { go(p); } });
    });
    return out;
  }
  function people(q) {
    var out = [], U = q.toUpperCase();
    (DB.vessels || []).forEach(function (v) { if (v && String(v.name || '').toUpperCase().indexOf(U) >= 0) out.push({ ic: '🚢', t: v.name, s: 'Boat' + (v.type ? ' · ' + v.type : ''), run: function () { go('vessels', function () { try { if (typeof openVesselModal === 'function') openVesselModal(v.id); } catch (e) {} }); } }); });
    (DB.crew || []).forEach(function (c) { if (c && (String(c.name || '') + ' ' + (c.mob || '')).toUpperCase().indexOf(U) >= 0) out.push({ ic: '👷', t: c.name, s: 'Crew' + (c.role ? ' · ' + c.role : ''), run: function () { go('crew'); setTimeout(function () { var i = document.querySelector('#p-crew input[placeholder*="earch"]'); if (i) { i.value = c.name; i.dispatchEvent(new Event('input', { bubbles: true })); } }, 300); } }); });
    return out;
  }
  function score(t, q) { t = String(t).toUpperCase(); q = q.toUpperCase(); var i = t.indexOf(q); return i === 0 ? 0 : i > 0 ? 1 : 2; }
  function results(q) {
    q = q.trim(); if (!q) return [];
    var P = pages().filter(function (x) { return x.t.toUpperCase().indexOf(q.toUpperCase()) >= 0; }).sort(function (a, b) { return score(a.t, q) - score(b.t, q); }).slice(0, 5);
    var B = people(q).sort(function (a, b) { return score(a.t, q) - score(b.t, q); }).slice(0, 6);
    var R = typeof window.twFindRecords === 'function' ? twFindRecords(q).slice(0, 10) : [];
    return P.concat(B, R);
  }
  function buildSearch() {
    var old = $i('tw-jump-btn'); if (!old || $i('tw-sx')) return;
    var w = document.createElement('div'); w.id = 'tw-sx'; w.className = 'tw-sx';
    var mac = /Mac|iPhone|iPad/.test(navigator.platform);
    w.innerHTML = '<span class="tw-sx-i">🔍</span><input id="tw-sx-in" type="search" autocomplete="off" spellcheck="false" placeholder="Search pages, boats, crew, records…"><kbd class="tw-sx-k">' + (mac ? '⌘K' : 'Ctrl K') + '</kbd>';
    old.parentNode.insertBefore(w, old); old.style.display = 'none'; old.id = 'tw-jump-btn-old';
    /* the list lives on the page itself (not inside the top bar, which would clip it) */
    var dd = document.createElement('div'); dd.id = 'tw-sx-dd'; dd.className = 'tw-sx-dd'; document.body.appendChild(dd);
    var inp = $i('tw-sx-in'), R = [], sel = 0, t = 0;
    function place() { var r = w.getBoundingClientRect(); dd.style.left = Math.max(8, Math.min(r.left, window.innerWidth - Math.min(520, window.innerWidth - 16) - 8)) + 'px'; dd.style.top = (r.bottom + 6) + 'px'; }
    function open() { w.classList.add('open'); setTimeout(place, 0); setTimeout(place, 260); dd.classList.add('on'); }
    function close() { w.classList.remove('open'); dd.classList.remove('on'); dd.innerHTML = ''; R = []; }
    function draw() {
      var q = inp.value.trim();
      if (!q) { dd.innerHTML = '<div class="tw-sx-hint">Type a boat, person, NDC, PO, part, page…</div>'; return; }
      dd.innerHTML = (R.length ? R.map(function (x, i) { return '<div class="tw-sx-row' + (i === sel ? ' on' : '') + '" data-i="' + i + '"><span class="tw-sx-ic">' + x.ic + '</span><div><b>' + E(x.t) + '</b><div class="tw-sx-sub">' + E(x.s || '') + '</div></div></div>'; }).join('') : '<div class="tw-sx-hint">Nothing found for “' + E(q) + '”.</div>')
        + '<div class="tw-sx-row tw-sx-more" data-i="more"><span class="tw-sx-ic">⚡</span><div><b>More: actions and everything else…</b><div class="tw-sx-sub">Opens the full search</div></div></div>';
      var on = dd.querySelector('.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' });
    }
    function run(i) {
      if (i === 'more') { var q = inp.value; close(); inp.blur(); if (typeof twJump === 'function') { forceJump = true; twJump(); setTimeout(function () { var j = $i('tw-jq'); if (j) { j.value = q; j.dispatchEvent(new Event('input')); } }, 30); } return; }
      var x = R[i]; if (!x) return; close(); inp.value = ''; inp.blur(); busy(true, ''); try { x.run(); } catch (e) { busy(false); }
    }
    /* 9.99.86: nothing opens until you type — no empty panel over the ticker, no stretching over the buttons */
    inp.addEventListener('focus', function () { w.classList.add('open'); if (inp.value.trim()) { open(); draw(); } });
    inp.addEventListener('input', function () { if (!inp.value.trim()) { dd.classList.remove('on'); dd.innerHTML = ''; R = []; return; } open(); clearTimeout(t); t = setTimeout(function () { R = results(inp.value); sel = 0; draw(); }, 90); });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { sel = Math.min(R.length - 1, sel + 1); draw(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); draw(); e.preventDefault(); }
      else if (e.key === 'Enter') { e.preventDefault(); clearTimeout(t); R = results(inp.value); if (R.length) run(Math.min(sel, R.length - 1)); else run('more'); }
      else if (e.key === 'Escape') { close(); inp.blur(); }
    });
    dd.addEventListener('mousedown', function (e) { var r = e.target.closest('.tw-sx-row'); if (!r) return; e.preventDefault(); run(r.getAttribute('data-i') === 'more' ? 'more' : +r.getAttribute('data-i')); });
    inp.addEventListener('blur', function () { setTimeout(function () { if (document.activeElement !== inp) close(); }, 150); });
    w.addEventListener('click', function (e) { if (e.target === inp) return; w.classList.add('open'); /* compact top bar: the box has to show before it can take typing */ requestAnimationFrame(function () { inp.focus(); }); });
  }
  try { TWUI.ensure('tw-sx', buildSearch); } catch (e) {}
  /* start typing anywhere (not in a box, no window open) → it goes straight into search */
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1 || !/[\w\u0900-\u0aff]/.test(e.key) || !window.CU) return;
    var a = document.activeElement; if (a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return;
    if (document.querySelector('.overlay.on, #tw-jump, .tw-sx.open')) return;
    var i = $i('tw-sx-in'); if (!i || !i.offsetParent) return;
    e.preventDefault(); i.focus(); i.value = e.key; i.dispatchEvent(new Event('input', { bubbles: true }));
  });
  /* Ctrl+K / ⌘K: the older shortcut opens the full search; send it to the inline box instead */
  var forceJump = false;
  (function hook() { var o = window.twJump; if (typeof o !== 'function') return setTimeout(hook, 600); if (o.__sx) return;
    var w = function () { var i = $i('tw-sx-in'); if (!forceJump && !arguments.length && i && i.offsetParent) { i.focus(); try { i.select(); } catch (e) {} return; } forceJump = false; return o.apply(this, arguments); };
    w.__sx = 1; Object.keys(o).forEach(function (k) { w[k] = o[k]; }); window.twJump = w; try { twJump = w; } catch (e) {} })();
  /* Ctrl+K / ⌘K: straight into the box (runs before the older shortcut) */
  window.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K') && window.CU) { var i = $i('tw-sx-in'); if (!i || !i.offsetParent) return; e.preventDefault(); e.stopImmediatePropagation(); i.focus(); i.select(); }
  }, true);

  /* ═════════ styles ═════════ */
  var st = document.createElement('style'); st.id = 'tw-motion2';
  st.textContent =
    /* cursor */
    'button,.btn,[onclick],.nav-item,.mob-nav-item,a[href],summary,select,label[for],.tw-md-tile,.chip[onclick],input[type=checkbox],input[type=radio],.tw-sx{cursor:pointer}'
    + 'html.tw-busy,html.tw-busy body,html.tw-busy #sidebar .nav-item{cursor:progress!important}'
    /* ripple */
    + '.tw-rip{position:fixed;z-index:2147482000;pointer-events:none;overflow:hidden}.tw-rip i{position:absolute;border-radius:50%;background:currentColor;opacity:.18;transform:scale(0);animation:twRip .55s cubic-bezier(.2,.7,.3,1) forwards;color:var(--accent,#2563eb)}'
    + '@keyframes twRip{to{transform:scale(1);opacity:0}}'
    /* pill */
    + '#tw-pill-o{position:absolute!important;left:0!important;top:0!important;width:0;height:0;margin:0!important;pointer-events:none}#tw-pill{position:absolute!important;left:0!important;top:0!important;margin:0!important;padding:0!important;z-index:0;border-radius:12px;background:var(--x-grad,linear-gradient(135deg,#3b82f6,#6366f1));box-shadow:0 8px 20px -8px color-mix(in oklab,var(--accent,#2563eb) 70%,transparent);transition:transform .32s cubic-bezier(.3,1.25,.4,1),width .25s,height .25s,opacity .2s;pointer-events:none;opacity:0}'
    + 'body.tw-pill #sidebar .nav-item{position:relative;z-index:1}body.tw-pill #sidebar .nav-item.on{background:transparent!important;box-shadow:none!important;border-color:transparent!important}'
    + 'body.tw-pill #sidebar .nav-item.tw-pre,body.tw-pill #sidebar .nav-item.tw-pre span,body.tw-pill #sidebar .nav-item.tw-pre svg{color:#fff!important}'
    + 'body.tw-pill #sidebar .nav-item.on:not(.tw-pre){transition:color .2s}'
    /* skeleton */
    + '#tw-skel{position:fixed;z-index:40;padding:18px 22px;background:var(--bg,#f8fafc);opacity:0;animation:twSkIn .15s ease-out .35s forwards;pointer-events:none}#tw-skel.out{animation:none;opacity:0;transition:opacity .16s}'
    + '@keyframes twSkIn{to{opacity:1}}'
    + '#tw-skel .sk{border-radius:12px;background:rgba(148,163,184,.2);animation:twShim 1s ease-in-out infinite alternate}'   /* opacity pulse: the graphics chip does it, not the main thread */
    + '@keyframes twShim{from{opacity:.55}to{opacity:1}}'
    + '#tw-skel .sk-t{height:34px;width:38%;margin-bottom:16px}#tw-skel .sk-row{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:16px}#tw-skel .sk-c{height:92px}#tw-skel .sk-l{height:40px;margin-bottom:10px}'
    + '@media (max-width:768px){#tw-skel .sk-row{grid-template-columns:repeat(2,1fr)}}'
    /* handoff: the new page's parts arrive one after another */
    + 'body.tw-lf-a .page.tw-in>:nth-child(-n+4){animation:twHand .2s ease-out both}'
    + ''
    + '@keyframes twHand{from{opacity:0}to{opacity:1}}'
    /* search that widens */
    + '.tw-sx{position:relative;display:flex;align-items:center;gap:8px;height:34px;min-width:230px;max-width:300px;flex:1 1 230px;padding:0 10px;border:1px solid var(--b2);border-radius:10px;background:var(--bg1,#fff);transition:box-shadow .2s,border-color .2s}'
    + '.tw-sx input:focus,.tw-sx input:focus-visible{outline:none!important;box-shadow:none!important}.tw-sx input::-webkit-search-cancel-button{cursor:pointer}.tw-sx input{all:unset;flex:1;min-width:0;font-size:13.5px;color:var(--t1);cursor:text}.tw-sx input::placeholder{color:var(--t3)}.tw-sx-i{font-size:14px}.tw-sx-k{font:700 10.5px var(--fm,monospace);color:var(--t3);border:1px solid var(--b2);border-radius:5px;padding:1px 4px}'
    + '.tw-sx.open{position:relative;z-index:900;border-color:var(--accent);box-shadow:0 0 0 4px color-mix(in srgb,var(--accent) 16%,transparent)}'
    + '.tw-sx.open::before{content:"";position:absolute;inset:-1px;border-radius:10px;pointer-events:none}'
    + '.tw-sx-dd{display:none}.tw-sx-dd.on{display:block}'
    + '.tw-sx-dd{position:fixed;z-index:10060;width:min(520px,92vw);max-height:62vh;overflow:auto;background:var(--bg1,#fff);border:1px solid var(--b1);border-radius:14px;box-shadow:0 18px 40px -12px rgba(15,23,42,.28);padding:6px;transform-origin:top left;animation:twDrop .18s cubic-bezier(.2,.8,.2,1)}'
    + '@keyframes twDrop{from{opacity:0;transform:translateY(-6px) scale(.98)}to{opacity:1;transform:none}}'
    + '.tw-sx-row{display:flex;gap:10px;align-items:center;padding:8px 10px;border-radius:10px;cursor:pointer;font-size:13.5px}.tw-sx-row.on,.tw-sx-row:hover{background:color-mix(in srgb,var(--accent) 12%,transparent)}.tw-sx-ic{font-size:18px;width:24px;text-align:center}.tw-sx-sub{font-size:11.5px;color:var(--t3)}.tw-sx-hint{padding:10px;color:var(--t3);font-size:13px}.tw-sx-more{border-top:1px solid var(--b1);margin-top:4px}'
    /* the search widens on click: it grows over its neighbours */
    + 'body.tw-lf-a .tw-sx{transition:width .25s cubic-bezier(.2,.8,.2,1),box-shadow .2s,border-color .2s}'
    + '/* 9.99.86: the bar keeps its own size — it no longer grows over the buttons next to it */'
    + '#topbar.tw-tbc3 .tw-sx:not(.open){min-width:0;flex:0 0 auto;width:36px;padding:0;justify-content:center}#topbar.tw-tbc3 .tw-sx:not(.open) input,#topbar.tw-tbc3 .tw-sx:not(.open) .tw-sx-k{display:none}'
    + '@media (max-width:768px){.tw-sx-dd{left:8px!important;right:8px;width:auto!important}.tw-sx:not(.open){min-width:0;flex:0 0 auto;width:36px;padding:0;justify-content:center}.tw-sx:not(.open) input,.tw-sx:not(.open) .tw-sx-k{display:none}.tw-sx.open{position:fixed;left:8px;right:8px;top:8px;width:auto;margin:0;z-index:10050}.tw-sx-dd{width:100%}}'
    + '@media (prefers-reduced-motion: reduce){.tw-rip,#tw-pill{transition:none!important;animation:none!important}}'
    + 'body:not(.tw-lf-a) #tw-pill{transition:none}';
  document.head.appendChild(st);
})();
