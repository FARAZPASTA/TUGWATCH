/* ═══════════════════════════════════════════════════════════════════════
   Everyday helpers
   🔍 One search for everything (Ctrl+K / ⌘K, or the 🔍 button)
   ↩️ Undo for 10 s after anything is deleted
   📝 Forms remember what you typed if the phone locks or the page reloads
   ☀️ My day — your tasks, things waiting for you, logs and certificates due
   🗜 Photos shrunk before upload (JPEG / HEIC, not PDFs or signatures)
   🎤 Speak instead of typing in remarks boxes (where the browser can)
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function L(k) { return (window.DB && Array.isArray(DB[k]) ? DB[k] : []).filter(Boolean); }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function fd(d) { try { return fmtDate(String(d).slice(0, 10)); } catch (e) { return d; } }
  function vn(id) { try { return id ? vname(id) || '' : ''; } catch (e) { return ''; } }
  function U(s) { return String(s || '').toUpperCase(); }
  function isA() { return window.CU && (CU.role === 'master' || CU.role === 'admin'); }
  function who() { return window.CU ? (CU.username || CU.id || 'x') : 'x'; }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} return null; }
  function opt() { return (window.DB && DB.masterConfig && DB.masterConfig.everyday) || {}; }

  /* ═════════ 🔍 search everything ═════════ */
  var SRC = [
    ['vessels', '🚢', 'Boat', 'vessels', ['name', 'imo', 'regNo', 'callSign']],
    ['crew', '⚓', 'Crew', 'crew', ['name', 'mob', 'cdc', 'indos', 'crewno', 'role']],
    ['exCrew', '📜', 'Ex-crew', 'ex-crew', ['name', 'mob', 'cdc', 'vessels']],
    ['officeStaff', '🏢', 'Office staff', 'office-staff', ['name', 'phone', 'mobile', 'desig']],
    ['certs', '📜', 'Certificate', 'certificates', ['name', 'type', 'certNo', 'no', 'issuer']],
    ['ndcRecords', '📄', 'NDC', 'vtms', ['ndcNo', 'fromPort', 'toPort']],
    ['portCalls', '⚓', 'Port call', 'vtms', ['port', 'agent', 'job', 'charterer']],
    ['tripRegister', '🧭', 'Trip', 'trip-register', ['client', 'job', 'from', 'to', 'route', 'ref']],
    ['purchaseOrders', '🧾', 'PO', 'po-module', ['no', 'poNo', 'supplier']],
    ['requests', '📦', 'Request', 'mat-request', ['ref', 'item', 'partno', 'reqby']],
    ['engParts', '🔩', 'Part', 'engine-book', ['name', 'partNo', 'spec']],
    ['engBreakdowns', '🛠', 'Breakdown', 'engine-book', ['machine', 'what', 'mechanic']],
    ['spares', '🔩', 'Spare', 'spares', ['name', 'item', 'partNo', 'code']],
    ['maint', '🔧', 'Maintenance', 'maintenance', ['desc', 'type', 'notes']],
    ['equipChanges', '🔁', 'Equipment', 'equip-register', ['type', 'oldEquip', 'newEquip', 'byVendor']],
    ['vendors', '🏭', 'Vendor', 'vendors', ['name', 'gst', 'cat', 'phone']],
    ['vendorBanks', '🏦', 'Payee', 'vendor-banks', ['name', 'bank', 'mobile']],
    ['contactsDir', '📇', 'Contact', 'contacts-dir', ['name', 'org', 'phone', 'email']],
    ['taskList', '📌', 'Task', 'tasklist', ['title', 'assignedTo', 'desc']],
    ['paymentAdvices', '💸', 'Payment advice', 'payment-advices', ['adviceNo', 'vendorName', 'vendor', 'remarks']],
    ['expenses', '💰', 'Expense', 'expenses', ['desc', 'cat', 'billno', 'crewName']],
    ['bunkerReceipts', '⛽', 'Bunker receipt', 'bunker', ['receiptNo', 'supplier', 'vehicle', 'driver']],
    ['portDues', '⚓', 'Port dues', 'port-dues', ['port', 'agent', 'invoice']],
    ['incidents', '⚠️', 'Incident', 'incidents', ['type', 'cause', 'location']],
    ['leaveRecords', '🏖', 'Leave', 'leave', ['crewName', 'leaveType', 'reliefName']],
    ['salaries', '👷', 'Salary', 'salary', ['crewName', 'month', 'ref']],
    ['vehicles', '🚗', 'Vehicle', 'vehicles', ['regNo', 'no', 'name', 'driver']],
    ['quotations', '🧮', 'Quotation', 'quotations', ['no', 'client', 'subject']],
    ['letters', '✉️', 'Letter', 'letters', ['ref', 'subject', 'to']],
    ['incidents', '⚠️', 'Incident', 'incidents', ['type', 'cause']]
  ];
  function title(r, f) { for (var i = 0; i < f.length; i++) if (r[f[i]]) return String(r[f[i]]); return ''; }
  /* 9.99.28: MiniSearch (lucaong/minisearch, MIT) — word-start and typo-tolerant search, best matches first.
     The index is built from the lists below once, and again only after the data changed. */
  var MS = null, MSrev = -1, MSrows = [];
  function msIndex() {
    if (typeof window.MiniSearch !== 'function') return null;
    var rev = window.__twDataRev || 0; if (MS && MSrev === rev) return MS;
    var seen = {}, rows = [];
    SRC.forEach(function (s) {
      if (seen[s[0]]) return; seen[s[0]] = 1;
      if (/^(salaries|paymentAdvices|expenses|vendorBanks|purchaseOrders)$/.test(s[0]) && !isA()) return;
      L(s[0]).forEach(function (r) { var t = title(r, s[4]); if (!t) return; rows.push({ id: rows.length, t: t, x: s[4].map(function (k) { return r[k] || ''; }).join(' '), v: vn(r.vessel || r.vesselId), s: s, r: r }); });
    });
    var m = new MiniSearch({ fields: ['t', 'x', 'v'], storeFields: [], searchOptions: { boost: { t: 3, v: 1.5 }, prefix: true, fuzzy: function (term) { return term.length > 3 ? 0.2 : 0; }, combineWith: 'AND' } });
    m.addAll(rows.map(function (o) { return { id: o.id, t: o.t, x: o.x, v: o.v }; }));
    MS = m; MSrev = rev; MSrows = rows; return MS;
  }
  function find(q) {
    try {
      var m = msIndex();
      if (m && String(q || '').trim()) return m.search(String(q).trim()).slice(0, 60).map(function (h) { var o = MSrows[h.id]; return { s: o.s, r: o.r, t: o.t, sc: -h.score, d: String(o.r.date || o.r.sailDate || o.r.due || '').slice(0, 10) }; });
    } catch (e) {}
    return findPlain(q);
  }
  function findPlain(q) {
    var w = U(q).split(/\s+/).filter(Boolean); if (!w.length) return [];
    var out = [], seen = {};
    SRC.forEach(function (s) {
      if (seen[s[0]]) return; seen[s[0]] = 1;
      if (/^(salaries|paymentAdvices|expenses|vendorBanks|purchaseOrders)$/.test(s[0]) && !isA()) return;
      L(s[0]).forEach(function (r) {
        var hay = U(s[4].map(function (k) { return r[k] || ''; }).join(' ') + ' ' + vn(r.vessel || r.vesselId));
        for (var i = 0; i < w.length; i++) if (hay.indexOf(w[i]) < 0) return;
        var t = title(r, s[4]); if (!t) return;
        var score = U(t).indexOf(w[0]) === 0 ? 0 : 1;
        out.push({ s: s, r: r, t: t, sc: score, d: String(r.date || r.sailDate || r.due || '').slice(0, 10) });
      });
    });
    return out.sort(function (a, b) { return a.sc - b.sc || String(b.d).localeCompare(String(a.d)); }).slice(0, 60);
  }
  window.twSearch = function () {
    var o = $i('tw-gs'); if (o) { o.remove(); return; }
    var m = document.createElement('div'); m.id = 'tw-gs'; m.className = 'overlay on'; m.style.zIndex = 10080; m.style.alignItems = 'flex-start';
    m.innerHTML = '<div class="modal tw-gs-box"><input class="fi" id="tw-gs-q" autocomplete="off" placeholder="🔍 Search boats, crew, NDC, PO, parts, vendors, tasks…"><div id="tw-gs-r"></div><div class="tw-gs-hint">↑ ↓ to move · Enter to open · Esc to close</div></div>';
    m.addEventListener('click', function (e) { if (e.target === m) m.remove(); });
    document.body.appendChild(m);
    var q = $i('tw-gs-q'), box = $i('tw-gs-r'), R = [], sel = 0, t = 0;
    function draw() {
      box.innerHTML = R.length ? R.map(function (x, i) { var v = vn(x.r.vessel || x.r.vesselId); return '<div class="tw-gs-row' + (i === sel ? ' on' : '') + '" data-i="' + i + '"><span class="tw-gs-ic">' + x.s[1] + '</span><div><b>' + E(x.t) + '</b><div class="tw-gs-sub">' + E(x.s[2]) + (v ? ' · ' + E(v) : '') + (x.d ? ' · ' + fd(x.d) : '') + '</div></div></div>'; }).join('')
        : (q.value.trim() ? '<div class="tw-gs-sub" style="padding:14px">Nothing found for “' + E(q.value) + '”.</div>' : '');
      [].forEach.call(box.querySelectorAll('.tw-gs-row'), function (el) { el.onclick = function () { open(R[+el.getAttribute('data-i')]); }; });
    }
    function open(x) {
      if (!x) return; m.remove();
      try { go(x.s[3]); } catch (e) { try { showPage(x.s[3]); } catch (e2) {} }
      setTimeout(function () {
        var p = document.querySelector('.page.on'), inp = p && p.querySelector('input[type=search], input[placeholder*="earch"], input[placeholder*="🔍"]');
        if (inp) { inp.value = x.t; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('keyup', { bubbles: true })); }
        toast(x.s[1] + ' ' + x.t, 'var(--accent)');
      }, 350);
    }
    q.oninput = function () { clearTimeout(t); t = setTimeout(function () { R = find(q.value); sel = 0; draw(); }, 120); };
    q.onkeydown = function (e) {
      if (e.key === 'ArrowDown') { sel = Math.min(R.length - 1, sel + 1); draw(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); draw(); e.preventDefault(); }
      else if (e.key === 'Enter') open(R[sel]); else if (e.key === 'Escape') m.remove();
    };
    setTimeout(function () { q.focus(); }, 30);
  };
  /* 9.99.22: one search only — the top bar's 🔍 box (Ctrl+K / ⌘K). Records found here are added to its list. */
  /* top bar: on screens narrower than 1800 px the long buttons show only their icon, so the search box and tide fit */
  function tbWrap() {
    ['tw-crx-btn', 'tw-ap-btn', 'tw-rq-btn'].map($i).concat([].slice.call(document.querySelectorAll('#tw-tools > button'))).forEach(function (b) {
      if (!b) return;
      [].slice.call(b.childNodes).forEach(function (n) {
        if (n.nodeType !== 3 || !/[A-Za-z]/.test(n.nodeValue)) return;
        var m = n.nodeValue.match(/^([^A-Za-z]*)(.*?)(\s*)$/); if (!m) return;
        var sp = document.createElement('span'); sp.className = 'tw-tbl'; sp.textContent = m[2];
        if (!b.title) b.title = m[2].trim();
        var f = document.createDocumentFragment(); if (m[1]) f.appendChild(document.createTextNode(m[1])); f.appendChild(sp); if (m[3]) f.appendChild(document.createTextNode(m[3]));
        b.replaceChild(f, n);
      });
    });
  }
  try { TWUI.ensure('tw-tb-wrap', tbWrap); } catch (e) {}
  /* 9.99.25: the top bar fits itself to the space really there (any screen, any browser, any zoom):
     step 1 long buttons show only their icon, step 2 the tide box hides, step 3 search becomes a 🔍 button */
  function tbFit(force) {
    var tb = $i('topbar'); if (!tb || !tb.offsetWidth) return;
    var c = $i('topbar-center'), sig = window.innerWidth + '|' + tb.children.length + '|' + (tb.querySelector('.topbar-actions') || tb).children.length + '|' + (window.devicePixelRatio || 1);
    if (!force && tb.__fit === sig) {   /* same screen: only step up if something no longer fits (a count or name got longer) */
      if (Date.now() - (tb.__fitAt || 0) < 1000) return;
      /* 9.99.32: a moment of overflow (search box opening, a long name) used to shrink the search to an icon for good; now worked out afresh, and never while the search is open */
      if (document.querySelector('.tw-sx.open') || (document.activeElement && tb.contains(document.activeElement))) return;
    }
    tb.__fit = sig; tb.__fitAt = Date.now();
    var over = function () { return tb.scrollWidth > tb.clientWidth + 1 || (c && c.scrollWidth > c.clientWidth + 1) || [].some.call(tb.querySelectorAll('.topbar-actions > *, #topbar-center > *'), function (x) { var r = x.getBoundingClientRect(), p = tb.getBoundingClientRect(); return r.width && (r.right > p.right + 1 || r.left < p.left - 1); }); };
    tb.classList.remove('tw-tbc1', 'tw-tbc2', 'tw-tbc3');
    for (var k = 1; k <= 3 && over(); k++) tb.classList.add('tw-tbc' + k);
  }
  window.twTbFit = tbFit;
  var fitT = 0; window.addEventListener('resize', function () { clearTimeout(fitT); fitT = setTimeout(function () { tbFit(true); }, 120); });
  try { TWUI.ensure('tw-tb-fit', function () { var tb = $i('topbar'); if (!tb) return; var sig = window.innerWidth + '|' + tb.children.length + '|' + (tb.querySelector('.topbar-actions') || tb).children.length + '|' + (window.devicePixelRatio || 1); if (tb.__fit !== sig) tbFit(false); }); } catch (e) {}   /* 9.99.27: no layout reads on every change, only when the bar itself changed */
  setTimeout(function () { tbFit(true); }, 1500); setTimeout(function () { tbFit(true); }, 5000); setInterval(function () { if (!document.hidden) tbFit(false); }, 6000);
  window.twFindRecords = function (q) {
    return find(q).filter(function (x) { return !/^(vessels|crew)$/.test(x.s[0]); }).map(function (x) {
      var v = vn(x.r.vessel || x.r.vesselId);
      return { id: 'r:' + x.s[0] + ':' + x.r.id, ic: x.s[1], t: x.t, s: x.s[2] + (v ? ' · ' + v : '') + (x.d ? ' · ' + fd(x.d) : ''), run: function () { openRec(x); } };
    });
  };
  function openRec(x) {
    try { go(x.s[3]); } catch (e) { try { showPage(x.s[3]); } catch (e2) {} }
    setTimeout(function () {
      var p = document.querySelector('.page.on'), inp = p && p.querySelector('input[type=search], input[placeholder*="earch"], input[placeholder*="🔍"]');
      if (inp) { inp.value = x.t; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('keyup', { bubbles: true })); }
    }, 350);
  }
  var oldSearch = window.twSearch; window.twSearch = function () { if (typeof window.twJump === 'function') twJump(); else oldSearch(); };

  /* ═════════ ↩️ undo after delete ═════════ */
  var SNAP = null, skip = 0, lastAct = 0;
  /* 9.99.29: only after a real delete — a tap on a delete/remove button or a 'Yes, delete' answer — never after login, sync or tidy-ups */
  var cuAt = 0, cuWas = null;
  document.addEventListener('pointerdown', function (e) {
    var b = e.target && e.target.closest && e.target.closest('button,a,[onclick],.btn');
    if (!b) return;
    var t = (b.textContent || '') + ' ' + (b.title || '') + ' ' + (b.getAttribute('onclick') || '') + ' ' + (b.className || '') + ' ' + [].map.call(b.attributes, function (a) { return a.name; }).join(' ');
    if (/🗑|delete|remove|\bdel\b|-del\b|btn-danger|discard|trash/i.test(t)) lastAct = Date.now();
  }, true);
  (function wrapConfirm() { var c = window.confirm; if (!c || c.__undo) return; var w = function () { var r = c.apply(window, arguments); if (r && /delet|remov|bin|discard/i.test(String(arguments[0] || ''))) lastAct = Date.now(); return r; }; w.__undo = 1; window.confirm = w; })();
  setInterval(function () { var u = window.CU ? (CU.username || CU.name || CU.id || 1) : null; if (u !== cuWas) { cuWas = u; cuAt = Date.now(); SNAP = null; } }, 500);
  function colsNow() { var c = []; if (!window.DB) return c; for (var k in DB) { var a = DB[k]; if (Array.isArray(a) && a.length && a[0] && typeof a[0] === 'object' && 'id' in a[0]) c.push(k); } return c; }
  function snapCol(k) { var m = {}; (DB[k] || []).forEach(function (r, i) { if (r && r.id != null) m[r.id] = [r, i]; }); return m; }
  function snapAll() { SNAP = {}; colsNow().forEach(function (k) { SNAP[k] = snapCol(k); }); }
  function check() {
    if (!SNAP) { snapAll(); return; }
    var gone = [];
    colsNow().concat(Object.keys(SNAP)).forEach(function (k, _, A) {
      if (A.indexOf(k) !== _ ) return;
      var prev = SNAP[k] || {}, now = snapCol(k);
      for (var id in prev) if (!(id in now)) gone.push({ col: k, id: id, rec: prev[id][0], idx: prev[id][1] });
      SNAP[k] = now;
    });
    if (skip) { skip = 0; return; }
    /* admins already get the Recycle-bin undo bar for these: don't show two */
    try { var rd = {}, now0 = Date.now(); (DB.recentDeletions || []).slice(0, 60).forEach(function (t) { if (t && t.item && now0 - new Date(t.deletedAt).getTime() < 15000) rd[t.col + '|' + t.item.id] = 1; }); gone = gone.filter(function (g) { return !rd[g.col + '|' + g.id]; }); } catch (e) {}
    /* only deletes the person just did (a tap or key in the last 4 s), not tidy-up jobs */
    if (gone.length && gone.length <= 50 && opt().undo !== false && Date.now() - lastAct < 6000 && Date.now() - cuAt > 20000 && performance.now() > 30000) offer(gone);
  }
  function label(g) { var r = g.rec; return r.name || r.title || r.item || r.no || r.ndcNo || r.adviceNo || r.desc || r.what || r.crewName || r.type || 'record'; }
  function offer(G) {
    var o = $i('tw-undo'); if (o) o.remove();
    var d = document.createElement('div'); d.id = 'tw-undo'; d.className = 'tw-undo';
    d.innerHTML = '<span>🗑 Deleted ' + (G.length === 1 ? '“' + E(String(label(G[0])).slice(0, 40)) + '”' : G.length + ' records') + '</span><button>↩️ Undo</button><i></i>';
    document.body.appendChild(d);
    var t = setTimeout(function () { d.classList.add('out'); setTimeout(function () { d.remove(); }, 300); }, 10000);
    d.querySelector('button').onclick = function () {
      clearTimeout(t); var cols = {};
      G.slice().sort(function (a, b) { return a.idx - b.idx; }).forEach(function (g) {
        if (!Array.isArray(DB[g.col])) DB[g.col] = [];
        if (DB[g.col].some(function (r) { return r && r.id === g.rec.id; })) return;
        DB[g.col].splice(Math.min(g.idx, DB[g.col].length), 0, g.rec); cols[g.col] = 1;
      });
      skip = 0; try { saveDB(); TWSync.syncNow(Object.keys(cols)); audit('↩️ Undo: put back ' + G.length + ' deleted record(s)', 'var(--ok)'); } catch (e) {}
      d.remove(); toast('↩️ Put back ✓', 'var(--ok)');
      try { var p = document.querySelector('.page.on'); if (p) showPage(p.id.replace(/^p-/, '')); } catch (e) {}
    };
  }
  (function hook() {
    if (typeof window.saveDB !== 'function') return setTimeout(hook, 500);
    var o = window.saveDB; if (o.__undo) return;
    var w = function () { var r = o.apply(this, arguments); try { if (window.CU) check(); } catch (e) {} return r; };
    Object.keys(o).forEach(function (k) { w[k] = o[k]; }); w.__undo = 1; window.saveDB = w; try { saveDB = w; } catch (e) {}
    /* changes from other people are not "my delete": refresh the picture after each one */
    var lc = window.twLiveChanged; if (typeof lc === 'function' && !lc.__undo) { var w2 = function (col) { var r = lc.apply(this, arguments); try { if (SNAP && col && Array.isArray(DB[col])) SNAP[col] = snapCol(col); else if (SNAP && !col) snapAll(); } catch (e) {} return r; }; Object.keys(lc).forEach(function (k) { w2[k] = lc[k]; }); w2.__undo = 1; window.twLiveChanged = w2; try { twLiveChanged = w2; } catch (e) {} }
    setTimeout(function () { try { snapAll(); } catch (e) {} }, 2000);
  })();
  setInterval(function () { if (!window.CU || document.hidden) return; try { colsNow().forEach(function (k) { if (SNAP && !SNAP[k]) SNAP[k] = snapCol(k); }); } catch (e) {} }, 60000);

  /* ═════════ 📝 forms remember what you typed ═════════ */
  var DR = 'tw_draft_', openAt = {}, clicked = {};
  function fields(ov) { return [].slice.call(ov.querySelectorAll('input[id], select[id], textarea[id]')).filter(function (f) { return !/^(file|password|hidden|button|submit)$/i.test(f.type || '') && !/pass|pin|otp/i.test(f.id); }); }
  function val(f) { return f.type === 'checkbox' || f.type === 'radio' ? (f.checked ? '1' : '') : f.value; }
  function setv(f, v) { if (f.type === 'checkbox' || f.type === 'radio') f.checked = v === '1'; else f.value = v; f.dispatchEvent(new Event('input', { bubbles: true })); f.dispatchEvent(new Event('change', { bubbles: true })); }
  function dkey(ov) { return DR + who() + '_' + ov.id; }
  function watchOverlay(ov) {
    if (!ov.id || ov.id === 'login-screen' || /^tw-(gs|tk|pp|dh|news|dc|bk|ce|pb|cb|sp|spd)/.test(ov.id)) return;
    var on = ov.classList.contains('on');
    if (on && !openAt[ov.id]) {
      openAt[ov.id] = 1;
      setTimeout(function () {
        if (!ov.classList.contains('on')) return;
        var F = fields(ov), init = {}; F.forEach(function (f) { init[f.id] = val(f); }); ov.__twInit = init;
        var raw = ls(dkey(ov)); if (!raw) return; var d; try { d = JSON.parse(raw); } catch (e) { return; }
        if (!d || Date.now() - d.at > 3 * 864e5) { ls(dkey(ov), null); return; }
        var same = Object.keys(d.vals).every(function (k) { return !(k in init) || init[k] === (d.init[k] == null ? '' : d.init[k]); });
        if (!same || !Object.keys(d.vals).length) return;
        var m = ov.querySelector('.modal') || ov; if (m.querySelector('.tw-draft')) return;
        var bar = document.createElement('div'); bar.className = 'tw-draft';
        bar.innerHTML = '📝 You were typing here at ' + new Date(d.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + (new Date(d.at).toDateString() !== new Date().toDateString() ? ' on ' + new Date(d.at).toLocaleDateString('en-GB') : '') + ' and it was not saved. <button type="button" class="btn btn-primary btn-sm">Put it back</button> <button type="button" class="btn btn-ghost btn-sm">No</button>';
        var t = m.querySelector('.modal-title'); (t ? t.parentNode.insertBefore(bar, t.nextSibling) : m.insertBefore(bar, m.firstChild));
        var b = bar.querySelectorAll('button');
        b[0].onclick = function () { Object.keys(d.vals).forEach(function (k) { var f = $i(k); if (f && ov.contains(f)) setv(f, d.vals[k]); }); bar.remove(); toast('📝 Put back ✓', 'var(--ok)'); };
        b[1].onclick = function () { ls(dkey(ov), null); bar.remove(); };
      }, 450);
    } else if (!on && openAt[ov.id]) {
      delete openAt[ov.id];
      if (clicked[ov.id] && Date.now() - clicked[ov.id] < 4000) ls(dkey(ov), null);   /* saved, cancelled or closed on purpose */
      delete clicked[ov.id];
    }
  }
  try { TWUI.ensure('tw-drafts', function () { document.querySelectorAll('.overlay[id]').forEach(watchOverlay); }); } catch (e) {}
  var dt = 0;
  document.addEventListener('input', function (e) {
    var f = e.target, ov = f && f.closest && f.closest('.overlay.on[id]'); if (!ov || !ov.__twInit || f.type === 'password' || f.type === 'file') return;
    clearTimeout(dt); dt = setTimeout(function () {
      var vals = {}, n = 0; fields(ov).forEach(function (x) { var v = val(x); if (v !== (ov.__twInit[x.id] == null ? '' : ov.__twInit[x.id])) { vals[x.id] = v; n++; } });
      if (n) ls(dkey(ov), JSON.stringify({ at: Date.now(), init: ov.__twInit, vals: vals })); else ls(dkey(ov), null);
    }, 700);
  }, true);
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.overlay.on[id] button, .overlay.on[id] .btn, .overlay.on[id] .modal-close'); if (b) clicked[b.closest('.overlay').id] = Date.now(); else if (e.target.classList && e.target.classList.contains('overlay')) clicked[e.target.id] = Date.now(); }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var o = document.querySelector('.overlay.on[id]'); if (o) clicked[o.id] = Date.now(); } }, true);

  /* ═════════ ☀️ My day ═════════ */
  function myDay() {
    var me = window.CU || {}, T = td(), A = isA(), out = { tasks: [], late: 0, wait: [], fuel: 0, certs: [] };
    L('taskList').forEach(function (t) { if (/^(done|completed|closed|cancelled)$/i.test(t.status || '')) return; if (t.assignedId === me.id || t.assignedId === me.username || (t.assignedTo && U(t.assignedTo) === U(me.name))) { out.tasks.push(t); if (t.due && t.due < T) out.late++; } });
    out.tasks.sort(function (a, b) { return String(a.due || '9').localeCompare(String(b.due || '9')); });
    if (A) {
      var rq = L('requests').filter(function (r) { return /^pending$/i.test(r.status || ''); }).length; if (rq) out.wait.push(['📦', rq + ' material request(s) to approve', 'mat-request']);
      var lv = L('leaveRecords').filter(function (r) { return /^pending$/i.test(r.status || ''); }).length; if (lv) out.wait.push(['🏖', lv + ' leave request(s)', 'leave']);
      var pa = L('paymentAdvices').filter(function (r) { return /draft|pending/i.test(r.status || ''); }).length; if (pa) out.wait.push(['💸', pa + ' payment advice(s) not final', 'payment-advices']);
      var pr = L('problemReports').filter(function (r) { return !/fixed|closed|done/i.test(r.status || ''); }).length; if (pr && me.role === 'master') out.wait.push(['🐞', pr + ' problem report(s)', 'master-controls']);
    }
    try { var H = window.twDataHealthItems ? twDataHealthItems() : null; if (H) { out.fuel = H.fuel.length; out.certs = H.certs.filter(function (c) { return c.days <= 15; }); } } catch (e) {}
    return out;
  }
  function drawMyDay() {
    var p = $i('p-dashboard'); if (!p || !p.classList.contains('on') || !window.CU || opt().myDay === false) { var x = $i('tw-myday'); if (x && (!p || opt().myDay === false)) x.remove(); return; }
    var hid = ls('tw_myday_min_' + who()) === '1';
    var hm = $i('tw-home'), sig = (window.__twDataRev || 0) + '|' + hid + '|' + td() + '|' + !!(hm && p.contains(hm) && hm.offsetParent !== null);
    var el = $i('tw-myday'); if (el && el.__sig === sig && p.contains(el)) return;
    if (!drawMyDay.ready) {   /* 9.99.27: work it out when the computer is idle, not in the middle of a click */
      if (!drawMyDay.q) { drawMyDay.q = 1; (window.requestIdleCallback || function (f) { return setTimeout(f, 200); })(function () { drawMyDay.q = 0; drawMyDay.ready = 1; try { drawMyDay(); } finally { drawMyDay.ready = 0; } }, { timeout: 1500 }); }
      return;
    }
    var D = myDay();
    var h = new Date().getHours(), hi = h < 12 ? '☀️ Good morning' : h < 17 ? '🌤 Good afternoon' : '🌙 Good evening';
    var chips = [], T = function (tone, ic, n, lab, page) { return '<button class="tw-md-tile ' + tone + '" onclick="go(\'' + page + '\')"><span class="tw-md-ic">' + ic + '</span><span class="tw-md-n">' + n + '</span><span class="tw-md-l">' + E(lab) + '</span></button>'; };
    chips.push(T(D.late ? 'red' : D.tasks.length ? 'blue' : 'ok', '📌', D.tasks.length, D.tasks.length ? 'task' + (D.tasks.length > 1 ? 's' : '') + ' for you' + (D.late ? ' · ' + D.late + ' late' : '') : 'no tasks for you', 'tasklist'));
    D.wait.forEach(function (w) { var m = String(w[1]).match(/^(\d+)\s+(.*)$/) || [0, '', w[1]]; chips.push(T('amber', w[0], m[1], m[2].replace(/\(s\)/, 's'), w[2])); });
    chips.push(T(D.fuel ? 'amber' : 'ok', '⛽', D.fuel || '✓', D.fuel ? 'fuel logs missing' : 'fuel logs all in', 'fuel'));
    chips.push(T(D.certs.length ? 'red' : 'ok', '📜', D.certs.length || '✓', D.certs.length ? 'certificates due in 15 days' : 'no certificates due soon', 'certificates'));
    var list = hid ? '' : D.tasks.slice(0, 5).map(function (t) { var late = t.due && t.due < td(); return '<div class="tw-md-t' + (late ? ' late' : '') + '" onclick="go(\'tasklist\')"><b>' + E(t.title) + '</b><span>' + (vn(t.vessel) ? E(vn(t.vessel)) + ' · ' : '') + (t.due ? (late ? 'was due ' : 'by ') + fd(t.due) : 'no date') + '</span></div>'; }).join('');
    var home = $i('tw-home'), inHome = home && p.contains(home) && home.offsetParent !== null;
    var html = '<div class="tw-md-h"><b>' + (inHome ? '☀️ My day' : hi + ', ' + E(String(CU.name || CU.username || '').split(' ')[0])) + '</b><span>' + (inHome ? 'what needs you today' : new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })) + '</span><button class="tw-md-x" title="Smaller / bigger" onclick="twMyDayMin()">' + (hid ? '▾' : '▴') + '</button></div><div class="tw-md-cs">' + chips.join('') + '</div>' + list;
    if (!el) { el = document.createElement('div'); el.id = 'tw-myday'; el.className = 'tw-myday'; }
    if (inHome) { if (el.parentNode !== home) home.appendChild(el); }
    else if (el.parentNode !== p) { var hd = p.querySelector('.page-hdr'); if (hd && hd.parentNode === p) hd.insertAdjacentElement('afterend', el); else p.insertBefore(el, p.firstChild); }
    el.__sig = sig; el.innerHTML = html;
  }
  window.twMyDayMin = function () { ls('tw_myday_min_' + who(), ls('tw_myday_min_' + who()) === '1' ? '0' : '1'); var e = $i('tw-myday'); if (e) e.__sig = ''; drawMyDay(); };
  try { TWUI.ensure('tw-myday', drawMyDay); } catch (e) {}

  /* ═════════ 🗜 shrink photos before upload ═════════ */
  var DOCS = /cert|doc|vault|file|letter|survey|insur|licen|regist|contract|invoice|bill|receipt|passport|cdc|stcw|medical|endorse|agreement|policy|class|statutory|pdf|scan/i;
  function keepOriginal(inp) {
    var own = inp.id + ' ' + (inp.name || '');
    if (inp.closest('#companies-grid, [id*="logo"], [id*="brand"]')) return true;
    if (/photo|pic|image|img|progress|repair|defect|damage/i.test(own)) return false;   /* everyday photos (a PDF in them is never touched) */
    if (/pdf|application\//i.test(inp.getAttribute('accept') || '')) return true;          /* a box that also takes PDFs is a document box */
    var ctx = inp.id + ' ' + (inp.name || '') + ' ' + (inp.className || '');
    var box = inp.closest('.overlay, .modal, .page, [id]');
    for (var el = inp, n = 0; el && n < 8; el = el.parentElement, n++) ctx += ' ' + (el.id || '') + ' ' + (typeof el.className === 'string' ? el.className : '');
    var title = box ? ((box.querySelector('.modal-title, .page-hdr-title, h2, h3') || {}).textContent || '') : '';
    return DOCS.test(ctx + ' ' + title);
  }
  window.twKeepsOriginal = keepOriginal;
  function shrink(file) {
    return new Promise(function (res) {
      if (!file || !/^image\/(jpe?g|heic|heif|webp)$/i.test(file.type) || file.size < 350 * 1024) return res(file);
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        try {
          var max = 1800, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, max / Math.max(w, h));
          var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
          c.toBlob(function (b) { if (!b || b.size >= file.size) return res(file); res(new File([b], file.name.replace(/\.(heic|heif|webp|jpeg|jpg)$/i, '') + '.jpg', { type: 'image/jpeg', lastModified: file.lastModified })); }, 'image/jpeg', 0.82);
        } catch (e) { res(file); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); res(file); };
      img.src = url;
    });
  }
  document.addEventListener('change', function (e) {
    var inp = e.target; if (!inp || inp.type !== 'file' || inp.__twShrunk || opt().shrink === false || !inp.files || !inp.files.length) { if (inp) inp.__twShrunk = false; return; }
    if (/sign|stamp|logo|seal/i.test(inp.id + ' ' + (inp.name || '') + ' ' + (inp.className || ''))) return;
    if (keepOriginal(inp)) return;   /* 9.99.46: certificates and documents keep the original — only everyday photos are made smaller */
    var big = [].some.call(inp.files, function (f) { return /^image\/(jpe?g|heic|heif|webp)$/i.test(f.type) && f.size >= 350 * 1024; });
    if (!big || typeof DataTransfer === 'undefined') return;
    e.stopImmediatePropagation(); e.preventDefault();
    var before = [].reduce.call(inp.files, function (s, f) { return s + f.size; }, 0);
    Promise.all([].map.call(inp.files, shrink)).then(function (F) {
      try { var dtf = new DataTransfer(); F.forEach(function (f) { dtf.items.add(f); }); inp.files = dtf.files; } catch (er) {}
      var after = [].reduce.call(inp.files, function (s, f) { return s + f.size; }, 0);
      if (after < before) toast('🗜 Photo made smaller: ' + (before / 1048576).toFixed(1) + ' MB → ' + (after / 1048576).toFixed(1) + ' MB', 'var(--ok)');
      inp.__twShrunk = true; inp.dispatchEvent(new Event('change', { bubbles: true })); inp.__twShrunk = false;
    });
  }, true);

  /* ═════════ 🎤 speak instead of typing ═════════ */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function addMics() {
    if (!SR || opt().voice === false) return;
    document.querySelectorAll('.overlay.on textarea:not([data-tw-mic]), .page.on textarea:not([data-tw-mic])').forEach(function (ta) {
      ta.setAttribute('data-tw-mic', '1'); if (ta.readOnly || ta.disabled || ta.offsetParent === null) return;
      var b = document.createElement('button'); b.type = 'button'; b.className = 'tw-mic'; b.title = 'Speak instead of typing'; b.textContent = '🎤';
      ta.insertAdjacentElement('afterend', b);
      b.onclick = function () {
        if (b.__r) { b.__r.stop(); return; }
        var r = new SR(); r.lang = opt().voiceLang || 'en-IN'; r.interimResults = false; r.continuous = true; b.__r = r; b.classList.add('on'); b.textContent = '⏺';
        r.onresult = function (ev) { var t = ''; for (var i = ev.resultIndex; i < ev.results.length; i++) if (ev.results[i].isFinal) t += ev.results[i][0].transcript; if (t) { ta.value = (ta.value ? ta.value.replace(/\s*$/, ' ') : '') + t.trim(); ta.dispatchEvent(new Event('input', { bubbles: true })); } };
        r.onerror = function (ev) { if (ev.error === 'not-allowed') toast('🎤 Allow the microphone for this site to use speaking', 'var(--warn)'); };
        r.onend = function () { b.__r = null; b.classList.remove('on'); b.textContent = '🎤'; };
        try { r.start(); toast('🎤 Speak now — tap ⏺ to stop', 'var(--accent)'); } catch (e) { r.onend(); }
      };
    });
  }
  try { TWUI.ensure('tw-mic', addMics); } catch (e) {}

  var st = document.createElement('style');
  st.textContent =
    '#global-search-wrap{display:none!important}'
    + '#tw-jump-btn{display:inline-flex!important;align-items:center;gap:8px;height:34px;min-width:230px;max-width:300px;flex:1 1 230px;padding:0 10px!important;border:1px solid var(--b2)!important;border-radius:10px!important;background:var(--bg1,#fff)!important;color:var(--t3)!important;font-size:13px;cursor:pointer;justify-content:flex-start}'
    + '#tw-jump-btn:hover{border-color:var(--accent)!important}#tw-jump-btn .tw-sb-t{flex:1;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#tw-jump-btn .tw-sb-i{font-size:14px}'
    + '@media (max-width:1100px){#tw-jump-btn{min-width:150px}}@media (max-width:768px){#tw-jump-btn{min-width:0;flex:0 0 auto;width:36px;padding:0!important;justify-content:center}#tw-jump-btn .tw-sb-t,#tw-jump-btn .tw-tb-k{display:none}}'
    + '#topbar-center{justify-content:flex-start!important}'
    + '#topbar.tw-tbc1 .tw-tbl,#topbar.tw-tbc1 .tw-crx-txt{display:none}#topbar.tw-tbc1 #breadcrumb,#topbar.tw-tbc1 .topbar-sep,#topbar.tw-tbc1 #tw-sync-chip{display:none!important}'
    + '#topbar.tw-tbc2 [class*="tide-mini"],#topbar.tw-tbc2 #tw-tide-mini{display:none!important}'
    + '#topbar.tw-tbc3 #tw-jump-btn{min-width:0!important;flex:0 0 auto!important;width:36px;padding:0!important;justify-content:center}#topbar.tw-tbc3 #tw-jump-btn .tw-sb-t,#topbar.tw-tbc3 #tw-jump-btn .tw-tb-k{display:none}'
    + '#topbar{align-items:center}#topbar-center,#topbar .topbar-actions,#topbar .topbar-right,#topbar .topbar-left{align-items:center!important}'
    + '#topbar .topbar-actions>*,#topbar-center>*{align-self:center}'
    + '.tw-gs-btn{display:inline-flex;align-items:center;gap:4px;border:1px solid var(--b2);background:var(--bg1,#fff);color:var(--t2,#475569);border-radius:10px;padding:6px 10px;font-size:13px;cursor:pointer;margin-right:6px}.tw-gs-btn:hover{border-color:var(--accent)}'
    + '@media (max-width:768px){.tw-gs-btn span{display:none}.tw-gs-btn{padding:6px 8px}}'
    + '.tw-gs-box{max-width:640px;width:94vw;margin-top:9vh;padding:12px}#tw-gs-q{font-size:17px;min-height:46px}#tw-gs-r{max-height:58vh;overflow:auto;margin-top:6px}'
    + '.tw-gs-row{display:flex;gap:10px;align-items:center;padding:8px 10px;border-radius:10px;cursor:pointer}.tw-gs-row.on,.tw-gs-row:hover{background:color-mix(in srgb,var(--accent) 12%,transparent)}.tw-gs-ic{font-size:20px;width:26px;text-align:center}.tw-gs-sub{font-size:12px;color:var(--t3)}.tw-gs-hint{font-size:11px;color:var(--t3);margin-top:6px;text-align:right}'
    + '.tw-undo{position:fixed;left:50%;bottom:calc(84px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:10090;background:#0f172a;color:#fff;border-radius:12px;padding:10px 12px 10px 16px;display:flex;gap:12px;align-items:center;font-size:14px;box-shadow:0 8px 24px rgba(0,0,0,.3);overflow:hidden;animation:twUp .2s ease-out;max-width:92vw}'
    + '.tw-undo button{background:#facc15;color:#111;border:0;border-radius:8px;padding:7px 12px;font-weight:800;cursor:pointer;font-size:14px}.tw-undo i{position:absolute;left:0;bottom:0;height:3px;background:#facc15;animation:twBar 10s linear forwards}.tw-undo.out{opacity:0;transition:opacity .3s}'
    + '@keyframes twBar{from{width:100%}to{width:0}}@keyframes twUp{from{opacity:0;transform:translate(-50%,12px)}to{opacity:1;transform:translate(-50%,0)}}'
    + '.tw-draft{background:#fef9c3;color:#713f12;border-radius:10px;padding:8px 10px;font-size:13px;margin:6px 0 10px}'
    + '.tw-myday{background:linear-gradient(135deg,color-mix(in srgb,var(--accent) 10%,var(--bg1,#fff)),var(--bg1,#fff));border:1px solid var(--b1);border-radius:16px;padding:12px 14px;margin:0 0 14px}'
    + '.tw-md-h{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.tw-md-h b{font-size:17px}.tw-md-h span{font-size:12.5px;color:var(--t3)}.tw-md-x{margin-left:auto;border:0;background:none;font-size:16px;cursor:pointer;color:var(--t3)}'
    + '.tw-md-cs{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.tw-md-c{border:1px solid var(--b2);background:var(--bg1,#fff);border-radius:999px;padding:6px 11px;font-size:13px;font-weight:600;cursor:pointer;color:var(--t1)}'
    + '.tw-md-c.red{background:#fee2e2;border-color:#fecaca;color:#991b1b}.tw-md-c.amber{background:#fef3c7;border-color:#fde68a;color:#92400e}.tw-md-c.blue{background:#dbeafe;border-color:#bfdbfe;color:#1e40af}.tw-md-c.ok{background:#dcfce7;border-color:#bbf7d0;color:#166534}'
    + '.tw-md-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-top:10px}'
    + '.tw-md-tile{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto auto;column-gap:10px;align-items:center;padding:12px 14px;border-radius:14px;background:var(--bg1,#fff);border:1px solid var(--b1);border-left:5px solid var(--tc);box-shadow:0 1px 2px rgba(15,23,42,.06);transition:transform .12s,box-shadow .12s}'
    + '.tw-md-tile:hover{transform:translateY(-1px);box-shadow:0 6px 16px rgba(15,23,42,.10)}.tw-md-tile:focus-visible{outline:2px solid var(--tc);outline-offset:2px}'
    + '.tw-md-ic{grid-row:1/3;width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:20px;background:color-mix(in srgb,var(--tc) 14%,transparent)}'
    + '.tw-md-n{font-size:22px;font-weight:800;line-height:1.1;color:var(--tc)}.tw-md-l{font-size:12.5px;color:var(--t2,#475569);line-height:1.25}'
    + '.tw-md-tile.red{--tc:#dc2626}.tw-md-tile.amber{--tc:#d97706}.tw-md-tile.blue{--tc:#2563eb}.tw-md-tile.ok{--tc:#16a34a}'
    + '.tw-md-t{display:flex;justify-content:space-between;gap:8px;padding:7px 2px;border-top:1px solid var(--b1);font-size:13.5px;cursor:pointer;margin-top:6px}.tw-md-t span{color:var(--t3);font-size:12.5px;white-space:nowrap}.tw-md-t.late span{color:#dc2626;font-weight:700}'
    + '.tw-mic{border:1px solid var(--b2);background:var(--bg1,#fff);border-radius:8px;padding:3px 8px;margin:4px 0 0;cursor:pointer;font-size:15px}.tw-mic.on{background:#fee2e2;border-color:#f87171;animation:twPulse 1s infinite}@keyframes twPulse{50%{opacity:.55}}';
  document.head.appendChild(st);
})();
