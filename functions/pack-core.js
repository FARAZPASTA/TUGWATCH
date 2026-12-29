/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.31.0 — report pack (shared by the app and the cloud email jobs)
   TWPack.monthly(D, 'YYYY-MM', opt) → summary + Excel sheets for one month
   TWPack.weekly(D, 'YYYY-MM-DD', opt) → what happened in the last 7 days + what is due in the next 14
   Reads data only. The same file runs in the browser and in the cloud (functions/pack-core.js).
   ═══════════════════════════════════════════════════════════════════════ */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.TWPack = f(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var arr = function (v) { return (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.keys(v).map(function (k) { return v[k]; }) : []).filter(Boolean); };
  var d10 = function (x) { return String(x == null ? '' : x).slice(0, 10); };
  var iso = function (dt) { return dt.toISOString().slice(0, 10); };
  var num = function (x) { var n = parseFloat(String(x == null ? '' : x).replace(/[,\s₹]/g, '')); return isNaN(n) ? 0 : n; };
  var r1 = function (n) { return Math.round(n * 10) / 10; };
  var isDate = function (s) { return /^\d{4}-\d{2}-\d{2}/.test(String(s || '')); };
  var inR = function (d, a, b) { d = d10(d); return isDate(d) && d >= a && d <= b; };
  var days = function (a, b) { return Math.round((Date.parse(d10(b) + 'T00:00:00Z') - Date.parse(d10(a) + 'T00:00:00Z')) / 864e5); };
  var addDays = function (d, n) { return iso(new Date(Date.parse(d10(d) + 'T00:00:00Z') + n * 864e5)); };
  function fmt(d) { if (!isDate(d)) return d || ''; var x = new Date(d10(d) + 'T00:00:00Z'); return x.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }); }
  /* when a record was saved: ISO, epoch, or "8/12/2026, 2:45 pm" (India) */
  function tsDate(r) {
    var t = r && (r._ts || r._updated || r.updatedAt || r._created || r.createdAt); if (!t) return '';
    if (typeof t === 'number') return iso(new Date(t));
    var m = String(t).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
    var p = Date.parse(t); return isNaN(p) ? '' : iso(new Date(p));
  }
  function range(month) {
    var y = +month.slice(0, 4), mo = +month.slice(5, 7);
    var f = new Date(Date.UTC(y, mo - 1, 1)), t = new Date(Date.UTC(y, mo, 0)), nf = new Date(Date.UTC(y, mo, 1)), nt = new Date(Date.UTC(y, mo + 1, 0));
    return { from: iso(f), to: iso(t), nextFrom: iso(nf), nextTo: iso(nt), label: f.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }), nextLabel: nf.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }) };
  }
  var pick = function (r, keys) { for (var i = 0; i < keys.length; i++) { var v = r[keys[i]]; if (v != null && v !== '') return v; } return ''; };
  var STATUTORY = [['registry', 'Registry Certificate'], ['survey', 'Survey Certificate'], ['fire', 'Fire Extinguisher'], ['insurance', 'H&M Insurance'], ['pi', 'P&I Insurance']];
  var CRIT_DEFAULT = [['crit-hcl', 'Harbour Craft Licence'], ['crit-cbl', 'Cargo Boat Licence'], ['crit-gtl', 'GTL'], ['crit-csr', 'CSR'], ['crit-callsign', 'Call Sign'], ['crit-itc', 'ITC'], ['crit-msl', 'Mobile Station Licence']];
  var CRIT_MATCH = { 'crit-hcl': /HARBOU?R\s*CRAFT/, 'crit-cbl': /CARGO\s*BOAT/, 'crit-gtl': /\bGTL\b/, 'crit-csr': /\bCSR\b|CONTINUOUS\s*SYNOPSIS/, 'crit-callsign': /CALL\s*SIGN/, 'crit-itc': /\bITC\b|TONNAGE\s*CERT/, 'crit-msl': /MOBILE\s*STATION|SHIP\s*STATION/ };
  function folderOf(c, critKeys) {
    if (c.folder && c.folder !== 'auto') return c.folder;
    var n = String(c.name || '').toUpperCase();
    for (var i = 0; i < critKeys.length; i++) if (CRIT_MATCH[critKeys[i]] && CRIT_MATCH[critKeys[i]].test(n)) return critKeys[i];
    if (/REGIST(RY|RATION)/.test(n)) return 'registry'; if (/P\s*&\s*I|P AND I|PROTECTION.*INDEMNITY/.test(n)) return 'pi'; if (/H\s*&\s*M|HULL/.test(n)) return 'insurance';
    if (/FIRE|EXTINGUISH|FFA\b/.test(n)) return 'fire'; if (/SURVEY|LOAD\s*LINE|SAFETY CONSTRUCTION|SEAWORTH/.test(n)) return 'survey'; return 'certs';
  }
  function certRule(D, name) {
    var n = String(name || '').toUpperCase().trim(), hit = arr(D.certCatalog).filter(function (x) { return x.name && String(x.name).toUpperCase().trim() === n; })[0];
    if (hit) return hit; if (/REGIST(RY|RATION)/.test(n) && !/RENEW|INSURANCE/.test(n)) return { noExpiry: true };
    if (/\bSURVEY\b/.test(n) && /CERTIFICATE|CERT\b/.test(n)) return { years: 5, annual: true }; return {};
  }
  function nextEndorsement(D, c, asOf) {
    var r = certRule(D, c.name); if (!r.annual || !isDate(c.issue)) return null;
    var done = arr(c.endorsements), last = 0, sch = [];
    for (var y = 1; y < (r.years || 5); y++) { var a = new Date(d10(c.issue) + 'T00:00:00Z'); a.setUTCFullYear(a.getUTCFullYear() + y); var e = done.filter(function (x) { return +x.year === y; })[0]; if (e) last = Math.max(last, y); sch.push({ y: y, due: iso(a), done: !!e }); }
    var cut = addDays(asOf, -90); return sch.filter(function (s) { return !s.done && s.y > last && (last || s.due >= cut); })[0] || null;
  }
  function ctx(D, opt) {
    opt = opt || {};
    var vessels = arr(D.vessels).filter(function (v) { return !opt.vessel || v.id === opt.vessel; });
    var ids = {}; vessels.forEach(function (v) { ids[v.id] = v; });
    var all = {}; arr(D.vessels).forEach(function (v) { all[v.id] = v.name; });
    var cfg = D.masterConfig || {};
    var crit = Array.isArray(cfg.critCats) && cfg.critCats.length ? cfg.critCats.filter(function (c) { return c && c.key; }).map(function (c) { return [c.key, c.name]; }) : CRIT_DEFAULT;
    return { D: D, opt: opt, vessels: vessels, ids: ids, vname: function (id) { return all[id] || (id ? String(id) : '—'); }, mine: function (r) { return !opt.vessel || (r && r.vessel === opt.vessel); }, crit: crit };
  }
  /* everything with a date in [a, b]: expiries, endorsements, validity, maintenance */
  function dueBetween(C, a, b) {
    var D = C.D, out = [];
    var add = function (date, what, who, kind, vid) { if (inR(date, a, b)) out.push({ date: d10(date), what: what, who: who, kind: kind, vessel: vid || '' }); };
    var certsAll = arr(D.certs);
    /* a certificate replaced by a newer one (same vessel, same name, later expiry) is not due any more */
    var superseded = function (c) { var n = String(c.name || '').toUpperCase().trim(); return certsAll.some(function (o) { return o !== c && o.vessel === c.vessel && String(o.name || '').toUpperCase().trim() === n && d10(o.expiry) > d10(c.expiry); }); };
    certsAll.filter(C.mine).forEach(function (c) {
      if (superseded(c)) return;
      if (c.expiry && !certRule(D, c.name).noExpiry) add(c.expiry, c.name, C.vname(c.vessel), 'Certificate', c.vessel);
      var nx = nextEndorsement(D, c, a); if (nx) add(nx.due, c.name + ' — annual endorsement ' + nx.y, C.vname(c.vessel), 'Endorsement', c.vessel);
    });
    C.vessels.forEach(function (v) {
      var md = v.mandatoryDocs || {};
      STATUTORY.forEach(function (s) { if (md[s[0]] && md[s[0]].expiry && !md[s[0]].bypassed) add(md[s[0]].expiry, s[1], v.name, 'Certificate', v.id); });
      add(v.hmTo || v.insexp, 'H&M insurance', v.name, 'Insurance', v.id); add(v.piExpiry, 'P&I insurance', v.name, 'Insurance', v.id);
    });
    arr(D.crew).filter(C.mine).forEach(function (m) { [['cexp', 'COC'], ['mexp', 'Medical'], ['pexp', 'Passport']].forEach(function (k) { add(m[k[0]], k[1] + ' — ' + (m.name || ''), m.vessel ? C.vname(m.vessel) : 'Crew', 'Crew', m.vessel); }); });
    if (!C.opt.vessel) arr(D.vehicles).forEach(function (v) { var who = v.regNo || v.model || 'Vehicle'; [['rcExpiry', 'RC'], ['insExpiry', 'Insurance'], ['insuranceExpiry', 'Insurance'], ['pucExpiry', 'PUC'], ['fitExpiry', 'Fitness'], ['fitnessExpiry', 'Fitness']].forEach(function (k) { add(v[k[0]], 'Vehicle ' + k[1], who, 'Vehicle'); }); });
    [['ndcRecords', 'NDC'], ['voyagePermissions', 'Voyage permission']].forEach(function (x) { arr(D[x[0]]).filter(C.mine).forEach(function (r) { if (/RECEIVED/i.test(r.status || 'Received') && r.validTill) add(r.validTill, x[1] + ' validity' + (r.fromPort || r.toPort ? ' ' + (r.fromPort || '?') + ' → ' + (r.toPort || '?') : ''), C.vname(r.vessel), x[1], r.vessel); }); });
    arr(D.maint).filter(C.mine).forEach(function (m) { if (m.next && !/cancel/i.test(m.status || '')) add(m.next, (m.type || 'Maintenance') + (m.desc ? ' — ' + String(m.desc).slice(0, 60) : ''), C.vname(m.vessel), 'Maintenance', m.vessel); });
    var seen = {};
    return out.filter(function (i) { var k = i.who + '|' + String(i.what).toUpperCase() + '|' + i.date; if (seen[k]) return false; seen[k] = 1; return true; }).sort(function (x, y) { return x.date < y.date ? -1 : x.date > y.date ? 1 : 0; });
  }
  function missingDocs(C, missingFn) {
    var D = C.D, out = [], certs = arr(D.certs), critKeys = C.crit.map(function (c) { return c[0]; });
    C.vessels.forEach(function (v) {
      var list = missingFn ? missingFn(v) : STATUTORY.concat(C.crit).filter(function (s) {
        var k = s[0]; if (v.critNA && v.critNA[k]) return false;
        var md = v.mandatoryDocs || {}, hasMd = md[k] && !md[k].bypassed && (md[k].data || md[k].url);
        var hasCert = certs.some(function (c) { return c.vessel === v.id && (c.fileData || c.file) && folderOf(c, critKeys) === k; });
        return !hasMd && !hasCert;
      }).map(function (s) { return s[1]; });
      list.forEach(function (w) { out.push({ who: v.name, what: w, vessel: v.id }); });
    });
    return out;
  }
  var APPS = [['ndcRecords', 'NDC', ['ndcNo'], 'sailDate'], ['portClearances', 'Port clearance', ['pcNo'], 'sailDate'], ['voyagePermissions', 'Voyage permission', ['permNo'], 'voyageDate'], ['surveyApplications', 'Survey', ['surveyType'], 'surveyDate']];
  function appDate(r) { return d10(r.appliedDate || r.issueDate || r.receivedDate || r.surveyDate || r.date || tsDate(r)); }
  function certStatus(D, c, asOf) {
    if (!c.expiry || certRule(D, c.name).noExpiry) return 'No expiry';
    var n = days(asOf, c.expiry); return n < 0 ? 'Expired' : n <= 30 ? 'Expires within 30 days' : 'Valid';
  }
  function hsdRows(C, a, b) {
    var out = [];
    Object.keys(C.D.hsd || {}).forEach(function (k) {
      var e = C.D.hsd[k]; if (!e) return; var date = d10(e.date || k.split('_')[0]), vid = e.vessel || k.split('_').slice(1).join('_');
      if (!inR(date, a, b) || (C.opt.vessel && vid !== C.opt.vessel)) return;
      var hrs = 0, recv = 0, cons = 0, close = '';
      arr(e.trips).forEach(function (t) { hrs += num(t.me && t.me.hrs); recv += num(t.hsd && t.hsd.recv); cons += num(t.hsd && t.hsd.cons); if (t.hsd && t.hsd.close != null && t.hsd.close !== '') close = num(t.hsd.close); });
      out.push({ date: date, vessel: vid, hrs: r1(hrs), recv: r1(recv), cons: r1(cons), close: close });
    });
    arr(C.D.rhManualEntries).forEach(function (m) { if (inR(m.date, a, b) && (!C.opt.vessel || m.vessel === C.opt.vessel)) out.push({ date: d10(m.date), vessel: m.vessel, hrs: num(m.hrs), recv: 0, cons: 0, close: '', note: m.note || 'Manual' }); });
    return out.sort(function (x, y) { return x.date < y.date ? -1 : 1; });
  }
  var isDone = function (s) { return /complet|done|closed|rectif/i.test(s || ''); };
  var defClosed = function (d) { return d10(pick(d, ['closedOn', 'closeDate', 'rectifiedOn', 'closedDate', 'doneDate'])) || (isDone(d.status) ? tsDate(d) : ''); };
  var maintDone = function (m) { return d10(pick(m, ['doneDate', 'completedOn', 'completedDate', 'date', 'last'])) || (isDone(m.status) ? tsDate(m) : ''); };

  /* ───────────── monthly pack ───────────── */
  function monthly(D, month, opt) {
    opt = opt || {}; var C = ctx(D, opt), R = range(month), V = C.vname;
    var S = {}; C.vessels.forEach(function (v) { S[v.id] = { name: v.name, valid: 0, soon: 0, expired: 0, noexp: 0, missing: 0, dueNext: 0, ndcA: 0, ndcR: 0, pc: 0, vp: 0, surveys: 0, voyages: 0, dist: 0, fuel: 0, bunker: 0, hrs: 0, mDone: 0, mDue: 0, fuelV: 0, fuelH: 0, dRaised: 0, dClosed: 0, dOpen: 0, crew: 0, crewExp: 0, exp: 0, inv: 0 }; });
    var sv = function (id) { return S[id] || null; };
    var sheets = [];
    /* certificates as at month end */
    var certs = arr(D.certs).filter(C.mine).filter(function (c) { return C.ids[c.vessel]; });
    var cRows = [['Vessel', 'Certificate', 'Issued', 'Expires', 'Status on ' + fmt(R.to), 'Next annual endorsement', 'Authority', 'Renewal']];
    certs.sort(function (a, b) { return (V(a.vessel) + a.name) < (V(b.vessel) + b.name) ? -1 : 1; }).forEach(function (c) {
      var n0 = String(c.name || '').toUpperCase().trim(), newer = certs.some(function (o) { return o !== c && o.vessel === c.vessel && String(o.name || '').toUpperCase().trim() === n0 && d10(o.expiry) > d10(c.expiry); });
      var st = newer ? 'Replaced by newer' : certStatus(D, c, R.to), s = sv(c.vessel), nx = newer ? null : nextEndorsement(D, c, R.to);
      if (s && !newer) { if (st === 'Valid') s.valid++; else if (st === 'Expired') s.expired++; else if (st === 'No expiry') s.noexp++; else s.soon++; }
      cRows.push([V(c.vessel), c.name || '', fmt(c.issue), fmt(c.expiry), st, nx ? fmt(nx.due) + ' (year ' + nx.y + ')' : '', c.auth || c.authority || '', c.renewal && c.renewal.status ? c.renewal.status : '']);
    });
    /* due next month */
    var due = dueBetween(C, R.nextFrom, R.nextTo);
    due.forEach(function (i) { var s = sv(i.vessel); if (s) s.dueNext++; });
    var dRows = [['Date', 'Type', 'What', 'Vessel / who']].concat(due.map(function (i) { return [fmt(i.date), i.kind, i.what, i.who]; }));
    /* missing */
    var miss = missingDocs(C, opt.missingFn);
    miss.forEach(function (m) { var s = sv(m.vessel); if (s) s.missing++; });
    var mRows = [['Vessel', 'Document not uploaded']].concat(miss.map(function (m) { return [m.who, m.what]; }));
    /* applications & permissions in the month */
    var appSheets = APPS.map(function (A) {
      var list = arr(D[A[0]]).filter(C.mine).filter(function (r) { return inR(appDate(r), R.from, R.to) || inR(r.receivedDate || r.issueDate, R.from, R.to); });
      list.forEach(function (r) { var s = sv(r.vessel); if (!s) return; if (A[0] === 'ndcRecords') { if (/RECEIVED/i.test(r.status || 'Received')) s.ndcR++; else s.ndcA++; } else if (A[0] === 'portClearances') s.pc++; else if (A[0] === 'voyagePermissions') s.vp++; else s.surveys++; });
      var rows = [['Vessel', 'Status', 'Applied on', 'Applied to', 'Ref. No.', 'From', 'To', A[0] === 'surveyApplications' ? 'Survey date' : 'Sailing', A[0] === 'surveyApplications' ? 'Survey type' : 'Number', 'Received / issued', 'Valid till', 'Remarks']];
      list.sort(function (a, b) { return appDate(a) < appDate(b) ? -1 : 1; }).forEach(function (r) {
        rows.push([V(r.vessel), r.status || 'Received', fmt(r.appliedDate), r.appliedTo || r.office || '', r.refNo || '', r.fromPort || '', r.toPort || '', fmt(r[A[3]]), pick(r, A[2]), fmt(r.receivedDate || r.issueDate), fmt(r.validTill), r.remarks || '']);
      });
      return { name: A[1] === 'Survey' ? 'Surveys' : A[1] === 'NDC' ? 'NDC' : A[1] + 's', rows: rows };
    });
    /* operations */
    var voy = arr(D.voyages).filter(C.mine).filter(function (x) { return inR(x.dep, R.from, R.to); }).sort(function (a, b) { return d10(a.dep) < d10(b.dep) ? -1 : 1; });
    voy.forEach(function (x) { var s = sv(x.vessel); if (s) { s.voyages++; s.dist += num(x.dist); s.fuelV += num(x.fuel); } });
    var vRows = [['Vessel', 'Departure', 'Arrival', 'From', 'To', 'Distance (NM)', 'Fuel (L)', 'Cargo / job', 'Charter', 'Master', 'Remarks']].concat(voy.map(function (x) { return [V(x.vessel), String(x.dep || '').replace('T', ' '), String(x.arr || '').replace('T', ' '), x.from || '', x.to || '', num(x.dist) || '', num(x.fuel) || '', x.cargo || '', x.charter || '', x.master || '', x.remarks || '']; }));
    var hs = hsdRows(C, R.from, R.to);
    hs.forEach(function (h) { var s = sv(h.vessel); if (s) { s.hrs += h.hrs; s.fuelH += h.cons; } });
    /* fuel used: daily soundings when recorded, otherwise the voyage log */
    Object.keys(S).forEach(function (k) { S[k].fuel = S[k].fuelH || S[k].fuelV; });
    var hRows = [['Date', 'Vessel', 'Main engine hours', 'HSD received (L)', 'HSD consumed (L)', 'Closing ROB (L)', 'Note']].concat(hs.map(function (h) { return [fmt(h.date), V(h.vessel), h.hrs, h.recv || '', h.cons || '', h.close, h.note || '']; }));
    var bun = arr(D.bunkerReceipts || D.bunker).filter(C.mine).filter(function (b) { return inR(b.date, R.from, R.to); });
    bun.forEach(function (b) { var s = sv(b.vessel); if (s) s.bunker += num(b.qty); });
    var bRows = [['Date', 'Vessel', 'Receipt No.', 'Supplier', 'Grade', 'Quantity (L)', 'Rate', 'Amount']].concat(bun.map(function (b) { return [fmt(b.date), V(b.vessel), b.receiptNo || '', b.supplier || '', b.grade || '', num(b.qty), num(b.rate) || '', num(b.total) || '']; }));
    /* maintenance & deficiencies */
    var mt = arr(D.maint).filter(C.mine), mtRows = [['Vessel', 'Type', 'Description', 'Status', 'Done on', 'Next due', 'Cost', 'In this report because']];
    mt.forEach(function (m) {
      var why = [], dn = maintDone(m);
      if (isDone(m.status) && inR(dn, R.from, R.to)) { why.push('done this month'); var s = sv(m.vessel); if (s) s.mDone++; }
      if (inR(m.next, R.nextFrom, R.nextTo) && !/cancel/i.test(m.status || '')) { why.push('due next month'); var s2 = sv(m.vessel); if (s2) s2.mDue++; }
      if (isDate(m.next) && m.next < R.nextFrom && !isDone(m.status)) why.push('overdue');
      if (why.length) mtRows.push([V(m.vessel), m.type || '', m.desc || '', m.status || '', fmt(dn), fmt(m.next), num(m.cost) || '', why.join(', ')]);
    });
    arr(D.drydocks).filter(C.mine).forEach(function (d) {
      var a = d10(pick(d, ['from', 'start', 'startDate', 'date', 'in'])), b = d10(pick(d, ['to', 'end', 'endDate', 'out'])) || a;
      if (isDate(a) && a <= R.to && (b || a) >= R.from) mtRows.push([V(d.vessel), 'Drydock', pick(d, ['yard', 'shipyard', 'place', 'desc']), d.status || '', fmt(a) + (b && b !== a ? ' – ' + fmt(b) : ''), '', num(pick(d, ['cost', 'total', 'amount'])) || '', 'drydock this month']);
    });
    var df = arr(D.defs).filter(C.mine), dfRows = [['Vessel', 'Deficiency', 'Severity', 'Raised on', 'Status', 'Closed on', 'Days open', 'In this report because']];
    df.forEach(function (d) {
      var why = [], cl = defClosed(d), s = sv(d.vessel);
      if (inR(d.date, R.from, R.to)) { why.push('raised this month'); if (s) s.dRaised++; }
      if (inR(cl, R.from, R.to)) { why.push('closed this month'); if (s) s.dClosed++; }
      var openAtEnd = isDate(d.date) && d10(d.date) <= R.to && (!cl || cl > R.to);
      if (openAtEnd) { why.push('open at month end'); if (s) s.dOpen++; }
      if (why.length) dfRows.push([V(d.vessel), d.desc || '', d.sev || '', fmt(d.date), d.status || '', fmt(cl), isDate(d.date) ? days(d.date, cl && cl <= R.to ? cl : R.to) : '', why.join(', ')]);
    });
    /* incidents */
    var icRows = [['Date', 'Vessel', 'Type', 'Severity', 'Where', 'What happened', 'Injuries', 'Damage', 'Status', 'Root cause', 'Open actions']];
    arr(D.incidents).filter(C.mine).forEach(function (x) {
      var dt = d10(x.date), cl = d10(x.closedOn), openEnd = isDate(dt) && dt <= R.to && (x.status !== 'Closed' || (cl && cl > R.to));
      if (!(inR(dt, R.from, R.to) || inR(cl, R.from, R.to) || openEnd)) return;
      var sv2 = { nm: 'Near miss', minor: 'Minor', moderate: 'Moderate', serious: 'Serious', major: 'Major' }[x.sev] || x.severity || '';
      icRows.push([fmt(dt), V(x.vessel), x.type || '', sv2, x.where || x.location || '', x.what || x.desc || '', x.injuries || '', x.damage || '', x.status || 'Open', x.cause || '', arr(x.actions).filter(function (a) { return !a.done; }).length]);
    });
    /* crew */
    var crew = arr(D.crew).filter(C.mine).filter(function (m) { return !opt.vessel || m.vessel === opt.vessel; });
    var crRows = [['Vessel', 'Name', 'Rank', 'COC expiry', 'Medical expiry', 'Passport expiry', 'Attention']];
    crew.sort(function (a, b) { return (V(a.vessel) + a.name) < (V(b.vessel) + b.name) ? -1 : 1; }).forEach(function (m) {
      var s = sv(m.vessel); if (s && !/sign.?off|left|ex/i.test(m.status || '')) s.crew++;
      var att = [['cexp', 'COC'], ['mexp', 'Medical'], ['pexp', 'Passport']].filter(function (k) { return isDate(m[k[0]]) && m[k[0]] <= R.nextTo; }).map(function (k) { return k[1] + (m[k[0]] < R.nextFrom ? ' expired' : ' expires next month'); });
      if (att.length && s) s.crewExp++;
      crRows.push([m.vessel ? V(m.vessel) : '—', m.name || '', m.rank || m.designation || m.role || '', fmt(m.cexp), fmt(m.mexp), fmt(m.pexp), att.join(', ')]);
    });
    var mv = arr(D.crewMovements).filter(function (x) { return inR(x.date, R.from, R.to) && (!opt.vessel || x.to === opt.vessel || x.from === opt.vessel); });
    var mvRows = [['Date', 'Name', 'From', 'To', 'Reason']].concat(mv.map(function (x) { return [fmt(x.date), x.crewName || '', V(x.from), V(x.to), x.reason || '']; }));
    /* money */
    var ex = arr(D.expenses).filter(C.mine).filter(function (e) { return inR(pick(e, ['date', 'expDate', 'paidDate']), R.from, R.to); });
    ex.forEach(function (e) { var s = sv(e.vessel); if (s) s.exp += num(pick(e, ['amount', 'amt', 'total'])); });
    var exRows = [['Date', 'Vessel', 'Category', 'Description', 'Amount (₹)', 'Paid by / mode', 'Status']].concat(ex.map(function (e) { return [fmt(pick(e, ['date', 'expDate', 'paidDate'])), e.vessel ? V(e.vessel) : '', pick(e, ['category', 'cat', 'head', 'type']), pick(e, ['desc', 'description', 'particulars', 'note', 'remarks']), num(pick(e, ['amount', 'amt', 'total'])), pick(e, ['paidBy', 'mode']), e.status || '']; }));
    var inv = arr(D.invoices).filter(function (i) { return inR(i.date, R.from, R.to) && (!opt.vessel || i.vessel === opt.vessel || !i.vessel); });
    inv.forEach(function (i) { var s = sv(i.vessel); if (s) s.inv += num(i.total); });
    var inRows = [['Date', 'Invoice No.', 'Client', 'Vessel', 'Total (₹)', 'Received (₹)', 'Status']].concat(inv.map(function (i) { return [fmt(i.date), i.no || '', i.clientName || '', i.vessel ? V(i.vessel) : '', num(i.total), num(i.received), i.status || '']; }));
    var sal = arr(D.salaries).filter(function (x) { return x.month === month && (!opt.vessel || x.vessel === opt.vessel); });
    var saRows = [['Name', 'Vessel', 'Gross (₹)', 'Deductions (₹)', 'Net (₹)', 'Paid on', 'Mode']].concat(sal.map(function (x) { return [x.crewName || '', V(x.vessel), num(x.gross), num(x.deductions), num(x.net), fmt(x.date), x.mode || '']; }));
    /* summary */
    var head = ['Vessel', 'Certs valid', 'Expiring ≤30 d', 'Expired', 'Missing docs', 'Due next month', 'NDC applied', 'NDC received', 'Port clearances', 'Voyage permissions', 'Surveys', 'Voyages', 'Distance (NM)', 'Fuel used (L)', 'Bunker received (L)', 'ME running hrs', 'Maint. done', 'Maint. due next month', 'Deficiencies raised', 'Deficiencies closed', 'Open at month end', 'Crew', 'Crew docs to renew', 'Expenses (₹)', 'Invoiced (₹)'];
    var keys = ['valid', 'soon', 'expired', 'missing', 'dueNext', 'ndcA', 'ndcR', 'pc', 'vp', 'surveys', 'voyages', 'dist', 'fuel', 'bunker', 'hrs', 'mDone', 'mDue', 'dRaised', 'dClosed', 'dOpen', 'crew', 'crewExp', 'exp', 'inv'];
    var tot = {}; keys.forEach(function (k) { tot[k] = 0; });
    var sRows = [['TugWatch — monthly fleet report — ' + R.label + (opt.vessel && C.vessels[0] ? ' — ' + C.vessels[0].name : '')], [(opt.company ? opt.company + ' · ' : '') + 'Period ' + fmt(R.from) + ' to ' + fmt(R.to) + ' · prepared ' + fmt(opt.today || iso(new Date()))], [], head];
    C.vessels.forEach(function (v) { var s = S[v.id]; sRows.push([v.name].concat(keys.map(function (k) { tot[k] += s[k]; return r1(s[k]); }))); });
    if (C.vessels.length > 1) sRows.push(['TOTAL'].concat(keys.map(function (k) { return r1(tot[k]); })));
    sheets.push({ name: 'Summary', rows: sRows });
    sheets.push({ name: 'Certificates', rows: cRows });
    sheets.push({ name: 'Due ' + R.nextLabel, rows: dRows });
    sheets.push({ name: 'Missing documents', rows: mRows });
    appSheets.forEach(function (s) { sheets.push(s); });
    sheets.push({ name: 'Voyages', rows: vRows }, { name: 'Running hours & fuel', rows: hRows }, { name: 'Bunker received', rows: bRows });
    sheets.push({ name: 'Maintenance & drydock', rows: mtRows }, { name: 'Deficiencies', rows: dfRows }, { name: 'Incidents', rows: icRows });
    sheets.push({ name: 'Crew & documents', rows: crRows }, { name: 'Crew movements', rows: mvRows });
    sheets.push({ name: 'Expenses', rows: exRows }, { name: 'Invoices', rows: inRows }, { name: 'Salaries', rows: saRows });
    return { range: R, month: month, perVessel: S, totals: tot, head: head, keys: keys, sheets: sheets, due: due, missing: miss, defsOpen: tot.dOpen, voyages: voy.length };
  }

  /* ───────────── weekly summary ───────────── */
  function weekly(D, today, opt) {
    opt = opt || {}; var C = ctx(D, opt), V = C.vname, from = addDays(today, -7), to = addDays(today, -1);
    var done = [], i;
    APPS.forEach(function (A) {
      arr(D[A[0]]).filter(C.mine).forEach(function (r) {
        var t = tsDate(r);
        if (/RECEIVED|APPROVED|COMPLETED/i.test(r.status || '') && (inR(r.receivedDate || r.issueDate, from, to) || (!r.receivedDate && inR(t, from, to)))) done.push({ kind: A[1], what: A[1] + ' ' + String(r.status).toLowerCase() + (r.fromPort || r.toPort ? ' ' + (r.fromPort || '?') + ' → ' + (r.toPort || '?') : '') + (pick(r, A[2]) ? ' · ' + pick(r, A[2]) : ''), who: V(r.vessel), good: true });
        else if (/APPLIED/i.test(r.status || '') && inR(r.appliedDate || t, from, to)) done.push({ kind: A[1], what: A[1] + ' applied' + (r.fromPort || r.toPort ? ' ' + (r.fromPort || '?') + ' → ' + (r.toPort || '?') : '') + (r.appliedTo ? ' · ' + r.appliedTo : ''), who: V(r.vessel) });
      });
    });
    arr(D.certs).filter(C.mine).forEach(function (c) { if (inR(c.issue, from, to)) done.push({ kind: 'Certificate', what: 'New / renewed: ' + c.name + (c.expiry ? ' (valid till ' + fmt(c.expiry) + ')' : ''), who: V(c.vessel), good: true }); });
    arr(D.defs).filter(C.mine).forEach(function (d) { if (inR(d.date, from, to)) done.push({ kind: 'Deficiency', what: 'Raised: ' + String(d.desc || '').slice(0, 90), who: V(d.vessel) }); var cl = defClosed(d); if (inR(cl, from, to)) done.push({ kind: 'Deficiency', what: 'Closed: ' + String(d.desc || '').slice(0, 90), who: V(d.vessel), good: true }); });
    arr(D.maint).filter(C.mine).forEach(function (m) { if (isDone(m.status) && inR(maintDone(m), from, to)) done.push({ kind: 'Maintenance', what: 'Done: ' + (m.type || '') + (m.desc ? ' — ' + String(m.desc).slice(0, 70) : ''), who: V(m.vessel), good: true }); });
    var voy = arr(D.voyages).filter(C.mine).filter(function (x) { return inR(x.dep, from, to); }), dist = 0, fuel = 0;
    voy.forEach(function (x) { dist += num(x.dist); fuel += num(x.fuel); });
    var bun = 0; arr(D.bunkerReceipts || D.bunker).filter(C.mine).forEach(function (b) { if (inR(b.date, from, to)) bun += num(b.qty); });
    var hrs = 0; hsdRows(C, from, to).forEach(function (h) { hrs += h.hrs; });
    var waiting = [];
    APPS.forEach(function (A) { arr(D[A[0]]).filter(C.mine).forEach(function (r) { if (/APPLIED/i.test(r.status || '')) waiting.push({ what: A[1] + (r.fromPort || r.toPort ? ' ' + (r.fromPort || '?') + ' → ' + (r.toPort || '?') : ''), who: V(r.vessel), since: r.appliedDate || '', days: r.appliedDate ? days(r.appliedDate, today) : null }); }); });
    var next = dueBetween(C, today, addDays(today, 13));
    var overdue = dueBetween(C, addDays(today, -60), addDays(today, -1));
    var open = arr(D.defs).filter(C.mine).filter(function (d) { return !isDone(d.status) && !defClosed(d); }).length;
    return { from: from, to: to, done: done, ops: { voyages: voy.length, dist: r1(dist), fuel: r1(fuel), bunker: r1(bun), hrs: r1(hrs) }, waiting: waiting, next: next, overdue: overdue, openDefs: open };
  }

  /* simple HTML (email and print) */
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  var TD = 'padding:5px 8px;border-bottom:1px solid #e5e7eb;font-size:12.5px;vertical-align:top';
  function table(rows, headColor) {
    if (!rows || rows.length < 2) return '<p style="color:#64748b;font-size:12.5px;margin:4px 0">None.</p>';
    return '<table style="border-collapse:collapse;width:100%;margin:4px 0 10px">' + rows.map(function (r, i) { return '<tr>' + r.map(function (c) { return i ? '<td style="' + TD + '">' + esc(c) + '</td>' : '<th style="' + TD + ';text-align:left;background:' + (headColor || '#f1f5f9') + ';font-size:11px;color:#334155;text-transform:uppercase">' + esc(c) + '</th>'; }).join('') + '</tr>'; }).join('') + '</table>';
  }
  function monthlyHtml(P, company) {
    var h = '<div style="font-family:system-ui,Segoe UI,Arial,sans-serif;max-width:900px;color:#0f172a">'
      + '<div style="background:#0B2545;color:#fff;padding:14px 18px;border-radius:10px 10px 0 0"><b style="font-size:16px">TugWatch — monthly fleet report — ' + esc(P.range.label) + '</b><div style="font-size:12px;opacity:.8">' + esc(company || '') + ' · the full report is attached as Excel</div></div><div style="padding:6px 18px 16px;border:1px solid #e2e8f0;border-top:0;border-radius:0 0 10px 10px">';
    var cols = [['Vessel', null], ['Certs valid', 'valid'], ['Expired', 'expired'], ['Missing', 'missing'], ['Due next month', 'dueNext'], ['Voyages', 'voyages'], ['Fuel (L)', 'fuel'], ['ME hrs', 'hrs'], ['Maint. done', 'mDone'], ['Open defs', 'dOpen'], ['Expenses ₹', 'exp']];
    var rows = [cols.map(function (c) { return c[0]; })];
    Object.keys(P.perVessel).forEach(function (id) { var s = P.perVessel[id]; rows.push(cols.map(function (c) { return c[1] ? (c[1] === 'exp' ? Math.round(s.exp).toLocaleString('en-IN') : r1(s[c[1]])) : s.name; })); });
    h += '<h3 style="margin:14px 0 4px">Fleet at a glance</h3>' + table(rows);
    h += '<h3 style="margin:14px 0 4px;color:#c2410c">Due in ' + esc(P.range.nextLabel) + ' (' + P.due.length + ')</h3>' + table([['Date', 'What', 'Vessel / who']].concat(P.due.slice(0, 60).map(function (i) { return [fmt(i.date), i.what, i.who]; })));
    if (P.missing.length) h += '<h3 style="margin:14px 0 4px;color:#be123c">Documents not uploaded (' + P.missing.length + ')</h3>' + table([['Vessel', 'Document']].concat(P.missing.map(function (m) { return [m.who, m.what]; })));
    h += '<p style="font-size:11.5px;color:#64748b;margin-top:14px">Sheets in the attached Excel: ' + P.sheets.map(function (s) { return esc(s.name); }).join(' · ') + '</p></div></div>';
    return h;
  }
  function weeklyHtml(W, company) {
    var h = '<div style="font-family:system-ui,Segoe UI,Arial,sans-serif;max-width:760px;color:#0f172a">'
      + '<div style="background:#0B2545;color:#fff;padding:14px 18px;border-radius:10px 10px 0 0"><b style="font-size:16px">TugWatch — weekly summary</b><div style="font-size:12px;opacity:.8">' + esc(company || '') + ' · ' + fmt(W.from) + ' to ' + fmt(W.to) + '</div></div><div style="padding:6px 18px 16px;border:1px solid #e2e8f0;border-top:0;border-radius:0 0 10px 10px">';
    h += '<p style="font-size:13px;margin:12px 0">⛴ <b>' + W.ops.voyages + '</b> voyages · <b>' + W.ops.dist + '</b> NM · fuel <b>' + W.ops.fuel + ' L</b> · bunker received <b>' + W.ops.bunker + ' L</b> · ME hours <b>' + W.ops.hrs + '</b> · open deficiencies <b>' + W.openDefs + '</b></p>';
    h += '<h3 style="margin:14px 0 4px">Last week</h3>' + table([['', 'What', 'Vessel']].concat(W.done.map(function (d) { return [d.good ? '✅' : '•', d.what, d.who]; })));
    if (W.waiting.length) h += '<h3 style="margin:14px 0 4px;color:#7c3aed">Applications still waiting (' + W.waiting.length + ')</h3>' + table([['What', 'Vessel', 'Applied', 'Waiting']].concat(W.waiting.map(function (w) { return [w.what, w.who, fmt(w.since), w.days != null ? w.days + ' days' : '']; })));
    if (W.overdue.length) h += '<h3 style="margin:14px 0 4px;color:#b91c1c">Overdue (last 60 days, not renewed)</h3>' + table([['Date', 'What', 'Vessel / who']].concat(W.overdue.map(function (i) { return [fmt(i.date), i.what, i.who]; })));
    h += '<h3 style="margin:14px 0 4px;color:#c2410c">Due in the next 2 weeks (' + W.next.length + ')</h3>' + table([['Date', 'What', 'Vessel / who']].concat(W.next.map(function (i) { return [fmt(i.date), i.what, i.who]; })));
    return h + '</div></div>';
  }
  return { monthly: monthly, weekly: weekly, monthlyHtml: monthlyHtml, weeklyHtml: weeklyHtml, range: range, fmt: fmt, table: table, esc: esc };
});
