/* ══════════════════════════════════════════════════════════════
   TASK ESCALATION SYSTEM
   Overdue tasks keep generating notifications every login
   until they are marked Done
══════════════════════════════════════════════════════════════ */
function checkTaskEscalations() {
  if (!CU) return;
  var todayStr = today();
  DB.taskList = DB.taskList || [];

  DB.taskList.forEach(function(task) {
    if (task.status === 'Done') return;

    // Overdue check
    if (task.due && task.due < todayStr) {
      var daysOver = Math.ceil((Date.now() - new Date(task.due+'T00:00:00')) / 86400000);
      var severity = daysOver >= 7 ? 'error' : 'warning';
      var msg = '⚠ OVERDUE '+daysOver+'d: Task "'+task.title+'" assigned to '+task.assignedTo+
        '. Due was '+fmtDate(task.due)+'. Mark complete or update status.';
      pushNotification(msg, severity, 'admin');

      // Also notify the assigned staff person
      if (task.assignedId) {
        pushNotification('Your task "'+task.title+'" was due '+fmtDate(task.due)+' and is OVERDUE by '+daysOver+' day(s). Please update.', severity, 'staff');
      }
    }
    // Approaching deadline (within 3 days)
    else if (task.due) {
      var daysLeft2 = Math.ceil((new Date(task.due+'T00:00:00') - Date.now()) / 86400000);
      if (daysLeft2 >= 0 && daysLeft2 <= 3) {
        pushNotification('Task due in '+daysLeft2+' day(s): "'+task.title+'" → '+task.assignedTo, 'warning', 'admin');
      }
    }
  });

  // Work orders overdue or expiring within 30 days
  (DB.workOrders||[]).forEach(function(wo) {
    if (wo.status === 'Completed' || wo.status === 'Closed') return;
    if (wo.due && wo.due < todayStr) {
      var dOver = Math.ceil((Date.now() - new Date(wo.due+'T00:00:00')) / 86400000);
      pushNotification('&#x26A0; OVERDUE WORK ORDER: "'+wo.title+'" for '+vname(wo.vessel)+' &mdash; '+dOver+'d past deadline. Assigned to '+wo.assignedTo, 'error', 'admin');
    } else if (wo.due) {
      var dWO = daysLeft(wo.due);
      if (dWO >= 0 && dWO <= 30) {
        pushNotification('Work Order expiring in '+dWO+' day(s): "'+wo.title+'" for '+vname(wo.vessel)+'. Upload extension letter if renewing.', 'warning', 'admin');
      }
    }
  });
}

/* Patch login to run escalations */

/* ══════════════════════════════════════════════════════════════
   FILL CUSTOM LOCATIONS/AUTHORITIES ON OPENMODAL
══════════════════════════════════════════════════════════════ */
/* ── UNIFIED openModal — single source of truth ─────────────
   All previous patch versions removed. This one uses setTimeout
   so the opening click never propagates to the backdrop.
─────────────────────────────────────────────────────────────*/
openModal = function(id, evt) {
  if (evt) { evt.preventDefault(); evt.stopPropagation(); evt.stopImmediatePropagation(); }
  // Module-specific setup BEFORE the modal opens
  if (id === 'm-company') {
    // Only reset if opening fresh (not from editCompany which sets co-id first)
    var coId = document.getElementById('co-id');
    if (!coId || !coId.value) {
      if (typeof resetCompanyModalForm === 'function') resetCompanyModalForm();
    }
  }
  if (id === 'm-sidebar-customiser') { renderSidebarCustomiser(); }
  if (id === 'm-bunker') {
    var brDate = document.getElementById('br-date');
    if (brDate && !brDate.value) brDate.value = today();
    // Ensure vessel select always has a "Shore / General Stock" fallback
    var brVessel = document.getElementById('br-vessel');
    if (brVessel) {
      if (!brVessel.querySelector('option[value="shore"]')) {
        var shoreOpt = document.createElement('option');
        shoreOpt.value = 'shore'; shoreOpt.textContent = '— Shore / General Stock —';
        brVessel.insertBefore(shoreOpt, brVessel.firstChild);
      }
      // Show warning banner if no real vessels
      var brWarn = document.getElementById('br-no-vessel-warn');
      if (!brWarn) {
        brWarn = document.createElement('div');
        brWarn.id = 'br-no-vessel-warn';
        brWarn.style.cssText = 'background:rgba(245,158,11,.1);border:1px solid rgba(245,158,11,.3);border-radius:6px;padding:8px 12px;font-size:11px;color:var(--warn);margin-bottom:10px;display:none';
        brWarn.innerHTML = '⚠ No vessels added yet. You can still record to <strong>Shore / General Stock</strong>, or <a href="#" onclick="closeModal(\'m-bunker\');document.querySelector(\'[data-page=vessels]\').click();return false;" style="color:var(--accent)">add a vessel first</a>.';
        brVessel.closest('.fr3').before(brWarn);
      }
      brWarn.style.display = (DB.vessels && DB.vessels.length) ? 'none' : 'block';
    }
  }
  if (id === 'm-mat-add') {
    mpItemCount = 0;
    var mpList = document.getElementById('mp-items-list');
    if (mpList) { mpList.innerHTML = ''; addMPItem(); }
    var mpDate = document.getElementById('mp-date');
    if (mpDate && !mpDate.value) mpDate.value = today();
    if (typeof fillMatLocationSelect === 'function') fillMatLocationSelect();
  }
  if (id === 'm-doc-submit') {
    var dsDate = document.getElementById('ds-date');
    if (dsDate && !dsDate.value) dsDate.value = today();
    if (typeof fillDsAuthoritySelect === 'function') fillDsAuthoritySelect();
  }
  if (id === 'm-visit') {
    viPersonCount = 0;
    var viList = document.getElementById('vi-persons-list');
    if (viList) { viList.innerHTML = ''; if (typeof addVisitPerson === 'function') addVisitPerson(); }
  }
  if (id === 'm-admin-mgmt' && typeof renderAdminList === 'function') renderAdminList();
  if (id === 'm-alert-contacts' && typeof renderAlertContacts === 'function') renderAlertContacts();
  if (id === 'm-task-add' && typeof fillStaffSelects === 'function') fillStaffSelects();
  if (id === 'm-salary-pay') {
    // Populate crew select
    var spCrew = document.getElementById('sp-crew');
    if (spCrew) {
      spCrew.innerHTML = '<option value="">— Select Crew —</option>' +
        DB.crew.map(function(m, i) { return '<option value="'+i+'">'+m.name+' ('+m.role+')</option>'; }).join('');
    }
    var spMonth = document.getElementById('sp-month');
    if (spMonth && !spMonth.value) spMonth.value = new Date().toISOString().slice(0,7);
  }
  if (id === 'm-workorder') {
    var woAssign = document.getElementById('wo-assign');
    if (woAssign && typeof fillAssignSelects === 'function') fillAssignSelects();
    var woStart = document.getElementById('wo-start');
    if (woStart && !woStart.value) woStart.value = today();
  }
  // Open immediately (belt) AND via setTimeout (suspenders - prevents backdrop close)
  var el = document.getElementById(id);
  if (el) {
    el.classList.add('on');
    el.style.display = 'flex';
    el.style.opacity = '1';
    el.style.pointerEvents = 'all';
    el.style.visibility = 'visible';
    el._openedAt = Date.now();
    document.body.style.overflow = 'hidden';
    try { fillVesselSelects(); } catch(e) {}
  }
  setTimeout(function() { 
    try { _doOpenModal(id); } catch(e) {
      // Fallback: just make sure it's visible
      var el2 = document.getElementById(id);
      if (el2) { el2.classList.add('on'); el2.style.display='flex'; }
    }
  }, 0);
  return false;
};

/* Escalations + vehicle check on login */

PAGE_TITLES['vehicles']  = 'Company Vehicles';
PAGE_HOOKS['vehicles']   = 'renderVehicles';
PAGE_TITLES['po-module']   = 'Purchase Orders';
PAGE_HOOKS['po-module']    = 'renderPO';
PAGE_TITLES['doc-submissions'] = 'Document Submissions';
PAGE_HOOKS['doc-submissions']  = 'renderDocSubmissions';



/* ══════════════════════════════════════════════════════════════
   MASTER CONTROL PANEL HELPER FUNCTIONS
══════════════════════════════════════════════════════════════ */
function loadBrandingFields() {
  var b = (DB.masterConfig && DB.masterConfig.branding) || {};
  if ($('mc-app-name')) $('mc-app-name').value = b.appName || 'TugWatch';
  if ($('mc-app-sub')) $('mc-app-sub').value = b.appSub || 'Fleet Operations Centre';
  if ($('mc-login-sub')) $('mc-login-sub').value = b.loginSub || 'Marine Fleet Management';
  if ($('mc-accent')) $('mc-accent').value = b.accent || '#1877f2';
  if ($('mc-sidebar-bg')) $('mc-sidebar-bg').value = b.sidebarBg || '#ffffff';
  if ($('mc-page-bg')) $('mc-page-bg').value = b.pageBg || '#f0f2f5';
  if ($('mc-custom-css')) $('mc-custom-css').value = b.customCSS || '';
}

function applyBranding() {
  DB.masterConfig = DB.masterConfig || {};
  DB.masterConfig.branding = {
    appName: val('mc-app-name') || 'TugWatch',
    appSub: val('mc-app-sub') || 'Fleet Operations Centre',
    loginSub: val('mc-login-sub') || 'Marine Fleet Management',
    accent: val('mc-accent') || '#1877f2',
    sidebarBg: val('mc-sidebar-bg') || '#ffffff',
    pageBg: val('mc-page-bg') || '#f0f2f5',
    customCSS: val('mc-custom-css') || ''
  };
  saveDB();
  if (typeof applyBrandingToDom === 'function') applyBrandingToDom(DB.masterConfig.branding);
  toast('Branding settings applied ✓');
}

function resetBranding() {
  if (!confirm('Reset branding to system defaults?')) return;
  DB.masterConfig = DB.masterConfig || {};
  delete DB.masterConfig.branding;
  saveDB();
  loadBrandingFields();
  if (typeof applyBrandingToDom === 'function') applyBrandingToDom({});
  toast('Branding reset to defaults');
}

function loadCompanyFields() {
  var c = (DB.masterConfig && DB.masterConfig.company) || {};
  if ($('mc-co-name')) $('mc-co-name').value = c.name || '';
  if ($('mc-co-gst')) $('mc-co-gst').value = c.gst || '';
  if ($('mc-co-addr')) $('mc-co-addr').value = c.addr || '';
  if ($('mc-co-email')) $('mc-co-email').value = c.email || '';
  if ($('mc-co-phone')) $('mc-co-phone').value = c.phone || '';
  if ($('mc-co-web')) $('mc-co-web').value = c.web || '';
  var curMasterName = (CU && CU.role === 'master' && CU.name) ? CU.name : (MASTER ? MASTER.name : 'Faraz');
  var curMasterUser = (CU && CU.role === 'master' && CU.username) ? CU.username : (MASTER ? MASTER.username : 'FARAZ');
  if ($('mc-master-name')) $('mc-master-name').value = curMasterName || '';
  if ($('mc-master-user')) $('mc-master-user').value = (curMasterUser || '').toUpperCase();
}

function saveCompanySettings() {
  DB.masterConfig = DB.masterConfig || {};
  DB.masterConfig.company = {
    name: val('mc-co-name'),
    gst: val('mc-co-gst'),
    addr: val('mc-co-addr'),
    email: val('mc-co-email'),
    phone: val('mc-co-phone'),
    web: val('mc-co-web')
  };
  var mName = val('mc-master-name').trim();
  var mUser = val('mc-master-user').trim().toUpperCase();
  var mPass = val('mc-master-pass').trim();
  if (CU && CU.role === 'master') {
    if (mName) {
      CU.name = mName;
      MASTER.name = mName;
      DB.masterName = mName;
    }
    if (mUser) {
      CU.username = mUser;
      MASTER.username = mUser;
      DB.masterUsername = mUser;
    }
    if (mPass && mPass.length >= 4) {
      CU.password = mPass;
      MASTER.password = mPass;
      DB.masterPass = hashPassword(mPass);
    }
    setAdminOverride('m1', { name: MASTER.name, username: MASTER.username, desig: MASTER.desig });
    var _sbn = $('sb-name'); if (_sbn) _sbn.textContent = CU.name;
    var _sbav = $('sb-av'); if (_sbav) _sbav.textContent = initials(CU.name);
  }
  saveDB();
  if (typeof renderUsers === 'function') renderUsers();
  if (typeof renderAdminList === 'function') renderAdminList();
  if (typeof renderAdminCredentials === 'function') renderAdminCredentials();
  toast('Company settings & Master credentials saved ✓');
}

function loadSystemFields() {
  var s = (DB.masterConfig && DB.masterConfig.system) || {};
  if ($('mc-rh-interval')) $('mc-rh-interval').value = s.rhInterval || 300;
  if ($('mc-overdue-days')) $('mc-overdue-days').value = s.overdueDays || 1;
  if ($('mc-wo-remind')) $('mc-wo-remind').value = s.woRemind || 15;
  if ($('mc-exp-window')) $('mc-exp-window').value = s.expWindow || 60;
}

function saveSystemSettings() {
  DB.masterConfig = DB.masterConfig || {};
  DB.masterConfig.system = {
    rhInterval: Number(val('mc-rh-interval')) || 300,
    overdueDays: Number(val('mc-overdue-days')) || 1,
    woRemind: Number(val('mc-wo-remind')) || 15,
    expWindow: Number(val('mc-exp-window')) || 60
  };
  saveDB();
  toast('System settings saved ✓');
}

function renderMasterPorts() {
  var tWrap = $('ms-tide-locs');
  if (tWrap) {
    var locs = Object.keys(DB.tides || {});
    tWrap.innerHTML = locs.map(function(l){
      return '<span class="chip chip-accent" style="font-size:10px;display:inline-flex;align-items:center;gap:4px">' + esc(l) + '</span>';
    }).join('') || '<span style="font-size:10px;color:var(--t3)">No custom locations</span>';
  }
}
function masterAddTideLoc() {
  var name = val('ms-new-tide-loc').trim();
  if (!name) return;
  DB.tides = DB.tides || {};
  if (!DB.tides[name]) DB.tides[name] = [];
  saveDB();
  if ($('ms-new-tide-loc')) $('ms-new-tide-loc').value = '';
  renderMasterPorts();
  toast('Tide location added: ' + name);
}
function masterAddMatLoc() {
  var name = val('ms-new-mat-loc').trim();
  if (!name) return;
  DB.masterConfig = DB.masterConfig || {};
  DB.masterConfig.matLocs = DB.masterConfig.matLocs || [];
  if (DB.masterConfig.matLocs.indexOf(name) === -1) DB.masterConfig.matLocs.push(name);
  saveDB();
  if ($('ms-new-mat-loc')) $('ms-new-mat-loc').value = '';
  renderMasterPorts();
  toast('Material location added: ' + name);
}
function masterAddDsAuth() {
  var name = val('ms-new-ds-auth').trim();
  if (!name) return;
  DB.masterConfig = DB.masterConfig || {};
  DB.masterConfig.dsAuths = DB.masterConfig.dsAuths || [];
  if (DB.masterConfig.dsAuths.indexOf(name) === -1) DB.masterConfig.dsAuths.push(name);
  saveDB();
  if ($('ms-new-ds-auth')) $('ms-new-ds-auth').value = '';
  renderMasterPorts();
  toast('Authority added: ' + name);
}

function renderRolePermissions() {
  var aWrap = $('ms-admin-perms');
  var sWrap = $('ms-staff-perms');
  if (aWrap) aWrap.innerHTML = '<div style="font-size:11px;color:var(--t2)">All admins have full operational access. Granular page permissions managed via User Management.</div>';
  if (sWrap) sWrap.innerHTML = '<div style="font-size:11px;color:var(--t2)">Staff page access configured per-user under User Management.</div>';
}

function renderTempMasters() {
  var tWrap = $('ms-temp-master-list');
  var aSel = $('tm-admin-sel');
  if (aSel) {
    aSel.innerHTML = '<option value="">-- Select Admin --</option>' + (typeof allAdmins === 'function' ? allAdmins() : ADMINS).map(function(a){
      return '<option value="' + esc(a.user) + '">' + esc(a.name) + ' (@' + esc(a.user) + ')</option>';
    }).join('');
  }
  if (tWrap) {
    var tmList = DB.tempMasters || [];
    tWrap.innerHTML = tmList.length ? tmList.map(function(tm, idx){
      return '<div class="data-card" style="padding:8px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center">'
        + '<div><strong>' + esc(tm.user) + '</strong> until ' + fmtDate(tm.until) + ' <span style="font-size:9px;color:var(--t3)">(' + esc(tm.reason||'') + ')</span></div>'
        + '<button class="btn btn-danger btn-sm" onclick="DB.tempMasters.splice(' + idx + ',1);saveDB();renderTempMasters();toast(\'Access revoked\')">Revoke</button></div>';
    }).join('') : '<div style="font-size:10px;color:var(--t3)">No active temporary master elevations.</div>';
  }
}
function grantTempMaster() {
  var user = val('tm-admin-sel');
  var until = val('tm-until');
  var reason = val('tm-reason');
  if (!user || !until) { uiAlert('Please select admin and expiry datetime'); return; }
  DB.tempMasters = DB.tempMasters || [];
  DB.tempMasters.push({ user: user, until: until, reason: reason, grantedBy: (CU?CU.name:'Master'), ts: new Date().toISOString() });
  saveDB();
  renderTempMasters();
  toast('Temporary master access granted to @' + user);
}

/* open / guard */
function openMasterSettings() {
  if (!CU) return;
  if (CU.role !== 'master' && !isTempMaster()) {
    toast('Master access only', 'var(--err)'); return;
  }
  if (typeof loadBrandingFields === 'function') loadBrandingFields();
  if (typeof loadCompanyFields === 'function') loadCompanyFields();
  if (typeof loadSystemFields === 'function') loadSystemFields();
  if (typeof renderMasterPorts === 'function') renderMasterPorts();
  if (typeof renderRolePermissions === 'function') renderRolePermissions();
  if (typeof renderTempMasters === 'function') renderTempMasters();
  _doOpenModal('m-master-settings');
}

/* ── tab switcher ── */
function switchMasterTab(tab) {
  var modal = document.getElementById('m-master-settings');
  if (!modal) return;
  modal.querySelectorAll('.tab').forEach(function(t){ t.classList.remove('on'); });
  modal.querySelectorAll('.tab-panel').forEach(function(p){ p.classList.remove('on'); });
  var t = modal.querySelector('.tab[onclick*="\''+tab+'\'"]');
  var p = document.getElementById('mstab-'+tab);
  if (t) t.classList.add('on');
  if (p) p.classList.add('on');
  if (tab === 'loginhistory') renderLoginHistory();
  if (tab === 'activity')     renderAdminActivity();
  if (tab === 'security')     { renderExportLockSettings(); renderAnnouncementField(); }
  if (tab === 'admincreds')   renderAdminCredentials();
}

/* ── ADMIN CREDENTIALS LIST ─────────────────────────────────── */
function gpGo(page) { var n = document.querySelector('[data-page='+page+']'); if (n) n.click(); }
function gpMs(tab) { if (typeof openMasterSettings==='function') openMasterSettings(); setTimeout(function(){ if (typeof switchMasterTab==='function') switchMasterTab(tab); }, 120); }
function renderGodPanel() {
  var el = document.getElementById('godpanel-content'); if (!el) return;
  if (!CU || CU.role !== 'master') { el.innerHTML = '<div class="empty">Master Admin only. This panel is restricted.</div>'; return; }

  // counts for live context
  var adminCount = (typeof allAdmins==='function') ? allAdmins().length : (ADMINS.length + (DB.dynamicAdmins||[]).length);
  var staffCount = (DB.users||[]).length;
  var pendingReq = (DB.adminRequests||[]).filter(function(r){return r.status==='Pending';}).length;
  var exportLocked = ((DB.masterConfig||{}).exportLocked||[]).length;
  var vaultSet = !!((DB.masterConfig||{}).vaultPIN);
  var hiddenNav = ((DB.masterConfig||{}).hiddenNavPages||[]).length;
  var fbReady = (typeof FB_READY!=='undefined' && FB_READY);

  function tile(icon, title, desc, onclick, badge) {
    var b = badge ? '<span style="position:absolute;top:10px;right:10px;font-size:9px;background:var(--accent);color:#fff;padding:1px 7px;border-radius:10px">'+badge+'</span>' : '';
    return '<div onclick="'+onclick+'" style="position:relative;cursor:pointer;border:1px solid var(--b1);border-radius:10px;padding:14px;background:var(--bg1);transition:.15s" '
      + 'onmouseover="this.style.borderColor=\'var(--accent)\';this.style.background=\'var(--bg2)\'" onmouseout="this.style.borderColor=\'var(--b1)\';this.style.background=\'var(--bg1)\'">'
      + b
      + '<div style="font-size:20px;margin-bottom:6px">'+icon+'</div>'
      + '<div style="font-size:12px;font-weight:700;margin-bottom:2px">'+title+'</div>'
      + '<div style="font-size:10px;color:var(--t3);line-height:1.4">'+desc+'</div></div>';
  }
  function section(title, sub, tiles) {
    return '<div style="margin-bottom:20px">'
      + '<div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.6px;color:var(--accent);margin-bottom:2px">'+title+'</div>'
      + '<div style="font-size:10px;color:var(--t3);margin-bottom:10px">'+sub+'</div>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px">'+tiles+'</div></div>';
  }

  var html = '';

  if (pendingReq) {
    html += '<div style="border:1px solid var(--warn);border-radius:10px;padding:10px 14px;margin-bottom:16px;background:rgba(245,158,11,.06);font-size:12px">'
      + '⚠ <strong>'+pendingReq+' pending admin change request'+(pendingReq>1?'s':'')+'</strong> — '
      + '<a href="#" onclick="event.preventDefault();(function(){openMasterSettings();setTimeout(function(){switchMasterTab(\'admincreds\');},120);})()" style="font-weight:700;color:var(--accent)">Review now</a></div>';
  }

  html += section('People & Access', 'Who can log in and what they can see',
      tile('🛡️','Fleet Administrators','Edit names, reset passwords, transfer rights','gpMs(\'admincreds\')', adminCount+' admins')
    + tile('👥','Staff Users','Create staff, set their page access','gpGo(\'users\')', staffCount+' staff')
    + tile('🔑','Access Rights','Page-by-page permissions per admin','gpMs(\'roles\')')
    + tile('📨','Change Requests','Approve or reject admin requests','gpMs(\'admincreds\')', pendingReq?pendingReq+' pending':'')
  );

  html += section('Locks & Gates', 'Restrict sensitive actions',
      tile('📤','Export Lock','Block Excel export for chosen admins','gpMs(\'roles\')', exportLocked?exportLocked+' locked':'')
    + tile('🔒','Vault PIN','Set the PIN that guards the vault','gpGo(\'vault\')', vaultSet?'PIN set':'no PIN')
    + tile('🗝','Vault Access','Choose who can open the vault','gpMs(\'roles\')')
    + tile('💳','PO & Finance','Who can raise POs / process finance','gpMs(\'roles\')')
  );

  html += section('Look & Layout', 'Shape the app for everyone',
      tile('📋','Sidebar & Pages','Hide, show, reorder, rename pages','gpMs(\'system\')', hiddenNav?hiddenNav+' hidden':'')
    + tile('🎨','Branding & Theme','Logo, colours, company identity','gpMs(\'branding\')')
    + tile('📢','Announcement','Post a banner all users see','gpMs(\'system\')')
    + tile('⚓','Dashboard Port','Set the tide port on the dashboard','gpMs(\'ports\')')
  );

  html += section('Data & Content', 'Lists, categories, and the foundation',
      tile('💾','Backup &amp; Restore','Download JSON backup, insert/merge files','openBackupManager()')
    + tile('🏷','Category Lists','Edit 28 dropdown lists (parts, vendors…)','gpMs(\'system\')')
    + tile('🏢','Company Profile','Company details and documents','gpMs(\'company\')')
    + tile('🔥','Cloud Backend','Connect Firebase for safe, unlimited data','gpMs(\'system\')', fbReady?'connected':'not set')
    + tile('🗑','Clear All Data','Wipe everything (use with care)','gpMs(\'system\')')
  );

  el.innerHTML = html;
}
function renderGodPanelPage(){ renderGodPanel(); }
function renderAdminCredentials() {
  var el = document.getElementById('ms-admin-creds-list'); if (!el) return;
  if (!CU || CU.role !== 'master') { el.innerHTML='<div class="empty">Master Admin only</div>'; return; }

  var allAdminsR = [resolveAdmin(MASTER)].concat(ADMINS.map(resolveAdmin)).concat((DB.dynamicAdmins||[]).map(resolveAdmin));
  var pending = (DB.adminRequests||[]).filter(function(r){return r.status==='Pending';});
  var reqPanel = '';
  if (pending.length) {
    reqPanel = '<div style="margin-bottom:12px;border:1px solid var(--warn);border-radius:8px;padding:10px;background:rgba(245,158,11,.05)">'
      + '<div style="font-size:11px;font-weight:700;margin-bottom:6px;color:var(--warn)">⚠ Pending Admin Change Requests ('+pending.length+')</div>'
      + pending.map(function(r){
          return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid var(--b1)">'
            + '<div style="font-size:11px"><strong>'+esc(r.adminName)+'</strong>: '+esc(r.request)+' <span style="color:var(--t3);font-size:9px">'+fmtDate(r.date)+'</span></div>'
            + '<div style="display:flex;gap:4px"><button class="btn btn-success btn-sm" style="font-size:9px" onclick="resolveAdminRequest(\''+r.id+'\',\'Approved\')">Approve</button>'
            + '<button class="btn btn-danger btn-sm" style="font-size:9px" onclick="resolveAdminRequest(\''+r.id+'\',\'Rejected\')">Reject</button></div></div>';
        }).join('') + '</div>';
  }
  el.innerHTML = reqPanel + '<table style="width:100%;border-collapse:collapse;font-size:11px">' +
    '<thead><tr style="background:var(--bg2)"><th style="padding:8px 10px;text-align:left;font-size:9px;font-weight:700;color:var(--t3)">NAME</th><th style="padding:8px 10px;text-align:left;font-size:9px;font-weight:700;color:var(--t3)">USERNAME</th><th style="padding:8px 10px;text-align:left;font-size:9px;font-weight:700;color:var(--t3)">ROLE</th><th style="padding:8px 10px;text-align:left;font-size:9px;font-weight:700;color:var(--t3)">DESIGNATION</th><th style="padding:8px 10px;text-align:left;font-size:9px;font-weight:700;color:var(--t3)">PASSWORD</th><th style="padding:8px 10px;text-align:left;font-size:9px;font-weight:700;color:var(--t3)">MANAGE</th></tr></thead><tbody>' +
    allAdminsR.map(function(a) {
      var isPwd = a.password && !a.password.startsWith('h:');
      var rightsBtn = a.role==='master' ? '' : '<button class="btn btn-primary btn-sm" style="font-size:9px" onclick="masterEditAdminRights(\''+a.id+'\')">Rights</button>';
      return '<tr style="border-bottom:1px solid var(--b1)">' +
        '<td style="padding:7px 10px;font-weight:700">'+esc(a.name)+'</td>' +
        '<td style="padding:7px 10px;font-family:var(--fm);color:var(--accent)">'+esc(a.username)+'</td>' +
        '<td style="padding:7px 10px"><span class="'+(a.role==='master'?'role-chip-master':'role-chip-admin')+'">'+a.role+'</span></td>' +
        '<td style="padding:7px 10px;color:var(--t3);font-size:10px">'+esc(a.desig||'—')+'</td>' +
        '<td style="padding:7px 10px;font-family:var(--fm)">'+(isPwd ? '<span style="color:var(--warn)">'+esc(a.password)+'</span>' : '<span style="color:var(--t3)">••••••• (hashed)</span>')+'</td>' +
        '<td style="padding:7px 10px"><div style="display:flex;gap:4px;flex-wrap:wrap">' +
          '<button class="btn btn-outline btn-sm" style="font-size:9px" onclick="masterEditAdmin(\''+a.id+'\')">Edit</button>' +
          '<button class="btn btn-accent btn-sm" style="font-size:9px" onclick="masterResetAdminPassword(\''+a.id+'\')">Reset Pwd</button>' +
          rightsBtn +
        '</div></td>' +
        '</tr>';
    }).join('') +
    '</tbody></table>';

  // Populate reset select
  var resetSel = document.getElementById('reset-admin-sel');
  if (resetSel) {
    resetSel.innerHTML = allAdminsR.filter(function(a){ return a.id !== 'm1'; })
      .map(function(a){ return '<option value="'+a.id+'">'+a.name+' (@'+a.username+')</option>'; }).join('');
  }
}

function masterResetPassword() {
  if (!CU || CU.role !== 'master') { uiAlert('Master Admin only'); return; }
  var selEl = document.getElementById('reset-admin-sel');
  var newPw  = (document.getElementById('reset-admin-pw')||{}).value||'';
  if (!selEl || !selEl.value) { uiAlert('Select an admin to reset'); return; }
  var _e1 = validatePassword(newPw); if (_e1) { uiAlert(_e1); return; }
  var id = selEl.value;
  // Find in ADMINS or dynamicAdmins
  var found = ADMINS.find(function(a){ return a.id===id; }) ||
              (DB.dynamicAdmins||[]).find(function(a){ return a.id===id; });
  if (!found) { uiAlert('Admin not found'); return; }
  found.password = newPw;
  if ((DB.dynamicAdmins||[]).find(function(a){ return a.id===id; })) saveDB();
  renderAdminCredentials();
  document.getElementById('reset-admin-pw').value = '';
  audit('Master reset password for: '+found.name, 'var(--err)');
  toast('Password reset for '+found.name+' → '+newPw);
}

/* ── CHANGE PASSWORD (any user) ──────────────────────────────── */
function openChangePassword() {
  if (!CU) return;
  var infoEl = document.getElementById('chpw-user-info');
  if (infoEl) infoEl.textContent = 'Changing password for: ' + CU.name + ' (@' + CU.username + ')';
  clearFields(['chpw-current','chpw-new','chpw-confirm']);
  var strEl = document.getElementById('chpw-strength');
  if (strEl) strEl.textContent = '';
  _doOpenModal('m-change-password');
}

/* doChangePassword → see TWAuth secure login block */

var SYSTEM_SEARCH_PAGES = [
  // 1. Overview & Fleet Operations
  { name: 'Dashboard & Fleet Overview', keywords: 'dashboard kpi fleet active overview status weather alerts briefing stats', icon: '📊', page: 'dashboard', sub: 'Fleet summary, active operations, live weather, and critical tickers' },
  { name: 'Registered Fleet Vessels', keywords: 'vessels tugs fleet boats barges saarvin specs imo bhp bollard pull stationed particulars drawings engine', icon: '🚢', page: 'vessels', sub: 'Fleet technical specifications, certificates, machinery, and status' },
  { name: 'Vessel Certificates & Expiries', keywords: 'certificates certs compliance survey IRS MMD class expiry renewals statutory trading insurance', icon: '📜', page: 'certificates', sub: 'Statutory vessel certificates, 30/15/7-day alerts, and surveyor details' },
  { name: 'Maintenance & Overhauls', keywords: 'maintenance service repair engine overhauls running hours due pms preventive', icon: '🔧', page: 'maintenance', sub: 'Preventive maintenance schedules, engine overhauls, and jobs' },
  { name: 'Deficiency Tracker & Audits', keywords: 'deficiencies audits defects non-conformity safety rectifications audit observations', icon: '⚠️', page: 'deficiency', sub: 'Vessel defects, audit observations, and corrective action logs' },
  { name: 'Voyage Log & Towage Runs', keywords: 'voyage towage passage trip sea route cargo master departure arrival harbor limits', icon: '⚓', page: 'voyage', sub: 'Voyage logs, towing operations, harbor shifts, and transit reports' },
  { name: 'Daily Operations Report (DOR)', keywords: 'dor daily operations report operational log fuel rob dg hours master berth status weather briefing', icon: '📋', page: 'dor', sub: 'Comprehensive daily operational logs, fuel consumption, and weather reports' },
  { name: 'Oil Record Book (ORB)', keywords: 'orb oil record book marpol bilges sludge bunkering discharge cargo log machinery space', icon: '🛢️', page: 'orb', sub: 'Official Part I MARPOL machinery space operations and bilge transfers' },
  { name: 'VTMS & Port Movement Log', keywords: 'vtms radio vhf port movements pilotage inbound outbound call sign radar station', icon: '📡', page: 'vtms', sub: 'Port entry clearances, VHF communications, and radar tracking' },

  // 2. Fuel & Machinery
  { name: 'Fuel Intelligence & HSD Log', keywords: 'fuel HSD diesel bunkering ROB consumption receipts tanker generator soundings', icon: '⚡', page: 'fuel', sub: 'Daily fuel logs, trip consumption, fuel efficiency, and tanker deliveries' },
  { name: 'Bunker Receipts & BDN', keywords: 'bunker receipts bdn delivery notes supplier tanker grade density bunker analysis', icon: '⛽', page: 'bunker', sub: 'Bunker Delivery Notes (BDN), tanker transfers, and fuel vouchers' },
  { name: 'HSD Shore Balance & Tanks', keywords: 'hsd balance shore stock tank inventory sounding storage shore fuel', icon: '🛢️', page: 'hsd-balance', sub: 'Shore-based fuel storage, tank soundings, and net fleet balance' },
  { name: 'HSD Fleet Comparison', keywords: 'hsd compare consumption efficiency fleet metrics fuel analytics vessel comparison', icon: '📈', page: 'hsd-compare', sub: 'Comparative vessel fuel efficiency, consumption benchmarks, and trends' },
  { name: 'Engine Running Hours Tracker', keywords: 'running hours main engine dg generator auxiliary rh counter overhaul due', icon: '⏱️', page: 'running-hours', sub: 'Main engine and generator running hour counters with service alerts' },
  { name: 'Site & Vessel Visits', keywords: 'visits superintendent inspection technical site visit boardings audit', icon: '📍', page: 'visit', sub: 'Superintendent and technical visit logs with inspection notes' },

  // 3. Materials & Inventory
  { name: 'Materials Provided (Outward Challans)', keywords: 'materials challan inward outward dispatch delivery stock transfer items challans delivery', icon: '📦', page: 'mat-provided', sub: 'Material delivery challans, printed dispatch receipts, and stock tracking' },
  { name: 'Material Requisitions & Indents', keywords: 'requests requisitions indents order parts urgency spares approval workflow', icon: '🛒', page: 'mat-request', sub: 'Vessel part requisitions, approval workflows, and status' },
  { name: 'Spares Inventory & Stock', keywords: 'spares parts inventory equipment stock items storage warehouse reorder levels', icon: '⚙️', page: 'spares', sub: 'Spare parts stock inventory, min levels, and technical specs' },
  { name: 'Equipment In/Out Register', keywords: 'equipment movement in out transfer portable pumps hoses shackles tools', icon: '🔌', page: 'equip-register', sub: 'Temporary equipment dispatch and return tracking' },
  { name: 'Part Specifications Catalog', keywords: 'part specs technical drawing engine filters pump valves serial specifications', icon: '📐', page: 'part-specs', sub: 'Detailed machinery parts specifications, part numbers, and drawings' },
  { name: 'Equipment Lifecycle Engine', keywords: 'cycle lifecycle inspections survey overhaul renewal timeline machinery life', icon: '🔄', page: 'cycle', sub: 'Component lifecycle tracking, surveys, and overhaul timers' },

  // 4. Commercial & Finance
  { name: 'Invoices & Commercial Challans', keywords: 'invoices billing commercial challans client payments gst amounts tax ledger', icon: '🧾', page: 'invoices', sub: 'Tax invoices, outward commercial delivery challans, and ledger' },
  { name: 'Quotations & Rate Estimates', keywords: 'quotations quote estimate pricing charter proposal rate commercial bid', icon: '💼', page: 'quotations', sub: 'Commercial towing quotes, rate calculations, and client proposals' },
  { name: 'Purchase Orders & Procurement', keywords: 'purchase orders po procurement vendor supplier order supply requisition', icon: '📄', page: 'po-module', sub: 'Official PO generation, supplier orders, and delivery tracking' },
  { name: 'Fleet Expenses & Petty Cash', keywords: 'expenses petty cash vouchers payment advice receipts finance accounts ledger', icon: '💸', page: 'expenses', sub: 'Vessel petty cash, operational expenses, and payment vouchers' },
  { name: 'Crew Salary Processing', keywords: 'salary wages pay slips crew deductions gross net bank transfer upi payout', icon: '💰', page: 'salary', sub: 'Monthly crew salary processing, payslips, and payment records' },

  // 5. People & Manning
  { name: 'Crew Manning & INDOS Manifest', keywords: 'crew sailors officers captain chief engineer deckhand cdc indos salary sign on', icon: '👤', page: 'crew', sub: 'Active shipboard crew manifest, rank, CDC, and INDOS database' },
  { name: 'Ex-Crew Archive & Records', keywords: 'ex-crew history relieving terminated past crew records seafarers archive', icon: '📋', page: 'ex-crew', sub: 'Historical records and performance ratings of relieved crew' },
  { name: 'Crew Sign-In/Out Register', keywords: 'signin register sign on sign off attendance muster roll embarkation', icon: '📝', page: 'signin-register', sub: 'Daily embarkation/disembarkation register and muster tracking' },
  { name: 'Crew Leave Management', keywords: 'leave records vacation relief crew sign off approval holidays rotation', icon: '🌴', page: 'leave', sub: 'Leave applications, rotation planning, and relief assignments' },
  { name: 'Crew Contracts & Agreements', keywords: 'contracts crew agreement articles of agreement mlc 2006 terms employment', icon: '📑', page: 'contracts', sub: 'MLC 2006 seafarer employment agreements and contract expiry tracking' },
  { name: 'Next of Kin (NOK) Contacts', keywords: 'nok next of kin family emergency relations mobile home contacts', icon: '👨‍👩‍👧', page: 'nok', sub: 'Crew family contacts and emergency notification registry' },
  { name: 'Office Staff Management', keywords: 'office staff employees shore team personnel admin department management', icon: '🏬', page: 'office-staff', sub: 'Shore office team, contact directory, and departmental staff' },

  // 6. Maritime Letters & Document Vaults
  { name: 'Letter & Email Formats', keywords: 'letter letters email formats application mmd gmb noc clearance maritime memo certificate service draft templates', icon: '✉️', page: 'letters', sub: 'Official maritime letter templates, GMB/MMD applications, and sea time letters' },
  { name: 'Letterhead & Stamps Vault', keywords: 'letterhead stamps vault seal official signature blank header footer logo pdf', icon: '🔒', page: 'letterhead-vault', sub: 'Secure admin-locked repository for official company letterheads & seals' },
  { name: 'Document Vault & Files', keywords: 'vault documents folders pdf uploads drawings files archive blueprints', icon: '📁', page: 'vault', sub: 'Secure folder-wise repository for drawings, manuals, and records' },
  { name: 'Document Submissions Log', keywords: 'doc submissions authority ack acknowledgement customs port mmd submission', icon: '📨', page: 'doc-submissions', sub: 'Statutory document filings, acknowledgement numbers, and submissions' },

  // 7. Safety, Statutory & Tools
  { name: 'Pre-Voyage Checklists & Drills', keywords: 'checklists pre voyage safety checks drills fire abandon ship sopep', icon: '✅', page: 'checklists', sub: 'Safety checklists, emergency drills, and verification records' },
  { name: 'Astronomical Lunar Tide Engine', keywords: 'tides lunar moon stream water level depth spring neap eclipse sikka bedi kandla mundra', icon: '🌙', page: 'tides', sub: 'Real-time harmonic tidal waves, moon phase, and UKC draft calculator' },
  { name: 'Swachh Sagar Portal Log', keywords: 'swachh sagar port portal waste clearance dgs green port', icon: '🌊', page: 'swachh-sagar', sub: 'Government port environmental compliance and portal entries' },
  { name: 'Plastic & Garbage Log Book', keywords: 'plastic garbage waste logbook marpol annex v disposal incinerator', icon: '♻️', page: 'plastic-waste', sub: 'MARPOL Annex V garbage discharge and shore disposal logs' },
  { name: 'Fleet Vehicles & Fuel', keywords: 'vehicles fleet cars trucks drivers fuel log registration insurance', icon: '🚗', page: 'vehicles', sub: 'Company support vehicles, maintenance, insurance, and fuel logs' },
  { name: 'Vendors & Suppliers Directory', keywords: 'vendors suppliers workshop stores chandler contacts directory phone address', icon: '🏪', page: 'vendors', sub: 'Approved marine suppliers, repair workshops, and service partners' },
  { name: 'Alert Contacts Directory', keywords: 'contacts directory phone numbers port officers mmd agents emergency hotlines', icon: '📞', page: 'contacts-dir', sub: 'Quick emergency contact numbers, agents, and port authorities' },
  { name: 'Task List & Staff Assignments', keywords: 'tasks assignments todo staff due completed work operational jobs', icon: '☑️', page: 'tasklist', sub: 'Fleet operations task delegation, deadlines, and completion tracking' },
  { name: 'Work Orders Tracker', keywords: 'work orders charterer client jobs maintenance work contract jobs', icon: '📋', page: 'workorders', sub: 'Client work orders, charter scopes, and operational execution' },

  // 8. Governance & Administration
  { name: 'Company Profiles & Letterheads', keywords: 'companies company profiles clients suppliers agents sister entity ace marine emerald bank accounts gst pan ifsc letterhead', icon: '🏢', page: 'companies', sub: 'Legal entities, bank accounts, GSTIN, PAN, and corporate letterhead settings' },
  { name: 'User & Admin Management', keywords: 'users admin master staff credentials permissions access roles passwords', icon: '👥', page: 'users', sub: 'Manage administrators, staff user accounts, and access rights' },
  { name: 'Master Control Desk & Governance', keywords: 'master godpanel settings configuration audit locks elevation governance', icon: '👑', page: 'godpanel', sub: 'Master administrator system controls, company profiles, and system locks' },
  { name: 'Backup, Extraction & Restore', keywords: 'backup restore export json zip download offline extraction input disaster recovery', icon: '💾', page: 'backup', sub: 'Universal offline backup exporter and lossless data input engine' },
  { name: 'Security Audit Log', keywords: 'seclog security login attempts audit trail ip timestamp failed logins', icon: '🛡️', page: 'seclog', sub: 'Security audit trail, logins, failed attempts, and role elevations' },
  { name: 'User Activity Log', keywords: 'activity log audit history actions updates vessel modifications deletions', icon: '📜', page: 'actlog', sub: 'Complete chronological history of fleet actions across all users' }
];

/* ══════════════════════════════════════════════════════════════
   UNIFIED 48-MODULE UNIVERSAL OMNISEARCH ENGINE
══════════════════════════════════════════════════════════════ */
var _searchTimeout = null;
var _activeSearchFilter = 'all';

function filterSearchCategory(cat, btn) {
  _activeSearchFilter = cat;
  document.querySelectorAll('.search-filter-pill').forEach(function(b){
    b.classList.remove('on');
    b.style.background = 'var(--bg2)';
    b.style.color = 'var(--t2)';
    b.style.borderColor = 'var(--b2)';
  });
  if (btn) {
    btn.classList.add('on');
    btn.style.background = 'var(--accent)';
    btn.style.color = '#fff';
    btn.style.borderColor = 'var(--accent)';
  }
  var inp = document.getElementById('global-search-input2') || document.getElementById('global-search-input');
  if (inp) runGlobalSearch(inp.value);
}

function openSearchPanel(initialQuery) {
  var panel = document.getElementById('global-search-panel');
  if (!panel) return;
  panel.style.display = 'block';
  var inp = document.getElementById('global-search-input2');
  if (inp) {
    if (initialQuery !== undefined && initialQuery !== null) inp.value = initialQuery;
    inp.focus();
    inp.select();
    if (inp.value) runGlobalSearch(inp.value);
  }
  _searchOpen = true;
}

function closeSearchPanel() {
  var panel = document.getElementById('global-search-panel');
  if (panel) panel.style.display = 'none';
  var resDiv = document.getElementById('global-search-results');
  if (resDiv) resDiv.style.display = 'none';
  var inp1 = document.getElementById('global-search-input');
  if (inp1) inp1.value = '';
  var inp2 = document.getElementById('global-search-input2');
  if (inp2) inp2.value = '';
  var psr = document.getElementById('panel-search-results');
  if (psr) psr.innerHTML = '<div style="text-align:center;padding:36px;color:var(--t3);font-size:13px">Start typing to search across all 48 fleet modules and document archives...</div>';
  var badge = document.getElementById('search-count-badge');
  if (badge) badge.style.display = 'none';
  _searchOpen = false;
}

function toggleGlobalSearch() {
  var panel = document.getElementById('global-search-panel');
  if (panel && panel.style.display === 'block') {
    closeSearchPanel();
  } else {
    var inp1 = document.getElementById('global-search-input');
    openSearchPanel(inp1 ? inp1.value : '');
  }
}

function closeGlobalSearch() {
  closeSearchPanel();
}

function runGlobalSearch(q) {
  clearTimeout(_searchTimeout);
  q = String(q || '').trim().toLowerCase();
  
  // Sync inputs
  var topInp   = document.getElementById('global-search-input');
  var modalInp = document.getElementById('global-search-input2');
  var sideInp  = document.getElementById('sidebar-search-input');
  if (topInp && document.activeElement !== topInp && topInp.value !== q) topInp.value = q;
  if (modalInp && document.activeElement !== modalInp && modalInp.value !== q) modalInp.value = q;
  if (sideInp && document.activeElement !== sideInp && sideInp.value !== q) sideInp.value = q;

  var resDiv    = document.getElementById('global-search-results');
  var listDiv   = document.getElementById('search-result-list');
  var summary   = document.getElementById('search-result-summary');
  var panelList = document.getElementById('panel-search-results');
  var badge     = document.getElementById('search-count-badge');
  
  if (q.length === 0) {
    if (resDiv) resDiv.style.display = 'none';
    if (panelList) panelList.innerHTML = '<div style="text-align:center;padding:40px 20px;color:var(--t3)"><div style="font-size:36px;margin-bottom:8px">⚡</div><div style="font-size:14px;font-weight:700;color:var(--t1)">Universal Fleet Search</div><div style="font-size:11.5px;margin-top:4px">Type anything to search across all 48 modules, vessels, voyage permissions, emails, certificates, crew, invoices, and bank statements.</div></div>';
    if (badge) badge.style.display = 'none';
    return;
  }
  
  if (q.length < 2) {
    var promptHtml = '<div style="padding:28px;text-align:center;color:var(--t3);font-size:11.5px">Type at least 2 characters to search across all 48 modules...</div>';
    if (listDiv) listDiv.innerHTML = promptHtml;
    if (panelList) panelList.innerHTML = promptHtml;
    if (summary) summary.textContent = 'Ready to search';
    if (badge) badge.style.display = 'none';
    return;
  }

  _searchTimeout = setTimeout(function() {
    var results = [];

    function hit(module, categoryGroup, icon, title, subtitle, page, targetId, extra) {
      if (_activeSearchFilter !== 'all' && _activeSearchFilter !== categoryGroup) return;
      title = String(title || '');
      subtitle = String(subtitle || '');
      extra = String(extra || '');
      var searchStr = (title + ' ' + subtitle + ' ' + extra).toLowerCase();
      if (searchStr.indexOf(q) !== -1) {
        results.push({
          module: module,
          categoryGroup: categoryGroup,
          icon: icon,
          title: title,
          subtitle: subtitle,
          page: page,
          targetId: targetId
        });
      }
    }

    // ── 1. ALL SYSTEM NAVIGATION PAGES & 48 MODULES ──────────
    (SYSTEM_SEARCH_PAGES || []).forEach(function(p) {
      if ((p.name + ' ' + p.keywords + ' ' + p.sub).toLowerCase().indexOf(q) !== -1) {
        if (_activeSearchFilter === 'all') {
          results.push({
            module: 'Navigation Target',
            categoryGroup: 'nav',
            icon: p.icon,
            title: 'Go to: ' + p.name,
            subtitle: p.sub,
            page: p.page
          });
        }
      }
    });

    // ── 2. STRUCTURED DOCUMENT VAULT & PERMISSIONS ───────────
    (DB.vaultDocs || []).forEach(function(d) {
      var vText = (d.vessel === '__other__' || d.vessel === 'other') ? 'Other / General Fleet' : (d.vesselName || vname(d.vessel));
      hit('Document Vault & Approvals', 'vault', '📁', d.title, (d.category || 'Vault Doc') + ' · ' + vText + (d.docDate ? ' · ' + fmtDate(d.docDate) : ''), 'vault', d.id, (d.refNo||'') + ' ' + (d.notes||'') + ' ' + (d.fileName||'') + ' ' + (d.uploadedBy||''));
    });

    // ── 3. LETTERHEAD & STAMPS VAULT ─────────────────────────
    if (DB.letterheadVault && DB.letterheadVault.files) {
      (DB.letterheadVault.files || []).forEach(function(f, i) {
        hit('Letterhead & Stamps Vault', 'vault', '🔒', f.name, 'Letterhead & Stamps Vault' + (f.uploadedBy ? ' · By ' + f.uploadedBy : ''), 'letterhead-vault', i, f.type||'');
      });
    }

    // ── 4. DOCUMENT CYCLES & DOSSIERS ────────────────────────
    (DB.docCycles || []).forEach(function(cyc) {
      hit('Document Cycle Dossier', 'vault', '📋', cyc.title || 'Document Cycle', vname(cyc.vessel) + ' · ' + (cyc.templateName||'Cycle') + ' · ' + (cyc.status||'Active'), 'doc-cycles', cyc.id, (cyc.stage||'') + ' ' + (cyc.remarks||''));
    });

    // ── 5. FLEET VESSELS & BLUEPRINTS ────────────────────────
    (DB.vessels || []).forEach(function(v) {
      hit('Fleet Vessel', 'vessel', '🚢', v.name, (v.type||'') + (v.cat ? ' · ' + v.cat : '') + (v.hp ? ' · ' + v.hp : '') + (v.imo ? ' · IMO ' + v.imo : ''), 'vessels', v.id, (v.desc||'') + ' ' + (v.stationed||'') + ' ' + (v.engmodel||'') + ' ' + (v.flag||''));
      (v.customDocs || []).forEach(function(cd) {
        hit('Vessel Drawing / Document', 'vessel', '📐', cd.name, v.name + ' · Technical Drawing / Manual', 'vessels', v.id, cd.category||'');
      });
    });

    // ── 6. STATUTORY CERTIFICATES ────────────────────────────
    (DB.certs || []).forEach(function(c) {
      hit('Statutory Certificate', 'cert', '📜', c.name, vname(c.vessel) + (c.auth ? ' · ' + c.auth : '') + (c.expiry ? ' · Exp: ' + fmtDate(c.expiry) : ''), 'certificates', c.id, (c.certNo||'') + ' ' + (c.auth||'') + ' ' + (c.type||''));
    });

    // ── 7. CREW MANNING ──────────────────────────────────────
    (DB.crew || []).forEach(function(m) {
      hit('Crew Member', 'crew', '👤', m.name, (m.role||'Crew') + (m.vessel ? ' · ' + vname(m.vessel) : '') + (m.mob ? ' · ' + m.mob : ''), 'crew', m.id, (m.indos||'') + ' ' + (m.cdc||'') + ' ' + (m.crewno||'') + ' ' + (m.station||''));
    });

    // ── 8. EX-CREW ARCHIVE ───────────────────────────────────
    (DB.exCrew || []).forEach(function(e) {
      hit('Ex-Crew Archive', 'crew', '📋', e.name, (e.role||'') + (e.mob ? ' · ' + e.mob : '') + (e.relieved ? ' · Relieved ' + fmtDate(e.relieved) : ''), 'ex-crew', e.id, (e.indos||'') + ' ' + (e.reason||'') + ' ' + (e.vessels||''));
    });

    // ── 9. DAILY OPERATIONS REPORTS (DOR) ────────────────────
    (DB.dorEntries || []).forEach(function(d) {
      hit('DOR Report', 'ops', '📋', fmtDate(d.date) + ' — ' + vname(d.vessel), (d.port||'') + (d.status ? ' · ' + d.status : '') + (d.master ? ' · Capt. ' + d.master : ''), 'dor', d.id, (d.activity||'') + ' ' + (d.remarks||'') + ' ' + (d.location||''));
    });

    // ── 10. OIL RECORD BOOK (ORB) ────────────────────────────
    (DB.orbEntries || []).forEach(function(e) {
      hit('ORB Log', 'ops', '🛢️', 'Code ' + (e.code||'') + ' — ' + (e.operation||'').substring(0, 45), vname(e.vessel) + (e.date ? ' · ' + fmtDate(e.date) : '') + (e.qty ? ' · ' + e.qty + ' m³' : ''), 'orb', e.id, (e.officer||'') + ' ' + (e.tanks||'') + ' ' + (e.position||''));
    });

    // ── 11. VTMS & PORT MOVEMENTS ────────────────────────────
    (DB.vtmsLog || []).forEach(function(v) {
      hit('VTMS Log', 'ops', '📡', (v.type||'VTMS') + ' — ' + (v.port||'Port'), vname(v.vessel) + (v.date ? ' · ' + fmtDate(v.date) : '') + (v.status ? ' · ' + v.status : ''), 'vtms', v.id, (v.agent||'') + ' ' + (v.pilot||'') + ' ' + (v.purpose||'') + ' ' + (v.vhf||''));
    });

    // ── 12. TAX INVOICES & BILLING ───────────────────────────
    (DB.invoices || []).forEach(function(inv) {
      hit('Tax Invoice', 'finance', '🧾', inv.no || 'Invoice', (inv.docType||'Tax Invoice') + ' · ' + (inv.clientName||'') + (inv.total ? ' · ₹' + fmt(inv.total) : ''), 'invoices', inv.id, (inv.ref||'') + ' ' + (inv.status||'') + ' ' + (inv.desc||''));
    });

    // ── 13. COMMERCIAL QUOTATIONS ────────────────────────────
    (DB.quotations || []).forEach(function(qObj) {
      hit('Quotation', 'finance', '💼', qObj.no || 'Quote', (qObj.client||'') + (qObj.vessel ? ' · ' + vname(qObj.vessel) : '') + (qObj.total ? ' · ₹' + fmt(qObj.total) : ''), 'quotations', qObj.id, (qObj.subject||'') + ' ' + (qObj.scope||''));
    });

    // ── 14. PURCHASE ORDERS ──────────────────────────────────
    (DB.purchaseOrders || []).forEach(function(p) {
      hit('Purchase Order', 'finance', '📄', p.no || 'PO', vname(p.vessel) + (p.supplier ? ' · ' + p.supplier : '') + (p.status ? ' · ' + p.status : ''), 'po-module', p.id, (p.itemsSummary||'') + ' ' + (p.rem||''));
    });

    // ── 15. FLEET EXPENSES & PETTY CASH ──────────────────────
    (DB.expenses || []).forEach(function(exp) {
      hit('Expense Voucher', 'finance', '💸', (exp.voucherNo||'Voucher') + ': ' + (exp.cat||'General'), (exp.payee||'') + (exp.vessel ? ' · ' + vname(exp.vessel) : '') + (exp.amount ? ' · ₹' + fmt(exp.amount) : ''), 'expenses', exp.id, (exp.desc||'') + ' ' + (exp.mode||''));
    });

    // ── 16. BANK STATEMENTS & TRANSACTIONS ───────────────────
    (DB.bankStatements || []).forEach(function(b) {
      hit('Bank Statement', 'finance', '🏦', (b.bankName||'Bank') + ' · ' + (b.accNo||''), (b.desc||'') + (b.amount ? ' · ₹' + fmt(b.amount) : ''), 'bank-statements', b.id, (b.txId||'') + ' ' + (b.category||''));
    });

    // ── 17. PAYMENT ADVICES ──────────────────────────────────
    (DB.paymentAdvices || []).forEach(function(pa) {
      hit('Payment Advice', 'finance', '💳', (pa.adviceNo||'Payment Advice'), (pa.vendorName||'') + (pa.utr ? ' · UTR: ' + pa.utr : '') + (pa.totalAmount ? ' · ₹' + fmt(pa.totalAmount) : ''), 'payment-advices', pa.id, (pa.bankName||'') + ' ' + (pa.remarks||''));
    });

    // ── 18. CREW SALARY ──────────────────────────────────────
    (DB.salaries || []).forEach(function(s) {
      hit('Crew Salary Slip', 'finance', '💰', s.crewName + ' · ' + s.month, vname(s.vessel) + ' · ₹' + fmt(s.net) + ' net · ' + (s.mode||'Bank'), 'salary', s.id, (s.bank||'') + ' ' + (s.acc||''));
    });

    // ── 19. MATERIAL CHALLANS & REQUISITIONS ─────────────────
    (DB.materials || []).forEach(function(m) {
      var items = m.items ? m.items.map(function(i){ return i.item; }).join(', ') : (m.item||'');
      hit('Material Challan', 'ops', '📦', m.challanNo || 'Challan', vname(m.vessel) + (m.date ? ' · ' + fmtDate(m.date) : '') + (items ? ' · ' + items : ''), 'mat-provided', m.id, items + ' ' + (m.supplier||'') + ' ' + (m.rcvby||''));
    });
    (DB.requests || []).forEach(function(r) {
      hit('Material Requisition', 'ops', '🛒', (r.ref||'Req') + ': ' + (r.item||''), vname(r.vessel) + ' · ' + (r.urg||'') + (r.status ? ' · ' + r.status : ''), 'mat-request', r.id, (r.reqby||'') + ' ' + (r.status||''));
    });

    // ── 20. SPARES & PART SPECS ──────────────────────────────
    (DB.spares || []).forEach(function(s) {
      hit('Spare Part', 'ops', '⚙️', s.name, vname(s.vessel) + (s.partno ? ' · P/N: ' + s.partno : '') + (s.cat ? ' · ' + s.cat : ''), 'spares', s.id, (s.supplier||'') + ' ' + (s.invNo||''));
    });
    (DB.partSpecs || []).forEach(function(p) {
      hit('Part Specification', 'ops', '📐', p.equipment + (p.part ? ' — ' + p.part : ''), vname(p.vessel) + (p.make ? ' · ' + p.make : '') + (p.size ? ' · ' + p.size : ''), 'part-specs', p.id, (p.model||'') + ' ' + (p.partNo||''));
    });

    // ── 21. BUNKER RECEIPTS ──────────────────────────────────
    (DB.bunkerReceipts || []).forEach(function(b) {
      hit('Bunker Receipt', 'ops', '⛽', b.receiptNo || 'BDN Receipt', vname(b.vessel) + (b.supplier ? ' · ' + b.supplier : '') + (b.qty ? ' · ' + fmt(b.qty) + 'L' : ''), 'bunker', b.id, (b.grade||'') + ' ' + (b.driver||'') + ' ' + (b.vehicle||''));
    });

    // ── 22. PMS MAINTENANCE & DEFICIENCIES ───────────────────
    (DB.maint || []).forEach(function(m) {
      hit('PMS Maintenance', 'ops', '🔧', (m.type||'Maint') + ': ' + (m.desc||''), vname(m.vessel) + (m.next ? ' · Due ' + fmtDate(m.next) : '') + (m.status ? ' · ' + m.status : ''), 'maintenance', m.id, (m.status||'') + ' ' + (m.assigned||''));
    });
    (DB.defs || []).forEach(function(d) {
      hit('Deficiency / Defect', 'ops', '⚠️', d.desc, vname(d.vessel) + ' · ' + (d.sev||'') + (d.status ? ' · ' + d.status : ''), 'deficiency', d.id, (d.src||'') + ' ' + (d.assign||''));
    });

    // ── 23. VOYAGES & TOWING ─────────────────────────────────
    (DB.voyages || []).forEach(function(v) {
      hit('Voyage & Towing Log', 'ops', '⚓', (v.from||'?') + ' → ' + (v.to||'?'), vname(v.vessel) + (v.dep ? ' · ' + fmtDate(v.dep) : '') + (v.master ? ' · ' + v.master : ''), 'voyage', v.id, (v.cargo||'') + ' ' + (v.master||''));
    });

    // ── 24. VEHICLES, VENDORS, TASKS ─────────────────────────
    (DB.vehicles || []).forEach(function(v) {
      hit('Fleet Vehicle', 'ops', '🚗', v.regNo, (v.type||'') + (v.model ? ' · ' + v.model : '') + (v.driver ? ' · ' + v.driver : ''), 'vehicles', v.id, (v.engine||'') + ' ' + (v.chassis||'') + ' ' + (v.fuelType||''));
    });
    (DB.vendors || []).forEach(function(v) {
      hit('Vendor Directory', 'finance', '🏪', v.name, (v.cat||'') + (v.city ? ' · ' + v.city : '') + (v.phone ? ' · ' + v.phone : ''), 'vendors', v.id, (v.contact||'') + ' ' + (v.email||'') + ' ' + (v.gst||'') + ' ' + (v.notes||''));
    });
    (DB.taskList || []).forEach(function(t) {
      hit('Task Item', 'ops', '☑️', t.title, (t.assignedTo||'') + (t.due ? ' · Due ' + fmtDate(t.due) : '') + (t.status ? ' · ' + t.status : ''), 'tasklist', t.id, (t.desc||'') + ' ' + (t.cat||''));
    });
    (DB.workOrders || []).forEach(function(wo) {
      hit('Work Order', 'ops', '📋', wo.title, vname(wo.vessel) + (wo.charterer ? ' · ' + wo.charterer : '') + (wo.status ? ' · ' + wo.status : ''), 'workorders', wo.id, (wo.assignedTo||'') + ' ' + (wo.desc||''));
    });

    // ── 25. STAFF & ADMIN ACCOUNTS ───────────────────────────
    (DB.users || []).forEach(function(u) {
      hit('Staff User', 'ops', '👥', u.name, '@' + u.username + (u.desig ? ' · ' + u.desig : '') + (u.role ? ' · ' + u.role : ''), 'users', u.id, (u.email||'') + ' ' + (u.mob||''));
    });
    ([resolveAdmin(MASTER)].concat(allAdmins())).forEach(function(a) {
      if (a) hit('Administrator', 'ops', '👑', a.name, '@' + (a.username||'') + ' · ' + (a.desig||'Administrator'), 'users', a.id, (a.role||'') + ' ' + (a.email||''));
    });
    (DB.officeStaff || []).forEach(function(s) {
      hit('Office Staff', 'ops', '🏬', s.name, (s.role||'') + (s.mob ? ' · ' + s.mob : '') + (s.dept ? ' · ' + s.dept : ''), 'office-staff', s.id, (s.email||'') + ' ' + (s.dept||''));
    });

    // ── 26. CHECKLISTS, DRILLS, CONTRACTS, NOK ───────────────
    (DB.checklistRecords || []).forEach(function(r) {
      hit('Safety Checklist Run', 'ops', '✅', r.templateName, vname(r.vessel) + (r.date ? ' · ' + fmtDate(r.date) : '') + (r.master ? ' · ' + r.master : ''), 'checklists', r.id, r.remarks||'');
    });
    (DB.drillRecords || []).forEach(function(d) {
      hit('Drill Record', 'ops', '🔔', d.type, vname(d.vessel) + (d.date ? ' · ' + fmtDate(d.date) : '') + (d.result ? ' · ' + d.result : ''), 'checklists', d.id, (d.master||'') + ' ' + (d.obs||''));
    });
    (DB.crewContracts || []).forEach(function(c) {
      hit('Crew Contract', 'crew', '📑', c.crewName + ' — ' + (c.rank||'Crew'), vname(c.vessel) + (c.joining ? ' · ' + fmtDate(c.joining) : '') + (c.docno ? ' · ' + c.docno : ''), 'contracts', c.id, (c.docno||'') + ' ' + (c.salary||''));
    });
    (DB.crewNOK || []).forEach(function(n) {
      hit('Next of Kin', 'crew', '👨‍👩‍👧', n.name + ' (' + (n.relationship||'NOK') + ')', n.crewName + (n.mobile ? ' · ' + n.mobile : ''), 'nok', n.id, (n.mobile2||'') + ' ' + (n.email||'') + ' ' + (n.address||''));
    });

    // ── 27. MARITIME LETTER FORMATS ──────────────────────────
    (DB.letterFormats || []).concat(BUILT_IN_LETTERS || []).forEach(function(l) {
      hit('Letter & Email Format', 'vault', '✉️', l.title, (l.cat||'General') + (l.subcat ? ' / ' + l.subcat : '') + (l.vessel ? ' · ' + vname(l.vessel) : ''), 'letters', l.id, (l.subject||'') + ' ' + (l.content||'') + ' ' + (l.body||''));
    });

    // ── 28. COMPANY PROFILES & BANKS ─────────────────────────
    (DB.companies || []).forEach(function(c) {
      var bankInfo = (c.bankAccounts||[]).map(function(b){ return (b.bankName||'')+' '+(b.bankAccNo||'')+' '+(b.bankIfsc||'')+' '+(b.bankBranch||''); }).join(' ');
      if (!bankInfo && c.bankName) bankInfo = c.bankName + ' ' + (c.bankAccNo||'') + ' ' + (c.bankIfsc||'');
      hit('Company Profile', 'finance', '🏢', c.name + (c.tradename ? ' (' + c.tradename + ')' : ''), (c.tag||'') + (c.entity ? ' · ' + c.entity : '') + (c.phone ? ' · ' + c.phone : ''), 'companies', c.id, (c.address||'') + ' ' + (c.gst||'') + ' ' + (c.pan||'') + ' ' + (c.email||'') + ' ' + bankInfo);
    });

    // ── 29. RECYCLE BIN & DELETION REQUESTS ──────────────────
    (typeof twCleanList==='function'?twCleanList(DB.recentDeletions):(DB.recentDeletions||[])).forEach(function(rd) {
      hit('Recycle Bin Item', 'ops', '🗑️', rd.title || 'Deleted Item', (rd.module||'Record') + (rd.deletedBy ? ' · Deleted by ' + rd.deletedBy : '') + (rd.deletedAt ? ' · ' + fmtDate(rd.deletedAt.split('T')[0]) : ''), 'trash', rd.id, (rd.reason||'') + ' ' + (rd.notes||''));
    });
    (typeof twCleanList==='function'?twCleanList(DB.deletionRequests):(DB.deletionRequests||[])).forEach(function(dr) {
      hit('Deletion Request', 'ops', '⏳', dr.title || 'Deletion Request', (dr.module||'Record') + (dr.requestedBy ? ' · Requested by ' + dr.requestedBy : '') + (dr.status ? ' · ' + dr.status : ''), 'godpanel', dr.id, (dr.reason||''));
    });

    // ── RENDER RESULTS ───────────────────────────────────────
    if (badge) {
      badge.textContent = results.length + ' result' + (results.length !== 1 ? 's' : '');
      badge.style.display = 'inline-block';
    }
    if (summary) {
      summary.textContent = results.length
        ? results.length + ' result' + (results.length > 1 ? 's' : '') + ' for "' + q + '"'
        : 'No results for "' + q + '"';
    }

    var noResHtml =
      '<div style="padding:40px 20px;text-align:center">' +
      '<div style="font-size:36px;margin-bottom:8px">🔍</div>' +
      '<div style="font-size:14px;color:var(--t1);font-weight:700">No matching records found for "' + stripTags(q) + '"</div>' +
      '<div style="font-size:11px;color:var(--t3);margin-top:6px;max-width:440px;margin-left:auto;margin-right:auto">Universal search indexes all 48 modules: fleet vessels, document vault uploads, voyage permissions, certificates, crew, invoices, and bank statements.</div>' +
      '</div>';

    if (!results.length) {
      if (listDiv) listDiv.innerHTML = noResHtml;
      if (panelList) panelList.innerHTML = noResHtml;
      return;
    }

    // Group by module/category
    var grouped = {};
    results.forEach(function(r) {
      if (!grouped[r.module]) grouped[r.module] = [];
      grouped[r.module].push(r);
    });

    var html = '';
    Object.keys(grouped).forEach(function(mod) {
      html += '<div style="padding:8px 14px 4px;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.8px;color:var(--accent);display:flex;justify-content:space-between">' +
        '<span>' + mod + '</span><span style="background:var(--s3);padding:1px 6px;border-radius:10px;font-size:9px">' + grouped[mod].length + '</span></div>';
      grouped[mod].slice(0, 10).forEach(function(r) {
        var pageAttr = r.page || 'dashboard';
        var targetAttr = r.targetId || '';
        html +=
          '<div onclick="jumpToPage(\'' + pageAttr + '\', \'' + targetAttr + '\')" style="display:flex;align-items:center;gap:12px;padding:10px 14px;border-radius:10px;cursor:pointer;transition:background .12s;margin:2px 4px;border:1px solid transparent" onmouseover="this.style.background=\'var(--s3)\';this.style.borderColor=\'var(--b2)\'" onmouseout="this.style.background=\'\';this.style.borderColor=\'transparent\'">' +
          '<span style="font-size:20px;flex-shrink:0">' + r.icon + '</span>' +
          '<div style="min-width:0;flex:1">' +
          '<div style="font-size:12px;font-weight:700;color:var(--t1);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + stripTags(r.title) + '</div>' +
          '<div style="font-size:10px;color:var(--t3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + stripTags(r.subtitle) + '</div>' +
          '</div>' +
          '<div style="font-size:10px;color:var(--accent);flex-shrink:0;font-weight:700">→ Open</div>' +
          '</div>';
      });
      if (grouped[mod].length > 10) {
        html += '<div style="padding:4px 16px 8px;font-size:9.5px;color:var(--t3)">+ ' + (grouped[mod].length - 10) + ' more ' + mod + ' matches</div>';
      }
    });

    if (listDiv) listDiv.innerHTML = html;
    if (panelList) panelList.innerHTML = html;

  }, 100);
}

function jumpToPage(page, targetId) {
  closeSearchPanel();
  if (typeof go === 'function') {
    go(page);
  } else {
    var nav = document.querySelector('[data-page="' + page + '"]');
    if (nav) nav.click();
  }

  // Handle sub-item highlighting or previewing
  if (targetId && page === 'vault') {
    setTimeout(function() {
      if (typeof previewVaultDoc === 'function') {
        var doc = (DB.vaultDocs || []).find(function(d){ return d.id === targetId; });
        if (doc) previewVaultDoc(targetId);
      }
    }, 200);
  }
}

/* Ctrl+K / Cmd+K Global Shortcut */
document.addEventListener('keydown', function(e) {
  if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
    e.preventDefault();
    toggleGlobalSearch();
  }
  if (e.key === '/' && document.activeElement && !['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)) {
    e.preventDefault();
    openSearchPanel();
  }
  if (e.key === 'Escape') {
    closeSearchPanel();
  }
});

/* ═══ DASHBOARD WIDGET SHOW/HIDE + RENDER ═══════════════════ */
var _origRD2 = renderDashboard;
renderDashboard = function() {
  _origRD2();
  if (typeof renderLiveTickerBar === 'function') renderLiveTickerBar();
  var userId = CU ? (CU.id||CU.username) : 'default';
  var active = getActiveWidgets(userId);
  function show(id) { return active.indexOf(id) !== -1; }

  var kpiGrid = document.querySelector('#p-dashboard .kpi-grid');
  if (kpiGrid) kpiGrid.style.display = show('kpi') ? '' : 'none';
  var alertsDiv = document.getElementById('d-alerts');
  if (alertsDiv) alertsDiv.style.display = show('alerts') ? '' : 'none';

  var cardMap = { 'd-voyages-card':'voyage_status','d-maint-card':'maint','d-tasks':'tasks_mine','d-workorders':'work_orders','d-bunker':'bunker_recent','d-docsubmit':'doc_submit' };
  Object.keys(cardMap).forEach(function(id) {
    var el = document.getElementById(id);
    if (el) el.style.display = show(cardMap[id]) ? '' : 'none';
  });
  var matCard = null; try { var _mr=document.getElementById('d-matreq'); if(_mr&&_mr.closest) matCard=_mr.closest('.data-card'); } catch(e) {}
  if (matCard) matCard.style.display = show('mat_req') ? '' : 'none';

  if (show('tasks_mine') && CU) {
    var myTasks = (DB.taskList||[]).filter(function(t){ return t.status!=='Done'&&(t.assignedId===CU.id||t.assignedTo===CU.name||CU.role==='admin'||CU.role==='master'); }).slice(0,5);
    var tb = document.getElementById('d-tasks-body');
    if (tb) tb.innerHTML = myTasks.length ? myTasks.map(function(t){ var ov=t.due&&t.due<today(); return '<div style="display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid var(--b1)"><div style="flex:1;min-width:0"><div style="font-size:10px;font-weight:600;color:var(--t1);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+t.title+'</div><div style="font-size:9px;color:var(--t3)">'+t.assignedTo+(t.due?' · <span style="color:'+(ov?'var(--err)':'var(--t3)')+'">'+fmtDate(t.due)+'</span>':'')+'</div></div><span class="chip '+(t.priority==='Urgent'?'chip-err':t.priority==='High'?'chip-warn':'chip-muted')+'" style="font-size:8px;flex-shrink:0">'+t.priority+'</span></div>'; }).join('') : '<div class="empty" style="font-size:10px">No open tasks.</div>';
  }
  if (show('work_orders')) {
    var openWOs = (DB.workOrders||[]).filter(function(w){ return w.status==='Open'||w.status==='In Progress'; }).slice(0,4);
    var wb = document.getElementById('d-wo-body');
    if (wb) wb.innerHTML = openWOs.length ? openWOs.map(function(w){ return '<div style="padding:7px 0;border-bottom:1px solid var(--b1);display:flex;align-items:center;gap:8px"><div style="flex:1;min-width:0"><div style="font-size:10px;font-weight:600;color:var(--t1)">'+w.title+'</div><div style="font-size:9px;color:var(--t3)">'+vname(w.vessel)+(w.charterer?' · '+w.charterer:'')+'</div></div><span class="chip '+(w.status==='Open'?'chip-warn':'chip-accent')+'" style="font-size:8px;flex-shrink:0">'+w.status+'</span></div>'; }).join('') : '<div class="empty" style="font-size:10px">No open work orders.</div>';
  }
  if (show('bunker_recent')) {
    var r5 = (DB.bunkerReceipts||[]).slice(-5).reverse();
    var bb = document.getElementById('d-bunker-body');
    if (bb) bb.innerHTML = r5.length ? r5.map(function(b){ return '<div style="padding:7px 0;border-bottom:1px solid var(--b1);display:flex;align-items:center;gap:8px"><div style="flex:1"><div style="font-size:10px;font-weight:600;color:var(--t1)">'+vname(b.vessel)+' · '+fmt(b.qty)+'L '+b.grade+'</div><div style="font-size:9px;color:var(--t3)">'+b.supplier+' · '+fmtDate(b.date)+'</div></div><div style="font-size:10px;color:var(--ok);font-weight:600;flex-shrink:0">&#8377;'+fmt(b.total)+'</div></div>'; }).join('') : '<div class="empty" style="font-size:10px">No bunker receipts.</div>';
  }
  if (show('doc_submit')) {
    var in14 = new Date(Date.now()+14*86400000).toISOString().split('T')[0];
    var dueDS = (DB.docSubmissions||[]).filter(function(d){ return d.followup&&d.followup<=in14&&d.status!=='Approved'; }).slice(0,5);
    var dsb = document.getElementById('d-docsubmit-body');
    if (dsb) dsb.innerHTML = dueDS.length ? dueDS.map(function(d){ var ov=d.followup<today(); return '<div style="padding:7px 0;border-bottom:1px solid var(--b1)"><div style="font-size:10px;font-weight:600;color:var(--t1)">'+d.docType+'</div><div style="font-size:9px;color:var(--t3)">'+d.authority+' · <span style="color:'+(ov?'var(--err)':'var(--warn)')+'">'+fmtDate(d.followup)+'</span></div></div>'; }).join('') : '<div class="empty" style="font-size:10px">No follow-ups due this fortnight.</div>';
  }
};




/* ══════════════════════════════════════════════════════════════
   LETTER EDIT MODAL HELPER
══════════════════════════════════════════════════════════════ */
function openLetterEditModal(editId, prefill) {
  var modal = document.getElementById('m-letter-add');
  if (!modal) return;
  document.getElementById('m-letter-title').textContent = editId ? 'Edit Format' : 'Add Letter / Email Format';
  document.getElementById('lf-edit-id').value = editId || '';
  if (prefill) {
    var set = function(id, v) { var e=document.getElementById(id); if(e) e.value=v||''; };
    set('lf-title',   prefill.title);
    set('lf-cat',     prefill.cat);
    set('lf-subcat',  prefill.subcat);
    set('lf-vars',    prefill.vars);
    var ta = document.getElementById('lf-content'); if(ta) ta.value = prefill.content||'';
    modal._customisedFrom = prefill._customisedFrom || null;
  }
  modal.classList.add('on');
}

/* ══════════════════════════════════════════════════════════════
   VOYAGE VTMS EMAIL GENERATOR
   Generate a VTMS intimation email from any voyage record
══════════════════════════════════════════════════════════════ */
function generateVTMSEmail(voyageId) {
  var voyage = (DB.voyages||[]).find(function(v){ return v.id===voyageId; });
  if (!voyage) return;
  var vessel = (DB.vessels||[]).find(function(v){ return v.id===voyage.vessel; });
  var company = (DB.companies&&DB.companies[0]) || {};
  var vname_str = vessel ? vessel.name : '—';
  var imo_str   = vessel ? (vessel.imo||'—') : '—';
  var grt_str   = vessel ? (vessel.grt||'—') : '—';
  var callsign  = vessel ? (vessel.callsign||'—') : '—';
  var mmsi      = vessel ? (vessel.mmsi||'—') : '—';

  // Get VTMS email template from DB or use default
  var vtmsTpl = (DB.letterFormats||[]).find(function(l){ return l.id==='builtin-vtms'; });
  var tplContent = vtmsTpl ? vtmsTpl.content : getDefaultVTMSTemplate();

  // Fill variables
  var filled = tplContent
    .replace(/\{\{VESSEL_NAME\}\}/g, vname_str)
    .replace(/\{\{IMO_NUMBER\}\}/g,  imo_str)
    .replace(/\{\{GRT\}\}/g,         grt_str)
    .replace(/\{\{CALL_SIGN\}\}/g,   callsign)
    .replace(/\{\{MMSI\}\}/g,        mmsi)
    .replace(/\{\{FROM_PORT\}\}/g,   voyage.from||'—')
    .replace(/\{\{TO_PORT\}\}/g,     voyage.to||'—')
    .replace(/\{\{DEP_DATE\}\}/g,    fmtDate(voyage.dep||''))
    .replace(/\{\{MASTER_NAME\}\}/g, voyage.master||'—')
    .replace(/\{\{MASTER_MOB\}\}/g,  voyage.masterMob||'—')
    .replace(/\{\{CARGO\}\}/g,       voyage.cargo||'Nil')
    .replace(/\{\{COMPANY_NAME\}\}/g,company.name||'—')
    .replace(/\{\{COMPANY_PHONE\}\}/g,company.phone||'—')
    .replace(/\{\{COMPANY_EMAIL\}\}/g,company.email||'—')
    .replace(/\{\{DATE\}\}/g, new Date().toLocaleDateString('en-IN',{day:'2-digit',month:'long',year:'numeric'}));

  // Find VTMS email from contacts directory for this port
  var vtmsContacts = (DB.contactsDir||[]).filter(function(c){
    return c.category==='VTMS' && (
      (voyage.from||'').toLowerCase().includes((c.port||'').toLowerCase()) ||
      (c.port||'').toLowerCase().includes((voyage.from||'').toLowerCase())
    );
  });
  var toEmail = vtmsContacts.length ? vtmsContacts.map(function(c){ return c.email; }).filter(Boolean).join(', ') : '';

  // Open compose modal
  var modal = document.getElementById('m-vtms-email');
  if (!modal) return;
  document.getElementById('vtms-to').value      = toEmail;
  document.getElementById('vtms-subject').value = 'VTMS Intimation — MV ' + vname_str + ' Departing ' + (voyage.from||'') + ' to ' + (voyage.to||'');
  document.getElementById('vtms-body').value    = filled;
  document.getElementById('vtms-voyage-id').value = voyageId;
  modal.classList.add('on');
}

function getDefaultVTMSTemplate() {
  return 'To,\nThe Port Master / VTMS Officer,\n{{FROM_PORT}} Port,\n\nSub: Intimation of departure of vessel M.V. {{VESSEL_NAME}}\n\nSir/Madam,\n\nWe hereby intimate that the following vessel is scheduled to depart from {{FROM_PORT}} Port:\n\nVessel Name   : M.V. {{VESSEL_NAME}}\nIMO Number    : {{IMO_NUMBER}}\nCall Sign     : {{CALL_SIGN}}\nMMSI          : {{MMSI}}\nGRT           : {{GRT}} MT\nDeparture Port: {{FROM_PORT}}\nDestination   : {{TO_PORT}}\nDep. Date/Time: {{DEP_DATE}}\nMaster        : Capt. {{MASTER_NAME}} (Mob: {{MASTER_MOB}})\nCargo         : {{CARGO}}\n\nKindly grant the vessel permission to sail at the earliest.\n\nYours faithfully,\n{{COMPANY_NAME}}\n{{COMPANY_PHONE}} | {{COMPANY_EMAIL}}\n\nDate: {{DATE}}';
}

function sendVTMSEmail() {
  var to      = document.getElementById('vtms-to').value.trim();
  var subject = document.getElementById('vtms-subject').value.trim();
  var body    = document.getElementById('vtms-body').value.trim();
  if (!to||!subject) { uiAlert('To address and subject are required'); return; }
  var vid = document.getElementById('vtms-voyage-id').value;
  // Open mailto
  window.location.href = 'mailto:' + encodeURIComponent(to) +
    '?subject=' + encodeURIComponent(subject) +
    '&body='    + encodeURIComponent(body);
  audit('VTMS intimation email drafted for voyage ' + vid, 'var(--accent)');
  toast('Email client opened with VTMS intimation');
  document.getElementById('m-vtms-email').classList.remove('on');
}

function copyVTMSEmail() {
  var body = document.getElementById('vtms-body').value;
  copyText(body);
  toast('Email body copied to clipboard');
}

/* ══════════════════════════════════════════════════════════════
   CONTACTS DIRECTORY
   Categories: VTMS, MMD, Port Office, IRS Class, Surveyor,
               Customs, Immigration, Agent, Charterer, Other
══════════════════════════════════════════════════════════════ */
function renderContactsDir() {
  DB.contactsDir = DB.contactsDir || [];
  var tbody = document.getElementById('contacts-tbody');
  var filter = document.getElementById('contacts-cat-filter') ? document.getElementById('contacts-cat-filter').value : '';
  var search = document.getElementById('contacts-search') ? document.getElementById('contacts-search').value.toLowerCase() : '';
  if (!tbody) return;
  var list = DB.contactsDir;
  if (filter) list = list.filter(function(c){ return c.category===filter; });
  if (search) list = list.filter(function(c){
    return (c.name+c.email+c.phone+c.person+c.port+c.category+c.purpose).toLowerCase().includes(search);
  });
  if (!list.length) { tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;color:#8a8d91;padding:20px">No contacts yet. Click + Add Contact to get started.</td></tr>'; return; }
  tbody.innerHTML = list.map(function(c, i) {
    var catColor = {
      'VTMS':'#1877f2','MMD':'#7b68ee','Port Office':'#00a651',
      'IRS Class':'#e67700','Surveyor':'#fa3e3e','Customs':'#8a8d91',
      'Immigration':'#00a651','Agent':'#1877f2','Charterer':'#7b68ee','Other':'#8a8d91'
    }[c.category]||'#1877f2';
    return '<tr>' +
      '<td><span style="display:inline-flex;align-items:center;padding:3px 10px;border-radius:20px;font-size:11px;font-weight:700;background:'+catColor+'18;color:'+catColor+'">'+c.category+'</span></td>' +
      '<td><strong style="font-size:13px">'+c.name+'</strong>'+(c.port?'<div style="font-size:11px;color:#65676b">📍 '+c.port+'</div>':'')+'</td>' +
      '<td style="font-size:12px">'+c.person+'</td>' +
      '<td style="font-size:12px"><a href="mailto:'+c.email+'" style="color:#1877f2">'+c.email+'</a></td>' +
      '<td style="font-size:12px"><a href="tel:'+c.phone+'" style="color:#1877f2">'+c.phone+'</a></td>' +
      '<td style="font-size:11px;color:#65676b;max-width:160px">'+c.purpose+'</td>' +
      '<td style="font-size:11px;color:#65676b">'+(c.notes||'—')+'</td>' +
      '<td>' +
        '<div style="display:flex;gap:4px">' +
        '<button class="btn btn-outline btn-sm" onclick="editContact('+i+')" style="font-size:10px">✏</button>' +
        '<button class="btn btn-danger btn-sm" onclick="deleteContact('+i+')" style="font-size:10px">🗑</button>' +
        '</div></td>' +
    '</tr>';
  }).join('');
}

function saveContact() {
  var editId = document.getElementById('cd-edit-id').value;
  var contact = {
    id:       editId || uid(),
    category: document.getElementById('cd-category').value,
    name:     document.getElementById('cd-name').value.trim(),
    port:     document.getElementById('cd-port').value.trim(),
    person:   document.getElementById('cd-person').value.trim(),
    email:    document.getElementById('cd-email').value.trim(),
    phone:    document.getElementById('cd-phone').value.trim(),
    purpose:  document.getElementById('cd-purpose').value.trim(),
    notes:    document.getElementById('cd-notes').value.trim(),
  };
  if (!contact.name||!contact.category) { uiAlert('Name and Category are required'); return; }
  DB.contactsDir = DB.contactsDir || [];
  if (editId) {
    var idx = DB.contactsDir.findIndex(function(c){ return c.id===editId; });
    if (idx>=0) DB.contactsDir[idx] = contact;
  } else {
    DB.contactsDir.push(contact);
  }
  saveDB();
  renderContactsDir();
  document.getElementById('m-contact-add').classList.remove('on');
  audit('Contact saved: '+contact.name+' ('+contact.category+')', 'var(--ok)');
  toast('Contact saved');
}

function editContact(i) {
  var list = (DB.contactsDir||[]);
  // Apply current filter
  var filter = document.getElementById('contacts-cat-filter') ? document.getElementById('contacts-cat-filter').value : '';
  var search = document.getElementById('contacts-search') ? document.getElementById('contacts-search').value.toLowerCase() : '';
  if (filter) list = list.filter(function(c){ return c.category===filter; });
  if (search) list = list.filter(function(c){ return (c.name+c.email+c.phone+c.person+c.port+c.category+c.purpose).toLowerCase().includes(search); });
  var c = list[i]; if (!c) return;
  var set = function(id, v) { var e=document.getElementById(id); if(e) e.value=v||''; };
  set('cd-edit-id', c.id);
  set('cd-category', c.category);
  set('cd-name',     c.name);
  set('cd-port',     c.port);
  set('cd-person',   c.person);
  set('cd-email',    c.email);
  set('cd-phone',    c.phone);
  set('cd-purpose',  c.purpose);
  set('cd-notes',    c.notes);
  document.getElementById('m-contact-add').classList.add('on');
}

function deleteContact(i) {
  var list = (DB.contactsDir||[]);
  var filter = document.getElementById('contacts-cat-filter') ? document.getElementById('contacts-cat-filter').value : '';
  var search = document.getElementById('contacts-search') ? document.getElementById('contacts-search').value.toLowerCase() : '';
  if (filter) list = list.filter(function(c){ return c.category===filter; });
  if (search) list = list.filter(function(c){ return (c.name+c.email+c.phone+c.person+c.port+c.category+c.purpose).toLowerCase().includes(search); });
  var c = list[i]; if (!c) return;
  if (!confirm('Delete contact: '+c.name+'?')) return;
  var realIdx = (DB.contactsDir||[]).findIndex(function(x){ return x.id===c.id; });
  if (realIdx>=0) DB.contactsDir.splice(realIdx,1);
  saveDB(); renderContactsDir();
  toast('Contact deleted');
}

/* ══════════════════════════════════════════════════════════════
   IP ADDRESS TRACKING & SUSPICIOUS LOGIN DETECTION
══════════════════════════════════════════════════════════════ */
var _clientIP = null;

function fetchClientIP() {
  // Best-effort, single quiet attempt. Skipped entirely when offline or on file://
  // so it never spams console errors. IP is only used to annotate the login audit log.
  try {
    if (!navigator.onLine) return;
    if (location.protocol === 'file:') return;
    fetch('https://api.ipify.org?format=json')
      .then(function(r){ return r.json(); })
      .then(function(d){ _clientIP = d.ip || null; })
      .catch(function(){ /* silent — IP annotation is optional */ });
  } catch(e) { /* silent */ }
}

// Fetch IP on page load
fetchClientIP();

/* Suspicious login detection rules */
function checkSuspiciousLogin(username, success, ip) {
  var flags = [];
  var now = Date.now();
  var recentLogs = (DB.log||[]).filter(function(l){ return l.ip && l.ts; }).slice(0,100);

  // Rule 1: Multiple failed attempts before success
  var recentFails = (DB.loginAttempts||{})[username];
  if (success && recentFails && recentFails.fails >= 2) {
    flags.push('Multiple failed attempts ('+recentFails.fails+') before successful login');
  }

  // Rule 2: Login from a new/different IP than last 5 successful logins
  var prevSuccessIPs = recentLogs
    .filter(function(l){ return l.msg && l.msg.includes('LOGIN:') && !l.suspicious; })
    .slice(0,5)
    .map(function(l){ return l.ip; })
    .filter(Boolean);
  if (success && ip && prevSuccessIPs.length>=3 && !prevSuccessIPs.includes(ip)) {
    flags.push('Login from new IP address: '+ip+' (prev: '+[...new Set(prevSuccessIPs)].slice(0,2).join(', ')+')');
  }

  // Rule 3: Login at unusual hours (before 5am or after 11pm)
  var hour = new Date().getHours();
  if (success && (hour<5||hour>23)) {
    flags.push('Login at unusual hour: '+hour+':00');
  }

  // Rule 4: More than 3 different usernames tried from same IP
  var sameIPUsers = recentLogs
    .filter(function(l){ return l.ip===ip && l.msg && l.msg.includes('FAILED LOGIN'); })
    .map(function(l){ return (l.msg.match(/FAILED LOGIN: (\S+)/)||[])[1]; })
    .filter(Boolean);
  if (!success && [...new Set(sameIPUsers)].length>=3) {
    flags.push('Multiple usernames tried from same IP — possible brute force');
  }

  return flags;
}


/* ══ DEVICE DETECTION ══════════════════════════════════════════ */
function getDeviceInfo() {
  var ua = navigator.userAgent || '';
  var platform = navigator.platform || '';
  var device = 'Unknown Device';
  var os = 'Unknown OS';
  var type = 'Desktop';
  
  // Detect device type
  if (/iPad|Tablet/.test(ua)) { type = 'Tablet'; }
  else if (/Mobi|iPhone|Android|BlackBerry|IEMobile/.test(ua)) { type = 'Mobile'; }
  
  // Detect OS
  if (/Windows NT 10/.test(ua)) os = 'Windows 10/11';
  else if (/Windows NT 6/.test(ua)) os = 'Windows 7/8';
  else if (/Mac OS X/.test(ua)) {
    var macV = ua.match(/Mac OS X ([\d_]+)/);
    os = 'macOS' + (macV ? ' ' + macV[1].replace(/_/g,'.') : '');
  }
  else if (/iPhone OS/.test(ua)) {
    var iosV = ua.match(/iPhone OS ([\d_]+)/);
    os = 'iOS' + (iosV ? ' ' + iosV[1].replace(/_/g,'.') : '');
  }
  else if (/iPad/.test(ua)) {
    var ipadV = ua.match(/CPU OS ([\d_]+)/);
    os = 'iPadOS' + (ipadV ? ' ' + ipadV[1].replace(/_/g,'.') : '');
  }
  else if (/Android/.test(ua)) {
    var andV = ua.match(/Android ([\d.]+)/);
    os = 'Android' + (andV ? ' ' + andV[1] : '');
  }
  else if (/Linux/.test(ua)) os = 'Linux';
  
  // Detect browser
  var browser = 'Unknown Browser';
  if (/Edg\//.test(ua)) browser = 'Edge';
  else if (/Chrome\//.test(ua)) browser = 'Chrome';
  else if (/Safari\//.test(ua) && !/Chrome/.test(ua)) browser = 'Safari';
  else if (/Firefox\//.test(ua)) browser = 'Firefox';
  
  // Device model
  var model = '';
  if (/iPhone/.test(ua)) model = 'iPhone';
  else if (/iPad/.test(ua)) model = 'iPad';
  else if (/Galaxy/.test(ua)) { var g=ua.match(/Samsung Galaxy ([^;)]+)/i); model=g?'Galaxy '+g[1]:'Samsung Galaxy'; }
  else if (/Pixel/.test(ua)) { var px=ua.match(/Pixel [\w]+/); model=px?px[0]:'Google Pixel'; }
  else if (/Mac/.test(platform)) model = 'Mac';
  else if (/Win/.test(platform)) model = 'PC';
  else if (/Linux/.test(platform)) model = 'Linux Device';
  
  // Screen
  var screen_info = window.screen ? window.screen.width + '×' + window.screen.height : '';
  
  return {
    type: type,
    os: os,
    browser: browser,
    model: model || type,
    screen: screen_info,
    platform: platform || 'Unknown',
    summary: (model || type) + ' · ' + os + ' · ' + browser + (screen_info ? ' · ' + screen_info : '')
  };
}

/* [dup removed: auditLogin] */

function filterActLog(type) {
  document.querySelectorAll('[id^="al-f-"]').forEach(function(b){ b.style.fontWeight=''; });
  var btn = document.getElementById('al-f-'+type); if(btn) btn.style.fontWeight='700';
  var body = document.getElementById('actlog-body'); if(!body) return;
  var logs = DB.log||[];
  if (type==='login')     logs = logs.filter(function(l){ return l.msg&&(l.msg.includes('LOGIN:')||l.msg.includes('FAILED LOGIN')); });
  if (type==='suspicious') logs = logs.filter(function(l){ return l.suspicious; });
  if (!logs.length) { body.innerHTML='<div class="empty">No matching log entries.</div>'; return; }
  body.innerHTML = logs.map(function(a) {
    var isSusp = a.suspicious;
    var suspBadge = isSusp ? '<span style="background:#fdecea;color:#fa3e3e;border-radius:10px;padding:2px 8px;font-size:10px;font-weight:700;margin-left:6px">⚠ SUSPICIOUS</span>' : '';
    var ipBadge = a.ip ? '<span style="background:#f0f2f5;color:#65676b;border-radius:10px;padding:2px 8px;font-size:10px;margin-left:4px">'+a.ip+'</span>' : '';
    var reasonHtml = (isSusp && a.suspiciousReasons&&a.suspiciousReasons.length)
      ? '<div style="font-size:10px;color:#fa3e3e;margin-top:2px;padding:4px 8px;background:#fdecea;border-radius:6px">'+a.suspiciousReasons.join(' · ')+'</div>' : '';
    return '<div class="act-row" style="'+(isSusp?'background:#fff5f5;border-radius:8px;padding:8px;margin-bottom:4px':'') +'">' +
      '<div class="act-dot" style="background:'+(a.color||'var(--accent)')+'"></div>' +
      '<div style="flex:1"><div class="act-msg">'+a.msg+suspBadge+ipBadge+'</div>' +
      '<div class="act-by">'+a.by+' · '+a.ts+(a.device?' · <span style="color:#1877f2;font-size:10px">'+a.device.summary+'</span>':'')+' </div>'+reasonHtml+'</div></div>';
  }).join('');
}

/* Add VTMS letter to BUILT_IN_LETTERS on init */
var _origILF = initLetterFormats;
initLetterFormats = function() {
  _origILF();
  if (!DB.letterFormats.find(function(l){ return l.id==='builtin-vtms'; })) {
    DB.letterFormats.push({
      id:'builtin-vtms', title:'VTMS Departure Intimation Email', cat:'Email', subcat:'Port',
      _builtin:true,
      vars:['VESSEL_NAME','IMO_NUMBER','CALL_SIGN','MMSI','GRT','FROM_PORT','TO_PORT','DEP_DATE','MASTER_NAME','MASTER_MOB','CARGO','COMPANY_NAME','COMPANY_PHONE','COMPANY_EMAIL','DATE'],
      content: getDefaultVTMSTemplate()
    });
    saveDB();
  }
};



/* ── POST-LOGIN: single consolidated handler ── */
var _postLoginBase = doLogin;
doLogin = async function() {
  await _postLoginBase();
  if (!CU) return;
  /* FAB */
  var fab = document.getElementById('fab-container');
  if (fab) fab.style.display = 'flex';
  /* Master-only UI */
  var ms = document.getElementById('master-settings-btn');
  if (ms) ms.style.display = (CU.role==='master') ? '' : 'none';
  /* Branding */
  if (DB.masterConfig && DB.masterConfig.branding && typeof applyBrandingToDom==='function')
    applyBrandingToDom(DB.masterConfig.branding);
  /* Post-login checks */
  setTimeout(function(){
    ['checkExpiryNotifications','checkRunningHoursAlerts','checkWOReminders',
     'checkTaskEscalations','checkDocSubmissionFollowups','checkTempMasterExpiry'
    ].forEach(function(fn){ if(typeof window[fn]==='function') window[fn](); });
  }, 800);
  /* IP audit */
  if (typeof auditLogin==='function')
    setTimeout(function(){ if(CU&&typeof auditLogin==='function')auditLogin(CU.username,CU.role,true,typeof _clientIP!=='undefined'?_clientIP:null); }, 400);
  /* SMTP auto-check */
  var cfg = DB.smtpConfig || {};
  if (cfg.enabled && (cfg.freq==='login' || (cfg.freq==='daily' && (!DB._lastAlertCheck || Date.now()-new Date(DB._lastAlertCheck).getTime()>20*3600*1000))))
    setTimeout(function(){ if(typeof runEmailAlertCheck==='function') runEmailAlertCheck(); }, 5000);
  /* Hint toast */
  if (!sessionStorage.getItem('tw_h')) { sessionStorage.setItem('tw_h','1'); setTimeout(function(){ toast('Press ? for shortcuts  ·  Ctrl+K to search'); },2500); }
};



/* ══ VESSEL SPEC PRINT SHEET ══════════════════════════════════ */
function printVesselSpec(vid) {
  var v = (DB.vessels || []).find(function(x){ return x.id === vid; });
  if (!v) { toast('Vessel not found', 'var(--warn)'); return; }
  var crew = (DB.crew || []).filter(function(c){ return c.vessel === vid; });
  var certs = (DB.certs || []).filter(function(c){ return c.vessel === vid; });
  var md = v.mandatoryDocs || {};

  function row(label, val) {
    if (!val && val !== 0 && val !== '0') return '';
    return '<tr><td style="padding:6px 12px;font-weight:600;color:#334155;background:#f8fafc;width:35%;border-bottom:1px solid #e2e8f0;font-size:9pt">' + label + '</td>'
      + '<td style="padding:6px 12px;color:#0f172a;border-bottom:1px solid #e2e8f0;font-size:9pt">' + val + '</td></tr>';
  }

  function sec(t, icon) {
    return '<tr><td colspan="2" style="background:#0f172a;color:#fff;font-weight:700;padding:7px 12px;font-size:10pt;letter-spacing:.3px">' + (icon||'⚓') + ' ' + t + '</td></tr>';
  }

  function ec(d) {
    if (!d) return '<span style="color:#94a3b8">Not Recorded</span>';
    var dl = daysLeft(d);
    return dl < 0 ? '<b style="color:#ef4444">EXPIRED (' + fmtDate(d) + ')</b>' : (dl <= 90 ? '<b style="color:#f59e0b">' + fmtDate(d) + ' (' + dl + 'd left)</b>' : '<span style="color:#10b981;font-weight:600">' + fmtDate(d) + '</span>');
  }

  var win = window.open('', '_blank');
  if (!win) { uiAlert('Pop-up blocked. Please allow pop-ups for TugWatch to print.'); return; }

  var navEquipmentHtml = [
    (v.radarMake || v.radarModel || v.navRadar) ? 'Radar: ' + [v.radarMake, v.radarModel, v.radarSr ? 'Sr: ' + v.radarSr : '', v.navRadar].filter(Boolean).join(' ') : '',
    (v.gpsMake || v.gpsModel || v.navGps) ? 'GPS: ' + [v.gpsMake, v.gpsModel, v.gpsSr ? 'Sr: ' + v.gpsSr : '', v.navGps].filter(Boolean).join(' ') : '',
    (v.aisClass || v.aisMake || v.navAis) ? 'AIS: ' + [v.aisClass || 'Class A', v.aisMake, v.aisSr ? 'MMSI/Sr: ' + v.aisSr : '', v.navAis].filter(Boolean).join(' ') : '',
    (v.vhf1Make || v.vhf1Model || v.navVhf) ? 'VHF 1 (Primary/DSC): ' + [v.vhf1Make, v.vhf1Model, v.vhf1Sr ? 'Sr: ' + v.vhf1Sr : '', v.navVhf].filter(Boolean).join(' ') : '',
    (v.vhf2Make || v.vhf2Model) ? 'VHF 2 (Secondary): ' + [v.vhf2Make, v.vhf2Model, v.vhf2Sr ? 'Sr: ' + v.vhf2Sr : ''].filter(Boolean).join(' ') : '',
    (v.echoMake || v.echoModel || v.navEcho) ? 'Echo Sounder: ' + [v.echoMake, v.echoModel, v.echoSr ? 'Sr: ' + v.echoSr : '', v.navEcho].filter(Boolean).join(' ') : '',
    (v.epirbMake || v.epirbModel || v.navEpirb) ? 'EPIRB: ' + [v.epirbMake, v.epirbModel, v.epirbSr, v.navEpirb].filter(Boolean).join(' ') : '',
    (v.sartMake || v.sartModel || v.navSart) ? 'SART: ' + [v.sartMake, v.sartModel, v.sartSr, v.navSart].filter(Boolean).join(' ') : ''
  ].filter(Boolean).join('<br/>');

  var windlassHtml = [
    v.winch ? 'Windlass: ' + v.winch : '',
    v.windlassMotor ? 'Motor: ' + v.windlassMotor : '',
    v.chainLen ? 'Chain: ' + v.chainLen + (v.chainDia ? ' (Ø ' + v.chainDia + ')' : '') : '',
    v.anchorWt ? 'Anchor Wt: ' + v.anchorWt : '',
    v.anchorCount ? 'Count: ' + v.anchorCount : '',
    v.towhook ? 'Towing Hook: ' + v.towhook : ''
  ].filter(Boolean).join(' · ');

  var dgHtml = [
    v.dg1 ? 'DG 1: ' + v.dg1 : '',
    v.dg2 ? 'DG 2: ' + v.dg2 : '',
    v.dg3 ? 'DG 3: ' + v.dg3 : ''
  ].filter(Boolean).join(' | ');

  win.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"/><title>TugWatch — Marine Fleet Operations OS</title>'
    + '<style>'
    + 'body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;font-size:9.5pt;margin:0;color:#0f172a;background:#fff}'
    + 'table{width:100%;border-collapse:collapse;margin-bottom:14px}'
    + 'th{background:#f1f5f9;padding:6px 10px;text-align:left;border-bottom:2px solid #cbd5e1;font-size:9pt}'
    + '.hdr{background:linear-gradient(135deg,#0284c7,#0369a1);color:#fff;padding:20px 24px;display:flex;justify-content:space-between;align-items:center}'
    + '.foot{border-top:2px solid #0284c7;padding:10px 24px;display:flex;justify-content:space-between;font-size:8.5pt;color:#64748b;margin-top:16px}'
    + '.wrap{padding:16px 24px}'
    + '.sigs{display:grid;grid-template-columns:1fr 1fr 1fr;gap:24px;padding:20px 24px 10px}'
    + '.sig{border-top:1px solid #475569;padding-top:6px;text-align:center;font-size:8.5pt;color:#475569;font-weight:600}'
    + '@media print{@page{margin:10mm;size:A4}.hdr{-webkit-print-color-adjust:exact;print-color-adjust:exact}}'
    + '</style></head><body>'
    + '<div class="hdr">'
    + '<div><div style="font-size:22pt;font-weight:800;letter-spacing:-0.5px">' + (window.twVPre ? twVPre(v) : '') + esc(v.name) + '</div>'
    + '<div style="opacity:.92;margin-top:4px;font-size:10.5pt;font-weight:500">' + esc(v.type || 'Tug Boat') + ' · Flag: ' + esc(v.flag || 'India') + ' · IMO/Reg: ' + esc(v.imo || v.regNum || '—') + '</div>'
    + (v.builder ? '<div style="font-size:8.5pt;opacity:.8;margin-top:2px">Built by: ' + esc(v.builder) + (v.yardno ? ' (Yard No. ' + esc(v.yardno) + ')' : '') + '</div>' : '') + '</div>'
    + '<div style="text-align:right"><div style="font-size:10pt;font-weight:700;letter-spacing:.5px;text-transform:uppercase">Vessel Specification Sheet</div>'
    + '<div style="font-size:11pt;font-weight:700;margin-top:4px">' + new Date().toLocaleDateString('en-IN', {day:'2-digit',month:'short',year:'numeric'}) + '</div>'
    + '<div style="font-size:8pt;opacity:.8;margin-top:2px">TugWatch Fleet System</div></div></div>'
    + '<div class="wrap">'
    + '<table>'
    + sec('General Particulars', '📋')
    + row('Vessel Name / Type', '<strong>' + (window.twVPre ? twVPre(v) : '') + esc(v.name) + '</strong> (' + esc(v.type || 'Tug') + ')')
    + row('Official No. / IMO / Call Sign', [v.imo ? 'IMO: ' + v.imo : '', v.regNum ? 'Official: ' + v.regNum : '', v.call ? 'Call Sign: ' + v.call : '', v.mmsi ? 'MMSI: ' + v.mmsi : ''].filter(Boolean).join(' · '))
    + row('Port of Registry / Flag', esc(v.portreg || '—') + ' / ' + esc(v.flag || 'India'))
    + row('Year Built / Builder', esc(v.built || '—') + (v.builder ? ' by ' + esc(v.builder) : ''))
    + (v.rebuilt || v.rebuiltYard || v.rebuiltWhat ? row('Rebuilt / Converted', esc(v.rebuilt || '—') + (v.rebuiltYard ? ' at ' + esc(v.rebuiltYard) : '') + (v.rebuiltWhat ? ' — ' + esc(v.rebuiltWhat) : '') + (v.rebuiltRef ? ' (' + esc(v.rebuiltRef) + ')' : '')) : '')
    + (window.twKeyCrewRow ? twKeyCrewRow(v, row) : '')
    + row('Classification / Notation', esc(v.notation || v.desc || 'IRS Classed / RSV Type IV'))
    + row('Operational Status', esc(v.status || 'Operational'))
    + sec('Principal Dimensions &amp; Tonnage', '📐')
    + row('Length Overall (LOA) / LWL', (v.len ? v.len + ' MTR' : '—') + (v.lwl ? ' / ' + v.lwl + ' MTR' : ''))
    + row('Breadth / Depth / Draft MLD', (v.bre ? v.bre + ' MTR' : '—') + ' / ' + (v.hgt ? v.hgt + ' MTR' : '—') + ' / ' + (v.dra ? v.dra + ' MTR' : '—'))
    + row('Scantling Draft', v.scandraft ? v.scandraft + ' MTR' : '—')
    + row('Tonnage (GRT / NRT / DWT)', (v.grt ? v.grt + ' MT GRT' : '—') + ' / ' + (v.nrt ? v.nrt + ' MT NRT' : '—') + (v.dwt ? ' / ' + v.dwt + ' MT DWT' : ''))
    + sec('Machinery, Propulsion &amp; Fire Fighting', '⚙️')
    + row('Main Engine(s) &amp; Total BHP', (v.hp ? '<strong>' + v.hp + '</strong>' : '') + (v.engmodel ? ' (' + v.engmodel + ')' : ''))
    + row('Bollard Pull &amp; Speed', (v.bp ? '<strong>' + v.bp + '</strong>' : '') + (v.spd ? ' · Speed: ' + v.spd + ' knots' : ''))
    + row('Gearbox / Propulsion', (v.gearbox ? 'Gearbox: ' + v.gearbox : '') + (v.pro ? ' · Propellers: ' + v.pro : ''))
    + row('Shaft &amp; Steering Gear', (v.sha ? 'Shaft: ' + v.sha + (v.shaThk ? ' (Ø ' + v.shaThk + ')' : '') : '') + (v.steer ? ' · Steering: ' + v.steer : ''))
    + row('Diesel Generators (DG)', dgHtml || '—')
    + row('Fire Fighting Pump (FiFi)', v.fireEquip || '25 m³/hr')
    + sec('Deck Machinery, Anchors &amp; Mooring', '⚓')
    + row('Deck &amp; Windlass Equipment', windlassHtml || '—')
    + row('Tank Capacities', (v.tankFuel || v.fuelTank ? 'Fuel: ' + (v.tankFuel||v.fuelTank) + ' m³' : '') + (v.tankFw ? ' · FW: ' + v.tankFw + ' T' : '') + (v.accommodation ? ' · Acc: ' + v.accommodation : ''))
    + sec('Navigation &amp; Communication Suite', '📡')
    + row('Navigational Equipment', navEquipmentHtml || 'Standard Marine Navigation Suite')
    + sec('Insurance &amp; Statutory Cover', '🛡️')
    + row('Hull &amp; Machinery (H&amp;M)', (v.hmInsurer || 'National Insurance') + ' · Expiry: ' + ec(md.insurance ? md.insurance.expiry : v.insexp) + (v.insval ? ' (Sum: ₹' + fmt(v.insval) + ')' : ''))
    + row('P&amp;I Club Cover ($ USD)', (v.piClub || 'The India Club') + ' · Cover: <strong style="color:#0284c7">' + (v.piSumUsd || '$5,000,000') + '</strong> · Expiry: ' + ec(md.pi ? md.pi.expiry : v.piExpiry))
    + row('Certificate of Survey / Class', 'Authority: ' + (v.survAuth || 'IRS') + ' · Expiry: ' + ec(md.survey ? md.survey.expiry : v.survExpiry))
    + row('Fire Extinguisher Certificate', 'Agency: ' + (v.fireAuth || 'Approved Agency') + ' · Expiry: ' + ec(md.fire ? md.fire.expiry : v.fireExpiry))
    + '</table>'
    + (crew.length ? '<table style="margin-top:8px">' + sec('Active Manning / Crew on Board', '👥')
      + '<thead><tr><th>Seafarer Name</th><th>Rank / Role</th><th>Crew No</th><th>CDC / INDoS</th><th>Mobile</th></tr></thead><tbody>'
      + crew.map(function(c){ return '<tr><td style="padding:5px 10px;border-bottom:1px solid #f1f5f9;font-weight:600">' + esc(c.name) + '</td><td style="padding:5px 10px;border-bottom:1px solid #f1f5f9;color:#0284c7;font-weight:600">' + esc(c.role) + '</td><td style="padding:5px 10px;border-bottom:1px solid #f1f5f9">' + esc(c.crewno||'—') + '</td><td style="padding:5px 10px;border-bottom:1px solid #f1f5f9">' + esc(c.cdc||'—') + ' / ' + esc(c.indos||'—') + '</td><td style="padding:5px 10px;border-bottom:1px solid #f1f5f9">' + esc(c.mob||'—') + '</td></tr>'; }).join('')
      + '</tbody></table>' : '')
    + '</div>'
    + '<div class="sigs"><div class="sig">Master / Vessel Incharge</div><div class="sig">Technical Superintendent</div><div class="sig">Managing Director / Authorized Signatory</div></div>'
    + '<div class="foot"><span>' + (window.twVPre ? twVPre(v) : '') + esc(v.name) + ' · Technical Particulars</span><span>TugWatch Fleet System · Confidential</span><span>Generated: ' + new Date().toLocaleString('en-IN') + '</span></div>'
    + '</body></html>');

  win.document.close();
  setTimeout(function(){ win.print(); }, 250);
}

function showVesselSpecPicker() {
  if(!(DB.vessels&&DB.vessels.length)){toast('No vessels registered','var(--warn)');return;}
  if(DB.vessels.length===1){printVesselSpec(DB.vessels[0].id);return;}
  var m=document.createElement('div');m.className='overlay on';
  m.innerHTML='<div class="modal" style="max-width:360px"><button class="modal-close" onclick="this.closest(\'.overlay\').remove()">&times;</button>'
    +'<div class="modal-title">Print Vessel Spec Sheet</div><div class="modal-sub">Select a vessel</div>'
    +'<div class="fg"><label class="fl">Vessel</label><select class="fi" id="_spec-v">'
    +(DB.vessels||[]).map(function(v){return '<option value="'+v.id+'">'+v.name+'</option>';}).join('')
    +'</select></div>'
    +'<div class="modal-footer"><button class="btn btn-ghost" onclick="this.closest(\'.overlay\').remove()">Cancel</button>'
    +'<button class="btn btn-primary" onclick="printVesselSpec(document.getElementById(\'_spec-v\').value);this.closest(\'.overlay\').remove()">Print</button></div></div>';
  document.body.appendChild(m);
}

/* ══ HSD TANK BALANCE TRACKER ══════════════════════════════════ */
function renderHSDBalance() {
  var cont=document.getElementById('hsd-balance-content'); if(!cont) return;
  if(!(DB.vessels&&DB.vessels.length)){cont.innerHTML='<div class="empty">No vessels registered.</div>';return;}
  cont.innerHTML=(DB.vessels||[]).map(function(v){
    var rec=(DB.bunkerReceipts||[]).filter(function(b){return b.vessel===v.id;});
    var totalIn=rec.reduce(function(a,b){return a+(parseFloat(b.qty)||0);},0);
    var lastFill=rec.length?rec[rec.length-1]:null;
    var keys=Object.keys(DB.hsd||{}).filter(function(k){return k.startsWith(v.id+'_');}).sort();
    var meOut=0,dgOut=0,hrs=0;
    keys.forEach(function(k){(DB.hsd[k].trips||[]).forEach(function(t){meOut+=(parseFloat(t.meConsumed)||0);dgOut+=(parseFloat(t.dgConsumed)||0);hrs+=(parseFloat(t.hrs)||0);});});
    var totalOut=meOut+dgOut;
    var balance=Math.max(0,totalIn-totalOut);
    var cap=parseFloat(v.fuelTank)||0;
    var pct=cap>0?Math.min(100,Math.round(balance/cap*100)):(totalIn>0?Math.min(100,Math.round(balance/totalIn*100)):0);
    var col=pct>50?'#00a651':pct>20?'#e67700':'#fa3e3e';
    var d30=keys.slice(-30);var avg30=0;
    d30.forEach(function(k){(DB.hsd[k].trips||[]).forEach(function(t){avg30+=(parseFloat(t.meConsumed)||0)+(parseFloat(t.dgConsumed)||0);});});
    var avgD=d30.length?avg30/d30.length:0;
    var daysEst=avgD>0?Math.round(balance/avgD):null;
    var ov=DB.tankOverride&&DB.tankOverride[v.id];
    return '<div class="data-card" style="margin-bottom:16px">'
      +'<div style="background:linear-gradient(135deg,#1877f2,#0d6ef0);padding:16px 20px;display:flex;justify-content:space-between;align-items:center">'
        +'<div><div style="font-size:16px;font-weight:700;color:#fff">'+v.name+'</div><div style="font-size:11px;color:rgba(255,255,255,.8)">'+v.type+(v.imo?' · '+v.imo:'')+'</div></div>'
        +'<div style="text-align:right"><div style="font-size:28px;font-weight:800;color:'+col+'">'+Math.round(ov||balance).toLocaleString('en-IN')+' L</div>'
          +'<div style="font-size:11px;color:rgba(255,255,255,.75)">'+(ov?'manual reading':'estimated balance')+'</div>'
          +(daysEst!==null?'<div style="font-size:11px;background:rgba(255,255,255,.18);border-radius:8px;padding:2px 8px;margin-top:4px">~'+daysEst+' days remaining</div>':'')+'</div>'
      +'</div>'
      +'<div style="padding:16px 20px">'
        +'<div style="margin-bottom:12px"><div style="display:flex;justify-content:space-between;font-size:12px;color:#65676b;margin-bottom:5px">'
          +'<span>Tank level</span>'+(cap?'<span>Capacity: '+fmt(cap)+' L</span>':'<span style="color:#e67700">Set tank capacity in vessel specs</span>')+'</div>'
          +'<div style="height:12px;background:#e4e6eb;border-radius:6px;overflow:hidden"><div style="height:100%;width:'+pct+'%;background:'+col+';border-radius:6px"></div></div>'
          +'<div style="display:flex;justify-content:space-between;font-size:11px;color:#8a8d91;margin-top:3px"><span>0</span><span style="font-weight:700;color:'+col+'">'+pct+'%</span><span>'+(cap?fmt(cap):'?')+'</span></div></div>'
        +'<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px">'
          +[['Total Received','#1877f2',Math.round(totalIn),'L'],['Consumed','#fa3e3e',Math.round(totalOut),'L'],
            ['Hours Run','#00a651',Math.round(hrs),'hrs'],['Avg Daily','#e67700',avgD?Math.round(avgD):'—','L']].map(function(x){
            return '<div style="background:#f0f2f5;border-radius:8px;padding:8px;text-align:center"><div style="font-size:16px;font-weight:700;color:'+x[1]+'">'+x[2]+'</div><div style="font-size:10px;color:#65676b;margin-top:2px">'+x[0]+' ('+x[3]+')</div></div>';}).join('')
        +'</div>'
        +'<div style="display:flex;gap:8px;align-items:center;border-top:1px solid #e4e6eb;padding-top:12px">'
          +'<span style="font-size:12px;color:#65676b;flex:1">Manual dip reading override:</span>'
          +'<input type="number" id="to-'+v.id+'" value="'+(ov||'')+'" placeholder="Actual litres" style="width:130px;padding:7px 10px;border:1px solid #dadde1;border-radius:8px;font-size:13px;color:#1c1e21;background:#f0f2f5;outline:none"/>'
          +'<button class="btn btn-outline btn-sm" onclick="saveTankOverride(\''+v.id+'\')">Save</button>'
        +'</div>'
        +(ov?'<div style="font-size:11px;color:#1877f2;margin-top:6px">&#9432; Manual override active: '+fmt(ov)+' L</div>':'')
      +'</div></div>';
  }).join('');
}
function saveTankOverride(vid){
  var el=document.getElementById('to-'+vid); if(!el)return;
  var v=parseFloat(el.value);
  if(isNaN(v)||v<0){toast('Enter valid litres','var(--warn)');return;}
  DB.tankOverride=DB.tankOverride||{};DB.tankOverride[vid]=v;
  saveDB();toast('Tank reading saved: '+fmt(v)+' L');renderHSDBalance();
}

/* ══ RUNNING HOURS TRACKER ══════════════════════════════════════ */
function renderRunningHours() {
  var cont=document.getElementById('rh-content'); if(!cont) return;
  DB.runningHoursConfig=DB.runningHoursConfig||{};DB.rhManualEntries=DB.rhManualEntries||[];
  if(!(DB.vessels&&DB.vessels.length)){cont.innerHTML='<div class="empty">No vessels.</div>';return;}
  cont.innerHTML=(DB.vessels||[]).map(function(v){
    var cfg=DB.runningHoursConfig[v.id]||{};
    var interval=parseFloat(cfg.serviceInterval)||250;
    var lastHrs=parseFloat(cfg.lastServiceHrs)||0;
    /* v9.37: fuel logs are stored as "date_vessel" and hours sit in trip.me.hrs ("7:40") — the old lookup found nothing */
    var keys=Object.keys(DB.hsd||{}).filter(function(k){var e=DB.hsd[k];return e&&e.vessel===v.id;});
    var totalHrs=0;
    keys.forEach(function(k){(DB.hsd[k].trips||[]).forEach(function(t){if(!t)return;var h=t.me&&t.me.hrs!=null?t.me.hrs:t.hrs;totalHrs+=(typeof twHrs==='function'?twHrs(h):(parseFloat(h)||0));});});
    (DB.rhManualEntries||[]).filter(function(e){return e.vessel===v.id;}).forEach(function(e){totalHrs+=(parseFloat(e.hrs)||0);});
    var since=Math.max(0,totalHrs-lastHrs);
    var left=Math.max(0,interval-since);
    var pct=Math.min(100,Math.round(since/interval*100));
    var overdue=since>=interval;
    var col=overdue?'#fa3e3e':pct>80?'#e67700':'#00a651';
    var ents=(DB.rhManualEntries||[]).filter(function(e){return e.vessel===v.id;});
    return '<div class="data-card" style="margin-bottom:16px">'
      +'<div class="data-card-hdr"><div><div class="data-card-title">'+v.name+'</div><div style="font-size:11px;color:#65676b">'+v.type+(v.engmodel?' · '+v.engmodel:'')+'</div></div>'
        +'<div style="display:flex;gap:6px"><span class="chip '+(overdue?'chip-err':pct>80?'chip-warn':'chip-ok')+'">'+(overdue?'OVERDUE':Math.round(left)+' hrs to service')+'</span></div></div>'
      +'<div style="padding:16px 20px">'
        +'<div style="margin-bottom:14px">'
          +'<div style="display:flex;justify-content:space-between;font-size:12px;color:#65676b;margin-bottom:5px">'
            +'<span>Hours since last service</span><span style="font-weight:700">'+Math.round(since)+' / '+interval+' hrs</span></div>'
          +'<div style="height:14px;background:#e4e6eb;border-radius:7px;overflow:hidden"><div style="height:100%;width:'+pct+'%;background:'+col+';border-radius:7px"></div></div></div>'
        +'<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px">'
          +[['Total Hrs','#1877f2',Math.round(totalHrs)],['Last Service','#00a651',Math.round(lastHrs)],
            ['Since Svc',''+col,Math.round(since)],['Interval','#7b68ee',interval]].map(function(x){
            return '<div style="background:#f0f2f5;border-radius:8px;padding:8px;text-align:center"><div style="font-size:18px;font-weight:700;color:'+x[1]+'">'+x[2]+'</div><div style="font-size:10px;color:#65676b">'+x[0]+' hrs</div></div>';}).join('')
        +'</div>'
        +'<div style="background:#f8f9fa;border-radius:10px;padding:12px;margin-bottom:12px">'
          +'<div style="font-size:12px;font-weight:700;color:#1c1e21;margin-bottom:8px">Service Configuration</div>'
          +'<div style="display:grid;grid-template-columns:1fr 1fr auto auto;gap:8px;align-items:end">'
            +'<div><label style="display:block;font-size:11px;font-weight:600;color:#65676b;margin-bottom:4px">Interval (hrs)</label><input type="number" class="fi" id="rh-i-'+v.id+'" value="'+interval+'" min="50" style="padding:7px 10px"/></div>'
            +'<div><label style="display:block;font-size:11px;font-weight:600;color:#65676b;margin-bottom:4px">Hrs at Last Svc</label><input type="number" class="fi" id="rh-l-'+v.id+'" value="'+lastHrs+'" min="0" style="padding:7px 10px"/></div>'
            +'<button class="btn btn-primary btn-sm" onclick="saveRHConfig(\''+v.id+'\')">Save</button>'
            +'<button class="btn btn-outline btn-sm" onclick="markServiceDone(\''+v.id+'\')" style="white-space:nowrap">&#10003; Done</button>'
          +'</div></div>'
        +'<div style="border-top:1px solid #e4e6eb;padding-top:12px;margin-bottom:10px">'
          +'<div style="font-size:12px;font-weight:700;margin-bottom:8px">Add Hours Manually</div>'
          +'<div style="display:flex;gap:8px">'
            +'<input type="date" class="fi" id="rh-d-'+v.id+'" value="'+new Date().toISOString().split('T')[0]+'" style="width:140px;padding:7px 10px"/>'
            +'<input type="number" class="fi" id="rh-h-'+v.id+'" placeholder="Hours" step="0.5" min="0" style="width:100px;padding:7px 10px"/>'
            +'<input class="fi" id="rh-n-'+v.id+'" placeholder="Note..." style="flex:1;padding:7px 10px"/>'
            +'<button class="btn btn-outline btn-sm" onclick="addRHEntry(\''+v.id+'\')">Add</button>'
          +'</div></div>'
        +(ents.length?'<table style="margin:0"><thead><tr><th>Date</th><th>Hours</th><th>Note</th><th></th></tr></thead><tbody>'
          +ents.slice(-8).reverse().map(function(e){return '<tr><td>'+fmtDate(e.date)+'</td><td>'+e.hrs+' hrs</td><td style="color:#65676b">'+e.note+'</td><td><button class="btn btn-danger btn-sm" onclick="deleteRHEntry(\''+e.id+'\')">&#128465;</button></td></tr>';}).join('')+'</tbody></table>':'')
      +'</div></div>';
  }).join('');
}
function saveRHConfig(vid){
  DB.runningHoursConfig=DB.runningHoursConfig||{};
  var i=parseFloat((document.getElementById('rh-i-'+vid)||{value:250}).value)||250;
  var l=parseFloat((document.getElementById('rh-l-'+vid)||{value:0}).value)||0;
  DB.runningHoursConfig[vid]={serviceInterval:i,lastServiceHrs:l};
  saveDB();toast('Config saved');renderRunningHours();
}
function markServiceDone(vid){
  DB.runningHoursConfig=DB.runningHoursConfig||{};
  var cfg=DB.runningHoursConfig[vid]||{};
  var keys=Object.keys(DB.hsd||{}).filter(function(k){return k.startsWith(vid+'_');});
  var hrs=0;
  keys.forEach(function(k){(DB.hsd[k].trips||[]).forEach(function(t){hrs+=(parseFloat(t.hrs)||0);});});
  (DB.rhManualEntries||[]).filter(function(e){return e.vessel===vid;}).forEach(function(e){hrs+=(parseFloat(e.hrs)||0);});
  cfg.lastServiceHrs=Math.round(hrs);DB.runningHoursConfig[vid]=cfg;
  DB.maint=DB.maint||[];
  DB.maint.push(meta({id:uid(),vessel:vid,type:'Engine Service',desc:'Service at '+Math.round(hrs)+' running hours',done:today(),cost:0}));
  saveDB();toast('Service recorded at '+Math.round(hrs)+' hrs');renderRunningHours();
  audit('Engine service at '+Math.round(hrs)+' hrs — '+vname(vid),'var(--ok)');
}
function addRHEntry(vid){
  DB.rhManualEntries=DB.rhManualEntries||[];
  var d=(document.getElementById('rh-d-'+vid)||{value:today()}).value||today();
  var h=parseFloat((document.getElementById('rh-h-'+vid)||{value:0}).value)||0;
  var n=((document.getElementById('rh-n-'+vid)||{value:''}).value||'').trim();
  if(!h||h<=0){toast('Enter valid hours','var(--warn)');return;}
  DB.rhManualEntries.push({id:uid(),vessel:vid,date:d,hrs:h,note:n||'Manual',_by:CU?CU.name:'',_ts:new Date().toLocaleString('en-IN')});
  saveDB();toast(h+' hrs added');renderRunningHours();
}
function deleteRHEntry(eid){
  if (!confirm('Delete this running hours entry? This cannot be undone.')) return;
  DB.rhManualEntries=(DB.rhManualEntries||[]).filter(function(e){return e.id!==eid;});
  saveDB();renderRunningHours();toast('Removed');
}

/* ══ EMAIL ALERT SYSTEM ═════════════════════════════════════════ */
/* (_clientIP is declared once in the IP-tracking section; duplicate removed) */

function renderSMTPSettings(){
  var cont=document.getElementById('smtp-settings-content'); if(!cont) return;
  DB.smtpConfig=DB.smtpConfig||{};var cfg=DB.smtpConfig;
  cont.innerHTML='<div class="data-card" style="padding:18px">'
    +'<div style="font-size:11px;color:var(--t3);margin-bottom:14px">Uses <a href="https://www.emailjs.com" target="_blank" style="color:var(--accent)">EmailJS</a> — free, 200 emails/month.</div>'
    +'<div class="fr2"><div class="fg"><label class="fl">EmailJS Service ID</label><input class="fi" id="smtp-sid" value="'+(cfg.serviceId||'')+'" placeholder="service_xxxxxxx"/></div>'
    +'<div class="fg"><label class="fl">Template ID</label><input class="fi" id="smtp-tid" value="'+(cfg.templateId||'')+'" placeholder="template_xxxxxxx"/></div></div>'
    +'<div class="fg"><label class="fl">Public Key</label><input class="fi" id="smtp-pk" value="'+(cfg.publicKey||'')+'" placeholder="Your EmailJS public key"/></div>'
    +'<div class="fg"><label class="fl">Alert Recipients</label><input class="fi" id="smtp-to" value="'+(cfg.toEmail||'')+'" placeholder="ops@company.com, marine@company.com"/></div>'
    +'<div class="fr2"><div class="fg"><label class="fl">Alert Window</label><select class="fi" id="smtp-days">'
    +[7,14,30,45,60].map(function(d){return '<option value="'+d+'"'+(cfg.alertDays==d?' selected':'')+'>'+d+' days before expiry</option>';}).join('')
    +'</select></div>'
    +'<div class="fg"><label class="fl">Auto-send</label><select class="fi" id="smtp-freq">'
    +'<option value="login"'+(cfg.freq==='login'?' selected':'')+'>Every login</option>'
    +'<option value="daily"'+(cfg.freq==='daily'?' selected':'')+'>Once daily</option>'
    +'<option value="manual"'+(cfg.freq==='manual'?' selected':'')+'>Manual only</option>'
    +'</select></div></div>'
    +'<div style="display:flex;gap:8px;margin-top:12px">'
    +'<button class="btn btn-primary" onclick="saveSMTPConfig()">Save</button>'
    +'</div></div>';
  renderEmailTriggerList();
}

function renderEmailTriggerList() {
  var cfg = DB.smtpConfig || {};
  var days = cfg.alertDays || 30;
  var configured = !!(cfg.serviceId && cfg.templateId && cfg.publicKey && cfg.toEmail);
  var strip = document.getElementById('email-alert-status-strip');
  if (strip) {
    var lastCheck = DB._lastAlertCheck ? new Date(DB._lastAlertCheck).toLocaleString('en-IN') : 'Never';
    strip.innerHTML = [
      { icon:'📧', label:'Status', val:configured ? '✅ Configured' : '⚠ Not configured', color:configured?'#15803d':'#dc2626', bg:configured?'#f0fdf4':'#fef2f2', border:configured?'#bbf7d0':'#fecaca' },
      { icon:'⏱', label:'Last Check', val:lastCheck, color:'var(--t2)', bg:'var(--bg2)', border:'var(--b2)' },
      { icon:'📮', label:'Recipients', val:cfg.toEmail ? cfg.toEmail.split(',').length + ' address(es)' : 'None set', color:'var(--t2)', bg:'var(--bg2)', border:'var(--b2)' },
      { icon:'🔔', label:'Window', val:days + ' days', color:'var(--t2)', bg:'var(--bg2)', border:'var(--b2)' },
    ].map(function(s) {
      return '<div style="flex:1;min-width:120px;background:'+s.bg+';border:1px solid '+s.border+';border-radius:10px;padding:10px 14px">'
        +'<div style="font-size:9px;font-weight:700;color:var(--t3);text-transform:uppercase;margin-bottom:2px">'+s.icon+' '+s.label+'</div>'
        +'<div style="font-size:11px;font-weight:700;color:'+s.color+'">'+s.val+'</div>'
        +'</div>';
    }).join('');
  }
  var list = document.getElementById('email-alert-trigger-list');
  var countEl = document.getElementById('email-trigger-count');
  if (!list) return;
  var triggers = [];
  getExpiries().forEach(function(x){ if(x.days<=days) triggers.push(x); });
  (DB.vehicles||[]).forEach(function(v){
    [{n:'Insurance — '+v.regNo,e:v.insuranceExpiry},{n:'PUC — '+v.regNo,e:v.pucExpiry},{n:'Fitness — '+v.regNo,e:v.fitnessExpiry}]
    .forEach(function(d){ if(!d.e) return; var dl=daysLeft(d.e); if(dl<=days) triggers.push({label:d.n,cat:'Vehicle',ref:v.regNo,expiry:d.e,days:dl}); });
  });
  triggers.sort(function(a,b){ return a.days-b.days; });
  if (countEl) countEl.textContent = triggers.length;
  if (!triggers.length) {
    list.innerHTML = '<div style="padding:20px;text-align:center;font-size:11px;color:var(--t3)">✅ No items within '+days+' days</div>';
  } else {
    list.innerHTML = triggers.map(function(x){
      var c = x.days<0?'#dc2626':x.days<=7?'#ea580c':x.days<=30?'#d97706':'#15803d';
      var ds = x.days<0?Math.abs(x.days)+'d OVERDUE':x.days+'d left';
      var urg = x.days<0||x.days<=7;
      return '<div class="email-trigger-item '+(urg?'urgent':'warn')+'">'
        +'<div style="font-size:16px">'+(x.cat==='Crew Cert'?'👤':x.cat==='Maintenance'?'🔧':x.cat==='Vehicle'?'🚗':'📄')+'</div>'
        +'<div style="flex:1;min-width:0"><div style="font-size:11px;font-weight:700;color:var(--t1);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+x.label+'</div>'
        +'<div style="font-size:9px;color:var(--t3)">'+x.ref+' · '+fmtDate(x.expiry)+'</div></div>'
        +'<div style="font-size:11px;font-weight:800;color:'+c+';flex-shrink:0">'+ds+'</div></div>';
    }).join('');
  }
  var hist = document.getElementById('email-alert-history');
  if (hist) {
    var log = (DB.alertLog||[]).slice(0,6);
    hist.innerHTML = log.length ? log.map(function(a){
      return '<div style="display:flex;align-items:center;gap:6px;padding:4px 0;border-bottom:1px solid var(--b1)">'
        +'<span class="chip '+(a.status==='sent'?'chip-ok':'chip-warn')+'" style="font-size:8px">'+a.status+'</span>'
        +'<span style="flex:1;font-size:10px;color:var(--t1)">'+a.item+'</span>'
        +'<span style="font-size:9px;color:var(--t3)">'+a.ts+'</span></div>';
    }).join('') : '<div style="color:var(--t3);padding:8px 0;font-size:10px">No alerts sent yet.</div>';
  }
}

function saveSMTPConfig(){
  function g(id){var e=document.getElementById(id);return e?e.value.trim():'';}
  DB.smtpConfig={serviceId:g('smtp-sid'),templateId:g('smtp-tid'),publicKey:g('smtp-pk'),
    toEmail:g('smtp-to'),alertDays:parseInt(g('smtp-days'))||30,freq:g('smtp-freq')||'login',
    enabled:!!(g('smtp-sid')&&g('smtp-tid')&&g('smtp-pk')&&g('smtp-to'))};
  saveDB();toast('Email alert settings saved');
  if(DB.smtpConfig.enabled&&typeof emailjs==='undefined')loadEmailJS();
}
function loadEmailJS(){
  if(typeof emailjs!=='undefined')return;
  var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@emailjs/browser@3/dist/email.min.js';
  s.onload=function(){if(DB.smtpConfig&&DB.smtpConfig.publicKey)emailjs.init(DB.smtpConfig.publicKey);};
  document.head.appendChild(s);
}
function sendAlertEmail(subj,body,expiry,item,vessel,type){
  var cfg=DB.smtpConfig||{};
  DB.alertLog=DB.alertLog||[];
  if(cfg.enabled&&typeof emailjs!=='undefined'){
    emailjs.send(cfg.serviceId,cfg.templateId,{to_email:cfg.toEmail,subject:subj,message:body,from_name:'TugWatch Alerts',vessel:vessel,item:item,expiry:fmtDate(expiry)})
      .then(function(){logAlert(item,vessel,expiry,type,'sent');toast('Alert sent: '+item);})
      .catch(function(){logAlert(item,vessel,expiry,type,'failed');toast('Email failed — check EmailJS settings','var(--err)');});
  } else if(cfg.toEmail){
    window.open('mailto:'+encodeURIComponent(cfg.toEmail)+'?subject='+encodeURIComponent(subj)+'&body='+encodeURIComponent(body));
    logAlert(item,vessel,expiry,type,'mailto');
  }
}
function logAlert(item,vessel,expiry,type,status){
  DB.alertLog=DB.alertLog||[];
  DB.alertLog.unshift({id:uid(),item:item,vessel:vessel,expiry:expiry,type:type,status:status,ts:new Date().toLocaleString('en-IN')});
  if(DB.alertLog.length>200)DB.alertLog.pop();saveDB();
}
function runEmailAlertCheck(){
  var cfg=DB.smtpConfig||{};var days=cfg.alertDays||30;var digest=[];
  (DB.certs||[]).forEach(function(c){if(!c.expiry)return;var dl=daysLeft(c.expiry);if(dl>=0&&dl<=days){digest.push({item:c.name,vessel:vname(c.vessel),expiry:c.expiry,days:dl,type:'Certificate'});sendAlertEmail('EXPIRY: '+c.name+' ('+dl+'d) — '+vname(c.vessel),'Dear Team,\n\n'+c.name+' expiring in '+dl+' days.\nVessel: '+vname(c.vessel)+'\nExpiry: '+fmtDate(c.expiry)+'\n\nPlease arrange renewal.\n\nTugWatch',c.expiry,c.name,vname(c.vessel),'Certificate');}});
  (DB.vessels||[]).forEach(function(v){var md=v.mandatoryDocs||{};
    [{n:'H&M Insurance — '+v.name,e:md.insurance?md.insurance.expiry:v.insexp},{n:'P&I — '+v.name,e:md.pi?md.pi.expiry:''},
     {n:'Survey — '+v.name,e:md.survey?md.survey.expiry:''},{n:'Fire Cert — '+v.name,e:md.fire?md.fire.expiry:''}
    ].forEach(function(d){if(!d.e)return;var dl=daysLeft(d.e);if(dl>=0&&dl<=days){digest.push({item:d.n,vessel:v.name,expiry:d.e,days:dl,type:'Document'});sendAlertEmail('EXPIRY: '+d.n+' ('+dl+'d)','Dear Team,\n\n'+d.n+' expiring in '+dl+' days.\nExpiry: '+fmtDate(d.e)+'\n\nPlease arrange renewal.\n\nTugWatch',d.e,d.n,v.name,'Document');}});
    var cfg2=DB.runningHoursConfig&&DB.runningHoursConfig[v.id]?DB.runningHoursConfig[v.id]:{};
    var interval=cfg2.serviceInterval||250;var lastHrs=cfg2.lastServiceHrs||0;
    var keys=Object.keys(DB.hsd||{}).filter(function(k){return k.startsWith(v.id+'_');});
    var hrs=0;keys.forEach(function(k){(DB.hsd[k].trips||[]).forEach(function(t){hrs+=(parseFloat(t.hrs)||0);});});
    (DB.rhManualEntries||[]).filter(function(e){return e.vessel===v.id;}).forEach(function(e){hrs+=(parseFloat(e.hrs)||0);});
    var left=interval-(hrs-lastHrs);
    if(left>=0&&left<=20){digest.push({item:'Engine Service Due',vessel:v.name,expiry:'',days:Math.round(left)+' hrs',type:'Running Hours'});}
  });
  (DB.vehicles||[]).forEach(function(v){[{n:'Insurance',e:v.insuranceExpiry},{n:'PUC',e:v.pucExpiry},{n:'Fitness',e:v.fitnessExpiry}].forEach(function(d){if(!d.e)return;var dl=daysLeft(d.e);if(dl>=0&&dl<=days)digest.push({item:d.n+' — '+v.regNo,vessel:'Vehicle',expiry:d.e,days:dl,type:'Vehicle'});});});
  if(!digest.length){toast('No items expiring within '+days+' days ✓');return;}
  var m=document.createElement('div');m.className='overlay on';
  m.innerHTML='<div class="modal" style="max-width:680px"><button class="modal-close" onclick="this.closest(\'.overlay\').remove()">&times;</button>'
    +'<div class="modal-title">&#128276; Expiry Digest — '+digest.length+' Items</div>'
    +'<div style="max-height:380px;overflow-y:auto"><table><thead><tr><th>Item</th><th>Vessel</th><th>Expiry</th><th>Days</th><th>Type</th></tr></thead><tbody>'
    +digest.map(function(d){return '<tr><td style="font-weight:600">'+d.item+'</td><td>'+d.vessel+'</td><td>'+fmtDate(d.expiry)+'</td><td><span class="chip '+(parseInt(d.days)<7?'chip-err':parseInt(d.days)<14?'chip-warn':'chip-accent')+'">'+d.days+'</span></td><td>'+d.type+'</td></tr>';}).join('')+'</tbody></table></div>'
    +'<div class="modal-footer"><button class="btn btn-ghost" onclick="this.closest(\'.overlay\').remove()">Close</button></div></div>';
  document.body.appendChild(m);
  DB._lastAlertCheck=new Date().toISOString();saveDB();
}
function testEmailAlert(){
  var cfg=DB.smtpConfig||{};if(!cfg.toEmail){uiAlert('Enter recipient email first');return;}
  sendAlertEmail('TugWatch — Test Alert','This is a test alert from TugWatch Fleet Management.\n\nYour email alert configuration is working.\n\nDate: '+new Date().toLocaleString('en-IN'),'','Test','System','Test');
  toast('Test alert sent');
}
function exportAlertDigest(){
  var days=(DB.smtpConfig||{}).alertDays||30;
  var rows=[['Item','Vessel','Expiry','Days Left','Type']];
  (DB.certs||[]).forEach(function(c){if(c.expiry){var dl=daysLeft(c.expiry);if(dl>=0&&dl<=days)rows.push([c.name,vname(c.vessel),fmtDate(c.expiry),dl,'Certificate']);}});
  (DB.vehicles||[]).forEach(function(v){[{n:'Insurance',e:v.insuranceExpiry},{n:'PUC',e:v.pucExpiry},{n:'Fitness',e:v.fitnessExpiry}].forEach(function(d){if(d.e){var dl=daysLeft(d.e);if(dl>=0&&dl<=days)rows.push([d.n,v.regNo,fmtDate(d.e),dl,'Vehicle']);}});});
  var wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(rows),'Alerts');
  XLSX.writeFile(wb,'TugWatch_Alerts_'+today()+'.xlsx');toast('Digest exported');
}

/* auditLogin / filterActLog / IP */
function auditLogin(user,role,ok,ip){
  var flags=checkSuspiciousLogin(user,ok,ip);var susp=flags.length>0;
  var dev=getDeviceInfo();
  var devStr=' 📱 '+dev.summary;
  var e={msg:(ok?'LOGIN: '+user+' ('+role+')':'FAILED: '+user)+(ip?' ['+ip+']':'')+devStr+(susp?' ⚠ SUSPICIOUS':''),
    color:susp?'var(--err)':ok?'var(--ok)':'var(--warn)',by:ok?user:'SYSTEM',ts:new Date().toLocaleString('en-IN'),
    ip:ip||null,device:dev,suspicious:susp,suspiciousReasons:flags,loginSuccess:ok};
  DB.log.unshift(e);if(DB.log.length>1000)DB.log.pop();saveDB();
  if(susp&&typeof pushNotification==='function')setTimeout(function(){pushNotification('Suspicious login: '+user,'error','admin');},1000);
}







function openTideUpload() {
  openModal('m-tide-upload');
}

function processTideCSV() {
  var fileEl = document.getElementById('tu-file');
  var locEl = document.getElementById('tu-loc');
  var loc = locEl ? locEl.value.trim() : '';
  if (!fileEl || !fileEl.files[0]) { uiAlert('Please select a CSV file'); return; }
  if (!loc) { uiAlert('Please enter or select a port location'); return; }
  
  var reader = new FileReader();
  reader.onload = function(e) {
    var text = e.target.result;
    var lines = text.split('\n').filter(function(l){ return l.trim(); });
    var added = 0;
    DB.tides = DB.tides || {};
    DB.tides[loc] = DB.tides[loc] || [];
    
    lines.forEach(function(line, i) {
      if (i === 0 && (line.toLowerCase().includes('date') || line.toLowerCase().includes('time'))) return; // Skip header
      var parts = line.split(',').map(function(p){ return p.trim().replace(/['"]/g,''); });
      // Expected: Date, Time, Height, Type (HW/LW)
      // Also support: Date, HW1, LW1, HW2, LW2 format
      if (parts.length >= 2) {
        var date = parts[0];
        // Normalize date format
        if (date.includes('/')) {
          var d = date.split('/');
          if (d.length === 3) date = (d[2].length===2?'20'+d[2]:d[2]) + '-' + d[1].padStart(2,'0') + '-' + d[0].padStart(2,'0');
        }
        
        if (parts.length >= 4) {
          // Date, Time, Height, Type
          var entry = { id:uid(), date:date, time:parts[1], height:parseFloat(parts[2])||0, type:(parts[3]||'').toUpperCase() };
          if (!DB.tides[loc].some(function(x){ return x.date===entry.date&&x.time===entry.time; })) {
            DB.tides[loc].push(entry); added++;
          }
        } else if (parts.length >= 2) {
          // Simple: Date, Height (just record as daily reading)
          var entry2 = { id:uid(), date:date, time:parts[1]||'12:00', height:parseFloat(parts[parts.length-1])||0, type:'HW' };
          if (!DB.tides[loc].some(function(x){ return x.date===entry2.date&&x.time===entry2.time; })) {
            DB.tides[loc].push(entry2); added++;
          }
        }
      }
    });
    
    // Add location to tideLocs if not present
    if (!DB.tideLocs.includes(loc)) DB.tideLocs.push(loc);
    saveDB();
    fillTideLocSelects();
    renderTides();
    closeModal('m-tide-upload');
    toast('Imported ' + added + ' tide records for ' + loc + ' ✓');
    audit('Tide table imported: ' + added + ' records for ' + loc, 'var(--accent)');
  };
  reader.readAsText(fileEl.files[0]);
}



function openWOExtend(woId) { extendWorkOrder(woId); }
function extendWorkOrder(woId) {
  var wo = (DB.workOrders||[]).find(function(w){ return w.id===woId; });
  if (!wo) return;

  // Create extension modal content
  var existModal = document.getElementById('m-wo-extend');
  if (!existModal) {
    var newModal = document.createElement('div');
    newModal.className = 'overlay';
    newModal.id = 'm-wo-extend';
    newModal.innerHTML = '<div class="modal"><button class="modal-close" data-close="m-wo-extend"><svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>' +
      '<div class="modal-title">📋 Extend Work Order / Charter</div>' +
      '<div id="m-wo-extend-info" style="font-size:11px;color:var(--t2);margin-bottom:12px"></div>' +
      '<div class="fg"><label class="fl">New Valid Upto Date <span class="req">*</span></label><input class="fi" id="wo-ext-date" type="date"/></div>' +
      '<div class="fg"><label class="fl">Extension Remarks</label><input class="fi" id="wo-ext-rem" placeholder="Reason for extension, new charter terms..."/></div>' +
      '<div class="fg"><label class="fl">New WO / Extension Document <span class="req">*</span></label>' +
        '<input type="file" class="fi" id="wo-ext-file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" style="font-size:11px"/>' +
        '<div style="font-size:9px;color:var(--warn);margin-top:3px">⚠️ Extension document is required for charter extensions.</div>' +
      '</div>' +
      '<input type="hidden" id="wo-ext-id"/>' +
      '<div class="modal-footer"><button class="btn btn-ghost" data-close="m-wo-extend">Cancel</button>' +
        '<button class="btn btn-primary" onclick="saveWOExtension()">✅ Save Extension</button></div>' +
      '</div></div>';
    document.body.appendChild(newModal);
    // Wire close button
    newModal.querySelector('[data-close]').addEventListener('click', function(){ newModal.classList.remove('on'); });
  }
  
  var infoEl = document.getElementById('m-wo-extend-info');
  if (infoEl) infoEl.innerHTML = '<strong>' + (wo.title||wo.woNo||'WO') + '</strong> — Current expiry: <strong>' + (wo.validUpto||wo.deadline||'Not set') + '</strong>';
  var extId = document.getElementById('wo-ext-id');
  if (extId) extId.value = woId;
  var extDate = document.getElementById('wo-ext-date');
  if (extDate) extDate.value = wo.validUpto || '';
  document.getElementById('m-wo-extend').classList.add('on');
}

function saveWOExtension() {
  var woId = document.getElementById('wo-ext-id').value;
  var newDate = document.getElementById('wo-ext-date').value;
  var rem = document.getElementById('wo-ext-rem').value;
  var fileEl = document.getElementById('wo-ext-file');
  var file = fileEl && fileEl.files[0];
  
  if (!newDate) { uiAlert('Please enter the new valid upto date'); return; }
  if (!file) { uiAlert('Extension document is required. Please attach the new WO/extension letter.'); return; }
  
  if (FB_READY && FB_STORAGE) toast('Uploading extension document to cloud…');
  uploadAttachment(file, 'workorders/'+woId, function(result) {
    var wo = (DB.workOrders||[]).find(function(w){ return w.id===woId; });
    if (!wo) return;
    var fdata = result ? result.url : '';
    var oldExpiry = wo.validUpto || wo.deadline || '';
    wo.validUpto = newDate;
    wo.deadline = newDate;
    wo.extensions = wo.extensions || [];
    wo.extensions.push({
      id: uid(), date: today(), oldExpiry: oldExpiry, newExpiry: newDate,
      rem: rem, file: file.name, fileData: fdata, storage:result?result.storage:'local', path:result?result.path:null, by: CU ? CU.name : 'System'
    });
    wo.extFile = { name: file.name, data: fdata, storage:result?result.storage:'local', path:result?result.path:null, ts: Date.now() };
    saveDB();
    renderWorkOrders();
    document.getElementById('m-wo-extend').classList.remove('on');
    toast('Work order extended to ' + newDate + ' ✓');
    audit('WO Extended: ' + (wo.title||wo.woNo||woId) + ' → new expiry ' + newDate, 'var(--accent)');
  });
}



/* ══════════════════════════════════════════════════════════
   FIREBASE MANAGEMENT FUNCTIONS
   ══════════════════════════════════════════════════════════ */

/* openFirebaseSetup removed — Firebase is configured via Master Settings → Firebase tab */

function saveFirebaseConfig() {
  var cfg = {
    apiKey:            (document.getElementById('fb-apiKey')||{}).value||'',
    authDomain:        (document.getElementById('fb-authDomain')||{}).value||'',
    databaseURL:       (document.getElementById('fb-databaseURL')||{}).value||'',
    projectId:         (document.getElementById('fb-projectId')||{}).value||'',
    storageBucket:     (document.getElementById('fb-storageBucket')||{}).value||'',
    messagingSenderId: (document.getElementById('fb-messagingSenderId')||{}).value||'',
    appId:             (document.getElementById('fb-appId')||{}).value||''
  };
  
  if (!cfg.apiKey || !cfg.projectId || !cfg.databaseURL) {
    uiAlert('Please fill in API Key, Project ID, and Database URL at minimum.');
    return;
  }
  
  // Save config to localStorage for persistence
  localStorage.setItem('tw_firebase_config', JSON.stringify(cfg));
  
  // Update FIREBASE_CONFIG and reinitialize
  Object.assign(FIREBASE_CONFIG, cfg);
  
  // Re-initialize Firebase with new config
  try {
    firebase.apps.forEach(function(app){ app.delete(); });
  } catch(e) {}
  FB_APP = null; FB_AUTH = null; FB_DB = null; FB_READY = false;
  initFirebase();
  
  closeModal('m-firebase-setup');
  toast('Firebase config saved ✓ — logging in will now sync with cloud', 'var(--ok)');
  audit('Firebase configuration updated', 'var(--accent)');
}

function testFirebaseConnection() {
  var apiKey = (document.getElementById('fb-apiKey')||{}).value||'';
  var dbURL  = (document.getElementById('fb-databaseURL')||{}).value||'';
  if (!apiKey || !dbURL) { uiAlert('Fill in API Key and Database URL first'); return; }
  toast('Testing Firebase connection...', 'var(--accent)');
  
  // Try a test write
  if (FB_READY && FB_DB) {
    FB_DB.ref('tugwatch/_test').set({ts: Date.now(), by: CU ? CU.name : 'test'})
      .then(function(){
        FB_DB.ref('tugwatch/_test').remove();
        toast('Firebase connection SUCCESS ✓', 'var(--ok)');
      })
      .catch(function(e){ toast('Connection failed: ' + e.message, 'var(--err)'); });
  } else {
    toast('Firebase not initialized — save config first', 'var(--warn)');
  }
}

function createFirebaseUser() {
  var name  = (document.getElementById('fbu-name')||{}).value||'';
  var email = (document.getElementById('fbu-email')||{}).value||'';
  var pass  = (document.getElementById('fbu-password')||{}).value||'';
  var role  = (document.getElementById('fbu-role')||{value:'staff'}).value;
  
  if (!name || !email || !pass) { uiAlert('Please fill all required fields'); return; }
  var _e3 = validatePassword(pass); if (_e3) { uiAlert(_e3); return; }
  if (!FB_READY || !FB_AUTH) { uiAlert('Firebase not connected. Set up Firebase config first.'); return; }
  
  // Create user in Firebase Auth
  FB_AUTH.createUserWithEmailAndPassword(email, pass)
    .then(function(cred) {
      // Save user profile in DB
      var uid = cred.user.uid;
      FB_DB.ref('tugwatch/firebaseUsers/' + uid).set({
        id: uid, name: name, email: email, role: role,
        createdAt: Date.now(), createdBy: CU ? CU.name : 'admin'
      });
      
      // Also add to local DB.users for permission management
      DB.users = DB.users || [];
      DB.users.push({
        id: uid, name: name, username: email, role: role,
        email: email, firebaseUid: uid, desig: role.charAt(0).toUpperCase() + role.slice(1),
        permissions: role === 'admin' ? [] : ['dashboard','vessels','crew','voyage']
      });
      saveDB();
      
      closeModal('m-firebase-users');
      renderUsers && renderUsers();
      toast('Firebase user created: ' + name + ' <' + email + '>', 'var(--ok)');
      audit('Firebase user created: ' + name + ' (' + role + ')', 'var(--accent)');
    })
    .catch(function(e) {
      var msg = e.message;
      if (e.code === 'auth/email-already-in-use') msg = 'Email already has a Firebase account';
      uiAlert('Failed to create user: ' + msg);
    });
}

/* Load saved Firebase config on page start */
(function loadSavedFirebaseConfig() {
  var saved = localStorage.getItem('tw_firebase_config');
  if (saved) {
    try {
      var cfg = JSON.parse(saved);
      if (cfg.apiKey && cfg.apiKey !== 'YOUR_API_KEY') {
        /* the database address always comes from the app itself (it moves with updates, e.g. to Singapore) — never from an old saved copy */
        if (cfg.projectId === FIREBASE_CONFIG.projectId) delete cfg.databaseURL;
        Object.assign(FIREBASE_CONFIG, cfg);
        console.log('TugWatch: Loaded saved Firebase config');
      }
    } catch(e) {}
  }
})();

/* Show/hide Firebase sync indicator based on connection */
function updateFirebaseStatus() {
  var statusEl = document.getElementById('fb-status-dot');
  if (!statusEl) return;
  if (FB_READY) {
    statusEl.style.background = '#00a651';
    statusEl.title = 'Firebase: Connected ✓';
  } else {
    statusEl.style.background = '#fa3e3e';
    statusEl.title = 'Firebase: Not connected (offline mode)';
  }
}




/* ══════════════════════════════════════════════════════════════
   THEME SYSTEM — toggleTheme / initTheme / applyTheme
══════════════════════════════════════════════════════════════ */
function applyTheme(theme, animate) {
  var html = document.documentElement;
  var body = document.body;
  if (animate) {
    html.style.transition = 'background 0.3s, color 0.3s';
    if (body) body.style.transition = 'background 0.3s, color 0.3s';
    setTimeout(function(){ 
      html.style.transition = ''; 
      if (body) body.style.transition = '';
    }, 400);
  }
  if (theme === 'dark') {
    html.setAttribute('data-theme', 'dark');
    if (body) body.setAttribute('data-theme', 'dark');
  } else {
    html.removeAttribute('data-theme');
    if (body) body.removeAttribute('data-theme');
  }
  // Update button icons across document
  var suns  = document.querySelectorAll('.theme-icon-sun');
  var moons = document.querySelectorAll('.theme-icon-moon');
  suns.forEach(function(s){ s.style.display = theme === 'dark' ? 'none' : 'block'; });
  moons.forEach(function(m){ m.style.display = theme === 'dark' ? 'block' : 'none'; });
  
  try { localStorage.setItem('tw_theme', theme); } catch(e) {}
  
  // Update parallax bg if present
  var pxBg = document.getElementById('content-parallax-bg');
  if (pxBg) pxBg.classList.toggle('hidden', theme !== 'dark');
}

function initTheme() {
  var stored = null;
  try { stored = localStorage.getItem('tw_theme'); } catch(e) {}
  var preferred = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  var theme = stored || preferred;
  applyTheme(theme, false);
  // Listen for OS preference changes
  if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function(e) {
      if (!localStorage.getItem('tw_theme')) applyTheme(e.matches ? 'dark' : 'light', true);
    });
  }
}

function toggleTheme() {
  var current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  var next = current === 'dark' ? 'light' : 'dark';
  applyTheme(next, true);
}

document.addEventListener('DOMContentLoaded', function() {
  initTheme();
});

// Interactive mouse pointer 3D parallax depth effect listener
/* 9.99.47: the value is set on the background box only (not the whole page — Firefox re-styled every element on
   every mouse move), at most once per frame, and not at all on Firefox or with reduced motion */
(function () {
  var ff = /Firefox\//.test(navigator.userAgent), pend = 0, lx = 0, ly = 0;
  if (ff) return;
  window.addEventListener('pointermove', function (e) {
    lx = e.clientX; ly = e.clientY; if (pend) return;
    pend = requestAnimationFrame(function () {
      pend = 0; var bg = document.getElementById('content-parallax-bg'); if (!bg) return;
      bg.style.setProperty('--px', ((lx / window.innerWidth - 0.5) * 2).toFixed(2));
      bg.style.setProperty('--py', ((ly / window.innerHeight - 0.5) * 2).toFixed(2));
    });
  }, { passive: true });
})();



/* ══════════════════════════════════════════════════════════════
   OIL RECORD BOOK (ORB)
══════════════════════════════════════════════════════════════ */
function renderORB() {
  var el = document.getElementById('orb-content'); if (!el) return;
  var vf = document.getElementById('orb-vessel-filter');
  if (vf && vf.options.length <= 1) { (DB.vessels||[]).forEach(function(v){ var o=document.createElement('option');o.value=v.id;o.textContent=v.name;vf.appendChild(o); }); }
  var fil = vf ? vf.value : '';
  var entries = (DB.orbEntries||[]).filter(function(e){ return !fil || e.vessel === fil; });
  var nb = document.getElementById('nb-orb');
  if (nb) nb.textContent = (DB.orbEntries||[]).length;
  if (!entries.length) { el.innerHTML='<div class="empty">No ORB entries yet. All oil operations must be recorded here to comply with MARPOL Annex I.</div>'; return; }
  el.innerHTML = '<div class="data-card"><table><thead><tr><th>Date/Time</th><th>Vessel</th><th>Code</th><th>Operation</th><th>Qty (m³)</th><th>Position</th><th>Officer</th><th>By</th></tr></thead><tbody>' +
    entries.slice().reverse().map(function(e) {
      return '<tr><td style="font-family:var(--fm);font-size:10px">'+e.date+(e.time?' '+e.time:'')+'</td><td><strong>'+vname(e.vessel)+'</strong></td><td><span class="chip chip-warn" style="font-size:9px">'+e.code+'</span></td><td style="font-size:10px">'+e.operation+'</td><td style="font-family:var(--fm)">'+e.qty+'</td><td style="font-size:10px">'+e.position+'</td><td style="font-size:10px">'+e.officer+'</td><td style="font-size:9px;color:var(--t3)">'+e._by+'</td></tr>';
    }).join('') + '</tbody></table></div>';
}

function saveORBEntry() {
  var vessel = val('orb-vessel'); if (!vessel) { uiAlert('Select vessel'); return; }
  var date   = val('orb-date');   if (!date)   { uiAlert('Enter date');   return; }
  var code   = val('orb-code');   if (!code)   { uiAlert('Select operation code'); return; }
  var officer = val('orb-officer').trim(); if (!officer) { uiAlert('Enter officer in charge'); return; }
  DB.orbEntries = DB.orbEntries || [];
  DB.orbEntries.push(meta({ id:uid(), vessel, date, time:val('orb-time'), code,
    operation:val('orb-code-desc'), qty:val('orb-qty')||'—', tanks:val('orb-tanks'),
    method:val('orb-method'), position:val('orb-position'), officer, rem:val('orb-rem') }));
  saveDB(); closeModal('m-orb-entry'); renderORB();
  audit('ORB entry: Code '+code+' — '+vname(vessel), 'var(--accent)');
  toast('ORB entry saved');
  clearFields(['orb-time','orb-position','orb-qty','orb-tanks','orb-rem','orb-officer','orb-code-desc']);
}

/* ══════════════════════════════════════════════════════════════
   OFFICIAL MARITIME VTMS & PORT AUTHORITIES DIRECTORY
   Comprehensive VHF frequencies, emergency hotlines, multi-emails & officers
══════════════════════════════════════════════════════════════ */

var DEFAULT_VTMS_DIRECTORY = [
  {
    id: 'vtms-sikka',
    name: 'Sikka Port (Gulf of Kutch)',
    state: 'Gujarat',
    authority: 'Reliance Marine Terminal / Gujarat Maritime Board (GMB)',
    vhf: 'Ch 16 (Distress/Calling), Ch 12 (Port Operations), Ch 69 (Tug Assist), Ch 71 (Pilotage)',
    emails: ['sikka.vtms@gmbports.org', 'marine.sikka@ril.com', 'portconservator.sikka@gujarat.gov.in', 'signalstation.sikka@gmail.com'],
    hotline: '+91 288 2344211',
    phone: '+91 288 2344212 / +91 98252 09841',
    officer: 'Capt. P. K. Sharma (Harbour Master) / Shri R. Patel (Dy. Conservator)',
    officerPhone: '+91 98252 09840',
    pbg: 'Lat 22° 32.50\' N, Long 069° 48.20\' E',
    draft: '19.5 m (SPM deepwater) / 6.5 m (Wharf)',
    notes: '24/7 radar surveillance. Mandatory intimation 2 hrs prior to entering Sikka pilotage waters.'
  },
  {
    id: 'vtms-bedi',
    name: 'Bedi / Rozi Port (Jamnagar)',
    state: 'Gujarat',
    authority: 'Gujarat Maritime Board (GMB Jamnagar Division)',
    vhf: 'Ch 16 (Calling), Ch 14 (Bedi Port Control), Ch 09 (Pilot & Tug Coordination)',
    emails: ['bediport@gmbports.org', 'conservator.bedi@gujarat.gov.in', 'portofficer.bedi@gmail.com'],
    hotline: '+91 288 2750033',
    phone: '+91 288 2750034 / +91 98252 14421',
    officer: 'Capt. S. Jadeja (Port Officer) / Shri V. Mehta (Traffic Mgr)',
    officerPhone: '+91 98252 14420',
    pbg: 'Lat 22° 35.80\' N, Long 070° 02.40\' E (Rozi Anchorage)',
    draft: '7.5 m (High Tide Dependent)',
    notes: 'Tidal lighterage port. High tidal range (up to 6.2m). Strict UKC compliance mandatory.'
  },
  {
    id: 'vtms-kandla',
    name: 'Deendayal Port (Kandla & Vadinar)',
    state: 'Gujarat',
    authority: 'Deendayal Port Authority (Major Port of India)',
    vhf: 'Ch 16 (Calling), Ch 12 (Kandla VTS), Ch 08 (Vadinar VTS), Ch 77 (Tug Assist)',
    emails: ['dc@deendayalport.gov.in', 'hm@deendayalport.gov.in', 'vts.kandla@deendayalport.gov.in', 'marinecontrol@deendayalport.gov.in'],
    hotline: '+91 2833 270220',
    phone: '+91 2833 270244 / +91 98252 23411',
    officer: 'Capt. Pradeep Mohanty (Dy. Conservator) / Capt. T. Roy (Harbour Master)',
    officerPhone: '+91 98252 23400',
    pbg: 'Fairway Buoy: Lat 22° 49.50\' N, Long 070° 07.20\' E',
    draft: '14.0 m (Cargo Berths) / 22.0 m (Vadinar SPM)',
    notes: 'High tidal bore zone. Strong cross-currents during Spring Syzygy tides (up to 4.5 kts).'
  },
  {
    id: 'vtms-mundra',
    name: 'Mundra Port (APSEZ)',
    state: 'Gujarat',
    authority: 'Adani Ports and Special Economic Zone (APSEZ)',
    vhf: 'Ch 16 (Calling), Ch 73 (Mundra Marine Control), Ch 77 (Tug Escort)',
    emails: ['mundra.marine@adani.com', 'vts.mundra@adani.com', 'harbourmaster.mundra@adani.com', 'controltower.mundra@adani.com'],
    hotline: '+91 2838 255255',
    phone: '+91 2838 255777 / +91 98791 00234',
    officer: 'Capt. Arvind Kumar (Harbour Master) / Marine Ops Superintendent',
    officerPhone: '+91 98791 00200',
    pbg: 'Lat 22° 42.00\' N, Long 069° 42.50\' E',
    draft: '17.5 m (Deep draught container & bulk berths)',
    notes: 'All-weather deep draught commercial port with 24/7 dedicated tug escort and VTS radar.'
  },
  {
    id: 'vtms-navlakhi',
    name: 'Navlakhi Port',
    state: 'Gujarat',
    authority: 'Gujarat Maritime Board (GMB)',
    vhf: 'Ch 16 (Calling), Ch 11 (Navlakhi Traffic)',
    emails: ['navlakhi@gmbports.org', 'portofficer.navlakhi@gujarat.gov.in'],
    hotline: '+91 2829 288222',
    phone: '+91 98252 09112',
    officer: 'Shri K. Dave (Port Conservator)',
    officerPhone: '+91 98252 09110',
    pbg: 'Lat 22° 58.00\' N, Long 070° 25.00\' E',
    draft: '8.2 m (Spring Tide Window)',
    notes: 'Inner Gulf lighterage terminal. Pilotage non-compulsory but advisory for coastal tugs.'
  },
  {
    id: 'vtms-mumbai',
    name: 'Mumbai Port Authority (MbPA) & JNPT',
    state: 'Maharashtra',
    authority: 'Mumbai Port Authority / Jawaharlal Nehru Port Authority',
    vhf: 'Ch 16 (Distress), Ch 12 (Mumbai VTS), Ch 13 (JNPT Traffic), Ch 69 (Tug Ops)',
    emails: ['dc@mumbaiport.gov.in', 'vts@jnport.gov.in', 'marine@jnport.gov.in', 'harbourmaster@jnport.gov.in'],
    hotline: '+91 22 6656 4051',
    phone: '+91 22 2724 4156 / +91 98200 44551',
    officer: 'Capt. B. S. Kumar (Dy. Conservator) / Capt. Amit Kapoor (JNPT HM)',
    officerPhone: '+91 98200 44550',
    pbg: 'Prongs Reef: Lat 18° 50.00\' N, Long 072° 48.00\' E',
    draft: '15.0 m (JNPT Channel) / 11.5 m (Mumbai Docks)',
    notes: 'High-density vessel traffic corridor. Continuous VTS radar reporting at designated waypoints.'
  },
  {
    id: 'vtms-cochin',
    name: 'Cochin Port Authority (CoPA)',
    state: 'Kerala',
    authority: 'Cochin Port Authority',
    vhf: 'Ch 16 (Calling), Ch 12 (Cochin VTS), Ch 14 (Pilotage)',
    emails: ['dc@cochinport.gov.in', 'vts@cochinport.gov.in', 'marinecontrol@cochinport.gov.in'],
    hotline: '+91 484 2666417',
    phone: '+91 484 2582500',
    officer: 'Capt. Joseph Alapat (Deputy Conservator)',
    officerPhone: '+91 94471 23450',
    pbg: 'Fairway Buoy: Lat 09° 57.50\' N, Long 076° 09.50\' E',
    draft: '14.5 m (Vallarpadam ICTT)',
    notes: 'Micro-tidal port (range 1.0m). Pilotage compulsory for all commercial vessels > 200 GT.'
  },
  {
    id: 'vtms-chennai',
    name: 'Chennai Port & Kamarajar Port (Ennore)',
    state: 'Tamil Nadu',
    authority: 'Chennai Port Authority / Kamarajar Port Limited',
    vhf: 'Ch 16 (Calling), Ch 14 (Chennai VTS), Ch 12 (KPL VTS)',
    emails: ['dc@chennaiport.gov.in', 'vts@chennaiport.gov.in', 'marine@kpl.gov.in'],
    hotline: '+91 44 2536 2201',
    phone: '+91 44 2795 0001 / +91 98400 12345',
    officer: 'Capt. R. Srinivasan (Harbour Master)',
    officerPhone: '+91 98400 12340',
    pbg: 'Lat 13° 06.00\' N, Long 080° 20.00\' E',
    draft: '16.5 m',
    notes: 'East Coast deepwater harbor. Cyclone tracking protocols in effect during monsoon.'
  },
  {
    id: 'vtms-vizag',
    name: 'Visakhapatnam Port Authority (VPA)',
    state: 'Andhra Pradesh',
    authority: 'Visakhapatnam Port Authority',
    vhf: 'Ch 16 (Calling), Ch 12 (Vizag VTS), Ch 09 (Tug Working)',
    emails: ['dc@vizagport.com', 'vts@vizagport.com', 'harbourmaster@vizagport.com'],
    hotline: '+91 891 287 3111',
    phone: '+91 891 256 5023',
    officer: 'Capt. P. Subbarao (Deputy Conservator)',
    officerPhone: '+91 98481 99880',
    pbg: 'Lat 17° 40.50\' N, Long 083° 21.50\' E',
    draft: '18.1 m (Outer Harbour) / 14.5 m (Inner Harbour)',
    notes: 'Landlocked natural harbor and outer deepwater berths with state-of-the-art VTS radar.'
  },
  {
    id: 'vtms-kolkata',
    name: 'SMP Kolkata & Haldia Dock Complex',
    state: 'West Bengal',
    authority: 'Syama Prasad Mookerjee Port Authority',
    vhf: 'Ch 16 (Calling), Ch 12 (Kolkata VTS), Ch 14 (Haldia Traffic)',
    emails: ['dc@kolkataporttrust.gov.in', 'vts.haldia@kolkataporttrust.gov.in', 'marineops.hdc@kolkataporttrust.gov.in'],
    hotline: '+91 33 2230 3451',
    phone: '+91 3224 252100',
    officer: 'Capt. S. Chatterjee (Marine Superintendent)',
    officerPhone: '+91 98300 55440',
    pbg: 'Sandheads: Lat 21° 00.00\' N, Long 088° 15.00\' E',
    draft: '8.5 m (Tidal & Hooghly draft constraints)',
    notes: 'Riverine port with long pilotage distance (Sandheads to Kolkata/Haldia). Tidal bore advisory.'
  }
];

function getVTMSDirectory() {
  if (!DB.vtmsDirectory || !DB.vtmsDirectory.length) {
    DB.vtmsDirectory = JSON.parse(JSON.stringify(DEFAULT_VTMS_DIRECTORY));
    saveDB();
  }
  return DB.vtmsDirectory;
}

function switchVtmsTab(tab) {
  var btnDir = document.getElementById('vtms-tab-btn-dir');
  var btnLog = document.getElementById('vtms-tab-btn-log');
  var secDir = document.getElementById('vtms-sec-dir');
  var secLog = document.getElementById('vtms-sec-log');

  if (btnDir) btnDir.className = (tab === 'dir') ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm';
  if (btnLog) btnLog.className = (tab === 'log') ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm';
  if (secDir) secDir.style.display = (tab === 'dir') ? 'block' : 'none';
  if (secLog) secLog.style.display = (tab === 'log') ? 'block' : 'none';

  if (tab === 'dir') renderVTMSDirectory();
  if (tab === 'log') renderVTMSLog();
}

function renderVTMSDirectory() {
  var cardsEl = document.getElementById('vtms-dir-cards');
  var countEl = document.getElementById('vtms-dir-count');
  var q = (val('vtms-dir-search') || '').trim().toLowerCase();
  var stateFilter = (val('vtms-state-filter') || '').trim();

  var list = getVTMSDirectory();
  if (countEl) countEl.textContent = list.length;
  if (!cardsEl) return;

  var filtered = list.filter(function(p) {
    if (stateFilter && p.state !== stateFilter) return false;
    if (q) {
      var searchStr = (p.name + ' ' + p.state + ' ' + p.authority + ' ' + p.vhf + ' ' + (p.emails||[]).join(' ') + ' ' + p.officer + ' ' + p.notes).toLowerCase();
      if (searchStr.indexOf(q) === -1) return false;
    }
    return true;
  });

  if (!filtered.length) {
    cardsEl.innerHTML = '<div class="empty" style="grid-column:1/-1;padding:32px">No port stations matching search filter.</div>';
    return;
  }

  cardsEl.innerHTML = filtered.map(function(p) {
    var emailList = Array.isArray(p.emails) ? p.emails : (p.emails ? String(p.emails).split(/[,;]/) : []);
    var emailChips = emailList.map(function(em) {
      em = em.trim();
      if (!em) return '';
      return '<a href="mailto:' + esc(em) + '" style="font-size:10px;color:var(--accent);text-decoration:none;display:inline-flex;align-items:center;gap:3px;background:rgba(14,165,233,0.08);padding:2px 7px;border-radius:6px;border:1px solid rgba(14,165,233,0.25)" title="Click to email ' + esc(em) + '">✉️ ' + esc(em) + '</a>';
    }).join(' ');

    var isCustom = p.id && p.id.startsWith('custom-');
    var delBtn = isCustom ? '<button class="btn btn-danger btn-sm" style="font-size:9px" onclick="deleteCustomPortVTMS(\'' + p.id + '\')">Delete</button>' : '';

    return '<div class="data-card" style="padding:16px;border-top:3px solid var(--accent);display:flex;flex-direction:column;justify-content:space-between">'
      + '<div>'
        + '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:6px">'
          + '<div>'
            + '<div style="font-size:14px;font-weight:800;color:var(--t1)">⚓ ' + esc(p.name) + '</div>'
            + '<div style="font-size:10px;color:var(--t3);font-weight:600;margin-top:1px">' + esc(p.authority) + ' · <span style="color:var(--accent)">' + esc(p.state) + '</span></div>'
          + '</div>'
          + '<span class="chip chip-ok" style="font-size:9px;font-weight:700">24/7 VTS ACTIVE</span>'
        + '</div>'

        // VHF & Hotline Strip
        + '<div style="background:var(--bg2);border:1px solid var(--b2);border-radius:8px;padding:8px 10px;margin:10px 0">'
          + '<div style="font-size:10px;color:var(--t2)"><strong>📡 VHF Channels:</strong> <span style="font-family:var(--fm);color:var(--accent);font-weight:700">' + esc(p.vhf) + '</span></div>'
          + '<div style="font-size:10px;color:var(--t2);margin-top:4px"><strong>🚨 Emergency Hotline:</strong> <a href="tel:' + esc(p.hotline.replace(/[^0-9+]/g,'')) + '" style="font-family:var(--fm);color:var(--err);font-weight:800;text-decoration:none">' + esc(p.hotline) + '</a> ' + (p.phone ? '· ' + esc(p.phone) : '') + '</div>'
        + '</div>'

        // Multi-Email Section
        + '<div style="margin-bottom:10px">'
          + '<div style="font-size:10px;font-weight:700;color:var(--t2);margin-bottom:4px">📧 Official Dispatch &amp; Intimation Emails:</div>'
          + '<div style="display:flex;flex-wrap:wrap;gap:4px">' + (emailChips || '<span style="color:var(--t3);font-size:10px">No emails registered</span>') + '</div>'
        + '</div>'

        // Officers & Coordinates
        + '<div style="font-size:10px;color:var(--t2);margin-bottom:4px"><strong>👤 Port Officers:</strong> ' + esc(p.officer || 'Harbour Master Desk') + (p.officerPhone ? ' (<a href="tel:'+esc(p.officerPhone.replace(/[^0-9+]/g,''))+'" style="color:var(--accent)">'+esc(p.officerPhone)+'</a>)' : '') + '</div>'
        + (p.pbg ? '<div style="font-size:9.5px;color:var(--t3);margin-bottom:4px"><strong>📍 PBG Coordinates:</strong> <span style="font-family:var(--fm)">' + esc(p.pbg) + '</span> · <strong>Max Draft:</strong> ' + esc(p.draft || 'N/A') + '</div>' : '')
        + (p.notes ? '<div style="font-size:9.5px;color:var(--t3);background:rgba(245,158,11,0.06);border-left:2px solid var(--warn);padding:4px 8px;margin-top:6px">📝 ' + esc(p.notes) + '</div>' : '')
      + '</div>'

      // Actions Footer
      + '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;padding-top:10px;border-top:1px solid var(--b1)">'
        + '<a href="mailto:' + (emailList[0]||'') + '?subject=VTMS%20Pre-Arrival%20Intimation%20-%20TugWatch" class="btn btn-outline btn-sm" style="font-size:10px;font-weight:700">✉️ Compose Intimation</a>'
        + '<div style="display:flex;gap:4px">'
          + '<button class="btn btn-primary btn-sm" style="font-size:10px;font-weight:700;padding:3px 9px" onclick="openEditPortVTMSModal(\'' + p.id + '\')">✏️ Edit Details</button>'
          + delBtn
        + '</div>'
      + '</div>'
    + '</div>';
  }).join('');
}

function openEditPortVTMSModal(portId) {
  var list = getVTMSDirectory();
  var p = list.find(function(x){ return x.id === portId; });
  if (!p) { toast('Port station not found', 'var(--err)'); return; }

  if ($('ep-port-id')) $('ep-port-id').value = p.id;
  if ($('ep-port-name')) $('ep-port-name').value = p.name || '';
  if ($('ep-port-state')) $('ep-port-state').value = p.state || '';
  if ($('ep-port-authority')) $('ep-port-authority').value = p.authority || '';
  if ($('ep-port-vhf')) $('ep-port-vhf').value = p.vhf || '';
  var emails = Array.isArray(p.emails) ? p.emails.join(', ') : (p.emails || '');
  if ($('ep-port-emails')) $('ep-port-emails').value = emails;
  if ($('ep-port-hotline')) $('ep-port-hotline').value = p.hotline || '';
  if ($('ep-port-phone')) $('ep-port-phone').value = p.phone || '';
  if ($('ep-port-officer')) $('ep-port-officer').value = p.officer || '';
  if ($('ep-port-officer-phone')) $('ep-port-officer-phone').value = p.officerPhone || '';
  if ($('ep-port-pbg')) $('ep-port-pbg').value = p.pbg || '';
  if ($('ep-port-draft')) $('ep-port-draft').value = p.draft || '';
  if ($('ep-port-notes')) $('ep-port-notes').value = p.notes || '';

  _doOpenModal('m-edit-port-vtms');
}

function savePortVTMSEdit() {
  var id = val('ep-port-id');
  var name = val('ep-port-name').trim();
  if (!name) { uiAlert('Port name is required'); return; }

  var emailsRaw = val('ep-port-emails');
  var emailList = emailsRaw ? emailsRaw.split(/[,;]/).map(function(s){ return s.trim(); }).filter(Boolean) : [];

  var list = getVTMSDirectory();
  var p = list.find(function(x){ return x.id === id; });
  if (!p) {
    p = { id: id || ('custom-' + uid()) };
    list.push(p);
  }

  p.name = name;
  p.state = val('ep-port-state').trim() || 'Coastal India';
  p.authority = val('ep-port-authority').trim();
  p.vhf = val('ep-port-vhf').trim() || 'Ch 16 / Ch 12';
  p.emails = emailList;
  p.hotline = val('ep-port-hotline').trim();
  p.phone = val('ep-port-phone').trim();
  p.officer = val('ep-port-officer').trim();
  p.officerPhone = val('ep-port-officer-phone').trim();
  p.pbg = val('ep-port-pbg').trim();
  p.draft = val('ep-port-draft').trim();
  p.notes = val('ep-port-notes').trim();

  DB.vtmsDirectory = list;
  saveDB();
  closeModal('m-edit-port-vtms');
  renderVTMSDirectory();
  toast('Port & VTMS station details updated ✓', 'var(--ok)');
  audit('Updated VTMS Port Directory: ' + name, 'var(--ok)');
}

function addCustomPortVTMS() {
  var name = val('np-port-name').trim();
  if (!name) { uiAlert('Port Name is required'); return; }

  var emailsRaw = val('np-port-emails');
  var emailList = emailsRaw ? emailsRaw.split(/[,;]/).map(function(s){ return s.trim(); }).filter(Boolean) : [];

  var newStation = {
    id: 'custom-' + uid(),
    name: name,
    state: val('np-port-state').trim() || 'Coastal',
    authority: val('np-port-authority').trim(),
    vhf: val('np-port-vhf').trim() || 'Ch 16',
    emails: emailList,
    hotline: val('np-port-hotline').trim(),
    phone: val('np-port-phone').trim(),
    officer: val('np-port-officer').trim(),
    officerPhone: val('np-port-officer-phone').trim(),
    pbg: val('np-port-pbg').trim(),
    draft: val('np-port-draft').trim(),
    notes: val('np-port-notes').trim()
  };

  DB.vtmsDirectory = getVTMSDirectory();
  DB.vtmsDirectory.unshift(newStation);
  saveDB();
  closeModal('m-add-port-vtms');
  renderVTMSDirectory();
  toast('New Port station "' + name + '" added to VTMS directory ✓', 'var(--ok)');
  audit('Added custom VTMS Station: ' + name, 'var(--accent)');
  clearFields(['np-port-name','np-port-state','np-port-authority','np-port-vhf','np-port-emails','np-port-hotline','np-port-phone','np-port-officer','np-port-officer-phone','np-port-pbg','np-port-draft','np-port-notes']);
}

function deleteCustomPortVTMS(portId) {
  if (!confirm('Remove this custom port station from directory?')) return;
  DB.vtmsDirectory = getVTMSDirectory().filter(function(x){ return x.id !== portId; });
  saveDB();
  renderVTMSDirectory();
  toast('Port station removed');
}

function exportVTMSDirectoryCSV() {
  var list = getVTMSDirectory();
  var csv = 'Port Name,Region/State,Port Authority,VHF Channels,Email Contacts,Emergency Hotline,Secondary Phone,Port Officers,PBG Coordinates,Draft Limits,Notes\n';
  list.forEach(function(p){
    csv += [
      '"' + (p.name||'') + '"',
      '"' + (p.state||'') + '"',
      '"' + (p.authority||'') + '"',
      '"' + (p.vhf||'') + '"',
      '"' + ((p.emails||[]).join('; ')) + '"',
      '"' + (p.hotline||'') + '"',
      '"' + (p.phone||'') + '"',
      '"' + (p.officer||'') + (p.officerPhone ? ' ('+p.officerPhone+')' : '') + '"',
      '"' + (p.pbg||'') + '"',
      '"' + (p.draft||'') + '"',
      '"' + (p.notes||'') + '"'
    ].join(',') + '\n';
  });

  var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = 'TugWatch_VTMS_Port_Directory_' + new Date().toISOString().split('T')[0] + '.csv';
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
  toast('VTMS Port Directory exported as CSV ✓', 'var(--ok)');
}

function renderVTMS() {
  renderVTMSDirectory();
  renderVTMSLog();
}

function renderVTMSLog() {
  var el = document.getElementById('vtms-content'); if (!el) return;
  var vf = document.getElementById('vtms-vessel-filter');
  if (vf && vf.options.length <= 1) { (DB.vessels||[]).forEach(function(v){ var o=document.createElement('option');o.value=v.id;o.textContent=v.name;vf.appendChild(o); }); }
  var fil = vf ? vf.value : '';
  var entries = (DB.vtmsLog||[]).filter(function(e){ return !fil || e.vessel === fil; });
  var nb = document.getElementById('nb-vtms');
  if (nb) nb.textContent = (DB.vtmsLog||[]).length;
  var tabLogCount = document.getElementById('vtms-log-count');
  if (tabLogCount) tabLogCount.textContent = (DB.vtmsLog||[]).length;
  if (!entries.length) { el.innerHTML='<div class="empty" style="padding:28px">No port entry / VTMS records logged yet. Click "Log Port Entry / Exit" to record a vessel movement.</div>'; return; }
  var typeColors = { entry:'chip-ok', exit:'chip-warn', vtms:'chip-accent', anchorage:'chip-info', pilotage:'chip-muted' };
  var statusColors = { Sent:'chip-accent', Acknowledged:'chip-warn', Approved:'chip-ok', Cleared:'chip-ok', Pending:'chip-err' };
  el.innerHTML = '<div class="data-card"><table><thead><tr><th>Date</th><th>Vessel</th><th>Type</th><th>Port</th><th>Berth</th><th>Agent</th><th>Ack Ref</th><th>Status</th><th>By</th></tr></thead><tbody>' +
    entries.slice().reverse().map(function(e) {
      return '<tr><td style="font-family:var(--fm);font-size:10px">'+e.date+(e.time?' '+e.time:'')+'</td><td><strong>'+vname(e.vessel)+'</strong></td><td><span class="chip '+(typeColors[e.type]||'chip-muted')+'" style="font-size:9px">'+e.type+'</span></td><td>'+e.port+'</td><td style="font-size:10px">'+e.berth+'</td><td style="font-size:10px">'+e.agent+'</td><td style="font-family:var(--fm);font-size:10px">'+e.ack+'</td><td><span class="chip '+(statusColors[e.status]||'chip-muted')+'" style="font-size:9px">'+e.status+'</span></td><td style="font-size:9px;color:var(--t3)">'+e._by+'</td></tr>';
    }).join('') + '</tbody></table></div>';
}


function saveVTMSEntry() {
  var vessel = val('vtms-vessel'); if (!vessel) { uiAlert('Select vessel'); return; }
  var date   = val('vtms-date');   if (!date)   { uiAlert('Enter date');   return; }
  var port   = val('vtms-port').trim(); if (!port) { uiAlert('Enter port/location'); return; }
  DB.vtmsLog = DB.vtmsLog || [];
  DB.vtmsLog.push(meta({ id:uid(), vessel, date, time:val('vtms-time'), type:val('vtms-type'),
    port, berth:val('vtms-berth'), agent:val('vtms-agent'), pilot:val('vtms-pilot'),
    authority:val('vtms-authority'), purpose:val('vtms-purpose'), sentby:val('vtms-sentby'),
    ack:val('vtms-ack'), status:val('vtms-status'), rem:val('vtms-rem') }));
  saveDB(); closeModal('m-vtms-entry'); renderVTMS();
  audit('VTMS/Port entry: '+port+' ('+val('vtms-type')+') — '+vname(vessel), 'var(--ok)');
  toast('Port entry logged');
  clearFields(['vtms-berth','vtms-agent','vtms-pilot','vtms-authority','vtms-purpose','vtms-sentby','vtms-ack','vtms-rem']);
}


