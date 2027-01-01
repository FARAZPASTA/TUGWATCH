/* ═══════════════════════════════════════════════════════════════════════
   🔎 Data check — has anything gone missing?
   Compares the live data with the cloud restore points (one is made on the
   first open of every new version, up to 14 kept). Lists, per list, the
   records that were in a restore point and are not here now, says which of
   those were deleted on purpose (Recycle bin), and puts the others back —
   only the missing ones, nothing is overwritten. Master only.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  var SKIP = /^(recentDeletions|auditLog|actLog|activityLog|syncLog|problemReports|chat|threads|notifications|loginLog|seclog|presence|_.*|masterConfig|lastSeen)$/;
  function asList(v) {
    if (Array.isArray(v)) return v.filter(function (x) { return x && typeof x === 'object'; });
    if (v && typeof v === 'object') { var vals = Object.keys(v).map(function (k) { return v[k]; }); if (vals.length && vals.every(function (x) { return x && typeof x === 'object' && x.id != null; })) return vals; }
    return null;
  }
  function isMap(v) { return v && typeof v === 'object' && !Array.isArray(v) && !asList(v); }
  /* 9.99.77: plain names — the list as it is called in the menu, and each entry as what · who · weight · amount (never an ID code) */
  var NAMES = { scrap: 'Scrap sales', rawMat: 'Raw material invoices', tripRegister: 'Trip register', offHire: 'Off hire', portCalls: 'Port calls', portClearances: 'Port clearance', dailyReports: 'Daily reports', pmsTasks: 'Planned maintenance — tasks', pmsLog: 'Planned maintenance — done', crewAttendance: 'Crew attendance', crewLists: 'Crew lists', fenders: 'Fenders', fenderMoves: 'Fender moves', rationOrders: 'Ration orders', rationItems: 'Ration items', mobilisations: 'Mobilisation', ndcRecords: 'NDC', lubeOil: 'Lube oil', engBreakdowns: 'Engine breakdowns', engModels: 'Engine models', engParts: 'Engine parts', staffExpenses: 'Staff expenses', vendorBanks: 'Vendor bank accounts', towCalcs: 'Towing calculations', towClients: 'Towing clients', clients: 'Clients', jobs: 'Jobs', officeDocs: 'Office documents', printedDocs: 'Printed documents', safetyItems: 'Safety equipment', signatures: 'Signatures', stamps: 'Stamps', filterChecks: 'Filter checks', matLocations: 'Material locations', ownDrivers: 'Drivers', routeBook: 'Route book', rhManualEntries: 'Rest hours', accessRequests: 'Access requests', vessels: 'Vessels', crew: 'Crew', certs: 'Certificates', maint: 'Maintenance', defs: 'Deficiencies', voyages: 'Voyage log', spares: 'Spares', materials: 'Materials', requests: 'Material requests', bunkerReceipts: 'Bunker receipts', hsd: 'HSD fuel log', drydocks: 'Drydock', incidents: 'Incidents', visits: 'Technician visits', vendors: 'Vendors', purchases: 'Purchases', salaries: 'Salaries', expenses: 'Petty cash & port vouchers', invoices: 'Invoices', quotations: 'Quotations', officeStaff: 'Office staff', exCrew: 'Ex-crew', leaveRecords: 'Leave', vehicles: 'Vehicles', companies: 'Companies', hireRequests: 'Hiring', drillRecords: 'Drills', equipChanges: 'Equipment changes', bankStatements: 'Bank statements', paymentAdvices: 'Payment advices', docCycles: 'Document cycles', vaultDocs: 'Document vault', contactsDir: 'Contacts', taskList: 'Tasks' };
  function listName(col) {
    if (NAMES[col]) return NAMES[col];
    try { if (typeof TW_PAGE_COLLECTIONS !== 'undefined') for (var pg in TW_PAGE_COLLECTIONS) { if ((TW_PAGE_COLLECTIONS[pg] || [])[0] === col && typeof PAGE_TITLES !== 'undefined' && PAGE_TITLES[pg]) return String(PAGE_TITLES[pg]).replace(/^[^\w]+/, ''); } } catch (e) {}
    var t = String(col).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ').toLowerCase(); return t.charAt(0).toUpperCase() + t.slice(1);
  }
  function idLike(v) { return /^[_a-z0-9-]{7,}$/.test(v) && /\d/.test(v) && !/\s/.test(v) && v === v.toLowerCase(); }
  function label(r) {
    var parts = [], seen = {};
    var add = function (v) { if (v == null || typeof v === 'object') return; v = String(v).trim(); if (!v || v.length > 80 || idLike(v) || seen[v.toUpperCase()]) return; seen[v.toUpperCase()] = 1; parts.push(v); };
    ['name', 'title', 'crewName', 'type', 'item', 'itemName', 'purpose', 'desc', 'what', 'subject', 'invNo', 'no', 'ndcNo', 'adviceNo', 'ref', 'supplier', 'buyer', 'vendor', 'client', 'agent', 'location', 'port', 'shipAssisted'].forEach(function (k) { if (parts.length < 3) add(r[k]); });
    if (r.wKg) add(Math.round(r.wKg) + ' kg'); if (r.total) add('₹ ' + Math.round(r.total).toLocaleString('en-IN'));
    return parts.length ? parts.join(' · ') : 'Entry without a name';
  }
  function when(r) { var d = String(r.date || r.invDate || r.sailDate || r.issueDate || r.due || r.createdAt || r.at || '').slice(0, 10); if (!/^\d{4}-\d\d-\d\d$/.test(d)) return d; try { return new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return d; } }
  function vn(id) { try { return id ? vname(id) || id : ''; } catch (e) { return id || ''; } }

  function compare(data) {
    var out = [], trash = {};
    (window.DB.recentDeletions || []).forEach(function (t) { if (t && t.item && t.item.id != null) trash[t.col + '|' + t.item.id] = t; });
    Object.keys(data || {}).forEach(function (k) {
      if (SKIP.test(k)) return;
      var b = data[k], now = DB[k], bl = asList(b);
      if (bl) {
        var nl = asList(now) || [], have = {};
        nl.forEach(function (r) { if (r.id != null) have[r.id] = 1; });
        var miss = bl.filter(function (r) { return r.id != null && !have[r.id]; });
        if (miss.length) out.push({ col: k, kind: 'list', then: bl.length, now: nl.length, miss: miss.map(function (r) { var t = trash[k + '|' + r.id]; return { id: r.id, rec: r, trash: t }; }) });
      } else if (isMap(b)) {
        var nm = (now && typeof now === 'object') ? now : {};
        var mk = Object.keys(b).filter(function (x) { return b[x] && typeof b[x] === 'object' && !(x in nm); });
        if (mk.length) out.push({ col: k, kind: 'map', then: Object.keys(b).length, now: Object.keys(nm).length, miss: mk.map(function (x) { return { id: x, rec: b[x] }; }) });
      }
    });
    return out.sort(function (a, b) { return b.miss.length - a.miss.length; });
  }

  var CACHE = {};
  function load(key) {
    if (CACHE[key]) return Promise.resolve(CACHE[key]);
    return FB_DB.ref('tugwatch_backups/' + key + '/data').once('value').then(function (s) { CACHE[key] = s.val() || {}; return CACHE[key]; });
  }

  /* ═══════════ 🔎 Find lost entries in ALL backups (9.99.78) ═══════════
     Every cloud restore point + the last 30 nightly backups (searched in the cloud) + this device's hidden copy. */
  var FL_LISTS = ['scrap', 'rawMat', 'tripRegister', 'offHire', 'portCalls', 'portClearances', 'dailyReports', 'pmsTasks', 'pmsLog', 'crewAttendance', 'fenders', 'fenderMoves', 'rationOrders', 'mobilisations', 'ndcRecords', 'lubeOil', 'engBreakdowns', 'staffExpenses', 'towCalcs', 'clients', 'jobs', 'officeDocs', 'safetyItems', 'crew', 'certs', 'maint', 'defs', 'voyages', 'spares', 'materials', 'requests', 'bunkerReceipts', 'hsd', 'drydocks', 'incidents', 'visits', 'vendors', 'purchases', 'expenses', 'quotations', 'invoices', 'equipChanges', 'drillRecords'];
  function flCall(cols) {
    var u = typeof FB_AUTH !== 'undefined' && FB_AUTH && FB_AUTH.currentUser; if (!u) return Promise.reject(new Error('Sign out and in again, then try.'));
    var FN = (typeof TW_FN_BASE !== 'undefined' && TW_FN_BASE) || 'https://asia-south1-tugwatch.cloudfunctions.net';
    return u.getIdToken().then(function (tok) { return fetch(FN + '/findLost', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ data: { cols: cols } }) }); })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (r.status === 404) throw new Error('The search is not switched on yet — run UPDATE_DAILY_EMAIL.command on the Mac once, then try again.'); if (!r.ok || j.error) throw new Error((j.error && j.error.message) || ('Error ' + r.status)); return j.result; }); });
  }
  var FL = {};
  window.twFindLost = function () {
    if (!window.CU || CU.role !== 'master') { toast('Master only'); return; }
    window.__twBox('tw-fl', '🔎 Find lost entries', 'Searches every cloud restore point, the last 30 nightly backups and this device — shows what is missing now. Nothing changes until you press Put back.',
      '<div style="font-size:13px;margin-bottom:6px"><b>Which lists?</b></div><div id="fl-pick" style="display:flex;flex-wrap:wrap;gap:6px 14px;max-height:170px;overflow:auto;border:1px solid var(--b1);border-radius:10px;padding:8px;margin-bottom:10px">'
      + FL_LISTS.map(function (c, i) { return '<label style="font-size:13px;display:flex;gap:5px;align-items:center"><input type="checkbox" value="' + c + '"' + (i < 2 ? ' checked' : '') + '> ' + E(listName(c)) + '</label>'; }).join('') + '</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px"><button class="btn btn-primary" id="fl-go">🔎 Search</button><button class="btn btn-outline btn-sm" onclick="document.querySelectorAll(\'#fl-pick input\').forEach(function(i){i.checked=true})">Tick all</button></div><div id="fl-r"></div>', 900);
    $i('fl-go').onclick = function () {
      var cols = [].map.call(document.querySelectorAll('#fl-pick input:checked'), function (i) { return i.value; }); if (!cols.length) return uiAlert('Tick at least one list.');
      $i('fl-r').innerHTML = '<div style="padding:14px">⏳ Searching restore points and 30 nightly backups… this can take a minute.</div>';
      var SA = {}; try { SA = JSON.parse(localStorage.getItem('tw_set_aside') || '{}') || {}; } catch (e) {}
      flCall(cols).then(function (res) {
        FL = {}; var html = '<div style="font-size:12.5px;color:var(--t3);margin-bottom:8px">Searched ' + res.restorePoints + ' restore point(s), ' + res.nightly + ' nightly backup(s) and this device.</div>', total = 0;
        cols.forEach(function (c) {
          var now = {}; (Array.isArray(DB[c]) ? DB[c] : []).forEach(function (x) { if (x && x.id != null) now[x.id] = 1; });
          var L = (res.lists[c] || []).filter(function (f) { return !now[f.rec.id]; });
          (SA[c] || []).forEach(function (x) { if (x && x.id != null && !now[x.id] && !L.some(function (f) { return f.rec.id === x.id; })) L.push({ rec: x, last: 'Hidden copy on this device', n: 1, binBy: '' }); });
          FL[c] = L; total += L.length;
          var lost = L.filter(function (f) { return !f.binBy; });
          html += '<div class="data-card" style="padding:9px 12px;margin-bottom:8px;border-left:4px solid ' + (lost.length ? '#dc2626' : '#16a34a') + '"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap"><b>' + E(listName(c)) + '</b><span>'
            + (L.length ? '<b style="color:#dc2626">' + L.length + ' missing</b> ' + (lost.length ? '<button class="btn btn-primary btn-sm" data-flput="' + c + '">↩️ Put back ' + lost.length + '</button>' : '') : '<span style="color:var(--ok)">✅ nothing missing</span>') + '</span></div>'
            + L.slice(0, 200).map(function (f) { return '<div style="font-size:12.5px;padding:4px 0;border-top:1px solid var(--b1)">' + (f.binBy ? '🗑 ' : '❗ ') + '<b>' + E(label(f.rec)) + '</b>' + (f.rec.vessel ? ' · ' + E(vn(f.rec.vessel)) : '') + ' · ' + E(when(f.rec)) + ' <span style="color:var(--t3)">— last seen: ' + E(f.last) + (f.binBy ? ' · deleted on purpose by ' + E(f.binBy) + ' (not put back)' : '') + '</span></div>'; }).join('') + '</div>';
        });
        if (!total) html += '<div style="padding:12px;border-radius:10px;background:#fef3c7;color:#78350f;font-size:13px">Nothing missing was found in any backup for these lists. If you know entries are missing, they were never saved to the cloud — tell me which computer or phone they were typed on, and open this same window on that device.</div>';
        $i('fl-r').innerHTML = html;
        document.querySelectorAll('#fl-r [data-flput]').forEach(function (b) { b.onclick = function () { flPut(b.getAttribute('data-flput'), b); }; });
      }).catch(function (e) { $i('fl-r').innerHTML = '<div style="color:#dc2626;font-weight:700;padding:10px">❌ ' + E(e.message || e) + '</div>'; });
    };
  };
  function flPut(col, btn) {
    var L = (FL[col] || []).filter(function (f) { return !f.binBy; }), nm = listName(col); if (!L.length) return;
    if (!confirm('Put back ' + L.length + ' entr' + (L.length === 1 ? 'y' : 'ies') + ' into “' + nm + '”?\n\nA restore point is saved first. Nothing that is there now is changed.')) return;
    btn.disabled = true; btn.textContent = '⏳ Putting back…';
    Promise.resolve(typeof twCreateCloudRestorePoint === 'function' ? twCreateCloudRestorePoint('Before putting back ' + L.length + ' lost entries in ' + nm) : true).then(function () {
      if (!Array.isArray(DB[col])) DB[col] = DB[col] && typeof DB[col] === 'object' ? Object.keys(DB[col]).map(function (k) { return DB[col][k]; }).filter(Boolean) : [];
      var have = {}; DB[col].forEach(function (x) { if (x && x.id != null) have[x.id] = 1; });
      var recs = L.map(function (f) { return f.rec; }).filter(function (r) { return !have[r.id]; });
      recs.forEach(function (r) { DB[col].push(JSON.parse(JSON.stringify(r))); });
      window.__twLastHuman = Date.now();
      return Promise.resolve(TWSync.unTomb ? TWSync.unTomb(col, recs) : null).then(function () { try { saveDB(); } catch (e) {} return TWSync.syncNow([col]); });
    }).then(function () { return new Promise(function (r) { setTimeout(r, 3000); }); }).then(function () {
      return FB_DB.ref(window.twAdminColPath ? twAdminColPath(col) : 'tugwatch/' + col).once('value');
    }).then(function (snap) {
      var v = snap.val(), cl = Array.isArray(v) ? v.filter(Boolean) : (v && typeof v === 'object' ? Object.keys(v).map(function (k) { return v[k]; }) : []), in_ = {};
      cl.forEach(function (r) { if (r && r.id != null) in_[r.id] = 1; });
      var ok = L.filter(function (f) { return in_[f.rec.id]; }).length;
      try { audit('↩️ Find lost entries: put back ' + ok + ' of ' + L.length + ' in ' + nm, 'var(--ok)'); } catch (e) {}
      btn.outerHTML = ok === L.length ? '<b style="color:var(--ok)">✅ all ' + ok + ' back — checked in the cloud</b>' : '<b style="color:#dc2626">❌ only ' + ok + ' of ' + L.length + ' reached the cloud — press Search again and Put back</b>';
      var p = document.querySelector('.page.on'); try { if (p) showPage(p.id.replace(/^p-/, '')); } catch (e) {}
    }).catch(function (e) { btn.disabled = false; btn.textContent = '↩️ Try again'; uiAlert('Could not put back: ' + (e.message || e)); });
  }

  window.twDataCheck = function () {
    if (!window.CU || CU.role !== 'master') { toast('Master only'); return; }
    if (typeof FB_DB === 'undefined' || !FB_DB) { uiAlert('Not connected to the cloud — try again when 🟢 Live.'); return; }
    window.__twBox('tw-dck', '🔎 Data check', 'Finds records that were in a cloud restore point and are not in TugWatch now.', '<div id="dck-b">Loading restore points…</div>', 900);
    FB_DB.ref('tugwatch_backups_meta/history').once('value').then(function (s) {
      var H = s.val() || {}, keys = Object.keys(H).sort().reverse();
      if (!keys.length) { $i('dck-b').innerHTML = 'No restore points in the cloud yet.'; return; }
      $i('dck-b').innerHTML = '<div style="margin-bottom:10px;display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-primary btn-sm" onclick="twFindLost()">🔎 Find lost entries in ALL backups</button><button class="btn btn-outline btn-sm" onclick="twDeleteLog()">🗒 Who deleted what (deletion log)</button></div><div style="font-size:13px;margin-bottom:8px">Pick a restore point to compare with today, or check the last 5 together (records missing in any of them).</div>'
        + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px"><button class="btn btn-primary btn-sm" id="dck-all">🔎 Check the last 5 together</button></div>'
        + keys.slice(0, 14).map(function (k) { var m = H[k] || {}; return '<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 2px;border-bottom:1px solid var(--b1);font-size:13px"><span>🕒 <b>' + E(m.formattedTime || k) + '</b> · ' + E(m.reason || '') + ' · by ' + E(m.by || '?') + '</span><button class="btn btn-ghost btn-sm" data-dk="' + E(k) + '">Compare</button></div>'; }).join('')
        + '<div id="dck-r" style="margin-top:12px"></div>';
      document.querySelectorAll('#tw-dck [data-dk]').forEach(function (b) { b.onclick = function () { run([b.getAttribute('data-dk')], H); }; });
      $i('dck-all').onclick = function () { run(keys.slice(0, 5), H); };
    }).catch(function (e) { $i('dck-b').innerHTML = 'Could not read the restore points: ' + E(e.message || e); });
  };

  function run(keys, H) {
    var r = $i('dck-r'); r.innerHTML = '⏳ Downloading ' + keys.length + ' restore point(s)… this can take a minute on a slow line.';
    var res = {}, order = [];
    keys.reduce(function (p, k) { return p.then(function () { return load(k).then(function (d) { compare(d).forEach(function (c) { if (!res[c.col]) { res[c.col] = { col: c.col, kind: c.kind, then: c.then, now: c.now, miss: {}, from: {} }; order.push(c.col); } c.miss.forEach(function (m) { if (!res[c.col].miss[m.id]) { res[c.col].miss[m.id] = m; res[c.col].from[m.id] = (H[k] || {}).formattedTime || k; } }); }); r.innerHTML = '⏳ Checked ' + (keys.indexOf(k) + 1) + ' of ' + keys.length + '…'; }); }); }, Promise.resolve())
      .then(function () { draw(order.map(function (c) { return res[c]; })); })
      .catch(function (e) { r.innerHTML = 'Could not download: ' + E(e.message || e); });
  }

  function draw(R) {
    var r = $i('dck-r');
    var real = R.map(function (c) { var M = Object.keys(c.miss).map(function (id) { return c.miss[id]; }); return { c: c, all: M, lost: M.filter(function (m) { return !m.trash; }), del: M.filter(function (m) { return m.trash; }) }; }).filter(function (x) { return x.all.length; });
    if (!real.length) { r.innerHTML = '<div style="color:var(--ok);font-weight:700;font-size:15px">✅ Nothing is missing — every record in these restore points is in TugWatch now.</div>'; return; }
    r.innerHTML = '<div style="font-size:13px;margin-bottom:8px">“Deleted on purpose” means it is in the Recycle bin with who and when. The others disappeared without a delete — those are the ones to put back.</div>'
      + real.map(function (x, i) {
        return '<details class="data-card" style="padding:9px 12px;margin-bottom:8px;border-left:4px solid ' + (x.lost.length ? '#dc2626' : '#94a3b8') + '"' + (x.lost.length ? ' open' : '') + '><summary style="cursor:pointer"><b>' + E(listName(x.c.col)) + '</b> — ' + (x.lost.length ? '<b style="color:#dc2626">' + x.lost.length + ' missing</b>' : '') + (x.del.length ? (x.lost.length ? ' · ' : '') + x.del.length + ' deleted on purpose' : '') + ' <span style="font-size:12px;color:var(--t3)">(now ' + x.c.now + ')</span>'
          + (x.lost.length ? ' <button class="btn btn-primary btn-sm" data-put="' + i + '" style="margin-left:8px">↩️ Put back ' + x.lost.length + '</button>' : '') + '</summary>'
          + x.all.slice(0, 80).map(function (m) { var rec = m.rec || {}; return '<div style="font-size:12.5px;padding:3px 0;border-top:1px solid var(--b1)">' + (m.trash ? '🗑 ' : '❗ ') + '<b>' + E(String(label(rec)).slice(0, 60)) + '</b>' + (rec.vessel ? ' · ' + E(vn(rec.vessel)) : '') + (when(rec) ? ' · ' + E(when(rec)) : '') + (m.trash ? ' <span style="color:var(--t3)">— deleted by ' + E(m.trash.deletedBy || '?') + ' ' + E(String(m.trash.deletedAt || '').slice(0, 10)) + '</span>' : ' <span style="color:var(--t3)">— last seen in ' + E(x.c.from[m.id] || '') + '</span>') + '</div>'; }).join('') + (x.all.length > 80 ? '<div style="font-size:12px;color:var(--t3)">…and ' + (x.all.length - 80) + ' more</div>' : '')
          + '</details>';
      }).join('');
    document.querySelectorAll('#dck-r [data-put]').forEach(function (b) { b.onclick = function (e) { e.preventDefault(); putBack(real[+b.getAttribute('data-put')]); }; });
  }

  function putBack(x) {
    var col = x.c.col, L = x.lost;
    if (!confirm('Put back ' + L.length + ' missing entr' + (L.length === 1 ? 'y' : 'ies') + ' into “' + listName(col) + '”?\n\nOnly records that are missing are added. Nothing that is there now is changed. A restore point is made first.')) return;
    toast('Making a restore point first…', 'var(--accent)');
    (window.twCreateCloudRestorePoint ? twCreateCloudRestorePoint('before putting back ' + col) : Promise.resolve(true)).then(function () {
      if (x.c.kind === 'map') { if (!DB[col] || typeof DB[col] !== 'object' || Array.isArray(DB[col])) DB[col] = {}; L.forEach(function (m) { if (!(m.id in DB[col])) DB[col][m.id] = m.rec; }); }
      else { if (!Array.isArray(DB[col])) DB[col] = asList(DB[col]) || []; var have = {}; DB[col].forEach(function (r) { if (r && r.id != null) have[r.id] = 1; }); L.forEach(function (m) { if (!have[m.id]) DB[col].push(m.rec); }); }
      var recs = L.map(function (m) { return m.rec; }), nm = listName(col);
      /* 9.99.77: clear the "deleted" marks first, save, then read the cloud back and say honestly how many are really there */
      Promise.resolve(TWSync.unTomb ? TWSync.unTomb(col, recs) : null).then(function () {
        try { saveDB(); } catch (e) {}
        return Promise.resolve(TWSync.syncNow([col]));
      }).then(function () { return new Promise(function (res) { setTimeout(res, 2500); }); }).then(function () {
        return FB_DB.ref(window.twAdminColPath ? twAdminColPath(col) : 'tugwatch/' + col).once('value');
      }).then(function (snap) {
        var v = snap.val(), cloud = Array.isArray(v) ? v.filter(Boolean) : (v && typeof v === 'object' ? Object.keys(v).map(function (k) { return v[k]; }) : []), have = {};
        cloud.forEach(function (r) { if (r && r.id != null) have[r.id] = 1; });
        var ok = L.filter(function (m) { return have[m.id]; }).length;
        try { audit('↩️ Data check: put back ' + ok + ' of ' + L.length + ' missing entries in ' + nm, 'var(--ok)'); } catch (e) {}
        var msg = ok === L.length ? '<div style="color:var(--ok);font-weight:700;margin-bottom:8px">✅ ' + E(nm) + ': all ' + ok + ' entries are back — checked in the cloud.</div>'
          : '<div style="color:#dc2626;font-weight:700;margin-bottom:8px">❌ ' + E(nm) + ': only ' + ok + ' of ' + L.length + ' reached the cloud. Check the internet and press Put back again — nothing is lost, the restore point still has them.</div>';
        $i('dck-r').insertAdjacentHTML('afterbegin', msg); toast(ok === L.length ? '✅ ' + ok + ' entries back in ' + nm : '❌ Only ' + ok + ' of ' + L.length + ' saved', ok === L.length ? 'var(--ok)' : 'var(--err)');
        if (ok === L.length) x.lost = [];
        var p = document.querySelector('.page.on'); try { if (p) showPage(p.id.replace(/^p-/, '')); } catch (e) {}
      }).catch(function (e) { $i('dck-r').insertAdjacentHTML('afterbegin', '<div style="color:#dc2626;font-weight:700;margin-bottom:8px">❌ Could not confirm with the cloud: ' + E(e.message || e) + ' — press Put back again.</div>'); });
    });
  }

  /* 9.99.27: every deletion sent to the cloud is logged with who, device and version */
  window.twDeleteLog = function () {
    if (!window.CU || CU.role !== 'master') return;
    window.__twBox('tw-dlog', '🗒 Deletion log', 'Every deletion sent to the cloud from 9.99.27 on: when, who, which list, how many, from which app version and device.', '<div id="dlog-b">Loading…</div>', 900);
    FB_DB.ref('tugwatch_meta/deleteLog').limitToLast(300).once('value').then(function (s) {
      var A = []; s.forEach(function (c) { A.push(c.val()); }); A.reverse();
      var q = '<input class="fi" id="dlog-q" placeholder="🔍 list name or person (e.g. scrap)" style="margin-bottom:8px">';
      function draw(f) { f = String(f || '').toUpperCase(); $i('dlog-l').innerHTML = A.filter(function (x) { return !f || (x.col + ' ' + x.by).toUpperCase().indexOf(f) >= 0; }).map(function (x) { var dev = /iPhone|iPad/.test(x.ua) ? '📱 iPhone/iPad' : /Android/.test(x.ua) ? '📱 Android' : /Mac/.test(x.ua) ? '💻 Mac' : /Windows/.test(x.ua) ? '💻 Windows' : '?'; return '<div style="font-size:12.5px;padding:5px 2px;border-bottom:1px solid var(--b1)"><b>' + new Date(x.at).toLocaleString('en-IN') + '</b> · <b>' + E(x.col) + '</b> · ' + x.n + ' record(s) · by <b>' + E(x.by) + '</b> · v' + E(x.ver) + ' · ' + dev + '</div>'; }).join('') || '<div style="color:var(--t3)">Nothing logged yet.</div>'; }
      $i('dlog-b').innerHTML = q + '<div id="dlog-l"></div>'; $i('dlog-q').oninput = function () { draw(this.value); }; draw('');
    }).catch(function (e) { $i('dlog-b').textContent = 'Could not read the log: ' + (e.message || e); });
  };
  try { TWUI.ensure('tw-dck-mc', function () { var l = document.querySelector('#p-master-controls .tw-mc-links'); if (l && !l.querySelector('.tw-dck-m')) l.insertAdjacentHTML('afterbegin', '<button class="tw-mc-l tw-dck-m" onclick="twDataCheck()"><span>🔎</span>Data check</button>'); }); } catch (e) {}
})();
