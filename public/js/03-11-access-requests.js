/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.10 — access & approvals
   • Detailed access per person: for every section — view / add / edit / delete / upload / open files
     plus sensitive information (bank details, salary amounts, insurance values, Excel export)
   • Step-by-step "Set up access" questions when a user is created (or any time later)
   • Users ask for anything: access to a locked section, a subscription / purchase, anything else
   • Master Admin approval panel: approve / reject with a note; approved access is granted at once
   • Chat button moves next to the + button
   • Vessel folders in the Document Vault: add your own folders and upload into them
   ═══════════════════════════════════════════════════════════════════════ */

var TW_ACC_ACTIONS = [['v', 'View'], ['a', 'Add'], ['e', 'Edit'], ['d', 'Delete'], ['u', 'Upload'], ['f', 'Open files']];
var TW_ACC_SENSITIVE = [
  ['bank', '🏦 Can they see bank account numbers (companies, crew, vendors)?'],
  ['salary', '💰 Can they see salary amounts?'],
  ['insValue', '🛡️ Can they see insurance values and premiums?'],
  ['export', '📊 Can they download Excel / export data?']
];
var TW_ACC_NEVER = ['godpanel', 'users', 'seclog', 'backup', 'approvals', 'passwords'];
var TW_ACC_FREE = ['dashboard', 'chat', 'due', 'signin-register', 'tides'];

function twAccMap() { DB.masterConfig = DB.masterConfig || {}; DB.masterConfig.access = DB.masterConfig.access || {}; return DB.masterConfig.access; }
function twAccOf(u) { var e = twAccMap()[String(u || twMe()).toUpperCase()]; return e && e.pages ? e : null; }
function twAccModules() {
  var out = [], sec = '';
  document.querySelectorAll('#sidebar .nav-section, #sidebar .nav-item[data-page], .sidebar .nav-section, .sidebar .nav-item[data-page]').forEach(function (n) {
    if (n.classList.contains('nav-section')) { sec = n.textContent.trim(); return; }
    var p = n.getAttribute('data-page'); if (!p || TW_ACC_NEVER.indexOf(p) >= 0 || TW_ACC_FREE.indexOf(p) >= 0) return;
    if (out.some(function (m) { return m.page === p; })) return;
    out.push({ page: p, label: n.textContent.replace(/\d+\s*$/, '').replace(/[🔒📡]/g, '').trim(), sec: sec || 'Other' });
  });
  return out;
}
function twAccModLabel(p) { var m = twAccModules().filter(function (x) { return x.page === p; })[0]; return m ? m.label : p; }

/* ── enforcement ── */
function twAccRights(page) {
  if (!CU || CU.role === 'master' || (typeof isTempMaster === 'function' && isTempMaster())) return { v: 1, a: 1, e: 1, d: 1, u: 1, f: 1 };
  var acc = twAccOf(); if (!acc) return null;
  if (TW_ACC_FREE.indexOf(page) >= 0) return acc.off && acc.off[page] && page !== 'dashboard' ? {} : { v: 1, a: 1, e: 1, d: 1, u: 1, f: 1 };
  return acc.pages[page] || {};
}
(function () {
  var o = canAccessPage;
  canAccessPage = window.canAccessPage = function (page) {
    var r = twAccRights(page);
    if (r && CU && CU.role !== 'master') { if (TW_ACC_NEVER.indexOf(page) >= 0 && page !== 'approvals') return o.apply(this, arguments); if (page === 'approvals') return CU.role === 'admin' && !!(twAccOf() || {}).approve; return !!r.v; }
    return o.apply(this, arguments);
  };
  if (typeof canExportData === 'function') { var ex = canExportData; canExportData = window.canExportData = function () { var a = CU && CU.role !== 'master' ? twAccOf() : null; if (a && a.sens && a.sens.export === false) return false; return ex.apply(this, arguments); }; }
})();
function twAccApplyPage(page) {
  var r = twAccRights(page), a = CU && CU.role !== 'master' ? twAccOf() : null, L = CU && CU.role !== 'master' && typeof twLimits === 'function' ? twLimits() : {};
  var b = document.body.classList;
  b.toggle('tw-p-noadd', !!(r && !r.a));
  b.toggle('tw-p-noedit', !!(r && !r.e));
  b.toggle('tw-nodel', !!(L.noDelete || (r && !r.d)));
  b.toggle('tw-noupload', !!(L.noUpload || (r && !r.u)));
  b.toggle('tw-nodocs', !!(L.noDocs || (r && !r.f)));
  ['bank', 'salary', 'insValue'].forEach(function (k) { b.toggle('tw-s-no' + k, !!(a && a.sens && a.sens[k] === false)); });
}
(function () {
  var st = document.createElement('style');
  st.textContent = 'body.tw-p-noadd .page.on .page-hdr .btn-primary:not(.tw-ro-ok),body.tw-p-noadd #fab-container{display:none!important}'
    + 'body.tw-p-noedit .page.on .edit-btn,body.tw-p-noedit .page.on [title="Edit"],body.tw-p-noedit .page.on [onclick*="openEdit("]{display:none!important}'
    + 'body.tw-s-nobank .tw-bank-block,body.tw-s-nobank [onclick*="copyBank"],body.tw-s-nobank [onclick*="BankMandate"],body.tw-s-nobank [onclick*="bankMandate"]{display:none!important}'
    + 'body.tw-s-nosalary .fg:has(#cr-sal),body.tw-s-nosalary .tw-sal-amt,body.tw-s-nosalary .nav-item[data-page="salary"]{display:none!important}'
    + 'body.tw-s-noinsValue .fg:has(#edx-hmSumInsured),body.tw-s-noinsValue .fg:has(#edx-hmPremium),body.tw-s-noinsValue .fg:has(#edx-piSumUsd),body.tw-s-noinsValue .fg:has(#edx-piPremium),body.tw-s-noinsValue .fg:has(#ed-insval){display:none!important}'
    + '.tw-acc-grid{width:100%;border-collapse:collapse;font-size:12px}.tw-acc-grid th{position:sticky;top:0;background:var(--s2,#f4f6fa);font-size:10.5px;text-transform:uppercase;letter-spacing:.4px;color:var(--t3);padding:6px 4px;z-index:1}'
    + '.tw-acc-grid td{padding:5px 4px;border-top:1px solid var(--b1);text-align:center}.tw-acc-grid td:first-child{text-align:left;font-weight:600}.tw-acc-grid .sec td{background:var(--s3,#eef2f7);font-weight:800;font-size:11px;color:var(--accent);text-align:left}'
    + '.tw-acc-q{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border:1px solid var(--b2);border-radius:10px;margin-bottom:8px;font-size:13px}'
    + '.tw-acc-preset{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px}.tw-acc-preset button{text-align:left;padding:10px;border:1px solid var(--b2);border-radius:10px;background:var(--bg1,#fff);cursor:pointer;font-size:12px}.tw-acc-preset button:hover,.tw-acc-preset button.on{border-color:var(--accent);background:rgba(24,119,242,.07)}'
    + '#tw-chat-fab{position:fixed;right:24px;bottom:96px;width:52px;height:52px;border-radius:50%;background:#0e7490;color:#fff;border:none;box-shadow:0 6px 18px rgba(0,0,0,.25);font-size:22px;cursor:pointer;z-index:9999;display:none}#fab-container{pointer-events:none}#fab-container>*{pointer-events:auto}'
    + '#tw-chat-fab .tw-unread{position:absolute;top:-2px;right:-2px}body.tw-in .nav-item[data-page="chat"]{display:none!important}body.tw-in #tw-chat-fab{display:block}'
    + '@media(max-width:768px){#tw-chat-fab{right:16px;bottom:88px}}'
    + '.tw-locked-list .nav-item{opacity:.6}.tw-locked-list .nav-item:hover{opacity:1}';
  document.head.appendChild(st);
})();
/* mark company bank blocks so they can be hidden */
(function () {
  if (typeof renderCompanies !== 'function') return; var o = renderCompanies;
  renderCompanies = window.renderCompanies = function () { var r = o.apply(this, arguments); document.querySelectorAll('#p-companies span').forEach(function (s) { if (/^🏦 Bank Accounts/.test(s.textContent)) { var b = s.parentNode && s.parentNode.parentNode; if (b) b.classList.add('tw-bank-block'); } }); return r; };
})();
(function () {
  var o = showPage;
  showPage = window.showPage = function (page) {
    if (CU && CU.role !== 'master' && twAccOf() && page && TW_ACC_FREE.indexOf(page) >= 0 && (twAccOf().off || {})[page] && page !== 'dashboard') { toast('🔒 The Master has switched this section off for you', 'var(--warn)'); return; }
    if (CU && CU.role !== 'master' && twAccOf() && page && TW_ACC_FREE.indexOf(page) < 0 && page !== 'approvals' && twAccModules().some(function (m) { return m.page === page; }) && !canAccessPage(page)) { twRequestAccess(page); return; }
    var r = o.apply(this, arguments); try { twAccApplyPage(page); } catch (e) {} return r;
  };
  if (typeof openEdit === 'function') { var oe = openEdit; openEdit = window.openEdit = function () { var pg = (document.querySelector('.page.on') || {}).id; var r = pg ? twAccRights(pg.slice(2)) : null; if (r && !r.e) { toast('🔒 You can view this section but not edit it — use 🙋 Request to ask for edit rights', 'var(--warn)'); return; } return oe.apply(this, arguments); }; }
})();

/* ── the "Set up access" questions ── */
var TW_ACC_PRESETS = {
  ops: ['🧭 Operations', 'Vessels, voyages, fuel, running hours, ports — full working rights, no deletes', function (m) { return /fleet|operations|overview|compliance/i.test(m.sec) || /vessel|voyage|fuel|hsd|bunker|hours|port|ndc|vtms|tide|visit|location/i.test(m.page) ? 'vaeuf' : ''; }],
  tech: ['🔧 Technical / Superintendent', 'Vessels, certificates, maintenance, drydock, parts, equipment', function (m) { return /vessel|cert|maint|drydock|defic|part|equip|spec|survey|work|req|mat/i.test(m.page) ? 'vaeuf' : (/fleet|operations/i.test(m.sec) ? 'v' : ''); }],
  crew: ['👥 Crewing / HR', 'Crew, contracts, crew lists, next of kin, leave, hiring', function (m) { return /crew|contract|kin|leave|hiring|signin|ration/i.test(m.page) || /people|hr/i.test(m.sec) ? 'vaeuf' : (m.page === 'vessels' ? 'v' : ''); }],
  accounts: ['🧾 Accounts', 'Salary, quotations, purchase, vendors, bunker bills', function (m) { return /salary|quot|po|vendor|bunker|invoice|financ|commercial/i.test(m.page + ' ' + m.sec) ? 'vaeuf' : (/vessel|crew/.test(m.page) ? 'v' : ''); }],
  master: ['⚓ Vessel Master (on board)', 'Their vessel’s logs, fuel, hours, requests — view the rest', function (m) { return /voyage|fuel|hsd|hours|mat|req|defic|drill|incident|oil|checklist|ration/i.test(m.page) ? 'vaeu' : (/vessel|cert|crew/.test(m.page) ? 'vf' : ''); }],
  viewer: ['👁 Viewer only', 'Can look at everything operational, change nothing', function (m) { return 'vf'; }],
  none: ['✳️ Start empty', 'Tick exactly what they need', function () { return ''; }]
};
function twAccessWizard(user, step) {
  user = String(user || '').toUpperCase(); if (!user) return twAccessPickUser();
  var W = window.__twAccW = (window.__twAccW && window.__twAccW.user === user) ? window.__twAccW : { user: user, step: 1, data: JSON.parse(JSON.stringify(twAccOf(user) || { pages: {}, sens: { bank: false, salary: false, insValue: false, export: true }, approve: false })) };
  if (step) W.step = step;
  var acct = (DB.accounts || []).filter(function (a) { return a && String(a.username || '').toUpperCase() === user; })[0] || {};
  var old = document.getElementById('tw-accw'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-accw'; m.className = 'overlay on'; m.style.zIndex = 10070;
  var mods = twAccModules(), body = '';
  var steps = ['Role', 'Sections', 'Sensitive info', 'Review'];
  var head = '<div style="display:flex;gap:6px;margin:6px 0 14px">' + steps.map(function (s, i) { return '<div style="flex:1;height:5px;border-radius:3px;background:' + (i < W.step ? 'var(--accent)' : 'var(--b2)') + '" title="' + s + '"></div>'; }).join('') + '</div>';
  if (W.step === 1) {
    body = '<div style="font-weight:700;margin-bottom:8px">1. What does ' + twEsc(acct.name || user) + ' do? <span style="font-weight:400;color:var(--t3);font-size:12px">(fills in a starting set — you fine-tune it next)</span></div><div class="tw-acc-preset">'
      + Object.keys(TW_ACC_PRESETS).map(function (k) { var p = TW_ACC_PRESETS[k]; return '<button class="' + (W.preset === k ? 'on' : '') + '" onclick="twAccPreset(\'' + k + '\')"><b>' + p[0] + '</b><div style="color:var(--t3);margin-top:3px">' + p[1] + '</div></button>'; }).join('')
      + '<button onclick="twAccessWizard(\'' + user + '\',2)"><b>➡️ Keep current access</b><div style="color:var(--t3);margin-top:3px">' + Object.keys(W.data.pages).length + ' section(s) set now</div></button></div>';
  } else if (W.step === 2) {
    var sec = '';
    body = '<div style="font-weight:700;margin-bottom:6px">2. Which sections, and what may they do in each?</div><div style="font-size:12px;color:var(--t3);margin-bottom:8px">Untick <b>View</b> to lock a section (they can still ask for it with 🙋 Request). Tap a section name to tick or clear its whole row.</div>'
      + '<div style="max-height:52vh;overflow:auto;border:1px solid var(--b2);border-radius:10px"><table class="tw-acc-grid"><tr><th style="text-align:left">Section</th>' + TW_ACC_ACTIONS.map(function (a) { return '<th><a href="#" onclick="twAccCol(\'' + a[0] + '\');return false" title="tick / clear the whole column" style="color:inherit">' + a[1] + '</a></th>'; }).join('') + '</tr>'
      + mods.map(function (md) {
          var r = W.data.pages[md.page] || {}, s = '';
          if (md.sec !== sec) { sec = md.sec; s = '<tr class="sec"><td colspan="7">' + twEsc(sec) + '</td></tr>'; }
          return s + '<tr><td><a href="#" style="color:inherit;text-decoration:none" onclick="twAccRow(\'' + md.page + '\');return false">' + twEsc(md.label) + '</a></td>' + TW_ACC_ACTIONS.map(function (a) { return '<td><input type="checkbox" data-p="' + md.page + '" data-a="' + a[0] + '"' + (r[a[0]] ? ' checked' : '') + ' onchange="twAccTick(this)"></td>'; }).join('') + '</tr>';
        }).join('') + '</table></div>';
  } else if (W.step === 3) {
    body = '<div style="font-weight:700;margin-bottom:8px">3. A few questions about sensitive information</div>'
      + TW_ACC_SENSITIVE.map(function (q) { var v = W.data.sens[q[0]]; return '<div class="tw-acc-q"><span>' + q[1] + '</span><span style="white-space:nowrap"><label><input type="radio" name="tws-' + q[0] + '" onchange="__twAccW.data.sens.' + q[0] + '=true"' + (v !== false ? ' checked' : '') + '> Yes</label> &nbsp;<label><input type="radio" name="tws-' + q[0] + '" onchange="__twAccW.data.sens.' + q[0] + '=false"' + (v === false ? ' checked' : '') + '> No</label></span></div>'; }).join('')
      + (acct.role === 'admin' ? '<div class="tw-acc-q"><span>✅ Can they approve other people’s requests in the Approval Panel?</span><span><label><input type="radio" name="tws-ap" onchange="__twAccW.data.approve=true"' + (W.data.approve ? ' checked' : '') + '> Yes</label> &nbsp;<label><input type="radio" name="tws-ap" onchange="__twAccW.data.approve=false"' + (!W.data.approve ? ' checked' : '') + '> No</label></span></div>' : '')
      + '<div class="tw-acc-q"><span>🙋 If they need something they don’t have, may they send a request?</span><span><label><input type="radio" name="tws-rq" onchange="__twAccW.data.noRequests=false"' + (!W.data.noRequests ? ' checked' : '') + '> Yes</label> &nbsp;<label><input type="radio" name="tws-rq" onchange="__twAccW.data.noRequests=true"' + (W.data.noRequests ? ' checked' : '') + '> No</label></span></div>';
  } else {
    var on = mods.filter(function (md) { return (W.data.pages[md.page] || {}).v; });
    var lockedN = mods.length - on.length;
    body = '<div style="font-weight:700;margin-bottom:8px">4. Check and save</div><div style="font-size:12.5px;line-height:1.7">'
      + '<b>' + on.length + '</b> section(s) open, <b>' + lockedN + '</b> locked (they can request them).<br>'
      + on.map(function (md) { var r = W.data.pages[md.page]; return '• ' + twEsc(md.label) + ': ' + TW_ACC_ACTIONS.filter(function (a) { return r[a[0]]; }).map(function (a) { return a[1].toLowerCase(); }).join(', '); }).join('<br>')
      + '<br><br>' + TW_ACC_SENSITIVE.map(function (q) { return (W.data.sens[q[0]] === false ? '🚫 ' : '✅ ') + q[1].replace(/^\S+\s/, '').replace('Can they ', '').replace('?', ''); }).join('<br>') + '</div>';
  }
  m.innerHTML = '<div class="modal" style="max-width:820px;max-height:92vh;overflow:auto"><div class="modal-title">🔐 Access for ' + twEsc(acct.name || user) + ' <span style="font-size:12px;color:var(--t3)">@' + twEsc(user) + '</span></div>' + head + body
    + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-accw\').remove();window.__twAccW=null">Cancel</button>'
    + (W.step > 1 ? '<button class="btn btn-outline" onclick="twAccessWizard(\'' + user + '\',' + (W.step - 1) + ')">← Back</button>' : '')
    + (W.step < 4 ? '<button class="btn btn-primary tw-ro-ok" onclick="twAccessWizard(\'' + user + '\',' + (W.step + 1) + ')">Next →</button>' : '<button class="btn btn-primary tw-ro-ok" onclick="twAccSave()">💾 Save access</button>') + '</div></div>';
  document.body.appendChild(m);
}
function twAccPreset(k) { var W = window.__twAccW; W.preset = k; W.data.pages = {}; twAccModules().forEach(function (md) { var s = TW_ACC_PRESETS[k][2](md); if (s) { var r = {}; s.split('').forEach(function (c) { r[c] = 1; }); W.data.pages[md.page] = r; } }); twAccessWizard(W.user, 2); }
function twAccTick(cb) { var W = window.__twAccW, p = cb.dataset.p, a = cb.dataset.a, r = W.data.pages[p] = W.data.pages[p] || {}; if (cb.checked) { r[a] = 1; if (a !== 'v') { r.v = 1; var vb = document.querySelector('#tw-accw input[data-p="' + p + '"][data-a="v"]'); if (vb) vb.checked = true; } } else { delete r[a]; if (a === 'v') { W.data.pages[p] = {}; document.querySelectorAll('#tw-accw input[data-p="' + p + '"]').forEach(function (x) { x.checked = false; }); } } }
function twAccRow(p) { var W = window.__twAccW, r = W.data.pages[p] || {}, all = TW_ACC_ACTIONS.every(function (a) { return r[a[0]]; }); W.data.pages[p] = {}; if (!all) TW_ACC_ACTIONS.forEach(function (a) { W.data.pages[p][a[0]] = 1; }); twAccessWizard(W.user, 2); }
function twAccCol(a) { var W = window.__twAccW, mods = twAccModules(), all = mods.every(function (md) { return (W.data.pages[md.page] || {})[a]; }); mods.forEach(function (md) { var r = W.data.pages[md.page] = W.data.pages[md.page] || {}; if (all) { delete r[a]; if (a === 'v') W.data.pages[md.page] = {}; } else { r[a] = 1; r.v = 1; } }); twAccessWizard(W.user, 2); }
function twAccSave() {
  var W = window.__twAccW; if (!W) return;
  Object.keys(W.data.pages).forEach(function (p) { if (!W.data.pages[p].v) delete W.data.pages[p]; else W.data.pages[p] = Object.assign({}, W.data.pages[p]); });
  W.data.updatedAt = new Date().toISOString(); W.data.updatedBy = CU ? CU.name : '';
  twAccMap()[W.user] = W.data;
  /* keep the old page list in step, so older screens agree */
  var acct = (DB.accounts || []).filter(function (a) { return a && String(a.username || '').toUpperCase() === W.user; })[0];
  if (acct) { acct.permissions = Object.keys(W.data.pages); if (acct.role === 'admin') { DB.masterConfig.adminPagePerms = DB.masterConfig.adminPagePerms || {}; DB.masterConfig.adminPagePerms[acct.id] = Object.keys(W.data.pages); } }
  saveDB(); audit('Access updated for @' + W.user, 'var(--accent)');
  document.getElementById('tw-accw').remove(); window.__twAccW = null; toast('Access saved ✓ — applies the next time they open a page', 'var(--ok)');
}
function twAccessPickUser() {
  var list = (DB.accounts || []).filter(function (a) { return a && a.username && a.role !== 'master'; });
  var old = document.getElementById('tw-accw'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-accw'; m.className = 'overlay on'; m.style.zIndex = 10070;
  m.innerHTML = '<div class="modal" style="max-width:520px"><div class="modal-title">🔐 Access & permissions</div><div class="modal-sub">Choose a person to set exactly what they can see and do.</div>'
    + (list.length ? list.map(function (a) { var has = !!twAccOf(a.username); return '<div class="tw-acc-q" style="cursor:pointer" onclick="twAccessWizard(\'' + twEsc(String(a.username).toUpperCase()) + '\')"><span><b>' + twEsc(a.name || a.username) + '</b> <span style="color:var(--t3)">@' + twEsc(a.username) + ' · ' + twEsc(a.desig || a.role) + '</span></span><span style="font-size:11px;color:' + (has ? 'var(--ok)' : 'var(--warn)') + '">' + (has ? 'Detailed access set ✓' : 'Not set up yet') + ' ›</span></div>'; }).join('') : '<div class="empty">No user accounts yet.</div>')
    + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-accw\').remove()">Close</button></div></div>';
  document.body.appendChild(m);
}
Object.assign(window, { twAccessWizard: twAccessWizard, twAccPreset: twAccPreset, twAccTick: twAccTick, twAccRow: twAccRow, twAccCol: twAccCol, twAccSave: twAccSave, twAccessPickUser: twAccessPickUser, twAccRights: twAccRights });
/* ask the questions right after a new user is created */
(function () {
  if (typeof saveUnifiedAccountModal !== 'function') return; var o = saveUnifiedAccountModal;
  saveUnifiedAccountModal = window.saveUnifiedAccountModal = async function () {
    var before = (DB.accounts || []).map(function (a) { return a && a.id; });
    var r = await o.apply(this, arguments);
    var fresh = (DB.accounts || []).filter(function (a) { return a && before.indexOf(a.id) < 0 && a.role !== 'master'; })[0];
    if (fresh && fresh.username) setTimeout(function () { toast('Now set up what ' + (fresh.name || fresh.username) + ' can see and do', 'var(--accent)'); twAccessWizard(String(fresh.username).toUpperCase(), 1); }, 600);
    return r;
  };
})();

/* ── requests ── */
var TW_REQ_TYPES = [['access', '🔓 Access to a locked section'], ['other', '✳️ Other approval (not materials — use Mat. Requests for those)'], ['subscription', '💳 Subscription / software'], ['purchase', '🛒 Purchase']];
function twReqList() { DB.accessRequests = typeof twCleanList === 'function' ? twCleanList(DB.accessRequests) : (DB.accessRequests || []); return DB.accessRequests; }
function twRequestAccess(page) {
  if (CU && (twAccOf() || {}).noRequests) { uiAlert('🔒 ' + twAccModLabel(page) + ' is not available on your account.'); return; }
  twRequestNew('access', page);
}
function twRequestNew(type, page) {
  var old = document.getElementById('tw-req'); if (old) old.remove();
  var mods = twAccModules(), r = page ? (twAccRights(page) || {}) : {};
  var m = document.createElement('div'); m.id = 'tw-req'; m.className = 'overlay on'; m.style.zIndex = 10075;
  var mine = twReqList().filter(function (x) { return x.user === twMe(); }).sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); }).slice(0, 6);
  m.innerHTML = '<div class="modal" style="max-width:600px;max-height:92vh;overflow:auto"><div class="modal-title">🙋 Send a request to the Master Admin</div>'
    + (page ? '<div class="modal-sub">🔒 <b>' + twEsc(twAccModLabel(page)) + '</b> is locked for your account. Ask for access below — you can use it as soon as it is approved.</div>' : '<div class="modal-sub">Ask for access to a locked section, or for any other approval. You will be notified when it is decided.</div>')
    + '<div class="fg"><label class="fl">What do you need?</label><select class="fi" id="twr-type" onchange="twReqTypeUi()">' + TW_REQ_TYPES.slice(0, 2).map(function (t) { return '<option value="' + t[0] + '"' + (t[0] === (type || 'access') ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></div>'
    + '<div id="twr-access"><div class="fg"><label class="fl">Section</label><select class="fi" id="twr-page">' + mods.map(function (md) { return '<option value="' + md.page + '"' + (md.page === page ? ' selected' : '') + '>' + twEsc(md.sec + ' › ' + md.label) + '</option>'; }).join('') + '</select></div>'
    + '<div class="fg"><label class="fl">I need to…</label><div style="display:flex;gap:12px;flex-wrap:wrap;font-size:13px">' + TW_ACC_ACTIONS.map(function (a) { return '<label><input type="checkbox" class="twr-act" value="' + a[0] + '"' + (a[0] === 'v' || (r.v && !r[a[0]] && a[0] === 'e') ? ' checked' : '') + '> ' + a[1] + '</label>'; }).join('') + '</div></div></div>'
    + '<div id="twr-gen" style="display:none"><div class="fg"><label class="fl">Title</label><input class="fi" id="twr-title" placeholder="e.g. Permission to issue a letter / 2 days leave"></div><div class="fr2"><div class="fg"><label class="fl">Approx. cost (₹, optional)</label><input class="fi" id="twr-amt" inputmode="numeric"></div><div class="fg"><label class="fl">Needed by</label><input class="fi" id="twr-by" type="date"></div></div></div>'
    + '<div class="fg"><label class="fl">Why do you need it?</label><textarea class="fi" id="twr-why" rows="3" placeholder="A short reason helps the admin approve quickly"></textarea></div>'
    + (mine.length ? '<div style="font-size:12px;margin-top:6px"><b>Your recent requests</b>' + mine.map(function (x) { return '<div style="display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-top:1px solid var(--b1)"><span>' + twEsc(twReqTitle(x)) + '</span><span style="font-weight:700;color:' + (x.status === 'Approved' ? 'var(--ok)' : x.status === 'Rejected' ? 'var(--err)' : 'var(--warn)') + '">' + x.status + (x.reply ? ' — ' + twEsc(x.reply) : '') + '</span></div>'; }).join('') + '</div>' : '')
    + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-req\').remove()">Cancel</button><button class="btn btn-primary tw-ro-ok" onclick="twReqSend()">📤 Send request</button></div></div>';
  document.body.appendChild(m); twReqTypeUi();
}
function twReqTypeUi() { var t = (document.getElementById('twr-type') || {}).value; var a = document.getElementById('twr-access'), g = document.getElementById('twr-gen'); if (a) a.style.display = t === 'access' ? '' : 'none'; if (g) g.style.display = t === 'access' ? 'none' : ''; }
function twReqTitle(x) { return x.type === 'access' ? 'Access: ' + twAccModLabel(x.page) + ' (' + (x.actions || []).map(function (a) { return (TW_ACC_ACTIONS.filter(function (y) { return y[0] === a; })[0] || [0, a])[1].toLowerCase(); }).join(', ') + ')' : ((TW_REQ_TYPES.filter(function (t) { return t[0] === x.type; })[0] || [0, ''])[1].replace(/^\S+\s/, '').replace(/\s*\(.*\)$/, '') + ': ' + (x.title || '')); }
function twReqSend() {
  var g = function (id) { return ((document.getElementById(id) || {}).value || '').trim(); };
  var t = g('twr-type'), x = { id: uid(), type: t, user: twMe(), name: CU ? CU.name : '', role: CU ? CU.role : '', why: g('twr-why'), status: 'Pending', at: new Date().toISOString() };
  if (t === 'access') { x.page = g('twr-page'); x.actions = [].map.call(document.querySelectorAll('.twr-act:checked'), function (c) { return c.value; }); if (!x.actions.length) { uiAlert('Tick what you need to do (View, Add, Edit…)'); return; } if (x.actions.indexOf('v') < 0) x.actions.unshift('v'); }
  else { x.title = g('twr-title'); x.amount = g('twr-amt'); x.neededBy = g('twr-by'); if (!x.title) { uiAlert('Give the request a title'); return; } }
  twReqList().push(x); saveDB();
  var msg = '🙋 Request from ' + x.name + ': ' + twReqTitle(x) + (x.why ? ' — "' + x.why + '"' : '');
  if (typeof pushNotification === 'function') pushNotification(msg, 'info', 'admins');
  audit(msg, 'var(--accent)');
  document.getElementById('tw-req').remove(); toast('Request sent ✓ — you will be told when it is approved', 'var(--ok)');
}
function twReqDecide(id, ok) {
  if (!twIsBoss()) return;
  var x = twReqList().filter(function (r) { return r.id === id; })[0]; if (!x || x.status !== 'Pending') return;
  var note = prompt((ok ? 'Approve' : 'Reject') + ': ' + twReqTitle(x) + '\n\nNote to ' + x.name + ' (optional):', ''); if (note === null) return;
  x.status = ok ? 'Approved' : 'Rejected'; x.reply = note; x.decidedBy = CU.name; x.decidedAt = new Date().toISOString();
  if (ok && x.type === 'access' && x.page) {
    var map = twAccMap(), e = map[x.user];
    if (!e || !e.pages) {
      /* first detailed grant: start from what they could already open */
      var acct = (DB.accounts || []).filter(function (a) { return a && String(a.username || '').toUpperCase() === x.user; })[0] || {};
      e = map[x.user] = { pages: {}, sens: { export: true }, migratedAt: new Date().toISOString() };
      (acct.permissions || []).forEach(function (p) { if (p !== 'all_operational') e.pages[p] = { v: 1, a: 1, e: 1, u: 1, f: 1 }; });
    }
    var r = e.pages[x.page] = e.pages[x.page] || {}; (x.actions || ['v']).forEach(function (a) { r[a] = 1; });
    var ac = (DB.accounts || []).filter(function (a) { return a && String(a.username || '').toUpperCase() === x.user; })[0];
    if (ac) { ac.permissions = ac.permissions || []; if (ac.permissions.indexOf(x.page) < 0) ac.permissions.push(x.page); }
  }
  saveDB();
  var msg = (ok ? '✅ Approved' : '❌ Not approved') + ' — ' + twReqTitle(x) + ' (' + x.name + ')' + (note ? ': ' + note : '');
  if (typeof pushNotification === 'function') pushNotification(msg, ok ? 'success' : 'warning', 'all');
  try { var k = 'DM:' + [twMe(), x.user].sort().join('|'); twChatList().push({ id: uid(), conv: k, from: twMe(), fromName: CU.name, role: CU.role, text: msg, ts: new Date().toISOString() }); saveDB(); } catch (e2) {}
  audit(msg, ok ? 'var(--ok)' : 'var(--err)'); twRenderApprovals(); twReqBadge();
}
Object.assign(window, { twRequestAccess: twRequestAccess, twRequestNew: twRequestNew, twReqTypeUi: twReqTypeUi, twReqSend: twReqSend, twReqDecide: twReqDecide });

/* ── Master Admin approval panel ── */
function twOtherQueues() {
  var q = [];
  var n = function (col, f) { return (DB[col] || []).filter(function (x) { return x && f(x); }).length; };
  q.push(['🗑 Delete requests', n('deleteRequests', function (x) { return !x.status || /pend/i.test(x.status); }) + n('recycleRequests', function (x) { return !x.status || /pend/i.test(x.status); }), 'recycle']);
  q.push(['👷 Hiring approvals', n('hiring', function (x) { return /pend/i.test(x.status || ''); }), 'hiring']);
  q.push(['📦 Material requests', n('requests', function (x) { return /pend|open|new/i.test(x.status || 'Pending'); }), 'requests']);
  q.push(['💰 Salary lists to pay', (DB.salaryRuns || []).filter(function (r) { return r && r.status !== 'Paid'; }).length, 'salary']);
  q.push(['📝 Surveys applied (awaiting)', n('surveyApplications', function (x) { return !/approv|done|complete/i.test(x.status || ''); }), 'survey-applied']);
  return q;
}
function twRenderApprovals() {
  var pg = document.getElementById('p-approvals'); if (!pg) return;
  var tab = window.__twApTab || 'Pending', all = twReqList().slice().sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
  var list = all.filter(function (x) { return tab === 'Pending' ? x.status === 'Pending' : x.status !== 'Pending'; });
  pg.innerHTML = '<div class="page-hdr"><div><div class="page-hdr-title">✅ Approval Panel</div><div style="font-size:11px;color:var(--t3)">Everything people have asked for, in one place</div></div><div style="display:flex;gap:6px"><button class="btn btn-outline btn-sm tw-ro-ok" onclick="twAccessPickUser()">🔐 Access & permissions</button></div></div>'
    + '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px;margin-bottom:12px">' + twOtherQueues().map(function (q) { return '<div class="data-card" style="padding:10px;cursor:pointer" onclick="go(\'' + q[2] + '\')"><div style="font-size:11px;color:var(--t3)">' + q[0] + '</div><div style="font-size:22px;font-weight:800;color:' + (q[1] ? 'var(--warn)' : 'var(--ok)') + '">' + q[1] + '</div></div>'; }).join('') + '</div>'
    + '<div style="display:flex;gap:6px;margin-bottom:8px">' + ['Pending', 'Decided'].map(function (t) { return '<button class="btn btn-sm ' + (t === tab ? 'btn-primary' : 'btn-outline') + ' tw-ro-ok" onclick="window.__twApTab=\'' + t + '\';twRenderApprovals()">' + t + (t === 'Pending' ? ' (' + all.filter(function (x) { return x.status === 'Pending'; }).length + ')' : '') + '</button>'; }).join('') + '</div>'
    + '<div class="data-card" style="padding:0">' + (list.length ? list.map(function (x) {
        return '<div style="display:flex;gap:12px;align-items:flex-start;padding:12px 14px;border-top:1px solid var(--b1)"><div style="font-size:22px">' + (TW_REQ_TYPES.filter(function (t) { return t[0] === x.type; })[0] || ['', '✳️'])[1].split(' ')[0] + '</div><div style="flex:1;min-width:0"><div style="font-weight:700">' + twEsc(twReqTitle(x)) + '</div>'
          + '<div style="font-size:12px;color:var(--t3)">' + twEsc(x.name) + ' (@' + twEsc(x.user) + ') · ' + new Date(x.at).toLocaleString('en-IN') + (x.amount ? ' · ₹' + twEsc(x.amount) : '') + (x.neededBy ? ' · needed by ' + fmtDate(x.neededBy) : '') + '</div>'
          + (x.why ? '<div style="font-size:12.5px;margin-top:4px">“' + twEsc(x.why) + '”</div>' : '')
          + (x.status !== 'Pending' ? '<div style="font-size:12px;margin-top:4px;font-weight:700;color:' + (x.status === 'Approved' ? 'var(--ok)' : 'var(--err)') + '">' + x.status + ' by ' + twEsc(x.decidedBy || '') + (x.reply ? ' — ' + twEsc(x.reply) : '') + '</div>' : '') + '</div>'
          + (x.status === 'Pending' ? '<div style="display:flex;gap:6px;flex-shrink:0"><button class="btn btn-ok btn-sm tw-ro-ok" onclick="twReqDecide(\'' + x.id + '\',true)">✅ Approve</button><button class="btn btn-danger btn-sm tw-ro-ok" onclick="twReqDecide(\'' + x.id + '\',false)">✕ Reject</button></div>' : '') + '</div>';
      }).join('') : '<div class="empty" style="padding:24px">' + (tab === 'Pending' ? 'Nothing waiting for approval ✓' : 'No decided requests yet') + '</div>') + '</div>';
}
function twReqBadge() {
  var n = twReqList().filter(function (x) { return x.status === 'Pending'; }).length;
  var b = document.getElementById('tw-ap-btn'); if (b) { var h = '✅<span class="tw-tbl"> Approvals</span>' + (n ? ' <span class="tw-unread">' + n + '</span>' : ''); if (b.__h !== h) { b.__h = h; b.innerHTML = h; } if (!b.title) b.title = 'Approvals'; }   /* 9.99.26: label already wrapped, and only redrawn when it changed (it was redrawn every 3 s, making the top bar jump) */
  var nav = document.querySelector('.nav-item[data-page="approvals"]'); if (nav) { var s = nav.querySelector('.tw-unread'); if (!s) { s = document.createElement('span'); s.className = 'tw-unread'; s.style.marginLeft = 'auto'; nav.appendChild(s); } s.textContent = n; s.style.display = n ? '' : 'none'; }
}
window.twRenderApprovals = twRenderApprovals;
if (typeof PAGE_HOOKS !== 'undefined') PAGE_HOOKS.approvals = 'twRenderApprovals';
if (typeof PAGE_TITLES !== 'undefined') PAGE_TITLES.approvals = 'Approval Panel';

/* ── layout: approvals page + nav, request / approvals buttons, chat button, locked sections list ── */
function twAccUi() {
  if (!CU) { document.body.classList.remove('tw-in'); return; }
  document.body.classList.add('tw-in');
  var dash = document.getElementById('p-dashboard');
  if (dash && !document.getElementById('p-approvals')) { var pg = document.createElement('div'); pg.className = 'page'; pg.id = 'p-approvals'; dash.parentNode.appendChild(pg); }
  var boss = twIsBoss() && (CU.role === 'master' || (twAccOf() ? !!twAccOf().approve : true));
  var anchor = document.querySelector('.nav-item[data-page="dashboard"]');
  if (boss && anchor && !document.querySelector('.nav-item[data-page="approvals"]')) { var n = document.createElement('div'); n.className = 'nav-item'; n.setAttribute('data-page', 'approvals'); n.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M9 12l2 2 4-4"/><rect x="3" y="3" width="18" height="18" rx="4"/></svg>Approval Panel'; n.onclick = function () { go('approvals'); }; anchor.parentNode.insertBefore(n, anchor.nextSibling); }
  var chip = document.getElementById('tw-sync-chip'), bar = chip && chip.parentNode;
  /* one button only: Approvals for admins; for others "🙋 Request" only when something is locked for them */
  document.querySelectorAll('#tw-rq-btn').forEach(function (x, i) { if (i) x.remove(); });
  var lockedN = (!boss && twAccOf() && !(twAccOf() || {}).noRequests) ? twAccModules().filter(function (md) { return !canAccessPage(md.page); }).length : 0;
  var want = boss ? 'tw-ap-btn' : (lockedN ? 'tw-rq-btn' : '');
  ['tw-ap-btn', 'tw-rq-btn'].forEach(function (id) { var x = document.getElementById(id); if (x && id !== want) x.remove(); });
  if (bar && want && !document.getElementById(want)) {
    var b = document.createElement('button'); b.className = 'btn btn-outline btn-sm tw-ro-ok'; b.id = want; b.style.marginRight = '6px';
    if (boss) b.onclick = function () { go('approvals'); }; else { b.textContent = '🙋 Request access'; b.title = lockedN + ' section(s) are locked for you — ask the Master Admin'; b.onclick = function () { twRequestNew(); }; }
    bar.insertBefore(b, chip);
  }
  if (!document.getElementById('tw-chat-fab')) { var f = document.createElement('button'); f.id = 'tw-chat-fab'; f.title = 'Chat'; f.innerHTML = '💬<span class="tw-unread" style="display:none"></span>'; f.onclick = function () { go('chat'); }; document.body.appendChild(f); }
  try { var fb = document.getElementById('fab-main'), cf = document.getElementById('tw-chat-fab');
    if (fb && cf) { var rr = fb.getBoundingClientRect(); if (rr.width) { cf.style.bottom = Math.round(window.innerHeight - rr.bottom + (rr.height - 52) / 2) + 'px'; cf.style.right = Math.round(window.innerWidth - rr.left + 12) + 'px'; } } } catch (e) {}
  try { var cnt = 0; if (typeof twChatConvs === 'function') twChatConvs().forEach(function (k) { if (k.indexOf('DM:') === 0 && twIsBoss() && k.slice(3).split('|').indexOf(twMe()) < 0) return; cnt += twChatUnread(k); }); var cb = document.querySelector('#tw-chat-fab .tw-unread'); if (cb) { cb.textContent = cnt; cb.style.display = cnt ? '' : 'none'; } } catch (e) {}
  /* sections this person can't open: listed at the bottom of the menu with a request link */
  var side = document.querySelector('.nav-item[data-page="dashboard"]'); side = side && side.parentNode;
  var box = document.getElementById('tw-locked-nav');
  if (CU.role !== 'master' && twAccOf() && side) {
    var locked = twAccModules().filter(function (md) { return !canAccessPage(md.page); });
    if (!box) { box = document.createElement('div'); box.id = 'tw-locked-nav'; box.className = 'tw-locked-list'; side.appendChild(box); }
    var sig = locked.map(function (m) { return m.page; }).join(',');
    if (box.dataset.sig !== sig) { box.dataset.sig = sig; box.innerHTML = locked.length ? '<div class="nav-section">🔒 Ask for access</div>' + locked.map(function (md) { return '<div class="nav-item" onclick="twRequestAccess(\'' + md.page + '\')" title="Locked — tap to ask the Master Admin">🔒 ' + twEsc(md.label) + '</div>'; }).join('') : ''; }
  } else if (box) box.remove();
  twReqBadge();
}
setInterval(function () { try { twAccUi(); } catch (e) {} }, 3000);
document.addEventListener('DOMContentLoaded', function () { setTimeout(twAccUi, 1500); });
/* the Users page gets a direct button */
(function () {
  if (typeof renderUsers !== 'function') return; var o = renderUsers;
  renderUsers = window.renderUsers = function () { var r = o.apply(this, arguments); var h = document.querySelector('#p-users .page-hdr'); if (h && !h.querySelector('.tw-acc-btn')) (h.lastElementChild || h).insertAdjacentHTML('afterbegin', '<button class="btn btn-primary btn-sm tw-acc-btn tw-ro-ok" style="margin-right:6px" onclick="twAccessPickUser()">🔐 Access & permissions</button>'); return r; };
})();

/* ── Document Vault: your own folders inside a vessel's folder ── */
function twVaultNewFolder(vid) {
  var name = prompt('New folder name (inside this vessel’s folder):', ''); if (!name || !name.trim()) return;
  DB.vaultFolders = DB.vaultFolders || [];
  DB.vaultFolders.push({ id: uid(), vessel: vid, name: name.trim().toUpperCase(), files: [], by: CU ? CU.name : '', at: new Date().toISOString() });
  saveDB(); audit('Vault folder added: ' + name, 'var(--accent)'); try { renderVaultStatutoryFolders(); } catch (e) {} toast('Folder created ✓', 'var(--ok)');
}
function twVaultUpload(fid) {
  var f = (DB.vaultFolders || []).filter(function (x) { return x && x.id === fid; })[0]; if (!f) return;
  var inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true;
  inp.onchange = function () {
    var files = [].slice.call(inp.files || []); if (!files.length) return; toast('Uploading ' + files.length + ' file(s)…', 'var(--accent)');
    twUploadMany(files.map(function (x) { return { file: x, key: 'doc', label: x.name }; }), 'vault/' + f.vessel + '/' + f.id, function (up) {
      f.files = (f.files || []).concat(up.map(function (u) { return { name: u.name, url: u.url, data: u.url, type: u.type, by: u.by, at: u.at }; }));
      saveDB(); try { renderVaultStatutoryFolders(); } catch (e) {} toast(up.length + ' file(s) added to ' + f.name + ' ✓', 'var(--ok)');
    });
  };
  inp.click();
}
function twVaultFolderEdit(fid) {
  var f = (DB.vaultFolders || []).filter(function (x) { return x && x.id === fid; })[0]; if (!f) return;
  var n = prompt('Rename folder (leave empty and press OK to delete it' + ((f.files || []).length ? ' — it has ' + f.files.length + ' file(s)' : '') + '):', f.name); if (n === null) return;
  if (!n.trim()) { if (!confirm('Delete folder "' + f.name + '"' + ((f.files || []).length ? ' and its ' + f.files.length + ' file(s)' : '') + '?')) return; try { recordToRecentDeletes('vaultFolders', f, f.name, ''); } catch (e) {} DB.vaultFolders.splice(DB.vaultFolders.indexOf(f), 1); }
  else f.name = n.trim().toUpperCase();
  saveDB(); try { renderVaultStatutoryFolders(); } catch (e) {}
}
Object.assign(window, { twVaultNewFolder: twVaultNewFolder, twVaultUpload: twVaultUpload, twVaultFolderEdit: twVaultFolderEdit });
(function () {
  if (typeof renderVaultStatutoryFolders !== 'function') return; var o = renderVaultStatutoryFolders;
  renderVaultStatutoryFolders = window.renderVaultStatutoryFolders = function () {
    var r = o.apply(this, arguments);
    document.querySelectorAll('.vault-vessel-card').forEach(function (card) {
      var btn = card.querySelector('[onclick*="downloadAllVesselDocs"]'), m = btn && btn.getAttribute('onclick').match(/downloadAllVesselDocs\('([^']+)'\)/); if (!m) return;
      var vid = m[1];
      if (!card.querySelector('.tw-vf-bar')) {
        var mine = (DB.vaultFolders || []).filter(function (f) { return f && f.vessel === vid; });
        card.querySelector('.vault-folders').insertAdjacentHTML('beforebegin', '<div class="tw-vf-bar" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:8px 14px;border-bottom:1px solid var(--b1);font-size:12px"><button class="btn btn-primary btn-sm" onclick="twVaultNewFolder(\'' + vid + '\')">📁＋ New folder</button>'
          + mine.map(function (f) { return '<span style="display:inline-flex;gap:4px;align-items:center;border:1px solid var(--b2);border-radius:8px;padding:2px 4px 2px 8px">📁 ' + twEsc(f.name) + ' <small style="color:var(--t3)">(' + (f.files || []).length + ')</small><button class="btn btn-ghost btn-sm" title="Upload into this folder" onclick="twVaultUpload(\'' + f.id + '\')">⬆</button><button class="btn btn-ghost btn-sm" title="Rename / delete" onclick="twVaultFolderEdit(\'' + f.id + '\')">✏️</button></span>'; }).join('') + '</div>');
      }
    });
    return r;
  };
})();

/* add-vessel form: Official No. is its own field now */
(function () {
  if (typeof doSaveVessel !== 'function') return; var o = doSaveVessel;
  doSaveVessel = window.doSaveVessel = function () { var off = ((document.getElementById('v-officialNo') || {}).value || '').trim(), n0 = (DB.vessels || []).length; var r = o.apply(this, arguments); if (off && DB.vessels.length > n0) { DB.vessels[DB.vessels.length - 1].officialNo = off; saveDB(); } var e = document.getElementById('v-officialNo'); if (e) e.value = ''; return r; };
})();

/* material requests made by older screens use other field names — show them properly */
(function () {
  if (typeof renderMatReq !== 'function') return; var o = renderMatReq;
  renderMatReq = window.renderMatReq = function () {
    (DB.requests || []).forEach(function (r) { if (!r) return; if (!r.ref && r.reqNo) r.ref = r.reqNo; if (!r.urg && r.urgency) r.urg = r.urgency; if (!r._by && (r.requestedBy || r.by)) r._by = r.requestedBy || r.by; if (!r.rem && r.remarks) r.rem = r.remarks; if (!r.unit) r.unit = 'NOS'; if (!r.ref) r.ref = 'REQ-' + String(r.id || '').slice(-5).toUpperCase(); if (!r.urg) r.urg = 'Normal'; });
    return o.apply(this, arguments);
  };
})();
