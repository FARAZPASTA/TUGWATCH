/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.5 — Batch 3
   • Certificates: clear "👁 View" button
   • Companies: big logo (click to add one), more relationship types + your own type
   • Signatures: tie each signature to companies and to the people allowed to use it
   • User limits: view-only, no delete, no Excel, hide sections — per user
   • Vehicles: any number of extra documents (permit, tax, licence, service…)
   • Chat: everyone / admins / one-to-one, saved with history; admins can read all chats
   ═══════════════════════════════════════════════════════════════════════ */

function twMe() { return CU ? String(CU.username || CU.name || '').toUpperCase() : ''; }
function twIsBoss() { return !!(CU && (CU.role === 'master' || CU.role === 'admin')); }
function twAccounts() { return (DB.accounts || []).filter(function (a) { return a && a.username; }); }

/* ───────────── 0. styles ───────────── */
(function () {
  var st = document.createElement('style');
  st.textContent = [
    '.tw-view-btn{display:inline-flex!important;align-items:center;gap:4px;font-size:12px!important;font-weight:700;padding:5px 10px!important;border-radius:7px;background:var(--accent)!important;color:#fff!important;border:none!important;cursor:pointer}',
    '.tw-co-logo{width:64px!important;height:64px!important;border-radius:12px!important;object-fit:contain;background:#fff;border:1px solid var(--b2);padding:4px;flex-shrink:0}',
    '.tw-co-logo-add{width:64px;height:64px;border-radius:12px;border:1.5px dashed var(--accent);display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:10px;color:var(--accent);cursor:pointer;flex-shrink:0;background:var(--accent-dim)}',
    'body.tw-ro .btn-primary:not(.tw-ro-ok),body.tw-ro .edit-btn,body.tw-ro .btn-danger,body.tw-ro .admin-only,body.tw-ro #fab-container,body.tw-ro [onclick*="delItem"],body.tw-ro [onclick*="Delete"],body.tw-ro [title="Edit"],body.tw-ro [title="Delete"]{display:none!important}',
    'body.tw-nodel .btn-danger,body.tw-nodel [onclick*="delItem"],body.tw-nodel [title="Delete"],body.tw-nodel [onclick*="Delete("]{display:none!important}',
    '#p-chat .tw-chat{display:grid;grid-template-columns:240px 1fr;gap:12px;height:calc(100vh - 230px);min-height:420px}',
    '#p-chat .tw-chat-list{overflow:auto;border:1px solid var(--b1);border-radius:12px;background:var(--bg1)}',
    '#p-chat .tw-chat-conv{padding:10px 12px;border-bottom:1px solid var(--b1);cursor:pointer;font-size:12.5px;display:flex;justify-content:space-between;gap:6px}',
    '#p-chat .tw-chat-conv.on{background:var(--accent-dim);font-weight:700}',
    '#p-chat .tw-chat-main{display:flex;flex-direction:column;border:1px solid var(--b1);border-radius:12px;background:var(--bg1);min-height:0}',
    '#p-chat .tw-chat-msgs{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:6px}',
    '#p-chat .tw-msg{max-width:72%;padding:7px 11px;border-radius:12px;font-size:13px;line-height:1.4;background:var(--s2);align-self:flex-start;white-space:pre-wrap;word-break:break-word}',
    '#p-chat .tw-msg.me{background:var(--accent);color:#fff;align-self:flex-end}',
    '#p-chat .tw-msg small{display:block;font-size:10px;opacity:.75;margin-bottom:2px}',
    '.tw-unread{background:var(--err);color:#fff;border-radius:9px;font-size:10px;padding:0 6px;font-weight:700}'
  ].join('\n');
  document.head.appendChild(st);
})();

/* ───────────── 1. Certificates: clear View button ───────────── */
(function () {
  if (typeof renderCerts !== 'function') return;
  var orig = renderCerts;
  renderCerts = window.renderCerts = function () {
    orig.apply(this, arguments);
    document.querySelectorAll('#cert-tbody button[title="Preview certificate"]').forEach(function (b) { b.className = 'tw-view-btn'; b.textContent = '👁 View'; });
  };
})();

/* ───────────── 2. Companies ───────────── */
(function () {
  if (typeof renderCompanies !== 'function') return;
  var orig = renderCompanies;
  renderCompanies = window.renderCompanies = function () {
    orig.apply(this, arguments);
    var grid = document.getElementById('companies-grid'); if (!grid) return;
    (DB.companies || []).forEach(function (co, i) {
      var card = grid.children[i]; if (!co || !card || card.dataset.twco) return; card.dataset.twco = 1;
      var first = card.querySelector('img[src], div'); // logo is the first element in the card header
      var logoBox = [].filter.call(card.querySelectorAll('img, div'), function (e) { return (e.tagName === 'IMG' && e.style.width === '38px') || (e.tagName === 'DIV' && e.style.width === '38px'); })[0];
      if (!logoBox) return;
      if (co.logo) { logoBox.classList.add('tw-co-logo'); logoBox.title = 'Company logo'; }
      else {
        var add = document.createElement('label'); add.className = 'tw-co-logo-add'; add.title = 'Add the company logo';
        add.innerHTML = '<span style="font-size:20px">🏢</span>＋ Logo<input type="file" accept="image/*" style="display:none">';
        add.querySelector('input').onchange = function () { twCompanyLogo(co.id, this.files[0]); };
        logoBox.replaceWith(add);
      }
    });
  };
})();
function twCompanyLogo(id, f) {
  if (!f) return;
  var rd = new FileReader();
  rd.onload = function () {
    var img = new Image();
    img.onload = function () {
      var s = Math.min(1, 400 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      var co = (DB.companies || []).filter(function (x) { return x && x.id === id; })[0]; if (!co) return;
      co.logo = c.toDataURL('image/png'); saveDB(); audit('Logo added: ' + (co.name || ''), 'var(--accent)'); renderCompanies(); toast('Logo saved ✓', 'var(--ok)');
    };
    img.src = rd.result;
  };
  rd.readAsDataURL(f);
}
window.twCompanyLogo = twCompanyLogo;
/* more relationship types, and "Other" lets you type your own */
(function () {
  function extend() {
    var sel = document.getElementById('co-tag'); if (!sel || sel.dataset.twx) return; sel.dataset.twx = 1;
    var grp = document.createElement('optgroup'); grp.label = 'More';
    ['Partner / Associate Company', 'Joint Venture', 'Ship Owner', 'Ship Manager', 'Charterer', 'Vendor / Service Provider', 'Shipyard / Repairer', 'Classification Society', 'Government Department', 'Customs / CHA'].forEach(function (t) { var o = document.createElement('option'); o.value = o.textContent = t; grp.appendChild(o); });
    sel.appendChild(grp);
    var other = document.createElement('input'); other.className = 'fi'; other.id = 'co-tag-other'; other.placeholder = 'Type the relationship'; other.style.cssText = 'display:none;margin-top:6px';
    sel.parentNode.appendChild(other);
    sel.addEventListener('change', function () { other.style.display = sel.value === 'Other' ? '' : 'none'; if (sel.value === 'Other') other.focus(); });
    other.addEventListener('change', function () {
      var v = other.value.trim().toUpperCase(); if (!v) return;
      var o = [].filter.call(sel.options, function (x) { return x.value === v; })[0];
      if (!o) { o = document.createElement('option'); o.value = o.textContent = v; grp.appendChild(o); }
      sel.value = v; other.style.display = 'none'; other.value = '';
    });
    /* a type typed earlier shows up next time */
    (DB.companies || []).forEach(function (c) { if (c && c.tag && ![].some.call(sel.options, function (x) { return x.value === c.tag; })) { var o = document.createElement('option'); o.value = o.textContent = c.tag; grp.appendChild(o); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', extend); else extend();
  document.addEventListener('focusin', function (e) { if (e.target && e.target.id === 'co-tag') extend(); });
})();

/* ───────────── 3. Signatures: companies + who may use them ───────────── */
function twSigAllowed(s, coId) {
  if (!s) return false;
  var users = (s.allowedUsers || []).map(function (u) { return String(u).toUpperCase(); });
  var who = twIsBoss() || users.indexOf(twMe()) >= 0;
  if (CU && CU.role === 'admin' && users.length && users.indexOf(twMe()) < 0 && !(s.adminsAllowed !== false)) who = false;
  var co = !coId || !(s.companies || []).length || s.companies.indexOf(coId) >= 0;
  return who && co;
}
(function () {
  if (typeof twCanSign !== 'function') return;
  twCanSign = window.twCanSign = function () { return twIsBoss() || (DB.signatures || []).some(function (s) { return s && (s.allowedUsers || []).map(function (u) { return String(u).toUpperCase(); }).indexOf(twMe()) >= 0; }); };
  var origOpts = twSignatoryOptions;
  twSignatoryOptions = window.twSignatoryOptions = function (sel) {
    var coEl = document.getElementById('tw-p-co'), coId = coEl ? coEl.value : '';
    var list = (DB.signatures || []).filter(function (s) { return twSigAllowed(s, coId); });
    return '<option value="">— No signature (sign by hand) —</option>' + list.map(function (s) { return '<option value="' + s.id + '"' + (s.id === sel ? ' selected' : '') + '>' + twEsc(s.name) + (s.desig ? ' — ' + twEsc(s.desig) : '') + '</option>'; }).join('');
  };
  /* changing the company in the print window refreshes the signatures allowed for it */
  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'tw-p-co') { var s = document.getElementById('tw-p-sig'); if (s) { var cur = s.value; s.innerHTML = twSignatoryOptions(cur); } }
  });
  /* the signature manager: an access table under the list */
  var origOpen = twOpenSignatures;
  twOpenSignatures = window.twOpenSignatures = function () {
    if (!twIsBoss()) { uiAlert('Only Master / Fleet Admin can manage signatures.'); return; }
    origOpen.apply(this, arguments);
    var m = document.getElementById('tw-sig-modal'); if (!m) return;
    var box = m.querySelector('.modal'); var sigs = (DB.signatures || []).filter(Boolean); if (!sigs.length || !box) return;
    var cos = (DB.companies || []).filter(Boolean), users = twAccounts().filter(function (a) { return a.role !== 'master'; });
    var html = '<div style="margin-top:16px;border-top:1px solid var(--b1);padding-top:12px"><div style="font-weight:800;font-size:13px">🔐 Who can use each signature</div>'
      + '<div style="font-size:11px;color:var(--t3);margin:2px 0 8px">Tick the companies a signature belongs to (none ticked = all companies) and the users allowed to sign with it. Master can always use every signature.</div>'
      + sigs.map(function (s) {
          return '<div class="data-card" style="padding:10px;margin-bottom:8px" data-sig="' + s.id + '"><b>' + twEsc(s.name) + '</b> <span style="color:var(--t3)">' + twEsc(s.desig || '') + '</span>'
            + '<div style="font-size:11px;margin:6px 0 2px;font-weight:700">Companies</div><div style="display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px">' + cos.map(function (c) { return '<label><input type="checkbox" data-co="' + c.id + '"' + ((s.companies || []).indexOf(c.id) >= 0 ? ' checked' : '') + '> ' + twEsc(c.name || c.id) + '</label>'; }).join('') + '</div>'
            + '<div style="font-size:11px;margin:6px 0 2px;font-weight:700">Users allowed</div><div style="display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px">' + users.map(function (u) { return '<label><input type="checkbox" data-user="' + twEsc(u.username) + '"' + ((s.allowedUsers || []).indexOf(String(u.username).toUpperCase()) >= 0 ? ' checked' : '') + '> ' + twEsc(u.name || u.username) + ' <span style="color:var(--t3)">(' + u.role + ')</span></label>'; }).join('') + '</div></div>';
        }).join('') + '<button class="btn btn-primary btn-sm tw-ro-ok" onclick="twSigAccessSave()">💾 Save signature access</button></div>';
    box.insertAdjacentHTML('beforeend', html);
  };
})();
function twSigAccessSave() {
  document.querySelectorAll('#tw-sig-modal [data-sig]').forEach(function (card) {
    var s = (DB.signatures || []).filter(function (x) { return x && x.id === card.dataset.sig; })[0]; if (!s) return;
    s.companies = [].filter.call(card.querySelectorAll('[data-co]'), function (c) { return c.checked; }).map(function (c) { return c.dataset.co; });
    s.allowedUsers = [].filter.call(card.querySelectorAll('[data-user]'), function (c) { return c.checked; }).map(function (c) { return String(c.dataset.user).toUpperCase(); });
  });
  saveDB(); audit('Signature access updated', 'var(--warn)'); toast('Signature access saved ✓', 'var(--ok)');
}
window.twSigAccessSave = twSigAccessSave;

/* ───────────── 4. User limits ───────────── */
var TW_LIMIT_SECTIONS = [['ration', 'Crew Ration'], ['survey-applied', 'Survey Applied'], ['ndc', 'NDC'], ['port-clearance', 'Port Clearance'], ['chat', 'Chat'], ['salary', 'Salary'], ['financials', 'Financials'], ['expenses', 'Expenses'], ['bunker', 'Bunker Receipts'], ['letters', 'Letter Formats'], ['crew-list-print', 'Crew List (Print)'], ['vault', 'Document Vault']];
function twLimits(u) { var m = (DB.masterConfig && DB.masterConfig.userLimits) || {}; return m[String(u || twMe()).toUpperCase()] || {}; }
function twApplyLimits() {
  var L = CU && CU.role !== 'master' ? twLimits() : {};
  document.body.classList.toggle('tw-ro', !!L.readOnly);
  document.body.classList.toggle('tw-nodel', !!L.noDelete);
}
(function () {
  if (typeof canAccessPage === 'function') {
    var o = canAccessPage;
    canAccessPage = window.canAccessPage = function (page) { if (CU && CU.role !== 'master' && (twLimits().hide || []).indexOf(page) >= 0) return false; return o.apply(this, arguments); };
  }
  if (typeof canExportData === 'function') {
    var e = canExportData;
    canExportData = window.canExportData = function () { if (CU && CU.role !== 'master' && twLimits().noExport) return false; if (CU && CU.role === 'staff' && twLimits().allowExport) return true; return e.apply(this, arguments); };
  }
  if (typeof delItem === 'function') {
    var d = delItem;
    delItem = window.delItem = function () { var L = CU && CU.role !== 'master' ? twLimits() : {}; if (L.readOnly || L.noDelete) { uiAlert('Your account is not allowed to delete records. Ask the Master Admin.'); return; } return d.apply(this, arguments); };
  }
  if (typeof showPage === 'function') {
    var sp = showPage;
    showPage = window.showPage = function () { twApplyLimits(); return sp.apply(this, arguments); };
  }
  setInterval(function () { try { twApplyLimits(); twHideLimitedNav(); } catch (x) {} }, 10000);
})();
function twHideLimitedNav() {
  var hide = CU && CU.role !== 'master' ? (twLimits().hide || []) : [];
  document.querySelectorAll('.nav-item[data-page]').forEach(function (n) { var h = hide.indexOf(n.getAttribute('data-page')) >= 0, was = n.dataset.twHidden === '1'; if (h === was) return; /* 9.99.68: only touch the items that change */ if (h) n.style.display = 'none'; else n.style.display = ''; n.dataset.twHidden = h ? '1' : ''; });
}
function twOpenUserLimits() {
  if (!CU || CU.role !== 'master') { uiAlert('Only the Master Admin can set user limits.'); return; }
  var users = twAccounts().filter(function (a) { return a.role !== 'master'; });
  var old = document.getElementById('tw-ul'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-ul'; m.className = 'overlay on'; m.style.zIndex = 10060;
  var cb = function (u, k, label) { return '<label style="white-space:nowrap"><input type="checkbox" data-u="' + twEsc(u.username) + '" data-k="' + k + '"' + (twLimits(u.username)[k] ? ' checked' : '') + '> ' + label + '</label>'; };
  m.innerHTML = '<div class="modal" style="max-width:980px;max-height:92vh;display:flex;flex-direction:column"><div class="modal-title">🔒 User limits</div><div class="modal-sub">Extra limits on top of each user\'s page access (set in Team Directory). Master is never limited.</div>'
    + '<div style="overflow:auto;flex:1;min-height:0">' + (users.length ? users.map(function (u) {
        var hide = twLimits(u.username).hide || [];
        return '<div class="data-card" style="padding:10px;margin-bottom:8px"><b>' + twEsc(u.name || u.username) + '</b> <span style="color:var(--t3)">@' + twEsc(u.username) + ' · ' + u.role + '</span>'
          + '<div style="display:flex;flex-wrap:wrap;gap:6px 16px;font-size:12px;margin:6px 0">' + cb(u, 'readOnly', '👁 View only (no add / edit / delete)') + cb(u, 'noDelete', '🚫 Cannot delete') + cb(u, 'noExport', '📊 No Excel / export') + (u.role === 'staff' ? cb(u, 'allowExport', '📊 Allow Excel export') : '') + cb(u, 'noAllChats', '💬 Cannot see "Everyone" chat') + '</div>'
          + '<div style="font-size:11px;font-weight:700;margin-top:4px">Hide these sections</div><div style="display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12px">'
          + TW_LIMIT_SECTIONS.map(function (s) { return '<label><input type="checkbox" data-u="' + twEsc(u.username) + '" data-hide="' + s[0] + '"' + (hide.indexOf(s[0]) >= 0 ? ' checked' : '') + '> ' + s[1] + '</label>'; }).join('') + '</div></div>';
      }).join('') : '<div class="empty">No other users yet.</div>') + '</div>'
    + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-ul\').remove()">Cancel</button><button class="btn btn-primary tw-ro-ok" onclick="twSaveUserLimits()">💾 Save limits</button></div></div>';
  document.body.appendChild(m);
}
function twSaveUserLimits() {
  DB.masterConfig = DB.masterConfig || {}; var all = {};
  document.querySelectorAll('#tw-ul [data-u]').forEach(function (c) {
    var u = String(c.dataset.u).toUpperCase(), L = all[u] = all[u] || { hide: [] };
    if (c.dataset.k) L[c.dataset.k] = c.checked; else if (c.dataset.hide && c.checked) L.hide.push(c.dataset.hide);
  });
  DB.masterConfig.userLimits = all; saveDB(); audit('User limits updated', 'var(--warn)');
  document.getElementById('tw-ul').remove(); toast('User limits saved ✓', 'var(--ok)');
}
Object.assign(window, { twOpenUserLimits: twOpenUserLimits, twSaveUserLimits: twSaveUserLimits, twApplyLimits: twApplyLimits });
/* button in Master Governance next to "Add Staff User" */
setInterval(function () {
  if (!CU || CU.role !== 'master') return;
  var gp = document.querySelector('.page.on'); if (!gp || /dashboard|chat|due/.test(gp.id)) return;
  [].forEach.call(gp.querySelectorAll('button'), function (b) {
    if (/Add Staff User/.test(b.textContent) && !b.parentNode.querySelector('.tw-ul-btn')) b.insertAdjacentHTML('afterend', '<button class="btn btn-outline btn-sm tw-ul-btn tw-ro-ok" style="margin-left:6px" onclick="twOpenUserLimits()">🔒 User limits</button>');
  });
}, 5000);

/* ───────────── 5. Vehicles: extra documents ───────────── */
var TW_VEH_DOC_TYPES = ['PERMIT', 'ROAD TAX', 'DRIVER LICENCE', 'SERVICE RECORD', 'PHOTO', 'POLLUTION', 'LOAN / HYPOTHECATION', 'FASTAG', 'OTHER'];
(function () {
  if (typeof renderVehicles !== 'function') return;
  var orig = renderVehicles;
  renderVehicles = window.renderVehicles = function () {
    orig.apply(this, arguments);
    var grid = document.getElementById('vehicle-grid'); if (!grid) return;
    (DB.vehicles || []).forEach(function (v, i) {
      var card = grid.children[i]; if (!v || !card || card.querySelector('.tw-veh-more')) return;
      var docs = (v.extraDocs || []).filter(Boolean), soon = docs.filter(function (d) { return d.expiry && (new Date(d.expiry) - new Date()) / 86400000 < 30; }).length;
      card.insertAdjacentHTML('beforeend', '<div class="tw-veh-more" style="margin-top:8px;display:flex;gap:6px;align-items:center;flex-wrap:wrap">'
        + '<button class="btn btn-outline btn-sm" onclick="twVehDocs(' + i + ')">📎 More documents (' + docs.length + ')</button>'
        + (soon ? '<span style="font-size:11px;color:var(--err);font-weight:700">' + soon + ' expiring / expired</span>' : '') + '</div>');
    });
  };
})();
function twVehDocs(i) {
  var v = DB.vehicles[i]; if (!v) return;
  var old = document.getElementById('tw-vd'); if (old) old.remove();
  var docs = (v.extraDocs || []).filter(Boolean);
  var m = document.createElement('div'); m.id = 'tw-vd'; m.className = 'overlay on'; m.style.zIndex = 10060;
  m.innerHTML = '<div class="modal" style="max-width:640px"><div class="modal-title">📎 Documents — ' + twEsc(v.regNo || v.model || 'Vehicle') + '</div>'
    + (docs.length ? '<table class="tw-reg-table" style="width:100%;border-collapse:collapse;margin:8px 0"><tr><th>Document</th><th>Expiry</th><th>File</th><th></th></tr>' + docs.map(function (d, j) {
        return '<tr><td>' + twEsc(d.label) + (d.note ? '<div style="font-size:10px;color:var(--t3)">' + twEsc(d.note) + '</div>' : '') + '</td><td>' + (d.expiry ? fmtDate(d.expiry) : '—') + '</td><td><a href="#" onclick="event.preventDefault();twViewFile(DB.vehicles[' + i + '].extraDocs[' + j + '].url, DB.vehicles[' + i + '].extraDocs[' + j + '].name)">👁 ' + twEsc(d.name) + '</a></td><td><button class="btn btn-ghost btn-sm" title="Delete" onclick="twVehDocDel(' + i + ',\'' + d.id + '\')">🗑</button></td></tr>';
      }).join('') + '</table>' : '<div class="empty" style="margin:8px 0">No extra documents yet.</div>')
    + '<div class="fr3"><div class="fg"><label class="fl">Document</label><select class="fi" id="tw-vd-type">' + TW_VEH_DOC_TYPES.map(function (t) { return '<option>' + t + '</option>'; }).join('') + '</select></div><div class="fg"><label class="fl">Expiry (if any)</label><input class="fi" type="date" id="tw-vd-exp"></div><div class="fg"><label class="fl">Note</label><input class="fi" id="tw-vd-note"></div></div>'
    + '<div class="fg"><label class="fl">Files (choose one or more)</label><input class="fi fi-file" type="file" id="tw-vd-file" multiple accept=".pdf,.jpg,.jpeg,.png"></div>'
    + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-vd\').remove()">Close</button><button class="btn btn-primary" id="tw-vd-save" onclick="twVehDocAdd(' + i + ')">＋ Add document</button></div></div>';
  document.body.appendChild(m);
}
function twVehDocAdd(i) {
  var v = DB.vehicles[i], fl = [].slice.call((document.getElementById('tw-vd-file') || {}).files || []); if (!v) return;
  if (!fl.length) { uiAlert('Choose the file(s) to attach.'); return; }
  var label = val('tw-vd-type'), exp = val('tw-vd-exp'), note = val('tw-vd-note'), vid = v.id || v.regNo;
  var b = document.getElementById('tw-vd-save'); if (b) { b.disabled = true; b.textContent = 'Uploading…'; }
  twUploadMany(fl.map(function (f) { return { file: f, key: 'veh', label: label }; }), 'vehicles/' + (v.regNo || 'vehicle'), function (up) {
    var veh = (DB.vehicles || []).filter(function (x) { return x && ((x.id && x.id === v.id) || x.regNo === v.regNo); })[0] || DB.vehicles[i];
    veh.extraDocs = (veh.extraDocs || []).concat(up.map(function (u) { return { id: uid(), label: label, expiry: exp, note: note, name: u.name, url: u.url, type: u.type, at: u.at, by: u.by }; }));
    saveDB(); audit('Vehicle ' + (veh.regNo || '') + ': ' + up.length + ' document(s) added (' + label + ')', 'var(--accent)');
    renderVehicles(); twVehDocs(DB.vehicles.indexOf(veh)); toast('Document added ✓', 'var(--ok)');
  });
}
function twVehDocDel(i, id) {
  var v = DB.vehicles[i]; if (!v || !confirm('Delete this document from the vehicle?')) return;
  v.extraDocs = (v.extraDocs || []).filter(function (d) { return d && d.id !== id; });
  saveDB(); audit('Vehicle ' + (v.regNo || '') + ': document removed', 'var(--warn)'); renderVehicles(); twVehDocs(i);
}
Object.assign(window, { twVehDocs: twVehDocs, twVehDocAdd: twVehDocAdd, twVehDocDel: twVehDocDel });

/* ───────────── 6. Chat ───────────── */
function twChatList() { DB.chatMessages = typeof twCleanList === 'function' ? twCleanList(DB.chatMessages) : (DB.chatMessages || []); return DB.chatMessages; }
function twConvKey(a, b) { return 'DM:' + [String(a).toUpperCase(), String(b).toUpperCase()].sort().join('|'); }
function twConvName(k) {
  if (k === 'ALL') return '📢 Everyone'; if (k === 'ADMINS') return '🛡 Admins';
  var p = k.slice(3).split('|'), other = p[0] === twMe() ? p[1] : (p[1] === twMe() ? p[0] : null);
  var nm = function (u) { var a = twAccounts().filter(function (x) { return String(x.username).toUpperCase() === u; })[0]; return a ? (a.name || u) : u; };
  return other ? '👤 ' + nm(other) : '👁 ' + nm(p[0]) + ' ↔ ' + nm(p[1]);
}
function twCanSeeConv(k) {
  if (k === 'ALL') return !(CU && CU.role !== 'master' && twLimits().noAllChats);
  if (k === 'ADMINS') return true;
  if (twIsBoss()) return true;                         // admins can read every chat
  return k.slice(3).split('|').indexOf(twMe()) >= 0;
}
function twChatLastRead(k) { try { return localStorage.getItem('tw_chat_read_' + twMe() + '_' + k) || ''; } catch (e) { return ''; } }
function twChatUnread(k) { var lr = twChatLastRead(k); return twChatList().filter(function (m) { return m.conv === k && m.from !== twMe() && String(m.ts) > lr; }).length; }
function twChatConvs() {
  var set = { ALL: 1, ADMINS: 1 };
  twChatList().forEach(function (m) { if (m.conv && twCanSeeConv(m.conv)) set[m.conv] = 1; });
  twAccounts().forEach(function (a) { var u = String(a.username).toUpperCase(); if (u !== twMe()) set[twConvKey(twMe(), u)] = 1; });
  return Object.keys(set).filter(twCanSeeConv);
}
function renderChatPage() {
  var host = document.getElementById('p-chat'); if (!host || !CU) return;
  var convs = twChatConvs(), cur = window.__twChatConv && convs.indexOf(window.__twChatConv) >= 0 ? window.__twChatConv : 'ALL';
  window.__twChatConv = cur;
  var last = function (k) { var l = twChatList().filter(function (m) { return m.conv === k; }); return l.length ? l[l.length - 1].ts : ''; };
  convs.sort(function (a, b) { if (a === 'ALL') return -1; if (b === 'ALL') return 1; if (a === 'ADMINS') return -1; if (b === 'ADMINS') return 1; return String(last(b)).localeCompare(String(last(a))); });
  var msgs = twChatList().filter(function (m) { return m.conv === cur; }).sort(function (a, b) { return String(a.ts).localeCompare(String(b.ts)); });
  var draft = (document.getElementById('tw-chat-input') || {}).value || '';
  host.innerHTML = '<div class="page-hdr"><div><div class="page-hdr-title">💬 Chat</div><div style="font-size:11px;color:var(--t3)">Messages are saved with full history.' + (twIsBoss() ? ' As admin you can read every conversation (marked 👁).' : ' Admins can read all chats.') + '</div></div></div>'
    + '<div class="tw-chat"><div class="tw-chat-list">' + convs.map(function (k) { var u = twChatUnread(k); return '<div class="tw-chat-conv' + (k === cur ? ' on' : '') + '" onclick="window.__twChatConv=\'' + k + '\';renderChatPage()"><span>' + twEsc(twConvName(k)) + '</span>' + (u ? '<span class="tw-unread">' + u + '</span>' : '') + '</div>'; }).join('') + '</div>'
    + '<div class="tw-chat-main"><div style="padding:10px 12px;border-bottom:1px solid var(--b1);font-weight:800">' + twEsc(twConvName(cur)) + '<span style="float:right;font-weight:400"><button class="btn btn-ghost btn-sm" onclick="twChatExcel()">📊 Excel</button></span></div>'
    + '<div class="tw-chat-msgs" id="tw-chat-msgs">' + (msgs.length ? msgs.map(function (m) {
        var me = m.from === twMe();
        return '<div class="tw-msg' + (me ? ' me' : '') + '"><small>' + twEsc(me ? 'You' : (m.fromName || m.from)) + ' · ' + twEsc(new Date(m.ts).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })) + '</small>' + twEsc(m.text)
          + (m.file && m.file.expired && !m.file.url ? '<div style="opacity:.7;font-size:12px">📎 ' + twEsc(m.file.name || 'file') + ' — removed after 30 days</div>' : '')
          + (m.file && m.file.url ? '<div><a href="#" style="color:inherit" onclick="event.preventDefault();twViewFile(\'' + String(m.file.url).replace(/'/g, '') + '\',\'' + twEsc(m.file.name).replace(/'/g, '') + '\')">📎 ' + twEsc(m.file.name) + '</a></div>' : '') + '</div>';
      }).join('') : '<div class="empty">No messages yet — say hello.</div>') + '</div>'
    + '<div style="display:flex;gap:6px;padding:8px;border-top:1px solid var(--b1)"><label class="btn btn-ghost btn-sm" title="Attach a file" style="cursor:pointer">📎<input type="file" id="tw-chat-file" style="display:none" onchange="twChatSend()"></label>'
    + '<textarea class="fi" id="tw-chat-input" rows="1" style="flex:1;resize:none" placeholder="Type a message… (Enter to send, Shift+Enter for a new line)" onkeydown="if(event.key===\'Enter\'&&!event.shiftKey){event.preventDefault();event.stopPropagation();twChatSend()}">' + twEsc(draft) + '</textarea>'
    + '<button class="btn btn-primary btn-sm tw-ro-ok" onclick="twChatSend()">Send</button></div></div></div>';
  var box = document.getElementById('tw-chat-msgs'); if (box) box.scrollTop = box.scrollHeight;
  if (msgs.length) try { localStorage.setItem('tw_chat_read_' + twMe() + '_' + cur, msgs[msgs.length - 1].ts); } catch (e) {}
  twChatBadge();
  var inp = document.getElementById('tw-chat-input'); if (inp && document.activeElement !== inp && window.__twChatFocus) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
}
function twChatSend() {
  var inp = document.getElementById('tw-chat-input'), fEl = document.getElementById('tw-chat-file'), f = fEl && fEl.files && fEl.files[0];
  var text = inp ? inp.value.trim() : '';
  if (!text && !f) return;
  var conv = window.__twChatConv || 'ALL';
  var post = function (file) {
    twChatList().push({ id: uid(), conv: conv, from: twMe(), fromName: CU.name || twMe(), role: CU.role, text: text, file: file || null, ts: new Date().toISOString() });
    saveDB(); if (inp) inp.value = ''; if (fEl) fEl.value = '';
    window.__twChatFocus = true; renderChatPage();
  };
  if (f) uploadAttachment(f, 'chat/' + conv.replace(/[^A-Z0-9]/gi, '_'), function (r) { post(r ? { name: r.name || f.name, url: r.url, type: r.type || f.type } : null); });
  else post(null);
}
function twChatBadge() {
  var n = 0; if (CU) twChatConvs().forEach(function (k) { if (k.indexOf('DM:') === 0 && twIsBoss() && k.slice(3).split('|').indexOf(twMe()) < 0) return; n += twChatUnread(k); });
  var nav = document.querySelector('.nav-item[data-page="chat"]'); if (!nav) return;
  var b = nav.querySelector('.tw-unread'); if (!b) { b = document.createElement('span'); b.className = 'tw-unread'; b.style.marginLeft = 'auto'; nav.appendChild(b); }
  b.textContent = n; b.style.display = n ? '' : 'none';
}
function twChatExcel() {
  var conv = window.__twChatConv || 'ALL';
  var rows = twChatList().filter(function (m) { return m.conv === conv; }).map(function (m) { return [new Date(m.ts).toLocaleString('en-IN'), m.fromName || m.from, m.text, m.file ? m.file.name : '']; });
  twExcelDownload([{ name: 'Chat', rows: [['Time', 'From', 'Message', 'File']].concat(rows) }], 'TugWatch_Chat_' + twConvName(conv).replace(/[^A-Za-z0-9]+/g, '_'));
}
Object.assign(window, { renderChatPage: renderChatPage, twChatSend: twChatSend, twChatExcel: twChatExcel });
(function () {
  if (typeof PAGE_TITLES !== 'undefined') PAGE_TITLES.chat = 'Chat';
  if (typeof PAGE_HOOKS !== 'undefined') PAGE_HOOKS.chat = 'renderChatPage';
  if (typeof ALWAYS_VISIBLE_PAGES !== 'undefined' && ALWAYS_VISIBLE_PAGES.indexOf('chat') < 0) ALWAYS_VISIBLE_PAGES.push('chat');
  if (typeof TW_PAGE_COLLECTIONS !== 'undefined') TW_PAGE_COLLECTIONS.chat = ['chatMessages'];
  function addNav() {
    var dash = document.getElementById('p-dashboard'), anchor = document.querySelector('.nav-item[data-page="dashboard"]');
    if (dash && !document.getElementById('p-chat')) { var pg = document.createElement('div'); pg.className = 'page'; pg.id = 'p-chat'; dash.parentNode.appendChild(pg); }
    if (anchor && !document.querySelector('.nav-item[data-page="chat"]')) {
      var n = document.createElement('div'); n.className = 'nav-item'; n.setAttribute('data-page', 'chat');
      n.innerHTML = '<span style="width:18px;text-align:center;font-size:14px">💬</span>Chat';
      anchor.parentNode.insertBefore(n, anchor.nextSibling);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addNav); else addNav();
  /* new messages from others: refresh the badge, and the page if it is open */
  var seen = -1;
  setInterval(function () {
    if (!CU) return; var n = twChatList().length;
    if (n !== seen) { seen = n; twChatBadge(); var p = document.getElementById('p-chat'); if (p && p.classList.contains('on') || (p && p.style.display === 'block')) { window.__twChatFocus = document.activeElement && document.activeElement.id === 'tw-chat-input'; renderChatPage(); } }
  }, 2000);
})();

/* ───────────── 7. Fixes: "+" quick actions, deleting material requests ───────────── */
function twFabOpen(id, after) {
  if (typeof openModal === 'function') openModal(id); else { var m = document.getElementById(id); if (m) m.classList.add('on'); }
  try { if (typeof fillVesselSelects === 'function') fillVesselSelects(); } catch (e) {}
  if (after) try { after(); } catch (e) {}
}
window.openAddHSDModal = function () { if (typeof openHSDModal === 'function') openHSDModal(); else twFabOpen('m-hsd'); };
window.openAddCertModal = function () { twFabOpen('m-cert', function () { if (typeof twCertPickerInit === 'function') twCertPickerInit(); }); };
window.openAddMaintModal = function () { twFabOpen('m-maint', function () { if (typeof fillMaintParts === 'function') fillMaintParts(); }); };
window.openAddVoyageModal = function () { twFabOpen('m-voyage'); };
function twReqDelete(id) {
  DB.requests = typeof twCleanList === 'function' ? twCleanList(DB.requests) : (DB.requests || []);
  var i = -1; DB.requests.forEach(function (r, j) { if (r && r.id === id) i = j; });
  if (i < 0) { toast('This request was already removed', 'var(--warn)'); return; }
  var r = DB.requests[i];
  delItem(DB.requests, i, function () { if (typeof renderMatReqPage === 'function') renderMatReqPage(); else renderMatReq(); }, 'Material request ' + (r.ref || '') + ' — ' + (r.item || '') + ' (' + vname(r.vessel) + ')');
}
window.twReqDelete = twReqDelete;
