/* ═══════════════════════════════════════════════════════════════════════
   Look & feel
   🎨 A colour for each section (fuel, crew, engineering, money, papers,
      port, vehicles) on the sidebar, page title and cards
   🚦 Same status colours everywhere (done / due / late / closed)
   🚢 Vessel cards: coloured edge for working / in port / breakdown / off hire
   ✨ Small, quick animations (fade in pages, pop-ups rise, ✓ after save,
      badge bounce) — off for "reduce motion" and by the Master switch
   📱 Phone bottom bar: your most-used pages
   🟢 Live / ⏳ Saving / 🔴 Offline in words
   🕒 Due dates say "in 3 d" / "5 d late"; empty lists show an Add button
   📌 Save buttons stay on screen in long forms
   Master: ⚙️ Look & feel in Master controls.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function L(k) { return (window.DB && Array.isArray(DB[k]) ? DB[k] : []).filter(Boolean); }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function who() { return window.CU ? (CU.username || CU.id || 'x') : 'x'; }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }
  function lf() { return (window.DB && DB.masterConfig && DB.masterConfig.lookFeel) || {}; }

  /* ═════════ sections ═════════ */
  var SEC = [
    ['fuel', '⛽ Fuel', '#d97706', /^(fuel|fuel-intel|bunker|hsd-|running-hours|orb|tides)/],
    ['crew', '👷 Crew & people', '#2563eb', /^(crew|ex-crew|salary|leave|hiring|nok|office-staff|users|signin|attendance|staff-expenses|drills)/],
    ['eng', '🛠 Engineering', '#ea580c', /^(engine|maintenance|deficiency|mat-|spares|part-specs|equip|drydock|jobs|workorders|checklist|incidents)/],
    ['money', '💰 Money', '#16a34a', /^(po-module|payment|bank|expenses|cash|invoices|quotations|financials|vendor-banks|port-dues|categories)/],
    ['papers', '📜 Papers', '#7c3aed', /^(certificates|vault|doc|letters|letterhead|contracts|compliance|ins-calendar|reports|monthly-report)/],
    ['port', '⚓ Port & trips', '#0d9488', /^(vtms|voyage|visit|trip|port-calls|dor)/],
    ['road', '🚗 Vehicles & courier', '#4f46e5', /^(vehicles|courier|ration)/],
    ['home', '🏠 Home & admin', '#0284c7', /./]
  ];
  function secOf(p) { p = String(p || ''); for (var i = 0; i < SEC.length; i++) if (SEC[i][3].test(p)) return SEC[i]; return SEC[SEC.length - 1]; }
  function colOf(s) { var c = (lf().colors || {})[s[0]]; return /^#[0-9a-f]{6}$/i.test(c || '') ? c : s[2]; }
  function cssVars() { return SEC.map(function (s) { return '--sec-' + s[0] + ':' + colOf(s); }).join(';'); }
  var stVars = document.createElement('style'); stVars.id = 'tw-lf-vars'; document.head.appendChild(stVars);
  function applyVars() { var t = ':root{' + cssVars() + '}'; if (stVars.textContent !== t) stVars.textContent = t; }

  /* 9.99.29: forms take the colour of the page they were opened from */
  function tagForms(sec) { if (!sec) { var p = document.querySelector('.page.on'); sec = secOf(p ? p.id.replace(/^p-/, '') : '')[0]; } var O = document.querySelectorAll('.overlay.on:not([data-sec]),.modal-overlay:not([data-sec])'); for (var i = 0; i < O.length; i++) O[i].setAttribute('data-sec', sec); }
  document.addEventListener('click', function () { setTimeout(function () { try { tagForms(); } catch (e) {} }, 0); setTimeout(function () { try { tagForms(); } catch (e) {} }, 250); }, true);
  function apply() {
    var b = document.body; if (!b) return;
    var c = lf(), color = c.color !== false, anim = c.anim !== false && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (b.classList.contains('tw-lf-c') !== color) b.classList.toggle('tw-lf-c', color);
    if (b.classList.contains('tw-lf-a') !== anim) b.classList.toggle('tw-lf-a', anim);
    applyVars();
    var p = document.querySelector('.page.on'), s = secOf(p ? p.id.replace(/^p-/, '') : '');
    if (p && p.getAttribute('data-sec') !== s[0]) p.setAttribute('data-sec', s[0]);   /* 9.99.27: on the page, not on <body> */
    tagForms(s[0]);
    if (color) document.querySelectorAll('.nav-item[data-page]:not([data-sec])').forEach(function (n) { n.setAttribute('data-sec', secOf(n.getAttribute('data-page'))[0]); });
    var sig = p ? p.id + '|' + p.getElementsByTagName('tr').length + '|' + p.getElementsByClassName('chip').length + '|' + (window.__twDataRev || 0) : '';
    if (sig !== apply.sig) { var fresh = !apply.sig || apply.sig.split('|')[0] !== (p && p.id); apply.sig = sig; var pp = p, job = function () { if (color && pp) status(pp); if (pp) { rel(pp); empty(pp); } };
      /* 9.99.29: on a page just opened, before it is painted (no jump); later changes when the computer is idle */
      if (fresh && window.requestAnimationFrame) requestAnimationFrame(job); else (window.requestIdleCallback || function (f) { return setTimeout(f, 250); })(job, { timeout: 1200 }); }
    chip(); badges();
    var pid = p ? p.id : ''; if (window.CU && (pid !== apply.pid || Date.now() - (apply.bt || 0) > 30000)) { apply.pid = pid; apply.bt = Date.now(); bottomBar(); }
  }

  /* ═════════ 🚦 status colours ═════════ */
  var ST = [
    ['ok', /^(done|completed?|paid|approved|fixed|closed ?✓|received|delivered|valid|active|ok|cleared|returned|in stock|fulfilled|signed|submitted|acknowledged|matched|operational|sailing|working)$/i],
    ['due', /^(pending|due( soon)?|open|in progress|draft|ordered|partly paid|partial|awaiting.*|requested|planned|scheduled|in renewal|resubmitted|under review|on hold|waiting)$/i],
    ['bad', /^(overdue|late|expired|rejected|failed|breakdown|urgent|critical|missing|not paid|unpaid|lost|damaged|off ?hire|nc|non.?conform.*)$/i],
    ['off', /^(closed|cancell?ed|archived|old|inactive|n\/a|superseded|laid up|dry dock)$/i]
  ];
  var DONE = new WeakSet();
  function status(p) {
    var n = 0;
    p.querySelectorAll('td, .chip, .badge, .status').forEach(function (el) {
      if (DONE.has(el) || ++n > 600) return; DONE.add(el);
      if (el.children.length > 1 || el.isContentEditable || el.querySelector('input,select,textarea,button')) return; var t = (el.textContent || '').replace(/^[^A-Za-z]+|[^A-Za-z)]+$/g, '').trim();
      if (!t || t.length > 22) return;
      for (var i = 0; i < ST.length; i++) if (ST[i][1].test(t)) {
        if (el.tagName === 'TD' && !el.children.length) { el.innerHTML = '<span class="tw-st tw-st-' + ST[i][0] + '">' + E(el.textContent.trim()) + '</span>'; el.setAttribute('data-st', ST[i][0]); }
        else if (el.tagName !== 'TD' && !/chip-(ok|warn|err)/.test(el.className)) { el.classList.add('tw-st', 'tw-st-' + ST[i][0]); el.setAttribute('data-st', ST[i][0]); }
        return;
      }
    });
  }

  /* ═════════ 🕒 dates in plain words ═════════ */
  var MON = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
  function rel(p) {
    if (lf().rel === false) return;
    var T = new Date(td() + 'T12:00:00'), n = 0;
    p.querySelectorAll('table').forEach(function (tb) {
      var sig = tb.rows.length + '|' + (tb.tBodies[0] && tb.tBodies[0].firstElementChild ? tb.tBodies[0].firstElementChild.textContent.length : 0); if (tb.__twRel === sig) return; tb.__twRel = sig;
      var heads = [].map.call(tb.querySelectorAll('thead th'), function (h) { return /due|expir|valid|next|until|renew|deadline|by\b|target/i.test(h.textContent); });
      if (heads.indexOf(true) < 0) return;
      tb.querySelectorAll('tbody tr').forEach(function (tr) {
        [].forEach.call(tr.children, function (c, i) {
          if (!heads[i] || DONE.has(c) || ++n > 600) return; DONE.add(c);
          var m = (c.textContent || '').match(/\b(\d{1,2})[ -](Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[ -](\d{4})\b/) || null, d;
          if (m) d = new Date(+m[3], MON[m[2]], +m[1], 12); else { m = (c.textContent || '').match(/\b(\d{4})-(\d{2})-(\d{2})\b/); if (m) d = new Date(+m[1], +m[2] - 1, +m[3], 12); }
          if (!d || isNaN(d)) return;
          var k = Math.round((d - T) / 864e5); if (k > 120 || k < -365) return;
          var t = k === 0 ? 'today' : k === 1 ? 'tomorrow' : k > 0 ? 'in ' + k + ' d' : (-k) + ' d late';
          c.insertAdjacentHTML('beforeend', ' <span class="tw-rel ' + (k < 0 ? 'bad' : k <= 15 ? 'due' : 'ok') + '">' + t + '</span>');
        });
      });
    });
  }

  /* ═════════ empty lists → Add button ═════════ */
  function empty(p) {
    if (p.querySelectorAll('tbody').length !== 1) return;
    p.querySelectorAll('tbody').forEach(function (tb) {
      if (tb.getAttribute('data-emp') === String(tb.rows.length)) return; tb.setAttribute('data-emp', String(tb.rows.length));
      var r = tb.rows; if (r.length > 1) return;
      var only = r[0]; if (r.length === 1 && !(only.cells.length === 1 && /^(no |nothing|empty)|not (found|yet)/i.test(only.textContent.trim()))) return;
      var add = p.querySelector('.page-hdr .btn-primary, .page-hdr .btn[onclick*="open"], .page-hdr .btn[onclick*="add"]'); if (!add || p.querySelector('.tw-emp-add')) return;
      var label = (add.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40) || 'Add';
      var cell = r.length ? only.cells[0] : null;
      var html = '<div class="tw-emp"><div class="tw-emp-i">🗂</div><div>Nothing here yet.</div><button class="btn btn-primary btn-sm tw-emp-add">' + E(label) + '</button></div>';
      if (cell) cell.innerHTML = html; else { var tr = tb.insertRow(); var c = tr.insertCell(); c.colSpan = 20; c.innerHTML = html; }
      var b = tb.querySelector('.tw-emp-add'); if (b) b.onclick = function () { add.click(); };
    });
  }

  /* ═════════ 🟢 live / saving / offline in words ═════════ */
  function chip() {
    var c = $i('tw-sync-chip'); if (!c) return;
    var t = (c.textContent || '').trim(), st = /⏳/.test(t) ? 'sv' : /📡/.test(t) ? 'off' : /☁/.test(t) ? 'ok' : '';
    if (!st) return;
    var lab = $i('tw-sync-lab'); if (!lab) { lab = document.createElement('span'); lab.id = 'tw-sync-lab'; lab.onclick = function () { c.click(); }; c.insertAdjacentElement('afterend', lab); }
    var txt = st === 'ok' ? '🟢 Live' : st === 'sv' ? '⏳ Saving' : '🔴 Offline';
    if (lab.textContent !== txt) { lab.textContent = txt; lab.className = 'tw-sync-' + st; lab.title = c.title; }
  }

  /* ═════════ ✨ badge bounce ═════════ */
  var badgeSeen = new WeakMap();
  function badges() {
    if (!document.body.classList.contains('tw-lf-a')) return;
    document.querySelectorAll('.nav-badge, .nb, [data-tone], .notif-count, #notif-badge, .mob-badge').forEach(function (b) {
      var n = parseInt(b.textContent, 10); if (isNaN(n)) return; var o = badgeSeen.get(b);
      if (o != null && n > o) { b.classList.remove('tw-bump'); void b.offsetWidth; b.classList.add('tw-bump'); }
      badgeSeen.set(b, n);
    });
  }

  /* ═════════ ✓ after save ═════════ */
  var lastBtn = null, lastAt = 0;
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.overlay.on .btn-primary, .overlay.on .modal-footer .btn'); if (b && !/cancel|close|back|✕/i.test(b.textContent)) { lastBtn = b.getBoundingClientRect(); lastAt = Date.now(); } }, true);
  function tick() {
    if (!lastBtn || Date.now() - lastAt > 2500 || !document.body.classList.contains('tw-lf-a')) return;
    var r = lastBtn; lastBtn = null;
    var d = document.createElement('div'); d.className = 'tw-tick'; d.textContent = '✓';
    d.style.left = (r.left + r.width / 2 - 22) + 'px'; d.style.top = (r.top + r.height / 2 - 22) + 'px';
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 900);
  }
  (function hook() {
    var o = window.closeModal; if (typeof o !== 'function') return setTimeout(hook, 700); if (o.__lf) return;
    var w = function () { var r = o.apply(this, arguments); try { tick(); } catch (e) {} return r; };
    Object.keys(o).forEach(function (k) { w[k] = o[k]; }); w.__lf = 1; window.closeModal = w; try { closeModal = w; } catch (e) {}
  })();

  /* ═════════ 🚢 vessel card edge ═════════ */
  function vState(v) {
    var s = String(v.status || '');
    if (L('engBreakdowns').some(function (b) { return b.vessel === v.id && !/fixed|closed|done/i.test(b.status || ''); })) return ['bad', '🛠 Breakdown'];
    if (/off ?hire|laid|dry ?dock|repair|idle|not in/i.test(s)) return ['off', s];
    if (L('portCalls').some(function (c) { return c.vessel === v.id && (c.arrival || c.arrDate) && !(c.departure || c.depDate); })) return ['port', '⚓ In port'];
    return ['ok', s || 'Working'];
  }
  (function hook() {
    if (!window.TWCard || typeof TWCard.use !== 'function') return setTimeout(hook, 700);
    TWCard.use('lf-edge', function (card, v) { if (!v || !card) return; var s = vState(v)[0]; if (card.getAttribute('data-vst') !== s) card.setAttribute('data-vst', s); }, { on: 'always' });
  })();

  /* ═════════ 📱 phone bottom bar: most used pages ═════════ */
  var ICON = { dashboard: '🏠', vessels: '🚢', fuel: '⛽', certificates: '📜', vault: '🗂', crew: '👷', tasklist: '📌', 'mat-request': '📦', 'engine-book': '🛠', vtms: '⚓', 'trip-register': '🧭', expenses: '💰', 'payment-advices': '💸', 'po-module': '🧾', salary: '💵', leave: '🏖', bunker: '⛽', vehicles: '🚗', maintenance: '🔧', alerts: '🔔', 'master-controls': '👑' };
  function useCount() { try { return JSON.parse(ls('tw_use_' + who()) || '{}'); } catch (e) { return {}; } }
  function countPage() { var p = document.querySelector('.page.on'); if (!p || !window.CU) return; var id = p.id.replace(/^p-/, ''); if (id === countPage.last) return; countPage.last = id; var c = useCount(); c[id] = (c[id] || 0) + 1; var k = Object.keys(c); if (k.length > 60) k.sort(function (a, b) { return c[a] - c[b]; }).slice(0, 20).forEach(function (x) { delete c[x]; }); ls('tw_use_' + who(), JSON.stringify(c)); }
  function label(p) { var n = document.querySelector('.nav-item[data-page="' + p + '"]'); var t = n ? n.textContent.replace(/\s+/g, ' ').trim() : p; t = t.replace(/\s*\d+$/, ''); var w = t.split(/\s+/).filter(function (x) { return /[A-Za-z0-9]/.test(x); }); var two = w.slice(0, 2).join(' '); return (two.length <= 11 ? two : w[0] || p).slice(0, 11); }
  function bottomBar() {
    countPage();
    var nav = $i('mobile-bottom-nav'); if (!nav || !window.CU || lf().bar === false) return;
    var c = useCount(), fixed = (lf().barPages || []).filter(Boolean);
    var adm = window.CU && (CU.role === 'master' || CU.role === 'admin'), simple = document.body.classList.contains('tw-simple');
    var allowed = function (p) { if (p === 'dashboard') return true; var n = document.querySelector('.nav-item[data-page="' + p + '"]'); if (!n || n.style.display === 'none' || n.hidden) return false; if (!adm && n.classList.contains('admin-only')) return false; if (simple && !n.classList.contains('tw-sok')) return false; return true; };
    var pick = fixed.length ? fixed.slice(0, 4) : ['dashboard'].concat(Object.keys(c).filter(function (p) { return p !== 'dashboard' && ICON[p] && allowed(p); }).sort(function (a, b) { return c[b] - c[a]; }).slice(0, 3));
    ['vessels', 'fuel', 'certificates', 'tasklist'].forEach(function (p) { if (pick.length < 4 && pick.indexOf(p) < 0 && allowed(p)) pick.push(p); });
    var sig = pick.join(','); if (nav.getAttribute('data-sig') === sig) return;
    if (nav.getAttribute('data-sig') && Date.now() - (bottomBar.at || 0) < 60000) return;   /* don't reshuffle under the finger */
    if (!nav.getAttribute('data-sig') && !Object.keys(c).length && !fixed.length && Date.now() - (bottomBar.t0 || (bottomBar.t0 = Date.now())) < 0) return;
    bottomBar.at = Date.now(); nav.setAttribute('data-sig', sig);
    nav.innerHTML = pick.map(function (p) { return '<div class="mob-nav-item" data-p="' + p + '" onclick="showPage(\'' + p + '\')"><span class="tw-bn-i">' + (ICON[p] || '•') + '</span><span>' + E(p === 'dashboard' ? 'Home' : label(p)) + '</span></div>'; }).join('')
      + '<div class="mob-nav-item" data-p="menu" onclick="toggleMobileSidebarMenu()"><span class="tw-bn-i">☰</span><span>More</span></div>';
    try { var on = document.querySelector('.page.on'); twMobNavMark(on ? on.id.replace(/^p-/, '') : 'dashboard'); } catch (e) {}
  }

  /* run at most every 0.4 s; the heavy parts only when the page's content changed */
  var lfT = 0, lfLast = 0;
  function applySoon() { var n = Date.now(); if (n - lfLast >= 400) { lfLast = n; apply(); } else if (!lfT) lfT = setTimeout(function () { lfT = 0; lfLast = Date.now(); apply(); }, 400 - (n - lfLast)); }
  try { TWUI.ensure('tw-look-feel', applySoon); } catch (e) {}

  /* ═════════ ⚙️ Master: look & feel ═════════ */
  window.twLookFeel = function () {
    if (!window.CU || CU.role !== 'master') { toast('Master only'); return; }
    var c = lf(), sw = function (k, t, d) { return '<label style="display:block;font-size:14px;margin:5px 0"><input type="checkbox" data-lf="' + k + '"' + (c[k] !== false ? ' checked' : '') + '> ' + t + (d ? ' <span style="font-size:12px;color:var(--t3)">' + d + '</span>' : '') + '</label>'; };
    var pages = [].slice.call(document.querySelectorAll('.nav-item[data-page]')).map(function (n) { return n.getAttribute('data-page'); }).filter(function (p, i, A) { return A.indexOf(p) === i; });
    var b = sw('anim', '✨ Animations', '(always off on devices set to “reduce motion”)') + sw('color', '🎨 Section colours and status colours') + sw('rel', '🕒 “in 3 d” / “5 d late” next to due dates') + sw('bar', '📱 Phone bottom bar learns each person’s most-used pages')
      + '<div class="tal-sec" style="margin-top:10px">Section colours</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:6px">' + SEC.map(function (s) { return '<label style="font-size:13.5px;display:flex;gap:8px;align-items:center"><input type="color" data-lfc="' + s[0] + '" value="' + colOf(s) + '"> ' + s[1] + '</label>'; }).join('') + '</div>'
      + '<div class="tal-sec" style="margin-top:10px">Phone bottom bar — same 4 pages for everyone (leave empty to learn per person)</div><div style="display:flex;gap:6px;flex-wrap:wrap">' + [0, 1, 2, 3].map(function (i) { return '<select class="fi" data-lfb="' + i + '" style="width:auto"><option value="">— learn —</option>' + pages.map(function (p) { return '<option value="' + E(p) + '"' + ((c.barPages || [])[i] === p ? ' selected' : '') + '>' + E(label(p)) + '</option>'; }).join('') + '</select>'; }).join('') + '</div>'
      + '<div style="margin-top:12px"><button class="btn btn-primary" id="lf-save">Save for everyone</button> <button class="btn btn-ghost" id="lf-reset">Default colours</button></div>';
    window.__twBox('tw-lf', '🎨 Look & feel', 'Applies to every login.', b, 680);
    document.querySelectorAll('#tw-lf [data-lfc]').forEach(function (i) { i.oninput = function () { document.documentElement.style.setProperty('--sec-' + i.getAttribute('data-lfc'), i.value); }; });
    $i('lf-reset').onclick = function () { document.querySelectorAll('#tw-lf [data-lfc]').forEach(function (i) { var s = SEC.filter(function (x) { return x[0] === i.getAttribute('data-lfc'); })[0]; i.value = s[2]; document.documentElement.style.setProperty('--sec-' + s[0], s[2]); }); };
    $i('lf-save').onclick = function () {
      var n = { colors: {}, barPages: [] };
      document.querySelectorAll('#tw-lf [data-lf]').forEach(function (i) { n[i.getAttribute('data-lf')] = i.checked; });
      document.querySelectorAll('#tw-lf [data-lfc]').forEach(function (i) { n.colors[i.getAttribute('data-lfc')] = i.value; });
      document.querySelectorAll('#tw-lf [data-lfb]').forEach(function (i) { if (i.value) n.barPages.push(i.value); });
      DB.masterConfig = DB.masterConfig || {}; DB.masterConfig.lookFeel = n;
      SEC.forEach(function (s) { document.documentElement.style.removeProperty('--sec-' + s[0]); });
      try { saveDB(); TWSync.syncNow(['masterConfig']); audit('🎨 Look & feel changed', 'var(--accent)'); } catch (e) {}
      var nav = $i('mobile-bottom-nav'); if (nav) nav.removeAttribute('data-sig');
      toast('Saved ✓', 'var(--ok)'); $i('tw-lf').remove(); apply();
    };
  };
  try { TWUI.ensure('tw-lf-mc', function () { var l = document.querySelector('#p-master-controls .tw-mc-links'); if (l && !l.querySelector('.tw-lf-m')) l.insertAdjacentHTML('afterbegin', '<button class="tw-mc-l tw-lf-m" onclick="twLookFeel()"><span>🎨</span>Look &amp; feel</button>'); }); } catch (e) {}

  /* ═════════ styles ═════════ */
  var st = document.createElement('style'); st.id = 'tw-lf-css';
  var secCss = SEC.map(function (s) { return 'body.tw-lf-c .page[data-sec="' + s[0] + '"],body.tw-lf-c .overlay[data-sec="' + s[0] + '"],body.tw-lf-c .modal-overlay[data-sec="' + s[0] + '"]{--sec:var(--sec-' + s[0] + ')}body.tw-lf-c .nav-item[data-sec="' + s[0] + '"]{--nsec:var(--sec-' + s[0] + ')}'; }).join('');
  st.textContent = secCss
    /* section colour on sidebar, page title, cards */
    + 'body.tw-lf-c .nav-item[data-sec]{border-left:3px solid transparent}body.tw-lf-c .nav-item[data-sec] svg,body.tw-lf-c .nav-item[data-sec] .ni-ic{color:var(--nsec)}'
    + 'body.tw-lf-c .nav-item[data-sec].active,body.tw-lf-c .nav-item[data-sec].on{border-left-color:var(--nsec);background:color-mix(in srgb,var(--nsec) 12%,transparent)}'
    + 'body.tw-lf-c .page[data-sec]>.page-hdr{border-left:5px solid var(--sec);padding-left:12px;border-radius:4px}'
    + 'body.tw-lf-c .page[data-sec]>.page-hdr .page-hdr-title{color:color-mix(in srgb,var(--sec) 70%,var(--t1))}'
    + 'body.tw-lf-c .page[data-sec] .data-card{border-top:2px solid color-mix(in srgb,var(--sec) 35%,transparent)}'
    + 'body.tw-lf-c .page[data-sec] thead th{background:color-mix(in srgb,var(--sec) 9%,transparent)}'
    + 'body.tw-lf-c .page[data-sec] .btn-primary{background:var(--sec);border-color:var(--sec)}'
    + 'body.tw-lf-c :is(.overlay,.modal-overlay)[data-sec] .modal{border-top:5px solid var(--sec)!important}'
    + 'body.tw-lf-c :is(.overlay,.modal-overlay)[data-sec] .modal-title,body.tw-lf-c :is(.overlay,.modal-overlay)[data-sec] .modal h2,body.tw-lf-c :is(.overlay,.modal-overlay)[data-sec] .modal h3{color:color-mix(in srgb,var(--sec) 75%,var(--t1))}'
    + 'body.tw-lf-c :is(.overlay,.modal-overlay)[data-sec] .fl,body.tw-lf-c :is(.overlay,.modal-overlay)[data-sec] .modal label.fl{color:color-mix(in srgb,var(--sec) 60%,var(--t2))!important}'
    + 'body.tw-lf-c :is(.overlay,.modal-overlay)[data-sec] .fi:focus,body.tw-lf-c :is(.overlay,.modal-overlay)[data-sec] .fi:focus-visible{border-color:var(--sec)!important;box-shadow:0 0 0 3px color-mix(in srgb,var(--sec) 20%,transparent)!important;outline:0}'
    + 'body.tw-lf-c :is(.overlay,.modal-overlay)[data-sec] .fi{background:color-mix(in srgb,var(--sec) 3%,var(--s1,#fff))}'
    + 'body.tw-lf-c :is(.overlay,.modal-overlay)[data-sec] input[type=radio],body.tw-lf-c :is(.overlay,.modal-overlay)[data-sec] input[type=checkbox]{accent-color:var(--sec)}'
    + 'body.tw-lf-c :is(.overlay,.modal-overlay)[data-sec] label:has(>input[type=radio]:checked){border-color:var(--sec)!important;background:color-mix(in srgb,var(--sec) 10%,transparent)!important}'
    + 'body.tw-lf-c :is(.overlay,.modal-overlay)[data-sec] .btn-primary{background:var(--sec)!important;border-color:var(--sec)!important;color:#fff!important}'
    /* dashboard number cards */
    + 'body.tw-lf-c .kpi.kpi-ok{background:color-mix(in srgb,#16a34a 9%,var(--bg1,#fff))}body.tw-lf-c .kpi.kpi-warn{background:color-mix(in srgb,#d97706 10%,var(--bg1,#fff))}body.tw-lf-c .kpi.kpi-err{background:color-mix(in srgb,#dc2626 9%,var(--bg1,#fff))}body.tw-lf-c .kpi.kpi-accent{background:color-mix(in srgb,var(--accent) 10%,var(--bg1,#fff))}'
    /* status colours */
    + '.tw-st{display:inline-block;padding:1px 8px;border-radius:999px;font-size:.92em;font-weight:700;white-space:nowrap}'
    + 'body.tw-lf-c .tw-st-ok{background:#dcfce7;color:#166534}body.tw-lf-c .tw-st-due{background:#fef3c7;color:#92400e}body.tw-lf-c .tw-st-bad{background:#fee2e2;color:#991b1b}body.tw-lf-c .tw-st-off{background:#e2e8f0;color:#475569}'
    + 'body:not(.tw-lf-c) .tw-st{padding:0;background:none}'
    + '.tw-rel{font-size:11px;font-weight:700;white-space:nowrap;padding:0 6px;border-radius:999px}.tw-rel.bad{color:#b91c1c;background:#fee2e2}.tw-rel.due{color:#92400e;background:#fef3c7}.tw-rel.ok{color:#64748b}'
    /* vessel cards */
    + 'body.tw-lf-c [data-vst]{border-left:5px solid transparent!important}body.tw-lf-c [data-vst="ok"]{border-left-color:#16a34a!important}body.tw-lf-c [data-vst="port"]{border-left-color:#0d9488!important}body.tw-lf-c [data-vst="bad"]{border-left-color:#dc2626!important}body.tw-lf-c [data-vst="off"]{border-left-color:#94a3b8!important}'
    /* empty lists */
    + '.tw-emp{text-align:center;padding:22px 10px;color:var(--t3);font-size:14px}.tw-emp-i{font-size:30px;margin-bottom:4px}.tw-emp .btn{margin-top:8px}'
    /* live chip */
    + '#tw-sync-lab{font-size:12px;font-weight:700;padding:3px 9px;border-radius:999px;margin-left:4px;cursor:pointer;white-space:nowrap}.tw-sync-ok{background:#dcfce7;color:#166534}.tw-sync-sv{background:#e0f2fe;color:#075985}.tw-sync-off{background:#fee2e2;color:#991b1b}'
    /* save buttons stay visible */
    + '.overlay.on .modal>.modal-footer:last-child,.overlay.on .modal>.modal-actions:last-child{position:sticky;bottom:-24px;background:inherit;z-index:3;margin-left:-24px;margin-right:-24px;margin-bottom:-24px;padding:12px 24px calc(14px + env(safe-area-inset-bottom));border-top:1px solid var(--b1);border-radius:0 0 20px 20px}'
    /* phone bar */
    + '#mobile-bottom-nav .tw-bn-i{font-size:21px;line-height:1}#mobile-bottom-nav .mob-nav-item span:last-child{font-size:10.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:68px}'
    /* animations: only transform & opacity (cheap) */
    + '@keyframes twFade{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}@keyframes twRise{from{opacity:0;transform:translateY(18px) scale(.985)}to{opacity:1;transform:none}}@keyframes twBump{0%{transform:scale(1)}40%{transform:scale(1.35)}100%{transform:scale(1)}}@keyframes twTickA{0%{opacity:0;transform:scale(.4)}30%{opacity:1;transform:scale(1.1)}70%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1) translateY(-14px)}}'
    + 'body.tw-lf-a .overlay.on>.modal{animation:twRise .22s cubic-bezier(.2,.8,.2,1)}body.tw-lf-a .tw-bump{animation:twBump .45s ease-out}'
    + '.tw-tick{position:fixed;z-index:10095;width:44px;height:44px;border-radius:50%;background:#16a34a;color:#fff;font-size:26px;font-weight:900;display:flex;align-items:center;justify-content:center;pointer-events:none;animation:twTickA .85s ease-out forwards;box-shadow:0 6px 18px rgba(22,163,74,.4)}'
    + '@media (prefers-reduced-motion: reduce){.tw-tick,.tw-bump,.overlay.on>.modal,#tw-pill,.tw-rip i,#tw-skel,.tw-sx-dd{animation:none!important;transition:none!important}}';
  document.head.appendChild(st);
  applyVars();
})();
