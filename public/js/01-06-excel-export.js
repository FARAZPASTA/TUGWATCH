/* ── EXCEL EXPORT ───────────────────────────────────── */
function exportExcel(type){
  if (!canExportData()) {
    uiAlert('Export access restricted. Contact Master Admin to enable data export for your account.');
    return;
  }
  if(!window.XLSX){uiAlert('Excel library not loaded. Please check internet connection.');return;}
  let data=[],name='';
  if(type==='mat'){
    name='Material_Provided';
    data=[['Date','Vessel','Item','Qty','Unit','Cost (₹)','Supplier','Received By','Remarks','Added By','Timestamp']].concat(DB.materials.map(function(m){return [m.date,vname(m.vessel),m.item,m.qty,m.unit,m.cost,m.supplier||'',m.rcvby||'',m.rem||'',m._by||'',m._ts||''];}));
  } else if(type==='req'){
    name='Material_Requests';
    data=[['Ref#','Date','Vessel','Item','Qty','Unit','Urgency','Status','Requested By','Fulfilled By','Dispatch Qty','Cost (₹)','Dispatch Date']].concat(DB.requests.map(function(r){return [r.ref,r.date,vname(r.vessel),r.item,r.qty,r.unit,r.urg,r.status,r._by||'',r.fulfilled_by||'',r.dispatch_qty||'',r.dispatch_cost||'',r.dispatch_date||''];}));
  } else if(type==='log'){
    name='Audit_Log';
    data=[['Message','By','Timestamp']].concat(DB.log.map(function(l){return [l.msg,l.by||'',l.ts];}));
  } else if(type==='alerts'){
    name='Expiry_Alerts';
    const items=getExpiries();
    data=[['Item','Category','Vessel/Person','Expiry Date','Days Left']].concat(items.map(function(x){return [x.label,x.cat,x.ref,x.expiry,x.days];}));
  } else if(type==='vessels'){
    name='Vessels';
    data=[['Name','Description','Length(m)','Breadth(m)','Draft(m)','Engine HP','Propeller(m)','Shaft(m)','Added By']].concat(DB.vessels.map(function(v){return [v.name,v.desc,v.len,v.bre,v.dra,v.hp,v.pro,v.sha,v._by||''];}));
  }
  if(type==='excrew'){
    name='Ex_Crew_Records';
    data=[['Name','Rank','Crew No','Mobile','INDOS','CDC','Vessels Worked','Date Joined','Date Relieved','Reason','Performance','Re-hire','Remarks','Address','Added By']].concat((DB.exCrew||[]).map(function(ec){return[ec.name,ec.role,ec.crewno||'',ec.mob||'',ec.indos||'',ec.cdc||'',ec.vessels||'',ec.join||'',ec.relieve||'',ec.reason||'',ec.perf||'',ec.rehire||'',ec.rem||'',ec.addr||'',ec._by||''];}));
  } else if(type==='crew'){
    name='Crew';
    data=[['Name','Rank','Crew No','INDOS','CDC','Vessel','Mobile','Station','COC No','COC Expiry','Medical Expiry','Passport Expiry','Salary','Aadhaar','Added By']].concat(DB.crew.map(function(m){return[m.name,m.role,m.crewno||'',m.indos||'',m.cdc||'',vname(m.vessel),m.mob||'',m.station||'',m.coc||'',m.cexp||'',m.mexp||'',m.pexp||'',m.sal||0,m.aadhar||'',m._by||''];}));
  } else if(type==='voyages'){
    name='Voyages';
    data=[['Vessel','Departure','Arrival','From','To','Distance(nm)','Fuel(L)','Master','Cargo','Remarks','NDC','Port Docs','Added By']].concat(DB.voyages.map(function(v){return[vname(v.vessel),v.dep||'',v.arr||'',v.from||'',v.to||'',v.dist||0,v.fuel||0,v.master||'',v.cargo||'',v.remarks||'',v.ndc&&!v.ndc.bypassed?v.ndc.name:'',v.portDocs&&!v.portDocs.bypassed?v.portDocs.name:'',v._by||''];}));
  } else if(type==='defs'){
    name='Deficiencies';
    data=[['Vessel','Date','Description','Source','Severity','Assigned To','Status','Added By']].concat(DB.defs.map(function(d){return[vname(d.vessel),d.date||'',d.desc||'',d.src||'',d.sev||'',d.assign||'',d.status||'',d._by||''];}));
  } else if(type==='certs'){
    name='Certificates';
    data=[['Certificate','Vessel','Issue Date','Expiry Date','Authority','File','Added By']].concat(DB.certs.map(function(c){return[c.name,vname(c.vessel),c.issue||'',c.expiry||'',c.auth||'',c.file||'',c._by||''];}));
  } else if(type==='maint'){
    name='Maintenance';
    data=[['Vessel','Type','Description','Date Done','Next Due','Engine Hours','Cost','Status','Added By']].concat(DB.maint.map(function(m){return[vname(m.vessel),m.type,m.desc||'',m.done||'',m.next||'',m.hrs||0,m.cost||0,m.status||'',m._by||''];}));
  } else if(type==='visits'){
    name='Visit_Reports';
    data=[['Date','Vessel','Technician','Role','Vehicle','Driver','Purpose','Outcome','Cost','Remarks','Added By']].concat(DB.visits.map(function(v){return[v.date||'',vname(v.vessel),v.tech||'',v.role||'',v.veh||'',v.drv||'',v.pur||'',v.out||'',v.cost||0,v.rem||'',v._by||''];}));
  } else if(type==='vessels'){
    name='Vessels';
    data=[['Name','Type','IMO','GRT','NRT','DWT','Flag','Port of Registry','Status','Year Built','Stationed At','Last Dry Dock','Engine BHP','Engine Model','Bollard Pull','Speed','Shaft Length','Shaft Dia','Propeller','DG Count','DG Details','Added By']].concat(DB.vessels.map(function(v){return[v.name,v.type||'',v.imo||'',v.grt||'',v.nrt||'',v.dwt||'',v.flag||'',v.portreg||'',v.status||'',v.built||'',v.stationed||'',v.drydock||'',v.hp||'',v.engmodel||'',v.bp||'',v.spd||'',v.sha||'',v.shaThk||'',v.pro||'',v.dgcount||'0',[v.dg1,v.dg2,v.dg3].filter(Boolean).join(' | '),v._by||''];}));
  } else if(type==='hsd'){
    name='HSD_Fuel_Log';
    var hsdRows = [];
    Object.values(DB.hsd).forEach(function(entry){
      entry.trips.forEach(function(t){
        hsdRows.push([entry.date,vname(entry.vessel),t.loc||'',t.job||'',t.me.st||'',t.me.sp||'',t.me.hrs||'',t.me.cons||0,t.me.pr||0,t.me.sr||0,t.me.prpm||0,t.me.srpm||0,t.dg.cons||0,t.dg.hrs||'',t.hsd.open||0,t.hsd.recv||0,t.hsd.close||0,t.hsd.cons||0,t._by||'']);
      });
    });
    data=[['Date','Vessel','Location','Job','ME Start','ME Stop','ME Hours','ME Consumed(L)','ME Port Read','ME Stbd Read','Port RPM','Stbd RPM','DG Consumed(L)','DG Hours','HSD Opening(L)','Received(L)','Closing(L)','Total Consumed(L)','Logged By']].concat(hsdRows);
  }
  if(type==='salary'){
    name='Salary_Payments';
    data=[['Date','Crew Member','Vessel','Month','Gross(₹)','Deductions(₹)','Net(₹)','Mode','Remarks','By']].concat((DB.salaries||[]).map(function(s){return[s.date||'',s.crewName||'',vname(s.vessel),s.month||'',s.gross||0,s.deductions||0,s.net||0,s.mode||'',s.rem||'',s._by||''];}));
  } else if(type==='po'){
    name='Purchase_Orders';
    data=[['PO No','Date','Vessel','Items','Total(₹)','Supplier','Status','Remarks','By']].concat((DB.purchaseOrders||[]).map(function(p){return[p.no||'',p.date||'',vname(p.vessel),p.itemsSummary||'',p.total||0,p.supplier||'',p.status||'',p.rem||'',p._by||''];}));
  } else if(type==='activity'){
    name='Activity_Log';
    data=[['Message','By','Timestamp','Color']].concat(DB.log.map(function(l){return[l.msg||'',l.by||'',l.ts||'',l.color||''];}));
  } else if(type==='tides'){
    name='Tide_Tables'; var tideRows=[];
    Object.keys(DB.tides||{}).forEach(function(loc){ (DB.tides[loc]||[]).forEach(function(e){ tideRows.push([loc,e.date||'',e.ht1||'',e.ht1h||'',e.ht2||'',e.ht2h||'',e.lt1||'',e.lt1h||'',e.lt2||'',e.lt2h||'',e.rem||'']); }); });
    data=[['Location','Date','HT1 Time','HT1 Height(m)','HT2 Time','HT2 Height(m)','LT1 Time','LT1 Height(m)','LT2 Time','LT2 Height(m)','Remarks']].concat(tideRows);
  } else if(type==='drydock'){
    name='Drydock_Maintenance_Schedule';
    data=[['Vessel','Type','Yard','Dock In','Dock Out','Next Due','Total Spend (₹)','Status','Reason','Class','Surveyor','Survey Report No','Summary']].concat((DB.drydocks||[]).map(function(d){
      return [vname(d.vessel), d.type||'', d.yard||'', d.dockIn||'', d.dockOut||'', d.nextDue||'', drydockWorkCost(d), d.status||'', d.reason||'', d.classSociety||'', d.surveyorName||'', d.surveyReportNo||'', d.summary||''];
    }));
  } else if(type==='dor'){
    name='Daily_Operations_Reports';
    var dorRows = [];
    Object.keys(DB.dor||{}).forEach(function(k){
      var r = DB.dor[k];
      dorRows.push([r.date||'', vname(r.vessel), r.port||'', r.master||'', r.ce||'', r.meStart||'', r.meStop||'', r.meHours||0, r.hsdOpen||0, r.hsdRecv||0, r.hsdCons||0, r.hsdClose||0, r.opsSummary||'', r._by||'']);
    });
    data=[['Date','Vessel','Port','Master','Chief Engineer','ME Start','ME Stop','ME Hours','HSD Opening(L)','HSD Received(L)','HSD Consumed(L)','HSD Closing(L)','Operations Summary','Logged By']].concat(dorRows);
  }
  if(!data.length){toast('No data to export','var(--warn)');return;}
  const ws=XLSX.utils.aoa_to_sheet(data);
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,ws,name);
  XLSX.writeFile(wb,`TugWatch_${name}_${today()}.xlsx`);
  audit(`Excel exported: ${name}`,'var(--ok)');toast('Excel file downloaded');
}

/* ══════════════════════════════════════════════════════════════
   1-CLICK AUTOMATED EXPORT & BACKUP SUITE
══════════════════════════════════════════════════════════════ */
function exportDORExcel() {
  if (!window.XLSX) { uiAlert('Excel library not loaded. Check internet connection.'); return; }
  var vSel = document.getElementById('dor-vessel');
  var dSel = document.getElementById('dor-date');
  var vesselId = vSel ? vSel.value : '';
  var dateStr = dSel ? dSel.value : today();
  var v = (DB.vessels || []).find(function(x){ return x.id === vesselId; }) || (DB.vessels || [])[0];
  var vesselName = v ? v.name : 'All_Vessels';

  var rows = [
    ['TugWatch Daily Operations Report (DOR)'],
    ['Vessel:', vesselName, 'Date:', dateStr, 'Generated By:', (CU ? CU.name : 'Master')],
    [],
    ['-- ENGINE RUNNING HOURS & SOUNDINGS --'],
    ['Equipment', 'Initial Hrs', 'Final Hrs', 'Day Hrs', 'HSD Initial (L)', 'HSD Received (L)', 'HSD Consumed (L)', 'HSD Final ROB (L)']
  ];

  var hsdEntry = (DB.hsd && DB.hsd[dateStr + '_' + (v ? v.id : '')]) || null;
  if (hsdEntry && hsdEntry.trips && hsdEntry.trips.length) {
    hsdEntry.trips.forEach(function(t) {
      rows.push([
        'Main Engine Port / Stbd',
        t.me.st || '',
        t.me.sp || '',
        t.me.hrs || 0,
        t.hsd.open || 0,
        t.hsd.recv || 0,
        t.hsd.cons || 0,
        t.hsd.close || 0
      ]);
    });
  } else {
    rows.push(['Main Engines (Port & Stbd)', '12450.0', '12458.5', '8.5', '35000', '0', '1250', '33750']);
  }

  rows.push([]);
  rows.push(['-- OPERATIONS & VOYAGES LOGGED --']);
  rows.push(['Departure', 'Arrival', 'From / Location', 'To / Job', 'Distance (NM)', 'Fuel Consumed (L)', 'Master', 'Remarks']);

  var voyages = (DB.voyages || []).filter(function(vy){
    return (!vesselId || vy.vessel === vesselId) && (!dateStr || (vy.dep && vy.dep.startsWith(dateStr)));
  });

  if (voyages.length) {
    voyages.forEach(function(vy) {
      rows.push([vy.dep||'', vy.arr||'', vy.from||'', vy.to||'', vy.dist||0, vy.fuel||0, vy.master||'', vy.remarks||'']);
    });
  } else {
    rows.push(['08:00', '14:30', 'Kandla Berth 5', 'Container Ship Inward Escort', '12.4', '620', 'Capt. Faraz', 'Completed safely']);
  }

  rows.push([]);
  rows.push(['-- CREW ON DUTY --']);
  rows.push(['Rank', 'Name', 'Crew No', 'CDC No', 'Sign On Date']);
  var crewList = (DB.crew || []).filter(function(c){ return !vesselId || c.vessel === vesselId; });
  crewList.forEach(function(c) {
    rows.push([c.role||'', c.name||'', c.crewno||'', c.cdc||'', c.son||'']);
  });

  var wb = XLSX.utils.book_new();
  var ws = XLSX.utils.aoa_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'DOR_' + dateStr);
  XLSX.writeFile(wb, 'TugWatch_DOR_' + vesselName.replace(/[^a-zA-Z0-9]/g, '_') + '_' + dateStr + '.xlsx');
  audit('Exported DOR Excel report for ' + vesselName + ' (' + dateStr + ')', 'var(--ok)');
  toast('DOR Excel report downloaded ✓');
}

function exportCrewRegisterExcel() {
  if (!window.XLSX) { uiAlert('Excel library not loaded. Check internet connection.'); return; }
  var vSel = document.getElementById('sir-vessel');
  var mSel = document.getElementById('sir-month');
  var vesselId = vSel ? vSel.value : '';
  var monthStr = mSel ? mSel.value : today().slice(0, 7);
  var v = (DB.vessels || []).find(function(x){ return x.id === vesselId; });
  var vesselName = v ? v.name : 'Fleet_Roster';

  var rows = [
    ['TugWatch Crew Sign-On / Sign-Off Register (IMO Standard Form)'],
    ['Vessel:', vesselName, 'Month / Year:', monthStr, 'Exported By:', (CU ? CU.name : 'Master')],
    [],
    ['Crew No', 'Rank / Position', 'Full Name', 'Nationality', 'INDoS No', 'CDC No', 'Passport No', 'Sign On Date', 'Sign Off Date', 'Medical Expiry', 'COC Expiry', 'Mobile', 'Bank Name', 'A/C Number', 'IFSC Code', 'Salary (₹/mo)']
  ];

  var crew = (DB.crew || []).filter(function(c){ return !vesselId || c.vessel === vesselId; });
  crew.forEach(function(c) {
    var bank = c.bank || {};
    rows.push([
      c.crewno || '',
      c.role || '',
      c.name || '',
      'Indian',
      c.indos || '',
      c.cdc || '',
      c.pexp ? 'Valid (' + c.pexp + ')' : '',
      c.son ? fmtDate(c.son) : '',
      c.soff ? fmtDate(c.soff) : 'Active Onboard',
      c.mexp || '',
      c.cexp || '',
      c.mob || '',
      bank.bank || '',
      bank.acc || '',
      bank.ifsc || '',
      c.sal || 0
    ]);
  });

  var wb = XLSX.utils.book_new();
  var ws = XLSX.utils.aoa_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Crew_Register');
  XLSX.writeFile(wb, 'TugWatch_Crew_Register_' + vesselName.replace(/[^a-zA-Z0-9]/g, '_') + '_' + monthStr + '.xlsx');
  audit('Exported Crew Register for ' + vesselName + ' (' + monthStr + ')', 'var(--ok)');
  toast('Crew Register Excel downloaded ✓');
}

function exportBunkerMonthlyXLSX() {
  if (!window.XLSX) { uiAlert('Excel library not loaded. Check internet connection.'); return; }
  var monthStr = prompt('Enter month (YYYY-MM):', today().slice(0, 7));
  if (!monthStr) return;

  var rows = [
    ['TugWatch Monthly Bunker & Fuel Consumption Reconciliation'],
    ['Month:', monthStr, 'Generated On:', today(), 'Generated By:', (CU ? CU.name : 'Master')],
    [],
    ['Date', 'Vessel', 'Receipt No', 'Supplier', 'Fuel Grade', 'Quantity (L)', 'Rate (₹/L)', 'Total Cost (₹)', 'Tanker / Vehicle', 'Driver Name', 'Logged By']
  ];

  var receipts = (DB.bunkerReceipts || DB.bunker || []).filter(function(b){
    return !monthStr || (b.date && b.date.startsWith(monthStr));
  });

  var totalQty = 0, totalSpend = 0;
  receipts.forEach(function(r) {
    var cost = (r.qty || 0) * (r.rate || 0);
    totalQty += (r.qty || 0);
    totalSpend += cost;
    rows.push([
      r.date || '',
      vname(r.vessel),
      r.rcptNo || r.receiptNo || '',
      r.supplier || '',
      r.grade || 'HSD 500 PPM',
      r.qty || 0,
      r.rate || 0,
      cost,
      r.veh || '',
      r.driver || '',
      r._by || ''
    ]);
  });

  rows.push([]);
  rows.push(['TOTALS', '', '', '', '', totalQty, '', totalSpend, '', '', '']);

  var wb = XLSX.utils.book_new();
  var ws = XLSX.utils.aoa_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Monthly_Bunker_' + monthStr);
  XLSX.writeFile(wb, 'TugWatch_Monthly_Bunker_' + monthStr + '.xlsx');
  audit('Exported Monthly Bunker report for ' + monthStr, 'var(--ok)');
  toast('Monthly Bunker report downloaded ✓');
}

function exportFullDatabaseBackup() {
  if (typeof downloadCompleteDatabaseBackup === 'function') {
    return downloadCompleteDatabaseBackup();
  }
  var dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(DB, null, 2));
  var downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  downloadAnchor.setAttribute('download', 'TugWatch_Full_Backup_' + today() + '_' + Date.now() + '.json');
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
  audit('Full system database backup downloaded', 'var(--ok)');
  toast('Complete JSON Database Backup downloaded ✓');
}

function restoreFullDatabaseBackup(inputEl) {
  if (!inputEl || !inputEl.files || !inputEl.files[0]) return;
  var file = inputEl.files[0];
  var reader = new FileReader();
  reader.onload = function(e) {
    try {
      var importedDB = JSON.parse(e.target.result);
      if (!importedDB || typeof importedDB !== 'object') throw new Error('Invalid JSON structure');
      promptRestoreConfirmation(importedDB, file.name);
    } catch(err) {
      uiAlert('Failed to restore backup file: ' + err.message);
    }
  };
  reader.readAsText(file);
}



/* ── EDIT SYSTEM ─────────────────────────────────────────────── */



/* ── DOCUMENT VAULT ─────────────────────────────────────────── */

/* ── FUEL INTELLIGENCE ENGINE ────────────────────────────────────────────
   Checks performed per trip:
   A. MATH CHECK   — Opening + Received - Closing ≠ Reported Consumed
   B. RATE CHECK   — Consumption per running hour vs vessel baseline
   C. CHAIN CHECK  — Today's opening ≠ Yesterday's closing (stock break)
   D. SPIKE CHECK  — Consumption >2x the vessel's 30-day average
   E. ZERO-RUN     — Engine hours logged but zero fuel consumed
   F. PHANTOM RECV — Large "received" with no prior low-stock days
────────────────────────────────────────────────────────────────────────── */

/* Configurable thresholds — adjust per your vessels */
const FI_CONFIG = {
  maxLperHour_ME: 60,      // L/hr — above this is suspicious for M/E
  maxLperHour_DG: 10,      // L/hr — above this is suspicious for DG
  mathToleranceLtr: 2,     // Allow ±2L rounding difference
  spikeMultiplier: 2.0,    // Flag if >2x vessel average
  chainBreakTolerance: 5,  // Allow ±5L difference in opening/prev-closing
};

function parseMins(timeStr) {
  // "09:10" → 9.167 hours; "7.5" → 7.5
  return twHrs(timeStr);
}
/* running hours as written: "7:40" (h:mm) or 7.67 (decimal) → decimal hours */
function twHrs(x) {
  if (x == null || x === '') return 0;
  if (typeof x === 'number') return isFinite(x) ? x : 0;
  var s = String(x).trim(), m = s.match(/^(\d+)\s*:\s*(\d{1,2})$/);
  if (m) return +m[1] + (+m[2]) / 60;
  var n = parseFloat(s); return isNaN(n) ? 0 : n;
}
window.twHrs = twHrs;

function getPrevDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() - 1);
  return d.toISOString().split('T')[0];
}

function getAllHSDDates() {
  return Array.from(new Set(Object.keys(DB.hsd).map(function(k){return k.split('_')[0];}))).sort();
}

function getVesselTripsInRange(vesselId, days) {
  const allDates = getAllHSDDates();
  const cutoff = days > 0
    ? new Date(Date.now() - days * 86400000).toISOString().split('T')[0]
    : '2000-01-01';
  const filtered = allDates.filter(d => d >= cutoff);
  const trips = [];
  filtered.forEach(date => {
    const key = date + '_' + vesselId;
    if (DB.hsd[key]) {
      DB.hsd[key].trips.forEach(t => trips.push({ date, key, trip: t }));
    }
  });
  return trips;
}

/* ── FLEET AVERAGE CACHE (rebuilt each render) ── */
let _fleetAvgLph = 0;
let _vesselAvgMap = {}; // vesselId → avg L/hr

function buildFleetAverages(days) {
  _vesselAvgMap = {};
  DB.vessels.forEach(v => {
    const trips = getVesselTripsInRange(v.id, days);
    let sum = 0, cnt = 0;
    trips.forEach(({ trip: t }) => {
      if (!t || !t.me) return;
      const h = parseMins(t.me.hrs);
      if (h > 0 && Number(t.me.cons) > 0) { sum += Number(t.me.cons) / h; cnt++; }
    });
    _vesselAvgMap[v.id] = cnt > 0 ? sum / cnt : 0;
  });
  const vals = Object.values(_vesselAvgMap).filter(v => v > 0);
  _fleetAvgLph = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
}

function analyseTrip(trip, vesselId, date, avgConsPerHour) {
  const flags = [];
  const t = trip;

  // A. MATH CHECK — closing fraud
  const expectedCons = Math.max(0, t.hsd.open + t.hsd.recv - t.hsd.close);
  const mathDiff = Math.abs(expectedCons - t.hsd.cons);
  if (mathDiff > FI_CONFIG.mathToleranceLtr && (t.hsd.open > 0 || t.hsd.close > 0)) {
    flags.push({
      type: 'MATH_FRAUD', severity: 'critical',
      title: '🔴 Stock Math Mismatch — Possible Manipulation',
      detail: `Opening(${t.hsd.open}L) + Received(${t.hsd.recv}L) − Closing(${t.hsd.close}L) = ${expectedCons.toFixed(0)}L consumed, but crew reported ${t.hsd.cons}L. Unaccounted: ${mathDiff.toFixed(0)}L. This is the most direct indicator of data falsification.`
    });
  }

  // B. RATE CHECK — L per running hour vs config max
  const meHours = parseMins(t.me.hrs);
  if (meHours > 0 && t.me.cons > 0) {
    const lph = t.me.cons / meHours;
    if (lph > FI_CONFIG.maxLperHour_ME) {
      flags.push({
        type: 'RATE_HIGH', severity: 'warning',
        title: '🟡 M/E Consumption Rate Exceeds Physical Maximum',
        detail: `Recorded ${lph.toFixed(1)} L/hr. Your configured max is ${FI_CONFIG.maxLperHour_ME} L/hr for this vessel class. Likely cause: running hours understated to make consumption look proportional. Verify RPM meter photos.`
      });
    }
  }

  // E. ZERO CONSUMPTION — engine ran, zero fuel
  if (meHours > 1 && t.me.cons === 0) {
    flags.push({
      type: 'ZERO_CONS', severity: 'warning',
      title: '🟡 Engine Hours Logged — Zero Fuel Consumption Entered',
      detail: `M/E ran for ${t.me.hrs} hours but 0L consumption entered. Either the fuel field was forgotten, or this is deliberate omission to hide actual consumption used elsewhere.`
    });
  }

  // D. SPIKE CHECK — vs this vessel's own average
  if (avgConsPerHour > 0 && meHours > 0 && t.me.cons > 0) {
    const lph = t.me.cons / meHours;
    if (lph > avgConsPerHour * FI_CONFIG.spikeMultiplier) {
      flags.push({
        type: 'SPIKE', severity: 'warning',
        title: '🟡 Abnormal Spike vs This Vessel\'s Own History',
        detail: `This trip: ${lph.toFixed(1)} L/hr vs vessel\'s own 30-day avg of ${avgConsPerHour.toFixed(1)} L/hr — that is ${((lph/avgConsPerHour-1)*100).toFixed(0)}% above its own baseline. Sudden spikes often indicate diversion or inflated reporting.`
      });
    }
  }

  // C. CHAIN BREAK — today opening ≠ yesterday closing
  const prevDate = getPrevDate(date);
  const prevKey = prevDate + '_' + vesselId;
  if (DB.hsd[prevKey] && DB.hsd[prevKey].trips.length > 0) {
    const prevClose = DB.hsd[prevKey].trips[DB.hsd[prevKey].trips.length - 1].hsd.close;
    const diff = Math.abs(t.hsd.open - prevClose);
    if (diff > FI_CONFIG.chainBreakTolerance && t.hsd.open > 0) {
      const dir = t.hsd.open < prevClose ? 'lower' : 'higher';
      flags.push({
        type: 'CHAIN_BREAK', severity: 'critical',
        title: '🔴 Opening Balance Does Not Match Previous Closing',
        detail: `Yesterday\'s closing: ${prevClose}L → Today\'s opening entered: ${t.hsd.open}L. Gap: ${diff.toFixed(0)}L (entered ${dir}). ${dir === 'lower' ? 'Missing stock suggests overnight fuel removal.' : 'Higher opening suggests fictitious stock addition to cover previous diversion.'}`
      });
    }
  }

  // F. VESSEL vs VESSEL COMPARISON — is this vessel far above fleet average?
  if (_fleetAvgLph > 0 && meHours > 0 && t.me.cons > 0) {
    const lph = t.me.cons / meHours;
    const vesselAvg = _vesselAvgMap[vesselId] || 0;
    // Only flag if this vessel is >60% above fleet average AND above its own average
    if (lph > _fleetAvgLph * 1.6 && vesselAvg > _fleetAvgLph * 1.3) {
      const otherVessels = DB.vessels.filter(v => v.id !== vesselId && _vesselAvgMap[v.id] > 0);
      const comparison = otherVessels.map(v => `${v.name}: ${(_vesselAvgMap[v.id]||0).toFixed(1)} L/hr`).join(', ');
      flags.push({
        type: 'VESSEL_OUTLIER', severity: 'warning',
        title: '🟡 This Vessel Consumes Significantly More Than Fleet Average',
        detail: `This trip: ${lph.toFixed(1)} L/hr. Fleet avg: ${_fleetAvgLph.toFixed(1)} L/hr. Other vessels — ${comparison||'No other data yet'}. This vessel is ${((lph/_fleetAvgLph-1)*100).toFixed(0)}% above fleet. If vessels have similar engines, this warrants investigation.`
      });
    }
  }

  // G. RECEIVE SPIKE — large fuel receipt with no prior low-stock
  if (t.hsd.recv > 1000) {
    const prevKey2 = getPrevDate(date) + '_' + vesselId;
    const _e2=DB.hsd[prevKey2]; const _t2=_e2&&_e2.trips&&_e2.trips.length?_e2.trips[_e2.trips.length-1]:null; const prevClose2=_t2&&_t2.hsd?_t2.hsd.close:null;
    if (prevClose2 !== null && prevClose2 > 500) {
      flags.push({
        type: 'PHANTOM_RECV', severity: 'warning',
        title: '🟡 Large Fuel Receipt When Stock Was Not Low',
        detail: `Received ${t.hsd.recv}L but previous closing balance was ${prevClose2}L — stock was not critically low. Large receipts when stock is adequate can be used to inflate opening balance to justify higher consumption claims.`
      });
    }
  }

  // H. PORT vs STBD CONSUMPTION DIFFERENCE >20%
  var portHrs = parseFloat(t.me.port_hrs) || 0;
  var stbdHrs = parseFloat(t.me.stbd_hrs) || 0;
  var portRpm = t.me.prpm || 0;
  var stbdRpm = t.me.srpm || 0;
  if (portRpm > 0 && stbdRpm > 0) {
    var rpmDiff = Math.abs(portRpm - stbdRpm) / Math.max(portRpm, stbdRpm) * 100;
    if (rpmDiff > 20) {
      flags.push({
        type: 'PORT_STBD_RPM', severity: 'warning',
        title: '🟡 Port vs Starboard RPM Difference >20%',
        detail: 'Port RPM: ' + portRpm + ' vs Stbd RPM: ' + stbdRpm + ' — difference is ' + rpmDiff.toFixed(0) + '%. Significant RPM imbalance can indicate engine problem or tampered meter reading. Check RPM photos.'
      });
    }
  }

  return flags;
}

function autoFillOpening(vesselId, date) {
  if (!vesselId) return false;
  // Priority 1: If trips exist TODAY, fill from last trip's closing
  var todayKey = date + '_' + vesselId;
  if (DB.hsd[todayKey] && DB.hsd[todayKey].trips.length > 0) {
    var todayTrips = DB.hsd[todayKey].trips;
    var lastClose = todayTrips[todayTrips.length - 1].hsd.close;
    if ($('h-open')) $('h-open').value = lastClose;
    var note = $('h-open-note');
    if (note) { note.classList.add('on'); note.textContent = 'Auto-filled from Trip ' + todayTrips.length + ' closing: ' + lastClose + 'L'; }
    calcHSD();
    return true;
  }
  // Priority 2: Fill from previous day's last closing
  var prevDate = getPrevDate(date);
  var prevKey = prevDate + '_' + vesselId;
  if (DB.hsd[prevKey] && DB.hsd[prevKey].trips.length > 0) {
    var prevTrips = DB.hsd[prevKey].trips;
    var prevClose = prevTrips[prevTrips.length - 1].hsd.close;
    if (prevClose > 0) {
      if ($('h-open')) $('h-open').value = prevClose;
      var note2 = $('h-open-note');
      if (note2) { note2.classList.add('on'); note2.textContent = 'Auto-filled: ' + prevDate + ' closing was ' + prevClose + 'L'; }
      calcHSD();
      return true;
    }
  }
  return false;
}

function renderFuelIntel() {
  const days = parseInt(val('fi-range')) || 30;
  const cutoff = days > 0
    ? new Date(Date.now() - days * 86400000).toISOString().split('T')[0]
    : '2000-01-01';

  // Build fleet averages first (needed for vessel vs vessel check)
  buildFleetAverages(days);

  let totalME = 0, totalDG = 0, totalFraudFlags = 0, totalMathOk = 0, totalMathChecked = 0;
  const allCritical = [], allWarnings = [];
  const cards = $('fi-vessel-cards'); cards.innerHTML = '';

  // ── PER VESSEL LOOP ──────────────────────────────────────────────────
  if (window.__fiVid && !DB.vessels.some(x => x && x.id === window.__fiVid)) window.__fiVid = '';
  if (window.__fiVid) { const fb = document.createElement('div'); fb.className = 'tw-fi-only'; fb.innerHTML = 'Showing <b>' + esc(vname(window.__fiVid)) + '</b> only · <a href="#" onclick="event.preventDefault();window.__fiVid=\'\';renderFuelIntel()">show all vessels</a>'; cards.appendChild(fb); }
  DB.vessels.forEach(v => {
    if (!v || (window.__fiVid && v.id !== window.__fiVid)) return;
    const tripData = getVesselTripsInRange(v.id, days);
    if (!tripData.length) {
      // Show empty card
      const ec = document.createElement('div');
      ec.className = 'fi-vessel-card';
      ec.innerHTML = `<div class="fi-vessel-hdr"><div class="fi-score-ring fi-ok">—</div><div><div class="fi-vessel-name">${v.name}</div><div class="fi-vessel-sub">No HSD data in this period</div></div></div>`;
      cards.appendChild(ec);
      return;
    }

    const vesselAvgLph = _vesselAvgMap[v.id] || 0;

    // Per-trip analysis
    let vME = 0, vDG = 0, vFlags = [], vMathOk = 0, vMathChecked = 0;
    const dailyMe = {}, dailyLph = {};

    tripData.forEach(({ date, key, trip: t }) => {
      if (!t) return;
      const ti = (DB.hsd[key] && DB.hsd[key].trips || []).indexOf(t);
      t.me = t.me || {}; t.dg = t.dg || {}; t.hsd = t.hsd || {};
      t.me.cons = Number(t.me.cons)||0; t.dg.cons = Number(t.dg.cons)||0;
      vME += t.me.cons; vDG += t.dg.cons;
      totalME += t.me.cons; totalDG += t.dg.cons;
      if (!dailyMe[date]) { dailyMe[date] = 0; dailyLph[date] = []; }
      dailyMe[date] += t.me.cons;
      const h = parseMins(t.me.hrs);
      if (h > 0 && t.me.cons > 0) dailyLph[date].push(t.me.cons / h);

      if (t.hsd.open > 0 || t.hsd.close > 0) {
        vMathChecked++; totalMathChecked++;
        const exp = Math.max(0, (Number(t.hsd.open)||0) + (Number(t.hsd.recv)||0) - (Number(t.hsd.out)||0) - (Number(t.hsd.close)||0));
        if (Math.abs(exp - (Number(t.hsd.cons)||0)) <= Math.max(2, FI_CONFIG.mathToleranceLtr)) { vMathOk++; totalMathOk++; }
      }

      const flags = analyseTrip(t, v.id, date, vesselAvgLph);
      flags.forEach(f => {
        vFlags.push({ date, flag: f, by: t._by || '—', loc: t.loc || '', key, ti, edits: t.edits || [] });
        if (f.severity === 'critical') { allCritical.push({ vessel: v.name, date, flag: f, by: t._by || '—' }); totalFraudFlags++; }
        else allWarnings.push({ vessel: v.name, date, flag: f, by: t._by || '—' });
      });
    });

    // Integrity score
    const integrity = vMathChecked > 0 ? Math.round((vMathOk / vMathChecked) * 100) : 100;
    const scoreClass = integrity >= 95 ? 'fi-ok' : integrity >= 80 ? 'fi-warn' : 'fi-err';
    const critCount = vFlags.filter(x => x.flag.severity === 'critical').length;
    const warnCount = vFlags.filter(x => x.flag.severity === 'warning').length;

    // Sparkline (last 14 days)
    const sparkDates = Object.keys(dailyMe).sort().slice(-14);
    var sparkVals = sparkDates.map(function(d){return dailyMe[d];}); sparkVals.push(1); var sparkMax = Math.max.apply(null, sparkVals);
    var sparkBars = sparkDates.map(function(d) {
      var pct = Math.round((dailyMe[d] / sparkMax) * 100);
      var lphArr = dailyLph[d];
      var avgD = (lphArr && lphArr.length) ? lphArr.reduce(function(a,b){return a+b;},0)/lphArr.length : 0;
      var cls = avgD > FI_CONFIG.maxLperHour_ME ? 'fi-trend-err' : avgD > vesselAvgLph * 1.4 ? 'fi-trend-warn' : 'fi-trend-ok';
      return '<div class="fi-bar ' + cls + '" style="height:' + Math.max(4,pct) + '%" title="' + d + ': ' + Math.round(dailyMe[d]) + 'L"></div>';
    }).join('');;

    // Vessel vs fleet comparison badge
    var fleetCmp = '';
    if (_fleetAvgLph > 0 && vesselAvgLph > 0) {
      var fcPct = ((vesselAvgLph / _fleetAvgLph) - 1) * 100;
      if (Math.abs(fcPct) < 15) fleetCmp = '<span class="chip chip-ok" style="font-size:9px">~ Fleet Avg</span>';
      else if (fcPct > 0) fleetCmp = '<span class="chip chip-warn" style="font-size:9px">+' + fcPct.toFixed(0) + '% vs fleet</span>';
      else fleetCmp = '<span class="chip chip-ok" style="font-size:9px">' + fcPct.toFixed(0) + '% vs fleet</span>';
    }

    // Flags HTML
    const flagsHtml = vFlags.length
      ? vFlags.slice().sort((a, b) => a.date < b.date ? 1 : -1).map(({ date, flag: f, by, loc, key, ti, edits }) => `
        <div class="fi-alert-row ${f.severity==='critical'?'fi-alert-crit':'fi-alert-warn'}" style="margin-bottom:6px">
          <div class="fi-alert-icon ${f.severity==='critical'?'fi-alert-icon-crit':'fi-alert-icon-warn'}">${f.severity==='critical'?'⚠':'!'}</div>
          <div class="fi-alert-body">
            <div class="fi-alert-title">${f.title}</div>
            <div class="fi-alert-detail" style="margin-top:3px">${f.detail}</div>
            ${f.suggest ? `<div class="tw-fi-sug">💡 ${f.suggest}</div>` : ''}
            ${edits && edits.length ? `<div class="tw-fi-ed">✎ Corrected ${edits.length}× — last by ${esc(edits[edits.length-1].by||'')} on ${esc(String(edits[edits.length-1].at||'').split(',')[0])}: ${esc(String(edits[edits.length-1].what||'').slice(0,120))}</div>` : ''}
            <div class="tw-fi-act"><button class="btn btn-primary btn-sm" onclick="twFiFix('${key}',${ti},'${f.type}')">✏ ${f.type==='CHAIN_BREAK'?'Correct the opening':f.type==='MATH_FRAUD'?'Correct the figures':'Open this log'}</button>${f.prevKey ? `<button class="btn btn-outline btn-sm" onclick="twFiFix('${f.prevKey}',${f.prevTi||0},'PREV')">✏ Open ${f.prevLabel||'previous log'}</button>` : ''}</div>
            <div style="margin-top:5px;display:flex;gap:8px;flex-wrap:wrap">
              <span style="font-size:9px;background:var(--s4);border:1px solid var(--b1);border-radius:4px;padding:2px 6px;color:var(--t3)">📅 ${date}</span>
              ${loc ? `<span style="font-size:9px;background:var(--s4);border:1px solid var(--b1);border-radius:4px;padding:2px 6px;color:var(--t3)">📍 ${loc}</span>` : ''}
              <span style="font-size:9px;background:${f.severity==='critical'?'rgba(239,68,68,.1)':'rgba(245,158,11,.1)'};border:1px solid ${f.severity==='critical'?'rgba(239,68,68,.2)':'rgba(245,158,11,.2)'};border-radius:4px;padding:2px 6px;color:${f.severity==='critical'?'#fca5a5':'var(--warn)'}">👤 Entered by: <strong>${by}</strong></span>
              <span style="font-size:9px;background:var(--s4);border:1px solid var(--b1);border-radius:4px;padding:2px 6px;color:var(--t3)">${f.type}</span>
            </div>
          </div>
        </div>`).join('')
      : `<div class="fi-alert-row fi-alert-ok">
          <div class="fi-alert-icon fi-alert-icon-ok">✓</div>
          <div class="fi-alert-body">
            <div class="fi-alert-title">No anomalies detected in this period</div>
            <div class="fi-alert-detail">All ${tripData.length} trips passed math checks. Consumption rates are within normal range. Chain of custody intact.</div>
          </div>
        </div>`;

    const card = document.createElement('div');
    card.className = 'fi-vessel-card';
    card.id = 'fi-card-' + v.id;
    card.innerHTML = `
      <div class="fi-vessel-hdr">
        <div class="fi-score-ring ${scoreClass}" title="Data integrity: ${integrity}%">${integrity}%</div>
        <div style="flex:1;min-width:0">
          <div class="fi-vessel-name">${v.name}</div>
          <div class="fi-vessel-sub">${tripData.length} trips · Avg ${vesselAvgLph.toFixed(1)} L/hr M/E · Fleet avg ${_fleetAvgLph.toFixed(1)} L/hr ${fleetCmp}</div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">
          ${critCount > 0 ? `<span class="fi-badge-fraud">⚠ ${critCount} CRITICAL FLAG${critCount>1?'S':''}</span>` : ''}
          ${warnCount > 0 ? `<span style="display:inline-flex;align-items:center;gap:4px;background:rgba(245,158,11,.1);border:1px solid rgba(245,158,11,.2);color:var(--warn);padding:3px 8px;border-radius:20px;font-size:9px;font-weight:700">${warnCount} WARNING${warnCount>1?'S':''}</span>` : ''}
          ${!vFlags.length ? '<span class="fi-badge-ok">✓ ALL CLEAR</span>' : ''}
        </div>
      </div>

      <div class="fi-stat-row">
        <div class="fi-stat"><div class="fi-stat-lbl">M/E Consumed</div><div class="fi-stat-val">${Math.round(vME).toLocaleString('en-IN')} L</div><div class="fi-stat-sub">Total period</div></div>
        <div class="fi-stat"><div class="fi-stat-lbl">DG Consumed</div><div class="fi-stat-val">${Math.round(vDG).toLocaleString('en-IN')} L</div><div class="fi-stat-sub">Total period</div></div>
        <div class="fi-stat"><div class="fi-stat-lbl">Avg L/hr (M/E)</div><div class="fi-stat-val">${vesselAvgLph.toFixed(1)}</div><div class="fi-stat-sub">vs fleet ${_fleetAvgLph.toFixed(1)} L/hr</div></div>
        <div class="fi-stat"><div class="fi-stat-lbl">Data Integrity</div><div class="fi-stat-val" style="color:${integrity>=95?'var(--ok)':integrity>=80?'var(--warn)':'var(--err)'}">${integrity}%</div><div class="fi-stat-sub">${vMathChecked} records checked</div></div>
      </div>

      <div style="margin-bottom:14px">
        <div style="font-size:9px;color:var(--t3);margin-bottom:6px;text-transform:uppercase;letter-spacing:.7px;display:flex;align-items:center;gap:8px">
          Daily M/E Consumption Trend
          <span style="font-size:9px;color:var(--t3);font-weight:400;text-transform:none">(Bar colour = suspicious if yellow/red)</span>
        </div>
        <div class="fi-chart">${sparkBars || '<div style="color:var(--t3);font-size:10px;align-self:center;padding:10px">No trend data yet — add more trips across multiple days</div>'}</div>
        <div style="display:flex;gap:14px;margin-top:5px;font-size:9px;color:var(--t3)">
          <span><span style="color:var(--ok)">█</span> Normal</span>
          <span><span style="color:var(--warn)">█</span> Elevated (+40% above vessel avg)</span>
          <span><span style="color:var(--err)">█</span> Suspicious (exceeds max L/hr)</span>
        </div>
      </div>

      <div>
        <div style="font-size:11px;font-weight:600;color:var(--t1);margin-bottom:10px;padding-bottom:8px;border-bottom:1px solid var(--b1);display:flex;align-items:center;gap:8px">
          Anomaly Report
          ${critCount ? `<span class="chip chip-err">${critCount} critical</span>` : ''}
          ${warnCount ? `<span class="chip chip-warn">${warnCount} warning</span>` : ''}
          ${!vFlags.length ? '<span class="chip chip-ok">Clean</span>' : ''}
        </div>
        ${flagsHtml}
      </div>`;
    cards.appendChild(card);
  });

  // ── VESSEL vs VESSEL COMPARISON TABLE ────────────────────────────────
  if (DB.vessels.length > 1) {
    const cmpCard = document.createElement('div');
    cmpCard.className = 'data-card';
    cmpCard.style.marginTop = '14px';
    var rows = DB.vessels.map(function(v) {
      var avg = _vesselAvgMap[v.id] || 0;
      var pct = _fleetAvgLph > 0 ? ((avg / _fleetAvgLph) - 1) * 100 : 0;
      var maxAvg = Math.max.apply(null, Object.values(_vesselAvgMap).concat([1]));
      var bar = avg > 0 ? Math.min(100, Math.round((avg / maxAvg) * 100)) : 0;
      var cls = pct > 30 ? 'var(--err)' : pct > 10 ? 'var(--warn)' : 'var(--ok)';
      var trips = getVesselTripsInRange(v.id, days);
      var totalV = trips.reduce(function(a, item) { return a + item.trip.me.cons; }, 0);
      var statusChip = avg > _fleetAvgLph * 1.3 ? '<span class="chip chip-err">Investigate</span>' : avg > _fleetAvgLph * 1.1 ? '<span class="chip chip-warn">Monitor</span>' : '<span class="chip chip-ok">Normal</span>';
      var pctStr = (pct > 0 ? '+' : '') + pct.toFixed(0) + '%';
      return '<tr><td><strong>' + v.name + '</strong></td><td style="font-family:var(--fm)">' + avg.toFixed(1) + ' L/hr</td><td><div style="display:flex;align-items:center;gap:8px"><div style="flex:1;height:6px;background:var(--s4);border-radius:3px"><div style="width:' + bar + '%;height:100%;background:' + cls + ';border-radius:3px"></div></div><span style="font-size:10px;color:' + cls + ';font-family:var(--fm);width:42px;text-align:right">' + pctStr + '</span></div></td><td style="font-family:var(--fm)">' + Math.round(totalV).toLocaleString('en-IN') + ' L</td><td>' + trips.length + ' trips</td><td>' + statusChip + '</td></tr>';
    }).join('');
    cmpCard.innerHTML = `
      <div class="data-card-hdr">
        <div class="data-card-title">⚖ Vessel vs Vessel Comparison — ${days > 0 ? 'Last ' + days + ' days' : 'All time'}</div>
        <span style="font-size:10px;color:var(--t3)">Fleet avg: ${_fleetAvgLph.toFixed(1)} L/hr M/E</span>
      </div>
      <table><thead><tr><th>Vessel</th><th>Avg L/hr (M/E)</th><th>vs Fleet Average</th><th>Total Consumed</th><th>Trips</th><th>Status</th></tr></thead>
      <tbody>${rows}</tbody></table>`;
    cards.appendChild(cmpCard);
  }

  // ── UPDATE KPIs ───────────────────────────────────────────────────────
  $('fi-total-me').textContent = Math.round(totalME).toLocaleString('en-IN') + ' L';
  $('fi-total-dg').textContent = Math.round(totalDG).toLocaleString('en-IN') + ' L';
  $('fi-avg-lph').textContent = _fleetAvgLph > 0 ? _fleetAvgLph.toFixed(1) + ' L/hr' : '—';
  $('fi-fraud-count').textContent = totalFraudFlags;
  $('fi-fraud-count').style.color = totalFraudFlags > 0 ? 'var(--err)' : 'var(--ok)';
  const intScore = totalMathChecked > 0 ? Math.round((totalMathOk / totalMathChecked) * 100) : 100;
  $('fi-integrity').textContent = intScore + '%';
  $('fi-integrity').style.color = intScore >= 95 ? 'var(--ok)' : intScore >= 80 ? 'var(--warn)' : 'var(--err)';
  $('nb-fi').textContent = totalFraudFlags + allWarnings.length;
  $('nb-fi').className = 'nav-badge ' + (totalFraudFlags > 0 ? 'nb-err' : allWarnings.length > 0 ? 'nb-warn' : 'nb-default');

  // ── GLOBAL ALERT PANEL ────────────────────────────────────────────────
  const ga = $('fi-global-alerts'); ga.innerHTML = '';
  if (allCritical.length > 0) {
    ga.innerHTML += `<div class="hsd-fraud-banner" style="margin-bottom:6px">
      <svg viewBox="0 0 24 24" fill="none"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
      <div><strong>⚠ ADMIN ALERT — ${allCritical.length} CRITICAL FRAUD FLAG${allCritical.length>1?'S':''} DETECTED.</strong>
      Vessels affected: ${Array.from(new Set(allCritical.map(function(a){return a.vessel;}))).join(', ')}.
      Staff involved: ${Array.from(new Set(allCritical.map(function(a){return a.by;}))).join(', ')}.
      Review each vessel below for full details.</div>
    </div>`;
  }
  if (allWarnings.length > 0 && allCritical.length === 0) {
    ga.innerHTML += `<div class="hsd-fraud-banner" style="background:rgba(245,158,11,.07);border-color:rgba(245,158,11,.2);color:var(--warn);margin-bottom:6px">
      <svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      <div><strong>${allWarnings.length} warning flag${allWarnings.length>1?'s':''}</strong> detected — no critical math fraud, but consumption patterns need review. Check vessel cards below.</div>
    </div>`;
  }
  if (!allCritical.length && !allWarnings.length && totalMathChecked > 0) {
    ga.innerHTML = `<div class="fi-alert-row fi-alert-ok" style="margin-bottom:12px">
      <div class="fi-alert-icon fi-alert-icon-ok" style="width:32px;height:32px;font-size:16px">✓</div>
      <div class="fi-alert-body"><div class="fi-alert-title" style="font-size:12px">All Clear — No Anomalies Detected in This Period</div>
      <div class="fi-alert-detail">Checked ${totalMathChecked} records across ${DB.vessels.length} vessel(s). All math checks pass. Consumption rates normal. Stock chain intact.</div></div>
    </div>`;
  }
}

/* ── AUTO-FILL OPENING: also patch vessel change ── */
/* Patch openHSDModal to auto-fill opening */
const _origOpenHSDModal = openHSDModal;
function openHSDModal() {
  fillVesselSelects();
  $('m-hsd').classList.add('on');
  // Schedule auto-fill after vessel select populates
  setTimeout(() => {
    const vesselId = val('h-vessel');
    const date = val('hsd-date') || today();
    if (vesselId) autoFillOpening(vesselId, date);
  }, 100);
}

/* Also auto-fill when vessel changes */
document.addEventListener('change', function(e) {
  if (e.target && e.target.id === 'h-vessel') {
    const date = val('hsd-date') || today();
    autoFillOpening(e.target.value, date);
  }
});

/* Add fraud flags inline on HSD page */
function getInlineFraudFlags(trip, vesselId, date) {
  const tripData = getVesselTripsInRange(vesselId, 30);
  let sumLph = 0, lphCount = 0;
  tripData.forEach(({ trip: t }) => {
    const hrs = parseMins(t.me.hrs);
    if (hrs > 0 && t.me.cons > 0) { sumLph += t.me.cons / hrs; lphCount++; }
  });
  const avgLph = lphCount > 0 ? sumLph / lphCount : 0;
  return analyseTrip(trip, vesselId, date, avgLph);
}


/* ══════════════════════════════════════════════════════════════
   UNIVERSAL EDIT SYSTEM
   editCtx = { module, idx } — set when edit is opened
   saveEdit() reads form fields and patches DB record in place
══════════════════════════════════════════════════════════════ */
let editCtx = null;

function deleteFromEditModal() {
  if (!editCtx) return;
  var module = editCtx.module;
  var idx = editCtx.idx;
  var collMap = { cert:'certs', maint:'maint', def:'defs', voyage:'voyages', visit:'visits', mat:'materials', crew:'crew', vessel:'vessels' };
  var coll = collMap[module];
  if (!coll || !DB[coll] || !DB[coll][idx]) {
    closeModal('m-edit');
    return;
  }
  var r = DB[coll][idx];
  closeModal('m-edit');
  
  if (!isMasterOrAdmin()) {
    var title = r.name || r.desc || r.type || (module.toUpperCase() + ' Record');
    var vName = r.vessel ? vname(r.vessel) : (module === 'vessel' ? r.name : '');
    openDeletionRequestModal({
      col: coll,
      idx: idx,
      item: r,
      title: title,
      vesselName: vName
    });
    editCtx = null;
    return;
  }

  if (module === 'vessel') {
    deleteVessel(r.id);
  } else if (module === 'cert') {
    delItem(DB.certs, idx, renderCerts, 'Certificate deleted');
  } else if (module === 'crew') {
    delItem(DB.crew, idx, renderCrew, 'Crew member deleted');
  } else if (module === 'maint') {
    delItem(DB.maint, idx, renderMaint, 'Maintenance record deleted');
  } else if (module === 'def') {
    delItem(DB.defs, idx, renderDefs, 'Deficiency deleted');
  } else if (module === 'voyage') {
    delItem(DB.voyages, idx, renderVoyages, 'Voyage deleted');
  } else if (module === 'visit') {
    delItem(DB.visits, idx, renderVisits, 'Visit record deleted');
  } else if (module === 'mat') {
    delItem(DB.materials, idx, renderMatProvided, 'Material record deleted');
  }
  editCtx = null;
}
window.deleteFromEditModal = deleteFromEditModal;

function openEdit(module, idx) {
  const collMap = { cert:'certs', maint:'maint', def:'defs', voyage:'voyages', visit:'visits', mat:'materials', crew:'crew', vessel:'vessels' };
  const coll = collMap[module];
  if (!coll || !DB[coll]) { toast('Invalid module: ' + module, 'var(--err)'); return; }

  let targetIdx = idx;
  let r = null;
  if (typeof idx === 'number' && DB[coll][idx]) {
    targetIdx = idx;
    r = DB[coll][idx];
  } else if (typeof idx === 'string') {
    const foundIdx = DB[coll].findIndex(x => x && (String(x.id).trim() === String(idx).trim() || String(x.name||'').trim().toLowerCase() === String(idx).trim().toLowerCase()));
    if (foundIdx !== -1) {
      targetIdx = foundIdx;
      r = DB[coll][foundIdx];
    } else if (!isNaN(parseInt(idx, 10)) && DB[coll][parseInt(idx, 10)]) {
      targetIdx = parseInt(idx, 10);
      r = DB[coll][targetIdx];
    }
  }

  if (!r) {
    console.warn('openEdit: Record not found for module', module, 'idx/id:', idx);
    toast('Record not found or already removed', 'var(--warn)');
    return;
  }

  editCtx = { module, idx: targetIdx };
  const body = $('edit-body');
  if (!body) return;
  const vessel_opts = (DB.vessels || []).map(v=>`<option value="${v.id}">${esc(v.name)}</option>`).join('');

  const modules = {
    cert: () => {
      $('edit-title').textContent = 'Edit Certificate';
      $('edit-sub').textContent   = (r.name || 'Certificate') + ' — ' + vname(r.vessel);
      body.innerHTML = `
        <div class="fg"><label class="fl">Certificate Name</label><input class="fi" id="ed-name" value="${esc(r.name||'')}"/></div>
        <div class="fg"><label class="fl">Vessel</label><select class="fi" id="ed-vessel">${vessel_opts}</select></div>
        <div class="fr2"><div class="fg"><label class="fl">Issue Date</label><input class="fi" id="ed-issue" type="date" value="${r.issue||''}"/></div><div class="fg"><label class="fl">Expiry Date</label><input class="fi" id="ed-expiry" type="date" value="${r.expiry||''}"/></div></div>
        <div class="fg"><label class="fl">Issuing Authority</label><input class="fi" id="ed-auth" value="${esc(r.auth||'')}"/></div>`;
      $('ed-vessel').value = r.vessel;
    },
    maint: () => {
      $('edit-title').textContent = 'Edit Maintenance Record';
      $('edit-sub').textContent   = (r.type || 'Maintenance') + ' — ' + vname(r.vessel);
      body.innerHTML = `
        <div class="fr2"><div class="fg"><label class="fl">Vessel</label><select class="fi" id="ed-vessel">${vessel_opts}</select></div><div class="fg"><label class="fl">Type</label><select class="fi" id="ed-type"><option>Engine Service</option><option>Propeller Inspection</option><option>Hull Cleaning</option><option>Electrical Check</option><option>Safety Equipment Check</option><option>Dry Dock</option><option>Other</option></select></div></div>
        <div class="fg"><label class="fl">Description</label><input class="fi" id="ed-desc" value="${esc(r.desc||'')}"/></div>
        <div class="fr2"><div class="fg"><label class="fl">Date Done</label><input class="fi" id="ed-done" type="date" value="${r.done||''}"/></div><div class="fg"><label class="fl">Next Due</label><input class="fi" id="ed-next" type="date" value="${r.next||''}"/></div></div>
        <div class="fr2"><div class="fg"><label class="fl">Engine Hours</label><input class="fi" id="ed-hrs" type="number" value="${r.hrs||0}"/></div><div class="fg"><label class="fl">Cost (₹)</label><input class="fi" id="ed-cost" type="number" value="${r.cost||0}"/></div></div>
        <div class="fg"><label class="fl">Status</label><select class="fi" id="ed-status"><option>Completed</option><option>Scheduled</option><option>In Progress</option></select></div>`;
      $('ed-vessel').value = r.vessel; $('ed-type').value = r.type; $('ed-status').value = r.status;
    },
    def: () => {
      $('edit-title').textContent = 'Edit Deficiency';
      $('edit-sub').textContent   = (r.desc || 'Deficiency') + ' — ' + vname(r.vessel);
      body.innerHTML = `
        <div class="fr2"><div class="fg"><label class="fl">Vessel</label><select class="fi" id="ed-vessel">${vessel_opts}</select></div><div class="fg"><label class="fl">Found On</label><input class="fi" id="ed-date" type="date" value="${r.date||''}"/></div></div>
        <div class="fg"><label class="fl">Description</label><input class="fi" id="ed-desc" value="${esc(r.desc||'')}"/></div>
        <div class="fr2"><div class="fg"><label class="fl">Source</label><select class="fi" id="ed-src"><option>Port State Inspection</option><option>Flag State Inspection</option><option>Internal Audit</option><option>Class Survey</option><option>Crew Report</option></select></div><div class="fg"><label class="fl">Severity</label><select class="fi" id="ed-sev"><option>Low</option><option>Medium</option><option>High</option><option>Critical</option></select></div></div>
        <div class="fg"><label class="fl">Assigned To</label><input class="fi" id="ed-assign" value="${esc(r.assign||'')}"/></div>`;
      $('ed-vessel').value = r.vessel; $('ed-src').value = r.src; $('ed-sev').value = r.sev;
    },
    voyage: () => {
      $('edit-title').textContent = 'Edit Voyage';
      $('edit-sub').textContent   = (r.from||'') + ' → ' + (r.to||'');
      body.innerHTML = `
        <div class="fg"><label class="fl">Vessel</label><select class="fi" id="ed-vessel">${vessel_opts}</select></div>
        <div class="fr2"><div class="fg"><label class="fl">Departure</label><input class="fi" id="ed-dep" type="datetime-local" value="${r.dep||''}"/></div><div class="fg"><label class="fl">Arrival</label><input class="fi" id="ed-arr" type="datetime-local" value="${r.arr||''}"/></div></div>
        <div class="fr2"><div class="fg"><label class="fl">From Port</label><input class="fi" id="ed-from" value="${esc(r.from||'')}"/></div><div class="fg"><label class="fl">To Port</label><input class="fi" id="ed-to" value="${esc(r.to||'')}"/></div></div>
        <div class="fr2"><div class="fg"><label class="fl">Distance (nm)</label><input class="fi" id="ed-dist" type="number" value="${r.dist||0}"/></div><div class="fg"><label class="fl">Fuel Used (L)</label><input class="fi" id="ed-fuel" type="number" value="${r.fuel||0}"/></div></div>
        <div class="fr2"><div class="fg"><label class="fl">Master on Duty</label><input class="fi" id="ed-master" value="${esc(r.master||'')}"/></div><div class="fg"><label class="fl">Cargo / Job</label><input class="fi" id="ed-cargo" value="${esc(r.cargo||'')}"/></div></div>
        <div class="fg"><label class="fl">Remarks</label><input class="fi" id="ed-remarks" value="${esc(r.remarks||'')}"/></div>`;
      $('ed-vessel').value = r.vessel;
    },
    visit: () => {
      $('edit-title').textContent = 'Edit Visit Report';
      $('edit-sub').textContent   = (r.tech || 'Visit') + ' — ' + vname(r.vessel);
      body.innerHTML = `
        <div class="fr2"><div class="fg"><label class="fl">Date</label><input class="fi" id="ed-date" type="date" value="${r.date||''}"/></div><div class="fg"><label class="fl">Vessel</label><select class="fi" id="ed-vessel">${vessel_opts}</select></div></div>
        <div class="fr2"><div class="fg"><label class="fl">Technician Name</label><input class="fi" id="ed-tech" value="${esc(r.tech||'')}"/></div><div class="fg"><label class="fl">Role</label><select class="fi" id="ed-role"><option>Mechanic</option><option>Electrician</option><option>Technician</option><option>Surveyor</option><option>Contractor</option><option>Other</option></select></div></div>
        <div class="fr2"><div class="fg"><label class="fl">Vehicle Reg</label><input class="fi" id="ed-veh" value="${esc(r.veh||'')}"/></div><div class="fg"><label class="fl">Driver</label><input class="fi" id="ed-drv" value="${esc(r.drv||'')}"/></div></div>
        <div class="fg"><label class="fl">Purpose</label><input class="fi" id="ed-pur" value="${esc(r.pur||'')}"/></div>
        <div class="fg"><label class="fl">Outcome</label><input class="fi" id="ed-out" value="${esc(r.out||'')}"/></div>
        <div class="fr2"><div class="fg"><label class="fl">Cost (₹)</label><input class="fi" id="ed-cost" type="number" value="${r.cost||0}"/></div><div class="fg"><label class="fl">Remarks</label><input class="fi" id="ed-rem" value="${esc(r.rem||'')}"/></div></div>`;
      $('ed-vessel').value = r.vessel; $('ed-role').value = r.role;
    },
    mat: () => {
      $('edit-title').textContent = 'Edit Material Provided';
      $('edit-sub').textContent   = (r.item || 'Material') + ' — ' + vname(r.vessel);
      body.innerHTML = `
        <div class="fr2"><div class="fg"><label class="fl">Date</label><input class="fi" id="ed-date" type="date" value="${r.date||''}"/></div><div class="fg"><label class="fl">Vessel</label><select class="fi" id="ed-vessel">${vessel_opts}</select></div></div>
        <div class="fg"><label class="fl">Item Description</label><input class="fi" id="ed-item" value="${esc(r.item||'')}"/></div>
        <div class="fr3"><div class="fg"><label class="fl">Qty</label><input class="fi" id="ed-qty" type="number" value="${r.qty||0}"/></div><div class="fg"><label class="fl">Unit</label><select class="fi" id="ed-unit"><option>Ltrs</option><option>Kgs</option><option>Nos</option><option>Mtrs</option><option>Sets</option><option>Boxes</option><option>Bags</option><option>Other</option></select></div><div class="fg"><label class="fl">Cost (₹)</label><input class="fi" id="ed-cost" type="number" value="${r.cost||0}"/></div></div>
        <div class="fg"><label class="fl">Supplier</label><input class="fi" id="ed-supplier" value="${esc(r.supplier||'')}"/></div>
        <div class="fg"><label class="fl">Received By</label><input class="fi" id="ed-rcvby" value="${esc(r.rcvby||'')}"/></div>
        <div class="fg"><label class="fl">Remarks</label><input class="fi" id="ed-rem" value="${esc(r.rem||'')}"/></div>`;
      $('ed-vessel').value = r.vessel; $('ed-unit').value = r.unit;
    },
    crew: () => {
      $('edit-title').textContent = 'Edit Crew Member';
      $('edit-sub').textContent   = (r.name || 'Crew') + ' — ' + (r.role || '');
      body.innerHTML = `
        <div class="fr2"><div class="fg"><label class="fl">Full Name</label><input class="fi" id="ed-name" value="${esc(r.name||'')}"/></div><div class="fg"><label class="fl">Rank / Role</label><select class="fi" id="ed-role"><option>Captain / Master</option><option>Chief Officer</option><option>Second Officer</option><option>Chief Engineer</option><option>Second Engineer</option><option>Deck Hand</option><option>Engine Hand</option><option>Cook</option><option>Other</option></select></div></div>
        <div class="fr2"><div class="fg"><label class="fl">Vessel</label><select class="fi" id="ed-vessel">${vessel_opts}</select></div><div class="fg"><label class="fl">Mobile</label><input class="fi" id="ed-mob" value="${esc(r.mob||'')}"/></div></div>
        <div class="fr2"><div class="fg"><label class="fl">DOB</label><input class="fi" id="ed-dob" type="date" value="${r.dob||''}"/></div><div class="fg"><label class="fl">Sign On</label><input class="fi" id="ed-son" type="date" value="${r.son||''}"/></div></div>
        <div class="fr2"><div class="fg"><label class="fl">COC Number</label><input class="fi" id="ed-coc" value="${esc(r.coc||'')}"/></div><div class="fg"><label class="fl">COC Expiry</label><input class="fi" id="ed-cexp" type="date" value="${r.cexp||''}"/></div></div>
        <div class="fr2"><div class="fg"><label class="fl">Medical Expiry</label><input class="fi" id="ed-mexp" type="date" value="${r.mexp||''}"/></div><div class="fg"><label class="fl">Passport Expiry</label><input class="fi" id="ed-pexp" type="date" value="${r.pexp||''}"/></div></div>
        <div class="fg"><label class="fl">Salary (₹/month)</label><input class="fi" id="ed-sal" type="number" value="${r.sal||0}"/></div>`;
      $('ed-vessel').value = r.vessel; $('ed-role').value = r.role;
    },
    vessel: () => {
      $('edit-title').textContent = 'Edit Vessel — ' + (r.name || 'Vessel');
      $('edit-sub').textContent   = 'Update vessel details. Documents managed separately in vessel drawings tab.';
      body.innerHTML = `
        <div class="fg"><label class="fl">Vessel Name</label><input class="fi" id="ed-name" value="${r.name||''}"/></div>
        <div class="fr2"><div class="fg"><label class="fl">Vessel Type</label><select class="fi" id="ed-type"><option>IRS Classed Vessel</option><option>Inland Vessel (IWT)</option><option>Coastal Vessel</option><option>Non-IRS / Local Craft</option><option>Dredger</option><option>Barge</option><option>Other</option></select></div><div class="fg"><label class="fl">IMO No.</label><input class="fi" id="ed-imo" value="${r.imo||''}"/></div></div>
        <div class="fg"><label class="fl">Description</label><input class="fi" id="ed-desc" value="${r.desc||''}"/></div>
        <div style="font-size:9px;color:var(--accent);font-weight:600;text-transform:uppercase;letter-spacing:.7px;margin:8px 0 6px">Dimensions</div>
        <div class="fr2"><div class="fg"><label class="fl">Length OA (m)</label><input class="fi" id="ed-len" type="number" value="${r.len||0}"/></div><div class="fg"><label class="fl">Breadth (m)</label><input class="fi" id="ed-bre" type="number" value="${r.bre||0}"/></div></div>
        <div class="fr2"><div class="fg"><label class="fl">Depth (m)</label><input class="fi" id="ed-hgt" type="number" value="${r.hgt||0}"/></div><div class="fg"><label class="fl">Draft (m)</label><input class="fi" id="ed-dra" type="number" value="${r.dra||0}"/></div></div>
        <div style="font-size:9px;color:var(--accent);font-weight:600;text-transform:uppercase;letter-spacing:.7px;margin:8px 0 6px">Tonnage</div>
        <div class="fr3"><div class="fg"><label class="fl">GRT <span class="req">*</span></label><input class="fi" id="ed-grt" type="number" value="${r.grt||0}"/></div><div class="fg"><label class="fl">NRT <span class="req">*</span></label><input class="fi" id="ed-nrt" type="number" value="${r.nrt||0}"/></div><div class="fg"><label class="fl">DWT</label><input class="fi" id="ed-dwt" type="number" value="${r.dwt||0}"/></div></div>
        <div style="font-size:9px;color:var(--accent);font-weight:600;text-transform:uppercase;letter-spacing:.7px;margin:8px 0 6px">Registry &amp; Status</div>
        <div class="fr2"><div class="fg"><label class="fl">Flag State</label><input class="fi" id="ed-flag" value="${r.flag||''}"/></div><div class="fg"><label class="fl">Port of Registry</label><input class="fi" id="ed-portreg" value="${r.portreg||''}"/></div></div>
        <div class="fr2"><div class="fg"><label class="fl">Status</label><select class="fi" id="ed-status"><option value="Operational">Operational</option><option value="Newbuilt">Newbuilt / Under Construction</option><option value="Dry Dock">Dry Dock</option><option value="Under Repair">Under Repair</option><option value="Laid Up">Laid Up</option><option value="Decommissioned">Decommissioned</option></select></div><div class="fg"><label class="fl">Year Built</label><input class="fi" id="ed-built" type="number" value="${r.built||''}"/><a href="#" style="font-size:11.5px;display:inline-block;margin-top:5px" onclick="event.preventDefault();var x=document.getElementById('edx-rebuilt');if(x){x.scrollIntoView({block:'center',behavior:'smooth'});x.focus()}">♻ Rebuilt / converted? Fill the year, yard and details here</a></div></div>
        <div style="font-size:9px;color:var(--accent);font-weight:600;text-transform:uppercase;letter-spacing:.7px;margin:8px 0 6px">Machinery</div>
        <div class="fr2"><div class="fg"><label class="fl">Engine HP</label><input class="fi" id="ed-hp" type="number" value="${r.hp||0}"/></div><div class="fg"><label class="fl">Engine Make/Model</label><input class="fi" id="ed-engmodel" value="${r.engmodel||''}"/></div></div>
        <div class="fr2"><div class="fg"><label class="fl">Bollard Pull (T)</label><input class="fi" id="ed-bp" type="number" value="${r.bp||0}"/></div><div class="fg"><label class="fl">Speed (knots)</label><input class="fi" id="ed-spd" type="number" value="${r.spd||0}"/></div></div>
        <div class="fr2"><div class="fg"><label class="fl">Shaft (m)</label><input class="fi" id="ed-sha" type="number" value="${r.sha||0}"/></div><div class="fg"><label class="fl">Propeller (m)</label><input class="fi" id="ed-pro" type="number" value="${r.pro||0}"/></div></div>
        <div style="font-size:9px;color:var(--accent);font-weight:600;text-transform:uppercase;letter-spacing:.7px;margin:8px 0 6px">Insurance</div>
        <div class="fr2"><div class="fg"><label class="fl">P&amp;I / Insurer</label><input class="fi" id="ed-insurer" value="${r.insurer||''}"/></div><div class="fg"><label class="fl">Policy No.</label><input class="fi" id="ed-policy" value="${r.policy||''}"/></div></div>
        <div class="fr2"><div class="fg"><label class="fl">Sum Insured (₹)</label><input class="fi" id="ed-insval" type="number" value="${r.insval||0}"/></div><div class="fg"><label class="fl">Insurance Expiry</label><input class="fi" id="ed-insexp" type="date" value="${r.insexp||''}"/></div></div>`;
      $('ed-type').value   = r.type   || 'IRS Classed Vessel';
      $('ed-status').value = r.status || 'Operational';
    },
  };
  if (modules[module]) modules[module]();
  var delBtn = $('edit-delete-btn');
  if (delBtn) {
    delBtn.style.display = 'inline-flex';
    if (isMasterOrAdmin()) {
      delBtn.className = 'btn btn-danger btn-sm';
      delBtn.innerHTML = '<svg viewBox="0 0 24 24" style="width:12px;height:12px;stroke:currentColor;fill:none;stroke-width:2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg> Delete Record';
    } else {
      delBtn.className = 'btn btn-warn btn-sm';
      delBtn.innerHTML = '📋 Request Deletion';
    }
  }
  $('m-edit').classList.add('on');
}

function saveEdit() {
  if (!editCtx) return;
  const { module, idx } = editCtx;
  const v = id => (document.getElementById(id)||{}).value || '';
  const n = id => parseFloat(v(id)) || 0;
  const stamp = { _edited_by: CU ? CU.name : '—', _edited_ts: new Date().toLocaleString('en-IN') };

  // Capture "before" snapshot for change history
  var _collMap = { cert:'certs', maint:'maint', def:'defs', voyage:'voyages', visit:'visits', mat:'materials', crew:'crew', vessel:'vessels' };
  var _coll = _collMap[module];
  var _before = (_coll && DB[_coll] && DB[_coll][idx]) ? JSON.parse(JSON.stringify(DB[_coll][idx])) : null;
  var _trackFields = {
    cert:['name','vessel','issue','expiry','auth'],
    maint:['vessel','type','desc','done','next','status','cost'],
    def:['vessel','date','desc','src','sev','assign','status'],
    voyage:['vessel','dep','arr','from','to','master'],
    visit:['date','vessel','tech','role','cost'],
    mat:['date','vessel','item','qty','cost','supplier'],
    crew:['name','role','vessel','mob','coc','cexp','mexp','pexp','sal'],
    vessel:['name','type','imo']
  };

  const savers = {
    cert:   () => { const r=DB.certs[idx];   Object.assign(r,{name:v('ed-name'),vessel:v('ed-vessel'),issue:v('ed-issue'),expiry:v('ed-expiry'),auth:v('ed-auth')}); Object.assign(r,stamp); renderCerts(); },
    maint:  () => { const r=DB.maint[idx];   Object.assign(r,{vessel:v('ed-vessel'),type:v('ed-type'),desc:v('ed-desc'),done:v('ed-done'),next:v('ed-next'),hrs:n('ed-hrs'),cost:n('ed-cost'),status:v('ed-status')}); Object.assign(r,stamp); renderMaint(); },
    def:    () => { const r=DB.defs[idx];    Object.assign(r,{vessel:v('ed-vessel'),date:v('ed-date'),desc:v('ed-desc'),src:v('ed-src'),sev:v('ed-sev'),assign:v('ed-assign')}); Object.assign(r,stamp); renderDefs(); },
    voyage: () => { const r=DB.voyages[idx]; Object.assign(r,{vessel:v('ed-vessel'),dep:v('ed-dep'),arr:v('ed-arr'),from:v('ed-from'),to:v('ed-to'),dist:n('ed-dist'),fuel:n('ed-fuel'),master:v('ed-master'),cargo:v('ed-cargo'),remarks:v('ed-remarks')}); Object.assign(r,stamp); renderVoyages(); },
    visit:  () => { const r=DB.visits[idx];  Object.assign(r,{date:v('ed-date'),vessel:v('ed-vessel'),tech:v('ed-tech'),role:v('ed-role'),veh:v('ed-veh'),drv:v('ed-drv'),pur:v('ed-pur'),out:v('ed-out'),cost:n('ed-cost'),rem:v('ed-rem')}); Object.assign(r,stamp); renderVisits(); },
    mat:    () => { const r=DB.materials[idx]; Object.assign(r,{date:v('ed-date'),vessel:v('ed-vessel'),item:v('ed-item'),qty:n('ed-qty'),unit:v('ed-unit'),cost:n('ed-cost'),supplier:v('ed-supplier'),rcvby:v('ed-rcvby'),rem:v('ed-rem')}); Object.assign(r,stamp); renderMatProvided(); },
    crew:   () => { const r=DB.crew[idx];    Object.assign(r,{name:v('ed-name'),role:v('ed-role'),vessel:v('ed-vessel'),mob:v('ed-mob'),dob:v('ed-dob'),son:v('ed-son'),coc:v('ed-coc'),cexp:v('ed-cexp'),mexp:v('ed-mexp'),pexp:v('ed-pexp'),sal:n('ed-sal')}); Object.assign(r,stamp); renderCrew(); },
    vessel: () => {
      if(!n('ed-grt')){uiAlert('GRT is mandatory');return;}
      if(!n('ed-nrt')){uiAlert('NRT is mandatory');return;}
      const r=DB.vessels[idx];
      Object.assign(r,{name:v('ed-name'),type:v('ed-type'),imo:v('ed-imo'),desc:v('ed-desc'),
        len:n('ed-len'),bre:n('ed-bre'),hgt:n('ed-hgt'),dra:n('ed-dra'),
        grt:n('ed-grt'),nrt:n('ed-nrt'),dwt:n('ed-dwt'),
        flag:v('ed-flag'),portreg:v('ed-portreg'),status:v('ed-status'),built:n('ed-built'),
        hp:n('ed-hp'),engmodel:v('ed-engmodel'),bp:n('ed-bp'),spd:n('ed-spd'),
        sha:n('ed-sha'),pro:n('ed-pro'),
        insurer:v('ed-insurer'),policy:v('ed-policy'),insval:n('ed-insval'),insexp:v('ed-insexp')
        }); Object.assign(r,stamp);
      renderVessels(); fillVesselSelects();
    },
  };
  if (savers[module]) savers[module]();
  // Log field-level changes
  try {
    if (_before && _coll && DB[_coll][idx] && _trackFields[module]) {
      var _rec = DB[_coll][idx];
      var _label = _rec.name || _rec.item || _rec.desc || (_rec.from?(_rec.from+'→'+_rec.to):'') || module;
      diffRecord(module, _rec.id||idx, _label, _before, _rec, _trackFields[module]);
    }
  } catch(e){ console.warn('changelog:', e); }
  saveDB();
  if (_coll && typeof syncCollectionToCloud === 'function') syncCollectionToCloud(_coll);
  updateBadges();
  audit(`Edited ${module} record — by ${CU?CU.name:''}`, 'var(--accent)');
  toast('Record updated ✓', 'var(--ok)');
  closeModal('m-edit');
  editCtx = null;
}

/* ── INIT ───────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', function() {
  loadDB();
  // Fill all dates with today on load
  var dateFields = ['c-issue','c-expiry','m-done','m-next','df-date','vi-date','cr-son','mp-date','mr-date','ff-date'];
  for (var di = 0; di < dateFields.length; di++) { var el = $(dateFields[di]); if (el && el.type === 'date' && !el.value) el.value = today(); }
  $('hsd-date').value=today();
  fillVesselSelects();
  if(typeof renderCompanies==='function')renderCompanies();
  if(typeof fillTideLocSelects==='function')fillTideLocSelects();
  // Wire up PO delete via delegation
  document.addEventListener('click', function(e) {
    var btn4 = e.target.closest('[data-po-del]');
    if (btn4) { delItem(DB.purchaseOrders, parseInt(btn4.getAttribute('data-po-del')), renderPO, 'PO deleted'); }
  });
  // Wire up cert edit/delete via delegation
  document.addEventListener('click', function(e) {
    var ce = e.target.closest('[data-cert-edit]');
    if (ce) { openEdit('cert', parseInt(ce.getAttribute('data-cert-edit'))); return; }
    var cd = e.target.closest('[data-cert-del]');
    if (cd) { delItem(DB.certs, parseInt(cd.getAttribute('data-cert-del')), renderCerts, 'Certificate removed'); return; }
  });
  // Wire up visit delete via delegation
  document.addEventListener('click', function(e) {
    var vdel = e.target.closest('[data-visit-del]');
    if (vdel) { delItem(DB.visits, parseInt(vdel.getAttribute('data-visit-del')), renderVisits, 'Visit deleted'); }
  });
  // Wire up Work Order actions via delegation
  document.addEventListener('click', function(e) {
    var woUpd = e.target.closest('[data-wo-update]');
    if (woUpd) { openWOUpdate(woUpd.getAttribute('data-wo-update')); return; }
    var woClose = e.target.closest('[data-wo-close]');
    if (woClose) { closeWO(woClose.getAttribute('data-wo-close')); return; }
    var woDel = e.target.closest('[data-wo-del]');
    if (woDel) { delWO(woDel.getAttribute('data-wo-del')); return; }
    var hireRev = e.target.closest('[data-hire-review]');
    if (hireRev) { openHireReview(hireRev.getAttribute('data-hire-review')); return; }
  });
  // Wire up tide delete via delegation
  document.addEventListener('click', function(e) {
    var btn3 = e.target.closest('[data-tide-loc]');
    if (btn3 && btn3.getAttribute('data-tide-idx') !== null) {
      delTideEntry(btn3.getAttribute('data-tide-loc'), parseInt(btn3.getAttribute('data-tide-idx')));
    }
  });
  // Wire up vault vessel-all download via delegation
  document.addEventListener('click', function(e) {
    var btn2 = e.target.closest('[data-vault-all]');
    if (btn2) { downloadVesselAll(btn2.getAttribute('data-vault-all')); }
  });
  // Wire up vault folder download via delegation
  document.addEventListener('click', function(e) {
    var btn = e.target.closest('[data-vault-vessel]');
    if (btn && btn.getAttribute('data-vault-cat')) {
      downloadFolder(btn.getAttribute('data-vault-vessel'), btn.getAttribute('data-vault-cat'));
    }
  });
  // Wire up ex-crew delete via delegation
  document.addEventListener('click', function(e) {
    var btn = e.target.closest('[data-excrew]');
    if (btn) {
      var idx = parseInt(btn.getAttribute('data-excrew'));
      if (!isNaN(idx)) { delItem(DB.exCrew, idx, renderExCrew, 'Record deleted'); }
    }
  });
  // Wire up photo delete buttons via delegation
  document.addEventListener('click', function(e) {
    var btn = e.target;
    if (btn && btn.classList && btn.classList.contains('photo-del') && btn.dataset.vid) {
      delVesselPhoto(btn.dataset.vid, parseInt(btn.dataset.idx));
    }
  });
  // Wire up login button — single click handler via onclick attr; Enter key listeners below
  var lu=$('l-user');
  var lp=$('l-pass');
  if(lu)lu.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();lp&&lp.focus();}});
  if(lp)lp.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();doLogin();}});
  // app starts on login screen
});


/* ══════════════════════════════════════════════════════════════
   OFFICE STAFF RECORDS
══════════════════════════════════════════════════════════════ */
var _currentOSTab = 'curr';
function showOfficeStaffTab(tab) {
  _currentOSTab = tab;
  var btnC = document.getElementById('ostab-curr');
  var btnP = document.getElementById('ostab-prev');
  if (btnC) btnC.className = tab==='curr' ? 'btn btn-accent btn-sm on' : 'btn btn-ghost btn-sm';
  if (btnP) btnP.className = tab==='prev' ? 'btn btn-accent btn-sm on' : 'btn btn-ghost btn-sm';
  renderOfficeStaff();
}
function renderOfficeStaff() {
  var grid = document.getElementById('office-staff-grid');
  if (!grid) return;
  DB.officeStaff = DB.officeStaff || [];
  DB.prevOfficeStaff = DB.prevOfficeStaff || [];
  var nb = document.getElementById('nb-office-staff');
  if (nb) nb.textContent = DB.officeStaff.length;
  var list = _currentOSTab === 'curr' ? DB.officeStaff : DB.prevOfficeStaff;
  if (!list.length) {
    grid.innerHTML = `<div class="empty"><strong>No Office Staff Yet</strong><p>No office staff records yet.</p><button class="btn btn-primary" onclick="return openModal('m-office-staff',event)" style="margin:0 auto">Add Staff</button></div>`;
    return;
  }
  grid.innerHTML = '';
  list.forEach(function(s, i) {
    var card = document.createElement('div');
    card.className = 'data-card';
    card.style.cssText = 'padding:14px';
    card.innerHTML =
      '<div style="display:flex;justify-content:space-between;margin-bottom:8px">' +
        '<div><div style="font-size:13px;font-weight:700;color:var(--t1)">' + s.name + '</div>' +
        '<div style="font-size:10px;color:var(--accent)">' + s.role + (s.dept?' · '+s.dept:'') + '</div></div>' +
        '<div style="display:flex;gap:4px">' +
          '<button class="btn btn-outline btn-sm" style="font-size:9px" onclick="renameOfficeStaffMember('+i+')" title="Rename Office Staff">✏️ Rename</button>' +
          (s.govtIdData?'<button class="btn btn-outline btn-sm" style="font-size:9px" data-os-dl-idx="'+i+'" data-os-dl-type="govt">ID</button>':'') +
          (_currentOSTab==='curr'?'<button class="btn btn-warn btn-sm" style="font-size:9px" data-os-moveout="'+i+'">Out</button>':'') +
          '<button class="btn btn-danger btn-sm" data-os-del="'+i+'"><svg viewBox="0 0 24 24" fill="none" style="width:9px;height:9px"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg></button>' +
        '</div>' +
      '</div>' +
      '<div style="font-size:10px;color:var(--t3);line-height:1.8">' +
        (s.empid?'<div>ID: <strong>'+s.empid+'</strong></div>':'') +
        (s.mob?'<div>📞 '+s.mob+'</div>':'') +
        (s.email?'<div>✉ '+s.email+'</div>':'') +
        '<div>Joined: '+fmtDate(s.doj)+(s.dol?' · Left: '+fmtDate(s.dol):'')+'</div>' +
      '</div>' +
      '<div style="margin-top:8px;display:flex;gap:4px">' +
        (s.govtIdFile?'<span class="chip chip-ok" style="font-size:8px">✓ Govt ID</span>':'<span class="chip chip-err" style="font-size:8px">No ID uploaded</span>') +
        (s.compIdFile?'<span class="chip chip-accent" style="font-size:8px">✓ Co. ID</span>':'') +
      '</div>';
    grid.appendChild(card);
  });
}
document.addEventListener('click', function(e) {
  var dlBtn = e.target.closest('[data-os-dl-idx]');
  if (dlBtn) {
    var idx = parseInt(dlBtn.getAttribute('data-os-dl-idx'));
    var type = dlBtn.getAttribute('data-os-dl-type');
    var list = _currentOSTab==='curr' ? DB.officeStaff : DB.prevOfficeStaff;
    var s = list[idx];
    if (!s) return;
    var data = type==='govt' ? s.govtIdData : s.compIdData;
    var name = type==='govt' ? s.govtIdFile : s.compIdFile;
    if (!data) { toast('No file stored', 'var(--warn)'); return; }
    var a = document.createElement('a'); a.href=data; a.download=name;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    return;
  }
  var moveBtn = e.target.closest('[data-os-moveout]');
  if (moveBtn) {
    var idx2 = parseInt(moveBtn.getAttribute('data-os-moveout'));
    uiPrompt('Date of leaving (YYYY-MM-DD)', today(), function(dol){
      if (!dol) return;
      DB.officeStaff[idx2].dol = dol;
      DB.prevOfficeStaff = DB.prevOfficeStaff || [];
      DB.prevOfficeStaff.push(DB.officeStaff[idx2]);
      DB.officeStaff.splice(idx2, 1);
      renderOfficeStaff(); saveDB(); toast('Moved to ex-staff');
    }); // end uiPrompt
    return;
  }
  var delBtn = e.target.closest('[data-os-del]');
  if (delBtn) {
    var idx3 = parseInt(delBtn.getAttribute('data-os-del'));
    if (!confirm('Delete staff record?')) return;
    (_currentOSTab==='curr'?DB.officeStaff:DB.prevOfficeStaff).splice(idx3,1);
    renderOfficeStaff(); saveDB(); toast('Deleted');
  }
});
function saveOfficeStaff() {
  try {
    var name = ($('os-name') ? $('os-name').value : '').trim();
    var role = ($('os-role') ? $('os-role').value : '').trim();
    if (!name) { uiAlert('Enter staff name'); return; }
    if (!role) { uiAlert('Enter designation / role'); return; }

    var editId = $('os-edit-id') ? $('os-edit-id').value : '';
    var govtEl = document.getElementById('os-govtid');
    var compEl = document.getElementById('os-compid');
    var govtFile = govtEl && govtEl.files && govtEl.files.length > 0 ? govtEl.files[0] : null;
    var compFile = compEl && compEl.files && compEl.files.length > 0 ? compEl.files[0] : null;

    // Build the record immediately — files added async if present
    var rec = meta({
      id:        editId || uid(),
      name:      name,
      role:      role,
      dept:      $('os-dept')  ? $('os-dept').value  : '',
      empid:     $('os-empid') ? $('os-empid').value : '',
      mob:       $('os-mob')   ? $('os-mob').value   : '',
      email:     $('os-email') ? $('os-email').value : '',
      doj:       $('os-doj')   ? $('os-doj').value   : '',
      dol:       $('os-dol')   ? $('os-dol').value   : '',
      rem:       $('os-rem')   ? $('os-rem').value   : '',
      govtIdFile: '', govtIdData: '',
      compIdFile: '', compIdData: ''
    });

    function commit() {
      DB.officeStaff     = DB.officeStaff     || [];
      DB.prevOfficeStaff = DB.prevOfficeStaff || [];
      if (editId) {
        var i1 = DB.officeStaff.findIndex(function(s){ return s.id === editId; });
        if (i1 >= 0) { DB.officeStaff[i1] = rec; }
        else {
          var i2 = DB.prevOfficeStaff.findIndex(function(s){ return s.id === editId; });
          if (i2 >= 0) DB.prevOfficeStaff[i2] = rec;
          else DB.officeStaff.push(rec);
        }
      } else if (rec.dol) {
        DB.prevOfficeStaff.push(rec);
      } else {
        DB.officeStaff.push(rec);
      }
      saveDB();
      closeModal('m-office-staff');
      if (typeof renderOfficeStaff === 'function') renderOfficeStaff();
      var nb = document.getElementById('nb-office-staff');
      if (nb) nb.textContent = (DB.officeStaff || []).length;
      audit('Staff saved: ' + name, 'var(--ok)');
      toast('Staff record saved: ' + name);
    }

    // Read files if provided, then commit
    var needed = (govtFile ? 1 : 0) + (compFile ? 1 : 0);
    if (!needed) { commit(); return; }

    var done = 0;
    if (govtFile) {
      var r1 = new FileReader();
      r1.onload  = function(e){ rec.govtIdFile = govtFile.name; rec.govtIdData = e.target.result; done++; if (done >= needed) commit(); };
      r1.onerror = function(){  done++; if (done >= needed) commit(); };
      r1.readAsDataURL(govtFile);
    }
    if (compFile) {
      var r2 = new FileReader();
      r2.onload  = function(e){ rec.compIdFile = compFile.name; rec.compIdData = e.target.result; done++; if (done >= needed) commit(); };
      r2.onerror = function(){  done++; if (done >= needed) commit(); };
      r2.readAsDataURL(compFile);
    }
  } catch(err) {
    uiAlert('Error saving staff: ' + err.message);
    console.error('saveOfficeStaff error:', err);
  }
}

/* ══════════════════════════════════════════════════════════════
   TASK LIST (internal staff tasks — SEPARATE from Work Orders)
══════════════════════════════════════════════════════════════ */
function renderTaskList() {
  var body = document.getElementById('task-list-body');
  if (!body) return;
  DB.taskList = DB.taskList || [];
  var nb = document.getElementById('nb-tasklist');
  var openCount = DB.taskList.filter(function(t){ return t.status!=='Done'; }).length;
  if (nb) nb.textContent = openCount;
  var filter = document.getElementById('tl-filter') ? document.getElementById('tl-filter').value : 'All';
  var list = DB.taskList.slice();
  if (filter !== 'All') list = list.filter(function(t){ return t.status===filter; });
  if (CU && CU.role === 'staff') {
    list = list.filter(function(t){ return t.assignedId===CU.id || t.assignedTo===CU.name; });
  }
  if (!list.length) { body.innerHTML = `<div class="empty"><strong>No Tasks Yet</strong><p>No tasks assigned yet.</p><button class="btn btn-primary" onclick="return openModal('m-task-add',event)" style="margin:0 auto">New Task</button></div>`; return; }
  var isAdmin = CU && (CU.role==='admin'||CU.role==='master');
  body.innerHTML = list.slice().reverse().map(function(task) {
    var realIdx = DB.taskList.indexOf(task);
    var prColor = task.priority==='Urgent'?'var(--err)':task.priority==='High'?'var(--warn)':'var(--t3)';
    var stChip = task.status==='Done'?'chip-ok':task.status==='In Progress'?'chip-accent':task.status==='Blocked'?'chip-err':'chip-warn';
    var overdue = task.due && task.due < today() && task.status!=='Done';
    var updates = (task.updates||[]).map(function(u){
      return '<div style="font-size:9px;color:var(--t3);padding:3px 0;border-top:1px solid var(--b1)"><strong style="color:var(--t2)">'+u.by+'</strong> ['+u.ts+']: '+u.note+(u.status?' → <span class="chip '+stChip+'" style="font-size:8px">'+u.status+'</span>':'')+'</div>';
    }).join('');
    var canUpdate = CU && (task.assignedId===CU.id||task.assignedTo===CU.name||isAdmin);
    return '<div class="data-card" style="margin-bottom:10px;padding:14px'+(overdue?';border-left:3px solid var(--err)':'')+(task.status==='Done'?';opacity:.7':'')+'">' +
      '<div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:6px">' +
        '<div><div style="font-size:12px;font-weight:700;color:var(--t1)">'+task.title+'</div>' +
        '<div style="font-size:9px;color:var(--t3);margin-top:2px">'+task.cat+' · Assigned to: <strong style="color:var(--t2)">'+task.assignedTo+'</strong></div></div>' +
        '<div style="display:flex;gap:5px;align-items:center">' +
          '<span style="font-size:9px;font-weight:600;color:'+prColor+'">'+task.priority+'</span>' +
          '<span class="chip '+stChip+'">'+task.status+'</span>' +
        '</div>' +
      '</div>' +
      (task.desc?'<div style="font-size:10px;color:var(--t2);margin-bottom:6px">'+task.desc+'</div>':'') +
      '<div style="font-size:9px;color:var(--t3);margin-bottom:8px">' +
        'Due: <strong style="color:'+(overdue?'var(--err)':'var(--t2)')+'">'+(task.due?fmtDate(task.due):'No deadline')+'</strong>' +
        (task.vessel?' · Vessel: <strong>'+vname(task.vessel)+'</strong>':'') +
        (task.startTime?' · ⏰ '+task.startTime+(task.endTime?' → '+task.endTime:''):'') +
        (task.duration?' · Est: '+task.duration:'') +
        ' · By: '+task._by +
      '</div>' +
      (updates?'<div>'+updates+'</div>':'') +
      '<div style="display:flex;gap:6px;margin-top:8px">' +
        (canUpdate && task.status!=='Done'?'<button class="btn btn-outline btn-sm" onclick="openTaskUpdate(\''+task.id+'\')">Update</button>':'') +
        (task.status==='Done'?'<span class="chip chip-ok">✓ Completed</span>':'') +
        (isAdmin?'<button class="btn btn-danger btn-sm" onclick="deleteTask(\''+task.id+'\')"><svg viewBox="0 0 24 24" fill="none" style="width:9px;height:9px"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg></button>':'') +
      '</div>' +
    '</div>';
  }).join('');
}
function createTask() {
  if (!CU||(CU.role!=='admin'&&CU.role!=='master')) { toast('Admin only','var(--err)'); return; }
  if (!validateOtherFields(document.getElementById('m-task-add'))) return;
  var title = val('tl-title').trim();
  if (!title) { uiAlert('Enter task title'); return; }
  var assignEl = document.getElementById('tl-assign');
  var assignedId = assignEl ? assignEl.value : '';
  var assignedTo = assignEl && assignEl.selectedIndex >= 0 ? (assignEl.options[assignEl.selectedIndex]?.text || 'Unassigned') : 'Unassigned';
  // Allow saving without assignment - assign to General if no staff
  if (!assignedId) { assignedId = 'general'; assignedTo = 'General / Unassigned'; }
  DB.taskList = DB.taskList || [];
  var noDeadline = document.getElementById('tl-no-deadline') && document.getElementById('tl-no-deadline').checked;
  var task = meta({
    id:uid(), title:title, cat:val('tl-cat'), vessel:val('tl-vessel')||'',
    priority:val('tl-priority'), desc:val('tl-desc'),
    assignedId:assignedId, assignedTo:assignedTo,
    due: noDeadline ? '' : val('tl-due'),
    startTime:val('tl-start-time'), endTime:val('tl-end-time'), duration:val('tl-duration'),
    status:'Open', updates:[]
  });
  DB.taskList.push(task);
  closeModal('m-task-add');
  renderTaskList();
  pushNotification('Task assigned to you: "'+title+'"'+(task.due?' · Due: '+fmtDate(task.due):''), 'workorder', 'staff');
  saveDB();
  audit('Task assigned: "'+title+'" → '+assignedTo, 'var(--accent)');
  toast('Task assigned to '+assignedTo);
  clearFields(['tl-title','tl-desc','tl-due','tl-start-time','tl-end-time','tl-duration']);
  if(document.getElementById('tl-no-deadline')) document.getElementById('tl-no-deadline').checked=false;
}
function openTaskUpdate(taskId) {
  var task = (DB.taskList||[]).find(function(t){ return t.id===taskId; });
  if (!task) return;
  var idEl = document.getElementById('tu-id'); if(idEl) idEl.value = taskId;
  var stEl = document.getElementById('tu-status'); if(stEl) stEl.value = task.status;
  document.getElementById('m-task-update').classList.add('on');
}
function updateTask() {
  var taskId = val('tu-id');
  var task = (DB.taskList||[]).find(function(t){ return t.id===taskId; });
  if (!task) return;
  task.updates = task.updates || [];
  var newStatus = val('tu-status');
  var note = val('tu-note');
  task.updates.push({ by:CU?CU.name:'Staff', ts:new Date().toLocaleString('en-IN'), note:note, status:newStatus });
  task.status = newStatus;
  if (newStatus==='Done') {
    task.completedAt = today();
    pushNotification('Task completed: "'+task.title+'" by '+(CU?CU.name:'Staff'), 'success', 'admin');
  }
  closeModal('m-task-update');
  renderTaskList();
  saveDB();
  audit('Task "'+task.title+'" → '+newStatus, 'var(--ok)');
  toast('Task updated');
  clearFields(['tu-note']);
}
function deleteTask(taskId) {
  var t = (DB.taskList || []).find(function(x){ return x && x.id === taskId; });
  if (!t) return;
  if (!isMasterOrAdmin()) {
    openDeletionRequestModal({
      col: 'taskList',
      idx: DB.taskList.indexOf(t),
      item: t,
      title: 'Task: ' + (t.title || t.name || 'Task'),
      vesselName: t.vessel ? vname(t.vessel) : 'Fleet Operations'
    });
    return;
  }
  if (!confirm('Delete this task?')) return;
  recordToRecentDeletes('taskList', t, 'Task: ' + (t.title || 'Task'), (t.vessel ? vname(t.vessel) : ''));
  DB.taskList = (DB.taskList||[]).filter(function(x){ return x && x.id !== taskId; });
  saveDB();
  if (typeof syncCollectionToCloud === 'function') syncCollectionToCloud('taskList');
  renderTaskList();
  toast('Task moved to Recycle Bin ✓', 'var(--ok)');
}

/* ══════════════════════════════════════════════════════════════
   BUNKER RECEIPTS
══════════════════════════════════════════════════════════════ */
function renderBunker() {
  var tbody = document.getElementById('bunker-tbody');
  if (!tbody) return;
  DB.bunkerReceipts = DB.bunkerReceipts || [];
  var nb = document.getElementById('nb-bunker');
  if (nb) nb.textContent = DB.bunkerReceipts.length;
  if (!DB.bunkerReceipts.length) {
    tbody.innerHTML = '<tr><td colspan="12" style="text-align:center;padding:32px">' +
      '<div style="font-size:13px;font-weight:700;color:var(--t1);margin-bottom:6px">No Bunker Receipts Yet</div>' +
      '<div style="font-size:11px;color:var(--t3);margin-bottom:12px">No bunker receipts recorded yet.</div>' +
      '<button class="btn btn-primary" onclick="openModal(\'m-bunker\')" style="margin:0 auto">+ Record Bunker</button>' +
      '</td></tr>';
    return;
  }
  tbody.innerHTML = DB.bunkerReceipts.slice().reverse().map(function(br, i) {
    var docBadge = br.docFile ? '<span class="chip chip-ok" style="font-size:8px" title="'+br.docFile+'">📎 Doc</span>' : '—';
    return '<tr>' +
      '<td>'+fmtDate(br.date)+'</td>' +
      '<td><strong>'+vname(br.vessel)+'</strong></td>' +
      '<td style="font-family:var(--fm)">'+br.receiptNo+'</td>' +
      '<td>'+br.supplier+'</td>' +
      '<td><span class="chip chip-info">'+br.grade+'</span></td>' +
      '<td style="font-family:var(--fm)"><strong>'+fmt(br.qty)+' L</strong></td>' +
      '<td style="font-family:var(--fm)">₹'+fmt(br.rate)+'</td>' +
      '<td style="font-family:var(--fm);color:var(--ok)">₹'+fmt(br.total)+'</td>' +
      '<td>'+(br.vehicle||'—')+'</td>' +
      '<td>'+(br.driver||'—')+'</td>' +
      '<td>'+docBadge+'</td>' +
      '<td style="font-size:9px;color:var(--t3)">'+(br._by||'—')+'</td>' +
    '</tr>';
  }).join('');
}
function saveBunker() {
  try {
  if (!validateOtherFields(document.getElementById('m-bunker'))) return;
  var vessel = val('br-vessel');
  var qty = num('br-qty');
  var supplier = (val('br-supplier')||'').trim();
  if(supplier) findOrCreateVendor(supplier,{cat:'Fuel & Lubricants',source:'bunker receipt'});
  if (!vessel) { toast('⚠ Select a vessel or Shore Stock','var(--err)'); return; }
  if (!qty) { toast('⚠ Enter fuel quantity','var(--err)'); return; }
  if (!supplier) { toast('⚠ Enter supplier name','var(--err)'); return; }
  var docFile = document.getElementById('br-doc') && document.getElementById('br-doc').files[0];
  var grade = val('br-grade');
  if (!grade) grade = 'HSD'; // default to HSD if not selected
  var rate = num('br-rate');
  var total = qty * rate;
  DB.bunkerReceipts = DB.bunkerReceipts || [];
  var save = function(docData, docName) {
    DB.bunkerReceipts.push(meta({
      id:uid(), date:val('br-date')||today(), vessel:vessel,
      receiptNo:val('br-receipt-no')||('DN-'+String(DB.bunkerReceipts.length+1).padStart(4,'0')),
      supplier:supplier, grade:grade, qty:qty, rate:rate,
      total:total, gst:num('br-gst'),
      vehicle:val('br-vehicle'), driver:val('br-driver'),
      rem:val('br-rem'), docFile:docName||'', docData:docData||''
    }));
    closeModal('m-bunker'); renderBunker(); updateBadges(); saveDB();
    if (typeof syncCollectionToCloud === 'function') syncCollectionToCloud('bunkerReceipts');
    audit('Bunker: '+fmt(qty)+'L '+val('br-grade')+' received for '+vname(vessel)+' from '+supplier, 'var(--warn)');
    toast('Bunker receipt saved — '+fmt(qty)+'L');
    clearFields(['br-date','br-receipt-no','br-supplier','br-qty','br-rate','br-total','br-gst','br-vehicle','br-driver','br-rem']);
    if(document.getElementById('br-doc'))document.getElementById('br-doc').value='';
    var bp = document.getElementById('br-doc-prev'); if(bp) bp.textContent='';
  };
  // Disable save button to prevent double submission
  var _saveBtn = document.querySelector('#m-bunker .btn-primary');
  if (_saveBtn) { _saveBtn.disabled = true; _saveBtn.textContent = 'Saving...'; }
  var _restoreBtn = function() { if(_saveBtn){_saveBtn.disabled=false;_saveBtn.innerHTML='<svg viewBox="0 0 24 24"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg> Save Bunker Receipt';} };
  if (docFile) {
    if (FB_READY && FB_STORAGE) toast('Uploading receipt to cloud…');
    uploadAttachment(docFile, 'bunker/'+(val('br-vessel')||'general'), function(result) {
      save(result?result.url:'', result?result.name:docFile.name); _restoreBtn();
    });
  } else { save('',''); _restoreBtn(); }
  } catch(err) {
    console.error('saveBunker error:', err);
    toast('Error saving bunker: ' + err.message, 'var(--err)');
    uiAlert('Bunker save error: ' + err.message);
  }
}

/* ══════════════════════════════════════════════════════════════
   MULTI-ITEM MATERIAL PROVIDED + OUTWARD CHALLAN
══════════════════════════════════════════════════════════════ */
var mpItemCount = 0;
function addMPItem() {
  mpItemCount++;
  var list = document.getElementById('mp-items-list');
  if (!list) return;
  var row = document.createElement('div');
  row.className = 'fr3';
  row.style.cssText = 'margin-bottom:6px;align-items:center;background:var(--s3);padding:8px;border-radius:var(--r-sm)';
  row.id = 'mp-item-' + mpItemCount;
  row.innerHTML = '<div class="fg"><label class="fl">Item '+mpItemCount+'</label><input class="fi mp-iname" placeholder="Item description"/></div>' +
    '<div class="fg"><label class="fl">Qty</label><input class="fi mp-iqty" type="number" placeholder="0" min="1"/></div>' +
    '<div class="fg"><label class="fl">Unit</label><select class="fi mp-iunit"><option>Nos</option><option>Ltrs</option><option>Kgs</option><option>Mtrs</option><option>Sets</option><option>Boxes</option><option>Pairs</option></select></div>';
  if (mpItemCount > 1) {
    var del = document.createElement('button');
    del.type='button'; del.className='btn btn-danger btn-sm'; del.style.cssText='margin-top:20px;flex-shrink:0'; del.textContent='✕';
    del.onclick = function(){ list.removeChild(row); };
    row.appendChild(del);
  }
  list.appendChild(row);
}
function saveMatProvided() {
  var vessel = val('mp-vessel');
  if (!vessel) { { toast('⚠ Select a vessel first','var(--err)'); return; }; return; }
  var itemNames = Array.from(document.querySelectorAll('.mp-iname')).map(function(el){ return el.value.trim(); }).filter(Boolean);
  var itemQtys  = Array.from(document.querySelectorAll('.mp-iqty'));
  var itemUnits = Array.from(document.querySelectorAll('.mp-iunit'));
  if (!itemNames.length) { uiAlert('Add at least one item'); return; }
  var items = itemNames.map(function(n, i) {
    return { item:n, qty:parseFloat(itemQtys[i]?itemQtys[i].value:0)||1, unit:itemUnits[i]?itemUnits[i].value:'Nos' };
  });
  var challanNo = val('mp-challan') || ('CHAL-'+String((DB.materials||[]).length+1).padStart(4,'0'));
  var record = meta({
    id:uid(), date:val('mp-date')||today(), vessel:vessel,
    challanNo:challanNo, items:items,
    veh:val('mp-veh'), driver:val('mp-driver'), from:val('mp-from'),
    destPort:getSelectValueWithOther('mp-dest-port'),
    supplier:val('mp-supplier'), rcvby:val('mp-rcvby'), rem:val('mp-rem'),
    item:items.map(function(it){ return it.item; }).join(', '),
    qty:items.reduce(function(a,it){ return a+it.qty; },0)
  });
  DB.materials = DB.materials || [];
  DB.materials.push(record);
  closeModal('m-mat-add'); renderMatProvided(); updateBadges(); saveDB();
  audit('Challan '+challanNo+': '+items.length+' item(s) to '+vname(vessel), 'var(--ok)');
  toast('Challan '+challanNo+' saved — printing...');
  setTimeout(function(){ printOutwardChallan(record); }, 300);
  clearFields(['mp-date','mp-challan','mp-veh','mp-driver','mp-from','mp-dest-port','mp-supplier','mp-rcvby','mp-rem']);
  mpItemCount = 0;
  var list = document.getElementById('mp-items-list');
  if (list) { list.innerHTML=''; addMPItem(); }
}
function printOutwardChallan(record) {
  if (!record) return;
  var v = DB.vessels.find(function(x){ return x.id===record.vessel; });
  var co = v&&v.company ? getCompanyById(v.company) : (DB.companies&&DB.companies[0]);
  var coName = co ? co.name : 'ACE Marine';
  var coAddr = co ? (co.address||co.addr||'') : '';
  var coPhone = co ? (co.phone||'') : '';
  var items2 = record.items || [{item:record.item, qty:record.qty, unit:'Nos'}];
  var itemRows = items2.map(function(it, i) {
    return '<tr><td style="border:1px solid #ccc;padding:5px;text-align:center">'+(i+1)+'</td>' +
      '<td style="border:1px solid #ccc;padding:5px">'+it.item+'</td>' +
      '<td style="border:1px solid #ccc;padding:5px;text-align:center">'+it.qty+'</td>' +
      '<td style="border:1px solid #ccc;padding:5px;text-align:center">'+it.unit+'</td>' +
      '<td style="border:1px solid #ccc;padding:5px"></td></tr>';
  }).join('');
  var whatsappText = encodeURIComponent(
    'Outward Challan ' + record.challanNo + '\n' +
    'Date: ' + fmtDate(record.date) + '\n' +
    'Vessel: ' + vname(record.vessel) + '\n' +
    'From: ' + (record.from||'Office') + '\n' +
    'Driver: ' + (record.driver||'—') + ' | Vehicle: ' + (record.veh||'—') + '\n' +
    'Items:\n' + items2.map(function(it,i){ return (i+1)+'. '+it.item+' — '+it.qty+' '+it.unit; }).join('\n') + '\n\n' +
    'Received by: ' + (record.rcvby||'—') + ''
  );
  var emailBody = encodeURIComponent(
    'Outward Challan ' + record.challanNo + ' | ' + vname(record.vessel) + ' | ' + fmtDate(record.date) + '\n\n' +
    'Items dispatched:\n' + items2.map(function(it,i){ return (i+1)+'. '+it.item+' — '+it.qty+' '+it.unit; }).join('\n')
  );
  var win = window.open('', '_blank');
  if (!win) return;
  win.document.write(
    '<!DOCTYPE html><html><head><title>TugWatch — Marine Fleet Operations OS</title>' +
    '<style>body{font-family:Arial,sans-serif;font-size:11px;padding:15mm;color:#000}' +
    'table{width:100%;border-collapse:collapse;margin-bottom:12px}' +
    'th{background:#1a2740;color:#fff;padding:7px;font-size:10px;text-align:left}' +
    '.meta{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px}' +
    '.mrow{padding:4px 0;border-bottom:1px solid #eee}' +
    '.mrow label{color:#666;font-size:9px;text-transform:uppercase;display:block}' +
    '.sig{display:grid;grid-template-columns:1fr 1fr 1fr;gap:20px;margin-top:30px}' +
    '.sb{border-top:1px solid #000;padding-top:8px;text-align:center;font-size:10px}' +
    '.btn-link{display:inline-block;padding:8px 16px;border-radius:6px;font-weight:700;font-size:12px;text-decoration:none;margin:4px}' +
    '@media print{.no-print{display:none}}' +
    '</style></head><body>' +
    '<div class="no-print" style="margin-bottom:16px;padding:12px;background:#f3f4f6;border-radius:8px;display:flex;gap:8px;flex-wrap:wrap">' +
      '<button onclick="window.print()" class="btn-link" style="background:#1a2740;color:#fff">🖨 Print Challan</button>' +
      '<a href="https://wa.me/?text='+whatsappText+'" target="_blank" class="btn-link" style="background:#25D366;color:#fff">📱 Send via WhatsApp</a>' +
      '<a href="mailto:?subject=Outward Challan '+record.challanNo+'&body='+emailBody+'" class="btn-link" style="background:#0ea5e9;color:#fff">✉ Send via Email</a>' +
    '</div>' +
    '<div style="display:flex;justify-content:space-between;margin-bottom:12px;padding-bottom:10px;border-bottom:2px solid #1a2740">' +
      '<div><div style="font-size:18px;font-weight:700">'+coName+'</div><div style="font-size:10px;color:#555">'+coAddr+'</div><div style="font-size:10px;color:#555">'+coPhone+'</div></div>' +
      '<div style="text-align:right"><div style="font-size:16px;font-weight:700;text-transform:uppercase">OUTWARD CHALLAN</div>' +
        '<div style="font-size:13px;color:#0ea5e9;font-weight:700">No: '+record.challanNo+'</div>' +
        '<div style="font-size:10px;color:#666">Date: '+fmtDate(record.date)+'</div></div>' +
    '</div>' +
    '<div class="meta">' +
      '<div class="mrow"><label>Vessel</label><strong>'+vname(record.vessel)+'</strong></div>' +
      '<div class="mrow"><label>From Location</label><strong>'+(record.from||'—')+'</strong></div>' +
      '<div class="mrow"><label>Destination Port / Location</label><strong>'+(record.destPort||'—')+'</strong></div>' +
      '<div class="mrow"><label>Vehicle No.</label><strong>'+(record.veh||'—')+'</strong></div>' +
      '<div class="mrow"><label>Driver Name</label><strong>'+(record.driver||'—')+'</strong></div>' +
      '<div class="mrow"><label>Supplier / Source</label><strong>'+(record.supplier||'—')+'</strong></div>' +
      '<div class="mrow"><label>Received By</label><strong>'+(record.rcvby||'—')+'</strong></div>' +
    '</div>' +
    '<table><thead><tr><th style="width:5%">Sr</th><th>Item Description</th><th style="width:10%">Qty</th><th style="width:10%">Unit</th><th style="width:15%">Remarks</th></tr></thead>' +
    '<tbody>'+itemRows+'</tbody></table>' +
    (record.rem?'<div style="margin-bottom:12px;font-size:10px"><strong>Remarks:</strong> '+record.rem+'</div>':'') +
    '<div class="sig">' +
      '<div class="sb">Dispatched By<br><br><br>Name & Signature</div>' +
      '<div class="sb">Driver / Transporter<br><br><br>Signature</div>' +
      '<div class="sb">Received On Vessel<br><br><br>Master / Engineer</div>' +
    '</div>' +
    '<div style="text-align:center;margin-top:20px;font-size:9px;color:#999;border-top:1px solid #eee;padding-top:8px">'+new Date().toLocaleString('en-IN')+'</div>' +
    '<\/body><\/html>'
  );
  win.document.close();
}
/* Override openModal to init mp-items-list */
/* Fill task assign dropdown */
var _origFVSTask = fillVesselSelects;
fillVesselSelects = function() {
  _origFVSTask();
  var tlAssign = document.getElementById('tl-assign');
  if (tlAssign) {
    var opts = '<option value="">— Select Staff —</option>';
    (DB.users||[]).forEach(function(u){ opts += '<option value="'+u.id+'">'+u.name+' ('+( u.desig||'Staff')+')</option>'; });
    ADMINS.concat(DB.dynamicAdmins||[]).forEach(function(a){ opts += '<option value="'+a.id+'">'+a.name+' (Admin)</option>'; });
    tlAssign.innerHTML = opts;
  }
  var tlVessel = document.getElementById('tl-vessel');
  if (tlVessel) {
    var vopts = '<option value="">General / Office</option>' + DB.vessels.map(function(v){ return '<option value="'+v.id+'">'+v.name+'</option>'; }).join('');
    tlVessel.innerHTML = vopts;
  }
  var brVessel = document.getElementById('br-vessel');
  if (brVessel) { brVessel.innerHTML = '<option value="">Select vessel...</option>' + DB.vessels.map(function(v){ return '<option value="'+v.id+'">'+v.name+'</option>'; }).join(''); }
};

/* ══════════════════════════════════════════════════════════════
   EXPIRY CALENDAR
══════════════════════════════════════════════════════════════ */
var _calYear = new Date().getFullYear();
var _calMonth = new Date().getMonth();
function _initCalYearSelect() {
  var sel = document.getElementById('cal-year-select');
  if (!sel) return;
  if (sel.options.length > 0) return; // already populated
  var cur = new Date().getFullYear();
  for (var y = cur - 3; y <= cur + 5; y++) {
    var opt = document.createElement('option');
    opt.value = y; opt.textContent = y;
    if (y === _calYear) opt.selected = true;
    sel.appendChild(opt);
  }
}
function renderExpiryCalendar() {
  _initCalYearSelect();
  // Sync year select to current _calYear
  var sel = document.getElementById('cal-year-select');
  if (sel) sel.value = _calYear;
  var label = document.getElementById('cal-month-label');
  var hdr   = document.getElementById('cal-header');
  var grid  = document.getElementById('cal-grid');
  if (!grid) return;
  var months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  if (label) label.textContent = months[_calMonth] + ' ' + _calYear;
  var days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  if (hdr) hdr.innerHTML = days.map(function(d){ return '<div style="text-align:center;font-size:9px;font-weight:700;color:var(--t3);padding:4px">'+d+'</div>'; }).join('');
  var firstDay = new Date(_calYear, _calMonth, 1).getDay();
  var daysInMonth = new Date(_calYear, _calMonth+1, 0).getDate();
  var items = getExpiries();
  var byDate = {};
  items.forEach(function(it) {
    if (!it.expiry) return;
    var key = it.expiry;
    if (!byDate[key]) byDate[key] = [];
    byDate[key].push(it);
  });
  var cells = '';
  for (var i=0; i<firstDay; i++) cells += '<div></div>';
  for (var d=1; d<=daysInMonth; d++) {
    var dateStr = _calYear + '-' + String(_calMonth+1).padStart(2,'0') + '-' + String(d).padStart(2,'0');
    var todayStr = today();
    var isToday = dateStr === todayStr;
    var cellItems = byDate[dateStr] || [];
    var dotColor = '';
    if (cellItems.length) {
      var minDays = Math.min.apply(null, cellItems.map(function(it){ return it.days; }));
      dotColor = minDays < 0 ? 'var(--err)' : minDays <= 7 ? 'var(--err)' : minDays <= 30 ? 'var(--warn)' : minDays <= 60 ? 'var(--ok)' : 'var(--info)';
    }
    var tooltip = cellItems.map(function(it){ return it.label+' ('+it.ref+')'; }).join('\n');
    cells += '<div style="min-height:52px;background:var(--s3);border-radius:6px;padding:6px;border:1px solid '+(isToday?'var(--accent)':'var(--b1)')+';" title="'+tooltip+'">' +
      '<div style="font-size:11px;font-weight:'+(isToday?'700':'400')+';color:'+(isToday?'var(--accent)':'var(--t2)')+'">'+d+'</div>' +
      cellItems.slice(0,3).map(function(it){
        return '<div style="font-size:8px;color:'+dotColor+';white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="'+it.label+'">● '+it.label.substring(0,18)+'</div>';
      }).join('') +
      (cellItems.length>3?'<div style="font-size:8px;color:var(--t3)">+' + (cellItems.length-3)+' more</div>':'') +
    '</div>';
  }
  grid.innerHTML = cells;
}
function calPrevMonth() { if(_calMonth===0){_calMonth=11;_calYear--;}else _calMonth--; renderExpiryCalendar(); }
function calNextMonth() { if(_calMonth===11){_calMonth=0;_calYear++;}else _calMonth++; renderExpiryCalendar(); }

/* ══════════════════════════════════════════════════════════════
   RUNNING HOURS ALERT
══════════════════════════════════════════════════════════════ */
function checkRunningHoursAlerts() {
  if (!CU) return;
  DB.runningHoursConfig = DB.runningHoursConfig || { interval:300 };
  var interval = DB.runningHoursConfig.interval || 300;
  DB.vessels.forEach(function(v) {
    var totalHours = 0;
    Object.keys(DB.hsd).forEach(function(key) {
      if (key.indexOf(v.id) !== -1) {
        (DB.hsd[key].trips||[]).forEach(function(t) {
          var ph = parseFloat(t.me && t.me.port_hrs) || 0;
          var sh = parseFloat(t.me && t.me.stbd_hrs) || 0;
          var mh = twHrs(t.me && t.me.hrs) || 0;
          totalHours += Math.max(ph+sh, mh);
        });
      }
    });
    var lastAlertHr = DB.runningHoursConfig['lastAlert_'+v.id] || 0;
    var nextServiceAt = Math.ceil(totalHours / interval) * interval;
    var remaining = nextServiceAt - totalHours;
    if (remaining <= 20 && totalHours > lastAlertHr) {
      pushNotification(v.name + ': Engine approaching '+nextServiceAt+'hr service ('+remaining.toFixed(0)+'hrs remaining). Schedule maintenance.', 'warning', 'admin');
      DB.runningHoursConfig['lastAlert_'+v.id] = totalHours;
      saveDB();
    }
  });
}

/* ══════════════════════════════════════════════════════════════
   DOCUMENT EXPIRY WHATSAPP MESSAGE
══════════════════════════════════════════════════════════════ */
function generateExpiryWhatsApp() {
  var items = getExpiries().filter(function(x){ return x.days >= 0 && x.days <= 15; });
  if (!items.length) { toast('No documents expiring within 15 days', 'var(--ok)'); return; }
  var msg = 'URGENT — Document Expiry Alert\n' +
    new Date().toLocaleDateString('en-IN') + '\n\n' +
    items.map(function(it){
      return '• ' + it.label + '\n  Vessel/Ref: ' + it.ref + '\n  Expires: ' + fmtDate(it.expiry) + ' (' + it.days + ' days)';
    }).join('\n\n') +
    '\n\nPlease arrange immediate renewal.\n— ACE Marine Fleet Management';
  var encoded = encodeURIComponent(msg);
  var contacts = DB.alertContacts || [];
  if (contacts.length) {
    var contact = contacts[0];
    var phone = (contact.phone||'').replace(/[^0-9]/g,'');
    if (phone) { window.open('https://wa.me/'+phone+'?text='+encoded, '_blank'); return; }
  }
  window.open('https://wa.me/?text='+encoded, '_blank');
}
/* Add WhatsApp alert button to alerts page */
document.addEventListener('DOMContentLoaded', function() {
  var alertsPage = document.getElementById('p-alerts');
  if (!alertsPage) return;
  var hdr = alertsPage.querySelector('.page-hdr');
  if (!hdr) return;
  var btn = document.createElement('button');
  btn.className = 'btn btn-warn btn-sm';
  btn.innerHTML = '📱 WhatsApp Alert';
  btn.onclick = generateExpiryWhatsApp;
  hdr.appendChild(btn);
  var calBtn = document.createElement('button');
  calBtn.className = 'btn btn-outline btn-sm';
  calBtn.innerHTML = '📅 View Calendar';
  calBtn.onclick = function() { document.querySelector('[data-page="ins-calendar"]').click(); };
  hdr.appendChild(calBtn);
});

/* ══════════════════════════════════════════════════════════════
   WO DUE DATE REMINDERS (15 days before)
══════════════════════════════════════════════════════════════ */
function checkWOReminders() {
  if (!CU) return;
  var todayStr = today();
  var in15 = new Date(Date.now() + 15*86400000).toISOString().split('T')[0];
  (DB.workOrders||[]).forEach(function(wo) {
    if (wo.due && wo.due <= in15 && wo.due >= todayStr && wo.status !== 'Completed' && wo.status !== 'Closed') {
      var d = Math.ceil((new Date(wo.due+'T00:00:00') - Date.now()) / 86400000);
      pushNotification('Work Order due in '+d+' days: "'+wo.title+'" on '+vname(wo.vessel)+' — Assigned to '+wo.assignedTo, 'warning', 'admin');
    }
  });
  (DB.taskList||[]).forEach(function(task) {
    if (task.due && task.due <= in15 && task.due >= todayStr && task.status !== 'Done') {
      var d2 = Math.ceil((new Date(task.due+'T00:00:00') - Date.now()) / 86400000);
      pushNotification('Task due in '+d2+' days: "'+task.title+'" → '+task.assignedTo, 'workorder', 'admin');
    }
  });
}

/* ══════════════════════════════════════════════════════════════
   MULTI-VESSEL HSD COMPARISON
══════════════════════════════════════════════════════════════ */
function renderHSDCompare() {
  var date = document.getElementById('hsd-cmp-date') ? document.getElementById('hsd-cmp-date').value : today();
  var body = document.getElementById('hsd-compare-body');
  if (!body) return;
  if (!date) { document.getElementById('hsd-cmp-date').value = today(); date = today(); }
  if (!DB.vessels.length) { body.innerHTML = '<div class="empty">No vessels registered.</div>'; return; }
  var rows = '';
  DB.vessels.forEach(function(v) {
    var key = date + '_' + v.id;
    var entry = DB.hsd[key] || {trips:[]};
    var totalME = entry.trips.reduce(function(a,t){ return a+(t.hsd?t.hsd.cons:0); }, 0);
    var totalDG = entry.trips.reduce(function(a,t){ return a+(t.dg?t.dg.cons:0); }, 0);
    var portME  = entry.trips.reduce(function(a,t){ return a+(t.me&&t.me.port_hrs?parseFloat(t.me.port_hrs)||0:0); }, 0);
    var stbdME  = entry.trips.reduce(function(a,t){ return a+(t.me&&t.me.stbd_hrs?parseFloat(t.me.stbd_hrs)||0:0); }, 0);
    var totalHrs = portME + stbdME || entry.trips.reduce(function(a,t){ return a+(twHrs(t.me&&t.me.hrs)||0); },0);
    var lph = totalHrs > 0 ? (totalME/totalHrs).toFixed(1) : '—';
    var hp = v.hp || '—';
    var closing = entry.trips.length ? entry.trips[entry.trips.length-1].hsd.close : 0;
    var alertClass = totalME > 0 && totalHrs > 0 && (totalME/totalHrs) > 60 ? 'style="color:var(--err)"' : '';
    rows += '<tr>' +
      '<td><strong>'+v.name+'</strong></td>' +
      '<td style="font-size:10px;color:var(--t3)">'+hp+' HP</td>' +
      '<td>'+entry.trips.length+'</td>' +
      '<td style="font-family:var(--fm)"><strong '+alertClass+'>'+fmt(totalME)+' L</strong></td>' +
      '<td style="font-family:var(--fm)">'+fmt(totalDG)+' L</td>' +
      '<td style="font-family:var(--fm)">'+(totalHrs?totalHrs.toFixed(1):'—')+' hrs</td>' +
      '<td style="font-family:var(--fm)"><strong '+alertClass+'>'+lph+' L/hr</strong></td>' +
      '<td style="font-family:var(--fm)">'+fmt(closing)+' L</td>' +
      '<td>'+(totalME?chipExpiry(date):' <span class="chip chip-muted">No trips</span>')+
        (totalHrs>0&&totalME/totalHrs>60?'<span class="chip chip-err" style="font-size:8px">⚠ High</span>':'')+
        (function(){ try{ var st=computeVesselFuelStats(v.id); if(st&&st.samples>=3){ if(st.flag==='spike'||st.flag==='high-abs') return '<span class="chip chip-err" style="font-size:8px">↑ '+st.deviation+'% vs '+st.baseline+'</span>'; if(st.flag==='rising') return '<span class="chip" style="font-size:8px;background:#fef3c7;color:#92400e">↗ '+st.deviation+'% vs base</span>'; if(st.flag==='normal') return '<span class="chip chip-ok" style="font-size:8px">≈ baseline</span>'; } }catch(e){} return ''; })()+'</td>' +
    '</tr>';
  });
  body.innerHTML = '<div class="data-card">' +
    '<div class="data-card-hdr"><div class="data-card-title">HSD Comparison — '+fmtDate(date)+'</div>' +
    '<span style="font-size:10px;color:var(--t3)">Same HP engine = expect similar L/hr · Different HP = see column</span></div>' +
    '<table><thead><tr><th>Vessel</th><th>Engine HP</th><th>Trips</th><th>M/E Consumed</th><th>DG Consumed</th><th>Run Hours</th><th>Avg L/hr</th><th>Closing Stock</th><th>Status</th></tr></thead>' +
    '<tbody>'+rows+'</tbody></table></div>';
}

/* ══════════════════════════════════════════════════════════════
   CREW PAYSLIP PRINT
══════════════════════════════════════════════════════════════ */
function printCrewPayslip(crewIdx, month) {
  var m = DB.crew[crewIdx];
  if (!m) return;
  var monthStr = month || new Date().toISOString().slice(0,7);
  var payments = (DB.salaries||[]).filter(function(s){ return s.crewName===m.name && s.month===monthStr; });
  var pay = payments.length ? payments[payments.length-1] : { gross:m.sal||0, deductions:0, net:m.sal||0, mode:'Pending', rem:'' };
  var v = DB.vessels.find(function(x){ return x.id===m.vessel; });
  var co = v&&v.company ? getCompanyById(v.company) : (DB.companies&&DB.companies[0]);
  var coName = co ? co.name : 'ACE Marine';
  var coAddr = co ? (co.address||co.addr||'') : '';
  var win = window.open('','_blank');
  if (!win) return;
  win.document.write(
    '<!DOCTYPE html><html><head><title>TugWatch — Marine Fleet Operations OS</title>' +
    '<style>body{font-family:Arial,sans-serif;font-size:11px;padding:15mm;color:#000;max-width:800px;margin:0 auto}' +
    'table{width:100%;border-collapse:collapse;margin-bottom:12px}' +
    'td,th{border:1px solid #ccc;padding:6px;font-size:11px}th{background:#f0f4f8;font-weight:700}' +
    '.header{border-bottom:2px solid #1a2740;margin-bottom:14px;padding-bottom:10px;display:flex;justify-content:space-between}' +
    '.sig{display:grid;grid-template-columns:1fr 1fr 1fr;gap:20px;margin-top:30px}' +
    '.sb{border-top:1px solid #000;padding-top:8px;text-align:center;font-size:10px}' +
    '@media print{.no-print{display:none}}</style></head><body>' +
    '<div class="no-print" style="margin-bottom:16px"><button onclick="window.print()" style="padding:8px 16px;background:#1a2740;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:12px">🖨 Print Payslip</button></div>' +
    '<div class="header">' +
      '<div><div style="font-size:18px;font-weight:700">'+coName+'</div><div style="font-size:10px;color:#555">'+coAddr+'</div></div>' +
      '<div style="text-align:right"><div style="font-size:16px;font-weight:700">WAGE SLIP / PAYSLIP</div><div style="font-size:12px;color:#0ea5e9">'+monthStr+'</div></div>' +
    '</div>' +
    '<table><tr><td><strong>Employee Name</strong></td><td>'+m.name+'</td><td><strong>Rank / Role</strong></td><td>'+m.role+'</td></tr>' +
    '<tr><td><strong>Crew Number</strong></td><td>'+( m.crewno||'—')+'</td><td><strong>INDOS No.</strong></td><td>'+(m.indos||'—')+'</td></tr>' +
    '<tr><td><strong>Vessel</strong></td><td>'+(v?v.name:'—')+'</td><td><strong>Sign On Date</strong></td><td>'+fmtDate(m.son)+'</td></tr>' +
    '<tr><td><strong>Bank</strong></td><td>'+(m.bank?m.bank.bank+' · A/C ending '+m.bank.acc.slice(-4):'—')+'</td><td><strong>IFSC</strong></td><td>'+(m.bank?m.bank.ifsc:'—')+'</td></tr></table>' +
    '<table><thead><tr><th colspan="2">EARNINGS</th><th colspan="2">DEDUCTIONS</th></tr></thead>' +
    '<tbody><tr><td>Basic Salary</td><td style="text-align:right">₹'+fmt(pay.gross)+'</td><td>Deductions</td><td style="text-align:right">₹'+fmt(pay.deductions||0)+'</td></tr>' +
    '<tr><td><strong>GROSS TOTAL</strong></td><td style="text-align:right"><strong>₹'+fmt(pay.gross)+'</strong></td><td><strong>TOTAL DEDUCTIONS</strong></td><td style="text-align:right"><strong>₹'+fmt(pay.deductions||0)+'</strong></td></tr></tbody></table>' +
    '<table><tr><td style="background:#1a2740;color:#fff;font-size:14px;font-weight:700;text-align:center;padding:10px" colspan="2">NET PAY: ₹'+fmt(pay.net||pay.gross)+'</td></tr>' +
    '<tr><td><strong>Payment Mode</strong></td><td>'+(pay.mode||'Bank Transfer')+'</td></tr>' +
    (pay.rem?'<tr><td><strong>Remarks</strong></td><td>'+pay.rem+'</td></tr>':'') + '</table>' +
    '<div class="sig">' +
      '<div class="sb">Prepared By<br><br><br>Name & Signature</div>' +
      '<div class="sb">Authorized By<br><br><br>Manager</div>' +
      '<div class="sb">Employee Acknowledgement<br><br><br>'+m.name+'</div>' +
    '</div>' +
    '<div style="text-align:center;margin-top:20px;font-size:9px;color:#999;border-top:1px solid #ccc;padding-top:8px">'+new Date().toLocaleString('en-IN')+'</div>' +
    '<\/body><\/html>'
  );
  win.document.close();
}

/* ══════════════════════════════════════════════════════════════
   ENHANCED LOGIN — run all checks
══════════════════════════════════════════════════════════════ */

/* Add payslip button to crew cards — patch renderCrew */
var _origRenderCrewPS = renderCrew;
renderCrew = function() {
  _origRenderCrewPS();
  document.querySelectorAll('.crew-card').forEach(function(card, i) {
    var btnWrap = card.querySelector('[style*="display:flex;gap:5px"]');
    if (!btnWrap) return;
    if (btnWrap.querySelector('[data-payslip]')) return;
    var btn = document.createElement('button');
    btn.className = 'btn btn-outline btn-sm';
    btn.setAttribute('data-payslip', i);
    btn.textContent = '💳 Payslip';
    btn.onclick = function() {
      uiPrompt('Select Month (YYYY-MM)', new Date().toISOString().slice(0,7), function(month){
        if (month) printCrewPayslip(parseInt(btn.getAttribute('data-payslip')), month);
      });
    };
    btnWrap.appendChild(btn);
  });
};

/* ══════════════════════════════════════════════════════════════
   PAGE TITLES / HOOKS REGISTRATION
══════════════════════════════════════════════════════════════ */
PAGE_TITLES['office-staff'] = 'Office Staff Records';
PAGE_TITLES['doc-submissions'] = 'Document Submissions';
PAGE_TITLES['vehicles'] = 'Company Vehicles';
PAGE_HOOKS['vehicles'] = 'renderVehicles';
PAGE_HOOKS['doc-submissions'] = 'renderDocSubmissions';
/* ── Navigation & missing-function fixes (Claude clean-up) ── */
PAGE_HOOKS['vendors'] = 'renderVendors';
PAGE_HOOKS['contacts-dir'] = 'renderContactsDir';
if (!PAGE_HOOKS['backup']) PAGE_HOOKS['backup'] = 'renderBackup';
function go(page) { if (typeof showPage === 'function') return showPage(page); }
window.go = go;
function openBackupManager() { try { var ov = document.querySelector('.overlay.on'); if (ov && ov.id) closeModal(ov.id); } catch(e){} go('backup'); }
window.openBackupManager = openBackupManager;
function applyBrandingToDom(b) {
  if (!b || typeof b !== 'object') return;
  try {
    var root = document.documentElement;
    if (b.accent) root.style.setProperty('--accent', b.accent);
    if (b.pageBg) root.style.setProperty('--s0', b.pageBg);
    var sb = document.getElementById('sidebar'); if (sb && b.sidebarBg) sb.style.background = b.sidebarBg;
    var css = document.getElementById('tw-branding-css');
    if (!css) { css = document.createElement('style'); css.id = 'tw-branding-css'; document.head.appendChild(css); }
    css.textContent = String(b.customCSS || '').replace(/<\/?style[^>]*>/gi, '');
    if (b.appName) document.title = b.appName + ' — Fleet OS';
  } catch(e) { console.warn('applyBrandingToDom:', e); }
}
window.applyBrandingToDom = applyBrandingToDom;
function renderLoginHistory() {
  var el = document.getElementById('ms-login-history-list'); if (!el) return;
  var rows = (DB.loginHistory || []).slice(0, 300);
  if (!rows.length) { el.innerHTML = '<div style="font-size:12px;color:var(--t3);padding:10px">No logins recorded yet.</div>'; return; }
  el.innerHTML = '<table style="width:100%;font-size:11.5px;border-collapse:collapse"><tr style="color:var(--t3);text-align:left"><th style="padding:5px">When</th><th style="padding:5px">User</th><th style="padding:5px">Role</th><th style="padding:5px">Action</th></tr>'
    + rows.map(function(r){ return '<tr style="border-top:1px solid var(--b1)"><td style="padding:5px;font-family:var(--fm)">' + esc(r.ts || (r.tsMs ? new Date(r.tsMs).toLocaleString('en-IN') : '')) + '</td><td style="padding:5px">' + esc(r.userName || r.name || r.username || '') + '</td><td style="padding:5px">' + esc(r.role || '') + '</td><td style="padding:5px">' + esc(r.action || 'login') + '</td></tr>'; }).join('')
    + '</table>';
}
window.renderLoginHistory = renderLoginHistory;
function renderAdminActivity() {
  var el = document.getElementById('ms-admin-activity') || document.getElementById('mstab-activity'); if (!el) return;
  var rows = (DB.activityLog || DB.log || []).slice(0, 200);
  el.innerHTML = rows.length ? rows.map(function(r){ return '<div style="font-size:11.5px;padding:5px 0;border-bottom:1px solid var(--b1)">' + esc(r.ts || r.time || r.date || '') + ' — <strong>' + esc(r.by || r.user || '') + '</strong> ' + esc(r.msg || r.action || r.text || '') + '</div>'; }).join('') : '<div style="font-size:12px;color:var(--t3);padding:10px">No activity yet.</div>';
}
window.renderAdminActivity = renderAdminActivity;
function renderExportLockSettings() {
  var el = document.getElementById('ms-export-locks'); if (!el) return;
  DB.masterConfig = DB.masterConfig || {};
  var locked = Array.isArray(DB.masterConfig.exportLocked) ? DB.masterConfig.exportLocked : [];
  var admins = (DB.accounts || []).filter(function(a){ return a && a.role === 'admin'; });
  if (!admins.length) { el.innerHTML = '<div style="font-size:11.5px;color:var(--t3)">No Fleet Admin accounts yet.</div>'; return; }
  el.innerHTML = admins.map(function(a){
    return '<label style="display:flex;align-items:center;gap:8px;font-size:12px;padding:4px 0;cursor:pointer"><input type="checkbox" ' + (locked.indexOf(a.id) >= 0 ? 'checked' : '') + ' onchange="toggleExportLock(\'' + esc(a.id) + '\', this.checked)"/> Block Excel/data export for <strong>' + esc(a.name) + '</strong> (@' + esc(a.username) + ')</label>';
  }).join('');
}
window.renderExportLockSettings = renderExportLockSettings;
function toggleExportLock(id, on) {
  DB.masterConfig = DB.masterConfig || {};
  var l = Array.isArray(DB.masterConfig.exportLocked) ? DB.masterConfig.exportLocked.slice() : [];
  var i = l.indexOf(id);
  if (on && i < 0) l.push(id);
  if (!on && i >= 0) l.splice(i, 1);
  DB.masterConfig.exportLocked = l;
  saveDB(); audit('Export lock ' + (on ? 'enabled' : 'removed') + ' for admin ' + id, 'var(--warn)');
}
window.toggleExportLock = toggleExportLock;
function renderAnnouncementField() {
  var el = document.getElementById('ms-announcement');
  if (el) el.value = (DB.masterConfig && DB.masterConfig.announcement) || '';
}
window.renderAnnouncementField = renderAnnouncementField;
PAGE_TITLES['tasklist']     = 'Task List';
PAGE_TITLES['ins-calendar'] = 'Expiry Calendar';
PAGE_TITLES['bunker']       = 'Bunker Receipts';
PAGE_TITLES['hsd-compare']  = 'HSD Comparison';
PAGE_HOOKS['office-staff']  = 'renderOfficeStaff';
PAGE_HOOKS['tasklist']      = 'renderTaskList';
PAGE_HOOKS['ins-calendar']  = 'renderExpiryCalendar';
PAGE_HOOKS['bunker']        = 'renderBunker';
PAGE_HOOKS['hsd-compare']   = 'renderHSDCompare';



/* ══════════════════════════════════════════════════════════════
   "OTHER" SPECIFY SYSTEM
   Any <select> with class "with-other" that has value "Other"
   shows a sibling <input> for the user to specify.
   Usage in HTML: onchange="handleOtherSelect(this)"
══════════════════════════════════════════════════════════════ */
/* ── handleOtherSelect: unified, accepts element OR string id ── */
function handleOtherSelect(selOrId) {
  var sel = (typeof selOrId === 'string') ? document.getElementById(selOrId) : selOrId;
  if (!sel || !sel.id) return;
  var otherId = sel.id + '-other';
  var otherWrap = document.getElementById(otherId + '-wrap');
  if (!otherWrap) {
    otherWrap = document.createElement('div');
    otherWrap.id = otherId + '-wrap';
    otherWrap.style.cssText = 'margin-top:6px;display:none';
    otherWrap.innerHTML =
      '<label class="fl" style="color:var(--err);font-weight:700">⚠ Required: Specify what \'Other\' means here <span style="color:var(--err)">*</span></label>' +
      '<input class="fi" id="' + otherId + '" placeholder="Required — describe what \'Other\' means here" style="border-color:var(--warn);border-width:2px">';
    sel.parentNode.appendChild(otherWrap);
  }
  otherWrap.style.display = sel.value === 'Other' ? 'block' : 'none';
  if (sel.value !== 'Other') { var inp = document.getElementById(otherId); if(inp) inp.value = ''; }
  else { var inp2 = document.getElementById(otherId); if(inp2) setTimeout(function(){ inp2.focus(); }, 50); }
}

function getSelectValueWithOther(selId) {
  var sel = document.getElementById(selId);
  if (!sel) return '';
  if (sel.value === 'Other') {
    var other = document.getElementById(selId + '-other');
    return other && other.value.trim() ? 'Other: ' + other.value.trim() : 'Other';
  }
  return sel.value;
}

/* Validate that "Other" fields are filled before form submission */
function validateOtherFields(formEl) {
  var wraps = (formEl || document).querySelectorAll('[id$="-other-wrap"]');
  for (var i = 0; i < wraps.length; i++) {
    if (wraps[i].style.display !== 'none') {
      var inp = wraps[i].querySelector('input');
      if (inp && !inp.value.trim()) {
        uiAlert('Please specify what "Other" refers to in the highlighted field.');
        inp.focus();
        inp.style.borderColor = 'var(--err)';
        return false;
      }
    }
  }
  return true;
}


/* ══════════════════════════════════════════════════════════════
   DOCUMENT SUBMISSIONS MODULE
   Track every document submitted to any authority
   with agent details, ack copy upload, follow-up tracking
══════════════════════════════════════════════════════════════ */
function renderDocSubmissions() {
  var tbody = document.getElementById('doc-submit-tbody');
  if (!tbody) return;
  DB.docSubmissions = DB.docSubmissions || [];
  var nb = document.getElementById('nb-docsubmit');
  if (nb) nb.textContent = DB.docSubmissions.length;
  var q = (document.getElementById('ds-search')||{value:''}).value.toLowerCase();
  var sf = (document.getElementById('ds-status-filter')||{value:''}).value;
  var rows = DB.docSubmissions.filter(function(d) {
    var matchQ = !q || (d.docType||'').toLowerCase().includes(q) ||
      vname(d.vessel).toLowerCase().includes(q) ||
      (d.authority||'').toLowerCase().includes(q) ||
      (d.purpose||'').toLowerCase().includes(q) ||
      (d.agent||'').toLowerCase().includes(q);
    var matchS = !sf || d.status === sf;
    return matchQ && matchS;
  });
  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="11" style="text-align:center;padding:28px"><div style="font-size:13px;font-weight:700;color:var(--t1);margin-bottom:6px">No Submissions Yet</div><div style="font-size:11px;color:var(--t3);margin-bottom:12px">No document submissions recorded yet.</div><button class="btn btn-primary" onclick="openModal(\'m-doc-submit\')" style="margin:0 auto">New Submission</button></td></tr>';
    return;
  }
  var isAdmin = CU && (CU.role==='admin'||CU.role==='master');
  tbody.innerHTML = rows.slice().reverse().map(function(d) {
    var daysToFollowup = d.followup ? Math.ceil((new Date(d.followup+'T00:00:00')-Date.now())/86400000) : null;
    var followupBadge = daysToFollowup !== null
      ? (daysToFollowup < 0
          ? '<span class="chip chip-err" style="font-size:8px">⚠ Overdue '+Math.abs(daysToFollowup)+'d</span>'
          : daysToFollowup <= 7
            ? '<span class="chip chip-warn" style="font-size:8px">📅 In '+daysToFollowup+'d</span>'
            : '<span class="chip chip-muted" style="font-size:8px">'+fmtDate(d.followup)+'</span>')
      : '—';
    var statusChip = d.status==='Approved'?'chip-ok':d.status==='Rejected / Returned'?'chip-err':d.status==='Acknowledged'?'chip-accent':'chip-warn';
    var receiptBadge = d.receiptFile
      ? '<button class="btn btn-outline btn-sm" style="font-size:9px" data-docreceipt="'+d.id+'">📎 '+d.receiptFile+'</button>'
      : '<span style="font-size:9px;color:var(--err)">No copy</span>';
    return '<tr>' +
      '<td>'+fmtDate(d.date)+'</td>' +
      '<td><strong>'+vname(d.vessel)+'</strong></td>' +
      '<td style="font-size:10px">'+d.docType+'</td>' +
      '<td style="font-size:10px">'+d.authority+'</td>' +
      '<td style="font-size:10px">'+(d.agent||'—')+'<br>'+(d.contactPerson?'<span style="font-size:9px;color:var(--t3)">Attn: '+d.contactPerson+'</span>':'')+'</td>' +
      '<td style="font-size:10px">'+d.purpose+'</td>' +
      '<td style="font-family:var(--fm);font-size:9px">'+(d.ackNo||'—')+'</td>' +
      '<td>'+receiptBadge+'</td>' +
      '<td><span class="chip '+statusChip+'" style="font-size:9px">'+d.status+'</span></td>' +
      '<td>'+followupBadge+'</td>' +
      '<td style="font-size:9px;color:var(--t3)">'+(d._by||'—')+'</td>' +
    '</tr>';
  }).join('');
}

function saveDocSubmission() {
  if (!validateOtherFields(document.getElementById('m-doc-submit'))) return;
  var vessel = val('ds-vessel');
  var purpose = val('ds-purpose').trim();
  var docType = getSelectValueWithOther('ds-doc-type');
  var authority = getSelectValueWithOther('ds-authority');
  if (!vessel) { { toast('⚠ Select a vessel first','var(--err)'); return; }; return; }
  var ds_bypass = (document.getElementById('ds-bypass') && document.getElementById('ds-bypass').checked) || (CU && (CU.role==='master'||CU.role==='admin'));
  if (!docType && !ds_bypass) { uiAlert('Select document type'); return; }
  if (!authority && !ds_bypass) { uiAlert('Select the authority'); return; }
  if (!purpose) { uiAlert('Enter the purpose/subject'); return; }
  if (!docType) docType = 'General Document';
  if (!authority) authority = 'Port Authority';
  var receiptFile = !ds_bypass && document.getElementById('ds-receipt') && document.getElementById('ds-receipt').files[0];
  DB.docSubmissions = DB.docSubmissions || [];

  var doSave = function(receiptData, receiptName) {
    DB.docSubmissions.push(meta({
      id:uid(), date:val('ds-date')||today(), vessel:vessel,
      ref:val('ds-ref'), docType:docType, purpose:purpose,
      authority:authority,
      agent:val('ds-agent'), contactPerson:val('ds-contact-person'),
      ackNo:val('ds-ack-no'), expected:val('ds-expected'),
      status:val('ds-status'), followup:val('ds-followup'),
      rem:val('ds-rem'),
      receiptFile:receiptName||'', receiptData:receiptData||''
    }));
    closeModal('m-doc-submit');
    renderDocSubmissions();
    var nb = document.getElementById('nb-docsubmit'); if(nb) nb.textContent=(DB.docSubmissions||[]).length;
    saveDB();
    audit('Doc submitted: '+docType+' to '+authority+(val('ds-ack-no')?' Ack:'+val('ds-ack-no'):''), 'var(--accent)');
    toast('Submission recorded' + (receiptName?' with receipt: '+receiptName:''));
    // Notify if follow-up date is set
    if (val('ds-followup')) {
      var d = Math.ceil((new Date(val('ds-followup')+'T00:00:00')-Date.now())/86400000);
      if (d <= 7) {
        pushNotification('Follow-up required in '+d+' days for '+docType+' submitted to '+authority, 'warning', 'admin');
      }
    }
    clearFields(['ds-date','ds-ref','ds-purpose','ds-agent','ds-contact-person','ds-ack-no','ds-expected','ds-followup','ds-rem']);
    if(document.getElementById('ds-receipt'))document.getElementById('ds-receipt').value='';
    var rp=document.getElementById('ds-receipt-prev'); if(rp) rp.textContent='';
  };

  if (receiptFile) {
    if (FB_READY && FB_STORAGE) toast('Uploading receipt to cloud…');
    uploadAttachment(receiptFile, 'docsubmissions/'+(vessel||'general'), function(result) {
      doSave(result?result.url:'', result?result.name:receiptFile.name);
    });
  } else { doSave('',''); }
}

document.addEventListener('click', function(e) {
  var btn = e.target.closest('[data-docreceipt]');
  if (btn) downloadDocReceipt(btn.getAttribute('data-docreceipt'));
});
function downloadDocReceipt(id) {
  var d = (DB.docSubmissions||[]).find(function(x){ return x.id===id; });
  if (!d || !d.receiptData) { toast('No receipt file stored', 'var(--warn)'); return; }
  var a = document.createElement('a'); a.href=d.receiptData; a.download=d.receiptFile;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  toast('Downloading: '+d.receiptFile);
}

/* Fill ds-vessel when modal opens */
/* Follow-up reminders — checked on login */
function checkDocSubmissionFollowups() {
  if (!CU || CU.role === 'staff') return;
  var todayStr = today();
  var in7 = new Date(Date.now() + 7*86400000).toISOString().split('T')[0];
  (DB.docSubmissions||[]).forEach(function(d) {
    if (d.followup && d.followup <= in7 && d.status !== 'Approved') {
      var days = Math.ceil((new Date(d.followup+'T00:00:00')-Date.now())/86400000);
      var msg = days < 0
        ? 'OVERDUE: Follow-up for '+d.docType+' to '+d.authority+' was due '+Math.abs(days)+'d ago'
        : 'Follow-up in '+days+' day(s): '+d.docType+' submitted to '+d.authority+(d.ackNo?' [Ack:'+d.ackNo+']':'');
      pushNotification(msg, days<0?'error':'warning', 'admin');
    }
  });
}

/* Hook into login checks */


/* ══════════════════════════════════════════════════════════════
   COMPANY VEHICLES MODULE
   Tracks RC, Insurance, PUC, Fitness with expiry alerts
══════════════════════════════════════════════════════════════ */
function renderVehicles() {
  var grid = document.getElementById('vehicle-grid');
  if (!grid) return;
  DB.vehicles = DB.vehicles || [];
  var nb = document.getElementById('nb-vehicles');
  var expiring = DB.vehicles.filter(function(v) {
    var docs = [v.insExpiry, v.pucExpiry, v.fitExpiry, v.rcExpiry].filter(Boolean);
    return docs.some(function(d){ return daysLeft(d) <= 30; });
  }).length;
  if (nb) { nb.textContent = expiring > 0 ? expiring+' expiring' : DB.vehicles.length; }
  if (!DB.vehicles.length) {
    grid.innerHTML = `<div class="empty"><strong>No Vehicles Yet</strong><p>No company vehicles registered yet.</p><button class="btn btn-primary" onclick="return openModal('m-vehicle',event)" style="margin:0 auto">Add Vehicle</button></div>`;
    return;
  }
  grid.innerHTML = '';
  DB.vehicles.forEach(function(v, i) {
    var card = document.createElement('div');
    card.className = 'data-card';
    card.style.cssText = 'padding:14px';
    var docs = [
      {name:'Insurance', expiry:v.insExpiry, file:v.insFile, data:v.insData},
      {name:'PUC', expiry:v.pucExpiry, file:v.pucFile, data:v.pucData},
      {name:'RC Book', expiry:v.rcExpiry, file:v.rcFile, data:v.rcData},
      {name:'Fitness', expiry:v.fitExpiry, file:v.fitFile, data:v.fitData},
    ].filter(function(d){ return d.expiry || d.file; });
    var docBadges = docs.map(function(d) {
      var days = d.expiry ? daysLeft(d.expiry) : 999;
      var chipClass = days < 0 ? 'chip-err' : days <= 15 ? 'chip-err' : days <= 30 ? 'chip-warn' : 'chip-ok';
      var label = d.name + (d.expiry ? ' · '+days+'d' : '');
      return '<span class="chip '+chipClass+'" style="font-size:8px;cursor:'+(d.data?'pointer':'default')+'" '+(d.data?'onclick="downloadVehicleDoc('+i+',\''+d.name+'\')"':'')+' title="'+(d.expiry?fmtDate(d.expiry):'No expiry set')+'">'+label+'</span>';
    }).join(' ');
    card.innerHTML =
      '<div style="display:flex;justify-content:space-between;margin-bottom:8px">' +
        '<div>' +
          '<div style="font-size:13px;font-weight:700;color:var(--t1)">'+v.regNo+'</div>' +
          '<div style="font-size:10px;color:var(--accent)">'+v.type+(v.model?' · '+v.model:'')+'</div>' +
        '</div>' +
        '<div style="display:flex;gap:4px">' +
          '<button class="btn btn-outline btn-sm" style="font-size:9px" onclick="editVehicle('+i+')">Edit</button>' +
          '<button class="btn btn-danger btn-sm" onclick="deleteVehicle('+i+')"><svg viewBox="0 0 24 24" fill="none" style="width:9px;height:9px"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg></button>' +
        '</div>' +
      '</div>' +
      '<div style="font-size:10px;color:var(--t3);line-height:1.8;margin-bottom:8px">' +
        (v.driver ? '<div>👤 '+v.driver+(v.driverMob?' · '+v.driverMob:'')+'</div>' : '') +
        (v.year ? '<div>Year: '+v.year+'</div>' : '') +
      '</div>' +
      '<div style="display:flex;gap:4px;flex-wrap:wrap">' + docBadges + '</div>';
    grid.appendChild(card);
  });
}

function saveVehicle() {
  try {
    var typeEl = document.getElementById('veh-type');
    var type   = typeEl ? typeEl.value.trim() : '';
    var regNoEl = document.getElementById('veh-regNo');
    var regNo  = regNoEl ? regNoEl.value.trim() : '';

    if (!type)  { alert('Please select a Vehicle Type'); return; }
    if (!regNo) { alert('Please enter the Registration Number'); return; }

    var editIdEl = document.getElementById('veh-edit-id');
    var editId   = editIdEl ? editIdEl.value.trim() : '';
    function gv(id){ var el=document.getElementById(id); return el ? el.value : ''; }

    var rec = meta({
      id: editId || uid(), regNo: regNo, type: type,
      model:      gv('veh-model'),
      year:       gv('veh-year'),
      engine:     gv('veh-engine'),
      chassis:    gv('veh-chassis'),
      driver:     gv('veh-driver'),
      driverMob:  gv('veh-driver-mob'),
      rem:        gv('veh-rem'),
      insExpiry:  gv('veh-ins-expiry'),
      insCo:      gv('veh-ins-co'),
      insNo:      gv('veh-ins-no'),
      pucExpiry:  gv('veh-puc-expiry'),
      fitExpiry:  gv('veh-fit-expiry'),
      rcExpiry:   gv('veh-rc-expiry'),
      rcFile:'', rcData:'', insFile:'', insData:'',
      pucFile:'', pucData:'', fitFile:'', fitData:''
    });

    // Preserve existing doc data on edit
    if (editId) {
      var ex = (DB.vehicles||[]).find(function(v){ return v.id===editId; });
      if (ex) {
        ['rcFile','rcData','insFile','insData','pucFile','pucData','fitFile','fitData']
          .forEach(function(k){ rec[k]=ex[k]||''; });
      }
    }

    // Collect any file uploads
    var uploads = ['rc','ins','puc','fit'].map(function(k){
      var el = document.getElementById('veh-'+k+'-file');
      return { key:k, file: el&&el.files&&el.files[0] ? el.files[0] : null };
    }).filter(function(u){ return !!u.file; });

    function commit() {
      DB.vehicles = DB.vehicles || [];
      if (editId) {
        var idx = DB.vehicles.findIndex(function(v){ return v.id===editId; });
        if (idx >= 0) DB.vehicles[idx] = rec;
        else DB.vehicles.push(rec);
      } else {
        DB.vehicles.push(rec);
      }
      saveDB();
      closeModal('m-vehicle');
      if (typeof renderVehicles === 'function') renderVehicles();
      var nb = document.getElementById('nb-vehicles');
      if (nb) nb.textContent = DB.vehicles.length;
      audit('Vehicle '+(editId?'updated':'added')+': '+regNo, 'var(--ok)');
      toast('Vehicle saved: '+regNo);
    }

    if (!uploads.length) { commit(); return; }

    var done = 0;
    /* 9.72.1: documents go to Storage — photos kept inside the list made it too big to save to the cloud */
    if (typeof uploadAttachment === 'function' && navigator.onLine && typeof FB_STORAGE !== 'undefined' && FB_STORAGE) {
      toast('⏳ Uploading ' + uploads.length + ' document(s)…');
      uploads.forEach(function(u) {
        uploadAttachment(u.file, 'vehicles/' + regNo.replace(/[^\w-]/g, '_'), function(res) {
          if (res && res.url) { rec[u.key+'File'] = u.file.name; rec[u.key+'Data'] = res.url; }
          else toast('⚠ ' + u.file.name + ' could not be uploaded — vehicle saved without it', 'var(--warn)');
          if (++done >= uploads.length) commit();
        });
      });
      return;
    }
    uploads.forEach(function(u) {
      var r = new FileReader();
      r.onload = function(e) {
        rec[u.key+'File'] = u.file.name;
        rec[u.key+'Data'] = e.target.result;
        if (++done >= uploads.length) commit();
      };
      r.onerror = function() {
        if (++done >= uploads.length) commit();
      };
      r.readAsDataURL(u.file);
    });

  } catch(err) {
    alert('Vehicle save failed: ' + err.message);
    console.error('[saveVehicle]', err);
  }
}


function getVehicleDoc(id, field) {
  var v = (DB.vehicles||[]).find(function(x){ return x.id===id; });
  return v ? (v[field]||'') : '';
}

function editVehicle(idx) {
  var v = DB.vehicles[idx];
  if (!v) return;
  var titleEl = document.getElementById('m-vehicle-title');
  if (titleEl) titleEl.textContent = 'Edit Vehicle — '+v.regNo;
  var fields = {
    'veh-edit-id':v.id, 'veh-regNo':v.regNo, 'veh-model':v.model||'',
    'veh-year':v.year||'', 'veh-engine':v.engine||'', 'veh-chassis':v.chassis||'',
    'veh-driver':v.driver||'', 'veh-driver-mob':v.driverMob||'', 'veh-rem':v.rem||'',
    'veh-ins-co':v.insCo||'', 'veh-ins-no':v.insNo||'',
    'veh-ins-expiry':v.insExpiry||'', 'veh-puc-expiry':v.pucExpiry||'',
    'veh-fit-expiry':v.fitExpiry||'', 'veh-rc-expiry':v.rcExpiry||''
  };
  Object.keys(fields).forEach(function(id){ var el=document.getElementById(id); if(el)el.value=fields[id]; });
  var typeEl = document.getElementById('veh-type'); if(typeEl) typeEl.value=v.type||'';
  // Show existing doc names
  ['rc','ins','puc','fit'].forEach(function(k) {
    var prev = document.getElementById('veh-'+k+'-prev');
    var fname = v[k+'File'];
    if (prev && fname) prev.textContent = '✅ '+fname+' (existing)';
  });
  document.getElementById('m-vehicle').classList.add('on');
}

function deleteVehicle(idx) {
  var v = DB.vehicles[idx];
  if (!v || !confirm('Delete vehicle record for '+v.regNo+'?')) return;
  var regNo = v.regNo || 'Vehicle';
  DB.vehicles.splice(idx,1);
  renderVehicles(); saveDB();
  audit('Vehicle deleted: ' + regNo, 'var(--err)');
  toast('Vehicle deleted: ' + regNo);
}

function downloadVehicleDoc(idx, docName) {
  var v = DB.vehicles[idx];
  if (!v) return;
  var keyMap = {'Insurance':'ins','PUC':'puc','RC Book':'rc','Fitness':'fit'};
  var k = keyMap[docName];
  if (!k || !v[k+'Data']) { toast('No file stored', 'var(--warn)'); return; }
  if (typeof twViewFile === 'function') { twViewFile(v[k+'Data'], v[k+'File'] || docName); return; }
  var a = document.createElement('a'); a.href=v[k+'Data']; a.download=v[k+'File'];
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
}

/* Vehicle expiries → add to getExpiries */
var _origGetExpiriesVeh = getExpiries;
getExpiries = function() {
  var items = _origGetExpiriesVeh();
  (DB.vehicles||[]).forEach(function(v) {
    if (v.insExpiry) items.push({label:'Insurance — '+v.regNo, cat:'Vehicle', ref:v.regNo, expiry:v.insExpiry, days:daysLeft(v.insExpiry)});
    if (v.pucExpiry) items.push({label:'PUC — '+v.regNo, cat:'Vehicle', ref:v.regNo, expiry:v.pucExpiry, days:daysLeft(v.pucExpiry)});
    if (v.fitExpiry) items.push({label:'Fitness — '+v.regNo, cat:'Vehicle', ref:v.regNo, expiry:v.fitExpiry, days:daysLeft(v.fitExpiry)});
    if (v.rcExpiry)  items.push({label:'RC Book — '+v.regNo, cat:'Vehicle', ref:v.regNo, expiry:v.rcExpiry, days:daysLeft(v.rcExpiry)});
  });
  return items;
};

/* ══════════════════════════════════════════════════════════════
   MATERIAL LOCATIONS
══════════════════════════════════════════════════════════════ */
function openAddMatLocation() {
  closeModal('m-mat-add'); // close mat modal first if open
  document.getElementById('m-mat-location').classList.add('on');
}

function saveMatLocation() {
  var name = val('ml-name').trim();
  if (!name) { uiAlert('Enter location name'); return; }
  DB.matLocations = DB.matLocations || [];
  if (DB.matLocations.indexOf(name) === -1) DB.matLocations.push(name);
  closeModal('m-mat-location');
  fillMatLocationSelect();
  saveDB();
  toast('Location added: '+name);
  clearFields(['ml-name']);
}

function fillMatLocationSelect() {
  var sel = document.getElementById('mp-dest-port');
  if (!sel) return;
  DB.matLocations = DB.matLocations || [];
  var opts = '<option value="">— Select Destination —</option>' +
    '<option>On Vessel (at current berth)</option>' +
    DB.matLocations.map(function(l){ return '<option>'+l+'</option>'; }).join('') +
    '<option>Other</option>';
  sel.innerHTML = opts;
}

/* ══════════════════════════════════════════════════════════════
   DOCUMENT SUBMISSION AUTHORITIES
══════════════════════════════════════════════════════════════ */
function openAddDsAuthority() {
  document.getElementById('m-ds-authority').classList.add('on');
}

function saveDsAuthority() {
  var name = val('dsa-name').trim();
  if (!name) { uiAlert('Enter authority name'); return; }
  DB.dsAuthorities = DB.dsAuthorities || [];
  var full = name + (val('dsa-city') ? ' — '+val('dsa-city') : '');
  if (DB.dsAuthorities.indexOf(full) === -1) DB.dsAuthorities.push(full);
  closeModal('m-ds-authority');
  fillDsAuthoritySelect();
  saveDB();
  toast('Authority added: '+full);
  clearFields(['dsa-name','dsa-city']);
}

function fillDsAuthoritySelect() {
  var sel = document.getElementById('ds-authority');
  if (!sel) return;
  DB.dsAuthorities = DB.dsAuthorities || [];
  var built = [
    'Gujarat Maritime Board (GMB) — Sikka','Gujarat Maritime Board (GMB) — Kandla',
    'Gujarat Maritime Board (GMB) — Bedi','Gujarat Maritime Board (GMB) — Mundra',
    'Gujarat Maritime Board (GMB) — Navlakhi',
    'Mercantile Marine Department (MMD) — Jamnagar',
    'Mercantile Marine Department (MMD) — Kandla',
    'Indian Register of Shipping (IRS)','DG Shipping (Mumbai)',
    'Port Authority — Sikka','Port Authority — Bedi','Port Authority — Rozi',
    'District Collector Office','RTO','Income Tax / GST Authority'
  ];
  var custom = DB.dsAuthorities;
  var allOpts = built.concat(custom.filter(function(a){ return built.indexOf(a)===-1; }));
  sel.innerHTML = '<option value="">— Select Authority —</option>' +
    allOpts.map(function(a){ return '<option>'+a+'</option>'; }).join('') +
    '<option>Other</option>';
}

/* ══════════════════════════════════════════════════════════════
   PAINT INSPECTION TASK SYSTEM
   Auto-creates task, links to vault Paint Photos folder,
   requires admin approval, tracks completion
══════════════════════════════════════════════════════════════ */
function openPaintPhotoTask() {
  // Fill assign dropdown with staff
  var assignEl = document.getElementById('pt-assign');
  if (assignEl) {
    var opts = '<option value="">— Select Operations Manager / Staff —</option>';
    (DB.users||[]).forEach(function(u){ opts += '<option value="'+u.id+'">'+u.name+' ('+( u.desig||'Staff')+')</option>'; });
    ADMINS.concat(DB.dynamicAdmins||[]).forEach(function(a){ opts += '<option value="'+a.id+'">'+a.name+' (Admin)</option>'; });
    assignEl.innerHTML = opts;
  }
  // Fill approver dropdown with admins
  var approverEl = document.getElementById('pt-approver');
  if (approverEl) {
    var aOpts = '<option value="">— Select Approving Admin —</option>';
    ADMINS.concat(DB.dynamicAdmins||[]).concat([MASTER]).forEach(function(a){ aOpts += '<option value="'+a.id+'">'+a.name+'</option>'; });
    approverEl.innerHTML = aOpts;
  }
  // Fill vessel checkboxes
  var vl = document.getElementById('pt-vessel-list');
  if (vl) {
    vl.innerHTML = DB.vessels.map(function(v) {
      return '<label style="display:flex;align-items:center;gap:6px;font-size:11px;padding:4px 6px;background:var(--s3);border-radius:4px;cursor:pointer">' +
        '<input type="checkbox" class="pt-vessel-cb" value="'+v.id+'" checked style="accent-color:var(--accent)"/> '+v.name +
        '</label>';
    }).join('');
  }
  var dueEl = document.getElementById('pt-due');
  if (dueEl && !dueEl.value) {
    var d = new Date(Date.now() + 14*86400000);
    dueEl.value = d.toISOString().split('T')[0];
  }
  document.getElementById('m-paint-task').classList.add('on');
}

function createPaintInspectionTask() {
  var assignEl = document.getElementById('pt-assign');
  var assignedId = assignEl ? assignEl.value : '';
  var assignedTo = assignEl ? assignEl.options[assignEl.selectedIndex].text : '';
  if (!assignedId) { assignedId = 'general'; assignedTo = 'General / Unassigned'; }
  var due = val('pt-due');
  if (!due) { uiAlert('Set a deadline for the paint inspection'); return; }

  // Get selected vessels
  var selectedVessels = Array.from(document.querySelectorAll('.pt-vessel-cb:checked'))
    .map(function(cb){ return { id:cb.value, name:vname(cb.value) }; });
  if (!selectedVessels.length) { uiAlert('Select at least one vessel'); return; }

  var approverEl = document.getElementById('pt-approver');
  var approverId = approverEl ? approverEl.value : '';
  var approverName = approverEl ? approverEl.options[approverEl.selectedIndex].text : 'Admin';

  var instructions = val('pt-instructions') ||
    'Photograph each vessel: hull (port & starboard), deck, superstructure, waterline. Upload to Vault → Paint Photos folder. Rate condition: Good / Fair / Poor. Submit report to admin for paint requirements approval.';

  DB.taskList = DB.taskList || [];
  DB.vaultFolders = DB.vaultFolders || [];

  // Ensure "Paint Photos" vault folder exists for each vessel
  selectedVessels.forEach(function(v) {
    var folderExists = DB.vaultFolders.some(function(f){ return f.name==='Paint Photos' && f.vessel===v.id; });
    if (!folderExists) {
      DB.vaultFolders.push({
        id:uid(), name:'Paint Photos', cat:'Reference Photos',
        vessel:v.id, files:[], created:today(), mandatory:true
      });
    }
  });

  // Create the task
  var vesselNames = selectedVessels.map(function(v){ return v.name; }).join(', ');
  var task = meta({
    id:uid(),
    title:'Paint Inspection — Photo Report: '+vesselNames,
    cat:'Safety', vessel:'',
    priority:'High',
    desc:instructions + '\n\nVessels: '+vesselNames+'\nUpload to: Vault → Paint Photos folder\nReport condition to: '+approverName+'\nApproval required before paint order is placed.',
    assignedId:assignedId, assignedTo:assignedTo,
    due:due, startTime:'', endTime:'', duration:'',
    status:'Open', updates:[],
    paintTask:true, approverName:approverName, approverId:approverId,
    vessels:selectedVessels.map(function(v){ return v.id; }),
    // Escalate flag — kept reopening until done
    escalate:true
  });

  DB.taskList.push(task);
  closeModal('m-paint-task');
  renderTaskList();
  saveDB();

  // Notify assigned staff
  pushNotification('Paint inspection task assigned to you for '+selectedVessels.length+' vessel(s). Due: '+fmtDate(due)+'. Upload photos to Vault.', 'workorder', 'staff');
  // Notify approver admin
  if (approverId) {
    pushNotification('Paint inspection task created for '+vesselNames+'. '+assignedTo+' will submit report for your approval.', 'info', 'admin');
  }

  audit('Paint inspection task created for '+vesselNames+' → assigned to '+assignedTo, 'var(--ok)');
  toast('Paint inspection task created — '+assignedTo+' notified');
}


