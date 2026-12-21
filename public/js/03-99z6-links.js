/* ═══════════════════════════════════════════════════════════════════════
   9.98.3 — suggestions everywhere · diesel between own tugs
   1  Suggestions in every name-type box (agent, port, master, surveyor,
      rank, bank, make / model, authority, client, purpose, item …):
      taken from what is already in TugWatch for that kind of field, plus
      everything anyone has typed in that box before (shared by all users)
   2  L11 · HSD given to one of our own tugs is added to that tug’s
      “received” automatically — when either tug’s log is saved — so its
      stock tallies too (only when it is clearly missing there)
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function n(x) { var v = parseFloat(String(x == null ? '' : x).replace(/,/g, '')); return isNaN(v) ? 0 : v; }
  function me() { return (window.CU && (CU.name || CU.username)) || ''; }

  /* ═════════════ 1 · suggestions ═════════════ */
  var NO = /search|password|passcode|username|login id|e-?mail|phone|mobile|whatsapp|account no|account number|ifsc|aadh|\bpan\b|gstin|gst no|otp|url|link|amount|qty|quantity|rate\b|₹|%|\bdate\b|time\b|hours|litres|weight|\bno\.?\s*\*?$|number|imo|mmsi|year|latitude|longitude|e\.g\. fleet|tag e\.g|task description|e\.g\. high|tug 1 standing|folder name|template name|format name|portal name|full display name|admin display name|company registered name|company name \*|trade name|nok full name|^full name|location name \*|port \/ station name|reading|meter|counter|capacity|consumption|speed|draft|draught|power|\bhp\b|\bbp\b|\bloa\b|tonnage|\bgt\b|\bnt\b|dwt|serial|sr\.? no|vhf|channel|frequency/i;
  var TYPES = [
    ['agent', /agent|representative/i],
    ['master', /\bmaster\b|captain|conducted by/i],
    ['surveyor', /surveyor/i],
    ['person', /assigned to|received by|done by|fitted by|pilot name|contact person|officer|technician|name 1|name \(as printed\)|attn|driver|in charge/i],
    ['rank', /rank|designation|\brole\b/i],
    ['bank', /bank/i],
    ['client', /client|customer|charterer|buyer|\bparty\b|consignee|charter party/i],
    ['authority', /authority|issued by|issuing|applied to|insurer|submitted to|\boffice\b|conservator|harbour master|customs station/i],
    ['ship', /ship assisted|vessel assisted|mv \/ mt|vessel name \(as printed\)|served on vessel|mother|\bship\b|vessel 1|vessel 2|vessel served/i],
    ['port', /\bport\b|location|place|berth|anchorage|jetty|deliver at|position|destination|station|stationed/i],
    ['city', /city|branch/i],
    ['purpose', /purpose|\bjob\b|cargo|\btow\b|scope|subject/i],
    ['make', /make|model|brand|builder|shipyard|grade/i],
    ['item', /item|material|equipment|spare|part\b/i],
    ['route', /route/i],
    ['reason', /reason/i]
  ];
  var PROP = { agent: /^(agent\d?|agentName|portAgent|portAgentName|shoreAgent)$/i, port: /^(port|location|loc|place|berth|jetty|fromPort|toPort|destination|station|portName)$/i, ship: /^(ship\d?|assisted|shipAssisted|vesselAssisted|mv|mvName)$/i,
    client: /^(client|clientName|customer|customerName|charterer|buyer|party|consignee|billTo)$/i, authority: /^(authority|issuedBy|appliedTo|insurer|issuer|issuingAuthority|submittedTo|office)$/i, purpose: /^(purpose|job|cargo|jobPurpose)$/i,
    make: /^(make|model|brand|builder|grade|oilGrade)$/i, bank: /^(bank|bankName)$/i, rank: /^(rank|role|designation)$/i, surveyor: /^surveyor$/i, person: /^(assignedTo|receivedBy|recvBy|doneBy|pilot|pilotName|officer|driverName|contactPerson)$/i,
    city: /^(city|homeStation|branch)$/i, item: /^(itemName|item|mat|material)$/i, master: /^(master|masterName|captain)$/i };
  var RANKS = ['Master', 'Chief Officer', '2nd Officer', 'Chief Engineer', '2nd Engineer', '3rd Engineer', 'Engine Driver', 'Serang', 'Tindal', 'Bosun', 'AB', 'OS', 'Oiler', 'Wiper', 'Fitter', 'Greaser', 'Cook', 'GP Rating', 'Deck Cadet', 'Engine Cadet', 'Watchman', 'Manager', 'Accountant', 'Operations Executive', 'Office Assistant'];
  var BANKS = ['State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 'Kotak Mahindra Bank', 'Bank of Baroda', 'Punjab National Bank', 'Canara Bank', 'Union Bank of India', 'Bank of India', 'IDBI Bank', 'Indian Bank', 'Central Bank of India', 'Yes Bank', 'IndusInd Bank', 'Federal Bank', 'IDFC First Bank', 'Indian Overseas Bank', 'UCO Bank', 'Bank of Maharashtra', 'RBL Bank', 'South Indian Bank', 'Karnataka Bank', 'The Saurashtra Gramin Bank', 'Gujarat State Co-operative Bank'];
  var AUTH = ['DG Shipping', 'MMD Mumbai', 'MMD Kandla', 'MMD Jamnagar', 'MMD Porbandar', 'Indian Register of Shipping (IRS)', 'Customs', 'Deendayal Port Authority (Kandla)', 'Gujarat Maritime Board (GMB)', 'Mumbai Port Authority', 'JNPA', 'Immigration', 'Port Health Officer', 'Indian Coast Guard', 'VTMS', 'Mercantile Marine Department', 'Shipping Master', 'Fisheries Department', 'Pollution Control Board'];
  var PORTS = ['KANDLA', 'MUNDRA', 'TUNA TEKRA', 'NAVLAKHI', 'BEDI', 'ROZI', 'SIKKA', 'VADINAR', 'SALAYA', 'OKHA', 'PORBANDAR', 'VERAVAL', 'PIPAVAV', 'JAFRABAD', 'BHAVNAGAR', 'ALANG', 'DAHEJ', 'HAZIRA', 'MAGDALLA', 'DAMAN', 'MUMBAI', 'JNPT', 'DHARAMTAR', 'GOA', 'MANGALORE', 'KOCHI', 'TUTICORIN', 'CHENNAI', 'VIZAG', 'PARADIP', 'HALDIA', 'KOLKATA', 'INNER ANCHORAGE', 'OUTER ANCHORAGE'];

  function labelOf(t) { var fg = t.closest('.fg,.form-group'); var lab = fg && fg.querySelector('label,.fl'); var s = (lab ? lab.textContent : '') || ''; if (!s) { var p = t.closest('label'); if (p) s = p.textContent; } return (s || t.placeholder || t.name || t.id || '').replace(/\s+/g, ' ').trim(); }
  function typeOf(lab) { for (var i = 0; i < TYPES.length; i++) if (TYPES[i][1].test(lab)) return TYPES[i][0]; return null; }
  function lkey(lab) { return 'L:' + lab.toLowerCase().replace(/\*|\(.*?\)/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40); }
  function mem() { if (!DB.fieldMemory || typeof DB.fieldMemory !== 'object' || Array.isArray(DB.fieldMemory)) DB.fieldMemory = {}; return DB.fieldMemory; }
  function looksId(s) { return /^[a-z0-9_-]{9,}$/.test(s) && /\d/.test(s) && !/\s/.test(s) && s === s.toLowerCase(); }
  var IDX = null, IDXT = 0;
  function index() {
    if (IDX && Date.now() - IDXT < 180000) return IDX;
    var out = {}, add = function (k, v) { v = String(v == null ? '' : v).trim(); if (v.length < 2 || v.length > 80 || looksId(v) || /^\d+([.,]\d+)?$/.test(v) || /^\d{4}-\d\d-\d\d/.test(v)) return; (out[k] = out[k] || {})[v] = (out[k][v] || 0) + 1; }, seen = 0;
    var vids = {}; (DB.vessels || []).forEach(function (v) { if (v) vids[v.id] = 1; });
    Object.keys(DB).forEach(function (k) {
      var A = DB[k]; if (!Array.isArray(A) || k === 'auditLog' || k === 'fieldMemory') return;
      for (var i = 0; i < A.length && seen < 40000; i++) { var r = A[i]; if (!r || typeof r !== 'object') continue; seen++;
        for (var p in r) { if (!Object.prototype.hasOwnProperty.call(r, p)) continue; var v = r[p]; if (typeof v !== 'string' || vids[v]) continue; for (var t in PROP) if (PROP[t].test(p)) { add(t, v); break; } } }
    });
    (DB.crew || []).forEach(function (c) { if (!c) return; if (/master|captain|serang|skipper/i.test(c.role || c.rank || '')) add('master', c.name); add('person', c.name); if (c.role) add('rank', c.role); });
    (DB.officeStaff || []).forEach(function (s) { if (s) { add('person', s.name); if (s.designation || s.role) add('rank', s.designation || s.role); } });
    (DB.towClients || []).forEach(function (c) { if (c) add('client', c.name); });
    var tl = DB.tripLists || {}; (tl.locations || []).forEach(function (x) { add('port', x); }); (tl.purposes || []).forEach(function (x) { add('purpose', x); });
    (DB.spares || []).forEach(function (s) { if (s) add('item', s.name || s.item || s.itemName); });
    IDX = out; IDXT = Date.now(); return out;
  }
  function values(type, key) {
    var M = mem(), I = index(), seen = {}, out = [], push = function (v) { v = String(v || '').trim(); var k = v.toUpperCase(); if (!v || seen[k]) return; seen[k] = 1; out.push(v); };
    [key, type].forEach(function (k) { (M[k] || []).slice().sort(function (a, b) { return (b.t || 0) - (a.t || 0); }).forEach(function (x) { push(x.v); }); });
    if (type) Object.keys(I[type] || {}).sort(function (a, b) { return I[type][b] - I[type][a]; }).forEach(push);
    if (type === 'rank') RANKS.forEach(push); if (type === 'bank') BANKS.forEach(push); if (type === 'authority') AUTH.forEach(push); if (type === 'port') PORTS.forEach(push);
    if (type === 'ship' || type === 'port') { var R = window.NautiqRoute; if (type === 'port' && R && R.ports) R.ports.forEach(function (p) { push(String(p.city || p.name).toUpperCase()); }); }
    return out.slice(0, 400);
  }
  function eligible(t) {
    if (!t || t.tagName !== 'INPUT' || (t.type && !/^(text|search)$/i.test(t.type)) || t.readOnly || t.disabled) return null;
    if (t.getAttribute('list') && !t.__twSg) return null;
    var lab = labelOf(t); if (!lab || NO.test(lab) || /^(id|q)$/i.test(t.id || '')) return null;
    return { lab: lab, type: typeOf(lab), key: lkey(lab) };
  }
  document.addEventListener('focusin', function (e) {
    var t = e.target; if (!window.DB) return; var f = eligible(t); if (!f) return;
    var vals; try { vals = values(f.type, f.key); } catch (x) { return; }
    if (!vals.length) return;
    var id = 'tw-sg-' + (f.type || f.key).replace(/[^a-z0-9]/gi, '_'), dl = $i(id); if (!dl) { dl = document.createElement('datalist'); dl.id = id; document.body.appendChild(dl); }
    dl.innerHTML = vals.map(function (v) { return '<option value="' + E(v) + '">'; }).join('');
    t.setAttribute('list', id); t.setAttribute('autocomplete', 'off'); t.__twSg = 1;
  }, true);
  document.addEventListener('change', function (e) {
    var t = e.target; if (!window.DB) return; var f = eligible(t); if (!f) return;
    var v = String(t.value || '').trim(); if (v.length < 2 || v.length > 80 || /^\d+([.,]\d+)?$/.test(v)) return;
    var M = mem(), now = Date.now();
    [f.type, f.key].filter(Boolean).forEach(function (k) { var A = M[k] = Array.isArray(M[k]) ? M[k] : []; var hit = A.filter(function (x) { return x && String(x.v).toUpperCase() === v.toUpperCase(); })[0]; if (hit) { hit.t = now; hit.n = (hit.n || 1) + 1; } else A.push({ v: v, t: now, n: 1 }); if (A.length > 200) { A.sort(function (a, b) { return b.t - a.t; }); A.length = 200; } });
    clearTimeout(window.__twSgT); window.__twSgT = setTimeout(function () { try { saveDB(); } catch (x) {} try { TWSync.syncNow(['fieldMemory']); } catch (x) {} }, 4000);
  }, true);
  window.twSuggest = { values: values, index: function () { IDX = null; return index(); } };

  /* ═════════════ 2 · L11 diesel received from our own tug ═════════════ */
  function tripCons(t) { var a = n((t.me || {}).cons) + n((t.dg || {}).cons); return a || n((t.hsd || {}).cons); }
  function vname(id) { var v = (DB.vessels || []).filter(function (x) { return x && x.id === id; })[0]; return v ? v.name : id; }
  function applyIn(quiet) {
    var X = (DB.fuelTransfers || []).filter(Boolean), own = {}, from = new Date(Date.now() - 75 * 864e5).toISOString().slice(0, 10), done = [];
    (DB.vessels || []).forEach(function (v) { if (v) own[v.id] = 1; });
    X.forEach(function (x) {
      if (x.appliedIn || !own[x.toVessel] || !x.date || x.date < from || !n(x.qty) || x.toVessel === x.fromVessel) return;
      var e = (DB.hsd || {})[x.date + '_' + x.toVessel]; if (!e || !Array.isArray(e.trips) || !e.trips.length) return; /* that tug has not sent this day’s log yet — try again when it does */
      var t = e.trips[0], h = t.hsd = t.hsd || {}, ids = Array.isArray(h.recvXfer) ? h.recvXfer : [];
      if (ids.indexOf(x.id) >= 0) { x.appliedIn = 'yes'; return; }
      var closed = h.close !== '' && h.close != null, gap = n(h.open) + n(h.recv) - tripCons(t) - n(h.out) - n(h.close), q = n(x.qty);
      var missing = !closed ? !n(h.recv) : Math.abs(gap + q) <= 5 || (!n(h.recv) && Math.abs(gap) > 5);
      if (!missing) { x.appliedIn = Math.abs(gap) <= 5 ? 'already' : 'check'; return; }
      h.recv = n(h.recv) + q; ids.push(x.id); h.recvXfer = ids;
      (t.edits = t.edits || []).push({ at: new Date().toLocaleString('en-IN'), by: 'TugWatch', what: 'received +' + q + ' L from ' + vname(x.fromVessel) + ' (fuel transfer)' });
      x.appliedIn = 'yes'; done.push(q + ' L ' + vname(x.fromVessel) + ' → ' + vname(x.toVessel) + ' (' + x.date + ')');
    });
    if (done.length) {
      try { saveDB(); } catch (e) {} try { TWSync.syncNow(['hsd', 'fuelTransfers']); } catch (e) {}
      try { audit('⛽ Diesel received entered automatically: ' + done.join('; '), 'var(--accent)'); } catch (e) {}
      if (!quiet) try { toast('⛽ Added to the receiving tug’s log: ' + done.join(', '), 'var(--ok)'); } catch (e) {}
    }
    return done;
  }
  window.twApplyXferIn = applyIn;
  (function () {
    var t = setInterval(function () {
      var ok = 0;
      if (window.TWEngLog && typeof TWEngLog.save === 'function' && !TWEngLog.save.__in) { var o = TWEngLog.save; TWEngLog.save = function () { var r = o.apply(this, arguments); try { applyIn(); } catch (e) {} return r; }; TWEngLog.save.__in = 1; }
      if (window.TWEngLog && TWEngLog.save.__in) ok++;
      if (typeof window.twHsdEditSave === 'function' && !window.twHsdEditSave.__in) { var p = window.twHsdEditSave; window.twHsdEditSave = function () { var r = p.apply(this, arguments); try { applyIn(); } catch (e) {} return r; }; window.twHsdEditSave.__in = 1; }
      if (window.twHsdEditSave && window.twHsdEditSave.__in) ok++;
      if (ok === 2) clearInterval(t);
    }, 800);
  })();
})();
