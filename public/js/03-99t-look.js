/* ═══════════════════════════════════════════════════════════════════════
   9.92.0 — Look & feel
   U1 home screen: 5 big tiles, full dashboard one tap away
   U2 menu: 8 groups that open and close (favourites stay on top)
   U3 tug status colours: green working · blue at port · orange off hire · red breakdown
   U4 ticker: urgent only (switch to All), tap a message → the exact record
   U5 dark mode: proper contrast + Auto (dark from 7 pm to 6:30 am)
   U7 empty pages say what the page is for and offer Start
   U8 tug photo + status on tug cards and next to every tug picker
   U9 company cards: bank accounts folded, extra buttons under ⋯ More
   U10 one look for every form: fields, required marks, save bar
   E1 page slide-in + loading skeleton   E2 ✓ on the button you pressed
   E3 dashboard numbers count up         E4 only the most urgent alert pulses
   E5 live tug map                       E6 swipe alerts on phone (→ done, ← snooze)
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function L(k) { return (window.DB && DB[k] || []).filter(Boolean); }
  function boss() { return !!(window.CU && /master|admin/i.test(CU.role || '')); }
  function who() { return (window.CU && (CU.username || CU.name)) || 'x'; }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function photoOf(v) { var p = v && ((Array.isArray(v.photos) && v.photos[0]) || v.photo || v.specPhoto); return p ? (typeof twPhotoSrc === 'function' ? twPhotoSrc(p) : (p.url || p.data || p)) : ''; }
  function curPage() { var p = document.querySelector('.page.on'); return p ? p.id.replace(/^p-/, '') : ''; }
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ═════════════ U3 · tug status ═════════════ */
  var ST = { work: ['#16a34a', 'Working', '🟢'], port: ['#2563eb', 'At port', '🔵'], off: ['#f59e0b', 'Off hire', '🟠'], down: ['#dc2626', 'Breakdown', '🔴'] };
  var whereCache = { t: 0, m: {} };
  function whereMap() {
    if (Date.now() - whereCache.t < 5000) return whereCache.m;
    var m = {}; try { (window.TWPC ? TWPC.whereNow() : []).forEach(function (w) { if (w && w.v) m[w.v.id] = w; }); } catch (e) {}
    whereCache = { t: Date.now(), m: m }; return m;
  }
  function tugStatus(vid) {
    var v = L('vessels').filter(function (x) { return x.id === vid; })[0] || {};
    var oh = null; try { oh = typeof twOffHireNow === 'function' ? twOffHireNow(vid) : null; } catch (e) {}
    var bd = L('engBreakdowns').some(function (b) { return b.vessel === vid && /^open/i.test(b.status || '') && !b.fixedOn; });
    var s = String(v.status || '');
    var k = (oh && /breakdown/i.test(oh.reason || '')) || /breakdown|not operational|under repair/i.test(s) ? 'down'
      : oh || /off.?hire|lay.?up|dry.?dock|idle/i.test(s) ? 'off'
      : bd ? 'down' : null;
    var w = whereMap()[vid], why = '';
    if (!k) k = w && w.t === 'at' ? 'port' : 'work';
    /* “sailing” only while the port clearance is fresh: once the voyage is older than the set days,
       or the fuel log has a later day, the tug has got there — the arrival just was not entered */
    var sail = k === 'work' && w && w.t === 'sail', lastLog = lastLogOf(vid), sd = +(((DB.masterConfig || {}).rules || {}).sailDays) || 2;
    if (sail && (w.since < addD(td(), -sd) || (lastLog && lastLog.date > w.since))) { sail = false; why = 'The last port clearance (' + w.since + ') says ' + (w.from ? w.from + ' → ' : '') + w.port + ', but no arrival is entered in Port calls.'; }
    else if (sail) why = 'From the port clearance of ' + w.since + (w.from ? ' (' + w.from + ' → ' + w.port + ')' : '') + ' — becomes “at port” when the arrival is entered in Port calls.';
    var at = !sail && k === 'work' && lastLog && lastLog.loc && lastLog.date >= addD(td(), -2) ? lastLog.loc : '';
    if (at && !why) why = 'From the fuel log of ' + lastLog.date + '.';
    var text = ST[k][1] + (k === 'port' && w ? ' · ' + w.port : sail ? ' · sailing to ' + w.port : at ? ' · ' + at : k === 'off' && oh ? ' · ' + (oh.reason || '') : '');
    return { k: k, color: ST[k][0], label: ST[k][1], dot: ST[k][2], text: text, where: w, why: why };
  }
  window.twTugStatus = tugStatus;
  function addD(d, n) { var x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); }
  var logCache = { rev: -1, h: null, m: {} };
  function lastLogOf(vid) {
    var H = (window.DB && DB.hsd) || {};
    if (logCache.h !== H || logCache.rev !== window.__twDataRev) {
      var m = {}; Object.keys(H).forEach(function (k) { var e = H[k]; if (!e || !e.vessel || !e.date) return; var c = m[e.vessel]; if (c && c.date >= e.date) return; var tr = (e.trips || []).filter(Boolean), t = tr[tr.length - 1] || {}; m[e.vessel] = { date: e.date, loc: String(t.loc || t.location || e.location || '').trim() }; });
      logCache = { rev: window.__twDataRev, h: H, m: m };
    }
    return logCache.m[vid] || null;
  }
  function dot(st, size) { return '<i class="tw-sdot" style="background:' + st.color + ';width:' + (size || 10) + 'px;height:' + (size || 10) + 'px" title="' + E(st.text) + '"></i>'; }

  /* U3 + U8 on the tug list */
  function decorateTugCards() {
    [].forEach.call(document.querySelectorAll('.vacc[id^="vc-"]'), function (el) { statusOne(el); });
  }
  if (window.TWCard) TWCard.use('status', function (el) { statusOne(el); });
  function statusOne(el) {
    (function () {
      var vid = el.id.slice(3), v = L('vessels').filter(function (x) { return x.id === vid; })[0]; if (!v) return;
      var st = tugStatus(vid), ph = photoOf(v), sig = st.k + '|' + st.text + '|' + st.why + '|' + ph.slice(0, 60);
      if (el.dataset.twSt === sig) return; el.dataset.twSt = sig;
      el.style.borderLeft = '5px solid ' + st.color;
      var ic = el.querySelector('.vacc-icon');
      if (ic) { ic.classList.add('tw-vph'); ic.innerHTML = (ph ? '<img src="' + E(ph) + '" alt="" loading="lazy">' : '<span>🚢</span>') + dot(st, 12); }
      var desc = el.querySelector('.vacc-desc'), chip = el.querySelector('.tw-st-chip');
      if (!chip && desc) { chip = document.createElement('span'); chip.className = 'tw-st-chip'; desc.parentNode.appendChild(chip); }
      if (chip) { chip.style.color = st.color; chip.style.borderColor = st.color; chip.textContent = st.dot + ' ' + st.text; chip.title = st.why || ''; }
    })();
  }

  /* U8 · photo + status next to any tug picker */
  function isVesselSelect(s) {
    if (s.dataset.twVs != null) return s.dataset.twVs === '1';
    var ids = {}; L('vessels').forEach(function (v) { ids[v.id] = 1; });
    var n = [].filter.call(s.options, function (o) { return ids[o.value]; }).length;
    s.dataset.twVs = n >= 2 ? '1' : '0'; return n >= 2;
  }
  function pickerChip(s) {
    var vid = s.value, v = L('vessels').filter(function (x) { return x.id === vid; })[0];
    var chip = s.parentNode && s.parentNode.querySelector(':scope > .tw-vpk[data-for="' + (s.id || '') + '"]');
    if (!v) { if (chip) chip.remove(); return; }
    if (!chip) { chip = document.createElement('span'); chip.className = 'tw-vpk'; chip.setAttribute('data-for', s.id || ''); s.insertAdjacentElement('afterend', chip); }
    var st = tugStatus(vid), ph = photoOf(v);
    chip.innerHTML = (ph ? '<img src="' + E(ph) + '" alt="">' : '<b>🚢</b>') + '<span>' + dot(st, 8) + ' ' + E(st.text) + '</span>';
  }
  document.addEventListener('change', function (e) { var s = e.target; if (s && s.tagName === 'SELECT' && isVesselSelect(s)) pickerChip(s); }, true);
  function sweepPickers() {
    [].forEach.call(document.querySelectorAll('.overlay.on select, .page.on .modal select'), function (s) { if (s.offsetParent && isVesselSelect(s) && s.value && !(s.parentNode.querySelector(':scope > .tw-vpk'))) pickerChip(s); });
  }

  /* ═════════════ U2 · menu groups ═════════════ */
  var GROUPS = [
    ['home', '🏠 Home', ['OVERVIEW']],
    ['fleet', '🚢 Fleet & operations', ['FLEET', 'OPERATIONS', 'FLEET ASSETS']],
    ['stores', '📦 Stores & fuel', ['MATERIALS']],
    ['people', '👷 Crew & staff', ['PEOPLE', 'STAFF', 'HR']],
    ['docs', '📁 Documents', ['DOCUMENTS', 'TEMPLATES', 'COMPLIANCE']],
    ['money', '💰 Money', ['COMMERCIAL']],
    ['reports', '📊 Reports', ['REPORTS']],
    ['master', '🛡️ Master', ['ADMIN TOOLS']]
  ];
  function secName(s) { return String(s.dataset.czo || s.textContent || '').replace(/[^\w &]/g, '').replace(/\s+/g, ' ').trim().toUpperCase(); }
  function groupOf(s) { var n = secName(s); for (var i = 0; i < GROUPS.length; i++) if (GROUPS[i][2].indexOf(n) >= 0) return GROUPS[i][0]; return ''; }
  function navRoot() { var it = document.querySelector('#sidebar .nav-item[data-page]:not(.tw-fav-clone)'); return it && it.parentNode; }
  function customOrder() { var mc = window.DB && DB.masterConfig || {}; var a = mc.cz && mc.cz.menu || {}, b = mc.czStaff && mc.czStaff.menu || {}; return (a.secOrder && a.secOrder.length) || (b.secOrder && b.secOrder.length) || (a.layout && Object.keys(a.layout).length) || (b.layout && Object.keys(b.layout).length); }
  function openSet() { try { return JSON.parse(ls('tw_ng_open_' + who()) || 'null'); } catch (e) { return null; } }
  function saveOpen(o) { ls('tw_ng_open_' + who(), JSON.stringify(o)); }
  function hiddenByOthers(el) { return el.style.display === 'none' || el.classList.contains('tw-c-hide') || el.classList.contains('tw-acc-empty') || el.hidden; }
  var navSig = '';
  function arrangeNav() {
    var root = navRoot(); if (!root || document.body.classList.contains('cz-on')) { [].forEach.call(document.querySelectorAll('.tw-ngc'), function (x) { x.classList.remove('tw-ngc'); }); return; }
    var secs = [].filter.call(root.children, function (x) { return x.classList.contains('nav-section') && x.id !== 'tw-fav-sec'; });
    if (!secs.length) return;
    /* blocks of section + its items */
    var blocks = secs.map(function (s) { var items = [], x = s.nextElementSibling; while (x && !x.classList.contains('nav-section')) { if (!x.classList.contains('tw-ng')) items.push(x); x = x.nextElementSibling; } return { s: s, g: groupOf(s), items: items }; });
    var last = 'home'; blocks.forEach(function (b) { if (!b.g) b.g = last; last = b.g; });
    var order = GROUPS.map(function (g) { return g[0]; });
    if (!customOrder()) {
      var want = blocks.slice().sort(function (a, b) { return order.indexOf(a.g) - order.indexOf(b.g) || blocks.indexOf(a) - blocks.indexOf(b); });
      if (want.some(function (b, i) { return b !== blocks[i]; })) {
        var anchor = blocks[0].s.previousElementSibling; while (anchor && anchor.classList.contains('tw-ng')) anchor = anchor.previousElementSibling;
        want.forEach(function (b) { var ref = anchor ? anchor.nextSibling : root.firstChild; root.insertBefore(b.s, ref); anchor = b.s; b.items.forEach(function (it) { root.insertBefore(it, anchor.nextSibling); anchor = it; }); });
        blocks = want;
      }
    }
    /* which groups have something the person can see */
    var hadC = [].slice.call(root.querySelectorAll('.tw-ngc'));   /* 10.0: change only what differs (it used to remove and re-add the class on every menu item every 0.7 s) */
    var vis = {}, active = '';
    blocks.forEach(function (b) { b.items.forEach(function (it) { if (it.matches('.nav-item[data-page]') && !hiddenByOthers(it)) { vis[b.g] = (vis[b.g] || 0) + 1; if (it.classList.contains('active') || it.classList.contains('on') || it.getAttribute('data-page') === curPage()) active = b.g; } }); });
    var open = openSet(); if (!open) { open = { home: 1 }; }
    if (active && !open[active]) { open[active] = 1; saveOpen(open); }
    /* headers before the first section of each group run */
    var sig = blocks.map(function (b) { return b.g + ':' + (vis[b.g] || 0); }).join(',') + '|' + JSON.stringify(open);
    var heads = [].slice.call(root.querySelectorAll(':scope > .tw-ng'));
    if (sig !== navSig || heads.length === 0) {
      heads.forEach(function (h) { h.remove(); });
      var seen = {};
      blocks.forEach(function (b) {
        if (seen[b.g]) return; seen[b.g] = 1;
        var g = GROUPS.filter(function (x) { return x[0] === b.g; })[0] || ['more', '➕ More', []];
        var h = document.createElement('div'); h.className = 'tw-ng'; h.setAttribute('data-g', b.g);
        h.innerHTML = '<span>' + g[1] + '</span><small>' + (vis[b.g] || 0) + '</small><b>' + (open[b.g] ? '▾' : '▸') + '</b>';
        h.onclick = function () { var o = openSet() || { home: 1 }; if (o[b.g]) delete o[b.g]; else o[b.g] = 1; saveOpen(o); navSig = ''; arrangeNav(); };
        root.insertBefore(h, b.s);
      });
      navSig = sig;
    }
    [].forEach.call(root.querySelectorAll(':scope > .tw-ng'), function (h) { var g = h.getAttribute('data-g'); h.classList.toggle('tw-ng-open', !!open[g]); h.style.display = vis[g] ? '' : 'none'; });
    /* close: hide sections & items of closed groups */
    var wantC = new Set(); blocks.forEach(function (b) { if (open[b.g]) return; wantC.add(b.s); b.items.forEach(function (it) { wantC.add(it); }); });
    hadC.forEach(function (x) { if (!wantC.has(x)) x.classList.remove('tw-ngc'); });
    wantC.forEach(function (x) { if (!x.classList.contains('tw-ngc')) x.classList.add('tw-ngc'); });
  }
  window.twNavOpenAll = function (on) { var o = {}; if (on) GROUPS.forEach(function (g) { o[g[0]] = 1; }); else o.home = 1; saveOpen(o); navSig = ''; arrangeNav(); };

  /* ═════════════ U1 · home screen ═════════════ */
  /* 9.99.48: remembered until something is saved (or 30 s) — this ran every 0.7 s through 12 add-ons and made Firefox stutter */
  var ALN = { r: -1, t: 0, d: '', v: [] };
  function alertsNow() {
    var rv = window.__twDataRev || 0, now = Date.now(), dd = new Date().toDateString();
    if (ALN.r === rv && ALN.d === dd && now - ALN.t < 30000) return ALN.v;
    var v = []; try { v = (typeof twAlertItems === 'function' ? twAlertItems() : []).filter(function (i) { return !i.ack && !i.done; }); } catch (e) {}
    ALN = { r: rv, t: Date.now(), d: dd, v: v }; return v;
  }
  function fuelToday() {
    var V = L('vessels'), n = 0, lit = 0, y = new Date(Date.parse(td() + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10);
    try { var D = TWFuelCore.days(DB.hsd || {}); V.forEach(function (v) { if ((D[v.id] || []).some(function (d) { return d.date === td(); })) n++; }); } catch (e) {}
    try { var R = TWFuelCore.costs(DB.hsd || {}, DB.bunkerReceipts || [], V, {}, y, y); (R.per || []).forEach(function (p) { lit += p.litres || 0; }); } catch (e) {}
    return { n: n, of: V.length, lit: Math.round(lit) };
  }
  function myTasks() { var me = String((window.CU && CU.name) || '').toUpperCase(); return L('taskList').filter(function (t) { return t.status !== 'Done' && me && (String(t.assignedTo || '').toUpperCase().indexOf(me) === 0 || String(t.assignedId || '').toUpperCase() === me); }); }
  function lateTasks() { return L('taskList').filter(function (t) { return t.status !== 'Done' && t.due && t.due < td(); }); }
  window.TWHOME = { myTasks: myTasks, lateTasks: lateTasks };
  function heroHtml() {
    var V = L('vessels'), c = { work: 0, port: 0, off: 0, down: 0 }; V.forEach(function (v) { c[tugStatus(v.id).k]++; });
    var A = alertsNow(), urgent = A.filter(function (i) { return i.sev === 'overdue' || i.sev === 'urgent'; }).length;
    var exp = A.filter(function (i) { return (window.twIsExpiry ? twIsExpiry(i) : i.days != null) && i.days >= 0 && i.days <= 30; }).length;
    var f = fuelToday(), mine = myTasks(), late = lateTasks();
    var tile = function (cls, onclick, icon, big, lab, sub) { return '<button class="tw-hero-t ' + cls + '" onclick="' + onclick + '"><span class="tw-hero-i">' + icon + '</span><b class="tw-count">' + big + '</b><span class="tw-hero-l">' + lab + '</span><small>' + sub + '</small></button>'; };
    var h = '<div class="tw-hero-hi"><div><div class="tw-hero-g">' + greet() + ', ' + E(((window.CU && CU.name) || '').split(' ')[0]) + '</div><div class="tw-hero-d">' + E(new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })) + '</div></div>'
      + '<div class="tw-hero-q"><button onclick="go(\'quick\')">⚡ Quick entry</button><button onclick="go(\'fleet-map\')">🚢 Fleet status</button>' + (typeof openWhatsAppFleetBriefingModal === 'function' ? '<button onclick="openWhatsAppFleetBriefingModal()">📲 Briefing</button>' : '') + (boss() && typeof openDisasterRecoveryModal === 'function' ? '<button onclick="openDisasterRecoveryModal()">☁️ Backup</button>' : '') + '</div></div>'
      + '<div class="tw-hero">'
      + tile('t-fleet', "go('vessels')", '🚢', c.work + c.port, 'Tugs available', '<span style="color:#16a34a">● ' + c.work + ' working</span> <span style="color:#2563eb">● ' + c.port + ' at port</span>' + (c.off ? ' <span style="color:#d97706">● ' + c.off + ' off hire</span>' : '') + (c.down ? ' <span style="color:#dc2626">● ' + c.down + ' breakdown</span>' : ''))
      + tile(urgent ? 't-red' : 't-ok', "go('due')", '🔔', urgent, 'Need action', urgent ? 'overdue or due this week' : 'nothing urgent ✓')
      + tile(exp ? 't-amb' : 't-ok', "window.__twAl&&(__twAl.tile='month');go('due')", '📜', exp, 'Expiring in 30 days', 'certificates, crew, insurance')
      + tile(f.n < f.of ? 't-amb' : 't-ok', "go('fuel')", '⛽', f.n + '/' + f.of, 'Fuel logs today', (f.lit ? f.lit.toLocaleString('en-IN') + ' L used yesterday' : 'tap to enter'))
      + tile(mine.length ? 't-blue' : 't-ok', "go('tasklist')", '📋', mine.length, 'My tasks', boss() && late.length ? '<span style="color:#dc2626">' + late.length + ' late (all staff)</span>' : mine.length ? 'tap to see' : 'all clear ✓')
      + '</div>';
    try { if (window.TWWORK && TWWORK.homeCards) h += TWWORK.homeCards(); } catch (e) {}
    return h;
  }
  function greet() { var h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; }
  var heroSig = '', heroAt = 0;
  function buildHome(force) {
    var dash = $i('p-dashboard'); if (!dash || !window.DB || !window.CU) return;
    var hero = $i('tw-home');
    if (!hero) { hero = document.createElement('div'); hero.id = 'tw-home'; dash.insertBefore(hero, dash.firstChild); }
    if (!$i('tw-dash-tg')) {
      var tg = document.createElement('button'); tg.id = 'tw-dash-tg'; tg.className = 'tw-dash-tg';
      var paint = function () { var on = document.body.classList.contains('tw-dash-full'); tg.innerHTML = on ? '▴ Hide full dashboard' : '📊 Full dashboard ▾'; };
      tg.onclick = function () { var on = !document.body.classList.contains('tw-dash-full'); document.body.classList.toggle('tw-dash-full', on); ls('tw_dash_full_' + who(), on ? '1' : '0'); paint(); if (on) setTimeout(function () { countUp(dash); }, 30); };
      hero.insertAdjacentElement('afterend', tg);
      document.body.classList.toggle('tw-dash-full', ls('tw_dash_full_' + who()) === '1'); paint();
    }
    /* older versions put the dashboard into a fold: take it back out once */
    var more = $i('tw-dash-more'); if (more) { while (more.firstChild) dash.appendChild(more.firstChild); more.remove(); }
    /* the tiles are redrawn at most every 15 s, and only if something changed — no jumping */
    if (!force && Date.now() - heroAt < 15000) return;
    heroAt = Date.now();
    var html = heroHtml();
    if (force || html !== heroSig) { var first = !heroSig; heroSig = html; hero.innerHTML = html; if ((force || first) && curPage() === 'dashboard') countUp(hero); }
  }
  window.twBuildHome = buildHome;

  /* ═════════════ E3 · numbers count up ═════════════ */
  function countUp(root) {
    if (reduce || true) return;   /* 9.99.53: off — numbers only count when they change (03-99zz-motion2) */
    [].forEach.call(root.querySelectorAll('.tw-count, .kpi-val'), function (el) {
      var t = el.textContent, m = t.match(/^(\D*?)(\d[\d,]*)(\D.*)?$/); if (!m || t.length > 18) return;
      var end = +m[2].replace(/,/g, ''), pre = m[1] || '', post = m[3] || '', comma = m[2].indexOf(',') >= 0; if (!end || end > 1e9) return;
      var t0 = performance.now(), dur = 650;
      (function step(now) { var p = Math.min(1, (now - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - p, 3))); el.textContent = pre + (comma ? v.toLocaleString('en-IN') : v) + post; if (p < 1) requestAnimationFrame(step); else el.textContent = t; })(t0);
    });
  }
  window.twCountUp = countUp;

  /* ═════════════ U4 · ticker ═════════════ */
  /* One smooth scroll that never restarts: the position carries on through every refresh,
     and the messages are repeated until they fill the bar, so there is no gap and no jump. */
  function urgentOnly() { return ls('tw_tick_all_' + who()) !== '1'; }
  var TK = { pos: 0, last: 0, raf: 0, w: 0 };
  function tkCfg() { var c = (window.DB && DB.masterConfig) || {}, sec = (c.tickerSpeed && !isNaN(c.tickerSpeed)) ? +c.tickerSpeed : 30; return { px: (60 / Math.max(sec, 5)) * 0.95 * 60 * 0.75, ltr: c.tickerDir === 'ltr' }; }
  function tkUnit(s) { return s.querySelector('.ticker-unit:not(.tw-tk-clone)'); }
  function tkFill(s) {
    [].forEach.call(s.querySelectorAll('.tw-tk-clone'), function (x) { x.remove(); });
    var u = tkUnit(s); if (!u) { TK.w = 0; return; }
    var w = u.offsetWidth; TK.w = w; if (!w) return;
    var bar = (s.parentNode && s.parentNode.offsetWidth) || innerWidth, total = [].reduce.call(s.querySelectorAll('.ticker-unit'), function (a, x) { return a + x.offsetWidth; }, 0), guard = 0;
    while (total < bar + w + 40 && guard++ < 30) { var c = u.cloneNode(true); c.classList.add('tw-tk-clone'); s.appendChild(c); total += w; }
  }
  function tkStep(now) {
    var s = $i('ticker-content-stream'); if (!s) { TK.raf = 0; return; }
    var dt = Math.min(0.08, Math.max(0, (now - TK.last) / 1000)); TK.last = now;
    var bar = s.parentNode && s.parentNode.parentNode;
    var paused = !!window.tickerIsPaused || (bar && bar.matches && bar.matches(':hover')) || document.hidden;
    var C = tkCfg();
    if (!paused && TK.w > 0) { TK.pos += C.px * dt; if (TK.pos >= TK.w) TK.pos -= TK.w * Math.floor(TK.pos / TK.w); }
    var x = TK.w > 0 ? (C.ltr ? TK.pos - TK.w : -TK.pos) : 0;
    s.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0)';
    TK.raf = requestAnimationFrame(tkStep);
  }
  /* 10.0: the ticker moves by CSS animation (the browser does it) — it used to be moved by script 60 times a second */
  var tkKey = '', tkSt = null;
  function tkStart() {
    var s = $i('ticker-content-stream'); if (!s) return;
    if (TK.raf) { cancelAnimationFrame(TK.raf); TK.raf = 0; }
    if (s.classList.contains('tw-tick') || s.classList.contains('tw-tick-paused')) s.classList.remove('tw-tick', 'tw-tick-paused');
    tkFill(s); try { window._tickerAnimId = -1; } catch (e) {}
    /* 9.99.68: one waiting retry at most — every call used to start its own endless retry chain (≈50 restarts a second when the ticker is hidden) */
    clearTimeout(TK.retry); TK.retry = 0;
    if (!TK.w) { TK.retry = setTimeout(function () { TK.retry = 0; if ($i('ticker-content-stream')) tkStart(); }, s.offsetParent ? 800 : 3000); return; }
    var C = tkCfg(), dur = Math.max(4, TK.w / Math.max(1, C.px)), key = TK.w + '|' + dur.toFixed(2) + '|' + C.ltr;
    if (!tkSt) { tkSt = document.createElement('style'); tkSt.id = 'tw-tk2-kf'; document.head.appendChild(tkSt); }
    if (key !== tkKey) {
      /* 9.99.19: carry on from where it was instead of jumping back to the start */
      var gone = 0;
      try { var an = s.classList.contains('tw-tk2') && s.getAnimations ? s.getAnimations().filter(function (a) { return a.animationName === 'twTk2'; })[0] : null;
        if (an && an.currentTime != null && TK.dur && TK.ow) gone = ((an.currentTime / 1000) % TK.dur) / TK.dur * TK.ow; } catch (e) {}
      var delay = TK.w ? -((gone % TK.w) / TK.w) * dur : 0;
      TK.dur = dur; TK.ow = TK.w;
      tkSt.textContent = '@keyframes twTk2{from{transform:translate3d(' + (C.ltr ? -TK.w : 0) + 'px,0,0)}to{transform:translate3d(' + (C.ltr ? 0 : -TK.w) + 'px,0,0)}}'
        + '#ticker-content-stream.tw-tk2{animation:twTk2 ' + dur.toFixed(2) + 's linear ' + delay.toFixed(2) + 's infinite!important;will-change:transform}'
        + '#ticker-content-stream.tw-tk2.tw-tk2-p,#ticker-content-stream.tw-tk2.tw-tk2-h{animation-play-state:paused!important}'
        /* pause on hover only with a real mouse — on a touch screen a tap used to leave it frozen */
        + '@media (hover:hover) and (pointer:fine){#fleet-live-ticker-bar:hover #ticker-content-stream.tw-tk2{animation-play-state:paused!important}}';
      tkKey = key; s.style.transform = ''; s.style.animation = ''; s.style.webkitAnimation = ''; s.classList.remove('tw-tk2'); void s.offsetWidth;
    }
    if (!s.classList.contains('tw-tk2')) s.classList.add('tw-tk2');
  }
  if (window.TWUI) TWUI.ensure('ticker-pause', function () { var s = $i('ticker-content-stream'); if (!s) return; var p = !!window.tickerIsPaused || document.hidden; if (s.classList.contains('tw-tk2-p') !== p) s.classList.toggle('tw-tk2-p', p); if (!s.classList.contains('tw-tk2') && window.startTickerLoop === tkStart) tkStart(); });
  function hookTickerLoop() { if (window.startTickerLoop && window.startTickerLoop.__tw) return; tkStart.__tw = 1; window.startTickerLoop = tkStart; try { startTickerLoop = tkStart; } catch (e) {} }
  function tickerFilter() {
    var s = $i('ticker-content-stream'); if (!s) return;
    [].forEach.call(s.querySelectorAll('.tw-tk-clone'), function (x) { x.remove(); });
    var blocks = [].slice.call(s.querySelectorAll('.led-stock-block:not(.tw-tk-none)'));
    var red = function (b) { return /#ff3344|#dc2626|255, 51, 68/i.test(b.innerHTML); };
    var any = false;
    blocks.forEach(function (b) { var hide = urgentOnly() && !red(b); b.style.display = hide ? 'none' : ''; if (!hide) any = true; });
    [].forEach.call(s.querySelectorAll('.tw-tk-none'), function (x) { x.remove(); });
    var other = [].some.call(s.querySelectorAll('.ticker-unit'), function (u) { var c = u.cloneNode(true); [].forEach.call(c.querySelectorAll('.led-stock-block'), function (x) { x.remove(); }); return c.textContent.trim().length > 3; });
    if (!any && blocks.length && !other) [].forEach.call(s.querySelectorAll('.ticker-unit'), function (u) { var d = document.createElement('div'); d.className = 'led-stock-block tw-tk-none'; d.style.cssText = 'display:inline-flex;align-items:center;padding:0 40px;height:100%;color:#00e676;font-weight:800'; d.textContent = '✅ NOTHING URGENT — TAP "ALL" TO SEE EVERYTHING'; u.appendChild(d); });
    var bar = $i('fleet-live-ticker-bar');
    if (bar && !$i('tw-tk-mode')) { var b = document.createElement('button'); b.id = 'tw-tk-mode'; b.className = 'tw-tk-mode'; b.onclick = function (e) { e.stopPropagation(); ls('tw_tick_all_' + who(), urgentOnly() ? '1' : '0'); b.textContent = urgentOnly() ? '🔴 Urgent' : '☰ All'; var st = $i('ticker-content-stream'); if (st) st.__twHtml = ''; try { renderLiveTickerBar(); } catch (x) { tickerFilter(); } }; b.textContent = urgentOnly() ? '🔴 Urgent' : '☰ All'; b.title = 'Show only urgent messages, or all'; var lab = bar.firstElementChild; if (lab) lab.insertAdjacentElement('afterend', b); else bar.insertBefore(b, bar.firstChild); }
    tkStart();
  }
  function hookTicker() {
    hookTickerLoop();
    if (typeof window.renderLiveTickerBar !== 'function' || window.renderLiveTickerBar.__tw) return;
    var o = window.renderLiveTickerBar;
    var w = function () {
      var s = $i('ticker-content-stream'), before = s ? s.__twHtml : null;
      var r = o.apply(this, arguments);
      s = $i('ticker-content-stream');
      /* only touch the strip when the messages really changed */
      if (s && (s.__twHtml !== before || !s.querySelector('.tw-tk-clone, .tw-tk-none') && !TK.raf)) { try { tickerFilter(); } catch (e) {} }
      return r;
    };
    w.__tw = 1; window.renderLiveTickerBar = w; try { renderLiveTickerBar = w; } catch (e) {}
    tickerFilter();
  }
  window.addEventListener('resize', function () { var s = $i('ticker-content-stream'); if (!s) return; var u = tkUnit(s); if (u && u.offsetWidth === TK.w && s.parentNode && s.parentNode.offsetWidth === TK.bw) return; TK.bw = s.parentNode ? s.parentNode.offsetWidth : 0; tkFill(s); });
  (function () {
    function hold(on) { var s = $i('ticker-content-stream'); if (s && s.classList.contains('tw-tk2-h') !== on) s.classList.toggle('tw-tk2-h', on); }
    document.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' && e.target.closest && e.target.closest('#fleet-live-ticker-bar')) hold(true); }, true);
    ['pointerup', 'pointercancel'].forEach(function (t) { document.addEventListener(t, function (e) { if (e.pointerType !== 'mouse') hold(false); }, true); });
    window.addEventListener('blur', function () { hold(false); });
  })();
  /* tap a ticker message → the exact record */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#ticker-content-stream .led-stock-block'); if (!b) return;
    var txt = b.textContent.toUpperCase().replace(/\s+/g, ' ');
    var hit = alertsNow().filter(function (i) { var w = String(i.what || '').toUpperCase().slice(0, 28), v = String(i.who || '').toUpperCase(); return w && txt.indexOf(w) >= 0 && (!v || txt.indexOf(v.split(' · ').pop()) >= 0 || txt.indexOf(v) >= 0); })[0];
    if (hit && hit.open) { e.stopPropagation(); e.preventDefault(); try { (new Function(hit.open))(); } catch (x) { go(hit.page || 'due'); } }
  }, true);

  /* ═════════════ U5 · dark mode + auto ═════════════ */
  function autoDark() { var h = new Date().getHours() + new Date().getMinutes() / 60; return h >= 19 || h < 6.5; }
  function themeMode() { return ls('tw_theme_mode') || (ls('tw_theme') === 'dark' ? 'dark' : 'light'); }
  function applyMode() { var m = themeMode(), want = m === 'auto' ? (autoDark() ? 'dark' : 'light') : m; var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; if (want !== cur && typeof applyTheme === 'function') applyTheme(want, true); }
  function hookTheme() {
    if (typeof window.toggleTheme !== 'function' || window.toggleTheme.__tw) return;
    var w = function () { var m = themeMode(), next = m === 'light' ? 'dark' : m === 'dark' ? 'auto' : 'light'; ls('tw_theme_mode', next); applyMode(); try { toast(next === 'auto' ? '🌗 Auto: dark from 7 pm to 6:30 am' : next === 'dark' ? '🌙 Dark mode' : '☀️ Light mode', 'var(--accent)'); } catch (e) {} };
    w.__tw = 1; window.toggleTheme = w; try { toggleTheme = w; } catch (e) {}
  }

  /* ═════════════ U7 · empty pages that help ═════════════ */
  var HELP = {
    vessels: 'All your tugs and boats: particulars, photos, documents, engines.', certificates: 'Every certificate with its expiry — alerts come 30 days before.', maintenance: 'Repairs and breakdowns of each tug.', drydock: 'Dry-dock jobs, costs and dates.', deficiency: 'Faults found in surveys or inspections, until they are closed.',
    voyage: 'Voyages: from → to, dates and who sailed.', bunker: 'Diesel received (bunkers) with the receipt.', fuel: 'Daily fuel log: running hours and diesel used per tug.', 'mat-provided': 'Stores and spares given to each tug, with challans.', 'mat-request': 'Requests for stores from the tugs.',
    crew: 'Crew on board: documents, joining and sign-off.', vault: 'Every file of every tug, in folders.', tasklist: 'Jobs given to staff, with a due date.', workorders: 'Repair jobs with parts and cost.', vendors: 'Suppliers and service companies.',
    quotations: 'Quotations you send to customers.', 'po-module': 'Purchase orders to suppliers.', vehicles: 'Company cars and trucks with papers.', transporters: 'Transport companies, their vehicles and drivers.', letters: 'Letters on your letterhead.', jobs: 'Towing and harbour jobs done by the tugs.',
    invoices: 'Bills raised to customers.', expenses: 'Office and tug expenses.', 'port-dues': 'Port dues paid per tug.', 'off-hire': 'Hours a tug was not available, and why.', pms: 'Planned maintenance by running hours.', 'port-calls': 'Every port each tug visited, from NDCs.', courier: 'Couriers sent and received, item by item.', 'office-docs': 'Office licences and papers with expiry.', 'work-files': 'Letters and forms for a job, in the right order.', 'crew-attendance': 'Days on board for salary.', 'lube-oil': 'Lube oil added to each engine.'
  };
  function helpEmpty() {
    var p = document.querySelector('.page.on'); if (!p) return;
    [].forEach.call(p.querySelectorAll('.empty'), function (em) {
      if (em.dataset.twHelp || !em.offsetParent || em.closest('.modal')) return; em.dataset.twHelp = 1;
      var id = p.id.replace(/^p-/, ''), text = HELP[id];
      if (!text) { try { var s = (SYSTEM_SEARCH_PAGES || []).filter(function (x) { return x.page === id; })[0]; if (s && s.keywords) text = 'For: ' + String(s.keywords).split(/\s+/).slice(0, 8).join(', ') + '.'; } catch (e) {} }
      var btn = p.querySelector('.page-hdr .btn-primary'), has = em.querySelector('button');
      var box = document.createElement('div'); box.className = 'tw-help';
      box.innerHTML = (text ? '<div>💡 <b>What this page is for:</b> ' + E(text) + '</div>' : '') + (btn && !has ? '<button class="btn btn-primary btn-sm">＋ Start — ' + E(btn.textContent.replace(/[＋+]/g, '').trim().slice(0, 40)) + '</button>' : '');
      if (!box.innerHTML) return;
      var b2 = box.querySelector('button'); if (b2) b2.onclick = function () { btn.click(); };
      em.appendChild(box);
    });
  }

  /* ═════════════ U9 · company cards ═════════════ */
  function tidyCompanies() {
    var grid = $i('companies-grid'); if (!grid) return;
    [].forEach.call(grid.querySelectorAll('.data-card'), function (card) {
      if (card.dataset.twTidy) return; card.dataset.twTidy = 1;
      /* bank accounts → one line, tap to open */
      var bh = [].filter.call(card.querySelectorAll('span'), function (s) { return /🏦 Bank Accounts \(/.test(s.textContent); })[0];
      var bank = bh && bh.closest('div[style*="border-top:1px dashed"]');
      if (bank) {
        var rows = [].slice.call(bank.children).slice(1), prim = rows.filter(function (r) { return /Primary/.test(r.textContent); })[0] || rows[0];
        var name = prim ? (prim.querySelector('span') || prim).textContent.replace('⭐ Primary', '').trim() : '';
        var sum = document.createElement('button'); sum.className = 'tw-co-bank'; sum.innerHTML = '🏦 ' + rows.length + ' bank account' + (rows.length === 1 ? '' : 's') + (name ? ' · ' + E(name) : '') + ' <b>▸</b>';
        rows.forEach(function (r) { r.style.display = 'none'; }); bh.parentNode.style.display = 'none';
        sum.onclick = function () { var open = rows[0] && rows[0].style.display === 'none'; rows.forEach(function (r) { r.style.display = open ? '' : 'none'; }); sum.querySelector('b').textContent = open ? '▾' : '▸'; };
        bank.insertBefore(sum, bank.firstChild);
      }
      /* compliance badges: only what is missing */
      var badges = [].filter.call(card.querySelectorAll('div'), function (d) { return /GST Cert/.test(d.textContent) && d.children.length >= 3 && d.querySelectorAll('div,span').length < 20 && !d.querySelector('div div'); })[0];
      if (badges) { var bad = [].filter.call(badges.children, function (x) { return /✕|×|✗/.test(x.textContent); }); var tot = badges.children.length; if (!bad.length) { badges.innerHTML = '<span class="tw-co-ok">✓ All ' + tot + ' papers</span>'; } else { [].forEach.call(badges.children, function (x) { if (bad.indexOf(x) < 0) x.style.display = 'none'; }); badges.insertAdjacentHTML('afterbegin', '<span class="tw-co-ok">✓ ' + (tot - bad.length) + '/' + tot + '</span>'); } }
      /* buttons: keep 2, rest under ⋯ More */
      var row = [].filter.call(card.querySelectorAll('div'), function (d) { return /Copy Bank Info/.test(d.textContent) && [].filter.call(d.children, function (c) { return c.tagName === 'BUTTON'; }).length >= 3; }).pop();
      if (row) {
        var btns = [].filter.call(row.children, function (c) { return c.tagName === 'BUTTON'; });
        var keep = btns.filter(function (b) { return /Preview Letterhead|Share on WA/i.test(b.textContent); }).slice(0, 2); if (!keep.length) keep = btns.slice(0, 2);
        var menu = document.createElement('div'); menu.className = 'tw-co-menu';
        btns.forEach(function (b) { if (keep.indexOf(b) < 0) menu.appendChild(b); });
        var vault = [].filter.call(card.querySelectorAll('button'), function (b) { return /Document Vault|View Documents|Manage Staff Access/.test(b.textContent) && !row.contains(b); });
        vault.forEach(function (b) { if (/Manage Staff Access/.test(b.textContent)) menu.appendChild(b); });
        if (menu.children.length) {
          var more = document.createElement('div'); more.className = 'tw-co-more'; more.innerHTML = '<button class="btn btn-outline btn-sm">⋯ More</button>'; row.appendChild(more);
          menu.__owner = more; more.__menu = menu; menu.style.display = 'none'; document.body.appendChild(menu);
          more.firstChild.onclick = function (e) { e.stopPropagation(); var open = menu.style.display !== 'none'; closeCoMenus(); if (!open) openCoMenu(more.firstChild, menu); };
        }
      }
    });
  }
  /* the ⋯ More list floats above the page, so the card edge never cuts it */
  function closeCoMenus() { [].forEach.call(document.querySelectorAll('body > .tw-co-menu'), function (m) { if (!m.__owner || !m.__owner.isConnected) { m.remove(); return; } m.style.display = 'none'; }); }
  function openCoMenu(btn, menu) {
    menu.style.cssText = 'display:flex;position:fixed;visibility:hidden;left:0;top:0';
    var r = btn.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight, vw = innerWidth, vh = innerHeight;
    var left = Math.max(8, Math.min(r.left, vw - w - 8)), top = r.top - h - 6 >= 8 ? r.top - h - 6 : Math.min(r.bottom + 6, vh - h - 8);
    menu.style.cssText = 'display:flex;position:fixed;left:' + left + 'px;top:' + Math.max(8, top) + 'px';
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('body > .tw-co-menu') && !e.target.closest('body > .tw-co-menu button')) return; setTimeout(closeCoMenus, e.target.closest && e.target.closest('body > .tw-co-menu button') ? 60 : 0); });
  window.addEventListener('scroll', function () { closeCoMenus(); }, true);
  window.addEventListener('resize', function () { closeCoMenus(); });

  /* ═════════════ U10 · forms: required marks ═════════════ */
  function tidyForms() {
    [].forEach.call(document.querySelectorAll('.overlay.on .modal label.fl, .overlay.on .modal .fg > label'), function (l) {
      if (l.dataset.twReq) return; l.dataset.twReq = 1;
      if (l.querySelector('.req')) return;
      var last = l.lastChild;
      if (last && last.nodeType === 3 && /\*\s*$/.test(last.nodeValue)) { last.nodeValue = last.nodeValue.replace(/\s*\*\s*$/, ' '); var s = document.createElement('span'); s.className = 'req'; s.textContent = '*'; l.appendChild(s); }
      else { var fg = l.closest('.fg'), inp = fg && fg.querySelector('[required]'); if (inp) { var s2 = document.createElement('span'); s2.className = 'req'; s2.textContent = ' *'; l.appendChild(s2); } }
    });
  }

  /* ═════════════ E1 · page change + skeleton ═════════════ */
  var lastPg = '';
  function onPageChange(pg) {
    var p = $i('p-' + pg); if (!p) return;
    if (!reduce) { p.classList.remove('tw-pg-in'); void p.offsetWidth; p.classList.add('tw-pg-in'); }
    setTimeout(function () {
      if (p.textContent.trim().length < 3 && !p.querySelector('img,canvas,iframe,table')) {
        var sk = document.createElement('div'); sk.className = 'tw-skel'; sk.innerHTML = '<i style="width:40%"></i><i></i><i></i><i style="width:70%"></i><i></i>'; p.appendChild(sk);
        var t0 = Date.now(), iv = setInterval(function () { if (!sk.parentNode) return clearInterval(iv); var other = [].some.call(p.children, function (c) { return c !== sk && c.textContent.trim(); }); if (other || Date.now() - t0 > 6000) { sk.remove(); clearInterval(iv); } }, 150);
      }
    }, 80);
    if (pg === 'dashboard') setTimeout(function () { buildHome(true); }, 60);
    if (pg === 'companies') setTimeout(tidyCompanies, 120);
    if (pg === 'vessels') setTimeout(decorateTugCards, 120);
    if (pg === 'fleet-map') setTimeout(function () { try { twRenderFleetMap(); } catch (e) {} }, 50);
    setTimeout(helpEmpty, 400);
  }

  /* ═════════════ E2 · ✓ on the button you pressed ═════════════ */
  var lastBtn = null;
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('button, .btn'); if (b) lastBtn = { el: b, x: e.clientX, y: e.clientY, t: Date.now() }; }, true);
  function tickBurst(x, y) { if (reduce) return; var d = document.createElement('div'); d.className = 'tw-tick-burst'; d.textContent = '✓'; d.style.left = (x - 18) + 'px'; d.style.top = (y - 18) + 'px'; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 900); }
  function hookToast() {
    if (typeof window.toast !== 'function' || window.toast.__tw) return;
    var o = window.toast;
    var w = function (msg, col) {
      try {
        var ok = /✓|✅|saved|added|updated|done|made/i.test(String(msg || '')) && !/fail|error|not |could not|❌|⚠/i.test(String(msg || ''));
        if (ok && lastBtn && Date.now() - lastBtn.t < 4000) {
          var b = lastBtn.el; lastBtn = null;
          if (b.isConnected && b.offsetParent) { b.classList.remove('tw-saved'); void b.offsetWidth; b.classList.add('tw-saved'); setTimeout(function () { b.classList.remove('tw-saved'); }, 1300); }
        }
      } catch (e) {}
      return o.apply(this, arguments);
    };
    w.__tw = 1; window.toast = w; try { toast = w; } catch (e) {}
  }
  /* when the window closes on save, show the tick where you pressed */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.modal-footer .btn-primary, .modal .btn-primary');
    if (!b) return; var x = e.clientX, y = e.clientY;
    if (typeof window.twBtnTick === 'function') return;   /* 9.99.50: the button tick replaces this one */
    setTimeout(function () { if (!b.isConnected || !b.offsetParent) { var t = document.querySelector('.toast, #toast'); if (!t || /✓|✅|saved|added|updated/i.test(t.textContent || '')) tickBurst(x, y); } }, 450);
  }, false);

  /* ═════════════ E4 · only the most urgent alert pulses ═════════════ */
  function pulse() {
    [].forEach.call(document.querySelectorAll('.tw-pulse1'), function (x) { x.classList.remove('tw-pulse1'); });
    var row = document.querySelector('#p-due.on .tal-row.overdue:not(.tw-swiped)') || document.querySelector('#p-due.on .tal-row.urgent');
    if (row) row.classList.add('tw-pulse1');
    var A = alertsNow(), od = A.some(function (i) { return i.sev === 'overdue'; });
    var nav = document.querySelector('#sidebar .nav-item[data-page="due"]:not(.tw-fav-clone)'); if (nav) nav.classList.toggle('tw-pulse-nav', od);
  }

  /* ═════════════ E6 · swipe alerts on phone ═════════════ */
  (function () {
    var s = null;
    document.addEventListener('touchstart', function (e) { var r = e.target.closest && e.target.closest('#p-due .tal-row'); if (!r || e.touches.length !== 1 || e.target.closest('button,a,input,select')) { s = null; return; } s = { r: r, x: e.touches[0].clientX, y: e.touches[0].clientY, dx: 0, lock: null }; }, { passive: true });
    document.addEventListener('touchmove', function (e) {
      if (!s) return; var dx = e.touches[0].clientX - s.x, dy = e.touches[0].clientY - s.y;
      if (s.lock === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) s.lock = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (s.lock !== 'x') return; s.dx = dx;
      s.r.style.transform = 'translateX(' + dx + 'px)'; s.r.style.transition = 'none';
      s.r.classList.toggle('tw-sw-r', dx > 60); s.r.classList.toggle('tw-sw-l', dx < -60);
    }, { passive: true });
    document.addEventListener('touchend', function () {
      if (!s) return; var r = s.r, dx = s.dx; s = null;
      r.style.transition = 'transform .2s'; r.style.transform = ''; r.classList.remove('tw-sw-r', 'tw-sw-l');
      if (Math.abs(dx) < 90) return;
      var k = r.getAttribute('data-k'); if (!k || typeof twAlSnooze !== 'function') return;
      twAlSnooze(k);
      if (dx > 0) setTimeout(function () { var sel = $i('tw-al-sn-u'); if (sel) { sel.value = 'done'; var rr = $i('tw-al-sn-r'); if (rr && !rr.value) rr.value = 'Done'; } }, 60);
    });
  })();

  /* ═════════════ E5 · live tug map ═════════════ */
  var PORTS = {
    'KANDLA': [23.0, 70.22], 'DEENDAYAL': [23.0, 70.22], 'TUNA': [22.93, 70.1], 'TUNA TEKRA': [22.93, 70.1], 'MUNDRA': [22.74, 69.7], 'NAVLAKHI': [22.97, 70.45], 'BEDI': [22.52, 70.03], 'ROZI': [22.53, 70.02], 'SIKKA': [22.43, 69.83], 'VADINAR': [22.47, 69.7],
    'SALAYA': [22.32, 69.6], 'OKHA': [22.47, 69.07], 'BET DWARKA': [22.45, 69.1], 'DWARKA': [22.24, 68.97], 'PORBANDAR': [21.64, 69.6], 'VERAVAL': [20.9, 70.37], 'JAFRABAD': [20.87, 71.37], 'PIPAVAV': [20.92, 71.51], 'ALANG': [21.4, 72.2], 'BHAVNAGAR': [21.77, 72.23],
    'DAHEJ': [21.7, 72.53], 'MAGDALLA': [21.13, 72.73], 'HAZIRA': [21.1, 72.63], 'MANDVI': [22.83, 69.35], 'JAKHAU': [23.22, 68.72], 'MUMBAI': [18.95, 72.84], 'JNPT': [18.95, 72.95], 'NHAVA SHEVA': [18.95, 72.95], 'GANDHIDHAM': [23.08, 70.13], 'JAMNAGAR': [22.47, 70.06], 'MAGDALA': [21.13, 72.73], 'NAVINAL': [22.79, 69.68], 'KOCHI': [9.97, 76.26], 'GOA': [15.41, 73.8], 'MORMUGAO': [15.41, 73.8]
  };
  function geo(port) {
    var P = String(port || '').toUpperCase().replace(/[^A-Z ]/g, ' ').replace(/\s+/g, ' ').trim(); if (!P) return null;
    var own = (DB.masterConfig && DB.masterConfig.portGeo) || {}; if (own[P]) return own[P];
    if (PORTS[P]) return PORTS[P];
    var k = Object.keys(PORTS).filter(function (x) { return P.indexOf(x) >= 0; })[0] || Object.keys(own).filter(function (x) { return P.indexOf(x) >= 0; })[0];
    return k ? (own[k] || PORTS[k]) : null;
  }
  function loadLeaflet(cb) {
    if (window.L && window.L.map) return cb();
    if (!$i('tw-lf-css')) { var l = document.createElement('link'); l.id = 'tw-lf-css'; l.rel = 'stylesheet'; l.href = 'vendor/leaflet/leaflet.css'; document.head.appendChild(l); }
    var s = document.createElement('script'); s.src = 'vendor/leaflet/leaflet.js'; s.onload = function () { cb(); }; s.onerror = function () { cb(new Error('map library')); }; document.head.appendChild(s);
  }
  var MAP = null, setFor = null;
  window.twRenderFleetMap = function () {
    var p = $i('p-fleet-map'); if (!p) return;
    var V = L('vessels'), rows = V.map(function (v) { var st = tugStatus(v.id), w = st.where, port = w ? w.port : ''; return { v: v, st: st, port: port, g: geo(port), w: w }; });
    var no = rows.filter(function (r) { return !r.g; });
    if (!$i('tw-map')) {
      p.innerHTML = '<div class="page-hdr" style="flex-wrap:wrap;gap:8px"><div><div class="page-hdr-title">🗺 Tug map</div><div style="font-size:12px;color:var(--t3)">Where each tug is now — from the Port of Call register and NDCs. Colours: ' + ['work', 'port', 'off', 'down'].map(function (k) { return '<span style="color:' + ST[k][0] + ';font-weight:700">● ' + ST[k][1] + '</span>'; }).join(' ') + '</div></div><div style="display:flex;gap:6px"><button class="btn btn-outline btn-sm" onclick="go(\'port-calls\')">⚓ Port calls</button><button class="btn btn-outline btn-sm" onclick="twRenderFleetMap()">↻ Refresh</button></div></div>'
        + '<div class="tw-map-wrap"><div id="tw-map"></div><div id="tw-map-side"></div></div><div id="tw-map-hint" class="tw-map-hint" style="display:none"></div>';
      MAP = null;
    }
    var side = $i('tw-map-side');
    side.innerHTML = rows.map(function (r) { return '<div class="tw-map-r" onclick="twMapFocus(\'' + r.v.id + '\')">' + (photoOf(r.v) ? '<img src="' + E(photoOf(r.v)) + '" alt="">' : '<span class="tw-map-ni">🚢</span>') + '<div><b>' + E(r.v.name) + '</b><small>' + dot(r.st, 8) + ' ' + E(r.st.text) + (r.g ? '' : r.port ? ' · 📍 position of ' + E(r.port) + ' not known' : ' · no port call yet') + '</small></div>' + (!r.g && r.port && boss() ? '<button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();twMapSetPort(\'' + E(r.port).replace(/'/g, '') + '\')">📍 Set</button>' : '') + '</div>'; }).join('') || '<div class="empty">No tugs yet.</div>';
    loadLeaflet(function (err) {
      var box = $i('tw-map'); if (!box) return;
      if (err || !window.L) { box.innerHTML = '<div class="empty" style="padding:40px">The map could not load. Check the internet connection.</div>'; return; }
      if (!MAP) {
        MAP = window.L.map(box, { zoomControl: true, attributionControl: true }).setView([22.3, 70.2], 7);
        window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 17, attribution: '© OpenStreetMap' }).addTo(MAP);
        MAP.__layer = window.L.layerGroup().addTo(MAP);
        MAP.on('click', function (e) { if (!setFor) return; DB.masterConfig = DB.masterConfig || {}; var g = DB.masterConfig.portGeo = DB.masterConfig.portGeo || {}; g[setFor] = [+e.latlng.lat.toFixed(4), +e.latlng.lng.toFixed(4)]; try { saveDB(); TWSync.syncNow(['masterConfig']); } catch (x) {} try { audit('Map position set for port ' + setFor, 'var(--accent)'); } catch (x) {} setFor = null; $i('tw-map-hint').style.display = 'none'; twRenderFleetMap(); });
      }
      MAP.__layer.clearLayers();
      var byPlace = {}, pts = [];
      rows.filter(function (r) { return r.g; }).forEach(function (r) {
        var k = r.g.join(','), n = byPlace[k] = (byPlace[k] || 0) + 1, off = (n - 1) * 0.035;
        var ll = [r.g[0] + off * 0.6, r.g[1] + off]; pts.push(ll);
        var ic = window.L.divIcon({ className: 'tw-mk', html: '<div class="tw-mk-in" style="--c:' + r.st.color + '">' + (r.st.k === 'work' && r.w && r.w.t === 'sail' ? '⛴' : '🚢') + '<span>' + E(r.v.name) + '</span></div>', iconSize: [30, 30], iconAnchor: [15, 15] });
        var ph = photoOf(r.v);
        window.L.marker(ll, { icon: ic, title: r.v.name }).addTo(MAP.__layer).bindPopup('<div class="tw-mk-pop">' + (ph ? '<img src="' + E(ph) + '">' : '') + '<b>' + E(r.v.name) + '</b><div>' + dot(r.st, 8) + ' ' + E(r.st.text) + '</div>' + (r.w && r.w.since ? '<small>since ' + E(String(r.w.since).replace('T', ' ')) + '</small>' : '') + '<div style="margin-top:6px;display:flex;gap:4px"><button class="btn btn-primary btn-sm" onclick="go(\'vessels\')">Open tug</button><button class="btn btn-outline btn-sm" onclick="go(\'port-calls\')">Port calls</button></div></div>');
        r.ll = ll;
      });
      window.__twMapRows = rows;
      setTimeout(function () { try { MAP.invalidateSize(); if (pts.length) MAP.fitBounds(pts, { padding: [50, 50], maxZoom: 10 }); } catch (e) {} }, 120);
    });
  };
  window.twMapFocus = function (vid) { var r = (window.__twMapRows || []).filter(function (x) { return x.v.id === vid; })[0]; if (r && r.ll && MAP) MAP.setView(r.ll, 11); };
  window.twMapSetPort = function (port) { setFor = String(port).toUpperCase().trim(); var h = $i('tw-map-hint'); if (h) { h.style.display = ''; h.textContent = '📍 Click on the map where ' + setFor + ' is — it is remembered for everyone.'; } };
  /* map page in the menu, right after the dashboard */
  (function () {
    var t = setInterval(function () {
      var dash = $i('p-dashboard'), anchor = document.querySelector('#sidebar .nav-item[data-page="dashboard"]:not(.tw-fav-clone)'); if (!dash || !anchor) return;
      if (!$i('p-fleet-map')) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-fleet-map'; dash.parentNode.appendChild(d); }
      if (!document.querySelector('.nav-item[data-page="fleet-map"]')) { var n = document.createElement('div'); n.className = 'nav-item'; n.setAttribute('data-page', 'fleet-map'); n.textContent = 'Tug map'; anchor.parentNode.insertBefore(n, anchor.nextSibling); }
      try { PAGE_HOOKS['fleet-map'] = 'twRenderFleetMap'; PAGE_TITLES['fleet-map'] = 'Tug map'; } catch (e) {}
      try { if (typeof SYSTEM_SEARCH_PAGES !== 'undefined') SYSTEM_SEARCH_PAGES.push({ name: 'Tug map', keywords: 'map where tugs location position port live gujarat', icon: '🗺', page: 'fleet-map', sub: 'Tug map' }); } catch (e) {}
      clearInterval(t);
    }, 800);
  })();

  /* ═════════════ heartbeat ═════════════ */
  setInterval(function () {
    if (!window.DB || !window.CU) return;
    try { hookTicker(); hookTheme(); hookToast(); } catch (e) {}
    try { arrangeNav(); } catch (e) { console.warn('nav groups', e); }
    var pg = curPage(); if (pg !== lastPg) { lastPg = pg; try { onPageChange(pg); } catch (e) { console.warn('page change', e); } }
    try { if (pg === 'vessels' && !window.TWCard) decorateTugCards(); if (pg === 'companies') tidyCompanies(); if (pg === 'dashboard') buildHome(); } catch (e) { console.warn('look', e); }
    try { sweepPickers(); tidyForms(); pulse(); } catch (e) {}
  }, 700);
  setInterval(function () { try { applyMode(); } catch (e) {} }, 60000);
  setTimeout(function () { try { applyMode(); } catch (e) {} }, 1500);

  /* ═════════════ styles ═════════════ */
  var st = document.createElement('style'); st.id = 'tw-look';
  st.textContent = [
    /* status dot */
    '.tw-sdot{display:inline-block;border-radius:50%;vertical-align:middle;box-shadow:0 0 0 2px rgba(255,255,255,.9)}',
    '.tw-vph{position:relative;overflow:visible!important;padding:0!important;background:transparent!important}.tw-vph img{width:100%;height:100%;object-fit:cover;border-radius:10px;display:block}.tw-vph>span{font-size:20px}.tw-vph .tw-sdot{position:absolute;right:-3px;bottom:-3px}',
    '.tw-st-chip{display:inline-block;margin-top:3px;font-size:10.5px;font-weight:700;border:1px solid;border-radius:999px;padding:1px 8px;background:var(--bg1,#fff)}',
    '.tw-vpk{display:inline-flex;align-items:center;gap:6px;margin-top:4px;font-size:11px;color:var(--t2);background:var(--s2,#f1f5f9);border-radius:999px;padding:2px 10px 2px 2px;max-width:100%}.tw-vpk img{width:26px;height:26px;border-radius:50%;object-fit:cover}.tw-vpk b{width:26px;text-align:center}',
    /* menu groups */
    '.tw-ng{display:flex;align-items:center;gap:6px;cursor:pointer;margin:6px 8px 2px;padding:8px 10px;border-radius:10px;font-size:12.5px;font-weight:800;color:var(--t1);user-select:none;transition:background .15s}.tw-ng:hover{background:var(--s2,rgba(0,0,0,.04))}.tw-ng span{flex:1}.tw-ng small{font-size:10px;font-weight:700;color:var(--t3);background:var(--s2,#f1f5f9);border-radius:999px;padding:1px 7px}.tw-ng b{width:14px;text-align:center;color:var(--t3)}.tw-ng.tw-ng-open{color:var(--accent,#1877f2)}',
    '#sidebar .tw-ng{background:transparent!important;border:0!important;box-shadow:none!important;outline:0!important;animation:none!important}#sidebar .tw-ng:hover{background:var(--s2,rgba(0,0,0,.05))!important}#sidebar .tw-ng.tw-ng-open{background:rgba(24,119,242,.07)!important}[data-theme=dark] #sidebar .tw-ng{color:#e5e7eb}[data-theme=dark] #sidebar .tw-ng.tw-ng-open{color:#93c5fd;background:rgba(59,130,246,.12)!important}[data-theme=dark] .tw-ng small{background:#1f2937;color:#94a3b8}',
    '#sidebar .tw-ngc{display:none!important}',
    /* home */
    '#tw-home{margin-bottom:10px}.tw-hero-hi{display:flex;justify-content:space-between;align-items:flex-end;gap:10px;flex-wrap:wrap;margin:2px 2px 12px}.tw-hero-g{font-size:22px;font-weight:800;color:var(--t1)}.tw-hero-d{font-size:12.5px;color:var(--t3)}',
    '.tw-hero-q{display:flex;gap:6px;flex-wrap:wrap}.tw-hero-q button{border:1px solid var(--b2);background:var(--bg1,#fff);color:var(--t1);border-radius:999px;padding:7px 13px;font-size:12.5px;font-weight:700;cursor:pointer}.tw-hero-q button:hover{border-color:var(--accent,#1877f2)}',
    '.tw-hero{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px}',
    '.tw-hero-t{position:relative;text-align:left;border:1px solid var(--b1);background:var(--bg1,#fff);border-radius:18px;padding:16px 16px 14px;cursor:pointer;display:flex;flex-direction:column;gap:2px;transition:transform .15s,box-shadow .15s;color:var(--t1);overflow:hidden}.tw-hero-t:hover{transform:translateY(-2px);box-shadow:0 8px 24px rgba(15,23,42,.08)}',
    '.tw-hero-t::before{content:"";position:absolute;inset:0 auto 0 0;width:5px;background:var(--tc,#94a3b8)}.tw-hero-t.t-red{--tc:#dc2626}.tw-hero-t.t-amb{--tc:#f59e0b}.tw-hero-t.t-ok{--tc:#16a34a}.tw-hero-t.t-blue{--tc:#2563eb}.tw-hero-t.t-fleet{--tc:#0ea5e9}',
    '.tw-hero-i{font-size:20px}.tw-hero-t b{font-size:32px;line-height:1.05;font-weight:800;letter-spacing:-.5px}.tw-hero-l{font-size:13px;font-weight:700}.tw-hero-t small{font-size:11.5px;color:var(--t3);line-height:1.35}',
    '.tw-dash-tg{display:block;margin:12px auto;border:1px dashed var(--b2);background:transparent;color:var(--t2);border-radius:999px;padding:7px 18px;font-size:12.5px;font-weight:700;cursor:pointer}',
    '#p-dashboard.on{display:flex!important;flex-direction:column}#p-dashboard>#tw-home{order:-2}#p-dashboard>#tw-dash-tg{order:-1;align-self:center}body:not(.tw-dash-full) #p-dashboard>:not(#tw-home):not(#tw-dash-tg){display:none!important}#p-dashboard>*{flex-shrink:0}',
    /* ticker */
    '.tw-tk-mode{flex:0 0 auto;margin:0 6px;border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.08);color:#fff;border-radius:999px;padding:3px 10px;font-size:11px;font-weight:800;cursor:pointer;white-space:nowrap}',
    '#ticker-content-stream .led-stock-block{cursor:pointer}',
    /* help on empty pages */
    '.tw-help{margin:12px auto 0;max-width:520px;display:flex;flex-direction:column;align-items:center;gap:8px;font-size:12.5px;color:var(--t2);background:var(--s2,#f8fafc);border-radius:12px;padding:10px 14px}',
    /* company cards */
    '.tw-co-bank{border:1px solid var(--b2);background:var(--s3,#f8fafc);color:var(--t1);border-radius:8px;padding:5px 9px;font-size:11px;font-weight:700;cursor:pointer;text-align:left}.tw-co-ok{font-size:10.5px;font-weight:700;color:#15803d;background:#dcfce7;border-radius:999px;padding:2px 8px}',
    '.tw-co-more{position:relative;display:inline-block}.tw-co-menu{z-index:160000;background:var(--bg1,#fff);border:1px solid var(--b2);border-radius:12px;box-shadow:0 12px 30px rgba(15,23,42,.22);padding:6px;min-width:200px;max-width:calc(100vw - 16px);flex-direction:column;gap:4px}.tw-co-menu button{justify-content:flex-start!important;width:100%;white-space:nowrap;font-size:12px!important;padding:7px 10px!important}',
    /* U10 forms */
    '.modal .fg{margin-bottom:12px}.modal label.fl,.modal .fg>label{font-size:12px!important;font-weight:700!important;color:var(--t2)!important;margin-bottom:5px!important;display:block;letter-spacing:.01em}',
    '.modal .fi{min-height:40px;border-radius:10px!important;transition:border-color .15s,box-shadow .15s}.modal textarea.fi{min-height:72px}.modal .fi:focus{border-color:var(--accent,#1877f2)!important;box-shadow:0 0 0 3px rgba(24,119,242,.15)!important;outline:none}',
    '.modal .req{color:#dc2626;font-weight:800;margin-left:2px}',
    '.modal .modal-footer{position:sticky;bottom:-1px;z-index:5;background:var(--bg1,#fff);border-top:1px solid var(--b1);margin-top:14px;padding-top:12px;display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap}',
    /* E1 */
    '@keyframes twPgIn{from{opacity:.45;transform:translateY(5px)}to{opacity:1;transform:none}}.page.on.tw-pg-in{animation:twPgIn .2s ease-out}',
    '.tw-skel{display:flex;flex-direction:column;gap:12px;padding:18px 4px}.tw-skel i{display:block;height:18px;width:100%;border-radius:8px;background:linear-gradient(90deg,var(--s2,#eef2f6) 25%,var(--s3,#f8fafc) 50%,var(--s2,#eef2f6) 75%);background-size:200% 100%;animation:twSk 1.1s linear infinite}@keyframes twSk{to{background-position:-200% 0}}',
    /* E2 */
    '.tw-saved{position:relative;animation:twSv .9s ease}.tw-saved::after{content:"✓";position:absolute;right:-8px;top:-8px;width:20px;height:20px;border-radius:50%;background:#16a34a;color:#fff;font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center;animation:twSvP .9s ease}',
    '@keyframes twSv{30%{box-shadow:0 0 0 4px rgba(22,163,74,.35)}}@keyframes twSvP{0%{transform:scale(0)}40%{transform:scale(1.25)}100%{transform:scale(1)}}',
    '.tw-tick-burst{position:fixed;z-index:200000;width:36px;height:36px;border-radius:50%;background:#16a34a;color:#fff;font-weight:800;font-size:20px;display:flex;align-items:center;justify-content:center;pointer-events:none;animation:twBurst .9s ease forwards}@keyframes twBurst{0%{transform:scale(.2);opacity:0}30%{transform:scale(1.15);opacity:1}100%{transform:scale(1) translateY(-18px);opacity:0}}',
    /* E4: calm the old blinking, one gentle pulse */
    '.tal-row.overdue,.tal-row.urgent{animation:none!important}.tw-pulse1{animation:twPl 2.4s ease-in-out infinite!important}@keyframes twPl{0%,100%{box-shadow:0 0 0 0 rgba(220,38,38,0)}50%{box-shadow:0 0 0 5px rgba(220,38,38,.18)}}',
    '#sidebar .nav-item.tw-pulse-nav .nav-badge,#sidebar .nav-item.tw-pulse-nav .nb{animation:twPl 2.4s ease-in-out infinite}',
    /* E6 */
    '#p-due .tal-row{touch-action:pan-y}.tal-row.tw-sw-r{background:linear-gradient(90deg,#dcfce7,var(--bg1,#fff))!important}.tal-row.tw-sw-l{background:linear-gradient(270deg,#fef3c7,var(--bg1,#fff))!important}',
    /* E5 map */
    '.tw-map-wrap{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:12px;height:calc(100vh - 230px);min-height:420px}#tw-map{border-radius:16px;overflow:hidden;border:1px solid var(--b1);min-height:400px;z-index:1}#tw-map-side{overflow:auto;display:flex;flex-direction:column;gap:6px}',
    '.tw-map-r{display:flex;align-items:center;gap:8px;padding:8px;border:1px solid var(--b1);border-radius:12px;cursor:pointer;background:var(--bg1,#fff)}.tw-map-r:hover{border-color:var(--accent,#1877f2)}.tw-map-r img,.tw-map-ni{width:40px;height:40px;border-radius:10px;object-fit:cover;flex:0 0 40px;display:flex;align-items:center;justify-content:center;background:var(--s2,#f1f5f9)}.tw-map-r>div{flex:1;min-width:0}.tw-map-r b{display:block;font-size:13px}.tw-map-r small{font-size:11px;color:var(--t3)}',
    '.tw-mk{background:none;border:none}.tw-mk-in{position:relative;width:30px;height:30px;border-radius:50%;background:var(--c);border:3px solid #fff;box-shadow:0 2px 10px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;font-size:14px}.tw-mk-in span{position:absolute;left:34px;top:4px;white-space:nowrap;background:rgba(15,23,42,.85);color:#fff;font-size:11px;font-weight:700;padding:2px 7px;border-radius:8px}',
    '.tw-mk-pop{min-width:180px}.tw-mk-pop img{width:100%;max-height:110px;object-fit:cover;border-radius:8px;margin-bottom:6px}.tw-mk-pop small{color:#64748b}.tw-map-hint{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:5000;background:#0f172a;color:#fff;border-radius:999px;padding:10px 18px;font-weight:700;font-size:13px}',
    '@media(max-width:760px){.tw-map-wrap{grid-template-columns:1fr;height:auto}#tw-map{height:55vh}.tw-hero{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.tw-hero-t{padding:12px}.tw-hero-t b{font-size:26px}.tw-hero-t:first-child{grid-column:1/-1}.tw-hero-g{font-size:18px}}',
    /* U5 dark mode contrast */
    '[data-theme=dark] .tw-hero-t,[data-theme=dark] .tw-hero-q button,[data-theme=dark] .tw-map-r,[data-theme=dark] .tw-co-menu{background:#111827;border-color:#1f2937;color:#e5e7eb}',
    '[data-theme=dark] [style*="background:#fff;"],[data-theme=dark] [style*="background:#fff\\""],[data-theme=dark] [style*="background: #fff"],[data-theme=dark] [style*="background:#ffffff"],[data-theme=dark] [style*="background:white"],[data-theme=dark] [style*="background:#f8fafc"],[data-theme=dark] [style*="background:#f1f5f9"]{background:#111827!important;color:#e5e7eb}',
    '[data-theme=dark] [style*="background:#fffbeb"],[data-theme=dark] [style*="background:#fef3c7"]{background:#2a2108!important;color:#fcd34d!important;border-color:#78350f!important}',
    '[data-theme=dark] [style*="background:#ecfdf5"],[data-theme=dark] [style*="background:#dcfce7"],[data-theme=dark] [style*="background:#f0fdf4"]{background:#0b2618!important;color:#86efac!important;border-color:#14532d!important}',
    '[data-theme=dark] [style*="background:#eff6ff"],[data-theme=dark] [style*="background:#dbeafe"]{background:#0c1a33!important;color:#93c5fd!important;border-color:#1e3a8a!important}',
    '[data-theme=dark] [style*="background:#fef2f2"],[data-theme=dark] [style*="background:#fee2e2"]{background:#2a0d0d!important;color:#fca5a5!important;border-color:#7f1d1d!important}',
    '[data-theme=dark] [style*="color:#0f172a"],[data-theme=dark] [style*="color:#111827"],[data-theme=dark] [style*="color:#1f2937"],[data-theme=dark] [style*="color:#334155"],[data-theme=dark] [style*="color:#000"]{color:#e5e7eb!important}',
    '[data-theme=dark] .modal .modal-footer{background:#0f172a}[data-theme=dark] .tw-help,[data-theme=dark] .tw-vpk,[data-theme=dark] .tw-co-bank{background:#111827;color:#cbd5e1;border-color:#1f2937}[data-theme=dark] .tw-sdot{box-shadow:0 0 0 2px #0f172a}',
    '[data-theme=dark] .tw-tr-card,[data-theme=dark] .tw-tr-chip,[data-theme=dark] .tal-row,[data-theme=dark] .tal-tile,[data-theme=dark] .tal-chip{background:#111827!important;color:#e5e7eb;border-color:#1f2937}',
    '[data-theme=dark] .fi,[data-theme=dark] select.fi,[data-theme=dark] textarea.fi{background:#0b1220!important;color:#e5e7eb!important;border-color:#334155!important}[data-theme=dark] .fi::placeholder{color:#64748b}',
    '[data-theme=dark] table th{background:#111827!important;color:#cbd5e1!important}[data-theme=dark] table td{border-color:#1f2937!important}[data-theme=dark] .leaflet-tile{filter:brightness(.75) contrast(1.1) saturate(.8)}',
    '@media (prefers-reduced-motion: reduce){.page.on.tw-pg-in,.tw-pulse1,.tw-saved{animation:none!important}}'
  ].join('\n');
  document.head.appendChild(st);
})();
