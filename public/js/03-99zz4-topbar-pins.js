/* ═══════════════════════════════════════════════════════════════════════
   TugWatch 9.99.32 — 📌 top bar pins + ⚙ top bar layout + 🐢 slow-tap recorder
   📌 PINS — the empty middle of the top bar holds your shortcuts:
      pages, vessels, documents, folders, files, any record.
      • right-click a menu item, vessel, row, document or folder → 📌 Pin to top bar
        (right-click again straight away for the browser's own menu)
      • "＋📌" pins the page you are on
      • right-click a pin → move / rename / unpin; Master can share a pin with everyone
      • drag pins to reorder
      Personal pins live on this device for this login; shared pins are saved in the cloud
      (masterConfig.sharedPins) and show for everyone.
   ⚙ LAYOUT (Master) — which top-bar buttons show, in what order, for everyone
      (masterConfig.topbar = { hide:{id:1}, order:[id…] })
   🐢 SLOW TAPS — every click or key press that took over 200 ms to show on screen is
      noted (page, what was tapped, how long), for ⏱ Speed check › "🐢 Slow taps"
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__twPins) return; window.__twPins = 1;
  var $i = function (id) { return document.getElementById(id); };
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function me() { return window.CU ? String(CU.username || CU.name || CU.id || '').toUpperCase() : ''; }
  function isMaster() { try { return !!(window.CU && (CU.role === 'master' || CU.isMaster || /master/i.test(CU.role || '') || (typeof twIsMaster === 'function' && twIsMaster()))); } catch (e) { return false; } }
  function mc() { return (window.DB && DB.masterConfig) || {}; }
  function save() { try { saveDB(); } catch (e) {} try { TWSync.syncNow(['masterConfig']); } catch (e) {} }
  function toastx(t, c) { try { toast(t, c || 'var(--ok)'); } catch (e) {} }
  function cur() { var p = document.querySelector('.page.on'); return p ? p.id.replace(/^p-/, '') : 'dashboard'; }

  /* ═════════ store ═════════ */
  function key() { return 'tw_pins_' + me(); }
  function mine() { try { var a = JSON.parse(localStorage.getItem(key()) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function setMine(a) { try { localStorage.setItem(key(), JSON.stringify(a.slice(0, 40))); } catch (e) {} draw(); }
  function shared() { var a = mc().sharedPins; return Array.isArray(a) ? a : []; }
  function all() { var S = shared().map(function (p) { return Object.assign({ sh: 1 }, p); }), M = mine(); var seen = {}; return S.concat(M).filter(function (p) { var k = p.t + '|' + p.id + '|' + (p.act || ''); if (seen[k]) return false; seen[k] = 1; return true; }); }
  window.__twPinsApi = { mine: function () { return mine(); }, setMine: function (a) { setMine(a); }, all: function () { return all(); }, open: function (p) { open(p); } };
  function same(a, b) { return a.t === b.t && a.id === b.id && (a.act || '') === (b.act || ''); }

  /* ═════════ what is under the mouse ═════════ */
  function navIcon(n) { var t = (n.textContent || '').trim(); var m = t.match(/^\S+/); var ic = n.querySelector('.tw-nemo, .ni-ic, .nav-ic, span'); var x = ic && ic.textContent.trim(); return (x && x.length <= 3 ? x : (m && /\p{Extended_Pictographic}/u.test(m[0]) ? m[0] : '📄')); }
  function textOf(el) { var o = el.getAttribute('data-tw-orig') || '', t = el.textContent || ''; if (o.length > t.length) t = o; return t.replace(/\s+/g, ' ').trim().slice(0, 40); }
  function idIn(el) {
    if (typeof window.twFindRec !== 'function') return null;
    var hs = [].map.call(el.attributes, function (a) { return a.value; }).join(' ') + ' ' + [].map.call(el.querySelectorAll('[onclick],[data-id]'), function (x) { return (x.getAttribute('onclick') || '') + ' ' + (x.getAttribute('data-id') || ''); }).join(' ');
    var RX = /['"]?([A-Za-z0-9_\-]{5,40})['"]?/g, m; while ((m = RX.exec(hs))) { if (/\d/.test(m[1])) { var f = twFindRec(m[1]); if (f) return f; } }
    return null;
  }
  function what(t) {
    if (!t || !t.closest) return null;
    if (t.closest('input,textarea,select,[contenteditable],#tw-pins,.tw-pinm')) return null;
    var n = t.closest('#sidebar .nav-item[data-page], #mobile-bottom-nav [data-page]');
    if (n) { var pg = n.getAttribute('data-page'), ic0 = navIcon(n), lb = textOf(n).replace(/^[^\p{L}\p{N}]+/u, '').replace(/\s*\d+$/, '').trim(); return { t: 'page', id: pg, label: lb || pg, ic: ic0 }; }
    var v = t.closest('[data-vid], [onclick*="twTugCard"]');
    if (v) { var vid = v.getAttribute('data-vid') || ((v.getAttribute('onclick') || '').match(/twTugCard\(['"]([^'"]+)/) || [])[1]; var ves = vid && (DB.vessels || []).filter(function (x) { return x.id === vid; })[0]; if (ves) return { t: 'vessel', id: vid, label: ves.name, ic: '🚢' }; }
    var a = t.closest('a[href]'); if (a && !/^(#|javascript:)/i.test(a.getAttribute('href'))) return { t: 'link', id: a.href, label: textOf(a) || 'File', ic: /\.pdf(\?|$)/i.test(a.href) ? '📄' : '🔗' };
    var row = t.closest('.page.on tbody tr, .page.on .data-card, .page.on [class*="folder"], .page.on [class*="doc-"], .page.on [onclick]');
    if (!row) return null;
    var f = idIn(row);
    if (f) { var r = f.rec; var lb = r.name || r.title || r.docName || r.fileName || r.no || r.item || r.desc || r.type || f.col; var ic = f.col === 'vessels' ? '🚢' : /doc|vault|file|cert/i.test(f.col) ? '📄' : /folder/i.test(f.col) ? '📁' : '📌'; if (f.col === 'vessels') return { t: 'vessel', id: r.id, label: r.name, ic: '🚢' }; return { t: 'rec', id: r.id, label: String(lb).slice(0, 40), ic: ic, col: f.col }; }
    var act = row.getAttribute('onclick'); if (!act) { var c = row.querySelector('[onclick]'); act = c && c.getAttribute('onclick'); }
    if (act && act.length < 300) { var isFolder = /folder/i.test(act + ' ' + row.className); return { t: 'act', id: cur(), act: act, label: textOf(row) || 'Shortcut', ic: isFolder ? '📁' : '📌' }; }
    return null;
  }

  /* ═════════ open a pin ═════════ */
  function open(p) {
    try {
      if (p.t === 'page') return go(p.id);
      if (p.t === 'vessel') return twTugCard(p.id);
      if (p.t === 'link') return window.open(p.id, '_blank', 'noopener');
      if (p.t === 'rec') return twOpenRecLink(p.id);
      if (p.t === 'act') { if (cur() !== p.id) go(p.id); setTimeout(function () { try { (new Function(p.act)).call(document.body); } catch (e) { toastx('That shortcut no longer works — unpin it', 'var(--warn)'); } }, cur() === p.id ? 0 : 400); }
    } catch (e) { toastx('Could not open that pin', 'var(--warn)'); }
  }

  /* ═════════ the pins strip ═════════ */
  var dragI = -1;
  function draw() {
    var host = $i('topbar-center'); if (!host || !window.CU) return;
    var w = $i('tw-pins');
    if (!w) { w = document.createElement('div'); w.id = 'tw-pins'; var sx = $i('tw-sx'); if (sx && sx.parentNode === host) sx.insertAdjacentElement('afterend', w); else host.appendChild(w); }
    var P = all(), sig = JSON.stringify(P) + '|' + isMaster() + '|' + cur(); if (w.__sig === sig) return; w.__sig = sig;
    w.innerHTML = P.map(function (p, i) { return '<button class="tw-pin' + (p.sh ? ' sh' : '') + (p.t === 'page' && p.id === cur() ? ' on' : '') + '" draggable="' + (p.sh ? 'false' : 'true') + '" data-i="' + i + '" title="' + E(p.label) + (p.sh ? ' — pinned for everyone' : '') + '"><span>' + E(p.ic || '📌') + '</span><b>' + E(p.label) + '</b></button>'; }).join('')
      + '<button class="tw-pin tw-pin-add" title="Pin this page to the top bar (or right-click anything to pin it)">＋📌</button>'
      + (isMaster() ? '<button class="tw-pin tw-pin-cfg" title="Top bar layout — choose which buttons show, for everyone">⚙</button>' : '');
    [].forEach.call(w.querySelectorAll('.tw-pin[data-i]'), function (b) {
      var p = P[+b.getAttribute('data-i')];
      b.onclick = function () { open(p); };
      b.oncontextmenu = function (e) { e.preventDefault(); e.stopPropagation(); pinMenu(p, e.clientX, e.clientY); };
      b.ondragstart = function (e) { dragI = mine().findIndex(function (x) { return same(x, p); }); try { e.dataTransfer.effectAllowed = 'move'; } catch (x) {} };
      b.ondragover = function (e) { if (dragI >= 0 && !p.sh) e.preventDefault(); };
      b.ondrop = function (e) { e.preventDefault(); var M = mine(), to = M.findIndex(function (x) { return same(x, p); }); if (dragI < 0 || to < 0) return; var it = M.splice(dragI, 1)[0]; M.splice(to, 0, it); dragI = -1; setMine(M); };
    });
    w.querySelector('.tw-pin-add').onclick = function () { var n = document.querySelector('#sidebar .nav-item[data-page="' + cur() + '"]'); add(n ? what(n) : { t: 'page', id: cur(), label: (($i('page-title') || {}).textContent || cur()).trim(), ic: '📄' }); };
    w.scrollLeft = 0;
    var cfg = w.querySelector('.tw-pin-cfg'); if (cfg) cfg.onclick = layout;
    w.onwheel = function (e) { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { w.scrollLeft += e.deltaY; e.preventDefault(); } };
  }
  function add(p) {
    if (!p) return; var M = mine();
    if (all().some(function (x) { return same(x, p); })) return toastx('📌 Already pinned', 'var(--accent)');
    M.push(p); setMine(M); toastx('📌 Pinned “' + p.label + '” to the top bar');
    var w = $i('tw-pins'); if (w) { var last = w.querySelectorAll('.tw-pin[data-i]'); last = last[last.length - 1]; if (last) { last.classList.add('new'); } }
  }

  /* ═════════ small menus ═════════ */
  function menu(items, x, y) {
    var o = document.querySelector('.tw-pinm'); if (o) o.remove();
    var m = document.createElement('div'); m.className = 'tw-pinm';
    m.innerHTML = items.map(function (it, i) { return it ? '<button data-i="' + i + '">' + it[0] + '</button>' : '<hr>'; }).join('');
    document.body.appendChild(m);
    var r = m.getBoundingClientRect(); m.style.left = Math.min(x, innerWidth - r.width - 8) + 'px'; m.style.top = Math.min(y, innerHeight - r.height - 8) + 'px';
    [].forEach.call(m.querySelectorAll('button'), function (b) { b.onclick = function () { m.remove(); items[+b.getAttribute('data-i')][1](); }; });
    setTimeout(function () { var off = function (e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('pointerdown', off, true); } }; document.addEventListener('pointerdown', off, true); }, 0);
  }
  function pinMenu(p, x, y) {
    var M = mine(), i = M.findIndex(function (q) { return same(q, p); }), items = [['↗️ Open', function () { open(p); }]];
    if (!p.sh) {
      items.push(['✏️ Rename', function () { var n = prompt('Name for this pin:', p.label); if (n && n.trim()) { M[i].label = n.trim().slice(0, 40); setMine(M); } }]);
      if (i > 0) items.push(['⬅️ Move left', function () { var it = M.splice(i, 1)[0]; M.splice(i - 1, 0, it); setMine(M); }]);
      if (i < M.length - 1) items.push(['➡️ Move right', function () { var it = M.splice(i, 1)[0]; M.splice(i + 1, 0, it); setMine(M); }]);
      if (isMaster()) items.push(['👥 Pin for everyone', function () { var S = shared().slice(); S.push(Object.assign({}, p)); DB.masterConfig = DB.masterConfig || {}; DB.masterConfig.sharedPins = S; M.splice(i, 1); setMine(M); save(); toastx('👥 Everyone now sees “' + p.label + '”'); }]);
      items.push(null, ['🗑 Unpin', function () { M.splice(i, 1); setMine(M); }]);
    } else if (isMaster()) {
      items.push(null, ['🗑 Unpin for everyone', function () { DB.masterConfig.sharedPins = shared().filter(function (q) { return !same(q, p); }); save(); draw(); }]);
    }
    menu(items, x, y);
  }
  var lastCtx = 0;
  document.addEventListener('contextmenu', function (e) {
    if (!window.CU || window.matchMedia && matchMedia('(max-width:768px)').matches) return;
    if (Date.now() - lastCtx < 1500) { lastCtx = 0; return; }   /* second right-click: the browser's own menu */
    var sel = String(window.getSelection ? getSelection() : ''); if (sel.trim()) return;
    var p = what(e.target); if (!p) return;
    e.preventDefault(); lastCtx = Date.now();
    menu([['📌 Pin “' + E(p.label) + '” to the top bar', function () { add(p); }], ['<small style="color:var(--t3)">Right-click again for the browser menu</small>', function () {}]], e.clientX, e.clientY);
  });
  /* phones: long-press a menu item to pin it */
  var lp = 0; document.addEventListener('touchstart', function (e) { var n = e.target.closest && e.target.closest('#sidebar .nav-item[data-page]'); if (!n) return; lp = setTimeout(function () { var p = what(n); if (p) add(p); }, 650); }, { passive: true });
  ['touchend', 'touchmove'].forEach(function (t) { document.addEventListener(t, function () { clearTimeout(lp); }, { passive: true }); });

  /* ═════════ ⚙ top bar layout (Master) ═════════ */
  var ITEMS = [['tw-crx-btn', '✏️ Corrections'], ['tw-ap-btn', '✅ Approvals'], ['tw-tools', '🧰 Tools (Excel, WhatsApp…)'], ['tw-sync-chip', '☁️ Save status'], ['tw-sync-lab', '🟢 Live / offline'], ['live-clock', '⏱ Clock'], ['topbar-tide-mini-widget', '🌊 Tide'], ['tw-cz-btn', '🎨 Customise'], ['theme-toggle', '☀️ Light / dark'], ['tw-dense', '▤ Compact view'], ['tw-fit', '🖥 Screen size']];
  function tbc() { var c = mc().topbar; return c && typeof c === 'object' ? c : { hide: {}, order: [] }; }
  function applyLayout() {
    var c = tbc(), hide = c.hide || {}, order = Array.isArray(c.order) ? c.order : [];
    var sig = JSON.stringify(c); if (applyLayout.sig === sig && !document.querySelector('[data-tw-ord="0"]')) return; applyLayout.sig = sig;
    ITEMS.forEach(function (it) { var el = $i(it[0]); if (!el) return; el.classList.toggle('tw-tb-off', !!hide[it[0]]); var k = order.indexOf(it[0]); el.style.order = k >= 0 ? String(k + 1) : ''; el.setAttribute('data-tw-ord', k >= 0 ? String(k + 1) : ''); });
    var hw = $i('header-user-widget'); if (hw) hw.style.order = '99';
  }
  function layout() {
    var c = tbc(), hide = Object.assign({}, c.hide || {}), order = (Array.isArray(c.order) && c.order.length ? c.order : ITEMS.map(function (i) { return i[0]; })).slice();
    ITEMS.forEach(function (i) { if (order.indexOf(i[0]) < 0) order.push(i[0]); });
    var name = function (id) { return (ITEMS.filter(function (i) { return i[0] === id; })[0] || [id, id])[1]; };
    var body = function () { return '<div class="tw-tbl-l">' + order.map(function (id, k) { return '<div class="tw-tbl-r"><label><input type="checkbox" data-id="' + id + '"' + (hide[id] ? '' : ' checked') + '> ' + E(name(id)) + (document.getElementById(id) ? '' : ' <small style="color:var(--t3)">(not on this screen)</small>') + '</label><span><button class="btn btn-ghost btn-sm" data-up="' + k + '"' + (k ? '' : ' disabled') + '>▲</button><button class="btn btn-ghost btn-sm" data-dn="' + k + '"' + (k < order.length - 1 ? '' : ' disabled') + '>▼</button></span></div>'; }).join('') + '</div>'
      + '<div style="display:flex;gap:8px;justify-content:space-between;margin-top:12px;flex-wrap:wrap"><button class="btn btn-ghost btn-sm" id="tw-tbl-reset">↺ Back to normal</button><button class="btn btn-primary" id="tw-tbl-save">💾 Save for everyone</button></div>'
      + '<div style="font-size:12px;color:var(--t3);margin-top:10px">📌 Pins: right-click any menu item, vessel, row, document or folder → “Pin to top bar”. Right-click a pin to move, rename or (Master) share it with everyone.</div>'; };
    var o = window.__twBox('tw-tbl', '⚙ Top bar layout', 'Tick what shows in the top bar and set the order — applies to everyone. Your account menu always stays at the right.', body(), 560);
    var wire = function () {
      var bx = o.querySelector('.tw-bx');
      [].forEach.call(bx.querySelectorAll('input[data-id]'), function (x) { x.onchange = function () { if (x.checked) delete hide[x.getAttribute('data-id')]; else hide[x.getAttribute('data-id')] = 1; }; });
      [].forEach.call(bx.querySelectorAll('[data-up],[data-dn]'), function (b) { b.onclick = function () { var k = +(b.getAttribute('data-up') || b.getAttribute('data-dn')), j = b.hasAttribute('data-up') ? k - 1 : k + 1; var t = order[k]; order[k] = order[j]; order[j] = t; bx.innerHTML = body(); wire(); }; });
      $i('tw-tbl-reset').onclick = function () { hide = {}; order = ITEMS.map(function (i) { return i[0]; }); bx.innerHTML = body(); wire(); };
      $i('tw-tbl-save').onclick = function () { DB.masterConfig = DB.masterConfig || {}; DB.masterConfig.topbar = { hide: hide, order: order }; save(); applyLayout.sig = ''; applyLayout(); try { if (window.twTbFit) twTbFit(true); } catch (e) {} o.remove(); toastx('⚙ Top bar saved for everyone'); };
    };
    wire();
  }
  window.twTopbarLayout = layout;

  /* ═════════ 🐢 slow taps ═════════ */
  var SLOW = []; try { SLOW = JSON.parse(localStorage.getItem('tw_slow_taps') || '[]'); } catch (e) {}
  var lastT = { t: 0, what: '' };
  ['pointerdown', 'keydown'].forEach(function (ev) { document.addEventListener(ev, function (e) { var t = e.target; lastT = { t: performance.now(), what: ev === 'keydown' ? 'typing in ' + ((t && (t.id || t.name || t.placeholder)) || t.tagName || '').toString().slice(0, 30) : ((t && t.closest && (t.closest('button,a,.nav-item,[onclick]') || t)).textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40) }; }, true); });
  try {
    new PerformanceObserver(function (l) {
      l.getEntries().forEach(function (e) {
        if (e.duration < 200 || !/click|pointerup|keydown|keyup|input|keypress/.test(e.name)) return;
        var js = Math.round(e.processingEnd - e.processingStart), wait = Math.round(e.processingStart - e.startTime);
        SLOW.unshift({ at: new Date().toISOString().slice(0, 19).replace('T', ' '), pg: cur(), ev: e.name, ms: Math.round(e.duration), js: js, wait: wait, draw: Math.max(0, Math.round(e.duration) - js - wait), what: lastT.what, v: window.TW_APP_VERSION || '', ua: /Firefox/.test(navigator.userAgent) ? 'Firefox' : /Edg/.test(navigator.userAgent) ? 'Edge' : /Chrome/.test(navigator.userAgent) ? 'Chrome' : /Safari/.test(navigator.userAgent) ? 'Safari' : 'other' });
        SLOW = SLOW.slice(0, 80); try { localStorage.setItem('tw_slow_taps', JSON.stringify(SLOW)); } catch (x) {}
      });
    }).observe({ type: 'event', durationThreshold: 104, buffered: true });
  } catch (e) {}
  window.twSlowTaps = function () {
    var by = {}; SLOW.forEach(function (s) { var k = s.pg; (by[k] = by[k] || []).push(s.ms); });
    var top = Object.keys(by).map(function (k) { var a = by[k]; return [k, a.length, Math.round(a.reduce(function (x, y) { return x + y; }, 0) / a.length), Math.max.apply(null, a)]; }).sort(function (a, b) { return b[1] * b[2] - a[1] * a[2]; });
    var txt = 'TugWatch slow taps — ' + (window.TW_APP_VERSION || '') + ' — ' + me() + '\n' + SLOW.map(function (s) { return s.at + ' | ' + s.pg + ' | ' + s.ev + ' ' + s.ms + ' ms (code ' + s.js + ', waiting ' + s.wait + ', drawing ' + s.draw + ') | ' + s.what + ' | ' + s.ua; }).join('\n');
    var body = SLOW.length ? '<div style="font-size:13px;margin-bottom:8px">Taps or key presses that took <b>over 0.2 s</b> to show — newest first. <b>Copy</b> and paste it to me; it says exactly what to speed up.</div>'
      + '<table class="tw-slow"><tr><th>Page</th><th>Times</th><th>Average</th><th>Worst</th></tr>' + top.slice(0, 10).map(function (r) { return '<tr><td>' + E(r[0]) + '</td><td>' + r[1] + '</td><td>' + r[2] + ' ms</td><td>' + r[3] + ' ms</td></tr>'; }).join('') + '</table>'
      + '<details style="margin-top:8px"><summary>All ' + SLOW.length + '</summary><pre style="white-space:pre-wrap;font-size:11px;max-height:40vh;overflow:auto">' + E(txt) + '</pre></details>'
      + '<div style="display:flex;gap:8px;margin-top:10px"><button class="btn btn-primary" id="tw-slow-cp">📋 Copy report</button><button class="btn btn-ghost" id="tw-slow-clr">🧹 Clear</button></div>'
      : '<div style="padding:14px 0">🎉 No slow taps noted on this device yet. Use TugWatch as normal; anything slower than 0.2 s will show up here.</div>';
    var o = window.__twBox('tw-slow', '🐢 Slow taps', 'Measured on this device, by the browser itself', body, 640);
    var cp = $i('tw-slow-cp'); if (cp) cp.onclick = function () { try { navigator.clipboard.writeText(txt).then(function () { toastx('📋 Copied — paste it to me'); }); } catch (e) {} };
    var cl = $i('tw-slow-clr'); if (cl) cl.onclick = function () { SLOW = []; try { localStorage.removeItem('tw_slow_taps'); } catch (e) {} o.remove(); };
  };
  /* a button in ⏱ Speed check */
  if (typeof window.twSpeedCheck === 'function' && !window.twSpeedCheck.__slow) {
    var oS = window.twSpeedCheck; window.twSpeedCheck = function () { var r = oS.apply(this, arguments); setTimeout(function () { var m = document.querySelector('.overlay.on .modal'); if (m && !m.querySelector('.tw-slow-btn')) { var b = document.createElement('button'); b.className = 'btn btn-outline btn-sm tw-slow-btn'; b.style.margin = '8px 0'; b.textContent = '🐢 Slow taps (' + SLOW.length + ')'; b.onclick = window.twSlowTaps; var t = m.querySelector('.modal-title'); (t || m.firstChild).insertAdjacentElement('afterend', b);
        /* 9.99.35: photos / PDFs still kept inside the data slow every save and sync */
        try { if (typeof twMoveScan === 'function' && window.CU && CU.role === 'master') { var it = twMoveScan(), mb = it.reduce(function (a, x) { return a + x.size; }, 0) / 1048576 * 0.75; var fz = document.createElement('div'); fz.style.cssText = 'margin:4px 0 8px;font-size:13px;padding:7px 10px;border-radius:10px;background:' + (it.length ? '#fff7ed;color:#9a3412' : '#f0fdf4;color:#166534'); fz.innerHTML = it.length ? '📦 <b>' + it.length + ' photo(s)/file(s) — ' + mb.toFixed(1) + ' MB</b> are still inside the data (slows every save and sync). <button class="btn btn-primary btn-sm" onclick="twMoveFilesTool()">Move to Storage</button>' : '📦 No files inside the data — all photos and PDFs are in Storage ✓'; b.insertAdjacentElement('afterend', fz); } } catch (e) {} } }, 300); return r; }; window.twSpeedCheck.__slow = 1;
  }

  /* ═════════ keep it drawn ═════════ */
  function tick() { if (!window.CU) return; draw(); applyLayout(); }
  try { TWUI.ensure('tb-pins', tick); TWBus.on('page', function () { var w = $i('tw-pins'); if (w) { w.__sig = ''; } draw(); }); } catch (e) { setInterval(tick, 1500); }
  setTimeout(tick, 1200);

  /* ═════════ styles ═════════ */
  var st = document.createElement('style'); st.id = 'tw-pins-css';
  st.textContent = ''
    + '#topbar-center{flex:1 1 auto!important;min-width:0!important;max-width:none!important;display:flex;align-items:center}'
    + '#tw-pins{display:flex;align-items:center;gap:6px;flex:1 1 auto;min-width:0;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;padding:2px 4px;margin-left:8px;mask-image:linear-gradient(90deg,#000 calc(100% - 24px),transparent)}#tw-pins::-webkit-scrollbar{display:none}'
    + '.tw-pin{flex:0 0 auto;display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 11px;border-radius:10px;border:1px solid var(--b1,#e2e8f0);background:var(--bg1,#fff);color:var(--t1);font-size:12.5px;font-weight:600;cursor:pointer;white-space:nowrap;transition:transform .15s,box-shadow .15s,border-color .15s,background .15s}'
    + '.tw-pin b{font-weight:650;max-width:150px;overflow:hidden;text-overflow:ellipsis}.tw-pin span{font-size:15px}'
    + '.tw-pin:hover{border-color:color-mix(in srgb,var(--accent,#2563eb) 45%,transparent);box-shadow:0 4px 12px rgba(15,23,42,.08);transform:translateY(-1px)}'
    + '.tw-pin.on{background:color-mix(in srgb,var(--accent,#2563eb) 12%,var(--bg1,#fff));border-color:var(--accent,#2563eb)}'
    + '.tw-pin.sh{border-style:dashed}.tw-pin.sh::after{content:"👥";font-size:10px;margin-left:-2px;opacity:.7}'
    + '.tw-pin-add,.tw-pin-cfg{color:var(--t3);border-style:dashed;font-weight:700}.tw-pin-add:hover,.tw-pin-cfg:hover{color:var(--accent,#2563eb)}'
    + '@keyframes twPinIn{0%{transform:scale(.6);opacity:0}70%{transform:scale(1.08)}100%{transform:none;opacity:1}}.tw-pin.new{animation:twPinIn .4s cubic-bezier(.2,.8,.2,1)}'
    + '.tw-pinm{position:fixed;z-index:2147482500;min-width:220px;background:var(--bg1,#fff);border:1px solid var(--b1,#e2e8f0);border-radius:12px;box-shadow:0 18px 40px -10px rgba(15,23,42,.3);padding:5px;animation:twPinIn .14s ease-out}'
    + '.tw-pinm button{display:block;width:100%;text-align:left;border:0;background:none;padding:8px 10px;border-radius:8px;font-size:13px;cursor:pointer;color:var(--t1)}.tw-pinm button:hover{background:color-mix(in srgb,var(--accent,#2563eb) 10%,transparent)}.tw-pinm hr{border:0;border-top:1px solid var(--b1,#e2e8f0);margin:4px 0}'
    + '.tw-tb-off{display:none!important}'
    + '.tw-tbl-l{display:grid;gap:4px}.tw-tbl-r{display:flex;justify-content:space-between;align-items:center;padding:6px 8px;border:1px solid var(--b1,#e2e8f0);border-radius:10px}.tw-tbl-r label{display:flex;gap:8px;align-items:center;font-size:13.5px;cursor:pointer}'
    + '.tw-slow{width:100%;border-collapse:collapse;font-size:13px}.tw-slow td,.tw-slow th{padding:5px 8px;border-bottom:1px solid var(--b1,#e2e8f0);text-align:left}'
    + '@media (max-width:768px){#tw-pins{display:none}}';
  (document.head || document.documentElement).appendChild(st);
})();
