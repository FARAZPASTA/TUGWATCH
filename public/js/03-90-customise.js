/* ═══════════════════════════════════════════════════════════════════════
   9.72 — 🎨 Customise (everyone, no commands) + ⚡ Jump anywhere (Ctrl K)
   • Look: light / dark / auto, accent colour, text size, compact or roomy,
     rounded or square corners, font, animations on/off.
   • Menu: ⭐ favourites on top, hide what you never use, rename items,
     page that opens after sign-in.
   • Dashboard: show / hide / move each block.
   • Saved per person and follows them to every device. The Master can
     make his look + menu the default for everyone.
   • Ctrl K (⌘K on Mac) or the ⚡ button: type a few letters of any page,
     vessel, crew member, company or action and press Enter.
   • A light polish everywhere: smoother cards, buttons, pop-ups, focus.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function me() { return String((window.CU && CU.username) || '').toUpperCase(); }
  function isMaster() { return !!(window.CU && CU.role === 'master'); }
  function jget(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  var LOOK = ['style', 'theme', 'accent', 'size', 'density', 'corners', 'font', 'motion'];
  var ACCENTS = [['#1877f2', 'Blue'], ['#0e7490', 'Ocean'], ['#0f766e', 'Teal'], ['#15803d', 'Green'], ['#7c3aed', 'Violet'], ['#c2410c', 'Orange'], ['#be123c', 'Ruby'], ['#334155', 'Slate']];
  var FONTS = { def: '', system: "system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif", serif: "Georgia,'Times New Roman',serif" };

  /* ───────────── prefs ───────────── */
  function companyDef() { return (window.DB && DB.masterConfig && DB.masterConfig.uiDefault) || {}; }
  function mine() { return jget('tw_ui_' + (me() || '_'), null) || {}; }
  function prefs() { var d = companyDef(), m = mine(), p = {}; Object.keys(d).forEach(function (k) { p[k] = d[k]; }); Object.keys(m).forEach(function (k) { p[k] = m[k]; }); p.fav = m.fav || []; p.hide = m.hide || d.hide || []; p.rename = Object.assign({}, d.rename || {}, m.rename || {}); p.dash = m.dash || d.dash || { order: [], hide: [] }; return p; }
  var saveT = null;
  function savePrefs(m) {
    m.at = Date.now(); jset('tw_ui_' + (me() || '_'), m); jset('tw_ui_last', pick(prefs(), LOOK));
    clearTimeout(saveT); saveT = setTimeout(function () { try { if (me() && typeof FB_DB !== 'undefined' && FB_DB) FB_DB.ref('tugwatch/uiPrefs/' + me()).set(JSON.parse(JSON.stringify(m))).catch(function () {}); } catch (e) {} }, 800);
  }
  function pick(o, keys) { var r = {}; keys.forEach(function (k) { if (o[k] !== undefined) r[k] = o[k]; }); return r; }
  function setP(k, v) { var m = mine(); if (v === undefined || v === null || v === '') delete m[k]; else m[k] = v; savePrefs(m); applyAll(); }
  var cloudDone = '';
  function pullCloud() {
    if (!me() || cloudDone === me() || typeof FB_DB === 'undefined' || !FB_DB) return; cloudDone = me();
    try { FB_DB.ref('tugwatch/uiPrefs/' + me()).once('value').then(function (s) { var v = s.val(); if (v && (+v.at || 0) > (+mine().at || 0)) { jset('tw_ui_' + me(), v); applyAll(); } }, function () {}); } catch (e) {}
  }

  /* ───────────── look ───────────── */
  function hexRgb(h) { h = String(h || '').replace('#', ''); if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join(''); var n = parseInt(h, 16); return isNaN(n) ? null : [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function shade(h, f) { var c = hexRgb(h); if (!c) return h; return '#' + c.map(function (x) { return Math.max(0, Math.min(255, Math.round(x * f))).toString(16).padStart(2, '0'); }).join(''); }
  function applyLook(p) {
    var b = document.body; if (!b) return; var R2 = [document.documentElement.style, b.style];
    var r = { setProperty: function (k, v, i) { R2.forEach(function (x) { x.setProperty(k, v, i); }); }, removeProperty: function (k) { R2.forEach(function (x) { x.removeProperty(k); }); } };
    if (p.theme && typeof applyTheme === 'function') {
      var want = p.theme === 'auto' ? ((window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light') : p.theme;
      var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      if (want !== cur) applyTheme(want, true);
      if (p.theme === 'auto') { try { localStorage.removeItem('tw_theme'); } catch (e) {} }
    }
    if (p.accent && hexRgb(p.accent)) {
      var c = hexRgb(p.accent).join(',');
      r.setProperty('--accent', p.accent, 'important'); r.setProperty('--accent-d', shade(p.accent, 0.88), 'important');
      r.setProperty('--accent-dim', 'rgba(' + c + ',.12)', 'important'); r.setProperty('--accent-glow', 'rgba(' + c + ',.06)', 'important');
    } else ['--accent', '--accent-d', '--accent-dim', '--accent-glow'].forEach(function (v) { r.removeProperty(v); });
    var z = +p.size || 1; b.style.zoom = z === 1 ? '' : String(z);
    b.classList.toggle('tw-compact', p.density === 'compact');
    b.classList.toggle('tw-roomy', p.density === 'roomy');
    b.classList.toggle('tw-square', p.corners === 'square');
    b.classList.toggle('tw-nomotion', p.motion === 'off');
    if (FONTS[p.font]) r.setProperty('--ff', FONTS[p.font], 'important'); else r.removeProperty('--ff');
  }

  /* ───────────── menu ───────────── */
  function navItems() { return [].slice.call(document.querySelectorAll('#sidebar .nav-item[data-page]:not(.tw-fav-clone)')); }
  function holder(n) {
    var t = [].filter.call(n.childNodes, function (x) { return x.nodeType === 3 && x.textContent.trim(); })[0]; if (t) return t;
    var sp = [].filter.call(n.children, function (x) { return x.tagName === 'SPAN' && !x.classList.contains('nav-badge') && !/^nb-/.test(x.id || '') && x.textContent.trim(); })[0];
    return sp || null;
  }
  function labelOf(n) { if (!n.dataset.twOrig) { var h = holder(n); n.dataset.twOrig = (h ? h.textContent : n.textContent.replace(/\d+\s*$/, '')).replace(/\s+/g, ' ').trim(); } return n.dataset.twOrig; }
  function setLabel(n, txt) {
    var orig = labelOf(n); if (txt === orig && !n.dataset.twRen) return;
    var h = holder(n); if (!h) return;
    if (h.textContent.replace(/\s+/g, ' ').trim() !== txt) h.textContent = (h.nodeType === 3 ? ' ' : '') + txt;
    if (txt === orig) delete n.dataset.twRen; else n.dataset.twRen = '1';
  }
  function applyMenu(p) {
    var items = navItems(); if (!items.length) return;
    items.forEach(function (n) {
      var pg = n.getAttribute('data-page');
      n.classList.toggle('tw-c-hide', p.hide.indexOf(pg) >= 0 && pg !== 'dashboard');
      setLabel(n, p.rename[pg] || labelOf(n));
    });
    /* sections with nothing visible */
    [].forEach.call(document.querySelectorAll('#sidebar .nav-section'), function (s) {
      if (s.id === 'tw-fav-sec') return;
      var any = false, x = s.nextElementSibling;
      while (x && !x.classList.contains('nav-section')) { if (x.classList.contains('nav-item') && !x.classList.contains('tw-c-hide') && x.style.display !== 'none') { any = true; break; } x = x.nextElementSibling; }
      s.classList.toggle('tw-c-hide', !any);
    });
    /* favourites */
    var sec = $i('tw-fav-sec'), first = document.querySelector('#sidebar .nav-section');
    var favs = p.fav.filter(function (pg) { return items.some(function (n) { return n.getAttribute('data-page') === pg; }); });
    var sig = favs.join('|') + '#' + favs.map(function (pg) { return p.rename[pg] || ''; }).join('|');
    if (!favs.length) { if (sec) sec.remove(); [].forEach.call(document.querySelectorAll('.tw-fav-clone'), function (c) { c.remove(); }); return; }
    if (!first) return;
    if (!sec) { sec = document.createElement('div'); sec.id = 'tw-fav-sec'; sec.className = 'nav-section'; sec.textContent = '⭐ Favourites'; first.parentNode.insertBefore(sec, first); }
    if (sec.dataset.sig === sig && document.querySelectorAll('.tw-fav-clone').length === favs.length) { markActive(); return; }
    sec.dataset.sig = sig;
    [].forEach.call(document.querySelectorAll('.tw-fav-clone'), function (c) { c.remove(); });
    var after = sec;
    favs.forEach(function (pg) {
      var o = items.filter(function (n) { return n.getAttribute('data-page') === pg; })[0];
      var c = o.cloneNode(true); c.classList.add('tw-fav-clone'); c.classList.remove('tw-c-hide', 'active', 'on'); c.removeAttribute('id'); c.setAttribute('data-page', pg); c.style.display = '';
      [].forEach.call(c.querySelectorAll('[id]'), function (x) { x.removeAttribute('id'); });
      c.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); o.click(); setTimeout(markActive, 50); }, true);
      after.parentNode.insertBefore(c, after.nextSibling); after = c;
    });
    markActive();
  }
  function markActive() { var on = document.querySelector('.page.on'), pg = on ? on.id.replace(/^p-/, '') : ''; [].forEach.call(document.querySelectorAll('.tw-fav-clone'), function (c) { c.classList.toggle('on', c.getAttribute('data-page') === pg); }); }

  /* ───────────── dashboard ───────────── */
  function dashBlocks() {
    var d = $i('p-dashboard'); if (!d) return [];
    return [].slice.call(d.children).filter(function (c) { return c.tagName !== 'BUTTON' && c.tagName !== 'SCRIPT' && c.tagName !== 'STYLE' && !/dash-edit-btn|tw-cp-strip|tw-crx-strip/.test(c.id) && !/Customise/i.test((c.innerText || '').slice(0, 40)); }).map(function (c) {
      var t = (c.innerText || '').trim().split('\n')[0].replace(/\(\d+\)|\d+$/g, '').trim().slice(0, 50);
      var key = c.id || ('t:' + t.replace(/[^A-Za-z ]/g, '').trim().toLowerCase());
      return { el: c, key: key, label: t || c.id || 'Block' };
    }).filter(function (b) { return b.key !== 't:'; });
  }
  window.__twCzApi = { mine: function () { return mine(); }, savePrefs: function (m) { return savePrefs(m); }, applyAll: function () { try { applyAll(); } catch (e) {} }, dashBlocks: function () { return dashBlocks(); } };   /* 9.99.39: for drag-to-arrange */
  function applyDash(p) {
    var d = $i('p-dashboard'); if (!d) return;
    var dd = p.dash || {}, ord = dd.order || [], hid = dd.hide || [];
    var blocks = dashBlocks();
    blocks.forEach(function (b) { b.el.classList.toggle('tw-c-hide', hid.indexOf(b.key) >= 0); var i = ord.indexOf(b.key); b.el.style.order = ord.length ? (i >= 0 ? i : 500) : ''; });
    d.classList.toggle('tw-dord', ord.length > 0);
    [].forEach.call(d.querySelectorAll(':scope > button, #dash-edit-btn'), function (x) { x.style.order = 999; });
  }

  function applyAll() { var p = prefs(); try { if (window.twX27Apply) twX27Apply(); } catch (e) {} try { applyLook(p); } catch (e) {} try { applyMenu(p); } catch (e) {} try { applyDash(p); } catch (e) {} }
  window.twUiApply = applyAll;

  /* early: last look before sign-in (no flash) */
  (function () { var last = jget('tw_ui_last', null); if (last) { var go = function () { try { applyLook(last); } catch (e) {} }; if (document.body) go(); else document.addEventListener('DOMContentLoaded', go); } })();

  var lastU = null, startDone = '';
  setInterval(function () {
    if (window.CU && me() !== lastU) { lastU = me(); pullCloud(); applyAll(); }
    if (!window.CU) return;
    try { applyMenu(prefs()); } catch (e) {}
    var d = $i('p-dashboard'); if (d && d.classList.contains('on')) try { applyDash(prefs()); } catch (e) {}
    var p = prefs();
    if (p.start && startDone !== me() && typeof showPage === 'function') { startDone = me(); var on = document.querySelector('.page.on'); if ((!on || on.id === 'p-dashboard') && (typeof canAccessPage !== 'function' || canAccessPage(p.start))) try { showPage(p.start); } catch (e) {} }
    if (!p.start) startDone = me();
    ensureButtons();
  }, 1500);
  document.addEventListener('tw:loggedin', function () { setTimeout(applyAll, 400); });

  /* ───────────── top bar buttons ───────────── */
  function ensureButtons() {
    var t = $i('theme-toggle'); if (!t || $i('tw-cz-btn')) return;
    var mk = function (id, html, title, fn) { var b = document.createElement('button'); b.id = id; b.type = 'button'; b.className = 'tw-tb-btn'; b.title = title; b.innerHTML = html; b.onclick = fn; return b; };
    /* 9.99.22: the one search box of the top bar (the old search field is hidden) */
    var sb = mk('tw-jump-btn', '<span class="tw-sb-i">🔍</span><span class="tw-sb-t">Search pages, boats, records…</span><span class="tw-tb-k">' + (/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K') + '</span>', 'Search pages, boats, crew, records and actions', function () { twJump(); });
    var gw = $i('global-search-wrap'); if (gw && gw.parentNode) gw.parentNode.insertBefore(sb, gw); else t.parentNode.insertBefore(sb, t);
    t.parentNode.insertBefore(mk('tw-cz-btn', '🎨', 'Customise — colours, text size, menu, dashboard', function () { twCustomise(); }), t);
  }
  /* old dashboard "Customise" buttons open the new panel */
  window.openDashConfig = function () { twCustomise('dash'); };
  try { openDashConfig = window.openDashConfig; } catch (e) {}

  /* ───────────── the panel ───────────── */
  var TAB = 'look';
  window.twCustomise = function (tab) {
    if (tab) TAB = tab;
    var o = $i('tw-cz'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'tw-cz';
    o.innerHTML = '<div class="tw-cz-box" role="dialog" aria-label="Customise"><div class="tw-cz-hd"><div><div style="font-size:18px;font-weight:800">🎨 Customise</div><div style="font-size:12px;color:var(--t3)">Changes show at once and follow you to every device.</div></div><button class="btn btn-ghost btn-sm" id="cz-x" title="Close">✕</button></div>'
      + '<div class="tw-cz-tabs">' + [['look', '🎨 Look'], ['menu', '📋 Menu'], ['dash', '🏠 Dashboard'], ['keys', '⚡ Shortcuts']].map(function (t) { return '<button class="tw-cz-tab' + (TAB === t[0] ? ' on' : '') + '" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div><div class="tw-cz-body" id="cz-body"></div>'
      + '<div class="tw-cz-ft"><button class="btn btn-ghost btn-sm" id="cz-reset">↺ Reset to default</button>' + (isMaster() ? '<button class="btn btn-outline btn-sm" id="cz-all" title="Everyone without their own choice gets this look and menu">👥 Make my look the default for everyone</button>' : '') + '<button class="btn btn-primary btn-sm" id="cz-done">Done</button></div></div>';
    document.body.appendChild(o);
    o.addEventListener('mousedown', function (e) { if (e.target === o) o.remove(); });
    $i('cz-x').onclick = $i('cz-done').onclick = function () { o.remove(); };
    [].forEach.call(o.querySelectorAll('.tw-cz-tab'), function (b) { b.onclick = function () { TAB = b.getAttribute('data-t'); [].forEach.call(o.querySelectorAll('.tw-cz-tab'), function (x) { x.classList.toggle('on', x === b); }); draw(); }; });
    $i('cz-reset').onclick = function () {
      var what = TAB === 'menu' ? 'menu (favourites, hidden items, names)' : TAB === 'dash' ? 'dashboard layout' : 'look (colours, size, corners, font)';
      if (!confirm('Reset your ' + what + ' to the default?')) return;
      var m = mine(); if (TAB === 'menu') { delete m.fav; delete m.hide; delete m.rename; delete m.start; } else if (TAB === 'dash') delete m.dash; else LOOK.forEach(function (k) { delete m[k]; });
      savePrefs(m); applyAll(); draw();
    };
    if ($i('cz-all')) $i('cz-all').onclick = function () {
      if (!confirm('Make your current look and menu (hidden items, names, dashboard) the default for all users?\nPeople who changed their own settings keep theirs.')) return;
      var p = prefs(); DB.masterConfig = DB.masterConfig || {}; DB.masterConfig.uiDefault = Object.assign(pick(p, LOOK), { hide: p.hide, rename: p.rename, dash: p.dash, by: window.CU ? CU.name : '', at: Date.now() });
      saveDB(); try { audit('Default look & menu set for everyone', 'var(--accent)'); } catch (e) {} toast('✅ Default saved for everyone', 'var(--ok)');
    };
    draw();
  };
  function seg(key, opts, cur) { return '<div class="tw-cz-seg" data-k="' + key + '">' + opts.map(function (x) { return '<button data-v="' + E(x[0]) + '"' + (String(cur) === String(x[0]) ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>'; }
  function row(label, html, hint) { return '<div class="tw-cz-row"><div class="tw-cz-l">' + label + (hint ? '<div class="tw-cz-h">' + hint + '</div>' : '') + '</div><div class="tw-cz-c">' + html + '</div></div>'; }
  function draw() {
    var b = $i('cz-body'); if (!b) return; var p = prefs();
    if (TAB === 'look') {
      var acc = p.accent || '';
      b.innerHTML = row('Style', seg('style', [['', '✨ 2027'], ['classic', 'Classic']], p.style || ''), 'The new look, or the old one')
        + row('Theme', seg('theme', [['light', '☀️ Light'], ['dark', '🌙 Dark'], ['auto', '🖥 Auto']], p.theme || (document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light')), 'Auto follows your phone / computer')
        + row('Accent colour', '<div class="tw-cz-sw">' + ACCENTS.map(function (a) { return '<button class="' + (acc.toLowerCase() === a[0] ? 'on' : '') + '" data-acc="' + a[0] + '" title="' + a[1] + '" style="background:' + a[0] + '"></button>'; }).join('') + '<label class="tw-cz-cust" title="Any colour"><input type="color" id="cz-acc" value="' + E(acc || '#1877f2') + '">🎨</label>' + (acc ? '<button class="btn btn-ghost btn-sm" data-acc="">Default</button>' : '') + '</div>', 'Buttons, links and highlights')
        + row('Text size', seg('size', [['0.9', 'A−'], ['1', 'A'], ['1.1', 'A+'], ['1.2', 'A++'], ['1.3', 'A+++']], p.size || 1), 'Bigger is easier on the phone and on the boat')
        + row('Spacing', seg('density', [['compact', 'Compact'], ['', 'Normal'], ['roomy', 'Roomy']], p.density || ''), 'Compact fits more rows on screen')
        + row('Corners', seg('corners', [['', '◯ Rounded'], ['square', '▢ Square']], p.corners || ''))
        + row('Font', seg('font', [['', 'Default'], ['system', 'System'], ['serif', 'Serif']], p.font || ''))
        + row('Animations', seg('motion', [['', 'On'], ['off', 'Off']], p.motion || ''), 'Off = faster on old phones')
        + '<div class="tw-cz-prev"><div style="font-weight:800;margin-bottom:6px">Preview</div><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button class="btn btn-primary btn-sm">Primary</button><button class="btn btn-outline btn-sm">Outline</button><span class="chip chip-ok">OK</span><span class="chip chip-warn">Due soon</span><input class="fi" style="max-width:180px" placeholder="Type here…"></div></div>';
      [].forEach.call(b.querySelectorAll('.tw-cz-seg'), function (s) { [].forEach.call(s.querySelectorAll('button'), function (x) { x.onclick = function () { var k = s.getAttribute('data-k'), v = x.getAttribute('data-v'); setP(k, k === 'size' ? (+v === 1 ? '' : +v) : v); if (k === 'theme' && v !== 'auto') { try { localStorage.setItem('tw_theme', v); } catch (e) {} } draw(); }; }); });
      [].forEach.call(b.querySelectorAll('[data-acc]'), function (x) { x.onclick = function () { setP('accent', x.getAttribute('data-acc')); draw(); }; });
      $i('cz-acc').oninput = function () { var m = mine(); m.accent = this.value; jset('tw_ui_' + (me() || '_'), m); applyLook(prefs()); };
      $i('cz-acc').onchange = function () { setP('accent', this.value); draw(); };
    } else if (TAB === 'menu') {
      var items = navItems(), secs = [], cur = null, n0;
      [].forEach.call(document.querySelectorAll('#sidebar .nav-section, #sidebar .nav-item[data-page]:not(.tw-fav-clone)'), function (n) { if (n.id === 'tw-fav-sec') return; if (n.classList.contains('nav-section')) { cur = { name: n.textContent.trim(), items: [] }; secs.push(cur); return; } if (!cur) { cur = { name: 'Main', items: [] }; secs.push(cur); } var pg = n.getAttribute('data-page'); if (n.style.display === 'none' && !n.classList.contains('tw-c-hide')) return; if (typeof canAccessPage === 'function' && window.CU && CU.role !== 'master') { try { if (!canAccessPage(pg)) return; } catch (e) {} } if (!cur.items.some(function (x) { return x.pg === pg; })) cur.items.push({ pg: pg, n: n }); });
      var pages = []; secs.forEach(function (s) { s.items.forEach(function (x) { pages.push(x); }); });
      b.innerHTML = '<div class="tw-cz-h" style="margin-bottom:8px">⭐ puts a page at the top of the menu · 👁 hides it (you can still reach it with ⚡) · type a new name to rename it.</div>'
        + row('Open after sign-in', '<select class="fi" id="cz-start" style="max-width:260px"><option value="">Dashboard</option>' + pages.map(function (x) { return '<option value="' + E(x.pg) + '"' + (p.start === x.pg ? ' selected' : '') + '>' + E(p.rename[x.pg] || labelOf(x.n)) + '</option>'; }).join('') + '</select>')
        + (p.fav.length ? '<div class="tw-cz-sec">⭐ Favourites — order</div>' + p.fav.map(function (pg, i) { var x = pages.filter(function (y) { return y.pg === pg; })[0]; if (!x) return ''; return '<div class="tw-cz-mi"><span style="flex:1;font-weight:700">' + E(p.rename[pg] || labelOf(x.n)) + '</span><button class="btn btn-ghost btn-sm" data-up="' + i + '"' + (i ? '' : ' disabled') + '>↑</button><button class="btn btn-ghost btn-sm" data-dn="' + i + '"' + (i < p.fav.length - 1 ? '' : ' disabled') + '>↓</button></div>'; }).join('') : '')
        + '<input class="fi" id="cz-mq" placeholder="🔍 Find a menu item…" style="margin:10px 0 4px" data-nocaps autocomplete="off">'
        + secs.filter(function (s) { return s.items.length; }).map(function (s) { return '<div class="tw-cz-sec">' + E(s.name) + '</div>' + s.items.map(function (x) { var f = p.fav.indexOf(x.pg) >= 0, h = p.hide.indexOf(x.pg) >= 0, orig = labelOf(x.n); return '<div class="tw-cz-mi' + (h ? ' off' : '') + '" data-q="' + E((orig + ' ' + (p.rename[x.pg] || '')).toLowerCase()) + '"><button class="tw-cz-ic' + (f ? ' on' : '') + '" data-fav="' + E(x.pg) + '" title="Favourite">' + (f ? '⭐' : '☆') + '</button><button class="tw-cz-ic" data-hide="' + E(x.pg) + '" title="' + (h ? 'Show' : 'Hide') + '"' + (x.pg === 'dashboard' ? ' disabled' : '') + '>' + (h ? '🙈' : '👁') + '</button><input class="fi" data-ren="' + E(x.pg) + '" value="' + E(p.rename[x.pg] || '') + '" placeholder="' + E(orig) + '" data-nocaps autocomplete="off"></div>'; }).join(''); }).join('');
      $i('cz-start').onchange = function () { setP('start', this.value); };
      $i('cz-mq').oninput = function () { var q = this.value.trim().toLowerCase(); [].forEach.call(b.querySelectorAll('.tw-cz-mi[data-q]'), function (r) { r.style.display = !q || r.getAttribute('data-q').indexOf(q) >= 0 ? '' : 'none'; }); };
      [].forEach.call(b.querySelectorAll('[data-fav]'), function (x) { x.onclick = function () { var m = mine(), L = (m.fav || []).slice(), pg = x.getAttribute('data-fav'), i = L.indexOf(pg); if (i >= 0) L.splice(i, 1); else L.push(pg); m.fav = L; savePrefs(m); applyAll(); draw(); }; });
      [].forEach.call(b.querySelectorAll('[data-hide]'), function (x) { x.onclick = function () { var m = mine(), L = (m.hide || prefs().hide || []).slice(), pg = x.getAttribute('data-hide'), i = L.indexOf(pg); if (i >= 0) L.splice(i, 1); else L.push(pg); m.hide = L; savePrefs(m); applyAll(); draw(); }; });
      [].forEach.call(b.querySelectorAll('[data-ren]'), function (x) { x.onchange = function () { var m = mine(), R = Object.assign({}, m.rename || {}), pg = x.getAttribute('data-ren'), v = x.value.trim(); if (v) R[pg] = v; else delete R[pg]; m.rename = R; savePrefs(m); applyAll(); }; });
      [].forEach.call(b.querySelectorAll('[data-up],[data-dn]'), function (x) { x.onclick = function () { var m = mine(), L = (m.fav || []).slice(), i = +(x.getAttribute('data-up') || x.getAttribute('data-dn')), j = x.hasAttribute('data-up') ? i - 1 : i + 1; if (j < 0 || j >= L.length) return; var t = L[i]; L[i] = L[j]; L[j] = t; m.fav = L; savePrefs(m); applyAll(); draw(); }; });
    } else if (TAB === 'dash') {
      var bl = dashBlocks(), dd = p.dash || {}, ord = (dd.order || []).slice(), hid = dd.hide || [];
      var keys = bl.map(function (x) { return x.key; }); var seq = ord.filter(function (k) { return keys.indexOf(k) >= 0; }).concat(keys.filter(function (k) { return ord.indexOf(k) < 0; }));
      b.innerHTML = bl.length ? '<div class="tw-cz-h" style="margin-bottom:8px">Show, hide and move the blocks of your Dashboard.</div>' + seq.map(function (k, i) { var x = bl.filter(function (y) { return y.key === k; })[0], h = hid.indexOf(k) >= 0; return '<div class="tw-cz-mi' + (h ? ' off' : '') + '"><button class="tw-cz-ic" data-dh="' + E(k) + '">' + (h ? '🙈' : '👁') + '</button><span style="flex:1;font-weight:600">' + E(x.label) + '</span><button class="btn btn-ghost btn-sm" data-du="' + i + '"' + (i ? '' : ' disabled') + '>↑</button><button class="btn btn-ghost btn-sm" data-dd="' + i + '"' + (i < seq.length - 1 ? '' : ' disabled') + '>↓</button></div>'; }).join('')
        : '<div style="color:var(--t3)">Open the Dashboard once, then come back here.</div>';
      var put = function (o2) { var m = mine(); m.dash = o2; savePrefs(m); applyAll(); draw(); };
      [].forEach.call(b.querySelectorAll('[data-dh]'), function (x) { x.onclick = function () { var k = x.getAttribute('data-dh'), H = hid.slice(), i = H.indexOf(k); if (i >= 0) H.splice(i, 1); else H.push(k); put({ order: ord, hide: H }); }; });
      [].forEach.call(b.querySelectorAll('[data-du],[data-dd]'), function (x) { x.onclick = function () { var i = +(x.getAttribute('data-du') || x.getAttribute('data-dd')), j = x.hasAttribute('data-du') ? i - 1 : i + 1, S = seq.slice(), t = S[i]; S[i] = S[j]; S[j] = t; put({ order: S, hide: hid }); }; });
    } else {
      var k = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl';
      b.innerHTML = '<div class="tw-cz-keys">' + [[k + ' K', 'Jump anywhere — any page, vessel, crew, company or action'], ['/', 'Same, when you are not typing in a box'], ['↑ ↓ Enter', 'Pick in the jump list'], ['Esc', 'Close a pop-up'], ['⚡ button', 'Same as ' + k + ' K, for phones']].map(function (r) { return '<div><kbd>' + r[0] + '</kbd><span>' + r[1] + '</span></div>'; }).join('') + '</div>'
        + '<div class="tw-cz-h" style="margin-top:10px">Tip: type a few letters of a vessel, e.g. "bur 12", then Enter.</div>';
    }
  }

  /* ───────────── ⚡ jump anywhere ───────────── */
  function recents() { return jget('tw_jump_rec_' + me(), []); }
  function addRecent(id) { var r = recents().filter(function (x) { return x !== id; }); r.unshift(id); jset('tw_jump_rec_' + me(), r.slice(0, 12)); }
  function can(pg) { try { return typeof canAccessPage !== 'function' || !window.CU || CU.role === 'master' || canAccessPage(pg); } catch (e) { return true; } }
  function go(pg, then) { if (!can(pg)) { toast('No access to this page', 'var(--err)'); return; } try { showPage(pg); } catch (e) {} if (then) setTimeout(then, 350); }
  function sources() {
    var out = [], p = prefs();
    navItems().forEach(function (n) { var pg = n.getAttribute('data-page'); if (!can(pg)) return; if (out.some(function (x) { return x.id === 'p:' + pg; })) return; var sec = n.previousElementSibling; while (sec && !sec.classList.contains('nav-section')) sec = sec.previousElementSibling; out.push({ id: 'p:' + pg, ic: '📄', t: p.rename[pg] || labelOf(n), s: 'Page' + (sec ? ' · ' + sec.textContent.trim() : ''), run: function () { go(pg); } }); });
    (DB.vessels || []).filter(Boolean).forEach(function (v) { out.push({ id: 'v:' + v.id, ic: '🚢', t: v.name || '', s: 'Vessel' + (v.type ? ' · ' + v.type : ''), run: function () { go('vessels', function () { if (typeof openVesselModal === 'function') openVesselModal(v.id); }); } }); });
    (DB.crew || []).filter(Boolean).forEach(function (c) { var vv = (DB.vessels || []).filter(function (x) { return x && x.id === c.vessel; })[0]; out.push({ id: 'c:' + (c.id || c.name), ic: '👤', t: c.name || '', s: 'Crew' + (c.role || c.rank ? ' · ' + (c.role || c.rank) : '') + (vv ? ' · ' + vv.name : ''), run: function () { go('crew', function () { if (typeof twCrewProfile === 'function' && c.id) twCrewProfile(c.id); }); } }); });
    (DB.companies || []).filter(Boolean).forEach(function (c) { out.push({ id: 'co:' + c.id, ic: '🏢', t: c.name || '', s: 'Company', run: function () { go('companies', function () { if (typeof openCompanyVault === 'function') openCompanyVault(c.id); }); } }); });
    var A = [
      ['a:cz', '🎨', 'Customise colours, text size, menu', function () { twCustomise('look'); }],
      ['a:dark', '🌗', 'Switch dark / light', function () { var d = document.documentElement.getAttribute('data-theme') === 'dark'; setP('theme', d ? 'light' : 'dark'); try { localStorage.setItem('tw_theme', d ? 'light' : 'dark'); } catch (e) {} }],
      ['a:mr', '📋', 'New material request', function () { go('mat-request', function () { if (typeof openModal === 'function') openModal('m-mat-req'); }); }, 'mat-request'],
      ['a:co', '📮', 'Courier sent (outward)', function () { go('courier', function () { if (typeof twCourForm === 'function') twCourForm(null, 'Outward'); }); }, 'courier'],
      ['a:ci', '📮', 'Courier received (inward)', function () { go('courier', function () { if (typeof twCourForm === 'function') twCourForm(null, 'Inward'); }); }, 'courier'],
      ['a:pa', '💸', 'New payment advice', function () { go('payment-advices'); }, 'payment-advices'],
      ['a:eb', '⚙️', 'Find an engine part', function () { go('engine-book'); }, 'engine-book'],
      ['a:pw', '🔑', 'Password vault', function () { go('passwords'); }, 'passwords'],
      ['a:prof', '🙂', 'My profile', function () { if (typeof editMyProfile === 'function') editMyProfile(); }],
      ['a:cpw', '🔒', 'Change my password', function () { if (typeof openChangePassword === 'function') openChangePassword(); }]
    ];
    A.forEach(function (a) { if (a[4] && !can(a[4])) return; out.push({ id: a[0], ic: a[1], t: a[2], s: 'Action', run: a[3] }); });
    return out;
  }
  function score(item, q) {
    if (!q) return 0; var t = String(item.t).toLowerCase(), s = String(item.s).toLowerCase(), toks = q.split(/\s+/).filter(Boolean), tot = 0;
    for (var i = 0; i < toks.length; i++) {
      var k = toks[i], at = t.indexOf(k);
      if (at === 0) tot += 100; else if (at > 0) tot += (/\W/.test(t[at - 1]) ? 80 : 50);
      else if (s.indexOf(k) >= 0) tot += 20;
      else { var j = 0, run = 0; for (var c = 0; c < t.length && j < k.length; c++) if (t[c] === k[j]) { j++; run++; } if (j === k.length && k.length > 1) tot += 10; else return -1; }
    }
    return tot - t.length * 0.1;
  }
  window.twJump = function (q0) {
    var o = $i('tw-jump'); if (o) { o.remove(); return; }
    o = document.createElement('div'); o.id = 'tw-jump';
    o.innerHTML = '<div class="tw-jump-box"><div class="tw-jump-in"><span>⚡</span><input id="tw-jq" placeholder="Search pages, boats, crew, NDC, PO, parts, tasks or actions…" autocomplete="off" data-nocaps data-noselect spellcheck="false"><kbd>Esc</kbd></div><div id="tw-jl" class="tw-jump-list"></div><div class="tw-jump-ft">↑ ↓ to move · Enter to open · ' + (/Mac/.test(navigator.platform) ? '⌘' : 'Ctrl') + ' K anywhere</div></div>';
    document.body.appendChild(o);
    var all = sources(), sel = 0, shown = [], inp = $i('tw-jq');
    function render() {
      var q = inp.value.trim().toLowerCase();
      if (!q) { var R = recents(); shown = R.map(function (id) { return all.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean); var rest = all.filter(function (x) { return x.s === 'Action' && shown.indexOf(x) < 0; }); shown = shown.concat(rest).slice(0, 12); }
      else shown = all.map(function (x) { return { x: x, sc: score(x, q) }; }).filter(function (y) { return y.sc >= 0; }).sort(function (a, b) { return b.sc - a.sc; }).slice(0, 14).map(function (y) { return y.x; });
      if (q && typeof window.twFindRecords === 'function') { var seenT = {}; shown.forEach(function (x) { seenT[String(x.t).toUpperCase()] = 1; }); shown = shown.concat(twFindRecords(inp.value.trim()).filter(function (x) { return !seenT[String(x.t).toUpperCase()]; }).slice(0, 10)); }
      if (q && typeof openSearchPanel === 'function') shown = shown.concat([{ id: 'a:search', ic: '🔎', t: 'Search all records for "' + inp.value.trim() + '"', s: 'Certificates, requests, logs, documents…', run: function () { openSearchPanel(inp.value.trim()); } }]);
      if (sel >= shown.length) sel = Math.max(0, shown.length - 1);
      $i('tw-jl').innerHTML = shown.length ? (!q && recents().length ? '<div class="tw-jump-sec">Recent & quick actions</div>' : '') + shown.map(function (x, i) { return '<div class="tw-jump-it' + (i === sel ? ' on' : '') + '" data-i="' + i + '"><span class="tw-jump-ic">' + x.ic + '</span><span class="tw-jump-t">' + E(x.t) + '</span><span class="tw-jump-s">' + E(x.s) + '</span></div>'; }).join('') : '<div class="tw-jump-none">Nothing found for "' + E(inp.value) + '"</div>';
      var on = $i('tw-jl').querySelector('.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' });
    }
    function run(i) { var x = shown[i]; if (!x) return; if (x.id !== 'a:search') addRecent(x.id); o.remove(); try { x.run(); } catch (e) { console.warn(e); } }
    inp.oninput = function () { sel = 0; render(); };
    inp.onkeydown = function (e) { if (e.key === 'ArrowDown') { sel = Math.min(shown.length - 1, sel + 1); render(); e.preventDefault(); } else if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); render(); e.preventDefault(); } else if (e.key === 'Enter') { run(sel); e.preventDefault(); } else if (e.key === 'Escape') { o.remove(); } };
    $i('tw-jl').onmousedown = function (e) { var it = e.target.closest('.tw-jump-it'); if (it) { e.preventDefault(); run(+it.getAttribute('data-i')); } };
    o.addEventListener('mousedown', function (e) { if (e.target === o) o.remove(); });
    if (q0) inp.value = q0;
    render(); setTimeout(function () { inp.focus(); }, 20);
  };
  window.addEventListener('keydown', function (e) {
    if (!window.CU) return;
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); e.stopImmediatePropagation(); twJump(); return; }
    if (e.key === '/' && !e.ctrlKey && !e.metaKey) { var a = document.activeElement, t = a && a.tagName; if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT' || (a && a.isContentEditable)) return; e.preventDefault(); e.stopImmediatePropagation(); twJump(); return; }
    if (e.key === 'Escape') { var cz = $i('tw-cz'); if (cz) cz.remove(); }
  }, true);

  /* ───────────── styles ───────────── */
  var st = document.createElement('style'); st.id = 'tw-cz-css';
  st.textContent = [
    /* hidden by customisation */
    '.tw-c-hide{display:none!important}',
    '#p-dashboard.on.tw-dord{display:flex!important;flex-direction:column}#p-dashboard.tw-dord>*{width:100%;box-sizing:border-box}',
    /* polish */
    '.data-card{transition:box-shadow .18s ease,transform .18s ease,border-color .18s ease}',
    '@media (hover:hover){.data-card:hover{box-shadow:0 6px 22px rgba(15,23,42,.08)}}',
    '.btn{transition:background .15s,box-shadow .15s,transform .08s,color .15s,border-color .15s}.btn:active:not(:disabled){transform:scale(.97)}',
    '.btn-primary{box-shadow:0 1px 2px rgba(15,23,42,.12)}.btn-primary:hover{box-shadow:0 4px 12px var(--accent-dim)}',
    ':focus-visible{outline:2px solid var(--accent)!important;outline-offset:2px}',
    '.fi:focus,input.fi:focus,select.fi:focus,textarea.fi:focus{border-color:var(--accent)!important;box-shadow:0 0 0 3px var(--accent-dim)!important}',
    'table tbody tr{transition:background .12s}@media (hover:hover){.data-card table tbody tr:hover{background:var(--accent-glow)}}',
    '.nav-item{transition:background .15s,color .15s,padding-left .15s}',
    '.modal{animation:twPop .18s ease-out}@keyframes twPop{from{opacity:0;transform:translateY(8px) scale(.985)}to{opacity:1;transform:none}}',
    '.page.on{animation:twFade .2s ease-out}@keyframes twFade{from{opacity:.4}to{opacity:1}}',
    '*{scrollbar-width:thin;scrollbar-color:var(--b2) transparent}::-webkit-scrollbar{width:9px;height:9px}::-webkit-scrollbar-thumb{background:var(--b2);border-radius:9px;border:2px solid transparent;background-clip:padding-box}::-webkit-scrollbar-thumb:hover{background:var(--t4);background-clip:padding-box}',
    '@media (prefers-reduced-motion:reduce){.modal,.page.on{animation:none}}',
    'body.tw-nomotion *,body.tw-nomotion *::before,body.tw-nomotion *::after{animation:none!important;transition:none!important}',
    /* density */
    'body.tw-compact .data-card{padding:8px 10px!important}body.tw-compact table td,body.tw-compact table th{padding:4px 7px!important}body.tw-compact .fi{padding:5px 8px!important;min-height:0}body.tw-compact .btn{padding:4px 10px}body.tw-compact .fg{margin-bottom:6px}body.tw-compact .kpi-grid{gap:6px!important}body.tw-compact .nav-item{padding-top:5px!important;padding-bottom:5px!important}',
    'body.tw-roomy .data-card{padding:18px 20px}body.tw-roomy table td,body.tw-roomy table th{padding:11px 12px!important}body.tw-roomy .nav-item{padding-top:10px!important;padding-bottom:10px!important}',
    /* corners */
    'body.tw-square{--r-sm:2px;--r-md:3px;--r-lg:4px;--r-xl:5px}body.tw-square .data-card,body.tw-square .btn,body.tw-square .fi,body.tw-square .modal,body.tw-square .chip,body.tw-square .kpi-card,body.tw-square .tw-cz-box,body.tw-square .tw-jump-box{border-radius:3px!important}',
    /* top bar buttons */
    '.tw-tb-btn{display:inline-flex;align-items:center;gap:5px;height:34px;min-width:34px;justify-content:center;padding:0 9px;border:1px solid var(--b1);border-radius:10px;background:var(--s1);color:var(--t1);font-size:15px;cursor:pointer;margin-right:6px}.tw-tb-btn:hover{background:var(--accent-dim);border-color:var(--accent)}',
    '.tw-tb-k{font:700 10.5px var(--fm);color:var(--t3);border:1px solid var(--b2);border-radius:5px;padding:1px 4px}@media (max-width:760px){.tw-tb-k{display:none}}',
    /* panel */
    '#tw-cz,#tw-jump{position:fixed;inset:0;background:rgba(15,23,42,.42);backdrop-filter:blur(2px);z-index:160000;display:flex;justify-content:center;padding:10px}#tw-cz{align-items:center}#tw-jump{align-items:flex-start;padding-top:12vh}',
    '.tw-cz-box{width:100%;max-width:680px;max-height:92vh;display:flex;flex-direction:column;background:var(--s1);color:var(--t1);border-radius:18px;box-shadow:0 24px 60px rgba(15,23,42,.3);animation:twPop .18s ease-out;overflow:hidden;overflow:clip}',
    '.tw-cz-hd,.tw-cz-tabs,.tw-cz-ft{flex-shrink:0}.tw-cz-hd{display:flex;justify-content:space-between;align-items:flex-start;padding:16px 18px 8px}.tw-cz-tabs{display:flex;gap:4px;padding:0 14px;border-bottom:1px solid var(--b1);overflow-x:auto}.tw-cz-tab{border:0;background:none;padding:9px 12px;font-weight:700;font-size:13px;color:var(--t2);border-bottom:2px solid transparent;cursor:pointer;white-space:nowrap}.tw-cz-tab.on{color:var(--accent);border-bottom-color:var(--accent)}',
    '.tw-cz-body{padding:14px 18px;overflow:auto;flex:1}.tw-cz-ft{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;padding:10px 18px;border-top:1px solid var(--b1)}.tw-cz-ft #cz-reset{margin-right:auto}',
    '.tw-cz-row{display:flex;gap:12px;align-items:center;padding:10px 0;border-bottom:1px dashed var(--b1);flex-wrap:wrap}.tw-cz-l{width:150px;font-weight:700;font-size:13.5px}.tw-cz-c{flex:1;min-width:220px}.tw-cz-h{font-size:11.5px;color:var(--t3);font-weight:400}',
    '.tw-cz-seg{display:inline-flex;background:var(--s3);border-radius:10px;padding:3px;gap:2px;flex-wrap:wrap}.tw-cz-seg button{border:0;background:none;padding:6px 11px;border-radius:8px;font-weight:600;font-size:12.5px;color:var(--t2);cursor:pointer}.tw-cz-seg button.on{background:var(--s1);color:var(--accent);box-shadow:0 1px 3px rgba(15,23,42,.15)}',
    '.tw-cz-sw{display:flex;gap:7px;align-items:center;flex-wrap:wrap}.tw-cz-sw>button[data-acc]:not(.btn){flex:0 0 30px;padding:0!important;min-width:0!important;min-height:0!important;width:30px!important;height:30px!important;border-radius:50%;border:3px solid var(--s1);box-shadow:0 0 0 1px var(--b2);cursor:pointer}.tw-cz-sw>button.on{box-shadow:0 0 0 2px var(--t1)}.tw-cz-cust{position:relative;width:28px;height:28px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;border:1px dashed var(--b2);cursor:pointer;font-size:13px;overflow:hidden}.tw-cz-cust input{position:absolute;inset:0;opacity:0;cursor:pointer}',
    '.tw-cz-prev{margin-top:12px;padding:12px;border:1px solid var(--b1);border-radius:12px;background:var(--s2)}',
    '.tw-cz-sec{font-size:10.5px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;color:var(--accent);margin:12px 0 4px}.tw-cz-mi{display:flex;gap:6px;align-items:center;padding:3px 0}.tw-cz-mi .fi{flex:1;padding:5px 9px}.tw-cz-mi.off .fi,.tw-cz-mi.off span{opacity:.45}',
    '.tw-cz-ic{border:1px solid var(--b1);background:var(--s1);border-radius:8px;width:32px;height:30px;cursor:pointer;font-size:14px}.tw-cz-ic.on{background:#fef9c3;border-color:#facc15}.tw-cz-ic:disabled{opacity:.3}',
    '.tw-cz-keys>div{display:flex;gap:12px;align-items:center;padding:7px 0;border-bottom:1px dashed var(--b1)}.tw-cz-keys kbd,.tw-jump-in kbd{font:700 11.5px var(--fm);background:var(--s3);border:1px solid var(--b2);border-bottom-width:2px;border-radius:6px;padding:2px 7px;min-width:70px;text-align:center}.tw-jump-in kbd{min-width:0}',
    /* jump */
    '.tw-jump-box{width:100%;max-width:620px;background:var(--s1);color:var(--t1);border-radius:16px;box-shadow:0 24px 60px rgba(15,23,42,.35);overflow:hidden;animation:twPop .15s ease-out}',
    '.tw-jump-in{display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid var(--b1);font-size:18px}.tw-jump-in input{flex:1;border:0;outline:0!important;background:none;font-size:16px;color:var(--t1);box-shadow:none!important}',
    '.tw-jump-list{max-height:56vh;overflow:auto;padding:6px}.tw-jump-sec{font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.6px;color:var(--t3);padding:6px 10px 2px}',
    '.tw-jump-it{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:10px;cursor:pointer}.tw-jump-it.on{background:var(--accent-dim)}.tw-jump-ic{width:24px;text-align:center}.tw-jump-t{flex:1;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tw-jump-s{font-size:11.5px;color:var(--t3);white-space:nowrap}',
    '.tw-jump-none{padding:18px;text-align:center;color:var(--t3)}.tw-jump-ft{padding:7px 14px;font-size:11px;color:var(--t3);border-top:1px solid var(--b1);background:var(--s2)}',
    '@media (max-width:600px){#tw-jump{padding-top:8px}.tw-cz-ft #cz-all{order:3;width:100%}.tw-cz-box{max-height:96vh}.tw-jump-s{display:none}.tw-cz-l{width:100%}}',
    /* old dashboard customise buttons: one clean entry */
    '#dash-edit-btn{display:none!important}'
  ].join('\n');
  (document.head || document.documentElement).appendChild(st);
})();
