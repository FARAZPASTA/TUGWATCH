/* ═══════════════════════════════════════════════════════════════════════
   TugWatch 9.99.36 — 🏢 Branding for the Master, + quicker pickers
   🏢 BRANDING (Master › 🎨 Customise › 🏢 Branding, or ⚙ next to the top-bar pins)
      • logo: 5 TugWatch designs ("On course" is the default since 9.99.55) or upload your own (PNG / JPG / SVG, made 256 px)
        → sidebar, sign-in screen and browser tab icon, for everyone
      • app name + line under it (sidebar, sign-in screen, browser tab)
      • sign-in screen welcome line
      Saved in masterConfig.branding (and kept on each device for the sign-in screen).
   🔎 SEARCHABLE LISTS — long drop-downs (15+ choices) turn into a type-to-search
      list when opened (Tom Select, github.com/orchidjs/tom-select, Apache-2.0);
      the normal drop-down is back as soon as you pick.
   📅 CALENDAR — on a computer, date boxes open one clear calendar
      (flatpickr, github.com/flatpickr/flatpickr, MIT); typing a date still works.
   Both load only the first time they are needed.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__twBrand) return; window.__twBrand = 1;
  var $i = function (id) { return document.getElementById(id); };
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function isM() { return window.CU && CU.role === 'master'; }
  /* four original TugWatch marks, 64×64 viewBox, white on a coloured tile */
  var LOGOS = {
    course: { name: 'On course', bg: 'linear-gradient(135deg,#1680B0,#1680B0)', svg: '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="none" stroke="#fff" stroke-width="2.6"></circle><path d="M32 5V11M32 53V59M5 32H11M53 32H59" stroke="#fff" stroke-width="2.6" stroke-linecap="round"></path><g transform="rotate(45 32 32)"><path d="M32 13C38 19 39 24 39 29V47Q39 51 35 51H29Q25 51 25 47V29C25 24 26 19 32 13Z" fill="#fff"></path><rect x="28.5" y="31" width="7" height="8" rx="1.5" fill="#1680B0"></rect></g></svg>' },
    tug: { name: 'Tug', bg: 'linear-gradient(135deg,#0ea5e9,#1e3a8a)', svg: '<svg viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 40h48l-6 9H15z" fill="rgba(255,255,255,.18)"/><path d="M20 40V30h16v10"/><path d="M26 30v-7h8v7"/><path d="M30 23v-6"/><path d="M38 40v-5h8l3 5"/><path d="M6 54c4 0 5-2 9-2s5 2 9 2 5-2 9-2 5 2 9 2 5-2 9-2 5 2 9 2"/></svg>' },
    anchor: { name: 'Anchor & radar', bg: 'linear-gradient(135deg,#14b8a6,#0f3d56)', svg: '<svg viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="15" r="5"/><path d="M32 20v32"/><path d="M22 28h20"/><path d="M14 40c2 8 9 12 18 12s16-4 18-12"/><path d="M14 40l-3 4M50 40l3 4"/><path d="M44 9a16 16 0 0 1 7 7" opacity=".7"/><path d="M47 4a22 22 0 0 1 10 10" opacity=".45"/></svg>' },
    wheel: { name: 'Helm', bg: 'linear-gradient(135deg,#6366f1,#1e1b4b)', svg: '<svg viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"><circle cx="32" cy="32" r="15"/><circle cx="32" cy="32" r="5" fill="rgba(255,255,255,.25)"/><path d="M32 6v12M32 46v12M6 32h12M46 32h12M13.6 13.6l8.5 8.5M41.9 41.9l8.5 8.5M50.4 13.6l-8.5 8.5M22.1 41.9l-8.5 8.5"/></svg>' },
    wave: { name: 'Bow wave', bg: 'linear-gradient(135deg,#f97316,#9a3412)', svg: '<svg viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10 38L32 12l22 26" fill="rgba(255,255,255,.16)"/><path d="M32 12v26"/><path d="M6 46c5 0 7-4 13-4s8 4 13 4 8-4 13-4 8 4 13 4"/><path d="M12 54c4 0 6-3 10-3s6 3 10 3 6-3 10-3 6 3 10 3" opacity=".6"/></svg>' }
  };
  function br() { var b = (window.DB && DB.masterConfig && DB.masterConfig.branding) || null; if (!b) { try { b = JSON.parse(localStorage.getItem('tw_brand') || 'null'); } catch (e) {} } b = b || {}; if (!b.logo && !b.logoImg) b = Object.assign({}, b, { logo: 'course' }); return b; }
  function saveBr(b) { DB.masterConfig = DB.masterConfig || {}; DB.masterConfig.branding = b; try { localStorage.setItem('tw_brand', JSON.stringify(b)); } catch (e) {} try { saveDB(); TWSync.syncNow(['masterConfig']); } catch (e) {} applied = ''; apply(); }

  /* ═════════ apply ═════════ */
  function tile(b, px) {
    if (b.logoImg) return '<img src="' + E(b.logoImg) + '" alt="" style="width:100%;height:100%;object-fit:contain;border-radius:inherit">';
    var L = LOGOS[b.logo]; return L ? '<div style="width:' + px + 'px;height:' + px + 'px">' + L.svg + '</div>' : null;
  }
  function favicon(b) {
    var L = LOGOS[b.logo], href = '';
    if (b.logoImg) href = b.logoImg;
    else if (L) { var g = L.bg.match(/#[0-9a-f]{6}/gi) || ['#2563eb', '#1e3a8a']; href = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + g[0] + '"/><stop offset="1" stop-color="' + (g[1] || g[0]) + '"/></linearGradient></defs><rect width="64" height="64" rx="14" fill="url(#g)"/>' + L.svg.replace(/^<svg[^>]*>/, '<g>').replace(/<\/svg>$/, '</g>') + '</svg>'); }
    if (!href) return;
    [].forEach.call(document.querySelectorAll('link[rel~="icon"]'), function (l) { if (l.href !== href) l.href = href; });
  }
  var applied = '';
  function apply() {
    var b = br(), sig = JSON.stringify(b); if (sig === applied && document.querySelector('.logo-mark[data-tw-brand]')) return; applied = sig;
    var mk = document.querySelector('#sidebar .logo-mark, .logo-wrap .logo-mark'), t = tile(b, 22), L = LOGOS[b.logo];
    if (mk) { if (t) { mk.innerHTML = t; mk.style.setProperty('background', b.logoImg ? '#fff' : L.bg, 'important'); mk.setAttribute('data-tw-brand', '1'); } }
    var lt = document.querySelector('#login-screen .login-card-title'), lb = lt && lt.previousElementSibling;
    if (lb && t) { lb.innerHTML = tile(b, 40); lb.classList.add('tw-lg-login'); lb.style.setProperty('background', b.logoImg ? '#fff' : L.bg, 'important'); }
    var nm = b.appName && String(b.appName).trim();
    if (nm) { var n1 = document.querySelector('.logo-name'); if (n1 && n1.textContent !== nm) n1.textContent = nm; if (lt && lt.textContent !== nm) lt.textContent = nm; if (document.title.indexOf(nm) !== 0) document.title = nm + ' — ' + (b.tabLine || 'Marine Fleet Operations'); }
    if (b.welcome) { var w = $i('tw-login-welcome'); if (!w && lt) { w = document.createElement('div'); w.id = 'tw-login-welcome'; w.style.cssText = 'font-size:13px;color:#475569;margin-top:4px;max-width:320px'; lt.insertAdjacentElement('afterend', w); } if (w && w.textContent !== b.welcome) w.textContent = b.welcome; }
    favicon(b);
  }
  try { TWUI.ensure('tw-brand', apply); } catch (e) { setInterval(apply, 2000); }
  setTimeout(apply, 300);

  /* ═════════ 🏢 Branding window ═════════ */
  function shrink(file, cb) {
    if (/svg/.test(file.type)) { var r0 = new FileReader(); r0.onload = function () { cb(r0.result.length < 300000 ? r0.result : null); }; r0.readAsDataURL(file); return; }
    var img = new Image(), u = URL.createObjectURL(file);
    img.onload = function () { var s = Math.min(1, 256 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); cb(c.toDataURL('image/png')); };
    img.onerror = function () { cb(null); }; img.src = u;
  }
  window.twBranding = function () {
    if (!isM()) { try { toast('Master only', 'var(--warn)'); } catch (e) {} return; }
    var b = JSON.parse(JSON.stringify(br())), secs = [].map.call(document.querySelectorAll('#sidebar .nav-section'), function (s) { return s.getAttribute('data-tw-orig-sec') || s.textContent.trim(); }).filter(function (x, i, a) { return x && a.indexOf(x) === i; });
    var draw = function () {
      return '<div style="font-weight:800;margin-bottom:6px">Logo</div><div class="tw-br-logos">'
        + Object.keys(LOGOS).map(function (k) { var L = LOGOS[k]; return '<button type="button" class="tw-br-l' + (!b.logoImg && b.logo === k ? ' on' : '') + '" data-lg="' + k + '"><span style="background:' + L.bg + '"><i>' + L.svg + '</i></span><b>' + E(L.name) + '</b></button>'; }).join('')
        + '<label class="tw-br-l' + (b.logoImg ? ' on' : '') + '" style="cursor:pointer"><span style="background:' + (b.logoImg ? '#fff' : '#e2e8f0') + '">' + (b.logoImg ? '<img src="' + E(b.logoImg) + '" style="width:100%;height:100%;object-fit:contain">' : '<i style="font-size:26px;display:flex;align-items:center;justify-content:center">⬆️</i>') + '</span><b>Your own</b><input type="file" id="tw-br-up" accept="image/png,image/jpeg,image/svg+xml,image/webp" style="display:none"></label>'
        + '<button type="button" class="tw-br-l' + (!b.logo && !b.logoImg ? ' on' : '') + '" data-lg=""><span style="background:#2563eb;color:#fff;font-size:22px;display:flex;align-items:center;justify-content:center">🔒</span><b>Original</b></button></div>'
        + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px"><div class="fg"><label class="fl">App name</label><input class="fi" id="tw-br-name" value="' + E(b.appName || '') + '" placeholder="TugWatch" data-nocaps></div><div class="fg"><label class="fl">Browser tab line</label><input class="fi" id="tw-br-tab" value="' + E(b.tabLine || '') + '" placeholder="Marine Fleet Operations" data-nocaps></div></div>'
        + '<div class="fg"><label class="fl">Sign-in screen welcome line</label><input class="fi" id="tw-br-wel" value="' + E(b.welcome || '') + '" placeholder="e.g. Welcome aboard — Saarvin fleet operations" data-nocaps></div>'
        + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px"><button class="btn btn-primary" id="tw-br-save">💾 Save for everyone</button></div>'
        + '<div style="font-size:12px;color:var(--t3);margin-top:8px">Menu names, icons and order, groups, form fields, table columns, drop-down choices and any wording: <a href="#" onclick="var b=document.getElementById(\'tw-br\');if(b)b.remove();if(window.twCzHub)twCzHub();return false">🛠 Customise everything</a>. Colours and dashboard: 🎨 Customise.</div>';
    };
    var o = window.__twBox('tw-br', '🏢 Branding', 'Logo, name and words everyone sees', draw(), 720), bx = o.querySelector('.tw-bx');
    var wire = function () {
      [].forEach.call(bx.querySelectorAll('[data-lg]'), function (x) { x.onclick = function () { b.logo = x.getAttribute('data-lg'); delete b.logoImg; keep(); bx.innerHTML = draw(); wire(); }; });
      var up = $i('tw-br-up'); if (up) up.onchange = function () { var f = up.files && up.files[0]; if (!f) return; shrink(f, function (d) { if (!d) { try { toast('That picture could not be used — try a PNG under 300 KB', 'var(--warn)'); } catch (e) {} return; } keep(); b.logoImg = d; bx.innerHTML = draw(); wire(); }); };
      $i('tw-br-save').onclick = function () { keep(); saveBr(b); o.remove(); try { toast('🏢 Branding saved for everyone', 'var(--ok)'); audit('🏢 Branding changed', 'var(--accent)'); } catch (e) {} };
    };
    var keep = function () { var g = function (id) { var e = $i(id); return e ? e.value.trim() : ''; }; b.appName = g('tw-br-name') || b.appName || ''; b.tabLine = g('tw-br-tab'); b.welcome = g('tw-br-wel'); };
    wire();
  };
  /* reach it: a button in Customise tabs and next to the top-bar pins */
  setInterval(function () {
    if (!isM()) return;
    var tabs = document.querySelector('#tw-cz .tw-cz-tabs'); if (tabs && !tabs.querySelector('.tw-br-tab')) { var t = document.createElement('button'); t.className = 'tw-cz-tab tw-br-tab'; t.textContent = '🏢 Branding'; t.onclick = window.twBranding; tabs.appendChild(t); }
    var cfg = document.querySelector('#tw-pins .tw-pin-cfg'); if (cfg && !cfg.__br) { cfg.__br = 1; cfg.title += ' · right-click: Branding'; cfg.oncontextmenu = function (e) { e.preventDefault(); window.twBranding(); }; }
  }, 1500);

  /* ═════════ lazy libraries ═════════ */
  var LOADED = {};
  function need(js, css, cb) {
    if (LOADED[js] === true) return cb();
    if (LOADED[js]) return LOADED[js].push(cb);
    LOADED[js] = [cb];
    if (css) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = css; document.head.appendChild(l); }
    var s = document.createElement('script'); s.src = js; s.onload = function () { var q = LOADED[js]; LOADED[js] = true; q.forEach(function (f) { try { f(); } catch (e) { console.warn(e); } }); }; s.onerror = function () { LOADED[js] = false; }; document.head.appendChild(s);
  }
  function fine() { return window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches; }
  function libsOn() { var c = (window.DB && DB.masterConfig) || {}; return c.pickers !== false; }

  /* 🔎 long drop-downs → search while open */
  document.addEventListener('mousedown', function (e) {
    var s = e.target; if (!libsOn() || !fine() || !s || s.tagName !== 'SELECT' || s.multiple || s.disabled || s.options.length < 15 || s.tomselect || s.closest('.tw-cz,#tw-pins') || s.hasAttribute('data-native')) return;
    e.preventDefault();
    need('vendor/tom-select.complete.min.js', 'vendor/tom-select.min.css', function () {
      if (s.tomselect || typeof TomSelect !== 'function') return;
      var before = s.value, ts;
      try {
        ts = new TomSelect(s, { maxOptions: 400, allowEmptyOption: true, openOnFocus: true, dropdownParent: 'body', placeholder: 'Type to search…', render: { no_results: function () { return '<div class="no-results">Nothing matches</div>'; } },
          onDropdownClose: function () { setTimeout(function () { var v = s.value; try { ts.destroy(); } catch (x) {} s.value = v; if (v !== before) { s.dispatchEvent(new Event('change', { bubbles: true })); s.dispatchEvent(new Event('input', { bubbles: true })); } }, 0); } });
        ts.focus(); ts.open();
      } catch (x) { try { ts && ts.destroy(); } catch (y) {} }
    });
  }, true);

  /* 📅 date boxes → one clear calendar (computers only) */
  document.addEventListener('mousedown', function (e) {
    var d = e.target; if (!libsOn() || !fine() || !d || d.tagName !== 'INPUT' || d.type !== 'date' || d.disabled || d.readOnly || d._flatpickr || d.hasAttribute('data-native')) return;
    /* only a click on the calendar icon area opens our calendar; clicks on the day/month/year still let you type */
    var r = d.getBoundingClientRect(); if (e.clientX < r.right - 34) return;
    e.preventDefault();
    need('vendor/flatpickr.min.js', 'vendor/flatpickr.min.css', function () {
      if (typeof flatpickr !== 'function') return;
      var fp = flatpickr(d, { defaultDate: d.value || null, dateFormat: 'Y-m-d', allowInput: true, clickOpens: false, disableMobile: true, locale: { firstDayOfWeek: 1 },
        onChange: function (sel, str) { if (str && d.value !== str) { d.value = str; } },
        onClose: function () { setTimeout(function () { var v = d.value; try { fp.destroy(); } catch (x) {} d.type = 'date'; d.value = v; d.dispatchEvent(new Event('input', { bubbles: true })); d.dispatchEvent(new Event('change', { bubbles: true })); }, 0); } });
      fp.open();
    });
  }, true);

  var st = document.createElement('style'); st.id = 'tw-brand-css';
  st.textContent = '.tw-br-logos{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}.tw-br-l{display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 6px;border:2px solid var(--b1,#e2e8f0);border-radius:14px;background:var(--s1,#fff);cursor:pointer;font-size:12px}.tw-br-l span{width:54px;height:54px;border-radius:14px;display:block;overflow:hidden;box-shadow:0 6px 14px rgba(15,23,42,.15)}.tw-br-l span i{display:block;width:36px;height:36px;margin:9px}.tw-br-l svg,.logo-mark[data-tw-brand] svg,#login-screen svg.tw-lg{width:100%;height:100%;display:block}.tw-br-l.on{border-color:var(--accent,#2563eb);background:color-mix(in srgb,var(--accent,#2563eb) 8%,var(--s1,#fff))}.tw-br-l:hover{transform:translateY(-1px)}'
    + '.logo-mark[data-tw-brand]{display:flex;align-items:center;justify-content:center;overflow:hidden}.tw-br-l span i svg,.tw-br-l span i svg *,.logo-mark[data-tw-brand] svg,.logo-mark[data-tw-brand] svg *,.tw-lg-login svg,.tw-lg-login svg *{stroke:#fff!important}'
    + '.ts-dropdown{z-index:2147482000!important;border-radius:12px!important;box-shadow:0 18px 40px -10px rgba(15,23,42,.3)!important}.ts-wrapper .ts-control{border-radius:12px!important;min-height:44px}'
    + '.flatpickr-calendar{z-index:2147482000!important;border-radius:14px!important;box-shadow:0 18px 40px -10px rgba(15,23,42,.3)!important}.flatpickr-day.selected{background:var(--accent,#2563eb)!important;border-color:var(--accent,#2563eb)!important}';
  (document.head || document.documentElement).appendChild(st);
})();
