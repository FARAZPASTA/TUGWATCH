// ── BANK STATEMENT VAULT & AUDIT PANEL ────────────────────────

function renderBankStatements() {
  if (!DB.bankStatements) DB.bankStatements = [];
  var list = DB.bankStatements.slice();

  // Filter by search query
  var q = val('bs-search').toLowerCase().trim();
  if (q) {
    list = list.filter(function(x) {
      return (x.bankName || '').toLowerCase().includes(q) ||
             (x.accountNo || '').toLowerCase().includes(q) ||
             (x.accountType || '').toLowerCase().includes(q) ||
             (x.remarks || '').toLowerCase().includes(q);
    });
  }

  // Summary strip
  var totalStatements = DB.bankStatements.length;
  var totalDebits = DB.bankStatements.reduce(function(acc, x){ return acc + (parseFloat(x.totalDebits)||0); }, 0);
  var totalCredits = DB.bankStatements.reduce(function(acc, x){ return acc + (parseFloat(x.totalCredits)||0); }, 0);
  var totalAccounts = (new Set(DB.bankStatements.map(function(x){ return x.accountNo; }))).size;

  var stripHtml = '' +
    '<div class="stat-card"><div class="stat-lbl">Bank Accounts Recorded</div><div class="stat-val">' + totalAccounts + '</div></div>' +
    '<div class="stat-card"><div class="stat-lbl">Total Statements Saved</div><div class="stat-val">' + totalStatements + '</div></div>' +
    '<div class="stat-card"><div class="stat-lbl">Total Outward Debits</div><div class="stat-val" style="color:#ef4444">₹' + totalDebits.toLocaleString('en-IN') + '</div></div>' +
    '<div class="stat-card"><div class="stat-lbl">Total Inward Credits</div><div class="stat-val" style="color:#10b981">₹' + totalCredits.toLocaleString('en-IN') + '</div></div>';
  
  var stripEl = $('bs-summary-strip');
  if (stripEl) stripEl.innerHTML = stripHtml;

  var container = $('bs-content');
  if (!container) return;

  if (!list.length) {
    container.innerHTML = '<div class="empty">No bank statements saved yet. Click <strong>+ Save Bank Statement</strong> to upload and audit one.</div>';
    return;
  }

  // Update nav badge count
  var badge = $('nb-bank-statements');
  if (badge) badge.textContent = DB.bankStatements.length;

  var html = '<div class="data-card"><table><thead><tr>' +
    '<th>Bank &amp; Account No</th>' +
    '<th>Account Type</th>' +
    '<th>Statement Period</th>' +
    '<th>Opening Bal (₹)</th>' +
    '<th>Debits (₹)</th>' +
    '<th>Credits (₹)</th>' +
    '<th>Closing Bal (₹)</th>' +
    '<th>Statement File</th>' +
    '<th>Audited By</th>' +
    '<th class="admin-only">Actions</th>' +
    '</tr></thead><tbody>';

  list.forEach(function(item) {
    var docLink = '-';
    if (item.attachment) {
      docLink = '<a class="btn btn-ghost btn-sm" style="padding:2px 6px;font-size:10px" href="' + esc(item.attachment) + '" target="_blank" download="' + esc(item.attachmentName || 'Bank_Statement.pdf') + '">📄 Download File</a>';
    }

    html += '<tr>' +
      '<td><strong style="color:var(--accent);font-size:12px">' + esc(item.bankName) + '</strong><div style="font-size:11px;color:var(--t2)">Acc: ' + esc(item.accountNo) + '</div></td>' +
      '<td><span class="badge" style="background:var(--s2)">' + esc(item.accountType || 'Current') + '</span></td>' +
      '<td style="font-size:11px">' + esc(item.periodFrom || '-') + ' to ' + esc(item.periodTo || '-') + '</td>' +
      '<td>₹' + (parseFloat(item.openingBalance)||0).toLocaleString('en-IN') + '</td>' +
      '<td><span style="color:#ef4444;font-weight:700">₹' + (parseFloat(item.totalDebits)||0).toLocaleString('en-IN') + '</span></td>' +
      '<td><span style="color:#10b981;font-weight:700">₹' + (parseFloat(item.totalCredits)||0).toLocaleString('en-IN') + '</span></td>' +
      '<td><strong style="color:var(--accent)">₹' + (parseFloat(item.closingBalance)||0).toLocaleString('en-IN') + '</strong></td>' +
      '<td>' + docLink + '</td>' +
      '<td style="font-size:11px">' + esc(item.auditedBy || 'Admin') + '</td>' +
      '<td class="admin-only" style="white-space:nowrap">' +
        '<button class="btn btn-ghost btn-sm" onclick="openNewBankStatement(\'' + item.id + '\')" title="Edit Record">✏️ Edit</button> ' +
        '<button class="btn btn-ghost btn-sm" style="color:var(--err)" onclick="deleteBankStatement(\'' + item.id + '\')" title="Delete">🗑</button>' +
      '</td>' +
      '</tr>';
  });

  html += '</tbody></table></div>';
  container.innerHTML = html;
}

function calcBSClosing() {
  var op = parseFloat(val('bs-open')) || 0;
  var dr = parseFloat(val('bs-debit')) || 0;
  var cr = parseFloat(val('bs-credit')) || 0;
  var cl = op - dr + cr;
  $('bs-close').value = cl.toFixed(2);
}

function openNewBankStatement(id) {
  if (!CU || (CU.role !== 'master' && CU.role !== 'admin')) {
    toast('Admin access required', 'var(--err)');
    return;
  }

  if (id) {
    var item = (DB.bankStatements || []).find(function(x){ return x.id === id; });
    if (!item) return;
    $('bs-modal-title').textContent = 'Edit Bank Statement — ' + item.bankName;
    $('bs-edit-id').value = item.id;
    $('bs-bank').value = item.bankName || '';
    $('bs-acc').value = item.accountNo || '';
    $('bs-acctype').value = item.accountType || 'Current Account';
    $('bs-from').value = item.periodFrom || '';
    $('bs-to').value = item.periodTo || '';
    $('bs-open').value = item.openingBalance || '';
    $('bs-debit').value = item.totalDebits || '';
    $('bs-credit').value = item.totalCredits || '';
    $('bs-close').value = item.closingBalance || '';
    $('bs-remarks').value = item.remarks || '';
    $('bs-file-prev').innerHTML = item.attachmentName ? ('Current Statement File: <strong>' + esc(item.attachmentName) + '</strong>') : '';
  } else {
    $('bs-modal-title').textContent = 'Save Bank Statement';
    $('bs-edit-id').value = '';
    $('bs-bank').value = '';
    $('bs-acc').value = '';
    $('bs-acctype').value = 'Current Account';
    $('bs-from').value = '';
    $('bs-to').value = '';
    $('bs-open').value = '';
    $('bs-debit').value = '';
    $('bs-credit').value = '';
    $('bs-close').value = '';
    $('bs-remarks').value = '';
    $('bs-file').value = '';
    $('bs-file-prev').innerHTML = '';
  }

  openModal('m-bs-add');
}

function saveBankStatement() {
  if (!CU || (CU.role !== 'master' && CU.role !== 'admin')) {
    toast('Admin access required', 'var(--err)');
    return;
  }

  var bankName = val('bs-bank').trim();
  var accountNo = val('bs-acc').trim();
  var accountType = val('bs-acctype');
  var periodFrom = val('bs-from');
  var periodTo = val('bs-to');
  var openingBalance = parseFloat(val('bs-open')) || 0;
  var totalDebits = parseFloat(val('bs-debit')) || 0;
  var totalCredits = parseFloat(val('bs-credit')) || 0;
  var closingBalance = parseFloat(val('bs-close')) || 0;
  var remarks = val('bs-remarks').trim();
  var editId = val('bs-edit-id');

  if (!bankName || !accountNo || !periodFrom || !periodTo) {
    uiAlert('Please fill in mandatory fields: Bank Name, Account Number, Period From, and Period To.');
    return;
  }

  var fileInput = $('bs-file');
  var file = (fileInput && fileInput.files) ? fileInput.files[0] : null;

  var onComplete = function(attachObj) {
    if (!DB.bankStatements) DB.bankStatements = [];

    var rec;
    if (editId) {
      rec = DB.bankStatements.find(function(x){ return x.id === editId; });
    }

    if (!rec) {
      rec = {
        id: 'bs_' + Date.now(),
        auditedBy: CU ? CU.username : 'admin',
        createdAt: new Date().toISOString()
      };
      DB.bankStatements.unshift(rec);
    }

    rec.bankName = bankName;
    rec.accountNo = accountNo;
    rec.accountType = accountType;
    rec.periodFrom = periodFrom;
    rec.periodTo = periodTo;
    rec.openingBalance = openingBalance;
    rec.totalDebits = totalDebits;
    rec.totalCredits = totalCredits;
    rec.closingBalance = closingBalance;
    rec.remarks = remarks;

    if (attachObj) {
      rec.attachment = attachObj.data || attachObj.url;
      rec.attachmentName = attachObj.name;
    }

    saveDB();
    closeModal('m-bs-add');
    renderBankStatements();
    toast('Bank Statement saved and audited ✓');
  };

  if (file) {
    uploadAttachment(file, 'bank_statements', onComplete);
  } else {
    onComplete(null);
  }
}

function deleteBankStatement(id) {
  if (!CU || (CU.role !== 'master' && CU.role !== 'admin')) {
    toast('Admin access required', 'var(--err)');
    return;
  }
  if (!confirm('Are you sure you want to delete this Bank Statement record?')) return;
  DB.bankStatements = (DB.bankStatements || []).filter(function(x){ return x.id !== id; });
  saveDB();
  renderBankStatements();
  toast('Bank Statement record deleted ✓');
}

// UTR Reconciliation Engine
function openUTRReconciliationModal() {
  $('recon-utr-input').value = '';
  $('recon-results-area').innerHTML = '<div style="font-size:11px;color:var(--t3);text-align:center;padding:16px">Enter a UTR, Cheque No, or Reference code above to search across system records.</div>';
  openModal('m-bs-recon');
}

function lookupUTRReconciliation() {
  var q = val('recon-utr-input').toLowerCase().trim();
  var area = $('recon-results-area');
  if (!area) return;

  if (!q) {
    area.innerHTML = '<div style="color:var(--err);font-size:11px;padding:8px">Please enter a UTR or Reference number to search.</div>';
    return;
  }

  var paMatches = (DB.paymentAdvices || []).filter(function(x){
    return (x.utrNo || '').toLowerCase().includes(q) || (x.adviceNo || '').toLowerCase().includes(q);
  });

  var invMatches = (DB.invoices || []).filter(function(x){
    return (x.invNo || '').toLowerCase().includes(q) || (x.ref || '').toLowerCase().includes(q);
  });

  var expMatches = (DB.staffExpenses || []).filter(function(x){
    return (x.refNo || '').toLowerCase().includes(q) || (x.title || '').toLowerCase().includes(q);
  });

  if (!paMatches.length && !invMatches.length && !expMatches.length) {
    area.innerHTML = '<div style="background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);color:var(--err);padding:12px;border-radius:6px;font-size:12px">' +
      '❌ No matching Payment Advice, Invoice, or Expense record found for UTR: <strong>' + esc(q) + '</strong>' +
      '</div>';
    return;
  }

  var html = '<div style="background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.3);color:#10b981;padding:10px;border-radius:6px;font-size:12px;margin-bottom:12px">' +
    '✅ <strong>Reconciliation Match Found!</strong> Below are system records matching reference "' + esc(q) + '":' +
    '</div>';

  if (paMatches.length) {
    html += '<div style="font-weight:700;font-size:11px;color:var(--accent);margin-bottom:4px">💳 Matching Payment Advices:</div>';
    paMatches.forEach(function(m){
      html += '<div style="background:var(--s2);padding:8px 12px;border-radius:6px;font-size:11px;margin-bottom:6px">' +
        '<strong>Advice No:</strong> ' + esc(m.adviceNo) + ' | <strong>Vendor:</strong> ' + esc(m.vendorName) + ' | <strong>Amount:</strong> ₹' + (parseFloat(m.amount)||0).toLocaleString('en-IN') + ' | <strong>UTR:</strong> ' + esc(m.utrNo) +
        '</div>';
    });
  }

  if (invMatches.length) {
    html += '<div style="font-weight:700;font-size:11px;color:var(--accent);margin-top:10px;margin-bottom:4px">📄 Matching Invoices:</div>';
    invMatches.forEach(function(m){
      html += '<div style="background:var(--s2);padding:8px 12px;border-radius:6px;font-size:11px;margin-bottom:6px">' +
        '<strong>Inv No:</strong> ' + esc(m.invNo) + ' | <strong>Client/Vendor:</strong> ' + esc(m.clientName || m.vendor) + ' | <strong>Amount:</strong> ₹' + (parseFloat(m.amount)||0).toLocaleString('en-IN') +
        '</div>';
    });
  }

  if (expMatches.length) {
    html += '<div style="font-weight:700;font-size:11px;color:var(--accent);margin-top:10px;margin-bottom:4px">🧾 Matching Staff Expenses:</div>';
    expMatches.forEach(function(m){
      html += '<div style="background:var(--s2);padding:8px 12px;border-radius:6px;font-size:11px;margin-bottom:6px">' +
        '<strong>Ref No:</strong> ' + esc(m.refNo) + ' | <strong>Staff:</strong> ' + esc(m.staffName) + ' | <strong>Amount:</strong> ₹' + (parseFloat(m.amount)||0).toLocaleString('en-IN') +
        '</div>';
    });
  }

  area.innerHTML = html;
}



/* ══════════════════════════════════════════════════════════════
   MASTER CUSTOMISATION CENTRE (MCC)
   Master Admin only — cannot be delegated
══════════════════════════════════════════════════════════════ */

var MCC_THEME_VARS = [
  { id:'--accent',    label:'Accent / Brand',      default:'#1877f2' },
  { id:'--accent-d',  label:'Accent Dark',          default:'#0d6ef0' },
  { id:'--ok',        label:'Success / Green',       default:'#22c55e' },
  { id:'--warn',      label:'Warning / Amber',       default:'#f59e0b' },
  { id:'--err',       label:'Danger / Red',          default:'#ef4444' },
  { id:'--info',      label:'Info / Teal',           default:'#06b6d4' },
  { id:'--bg1',       label:'Page Background',       default:'#ffffff' },
  { id:'--bg2',       label:'Panel Background',      default:'#f8fafc' },
  { id:'--t1',        label:'Primary Text',          default:'#1c1e21' },
  { id:'--t2',        label:'Secondary Text',        default:'#444950' },
  { id:'--t3',        label:'Muted Text',            default:'#8a8d91' },
  { id:'--b1',        label:'Subtle Border',         default:'#e4e6eb' },
  { id:'--b2',        label:'Default Border',        default:'#dadde1' },
];

var MCC_NAV_LABELS = {
  dashboard:'Dashboard', vessels:'Vessels', certificates:'Certificates',
  maintenance:'Maintenance', deficiency:'Deficiencies', voyage:'Voyages',
  bunker:'Bunker Receipts', 'running-hours':'Running Hours', 'hsd-balance':'HSD Balance',
  fuel:'Fuel Intelligence', visit:'Planned Visits', 'mat-provided':'Materials Provided',
  'mat-request':'Material Requests', crew:'Crew', 'ex-crew':'Ex-Crew',
  companies:'Companies', users:'Users', 'hsd-compare':'HSD Comparison',
  'fuel-intel':'Fuel Intel', vault:'Document Vault', tasklist:'Task List',
  workorders:'Work Orders', hiring:'Hiring', salary:'Salary',
  tides:'Tide Charts', 'contacts-dir':'Contacts Directory', vendors:'Vendors',
  'doc-cycles':'Document Cycles', quotations:'Quotations', 'po-module':'Purchase Orders',
  activity:'Activity Log', vehicles:'Vehicles', 'office-staff':'Office Staff',
  'doc-submissions':'Doc Submissions', letters:'Letter Formats',
  drills:'Drill Records', incidents:'Incident Log', jobs:'Charter/Job Board',
  invoices:'Invoices', orb:'Oil Record Book', vtms:'VTMS/Port Entry',
  checklist:'Safety Checklists', contracts:'Crew Contracts', nok:'Next of Kin',
  leave:'Leave & Rotation', 'staff-expenses':'Expense Claims', expenses:'Petty Cash',
  'vendor-banks':'Vendor Banks', passwords:'Password Manager', categories:'Customisation Centre',
  'signin-register':'Sign-On Register', dor:'DOR', 'ins-calendar':'Expiry Calendar',
  alerts:'Alerts', 'email-alerts':'Email Alerts', actlog:'Activity'
};

function renderMCC() {
  // Access guard — master only, cannot be bypassed
  var locked = document.getElementById('mcc-locked');
  var content = document.getElementById('mcc-content');
  if (!CU || CU.role !== 'master') {
    if (locked) locked.style.display = 'block';
    if (content) content.style.display = 'none';
    return;
  }
  if (locked) locked.style.display = 'none';
  if (content) content.style.display = 'block';
  // Render current active tab
  var activeTab = document.querySelector('#p-categories .tab.on');
  var tab = activeTab ? activeTab.getAttribute('onclick').match(/'([^']+)'/)[1] : 'sidebar';
  renderMCCTab(tab);
}

function switchMCCTab(tab) {
  var page = document.getElementById('p-categories');
  if (!page) return;
  page.querySelectorAll('.tab').forEach(function(t){ t.classList.remove('on'); });
  page.querySelectorAll('.tab-panel').forEach(function(p){ p.classList.remove('on'); });
  var tabEl = page.querySelector('.tab[onclick*="\''+tab+'\'"]');
  var panelEl = document.getElementById('mcctab-'+tab);
  if (tabEl) tabEl.classList.add('on');
  if (panelEl) panelEl.classList.add('on');
  renderMCCTab(tab);
}

function renderMCCTab(tab) {
  if (tab === 'sidebar')     renderMCCSidebar();
  if (tab === 'categories')  renderCategoryManager();
  if (tab === 'branding')    renderMCCBranding();
  if (tab === 'pagetitles')  renderMCCPageTitles();
  if (tab === 'theme')       renderMCCTheme();
  if (tab === 'shortcuts')   { var el=document.getElementById('sc-mcc-content'); if(el&&typeof renderMCCShortcuts==='function'){el.innerHTML='';renderMCCShortcuts();} }
}

/* ── SIDEBAR TAB ────────────────────────────────────────────── */
function renderMCCSidebar() {
  var grid = document.getElementById('mcc-sidebar-grid'); if (!grid) return;
  var navItems = document.querySelectorAll('#sidebar .nav-item[data-page]');
  var hidden = (DB.masterConfig&&DB.masterConfig.hiddenNavPages)||[];
  var order  = (DB.masterConfig&&DB.masterConfig.navOrder)||[];

  // Build page list respecting saved order
  var pages = Array.from(navItems).map(function(item){ return item.getAttribute('data-page'); });
  if (order.length) {
    var ordered = order.filter(function(p){ return pages.indexOf(p)!==-1; });
    var rest = pages.filter(function(p){ return ordered.indexOf(p)===-1; });
    pages = ordered.concat(rest);
  }

  grid.style.display = 'flex';
  grid.style.flexDirection = 'column';
  grid.style.gap = '4px';

  grid.innerHTML = pages.map(function(page) {
    var label = MCC_NAV_LABELS[page] || page;
    var isHidden = hidden.indexOf(page) !== -1;
    return '<div class="mcc-nav-row" data-page="'+page+'" draggable="true" '+
      'style="display:flex;align-items:center;gap:10px;padding:9px 12px;background:var(--bg2);border:1px solid '+(isHidden?'#fecaca':'var(--b2)')+';border-radius:8px;cursor:grab;user-select:none">'+
      '<svg viewBox="0 0 24 24" style="width:14px;height:14px;flex-shrink:0;opacity:.35" fill="none"><circle cx="9" cy="5" r="1.5" fill="currentColor"/><circle cx="15" cy="5" r="1.5" fill="currentColor"/><circle cx="9" cy="12" r="1.5" fill="currentColor"/><circle cx="15" cy="12" r="1.5" fill="currentColor"/><circle cx="9" cy="19" r="1.5" fill="currentColor"/><circle cx="15" cy="19" r="1.5" fill="currentColor"/></svg>'+
      '<input type="checkbox" '+(isHidden?'':'checked')+' data-mcc-nav="'+page+'" onchange="mccToggleNav(this)" style="accent-color:var(--accent);width:14px;height:14px;flex-shrink:0;cursor:pointer"/>'+
      '<span style="font-size:12px;color:var(--t1);flex:1;font-weight:'+(isHidden?'400':'500')+'">'+label+'</span>'+
      '<span style="font-size:9px;font-family:var(--fm);color:var(--t3);opacity:.6">'+page+'</span>'+
      (isHidden?'<span style="font-size:9px;background:#fee2e2;color:#dc2626;border-radius:10px;padding:1px 7px;font-weight:600">hidden</span>':'')+
    '</div>';
  }).join('');

  // Drag-and-drop reordering
  var draggingEl = null;
  grid.querySelectorAll('.mcc-nav-row').forEach(function(row) {
    row.addEventListener('dragstart', function(e) {
      draggingEl = row; row.style.opacity='0.4'; e.dataTransfer.effectAllowed='move';
    });
    row.addEventListener('dragend', function() {
      row.style.opacity='1'; draggingEl=null;
      var newOrder = Array.from(grid.querySelectorAll('.mcc-nav-row')).map(function(r){ return r.getAttribute('data-page'); });
      DB.masterConfig = DB.masterConfig||{};
      DB.masterConfig.navOrder = newOrder;
      saveDB(); applyNavOrder(); toast('Sidebar order saved');
    });
    row.addEventListener('dragover', function(e) {
      e.preventDefault(); if (!draggingEl||draggingEl===row) return;
      var mid = row.getBoundingClientRect().y + row.getBoundingClientRect().height/2;
      grid.insertBefore(draggingEl, e.clientY < mid ? row : row.nextSibling);
    });
  });
}

function applyNavOrder() {
  var order = (DB.masterConfig&&DB.masterConfig.navOrder)||[];
  if (!order.length) return;
  var sidebar = document.getElementById('sidebar'); if (!sidebar) return;
  var navMap = {};
  sidebar.querySelectorAll('.nav-item[data-page]').forEach(function(item){
    navMap[item.getAttribute('data-page')] = item;
  });
  var navContainer = sidebar.querySelector('.sidebar-nav')||sidebar;
  order.forEach(function(page){ var item=navMap[page]; if(item) navContainer.appendChild(item); });
  sidebar.querySelectorAll('.nav-item[data-page]').forEach(function(item){
    var p=item.getAttribute('data-page'); if(order.indexOf(p)===-1) navContainer.appendChild(item);
  });
}



function mccToggleNav(el) {
  var page = el.getAttribute('data-mcc-nav');
  var visible = el.checked;
  DB.masterConfig = DB.masterConfig||{};
  DB.masterConfig.hiddenNavPages = DB.masterConfig.hiddenNavPages||[];
  if (visible) {
    DB.masterConfig.hiddenNavPages = DB.masterConfig.hiddenNavPages.filter(function(p){ return p!==page; });
  } else {
    if (DB.masterConfig.hiddenNavPages.indexOf(page)===-1) DB.masterConfig.hiddenNavPages.push(page);
  }
  saveDB();
  applyNavCustomisation();
  renderMCCSidebar(); // re-render to update border colours
  // Also update old sidebar customiser modal if open
  if (typeof renderSidebarCustomiser === 'function') renderSidebarCustomiser();
}

function mccSetAllNav(show) {
  DB.masterConfig = DB.masterConfig||{};
  if (show) {
    DB.masterConfig.hiddenNavPages = [];
  } else {
    var navItems = document.querySelectorAll('#sidebar .nav-item[data-page]');
    var keep = ['dashboard','categories']; // never hide these
    DB.masterConfig.hiddenNavPages = Array.from(navItems)
      .map(function(i){ return i.getAttribute('data-page'); })
      .filter(function(p){ return keep.indexOf(p)===-1; });
  }
  saveDB(); applyNavCustomisation(); renderMCCSidebar();
}

function mccResetNav() {
  if (!confirm('Reset sidebar to default? This will show all items.')) return;
  DB.masterConfig = DB.masterConfig||{};
  DB.masterConfig.hiddenNavPages = [];
  saveDB(); applyNavCustomisation(); renderMCCSidebar();
  toast('Sidebar reset to default');
}

/* ── BRANDING TAB ───────────────────────────────────────────── */
function renderMCCBranding() {
  var cfg = (DB.masterConfig&&DB.masterConfig.branding)||{};
  var annEl = document.getElementById('mcc-announcement');
  var annType = document.getElementById('mcc-ann-type');
  var appName = document.getElementById('mcc-app-name');
  var appSub  = document.getElementById('mcc-app-sub');
  var coName  = document.getElementById('mcc-co-name');
  if (appName) appName.value = cfg.appName || '';
  if (appSub)  appSub.value  = cfg.appSub  || '';
  if (coName)  coName.value  = cfg.coName  || '';
  if (annEl)   annEl.value   = (DB.masterConfig&&DB.masterConfig.announcement)||'';
  if (annType) annType.value = (DB.masterConfig&&DB.masterConfig.announcementType)||'';
}

function saveMCCBranding() {
  DB.masterConfig = DB.masterConfig||{};
  DB.masterConfig.branding = DB.masterConfig.branding||{};
  var appName = (document.getElementById('mcc-app-name')||{}).value||'';
  var appSub  = (document.getElementById('mcc-app-sub') ||{}).value||'';
  var coName  = (document.getElementById('mcc-co-name') ||{}).value||'';
  if (appName) DB.masterConfig.branding.appName = appName;
  if (appSub)  DB.masterConfig.branding.appSub  = appSub;
  if (coName)  DB.masterConfig.branding.coName  = coName;
  // Apply live
  if (appName) {
    var el = document.querySelector('.app-name, .sidebar-title, [data-brand="name"]');
    if (el) el.textContent = appName;
    // Try to find TugWatch text in sidebar header
    document.querySelectorAll('aside .user-name, aside strong').forEach(function(e){
      if (e.textContent.trim()==='TugWatch') e.textContent = appName;
    });
  }
  saveDB();
  audit('App branding updated', 'var(--accent)');
  toast('Branding saved');
}

function saveMCCAnnouncement() {
  DB.masterConfig = DB.masterConfig||{};
  DB.masterConfig.announcement     = (document.getElementById('mcc-announcement')||{}).value||'';
  DB.masterConfig.announcementType = (document.getElementById('mcc-ann-type')    ||{}).value||'';
  saveDB();
  toast('Announcement saved — will show on next login');
}

/* ── PAGE TITLES TAB ────────────────────────────────────────── */
function renderMCCPageTitles() {
  var grid = document.getElementById('mcc-page-titles-grid'); if (!grid) return;
  var customTitles = (DB.masterConfig&&DB.masterConfig.pageTitles)||{};
  var pages = Object.keys(MCC_NAV_LABELS);
  grid.innerHTML = pages.map(function(page) {
    var defaultTitle = MCC_NAV_LABELS[page];
    var current = customTitles[page] || PAGE_TITLES[page] || defaultTitle;
    return '<div class="fg" style="margin-bottom:0">' +
      '<label class="fl" style="font-size:9px;color:var(--t3)">'+defaultTitle+' <span style="font-family:var(--fm);font-size:8px">('+page+')</span></label>' +
      '<input class="fi" id="mcc-pt-'+page+'" value="'+current+'" placeholder="'+defaultTitle+'" style="font-size:11px;padding:5px 8px"/>' +
      '</div>';
  }).join('');
}

function saveMCCPageTitles() {
  DB.masterConfig = DB.masterConfig||{};
  DB.masterConfig.pageTitles = DB.masterConfig.pageTitles||{};
  var pages = Object.keys(MCC_NAV_LABELS);
  var changed = 0;
  pages.forEach(function(page) {
    var el = document.getElementById('mcc-pt-'+page);
    if (!el) return;
    var val = el.value.trim();
    var def = MCC_NAV_LABELS[page];
    if (val && val !== def) {
      DB.masterConfig.pageTitles[page] = val;
      PAGE_TITLES[page] = val; // apply live
      changed++;
    } else if (!val || val === def) {
      delete DB.masterConfig.pageTitles[page];
      delete PAGE_TITLES[page];
    }
  });
  // Apply to topbar if current page is affected
  if (typeof updateTopbar === 'function') updateTopbar();
  saveDB();
  audit('Page titles updated ('+changed+' changed)', 'var(--ok)');
  toast(changed + ' page title'+(changed===1?'':'s')+' updated');
}

function applyMCCPageTitles() {
  var titles = (DB.masterConfig&&DB.masterConfig.pageTitles)||{};
  Object.keys(titles).forEach(function(page) {
    PAGE_TITLES[page] = titles[page];
  });
}

/* ── THEME TAB ───────────────────────────────────────────────── */
function renderMCCTheme() {
  var grid = document.getElementById('mcc-theme-grid'); if (!grid) return;
  var savedTheme = (DB.masterConfig&&DB.masterConfig.customTheme)||{};
  var rootStyle = getComputedStyle(document.documentElement);
  grid.innerHTML = MCC_THEME_VARS.map(function(v) {
    var current = savedTheme[v.id] || rootStyle.getPropertyValue(v.id).trim() || v.default;
    // Ensure it's a valid hex colour
    if (!current.match(/^#[0-9a-fA-F]{3,8}$/)) current = v.default;
    return '<div style="background:var(--bg2);border:1px solid var(--b2);border-radius:10px;padding:10px 12px">' +
      '<div style="font-size:10px;font-weight:600;color:var(--t1);margin-bottom:6px">'+v.label+'</div>' +
      '<div style="display:flex;align-items:center;gap:8px">' +
        '<input type="color" id="mcc-col-'+v.id.replace(/--/g,'')+'" value="'+current+'" style="width:36px;height:28px;border:1px solid var(--b2);border-radius:6px;cursor:pointer;padding:2px" oninput="previewMCCColour(\''+v.id+'\',this.value)"/>' +
        '<input type="text" id="mcc-hex-'+v.id.replace(/--/g,'')+'" value="'+current+'" style="flex:1;font-family:var(--fm);font-size:11px;padding:4px 8px;border:1px solid var(--b2);border-radius:6px;background:var(--bg1);color:var(--t1)" oninput="previewMCCColour(\''+v.id+'\',this.value)"/>' +
        '<div style="width:24px;height:24px;border-radius:4px;border:1px solid var(--b2);background:'+current+'" id="mcc-swatch-'+v.id.replace(/--/g,'')+'" ></div>' +
      '</div>' +
      '<div style="font-size:8px;color:var(--t3);margin-top:4px;font-family:var(--fm)">'+v.id+'</div>' +
    '</div>';
  }).join('');
}

function previewMCCColour(varId, value) {
  if (!value.match(/^#[0-9a-fA-F]{3,8}$/)) return;
  document.documentElement.style.setProperty(varId, value);
  // Sync hex input and color input
  var key = varId.replace(/--/g,'');
  var colorEl = document.getElementById('mcc-col-'+key);
  var hexEl   = document.getElementById('mcc-hex-'+key);
  var swatch  = document.getElementById('mcc-swatch-'+key);
  if (colorEl && colorEl !== document.activeElement) colorEl.value = value;
  if (hexEl   && hexEl   !== document.activeElement) hexEl.value   = value;
  if (swatch) swatch.style.background = value;
}

function saveMCCTheme() {
  DB.masterConfig = DB.masterConfig||{};
  DB.masterConfig.customTheme = {};
  MCC_THEME_VARS.forEach(function(v) {
    var key = v.id.replace(/--/g,'');
    var hexEl = document.getElementById('mcc-hex-'+key);
    if (hexEl && hexEl.value.match(/^#[0-9a-fA-F]{3,8}$/)) {
      DB.masterConfig.customTheme[v.id] = hexEl.value;
      document.documentElement.style.setProperty(v.id, hexEl.value);
    }
  });
  saveDB();
  audit('Custom theme applied', 'var(--accent)');
  toast('Theme saved and applied');
}

function resetMCCTheme() {
  if (!confirm('Reset to default TugWatch theme?')) return;
  DB.masterConfig = DB.masterConfig||{};
  DB.masterConfig.customTheme = {};
  MCC_THEME_VARS.forEach(function(v) {
    document.documentElement.style.removeProperty(v.id);
  });
  saveDB(); renderMCCTheme();
  toast('Theme reset to default');
}

function applyMCCTheme() {
  var theme = (DB.masterConfig&&DB.masterConfig.customTheme)||{};
  Object.keys(theme).forEach(function(k) {
    document.documentElement.style.setProperty(k, theme[k]);
  });
}

/* ── PAGE HOOK + INIT ────────────────────────────────────────── */
PAGE_TITLES['categories'] = 'Customisation Centre';
PAGE_HOOKS['categories']  = 'renderMCC';

// Apply saved customisations on login
var _origDoLoginPost = typeof _postLoginBase === 'function' ? _postLoginBase : null;
function applyAllMCCSettings() {
  applyMCCTheme();
  applyMCCPageTitles();
  applyNavCustomisation();
  applyNavOrder();
}
// Hook into post-login
document.addEventListener('tw:loggedin', function() { applyAllMCCSettings(); });
// Also apply immediately in case already logged in
setTimeout(function() { if (CU) applyAllMCCSettings(); }, 300);



/* TugWatch — 9 modules: Firebase UI, Port Dues, Spares, Monthly Report, Backup */

function renderFirebaseTab(){
  var banner=document.getElementById('fb-status-banner');
  if(banner){
    if(FB_READY){banner.style.cssText='border-radius:8px;padding:10px 14px;margin-bottom:14px;font-size:12px;font-weight:600;background:#dcfce7;color:#166534;border:1px solid #86efac';banner.textContent='🟢 Firebase connected — real-time sync active';}
    else{banner.style.cssText='border-radius:8px;padding:10px 14px;margin-bottom:14px;font-size:12px;font-weight:600;background:#fef3c7;color:#92400e;border:1px solid #fcd34d';banner.textContent='🟡 Firebase not configured — offline mode';}
  }
  var cfg=DB.masterConfig&&DB.masterConfig.firebaseConfig;
  if(cfg)['apiKey','projectId','authDomain','databaseURL','storageBucket','appId','messagingSenderId'].forEach(function(k){var el=document.getElementById('fb-'+k);if(el)el.value=cfg[k]||'';});
}
function clearFirebaseConfig(){
  if(!confirm('Disconnect Firebase?'))return;
  DB.masterConfig=DB.masterConfig||{};delete DB.masterConfig.firebaseConfig;
  Object.keys(FIREBASE_CONFIG).forEach(function(k){FIREBASE_CONFIG[k]='';});
  FB_READY=false;FB_DB=null;FB_AUTH=null;saveDB();renderFirebaseTab();toast('Firebase disconnected');
}
function pushAllToFirebase(){
  if(!FB_READY||!FB_DB){uiAlert('Firebase not connected');return;}
  var el=document.getElementById('fb-sync-status');if(el)el.textContent='Pushing...';
  saveToFirebase();setTimeout(function(){if(el)el.textContent='Pushed at '+new Date().toLocaleTimeString();toast('Pushed to Firebase');},2000);
}
function pullFromFirebase(){
  if(!FB_READY||!FB_DB){uiAlert('Firebase not connected');return;}
  if(!confirm('Pull data from Firebase? Merges cloud data into local.'))return;
  var el=document.getElementById('fb-sync-status');if(el)el.textContent='Pulling...';
  loadFromFirebase(function(ok){saveDB();if(el)el.textContent=ok?'Pulled at '+new Date().toLocaleTimeString():'Pull failed';toast(ok?'Pulled from Firebase':'Pull failed');});
}
var _origSMT=typeof switchMasterTab==='function'?switchMasterTab:null;
if(_origSMT){switchMasterTab=function(tab){_origSMT(tab);if(tab==='firebase')renderFirebaseTab();};}

/* PORT DUES */
if(!DB.portDues)DB.portDues=[];
function openNewPortDue(){
  document.getElementById('pd-id').value='';
  document.getElementById('pd-modal-title').textContent='Add Port Call';
  document.getElementById('pd-date').value=today();
  var vsel=document.getElementById('pd-vessel');
  vsel.innerHTML='<option value="">Select vessel...</option>'+(DB.vessels||[]).map(function(v){return '<option value="'+v.id+'">'+v.name+'</option>';}).join('');
  ['pd-port','pd-dues','pd-pilotage','pd-towage','pd-anchorage','pd-agency','pd-other','pd-agent','pd-invoice','pd-rem','pd-arrival','pd-departure'].forEach(function(id){var el=document.getElementById(id);if(el)el.value='';});
  document.getElementById('pd-total').textContent='0';_doOpenModal('m-port-due');
}
function calcPDTotal(){
  var t=['pd-dues','pd-pilotage','pd-towage','pd-anchorage','pd-agency','pd-other'].reduce(function(s,id){return s+(parseFloat((document.getElementById(id)||{}).value)||0);},0);
  var el=document.getElementById('pd-total');if(el)el.textContent=t.toLocaleString('en-IN');
}
function savePortDue(){
  try{
    var date=document.getElementById('pd-date').value;
    var vessel=document.getElementById('pd-vessel').value;
    var port=(document.getElementById('pd-port').value||'').trim();
    if(!date){uiAlert('Select date');return;}if(!vessel){uiAlert('Select vessel');return;}if(!port){uiAlert('Enter port');return;}
    function gn(id){return parseFloat((document.getElementById(id)||{}).value)||0;}
    var total=gn('pd-dues')+gn('pd-pilotage')+gn('pd-towage')+gn('pd-anchorage')+gn('pd-agency')+gn('pd-other');
    var editId=document.getElementById('pd-id').value;
    var rec=meta({id:editId||uid(),date,vessel,port,arrival:(document.getElementById('pd-arrival')||{}).value||'',departure:(document.getElementById('pd-departure')||{}).value||'',dues:gn('pd-dues'),pilotage:gn('pd-pilotage'),towage:gn('pd-towage'),anchorage:gn('pd-anchorage'),agency:gn('pd-agency'),other:gn('pd-other'),total,agent:(document.getElementById('pd-agent')||{}).value||'',invoice:(document.getElementById('pd-invoice')||{}).value||'',rem:(document.getElementById('pd-rem')||{}).value||''});
    DB.portDues=DB.portDues||[];
    if(editId){var idx=DB.portDues.findIndex(function(p){return p.id===editId;});if(idx>=0)DB.portDues[idx]=rec;else DB.portDues.push(rec);}else DB.portDues.push(rec);
    saveDB();closeModal('m-port-due');renderPortDues();
    var nb=document.getElementById('nb-port-dues');if(nb)nb.textContent=DB.portDues.length;
    audit('Port call: '+port+' ('+vname(vessel)+') Rs'+total.toLocaleString('en-IN'),'var(--ok)');toast('Port call saved');
  }catch(e){uiAlert('Error: '+e.message);}
}
function renderPortDues(){
  var el=document.getElementById('port-dues-content');if(!el)return;
  DB.portDues=DB.portDues||[];
  var vsel=document.getElementById('pd-vessel-filter');
  if(vsel&&vsel.options.length<=1)(DB.vessels||[]).forEach(function(v){var o=document.createElement('option');o.value=v.id;o.textContent=v.name;vsel.appendChild(o);});
  var vfil=(document.getElementById('pd-vessel-filter')||{}).value||'';
  var mfil=(document.getElementById('pd-month-filter')||{}).value||'';
  var records=DB.portDues.filter(function(p){if(vfil&&p.vessel!==vfil)return false;if(mfil&&(!p.date||p.date.slice(0,7)!==mfil))return false;return true;});
  var nb=document.getElementById('nb-port-dues');if(nb)nb.textContent=DB.portDues.length;
  var strip=document.getElementById('pd-summary');
  if(strip){var total=records.reduce(function(a,p){return a+(p.total||0);},0);var thisM=records.filter(function(p){return p.date&&p.date.slice(0,7)===today().slice(0,7);}).reduce(function(a,p){return a+(p.total||0);},0);strip.innerHTML=[{l:'Total Port Dues',v:'Rs '+total.toLocaleString('en-IN'),bg:'#eff6ff',c:'#1e40af'},{l:'This Month',v:'Rs '+thisM.toLocaleString('en-IN'),bg:'#f0fdf4',c:'#166534'},{l:'Port Calls',v:records.length+' calls',bg:'#faf5ff',c:'#6b21a8'}].map(function(s){return '<div style="background:'+s.bg+';border-radius:10px;padding:12px 14px"><div style="font-size:9px;font-weight:700;text-transform:uppercase;color:var(--t3);margin-bottom:4px">'+s.l+'</div><div style="font-size:15px;font-weight:800;color:'+s.c+';font-family:var(--fm)">'+s.v+'</div></div>';}).join('');}
  if(!records.length){el.innerHTML='<div class="empty">No port calls recorded.</div>';return;}
  el.innerHTML='<div class="data-card"><table><thead><tr><th>Date</th><th>Vessel</th><th>Port</th><th>Arrival</th><th>Departure</th><th>Agent</th><th>Total</th><th></th></tr></thead><tbody>'+records.slice().reverse().map(function(p){return '<tr><td style="font-family:var(--fm);font-size:10px">'+fmtDate(p.date)+'</td><td><strong>'+vname(p.vessel)+'</strong></td><td>'+p.port+'</td><td style="font-size:10px">'+fmtDate(p.arrival)+'</td><td style="font-size:10px">'+fmtDate(p.departure)+'</td><td style="font-size:10px">'+(p.agent||'')+'</td><td style="font-family:var(--fm);font-weight:700">Rs '+(p.total||0).toLocaleString('en-IN')+'</td><td><button class="btn btn-outline btn-sm" style="font-size:9px\" onclick=\"editPortDue(this.dataset.id)\" data-id=\"'+p.id+'\">Edit</button></td></tr>';}).join('')+'</tbody></table></div>';
}
function editPortDue(id){var p=(DB.portDues||[]).find(function(x){return x.id===id;});if(!p)return;openNewPortDue();setTimeout(function(){document.getElementById('pd-id').value=p.id;document.getElementById('pd-modal-title').textContent='Edit Port Call';['date','vessel','port','arrival','departure','agent','invoice','rem'].forEach(function(k){var el=document.getElementById('pd-'+k);if(el)el.value=p[k]||'';});['dues','pilotage','towage','anchorage','agency','other'].forEach(function(k){var el=document.getElementById('pd-'+k);if(el)el.value=p[k]||0;});calcPDTotal();},100);}
function exportPortDuesExcel(){if(!window.XLSX){uiAlert('Excel not loaded');return;}var r=DB.portDues||[];if(!r.length){uiAlert('No records');return;}var hdr=['Date','Vessel','Port','Arrival','Departure','Port Dues','Pilotage','Towage','Anchorage','Agency','Other','Total','Agent','Invoice'];var rows=r.map(function(p){return[p.date,vname(p.vessel),p.port,p.arrival,p.departure,p.dues||0,p.pilotage||0,p.towage||0,p.anchorage||0,p.agency||0,p.other||0,p.total||0,p.agent||'',p.invoice||''];});var wb=window.XLSX.utils.book_new();window.XLSX.utils.book_append_sheet(wb,window.XLSX.utils.aoa_to_sheet([hdr].concat(rows)),'Port Dues');window.XLSX.writeFile(wb,'PortDues.xlsx');toast('Exported');}
PAGE_TITLES['port-dues']='Port Dues & Port Calls';PAGE_HOOKS['port-dues']='renderPortDues';

/* SPARES */
if(!DB.spares)DB.spares=[];

/* ---- Stock movement modal ---- */
function openStockMove(spareId) {
  var s = (DB.spares||[]).find(function(x){ return x.id===spareId; });
  if (!s) return;
  var vesselOpts = (DB.vessels||[]).map(function(v){ return '<option value="'+v.id+'">'+v.name+'</option>'; }).join('');
  var coOpts = (DB.companies||[]).map(function(c){ return '<option value="'+(c.name||'').replace(/"/g,'')+'">'+c.name+(c.tag?' ('+c.tag+')':'')+'</option>'; }).join('');
  var m = document.createElement('div');
  m.className = 'overlay on';
  m.innerHTML = '<div class="modal" style="max-width:480px">'
    + '<div class="modal-hdr"><div class="modal-title">Stock Movement — ' + s.name + '</div>'
    + '<button class="modal-close" onclick="this.closest(\'.overlay\').remove()">✕</button></div>'
    + '<div style="font-size:11px;color:var(--t3);margin-bottom:10px">Current stock: <b style="color:var(--t1)">' + (s.qty||0) + ' ' + (s.unit||'Nos') + '</b> on ' + vname(s.vessel) + '</div>'
    + '<div class="fg"><label class="fl">Movement Type</label><select class="fi" id="sm-type" onchange="stockMoveTypeChange()">'
      + '<option value="Receipt">Receipt (stock in)</option>'
      + '<option value="Consumption">Consumption (used)</option>'
      + '<option value="Transfer">Transfer to own vessel</option>'
      + '<option value="IC-Issue">Issue to sister/parent company</option>'
      + '<option value="IC-Receipt">Receipt from sister/parent company</option>'
      + '<option value="Adjustment">Stock adjustment</option>'
      + '</select></div>'
    + '<div class="fr2"><div class="fg"><label class="fl">Quantity</label><input class="fi" id="sm-qty" type="number" placeholder="0"/></div>'
      + '<div class="fg"><label class="fl">Date</label><input class="fi" id="sm-date" type="date" value="'+today()+'"/></div></div>'
    + '<div class="fg" id="sm-tovessel-wrap" style="display:none"><label class="fl">Transfer to vessel</label><select class="fi" id="sm-tovessel">'+vesselOpts+'</select></div>'
    + '<div class="fg" id="sm-company-wrap" style="display:none"><label class="fl">Company</label><select class="fi" id="sm-company">'+coOpts+'</select></div>'
    + '<div class="fr2" id="sm-charge-wrap" style="display:none"><div class="fg"><label class="fl">Basis</label><select class="fi" id="sm-mode" onchange="stockMoveModeChange()"><option value="Free">Free (group sharing)</option><option value="Loan">Loan (return expected)</option><option value="Chargeable">Chargeable</option></select></div>'
      + '<div class="fg" id="sm-value-wrap" style="display:none"><label class="fl">Value (₹)</label><input class="fi" id="sm-value" type="number" placeholder="0"/></div></div>'
    + '<div class="fg" id="sm-adjust-wrap" style="display:none"><label class="fl">Adjust direction</label><select class="fi" id="sm-adjustSign"><option value="+">Add (+) found extra</option><option value="-">Remove (−) damaged/lost</option></select></div>'
    + '<div class="fr2"><div class="fg"><label class="fl">Reference</label><input class="fi" id="sm-ref" placeholder="DN/MDN/IC ref"/></div>'
      + '<div class="fg"><label class="fl">Remarks</label><input class="fi" id="sm-rem" placeholder="optional"/></div></div>'
    + '<input type="hidden" id="sm-spareid" value="'+s.id+'"/>'
    + '<div style="display:flex;gap:10px;margin-top:14px"><button class="btn btn-ghost" style="flex:1" onclick="this.closest(\'.overlay\').remove()">Cancel</button>'
      + '<button class="btn btn-primary" style="flex:2" onclick="submitStockMove()">Record Movement</button></div>'
    + '</div>';
  document.body.appendChild(m);
}
function stockMoveTypeChange() {
  var t = (document.getElementById('sm-type')||{}).value;
  var show = function(id,on){ var el=document.getElementById(id); if(el) el.style.display = on?'':'none'; };
  show('sm-tovessel-wrap', t==='Transfer');
  show('sm-company-wrap', t==='IC-Issue'||t==='IC-Receipt');
  show('sm-charge-wrap', t==='IC-Issue'||t==='IC-Receipt');
  show('sm-adjust-wrap', t==='Adjustment');
  stockMoveModeChange();
}
function stockMoveModeChange() {
  var mode = (document.getElementById('sm-mode')||{}).value;
  var el = document.getElementById('sm-value-wrap');
  if (el) el.style.display = (mode==='Chargeable') ? '' : 'none';
}
function submitStockMove() {
  var move = recordStockMove({
    spareId: val('sm-spareid'), type: val('sm-type'), qty: num('sm-qty'), date: val('sm-date'),
    toVessel: val('sm-tovessel'), company: val('sm-company'), mode: val('sm-mode'),
    value: num('sm-value'), adjustSign: val('sm-adjustSign'), ref: val('sm-ref'), rem: val('sm-rem')
  });
  if (!move) return;
  var ov = document.querySelector('.overlay.on'); if (ov) ov.remove();
  if (typeof renderSpares==='function') renderSpares();
  if (typeof updateBadges==='function') updateBadges();
  audit('Stock '+move.type+': '+move.item+' × '+move.qty+(move.company?' ['+move.company+']':''), 'var(--accent)');
  toast('Movement recorded ✓');
}

/* ---- Stock card (movement history) ---- */
function showStockCard(spareId) {
  var s = (DB.spares||[]).find(function(x){ return x.id===spareId; });
  if (!s) return;
  var moves = stockCard(spareId);
  var rows = moves.map(function(m){
    var sign = m.delta>0?'+':(m.delta<0?'−':'±');
    var c = m.delta>0?'var(--ok)':(m.delta<0?'var(--err)':'var(--t3)');
    var detail = m.type==='Transfer' ? '→ '+vname(m.toVessel) : (m.company||'');
    return '<tr><td style="font-size:9px">'+fmtDate(m.date)+'</td><td>'+m.type+'</td>'
      + '<td style="text-align:right;color:'+c+';font-weight:700">'+sign+m.qty+'</td>'
      + '<td style="font-size:10px">'+detail+(m.mode?' ['+m.mode+(m.value?' ₹'+fmt(m.value):'')+']':'')+'</td>'
      + '<td style="font-size:9px;color:var(--t3)">'+(m.ref||'')+'<br>'+(m.by||'')+'</td></tr>';
  }).join('');
  var m = document.createElement('div');
  m.className='overlay on';
  m.innerHTML = '<div class="modal modal-wide" style="max-width:620px;max-height:88vh;overflow-y:auto">'
    + '<div class="modal-hdr"><div class="modal-title">📋 Stock Card — '+s.name+'</div>'
    + '<button class="modal-close" onclick="this.closest(\'.overlay\').remove()">✕</button></div>'
    + '<div style="font-size:12px;margin-bottom:10px">Current: <b>'+(s.qty||0)+' '+(s.unit||'Nos')+'</b> on '+vname(s.vessel)+' · Value: <b>'+fmtMoney((s.qty||0)*(s.cost||0))+'</b></div>'
    + '<table style="width:100%;font-size:11px"><thead><tr><th>Date</th><th>Type</th><th style="text-align:right">Qty</th><th>Detail</th><th>Ref / By</th></tr></thead><tbody>'
    + (rows||'<tr><td colspan=5 class=empty>No movements yet</td></tr>')+'</tbody></table></div>';
  document.body.appendChild(m);
}

/* ---- Inter-company statement ---- */

/* ---- Parts by Vendor: which part is supplied by whom ---- */
function showPartsByVendor() {
  // group spares by supplier
  var byVendor = {};
  (DB.spares||[]).forEach(function(s){
    var v = (s.supplier||'Unassigned').trim() || 'Unassigned';
    if (!byVendor[v]) byVendor[v] = [];
    byVendor[v].push(s);
  });
  var vendors = Object.keys(byVendor).sort();
  var sections = vendors.map(function(v){
    var items = byVendor[v];
    var rows = items.map(function(s){
      var inv = s.invoiceData ? '<a href="'+s.invoiceData+'" target="_blank" download="'+(s.invoiceFile||'invoice')+'" style="color:var(--accent)">📎 '+(s.invNo||'invoice')+'</a>' : (s.invNo||'—');
      return '<tr><td style="font-weight:600">'+s.name+'</td>'
        + '<td style="font-size:10px">'+(s.partno||'—')+'</td>'
        + '<td>'+vname(s.vessel)+'</td>'
        + '<td style="text-align:right">'+(s.qty||0)+' '+(s.unit||'')+'</td>'
        + '<td style="text-align:right">'+fmtMoney(s.cost||0)+'</td>'
        + '<td style="font-size:10px">'+inv+'</td></tr>';
    }).join('');
    var vstat = (typeof vendorStats==='function') ? vendorStats(v) : null;
    return '<div style="margin-bottom:16px">'
      + '<div style="display:flex;justify-content:space-between;align-items:center;background:var(--s3);padding:8px 12px;border-radius:8px 8px 0 0">'
      + '<div style="font-size:13px;font-weight:700;color:var(--t1)">🏷 '+v+'</div>'
      + '<div style="font-size:10px;color:var(--t3)">'+items.length+' part(s)'+(vstat&&vstat.totalSpend?' · lifetime spend '+fmtMoney(vstat.totalSpend):'')+'</div></div>'
      + '<table style="width:100%;font-size:11px"><thead><tr><th>Part</th><th>Part No.</th><th>Vessel</th><th style="text-align:right">Qty</th><th style="text-align:right">Unit Cost</th><th>Invoice</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
  }).join('');

  var m = document.createElement('div');
  m.className='overlay on';
  m.innerHTML = '<div class="modal modal-wide" style="max-width:760px;max-height:88vh;overflow-y:auto">'
    + '<div class="modal-hdr"><div class="modal-title">🏷 Parts by Vendor — who supplies what</div>'
    + '<button class="modal-close" onclick="this.closest(\'.overlay\').remove()">✕</button></div>'
    + (sections || '<div class="empty">No stock items yet.</div>')
    + '</div>';
  document.body.appendChild(m);
}

function showInterCompanyStatement() {
  var stmt = interCompanyStatement();
  var rows = stmt.map(function(b){
    var netC = b.net>0?'var(--ok)':(b.net<0?'var(--err)':'var(--t3)');
    var netTxt = b.net>0 ? fmtMoney(b.net)+' owed to us' : b.net<0 ? fmtMoney(-b.net)+' we owe' : '—';
    return '<tr><td style="font-weight:600">'+b.company+'</td>'
      + '<td style="text-align:center">'+b.issuedCount+'</td>'
      + '<td style="text-align:right">'+fmtMoney(b.issuedVal)+'</td>'
      + '<td style="text-align:center">'+b.receivedCount+'</td>'
      + '<td style="text-align:right">'+fmtMoney(b.receivedVal)+'</td>'
      + '<td style="text-align:right;color:'+netC+';font-weight:700">'+netTxt+'</td></tr>';
  }).join('');
  var m = document.createElement('div');
  m.className='overlay on';
  m.innerHTML = '<div class="modal modal-wide" style="max-width:680px;max-height:88vh;overflow-y:auto">'
    + '<div class="modal-hdr"><div class="modal-title">🔄 Inter-Company Material Statement</div>'
    + '<button class="modal-close" onclick="this.closest(\'.overlay\').remove()">✕</button></div>'
    + '<div style="font-size:11px;color:var(--t3);margin-bottom:10px">Chargeable transfers only count toward the net balance. Free/loan transfers are tracked but not valued.</div>'
    + '<table style="width:100%;font-size:11px"><thead><tr><th>Company</th><th style="text-align:center">Issued</th><th style="text-align:right">Issued ₹</th><th style="text-align:center">Recd</th><th style="text-align:right">Recd ₹</th><th style="text-align:right">Net</th></tr></thead><tbody>'
    + (rows||'<tr><td colspan=6 class=empty>No inter-company transfers recorded yet</td></tr>')+'</tbody></table></div>';
  document.body.appendChild(m);
}

function openNewSpare(){
  document.getElementById('sp-id').value='';document.getElementById('sp-modal-title').textContent='Add Item';
  var vsel=document.getElementById('sp-vessel');vsel.innerHTML='<option value="">Select...</option><option value="general">General/Shore</option>'+(DB.vessels||[]).map(function(v){return '<option value="'+v.id+'">'+v.name+'</option>';}).join('');
  ['sp-name','sp-partno','sp-location','sp-qty','sp-min','sp-cost','sp-supplier','sp-rem','sp-invno','sp-invdate'].forEach(function(id){var el=document.getElementById(id);if(el)el.value='';});
  document.getElementById('sp-cat').value='';document.getElementById('sp-unit').value='Nos';document.getElementById('sp-last-replen').value='';
  populateSpareVendorSelect('');
  fillSpareCategorySelect();
  var ife=document.getElementById('sp-invfile');if(ife)ife.value='';
  var ifx=document.getElementById('sp-invfile-existing');if(ifx)ifx.textContent='';
  window._spareInvoiceExisting=null;
  var prev=document.getElementById('sp-status-preview');if(prev)prev.style.display='none';_doOpenModal('m-spare');
}
function populateSpareVendorSelect(selected){
  var sel=document.getElementById('sp-supplier-sel'); if(!sel) return;
  sel.innerHTML='<option value="">— Select Vendor —</option>'+(DB.vendors||[]).map(function(v){return '<option value="'+(v.name||'').replace(/"/g,'')+'"'+(v.name===selected?' selected':'')+'>'+v.name+(v.cat?' ('+v.cat+')':'')+'</option>';}).join('');
}
function onSpareVendorChange(){
  var sel=document.getElementById('sp-supplier-sel'); var txt=document.getElementById('sp-supplier');
  if(sel && txt && sel.value){ txt.value=sel.value; }
}
function checkSpareStatus(){
  var qty=parseFloat((document.getElementById('sp-qty')||{}).value)||0;var min=parseFloat((document.getElementById('sp-min')||{}).value)||0;
  var el=document.getElementById('sp-status-preview');if(!el)return;if(min===0){el.style.display='none';return;}
  el.style.display='block';
  if(qty===0){el.style.color='#dc2626';el.textContent='Out of Stock';}
  else if(qty<=min){el.style.color='#d97706';el.textContent='Low Stock ('+qty+' / min '+min+')';}
  else{el.style.color='#16a34a';el.textContent='Adequate Stock';}
}
function saveSpare(){
  try{
    var name=(document.getElementById('sp-name').value||'').trim();var cat=document.getElementById('sp-cat').value;var vessel=document.getElementById('sp-vessel').value;
    if(!name){uiAlert('Enter item name');return;}if(!cat){uiAlert('Select category');return;}if(!vessel){uiAlert('Select vessel');return;}
    function gv(id){return(document.getElementById(id)||{}).value||'';}function gn(id){return parseFloat(gv(id))||0;}
    var qty=gn('sp-qty'),min=gn('sp-min'),status=qty===0?'out':qty<=min&&min>0?'low':'ok';
    var editId=document.getElementById('sp-id').value;
    var rec=meta({id:editId||uid(),name,cat,vessel,qty,min,status,partno:gv('sp-partno'),equipment:gv('sp-equipment'),location:gv('sp-location'),unit:gv('sp-unit'),cost:gn('sp-cost'),supplier:gv('sp-supplier'),lastReplen:gv('sp-last-replen'),rem:gv('sp-rem'),critical:gv('sp-critical')==='yes',reqQty:gn('sp-reqQty'),rhInterval:gn('sp-rhInterval'),invNo:gv('sp-invno'),invDate:gv('sp-invdate'),batchNo:gv('sp-batch'),expiry:gv('sp-expiry')});
    // preserve existing invoice if editing and no new file
    if(editId){var _old=(DB.spares||[]).find(function(s){return s.id===editId;});if(_old&&_old.invoiceData){rec.invoiceData=_old.invoiceData;rec.invoiceFile=_old.invoiceFile;rec.invoiceStorage=_old.invoiceStorage;rec.invoicePath=_old.invoicePath;}}
    var _invFileEl=document.getElementById('sp-invfile');
    var _invFile=_invFileEl&&_invFileEl.files&&_invFileEl.files[0]?_invFileEl.files[0]:null;
    function _finishSpare(){
      if(rec.supplier) findOrCreateVendor(rec.supplier,{cat:guessVendorCat(rec.name),source:'stock item'});
      DB.spares=DB.spares||[];if(editId){var idx=DB.spares.findIndex(function(s){return s.id===editId;});if(idx>=0)DB.spares[idx]=rec;else DB.spares.push(rec);}else DB.spares.push(rec);
      saveDB();closeModal('m-spare');renderSpares();
      var low=(DB.spares||[]).filter(function(s){return s.status==='low'||s.status==='out';}).length;
      var nb=document.getElementById('nb-spares');if(nb)nb.textContent=low||'';
      audit('Spare '+(editId?'updated':'added')+': '+name+(rec.supplier?' — '+rec.supplier:''),'var(--ok)');toast('Saved: '+name);
    }
    if(_invFile){
      if(FB_READY&&FB_STORAGE)toast('Uploading invoice…');
      uploadAttachment(_invFile,'spares/'+vessel+'/invoices',function(result){
        if(result){rec.invoiceData=result.url;rec.invoiceFile=result.name;rec.invoiceStorage=result.storage;rec.invoicePath=result.path;}
        _finishSpare();
      });
      return;
    }
    _finishSpare();
  }catch(e){uiAlert('Error: '+e.message);}
}

/* Intelligence panels for the spares page: reorder, forecast, critical compliance */
function buildSparePanels() {
  var html = '';
  var isAdmin = CU && (CU.role==='admin'||CU.role==='master');

  // A. Reorder candidates
  var cands = reorderCandidates();
  if (cands.length) {
    html += '<div class="data-card" style="margin-bottom:12px;border-left:3px solid var(--warn)">'
      + '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px">'
      + '<div><div style="font-size:13px;font-weight:700;color:var(--t1)">📉 ' + cands.length + ' item(s) below minimum stock</div>'
      + '<div style="font-size:10px;color:var(--t3)">' + cands.slice(0,5).map(function(s){return s.name+' ('+(s.qty||0)+'/'+(s.min||0)+')';}).join(' · ') + (cands.length>5?' …':'') + '</div></div>'
      + (isAdmin ? '<button class="btn btn-primary btn-sm" onclick="autoRaiseReorders()">⚡ Auto-Raise Reorders</button>' : '')
      + '</div></div>';
  }

  // B. Consumables forecast (running-hours based)
  var forecasts = [];
  (DB.spares||[]).forEach(function(s){
    if (s.rhInterval && Number(s.rhInterval)>0) {
      var f = forecastConsumable(s);
      if (f) forecasts.push({ s:s, f:f });
    }
  });
  forecasts.sort(function(a,b){ return a.f.daysLeft - b.f.daysLeft; });
  if (forecasts.length) {
    html += '<div class="data-card" style="margin-bottom:12px"><div class="data-card-hdr"><div class="data-card-title">⛽ Consumables Forecast (from running hours)</div></div>'
      + '<table style="width:100%;font-size:11px"><thead><tr><th>Item</th><th>Vessel</th><th style="text-align:right">Run hrs/day</th><th style="text-align:right">Hrs left</th><th style="text-align:right">Est. due</th></tr></thead><tbody>'
      + forecasts.map(function(o){
          var c = o.f.daysLeft<=7 ? 'var(--err)' : o.f.daysLeft<=14 ? 'var(--warn)' : 'var(--ok)';
          return '<tr><td style="font-weight:600">'+o.s.name+'</td><td>'+vname(o.s.vessel)+'</td>'
            + '<td style="text-align:right">'+o.f.dailyHours+'</td>'
            + '<td style="text-align:right">'+o.f.hoursLeft+'</td>'
            + '<td style="text-align:right;color:'+c+';font-weight:700">'+(o.f.daysLeft<=0?'OVERDUE':'~'+o.f.daysLeft+'d')+'</td></tr>';
        }).join('')
      + '</tbody></table></div>';
  }

  // C. Critical spares compliance
  var crit = criticalSparesStatus();
  if (crit.length) {
    var shortfalls = crit.filter(function(c){ return !c.ok; });
    html += '<div class="data-card" style="margin-bottom:12px'+(shortfalls.length?';border-left:3px solid var(--err)':'')+'"><div class="data-card-hdr"><div class="data-card-title">⚓ Critical Spares (class-required)</div>'
      + '<span style="font-size:10px;font-weight:700;color:'+(shortfalls.length?'var(--err)':'var(--ok)')+'">'+(shortfalls.length?shortfalls.length+' shortfall(s)':'All compliant ✓')+'</span></div>'
      + '<table style="width:100%;font-size:11px"><thead><tr><th>Item</th><th>Vessel</th><th style="text-align:center">Required</th><th style="text-align:center">Onboard</th><th style="text-align:center">Status</th></tr></thead><tbody>'
      + crit.map(function(c){
          return '<tr><td style="font-weight:600">'+c.name+'</td><td>'+vname(c.vessel)+'</td>'
            + '<td style="text-align:center">'+c.required+'</td><td style="text-align:center">'+c.onboard+'</td>'
            + '<td style="text-align:center">'+(c.ok?'<span class="chip chip-ok">OK</span>':'<span class="chip chip-err">Short '+c.shortfall+'</span>')+'</td></tr>';
        }).join('')
      + '</tbody></table></div>';
  }

  return html;
}

function renderSpares(){
  var el=document.getElementById('spares-content');if(!el)return;DB.spares=DB.spares||[];
  try{fillSpareCategorySelect();}catch(e){}
  var vsel=document.getElementById('sp-vessel-filter');if(vsel&&vsel.options.length<=1)(DB.vessels||[]).forEach(function(v){var o=document.createElement('option');o.value=v.id;o.textContent=v.name;vsel.appendChild(o);});
  var vfil=(document.getElementById('sp-vessel-filter')||{}).value||'';var cfil=(document.getElementById('sp-cat-filter')||{}).value||'';var sfil=(document.getElementById('sp-status-filter')||{}).value||'';
  var records=DB.spares.filter(function(s){if(vfil&&s.vessel!==vfil)return false;if(cfil&&s.cat!==cfil)return false;if(sfil&&s.status!==sfil)return false;return true;});
  var low=(DB.spares||[]).filter(function(s){return s.status==='low'||s.status==='out';}).length;
  var nb=document.getElementById('nb-spares');if(nb)nb.textContent=low||'';
  var strip=document.getElementById('sp-summary');
  if(strip){var out=(DB.spares||[]).filter(function(s){return s.status==='out';}).length;strip.innerHTML=[{l:'Total Items',v:DB.spares.length,bg:'#f0fdf4',c:'#166534'},{l:'Low Stock',v:low,bg:low>0?'#fefce8':'#f8fafc',c:low>0?'#92400e':'#64748b'},{l:'Out of Stock',v:out,bg:out>0?'#fef2f2':'#f8fafc',c:out>0?'#dc2626':'#64748b'},{l:'Stock Value',v:fmtMoney(stockValuation()),bg:'#eff6ff',c:'#1d4ed8'}].map(function(s){return '<div style="background:'+s.bg+';border-radius:10px;padding:12px 14px"><div style="font-size:9px;font-weight:700;text-transform:uppercase;color:var(--t3);margin-bottom:4px">'+s.l+'</div><div style="font-size:16px;font-weight:800;color:'+s.c+'">'+s.v+'</div></div>';}).join('');}
  var SC={ok:'<span class="chip chip-ok">OK</span>',low:'<span class="chip chip-warn">Low</span>',out:'<span class="chip chip-err">Out</span>'};
  var _panels = buildSparePanels();
  if(!records.length){el.innerHTML=_panels+'<div class="empty">No inventory. Click Add Item to start.</div>';return;}
  el.innerHTML=_panels+'<div class="data-card"><table><thead><tr><th>Item</th><th>Part No.</th><th>Category</th><th>Vessel</th><th>Stock</th><th>Min</th><th>Unit</th><th>Status</th><th>Supplier</th><th></th></tr></thead><tbody>'+records.map(function(s){return '<tr><td style="font-weight:600;font-size:11px">'+s.name+'</td><td style="font-size:10px">'+(s.partno||'')+'</td><td style="font-size:10px">'+s.cat+'</td><td style="font-size:10px">'+vname(s.vessel)+'</td><td style="font-family:var(--fm);font-weight:700">'+s.qty+'</td><td style="font-size:10px">'+(s.min||0)+'</td><td style="font-size:9px">'+(s.unit||'Nos')+'</td><td>'+(SC[s.status]||'')+'</td><td style="font-size:10px">'+(s.supplier||'')+(s.invoiceData?' <a href="'+s.invoiceData+'" target="_blank" title="Invoice on file" style="text-decoration:none">📎</a>':'')+'</td><td style="white-space:nowrap"><button class="btn btn-primary btn-sm" style="font-size:9px" onclick="openStockMove(\''+s.id+'\')">Move</button> <button class="btn btn-ghost btn-sm" style="font-size:9px" onclick="showStockCard(\''+s.id+'\')">Card</button> <button class="btn btn-outline btn-sm" style="font-size:9px" onclick="editSpare(\''+s.id+'\')">Edit</button></td></tr>';}).join('')+'</tbody></table></div>';
}
function editSpare(id){var s=(DB.spares||[]).find(function(x){return x.id===id;});if(!s)return;openNewSpare();setTimeout(function(){document.getElementById('sp-id').value=s.id;document.getElementById('sp-modal-title').textContent='Edit Item';['name','partno','cat','vessel','location','unit','supplier','rem','equipment'].forEach(function(k){var el=document.getElementById('sp-'+k);if(el)el.value=s[k]||'';});var _bn=document.getElementById('sp-batch');if(_bn)_bn.value=s.batchNo||'';var _ex=document.getElementById('sp-expiry');if(_ex)_ex.value=s.expiry||'';var _in=document.getElementById('sp-invno');if(_in)_in.value=s.invNo||'';var _id=document.getElementById('sp-invdate');if(_id)_id.value=s.invDate||'';['qty','min','cost','reqQty','rhInterval'].forEach(function(k){var el=document.getElementById('sp-'+k);if(el)el.value=s[k]||0;});document.getElementById('sp-last-replen').value=s.lastReplen||'';var sc=document.getElementById('sp-critical');if(sc)sc.value=s.critical?'yes':'';
  ['invno','invdate'].forEach(function(k){var el=document.getElementById('sp-'+k);if(el)el.value=s[k==='invno'?'invNo':'invDate']||'';});
  populateSpareVendorSelect(s.supplier||'');
  var ifx=document.getElementById('sp-invfile-existing');if(ifx)ifx.innerHTML=s.invoiceData?('📎 '+(s.invoiceFile||'invoice on file')+' — upload to replace'):'';
  window._spareInvoiceExisting=s.invoiceData||null;
  checkSpareStatus();},100);}
function exportSparesExcel(){if(!window.XLSX){uiAlert('Excel not loaded');return;}var r=DB.spares||[];if(!r.length){uiAlert('No items');return;}var hdr=['Item','Part No.','Category','Vessel','Qty','Min','Unit','Status','Cost','Value','Supplier','Last Replen','Location'];var rows=r.map(function(s){return[s.name,s.partno||'',s.cat,vname(s.vessel),s.qty,s.min||0,s.unit||'Nos',s.status,s.cost||0,(s.qty||0)*(s.cost||0),s.supplier||'',s.lastReplen||'',s.location||''];});var wb=window.XLSX.utils.book_new();window.XLSX.utils.book_append_sheet(wb,window.XLSX.utils.aoa_to_sheet([hdr].concat(rows)),'Inventory');window.XLSX.writeFile(wb,'Spares.xlsx');toast('Exported');}
PAGE_TITLES['spares']='Spares & Inventory';PAGE_HOOKS['spares']='renderSpares';
PAGE_TITLES['financials']='Financial Dashboard';PAGE_HOOKS['financials']='renderFinancials';
PAGE_TITLES['doccenter']='Document Center';PAGE_HOOKS['doccenter']='renderDocCenter';
PAGE_TITLES['reports']='Reports & Export';PAGE_HOOKS['reports']='renderReports';
PAGE_TITLES['compliance']='Compliance Uploads';PAGE_HOOKS['compliance']='renderCompliance';
PAGE_TITLES['seclog']='Security Log';PAGE_HOOKS['seclog']='renderSecurityLog';
PAGE_TITLES['drydock']='Drydock Records';PAGE_HOOKS['drydock']='renderDrydocks';
PAGE_TITLES['equip-register']='Equipment In/Out';PAGE_HOOKS['equip-register']='renderEquipRegister';
PAGE_TITLES['part-specs']='Parts Spec';PAGE_HOOKS['part-specs']='renderPartSpecs';

/* MONTHLY REPORT */
function generateMonthlyReport(){
  var month=(document.getElementById('mr-month')||{}).value;if(!month){uiAlert('Select a month');return;}
  var vessel=(document.getElementById('monthrep-vessel')||{}).value||'';
  var el=document.getElementById('monthly-report-content');if(!el)return;
  var parts=month.split('-');var yr=parseInt(parts[0]);var mo=parseInt(parts[1]);
  var label=new Date(yr,mo-1,1).toLocaleDateString('en-IN',{month:'long',year:'numeric'});
  function inMonth(item){if(!item.date)return false;var p=item.date.split('-');return parseInt(p[0])===yr&&parseInt(p[1])===mo&&(!vessel||!item.vessel||item.vessel===vessel);}
  var voyages=(DB.voyages||[]).filter(inMonth);var expenses=(DB.expenses||[]).filter(inMonth);
  var portDues=(DB.portDues||[]).filter(inMonth);var incidents=(DB.incidents||[]).filter(inMonth);var drills=(DB.drillRecords||[]).filter(inMonth);
  var totalExp=expenses.reduce(function(a,e){return a+(e.total||0);},0);var totalDues=portDues.reduce(function(a,p){return a+(p.total||0);},0);
  function sec(title,rows,headers){if(!rows.length)return '';return '<div style="padding:14px 20px;border-bottom:1px solid var(--b2)"><div style="font-size:10px;font-weight:700;color:var(--accent);text-transform:uppercase;letter-spacing:.7px;margin-bottom:8px">'+title+'</div><table style="width:100%;border-collapse:collapse;font-size:11px"><thead><tr>'+headers.map(function(h){return '<th style="text-align:left;padding:4px 8px;border-bottom:1px solid var(--b2);font-size:10px;color:var(--t3)">'+h+'</th>';}).join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';}
  el.innerHTML='<div id="mr-printable" style="background:var(--bg1);border-radius:12px;border:1px solid var(--b2)">' +
    '<div style="background:linear-gradient(135deg,#0B2545,#1a3d6e);color:#fff;padding:18px 22px;border-radius:12px 12px 0 0"><div style="font-size:17px;font-weight:800">Monthly Operations Report</div><div style="font-size:12px;opacity:.75">'+label+(vessel?' — '+vname(vessel):' — All Vessels')+'</div></div>' +
    '<div style="padding:16px 20px;display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px;border-bottom:1px solid var(--b2)">' +
    [{l:'Voyages',v:voyages.length,c:'#1d4ed8'},{l:'Port Calls',v:portDues.length,c:'#0369a1'},{l:'Incidents',v:incidents.length,c:incidents.length?'#dc2626':'#166534'},{l:'Drills',v:drills.length,c:'#7c3aed'},{l:'Expenses',v:'Rs '+totalExp.toLocaleString('en-IN'),c:'#b45309'},{l:'Port Dues',v:'Rs '+totalDues.toLocaleString('en-IN'),c:'#0369a1'}].map(function(s){return '<div style="background:var(--bg2);border-radius:8px;padding:10px 12px"><div style="font-size:9px;font-weight:700;text-transform:uppercase;color:var(--t3);margin-bottom:3px">'+s.l+'</div><div style="font-size:14px;font-weight:800;color:'+s.c+'">'+s.v+'</div></div>';}).join('') +
    '</div>' +
    sec('Voyages ('+voyages.length+')',voyages.map(function(v){return '<tr><td style="padding:4px 8px">'+fmtDate(v.date)+'</td><td style="padding:4px 8px">'+vname(v.vessel)+'</td><td style="padding:4px 8px">'+(v.from||'')+'to'+(v.to||'')+'</td><td style="padding:4px 8px">'+(v.status||'')+'</td></tr>';}),['Date','Vessel','Route','Status'])+
    sec('Port Calls ('+portDues.length+')',portDues.map(function(p){return '<tr><td style="padding:4px 8px">'+fmtDate(p.date)+'</td><td style="padding:4px 8px">'+vname(p.vessel)+'</td><td style="padding:4px 8px">'+p.port+'</td><td style="padding:4px 8px;font-family:var(--fm)">Rs '+(p.total||0).toLocaleString('en-IN')+'</td></tr>';}),['Date','Vessel','Port','Total'])+
    sec('Expenses ('+expenses.length+')',expenses.map(function(e){return '<tr><td style="padding:4px 8px">'+fmtDate(e.date)+'</td><td style="padding:4px 8px">'+e.cat+'</td><td style="padding:4px 8px">'+e.desc+'</td><td style="padding:4px 8px;font-family:var(--fm)">Rs '+(e.total||0).toLocaleString('en-IN')+'</td></tr>';}),['Date','Category','Description','Amount'])+
    sec('Incidents ('+incidents.length+')',incidents.map(function(i){return '<tr><td style="padding:4px 8px">'+fmtDate(i.date)+'</td><td style="padding:4px 8px">'+vname(i.vessel)+'</td><td style="padding:4px 8px">'+i.type+'</td><td style="padding:4px 8px">'+i.severity+'</td></tr>';}),['Date','Vessel','Type','Severity'])+
    sec('Drills ('+drills.length+')',drills.map(function(d){return '<tr><td style="padding:4px 8px">'+fmtDate(d.date)+'</td><td style="padding:4px 8px">'+vname(d.vessel)+'</td><td style="padding:4px 8px">'+d.type+'</td><td style="padding:4px 8px">'+d.result+'</td></tr>';}),['Date','Vessel','Drill','Result'])+
    '</div>';
}
function printMonthlyReport(){var el=document.getElementById('mr-printable');if(!el){uiAlert('Generate report first');return;}var w=window.open();w.document.write('<html><head><title>TugWatch — Marine Fleet Operations OS</title><style>body{font-family:Arial,sans-serif;font-size:12px}table{width:100%;border-collapse:collapse}th,td{padding:5px 8px;border:1px solid #ddd}th{background:#f0f2f5}</style></head><body>');w.document.write(el.outerHTML);w.document.write('</body></html>');w.document.close();setTimeout(function(){w.print();},400);}
function renderMonthlyReport(){
  var vsel=document.getElementById('monthrep-vessel');if(vsel&&vsel.options.length<=1)(DB.vessels||[]).forEach(function(v){var o=document.createElement('option');o.value=v.id;o.textContent=v.name;vsel.appendChild(o);});
  var mr=document.getElementById('mr-month');if(mr&&!mr.value)mr.value=today().slice(0,7);
}
PAGE_TITLES['monthly-report']='Monthly Operations Report';PAGE_HOOKS['monthly-report']='renderMonthlyReport';

/* BACKUP */
function exportFullBackup(){
  var b={version:'tugwatch-v6',exportedAt:new Date().toISOString(),exportedBy:CU?CU.name:'unknown',data:DB};
  var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(b,null,2)],{type:'application/json'}));a.download='TugWatch_Backup_'+today()+'.json';a.click();
  audit('Backup exported','var(--ok)');toast('Backup downloaded');
}
function renderStorageInfo(){
  var el=document.getElementById('storage-usage-info');if(!el)return;
  try{var str=localStorage.getItem('tugwatch_db_v6')||localStorage.getItem('tugwatch_v6')||'';var kb=Math.round(str.length/1024);var pct=Math.round(kb/5120*100);var docs=Object.keys(DB).reduce(function(a,k){return a+(Array.isArray(DB[k])?DB[k].length:0);},0);el.innerHTML='<strong>Used:</strong> '+kb+' KB / 5,120 KB ('+pct+'%)<div style="height:6px;background:var(--b2);border-radius:3px;margin:5px 0"><div style="height:100%;width:'+Math.min(pct,100)+'%;background:'+(pct>80?'#dc2626':pct>50?'#f59e0b':'#22c55e')+';border-radius:3px"></div></div><strong>Records:</strong> '+docs+' total ('+(DB.vessels||[]).length+' vessels, '+(DB.crew||[]).length+' crew)<br><small style="color:var(--t3)">File uploads (base64) use the most space</small>';}catch(e){el.textContent='Could not read storage info';}
}
function renderBackup(){renderStorageInfo();var el=document.getElementById('fb-sync-status');if(el)el.textContent=FB_READY?'Firebase: Connected':'Firebase: Not connected';}
PAGE_TITLES['trash']='Recycle Bin';PAGE_HOOKS['trash']='renderTrash';
PAGE_TITLES['backup']='Backup & Data Management';PAGE_HOOKS['backup']='renderBackup';

if(!DB.portDues)DB.portDues=[];if(!DB.spares)DB.spares=[];




