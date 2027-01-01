/* ═══════════════════════════════════════════════════════════════════════
   TugWatch 9.99.30 — more motion
   1 🔢 numbers count up      2 ✨ saved row glows      3 🗑 deleted row slides out, rest close the gap, Undo slides it back
   4 ➖ tab underline glides  5 🔔 badge pop (in 03-99zt)  6 🃏 card lift on hover (transform only — no layout work)
   7 ⚓ pull to refresh (phones)  8 👈 swipe a row left for Edit / Delete (phones)
   All of it is off when 🎨 Look & feel › Animations is off (body has no .tw-lf-a) or the phone asks for less motion.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__twMotion2) return; window.__twMotion2 = 1;
  var $i = function (id) { return document.getElementById(id); };
  function on() { return document.body && document.body.classList.contains('tw-lf-a') && !window.__twNoFx && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function phone() { return window.matchMedia && matchMedia('(max-width: 768px)').matches; }
  function page() { return document.querySelector('.page.on'); }
  var raf = window.requestAnimationFrame || function (f) { return setTimeout(f, 16); };

  /* ═════════ 1 🔢 count up ═════════ */
  var NUM = /^([^\d\-]{0,3})(-?[\d,]*\.?\d+)([^\d]{0,6})$/;
  var LASTV = {};
  function countUp(p) {
    if (!on() || !p) return;
    var E = p.querySelectorAll('.kpi-val, .kpi .n, .tw-count, .tw-md-n');
    var n = 0;
    for (var i = 0; i < E.length && n < 12; i++) {
      var el = E[i]; if (el.children.length || el.__twCU) continue;
      var t = el.textContent.trim(), m = t.match(NUM); if (!m) continue;
      var raw = m[2].replace(/,/g, ''), to = parseFloat(raw); if (!isFinite(to)) continue;
      /* 9.99.50: only when the number changed since this spot was last shown — counts from the old value to the new one */
      var key = (p.id || '') + '|' + i + '|' + ((el.parentElement && el.parentElement.textContent || '').replace(/[\d,.\s]+/g, ' ').trim().slice(0, 40));
      var prev = LASTV[key]; LASTV[key] = to; el.__twCU = 1;
      if (prev == null || prev === to) continue;
      var r = el.getBoundingClientRect(); if (!r.width || r.top > innerHeight) continue;
      n++; run(el, t, m[1], to, m[3], (raw.split('.')[1] || '').length, m[2].indexOf(',') >= 0, prev);
    }
  }
  function run(el, final, pre, to, post, dec, commas, from) {
    from = from || 0;
    var t0 = performance.now(), D = 650, w = el.getBoundingClientRect().width;
    el.style.minWidth = Math.ceil(w) + 'px'; el.style.display = el.style.display || '';
    function fmt(v) { var s = v.toFixed(dec); if (commas) { var a = s.split('.'); a[0] = Number(a[0]).toLocaleString('en-IN'); s = a.join('.'); } return pre + s + post; }
    (function step(now) {
      if (!el.isConnected || (el.__twCUv != null && el.textContent !== el.__twCUv)) { el.style.minWidth = ''; return; }   /* the page redrew: stop */
      var k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3);
      el.__twCUv = k < 1 ? fmt(from + (to - from) * e) : final; el.textContent = el.__twCUv;
      if (k < 1) raf(step); else el.style.minWidth = '';
    })(t0);
  }
  try { TWBus.on('page', function () { raf(function () { raf(function () { countUp(page()); }); }); }); } catch (e) {}
  window.__twCountUp2 = function () { countUp(page()); };

  /* ═════════ row helpers ═════════ */
  /* a row is known by its first few cells of text (status chips and dates further right change their wording after drawing) */
  function rowKey(tr) { var k = [], C = tr.cells; for (var i = 0; i < C.length && k.length < 3; i++) { var t = (C[i].textContent || '').replace(/\s+/g, ' ').trim(); if (t) k.push(t.slice(0, 60)); } var id = tr.getAttribute('data-id'); return (id ? id + '|' : '') + k.join('|'); }
  function rows(p) { var R = (p || page() || document).querySelectorAll('tbody tr'); return [].slice.call(R, 0, 600).filter(function (r) { return r.cells.length > 1; }); }
  var DEL = /🗑|delete|remove|\bdel\b|-del\b|btn-danger|discard/i;
  function isDel(b) { if (!b) return false; var t = (b.textContent || '') + ' ' + (b.title || '') + ' ' + (b.getAttribute('onclick') || '') + ' ' + (b.className || '') + ' ' + [].map.call(b.attributes, function (a) { return a.name; }).join(' '); return DEL.test(t); }

  /* ═════════ 2 ✨ saved row glows ═════════ */
  var before = null, beforeAt = 0;
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.overlay.on .btn-primary, .modal-overlay .btn-primary, .overlay.on .modal-footer .btn, [id^="tw-"] .modal .btn-primary');
    if (!b || /cancel|close|back|✕/i.test(b.textContent)) return;
    var p = page(); if (!p) return;
    before = {}; rows(p).forEach(function (r) { before[rowKey(r)] = 1; }); beforeAt = Date.now();
    [450, 1300].forEach(function (ms) { setTimeout(flashNew, ms); });
  }, true);
  function flashNew() {
    if (!before || Date.now() - beforeAt > 2500 || !on()) return;
    if (document.querySelector('.overlay.on .modal')) return;   /* form still open (a check failed) */
    var R = rows(), fresh = R.filter(function (r) { return !before[rowKey(r)] && !r.classList.contains('tw-glow'); });
    if (!fresh.length || fresh.length > 3 || R.length - fresh.length < 0) return;
    before = null;
    fresh.forEach(function (r) { r.classList.add('tw-glow'); setTimeout(function () { r.classList.remove('tw-glow'); }, 1700); });
    var r0 = fresh[0].getBoundingClientRect(); if (r0.top < 60 || r0.bottom > innerHeight) try { fresh[0].scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
  }

  /* ═════════ 3 🗑 delete slide-out + gap closes; Undo slides it back ═════════ */
  var del = null;
  document.addEventListener('pointerdown', function (e) {
    var b = e.target.closest && e.target.closest('button,a,[onclick],.btn'); if (!isDel(b)) return;
    var tr = b.closest('tr'); if (!tr || !tr.parentElement || tr.parentElement.tagName !== 'TBODY') { del = null; return; }
    var pos = {}; rows().forEach(function (r) { pos[rowKey(r)] = r.getBoundingClientRect().top; });
    var rc = tr.getBoundingClientRect();
    del = { key: rowKey(tr), html: tr.outerHTML, rect: { l: rc.left, t: rc.top, w: rc.width, h: rc.height }, cols: [].map.call(tr.cells, function (c) { return c.getBoundingClientRect().width; }), pos: pos, at: Date.now(), pg: (page() || {}).id, n: rows().length };
  }, true);
  /* watch the list: when the remembered row is gone, play the animation */
  var lastKeys = null;
  setInterval(checkGone, 120);
  function checkGone() {
    if (!del) return;
    if (Date.now() - del.at > 15000) { del = null; return; }
    if ((page() || {}).id !== del.pg) { del = null; return; }
    var R = rows(), still = R.some(function (r) { return rowKey(r) === del.key; });
    if (still || R.length >= del.n) return;
    var d = del; del = null; if (!on()) return;
    lastGone = d;
    /* ghost of the row sliding out */
    var g = document.createElement('table'); g.className = 'tw-ghost';
    g.style.cssText = 'position:fixed;left:' + d.rect.l + 'px;top:' + d.rect.t + 'px;width:' + d.rect.w + 'px;height:' + d.rect.h + 'px;z-index:60;pointer-events:none;border-collapse:collapse;table-layout:fixed;background:var(--s1,#fff)';
    g.innerHTML = '<tbody>' + d.html + '</tbody>';
    [].forEach.call(g.querySelectorAll('td,th'), function (c, i) { if (d.cols[i]) c.style.width = d.cols[i] + 'px'; });
    document.body.appendChild(g); raf(function () { g.classList.add('go'); }); setTimeout(function () { g.remove(); }, 420);
    /* the rest close the gap (FLIP) */
    R.forEach(function (r) { var k = rowKey(r); if (!(k in d.pos)) return; var dy = d.pos[k] - r.getBoundingClientRect().top; if (Math.abs(dy) < 2 || Math.abs(dy) > 600) return; r.style.transform = 'translateY(' + dy + 'px)'; r.style.transition = 'none'; });
    raf(function () { raf(function () { R.forEach(function (r) { if (!r.style.transform) return; r.style.transition = 'transform .3s cubic-bezier(.2,.8,.2,1) .08s'; r.style.transform = ''; setTimeout(function () { r.style.transition = ''; }, 420); }); }); });
  }
  var lastGone = null;
  /* Undo: the row that comes back slides in */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#tw-undo button, .tw-undo button, [onclick*="undo" i], [onclick*="restore" i]'); if (!b || !lastGone) return;
    var k = lastGone.key; lastGone = null;
    [200, 700].forEach(function (ms) { setTimeout(function () { var r = rows().filter(function (x) { return rowKey(x) === k; })[0]; if (r && !r.classList.contains('tw-back')) { r.classList.add('tw-back'); setTimeout(function () { r.classList.remove('tw-back'); }, 900); } }, ms); });
  }, true);

  /* ═════════ 4 ➖ tab underline glide ═════════ */
  var TABSEL = '.tab, .tw-cz-tab, .tvx-tab, .alert-tab-btn, .fl-tab, .wf-tab, .tw-sg-tab, [role="tab"], .tw-tab, .ptab, .seg-btn';
  function tabGroups(p) {
    var G = [], seen = new Set();
    var cands = [].map.call((p || document).querySelectorAll(TABSEL), function (t) { return t.parentElement; }).concat([].slice.call((p || document).querySelectorAll('[class*="-tabs"],[class$="tabs"],.tab-bar,.seg')));
    cands.forEach(function (c) {
      if (!c || seen.has(c)) return; seen.add(c);
      var kids = [].filter.call(c.children, function (x) { return x.matches(TABSEL) || x.tagName === 'BUTTON'; });
      if (kids.length < 2 || kids.length > 12) return;
      var act = kids.filter(function (x) { return x.classList.contains('on') || x.classList.contains('active') || x.getAttribute('aria-selected') === 'true'; });
      if (act.length !== 1) return;
      G.push({ c: c, a: act[0] });
    });
    return G;
  }
  var LAST = {};
  function glide() {
    if (!on()) return;
    var roots = [page(), document.querySelector('.overlay.on'), $i('tw-cz')].filter(Boolean);
    roots.forEach(function (root) {
      tabGroups(root).forEach(function (g) {
        var c = g.c; if (!c.offsetParent) return;
        var cs = getComputedStyle(c); if (cs.position === 'static') c.style.position = 'relative';
        var u = c.querySelector(':scope > .tw-uline');
        var key = (root.id || '') + '|' + (c.className || c.tagName), x = g.a.offsetLeft, w = g.a.offsetWidth, y = g.a.offsetTop + g.a.offsetHeight - 3;
        if (!u) {
          u = document.createElement('i'); u.className = 'tw-uline'; c.appendChild(u);
          /* the page drew its tabs again: start from where the line was, then glide */
          var L = LAST[key]; u.style.transition = 'none';
          if (L && L.y === y) { u.style.width = L.w + 'px'; u.style.transform = 'translate(' + L.x + 'px,' + y + 'px)'; void u.offsetWidth; }
          else { u.style.width = w + 'px'; u.style.transform = 'translate(' + x + 'px,' + y + 'px)'; void u.offsetWidth; }
          u.style.transition = '';
        }
        var v = x + '|' + w + '|' + y; LAST[key] = { x: x, w: w, y: y }; if (u.__v === v) return; u.__v = v;
        u.style.width = w + 'px'; u.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      });
    });
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest(TABSEL)) { raf(glide); setTimeout(glide, 120); setTimeout(glide, 400); } }, true);
  try { TWUI.ensure('tab-glide', glide); } catch (e) { setInterval(glide, 1500); }
  window.addEventListener('resize', function () { setTimeout(glide, 150); });
  /* 9.99.80: a slow page redraw could leave the line half-way between two tabs — re-check whenever tabs change */
  (function () { var due = 0; function soon() { if (due) return; due = setTimeout(function () { due = 0; try { glide(); } catch (e) {} }, 60); }
    try { new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) { var t = ms[i].target; if (t.nodeType === 1 && (ms[i].type === 'childList' ? !(t.classList && t.classList.contains('tw-uline')) && t.querySelector && t.querySelector(TABSEL + ',button.on,button.active') : t.matches && t.matches(TABSEL + ',button'))) { soon(); return; } } }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'aria-selected'] }); } catch (e) {}
    document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('button')) { setTimeout(glide, 900); setTimeout(glide, 2000); } }, true);
    window.addEventListener('load', function () { setTimeout(glide, 500); });
    try { document.fonts && document.fonts.ready.then(function () { glide(); }); } catch (e) {} })();

  /* 7 ⚓ pull to refresh: already in 03-99zb (A6); 9.99.30 gives it the spinning anchor */

  /* ═════════ 8 👈 swipe a row left: Edit / Delete (phones) ═════════ */
  var sw = null, tray = null;
  function findBtns(tr) {
    var B = [].slice.call(tr.querySelectorAll('button, a[onclick], [onclick].btn'));
    var del = B.filter(isDel)[0];
    var ed = B.filter(function (b) { return b !== del && /✏|edit|\bfix\b/i.test((b.textContent || '') + ' ' + (b.title || '') + ' ' + (b.className || '') + ' ' + [].map.call(b.attributes, function (a) { return a.name; }).join(' ')); })[0];
    return { ed: ed, del: del };
  }
  function closeTray() { if (tray) { var t = tray; tray = null; t.row.style.transition = 'transform .2s'; t.row.style.transform = ''; t.el.classList.add('out'); setTimeout(function () { t.el.remove(); t.row.style.transition = ''; }, 200); } }
  function sideScroll(el) { for (var n = el.parentElement; n && !n.classList.contains('page'); n = n.parentElement) { if (n.scrollWidth > n.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return true; } return false; }
  document.addEventListener('touchstart', function (e) {
    sw = null; if (!phone() || e.touches.length !== 1 || !on()) return;
    var t = e.target; if (tray && !(t.closest && t.closest('.tw-sw-tray'))) { closeTray(); }
    var tr = t.closest && t.closest('.page.on tbody tr'); if (!tr || tr.cells.length < 2) return;
    if (t.closest('input,select,textarea,button,a,label')) return;
    var b = findBtns(tr); if (!b.ed && !b.del) return;
    if (sideScroll(tr)) return;
    tr.classList.add('no-swipe');   /* the page's own left/right tab swipe leaves this row to us */
    sw = { tr: tr, x: e.touches[0].clientX, y: e.touches[0].clientY, b: b, dx: 0, go: false };
  }, { passive: true, capture: true });
  document.addEventListener('touchmove', function (e) {
    if (!sw) return;
    var dx = e.touches[0].clientX - sw.x, dy = e.touches[0].clientY - sw.y;
    if (!sw.go) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { sw = null; return; } if (dx < -14 && Math.abs(dx) > Math.abs(dy) * 1.5) sw.go = true; else return; }
    sw.dx = Math.max(-150, Math.min(0, dx)); sw.tr.style.transition = 'none'; sw.tr.style.transform = 'translateX(' + sw.dx + 'px)';
  }, { passive: true });
  document.addEventListener('touchend', function () {
    if (!sw || !sw.go) { sw = null; return; }
    var s = sw; sw = null;
    if (s.dx > -60) { s.tr.style.transition = 'transform .2s'; s.tr.style.transform = ''; return; }
    openTray(s.tr, s.b);
  }, { passive: true });
  function openTray(tr, b) {
    closeTray();
    var W = (b.ed ? 72 : 0) + (b.del ? 72 : 0);
    var r = tr.getBoundingClientRect(), el = document.createElement('div'); el.className = 'tw-sw-tray';
    var shift = 0; try { shift = new DOMMatrix(getComputedStyle(tr).transform).m41 || 0; } catch (x) {}
    var right = Math.min(innerWidth, r.right - shift);   /* where the row ends when it is not slid */
    var h = Math.min(r.height, 76), top = r.height > 120 ? r.top + 10 : r.top + (r.height - h) / 2;   /* tall phone cards: a neat block at the top, not a full-height slab */
    el.style.cssText = 'left:' + (right - W - 4) + 'px;top:' + top + 'px;height:' + h + 'px;width:' + W + 'px';
    el.innerHTML = (b.ed ? '<button class="tw-sw-ed">✏️<small>Edit</small></button>' : '') + (b.del ? '<button class="tw-sw-del">🗑<small>Delete</small></button>' : '');
    document.body.appendChild(el);
    var fire = function (btn) { closeTray(); setTimeout(function () { try { btn.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); } catch (x) {} btn.click(); }, 60); };
    if (b.ed) el.querySelector('.tw-sw-ed').onclick = function () { fire(b.ed); };
    if (b.del) el.querySelector('.tw-sw-del').onclick = function () { fire(b.del); };
    tr.style.transition = 'transform .2s'; tr.style.transform = 'translateX(' + (-W - 8) + 'px)';
    tray = { el: el, row: tr };
  }
  window.addEventListener('scroll', function () { if (tray) closeTray(); }, true);
  try { TWBus.on('page', closeTray); } catch (e) {}

  /* ═════════ styles ═════════ */
  var st = document.createElement('style'); st.id = 'tw-motion2-css';
  st.textContent = ''
    /* 2 saved row */
    + '@keyframes twGlow{0%{background:color-mix(in srgb,var(--sec,#2563eb) 26%,transparent);box-shadow:inset 4px 0 0 var(--sec,#2563eb)}100%{background:transparent;box-shadow:inset 4px 0 0 transparent}}'
    + 'body.tw-lf-a tr.tw-glow>td{animation:twGlow 1.6s ease-out}'
    /* 3 delete / undo */
    + '.tw-ghost{transition:transform .32s cubic-bezier(.4,0,.9,.5),opacity .32s;box-shadow:0 6px 18px rgba(15,23,42,.12)}.tw-ghost.go{transform:translateX(-110%);opacity:0}'
    + '.tw-ghost td{padding:inherit;overflow:hidden;background:color-mix(in srgb,#dc2626 7%,var(--s1,#fff))}'
    + '@keyframes twBack{from{transform:translateX(-60px);opacity:0}to{transform:none;opacity:1}}body.tw-lf-a tr.tw-back{animation:twBack .35s cubic-bezier(.2,.8,.2,1)}body.tw-lf-a tr.tw-back>td{animation:twGlow 1s ease-out}'
    /* 4 tabs */
    + '.tw-uline{position:absolute;left:0;top:0;height:3px;border-radius:3px;background:var(--sec,var(--accent,#2563eb));pointer-events:none;transition:transform .28s cubic-bezier(.2,.8,.2,1),width .28s cubic-bezier(.2,.8,.2,1);z-index:2}'
    + 'body:not(.tw-lf-a) .tw-uline{display:none}'
    /* 6 card lift: transform + shadow only, mouse only */
    + '@media (hover:hover) and (pointer:fine){body.tw-lf-a :is(.kpi[onclick],.data-card[onclick],.tw-md-tile,.vessel-card,.tw-vc){transition:transform .18s ease,box-shadow .18s ease}'
    + 'body.tw-lf-a :is(.kpi[onclick],.data-card[onclick],.tw-md-tile,.vessel-card,.tw-vc):hover{transform:translateY(-2px);box-shadow:0 8px 20px rgba(15,23,42,.10)}}'
    /* 8 swipe */
    + '.tw-sw-tray{position:fixed;z-index:70;display:flex;gap:4px;animation:twSwIn .18s ease-out}.tw-sw-tray.out{opacity:0;transition:opacity .18s}'
    + '@keyframes twSwIn{from{opacity:0}to{opacity:1}}'
    + '.tw-sw-tray button{flex:1;border:0;border-radius:12px;box-shadow:0 4px 12px rgba(15,23,42,.18);color:#fff;font-size:18px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;cursor:pointer}.tw-sw-tray small{font-size:11px;font-weight:700}'
    + '.tw-sw-ed{background:#2563eb}.tw-sw-del{background:#dc2626}'
    + '@media (prefers-reduced-motion: reduce){.tw-ghost,.tw-uline,tr.tw-back,tr.tw-glow>td{transition:none!important;animation:none!important}}';
  (document.head || document.documentElement).appendChild(st);
})();
