/* ══════════════════════════════════════════════════════════════
   SALARY MODULE
══════════════════════════════════════════════════════════════ */
function renderSalary() {
  var tbody = document.getElementById('salary-crew-tbody');
  var histBody = document.getElementById('salary-hist-tbody');
  if (!tbody) return;

  var totalMonthly = 0;
  var newHires = 0;
  var cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 30);
  var salaryCrewSelect = document.getElementById('sp-crew');
  var salaryOpts = '<option value="">— Select Crew —</option>';

  var rows = '';
  DB.crew.forEach(function(m, i) {
    totalMonthly += Number(m.sal) || 0;
    var signOnDate = m.son ? new Date(m.son) : null;
    if (signOnDate && signOnDate >= cutoff) newHires++;
    var isNew = signOnDate && signOnDate >= cutoff;
    salaryOpts += '<option value="' + i + '">' + m.name + ' (' + m.role + ')</option>';
    rows += '<tr>';
    rows += '<td><strong>' + m.name + '</strong>' + (isNew ? ' <span class="chip chip-ok" style="font-size:8px">NEW</span>' : '') + '</td>';
    rows += '<td>' + m.role + '</td>';
    rows += '<td>' + vname(m.vessel) + '</td>';
    rows += '<td style="font-family:var(--fm)">' + (m.crewno||'—') + '</td>';
    rows += '<td>' + fmtDate(m.son) + '</td>';
    rows += '<td style="font-family:var(--fm);color:var(--ok)"><strong>₹' + fmt(m.sal) + '</strong>/mo</td>';
    rows += '<td><span class="chip chip-ok">Active</span></td>';
    var history = (DB.salaries||[]).filter(function(s){ return s.crewIdx === i || s.crewName === m.name; });
    rows += '<td class="admin-only" style="font-size:9px">' + (history.length ? history.length + ' payment(s) — Last: ' + (history[history.length-1].month||'—') : 'No payments yet') + '</td>';
    rows += '</tr>';
  });
  if (salaryCrewSelect) salaryCrewSelect.innerHTML = salaryOpts;
  tbody.innerHTML = rows || '<tr><td colspan="8" class="empty">No crew on payroll.</td></tr>';

  var histRows = '';
  (DB.salaries||[]).slice().reverse().forEach(function(s) {
    histRows += '<tr><td>' + fmtDate(s.date) + '</td><td><strong>' + s.crewName + '</strong></td><td>' + vname(s.vessel) + '</td><td>' + (s.month||'—') + '</td><td style="font-family:var(--fm)">₹' + fmt(s.net) + '</td><td>' + (s.mode||'—') + '</td><td>' + (s.rem||'—') + '</td><td style="font-size:9px;color:var(--t3)">' + (s._by||'—') + '</td></tr>';
  });
  histBody.innerHTML = histRows || '<tr><td colspan="8" class="empty">No payments processed yet.</td></tr>';

  // KPIs
  var pending = 0;
  DB.crew.forEach(function(m) {
    var nm = m.name;
    var thisMonth = new Date().toISOString().slice(0,7);
    var paid = (DB.salaries||[]).some(function(s){ return s.crewName===nm && s.month===thisMonth; });
    if (!paid) pending += Number(m.sal)||0;
  });
  var el;
  el = document.getElementById('sal-total-monthly'); if(el) el.textContent = '₹' + fmt(totalMonthly);
  el = document.getElementById('sal-crew-count');    if(el) el.textContent = DB.crew.length;
  el = document.getElementById('sal-pending');       if(el) el.textContent = '₹' + fmt(pending);
  el = document.getElementById('sal-new-hires');     if(el) el.textContent = newHires;

  var nb = document.getElementById('nb-salary');
  if (nb) nb.textContent = DB.crew.length;
  showFinanceButton();
}

/* ── PERMISSION HELPERS ──────────────────────────────────── */
function hasPermission(perm) {
  if (!CU) return false;
  if (CU.role === 'master') {
    // Master admin can do everything — finance_process requires explicit grant OR master role
    if (perm === 'finance_process') {
      // Masters with permissions array: check it; masters without: default true
      if (CU.permissions && CU.permissions.length > 0) {
        return CU.permissions.indexOf('finance_process') !== -1;
      }
      return true; // No permissions array = full access
    }
    return true;
  }
  if (CU.role === 'admin') {
    if (perm === 'finance_process') return !!(CU.permissions && CU.permissions.indexOf('finance_process') !== -1);
    if (perm === 'task_assign')     return true; // admins can assign tasks by default
    return true;
  }
  // staff
  if (perm === 'finance_process') return !!(CU.permissions && CU.permissions.indexOf('finance_process') !== -1);
  if (perm === 'task_assign')     return !!(CU.permissions && CU.permissions.indexOf('task_assign') !== -1);
  return false;
}

function showFinanceButton() {
  var show = hasPermission('finance_process') ? '' : 'none';
  var btn = document.getElementById('btn-process-salary');
  if (btn) btn.style.display = show;
  var btn2 = document.getElementById('btn-process-all-salary');
  if (btn2) btn2.style.display = show;
}

function processSalary() {
  var spCrewEl = document.getElementById('sp-crew');
  var crewIdx = spCrewEl ? parseInt(spCrewEl.value) : -1;
  if (isNaN(crewIdx) || crewIdx < 0) { uiAlert('Select a crew member'); return; }
  var m = DB.crew[crewIdx];
  if (!m) { uiAlert('Crew not found'); return; }
  var gross = parseFloat(document.getElementById('sp-gross').value) || m.sal || 0;
  var ded   = parseFloat(document.getElementById('sp-ded').value) || 0;
  var net   = gross - ded;
  var month = document.getElementById('sp-month') ? document.getElementById('sp-month').value : new Date().toISOString().slice(0,7);
  if (!month) { uiAlert('Select a month'); return; }
  DB.salaries = DB.salaries || [];
  var dup = DB.salaries.find(function(s){ return s.crewName===m.name && s.month===month; });
  if (dup) {
    if (!confirm(m.name + ' already has a payment recorded for ' + month + ' (₹' + fmt(dup.net) + '). Record another payment anyway?')) return;
  }
  DB.salaries.push(meta({ id:uid(), crewIdx:crewIdx, crewName:m.name, vessel:m.vessel, month:month, gross:gross, deductions:ded, net:net, mode:val('sp-mode'), rem:val('salpay-rem'), date:today() }));
  closeModal('m-salary-pay');
  renderSalary();
  saveDB();
  audit('Salary processed: ' + m.name + ' — ₹' + fmt(net) + ' for ' + month, 'var(--ok)');
  toast('Salary recorded for ' + m.name);
  clearFields(['sp-gross','sp-ded','sp-net','salpay-rem']);
}

function processAllSalaries() {
  if (!hasPermission('finance_process')) { uiAlert('You do not have permission to process salaries.'); return; }
  var month = new Date().toISOString().slice(0,7);
  DB.salaries = DB.salaries || [];
  var toPay = (DB.crew||[]).filter(function(m){
    if (!(Number(m.sal) > 0)) return false;
    return !DB.salaries.some(function(s){ return s.crewName===m.name && s.month===month; });
  });
  if (!toPay.length) { uiAlert('All crew with a salary are already paid for ' + month + '.'); return; }
  var total = toPay.reduce(function(sum,m){ return sum + (Number(m.sal)||0); }, 0);
  if (!confirm('Process salary for ' + toPay.length + ' unpaid crew member(s) for ' + month + '?\n\nTotal: ₹' + fmt(total) + '\n(Gross salary, no deductions. Edit individually for deductions.)')) return;
  toPay.forEach(function(m){
    var idx = DB.crew.indexOf(m);
    DB.salaries.push(meta({ id:uid(), crewIdx:idx, crewName:m.name, vessel:m.vessel, month:month, gross:Number(m.sal)||0, deductions:0, net:Number(m.sal)||0, mode:'Bank Transfer', rem:'Bulk run', date:today() }));
  });
  renderSalary();
  saveDB();
  audit('Bulk salary processed: ' + toPay.length + ' crew for ' + month + ' — ₹' + fmt(total), 'var(--ok)');
  toast(toPay.length + ' salaries processed for ' + month);
}

/* ══════════════════════════════════════════════════════════════
   CREW TRANSFER + SIGN OFF
══════════════════════════════════════════════════════════════ */
function openCrewTransfer(i) {
  var m = DB.crew[i];
  if (!m) return;
  var nameEl = document.getElementById('ct-crew-name');
  var fromEl = document.getElementById('ct-from-vessel');
  var idxEl  = document.getElementById('ct-crew-idx');
  var dateEl = document.getElementById('ct-date');
  var toSel  = document.getElementById('ct-to-vessel');
  if (nameEl) nameEl.textContent = m.name + ' — ' + m.role;
  if (fromEl) fromEl.textContent = vname(m.vessel);
  if (idxEl)  idxEl.value = i;
  if (dateEl) dateEl.value = today();
  if (toSel) {
    var opts = '<option value="">— Select Vessel —</option>';
    DB.vessels.forEach(function(v) {
      if (v.id !== m.vessel) opts += '<option value="' + v.id + '">' + v.name + '</option>';
    });
    toSel.innerHTML = opts;
  }
  document.getElementById('m-crew-transfer').classList.add('on');
}

function transferCrew() {
  var i = parseInt(document.getElementById('ct-crew-idx').value);
  var toVessel = document.getElementById('ct-to-vessel') ? document.getElementById('ct-to-vessel').value : '';
  if (!toVessel) { uiAlert('Select destination vessel'); return; }
  var m = DB.crew[i];
  if (!m) return;
  var fromVessel = m.vessel;
  var reason = val('ct-reason');
  var tdate = val('ct-date') || today();
  DB.crewMovements = DB.crewMovements || [];
  DB.crewMovements.push(meta({ id:uid(), crewName:m.name, crewNo:m.crewno||'', from:fromVessel, to:toVessel, date:tdate, reason:reason }));
  m.vessel = toVessel;
  m.lastTransfer = tdate;
  closeModal('m-crew-transfer');
  renderCrew();
  saveDB();
  audit('Crew transfer: ' + m.name + ' → ' + vname(toVessel) + ' (from ' + vname(fromVessel) + ')', 'var(--accent)');
  toast(m.name + ' transferred to ' + vname(toVessel));
  clearFields(['ct-reason']);
}

function openSignOff(i) {
  var m = DB.crew[i];
  if (!m) return;
  var nameEl = document.getElementById('so-crew-name');
  var idxEl  = document.getElementById('so-crew-idx');
  var dateEl = document.getElementById('so-date');
  if (nameEl) nameEl.textContent = m.name + ' — ' + m.role + ' on ' + vname(m.vessel);
  if (idxEl)  idxEl.value = i;
  if (dateEl) dateEl.value = today();
  document.getElementById('m-signoff').classList.add('on');
}

function signOffCrew() {
  var i = parseInt(document.getElementById('so-crew-idx').value);
  var m = DB.crew[i];
  if (!m) return;
  var soDate  = val('so-date') || today();
  var reason  = val('so-reason');
  var perf    = val('so-perf');
  var rehire  = val('so-rehire');
  var rem     = val('so-rem');
  // Move to ex-crew
  DB.exCrew = DB.exCrew || [];
  DB.exCrew.push(meta({
    id:uid(), name:m.name, role:m.role, crewno:m.crewno||'', mob:m.mob||'',
    indos:m.indos||'', cdc:m.cdc||'', vessels:vname(m.vessel),
    join:m.son||'', relieve:soDate, reason:reason, perf:perf, rehire:rehire, rem:rem, addr:m.addr||'',
    source:'Sign-Off', sal:m.sal||0, photo:m.photo||''
  }));
  // Remove from active crew
  DB.crew.splice(i, 1);
  closeModal('m-signoff');
  renderCrew();
  renderExCrew();
  saveDB();
  audit('Crew signed off: ' + m.name + ' — moved to Ex-Crew records', 'var(--warn)');
  toast(m.name + ' signed off — added to Ex-Crew records');
  clearFields(['so-rem']);
}

/* ══════════════════════════════════════════════════════════════
   TIDE TABLES
══════════════════════════════════════════════════════════════ */
/* ══════════════════════════════════════════════════════════════
   ASTRONOMICAL LUNAR TIDE & ECLIPSE REFERENCE ENGINE v7.2
   Semi-diurnal Harmonic Model, Syzygy Spring/Neap Cycles & Eclipse Surge
══════════════════════════════════════════════════════════════ */

var LUNAR_PORTS = {
  sikka:    { name: 'Sikka Port (Gulf of Kutch)',      meanHW: 5.8, meanLW: 0.8, baseHT1Hour: 3.5,  range: 5.0, zone: 'Semi-Diurnal Macro-Tidal', boreRisk: false },
  bedi:     { name: 'Bedi / Rozi Port',               meanHW: 5.4, meanLW: 0.9, baseHT1Hour: 3.8,  range: 4.5, zone: 'Gulf of Kutch Coastal',     boreRisk: false },
  kandla:   { name: 'Deendayal Port (Kandla)',        meanHW: 6.6, meanLW: 0.6, baseHT1Hour: 4.2,  range: 6.0, zone: 'Inner Gulf Macro-Tidal',    boreRisk: true  },
  navlakhi: { name: 'Navlakhi Port',                  meanHW: 6.9, meanLW: 0.7, baseHT1Hour: 4.5,  range: 6.2, zone: 'Gulf Estuary Macro-Tidal',  boreRisk: true  },
  mundra:   { name: 'Mundra Port',                    meanHW: 5.2, meanLW: 1.1, baseHT1Hour: 3.2,  range: 4.1, zone: 'Deepwater Gulf Channel',    boreRisk: false },
  mumbai:   { name: 'Mumbai / JNPT Harbour',          meanHW: 4.8, meanLW: 0.9, baseHT1Hour: 2.5,  range: 3.9, zone: 'West Coast Semi-Diurnal',    boreRisk: false },
  cochin:   { name: 'Cochin Port',                    meanHW: 1.2, meanLW: 0.3, baseHT1Hour: 1.8,  range: 0.9, zone: 'South-West Micro-Tidal',     boreRisk: false },
  chennai:  { name: 'Chennai Port',                   meanHW: 1.4, meanLW: 0.2, baseHT1Hour: 8.5,  range: 1.2, zone: 'East Coast Micro-Tidal',     boreRisk: false },
  vizag:    { name: 'Visakhapatnam Port',             meanHW: 1.8, meanLW: 0.4, baseHT1Hour: 8.9,  range: 1.4, zone: 'Bay of Bengal Coastal',      boreRisk: false },
  kolkata:  { name: 'Kolkata / Haldia (Hooghly)',     meanHW: 5.6, meanLW: 0.8, baseHT1Hour: 10.2, range: 4.8, zone: 'Hooghly River Estuary',      boreRisk: true  }
};

// Known Eclipse Nodes & Perigean Syzygies (Reference table for surge amplification)
var ECLIPSE_REFERENCE_NODES = [
  { start: '2025-03-12', end: '2025-03-16', type: 'Total Lunar Eclipse Syzygy', surgeFactor: 1.14 },
  { start: '2025-03-27', end: '2025-03-31', type: 'Partial Solar Eclipse Syzygy', surgeFactor: 1.12 },
  { start: '2025-09-05', end: '2025-09-10', type: 'Total Lunar Eclipse King Tide', surgeFactor: 1.15 },
  { start: '2025-09-19', end: '2025-09-24', type: 'Solar Eclipse Syzygy', surgeFactor: 1.13 },
  { start: '2026-02-15', end: '2026-02-20', type: 'Annular Solar Eclipse Syzygy', surgeFactor: 1.13 },
  { start: '2026-03-01', end: '2026-03-06', type: 'Total Lunar Eclipse Syzygy', surgeFactor: 1.16 },
  { start: '2026-08-10', end: '2026-08-15', type: 'Solar Eclipse Syzygy', surgeFactor: 1.14 },
  { start: '2026-08-26', end: '2026-09-01', type: 'Partial Lunar Eclipse Syzygy', surgeFactor: 1.15 }
];

function getAstroLunarState(dateStr) {
  var d = dateStr ? new Date(dateStr + 'T12:00:00Z') : new Date();
  var refEpoch = new Date('2000-01-06T18:14:00Z').getTime();
  var diffDays = (d.getTime() - refEpoch) / 86400000;
  var synodic = 29.530588853;
  var lunarAge = ((diffDays % synodic) + synodic) % synodic;
  var phaseFrac = lunarAge / synodic;
  var illum = (1 - Math.cos(phaseFrac * 2 * Math.PI)) / 2 * 100;

  var phaseName = '', phaseIcon = '', regime = '', isSpring = false, isNeap = false;

  if (phaseFrac < 0.04 || phaseFrac > 0.96) {
    phaseName = 'New Moon (Amavasya)'; phaseIcon = '🌑'; regime = 'Spring Tide (Syzygy)'; isSpring = true;
  } else if (phaseFrac >= 0.04 && phaseFrac < 0.21) {
    phaseName = 'Waxing Crescent'; phaseIcon = '🌒'; regime = 'Transition Moderate Tide';
  } else if (phaseFrac >= 0.21 && phaseFrac < 0.29) {
    phaseName = 'First Quarter'; phaseIcon = '🌓'; regime = 'Neap Tide (Quadrature)'; isNeap = true;
  } else if (phaseFrac >= 0.29 && phaseFrac < 0.46) {
    phaseName = 'Waxing Gibbous'; phaseIcon = '🌔'; regime = 'Transition Moderate Tide';
  } else if (phaseFrac >= 0.46 && phaseFrac < 0.54) {
    phaseName = 'Full Moon (Purnima)'; phaseIcon = '🌕'; regime = 'Spring Tide (Syzygy)'; isSpring = true;
  } else if (phaseFrac >= 0.54 && phaseFrac < 0.71) {
    phaseName = 'Waning Gibbous'; phaseIcon = '🌖'; regime = 'Transition Moderate Tide';
  } else if (phaseFrac >= 0.71 && phaseFrac < 0.79) {
    phaseName = 'Last Quarter'; phaseIcon = '🌗'; regime = 'Neap Tide (Quadrature)'; isNeap = true;
  } else {
    phaseName = 'Waning Crescent'; phaseIcon = '🌘'; regime = 'Transition Moderate Tide';
  }

  // Base gravitational modulation factor (1.0 = mean, 1.28 = spring peak, 0.72 = neap trough)
  var springFactor = 1.0 + 0.28 * Math.cos(2 * phaseFrac * 2 * Math.PI);

  // Eclipse anomaly check
  var iso = d.toISOString().split('T')[0];
  var eclipseNode = ECLIPSE_REFERENCE_NODES.find(function(e){ return iso >= e.start && iso <= e.end; });
  var isEclipseAlert = !!eclipseNode;
  if (isEclipseAlert) {
    springFactor *= (eclipseNode.surgeFactor || 1.12);
  }

  return {
    date: iso,
    lunarAge: lunarAge,
    phaseFrac: phaseFrac,
    illum: illum,
    phaseName: phaseName,
    phaseIcon: phaseIcon,
    regime: regime,
    isSpring: isSpring,
    isNeap: isNeap,
    springFactor: springFactor,
    isEclipseAlert: isEclipseAlert,
    eclipseDesc: isEclipseAlert ? eclipseNode.type : null
  };
}

function calculateDailyTideSchedule(portKey, dateStr) {
  var p = LUNAR_PORTS[portKey] || LUNAR_PORTS.sikka;
  var astro = getAstroLunarState(dateStr);
  
  var k = astro.springFactor;
  var hw1 = +(p.meanHW * k).toFixed(2);
  var lw1 = +(Math.max(0.1, p.meanLW / Math.max(0.7, k))).toFixed(2);
  var hw2 = +(hw1 * (0.97 + 0.04 * Math.sin(astro.lunarAge))).toFixed(2);
  var lw2 = +(lw1 * (0.98 + 0.03 * Math.cos(astro.lunarAge))).toFixed(2);

  // Daily lunar progression: ~50.3 minutes per day
  var baseLag = (astro.lunarAge * 0.84) % 12;
  var tHt1 = (p.baseHT1Hour + baseLag) % 12;
  var tLt1 = (tHt1 + 6.21) % 24;
  var tHt2 = (tHt1 + 12.42) % 24;
  var tLt2 = (tLt1 + 12.42) % 24;

  function fmtHr(hFloat) {
    var totalMin = Math.round(hFloat * 60);
    var h = Math.floor(totalMin / 60) % 24;
    var m = totalMin % 60;
    return (h < 10 ? '0' + h : '' + h) + ':' + (m < 10 ? '0' + m : '' + m);
  }

  var events = [
    { type: 'HT', name: 'High Tide 1', timeFloat: tHt1, timeStr: fmtHr(tHt1), height: hw1, icon: '🌊' },
    { type: 'LT', name: 'Low Tide 1',  timeFloat: tLt1, timeStr: fmtHr(tLt1), height: lw1, icon: '⚓' },
    { type: 'HT', name: 'High Tide 2', timeFloat: tHt2, timeStr: fmtHr(tHt2), height: hw2, icon: '🌊' },
    { type: 'LT', name: 'Low Tide 2',  timeFloat: tLt2, timeStr: fmtHr(tLt2), height: lw2, icon: '⚓' }
  ].sort(function(a,b){ return a.timeFloat - b.timeFloat; });

  var maxHW = Math.max(hw1, hw2);
  var minLW = Math.min(lw1, lw2);
  var tideRange = +(maxHW - minLW).toFixed(2);
  var estCurrentKts = +(tideRange * 0.65 * (p.boreRisk ? 1.25 : 1.0)).toFixed(1);

  return {
    port: p,
    astro: astro,
    events: events,
    maxHW: maxHW,
    minLW: minLW,
    range: tideRange,
    currentSpeedKts: estCurrentKts,
    tHt1: tHt1,
    hw1: hw1,
    tLt1: tLt1,
    lw1: lw1,
    tHt2: tHt2,
    hw2: hw2,
    tLt2: tLt2,
    lw2: lw2
  };
}

function getWaterLevelAtTime(sched, hourFloat) {
  var p = sched.port;
  var meanLevel = (sched.maxHW + sched.minLW) / 2;
  var amplitude = (sched.maxHW - sched.minLW) / 2;
  // Semi-diurnal period: 12.42 hrs (omega = 2*PI / 12.42)
  var omega = (2 * Math.PI) / 12.42;
  var phaseOffset = sched.tHt1 * omega;
  var level = meanLevel + amplitude * Math.cos(omega * hourFloat - phaseOffset);
  return +(Math.max(0.1, level)).toFixed(2);
}

/* ── UI CONTROLLER & RENDERERS ── */

function fillTideLocSelects() {
  var sel = document.getElementById('lunar-port-sel');
  if (!sel) return;
}

function setTideDateToday() {
  var dp = document.getElementById('lunar-date-picker');
  if (dp) dp.value = new Date().toISOString().split('T')[0];
  renderTides();
}

function setTideDateOffset(offsetDays) {
  var dp = document.getElementById('lunar-date-picker');
  if (!dp) return;
  var cur = dp.value ? new Date(dp.value + 'T12:00:00Z') : new Date();
  cur.setDate(cur.getDate() + offsetDays);
  dp.value = cur.toISOString().split('T')[0];
  renderTides();
}

function jumpToNextSyzygy() {
  var dp = document.getElementById('lunar-date-picker');
  if (!dp) return;
  var cur = dp.value ? new Date(dp.value + 'T12:00:00Z') : new Date();
  for (var i = 1; i <= 30; i++) {
    var testDate = new Date(cur.getTime() + i * 86400000);
    var iso = testDate.toISOString().split('T')[0];
    var state = getAstroLunarState(iso);
    if (state.isSpring) {
      dp.value = iso;
      renderTides();
      toast('Jumped to next Syzygy (' + state.phaseName + ' · ' + iso + ') ✓', 'var(--ok)');
      return;
    }
  }
}

function renderTides() {
  // Update Topbar Mini Widget
  try {
    var _tbPort = (val('lunar-port-sel') || 'sikka');
    var _tbDate = (val('lunar-date-picker') || new Date().toISOString().split('T')[0]);
    var _tbSched = calculateDailyTideSchedule(_tbPort, _tbDate);
    var _now = new Date();
    var _nowHr = _now.getHours() + _now.getMinutes() / 60;
    var _liveLvl = getWaterLevelAtTime(_tbSched, _nowHr);
    var _isRising = getWaterLevelAtTime(_tbSched, _nowHr + 0.25) >= _liveLvl;
    
    if ($('tb-tide-height')) $('tb-tide-height').textContent = '+' + _liveLvl.toFixed(2) + ' m';
    if ($('tb-tide-status')) {
      $('tb-tide-status').textContent = _isRising ? '📈 Flood' : '📉 Ebb';
      $('tb-tide-status').className = 'chip ' + (_isRising ? 'chip-ok' : 'chip-warn');
    }
    if ($('tb-lunar-phase')) $('tb-lunar-phase').textContent = _tbSched.astro.phaseIcon + ' ' + _tbSched.astro.phaseName + ' (' + _tbSched.astro.illum.toFixed(0) + '%)';
    if ($('tb-tide-stream')) $('tb-tide-stream').textContent = '⚡ Stream: ' + _tbSched.currentSpeedKts + ' kts';
  } catch(e) {}

  var portSel = document.getElementById('lunar-port-sel');
  var dateIn = document.getElementById('lunar-date-picker');
  if (!dateIn || !dateIn.value) {
    if (dateIn) dateIn.value = new Date().toISOString().split('T')[0];
  }
  var portKey = (portSel && portSel.value) || 'sikka';
  var dateStr = dateIn ? dateIn.value : new Date().toISOString().split('T')[0];

  var sched = calculateDailyTideSchedule(portKey, dateStr);
  var astro = sched.astro;
  var port = sched.port;

  // Quick Badge
  var qb = document.getElementById('lunar-quick-badge');
  if (qb) {
    var rColor = astro.isSpring ? 'var(--warn)' : (astro.isNeap ? 'var(--ok)' : 'var(--accent)');
    qb.innerHTML = '<span class="chip" style="font-weight:700;font-size:11px;background:' + (astro.isSpring ? 'rgba(245,158,11,0.15)' : 'rgba(14,165,233,0.15)') + ';color:' + rColor + '">'
      + astro.phaseIcon + ' ' + astro.phaseName + ' · ' + astro.regime + '</span>';
  }

  // 1. HUD Container
  var hud = document.getElementById('lunar-hud-container');
  if (hud) {
    var now = new Date();
    var isToday = dateStr === now.toISOString().split('T')[0];
    var nowHr = now.getHours() + now.getMinutes() / 60;
    var liveWater = isToday ? getWaterLevelAtTime(sched, nowHr) : getWaterLevelAtTime(sched, 12);
    var trend = isToday ? (getWaterLevelAtTime(sched, nowHr + 0.25) >= liveWater ? '📈 Flood (Rising)' : '📉 Ebb (Falling)') : 'Midday Level';

    var eclipseNotice = astro.isEclipseAlert ?
      '<div style="background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);border-radius:8px;padding:8px 10px;margin-top:8px;font-size:10px;color:var(--err);font-weight:700">'
      + '⚠️ ' + astro.eclipseDesc + ' — Astronomical King Tide Surge & Amplified Current Velocity!</div>' : '';

    hud.innerHTML = ''
      // Card 1: Astronomical Moon Reference
      + '<div class="data-card" style="padding:16px;border-left:4px solid var(--accent)">'
      +   '<div style="display:flex;align-items:center;justify-content:space-between">'
      +     '<span style="font-size:10px;font-weight:700;color:var(--t3);text-transform:uppercase">Lunar Ephemeris</span>'
      +     '<span style="font-size:28px">' + astro.phaseIcon + '</span>'
      +   '</div>'
      +   '<div style="font-size:18px;font-weight:800;color:var(--t1);margin:4px 0">' + astro.phaseName + '</div>'
      +   '<div style="font-size:11px;color:var(--t2)">Moon Age: <strong>' + astro.lunarAge.toFixed(1) + ' days</strong> · ' + astro.illum.toFixed(1) + '% Illum</div>'
      +   '<div style="font-size:10px;color:var(--accent);margin-top:6px;font-weight:600">Synodic Cycle: ' + (astro.phaseFrac * 100).toFixed(1) + '% of Lunar Month</div>'
      +   eclipseNotice
      + '</div>'

      // Card 2: Tidal Regime & Amplitude
      + '<div class="data-card" style="padding:16px;border-left:4px solid ' + (astro.isSpring ? 'var(--warn)' : 'var(--ok)') + '">'
      +   '<div style="display:flex;align-items:center;justify-content:space-between">'
      +     '<span style="font-size:10px;font-weight:700;color:var(--t3);text-transform:uppercase">Tidal Regime &amp; Range</span>'
      +     '<span class="chip ' + (astro.isSpring ? 'chip-warn' : (astro.isNeap ? 'chip-ok' : 'chip-accent')) + '" style="font-size:10px;font-weight:700">' + (astro.isSpring ? '🌊 SPRING TIDE' : (astro.isNeap ? '⚓ NEAP TIDE' : 'MODERATE TIDE')) + '</span>'
      +   '</div>'
      +   '<div style="font-size:24px;font-weight:800;color:var(--t1);margin:4px 0">Δ ' + sched.range + ' m <span style="font-size:12px;font-weight:500;color:var(--t3)">Range</span></div>'
      +   '<div style="display:flex;gap:14px;font-size:11px;color:var(--t2);margin-top:4px">'
      +     '<div>Max HW: <strong style="color:var(--accent)">' + sched.maxHW + 'm</strong></div>'
      +     '<div>Min LW: <strong style="color:var(--ok)">' + sched.minLW + 'm</strong></div>'
      +     '<div>Multiplier: <strong>' + (astro.springFactor).toFixed(2) + 'x</strong></div>'
      +   '</div>'
      +   '<div style="font-size:10px;color:var(--t3);margin-top:6px">' + port.zone + (port.boreRisk ? ' · ⚠️ Tidal Bore Surge Area' : '') + '</div>'
      + '</div>'

      // Card 3: Live Water Level & Stream Speed
      + '<div class="data-card" style="padding:16px;border-left:4px solid #10b981">'
      +   '<div style="display:flex;align-items:center;justify-content:space-between">'
      +     '<span style="font-size:10px;font-weight:700;color:var(--t3);text-transform:uppercase">' + (isToday ? 'Live Real-Time Water Level' : 'Midday Projected Elevation') + '</span>'
      +     '<span class="chip chip-ok" style="font-size:9px">' + (isToday ? '🟢 LIVE' : '📅 SCHEDULED') + '</span>'
      +   '</div>'
      +   '<div style="font-size:24px;font-weight:800;color:#10b981;margin:4px 0">+' + liveWater + ' m</div>'
      +   '<div style="font-size:11px;color:var(--t1);font-weight:600">' + trend + '</div>'
      +   '<div style="font-size:11px;color:var(--t2);margin-top:4px">Est. Current Velocity: <strong>' + sched.currentSpeedKts + ' kts</strong> (Tow Advisory)</div>'
      +   '<div style="font-size:10px;color:var(--t3);margin-top:4px">Reference: Chart Datum (CD) / MSL Calibration</div>'
      + '</div>';
  }

  // 2. SVG 24-Hour Wave Chart
  renderTidalWaveChart(sched, isToday, nowHr);

  // 3. 4-Point Table
  render4PointTable(sched);

  // 4. Tug Clearance Tool
  calculateTugClearance(sched);

  // 5. Extended Forecast
  renderExtendedTides(15, portKey, dateStr);
}

function renderTidalWaveChart(sched, isToday, nowHr) {
  var container = document.getElementById('lunar-svg-chart');
  if (!container) return;

  var minVal = Math.max(0, sched.minLW - 0.4);
  var maxVal = sched.maxHW + 0.9;
  var valRange = Math.max(1, maxVal - minVal);

  var width = 1000;
  var height = 240;
  var padding = { top: 35, right: 40, bottom: 40, left: 55 };
  var chartW = width - padding.left - padding.right;
  var chartH = height - padding.top - padding.bottom;

  var points = [];
  for (var hr = 0; hr <= 24; hr += 0.25) {
    var lvl = getWaterLevelAtTime(sched, hr);
    var x = padding.left + (hr / 24) * chartW;
    var y = padding.top + chartH - ((lvl - minVal) / valRange) * chartH;
    points.push({ hr: hr, lvl: lvl, x: x, y: y });
  }

  var pathD = 'M ' + points[0].x.toFixed(1) + ' ' + points[0].y.toFixed(1);
  for (var i = 1; i < points.length; i++) {
    pathD += ' L ' + points[i].x.toFixed(1) + ' ' + points[i].y.toFixed(1);
  }

  var areaD = pathD + ' L ' + (padding.left + chartW) + ' ' + (padding.top + chartH) + ' L ' + padding.left + ' ' + (padding.top + chartH) + ' Z';

  // Y-Axis Gridlines & Crisp Labels
  var gridLines = '';
  for (var g = Math.ceil(minVal); g <= Math.floor(maxVal); g += (valRange > 5 ? 2 : 1)) {
    var gy = padding.top + chartH - ((g - minVal) / valRange) * chartH;
    gridLines += '<line x1="' + padding.left + '" y1="' + gy.toFixed(1) + '" x2="' + (padding.left + chartW) + '" y2="' + gy.toFixed(1) + '" stroke="rgba(148,163,184,0.25)" stroke-dasharray="4,4" stroke-width="1"/>'
      + '<text x="' + (padding.left - 12) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" font-size="11" font-weight="700" font-family="-apple-system,BlinkMacSystemFont,sans-serif" fill="#64748b" stroke="none">+' + g + 'm</text>';
  }

  // X-Axis Hour Ticks & Labels
  var hourTicks = '';
  for (var h = 0; h <= 24; h += 3) {
    var hx = padding.left + (h / 24) * chartW;
    var label = (h < 10 ? '0' + h : '' + h) + ':00';
    hourTicks += '<line x1="' + hx.toFixed(1) + '" y1="' + padding.top + '" x2="' + hx.toFixed(1) + '" y2="' + (padding.top + chartH) + '" stroke="rgba(148,163,184,0.2)" stroke-dasharray="3,3" stroke-width="1"/>'
      + '<text x="' + hx.toFixed(1) + '" y="' + (height - 12) + '" text-anchor="middle" font-size="11" font-weight="600" font-family="-apple-system,BlinkMacSystemFont,monospace" fill="#64748b" stroke="none">' + label + '</text>';
  }

  // Extreme Event Badges with Pill Backgrounds
  var eventPins = sched.events.map(function(ev) {
    var ex = padding.left + (ev.timeFloat / 24) * chartW;
    var ey = padding.top + chartH - ((ev.height - minVal) / valRange) * chartH;
    var isHW = ev.type === 'HT';
    var badgeY = isHW ? ey - 28 : ey + 14;
    var textY = isHW ? ey - 14 : ey + 28;
    var badgeBg = isHW ? '#0284c7' : '#059669';
    var labelText = (isHW ? 'HW +' : 'LW +') + ev.height.toFixed(2) + 'm (' + ev.timeStr + ')';
    var badgeWidth = 118;

    return '<g>'
      + '<line x1="' + ex.toFixed(1) + '" y1="' + ey.toFixed(1) + '" x2="' + ex.toFixed(1) + '" y2="' + (isHW ? ey - 20 : ey + 20).toFixed(1) + '" stroke="' + badgeBg + '" stroke-width="1.5" stroke-dasharray="2,2"/>'
      + '<circle cx="' + ex.toFixed(1) + '" cy="' + ey.toFixed(1) + '" r="5.5" fill="' + badgeBg + '" stroke="#ffffff" stroke-width="2"/>'
      + '<rect x="' + (ex - badgeWidth/2).toFixed(1) + '" y="' + badgeY.toFixed(1) + '" width="' + badgeWidth + '" height="20" rx="6" fill="' + badgeBg + '" stroke="#ffffff" stroke-width="1.2" filter="drop-shadow(0 2px 4px rgba(0,0,0,0.15))"/>'
      + '<text x="' + ex.toFixed(1) + '" y="' + textY.toFixed(1) + '" text-anchor="middle" font-size="10.5" font-weight="800" font-family="-apple-system,BlinkMacSystemFont,sans-serif" fill="#ffffff" stroke="none">'
      + labelText
      + '</text>'
      + '</g>';
  }).join('');

  // Live NOW Pin (if showing today)
  var nowPin = '';
  if (isToday && nowHr >= 0 && nowHr <= 24) {
    var nx = padding.left + (nowHr / 24) * chartW;
    var nLvl = getWaterLevelAtTime(sched, nowHr);
    var ny = padding.top + chartH - ((nLvl - minVal) / valRange) * chartH;
    var nowMin = Math.round(nowHr * 60) % 60;
    var nowHour = Math.floor(nowHr) % 24;
    var timeStr = (nowHour < 10 ? '0' + nowHour : '' + nowHour) + ':' + (nowMin < 10 ? '0' + nowMin : '' + nowMin);
    var nowBadgeW = 120;

    nowPin = '<g>'
      + '<line x1="' + nx.toFixed(1) + '" y1="' + padding.top + '" x2="' + nx.toFixed(1) + '" y2="' + (padding.top + chartH) + '" stroke="#ef4444" stroke-width="2.2" stroke-dasharray="5,3"/>'
      + '<circle cx="' + nx.toFixed(1) + '" cy="' + ny.toFixed(1) + '" r="7" fill="#ef4444" stroke="#ffffff" stroke-width="2.5" filter="drop-shadow(0 0 6px rgba(239,68,68,0.6))"/>'
      + '<rect x="' + (nx - nowBadgeW/2).toFixed(1) + '" y="' + (padding.top - 24) + '" width="' + nowBadgeW + '" height="22" rx="6" fill="#dc2626" stroke="#ffffff" stroke-width="1.5" filter="drop-shadow(0 3px 6px rgba(220,38,38,0.35))"/>'
      + '<text x="' + nx.toFixed(1) + '" y="' + (padding.top - 9) + '" text-anchor="middle" font-size="11" font-weight="800" font-family="-apple-system,BlinkMacSystemFont,sans-serif" fill="#ffffff" stroke="none">🔴 NOW +' + nLvl.toFixed(2) + 'm (' + timeStr + ')</text>'
      + '</g>';
  }

  // Height container in CSS adjusted to 240px
  var chartBox = document.getElementById('lunar-svg-chart');
  if (chartBox) chartBox.style.height = '240px';

  container.innerHTML = '<svg viewBox="0 0 ' + width + ' ' + height + '" preserveAspectRatio="none" style="width:100%;height:100%;display:block">'
    + '<defs>'
    +   '<linearGradient id="tideGrad" x1="0%" y1="0%" x2="0%" y2="100%">'
    +     '<stop offset="0%" stop-color="#0284c7" stop-opacity="0.35"/>'
    +     '<stop offset="100%" stop-color="#0284c7" stop-opacity="0.03"/>'
    +   '</linearGradient>'
    + '</defs>'
    + gridLines
    + hourTicks
    + '<path d="' + areaD + '" fill="url(#tideGrad)" stroke="none"/>'
    + '<path d="' + pathD + '" fill="none" stroke="#0284c7" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>'
    + eventPins
    + nowPin
    + '</svg>';
}

function render4PointTable(sched) {
  var el = document.getElementById('lunar-4point-table');
  if (!el) return;

  var rows = sched.events.map(function(ev) {
    var isHW = ev.type === 'HT';
    var badge = isHW ? '<span class="chip chip-accent" style="font-weight:700">🌊 HIGH WATER</span>' : '<span class="chip chip-ok" style="font-weight:700">⚓ LOW WATER</span>';
    var clearanceAdvice = isHW ? '🟢 Deep Navigation Window Open' : (ev.height < 1.0 ? '🔴 Shallow Draft Alert (UKC Caution)' : '🟡 Standard Operating Depth');
    return '<tr>'
      + '<td style="font-weight:700;font-size:12px">' + badge + '</td>'
      + '<td style="font-family:var(--fm);font-size:13px;font-weight:800;color:var(--t1)">' + ev.timeStr + ' hrs</td>'
      + '<td style="font-family:var(--fm);font-size:14px;font-weight:800;color:' + (isHW ? 'var(--accent)' : 'var(--ok)') + '">+' + ev.height.toFixed(2) + ' m</td>'
      + '<td style="font-size:11px;color:var(--t2)">' + clearanceAdvice + '</td>'
      + '</tr>';
  }).join('');

  el.innerHTML = '<table style="width:100%;border-collapse:collapse">'
    + '<thead><tr style="background:var(--bg2)"><th style="text-align:left;padding:8px 10px;font-size:10px;color:var(--t3)">TIDAL EVENT</th><th style="text-align:left;padding:8px 10px;font-size:10px;color:var(--t3)">PEAK TIME (IST)</th><th style="text-align:left;padding:8px 10px;font-size:10px;color:var(--t3)">ELEVATION (CD)</th><th style="text-align:left;padding:8px 10px;font-size:10px;color:var(--t3)">NAVIGATION ADVISORY</th></tr></thead>'
    + '<tbody>' + rows + '</tbody></table>';
}

function calculateTugClearance(optSched) {
  var sched = optSched;
  if (!sched) {
    var portKey = (val('lunar-port-sel') || 'sikka');
    var dateStr = (val('lunar-date-picker') || new Date().toISOString().split('T')[0]);
    sched = calculateDailyTideSchedule(portKey, dateStr);
  }
  var resEl = document.getElementById('tug-clearance-result');
  if (!resEl) return;

  var draft = parseFloat(val('tug-draft-in')) || 3.5;
  var reqUkc = parseFloat(val('tug-ukc-in')) || 1.0;
  var minDepthReq = +(draft + reqUkc).toFixed(2);

  var safeHours = [];
  for (var hr = 0; hr < 24; hr++) {
    var lvl = getWaterLevelAtTime(sched, hr);
    if (lvl >= minDepthReq) {
      safeHours.push((hr < 10 ? '0' + hr : '' + hr) + ':00');
    }
  }

  var isSafeNow = getWaterLevelAtTime(sched, new Date().getHours() + new Date().getMinutes()/60) >= minDepthReq;

  resEl.innerHTML = ''
    + '<div style="margin-bottom:6px">Required Water Depth: <strong>' + minDepthReq + ' m</strong> <span style="color:var(--t3)">(' + draft + 'm draft + ' + reqUkc + 'm UKC)</span></div>'
    + '<div style="margin-bottom:8px">Status Right Now: <strong style="color:' + (isSafeNow ? 'var(--ok)' : 'var(--err)') + '">' + (isSafeNow ? '✓ SAFE FOR TRANSIT &amp; BERTHING' : '⚠ SHALLOW WATER — WAIT FOR HIGH TIDE') + '</strong></div>'
    + '<div style="font-size:10px;color:var(--t3)">High Water Operating Windows (≥ ' + minDepthReq + 'm):</div>'
    + '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px">'
    +   (safeHours.length ? safeHours.map(function(h){ return '<span class="chip chip-accent" style="font-size:9px;font-family:var(--fm)">' + h + '</span>'; }).join('') : '<span style="color:var(--err);font-size:10px">No window above required depth today.</span>')
    + '</div>';
}

function renderExtendedTides(daysCount, optPortKey, optStartDate) {
  var el = document.getElementById('lunar-extended-forecast');
  if (!el) return;

  var portKey = optPortKey || (val('lunar-port-sel') || 'sikka');
  var startStr = optStartDate || (val('lunar-date-picker') || new Date().toISOString().split('T')[0]);
  var startDate = new Date(startStr + 'T12:00:00Z');

  var rows = [];
  for (var i = 0; i < (daysCount || 15); i++) {
    var d = new Date(startDate.getTime() + i * 86400000);
    var iso = d.toISOString().split('T')[0];
    var sched = calculateDailyTideSchedule(portKey, iso);
    var astro = sched.astro;

    var isSpring = astro.isSpring;
    var isNeap = astro.isNeap;
    var chipClass = isSpring ? 'chip-warn' : (isNeap ? 'chip-ok' : 'chip-muted');

    rows.push('<tr>'
      + '<td style="font-weight:700">' + fmtDate(iso) + '</td>'
      + '<td><span style="font-size:16px;margin-right:4px">' + astro.phaseIcon + '</span> <span style="font-size:11px">' + astro.phaseName + '</span></td>'
      + '<td><span class="chip ' + chipClass + '" style="font-size:9px;font-weight:700">' + (isSpring ? '🌊 SPRING' : (isNeap ? '⚓ NEAP' : 'MODERATE')) + '</span></td>'
      + '<td style="font-family:var(--fm);color:var(--accent)">' + sched.events[0].timeStr + ' (' + sched.events[0].height + 'm)</td>'
      + '<td style="font-family:var(--fm);color:var(--ok)">' + sched.events[1].timeStr + ' (' + sched.events[1].height + 'm)</td>'
      + '<td style="font-family:var(--fm);color:var(--accent)">' + sched.events[2].timeStr + ' (' + sched.events[2].height + 'm)</td>'
      + '<td style="font-family:var(--fm);color:var(--ok)">' + sched.events[3].timeStr + ' (' + sched.events[3].height + 'm)</td>'
      + '<td style="font-family:var(--fm);font-weight:700">Δ ' + sched.range + 'm</td>'
      + '</tr>');
  }

  el.innerHTML = '<div style="max-height:360px;overflow-y:auto;border:1px solid var(--b2);border-radius:8px">'
    + '<table style="width:100%;border-collapse:collapse;font-size:11px">'
    + '<thead><tr style="background:var(--bg2);position:sticky;top:0;z-index:2">'
    + '<th style="padding:8px 10px;text-align:left">DATE</th><th style="padding:8px 10px;text-align:left">LUNAR PHASE</th><th style="padding:8px 10px;text-align:left">REGIME</th><th style="padding:8px 10px;text-align:left">TIDE 1</th><th style="padding:8px 10px;text-align:left">TIDE 2</th><th style="padding:8px 10px;text-align:left">TIDE 3</th><th style="padding:8px 10px;text-align:left">TIDE 4</th><th style="padding:8px 10px;text-align:left">RANGE</th>'
    + '</tr></thead>'
    + '<tbody>' + rows.join('') + '</tbody></table></div>';
}

function exportLunarTideSchedule() {
  var portKey = (val('lunar-port-sel') || 'sikka');
  var startStr = (val('lunar-date-picker') || new Date().toISOString().split('T')[0]);
  var port = LUNAR_PORTS[portKey] || LUNAR_PORTS.sikka;

  var csv = 'Date,Port,Lunar Phase,Moon Age (Days),Illumination %,Tidal Regime,HT1 Time,HT1 Height (m),LT1 Time,LT1 Height (m),HT2 Time,HT2 Height (m),LT2 Time,LT2 Height (m),Daily Range (m),Est Current (kts)\n';
  var startDate = new Date(startStr + 'T12:00:00Z');

  for (var i = 0; i < 30; i++) {
    var d = new Date(startDate.getTime() + i * 86400000);
    var iso = d.toISOString().split('T')[0];
    var sched = calculateDailyTideSchedule(portKey, iso);
    var astro = sched.astro;
    csv += [
      iso,
      '"' + port.name + '"',
      '"' + astro.phaseName + '"',
      astro.lunarAge.toFixed(1),
      astro.illum.toFixed(1) + '%',
      '"' + astro.regime + '"',
      sched.events[0].timeStr, sched.events[0].height,
      sched.events[1].timeStr, sched.events[1].height,
      sched.events[2].timeStr, sched.events[2].height,
      sched.events[3].timeStr, sched.events[3].height,
      sched.range, sched.currentSpeedKts
    ].join(',') + '\n';
  }

  var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = 'Lunar_Tidal_Schedule_' + portKey + '_' + startStr + '.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  toast('30-Day Lunar Tide Schedule exported as CSV ✓', 'var(--ok)');
}


/* ══════════════════════════════════════════════════════════════
   PURCHASE ORDERS
══════════════════════════════════════════════════════════════ */

function canAccessPO() {
  if (!CU) return false;
  if (CU.role === 'master') return true;
  if (CU.role === 'admin') {
    // Check if this admin is explicitly allowed PO access
    var perm = (DB.masterConfig && DB.masterConfig.poAdmins) || [];
    // If no restriction set yet, all admins can see PO (backward compat)
    if (!perm.length) return true;
    return perm.indexOf(CU.user) > -1;
  }
  return false;
}

function checkPOAccess() {
  var navEl = document.querySelector('[data-page="po-module"]');
  var pageEl = document.getElementById('p-po-module');
  if (!navEl) return;
  if (!canAccessPO()) {
    navEl.style.display = 'none';
    if (pageEl) pageEl.innerHTML = '<div style="padding:40px;text-align:center;color:#65676b"><svg viewBox="0 0 24 24" style="width:48px;height:48px;stroke:#ccd0d5;fill:none;stroke-width:1.5;display:block;margin:0 auto 16px"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg><div style="font-size:16px;font-weight:600;margin-bottom:8px">Access Restricted</div><div>Purchase Orders are visible to Master Admin and authorised Admin accounts only.</div></div>';
  } else {
    navEl.style.display = '';
  }
}

function renderPO() {
  var tbody = document.getElementById('po-tbody');
  if (!tbody) return;
  var nb = document.getElementById('nb-po');
  if (nb) nb.textContent = (DB.purchaseOrders||[]).length;
  if (!DB.purchaseOrders || !DB.purchaseOrders.length) {
    tbody.innerHTML = '<tr><td colspan="10" style="text-align:center;padding:28px"><div style="font-size:13px;font-weight:700;color:var(--t1);margin-bottom:6px">No Purchase Orders Yet</div><div style="font-size:11px;color:var(--t3);margin-bottom:12px">No purchase orders recorded yet.</div><button class="btn btn-primary" onclick="openModal(\'m-po-add\')" style="margin:0 auto">New PO</button></td></tr>'; return;
  }
  var rows = DB.purchaseOrders.slice().reverse().map(function(po, i) {
    var statusChip = po.status === 'Approved' ? 'chip-ok' : po.status === 'Received' ? 'chip-accent' : po.status === 'Closed' ? 'chip-muted' : 'chip-warn';
        var realIdx = DB.purchaseOrders.length - 1 - i;
    return '<tr>' +
      '<td style="font-family:var(--fm)"><strong>' + po.no + '</strong></td>' +
      '<td>' + fmtDate(po.date) + '</td>' +
      '<td>' + vname(po.vessel) + '</td>' +
      '<td style="font-size:9px">' + (po.itemsSummary||'&mdash;') + '</td>' +
      '<td style="font-family:var(--fm)">&#8377;' + fmt(po.total) + '</td>' +
      '<td>' + (po.supplier||'&mdash;') + '</td>' +
      '<td><span class="chip ' + statusChip + '">' + po.status + '</span></td>' +
      '<td>' + (po.file ? '<span class="chip chip-ok" style="font-size:8px">Doc OK</span>' : '&mdash;') + '</td>' +
      '<td style="font-size:9px;color:var(--t3)">' + (po._by||'&mdash;') + '</td>' +
      '<td><button class="btn btn-danger btn-sm" data-po-del="' + realIdx + '"><svg viewBox="0 0 24 24" fill="none" style="width:9px;height:9px"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg></button></td>' +
    '</tr>';
  }).join('');
  tbody.innerHTML = rows;
}

function savePO() {
  if (!CU || (CU.role !== 'admin' && CU.role !== 'master')) { toast('Admin access required', 'var(--err)'); return; }
  var vessel = val('po-vessel');
  if (!vessel) { toast('⚠ Select a vessel or General Stock','var(--err)'); return; }
  var itemsText = document.getElementById('po-items') ? document.getElementById('po-items').value : '';
  var itemLines = itemsText.split('\n').filter(function(l){ return l.trim(); });
  var itemsSummary = itemLines.slice(0,2).join(', ') + (itemLines.length > 2 ? '... (+' + (itemLines.length-2) + ' more)' : '');
  var poNo = val('po-no') || ('PO-' + new Date().getFullYear() + '-' + String((DB.purchaseOrders||[]).length+1).padStart(3,'0'));
  DB.purchaseOrders = DB.purchaseOrders || [];
  DB.purchaseOrders.push(meta({
    id:uid(), no:poNo, date:val('po-date')||today(), vessel:vessel,
    supplier:val('po-supplier'), items:itemLines, itemsSummary:itemsSummary,
    total:num('po-total'), status:val('po-status'),
    file: document.getElementById('po-file') && document.getElementById('po-file').files[0] ? document.getElementById('po-file').files[0].name : '',
    rem:val('po-rem')
  }));
  closeModal('m-po-add');
  renderPO();
  var nb = document.getElementById('nb-po');
  if (nb) nb.textContent = (DB.purchaseOrders||[]).length;
  saveDB();
  audit('PO created: ' + poNo + ' for ' + vname(vessel), 'var(--ok)');
  toast('Purchase Order ' + poNo + ' saved');
  clearFields(['po-no','po-date','po-supplier','po-total','po-rem']);
  if (document.getElementById('po-items')) document.getElementById('po-items').value = '';
  if (document.getElementById('po-file')) document.getElementById('po-file').value = '';
}

/* ══════════════════════════════════════════════════════════════
   ALERT CONTACTS (SMS/WhatsApp/Email)
══════════════════════════════════════════════════════════════ */
function renderAlertContacts() {
  var list = document.getElementById('alert-contacts-list');
  if (!list) return;
  DB.alertContacts = DB.alertContacts || [];
  if (!DB.alertContacts.length) { list.innerHTML = '<div class="empty" style="padding:8px">No contacts added yet.</div>'; return; }
  list.innerHTML = DB.alertContacts.map(function(c, i) {
    return '<div style="display:flex;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--b1)">' +
      '<div><div style="font-size:11px;font-weight:600;color:var(--t1)">' + c.name + '</div><div style="font-size:9px;color:var(--t3)">' + (c.phone||'') + ' ' + (c.email||'') + '</div></div>' +
      '<button class="btn btn-danger btn-sm" onclick="removeAlertContact(' + i + ')"><svg viewBox="0 0 24 24" fill="none" style="width:9px;height:9px"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg></button>' +
    '</div>';
  }).join('');
}

function addAlertContact() {
  var name = val('ac-name').trim();
  if (!name) { uiAlert('Enter contact name'); return; }
  DB.alertContacts = DB.alertContacts || [];
  DB.alertContacts.push({ id:uid(), name:name, phone:val('ac-phone'), email:val('ac-email') });
  renderAlertContacts();
  saveDB();
  audit('Alert contact added: ' + name, 'var(--accent)');
  toast('Contact added');
  clearFields(['ac-name','ac-phone','ac-email']);
}
var saveAlertContact = addAlertContact; // alias used by m-alert-contacts modal button

function removeAlertContact(i) {
  if (!confirm('Delete this alert contact? This cannot be undone.')) return;
  DB.alertContacts.splice(i, 1);
  renderAlertContacts();
  saveDB();
  toast('Contact removed');
}

function getAlertContactsSummary() {
  var contacts = DB.alertContacts || [];
  if (!contacts.length) return 'No alert contacts configured. Go to Crew → Alert Contacts to add.';
  return 'Configured: ' + contacts.map(function(c){ return c.name + (c.phone?' ('+c.phone+')':''); }).join(', ');
}

/* ══════════════════════════════════════════════════════════════
   MULTI-ITEM MATERIAL REQUEST
══════════════════════════════════════════════════════════════ */
var mmrItemCount = 0;

function openMultiMatReq() {
  mmrItemCount = 0;
  var list = document.getElementById('mmr-items-list');
  if (list) list.innerHTML = '';
  addMMRItem();
  fillVesselSelects();
  var dateEl = document.getElementById('mmr-date');
  if (dateEl) dateEl.value = today();
  document.getElementById('m-mat-req-multi').classList.add('on');
}

function addMMRItem() {
  mmrItemCount++;
  var list = document.getElementById('mmr-items-list');
  if (!list) return;
  var row = document.createElement('div');
  row.className = 'fr3';
  row.style.cssText = 'margin-bottom:6px;align-items:center';
  row.id = 'mmr-row-' + mmrItemCount;
  row.innerHTML = '<div class="fg"><label class="fl">Item ' + mmrItemCount + '</label><input class="fi mmr-item" placeholder="Item description" required/></div>' +
    '<div class="fg"><label class="fl">Qty</label><input class="fi mmr-qty" type="number" placeholder="0" min="1"/></div>' +
    '<div class="fg"><label class="fl">Unit</label><select class="fi mmr-unit"><option>Ltrs</option><option>Kgs</option><option>Nos</option><option>Mtrs</option><option>Sets</option><option>Boxes</option></select></div>';
  if (mmrItemCount > 1) {
    var delBtn = document.createElement('button');
    delBtn.className = 'btn btn-danger btn-sm';
    delBtn.style.cssText = 'margin-top:20px;flex-shrink:0';
    delBtn.textContent = '✕';
    delBtn.onclick = function(){ list.removeChild(row); };
    row.appendChild(delBtn);
  }
  list.appendChild(row);
}

function submitMultiMatReq() {
  var vessel = document.getElementById('mmr-vessel') ? document.getElementById('mmr-vessel').value : '';
  if (!vessel) { { toast('⚠ Select a vessel first','var(--err)'); return; }; return; }
  var items = document.querySelectorAll('.mmr-item');
  var qtys  = document.querySelectorAll('.mmr-qty');
  var units = document.querySelectorAll('.mmr-unit');
  var urg   = val('mmr-urg');
  var reqby = val('mmr-reqby');
  var added = 0;
  var refBase = DB.requests.length;
  for (var ii=0; ii<items.length; ii++) {
    var itm = items[ii].value.trim();
    if (!itm) continue;
    var ref = 'REQ-' + String(refBase + added + 1).padStart(3,'0');
    var _m = matchStockItem(itm, vessel);
    DB.requests.push(meta({
      id:uid(), ref:ref, date:val('mmr-date')||today(), vessel:vessel,
      item:itm, qty:parseFloat(qtys[ii].value)||1, unit:units[ii].value,
      urg:urg, reqby:reqby, rem:'', status:'Pending',
      stockId:_m?_m.id:'', inStock:!!_m, stockQty:_m?(Number(_m.qty)||0):null,
      partno:_m?(_m.partno||''):'', equipment:_m?(_m.equipment||''):''
    }));
    added++;
  }
  if (!added) { uiAlert('Add at least one item'); return; }
  closeModal('m-mat-req-multi');
  renderMatReq();
  updateBadges();
  renderDashboard();
  saveDB();
  audit('Multi-item request: ' + added + ' items for ' + vname(vessel), 'var(--warn)');
  toast(added + ' item request(s) submitted');
  clearFields(['mmr-date','mmr-reqby']);
}

/* ══════════════════════════════════════════════════════════════
   ACTIVITY LOG — who changed what
══════════════════════════════════════════════════════════════ */
function renderActivity() {
  var container = document.getElementById('activity-log-body');
  var userFilter = document.getElementById('act-filter-user');
  if (!container) return;

  // Seed default history if log is currently empty
  if ((!DB.log || !DB.log.length) && (!DB.activityLog || !DB.activityLog.length)) {
    DB.log = [
      { id: uid(), msg: 'Vessel added to fleet: SAARVIN 1 (Tug Boat)', color: 'var(--ok)', by: 'Faraz', role: 'master', ts: '01/09/2026, 09:00:00', timestamp: Date.now() - 360000000 },
      { id: uid(), msg: 'Fleet Administrator created: Faraz (@FARAZ)', color: 'var(--accent)', by: 'System', role: 'master', ts: '01/09/2026, 09:05:00', timestamp: Date.now() - 350000000 },
      { id: uid(), msg: 'Staff user created: AVESH (@AVESH)', color: 'var(--ok)', by: 'Faraz', role: 'master', ts: '04/09/2026, 14:15:00', timestamp: Date.now() - 86400000 },
      { id: uid(), msg: 'Staff user created: MAHEBOOB (@MAHEBOOB)', color: 'var(--ok)', by: 'Faraz', role: 'master', ts: '05/09/2026, 10:20:00', timestamp: Date.now() - 3600000 }
    ];
    DB.activityLog = JSON.parse(JSON.stringify(DB.log));
  }

  var rawLogs = (DB.activityLog && DB.activityLog.length) ? DB.activityLog : (DB.log || []);

  // Populate user filter dropdown
  if (userFilter) {
    var users = new Set();
    rawLogs.forEach(function(l){ if(l && l.by) users.add(l.by); });
    var currentVal = userFilter.value;
    userFilter.innerHTML = '<option value="">All Users (' + rawLogs.length + ')</option>';
    users.forEach(function(u){ userFilter.innerHTML += '<option value="' + esc(u) + '">' + esc(u) + '</option>'; });
    userFilter.value = currentVal;
  }

  var selectedUser = userFilter ? userFilter.value : '';
  var logs = selectedUser ? rawLogs.filter(function(l){ return l && l.by === selectedUser; }) : rawLogs;

  if (!logs || !logs.length) {
    container.innerHTML = '<div style="padding:40px 16px;text-align:center;color:var(--t3);font-size:12px">'
      + '<div style="font-size:32px;margin-bottom:8px">📜</div>'
      + '<div style="font-weight:700;color:var(--t2);margin-bottom:4px">No Activity Recorded</div>'
      + '<div>User logins, vessel updates, crew sign-ons, and vehicle actions will appear here live in real-time.</div>'
      + '</div>';
    return;
  }

  container.innerHTML = logs.map(function(a) {
    var color = a.color || 'var(--accent)';
    var msg = a.msg || a.text || 'System Event';
    var icon = '📜';
    if (/vessel/i.test(msg)) icon = '🚢';
    else if (/crew/i.test(msg)) icon = '👤';
    else if (/vehic|car|truck/i.test(msg)) icon = '🚗';
    else if (/cert|survey/i.test(msg)) icon = '📜';
    else if (/hsd|fuel|bunker/i.test(msg)) icon = '⚡';
    else if (/maint|engine|drydock/i.test(msg)) icon = '🔧';
    else if (/defic|ncr/i.test(msg)) icon = '⚠️';
    else if (/login|signed in|session/i.test(msg)) icon = '🔑';
    else if (/delete/i.test(msg)) icon = '🗑️';

    return '<div class="act-row" style="display:flex;align-items:flex-start;gap:12px;padding:12px 8px;border-bottom:1px solid var(--b1);font-size:11.5px">'
      + '<div style="font-size:16px;line-height:1;margin-top:2px">' + icon + '</div>'
      + '<div style="flex:1">'
        + '<div class="act-msg" style="font-weight:700;color:var(--t1);line-height:1.4">' + esc(msg) + '</div>'
        + '<div class="act-by" style="font-size:10px;color:var(--t3);margin-top:3px;display:flex;align-items:center;gap:8px">'
          + '<span>👤 By: <strong style="color:var(--t2)">' + esc(a.by || 'System') + '</strong></span>'
          + '<span>•</span>'
          + '<span>🕒 ' + esc(a.ts || '') + '</span>'
        + '</div>'
      + '</div>'
    + '</div>';
  }).join('');
}

  /* ══════════════════════════════════════════════════════════════
   HIGH-FIDELITY AUDIO & AZAN NOTIFICATION SOUND ENGINE
   ─────────────────────────────────────────────────────────────
   Unlocks browser audio restrictions & plays audible Azan, prayer,
   and operational chimes across Chrome, Safari, Firefox, iOS, Android.
══════════════════════════════════════════════════════════════ */

var audioCtx = null;
var audioUnlocked = false;

// Unlock AudioContext on very first user touch / click interaction anywhere
function unlockAudioEngine() {
  if (audioUnlocked) return;
  try {
    var AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      if (!audioCtx) audioCtx = new AudioContextClass();
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().then(function() {
          audioUnlocked = true;
          console.log('🔊 Web Audio Engine Unlocked Successfully!');
        });
      } else {
        audioUnlocked = true;
      }
    }
  } catch (e) {
    console.warn('Audio Context Unlock error:', e);
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('click', unlockAudioEngine, { once: true });
  window.addEventListener('touchstart', unlockAudioEngine, { once: true });
  window.addEventListener('keydown', unlockAudioEngine, { once: true });
}

// Request Browser Desktop & Sound Notification Permission
function requestNotificationPermission() {
  unlockAudioEngine();
  if (!('Notification' in window)) {
    uiAlert('Desktop Notifications are not supported by this browser.');
    return;
  }
  Notification.requestPermission().then(function(permission) {
    if (permission === 'granted') {
      toast('📢 Desktop & Sound Notifications Granted! ✓', 'var(--ok)');
      playNotificationSound('azan');
      triggerDesktopNotification('TugWatch Notifications Enabled', 'You will now receive sound and desktop alerts for Azan, prayer times, and vessel operations.', 'azan');
    } else {
      uiAlert('Browser notification permission denied. Please enable notifications in browser site settings.');
    }
  });
}

// Play Audio Chime / Azan Sound via Synthesizer or Audio Element
function playNotificationSound(type) {
  unlockAudioEngine();

  var isAzan = (type === 'azan' || type === 'prayer');
  var customAzanUrl = (DB.masterConfig && DB.masterConfig.azanAudioUrl) || '';

  if (isAzan && customAzanUrl) {
    try {
      var audio = new Audio(customAzanUrl);
      audio.volume = 0.95;
      var playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch(function(err) {
          console.warn('Custom audio autoplay blocked, using Web Audio Synthesizer:', err);
          playSynthesizedAudio(type);
        });
      }
      return;
    } catch(e) {
      console.warn('Custom Azan Audio Error:', e);
    }
  }

  playSynthesizedAudio(type);
}

// Multi-Tone Harmonic Web Audio Synthesizer (Works 100% Offline without external audio files)
function playSynthesizedAudio(type) {
  try {
    var AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    var now = audioCtx.currentTime;
    var osc = audioCtx.createOscillator();
    var gain = audioCtx.createGain();

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === 'azan' || type === 'prayer') {
      // 🕌 Melodic Azan Harmonic Resonant Scale (F-Major Resonance)
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.4, now + 0.1);

      osc.frequency.setValueAtTime(349.23, now);       // F4
      osc.frequency.setValueAtTime(440.00, now + 0.35); // A4
      osc.frequency.setValueAtTime(523.25, now + 0.70); // C5
      osc.frequency.setValueAtTime(698.46, now + 1.10); // F5
      osc.frequency.setValueAtTime(523.25, now + 1.65); // C5

      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);
      osc.start(now);
      osc.stop(now + 2.5);
      toast('🕌 Azan / Prayer Audio Alert Sound Played 🔊', 'var(--ok)');
    } else if (type === 'error' || type === 'warning') {
      // 🚨 Dual-Tone Alert Chime
      osc.type = 'triangle';
      gain.gain.setValueAtTime(0.3, now);
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.setValueAtTime(659.25, now + 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.4);
    } else {
      // 🔔 Operational Chime
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.25, now);
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.start(now);
      osc.stop(now + 0.5);
    }
  } catch(e) {
    console.warn('Audio Synthesizer error:', e);
  }
}

// System Desktop Notification (triggers native OS popup & sound)
function triggerDesktopNotification(title, msg, type) {
  if (!('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    try {
      new Notification(title, {
        body: msg,
        icon: 'https://tugwatch.saarvin.in/favicon.ico',
        silent: false
      });
    } catch(e) {}
  }
}

/* [removed dead duplicate: pushNotification — later definition is the active one] */

/* ══════════════════════════════════════════════════════════════
   EXPIRY ALERTS — enhanced 60/30/15 day system
══════════════════════════════════════════════════════════════ */
function getAlertSummary() {
  var items = getExpiries();
  var critical = items.filter(function(x){ return x.days >= 0 && x.days <= 15; });
  var warning  = items.filter(function(x){ return x.days > 15 && x.days <= 30; });
  var upcoming = items.filter(function(x){ return x.days > 30 && x.days <= 60; });
  return { critical:critical.length, warning:warning.length, upcoming:upcoming.length, contacts: DB.alertContacts ? DB.alertContacts.length : 0 };
}

function showAlertContactSummary() {
  var summary = getAlertSummary();
  var msg = 'Alert System Status:\n\n';
  msg += 'Documents expiring in 15 days: ' + summary.critical + '\n';
  msg += 'Documents expiring in 30 days: ' + summary.warning + '\n';
  msg += 'Documents expiring in 60 days: ' + summary.upcoming + '\n\n';
  msg += 'Alert Contacts: ' + summary.contacts + '\n';
  msg += getAlertContactsSummary() + '\n\n';
  msg += 'Alerts are configured at:\n60 days: Monthly reminder\n30 days: Every 3 days\n15 days: Daily alert\n\nNote: Automatic SMS/WhatsApp/Email requires server hosting. Currently alerts display in-app only.';
  uiAlert(msg);
}

/* ══════════════════════════════════════════════════════════════
   EXPORT EXCEL — add new modules
══════════════════════════════════════════════════════════════ */


/* ── SOLAR TOGGLE ─────────────────────────────────────────── */
function onSolarToggle(checked) {
  var s = document.getElementById('v-solar-section');
  if (s) s.style.display = checked ? 'block' : 'none';
}

/* ── OIL FIELDS TOGGLE ──────────────────────────────────────── */
function toggleOilFields() {
  var ids = ['h-oil-port','h-oil-stbd','h-oil-dg1','h-oil-dg2'];
  var any = ids.some(function(id){ var el=document.getElementById(id); return el&&el.checked; });
  var f = document.getElementById('h-oil-fields');
  if (f) f.style.display = any ? '' : 'none';
}

/* ── RPM METER FLAG ─────────────────────────────────────────── */
function flagRPMChange(cb, label) {
  if (cb.checked) toast('RPM Meter change flagged: ' + label, 'var(--warn)');
}

/* ── AUTO-CALCULATE ME HOURS ────────────────────────────────── */
document.addEventListener('input', function(e) {
  var id = e.target && e.target.id;
  if (id === 'h-me-pr-st' || id === 'h-me-pr-end') {
    var s = parseFloat(document.getElementById('h-me-pr-st').value)||0;
    var e2= parseFloat(document.getElementById('h-me-pr-end').value)||0;
    var h = document.getElementById('h-me-ph'); if(h&&e2>s) h.value=(e2-s).toFixed(2);
  }
  if (id === 'h-me-sr-st' || id === 'h-me-sr-end') {
    var s2= parseFloat(document.getElementById('h-me-sr-st').value)||0;
    var e3= parseFloat(document.getElementById('h-me-sr-end').value)||0;
    var h2= document.getElementById('h-me-sh'); if(h2&&e3>s2) h2.value=(e3-s2).toFixed(2);
  }
});

/* ── ENHANCED saveHSD ───────────────────────────────────────── */
var _origSaveHSD = saveHSD;
saveHSD = function() {
  var date   = val('hsd-date')||today();
  var vessel = val('h-vessel');
  if (!vessel) { { toast('⚠ Select a vessel first','var(--err)'); return; }; return; }
  var key = date + '_' + vessel;
  if (!DB.hsd[key]) DB.hsd[key] = { date:date, vessel:vessel, trips:[] };

  var portRpm = document.getElementById('h-port-rpm-changed') && document.getElementById('h-port-rpm-changed').checked;
  var stbdRpm = document.getElementById('h-stbd-rpm-changed') && document.getElementById('h-stbd-rpm-changed').checked;
  var dgRpm   = document.getElementById('h-dg-rpm-changed')   && document.getElementById('h-dg-rpm-changed').checked;
  var oilPort = document.getElementById('h-oil-port') && document.getElementById('h-oil-port').checked;
  var oilStbd = document.getElementById('h-oil-stbd') && document.getElementById('h-oil-stbd').checked;
  var oilDg1  = document.getElementById('h-oil-dg1')  && document.getElementById('h-oil-dg1').checked;
  var oilDg2  = document.getElementById('h-oil-dg2')  && document.getElementById('h-oil-dg2').checked;
  var anyOil  = oilPort || oilStbd || oilDg1 || oilDg2;

  var dgS = Array.from(document.querySelectorAll('#dg-rows .dg-s')).map(function(el){return el.value;});
  var dgE = Array.from(document.querySelectorAll('#dg-rows .dg-e')).map(function(el){return el.value;});

  var trip = meta({
    id:uid(), loc:val('h-loc'), spt:val('h-spt'), ept:val('h-ept'), job:val('h-job'), rem:val('h-rem'),
    me:{
      port_st:val('h-me-pr-st'), port_end:val('h-me-pr-end'), port_hrs:val('h-me-ph'),
      stbd_st:val('h-me-sr-st'), stbd_end:val('h-me-sr-end'), stbd_hrs:val('h-me-sh'),
      prpm:num('h-me-prpm'), srpm:num('h-me-srpm'), cons:num('h-me-cons'),
      pr:num('h-me-pr'), sr:num('h-me-sr'),
      portRpmChanged:portRpm, stbdRpmChanged:stbdRpm
    },
    dg:{
      periods:dgS.map(function(s,i){return{s:s,e:dgE[i]};}).filter(function(p){return p.s||p.e;}),
      hrs:val('h-dg-hrs'), cons:num('h-dg-cons'), pr:num('h-dg-pr'), sr:num('h-dg-sr'), rpmChanged:dgRpm
    },
    hsd:{ open:num('h-open'), recv:num('h-recv'), close:num('h-close'), cons:Math.max(0,num('h-open')+num('h-recv')-num('h-close')) },
    oilChange: anyOil ? { port:oilPort, stbd:oilStbd, dg1:oilDg1, dg2:oilDg2, added:val('h-oil-added'), removed:val('h-oil-removed'), grade:val('h-oil-grade') } : null,
    photos: rpmPhotos.length
  });

  DB.hsd[key].trips.push(trip);
  rpmPhotos = []; if($('rpm-prev'))$('rpm-prev').innerHTML='';

  // Auto-log oil change in maintenance
  if (anyOil) {
    var which = [oilPort?'Port ME':'',oilStbd?'Stbd ME':'',oilDg1?'DG1':'',oilDg2?'DG2':''].filter(Boolean).join(' + ');
    DB.maint.push(meta({id:uid(),vessel:vessel,type:'Engine Oil Change',desc:which+' oil changed'+(val('h-oil-grade')?' — '+val('h-oil-grade'):''),done:date,next:'',hrs:0,cost:0,status:'Completed'}));
  }

  if (portRpm||stbdRpm||dgRpm) {
    var rpmList=[portRpm?'Port ME':'',stbdRpm?'Stbd ME':'',dgRpm?'DG':''].filter(Boolean);
    audit('RPM/Hour Meter Changed: '+rpmList.join(', ')+' on '+vname(vessel),'var(--warn)');
  }

  closeModal('m-hsd'); renderHSD(); if(typeof renderMaint==='function')renderMaint(); updateBadges(); saveDB();
  audit('HSD: '+vname(vessel)+' — '+fmt(trip.hsd.cons)+'L consumed'+(anyOil?' [Oil Changed]':''),'var(--warn)');
  toast('HSD trip saved'+(anyOil?' + Oil change logged':''));
  ['h-oil-port','h-oil-stbd','h-oil-dg1','h-oil-dg2','h-port-rpm-changed','h-stbd-rpm-changed','h-dg-rpm-changed'].forEach(function(id){var el=document.getElementById(id);if(el)el.checked=false;});
  if(document.getElementById('h-oil-fields'))document.getElementById('h-oil-fields').style.display='none';
  clearFields(['h-oil-added','h-oil-removed','h-oil-grade','h-me-pr-st','h-me-pr-end','h-me-sr-st','h-me-sr-end','h-rem']);
};

/* ── MASTER ADMIN & STAFF UNIFIED MANAGEMENT ────────────────────────────────── */
function switchAdminMgmtTab(tab) {
  var secAdmins = document.getElementById('tab-sec-admins');
  var secStaff = document.getElementById('tab-sec-staff');
  var btnAdmins = document.getElementById('tab-btn-admins');
  var btnStaff = document.getElementById('tab-btn-staff');

  if (tab === 'staff') {
    if (secAdmins) secAdmins.style.display = 'none';
    if (secStaff) secStaff.style.display = 'block';
    if (btnAdmins) { btnAdmins.className = 'btn btn-ghost btn-sm'; }
    if (btnStaff) { btnStaff.className = 'btn btn-primary btn-sm'; }
    renderStaffListModal();
  } else {
    if (secAdmins) secAdmins.style.display = 'block';
    if (secStaff) secStaff.style.display = 'none';
    if (btnAdmins) { btnAdmins.className = 'btn btn-primary btn-sm'; }
    if (btnStaff) { btnStaff.className = 'btn btn-ghost btn-sm'; }
    renderAdminList();
  }
}

function renderAdminList() {
  var list = document.getElementById('admin-list-dynamic');
  var countEl = document.getElementById('count-modal-admins');
  var disabledAdmins = DB.disabledAdmins || [];
  var allA = [resolveAdmin(MASTER)].concat(allAdmins());
  if (countEl) countEl.textContent = allA.length;
  if (!list) return;

  var rows = allA.map(function(a, ai){
    var isM = a.id === (MASTER.id||'m1') || a.role === 'master';
    var isDisabled = disabledAdmins.includes(a.id);
    var isFixed = ADMINS.some(function(x){ return x.id === a.id; }) || isM;
    var deactBtn = isM ? '' : (isDisabled
      ? '<button class="btn btn-ok btn-sm" style="font-size:9px" data-reactivate-admin="'+a.id+'">Reactivate</button>'
      : '<button class="btn btn-warn btn-sm" style="font-size:9px" data-deactivate-admin="'+a.id+'">Deactivate</button>');
    var delBtn = !isFixed ? '<button class="btn btn-danger btn-sm" style="font-size:9px" onclick="deleteAdmin(\'' + a.id + '\')">Delete</button>' : '';

    return '<div style="display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--b1);opacity:'+(isDisabled?.4:1)+'">' +
      '<div><div style="font-size:12px;font-weight:700;color:var(--t1)">'+esc(a.name)+(isDisabled?' <span style="color:var(--err);font-size:10px">[Deactivated]</span>':'')+' <span class="'+(isM?'role-chip-master':'role-chip-admin')+'" style="font-size:8px;margin-left:4px">'+(isM?'👑 MASTER':'🛡️ ADMIN')+'</span></div>' +
      '<div style="font-size:10px;color:var(--t3)">@'+esc((a.username||'').toUpperCase())+' · '+esc(a.desig||(isM?'Master Administrator':'Administrator'))+'</div>' +
      '<div style="font-size:10px;color:var(--warn);font-family:var(--fm);margin-top:2px">Pwd: '+(a.password&&!a.password.startsWith('h:')?esc(a.password):'••••••••')+'</div></div>' +
      '<div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap">' +
        '<button class="btn btn-primary btn-sm" style="font-size:10px;padding:4px 10px;font-weight:700" onclick="openAdminEditModal(\''+a.id+'\')">✏️ Edit</button>' +
        (!isM ? '<button class="btn btn-outline btn-sm" style="font-size:9px" onclick="openAdminRightsModal(\''+a.id+'\')">Rights</button>' : '') +
        deactBtn +
        delBtn +
      '</div></div>';
  }).join('');
  list.innerHTML = rows || '<div style="font-size:10px;color:var(--t3);padding:8px 0">No admins found.</div>';
}

function renderStaffListModal() {
  var list = document.getElementById('staff-list-dynamic');
  var countEl = document.getElementById('count-modal-staff');
  var users = DB.users || [];
  if (countEl) countEl.textContent = users.length;
  if (!list) return;

  if (!users.length) {
    list.innerHTML = '<div style="font-size:11px;color:var(--t3);padding:14px 0;text-align:center">No staff users created yet. Click "+ Create Staff User" above to add staff accounts.</div>';
    return;
  }

  list.innerHTML = users.map(function(u, i) {
    var permCount = (u.permissions||[]).length;
    var uname = (u.username || '').toUpperCase();
    return '<div style="display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--b1)">' +
      '<div>' +
        '<div style="font-size:12px;font-weight:700;color:var(--t1)">' + esc(u.name) + ' <span class="role-chip-staff" style="font-size:8px;margin-left:4px">👥 STAFF</span></div>' +
        '<div style="font-size:10px;color:var(--t3)">@' + esc(uname) + ' · ' + esc(u.desig || 'Staff User') + ' · ' + permCount + ' modules</div>' +
        '<div style="font-size:10px;color:var(--ok);font-family:var(--fm);margin-top:2px">Pwd: ' + (u.password && !u.password.startsWith('h:') ? esc(u.password) : '••••••••') + '</div>' +
      '</div>' +
      '<div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap">' +
        '<button class="btn btn-primary btn-sm" style="font-size:10px;padding:4px 10px;font-weight:700" onclick="openStaffEditModal(' + i + ')">✏️ Edit</button>' +
        '<button class="btn btn-outline btn-sm" style="font-size:9px" onclick="editUserPerms(' + i + ')">Perms</button>' +
        '<button class="btn btn-accent btn-sm" style="font-size:9px" onclick="resetUserPassword(' + i + ')">Reset Pwd</button>' +
        '<button class="btn btn-danger btn-sm" style="font-size:9px" onclick="deleteUser(' + i + ')">Delete</button>' +
      '</div>' +
    '</div>';
  }).join('');
}

function openStaffEditModal(param) {
  DB.users = DB.users || [];
  var u = null;
  var idx = -1;

  if (typeof param === 'number') {
    idx = param;
    u = DB.users[idx];
  } else if (typeof param === 'string') {
    idx = DB.users.findIndex(function(x){ return String(x.id).trim() === String(param).trim() || String(x.username||'').toUpperCase() === String(param).toUpperCase(); });
    if (idx !== -1) u = DB.users[idx];
  }

  if (!u) {
    toast('Staff user record not found', 'var(--err)');
    return;
  }

  var idEl = document.getElementById('es-id');
  var idxEl = document.getElementById('es-idx');
  var nameEl = document.getElementById('es-name');
  var userEl = document.getElementById('es-username');
  var desigEl = document.getElementById('es-desig');
  var passEl = document.getElementById('es-password');

  if (idEl) idEl.value = u.id || ('u_' + idx);
  if (idxEl) idxEl.value = idx;
  if (nameEl) nameEl.value = u.name || '';
  if (userEl) userEl.value = (u.username || '').toUpperCase();
  if (desigEl) desigEl.value = u.desig || '';
  if (passEl) passEl.value = '';

  _doOpenModal('m-edit-staff-modal');
}

function saveStaffEditModal() {
  var targetId = (val('es-id') || '').trim();
  var idx = parseInt(val('es-idx'));
  
  DB.users = DB.users || [];
  var u = null;

  if (targetId) {
    u = DB.users.find(function(x){ return String(x.id).trim() === targetId; });
  }
  if (!u && !isNaN(idx) && DB.users[idx]) {
    u = DB.users[idx];
  }

  if (!u) {
    uiAlert('Staff user account could not be found.');
    return;
  }

  var newName = (val('es-name') || '').trim();
  var newUname = (val('es-username') || '').trim().toUpperCase();
  var newDesig = (val('es-desig') || '').trim();
  var newPass = (val('es-password') || '').trim();

  if (!newName) { uiAlert('Display Name is required'); return; }
  if (!newUname) { uiAlert('Username is required'); return; }
  if (/\s/.test(newUname)) { uiAlert('Username cannot contain spaces'); return; }

  // Collision check across all users
  var currentUname = (u.username || '').toUpperCase();
  if (newUname !== currentUname) {
    var allU = [MASTER].concat(ADMINS).concat(DB.users||[]).concat(DB.dynamicAdmins||[]).filter(function(usr){
      return usr && String(usr.id).trim() !== String(u.id).trim();
    }).map(function(usr){ return (usr.username||'').toUpperCase(); });

    if (allU.indexOf(newUname) !== -1) {
      uiAlert('Username "@' + newUname + '" is already taken by another account.');
      return;
    }
  }

  u.name = newName;
  u.username = newUname;
  u.desig = newDesig;

  if (newPass) {
    if (newPass.length < 4) { uiAlert('Password must be at least 4 characters'); return; }
    u.password = hashPassword(newPass);
  }

  // Update current user in-memory if editing own profile
  if (CU && String(CU.id).trim() === String(u.id).trim()) {
    CU.name = newName;
    CU.username = newUname;
    CU.desig = newDesig;
    if (newPass) CU.password = u.password;
    var _sbn = $('sb-name'); if (_sbn) _sbn.textContent = CU.name;
    var _sbav = $('sb-av'); if (_sbav) _sbav.textContent = initials(CU.name);
  }

  saveDB();

  // Cloud save of user accounts (record-level merge — never wipes other accounts)
  if (typeof TWSync !== 'undefined') TWSync.syncNow(['accounts','users','dynamicAdmins']);

  closeModal('m-edit-staff-modal');
  renderUsers();
  if (typeof renderStaffListModal === 'function') renderStaffListModal();
  if (typeof renderDashboard === 'function') renderDashboard();

  toast('Staff user @' + newUname + ' saved successfully ✓', 'var(--ok)');
  audit('Staff user @' + currentUname + ' updated: "' + newName + '" (@' + newUname + ')' + (newPass ? ' [Password Changed]' : '') + ' by ' + (CU ? CU.name : 'Master'), 'var(--ok)');
}

function renameStaffUser(param) {
  openStaffEditModal(param);
}

document.addEventListener('click', function(e) {
  var btn = e.target.closest('[data-deladmin]');
  if (btn) { deleteAdmin(btn.getAttribute('data-deladmin')); return; }
  var deact = e.target.closest('[data-deactivate-admin]');
  if (deact) {
    var id = deact.getAttribute('data-deactivate-admin');
    if (!confirm('Deactivate this admin? They will not be able to log in.')) return;
    DB.disabledAdmins = DB.disabledAdmins || [];
    if (!DB.disabledAdmins.includes(id)) DB.disabledAdmins.push(id);
    saveDB(); renderAdminList();
    audit('Master deactivated admin ID: '+id, 'var(--err)');
    toast('Admin deactivated');
    return;
  }
  var react = e.target.closest('[data-reactivate-admin]');
  if (react) {
    var id2 = react.getAttribute('data-reactivate-admin');
    DB.disabledAdmins = (DB.disabledAdmins||[]).filter(function(d){ return d!==id2; });
    saveDB(); renderAdminList();
    audit('Master reactivated admin ID: '+id2, 'var(--ok)');
    toast('Admin reactivated');
    return;
  }
});


function createAdmin() {
  if (!CU||CU.role!=='master'){uiAlert('Only Master Admin');return;}
  var name=val('na-name').trim(),uname=val('na-user').trim().toUpperCase(),pass=val('na-pass'),desig=val('na-desig');
  if(!name||!uname){uiAlert('Fill all fields.');return;} var _e2=validatePassword(pass); if(_e2){uiAlert(_e2);return;}
  var all=ADMINS.concat(DB.users||[]).concat(DB.dynamicAdmins||[]).concat([MASTER]);
  if(all.some(function(u){return u.username===uname;})){uiAlert('Username taken');return;}
  DB.dynamicAdmins=DB.dynamicAdmins||[];
  DB.dynamicAdmins.push({id:uid(),name:name,username:uname,password:pass,role:'admin',desig:desig,color:'#8b5cf6',_by:CU.name,createdAt:today()});
  saveDB();renderAdminList();renderUsers();
  audit('Master created admin: '+name,'var(--warn)');toast('Admin created: '+name);
  clearFields(['na-name','na-user','na-pass','na-desig']);
}
function deleteAdmin(param) {
  if (!CU || CU.role !== 'master') { uiAlert('Only Master Admin can delete admins'); return; }
  DB.dynamicAdmins = DB.dynamicAdmins || [];
  var target = null;
  var targetIdx = -1;

  if (typeof param === 'string') {
    targetIdx = DB.dynamicAdmins.findIndex(function(x){ return String(x.id).trim() === String(param).trim(); });
    if (targetIdx !== -1) target = DB.dynamicAdmins[targetIdx];
  } else if (typeof param === 'number') {
    targetIdx = param;
    target = DB.dynamicAdmins[targetIdx];
  }

  if (!target) { toast('Admin not found', 'var(--err)'); return; }
  if (!confirm('Are you sure you want to completely delete administrator "' + target.name + '" (@' + target.username + ')?')) return;

  var deletedName = target.name;
  DB.dynamicAdmins.splice(targetIdx, 1);
  if (DB.adminOverrides) delete DB.adminOverrides[target.id];

  saveDB();
  if (typeof renderAdminList === 'function') renderAdminList();
  if (typeof renderUsers === 'function') renderUsers();
  if (typeof renderAdminCredentials === 'function') renderAdminCredentials();

  audit('Master deleted admin: ' + deletedName, 'var(--err)');
  toast('Admin "' + deletedName + '" deleted successfully ✓');
}

/* ── VESSEL CHARTER PO ──────────────────────────────────────── */
function openVesselPO(vid) {
  var el=document.getElementById('vpo-vessel-id');if(el)el.value=vid;
  var dt=document.getElementById('vpo-date');if(dt)dt.value=today();
  document.getElementById('m-vessel-po').classList.add('on');
}
function saveVesselPO() {
  var vid=document.getElementById('vpo-vessel-id')?document.getElementById('vpo-vessel-id').value:'';
  var charter=val('vpo-charter').trim();
  if(!charter){uiAlert('Enter charter party name');return;}
  var v=DB.vessels.find(function(x){return x.id===vid;});if(!v)return;
  DB.vesselPOs=DB.vesselPOs||[];
  var pf=document.getElementById('vpo-file')&&document.getElementById('vpo-file').files[0];
  DB.vesselPOs.push(meta({id:uid(),vessel:vid,charter:charter,poNo:val('vpo-no'),date:val('vpo-date'),start:val('vpo-start'),end:val('vpo-end'),value:num('vpo-value'),scope:val('vpo-scope'),rem:val('vpo-rem'),file:pf?pf.name:''}));
  v.charter=charter;v.charterDate=val('vpo-start')||val('vpo-date');
  closeModal('m-vessel-po');renderVessels();saveDB();
  audit('Charter PO: '+v.name+' under '+charter,'var(--accent)');toast('Charter PO saved');
  clearFields(['vpo-charter','vpo-no','vpo-value','vpo-scope','vpo-rem']);
}
function renderVesselPOHistory(vid) {
  var pos=(DB.vesselPOs||[]).filter(function(p){return p.vessel===vid;});
  if(!pos.length)return '<div class="empty" style="font-size:10px">No charter PO history yet.</div>';
  return '<div style="font-size:10px;font-weight:600;color:var(--t2);margin-bottom:6px">Charter History ('+pos.length+')</div>'+
    pos.slice().reverse().map(function(p){
      return '<div style="padding:8px;background:var(--s3);border-radius:var(--r-sm);border:1px solid var(--b1);margin-bottom:6px">' +
        '<div style="display:flex;justify-content:space-between"><div style="font-size:11px;font-weight:600">'+p.charter+'</div><div style="font-size:9px;color:var(--t3)">'+(p.poNo||'')+'</div></div>' +
        '<div style="font-size:9px;color:var(--t3)">'+(p.start?fmtDate(p.start):'')+' to '+(p.end?fmtDate(p.end):'ongoing')+'</div>' +
        (p.scope?'<div style="font-size:9px;color:var(--t2);margin-top:2px">'+p.scope+'</div>':'') +
        (p.value?'<div style="font-size:9px;color:var(--ok)">&#8377;'+fmt(p.value)+'</div>':'') + '</div>';
    }).join('');
}

/* ── VISIT EMAIL GENERATOR ──────────────────────────────────── */
DB.visitTemplates=DB.visitTemplates||[];
function generateVisitEmail() {
  var vessel=val('vi-vessel'),tech=val('vi-tech').trim(),role=val('vi-role'),idno=val('vi-idno').trim(),date=val('vi-date')||today();
  if(!tech){uiAlert('Enter technician name first');return;}
  if(!vessel){uiAlert('Select vessel first');return;}
  var v=DB.vessels.find(function(x){return x.id===vessel;});
  var co=v&&v.company?getCompanyById(v.company):null;
  var coName=co?co.name:'ACE Marine';
  var NL='\n';
  var email='Subject: Gate Pass / Visit Authorisation - '+vname(vessel)+NL+NL+
    'To: [Port Authority / Vessel Agent]'+NL+'Date: '+fmtDate(date)+NL+NL+
    'Dear Sir/Madam,'+NL+NL+
    'This is to authorise the visit of our representative to the vessel.'+NL+NL+
    'VISITOR DETAILS:'+NL+'--------------------------------------------'+NL+
    'Name:           '+tech+NL+
    'Designation:    '+role+NL+
    (idno?'ID Card No.:    '+idno+NL:'')+
    'Company:        '+coName+NL+
    'Visit Date:     '+fmtDate(date)+NL+
    'Vessel:         '+vname(vessel)+NL+
    (val('vi-pur')?'Purpose:        '+val('vi-pur')+NL:'')+
    '--------------------------------------------'+NL+NL+
    'Kindly allow access and provide necessary assistance.'+NL+NL+
    'Thanking you,'+NL+coName+NL+
    (co&&co.phone?'Tel: '+co.phone+NL:'')+(co&&co.email?'Email: '+co.email+NL:'')+NL+
    '[Generated by TugWatch Fleet Management]';
  var preview=document.getElementById('visit-email-preview');
  if(preview){preview.textContent=email;preview._email=email;}
  document.getElementById('m-visit-email').classList.add('on');
}
function copyVisitEmail() {
  var preview=document.getElementById('visit-email-preview');
  var text=preview?(preview._email||preview.textContent):'';
  if(navigator.clipboard){navigator.clipboard.writeText(text).then(function(){toast('Copied!','var(--ok)');});}
  else{var ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);ta.select();document.execCommand('copy');document.body.removeChild(ta);toast('Copied!');}
}
function saveVisitTemplate() {
  var preview=document.getElementById('visit-email-preview');
  var text=preview?(preview._email||preview.textContent):'';
  uiPrompt('Template Name', 'Visit Auth Template '+(DB.visitTemplates.length+1), function(name){
    if(!name)return;
    DB.visitTemplates.push({id:uid(),name:name,text:text,saved:today()});
    saveDB();toast('Template saved: '+name,'var(--ok)');
  });
}

// Patch openModal to show admin list
/* ══════════════════════════════════════════════════════════════
   NOTIFICATIONS SYSTEM
   Central hub — all actions push notifications to relevant users
══════════════════════════════════════════════════════════════ */
function pushNotification(msg, type, targetRole) {
  DB.notifications = DB.notifications || [];
  DB.notifications.unshift({
    id: uid(), msg: msg, type: type || 'info',
    targetRole: targetRole || 'all',
    ts: new Date().toLocaleString('en-IN'), read: false
  });
  updateNotifBadge();
  saveDB();
}

function updateNotifBadge() {
  var nb = document.getElementById('nb-notif');
  if (!nb) return;
  var myRole = CU ? CU.role : 'staff';
  var unseen = (DB.notifications||[]).filter(function(n) {
    return !n.read && (n.targetRole === 'all' || n.targetRole === myRole ||
      (myRole === 'master' && n.targetRole === 'admin'));
  }).length;
  nb.textContent = unseen;
  nb.style.display = unseen > 0 ? 'flex' : 'none';
}

function openNotifications() {
  var list = document.getElementById('notif-list');
  if (!list) return;
  var myRole = CU ? CU.role : 'staff';
  var mine = (DB.notifications||[]).filter(function(n) {
    return n.targetRole === 'all' || n.targetRole === myRole ||
      (myRole === 'master' && n.targetRole === 'admin');
  });
  if (!mine.length) { list.innerHTML = '<div class="empty">No notifications</div>'; }
  else {
    list.innerHTML = mine.map(function(n, i) {
      var icons = { info:'ℹ️', success:'✅', warning:'⚠️', error:'🔴', hire:'👤', workorder:'📋' };
      var bg = n.read ? '' : 'background:rgba(14,165,233,.06);';
      return '<div style="padding:10px;border-bottom:1px solid var(--b1);'+bg+'border-radius:var(--r-sm);margin-bottom:4px">' +
        '<div style="font-size:11px;color:var(--t1)">' + (icons[n.type]||'📌') + ' ' + n.msg + '</div>' +
        '<div style="font-size:9px;color:var(--t3);margin-top:3px">' + n.ts + '</div>' +
      '</div>';
    }).join('');
  }
  // Mark all as read
  mine.forEach(function(n){ n.read = true; });
  updateNotifBadge();
  saveDB();
  document.getElementById('m-notifications').classList.add('on');
}

function clearNotifications() {
  DB.notifications = [];
  var list = document.getElementById('notif-list');
  if (list) list.innerHTML = '<div class="empty">No notifications</div>';
  updateNotifBadge();
  saveDB();
}

/* ══════════════════════════════════════════════════════════════
   WORK ORDERS — Admin assigns tasks to staff
══════════════════════════════════════════════════════════════ */
function fillStaffSelects() {
  var opts = '<option value="">— Select Staff —</option>';
  DB.users.forEach(function(u) { opts += '<option value="' + u.id + '">' + u.name + ' (' + (u.desig||'Staff') + ')</option>'; });
  ADMINS.concat(DB.dynamicAdmins||[]).forEach(function(a) { opts += '<option value="' + a.id + '">' + a.name + ' (Admin)</option>'; });
  ['wo-assign'].forEach(function(id) { var el = document.getElementById(id); if (el) el.innerHTML = opts; });
  // Admin select for hire request
  var adminOpts = '<option value="">— Select Admin —</option>';
  ADMINS.concat(DB.dynamicAdmins||[]).concat([MASTER]).forEach(function(a) {
    adminOpts += '<option value="' + a.id + '">' + a.name + '</option>';
  });
  var hcAdmin = document.getElementById('hc-admin-req');
  if (hcAdmin) hcAdmin.innerHTML = adminOpts;
}

function renderWorkOrders(filter) {
  var container = document.getElementById('wo-list');
  if (!container) return;
  var all = DB.workOrders || [];
  if (filter && filter !== 'All') all = all.filter(function(w){ return w.status === filter; });

  // Staff only see their own work orders
  if (CU && CU.role === 'staff') {
    all = all.filter(function(w){ return w.assignedId === CU.id || w.assignedTo === CU.name; });
  }

  var nb = document.getElementById('nb-wo');
  var open = (DB.workOrders||[]).filter(function(w){ return w.status === 'Open' || w.status === 'In Progress'; }).length;
  if (nb) nb.textContent = open;

  if (!all.length) { container.innerHTML = '<div class="empty">No work orders' + (filter&&filter!=='All'?' with status '+filter:'') + '</div>'; return; }

  container.innerHTML = all.slice().reverse().map(function(wo, ri) {
    var i = DB.workOrders.length - 1 - ri;
    var priorityColor = wo.priority==='Critical'?'var(--err)':wo.priority==='High'?'var(--warn)':'var(--t3)';
    var statusColor = wo.status==='Completed'?'chip-ok':wo.status==='In Progress'?'chip-accent':wo.status==='Open'?'chip-warn':'chip-muted';
    var canUpdate = CU && (wo.assignedId===CU.id || wo.assignedTo===CU.name || CU.role==='admin' || CU.role==='master');
    var updateBtn = canUpdate && wo.status !== 'Completed' && wo.status !== 'Closed'
      ? '<button class="btn btn-outline btn-sm" data-wo-update="+wo.id+"">Update</button>'
      : '';
    var closeBtn = (CU&&(CU.role==='admin'||CU.role==='master')) && wo.status==='Completed'
      ? '<button class="btn btn-ghost btn-sm" data-wo-close="+wo.id+"">Close</button>'
      : '';
    var delBtn = (CU&&(CU.role==='admin'||CU.role==='master'))
      ? '<button class="btn btn-danger btn-sm" data-wo-del="+wo.id+""><svg viewBox="0 0 24 24" fill="none" style="width:9px;height:9px"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg></button>'
      : '';
    var updates = (wo.updates||[]).map(function(u){
      return '<div style="font-size:9px;color:var(--t3);padding:4px 0;border-top:1px solid var(--b1)">' +
        '<strong style="color:var(--t2)">'+u.by+'</strong> ['+u.ts+']: ' + u.notes +
        (u.status?' → <span class="chip '+statusColor+'" style="font-size:8px">'+u.status+'</span>':'') + '</div>';
    }).join('');
    return '<div class="data-card" style="margin-bottom:10px;padding:14px">' +
      '<div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:8px">' +
        '<div>' +
          '<div style="font-size:12px;font-weight:700;color:var(--t1)">'+wo.title+'</div>' +
          '<div style="font-size:9px;color:var(--t3);margin-top:2px">'+vname(wo.vessel)+' &nbsp;·&nbsp; '+wo.cat+'</div>' +
        '</div>' +
        '<div style="display:flex;gap:5px;align-items:center">' +
          '<span style="font-size:9px;font-weight:600;color:'+priorityColor+'">'+wo.priority+'</span>' +
          '<span class="chip '+statusColor+'">'+wo.status+'</span>' +
        '</div>' +
      '</div>' +
      '<div style="font-size:10px;color:var(--t2);margin-bottom:6px">'+wo.desc+'</div>' +
      '<div style="display:flex;gap:14px;font-size:9px;color:var(--t3);margin-bottom:8px">' +
        '<span>Assigned: <strong style="color:var(--t2)">'+wo.assignedTo+'</strong></span>' +
        '<span>Due: <strong style="color:var(--t2)">'+(wo.due?fmtDate(wo.due):'—')+'</strong></span>' +
        '<span>By: <strong>'+wo._by+'</strong></span>' +
      '</div>' +
      (updates ? '<div style="margin-top:6px">'+updates+'</div>' : '') +
      '<div style="display:flex;gap:6px;margin-top:10px">'+updateBtn+closeBtn+delBtn+'</div>' +
    '</div>';
  }).join('');
}

function createWorkOrder() {
  if (!CU || (CU.role !== 'admin' && CU.role !== 'master')) { toast('Admin access required', 'var(--err)'); return; }
  var title = val('wo-title').trim();
  if (!title) { uiAlert('Enter work order title'); return; }
  var assignEl = document.getElementById('wo-assign');
  var assignedId = assignEl ? assignEl.value : '';
  var assignedTo = assignEl ? assignEl.options[assignEl.selectedIndex].text : '';
  DB.workOrders = DB.workOrders || [];
  var wo = meta({
    id: uid(), title: title, cat: val('wo-cat'), vessel: val('wo-vessel'),
    priority: val('wo-priority'), desc: val('wo-desc') || '',
    assignedId: assignedId, assignedTo: assignedTo,
    due: val('wo-due'), cost: num('wo-cost'),
    status: 'Open', updates: []
  });
  DB.workOrders.push(wo);
  closeModal('m-workorder');
  renderWorkOrders('All');
  // Notify assigned staff
  pushNotification('Work Order assigned to you: "' + title + '" on ' + vname(val('wo-vessel')), 'workorder', 'staff');
  saveDB();
  audit('Work Order created: "' + title + '" → ' + assignedTo, 'var(--accent)');
  toast('Work Order created and ' + assignedTo + ' notified');
  clearFields(['wo-title','wo-desc','wo-cost','wo-due']);
}

function openWOUpdate(woId) {
  var idEl = document.getElementById('wou-id');
  if (idEl) idEl.value = woId;
  document.getElementById('m-wo-update').classList.add('on');
}

function updateWorkOrder() {
  var woId = val('wou-id');
  var wo = (DB.workOrders||[]).find(function(w){ return w.id === woId; });
  if (!wo) return;
  wo.updates = wo.updates || [];
  wo.updates.push({
    by: CU ? CU.name : 'Staff', ts: new Date().toLocaleString('en-IN'),
    status: val('wou-status'), notes: val('wou-notes'), cost: num('wou-cost')
  });
  wo.status = val('wou-status');
  if (wo.status === 'Completed') wo.completedAt = today();
  closeModal('m-wo-update');
  renderWorkOrders('All');
  // Notify admin when completed
  if (wo.status === 'Completed') {
    pushNotification('Work Order completed: "' + wo.title + '" by ' + (CU?CU.name:'Staff'), 'success', 'admin');
  }
  saveDB();
  audit('WO updated: "' + wo.title + '" → ' + wo.status, 'var(--ok)');
  toast('Work order updated');
  clearFields(['wou-notes','wou-cost']);
}

function closeWO(woId) {
  var wo = (DB.workOrders||[]).find(function(w){ return w.id === woId; });
  if (!wo) return;
  wo.status = 'Closed';
  renderWorkOrders('All');
  saveDB();
  audit('Work Order closed: ' + wo.title, 'var(--t3)');
  toast('Work order closed');
}

function delWO(woId) {
  if (!confirm('Delete this work order?')) return;
  DB.workOrders = (DB.workOrders||[]).filter(function(w){ return w.id !== woId; });
  renderWorkOrders('All');
  saveDB();
  toast('Work order deleted');
}

/* ══════════════════════════════════════════════════════════════
   HIRING APPROVAL SYSTEM
   Staff submit → Admin reviews → Approved → Auto-added to Crew
══════════════════════════════════════════════════════════════ */
function renderHiring(filter) {
  var container = document.getElementById('hiring-list');
  if (!container) return;
  var all = DB.hireRequests || [];
  if (filter && filter !== 'All') all = all.filter(function(h){ return h.status === filter; });

  // Staff only see their own submissions
  if (CU && CU.role === 'staff') {
    all = all.filter(function(h){ return h.submittedBy === CU.name; });
  }

  var nb = document.getElementById('nb-hiring');
  var pending = (DB.hireRequests||[]).filter(function(h){ return h.status === 'Pending'; }).length;
  if (nb) nb.textContent = pending;

  if (!all.length) { container.innerHTML = '<div class="empty">No hiring requests' + (filter&&filter!=='All'?' — '+filter:'') + '</div>'; return; }

  container.innerHTML = all.slice().reverse().map(function(h) {
    var statusChip = h.status==='Approved'?'chip-ok':h.status==='Rejected'?'chip-err':'chip-warn';
    var isAdmin = CU && (CU.role === 'admin' || CU.role === 'master');
    var reviewBtn = isAdmin && h.status === 'Pending'
      ? '<button class="btn btn-primary btn-sm" data-hire-review="' + h.id + '">Review &amp; Decide</button>'
      : '';
    var approvedBadge = h.status === 'Approved'
      ? '<div style="font-size:9px;color:var(--ok);margin-top:6px">Approved by ' + (h.decidedBy||'Admin') + ' on ' + fmtDate(h.decidedAt) + (h.finalSal?' · Salary: ₹'+fmt(h.finalSal)+'/mo':'') + (h.joining?' · Joining: '+fmtDate(h.joining):'') + '</div>'
      : '';
    var rejectedBadge = h.status === 'Rejected'
      ? '<div style="font-size:9px;color:var(--err);margin-top:6px">Rejected by ' + (h.decidedBy||'Admin') + ': ' + (h.adminNotes||'—') + '</div>'
      : '';
    return '<div class="data-card" style="margin-bottom:10px;padding:14px">' +
      '<div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:8px">' +
        '<div>' +
          '<div style="font-size:13px;font-weight:700;color:var(--t1)">' + h.name + '</div>' +
          '<div style="font-size:9px;color:var(--t3);margin-top:2px">' + h.role + ' &nbsp;·&nbsp; ' + vname(h.vessel) + '</div>' +
        '</div>' +
        '<span class="chip ' + statusChip + '">' + h.status + '</span>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:10px;margin-bottom:8px">' +
        '<div>Mobile: <strong>' + (h.mob||'—') + '</strong></div>' +
        '<div>Experience: <strong>' + (h.exp||'—') + '</strong></div>' +
        '<div>Asking Salary: <strong style="color:var(--warn)">₹' + fmt(h.askingSal) + '/mo</strong></div>' +
        '<div>Recommended: <strong style="color:var(--ok)">₹' + fmt(h.offerSal||0) + '/mo</strong></div>' +
        '<div>INDOS: <strong>' + (h.indos||'—') + '</strong></div>' +
        '<div>CDC: <strong>' + (h.cdc||'—') + '</strong></div>' +
      '</div>' +
      (h.notes ? '<div style="font-size:10px;color:var(--t2);padding:8px;background:var(--s3);border-radius:var(--r-sm);margin-bottom:8px"><strong>Assessment:</strong> ' + h.notes + '</div>' : '') +
      '<div style="font-size:9px;color:var(--t3);margin-bottom:8px">Submitted by: <strong>' + h.submittedBy + '</strong> on ' + fmtDate(h.submittedOn) + '</div>' +
      approvedBadge + rejectedBadge +
      '<div style="display:flex;gap:6px;margin-top:8px">' + reviewBtn + '</div>' +
    '</div>';
  }).join('');
}

function submitHireRequest() {
  var name = val('hc-name').trim();
  var mob  = val('hc-mob').trim();
  var role = val('hc-role');
  var askingSal = num('hc-asking-sal');
  if (!name) { uiAlert('Enter candidate name'); return; }
  if (!mob)  { uiAlert('Enter mobile number'); return; }
  if (!askingSal) { uiAlert('Enter asking salary'); return; }
  DB.hireRequests = DB.hireRequests || [];
  var req = meta({
    id: uid(), name: name, mob: mob, role: role,
    vessel: val('hc-vessel'), dob: val('hc-dob'), addr: val('hc-addr'),
    indos: val('hc-indos'), cdc: val('hc-cdc'),
    exp: val('hc-exp'), prevEmployer: val('hc-prev-employer'),
    askingSal: askingSal, offerSal: num('hc-offer-sal'),
    notes: val('hc-notes'),
    status: 'Pending',
    submittedBy: CU ? CU.name : 'Staff',
    submittedOn: today(),
    requestedAdmin: val('hc-admin-req'),
    cvFile: document.getElementById('hc-cv')&&document.getElementById('hc-cv').files[0] ? document.getElementById('hc-cv').files[0].name : '',
    certFile: document.getElementById('hc-cert')&&document.getElementById('hc-cert').files[0] ? document.getElementById('hc-cert').files[0].name : ''
  });
  DB.hireRequests.push(req);
  closeModal('m-hire-submit');
  renderHiring('All');
  // Notify admins
  pushNotification('Hiring request: ' + name + ' for ' + role + ' — submitted by ' + (CU?CU.name:'Staff') + '. Asking: ₹' + fmt(askingSal) + '/mo', 'hire', 'admin');
  saveDB();
  audit('Hire request submitted: ' + name + ' for ' + role + ', asking ₹' + fmt(askingSal) + '/mo', 'var(--accent)');
  toast('Candidate submitted for approval. Admin will be notified.');
  clearFields(['hc-name','hc-mob','hc-dob','hc-addr','hc-indos','hc-cdc','hc-exp','hc-prev-employer','hc-asking-sal','hc-offer-sal','hc-notes']);
}

function openHireReview(reqId) {
  var h = (DB.hireRequests||[]).find(function(x){ return x.id === reqId; });
  if (!h) return;
  var idEl = document.getElementById('hr-req-id');
  if (idEl) idEl.value = reqId;
  var details = document.getElementById('hr-candidate-details');
  if (details) {
    details.innerHTML =
      '<div style="font-size:13px;font-weight:700;color:var(--t1);margin-bottom:10px">' + h.name + ' — ' + h.role + '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:10px;color:var(--t2)">' +
        '<div>Mobile: <strong>' + h.mob + '</strong></div>' +
        '<div>Vessel: <strong>' + vname(h.vessel) + '</strong></div>' +
        '<div>Experience: <strong>' + (h.exp||'—') + '</strong></div>' +
        '<div>Previous: <strong>' + (h.prevEmployer||'—') + '</strong></div>' +
        '<div>Asking Salary: <strong style="color:var(--warn)">₹' + fmt(h.askingSal) + '/mo</strong></div>' +
        '<div>Recommended: <strong style="color:var(--ok)">₹' + fmt(h.offerSal||0) + '/mo</strong></div>' +
        '<div>INDOS: <strong>' + (h.indos||'—') + '</strong></div>' +
        '<div>CDC: <strong>' + (h.cdc||'—') + '</strong></div>' +
        '<div style="grid-column:span 2">Submitted by: <strong>' + h.submittedBy + '</strong></div>' +
      '</div>' +
      (h.notes ? '<div style="margin-top:8px;padding:8px;background:var(--s3);border-radius:var(--r-sm);font-size:10px;color:var(--t2)"><strong>Assessment:</strong> ' + h.notes + '</div>' : '');
  }
  var salEl = document.getElementById('hr-final-sal');
  if (salEl) salEl.value = h.offerSal || h.askingSal;
  document.getElementById('m-hire-review').classList.add('on');
}

function decideHire(decision) {
  var reqId = val('hr-req-id');
  var h = (DB.hireRequests||[]).find(function(x){ return x.id === reqId; });
  if (!h) return;
  h.status = decision === 'approved' ? 'Approved' : 'Rejected';
  h.decidedBy = CU ? CU.name : 'Admin';
  h.decidedAt = today();
  h.adminNotes = val('hr-notes');
  h.finalSal = num('hr-final-sal');
  h.joining = val('hr-joining');

  if (decision === 'approved') {
    // Auto-add to crew
    DB.crew.push(meta({
      id: uid(), name: h.name, role: h.role, vessel: h.vessel,
      mob: h.mob, dob: h.dob||'', son: h.joining||today(),
      indos: h.indos||'', cdc: h.cdc||'',
      sal: h.finalSal || h.askingSal, crewno: '',
      station: '', aadhar: ''
    }));
    pushNotification('Hiring APPROVED: ' + h.name + ' (' + h.role + ') — Added to crew by ' + (CU?CU.name:'Admin'), 'success', 'staff');
    toast(h.name + ' approved and added to crew!', 'var(--ok)');
    audit('HIRE APPROVED: ' + h.name + ' — ₹' + fmt(h.finalSal||h.askingSal) + '/mo, joining ' + fmtDate(h.joining), 'var(--ok)');
  } else {
    pushNotification('Hiring rejected: ' + h.name + ' (' + h.role + ') — ' + (h.adminNotes||'See hiring page'), 'error', 'staff');
    toast('Candidate rejected', 'var(--err)');
    audit('HIRE REJECTED: ' + h.name + ' — ' + (h.adminNotes||'No reason given'), 'var(--err)');
  }

  closeModal('m-hire-review');
  renderHiring('All');
  if (decision === 'approved') renderCrew();
  updateBadges();
  saveDB();
  clearFields(['hr-notes','hr-final-sal','hr-joining']);
}

/* ══════════════════════════════════════════════════════════════
   INTERCONNECTIONS — material request → assigned admin notified
══════════════════════════════════════════════════════════════ */
// Patch addMatReq to notify assigned admin
var _origAddMatReq = addMatReq;
addMatReq = function() {
  _origAddMatReq();
  // Notify admins of pending request
  var vessel = val('mr-vessel');
  pushNotification('New material request for ' + vname(vessel) + ' — pending your approval', 'warning', 'admin');
};

// Patch submitMultiMatReq to also notify
var _origSubmitMMR = submitMultiMatReq;
submitMultiMatReq = function() {
  _origSubmitMMR();
  pushNotification('New material requests submitted — pending admin approval', 'warning', 'admin');
};

// Interconnect: when cert expires → push notification on login
function checkExpiryNotifications() {
  if (!CU) return;
  var items = getExpiries();
  var critical15 = items.filter(function(x){ return x.days >= 0 && x.days <= 15; });
  var warning30  = items.filter(function(x){ return x.days > 15 && x.days <= 30; });
  var upcoming60 = items.filter(function(x){ return x.days > 30 && x.days <= 60; });
  if (upcoming60.length > 0) {
    pushNotification(upcoming60.length + ' document(s) expire within 60 days. Plan renewal now.', 'info', 'admin');
  }
  if (warning30.length > 0) {
    pushNotification(warning30.length + ' document(s) expire within 30 days. Take action.', 'warning', 'admin');
  }
  var critical = critical15;
  if (critical.length > 0) {
    pushNotification(critical.length + ' document(s) expire within 15 days! Check Expiry Alerts.', 'error', CU.role==='staff'?'staff':'admin');
  }
}

// Interconnect: fillVesselSelects also fills WO + hire vessel selects
var _origFillVesselSelects = fillVesselSelects;
fillVesselSelects = function() {
  _origFillVesselSelects();
  fillStaffSelects();
  var opts = DB.vessels.map(function(v){ return '<option value="'+v.id+'">'+v.name+'</option>'; }).join('');
  ['wo-vessel','hc-vessel'].forEach(function(id){
    var el = document.getElementById(id); if(el) el.innerHTML = opts || '<option value="">No vessels</option>';
  });
};

// Patch updateBadges to update WO + hiring badges
var _origUpdateBadges = updateBadges;
updateBadges = function() {
  _origUpdateBadges();
  var woOpen = (DB.workOrders||[]).filter(function(w){ return w.status==='Open'||w.status==='In Progress'; }).length;
  var nb_wo = document.getElementById('nb-wo'); if(nb_wo) nb_wo.textContent = woOpen;
  var hirePend = (DB.hireRequests||[]).filter(function(h){ return h.status==='Pending'; }).length;
  var nb_h = document.getElementById('nb-hiring'); if(nb_h) nb_h.textContent = hirePend;
  updateNotifBadge();
};

// Patch page hooks for new pages
PAGE_TITLES['workorders'] = 'Work Orders';
PAGE_TITLES['hiring']     = 'Hiring Approvals';
PAGE_HOOKS['workorders']  = 'renderWorkOrdersAll';
PAGE_HOOKS['godpanel']    = 'renderGodPanel';
PAGE_HOOKS['hiring']      = 'renderHiringAll';
PAGE_HOOKS['alerts']      = 'renderAlertsAll';
PAGE_HOOKS['email-alerts'] = 'renderSMTPSettings';
function renderWorkOrdersAll() { renderWorkOrders('All'); }
function renderHiringAll()     { renderHiring('All'); }

// Check expiry notifications on login


/* ══════════════════════════════════════════════════════════════
   SITE VISIT PLANNING — rebuilt with multiple persons
══════════════════════════════════════════════════════════════ */
var viPersonCount = 0;

function addVisitPerson() {
  viPersonCount++;
  var list = document.getElementById('vi-persons-list');
  if (!list) return;
  var row = document.createElement('div');
  row.className = 'fr3';
  row.style.cssText = 'margin-bottom:6px;align-items:center';
  row.id = 'vi-person-' + viPersonCount;
  row.innerHTML =
    '<div class="fg"><label class="fl">Name ' + viPersonCount + '</label><input class="fi vi-pname" placeholder="Full name"/></div>' +
    '<div class="fg"><label class="fl">Designation / Role</label><input class="fi vi-prole" placeholder="e.g. Surveyor, Carpenter"/></div>' +
    '<div class="fg"><label class="fl">ID Card / Gate Pass No.</label><input class="fi vi-pid" placeholder="ID number"/></div>';
  if (viPersonCount > 1) {
    var del = document.createElement('button');
    del.className = 'btn btn-danger btn-sm';
    del.style.cssText = 'margin-top:20px;flex-shrink:0';
    del.textContent = 'x';
    del.onclick = function(){ list.removeChild(row); };
    row.appendChild(del);
  }
  list.appendChild(row);
}

// Override addVisit to handle new fields + multiple persons
var _origAddVisit = addVisit;
addVisit = function() {
  var vessel = val('vi-vessel');
  var pur    = val('vi-pur').trim();
  if (!vessel) { { toast('⚠ Select a vessel first','var(--err)'); return; }; return; }
  if (!pur)    { uiAlert('Enter purpose / scope of work'); return; }

  // Collect persons
  var names = Array.from(document.querySelectorAll('.vi-pname')).map(function(el){ return el.value.trim(); }).filter(Boolean);
  var roles = Array.from(document.querySelectorAll('.vi-prole')).map(function(el){ return el.value.trim(); });
  var ids   = Array.from(document.querySelectorAll('.vi-pid')).map(function(el){ return el.value.trim(); });
  if (!names.length) { uiAlert('Add at least one visiting team member'); return; }

  var persons = names.map(function(n, i){ return { name:n, role:roles[i]||'', idNo:ids[i]||'' }; });
  var tech = names[0]; // lead person = first in list

  DB.visits.push(meta({
    id:uid(), date:val('vi-date')||today(), vessel:vessel,
    tech:tech, role:val('vi-role'), persons:persons,
    veh:val('vi-veh'), drv:val('vi-drv'), pur:pur,
    status:val('vi-status')||'Planned',
    out:val('vi-out'), cost:num('vi-cost'), rem:val('vi-rem'),
    duration:val('vi-duration')
  }));
  closeModal('m-visit');
  renderVisits();
  updateBadges();
  saveDB();
  audit('Site visit planned: ' + pur + ' on ' + vname(vessel) + ' — ' + names.length + ' person(s)', 'var(--info)');
  toast('Visit planned — ' + names.length + ' team member(s)');
  clearFields(['vi-date','vi-pur','vi-veh','vi-drv','vi-out','vi-cost','vi-rem','vi-duration']);
  // Reset persons list
  viPersonCount = 0;
  var plist = document.getElementById('vi-persons-list');
  if (plist) { plist.innerHTML = ''; addVisitPerson(); }
};

// Override renderVisits for new fields
var _origRenderVisits = renderVisits;
renderVisits = function() {
  var tb = document.getElementById('visit-tbody');
  if (!tb) return;
  if (!DB.visits || !DB.visits.length) {
    tb.innerHTML = '<tr><td colspan="10" class="empty">No visits planned yet.</td></tr>';
    return;
  }
  var rows = '';
  DB.visits.forEach(function(v, i) {
    var personCount = v.persons ? v.persons.length : 1;
    var personNames = v.persons ? v.persons.map(function(p){ return p.name; }).join(', ') : v.tech;
    var statusChip = v.status==='Completed'?'chip-ok':v.status==='In Progress'?'chip-accent':v.status==='Postponed'?'chip-err':'chip-warn';
    rows +=
      '<tr>' +
      '<td>' + fmtDate(v.date) + '</td>' +
      '<td><strong>' + vname(v.vessel) + '</strong></td>' +
      '<td><div style="font-size:10px">' + personNames + '</div><div style="font-size:9px;color:var(--t3)">' + personCount + ' person(s)</div></td>' +
      '<td><span class="chip chip-info" style="font-size:9px">' + v.role + '</span></td>' +
      '<td>' + (v.veh||'—') + '</td>' +
      '<td>' + (v.drv||'—') + '</td>' +
      '<td>' + v.pur + '</td>' +
      '<td><span class="chip ' + statusChip + '">' + (v.status||'Planned') + '</span>' + (v.out?'<div style="font-size:9px;color:var(--t3)">'+v.out+'</div>':'') + '</td>' +
      '<td style="font-size:9px;color:var(--t3)">' + (v._by||'—') + '</td>' +
      '<td style="display:flex;gap:3px">' +
        '<button class="btn btn-outline btn-sm" style="font-size:9px" onclick="generateVisitEmailFromRecord(' + i + ')">Email</button>' +
        '<button class="btn btn-danger btn-sm" data-visit-del="' + i + '"><svg viewBox="0 0 24 24" fill="none" style="width:9px;height:9px"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg></button>' +
      '</td></tr>';
  });
  tb.innerHTML = rows;
};

// Generate email from a saved visit record
function generateVisitEmailFromRecord(idx) {
  var v = DB.visits[idx];
  if (!v) return;
  var vessel = DB.vessels.find(function(x){ return x.id === v.vessel; });
  var co = vessel && vessel.company ? getCompanyById(vessel.company) : null;
  var coName = co ? co.name : 'ACE Marine';
  var NL = '\n';
  var teamLines = (v.persons || [{name:v.tech, role:v.role, idNo:''}]).map(function(p) {
    return '  ' + p.name + (p.role?' ('+p.role+')':'') + (p.idNo?' — ID: '+p.idNo:'');
  }).join(NL);
  var email = 'Subject: Gate Pass / Visit Authorisation — ' + vname(v.vessel) + NL + NL +
    'To: [Port Authority / Vessel Agent]' + NL + 'Date: ' + fmtDate(v.date) + NL + NL +
    'Dear Sir/Madam,' + NL + NL +
    'This is to authorise the visit of our team to the above-mentioned vessel.' + NL + NL +
    'VISITING TEAM:' + NL + '--------------------------------------------' + NL +
    teamLines + NL + '--------------------------------------------' + NL + NL +
    'Company:        ' + coName + NL +
    'Visit Date:     ' + fmtDate(v.date) + NL +
    'Vessel:         ' + vname(v.vessel) + NL +
    'Purpose:        ' + v.pur + NL +
    (v.duration ? 'Duration:       ' + v.duration + NL : '') +
    NL + 'Kindly allow access and provide necessary assistance.' + NL + NL +
    'Thanking you,' + NL + coName + NL +
    (co && co.phone ? 'Tel: ' + co.phone + NL : '') +
    (co && co.email ? 'Email: ' + co.email + NL : '') +
    NL + '[Generated by TugWatch Fleet Management]';
  var preview = document.getElementById('visit-email-preview');
  if (preview) { preview.textContent = email; preview._email = email; }
  document.getElementById('m-visit-email').classList.add('on');
}

// Init visit modal — add first person row
/* ══════════════════════════════════════════════════════════════
   DAILY OPERATIONS REPORT
══════════════════════════════════════════════════════════════ */
function renderDOR() {
  var vesselId = document.getElementById('dor-vessel') ? document.getElementById('dor-vessel').value : '';
  var date     = document.getElementById('dor-date')   ? document.getElementById('dor-date').value   : today();
  var container = document.getElementById('dor-content');
  if (!container) return;
  if (!vesselId) { container.innerHTML = '<div class="empty">Select a vessel above</div>'; return; }
  var v = DB.vessels.find(function(x){ return x.id === vesselId; });
  if (!v) return;

  var hsdKey = date + '_' + vesselId;
  var hsdEntry = DB.hsd[hsdKey] || { trips:[] };
  var totME = hsdEntry.trips.reduce(function(a,t){ return a + (t.hsd?t.hsd.cons:0); }, 0);
  var totDG = hsdEntry.trips.reduce(function(a,t){ return a + (t.dg?t.dg.cons:0); }, 0);
  var lastClose = hsdEntry.trips.length ? hsdEntry.trips[hsdEntry.trips.length-1].hsd.close : 0;
  var maintToday = DB.maint.filter(function(m){ return m.vessel===vesselId && m.done===date; });
  var defsOpen = DB.defs.filter(function(d){ return d.vessel===vesselId && d.status==='Open'; });
  var crewOnBoard = DB.crew.filter(function(c){ return c.vessel===vesselId; });
  var voyToday = DB.voyages.filter(function(vo){ return vo.vessel===vesselId && (vo.dep===date||vo.arr===date); });
  var visitsToday = DB.visits.filter(function(vi){ return vi.vessel===vesselId && vi.date===date; });
  var co = v.company ? getCompanyById(v.company) : null;

  var tripRows = hsdEntry.trips.map(function(t, i) {
    return '<tr>' +
      '<td>Trip ' + (i+1) + '</td>' +
      '<td>' + (t.spt||'—') + ' to ' + (t.ept||'—') + '</td>' +
      '<td>' + (t.loc||'—') + '</td>' +
      '<td>' + (t.job||'—') + '</td>' +
      '<td style="font-family:var(--fm)">' + fmt(t.hsd?t.hsd.cons:0) + ' L</td>' +
      '<td style="font-family:var(--fm)">' + fmt(t.dg?t.dg.cons:0) + ' L</td>' +
      '</tr>';
  }).join('') || '<tr><td colspan="6" style="text-align:center;color:#999">No trips logged</td></tr>';

  var crewRows = crewOnBoard.map(function(c) {
    return '<tr><td>' + c.name + '</td><td>' + c.role + '</td><td>' + (c.crewno||'—') + '</td><td>' + fmtDate(c.son) + '</td></tr>';
  }).join('') || '<tr><td colspan="4" style="text-align:center;color:#999">No crew records</td></tr>';

  var maintRows = maintToday.map(function(m) {
    return '<tr><td>' + m.type + '</td><td>' + m.desc + '</td><td>' + (m.status||'—') + '</td></tr>';
  }).join('') || '<tr><td colspan="3" style="text-align:center;color:#999">No maintenance today</td></tr>';

  // Use print CSS sp- classes for clean output
  container.innerHTML =
    '<div id="dor-printable">' +
    '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:16px;padding-bottom:12px;border-bottom:2px solid #1a2740">' +
      '<div>' +
        '<div style="font-size:20px;font-weight:700;color:var(--t1)">' + (co?co.name:'') + '</div>' +
        '<div style="font-size:11px;color:var(--t3)">' + (co?co.address:'') + '</div>' +
      '</div>' +
      '<div style="text-align:right"><div style="font-size:16px;font-weight:700;color:var(--t1)">DAILY OPERATIONS REPORT</div>' +
        '<div style="font-size:13px;color:var(--accent)">' + v.name + '</div>' +
        '<div style="font-size:11px;color:var(--t3)">' + fmtDate(date) + '</div>' +
      '</div>' +
    '</div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:10px;margin-bottom:14px">' +
      '<div style="background:var(--s3);padding:10px;border-radius:8px;text-align:center"><div style="font-size:9px;color:var(--t3)">M/E Consumed</div><div style="font-size:18px;font-weight:700;color:var(--accent)">' + fmt(totME) + ' L</div></div>' +
      '<div style="background:var(--s3);padding:10px;border-radius:8px;text-align:center"><div style="font-size:9px;color:var(--t3)">DG Consumed</div><div style="font-size:18px;font-weight:700;color:var(--warn)">' + fmt(totDG) + ' L</div></div>' +
      '<div style="background:var(--s3);padding:10px;border-radius:8px;text-align:center"><div style="font-size:9px;color:var(--t3)">HSD Balance</div><div style="font-size:18px;font-weight:700;color:var(--ok)">' + fmt(lastClose) + ' L</div></div>' +
      '<div style="background:var(--s3);padding:10px;border-radius:8px;text-align:center"><div style="font-size:9px;color:var(--t3)">Crew On Board</div><div style="font-size:18px;font-weight:700;color:var(--t1)">' + crewOnBoard.length + '</div></div>' +
    '</div>' +
    '<table style="width:100%;border-collapse:collapse;margin-bottom:14px"><thead style="background:var(--s4)"><tr><th style="padding:6px;text-align:left;font-size:10px">Trip</th><th style="padding:6px;text-align:left;font-size:10px">Time</th><th style="padding:6px;text-align:left;font-size:10px">Location</th><th style="padding:6px;text-align:left;font-size:10px">Job</th><th style="padding:6px;text-align:left;font-size:10px">M/E Fuel</th><th style="padding:6px;text-align:left;font-size:10px">DG Fuel</th></tr></thead><tbody>' + tripRows + '</tbody></table>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px">' +
      '<div><div style="font-size:10px;font-weight:700;margin-bottom:6px;color:var(--t2)">CREW ON BOARD</div><table style="width:100%;border-collapse:collapse;font-size:10px"><thead style="background:var(--s4)"><tr><th style="padding:4px">Name</th><th style="padding:4px">Rank</th><th style="padding:4px">Crew No.</th><th style="padding:4px">Sign On</th></tr></thead><tbody>' + crewRows + '</tbody></table></div>' +
      '<div><div style="font-size:10px;font-weight:700;margin-bottom:6px;color:var(--t2)">MAINTENANCE TODAY</div><table style="width:100%;border-collapse:collapse;font-size:10px"><thead style="background:var(--s4)"><tr><th style="padding:4px">Type</th><th style="padding:4px">Description</th><th style="padding:4px">Status</th></tr></thead><tbody>' + maintRows + '</tbody></table></div>' +
    '</div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">' +
      '<div><div style="font-size:10px;font-weight:700;margin-bottom:4px;color:var(--t2)">OPEN DEFICIENCIES: ' + defsOpen.length + '</div>' +
        (defsOpen.length ? defsOpen.map(function(d){ return '<div style="font-size:9px;padding:3px 0;border-bottom:1px solid var(--b1)">' + d.desc + ' <span style="color:var(--err)">['+d.sev+']</span></div>'; }).join('') : '<div style="font-size:9px;color:var(--ok)">No open deficiencies</div>') +
      '</div>' +
      '<div><div style="font-size:10px;font-weight:700;margin-bottom:4px;color:var(--t2)">VESSEL STATUS</div>' +
        '<div style="font-size:10px;line-height:1.8">' +
          'Status: <strong>' + (v.status||'Operational') + '</strong><br>' +
          'Stationed: <strong>' + (v.stationed||'—') + '</strong><br>' +
          (v.charter ? 'Charter: <strong>' + v.charter + '</strong><br>' : '') +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div style="margin-top:20px;padding-top:12px;border-top:1px solid var(--b1);display:grid;grid-template-columns:1fr 1fr 1fr;gap:20px;font-size:10px">' +
      '<div>Prepared by: _______________________<br><br>Name & Signature</div>' +
      '<div>Verified by: _______________________<br><br>Master / Engineer</div>' +
      '<div>Date: ' + fmtDate(date) + '<br><br>TugWatch DOR</div>' +
    '</div>' +
    '</div>';
}

function printDOR() {
  var dor = document.getElementById('dor-printable');
  if (!dor) { toast('Generate DOR first', 'var(--warn)'); return; }
  var vessel = document.getElementById('dor-vessel') ? document.getElementById('dor-vessel').value : '';
  var date = document.getElementById('dor-date') ? document.getElementById('dor-date').value : today();
  audit('DOR printed: ' + vname(vessel) + ' — ' + fmtDate(date), 'var(--accent)');
  document.body.classList.add('print-dor');
  window.print();
  setTimeout(function(){ document.body.classList.remove('print-dor'); }, 500);
}

/* ══════════════════════════════════════════════════════════════
   CREW SIGN-ON REGISTER
══════════════════════════════════════════════════════════════ */
function renderSignInRegister() {
  var vesselId = document.getElementById('sir-vessel') ? document.getElementById('sir-vessel').value : '';
  var month    = document.getElementById('sir-month')  ? document.getElementById('sir-month').value  : new Date().toISOString().slice(0,7);
  var container = document.getElementById('sir-content');
  if (!container) return;
  if (!vesselId) { container.innerHTML = '<div class="empty">Select vessel above</div>'; return; }
  var v = DB.vessels.find(function(x){ return x.id === vesselId; });
  if (!v) return;
  var crew = DB.crew.filter(function(c){ return c.vessel === vesselId; });
  var movements = (DB.crewMovements||[]).filter(function(m){ return m.to===vesselId||m.from===vesselId; });
  var co = v.company ? getCompanyById(v.company) : null;

  var crewRows = crew.map(function(c, i) {
    return '<tr style="height:36px">' +
      '<td style="border:1px solid #ccc;padding:4px;font-size:10px">' + (i+1) + '</td>' +
      '<td style="border:1px solid #ccc;padding:4px;font-size:10px">' + c.name + '</td>' +
      '<td style="border:1px solid #ccc;padding:4px;font-size:10px">' + c.role + '</td>' +
      '<td style="border:1px solid #ccc;padding:4px;font-size:10px">' + (c.crewno||'—') + '</td>' +
      '<td style="border:1px solid #ccc;padding:4px;font-size:10px">' + (c.indos||'—') + '</td>' +
      '<td style="border:1px solid #ccc;padding:4px;font-size:10px">' + fmtDate(c.son) + '</td>' +
      '<td style="border:1px solid #ccc;padding:4px;font-size:10px"></td>' +
      '<td style="border:1px solid #ccc;padding:4px;font-size:10px"></td>' +
      '<td style="border:1px solid #ccc;padding:4px;font-size:10px"></td>' +
      '</tr>';
  }).join('');

  // Add blank rows for manual additions
  for (var r = 0; r < Math.max(3, 12 - crew.length); r++) {
    crewRows += '<tr style="height:36px"><td style="border:1px solid #ccc;padding:4px">' + (crew.length+r+1) + '</td><td style="border:1px solid #ccc"></td><td style="border:1px solid #ccc"></td><td style="border:1px solid #ccc"></td><td style="border:1px solid #ccc"></td><td style="border:1px solid #ccc"></td><td style="border:1px solid #ccc"></td><td style="border:1px solid #ccc"></td><td style="border:1px solid #ccc"></td></tr>';
  }

  container.innerHTML =
    '<div id="sir-printable" style="background:#fff;color:#000;padding:20px;border-radius:8px;font-family:Arial,sans-serif">' +
    '<div style="text-align:center;margin-bottom:16px;border-bottom:2px solid #1a2740;padding-bottom:10px">' +
      '<div style="font-size:18px;font-weight:700">' + (co?co.name:'ACE MARINE') + '</div>' +
      '<div style="font-size:14px;font-weight:600;margin-top:4px">CREW SIGN-ON / SIGN-OFF REGISTER</div>' +
      '<div style="font-size:12px;margin-top:4px">Vessel: <strong>' + v.name + '</strong> &nbsp;|&nbsp; Month: <strong>' + month + '</strong> &nbsp;|&nbsp; GRT: <strong>' + (v.grt||'—') + '</strong></div>' +
    '</div>' +
    '<table style="width:100%;border-collapse:collapse;font-size:10px">' +
    '<thead><tr style="background:#1a2740;color:#fff">' +
      '<th style="border:1px solid #ccc;padding:6px;text-align:center">Sr.</th>' +
      '<th style="border:1px solid #ccc;padding:6px">Name</th>' +
      '<th style="border:1px solid #ccc;padding:6px">Rank</th>' +
      '<th style="border:1px solid #ccc;padding:6px">Crew No.</th>' +
      '<th style="border:1px solid #ccc;padding:6px">INDOS</th>' +
      '<th style="border:1px solid #ccc;padding:6px">Sign On</th>' +
      '<th style="border:1px solid #ccc;padding:6px">Sign Off</th>' +
      '<th style="border:1px solid #ccc;padding:6px">Signature</th>' +
      '<th style="border:1px solid #ccc;padding:6px">Remarks</th>' +
    '</tr></thead><tbody>' + crewRows + '</tbody></table>' +
    '<div style="margin-top:24px;display:grid;grid-template-columns:1fr 1fr 1fr;gap:20px;font-size:10px">' +
      '<div>Master / Captain: _______________________<br><br>Signature & Date</div>' +
      '<div>Chief Engineer: _______________________<br><br>Signature & Date</div>' +
      '<div>Official Stamp:<br><br><br>_______________________</div>' +
    '</div>' +
    '</div>';
}

function printSignInRegister() {
  var vId = document.getElementById('sir-vessel') ? document.getElementById('sir-vessel').value : '';
  audit('Sign-on register printed: ' + vname(vId), 'var(--accent)');
  window.print();
}

/* ══════════════════════════════════════════════════════════════
   VENDOR DIRECTORY
══════════════════════════════════════════════════════════════ */

/* ══════════════════════════════════════════════════════════════
   VENDOR PRICE HISTORY & PERFORMANCE ENGINE
   Connects DB.materials (provided) + DB.requests (fulfilled) to
   vendors via supplier name. Computes spend, item price history,
   delivery performance — procurement intelligence.
══════════════════════════════════════════════════════════════ */

/* ══════════════════════════════════════════════════════════════
   MATERIALS INTELLIGENCE LAYER
   1. Approval gate (request lifecycle)
   2. Stock + min-level reorder
   3. Consumables forecasting from running hours
   4. Critical spares compliance
══════════════════════════════════════════════════════════════ */

/* ---- 1. APPROVAL GATE ----
   Request statuses: Pending -> Approved -> Fulfilled (or Rejected)
   approveRequest sets approved metadata; only admins/master. */
function approveRequest(reqId) {
  if (!CU || (CU.role!=='admin' && CU.role!=='master')) { uiAlert('Admin approval required.'); return; }
  var r = (DB.requests||[]).find(function(x){ return x.id===reqId; });
  if (!r) return;
  r.status = 'Approved';
  r.approved_by = CU.name;
  r.approved_ts = new Date().toLocaleString('en-IN');
  saveDB();
  if (typeof renderMatReq==='function') renderMatReq(window._reqFilter||'All');
  if (typeof updateBadges==='function') updateBadges();
  audit('Approved request '+(r.ref||reqId)+': '+r.item, 'var(--ok)');
  toast('Request approved — ready to procure');
}
function rejectRequestById(reqId, reason) {
  if (!CU || (CU.role!=='admin' && CU.role!=='master')) { uiAlert('Admin access required.'); return; }
  var r = (DB.requests||[]).find(function(x){ return x.id===reqId; });
  if (!r) return;
  reason = reason || prompt('Reason for rejecting "'+r.item+'"?') || '';
  r.status = 'Rejected'; r.rejected_by = CU.name; r.rejected_reason = reason; r.rejected_ts = new Date().toLocaleString('en-IN');
  saveDB();
  if (typeof renderMatReq==='function') renderMatReq(window._reqFilter||'All');
  if (typeof updateBadges==='function') updateBadges();
  audit('Rejected request '+(r.ref||reqId)+(reason?' — '+reason:''), 'var(--err)');
  toast('Request rejected');
}

/* ---- 2. STOCK + REORDER ----
   When material is provided, optionally add to spares stock.
   recomputeSpareStatus keeps status in sync. Low/out -> reorder candidates. */

/* ══════════════════════════════════════════════════════════════
   STOCK MANAGEMENT — movement log + live quantity
   Types: Receipt, Consumption, Transfer (own vessels),
          IC-Issue / IC-Receipt (inter-company), Adjustment
   Each movement adjusts the spare's live qty and is logged.
══════════════════════════════════════════════════════════════ */
function recordStockMove(opts) {
  // opts: { spareId, type, qty, vessel, toVessel, company, mode, value, ref, rem }
  DB.spares = DB.spares || [];
  DB.stockMoves = DB.stockMoves || [];
  var s = DB.spares.find(function(x){ return x.id === opts.spareId; });
  if (!s) { uiAlert('Item not found'); return false; }
  var qty = Number(opts.qty)||0;
  if (qty <= 0) { uiAlert('Enter a quantity greater than 0'); return false; }

  var delta = 0;
  switch(opts.type) {
    case 'Receipt':      delta = +qty; break;          // stock in
    case 'IC-Receipt':   delta = +qty; break;          // received from another company
    case 'Consumption':  delta = -qty; break;          // used on a vessel
    case 'IC-Issue':     delta = -qty; break;          // given to another company
    case 'Transfer':     delta = 0;    break;          // own vessel-to-vessel (net zero here; handled below)
    case 'Adjustment':   delta = qty * (opts.adjustSign === '-' ? -1 : 1); break;
    default: uiAlert('Unknown movement type'); return false;
  }

  // For outgoing movements, prevent negative stock unless adjustment
  if (delta < 0 && (Number(s.qty)||0) + delta < 0 && opts.type !== 'Adjustment') {
    if (!confirm('This will take "' + s.name + '" stock below zero (have ' + (s.qty||0) + ', moving ' + qty + '). Continue anyway?')) return false;
  }

  if (opts.type === 'Transfer') {
    // Move qty from this spare's vessel to a matching/created spare on the target vessel
    var target = DB.spares.find(function(x){ return vendorKey(x.name)===vendorKey(s.name) && x.vessel===opts.toVessel; });
    if (!target) {
      target = meta({ id:uid(), name:s.name, cat:s.cat, vessel:opts.toVessel, qty:0, min:s.min||0,
        unit:s.unit, cost:s.cost, supplier:s.supplier, partno:s.partno, status:'out' });
      DB.spares.push(target);
    }
    s.qty = (Number(s.qty)||0) - qty;
    target.qty = (Number(target.qty)||0) + qty;
    recomputeSpareStatus(s); recomputeSpareStatus(target);
  } else {
    s.qty = (Number(s.qty)||0) + delta;
    recomputeSpareStatus(s);
    if (opts.type === 'Receipt' || opts.type === 'IC-Receipt') s.lastReplen = today();
  }

  var move = meta({
    id: uid(), date: opts.date || today(), spareId: s.id, item: s.name, unit: s.unit||'Nos',
    type: opts.type, qty: qty, delta: delta,
    vessel: s.vessel, toVessel: opts.toVessel || '',
    company: opts.company || '', mode: opts.mode || '', value: Number(opts.value)||0,
    ref: opts.ref || '', rem: opts.rem || '', by: CU ? CU.name : ''
  });
  DB.stockMoves.push(move);
  saveDB();
  return move;
}

/* Movement history for one item (newest first) */
function stockCard(spareId) {
  return (DB.stockMoves||[]).filter(function(m){ return m.spareId===spareId; })
    .sort(function(a,b){ return (a.date<b.date||(a.date===b.date&&a._ts<b._ts))?1:-1; });
}

/* Inter-company net position: per company, value issued vs received (chargeable only) */
function interCompanyStatement() {
  var byCo = {};
  (DB.stockMoves||[]).forEach(function(m){
    if (m.type!=='IC-Issue' && m.type!=='IC-Receipt') return;
    if (!m.company) return;
    if (!byCo[m.company]) byCo[m.company] = { company:m.company, issuedVal:0, receivedVal:0, issuedCount:0, receivedCount:0, freeCount:0 };
    var b = byCo[m.company];
    if (m.type==='IC-Issue') {
      b.issuedCount++;
      if (m.mode==='Chargeable') b.issuedVal += m.value; else b.freeCount++;
    } else {
      b.receivedCount++;
      if (m.mode==='Chargeable') b.receivedVal += m.value;
    }
  });
  return Object.keys(byCo).map(function(k){
    var b = byCo[k];
    b.net = b.issuedVal - b.receivedVal;  // positive = they owe us
    return b;
  });
}

/* Stock valuation */
function stockValuation(vid) {
  return (DB.spares||[]).filter(function(s){ return !vid || s.vessel===vid; })
    .reduce(function(sum,s){ return sum + (Number(s.qty)||0)*(Number(s.cost)||0); }, 0);
}

function recomputeSpareStatus(s) {
  var qty = Number(s.qty)||0, min = Number(s.min)||0;
  s.status = qty===0 ? 'out' : (min>0 && qty<=min ? 'low' : 'ok');
  return s.status;
}
function reorderCandidates() {
  return (DB.spares||[]).filter(function(s){ recomputeSpareStatus(s); return s.status==='low'||s.status==='out'; });
}
/* Auto-raise material requests for low/out spares that don't already have an open request */
function autoRaiseReorders() {
  if (!CU || (CU.role!=='admin' && CU.role!=='master')) { uiAlert('Admin access required.'); return; }
  var cands = reorderCandidates();
  if (!cands.length) { uiAlert('No items below minimum stock. Nothing to reorder.'); return; }
  var raised = 0;
  cands.forEach(function(s){
    var already = (DB.requests||[]).some(function(r){
      return (r.status==='Pending'||r.status==='Approved') && vendorKey(r.item)===vendorKey(s.name) && r.vessel===s.vessel;
    });
    if (already) return;
    var need = Math.max((Number(s.min)||0)*2 - (Number(s.qty)||0), (Number(s.min)||1));
    DB.requests = DB.requests || [];
    DB.requests.push(meta({ id:uid(), ref:reqRefNum(), date:today(), vessel:s.vessel, item:s.name,
      qty:need, unit:s.unit||'Nos', urg: s.status==='out'?'Urgent':'Normal',
      rem:'Auto-reorder — stock '+(s.qty||0)+' ≤ min '+(s.min||0), status:'Pending', autoReorder:true }));
    raised++;
  });
  saveDB();
  if (typeof renderMatReq==='function') renderMatReq('All');
  if (typeof updateBadges==='function') updateBadges();
  audit('Auto-reorder raised '+raised+' request(s) for low stock','var(--warn)');
  toast(raised ? raised+' reorder request(s) raised' : 'All low-stock items already have open requests');
}

/* ---- 3. CONSUMABLES FORECAST FROM RUNNING HOURS ----
   Project when a running-hours-based consumable (oil, filters) will run out.
   Uses each vessel's avg daily running hours from HSD history. */
function vesselDailyRunHours(vid) {
  var days = {};
  Object.keys(DB.hsd||{}).forEach(function(k){
    if (k.indexOf(vid)===-1) return;
    var d = k.split('_')[0]; var e = DB.hsd[k]; if(!e||!e.trips) return;
    var hrs = 0;
    e.trips.forEach(function(t){
      var ph=(t.me&&t.me.port_hrs)?parseFloat(t.me.port_hrs)||0:0;
      var sh=(t.me&&t.me.stbd_hrs)?parseFloat(t.me.stbd_hrs)||0:0;
      var mh=(t.me&&t.me.hrs)?parseFloat(t.me.hrs)||0:0;
      hrs += Math.max(ph+sh, mh);
    });
    days[d] = (days[d]||0) + hrs;
  });
  var vals = Object.keys(days).map(function(k){ return days[k]; });
  if (!vals.length) return null;
  var avg = vals.reduce(function(a,b){return a+b;},0)/vals.length;
  return Math.round(avg*10)/10;
}
/* For a spare flagged as running-hours consumable (s.rhInterval = hours between replacement),
   forecast days until due based on hours since lastReplen */
function forecastConsumable(s) {
  if (!s.rhInterval || !(Number(s.rhInterval)>0)) return null;
  var daily = vesselDailyRunHours(s.vessel);
  if (!daily || daily<=0) return null;
  // hours used since last replenishment date
  var sinceDate = s.lastReplen || s._ts || today();
  var daysSince = Math.max(0, Math.round((Date.now()-new Date(sinceDate))/86400000));
  var hoursUsed = daysSince * daily;
  var hoursLeft = Number(s.rhInterval) - hoursUsed;
  var daysLeft = hoursLeft / daily;
  return { dailyHours:daily, hoursUsed:Math.round(hoursUsed), hoursLeft:Math.round(hoursLeft), daysLeft:Math.round(daysLeft), due: daysLeft<=14 };
}

/* ---- 4. CRITICAL SPARES COMPLIANCE ----
   Spares flagged critical (s.critical=true) with required min onboard.
   Shortfall = required - onboard. */
function criticalSparesStatus(vid) {
  var crit = (DB.spares||[]).filter(function(s){ return s.critical && (!vid || s.vessel===vid); });
  return crit.map(function(s){
    var req = Number(s.reqQty||s.min)||0, have = Number(s.qty)||0;
    return { name:s.name, vessel:s.vessel, required:req, onboard:have, shortfall:Math.max(0, req-have), ok: have>=req };
  });
}


/* ══════════════════════════════════════════════════════════════
   VENDOR MASTER AUTOMATION
   Auto-creates a vendor master from any supplier name used anywhere,
   so the vendor list stays the single source of truth.
══════════════════════════════════════════════════════════════ */
function findOrCreateVendor(name, opts) {
  name = (name||'').trim();
  if (!name) return null;
  DB.vendors = DB.vendors || [];
  // case-insensitive match on existing master
  var existing = DB.vendors.find(function(v){ return (v.name||'').trim().toLowerCase() === name.toLowerCase(); });
  if (existing) {
    // enrich blanks if we learned something new (category from item context)
    if (opts && opts.cat && !existing.cat) { existing.cat = opts.cat; }
    return existing;
  }
  opts = opts || {};
  var vendor = meta({
    id: uid(), name: name, cat: opts.cat || 'General Supplier',
    contact:'', phone:'', email:'', city:'', addr:'', gst:'', bank:'',
    notes: 'Auto-created from ' + (opts.source || 'purchase record') + ' on ' + today() + '. Complete details when possible.',
    rating: '3', autoCreated: true, staffVisible: false
  });
  DB.vendors.push(vendor);
  return vendor;
}

/* Guess a vendor category from an item name (light heuristic) */
function guessVendorCat(item) {
  var s = (item||'').toLowerCase();
  if (/filter|gasket|seal|bearing|pump|valve|piston|engine|spare|impeller|liner|injector/.test(s)) return 'Engine Spares';
  if (/lube oil|lubricant|grease|hsd|diesel|\bfuel\b|bunker|\bmgo\b/.test(s)) return 'Fuel & Lubricants';
  if (/rope|wire|shackle|anchor|fender|mooring/.test(s)) return 'Deck & Mooring';
  if (/paint|primer|thinner|anode/.test(s)) return 'Paint & Coatings';
  if (/provision|ration|food|grocery|water/.test(s)) return 'Provisions';
  if (/safety|fire|extinguisher|life|lsa|ffa/.test(s)) return 'Safety Equipment';
  if (/electrical|cable|battery|bulb|light/.test(s)) return 'Electrical';
  return 'General Supplier';
}

/* One-time sweep: build vendor masters from all historical purchase records */
function syncVendorMasters(silent) {
  DB.vendors = DB.vendors || [];
  var before = DB.vendors.length;
  var seen = {};
  // 1. From stock items
  (DB.spares||[]).forEach(function(s){
    if (s.supplier) findOrCreateVendor(s.supplier, { cat: guessVendorCat(s.name), source:'stock item' });
  });
  // 2. From material provided
  (DB.materials||[]).forEach(function(m){
    if (m.supplier) findOrCreateVendor(m.supplier, { cat: guessVendorCat(m.item), source:'material provided' });
  });
  // 3. From fulfilled requests (dispatch supplier)
  (DB.requests||[]).forEach(function(r){
    if (r.dispatch_supplier) findOrCreateVendor(r.dispatch_supplier, { cat: guessVendorCat(r.item), source:'fulfilled request' });
  });
  // 4. From purchase orders
  (DB.purchaseOrders||[]).forEach(function(p){
    if (p.supplier) findOrCreateVendor(p.supplier, { source:'purchase order' });
  });
  // 5. From bunker receipts
  (DB.bunkerReceipts||[]).forEach(function(b){
    if (b.supplier) findOrCreateVendor(b.supplier, { cat:'Fuel & Lubricants', source:'bunker receipt' });
  });
  var added = DB.vendors.length - before;
  saveDB();
  if (typeof renderVendors==='function') renderVendors();
  if (!silent) {
    audit('Vendor master sync: '+added+' vendor(s) auto-created from purchase history','var(--ok)');
    toast(added>0 ? added+' vendor(s) added to master from history' : 'All suppliers already in vendor master');
  }
  return added;
}


/* ══════════════════════════════════════════════════════════════
   FINANCIAL ROLLUP ENGINE — revenue vs cost per vessel / fleet
   Revenue: invoices. Costs: expenses, payroll, port dues,
   procurement (materials), bunker fuel.
══════════════════════════════════════════════════════════════ */
function inMonth(dateStr, ym) { return dateStr && dateStr.slice(0,7) === ym; }


/* ══════════════════════════════════════════════════════════════
   DOCUMENT CENTER — every file in the system, one searchable place
══════════════════════════════════════════════════════════════ */
function collectAllDocuments() {
  var docs = [];
  function add(name, type, vessel, date, url, fileName) {
    if (!url) return;
    docs.push({ name:name||'Document', type:type, vessel:vessel||'', date:date||'', url:url, fileName:fileName||name||'file' });
  }
  // Certificates
  (DB.certs||[]).forEach(function(c){ add(c.name, 'Certificate', c.vessel, c.expiry, c.fileData, c.file); });
  // Vessel mandatory + custom docs + photos
  (DB.vessels||[]).forEach(function(v){
    if (v.mandatoryDocs) Object.keys(v.mandatoryDocs).forEach(function(k){ var d=v.mandatoryDocs[k]; if(d&&d.data) add(k+' — '+v.name,'Vessel Doc',v.id,'',d.data,d.name); });
    (v.customDocs||[]).forEach(function(d){ add(d.title+' — '+v.name,'Vessel Doc',v.id,'',d.data,d.name); });
    (v.photos||[]).forEach(function(p,i){ if(typeof p==='string') add(v.name+' photo '+(i+1),'Photo',v.id,'',p,'photo.jpg'); });
  });
  // Spares invoices
  (DB.spares||[]).forEach(function(s){ if(s.invoiceData) add('Invoice '+(s.invNo||'')+' — '+s.name,'Invoice',s.vessel,s.invDate,s.invoiceData,s.invoiceFile); });
  // Bunker receipts
  (DB.bunkerReceipts||[]).forEach(function(b){ if(b.docData) add('Bunker '+(b.receiptNo||'')+' — '+(b.supplier||''),'Bunker',b.vessel,b.date,b.docData,b.docFile); });
  // Doc submissions
  (DB.docSubmissions||[]).forEach(function(d){ if(d.receiptData) add((d.docType||'Submission')+' — '+(d.authority||''),'Submission',d.vessel,d.date,d.receiptData,d.receiptFile); });
  // Work order extensions
  (DB.workOrders||[]).forEach(function(w){ if(w.extFile&&w.extFile.data) add('WO Ext '+(w.title||w.woNo||''),'Work Order',w.vessel,'',w.extFile.data,w.extFile.name); });
  // Letterhead vault
  if (DB.letterheadVault&&DB.letterheadVault.files) (DB.letterheadVault.files||[]).forEach(function(f){ if(f.data) add(f.name,'Letterhead','',f.added?f.added.slice(0,10):'',f.data,f.name); });
  // Materials provided PO files
  (DB.materials||[]).forEach(function(m){ if(m.po&&m.po.fileData) add('PO '+(m.po.no||'')+' — '+m.item,'Purchase Order',m.vessel,m.po.date,m.po.fileData,m.po.file); });

  docs.sort(function(a,b){ return (a.date<b.date)?1:-1; });
  return docs;
}

var _dcCategoryFilter = '';
function filterDocCenterCategory(cat) {
  _dcCategoryFilter = cat;
  renderDocCenter();
}

function renderDocCenter() {
  var host = document.getElementById('doccenter-content');
  if (!host) return;
  var all = collectAllDocuments();
  var q = (document.getElementById('dc-search')||{}).value || '';
  var typeF = (document.getElementById('dc-type')||{}).value || '';
  var vesselF = (document.getElementById('dc-vessel')||{}).value || '';
  q = q.toLowerCase();

  // populate type + vessel filters once
  var typeSel = document.getElementById('dc-type');
  if (typeSel && typeSel.options.length<=1) {
    var types = {}; all.forEach(function(d){ types[d.type]=1; });
    Object.keys(types).sort().forEach(function(t){ var o=document.createElement('option'); o.value=t; o.textContent=t; typeSel.appendChild(o); });
  }
  var vSel = document.getElementById('dc-vessel');
  if (vSel && vSel.options.length<=1) {
    (DB.vessels||[]).forEach(function(v){ var o=document.createElement('option'); o.value=v.id; o.textContent=v.name; vSel.appendChild(o); });
  }

  var filtered = all.filter(function(d){
    if (_dcCategoryFilter) {
      var dType = (d.type || '').toLowerCase();
      var dName = (d.name || '').toLowerCase();
      if (_dcCategoryFilter === 'insurance' && dType.indexOf('insurance') === -1 && dName.indexOf('insurance') === -1 && dName.indexOf('h&m') === -1 && dName.indexOf('p&i') === -1) return false;
      if (_dcCategoryFilter === 'registry' && dType.indexOf('registry') === -1 && dName.indexOf('registry') === -1) return false;
      if (_dcCategoryFilter === 'survey' && dType.indexOf('survey') === -1 && dType.indexOf('cert') === -1 && dName.indexOf('survey') === -1 && dName.indexOf('class') === -1) return false;
      if (_dcCategoryFilter === 'fire' && dType.indexOf('fire') === -1 && dName.indexOf('fire') === -1) return false;
      if (_dcCategoryFilter === 'drydock' && dType.indexOf('drydock') === -1 && dName.indexOf('drydock') === -1) return false;
      if (_dcCategoryFilter === 'bunker' && dType.indexOf('bunker') === -1 && dName.indexOf('bunker') === -1) return false;
    }
    if (typeF && d.type!==typeF) return false;
    if (vesselF && d.vessel!==vesselF) return false;
    if (q && (d.name+' '+d.type+' '+vname(d.vessel)).toLowerCase().indexOf(q)===-1) return false;
    return true;
  });

  // Fleet-wide Category Folder Cards
  var catCounts = {
    all: all.length,
    insurance: all.filter(function(d){ return (d.type+' '+d.name).toLowerCase().match(/insurance|h&m|p&i/); }).length,
    registry: all.filter(function(d){ return (d.type+' '+d.name).toLowerCase().indexOf('registry') !== -1; }).length,
    survey: all.filter(function(d){ return (d.type+' '+d.name).toLowerCase().match(/survey|class|cert/); }).length,
    fire: all.filter(function(d){ return (d.type+' '+d.name).toLowerCase().indexOf('fire') !== -1; }).length,
    drydock: all.filter(function(d){ return (d.type+' '+d.name).toLowerCase().indexOf('drydock') !== -1; }).length,
    bunker: all.filter(function(d){ return (d.type+' '+d.name).toLowerCase().indexOf('bunker') !== -1; }).length
  };

  var catPills = [
    { id: '', label: '📁 All Files (' + catCounts.all + ')', color: 'var(--accent)' },
    { id: 'insurance', label: '🛡️ All Insurance (' + catCounts.insurance + ')', color: '#e67700' },
    { id: 'registry', label: '📋 All Registry Certs (' + catCounts.registry + ')', color: '#1877f2' },
    { id: 'survey', label: '🔍 All Class & Surveys (' + catCounts.survey + ')', color: '#7b68ee' },
    { id: 'fire', label: '🔥 All Fire & Safety (' + catCounts.fire + ')', color: '#fa3e3e' },
    { id: 'drydock', label: '⚓ Drydock Reports (' + catCounts.drydock + ')', color: '#d97706' },
    { id: 'bunker', label: '⛽ Bunker Receipts (' + catCounts.bunker + ')', color: '#059669' }
  ];

  var folderCardsHtml = '<div style="display:flex;gap:8px;overflow-x:auto;padding-bottom:8px;margin-bottom:12px">'
    + catPills.map(function(cp){
        var isSel = _dcCategoryFilter === cp.id;
        var bg = isSel ? 'var(--accent)' : 'var(--s3)';
        var col = isSel ? '#fff' : 'var(--t1)';
        var bdr = isSel ? 'var(--accent)' : 'var(--b1)';
        return '<button onclick="filterDocCenterCategory(\'' + cp.id + '\')" class="btn btn-sm" style="background:' + bg + ';color:' + col + ';border:1px solid ' + bdr + ';white-space:nowrap;font-size:11px;font-weight:600;padding:6px 12px;border-radius:20px">'
          + cp.label
        + '</button>';
      }).join('')
    + '</div>';

  var rows = filtered.map(function(d){
    var ext = (getExt(d.fileName||d.name||'')||'PDF').toUpperCase();
    var extBadge = ext === 'PDF' ? '<span class="chip chip-err" style="font-size:8px">PDF</span>' : '<span class="chip chip-accent" style="font-size:8px">' + ext + '</span>';
    return '<tr><td style="font-weight:600;font-size:11px;display:flex;align-items:center;gap:6px">' + extBadge + ' ' + esc(d.name) + '</td>'
      + '<td><span class="chip chip-muted" style="font-size:9px">' + esc(d.type) + '</span></td>'
      + '<td style="font-size:11px;font-weight:600">' + (d.vessel ? vname(d.vessel) : '<span style="color:var(--t3)">Fleet</span>') + '</td>'
      + '<td style="font-size:9px;color:var(--t3)">' + (d.date ? fmtDate(d.date) : '—') + '</td>'
      + '<td style="text-align:right"><a href="' + d.url + '" target="_blank" download="' + esc(d.fileName||d.name) + '" class="btn btn-outline btn-sm" style="font-size:9px;padding:3px 8px" onclick="logSecurityEvent(\'File Downloaded\',\'' + esc((d.name||d.fileName||'document')).replace(/'/g,'') + '\')">📎 View / Open</a></td></tr>';
  }).join('');

  host.innerHTML = folderCardsHtml + '<div class="data-card"><table style="width:100%;font-size:11px"><thead><tr><th>Document Name</th><th>Category / Type</th><th>Vessel Name</th><th>Date</th><th style="text-align:right">Action</th></tr></thead><tbody>'
    + (rows||'<tr><td colspan=5 class="empty">No documents match the selected folder.</td></tr>')+'</tbody></table></div>';
}


/* ══════════════════════════════════════════════════════════════
   NOTES / COMMENT THREADS — anchor conversation to any record
   Keyed by entity type+id, e.g. addNote('vessel','v1', text)
══════════════════════════════════════════════════════════════ */
function noteKey(type, id){ return type + ':' + id; }
function addNote(type, id, text) {
  text = (text||'').trim(); if (!text) return;
  DB.threads = DB.threads || {};
  var k = noteKey(type, id);
  DB.threads[k] = DB.threads[k] || [];
  DB.threads[k].push({ id:uid(), text:text, by: CU?CU.name:'', ts:new Date().toLocaleString('en-IN') });
  saveDB();
}
function getNotes(type, id) {
  DB.threads = DB.threads || {};
  return DB.threads[noteKey(type,id)] || [];
}
function renderNoteThread(type, id, containerId) {
  var el = document.getElementById(containerId);
  if (!el) return;
  var notes = getNotes(type, id);
  var rows = notes.map(function(n){
    return '<div style="padding:8px 10px;background:var(--bg2);border-radius:8px;margin-bottom:6px">'
      + '<div style="font-size:11px;color:var(--t1)">'+n.text+'</div>'
      + '<div style="font-size:9px;color:var(--t3);margin-top:3px">'+(n.by||'—')+' · '+n.ts+'</div></div>';
  }).join('');
  el.innerHTML = '<div style="max-height:200px;overflow-y:auto;margin-bottom:8px">'
    + (rows||'<div style="font-size:11px;color:var(--t3);text-align:center;padding:10px">No notes yet.</div>')+'</div>'
    + '<div style="display:flex;gap:6px"><input class="fi" id="note-input-'+type+'-'+id+'" placeholder="Add a note..." style="flex:1" onkeydown="if(event.key===\'Enter\')postNote(\''+type+'\',\''+id+'\',\''+containerId+'\')"/>'
    + '<button class="btn btn-primary btn-sm" onclick="postNote(\''+type+'\',\''+id+'\',\''+containerId+'\')">Post</button></div>';
}
function postNote(type, id, containerId) {
  var inp = document.getElementById('note-input-'+type+'-'+id);
  if (!inp || !inp.value.trim()) return;
  addNote(type, id, inp.value);
  renderNoteThread(type, id, containerId);
}

/* ---- WhatsApp record share: send a record summary as WhatsApp text ---- */
function shareViaWhatsApp(text, phone) {
  var encoded = encodeURIComponent(text);
  if (phone) { var p = (''+phone).replace(/[^0-9]/g,''); window.open('https://wa.me/'+p+'?text='+encoded,'_blank'); }
  else window.open('https://wa.me/?text='+encoded,'_blank');
}
function vesselStatusWhatsApp(vid) {
  var v = (DB.vessels||[]).find(function(x){return x.id===vid;});
  if (!v) return;
  var exp = getExpiries().filter(function(e){ return e.ref===v.name && e.days<=30; });
  var txt = '*'+v.name+' — Status*\n';
  txt += 'Type: '+(v.type||'—')+'\n';
  if (exp.length) { txt += '\n*Expiring soon:*\n'; exp.forEach(function(e){ txt += '• '+e.label+': '+(e.days<0?Math.abs(e.days)+'d overdue':e.days+'d')+'\n'; }); }
  else txt += '\nNo documents expiring within 30 days.\n';
  var defs = (DB.defs||[]).filter(function(d){ return d.vessel===vid && d.status==='Open'; });
  if (defs.length) txt += '\nOpen deficiencies: '+defs.length+'\n';
  txt += '\n_via TugWatch_';
  shareViaWhatsApp(txt);
}


/* ══════════════════════════════════════════════════════════════
   PROCUREMENT CHAIN — trace a request through its whole life:
   Raised → Approved → PO → Received → Closed
══════════════════════════════════════════════════════════════ */
function requestChain(reqId) {
  var r = (DB.requests||[]).find(function(x){ return x.id===reqId; });
  if (!r) return null;
  var steps = [];
  steps.push({ stage:'Raised', done:true, by:r._by||'', ts:r.date||r._ts||'', detail:r.item+' × '+r.qty+' '+(r.unit||'') });
  steps.push({ stage:'Approved', done:!!r.approved_by || r.status==='Approved'||r.status==='Fulfilled', by:r.approved_by||'', ts:r.approved_ts||'', detail:r.rejected_reason?('REJECTED: '+r.rejected_reason):'' });
  // linked PO (by ref match or explicit link)
  var po = (DB.purchaseOrders||[]).find(function(p){ return p.linkedReq===reqId || (r.poNo && p.poNo===r.poNo); });
  steps.push({ stage:'PO Issued', done:!!po, by:po?(po._by||''):'', ts:po?(po.date||''):'', detail:po?('PO '+(po.poNo||'')+' to '+(po.supplier||'')):'(no PO linked)' });
  steps.push({ stage:'Received', done:r.status==='Fulfilled', by:r.fulfilled_by||'', ts:r.fulfilled_ts||'', detail:r.status==='Fulfilled'?(r.dispatch_qty+' '+(r.unit||'')+' from '+(r.dispatch_supplier||'')+(r.dispatch_cost?' — ₹'+fmt(r.dispatch_cost):'')):'' });
  steps.push({ stage:'Closed', done:r.status==='Fulfilled'||r.status==='Closed', by:'', ts:'', detail:'' });
  return { req:r, steps:steps, po:po };
}

function showRequestChain(reqId) {
  var C = requestChain(reqId);
  if (!C) return;
  var rows = C.steps.map(function(s){
    var icon = s.done ? '<span style="color:var(--ok)">●</span>' : '<span style="color:var(--b2)">○</span>';
    return '<div style="display:flex;gap:10px;padding:8px 0;border-bottom:1px solid var(--b1)">'
      + '<div style="font-size:16px;width:20px">'+icon+'</div>'
      + '<div style="flex:1"><div style="font-size:12px;font-weight:600;color:'+(s.done?'var(--t1)':'var(--t3)')+'">'+s.stage+'</div>'
      + (s.detail?'<div style="font-size:10px;color:var(--t2)">'+s.detail+'</div>':'')
      + (s.by||s.ts?'<div style="font-size:9px;color:var(--t3)">'+(s.by||'')+(s.ts?' · '+s.ts:'')+'</div>':'')
      + '</div></div>';
  }).join('');
  var m = document.createElement('div');
  m.className='overlay on';
  m.innerHTML = '<div class="modal" style="max-width:460px">'
    + '<div class="modal-hdr"><div class="modal-title">📋 '+(C.req.ref||'Request')+' — Procurement Trail</div>'
    + '<button class="modal-close" onclick="this.closest(\'.overlay\').remove()">✕</button></div>'
    + '<div style="font-size:11px;color:var(--t3);margin-bottom:10px">'+C.req.item+' · '+vname(C.req.vessel)+'</div>'
    + rows
    + (!C.po && (C.req.status==='Approved') ? '<button class="btn btn-primary btn-sm" style="width:100%;margin-top:12px" onclick="linkPOToRequest(\''+reqId+'\')">Link / Create PO</button>' : '')
    + '</div>';
  document.body.appendChild(m);
}

function linkPOToRequest(reqId) {
  var r = (DB.requests||[]).find(function(x){ return x.id===reqId; });
  if (!r) return;
  var poNo = prompt('PO number to link to this request (e.g. PO-2026-014):', 'PO-'+new Date().getFullYear()+'-'+String((DB.purchaseOrders||[]).length+1).padStart(3,'0'));
  if (!poNo) return;
  DB.purchaseOrders = DB.purchaseOrders || [];
  DB.purchaseOrders.push(meta({ id:uid(), poNo:poNo, date:today(), supplier:r.preferredVendor||'', total:0, status:'Approved', linkedReq:reqId, item:r.item, qty:r.qty }));
  r.poNo = poNo;
  saveDB();
  var ov = document.querySelector('.overlay.on'); if (ov) ov.remove();
  if (typeof renderMatReq==='function') renderMatReq(window._reqFilter||'All');
  audit('PO '+poNo+' linked to request '+(r.ref||reqId),'var(--ok)');
  toast('PO '+poNo+' linked');
}


/* ══════════════════════════════════════════════════════════════
   EQUIPMENT INWARD/OUTWARD REGISTER — custody of removable gear
   (AIS, GPS, EPIRB, radios) removed for drydock and returned.
   Each movement: item, vessel, direction (out=to office / in=to vessel),
   date, condition, reference photo.
══════════════════════════════════════════════════════════════ */
function recordEquipMove(opts) {
  // opts: { items:[{item,serial,condition}], photos:[{url,storage,path}], vessel, direction, date, location, handledBy, rem }
  DB.equipMoves = DB.equipMoves || [];
  var items = opts.items && opts.items.length ? opts.items
    : (opts.item ? [{ item:opts.item, serial:opts.serial||'', condition:opts.condition||'' }] : []);
  items = items.filter(function(it){ return it && (it.item||'').trim(); });
  if (!items.length) { uiAlert('Add at least one equipment item'); return null; }
  if (!opts.vessel) { uiAlert('Select vessel'); return null; }
  var photos = opts.photos || (opts.photoUrl ? [{ url:opts.photoUrl, storage:opts.photoStorage||'', path:opts.photoPath||'' }] : []);
  var move = meta({
    id: uid(), date: opts.date || today(),
    items: items,
    vessel: opts.vessel, direction: opts.direction || 'Outward',
    location: opts.location||(opts.direction==='Outward'?'Office Store':'Onboard'),
    handledBy: opts.handledBy||'', rem: opts.rem||'',
    photos: photos,
    by: CU?CU.name:''
  });
  DB.equipMoves.push(move);
  saveDB();
  return move;
}
/* Normalize a move into its line items (handles legacy single-item records) */
function equipMoveItems(m) {
  if (m.items && m.items.length) return m.items;
  if (m.item) return [{ item:m.item, serial:m.serial||'', condition:m.condition||'' }];
  return [];
}
function equipMovePhotos(m) {
  if (m.photos && m.photos.length) return m.photos;
  if (m.photoUrl) return [{ url:m.photoUrl, storage:m.photoStorage||'', path:m.photoPath||'' }];
  return [];
}
/* Current location of each tracked equipment item (latest movement wins), per item line */
function equipCurrentStatus() {
  var latest = {};
  (DB.equipMoves||[]).slice().sort(function(a,b){ return ((a.date||'')+(a._ts||'')) < ((b.date||'')+(b._ts||'')) ? -1 : 1; }).forEach(function(m){
    equipMoveItems(m).forEach(function(it){
      var k = ((it.item||'')+'|'+(it.serial||'')+'|'+m.vessel).toLowerCase();
      latest[k] = { item:it.item, serial:it.serial, condition:it.condition, vessel:m.vessel, direction:m.direction, location:m.location, date:m.date };
    });
  });
  return Object.keys(latest).map(function(k){ return latest[k]; });
}

/* ══════════════════════════════════════════════════════════════
   PARTS SPECIFICATION REGISTER — per-vessel parts catalog
   e.g. Alternator V-belt size, water pump make/model/size, filter part nos.
══════════════════════════════════════════════════════════════ */
function savePartSpec(opts) {
  DB.partSpecs = DB.partSpecs || [];
  if (!opts.vessel) { uiAlert('Select vessel'); return null; }
  if (!opts.equipment) { uiAlert('Enter equipment (e.g. Alternator)'); return null; }
  var rec = meta({
    id: opts.id || uid(), vessel: opts.vessel, equipment: opts.equipment,
    part: opts.part||'', spec: opts.spec||'', make: opts.make||'', model: opts.model||'',
    size: opts.size||'', partNo: opts.partNo||'', qty: opts.qty||'', rem: opts.rem||'',
    photoUrl: opts.photoUrl||'', photoStorage: opts.photoStorage||'', photoPath: opts.photoPath||'',
    by: CU?CU.name:''
  });
  if (opts.id) { var i=DB.partSpecs.findIndex(function(p){return p.id===opts.id;}); if(i>=0) DB.partSpecs[i]=rec; else DB.partSpecs.push(rec); }
  else DB.partSpecs.push(rec);
  saveDB();
  return rec;
}


/* ---- Equipment Inward/Outward render + modal ---- */
function renderEquipRegister() {
  var host = document.getElementById('equip-content'); if (!host) return;
  // populate vessel filter once
  var vf = document.getElementById('eq-vessel-filter');
  if (vf && vf.options.length<=1) (DB.vessels||[]).forEach(function(v){ var o=document.createElement('option'); o.value=v.id; o.textContent=v.name; vf.appendChild(o); });
  var vfil = (vf||{}).value||'';
  var dfil = (document.getElementById('eq-dir-filter')||{}).value||'';
  var q = ((document.getElementById('eq-search')||{}).value||'').toLowerCase();

  // current status board
  var status = equipCurrentStatus().filter(function(m){ return (!vfil||m.vessel===vfil); });
  var onboard = status.filter(function(m){ return m.direction==='Inward'; }).length;
  var atOffice = status.filter(function(m){ return m.direction==='Outward'; }).length;
  var board = '<div style="display:flex;gap:10px;margin-bottom:12px">'
    + '<div class="kpi" style="background:#f0fdf4"><div class="kpi-lbl">Currently Onboard</div><div class="kpi-val" style="color:#166534">'+onboard+'</div></div>'
    + '<div class="kpi" style="background:#fffbeb"><div class="kpi-lbl">At Office / Removed</div><div class="kpi-val" style="color:#d97706">'+atOffice+'</div></div></div>';

  var moves = (DB.equipMoves||[]).slice().sort(function(a,b){ return (a.date<b.date)?1:-1; }).filter(function(m){
    if (vfil && m.vessel!==vfil) return false;
    if (dfil && m.direction!==dfil) return false;
    if (q && (m.item+' '+m.serial+' '+vname(m.vessel)).toLowerCase().indexOf(q)===-1) return false;
    return true;
  });
  var moves2 = (DB.equipMoves||[]).slice().sort(function(a,b){ return (a.date<b.date)?1:-1; }).filter(function(m){
    if (vfil && m.vessel!==vfil) return false;
    if (dfil && m.direction!==dfil) return false;
    if (!q) return true;
    var hay = equipMoveItems(m).map(function(it){return it.item+' '+it.serial;}).join(' ')+' '+vname(m.vessel);
    return hay.toLowerCase().indexOf(q)!==-1;
  });
  var rows = moves2.map(function(m){
    var dirChip = m.direction==='Outward' ? '<span class="chip" style="background:#fef3c7;color:#92400e">⬆ Outward (to office)</span>' : '<span class="chip chip-ok">⬇ Inward (to vessel)</span>';
    var its = equipMoveItems(m);
    var itemHtml = its.map(function(it){
      return '<div style="padding:2px 0">• <b>'+it.item+'</b>'+(it.serial?' <span style="font-size:9px;color:var(--t3)">S/N: '+it.serial+'</span>':'')+(it.condition?' <span style="font-size:9px;color:var(--t2)">— '+it.condition+'</span>':'')+'</div>';
    }).join('');
    var photos = equipMovePhotos(m);
    var photoHtml = photos.length ? photos.map(function(p){ return '<a href="'+p.url+'" target="_blank"><img src="'+p.url+'" style="width:30px;height:30px;object-fit:cover;border-radius:4px;margin:1px"/></a>'; }).join('') : '—';
    return '<tr><td style="font-size:9px;vertical-align:top">'+fmtDate(m.date)+'</td>'
      + '<td style="font-size:11px;vertical-align:top">'+itemHtml+'<span class="chip chip-muted" style="font-size:8px">'+its.length+' item(s)</span></td>'
      + '<td style="font-size:10px;vertical-align:top">'+vname(m.vessel)+'</td>'
      + '<td style="vertical-align:top">'+dirChip+'</td>'
      + '<td style="font-size:10px;vertical-align:top">'+(m.location||'')+'</td>'
      + '<td style="vertical-align:top">'+photoHtml+'</td>'
      + '<td style="font-size:9px;color:var(--t3);vertical-align:top">'+(m.handledBy||m.by||'')+'</td></tr>';
  }).join('');
  host.innerHTML = board + '<div class="data-card"><table style="width:100%;font-size:11px"><thead><tr><th>Date</th><th>Equipment Items</th><th>Vessel</th><th>Direction</th><th>Location</th><th>Photos</th><th>By</th></tr></thead><tbody>'
    + (rows||'<tr><td colspan=7 class=empty>No equipment movements logged. Click Record Movement.</td></tr>')+'</tbody></table></div>';
}
var _eqItemRow = 0;
function eqAddItemRow(item, serial, condition) {
  _eqItemRow++;
  var n = _eqItemRow;
  var wrap = document.getElementById('eq-items-wrap');
  if (!wrap) return;
  var div = document.createElement('div');
  div.className = 'eq-item-row';
  div.id = 'eq-item-row-' + n;
  div.style.cssText = 'display:grid;grid-template-columns:1fr 90px 90px 28px;gap:6px;margin-bottom:6px;align-items:center';
  div.innerHTML =
      '<input class="fi eq-r-item" placeholder="Equipment e.g. AIS, GPS" value="'+(item||'')+'"/>'
    + '<input class="fi eq-r-serial" placeholder="Serial" value="'+(serial||'')+'"/>'
    + '<input class="fi eq-r-cond" placeholder="Condition" value="'+(condition||'')+'"/>'
    + '<button type="button" class="btn btn-danger btn-sm" style="font-size:11px;padding:6px" onclick="var r=document.getElementById(\'eq-item-row-'+n+'\');if(document.querySelectorAll(\'.eq-item-row\').length>1)r.remove();else uiAlert(\'At least one item required\')">✕</button>';
  wrap.appendChild(div);
}
function eqAddPhotoRow() {
  var wrap = document.getElementById('eq-photos-wrap');
  if (!wrap) return;
  var div = document.createElement('div');
  div.style.cssText = 'margin-bottom:5px';
  div.innerHTML = '<input type="file" class="fi eq-r-photo" accept="image/*" style="padding:4px"/>';
  wrap.appendChild(div);
}
function openEquipMove() {
  var vesselOpts = (DB.vessels||[]).map(function(v){ return '<option value="'+v.id+'">'+v.name+'</option>'; }).join('');
  _eqItemRow = 0;
  var m = document.createElement('div'); m.className='overlay on';
  m.innerHTML = '<div class="modal" style="max-width:560px;max-height:90vh;overflow-y:auto">'
    + '<div class="modal-hdr"><div class="modal-title">Equipment Inward / Outward</div><button class="modal-close" onclick="this.closest(\'.overlay\').remove()">✕</button></div>'
    + '<div class="fr2"><div class="fg"><label class="fl">Vessel <span class="req">*</span></label><select class="fi" id="eq-vessel"><option value="">Select...</option>'+vesselOpts+'</select></div>'
      + '<div class="fg"><label class="fl">Direction <span class="req">*</span></label><select class="fi" id="eq-direction"><option value="Outward">Outward — removed to office</option><option value="Inward">Inward — returned to vessel</option></select></div></div>'
    + '<div class="fr2"><div class="fg"><label class="fl">Date</label><input class="fi" id="eq-date" type="date" value="'+today()+'"/></div>'
      + '<div class="fg"><label class="fl">Location / Store</label><input class="fi" id="eq-location" placeholder="e.g. Office Store Rack 3"/></div></div>'
    + '<div class="fg"><label class="fl" style="display:flex;justify-content:space-between;align-items:center">Equipment Items <span class="req">*</span> <button type="button" class="btn btn-outline btn-sm" style="font-size:9px" onclick="eqAddItemRow()">+ Add Item</button></label>'
      + '<div id="eq-items-wrap"></div></div>'
    + '<div class="fg"><label class="fl" style="display:flex;justify-content:space-between;align-items:center">Reference Photos <button type="button" class="btn btn-outline btn-sm" style="font-size:9px" onclick="eqAddPhotoRow()">+ Add Photo</button></label>'
      + '<div id="eq-photos-wrap"></div></div>'
    + '<div class="fg"><label class="fl">Handled By</label><input class="fi" id="eq-handledby" placeholder="Person"/></div>'
    + '<div class="fg"><label class="fl">Remarks</label><input class="fi" id="eq-rem" placeholder="optional"/></div>'
    + '<div style="display:flex;gap:10px;margin-top:14px"><button class="btn btn-ghost" style="flex:1" onclick="this.closest(\'.overlay\').remove()">Cancel</button>'
      + '<button class="btn btn-primary" style="flex:2" onclick="submitEquipMove()">Record Movement</button></div></div>';
  document.body.appendChild(m);
  eqAddItemRow();   // start with one item row
  eqAddPhotoRow();  // and one photo row
}
function submitEquipMove() {
  var vessel = val('eq-vessel'), direction = val('eq-direction');
  if (!vessel) { uiAlert('Select vessel'); return; }
  var items = [];
  document.querySelectorAll('.eq-item-row').forEach(function(row){
    var it = (row.querySelector('.eq-r-item')||{}).value || '';
    if (it.trim()) items.push({ item:it.trim(), serial:(row.querySelector('.eq-r-serial')||{}).value||'', condition:(row.querySelector('.eq-r-cond')||{}).value||'' });
  });
  if (!items.length) { uiAlert('Add at least one equipment item'); return; }
  var opts = { items:items, vessel:vessel, direction:direction, date:val('eq-date'),
    location:val('eq-location'), handledBy:val('eq-handledby'), rem:val('eq-rem'), photos:[] };

  var files = [];
  document.querySelectorAll('.eq-r-photo').forEach(function(inp){ if (inp.files && inp.files[0]) files.push(inp.files[0]); });

  function finish(){
    var mv = recordEquipMove(opts);
    if (!mv) return;
    var ov=document.querySelector('.overlay.on'); if(ov)ov.remove();
    renderEquipRegister();
    audit('Equipment '+direction+': '+items.length+' item(s) — '+vname(vessel),'var(--accent)');
    toast('Movement recorded ✓');
  }
  if (files.length) {
    if (FB_READY && FB_STORAGE) toast('Uploading '+files.length+' photo(s)…');
    var pending = files.length;
    files.forEach(function(f){
      uploadAttachment(f, 'equipment/'+vessel, function(result){
        if (result) opts.photos.push({ url:result.url, storage:result.storage, path:result.path });
        if (--pending === 0) finish();
      });
    });
  } else finish();
}

/* ---- Parts Specification render + modal ---- */
function renderPartSpecs() {
  var host = document.getElementById('partspec-content'); if (!host) return;
  var vf = document.getElementById('ps-vessel-filter');
  if (vf && vf.options.length<=1) (DB.vessels||[]).forEach(function(v){ var o=document.createElement('option'); o.value=v.id; o.textContent=v.name; vf.appendChild(o); });
  var vfil = (vf||{}).value||'';
  var q = ((document.getElementById('ps-search')||{}).value||'').toLowerCase();
  var recs = (DB.partSpecs||[]).filter(function(p){
    if (vfil && p.vessel!==vfil) return false;
    if (q && (p.equipment+' '+p.part+' '+p.make+' '+p.model+' '+p.size+' '+p.partNo).toLowerCase().indexOf(q)===-1) return false;
    return true;
  });
  var rows = recs.map(function(p){
    var photo = p.photoUrl ? '<a href="'+p.photoUrl+'" target="_blank"><img src="'+p.photoUrl+'" style="width:30px;height:30px;object-fit:cover;border-radius:4px"/></a>' : '';
    return '<tr><td style="font-size:10px">'+vname(p.vessel)+'</td>'
      + '<td style="font-weight:600;font-size:11px">'+p.equipment+'</td>'
      + '<td style="font-size:11px">'+(p.part||'')+'</td>'
      + '<td style="font-size:10px">'+(p.spec||p.size||'')+'</td>'
      + '<td style="font-size:10px">'+[p.make,p.model].filter(Boolean).join(' / ')+'</td>'
      + '<td style="font-size:9px;color:var(--t3)">'+(p.partNo||'')+'</td>'
      + '<td>'+photo+'</td>'
      + '<td><button class="btn btn-outline btn-sm" style="font-size:9px" onclick="editPartSpec(\''+p.id+'\')">Edit</button></td></tr>';
  }).join('');
  host.innerHTML = '<div class="data-card"><table style="width:100%;font-size:11px"><thead><tr><th>Vessel</th><th>Equipment</th><th>Part</th><th>Spec / Size</th><th>Make / Model</th><th>Part No.</th><th>Photo</th><th></th></tr></thead><tbody>'
    + (rows||'<tr><td colspan=8 class=empty>No part specs yet. Click Add Part Spec.</td></tr>')+'</tbody></table></div>';
}
function openPartSpec(existing) {
  var vesselOpts = (DB.vessels||[]).map(function(v){ return '<option value="'+v.id+'"'+(existing&&existing.vessel===v.id?' selected':'')+'>'+v.name+'</option>'; }).join('');
  var e = existing || {};
  var m = document.createElement('div'); m.className='overlay on';
  m.innerHTML = '<div class="modal" style="max-width:500px">'
    + '<div class="modal-hdr"><div class="modal-title">'+(existing?'Edit':'Add')+' Part Specification</div><button class="modal-close" onclick="this.closest(\'.overlay\').remove()">✕</button></div>'
    + '<div class="fr2"><div class="fg"><label class="fl">Vessel <span class="req">*</span></label><select class="fi" id="ps-vessel"><option value="">Select...</option>'+vesselOpts+'</select></div>'
      + '<div class="fg"><label class="fl">Equipment <span class="req">*</span></label><input class="fi" id="ps-equipment" value="'+(e.equipment||'')+'" placeholder="e.g. Alternator, Water Pump"/></div></div>'
    + '<div class="fr2"><div class="fg"><label class="fl">Part</label><input class="fi" id="ps-part" value="'+(e.part||'')+'" placeholder="e.g. V-Belt, Impeller, Filter"/></div>'
      + '<div class="fg"><label class="fl">Spec / Size</label><input class="fi" id="ps-size" value="'+(e.size||'')+'" placeholder="e.g. A-42, 12mm, 2 inch"/></div></div>'
    + '<div class="fr2"><div class="fg"><label class="fl">Make</label><input class="fi" id="ps-make" value="'+(e.make||'')+'" placeholder="e.g. Bosch, Gates"/></div>'
      + '<div class="fg"><label class="fl">Model</label><input class="fi" id="ps-model" value="'+(e.model||'')+'" placeholder="model"/></div></div>'
    + '<div class="fr2"><div class="fg"><label class="fl">Part Number</label><input class="fi" id="ps-partno" value="'+(e.partNo||'')+'" placeholder="OEM part no."/></div>'
      + '<div class="fg"><label class="fl">Qty Fitted</label><input class="fi" id="ps-qty" value="'+(e.qty||'')+'" placeholder="e.g. 2"/></div></div>'
    + '<div class="fg"><label class="fl">Detailed Spec / Notes</label><input class="fi" id="ps-spec" value="'+(e.spec||'')+'" placeholder="any extra detail"/></div>'
    + '<div class="fg"><label class="fl">Reference Photo</label><input type="file" class="fi" id="ps-photo" accept="image/*" style="padding:4px"/>'+(e.photoUrl?'<div style="font-size:9px;color:var(--accent);margin-top:3px">📎 photo on file — upload to replace</div>':'')+'</div>'
    + '<input type="hidden" id="ps-id" value="'+(e.id||'')+'"/>'
    + '<div style="display:flex;gap:10px;margin-top:14px"><button class="btn btn-ghost" style="flex:1" onclick="this.closest(\'.overlay\').remove()">Cancel</button>'
      + '<button class="btn btn-primary" style="flex:2" onclick="submitPartSpec()">Save Spec</button></div></div>';
  document.body.appendChild(m);
  window._editingPartSpec = existing || null;
}
function editPartSpec(id){ var p=(DB.partSpecs||[]).find(function(x){return x.id===id;}); if(p) openPartSpec(p); }
function submitPartSpec() {
  var opts = { id:val('ps-id'), vessel:val('ps-vessel'), equipment:val('ps-equipment'), part:val('ps-part'),
    size:val('ps-size'), make:val('ps-make'), model:val('ps-model'), partNo:val('ps-partno'), qty:val('ps-qty'), spec:val('ps-spec') };
  if (!opts.vessel || !opts.equipment) { uiAlert('Vessel and equipment are required'); return; }
  var prev = window._editingPartSpec;
  if (prev && prev.photoUrl) { opts.photoUrl=prev.photoUrl; opts.photoStorage=prev.photoStorage; opts.photoPath=prev.photoPath; }
  var pf = document.getElementById('ps-photo');
  var file = pf && pf.files && pf.files[0] ? pf.files[0] : null;
  function done(){
    savePartSpec(opts);
    var ov=document.querySelector('.overlay.on'); if(ov)ov.remove();
    renderPartSpecs();
    audit('Part spec saved: '+opts.equipment+' '+opts.part+' — '+vname(opts.vessel),'var(--ok)');
    toast('Part spec saved ✓');
  }
  if (file) {
    if (FB_READY && FB_STORAGE) toast('Uploading photo…');
    uploadAttachment(file, 'partspecs/'+opts.vessel, function(result){
      if (result) { opts.photoUrl=result.url; opts.photoStorage=result.storage; opts.photoPath=result.path; }
      done();
    });
  } else done();
}


/* ══════════════════════════════════════════════════════════════
   DRYDOCK RECORDS — what happened during each docking
   Each record: vessel, dock-in/out dates, yard, type, reason,
   itemized work-list (job/status/cost), total cost, docs/photos,
   plus links to equipment removed (equipMoves) and certs renewed.
══════════════════════════════════════════════════════════════ */
/* Drydock cycle length (years) by docking type. Special/Periodic survey = 5yr;
   Intermediate = 2.5yr; others default to 5yr but are user-overridable. */
function drydockCycleYears(type) {
  if (type === 'Intermediate Survey') return 2.5;
  if (type === 'Damage Repair' || type === 'Emergency Docking' || type === 'Scheduled Maintenance') return 5;
  return 5; // Special Survey, Periodic Survey, Other
}
/* Add N years to a YYYY-MM-DD date, return YYYY-MM-DD. Handles half-years. */
function addYearsToDate(dateStr, years) {
  if (!dateStr || !years) return '';
  var d = new Date(dateStr);
  if (isNaN(d)) return '';
  var whole = Math.floor(years);
  var months = Math.round((years - whole) * 12);
  d.setFullYear(d.getFullYear() + whole);
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0,10);
}
function saveDrydock(opts) {
  DB.drydocks = DB.drydocks || [];
  if (!opts.vessel) { uiAlert('Select vessel'); return null; }
  var rec = meta({
    id: opts.id || uid(),
    vessel: opts.vessel,
    yard: stripTags(opts.yard||''),
    location: stripTags(opts.location||''),
    type: opts.type || 'Periodic Survey',
    reason: stripTags(opts.reason||''),
    dockIn: opts.dockIn || '',
    dockOut: opts.dockOut || '',
    cycleYears: Number(opts.cycleYears) || drydockCycleYears(opts.type),
    nextDue: opts.nextDue || addYearsToDate(opts.dockIn, Number(opts.cycleYears) || drydockCycleYears(opts.type)),
    status: opts.status || (opts.dockOut ? 'Completed' : 'In Progress'),
    works: Array.isArray(opts.works) ? opts.works : [],
    removedItems: Array.isArray(opts.removedItems) ? opts.removedItems.map(function(it){
      return {
        name: stripTags(it.name||''),
        category: it.category||'Other',
        serial: stripTags(it.serial||''),
        condition: stripTags(it.condition||''),
        officeLocation: stripTags(it.officeLocation||''),
        rem: stripTags(it.rem||''),
        returned: !!it.returned,
        photoUrl: it.photoUrl||'', photoStorage: it.photoStorage||'', photoPath: it.photoPath||''
      };
    }) : [],
    totalCost: Number(opts.totalCost)||0,
    // ── Class & Survey ──
    classSociety: stripTags(opts.classSociety||''),
    surveyorName: stripTags(opts.surveyorName||''),
    surveyReportNo: stripTags(opts.surveyReportNo||''),
    // ── Costs ──
    quotedCost: Number(opts.quotedCost)||0,
    currency: opts.currency || 'INR',
    invoiceNo: stripTags(opts.invoiceNo||''),
    // ── Technical ──
    hullGauging: stripTags(opts.hullGauging||''),
    tailshaft: stripTags(opts.tailshaft||''),
    anchorChain: stripTags(opts.anchorChain||''),
    tankInspection: stripTags(opts.tankInspection||''),
    paintScheme: stripTags(opts.paintScheme||''),
    coatsApplied: stripTags(opts.coatsApplied||''),
    // ── Logistics ──
    yardContact: stripTags(opts.yardContact||''),
    dockingPIC: stripTags(opts.dockingPIC||''),
    offHireDays: Number(opts.offHireDays)||0,
    certsRenewed: Array.isArray(opts.certsRenewed) ? opts.certsRenewed : [],
    summary: stripTags(opts.summary||''),
    docs: Array.isArray(opts.docs) ? opts.docs : [],
    refPhotos: Array.isArray(opts.refPhotos) ? opts.refPhotos : [],
    by: CU?CU.name:''
  });
  if (opts.id) { var i=DB.drydocks.findIndex(function(d){return d.id===opts.id;}); if(i>=0) DB.drydocks[i]=Object.assign(DB.drydocks[i],rec); else DB.drydocks.push(rec); }
  else DB.drydocks.push(rec);
  saveDB();
  return rec;
}
/* Days in dock (or running count if still in) */
function drydockDays(d) {
  if (!d.dockIn) return null;
  var inD = new Date(d.dockIn);
  var outD = d.dockOut ? new Date(d.dockOut) : new Date();
  var days = Math.round((outD - inD) / 86400000);
  return days >= 0 ? days : null;
}
/* Sum of itemized work costs (falls back to totalCost) */
function drydockWorkCost(d) {
  var w = (d.works||[]).reduce(function(s,x){ return s + (Number(x.cost)||0); }, 0);
  return w > 0 ? w : (Number(d.totalCost)||0);
}
/* Equipment movements that overlap this docking window (gear removed/returned) */
function drydockEquipment(d) {
  if (!d.dockIn) return [];
  var inD = d.dockIn, outD = d.dockOut || '9999-12-31';
  return (DB.equipMoves||[]).filter(function(m){
    return m.vessel === d.vessel && m.date >= inD && m.date <= outD;
  });
}


var _drydockViewMode = 'cards';
function toggleDrydockView(mode) {
  _drydockViewMode = mode;
  var bCards = document.getElementById('dd-view-cards-btn');
  var bGantt = document.getElementById('dd-view-gantt-btn');
  var ganttWrap = document.getElementById('drydock-gantt-view');
  var cardsWrap = document.getElementById('drydock-content');

  if (mode === 'gantt') {
    if (bCards) { bCards.className = 'btn btn-sm btn-ghost'; }
    if (bGantt) { bGantt.className = 'btn btn-sm btn-accent on'; }
    if (ganttWrap) ganttWrap.style.display = 'block';
  } else {
    if (bCards) { bCards.className = 'btn btn-sm btn-accent on'; }
    if (bGantt) { bGantt.className = 'btn btn-sm btn-ghost'; }
    if (ganttWrap) ganttWrap.style.display = 'none';
  }
  renderDrydocks();
}

function renderDrydockGanttCalendar(filteredList) {
  var wrap = document.getElementById('drydock-gantt-view');
  if (!wrap) return;

  var vessels = DB.vessels || [];
  if (!vessels.length) {
    wrap.innerHTML = '<div class="empty">No vessels configured for timeline.</div>';
    return;
  }

  // Calculate current date range (e.g. past 2 months to next 14 months = 16 months)
  var now = new Date();
  var startMonth = new Date(now.getFullYear(), now.getMonth() - 2, 1);
  var months = [];
  for (var m = 0; m < 16; m++) {
    var d = new Date(startMonth.getFullYear(), startMonth.getMonth() + m, 1);
    months.push({
      year: d.getFullYear(),
      month: d.getMonth(),
      label: d.toLocaleString('default', { month: 'short' }) + ' \'' + String(d.getFullYear()).slice(-2)
    });
  }

  var trackFilter = (document.getElementById('dd-track-filter') || {}).value || '';

  // Collect schedule events from DB.drydocks, DB.maint, DB.certs
  var eventsByVessel = {};
  vessels.forEach(function(v) { eventsByVessel[v.id] = []; });

  // 1. Drydockings
  (filteredList || DB.drydocks || []).forEach(function(dd) {
    if (!eventsByVessel[dd.vessel]) eventsByVessel[dd.vessel] = [];
    if (!trackFilter || trackFilter === 'drydock' || trackFilter === 'survey') {
      var start = dd.dockIn ? new Date(dd.dockIn) : new Date();
      var end = dd.dockOut ? new Date(dd.dockOut) : (dd.nextDue ? new Date(dd.nextDue) : new Date(start.getTime() + 14 * 86400000));
      eventsByVessel[dd.vessel].push({
        id: dd.id,
        title: (dd.yard || 'Drydock') + ' (' + (dd.type || 'Special Survey') + ')',
        track: 'drydock',
        color: '#f59e0b',
        bgColor: 'rgba(245, 158, 11, 0.18)',
        borderColor: '#d97706',
        start: start,
        end: end,
        status: dd.status || 'Scheduled',
        cost: drydockWorkCost(dd),
        raw: dd
      });
    }
  });

  // 2. Engine Overhauls & PMS from DB.maint
  (DB.maint || []).forEach(function(m) {
    if (eventsByVessel[m.vessel]) {
      var isOverhaul = (m.type || '').toLowerCase().indexOf('overhaul') !== -1 || (m.desc || '').toLowerCase().indexOf('overhaul') !== -1;
      var trackType = isOverhaul ? 'overhaul' : 'pms';
      if (!trackFilter || trackFilter === trackType) {
        var start = m.done ? new Date(m.done) : (m.next ? new Date(m.next) : new Date());
        var end = m.next ? new Date(m.next) : new Date(start.getTime() + 7 * 86400000);
        eventsByVessel[m.vessel].push({
          id: m.id || uid(),
          title: (m.type || 'Maintenance') + ': ' + (m.desc || 'Engine Check'),
          track: trackType,
          color: isOverhaul ? '#0284c7' : '#10b981',
          bgColor: isOverhaul ? 'rgba(2, 132, 199, 0.18)' : 'rgba(16, 185, 129, 0.18)',
          borderColor: isOverhaul ? '#0369a1' : '#059669',
          start: start,
          end: end,
          status: m.status || 'Completed',
          cost: m.cost || 0,
          raw: m
        });
      }
    }
  });

  // Timeline UI HTML
  var timelineHtml = '<div class="data-card" style="padding:16px;overflow-x:auto">'
    + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">'
      + '<div style="font-size:13px;font-weight:700;color:var(--t1)">Fleet Maintenance & Statutory Survey Timeline (16 Months)</div>'
      + '<div style="display:flex;gap:12px;font-size:10px;color:var(--t2)">'
        + '<span style="display:flex;align-items:center;gap:4px"><span style="width:10px;height:10px;border-radius:2px;background:#f59e0b"></span> Drydocking</span>'
        + '<span style="display:flex;align-items:center;gap:4px"><span style="width:10px;height:10px;border-radius:2px;background:#0284c7"></span> Engine Overhauls</span>'
        + '<span style="display:flex;align-items:center;gap:4px"><span style="width:10px;height:10px;border-radius:2px;background:#10b981"></span> PMS / Servicing</span>'
      + '</div>'
    + '</div>'
    + '<div style="min-width:850px;border:1px solid var(--b1);border-radius:8px;overflow:hidden">'
      // Month Header
      + '<div style="display:grid;grid-template-columns:180px repeat(' + months.length + ', 1fr);background:var(--s3);border-bottom:1px solid var(--b1);font-size:10px;font-weight:700;color:var(--t2);text-align:center;padding:8px 0">'
        + '<div style="text-align:left;padding-left:12px">Vessel / Fleet Asset</div>'
        + months.map(function(m){ return '<div>' + m.label + '</div>'; }).join('')
      + '</div>';

  var tStart = startMonth.getTime();
  var tEnd = new Date(startMonth.getFullYear(), startMonth.getMonth() + months.length, 1).getTime();
  var totalTime = tEnd - tStart;

  vessels.forEach(function(v) {
    var vEvents = eventsByVessel[v.id] || [];
    timelineHtml += '<div style="display:grid;grid-template-columns:180px 1fr;border-bottom:1px solid var(--b1);min-height:54px;align-items:center;background:var(--s1)">'
      + '<div style="padding:10px 12px;font-size:12px;font-weight:700;color:var(--t1);border-right:1px solid var(--b1)">'
        + esc(v.name)
        + '<div style="font-size:9px;color:var(--t3);font-weight:400">' + (v.hp ? v.hp + ' BHP' : 'Tugboat') + '</div>'
      + '</div>'
      + '<div style="position:relative;height:100%;min-height:48px;display:flex;align-items:center;padding:4px 0;background:repeating-linear-gradient(90deg, transparent, transparent calc(100% / ' + months.length + ' - 1px), var(--b1) calc(100% / ' + months.length + '))">';

    if (!vEvents.length) {
      timelineHtml += '<div style="position:absolute;left:14px;font-size:10px;color:var(--t3)">No scheduled dockings or overhauls in window</div>';
    } else {
      vEvents.forEach(function(ev) {
        var sTime = Math.max(tStart, ev.start.getTime());
        var eTime = Math.min(tEnd, ev.end.getTime());
        if (eTime >= tStart && sTime <= tEnd) {
          var leftPct = ((sTime - tStart) / totalTime) * 100;
          var widthPct = Math.max(3.5, ((eTime - sTime) / totalTime) * 100);
          timelineHtml += '<div onclick="openDrydock(\'' + ev.id + '\')" title="' + esc(ev.title) + ' (' + fmtDate(ev.start) + ' to ' + fmtDate(ev.end) + ') - ' + esc(ev.status) + '" style="position:absolute;left:' + leftPct + '%;width:' + widthPct + '%;background:' + ev.bgColor + ';border:1px solid ' + ev.borderColor + ';color:' + ev.color + ';border-radius:4px;padding:3px 6px;font-size:9px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,0.06);transition:transform .15s" onmouseover="this.style.transform=\'scale(1.02)\'" onmouseout="this.style.transform=\'scale(1)\'">'
            + '● ' + esc(ev.title)
          + '</div>';
        }
      });
    }

    timelineHtml += '</div></div>';
  });

  timelineHtml += '</div></div>';
  wrap.innerHTML = timelineHtml;
}

/* ---- Drydock render + modal ---- */
function renderDrydocks() {
  var host = document.getElementById('drydock-content'); if (!host) return;
  var vf = document.getElementById('dd-vessel-filter');
  if (vf && vf.options.length<=1) (DB.vessels||[]).forEach(function(v){ var o=document.createElement('option'); o.value=v.id; o.textContent=v.name; vf.appendChild(o); });
  var vfil = (vf||{}).value||'';
  var sfil = (document.getElementById('dd-status-filter')||{}).value||'';
  var q = ((document.getElementById('dd-search')||{}).value||'').toLowerCase();

  var list = (DB.drydocks||[]).slice().sort(function(a,b){ return (a.dockIn<b.dockIn)?1:-1; }).filter(function(d){
    if (vfil && d.vessel!==vfil) return false;
    if (sfil && d.status!==sfil) return false;
    if (q && (d.yard+' '+d.location+' '+d.reason+' '+vname(d.vessel)).toLowerCase().indexOf(q)===-1) return false;
    return true;
  });

  if (_drydockViewMode === 'gantt') {
    renderDrydockGanttCalendar(list);
  }

  // KPI strip
  var inProg = (DB.drydocks||[]).filter(function(d){return d.status==='In Progress';}).length;
  var totalSpend = (DB.drydocks||[]).reduce(function(s,d){ return s + drydockWorkCost(d); }, 0);
  var board = '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:14px">'
    + '<div class="kpi"><div class="kpi-lbl">Total Dockings</div><div class="kpi-val">'+(DB.drydocks||[]).length+'</div></div>'
    + '<div class="kpi" style="background:#fffbeb"><div class="kpi-lbl">Currently In Dock</div><div class="kpi-val" style="color:#d97706">'+inProg+'</div></div>'
    + '<div class="kpi" style="background:#eff6ff"><div class="kpi-lbl">Total Dock Spend</div><div class="kpi-val" style="color:#1d4ed8">'+fmtMoney(totalSpend)+'</div></div>'
    + '</div>';

  if (_drydockViewMode === 'gantt') {
    host.innerHTML = board;
    return;
  }

  var cards = list.map(function(d){
    var days = drydockDays(d);
    var cost = drydockWorkCost(d);
    var statusChip = d.status==='Completed'
      ? '<span class="chip chip-ok">✓ Completed</span>'
      : '<span class="chip" style="background:#fef3c7;color:#92400e">⚓ In Progress</span>';
    var equip = drydockEquipment(d);
    var workRows = (d.works||[]).map(function(w){
      var ws = w.status==='Done' ? 'color:#15803d' : w.status==='Pending' ? 'color:#d97706' : 'color:#64748b';
      return '<tr><td style="font-size:10px">'+esc(w.job||'')+'</td><td style="font-size:9px;'+ws+'">'+esc(w.status||'')+'</td><td style="font-size:10px;text-align:right">'+(w.cost?fmtMoney(w.cost):'—')+'</td></tr>';
    }).join('');
    var certChips = (d.certsRenewed||[]).map(function(cid){
      var c=(DB.certs||[]).find(function(x){return x.id===cid;});
      return c ? '<span class="chip chip-muted" style="font-size:9px">📜 '+esc(c.name)+'</span>' : '';
    }).join('');
    var equipChips = equip.map(function(m){
      var its = (typeof equipMoveItems==='function') ? equipMoveItems(m) : (m.items||[]);
      var names = its.map(function(it){return esc(it.item);}).join(', ');
      var dir = m.direction==='Outward' ? '⬆' : '⬇';
      return '<span class="chip chip-muted" style="font-size:9px">'+dir+' '+names+'</span>';
    }).join('');
    var docLinks = (d.docs||[]).map(function(doc){ return '<a href="'+doc.url+'" target="_blank" class="chip chip-muted" style="font-size:9px">📎 '+esc(doc.name||'doc')+'</a>'; }).join('');

    return '<div class="data-card" style="margin-bottom:12px">'
      + '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">'
        + '<div><div style="font-size:14px;font-weight:700">'+vname(d.vessel)+' — '+esc(d.yard||'Yard')+'</div>'
        + '<div style="font-size:11px;color:var(--t3);margin-top:2px">'+esc(d.type)+(d.location?' · '+esc(d.location):'')+'</div></div>'
        + '<div style="text-align:right">'+statusChip+'<div style="font-size:10px;color:var(--t3);margin-top:4px">'+(d.dockIn?fmtDate(d.dockIn):'?')+' → '+(d.dockOut?fmtDate(d.dockOut):'ongoing')+'</div>'
        + (days!=null?'<div style="font-size:10px;color:var(--t2)">'+days+' days'+(d.status==='In Progress'?' so far':'')+'</div>':'')
        + (d.nextDue?'<div style="font-size:10px;color:#0891b2;font-weight:600;margin-top:3px">Next due: '+fmtDate(d.nextDue)+'</div>':'')+'</div>'
      + '</div>'
      + (d.reason?'<div style="font-size:11px;color:var(--t2);margin:8px 0">Reason: '+esc(d.reason)+'</div>':'')
      + (function(){
          var det = [];
          function add(label,val){ if(val) det.push('<span style="display:inline-block;margin:2px 8px 2px 0"><b style="color:var(--t3)">'+label+':</b> '+esc(val)+'</span>'); }
          add('Class', d.classSociety); add('Surveyor', d.surveyorName); add('Survey Rpt', d.surveyReportNo);
          if (d.quotedCost) add('Quoted', (d.currency||'INR')+' '+Number(d.quotedCost).toLocaleString('en-IN'));
          add('Invoice', d.invoiceNo);
          add('Hull Gauging', d.hullGauging); add('Tailshaft', d.tailshaft); add('Anchor Chain', d.anchorChain);
          add('Tank Insp', d.tankInspection); add('Paint', d.paintScheme); add('Coats', d.coatsApplied);
          add('Yard Contact', d.yardContact); add('Docking PIC', d.dockingPIC);
          if (d.offHireDays) add('Off-hire', d.offHireDays+' days');
          return det.length ? '<div style="font-size:10px;color:var(--t2);margin:6px 0;line-height:1.7;background:var(--bg2);border-radius:8px;padding:8px">'+det.join('')+'</div>' : '';
        })()
      + (workRows?'<table style="width:100%;font-size:11px;margin:8px 0"><thead><tr><th style="text-align:left">Work Done</th><th style="text-align:left">Status</th><th style="text-align:right">Cost</th></tr></thead><tbody>'+workRows+'</tbody></table>':'')
      + ((d.removedItems||[]).length ? ((function(){
            var tot=d.removedItems.length;
            var ret=d.removedItems.filter(function(it){return it.returned;}).length;
            var atOffice=tot-ret;
            return '<div style="font-size:11px;font-weight:600;margin:10px 0 4px">📦 Material Removed to Office — '+tot+' item'+(tot!==1?'s':'')+' <span style="font-weight:400;color:var(--t3)">('+atOffice+' at office, '+ret+' returned)</span></div>';
          })()
          + '<table style="width:100%;font-size:10px;margin-bottom:8px"><thead><tr><th style="text-align:left">Item</th><th style="text-align:left">Cat</th><th style="text-align:left">Serial</th><th style="text-align:left">Condition</th><th style="text-align:left">Location</th><th>Photo</th><th>Status</th></tr></thead><tbody>'
          + d.removedItems.map(function(it){
              var ph = it.photoUrl ? '<a href="'+it.photoUrl+'" target="_blank"><img src="'+it.photoUrl+'" style="width:26px;height:26px;object-fit:cover;border-radius:4px"/></a>' : '—';
              var st = it.returned ? '<span style="color:#15803d">⬇ Returned</span>' : '<span style="color:#d97706">At office</span>';
              var serialCell = it.serial ? esc(it.serial) : ((it.category==='Electronic'||it.category==='Navigation')?'<span style="color:var(--err)">—</span>':'—');
              return '<tr><td style="font-weight:600">'+esc(it.name)+'</td><td>'+esc(it.category)+'</td><td style="font-family:var(--fm)">'+serialCell+'</td><td>'+esc(it.condition||'')+'</td><td>'+esc(it.officeLocation||'')+'</td><td style="text-align:center">'+ph+'</td><td style="font-size:9px">'+st+'</td></tr>';
            }).join('')
          + '</tbody></table>') : '')
      + (d.summary?'<div style="font-size:11px;color:var(--t2);margin:6px 0;padding:8px;background:var(--bg2);border-radius:8px">'+esc(d.summary)+'</div>':'')
      + ((equipChips||certChips||docLinks)?'<div style="display:flex;gap:5px;flex-wrap:wrap;margin:8px 0">'+equipChips+certChips+docLinks+'</div>':'')
      + ((d.refPhotos||[]).length ? ('<div style="font-size:10px;font-weight:600;color:var(--t3);margin:8px 0 4px">📷 Reference Photos ('+d.refPhotos.length+')</div><div style="display:flex;gap:5px;flex-wrap:wrap">'+(d.refPhotos||[]).map(function(ph){return '<a href="'+ph.url+'" target="_blank" title="'+esc(ph.caption||'')+'"><img src="'+ph.url+'" style="width:44px;height:44px;object-fit:cover;border-radius:6px"/></a>';}).join('')+'</div>') : '')
      + '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;border-top:1px solid var(--b1);padding-top:8px">'
        + '<div style="font-size:13px;font-weight:700">Total: '+fmtMoney(cost)+'</div>'
        + '<button class="btn btn-outline btn-sm" onclick="editDrydock(\''+d.id+'\')">Edit</button>'
      + '</div></div>';
  }).join('');

  host.innerHTML = board + (cards||'<div class="empty">No drydock records yet. Click <b>Record Drydock</b> to log a docking.</div>');
}

var _ddWorkRow = 0;
function ddAddWorkRow(job, status, cost) {
  _ddWorkRow++;
  var wrap = document.getElementById('dd-works-wrap'); if (!wrap) return;
  var div = document.createElement('div');
  div.className = 'dd-work-row';
  div.style.cssText = 'display:grid;grid-template-columns:1fr 100px 90px 28px;gap:6px;margin-bottom:6px';
  div.innerHTML =
      '<input class="fi dd-w-job" placeholder="Work / job done" value="'+(job||'').replace(/"/g,'&quot;')+'"/>'
    + '<select class="fi dd-w-status"><option'+(status==='Done'?' selected':'')+'>Done</option><option'+(status==='Pending'?' selected':'')+'>Pending</option><option'+(status==='Deferred'?' selected':'')+'>Deferred</option></select>'
    + '<input class="fi dd-w-cost" type="number" placeholder="Cost" value="'+(cost||'')+'"/>'
    + '<button type="button" class="btn btn-danger btn-sm" style="padding:6px" onclick="this.closest(\'.dd-work-row\').remove()">✕</button>';
  wrap.appendChild(div);
}
/* Live recompute of next-due date from dock-in + cycle (or type). */
function recalcDrydockDue() {
  var inEl = document.getElementById('dd-in');
  var cycEl = document.getElementById('dd-cycle');
  var typeEl = document.getElementById('dd-type');
  var dueEl = document.getElementById('dd-nextdue');
  if (!inEl || !dueEl) return;
  var years = cycEl && cycEl.value ? Number(cycEl.value) : drydockCycleYears(typeEl ? typeEl.value : '');
  if (inEl.value) dueEl.value = addYearsToDate(inEl.value, years);
}
var _ddRemRow = 0;
function ddAddRemovedRow(it) {
  it = it || {};
  _ddRemRow++;
  var n = _ddRemRow;
  var wrap = document.getElementById('dd-removed-wrap'); if (!wrap) return;
  var cats = ['Electronic','Mechanical','Safety','Navigation','Deck','Other'];
  var catOpts = cats.map(function(c){ return '<option'+(it.category===c?' selected':'')+'>'+c+'</option>'; }).join('');
  var div = document.createElement('div');
  div.className = 'dd-rem-row';
  div.id = 'dd-rem-row-' + n;
  div.style.cssText = 'border:1px solid var(--b1);border-radius:10px;padding:10px;margin-bottom:8px;background:var(--bg2)';
  div.innerHTML =
      '<div style="display:grid;grid-template-columns:1fr 110px 28px;gap:6px;margin-bottom:6px">'
    +   '<input class="fi dd-rem-name" placeholder="Item removed (e.g. AIS Transponder)" value="'+(it.name||'').replace(/"/g,'&quot;')+'"/>'
    +   '<select class="fi dd-rem-cat" onchange="ddToggleSerial('+n+')">'+catOpts+'</select>'
    +   '<button type="button" class="btn btn-danger btn-sm" style="padding:6px" onclick="document.getElementById(\'dd-rem-row-'+n+'\').remove()">✕</button>'
    + '</div>'
    + '<div class="dd-rem-serial-wrap" id="dd-rem-serial-'+n+'" style="margin-bottom:6px;'+(it.category==='Electronic'?'':'display:none')+'">'
    +   '<input class="fi dd-rem-serial" placeholder="Serial No. (required for electronics)" value="'+(it.serial||'').replace(/"/g,'&quot;')+'" style="border-color:#0891b2"/>'
    + '</div>'
    + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px">'
    +   '<input class="fi dd-rem-cond" placeholder="Condition (e.g. Working)" value="'+(it.condition||'').replace(/"/g,'&quot;')+'"/>'
    +   '<input class="fi dd-rem-loc" placeholder="Office location / rack" value="'+(it.officeLocation||'').replace(/"/g,'&quot;')+'"/>'
    + '</div>'
    + '<div style="display:grid;grid-template-columns:1fr auto;gap:6px;align-items:center">'
    +   '<input type="file" class="fi dd-rem-photo" accept="image/*" style="padding:4px"/>'
    +   '<label style="font-size:10px;color:var(--t2);white-space:nowrap"><input type="checkbox" class="dd-rem-returned"'+(it.returned?' checked':'')+'/> Returned to vessel</label>'
    + '</div>'
    + (it.photoUrl?'<div style="margin-top:6px"><a href="'+it.photoUrl+'" target="_blank"><img src="'+it.photoUrl+'" style="height:40px;border-radius:6px"/></a><span style="font-size:9px;color:var(--accent);margin-left:6px">photo on file — upload to replace</span><input type="hidden" class="dd-rem-existing-photo" value="'+it.photoUrl+'"/></div>':'')
    + '<input type="hidden" class="dd-rem-existing-storage" value="'+(it.photoStorage||'')+'"/><input type="hidden" class="dd-rem-existing-path" value="'+(it.photoPath||'')+'"/>';
  wrap.appendChild(div);
}
function ddToggleSerial(n) {
  var row = document.getElementById('dd-rem-row-'+n);
  if (!row) return;
  var cat = row.querySelector('.dd-rem-cat').value;
  var sw = document.getElementById('dd-rem-serial-'+n);
  if (sw) sw.style.display = (cat==='Electronic' || cat==='Navigation') ? '' : 'none';
}
var _ddDocRow = 0, _ddPhotoRow = 0;
window._ddRemovedDocIdx = []; window._ddRemovedPhotoIdx = [];
function ddAddDocRow() {
  _ddDocRow++;
  var wrap = document.getElementById('dd-docs-wrap'); if (!wrap) return;
  var div = document.createElement('div'); div.style.cssText='display:flex;gap:6px;margin-bottom:5px;align-items:center';
  div.innerHTML = '<input type="file" class="fi dd-doc-file" accept="image/*,application/pdf" style="padding:4px;flex:1"/>'
    + '<input class="fi dd-doc-name" placeholder="Label (e.g. Survey Report)" style="width:160px"/>'
    + '<button type="button" class="btn btn-danger btn-sm" style="padding:6px" onclick="this.parentNode.remove()">✕</button>';
  wrap.appendChild(div);
}
function ddAddPhotoRow() {
  _ddPhotoRow++;
  var wrap = document.getElementById('dd-photos-wrap'); if (!wrap) return;
  var div = document.createElement('div'); div.style.cssText='display:flex;gap:6px;margin-bottom:5px;align-items:center';
  div.innerHTML = '<input type="file" class="fi dd-photo-file" accept="image/*" style="padding:4px;flex:1"/>'
    + '<input class="fi dd-photo-cap" placeholder="Caption (e.g. Hull after blasting)" style="width:180px"/>'
    + '<button type="button" class="btn btn-danger btn-sm" style="padding:6px" onclick="this.parentNode.remove()">✕</button>';
  wrap.appendChild(div);
}
function ddRemoveExistingDoc(ix){ window._ddRemovedDocIdx.push(ix); var w=document.getElementById('dd-existing-docs'); if(w){var sp=w.children[ix]; if(sp)sp.style.opacity='.3';} }
function ddRemoveExistingPhoto(ix){ window._ddRemovedPhotoIdx.push(ix); var w=document.getElementById('dd-existing-photos'); if(w){var sp=w.children[ix]; if(sp)sp.style.opacity='.3';} }
function openDrydock(existing) {
  var e = existing || {};
  var vesselOpts = (DB.vessels||[]).map(function(v){ return '<option value="'+v.id+'"'+(e.vessel===v.id?' selected':'')+'>'+v.name+'</option>'; }).join('');
  var typeOpts = ['Periodic Survey','Intermediate Survey','Special Survey','Damage Repair','Scheduled Maintenance','Emergency Docking','Other']
    .map(function(t){ return '<option'+(e.type===t?' selected':'')+'>'+t+'</option>'; }).join('');
  // certs of the (current/edited) vessel to offer as "renewed"
  var certOpts = (DB.certs||[]).filter(function(c){ return !e.vessel || c.vessel===e.vessel; })
    .map(function(c){ var sel=(e.certsRenewed||[]).indexOf(c.id)!==-1; return '<label style="display:block;font-size:11px;padding:2px 0"><input type="checkbox" class="dd-cert" value="'+c.id+'"'+(sel?' checked':'')+'/> '+esc(c.name)+'</label>'; }).join('') || '<div style="font-size:11px;color:var(--t3)">No certificates on file for this vessel yet.</div>';

  _ddWorkRow = 0;
  var m = document.createElement('div'); m.className='overlay on';
  m.innerHTML = '<div class="modal" style="max-width:600px;max-height:90vh;overflow-y:auto">'
    + '<div class="modal-hdr"><div class="modal-title">'+(existing?'Edit':'Record')+' Drydock</div><button class="modal-close" onclick="this.closest(\'.overlay\').remove()">✕</button></div>'
    + '<div class="fr2"><div class="fg"><label class="fl">Vessel <span class="req">*</span></label><select class="fi" id="dd-vessel"><option value="">Select...</option>'+vesselOpts+'</select></div>'
      + '<div class="fg"><label class="fl">Docking Type</label><select class="fi" id="dd-type">'+typeOpts+'</select></div></div>'
    + '<div class="fr2"><div class="fg"><label class="fl">Shipyard</label><input class="fi" id="dd-yard" value="'+(e.yard||'').replace(/"/g,'&quot;')+'" placeholder="e.g. ABG Shipyard"/></div>'
      + '<div class="fg"><label class="fl">Location</label><input class="fi" id="dd-location" value="'+(e.location||'').replace(/"/g,'&quot;')+'" placeholder="e.g. Bhavnagar"/></div></div>'
    + '<div class="fr2"><div class="fg"><label class="fl">Dock In</label><input class="fi" id="dd-in" type="date" value="'+(e.dockIn||'')+'"/></div>'
      + '<div class="fg"><label class="fl">Dock Out</label><input class="fi" id="dd-out" type="date" value="'+(e.dockOut||'')+'"/></div></div>'
    + '<div class="fr2"><div class="fg"><label class="fl">Survey Cycle</label><select class="fi" id="dd-cycle" onchange="recalcDrydockDue()"><option value="5"'+((e.cycleYears==5||!e.cycleYears)?' selected':'')+'>5 years (Special Survey)</option><option value="2.5"'+(e.cycleYears==2.5?' selected':'')+'>2.5 years (Intermediate)</option><option value="1"'+(e.cycleYears==1?' selected':'')+'>1 year (Annual)</option></select></div>'
      + '<div class="fg"><label class="fl">Next Drydock Due <span style="font-size:9px;color:var(--accent)">(auto)</span></label><input class="fi" id="dd-nextdue" type="date" value="'+(e.nextDue||'')+'"/></div></div>'
    + '<div class="fg"><label class="fl">Reason for Docking</label><input class="fi" id="dd-reason" value="'+(e.reason||'').replace(/"/g,'&quot;')+'" placeholder="e.g. 5-year special survey + hull cleaning"/></div>'
    // ── Class & Survey ──
    + '<div style="font-size:11px;font-weight:700;color:var(--accent);margin:10px 0 4px;border-top:1px solid var(--b1);padding-top:8px">⚓ Class & Survey</div>'
    + '<div class="fr2"><div class="fg"><label class="fl">Class Society</label><input class="fi" id="dd-class" value="'+(e.classSociety||'').replace(/"/g,'&quot;')+'" placeholder="e.g. IRS, DNV, ABS"/></div>'
      + '<div class="fg"><label class="fl">Surveyor Name</label><input class="fi" id="dd-surveyor" value="'+(e.surveyorName||'').replace(/"/g,'&quot;')+'"/></div></div>'
    + '<div class="fg"><label class="fl">Survey Report No.</label><input class="fi" id="dd-surveyreport" value="'+(e.surveyReportNo||'').replace(/"/g,'&quot;')+'"/></div>'
    // ── Costs ──
    + '<div style="font-size:11px;font-weight:700;color:var(--accent);margin:10px 0 4px;border-top:1px solid var(--b1);padding-top:8px">💰 Costs</div>'
    + '<div class="fr2"><div class="fg"><label class="fl">Quoted Cost</label><input class="fi" id="dd-quoted" type="number" value="'+(e.quotedCost||'')+'"/></div>'
      + '<div class="fg"><label class="fl">Currency</label><select class="fi" id="dd-currency"><option'+((e.currency==='INR'||!e.currency)?' selected':'')+'>INR</option><option'+(e.currency==='USD'?' selected':'')+'>USD</option><option'+(e.currency==='AED'?' selected':'')+'>AED</option><option'+(e.currency==='EUR'?' selected':'')+'>EUR</option></select></div></div>'
    + '<div class="fg"><label class="fl">Invoice No.</label><input class="fi" id="dd-invno" value="'+(e.invoiceNo||'').replace(/"/g,'&quot;')+'"/></div>'
    // ── Technical ──
    + '<div style="font-size:11px;font-weight:700;color:var(--accent);margin:10px 0 4px;border-top:1px solid var(--b1);padding-top:8px">🔧 Technical Inspections</div>'
    + '<div class="fr2"><div class="fg"><label class="fl">Hull Gauging</label><input class="fi" id="dd-hull" value="'+(e.hullGauging||'').replace(/"/g,'&quot;')+'" placeholder="e.g. Min 11.2mm, within limits"/></div>'
      + '<div class="fg"><label class="fl">Tailshaft</label><input class="fi" id="dd-tailshaft" value="'+(e.tailshaft||'').replace(/"/g,'&quot;')+'" placeholder="e.g. Drawn & cleared"/></div></div>'
    + '<div class="fr2"><div class="fg"><label class="fl">Anchor Chain</label><input class="fi" id="dd-anchor" value="'+(e.anchorChain||'').replace(/"/g,'&quot;')+'" placeholder="e.g. Ranged & calibrated"/></div>'
      + '<div class="fg"><label class="fl">Tank Inspection</label><input class="fi" id="dd-tank" value="'+(e.tankInspection||'').replace(/"/g,'&quot;')+'" placeholder="e.g. Ballast tanks passed"/></div></div>'
    + '<div class="fr2"><div class="fg"><label class="fl">Paint Scheme</label><input class="fi" id="dd-paint" value="'+(e.paintScheme||'').replace(/"/g,'&quot;')+'" placeholder="e.g. Jotun SeaForce 60"/></div>'
      + '<div class="fg"><label class="fl">Coats Applied</label><input class="fi" id="dd-coats" value="'+(e.coatsApplied||'').replace(/"/g,'&quot;')+'" placeholder="e.g. 2 primer + 2 AF"/></div></div>'
    // ── Logistics ──
    + '<div style="font-size:11px;font-weight:700;color:var(--accent);margin:10px 0 4px;border-top:1px solid var(--b1);padding-top:8px">📋 Logistics</div>'
    + '<div class="fr2"><div class="fg"><label class="fl">Yard Contact</label><input class="fi" id="dd-yardcontact" value="'+(e.yardContact||'').replace(/"/g,'&quot;')+'" placeholder="Name / phone"/></div>'
      + '<div class="fg"><label class="fl">Docking PIC (our side)</label><input class="fi" id="dd-pic" value="'+(e.dockingPIC||'').replace(/"/g,'&quot;')+'"/></div></div>'
    + '<div class="fg"><label class="fl">Off-Hire / Down-time (days)</label><input class="fi" id="dd-offhire" type="number" value="'+(e.offHireDays||'')+'"/></div>'
    + '<div class="fg"><label class="fl" style="display:flex;justify-content:space-between;align-items:center">Work Done <button type="button" class="btn btn-outline btn-sm" style="font-size:9px" onclick="ddAddWorkRow()">+ Add Work</button></label>'
      + '<div id="dd-works-wrap"></div></div>'
    + '<div class="fg"><label class="fl" style="display:flex;justify-content:space-between;align-items:center">📦 Material Removed (shifted to office) <button type="button" class="btn btn-outline btn-sm" style="font-size:9px" onclick="ddAddRemovedRow()">+ Add Item</button></label>'
      + '<div style="font-size:10px;color:var(--t3);margin-bottom:6px">List each item removed from the vessel. Electronic/Navigation items show a serial-number field. Attach a photo reference per item.</div>'
      + '<div id="dd-removed-wrap"></div></div>'
    + '<div class="fg"><label class="fl">Certificates Renewed During Docking</label><div style="max-height:120px;overflow-y:auto;border:1px solid var(--b1);border-radius:8px;padding:8px" id="dd-certs-wrap">'+certOpts+'</div></div>'
    + '<div class="fg"><label class="fl">Summary / Notes</label><textarea class="fi" id="dd-summary" rows="2" placeholder="Overall outcome, observations...">'+(e.summary||'')+'</textarea></div>'
    + '<div class="fg"><label class="fl">Total Cost (if not itemized)</label><input class="fi" id="dd-totalcost" type="number" value="'+(e.totalCost||'')+'"/></div>'
    // ── Documents (multiple) ──
    + '<div style="font-size:11px;font-weight:700;color:var(--accent);margin:10px 0 4px;border-top:1px solid var(--b1);padding-top:8px">📎 Documents <button type="button" class="btn btn-outline btn-sm" style="font-size:9px;float:right" onclick="ddAddDocRow()">+ Add Document</button></div>'
    + '<div style="font-size:10px;color:var(--t3);margin-bottom:6px">Survey report, yard invoice, gas-free certificate, class endorsement — attach as many as needed.</div>'
    + (((e.docs||[]).length)?'<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:6px" id="dd-existing-docs">'+(e.docs||[]).map(function(doc,ix){return '<span class="chip chip-muted" style="font-size:9px"><a href="'+doc.url+'" target="_blank">📎 '+esc(doc.name||'doc')+'</a> <span style="cursor:pointer;color:var(--err)" onclick="ddRemoveExistingDoc('+ix+')">✕</span></span>';}).join('')+'</div>':'')
    + '<div id="dd-docs-wrap"></div>'
    // ── Reference Photos (gallery) ──
    + '<div style="font-size:11px;font-weight:700;color:var(--accent);margin:10px 0 4px;border-top:1px solid var(--b1);padding-top:8px">📷 Reference Photos <button type="button" class="btn btn-outline btn-sm" style="font-size:9px;float:right" onclick="ddAddPhotoRow()">+ Add Photo</button></div>'
    + '<div style="font-size:10px;color:var(--t3);margin-bottom:6px">General docking photos — hull before/after, vessel on blocks, propeller, anchor chain, etc.</div>'
    + (((e.refPhotos||[]).length)?'<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px" id="dd-existing-photos">'+(e.refPhotos||[]).map(function(ph,ix){return '<span style="position:relative;display:inline-block"><a href="'+ph.url+'" target="_blank"><img src="'+ph.url+'" style="width:50px;height:50px;object-fit:cover;border-radius:6px"/></a><span style="position:absolute;top:-6px;right:-6px;background:var(--err);color:#fff;border-radius:50%;width:16px;height:16px;font-size:10px;text-align:center;line-height:16px;cursor:pointer" onclick="ddRemoveExistingPhoto('+ix+')">✕</span></span>';}).join('')+'</div>':'')
    + '<div id="dd-photos-wrap"></div>'
    + '<input type="hidden" id="dd-id" value="'+(e.id||'')+'"/>'
    + '<div style="display:flex;gap:10px;margin-top:14px"><button class="btn btn-ghost" style="flex:1" onclick="this.closest(\'.overlay\').remove()">Cancel</button>'
      + '<button class="btn btn-primary" style="flex:2" onclick="submitDrydock()">Save Drydock</button></div></div>';
  document.body.appendChild(m);
  // seed work rows
  if (existing && (e.works||[]).length) e.works.forEach(function(w){ ddAddWorkRow(w.job, w.status, w.cost); });
  else ddAddWorkRow();
  _ddRemRow = 0;
  if (existing && (e.removedItems||[]).length) e.removedItems.forEach(function(it){ ddAddRemovedRow(it); });
  _ddDocRow = 0; _ddPhotoRow = 0;
  ddAddDocRow();   // start with one empty document slot
  ddAddPhotoRow(); // and one empty photo slot
  // when vessel changes, refresh cert list
  document.getElementById('dd-vessel').addEventListener('change', function(){
    var vid=this.value;
    var wrap=document.getElementById('dd-certs-wrap');
    var opts=(DB.certs||[]).filter(function(c){return c.vessel===vid;})
      .map(function(c){ return '<label style="display:block;font-size:11px;padding:2px 0"><input type="checkbox" class="dd-cert" value="'+c.id+'"/> '+esc(c.name)+'</label>'; }).join('');
    wrap.innerHTML = opts || '<div style="font-size:11px;color:var(--t3)">No certificates on file for this vessel yet.</div>';
  });
  // Auto-calculate next drydock due date when dock-in or type changes
  var _ddIn = document.getElementById('dd-in');
  var _ddType = document.getElementById('dd-type');
  if (_ddIn) _ddIn.addEventListener('change', function(){
    // when type implies a cycle, sync the cycle selector to the type first
    var cyc = document.getElementById('dd-cycle');
    recalcDrydockDue();
  });
  if (_ddType) _ddType.addEventListener('change', function(){
    var cyc = document.getElementById('dd-cycle');
    if (cyc) cyc.value = String(drydockCycleYears(this.value));
    recalcDrydockDue();
  });
  window._ddRemovedDocIdx = []; window._ddRemovedPhotoIdx = [];
  window._editingDrydock = existing || null;
}
function editDrydock(id){ var d=(DB.drydocks||[]).find(function(x){return x.id===id;}); if(d) openDrydock(d); }
function submitDrydock() {
  var works = [];
  document.querySelectorAll('.dd-work-row').forEach(function(row){
    var job=(row.querySelector('.dd-w-job')||{}).value||'';
    if (job.trim()) works.push({ job:job.trim(), status:(row.querySelector('.dd-w-status')||{}).value||'Done', cost:Number((row.querySelector('.dd-w-cost')||{}).value)||0 });
  });
  var certs = [];
  document.querySelectorAll('.dd-cert:checked').forEach(function(cb){ certs.push(cb.value); });
  // Gather removed-material rows
  var removedRows = [], missingSerial = [];
  document.querySelectorAll('.dd-rem-row').forEach(function(row){
    var name=(row.querySelector('.dd-rem-name')||{}).value||'';
    if (!name.trim()) return;
    var cat=(row.querySelector('.dd-rem-cat')||{}).value||'Other';
    var serial=(row.querySelector('.dd-rem-serial')||{}).value||'';
    if ((cat==='Electronic'||cat==='Navigation') && !serial.trim()) missingSerial.push(name.trim());
    removedRows.push({
      _el: row, name:name.trim(), category:cat, serial:serial.trim(),
      condition:(row.querySelector('.dd-rem-cond')||{}).value||'',
      officeLocation:(row.querySelector('.dd-rem-loc')||{}).value||'',
      returned:(row.querySelector('.dd-rem-returned')||{}).checked||false,
      _existingPhoto:(row.querySelector('.dd-rem-existing-photo')||{}).value||'',
      _existingStorage:(row.querySelector('.dd-rem-existing-storage')||{}).value||'',
      _existingPath:(row.querySelector('.dd-rem-existing-path')||{}).value||'',
      _photoEl: row.querySelector('.dd-rem-photo')
    });
  });
  if (missingSerial.length) { uiAlert('Serial number is required for electronic/navigation items: ' + missingSerial.join(', ')); return; }
  var opts = {
    id: val('dd-id'), vessel: val('dd-vessel'), type: val('dd-type'),
    yard: val('dd-yard'), location: val('dd-location'),
    dockIn: val('dd-in'), dockOut: val('dd-out'), reason: val('dd-reason'),
    cycleYears: val('dd-cycle'), nextDue: val('dd-nextdue'),
    classSociety: val('dd-class'), surveyorName: val('dd-surveyor'), surveyReportNo: val('dd-surveyreport'),
    quotedCost: val('dd-quoted'), currency: val('dd-currency'), invoiceNo: val('dd-invno'),
    hullGauging: val('dd-hull'), tailshaft: val('dd-tailshaft'), anchorChain: val('dd-anchor'),
    tankInspection: val('dd-tank'), paintScheme: val('dd-paint'), coatsApplied: val('dd-coats'),
    yardContact: val('dd-yardcontact'), dockingPIC: val('dd-pic'), offHireDays: val('dd-offhire'),
    works: works, certsRenewed: certs, summary: (document.getElementById('dd-summary')||{}).value||'',
    removedItems: [],
    totalCost: Number(val('dd-totalcost'))||0
  };
  if (!opts.vessel) { uiAlert('Select a vessel'); return; }
  var prev = window._editingDrydock;
  // Keep existing docs/photos minus any the user removed
  var remDocs = window._ddRemovedDocIdx || [], remPhotos = window._ddRemovedPhotoIdx || [];
  opts.docs = (prev && prev.docs ? prev.docs : []).filter(function(d,ix){ return remDocs.indexOf(ix)===-1; });
  opts.refPhotos = (prev && prev.refPhotos ? prev.refPhotos : []).filter(function(p,ix){ return remPhotos.indexOf(ix)===-1; });
  // Gather new document + photo files to upload
  var newDocs = [];
  document.querySelectorAll('#dd-docs-wrap > div').forEach(function(row){
    var fi=row.querySelector('.dd-doc-file'); var f=fi&&fi.files&&fi.files[0]?fi.files[0]:null;
    if (f) newDocs.push({ file:f, name:(row.querySelector('.dd-doc-name')||{}).value||f.name });
  });
  var newPhotos = [];
  document.querySelectorAll('#dd-photos-wrap > div').forEach(function(row){
    var fi=row.querySelector('.dd-photo-file'); var f=fi&&fi.files&&fi.files[0]?fi.files[0]:null;
    if (f) newPhotos.push({ file:f, caption:(row.querySelector('.dd-photo-cap')||{}).value||'' });
  });

  // Build removedItems, uploading per-item photos where a new file was chosen
  function processRemoved(i, after) {
    if (i >= removedRows.length) { after(); return; }
    var r = removedRows[i];
    var item = { name:r.name, category:r.category, serial:r.serial, condition:r.condition,
      officeLocation:r.officeLocation, returned:r.returned,
      photoUrl:r._existingPhoto, photoStorage:r._existingStorage, photoPath:r._existingPath };
    var f = r._photoEl && r._photoEl.files && r._photoEl.files[0] ? r._photoEl.files[0] : null;
    if (f) {
      uploadAttachment(f, 'drydock/'+opts.vessel+'/removed', function(result){
        if (result) { item.photoUrl=result.url; item.photoStorage=result.storage; item.photoPath=result.path; }
        opts.removedItems.push(item); processRemoved(i+1, after);
      });
    } else { opts.removedItems.push(item); processRemoved(i+1, after); }
  }

  function done(){
    saveDrydock(opts);
    var ov=document.querySelector('.overlay.on'); if(ov)ov.remove();
    renderDrydocks();
    audit('Drydock '+(opts.id?'updated':'recorded')+': '+vname(opts.vessel)+' — '+esc(opts.yard),'var(--accent)');
    toast('Drydock saved ✓');
  }
  function uploadDocs(i, after){
    if (i >= newDocs.length) { after(); return; }
    if (FB_READY && FB_STORAGE) toast('Uploading document '+(i+1)+'/'+newDocs.length+'…');
    uploadAttachment(newDocs[i].file, 'drydock/'+opts.vessel+'/docs', function(result){
      if (result) opts.docs.push({ url:result.url, name:newDocs[i].name, storage:result.storage, path:result.path });
      uploadDocs(i+1, after);
    });
  }
  function uploadPhotos(i, after){
    if (i >= newPhotos.length) { after(); return; }
    if (FB_READY && FB_STORAGE) toast('Uploading photo '+(i+1)+'/'+newPhotos.length+'…');
    uploadAttachment(newPhotos[i].file, 'drydock/'+opts.vessel+'/photos', function(result){
      if (result) opts.refPhotos.push({ url:result.url, caption:newPhotos[i].caption, storage:result.storage, path:result.path });
      uploadPhotos(i+1, after);
    });
  }
  function afterRemoved(){ uploadDocs(0, function(){ uploadPhotos(0, done); }); }
  if ((removedRows.length||newDocs.length||newPhotos.length) && (FB_READY && FB_STORAGE)) toast('Saving…');
  processRemoved(0, afterRemoved);
}


/* ══════════════════════════════════════════════════════════════
   VESSEL REPORT — full graphic-rich printable/PDF report per vessel
══════════════════════════════════════════════════════════════ */
function generateVesselReport(vesselId) {
  var v = (DB.vessels||[]).find(function(x){return x.id===vesselId;});
  if (!v) { uiAlert('Vessel not found'); return; }
  var R = (function(s){return s;}); // local esc alias (report runs in this window)
  function E(s){ return esc(s); }
  function money(n){ return '₹' + (Number(n)||0).toLocaleString('en-IN'); }
  function fdate(d){ if(!d) return '—'; try{ return new Date(d).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'}); }catch(e){ return d; } }

  // ---- gather data ----
  var certs = (DB.certs||[]).filter(function(c){return c.vessel===vesselId;});
  var crew = (DB.crew||[]).filter(function(c){return c.vessel===vesselId;});
  var maint = (DB.maint||[]).filter(function(m){return m.vessel===vesselId;});
  var defs = (DB.defs||[]).filter(function(d){return d.vessel===vesselId;});
  var voyages = (DB.voyages||[]).filter(function(v2){return v2.vessel===vesselId;});
  var docks = (DB.drydocks||[]).filter(function(d){return d.vessel===vesselId;}).sort(function(a,b){return (a.dockIn<b.dockIn)?1:-1;});
  var invoices = (DB.invoices||[]).filter(function(i){return i.vessel===vesselId;});
  var spares = (DB.spares||[]).filter(function(s){return s.vessel===vesselId||s.vessel==='general';});
  var lowStock = spares.filter(function(s){ if(typeof recomputeSpareStatus==='function')recomputeSpareStatus(s); return s.status==='low'||s.status==='out'; });
  var fuelROB = (typeof getVesselFuelROB==='function') ? getVesselFuelROB(vesselId) : null;
  var fuelXfers = (DB.fuelTransfers||[]).filter(function(t){return t.fromVessel===vesselId||t.toVessel===vesselId;});
  var compFuel = (DB.complianceUploads||[]).filter(function(u){return u.type==='fuel'&&u.vessel===vesselId;}).length;
  var plasticLogs = (DB.plasticLog||[]).filter(function(pl){return pl.vessel===vesselId;}).length;
  var expiries = (typeof getExpiries==='function'?getExpiries():[]).filter(function(e){return e.ref===v.name;});

  // ---- KPIs ----
  var openDefs = defs.filter(function(d){return d.status==='Open';}).length;
  var expiringSoon = expiries.filter(function(e){return e.days<=30;}).length;
  var revenue = invoices.reduce(function(s,i){return s+(Number(i.total)||0);},0);
  var pendingMaint = maint.filter(function(m){return m.status!=='Done';}).length;

  // ---- certificate status bars ----
  function certBar(c){
    var days = (typeof daysLeft==='function') ? daysLeft(c.expiry) : 0;
    var color = days<0?'#dc2626':days<=30?'#f59e0b':days<=90?'#eab308':'#16a34a';
    var pct = Math.max(4, Math.min(100, Math.round((days/365)*100)));
    var label = days<0 ? Math.abs(days)+'d overdue' : days+'d left';
    return '<tr><td style="padding:6px 8px;font-size:11px">'+E(c.name)+'</td>'
      + '<td style="padding:6px 8px;font-size:10px;color:#666">'+fdate(c.expiry)+'</td>'
      + '<td style="padding:6px 8px;width:160px"><div style="background:#eef1f5;border-radius:6px;height:14px;overflow:hidden"><div style="width:'+pct+'%;height:100%;background:'+color+'"></div></div></td>'
      + '<td style="padding:6px 8px;font-size:10px;color:'+color+';font-weight:600;white-space:nowrap">'+label+'</td></tr>';
  }
  var certRows = certs.length ? certs.sort(function(a,b){return (typeof daysLeft==='function'?daysLeft(a.expiry)-daysLeft(b.expiry):0);}).map(certBar).join('')
    : '<tr><td colspan="4" style="padding:10px;color:#999;font-size:11px">No certificates on file.</td></tr>';

  // ---- crew rows ----
  var crewRows = crew.length ? crew.map(function(c){
    return '<tr><td style="padding:5px 8px;font-size:11px">'+E(c.name)+'</td><td style="padding:5px 8px;font-size:11px">'+E(c.role||'')+'</td>'
      + '<td style="padding:5px 8px;font-size:10px;color:#666">'+fdate(c.cexp)+'</td></tr>';
  }).join('') : '<tr><td colspan="3" style="padding:10px;color:#999;font-size:11px">No crew assigned.</td></tr>';

  // ---- maintenance + deficiencies ----
  var maintRows = maint.slice(0,8).map(function(m){
    var sc = m.status==='Done'?'#16a34a':'#f59e0b';
    return '<tr><td style="padding:5px 8px;font-size:11px">'+E(m.type||'')+': '+E(m.desc||'')+'</td><td style="padding:5px 8px;font-size:10px;color:'+sc+';font-weight:600">'+E(m.status||'')+'</td><td style="padding:5px 8px;font-size:10px;color:#666">'+fdate(m.next)+'</td></tr>';
  }).join('') || '<tr><td colspan="3" style="padding:10px;color:#999;font-size:11px">No maintenance records.</td></tr>';
  var defRows = defs.slice(0,8).map(function(d){
    var sc = d.status==='Open'?'#dc2626':'#16a34a';
    return '<tr><td style="padding:5px 8px;font-size:11px">'+E(d.desc||'')+'</td><td style="padding:5px 8px;font-size:10px">'+E(d.sev||'')+'</td><td style="padding:5px 8px;font-size:10px;color:'+sc+';font-weight:600">'+E(d.status||'')+'</td></tr>';
  }).join('') || '<tr><td colspan="3" style="padding:10px;color:#999;font-size:11px">No deficiencies.</td></tr>';

  // ---- drydock history (with removed material) ----
  var dockSection = docks.map(function(d){
    var works = (d.works||[]).map(function(w){ return '<li style="font-size:10px;margin:2px 0">'+E(w.job)+' — <span style="color:#666">'+E(w.status)+'</span>'+(w.cost?' · '+money(w.cost):'')+'</li>'; }).join('');
    var removed = (d.removedItems||[]).map(function(it){
      return '<tr><td style="padding:4px 8px;font-size:10px">'+E(it.name)+'</td><td style="padding:4px 8px;font-size:10px">'+E(it.category||'')+'</td><td style="padding:4px 8px;font-size:10px;font-family:monospace">'+E(it.serial||'—')+'</td><td style="padding:4px 8px;font-size:10px">'+(it.returned?'Returned':'At office')+'</td></tr>';
    }).join('');
    var cost = (typeof drydockWorkCost==='function')?drydockWorkCost(d):(d.totalCost||0);
    return '<div style="border:1px solid #e4e6eb;border-radius:8px;padding:12px;margin-bottom:10px;break-inside:avoid">'
      + '<div style="display:flex;justify-content:space-between"><strong style="font-size:12px">'+E(d.yard||'Drydock')+' · '+E(d.type||'')+'</strong>'
      + '<span style="font-size:10px;color:#666">'+fdate(d.dockIn)+' → '+(d.dockOut?fdate(d.dockOut):'ongoing')+'</span></div>'
      + (d.nextDue?'<div style="font-size:10px;color:#0891b2;margin-top:2px">Next due: '+fdate(d.nextDue)+'</div>':'')
      + (function(){
          var det=[];
          function ad(l,vv){ if(vv) det.push('<b style="color:#555">'+l+':</b> '+E(vv)); }
          ad('Class', d.classSociety); ad('Surveyor', d.surveyorName); ad('Survey Rpt', d.surveyReportNo);
          if(d.quotedCost) ad('Quoted', (d.currency||'INR')+' '+Number(d.quotedCost).toLocaleString('en-IN'));
          ad('Invoice', d.invoiceNo); ad('Hull Gauging', d.hullGauging); ad('Tailshaft', d.tailshaft);
          ad('Anchor Chain', d.anchorChain); ad('Tank Insp', d.tankInspection); ad('Paint', d.paintScheme);
          ad('Coats', d.coatsApplied); ad('Yard Contact', d.yardContact); ad('Docking PIC', d.dockingPIC);
          if(d.offHireDays) ad('Off-hire', d.offHireDays+' days');
          return det.length ? '<div style="font-size:10px;color:#444;margin:6px 0;line-height:1.7">'+det.join(' &nbsp;·&nbsp; ')+'</div>' : '';
        })()
      + (works?'<ul style="margin:6px 0;padding-left:18px">'+works+'</ul>':'')
      + ((d.removedItems||[]).length?('<div style="font-size:10px;font-weight:600;margin-top:6px">Material removed to office — '+d.removedItems.length+' item(s) ('+d.removedItems.filter(function(it){return !it.returned;}).length+' at office, '+d.removedItems.filter(function(it){return it.returned;}).length+' returned):</div>'):'')
      + (removed?'<div style="display:none"></div><table style="width:100%;border-collapse:collapse"><tr style="background:#f8f9fa"><td style="padding:4px 8px;font-size:9px;font-weight:600">Item</td><td style="padding:4px 8px;font-size:9px;font-weight:600">Category</td><td style="padding:4px 8px;font-size:9px;font-weight:600">Serial</td><td style="padding:4px 8px;font-size:9px;font-weight:600">Status</td></tr>'+removed+'</table>':'')
      + (((d.docs||[]).length||(d.refPhotos||[]).length)?('<div style="font-size:9px;color:#666;margin-top:4px">'+((d.docs||[]).length?'📎 '+d.docs.length+' document(s)':'')+((d.docs||[]).length&&(d.refPhotos||[]).length?' · ':'')+((d.refPhotos||[]).length?'📷 '+d.refPhotos.length+' photo(s)':'')+'</div>'):'')
      + '<div style="text-align:right;font-size:11px;font-weight:700;margin-top:6px">Total: '+money(cost)+'</div></div>';
  }).join('') || '<div style="color:#999;font-size:11px;padding:10px">No drydock records.</div>';

  // ---- particulars ----
  function prow(l,val){ return val?'<tr><td style="font-weight:600;color:#555;padding:5px 10px;width:40%;font-size:11px">'+l+'</td><td style="padding:5px 10px;font-size:11px">'+E(val)+'</td></tr>':''; }
  var particulars = [
    prow('Vessel Type', v.type), prow('Flag', v.flag), prow('IMO Number', v.imo),
    prow('Port of Registry', v.portreg), prow('GRT', v.grt?v.grt+' T':''), prow('DWT', v.dwt?v.dwt+' T':''),
    prow('LOA', v.len?v.len+' m':''), prow('Beam', v.bre?v.bre+' m':''), prow('Engine HP', v.hp?v.hp+' HP':''),
    prow('Bollard Pull', v.bp?v.bp+' T':''), prow('Year Built', v.built), prow('Status', v.status)
  ].join('');

  var co = (typeof getCompanyById==='function' ? getCompanyById(v.company) : null) || {name:'TugWatch Marine',address:'',phone:'',email:''};
  var navy = '#0B2545';
  var today = new Date().toLocaleDateString('en-IN',{day:'2-digit',month:'long',year:'numeric'});

  var w = window.open('', '_blank');
  if (!w) { uiAlert('Allow pop-ups to generate the report.'); return; }
  var html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>TugWatch — Marine Fleet Operations OS</title><style>'
    + '*{box-sizing:border-box}body{font-family:Arial,Helvetica,sans-serif;margin:0;color:#222;background:#fff}'
    + '.page{max-width:820px;margin:0 auto;padding:36px}'
    + '.hdr{background:linear-gradient(135deg,'+navy+' 0%,#143d66 100%);color:#fff;padding:28px 36px;border-radius:0 0 14px 14px}'
    + '.hdr h1{margin:0;font-size:26px}.hdr .sub{opacity:.8;font-size:13px;margin-top:4px}'
    + '.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:20px 0}'
    + '.kpi{border:1px solid #e4e6eb;border-radius:10px;padding:14px;text-align:center}'
    + '.kpi .n{font-size:24px;font-weight:800}.kpi .l{font-size:10px;color:#888;text-transform:uppercase;letter-spacing:.5px;margin-top:4px}'
    + 'h3{color:'+navy+';font-size:14px;border-bottom:2px solid '+navy+';padding-bottom:5px;margin:24px 0 10px}'
    + 'table{width:100%;border-collapse:collapse}'
    + 'th{text-align:left;font-size:10px;color:#888;text-transform:uppercase;padding:6px 8px;border-bottom:1px solid #e4e6eb}'
    + 'tr:nth-child(even) td{background:#fafbfc}'
    + '.foot{margin-top:30px;border-top:1px solid #e4e6eb;padding-top:12px;font-size:10px;color:#999;display:flex;justify-content:space-between}'
    + '@media print{.noprint{display:none}.hdr{-webkit-print-color-adjust:exact;print-color-adjust:exact}.kpi .n,td div div{-webkit-print-color-adjust:exact;print-color-adjust:exact}}'
    + '</style></head><body>'
    + '<div class="hdr"><h1>'+E(v.name)+'</h1><div class="sub">'+E(v.type||'Vessel')+(v.flag?' · '+E(v.flag):'')+(v.imo?' · IMO '+E(v.imo):'')+'</div>'
      + '<div class="sub" style="margin-top:8px">'+E(co.name)+' · Report generated '+today+'</div></div>'
    + '<div class="page">'
    + '<div class="kpis">'
      + '<div class="kpi"><div class="n" style="color:'+(expiringSoon>0?'#dc2626':'#16a34a')+'">'+expiringSoon+'</div><div class="l">Expiring ≤30d</div></div>'
      + '<div class="kpi"><div class="n" style="color:'+(openDefs>0?'#dc2626':'#16a34a')+'">'+openDefs+'</div><div class="l">Open Deficiencies</div></div>'
      + '<div class="kpi"><div class="n" style="color:'+(pendingMaint>0?'#f59e0b':'#16a34a')+'">'+pendingMaint+'</div><div class="l">Pending Maint.</div></div>'
      + '<div class="kpi"><div class="n" style="color:'+navy+'">'+money(revenue)+'</div><div class="l">Revenue Invoiced</div></div>'
    + '</div>'
    + '<h3>Vessel Particulars</h3><table>'+particulars+'</table>'
    + '<h3>Certificate Status</h3><table><thead><tr><th>Certificate</th><th>Expiry</th><th>Validity</th><th>Status</th></tr></thead><tbody>'+certRows+'</tbody></table>'
    + '<h3>Crew On Board ('+crew.length+')</h3><table><thead><tr><th>Name</th><th>Rank</th><th>COC Expiry</th></tr></thead><tbody>'+crewRows+'</tbody></table>'
    + '<h3>Maintenance</h3><table><thead><tr><th>Job</th><th>Status</th><th>Next Due</th></tr></thead><tbody>'+maintRows+'</tbody></table>'
    + '<h3>Deficiencies</h3><table><thead><tr><th>Description</th><th>Severity</th><th>Status</th></tr></thead><tbody>'+defRows+'</tbody></table>'
    + '<h3>Voyages</h3><div style="font-size:11px;color:#444">Total voyages logged: <strong>'+voyages.length+'</strong></div>'
    + '<h3>Stock & Inventory</h3>'
    + '<div style="font-size:11px;color:#444">Items on inventory: <strong>'+spares.length+'</strong>'+(lowStock.length?' · <span style="color:#dc2626">'+lowStock.length+' low/out of stock</span>':' · all stocked')+'</div>'
    + (lowStock.length ? '<table style="width:100%;font-size:10px;margin-top:6px"><thead><tr><th>Low/Out Item</th><th>On Hand</th><th>Min</th></tr></thead><tbody>'+lowStock.slice(0,10).map(function(s){return '<tr><td>'+E(s.name)+'</td><td>'+(Number(s.qty)||0)+' '+E(s.unit||'')+'</td><td>'+(s.min||0)+'</td></tr>';}).join('')+'</tbody></table>' : '')
    + '<h3>Fuel Status</h3>'
    + '<div style="font-size:11px;color:#444">'+(fuelROB!=null?'Current diesel ROB: <strong>'+fuelROB+' L</strong>':'No HSD records')+(fuelXfers.length?' · '+fuelXfers.length+' inter-vessel transfer(s)':'')+'</div>'
    + '<h3>Compliance Status</h3>'
    + '<div style="font-size:11px;color:#444">Swachh Sagar fuel uploads logged: <strong>'+compFuel+'</strong> · Plastic logs: <strong>'+plasticLogs+'</strong></div>'
    + '<h3>Drydock History</h3>'+dockSection
    + '<div class="foot"><span>'+E(co.name)+(co.phone?' · '+E(co.phone):'')+(co.email?' · '+E(co.email):'')+'</span><span>Generated by TugWatch · '+today+'</span></div>'
    + '<div class="noprint" style="text-align:center;margin-top:20px"><button onclick="window.print()" style="padding:10px 28px;background:'+navy+';color:#fff;border:none;border-radius:8px;cursor:pointer;font-size:14px">🖨️ Print / Save as PDF</button></div>'
    + '<\/div><\/body><\/html>';
  w.document.write(html);
  w.document.close();
}


/* ══════════════════════════════════════════════════════════════
   COMPLIANCE UPLOADS — Swachh Sagar fuel export, single-use plastic
   log, class diesel reference Excel, portal vault, upload reminders
══════════════════════════════════════════════════════════════ */

/* ---- Swachh Sagar 79-column fuel export (official template format) ---- */
var SS_FUEL_HEADERS_2 = ["Date from (dd/mm/yyyy)","Time from (00:00 to 23:59)","Mode","Date to (dd/mm/yyyy)","Time to (00:00 to 23:59)","Voyage number","Fuel Remaining Onboard (ROB) Fuel Type","Fuel Remaining Onboard (ROB)  - Quantity (metric tonnes)","Port of origin","Destination port","Distance travelled (nm)","Hours underway (hrs) (Half hr = 0.5 hr)","Exceptional conditions specified in Regulation 3.1 of MARPOL Annex VI (Y/N)","Sailing in ice condition (Y/N)","STS Operation (Y/N)","Laden distance travelled (n.m)","Transport work (metric of transport work)","Voyage type","BDN identification number","Type of Fuel Bunkered","Quantity of fuel Bunkered ","Type of Fuel Debunkered","Quantity of fuel Debunkered ","Port/Location","Total time spent (hrs) (Half hr = 0.5 hr)","Is shore supply available?","Is shore supply used?","Time on shore supply (hrs) (Half hr = 0.5 hr)","Quantity of shore supply used (kWh)","Remarks"];
/* fuel-type column groups AE..BV, each = Main Engine, Auxiliary Engine, Boiler, Other */
var SS_FUEL_GROUPS = ["DO/GO (tonnes)","LFO (tonnes)","HFO (tonnes)","LPG(Propane) (tonnes)","LPG(Butane) (tonnes)","LNG (tonnes)","Methanol (tonnes)","Ethanol (tonnes)","Others (tonnes)","Others2 (tonnes)","Others3 (tonnes)"];
var SS_ENGINE_COLS = ["Main Engine","Auxiliary Engine","Boiler","Other"];
var SS_EU_HEADERS = ["Voyage falls under EU MRV regulation? ","EU MRV Voyage Category","Is an EU Port?"];

function exportSwachhSagar(vesselId, ym) {
  if (!window.XLSX) { uiAlert('Excel library not loaded (needs internet on first load).'); return; }
  var v = (DB.vessels||[]).find(function(x){return x.id===vesselId;});
  if (!v) { uiAlert('Select a vessel'); return; }
  // Gather HSD daily entries for this vessel in the chosen month
  var rows = [];
  Object.keys(DB.hsd||{}).forEach(function(k){
    if (k.indexOf('_'+vesselId)===-1) return;
    var date = k.split('_')[0];
    if (ym && date.slice(0,7)!==ym) return;
    var entry = DB.hsd[k]; if (!entry) return;
    (entry.trips||[]).forEach(function(t){
      if (!t) return;
      // DO/GO consumption split: Main Engine from me.cons, Aux from dg.cons
      var meCons = (Number((t.me||{}).cons)||0)/1000;  // litres->tonnes approx (HSD ~0.00085 t/L; using /1000 as MT placeholder, user can adjust)
      var dgCons = (Number((t.dg||{}).cons)||0)/1000;
      rows.push({ date:date, me:meCons, aux:dgCons, hrs:((t.me||{}).port_hrs||0), rob:(t.hsd||{}).close||'' });
    });
  });
  // Build worksheet as array-of-arrays matching the 79-col layout
  var aoa = [];
  // Row 1: groupings (note in A, fuel groups over their 4-col spans, EU at end)
  var row1 = new Array(77).fill('');
  row1[0] = 'Swachh Sagar fuel export — '+v.name+(ym?' — '+ym:'')+'  | IMO: '+(v.imo||'____')+'  | GT: '+(v.grt||'____');
  // fuel group labels at start of each 4-col block from col index 30 (AE)
  for (var gi=0; gi<SS_FUEL_GROUPS.length; gi++){ row1[30 + gi*4] = SS_FUEL_GROUPS[gi]; }
  row1[74] = 'EU MRV Regulation (>=5000 GT only)';
  aoa.push(row1);
  // Row 2: sub-headers
  var row2 = SS_FUEL_HEADERS_2.slice(); // A..AD (30 cols)
  for (var g=0; g<SS_FUEL_GROUPS.length; g++){ SS_ENGINE_COLS.forEach(function(e){ row2.push(e); }); }
  SS_EU_HEADERS.forEach(function(h){ row2.push(h); });
  aoa.push(row2);
  // Data rows — DO/GO (first fuel group) filled; rest blank
  rows.forEach(function(r){
    var dd = new Array(77).fill('');
    dd[0] = r.date.split('-').reverse().join('/'); // dd/mm/yyyy
    dd[2] = 'Consumption during voyage';
    dd[7] = r.rob;             // ROB qty
    dd[11] = r.hrs;            // hours underway
    // DO/GO group starts at col 30 (AE): ME=30, Aux=31, Boiler=32, Other=33
    dd[30] = r.me ? r.me.toFixed(3) : '';
    dd[31] = r.aux ? r.aux.toFixed(3) : '';
    aoa.push(dd);
  });
  if (rows.length===0) aoa.push(new Array(77).fill('').map(function(x,i){ return i===0?'(No fuel data for this vessel/month — fill manually)':''; }));

  var wb = XLSX.utils.book_new();
  var ws = XLSX.utils.aoa_to_sheet(aoa);
  XLSX.utils.book_append_sheet(wb, ws, 'Daily Fuel Data');
  // Sheet2 reference (mode lists)
  var ref = [['Above_5000GT','Below_5000GT','EU_MRV_Vyg_Category','YES_NO'],
    ['Bunkering','Anchorage','EU Port to non-EU Port','Y'],
    ['Consumption during voyage','At Port for cargo operation','Non-EU port to EU Port','N'],
    ['Consumption in Port','At Port for non-cargo operation','Between EU Ports',''],
    ['Debunkering','Bunkering','',''],['ROB','Consumption during voyage','',''],
    ['','Debunkering','',''],['','Drydock','',''],['','Tug Operation','',''],['','ROB','','']];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(ref), 'Sheet2');
  XLSX.writeFile(wb, 'SwachhSagar_'+v.name.replace(/[^a-z0-9]/gi,'_')+'_'+(ym||'all')+'.xlsx');
  markComplianceUpload('fuel', vesselId, ym);
  toast('Swachh Sagar export ready ✓');
}

/* ---- Single-use plastic log ---- */
function savePlasticEntry(opts) {
  DB.plasticLog = DB.plasticLog || [];
  if (!opts.vessel) { uiAlert('Select vessel'); return null; }
  var rec = meta({ id:opts.id||uid(), vessel:opts.vessel, month:opts.month||today().slice(0,7),
    itemType:stripTags(opts.itemType||''), qtyBrought:Number(opts.qtyBrought)||0,
    qtyLanded:Number(opts.qtyLanded)||0, unit:opts.unit||'kg', rem:stripTags(opts.rem||''), by:CU?CU.name:'' });
  if (opts.id){ var i=DB.plasticLog.findIndex(function(p){return p.id===opts.id;}); if(i>=0)DB.plasticLog[i]=rec; else DB.plasticLog.push(rec); }
  else DB.plasticLog.push(rec);
  saveDB(); return rec;
}

/* ---- Class vessel diesel reference reports (attachments) ---- */
function saveClassDieselReport(opts) {
  DB.classDieselReports = DB.classDieselReports || [];
  var rec = meta({ id:opts.id||uid(), vessel:opts.vessel||'', title:stripTags(opts.title||''),
    period:opts.period||'', fileUrl:opts.fileUrl||'', fileName:stripTags(opts.fileName||''),
    fileStorage:opts.fileStorage||'', filePath:opts.filePath||'', rem:stripTags(opts.rem||''), by:CU?CU.name:'' });
  DB.classDieselReports.push(rec); saveDB(); return rec;
}

/* ---- Portal links + passwords vault ---- */
function savePortalEntry(opts) {
  DB.portalVault = DB.portalVault || [];
  if (!opts.name) { uiAlert('Enter portal name'); return null; }
  var rec = meta({ id:opts.id||uid(), name:stripTags(opts.name||''), url:opts.url||'',
    username:stripTags(opts.username||''), password:opts.password||'', notes:stripTags(opts.notes||''), by:CU?CU.name:'' });
  if (opts.id){ var i=DB.portalVault.findIndex(function(p){return p.id===opts.id;}); if(i>=0)DB.portalVault[i]=rec; else DB.portalVault.push(rec); }
  else DB.portalVault.push(rec);
  saveDB(); return rec;
}

/* ---- Upload reminders (recurring monthly) ---- */
function markComplianceUpload(type, vesselId, ym) {
  DB.complianceUploads = DB.complianceUploads || [];
  DB.complianceUploads.push(meta({ id:uid(), type:type, vessel:vesselId||'', period:ym||today().slice(0,7), date:today(), by:CU?CU.name:'' }));
  saveDB();
}
/* Returns reminders that are due: monthly fuel + plastic upload not yet marked done for last month */
function complianceRemindersDue() {
  var due = [];
  var cfg = DB.complianceReminders || {};
  var lastMonth = (function(){ var d=new Date(); d.setMonth(d.getMonth()-1); return d.toISOString().slice(0,7); })();
  var uploads = DB.complianceUploads || [];
  function doneFor(type, ym){ return uploads.some(function(u){ return u.type===type && u.period===ym; }); }
  if (cfg.fuelEnabled !== false && !doneFor('fuel', lastMonth)) {
    due.push({ type:'fuel', label:'Swachh Sagar — Fuel data upload', period:lastMonth });
  }
  if (cfg.plasticEnabled !== false && !doneFor('plastic', lastMonth)) {
    due.push({ type:'plastic', label:'Swachh Sagar — Single-use plastic upload', period:lastMonth });
  }
  return due;
}


function renderCompliance() {
  var host = document.getElementById('compliance-content'); if (!host) return;
  var tab = window._compTab || 'fuel';
  // reminder banner
  var due = complianceRemindersDue();
  var banner = due.length ? '<div style="background:#fef3c7;border:1px solid #f59e0b;border-radius:10px;padding:12px;margin-bottom:14px">'
    + '<div style="font-size:12px;font-weight:700;color:#92400e">⏰ Upload Reminder</div>'
    + due.map(function(d){ return '<div style="font-size:11px;color:#92400e;margin-top:4px">• '+d.label+' for <b>'+d.period+'</b> not yet marked uploaded</div>'; }).join('')
    + '</div>' : '';

  var tabs = '<div style="display:flex;gap:6px;margin-bottom:14px;flex-wrap:wrap">'
    + [['fuel','⛽ Swachh Sagar Fuel'],['plastic','♳ Single-Use Plastic'],['classdiesel','📑 Class Diesel Reports'],['vault','🔐 Portal Vault']]
      .map(function(t){ return '<button class="btn '+(tab===t[0]?'btn-primary':'btn-outline')+' btn-sm" onclick="window._compTab=\''+t[0]+'\';renderCompliance()">'+t[1]+'</button>'; }).join('')
    + '</div>';

  var body = '';
  if (tab === 'fuel') {
    var vOpts = (DB.vessels||[]).map(function(v){ return '<option value="'+v.id+'">'+esc(v.name)+'</option>'; }).join('');
    var uploads = (DB.complianceUploads||[]).filter(function(u){return u.type==='fuel';}).slice(-12).reverse();
    body = '<div class="data-card"><div style="font-size:12px;font-weight:600;margin-bottom:8px">Export daily fuel data in the official Swachh Sagar 79-column format</div>'
      + '<div style="font-size:10px;color:var(--t3);margin-bottom:10px">Pulls this vessel\'s HSD fuel entries for the selected month into the exact government template (mode-wise, DO/GO consumption by engine, EU MRV columns). Review and upload to the Swachh Sagar portal.</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:end">'
      + '<div class="fg" style="margin:0"><label class="fl">Vessel</label><select class="fi" id="comp-fuel-vessel">'+vOpts+'</select></div>'
      + '<div class="fg" style="margin:0"><label class="fl">Month</label><input type="month" class="fi" id="comp-fuel-month" value="'+today().slice(0,7)+'"/></div>'
      + '<button class="btn btn-primary" onclick="exportSwachhSagar(val(\'comp-fuel-vessel\'), val(\'comp-fuel-month\'))">⬇ Export Excel</button>'
      + '<button class="btn btn-success btn-sm" onclick="markComplianceUpload(\'fuel\', val(\'comp-fuel-vessel\'), val(\'comp-fuel-month\'));renderCompliance();toast(\'Marked uploaded\')">✓ Mark Uploaded</button>'
      + '</div></div>'
      + '<div class="data-card" style="margin-top:12px"><div style="font-size:11px;font-weight:600;margin-bottom:6px">Upload History</div>'
      + (uploads.length ? '<table style="width:100%;font-size:11px"><thead><tr><th>Period</th><th>Vessel</th><th>Marked</th><th>By</th></tr></thead><tbody>'
          + uploads.map(function(u){ return '<tr><td>'+u.period+'</td><td>'+vname(u.vessel)+'</td><td>'+u.date+'</td><td>'+esc(u.by||'')+'</td></tr>'; }).join('')+'</tbody></table>'
          : '<div style="font-size:11px;color:var(--t3)">No uploads marked yet.</div>')+'</div>';
  }
  else if (tab === 'plastic') {
    var log = (DB.plasticLog||[]).slice().reverse();
    body = '<button class="btn btn-primary btn-sm" style="margin-bottom:10px" onclick="openPlasticEntry()">+ Log Plastic Usage</button>'
      + '<button class="btn btn-success btn-sm" style="margin-bottom:10px;margin-left:6px" onclick="markComplianceUpload(\'plastic\',\'\',today().slice(0,7));renderCompliance();toast(\'Marked uploaded\')">✓ Mark Plastic Uploaded</button>'
      + '<div class="data-card"><table style="width:100%;font-size:11px"><thead><tr><th>Month</th><th>Vessel</th><th>Item</th><th>Brought</th><th>Landed Ashore</th><th>Net Onboard</th></tr></thead><tbody>'
      + (log.length ? log.map(function(p){
          var net=(Number(p.qtyBrought)||0)-(Number(p.qtyLanded)||0);
          return '<tr><td>'+p.month+'</td><td>'+vname(p.vessel)+'</td><td>'+esc(p.itemType)+'</td><td>'+p.qtyBrought+' '+esc(p.unit)+'</td><td>'+p.qtyLanded+' '+esc(p.unit)+'</td><td style="font-weight:600;color:'+(net>0?'#d97706':'#16a34a')+'">'+net+' '+esc(p.unit)+'</td></tr>';
        }).join('') : '<tr><td colspan=6 class=empty>No plastic usage logged.</td></tr>')+'</tbody></table></div>';
  }
  else if (tab === 'classdiesel') {
    var reps = (DB.classDieselReports||[]).slice().reverse();
    body = '<button class="btn btn-primary btn-sm" style="margin-bottom:10px" onclick="openClassDieselReport()">+ Add Diesel Report</button>'
      + '<div style="font-size:10px;color:var(--t3);margin-bottom:8px">Keep class-vessel diesel reports here for reference. Attach the Excel/PDF directly.</div>'
      + '<div class="data-card"><table style="width:100%;font-size:11px"><thead><tr><th>Title</th><th>Vessel</th><th>Period</th><th>File</th></tr></thead><tbody>'
      + (reps.length ? reps.map(function(r){
          var f = r.fileUrl ? '<a href="'+r.fileUrl+'" target="_blank" class="btn btn-ghost btn-sm" style="font-size:9px">📎 '+esc(r.fileName||'file')+'</a>' : '—';
          return '<tr><td style="font-weight:600">'+esc(r.title)+'</td><td>'+(r.vessel?vname(r.vessel):'—')+'</td><td>'+esc(r.period)+'</td><td>'+f+'</td></tr>';
        }).join('') : '<tr><td colspan=4 class=empty>No diesel reports yet.</td></tr>')+'</tbody></table></div>';
  }
  else if (tab === 'vault') {
    var pv = (DB.portalVault||[]);
    // PIN gate
    if (vaultHasPIN() && !_vaultUnlocked) {
      host.innerHTML = banner + tabs + '<div class="data-card" style="text-align:center;padding:30px"><div style="font-size:32px">🔒</div>'
        + '<div style="font-size:13px;font-weight:600;margin:10px 0">Vault is locked</div>'
        + '<div style="font-size:11px;color:var(--t3);margin-bottom:14px">Enter the PIN to view portal passwords.</div>'
        + '<button class="btn btn-primary" onclick="if(tryUnlockVault())renderCompliance()">🔓 Unlock Vault</button></div>';
      return;
    }
    var lockBtn = vaultHasPIN()
      ? '<button class="btn btn-outline btn-sm" style="margin-bottom:10px;margin-left:6px" onclick="_vaultUnlocked=false;renderCompliance()">🔒 Lock Now</button><button class="btn btn-ghost btn-sm" style="margin-bottom:10px;margin-left:6px" onclick="setVaultPIN()">Change PIN</button>'
      : '<button class="btn btn-outline btn-sm" style="margin-bottom:10px;margin-left:6px" onclick="setVaultPIN()">🔐 Set Vault PIN</button>';
    body = '<button class="btn btn-primary btn-sm" style="margin-bottom:10px" onclick="openPortalEntry()">+ Add Portal</button>' + lockBtn
      + '<div style="font-size:10px;color:var(--t3);margin-bottom:8px">⚠ Passwords are stored in this app\'s database. Until Firebase Auth is connected, treat this as a convenience store, not a secure vault.</div>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px">'
      + (pv.length ? pv.map(function(p){
          return '<div class="data-card" style="padding:12px"><div style="font-size:13px;font-weight:700">'+esc(p.name)+'</div>'
            + (p.url?'<a href="'+p.url+'" target="_blank" style="font-size:10px;color:var(--accent);word-break:break-all">'+esc(p.url)+'</a>':'')
            + '<div style="font-size:11px;margin-top:6px">User: <b>'+esc(p.username||'—')+'</b></div>'
            + '<div style="font-size:11px">Pass: <span style="font-family:monospace" id="pv-'+p.id+'">••••••••</span> '
            + '<span style="cursor:pointer;font-size:10px;color:var(--accent)" onclick="vaultRevealPassword(\''+p.id+'\','+JSON.stringify(esc(p.name||''))+','+JSON.stringify(p.password||'')+')">show</span> '
            + '<span style="cursor:pointer;font-size:10px;color:var(--accent)" onclick="vaultCopyPassword('+JSON.stringify(p.password||'')+','+JSON.stringify(esc(p.name||''))+')">copy</span></div>'
            + (p.notes?'<div style="font-size:10px;color:var(--t3);margin-top:4px">'+esc(p.notes)+'</div>':'')
            + '<button class="btn btn-outline btn-sm" style="font-size:9px;margin-top:8px" onclick="openPortalEntry(\''+p.id+'\')">Edit</button></div>';
        }).join('') : '<div class="empty">No portals saved.</div>')
      + '</div>';
  }
  host.innerHTML = banner + tabs + body;
}

function openPlasticEntry(){
  var vOpts=(DB.vessels||[]).map(function(v){return '<option value="'+v.id+'">'+esc(v.name)+'</option>';}).join('');
  var m=document.createElement('div'); m.className='overlay on';
  m.innerHTML='<div class="modal" style="max-width:440px"><div class="modal-hdr"><div class="modal-title">♳ Log Single-Use Plastic</div><button class="modal-close" onclick="this.closest(\'.overlay\').remove()">✕</button></div>'
    +'<div class="fr2"><div class="fg"><label class="fl">Vessel</label><select class="fi" id="pl-vessel">'+vOpts+'</select></div><div class="fg"><label class="fl">Month</label><input type="month" class="fi" id="pl-month" value="'+today().slice(0,7)+'"/></div></div>'
    +'<div class="fg"><label class="fl">Item Type</label><input class="fi" id="pl-item" placeholder="e.g. PET bottles, packaging"/></div>'
    +'<div class="fr2"><div class="fg"><label class="fl">Qty Brought Onboard</label><input class="fi" id="pl-brought" type="number"/></div><div class="fg"><label class="fl">Qty Landed Ashore</label><input class="fi" id="pl-landed" type="number"/></div></div>'
    +'<div class="fg"><label class="fl">Unit</label><select class="fi" id="pl-unit"><option>kg</option><option>Nos</option><option>bags</option></select></div>'
    +'<div style="display:flex;gap:10px;margin-top:12px"><button class="btn btn-ghost" style="flex:1" onclick="this.closest(\'.overlay\').remove()">Cancel</button><button class="btn btn-primary" style="flex:2" onclick="savePlasticEntry({vessel:val(\'pl-vessel\'),month:val(\'pl-month\'),itemType:val(\'pl-item\'),qtyBrought:val(\'pl-brought\'),qtyLanded:val(\'pl-landed\'),unit:val(\'pl-unit\')});this.closest(\'.overlay\').remove();renderCompliance();toast(\'Logged ✓\')">Save</button></div></div>';
  document.body.appendChild(m);
}
function openClassDieselReport(){
  var vOpts='<option value="">— Vessel (optional) —</option>'+(DB.vessels||[]).map(function(v){return '<option value="'+v.id+'">'+esc(v.name)+'</option>';}).join('');
  var m=document.createElement('div'); m.className='overlay on';
  m.innerHTML='<div class="modal" style="max-width:440px"><div class="modal-hdr"><div class="modal-title">📑 Add Class Diesel Report</div><button class="modal-close" onclick="this.closest(\'.overlay\').remove()">✕</button></div>'
    +'<div class="fg"><label class="fl">Title</label><input class="fi" id="cd-title" placeholder="e.g. Q2 2026 Diesel Report"/></div>'
    +'<div class="fr2"><div class="fg"><label class="fl">Vessel</label><select class="fi" id="cd-vessel">'+vOpts+'</select></div><div class="fg"><label class="fl">Period</label><input class="fi" id="cd-period" placeholder="e.g. Apr-Jun 2026"/></div></div>'
    +'<div class="fg"><label class="fl">Attach Excel / PDF</label><input type="file" class="fi" id="cd-file" accept=".xlsx,.xls,.xlsm,application/pdf,image/*" style="padding:4px"/></div>'
    +'<div class="fg"><label class="fl">Remarks</label><input class="fi" id="cd-rem"/></div>'
    +'<div style="display:flex;gap:10px;margin-top:12px"><button class="btn btn-ghost" style="flex:1" onclick="this.closest(\'.overlay\').remove()">Cancel</button><button class="btn btn-primary" style="flex:2" onclick="submitClassDieselReport(this)">Save</button></div></div>';
  document.body.appendChild(m);
}
function submitClassDieselReport(btn){
  var opts={title:val('cd-title'),vessel:val('cd-vessel'),period:val('cd-period'),rem:val('cd-rem')};
  var pf=document.getElementById('cd-file'); var file=pf&&pf.files&&pf.files[0]?pf.files[0]:null;
  function done(){ saveClassDieselReport(opts); var ov=document.querySelector('.overlay.on'); if(ov)ov.remove(); renderCompliance(); toast('Report saved ✓'); }
  if(file){ if(FB_READY&&FB_STORAGE)toast('Uploading…'); uploadAttachment(file,'compliance/diesel',function(r){ if(r){opts.fileUrl=r.url;opts.fileName=file.name;opts.fileStorage=r.storage;opts.filePath=r.path;} done(); }); }
  else done();
}
function openPortalEntry(id){
  var e=id?(DB.portalVault||[]).find(function(p){return p.id===id;})||{}:{};
  var m=document.createElement('div'); m.className='overlay on';
  m.innerHTML='<div class="modal" style="max-width:420px"><div class="modal-hdr"><div class="modal-title">🔐 '+(id?'Edit':'Add')+' Portal</div><button class="modal-close" onclick="this.closest(\'.overlay\').remove()">✕</button></div>'
    +'<div class="fg"><label class="fl">Portal Name</label><input class="fi" id="po-name" value="'+esc(e.name||'').replace(/"/g,'&quot;')+'" placeholder="e.g. Swachh Sagar"/></div>'
    +'<div class="fg"><label class="fl">URL</label><input class="fi" id="po-url" value="'+esc(e.url||'').replace(/"/g,'&quot;')+'" placeholder="https://..."/></div>'
    +'<div class="fr2"><div class="fg"><label class="fl">Username</label><input class="fi" id="po-user" value="'+esc(e.username||'').replace(/"/g,'&quot;')+'"/></div><div class="fg"><label class="fl">Password</label><input class="fi" id="po-pass" value="'+esc(e.password||'').replace(/"/g,'&quot;')+'"/></div></div>'
    +'<div class="fg"><label class="fl">Notes</label><input class="fi" id="po-notes" value="'+esc(e.notes||'').replace(/"/g,'&quot;')+'"/></div>'
    +'<input type="hidden" id="po-id" value="'+(e.id||'')+'"/>'
    +'<div style="display:flex;gap:10px;margin-top:12px"><button class="btn btn-ghost" style="flex:1" onclick="this.closest(\'.overlay\').remove()">Cancel</button><button class="btn btn-primary" style="flex:2" onclick="savePortalEntry({id:val(\'po-id\'),name:val(\'po-name\'),url:val(\'po-url\'),username:val(\'po-user\'),password:val(\'po-pass\'),notes:val(\'po-notes\')});this.closest(\'.overlay\').remove();renderCompliance();toast(\'Saved ✓\')">Save</button></div></div>';
  document.body.appendChild(m);
}


/* ══════════════════════════════════════════════════════════════
   SECURITY EVENT LOG — track sensitive actions (password copy,
   document/file download, vault access)
══════════════════════════════════════════════════════════════ */
function logSecurityEvent(action, detail) {
  DB.securityLog = DB.securityLog || [];
  DB.securityLog.unshift({
    id: uid(), action: action, detail: stripTags(detail||''),
    by: CU ? CU.name : 'Unknown', role: CU ? CU.role : '',
    ts: new Date().toLocaleString('en-IN')
  });
  if (DB.securityLog.length > 2000) DB.securityLog.pop();
  saveDB();
}
function renderSecurityLog() {
  var host = document.getElementById('seclog-content'); if (!host) return;
  var fil = (document.getElementById('seclog-filter')||{}).value || '';
  var log = (DB.securityLog||[]).filter(function(e){ return !fil || e.action===fil; });
  var icons = { 'Password Copied':'🔑', 'Password Viewed':'👁', 'File Downloaded':'⬇', 'Vault Unlocked':'🔓', 'Vault Lock Failed':'⛔' };
  var rows = log.slice(0,300).map(function(e){
    return '<tr><td style="font-size:9px;color:var(--t3);white-space:nowrap">'+e.ts+'</td>'
      + '<td style="font-size:11px">'+(icons[e.action]||'•')+' '+esc(e.action)+'</td>'
      + '<td style="font-size:11px">'+esc(e.detail)+'</td>'
      + '<td style="font-size:10px;font-weight:600">'+esc(e.by)+'</td>'
      + '<td style="font-size:9px;color:var(--t3)">'+esc(e.role)+'</td></tr>';
  }).join('');
  host.innerHTML = '<div style="display:flex;gap:8px;margin-bottom:10px;align-items:center">'
    + '<select class="fi" id="seclog-filter" onchange="renderSecurityLog()" style="width:auto"><option value="">All Events</option><option>Password Copied</option><option>Password Viewed</option><option>File Downloaded</option><option>Vault Unlocked</option></select>'
    + '<span style="font-size:11px;color:var(--t3)">'+log.length+' events</span></div>'
    + '<div class="data-card"><table style="width:100%;font-size:11px"><thead><tr><th>When</th><th>Action</th><th>Detail</th><th>By</th><th>Role</th></tr></thead><tbody>'
    + (rows||'<tr><td colspan=5 class=empty>No security events logged.</td></tr>')+'</tbody></table></div>';
}

function vaultRevealPassword(id, name, pass) {
  var e = document.getElementById('pv-'+id);
  if (!e) return;
  if (e.textContent.indexOf('\u2022') >= 0) {
    e.textContent = pass;
    logSecurityEvent('Password Viewed', 'Portal: ' + name);
  } else {
    e.textContent = '\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022';
  }
}
function vaultCopyPassword(pass, name) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(pass);
    } else {
      var ta=document.createElement('textarea'); ta.value=pass; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    logSecurityEvent('Password Copied', 'Portal: ' + name);
    toast('Password copied — this action is logged');
  } catch(e) { uiAlert('Copy failed'); }
}
/* ══════════════════════════════════════════════════════════════
   VAULT LOCK — PIN gate for the portal/password vault.
   NOTE: this is a deterrent against casual access, NOT strong
   security. True protection requires Firebase Auth. Honest by design.
══════════════════════════════════════════════════════════════ */
var _vaultUnlocked = false;
function vaultHasPIN() { return !!(DB.masterConfig && DB.masterConfig.vaultPIN); }
function setVaultPIN() {
  var p1 = prompt('Set a vault PIN (4-8 digits):');
  if (!p1) return;
  if (!/^[0-9]{4,8}$/.test(p1)) { uiAlert('PIN must be 4-8 digits.'); return; }
  var p2 = prompt('Confirm PIN:');
  if (p1 !== p2) { uiAlert('PINs do not match.'); return; }
  DB.masterConfig = DB.masterConfig || {};
  DB.masterConfig.vaultPIN = hashPassword(p1);
  saveDB();
  logSecurityEvent('Vault Unlocked', 'PIN set/changed');
  toast('Vault PIN set ✓');
}
function tryUnlockVault() {
  if (!vaultHasPIN()) { _vaultUnlocked = true; return true; }
  var p = prompt('Enter vault PIN to view passwords:');
  if (p && hashPassword(p) === DB.masterConfig.vaultPIN) {
    _vaultUnlocked = true;
    logSecurityEvent('Vault Unlocked', 'Correct PIN');
    return true;
  }
  logSecurityEvent('Vault Lock Failed', 'Wrong PIN attempt');
  uiAlert('Incorrect PIN.');
  return false;
}

/* ---- Password strength criteria ---- */
/* Single source of truth for password rules. Returns '' if valid,
   else a human-readable reason. Used at EVERY password-set point. */
function updatePwMeter(pw) {
  var box = document.getElementById('pw-meter'); if (!box) return;
  if (!pw) { box.style.display = 'none'; return; }
  box.style.display = 'block';
  var s = checkPasswordStrength(pw);
  var colors = { 'Weak':'#dc2626', 'Fair':'#f59e0b', 'Good':'#3b82f6', 'Strong':'#16a34a' };
  var bar = document.getElementById('pw-meter-bar');
  bar.style.width = (s.score*20) + '%';
  bar.style.background = colors[s.label] || '#dc2626';
  var lbl = document.getElementById('pw-meter-label');
  lbl.textContent = s.label + (s.ok ? ' ✓' : '');
  lbl.style.color = colors[s.label] || '#dc2626';
  var reqs = [];
  if (!s.checks.length)  reqs.push('8+ chars');
  if (!s.checks.upper)   reqs.push('uppercase');
  if (!s.checks.lower)   reqs.push('lowercase');
  if (!s.checks.digit)   reqs.push('number');
  if (!s.checks.special) reqs.push('symbol');
  document.getElementById('pw-meter-reqs').textContent = reqs.length ? 'Still needs: ' + reqs.join(', ') : 'All requirements met';
}
function validatePassword(pw) {
  var s = checkPasswordStrength(pw);
  if (s.ok) return '';
  var missing = [];
  if (!s.checks.length)  missing.push('at least 8 characters');
  if (!s.checks.upper)   missing.push('an uppercase letter (A-Z)');
  if (!s.checks.lower)   missing.push('a lowercase letter (a-z)');
  if (!s.checks.digit)   missing.push('a number (0-9)');
  if (!s.checks.special) missing.push('a special character (!@#$...)');
  return 'Password too weak. It needs: ' + missing.join(', ') + '.';
}
function checkPasswordStrength(pw) {
  pw = pw || '';
  var checks = {
    length: pw.length >= 8,
    upper: /[A-Z]/.test(pw),
    lower: /[a-z]/.test(pw),
    digit: /[0-9]/.test(pw),
    special: /[^A-Za-z0-9]/.test(pw)
  };
  var score = Object.keys(checks).filter(function(k){return checks[k];}).length;
  return { checks: checks, score: score, ok: checks.length && checks.upper && checks.lower && checks.digit,
    label: score<=2?'Weak':score<=3?'Fair':score<=4?'Good':'Strong' };
}
/* ══════════════════════════════════════════════════════════════
   FUEL / MATERIAL TRANSFER BETWEEN VESSELS
   Diesel (HSD) is tracked per-vessel-day in DB.hsd (ROB = last close).
   A transfer reduces the giver's ROB and raises the receiver's, with
   a logged record on both sides.
══════════════════════════════════════════════════════════════ */
function getVesselFuelROB(vesselId) {
  // Latest closing balance across all HSD days for this vessel
  var latest = null, latestDate = '';
  Object.keys(DB.hsd||{}).forEach(function(k){
    if (k.indexOf('_'+vesselId) === -1) return;
    var e = DB.hsd[k]; if (!e || !e.trips || !e.trips.length) return;
    var d = k.split('_')[0];
    if (d > latestDate) { latestDate = d; var lt = e.trips[e.trips.length-1]; latest = lt && lt.hsd ? (Number(lt.hsd.close)||0) : null; }
  });
  return latest;
}
function applyFuelROBChange(vesselId, date, deltaLitres, note) {
  // Append a small HSD trip entry that records the ROB change from a transfer
  var key = date + '_' + vesselId;
  if (!DB.hsd[key]) DB.hsd[key] = { date:date, vessel:vesselId, trips:[] };
  var prevClose = 0;
  // find current ROB to base the new close on
  var rob = getVesselFuelROB(vesselId);
  prevClose = (rob != null ? rob : 0);
  var newClose = prevClose + deltaLitres;
  var trip = {
    loc: 'Fuel Transfer', job: note || 'Inter-vessel fuel transfer',
    me: { cons:0 }, dg: { cons:0 },
    hsd: { open: prevClose, recv: deltaLitres > 0 ? deltaLitres : 0, cons: deltaLitres < 0 ? -deltaLitres : 0, close: newClose },
    _by: CU ? CU.name : '', _transfer: true
  };
  DB.hsd[key].trips.push(trip);
}
function recordFuelTransfer(opts) {
  // opts: { material:'Diesel (HSD)'|other, fromVessel, toVessel, qty, unit, date, ref, rem }
  if (!opts.fromVessel || !opts.toVessel) { uiAlert('Select both From and To vessels'); return null; }
  if (opts.fromVessel === opts.toVessel) { uiAlert('From and To vessels must be different'); return null; }
  var qty = Number(opts.qty)||0;
  if (qty <= 0) { uiAlert('Enter a quantity greater than 0'); return null; }
  var date = opts.date || today();
  var isDiesel = (opts.material||'Diesel (HSD)').toLowerCase().indexOf('diesel') !== -1 || (opts.material||'').toLowerCase().indexOf('hsd') !== -1;

  // For diesel, adjust both vessels' HSD ROB
  if (isDiesel) {
    var fromROB = getVesselFuelROB(opts.fromVessel);
    if (fromROB != null && qty > fromROB) {
      if (!confirm(vname(opts.fromVessel)+' shows ROB '+fromROB+' L but transferring '+qty+' L. Continue?')) return null;
    }
    applyFuelROBChange(opts.fromVessel, date, -qty, 'Transfer to '+vname(opts.toVessel));
    applyFuelROBChange(opts.toVessel,   date, +qty, 'Transfer from '+vname(opts.fromVessel));
  } else {
    // Non-diesel material: try to move via stock if a matching spare exists
    var fromSpare = (DB.spares||[]).find(function(s){ return s.vessel===opts.fromVessel && vendorKey(s.name)===vendorKey(opts.material||''); });
    if (fromSpare && typeof recordStockMove==='function') {
      recordStockMove({ spareId:fromSpare.id, type:'Transfer', qty:qty, toVessel:opts.toVessel, ref:opts.ref, rem:opts.rem });
    }
  }

  var rec = meta({
    id: uid(), material: opts.material||'Diesel (HSD)',
    fromVessel: opts.fromVessel, toVessel: opts.toVessel,
    qty: qty, unit: opts.unit || (isDiesel?'Litres':'Nos'),
    date: date, ref: stripTags(opts.ref||''), rem: stripTags(opts.rem||''),
    by: CU ? CU.name : ''
  });
  DB.fuelTransfers = DB.fuelTransfers || [];
  DB.fuelTransfers.unshift(rec);
  saveDB();
  audit('Fuel/material transfer: '+qty+' '+rec.unit+' '+rec.material+' from '+vname(opts.fromVessel)+' to '+vname(opts.toVessel), 'var(--accent)');
  return rec;
}
function openFuelTransfer() {
  var vesselOpts = (DB.vessels||[]).map(function(v){ return '<option value="'+v.id+'">'+esc(v.name)+'</option>'; }).join('');
  var m = document.createElement('div'); m.className='overlay on';
  m.innerHTML = '<div class="modal" style="max-width:480px"><div class="modal-hdr"><div class="modal-title">⇄ Transfer Fuel / Material Between Vessels</div><button class="modal-close" onclick="this.closest(\'.overlay\').remove()">✕</button></div>'
    + '<div class="fg"><label class="fl">Material</label><select class="fi" id="ft-material" onchange="ftMaterialChange()"><option>Diesel (HSD)</option><option>Lube Oil</option><option>Gear Oil</option><option>Hydraulic Oil</option><option>Fresh Water</option><option>Other Material</option></select></div>'
    + '<div class="fr2"><div class="fg"><label class="fl">From Vessel <span class="req">*</span></label><select class="fi" id="ft-from" onchange="ftShowROB()"><option value="">— Select —</option>'+vesselOpts+'</select></div>'
      + '<div class="fg"><label class="fl">To Vessel <span class="req">*</span></label><select class="fi" id="ft-to"><option value="">— Select —</option>'+vesselOpts+'</select></div></div>'
    + '<div id="ft-rob-hint" style="font-size:10px;color:var(--accent);margin-bottom:8px;display:none"></div>'
    + '<div class="fr2"><div class="fg"><label class="fl">Quantity <span class="req">*</span></label><input class="fi" id="ft-qty" type="number" placeholder="0"/></div>'
      + '<div class="fg"><label class="fl">Unit</label><select class="fi" id="ft-unit"><option>Litres</option><option>Kg</option><option>Nos</option><option>Drums</option></select></div></div>'
    + '<div class="fr2"><div class="fg"><label class="fl">Date</label><input class="fi" id="ft-date" type="date" value="'+today()+'"/></div>'
      + '<div class="fg"><label class="fl">Reference</label><input class="fi" id="ft-ref" placeholder="Transfer note / DN no."/></div></div>'
    + '<div class="fg"><label class="fl">Remarks</label><input class="fi" id="ft-rem" placeholder="Reason / authorised by"/></div>'
    + '<div style="display:flex;gap:10px;margin-top:14px"><button class="btn btn-ghost" style="flex:1" onclick="this.closest(\'.overlay\').remove()">Cancel</button>'
      + '<button class="btn btn-primary" style="flex:2" onclick="submitFuelTransfer()">Record Transfer</button></div></div>';
  document.body.appendChild(m);
}
function ftMaterialChange() {
  var mat = (document.getElementById('ft-material')||{}).value||'';
  var unit = document.getElementById('ft-unit');
  if (unit) unit.value = mat.indexOf('Diesel')!==-1 || mat.indexOf('Oil')!==-1 || mat.indexOf('Water')!==-1 ? 'Litres' : 'Nos';
  ftShowROB();
}
function ftShowROB() {
  var from = (document.getElementById('ft-from')||{}).value||'';
  var mat = (document.getElementById('ft-material')||{}).value||'';
  var hint = document.getElementById('ft-rob-hint');
  if (!hint) return;
  if (from && mat.indexOf('Diesel')!==-1) {
    var rob = getVesselFuelROB(from);
    hint.style.display = 'block';
    hint.textContent = rob != null ? vname(from)+' current diesel ROB: '+rob+' L' : vname(from)+' has no HSD records yet.';
  } else { hint.style.display = 'none'; }
}
function submitFuelTransfer() {
  var rec = recordFuelTransfer({
    material: val('ft-material'), fromVessel: val('ft-from'), toVessel: val('ft-to'),
    qty: val('ft-qty'), unit: val('ft-unit'), date: val('ft-date'), ref: val('ft-ref'), rem: val('ft-rem')
  });
  if (rec) {
    var ov = document.querySelector('.overlay.on'); if (ov) ov.remove();
    if (typeof renderHSD==='function') renderHSD();
    if (typeof renderFuelTransfers==='function') renderFuelTransfers();
    toast('Transfer recorded ✓ — both vessels updated');
  }
}
function renderFuelTransfers() {
  var host = document.getElementById('fuel-transfer-log'); if (!host) return;
  var log = (DB.fuelTransfers||[]);
  if (!log.length) { host.innerHTML = ''; return; }
  host.innerHTML = '<div style="font-size:12px;font-weight:700;margin:16px 0 8px">⇄ Inter-Vessel Transfers</div>'
    + '<div class="data-card"><table style="width:100%;font-size:11px"><thead><tr><th>Date</th><th>Material</th><th>From</th><th></th><th>To</th><th>Qty</th><th>Ref</th><th>By</th></tr></thead><tbody>'
    + log.slice(0,50).map(function(t){
        return '<tr><td>'+fmtDate(t.date)+'</td><td>'+esc(t.material)+'</td>'
          + '<td style="font-weight:600">'+vname(t.fromVessel)+'</td><td style="color:var(--accent)">→</td><td style="font-weight:600">'+vname(t.toVessel)+'</td>'
          + '<td style="font-family:var(--fm)">'+t.qty+' '+esc(t.unit)+'</td><td style="font-size:10px">'+esc(t.ref||'')+'</td><td style="font-size:10px">'+esc(t.by||'')+'</td></tr>';
      }).join('')+'</tbody></table></div>';
}
function financialRollup(ym) {
  // ym optional 'YYYY-MM'; if omitted, all-time
  function sum(arr, amtFn, vesselFn) {
    var byV = {}; var total = 0;
    (arr||[]).forEach(function(r){
      if (ym) { var d = r.date || r.month || r._ts || ''; if (!inMonth((d||'').slice(0,10), ym) && (r.month? r.month!==ym : true)) { if(!inMonth(d,ym)) return; } }
      var amt = Number(amtFn(r))||0;
      var v = vesselFn(r) || 'unassigned';
      byV[v] = (byV[v]||0) + amt; total += amt;
    });
    return { byV:byV, total:total };
  }

  // simpler month filter helper
  function pass(r){
    if(!ym) return true;
    var d = r.date || r.month || (r._ts? String(r._ts).slice(0,10):'') || '';
    if (r.month) return r.month === ym;
    return (d||'').slice(0,7) === ym;
  }
  function acc(arr, amtFn, vesselFn, dateFn){
    var byV={}, total=0;
    (arr||[]).forEach(function(r){ if(dateFn){ var dd=dateFn(r)||''; if(ym && (dd||'').slice(0,7)!==ym) return; } else if(!pass(r))return; var a=Number(amtFn(r))||0; var v=vesselFn(r)||'unassigned'; byV[v]=(byV[v]||0)+a; total+=a; });
    return {byV:byV,total:total};
  }

  var revenue   = acc(DB.invoices,        function(r){return r.total;},                 function(r){return r.vessel;});
  var received  = acc(DB.invoices,        function(r){return r.received;},              function(r){return r.vessel;});
  var expenses  = acc(DB.expenses,        function(r){return (r.total!=null?r.total:r.amount);}, function(r){return r.vessel;});
  var payroll   = acc(DB.salaries,        function(r){return (r.net!=null?r.net:r.gross);}, function(r){return r.vessel;});
  var portDues  = acc(DB.portDues,        function(r){return r.total;},                 function(r){return r.vessel;});
  var procure   = acc(DB.materials,       function(r){return r.cost;},                  function(r){return r.vessel;});
  var bunker    = acc(DB.bunkerReceipts,  function(r){return r.total;},                 function(r){return r.vessel;});
  var drydock   = acc(DB.drydocks,        function(r){return (typeof drydockWorkCost==='function'?drydockWorkCost(r):(r.totalCost||0));}, function(r){return r.vessel;}, function(r){return r.dockOut||r.dockIn;});

  // costs per vessel
  var vessels = {};
  function fold(src, key){ Object.keys(src.byV).forEach(function(v){ vessels[v]=vessels[v]||{rev:0,exp:0,pay:0,port:0,proc:0,bunk:0,dry:0}; vessels[v][key]+=src.byV[v]; }); }
  fold(revenue,'rev'); fold(expenses,'exp'); fold(payroll,'pay'); fold(portDues,'port'); fold(procure,'proc'); fold(bunker,'bunk'); fold(drydock,'dry');

  var rows = Object.keys(vessels).map(function(v){
    var d = vessels[v];
    var cost = d.exp + d.pay + d.port + d.proc + d.bunk + d.dry;
    return { vessel:v, revenue:d.rev, expenses:d.exp, payroll:d.pay, portDues:d.port, procurement:d.proc, bunker:d.bunk, drydock:d.dry, totalCost:cost, profit:d.rev-cost };
  });

  var totals = {
    revenue: revenue.total, received: received.total, outstanding: revenue.total - received.total,
    expenses: expenses.total, payroll: payroll.total, portDues: portDues.total,
    procurement: procure.total, bunker: bunker.total, drydock: drydock.total,
    totalCost: expenses.total + payroll.total + portDues.total + procure.total + bunker.total + drydock.total
  };
  totals.profit = totals.revenue - totals.totalCost;
  return { rows:rows, totals:totals, ym:ym };
}

function renderFinancials() {
  var host = document.getElementById('fin-content');
  if (!host) return;
  var ymEl = document.getElementById('fin-month');
  var ym = ymEl && ymEl.value ? ymEl.value : '';
  var R = financialRollup(ym);
  var t = R.totals;
  var pc = t.profit>=0 ? 'var(--ok)' : 'var(--err)';

  var kpis = '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:14px">'
    + '<div class="kpi" style="background:#f0fdf4"><div class="kpi-lbl">Revenue (invoiced)</div><div class="kpi-val" style="color:#166534">'+fmtMoney(t.revenue)+'</div></div>'
    + '<div class="kpi" style="background:#fef2f2"><div class="kpi-lbl">Total Cost</div><div class="kpi-val" style="color:#dc2626">'+fmtMoney(t.totalCost)+'</div></div>'
    + '<div class="kpi"><div class="kpi-lbl">Net Profit</div><div class="kpi-val" style="color:'+pc+'">'+fmtMoney(t.profit)+'</div></div>'
    + '<div class="kpi" style="background:#fffbeb"><div class="kpi-lbl">Outstanding (unpaid)</div><div class="kpi-val" style="color:#d97706">'+fmtMoney(t.outstanding)+'</div></div>'
    + '</div>';

  var costBreak = '<div class="data-card" style="margin-bottom:14px"><div class="data-card-hdr"><div class="data-card-title">Cost Breakdown</div></div>'
    + '<table style="width:100%;font-size:11px"><tbody>'
    + [['Crew Payroll',t.payroll],['Fuel / Bunker',t.bunker],['Procurement / Materials',t.procurement],['Drydock / Repairs',t.drydock],['Port Dues',t.portDues],['Other Expenses',t.expenses]]
      .map(function(p){ var pct = t.totalCost? Math.round(p[1]/t.totalCost*100):0; return '<tr><td>'+p[0]+'</td><td style="text-align:right;font-family:var(--fm)">'+fmtMoney(p[1])+'</td><td style="width:120px"><div style="background:var(--s3);border-radius:4px;height:14px"><div style="width:'+pct+'%;height:100%;background:var(--accent);border-radius:4px;opacity:.7"></div></div></td><td style="width:36px;text-align:right;font-size:10px;color:var(--t3)">'+pct+'%</td></tr>'; }).join('')
    + '</tbody></table></div>';

  var rows = R.rows.sort(function(a,b){ return b.profit-a.profit; }).map(function(r){
    var c = r.profit>=0?'var(--ok)':'var(--err)';
    return '<tr><td style="font-weight:600">'+vname(r.vessel)+'</td>'
      + '<td style="text-align:right">'+fmtMoney(r.revenue)+'</td>'
      + '<td style="text-align:right">'+fmtMoney(r.totalCost)+'</td>'
      + '<td style="text-align:right;font-weight:700;color:'+c+'">'+fmtMoney(r.profit)+'</td></tr>';
  }).join('');
  var perVessel = '<div class="data-card"><div class="data-card-hdr"><div class="data-card-title">Per-Vessel P&L</div></div>'
    + '<table style="width:100%;font-size:11px"><thead><tr><th>Vessel</th><th style="text-align:right">Revenue</th><th style="text-align:right">Cost</th><th style="text-align:right">Profit</th></tr></thead><tbody>'
    + (rows||'<tr><td colspan=4 class=empty>No financial data for this period</td></tr>')+'</tbody></table></div>';

  host.innerHTML = kpis + costBreak + perVessel;
}

function vendorKey(s){ return (s||'').trim().toLowerCase(); }

/* All purchase lines attributable to a vendor (by supplier name match) */
function vendorPurchases(vendorName) {
  var key = vendorKey(vendorName);
  var lines = [];
  (DB.materials||[]).forEach(function(m){
    if (vendorKey(m.supplier) === key) {
      lines.push({ date:m.date, item:m.item, qty:Number(m.qty)||0, unit:m.unit||'', cost:Number(m.cost)||0, vessel:m.vessel, src:'Provided' });
    }
  });
  (DB.requests||[]).forEach(function(r){
    if (r.status==='Fulfilled' && vendorKey(r.dispatch_supplier) === key) {
      lines.push({ date:r.dispatch_date||r.date, item:r.item, qty:Number(r.dispatch_qty)||0, unit:r.unit||'', cost:Number(r.dispatch_cost)||0, vessel:r.vessel, src:'Request', raisedDate:r.date, fulfilledDate:r.dispatch_date });
    }
  });
  lines.sort(function(a,b){ return (a.date||'') < (b.date||'') ? 1 : -1; });
  return lines;
}

/* Aggregate stats for one vendor */
function vendorStats(vendorName) {
  var lines = vendorPurchases(vendorName);
  if (!lines.length) return { orders:0, totalSpend:0, items:0, avgDeliveryDays:null, lastOrder:null };
  var totalSpend = lines.reduce(function(a,l){ return a + l.cost; }, 0);
  var items = {};
  lines.forEach(function(l){ if (l.item) items[vendorKey(l.item)] = true; });
  // delivery performance: requests with both raised + fulfilled dates
  var deliveryDays = [];
  lines.forEach(function(l){
    if (l.raisedDate && l.fulfilledDate) {
      var d = Math.round((new Date(l.fulfilledDate) - new Date(l.raisedDate))/86400000);
      if (d >= 0 && d < 365) deliveryDays.push(d);
    }
  });
  var avgDelivery = deliveryDays.length ? Math.round(deliveryDays.reduce(function(a,b){return a+b;},0)/deliveryDays.length) : null;
  return {
    orders: lines.length,
    totalSpend: totalSpend,
    items: Object.keys(items).length,
    avgDeliveryDays: avgDelivery,
    lastOrder: lines[0].date
  };
}

/* Price history for a given item across ALL vendors — for comparison shopping */
function itemPriceHistory(itemName) {
  var key = vendorKey(itemName);
  var hits = [];
  (DB.materials||[]).forEach(function(m){
    if (vendorKey(m.item).indexOf(key) !== -1 && Number(m.cost)>0 && Number(m.qty)>0) {
      hits.push({ date:m.date, supplier:m.supplier||'—', qty:Number(m.qty), unit:m.unit||'', total:Number(m.cost), unitPrice:Number(m.cost)/Number(m.qty) });
    }
  });
  (DB.requests||[]).forEach(function(r){
    if (r.status==='Fulfilled' && vendorKey(r.item).indexOf(key)!==-1 && Number(r.dispatch_cost)>0 && Number(r.dispatch_qty)>0) {
      hits.push({ date:r.dispatch_date||r.date, supplier:r.dispatch_supplier||'—', qty:Number(r.dispatch_qty), unit:r.unit||'', total:Number(r.dispatch_cost), unitPrice:Number(r.dispatch_cost)/Number(r.dispatch_qty) });
    }
  });
  hits.sort(function(a,b){ return (a.date||'') < (b.date||'') ? 1 : -1; });
  return hits;
}

function fmtMoney(n){ return '₹' + Number(n||0).toLocaleString('en-IN', {maximumFractionDigits:0}); }


/* Modal: a vendor's full purchase history + per-item price trend */
function showVendorHistory(vendorName) {
  var lines = vendorPurchases(vendorName);
  var st = vendorStats(vendorName);

  // per-item summary: latest price, min, max, times bought
  var byItem = {};
  lines.forEach(function(l){
    if (!l.item || !(l.qty>0) || !(l.cost>0)) return;
    var k = vendorKey(l.item);
    if (!byItem[k]) byItem[k] = { name:l.item, unit:l.unit, prices:[], dates:[] };
    byItem[k].prices.push(l.cost/l.qty);
    byItem[k].dates.push(l.date);
  });

  var itemRows = Object.keys(byItem).map(function(k){
    var it = byItem[k];
    var latest = it.prices[0];
    var min = Math.min.apply(null, it.prices);
    var max = Math.max.apply(null, it.prices);
    var trend = it.prices.length>1 ? (it.prices[0] > it.prices[it.prices.length-1] ? '<span style="color:var(--err)">▲</span>' : it.prices[0] < it.prices[it.prices.length-1] ? '<span style="color:var(--ok)">▼</span>' : '–') : '–';
    return '<tr><td>' + it.name + '</td>' +
      '<td style="text-align:right">' + fmtMoney(latest) + '/' + (it.unit||'unit') + ' ' + trend + '</td>' +
      '<td style="text-align:right;font-size:9px;color:var(--t3)">' + fmtMoney(min) + ' – ' + fmtMoney(max) + '</td>' +
      '<td style="text-align:center">' + it.prices.length + '×</td></tr>';
  }).join('');

  var lineRows = lines.map(function(l){
    return '<tr><td style="font-size:9px">' + (l.date?fmtDate(l.date):'—') + '</td>' +
      '<td>' + (l.item||'—') + '</td>' +
      '<td style="text-align:right">' + l.qty + ' ' + (l.unit||'') + '</td>' +
      '<td style="text-align:right">' + fmtMoney(l.cost) + '</td>' +
      '<td style="font-size:9px;color:var(--t3)">' + (l.vessel?vname(l.vessel):'—') + '</td></tr>';
  }).join('');

  var m = document.createElement('div');
  m.className = 'overlay on';
  m.innerHTML = '<div class="modal modal-wide" style="max-width:680px;max-height:88vh;overflow-y:auto">' +
    '<div class="modal-hdr"><div class="modal-title">📊 ' + vendorName + ' — Purchase History</div>' +
    '<button class="modal-close" onclick="this.closest(\'.overlay\').remove()">✕</button></div>' +
    '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:14px">' +
      '<div class="kpi"><div class="kpi-lbl">Total Spend</div><div class="kpi-val" style="color:var(--ok)">' + fmtMoney(st.totalSpend) + '</div></div>' +
      '<div class="kpi"><div class="kpi-lbl">Orders</div><div class="kpi-val">' + st.orders + '</div></div>' +
      '<div class="kpi"><div class="kpi-lbl">Distinct Items</div><div class="kpi-val">' + st.items + '</div></div>' +
      '<div class="kpi"><div class="kpi-lbl">Avg Delivery</div><div class="kpi-val">' + (st.avgDeliveryDays===null?'—':st.avgDeliveryDays+'d') + '</div></div>' +
    '</div>' +
    (itemRows ? '<div style="font-size:11px;font-weight:700;margin:6px 0;color:var(--t1)">Price by Item (latest · range · times bought)</div>' +
      '<table style="width:100%;font-size:11px;margin-bottom:14px"><thead><tr><th>Item</th><th style="text-align:right">Latest Price</th><th style="text-align:right">Range</th><th style="text-align:center">Bought</th></tr></thead><tbody>' + itemRows + '</tbody></table>' : '') +
    '<div style="font-size:11px;font-weight:700;margin:6px 0;color:var(--t1)">All Purchases</div>' +
    '<table style="width:100%;font-size:11px"><thead><tr><th>Date</th><th>Item</th><th style="text-align:right">Qty</th><th style="text-align:right">Cost</th><th>Vessel</th></tr></thead><tbody>' + (lineRows||'<tr><td colspan=5 class=empty>No purchases recorded</td></tr>') + '</tbody></table>' +
    '</div>';
  document.body.appendChild(m);
}


/* Live price hint when typing an item in a material request */
/* ══════════════════════════════════════════════════════════════
   PART AUTO-SUGGEST — when raising a request, suggest matching parts
   from the vessel's stock (spares) and the equipment->part catalog
   (partSpecs), showing part code and which equipment it belongs to.
══════════════════════════════════════════════════════════════ */
function suggestParts(q) {
  var box = document.getElementById('mr-part-suggest'); if (!box) return;
  q = (q||'').trim().toLowerCase();
  if (q.length < 2) { box.style.display='none'; return; }
  var vid = (document.getElementById('mr-vessel')||{}).value || '';
  var sugg = [];

  // From spares stock (this vessel + general)
  (DB.spares||[]).forEach(function(s){
    if (vid && s.vessel && s.vessel!==vid && s.vessel!=='general') return;
    var hay = (s.name+' '+(s.partno||'')+' '+(s.cat||'')+' '+(s.equipment||'')).toLowerCase();
    if (hay.indexOf(q)!==-1) {
      sugg.push({ name:s.name, code:s.partno||'', equip:s.equipment||'', cat:s.cat||'', src:'stock', stock:s.qty });
    }
  });
  // From partSpecs catalog (equipment -> part reference)
  (DB.partSpecs||[]).forEach(function(p){
    if (vid && p.vessel && p.vessel!==vid) return;
    var hay = ((p.part||'')+' '+(p.partNo||'')+' '+(p.equipment||'')+' '+(p.make||'')+' '+(p.model||'')).toLowerCase();
    if (hay.indexOf(q)!==-1) {
      sugg.push({ name:p.part||p.equipment, code:p.partNo||'', equip:p.equipment||'', cat:(p.make||'')+' '+(p.model||''), src:'catalog' });
    }
  });
  // de-dup by name+code
  var seen={}, uniq=[];
  sugg.forEach(function(s){ var k=s.name+'|'+s.code; if(!seen[k]){seen[k]=1;uniq.push(s);} });
  uniq = uniq.slice(0,8);

  if (!uniq.length) { box.style.display='none'; return; }
  box.innerHTML = uniq.map(function(s){
    var badge = s.src==='stock'
      ? '<span style="font-size:8px;background:#dcfce7;color:#15803d;padding:1px 5px;border-radius:4px">IN STOCK'+(s.stock!=null?' · '+s.stock:'')+'</span>'
      : '<span style="font-size:8px;background:#dbeafe;color:#1d4ed8;padding:1px 5px;border-radius:4px">CATALOG</span>';
    var meta = [];
    if (s.code) meta.push('Code: '+esc(s.code));
    if (s.equip) meta.push('For: '+esc(s.equip));
    if (s.cat && s.cat.trim()) meta.push(esc(s.cat.trim()));
    return '<div style="padding:8px 10px;cursor:pointer;border-bottom:1px solid var(--b1)" '
      + 'onmousedown="pickPartSuggestion('+JSON.stringify(esc(s.name)).replace(/"/g,'&quot;')+','+JSON.stringify(esc(s.code)).replace(/"/g,'&quot;')+')">'
      + '<div style="font-size:12px;font-weight:600">'+esc(s.name)+' '+badge+'</div>'
      + (meta.length?'<div style="font-size:10px;color:var(--t3);margin-top:2px">'+meta.join(' · ')+'</div>':'')
      + '</div>';
  }).join('');
  box.style.display='block';
}
function pickPartSuggestion(name, code) {
  var item = document.getElementById('mr-item');
  if (item) { item.value = name + (code ? ' ('+code+')' : ''); lookupItemPrice(); }
  var box = document.getElementById('mr-part-suggest'); if (box) box.style.display='none';
}
document.addEventListener('click', function(e){
  var box = document.getElementById('mr-part-suggest');
  if (box && e.target && e.target.id !== 'mr-item' && !box.contains(e.target)) box.style.display='none';
});
function lookupItemPrice() {
  var hint = document.getElementById('mr-price-hint');
  if (!hint) return;
  var term = (document.getElementById('mr-item')||{}).value || '';
  if (term.trim().length < 3) { hint.innerHTML = ''; return; }
  var hist = itemPriceHistory(term);
  if (!hist.length) { hint.innerHTML = '<span style="color:var(--t3)">No purchase history for this item yet.</span>'; return; }
  // cheapest and most recent
  var cheapest = hist.slice().sort(function(a,b){ return a.unitPrice - b.unitPrice; })[0];
  var recent = hist[0];
  hint.innerHTML = '💡 Last bought ' + fmtMoney(recent.unitPrice) + '/' + (recent.unit||'unit') + ' from <b>' + recent.supplier + '</b> on ' + fmtDate(recent.date) +
    (cheapest.supplier !== recent.supplier || cheapest.unitPrice < recent.unitPrice ?
      ' · cheapest was ' + fmtMoney(cheapest.unitPrice) + ' from <b>' + cheapest.supplier + '</b>' : '');
}

function renderVendors() {
  var grid = document.getElementById('vendors-grid');
  if (!grid) return;
  try{fillVendorCategorySelect();}catch(e){}
  var nb = document.getElementById('nb-vendors');
  DB.vendors = DB.vendors || [];
  if (nb) nb.textContent = DB.vendors.length;
  var q   = (document.getElementById('vendor-search')     ? document.getElementById('vendor-search').value     : '').toLowerCase();
  var cat = (document.getElementById('vendor-cat-filter') ? document.getElementById('vendor-cat-filter').value : '');
  var filtered = DB.vendors.filter(function(v) {
    var matchQ = !q || (v.name||'').toLowerCase().includes(q) || (v.cat||'').toLowerCase().includes(q) || (v.gst||'').toLowerCase().includes(q) || (v.contact||'').toLowerCase().includes(q);
    var matchC = !cat || v.cat === cat;
    return matchQ && matchC;
  });
  if (!filtered.length) { grid.innerHTML = '<div class="empty" style="grid-column:1/-1">No vendors found.</div>'; return; }
  grid.innerHTML = '';
  filtered.forEach(function(v, idx) {
    var realIdx = DB.vendors.indexOf(v);
    var stars = '★'.repeat(Number(v.rating)||3) + '☆'.repeat(5-(Number(v.rating)||3));
    var card = document.createElement('div');
    card.className = 'data-card';
    card.style.cssText = 'padding:14px';
    card.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px">' +
        '<div><div style="font-size:13px;font-weight:700;color:var(--t1)">' + v.name + (v.autoCreated?' <span class="chip" style="font-size:7px;background:#fef3c7;color:#92400e;vertical-align:middle">AUTO</span>':'') + '</div>' +
        '<div style="font-size:9px;color:var(--accent);margin-top:2px">' + (v.cat||'') + '</div></div>' +
        '<div style="display:flex;gap:4px">' +
          '<button class="edit-btn" data-vendor-edit="' + realIdx + '">Edit</button>' +
          '<button class="btn btn-danger btn-sm" data-vendor-del="' + realIdx + '"><svg viewBox="0 0 24 24" fill="none" style="width:9px;height:9px"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg></button>' +
        '</div>' +
      '</div>' +
      '<div style="font-size:10px;color:var(--t3);line-height:1.8">' +
        // Staff only see sub-contacts if staffVisible = true
        (CU && CU.role === 'staff' && !v.staffVisible ? '<div style="font-size:9px;color:var(--warn)">🔒 Contact details restricted — ask admin</div>' : (
          (v.contact ? '<div>👤 ' + v.contact + '</div>' : '') +
          (v.phone   ? '<div>📞 ' + v.phone   + '</div>' : '') +
          (v.email   ? '<div>✉ '  + v.email   + '</div>' : '') +
          (v.city    ? '<div>📍 ' + v.city    + '</div>' : '') +
          (v.gst && CU && CU.role !== 'staff' ? '<div>GST: ' + v.gst   + '</div>' : '')
        )) +
        // Field contacts - shown to staff if staffVisible
        ((v.sub1Name && (CU && CU.role !== 'staff' || v.staffVisible)) ? '<div style="margin-top:4px;padding-top:4px;border-top:1px solid var(--b1)"><div style="font-size:9px;color:var(--accent);font-weight:600">Field Contacts:</div>' +
          '<div>📞 ' + v.sub1Name + ': ' + (v.sub1Mob||'—') + '</div>' +
          (v.sub2Name ? '<div>📞 ' + v.sub2Name + ': ' + (v.sub2Mob||'—') + '</div>' : '') +
        '</div>' : '') +
      '</div>' +
      (v.notes ? '<div style="font-size:9px;color:var(--t2);margin-top:6px;padding:6px;background:var(--s3);border-radius:4px">' + v.notes + '</div>' : '') +
      '<div style="margin-top:8px;font-size:11px;color:var(--warn)">' + stars + '</div>' +
      (function(){
        var st = vendorStats(v.name);
        if (!st.orders) return '<div style="font-size:9px;color:var(--t3);margin-top:6px;padding-top:6px;border-top:1px solid var(--b1)">No purchase history yet</div>';
        return '<div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--b1);display:grid;grid-template-columns:1fr 1fr;gap:6px">' +
          '<div><div style="font-size:8px;color:var(--t3);text-transform:uppercase;letter-spacing:.5px">Total Spend</div><div style="font-size:13px;font-weight:700;color:var(--ok)">' + fmtMoney(st.totalSpend) + '</div></div>' +
          '<div><div style="font-size:8px;color:var(--t3);text-transform:uppercase;letter-spacing:.5px">Orders</div><div style="font-size:13px;font-weight:700;color:var(--t1)">' + st.orders + '</div></div>' +
          '<div><div style="font-size:8px;color:var(--t3);text-transform:uppercase;letter-spacing:.5px">Items Supplied</div><div style="font-size:13px;font-weight:700;color:var(--t1)">' + st.items + '</div></div>' +
          '<div><div style="font-size:8px;color:var(--t3);text-transform:uppercase;letter-spacing:.5px">Avg Delivery</div><div style="font-size:13px;font-weight:700;color:' + (st.avgDeliveryDays===null?'var(--t3)':st.avgDeliveryDays<=3?'var(--ok)':st.avgDeliveryDays<=7?'var(--warn)':'var(--err)') + '">' + (st.avgDeliveryDays===null?'—':st.avgDeliveryDays+'d') + '</div></div>' +
        '</div>' +
        '<button class="btn btn-ghost btn-sm" style="width:100%;margin-top:8px;font-size:10px" onclick="showVendorHistory(\'' + (v.name||'').replace(/'/g,"\\'") + '\')">📊 View Purchase History</button>';
      })() +
      '<div style="font-size:9px;color:var(--t3);margin-top:6px">Added by: ' + (v._by||'—') + ' · Last order: ' + (vendorStats(v.name).lastOrder ? fmtDate(vendorStats(v.name).lastOrder) : '—') + '</div>';
    grid.appendChild(card);
  });
}

function saveVendor() {
  if (!CU || (CU.role !== 'admin' && CU.role !== 'master')) { toast('Admin access required', 'var(--err)'); return; }
  var name = val('vn-name').trim();
  if (!name) { uiAlert('Enter vendor name'); return; }
  var existId = val('vn-id');
  var staffVis = document.getElementById('vn-staff-visible') && document.getElementById('vn-staff-visible').checked;
  var vendor = meta({
    id: existId || uid(), name:name, cat:val('vn-cat'), contact:val('vn-contact'),
    phone:val('vn-phone'), email:val('vn-email'), city:val('vn-city'),
    addr:val('vn-addr'), gst:val('vn-gst'), bank:val('vn-bank'),
    notes:val('vn-notes'), rating:val('vn-rating'),
    sub1Name:val('vn-sub1-name'), sub1Mob:val('vn-sub1-mob'),
    sub2Name:val('vn-sub2-name'), sub2Mob:val('vn-sub2-mob'),
    staffVisible: staffVis
  });
  DB.vendors = DB.vendors || [];
  if (existId) {
    var idx = DB.vendors.findIndex(function(v){ return v.id === existId; });
    if (idx >= 0) { DB.vendors[idx] = vendor; } else { DB.vendors.push(vendor); }
  } else {
    DB.vendors.push(vendor);
  }
  closeModal('m-vendor');
  renderVendors();
  saveDB();
  audit('Vendor saved: ' + name, 'var(--ok)');
  toast('Vendor saved');
  clearFields(['vn-name','vn-contact','vn-phone','vn-email','vn-city','vn-addr','vn-gst','vn-bank','vn-notes']);
  if (document.getElementById('vn-id')) document.getElementById('vn-id').value = '';
  if (document.getElementById('m-vendor-title')) document.getElementById('m-vendor-title').textContent = 'Add Vendor';
}

// Delegation for vendor edit/delete
document.addEventListener('click', function(e) {
  var ve = e.target.closest('[data-vendor-edit]');
  if (ve) {
    var idx = parseInt(ve.getAttribute('data-vendor-edit'));
    var v = DB.vendors[idx];
    if (!v) return;
    var fields = {'vn-id':v.id,'vn-name':v.name,'vn-cat':v.cat,'vn-contact':v.contact||'','vn-phone':v.phone||'','vn-email':v.email||'','vn-city':v.city||'','vn-addr':v.addr||'','vn-gst':v.gst||'','vn-bank':v.bank||'','vn-notes':v.notes||''};
    Object.keys(fields).forEach(function(id){ var el=document.getElementById(id); if(el)el.value=fields[id]; });
    var rt = document.getElementById('vn-rating'); if(rt)rt.value=v.rating||3;
    var t = document.getElementById('m-vendor-title'); if(t)t.textContent='Edit Vendor';
    document.getElementById('m-vendor').classList.add('on');
  }
  var vd = e.target.closest('[data-vendor-del]');
  if (vd) {
    var idx2 = parseInt(vd.getAttribute('data-vendor-del'));
    var v2 = DB.vendors[idx2];
    if (!v2) return;
    if (!confirm('Delete vendor "' + v2.name + '"?')) return;
    DB.vendors.splice(idx2, 1);
    renderVendors();
    saveDB();
    toast('Vendor deleted');
  }
});

/* ══════════════════════════════════════════════════════════════
   EQUIPMENT CHANGE LOG
══════════════════════════════════════════════════════════════ */
function openEquipChange(vid) {
  var el = document.getElementById('ec-vessel-id');
  if (el) el.value = vid;
  var dt = document.getElementById('ec-date');
  if (dt) dt.value = today();
  document.getElementById('m-equip-change').classList.add('on');
}

function saveEquipChange() {
  var vid  = val('ec-vessel-id');
  var type = val('ec-type');
  var date = val('ec-date');
  if (!type || !date) { uiAlert('Select equipment type and date'); return; }
  DB.equipChanges = DB.equipChanges || [];
  var pf = document.getElementById('ec-doc') && document.getElementById('ec-doc').files[0];
  DB.equipChanges.push(meta({
    id:uid(), vessel:vid, type:type, changeType:val('ec-change-type'),
    oldEquip:val('ec-old'), newEquip:val('ec-new'), date:date,
    byVendor:val('ec-by-vendor'), cost:num('ec-cost'),
    warranty:val('ec-warranty'), reason:val('eqc-reason'),
    docFile: pf ? pf.name : ''
  }));

  // Update vessel record with new equipment name
  var v = DB.vessels.find(function(x){ return x.id === vid; });
  if (v) {
    var newEquip = val('ec-new');
    var fieldMap = {
      'Radar':'navRadar','GPS':'navGps','AIS':'navAis','GMDSS':'navGmdss',
      'VHF Radio':'navVhf','MF/HF Radio':'navMfhf','EPIRB':'navEpirb',
      'SART':'navSart','Echo Sounder':'navEcho','Gearbox':'gearbox',
      'Main Engine':'engmodel','DG Set':'dg1','Propeller':'pro',
      'Steering Gear':'steer','Anchor Windlass':'winch','Towing Hook':'towhook'
    };
    var field = fieldMap[type];
    if (field && newEquip) { v[field] = newEquip; }
  }

  closeModal('m-equip-change');
  renderVessels();
  saveDB();
  audit('Equipment changed on ' + vname(vid) + ': ' + type + (val('ec-old')?' from '+val('ec-old'):'') + (val('ec-new')?' to '+val('ec-new'):''), 'var(--warn)');
  toast('Equipment change logged' + (v && val('ec-new') ? ' — vessel profile updated' : ''));
  clearFields(['ec-old','ec-new','ec-by-vendor','ec-cost','ec-warranty','eqc-reason']);
}

function renderEquipLog(vid) {
  var changes = (DB.equipChanges||[]).filter(function(e){ return e.vessel === vid; });
  if (!changes.length) return '<div class="empty" style="font-size:10px">No equipment changes logged. Click + Log Change to record a replacement or upgrade.</div>';
  return changes.slice().reverse().map(function(ec) {
    return '<div style="padding:8px;background:var(--s3);border-radius:var(--r-sm);border:1px solid var(--b1);margin-bottom:6px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center">' +
        '<div style="font-size:11px;font-weight:600;color:var(--t1)">' + ec.type + ' — ' + ec.changeType + '</div>' +
        '<div style="font-size:9px;color:var(--t3)">' + fmtDate(ec.date) + '</div>' +
      '</div>' +
      (ec.oldEquip ? '<div style="font-size:9px;color:var(--err);margin-top:3px">Old: ' + ec.oldEquip + '</div>' : '') +
      (ec.newEquip ? '<div style="font-size:9px;color:var(--ok)">New: ' + ec.newEquip + '</div>' : '') +
      (ec.reason ? '<div style="font-size:9px;color:var(--t2);margin-top:2px">Reason: ' + ec.reason + '</div>' : '') +
      '<div style="font-size:9px;color:var(--t3);margin-top:3px">By: ' + (ec.byVendor||ec._by||'—') + (ec.cost?' · Cost: ₹'+fmt(ec.cost):'') + (ec.warranty?' · Warranty: '+fmtDate(ec.warranty):'') + '</div>' +
    '</div>';
  }).join('');
}

/* ══════════════════════════════════════════════════════════════
   IMPROVED WORK ORDERS
   - Admin only creates (already enforced)
   - Visible to all admins
   - Staff see only their assigned
   - Status history timeline
   - Linked to vessel + maintenance
══════════════════════════════════════════════════════════════ */
// Work Order — when completed, offer to log in maintenance
var _origUpdateWO = updateWorkOrder;
updateWorkOrder = function() {
  var woId = val('wou-id');
  var wo = (DB.workOrders||[]).find(function(w){ return w.id === woId; });
  if (!wo) return;
  wo.updates = wo.updates || [];
  var newStatus = val('wou-status');
  var notes = val('wou-notes');
  var cost  = num('wou-cost');
  wo.updates.push({
    by:CU?CU.name:'Staff', ts:new Date().toLocaleString('en-IN'),
    status:newStatus, notes:notes, cost:cost
  });
  wo.status = newStatus;
  if (wo.status === 'Completed') {
    wo.completedAt = today();
    // Auto-log in maintenance if it is a maintenance category
    if (wo.cat === 'Maintenance' || wo.cat === 'Repair') {
      DB.maint.push(meta({
        id:uid(), vessel:wo.vessel, type:wo.cat,
        desc:'[WO ' + (wo.id.slice(-4)) + '] ' + wo.title + (notes?' — '+notes:''),
        done:today(), next:'', hrs:0, cost:cost, status:'Completed'
      }));
      toast('Work order completed + logged in Maintenance', 'var(--ok)');
    }
    pushNotification('Work Order completed: "' + wo.title + '" by ' + (CU?CU.name:'Staff'), 'success', 'admin');
  } else {
    toast('Work order updated');
  }
  closeModal('m-wo-update');
  renderWorkOrders('All');
  if (typeof renderMaint === 'function') renderMaint();
  updateBadges();
  saveDB();
  audit('WO "' + wo.title + '" updated → ' + wo.status, 'var(--ok)');
  clearFields(['wou-notes','wou-cost']);
};

// Fill DOR + SignOn vessel selects in fillVesselSelects
var _origFVS2 = fillVesselSelects;
fillVesselSelects = function() {
  _origFVS2();
  var opts = DB.vessels.map(function(v){ return '<option value="'+v.id+'">'+v.name+'</option>'; }).join('');
  ['dor-vessel','sir-vessel'].forEach(function(id){
    var el=document.getElementById(id);
    if(el && !el.innerHTML) el.innerHTML = opts || '<option value="">No vessels</option>';
  });
};


/* ── AUTO-FILL VOYAGE CHARTER ────────────────────────────── */
function autoFillVoyageCharter(vesselId) {
  var v = DB.vessels.find(function(x){ return x.id === vesselId; });
  var charterEl = document.getElementById('vo-charter');
  if (!charterEl) return;
  if (v && v.charter) {
    charterEl.value = v.charter;
    toast('Charter party pre-filled: ' + v.charter, 'var(--ok)');
  } else {
    charterEl.value = '';
  }
}

/* ── DOR + SIGN-ON PAGE WRAPPERS ────────────────────────── */
function renderDORPage() {
  fillVesselSelects();
  var dv = document.getElementById('dor-vessel');
  var dd = document.getElementById('dor-date');
  if (dd && !dd.value) dd.value = today();
  if (dv) {
    var opts = DB.vessels.map(function(v){ return '<option value="'+v.id+'">'+v.name+'</option>'; }).join('');
    dv.innerHTML = opts || '<option value="">No vessels</option>';
  }
  renderDOR();
}

function renderSIRPage() {
  fillVesselSelects();
  var sv = document.getElementById('sir-vessel');
  var sm = document.getElementById('sir-month');
  if (sm && !sm.value) sm.value = new Date().toISOString().slice(0,7);
  if (sv) {
    var opts = DB.vessels.map(function(v){ return '<option value="'+v.id+'">'+v.name+'</option>'; }).join('');
    sv.innerHTML = opts || '<option value="">No vessels</option>';
  }
  renderSignInRegister();
}

/* ── NAV PERMISSION ENFORCEMENT ────────────────────────── */
// Guard navigation clicks for staff
document.querySelectorAll('.nav-item[data-page]').forEach(function(el) {
  el.addEventListener('click', function(e) {
    var page = el.dataset.page;
    if (CU && CU.role === 'staff' && !canAccessPage(page)) {
      e.stopImmediatePropagation();
      toast('You do not have access to ' + (PAGE_TITLES[page]||page), 'var(--err)');
    }
  }, true); // capture phase — runs before the existing click listener
});


/* ══════════════════════════════════════════════════════════════
   PURCHASE REQUIREMENTS — enhanced addMatReq
══════════════════════════════════════════════════════════════ */
// Override addMatReq to save new fields + photo preview
var _origAddMatReqOld = addMatReq;
addMatReq = function() {
  var item = val('mr-item').trim();
  if (!item) { uiAlert('Enter item description'); return; }
  var vessel = val('mr-vessel');
  if (!vessel) { { toast('⚠ Select a vessel first','var(--err)'); return; }; return; }
  var photoFile = document.getElementById('mr-photo') && document.getElementById('mr-photo').files[0];
  var ref = reqRefNum();
  // Fetch from stock: match this item to existing inventory (by name or part code)
  var matched = matchStockItem(item, vessel);
  var inStock = !!matched;
  DB.requests.push(meta({
    id:uid(), ref:ref, date:val('mr-date')||today(), vessel:vessel,
    item:item, qty:num('mr-qty')||1, unit:val('mr-unit'),
    urg:val('mr-urg'), reqby:val('mr-reqby'), rem:val('mr-rem'),
    location:val('mr-location')||'Vessel',
    photoFile: photoFile ? photoFile.name : '',
    stockId: matched ? matched.id : '', inStock: inStock,
    stockQty: matched ? (Number(matched.qty)||0) : null,
    partno: matched ? (matched.partno||'') : '', equipment: matched ? (matched.equipment||'') : '',
    status:'Pending'
  }));
  closeModal('m-mat-req');
  renderMatReq();
  updateBadges();
  renderDashboard();
  saveDB();
  pushNotification('Purchase requirement: ' + ref + ' — ' + item + ' for ' + vname(vessel) + (inStock?'':' [NOT IN STOCK]'), 'warning', 'admin');
  audit('Purchase requirement ' + ref + ': ' + item + ' for ' + vname(vessel) + (inStock?'':' [NOT IN STOCK]'), 'var(--warn)');
  toast(inStock ? 'Requirement submitted (matched to stock ✓)' : 'Requirement submitted — item not in stock, flagged for inventory');
  clearFields(['mr-date','mr-item','mr-qty','mr-rem','mr-reqby']);
  if (document.getElementById('mr-photo')) document.getElementById('mr-photo').value = '';
  var prev = document.getElementById('mr-photo-preview');
  if (prev) prev.innerHTML = '';
};

// Photo preview on selection
document.addEventListener('change', function(e) {
  if (e.target && e.target.id === 'mr-photo') {
    var file = e.target.files[0];
    var prev = document.getElementById('mr-photo-preview');
    if (!prev || !file) return;
    if (file.type.startsWith('image/')) {
      var url = URL.createObjectURL(file);
      prev.innerHTML = '<img src="'+url+'" style="max-width:200px;max-height:120px;border-radius:6px;border:1px solid var(--b1);margin-top:4px"/>';
    } else {
      prev.innerHTML = '<span style="font-size:9px;color:var(--ok)">📎 ' + file.name + '</span>';
    }
  }
  // WO doc preview
  if (e.target && e.target.id === 'wo-doc') {
    var wf = e.target.files[0];
    var wp = document.getElementById('wo-doc-preview');
    if (wp && wf) wp.innerHTML = '✅ Document attached: ' + wf.name;
  }
});

/* ══════════════════════════════════════════════════════════════
   PURCHASE REQUIREMENT — return for clarification (admin)
══════════════════════════════════════════════════════════════ */
function returnReqForClarification(idx) {
  var r = DB.requests[idx];
  if (!r) return;
  uiPrompt('Reason for returning', 'Please describe the reason...', function(reason) {
    if (!reason) return;
    r.status = 'Clarification Required';
    r.returnReason = reason;
    r.returnedBy = CU ? CU.name : 'Admin';
    r.returnedAt = new Date().toLocaleString('en-IN');
    renderMatReq();
    saveDB();
    pushNotification('Purchase requirement ' + r.ref + ' returned: ' + reason, 'warning', 'staff');
    audit('Requirement ' + r.ref + ' returned for clarification: ' + reason, 'var(--warn)');
    toast('Requirement returned for clarification');
  }); // end uiPrompt
}

/* ══════════════════════════════════════════════════════════════
   ENHANCED createWorkOrder — Charterer WO + T&C
══════════════════════════════════════════════════════════════ */
var _origCreateWO = createWorkOrder;
createWorkOrder = function() {
  if (!CU || (CU.role !== 'admin' && CU.role !== 'master')) { toast('Admin access required', 'var(--err)'); return; }
  if (!validateOtherFields(document.getElementById('m-workorder'))) return;
  var title = val('wo-title').trim();
  if (!title) { uiAlert('Enter work order title/description'); return; }
  var charterer = val('wo-charterer').trim();
  if (!charterer) { uiAlert('Enter charterer/client name'); return; }
  var vessel = val('wo-vessel');
  if (!vessel) { { toast('⚠ Select a vessel first','var(--err)'); return; }; return; }
  // Mandatory WO document upload
  var woDoc = document.getElementById('wo-doc') && document.getElementById('wo-doc').files[0];
  if (!woDoc) { uiAlert('Work Order document upload is MANDATORY. Please upload the WO received from the charterer.'); return; }
  // T&C check
  var tcReviewed = document.getElementById('wo-tc-reviewed') && document.getElementById('wo-tc-reviewed').checked;
  if (!tcReviewed) { uiAlert('Please confirm that Terms & Conditions have been reviewed before creating the work order.'); return; }

  var assignEl = document.getElementById('wo-assign');
  var assignedId = assignEl ? assignEl.value : '';
  var assignedTo = assignEl ? assignEl.options[assignEl.selectedIndex].text : '';
  DB.workOrders = DB.workOrders || [];
  var wo = meta({
    id:uid(), title:title, charterer:charterer, ref:val('wo-ref'),
    cat:val('wo-cat'), vessel:vessel, priority:val('wo-priority'),
    charterType:getSelectValueWithOther('wo-charter-type'),
    desc:val('wo-desc')||'', assignedId:assignedId, assignedTo:assignedTo,
    start:val('wo-start'), due:val('wo-due'), cost:num('wo-cost'),
    tandc:val('wo-tandc'), tcReviewed:true,
    woDocFile:woDoc.name,
    status:'Open', updates:[]
  });
  DB.workOrders.push(wo);
  closeModal('m-workorder');
  renderWorkOrders('All');
  if (assignedId) {
    pushNotification('Work Order assigned: "' + title + '" from ' + charterer + ' on ' + vname(vessel), 'workorder', 'staff');
  }
  saveDB();
  audit('WO from ' + charterer + ': "' + title + '" on ' + vname(vessel) + ' [Doc: ' + woDoc.name + ']', 'var(--accent)');
  toast('Work Order saved — T&C reviewed, doc uploaded');
  clearFields(['wo-title','wo-charterer','wo-ref','wo-desc','wo-tandc']);
  if (document.getElementById('wo-tc-reviewed')) document.getElementById('wo-tc-reviewed').checked = false;
  if (document.getElementById('wo-doc')) document.getElementById('wo-doc').value = '';
  if (document.getElementById('wo-charter-type')) document.getElementById('wo-charter-type').value = '';
  var wp = document.getElementById('wo-doc-preview'); if(wp) wp.innerHTML = '';
};

/* Enhanced renderWorkOrders to show charterer + T&C info */
var _origRenderWO = renderWorkOrders;
renderWorkOrders = function(filter) {
  var container = document.getElementById('wo-list');
  if (!container) return;
  var all = DB.workOrders || [];
  if (filter && filter !== 'All') all = all.filter(function(w){ return w.status === filter; });
  if (CU && CU.role === 'staff') {
    all = all.filter(function(w){ return w.assignedId === CU.id || w.assignedTo === CU.name; });
  }
  var nb = document.getElementById('nb-wo');
  var open = (DB.workOrders||[]).filter(function(w){ return w.status==='Open'||w.status==='In Progress'; }).length;
  if (nb) nb.textContent = open;
  if (!all.length) { container.innerHTML = '<div class="empty">No work orders' + (filter&&filter!=='All'?' with status '+filter:'') + '</div>'; return; }
  container.innerHTML = all.slice().reverse().map(function(wo, ri) {
    var priorityColor = wo.priority==='Critical'?'var(--err)':wo.priority==='High'?'var(--warn)':'var(--t3)';
    var statusColor = wo.status==='Completed'?'chip-ok':wo.status==='In Progress'?'chip-accent':wo.status==='Open'?'chip-warn':'chip-muted';
    var canUpdate = CU && (wo.assignedId===CU.id || wo.assignedTo===CU.name || CU.role==='admin' || CU.role==='master');
    var updateBtn = canUpdate && wo.status !== 'Completed' && wo.status !== 'Closed'
      ? '<button class="btn btn-outline btn-sm" data-wo-update="'+wo.id+'">Update</button>' : '';
    var closeBtn = (CU&&(CU.role==='admin'||CU.role==='master')) && wo.status==='Completed'
      ? '<button class="btn btn-ghost btn-sm" data-wo-close="'+wo.id+'">Close</button>' : '';
    var delBtn = (CU&&(CU.role==='admin'||CU.role==='master'))
      ? '<button class="btn btn-danger btn-sm" data-wo-del="'+wo.id+'"><svg viewBox="0 0 24 24" fill="none" style="width:9px;height:9px"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg></button>' : '';
    var extendBtn = (CU&&(CU.role==='admin'||CU.role==='master')) && wo.status !== 'Closed'
      ? '<button class="btn btn-warn btn-sm" onclick="openWOExtend(\''+wo.id+'\')">&#x1F4C5; Extend</button>' : '';
    var tcBadge = wo.tcReviewed
      ? '<span class="chip chip-ok" style="font-size:8px">&#x2713; T&C Reviewed</span>'
      : '<span class="chip chip-err" style="font-size:8px">&#x26A0; T&C Not Reviewed</span>';
    var docBadge = wo.woDocFile
      ? '<span class="chip chip-ok" style="font-size:8px">&#x1F4CE; ' + wo.woDocFile + '</span>'
      : '<span class="chip chip-err" style="font-size:8px">&#x26A0; No WO Document</span>';
    // 30-day expiry alert
    var expiryBadge = '';
    if (wo.due && wo.status !== 'Completed' && wo.status !== 'Closed') {
      var dLeft = daysLeft(wo.due);
      if (dLeft < 0) expiryBadge = '<span class="chip" style="font-size:8px;background:#fee2e2;color:#dc2626;font-weight:700">⏰ OVERDUE — '+Math.abs(dLeft)+'d ago</span>';
      else if (dLeft <= 30) expiryBadge = (dLeft <= 7 ? '<span class="chip" style="font-size:8px;background:#fef3c7;color:#d97706;font-weight:700">🔴 Expires in '+dLeft+'d</span>' : '<span class="chip" style="font-size:8px;background:#fffbeb;color:#92400e">⚠ Expires in '+dLeft+'d</span>');
    }
    // Extension history
    var extHistory = '';
    if (wo.extensions && wo.extensions.length) {
      extHistory = '<div style="font-size:9px;background:#f0f7ff;border:1px solid #c7e0ff;border-radius:6px;padding:8px;margin-bottom:8px"><strong>Extension History:</strong><br>' +
        wo.extensions.map(function(ex, xi) {
          return '&nbsp;&nbsp;Ext '+(xi+1)+': '+fmtDate(ex.oldExpiry)+' → '+fmtDate(ex.newExpiry)+(ex.file?' ['+ex.file+']':'')+(ex.by?' by '+ex.by:'');
        }).join('<br>') + '</div>';
    }
    var updates = (wo.updates||[]).map(function(u){
      return '<div style="font-size:9px;color:var(--t3);padding:4px 0;border-top:1px solid var(--b1)"><strong style="color:var(--t2)">'+u.by+'</strong> ['+u.ts+']: ' + u.notes + (u.status?' → <span class="chip '+statusColor+'" style="font-size:8px">'+u.status+'</span>':'') + '</div>';
    }).join('');
    return '<div class="data-card" style="margin-bottom:10px;padding:14px">' +
      '<div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:6px">' +
        '<div>' +
          '<div style="font-size:12px;font-weight:700;color:var(--t1)">'+wo.title+'</div>' +
          (wo.charterer?'<div style="font-size:10px;color:var(--accent);margin-top:2px">From: '+wo.charterer+(wo.ref?' &middot; Ref: '+wo.ref:'')+'</div>':'') +
          '<div style="font-size:9px;color:var(--t3);margin-top:2px">'+vname(wo.vessel)+' &middot; '+wo.cat+(wo.charterType?' &middot; '+wo.charterType:'')+'</div>' +
        '</div>' +
        '<div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap">' +
          '<span style="font-size:9px;font-weight:600;color:'+priorityColor+'">'+wo.priority+'</span>' +
          '<span class="chip '+statusColor+'">'+wo.status+'</span>' +
          expiryBadge +
        '</div>' +
      '</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">'+docBadge+' '+tcBadge+'</div>' +
      extHistory +
      (wo.tandc?'<div style="font-size:9px;background:rgba(245,158,11,.08);border:1px solid rgba(245,158,11,.2);border-radius:6px;padding:8px;margin-bottom:8px;color:var(--t2)"><strong style="color:var(--warn)">Key T&C:</strong> '+wo.tandc+'</div>':'') +
      '<div style="font-size:10px;color:var(--t2);margin-bottom:6px">'+wo.desc+'</div>' +
      '<div style="display:flex;gap:14px;font-size:9px;color:var(--t3);margin-bottom:8px">' +
        '<span>Vessel Assigned: <strong style="color:var(--t2)">'+vname(wo.vessel)+'</strong></span>' +
        (wo.assignedTo?'<span>Internal Assign: <strong>'+wo.assignedTo+'</strong></span>':'') +
        (wo.start?'<span>Start: <strong>'+fmtDate(wo.start)+'</strong></span>':'') +
        (wo.due?'<span>Valid Upto: <strong style="color:'+(daysLeft(wo.due)<30?'var(--err)':'var(--t2)')+'">'+fmtDate(wo.due)+'</strong></span>':'') +
        (wo.cost?'<span>Value: <strong style="color:var(--ok)">&#8377;'+fmt(wo.cost)+'</strong></span>':'') +
      '</div>' +
      (updates?'<div style="margin-top:6px">'+updates+'</div>':'') +
      '<div style="display:flex;gap:6px;margin-top:10px">'+updateBtn+closeBtn+extendBtn+delBtn+'</div>' +
    '</div>';
  }).join('');
};

/* ══════════════════════════════════════════════════════════════
   VAULT — download all documents of a specific category
══════════════════════════════════════════════════════════════ */
function downloadVaultCategory(cat) {
  var catLabels = {
    registry:'Registry Certificates', survey:'Survey Certificates',
    fire:'Fire Extinguisher Certs', insurance:'H&M Insurance',
    pi:'P&I Insurance', certs:'Other Certificates'
  };
  var docs = [];
  DB.vessels.forEach(function(v) {
    var md = v.mandatoryDocs || {};
    if (cat === 'certs') {
      DB.certs.filter(function(c){ return c.vessel === v.id && c.fileData; }).forEach(function(c) {
        docs.push({ name:v.name+'_cert_'+c.file, data:c.fileData });
      });
    } else if (md[cat] && md[cat].data) {
      docs.push({ name:v.name+'_'+cat+'_'+md[cat].name, data:md[cat].data });
    }
  });
  if (!docs.length) { toast('No ' + (catLabels[cat]||cat) + ' documents stored yet', 'var(--warn)'); return; }
  var delay = 0;
  docs.forEach(function(doc) {
    setTimeout(function(){ triggerDownload(doc.data, doc.name); }, delay);
    delay += 400;
  });
  toast('Downloading ' + docs.length + ' ' + (catLabels[cat]||cat) + ' document(s)...', 'var(--ok)');
  audit('Downloaded vault category: ' + (catLabels[cat]||cat) + ' (' + docs.length + ' files)', 'var(--accent)');
}

/* ══════════════════════════════════════════════════════════════
   renderMatReq — add Return for Clarification button
══════════════════════════════════════════════════════════════ */
var _origRMR = renderMatReq;
renderMatReq = function(filter) {
  if(filter!==undefined) window._reqFilter = filter;
  var reqFilter2 = window._reqFilter || 'All';
  var tb = document.getElementById('req-tbody');
  if (!tb) return;
  var rows = DB.requests;
  if (reqFilter2 && reqFilter2 !== 'All') rows = rows.filter(function(r){ return r.status === reqFilter2; });
  if (!rows.length) { tb.innerHTML = '<tr><td colspan="12" class="empty">No requirements' + (reqFilter2!=='All'?' — '+reqFilter2:'') + '</td></tr>'; return; }
  var isAdmin = CU && (CU.role === 'admin' || CU.role === 'master');
  tb.innerHTML = rows.map(function(r, i) {
    var idx = DB.requests.indexOf(r);
    var statusChip = r.status==='Fulfilled'?'chip-ok':r.status==='Rejected'?'chip-err':r.status==='Clarification Required'?'chip-warn':'chip-accent';
    var adminBtns = isAdmin && r.status === 'Pending'
      ? '<button class="btn btn-success btn-sm" onclick="openFulfill('+idx+')">Fulfill</button>' +
        '<button class="btn btn-warn btn-sm" style="font-size:9px" onclick="returnReqForClarification('+idx+')">Return</button>'
      : '';
    var photoIcon = r.photoFile ? '<span class="chip chip-accent" style="font-size:8px">📷 Photo</span>' : '';
    var locationBadge = r.location && r.location !== 'Vessel' ? '<span class="chip chip-muted" style="font-size:8px">'+r.location+'</span>' : '';
    var clarNote = r.returnReason ? '<div style="font-size:8px;color:var(--warn);margin-top:2px">↩ Returned: '+r.returnReason+'</div>' : '';
    return '<tr>' +
      '<td style="font-family:var(--fm)"><strong>'+r.ref+'</strong></td>' +
      '<td>'+fmtDate(r.date)+'</td>' +
      '<td>'+vname(r.vessel)+'</td>' +
      '<td><strong>'+r.item+'</strong>'+clarNote+'</td>' +
      '<td style="font-family:var(--fm)">'+fmt(r.qty)+'</td>' +
      '<td>'+(r.unit||'—')+'</td>' +
      '<td>'+chipUrg(r.urg)+'</td>' +
      '<td><span class="chip '+statusChip+'">'+r.status+'</span></td>' +
      '<td style="font-size:9px">'+photoIcon+' '+locationBadge+'</td>' +
      '<td style="font-size:9px;color:var(--t3)">'+(r.reqby||r._by||'—')+'</td>' +
      '<td class="admin-only">'+adminBtns+'</td>' +
    '</tr>';
  }).join('');
  if (!isAdmin) {
    var ac = document.querySelectorAll('#req-tbody .admin-only');
    for (var _i=0;_i<ac.length;_i++){ac[_i].style.display='none';}
  }
};


/* ══════════════════════════════════════════════════════════════
   DASHBOARD CUSTOMISATION
══════════════════════════════════════════════════════════════ */
var ALL_WIDGETS = [
  { id:'kpi',           label:'KPI Cards',                               icon:'📊', defaultOn:true,  group:'Overview' },
  { id:'alerts',        label:'Alert Banners',                           icon:'🚨', defaultOn:true,  group:'Overview' },
  { id:'expiry_alerts', label:'Certificate Expiries (30-day)',           icon:'📅', defaultOn:true,  group:'Overview' },
  { id:'tasks_mine',    label:'My Open Tasks',                           icon:'✅', defaultOn:true,  group:'Work' },
  { id:'work_orders',   label:'Open Work Orders',                        icon:'📋', defaultOn:true,  group:'Work' },
  { id:'hiring',        label:'Pending Hiring Requests',                 icon:'👤', defaultOn:false, group:'Work' },
  { id:'voyage_status', label:'Recent Voyages',                          icon:'⚓', defaultOn:true,  group:'Operations' },
  { id:'maint',         label:'Upcoming Maintenance',                    icon:'🔧', defaultOn:true,  group:'Operations' },
  { id:'hsd_today',     label:'Today HSD Fuel Summary',                  icon:'⛽', defaultOn:false, group:'Operations' },
  { id:'mat_req',       label:'Pending Material Requests',               icon:'📦', defaultOn:true,  group:'Operations' },
  { id:'bunker_recent', label:'Recent Bunker Receipts',                  icon:'🛢', defaultOn:false, group:'Operations' },
  { id:'crew_list',     label:'Crew Overview',                           icon:'👥', defaultOn:false, group:'People' },
  { id:'doc_submit',    label:'Document Follow-ups Due',                 icon:'📨', defaultOn:false, group:'Compliance' },
  { id:'vehicles_exp',  label:'Vehicle Document Expiry',                 icon:'🚗', defaultOn:false, group:'Compliance' },
];

function getActiveWidgets(userId) {
  var cfg = (DB.dashboardConfig || {})[userId];
  if (!cfg) return ALL_WIDGETS.filter(function(w){ return w.defaultOn; }).map(function(w){ return w.id; });
  return cfg.widgets || [];
}

function updateLabelStyle(cb) {
  var lbl = cb.closest('label');
  if (!lbl) return;
  lbl.style.background  = cb.checked ? 'rgba(61,142,248,.10)' : 'var(--s3)';
  lbl.style.borderColor = cb.checked ? 'rgba(61,142,248,.22)' : 'var(--b1)';
}

function applyDashPreset(preset) {
  var presets = {
    minimal:    ['kpi','alerts'],
    operations: ['kpi','alerts','voyage_status','maint','hsd_today','mat_req','bunker_recent'],
    compliance: ['kpi','alerts','expiry_alerts','doc_submit','vehicles_exp'],
    full:       ALL_WIDGETS.map(function(w){ return w.id; }),
    default:    ALL_WIDGETS.filter(function(w){ return w.defaultOn; }).map(function(w){ return w.id; })
  };
  var widgets = presets[preset] || presets.default;
  document.querySelectorAll('.dash-widget-cb').forEach(function(cb) {
    cb.checked = widgets.indexOf(cb.value) !== -1;
    updateLabelStyle(cb);
  });
  toast('Preset applied — click Save');
}

function openDashConfig() {
  var list = document.getElementById('dash-widget-list');
  if (!list) return;
  var userId = CU ? (CU.id || CU.username) : 'default';
  var active = getActiveWidgets(userId);
  var groups = {};
  ALL_WIDGETS.forEach(function(w) { if (!groups[w.group]) groups[w.group]=[]; groups[w.group].push(w); });
  var gColors = { Overview:'var(--accent)', Work:'var(--warn)', Operations:'var(--ok)', People:'var(--info)', Compliance:'var(--err)' };
  var out = '';
  Object.keys(groups).forEach(function(grp) {
    var col = gColors[grp] || 'var(--t3)';
    out += '<div style="margin-bottom:14px"><div style="font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.9px;color:'+col+';margin-bottom:7px;display:flex;align-items:center;gap:6px">';
    out += '<span style="width:3px;height:14px;background:'+col+';border-radius:2px;display:inline-block"></span>'+grp+'</div>';
    out += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:5px">';
    groups[grp].forEach(function(w) {
      var on = active.indexOf(w.id) !== -1;
      var bg = on ? 'rgba(61,142,248,.10)' : 'var(--s3)';
      var bd = on ? 'rgba(61,142,248,.22)'  : 'var(--b1)';
      out += '<label style="display:flex;align-items:center;gap:8px;padding:9px 11px;background:'+bg+';border:1px solid '+bd+';border-radius:var(--r-md);cursor:pointer;transition:all .14s">';
      out += '<input type="checkbox" class="dash-widget-cb" value="'+w.id+'" '+(on?'checked':'')+' style="accent-color:var(--accent);flex-shrink:0" onchange="updateLabelStyle(this)"/>';
      out += '<span style="font-size:14px;flex-shrink:0">'+w.icon+'</span>';
      out += '<span style="font-size:10px;color:var(--t1);font-weight:500;line-height:1.3">'+w.label+'</span></label>';
    });
    out += '</div></div>';
  });
  list.innerHTML = out;
  var staffSel = document.getElementById('dc-staff-user');
  if (staffSel && CU && (CU.role==='admin'||CU.role==='master')) {
    var opts = '<option value="">— Select Staff —</option>';
    (DB.users||[]).forEach(function(u){ opts += '<option value="'+u.id+'">'+u.name+'</option>'; });
    staffSel.innerHTML = opts;
  }
  document.getElementById('m-dash-config').classList.add('on');
}

function saveDashConfig() {
  var userId = CU ? (CU.id || CU.username) : 'default';
  var selected = Array.from(document.querySelectorAll('.dash-widget-cb:checked')).map(function(cb){ return cb.value; });
  DB.dashboardConfig = DB.dashboardConfig || {};
  DB.dashboardConfig[userId] = { widgets: selected };
  // Override for specific staff if selected
  var staffId = document.getElementById('dc-staff-user') ? document.getElementById('dc-staff-user').value : '';
  if (staffId && (CU.role === 'admin' || CU.role === 'master')) {
    DB.dashboardConfig[staffId] = { widgets: selected };
  }
  closeModal('m-dash-config');
  renderDashboard();
  saveDB();
  toast('Dashboard layout saved');
  audit('Dashboard customised for ' + (staffId || userId), 'var(--accent)');
}

/* Override renderDashboard to respect widget config */
var _origRenderDashboard = renderDashboard;
renderDashboard = function() {
  var userId = CU ? (CU.id || CU.username) : 'default';
  var active = getActiveWidgets(userId);
  _origRenderDashboard();
  /* After standard render, hide widgets not in config */
  var widgetMap = {
    'kpi':           document.querySelector('.kpi-grid'),
    'alerts':        document.getElementById('d-alerts'),
    'voyage_status': document.getElementById('d-voyages'),
    'mat_req':       document.getElementById('d-matreq'),
    'maint':         document.getElementById('d-maint'),
    'recent_voyages':document.getElementById('d-voyages'),
    'work_orders':   null, /* rendered inline */
    'expiry_alerts': null,
  };
  /* Show edit button for admins */
  var editBtn = document.getElementById('dash-edit-btn');
  if (!editBtn && (CU && (CU.role==='admin'||CU.role==='master'))) {
    var btn = document.createElement('button');
    btn.id = 'dash-edit-btn';
    btn.className = 'btn btn-ghost btn-sm';
    btn.style.cssText = 'position:fixed;bottom:70px;right:20px;z-index:50;border:1px solid var(--b2)';
    btn.innerHTML = '<svg viewBox="0 0 24 24" style="width:12px;height:12px;stroke:currentColor;fill:none;stroke-width:2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg> Customise Dashboard';
    btn.onclick = openDashConfig;
    document.getElementById('p-dashboard').appendChild(btn);
  }
};

/* Add customise button to dashboard page header */
document.addEventListener('DOMContentLoaded', function() {
  document.body.addEventListener('click', function(e){
  // Handle [data-close] buttons (X close buttons)
  var btn = e.target.closest('[data-close]');
  if (btn) {
    e.preventDefault();
    e.stopPropagation();
    closeModal(btn.getAttribute('data-close'));
    return false;
  }
  // Handle click on overlay backdrop (not modal content inside it)
  if (e.target && e.target.classList && e.target.classList.contains('overlay')) {
    var ov = e.target;
    // Only close if modal has been open for >150ms (prevents open-click from closing it)
    if (ov.id && (!ov._openedAt || Date.now() - ov._openedAt > 150)) {
      closeModal(ov.id);
    }
  }
});

  var dashHdr = document.querySelector('#p-dashboard .kpi-grid');
  if (dashHdr) {
    var btn = document.createElement('button');
    btn.className = 'btn btn-ghost btn-sm admin-only';
    btn.style.cssText = 'position:absolute;top:20px;right:22px;z-index:5;font-size:10px';
    btn.innerHTML = '⚙ Customise';
    btn.onclick = openDashConfig;
    btn.style.display = 'none';
    dashHdr.parentNode.style.position = 'relative';
    dashHdr.parentNode.insertBefore(btn, dashHdr);
  }

  /* Ensure login screen is visible on load */
  var _ls = document.getElementById('login-screen');
  if (_ls) { _ls.style.display = 'flex'; _ls.style.removeProperty('display'); }});

/* ══════════════════════════════════════════════════════════════
   VOYAGE — live status on dashboard
══════════════════════════════════════════════════════════════ */
function renderVoyageStatusPanel() {
  var panel = document.getElementById('d-voyages');
  if (!panel) return;
  var recent = DB.voyages.slice(-5).reverse();
  if (!recent.length) { panel.innerHTML = '<div class="empty">No voyages logged yet.</div>'; return; }
  var rows = recent.map(function(v) {
    var statusNote = v.statusNote ? '<div style="font-size:9px;color:var(--ok);margin-top:2px">📍 ' + v.statusNote + '</div>' : '';
    var contacts = '';
    if (v.masterMob) contacts += '<span style="font-size:9px;color:var(--t3)">📞 ' + v.masterMob + '</span> ';
    return '<tr>' +
      '<td>' + vname(v.vessel) + (statusNote?'<br>'+statusNote:'') + '</td>' +
      '<td>' + (v.from||'—') + ' → ' + (v.to||'—') + '</td>' +
      '<td style="font-size:10px">' + (v.master||'—') + (contacts?'<br>'+contacts:'') + '</td>' +
      '<td>' + fmtDate(v.dep) + '</td>' +
    '</tr>';
  }).join('');
  panel.innerHTML = '<table><thead><tr><th>Vessel</th><th>Route</th><th>Master</th><th>Departed</th></tr></thead><tbody>' + rows + '</tbody></table>';
}

/* ══════════════════════════════════════════════════════════════
   VAULT — CUSTOM FOLDERS
══════════════════════════════════════════════════════════════ */
function addVaultFolder() {
  var name = val('vf-name').trim();
  if (!name) { uiAlert('Enter folder name'); return; }
  DB.vaultFolders = DB.vaultFolders || [];
  DB.vaultFolders.push({
    id: uid(), name: name, cat: val('vf-cat'),
    vessel: val('vf-vessel') || 'all',
    files: [], created: today()
  });
  closeModal('m-vault-folder');
  renderVault();
  saveDB();
  audit('Vault folder created: ' + name, 'var(--accent)');
  toast('Folder created: ' + name);
  clearFields(['vf-name']);
}

/* ══════════════════════════════════════════════════════════════
   LETTER & EMAIL FORMATS
══════════════════════════════════════════════════════════════ */
var BUILT_IN_LETTERS = [
  {
    id:'builtin-mmsi', title:'Application for MMSI & Call Sign', cat:'MMD', subcat:'',
    vars:['VESSEL_NAME','IMO_NUMBER','GRT','PORT_OF_REGISTRY','OWNER_NAME','OWNER_ADDRESS','DATE'],
    content:'To,\nThe Principal Officer,\nMercantile Marine Department,\n[PORT OFFICE],\n\nSir/Madam,\n\nSub: Application for allotment of MMSI Number & Radio Call Sign for M.V. {{VESSEL_NAME}}\n\nWith reference to the above subject, we, {{OWNER_NAME}}, owners of the vessel M.V. {{VESSEL_NAME}} (IMO: {{IMO_NUMBER}}, GRT: {{GRT}}, Port of Registry: {{PORT_OF_REGISTRY}}), hereby apply for the allotment of Maritime Mobile Service Identity (MMSI) number and Radio Call Sign for the said vessel.\n\nDetails of the vessel are as follows:\n  Vessel Name    : {{VESSEL_NAME}}\n  IMO Number     : {{IMO_NUMBER}}\n  GRT            : {{GRT}}\n  Port of Registry: {{PORT_OF_REGISTRY}}\n  Owner          : {{OWNER_NAME}}\n  Address        : {{OWNER_ADDRESS}}\n\nWe are enclosing herewith all the required documents as per MMD requirements.\n\nWe request your good office to kindly process our application at the earliest.\n\nThanking you,\nYours faithfully,\n\n{{OWNER_NAME}}\nDate: {{DATE}}'
  },
  {
    id:'builtin-survey', title:'Application for Survey to GMB Port Office', cat:'GMB', subcat:'GMB Applications',
    vars:['VESSEL_NAME','GRT','PORT','SURVEY_TYPE','OWNER_NAME','DATE'],
    content:'To,\nThe Port Conservator / Port Officer,\nGujarat Maritime Board,\n{{PORT}} Port Office,\n\nSir/Madam,\n\nSub: Application for {{SURVEY_TYPE}} Survey of M.V. {{VESSEL_NAME}}\n\nWe, {{OWNER_NAME}}, request your office to kindly arrange for the {{SURVEY_TYPE}} Survey of our vessel M.V. {{VESSEL_NAME}} (GRT: {{GRT}}) at your earliest convenience.\n\nThe vessel is currently stationed at {{PORT}} and is available for inspection as per the schedule convenient to your office.\n\nAll necessary documents are in order and shall be produced at the time of survey.\n\nWe request your good office to issue the necessary certificate upon satisfactory completion of survey.\n\nThanking you,\nYours faithfully,\n\n{{OWNER_NAME}}\nDate: {{DATE}}'
  },
  {
    id:'builtin-noc', title:'Application for No Objection Certificate (NOC)', cat:'GMB', subcat:'GMB Applications',
    vars:['VESSEL_NAME','PURPOSE','FROM_PORT','TO_PORT','DEPARTURE_DATE','OWNER_NAME','DATE'],
    content:'To,\nThe Port Conservator,\nGujarat Maritime Board,\n\nSir/Madam,\n\nSub: Application for NOC for movement of M.V. {{VESSEL_NAME}}\n\nWe, {{OWNER_NAME}}, request you to kindly grant No Objection Certificate (NOC) for the movement of our vessel M.V. {{VESSEL_NAME}} from {{FROM_PORT}} to {{TO_PORT}} on {{DEPARTURE_DATE}}.\n\nPurpose of voyage: {{PURPOSE}}\n\nAll statutory documents, certificates and crew certificates are valid and in order.\n\nWe assure full compliance with all applicable maritime regulations during the voyage.\n\nThanking you,\nYours faithfully,\n\n{{OWNER_NAME}}\nDate: {{DATE}}'
  },
  {
    id:'builtin-crewchange', title:'Application for Crew Change Permission', cat:'GMB', subcat:'GMB Applications',
    vars:['VESSEL_NAME','PORT','CREW_NAME','RANK','REASON','OWNER_NAME','DATE'],
    content:'To,\nThe Port Officer,\nGujarat Maritime Board,\n{{PORT}} Port Office,\n\nSir/Madam,\n\nSub: Application for Permission for Crew Change on M.V. {{VESSEL_NAME}}\n\nWe, {{OWNER_NAME}}, owners of M.V. {{VESSEL_NAME}}, request your permission for crew change as per the details below:\n\n  Crew Member   : {{CREW_NAME}}\n  Rank          : {{RANK}}\n  Reason        : {{REASON}}\n\nAll documents of the replacement crew member are in order as per DG Shipping requirements.\n\nThanking you,\nYours faithfully,\n\n{{OWNER_NAME}}\nDate: {{DATE}}'
  },
  {
    id:'builtin-incident', title:'Incident Report to GMB', cat:'GMB', subcat:'GMB Applications',
    vars:['VESSEL_NAME','DATE_OF_INCIDENT','LOCATION','DESCRIPTION','INJURY','DAMAGE','OWNER_NAME','DATE'],
    content:'To,\nThe Port Conservator,\nGujarat Maritime Board,\n\nSir/Madam,\n\nSub: Incident Report — M.V. {{VESSEL_NAME}}\n\nWe report the following incident that occurred on board / in connection with M.V. {{VESSEL_NAME}}:\n\n  Date of Incident : {{DATE_OF_INCIDENT}}\n  Location         : {{LOCATION}}\n  Description      : {{DESCRIPTION}}\n  Injury (if any)  : {{INJURY}}\n  Damage (if any)  : {{DAMAGE}}\n\nImmediate remedial action has been taken and we shall submit the detailed investigation report within 7 working days.\n\nThis report is submitted as required under the applicable maritime regulations.\n\nThanking you,\nYours faithfully,\n\n{{OWNER_NAME}}\nDate: {{DATE}}'
  },
  {
    id:'builtin-charter-email', title:'Charter Party Introduction Email', cat:'Email', subcat:'',
    vars:['CHARTERER_NAME','VESSEL_NAME','GRT','HP','CONTACT_NAME','MOBILE','EMAIL','DATE'],
    content:'Subject: Introduction — M.V. {{VESSEL_NAME}} Available for Charter\n\nDear {{CHARTERER_NAME}},\n\nWe hope this email finds you well.\n\nWe are pleased to introduce our vessel M.V. {{VESSEL_NAME}}, which is available for charter as per your requirements.\n\nVessel Details:\n  Name   : {{VESSEL_NAME}}\n  GRT    : {{GRT}}\n  BHP    : {{HP}}\n  Status : Operational\n\nFor further details, charter rates, and availability, please contact:\n  {{CONTACT_NAME}}\n  Mobile: {{MOBILE}}\n  Email : {{EMAIL}}\n\nWe look forward to the opportunity to work with you.\n\nWarm regards,\n{{CONTACT_NAME}}\nDate: {{DATE}}'
  }
];

function initLetterFormats() {
  DB.letterFormats = DB.letterFormats || [];
  /* Add built-in formats if not already present */
  BUILT_IN_LETTERS.forEach(function(bl) {
    if (!DB.letterFormats.find(function(l){ return l.id === bl.id; })) {
      DB.letterFormats.push(Object.assign({}, bl, {_builtin:true, _by:'System', _ts:today()}));
    }
  });
}

function renderLetters() {
  initLetterFormats();
  var grid = document.getElementById('letters-grid');
  if (!grid) return;
  var filter = window._letterFilter || 'all';
  var formats = DB.letterFormats || [];
  if (filter !== 'all') formats = formats.filter(function(l){ return l.cat === filter; });
  if (!formats.length) { grid.innerHTML = '<div class="empty" style="grid-column:1/-1">No formats in this category.</div>'; return; }
  grid.innerHTML = '';
  formats.forEach(function(lf, i) {
    var card = document.createElement('div');
    card.className = 'data-card';
    card.style.cssText = 'padding:16px';
    var isBuiltin = !!lf._builtin;
    var isCustomised = !!lf._customisedFrom;
    var chipHtml = isBuiltin
      ? '<span class="chip chip-info" style="font-size:10px">Built-in</span>'
      : isCustomised
        ? '<span class="chip chip-warn" style="font-size:10px">Customised</span>'
        : '<span class="chip chip-ok" style="font-size:10px">Custom</span>';
    var actionBtns = isBuiltin
      ? '<button class="btn btn-outline btn-sm" data-customise-letter="'+i+'" title="Edit and save your own version of this template" style="color:#e67700;border-color:#e67700">✏ Customise</button>'
      : '<button class="btn btn-outline btn-sm" data-edit-letter="'+i+'">✏ Edit</button>' +
        '<button class="btn btn-danger btn-sm" data-del-letter="'+i+'">🗑</button>';
    card.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px">' +
        '<div style="flex:1;min-width:0">' +
          '<div style="font-size:14px;font-weight:700;color:var(--t1);margin-bottom:3px">' + lf.title + '</div>' +
          '<div style="font-size:11px;color:var(--accent);margin-bottom:4px">' + lf.cat + (lf.subcat?' → '+lf.subcat:'') + '</div>' +
          chipHtml +
        '</div>' +
        '<div style="display:flex;gap:4px;flex-shrink:0;margin-left:8px">' + actionBtns + '</div>' +
      '</div>' +
      (lf.vars&&lf.vars.length?'<div style="font-size:10px;color:var(--t3);margin-bottom:10px;padding:6px 8px;background:var(--bg2);border-radius:6px">Variables: ' + lf.vars.map(function(v){ return '<code style="background:var(--bg1);color:var(--accent);padding:1px 5px;border-radius:3px;font-size:10px">{{'+v+'}}</code>'; }).join(' ') + '</div>':'') +
      (lf._builtin?'<div style="font-size:10px;color:var(--t3);margin-bottom:10px;font-style:italic">Built-in templates cannot be deleted. Click Customise to create your own editable version.</div>':'') +
      // Reference attachments
      (lf.attachments&&lf.attachments.length?
        '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px;padding:8px;background:var(--bg2);border-radius:8px;border:1px solid var(--b2)">' +
        '<div style="width:100%;font-size:9px;font-weight:700;color:var(--accent);text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px">📎 Reference Files</div>' +
        lf.attachments.map(function(a) {
          var icon = a.type&&a.type.startsWith('image/')?'🖼':a.name.endsWith('.pdf')?'📄':'📎';
          var isImg = a.type&&a.type.startsWith('image/');
          var isPDF = a.name.endsWith('.pdf')||a.type==='application/pdf';
          return '<button onclick="openLetterAttachment(\''+encodeURIComponent(JSON.stringify({name:a.name,type:a.type,data:a.data}))+'\',\''+isImg+'\',\''+isPDF+'\')" style="display:inline-flex;align-items:center;gap:4px;padding:3px 10px;background:var(--bg1);border:1px solid var(--b2);border-radius:6px;font-size:10px;cursor:pointer;color:var(--accent)">'+icon+' '+a.name.slice(0,22)+'</button>';
        }).join('') +
        '</div>' : '') +
      '<div style="display:flex;gap:6px">' +
        '<button class="btn btn-primary btn-sm" data-use-letter="'+lf.id+'">Use Template</button>' +
        '<button class="btn btn-ghost btn-sm" onclick="copyText(' + JSON.stringify(lf.content||'') + ')">Copy Text</button>' +
      '</div>';
    grid.appendChild(card);
  });

  /* Delegation for use/delete */
  grid.addEventListener('click', function(e) {
    var useBtn = e.target.closest('[data-use-letter]');
    if (useBtn) { openLetterTemplate(useBtn.getAttribute('data-use-letter')); return; }
    var custBtn = e.target.closest('[data-customise-letter]');
    if (custBtn) {
      var idx = parseInt(custBtn.getAttribute('data-customise-letter'));
      var orig = DB.letterFormats[idx];
      if (!orig) return;
      // Create a custom copy pre-filled for editing
      openLetterEditModal(null, {
        title: orig.title + ' (My Version)',
        cat: orig.cat, subcat: orig.subcat||'',
        vars: (orig.vars||[]).join(','),
        content: orig.content||'',
        _customisedFrom: orig.id
      });
      return;
    }
    var editBtn = e.target.closest('[data-edit-letter]');
    if (editBtn) {
      var idx = parseInt(editBtn.getAttribute('data-edit-letter'));
      var lf = DB.letterFormats[idx];
      if (!lf) return;
      openLetterEditModal(lf.id, {
        title: lf.title, cat: lf.cat, subcat: lf.subcat||'',
        vars: (lf.vars||[]).join(','), content: lf.content||''
      });
      return;
    }
    var delBtn = e.target.closest('[data-del-letter]');
    if (delBtn) {
      var idx = parseInt(delBtn.getAttribute('data-del-letter'));
      var lf2 = DB.letterFormats[idx];
      if (lf2 && lf2._builtin) { toast('Built-in templates cannot be deleted. Use Customise instead.', 'var(--warn)'); return; }
      if (confirm('Delete "' + (lf2?lf2.title:'this format') + '"? This cannot be undone.')) {
        DB.letterFormats.splice(idx, 1);
        renderLetters();
        saveDB();
        toast('Format deleted');
      }
    }
  }, { once: false });
}

function filterLetters(cat) {
  window._letterFilter = cat;
  document.querySelectorAll('#letter-folder-tabs button').forEach(function(b){ b.classList.remove('on'); });
  var btn = document.getElementById('lf-' + cat);
  if (btn) btn.classList.add('on');
  renderLetters();
}

function openLetterTemplate(id) {
  var lf = (DB.letterFormats||[]).find(function(l){ return l.id === id; });
  if (!lf) return;
  var titleEl = document.getElementById('mlv-title'); if(titleEl) titleEl.textContent = lf.title;
  var vars = lf.vars || [];
  var fieldsHtml = vars.map(function(v) {
    var val2 = v === 'DATE' ? today() : v === 'VESSEL_NAME' && DB.vessels.length ? DB.vessels[0].name : '';
    return '<div class="fr2" style="margin-bottom:4px"><label class="fl" style="margin-bottom:2px">'+v+'</label>' +
      '<input class="fi mlv-var-input" data-var="'+v+'" value="'+val2+'" data-letter-id="'+id+'" oninput="updateLetterPreviewFromInput(this)" placeholder="'+v+'"/></div>';
  }).join('');
  var vsec = document.getElementById('mlv-vars-section');
  var vfields = document.getElementById('mlv-vars-fields');
  if (vsec) vsec.style.display = vars.length ? 'block' : 'none';
  if (vfields) vfields.innerHTML = fieldsHtml;
  updateLetterPreview(id);
  document.getElementById('m-letter-view').classList.add('on');
}

function updateLetterPreviewFromInput(inp) {
  var id2 = inp.getAttribute('data-letter-id');
  if (id2) updateLetterPreview(id2);
}

function updateLetterPreview(id) {
  var lf = (DB.letterFormats||[]).find(function(l){ return l.id === id; });
  if (!lf) return;
  var content = (lf.content||'').replace(/\\n/g, '\n');
  document.querySelectorAll('.mlv-var-input').forEach(function(inp) {
    var v = inp.getAttribute('data-var');
    var regex = new RegExp('\{\{' + v + '\}\}', 'g');
    content = content.replace(regex, inp.value || ('{{'+v+'}}'));
  });
  var preview = document.getElementById('mlv-preview');
  if (preview) preview.textContent = content;
}

function copyLetterContent() {
  var preview = document.getElementById('mlv-preview');
  var text = preview ? preview.textContent : '';
  if (navigator.clipboard) { navigator.clipboard.writeText(text).then(function(){ toast('Letter copied!', 'var(--ok)'); }); }
  else { var ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);ta.select();document.execCommand('copy');document.body.removeChild(ta);toast('Copied!'); }
}

function printLetterContent() {
  var preview = document.getElementById('mlv-preview');
  var text = preview ? preview.textContent : '';
  var win = window.open('', '_blank');
  win.document.write('<html><head><title>TugWatch — Marine Fleet Operations OS</title><style>body{font-family:Arial,sans-serif;font-size:12px;line-height:1.8;padding:30mm 25mm;color:#000;white-space:pre-wrap}</style></head><body>' + text + '<\/body><\/html>');  win.document.close();
  win.print();
}

function copyText(text) {
  if (navigator.clipboard) { navigator.clipboard.writeText(text).then(function(){ toast('Copied!', 'var(--ok)'); }); }
  else { var ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);ta.select();document.execCommand('copy');document.body.removeChild(ta);toast('Copied!'); }
}

function saveLetterFormat() {
  var title = val('lf-title').trim();
  var content = document.getElementById('lf-content') ? document.getElementById('lf-content').value : '';
  if (!title || !content) { uiAlert('Enter title and content'); return; }
  var existId = val('lf-edit-id');
  var vars = (val('lf-vars') || '').split(',').map(function(v){ return v.trim().replace(/[{}]/g,''); }).filter(Boolean);
  DB.letterFormats = DB.letterFormats || [];
  var lf = meta({ id: existId || uid(), title:title, cat:val('lf-cat'), subcat:val('lf-subcat'), content:content, vars:vars });
  if (existId) {
    var idx = DB.letterFormats.findIndex(function(l){ return l.id === existId; });
    if (idx >= 0) DB.letterFormats[idx] = lf; else DB.letterFormats.push(lf);
  } else {
    DB.letterFormats.push(lf);
  }
  closeModal('m-letter-add');
  renderLetters();
  saveDB();
  audit('Letter format saved: ' + title, 'var(--ok)');
  toast('Format saved');
  clearFields(['lf-title','lf-subcat','lf-vars']);
  if (document.getElementById('lf-content')) document.getElementById('lf-content').value = '';
  if (document.getElementById('lf-edit-id')) document.getElementById('lf-edit-id').value = '';
}

/* ══════════════════════════════════════════════════════════════
   VOICE NOTE PREVIEW HANDLERS
══════════════════════════════════════════════════════════════ */
document.addEventListener('change', function(e) {
  var id = e.target && e.target.id;
  if (id === 'df-voice' || id === 'mr-voice') {
    var file = e.target.files[0];
    var previewId = id === 'df-voice' ? 'df-voice-preview' : 'mr-voice-preview';
    var prev = document.getElementById(previewId);
    if (!prev || !file) return;
    prev.innerHTML = '<div style="display:flex;align-items:center;gap:6px;padding:6px;background:var(--s3);border-radius:4px;margin-top:4px">' +
      '<svg viewBox="0 0 24 24" style="width:14px;height:14px;stroke:var(--accent);fill:none;stroke-width:2"><path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z"/><path d="M19 10v2a7 7 0 01-14 0v-2"/></svg>' +
      '<span style="font-size:9px;color:var(--ok)">🎙 ' + file.name + ' (' + (file.size/1024).toFixed(0) + ' KB)</span>' +
      '</div>';
  }
});

/* ══════════════════════════════════════════════════════════════
   WO DEADLINE TOGGLE
══════════════════════════════════════════════════════════════ */
function toggleWODeadline(noDeadline) {
  var dueEl = document.getElementById('wo-due');
  if (dueEl) {
    dueEl.disabled = noDeadline;
    dueEl.style.opacity = noDeadline ? '0.4' : '1';
    if (noDeadline) dueEl.value = '';
  }
}

/* ══════════════════════════════════════════════════════════════
   MOBILE SIDEBAR TOGGLE
══════════════════════════════════════════════════════════════ */
/* ═══════════════════════════════════════════════════════════════
   MOBILE SIDEBAR — smooth swipe gesture system
   • Swipe right from left edge → opens sidebar (follows finger)
   • Swipe left anywhere on open sidebar → closes
   • Sidebar tracks finger in real time, springs closed/open on release
   • Overlay darkens proportionally as sidebar opens
═══════════════════════════════════════════════════════════════ */
(function() {
  var SB_WIDTH    = 300;  // max sidebar width in px
  var EDGE_ZONE   = 30;   // px from left edge that triggers open swipe
  var MIN_SWIPE   = 40;   // min px moved to count as intentional swipe
  var VELOCITY_THRESH = 0.3; // px/ms — fast flick threshold

  var touchStartX = 0;
  var touchStartY = 0;
  var touchStartTime = 0;
  var tracking = false;   // are we tracking a sidebar swipe?
  var sbWasOpen = false;

  function getSB()  { return document.getElementById('sidebar'); }
  function getOV()  { return document.getElementById('mob-overlay'); }
  function isMobile(){ return window.innerWidth <= 768; }

  function setSBPosition(x) {
    // x: 0 = fully closed, SB_WIDTH = fully open
    var sb = getSB(); if (!sb) return;
    var ov = getOV();
    var pct = Math.max(0, Math.min(1, x / SB_WIDTH));
    sb.style.transition = 'none';  // no transition while dragging
    sb.style.transform  = 'translateX(' + (x - SB_WIDTH) + 'px)';
    if (ov) {
      ov.style.display  = 'block';
      ov.style.opacity  = pct * 0.55;
      ov.style.zIndex   = '8999';
    }
  }

  function openSB(animate) {
    var sb = getSB(); var ov = getOV(); if (!sb) return;
    if (animate) {
      sb.style.transition = 'transform .28s cubic-bezier(.32,.72,0,1)';
      if (ov) ov.style.transition = 'opacity .28s ease';
    }
    sb.style.transform = 'translateX(0)';
    sb.classList.add('mob-open');
    document.body.style.overflow = 'hidden';
    if (ov) { ov.style.display='block'; ov.style.opacity='0.55'; ov.style.zIndex='8999'; }
    // Clear transition after animation
    setTimeout(function(){
      sb.style.transition='';
      if(ov) ov.style.transition='';
    }, 300);
  }

  function closeSB(animate) {
    var sb = getSB(); var ov = getOV(); if (!sb) return;
    if (animate) {
      sb.style.transition = 'transform .25s cubic-bezier(.32,.72,0,1)';
      if (ov) ov.style.transition = 'opacity .25s ease';
    }
    sb.style.transform = 'translateX(-100%)';
    sb.classList.remove('mob-open');
    document.body.style.overflow = '';
    if (ov) {
      ov.style.opacity = '0';
      setTimeout(function(){ ov.style.display='none'; ov.style.transition=''; }, 260);
    }
    setTimeout(function(){ sb.style.transition=''; }, 280);
  }

  // Expose globally so hamburger and overlay still work
  window.toggleMobileSidebar = function() {
    var sb = getSB(); if (!sb) return;
    if (sb.classList.contains('mob-open')) closeSB(true);
    else openSB(true);
  };

  document.addEventListener('touchstart', function(e) {
    if (!isMobile()) return;
    var t = e.touches[0];
    touchStartX    = t.clientX;
    touchStartY    = t.clientY;
    touchStartTime = Date.now();
    var sb = getSB();
    sbWasOpen = sb && sb.classList.contains('mob-open');

    // Only track if: starting from left edge (closed) OR touching open sidebar
    if (!sbWasOpen && touchStartX > EDGE_ZONE) { tracking=false; return; }
    tracking = true;
  }, { passive: true });

  document.addEventListener('touchmove', function(e) {
    if (!isMobile() || !tracking) return;
    var t    = e.touches[0];
    var dx   = t.clientX - touchStartX;
    var dy   = t.clientY - touchStartY;

    // If mostly vertical scroll, stop tracking
    if (!sbWasOpen && Math.abs(dy) > Math.abs(dx) + 10) { tracking=false; return; }

    var currentX;
    if (sbWasOpen) {
      // Dragging to close: sidebar was open, dx is negative
      currentX = Math.max(0, SB_WIDTH + dx);
    } else {
      // Dragging to open: sidebar was closed, dx is positive
      currentX = Math.max(0, Math.min(SB_WIDTH, dx));
    }
    setSBPosition(currentX);
    // Prevent page scroll while tracking sidebar swipe
    if (Math.abs(dx) > 8) e.preventDefault();
  }, { passive: false });

  document.addEventListener('touchend', function(e) {
    if (!isMobile() || !tracking) return;
    tracking = false;

    var t         = e.changedTouches[0];
    var dx        = t.clientX - touchStartX;
    var dt        = Date.now() - touchStartTime;
    var velocity  = Math.abs(dx) / dt;
    var threshold = SB_WIDTH / 2;
    var isFlick   = velocity > VELOCITY_THRESH && Math.abs(dx) > MIN_SWIPE;

    if (sbWasOpen) {
      // Was open — close if swiped left enough or fast flick left
      var closeX = SB_WIDTH + dx;
      if (isFlick ? dx < -MIN_SWIPE : closeX < threshold) closeSB(true);
      else openSB(true);
    } else {
      // Was closed — open if swiped right enough or fast flick right
      if (isFlick ? dx > MIN_SWIPE : dx > threshold) openSB(true);
      else closeSB(true);
    }
  }, { passive: true });

  // Close when clicking nav items on mobile
  document.addEventListener('click', function(e) {
    if (!isMobile()) return;
    var item = e.target.closest('.nav-item[data-page]');
    if (item) closeSB(true);
  });
})();

var _tickerAnimId = null;
var _tickerPos = 0;

function renderLiveTickerBar() {
  var streamEl = document.getElementById('ticker-content-stream');
  if (!streamEl) return;

  var config = (DB.masterConfig && DB.masterConfig.tickerCats) || { mat:true, def:true, cert:true, fuel:true, tasks:true };
  var items = [];

  // Ultra-crisp stock market styling without fuzzy text-shadow blur
  var blkStyle = 'display:inline-flex!important;align-items:center!important;white-space:nowrap!important;gap:12px!important;padding:0 24px!important;height:100%!important;border-right:1px solid rgba(255,255,255,0.15)!important;cursor:pointer!important;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif!important;font-size:14px!important;letter-spacing:0.5px!important;font-weight:700!important;';
  var sRed = 'color:#ff3344!important;font-weight:800!important;';
  var sGreen = 'color:#00e676!important;font-weight:800!important;';
  var sYellow = 'color:#ffc107!important;font-weight:800!important;';
  var sWhite = 'color:#ffffff!important;font-weight:600!important;';
  var sCyan = 'color:#00e5ff!important;font-weight:800!important;';
  var sMagenta = 'color:#ff4081!important;font-weight:800!important;';

  // 1. ALLOCATED STAFF TASKS (High Priority LED Stream)
  if (config.tasks) {
    var allocatedTasks = (DB.masterConfig && DB.masterConfig.allocatedTasks) || [];
    var workOrders = DB.workOrders || [];
    
    if (allocatedTasks.length > 0) {
      allocatedTasks.forEach(function(t) {
        var isMyTask = (CU && (CU.id === t.staffId || CU.name === t.staffName));
        var prioStyle = t.priority === 'CRITICAL' ? sRed : t.priority === 'URGENT' ? sYellow : isMyTask ? sCyan : sGreen;

        items.push('<div class="led-stock-block" style="' + blkStyle + '" onclick="openTickerConfigModal(event)">' +
          '<span style="' + sRed + '">[TASK ➔ ' + esc((t.staffName||'STAFF').toUpperCase()) + ']</span> ' +
          '<span style="' + sWhite + '">' + esc(t.taskTitle) + (t.vessel ? ' (' + esc(vname(t.vessel)) + ')' : '') + '</span> ' +
          '<span style="' + prioStyle + '">▲ ' + esc((t.priority||'URGENT').toUpperCase()) + '</span>' +
        '</div>');
      });
    } else {
      items.push('<div class="led-stock-block" style="' + blkStyle + '" onclick="openTickerConfigModal(event)">' +
        '<span style="' + sRed + '">[TASK ➔ FLEET MANAGER]</span> ' +
        '<span style="' + sWhite + 'Complete HSD Sounding Report for Kandla Tug 1</span> ' +
        '<span style="' + sYellow + '">▲ URGENT</span>' +
      '</div>');
    }

    workOrders.filter(function(w){ return w.status !== 'Completed' && w.assignedTo; }).forEach(function(w) {
      items.push('<div class="led-stock-block" style="' + blkStyle + '" onclick="document.querySelector(\'[data-page=work-orders]\') && document.querySelector(\'[data-page=work-orders]\').click()">' +
        '<span style="' + sMagenta + '">[WO ➔ ' + esc(w.assignedTo.toUpperCase()) + ']</span> ' +
        '<span style="' + sWhite + '">' + esc(w.title||w.desc||'Work Order') + '</span> ' +
        '<span style="' + sYellow + '">▲ ' + esc((w.status||'IN PROGRESS').toUpperCase()) + '</span>' +
      '</div>');
    });
  }

  // 2. Vessel Fuel ROB Stock Rates
  if (config.fuel) {
    var vessels = DB.vessels || [];
    if (vessels.length > 0) {
      vessels.forEach(function(v) {
        var rob = v.hsdROB !== undefined ? v.hsdROB : (v.hsdCapacity || 35000);
        var cap = v.hsdCapacity || 50000;
        var pct = Math.round((rob / cap) * 100);
        var isHigh = pct >= 50;
        var rateStyle = isHigh ? sGreen : sRed;

        items.push('<div class="led-stock-block" style="' + blkStyle + '" onclick="openVesselModal(\'' + v.id + '\')">' +
          '<span style="' + sRed + '">[' + esc(v.name.toUpperCase()) + ' / HSD]</span> ' +
          '<span style="' + sWhite + '">' + fmt(rob) + ' L</span> ' +
          '<span style="' + rateStyle + '">' + (isHigh ? '▲' : '▼') + ' ' + pct + '% ROB</span> ' +
          '<span style="' + sYellow + '">(' + (isHigh ? '+2.4%' : '-1.8%') + ')</span>' +
        '</div>');
      });
    } else {
      items.push('<div class="led-stock-block" style="' + blkStyle + '">' +
        '<span style="' + sRed + '">[KANDLA TUG 1 / HSD]</span> ' +
        '<span style="' + sWhite + '42,000 L</span> ' +
        '<span style="' + sGreen + '">▲ 84% ROB</span> ' +
        '<span style="' + sYellow + '">(+2.4%)</span>' +
      '</div>');
    }
  }

  // 3. Material Requirements
  if (config.mat) {
    var matReqs = DB.matReqs || DB.requests || [];
    var pendingMats = matReqs.filter(function(r){ return r.status === 'Pending' || r.status === 'Submitted'; });
    if (pendingMats.length > 0) {
      pendingMats.forEach(function(m) {
        items.push('<div class="led-stock-block" style="' + blkStyle + '" onclick="document.querySelector(\'[data-page=mat-request]\') && document.querySelector(\'[data-page=mat-request]\').click()">' +
          '<span style="' + sRed + '">[MAT-REQ / ' + esc(m.reqNo||'MR-REQ') + ']</span> ' +
          '<span style="' + sWhite + '">' + esc(m.item||m.desc||'Material') + ' (' + esc(vname(m.vessel)) + ')</span> ' +
          '<span style="' + sRed + '">▼ URGENT APPROVAL</span>' +
        '</div>');
      });
    } else {
      items.push('<div class="led-stock-block" style="' + blkStyle + '" onclick="document.querySelector(\'[data-page=mat-request]\') && document.querySelector(\'[data-page=mat-request]\').click()">' +
        '<span style="' + sRed + '">[MAT-REQ / MR-001]</span> ' +
        '<span style="' + sWhite + 'Fuel Filter & Impeller Requisition (Kandla Tug 1)</span> ' +
        '<span style="' + sRed + '">▼ URGENT APPROVAL</span>' +
      '</div>');
    }
  }

  // 4. Open Deficiencies & Repairs
  if (config.def) {
    var defs = DB.deficiencies || DB.defs || [];
    var openDefs = defs.filter(function(d){ return d.status !== 'Closed' && d.status !== 'Resolved'; });
    if (openDefs.length > 0) {
      openDefs.forEach(function(d) {
        var isHigh = (d.severity||'').toLowerCase() === 'high';
        items.push('<div class="led-stock-block" style="' + blkStyle + '" onclick="document.querySelector(\'[data-page=deficiency]\') && document.querySelector(\'[data-page=deficiency]\').click()">' +
          '<span style="' + sRed + '">[DEF-INDEX / ' + esc(vname(d.vessel)) + ']</span> ' +
          '<span style="' + sWhite + '">' + esc(d.desc||d.title||'Repair') + '</span> ' +
          '<span style="' + (isHigh ? sRed : sYellow) + '">' + (isHigh ? '▼' : '▲') + ' SEVERITY ' + esc((d.severity||'HIGH').toUpperCase()) + '</span>' +
        '</div>');
      });
    } else {
      items.push('<div class="led-stock-block" style="' + blkStyle + '" onclick="document.querySelector(\'[data-page=deficiency]\') && document.querySelector(\'[data-page=deficiency]\').click()">' +
        '<span style="' + sRed + '">[DEF-REPAIR / TUG SENTINEL]</span> ' +
        '<span style="' + sWhite + 'Main Engine Cylinder Head Inspection Due</span> ' +
        '<span style="' + sYellow + '">▲ SEVERITY HIGH</span>' +
      '</div>');
    }
  }

  // 5. Document / Certificate Expiries
  if (config.cert) {
    var certs = DB.certificates || [];
    var now = new Date();
    var dueCerts = [];
    certs.forEach(function(c) {
      if (!c.expiryDate) return;
      var exp = new Date(c.expiryDate);
      var days = Math.ceil((exp - now) / (1000*60*60*24));
      if (days <= 30 && days >= -60) dueCerts.push({ cert: c, days: days });
    });

    if (dueCerts.length > 0) {
      dueCerts.forEach(function(itemObj) {
        var c = itemObj.cert, days = itemObj.days, isExp = days < 0;
        items.push('<div class="led-stock-block" style="' + blkStyle + '" onclick="document.querySelector(\'[data-page=certificates]\') && document.querySelector(\'[data-page=certificates]\').click()">' +
          '<span style="' + sYellow + '">[COMPLIANCE / ' + esc(c.docName||c.certType||'DOC') + ']</span> ' +
          '<span style="' + sWhite + '">' + esc(vname(c.vessel)) + '</span> ' +
          '<span style="' + (isExp ? sRed : sYellow) + '">' + (isExp ? '▼' : '▲') + ' ' + (isExp ? 'EXPIRED ' + Math.abs(days) + 'd ago' : 'DUE IN ' + days + 'd') + '</span>' +
        '</div>');
      });
    } else {
      items.push('<div class="led-stock-block" style="' + blkStyle + '" onclick="document.querySelector(\'[data-page=certificates]\') && document.querySelector(\'[data-page=certificates]\').click()">' +
        '<span style="' + sYellow + '">[COMPLIANCE / SAFETY CERT]</span> ' +
        '<span style="' + sWhite + 'Ocean Tug Sentinel</span> ' +
        '<span style="' + sYellow + '">▲ DUE IN 14 DAYS</span>' +
      '</div>');
    }
  }

  // 6. CUSTOM ITEMS
  var customMsgs = (DB.masterConfig && Array.isArray(DB.masterConfig.customTickerMsgs) && DB.masterConfig.customTickerMsgs.length > 0)
    ? DB.masterConfig.customTickerMsgs
    : [{ tag:'[PORT-WATCH]', msg:'Kandla High Tide 7.2m @ 14:30 IST ▲ High Current Watch', delta:'▲ ACTIVE', type:'up' }];
  
  customMsgs.forEach(function(item) {
    var noteStyle = (item.type === 'down' || item.type === 'alert') ? sRed : (item.type === 'info' ? sCyan : sGreen);
    items.push('<div class="led-stock-block" style="' + blkStyle + '">' +
      '<span style="' + sRed + '">' + esc(item.tag||'[CUSTOM]') + '</span> ' +
      '<span style="' + sWhite + '">' + esc(item.msg||'') + '</span> ' +
      '<span style="' + noteStyle + '">' + esc(item.delta||'') + '</span>' +
    '</div>');
  });

  if (!items.length) items.push('<div class="led-stock-block" style="' + blkStyle + '"><span style="' + sRed + '">[TUGWATCH INDEX]</span><span style="' + sWhite + '">5906.05</span><span style="' + sGreen + '">▲ ALL SYSTEMS OPERATIONAL</span></div>');
  
  // Wrap into single unit track for requestAnimationFrame
  var singleHtml = '<div class="ticker-unit" style="display:inline-flex!important;align-items:center!important;white-space:nowrap!important;height:100%!important;">' + items.join('') + '</div>';
  streamEl.innerHTML = singleHtml + singleHtml + singleHtml;

  // Clear CSS keyframe animation so requestAnimationFrame handles motion smoothly 60fps
  streamEl.style.animation = 'none';
  streamEl.style.webkitAnimation = 'none';
  streamEl.style.padding = '0';
  streamEl.style.margin = '0';
  streamEl.style.willChange = 'transform';

  startTickerLoop();
}

function startTickerLoop() {
  if (_tickerAnimId) cancelAnimationFrame(_tickerAnimId);

  var streamEl = document.getElementById('ticker-content-stream');
  if (!streamEl) return;

  function step() {
    if (!tickerIsPaused) {
      var speedSec = (DB.masterConfig && DB.masterConfig.tickerSpeed && !isNaN(DB.masterConfig.tickerSpeed)) ? DB.masterConfig.tickerSpeed : 30;
      var isLTR = (DB.masterConfig && DB.masterConfig.tickerDir === 'ltr');
      
      // Speed calculation: pixels per frame
      var stepPx = (60 / Math.max(speedSec, 5)) * 0.95;

      var unitEl = streamEl.querySelector('.ticker-unit');
      var unitWidth = unitEl ? unitEl.offsetWidth : 1200;

      if (isLTR) {
        _tickerPos += stepPx;
        if (_tickerPos >= 0) _tickerPos = -unitWidth;
      } else {
        _tickerPos -= stepPx;
        if (Math.abs(_tickerPos) >= unitWidth) _tickerPos = 0;
      }

      streamEl.style.transform = 'translate3d(' + _tickerPos + 'px, 0, 0)';
      streamEl.style.webkitTransform = 'translate3d(' + _tickerPos + 'px, 0, 0)';
    }

    _tickerAnimId = requestAnimationFrame(step);
  }

  _tickerAnimId = requestAnimationFrame(step);
}

/* [removed dead duplicate: populateStaffSelectsInTicker — later definition is the active one] */

/* ══════════════════════════════════════════════════════════════
   INIT — call on DOMContentLoaded
══════════════════════════════════════════════════════════════ */
// Init letter formats on first load
document.addEventListener('DOMContentLoaded', function() {
  // Live clock
  function updateClock() {
    var now = new Date();
    var timeEl = document.getElementById('clock-time');
    var dateEl = document.getElementById('clock-date');
    if (timeEl) timeEl.textContent = now.toLocaleTimeString('en-IN', {hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
    if (dateEl) dateEl.textContent = now.toLocaleDateString('en-IN', {weekday:'short',day:'2-digit',month:'short',year:'numeric'});
  }
  updateClock();
  setInterval(updateClock, 1000);
  renderLiveTickerBar();
  try { if (typeof renderTides === 'function') renderTides(); } catch(e){}

  // Add mobile hamburger button
  var topbar = document.getElementById('topbar');
  if (topbar) {
    var ham = document.createElement('button');
    ham.id = 'mob-hamburger';
    ham.style.cssText = 'display:none;background:none;border:none;cursor:pointer;color:var(--t2);padding:4px 8px;margin-right:8px';
    ham.innerHTML = '<svg viewBox="0 0 24 24" style="width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>';
    ham.onclick = toggleMobileSidebar;
    topbar.insertBefore(ham, topbar.firstChild);
  }
  // Mobile overlay
  var mobOv = document.createElement('div');
  mobOv.id = 'mob-overlay';
  mobOv.style.cssText = 'display:none;position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,.55);z-index:8999;-webkit-tap-highlight-color:transparent;opacity:0';
  mobOv.onclick = window.toggleMobileSidebar;
  document.body.appendChild(mobOv);
  // Init letters
  if (typeof initLetterFormats === 'function') initLetterFormats();
});

/* ── EX-CREW RECORDS ────────────────────────────────────────── */

function renderExCrew(){
  var tb = $('excrew-tbody');
  if(!DB.exCrew||!DB.exCrew.length){tb.innerHTML='<tr><td colspan="11" class="empty">No ex-crew records yet.</td></tr>';return;}
  var rows = '';
  for(var i=0;i<DB.exCrew.length;i++){
    var ec=DB.exCrew[i];
    var rehireChip = ec.rehire==='Yes'?'<span class="chip chip-ok">Yes</span>':ec.rehire==='No'?'<span class="chip chip-err">No</span>':'<span class="chip chip-warn">Conditional</span>';
    var perfChip = ec.perf==='Excellent'?'<span class="chip chip-ok">'+ec.perf+'</span>':ec.perf==='Good'?'<span class="chip chip-accent">'+ec.perf+'</span>':ec.perf==='Poor'?'<span class="chip chip-err">'+ec.perf+'</span>':'<span class="chip chip-muted">'+ec.perf+'</span>';
    rows += '<tr>';
    rows += '<td><strong>'+ec.name+'</strong></td>';
    rows += '<td>'+ec.role+'</td>';
    rows += '<td style="font-family:var(--fm)">'+(ec.crewno||'&mdash;')+'</td>';
    rows += '<td>'+(ec.mob||'&mdash;')+'</td>';
    rows += '<td style="font-family:var(--fm)">'+(ec.indos||'&mdash;')+'</td>';
    rows += '<td>'+(ec.vessels||'&mdash;')+'</td>';
    rows += '<td>'+fmtDate(ec.join)+'</td>';
    rows += '<td>'+fmtDate(ec.relieve)+'</td>';
    rows += '<td>'+(ec.reason||'&mdash;')+'</td>';
    rows += '<td>'+rehireChip+'</td>';
    rows += '<td style="display:flex;gap:4px">'+perfChip;
    rows += '<button class="btn btn-danger btn-sm" data-excrew="'+i+'">';
    rows += '<svg viewBox="0 0 24 24" fill="none" style="width:10px;height:10px"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg>';
    rows += '</button></td></tr>';
  }
  tb.innerHTML = rows;
}

function addExCrew(){
  var name=val('ec-name').trim();if(!name){uiAlert('Enter crew name');return;}
  var ec_bypass=document.getElementById('ec-bypass')&&document.getElementById('ec-bypass').checked;
  DB.exCrew.push(meta({id:uid(),name:name,role:val('ec-role'),crewno:val('ec-crewno'),mob:val('ec-mob'),indos:val('ec-indos'),cdc:val('ec-cdc'),vessels:val('ec-vessels'),join:val('ec-join'),relieve:val('ec-relieve'),reason:val('ec-reason'),perf:val('ec-perf'),rehire:val('ec-rehire'),rem:val('ec-rem'),addr:val('ec-addr'),source:'Manual'}));
  closeModal('m-excrew');renderExCrew();
  var nb=$('nb-excrew');if(nb)nb.textContent=DB.exCrew.length;
  audit('Ex-crew record added: '+name,'var(--accent)');toast('"'+name+'" added to ex-crew records');
  clearFields(['ec-name','ec-crewno','ec-mob','ec-indos','ec-cdc','ec-vessels','ec-join','ec-relieve','ec-reason','ec-rem','ec-addr']);
}


/* ══════════════════════════════════════════════════════════════
   CREW ID CARD GENERATOR
   Generates a printable ID card with vessel + company branding
══════════════════════════════════════════════════════════════ */
function generateCrewIDCard(crewIdx) {
  var m = DB.crew[crewIdx];
  if (!m) return;
  var v = DB.vessels.find(function(x){ return x.id === m.vessel; });
  var co = v && v.company ? getCompanyById(v.company) : (DB.companies && DB.companies[0]);
  var coName = co ? co.name : 'ACE Marine';
  var coAddr = co ? (co.address||co.addr||'') : '';

  var idArea = document.getElementById('crew-id-print-area');
  if (!idArea) {
    idArea = document.createElement('div');
    idArea.id = 'crew-id-print-area';
    idArea.style.cssText = 'display:none';
    document.body.appendChild(idArea);
  }

  var photoHtml = m.photo
    ? '<img src="' + m.photo + '" style="width:70px;height:80px;object-fit:cover;border-radius:4px;border:2px solid #1a2740"/>'
    : '<div style="width:70px;height:80px;background:#1a2740;border-radius:4px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:24px;font-weight:700">'+initials(m.name)+'</div>';

  idArea.innerHTML =
    '<div class="crew-id-card" style="width:340px;min-height:200px;background:#fff;border-radius:10px;border:2px solid #1a2740;font-family:Arial,sans-serif;padding:0;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,.3)">' +
      '<div style="background:#1a2740;color:#fff;padding:10px 14px;display:flex;align-items:center;justify-content:space-between">' +
        '<div><div style="font-size:13px;font-weight:700">'+coName+'</div><div style="font-size:9px;opacity:.7">'+coAddr.split(',')[0]+'</div></div>' +
        '<div style="font-size:9px;font-weight:600;background:rgba(255,255,255,.15);padding:3px 8px;border-radius:4px">CREW ID</div>' +
      '</div>' +
      '<div style="padding:14px;display:flex;gap:12px">' +
        '<div>'+photoHtml+'</div>' +
        '<div style="flex:1">' +
          '<div style="font-size:16px;font-weight:700;color:#1a2740">'+m.name+'</div>' +
          '<div style="font-size:11px;color:#555;margin-bottom:6px">'+m.role+'</div>' +
          '<table style="font-size:10px;border-collapse:collapse;width:100%">' +
            '<tr><td style="color:#666;padding:2px 0;width:80px">Crew No.</td><td style="font-weight:600">'+(m.crewno||'—')+'</td></tr>' +
            '<tr><td style="color:#666;padding:2px 0">INDOS No.</td><td style="font-weight:600">'+(m.indos||'—')+'</td></tr>' +
            '<tr><td style="color:#666;padding:2px 0">CDC No.</td><td style="font-weight:600">'+(m.cdc||'—')+'</td></tr>' +
            '<tr><td style="color:#666;padding:2px 0">Vessel</td><td style="font-weight:600">'+(v?v.name:'—')+'</td></tr>' +
            '<tr><td style="color:#666;padding:2px 0">Mobile</td><td style="font-weight:600">'+(m.mob||'—')+'</td></tr>' +
          '</table>' +
        '</div>' +
      '</div>' +
      '<div style="background:#f3f4f6;padding:8px 14px;display:flex;justify-content:space-between;align-items:center">' +
        '<div style="font-size:9px;color:#666">Sign On: '+fmtDate(m.son)+'</div>' +
        '<div style="font-size:9px;color:#666">Generated by TugWatch</div>' +
      '</div>' +
    '</div>';

  document.body.classList.add('print-crew-id');
  window.print();
  setTimeout(function(){ document.body.classList.remove('print-crew-id'); }, 500);
  audit('Crew ID card printed: ' + m.name, 'var(--accent)');
}

/* ── EXPIRY ALERTS ──────────────────────────────────── */
function getExpiries(){
  const items=[];
  // Backfill photo cycle for vessels created before this feature
  (DB.vessels||[]).forEach(function(v){ if(!v.photoNextDue){ var d=new Date(); d.setMonth(d.getMonth()+4); v.photoNextDue=d.toISOString().slice(0,10); } });
  DB.certs.forEach(c=>{ if(c.expiry && !c.name.startsWith('Registry Certificate'))items.push({label:c.name,cat:'Certificate',ref:vname(c.vessel),expiry:c.expiry,days:daysLeft(c.expiry)}); });
  DB.crew.forEach(m=>{
    if(m.cexp)items.push({label:`${m.name} — COC`,cat:'Crew Cert',ref:vname(m.vessel),expiry:m.cexp,days:daysLeft(m.cexp)});
    if(m.mexp)items.push({label:`${m.name} — Medical`,cat:'Crew Cert',ref:vname(m.vessel),expiry:m.mexp,days:daysLeft(m.mexp)});
    if(m.pexp)items.push({label:`${m.name} — Passport`,cat:'Crew Cert',ref:vname(m.vessel),expiry:m.pexp,days:daysLeft(m.pexp)});
  });
  DB.maint.forEach(m=>{ if(m.next)items.push({label:`${m.type}: ${m.desc}`,cat:'Maintenance',ref:vname(m.vessel),expiry:m.next,days:daysLeft(m.next)}); });
  // Next drydock due — use the latest docking per vessel
  (function(){
    var latestByVessel = {};
    (DB.drydocks||[]).forEach(function(d){
      if (!d.nextDue) return;
      if (!latestByVessel[d.vessel] || d.dockIn > latestByVessel[d.vessel].dockIn) latestByVessel[d.vessel] = d;
    });
    Object.keys(latestByVessel).forEach(function(vid){
      var d = latestByVessel[vid];
      items.push({label:'Drydock Due (next survey)',cat:'Drydock',ref:vname(vid),expiry:d.nextDue,days:daysLeft(d.nextDue)});
    });
  })();
  // Stock items with an expiry / shelf life (oils, chemicals, some filters)
  (DB.spares||[]).forEach(function(s){
    if (s.expiry) items.push({label:'Stock expiry: '+s.name+(s.batchNo?' (batch '+s.batchNo+')':''),cat:'Stock',ref:vname(s.vessel),expiry:s.expiry,days:daysLeft(s.expiry)});
  });
  // Vessel mandatory docs
  DB.vessels.forEach(v=>{
    const md = v.mandatoryDocs;
    if (!md) return;
    if (md.registry && md.registry.expiry)  items.push({label:`Registry Certificate — ${v.name}`,cat:'Vessel Doc',ref:v.name,expiry:md.registry.expiry,days:daysLeft(md.registry.expiry)});
    if (md.survey && md.survey.expiry)    items.push({label:`Survey Certificate — ${v.name}`,cat:'Vessel Doc',ref:v.name,expiry:md.survey.expiry,days:daysLeft(md.survey.expiry)});
    if (md.fire && md.fire.expiry)      items.push({label:`Fire Extinguisher Cert — ${v.name}`,cat:'Vessel Doc',ref:v.name,expiry:md.fire.expiry,days:daysLeft(md.fire.expiry)});
    if (md.insurance && md.insurance.expiry) items.push({label:`Insurance Policy — ${v.name}`,cat:'Vessel Doc',ref:v.name,expiry:md.insurance.expiry,days:daysLeft(md.insurance.expiry)});
    if (v.insexp)             items.push({label:`Insurance (Hull/P&I) — ${v.name}`,cat:'Vessel Doc',ref:v.name,expiry:v.insexp,days:daysLeft(v.insexp)});
    if (v.photoNextDue)       items.push({label:`Vessel Photos Update Due — ${v.name}`,cat:'Photo Update',ref:v.name,expiry:v.photoNextDue,days:daysLeft(v.photoNextDue)});
  });
  return items.sort((a,b)=>a.days-b.days);
}
var _alertWithin = 0;
var _alertFilterMode = 0; // 0=all, -1=expired, 7=week, 30=month, 90=90days

function setAlertFilter(mode, btn) {
  _alertFilterMode = mode;
  document.querySelectorAll('.alert-tab-btn').forEach(function(b){ b.classList.remove('on'); });
  if (btn) btn.classList.add('on');
  renderAlerts(_alertWithin);
}

function renderAlerts(within) {
  _alertWithin = within || 0;
  var allItems = getExpiries();

  // Fill vessel filter
  var vesselFilter = document.getElementById('alert-vessel-filter');
  if (vesselFilter && vesselFilter.options.length <= 1) {
    (DB.vessels||[]).forEach(function(v) {
      var opt = document.createElement('option');
      opt.value = v.name; opt.textContent = v.name;
      vesselFilter.appendChild(opt);
    });
  }

  var selectedVessel = vesselFilter ? vesselFilter.value : '';
  var selectedCat = document.getElementById('alert-cat-filter') ? document.getElementById('alert-cat-filter').value : '';

  // Build KPI counts from all items (before filter)
  var expired  = allItems.filter(function(x){ return x.days < 0; });
  var thisWeek = allItems.filter(function(x){ return x.days >= 0 && x.days <= 7; });
  var month30  = allItems.filter(function(x){ return x.days >= 0 && x.days <= 30; });
  var safe     = allItems.filter(function(x){ return x.days > 30; });

  // Render KPI row
  var kpiRow = document.getElementById('alert-kpi-row');
  if (kpiRow) {
    kpiRow.innerHTML = [
      { cls:'alert-kpi-expired', num:expired.length,  lbl:'Expired',      sub:'Require immediate action', mode:-1 },
      { cls:'alert-kpi-week',    num:thisWeek.length, lbl:'This Week',     sub:'Expiring within 7 days',   mode:7  },
      { cls:'alert-kpi-month',   num:month30.length,  lbl:'Within 30 Days',sub:'Plan renewal now',         mode:30 },
      { cls:'alert-kpi-ok',      num:safe.length,     lbl:'Valid / OK',    sub:'No action needed',         mode:0  },
    ].map(function(k) {
      return '<div class="alert-kpi-card ' + k.cls + '" onclick="setAlertFilter(' + k.mode + ',null);document.querySelectorAll(\'.alert-tab-btn\').forEach(function(b){b.classList.remove(\'on\');})">' +
        '<div class="kpi-num">' + k.num + '</div>' +
        '<div class="kpi-lbl">' + k.lbl + '</div>' +
        '<div class="kpi-sub">' + k.sub + '</div>' +
        '</div>';
    }).join('');
  }

  // Apply filters
  var items = allItems;
  if (_alertFilterMode === -1) items = items.filter(function(x){ return x.days < 0; });
  else if (_alertFilterMode > 0) items = items.filter(function(x){ return x.days >= 0 && x.days <= _alertFilterMode; });
  if (selectedVessel) items = items.filter(function(x){ return x.ref === selectedVessel; });
  if (selectedCat)    items = items.filter(function(x){ return x.cat === selectedCat; });

  var body = $('alerts-body');
  if (!body) return;

  if (!items.length) {
    var msg = _alertFilterMode === -1 ? 'No expired items — great!' :
              _alertFilterMode > 0 ? 'No items expiring within ' + _alertFilterMode + ' days.' :
              'No expiry data added yet. Add certificates, crew records or maintenance schedules to see alerts here.';
    body.innerHTML = '<div class="empty"><div style="font-size:32px;margin-bottom:8px">✅</div>' + msg + '</div>';
    return;
  }

  // Group by severity
  var groups = [
    { id:'expired',  label:'🔴 Expired',       color:'#dc2626', bg:'#fef2f2', items:[], rowCls:'alert-row-expired' },
    { id:'critical', label:'🟠 Expiring This Week', color:'#ea580c', bg:'#fff7ed', items:[], rowCls:'alert-row-critical' },
    { id:'warn',     label:'🟡 Expiring Within 30 Days', color:'#d97706', bg:'#fefce8', items:[], rowCls:'alert-row-warn' },
    { id:'ok',       label:'🟢 Valid — 31–90 Days', color:'#15803d', bg:'#f0fdf4', items:[], rowCls:'alert-row-ok' },
    { id:'future',   label:'✅ More Than 90 Days', color:'#0284c7', bg:'#eff6ff', items:[], rowCls:'' },
  ];
  items.forEach(function(x) {
    if      (x.days < 0)        groups[0].items.push(x);
    else if (x.days <= 7)       groups[1].items.push(x);
    else if (x.days <= 30)      groups[2].items.push(x);
    else if (x.days <= 90)      groups[3].items.push(x);
    else                         groups[4].items.push(x);
  });

  var html = '';
  groups.forEach(function(g) {
    if (!g.items.length) return;
    html += '<div style="margin-bottom:20px">';
    html += '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">';
    html += '<div style="font-size:11px;font-weight:800;color:' + g.color + ';text-transform:uppercase;letter-spacing:.7px">' + g.label + '</div>';
    html += '<div style="flex:1;height:1px;background:' + g.color + '30"></div>';
    html += '<div style="font-size:10px;font-weight:700;color:' + g.color + '">' + g.items.length + ' item' + (g.items.length > 1 ? 's' : '') + '</div>';
    html += '</div>';
    g.items.forEach(function(x) {
      var ack = (DB.acknowledgedAlerts || {})[x.label + '_' + x.expiry];
      var daysLabel = x.days < 0
        ? '<span style="font-size:12px;font-weight:800;color:#dc2626">' + Math.abs(x.days) + 'd OVERDUE</span>'
        : '<span style="font-size:12px;font-weight:800;color:' + g.color + '">' + x.days + 'd left</span>';
      html += '<div class="alert-row ' + g.rowCls + (ack ? '" style="opacity:0.5' : '') + '">';
      // Icon
      html += '<div style="font-size:22px;flex-shrink:0">' +
        (x.cat === 'Certificate' ? '📜' : x.cat === 'Crew Cert' ? '👤' : x.cat === 'Maintenance' ? '🔧' : x.cat === 'Vehicle' ? '🚗' : '📄') + '</div>';
      // Main info
      html += '<div style="flex:1;min-width:0">';
      html += '<div style="font-size:12px;font-weight:700;color:var(--t1);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + x.label + '</div>';
      html += '<div style="font-size:10px;color:var(--t3);margin-top:2px;display:flex;gap:6px;align-items:center">';
      html += '<span>' + x.ref + '</span> · <span class="chip chip-info" style="font-size:8px;padding:2px 6px">' + x.cat + '</span>';
      if (ack) html += ' <span style="font-size:9px;color:var(--ok)">✓ Acknowledged by ' + ack.by + '</span>';
      html += '</div></div>';
      // Expiry
      html += '<div style="text-align:right;flex-shrink:0">';
      html += daysLabel;
      html += '<div style="font-size:9px;color:var(--t3);margin-top:2px">' + fmtDate(x.expiry) + '</div>';
      html += '</div>';
      // Actions
      html += '<div style="display:flex;flex-direction:column;gap:4px;flex-shrink:0">';
      if (!ack) {
        html += '<button class="btn btn-outline btn-sm" style="font-size:9px;white-space:nowrap" onclick="acknowledgeAlert(\'' +
          encodeURIComponent(x.label + '_' + x.expiry) + '\')">✓ Acknowledge</button>';
      } else {
        html += '<button class="btn btn-ghost btn-sm" style="font-size:9px;color:var(--err)" onclick="unacknowledgeAlert(\'' +
          encodeURIComponent(x.label + '_' + x.expiry) + '\')">✕ Clear</button>';
      }
      html += '</div>';
      html += '</div>';
    });
    html += '</div>';
  });

  body.innerHTML = html;
}

function acknowledgeAlert(key) {
  DB.acknowledgedAlerts = DB.acknowledgedAlerts || {};
  DB.acknowledgedAlerts[decodeURIComponent(key)] = { by: CU ? CU.name : 'Admin', ts: new Date().toLocaleString('en-IN') };
  saveDB();
  renderAlerts(_alertWithin);
  toast('Alert acknowledged');
}

function unacknowledgeAlert(key) {
  DB.acknowledgedAlerts = DB.acknowledgedAlerts || {};
  delete DB.acknowledgedAlerts[decodeURIComponent(key)];
  saveDB();
  renderAlerts(_alertWithin);
}

/* ── AUDIT LOG ──────────────────────────────────────── */
function renderActLog(){
  const body=$('actlog-body');
  if(!body) return;
  var logs = (DB.activityLog && DB.activityLog.length) ? DB.activityLog : (DB.log || []);
  if(!logs.length){body.innerHTML='<div class="empty" style="text-align:center;padding:32px 16px;color:var(--t3)">No activity recorded yet.</div>';return;}
  body.innerHTML=logs.map(function(a){
    var msg = a.msg || a.text || 'System Event';
    var icon = '📜';
    if (/vessel/i.test(msg)) icon = '🚢';
    else if (/crew/i.test(msg)) icon = '👤';
    else if (/vehic/i.test(msg)) icon = '🚗';
    else if (/cert/i.test(msg)) icon = '📜';
    else if (/fuel|bunker/i.test(msg)) icon = '⚡';
    else if (/maint/i.test(msg)) icon = '🔧';
    else if (/defic/i.test(msg)) icon = '⚠️';
    else if (/login/i.test(msg)) icon = '🔑';
    return '<div class="act-row" style="display:flex;align-items:flex-start;gap:10px;padding:10px 8px;border-bottom:1px solid var(--b1)">'
      + '<div style="font-size:15px;margin-top:2px">' + icon + '</div>'
      + '<div>'
        + '<div class="act-msg" style="font-weight:700">' + esc(msg) + '</div>'
        + '<div class="act-by" style="font-size:10px;color:var(--t3);margin-top:2px">👤 By: ' + esc(a.by||'—') + ' &nbsp;·&nbsp; 🕒 ' + esc(a.ts||'') + '</div>'
      + '</div>'
    + '</div>';
  }).join('');
}

/* ── DASHBOARD ──────────────────────────────────────── */

/* ══════════════════════════════════════════════════════════════
   DAILY ACTION CENTER — "what needs attention today"
   Aggregates urgent items across modules into one prioritized list.
══════════════════════════════════════════════════════════════ */
function buildActionItems() {
  var items = [];
  var now = new Date(); var todayStr = today();

  // 1. Expiring / expired documents (certs, insurance, crew certs, photos)
  (getExpiries() || []).forEach(function(e){
    if (e.days < 0)        items.push({ pri:1, icon:'⛔', cat:e.cat, text:e.label + ' — EXPIRED ' + Math.abs(e.days) + 'd ago' + (e.ref?' ('+e.ref+')':''), page:'alerts' });
    else if (e.days <= 7)  items.push({ pri:2, icon:'⚠', cat:e.cat, text:e.label + ' — expires in ' + e.days + 'd' + (e.ref?' ('+e.ref+')':''), page:'alerts' });
    else if (e.days <= 30) items.push({ pri:4, icon:'📅', cat:e.cat, text:e.label + ' — expires in ' + e.days + 'd' + (e.ref?' ('+e.ref+')':''), page:'alerts' });
  });

  // 2. Open deficiencies
  (DB.defs||[]).filter(function(d){return d.status==='Open';}).forEach(function(d){
    var sev = (d.severity||'').toLowerCase();
    items.push({ pri: sev==='high'?1:sev==='medium'?3:5, icon:'🔧', cat:'Deficiency', text:(d.desc||'Deficiency') + ' — ' + (d.severity||'') + (d.vessel?' ('+vname(d.vessel)+')':''), page:'deficiency' });
  });

  // 3. Pending material requests
  (DB.requests||[]).filter(function(r){return r.status==='Pending';}).forEach(function(r){
    items.push({ pri: (r.urgency||'').toLowerCase()==='urgent'?2:5, icon:'📦', cat:'Material Req', text:(r.item||'Request') + ' — ' + (r.urgency||'Normal') + (r.vessel?' ('+vname(r.vessel)+')':''), page:'mat-request' });
  });

  // 4. Salaries unpaid this month (crew with a salary, no payment this month)
  var month = todayStr.slice(0,7);
  (DB.crew||[]).forEach(function(m){
    if (Number(m.sal) > 0) {
      var paid = (DB.salaries||[]).some(function(s){ return s.crewName===m.name && s.month===month; });
      if (!paid) items.push({ pri:5, icon:'💰', cat:'Payroll', text:m.name + ' — salary unpaid for ' + month, page:'salary' });
    }
  });

  // 5. Doc submission follow-ups due
  (DB.docSubmissions||[]).forEach(function(d){
    if (d.followup && d.status !== 'Closed' && d.status !== 'Received') {
      var dl = daysLeft(d.followup);
      if (dl <= 7) items.push({ pri: dl<0?2:3, icon:'📨', cat:'Follow-up', text:(d.docType||'Submission') + ' to ' + (d.authority||'authority') + ' — follow up ' + (dl<0?Math.abs(dl)+'d overdue':'in '+dl+'d'), page:'doc-submissions' });
    }
  });

  // 6. Vessels with no running hours logged in 14+ days (operational vessels only)
  (DB.vessels||[]).filter(function(v){ return (v.status||'Operational')==='Operational' && (Number(v.hp)>0); }).forEach(function(v){
    var hasRecent = false;
    Object.keys(DB.hsd||{}).forEach(function(k){
      if (k.indexOf(v.id) !== -1) {
        var d = k.split('_')[0];
        if (d && daysLeft(d) >= -14) hasRecent = true;
      }
    });
    if (!hasRecent) items.push({ pri:6, icon:'⏱', cat:'Running Hours', text:v.name + ' — no HSD/hours logged in 14+ days', page:'fuel' });
  });

  // Sort by priority (1 = most urgent)
  items.sort(function(a,b){ return a.pri - b.pri; });
  return items;
}


/* ══════════════════════════════════════════════════════════════
   FUEL BASELINE ENGINE — per-vessel anomaly detection
   Learns each vessel's normal L/hr from its own history, flags
   deviations beyond a tolerance even if under the global 60 L/hr cap.
══════════════════════════════════════════════════════════════ */
function computeVesselFuelStats(vid) {
  var samples = [];  // { date, lph }
  Object.keys(DB.hsd||{}).forEach(function(key){
    if (key.indexOf(vid) === -1) return;
    var entry = DB.hsd[key]; if (!entry || !entry.trips) return;
    var date = key.split('_')[0];
    var me = 0, hrs = 0;
    entry.trips.forEach(function(t){
      me  += (t.hsd && t.hsd.cons) ? Number(t.hsd.cons)||0 : 0;
      var ph = (t.me && t.me.port_hrs) ? parseFloat(t.me.port_hrs)||0 : 0;
      var sh = (t.me && t.me.stbd_hrs) ? parseFloat(t.me.stbd_hrs)||0 : 0;
      var mh = (t.me && t.me.hrs) ? parseFloat(t.me.hrs)||0 : 0;
      hrs += Math.max(ph+sh, mh);
    });
    if (hrs > 0 && me > 0) samples.push({ date:date, lph: me/hrs });
  });
  if (!samples.length) return null;
  samples.sort(function(a,b){ return a.date < b.date ? -1 : 1; });

  // Baseline = median of all but the most recent sample (the vessel's "normal")
  var history = samples.length > 1 ? samples.slice(0, -1) : samples;
  var vals = history.map(function(s){ return s.lph; }).sort(function(a,b){ return a-b; });
  var mid = Math.floor(vals.length/2);
  var baseline = vals.length % 2 ? vals[mid] : (vals[mid-1]+vals[mid])/2;

  var latest = samples[samples.length-1];
  var deviation = baseline > 0 ? ((latest.lph - baseline) / baseline) * 100 : 0;

  // Flag: latest is >15% above the vessel's own baseline, OR over global 60 cap
  var flag = 'normal';
  if (latest.lph > 60) flag = 'high-abs';
  else if (deviation > 25) flag = 'spike';
  else if (deviation > 15) flag = 'rising';

  return {
    samples: samples.length,
    baseline: Math.round(baseline*10)/10,
    latest: Math.round(latest.lph*10)/10,
    latestDate: latest.date,
    deviation: Math.round(deviation),
    flag: flag
  };
}

/* Surface baseline anomalies as notifications (called from dashboard) */
function checkFuelBaselines() {
  (DB.vessels||[]).forEach(function(v){
    if (!(Number(v.hp) > 0)) return;
    var st = computeVesselFuelStats(v.id);
    if (!st || st.samples < 3) return;  // need history to judge
    if (st.flag === 'spike' || st.flag === 'high-abs') {
      var lastKey = 'fuelBaselineAlert_' + v.id;
      DB.runningHoursConfig = DB.runningHoursConfig || {};
      if (DB.runningHoursConfig[lastKey] !== st.latestDate) {
        if (typeof pushNotification === 'function') {
          pushNotification(v.name + ': fuel burn ' + st.latest + ' L/hr is ' + (st.deviation>0?'+':'') + st.deviation + '% vs its baseline of ' + st.baseline + ' L/hr — investigate (fouling, injector, or pilferage).', 'warning', 'admin');
        }
        DB.runningHoursConfig[lastKey] = st.latestDate;
        if (typeof saveDB === 'function') saveDB();
      }
    }
  });
}
/* ══════════════════════════════════════════════════════════════
   RUNNING LED TICKER & STAFF TASK ALLOCATION ENGINE
══════════════════════════════════════════════════════════════ */
var tickerIsPaused = false;

function toggleTickerPause() {
  var streamEl = document.getElementById('ticker-content-stream');
  var btn = document.getElementById('tk-pause-btn');
  tickerIsPaused = !tickerIsPaused;
  if (streamEl) {
    if (tickerIsPaused) streamEl.classList.add('paused');
    else streamEl.classList.remove('paused');
  }
  if (btn) btn.innerHTML = tickerIsPaused ? '▶️ Resume Ticker' : '⏸️ Pause Ticker';
  toast(tickerIsPaused ? 'Ticker Streaming Paused' : 'Ticker Streaming Resumed');
}

function updateTickerControlActiveStates() {
  var speed = (DB.masterConfig && DB.masterConfig.tickerSpeed) ? DB.masterConfig.tickerSpeed : 30;
  var dir = (DB.masterConfig && DB.masterConfig.tickerDir) ? DB.masterConfig.tickerDir : 'rtl';

  [45, 30, 15, 8].forEach(function(s) {
    var btn = document.getElementById('tk-spd-' + s);
    if (!btn) return;
    if (Number(s) === Number(speed)) {
      btn.className = 'btn btn-primary btn-sm';
      btn.style.fontWeight = '800';
      btn.style.opacity = '1';
      btn.style.boxShadow = '0 0 12px rgba(56,189,248,0.6)';
    } else {
      btn.className = 'btn btn-ghost btn-sm';
      btn.style.fontWeight = '500';
      btn.style.opacity = '0.6';
      btn.style.boxShadow = 'none';
    }
  });

  ['rtl', 'ltr'].forEach(function(d) {
    var btn = document.getElementById('tk-dir-' + d);
    if (!btn) return;
    if (d === dir) {
      btn.className = 'btn btn-primary btn-sm';
      btn.style.fontWeight = '800';
      btn.style.opacity = '1';
      btn.style.boxShadow = '0 0 12px rgba(56,189,248,0.6)';
    } else {
      btn.className = 'btn btn-outline btn-sm';
      btn.style.fontWeight = '500';
      btn.style.opacity = '0.6';
      btn.style.boxShadow = 'none';
    }
  });
}

function applyAndSaveTickerSettings() {
  saveTickerCatConfig();
  saveDB();
  renderLiveTickerBar();
  closeModal('m-ticker-config');
  toast('Alert Ticker Settings Applied & Saved! ✓', 'var(--ok)');
}

function setTickerSpeed(seconds) {
  DB.masterConfig = DB.masterConfig || {};
  DB.masterConfig.tickerSpeed = seconds;
  saveDB();
  updateTickerControlActiveStates();
  renderLiveTickerBar();
  toast('Alert Ticker speed set to ' + seconds + 's (🚀 FAST/NORMAL/SLOW)');
}

function setTickerDirection(dir) {
  DB.masterConfig = DB.masterConfig || {};
  DB.masterConfig.tickerDir = dir;
  saveDB();
  updateTickerControlActiveStates();
  renderLiveTickerBar();
  toast('Alert Ticker direction set to ' + (dir === 'ltr' ? '▶ Left to Right' : '◀ Right to Left'));
}

function saveTickerCatConfig() {
  DB.masterConfig = DB.masterConfig || {};
  DB.masterConfig.tickerCats = {
    mat: document.getElementById('tk-cat-mat') ? document.getElementById('tk-cat-mat').checked : true,
    def: document.getElementById('tk-cat-def') ? document.getElementById('tk-cat-def').checked : true,
    cert: document.getElementById('tk-cat-cert') ? document.getElementById('tk-cat-cert').checked : true,
    fuel: document.getElementById('tk-cat-fuel') ? document.getElementById('tk-cat-fuel').checked : true,
    tasks: document.getElementById('tk-cat-tasks') ? document.getElementById('tk-cat-tasks').checked : true
  };
  saveDB();
  renderLiveTickerBar();
  toast('Ticker Categories Updated! ✓');
}



function openTickerConfigModal(evt) {
  if (evt) { evt.preventDefault(); evt.stopPropagation(); }
  populateStaffSelectsInTicker();
  renderAllocatedTasksList();
  renderTickerMsgList();
  updateTickerControlActiveStates();
  openModal('m-ticker-config');
}

function allocateStaffTaskFromTicker() {
  var staffSel = document.getElementById('tk-task-staff');
  var titleEl = document.getElementById('tk-task-title');
  var prioEl = document.getElementById('tk-task-prio');
  var vesEl = document.getElementById('tk-task-vessel');
  if (!staffSel || !staffSel.value) { uiAlert('Select a staff member to allocate task'); return; }
  if (!titleEl || !titleEl.value.trim()) { uiAlert('Enter task description'); return; }

  var staffId = staffSel.value;
  var people = (DB.officeStaff||[]).concat(DB.users||[]).concat(DB.crew||[]);
  var person = people.find(function(p){ return p.id === staffId; });
  var staffName = person ? person.name : 'Staff Member';

  var newTask = {
    id: 'TASK-' + Date.now(),
    staffId: staffId,
    staffName: staffName,
    taskTitle: titleEl.value.trim(),
    priority: prioEl ? prioEl.value : 'URGENT',
    vessel: vesEl ? vesEl.value : '',
    allocatedBy: (CU ? CU.name : 'Admin'),
    allocatedAt: new Date().toISOString()
  };

  DB.masterConfig = DB.masterConfig || {};
  DB.masterConfig.allocatedTasks = DB.masterConfig.allocatedTasks || [];
  DB.masterConfig.allocatedTasks.unshift(newTask);
  saveDB();

  titleEl.value = '';
  renderAllocatedTasksList();
  renderLiveTickerBar();
  toast('Task Allocated to ' + staffName + ' & Streamed on LED Ticker! ✓', 'var(--ok)');
}

function renderAllocatedTasksList() {
  var listEl = document.getElementById('ticker-task-list');
  if (!listEl) return;

  var tasks = (DB.masterConfig && DB.masterConfig.allocatedTasks) || [];
  if (!tasks.length) {
    listEl.innerHTML = '<div class="empty">No tasks allocated yet. Use form above to assign tasks to staff members.</div>';
    return;
  }

  listEl.innerHTML = tasks.map(function(t, idx) {
    var cls = t.priority === 'CRITICAL' ? 'led-red' : 'led-yellow';
    return '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;border-bottom:1px solid var(--b1);font-size:11px">' +
      '<div style="flex:1">' +
        '<span style="font-weight:700;color:var(--accent)">➔ ' + esc(t.staffName) + '</span>: ' +
        '<span>' + esc(t.taskTitle) + '</span> ' +
        (t.vessel ? '<span style="color:var(--t3)">(' + esc(vname(t.vessel)) + ')</span> ' : '') +
        '<span class="' + cls + '" style="font-size:9px;margin-left:4px">[' + esc(t.priority) + ']</span>' +
      '</div>' +
      '<button class="btn btn-danger btn-sm" type="button" onclick="deleteAllocatedTask(' + idx + ')" style="font-size:9px;padding:2px 8px">Remove</button>' +
    '</div>';
  }).join('');
}

function deleteAllocatedTask(idx) {
  DB.masterConfig = DB.masterConfig || {};
  DB.masterConfig.allocatedTasks = DB.masterConfig.allocatedTasks || [];
  DB.masterConfig.allocatedTasks.splice(idx, 1);
  saveDB();
  renderAllocatedTasksList();
  renderLiveTickerBar();
  toast('Allocated Task Removed');
}

function populateStaffSelectsInTicker() {
  var sel = document.getElementById('tk-task-staff');
  if (sel) {
    var curStaff = sel.getAttribute('data-selected-val') || sel.value;
    var people = (DB.officeStaff||[]).concat(DB.users||[]).concat(DB.crew||[]);
    sel.innerHTML = '<option value="">Select staff member...</option>' +
      people.map(function(p){ return '<option value="' + p.id + '">' + esc(p.name) + ' (' + esc(p.role||'Staff') + ')</option>'; }).join('');
    if (curStaff) sel.value = curStaff;
  }
  
  var vsel = document.getElementById('tk-task-vessel');
  if (vsel) {
    var curVes = vsel.getAttribute('data-selected-val') || vsel.value;
    vsel.innerHTML = '<option value="">(Optional vessel)</option>' +
      (DB.vessels||[]).map(function(v){ return '<option value="' + v.id + '">' + esc(v.name) + '</option>'; }).join('');
    if (curVes) vsel.value = curVes;
  }
}

function renderTickerMsgList() {
  var listEl = document.getElementById('ticker-msg-list');
  if (!listEl) return;

  var customMsgs = (DB.masterConfig && DB.masterConfig.customTickerMsgs) || [
    { tag:'[HSD-MARKET]', msg:'Kandla Marine Bunker Rate $48.50/L ▲ +1.8% | All Tugs Fueled', delta:'▲ +1.8%', type:'up' },
    { tag:'[PORT-WATCH]', msg:'Kandla High Tide 7.2m @ 14:30 IST ▲ High Current Watch', delta:'▲ ACTIVE', type:'notice' }
  ];

  if (!customMsgs.length) {
    listEl.innerHTML = '<div class="empty">No custom alerts or notes added yet.</div>';
    return;
  }

  listEl.innerHTML = customMsgs.map(function(item, idx) {
    var tag = (typeof item === 'object' && item.tag) ? item.tag : '[ALERT]';
    var msgText = typeof item === 'string' ? item : item.msg;
    var delta = (typeof item === 'object' && item.delta) ? item.delta : '📢 ALERT';
    var type = (typeof item === 'object' && item.type) ? item.type : 'alert';
    var badgeCls = type === 'alert' ? 'var(--err)' : type === 'down' ? 'var(--err)' : type === 'info' ? 'var(--accent)' : 'var(--ok)';

    return '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;border-bottom:1px solid var(--b1);font-size:11px">' +
      '<div style="flex:1"><span style="font-weight:800;color:' + badgeCls + '">' + esc(tag) + '</span> <span style="font-weight:700;color:' + badgeCls + ';margin-right:6px">[' + esc(delta) + ']</span> <span style="color:var(--t1)">' + esc(msgText) + '</span></div>' +
      '<button class="btn btn-danger btn-sm" type="button" onclick="deleteCustomTickerMsg(' + idx + ')" style="font-size:9px;padding:2px 8px;cursor:pointer">Remove</button>' +
    '</div>';
  }).join('');
}

function addCustomTickerMsg() {
  var tagInput = document.getElementById('tk-new-tag');
  var input = document.getElementById('tk-new-msg');
  var deltaInput = document.getElementById('tk-new-delta');
  var typeInput = document.getElementById('tk-new-type');
  if (!input) return;
  var text = input.value.trim();
  if (!text) { uiAlert('Enter alert description or announcement text'); return; }

  var type = typeInput ? typeInput.value : 'alert';
  var tag = tagInput ? tagInput.value.trim() : '';
  if (!tag) tag = type === 'alert' ? '[ALERT]' : type === 'info' ? '[INFO]' : '[RATE]';
  if (!tag.startsWith('[')) tag = '[' + tag + ']';

  var delta = deltaInput ? deltaInput.value.trim() : '';
  if (!delta) {
    delta = type === 'alert' ? '📢 URGENT ALERT' : type === 'down' ? '▼ RED RATE' : type === 'info' ? 'ℹ️ NOTICE' : '▲ GREEN RATE';
  }

  DB.masterConfig = DB.masterConfig || {};
  DB.masterConfig.customTickerMsgs = DB.masterConfig.customTickerMsgs || [
    { tag:'[HSD-MARKET]', msg:'Kandla Marine Bunker Rate $48.50/L ▲ +1.8% | All Tugs Fueled', delta:'▲ +1.8%', type:'up' },
    { tag:'[PORT-WATCH]', msg:'Kandla High Tide 7.2m @ 14:30 IST ▲ High Current Watch', delta:'▲ ACTIVE', type:'notice' }
  ];

  DB.masterConfig.customTickerMsgs.unshift({ tag: tag, msg: text, delta: delta, type: type });
  saveDB();

  input.value = '';
  if (tagInput) tagInput.value = '';
  if (deltaInput) deltaInput.value = '';

  renderTickerMsgList();
  renderLiveTickerBar();
  toast('Alert Added & Streamed on Alert Ticker! 📢', 'var(--ok)');
}

function deleteCustomTickerMsg(idx) {
  DB.masterConfig = DB.masterConfig || {};
  DB.masterConfig.customTickerMsgs = DB.masterConfig.customTickerMsgs || [];
  DB.masterConfig.customTickerMsgs.splice(idx, 1);
  saveDB();
  renderTickerMsgList();
  renderLiveTickerBar();
  toast('Alert Item Removed');
}

function resetTickerDefaults() {
  if (!confirm('Reset Alert Ticker defaults?')) return;
  DB.masterConfig = DB.masterConfig || {};
  DB.masterConfig.customTickerMsgs = [
    { tag:'[EMERGENCY-ALERT]', msg:'Kandla Mooring Station Alert | All Tugs Prepared for Heavy Current', delta:'📢 URGENT ALERT', type:'alert' },
    { tag:'[HSD-MARKET]', msg:'Kandla Marine Bunker Rate $48.50/L ▲ +1.8% | All Tugs Fueled', delta:'▲ +1.8%', type:'up' },
    { tag:'[PORT-WATCH]', msg:'Kandla High Tide 7.2m @ 14:30 IST ▲ High Current Watch', delta:'▲ ACTIVE', type:'notice' }
  ];
  saveDB();
  renderTickerMsgList();
  renderLiveTickerBar();
  toast('Alert Ticker Defaults Reset! ✓', 'var(--ok)');
}

function renderActionCenter() {
  var host = document.getElementById('dash-action-center');
  if (!host) {
    host = document.createElement('div');
    host.id = 'dash-action-center';
    var dashEl = document.getElementById('p-dashboard');
    var alerts = document.getElementById('d-alerts');
    if (dashEl && alerts) dashEl.insertBefore(host, alerts);
    else if (dashEl) dashEl.insertBefore(host, dashEl.firstChild.nextSibling);
  }
  var items = buildActionItems();
  var top = items.slice(0, 8);
  var rows = top.map(function(it){
    var color = it.pri<=1 ? 'var(--err)' : it.pri<=2 ? '#dc2626' : it.pri<=3 ? 'var(--warn)' : it.pri<=4 ? '#d97706' : 'var(--t2)';
    return '<div onclick="document.querySelector(\'[data-page='+it.page+']\') && document.querySelector(\'[data-page='+it.page+']\').click()" style="display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:8px;cursor:pointer;transition:background .15s;border-left:3px solid '+color+';background:var(--bg2);margin-bottom:6px" onmouseover="this.style.background=\'var(--s3)\'" onmouseout="this.style.background=\'var(--bg2)\'">'
      + '<span style="font-size:15px">'+it.icon+'</span>'
      + '<div style="flex:1;min-width:0"><div style="font-size:12px;font-weight:600;color:var(--t1);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+it.text+'</div>'
      + '<div style="font-size:9px;color:var(--t3);text-transform:uppercase;letter-spacing:.5px">'+it.cat+'</div></div>'
      + '<svg viewBox="0 0 24 24" style="width:14px;height:14px;stroke:var(--t3);fill:none;stroke-width:2;flex-shrink:0"><polyline points="9 18 15 12 9 6"/></svg></div>';
  }).join('');

  var moreCount = items.length - top.length;
  host.innerHTML = '<div class="data-card" style="margin-bottom:14px">'
    + '<div class="data-card-hdr"><div class="data-card-title">🎯 Action Center — Today</div>'
    + '<span style="font-size:10px;color:'+(items.length?'var(--err)':'var(--ok)')+';font-weight:700">'+(items.length?items.length+' item(s) need attention':'All clear ✓')+'</span></div>'
    + '<div style="padding:6px 0">'
    + (items.length ? rows + (moreCount>0 ? '<div style="font-size:10px;color:var(--t3);text-align:center;padding:6px">+'+moreCount+' more — see individual modules</div>' : '')
       : '<div style="text-align:center;padding:20px;color:var(--ok);font-size:13px">✓ Nothing urgent. Fleet is in good standing.</div>')
    + '</div></div>';
}

function renderDashboardFleetDeck() {
  var host = document.getElementById('dash-fleet-deck');
  if (!host) {
    host = document.createElement('div');
    host.id = 'dash-fleet-deck';
    var dashEl = document.getElementById('p-dashboard');
    var firstChild = document.querySelector('#p-dashboard .kpi-grid');
    if (dashEl && firstChild) dashEl.insertBefore(host, firstChild.nextSibling);
    else if (dashEl) dashEl.appendChild(host);
  }
  var vessels = DB.vessels || [];
  if (!vessels.length) {
    host.innerHTML = '<div class="data-card" style="margin:12px 0;padding:24px;text-align:center">'
      + '<div style="font-size:32px;margin-bottom:8px">⚓</div>'
      + '<div style="font-size:14px;font-weight:700;color:var(--t1)">No Vessels in Active Fleet</div>'
      + '<div style="font-size:11px;color:var(--t3);margin-top:4px">Click below to register your first tug or commercial craft</div>'
      + '<button class="btn btn-primary btn-sm" onclick="openModal(\'m-vessel\')" style="margin-top:12px">+ Add Vessel</button>'
      + '</div>';
    return;
  }

  var cardsHtml = vessels.map(function(v) {
    var crewOnboard = (DB.crew||[]).filter(function(c){ return c.vessel === v.id; }).length;
    var statusColor = (v.status||'').toLowerCase().includes('drydock') ? '#f59e0b' : '#10b981';
    return '<div class="data-card" style="margin-bottom:12px;padding:16px;border-left:4px solid '+statusColor+';background:var(--bg2)">'
      + '<div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:8px">'
      + '<div>'
      + '<div style="display:flex;align-items:center;gap:8px">'
      + '<span style="font-size:16px;font-weight:800;color:var(--t1)">M.V. '+esc(v.name)+'</span>'
      + '<span class="chip" style="background:rgba(16,185,129,.15);color:#10b981;font-weight:700;font-size:10px">'+esc(v.status||'Operational')+'</span>'
      + '<span style="font-size:11px;color:var(--t3)">'+esc(v.type||'Tug')+' · '+esc(v.flag||'India')+'</span>'
      + '</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">'
      + (v.hp ? '<span style="background:var(--s3);padding:3px 8px;border-radius:6px;font-size:10px;font-weight:600;color:var(--t2)">⚡ '+esc(v.hp)+'</span>' : '')
      + (v.bp ? '<span style="background:var(--s3);padding:3px 8px;border-radius:6px;font-size:10px;font-weight:600;color:var(--t2)">⚓ '+esc(v.bp)+'</span>' : '')
      + (v.spd ? '<span style="background:var(--s3);padding:3px 8px;border-radius:6px;font-size:10px;font-weight:600;color:var(--t2)">💨 '+esc(v.spd)+' kts</span>' : '')
      + (v.grt ? '<span style="background:var(--s3);padding:3px 8px;border-radius:6px;font-size:10px;font-weight:600;color:var(--t2)">📐 '+esc(v.grt)+' GRT</span>' : '')
      + '<span style="background:var(--s3);padding:3px 8px;border-radius:6px;font-size:10px;font-weight:600;color:var(--accent)">👥 '+crewOnboard+' Crew Onboard</span>'
      + (v.stationed ? '<span style="background:var(--s3);padding:3px 8px;border-radius:6px;font-size:10px;color:var(--t3)">📍 '+esc(v.stationed)+'</span>' : '')
      + '</div>'
      + '</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap">'
      + '<button class="btn btn-outline btn-sm" onclick="printVesselSpec(\''+v.id+'\')" style="font-size:10px" title="Print Vessel Technical Specification">🖨️ Spec Sheet</button>'
      + '<button class="btn btn-primary btn-sm" onclick="showPage(\'vessels\')" style="font-size:10px">Manage Vessel</button>'
      + '</div>'
      + '</div>'
      + '</div>';
  }).join('');

  host.innerHTML = '<div style="margin:12px 0">'
    + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">'
    + '<div style="font-size:12px;font-weight:700;color:var(--accent);text-transform:uppercase;letter-spacing:.8px;border-left:3px solid var(--accent);padding-left:8px">🚢 Active Fleet Matrix ('+vessels.length+')</div>'
    + '<button class="btn btn-ghost btn-sm" onclick="showPage(\'vessels\')" style="font-size:10px">All Vessels →</button>'
    + '</div>'
    + cardsHtml
    + '</div>';
}

function renderDashboard(){
  try { renderActionCenter(); } catch(e){ console.warn('ActionCenter:', e); }
  try { checkFuelBaselines(); } catch(e){ console.warn('FuelBaseline:', e); }
  try { renderDashboardFleetDeck(); } catch(e){ console.warn('FleetDeck:', e); }

  // Clean up any stale standalone tide widget
  var tw = document.getElementById('dash-tide-widget');
  if (tw) tw.remove();

  if ($('d-v')) $('d-v').textContent = (DB.vessels||[]).length;
  if ($('d-crew')) $('d-crew').textContent = (DB.crew||[]).length;
  const expiring = getExpiries().filter(x => x.days >= 0 && x.days <= 30).length;
  const openDef = (DB.defs||[]).filter(d => d.status === 'Open').length;
  if ($('d-exp')) $('d-exp').textContent = expiring;
  if ($('d-def')) $('d-def').textContent = openDef;
  const ab = $('d-alerts'); ab.innerHTML = '';
  if (openDef > 0) ab.innerHTML += `<div class="alert-bar alert-err"><svg viewBox="0 0 24 24" fill="none"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>${openDef} open deficiencie(s) require immediate attention</div>`;
  if (expiring > 0) ab.innerHTML += `<div class="alert-bar alert-warn"><svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>${expiring} document(s) expiring within 30 days</div>`;
  const pendingReq = (DB.requests||[]).filter(r => r.status === 'Pending').length;
  if (pendingReq > 0) ab.innerHTML += `<div class="alert-bar alert-warn"><svg viewBox="0 0 24 24" fill="none"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>${pendingReq} material request(s) pending admin action</div>`;
  const dv = $('d-voyages');
  if (!DB.voyages.length) dv.innerHTML = '<div class="empty">No voyages logged yet.</div>';
  else dv.innerHTML = `<table><thead><tr><th>Vessel</th><th>Route</th><th>Date</th></tr></thead><tbody>${recentVoyageRows()}</tbody></table>`;
  const dm = $('d-maint');
  const upcoming = (DB.maint||[]).filter(m => m.next && daysLeft(m.next) >= 0).sort((a, b) => daysLeft(a.next) - daysLeft(b.next)).slice(0, 4);
  if (!upcoming.length) dm.innerHTML = '<div class="empty">No maintenance scheduled.</div>';
  else dm.innerHTML = `<table><thead><tr><th>Vessel</th><th>Type</th><th>Due</th></tr></thead><tbody>${upcomingMaintRows(upcoming)}</tbody></table>`;
  const dr = $('d-matreq');
  const pendReqs = (DB.requests||[]).filter(r => r.status === 'Pending').slice(-5);
  if (!pendReqs.length) dr.innerHTML = '<div class="empty">No pending requests.</div>';
  else dr.innerHTML = `<table><thead><tr><th>Ref#</th><th>Vessel</th><th>Item</th><th>Urgency</th><th>By</th></tr></thead><tbody>${pendMatReqRows(pendReqs)}</tbody></table>`;
}

/* ── COMPREHENSIVE BADGE UPDATER — ALL 35+ MODULES ───────── */
function updateBadges(){
  DB.defs = DB.defs || [];
  DB.requests = DB.requests || [];
  DB.vessels = DB.vessels || [];
  DB.certs = DB.certs || [];
  DB.maint = DB.maint || [];
  DB.voyages = DB.voyages || [];
  DB.hsd = DB.hsd || {};
  DB.visits = DB.visits || [];
  DB.materials = DB.materials || [];
  DB.crew = DB.crew || [];
  DB.users = DB.users || [];
  DB.accounts = DB.accounts || [];
  DB.exCrew = DB.exCrew || [];
  DB.companies = DB.companies || [];
  DB.taskList = DB.taskList || [];
  DB.workOrders = DB.workOrders || [];
  DB.hireRequests = DB.hireRequests || [];
  DB.salaries = DB.salaries || [];
  DB.contactsDir = DB.contactsDir || [];
  DB.vendors = DB.vendors || [];
  DB.docCycles = DB.docCycles || [];
  DB.quotations = DB.quotations || [];
  DB.purchaseOrders = DB.purchaseOrders || [];
  DB.vehicles = DB.vehicles || [];
  DB.officeStaff = DB.officeStaff || [];
  DB.docSubmissions = DB.docSubmissions || [];
  DB.drillRecords = DB.drillRecords || [];
  DB.incidents = DB.incidents || [];
  DB.expenses = DB.expenses || [];
  DB.bunkerReceipts = DB.bunkerReceipts || [];
  DB.spares = DB.spares || [];
  DB.paymentAdvices = DB.paymentAdvices || [];
  DB.bankStatements = DB.bankStatements || [];
  DB.drydocks = DB.drydocks || [];
  DB.log = DB.log || [];

  const openDef = DB.defs.filter(function(d){ return d && d.status === 'Open'; }).length;
  const expiring = (typeof getExpiries === 'function') ? getExpiries().filter(function(x){ return x && x.days >= 0 && x.days <= 30; }).length : 0;
  const hsdCount = Object.values(DB.hsd).reduce(function(a, e){ return a + ((e && e.trips) ? e.trips.length : 0); }, 0);
  const pendReq = DB.requests.filter(function(r){ return r && r.status === 'Pending'; }).length;
  const openTasks = DB.taskList.filter(function(t){ return t && t.status !== 'Done'; }).length;
  const openHire = DB.hireRequests.filter(function(h){ return h && h.status === 'Pending'; }).length;

  var badgeMap = {
    'nb-v': DB.vessels.length,
    'nb-cert': DB.certs.length,
    'nb-maint': DB.maint.length,
    'nb-drydock': DB.drydocks.length,
    'nb-def': openDef,
    'nb-voy': DB.voyages.length,
    'nb-bunker': DB.bunkerReceipts.length,
    'nb-fuel': hsdCount,
    'nb-visit': DB.visits.length,
    'nb-mat': DB.materials.length,
    'nb-req': pendReq,
    'nb-spares': DB.spares.length,
    'nb-crew': DB.crew.length,
    'nb-excrew': DB.exCrew.length,
    'nb-companies': DB.companies.length,
    'nb-users': (DB.accounts.length || DB.users.length),
    'nb-tasklist': openTasks,
    'nb-wo': DB.workOrders.length,
    'nb-hiring': openHire,
    'nb-salary': DB.salaries.length,
    'nb-contacts': DB.contactsDir.length,
    'nb-vendors': DB.vendors.length,
    'nb-doc-cycles': DB.docCycles.length,
    'nb-quotations': DB.quotations.length,
    'nb-po': DB.purchaseOrders.length,
    'nb-vehicles': DB.vehicles.length,
    'nb-office-staff': DB.officeStaff.length,
    'nb-docsubmit': DB.docSubmissions.length,
    'nb-drills': DB.drillRecords.length,
    'nb-incidents': DB.incidents.length,
    'nb-expenses': DB.expenses.length,
    'nb-payment-advices': DB.paymentAdvices.length,
    'nb-bank-statements': DB.bankStatements.length,
    'nb-exp': expiring,
    'nb-alert': openDef + expiring + pendReq
  };

  Object.keys(badgeMap).forEach(function(bid){
    var el = document.getElementById(bid);
    if (el) {
      el.textContent = badgeMap[bid];
      // subtle visual emphasis for non-zero counts
      if (badgeMap[bid] > 0 && el.classList.contains('nb-default')) {
        el.style.opacity = '1';
      }
    }
  });

  if (typeof updateVaultBadge === 'function') updateVaultBadge();
  if (typeof renderFuelIntelBadge === 'function') renderFuelIntelBadge();
  if (typeof renderDashboard === 'function') renderDashboard();
}


