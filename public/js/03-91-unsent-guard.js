/* ═══════════════════════════════════════════════════════════════════════
   9.72.1 — never lose entries silently
   When a list on this device can't reach the cloud (e.g. photos stored
   inside it made it too big), show a red bar to whoever is using the
   device — staff included — with what is stuck, and a button to send it
   now (moves the pictures to Storage, then saves). Before this, only the
   Master / Admin's device did the moving, so staff entries stayed only on
   their phone.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  var NAMES = { vehicles: 'Company Vehicles' };
  function nice(col) { if (NAMES[col]) return NAMES[col]; try { var pg = Object.keys(PAGE_HOOKS || {}).filter(function (p) { return String(p).toLowerCase() === String(col).toLowerCase(); })[0]; if (pg && PAGE_TITLES[pg]) return PAGE_TITLES[pg]; } catch (e) {} return col.replace(/([A-Z])/g, ' $1').replace(/^./, function (c) { return c.toUpperCase(); }); }
  function stuck() { try { return window.TWSync && TWSync.tooLarge ? Object.keys(TWSync.tooLarge() || {}) : []; } catch (e) { return []; } }
  window.twSendStuck = function () {
    var big = stuck(); if (!big.length) { toast('Everything is saved to the cloud ✓', 'var(--ok)'); return; }
    if (!navigator.onLine) { uiAlert('No internet here right now. Keep TugWatch open — it will send as soon as you are online.'); return; }
    if (typeof twMoveScan !== 'function' || typeof twMoveRun !== 'function') return;
    var keep = TW_MOVE_SKIP_KEYS; TW_MOVE_SKIP_KEYS = []; var items;
    try { items = twMoveScan().filter(function (x) { return big.indexOf(x.col) >= 0; }); } finally { TW_MOVE_SKIP_KEYS = keep; }
    if (!items.length) { try { TWSync.syncNow(); } catch (e) {} return; }
    twStorageCheck(true).then(function (ok) {
      if (!ok) { uiAlert('The file storage could not be reached. Keep TugWatch open and try again in a minute.'); return; }
      window.__twMoving = true; var b = $i('tw-unsent'); if (b) b.querySelector('span').textContent = '⏳ Sending — moving ' + items.length + ' picture(s) first… keep this open';
      twMoveRun(items).then(function (r) {
        window.__twMoving = false; try { TWSync.syncNow(); } catch (e) {}
        toast(r && r.moved ? '✅ Pictures moved — saving your entries to the cloud' : 'Saving…', 'var(--ok)');
        try { audit('Unsent entries rescued from this device: ' + big.map(nice).join(', '), 'var(--ok)'); } catch (e) {}
      }, function () { window.__twMoving = false; });
    });
  };
  /* Every list: entries the Activity Log says were added, which are not in the list (added on a device that never sent them) */
  var RULES = [
    { re: /^Vehicle (?:added|updated)\s*:\s*(.+)$/i, cols: ['vehicles'], page: 'vehicles', what: 'vehicle', ic: '🚗' },
    { re: /^Crew added:\s*(.+?)\s*\(/i, cols: ['crew', 'exCrew'], page: 'crew', what: 'crew member', ic: '👤' },
    { re: /^Ex-crew record added:\s*(.+)$/i, cols: ['exCrew', 'crew'], page: 'ex-crew', what: 'ex-crew record', ic: '👤' },
    { re: /^Vendor saved:\s*(.+)$/i, cols: ['vendors'], page: 'vendors', what: 'vendor', ic: '🏪' },
    { re: /^Staff saved:\s*(.+)$/i, cols: ['officeStaff', 'prevOfficeStaff'], page: 'office-staff', what: 'office staff', ic: '🧑‍💼' },
    { re: /^Contact saved:\s*(.+?)\s*\(/i, cols: ['contactsDir'], page: 'contacts-dir', what: 'contact', ic: '📇' },
    { re: /^NOK added:\s*(.+?)\s*\(/i, cols: ['crewNOK'], page: 'nok', what: 'next-of-kin', ic: '👪' },
    { re: /^Work Order created:\s*"(.+?)"/i, cols: ['workOrders'], page: 'workorders', what: 'work order', ic: '🛠' },
    { re: /^Invoice saved:\s*(\S+)/i, cols: ['invoices'], page: 'invoices', what: 'invoice', ic: '🧾' },
    { re: /^Quotation saved:\s*(\S+)/i, cols: ['quotations'], page: 'quotations', what: 'quotation', ic: '📑' },
    { re: /^PO created:\s*(\S+)/i, cols: ['purchaseOrders', 'vesselPOs'], page: 'po-module', what: 'purchase order', ic: '🛒' }
  ];
  function norm(x) { return String(x || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  var cache = { at: 0, v: [] };
  function missingAll() {
    if (Date.now() - cache.at < 4000) return cache.v;
    var logs = [].concat(DB.activityLog || [], DB.log || []).filter(Boolean), seen = {}, gone = {}, out = [];
    logs.forEach(function (e) { var m = String(e.msg || ''); if (/deleted|removed|archived|signed off|moved to/i.test(m)) gone[norm(m)] = 1; });
    var goneTxt = Object.keys(gone).join('|');
    var dis = {}; (DB.alertAcks || []).forEach(function (a) { if (a && String(a.id).indexOf('mentry|') === 0) dis[a.id] = 1; });   /* 9.84: removed by someone allowed to */
    RULES.forEach(function (R) {
      var hay = null;
      logs.forEach(function (e) {
        var m = R.re.exec(String(e.msg || '')); if (!m) return; var key = norm(m[1]); if (key.length < 3 || seen[R.page + key]) return; seen[R.page + key] = 1;
        if (goneTxt.indexOf(key) >= 0) return;
        if (hay === null) hay = norm(R.cols.map(function (c) { try { return JSON.stringify(DB[c] || []); } catch (x) { return ''; } }).join('|'));
        if (hay.indexOf(key) >= 0) return;
        var mk = 'mentry|' + R.page + '|' + key; if (dis[mk]) return;
        out.push({ page: R.page, what: R.what, ic: R.ic, t: m[1].trim(), by: e.by || '', at: e.ts || e.time || e.at || '', key: mk });
      });
    });
    cache = { at: Date.now(), v: out }; return out;
  }
  window.twMissingAll = missingAll;
  window.twMissDismiss = function (keys) {
    if (!(typeof twCanDismissAlerts === 'function' && twCanDismissAlerts())) { uiAlert('Only people allowed by the Master can remove these warnings.'); return; }
    var all = missingAll(), list = DB.alertAcks = (DB.alertAcks || []).filter(Boolean), n = 0;
    keys.forEach(function (k) {
      var x = all.filter(function (y) { return y.key === k; })[0]; if (!x || list.some(function (a) { return a.id === k; })) return;
      list.push({ id: k, until: 'done', reason: 'removed missing-entry warning', by: CU ? CU.name : '', at: new Date().toISOString(), what: x.what + ': ' + x.t, who: x.by || '' });
      try { audit('Removed warning: ' + x.what + ' “' + x.t + '” (added by ' + (x.by || '?') + ') was not in the list', 'var(--t3)'); } catch (e) {}
      n++;
    });
    cache.at = 0; try { saveDB(); } catch (e) {} try { TWSync.syncNow(['alertAcks']); } catch (e) {}
    ['tw-miss', 'tw-miss-dash'].forEach(function (id) { var b = $i(id); if (b) b.dataset.sig = ''; });
    document.querySelectorAll('.tw-miss-x').forEach(function (b) { var oc = b.getAttribute('onclick') || ''; if (keys.some(function (k) { return oc.indexOf(k) >= 0; })) { var c = b.closest('.chip'); if (c) c.remove(); } });
    if (n && missingAll().filter(function (x) { return keys.indexOf(x.key) < 0; }).length === 0) { var bb = $i('tw-miss'); if (bb) bb.remove(); }
    try { toast(n + ' warning' + (n === 1 ? '' : 's') + ' removed', 'var(--ok)'); } catch (e) {}
  };
  window.twMissingVehicles = function () { return missingAll().filter(function (x) { return x.page === 'vehicles'; }).map(function (x) { return { reg: x.t, by: x.by, at: x.at }; }); };
  function box(host, L, id, before) {
    var b = $i(id);
    if (!L.length) { if (b) b.remove(); return; }
    var who = {}; L.forEach(function (x) { if (x.by) who[x.by] = 1; });
    var canX = typeof twCanDismissAlerts === 'function' && twCanDismissAlerts();
    var html = '<div style="font-weight:800;font-size:14px;margin-bottom:4px">⚠️ ' + L.length + ' ' + (L.length > 1 ? 'entries were' : 'entry was') + ' added on another device but ' + (L.length > 1 ? 'are' : 'is') + ' not in this list</div>'
      + '<div style="font-size:12.5px;margin-bottom:8px">According to the Activity Log. Most likely still saved only on the device of <b>' + E(Object.keys(who).join(', ') || 'the person who added them') + '</b>. Ask them to open TugWatch on that same phone / computer and browser, online, and press <b>Send now</b> on the red bar. Do not clear that browser or log out there.</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap">' + L.slice(0, 40).map(function (x) { return '<span class="chip chip-warn" title="' + E((x.by ? 'by ' + x.by : '') + (x.at ? ' · ' + x.at : '')) + '">' + x.ic + ' ' + E(x.t) + (x.by ? ' · ' + E(x.by) : '') + (canX ? '<button class="tw-miss-x" title="Remove this warning" onclick="twMissDismiss([\'' + x.key + '\'])">✕</button>' : '') + '</span>'; }).join('') + (L.length > 40 ? ' …' : '') + '</div>'
      + (canX ? '<div style="margin-top:10px"><button class="btn btn-outline btn-sm" onclick="twMissDismiss(\'' + L.map(function (x) { return x.key; }).join('~') + '\'.split(\'~\'))">✕ Remove ' + (L.length > 1 ? 'all ' + L.length + ' warnings' : 'this warning') + '</button> <span style="font-size:11.5px;opacity:.8">Only if you are sure the entry is not needed — it is noted in the Activity Log.</span></div>' : '');
    if (!b) { b = document.createElement('div'); b.id = id; b.className = 'data-card'; b.style.cssText = 'padding:14px 16px;border-left:4px solid #d97706;background:#fffbeb;color:#78350f;margin-bottom:12px'; host.insertBefore(b, before); }
    if (b.dataset.sig !== html) { b.dataset.sig = html; b.innerHTML = html; }
  }
  setInterval(function () {
    var p = document.querySelector('.page.on'); if (!p || !window.CU) return;
    var pg = p.id.replace(/^p-/, ''), all = missingAll();
    if (pg === 'dashboard') {
      var by = {}; all.forEach(function (x) { by[x.page] = by[x.page] || { n: 0, what: x.what, ic: x.ic }; by[x.page].n++; });
      var d = $i('tw-miss-dash'), keys = Object.keys(by);
      if (!keys.length) { if (d) d.remove(); return; }
      var html = '<div style="font-weight:800;margin-bottom:6px">⚠️ Entries in the Activity Log that are missing from their lists</div><div style="display:flex;gap:6px;flex-wrap:wrap">' + keys.map(function (k) { var t = ''; try { t = PAGE_TITLES[k] || k; } catch (x) { t = k; } return '<button class="btn btn-outline btn-sm tw-ro-ok" onclick="showPage(\'' + k + '\')">' + by[k].ic + ' ' + by[k].n + ' in ' + E(t) + ' →</button>'; }).join('') + '</div>';
      if (!d) { d = document.createElement('div'); d.id = 'tw-miss-dash'; d.className = 'data-card'; d.style.cssText = 'padding:14px 16px;border-left:4px solid #d97706;margin-bottom:14px'; var h = $i('x27-hero'); p.insertBefore(d, h ? h.nextSibling : p.firstChild); }
      if (d.dataset.sig !== html) { d.dataset.sig = html; d.innerHTML = html; }
      return;
    }
    var L = all.filter(function (x) { return x.page === pg; }), hd = p.querySelector('.page-hdr') || p.firstElementChild;
    var old = $i('tw-vmiss'); if (old) old.remove();
    box(p, L, 'tw-miss', hd && hd.parentNode === p ? hd.nextSibling : p.firstChild);
  }, 2500);
  setInterval(function () {
    if (!window.CU) return;
    var big = stuck(), b = $i('tw-unsent');
    if (!big.length) { if (b) b.remove(); return; }
    var txt = '⚠️ ' + big.map(nice).join(', ') + ': entries on this device are NOT in the cloud yet (pictures make the list too big). Keep TugWatch open and online. Do not log out or clear the browser.';
    if (!b) {
      b = document.createElement('div'); b.id = 'tw-unsent';
      b.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:16px;z-index:150500;max-width:min(760px,94vw);background:#991b1b;color:#fff;padding:10px 14px;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.3);font-size:13px;display:flex;gap:10px;align-items:center';
      b.innerHTML = '<span style="flex:1"></span><button class="btn btn-sm tw-ro-ok" style="background:#fff;color:#991b1b;font-weight:800;white-space:nowrap" onclick="twSendStuck()">Send now</button>';
      document.body.appendChild(b);
    }
    if (!window.__twMoving) { var s = b.querySelector('span'); if (s.textContent !== txt) s.textContent = txt; }
  }, 5000);
})();
