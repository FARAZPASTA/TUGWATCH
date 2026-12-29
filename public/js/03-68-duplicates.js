/* ═══════════════════════════════════════════════════════════════════════
   9.61 — Duplicate detection (files and records, everywhere)
   1. Files: every upload is fingerprinted (SHA-256 of the file itself, not
      its name). Uploading the same file again — under any name, on any page —
      asks: use the copy already saved, upload again anyway, or cancel.
      Chat pictures silently reuse the saved copy.
   2. Records: when something new is saved on any page, it is compared with
      what already exists — certificates (vessel + name + number), crew (CDC,
      passport, Aadhaar, mobile, name + date of birth), vendors and companies
      (name, GST), vessels (name, IMO, official no.), bunker receipts, invoices,
      POs, trips, materials, requests, vehicles, staff, contacts … and any other
      list for exact copies (double clicks). A note pops up: Keep both /
      Remove the new one / Compare.
   3. 🔍 Duplicate finder (Tools menu, Master / Admin): scans everything,
      groups look-alikes, compare side by side, delete the extra (to the Recycle
      Bin) or mark "not a duplicate".
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function boss() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin')); }
  function fd(d) { try { return d ? fmtDate(d) : ''; } catch (e) { return d || ''; } }
  function vn(id) { try { return vname(id); } catch (e) { return id || ''; } }
  function N(v) { return String(v == null ? '' : v).toUpperCase().replace(/[^A-Z0-9]+/g, ''); }

  /* ───────────── rules: which fields make two records "the same" ───────────── */
  var R = {
    certs: [['vessel', 'name|type|cert|certName|title', 'number|certNo|no'], ['vessel', 'name|type|cert|certName|title', 'expiry|exp|validTill']],
    crew: [['cdc|cdcNo|cdcNumber'], ['passport|passportNo'], ['aadhaar|aadhar|aadhaarNo'], ['mobile|phone|mob'], ['name', 'dob']],
    officeStaff: [['mob|mobile|phone'], ['email'], ['name', 'dob|doj']],
    vendors: [['gst|gstin|gstNo'], ['name']], companies: [['gst|gstin|gstNo'], ['name']],
    vessels: [['imo|imoNo'], ['officialNo|offNo'], ['name']],
    bunkerReceipts: [['invoice|invNo|billNo|bdn|bdnNo'], ['vessel', 'date', 'qty']],
    invoices: [['number|invNo|no|invoiceNo']], purchaseOrders: [['poNo|no|number']], vesselPOs: [['poNo|no|number']], quotations: [['quoteNo|no|number']],
    tripRegister: [['vid', 'date', 'ship', 'agent', 'start']], materials: [['vessel', 'date', 'item', 'qty']], requests: [['vessel', 'date', 'item', 'qty']],
    vehicles: [['regNo|reg']], contacts: [['phone|mobile|mob'], ['email']], safetyItems: [['vessel', 'item', 'serial|sno']],
    maint: [['vessel', 'date', 'title|task|desc']], defs: [['vessel', 'date', 'title|desc|deficiency']], voyages: [['vessel', 'date', 'from', 'to']],
    spares: [['partno|partNo', 'vessel'], ['name', 'vessel']], workOrders: [['woNo|no|number']], accounts: [['username']]
  };
  var SKIP = { log: 1, activityLog: 1, auditLog: 1, recentDeletions: 1, chatMessages: 1, corrections: 1, accessRequests: 1, deleteRequests: 1, recycleRequests: 1, alertLog: 1, alertAcks: 1, presence: 1, fileHashes: 1, backups: 1, stockMoves: 1, vesselHistory: 1, dupIgnore: 1, problemReports: 1, notifications: 1, loginHistory: 1, signOnLog: 1, changeLog: 1, tombstones: 1 };
  var META = /^(id|_.*|at|ts|by|byName|upd.*|created.*|modified.*|line|batch|history|thread|photos|documents|files)$/;
  function pick(r, f) { var ks = f.split('|'); for (var i = 0; i < ks.length; i++) { var v = r[ks[i]]; if (v !== undefined && v !== null && String(v).trim() !== '') return v; } return ''; }
  function keyOf(col, r, rule) { var parts = rule.map(function (f) { return N(pick(r, f)); }); if (parts.some(function (p) { return !p; })) return ''; return col + '|' + rule.join('+') + '|' + parts.join('~'); }
  function exactSig(r) { var o = {}; Object.keys(r).sort().forEach(function (k) { if (META.test(k)) return; var v = r[k]; if (v === null || v === '' || typeof v === 'object') return; o[k] = N(v); }); var s = JSON.stringify(o); return s.length > 12 ? s : ''; }
  function rulesFor(col) { return R[col] || []; }
  function title(col, r) {
    var t = r.name || r.item || r.title || r.certName || r.cert || r.agent || r.username || r.regNo || r.desc || r.ref || r.invNo || r.invoiceNo || r.number || r.poNo || r.no || r.id;
    var v = r.vessel || r.vid; return String(t || '—').slice(0, 70) + (v ? ' · ' + vn(v) : '') + (r.date ? ' · ' + fd(r.date) : '') + (r.qty != null && r.qty !== '' ? ' · qty ' + r.qty : '');
  }
  function colTitle(c) { return { certs: 'Certificates', crew: 'Crew', officeStaff: 'Office staff', vendors: 'Vendors', companies: 'Companies', vessels: 'Vessels', bunkerReceipts: 'Bunker receipts', invoices: 'Invoices', purchaseOrders: 'Purchase orders', vesselPOs: 'Vessel POs', quotations: 'Quotations', tripRegister: 'Trip register', materials: 'Material provided', requests: 'Material requests', vehicles: 'Vehicles', contacts: 'Contacts', safetyItems: 'Safety equipment', maint: 'Maintenance', defs: 'Deficiencies', voyages: 'Voyages', spares: 'Spares', workOrders: 'Work orders', accounts: 'User logins' }[c] || c; }
  function ignored(a, b) { var I = DB.dupIgnore || {}; var k = [a.id, b.id].sort().join('|'); return !!I[k]; }
  function arrCols() { return Object.keys(DB).filter(function (c) { return !SKIP[c] && Array.isArray(DB[c]) && DB[c].length && DB[c].some(function (x) { return x && typeof x === 'object' && x.id; }); }); }
  function matchesFor(col, rec) {
    var out = [], L = DB[col] || [];
    var keys = rulesFor(col).map(function (rule) { return [rule, keyOf(col, rec, rule)]; }).filter(function (k) { return k[1]; }), ex = exactSig(rec);
    L.forEach(function (o) {
      if (!o || o === rec || (o.id && o.id === rec.id) || ignored(o, rec)) return;
      var why = '';
      keys.some(function (k) { if (keyOf(col, o, k[0]) === k[1]) { why = 'same ' + k[0].map(function (f) { return f.split('|')[0]; }).join(' + '); return true; } return false; });
      if (!why && ex && exactSig(o) === ex) why = 'exactly the same details';
      if (why) out.push({ rec: o, why: why });
    });
    return out;
  }
  window.twDupMatches = matchesFor;

  /* ───────────── 2. check new records when they are saved ───────────── */
  var SNAP = null;
  function snap() { var s = {}; arrCols().forEach(function (c) { s[c] = {}; DB[c].forEach(function (r) { if (r && r.id) s[c][r.id] = 1; }); }); Object.keys(R).forEach(function (c) { if (!s[c]) s[c] = {}; }); return s; }
  var QUEUE = [];
  function recent(r) {
    var t = 0;
    if (typeof r.at === 'number') t = r.at; else if (r.at && !isNaN(Date.parse(r.at))) t = Date.parse(r.at);
    if (!t && r._ts) { var m = String(r._ts).match(/(\d{1,2})\/(\d{1,2})\/(\d{4}),?\s*(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?/i); if (m) { var h = +m[4] % 12 + (/pm/i.test(m[7] || '') ? 12 : 0); if (!m[7]) h = +m[4]; t = new Date(+m[3], +m[2] - 1, +m[1], h, +m[5], +(m[6] || 0)).getTime(); } }
    if (!t && r.ts && !isNaN(Date.parse(r.ts))) t = Date.parse(r.ts);
    return t && Math.abs(Date.now() - t) < 180000;
  }
  function check() {
    if (!window.CU || !window.DB) return;
    if (!SNAP) { SNAP = snap(); return; }
    var me = (CU && CU.name) || '';
    Object.keys(DB).forEach(function (c) {
      if (SKIP[c] || !Array.isArray(DB[c])) return; var seen = SNAP[c] || (SNAP[c] = {});
      DB[c].forEach(function (r) {
        if (!r || !r.id || seen[r.id]) return; seen[r.id] = 1;
        if (r._by && r._by !== me) return;   /* arrived from someone else */
        if (!recent(r)) return;              /* only things saved just now */
        if (r.batch && c === 'materials') { /* items of one delivery are not duplicates of each other */ }
        var m = matchesFor(c, r).filter(function (x) { return !(r.batch && x.rec.batch === r.batch); }); if (m.length) QUEUE.push({ col: c, rec: r, m: m });
      });
    });
    if (QUEUE.length && !$i('tw-dupn')) show();
  }
  function show() {
    var q = QUEUE.shift(); if (!q) return;
    if (!(DB[q.col] || []).some(function (x) { return x && (x === q.rec || x.id === q.rec.id); })) return show();
    var o = q.m[0].rec, w = document.createElement('div'); w.id = 'tw-dupn';
    w.style.cssText = 'position:fixed;right:16px;bottom:90px;z-index:10400;max-width:420px;background:var(--s1,#fff);border:2px solid #f59e0b;border-radius:14px;box-shadow:0 14px 40px rgba(0,0,0,.25);padding:12px 14px;font-size:13px';
    w.innerHTML = '<div style="font-weight:800;margin-bottom:4px">⚠ Possible duplicate — ' + E(colTitle(q.col)) + '</div>'
      + '<div>You just saved <b>' + E(title(q.col, q.rec)) + '</b></div><div style="margin-top:4px;color:var(--t3)">It looks like <b style="color:inherit">' + E(title(q.col, o)) + '</b>' + (o._by ? ', added by ' + E(o._by) + (o._ts ? ' on ' + E(String(o._ts).split(',')[0]) : '') : '') + ' — ' + E(q.m[0].why) + (q.m.length > 1 ? ' (and ' + (q.m.length - 1) + ' more)' : '') + '.</div>'
      + '<div style="display:flex;gap:6px;justify-content:flex-end;margin-top:10px;flex-wrap:wrap"><button class="btn btn-ghost btn-sm" data-a="cmp">Compare</button><button class="btn btn-outline btn-sm" data-a="keep">Keep both</button><button class="btn btn-primary btn-sm" data-a="del">Remove the new one</button></div>';
    document.body.appendChild(w);
    w.querySelectorAll('[data-a]').forEach(function (b) {
      b.onclick = function () {
        var a = b.getAttribute('data-a');
        if (a === 'cmp') { compare(q.col, [q.rec, o]); return; }
        if (a === 'keep') { DB.dupIgnore = DB.dupIgnore || {}; DB.dupIgnore[[q.rec.id, o.id].sort().join('|')] = { at: new Date().toISOString(), by: CU.name }; saveDB(); }
        if (a === 'del') removeRec(q.col, q.rec, 'Removed as a duplicate of ' + title(q.col, o));
        w.remove(); setTimeout(show, 200);
      };
    });
    setTimeout(function () { if (w.parentNode) { w.style.opacity = '.9'; } }, 20000);
  }
  function removeRec(col, r, why) {
    var L = DB[col] || [], i = L.indexOf(r); if (i < 0 && r && r.id) i = L.findIndex(function (x) { return x && x.id === r.id; }); if (i < 0) { toast('Already removed', 'var(--warn)'); return; } r = L[i];
    try { if (typeof recordToRecentDeletes === 'function') recordToRecentDeletes(col, r, title(col, r)); } catch (e) {}
    DB[col].splice(i, 1);
    if (typeof TWSync !== 'undefined' && TWSync.allowMassChange) try { TWSync.allowMassChange(30000); } catch (e) {}
    saveDB(); try { audit('🔁 ' + why + ' (' + colTitle(col) + ': ' + title(col, r) + ') — in the Recycle Bin', 'var(--warn)'); } catch (e) {}
    toast('Removed — it is in the Recycle Bin if you need it back', 'var(--ok)');
    try { var pg = document.querySelector('.page.on'), p = pg && pg.id.replace(/^p-/, ''), h = typeof PAGE_HOOKS !== 'undefined' && PAGE_HOOKS[p]; if (h && typeof window[h] === 'function') window[h](); } catch (e) {}
  }
  if (typeof saveDB === 'function') {
    var oSave = saveDB;
    saveDB = window.saveDB = function () { var r = oSave.apply(this, arguments); setTimeout(function () { try { check(); } catch (e) { console.warn('dup check', e); } }, 60); return r; };
  }
  setTimeout(function wait() { if (window.CU && window.DB && window.__twLocalReady !== false) { SNAP = snap(); } else setTimeout(wait, 1000); }, 3000);
  /* things that arrive from the cloud are not "new by me" */
  if (typeof TWSync !== 'undefined' && TWSync.applyIncoming) {
    var oIn = TWSync.applyIncoming;
    TWSync.applyIncoming = function (col) { var r = oIn.apply(this, arguments); try { if (SNAP && Array.isArray(DB[col])) { var s = SNAP[col] || (SNAP[col] = {}); DB[col].forEach(function (x) { if (x && x.id) s[x.id] = 1; }); } } catch (e) {} return r; };
  }

  /* ───────────── compare side by side ───────────── */
  function compare(col, recs) {
    var keys = {}; recs.forEach(function (r) { Object.keys(r).forEach(function (k) { var v = r[k]; if (!/^(history|thread)$/.test(k) && (v === null || typeof v !== 'object')) keys[k] = 1; }); });
    var K = Object.keys(keys).sort(function (a, b) { return (a[0] === '_') - (b[0] === '_') || a.localeCompare(b); });
    var o = $i('tw-dupc'); if (o) o.remove();
    var w = document.createElement('div'); w.id = 'tw-dupc'; w.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:10500;padding:12px';
    w.innerHTML = '<div class="modal" style="max-width:' + Math.min(1100, 260 + recs.length * 260) + 'px;width:100%;max-height:92vh;overflow:auto;background:var(--s1,#fff);border-radius:16px;padding:18px"><div style="display:flex;justify-content:space-between"><div style="font-size:17px;font-weight:800">🔍 Compare — ' + E(colTitle(col)) + '</div><button class="btn btn-ghost btn-sm" onclick="this.closest(\'#tw-dupc\').remove()">✕</button></div>'
      + '<table style="width:100%;border-collapse:collapse;font-size:12.5px;margin-top:8px"><tr><th></th>' + recs.map(function (r, i) { return '<th style="text-align:left;padding:6px;background:var(--s2,#f8fafc)">#' + (i + 1) + (boss() ? ' <button class="btn btn-ghost btn-sm" style="color:var(--err)" data-del="' + i + '">🗑 delete this one</button>' : '') + '</th>'; }).join('') + '</tr>'
      + K.map(function (k) { var vals = recs.map(function (r) { return r[k] == null ? '' : String(r[k]); }), diff = vals.some(function (v) { return N(v) !== N(vals[0]); }); return '<tr style="border-top:1px solid var(--b1)' + (diff ? ';background:#fff7ed' : '') + '"><td style="padding:5px 6px;color:var(--t3);white-space:nowrap">' + E(k) + '</td>' + vals.map(function (v) { return '<td style="padding:5px 6px;word-break:break-word">' + E(v.slice(0, 200)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>'
      + '<div style="font-size:11.5px;color:var(--t3);margin-top:6px">Orange rows are where they differ.</div></div>';
    document.body.appendChild(w);
    w.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { var r = recs[+b.getAttribute('data-del')]; if (!confirm('Delete #' + (+b.getAttribute('data-del') + 1) + ' (' + title(col, r) + ')? It goes to the Recycle Bin.')) return; removeRec(col, r, 'Deleted as a duplicate'); w.remove(); var n = $i('tw-dupn'); if (n) n.remove(); if ($i('tw-dupf')) twDupFinder(); }; });
  }
  window.twDupCompare = compare;

  /* ───────────── 3. duplicate finder ───────────── */
  function scanAll() {
    var groups = [];
    arrCols().forEach(function (col) {
      var L = DB[col].filter(function (r) { return r && r.id; }), seen = {};
      var add = function (key, r, why) { if (!key) return; (seen[key] = seen[key] || { col: col, why: why, recs: [] }).recs.push(r); };
      L.forEach(function (r) {
        rulesFor(col).forEach(function (rule) { add(keyOf(col, r, rule), r, 'same ' + rule.map(function (f) { return f.split('|')[0]; }).join(' + ')); });
        var ex = exactSig(r); if (ex) add(col + '|exact|' + ex, r, 'exactly the same details');
      });
      var used = {};
      Object.keys(seen).forEach(function (k) {
        var g = seen[k]; if (g.recs.length < 2) return;
        if (col === 'materials' && g.recs.every(function (r) { return r.batch && r.batch === g.recs[0].batch; })) return;
        var recs = g.recs.filter(function (r, i) { return g.recs.slice(0, i).every(function (o) { return !ignored(o, r); }) || i === 0; });
        if (recs.length < 2) return;
        var sig = recs.map(function (r) { return r.id; }).sort().join(','); if (used[sig]) return; used[sig] = 1;
        groups.push({ col: col, why: g.why, recs: recs });
      });
    });
    return groups;
  }
  window.twDupFinder = function () {
    if (!boss()) { uiAlert('The duplicate finder is for Master and Admins.'); return; }
    var G = scanAll(), o = $i('tw-dupf'); if (o) o.remove();
    var byCol = {}; G.forEach(function (g) { (byCol[g.col] = byCol[g.col] || []).push(g); });
    var fh = DB.fileHashes || {}, fdup = Object.keys(fh).filter(function (h) { return (fh[h].copies || 0) > 0; });
    var w = document.createElement('div'); w.id = 'tw-dupf'; w.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:10300;padding:12px';
    window.__twDupG = G;
    w.innerHTML = '<div class="modal" style="max-width:860px;width:100%;max-height:92vh;overflow:auto;background:var(--s1,#fff);border-radius:16px;padding:20px"><div style="display:flex;justify-content:space-between;align-items:center"><div style="font-size:19px;font-weight:800">🔍 Duplicate finder</div><button class="btn btn-ghost btn-sm" onclick="document.getElementById(\'tw-dupf\').remove()">✕</button></div>'
      + '<div style="font-size:12.5px;color:var(--t3);margin:4px 0 12px">' + (G.length ? G.length + ' group(s) of look-alike records found.' : '✓ No duplicate records found.') + ' Files: ' + Object.keys(fh).length + ' fingerprinted' + (fdup.length ? ', ' + fdup.length + ' uploaded more than once' : '') + '.</div>'
      + Object.keys(byCol).map(function (c) {
          return '<div style="font-size:11px;font-weight:800;color:var(--accent);text-transform:uppercase;letter-spacing:.6px;margin:10px 0 6px">' + E(colTitle(c)) + ' (' + byCol[c].length + ')</div>'
            + byCol[c].map(function (g) { var gi = G.indexOf(g); return '<div style="border:1px solid var(--b1);border-left:4px solid #f59e0b;border-radius:10px;padding:8px 10px;margin-bottom:6px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><div><b>' + E(title(c, g.recs[0])) + '</b> <span style="font-size:11px;color:var(--t3)">× ' + g.recs.length + ' · ' + E(g.why) + '</span></div><div style="display:flex;gap:6px"><button class="btn btn-outline btn-sm" onclick="twDupCompare(\'' + c + '\',__twDupG[' + gi + '].recs)">Compare</button><button class="btn btn-ghost btn-sm" onclick="twDupNot(' + gi + ')">Not a duplicate</button></div></div>'
              + '<div style="font-size:11.5px;color:var(--t3);margin-top:3px">' + g.recs.map(function (r) { return E((r._by || '—') + (r._ts ? ' · ' + String(r._ts).split(',')[0] : '')); }).join(' &nbsp;|&nbsp; ') + '</div></div>'; }).join('');
        }).join('')
      + (fdup.length ? '<div style="font-size:11px;font-weight:800;color:var(--accent);text-transform:uppercase;letter-spacing:.6px;margin:12px 0 6px">Files uploaded again anyway</div>' + fdup.map(function (h) { var f = fh[h]; return '<div style="font-size:12.5px;padding:4px 0;border-top:1px solid var(--b1)">📎 ' + E(f.name) + ' — first ' + E(String(f.at || '').slice(0, 10)) + ' by ' + E(f.by || '') + ' · uploaded ' + (f.copies + 1) + '×</div>'; }).join('') : '')
      + '</div>';
    document.body.appendChild(w);
  };
  window.twDupNot = function (gi) {
    var g = (window.__twDupG || [])[gi]; if (!g) return; DB.dupIgnore = DB.dupIgnore || {};
    g.recs.forEach(function (a, i) { g.recs.slice(i + 1).forEach(function (b) { DB.dupIgnore[[a.id, b.id].sort().join('|')] = { at: new Date().toISOString(), by: CU.name }; }); });
    saveDB(); twDupFinder();
  };
  /* in the Tools menu */
  setInterval(function () {
    var m = document.querySelector('.tw-tools-menu'); if (!m || !boss() || m.querySelector('.tw-dupf-btn')) return;
    var b = document.createElement('button'); b.className = 'tw-tb-btn tw-dupf-btn'; b.innerHTML = '🔍 <span class="hide-mobile">Duplicate finder</span>';
    b.onclick = function (e) { e.stopPropagation(); m.classList.remove('on'); twDupFinder(); }; m.appendChild(b);
  }, 2000);

  /* ───────────── 1. files: same file uploaded again ───────────── */
  function sha(file) {
    if (!file || !window.crypto || !crypto.subtle || !file.arrayBuffer || file.size > 80 * 1048576) return Promise.resolve('');
    return file.arrayBuffer().then(function (b) { return crypto.subtle.digest('SHA-256', b); }).then(function (h) { return Array.from(new Uint8Array(h)).map(function (x) { return x.toString(16).padStart(2, '0'); }).join(''); }).catch(function () { return ''; });
  }
  function ask(prev, file) {
    return new Promise(function (res) {
      var w = document.createElement('div'); w.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:10600;padding:12px';
      w.innerHTML = '<div class="modal" style="max-width:480px;width:100%;background:var(--s1,#fff);border-radius:16px;padding:20px"><div style="font-size:17px;font-weight:800;margin-bottom:6px">📎 This file is already saved</div>'
        + '<div style="font-size:13px"><b>' + E(file.name) + '</b> is exactly the same file as <b>' + E(prev.name) + '</b>, uploaded ' + E(String(prev.at || '').slice(0, 10)) + (prev.by ? ' by ' + E(prev.by) : '') + (prev.folder ? '<div style="font-size:11.5px;color:var(--t3);margin-top:3px">Saved in: ' + E(prev.folder) + '</div>' : '') + '</div>'
        + '<div style="display:flex;flex-direction:column;gap:6px;margin-top:14px"><button class="btn btn-primary" data-a="reuse">✓ Use the file already saved (no second copy)</button><button class="btn btn-outline" data-a="again">Upload it again anyway</button><button class="btn btn-ghost" data-a="cancel">Cancel this upload</button></div></div>';
      document.body.appendChild(w);
      w.querySelectorAll('[data-a]').forEach(function (b) { b.onclick = function () { w.remove(); res(b.getAttribute('data-a')); }; });
    });
  }
  if (typeof uploadAttachment === 'function') {
    var oUp = uploadAttachment;
    uploadAttachment = window.uploadAttachment = function (file, folder, onDone, onProgress) {
      var self = this, args = arguments;
      if (!file || !file.size) return oUp.apply(self, args);
      sha(file).then(function (h) {
        DB.fileHashes = DB.fileHashes && typeof DB.fileHashes === 'object' ? DB.fileHashes : {};
        var prev = h && DB.fileHashes[h];
        var record = function (r) {
          if (h && r && r.url && /^https?:/.test(r.url)) {
            var p = DB.fileHashes[h];
            if (p && p.url) p.copies = (p.copies || 0) + 1;
            else DB.fileHashes[h] = { url: r.url, name: r.name || file.name, type: r.type || file.type, size: file.size, folder: folder || '', at: new Date().toISOString(), by: (window.CU && CU.name) || '' };
            try { saveDB(); } catch (e) {}
          }
          if (onDone) onDone(r);
        };
        if (!prev || !prev.url) return oUp.call(self, file, folder, record, onProgress);
        var reuse = function () { toast('📎 Same file already saved — using it (no second copy)', 'var(--ok)'); try { audit('Duplicate file not uploaded again: ' + file.name + ' = ' + prev.name, 'var(--accent)'); } catch (e) {} if (onDone) onDone({ url: prev.url, name: file.name, type: prev.type || file.type, size: file.size, storage: 'cloud', reused: true, at: new Date().toISOString(), by: (window.CU && CU.name) || '' }); };
        if (/^chat/i.test(folder || '')) return reuse();
        ask(prev, file).then(function (a) {
          if (a === 'reuse') reuse();
          else if (a === 'again') oUp.call(self, file, folder, record, onProgress);
          else if (onDone) onDone(null);
        });
      });
    };
  }
})();
