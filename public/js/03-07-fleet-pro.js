/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.6 — fleet improvements
   • Ticker pauses while the mouse is on it
   • Vessel location follows the latest voyage / NDC / port clearance
   • Vessel record: full insurance (H&M and P&I in columns) and performance / equipment details
   • Professional spec sheet (editable, on letterhead, print / PDF)
   • "Due" page: everything expiring or pending in one list + WhatsApp daily summary
   • Monthly vessel report (Excel)
   • Clean-up of test data
   ═══════════════════════════════════════════════════════════════════════ */

/* ───────────── 1. Ticker: stop while pointed at ───────────── */
(function () {
  function hook() {
    var s = document.getElementById('ticker-content-stream'); if (!s) return;
    var bar = s.parentNode && s.parentNode.parentNode || s.parentNode; if (!bar || bar.dataset.twHover) return; bar.dataset.twHover = 1;
    var prev = false;
    bar.addEventListener('mouseenter', function () { prev = window.tickerIsPaused; tickerIsPaused = true; bar.style.cursor = 'default'; });
    bar.addEventListener('mouseleave', function () { tickerIsPaused = prev; });
    bar.title = 'Point here to stop the ticker and read';
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook); else hook();
  setTimeout(hook, 3000);
})();

/* ───────────── 2. Vessel location from movements ───────────── */
function twLatestMovement(vid) {
  var best = null;
  var cons = function (date, place, src) { if (!date || !place) return; date = String(date).slice(0, 16); if (!best || date > best.date) best = { date: date, place: String(place).toUpperCase(), src: src }; };
  (DB.voyages || []).forEach(function (v) { if (v && v.vessel === vid) cons(v.arr || v.dep, v.to, 'Voyage ' + (v.from || '') + ' → ' + (v.to || '')); });
  (DB.ndcRecords || []).forEach(function (r) { if (r && r.vessel === vid) cons(r.sailDate, r.toPort, 'NDC ' + r.ndcNo); });
  (DB.portClearances || []).forEach(function (r) { if (r && r.vessel === vid) cons(r.sailDate, r.toPort, 'Port clearance ' + r.pcNo); });
  return best;
}
function twUpdateLocations() {
  var changed = [];
  (DB.vessels || []).forEach(function (v) {
    if (!v) return; var m = twLatestMovement(v.id); if (!m) return;
    if (v.locAt && v.locAt >= m.date) return;                       // a newer manual entry wins
    if (v.stationed === m.place && v.locAt === m.date) return;
    var sailingToday = m.date.slice(0, 10) >= today();
    v.stationed = m.place; v.locAt = m.date; v.locSrc = m.src + (sailingToday ? ' (sailing ' + fmtDate(m.date.slice(0, 10)) + ')' : '');
    changed.push(v.name + ' → ' + m.place);
  });
  if (changed.length) { saveDB(); audit('Vessel location updated: ' + changed.join(', '), 'var(--accent)'); }
  return changed;
}
window.twUpdateLocations = twUpdateLocations;
(function () {
  if (typeof sanitizeDB === 'function') { var o = sanitizeDB; sanitizeDB = window.sanitizeDB = function () { var r = o.apply(this, arguments); setTimeout(function () { try { if (CU) twUpdateLocations(); } catch (e) {} }, 3000); return r; }; }
  var after = function (o) { return function () { var r = o.apply(this, arguments); setTimeout(function () { try { twUpdateLocations(); } catch (e) {} }, 2500); return r; }; };
  if (typeof addVoyage === 'function') { addVoyage = window.addVoyage = after(addVoyage); }
  if (typeof twRegSave === 'function') { twRegSave = window.twRegSave = after(twRegSave); }
})();

/* ───────────── 3. Vessel record: insurance + performance & equipment ───────────── */
(function () {
  if (typeof TW_VESSEL_EXTRA === 'undefined') return;
  /* replace the single P&I amount with full columns */
  TW_VESSEL_EXTRA = TW_VESSEL_EXTRA.filter(function (g) { return g[0] !== 'Hull & machinery / P&I'; });
  TW_VESSEL_EXTRA.push(
    ['Hull & Machinery insurance', [['hmInsurer', 'Insurer'], ['hmPolicy', 'Policy No.'], ['hmSumInsured', 'Sum insured (₹)', 'number'], ['hmPremium', 'Premium (₹)', 'number'], ['hmDeductible', 'Deductible (₹)', 'number'], ['hmFrom', 'Cover from', 'date'], ['hmTo', 'Cover to', 'date'], ['hmBroker', 'Broker / agent']]],
    ['P&I cover', [['piClub', 'P&I club / insurer'], ['piPolno', 'Certificate / policy No.'], ['piEntry', 'Entry (Owner / Charterer)'], ['piCurrency', 'Currency (USD / INR)'], ['piSumUsd', 'Limit of liability'], ['piPremium', 'Premium'], ['piDeductible', 'Deductible'], ['piFrom', 'Cover from', 'date'], ['piExpiry', 'Cover to', 'date'], ['piBroker', 'Broker / agent']]],
    ['Performance', [['bollardPull', 'Bollard pull (t)', 'number'], ['speed', 'Max speed (kn)', 'number'], ['ecoSpeed', 'Service speed (kn)', 'number'], ['fuelHr', 'Fuel use (L/hr) at service', 'number'], ['range', 'Range (nm)', 'number'], ['endurance', 'Endurance (days)', 'number']]],
    ['Propulsion & power', [['propulsion', 'Propulsion (twin screw / ASD / Voith…)'], ['propellers', 'Propellers'], ['nozzle', 'Kort nozzle'], ['bowThruster', 'Bow thruster'], ['gensetMake', 'Generator make / model'], ['gensetKw', 'Generator kW × no.'], ['emGen', 'Emergency generator'], ['shorePower', 'Shore power']]],
    ['Fire fighting & pollution', [['fifiClass', 'FiFi class'], ['fifiPump', 'FiFi pump (m³/h)'], ['monitors', 'Monitors (no. × m³/h)'], ['dispersant', 'Oil dispersant system'], ['boom', 'Oil boom / skimmer']]],
    ['Class & ownership', [['classSociety', 'Classification society'], ['classNo', 'Class No.'], ['ownerName', 'Registered owner'], ['managerName', 'Ship manager / operator'], ['keelLaid', 'Keel laid', 'date'], ['delivered', 'Delivered', 'date'], ['crewCapacity', 'Crew capacity'], ['berths', 'Berths / cabins']]]
  );
})();

/* ───────────── 4. Spec sheet ───────────── */
var TW_SPEC_GROUPS = [
  ['Principal particulars', [['name', 'Vessel name'], ['type', 'Type'], ['cat', 'Category'], ['officialNo', 'Official No.'], ['imo', 'IMO / Official No.'], ['regNum', 'Registration No.'], ['callsign', 'Call sign'], ['mmsi', 'MMSI'], ['flag', 'Flag'], ['port', 'Port of registry'], ['yearBuilt', 'Year built'], ['builder', 'Builder'], ['yardno', 'Yard No.'], ['classSociety', 'Class'], ['notation', 'Class notation'], ['stationed', 'Present location']]],
  ['Dimensions & tonnage', [['loa', 'Length overall (m)'], ['lwl', 'Length WL (m)'], ['breadth', 'Breadth (m)'], ['depth', 'Depth (m)'], ['draft', 'Draft (m)'], ['scandraft', 'Scantling draft (m)'], ['grt', 'Gross tonnage'], ['nrt', 'Net tonnage'], ['dwt', 'Deadweight (t)']]],
  ['Performance', [['bollardPull', 'Bollard pull (t)'], ['speed', 'Max speed (kn)'], ['ecoSpeed', 'Service speed (kn)'], ['fuelHr', 'Fuel use (L/hr)'], ['range', 'Range (nm)'], ['endurance', 'Endurance (days)']]],
  ['Machinery', [['hp', 'Total power (BHP)'], ['engine', 'Main engines'], ['propulsion', 'Propulsion'], ['propellers', 'Propellers'], ['nozzle', 'Kort nozzle'], ['gearbox', 'Gearbox'], ['bowThruster', 'Bow thruster'], ['gensetMake', 'Generators'], ['gensetKw', 'Generator output'], ['emGen', 'Emergency generator'], ['steer', 'Steering gear'], ['rudder', 'Rudder'], ['shaThk', 'Shaft dia (mm)']]],
  ['Deck & towing', [['towhook', 'Tow hook'], ['winch', 'Towing winch'], ['windlassMotor', 'Windlass'], ['anchorCount', 'Anchors'], ['anchorWt', 'Anchor weight'], ['chainDia', 'Chain dia (mm)'], ['chainLen', 'Chain length']]],
  ['Fire fighting & pollution', [['fifiClass', 'FiFi class'], ['fifiPump', 'FiFi pump (m³/h)'], ['monitors', 'Monitors'], ['dispersant', 'Dispersant system'], ['boom', 'Oil boom / skimmer'], ['fireEquip', 'Fire equipment']]],
  ['Capacities & accommodation', [['tankFuel', 'Fuel oil (L)'], ['tankFw', 'Fresh water (L)'], ['accommodation', 'Accommodation'], ['crewCapacity', 'Crew capacity'], ['berths', 'Berths / cabins']]],
  ['Navigation & communication', [['radarMake', 'Radar'], ['gpsMake', 'GPS'], ['aisMake', 'AIS'], ['aisClass', 'AIS class'], ['echoMake', 'Echo sounder'], ['epirbMake', 'EPIRB'], ['sartMake', 'SART']]],
  ['Insurance', [['hmInsurer', 'H&M insurer'], ['hmPolicy', 'H&M policy'], ['hmSumInsured', 'H&M sum insured (₹)'], ['hmTo', 'H&M cover to'], ['piClub', 'P&I club'], ['piPolno', 'P&I certificate'], ['piSumUsd', 'P&I limit'], ['piExpiry', 'P&I cover to']]],
  ['Ownership & management', [['ownerName', 'Registered owner'], ['managerName', 'Manager / operator']]]
];
function twSpecVal(v, k) {
  var x = v[k]; if (x == null || x === '' || x === 0 || x === '0') return '';
  if (k === 'engine' && !x) x = [v.engMake, v.engModel].filter(Boolean).join(' ');
  if (/^(hmTo|piExpiry|keelLaid|delivered|hmFrom|piFrom)$/.test(k)) return fmtDate(x);
  if (k === 'radarMake') return [v.radarMake, v.radarModel].filter(Boolean).join(' ');
  if (k === 'gpsMake') return [v.gpsMake, v.gpsModel].filter(Boolean).join(' ');
  if (k === 'echoMake') return [v.echoMake, v.echoModel].filter(Boolean).join(' ');
  if (k === 'epirbMake') return [v.epirbMake, v.epirbModel].filter(Boolean).join(' ');
  if (k === 'sartMake') return [v.sartMake, v.sartModel].filter(Boolean).join(' ');
  if (k === 'piSumUsd') return (v.piCurrency || 'USD') + ' ' + x;
  if (k === 'hmSumInsured') return '₹ ' + Number(x).toLocaleString('en-IN');
  return String(x);
}
function twSpecSheet(vid) {
  var v = (DB.vessels || []).filter(function (x) { return x && x.id === vid; })[0]; if (!v) { uiAlert('Vessel not found.'); return; }
  var photo = (Array.isArray(v.photos) && v.photos[0]) || v.photo || '';
  var certs = (DB.certs || []).filter(function (c) { return c && c.vessel === vid; });
  var groups = TW_SPEC_GROUPS.map(function (g) {
    var rows = g[1].map(function (f) { var val = twSpecVal(v, f[0]); return val ? [f[1], val] : null; }).filter(Boolean);
    if (!rows.length) return '';
    var cells = ''; for (var i = 0; i < rows.length; i += 2) cells += '<tr><td style="width:22%;color:#555">' + twEsc(rows[i][0]) + '</td><td style="width:28%;font-weight:700">' + twEsc(rows[i][1]) + '</td><td style="width:22%;color:#555">' + (rows[i + 1] ? twEsc(rows[i + 1][0]) : '') + '</td><td style="width:28%;font-weight:700">' + (rows[i + 1] ? twEsc(rows[i + 1][1]) : '') + '</td></tr>';
    return '<h3 style="font-size:11pt;margin:14px 0 4px;color:#0b2545;border-bottom:2px solid #0b2545;padding-bottom:2px">' + twEsc(g[0]) + '</h3><table style="width:100%;border-collapse:collapse;font-size:9.5pt" border="1" cellpadding="4">' + cells + '</table>';
  }).join('');
  var certTable = certs.length ? '<h3 style="font-size:11pt;margin:14px 0 4px;color:#0b2545;border-bottom:2px solid #0b2545;padding-bottom:2px">Certificates</h3><table style="width:100%;border-collapse:collapse;font-size:9pt" border="1" cellpadding="4"><tr style="background:#eef2f7"><th align="left">Certificate</th><th align="left">Issued by</th><th align="left">Issued</th><th align="left">Valid till</th></tr>'
    + certs.map(function (c) { return '<tr><td>' + twEsc(c.name) + '</td><td>' + twEsc(c.auth || '') + '</td><td>' + (c.issue ? fmtDate(c.issue) : '') + '</td><td>' + (c.expiry ? fmtDate(c.expiry) : (typeof twCertRule === 'function' && twCertRule(c.name).noExpiry ? 'No expiry' : '—')) + '</td></tr>'; }).join('') + '</table>' : '';
  var html = '<div style="text-align:center;margin-bottom:8px"><div style="font-size:18pt;font-weight:800;letter-spacing:1px">' + twEsc(String(v.name || '').toUpperCase()) + '</div><div style="font-size:10pt;color:#444">TECHNICAL SPECIFICATION' + (v.type ? ' — ' + twEsc(String(v.type).toUpperCase()) : '') + '</div></div>'
    + (photo ? '<div style="text-align:center;margin:6px 0 10px"><img src="' + twEsc(photo) + '" style="max-width:100%;max-height:230px;border-radius:6px;border:1px solid #ccc"></div>' : '')
    + groups + certTable
    + '<p style="font-size:8pt;color:#777;margin-top:12px">Particulars are believed correct but not guaranteed. Issued ' + twEsc(twLongDate ? twLongDate(today()) : today()) + '.</p>';
  var coId = v.company || ((DB.companies || []).filter(Boolean)[0] || {}).id;
  if (typeof twDocEditor === 'function') twDocEditor({ title: 'Spec sheet — ' + v.name, html: html, companyId: coId, font: 'Arial' });
  else { var w = window.open('', '_blank'); w.document.write('<html><body style="font-family:Arial;padding:20px">' + html + '</body></html>'); w.document.close(); }
}
window.twSpecSheet = twSpecSheet;
window.printVesselSpec = function (vid) { twSpecSheet(vid); };
window.printSpecSheet = function (idx) { var v = typeof idx === 'number' ? DB.vessels[idx] : null; twSpecSheet(v ? v.id : idx); };
try { printVesselSpec = window.printVesselSpec; printSpecSheet = window.printSpecSheet; } catch (e) {}

/* ───────────── 5. "Due" list ───────────── */
function twDueItems(days) {
  days = days || 60;
  var out = [], t0 = new Date(today() + 'T00:00:00');
  var add = function (date, what, who, kind, page) {
    if (!date) return; var d = new Date(String(date).slice(0, 10) + 'T00:00:00'); if (isNaN(d)) return;
    var n = Math.round((d - t0) / 86400000); if (n > days) return;
    out.push({ date: String(date).slice(0, 10), days: n, what: what, who: who, kind: kind, page: page });
  };
  (DB.certs || []).forEach(function (c) {
    if (!c) return;
    if (c.expiry && !(typeof twCertRule === 'function' && twCertRule(c.name).noExpiry)) add(c.expiry, c.name + ' expires', vname(c.vessel), 'Certificate', 'certificates');
    var nx = typeof twNextEndorsement === 'function' ? twNextEndorsement(c) : null; if (nx) add(nx.due, c.name + ' — annual endorsement ' + nx.year, vname(c.vessel), 'Endorsement', 'certificates');
  });
  (DB.vessels || []).forEach(function (v) { if (!v) return; add(v.hmTo, 'H&M insurance cover ends', v.name, 'Insurance', 'vessels'); add(v.piExpiry, 'P&I cover ends', v.name, 'Insurance', 'vessels'); });
  (DB.crew || []).forEach(function (m) { if (!m) return; [['cexp', 'COC'], ['mexp', 'Medical'], ['pexp', 'Passport']].forEach(function (k) { add(m[k[0]], k[1] + ' expires', m.name + (m.vessel ? ' · ' + vname(m.vessel) : ''), 'Crew', 'crew'); }); });
  (DB.vehicles || []).forEach(function (v) {
    if (!v) return; var who = v.regNo || v.model || 'Vehicle';
    [['rcExpiry', 'RC'], ['insExpiry', 'Insurance'], ['pucExpiry', 'PUC'], ['fitExpiry', 'Fitness']].forEach(function (k) { add(v[k[0]], k[1] + ' expires', who, 'Vehicle', 'vehicles'); });
    (v.extraDocs || []).forEach(function (d) { if (d && d.expiry) add(d.expiry, d.label + ' expires', who, 'Vehicle', 'vehicles'); });
  });
  (DB.surveyApplications || []).forEach(function (r) { if (r && r.surveyDate && /Applied|Scheduled/.test(r.status)) add(r.surveyDate, r.surveyType + ' (' + r.status + ')', vname(r.vessel), 'Survey', 'survey-applied'); });
  (DB.rationOrders || []).forEach(function (o) { if (o && (o.status === 'Ordered' || o.status === 'Sent to vessel')) out.push({ date: o.date, days: -Math.round((t0 - new Date((o.date || today()) + 'T00:00:00')) / 86400000), what: 'Ration ' + (o.ref || '') + ' — ' + (o.status === 'Ordered' ? 'handover pending' : 'not yet received on board'), who: vname(o.vessel), kind: 'Ration', page: 'ration' }); });
  return out.sort(function (a, b) { return a.days - b.days; });
}
function renderDuePage() {
  var host = document.getElementById('p-due'); if (!host) return;
  var days = window.__twDueDays || 60, items = twDueItems(days), kinds = {};
  items.forEach(function (i) { kinds[i.kind] = (kinds[i.kind] || 0) + 1; });
  var f = window.__twDueKind || '';
  var shown = items.filter(function (i) { return !f || i.kind === f; });
  var over = items.filter(function (i) { return i.days < 0; }).length, week = items.filter(function (i) { return i.days >= 0 && i.days <= 7; }).length;
  host.innerHTML = '<div class="page-hdr"><div><div class="page-hdr-title">⏰ Due & overdue</div><div style="font-size:11px;color:var(--t3)">Certificates, endorsements, insurance, crew documents, vehicles, surveys and ration — in one list.</div></div>'
    + '<div style="display:flex;gap:6px;flex-wrap:wrap"><select class="fi" style="width:auto" onchange="window.__twDueDays=+this.value;renderDuePage()">' + [30, 60, 90, 180].map(function (d) { return '<option value="' + d + '"' + (d === days ? ' selected' : '') + '>Next ' + d + ' days</option>'; }).join('') + '</select>'
    + '<button class="btn btn-outline btn-sm" onclick="twDueWhatsApp()">📲 WhatsApp summary</button><button class="btn btn-outline btn-sm" onclick="twDueExcel()">📊 Excel</button><button class="btn btn-outline btn-sm" onclick="twMonthlyReport()">📑 Monthly vessel report</button><button class="btn btn-ghost btn-sm" onclick="twCleanupTestData()">🧹 Test data</button></div></div>'
    + '<div style="display:flex;gap:10px;margin-bottom:10px;flex-wrap:wrap"><div class="data-card" style="padding:10px 16px;border-left:4px solid var(--err)"><div style="font-size:22px;font-weight:800;color:var(--err)">' + over + '</div><div style="font-size:11px">Overdue</div></div><div class="data-card" style="padding:10px 16px;border-left:4px solid var(--warn)"><div style="font-size:22px;font-weight:800;color:var(--warn)">' + week + '</div><div style="font-size:11px">Due within 7 days</div></div><div class="data-card" style="padding:10px 16px;border-left:4px solid var(--accent)"><div style="font-size:22px;font-weight:800;color:var(--accent)">' + items.length + '</div><div style="font-size:11px">Total in ' + days + ' days</div></div></div>'
    + '<div style="display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap"><button class="btn btn-sm ' + (!f ? 'btn-primary' : 'btn-outline') + '" onclick="window.__twDueKind=\'\';renderDuePage()">All (' + items.length + ')</button>' + Object.keys(kinds).map(function (k) { return '<button class="btn btn-sm ' + (f === k ? 'btn-primary' : 'btn-outline') + '" onclick="window.__twDueKind=\'' + k + '\';renderDuePage()">' + k + ' (' + kinds[k] + ')</button>'; }).join('') + '</div>'
    + (shown.length ? '<div class="data-card" style="padding:0;overflow:auto"><table class="tw-reg-table" style="width:100%;border-collapse:collapse"><thead><tr><th>When</th><th>What</th><th>Vessel / person</th><th>Type</th><th></th></tr></thead><tbody>' + shown.map(function (i) {
        var c = i.days < 0 ? 'var(--err)' : i.days <= 7 ? 'var(--warn)' : i.days <= 30 ? 'var(--accent)' : 'var(--t3)';
        var when = i.days < 0 ? Math.abs(i.days) + ' day(s) overdue' : i.days === 0 ? 'Today' : 'in ' + i.days + ' day(s)';
        return '<tr><td style="white-space:nowrap"><b style="color:' + c + '">' + when + '</b><div style="font-size:10px;color:var(--t3)">' + fmtDate(i.date) + '</div></td><td>' + twEsc(i.what) + '</td><td>' + twEsc(i.who) + '</td><td>' + twEsc(i.kind) + '</td><td><button class="btn btn-ghost btn-sm" onclick="go(\'' + i.page + '\')">Open →</button></td></tr>';
      }).join('') + '</tbody></table></div>' : '<div class="empty">Nothing due in the next ' + days + ' days ✓</div>');
  twDueBadge(over + week);
}
function twDueBadge(n) {
  if (n == null) { var it = twDueItems(60); n = it.filter(function (i) { return i.days <= 7; }).length; }
  var nav = document.querySelector('.nav-item[data-page="due"]'); if (!nav) return;
  var b = nav.querySelector('.tw-unread'); if (!b) { b = document.createElement('span'); b.className = 'tw-unread'; b.style.marginLeft = 'auto'; nav.appendChild(b); }
  b.textContent = n; b.style.display = n ? '' : 'none';
}
function twDueText() {
  var it = twDueItems(30), lines = ['*TugWatch — due list ' + fmtDate(today()) + '*'];
  var sec = function (title, arr) { if (!arr.length) return; lines.push('', '*' + title + '*'); arr.slice(0, 25).forEach(function (i) { lines.push('• ' + i.what + ' — ' + i.who + ' (' + (i.days < 0 ? Math.abs(i.days) + 'd overdue' : i.days === 0 ? 'today' : fmtDate(i.date)) + ')'); }); };
  sec('🔴 Overdue', it.filter(function (i) { return i.days < 0; }));
  sec('🟠 Within 7 days', it.filter(function (i) { return i.days >= 0 && i.days <= 7; }));
  sec('🔵 Within 30 days', it.filter(function (i) { return i.days > 7; }));
  if (lines.length === 1) lines.push('Nothing due in the next 30 days ✓');
  return lines.join('\n');
}
function twDueWhatsApp() { window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(twDueText()), '_blank'); }
function twDueExcel() { var it = twDueItems(window.__twDueDays || 60); twExcelDownload([{ name: 'Due', rows: [['Date', 'Days', 'What', 'Vessel / person', 'Type']].concat(it.map(function (i) { return [i.date, i.days, i.what, i.who, i.kind]; })) }], 'TugWatch_Due_' + today()); }

/* ───────────── 6. Monthly vessel report (Excel) ───────────── */
function twMonthlyReport() {
  var m = prompt('Month for the report (YYYY-MM):', today().slice(0, 7)); if (!m || !/^\d{4}-\d{2}$/.test(m)) return;
  var inM = function (d) { return String(d || '').slice(0, 7) === m; };
  var vs = (DB.vessels || []).filter(Boolean);
  var summary = [['Vessel', 'Bunker received (L)', 'Bunker cost (₹)', 'Running hours', 'Voyages', 'NDCs', 'Port clearances', 'Ration cost (₹)', 'Crew on board', 'Certificates expiring ≤ 60 days', 'Location']];
  vs.forEach(function (v) {
    var bk = (DB.bunkerReceipts || []).filter(function (r) { return r && r.vessel === v.id && inM(r.date); });
    var rh = (DB.rhManualEntries || []).filter(function (r) { return r && r.vessel === v.id && inM(r.date); });
    var rat = (DB.rationOrders || []).filter(function (r) { return r && r.vessel === v.id && inM(r.date) && r.status !== 'Cancelled'; });
    var exp = (DB.certs || []).filter(function (c) { if (!c || c.vessel !== v.id || !c.expiry) return false; var d = (new Date(c.expiry) - new Date()) / 86400000; return d <= 60; });
    summary.push([v.name, bk.reduce(function (s, r) { return s + (+r.qty || 0); }, 0), bk.reduce(function (s, r) { return s + (+r.total || 0); }, 0), rh.reduce(function (s, r) { return s + (+r.hrs || 0); }, 0),
      (DB.voyages || []).filter(function (r) { return r && r.vessel === v.id && inM(r.dep || r.arr); }).length,
      (DB.ndcRecords || []).filter(function (r) { return r && r.vessel === v.id && inM(r.issueDate); }).length,
      (DB.portClearances || []).filter(function (r) { return r && r.vessel === v.id && inM(r.issueDate); }).length,
      rat.reduce(function (s, r) { return s + (+r.total || 0); }, 0),
      (DB.crew || []).filter(function (c) { return c && c.vessel === v.id && !c.signOff; }).length, exp.length, v.stationed || '']);
  });
  var sheet = function (name, col, cols, dateKey) {
    var rows = (DB[col] || []).filter(function (r) { return r && inM(r[dateKey]); });
    return { name: name, rows: [cols.map(function (c) { return c[1]; })].concat(rows.map(function (r) { return cols.map(function (c) { var x = r[c[0]]; return c[0] === 'vessel' ? vname(x) : (x == null ? '' : x); }); })) };
  };
  twExcelDownload([
    { name: 'Summary', rows: summary },
    sheet('Bunker', 'bunkerReceipts', [['date', 'Date'], ['vessel', 'Vessel'], ['receiptNo', 'Receipt'], ['supplier', 'Supplier'], ['grade', 'Grade'], ['qty', 'Qty (L)'], ['rate', 'Rate'], ['total', 'Amount']], 'date'),
    sheet('Running hours', 'rhManualEntries', [['date', 'Date'], ['vessel', 'Vessel'], ['hrs', 'Hours'], ['note', 'Note']], 'date'),
    sheet('Voyages', 'voyages', [['dep', 'Departed'], ['arr', 'Arrived'], ['vessel', 'Vessel'], ['from', 'From'], ['to', 'To'], ['cargo', 'Tow / cargo']], 'dep'),
    sheet('NDC', 'ndcRecords', [['issueDate', 'Issued'], ['vessel', 'Vessel'], ['ndcNo', 'NDC No.'], ['issuedBy', 'Issued by'], ['fromPort', 'From'], ['toPort', 'To'], ['sailDate', 'Sailing']], 'issueDate'),
    sheet('Port clearance', 'portClearances', [['issueDate', 'Issued'], ['vessel', 'Vessel'], ['pcNo', 'PC No.'], ['issuedBy', 'Issued by'], ['fromPort', 'From'], ['toPort', 'To'], ['sailDate', 'Sailing']], 'issueDate'),
    sheet('Ration', 'rationOrders', [['date', 'Date'], ['vessel', 'Vessel'], ['ref', 'Ref'], ['vendor', 'Vendor'], ['status', 'Status'], ['total', 'Amount']], 'date')
  ], 'TugWatch_Monthly_Report_' + m);
}

/* ───────────── 7. Test data clean-up ───────────── */
var TW_TEST_NAMES = /\b(DEMO|TEST|SAMPLE|DUMMY)\b|RAHIM ANSARI|SANTOSH SHARMA|RAJESH JHA|DILIP VAGHELA|SAARVIN 1\b/i;
function twFindTestData() {
  var out = [];
  ['crew', 'vessels', 'certs', 'requests', 'vehicles', 'companies', 'bunkerReceipts', 'voyages', 'defs', 'maintenance'].forEach(function (col) {
    (DB[col] || []).forEach(function (r) { if (!r) return; var label = r.name || r.item || r.title || r.regNo || r.ref || r.receiptNo || ''; if (TW_TEST_NAMES.test(label + ' ' + (r.ref || ''))) out.push({ col: col, id: r.id, label: label }); });
  });
  return out;
}
function twCleanupTestData() {
  if (!CU || CU.role !== 'master') { uiAlert('Only the Master Admin can clean up test data.'); return; }
  var found = twFindTestData(), old = document.getElementById('tw-clean'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-clean'; m.className = 'overlay on'; m.style.zIndex = 10060;
  m.innerHTML = '<div class="modal" style="max-width:640px"><div class="modal-title">🧹 Test / demo data</div><div class="modal-sub">Records whose name looks like demo or test data. Tick what to remove — it goes to the Recycle Bin, so it can be restored.</div>'
    + (found.length ? '<div style="max-height:50vh;overflow:auto">' + found.map(function (f, i) { return '<label style="display:flex;gap:8px;padding:6px 0;border-bottom:1px solid var(--b1);font-size:13px"><input type="checkbox" data-i="' + i + '" checked> <b>' + twEsc(f.label) + '</b> <span style="color:var(--t3)">(' + f.col + ')</span></label>'; }).join('') + '</div>' : '<div class="empty">No demo or test records found ✓</div>')
    + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-clean\').remove()">Close</button>' + (found.length ? '<button class="btn btn-danger" onclick="twCleanupDo()">Remove ticked</button>' : '') + '</div></div>';
  document.body.appendChild(m); window.__twCleanFound = found;
}
function twCleanupDo() {
  var found = window.__twCleanFound || [], pick = [].filter.call(document.querySelectorAll('#tw-clean [data-i]'), function (c) { return c.checked; }).map(function (c) { return found[+c.dataset.i]; });
  if (!pick.length || !confirm('Remove ' + pick.length + ' record(s)? They go to the Recycle Bin.')) return;
  if (window.TWSync && TWSync.allowMassChange) TWSync.allowMassChange(60000);
  pick.forEach(function (f) {
    var arr = DB[f.col] || [], i = -1; arr.forEach(function (r, j) { if (r && r.id === f.id) i = j; }); if (i < 0) return;
    var item = arr[i];
    try { if (typeof recordToRecentDeletes === 'function') recordToRecentDeletes(f.col, item, f.label); } catch (e) {}
    arr.splice(i, 1);
  });
  saveDB(); audit('Test data removed: ' + pick.map(function (f) { return f.label; }).join(', '), 'var(--warn)');
  document.getElementById('tw-clean').remove(); toast(pick.length + ' record(s) moved to the Recycle Bin ✓', 'var(--ok)');
  var on = document.querySelector('.page.on'); if (on && typeof PAGE_HOOKS !== 'undefined' && window[PAGE_HOOKS[on.id.slice(2)]]) window[PAGE_HOOKS[on.id.slice(2)]]();
}
Object.assign(window, { renderDuePage: renderDuePage, twDueWhatsApp: twDueWhatsApp, twDueExcel: twDueExcel, twMonthlyReport: twMonthlyReport, twCleanupTestData: twCleanupTestData, twCleanupDo: twCleanupDo, twDueItems: twDueItems });

/* page + menu */
(function () {
  if (typeof PAGE_TITLES !== 'undefined') PAGE_TITLES.due = 'Due & overdue';
  if (typeof PAGE_HOOKS !== 'undefined') PAGE_HOOKS.due = 'renderDuePage';
  if (typeof ALWAYS_VISIBLE_PAGES !== 'undefined' && ALWAYS_VISIBLE_PAGES.indexOf('due') < 0) ALWAYS_VISIBLE_PAGES.push('due');
  function addNav() {
    var dash = document.getElementById('p-dashboard'), anchor = document.querySelector('.nav-item[data-page="dashboard"]');
    if (dash && !document.getElementById('p-due')) { var pg = document.createElement('div'); pg.className = 'page'; pg.id = 'p-due'; dash.parentNode.appendChild(pg); }
    if (anchor && !document.querySelector('.nav-item[data-page="due"]')) {
      var n = document.createElement('div'); n.className = 'nav-item'; n.setAttribute('data-page', 'due');
      n.innerHTML = '<span style="width:18px;text-align:center;font-size:14px">⏰</span>Due & overdue';
      anchor.parentNode.insertBefore(n, anchor.nextSibling);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addNav); else addNav();
  setInterval(function () { try { if (CU) twDueBadge(); } catch (e) {} }, 60000);
  setTimeout(function () { try { if (CU) twDueBadge(); } catch (e) {} }, 8000);
})();
