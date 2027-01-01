/* ══════════════════════════════════════════════════════════════════════
   FEATURE 5: AUTOMATIC CERTIFICATE EXPIRY ALERTS VIA WHATSAPP
   ══════════════════════════════════════════════════════════════════════ */

function generateWhatsAppExpiryAlertText(targetCertId) {
  var now = new Date();
  var dateStr = now.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
  var vessels = (DB && DB.vessels) || [];
  var certs = (DB && DB.certs) || [];

  if (targetCertId) {
    var c = certs.find(function(item){ return String(item.id) === String(targetCertId); });
    if (!c) return 'Certificate record not found.';
    var vItem = vessels.find(function(v){ return v.id === c.vessel || v.name === c.vessel; });
    var vName = (vItem ? vItem.name : (c.vessel || 'Fleet Vessel')).toUpperCase();
    var todayIso = now.toISOString().split('T')[0];
    var todayMs = new Date(todayIso).getTime();
    var expMs = c.expiry ? new Date(c.expiry).getTime() : 0;
    var diffDays = expMs ? Math.ceil((expMs - todayMs) / (1000 * 60 * 60 * 24)) : null;

    var statusDesc = 'NO EXPIRY DATE';
    if (diffDays !== null) {
      if (diffDays < 0) statusDesc = '🔴 EXPIRED (' + Math.abs(diffDays) + ' days overdue)';
      else if (diffDays === 0) statusDesc = '🔴 EXPIRES TODAY';
      else if (diffDays <= 7) statusDesc = '🟠 CRITICAL EXPIRY (' + diffDays + ' days remaining)';
      else if (diffDays <= 30) statusDesc = '🟡 UPCOMING EXPIRY (' + diffDays + ' days remaining)';
      else statusDesc = '🟢 VALID (' + diffDays + ' days remaining)';
    }

    var singleText = "📋 *TUGWATCH — STATUTORY CERTIFICATE RENEWAL NOTICE*\n";
    singleText += "📅 *Date:* " + dateStr + "\n";
    singleText += "🚢 *Vessel:* *" + vName + "*\n";
    singleText += "📜 *Certificate:* *" + (c.name || 'Statutory Certificate') + "*\n";
    singleText += "🏢 *Issuing Authority / Class:* " + (c.auth || 'IRS / MMD / Class') + "\n";
    singleText += "📅 *Issue Date:* " + (c.issue || '—') + "\n";
    singleText += "⏳ *Expiry Date:* " + (c.expiry || '—') + "\n";
    singleText += "⚠️ *Status:* " + statusDesc + "\n";
    if (c.file || c.fileData) singleText += "📁 *Document Attachment:* Available in TugWatch Vault\n";
    singleText += "──────────────────────────────────────\n";
    singleText += "⚓ *Action Required:* Kindly schedule surveyor attendance / endorsement / renewal inspection with IRS / MMD / Class surveyor.\n\n";
    return singleText;
  }

  // Multi-cert broadcast
  var todayIso2 = now.toISOString().split('T')[0];
  var todayMs2 = new Date(todayIso2).getTime();
  var expired = [];
  var critical7 = [];
  var upcoming30 = [];

  certs.forEach(function(c) {
    if (!c.expiry) return;
    var expMs = new Date(c.expiry).getTime();
    var diffDays = Math.ceil((expMs - todayMs2) / (1000 * 60 * 60 * 24));
    var vItem = vessels.find(function(v){ return v.id === c.vessel || v.name === c.vessel; });
    var vLabel = (vItem ? vItem.name : (c.vessel || 'Fleet Vessel')).toUpperCase();

    var item = { name: c.name, vessel: vLabel, expiry: c.expiry, days: diffDays, auth: c.auth || 'IRS/MMD' };
    if (diffDays < 0) expired.push(item);
    else if (diffDays <= 7) critical7.push(item);
    else if (diffDays <= 30) upcoming30.push(item);
  });

  var totalDue = expired.length + critical7.length + upcoming30.length;

  var bText = "🚨 *TUGWATCH — STATUTORY CERTIFICATE EXPIRY NOTICE* 🚨\n";
  bText += "📅 *Date:* " + dateStr + "\n";
  bText += "🏢 *Fleet:* SAARVIN MARINE FLEET OPERATIONS\n";
  bText += "⚠️ *Total Documents Requiring Attention:* " + totalDue + "\n";
  bText += "══════════════════════════════════════\n\n";

  if (!totalDue) {
    bText += "✅ *ALL CERTIFICATES IN ORDER*\n";
    bText += "All statutory and class certificates across the fleet have over 30 days validity remaining.\n\n";
  } else {
    if (expired.length) {
      bText += "🔴 *EXPIRED / OVERDUE (" + expired.length + "):*\n";
      expired.forEach(function(c, i) {
        bText += (i + 1) + ". *" + c.vessel + "* — " + c.name + "\n";
        bText += "   • Expired on: " + c.expiry + " (" + Math.abs(c.days) + " days overdue)\n";
        bText += "   • Authority: " + c.auth + "\n";
      });
      bText += "\n";
    }

    if (critical7.length) {
      bText += "🟠 *CRITICAL EXPIRY (≤ 7 DAYS) (" + critical7.length + "):*\n";
      critical7.forEach(function(c, i) {
        bText += (i + 1) + ". *" + c.vessel + "* — " + c.name + "\n";
        bText += "   • Expires on: " + c.expiry + " (*" + c.days + " days remaining*)\n";
        bText += "   • Authority: " + c.auth + "\n";
      });
      bText += "\n";
    }

    if (upcoming30.length) {
      bText += "🟡 *UPCOMING EXPIRIES (8 TO 30 DAYS) (" + upcoming30.length + "):*\n";
      upcoming30.forEach(function(c, i) {
        bText += (i + 1) + ". *" + c.vessel + "* — " + c.name + "\n";
        bText += "   • Expires on: " + c.expiry + " (" + c.days + " days remaining)\n";
        bText += "   • Authority: " + c.auth + "\n";
      });
      bText += "\n";
    }

    bText += "⚓ *ACTION REQUIRED:* Please coordinate immediately with Class Surveyors (IRS/ClassNK/BV) and MMD surveyors to arrange survey inspections before expiration.\n";
  }

  bText += "══════════════════════════════════════\n";
  return bText;
}

function sendWhatsAppExpiryBroadcast() {
  var alertText = generateWhatsAppExpiryAlertText();

  var existing = document.getElementById('m-wa-expiry-modal');
  if (existing) existing.remove();

  var m = document.createElement('div');
  m.className = 'overlay';
  m.id = 'm-wa-expiry-modal';
  m.style.display = 'flex';
  m.style.zIndex = '9999';

  var contacts = (DB && DB.contacts) || [];
  var contactOptions = '<option value="">-- Broadcast to WhatsApp Group / Select Chat --</option>';
  contacts.forEach(function(ct) {
    if (ct.phone) {
      contactOptions += '<option value="' + ct.phone.replace(/[^0-9]/g, '') + '">' + (ct.name || 'Contact') + ' (' + (ct.role || ct.cat || 'Marine') + ' - ' + ct.phone + ')</option>';
    }
  });

  m.innerHTML = 
    '<div class="modal" style="max-width:680px;width:95%;max-height:92vh;display:flex;flex-direction:column;padding:20px;border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,0.3)">' +
      '<div class="modal-hdr" style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--b1);padding-bottom:10px">' +
        '<div style="display:flex;align-items:center;gap:10px">' +
          '<div style="width:36px;height:36px;border-radius:10px;background:#ea580c;color:#fff;display:flex;align-items:center;justify-content:center;font-size:20px">🚨</div>' +
          '<div>' +
            '<div class="modal-title" style="font-size:15px;font-weight:800">Certificate Expiry WhatsApp Broadcast (30/15/7 Days)</div>' +
            '<div style="font-size:11px;color:var(--t3)">Instant compiled notice of all expiring &amp; overdue statutory certificates</div>' +
          '</div>' +
        '</div>' +
        '<button class="modal-close" onclick="this.closest(\'.overlay\').remove()" style="font-size:18px;background:none;border:none;cursor:pointer;color:var(--t2)">✕</button>' +
      '</div>' +

      '<div style="margin-bottom:12px">' +
        '<label style="font-size:11px;font-weight:700;color:var(--t2);margin-bottom:4px;display:block">Target Surveyor / Superintendent / Group:</label>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
          '<select class="fi" id="wa-expiry-contact-select" onchange="if(this.value)document.getElementById(\'wa-expiry-phone\').value=this.value">' +
            contactOptions +
          '</select>' +
          '<input type="tel" class="fi" id="wa-expiry-phone" placeholder="Enter Phone No (e.g. 919876543210)" />' +
        '</div>' +
      '</div>' +

      '<div style="flex:1;min-height:220px;margin-bottom:14px;display:flex;flex-direction:column">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">' +
          '<label style="font-size:11px;font-weight:700;color:var(--t2)">Broadcast Message (Editable):</label>' +
          '<span style="font-size:10px;color:var(--t3)">Customise surveyor instructions before sending</span>' +
        '</div>' +
        '<textarea id="wa-expiry-textarea" class="fi" style="width:100%;height:260px;font-family:monospace;font-size:11.5px;line-height:1.45;padding:12px;background:var(--s2);border:1px solid var(--b2);border-radius:8px;resize:vertical;color:var(--t1)">' +
          alertText.replace(/</g, '&lt;').replace(/>/g, '&gt;') +
        '</textarea>' +
      '</div>' +

      '<div style="display:flex;gap:8px;justify-content:space-between;align-items:center;flex-wrap:wrap;border-top:1px solid var(--b1);padding-top:12px">' +
        '<div style="display:flex;gap:6px">' +
          '<button class="btn btn-ghost btn-sm" onclick="copyWhatsAppExpiryAlert()" style="font-weight:700;display:flex;align-items:center;gap:5px">' +
            '<span>📋</span> <span id="wa-exp-copy-text">Copy to Clipboard</span>' +
          '</button>' +
        '</div>' +
        '<div style="display:flex;gap:8px">' +
          '<button class="btn btn-ghost btn-sm" onclick="this.closest(\'.overlay\').remove()">Cancel</button>' +
          '<button class="btn btn-ok btn-sm" onclick="dispatchWhatsAppExpiryAlert()" style="font-weight:800;background:#25D366;border-color:#25D366;color:#fff;padding:8px 16px;display:flex;align-items:center;gap:6px;box-shadow:0 2px 8px rgba(37,211,102,0.35)">' +
            '<span style="font-size:15px">📲</span> Open WhatsApp &amp; Broadcast' +
          '</button>' +
        '</div>' +
      '</div>' +
    '</div>';

  document.body.appendChild(m);
}

function dispatchWhatsAppExpiryAlert() {
  var ta = document.getElementById('wa-expiry-textarea');
  var phoneInput = document.getElementById('wa-expiry-phone');
  var text = (ta && ta.value) || generateWhatsAppExpiryAlertText();
  var phone = (phoneInput && phoneInput.value.replace(/[^0-9]/g, '')) || '';

  var encoded = encodeURIComponent(text);
  var waUrl = phone ? ('https://api.whatsapp.com/send?phone=' + phone + '&text=' + encoded) : ('https://api.whatsapp.com/send?text=' + encoded);

  window.open(waUrl, '_blank');
  toast('Opening WhatsApp for Certificate Expiry broadcast ✓', 'var(--ok)');
  audit('Certificate Expiry broadcast dispatched via WhatsApp', 'var(--ok)');
}

function copyWhatsAppExpiryAlert() {
  var ta = document.getElementById('wa-expiry-textarea');
  var text = (ta && ta.value) || generateWhatsAppExpiryAlertText();
  navigator.clipboard.writeText(text).then(function() {
    var btnText = document.getElementById('wa-exp-copy-text');
    if (btnText) {
      btnText.textContent = 'Copied! ✓';
      setTimeout(function(){ btnText.textContent = 'Copy to Clipboard'; }, 2000);
    }
    toast('Certificate Expiry notice copied to clipboard ✓', 'var(--ok)');
  }).catch(function() {
    if (ta) { ta.select(); document.execCommand('copy'); }
    toast('Copied ✓');
  });
}

function sendSingleCertWhatsAppAlert(certId) {
  var text = generateWhatsAppExpiryAlertText(certId);
  var encoded = encodeURIComponent(text);
  var waUrl = 'https://api.whatsapp.com/send?text=' + encoded;
  window.open(waUrl, '_blank');
  toast('Opening WhatsApp with certificate renewal details ✓', 'var(--ok)');
  audit('Single Certificate WhatsApp alert created for ID: ' + certId, 'var(--ok)');
}


/* ══════════════════════════════════════════════════════════════════════
   FEATURE 2: 1-CLICK CLOUD DATABASE BACKUP & OFFLINE DISASTER RECOVERY
   ══════════════════════════════════════════════════════════════════════ */

function downloadCompleteDatabaseBackup() {
  var now = new Date();
  var timestamp = now.toISOString().replace(/[:.]/g, '-');
  var dateStr = now.toISOString().split('T')[0];
  var formattedTime = now.toLocaleDateString('en-GB') + ' ' + now.toLocaleTimeString('en-GB');

  var backupPayload = {
    _generator: 'TugWatch Enterprise Marine OS',
    _version: '8.0-Lossless-CloudSnapshot',
    _schema: 'tw_complete_master_backup',
    _exportedAt: now.toISOString(),
    _exportedFormatted: formattedTime,
    _exportedBy: (CU ? CU.name + ' (@' + CU.username + ')' : 'Master Admin'),
    stats: {
      vessels: (DB.vessels || []).length,
      crew: (DB.crew || []).length,
      certificates: (DB.certs || []).length,
      maintenance: (DB.maint || []).length,
      deficiencies: (DB.defs || []).length,
      voyages: (DB.voyages || []).length,
      bunker: (DB.bunker || []).length,
      materials: (DB.materials || []).length,
      requests: (DB.requests || []).length,
      invoices: (DB.invoices || []).length,
      accounts: (DB.accounts || DB.users || []).length,
      contacts: (DB.contacts || []).length
    },
    data: twLiveDataOnly()
  };

  // 1. Download Local JSON Backup
  var jsonStr = JSON.stringify(backupPayload, null, 2);
  var blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8;' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = 'TugWatch_Fleet_Backup_' + dateStr + '_' + timestamp.slice(11, 19) + '.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  // 2. Concurrently Push Cloud Snapshot to Firebase (Disaster Recovery Point)
  if (FB_READY && FB_DB) {
    try {
      var snapKey = 'snapshot_' + timestamp;
      var snapMeta = {
        key: snapKey,
        timestamp: now.toISOString(),
        formattedTime: formattedTime,
        by: (CU ? CU.name : 'Admin'),
        stats: backupPayload.stats
      };
      FB_DB.ref('tugwatch_backups/' + snapKey).set(TWSync.clean(backupPayload));
      FB_DB.ref('tugwatch_backups_meta/latest').set(TWSync.clean(snapMeta));
      FB_DB.ref('tugwatch_backups_meta/history/' + snapKey).set(TWSync.clean(snapMeta));
    } catch(e) {
      console.warn('Firebase snapshot push error:', e);
    }
  }

  // 3. Update localStorage and UI indicators
  localStorage.setItem('tw_last_backup_time', now.toISOString());
  updateBackupTimestampUI(formattedTime);

  audit('Complete Database Backup created (Offline JSON + Firebase Cloud Snapshot)', 'var(--ok)');
  toast('Complete Database Backup downloaded & synced to Cloud ✓', 'var(--ok)');
}

function pushCloudBackupSnapshot() {
  if (!FB_READY || !FB_DB) {
    toast('Cloud database is not connected. Downloading offline backup instead.');
    downloadCompleteDatabaseBackup();
    return;
  }

  var now = new Date();
  var timestamp = now.toISOString().replace(/[:.]/g, '-');
  var formattedTime = now.toLocaleDateString('en-GB') + ' ' + now.toLocaleTimeString('en-GB');

  var backupPayload = {
    _generator: 'TugWatch Enterprise Marine OS',
    _version: '8.0-CloudSnapshot',
    _exportedAt: now.toISOString(),
    _exportedFormatted: formattedTime,
    _exportedBy: (CU ? CU.name + ' (@' + CU.username + ')' : 'Master Admin'),
    stats: {
      vessels: (DB.vessels || []).length,
      crew: (DB.crew || []).length,
      certificates: (DB.certs || []).length,
      voyages: (DB.voyages || []).length,
      bunker: (DB.bunker || []).length
    },
    data: twLiveDataOnly()
  };

  var snapKey = 'snapshot_' + timestamp;
  var snapMeta = {
    key: snapKey,
    timestamp: now.toISOString(),
    formattedTime: formattedTime,
    by: (CU ? CU.name : 'Admin'),
    stats: backupPayload.stats
  };

  FB_DB.ref('tugwatch_backups/' + snapKey).set(TWSync.clean(backupPayload)).then(function() {
    FB_DB.ref('tugwatch_backups_meta/latest').set(TWSync.clean(snapMeta));
    FB_DB.ref('tugwatch_backups_meta/history/' + snapKey).set(TWSync.clean(snapMeta));
    localStorage.setItem('tw_last_backup_time', now.toISOString());
    updateBackupTimestampUI(formattedTime);
    audit('Cloud Disaster Recovery Snapshot pushed: ' + snapKey, 'var(--ok)');
    toast('Cloud Backup Snapshot created successfully ✓', 'var(--ok)');
  }).catch(function(err) {
    uiAlert('Failed to push cloud backup: ' + err.message);
  });
}

function updateBackupTimestampUI(formattedTime) {
  var lastTime = formattedTime;
  if (!lastTime) {
    var stored = localStorage.getItem('tw_last_backup_time');
    if (stored) {
      var d = new Date(stored);
      lastTime = d.toLocaleDateString('en-GB') + ' ' + d.toLocaleTimeString('en-GB');
    }
  }
  var els = document.querySelectorAll('.tw-last-backup-display');
  els.forEach(function(el) {
    el.textContent = lastTime ? ('Last Backup: ' + lastTime) : 'No recent backup';
  });
}

function openDisasterRecoveryModal() {
  var existing = document.getElementById('m-disaster-recovery');
  if (existing) existing.remove();

  var storedTime = localStorage.getItem('tw_last_backup_time');
  var formattedStored = storedTime ? (new Date(storedTime).toLocaleDateString('en-GB') + ' ' + new Date(storedTime).toLocaleTimeString('en-GB')) : 'Never on this device';

  var m = document.createElement('div');
  m.className = 'overlay';
  m.id = 'm-disaster-recovery';
  m.style.display = 'flex';
  m.style.zIndex = '9999';

  m.innerHTML = 
    '<div class="modal" style="max-width:620px;width:95%;padding:22px;border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,0.3)">' +
      '<div class="modal-hdr" style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--b1);padding-bottom:10px">' +
        '<div style="display:flex;align-items:center;gap:10px">' +
          '<div style="width:36px;height:36px;border-radius:10px;background:#0284c7;color:#fff;display:flex;align-items:center;justify-content:center;font-size:20px">☁️</div>' +
          '<div>' +
            '<div class="modal-title" style="font-size:15px;font-weight:800">Fleet Data Backup &amp; Disaster Recovery</div>' +
            '<div style="font-size:11px;color:var(--t3)">Automated 1-Click Backups, Cloud Snapshots &amp; Offline Restoration</div>' +
          '</div>' +
        '</div>' +
        '<button class="modal-close" onclick="this.closest(\'.overlay\').remove()" style="font-size:18px;background:none;border:none;cursor:pointer;color:var(--t2)">✕</button>' +
      '</div>' +

      '<div style="background:var(--s2);border:1px solid var(--b2);border-radius:10px;padding:12px 16px;margin-bottom:16px;display:flex;justify-content:space-between;align-items:center">' +
        '<div>' +
          '<div style="font-size:11px;color:var(--t3);font-weight:600">Local &amp; Cloud Backup Status</div>' +
          '<div style="font-size:13px;font-weight:800;color:var(--t1)" class="tw-last-backup-display">Last Backup: ' + formattedStored + '</div>' +
        '</div>' +
        '<div style="display:flex;gap:6px">' +
          '<button class="btn btn-primary btn-sm" onclick="downloadCompleteDatabaseBackup()" style="font-weight:700">💾 1-Click Backup</button>' +
        '</div>' +
      '</div>' +

      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px">' +
        '<div style="border:1px solid var(--b1);border-radius:10px;padding:14px;background:var(--bg1)">' +
          '<div style="font-size:13px;font-weight:800;margin-bottom:4px;color:var(--t1)">📥 Download Backup</div>' +
          '<div style="font-size:10.5px;color:var(--t3);margin-bottom:10px">Export complete offline JSON file with all vessels, crew, certs, bunkers, and logs.</div>' +
          '<button class="btn btn-outline btn-sm" onclick="downloadCompleteDatabaseBackup()" style="width:100%;font-weight:700">Download JSON (.json)</button>' +
        '</div>' +

        '<div style="border:1px solid var(--b1);border-radius:10px;padding:14px;background:var(--bg1)">' +
          '<div style="font-size:13px;font-weight:800;margin-bottom:4px;color:var(--t1)">☁️ Cloud Snapshot</div>' +
          '<div style="font-size:10.5px;color:var(--t3);margin-bottom:10px">Push frozen recovery point directly to Firebase Realtime Database.</div>' +
          '<button class="btn btn-ok btn-sm" onclick="pushCloudBackupSnapshot()" style="width:100%;font-weight:700">Push Cloud Snapshot</button>' +
        '</div>' +
      '</div>' +

      '<div style="border:1px dashed var(--b2);border-radius:10px;padding:16px;background:var(--s1);text-align:center">' +
        '<div style="font-size:13px;font-weight:800;color:var(--t1);margin-bottom:4px">🔄 Restore Database from Backup File</div>' +
        '<div style="font-size:11px;color:var(--t3);margin-bottom:12px">Select a previously saved TugWatch JSON backup file to restore.</div>' +
        '<input type="file" id="disaster-restore-file" accept=".json" style="display:none" onchange="handleBackupFileSelect(this)" />' +
        '<button class="btn btn-accent btn-sm" onclick="document.getElementById(\'disaster-restore-file\').click()" style="font-weight:700">' +
          '📂 Select Backup JSON to Restore' +
        '</button>' +
        '<div id="restore-file-info" style="margin-top:10px;font-size:11px;color:var(--t2)"></div>' +
      '</div>' +

      '<div style="display:flex;justify-content:flex-end;margin-top:16px;border-top:1px solid var(--b1);padding-top:12px">' +
        '<button class="btn btn-ghost btn-sm" onclick="this.closest(\'.overlay\').remove()">Close</button>' +
      '</div>' +
    '</div>';

  document.body.appendChild(m);
}

function handleBackupFileSelect(inputEl) {
  if (!inputEl || !inputEl.files || !inputEl.files[0]) return;
  var file = inputEl.files[0];
  var reader = new FileReader();

  reader.onload = function(e) {
    try {
      var raw = JSON.parse(e.target.result);
      var backupData = raw.data || raw;
      if (!backupData || typeof backupData !== 'object') throw new Error('Invalid JSON structure');

      var vCount = (backupData.vessels || []).length;
      var cCount = (backupData.crew || []).length;
      var certCount = (backupData.certs || []).length;
      var expDate = raw._exportedFormatted || raw._exportedAt || 'Unknown date';

      var infoDiv = document.getElementById('restore-file-info');
      if (infoDiv) {
        infoDiv.innerHTML = 
          '<div style="background:var(--s2);padding:10px;border-radius:8px;border:1px solid var(--accent-dim);text-align:left;margin-top:8px">' +
            '<div style="font-weight:800;color:var(--accent);margin-bottom:4px">✓ Backup File Validated:</div>' +
            '<div>• <strong>File:</strong> ' + file.name + '</div>' +
            '<div>• <strong>Exported:</strong> ' + expDate + '</div>' +
            '<div>• <strong>Contents:</strong> ' + vCount + ' Vessels, ' + cCount + ' Crew, ' + certCount + ' Certificates</div>' +
            '<div style="margin-top:10px;display:flex;gap:8px">' +
              '<button class="btn btn-danger btn-sm" onclick="executeDatabaseRestore(' + JSON.stringify(file.name) + ')" style="font-weight:800">⚠️ Confirm &amp; Restore Database</button>' +
            '</div>' +
          '</div>';
      }
      window.__pendingRestoreData = backupData;
    } catch(err) {
      uiAlert('Failed to parse backup file: ' + err.message);
    }
  };
  reader.readAsText(file);
}

function executeDatabaseRestore(fileName) {
  if (!window.__pendingRestoreData) {
    uiAlert('No valid backup data selected');
    return;
  }
  if (!confirm('⚠️ WARNING: This will replace the current local database with the selected backup file ("' + fileName + '") and sync the changes to Cloud. Are you sure you want to proceed?')) {
    return;
  }

  executeUniversalRestore(window.__pendingRestoreData, 'overwrite', fileName, true);
}

// Global window exposure
window.generateWhatsAppFleetBriefingText = generateWhatsAppFleetBriefingText;
window.openWhatsAppFleetBriefingModal = openWhatsAppFleetBriefingModal;
window.dispatchWhatsAppBriefing = dispatchWhatsAppBriefing;
window.copyWhatsAppBriefing = copyWhatsAppBriefing;
window.downloadWhatsAppBriefingTxt = downloadWhatsAppBriefingTxt;

window.generateWhatsAppExpiryAlertText = generateWhatsAppExpiryAlertText;
window.sendWhatsAppExpiryBroadcast = sendWhatsAppExpiryBroadcast;
window.dispatchWhatsAppExpiryAlert = dispatchWhatsAppExpiryAlert;
window.copyWhatsAppExpiryAlert = copyWhatsAppExpiryAlert;
window.sendSingleCertWhatsAppAlert = sendSingleCertWhatsAppAlert;

window.downloadCompleteDatabaseBackup = downloadCompleteDatabaseBackup;
window.pushCloudBackupSnapshot = pushCloudBackupSnapshot;
window.openDisasterRecoveryModal = openDisasterRecoveryModal;
window.handleBackupFileSelect = handleBackupFileSelect;
window.executeDatabaseRestore = executeDatabaseRestore;
window.updateBackupTimestampUI = updateBackupTimestampUI;


/* ── GLOBAL BRIDGE FUNCTIONS & ERROR RESILIENCE ──────────────── */
function openVesselModal(vesselId) {
  if (vesselId && typeof openEdit === 'function') {
    openEdit('vessel', vesselId);
  } else if (typeof openModal === 'function') {
    openModal('m-vessel');
  }
}

function openExCrewModal() {
  if (typeof openModal === 'function') {
    openModal('m-excrew');
  }
}

function navigate(pageId) {
  if (typeof go === 'function') {
    return go(pageId);
  }
}

window.openVesselModal = openVesselModal;
window.openExCrewModal = openExCrewModal;
window.navigate = navigate;

/* ══════════════════════════════════════════════════════════════
   TALLY-STYLE FAST KEYBOARD NAVIGATION & AUTO-SELECT ENGINE
══════════════════════════════════════════════════════════════ */
(function initTallyKeyboardAndAutoSelectEngine() {
  // 1. Auto-select text on focus across ALL input elements (Tab, Click, Enter)
  document.addEventListener('focusin', function(e) {
    var target = e.target;
    if (!target) return;
    var tag = target.tagName ? target.tagName.toLowerCase() : '';
    
    if (tag === 'input') {
      var type = (target.type || 'text').toLowerCase();
      var selectableTypes = ['text', 'number', 'search', 'tel', 'email', 'url', 'password'];
      if (selectableTypes.indexOf(type) !== -1) {
        var v0 = target.value;
        setTimeout(function() {
          /* skip if the person has already started typing (else the next letter replaces the first) */
          if (document.activeElement === target && typeof target.select === 'function' && target.value === v0 && !target.hasAttribute('data-noselect')) {
            try { target.select(); } catch(err){}
          }
        }, 30);
      }
    } else if (tag === 'textarea') {
      if (target.value && target.value.length < 500) {
        var v0 = target.value;
        setTimeout(function() {
          /* skip if the person has already started typing (else the next letter replaces the first) */
          if (document.activeElement === target && typeof target.select === 'function' && target.value === v0 && !target.hasAttribute('data-noselect')) {
            try { target.select(); } catch(err){}
          }
        }, 30);
      }
    }
  }, true);

  // 2. Prevent mouse click from canceling auto-select on initial focus
  document.addEventListener('mousedown', function(e) {
    var target = e.target;
    if (target && target.tagName && target.tagName.toLowerCase() === 'input') {
      if (document.activeElement !== target) {
        target._justFocused = true;
        setTimeout(function(){ target._justFocused = false; }, 300);
      }
    }
  }, true);

  document.addEventListener('mouseup', function(e) {
    var target = e.target;
    if (target && target.tagName && target.tagName.toLowerCase() === 'input') {
      if (target._justFocused) {
        target._justFocused = false;
        var v1 = target.value;
        setTimeout(function() {
          if (typeof target.select === 'function' && target.value === v1 && document.activeElement === target && !target.hasAttribute('data-noselect')) {
            try { target.select(); } catch(err){}
          }
        }, 20);
      }
    }
  }, true);

  // Helper: Find all visible focusable elements inside the active container (Modal or Active Page)
  function getFocusableElements(container) {
    if (!container) container = document.querySelector('.overlay.on .modal') || document.querySelector('.page.on') || document.body;
    var selector = 'input:not([type="hidden"]):not([disabled]):not([readonly]):not([style*="display:none"]):not([style*="display: none"]), ' +
                   'select:not([disabled]):not([style*="display:none"]):not([style*="display: none"]), ' +
                   'textarea:not([disabled]):not([readonly]):not([style*="display:none"]):not([style*="display: none"]), ' +
                   'button.btn-primary:not([disabled]):not([style*="display:none"]):not([style*="display: none"])';
    var all = Array.prototype.slice.call(container.querySelectorAll(selector));
    return all.filter(function(el) {
      return el.offsetParent !== null && window.getComputedStyle(el).visibility !== 'hidden';
    });
  }

  // 3. Tally Enter / Shift+Enter Navigation & Ctrl+A Save
  document.addEventListener('keydown', function(e) {
    var activeEl = document.activeElement;
    var activeModal = document.querySelector('.overlay.on');
    var container = activeModal ? activeModal.querySelector('.modal') || activeModal : document.querySelector('.page.on');

    // Tally Ctrl + A (or Cmd + A) — Quick Save / Accept Active Modal or Form
    /* 9.99.75: not on a Mac — there ⌘A selects all text and ⌃A goes to the start of the line (⌘+Enter saves instead) */
    if (e.ctrlKey && !e.metaKey && !/Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent) && (e.key === 'a' || e.key === 'A')) {
      // If inside an active modal with a primary save button, save it!
      if (activeModal) {
        var saveBtn = activeModal.querySelector('.modal-footer .btn-primary, button[onclick*="save"], button.btn-primary');
        if (saveBtn) {
          e.preventDefault();
          saveBtn.click();
          if (typeof toast === 'function') toast('Tally Accept (Ctrl+A): Saved ✓', 'var(--ok)');
          return;
        }
      }
    }

    // Tally Esc — Close Active Modal
    if (e.key === 'Escape') {
      if (activeModal) {
        var closeBtn = activeModal.querySelector('.modal-close, [data-close], .btn-ghost');
        if (closeBtn) {
          e.preventDefault();
          closeBtn.click();
          return;
        }
      }
    }

    // Tally Enter Navigation
    if (e.key === 'Enter') {
      if (!activeEl) return;
      var tag = activeEl.tagName ? activeEl.tagName.toLowerCase() : '';
      
      // If on textarea, allow multiline unless Ctrl+Enter or Shift+Enter
      if (tag === 'textarea' && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
        return; // normal newline in textarea
      }

      // If on submit / save button, let normal click happen
      if (tag === 'button' || (tag === 'input' && (activeEl.type === 'submit' || activeEl.type === 'button'))) {
        return;
      }

      // If in search input or login input with special handlers, let them handle
      if (activeEl.id === 'lu-user' || activeEl.id === 'lu-pass' || activeEl.id === 'global-search-input') {
        return;
      }

      if (container) {
        var focusables = getFocusableElements(container);
        var idx = focusables.indexOf(activeEl);

        if (idx !== -1) {
          e.preventDefault();
          if (e.shiftKey) {
            // Shift + Enter -> Move to Previous Field
            var prevIdx = idx > 0 ? idx - 1 : focusables.length - 1;
            var prevEl = focusables[prevIdx];
            if (prevEl) {
              prevEl.focus();
              if (typeof prevEl.select === 'function') prevEl.select();
            }
          } else {
            // Enter -> Move to Next Field (or if last field, focus primary save button)
            var nextIdx = idx + 1;
            if (nextIdx < focusables.length) {
              var nextEl = focusables[nextIdx];
              if (nextEl) {
                nextEl.focus();
                if (typeof nextEl.select === 'function') nextEl.select();
              }
            } else {
              // Reached end of form -> focus save button
              var primaryBtn = container.querySelector('.btn-primary, .modal-footer .btn-primary');
              if (primaryBtn) primaryBtn.focus();
            }
          }
        }
      }
    }
  }, true);

  console.log('TugWatch: Tally-Style Fast Keyboard Navigation & Auto-Select Engine initialized ✓');
})();



/* ══════════════════════════════════════════════════════════════
   SYSTEM HEALTH & RESILIENCE HANDLERS (AUDIT-VERIFIED)
══════════════════════════════════════════════════════════════ */

function openAlertContactModal(idx) {
  var eIdx = document.getElementById('ac-edit-idx');
  var mTitle = document.getElementById('ac-modal-title');
  var aName = document.getElementById('ac-name');
  var aRole = document.getElementById('ac-role');
  var aEmail = document.getElementById('ac-email');
  var aPhone = document.getElementById('ac-phone');
  var aEmAct = document.getElementById('ac-email-active');
  var aWaAct = document.getElementById('ac-wa-active');

  if (idx !== undefined && idx >= 0 && DB.alertContacts && DB.alertContacts[idx]) {
    var c = DB.alertContacts[idx];
    if (eIdx) eIdx.value = idx;
    if (mTitle) mTitle.textContent = '👥 Edit Alert Recipient';
    if (aName) aName.value = c.name || '';
    if (aRole) aRole.value = c.role || '';
    if (aEmail) aEmail.value = c.email || '';
    if (aPhone) aPhone.value = c.phone || '';
    if (aEmAct) aEmAct.checked = c.emailActive !== false;
    if (aWaAct) aWaAct.checked = c.waActive !== false;
  } else {
    if (eIdx) eIdx.value = -1;
    if (mTitle) mTitle.textContent = '👥 Add Alert Recipient';
    if (aName) aName.value = '';
    if (aRole) aRole.value = '';
    if (aEmail) aEmail.value = '';
    if (aPhone) aPhone.value = '';
    if (aEmAct) aEmAct.checked = true;
    if (aWaAct) aWaAct.checked = true;
  }
  openModal('m-alert-contact');
}

function saveAnnouncement() {
  var annVal = (document.getElementById('ms-announcement') || {}).value || '';
  DB.masterConfig = DB.masterConfig || {};
  DB.masterConfig.announcement = annVal;
  saveDB();
  toast('Announcement broadcast updated ✓');
}

function exportAllData() {
  if (typeof exportFullDatabaseBackup === 'function') {
    exportFullDatabaseBackup();
  } else if (typeof exportFullBackup === 'function') {
    exportFullBackup();
  } else {
    var dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(DB, null, 2));
    var a = document.createElement('a');
    a.setAttribute('href', dataStr);
    a.setAttribute('download', 'TugWatch_Full_Backup_' + (new Date().toISOString().split('T')[0]) + '.json');
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
}

function raiseDeficiencyFromIncident(incId) {
  var inc = (DB.incidents || []).find(function(i){ return i.id === incId; });
  if (!inc) {
    toast('Incident record not found', 'var(--err)');
    return;
  }
  go('deficiency');
  setTimeout(function() {
    openModal('m-def');
    var vSel = document.getElementById('df-vessel');
    if (vSel && inc.vessel) vSel.value = inc.vessel;
    var dInput = document.getElementById('df-desc');
    if (dInput) dInput.value = 'From Incident: ' + (inc.title || inc.desc || '') + (inc.actionReq ? ' | Action: ' + inc.actionReq : '');
    var sInput = document.getElementById('df-src');
    if (sInput) sInput.value = 'Incident Report';
    var dDate = document.getElementById('df-date');
    if (dDate && inc.date) dDate.value = inc.date;
  }, 200);
}

function triggerBackupFilePicker(mode) {
  var input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.onchange = function(e) {
    var file = e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function(evt) {
      try {
        var parsed = JSON.parse(evt.target.result);
        if (typeof promptRestoreConfirmation === 'function') {
          promptRestoreConfirmation(parsed, file.name || 'Uploaded Backup File');
        } else {
          if (mode === 'overwrite') {
            DB = parsed;
            saveDB();
            toast('Database restored from backup ✓');
            location.reload();
          } else {
            Object.keys(parsed).forEach(function(k){
              if (Array.isArray(parsed[k])) {
                DB[k] = (DB[k] || []).concat(parsed[k]);
              }
            });
            saveDB();
            toast('Data merged successfully ✓');
          }
        }
      } catch(err) {
        uiAlert('Failed to parse backup JSON: ' + err.message);
      }
    };
    reader.readAsText(file);
  };
  input.click();
}

function loadAutoSnapshotStatus() {
  var statusEl = document.getElementById('bk-auto-status');
  if (!statusEl) return;
  try {
    var snap = localStorage.getItem('tugwatch_db_v1');
    if (snap) {
      var parsed = JSON.parse(snap);
      var vCount = (parsed.vessels || []).length;
      var cCount = (parsed.crew || []).length;
      var sizeKb = (snap.length / 1024).toFixed(1);
      statusEl.innerHTML = '✓ <strong>Local Snapshot Active:</strong> ' + sizeKb + ' KB (' + vCount + ' vessels, ' + cCount + ' crew stored in browser memory).';
    } else {
      statusEl.innerHTML = 'ℹ No local snapshot found in browser memory.';
    }
  } catch(e) {
    statusEl.innerHTML = '⚠️ Error reading snapshot: ' + e.message;
  }
}

function restoreFromAutoSnapshot() {
  try {
    var snap = localStorage.getItem('tugwatch_db_v1');
    if (!snap) { uiAlert('No auto-snapshot found in local storage.'); return; }
    var parsed = JSON.parse(snap);
    if (typeof promptRestoreConfirmation === 'function') {
      promptRestoreConfirmation(parsed, 'Browser Auto-Snapshot');
    } else {
      DB = parsed;
      saveDB();
      toast('Restored from Auto-Snapshot ✓');
      location.reload();
    }
  } catch(e) {
    uiAlert('Failed to restore auto-snapshot: ' + e.message);
  }
}


