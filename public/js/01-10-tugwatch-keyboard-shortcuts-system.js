/* ══════════════════════════════════════════════════════════════
   TUGWATCH KEYBOARD SHORTCUTS SYSTEM
   Built-in shortcuts + custom shortcuts via MCC
══════════════════════════════════════════════════════════════ */

/* ── DEFAULT SHORTCUTS ────────────────────────────────────────
   Format: { key, ctrl, shift, alt, meta, action, label, desc }
   action: 'navigate:page' | 'modal:id' | 'fn:functionName' | 'custom:fn'
─────────────────────────────────────────────────────────────── */
var TW_DEFAULT_SHORTCUTS = [
  // Navigation
  { key:'1', ctrl:true, shift:false, alt:false, action:'navigate:dashboard',    label:'Ctrl+1',       desc:'Go to Dashboard',        group:'Navigation' },
  { key:'2', ctrl:true, shift:false, alt:false, action:'navigate:vessels',       label:'Ctrl+2',       desc:'Go to Vessels',          group:'Navigation' },
  { key:'3', ctrl:true, shift:false, alt:false, action:'navigate:crew',          label:'Ctrl+3',       desc:'Go to Crew',             group:'Navigation' },
  { key:'4', ctrl:true, shift:false, alt:false, action:'navigate:certificates',  label:'Ctrl+4',       desc:'Go to Certificates',     group:'Navigation' },
  { key:'5', ctrl:true, shift:false, alt:false, action:'navigate:voyage',        label:'Ctrl+5',       desc:'Go to Voyages',          group:'Navigation' },
  { key:'6', ctrl:true, shift:false, alt:false, action:'navigate:maintenance',   label:'Ctrl+6',       desc:'Go to Maintenance',      group:'Navigation' },
  { key:'7', ctrl:true, shift:false, alt:false, action:'navigate:invoices',      label:'Ctrl+7',       desc:'Go to Invoices',         group:'Navigation' },
  { key:'8', ctrl:true, shift:false, alt:false, action:'navigate:expenses',      label:'Ctrl+8',       desc:'Go to Petty Cash',       group:'Navigation' },
  { key:'9', ctrl:true, shift:false, alt:false, action:'navigate:vault',         label:'Ctrl+9',       desc:'Go to Document Vault',   group:'Navigation' },
  // Search & UI
  { key:'k', ctrl:true, shift:false, alt:false, action:'fn:openSearchPanel',     label:'Ctrl+K',       desc:'Global Search',          group:'Search & UI' },
  { key:'/',  ctrl:false,shift:false,alt:false, action:'fn:openSearchPanel',     label:'/',            desc:'Quick Search',           group:'Search & UI' },
  { key:'?',  ctrl:false,shift:false,alt:false, action:'fn:openShortcutHelp',    label:'?',            desc:'Show this help',         group:'Search & UI' },
  { key:'Escape',ctrl:false,shift:false,alt:false,action:'fn:twEscapeAction',    label:'Esc',          desc:'Close modal / search',   group:'Search & UI' },
  { key:'t', ctrl:false,shift:false, alt:true,  action:'fn:toggleTheme',         label:'Alt+T',        desc:'Toggle dark/light mode', group:'Search & UI' },
  // Add actions
  { key:'n', ctrl:true, shift:false, alt:false, action:'fn:twNewAction',         label:'Ctrl+N',       desc:'New item on current page',group:'Actions' },
  { key:'s', ctrl:true, shift:false, alt:false, action:'fn:twSaveAction',        label:'Ctrl+S',       desc:'Save open form',         group:'Actions' },
  { key:'e', ctrl:true, shift:false, alt:false, action:'fn:twExportAction',      label:'Ctrl+E',       desc:'Export current page data',group:'Actions' },
  { key:'b', ctrl:true, shift:false, alt:false, action:'fn:exportFullBackup',    label:'Ctrl+B',       desc:'Download full backup',   group:'Actions' },
  // Quick nav
  { key:'ArrowLeft', ctrl:false,shift:false,alt:true,action:'fn:twNavBack',      label:'Alt+←',        desc:'Previous page in history',group:'Navigation' },
  { key:'ArrowRight',ctrl:false,shift:false,alt:true,action:'fn:twNavForward',   label:'Alt+→',        desc:'Next page in history',   group:'Navigation' },
];

// Page nav history for Alt+Arrow
var TW_NAV_HISTORY = [];
var TW_NAV_POS = -1;
var TW_TRACKING_NAV = true;

// Hook into navigate() to track history
var _twOrigNavigate = typeof navigate === 'function' ? navigate : null;
if (_twOrigNavigate) {
  navigate = function(page) {
    _twOrigNavigate(page);
    if (TW_TRACKING_NAV) {
      TW_NAV_HISTORY = TW_NAV_HISTORY.slice(0, TW_NAV_POS + 1);
      TW_NAV_HISTORY.push(page);
      if (TW_NAV_HISTORY.length > 20) TW_NAV_HISTORY.shift();
      TW_NAV_POS = TW_NAV_HISTORY.length - 1;
    }
  };
}

function twNavBack() {
  if (TW_NAV_POS > 0) {
    TW_NAV_POS--;
    TW_TRACKING_NAV = false;
    _twOrigNavigate(TW_NAV_HISTORY[TW_NAV_POS]);
    TW_TRACKING_NAV = true;
  }
}
function twNavForward() {
  if (TW_NAV_POS < TW_NAV_HISTORY.length - 1) {
    TW_NAV_POS++;
    TW_TRACKING_NAV = false;
    _twOrigNavigate(TW_NAV_HISTORY[TW_NAV_POS]);
    TW_TRACKING_NAV = true;
  }
}

/* Context-aware actions */
function twNewAction() {
  // Open "add" on the current active page
  var pg = document.querySelector('.page[style*="block"]')||document.querySelector('.page.on');
  if (!pg) return;
  var id = pg.id.replace('p-','');
  var newBtnMap = {
    vessels:'openModal(\'m-vessel\')', crew:'openModal(\'m-crew\')',
    certificates:'openModal(\'m-cert\')', maintenance:'openModal(\'m-maint\')',
    voyage:'openModal(\'m-voyage\')', expenses:'openNewExpense()',
    'port-dues':'openNewPortDue()', spares:'openNewSpare()',
    invoices:'openModal(\'m-invoice\')', companies:'openModal(\'m-company\')',
    vendors:'openModal(\'m-vendor\')', 'work-orders':'openModal(\'m-workorder\')',
    vehicles:'openModal(\'m-vehicle\')', crew:'openModal(\'m-crew\')',
  };
  if (newBtnMap[id]) {
    try { eval(newBtnMap[id]); } catch(e) {}
  } else {
    // Find first "Add" or "+" button on the page
    var btn = pg.querySelector('.btn-primary');
    if (btn) btn.click();
  }
}

function twSaveAction() {
  // Click the primary save button in any open modal
  var openModal = document.querySelector('.overlay.on .btn-primary');
  if (openModal) { openModal.click(); return; }
  // Or the primary button on current page if visible
  var pg = document.querySelector('.page[style*="block"]');
  if (pg) { var btn=pg.querySelector('.btn-primary'); if(btn) btn.click(); }
}

function twExportAction() {
  // Find Excel export button on current page
  var pg = document.querySelector('.page[style*="block"]');
  if (!pg) return;
  var excelBtn = pg.querySelector('[onclick*="Excel"],[onclick*="export"],[onclick*="Export"]');
  if (excelBtn) excelBtn.click();
  else toast('No export available on this page');
}

function twEscapeAction() {
  // Close any open modal first
  var openOv = document.querySelector('.overlay.on');
  if (openOv) { var id=openOv.id; if(id) closeModal(id); return; }
  // Close search
  if (typeof _searchOpen !== 'undefined' && _searchOpen) { closeSearchPanel(); return; }
}

/* ── SHORTCUT EXECUTOR ────────────────────────────────────────── */
function getAllShortcuts() {
  var custom = (DB.masterConfig && DB.masterConfig.customShortcuts) || [];
  return TW_DEFAULT_SHORTCUTS.concat(custom);
}

function matchShortcut(e) {
  // Don't fire shortcuts when typing in inputs
  var tag = (document.activeElement||{}).tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    // Only allow Escape and Ctrl+S in inputs
    if (e.key !== 'Escape' && !(e.ctrlKey && e.key === 's') && !(e.ctrlKey && e.key === 'k')) return null;
  }
  return getAllShortcuts().find(function(sc) {
    return sc.key === e.key &&
      !!sc.ctrl  === (e.ctrlKey  || e.metaKey) &&
      !!sc.shift  === e.shiftKey &&
      !!sc.alt    === e.altKey;
  }) || null;
}

function executeShortcut(sc) {
  if (!sc || !sc.action) return;
  var parts = sc.action.split(':');
  var type  = parts[0];
  var val   = parts.slice(1).join(':');

  if (type === 'navigate') {
    if (typeof navigate === 'function') navigate(val);
  } else if (type === 'modal') {
    if (typeof openModal === 'function') openModal(val);
  } else if (type === 'fn') {
    var fn = window[val];
    if (typeof fn === 'function') fn();
  } else if (type === 'custom') {
    try { eval(val); } catch(e) { console.warn('Custom shortcut error:', e); }
  }
}

// Main keyboard listener
document.addEventListener('keydown', function(e) {
  // Don't interfere with browser shortcuts except those we explicitly handle
  var sc = matchShortcut(e);
  if (sc) {
    e.preventDefault();
    executeShortcut(sc);
    // Show brief shortcut toast (subtle)
    showShortcutIndicator(sc.label);
  }
});

/* Shortcut indicator — brief flash in corner */
var _scIndicatorTimer = null;
function showShortcutIndicator(label) {
  var el = document.getElementById('tw-sc-indicator');
  if (!el) {
    el = document.createElement('div');
    el.id = 'tw-sc-indicator';
    el.style.cssText = 'position:fixed;bottom:24px;right:24px;z-index:9999;background:rgba(0,0,0,.75);color:#fff;font-size:11px;font-family:var(--fm,monospace);padding:5px 12px;border-radius:6px;opacity:0;transition:opacity .15s;pointer-events:none';
    document.body.appendChild(el);
  }
  el.textContent = label;
  el.style.opacity = '1';
  clearTimeout(_scIndicatorTimer);
  _scIndicatorTimer = setTimeout(function(){ el.style.opacity='0'; }, 800);
}

/* ── SHORTCUT HELP OVERLAY ────────────────────────────────────── */
function openShortcutHelp() {
  var el = document.getElementById('tw-shortcut-help');
  if (el) { el.style.display='flex'; return; }

  el = document.createElement('div');
  el.id = 'tw-shortcut-help';
  el.style.cssText = 'position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,.6);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:20px';
  el.onclick = function(e){ if(e.target===el) closeShortcutHelp(); };

  var groups = {};
  getAllShortcuts().forEach(function(sc){
    var g = sc.group || 'Other';
    if (!groups[g]) groups[g] = [];
    groups[g].push(sc);
  });

  var html = '<div style="background:var(--bg1);border-radius:16px;padding:24px;max-width:720px;width:100%;max-height:85vh;overflow-y:auto;box-shadow:0 20px 60px rgba(0,0,0,.3)">' +
    '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px">' +
      '<div style="font-size:18px;font-weight:700;color:var(--t1)">⌨ Keyboard Shortcuts</div>' +
      '<button onclick="closeShortcutHelp()" style="background:var(--bg2);border:1px solid var(--b2);border-radius:8px;padding:4px 12px;cursor:pointer;color:var(--t2);font-size:12px">✕ Close</button>' +
    '</div>' +
    '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:20px">' +
    Object.keys(groups).map(function(g) {
      return '<div>' +
        '<div style="font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.7px;color:var(--accent);margin-bottom:10px;border-left:3px solid var(--accent);padding-left:8px">'+g+'</div>' +
        '<div style="display:flex;flex-direction:column;gap:5px">' +
        groups[g].map(function(sc) {
          return '<div style="display:flex;align-items:center;justify-content:space-between;padding:6px 10px;background:var(--bg2);border-radius:7px">' +
            '<span style="font-size:12px;color:var(--t1)">'+sc.desc+'</span>' +
            '<kbd style="font-family:var(--fm,monospace);font-size:10px;background:var(--bg1);border:1px solid var(--b2);border-bottom:2px solid var(--b2);border-radius:5px;padding:2px 8px;color:var(--t2);white-space:nowrap">'+sc.label+'</kbd>' +
          '</div>';
        }).join('') +
        '</div></div>';
    }).join('') +
    '</div>' +
    '<div style="margin-top:16px;padding-top:16px;border-top:1px solid var(--b2);display:flex;justify-content:space-between;align-items:center">' +
      '<span style="font-size:11px;color:var(--t3)">Press <kbd style="font-family:var(--fm);font-size:10px;background:var(--bg2);border:1px solid var(--b2);border-radius:4px;padding:1px 6px">?</kbd> anytime to show this · Custom shortcuts in MCC → Shortcuts</span>' +
      '<button onclick="navigate(\'categories\');switchMCCTab(\'shortcuts\');closeShortcutHelp()" style="font-size:11px;color:var(--accent);background:none;border:none;cursor:pointer;text-decoration:underline">Manage custom shortcuts →</button>' +
    '</div>' +
  '</div>';

  el.innerHTML = html;
  document.body.appendChild(el);
}

function closeShortcutHelp() {
  var el = document.getElementById('tw-shortcut-help');
  if (el) el.style.display = 'none';
}

/* ── CUSTOM SHORTCUTS — MCC tab ──────────────────────────────── */
function renderMCCShortcuts() {
  var el = document.getElementById('sc-mcc-content') || document.getElementById('mcctab-shortcuts');
  if (!el) return;
  var custom = (DB.masterConfig && DB.masterConfig.customShortcuts) || [];

  el.innerHTML =
    '<div style="font-size:11px;color:var(--t3);margin-bottom:14px">Create custom keyboard shortcuts to jump to pages, open modals, or run any action. These add to the built-in shortcuts.</div>' +
    // Add new shortcut form
    '<div style="background:var(--bg2);border:1px solid var(--b2);border-radius:10px;padding:14px;margin-bottom:16px">' +
      '<div style="font-size:11px;font-weight:700;color:var(--t1);margin-bottom:10px">Add Custom Shortcut</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:10px">' +
        '<div class="fg"><label class="fl">Key</label><input class="fi" id="sc-key" placeholder="e.g. p, F2, ArrowUp" style="font-family:var(--fm);font-size:12px"/></div>' +
        '<div class="fg"><label class="fl">Modifiers</label>' +
          '<div style="display:flex;gap:8px;margin-top:4px;flex-wrap:wrap">' +
            '<label style="display:flex;align-items:center;gap:4px;font-size:11px"><input type="checkbox" id="sc-ctrl" style="accent-color:var(--accent)"/> Ctrl/⌘</label>' +
            '<label style="display:flex;align-items:center;gap:4px;font-size:11px"><input type="checkbox" id="sc-shift" style="accent-color:var(--accent)"/> Shift</label>' +
            '<label style="display:flex;align-items:center;gap:4px;font-size:11px"><input type="checkbox" id="sc-alt" style="accent-color:var(--accent)"/> Alt</label>' +
          '</div>' +
        '</div>' +
        '<div class="fg"><label class="fl">Description</label><input class="fi" id="sc-desc" placeholder="What does it do?" style="font-size:12px"/></div>' +
      '</div>' +
      '<div class="fg" style="margin-bottom:10px"><label class="fl">Action</label>' +
        '<select class="fi" id="sc-action-type" onchange="renderSCActionInput()" style="font-size:12px">' +
          '<option value="navigate">Navigate to page</option>' +
          '<option value="modal">Open modal</option>' +
          '<option value="fn">Run function</option>' +
        '</select>' +
      '</div>' +
      '<div id="sc-action-input-wrap" style="margin-bottom:10px"></div>' +
      '<button class="btn btn-primary btn-sm" onclick="addCustomShortcut()">+ Add Shortcut</button>' +
    '</div>' +
    // Existing custom shortcuts
    (custom.length ?
      '<div style="font-size:10px;font-weight:700;color:var(--t2);text-transform:uppercase;letter-spacing:.7px;margin-bottom:8px">Your Custom Shortcuts</div>' +
      '<div style="display:flex;flex-direction:column;gap:6px">' +
      custom.map(function(sc, i) {
        return '<div style="display:flex;align-items:center;gap:10px;padding:10px 14px;background:var(--bg2);border:1px solid var(--b2);border-radius:8px">' +
          '<kbd style="font-family:var(--fm);font-size:11px;background:var(--bg1);border:1px solid var(--b2);border-bottom:2px solid var(--b2);border-radius:5px;padding:2px 10px;white-space:nowrap;flex-shrink:0">'+sc.label+'</kbd>' +
          '<span style="flex:1;font-size:12px;color:var(--t1)">'+sc.desc+'</span>' +
          '<span style="font-size:10px;color:var(--t3);font-family:var(--fm)">'+sc.action+'</span>' +
          '<button onclick="removeCustomShortcut('+i+')" style="background:none;border:none;cursor:pointer;color:var(--err);font-size:14px;padding:0 4px">✕</button>' +
        '</div>';
      }).join('') +
      '</div>'
    : '<div class="empty" style="padding:30px">No custom shortcuts yet. Add one above.</div>') +
    // Built-in shortcuts reference
    '<div style="margin-top:20px;padding-top:14px;border-top:1px solid var(--b2)">' +
      '<button onclick="openShortcutHelp()" class="btn btn-outline btn-sm">⌨ View All Shortcuts</button>' +
    '</div>';

  renderSCActionInput();
}

function renderSCActionInput() {
  var wrap = document.getElementById('sc-action-input-wrap'); if (!wrap) return;
  var type = (document.getElementById('sc-action-type')||{}).value || 'navigate';
  if (type === 'navigate') {
    wrap.innerHTML = '<div class="fg"><label class="fl">Page</label>' +
      '<select class="fi" id="sc-action-val" style="font-size:12px"><option value="">Select page...</option>' +
      Object.keys(MCC_NAV_LABELS).map(function(p){ return '<option value="'+p+'">'+MCC_NAV_LABELS[p]+'</option>'; }).join('') +
      '</select></div>';
  } else if (type === 'modal') {
    wrap.innerHTML = '<div class="fg"><label class="fl">Modal ID</label><input class="fi" id="sc-action-val" placeholder="e.g. m-vessel, m-crew" style="font-family:var(--fm);font-size:12px"/></div>';
  } else {
    wrap.innerHTML = '<div class="fg"><label class="fl">Function Name</label><input class="fi" id="sc-action-val" placeholder="e.g. openNewExpense, exportFullBackup" style="font-family:var(--fm);font-size:12px"/></div>';
  }
}

function addCustomShortcut() {
  var key   = (document.getElementById('sc-key')    ||{}).value.trim();
  var desc  = (document.getElementById('sc-desc')   ||{}).value.trim();
  var type  = (document.getElementById('sc-action-type')||{}).value;
  var val   = (document.getElementById('sc-action-val') ||{}).value.trim();
  var ctrl  = (document.getElementById('sc-ctrl')   ||{}).checked;
  var shift = (document.getElementById('sc-shift')  ||{}).checked;
  var alt   = (document.getElementById('sc-alt')    ||{}).checked;

  if (!key)  { uiAlert('Enter a key'); return; }
  if (!desc) { uiAlert('Enter a description'); return; }
  if (!val)  { uiAlert('Enter the action value'); return; }

  // Build label
  var parts = [];
  if (ctrl)  parts.push('Ctrl');
  if (shift) parts.push('Shift');
  if (alt)   parts.push('Alt');
  parts.push(key.length === 1 ? key.toUpperCase() : key);
  var label = parts.join('+');

  // Check for conflict with existing shortcuts
  var existing = getAllShortcuts().find(function(sc){
    return sc.key === key && !!sc.ctrl === ctrl && !!sc.shift === shift && !!sc.alt === alt;
  });
  if (existing) { uiAlert('Conflict: "'+label+'" is already used for "'+existing.desc+'"'); return; }

  var newSC = { key, ctrl, shift, alt, action:type+':'+val, label, desc, group:'Custom' };
  DB.masterConfig = DB.masterConfig||{};
  DB.masterConfig.customShortcuts = DB.masterConfig.customShortcuts||[];
  DB.masterConfig.customShortcuts.push(newSC);
  saveDB();
  renderMCCShortcuts();
  toast('Shortcut added: '+label);
}

function removeCustomShortcut(idx) {
  DB.masterConfig = DB.masterConfig||{};
  DB.masterConfig.customShortcuts = DB.masterConfig.customShortcuts||[];
  DB.masterConfig.customShortcuts.splice(idx, 1);
  saveDB();
  renderMCCShortcuts();
  toast('Shortcut removed');
}



/* ══════════════════════════════════════════════════════════════
   LETTERS & FORMATS — Reference Attachments
   LETTERHEAD VAULT — Admin-lock + temporary staff access
══════════════════════════════════════════════════════════════ */

/* ── LETTER ATTACHMENT HELPERS ──────────────────────────────── */

function previewLetterAttachments(inputEl) {
  var files = Array.from(inputEl.files);
  if (!files.length) return;
  var dataField = document.getElementById('lf-att-data');
  var preview   = document.getElementById('lf-att-preview');
  var existing  = [];
  try { existing = JSON.parse((dataField||{}).value||'[]'); } catch(e) { existing=[]; }

  var pending = files.length;
  files.forEach(function(file) {
    var r = new FileReader();
    r.onload = function(e) {
      existing.push({ name:file.name, type:file.type, size:file.size, data:e.target.result, added:new Date().toISOString() });
      if (--pending === 0) {
        if (dataField) dataField.value = JSON.stringify(existing);
        _renderLetterAttChips(existing, preview, dataField);
      }
    };
    r.readAsDataURL(file);
  });
  inputEl.value = '';
}

function _renderLetterAttChips(arr, preview, dataField) {
  if (!preview) return;
  preview.innerHTML = arr.map(function(a, i) {
    var icon = a.type && a.type.startsWith('image/') ? '🖼' : a.name.endsWith('.pdf') ? '📄' : '📎';
    return '<span style="display:inline-flex;align-items:center;gap:4px;background:var(--bg1);border:1px solid var(--b2);border-radius:6px;padding:3px 8px;font-size:10px">' +
      icon + ' ' + a.name.slice(0,25) +
      '<button type="button" style="background:none;border:none;cursor:pointer;color:var(--err);font-size:12px;padding:0 0 0 3px" onclick="(function(){var d=document.getElementById(\'lf-att-data\');var arr=JSON.parse(d.value||\'[]\');arr.splice('+i+',1);d.value=JSON.stringify(arr);var p=document.getElementById(\'lf-att-preview\');var df=document.getElementById(\'lf-att-data\');_renderLetterAttChips(arr,p,df);})()">✕</button>' +
    '</span>';
  }).join('');
}

/* ── PATCH saveLetterFormat TO SAVE ATTACHMENTS ──────────────── */
var _origSaveLetterFormat = typeof saveLetterFormat === 'function' ? saveLetterFormat : null;
saveLetterFormat = function() {
  var title   = (document.getElementById('lf-title')||{}).value.trim();
  var content = (document.getElementById('lf-content')||{}).value;
  if (!title || !content) { alert('Enter title and content'); return; }

  var attField = document.getElementById('lf-att-data');
  var attachments = [];
  try { attachments = JSON.parse((attField||{}).value||'[]'); } catch(e) {}

  var existId = (document.getElementById('lf-edit-id')||{}).value;
  var vars = ((document.getElementById('lf-vars')||{}).value||'').split(',').map(function(v){ return v.trim().replace(/[{}]/g,''); }).filter(Boolean);
  DB.letterFormats = DB.letterFormats || [];

  var lf = meta({ id:existId||uid(), title:title,
    cat:(document.getElementById('lf-cat')||{}).value,
    subcat:(document.getElementById('lf-subcat')||{}).value||'',
    content:content, vars:vars, attachments:attachments });

  if (existId) {
    var idx = DB.letterFormats.findIndex(function(l){ return l.id===existId; });
    if (idx>=0) DB.letterFormats[idx]=lf; else DB.letterFormats.push(lf);
  } else { DB.letterFormats.push(lf); }

  closeModal('m-letter-add');
  renderLetters();
  saveDB();
  audit('Letter format saved: '+title, 'var(--ok)');
  toast('Format saved: '+title);

  // Reset fields
  ['lf-title','lf-subcat','lf-vars'].forEach(function(id){ var el=document.getElementById(id); if(el) el.value=''; });
  var lfc = document.getElementById('lf-content'); if(lfc) lfc.value='';
  var lfei = document.getElementById('lf-edit-id'); if(lfei) lfei.value='';
  var lfad = document.getElementById('lf-att-data'); if(lfad) lfad.value='[]';
  var lfap = document.getElementById('lf-att-preview'); if(lfap) lfap.innerHTML='';
};

/* ── PATCH renderLetters TO SHOW ATTACHMENT CHIPS ──────────── */
var _origRenderLetters = typeof renderLetters === 'function' ? renderLetters : null;

/* ── PATCH openLetterEditModal TO LOAD EXISTING ATTACHMENTS ── */
var _origOpenLetterEditModal = typeof openLetterEditModal === 'function' ? openLetterEditModal : null;
if (_origOpenLetterEditModal) {
  openLetterEditModal = function(id, data) {
    _origOpenLetterEditModal(id, data);
    // After modal opens, populate attachment data
    setTimeout(function() {
      // Find the letter by id
      var lf = id ? (DB.letterFormats||[]).find(function(l){ return l.id===id; }) : null;
      var atts = (lf && lf.attachments) ? lf.attachments : (data && data.attachments ? data.attachments : []);
      var df = document.getElementById('lf-att-data');
      var pv = document.getElementById('lf-att-preview');
      if (df) df.value = JSON.stringify(atts);
      if (pv) _renderLetterAttChips(atts, pv, df);
    }, 150);
  };
}

/* Show attachments on each letter card */
function renderLetterAttachments(lf) {
  if (!lf.attachments || !lf.attachments.length) return '';
  return '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:8px;padding-top:8px;border-top:1px solid var(--b2)">' +
    lf.attachments.map(function(a) {
      var icon = a.type && a.type.startsWith('image/') ? '🖼' : a.name.endsWith('.pdf') ? '📄' : '📎';
      var isImg = a.type && a.type.startsWith('image/');
      var isPDF = a.name.endsWith('.pdf') || a.type === 'application/pdf';
      return '<button onclick="openLetterAttachment(\''+encodeURIComponent(JSON.stringify({name:a.name,type:a.type,data:a.data}))+'\',\''+isImg+'\',\''+isPDF+'\')" style="display:inline-flex;align-items:center;gap:4px;padding:3px 10px;background:var(--bg2);border:1px solid var(--b2);border-radius:6px;font-size:10px;cursor:pointer;color:var(--accent)">'+icon+' '+a.name.slice(0,20)+'</button>';
    }).join('') +
  '</div>';
}

function openLetterAttachment(encodedAtt, isImg, isPDF) {
  try {
    var a = JSON.parse(decodeURIComponent(encodedAtt));
    if (!a.data) { alert('No file data'); return; }
    if (isImg === 'true') {
      var w = window.open('','_blank');
      w.document.write('<html><body style="margin:0;background:#111;display:flex;align-items:center;justify-content:center;min-height:100vh"><img src="'+a.data+'" style="max-width:100%;max-height:100vh;object-fit:contain" alt="'+a.name+'"/></body></html>');
    } else if (isPDF === 'true') {
      var w = window.open('','_blank');
      w.document.write('<html><body style="margin:0"><embed src="'+a.data+'" width="100%" height="100%" style="min-height:100vh" type="application/pdf"/></body></html>');
    } else {
      var link = document.createElement('a');
      link.href = a.data; link.download = a.name; link.click();
    }
  } catch(e) { alert('Error opening file: '+e.message); }
}

/* Hook into renderLetters to add attachment chips */
var _patchRenderLetters = function() {
  var grid = document.getElementById('letters-grid');
  if (!grid) return;
  // After renderLetters runs, add attachment chips to each card
  setTimeout(function() {
    var cards = grid.querySelectorAll('.data-card');
    var formats = DB.letterFormats || [];
    var filter = window._letterFilter || 'all';
    var filtered = filter === 'all' ? formats : formats.filter(function(l){ return l.cat===filter; });
    cards.forEach(function(card, i) {
      if (filtered[i] && filtered[i].attachments && filtered[i].attachments.length) {
        var existing = card.querySelector('.letter-att-chips');
        if (!existing) {
          var div = document.createElement('div');
          div.className = 'letter-att-chips';
          div.innerHTML = renderLetterAttachments(filtered[i]);
          card.appendChild(div);
        }
      }
    });
  }, 50);
};

// Override renderLetters to also patch attachment chips
var _baseRenderLetters = typeof renderLetters === 'function' ? renderLetters : null;
if (_baseRenderLetters) {
  renderLetters = function() {
    _baseRenderLetters();
    _patchRenderLetters();
  };
}

/* ══════════════════════════════════════════════════════════════
   LETTERHEAD VAULT — Admin-locked folder with temp staff access
══════════════════════════════════════════════════════════════ */

if (!DB.letterheadVault) DB.letterheadVault = { files:[], staffAccess:[] };

function renderLetterheadVault() {
  var el = document.getElementById('letterhead-vault-body');
  if (!el) return;

  var vault = DB.letterheadVault || { files:[], staffAccess:[] };
  var canAdmin = CU && (CU.role==='master'||CU.role==='admin');
  var canAccess = canAdmin || _hasLetterheadAccess();

  if (!canAccess) {
    el.innerHTML = '<div class="empty" style="padding:40px"><div style="font-size:32px;margin-bottom:10px">🔒</div><strong>Access Restricted</strong><p style="color:var(--t3);margin-top:6px">This folder contains company letterheads and stamps.<br>Only admin can access this. Request temporary access from your admin.</p></div>';
    return;
  }

  // Show access grant panel for admins
  var adminPanel = '';
  if (canAdmin) {
    var activeAccess = (vault.staffAccess||[]).filter(function(a){ return new Date(a.expiry) > new Date(); });
    adminPanel = '<div style="background:var(--bg2);border:1px solid var(--b2);border-radius:10px;padding:14px;margin-bottom:16px">' +
      '<div style="font-size:11px;font-weight:700;color:var(--accent);text-transform:uppercase;letter-spacing:.7px;margin-bottom:10px;border-left:3px solid var(--accent);padding-left:8px">🔑 Temporary Staff Access</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr auto;gap:8px;align-items:end;margin-bottom:10px">' +
        '<div class="fg" style="margin:0"><label class="fl">Staff Member</label>' +
          '<select class="fi" id="lvault-staff-sel" style="font-size:11px"><option value="">Select staff...</option>' +
          (DB.officeStaff||[]).concat(DB.users||[]).map(function(s){ return '<option value="'+s.id+'">'+s.name+' ('+s.role+')</option>'; }).join('') +
          '</select>' +
        '</div>' +
        '<div class="fg" style="margin:0"><label class="fl">Access Until</label><input type="datetime-local" class="fi" id="lvault-expiry" style="font-size:11px"/></div>' +
        '<button class="btn btn-primary btn-sm" type="button" onclick="grantLetterheadAccess()">Grant</button>' +
      '</div>' +
      (activeAccess.length ? '<div style="font-size:10px;color:var(--t3);font-weight:600;margin-bottom:6px">Active temporary access:</div>' +
        activeAccess.map(function(a,i) {
          return '<div style="display:flex;align-items:center;gap:8px;padding:5px 8px;background:var(--bg1);border-radius:6px;margin-bottom:4px;font-size:11px">' +
            '<span style="flex:1">'+a.name+' <span style="color:var(--t3)">until '+new Date(a.expiry).toLocaleString('en-IN')+'</span></span>' +
            '<button type="button" onclick="revokeLetterheadAccess('+i+')" style="background:none;border:none;cursor:pointer;color:var(--err);font-size:12px">Revoke</button>' +
          '</div>';
        }).join('') : '<div style="font-size:10px;color:var(--t3)">No temporary access granted</div>') +
    '</div>';
  }

  // File grid
  var files = vault.files || [];
  var fileGrid = files.length ?
    '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px">' +
    files.map(function(f, i) {
      var icon = f.type && f.type.startsWith('image/') ? '🖼' : f.name.endsWith('.pdf') ? '📄' : '📎';
      var isImg = f.type && f.type.startsWith('image/');
      var isPDF = f.name.endsWith('.pdf') || f.type === 'application/pdf';
      return '<div style="background:var(--bg2);border:1px solid var(--b2);border-radius:10px;padding:12px">' +
        '<div style="font-size:20px;text-align:center;margin-bottom:8px">' +
          (isImg ? '<img src="'+f.data+'" style="max-width:100%;max-height:80px;border-radius:6px;object-fit:contain"/>' : icon) +
        '</div>' +
        '<div style="font-size:11px;font-weight:600;color:var(--t1);text-align:center;margin-bottom:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="'+f.name+'">'+f.name+'</div>' +
        '<div style="font-size:9px;color:var(--t3);text-align:center;margin-bottom:10px">'+( (f.size/1024).toFixed(0) )+' KB · '+new Date(f.added).toLocaleDateString('en-IN')+'</div>' +
        '<div style="display:flex;gap:5px">' +
          '<button type="button" onclick="openLetterheadVaultFile('+i+')" style="flex:1;padding:4px 8px;background:var(--accent);color:#fff;border:none;border-radius:5px;font-size:10px;cursor:pointer">Open</button>' +
          '<a href="'+f.data+'" download="'+f.name+'" style="flex:1;padding:4px 8px;background:var(--bg1);border:1px solid var(--b2);border-radius:5px;font-size:10px;cursor:pointer;color:var(--t2);text-decoration:none;text-align:center">Download</a>' +
          (canAdmin ? '<button type="button" onclick="deleteLetterheadFile('+i+')" style="padding:4px 8px;background:none;border:1px solid var(--err);border-radius:5px;font-size:10px;cursor:pointer;color:var(--err)">✕</button>' : '') +
        '</div>' +
      '</div>';
    }).join('') + '</div>'
    : '<div class="empty">No files uploaded yet. Upload your company letterhead and stamp.</div>';

  var uploadPanel = canAdmin ? '<div style="background:var(--bg2);border:1px dashed var(--b2);border-radius:10px;padding:14px;margin-bottom:16px">' +
    '<div style="font-size:10px;font-weight:700;color:var(--t2);margin-bottom:8px">📤 Upload to Letterhead Vault</div>' +
    '<input type="file" id="lvault-upload" multiple accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" style="font-size:11px;width:100%" onchange="uploadToLetterheadVault(this)"/>' +
    '<div style="font-size:9px;color:var(--t3);margin-top:5px">Letterhead PDFs, company stamp images, official format samples</div>' +
  '</div>' : '';

  el.innerHTML = adminPanel + uploadPanel + fileGrid;
}

function _hasLetterheadAccess() {
  if (!CU) return false;
  var vault = DB.letterheadVault || {};
  var access = (vault.staffAccess||[]).find(function(a){ return a.userId===CU.id && new Date(a.expiry) > new Date(); });
  return !!access;
}

function grantLetterheadAccess() {
  var sel    = document.getElementById('lvault-staff-sel');
  var expEl  = document.getElementById('lvault-expiry');
  if (!sel || !sel.value) { alert('Select a staff member'); return; }
  if (!expEl || !expEl.value) { alert('Set an expiry date and time'); return; }

  var allPeople = (DB.officeStaff||[]).concat(DB.users||[]);
  var person = allPeople.find(function(s){ return s.id===sel.value; });
  if (!person) return;

  DB.letterheadVault = DB.letterheadVault || { files:[], staffAccess:[] };
  // Remove existing access for this person first
  DB.letterheadVault.staffAccess = (DB.letterheadVault.staffAccess||[]).filter(function(a){ return a.userId!==person.id; });
  DB.letterheadVault.staffAccess.push({ userId:person.id, name:person.name, expiry:new Date(expEl.value).toISOString(), grantedBy:CU.name, grantedAt:new Date().toISOString() });
  saveDB();
  audit('Letterhead vault access granted to '+person.name+' until '+expEl.value, 'var(--warn)');
  toast('Access granted to '+person.name);
  renderLetterheadVault();
}

function revokeLetterheadAccess(idx) {
  DB.letterheadVault = DB.letterheadVault || { files:[], staffAccess:[] };
  var person = (DB.letterheadVault.staffAccess||[])[idx];
  if (!confirm('Revoke access for '+(person?person.name:'this person')+'?')) return;
  DB.letterheadVault.staffAccess.splice(idx, 1);
  saveDB();
  toast('Access revoked');
  renderLetterheadVault();
}

function uploadToLetterheadVault(inputEl) {
  var files = Array.from(inputEl.files);
  if (!files.length) return;
  DB.letterheadVault = DB.letterheadVault || { files:[], staffAccess:[] };
  var pending = files.length;
  if (FB_READY && FB_STORAGE) toast('Uploading '+pending+' file(s) to cloud…');
  files.forEach(function(file) {
    uploadAttachment(file, 'letterhead-vault', function(result) {
      DB.letterheadVault.files.push({ name:file.name, type:file.type, size:file.size, data:result?result.url:'', storage:result?result.storage:'local', path:result?result.path:null, added:new Date().toISOString(), uploadedBy:CU?CU.name:'Admin' });
      if (--pending === 0) {
        saveDB();
        toast(files.length+' file(s) uploaded to vault');
        audit('Letterhead vault: uploaded '+files.map(function(f){return f.name;}).join(', '), 'var(--ok)');
        renderLetterheadVault();
      }
    });
  });
  inputEl.value = '';
}

function openLetterheadVaultFile(idx) {
  var vault = DB.letterheadVault || {};
  var f = (vault.files || [])[idx];
  if (!f) return;
  var isImg = f.type && f.type.startsWith('image/');
  var isPDF = f.name.endsWith('.pdf') || f.type === 'application/pdf';
  openLetterAttachment(encodeURIComponent(JSON.stringify({name:f.name,type:f.type,data:f.data})), isImg ? 'true' : 'false', isPDF ? 'true' : 'false');
}

function deleteLetterheadFile(idx) {
  var f = (DB.letterheadVault&&DB.letterheadVault.files)||[];
  if (!confirm('Delete "'+( f[idx]?f[idx].name:'this file' )+'"?')) return;
  DB.letterheadVault.files.splice(idx, 1);
  saveDB();
  toast('File deleted');
  renderLetterheadVault();
}

PAGE_TITLES['letterhead-vault'] = 'Letterhead & Stamps Vault';
PAGE_HOOKS['letterhead-vault']  = 'renderLetterheadVault';


