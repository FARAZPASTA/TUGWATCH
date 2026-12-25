/* ═══════════════════════════════════════════════════════════════════════
   TugWatch 9.99.33 — still more motion (all transform / opacity: the graphics
   chip does the work, not the page). Off with 🎨 Look & feel › Animations.
   1 🍞 messages spring in from the bottom with a shrinking timer line
   2 👆 buttons sink a little when pressed
   3 ☑️ ticks pop when you tick a box
   4 📈 a number that changes while you watch flashes green (up) or red (down)
   5 🟢 the "Live" dot breathes
   6 🏷 the page title slides in when you change page
   7 🧭 menu icons nudge when the mouse is over them
   8 🫧 empty lists: the icon floats gently
   9 🎉 confetti (github.com/catdad/canvas-confetti, ISC) for the good moments:
        the last approval cleared, and a fully filled form saved — small and quick
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__twMotion3) return; window.__twMotion3 = 1;
  function on() { return document.body && document.body.classList.contains('tw-lf-a') && !window.__twNoFx && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function lf() { return ((window.DB && DB.masterConfig) || {}).lookFeel || {}; }
  function party() { return on() && lf().confetti !== false && typeof window.confetti === 'function'; }

  /* 4 📈 numbers that change */
  var seen = new WeakMap();
  function nums() {
    if (!on()) return;
    var E = document.querySelectorAll('.page.on .kpi-val, .page.on .tw-count, .page.on .tw-md-n, .nav-badge');
    for (var i = 0; i < E.length && i < 80; i++) {
      var el = E[i], t = el.textContent, n = parseFloat(t.replace(/[^\d.\-]/g, '')), o = seen.get(el);
      seen.set(el, { t: t, n: n });
      if (!o || o.t === t || isNaN(n) || isNaN(o.n) || el.__twCUv === t) continue;
      el.classList.remove('tw-up', 'tw-dn'); void el.offsetWidth; el.classList.add(n > o.n ? 'tw-up' : 'tw-dn');
      (function (x) { setTimeout(function () { x.classList.remove('tw-up', 'tw-dn'); }, 1300); })(el);
    }
  }
  try { TWUI.ensure('motion3-nums', nums); TWBus.on('page', function () { seen = new WeakMap(); }); } catch (e) {}

  /* 6 🏷 page title */
  try { TWBus.on('page', function () { var t = document.getElementById('page-title'); if (!t || !on()) return; t.classList.remove('tw-ttl'); void t.offsetWidth; t.classList.add('tw-ttl'); }); } catch (e) {}

  /* 3 ☑️ tick pop */
  document.addEventListener('change', function (e) { var x = e.target; if (!x || (x.type !== 'checkbox' && x.type !== 'radio') || !on() || !x.checked) return; x.classList.remove('tw-tickp'); void x.offsetWidth; x.classList.add('tw-tickp'); }, true);

  /* 9 🎉 confetti */
  function burst(x, y, big) {
    if (!party()) return;
    try { confetti({ particleCount: big ? 120 : 45, spread: big ? 90 : 60, startVelocity: big ? 42 : 30, ticks: big ? 160 : 110, scalar: .9, origin: { x: x / innerWidth, y: y / innerHeight }, colors: ['#2563eb', '#16a34a', '#f59e0b', '#e11d48', '#7c3aed', '#0ea5e9'], disableForReducedMotion: true, zIndex: 2147483001 }); } catch (e) {}
  }
  window.twConfetti = burst;
  /* a form saved with every required field filled */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.overlay.on .btn-primary, .modal-overlay .btn-primary'); if (!b || /cancel|close/i.test(b.textContent)) return;
    var m = b.closest('.modal'); if (!m) return;
    var full = m.querySelector('.tw-f3p.done') || (m.querySelector('.x-prog') && /(\d+) of \1 required/.test((m.querySelector('.x-prog').textContent || '')));
    if (!full) return;
    var r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top;
    setTimeout(function () { if (!document.body.contains(m) || !m.offsetParent) burst(x, y, false); }, 450);   /* only if the form closed = it saved */
  }, true);
  /* the last approval cleared */
  var apWas = null;
  setInterval(function () {
    var b = document.getElementById('tw-ap-btn'); if (!b || document.hidden) return;
    var n = parseInt((b.textContent.match(/\d+/) || ['0'])[0], 10); if (!(b.offsetParent)) n = 0;
    if (apWas > 0 && n === 0 && window.CU) { var r = b.getBoundingClientRect(); burst(r.left + r.width / 2 || innerWidth / 2, r.bottom || 80, true); try { toast('🎉 All approvals done!', 'var(--ok)'); } catch (e) {} }
    apWas = n;
  }, 1500);

  /* settings row in 🎨 Look & feel (if it has a list of switches) */
  setInterval(function () {
    var box = document.querySelector('#tw-lf .tw-bx, #tw-lookfeel .tw-bx'); if (!box || box.querySelector('[data-lf-conf]')) return;
    var lab = document.createElement('label'); lab.setAttribute('data-lf-conf', '1'); lab.style.cssText = 'display:block;margin:8px 0;font-size:14px';
    lab.innerHTML = '<input type="checkbox"' + (lf().confetti !== false ? ' checked' : '') + '> 🎉 Confetti for good moments (last approval cleared, a full form saved)';
    lab.firstChild.onchange = function () { DB.masterConfig = DB.masterConfig || {}; var c = DB.masterConfig.lookFeel = DB.masterConfig.lookFeel || {}; c.confetti = lab.firstChild.checked; try { saveDB(); TWSync.syncNow(['masterConfig']); } catch (e) {} };
    box.appendChild(lab);
  }, 1500);

  var st = document.createElement('style'); st.id = 'tw-motion3-css';
  var A = 'body.tw-lf-a ';
  st.textContent = ''
    /* 1 toast */
    + '@keyframes twToastIn{0%{transform:translate(-50%,24px) scale(.96);opacity:0}60%{transform:translate(-50%,-4px) scale(1.01);opacity:1}100%{transform:translate(-50%,0) scale(1)}}'
    + '@keyframes twToastIn2{0%{transform:translateY(24px) scale(.96);opacity:0}60%{transform:translateY(-4px) scale(1.01);opacity:1}100%{transform:none}}'
    + A + '#toast.on::after{content:"";position:absolute;left:10px;right:10px;bottom:3px;height:2px;border-radius:2px;background:currentColor;opacity:.25;transform-origin:0 50%;animation:twToastBar 2.8s linear forwards}'
    + '@keyframes twToastBar{from{transform:scaleX(1)}to{transform:scaleX(0)}}'
    /* 2 press */
    + A + '.btn:active:not(:disabled),' + A + '.tw-pin:active,' + A + '.tw-tb-btn:active{transform:scale(.96)!important;transition:transform .06s!important}'
    /* 3 tick */
    + '@keyframes twTickP{0%{transform:scale(1)}40%{transform:scale(1.35)}100%{transform:scale(1)}}' + A + 'input.tw-tickp{animation:twTickP .3s cubic-bezier(.2,.8,.2,1.3)}'
    /* 4 number change */
    + '@keyframes twUp{0%{color:#16a34a;text-shadow:0 0 12px rgba(22,163,74,.5);transform:translateY(-3px)}100%{transform:none}}@keyframes twDn{0%{color:#dc2626;text-shadow:0 0 12px rgba(220,38,38,.45);transform:translateY(3px)}100%{transform:none}}'
    + A + '.tw-up{animation:twUp 1.2s ease-out;display:inline-block}' + A + '.tw-dn{animation:twDn 1.2s ease-out;display:inline-block}'
    /* 5 live dot */
    + '@keyframes twBreath{0%,100%{opacity:1}50%{opacity:.45}}' + A + '#tw-sync-lab.tw-sync-ok{animation:twBreath 2.6s ease-in-out infinite}'
    /* 6 title */
    + '@keyframes twTtl{from{opacity:0;transform:translateX(-8px)}to{opacity:1;transform:none}}' + A + '#page-title.tw-ttl{animation:twTtl .28s cubic-bezier(.2,.8,.2,1)}'
    /* 7 menu icons */
    + '@media (hover:hover){' + A + '#sidebar .nav-item .tw-nemo,' + A + '#sidebar .nav-item svg{transition:transform .2s cubic-bezier(.2,.8,.2,1.4);display:inline-block}' + A + '#sidebar .nav-item:hover .tw-nemo,' + A + '#sidebar .nav-item:hover svg{transform:scale(1.18) rotate(-6deg)}}'
    /* 8 empty lists */
    + '@keyframes twFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}' + A + '.tw-emp-i{display:inline-block;animation:twFloat 3s ease-in-out infinite}'
    + '@media (prefers-reduced-motion: reduce){#toast.on,#toast.on::after,.tw-up,.tw-dn,#tw-sync-lab,#page-title,.tw-emp-i{animation:none!important}}';
  (document.head || document.documentElement).appendChild(st);
})();
