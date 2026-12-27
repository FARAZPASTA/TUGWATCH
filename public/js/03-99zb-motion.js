/* ═══════════════════════════════════════════════════════════════════════
   9.99.1 — touch & motion for phones (light: transform / opacity only,
   off for anyone whose phone asks for reduced motion)
   A1 press feedback — what you touch sinks a little, so a tap is seen
   A2 forms slide up as a sheet; drag the handle (or the top) down to close
      (asks first if something was typed)
   A3 ✓ on save, with a short vibration (Android)
   A5 swipe left / right to change tabs on a page
   A6 pull down at the top to refresh (cloud + the page)
   A7 pages slide in: forward from the right, back from the left
   A8 something that just turned overdue pulses once — the first time it
      is seen on this phone, never again
   + app-icon shortcuts: /?do=oil · /?do=use · /?do=quick and a list of
     every page link to put on an iPhone home screen
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  var RM = false; try { RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  function phone() { return window.innerWidth <= 768; }
  function touchDev() { try { return window.matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window; } catch (e) { return false; } }
  function off() { try { return RM || localStorage.getItem('tw_motion_off') === '1'; } catch (e) { return RM; } }
  function buzz(ms) { try { if (navigator.vibrate && phone()) navigator.vibrate(ms); } catch (e) {} }
  function topOv() { var o = [].slice.call(document.querySelectorAll('.overlay.on')); return o[o.length - 1] || null; }
  function hScroll(el, stop) { for (; el && el !== stop && el !== document.body; el = el.parentElement) { if (el.scrollWidth > el.clientWidth + 4) { var ox = getComputedStyle(el).overflowX; if (ox === 'auto' || ox === 'scroll') return true; } } return false; }
  function atTop(el) { for (; el && el !== document.body; el = el.parentElement) { if (el.scrollTop > 0) return false; } return (window.scrollY || document.documentElement.scrollTop || 0) <= 0; }
  var NOSW = 'input,textarea,select,canvas,[contenteditable],.no-swipe,.tal-row,#tw-map,.leaflet-container,.tw-sig,iframe,video';

  /* ═════════════ A1 press feedback ═════════════ */
  var PRESS = 'button,.btn,a[href],a[onclick],.nav-item,[onclick],[role=button],label.oc-ck,.tw-sh-b,.chip[onclick],summary';
  var pressed = null, pT = null;
  function unpress() { if (pressed) { pressed.classList.remove('tw-pr', 'tw-pr-big', 'tw-pr-row'); pressed = null; } clearTimeout(pT); }
  document.addEventListener('pointerdown', function (e) {
    if (off() || e.pointerType === 'mouse') return;
    var el = e.target.closest && e.target.closest(PRESS); if (!el || el.disabled || el.closest('.no-press')) return;
    unpress(); pressed = el;
    var tag = el.tagName, r = el.getBoundingClientRect();
    if (tag === 'TR' || tag === 'TD' || tag === 'LI') el.classList.add('tw-pr-row');
    else if (getComputedStyle(el).transform !== 'none') el.classList.add('tw-pr-row');
    else el.classList.add(r.width > window.innerWidth * 0.6 || r.height > 120 ? 'tw-pr-big' : 'tw-pr');
    pT = setTimeout(unpress, 600);
  }, { passive: true, capture: true });
  ['pointerup', 'pointercancel', 'scroll'].forEach(function (ev) { document.addEventListener(ev, function () { setTimeout(unpress, ev === 'pointerup' ? 90 : 0); }, { passive: true, capture: true }); });

  /* ═════════════ A2 forms as a sheet, drag down to close ═════════════ */
  setInterval(function () {
    if (!phone()) return;
    var m = document.querySelectorAll('.overlay.on > .modal:not([data-grab])');
    for (var i = 0; i < m.length; i++) { m[i].setAttribute('data-grab', '1'); var g = document.createElement('div'); g.className = 'tw-grab'; g.title = 'Drag down to close'; try { var bc = getComputedStyle(m[i], '::before'); if (bc.content && bc.content !== 'none' && parseFloat(bc.height) <= 8) g.className += ' tw-grab-x'; } catch (e) {} m[i].insertBefore(g, m[i].firstChild); }
  }, 350);
  function closeOv(ov) {
    var m = ov.querySelector('.modal'), b = [].slice.call(ov.querySelectorAll('.modal-footer button, .modal button')).filter(function (x) { return /^\s*(cancel|close|✕|×|x)\s*$/i.test(x.textContent) || /closeModal|\.remove\(\)/.test(x.getAttribute('onclick') || ''); })[0];
    if (b) { b.click(); if (!ov.isConnected || !ov.classList.contains('on')) return; }
    if (ov.id && typeof closeModal === 'function' && document.querySelector('#' + CSS.escape(ov.id) + '[class~="overlay"]')) { try { closeModal(ov.id); } catch (e) {} if (!ov.classList.contains('on')) return; }
    ov.remove();
  }
  var SH = null;
  document.addEventListener('touchstart', function (e) {
    SH = null; if (off() || !phone() || e.touches.length !== 1) return;
    var m = e.target.closest && e.target.closest('.overlay.on > .modal'); if (!m) return;
    var t = e.touches[0], r = m.getBoundingClientRect(), onGrab = !!e.target.closest('.tw-grab') || t.clientY - r.top < 56;
    if (!onGrab && (m.scrollTop > 0 || e.target.closest(NOSW) || hScroll(e.target, m))) return;
    if (!onGrab && m.scrollTop > 0) return;
    SH = { m: m, ov: m.parentElement, y: t.clientY, x: t.clientX, t: Date.now(), dy: 0, lock: null, grab: onGrab };
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (!SH) return; var t = e.touches[0], dy = t.clientY - SH.y, dx = t.clientX - SH.x;
    if (SH.lock === null && (Math.abs(dy) > 8 || Math.abs(dx) > 8)) SH.lock = dy > 0 && Math.abs(dy) > Math.abs(dx) && (SH.grab || SH.m.scrollTop <= 0) ? 'y' : 'no';
    if (SH.lock !== 'y') return;
    SH.dy = Math.max(0, dy); SH.m.style.transition = 'none'; SH.m.style.transform = 'translateY(' + SH.dy + 'px)'; SH.m.style.animation = 'none';
    SH.ov.style.backgroundColor = 'rgba(0,0,0,' + Math.max(0.05, 0.45 - SH.dy / 900) + ')';
  }, { passive: true });
  document.addEventListener('touchend', function () {
    if (!SH) return; var s = SH; SH = null; if (s.lock !== 'y') return;
    var fast = s.dy > 50 && s.dy / Math.max(1, Date.now() - s.t) > 0.6;
    var back = function () { s.m.style.transition = 'transform .2s ease'; s.m.style.transform = ''; s.ov.style.backgroundColor = ''; setTimeout(function () { s.m.style.transition = ''; s.m.style.animation = ''; }, 220); };
    if (s.dy < 120 && !fast) return back();
    if (s.ov.__twDirty && !confirm('Close this form? What you typed will not be saved.')) return back();
    s.ov.__twDirty = false; s.m.style.transition = 'transform .18s ease-in'; s.m.style.transform = 'translateY(105%)'; buzz(8);
    setTimeout(function () { s.m.style.transition = ''; s.m.style.transform = ''; s.m.style.animation = ''; s.ov.style.backgroundColor = ''; closeOv(s.ov); }, 170);
  }, { passive: true });

  /* ═════════════ A3 ✓ on save ═════════════ */
  var OKRX = /✓|✅|saved|added|recorded|updated|created|received on board|merged|restored/i, BADRX = /fail|error|not |could not|copied|⚠|welcome|signed in|logged in|log in|sign in/i, lastOk = 0;   /* 9.99.50: no tick for the sign-in welcome */
  function tick() {
    if (off() || Date.now() - lastOk < 900) return; lastOk = Date.now();
    if (typeof window.twBtnTick === 'function' && window.twBtnTick()) { buzz(18); return; }   /* 9.99.50: small tick on the button you pressed */
    var d = document.createElement('div'); d.className = 'tw-okb'; d.innerHTML = '<svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg>';
    document.body.appendChild(d); buzz(18); setTimeout(function () { d.remove(); }, 950);
  }
  (function () { var t = setInterval(function () { if (typeof window.toast !== 'function') return; clearInterval(t); var o = window.toast; var w = function (msg, color) { try { var s = String(msg || ''); if (OKRX.test(s) && !BADRX.test(s) && (!color || /ok|16a34a|green/i.test(String(color)))) tick(); } catch (e) {} return o.apply(this, arguments); }; Object.keys(o).forEach(function (k) { w[k] = o[k]; }); window.toast = w; try { toast = w; } catch (e) {} }, 600); })();
  window.twTick = tick;

  /* ═════════════ A5 swipe to change tabs ═════════════ */
  function tabBar(pg) {
    var C = pg.querySelectorAll('.fl-tabs,.tabs,.tab-bar,.tw-tabs,[role=tablist],[class*="-tabs"],[class*="tabbar"]');
    for (var i = 0; i < C.length; i++) {
      var c = C[i]; if (!c.offsetParent || c.closest('.overlay')) continue;
      var k = [].slice.call(c.children).filter(function (x) { return x.offsetParent && (x.tagName === 'BUTTON' || x.getAttribute('onclick') || x.getAttribute('role') === 'tab'); });
      var on = k.filter(function (x) { return /\b(on|active|sel|selected|current)\b/.test(x.className) || x.getAttribute('aria-selected') === 'true'; });
      if (k.length >= 2 && on.length === 1) return { k: k, i: k.indexOf(on[0]) };
    }
    return null;
  }
  var SW = null;
  document.addEventListener('touchstart', function (e) {
    SW = null; if (off() || !phone() || e.touches.length !== 1 || topOv()) return;
    var t = e.touches[0]; if (t.clientX < 30 || t.clientX > window.innerWidth - 20) return;
    var pg = e.target.closest && e.target.closest('.page.on'); if (!pg || e.target.closest(NOSW) || hScroll(e.target, pg)) return;
    SW = { pg: pg, x: t.clientX, y: t.clientY, t: Date.now() };
  }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (!SW) return; var s = SW; SW = null; var t = e.changedTouches[0], dx = t.clientX - s.x, dy = t.clientY - s.y;
    if (Math.abs(dx) < 80 || Math.abs(dx) < Math.abs(dy) * 2.2 || Date.now() - s.t > 700) return;
    var b = tabBar(s.pg); if (!b) return; var j = b.i + (dx < 0 ? 1 : -1); if (j < 0 || j >= b.k.length) return;
    b.k[j].click(); buzz(6);
    var pg = document.querySelector('.page.on'); if (pg) { pg.classList.remove('tw-swl', 'tw-swr'); void pg.offsetWidth; pg.classList.add(dx < 0 ? 'tw-swl' : 'tw-swr'); setTimeout(function () { pg.classList.remove('tw-swl', 'tw-swr'); }, 300); }
    try { b.k[j].scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); } catch (x) {}
  }, { passive: true });

  /* ═════════════ A6 pull down to refresh ═════════════ */
  var PR = null, ind = null;
  function indicator() { if (!ind) { ind = document.createElement('div'); ind.id = 'tw-ptr'; ind.innerHTML = '<span>⚓</span>'; document.body.appendChild(ind); } return ind; }
  document.addEventListener('touchstart', function (e) {
    PR = null; if (off() || !touchDev() || e.touches.length !== 1 || topOv() || document.querySelector('#tw-chat-panel.on,#tw-up,#sidebar.mob-open')) return;
    if (e.target.closest && e.target.closest(NOSW + ',.modal')) return;
    if (!atTop(e.target)) return; PR = { y: e.touches[0].clientY, x: e.touches[0].clientX, d: 0, lock: null };
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (!PR) return; var dy = e.touches[0].clientY - PR.y, dx = e.touches[0].clientX - PR.x;
    if (PR.lock === null && (Math.abs(dy) > 10 || Math.abs(dx) > 10)) PR.lock = dy > 0 && dy > Math.abs(dx) * 1.5 ? 'y' : 'no';
    if (PR.lock !== 'y') return;
    PR.d = Math.min(120, dy * 0.5); var i = indicator(); i.className = 'show' + (PR.d >= 70 ? ' ready' : ''); i.style.transform = 'translate(-50%,' + (PR.d - 50) + 'px)'; i.firstChild.style.transform = 'rotate(' + (PR.d >= 70 ? 180 : PR.d * 2) + 'deg)';
    if (PR.d >= 70 && !PR.buzzed) { PR.buzzed = 1; buzz(10); }
  }, { passive: true });
  document.addEventListener('touchend', function () {
    if (!PR) return; var p = PR; PR = null; if (p.lock !== 'y' || !ind) return;
    if (p.d < 70) { ind.className = ''; ind.style.transform = ''; return; }
    ind.className = 'show spin'; ind.style.transform = 'translate(-50%,24px)'; ind.firstChild.textContent = '⚓'; ind.firstChild.style.transform = '';
    var done = function () {
      try { var pg = document.querySelector('.page.on'), id = pg && pg.id.replace(/^p-/, ''), fn = id && typeof PAGE_HOOKS !== 'undefined' && PAGE_HOOKS[id]; if (fn) { fn = typeof fn === 'function' ? fn : window[fn]; if (typeof fn === 'function') fn(); } } catch (e) {}
      ind.firstChild.textContent = '✓'; ind.className = 'show ok'; setTimeout(function () { ind.className = ''; ind.style.transform = ''; ind.firstChild.textContent = '⚓'; }, 700);
    };
    var fin = false, once = function () { if (fin) return; fin = true; done(); };
    try { if (typeof loadFromFirebase === 'function') loadFromFirebase(once); else if (window.TWSync && TWSync.syncNow) Promise.resolve(TWSync.syncNow([])).then(once, once); else once(); } catch (e) { once(); }
    setTimeout(once, 6000);
  }, { passive: true });

  /* ═════════════ A7 pages slide in ═════════════ */
  var BACK = false;
  window.addEventListener('popstate', function () { BACK = true; setTimeout(function () { BACK = false; }, 600); });
  function slide() {
    if (off() || !phone()) return; var pg = document.querySelector('.page.on'); if (!pg) return;
    pg.classList.remove('tw-pgf', 'tw-pgb'); void pg.offsetWidth; pg.classList.add(BACK ? 'tw-pgb' : 'tw-pgf'); BACK = false;
    setTimeout(function () { pg.classList.remove('tw-pgf', 'tw-pgb'); }, 320);
  }
  (function () { var t = setInterval(function () { var f = window.showPage; if (typeof f !== 'function') return; clearInterval(t); if (f.__twSlide) return;
    var g = function () { var a = document.querySelector('.page.on'), r = f.apply(this, arguments), b = document.querySelector('.page.on'); if (a !== b) slide(); return r; };
    Object.keys(f).forEach(function (k) { g[k] = f[k]; }); g.__twSlide = 1; window.showPage = g; try { showPage = g; } catch (e) {} }, 700); })();

  /* ═════════════ A8 overdue pulses once ═════════════ */
  var SEEN = null;
  function seen() { if (SEEN) return SEEN; try { SEEN = JSON.parse(localStorage.getItem('tw_pulsed') || '[]'); } catch (e) { SEEN = []; } return SEEN; }
  setInterval(function () {
    if (off() || document.hidden) return; var pg = document.querySelector('.page.on'); if (!pg) return;
    var els = pg.querySelectorAll('.tal-row.overdue,.chip-err,.oc-st,.fw-c span,.tw-al-sev-overdue'), S = seen(), add = 0;
    for (var i = 0; i < els.length && i < 60; i++) {
      var el = els[i]; if (el.__twP) continue; el.__twP = 1;
      if (el.classList.contains('oc-st') && !/dc2626|220, 38, 38/.test(el.getAttribute('style') || '')) continue;
      if (el.closest('.fw-c') && !/dc2626/.test(el.getAttribute('style') || '')) continue;
      var row = el.closest('tr,.tal-row,.data-card') || el, k = pg.id + '|' + String(row.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 90);
      if (S.indexOf(k) >= 0) continue; el.classList.add('tw-od1');
      (function (el, k) { el.addEventListener('animationend', function () { el.classList.remove('tw-od1'); if (!el.isConnected) return; var S2 = seen(); if (S2.indexOf(k) < 0) { S2.push(k); if (S2.length > 400) S2.splice(0, S2.length - 400); try { localStorage.setItem('tw_pulsed', JSON.stringify(S2)); } catch (e) {} } }, { once: true }); })(el, k);
    }
  }, 1500);

  /* ═════════════ shortcuts: /?do=… and the home-screen list ═════════════ */
  (function () {
    var q = new URLSearchParams(location.search), d = q.get('do'); if (!d) return;
    var t = setInterval(function () { if (!window.CU || !window.DB || !(DB.vessels || []).length) return; clearInterval(t); setTimeout(function () {
      try { if (d === 'oil' && typeof twOilRec === 'function') { go('oil-change'); twOilRec(); } else if (d === 'use' && typeof twStUse === 'function') { go('onboard-stores'); twStUse(); } else if (d === 'quick' && typeof twQuickDay === 'function') { go('fuel'); twQuickDay(); } else if (d === 'ffc' && typeof twFfCheck === 'function') { go('oil-change'); twFfCheck(); } } catch (e) {}
      try { history.replaceState(null, '', location.pathname); } catch (e) {} }, 1000); }, 700);
  })();
  var LINKS = [['⚡', 'Quick day — fuel & engines', '/?quick=1'], ['🛢️', 'Oil changed', '/?do=oil'], ['➖', 'Used on board', '/?do=use'], ['⛽', 'Diesel filter check', '/?do=ffc'], ['🔔', 'Alerts', '/?go=due'], ['📝', 'Daily tug report', '/?go=daily-report'], ['🕵️', 'Fuel watch', '/?go=fuel-watch'], ['📅', 'Tug calendar', '/?go=tug-calendar'], ['🛢', 'Oil change due list', '/?go=oil-change'], ['📦', 'On-board stores', '/?go=onboard-stores'], ['⛽', 'Fuel / HSD', '/?go=fuel'], ['🌊', 'Tides', '/?go=tides']];
  window.twQuickHome = function () {
    var o = location.origin, old = $i('tw-qh'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-qh'; m.className = 'overlay on'; m.style.zIndex = 10070;
    m.innerHTML = '<div class="modal" style="max-width:560px"><div class="modal-title">📲 Home screen shortcuts</div><div class="modal-sub">Straight into one job from the phone’s home screen.</div>'
      + '<div class="oc-note" style="font-size:12.5px;line-height:1.55;margin-bottom:8px"><b>Android app:</b> press and hold the TugWatch icon — the first shortcuts show; drag one to the home screen. <b>iPhone:</b> tap 📋 for a link below, open it in Safari → Share → <b>Add to Home Screen</b>. <b>WhatsApp:</b> long-press a reading → Share → TugWatch → ⚡ Quick day.</div>'
      + '<div class="tw-qhl">' + LINKS.map(function (l) { return '<div><span>' + l[0] + '</span><b>' + E(l[1]) + '</b><button class="btn btn-ghost btn-sm" onclick="try{navigator.clipboard.writeText(\'' + E(o + l[2]) + '\');toast(\'Link copied — open it in Safari\',\'var(--accent)\')}catch(e){prompt(\'Copy\',\'' + E(o + l[2]) + '\')}">📋</button></div>'; }).join('') + '</div>'
      + '<div class="modal-footer"><button class="btn btn-outline" onclick="twMotion(' + (off() ? 'true' : 'false') + ');document.getElementById(\'tw-qh\').remove()">' + (off() ? '✨ Turn animations on' : 'Turn animations off') + '</button><button class="btn btn-ghost" onclick="document.getElementById(\'tw-qh\').remove()">Close</button></div></div>';
    document.body.appendChild(m);
  };
  window.twMotionLinks = LINKS;

  /* the motion switch lives in the screen-size menu (🖥) when present; also from the console: twMotion(false) */
  window.twMotion = function (on) { try { localStorage.setItem('tw_motion_off', on ? '0' : '1'); } catch (e) {} document.documentElement.classList.toggle('tw-nomo', !on); toast(on ? 'Animations on' : 'Animations off'); };
  try { if (off()) document.documentElement.classList.add('tw-nomo'); } catch (e) {}

  var st = document.createElement('style');
  st.textContent = ''
    /* A1 */ + '.tw-pr{transform:scale(.95)!important;transition:transform .08s ease!important}.tw-pr-big{transform:scale(.985)!important;transition:transform .08s ease!important}.tw-pr-row{filter:brightness(.93);transition:filter .08s}'
    + 'button,.btn,.nav-item,[onclick]{-webkit-tap-highlight-color:transparent}'
    /* A2 */ + '.tw-grab{display:none}@media(max-width:768px){.tw-grab{display:block;position:sticky;top:4px;margin:6px auto 2px;width:44px;height:5px;border-radius:5px;background:#cbd5e1;z-index:3;touch-action:none}.tw-grab::after{content:"";position:absolute;left:-40px;right:-40px;top:-12px;bottom:-12px}.tw-grab.tw-grab-x{background:transparent;height:0;margin:0}'
    + '.overlay.on>.modal{animation:twSheet .28s cubic-bezier(.2,.9,.25,1)!important;overscroll-behavior:contain}@keyframes twSheet{from{transform:translateY(100%)}to{transform:translateY(0)}}}'
    /* A3 */ + '.tw-okb{position:fixed;left:50%;top:42%;width:76px;height:76px;margin:-38px 0 0 -38px;z-index:100000;pointer-events:none;background:rgba(255,255,255,.96);border-radius:50%;box-shadow:0 10px 40px rgba(0,0,0,.18);animation:twOkb .95s ease forwards}'
    + '.tw-okb svg{width:76px;height:76px}.tw-okb circle{fill:none;stroke:#16a34a;stroke-width:3;stroke-dasharray:151;stroke-dashoffset:151;animation:twOkc .45s ease forwards}.tw-okb path{fill:none;stroke:#16a34a;stroke-width:4;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:40;stroke-dashoffset:40;animation:twOkp .3s .3s ease forwards}'
    + '@keyframes twOkb{0%{transform:scale(.6);opacity:0}18%{transform:scale(1.05);opacity:1}30%{transform:scale(1)}80%{opacity:1}100%{opacity:0;transform:scale(.96)}}@keyframes twOkc{to{stroke-dashoffset:0}}@keyframes twOkp{to{stroke-dashoffset:0}}'
    + '[data-theme=dark] .tw-okb{background:rgba(17,24,39,.96)}'
    /* A5 */ + '.page.on.tw-swl{animation:twSwl .26s ease-out!important}.page.on.tw-swr{animation:twSwr .26s ease-out!important}@keyframes twSwl{from{transform:translateX(28px);opacity:.6}to{transform:none;opacity:1}}@keyframes twSwr{from{transform:translateX(-28px);opacity:.6}to{transform:none;opacity:1}}'
    /* A6 */ + '#tw-ptr{position:fixed;left:50%;top:0;z-index:99990;width:40px;height:40px;border-radius:50%;background:var(--bg1,#fff);box-shadow:0 4px 18px rgba(0,0,0,.18);display:flex;align-items:center;justify-content:center;transform:translate(-50%,-60px);transition:transform .2s;color:var(--accent,#2563eb);font-weight:800;font-size:18px;pointer-events:none}'
    + '#tw-ptr.show{transition:none}#tw-ptr.ready{color:#fff;background:var(--accent,#2563eb)}#tw-ptr span{display:block;transition:transform .15s}#tw-ptr.spin span{animation:twSpin .8s linear infinite}#tw-ptr.ok{background:#16a34a;color:#fff;transition:transform .25s}@keyframes twSpin{to{transform:rotate(360deg)}}'
    /* A7 */ + '@media(max-width:768px){.page.on.tw-pgf{animation:twPgf .24s cubic-bezier(.2,.9,.3,1)!important}.page.on.tw-pgb{animation:twPgb .24s cubic-bezier(.2,.9,.3,1)!important}}@keyframes twPgf{from{transform:translateX(36px);opacity:.4}to{transform:none;opacity:1}}@keyframes twPgb{from{transform:translateX(-36px);opacity:.4}to{transform:none;opacity:1}}'
    /* A8 */ + '.tw-od1{animation:twOd1 1.5s ease-out 1}@keyframes twOd1{0%{box-shadow:0 0 0 0 rgba(220,38,38,.55)}35%{box-shadow:0 0 0 9px rgba(220,38,38,0)}36%{box-shadow:0 0 0 0 rgba(220,38,38,.45)}75%{box-shadow:0 0 0 9px rgba(220,38,38,0)}100%{box-shadow:0 0 0 0 rgba(220,38,38,0)}}'
    + '.tw-qhl{display:grid;gap:4px}.tw-qhl>div{display:flex;align-items:center;gap:10px;border:1px solid var(--b1);border-radius:10px;padding:6px 10px}.tw-qhl b{flex:1;font-size:13px}.tw-qhl span{font-size:18px}'
    /* phones: an older rule shortens every animation to 0.01 s — these few are allowed to play */
    + '@media(max-width:768px){html:not(.tw-nomo) .overlay.on>.modal{animation-duration:.28s!important}html:not(.tw-nomo) .page.on.tw-pgf,html:not(.tw-nomo) .page.on.tw-pgb{animation-duration:.24s!important}html:not(.tw-nomo) .page.on.tw-swl,html:not(.tw-nomo) .page.on.tw-swr{animation-duration:.26s!important}'
    + 'html .tw-okb{animation-duration:.95s!important}html .tw-okb circle{animation-duration:.45s!important}html .tw-okb path{animation-duration:.3s!important}html #tw-ptr.spin span{animation-duration:.8s!important;animation-iteration-count:infinite!important}html:not(.tw-nomo) .tw-od1{animation-duration:1.5s!important}}'
    /* reduced motion / switched off */ + '.tw-nomo .tw-pr,.tw-nomo .tw-pr-big{transform:none!important}.tw-nomo .page.on,.tw-nomo .overlay.on>.modal,.tw-nomo .tw-od1{animation:none!important}'
    + '@media(prefers-reduced-motion:reduce){.tw-pr,.tw-pr-big{transform:none!important}.page.on,.overlay.on>.modal,.tw-od1,.tw-okb{animation:none!important}}';
  document.head.appendChild(st);
})();
