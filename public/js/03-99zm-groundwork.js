/* ═══════════════════════════════════════════════════════════════════════
   10.0 step 0 — groundwork for the clean-up
   • Trip Register: filled by hand only (automatic trips switched off unless
     the Master turns them on) and only for the vessels the Master ticks.
   • A cloud restore point is made automatically the first time a new
     version opens (Master or admin), before anything else is saved.
   • Errors on any phone or computer are sent to the Master as problem
     reports by themselves (no need for anyone to press “Report”).
   • Record links: crew, vendors, vehicles, drivers and POs are linked by
     their record, not just by a typed name. The Master reviews the matches;
     a restore point is made first; nothing uncertain is changed.
   • One list of agents, charterers, clients and client ships, used as pick
     lists while typing (Trip Register, port calls, daily report).
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function L(k) { return (window.DB && Array.isArray(DB[k]) ? DB[k] : []).filter(Boolean); }
  function cfg() { DB.masterConfig = DB.masterConfig || {}; return DB.masterConfig; }
  function RU() { var c = cfg(); if (!c.rules || typeof c.rules !== 'object') c.rules = {}; return c.rules; }
  function master() { return !!(window.CU && CU.role === 'master'); }
  function boss() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin')); }
  function nid() { return typeof uid === 'function' ? uid() : '_' + Math.random().toString(36).slice(2, 11); }
  function push(cols) { try { saveDB(); } catch (e) {} try { TWSync.syncNow(cols); } catch (e) {} }
  function au(t) { try { audit(t, 'var(--accent)'); } catch (e) {} }
  function N(s) { return String(s || '').toUpperCase().replace(/\b(M\.?\s?V|M\.?\s?T|MV|MT|DV|TUG|M\/S|MESSRS)\b\.?/g, ' ').replace(/\b(PVT|PRIVATE|LTD|LIMITED|LLP|AND|CO|COMPANY|SHIPPING|AGENCY|AGENCIES|SERVICES|MARINE|LOGISTICS)\b\.?/g, ' ').replace(/[^A-Z0-9]+/g, ' ').trim(); }
  function NN(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim(); }

  /* ═════════ Trip Register: manual, chosen vessels ═════════ */
  window.twAutoTrips = function () { return RU().autoTrips === true; };
  window.twTripVessels = function () { var a = RU().tripVessels; return Array.isArray(a) && a.length ? a : null; };
  window.twMcTripV = function (id, on) { var a = (RU().tripVessels || []).slice(); var i = a.indexOf(id); if (on && i < 0) a.push(id); if (!on && i >= 0) a.splice(i, 1); RU().tripVessels = a; push(['masterConfig']); au('🧾 Trip Register vessels: ' + (a.length ? a.map(function (x) { return (L('vessels').filter(function (v) { return v.id === x; })[0] || {}).name || x; }).join(', ') : 'all')); toast('Saved', 'var(--ok)'); };

  setInterval(function () { if (!window.DB) return; document.body.classList.toggle('tw-autotrips', window.twAutoTrips()); }, 1500);

  /* Trip diesel: a manual trip can fetch the diesel used from the fuel log.
     1) litres saved on the trip win (typed, or fetched earlier);
     2) the fuel-log entry with the same vessel name (as before);
     3) otherwise by time: fuel-log jobs whose engine running periods fall inside the trip’s start–end,
        shared by the minutes that overlap; or the day’s diesel shared by running minutes. */
  function mm(x) { var m = String(x || '').match(/^(\d{1,2})[:.]?(\d{2})$/); return m ? +m[1] * 60 + +m[2] : null; }
  function ov(a1, a2, b1, b2) { if (a2 < a1) a2 += 1440; if (b2 < b1) b2 += 1440; return Math.max(0, Math.min(a2, b2) - Math.max(a1, b1)); }
  function rateFor(vid, date) {
    try { var C = window.TWFuelCore, R = C.costs(DB.hsd || {}, DB.bunkerReceipts || [], L('vessels'), (cfg().fuelCost) || {}, date, date); var p = (R.per || []).filter(function (x) { return x.vid === vid; })[0]; return p ? p.rate : null; } catch (e) { return null; }
  }
  window.twTripFuelPlus = function (t, r) {
    if (t && t.diesel != null && t.diesel !== '' && !isNaN(+t.diesel)) {
      var rt = r && r.rate != null ? r.rate : rateFor(t.vid, t.date), Ls = +t.diesel;
      return { how: 'saved', litres: Ls, note: /^fuel log/.test(t.dieselHow || '') ? t.dieselHow : 'entered on the trip', cost: rt ? Ls * rt : null, rate: rt, meHrs: r && r.meHrs };
    }
    if (r && r.litres != null) return r;
    var s = mm(t && t.start), e = mm(t && t.end); if (s == null || e == null || !t.vid || !t.date) return r;
    var D = (DB.hsd || {})[t.date + '_' + t.vid]; if (!D) return r;
    var C = window.TWFuelCore, Lsum = 0, used = 0, runAll = 0, runIn = 0;
    (D.trips || []).filter(Boolean).forEach(function (tt) {
      var P = ((tt.me && tt.me.periods) || []).filter(function (p) { return mm(p.s) != null && mm(p.e) != null; });
      if (!P.length && tt.me && mm(tt.me.st) != null && mm(tt.me.sp) != null) P = [{ s: tt.me.st, e: tt.me.sp }];
      var tot = 0, inn = 0; P.forEach(function (p) { var a = mm(p.s), b = mm(p.e); tot += (b < a ? b + 1440 : b) - a; inn += ov(a, b, s, e); });
      runAll += tot; runIn += inn;
      var lt = 0; try { lt = C && C.tripLitres ? C.tripLitres(tt) : 0; } catch (x) {}
      if (tot && inn && lt) { Lsum += lt * inn / tot; used++; }
    });
    var how = 'time', note = '';
    if (used) note = 'fuel-log engine running ' + Math.round(runIn) + ' min inside ' + t.start + '–' + t.end;
    else {
      var dayUsed = +(((D.hsd || {}).cons) || 0) || ((D.trips || []).reduce(function (a, tt) { try { return a + (C.tripLitres(tt) || 0); } catch (x) { return a; } }, 0));
      if (!dayUsed || !runAll || !runIn) return r;
      Lsum = dayUsed * runIn / runAll; how = 'share'; note = 'share of the day’s diesel by engine running time ' + t.start + '–' + t.end;
    }
    var rt2 = rateFor(t.vid, t.date);
    return { how: how, note: note, litres: Lsum, cost: rt2 ? Lsum * rt2 : null, rate: rt2 };
  };

  /* ═════════ P0.1 restore point when a new version first opens ═════════ */
  setTimeout(function rp() {
    if (!window.CU || !window.DB || typeof twCreateCloudRestorePoint !== 'function') return setTimeout(rp, 4000);
    if (!boss()) return; var v = window.TW_APP_VERSION || ''; if (!v || cfg().lastVerBackup === v) return;
    if (typeof FB_READY !== 'undefined' && !FB_READY) return setTimeout(rp, 5000);
    twCreateCloudRestorePoint('Before version ' + v).then(function (ok) { if (!ok) return; cfg().lastVerBackup = v; push(['masterConfig']); au('💾 Restore point made before version ' + v); }).catch(function () {});
  }, 6000);

  /* ═════════ P0.2 errors are reported by themselves ═════════ */
  var sent = {}, nSent = 0;
  setInterval(function () {
    if (!window.CU || !window.DB || nSent >= 5) return;
    var ER = (window.__twErrs || []).filter(function (e) { return e && e.msg && !/Picture could not load|ResizeObserver|Script error\.?$|network|Failed to fetch|Load failed|permission|offline/i.test(e.msg); });
    ER.forEach(function (e) {
      var k = e.msg.slice(0, 120); if (sent[k] || nSent >= 5) return; sent[k] = 1; nSent++;
      var R = DB.problemReports = Array.isArray(DB.problemReports) ? DB.problemReports : [];
      if (R.some(function (r) { return r && r.auto && r.what === k && r.status !== 'Fixed' && String(r.at || '') > new Date(Date.now() - 864e5).toISOString(); })) return;
      R.push({ id: nid(), at: new Date().toISOString(), by: (CU.name || CU.username || ''), what: k, expect: '', auto: 1, status: 'Open', files: [], tech: ['Version: ' + (window.TW_APP_VERSION || '?'), 'Page: ' + String(e.page || '').replace('p-', ''), 'Where: ' + (e.src || ''), 'Stack: ' + (e.stack || '—'), 'Device: ' + navigator.userAgent.slice(0, 160)] });
      push(['problemReports']);
    });
  }, 20000);

  /* ═════════ P0.3 record links ═════════ */
  var LINKS = [
    ['crew', 'Crew', function (r) { return r.name; }],
    ['vendors', 'Vendors', function (r) { return r.name; }],
    ['vehicles', 'Vehicles', function (r) { return r.regNo || r.no || r.name; }],
    ['ownDrivers', 'Own drivers', function (r) { return r.name; }],
    ['purchaseOrders', 'Purchase orders', function (r) { return r.poNo || r.no; }]
  ];
  var DEFS = [
    ['salaries', 'Salaries', 'crewName', 'crewId', 'crew'], ['crewMovements', 'Crew movements', 'crewName', 'crewId', 'crew'],
    ['leaveRecords', 'Leave & relief', 'crewName', 'crewId', 'crew'], ['leaveRecords', 'Leave & relief (relief)', 'reliefName', 'reliefId', 'crew'],
    ['crewNOK', 'Next of kin', 'crewName', 'crewId', 'crew'], ['tripRegister', 'Trip Register (crew)', 'crewName', 'crewId', 'crew'],
    ['bunkerReceipts', 'Bunker receipts (supplier)', 'supplier', 'vendorId', 'vendors'], ['purchaseOrders', 'Purchase orders (supplier)', 'supplier', 'vendorId', 'vendors'],
    ['materials', 'Materials (supplier)', 'supplier', 'vendorId', 'vendors'], ['materials', 'Materials (PO)', 'po', 'poId', 'purchaseOrders'],
    ['bunkerReceipts', 'Bunker receipts (vehicle)', 'vehicle', 'vehicleId', 'vehicles'], ['bunkerReceipts', 'Bunker receipts (driver)', 'driver', 'driverId', 'ownDrivers'],
    ['visits', 'Visits (vehicle)', 'veh', 'vehicleId', 'vehicles'], ['visits', 'Visits (driver)', 'drv', 'driverId', 'ownDrivers']
  ];
  function index(col) {
    var nameOf = (LINKS.filter(function (x) { return x[0] === col; })[0] || [])[2] || function (r) { return r.name; }, m = {};
    L(col).forEach(function (r) { var k = NN(nameOf(r)); if (!k) return; (m[k] = m[k] || []).push(r); });
    return { m: m, nameOf: nameOf };
  }
  function plan() {
    var out = [];
    DEFS.forEach(function (d) {
      var I = index(d[4]), rows = L(d[0]), st = { def: d, exact: [], many: [], none: [], done: 0 };
      rows.forEach(function (r) {
        var nm = r[d[2]]; if (!nm || typeof nm !== 'string') return;
        if (r[d[3]] && L(d[4]).some(function (t) { return t.id === r[d[3]]; })) { st.done++; return; }
        var hit = I.m[NN(nm)] || [];
        if (d[0] === 'salaries' && hit.length !== 1 && r.crewIdx != null && DB.crew && DB.crew[r.crewIdx] && NN(DB.crew[r.crewIdx].name) === NN(nm)) hit = [DB.crew[r.crewIdx]];
        (hit.length === 1 ? st.exact : hit.length > 1 ? st.many : st.none).push({ r: r, nm: nm, hit: hit });
      });
      out.push(st);
    });
    return out;
  }
  window.twLinks = function () {
    if (!master()) return; var P = plan(), o = $i('tw-lk'); if (o) o.remove();
    var noId = L('crew').filter(function (c) { return !c.id; }).length + L('vendors').filter(function (c) { return !c.id; }).length + L('vehicles').filter(function (c) { return !c.id; }).length + L('ownDrivers').filter(function (c) { return !c.id; }).length;
    var tot = P.reduce(function (s, p) { return s + p.exact.length; }, 0);
    var m = document.createElement('div'); m.id = 'tw-lk'; m.className = 'overlay on'; m.style.zIndex = 10070;
    m.innerHTML = '<div class="modal" style="max-width:860px"><div class="modal-title">🔗 Record links</div><div class="modal-sub">Records that point to a crew member, vendor, vehicle, driver or PO only by a typed name get the real link added. Names stay as they are; nothing is deleted. Only exact, one-to-one matches are linked; the rest are listed for you to pick.</div>'
      + (noId ? '<div class="tw-lk-n">' + noId + ' crew / vendor / vehicle / driver records have no record number yet — they get one first.</div>' : '')
      + '<div style="max-height:52vh;overflow:auto"><table class="tw-lk-t"><tr><th>Where</th><th>Already linked</th><th>Will link</th><th>Pick yourself</th><th>No match</th></tr>' + P.map(function (p, i) { return '<tr><td><b>' + E(p.def[1]) + '</b> → ' + E((LINKS.filter(function (x) { return x[0] === p.def[4]; })[0] || [])[1]) + '</td><td>' + p.done + '</td><td><b>' + p.exact.length + '</b></td><td>' + (p.many.length ? '<a href="#" onclick="event.preventDefault();twLinksPick(' + i + ')">' + p.many.length + ' — pick</a>' : 0) + '</td><td>' + (p.none.length ? '<a href="#" onclick="event.preventDefault();twLinksPick(' + i + ',1)">' + p.none.length + ' — see</a>' : 0) + '</td></tr>'; }).join('') + '</table></div>'
      + '<div id="tw-lk-pick"></div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-lk\').remove()">Close</button><button class="btn btn-primary" onclick="twLinksGo()"' + (tot || noId || Object.keys(PICK).length ? '' : ' disabled') + '>💾 Make a restore point, then link ' + (tot + Object.keys(PICK).length) + '</button></div></div>';
    document.body.appendChild(m); window.__twLk = P;
  };
  var PICK = {};
  window.twLinksPick = function (i, none) {
    var p = (window.__twLk || [])[i], box = $i('tw-lk-pick'); if (!p || !box) return;
    var T = L(p.def[4]), I = index(p.def[4]), rows = none ? p.none : p.many;
    box.innerHTML = '<div class="tw-lk-n" style="margin-top:10px"><b>' + E(p.def[1]) + '</b> — ' + (none ? 'names with no match. Pick the right record, or leave blank.' : 'names that match more than one record. Pick the right one.') + '</div><div style="max-height:32vh;overflow:auto">' + rows.slice(0, 200).map(function (x, k) {
      var key = p.def[0] + '|' + p.def[3] + '|' + (x.r.id || k + ':' + x.nm), opts = (none ? T : x.hit);
      return '<div class="tw-lk-r"><span>' + E(x.nm) + (x.r.date || x.r.month ? ' <small>' + E(x.r.date || x.r.month) + '</small>' : '') + '</span><select class="fi" onchange="twLinksSet(\'' + E(key) + '\',this.value)"><option value="">— leave as it is —</option>' + opts.map(function (t) { return '<option value="' + E(t.id || '') + '"' + (PICK[key] && PICK[key].id === t.id ? ' selected' : '') + '>' + E(I.nameOf(t)) + (t.vessel ? ' · ' + E((L('vessels').filter(function (v) { return v.id === t.vessel; })[0] || {}).name || '') : '') + (t.role ? ' · ' + E(t.role) : '') + '</option>'; }).join('') + '</select></div>';
    }).join('') + '</div>';
    rows.forEach(function (x, k) { x.key = p.def[0] + '|' + p.def[3] + '|' + (x.r.id || k + ':' + x.nm); });
    window.__twLkRows = (window.__twLkRows || {}); rows.forEach(function (x) { window.__twLkRows[x.key] = x; });
  };
  window.twLinksSet = function (key, id) { var x = (window.__twLkRows || {})[key]; if (!id) { delete PICK[key]; return; } PICK[key] = { x: x, id: id, f: key.split('|')[1] }; };
  window.twLinksGo = function () {
    var P = window.__twLk || plan(), go = function () {
      var n = 0, cols = {};
      ['crew', 'vendors', 'vehicles', 'ownDrivers'].forEach(function (c) { L(c).forEach(function (r) { if (!r.id) { r.id = nid(); n++; cols[c] = 1; } }); });
      P = plan();
      P.forEach(function (p) { p.exact.forEach(function (x) { if (!x.hit[0].id) return; x.r[p.def[3]] = x.hit[0].id; n++; cols[p.def[0]] = 1; }); });
      Object.keys(PICK).forEach(function (k) { var q = PICK[k]; if (q.x && q.x.r) { q.x.r[q.f] = q.id; n++; cols[k.split('|')[0]] = 1; } });
      PICK = {}; cfg().linksOn = 1; cols.masterConfig = 1;
      push(Object.keys(cols)); au('🔗 Record links added: ' + n); toast('🔗 ' + n + ' links added', 'var(--ok)'); twLinks();
    };
    if (typeof twCreateCloudRestorePoint === 'function') { toast('💾 Making a restore point…', 'var(--accent)'); twCreateCloudRestorePoint('Before record links').then(function (ok) { if (ok === false && !confirm('The restore point could not be made (offline?). Link anyway?')) return; go(); }, function () { if (confirm('The restore point could not be made. Link anyway?')) go(); }); }
    else go();
  };
  /* new records get their link as they come in (exact one-to-one matches only), once the Master has run it */
  setInterval(function () {
    if (!window.DB || !cfg().linksOn || !boss()) return; var cols = {};
    plan().forEach(function (p) { p.exact.forEach(function (x) { if (x.hit[0].id && !x.r[p.def[3]]) { x.r[p.def[3]] = x.hit[0].id; cols[p.def[0]] = 1; } }); });
    if (Object.keys(cols).length) push(Object.keys(cols));
  }, 90000);
  window.twCrewById = function (id) { return L('crew').filter(function (c) { return c.id === id; })[0] || null; };

  /* ═════════ P0.4 Agents & clients ═════════ */
  var TYPES = [['agent', '🧑‍💼 Agent'], ['charterer', '🤝 Charterer'], ['ship', '🚢 Client ship'], ['client', '🏢 Client']];
  function CL() { if (!Array.isArray(DB.clients)) DB.clients = (DB.clients && typeof DB.clients === 'object' ? Object.keys(DB.clients).map(function (q) { return DB.clients[q]; }).filter(Boolean) : []); return DB.clients.filter(Boolean); }
  function harvest() {
    var seen = {};
    var add = function (name, type, src) { if (!name || typeof name !== 'string') return; var n = NN(name); if (n.length < 2 || /^(NA|NIL|NONE|SELF|OWN|SAME)$/.test(n)) return; var k = type + '|' + n; (seen[k] = seen[k] || { name: name.trim().toUpperCase(), type: type, n: 0, src: {} }).n++; seen[k].src[src] = 1; };
    L('tripRegister').forEach(function (t) { add(t.agent, 'agent', 'Trip Register'); add(t.agent2, 'agent', 'Trip Register'); [t.ship, t.ship1, t.ship2].forEach(function (s) { if (s && !/⇄/.test(s)) add(s, 'ship', 'Trip Register'); }); });
    L('portCalls').forEach(function (r) { add(r.agent, 'agent', 'Port calls'); add(r.charterer, 'charterer', 'Port calls'); });
    L('vtmsLog').forEach(function (r) { add(r.agent, 'agent', 'VTMS'); });
    L('docSubmissions').forEach(function (r) { add(r.agent, 'agent', 'Document submissions'); });
    L('voyages').forEach(function (r) { add(r.charter, 'charterer', 'Voyages'); });
    L('vesselPOs').forEach(function (r) { add(r.charter, 'charterer', 'Charter POs'); });
    L('towClients').forEach(function (r) { add(r.name || r.client, 'client', 'Tow clients'); });
    L('dailyReports').forEach(function (r) { add(r.agent, 'agent', 'Daily reports'); });
    return Object.keys(seen).map(function (k) { return seen[k]; });
  }
  function lev(a, b) { if (Math.abs(a.length - b.length) > 2) return 9; var d = []; for (var i = 0; i <= a.length; i++) { d[i] = [i]; } for (var j = 0; j <= b.length; j++) d[0][j] = j; for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }
  function known(name, type) { var n = N(name); return CL().filter(function (c) { return c.type === type && (N(c.name) === n || (c.aliases || []).some(function (a) { return N(a) === n; })); })[0]; }
  function groupsNew() {
    var H = harvest().filter(function (h) { return !known(h.name, h.type); }), G = [];
    H.sort(function (a, b) { return b.n - a.n; }).forEach(function (h) {
      var k = N(h.name) || NN(h.name), g = G.filter(function (g) { return g.type === h.type && (g.k === k || (k.length > 5 && g.k.length > 5 && (lev(g.k, k) <= 2 || g.k.indexOf(k) === 0 || k.indexOf(g.k) === 0))); })[0];
      if (g) g.items.push(h); else G.push({ type: h.type, k: k, items: [h] });
    });
    return G;
  }
  window.twClients = function (tab) {
    if (!boss()) return; var o = $i('tw-cl'); if (o) o.remove(); tab = tab || (CL().length ? 'list' : 'new');
    var G = groupsNew(), C = CL().slice().sort(function (a, b) { return a.type === b.type ? a.name.localeCompare(b.name) : a.type.localeCompare(b.type); });
    var m = document.createElement('div'); m.id = 'tw-cl'; m.className = 'overlay on'; m.style.zIndex = 10070;
    var ty = function (t) { return (TYPES.filter(function (x) { return x[0] === t; })[0] || [0, t])[1]; };
    m.innerHTML = '<div class="modal" style="max-width:880px"><div class="modal-title">👥 Agents, charterers & clients</div><div class="modal-sub">One list, used as pick lists in the Trip Register, port calls and the daily report. You can always type a new name too. Old entries are not changed — spellings you merge are remembered as the same name.</div>'
      + '<div style="display:flex;gap:6px;margin-bottom:10px"><button class="btn btn-sm ' + (tab === 'list' ? 'btn-primary' : 'btn-outline') + '" onclick="twClients(\'list\')">The list (' + C.length + ')</button><button class="btn btn-sm ' + (tab === 'new' ? 'btn-primary' : 'btn-outline') + '" onclick="twClients(\'new\')">Names found in your records (' + G.length + ')</button></div>'
      + (tab === 'new' ? (G.length ? '<div class="tw-lk-n">Each group is one name as typed in different ways. Tick the groups to add, choose the spelling to keep, and the type.</div><div style="max-height:50vh;overflow:auto">' + G.map(function (g, i) { var best = g.items[0]; return '<div class="tw-cl-g"><label><input type="checkbox" data-g="' + i + '" checked></label><div style="flex:1;min-width:0"><input class="fi" data-gn="' + i + '" value="' + E(best.name) + '" style="font-weight:700"><div class="tw-cl-s">' + g.items.map(function (h) { return E(h.name) + ' <small>×' + h.n + ' · ' + E(Object.keys(h.src).join(', ')) + '</small>'; }).join(' · ') + '</div></div><select class="fi" data-gt="' + i + '" style="width:auto">' + TYPES.map(function (t) { return '<option value="' + t[0] + '"' + (t[0] === g.type ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></div>'; }).join('') + '</div>' : '<div class="tw-lk-n">Every name in your records is already in the list ✓</div>')
        : '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px"><input class="fi" id="cl-new" placeholder="Add a name" style="flex:1;min-width:180px"><select class="fi" id="cl-newt" style="width:auto">' + TYPES.map(function (t) { return '<option value="' + t[0] + '">' + t[1] + '</option>'; }).join('') + '</select><input class="fi" id="cl-newp" placeholder="Phone (optional)" style="width:160px"><button class="btn btn-outline btn-sm" onclick="twClientAdd()">＋ Add</button></div><div style="max-height:50vh;overflow:auto">' + (C.length ? C.map(function (c) { return '<div class="tw-cl-g"><div style="flex:1;min-width:0"><b>' + E(c.name) + '</b> <span class="tw-cl-s">' + ty(c.type) + (c.phone ? ' · ' + E(c.phone) : '') + ((c.aliases || []).length ? ' · also written: ' + E(c.aliases.join(', ')) : '') + '</span></div><button class="btn btn-ghost btn-sm" onclick="twClientEdit(\'' + E(c.id) + '\')">Edit</button></div>'; }).join('') : '<div class="tw-lk-n">The list is empty — start with “Names found in your records”.</div>') + '</div>')
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-cl\').remove()">Close</button>' + (tab === 'new' && G.length ? '<button class="btn btn-primary" onclick="twClientsAddGroups()">＋ Add the ticked ones</button>' : '') + '</div></div>';
    document.body.appendChild(m); window.__twClG = G;
  };
  window.twClientsAddGroups = function () {
    var G = window.__twClG || [], n = 0; if (!Array.isArray(DB.clients)) DB.clients = (DB.clients && typeof DB.clients === 'object' ? Object.keys(DB.clients).map(function (q) { return DB.clients[q]; }).filter(Boolean) : []);
    [].forEach.call(document.querySelectorAll('#tw-cl [data-g]'), function (c) {
      if (!c.checked) return; var i = +c.getAttribute('data-g'), g = G[i]; if (!g) return;
      var name = String((document.querySelector('#tw-cl [data-gn="' + i + '"]') || {}).value || '').trim().toUpperCase(), type = (document.querySelector('#tw-cl [data-gt="' + i + '"]') || {}).value || g.type; if (!name) return;
      var ex = known(name, type), al = g.items.map(function (h) { return h.name; }).filter(function (a) { return N(a) !== N(name) || a !== name; });
      if (ex) { ex.aliases = (ex.aliases || []).concat(al.filter(function (a) { return (ex.aliases || []).indexOf(a) < 0 && a !== ex.name; })); }
      else DB.clients.push({ id: nid(), name: name, type: type, aliases: al.filter(function (a) { return a !== name; }), at: Date.now(), by: (window.CU && CU.name) || '' });
      n++;
    });
    push(['clients']); au('👥 ' + n + ' names added to Agents & clients'); toast('👥 ' + n + ' added', 'var(--ok)'); twClients('list');
  };
  window.twClientAdd = function () { var n = String(($i('cl-new') || {}).value || '').trim().toUpperCase(), t = ($i('cl-newt') || {}).value; if (!n) return; if (known(n, t)) return uiAlert(n + ' is already in the list.'); if (!Array.isArray(DB.clients)) DB.clients = (DB.clients && typeof DB.clients === 'object' ? Object.keys(DB.clients).map(function (q) { return DB.clients[q]; }).filter(Boolean) : []); DB.clients.push({ id: nid(), name: n, type: t, phone: String(($i('cl-newp') || {}).value || '').trim(), aliases: [], at: Date.now(), by: (window.CU && CU.name) || '' }); push(['clients']); twClients('list'); };
  window.twClientEdit = function (id) {
    var c = CL().filter(function (x) { return x.id === id; })[0]; if (!c) return;
    var nm = prompt('Name (empty = remove from the list):', c.name); if (nm === null) return; nm = nm.trim().toUpperCase();
    if (!nm) { DB.clients = CL().filter(function (x) { return x.id !== id; }); }
    else { if (nm !== c.name) { c.aliases = (c.aliases || []).concat([c.name]); c.name = nm; } var ph = prompt('Phone (optional):', c.phone || ''); if (ph !== null) c.phone = ph.trim(); }
    push(['clients']); twClients('list');
  };
  /* TR3 · pick lists while typing */
  var FIELDS = { 'tr-agent': 'agent', 'tr-agent2': 'agent', 'tr-ship': 'ship', 'tr-ship1': 'ship', 'tr-ship2': 'ship', 'pc-agent': 'agent', 'pc-charterer': 'charterer', 'dr-agent': 'agent', 'nom-agent': 'agent', 'nom-ship': 'ship', 'nom-ship2': 'ship' };
  setInterval(function () {
    if (!window.DB || !CL().length) return;
    Object.keys(FIELDS).forEach(function (id) {
      var el = $i(id); if (!el || el.dataset.clDone) return; el.dataset.clDone = 1;
      var t = FIELDS[id], names = CL().filter(function (c) { return c.type === t || (t === 'agent' && c.type === 'client') || (t === 'charterer' && c.type === 'client'); }).map(function (c) { return c.name; });
      var dl = el.getAttribute('list') && $i(el.getAttribute('list'));
      if (!dl) { dl = document.createElement('datalist'); dl.id = 'tw-cl-' + id; el.parentNode.appendChild(dl); el.setAttribute('list', dl.id); }
      var have = {}; [].forEach.call(dl.options, function (o) { have[NN(o.value)] = 1; });
      names.forEach(function (n) { if (!have[NN(n)]) { var o = document.createElement('option'); o.value = n; dl.insertBefore(o, dl.firstChild); have[NN(n)] = 1; } });
      el.addEventListener('change', function () { var k = known(el.value, t); if (k && k.name !== el.value.trim().toUpperCase() && (k.aliases || []).some(function (a) { return N(a) === N(el.value); })) { el.value = k.name; el.dispatchEvent(new Event('input', { bubbles: true })); } });
    });
  }, 900);
  window.twClientList = function (type) { return CL().filter(function (c) { return !type || c.type === type; }); };

  /* ═════════ Master controls: a card for all of this ═════════ */
  (function () { var t = setInterval(function () { if (typeof window.twRenderMasterControls !== 'function') return; clearInterval(t); var o = window.twRenderMasterControls; if (o.__gw) return;
    var w = function () { var r = o.apply(this, arguments); try { card(); } catch (e) { console.warn('mc groundwork', e); } return r; }; w.__gw = 1; window.twRenderMasterControls = w; try { PAGE_HOOKS['master-controls'] = 'twRenderMasterControls'; } catch (e) {} }, 700); })();
  function card() {
    var g = document.querySelector('#p-master-controls .tw-mc-grid'); if (!g || !master()) return;
    var tv = window.twTripVessels() || [], V = L('vessels');
    g.insertAdjacentHTML('afterbegin', '<div class="data-card tw-mc"><h3>🧾 Trip Register</h3><p>Filled by hand. Only the ticked vessels appear in it (none ticked = all vessels). Old trips of other vessels are kept.</p>'
      + '<div class="tw-mc-vs">' + V.map(function (v) { return '<label><input type="checkbox"' + (tv.indexOf(v.id) >= 0 ? ' checked' : '') + ' onchange="twMcTripV(\'' + E(v.id) + '\',this.checked)"> ' + E(v.name) + '</label>'; }).join('') + '</div>'
      + '<label class="tw-mc-sw"><input type="checkbox"' + (window.twAutoTrips() ? ' checked' : '') + ' onchange="twMcRule(\'autoTrips\',this.checked)"> Create and fill trips automatically from the daily report, Quick day and the fuel log <small>(off = by hand only)</small></label></div>'
      + '<div class="data-card tw-mc"><h3>🔗 Data that belongs together</h3><p>Link records properly and keep one list of names.</p><div class="tw-mc-links" style="grid-template-columns:1fr"><button class="tw-mc-l" onclick="twLinks()"><span>🔗</span>Record links — crew, vendors, vehicles, drivers, POs</button><button class="tw-mc-l" onclick="twClients()"><span>👥</span>Agents, charterers & clients (' + CL().length + ')</button>' + (typeof openBackupManager === 'function' ? '<button class="tw-mc-l" onclick="openBackupManager()"><span>💾</span>Restore points' + (cfg().lastVerBackup ? ' — last made before ' + E(cfg().lastVerBackup) : '') + '</button>' : '') + '<button class="tw-mc-l" onclick="twSyncActivity()"><span>📡</span>Sync activity — what changes in the cloud right now</button><button class="tw-mc-l" onclick="go(\'health\')"><span>🐞</span>Problem reports (' + L('problemReports').filter(function (r) { return r.status !== 'Fixed'; }).length + ' open)</button></div></div>');
  }
  window.twSyncActivity = function () {
    var A = window.__twSyncAct || {}, now = Date.now(), rows = Object.keys(A).map(function (k) { return [k, A[k].filter(function (t) { return now - t < 120000; }).length]; }).filter(function (r) { return r[1]; }).sort(function (a, b) { return b[1] - a[1]; });
    var pg = (document.querySelector('.page.on') || {}).id || '', deps = window.twPageDeps ? (twPageDeps('trip-register') || []) : [];
    var o = $i('tw-sa'); if (o) o.remove(); var m = document.createElement('div'); m.id = 'tw-sa'; m.className = 'overlay on'; m.style.zIndex = 10075;
    m.innerHTML = '<div class="modal" style="max-width:560px"><div class="modal-title">📡 Sync activity (last 2 minutes)</div><div class="modal-sub">Lists that arrived changed from the cloud. A list changing every few seconds means some device keeps re-saving it — that is what makes pages blink. Pages now redraw only when one of their own lists changes.</div>'
      + (rows.length ? '<table class="tw-lk-t"><tr><th>List</th><th>Changes</th></tr>' + rows.map(function (r) { return '<tr><td>' + E(r[0]) + '</td><td><b style="color:' + (r[1] >= 20 ? '#b91c1c' : r[1] >= 6 ? '#b45309' : 'inherit') + '">' + r[1] + '</b></td></tr>'; }).join('') + '</table>' : '<div class="tw-lk-n">Nothing changed in the last 2 minutes ✓</div>')
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-sa\').remove()">Close</button><button class="btn btn-outline" onclick="twSyncActivity()">↻ Refresh</button></div></div>';
    document.body.appendChild(m);
  };
  var st = document.createElement('style');
  st.textContent = 'body:not(.tw-autotrips) label:has(#dr-totrip){display:none!important}.tw-lk-t{width:100%;border-collapse:collapse;font-size:13px}.tw-lk-t th,.tw-lk-t td{border-bottom:1px solid var(--b1);padding:7px 8px;text-align:left}.tw-lk-t th{font-size:11.5px;color:var(--t3)}'
    + '.tw-lk-n{font-size:12.5px;color:var(--t2);background:var(--s2,#f1f5f9);border-radius:8px;padding:8px 10px;margin-bottom:8px}.tw-lk-r{display:flex;gap:8px;align-items:center;border-top:1px solid var(--b1);padding:5px 0;font-size:13px}.tw-lk-r span{flex:1;min-width:0}.tw-lk-r select{width:auto;max-width:55%}'
    + '.tw-cl-g{display:flex;gap:8px;align-items:center;border-top:1px solid var(--b1);padding:7px 0}.tw-cl-s{font-size:11.5px;color:var(--t3)}'
    + '.tw-mc-vs{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:4px 10px;font-size:13px;margin:8px 0}.tw-mc-vs label,.tw-mc-sw{display:flex;gap:6px;align-items:center;min-height:32px}.tw-mc-sw{font-size:13px;border-top:1px solid var(--b1);padding-top:8px;margin-top:6px}.tw-mc-sw small{color:var(--t3)}';
  document.head.appendChild(st);
})();
