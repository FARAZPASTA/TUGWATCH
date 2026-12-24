/* ═══════════════════════════════════════════════════════════════════════
   9.98.0 — faster, tidier on phones, fits big screens
   1  Alerts are worked out once and reused for a few seconds (the home page,
      menu badges, ticker and alerts page each used to recount everything)
   2  Alerts page on phones: the 10 buttons fold into one “⋯ More” row,
      vessel buttons no longer squash into each other
   3  🖥 Screen size: Auto (fits the screen — bigger on 16″ / large monitors)
      or 90 % … 150 %, saved per person on each device
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function who() { return (window.CU && (CU.username || CU.name)) || 'x'; }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }

  /* ═════════════ 1 · alerts counted once, reused ═════════════ */
  var REV = 0, AC = { rev: -1, t: 0, v: null };
  function bump() { REV++; window.__twDataRev = (window.__twDataRev || 0) + 1; try { if (window.TWBus) TWBus.emit('data'); } catch (e) {} }
  (function () {
    var t = setInterval(function () {
      if (typeof window.twAlertItems !== 'function') return;
      clearInterval(t);
      var o = window.twAlertItems;
      var w = function () {
        var now = Date.now();
        if (AC.v && AC.rev === REV && now - AC.t < 15000) return AC.v.slice();
        /* 10.0: badges and the ticker may use a list up to 2.5 s old (it took ~0.2 s to rebuild after every save); the alerts pages always get it fresh */
        if (AC.v && now - AC.t < 2500 && !document.querySelector('#p-due.on,#p-alerts.on,#p-alerts-centre.on')) return AC.v.slice();
        var r = o.apply(this, arguments); AC = { rev: REV, t: now, v: r }; return r.slice();
      };
      w.__cached = 1; window.twAlertItems = w; try { twAlertItems = w; } catch (e) {}
      /* 9.99.2: only real data changes make the alerts count again (moving between pages no longer does — it froze big fleets) */
      ['saveDB', 'twLiveChanged'].forEach(function (fn) {
        var f = window[fn]; if (typeof f !== 'function' || f.__alBump) return;
        var g = function () { bump(); return f.apply(this, arguments); }; Object.keys(f).forEach(function (k) { g[k] = f[k]; }); g.__alBump = 1;
        window[fn] = g; try { if (fn === 'saveDB') saveDB = g; else if (fn === 'twLiveChanged') twLiveChanged = g; else if (fn === 'showPage') showPage = g; else go = g; } catch (e) {}
      });
    }, 400);
  })();
  window.twAlertsFresh = bump;

  /* ═════════════ 2 · alerts page on phones ═════════════ */
  function alertsTidy() {
    var host = $i('p-due'); if (!host) return;
    var hdr = host.querySelector('.page-hdr'); if (!hdr) return;
    var btns = [].filter.call(hdr.querySelectorAll('button.btn'), function (b) { return b.id !== 'tw-al-acts'; });
    var t = $i('tw-al-acts');
    if (!t) {
      t = document.createElement('button'); t.id = 'tw-al-acts'; t.className = 'btn btn-outline btn-sm';
      t.onclick = function () { host.classList.toggle('tw-al-open'); t.innerHTML = host.classList.contains('tw-al-open') ? '✕ Close' : '⋯ Summaries, reports & settings'; };
      var sel = hdr.querySelector('select'); if (sel) sel.insertAdjacentElement('afterend', t); else hdr.appendChild(t);
    }
    if (!host.classList.contains('tw-al-open')) t.innerHTML = '⋯ Summaries, reports & settings';
  }
  (function () {
    var t = setInterval(function () {
      if (typeof window.renderAlertsCentre !== 'function' || window.renderAlertsCentre.__tidy) return;
      var o = window.renderAlertsCentre;
      var w = function () { bump(); var r = o.apply(this, arguments); try { alertsTidy(); setTimeout(alertsTidy, 60); } catch (e) {} return r; };
      w.__tidy = 1; window.renderAlertsCentre = w; try { renderAlertsCentre = w; } catch (e) {}
    }, 800);
  })();

  /* ═════════════ 2b · pages stay where you are when data comes in ═════════════
     When someone else saves, the open page is drawn again. It used to jump to the top
     (or up and down). Now the page keeps your scroll position, and a redraw that changes
     nothing is not drawn at all. Opening a page from the menu still starts at the top. */
  var NAV = 0;
  function scrollersOf(el) { var out = []; for (var x = el; x && x !== document.body && x !== document.documentElement; x = x.parentElement) if (x.scrollHeight > x.clientHeight + 2 && x.scrollTop > 0) out.push([x, x.scrollTop]); var se = document.scrollingElement; if (se && se.scrollTop > 0) out.push([se, se.scrollTop]); return out; }
  function keepWrap(name) {
    var f = window[name]; if (typeof f !== 'function' || f.__keep) return;
    var w = function () {
      var pg = document.querySelector('.page.on'), id = pg && pg.id, nav = Date.now() - NAV < 900;
      var S = nav ? [] : scrollersOf(pg);
      var r = f.apply(this, arguments);
      if (!nav && S.length) { var pg2 = document.querySelector('.page.on'); if (pg2 && pg2.id === id) { var put = function () { S.forEach(function (k) { if (Math.abs(k[0].scrollTop - k[1]) > 1) k[0].scrollTop = k[1]; }); }; put(); requestAnimationFrame(put); setTimeout(put, 120); } }
      return r;
    };
    Object.keys(f).forEach(function (k) { w[k] = f[k]; }); w.__keep = 1; w.__orig = f;
    window[name] = w; try { (0, eval)(name + ' = window["' + name + '"]'); } catch (e) {}
  }
  setInterval(function () {
    try { if (typeof PAGE_HOOKS === 'undefined') return; Object.keys(PAGE_HOOKS).forEach(function (k) { var h = PAGE_HOOKS[k]; if (typeof h === 'string' && /^[A-Za-z_$][\w$]*$/.test(h)) keepWrap(h); }); } catch (e) {}
    ['go', 'showPage'].forEach(function (fn) { var f = window[fn]; if (typeof f === 'function' && !f.__navMark) { var g = function () { NAV = Date.now(); return f.apply(this, arguments); }; Object.keys(f).forEach(function (k) { g[k] = f[k]; }); g.__navMark = 1; window[fn] = g; try { if (fn === 'go') go = g; else showPage = g; } catch (e) {} } });
  }, 1500);

  /* ═════════════ 3 · screen size ═════════════ */
  var SIZES = [['auto', 'Auto — fit this screen'], ['90', '90 %'], ['100', '100 %'], ['110', '110 %'], ['120', '120 %'], ['135', '135 %'], ['150', '150 %']];
  function autoZoom() { var w = window.screen && screen.width ? Math.min(screen.width, window.outerWidth || screen.width) : innerWidth; w = Math.max(w, innerWidth); if (innerWidth < 900) return 1; return w >= 2400 ? 1.3 : w >= 1900 ? 1.2 : w >= 1600 ? 1.1 : w <= 1300 ? 0.95 : 1; }
  function cur() { return ls('tw_fit_' + who()) || ls('tw_fit_last') || 'auto'; }
  function apply() {
    var v = cur(), z = v === 'auto' ? autoZoom() : (+v || 100) / 100;
    if (innerWidth < 700 && v === 'auto') z = 1;
    var root = document.documentElement;
    if ('zoom' in root.style) root.style.zoom = z === 1 ? '' : String(z);
    root.style.setProperty('--tw-zoom', z);
    document.body && document.body.classList.toggle('tw-wide', innerWidth * z >= 1600);
    var b = $i('tw-fit'); if (b) b.title = 'Screen size: ' + (v === 'auto' ? 'Auto (' + Math.round(z * 100) + ' %)' : v + ' %');
  }
  window.twScreenFit = function () {
    var old = $i('tw-fit-pop'); if (old) { old.remove(); return; }
    var d = document.createElement('div'); d.id = 'tw-fit-pop'; d.className = 'tw-fit-pop';
    var v = cur();
    d.innerHTML = '<div class="tw-fit-h">🖥 Screen size <small>for this device</small></div>' + SIZES.map(function (s) { return '<button class="' + (s[0] === v ? 'on' : '') + '" data-v="' + s[0] + '">' + s[1] + (s[0] === 'auto' ? ' <small>(' + Math.round(autoZoom() * 100) + ' % here)</small>' : '') + '</button>'; }).join('') + '<div class="tw-fit-n">Bigger on large screens (16″ laptops, monitors). Smaller to see more at once. Saved for you on this device.</div>';
    d.addEventListener('click', function (e) { var b = e.target.closest('button[data-v]'); if (!b) return; ls('tw_fit_' + who(), b.getAttribute('data-v')); ls('tw_fit_last', b.getAttribute('data-v')); apply(); [].forEach.call(d.querySelectorAll('button'), function (x) { x.classList.toggle('on', x === b); }); });
    document.body.appendChild(d);
    setTimeout(function () { document.addEventListener('click', function off(e) { if (!d.contains(e.target) && e.target.id !== 'tw-fit' && !(e.target.closest && e.target.closest('#tw-fit'))) { d.remove(); document.removeEventListener('click', off); } }); }, 0);
  };
  function fitButton() {
    var t = $i('tw-dense') || $i('theme-toggle'); if (!t || $i('tw-fit')) return;
    var b = document.createElement('button'); b.id = 'tw-fit'; b.className = t.className; b.style.cssText = t.getAttribute('style') || '';
    b.innerHTML = '<span style="font-size:15px;line-height:1">🖥</span>'; b.onclick = function (e) { e.stopPropagation(); twScreenFit(); };
    t.insertAdjacentElement('afterend', b); apply();
  }
  function phoneItem() { var d = $i('tw-more-pop'); if (!d || d.querySelector('.tw-fit-mi')) return; var b = document.createElement('button'); b.className = 'tw-fit-mi'; b.innerHTML = '🖥 Screen size'; b.style.cssText = 'display:block;width:100%;text-align:left;border:0;background:transparent;padding:10px 14px;font-size:14px;cursor:pointer'; b.onclick = function (e) { e.stopPropagation(); twScreenFit(); }; d.appendChild(b); }
  var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(apply, 250); });
  var tries = 0, tb = setInterval(function () { fitButton(); if ($i('tw-fit') || ++tries > 60) clearInterval(tb); }, 1000);
  try { new MutationObserver(function () { if ($i('tw-more-pop')) phoneItem(); }).observe(document.body, { childList: true }); } catch (e) {}
  apply(); setTimeout(apply, 1500); setTimeout(apply, 6000);

  var st = document.createElement('style');
  st.textContent =
    /* vessel buttons on the alerts page keep their size and scroll sideways */
    '#tw-al-vbar>*{flex:none!important;white-space:nowrap}#tw-al-vbar{scrollbar-width:thin}'
    + '#tw-al-acts{display:none}@media(max-width:760px){#tw-fit{display:none!important}}'
    + '@media(max-width:760px){'
    + '#p-due .page-hdr>div:first-child>div:not(.page-hdr-title){display:none}'
    + '#p-due .page-hdr .btn:not(#tw-al-acts){display:none}#p-due.tw-al-open .page-hdr .btn:not(#tw-al-acts){display:inline-flex}'
    + '#tw-al-acts{display:inline-flex;gap:6px;align-items:center}#tw-al-acts b{background:#1877f2;color:#fff;border-radius:999px;padding:0 7px;font-size:11px}'
    + '#p-due .page-hdr select{flex:1 1 140px}'
    + '#p-due .tal-tiles{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:6px!important}#p-due .tal-tile{padding:7px 8px!important;min-height:0!important}#p-due .tal-tile b,#p-due .tal-tile .tal-n{font-size:20px!important}#p-due .tal-tile{font-size:11px!important;line-height:1.25}'
    + '#tw-al-vbar .btn{padding:6px 12px!important;font-size:13px!important}'
    + '}'
    + '.tw-fit-pop{position:fixed;top:64px;right:16px;z-index:10080;background:var(--bg1,#fff);border:1px solid var(--b1,#e5e7eb);border-radius:16px;box-shadow:0 16px 40px rgba(0,0,0,.18);padding:10px;width:260px;display:flex;flex-direction:column;gap:4px}'
    + '.tw-fit-h{font-weight:800;padding:2px 6px 6px}.tw-fit-h small{font-weight:500;color:var(--t3)}.tw-fit-pop button{border:1px solid transparent;background:transparent;text-align:left;padding:8px 10px;border-radius:10px;cursor:pointer;font-size:13.5px;color:inherit}.tw-fit-pop button:hover{background:var(--s2,#f1f5f9)}.tw-fit-pop button.on{background:#e7f0ff;border-color:#1877f2;font-weight:700}.tw-fit-pop small{color:var(--t3)}.tw-fit-n{font-size:11.5px;color:var(--t3);padding:6px 6px 2px}'
    + '[data-theme=dark] .tw-fit-pop{background:#111827;border-color:#1f2937}[data-theme=dark] .tw-fit-pop button.on{background:#1e3a8a}'
    /* big screens: use the width */
    + 'body.tw-wide .tal-tiles{grid-template-columns:repeat(8,minmax(0,1fr))!important}';
  document.head.appendChild(st);
})();
