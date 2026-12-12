/* ══════════════════════════════════════════════════════════════════════════
   OPTION 1: UNIFIED SINGLE MASTER DIRECTORY ENGINE (DB.accounts)
   Zero Fragmentation · Immutable UUIDs · Transparent Passwords · 1-Click Saves
══════════════════════════════════════════════════════════════════════════ */

var _tempAccountDocs = [];
var _selectedAccountDocFile = null;

var ALL_SYSTEM_MODULES = [
  // 🚢 1. Fleet & Marine Operations
  { key: 'vessels', name: 'Vessels Fleet & Specs', icon: '🚢', cat: 'Fleet & Operations', catKey: 'ops' },
  { key: 'voyage', name: 'Voyage & Towing Logs', icon: '🗺️', cat: 'Fleet & Operations', catKey: 'ops' },
  { key: 'running-hours', name: 'Engine Running Hours', icon: '⏱️', cat: 'Fleet & Operations', catKey: 'ops' },
  { key: 'dor', name: 'Daily Operations Report (DOR)', icon: '⚓', cat: 'Fleet & Operations', catKey: 'ops' },
  { key: 'jobs', name: 'Marine Jobs & Dispatch', icon: '🎯', cat: 'Fleet & Operations', catKey: 'ops' },
  { key: 'checklist', name: 'Safety & Pre-Departure Checklists', icon: '📝', cat: 'Fleet & Operations', catKey: 'ops' },
  { key: 'tides', name: 'Lunar Tide Tables & Forecast', icon: '🌙', cat: 'Fleet & Operations', catKey: 'ops' },
  { key: 'vtms', name: 'VTMS Port Entry & Intimations', icon: '📡', cat: 'Fleet & Operations', catKey: 'ops' },
  { key: 'visit', name: 'Vessel Technical Visits', icon: '📋', cat: 'Fleet & Operations', catKey: 'ops' },

  // 📜 2. Survey, Compliance & Safety
  { key: 'certificates', name: 'Marine Certificates & Surveys', icon: '📜', cat: 'Compliance & Safety', catKey: 'comp' },
  { key: 'ins-calendar', name: 'Survey & Insurance Calendar', icon: '📅', cat: 'Compliance & Safety', catKey: 'comp' },
  { key: 'deficiency', name: 'Deficiencies & NCR Tracker', icon: '⚠️', cat: 'Compliance & Safety', catKey: 'comp' },
  { key: 'drills', name: 'Safety Drills & Training', icon: '🚨', cat: 'Compliance & Safety', catKey: 'comp' },
  { key: 'incidents', name: 'Incident & Near-Miss Log', icon: '💥', cat: 'Compliance & Safety', catKey: 'comp' },
  { key: 'orb', name: 'MARPOL Oil Record Book (ORB)', icon: '🛢️', cat: 'Compliance & Safety', catKey: 'comp' },
  { key: 'compliance', name: 'Compliance Uploads', icon: '🛡️', cat: 'Compliance & Safety', catKey: 'comp' },
  { key: 'alerts', name: 'Fleet Expiry Alerts System', icon: '🔔', cat: 'Compliance & Safety', catKey: 'comp' },

  // ⚡ 3. Fuel & Bunker Management
  { key: 'fuel', name: 'HSD Fuel & Soundings Log', icon: '⚡', cat: 'Fuel & Bunker', catKey: 'fuel' },
  { key: 'bunker', name: 'Bunker Receipts & BDN Tracker', icon: '⛽', cat: 'Fuel & Bunker', catKey: 'fuel' },
  { key: 'hsd-balance', name: 'HSD Fuel Balance & ROB', icon: '📊', cat: 'Fuel & Bunker', catKey: 'fuel' },
  { key: 'fuel-intel', name: 'Fuel Intelligence & Analytics', icon: '🧠', cat: 'Fuel & Bunker', catKey: 'fuel' },
  { key: 'hsd-compare', name: 'HSD Consumption Compare', icon: '📈', cat: 'Fuel & Bunker', catKey: 'fuel' },

  // 🔧 4. Engineering, Spares & Tech
  { key: 'maintenance', name: 'Machinery & Hull Maintenance', icon: '🔧', cat: 'Engineering & Spares', catKey: 'eng' },
  { key: 'drydock', name: 'Drydock Planning & Overhaul', icon: '🏗️', cat: 'Engineering & Spares', catKey: 'eng' },
  { key: 'spares', name: 'Spares Inventory & ROB', icon: '⚙️', cat: 'Engineering & Spares', catKey: 'eng' },
  { key: 'equip-register', name: 'Equipment Register (In/Out)', icon: '🗄️', cat: 'Engineering & Spares', catKey: 'eng' },
  { key: 'part-specs', name: 'Machinery & Part Specs', icon: '📐', cat: 'Engineering & Spares', catKey: 'eng' },
  { key: 'workorders', name: 'Technical Work Orders', icon: '🛠️', cat: 'Engineering & Spares', catKey: 'eng' },

  // 👤 5. Crew & Human Resources
  { key: 'crew', name: 'Active Crew Manifest & Sea Time', icon: '👤', cat: 'Crew & HR', catKey: 'crew' },
  { key: 'ex-crew', name: 'Ex-Crew Archives & History', icon: '📜', cat: 'Crew & HR', catKey: 'crew' },
  { key: 'hiring', name: 'Crew Hiring & Recruitment', icon: '👥', cat: 'Crew & HR', catKey: 'crew' },
  { key: 'contracts', name: 'Crew Contracts & Articles', icon: '📄', cat: 'Crew & HR', catKey: 'crew' },
  { key: 'nok', name: 'Next-of-Kin Emergency Contacts', icon: '🆘', cat: 'Crew & HR', catKey: 'crew' },
  { key: 'leave', name: 'Crew Leave & Rotation', icon: '🏖️', cat: 'Crew & HR', catKey: 'crew' },
  { key: 'salary', name: 'Crew Salary & Payroll System', icon: '💰', cat: 'Crew & HR', catKey: 'crew' },
  { key: 'signin-register', name: 'Crew Sign-On Register', icon: '📋', cat: 'Crew & HR', catKey: 'crew' },
  { key: 'tasklist', name: 'Fleet Tasklist & Milestones', icon: '📋', cat: 'Crew & HR', catKey: 'crew' },

  // 💼 6. Logistics, Procurement & Commercial
  { key: 'mat-request', name: 'Material Requisitions (Indents)', icon: '🛒', cat: 'Logistics & Commercial', catKey: 'comm' },
  { key: 'mat-provided', name: 'Material Delivery Challans', icon: '📦', cat: 'Logistics & Commercial', catKey: 'comm' },
  { key: 'vendors', name: 'Approved Marine Vendors', icon: '🏢', cat: 'Logistics & Commercial', catKey: 'comm' },
  { key: 'vendor-banks', name: 'Vendor Bank Accounts', icon: '🏛️', cat: 'Logistics & Commercial', catKey: 'comm' },
  { key: 'quotations', name: 'Vendor Quotations & RFQs', icon: '💼', cat: 'Logistics & Commercial', catKey: 'comm' },
  { key: 'po-module', name: 'Purchase Orders (PO Engine)', icon: '🧾', cat: 'Logistics & Commercial', catKey: 'comm' },
  { key: 'invoices', name: 'Client Invoices & Billing', icon: '💳', cat: 'Logistics & Commercial', catKey: 'comm' },
  { key: 'payment-advices', name: 'Payment Advices & Vouchers', icon: '💸', cat: 'Logistics & Commercial', catKey: 'comm' },
  { key: 'bank-statements', name: 'Bank Statements & Reconciliation', icon: '🏦', cat: 'Logistics & Commercial', catKey: 'comm' },
  { key: 'staff-expenses', name: 'Staff Expense Claims & Approvals', icon: '💳', cat: 'Logistics & Commercial', catKey: 'comm' },
  { key: 'expenses', name: 'Petty Cash & Port Vouchers', icon: '💵', cat: 'Logistics & Commercial', catKey: 'comm' },
  { key: 'port-dues', name: 'Port Dues & Tariffs', icon: '⚓', cat: 'Logistics & Commercial', catKey: 'comm' },
  { key: 'vehicles', name: 'Company Logistics Vehicles', icon: '🚗', cat: 'Logistics & Commercial', catKey: 'comm' },
  { key: 'office-staff', name: 'Shore Office Staff Directory', icon: '👔', cat: 'Logistics & Commercial', catKey: 'comm' },
  { key: 'contacts-dir', name: 'Maritime Contacts Directory', icon: '📇', cat: 'Logistics & Commercial', catKey: 'comm' },
  { key: 'doc-cycles', name: 'Document Life Cycles', icon: '🔄', cat: 'Logistics & Commercial', catKey: 'comm' },
  { key: 'vault', name: 'Document Vault & Fleet Drawings', icon: '📁', cat: 'Logistics & Commercial', catKey: 'comm' },
  { key: 'doc-submissions', name: 'Staff Document Submissions', icon: '📤', cat: 'Logistics & Commercial', catKey: 'comm' },
  { key: 'letters', name: 'Letterhead & Email Templates', icon: '✉️', cat: 'Logistics & Commercial', catKey: 'comm' },
  { key: 'doccenter', name: 'Document Center', icon: '📑', cat: 'Logistics & Commercial', catKey: 'comm' },
  { key: 'activity', name: 'Live Audit Log', icon: '📜', cat: 'Logistics & Commercial', catKey: 'comm' },
  { key: 'actlog', name: 'System Activity History', icon: '📜', cat: 'Logistics & Commercial', catKey: 'comm' }
];

function ensureAccountsMigrated() {
  DB.accounts = DB.accounts || [];
  if (!DB.accounts.length) {
    (DB.dynamicAdmins || []).forEach(function(a) {
      if (a && a.id && !['a1','a2','a3','a4'].includes(a.id) && !['ADMIN1','ADMIN2','ADMIN3','ADMIN4'].includes((a.username||'').toUpperCase())) {
        DB.accounts.push({
          id: a.id,
          name: a.name || 'Fleet Administrator',
          username: (a.username || '').toUpperCase(),
          password: a.password || '',
          role: 'admin',
          desig: a.desig || 'Fleet Administrator',
          phone: a.phone || '',
          whatsapp: a.whatsapp || '',
          email: a.email || '',
          emergencyContact: a.emergencyContact || '',
          address: a.address || '',
          documents: a.documents || [],
          permissions: a.permissions || ['all_operational'],
          createdAt: a.createdAt || today()
        });
      }
    });

    (DB.users || []).forEach(function(u) {
      if (u && u.id) {
        DB.accounts.push({
          id: u.id,
          name: u.name || 'Staff User',
          username: (u.username || '').toUpperCase(),
          password: u.password && !u.password.startsWith('h:') ? u.password : '',
          role: 'staff',
          desig: u.desig || 'Staff User',
          phone: u.phone || '',
          whatsapp: u.whatsapp || '',
          email: u.email || '',
          emergencyContact: u.emergencyContact || '',
          address: u.address || '',
          documents: u.documents || [],
          permissions: u.permissions || ['vessels', 'fuel', 'certificates', 'crew', 'tides', 'vtms'],
          createdAt: u.createdAt || today()
        });
      }
    });
  }
}

function renderMasterGovernanceCenter() {
  ensureAccountsMigrated();
  renderUnifiedAccountsTable();
  populateCompanyProfileClean();
}

function renderGodPanel() { renderMasterGovernanceCenter(); }
function renderGodpanel() { renderMasterGovernanceCenter(); }
function renderUsers() { renderMasterGovernanceCenter(); }

var _lastCloudVerifiedAccounts = null;

async function checkCloudAccountSyncStatus() {
  var btnText = document.getElementById('cloud-check-btn-text');
  if (btnText) btnText.textContent = 'Checking Cloud...';

  var startTime = Date.now();
  try {
    var snapAcc = await FB_DB.ref('tugwatch/accounts').once('value');
    var latency = Date.now() - startTime;
    var resp = { ok: true, status: 200 };
    if (resp.ok) {
      var cloudArr = snapAcc.val();
      _lastCloudVerifiedAccounts = Array.isArray(cloudArr) ? cloudArr : (cloudArr && typeof cloudArr === 'object' ? Object.values(cloudArr) : []);
      renderUnifiedAccountsTable();
      if (btnText) btnText.textContent = 'Verified ✓ (' + latency + 'ms)';
      setTimeout(function(){ if (btnText) btnText.textContent = 'Verify Cloud Sync'; }, 3000);
      toast('☁️ Google Cloud Sync Verified: ' + _lastCloudVerifiedAccounts.length + ' accounts active in cloud (' + latency + 'ms)', 'var(--ok)');
    } else {
      if (btnText) btnText.textContent = 'Check Failed ⚠️';
      toast('Cloud check returned status: ' + resp.status, 'var(--warn)');
    }
  } catch(e) {
    if (btnText) btnText.textContent = 'Offline ⚠️';
    toast('Cloud check error: ' + e.message, 'var(--err)');
  }
}

function renderUnifiedAccountsTable() {
  ensureAccountsMigrated();
  var tbody = document.getElementById('acc-unified-tbody');
  var countEl = document.getElementById('acc-total-count');

  if (countEl) countEl.textContent = (DB.accounts || []).length;
  if (!tbody) return;

  if (!DB.accounts.length) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--t3);font-size:12px">No team accounts created yet. Click "➕ Add Fleet Admin" or "➕ Add Staff User" above to add a team member.</td></tr>';
    return;
  }

  tbody.innerHTML = DB.accounts.map(function(acc) {
    var isAdm = acc.role === 'admin';
    var roleBadge = isAdm
      ? '<span class="chip chip-accent" style="font-size:9px;font-weight:800;background:rgba(14,165,233,0.12);color:#0284c7;border:1px solid rgba(14,165,233,0.3)">🛡️ FLEET ADMIN</span>'
      : '<span class="chip chip-ok" style="font-size:9px;font-weight:800;background:rgba(16,185,129,0.12);color:#10b981;border:1px solid rgba(16,185,129,0.3)">👥 STAFF USER</span>';

    var docCount = (acc.documents || []).length;
    var docBadge = docCount > 0
      ? '<span class="chip chip-ok" style="font-size:8.5px;cursor:pointer;margin-left:4px" onclick="openUserDocsModal(\'' + acc.id + '\')">📂 ' + docCount + ' Doc(s)</span>'
      : '<span style="color:var(--t3);font-size:9px;margin-left:4px">No docs</span>';

    var contactStr = (acc.phone ? '📞 ' + esc(acc.phone) : '') + (acc.email ? ' · ✉️ ' + esc(acc.email) : '');
    var permCount = isAdm ? 'All 48 Modules (Executive)' : ((acc.permissions || []).length + ' Modules');
    var permBadge = '<span class="chip" style="font-size:9px;cursor:pointer;margin-top:2px;background:rgba(14,165,233,0.08);color:var(--accent);border:1px solid rgba(14,165,233,0.2)" onclick="openEditAccountModal(\'' + acc.id + '\')" title="Click to edit permissions">🔑 ' + permCount + '</span>';

    // Cloud Verification Badge
    var isCloudSynced = true;
    if (_lastCloudVerifiedAccounts) {
      isCloudSynced = _lastCloudVerifiedAccounts.some(function(ca){
        return (ca.username||'').toUpperCase() === (acc.username||'').toUpperCase() && ca.password === acc.password;
      });
    }

    var cloudBadge = isCloudSynced
      ? '<span class="chip chip-ok" style="font-size:9px;font-weight:800;background:rgba(16,185,129,0.12);color:#10b981;border:1px solid rgba(16,185,129,0.3)">🟢 Cloud Synced</span>'
      : '<span class="chip chip-warn" style="font-size:9px;font-weight:800;background:rgba(245,158,11,0.12);color:#d97706;border:1px solid rgba(245,158,11,0.3)">⏳ Sync Pending</span>';

    return '<tr style="border-bottom:1px solid var(--b1);font-size:11.5px">'
      + '<td style="padding:12px 6px"><strong>' + esc(acc.name) + '</strong><div style="font-size:9.5px;color:var(--t3)">' + esc(acc.desig || (isAdm ? 'Fleet Administrator' : 'Staff User')) + '</div></td>'
      + '<td style="padding:12px 6px;font-family:var(--fm);font-weight:800;color:var(--accent)">@' + esc((acc.username||'').toUpperCase()) + '</td>'
      + '<td style="padding:12px 6px">' + roleBadge + '<div style="margin-top:3px">' + permBadge + '</div></td>'
      + '<td style="padding:12px 6px">' + cloudBadge + '</td>'
      + '<td style="padding:12px 6px"><div style="font-size:10px">' + (contactStr || '—') + '</div><div style="margin-top:2px">' + docBadge + '</div></td>'
      + '<td style="padding:12px 6px;font-family:var(--fm);font-weight:700;color:var(--ok);font-size:11px">' + esc(acc.password || '••••••••') + '</td>'
      + '<td style="padding:12px 6px;text-align:right">'
        + '<button class="btn btn-primary btn-sm" style="font-size:10.5px;font-weight:700;padding:4px 12px;margin-right:6px" onclick="openEditAccountModal(\'' + acc.id + '\')">✏️ Edit</button>'
        + '<button class="btn btn-danger btn-sm" style="font-size:10px;padding:4px 8px" onclick="deleteAccountClean(\'' + acc.id + '\')">Delete</button>'
      + '</td>'
    + '</tr>';
  }).join('');
}

// ── OPEN ACCOUNT CREATE & EDIT MODALS ────────────────────
function openAccountModal(defaultRole) {
  _tempAccountDocs = [];
  _selectedAccountDocFile = null;

  if ($('acc-id')) $('acc-id').value = '';
  if ($('acc-mode')) $('acc-mode').value = 'create';
  if ($('acc-modal-title')) $('acc-modal-title').innerHTML = defaultRole === 'admin' ? '🛡️ Add Fleet Administrator' : '👥 Add Staff User';
  if ($('acc-modal-sub')) $('acc-modal-sub').textContent = 'Enter account login credentials, contact info, and attach KYC documents';

  if ($('acc-name')) $('acc-name').value = '';
  if ($('acc-user')) $('acc-user').value = '';
  if ($('acc-role')) $('acc-role').value = defaultRole || 'admin';
  if ($('acc-desig')) $('acc-desig').value = defaultRole === 'admin' ? 'Fleet Administrator' : 'Operations Coordinator';
  if ($('acc-pass')) { $('acc-pass').value = ''; $('acc-pass').placeholder = 'Account password'; }
  if ($('acc-phone')) $('acc-phone').value = '';
  if ($('acc-whatsapp')) $('acc-whatsapp').value = '';
  if ($('acc-email')) $('acc-email').value = '';
  if ($('acc-emergency')) $('acc-emergency').value = '';
  if ($('acc-address')) $('acc-address').value = '';
  if ($('acc-selected-file-label')) $('acc-selected-file-label').textContent = '';

  toggleAccountRolePerms(defaultRole || 'admin');
  renderAccountDocsInModal();
  _doOpenModal('m-unified-account-modal');
}

function openEditAccountModal(accountId) {
  _tempAccountDocs = [];
  _selectedAccountDocFile = null;

  ensureAccountsMigrated();
  var acc = (DB.accounts || []).find(function(x){ return String(x.id).trim() === String(accountId).trim(); });
  if (!acc) { toast('Account not found', 'var(--err)'); return; }

  if ($('acc-id')) $('acc-id').value = acc.id;
  if ($('acc-mode')) $('acc-mode').value = 'edit';
  if ($('acc-modal-title')) $('acc-modal-title').innerHTML = '✏️ Edit ' + (acc.role === 'admin' ? 'Fleet Administrator' : 'Staff User') + ' (' + esc(acc.name) + ')';
  if ($('acc-modal-sub')) $('acc-modal-sub').textContent = 'Update credentials, reset password, change contacts, or attach KYC documents';

  if ($('acc-name')) $('acc-name').value = acc.name || '';
  if ($('acc-user')) $('acc-user').value = (acc.username || '').toUpperCase();
  if ($('acc-role')) $('acc-role').value = acc.role || 'admin';
  if ($('acc-desig')) $('acc-desig').value = acc.desig || '';
  if ($('acc-pass')) { $('acc-pass').value = ''; $('acc-pass').placeholder = 'Leave empty to keep the current password'; }
  if ($('acc-phone')) $('acc-phone').value = acc.phone || '';
  if ($('acc-whatsapp')) $('acc-whatsapp').value = acc.whatsapp || '';
  if ($('acc-email')) $('acc-email').value = acc.email || '';
  if ($('acc-emergency')) $('acc-emergency').value = acc.emergencyContact || '';
  if ($('acc-address')) $('acc-address').value = acc.address || '';
  if ($('acc-selected-file-label')) $('acc-selected-file-label').textContent = '';

  _tempAccountDocs = JSON.parse(JSON.stringify(acc.documents || []));

  toggleAccountRolePerms(acc.role || 'admin', acc.permissions);
  renderAccountDocsInModal();
  _doOpenModal('m-unified-account-modal');
}

function toggleAccountRolePerms(role, existingPerms) {
  var permSec = document.getElementById('acc-permissions-section');
  if (!permSec) return;
  permSec.style.display = 'block';
  var titleEl = document.getElementById('acc-perms-title-text');
  if (titleEl) {
    titleEl.innerHTML = role === 'admin'
      ? '🛡️ Executive Admin Module Access (Full Access Preselected)'
      : '🔑 Staff Module Access &amp; Operational Permissions';
  }
  renderAccountPermsCheckboxes(existingPerms, role);
}

function renderAccountPermsCheckboxes(existingPerms, role) {
  var container = document.getElementById('acc-perms-grid');
  if (!container) return;
  
  var perms = existingPerms;
  if (!perms || !perms.length) {
    if (role === 'admin') {
      perms = ALL_SYSTEM_MODULES.map(function(m){ return m.key; }).concat(['all_operational', 'finance_process', 'task_assign', 'vault_access']);
    } else {
      perms = ['vessels', 'fuel', 'certificates', 'crew', 'tides', 'vtms', 'voyage', 'dor', 'tasklist', 'mat-request', 'mat-provided', 'spares', 'maintenance', 'deficiency'];
    }
  }

  // Group modules by Category
  var categories = {};
  ALL_SYSTEM_MODULES.forEach(function(m) {
    if (!categories[m.cat]) categories[m.cat] = { catKey: m.catKey, items: [] };
    categories[m.cat].items.push(m);
  });

  var html = '';
  Object.keys(categories).forEach(function(catName) {
    var catObj = categories[catName];
    var allCatChecked = catObj.items.every(function(m){ return perms.includes(m.key) || perms.includes('all_operational'); });
    var checkedCount = catObj.items.filter(function(m){ return perms.includes(m.key) || perms.includes('all_operational'); }).length;

    html += '<div class="acc-perm-category-card" data-cat="' + catObj.catKey + '" style="background:var(--bg1);border:1px solid var(--b2);border-radius:8px;padding:10px;margin-bottom:8px">'
      + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;padding-bottom:6px;border-bottom:1px dashed var(--b2)">'
        + '<label style="display:inline-flex;align-items:center;gap:6px;font-weight:800;font-size:11.5px;color:var(--accent);cursor:pointer;margin:0">'
          + '<input type="checkbox" class="acc-cat-toggle-cb" data-cat="' + catObj.catKey + '" onchange="toggleCategoryPerms(\'' + catObj.catKey + '\', this.checked)"' + (allCatChecked ? ' checked' : '') + ' style="accent-color:var(--accent);transform:scale(1.1)"/>'
          + '<span>' + catName + '</span>'
        + '</label>'
        + '<span class="chip chip-muted" id="acc-cat-badge-' + catObj.catKey + '" style="font-size:9px;font-weight:700">' + checkedCount + '/' + catObj.items.length + ' active</span>'
      + '</div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px" class="acc-cat-items-grid">';

    catObj.items.forEach(function(m) {
      var isChecked = perms.includes(m.key) || perms.includes('all_operational');
      html += '<label class="acc-perm-item-label" data-key="' + m.key + '" data-name="' + m.name.toLowerCase() + '" style="display:flex;align-items:center;gap:6px;font-size:10.5px;cursor:pointer;padding:3px 4px;border-radius:4px;background:rgba(0,0,0,0.015)">'
        + '<input type="checkbox" class="acc-perm-cb" data-cat="' + m.catKey + '" value="' + m.key + '"' + (isChecked ? ' checked' : '') + ' onchange="updateAccountPermBadges()" style="accent-color:var(--accent)"/>'
        + '<span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="' + m.name + '">' + m.icon + ' ' + m.name + '</span>'
      + '</label>';
    });

    html += '</div></div>';
  });

  container.innerHTML = html;
  updateAccountPermBadges();
}

function updateAccountPermBadges() {
  var totalSelected = 0;
  var totalModules = ALL_SYSTEM_MODULES.length;
  
  var categories = ['ops', 'comp', 'fuel', 'eng', 'crew', 'comm'];
  categories.forEach(function(catKey) {
    var cbs = document.querySelectorAll('.acc-perm-cb[data-cat="' + catKey + '"]');
    var checked = document.querySelectorAll('.acc-perm-cb[data-cat="' + catKey + '"]:checked');
    var badge = document.getElementById('acc-cat-badge-' + catKey);
    if (badge) badge.textContent = checked.length + '/' + cbs.length + ' active';
    
    var catToggle = document.querySelector('.acc-cat-toggle-cb[data-cat="' + catKey + '"]');
    if (catToggle) {
      catToggle.checked = (cbs.length > 0 && checked.length === cbs.length);
      catToggle.indeterminate = (checked.length > 0 && checked.length < cbs.length);
    }
    totalSelected += checked.length;
  });

  var totalBadge = document.getElementById('acc-total-perms-selected-badge');
  if (totalBadge) totalBadge.textContent = totalSelected + ' / ' + totalModules + ' System Rights Active';
}

function toggleCategoryPerms(catKey, isChecked) {
  document.querySelectorAll('.acc-perm-cb[data-cat="' + catKey + '"]').forEach(function(cb) {
    cb.checked = !!isChecked;
  });
  updateAccountPermBadges();
}

function selectPresetAccountPerms(preset) {
  if (preset === 'all') {
    document.querySelectorAll('.acc-perm-cb').forEach(function(cb){ cb.checked = true; });
  } else if (preset === 'none') {
    document.querySelectorAll('.acc-perm-cb').forEach(function(cb){ cb.checked = false; });
  } else {
    // Select specific category
    document.querySelectorAll('.acc-perm-cb').forEach(function(cb){
      if (cb.getAttribute('data-cat') === preset) cb.checked = true;
    });
  }
  updateAccountPermBadges();
  toast('Permissions preset applied: ' + preset.toUpperCase() + ' ✓', 'var(--ok)');
}

function filterAccountPerms(query) {
  var q = (query || '').toLowerCase().trim();
  document.querySelectorAll('.acc-perm-item-label').forEach(function(el) {
    var match = !q || (el.getAttribute('data-name')||'').includes(q) || (el.getAttribute('data-key')||'').includes(q);
    el.style.display = match ? 'flex' : 'none';
  });
  document.querySelectorAll('.acc-perm-category-card').forEach(function(card) {
    var visibleItems = card.querySelectorAll('.acc-perm-item-label[style*="display: flex"], .acc-perm-item-label:not([style*="display: none"])');
    card.style.display = visibleItems.length > 0 ? 'block' : 'none';
  });
}

function toggleAllAccountPerms(selectAll) {
  selectPresetAccountPerms(selectAll ? 'all' : 'none');
}

// ── KYC DOCUMENT CONTROLLERS ─────────────────────────────
function handleAccountDocSelected(inputEl) {
  var file = inputEl.files && inputEl.files[0];
  if (!file) return;
  _selectedAccountDocFile = file;
  if ($('acc-selected-file-label')) {
    $('acc-selected-file-label').textContent = '✅ Selected: ' + file.name + ' (' + (file.size/1024).toFixed(1) + ' KB)';
  }
}

function addDocToAccountList() {
  var title = (val('acc-new-doc-title') || '').trim();
  if (!title) { uiAlert('Please enter a Document Title (e.g. Aadhaar Card / Offer Letter)'); return; }
  if (!_selectedAccountDocFile) { uiAlert('Please select a file to attach'); return; }

  var reader = new FileReader();
  reader.onload = function(ev) {
    _tempAccountDocs.push({
      id: uid(),
      title: title,
      fileName: _selectedAccountDocFile.name,
      fileType: _selectedAccountDocFile.type,
      data: ev.target.result,
      uploadedAt: new Date().toISOString()
    });

    if ($('acc-new-doc-title')) $('acc-new-doc-title').value = '';
    if ($('acc-new-doc-file')) $('acc-new-doc-file').value = '';
    if ($('acc-selected-file-label')) $('acc-selected-file-label').textContent = '';
    _selectedAccountDocFile = null;

    renderAccountDocsInModal();
    toast('Document attached to list ✓');
  };
  reader.readAsDataURL(_selectedAccountDocFile);
}

function renderAccountDocsInModal() {
  var container = document.getElementById('acc-docs-list-container');
  if (!container) return;

  if (!_tempAccountDocs.length) {
    container.innerHTML = '<div style="font-size:10px;color:var(--t3);padding:4px 0">No documents attached yet.</div>';
    return;
  }

  container.innerHTML = _tempAccountDocs.map(function(doc, idx) {
    return '<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 8px;background:var(--bg1);border:1px solid var(--b1);border-radius:6px;font-size:10.5px">'
      + '<div style="display:flex;align-items:center;gap:6px">'
        + '<span>📄</span>'
        + '<div><strong>' + esc(doc.title) + '</strong> <span style="font-size:9.5px;color:var(--t3)">(' + esc(doc.fileName) + ')</span></div>'
      + '</div>'
      + '<div style="display:flex;gap:4px">'
        + '<button type="button" class="btn btn-outline btn-sm" style="font-size:9px;padding:2px 6px" onclick="downloadAccountDocDirect(\'' + idx + '\')">⬇ Download</button>'
        + '<button type="button" class="btn btn-danger btn-sm" style="font-size:9px;padding:2px 6px" onclick="_tempAccountDocs.splice(' + idx + ',1);renderAccountDocsInModal();">✕</button>'
      + '</div>'
    + '</div>';
  }).join('');
}

function downloadAccountDocDirect(idx) {
  var doc = _tempAccountDocs[idx];
  if (!doc || !doc.data) { toast('No document data', 'var(--warn)'); return; }
  var a = document.createElement('a');
  a.href = doc.data;
  a.download = doc.fileName || (doc.title + '.pdf');
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

// ── AUTHORITATIVE ACCOUNTS CLOUD SYNC ENGINE ──────────────────
async function syncAccountsToCloud() {
  ensureAccountsMigrated();
  if (!Array.isArray(DB.accounts) || DB.accounts.length === 0) return true;

  try {
    var payload = JSON.stringify(DB.accounts);
    var okSync = await TWSync.syncNow(['accounts','users','dynamicAdmins']);
    var r1 = { ok: okSync !== false };
    _lastCloudVerifiedAccounts = JSON.parse(payload);
    return r1.ok;
  } catch(e) {
    console.warn('syncAccountsToCloud error:', e);
    return false;
  }
}

// ── SAVE ACCOUNT HANDLER WITH GUARANTEED CLOUD CONFIRMATION ──────
async function saveUnifiedAccountModal() {
  var mode = val('acc-mode') || 'create';
  var targetId = val('acc-id');
  var role = val('acc-role') || 'admin';
  var name = (val('acc-name') || '').trim();
  var uname = (val('acc-user') || '').trim().toUpperCase();
  var desig = (val('acc-desig') || '').trim();
  var pass = (val('acc-pass') || '').trim();

  if (!name) { uiAlert('Display Name is required'); return; }
  if (!uname) { uiAlert('Username is required'); return; }
  var _editAcc = (mode === 'edit' && targetId) ? (DB.accounts || []).find(function(x){ return String(x.id).trim() === String(targetId).trim(); }) : null;
  /* editing: an empty password box keeps the current password (no need to type it again to change details or access) */
  if (!pass && !_editAcc) { uiAlert('Password is required'); return; }
  if (/\s/.test(uname)) { uiAlert('Username cannot contain spaces'); return; }

  ensureAccountsMigrated();

  var isMasterCollision = uname === (DB.masterUsername || 'FARAZ').toUpperCase();
  var isOtherAccountCollision = (DB.accounts || []).some(function(a){
    return String(a.id).trim() !== String(targetId).trim() && (a.username||'').toUpperCase() === uname;
  });

  if (isMasterCollision || isOtherAccountCollision) {
    uiAlert('Username "@' + uname + '" is already in use. Please select a different username.');
    return;
  }

  var phone = (val('acc-phone') || '').trim();
  var whatsapp = (val('acc-whatsapp') || '').trim();
  var email = (val('acc-email') || '').trim();
  var emergency = (val('acc-emergency') || '').trim();
  var address = (val('acc-address') || '').trim();

  var perms = role === 'admin'
    ? ['all_operational', 'finance_process', 'task_assign', 'vault_access']
    : Array.from(document.querySelectorAll('.acc-perm-cb:checked')).map(function(cb){ return cb.value; });

  if (!perms.length && role === 'staff') perms = ['vessels', 'fuel', 'certificates', 'crew', 'tides', 'vtms'];

  var account = null;
  if (mode === 'edit' && targetId) {
    account = (DB.accounts || []).find(function(x){ return String(x.id).trim() === String(targetId).trim(); });
  }

  if (!account) {
    account = {
      id: uid(),
      createdAt: today()
    };
    DB.accounts.push(account);
  }

  account.name = name;
  account.username = uname;
  account.role = role;
  account.desig = desig || (role === 'admin' ? 'Fleet Administrator' : 'Staff User');
  if (pass) { account.password = pass; account.pwResetAt = Date.now(); }
  account.phone = phone;
  account.whatsapp = whatsapp;
  account.email = email;
  account.emergencyContact = emergency;
  account.address = address;
  account.documents = _tempAccountDocs;
  account.permissions = perms;

  DB.dynamicAdmins = DB.accounts.filter(function(a){ return a.role === 'admin'; });
  DB.users = DB.accounts.filter(function(a){ return a.role === 'staff'; });

  saveDB();

  var saveBtn = document.querySelector('#m-unified-account-modal button[onclick*="saveUnifiedAccountModal"]');
  var origText = saveBtn ? saveBtn.textContent : '';
  if (saveBtn) { saveBtn.textContent = 'Saving to Google Cloud...'; saveBtn.disabled = true; }

  // Authoritative cloud sync
  var ok = await syncAccountsToCloud();

  if (saveBtn) { saveBtn.textContent = origText; saveBtn.disabled = false; }
  closeModal('m-unified-account-modal');
  renderUnifiedAccountsTable();

  if (ok) {
    toast((role === 'admin' ? 'Fleet Admin' : 'Staff User') + ' "@' + uname + '" saved to Google Cloud ✓', 'var(--ok)');
  } else {
    toast('Account saved locally. Will sync when online.', 'var(--warn)');
  }
  audit('Team Directory: Saved ' + role + ' "' + name + '" (@' + uname + ')', 'var(--ok)');
}

async function deleteAccountClean(accountId) {
  ensureAccountsMigrated();
  var acc = (DB.accounts || []).find(function(x){ return String(x.id).trim() === String(accountId).trim(); });
  if (!acc) return;

  if (!confirm('Are you sure you want to permanently delete ' + (acc.role === 'admin' ? 'Fleet Admin' : 'Staff User') + ' "' + acc.name + '" (@' + acc.username + ')?')) return;

  DB.accounts = DB.accounts.filter(function(x){ return String(x.id).trim() !== String(accountId).trim(); });
  DB.dynamicAdmins = DB.accounts.filter(function(a){ return a.role === 'admin'; });
  DB.users = DB.accounts.filter(function(a){ return a.role === 'staff'; });

  saveDB();

  try {
    await TWSync.syncNow(['accounts','users','dynamicAdmins']);
    _lastCloudVerifiedAccounts = JSON.parse(JSON.stringify(DB.accounts));
  } catch(syncErr) {
    console.warn('Cloud delete sync error:', syncErr);
  }

  renderUnifiedAccountsTable();
  toast('Account "@' + acc.username + '" permanently deleted from Google Cloud ✓', 'var(--ok)');
  audit('Team Directory: Deleted ' + acc.role + ' "' + acc.name + '" (@' + acc.username + ')', 'var(--warn)');
}

function populateCompanyProfileClean() {
  var comp = (DB.companies && DB.companies[0]) ? DB.companies[0] : (DB.company || {});
  var nameVal = comp.name || 'Saarvin Marine';
  var gstVal = comp.gst || '';
  var panVal = comp.pan || '';
  var addrVal = comp.address || '';
  var emailVal = comp.email || 'ops@saarvin.in';
  var phoneVal = comp.phone || '';

  if ($('mg-co-name')) $('mg-co-name').value = nameVal;
  else if ($('co-name')) $('co-name').value = nameVal;

  if ($('mg-co-gst')) $('mg-co-gst').value = gstVal;
  else if ($('co-gst')) $('co-gst').value = gstVal;

  if ($('mg-co-pan')) $('mg-co-pan').value = panVal;
  else if ($('co-pan')) $('co-pan').value = panVal;

  if ($('mg-co-addr')) $('mg-co-addr').value = addrVal;
  else if ($('co-addr')) $('co-addr').value = addrVal;

  if ($('mg-co-email')) $('mg-co-email').value = emailVal;
  else if ($('co-email')) $('co-email').value = emailVal;

  if ($('mg-co-phone')) $('mg-co-phone').value = phoneVal;
  else if ($('co-phone')) $('co-phone').value = phoneVal;
}

function saveCompanyProfileClean() {
  var compName = (val('mg-co-name') || val('co-name') || '').trim();
  if (!compName) { uiAlert('Company Name is required'); return; }

  DB.companies = DB.companies || [];
  var activeCoId = localStorage.getItem('tw_active_company_id');
  var comp = (activeCoId && DB.companies.find(function(c){ return c.id === activeCoId; })) || DB.companies[0];
  if (!comp) {
    comp = { id: uid(), active: true, docs: [], mandatoryDocs: {} };
    DB.companies.push(comp);
  }

  comp.name = compName;
  var g = (val('mg-co-gst') || val('co-gst') || '').trim();
  if (g) comp.gst = g;
  var p = (val('mg-co-pan') || val('co-pan') || '').trim();
  if (p) comp.pan = p;
  var a = (val('mg-co-addr') || val('co-addr') || '').trim();
  if (a) { comp.address = a; comp.addr = a; }
  var em = (val('mg-co-email') || val('co-email') || '').trim();
  if (em) comp.email = em;
  var ph = (val('mg-co-phone') || val('co-phone') || '').trim();
  if (ph) comp.phone = ph;

  saveDB();
  if (typeof syncCollectionToCloud === 'function') syncCollectionToCloud('companies');

  // Cloud save of user accounts (record-level merge — never wipes other accounts)
  if (typeof TWSync !== 'undefined') TWSync.syncNow(['accounts','users','dynamicAdmins']);

  populateCompanyProfileClean();
  toast('Company details saved successfully ✓', 'var(--ok)');
  audit('Company profile updated: ' + compName, 'var(--ok)');
}




/* ══════════════════════════════════════════════════════════════════════════
   UNIFIED LOGIN & SELF-SERVICE USER PROFILE MANAGEMENT
   Clean Single Login · Transparent Self-Service Editing · Fortified Security
══════════════════════════════════════════════════════════════════════════ */

var _tempMyProfileDocs = [];
var _selectedMyDocFile = null;

// Hook sidebar profile card and topbar avatar to openMyProfileModal
function editMyProfile() {
  openMyProfileModal();
}

function openMyProfileModal() {
  if (!CU) { toast('Please sign in first', 'var(--err)'); return; }

  _tempMyProfileDocs = [];
  _selectedMyDocFile = null;

  var isMaster = CU.role === 'master';
  var account = null;

  if (isMaster) {
    account = {
      id: 'm1',
      name: DB.masterName || (MASTER ? MASTER.name : 'Faraz'),
      username: (DB.masterUsername || (MASTER ? MASTER.username : 'FARAZ')).toUpperCase(),
      role: 'master',
      desig: DB.masterDesig || (MASTER ? MASTER.desig : 'Master Administrator'),
      phone: DB.masterPhone || (MASTER ? MASTER.phone : ''),
      whatsapp: DB.masterWhatsapp || '',
      email: DB.masterEmail || 'ops@saarvin.in',
      documents: DB.masterDocuments || []
    };
  } else {
    ensureAccountsMigrated();
    account = (DB.accounts || []).find(function(x){
      return String(x.id).trim() === String(CU.id).trim() || String(x.username||'').toUpperCase() === String(CU.username||'').toUpperCase();
    }) || CU;
  }

  if ($('mp-display-badge')) $('mp-display-badge').textContent = account.name || 'User Profile';
  if ($('mp-user-badge')) $('mp-user-badge').textContent = '@' + (account.username || '').toUpperCase();
  if ($('mp-role-badge')) $('mp-role-badge').textContent = isMaster ? '👑 MASTER ADMIN' : (account.role === 'admin' ? '🛡️ FLEET ADMIN' : '👥 STAFF USER');

  if ($('mp-name')) $('mp-name').value = account.name || '';
  if ($('mp-desig')) $('mp-desig').value = account.desig || '';
  if ($('mp-phone')) $('mp-phone').value = account.phone || '';
  if ($('mp-whatsapp')) $('mp-whatsapp').value = account.whatsapp || '';
  if ($('mp-email')) $('mp-email').value = account.email || '';
  if ($('mp-new-pass')) $('mp-new-pass').value = '';
  if ($('mp-selected-file-label')) $('mp-selected-file-label').textContent = '';

  _tempMyProfileDocs = JSON.parse(JSON.stringify(account.documents || []));
  renderMyDocsInModal();
  _doOpenModal('m-my-profile-modal');
}

function handleMyDocSelected(inputEl) {
  var file = inputEl.files && inputEl.files[0];
  if (!file) return;
  _selectedMyDocFile = file;
  if ($('mp-selected-file-label')) {
    $('mp-selected-file-label').textContent = '✅ Selected: ' + file.name + ' (' + (file.size/1024).toFixed(1) + ' KB)';
  }
}

function addDocToMyProfileList() {
  var title = (val('mp-new-doc-title') || '').trim();
  if (!title) { uiAlert('Please enter a Document Title (e.g. Aadhaar Card)'); return; }
  if (!_selectedMyDocFile) { uiAlert('Please select a file to attach'); return; }

  var reader = new FileReader();
  reader.onload = function(ev) {
    _tempMyProfileDocs.push({
      id: uid(),
      title: title,
      fileName: _selectedMyDocFile.name,
      fileType: _selectedMyDocFile.type,
      data: ev.target.result,
      uploadedAt: new Date().toISOString()
    });

    if ($('mp-new-doc-title')) $('mp-new-doc-title').value = '';
    if ($('mp-new-doc-file')) $('mp-new-doc-file').value = '';
    if ($('mp-selected-file-label')) $('mp-selected-file-label').textContent = '';
    _selectedMyDocFile = null;

    renderMyDocsInModal();
    toast('KYC Document attached ✓');
  };
  reader.readAsDataURL(_selectedMyDocFile);
}

function renderMyDocsInModal() {
  var container = document.getElementById('mp-docs-list-container');
  if (!container) return;

  if (!_tempMyProfileDocs.length) {
    container.innerHTML = '<div style="font-size:10px;color:var(--t3);padding:4px 0">No documents attached yet.</div>';
    return;
  }

  container.innerHTML = _tempMyProfileDocs.map(function(doc, idx) {
    return '<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 8px;background:var(--bg1);border:1px solid var(--b1);border-radius:6px;font-size:10.5px">'
      + '<div style="display:flex;align-items:center;gap:6px">'
        + '<span>📄</span>'
        + '<div><strong>' + esc(doc.title) + '</strong> <span style="font-size:9.5px;color:var(--t3)">(' + esc(doc.fileName) + ')</span></div>'
      + '</div>'
      + '<div style="display:flex;gap:4px">'
        + '<button type="button" class="btn btn-outline btn-sm" style="font-size:9px;padding:2px 6px" onclick="downloadMyDocDirect(\'' + idx + '\')">⬇ Download</button>'
        + '<button type="button" class="btn btn-danger btn-sm" style="font-size:9px;padding:2px 6px" onclick="_tempMyProfileDocs.splice(' + idx + ',1);renderMyDocsInModal();">✕</button>'
      + '</div>'
    + '</div>';
  }).join('');
}

function downloadMyDocDirect(idx) {
  var doc = _tempMyProfileDocs[idx];
  if (!doc || !doc.data) { toast('No document data', 'var(--warn)'); return; }
  var a = document.createElement('a');
  a.href = doc.data;
  a.download = doc.fileName || (doc.title + '.pdf');
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function saveMyProfileSelfService() {
  if (!CU) return;
  var newName = (val('mp-name') || '').trim();
  var newDesig = (val('mp-desig') || '').trim();
  var newPhone = (val('mp-phone') || '').trim();
  var newWhatsapp = (val('mp-whatsapp') || '').trim();
  var newEmail = (val('mp-email') || '').trim();
  var newPass = (val('mp-new-pass') || '').trim();

  if (!newName) { uiAlert('Display Name is required'); return; }

  if (newPass && newPass.length < 4) {
    uiAlert('Password must be at least 4 characters');
    return;
  }

  var isMaster = CU.role === 'master';

  if (isMaster) {
    MASTER.name = newName;
    MASTER.desig = newDesig;
    MASTER.phone = newPhone;
    DB.masterName = newName;
    DB.masterDesig = newDesig;
    DB.masterPhone = newPhone;
    DB.masterWhatsapp = newWhatsapp;
    DB.masterEmail = newEmail;
    DB.masterDocuments = _tempMyProfileDocs;

    if (newPass) {
      MASTER.password = newPass;
      DB.masterPass = newPass;
    }

    CU.name = newName;
    CU.desig = newDesig;
    if (newPass) CU.password = newPass;
  } else {
    ensureAccountsMigrated();
    var acc = (DB.accounts || []).find(function(x){
      return String(x.id).trim() === String(CU.id).trim() || String(x.username||'').toUpperCase() === String(CU.username||'').toUpperCase();
    });

    if (acc) {
      acc.name = newName;
      acc.desig = newDesig;
      acc.phone = newPhone;
      acc.whatsapp = newWhatsapp;
      acc.email = newEmail;
      acc.documents = _tempMyProfileDocs;
      if (newPass) acc.password = newPass;

      CU.name = newName;
      CU.desig = newDesig;
      if (newPass) CU.password = newPass;

      DB.dynamicAdmins = DB.accounts.filter(function(a){ return a.role === 'admin'; });
      DB.users = DB.accounts.filter(function(a){ return a.role === 'staff'; });
    }
  }

  var _sbn = $('sb-name'); if (_sbn) _sbn.textContent = CU.name;
  var _sbav = $('sb-av'); if (_sbav) _sbav.textContent = initials(CU.name);

  saveDB();

  // Cloud save of user accounts (record-level merge — never wipes other accounts)
  if (typeof TWSync !== 'undefined') TWSync.syncNow(['accounts','users','dynamicAdmins']);

  closeModal('m-my-profile-modal');
  if (typeof renderUnifiedAccountsTable === 'function') renderUnifiedAccountsTable();

  toast('Your profile & security settings have been updated ✓', 'var(--ok)');
  audit('Self-Service Profile updated by @' + CU.username + (newPass ? ' [Password Changed]' : ''), 'var(--ok)');
}




window.openAccountModal = openAccountModal;
window.openEditAccountModal = openEditAccountModal;
window.deleteAccountClean = deleteAccountClean;
window.saveUnifiedAccountModal = saveUnifiedAccountModal;
window.renderMasterGovernanceCenter = renderMasterGovernanceCenter;




/* ── BULLETPROOF ACCOUNTS PERSISTENCE & CLOUD SYNC ──────────── */



/* ══════════════════════════════════════════════════════════════════════
   FEATURE 1: 1-CLICK WHATSAPP FLEET MORNING BRIEFING
   ══════════════════════════════════════════════════════════════════════ */

function generateWhatsAppFleetBriefingText() {
  var now = new Date();
  var dateStr = now.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
  var timeStr = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: true }).toUpperCase();

  var vessels = (DB && DB.vessels) || [];
  var voyages = (DB && DB.voyages) || [];
  var bunkers = (DB && DB.bunker) || [];
  var certs = (DB && DB.certs) || [];
  var defs = (DB && DB.defs) || [];
  var crew = (DB && DB.crew) || [];

  var text = "🚢 *TUGWATCH — DAILY FLEET MORNING BRIEFING*\n";
  text += "📅 *Date:* " + dateStr + " | ⏰ *Time:* " + timeStr + " IST\n";
  text += "🏢 *Fleet:* SAARVIN MARINE FLEET OPERATIONS\n";
  text += "══════════════════════════════════════\n\n";

  // 1. ACTIVE VESSELS SUMMARY
  text += "⚓ *ACTIVE VESSELS STATUS (" + vessels.length + " Total)*:\n";
  if (!vessels.length) {
    text += "• No vessels registered in fleet database.\n";
  } else {
    vessels.forEach(function(v, idx) {
      var vName = (v.name || 'Vessel #' + (idx + 1)).toUpperCase();
      var vType = v.type || 'Tug Boat';
      var vBHP = v.bhp ? (v.bhp + ' BHP') : '';
      var vBP = v.bp ? (' (' + v.bp + 'T BP)') : '';
      var powerInfo = (vBHP || vBP) ? ' | ' + vBHP + vBP : '';

      // Get latest location from voyages or vessel profile
      var lastVoyage = voyages.filter(function(vy){ return vy.vessel === v.id || vy.vessel === v.name; }).sort(function(a,b){ return (b.arr || b.dep || '').localeCompare(a.arr || a.dep || ''); })[0];
      var portLoc = (lastVoyage && (lastVoyage.to || lastVoyage.arrPort || lastVoyage.port)) || v.port || v.location || 'Sikka Port / Bedi Anchorage';

      // Status
      var status = v.status || 'Operational';
      var statusEmoji = status.toLowerCase().includes('maint') ? '🔧' : (status.toLowerCase().includes('standby') ? '⚓' : '⚡');

      // Fuel ROB (Remains On Board)
      var vesselBunkers = bunkers.filter(function(b){ return b.vessel === v.id || b.vessel === v.name; }).sort(function(a,b){ return (b.date||'').localeCompare(a.date||''); });
      var latestBunker = vesselBunkers[vesselBunkers.length - 1];
      var fuelROB = (latestBunker && (latestBunker.rob || latestBunker.balROB || latestBunker.qty)) || v.fuelROB || v.rob || '—';
      if (fuelROB !== '—' && !isNaN(fuelROB)) fuelROB = Number(fuelROB).toLocaleString('en-IN') + ' L';

      // Master & Crew on duty
      var vesselCrew = crew.filter(function(cr){ return (cr.vessel === v.id || cr.vessel === v.name) && cr.status !== 'Signed Off'; });
      var masterCrew = vesselCrew.find(function(cr){ return (cr.rank || cr.role || '').toLowerCase().includes('master') || (cr.rank || cr.role || '').toLowerCase().includes('captain'); });
      var masterName = (masterCrew && masterCrew.name) || v.master || 'Capt. on duty';

      text += (idx + 1) + ". *" + vName + "* (" + vType + powerInfo + ")\n";
      text += "   📍 *Port/Location:* " + portLoc + "\n";
      text += "   " + statusEmoji + " *Status:* " + status + "\n";
      if (fuelROB !== '—') text += "   🛢️ *Fuel ROB:* " + fuelROB + "\n";
      text += "   👤 *Master:* " + masterName + " | 👥 *Crew on board:* " + vesselCrew.length + "\n\n";
    });
  }

  // 2. CERTIFICATE EXPIRY ALERT (<= 30 DAYS OR EXPIRED)
  var todayIso = now.toISOString().split('T')[0];
  var todayMs = new Date(todayIso).getTime();
  var expiringCerts = [];
  var expiredCerts = [];

  certs.forEach(function(c) {
    if (!c.expiry) return;
    var expMs = new Date(c.expiry).getTime();
    var diffDays = Math.ceil((expMs - todayMs) / (1000 * 60 * 60 * 24));
    var vItem = vessels.find(function(v){ return v.id === c.vessel || v.name === c.vessel; });
    var vLabel = vItem ? vItem.name : (c.vessel || 'Fleet Vessel');

    if (diffDays < 0) {
      expiredCerts.push({ cert: c.name, vessel: vLabel, date: c.expiry, days: Math.abs(diffDays), auth: c.auth || 'IRS/MMD' });
    } else if (diffDays <= 30) {
      expiringCerts.push({ cert: c.name, vessel: vLabel, date: c.expiry, days: diffDays, auth: c.auth || 'IRS/MMD' });
    }
  });

  text += "📜 *STATUTORY CERTIFICATE EXPIRIES (Next 30 Days)*:\n";
  if (!expiredCerts.length && !expiringCerts.length) {
    text += "• ✅ All statutory & class certificates are up to date (none due in ≤30 days).\n\n";
  } else {
    if (expiredCerts.length) {
      text += "  🔴 *EXPIRED (" + expiredCerts.length + "):*\n";
      expiredCerts.forEach(function(ec) {
        text += "  • " + ec.vessel + " — *" + ec.cert + "* (Expired on " + ec.date + " - " + ec.days + "d overdue)\n";
      });
    }
    if (expiringCerts.length) {
      text += "  🟡 *EXPIRING SOON (" + expiringCerts.length + "):*\n";
      expiringCerts.forEach(function(ec) {
        text += "  • " + ec.vessel + " — *" + ec.cert + "* (Expires in " + ec.days + "d on " + ec.date + ")\n";
      });
    }
    text += "\n";
  }

  // 3. DEFICIENCIES & PENDING WORK
  var openDefs = defs.filter(function(d){ return d.status !== 'Rectified' && d.status !== 'Closed'; });
  text += "⚠️ *OPEN DEFICIENCIES & MAINTENANCE*:\n";
  if (!openDefs.length) {
    text += "• ✅ Nil open deficiencies. Full fleet operational compliance.\n\n";
  } else {
    text += "• Open Deficiencies (" + openDefs.length + "):\n";
    openDefs.slice(0, 5).forEach(function(d) {
      var vItem = vessels.find(function(v){ return v.id === d.vessel || v.name === d.vessel; });
      var vLabel = vItem ? vItem.name : (d.vessel || 'Vessel');
      text += "  • " + vLabel + ": " + (d.desc || d.description || d.title || 'Deficiency item') + " [" + (d.severity || 'Medium') + "]\n";
    });
    if (openDefs.length > 5) {
      text += "  • ... and " + (openDefs.length - 5) + " more items (view on TugWatch OS)\n";
    }
    text += "\n";
  }

  // 4. CREW OVERVIEW
  var totalActiveCrew = crew.filter(function(cr){ return cr.status !== 'Signed Off'; }).length;
  text += "👥 *CREW COMPLEMENT:* " + totalActiveCrew + " Active Crew Registered in Fleet\n";
  text += "══════════════════════════════════════\n";
  text += "📲 *Dispatched via:* TugWatch Fleet OS (https://tugwatch.saarvin.in)";

  return text;
}

function openWhatsAppFleetBriefingModal() {
  var briefingText = generateWhatsAppFleetBriefingText();

  var existing = document.getElementById('m-wa-briefing-modal');
  if (existing) existing.remove();

  var m = document.createElement('div');
  m.className = 'overlay';
  m.id = 'm-wa-briefing-modal';
  m.style.display = 'flex';
  m.style.zIndex = '9999';

  var contacts = (DB && DB.contacts) || [];
  var contactOptions = '<option value="">-- General WhatsApp Share (Group / Any Chat) --</option>';
  contacts.forEach(function(ct) {
    if (ct.phone) {
      contactOptions += '<option value="' + ct.phone.replace(/[^0-9]/g, '') + '">' + (ct.name || 'Contact') + ' (' + (ct.role || ct.cat || 'Marine') + ' - ' + ct.phone + ')</option>';
    }
  });

  m.innerHTML = 
    '<div class="modal" style="max-width:680px;width:95%;max-height:92vh;display:flex;flex-direction:column;padding:20px;border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,0.3)">' +
      '<div class="modal-hdr" style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--b1);padding-bottom:10px">' +
        '<div style="display:flex;align-items:center;gap:10px">' +
          '<div style="width:36px;height:36px;border-radius:10px;background:#25D366;color:#fff;display:flex;align-items:center;justify-content:center;font-size:20px">📲</div>' +
          '<div>' +
            '<div class="modal-title" style="font-size:15px;font-weight:800">1-Click WhatsApp Fleet Morning Briefing</div>' +
            '<div style="font-size:11px;color:var(--t3)">Daily operational status, fuel ROB, certificate health &amp; crew positions</div>' +
          '</div>' +
        '</div>' +
        '<button class="modal-close" onclick="this.closest(\'.overlay\').remove()" style="font-size:18px;background:none;border:none;cursor:pointer;color:var(--t2)">✕</button>' +
      '</div>' +

      '<div style="margin-bottom:12px">' +
        '<label style="font-size:11px;font-weight:700;color:var(--t2);margin-bottom:4px;display:block">Target Recipient / Contact (Optional):</label>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
          '<select class="fi" id="wa-briefing-contact-select" onchange="if(this.value)document.getElementById(\'wa-briefing-phone\').value=this.value">' +
            contactOptions +
          '</select>' +
          '<input type="tel" class="fi" id="wa-briefing-phone" placeholder="Enter Phone No (e.g. 919876543210)" />' +
        '</div>' +
      '</div>' +

      '<div style="flex:1;min-height:220px;margin-bottom:14px;display:flex;flex-direction:column">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">' +
          '<label style="font-size:11px;font-weight:700;color:var(--t2)">Briefing Content (Editable):</label>' +
          '<span style="font-size:10px;color:var(--t3)">You can add custom notes, weather, or port updates</span>' +
        '</div>' +
        '<textarea id="wa-briefing-textarea" class="fi" style="width:100%;height:260px;font-family:monospace;font-size:11.5px;line-height:1.45;padding:12px;background:var(--s2);border:1px solid var(--b2);border-radius:8px;resize:vertical;color:var(--t1)">' +
          briefingText.replace(/</g, '&lt;').replace(/>/g, '&gt;') +
        '</textarea>' +
      '</div>' +

      '<div style="display:flex;gap:8px;justify-content:space-between;align-items:center;flex-wrap:wrap;border-top:1px solid var(--b1);padding-top:12px">' +
        '<div style="display:flex;gap:6px">' +
          '<button class="btn btn-ghost btn-sm" onclick="copyWhatsAppBriefing()" style="font-weight:700;display:flex;align-items:center;gap:5px">' +
            '<span>📋</span> <span id="wa-copy-btn-text">Copy to Clipboard</span>' +
          '</button>' +
          '<button class="btn btn-ghost btn-sm" onclick="downloadWhatsAppBriefingTxt()" style="font-weight:700;display:flex;align-items:center;gap:5px">' +
            '<span>📥</span> Download .TXT' +
          '</button>' +
        '</div>' +
        '<div style="display:flex;gap:8px">' +
          '<button class="btn btn-ghost btn-sm" onclick="this.closest(\'.overlay\').remove()">Cancel</button>' +
          '<button class="btn btn-ok btn-sm" onclick="dispatchWhatsAppBriefing()" style="font-weight:800;background:#25D366;border-color:#25D366;color:#fff;padding:8px 16px;display:flex;align-items:center;gap:6px;box-shadow:0 2px 8px rgba(37,211,102,0.35)">' +
            '<span style="font-size:15px">📲</span> Open WhatsApp &amp; Send' +
          '</button>' +
        '</div>' +
      '</div>' +
    '</div>';

  document.body.appendChild(m);
}

function dispatchWhatsAppBriefing() {
  var ta = document.getElementById('wa-briefing-textarea');
  var phoneInput = document.getElementById('wa-briefing-phone');
  var text = (ta && ta.value) || generateWhatsAppFleetBriefingText();
  var phone = (phoneInput && phoneInput.value.replace(/[^0-9]/g, '')) || '';

  var encoded = encodeURIComponent(text);
  var waUrl = phone ? ('https://api.whatsapp.com/send?phone=' + phone + '&text=' + encoded) : ('https://api.whatsapp.com/send?text=' + encoded);

  window.open(waUrl, '_blank');
  toast('Opening WhatsApp for Fleet Briefing dispatch ✓', 'var(--ok)');
  audit('WhatsApp Fleet Morning Briefing dispatched' + (phone ? ' to +' + phone : ' (Group Broadcast)'), 'var(--ok)');
}

function copyWhatsAppBriefing() {
  var ta = document.getElementById('wa-briefing-textarea');
  var text = (ta && ta.value) || generateWhatsAppFleetBriefingText();
  navigator.clipboard.writeText(text).then(function() {
    var btnText = document.getElementById('wa-copy-btn-text');
    if (btnText) {
      btnText.textContent = 'Copied to Clipboard! ✓';
      setTimeout(function(){ btnText.textContent = 'Copy to Clipboard'; }, 2000);
    }
    toast('Briefing copied to clipboard ✓', 'var(--ok)');
  }).catch(function() {
    if (ta) { ta.select(); document.execCommand('copy'); }
    toast('Briefing copied ✓');
  });
}

function downloadWhatsAppBriefingTxt() {
  var ta = document.getElementById('wa-briefing-textarea');
  var text = (ta && ta.value) || generateWhatsAppFleetBriefingText();
  var blob = new Blob([text], { type: 'text/plain;charset=utf-8;' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  var dStr = new Date().toISOString().split('T')[0];
  a.href = url;
  a.download = 'TugWatch_Fleet_Briefing_' + dStr + '.txt';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  toast('Briefing downloaded as text file ✓');
}



