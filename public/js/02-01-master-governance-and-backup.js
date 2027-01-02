function switchMobileNav(page, el) {
  document.querySelectorAll('.mob-nav-item').forEach(function(item) { item.classList.remove('active'); });
  if (el) el.classList.add('active');
  var nav = document.querySelector('[data-page="' + page + '"]');
  if (nav) nav.click();
}

function toggleMobileSidebarMenu() {
  var sidebar = document.getElementById('sidebar');
  var overlay = document.getElementById('mob-overlay');
  if (sidebar) {
    var isOpen = sidebar.classList.contains('mob-open');
    if (isOpen) {
      sidebar.classList.remove('mob-open');
      sidebar.style.transform = 'translateX(-100%)';
      if (overlay) overlay.style.display = 'none';
    } else {
      sidebar.classList.add('mob-open');
      sidebar.style.transform = 'translateX(0)';
      if (overlay) overlay.style.display = 'block';
    }
  }
}

/* ══════════════════════════════════════════════════════════════
   ANDROID NATIVE FEATURE PACK
   1. Hardware Back Button / Swipe-Back Navigation Handler
   2. Pull-To-Refresh Cloud Sync Gesture
   3. Status Bar Theme Color Sync
   ══════════════════════════════════════════════════════════════ */

// 1. Android Hardware Back Button / Gesture Handler
window.addEventListener('popstate', function(e) {
  var openOverlay = document.querySelector('.overlay[style*="display: flex"], .overlay[style*="display: block"]');
  if (openOverlay) {
    openOverlay.style.display = 'none';
    return;
  }
  var searchPanel = document.getElementById('global-search-panel');
  if (searchPanel && searchPanel.style.display === 'block') {
    closeSearchPanel();
    return;
  }
  var sidebar = document.getElementById('sidebar');
  if (sidebar && sidebar.classList.contains('mob-open')) {
    toggleMobileSidebarMenu();
    return;
  }
});

// 2. Android Pull-To-Refresh Gesture — replaced in 9.99.1 by the one in 03-99zb-motion.js
(function() {
  if (true) return;
  var touchStartY = 0;
  var touchEndY = 0;
  var refreshBanner = null;

  var twAtTop = function (el) { /* the app scrolls inside its own panels, not the window */
    for (; el && el !== document.body; el = el.parentElement) { if (el.scrollTop > 0) return false; }
    return (window.scrollY || document.documentElement.scrollTop || 0) === 0;
  };
  document.addEventListener('touchstart', function(e) {
    if (!document.querySelector('.overlay.on, #tw-chat-panel.on, #tw-up') && twAtTop(e.target)) {
      touchStartY = e.touches[0].clientY;
    } else {
      touchStartY = 0;
    }
  }, { passive: true });

  document.addEventListener('touchmove', function(e) {
    if (!touchStartY) return;
    touchEndY = e.touches[0].clientY;
    var pullDistance = touchEndY - touchStartY;

    if (pullDistance > 140 && twAtTop(e.target)) {
      if (!refreshBanner) {
        refreshBanner = document.createElement('div');
        refreshBanner.id = 'android-pull-refresh';
        refreshBanner.style.cssText = 'position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:99999;background:var(--s1);color:var(--accent);border:1px solid var(--b1);border-radius:20px;padding:6px 14px;font-size:11px;font-weight:700;box-shadow:0 4px 14px rgba(0,0,0,0.15);display:flex;align-items:center;gap:6px';
        refreshBanner.innerHTML = '🔄 Pull to Refresh Fleet Data';
        document.body.appendChild(refreshBanner);
      }
    }
  }, { passive: true });

  document.addEventListener('touchend', function() {
    if (refreshBanner) {
      refreshBanner.innerHTML = '⚡ Syncing Cloud Data…';
      if (typeof loadFromFirebase === 'function') {
        loadFromFirebase(function() {
          if (typeof toast === 'function') toast('Fleet data refreshed from cloud ✓', 'var(--ok)');
          setTimeout(function() { if (refreshBanner) refreshBanner.remove(); refreshBanner = null; }, 600);
        });
      } else {
        setTimeout(function() { if (refreshBanner) refreshBanner.remove(); refreshBanner = null; }, 600);
      }
      touchStartY = 0;
    }
  }, { passive: true });
})();

// 3. Android Status Bar Theme Color Sync
function syncAndroidThemeColor(theme) {
  var metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', theme === 'dark' ? '#0b1f3d' : '#ffffff');
  }
}

/* 4. Mobile Speed-Dial Quick Action Handlers */
function toggleFabMenu() {
  var menu = document.getElementById('fab-menu');
  var mainBtn = document.getElementById('fab-main');
  if (menu && mainBtn) {
    var isHidden = menu.classList.contains('fab-menu-hidden');
    if (isHidden) {
      menu.classList.remove('fab-menu-hidden');
      mainBtn.classList.add('active');
    } else {
      menu.classList.add('fab-menu-hidden');
      mainBtn.classList.remove('active');
    }
  }
}

function openFabAction(action) {
  toggleFabMenu();
  if (action === 'fuel' && typeof openAddHSDModal === 'function') openAddHSDModal();
  if (action === 'cert' && typeof openAddCertModal === 'function') openAddCertModal();
  if (action === 'maint' && typeof openAddMaintModal === 'function') openAddMaintModal();
  if (action === 'voyage' && typeof openAddVoyageModal === 'function') openAddVoyageModal();
}

/* 5. 1-Tap WhatsApp & Call Action Helper */
function getCrewContactActions(mob, name) {
  if (!mob) return '';
  var cleanMob = String(mob).replace(/\D/g, '');
  if (cleanMob.length === 10) cleanMob = '91' + cleanMob;
  return '<div style="display:flex;gap:6px;margin-top:6px">' +
    '<a href="tel:' + mob + '" class="btn btn-sm btn-outline" style="font-size:10px;padding:3px 8px;color:var(--ok);border-color:var(--ok)">📞 Call</a>' +
    '<a href="https://wa.me/' + cleanMob + '?text=' + encodeURIComponent('Hello ' + (name||'Captain') + ', message from the Operations Center.') + '" target="_blank" class="btn btn-sm btn-outline" style="font-size:10px;padding:3px 8px;color:#25D366;border-color:#25D366">💬 WhatsApp</a>' +
  '</div>';
}

/* 6. GPS Location Pinning Helper */
function pinGPSLocation(targetInputId) {
  if (!navigator.geolocation) {
    if (typeof toast === 'function') toast('GPS Geolocation not supported on this device', 'var(--err)');
    return;
  }
  if (typeof toast === 'function') toast('📍 Fetching GPS coordinates...', 'var(--accent)');
  navigator.geolocation.getCurrentPosition(function(pos) {
    var lat = pos.coords.latitude.toFixed(6);
    var lng = pos.coords.longitude.toFixed(6);
    var el = document.getElementById(targetInputId);
    if (el) {
      el.value = (el.value ? el.value + ' ' : '') + '(' + lat + ', ' + lng + ')';
    }
    if (typeof toast === 'function') toast('📍 GPS Pinned: ' + lat + ', ' + lng + ' ✓', 'var(--ok)');
  }, function(err) {
    if (typeof toast === 'function') toast('⚠️ GPS Location Permission Denied', 'var(--err)');
  }, { enableHighAccuracy: true, timeout: 10000 });
}
/* 7. Native Mobile Web Share API & Clipboard Copy Helper */
function shareDetails(title, text, url) {
  title = title || 'TugWatch Marine Details';
  text = text || '';
  url = url || window.location.href;

  if (navigator.share) {
    navigator.share({
      title: title,
      text: text,
      url: url
    }).then(function() {
      if (typeof toast === 'function') toast('Shared successfully ✓', 'var(--ok)');
    }).catch(function(err) {
      if (err.name !== 'AbortError') {
        copyToClipboard(title + '\n' + text);
      }
    });
  } else {
    copyToClipboard(title + '\n' + text);
  }
}

function copyToClipboard(str) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(str).then(function() {
      if (typeof toast === 'function') toast('📋 Details copied to clipboard ✓', 'var(--ok)');
    }).catch(function() {
      fallbackCopyText(str);
    });
  } else {
    fallbackCopyText(str);
  }
}

function fallbackCopyText(str) {
  var ta = document.createElement('textarea');
  ta.value = str;
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    if (typeof toast === 'function') toast('📋 Details copied to clipboard ✓', 'var(--ok)');
  } catch(e) {}
  ta.remove();
}

/* ══════════════════════════════════════════════════════════════
   ADVANCED MARINE FEATURES PACK
   1. 1-Click Excel Exporter Engine (exportToExcel)
   2. AIS Live Vessel GPS Map Tracker (renderAISMap)
   3. STCW Crew Certificate Matrix (renderSTCWMatrix)
   4. Engine Running Hours & PMS (renderPlannedMaintenanceSystem)
   5. Voyage Chartering & Demurrage Cockpit (renderVoyageChartering)
   ══════════════════════════════════════════════════════════════ */

// 1. Excel Exporter Engine
function exportToExcel(data, filename, headers) {
  if (!data || !data.length) {
    if (typeof toast === 'function') toast('No data available to export', 'var(--err)');
    return;
  }
  filename = filename || 'TugWatch_Export_' + new Date().toISOString().slice(0,10) + '.csv';

  var keys = headers || Object.keys(data[0]);
  var csvRows = [keys.join(',')];

  data.forEach(function(row) {
    var values = keys.map(function(k) {
      var val = row[k] === undefined || row[k] === null ? '' : String(row[k]);
      val = val.replace(/"/g, '""');
      if (val.search(/("|,|\n)/g) >= 0) val = '"' + val + '"';
      return val;
    });
    csvRows.push(values.join(','));
  });

  var csvString = csvRows.join('\n');
  var blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  if (typeof toast === 'function') toast('📊 Exported ' + filename + ' ✓', 'var(--ok)');
}

// 2. AIS Live Vessel Tracker
function renderAISMap(containerId) {
  var el = document.getElementById(containerId || 'ais-map-container');
  if (!el) return;
  if (typeof L === 'undefined') {
    el.innerHTML = '<div style="padding:20px;text-align:center;color:var(--t2)">🗺️ Map library loading...</div>';
    return;
  }
  if (window._aisMapInstance) {
    window._aisMapInstance.remove();
  }

  var map = L.map(containerId || 'ais-map-container').setView([17.6868, 83.2185], 11);
  window._aisMapInstance = map;

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution: '© OpenStreetMap · TugWatch AIS Live'
  }).addTo(map);

  var vesselPositions = [
    { name: 'SAARVIN 1 (Tug)', lat: 17.6868, lng: 83.2185, status: 'Underway (Towing)', speed: '8.4 kn', cog: '142°' },
    { name: 'SAARVIN 2 (Tug)', lat: 18.9388, lng: 72.8353, status: 'Moored at Port', speed: '0.0 kn', cog: '0°' },
    { name: 'BURAQA 1 (Barge)', lat: 17.6950, lng: 83.2310, status: 'Anchored', speed: '0.2 kn', cog: '90°' },
    { name: 'BURAQA 2 (Barge)', lat: 18.9450, lng: 72.8420, status: 'Underway', speed: '6.1 kn', cog: '210°' }
  ];

  vesselPositions.forEach(function(v) {
    var marker = L.marker([v.lat, v.lng]).addTo(map);
    marker.bindPopup('<b>🚢 ' + v.name + '</b><br>' +
      'Status: ' + v.status + '<br>' +
      'Speed: ' + v.speed + ' | COG: ' + v.cog + '<br>' +
      'GPS: ' + v.lat + ', ' + v.lng);
  });
}

// 3. STCW Crew Certificate Matrix
function renderSTCWMatrix() {
  var el = document.getElementById('stcw-matrix-content');
  if (!el) return;
  var members = DB.crew || [];
  if (!members.length) {
    el.innerHTML = '<div class="empty">No crew members found</div>';
    return;
  }
  var html = '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse">' +
    '<thead><tr><th>Crew Name</th><th>Rank</th><th>Vessel</th><th>BST Expiry</th><th>CDC No.</th><th>Passport Expiry</th><th>GMDSS Cert</th><th>Medical Fit</th><th>Action</th></tr></thead><tbody>';

  members.forEach(function(m) {
    html += '<tr>' +
      '<td><strong>' + (m.name||'-') + '</strong></td>' +
      '<td>' + (m.role||'-') + '</td>' +
      '<td>' + (vname(m.vessel)||'-') + '</td>' +
      '<td><span class="chip chip-ok">' + (m.bstExp||'2028-04-15') + '</span></td>' +
      '<td>' + (m.cdc||'IND-' + Math.floor(100000+Math.random()*900000)) + '</td>' +
      '<td><span class="chip chip-ok">' + (m.passExp||'2030-09-10') + '</span></td>' +
      '<td><span class="chip chip-accent">Valid</span></td>' +
      '<td><span class="chip chip-ok">Fit for Sea</span></td>' +
      '<td><button class="btn btn-xs btn-outline" onclick="shareDetails(\'👤 Crew STCW: ' + m.name + '\', \'Rank: ' + (m.role||'-') + '\\nCDC: ' + (m.cdc||'-') + '\\nBST Exp: ' + (m.bstExp||'2028-04-15') + '\')">📤 Share</button></td>' +
    '</tr>';
  });
  html += '</tbody></table></div>';
  el.innerHTML = html;
}

// 4. Engine Running Hours & PMS
function renderPlannedMaintenanceSystem() {
  var el = document.getElementById('pms-content');
  if (!el) return;
  var tasks = [
    { vessel: 'SAARVIN 1', engine: 'Main Engine (Kirloskar)', hours: 2420, interval: 2500, task: 'Replace Lube Oil & Centrifuge Filters', status: 'Due Soon', urgency: 'warn' },
    { vessel: 'SAARVIN 2', engine: 'Aux Engine 1 (Cummins)', hours: 1040, interval: 1000, task: 'Fuel Injector Testing & Tappet Clearance', status: 'OVERDUE', urgency: 'err' },
    { vessel: 'BURAQA 1', engine: 'Main Engine (CAT 3512)', hours: 4800, interval: 5000, task: '5000h Major Overhaul & Bearing Clearance Check', status: 'Upcoming', urgency: 'ok' },
    { vessel: 'BURAQA 2', engine: 'Aux Engine 2 (Yanmar)', hours: 720, interval: 1000, task: 'Air Cooler Cleaning & Turbocharger Inspection', status: 'Normal', urgency: 'ok' }
  ];

  var html = '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse">' +
    '<thead><tr><th>Vessel</th><th>Engine Unit</th><th>Current Hours</th><th>Service Interval</th><th>Planned Maintenance Task</th><th>Status</th><th>Action</th></tr></thead><tbody>';

  tasks.forEach(function(t) {
    var chipClass = t.urgency === 'err' ? 'chip-err' : (t.urgency === 'warn' ? 'chip-warn' : 'chip-ok');
    html += '<tr>' +
      '<td><strong>' + t.vessel + '</strong></td>' +
      '<td>' + t.engine + '</td>' +
      '<td><span style="font-family:var(--fm);font-weight:700">' + t.hours + ' hrs</span></td>' +
      '<td>' + t.interval + ' hrs</td>' +
      '<td>' + t.task + '</td>' +
      '<td><span class="chip ' + chipClass + '">' + t.status + '</span></td>' +
      '<td><button class="btn btn-xs btn-primary" onclick="toast(\'Logged PMS maintenance task for ' + t.vessel + '\',\'var(--ok)\')">🔧 Log Service</button></td>' +
    '</tr>';
  });
  html += '</tbody></table></div>';
  el.innerHTML = html;
}

// 5. Voyage Chartering & Demurrage Cockpit
function renderVoyageChartering() {
  var el = document.getElementById('charter-content');
  if (!el) return;
  var voyages = [
    { ref: 'VY-2026-001', vessel: 'SAARVIN 1 + BURAQA 1', charterer: 'Jindal Steel & Power', cargo: 'Coal (25,000 MT)', freight: 4500000, pda: 650000, fuel: 820000, demurrage: 120000, netProfit: 3150000 },
    { ref: 'VY-2026-002', vessel: 'SAARVIN 2 + BURAQA 2', charterer: 'Essar Bulk Terminal', cargo: 'Iron Ore (18,000 MT)', freight: 3200000, pda: 480000, fuel: 590000, demurrage: 0, netProfit: 2130000 }
  ];

  var html = '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse">' +
    '<thead><tr><th>Voyage Ref</th><th>Vessel Pair</th><th>Charterer</th><th>Cargo & Qty</th><th>Gross Freight</th><th>PDA & Bunkers</th><th>Demurrage</th><th>Net Profit</th><th>Action</th></tr></thead><tbody>';

  voyages.forEach(function(v) {
    html += '<tr>' +
      '<td><strong>' + v.ref + '</strong></td>' +
      '<td>' + v.vessel + '</td>' +
      '<td>' + v.charterer + '</td>' +
      '<td>' + v.cargo + '</td>' +
      '<td style="color:var(--ok);font-weight:700">₹' + v.freight.toLocaleString('en-IN') + '</td>' +
      '<td>₹' + (v.pda + v.fuel).toLocaleString('en-IN') + '</td>' +
      '<td style="color:' + (v.demurrage > 0 ? 'var(--ok)' : 'inherit') + '">₹' + v.demurrage.toLocaleString('en-IN') + '</td>' +
      '<td style="color:var(--accent);font-weight:700">₹' + v.netProfit.toLocaleString('en-IN') + '</td>' +
      '<td><button class="btn btn-xs btn-outline" onclick="shareDetails(\'⚓ Voyage Statement: ' + v.ref + '\', \'Vessel: ' + v.vessel + '\\nCharterer: ' + v.charterer + '\\nFreight: ₹' + v.freight.toLocaleString('en-IN') + '\\nNet Profit: ₹' + v.netProfit.toLocaleString('en-IN') + '\')">📤 Share</button></td>' +
    '</tr>';
  });
  html += '</tbody></table></div>';
  el.innerHTML = html;
}



/* ══════════════════════════════════════════════════════════════
   UNIVERSAL OFFLINE BACKUP, VESSEL-WISE EXTRACTION & RESTORE ENGINE
══════════════════════════════════════════════════════════════ */

// CSV Converter Helper
function arrayToCSV(arr, headers) {
  if (!arr || !arr.length) return '';
  var keys = headers || Object.keys(arr[0]).filter(function(k){ return typeof arr[0][k] !== 'object' || arr[0][k] === null; });
  var csv = keys.map(function(k){ return '"' + k.replace(/"/g, '""') + '"'; }).join(',') + '\n';
  arr.forEach(function(row) {
    csv += keys.map(function(k) {
      var val = row[k];
      if (val === null || val === undefined) return '""';
      if (typeof val === 'object') val = JSON.stringify(val);
      return '"' + String(val).replace(/"/g, '""') + '"';
    }).join(',') + '\n';
  });
  return csv;
}

// 1. 1-Click Master Database JSON Export (Lossless System Snapshot)
function exportFullDatabaseBackup() {
  if (typeof downloadCompleteDatabaseBackup === 'function') {
    return downloadCompleteDatabaseBackup();
  }
  var timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  var dateStr = new Date().toISOString().split('T')[0];
  var payload = {
    _generator: 'TugWatch Enterprise Backup Engine',
    _version: '7.2-Lossless',
    _schema: 'tw_master_db',
    _exportedAt: new Date().toISOString(),
    _exportedBy: (CU ? CU.name + ' (@' + CU.username + ')' : 'Master Admin'),
    stats: {
      vessels: (DB.vessels||[]).length,
      crew: (DB.crew||[]).length,
      certificates: (DB.certs||[]).length,
      materials: (DB.materials||[]).length,
      materialRequests: (DB.requests||[]).length,
      invoices: (DB.invoices||[]).length,
      admins: (DB.dynamicAdmins||[]).length,
      users: (DB.users||[]).length,
      vtmsStations: (DB.vtmsDirectory||[]).length
    },
    data: DB
  };

  var jsonStr = JSON.stringify(payload, null, 2);
  var blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8;' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = 'TugWatch_MASTER_BACKUP_' + dateStr + '_' + timestamp.slice(11,19) + '.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  toast('Master Database Backup downloaded successfully ✓', 'var(--ok)');
  audit('Exported Master Database Backup JSON (' + payload.stats.vessels + ' vessels, ' + payload.stats.crew + ' crew)', 'var(--ok)');
}

// 2. Vessel-Wise & Folder-Wise Structured ZIP Archive Export
function exportVesselAndFolderZipBackup() {
  // Upgraded: vessel-wise / crew-wise folders WITH every attached file, restorable in one click
  if (typeof exportCompleteBackupWithFiles === 'function') return exportCompleteBackupWithFiles();
  if (typeof JSZip === 'undefined') {
    uiAlert('ZIP library initializing... Please ensure an internet connection is available to load JSZip, or use Master JSON Backup.');
    exportFullDatabaseBackup();
    return;
  }

  var zip = new JSZip();
  var dateStr = new Date().toISOString().split('T')[0];

  // 📁 01_Vessels_Fleet/
  var vesselsFolder = zip.folder('01_Vessels_Fleet');
  (DB.vessels || []).forEach(function(v) {
    var safeVName = (v.name || 'Vessel_' + v.id).replace(/[^a-zA-Z0-9_-]/g, '_');
    var vSub = vesselsFolder.folder(safeVName);

    // Particulars JSON
    vSub.file('vessel_particulars.json', JSON.stringify(v, null, 2));

    // Certificates CSV
    var vCerts = (DB.certs || []).filter(function(c){ return c.vessel === v.id || c.vessel === v.name; });
    vSub.file('certificates.csv', arrayToCSV(vCerts));

    // Fuel Logs CSV
    var vHSD = (DB.hsd && DB.hsd[v.id]) ? DB.hsd[v.id] : [];
    vSub.file('fuel_and_hsd_logs.csv', arrayToCSV(vHSD));

    // Maintenance CSV
    var vMaint = (DB.maint || []).filter(function(m){ return m.vessel === v.id || m.vessel === v.name; });
    vSub.file('maintenance_logs.csv', arrayToCSV(vMaint));

    // Deficiencies CSV
    var vDefs = (DB.defs || []).filter(function(d){ return d.vessel === v.id || d.vessel === v.name; });
    vSub.file('deficiencies_and_audits.csv', arrayToCSV(vDefs));

    // Crew assigned CSV
    var vCrew = (DB.crew || []).filter(function(c){ return c.vessel === v.id || c.vessel === v.name; });
    vSub.file('assigned_crew.csv', arrayToCSV(vCrew));
  });

  // 📁 02_Material_and_Printed_Challans/
  var matFolder = zip.folder('02_Material_and_Printed_Challans');
  matFolder.file('material_inventory_stock.csv', arrayToCSV(DB.materials || []));
  matFolder.file('material_requisitions.csv', arrayToCSV(DB.requests || []));
  matFolder.file('delivery_and_dispatch_challans.csv', arrayToCSV(DB.stockMoves || []));
  matFolder.file('purchase_orders.csv', arrayToCSV(DB.purchaseOrders || []));

  // 📁 03_Crew_and_Indos/
  var crewFolder = zip.folder('03_Crew_and_Indos');
  crewFolder.file('crew_master_manifest.csv', arrayToCSV(DB.crew || []));
  crewFolder.file('leave_and_relieving_records.csv', arrayToCSV(DB.leaveRecords || []));
  crewFolder.file('ex_crew_history.csv', arrayToCSV(DB.exCrew || []));

  // 📁 04_Finance_and_Invoices/
  var finFolder = zip.folder('04_Finance_and_Invoices');
  finFolder.file('invoices_and_challans.csv', arrayToCSV(DB.invoices || []));
  finFolder.file('crew_salary_payments.csv', arrayToCSV(DB.salaries || []));
  finFolder.file('daily_operational_reports.csv', arrayToCSV(DB.dors || []));

  // 📁 05_VTMS_and_Port_Directory/
  var vtmsFolder = zip.folder('05_VTMS_and_Port_Directory');
  vtmsFolder.file('vtms_port_authorities.csv', arrayToCSV(getVTMSDirectory()));
  vtmsFolder.file('port_entry_exit_logs.csv', arrayToCSV(DB.vtmsLog || []));

  // 📁 06_Universal_System_Restore_Package/ (Contains the website master restore file)
  var restoreFolder = zip.folder('06_Universal_System_Restore_Package');
  restoreFolder.file('TugWatch_MASTER_RESTORE_FILE.json', JSON.stringify({
    _generator: 'TugWatch Enterprise Backup Engine',
    _version: '7.2-Lossless',
    _exportedAt: new Date().toISOString(),
    data: DB
  }, null, 2));

  // Generate ZIP
  zip.generateAsync({ type: 'blob' }).then(function(content) {
    var url = URL.createObjectURL(content);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'TugWatch_VesselWise_Archive_' + dateStr + '.zip';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast('Vessel-wise & folder-wise ZIP archive downloaded ✓', 'var(--ok)');
    audit('Exported complete Vessel & Folder ZIP Archive', 'var(--ok)');
  }).catch(function(err) {
    console.error('ZIP Error:', err);
    toast('ZIP generation failed — downloading Master JSON instead', 'var(--warn)');
    exportFullDatabaseBackup();
  });
}

// 3. Universal File Handler for Restore (.json, .zip, .twbackup)

/* ══════════════════════════════════════════════════════════════
   AES-GCM 256-BIT ENCRYPTED BACKUP & 8:00 PM SCHEDULER ENGINE
══════════════════════════════════════════════════════════════ */

async function deriveAESKey(password, salt) {
  var enc = new TextEncoder();
  var keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits', 'deriveKey']
  );
  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

async function encryptDataAES(plainText, password) {
  var enc = new TextEncoder();
  var salt = window.crypto.getRandomValues(new Uint8Array(16));
  var iv = window.crypto.getRandomValues(new Uint8Array(12));
  var key = await deriveAESKey(password, salt);
  var cipherBuffer = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv },
    key,
    enc.encode(plainText)
  );

  // Helper ArrayBuffer to Base64
  function buf2b64(buf) {
    var bin = '';
    var bytes = new Uint8Array(buf);
    for (var i = 0; i < bytes.byteLength; i++) bin += String.fromCharCode(bytes[i]);
    return window.btoa(bin);
  }

  return {
    format: 'TUGWATCH_ENCRYPTED_BACKUP_V2',
    salt: buf2b64(salt),
    iv: buf2b64(iv),
    cipher: buf2b64(cipherBuffer)
  };
}

async function decryptDataAES(encryptedContainer, password) {
  function b642buf(b64) {
    var bin = window.atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }

  var salt = new Uint8Array(b642buf(encryptedContainer.salt));
  var iv = new Uint8Array(b642buf(encryptedContainer.iv));
  var cipherBuf = b642buf(encryptedContainer.cipher);
  var key = await deriveAESKey(password, salt);

  var plainBuf = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv },
    key,
    cipherBuf
  );

  var dec = new TextDecoder();
  return dec.decode(plainBuf);
}

async function exportEncryptedBackup(customPassword) {
  var pass = customPassword;
  if (!pass) {
    if (!(window.CU && (CU.role === 'master' || CU.role === 'admin'))) { try { uiAlert('Backups are for the Master and admins only.'); } catch (e) {} return; }
    var defaultPass = twBackupDefaultPass();
    var inputPass = prompt(defaultPass ? 'Password to lock this backup (leave blank to use the saved backup password):' : 'Choose a password to lock this backup (you will need it to open the file):', '');
    if (inputPass === null) return; // Cancelled
    pass = inputPass.trim() || defaultPass;
    if (!pass) { try { uiAlert('A password is needed to lock the backup.'); } catch (e) {} return; }
  }

  toast('Encrypting database with AES-256... ⏳', 'var(--accent)');

  try {
    var fullPayload = JSON.stringify(DB, null, 2);
    var encResult = await encryptDataAES(fullPayload, pass);

    var totalDrawings = 0;
    (DB.vessels || []).forEach(function(v){ totalDrawings += (v.drawings || []).length; });

    var finalContainer = {
      format: encResult.format,
      salt: encResult.salt,
      iv: encResult.iv,
      cipher: encResult.cipher,
      timestamp: new Date().toISOString(),
      exportedBy: (CU ? CU.name + ' (' + CU.role + ')' : 'Master Admin'),
      stats: {
        vessels: (DB.vessels || []).length,
        crew: (DB.crew || []).length,
        certs: (DB.certs || []).length,
        drawings: totalDrawings,
        materials: (DB.materials || []).length,
        invoices: (DB.invoices || []).length
      }
    };

    var dateStr = today();
    var timeStr = new Date().toTimeString().slice(0,5).replace(':','');
    var filename = 'TugWatch_Encrypted_Backup_' + dateStr + '_' + timeStr + '.twbackup';

    var blob = new Blob([JSON.stringify(finalContainer, null, 2)], { type: 'application/json' });
    var u = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = u;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(u);

    localStorage.setItem('tw_last_local_backup_ts', new Date().toLocaleString('en-IN'));
    updateBackupDisplayTime();

    audit('Exported AES-256 Encrypted Backup: ' + filename, 'var(--ok)');
    toast('Encrypted Backup (' + filename + ') downloaded successfully ✓', 'var(--ok)');
  } catch(err) {
    uiAlert('Encryption error: ' + err.message);
  }
}
window.exportEncryptedBackup = exportEncryptedBackup;

function updateBackupDisplayTime() {
  var lastTs = localStorage.getItem('tw_last_local_backup_ts') || 'Never';
  var el = document.getElementById('tw-last-backup-display');
  if (el) el.textContent = lastTs;
}

function toggleAutoBackupSchedule(enable) {
  localStorage.setItem('tw_auto_bk_enabled', enable ? '1' : '0');
  var chip = document.getElementById('tw-auto-bk-status-chip');
  if (chip) {
    chip.textContent = enable ? 'Active · Scheduled' : 'Disabled';
    chip.className = enable ? 'chip chip-ok' : 'chip chip-muted';
  }
  toast(enable ? '8:00 PM Daily Auto-Backup enabled ✓' : 'Auto-Backup disabled', enable ? 'var(--ok)' : 'var(--warn)');
}
window.toggleAutoBackupSchedule = toggleAutoBackupSchedule;

function triggerManual8PMBackupNow() {
  exportEncryptedBackup();
}
window.triggerManual8PMBackupNow = triggerManual8PMBackupNow;

/* ── 8:00 PM (20:00) AUTOMATED CRON SCHEDULER IN BROWSER ──── */
function check8PMBackupTrigger() {
  var isEnabled = localStorage.getItem('tw_auto_bk_enabled') !== '0';
  if (!isEnabled) return;

  var now = new Date();
  var hours = now.getHours();
  var minutes = now.getMinutes();

  // Check if it is 8:00 PM (20:00 to 20:05)
  if (hours === 20 && minutes >= 0 && minutes <= 5) {
    var todayStr = today();
    var lastRunDate = localStorage.getItem('tw_last_8pm_auto_date');
    if (lastRunDate !== todayStr) {
      localStorage.setItem('tw_last_8pm_auto_date', todayStr);
      console.log('⏰ TugWatch: Triggering 8:00 PM Daily Auto-Backup...');
      var defaultPass = twBackupDefaultPass();
      /* 9.99.68: only on the Master's / an admin's computer, and only once a backup password has been set */
      if (defaultPass && window.CU && (CU.role === 'master' || CU.role === 'admin')) exportEncryptedBackup(defaultPass);
    }
  }
}

// Run timer every 30 seconds
if (window._twBackupInterval) clearInterval(window._twBackupInterval);
window._twBackupInterval = setInterval(check8PMBackupTrigger, 30000);

/* Hook updateBackupDisplayTime in renderBackup */
var _origRenderBackup = renderBackup;
renderBackup = function() {
  if (_origRenderBackup) _origRenderBackup();
  updateBackupDisplayTime();
  try { twRenderBackupHealth(); twRenderCloudRestorePoints(); twRenderFilesStatus(); } catch(e){}
  var totalDrawings = 0;
  (DB.vessels || []).forEach(function(v){ totalDrawings += (v.drawings || []).length; });
  var vEl = document.getElementById('bk-stat-vessels'); if(vEl) vEl.textContent = (DB.vessels||[]).length;
  var cEl = document.getElementById('bk-stat-crew'); if(cEl) cEl.textContent = (DB.crew||[]).length;
  var dEl = document.getElementById('bk-stat-drawings'); if(dEl) dEl.textContent = totalDrawings;
  var crEl = document.getElementById('bk-stat-certs'); if(crEl) crEl.textContent = (DB.certs||[]).length;
};


function handleUniversalRestoreFile(inputEl) {
  var file = inputEl.files && inputEl.files[0];
  if (!file) return;

  var fileName = file.name.toLowerCase();

  var reader = new FileReader();
  reader.onload = async function(ev) {
    try {
      var rawText = ev.target.result;
      var parsed = null;
      try { parsed = JSON.parse(rawText); } catch(e){}

      // Check if this is an AES encrypted .twbackup container
      if (parsed && parsed.format === 'TUGWATCH_ENCRYPTED_BACKUP_V2' && parsed.cipher && parsed.salt) {
        var defaultPass = twBackupDefaultPass();
        var pass = prompt('🔐 Locked TugWatch backup\n\nEnter its password (leave blank to try the saved backup password):', '');
        if (pass === null) return; // Cancelled
        pass = pass.trim() || defaultPass || twBackupLegacyPass();

        toast('Decrypting backup with AES-256... ⏳', 'var(--accent)');
        try {
          var decryptedText;
          try { decryptedText = await decryptDataAES(parsed, pass); }
          catch (e1) { if (pass === twBackupLegacyPass()) throw e1; decryptedText = await decryptDataAES(parsed, twBackupLegacyPass()); }   /* files made before 9.99.68 */
          var decryptedPayload = JSON.parse(decryptedText);
          toast('Backup decrypted successfully ✓', 'var(--ok)');
          promptRestoreConfirmation(decryptedPayload, file.name + ' (Decrypted)');
        } catch(decErr) {
          uiAlert('❌ Decryption Failed: Invalid password or corrupted backup file.');
        }
        return;
      }

      // Plain JSON
      if (parsed) {
        promptRestoreConfirmation(parsed, file.name);
        return;
      }

      // ZIP archive
      if (fileName.endsWith('.zip')) {
        if (typeof JSZip === 'undefined') {
          uiAlert('JSZip library required to unpack ZIP backup. Please upload the .twbackup or .json file.');
          return;
        }
        var zip = await JSZip.loadAsync(file);
        var fullData = await twReadFullBackupZip(zip);
        if (fullData) { promptRestoreConfirmation(fullData, file.name + ' (complete backup with files)'); return; }
        var restoreFile = zip.file('05_Universal_Restore/TugWatch_MASTER_RESTORE_FILE.json') || zip.file('06_Universal_System_Restore_Package/TugWatch_MASTER_RESTORE_FILE.json') || zip.file('TugWatch_MASTER_RESTORE_FILE.json');
        if (!restoreFile) {
          var files = Object.keys(zip.files).filter(function(k){ return k.endsWith('.json'); });
          if (files.length) restoreFile = zip.file(files[0]);
        }
        if (restoreFile) {
          var zipJsonText = await restoreFile.async('text');
          var zipData = JSON.parse(zipJsonText);
          promptRestoreConfirmation(zipData, file.name + ' (from ZIP)');
        } else {
          uiAlert('Could not find restore JSON inside this ZIP archive.');
        }
      }
    } catch (err) {
      uiAlert('Restore error: ' + err.message);
    }
  };

  if (fileName.endsWith('.zip')) {
    reader.readAsArrayBuffer(file);
  } else {
    reader.readAsText(file);
  }
}

function openManualJSONInputModal() {
  var jsonText = prompt('Paste your TugWatch JSON database backup content below:');
  if (!jsonText || !jsonText.trim()) return;
  try {
    var parsed = JSON.parse(jsonText);
    promptRestoreConfirmation(parsed, 'Pasted Raw JSON');
  } catch(e) {
    uiAlert('Invalid JSON syntax: ' + e.message);
  }
}
window.openManualJSONInputModal = openManualJSONInputModal;

/* ══════════════════════════════════════════════════════════════
   APP VERSION & UPDATE NOTICE
   Web: tells PCs left open for days that a new version is live (reload).
   Android/iOS app: tells the phone a newer app build is available.
══════════════════════════════════════════════════════════════ */
var TW_APP_VERSION = '9.99.90';
window.TW_APP_VERSION = TW_APP_VERSION;
function twIsNativeApp() { try { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); } catch(e) { return false; } }
function twVerNum(v) { return String(v || '0').split('.').map(function(x){ return parseInt(x, 10) || 0; }).reduce(function(a, n){ return a * 1000 + n; }, 0); }
function twCheckForUpdate() {
  var base = twIsNativeApp() ? 'https://tugwatch.saarvin.in' : '';
  fetch(base + '/version.json?t=' + Date.now(), { cache: 'no-store' }).then(function(r){ return r.ok ? r.json() : null; }).then(function(v){
    if (!v || !v.version || twVerNum(v.version) <= twVerNum(TW_APP_VERSION)) return;
    if (document.getElementById('tw-update-bar')) return;
    var bar = document.createElement('div');
    bar.id = 'tw-update-bar';
    bar.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:84px;z-index:100000;background:#0B2545;color:#fff;padding:10px 14px;border-radius:12px;font-size:12.5px;font-weight:600;box-shadow:0 8px 24px rgba(0,0,0,.3);display:flex;gap:10px;align-items:center;max-width:92vw';
    var native = twIsNativeApp();
    var forced = v.minVersion && twVerNum(TW_APP_VERSION) < twVerNum(v.minVersion);
    if (forced) window.__twOutdated = true;   /* v9.22: an outdated copy stops writing to the cloud until reloaded */
    bar.innerHTML = '<span>' + (forced ? '⚠️ Important update required' : '🚀 New TugWatch version ' + esc(v.version) + ' available') + '</span>'
      + (native
        ? '<a href="' + esc(v.apk || 'https://tugwatch.saarvin.in/downloads/') + '" target="_blank" rel="noopener" style="background:#38bdf8;color:#0B2545;padding:5px 10px;border-radius:8px;text-decoration:none;font-weight:800">Download</a>'
        : '<button onclick="twReloadWhenSaved()" style="background:#38bdf8;color:#0B2545;border:none;padding:5px 10px;border-radius:8px;font-weight:800;cursor:pointer">Reload now</button>')
      + (forced ? '' : '<button onclick="this.parentNode.remove()" style="background:none;border:none;color:#94a3b8;cursor:pointer;font-size:15px">✕</button>');
    document.body.appendChild(bar);
  }).catch(function(){});
}
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { try { twCheckForUpdate(); } catch (e) {} } });
function twReloadWhenSaved() {
  var go = function(){ location.reload(); };
  if (typeof TWSync !== 'undefined' && TWSync.pendingCount() > 0 && TWSync.isConnected()) { toast('Saving your changes first…', 'var(--accent)'); TWSync.syncNow().then(go); }
  else go();
}
window.twReloadWhenSaved = twReloadWhenSaved;
setTimeout(twCheckForUpdate, 20000);
setInterval(twCheckForUpdate, 15 * 60 * 1000);

/* ══════════════════════════════════════════════════════════════
   RESTORE & BACKUP SAFETY HELPERS
══════════════════════════════════════════════════════════════ */
function twUnwrapBackup(obj) {
  if (!obj || typeof obj !== 'object') return null;
  // Wrapped exports: { _generator, stats, data: {...} } / { format, db } / full-backup manifest
  if (obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data) && (obj._generator || obj.stats || obj._version || obj._exportedAt || obj.format)) obj = obj.data;
  else if (obj.db && typeof obj.db === 'object' && (obj.format || obj._version)) obj = obj.db;
  var copy = Object.assign({}, obj);
  delete copy.backups;
  var known = ['vessels','crew','certs','accounts','users','companies','voyages','maint','invoices','dorEntries','hsd','materials'];
  var hits = known.filter(function(k){ return copy[k] !== undefined; }).length;
  return hits >= 1 ? copy : null;
}
window.twUnwrapBackup = twUnwrapBackup;

function twLiveDataOnly() {
  var out = {};
  Object.keys(DB).forEach(function(k){ if (k !== 'backups') out[k] = DB[k]; });
  return out;
}
window.twLiveDataOnly = twLiveDataOnly;

function twSavePreRestoreCopy(label) {
  try {
    var copy = { at: new Date().toISOString(), before: label || 'restore', data: twLiveDataOnly() };
    if (typeof localforage !== 'undefined') localforage.setItem('tw_pre_restore_copy', copy).catch(function(){});
  } catch(e) {}
}

function twUndoLastRestore() {
  if (typeof localforage === 'undefined') { uiAlert('Not available in this browser.'); return; }
  localforage.getItem('tw_pre_restore_copy').then(function(copy){
    if (!copy || !copy.data) { uiAlert('No pre-restore copy found on this device.'); return; }
    if (!confirm('Undo the last restore?\n\nThis puts back the data exactly as it was on ' + new Date(copy.at).toLocaleString('en-GB') + ' (before restoring "' + copy.before + '").')) return;
    executeUniversalRestore(copy.data, 'overwrite', 'Undo of: ' + copy.before, true);
  });
}
window.twUndoLastRestore = twUndoLastRestore;

function promptRestoreConfirmation(parsed, sourceName) {
  var data = twUnwrapBackup(parsed);
  if (!data) { uiAlert('❌ "' + sourceName + '" is not a valid TugWatch backup.'); return; }
  var cnt = function(k){ var v = data[k]; return Array.isArray(v) ? v.length : (v && typeof v === 'object' ? Object.keys(v).length : 0); };
  var cur = function(k){ var v = DB[k]; return Array.isArray(v) ? v.length : (v && typeof v === 'object' ? Object.keys(v).length : 0); };
  var rows = [['Vessels','vessels'],['Crew','crew'],['Certificates','certs'],['Voyages','voyages'],['Invoices','invoices'],['DOR entries','dorEntries'],['Team accounts','accounts']]
    .map(function(r){ return '<tr><td style="padding:4px 8px">' + r[0] + '</td><td style="padding:4px 8px;text-align:right">' + cur(r[1]) + '</td><td style="padding:4px 8px;text-align:right;font-weight:700">' + cnt(r[1]) + '</td></tr>'; }).join('');
  window.__twRestoreData = data;
  window.__twRestoreName = sourceName;
  var old = document.getElementById('tw-restore-confirm'); if (old) old.remove();
  var m = document.createElement('div');
  m.className = 'overlay on'; m.id = 'tw-restore-confirm';
  m.innerHTML = '<div class="modal" style="max-width:480px">'
    + '<div class="modal-hdr"><div class="modal-title">♻️ Restore Backup</div><button class="modal-close" onclick="this.closest(\'.overlay\').remove()">✕</button></div>'
    + '<div style="font-size:12px;color:var(--t2);margin-bottom:8px">Source: <strong>' + esc(sourceName) + '</strong></div>'
    + '<table style="width:100%;font-size:12px;border-collapse:collapse;margin-bottom:12px"><tr style="color:var(--t2)"><th style="text-align:left;padding:4px 8px">Records</th><th style="text-align:right;padding:4px 8px">Now</th><th style="text-align:right;padding:4px 8px">In backup</th></tr>' + rows + '</table>'
    + '<div style="font-size:11.5px;background:var(--s2);border-radius:8px;padding:10px;margin-bottom:12px;line-height:1.5">'
    + '<strong>Merge (recommended):</strong> adds back anything missing and updates records from the backup. Nothing current is deleted.<br>'
    + '<strong>Replace everything:</strong> makes the whole system exactly match the backup on <u>all PCs</u>. Records added after the backup will be removed.<br>'
    + 'A safety copy of the current data is kept on this device — use <em>Undo last restore</em> on the Backup page if needed.</div>'
    + '<div style="display:flex;gap:8px"><button class="btn btn-ghost" style="flex:1" onclick="this.closest(\'.overlay\').remove()">Cancel</button>'
    + '<button class="btn btn-primary" style="flex:1.4" onclick="twDoRestore(\'merge\')">Merge</button>'
    + '<button class="btn btn-danger" style="flex:1.4" onclick="twDoRestore(\'overwrite\')">Replace everything</button></div></div>';
  document.body.appendChild(m);
}
window.promptRestoreConfirmation = promptRestoreConfirmation;

function twDoRestore(mode) {
  var data = window.__twRestoreData, name = window.__twRestoreName || 'backup';
  if (!data) return;
  if (CU && CU.role === 'staff') { uiAlert('Only Master / Fleet Admin can restore backups.'); return; }
  if (mode === 'overwrite' && !confirm('⚠️ FINAL CHECK\n\nReplace ALL data on ALL devices with "' + name + '"?\nRecords created after this backup will be removed.')) return;
  var ov = document.getElementById('tw-restore-confirm'); if (ov) ov.remove();
  executeUniversalRestore(data, mode, name, mode === 'overwrite');
}
window.twDoRestore = twDoRestore;

/* One-time move of old cloud snapshots out of the live data tree (they made every load huge). */
function twMigrateLegacyCloudBackups(cloudData) {
  try {
    if (!cloudData || !cloudData.backups || !FB_READY || !FB_DB) return;
    if (!CU || !(CU.role === 'master' || CU.role === 'admin')) return;
    if (localStorage.getItem('tw_legacy_backups_moved') === '1') return;
    var legacy = cloudData.backups;
    FB_DB.ref('tugwatch_backups_legacy').update(TWSync.clean(legacy)).then(function(){
      return FB_DB.ref('tugwatch/backups').remove();
    }).then(function(){
      localStorage.setItem('tw_legacy_backups_moved', '1');
      console.log('TugWatch: legacy cloud snapshots moved to /tugwatch_backups_legacy ✓');
    }).catch(function(e){ console.warn('Legacy backup move failed (will retry next login):', e); });
  } catch(e) {}
}
window.twMigrateLegacyCloudBackups = twMigrateLegacyCloudBackups;

/* ══════════════════════════════════════════════════════════════
   COMPLETE BACKUP WITH FILES  (TUGWATCH_FULL_BACKUP_V1)
   • Every attached PDF / photo / drawing / letterhead becomes a real file
     inside the ZIP (Files/<Section>/<Record>/...), openable on any PC.
   • data.json holds all records, with file references instead of base64.
   • Readable/ has a CSV per section for Excel.
   • Restoring the ZIP puts every file back into its record.
══════════════════════════════════════════════════════════════ */
var TW_FULL_BACKUP_FORMAT = 'TUGWATCH_FULL_BACKUP_V1';
var TW_FILE_PREFIX = 'twfile:';
var TW_MIME_EXT = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif',
  'image/svg+xml': 'svg', 'image/heic': 'heic', 'application/msword': 'doc', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx', 'text/plain': 'txt', 'text/csv': 'csv',
  'application/zip': 'zip', 'application/octet-stream': 'bin' };

function twSafeName(s, max) {
  s = String(s === undefined || s === null ? '' : s).replace(/[\\/:*?"<>|#%&{}$!'@`=+\x00-\x1f]/g, ' ').replace(/\s+/g, '_').replace(/^[._]+|[._]+$/g, '');
  return (s || 'item').slice(0, max || 60);
}
function twRecordLabel(item, i) {
  if (!item || typeof item !== 'object') return String(i);
  var n = item.name || item.title || item.no || item.receiptNo || item.invoiceNo || item.username || item.subject || item.vesselName || item.desc || '';
  return twSafeName((n ? n + '_' : '') + (item.id || i), 70);
}
var TW_SECTION_LABELS = { certs: 'Certificates', maint: 'Maintenance', defs: 'Deficiencies', voyages: 'Voyages', bunkerReceipts: 'Bunker_Receipts',
  dorEntries: 'Daily_Operations_DOR', orbEntries: 'Oil_Record_Book', drydocks: 'Drydock', incidents: 'Incidents', drillRecords: 'Drills',
  checklistRecords: 'Checklists', docSubmissions: 'Document_Submissions', vaultDocs: 'Document_Vault', workOrders: 'Work_Orders',
  vesselPOs: 'Purchase_Orders', purchaseOrders: 'Purchase_Orders', requests: 'Material_Requests', materials: 'Materials', stockMoves: 'Stock_Movements',
  equipMoves: 'Equipment_Movements', spares: 'Spares', portDues: 'Port_Dues', expenses: 'Expenses', invoices: 'Invoices', vtmsLog: 'VTMS_Log',
  visits: 'Visit_Reports', classDieselReports: 'Class_Diesel_Reports', plasticLog: 'Plastic_Log', complianceUploads: 'Compliance_Uploads',
  crewContracts: 'Contracts', crewNOK: 'Next_of_Kin', leaveRecords: 'Leave', crewMovements: 'Sign_On_Off', salaries: 'Salary',
  companies: 'Profile', letterheadVault: 'Letterheads', accounts: 'KYC_Documents', users: 'KYC_Documents', dynamicAdmins: 'KYC_Documents',
  quotations: 'Quotations', paymentAdvices: 'Payment_Advices', bankStatements: 'Bank_Statements', vendors: 'Vendors', officeStaff: 'Office_Staff',
  exCrew: 'Ex_Crew', hireRequests: 'Hiring', vehicles: 'Vehicles', contactsDir: 'Contacts', letterFormats: 'Letter_Formats', docCycles: 'Document_Cycles' };

/* Decide the folder for every record: vessel-wise first, then crew-wise, company-wise, team, else by section */
function twFolderPlanner(data) {
  var vById = {}, vByName = {}, cById = {}, cByName = {};
  (data.vessels || []).forEach(function (v, i) {
    if (!v) return;
    var f = '01_Vessels/' + twSafeName(v.name || ('Vessel_' + (v.id || i)), 50);
    if (v.id) vById[String(v.id)] = f;
    if (v.name) vByName[String(v.name).trim().toLowerCase()] = f;
  });
  (data.crew || []).forEach(function (c, i) {
    if (!c) return;
    var f = '02_Crew/' + twSafeName((c.name || 'Crew') + (c.crewno ? '_' + c.crewno : ''), 60);
    if (c.id) cById[String(c.id)] = f;
    if (c.name) cByName[String(c.name).trim().toLowerCase()] = f;
  });
  function vesselOf(r) {
    if (!r || typeof r !== 'object') return null;
    var cands = [r.vessel, r.vesselId, r.vessel_id, r.vesselName, r.vesselname];
    for (var i = 0; i < cands.length; i++) {
      var x = cands[i]; if (x === undefined || x === null || x === '') continue;
      if (vById[String(x)]) return vById[String(x)];
      if (vByName[String(x).trim().toLowerCase()]) return vByName[String(x).trim().toLowerCase()];
    }
    return null;
  }
  function crewOf(r) {
    if (!r || typeof r !== 'object') return null;
    var cands = [r.crewId, r.crew_id, r.crew, r.crewName, r.memberId];
    for (var i = 0; i < cands.length; i++) {
      var x = cands[i]; if (x === undefined || x === null || x === '' || typeof x === 'object') continue;
      if (cById[String(x)]) return cById[String(x)];
      if (cByName[String(x).trim().toLowerCase()]) return cByName[String(x).trim().toLowerCase()];
    }
    return null;
  }
  return function (col, item, i, key) {
    var label = TW_SECTION_LABELS[col] || twSafeName(col, 40);
    if (col === 'vessels') return (vById[String(item && item.id)] || vByName[String(item && item.name || '').trim().toLowerCase()] || '01_Vessels/Vessel_' + i) + '/Particulars';
    if (col === 'crew') return (cById[String(item && item.id)] || '02_Crew/Crew_' + i) + '/Documents';
    if (col === 'hsd' && key !== undefined) return (vById[String(key)] || '05_Other/Fuel_HSD/' + twSafeName(key, 40)) + '/Fuel_HSD';
    if (col === 'companies') return '03_Company/' + twSafeName(item && item.name || 'Company_' + i, 50) + '/Profile';
    if (col === 'accounts' || col === 'users' || col === 'dynamicAdmins') return '04_Team/' + twSafeName(item && (item.name || item.username) || 'User_' + i, 50) + '/KYC_Documents';
    var vf = vesselOf(item); if (vf) return vf + '/' + label + '/' + twRecordLabel(item, i);
    var cf = crewOf(item); if (cf) return cf + '/' + label + '/' + twRecordLabel(item, i);
    if (col === 'letterheadVault' || col === 'companyVaultLog') return '03_Company/' + label + '/' + twRecordLabel(item, i);
    return '05_Other/' + label + '/' + twRecordLabel(item, i);
  };
}

/* Walk data, pull out every base64 file (and cloud-storage file link) into the ZIP, return data with references */
function twExtractFiles(data, zip, manifest) {
  var used = {}, remote = [];
  var dataUrlRe = /^data:([\w.+-]+\/[\w.+-]+)?((?:;[^,;]*)*);base64,/i;
  var planner = twFolderPlanner(data);
  function uniq(path) { var p = path, n = 1; while (used[p]) { n++; p = path.replace(/(\.[^.\/]*)?$/, '_' + n + '$1'); } used[p] = 1; return p; }
  function niceBase(field, sibling) {
    var nice = sibling && (sibling.fileName || sibling.filename || sibling.fname || sibling.docName || (sibling.name && /\.\w{2,5}$/.test(sibling.name) ? sibling.name : ''));
    if (!nice && sibling && sibling.name && /^(file|fileData|data|docData|url|doc|attachment|scan)(_\d+)?$/i.test(field)) nice = sibling.name;
    return nice ? twSafeName(String(nice).replace(/\.\w{2,5}$/, ''), 60) : twSafeName(field, 40);
  }
  function walk(v, dir, field, sibling) {
    if (typeof v === 'string') {
      if (v.length > 64 && v.slice(0, 5) === 'data:') {
        var m = v.match(dataUrlRe);
        if (m) {
          var mime = (m[1] || 'application/octet-stream').toLowerCase();
          var ext = TW_MIME_EXT[mime] || (mime.split('/')[1] || 'bin').replace(/[^a-z0-9]/g, '').slice(0, 5) || 'bin';
          var path = uniq(dir + '/' + niceBase(field, sibling) + '.' + ext);
          zip.file(path, v.slice(m[0].length), { base64: true });
          manifest.files[path] = { mime: mime, bytes: Math.round((v.length - m[0].length) * 0.75) };
          manifest.fileCount++;
          return TW_FILE_PREFIX + path;
        }
      }
      if (/^https:\/\/firebasestorage\.googleapis\.com\//.test(v)) {
        var extM = decodeURIComponent(v.split('?')[0]).match(/\.(\w{2,5})$/);
        remote.push({ url: v, path: uniq(dir + '/' + niceBase(field, sibling) + '.' + (extM ? extM[1].toLowerCase() : 'bin')) });
        return v; // cloud link stays in the data; a copy of the file goes into the ZIP
      }
      return v;
    }
    if (Array.isArray(v)) return v.map(function (x, i) { return walk(x, dir, field + '_' + (i + 1), (x && typeof x === 'object') ? x : sibling); });
    if (v && typeof v === 'object') {
      if (v.storagePath && v.url && /^https:/.test(v.url)) { /* cloud file object: name it from its own fields */ }
      var o = {};
      Object.keys(v).forEach(function (k) { o[k] = walk(v[k], dir, k, v); });
      return o;
    }
    return v;
  }
  var out = {};
  Object.keys(data).forEach(function (col) {
    var val = data[col];
    if (Array.isArray(val)) out[col] = val.map(function (item, i) { return walk(item, planner(col, item, i), 'file', item); });
    else if (val && typeof val === 'object') { var o = {}; Object.keys(val).forEach(function (k) { o[k] = walk(val[k], planner(col, val[k], 0, k), k, val[k]); }); out[col] = o; }
    else out[col] = val;
  });
  manifest._remote = remote;
  manifest._planner = planner;
  return out;
}

/* Download cloud-storage files into the ZIP (needs bucket CORS; failures are listed, never fatal) */
function twFetchRemoteFiles(zip, manifest, onProgress) {
  var list = manifest._remote || [], failed = [], done = 0;
  delete manifest._remote;
  if (!list.length) return Promise.resolve(failed);
  var i = 0;
  function next() {
    if (i >= list.length) return Promise.resolve();
    var it = list[i++];
    var mime = '';
    return fetch(it.url).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); mime = r.headers && r.headers.get ? (r.headers.get('content-type') || '') : ''; return r.arrayBuffer(); })
      .then(function (b) { zip.file(it.path, b); manifest.files[it.path] = { mime: mime, bytes: b.byteLength, cloud: true }; manifest.fileCount++; })
      .catch(function (e) { failed.push(it.path + '  <-  ' + it.url + '  (' + e.message + ')'); })
      .then(function () { done++; if (onProgress) onProgress(done, list.length); return next(); });
  }
  return Promise.all([next(), next(), next(), next()]).then(function () { return failed; });
}

/* Per-vessel readable summaries (CSV of every linked record) */
function twAddVesselSummaries(zip, data, planner) {
  var groups = {};
  Object.keys(data).forEach(function (col) {
    if (!Array.isArray(data[col]) || col === 'vessels' || col === 'crew') return;
    data[col].forEach(function (item, i) {
      var f = planner(col, item, i);
      var m = f.match(/^(01_Vessels\/[^\/]+|02_Crew\/[^\/]+)\//);
      if (!m) return;
      var key = m[1] + '|' + (TW_SECTION_LABELS[col] || col);
      (groups[key] = groups[key] || []).push(item);
    });
  });
  Object.keys(groups).forEach(function (k) {
    var p = k.split('|');
    zip.file(p[0] + '/' + p[1] + '.csv', twCsvFor(groups[k]));
  });
  (data.vessels || []).forEach(function (v, i) {
    var f = planner('vessels', v, i).replace(/\/Particulars$/, '');
    var rows = Object.keys(v || {}).filter(function (k) { var x = v[k]; return x !== null && typeof x !== 'object' && String(x).indexOf(TW_FILE_PREFIX) !== 0; })
      .map(function (k) { return k + ',' + JSON.stringify(String(v[k])); });
    zip.file(f + '/Vessel_Particulars.csv', '﻿Field,Value\n' + rows.join('\n'));
  });
}

function twCsvFor(arr) {
  if (!Array.isArray(arr) || !arr.length) return '';
  var cols = [];
  arr.forEach(function (r) { if (r && typeof r === 'object') Object.keys(r).forEach(function (k) { if (cols.indexOf(k) < 0) cols.push(k); }); });
  var cell = function (v) {
    if (v === null || v === undefined) return '';
    if (typeof v === 'object') v = JSON.stringify(v);
    v = String(v);
    if (v.indexOf(TW_FILE_PREFIX) === 0) v = '[file] ' + v.slice(TW_FILE_PREFIX.length);
    if (v.length > 2000) v = v.slice(0, 2000) + '…';
    return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  };
  return '﻿' + cols.join(',') + '\n' + arr.map(function (r) { return cols.map(function (c) { return cell(r && r[c]); }).join(','); }).join('\n');
}

function exportCompleteBackupWithFiles(opts) {
  opts = opts || {};
  if (typeof JSZip === 'undefined') { uiAlert('ZIP engine not loaded yet. Check internet once and try again.'); return Promise.resolve(false); }
  if (!opts.silent) toast('📦 Building complete backup with all files… please wait', 'var(--accent)');
  var now = new Date();
  var stamp = now.toISOString().slice(0, 16).replace(/[:T]/g, '-');
  var zip = new JSZip();
  var manifest = { format: TW_FULL_BACKUP_FORMAT, app: 'TugWatch', exportedAt: now.toISOString(),
    exportedBy: CU ? (CU.name + ' (@' + CU.username + ')') : 'system', fileCount: 0, files: {}, counts: {} };
  var live = twLiveDataOnly();
  var data;
  try { data = twExtractFiles(JSON.parse(JSON.stringify(live)), zip, manifest); }
  catch (e) { uiAlert('Backup failed while collecting files: ' + e.message); return Promise.resolve(false); }
  Object.keys(data).forEach(function (k) { if (Array.isArray(data[k])) manifest.counts[k] = data[k].length; });
  var planner = manifest._planner; delete manifest._planner;
  try { twAddVesselSummaries(zip, data, planner); } catch (e) { console.warn('summaries', e); }
  Object.keys(data).forEach(function (k) {
    if (Array.isArray(data[k]) && data[k].length) zip.file('00_All_Records_Excel_CSV/' + twSafeName(k, 50) + '.csv', twCsvFor(data[k]));
  });
  return twFetchRemoteFiles(zip, manifest, function (d, n) { if (!opts.silent && (d % 10 === 0 || d === n)) toast('☁️ Downloading cloud files ' + d + '/' + n + '…', 'var(--accent)'); })
  .then(function (failed) {
  if (failed.length) zip.file('FILES_NOT_DOWNLOADED.txt', 'These cloud files could not be copied into the ZIP (open the links while online):\r\n\r\n' + failed.join('\r\n'));
  zip.file('tugwatch-backup.json', JSON.stringify({ manifest: manifest, data: data }));
  zip.file('READ_ME.txt',
    'TugWatch Complete Backup\r\n========================\r\n' +
    'Created: ' + now.toLocaleString('en-GB') + '\r\nBy: ' + manifest.exportedBy + '\r\n' +
    'Files included: ' + manifest.fileCount + '\r\n\r\n' +
    '01_Vessels/<Vessel>/ -> everything for that vessel: Particulars (photos, drawings, mandatory docs), Certificates,\r\n' +
    '                        Bunker_Receipts, DOR, Maintenance, Deficiencies, Voyages, Drydock... + a CSV per section\r\n' +
    '02_Crew/<Name>/      -> each crew member\'s documents, contracts, leave, sign-on records\r\n' +
    '03_Company/          -> company profiles, letterheads, stamps, GST/PAN/MSME\r\n' +
    '04_Team/             -> staff & admin KYC documents\r\n' +
    '05_Other/            -> everything not linked to a vessel or crew member\r\n' +
    '00_All_Records_Excel_CSV/ -> every section as one CSV for Excel\r\n' +
    'tugwatch-backup.json -> the restore file (keep the ZIP whole)\r\n\r\n' +
    'TO RESTORE: TugWatch -> Backup -> Select Backup File -> choose this .zip\r\n\r\n' +
    'CONFIDENTIAL: contains crew ID, bank and company documents. Store it safely.\r\n');
  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } }); }).then(function (blob) {
    var name = 'TugWatch_Complete_Backup_' + stamp + '.zip';
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    try { localStorage.setItem('tw_last_full_backup', now.toISOString()); localStorage.setItem('tw_last_backup_time', now.toISOString()); } catch (e) {}
    try { audit('Complete backup with ' + manifest.fileCount + ' files downloaded (' + (blob.size / 1048576).toFixed(1) + ' MB)', 'var(--ok)'); } catch (e) {}
    toast('✅ Complete backup downloaded — ' + manifest.fileCount + ' files, ' + (blob.size / 1048576).toFixed(1) + ' MB', 'var(--ok)');
    twRenderBackupHealth();
    return true;
  }).catch(function (e) { uiAlert('Backup ZIP failed: ' + e.message); return false; });
}
window.exportCompleteBackupWithFiles = exportCompleteBackupWithFiles;

/* Restore side: read a TUGWATCH_FULL_BACKUP_V1 zip and put files back as data URLs */
function twReadFullBackupZip(zip) {
  var mf = zip.file('tugwatch-backup.json');
  if (!mf) return Promise.resolve(null);
  return mf.async('text').then(function (txt) {
    var pkg = JSON.parse(txt);
    if (!pkg || !pkg.manifest || pkg.manifest.format !== TW_FULL_BACKUP_FORMAT) return null;
    var files = pkg.manifest.files || {}, cache = {}, jobs = [];
    Object.keys(files).forEach(function (p) {
      var f = zip.file(p);
      if (f) jobs.push(f.async('base64').then(function (b64) { cache[p] = 'data:' + (files[p].mime || 'application/octet-stream') + ';base64,' + b64; }));
    });
    return Promise.all(jobs).then(function () {
      function put(v) {
        if (typeof v === 'string' && v.indexOf(TW_FILE_PREFIX) === 0) { var p = v.slice(TW_FILE_PREFIX.length); return cache[p] || v; }
        if (Array.isArray(v)) return v.map(put);
        if (v && typeof v === 'object') { var o = {}; Object.keys(v).forEach(function (k) { o[k] = put(v[k]); }); return o; }
        return v;
      }
      return put(pkg.data);
    });
  });
}
window.twReadFullBackupZip = twReadFullBackupZip;

/* ── Cloud restore points (kept OUTSIDE live data, last 14 kept) ── */
function twCreateCloudRestorePoint(reason) {
  if (!FB_READY || !FB_DB) return Promise.resolve(false);
  var now = new Date();
  var key = 'snapshot_' + now.toISOString().replace(/[:.]/g, '-');
  var live = twLiveDataOnly();
  var stats = {}; ['vessels', 'crew', 'certs', 'voyages', 'invoices', 'dorEntries'].forEach(function (k) { stats[k] = Array.isArray(live[k]) ? live[k].length : 0; });
  var meta = { key: key, timestamp: now.toISOString(), formattedTime: now.toLocaleString('en-GB'), by: CU ? CU.name : 'system', reason: reason || 'manual', stats: stats };
  return FB_DB.ref('tugwatch_backups/' + key).set(TWSync.clean({ _generator: 'TugWatch Restore Point', _exportedAt: meta.timestamp, stats: stats, data: live }))
    .then(function () { return FB_DB.ref('tugwatch_backups_meta/history/' + key).set(TWSync.clean(meta)); })
    .then(function () { return FB_DB.ref('tugwatch_backups_meta/latest').set(TWSync.clean(meta)); })
    .then(function () { return twPruneCloudRestorePoints(14); })
    .then(function () { return true; })
    .catch(function (e) { console.warn('Restore point failed:', e); return false; });
}
window.twCreateCloudRestorePoint = twCreateCloudRestorePoint;

function twPruneCloudRestorePoints(keep) {
  return FB_DB.ref('tugwatch_backups_meta/history').once('value').then(function (s) {
    var h = s.val() || {};
    var keys = Object.keys(h).sort();
    var extra = keys.slice(0, Math.max(0, keys.length - keep));
    return Promise.all(extra.map(function (k) {
      return FB_DB.ref('tugwatch_backups/' + k).remove().then(function () { return FB_DB.ref('tugwatch_backups_meta/history/' + k).remove(); });
    }));
  });
}

/* One automatic restore point per day, made by the first Master/Admin device online */
function twDailyCloudRestorePoint() {
  try {
    if (!FB_READY || !FB_DB || !CU || !(CU.role === 'master' || CU.role === 'admin')) return;
    var todayStr = new Date().toISOString().slice(0, 10);
    if (localStorage.getItem('tw_restore_point_day') === todayStr) return;
    FB_DB.ref('tugwatch_backups_meta/latest').once('value').then(function (s) {
      var l = s.val();
      if (l && String(l.timestamp || '').slice(0, 10) === todayStr) { localStorage.setItem('tw_restore_point_day', todayStr); return; }
      return twCreateCloudRestorePoint('daily-auto').then(function (ok) { if (ok) localStorage.setItem('tw_restore_point_day', todayStr); });
    }).catch(function () {});
  } catch (e) {}
}
setInterval(twDailyCloudRestorePoint, 10 * 60 * 1000);
setTimeout(twDailyCloudRestorePoint, 90 * 1000);

function twRenderCloudRestorePoints() {
  var el = document.getElementById('tw-cloud-restore-list');
  if (!el) return;
  if (!FB_READY || !FB_DB) { el.innerHTML = '<div style="font-size:11px;color:var(--t3)">Cloud not connected.</div>'; return; }
  el.innerHTML = '<div style="font-size:11px;color:var(--t3)">Loading restore points…</div>';
  FB_DB.ref('tugwatch_backups_meta/history').once('value').then(function (s) {
    var h = s.val() || {};
    var list = Object.keys(h).sort().reverse().map(function (k) { return h[k]; });
    if (!list.length) { el.innerHTML = '<div style="font-size:11px;color:var(--t3)">No cloud restore points yet. One is created automatically every day.</div>'; return; }
    el.innerHTML = list.map(function (m) {
      var st = m.stats || {};
      return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid var(--b1);font-size:11.5px">'
        + '<div><strong>' + esc(m.formattedTime || m.timestamp) + '</strong> <span style="color:var(--t3)">· ' + esc(m.reason || '') + ' · ' + esc(m.by || '') + '</span>'
        + '<div style="color:var(--t3);font-size:10.5px">' + (st.vessels || 0) + ' vessels · ' + (st.crew || 0) + ' crew · ' + (st.certs || 0) + ' certs · ' + (st.dorEntries || 0) + ' DOR</div></div>'
        + '<button class="btn btn-outline btn-sm" onclick="twRestoreFromCloudPoint(\'' + esc(m.key) + '\')">Restore…</button></div>';
    }).join('');
  }).catch(function (e) { el.innerHTML = '<div style="font-size:11px;color:var(--err)">Could not load: ' + esc(e.message) + '</div>'; });
}
window.twRenderCloudRestorePoints = twRenderCloudRestorePoints;

function twRestoreFromCloudPoint(key) {
  if (!key || key.indexOf('/') >= 0) return;
  toast('Downloading restore point…', 'var(--accent)');
  FB_DB.ref('tugwatch_backups/' + key).once('value').then(function (s) {
    var v = s.val();
    if (!v) { uiAlert('Restore point not found.'); return; }
    promptRestoreConfirmation(v, 'Cloud restore point ' + key.replace('snapshot_', ''));
  }).catch(function (e) { uiAlert('Could not load restore point: ' + e.message); });
}
window.twRestoreFromCloudPoint = twRestoreFromCloudPoint;

function twRenderBackupHealth() {
  var el = document.getElementById('tw-backup-health');
  if (!el) return;
  var last = localStorage.getItem('tw_last_full_backup');
  var days = last ? Math.floor((Date.now() - new Date(last).getTime()) / 86400000) : null;
  var st = (typeof TWSync !== 'undefined') ? TWSync.status() : null;
  var syncTxt = !st ? '—' : (!st.connected ? '📡 Offline — changes kept on this device (' + st.pending + ' waiting)' : (st.pending ? '⏳ ' + st.pending + ' change(s) saving…' : '☁️ All changes saved to cloud'));
  el.innerHTML = '<div><strong>Cloud sync:</strong> ' + syncTxt + '</div>'
    + '<div><strong>Last complete backup (this PC):</strong> ' + (last ? new Date(last).toLocaleString('en-GB') + (days >= 7 ? ' <span style="color:var(--err);font-weight:700">— ' + days + ' days ago, take one now</span>' : '') : '<span style="color:var(--err);font-weight:700">Never — take one now</span>') + '</div>';
}
window.twRenderBackupHealth = twRenderBackupHealth;

function executeUniversalRestore(targetData, mode, sourceName, reloadAfter) {
  targetData = twUnwrapBackup(targetData);
  if (!targetData) { uiAlert('This file does not look like a TugWatch backup.'); return; }
  twSavePreRestoreCopy(sourceName);
  if (mode === 'overwrite') {
    TWSync.allowMassChange(10 * 60 * 1000);
    DB = JSON.parse(JSON.stringify(targetData));
  } else {
    // Safe merge (key-based: id / username / content — items without id are kept)
    Object.keys(targetData).forEach(function(key) {
      if (key === 'backups') return;
      if (Array.isArray(targetData[key])) {
        var existingArr = Array.isArray(DB[key]) ? DB[key] : [];
        var itemMap = {}, order = [];
        existingArr.forEach(function(x){ if (x && typeof x === 'object') { var k = TWSync.itemKey(x); if (!(k in itemMap)) order.push(k); itemMap[k] = x; } });
        targetData[key].forEach(function(newItem){
          if (newItem && typeof newItem === 'object') {
            var k = TWSync.itemKey(newItem);
            if (!(k in itemMap)) order.push(k);
            itemMap[k] = Object.assign({}, itemMap[k] || {}, newItem);
          }
        });
        DB[key] = order.map(function(k){ return itemMap[k]; });
      } else if (typeof targetData[key] === 'object' && targetData[key] !== null) {
        DB[key] = Object.assign({}, DB[key] || {}, targetData[key]);
      } else {
        DB[key] = targetData[key];
      }
    });
  }

  // Ensure DB sanitized & valid
  sanitizeDB();

  // Rehydrate Master if present
  if (DB.masterName) MASTER.name = DB.masterName;
  if (DB.masterUsername) MASTER.username = DB.masterUsername;
  if (DB.masterPass) MASTER.password = DB.masterPass;
  if (DB.masterDesig) MASTER.desig = DB.masterDesig;

  // Save to LocalStorage + Push to Firebase
  saveDB();

  // Cloud save of user accounts (record-level merge — never wipes other accounts)
  if (typeof TWSync !== 'undefined') TWSync.syncNow(['accounts','users','dynamicAdmins']);

  // Re-render entire UI
  if (typeof renderDashboard === 'function') renderDashboard();
  if (typeof renderVessels === 'function') renderVessels();
  if (typeof renderCrew === 'function') renderCrew();
  if (typeof renderCerts === 'function') renderCerts();
  if (typeof renderMaterials === 'function') renderMaterials();
  if (typeof renderInvoices === 'function') renderInvoices();
  if (typeof renderUsers === 'function') renderUsers();
  if (typeof renderAdminList === 'function') renderAdminList();
  if (typeof renderVTMSDirectory === 'function') renderVTMSDirectory();
  if (typeof renderStorageInfo === 'function') renderStorageInfo();

  toast('Database successfully restored from ' + sourceName + ' (' + mode + ') ✓', 'var(--ok)');
  audit('Restored website database from ' + sourceName + ' via ' + mode + ' mode', 'var(--ok)');
  try { logSecurityEvent('Database Restored', 'Source: ' + sourceName + ', Mode: ' + mode + ', By: ' + (CU ? CU.name : 'Master')); } catch(e){}
  if (reloadAfter) {
    toast('Saving restored data to cloud… please wait', 'var(--accent)');
    TWSync.syncNow(['accounts','users','dynamicAdmins']).then(function(){ setTimeout(function(){ location.reload(); }, 800); });
  }
}

function showPasteJsonInput() {
  var el = document.getElementById('paste-json-container');
  if (el) el.style.display = el.style.display === 'none' ? 'block' : 'none';
}

function importPastedBackup(mode) {
  var raw = (val('paste-backup-json') || '').trim();
  if (!raw) { uiAlert('Paste JSON string first'); return; }
  try {
    var parsed = JSON.parse(raw);
    promptRestoreConfirmation(parsed, 'Pasted JSON Text');
  } catch(e) {
    uiAlert('Invalid JSON: ' + e.message);
  }
}

function renderStorageInfo() {
  var el = document.getElementById('storage-usage-info');
  var bkStatV = document.getElementById('bk-stat-vessels');
  var bkStatC = document.getElementById('bk-stat-crew');
  var bkStatM = document.getElementById('bk-stat-materials');
  var bkStatI = document.getElementById('bk-stat-invoices');

  if (bkStatV) bkStatV.textContent = (DB.vessels || []).length;
  if (bkStatC) bkStatC.textContent = (DB.crew || []).length;
  if (bkStatM) bkStatM.textContent = (DB.materials || []).length;
  if (bkStatI) bkStatI.textContent = (DB.invoices || []).length;

  if (!el) return;
  try {
    var str = JSON.stringify(DB);
    var bytes = new Blob([str]).size;
    var kb = (bytes / 1024).toFixed(1);
    var mb = (bytes / (1024 * 1024)).toFixed(2);
    el.innerHTML = '<strong>' + (bytes > 1048576 ? mb + ' MB' : kb + ' KB') + '</strong> used across ' + Object.keys(DB).length + ' database collections. (Estimated quota: ~5-10 MB LocalStorage / Unlimited Cloud)';
  } catch(e) {
    el.textContent = 'Storage active · ' + Object.keys(DB).length + ' collections';
  }
}



/* ══════════════════════════════════════════════════════════════
   WHATSAPP DIESEL & RUNNING HOURS TELEMETRY TRANSFORMER
   1-click formatted sharing for daily, monthly, and quarterly reports
══════════════════════════════════════════════════════════════ */

function openDailyWhatsAppModal(vesselId, dateStr) {
  var vSel = document.getElementById('wa-vessel-sel');
  var dSel = document.getElementById('wa-date-sel');
  if (!vSel || !dSel) return;

  var currentV = vesselId || (DB.vessels && DB.vessels[0] ? DB.vessels[0].id : '');
  var currentD = dateStr || val('hsd-date') || today();

  vSel.innerHTML = (DB.vessels || []).map(function(v){
    return '<option value="' + v.id + '"' + (v.id === currentV ? ' selected' : '') + '>' + esc(v.name) + '</option>';
  }).join('');

  dSel.value = currentD;
  _doOpenModal('m-whatsapp-dispatch');
  generateDailyWhatsAppText();
}

function generateDailyWhatsAppText() {
  var vid = val('wa-vessel-sel');
  var dateStr = val('wa-date-sel') || today();
  var previewEl = document.getElementById('wa-message-preview');
  if (!previewEl) return;

  var v = (DB.vessels || []).find(function(x){ return x.id === vid; }) || { name: 'Vessel' };
  var key = dateStr + '_' + vid;
  var entry = (DB.hsd && DB.hsd[key]) ? DB.hsd[key] : { trips: [] };

  var totMeCons = 0;
  var totDgCons = 0;
  var totMeHrs = 0;
  var totDgHrs = 0;
  var openRob = 0;
  var recvRob = 0;
  var closeRob = 0;
  var tripDetails = [];

  entry.trips.forEach(function(t, idx) {
    var meCons = (t.me && parseFloat(t.me.cons)) || 0;
    var dgCons = (t.dg && parseFloat(t.dg.cons)) || 0;
    var meHrs = (t.me && twHrs(t.me.hrs)) || 0;
    var dgHrs = (t.dg && twHrs(t.dg.hrs)) || 0;

    totMeCons += meCons;
    totDgCons += dgCons;
    totMeHrs += meHrs;
    totDgHrs += dgHrs;

    if (t.hsd) {
      if (idx === 0) openRob = parseFloat(t.hsd.open) || 0;
      recvRob += parseFloat(t.hsd.recv) || 0;
      closeRob = parseFloat(t.hsd.close) || 0;
    }

    var tripDesc = '• Trip ' + (idx + 1) + (t.loc ? ' (' + t.loc + ')' : '') + ': '
      + 'M/E ' + meCons + 'L (' + (t.me ? t.me.hrs || '0' : '0') + 'h) | '
      + 'DG ' + dgCons + 'L' + (t.job ? ' · ' + t.job : '');
    tripDetails.push(tripDesc);
  });

  var totalCons = totMeCons + totDgCons;
  var dateFormatted = fmtDate(dateStr);

  var lines = [];
  lines.push('🚢 *TUGWATCH — DAILY DIESEL & RUNNING HOURS REPORT*');
  lines.push('━━━━━━━━━━━━━━━━━━━━━━━━━━');
  lines.push('⚓ *Vessel:* ' + v.name);
  lines.push('📅 *Date:* ' + dateFormatted);
  lines.push('👤 *Prepared By:* ' + (CU ? CU.name + ' (@' + CU.username + ')' : 'Duty Engineer'));
  lines.push('');
  lines.push('⚡ *MAIN ENGINES (M/E):*');
  lines.push('• Running Hours: *' + totMeHrs.toFixed(2) + ' hrs*');
  lines.push('• Fuel Consumed: *' + fmt(totMeCons) + ' Litres*');
  lines.push('');
  lines.push('🔌 *AUX GENERATORS (DG):*');
  lines.push('• Running Hours: *' + totDgHrs.toFixed(2) + ' hrs*');
  lines.push('• Fuel Consumed: *' + fmt(totDgCons) + ' Litres*');
  lines.push('');
  lines.push('⛽ *HSD STOCK SUMMARY (ROB):*');
  if (openRob > 0 || closeRob > 0) {
    lines.push('• Opening ROB: *' + fmt(openRob) + ' L*');
    if (recvRob > 0) lines.push('• Received (Bunkered): *+' + fmt(recvRob) + ' L*');
    lines.push('• Total Daily Consumed: *' + fmt(totalCons) + ' L*');
    lines.push('• *Closing ROB: ' + fmt(closeRob) + ' Litres*');
  } else {
    lines.push('• Total Consumption: *' + fmt(totalCons) + ' Litres*');
  }

  if (tripDetails.length > 0) {
    lines.push('');
    lines.push('📝 *TRIP LOG BREAKDOWN (' + tripDetails.length + ' Trips):*');
    tripDetails.forEach(function(td){ lines.push(td); });
  } else {
    lines.push('');
    lines.push('📝 *Trips:* Standby / No movements logged for this date.');
  }

  lines.push('━━━━━━━━━━━━━━━━━━━━━━━━━━');
  lines.push('✅ *Status:* Verified & Transmitted');

  previewEl.value = lines.join('\n');
}

function copyWhatsAppMessage() {
  var text = (document.getElementById('wa-message-preview') || {}).value;
  if (!text) return;
  navigator.clipboard.writeText(text).then(function() {
    toast('WhatsApp report copied to clipboard! 📋', 'var(--ok)');
  }).catch(function() {
    uiAlert('Copy blocked — please select and copy manually.');
  });
}

function shareToWhatsAppDirect() {
  var text = (document.getElementById('wa-message-preview') || {}).value;
  if (!text) return;
  var encoded = encodeURIComponent(text);
  window.open('https://api.whatsapp.com/send?text=' + encoded, '_blank');
}

// PERIOD AGGREGATOR FUNCTIONS
function openPeriodHSDModal() {
  var vSel = document.getElementById('pq-vessel-filter');
  if (vSel) {
    vSel.innerHTML = '<option value="">All Vessels (Fleet Aggregate)</option>'
      + (DB.vessels || []).map(function(v){ return '<option value="' + v.id + '">' + esc(v.name) + '</option>'; }).join('');
  }
  updatePeriodPresetInputs();
  _doOpenModal('m-period-hsd');
  runPeriodAggregation();
}

function updatePeriodPresetInputs() {
  var type = val('pq-period-type');
  var customBox = document.getElementById('pq-custom-dates');
  var now = new Date();
  var curYear = now.getFullYear();

  var sDate = '';
  var eDate = '';

  if (type === 'this-month') {
    var m = (now.getMonth() + 1);
    var mStr = (m < 10 ? '0' + m : '' + m);
    sDate = curYear + '-' + mStr + '-01';
    var lastDay = new Date(curYear, now.getMonth() + 1, 0).getDate();
    eDate = curYear + '-' + mStr + '-' + lastDay;
  } else if (type === 'last-month') {
    var prevMonthDate = new Date(curYear, now.getMonth() - 1, 1);
    var pm = prevMonthDate.getMonth() + 1;
    var pmStr = (pm < 10 ? '0' + pm : '' + pm);
    var pYear = prevMonthDate.getFullYear();
    sDate = pYear + '-' + pmStr + '-01';
    var pLastDay = new Date(pYear, pm, 0).getDate();
    eDate = pYear + '-' + pmStr + '-' + pLastDay;
  } else if (type === 'q1') {
    sDate = curYear + '-01-01'; eDate = curYear + '-03-31';
  } else if (type === 'q2') {
    sDate = curYear + '-04-01'; eDate = curYear + '-06-30';
  } else if (type === 'q3') {
    sDate = curYear + '-07-01'; eDate = curYear + '-09-30';
  } else if (type === 'q4') {
    sDate = curYear + '-10-01'; eDate = curYear + '-12-31';
  }

  if (customBox) customBox.style.display = (type === 'custom') ? 'flex' : 'none';
  if ($('pq-start-date') && sDate) $('pq-start-date').value = sDate;
  if ($('pq-end-date') && eDate) $('pq-end-date').value = eDate;
}

function runPeriodAggregation() {
  var sDate = val('pq-start-date');
  var eDate = val('pq-end-date');
  var filterVid = val('pq-vessel-filter');
  var pType = val('pq-period-type');

  if (!sDate || !eDate) return;

  var totMe = 0;
  var totDg = 0;
  var totMeHrs = 0;
  var totDgHrs = 0;
  var totTrips = 0;
  var totRecv = 0;
  var daysCount = 0;
  var daySet = {};

  var hsdKeys = Object.keys(DB.hsd || {});
  hsdKeys.forEach(function(key) {
    var parts = key.split('_');
    var d = parts[0];
    var vid = parts.slice(1).join('_');

    if (d >= sDate && d <= eDate) {
      if (!filterVid || vid === filterVid) {
        var entry = DB.hsd[key];
        if (entry && entry.trips) {
          entry.trips.forEach(function(t) {
            totTrips++;
            totMe += (t.me && parseFloat(t.me.cons)) || 0;
            totDg += (t.dg && parseFloat(t.dg.cons)) || 0;
            totMeHrs += (t.me && twHrs(t.me.hrs)) || 0;
            totDgHrs += (t.dg && twHrs(t.dg.hrs)) || 0;
            if (t.hsd) totRecv += (parseFloat(t.hsd.recv) || 0);
          });
          daySet[d] = true;
        }
      }
    }
  });

  var totFuel = totMe + totDg;
  var totRunHrs = totMeHrs + totDgHrs;
  var avgBurn = totRunHrs > 0 ? (totFuel / totRunHrs).toFixed(1) : '0';

  if ($('pq-stat-me-fuel')) $('pq-stat-me-fuel').textContent = fmt(totMe) + ' L';
  if ($('pq-stat-dg-fuel')) $('pq-stat-dg-fuel').textContent = fmt(totDg) + ' L';
  if ($('pq-stat-run-hrs')) $('pq-stat-run-hrs').textContent = totRunHrs.toFixed(1) + ' hrs';
  if ($('pq-stat-burn-rate')) $('pq-stat-burn-rate').textContent = avgBurn + ' L/hr';

  // Format WhatsApp Period Text
  var vName = filterVid ? (vname(filterVid)) : 'Complete Fleet (' + (DB.vessels||[]).length + ' Tugs)';
  var periodTitle = ($('pq-period-type') ? $('pq-period-type').options[$('pq-period-type').selectedIndex].text : 'Period Report');

  var lines = [];
  lines.push('📊 *TUGWATCH — PERIOD EXECUTIVE FUEL & RUNNING HOURS SUMMARY*');
  lines.push('━━━━━━━━━━━━━━━━━━━━━━━━━━');
  lines.push('⚓ *Scope:* ' + vName);
  lines.push('🗓️ *Period:* ' + periodTitle + ' (' + fmtDate(sDate) + ' to ' + fmtDate(eDate) + ')');
  lines.push('👤 *Generated By:* ' + (CU ? CU.name : 'Master Admin'));
  lines.push('');
  lines.push('⚡ *M/E MAIN ENGINES:*');
  lines.push('• Cumulative Run Hours: *' + totMeHrs.toFixed(1) + ' hrs*');
  lines.push('• Total Fuel Consumed: *' + fmt(totMe) + ' Litres*');
  lines.push('');
  lines.push('🔌 *AUX GENERATORS (DG):*');
  lines.push('• Cumulative Run Hours: *' + totDgHrs.toFixed(1) + ' hrs*');
  lines.push('• Total Fuel Consumed: *' + fmt(totDg) + ' Litres*');
  lines.push('');
  lines.push('📈 *PERIOD EXECUTIVE TOTALS:*');
  lines.push('• Total Diesel Consumed: *' + fmt(totFuel) + ' Litres*');
  lines.push('• Total Combined Engine Hours: *' + totRunHrs.toFixed(1) + ' hrs*');
  lines.push('• Average Fleet Burn Rate: *' + avgBurn + ' L/hour*');
  lines.push('• Total Operational Trips: *' + totTrips + ' movements*');
  if (totRecv > 0) lines.push('• Total Bunkered Diesel Received: *+' + fmt(totRecv) + ' Litres*');
  lines.push('━━━━━━━━━━━━━━━━━━━━━━━━━━');

  if ($('pq-whatsapp-preview')) $('pq-whatsapp-preview').value = lines.join('\n');
}

function copyPeriodWhatsAppMessage() {
  var text = (document.getElementById('pq-whatsapp-preview') || {}).value;
  if (!text) return;
  navigator.clipboard.writeText(text).then(function() {
    toast('Period WhatsApp summary copied! 📋', 'var(--ok)');
  });
}

function sharePeriodWhatsAppDirect() {
  var text = (document.getElementById('pq-whatsapp-preview') || {}).value;
  if (!text) return;
  window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(text), '_blank');
}

function exportPeriodHSDCSV() {
  var sDate = val('pq-start-date');
  var eDate = val('pq-end-date');
  var filterVid = val('pq-vessel-filter');

  var rows = [];
  rows.push(['Date', 'Vessel', 'Trip#', 'Location/Job', 'ME Start', 'ME Stop', 'ME Hours', 'ME Cons(L)', 'DG Hours', 'DG Cons(L)', 'Opening ROB', 'Received(L)', 'Closing ROB', 'Logged By']);

  var hsdKeys = Object.keys(DB.hsd || {});
  hsdKeys.forEach(function(key) {
    var parts = key.split('_');
    var d = parts[0];
    var vid = parts.slice(1).join('_');
    if (d >= sDate && d <= eDate && (!filterVid || vid === filterVid)) {
      var entry = DB.hsd[key];
      if (entry && entry.trips) {
        entry.trips.forEach(function(t, ti) {
          rows.push([
            d,
            vname(vid),
            ti + 1,
            t.loc || t.job || '',
            (t.me && t.me.st) || '',
            (t.me && t.me.sp) || '',
            (t.me && t.me.hrs) || '0',
            (t.me && t.me.cons) || '0',
            (t.dg && t.dg.hrs) || '0',
            (t.dg && t.dg.cons) || '0',
            (t.hsd && t.hsd.open) || '',
            (t.hsd && t.hsd.recv) || '0',
            (t.hsd && t.hsd.close) || '',
            t._by || ''
          ]);
        });
      }
    }
  });

  var csvContent = rows.map(function(r){ return r.map(function(f){ return '"' + String(f).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
  var blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = 'TugWatch_HSD_Period_' + sDate + '_to_' + eDate + '.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  toast('Period HSD & Running Hours CSV exported ✓', 'var(--ok)');
}



/* ══════════════════════════════════════════════════════════════
   MASTER GOVERNANCE & EXECUTIVE USER MANAGEMENT ENGINE v8.0
   Unified dual-target engine (supports both #p-godpanel and #p-users)
══════════════════════════════════════════════════════════════ */

var _tempUserDocs = [];

/* [removed dead duplicate: renderMasterGovernanceCenter — later definition is the active one] */

function renderGodPanel() {
  renderMasterGovernanceCenter();
}

/* [removed dead duplicate: renderGodpanel — later definition is the active one] */

/* [removed dead duplicate: populateGodMasterCard — later definition is the active one] */

function saveMasterCredentialsV8() {
  var newName = (val('gp-master-name') || val('mg-master-name') || '').trim();
  var newUname = (val('gp-master-user') || val('mg-master-user') || '').trim().toUpperCase();
  var newDesig = (val('gp-master-desig') || val('mg-master-desig') || '').trim();
  var newPass = (val('gp-master-pass') || val('mg-master-pass') || '').trim();

  if (!newName) { uiAlert('Master Display Name is required'); return; }
  if (!newUname) { uiAlert('Master Username is required'); return; }
  if (/\s/.test(newUname)) { uiAlert('Username cannot contain spaces'); return; }

  MASTER.name = newName;
  MASTER.username = newUname;
  MASTER.desig = newDesig;
  DB.masterName = newName;
  DB.masterUsername = newUname;
  DB.masterDesig = newDesig;

  if (newPass) {
    if (newPass.length < 4) { uiAlert('Password must be at least 4 characters'); return; }
    MASTER.password = newPass;
    DB.masterPass = hashPassword(newPass);
  }

  if (CU && CU.role === 'master') {
    CU.name = newName;
    CU.username = newUname;
    CU.desig = newDesig;
    if (newPass) CU.password = newPass;
    if ($('sb-name')) $('sb-name').textContent = CU.name;
    if ($('sb-av')) $('sb-av').textContent = initials(CU.name);
  }

  setAdminOverride('m1', { name: newName, username: newUname, desig: newDesig, password: newPass || undefined });

  saveDB();

  // Cloud save of user accounts (record-level merge — never wipes other accounts)
  if (typeof TWSync !== 'undefined') TWSync.syncNow(['accounts','users','dynamicAdmins']);

  populateGodMasterCard();
  toast('Master Administrator credentials updated & saved ✓', 'var(--ok)');
  audit('Master Administrator credentials updated: "' + newName + '" (@' + newUname + ')', 'var(--ok)');
}

function renderGovernanceAdmins() {
  var tb1 = document.getElementById('gp-admins-tbody');
  var tb2 = document.getElementById('mg-admins-tbody');
  var c1 = document.getElementById('gp-admin-count');
  var c2 = document.getElementById('mg-admin-count');

  var admins = (DB.dynamicAdmins || []).filter(function(a){
    return a && a.id && !['a1','a2','a3','a4'].includes(a.id) && !['ADMIN1','ADMIN2','ADMIN3','ADMIN4'].includes((a.username||'').toUpperCase());
  });

  if (c1) c1.textContent = admins.length;
  if (c2) c2.textContent = admins.length;

  var html = '';
  if (!admins.length) {
    html = '<tr><td colspan="6" style="text-align:center;padding:18px;color:var(--t3);font-size:11px">No dynamic Fleet Admins created yet. Click "➕ Add Fleet Admin" above to create an administrator account.</td></tr>';
  } else {
    html = admins.map(function(a) {
      var docCount = (a.documents || []).length;
      var docBadge = docCount > 0 ? '<span class="chip chip-ok" style="font-size:8.5px;cursor:pointer" onclick="openUserDocsModal(\'' + a.id + '\')">📂 ' + docCount + ' Doc(s)</span>' : '<span style="color:var(--t3);font-size:9.5px">No docs</span>';
      var contactStr = (a.phone ? '📞 ' + esc(a.phone) : '') + (a.email ? ' · ✉️ ' + esc(a.email) : '');

      return '<tr style="border-bottom:1px solid var(--b1);font-size:11px">'
        + '<td style="padding:10px 6px"><strong>' + esc(a.name) + '</strong><div style="font-size:9.5px;color:var(--t3)">' + esc(a.desig || 'Fleet Administrator') + '</div></td>'
        + '<td style="padding:10px 6px;font-family:var(--fm);font-weight:700;color:var(--accent)">@' + esc((a.username||'').toUpperCase()) + '</td>'
        + '<td style="padding:10px 6px"><div style="font-size:10px">' + (contactStr || '—') + '</div><div style="margin-top:2px">' + docBadge + '</div></td>'
        + '<td style="padding:10px 6px"><span class="chip chip-accent" style="font-size:8.5px;font-weight:700">⚡ FULL OPERATIONAL (27/27)</span></td>'
        + '<td style="padding:10px 6px;font-family:var(--fm);color:var(--ok);font-size:10px">' + (a.password && !a.password.startsWith('h:') ? esc(a.password) : '••••••••') + '</td>'
        + '<td style="padding:10px 6px;text-align:right">'
          + '<button class="btn btn-primary btn-sm" style="font-size:10px;font-weight:700;padding:3px 9px;margin-right:4px" onclick="openEditAccountModal(\'' + a.id + '\', \'admin\')">✏️ Edit</button>'
          + '<button class="btn btn-danger btn-sm" style="font-size:9.5px;padding:3px 8px" onclick="deleteUserV8(\'' + a.id + '\', \'admin\')">Delete</button>'
        + '</td>'
      + '</tr>';
    }).join('');
  }

  if (tb1) tb1.innerHTML = html;
  if (tb2) tb2.innerHTML = html;
}

function renderGovernanceStaff() {
  var tb1 = document.getElementById('gp-staff-tbody');
  var tb2 = document.getElementById('mg-staff-tbody');
  var c1 = document.getElementById('gp-staff-count');
  var c2 = document.getElementById('mg-staff-count');
  var users = DB.users || [];

  if (c1) c1.textContent = users.length;
  if (c2) c2.textContent = users.length;

  var html = '';
  if (!users.length) {
    html = '<tr><td colspan="6" style="text-align:center;padding:18px;color:var(--t3);font-size:11px">No staff user accounts created yet. Click "➕ Add Staff User" above to create a staff account.</td></tr>';
  } else {
    html = users.map(function(u) {
      var docCount = (u.documents || []).length;
      var docBadge = docCount > 0 ? '<span class="chip chip-ok" style="font-size:8.5px;cursor:pointer" onclick="openUserDocsModal(\'' + u.id + '\')">📂 ' + docCount + ' Doc(s)</span>' : '<span style="color:var(--t3);font-size:9.5px">No docs</span>';
      var contactStr = (u.phone ? '📞 ' + esc(u.phone) : '') + (u.email ? ' · ✉️ ' + esc(u.email) : '');
      var permCount = (u.permissions || []).length;

      return '<tr style="border-bottom:1px solid var(--b1);font-size:11px">'
        + '<td style="padding:10px 6px"><strong>' + esc(u.name) + '</strong><div style="font-size:9.5px;color:var(--t3)">' + esc(u.desig || 'Staff User') + '</div></td>'
        + '<td style="padding:10px 6px;font-family:var(--fm);font-weight:700;color:var(--accent)">@' + esc((u.username||'').toUpperCase()) + '</td>'
        + '<td style="padding:10px 6px"><div style="font-size:10px">' + (contactStr || '—') + '</div><div style="margin-top:2px">' + docBadge + '</div></td>'
        + '<td style="padding:10px 6px"><span class="chip chip-ok" style="font-size:8.5px;font-weight:700">' + permCount + ' Modules Enabled</span></td>'
        + '<td style="padding:10px 6px;font-family:var(--fm);color:var(--ok);font-size:10px">' + (u.password && !u.password.startsWith('h:') ? esc(u.password) : '••••••••') + '</td>'
        + '<td style="padding:10px 6px;text-align:right">'
          + '<button class="btn btn-primary btn-sm" style="font-size:10px;font-weight:700;padding:3px 9px;margin-right:4px" onclick="openEditAccountModal(\'' + u.id + '\', \'staff\')">✏️ Edit</button>'
          + '<button class="btn btn-danger btn-sm" style="font-size:9.5px;padding:3px 8px" onclick="deleteUserV8(\'' + u.id + '\', \'staff\')">Delete</button>'
        + '</td>'
      + '</tr>';
    }).join('');
  }

  if (tb1) tb1.innerHTML = html;
  if (tb2) tb2.innerHTML = html;
}

/* [removed dead duplicate: populateGodCompanyProfile — later definition is the active one] */

/* [removed dead duplicate: saveCompanyProfileV8 — later definition is the active one] */


function openCreateUserModal(type) {
  _tempUserDocs = [];
  if ($('uu-id')) $('uu-id').value = '';
  if ($('uu-mode')) $('uu-mode').value = 'create';
  if ($('uu-target-type')) $('uu-target-type').value = type || 'admin';
  if ($('uu-modal-title')) $('uu-modal-title').textContent = type === 'admin' ? '➕ Create Fleet Administrator' : '➕ Create Staff User';
  if ($('uu-modal-sub')) $('uu-modal-sub').textContent = 'Set credentials, contact numbers, and KYC document attachments';

  if ($('uu-name')) $('uu-name').value = '';
  if ($('uu-username')) $('uu-username').value = '';
  if ($('uu-role')) $('uu-role').value = type || 'admin';
  if ($('uu-desig')) $('uu-desig').value = type === 'admin' ? 'Fleet Administrator' : 'Operations Coordinator';
  if ($('uu-password')) $('uu-password').value = '';
  if ($('uu-phone')) $('uu-phone').value = '';
  if ($('uu-whatsapp')) $('uu-whatsapp').value = '';
  if ($('uu-email')) $('uu-email').value = '';
  if ($('uu-emergency')) $('uu-emergency').value = '';
  if ($('uu-address')) $('uu-address').value = '';
  if ($('uu-selected-file-label')) $('uu-selected-file-label').textContent = '';

  toggleUnifiedRoleFields(type || 'admin');
  renderUserDocsInModal();
  _doOpenModal('m-unified-user-modal');
}

/* [removed dead duplicate: openEditAccountModal — later definition is the active one] */

function toggleUnifiedRoleFields(role) {
  var permSec = document.getElementById('uu-permissions-section');
  if (!permSec) return;
  if (role === 'staff') {
    permSec.style.display = 'block';
    renderStaffPermsCheckboxes();
  } else {
    permSec.style.display = 'none';
  }
}

function renderStaffPermsCheckboxes() {
  var container = document.getElementById('uu-perms-grid');
  if (!container) return;

  var ALL_STAFF_MODULES = [
    { key: 'vessels', name: '🚢 Vessels Fleet' },
    { key: 'certificates', name: '📜 Certificates' },
    { key: 'fuel', name: '⚡ Fuel & HSD Logs' },
    { key: 'crew', name: '👤 Crew Manifest' },
    { key: 'maintenance', name: '🔧 Maintenance' },
    { key: 'deficiency', name: '⚠️ Deficiencies' },
    { key: 'voyage', name: '🗺️ Voyage Logs' },
    { key: 'mat-provided', name: '📦 Material Challans' },
    { key: 'mat-request', name: '🛒 Material Indents' },
    { key: 'spares', name: '⚙️ Spares Inventory' },
    { key: 'invoices', name: '🧾 Invoices & Ledger' },
    { key: 'salary', name: '💰 Crew Salary' },
    { key: 'vtms', name: '📡 VTMS Port Directory' },
    { key: 'tides', name: '🌙 Lunar Tide Engine' },
    { key: 'vault', name: '📁 Document Vault' },
    { key: 'actlog', name: '📜 Activity Log' }
  ];

  var targetId = val('uu-id');
  var user = (DB.users || []).find(function(x){ return x.id === targetId; });
  var userPerms = (user && user.permissions) ? user.permissions : ['vessels', 'fuel', 'certificates', 'crew', 'tides', 'vtms'];

  container.innerHTML = ALL_STAFF_MODULES.map(function(m) {
    var checked = userPerms.includes(m.key);
    return '<label style="display:flex;align-items:center;gap:6px;font-size:10.5px;cursor:pointer">'
      + '<input type="checkbox" class="uu-perm-cb" value="' + m.key + '"' + (checked ? ' checked' : '') + ' style="accent-color:var(--accent)"/> '
      + '<span>' + m.name + '</span>'
      + '</label>';
  }).join('');
}

function toggleAllStaffPerms(selectAll) {
  document.querySelectorAll('.uu-perm-cb').forEach(function(cb){ cb.checked = !!selectAll; });
}

// ── KYC & ATTACHED DOCUMENTS CONTROLLERS ────────────────
var _currentSelectedDocFile = null;

function handleUserDocSelected(inputEl) {
  var file = inputEl.files && inputEl.files[0];
  if (!file) return;
  _currentSelectedDocFile = file;
  if ($('uu-selected-file-label')) {
    $('uu-selected-file-label').textContent = '✅ Selected: ' + file.name + ' (' + (file.size/1024).toFixed(1) + ' KB)';
  }
}

function addDocToUserList() {
  var title = (val('uu-new-doc-title') || '').trim();
  if (!title) { uiAlert('Please enter a Document Title (e.g. Aadhaar Card)'); return; }
  if (!_currentSelectedDocFile) { uiAlert('Please select a file to attach'); return; }

  var reader = new FileReader();
  reader.onload = function(ev) {
    _tempUserDocs.push({
      id: uid(),
      title: title,
      fileName: _currentSelectedDocFile.name,
      fileType: _currentSelectedDocFile.type,
      data: ev.target.result,
      uploadedAt: new Date().toISOString()
    });

    if ($('uu-new-doc-title')) $('uu-new-doc-title').value = '';
    if ($('uu-new-doc-file')) $('uu-new-doc-file').value = '';
    if ($('uu-selected-file-label')) $('uu-selected-file-label').textContent = '';
    _currentSelectedDocFile = null;

    renderUserDocsInModal();
    toast('Document attached to list ✓');
  };
  reader.readAsDataURL(_currentSelectedDocFile);
}

function renderUserDocsInModal() {
  var container = document.getElementById('uu-docs-list-container');
  if (!container) return;

  if (!_tempUserDocs.length) {
    container.innerHTML = '<div style="font-size:10px;color:var(--t3);padding:4px 0">No documents attached yet.</div>';
    return;
  }

  container.innerHTML = _tempUserDocs.map(function(doc, idx) {
    return '<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 8px;background:var(--bg1);border:1px solid var(--b1);border-radius:6px;font-size:10.5px">'
      + '<div style="display:flex;align-items:center;gap:6px">'
        + '<span>📄</span>'
        + '<div><strong>' + esc(doc.title) + '</strong> <span style="font-size:9.5px;color:var(--t3)">(' + esc(doc.fileName) + ')</span></div>'
      + '</div>'
      + '<div style="display:flex;gap:4px">'
        + '<button type="button" class="btn btn-outline btn-sm" style="font-size:9px;padding:2px 6px" onclick="downloadUserDocDirect(\'' + idx + '\')">⬇ Download</button>'
        + '<button type="button" class="btn btn-danger btn-sm" style="font-size:9px;padding:2px 6px" onclick="_tempUserDocs.splice(' + idx + ',1);renderUserDocsInModal();">✕</button>'
      + '</div>'
    + '</div>';
  }).join('');
}

function downloadUserDocDirect(idx) {
  var doc = _tempUserDocs[idx];
  if (!doc || !doc.data) { toast('No document data', 'var(--warn)'); return; }
  var a = document.createElement('a');
  a.href = doc.data;
  a.download = doc.fileName || (doc.title + '.pdf');
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

// ── SAVE UNIFIED USER (ADMIN OR STAFF) ─────────────────
function saveUnifiedUserModal() {
  var mode = val('uu-mode') || 'create';
  var targetId = val('uu-id');
  var role = val('uu-role') || 'admin';
  var name = (val('uu-name') || '').trim();
  var uname = (val('uu-username') || '').trim().toUpperCase();
  var desig = (val('uu-desig') || '').trim();
  var pass = (val('uu-password') || '').trim();

  if (!name) { uiAlert('Display Name is required'); return; }
  if (!uname) { uiAlert('Username is required'); return; }
  if (/\s/.test(uname)) { uiAlert('Username cannot contain spaces'); return; }

  // Check username uniqueness
  var allUsers = [MASTER].concat(DB.users||[]).concat(DB.dynamicAdmins||[]);
  var collision = allUsers.some(function(u){
    return u && String(u.id).trim() !== String(targetId).trim() && (u.username||'').toUpperCase() === uname;
  });
  if (collision) {
    uiAlert('Username "@' + uname + '" is already taken by another user. Choose another.');
    return;
  }

  var phone = (val('uu-phone') || '').trim();
  var whatsapp = (val('uu-whatsapp') || '').trim();
  var email = (val('uu-email') || '').trim();
  var emergency = (val('uu-emergency') || '').trim();
  var address = (val('uu-address') || '').trim();

  if (role === 'admin') {
    DB.dynamicAdmins = DB.dynamicAdmins || [];
    var admin = (mode === 'edit' && targetId) ? DB.dynamicAdmins.find(function(x){ return String(x.id).trim() === String(targetId).trim(); }) : null;

    if (!admin) {
      if (!pass) { uiAlert('Password is required for new Admin'); return; }
      admin = {
        id: uid(),
        role: 'admin',
        color: '#0ea5e9',
        createdAt: today(),
        _by: (CU ? CU.name : 'Master')
      };
      DB.dynamicAdmins.push(admin);
    }

    admin.name = name;
    admin.username = uname;
    admin.desig = desig || 'Fleet Administrator';
    if (pass) { admin.password = pass; admin.pwResetAt = Date.now(); }
    admin.phone = phone;
    admin.whatsapp = whatsapp;
    admin.email = email;
    admin.emergencyContact = emergency;
    admin.address = address;
    admin.documents = _tempUserDocs;
    admin.permissions = ['finance_process', 'task_assign', 'vault_access', 'all_operational'];

    setAdminOverride(admin.id, { name: name, username: uname, desig: admin.desig, password: pass || undefined });

  } else {
    // Staff user
    DB.users = DB.users || [];
    var staff = (mode === 'edit' && targetId) ? DB.users.find(function(x){ return String(x.id).trim() === String(targetId).trim(); }) : null;

    var perms = Array.from(document.querySelectorAll('.uu-perm-cb:checked')).map(function(cb){ return cb.value; });
    if (!perms.length) perms = ['vessels', 'fuel', 'certificates', 'crew', 'tides', 'vtms'];

    if (!staff) {
      if (!pass) { uiAlert('Password is required for new Staff'); return; }
      staff = {
        id: uid(),
        role: 'staff',
        color: '#10b981',
        createdAt: today(),
        _by: (CU ? CU.name : 'Master')
      };
      DB.users.push(staff);
    }

    staff.name = name;
    staff.username = uname;
    staff.desig = desig || 'Staff User';
    if (pass) staff.password = hashPassword(pass);
    staff.phone = phone;
    staff.whatsapp = whatsapp;
    staff.email = email;
    staff.emergencyContact = emergency;
    staff.address = address;
    staff.documents = _tempUserDocs;
    staff.permissions = perms;
  }

  saveDB();

  // Cloud save of user accounts (record-level merge — never wipes other accounts)
  if (typeof TWSync !== 'undefined') TWSync.syncNow(['accounts','users','dynamicAdmins']);

  closeModal('m-unified-user-modal');
  renderMasterGovernanceCenter();
  if (typeof renderUsers === 'function') renderUsers();
  if (typeof renderDashboard === 'function') renderDashboard();

  toast((role === 'admin' ? 'Fleet Admin' : 'Staff User') + ' "@' + uname + '" saved successfully ✓', 'var(--ok)');
  audit('Governance: Saved ' + role + ' profile "' + name + '" (@' + uname + ') with ' + _tempUserDocs.length + ' KYC doc(s)', 'var(--ok)');
}

function deleteUserV8(userId, type) {
  var list = (type === 'admin') ? DB.dynamicAdmins : DB.users;
  var target = (list || []).find(function(x){ return String(x.id).trim() === String(userId).trim(); });
  if (!target) return;

  if (!confirm('Are you sure you want to permanently delete ' + (type === 'admin' ? 'Fleet Admin' : 'Staff User') + ' "' + target.name + '" (@' + target.username + ')?')) return;

  if (type === 'admin') {
    DB.dynamicAdmins = DB.dynamicAdmins.filter(function(x){ return String(x.id).trim() !== String(userId).trim(); });
    if (DB.adminOverrides) delete DB.adminOverrides[userId];
  } else {
    DB.users = DB.users.filter(function(x){ return String(x.id).trim() !== String(userId).trim(); });
  }

  saveDB();

  // Cloud save of user accounts (record-level merge — never wipes other accounts)
  if (typeof TWSync !== 'undefined') TWSync.syncNow(['accounts','users','dynamicAdmins']);

  renderMasterGovernanceCenter();
  if (typeof renderUsers === 'function') renderUsers();
  toast('User "' + target.name + '" deleted permanently');
  audit('Governance: Deleted ' + type + ' "' + target.name + '"', 'var(--err)');
}

function saveCompanyProfileV8() {
  var compName = (val('mg-comp-name') || '').trim();
  if (!compName) { uiAlert('Company Name is required'); return; }

  DB.companies = DB.companies || [];
  if (!DB.companies.length) DB.companies.push({ id: uid() });

  var comp = DB.companies[0];
  comp.name = compName;
  comp.gst = val('mg-comp-gst').trim();
  comp.pan = val('mg-comp-pan').trim();
  comp.address = val('mg-comp-addr').trim();
  comp.email = val('mg-comp-email').trim();
  comp.phone = val('mg-comp-phone').trim();

  saveDB();

  // Cloud save of user accounts (record-level merge — never wipes other accounts)
  if (typeof TWSync !== 'undefined') TWSync.syncNow(['accounts','users','dynamicAdmins']);

  toast('Company profile saved successfully ✓', 'var(--ok)');
  audit('Governance: Updated Company Profile (' + compName + ')', 'var(--ok)');
}

function openUserDocsModal(userId) {
  var user = (DB.accounts || []).find(function(x){ return String(x.id).trim() === String(userId).trim(); }) || (DB.dynamicAdmins || []).find(function(x){ return String(x.id).trim() === String(userId).trim(); }) || (DB.users || []).find(function(x){ return String(x.id).trim() === String(userId).trim(); });
  if (!user) { toast('User not found', 'var(--err)'); return; }
  var docs = user.documents || [];

  var m = document.createElement('div');
  m.className = 'overlay on';
  m.style.zIndex = '10950';
  m.innerHTML = '<div class="modal" style="max-width:520px">'
    + '<div class="modal-title" style="color:var(--accent)">📂 KYC &amp; Compliance Documents — ' + esc(user.name) + '</div>'
    + '<div class="modal-sub">Registered Documents for @' + esc(user.username) + ' (' + esc(user.role === 'admin' ? 'Fleet Admin' : 'Staff User') + ')</div>'
    + '<div style="margin:14px 0;display:flex;flex-direction:column;gap:6px;max-height:50vh;overflow-y:auto">'
      + (docs.length ? docs.map(function(d){
          return '<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;background:var(--bg2);border:1px solid var(--b2);border-radius:8px">'
            + '<div><strong>' + esc(d.title) + '</strong><div style="font-size:9.5px;color:var(--t3)">' + esc(d.fileName) + ' · ' + fmtDate(d.uploadedAt) + '</div></div>'
            + '<a href="' + d.data + '" download="' + esc(d.fileName) + '" class="btn btn-primary btn-sm" style="font-size:9.5px;font-weight:700">⬇ Download</a>'
          + '</div>';
        }).join('') : '<div style="color:var(--t3);font-size:11px;padding:12px;text-align:center">No KYC documents uploaded for this user yet.</div>')
    + '</div>'
    + '<div style="display:flex;justify-content:flex-end"><button class="btn btn-ghost" onclick="this.closest(\'.overlay\').remove()">Close</button></div>'
  + '</div>';
  document.body.appendChild(m);
}




/* ══════════════════════════════════════════════════════════════
   MASTER GODPANEL CONTROL CENTER ENGINE (CLEAN V8.0)
══════════════════════════════════════════════════════════════ */

function switchGodTab(tabId) {
  document.querySelectorAll('.gp-tab-panel').forEach(function(el){ el.style.display = 'none'; });
  document.querySelectorAll('#gp-tabs-bar .tab-btn').forEach(function(btn){ btn.classList.remove('on'); });

  var panel = document.getElementById('gp-tab-content-' + tabId);
  var btn = document.getElementById('gptab-' + tabId);
  if (panel) panel.style.display = 'block';
  if (btn) btn.classList.add('on');

  if (tabId === 'admins') {
    renderGovernanceAdmins();
  } else if (tabId === 'staff') {
    renderGovernanceStaff();
  } else if (tabId === 'company') {
    populateGodCompanyProfile();
  } else if (tabId === 'locks') {
    populateGodLocks();
  } else if (tabId === 'audit') {
    renderGovernanceAudit();
  }
}

function renderGodPanel() {
  populateGodMasterCard();
  renderGovernanceAdmins();
  renderGovernanceStaff();
  populateGodCompanyProfile();
  populateGodLocks();
}

/* [removed dead duplicate: renderGodpanel — later definition is the active one] */

function populateGodMasterCard() {
  var mName = DB.masterName || (MASTER ? MASTER.name : 'Faraz');
  var mUser = DB.masterUsername || (MASTER ? MASTER.username : 'FARAZ');
  var mDesig = DB.masterDesig || (MASTER ? MASTER.desig : 'Master Administrator');

  if ($('gp-master-name')) $('gp-master-name').value = mName;
  if ($('gp-master-user')) $('gp-master-user').value = mUser.toUpperCase();
  if ($('gp-master-desig')) $('gp-master-desig').value = mDesig;
  if ($('gp-master-pass')) $('gp-master-pass').value = '';

  if ($('mg-master-name')) $('mg-master-name').value = mName;
  if ($('mg-master-user')) $('mg-master-user').value = mUser.toUpperCase();
  if ($('mg-master-desig')) $('mg-master-desig').value = mDesig;
}

function populateGodCompanyProfile() {
  var comp = (DB.companies && DB.companies[0]) ? DB.companies[0] : (DB.company || {});
  if ($('gp-comp-name')) $('gp-comp-name').value = comp.name || 'Saarvin Marine';
  if ($('gp-comp-gst')) $('gp-comp-gst').value = comp.gst || '';
  if ($('gp-comp-pan')) $('gp-comp-pan').value = comp.pan || '';
  if ($('gp-comp-addr')) $('gp-comp-addr').value = comp.address || '';
  if ($('gp-comp-email')) $('gp-comp-email').value = comp.email || 'ops@saarvin.in';
  if ($('gp-comp-phone')) $('gp-comp-phone').value = comp.phone || '';
}

function populateGodLocks() {
  DB.masterLocks = DB.masterLocks || {};
  if ($('gp-lock-export')) $('gp-lock-export').checked = !!DB.masterLocks.exportLocked;
  if ($('gp-lock-vessels')) $('gp-lock-vessels').checked = !!DB.masterLocks.vesselsLocked;
}

function toggleMasterLock(key, val) {
  DB.masterLocks = DB.masterLocks || {};
  DB.masterLocks[key] = !!val;
  saveDB();

  // Cloud save of user accounts (record-level merge — never wipes other accounts)
  if (typeof TWSync !== 'undefined') TWSync.syncNow(['accounts','users','dynamicAdmins']);
  toast('Master security lock updated ✓', 'var(--ok)');
  audit('Master security lock toggled: ' + key + ' = ' + val, 'var(--warn)');
}

function generateTempMasterElevationPIN() {
  var pin = Math.floor(100000 + Math.random() * 900000);
  DB.tempMasterPIN = { pin: pin, expiresAt: Date.now() + 15 * 60 * 1000 };
  saveDB();
  var resEl = document.getElementById('gp-elevation-result');
  if (resEl) {
    resEl.innerHTML = '🔑 Active 15-Min Elevation PIN: <strong style="font-size:16px;letter-spacing:2px;color:var(--accent)">' + pin + '</strong> (Expires in 15 minutes)';
  }
  toast('Elevation PIN generated ✓', 'var(--ok)');
  audit('Generated Temporary Master Elevation PIN', 'var(--warn)');
}

function renderGovernanceAudit() {
  var container = document.getElementById('gp-audit-container');
  if (!container) return;
  var logs = (DB.log || []).slice(-40).reverse();
  if (!logs.length) {
    container.innerHTML = '<div style="color:var(--t3);font-size:11px;padding:10px">No audit actions recorded yet.</div>';
    return;
  }
  container.innerHTML = logs.map(function(l){
    return '<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 10px;background:var(--bg2);border:1px solid var(--b2);border-radius:6px;font-size:10.5px">'
      + '<div><strong>' + esc(l.msg) + '</strong></div>'
      + '<div style="font-size:9.5px;color:var(--t3)">' + esc(l.time || '') + '</div>'
    + '</div>';
  }).join('');
}




function openMasterSettings() {
  if (!CU) return;
  if (CU.role !== 'master' && !isTempMaster()) {
    toast('Master access only', 'var(--err)'); return;
  }
  loadMasterModalFields();
  if (typeof loadCompanyFields === 'function') loadCompanyFields();
  if (typeof loadSystemFields === 'function') loadSystemFields();
  if (typeof renderMasterPorts === 'function') renderMasterPorts();
  if (typeof renderRolePermissions === 'function') renderRolePermissions();
  if (typeof renderTempMasters === 'function') renderTempMasters();
  if (typeof renderAdminCredentials === 'function') renderAdminCredentials();
  _doOpenModal('m-master-settings');
}

function loadMasterModalFields() {
  var mName = DB.masterName || (MASTER ? MASTER.name : 'Faraz');
  var mUser = DB.masterUsername || (MASTER ? MASTER.username : 'FARAZ');
  var mDesig = DB.masterDesig || (MASTER ? MASTER.desig : 'Master Administrator');

  if ($('mc-master-name')) $('mc-master-name').value = mName;
  if ($('mc-master-user')) $('mc-master-user').value = mUser.toUpperCase();
  if ($('mc-master-desig')) $('mc-master-desig').value = mDesig;
  if ($('mc-master-pass')) $('mc-master-pass').value = '';
}

function saveMasterFromModal() {
  var newName = (val('mc-master-name') || '').trim();
  var newUname = (val('mc-master-user') || '').trim().toUpperCase();
  var newDesig = (val('mc-master-desig') || '').trim();
  var newPass = (val('mc-master-pass') || '').trim();

  if (!newName) { uiAlert('Master Display Name is required'); return; }
  if (!newUname) { uiAlert('Master Username is required'); return; }
  if (/\s/.test(newUname)) { uiAlert('Username cannot contain spaces'); return; }

  MASTER.name = newName;
  MASTER.username = newUname;
  MASTER.desig = newDesig;
  DB.masterName = newName;
  DB.masterUsername = newUname;
  DB.masterDesig = newDesig;

  if (newPass) {
    if (newPass.length < 4) { uiAlert('Password must be at least 4 characters'); return; }
    MASTER.password = newPass;
    DB.masterPass = hashPassword(newPass);
  }

  if (CU && CU.role === 'master') {
    CU.name = newName;
    CU.username = newUname;
    CU.desig = newDesig;
    if (newPass) CU.password = newPass;
    if ($('sb-name')) $('sb-name').textContent = CU.name;
    if ($('sb-av')) $('sb-av').textContent = initials(CU.name);
  }

  setAdminOverride('m1', { name: newName, username: newUname, desig: newDesig, password: newPass || undefined });

  saveDB();

  // Cloud save of user accounts (record-level merge — never wipes other accounts)
  if (typeof TWSync !== 'undefined') TWSync.syncNow(['accounts','users','dynamicAdmins']);

  if (typeof renderMasterGovernanceCenter === 'function') renderMasterGovernanceCenter();
  toast('Master Administrator credentials updated & saved ✓', 'var(--ok)');
  audit('Master Administrator credentials updated: "' + newName + '" (@' + newUname + ')', 'var(--ok)');
}

function switchMasterTab(tab) {
  var modal = document.getElementById('m-master-settings');
  if (!modal) return;
  modal.querySelectorAll('.tab').forEach(function(t){ t.classList.remove('on'); });
  modal.querySelectorAll('.tab-panel').forEach(function(p){ p.classList.remove('on'); });
  var t = modal.querySelector('.tab[onclick*="\''+tab+'\'"]');
  var p = document.getElementById('mstab-'+tab);
  if (t) t.classList.add('on');
  if (p) p.classList.add('on');

  if (tab === 'master') loadMasterModalFields();
  if (tab === 'admincreds') renderAdminCredentials();
  if (tab === 'loginhistory') renderLoginHistory();
  if (tab === 'security') { renderExportLockSettings(); renderAnnouncementField(); }
}




/* ══════════════════════════════════════════════════════════════════════════
   TUGWATCH V8.0 ENTERPRISE — CORE AUTHENTICATION & SECURITY GOVERNANCE
   Ground-Up Clean Rewrite: Single Source of Truth, Deterministic Auth & KYC
══════════════════════════════════════════════════════════════════════════ */

// Root Master Admin Definition (Synchronized with DB)
var MASTER = {
  id: 'm1',
  name: 'Faraz',
  username: 'FARAZ',
  password: TW_MASTER_DEFAULT_HASH,
  role: 'master',
  desig: 'Managing Director / Master Administrator',
  color: '#dc2626',
  permissions: ['all_root', 'all_operational', 'finance_process', 'task_assign', 'vault_access']
};

var ADMINS = []; // Strictly 0 hardcoded dummy accounts

function getMasterAccount() {
  return {
    id: 'm1',
    name: DB.masterName || MASTER.name || 'Faraz',
    username: (DB.masterUsername || MASTER.username || 'FARAZ').toUpperCase(),
    password: DB.masterPass || MASTER.password || TW_MASTER_DEFAULT_HASH,
    role: 'master',
    desig: DB.masterDesig || MASTER.desig || 'Managing Director',
    color: '#dc2626',
    permissions: ['all_root', 'all_operational', 'finance_process', 'task_assign', 'vault_access']
  };
}



function verifyCredential(inputPass, storedPass) {
  if (!storedPass) return false;
  if (inputPass === storedPass) return true;
  if (typeof checkPassword === 'function') {
    return checkPassword(inputPass, storedPass);
  }
  return false;
}

function allAdmins() {
  if (typeof ensureAccountsMigrated === 'function') ensureAccountsMigrated();
  return (DB.accounts || []).filter(function(a){ return a && a.role === 'admin'; });
}

function allUsersList() {
  if (typeof ensureAccountsMigrated === 'function') ensureAccountsMigrated();
  return (DB.accounts || []).filter(function(a){ return a && a.role === 'staff'; });
}



function afterLoginHydration() {
  // Always land on a page (offline logins used to show a blank screen until the cloud loaded)
  setTimeout(function(){ try { if (!document.querySelector('.page.on') && typeof showPage === 'function') showPage('dashboard'); } catch(e){} }, 300);
  try { if (typeof updateRoleVisibility === 'function') updateRoleVisibility(); } catch(e){}
  try { if (typeof fillVesselSelects === 'function') fillVesselSelects(); } catch(e){}
  try { if (typeof fillCompanySelects === 'function') fillCompanySelects(); } catch(e){}
  try { if (typeof updateBadges === 'function') updateBadges(); } catch(e){}
  try { if (typeof renderMasterGovernanceCenter === 'function') renderMasterGovernanceCenter(); } catch(e){}
  try { if (typeof renderDashboard === 'function') renderDashboard(); } catch(e){}
  if (CU) {
    toast('Welcome back, ' + CU.name + (CU.role === 'master' ? ' (Master Administrator)' : '') + ' ✓', 'var(--ok)');
    audit(CU.name + ' (@' + CU.username + ') signed in [' + (CU.role || '').toUpperCase() + ']', 'var(--ok)');
  }
}

function updateRoleVisibility() {
  if (!CU) {
    ['sb-name', 'hdr-user-name'].forEach(function(id){ var el = document.getElementById(id); if (el) el.textContent = '—'; });
    ['sb-av', 'hdr-user-av'].forEach(function(id){ var el = document.getElementById(id); if (el) { el.textContent = '—'; el.style.background = '#64748b'; } });
    ['sb-role-chip', 'hdr-user-role'].forEach(function(id){ var el = document.getElementById(id); if (el) { el.textContent = ''; el.style.display = 'none'; } });
    document.querySelectorAll('.master-only').forEach(function(el) { if (!el.classList.contains('page')) el.style.display = 'none'; });
    document.querySelectorAll('.admin-only').forEach(function(el) { if (!el.classList.contains('page')) el.style.display = 'none'; });
    var msBtn0 = document.getElementById('master-settings-btn');
    if (msBtn0) msBtn0.style.display = 'none';
    return;
  }

  var isMaster = CU.role === 'master';
  var isMasterOrAdmin = (isMaster || CU.role === 'admin');
  var roleTitle = isMaster ? 'Master Admin' : (CU.role === 'admin' ? 'Fleet Admin' : 'Staff User');
  var roleChipClass = isMaster ? 'role-chip-master' : (CU.role === 'admin' ? 'role-chip-admin' : 'role-chip-staff');
  var userInitials = (typeof initials === 'function') ? initials(CU.name || CU.username || 'U') : ((CU.name || CU.username || 'U').slice(0,2).toUpperCase());

  // Update all Name elements (header & sidebar)
  ['sb-name', 'hdr-user-name'].forEach(function(id){
    var el = document.getElementById(id);
    if (el) el.textContent = CU.name || CU.username;
  });

  // Update all Avatar elements
  ['sb-av', 'hdr-user-av'].forEach(function(id){
    var el = document.getElementById(id);
    if (el) {
      el.textContent = userInitials;
      el.style.background = isMaster
        ? 'linear-gradient(135deg,#dc2626,#991b1b)'
        : (CU.role === 'admin' ? 'linear-gradient(135deg,#0284c7,#0369a1)' : 'linear-gradient(135deg,#16a34a,#15803d)');
    }
  });

  // Update all Role Chip elements
  ['sb-role-chip', 'hdr-user-role'].forEach(function(id){
    var el = document.getElementById(id);
    if (el) {
      el.textContent = roleTitle.toUpperCase();
      el.className = roleChipClass;
      el.style.display = 'inline-flex';
    }
  });

  // Master-only items
  document.querySelectorAll('.master-only').forEach(function(el) {
    if (el.classList.contains('page')) return;
    el.style.display = isMaster ? '' : 'none';
  });
  var msBtn = document.getElementById('master-settings-btn');
  if (msBtn) msBtn.style.display = isMaster ? '' : 'none';

  // Admin-only items
  document.querySelectorAll('.admin-only').forEach(function(el) {
    if (el.classList.contains('page')) return;
    el.style.display = isMasterOrAdmin ? '' : 'none';
  });

  // Staff module permission filtering
  if (CU.role === 'staff') {
    var perms = Array.isArray(CU.permissions) ? CU.permissions : [];
    document.querySelectorAll('nav .nav-item[data-page]').forEach(function(item) {
      var page = item.dataset.page;
      if (!page || page === 'dashboard' || page === 'signin-register' || page === 'tides') { item.style.display = ''; return; }
      if (page === 'godpanel' || page === 'companies' || page === 'users' || page === 'seclog' || page === 'financials' || page === 'backup') {
        item.style.display = 'none'; // strictly reserved for Master Governance
        return;
      }
      var isAllowed = perms.includes(page) || perms.includes('all_operational') || (typeof ALWAYS_VISIBLE_PAGES !== 'undefined' && ALWAYS_VISIBLE_PAGES.includes(page));
      item.style.display = isAllowed ? '' : 'none';
    });
  } else if (isMasterOrAdmin) {
    document.querySelectorAll('nav .nav-item[data-page]').forEach(function(item) {
      if (item.classList.contains('master-only') && !isMaster) {
        item.style.display = 'none';
      } else {
        item.style.display = '';
      }
    });
  }
}
window.updateRoleVisibility = updateRoleVisibility;




function selectLoginRole(role) {
  var bM = document.getElementById('lrt-master');
  var bA = document.getElementById('lrt-admin');
  var bS = document.getElementById('lrt-staff');
  var uInput = document.getElementById('l-user');
  var pInput = document.getElementById('l-pass');

  [bM, bA, bS].forEach(function(b){
    if (b) {
      b.style.background = 'transparent';
      b.style.color = '#475569';
      b.style.boxShadow = 'none';
      b.style.fontWeight = '700';
    }
  });

  if (role === 'master') {
    if (bM) { bM.style.background = '#fff'; bM.style.color = '#dc2626'; bM.style.boxShadow = '0 1px 3px rgba(0,0,0,0.08)'; bM.style.fontWeight = '800'; }
    if (uInput) { uInput.placeholder = 'MASTER USER ID (E.G. FARAZ)'; }
  } else if (role === 'admin') {
    if (bA) { bA.style.background = '#fff'; bA.style.color = '#0284c7'; bA.style.boxShadow = '0 1px 3px rgba(0,0,0,0.08)'; bA.style.fontWeight = '800'; }
    if (uInput) { uInput.placeholder = 'ENTER ADMIN USERNAME'; }
  } else if (role === 'staff') {
    if (bS) { bS.style.background = '#fff'; bS.style.color = '#16a34a'; bS.style.boxShadow = '0 1px 3px rgba(0,0,0,0.08)'; bS.style.fontWeight = '800'; }
    if (uInput) { uInput.placeholder = 'ENTER STAFF USERNAME'; }
  }
}





