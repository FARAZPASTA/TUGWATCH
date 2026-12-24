/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.8
   • Deleted records stay deleted (Recycle-Bin deletions are deliberate)
   • Vessel record tidied: one place per item, units (m / mm / Kn / T / kW), kW + BHP,
     generators under Machinery, one insurance section (H&M + P&I), solar power, amounts as 10,00,000/-
   • Vessel profile "Specifications" tab = the full grouped details (same as the spec sheet)
   • Survey Applied → Approved: asks to upload the certificate and updates the vessel
   • Menu icons drawn like the rest (no coloured emoji)
   • Vehicle form: any number of extra documents while adding
   • Filters & Parts: quick filters and "Request" a part
   ═══════════════════════════════════════════════════════════════════════ */

/* ───────────── 1. Deletions are deliberate ───────────── */
(function () {
  if (typeof recordToRecentDeletes !== 'function') return;
  var o = recordToRecentDeletes;
  recordToRecentDeletes = window.recordToRecentDeletes = function () {
    if (window.TWSync && TWSync.allowMassChange) TWSync.allowMassChange(2 * 60 * 1000);
    return o.apply(this, arguments);
  };
})();

/* ───────────── 2. Amount formatting ───────────── */
function twAmt(x, cur) {
  var n = Number(String(x == null ? '' : x).replace(/[^0-9.\-]/g, '')); if (!x && x !== 0 || isNaN(n)) return '';
  var s = Math.round(n).toLocaleString('en-IN');
  return (cur ? (String(cur).toUpperCase() === 'INR' ? '₹ ' : String(cur).toUpperCase() + ' ') : '') + s + '/-';
}
window.twAmt = twAmt;

/* ───────────── 3. Vessel record ───────────── */
/* [key, label, type, section-in-the-edit-form] — sections match the existing headings */
TW_VESSEL_EXTRA = [
  ['Identity', [['prefix', 'Name prefix (M.V. / M.T. / TUG… blank = none)'], ['imo', 'IMO No.'], ['officialNo', 'Official No.'], ['regNum', 'Registration No.'], ['company', 'Owner company', 'company'], ['cat', 'Category', 'cat'], ['callsign', 'Call sign'], ['mmsi', 'MMSI'], ['notation', 'Class notation'], ['classSociety', 'Classification society'], ['classNo', 'Class No.'], ['builder', 'Builder'], ['yardno', 'Yard No.'], ['keelLaid', 'Keel laid', 'date'], ['delivered', 'Delivered', 'date'], ['stationed', 'Present location'], ['gdrive', 'Drive folder link', 'url']], 'Registry & Status'],
  ['Rebuilt / converted', [['rebuilt', 'Year rebuilt', 'number'], ['rebuiltYard', 'Rebuilt at (yard / place)'], ['rebuiltWhat', 'What was rebuilt / converted from'], ['rebuiltRef', 'Approval / survey reference']], 'Registry & Status'],
  ['Dimensions (extra)', [['lwl', 'Length WL (m)', 'number'], ['scandraft', 'Scantling draft (m)', 'number']], 'Tonnage'],
  ['Engine & power', [['engineKw', 'Engine power (kW)', 'number'], ['engineCount', 'No. of main engines', 'number'], ['gearbox', 'Gearbox (make / ratio)'], ['propulsion', 'Propulsion (twin screw / ASD / Voith…)'], ['propDiaMm', 'Propeller dia (mm)', 'number'], ['shaThk', 'Shaft dia (mm)', 'number'], ['nozzle', 'Kort nozzle'], ['bowThruster', 'Bow thruster'], ['steer', 'Steering gear'], ['rudder', 'Rudder']], 'Insurance'],
  ['Generators', [['dgcount', 'No. of generators', 'number'], ['gensetMake', 'Generator make / model'], ['gensetKw', 'Generator output (kW each)', 'number'], ['emGen', 'Emergency generator'], ['shorePower', 'Shore power']], 'Insurance'],
  ['Performance', [['ecoSpeed', 'Service speed (Kn)', 'number'], ['fuelHr', 'Fuel use at service (L/hr)', 'number'], ['range', 'Range (nm)', 'number'], ['endurance', 'Endurance (days)', 'number']], 'Insurance'],
  ['Deck & towing', [['towhook', 'Tow hook (T)'], ['winch', 'Towing winch'], ['windlassMotor', 'Windlass motor'], ['anchorCount', 'Anchors (no.)', 'number'], ['anchorWt', 'Anchor weight (kg)', 'number'], ['chainDia', 'Chain dia (mm)', 'number'], ['chainLen', 'Chain length (m)', 'number']]],
  ['Fire fighting & pollution', [['fifiClass', 'FiFi class'], ['fifiPump', 'FiFi pump (m³/h)', 'number'], ['monitors', 'Monitors (no. × m³/h)'], ['fireEquip', 'Fire fighting equipment'], ['dispersant', 'Oil dispersant system'], ['boom', 'Oil boom / skimmer']]],
  ['Tanks & accommodation', [['tankFuel', 'Fuel tank (L)', 'number'], ['tankFw', 'Fresh water tank (L)', 'number'], ['accommodation', 'Accommodation'], ['crewCapacity', 'Crew capacity', 'number'], ['berths', 'Berths / cabins']]],
  ['Navigation & radio', [['radarMake', 'Radar make'], ['radarModel', 'Radar model'], ['radarSr', 'Radar Sr. No.'], ['gpsMake', 'GPS make'], ['gpsModel', 'GPS model'], ['gpsSr', 'GPS Sr. No.'], ['aisClass', 'AIS class'], ['aisMake', 'AIS make'], ['aisSr', 'AIS Sr. No.'], ['echoMake', 'Echo sounder make'], ['echoModel', 'Echo sounder model'], ['echoSr', 'Echo sounder Sr. No.'], ['epirbMake', 'EPIRB make'], ['epirbModel', 'EPIRB model'], ['epirbSr', 'EPIRB Sr. No.'], ['sartMake', 'SART make'], ['sartModel', 'SART model'], ['sartSr', 'SART Sr. No.']]],
  ['Solar power', [['solarMake', 'Solar panels — make / model'], ['solarQty', 'No. of panels', 'number'], ['solarWp', 'Panel rating (W each)', 'number'], ['solarKw', 'Total solar (kW)', 'number'], ['inverterMake', 'Inverter make / model'], ['inverterSr', 'Inverter Sr. No.'], ['inverterKw', 'Inverter rating (kW)', 'number'], ['controllerMake', 'Charge controller'], ['batteryType', 'Battery type'], ['batteryQty', 'No. of batteries', 'number'], ['batteryAh', 'Battery (Ah / V)'], ['solarInstalled', 'Installed on', 'date'], ['solarBy', 'Installed by / warranty']]],
  ['Hull & Machinery insurance', [['hmInsurer', 'Insurer'], ['hmPolicy', 'Policy No.'], ['hmCurrency', 'Currency', 'cur'], ['hmSumInsured', 'Sum insured', 'amount'], ['hmPremium', 'Premium', 'amount'], ['hmDeductible', 'Deductible', 'amount'], ['hmFrom', 'Cover from', 'date'], ['hmTo', 'Cover to', 'date'], ['hmBroker', 'Broker / agent']]],
  ['P&I cover', [['piClub', 'P&I club / insurer'], ['piPolno', 'Certificate / policy No.'], ['piEntry', 'Entry (Owner / Charterer)'], ['piCurrency', 'Currency', 'cur'], ['piSumUsd', 'Limit of liability', 'amount'], ['piPremium', 'Premium', 'amount'], ['piDeductible', 'Deductible', 'amount'], ['piFrom', 'Cover from', 'date'], ['piExpiry', 'Cover to', 'date'], ['piBroker', 'Broker / agent']]],
  ['Class & ownership', [['ownerName', 'Registered owner'], ['managerName', 'Ship manager / operator']]]
];
/* old single fields folded into the tidy ones (kept in step so older screens still show them) */
function twVesselMigrate(v) {
  if (!v) return false; var ch = false, set = function (k, x) { if ((v[k] == null || v[k] === '' || v[k] === 0) && x != null && x !== '' && x !== 0) { v[k] = x; ch = true; } };
  set('hmInsurer', v.insurer); set('hmPolicy', v.policy); set('hmSumInsured', v.insval); set('hmTo', v.insexp);
  if (v.pro && +v.pro > 0) set('propDiaMm', Math.round(+v.pro * (+v.pro < 20 ? 1000 : 1)));
  if (v.sha && +v.sha > 0) set('shaThk', Math.round(+v.sha * (+v.sha < 20 ? 1000 : 1)));
  if (v.hp && +v.hp > 0) set('engineKw', Math.round(+v.hp * 0.7457));
  return ch;
}
function twFmtAmtHint(el, cur) { var h = el.parentNode.querySelector('.tw-amt-h'); if (!h) { h = document.createElement('div'); h.className = 'tw-amt-h'; h.style.cssText = 'font-size:11px;color:var(--accent);margin-top:2px;font-weight:700'; el.parentNode.appendChild(h); } h.textContent = el.value ? twAmt(el.value, cur) : ''; }
TW_VESSEL_EXTRA_HTML = null;
twVesselExtraHtml = window.twVesselExtraHtml = function (r) { return ''; };   // replaced by section-aware insertion below
/* 9.82: each number box gets its own example (it used to say "350 KG" everywhere) */
var TW_NUM_HINT = { lwl: '24.5', scandraft: '3.2', engineKw: '1200', engineCount: '2', propDiaMm: '1800', shaThk: '160', dgcount: '2', gensetKw: '60',
  ecoSpeed: '10', fuelHr: '180', range: '1500', endurance: '10', anchorCount: '2', anchorWt: '350', chainDia: '28', chainLen: '220', fifiPump: '1200',
  tankFuel: '60000', tankFw: '20000', crewCapacity: '8', solarQty: '12', solarWp: '550', solarKw: '6.6', inverterKw: '5', batteryQty: '8' };
function twNumHint(k, label) {
  var v = TW_NUM_HINT[k]; if (!v) return 'Number';
  var u = (String(label || '').match(/\(([^)]+)\)\s*$/) || [])[1] || '';
  u = u.replace(/\s*each$/i, '').replace(/^no\.?$/i, '');
  return 'e.g. ' + v + (u ? ' ' + u : '');
}
window.twNumHint = twNumHint;

(function () {
  if (typeof openEdit !== 'function') return;
  var orig = openEdit;
  openEdit = window.openEdit = function (module) {
    var res = orig.apply(this, arguments);
    if (module !== 'vessel' || typeof editCtx === 'undefined' || !editCtx) return res;
    try {
      var r = DB.vessels[editCtx.idx]; if (!r) return res; twVesselMigrate(r);
      /* number boxes threw away anything typed with a unit ("350 KG", "5000 LTRS") — they are plain text boxes now */
      document.querySelectorAll('#edit-body input[type=number]').forEach(function (e) { e.type = 'text'; e.setAttribute('inputmode', 'decimal'); });
      var body = document.getElementById('edit-body'); if (!body) return res;
      body.querySelectorAll('.tw-vx').forEach(function (e) { e.remove(); });
      /* duplicates in the old form: one place only */
      ['ed-insurer', 'ed-policy', 'ed-insval', 'ed-insexp', 'ed-sha', 'ed-pro'].forEach(function (id) { var e = document.getElementById(id); if (e) { var fg = e.closest('.fg'); if (fg) fg.style.display = 'none'; } });
      var heads = [].filter.call(body.children, function (e) { return e.tagName === 'DIV' && /uppercase/.test(e.getAttribute('style') || '') && !e.classList.contains('fr2'); });
      heads.forEach(function (h) { if (/^Insurance$/i.test(h.textContent.trim())) h.style.display = 'none'; });
      var lbl = function (id, t) { var e = document.getElementById(id); if (e) { var l = e.closest('.fg') && e.closest('.fg').querySelector('.fl'); if (l) l.textContent = t; } };
      lbl('ed-hp', 'Engine power (BHP)'); lbl('ed-spd', 'Max speed (Kn)'); lbl('ed-bp', 'Bollard pull (T)'); lbl('ed-len', 'Length OA (m)'); lbl('ed-bre', 'Breadth (m)'); lbl('ed-hgt', 'Depth (m)'); lbl('ed-dra', 'Draft (m)');
      var catOpts = [].map.call((document.getElementById('v-cat') || { options: [] }).options, function (o) { return o.value; }).filter(Boolean);
      TW_VESSEL_EXTRA.forEach(function (g) {
        var cells = g[1].filter(function (f) { return !document.getElementById('ed-' + f[0]); }).map(function (f) {
          var k = f[0], v = r[k] == null ? '' : r[k], t = f[2], input;
          if (t === 'company') input = '<select class="fi" id="edx-' + k + '"><option value="">—</option>' + (DB.companies || []).filter(Boolean).map(function (c) { return '<option value="' + twEsc(c.id) + '"' + (c.id === v ? ' selected' : '') + '>' + twEsc(c.name || c.id) + '</option>'; }).join('') + '</select>';
          else if (t === 'cat' && catOpts.length) input = '<select class="fi" id="edx-' + k + '"><option value="">—</option>' + catOpts.concat(v && catOpts.indexOf(v) < 0 ? [v] : []).map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + twEsc(o) + '</option>'; }).join('') + '</select>';
          else if (t === 'cur') input = '<select class="fi" id="edx-' + k + '">' + ['INR', 'USD', 'EUR', 'GBP'].map(function (c) { return '<option' + ((v || (k === 'piCurrency' ? 'USD' : 'INR')) === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select>';
          else if (t === 'amount') input = '<input class="fi" id="edx-' + k + '" inputmode="numeric" value="' + twEsc(v) + '" oninput="this.value=this.value.replace(/[^0-9.]/g,\'\');twFmtAmtHint(this,(document.getElementById(\'edx-' + (k.indexOf('pi') === 0 ? 'piCurrency' : 'hmCurrency') + '\')||{}).value)"><div class="tw-amt-h" style="font-size:11px;color:var(--accent);margin-top:2px;font-weight:700">' + (v ? twAmt(v, r[k.indexOf('pi') === 0 ? 'piCurrency' : 'hmCurrency'] || (k.indexOf('pi') === 0 ? 'USD' : 'INR')) : '') + '</div>';
          else input = '<input class="fi" id="edx-' + k + '"' + (t === 'number' ? ' inputmode="decimal" placeholder="' + twEsc(twNumHint(k, f[1])) + '"' : '') + ' type="' + (t === 'date' || t === 'url' ? t : 'text') + '" value="' + twEsc(v) + '"' + (t === 'url' ? ' data-nocaps' : '') + (t === 'number' ? ' step="any"' : '') + '>';
          return '<div class="fg"><label class="fl">' + twEsc(f[1]) + '</label>' + input + '</div>';
        });
        if (!cells.length) return;
        var rows = []; for (var i = 0; i < cells.length; i += 2) rows.push('<div class="fr2 tw-vx">' + cells[i] + (cells[i + 1] || '<div></div>') + '</div>');
        var html = '<div class="tw-sec tw-vx">' + twEsc(g[0]) + '</div>' + rows.join('');
        var target = g[2] ? heads.filter(function (h) { return h.textContent.trim().toLowerCase() === g[2].toLowerCase().replace('&amp;', '&'); })[0] : null;
        if (target) target.insertAdjacentHTML('beforebegin', html); else body.insertAdjacentHTML('beforeend', html);
      });
      /* kW ⇄ BHP */
      var hp = document.getElementById('ed-hp'), kw = document.getElementById('edx-engineKw');
      if (hp && kw) { hp.addEventListener('input', function () { if (+hp.value > 0) kw.value = Math.round(+hp.value * 0.7457); }); kw.addEventListener('input', function () { if (+kw.value > 0) hp.value = Math.round(+kw.value * 1.341); }); }
      body.scrollTop = 0;
    } catch (e) { console.warn('vessel edit', e); }
    return res;
  };
})();
(function () {
  if (typeof saveEdit !== 'function') return;
  var orig = saveEdit;
  saveEdit = window.saveEdit = function () {
    var r0 = (typeof editCtx !== 'undefined' && editCtx && editCtx.module === 'vessel') ? DB.vessels[editCtx.idx] : null;
    var vid = r0 && r0.id, extra = null;
    if (vid) { extra = {}; document.querySelectorAll('#edit-body [id^="edx-"]').forEach(function (el) { extra[el.id.slice(4)] = el.value.trim(); }); }
    var res = orig.apply(this, arguments);
    if (!vid) return res;
    var stillOpen = (document.getElementById('m-edit') || { classList: { contains: function () { return false; } } }).classList.contains('on');
    if (stillOpen) return res;
    var v = (DB.vessels || []).filter(function (x) { return x && x.id === vid; })[0];
    if (v) {
      Object.keys(extra).forEach(function (k) { v[k] = extra[k]; });
      /* keep the older single fields in step */
      v.insurer = v.hmInsurer || v.insurer; v.policy = v.hmPolicy || v.policy; v.insval = v.hmSumInsured || v.insval; v.insexp = v.hmTo || v.insexp;
      if (+v.propDiaMm > 0) v.pro = +v.propDiaMm / 1000; if (+v.shaThk > 0) v.sha = +v.shaThk / 1000;
      if (extra.officialNo && !v.imo) v.imo = extra.officialNo;
      saveDB(); if (typeof renderVessels === 'function') renderVessels();
    }
    return res;
  };
})();

/* ───────────── 4. Spec sheet + profile with the real field names ───────────── */
TW_SPEC_GROUPS = [
  ['Principal particulars', [['name', 'Vessel name'], ['type', 'Type'], ['cat', 'Category'], ['desc', 'Description'], ['officialNo', 'Official No.'], ['imo', 'IMO No.'], ['regNum', 'Registration No.'], ['callsign', 'Call sign'], ['mmsi', 'MMSI'], ['flag', 'Flag'], ['portreg', 'Port of registry'], ['built', 'Year built'], ['rebuilt', 'Year rebuilt'], ['rebuiltYard', 'Rebuilt at'], ['rebuiltWhat', 'Rebuild / conversion'], ['rebuiltRef', 'Rebuild approval ref.'], ['builder', 'Builder'], ['yardno', 'Yard No.'], ['classSociety', 'Class'], ['notation', 'Class notation'], ['status', 'Status'], ['stationed', 'Present location']]],
  ['Dimensions (m) & tonnage', [['len', 'Length overall', 'm'], ['lwl', 'Length WL', 'm'], ['bre', 'Breadth', 'm'], ['hgt', 'Depth', 'm'], ['dra', 'Draft', 'm'], ['scandraft', 'Scantling draft', 'm'], ['grt', 'Gross tonnage'], ['nrt', 'Net tonnage'], ['dwt', 'Deadweight', 'T']]],
  ['Performance', [['bp', 'Bollard pull', 'T'], ['spd', 'Max speed', 'Kn'], ['ecoSpeed', 'Service speed', 'Kn'], ['fuelHr', 'Fuel use at service', 'L/hr'], ['range', 'Range', 'nm'], ['endurance', 'Endurance', 'days']]],
  ['Engine & propulsion', [['hp', 'Engine power', 'BHP'], ['engineKw', 'Engine power', 'kW'], ['engineCount', 'No. of main engines'], ['engmodel', 'Main engine make / model'], ['gearbox', 'Gearbox'], ['propulsion', 'Propulsion'], ['propDiaMm', 'Propeller dia', 'mm'], ['shaThk', 'Shaft dia', 'mm'], ['nozzle', 'Kort nozzle'], ['bowThruster', 'Bow thruster'], ['steer', 'Steering gear'], ['rudder', 'Rudder']]],
  ['Generators', [['dgcount', 'No. of generators'], ['gensetMake', 'Generator make / model'], ['gensetKw', 'Output (each)', 'kW'], ['emGen', 'Emergency generator'], ['shorePower', 'Shore power']]],
  ['Deck & towing', [['towhook', 'Tow hook'], ['winch', 'Towing winch'], ['windlassMotor', 'Windlass'], ['anchorCount', 'Anchors'], ['anchorWt', 'Anchor weight', 'kg'], ['chainDia', 'Chain dia', 'mm'], ['chainLen', 'Chain length', 'm']]],
  ['Fire fighting & pollution', [['fifiClass', 'FiFi class'], ['fifiPump', 'FiFi pump', 'm³/h'], ['monitors', 'Monitors'], ['fireEquip', 'Fire equipment'], ['dispersant', 'Dispersant system'], ['boom', 'Oil boom / skimmer']]],
  ['Capacities & accommodation', [['tankFuel', 'Fuel oil', 'L'], ['tankFw', 'Fresh water', 'L'], ['accommodation', 'Accommodation'], ['crewCapacity', 'Crew capacity'], ['berths', 'Berths / cabins']]],
  ['Navigation & communication', [['radarMake', 'Radar'], ['gpsMake', 'GPS'], ['aisMake', 'AIS'], ['aisClass', 'AIS class'], ['echoMake', 'Echo sounder'], ['epirbMake', 'EPIRB'], ['sartMake', 'SART']]],
  ['Solar power', [['solarMake', 'Panels'], ['solarQty', 'No. of panels'], ['solarWp', 'Panel rating', 'W'], ['solarKw', 'Total solar', 'kW'], ['inverterMake', 'Inverter'], ['inverterSr', 'Inverter Sr. No.'], ['inverterKw', 'Inverter rating', 'kW'], ['controllerMake', 'Charge controller'], ['batteryType', 'Batteries'], ['batteryQty', 'No. of batteries'], ['batteryAh', 'Battery (Ah / V)'], ['solarInstalled', 'Installed on'], ['solarBy', 'Installed by / warranty']]],
  ['Insurance', [['hmInsurer', 'H&M insurer'], ['hmPolicy', 'H&M policy'], ['hmSumInsured', 'H&M sum insured'], ['hmPremium', 'H&M premium'], ['hmTo', 'H&M cover to'], ['piClub', 'P&I club'], ['piPolno', 'P&I certificate'], ['piEntry', 'P&I entry'], ['piSumUsd', 'P&I limit'], ['piExpiry', 'P&I cover to']]],
  ['Ownership & management', [['ownerName', 'Registered owner'], ['managerName', 'Manager / operator']]]
];
twSpecVal = window.twSpecVal = function (v, k, unit) {
  var x = v[k];
  if (k === 'radarMake' || k === 'gpsMake' || k === 'echoMake' || k === 'epirbMake' || k === 'sartMake') { var b = k.replace('Make', ''); x = [v[b + 'Make'], v[b + 'Model'], v[b + 'Sr'] ? 'Sr. ' + v[b + 'Sr'] : ''].filter(Boolean).join(' · '); }
  if (k === 'aisMake') x = [v.aisMake, v.aisSr ? 'Sr. ' + v.aisSr : ''].filter(Boolean).join(' · ');
  if (x == null || x === '' || x === 0 || x === '0') return '';
  if (/^(hmTo|hmFrom|piExpiry|piFrom|keelLaid|delivered|solarInstalled)$/.test(k)) return fmtDate(x);
  if (/^hm(SumInsured|Premium|Deductible)$/.test(k)) return twAmt(x, v.hmCurrency || 'INR');
  if (/^pi(SumUsd|Premium|Deductible)$/.test(k)) return twAmt(x, v.piCurrency || 'USD');
  return String(x) + (unit ? ' ' + unit : '');
};
function twSpecGroupsHtml(v, compact) {
  return TW_SPEC_GROUPS.map(function (g) {
    var rows = g[1].map(function (f) { var val = twSpecVal(v, f[0], f[2]); return val ? [f[1], val] : null; }).filter(Boolean);
    if (!rows.length) return '';
    if (compact) return '<div style="margin-bottom:12px"><div style="font-size:10px;font-weight:800;color:var(--accent);text-transform:uppercase;letter-spacing:.7px;margin-bottom:6px">' + twEsc(g[0]) + '</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:6px">'
      + rows.map(function (r) { return '<div style="background:var(--s2);border-radius:8px;padding:7px 9px"><div style="font-size:10px;color:var(--t3)">' + twEsc(r[0]) + '</div><div style="font-size:12.5px;font-weight:700">' + twEsc(r[1]) + '</div></div>'; }).join('') + '</div></div>';
    var cells = ''; for (var i = 0; i < rows.length; i += 2) cells += '<tr><td style="width:22%;color:#555">' + twEsc(rows[i][0]) + '</td><td style="width:28%;font-weight:700">' + twEsc(rows[i][1]) + '</td><td style="width:22%;color:#555">' + (rows[i + 1] ? twEsc(rows[i + 1][0]) : '') + '</td><td style="width:28%;font-weight:700">' + (rows[i + 1] ? twEsc(rows[i + 1][1]) : '') + '</td></tr>';
    return '<h3 style="font-size:11pt;margin:14px 0 4px;color:#0b2545;border-bottom:2px solid #0b2545;padding-bottom:2px">' + twEsc(g[0]) + '</h3><table style="width:100%;border-collapse:collapse;font-size:9.5pt" border="1" cellpadding="4">' + cells + '</table>';
  }).join('');
}
window.twSpecGroupsHtml = twSpecGroupsHtml;
/* the vessel card's Specifications tab shows everything, grouped */
(function () {
  if (typeof renderVessels !== 'function' || !window.TWCard) return;
  var o = renderVessels;
  renderVessels = window.renderVessels = function () {
    var ch = 0; (DB.vessels || []).forEach(function (v) { if (twVesselMigrate(v)) ch++; }); if (ch) saveDB();
    return o.apply(this, arguments);
  };
  /* 10.0: drawn by the shared vessel-card finisher, only for open cards */
  TWCard.use('specs', function (card, v) {
    (function () {
      var p = card.querySelector('#vt-specs-' + CSS.escape(v.id)); if (!p) return;
      var html = twSpecGroupsHtml(v, true);
      p.innerHTML = '<div style="display:flex;justify-content:flex-end;gap:6px;margin-bottom:8px"><button class="btn btn-outline btn-sm" onclick="event.stopPropagation();openEdit(\'vessel\',DB.vessels.findIndex(function(x){return x&&x.id===\'' + v.id + '\'}))">✏️ Edit details</button><button class="btn btn-primary btn-sm" onclick="event.stopPropagation();twSpecSheet(\'' + v.id + '\')">🖨️ Spec sheet</button></div>' + (html || '<div class="empty">No details yet — click ✏️ Edit details.</div>');
    })();
  }, { on: 'render' });
})();

/* ───────────── 5. Survey Applied → Approved ───────────── */
(function () {
  if (typeof TW_REGISTERS === 'undefined' || !TW_REGISTERS['survey-applied']) return;
  var d = TW_REGISTERS['survey-applied'];
  d.statuses = ['Applied', 'Scheduled', 'Approved', 'Completed', 'Rejected', 'Withdrawn'];
  if (typeof twRegSave !== 'function') return;
  var o = twRegSave;
  twRegSave = window.twRegSave = function (page, id) {
    var before = page === 'survey-applied' && id ? ((DB.surveyApplications || []).filter(function (x) { return x && x.id === id; })[0] || {}).status : null;
    var newStatus = (document.getElementById('trg-status') || {}).value, vessel = (document.getElementById('trg-vessel') || {}).value, type = (document.getElementById('trg-surveyType') || {}).value;
    var res = o.apply(this, arguments);
    if (page !== 'survey-applied') return res;
    if (!/Approved|Completed/.test(newStatus || '') || before === newStatus) return res;
    setTimeout(function () {
      var v = (DB.vessels || []).filter(function (x) { return x && x.id === vessel; })[0]; if (!v) return;
      v.lastSurvey = today(); v.lastSurveyType = type; saveDB();
      if (confirm('✅ ' + type + ' ' + newStatus.toLowerCase() + ' for ' + v.name + '.\n\nUpdate the vessel documents now?\n\nOK = open the certificate to upload the new / endorsed copy.')) {
        var cert = (DB.certs || []).filter(function (c) { return c && c.vessel === vessel && /SURVEY|LOAD LINE|IOPP/i.test(c.name); })[0];
        if (cert && typeof twNextEndorsement === 'function' && twNextEndorsement(cert) && /ANNUAL|INTERMEDIATE/i.test(type)) { go('certificates'); setTimeout(function () { twEndorse(DB.certs.indexOf(cert)); }, 400); }
        else { go('certificates'); setTimeout(function () { openAddCertModal(); var vs = document.getElementById('c-vessel'); if (vs) vs.value = vessel; var pk = document.getElementById('c-pick'); if (pk) { pk.value = 'CERTIFICATE OF SURVEY'; if (typeof twCertPickChange === 'function') twCertPickChange(); } }, 400); }
      }
    }, 2500);
    return res;
  };
})();

/* ───────────── 6. Menu icons drawn like the rest ───────────── */
(function () {
  var I = {
    'survey-applied': '<path d="M9 4h6v3H9zM7 5H5v15h14V5h-2" /><path d="M9 13l2 2 4-4"/>',
    'ndc': '<circle cx="12" cy="5" r="2"/><path d="M12 7v13M6 12H4a8 8 0 0016 0h-2M8 10h8"/>',
    'port-clearance': '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    'chat': '<path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z"/>',
    'due': '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
    'ration': '<path d="M4 11h16a8 8 0 01-16 0zM8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4"/>',
    'crew-list-print': '<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M7 14h10v7H7z"/>',
    'ticker-settings': '<path d="M3 12h4l3-8 4 16 3-8h4"/>'
  };
  function draw() {
    Object.keys(I).forEach(function (p) {
      var n = document.querySelector('.nav-item[data-page="' + p + '"]'); if (!n || n.dataset.twIcon) return;
      var first = n.firstElementChild; if (first && first.tagName === 'svg') { n.dataset.twIcon = 1; return; }
      var svg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + I[p] + '</svg>';
      if (first && first.tagName === 'SPAN' && !first.className) first.outerHTML = svg; else n.insertAdjacentHTML('afterbegin', svg);
      n.dataset.twIcon = 1;
    });
    document.querySelectorAll('.nav-item[onclick^="twOpenSignatures"], .nav-item[onclick^="twOpenSavedDocs"]').forEach(function (n) {
      if (n.dataset.twIcon) return; var f = n.firstElementChild;
      var svg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 17c3 0 4-6 6-6s1 6 4 6 3-4 5-4 3 2 3 2M3 21h18"/></svg>';
      if (f && f.tagName === 'SPAN' && !f.className) f.outerHTML = svg; n.dataset.twIcon = 1;
    });
  }
  setTimeout(draw, 1500); setTimeout(draw, 5000);
})();

/* ───────────── 7. Vehicle form: extra documents while adding ───────────── */
(function () {
  function inject() {
    var rem = document.getElementById('veh-rem'); if (!rem || document.getElementById('veh-x-files')) return;
    var fg = rem.closest('.fg') || rem.parentNode;
    var types = (typeof TW_VEH_DOC_TYPES !== 'undefined' ? TW_VEH_DOC_TYPES : ['PERMIT', 'ROAD TAX', 'DRIVER LICENCE', 'OTHER']);
    fg.insertAdjacentHTML('beforebegin', '<div class="fg"><label class="fl">More documents (permit, road tax, licence, photos…)</label>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><select class="fi" id="veh-x-type" style="width:auto">' + types.map(function (t) { return '<option>' + t + '</option>'; }).join('') + '</select><input class="fi" type="date" id="veh-x-exp" style="width:auto" title="Expiry (if any)"></div>'
      + '<input class="fi fi-file" type="file" id="veh-x-files" multiple accept=".pdf,.jpg,.jpeg,.png" style="margin-top:6px"><div style="font-size:10px;color:var(--t3);margin-top:2px">Choose any number of files. More can be added later from the vehicle card (📎 More documents).</div></div>');
  }
  setInterval(inject, 2000);
  if (typeof saveVehicle === 'function') {
    var o = saveVehicle;
    saveVehicle = window.saveVehicle = function () {
      var fEl = document.getElementById('veh-x-files'), files = fEl && fEl.files ? [].slice.call(fEl.files) : [];
      var reg = (document.getElementById('veh-regNo') || {}).value, label = (document.getElementById('veh-x-type') || {}).value || 'OTHER', exp = (document.getElementById('veh-x-exp') || {}).value || '';
      var res = o.apply(this, arguments);
      if (files.length && reg) {
        var tries = 0, t = setInterval(function () {
          var veh = (DB.vehicles || []).filter(function (x) { return x && String(x.regNo).toUpperCase() === String(reg).toUpperCase(); })[0];
          if (!veh && ++tries < 20) return; clearInterval(t); if (!veh) return;
          twUploadMany(files.map(function (f) { return { file: f, key: 'veh', label: label }; }), 'vehicles/' + reg, function (up) {
            veh.extraDocs = (veh.extraDocs || []).concat(up.map(function (u) { return { id: uid(), label: label, expiry: exp, note: '', name: u.name, url: u.url, type: u.type, at: u.at, by: u.by }; }));
            saveDB(); if (typeof renderVehicles === 'function') renderVehicles(); toast(up.length + ' extra document(s) attached to ' + reg + ' ✓', 'var(--ok)');
          });
          if (fEl) fEl.value = '';
        }, 500);
      }
      return res;
    };
  }
})();

/* ───────────── 8. Filters & Parts ───────────── */
function twPartRequest(id) {
  var p = (DB.partSpecs || []).filter(function (x) { return x && x.id === id; })[0]; if (!p) return;
  var qty = prompt('Request: ' + [p.equipment, p.part].filter(Boolean).join(' — ') + (p.partNo ? '\nPart / ref No.: ' + p.partNo : '') + '\n\nQuantity needed:', p.qty || '1'); if (qty === null) return;
  DB.requests = typeof twCleanList === 'function' ? twCleanList(DB.requests) : (DB.requests || []);
  var ref = typeof reqRefNum === 'function' ? reqRefNum() : 'REQ-' + String(DB.requests.length + 1).padStart(3, '0');
  var item = [p.part || p.equipment, p.partNo ? '(P/N ' + p.partNo + ')' : '', [p.make, p.model].filter(Boolean).join(' '), p.spec || p.size || ''].filter(Boolean).join(' ').toUpperCase();
  DB.requests.push(meta({ id: uid(), ref: ref, date: today(), vessel: p.vessel, item: item, qty: parseFloat(qty) || 1, unit: 'NOS', urg: 'Normal', status: 'Pending', partno: p.partNo || '', partSpecId: p.id, photoUrl: p.photoUrl || '', rem: 'From Filters & Parts: ' + (p.equipment || ''), _by: CU ? CU.name : '', _ts: new Date().toLocaleString('en-IN') }));
  saveDB(); audit('Material request ' + ref + ' raised for ' + item + ' — ' + vname(p.vessel), 'var(--accent)');
  if (typeof pushNotification === 'function') pushNotification('📦 ' + ref + ': ' + item + ' × ' + qty + ' requested for ' + vname(p.vessel), 'info', 'admins');
  toast('Request ' + ref + ' raised ✓', 'var(--ok)');
}
window.twPartRequest = twPartRequest;
(function () {
  if (typeof renderPartSpecs !== 'function') return;
  var o = renderPartSpecs;
  renderPartSpecs = window.renderPartSpecs = function () {
    var r = o.apply(this, arguments);
    var host = document.getElementById('partspec-content'); if (!host || document.getElementById('tw-ps-chips')) return r;
    var chips = ['FILTER', 'BELT', 'IMPELLER', 'SEAL', 'BEARING', 'GASKET', 'ANODE', 'HOSE'];
    host.insertAdjacentHTML('beforebegin', '<div id="tw-ps-chips" style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 10px"><span style="font-size:11px;color:var(--t3);align-self:center">Quick filter:</span>'
      + '<button class="btn btn-outline btn-sm" onclick="var s=document.getElementById(\'ps-search\');s.value=\'\';renderPartSpecs()">All</button>'
      + chips.map(function (c) { return '<button class="btn btn-outline btn-sm" onclick="var s=document.getElementById(\'ps-search\');s.value=\'' + c.toLowerCase() + '\';renderPartSpecs()">' + c.charAt(0) + c.slice(1).toLowerCase() + 's</button>'; }).join('') + '</div>');
    return r;
  };
})();
if (typeof PAGE_TITLES !== 'undefined') PAGE_TITLES['part-specs'] = 'Filters & Parts';
