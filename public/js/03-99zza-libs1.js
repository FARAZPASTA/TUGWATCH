/* ═══════════════════════════════════════════════════════════════════════
   TugWatch 9.99.39 — drag, charts, real-device speed, keyboard
   ✋ SortableJS (github.com/SortableJS/Sortable, MIT)
      • drag your top-bar pins into any order
      • Dashboard › "✋ Arrange": drag the blocks; 🎨 Customise › Dashboard rows drag too
      • ⚙ Top bar layout: drag the buttons into order
   📈 Apache ECharts (github.com/apache/echarts, Apache-2.0)
      • 📊 Cost per vessel › By type: stacked bars per boat, hover for figures, save as picture
      • › Month by month: cost by type per month + diesel litres line, zoom with the slider
   🩺 web-vitals (github.com/GoogleChrome/web-vitals, Apache-2.0)
      • measures this device's real tap delay (INP), page jumping (CLS) and first load (LCP);
        shown at the top of 🐢 Slow taps
   ⌨️ hotkeys-js (github.com/jaywcjlove/hotkeys-js, MIT) — on a computer:
      Alt+1…9 open pin 1…9 · Ctrl/⌘+S save the open form · N quick actions (＋) ·
      D Dashboard · ? list of shortcuts   (not while typing, except Ctrl/⌘+S)
   Every library is fetched only the first time its feature is used.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__twLibs1) return; window.__twLibs1 = 1;
  var $i = function (id) { return document.getElementById(id); };
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function toastx(t, c) { try { toast(t, c || 'var(--ok)'); } catch (e) {} }

  /* ═════════ shared: fetch a library once, when needed ═════════ */
  var LD = {};
  window.twNeed = function (src) {
    if (LD[src]) return LD[src];
    LD[src] = new Promise(function (res, rej) {
      if (/\.css$/.test(src)) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = src; l.onload = res; l.onerror = res; document.head.appendChild(l); return; }
      var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { delete LD[src]; rej(new Error('Could not load ' + src)); }; document.head.appendChild(s);
    });
    return LD[src];
  };
  function fine() { return window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches; }

  /* ═════════ ✋ drag ═════════ */
  function sortable(el, opts) { return twNeed('vendor/sortable.min.js').then(function () { if (el.__twSort) { try { el.__twSort.destroy(); } catch (e) {} } el.__twSort = Sortable.create(el, Object.assign({ animation: 180, ghostClass: 'tw-sort-ghost', chosenClass: 'tw-sort-chosen', delay: 120, delayOnTouchOnly: true }, opts)); return el.__twSort; }); }

  /* pins */
  function pinsDrag() {
    var w = $i('tw-pins'), A = window.__twPinsApi; if (!w || !A || w.__twSortSig === w.__sig) return; w.__twSortSig = w.__sig;
    if (!w.querySelector('.tw-pin[data-i]:not(.sh)')) return;
    sortable(w, { draggable: '.tw-pin[data-i]:not(.sh)', filter: '.tw-pin-add,.tw-pin-cfg', onEnd: function () {
      var P = A.all(), order = [].map.call(w.querySelectorAll('.tw-pin[data-i]:not(.sh)'), function (b) { return P[+b.getAttribute('data-i')]; }).filter(Boolean);
      var M = A.mine(); if (order.length === M.length) A.setMine(order.map(function (p) { var q = Object.assign({}, p); delete q.sh; return q; }));
    } });
    [].forEach.call(w.querySelectorAll('.tw-pin[draggable]'), function (b) { b.removeAttribute('draggable'); b.ondragstart = b.ondragover = b.ondrop = null; });
  }

  /* 🎨 Customise › Dashboard rows */
  function czDash() {
    var C = window.__twCzApi, rows = document.querySelectorAll('#tw-cz .tw-cz-mi [data-dh]'); if (!C || !rows.length) return;
    var box = rows[0].closest('.tw-cz-mi').parentElement; if (!box || box.__twSorted) return; box.__twSorted = 1;
    [].forEach.call(box.querySelectorAll('.tw-cz-mi'), function (r) { r.style.cursor = 'grab'; });
    sortable(box, { draggable: '.tw-cz-mi', onEnd: function () {
      var keys = [].map.call(box.querySelectorAll('.tw-cz-mi [data-dh]'), function (x) { return x.getAttribute('data-dh'); });
      var m = C.mine(), d = m.dash || {}; m.dash = { order: keys, hide: d.hide || [] }; C.savePrefs(m); C.applyAll();
    } });
  }

  /* Dashboard › ✋ Arrange */
  var arranging = false;
  function dashBtn() {
    var d = $i('p-dashboard'), ex = document.querySelector('.tw-arr-btn'); if (ex) ex.style.display = d && d.classList.contains('on') ? '' : 'none'; if (!d || !d.classList.contains('on') || !window.__twCzApi || ex || !fine()) return;
        var b = document.createElement('button'); b.className = 'btn btn-ghost btn-sm tw-arr-btn'; b.textContent = '✋ Arrange'; b.title = 'Drag the blocks of your Dashboard into any order';
    b.onclick = function () { arranging ? stopArr(b) : startArr(b); };
    b.classList.add('tw-arr-float'); document.body.appendChild(b);   /* a small floating button at the bottom of the Dashboard */
  }
  function startArr(b) {
    var C = window.__twCzApi, d = $i('p-dashboard'), bl = C.dashBlocks(); if (!bl.length) return;
    arranging = true; b.textContent = '✅ Done'; b.classList.add('btn-primary');
    /* put them in the order they show, then let them be dragged */
    bl.slice().sort(function (a, z) { return (+getComputedStyle(a.el).order || 0) - (+getComputedStyle(z.el).order || 0); }).forEach(function (x) { x.el.style.order = ''; d.appendChild(x.el); x.el.classList.add('tw-arr-it'); x.el.setAttribute('data-tw-key', x.key); });
    d.classList.add('tw-arranging');
    sortable(d, { draggable: '.tw-arr-it', delay: 0 });
    toastx('✋ Drag the blocks — press ✅ Done when finished', 'var(--accent)');
  }
  function stopArr(b) {
    var C = window.__twCzApi, d = $i('p-dashboard'); arranging = false; b.textContent = '✋ Arrange'; b.classList.remove('btn-primary');
    var keys = [].map.call(d.querySelectorAll('.tw-arr-it'), function (x) { return x.getAttribute('data-tw-key'); });
    [].forEach.call(d.querySelectorAll('.tw-arr-it'), function (x) { x.classList.remove('tw-arr-it'); });
    d.classList.remove('tw-arranging'); try { d.__twSort && d.__twSort.destroy(); d.__twSort = null; } catch (e) {}
    var m = C.mine(), dd = m.dash || {}; m.dash = { order: keys, hide: dd.hide || [] }; C.savePrefs(m); C.applyAll();
    toastx('✋ Dashboard order saved');
  }

  /* ⚙ Top bar layout list */
  function tbList() {
    var l = document.querySelector('#tw-tbl .tw-tbl-l'); if (!l || l.__twSorted) return; l.__twSorted = 1;
    [].forEach.call(l.querySelectorAll('.tw-tbl-r'), function (r) { r.style.cursor = 'grab'; });
    sortable(l, { draggable: '.tw-tbl-r', onEnd: function () {
      /* translate the new order into the ▲/▼ clicks the window already understands */
      var ids = [].map.call(l.querySelectorAll('.tw-tbl-r input[data-id]'), function (x) { return x.getAttribute('data-id'); });
      l.__twOrder = ids; var sv = $i('tw-tbl-save'); if (sv && !sv.__twHook) { sv.__twHook = 1; var o = sv.onclick; sv.onclick = function () { o && o.apply(this, arguments); try { if (l.__twOrder) { DB.masterConfig.topbar.order = l.__twOrder; saveDB(); TWSync.syncNow(['masterConfig']); } } catch (e) {} }; }
    } });
  }

  /* ═════════ 📈 charts in Cost per vessel ═════════ */
  var EC = 'vendor/echarts.min.js';
  function rs(n) { return '₹' + Math.round(n).toLocaleString('en-IN'); }
  function chart(host, opt) {
    twNeed(EC).then(function () {
      if (!host.isConnected) return;
      var dark = document.documentElement.getAttribute('data-theme') === 'dark' || document.body.classList.contains('dark');
      var c = echarts.init(host, dark ? 'dark' : null, { renderer: 'canvas' });
      opt.backgroundColor = 'transparent'; opt.toolbox = { right: 6, feature: { saveAsImage: { title: 'Save picture', name: 'TugWatch cost' } } };
      opt.textStyle = { fontFamily: 'inherit' };
      c.setOption(opt);
      var ro = new ResizeObserver(function () { try { c.resize(); } catch (e) {} }); ro.observe(host);
      var mo = setInterval(function () { if (!host.isConnected) { clearInterval(mo); ro.disconnect(); try { c.dispose(); } catch (e) {} } }, 2000);
    }).catch(function () { host.innerHTML = '<div style="color:var(--t3);font-size:12px">Chart could not load (offline?)</div>'; });
  }
  function dcCharts() {
    var box = document.querySelector('#tw-dc .tw-bx'); if (!box || typeof twDayCost !== 'function' || !window.__twDcCols) return;
    var types = box.querySelector('.tw-dct-bars'), months = box.querySelector('.tw-dcm');
    var F = ($i('dc-f') || {}).value, T = ($i('dc-t') || {}).value, sh = __twDcCols();
    if (types && !box.querySelector('.tw-ec-t')) {
      var h = document.createElement('div'); h.className = 'tw-ec tw-ec-t'; h.style.height = Math.max(260, 48 + 34 * 12) + 'px'; types.insertAdjacentElement('beforebegin', h);
      var D = twDayCost(F, T), rows = D.rows.slice(0, 40); h.style.height = Math.max(240, 70 + rows.length * 30) + 'px';
      chart(h, { tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: function (v) { return rs(v); } }, legend: { type: 'scroll', top: 0, left: 8, right: 44 }, grid: { left: 8, right: 24, top: 34, bottom: 8, containLabel: true },
        xAxis: { type: 'value', axisLabel: { formatter: function (v) { return v >= 1e5 ? (v / 1e5).toFixed(1) + 'L' : v >= 1e3 ? Math.round(v / 1e3) + 'k' : v; } } },
        yAxis: { type: 'category', inverse: true, data: rows.map(function (v) { return v.name; }) },
        series: sh.filter(function (c) { return rows.some(function (v) { return v[c[0]] > 0; }); }).map(function (c) { return { name: c[1].replace(/^\S+ /, ''), type: 'bar', stack: 'all', itemStyle: { color: c[2] }, emphasis: { focus: 'series' }, data: rows.map(function (v) { return Math.round(v[c[0]]); }) }; }) });
      types.style.display = 'none';
      var tg = document.createElement('button'); tg.className = 'btn btn-ghost btn-sm'; tg.textContent = '▤ Simple bars'; tg.style.margin = '4px 0'; tg.onclick = function () { var s = types.style.display === 'none'; types.style.display = s ? '' : 'none'; h.style.display = s ? 'none' : ''; tg.textContent = s ? '📈 Chart' : '▤ Simple bars'; }; h.insertAdjacentElement('beforebegin', tg);
    }
    if (months && !box.querySelector('.tw-ec-m')) {
      var h2 = document.createElement('div'); h2.className = 'tw-ec tw-ec-m'; h2.style.height = '320px'; months.insertAdjacentElement('beforebegin', h2); months.style.display = 'none';
      var vsel = ($i('dc-v') || {}).value || '', end = T || new Date().toISOString().slice(0, 10), M = [];
      for (var i = 11; i >= 0; i--) { var dd = new Date(end.slice(0, 7) + '-01T12:00:00'); dd.setMonth(dd.getMonth() - i); var f = dd.toISOString().slice(0, 10), e = new Date(dd.getFullYear(), dd.getMonth() + 1, 0, 12).toISOString().slice(0, 10); M.push([f.slice(0, 7), f, e]); }
      var R = M.map(function (m) { var x = twDayCost(m[1], m[2]), o = { m: m[0], litres: 0 }; sh.forEach(function (c) { o[c[0]] = 0; }); x.rows.forEach(function (v) { if (vsel && v.vid !== vsel) return; sh.forEach(function (c) { o[c[0]] += v[c[0]]; }); o.litres += v.litres || 0; }); return o; });
      var lab = R.map(function (r) { return new Date(r.m + '-15').toLocaleString('en-IN', { month: 'short', year: '2-digit' }); });
      var ser = sh.filter(function (c) { return R.some(function (r) { return r[c[0]] > 0; }); }).map(function (c) { return { name: c[1].replace(/^\S+ /, ''), type: 'bar', stack: 'm', itemStyle: { color: c[2] }, emphasis: { focus: 'series' }, data: R.map(function (r) { return Math.round(r[c[0]]); }) }; });
      if (R.some(function (r) { return r.litres > 0; })) ser.push({ name: 'Diesel litres', type: 'line', yAxisIndex: 1, smooth: true, symbolSize: 6, itemStyle: { color: '#ea580c' }, lineStyle: { width: 3 }, data: R.map(function (r) { return Math.round(r.litres); }) });
      chart(h2, { tooltip: { trigger: 'axis' }, legend: { type: 'scroll', top: 0, left: 8, right: 44 }, grid: { left: 8, right: 8, top: 34, bottom: 46, containLabel: true }, dataZoom: [{ type: 'slider', height: 18, bottom: 6 }, { type: 'inside' }],
        xAxis: { type: 'category', data: lab }, yAxis: [{ type: 'value', axisLabel: { formatter: function (v) { return v >= 1e5 ? (v / 1e5).toFixed(1) + 'L' : v >= 1e3 ? Math.round(v / 1e3) + 'k' : v; } } }, { type: 'value', name: 'litres', splitLine: { show: false } }], series: ser });
      var tg2 = document.createElement('button'); tg2.className = 'btn btn-ghost btn-sm'; tg2.textContent = '▤ Simple bars'; tg2.style.margin = '4px 0'; tg2.onclick = function () { var s = months.style.display === 'none'; months.style.display = s ? '' : 'none'; h2.style.display = s ? 'none' : ''; tg2.textContent = s ? '📈 Chart' : '▤ Simple bars'; }; h2.insertAdjacentElement('beforebegin', tg2);
    }
  }

  /* ═════════ 🩺 web-vitals ═════════ */
  var VT = {}; try { VT = JSON.parse(localStorage.getItem('tw_vitals') || '{}'); } catch (e) {}
  function keepV(m) { VT[m.name] = { v: Math.round(m.name === 'CLS' ? m.value * 1000 : m.value), r: m.rating, at: Date.now(), pg: ((document.querySelector('.page.on') || {}).id || '').replace(/^p-/, '') }; try { localStorage.setItem('tw_vitals', JSON.stringify(VT)); } catch (e) {} }
  setTimeout(function () { twNeed('vendor/web-vitals.iife.js').then(function () { try { var W = window.webVitals; W.onINP(keepV, { reportAllChanges: true }); W.onCLS(keepV, { reportAllChanges: true }); W.onLCP(keepV); } catch (e) {} }).catch(function () {}); }, 6000);
  window.twVitals = function () { return VT; };
  setInterval(function () {
    var b = document.querySelector('#tw-slow .tw-bx'); if (!b || b.querySelector('.tw-vit')) return;
    var g = function (k, unit, lab, good, poor) { var x = VT[k]; if (!x) return '<span>' + lab + ': —</span>'; var c = x.v <= good ? '#16a34a' : x.v <= poor ? '#d97706' : '#dc2626'; return '<span>' + lab + ': <b style="color:' + c + '">' + (k === 'CLS' ? (x.v / 1000).toFixed(2) : x.v + ' ' + unit) + '</b></span>'; };
    var d = document.createElement('div'); d.className = 'tw-vit'; d.style.cssText = 'display:flex;gap:14px;flex-wrap:wrap;font-size:13px;padding:8px 10px;border-radius:10px;background:var(--bg2,#f1f5f9);margin-bottom:8px';
    d.innerHTML = '🩺 This device — ' + g('INP', 'ms', 'tap delay', 200, 500) + g('CLS', '', 'page jumping', 100, 250) + g('LCP', 'ms', 'first load', 2500, 4000) + '<small style="color:var(--t3)">green good · orange so-so · red slow</small>';
    b.insertBefore(d, b.firstChild);
  }, 800);

  /* ═════════ ⌨️ shortcuts ═════════ */
  function typing() { var a = document.activeElement; return a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable); }
  setTimeout(function () {
    if (!fine()) return;
    twNeed('vendor/hotkeys.min.js').then(function () {
      hotkeys.filter = function (e) { var t = e.target || e.srcElement; var inField = /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable; return !inField || ((e.ctrlKey || e.metaKey) && /^s$/i.test(e.key)); };
      hotkeys('ctrl+s,command+s', function (e) { var b = document.querySelector('.overlay.on .modal-footer .btn-primary, .modal-overlay .modal-footer .btn-primary, .overlay.on .modal .btn-primary'); if (!b) return; e.preventDefault(); b.click(); });
      for (var n = 1; n <= 9; n++) (function (k) { hotkeys('alt+' + k, function (e) { var A = window.__twPinsApi; if (!A) return; var p = A.all()[k - 1]; if (p) { e.preventDefault(); A.open(p); } }); })(n);
      hotkeys('n', function (e) { if (typing() || !window.CU) return; var f = $i('fab-main'); if (f) { e.preventDefault(); f.click(); } });
      hotkeys('d', function (e) { if (typing() || !window.CU) return; e.preventDefault(); try { go('dashboard'); } catch (x) {} });
      hotkeys('shift+/', function (e) { if (typing()) return; e.preventDefault(); keysHelp(); });
    }).catch(function () {});
  }, 4000);
  function keysHelp() {
    var k = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl', R = [[k + ' K  or  /', 'Search anything'], [k + ' S', 'Save the open form'], ['Alt 1 … 9', 'Open top-bar pin 1 … 9'], ['N', 'Quick actions (＋)'], ['D', 'Dashboard'], ['Esc', 'Close a pop-up'], ['?', 'This list']];
    window.__twBox('tw-keys', '⌨️ Keyboard shortcuts', 'On a computer, when you are not typing in a box', '<div class="tw-keys">' + R.map(function (r) { return '<div><kbd>' + E(r[0]) + '</kbd><span>' + E(r[1]) + '</span></div>'; }).join('') + '</div>', 440);
  }
  window.twKeysHelp = keysHelp;

  /* ═════════ keep things wired ═════════ */
  try { TWUI.ensure('libs1', function () { pinsDrag(); dashBtn(); }); } catch (e) {}
  setInterval(function () { pinsDrag(); czDash(); tbList(); dcCharts(); }, 700);
  try { TWBus.on('page', function () { setTimeout(dashBtn, 50); if (arranging) { var b = document.querySelector('.tw-arr-btn'); arranging = false; if (b) stopArr(b); } }); } catch (e) {}

  var st = document.createElement('style'); st.id = 'tw-libs1-css';
  st.textContent = '.tw-sort-ghost{opacity:.35!important;outline:2px dashed var(--accent,#2563eb)}.tw-sort-chosen{box-shadow:0 12px 28px rgba(15,23,42,.22)!important}'
    + '#p-dashboard.tw-arranging .tw-arr-it{outline:2px dashed color-mix(in srgb,var(--accent,#2563eb) 55%,transparent);outline-offset:3px;cursor:grab;border-radius:12px}#p-dashboard.tw-arranging .tw-arr-it *{pointer-events:none}'
    + '.tw-arr-float{position:fixed;left:calc(var(--sbw,260px) + 24px);bottom:22px;z-index:60;box-shadow:0 6px 16px rgba(15,23,42,.15);background:var(--s1,#fff)!important;border:1px solid var(--b1,#e2e8f0)!important;display:inline-flex!important}'
    + '.tw-ec{width:100%;margin:6px 0 10px;border:1px solid var(--b1,#e2e8f0);border-radius:12px;padding:6px;box-sizing:border-box}'
    + '.tw-keys>div{display:flex;gap:12px;align-items:center;padding:7px 0;border-bottom:1px dashed var(--b1,#e2e8f0)}.tw-keys kbd{font:700 12px ui-monospace,monospace;background:var(--bg2,#f1f5f9);border:1px solid var(--b2,#cbd5e1);border-bottom-width:2px;border-radius:6px;padding:2px 8px;min-width:96px;text-align:center}';
  (document.head || document.documentElement).appendChild(st);
})();
