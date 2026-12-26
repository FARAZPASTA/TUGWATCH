/* ═══════════════════════════════════════════════════════════════════════
   TugWatch 9.99.35 — records linked by ID, payments into Expenses,
   deficiency ⇄ repair job, one-step login delete
   🔗 ID LINKS — vendors, crew and vehicles were linked to other records only by
      their name, so a rename broke the history. Now every record that names one
      also keeps its ID (vendorId / crewId / vehicleId), filled in automatically when
      the name matches exactly one. Rename a vendor, a crew member or a vehicle and
      every linked record follows.
   💸 PAYMENT ADVICE → EXPENSES — each payment advice is added to Expenses once
      (linked, so never twice), unless an expense for the same vendor and amount
      within 7 days is already there. Only payments from the day it is switched on;
      older ones appear in 💰 Costs not in Expenses to check by hand. Master can switch
      it off in Expenses.
   🔧 DEFICIENCY ⇄ REPAIR JOB — "🔧 Job" on a deficiency makes a linked repair job;
      when the job is completed the deficiency is marked resolved (and says by which job).
   👤 DELETE A LOGIN — the older "delete user" screens removed the login from one
      list only, so it could come back (the SAFWAN case). Now every delete removes it
      from all three login lists and from the sign-in index.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__twLinks) return; window.__twLinks = 1;
  var $i = function (id) { return document.getElementById(id); };
  function L(k) { return (window.DB && Array.isArray(DB[k]) ? DB[k] : []).filter(Boolean); }
  function U(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim(); }
  function num(x) { var n = parseFloat(String(x == null ? '' : x).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? 0 : n; }
  function d10(x) { return String(x || '').slice(0, 10); }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function mc() { DB.masterConfig = DB.masterConfig || {}; return DB.masterConfig; }
  function isA() { return window.CU && (CU.role === 'master' || CU.role === 'admin'); }
  function nid() { try { return uid(); } catch (e) { return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); } }
  function sync(cols) { try { TWSync.syncNow(cols); } catch (e) {} }

  /* ═════════ 🔗 ID links ═════════ */
  var LINKS = [
    /* target list(s), id field, name fields that may hold its name */
    { t: ['vendors'], id: 'vendorId', f: ['vendorName', 'vendor', 'supplier', 'supplierName', 'byVendor'] },
    { t: ['crew', 'exCrew'], id: 'crewId', f: ['crewName'] },
    { t: ['vehicles'], id: 'vehicleId', f: ['vehicle', 'vehicleNo', 'vehicleName'] }
  ];
  var SKIPC = /^(vendors|crew|exCrew|vehicles|log|activityLog|changeLog|loginHistory|signOnLog|notifications|threads|accounts|users|dynamicAdmins|masterConfig|recHistory|stockMoves)$/;
  function nameOf(r) { return r.name || r.vendorName || r.vehicleNo || r.regNo || r.no || ''; }
  var NAMES = {};   /* list|id → last known name, to notice renames */
  function index(link) {
    var by = {}, dup = {};
    link.t.forEach(function (c) { L(c).forEach(function (r) { var n = U(nameOf(r)); if (!n || !r.id) return; if (by[n] && by[n].id !== r.id) dup[n] = 1; by[n] = r; }); });
    Object.keys(dup).forEach(function (n) { delete by[n]; });
    return by;
  }
  var lastSig = '';
  function link() {
    if (!window.DB || !window.CU || !isA()) return;
    var sig = LINKS.map(function (l) { return l.t.map(function (c) { return c + L(c).length; }).join(); }).join('|') + '|' + (window.__twDataRev || 0);
    if (sig === lastSig) return; lastSig = sig;
    var changed = {}, renamed = 0;
    LINKS.forEach(function (lk) {
      var by = index(lk), byId = {};
      lk.t.forEach(function (c) { L(c).forEach(function (r) { if (r.id) byId[r.id] = r; }); });
      /* renames: a target whose name changed since last time → update linked records */
      var ren = {};
      Object.keys(byId).forEach(function (id) { var k = lk.t[0] + '|' + id, now = nameOf(byId[id]); if (NAMES[k] && now && NAMES[k] !== now) ren[id] = [NAMES[k], now]; NAMES[k] = now; });
      Object.keys(DB).forEach(function (col) {
        if (SKIPC.test(col) || lk.t.indexOf(col) >= 0 || !Array.isArray(DB[col])) return;
        DB[col].forEach(function (r) {
          if (!r || typeof r !== 'object') return;
          for (var i = 0; i < lk.f.length; i++) {
            var fld = lk.f[i], v = r[fld]; if (typeof v !== 'string' || !v.trim()) continue;
            if (!r[lk.id]) { var m = by[U(v)]; if (m) { r[lk.id] = m.id; changed[col] = 1; } }
            else if (ren[r[lk.id]] && U(v) === U(ren[r[lk.id]][0])) { r[fld] = ren[r[lk.id]][1]; changed[col] = 1; renamed++; }
            break;
          }
        });
      });
    });
    var cols = Object.keys(changed);
    if (cols.length) { try { saveDB(); } catch (e) {} sync(cols); if (renamed) try { toast('🔗 Rename carried into ' + renamed + ' linked record(s)', 'var(--ok)'); } catch (e) {} }
  }
  window.twLinkNow = function () { lastSig = ''; link(); };

  /* ═════════ 💸 payment advice → expenses ═════════ */
  function paOn() { return mc().paToExpense !== false; }
  function paAmt(p) { return num(p.amount || p.total || p.netAmount); }
  function paToExp() {
    if (!window.DB || !window.CU || !isA() || !paOn()) return 0;
    /* only payments from the day this was switched on; older ones are offered in 💰 Costs not in Expenses to check by hand */
    var from = mc().paToExpenseFrom; if (!from) { from = mc().paToExpenseFrom = td(); try { saveDB(); } catch (e) {} sync(['masterConfig']); }
    var E = L('expenses'), linked = {}; E.forEach(function (e) { if (e.src && e.src.col) linked[e.src.col + '|' + e.src.id] = 1; });
    var n = 0;
    L('paymentAdvices').forEach(function (p) {
      var a = paAmt(p); if (!p.id || a <= 0 || linked['paymentAdvices|' + p.id] || p.noExpense) return;
      var d = d10(p.date) || td(); if (d < from && d10(p._at || p.createdAt || '') < from) return;
      var vn = U(p.vendorName || p.vendor || p.payee);
      /* already entered by hand? same vendor + amount within 7 days */
      var dup = E.some(function (e) { if (Math.abs(num(e.total || e.amount) - a) > 1) return false; var en = U(e.vendor || e.vendorName || e.paidTo || e.payee || e.desc); if (vn && en.indexOf(vn) < 0 && vn.indexOf(en) < 0) return false; var dd = Math.abs(new Date(d10(e.date) + 'T12:00:00') - new Date(d + 'T12:00:00')) / 864e5; return dd <= 7; });
      if (dup) { p.noExpense = 'dup'; return; }
      var desc = 'Payment ' + (p.adviceNo || '') + ' — ' + (p.vendorName || p.vendor || '') + (p.utrNo ? ' · UTR ' + p.utrNo : '');
      var rec = { id: nid(), date: d, vessel: p.vessel || p.vesselId || '', cat: p.category || p.cat || 'Vendor Payment', items: [{ desc: desc, qty: 1, rate: a, amount: a }], desc: desc, amount: a, gstRate: 0, gstAmt: 0, total: a, vendor: p.vendorName || p.vendor || '', vendorId: p.vendorId || '', mode: p.paymentMode || 'Bank Transfer', billno: p.adviceNo || '', src: { col: 'paymentAdvices', id: p.id }, _by: (window.CU && CU.name) || '', _at: new Date().toISOString() };
      try { if (typeof meta === 'function') rec = meta(rec); } catch (e) {}
      DB.expenses = DB.expenses || []; DB.expenses.push(rec); n++;
    });
    if (n) { try { saveDB(); } catch (e) {} sync(['expenses', 'paymentAdvices']); }
    return n;
  }
  window.twPaToExpenses = paToExp;

  /* ═════════ 🔧 deficiency ⇄ repair job ═════════ */
  window.twDefToJob = function (i) {
    var d = (DB.defs || [])[i]; if (!d) return;
    if (d.jobId && L('maint').some(function (m) { return m.id === d.jobId; })) { try { toast('🔧 This deficiency already has a repair job', 'var(--accent)'); go('maintenance'); } catch (e) {} return; }
    var m = { id: nid(), vessel: d.vessel, type: 'Repair', desc: 'Deficiency: ' + (d.desc || ''), done: '', next: '', hrs: 0, cost: 0, status: 'Pending', defId: d.id, due: d.date || td(), notes: 'From deficiency of ' + (d.date || '') + (d.sev ? ' · ' + d.sev : '') };
    try { if (typeof meta === 'function') m = meta(m); } catch (e) {}
    DB.maint = DB.maint || []; DB.maint.push(m); d.jobId = m.id; if (!/progress|resolved|closed/i.test(d.status || '')) d.status = 'In Progress';
    try { saveDB(); } catch (e) {} sync(['maint', 'defs']);
    try { toast('🔧 Repair job made and linked', 'var(--ok)'); audit('🔧 Repair job made from deficiency: ' + (d.desc || ''), 'var(--accent)'); } catch (e) {}
    try { if (typeof renderDefs === 'function') renderDefs(); } catch (e) {}
  };
  function closeDefs() {
    if (!window.DB) return; var ch = 0;
    L('maint').forEach(function (m) {
      if (!m.defId || !/complet|done|closed|finish/i.test(m.status || '') && !m.done) return;
      var d = L('defs').filter(function (x) { return x.id === m.defId; })[0];
      if (d && !/resolved|closed/i.test(d.status || '')) { d.status = 'Resolved'; d._resolved_by = 'Repair job ' + (m.done ? 'done ' + m.done : 'completed'); d.resolvedBy = m.id; ch++; }
    });
    if (ch) { try { saveDB(); } catch (e) {} sync(['defs']); }
  }
  function defButtons() {
    var tb = $i('def-tbody'); if (!tb || !tb.offsetParent) return;
    [].forEach.call(tb.querySelectorAll('button[onclick^="resolveDef("]'), function (b) {
      if (b.previousElementSibling && b.previousElementSibling.classList.contains('tw-dj')) return;
      var i = +(b.getAttribute('onclick').match(/\d+/) || [-1])[0], d = (DB.defs || [])[i]; if (!d) return;
      var has = d.jobId && L('maint').some(function (m) { return m.id === d.jobId; });
      b.insertAdjacentHTML('beforebegin', '<button class="btn btn-outline btn-sm tw-dj" title="' + (has ? 'Linked repair job' : 'Make a repair job for this') + '" onclick="twDefToJob(' + i + ')">' + (has ? '🔧 Job ✓' : '🔧 Job') + '</button>');
    });
  }
  function maintBadges() {
    var p = $i('p-maintenance'); if (!p || !p.classList.contains('on')) return;
    var byId = {}; L('maint').forEach(function (m) { if (m.defId) byId[m.id] = m; }); if (!Object.keys(byId).length) return;
    [].forEach.call(p.querySelectorAll('tbody tr'), function (tr) {
      if (tr.__twDj) return; var h = tr.innerHTML; var id = Object.keys(byId).filter(function (k) { return h.indexOf(k) >= 0; })[0]; if (!id) return; tr.__twDj = 1;
      var c = tr.cells[Math.min(2, tr.cells.length - 1)]; if (c) c.insertAdjacentHTML('beforeend', ' <span class="chip chip-muted" title="Made from a deficiency" style="font-size:10px">⚠️ from deficiency</span>');
    });
  }

  /* ═════════ 👤 deleting a login removes it everywhere ═════════ */
  function keyOf(u) { return String(u || '').trim().toUpperCase().replace(/^@/, '').replace(/[.#$\/\[\]\s]/g, '_') || '_'; }
  function purge(id, username) {
    var same = function (x) { return x && (String(x.id).trim() === String(id).trim() || (username && String(x.username || '').toUpperCase() === String(username).toUpperCase())); };
    ['accounts', 'users', 'dynamicAdmins'].forEach(function (c) { if (Array.isArray(DB[c])) DB[c] = DB[c].filter(function (x) { return !same(x); }); });
    if (username) try { if (typeof FB_DB !== 'undefined' && FB_DB) FB_DB.ref('tugwatch_logins/' + keyOf(username)).remove().catch(function () {}); } catch (e) {}
    try { saveDB(); } catch (e) {} sync(['accounts', 'users', 'dynamicAdmins']);
  }
  (function hook() {
    var f = window.deleteUserV8; if (typeof f !== 'function') return setTimeout(hook, 800); if (f.__twAll) return;
    var w = function (userId, type) {
      var list = (type === 'admin' ? DB.dynamicAdmins : DB.users) || [], t = list.filter(function (x) { return String(x.id).trim() === String(userId).trim(); })[0];
      var before = list.length, r = f.apply(this, arguments), after = ((type === 'admin' ? DB.dynamicAdmins : DB.users) || []).length;
      if (t && after < before) purge(t.id, t.username);
      return r;
    };
    w.__twAll = 1; window.deleteUserV8 = w; try { deleteUserV8 = w; } catch (e) {}
  })();
  (function hook2() {
    var f = window.deleteAccountClean; if (typeof f !== 'function') return setTimeout(hook2, 800); if (f.__twAll) return;
    var w = async function (accountId) {
      var a = (DB.accounts || []).filter(function (x) { return String(x.id).trim() === String(accountId).trim(); })[0];
      var r = await f.apply(this, arguments);
      if (a && !(DB.accounts || []).some(function (x) { return String(x.id).trim() === String(accountId).trim(); })) purge(a.id, a.username);
      return r;
    };
    w.__twAll = 1; window.deleteAccountClean = w; try { deleteAccountClean = w; } catch (e) {}
  })();

  /* ═════════ ⚙ switch in Expenses (Master) ═════════ */
  function expSwitch() {
    var p = $i('p-expenses'); if (!p || !p.classList.contains('on') || !window.CU || CU.role !== 'master' || p.querySelector('.tw-pa2e')) return;
    var h = p.querySelector('.page-hdr'); if (!h) return;
    var b = document.createElement('label'); b.className = 'btn btn-ghost btn-sm tw-pa2e'; b.style.cssText = 'display:inline-flex;gap:6px;align-items:center;cursor:pointer';
    b.innerHTML = '<input type="checkbox"' + (paOn() ? ' checked' : '') + '> 💸 Payment advices → Expenses';
    b.title = 'Each payment advice is added to Expenses once (skipped if the same vendor and amount is already there within 7 days)';
    b.firstChild.onchange = function () { mc().paToExpense = b.firstChild.checked; try { saveDB(); } catch (e) {} sync(['masterConfig']); if (b.firstChild.checked) { var n = paToExp(); try { toast(n ? '💸 ' + n + ' payment(s) added to Expenses' : '💸 On — new payment advices will be added', 'var(--ok)'); } catch (e) {} } };
    h.appendChild(b);
  }

  /* ═════════ run ═════════ */
  var busy = false;
  function tick() { if (busy || !window.CU || !window.DB || window.__twLocalReady === false) return; busy = true; try { link(); paToExp(); closeDefs(); } catch (e) { console.warn('links', e); } busy = false; }
  setTimeout(tick, 9000); setInterval(function () { if (!document.hidden) tick(); }, 60000);
  try { TWBus.on('data', function () { clearTimeout(tick.t); tick.t = setTimeout(tick, 3000); }); } catch (e) {}
  try { TWUI.ensure('tw-links-ui', function () { defButtons(); maintBadges(); expSwitch(); }); } catch (e) {}
})();
