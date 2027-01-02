/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.9
   • User Management page shows the team list again
   • Companies: find & merge duplicates (keeps logo, letterhead, documents, links)
   • Document Vault: click a document to VIEW it; certificates choose their folder (or Auto)
   • Deficiencies: reference photos
   • User limits: "cannot upload" and "cannot open documents"
   • Salary: staff send the month's salary list to admins; admins mark each one paid
   • Petty Cash, Expense Claims and Bank Statements removed from the menu
   • Search covers every section
   • Crew contract: edit before printing, save a copy
   • Material requests suggest the vessel's parts and earlier requests
   • Equipment change register (AIS, VHF, radar…) that updates the vessel record
   ═══════════════════════════════════════════════════════════════════════ */

/* ───────────── 1. User Management page ───────────── */
(function () {
  var home = null;
  function card() { var tb = document.getElementById('acc-unified-tbody'); if (!tb) return null; var c = tb.closest('.data-card') || tb.closest('section') || tb.parentNode.parentNode; return c; }
  function toUsers() { var c = card(), m = document.getElementById('p-users-mirror-container'); if (!c || !m || m.contains(c)) return; if (!home) { home = document.createElement('div'); home.id = 'tw-acc-home'; c.parentNode.insertBefore(home, c); } m.appendChild(c); }
  function toHome() { var c = card(), h = document.getElementById('tw-acc-home'); if (c && h && !h.parentNode.contains(c)) h.parentNode.insertBefore(c, h); }
  renderUsers = window.renderUsers = function () { try { renderMasterGovernanceCenter(); } catch (e) {} toUsers(); };
  if (typeof renderGodPanel === 'function') { var g = renderGodPanel; renderGodPanel = window.renderGodPanel = function () { toHome(); return g.apply(this, arguments); }; }
  if (typeof PAGE_HOOKS !== 'undefined') PAGE_HOOKS.users = 'renderUsers';
})();

/* ───────────── 2. Duplicate companies ───────────── */
function twCoKey(n) { return String(n || '').toUpperCase().replace(/\b(PVT|PRIVATE|LTD|LIMITED|LLP|CO|COMPANY|M\/S|THE)\b/g, '').replace(/[^A-Z0-9]/g, '').replace(/S$/, ''); }
function twFindDupCompanies() {
  var g = {}; (DB.companies || []).forEach(function (c) { if (!c) return; var k = twCoKey(c.name); if (!k) return; (g[k] = g[k] || []).push(c); });
  return Object.keys(g).map(function (k) { return g[k]; }).filter(function (a) { return a.length > 1; });
}
function twCoScore(c) { return (c.logo ? 5 : 0) + (c.letterheadPage || c.letterheadImage ? 4 : 0) + ((c.documents || c.docs || []).length || 0) + ((c.banks || c.bankAccounts || []).length || 0) + Object.keys(c).filter(function (k) { return c[k] !== '' && c[k] != null; }).length / 10; }
function twMergeCompanies() {
  var groups = twFindDupCompanies(), old = document.getElementById('tw-dup'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-dup'; m.className = 'overlay on'; m.style.zIndex = 10060;
  m.innerHTML = '<div class="modal" style="max-width:720px;max-height:90vh;overflow:auto"><div class="modal-title">🔀 Duplicate companies</div><div class="modal-sub">Companies with the same name. Choose which one to keep — the others are merged into it (logo, letterhead, bank accounts, documents and empty fields are carried over; vessels, signatures and saved documents are re-linked) and then moved to the Recycle Bin.</div>'
    + (groups.length ? groups.map(function (g, gi) {
        var best = g.slice().sort(function (a, b) { return twCoScore(b) - twCoScore(a); })[0];
        return '<div class="data-card" style="padding:10px;margin-bottom:8px" data-g="' + gi + '">' + g.map(function (c) {
          var vs = (DB.vessels || []).filter(function (v) { return v && v.company === c.id; }).length;
          return '<label style="display:flex;gap:10px;align-items:center;padding:6px 0;border-bottom:1px solid var(--b1)"><input type="radio" name="tw-dup-' + gi + '" value="' + twEsc(c.id) + '"' + (c === best ? ' checked' : '') + '>'
            + (c.logo ? '<img src="' + twEsc(c.logo) + '" style="width:34px;height:34px;object-fit:contain;border:1px solid var(--b2);border-radius:6px;background:#fff">' : '<span style="width:34px;text-align:center">🏢</span>')
            + '<div><b>' + twEsc(c.name) + '</b><div style="font-size:11px;color:var(--t3)">' + twEsc(c.tag || '') + ' · ' + vs + ' vessel(s)' + (c.letterheadPage || c.letterheadImage ? ' · letterhead ✓' : '') + (c.gst ? ' · GST ' + twEsc(c.gst) : '') + '</div></div></label>';
        }).join('') + '</div>';
      }).join('') : '<div class="empty">No duplicate companies found ✓</div>')
    + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-dup\').remove()">Close</button>' + (groups.length ? '<button class="btn btn-primary" onclick="twMergeDo()">Merge</button>' : '') + '</div></div>';
  document.body.appendChild(m); window.__twDupGroups = groups;
}
function twMergeDo() {
  var groups = window.__twDupGroups || [];
  if (!confirm('Merge the duplicates into the ticked companies?')) return;
  if (window.TWSync && TWSync.allowMassChange) TWSync.allowMassChange(120000);
  groups.forEach(function (g, gi) {
    var keepId = (document.querySelector('input[name="tw-dup-' + gi + '"]:checked') || {}).value; if (!keepId) return;
    var keep = (DB.companies || []).filter(function (c) { return c && c.id === keepId; })[0]; if (!keep) return;
    g.forEach(function (c) {
      if (c.id === keepId) return;
      Object.keys(c).forEach(function (k) { if (k === 'id') return; var a = keep[k], b = c[k]; if ((a == null || a === '' || (Array.isArray(a) && !a.length)) && b != null && b !== '') keep[k] = b; else if (Array.isArray(a) && Array.isArray(b)) { var seen = JSON.stringify(a); b.forEach(function (x) { if (seen.indexOf(JSON.stringify(x)) < 0) a.push(x); }); } });
      (DB.vessels || []).forEach(function (v) { if (v && v.company === c.id) v.company = keepId; });
      (DB.signatures || []).forEach(function (s) { if (s && s.companies) s.companies = s.companies.map(function (x) { return x === c.id ? keepId : x; }); });
      ['printedDocs', 'crewLists', 'rationOrders'].forEach(function (col) { (DB[col] || []).forEach(function (r) { if (r && r.companyId === c.id) r.companyId = keepId; }); });
      var i = DB.companies.indexOf(c);
      try { recordToRecentDeletes('companies', c, c.name + ' (merged)', ''); } catch (e) {}
      if (i >= 0) DB.companies.splice(i, 1);
    });
  });
  saveDB(); audit('Duplicate companies merged', 'var(--warn)');
  document.getElementById('tw-dup').remove(); if (typeof renderCompanies === 'function') renderCompanies(); toast('Companies merged ✓', 'var(--ok)');
}
Object.assign(window, { twMergeCompanies: twMergeCompanies, twMergeDo: twMergeDo });
(function () {
  if (typeof renderCompanies !== 'function') return;
  var o = renderCompanies;
  renderCompanies = window.renderCompanies = function () {
    var r = o.apply(this, arguments);
    var pg = document.getElementById('p-companies'), hdr = pg && pg.querySelector('.page-hdr');
    var n = twFindDupCompanies().length;
    if (hdr && !hdr.querySelector('.tw-dup-btn')) hdr.lastElementChild.insertAdjacentHTML('afterbegin', '<button class="btn btn-outline btn-sm tw-dup-btn" style="margin-right:6px" onclick="twMergeCompanies()">🔀 Duplicates</button>');
    var b = hdr && hdr.querySelector('.tw-dup-btn'); if (b) { b.textContent = n ? '🔀 ' + n + ' duplicate(s) — merge' : '🔀 Duplicates'; b.className = 'btn btn-sm tw-dup-btn ' + (n ? 'btn-danger' : 'btn-outline'); }
    return r;
  };
})();

/* ───────────── 3. Document Vault: view; certificate folder choice ───────────── */
(function () {
  if (typeof downloadVaultDoc !== 'function') return;
  var o = downloadVaultDoc;
  downloadVaultDoc = window.downloadVaultDoc = function (a, cat, idx) {
    if (cat !== undefined && idx !== undefined) { var d = getDocFromVault(a, cat, idx); if (!d || !d.data) { toast('No document data', 'var(--err)'); return; } return twViewFile(d.data, d.name || 'document.pdf'); }
    if (typeof twViewViaDownload === 'function') return twViewViaDownload(function () { o(a); });
    return o.apply(this, arguments);
  };
})();
/* several files for one certificate: the first is the certificate itself, the rest are kept with it */
function twCertAddFiles(c, files) {
  toast('Uploading ' + files.length + ' more file(s) for ' + (c.name || 'certificate') + '…', 'var(--accent)');
  twUploadMany(files.map(function (f) { return { file: f, key: 'doc', label: f.name }; }), 'certs/' + (c.vessel || 'general'), function (up) {
    c.extraFiles = (c.extraFiles || []).concat(up.map(function (u) { return { name: u.name, data: u.url, url: u.url, type: u.type, at: u.at || new Date().toISOString() }; }));
    saveDB(); try { if (typeof renderCerts === 'function') renderCerts(); renderVaultStatutoryFolders(); } catch (e) {}
    toast((c.extraFiles.length + 1) + ' files now kept with ' + (c.name || 'this certificate') + ' ✓', 'var(--ok)');
  });
}
function twCertMoreFiles(i) {
  var c = DB.certs[i]; if (!c) return; var inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; inp.accept = '.pdf,.jpg,.jpeg,.png';
  inp.onchange = function () { var f = [].slice.call(inp.files || []); if (f.length) twCertAddFiles(c, f); }; inp.click();
}
function twCertFilesPick(i) {
  var c = DB.certs[i]; if (!c) return; var list = twCertFiles(c);
  var old = document.getElementById('tw-cfp'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-cfp'; m.className = 'overlay on'; m.style.zIndex = 10065;
  m.innerHTML = '<div class="modal" style="max-width:480px"><div class="modal-title">📎 ' + twEsc(c.name || 'Certificate') + '</div><div class="modal-sub">' + list.length + ' file(s) · ' + twEsc(vname(c.vessel)) + '</div>'
    + list.map(function (f, k) { return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 0;border-top:1px solid var(--b1);font-size:13px"><span>📄 ' + (k ? twEsc(f.name.replace((c.name || 'Cert') + ' ', '')) : 'Certificate') + '</span><span style="white-space:nowrap"><button class="btn btn-outline btn-sm tw-view-btn" onclick="twCertFileOpen(' + i + ',' + k + ')">👁 View</button>' + (k ? ' <button class="btn btn-ghost btn-sm" title="Remove this file" onclick="twCertFileDel(' + i + ',' + k + ')">🗑</button>' : '') + '</span></div>'; }).join('')
    + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-cfp\').remove()">Close</button><button class="btn btn-primary tw-noup" onclick="document.getElementById(\'tw-cfp\').remove();twCertMoreFiles(' + i + ')">➕ Add more files</button></div></div>';
  document.body.appendChild(m);
}
function twCertFileOpen(i, k) { var f = twCertFiles(DB.certs[i])[k]; if (f) twViewFile(f.data, f.name); }
function twCertFileDel(i, k) { var c = DB.certs[i]; if (!c || !k) return; if (!confirm('Remove this extra file from the certificate?')) return; c.extraFiles.splice(k - 1, 1); saveDB(); twCertFilesPick(i); }
Object.assign(window, { twCertAddFiles: twCertAddFiles, twCertMoreFiles: twCertMoreFiles, twCertFilesPick: twCertFilesPick, twCertFileOpen: twCertFileOpen, twCertFileDel: twCertFileDel });
(function () {
  if (typeof twCertPreview !== 'function') return; var o = twCertPreview;
  twCertPreview = window.twCertPreview = function (i) { var c = DB.certs[i]; if (c && (c.extraFiles || []).length) return twCertFilesPick(i); return o.apply(this, arguments); };
})();
var TW_VAULT_FOLDERS = [['auto', 'Automatic (by name)'], ['registry', 'Registry Certificate'], ['survey', 'Survey Certificate'], ['fire', 'Fire Extinguisher'], ['insurance', 'H&M Insurance'], ['pi', 'P&I Insurance'], ['general', 'General Particulars'], ['certs', 'Other Certificates']];
(function () {
  /* the list also shows the folders you made inside the chosen vessel's folder */
  function folderOptions() {
    var vid = (document.getElementById('c-vessel') || {}).value;
    var mine = (DB.vaultFolders || []).filter(function (f) { return f && f.vessel && f.vessel === vid; });
    return TW_VAULT_FOLDERS.map(function (f) { return '<option value="' + f[0] + '">' + f[1] + '</option>'; }).join('')
      + (mine.length ? '<optgroup label="Your folders for this vessel">' + mine.map(function (f) { return '<option value="custom-' + twEsc(f.id) + '">📁 ' + twEsc(f.name) + '</option>'; }).join('') + '</optgroup>' : '');
  }
  function refreshFolders() { var s = document.getElementById('c-folder'); if (!s) return; var cur = s.value, html = folderOptions(); if (s.__h === html) return; s.innerHTML = html; s.__h = html; s.value = [].some.call(s.options, function (o) { return o.value === cur; }) ? cur : 'auto'; }
  function addFolderPick() {
    var exp = document.getElementById('c-expiry'); if (!exp) return;
    if (document.getElementById('c-folder')) return refreshFolders();
    var fg = exp.closest('.fg'); if (!fg) return;
    fg.insertAdjacentHTML('afterend', '<div class="fg"><label class="fl">File in vessel folder</label><select class="fi" id="c-folder"></select></div>');
    refreshFolders();
  }
  document.addEventListener('change', function (e) { if (e.target && e.target.id === 'c-vessel') refreshFolders(); });
  /* typing a certificate name that matches one of your folders picks that folder automatically */
  document.addEventListener('input', function (e) {
    if (!e.target || e.target.id !== 'c-name') return; refreshFolders();
    var sel = document.getElementById('c-folder'); if (!sel || (sel.value !== 'auto' && !sel.__auto)) return;
    var n = String(e.target.value || '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim(), hit = '';
    if (n.length >= 3) [].forEach.call(sel.options, function (o) {
      if (hit || o.value.indexOf('custom-') !== 0) return;
      var words = o.textContent.replace('📁', '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim().split(' ').filter(function (w) { return w.length >= 3 || /\d/.test(w); });
      if (words.length && words.some(function (w) { return (' ' + n + ' ').indexOf(' ' + w + ' ') >= 0 || n.replace(/ /g, '').indexOf(w) >= 0; })) hit = o.value;
    });
    if (hit) { sel.value = hit; sel.__auto = true; } else if (sel.__auto) { sel.value = 'auto'; sel.__auto = false; }
  });
  document.addEventListener('change', function (e) { if (e.target && e.target.id === 'c-folder') e.target.__auto = false; });
  document.addEventListener('mousedown', function (e) { if (e.target && e.target.id === 'c-folder') refreshFolders(); }, true);
  setInterval(addFolderPick, 2000);
  if (typeof addCert === 'function') {
    var o = addCert;
    addCert = window.addCert = function () {
      var folder = (document.getElementById('c-folder') || {}).value || 'auto', n0 = (DB.certs || []).length;
      var fi = document.getElementById('c-file'), extra = fi && fi.files ? [].slice.call(fi.files, 1) : [];
      var before = {}; (DB.certs || []).forEach(function (c) { if (c && c.id) before[c.id] = 1; });
      var name = ((document.getElementById('c-name') || {}).value || '').trim();
      var r = o.apply(this, arguments);
      var s0 = document.getElementById('c-folder'); if (s0) { s0.value = 'auto'; s0.__auto = false; }
      /* the certificate appears only after its file has uploaded — wait for it (up to 3 minutes) */
      var t0 = Date.now();
      (function wait() {
        var c = (DB.certs || []).filter(function (x) { return x && x.id && !before[x.id] && (!name || String(x.name).toUpperCase() === name.toUpperCase()); })[0];
        if (!c) { if (Date.now() - t0 < 180000) setTimeout(wait, 700); return; }
        if (folder !== 'auto') { c.folder = folder; saveDB(); try { renderVaultStatutoryFolders(); } catch (e) {} }
        if (extra.length) twCertAddFiles(c, extra);
      })();
      return r;
    };
  }
})();

/* ───────────── 4. Deficiency photos ───────────── */
(function () {
  function addPick() {
    var d = document.getElementById('df-desc'); if (!d || document.getElementById('df-photos')) return;
    var fg = d.closest('.fg'); if (!fg) return;
    fg.insertAdjacentHTML('afterend', '<div class="fg"><label class="fl">Reference photos (optional)</label><input class="fi fi-file" type="file" id="df-photos" multiple accept="image/*,.pdf"></div>');
  }
  setInterval(addPick, 2000);
  if (typeof addDef === 'function') {
    var o = addDef;
    addDef = window.addDef = function () {
      var el = document.getElementById('df-photos'), files = el && el.files ? [].slice.call(el.files) : [], n0 = (DB.defs || []).length;
      var r = o.apply(this, arguments);
      if (files.length) setTimeout(function () {
        if ((DB.defs || []).length <= n0) return;
        var d = DB.defs[DB.defs.length - 1];
        twUploadMany(files.map(function (f) { return { file: f, key: 'photo', label: 'Photo' }; }), 'defects/' + (d.vessel || 'general'), function (up) { d.photos = (d.photos || []).concat(up.map(function (u) { return { name: u.name, url: u.url }; })); saveDB(); if (typeof renderDefs === 'function') renderDefs(); toast(up.length + ' photo(s) attached ✓', 'var(--ok)'); });
        el.value = '';
      }, 800);
      return r;
    };
  }
  if (typeof renderDefs === 'function') {
    var rd = renderDefs;
    renderDefs = window.renderDefs = function () {
      var r = rd.apply(this, arguments);
      var tb = document.getElementById('def-tbody') || document.querySelector('#p-deficiencies tbody'); if (!tb) return r;
      (DB.defs || []).forEach(function (d, i) { var tr = tb.children[i]; if (!d || !tr || !(d.photos || []).length || tr.querySelector('.tw-def-ph')) return; var td = tr.lastElementChild; td.insertAdjacentHTML('afterbegin', '<button class="btn btn-ghost btn-sm tw-def-ph" title="Reference photos" onclick="twDefPhotos(' + i + ')">📷 ' + d.photos.length + '</button>'); });
      return r;
    };
  }
})();
function twDefPhotos(i) { var d = DB.defs[i]; if (!d || !(d.photos || []).length) return; var p = d.photos[0]; twViewFile(p.url, p.name); if (d.photos.length > 1) toast(d.photos.length + ' photos — showing the first. Open ✏️ to see all.', 'var(--accent)'); }
window.twDefPhotos = twDefPhotos;

/* ───────────── 5. User limits: uploads & documents ───────────── */
(function () {
  var st = document.createElement('style');
  st.textContent = 'body.tw-noupload input[type=file],body.tw-noupload label:has(> input[type=file]),body.tw-noupload .tw-co-logo-add{display:none!important}'
    + 'body.tw-nodocs .tw-view-btn,body.tw-nodocs [onclick*="downloadVaultDoc"],body.tw-nodocs [onclick*="twViewFile"],body.tw-nodocs [onclick*="twRegViewDoc"],body.tw-nodocs [onclick*="twCertPreview"],body.tw-nodocs a[download]{display:none!important}'
    + 'body.tw-nodocs .nav-item[data-page="vault"]{display:none!important}';
  document.head.appendChild(st);
  if (typeof twApplyLimits === 'function') {
    var o = twApplyLimits;
    twApplyLimits = window.twApplyLimits = function () { o.apply(this, arguments); var L = CU && CU.role !== 'master' ? twLimits() : {}; document.body.classList.toggle('tw-noupload', !!L.noUpload); document.body.classList.toggle('tw-nodocs', !!L.noDocs); };
  }
  if (typeof twViewFile === 'function') { var v = twViewFile; twViewFile = window.twViewFile = function () { if (CU && CU.role !== 'master' && twLimits().noDocs) { uiAlert('Your account is not allowed to open documents. Ask the Master Admin.'); return; } return v.apply(this, arguments); }; }
  if (typeof twOpenUserLimits === 'function') {
    var ou = twOpenUserLimits;
    twOpenUserLimits = window.twOpenUserLimits = function () {
      ou.apply(this, arguments);
      document.querySelectorAll('#tw-ul [data-k="readOnly"]').forEach(function (cb) {
        var u = cb.dataset.u, L = twLimits(u), wrap = cb.closest('div');
        wrap.insertAdjacentHTML('beforeend', '<label style="white-space:nowrap"><input type="checkbox" data-u="' + twEsc(u) + '" data-k="noUpload"' + (L.noUpload ? ' checked' : '') + '> 📎 Cannot upload / attach files</label><label style="white-space:nowrap"><input type="checkbox" data-u="' + twEsc(u) + '" data-k="noDocs"' + (L.noDocs ? ' checked' : '') + '> 🔒 Cannot open documents (Vault, attachments)</label>');
      });
    };
  }
})();

/* ───────────── 6. Salary: list for payment → admins mark paid ───────────── */
function twSalList() { DB.salaryRuns = typeof twCleanList === 'function' ? twCleanList(DB.salaryRuns) : (DB.salaryRuns || []); return DB.salaryRuns; }
function twSalDue(month) {
  return (DB.crew || []).filter(function (m) { return m && Number(m.sal) > 0 && !(DB.salaries || []).some(function (s) { return s && s.crewName === m.name && s.month === month; }); })
    .map(function (m) { return { crewName: m.name, vessel: m.vessel || '', rank: m.rank || m.role || '', amount: Number(m.sal) || 0, bank: [m.bankName || m.bank, m.acNo || m.bankAc || m.account, m.ifsc].filter(Boolean).join(' · '), paid: false }; });
}
function twSalSend() {
  var month = prompt('Salary list for which month? (YYYY-MM)', today().slice(0, 7)); if (!month || !/^\d{4}-\d{2}$/.test(month)) return;
  var items = twSalDue(month); if (!items.length) { uiAlert('Everyone with a salary is already paid for ' + month + ' ✓'); return; }
  var total = items.reduce(function (s, i) { return s + i.amount; }, 0);
  var run = { id: uid(), month: month, items: items, total: total, status: 'Sent', by: CU ? CU.name : '', at: new Date().toISOString() };
  twSalList().push(run); saveDB();
  var msg = '💰 Salary list for ' + month + ' sent for payment: ' + items.length + ' crew, total ' + twAmt(total, 'INR') + ' — by ' + (CU ? CU.name : '');
  audit(msg, 'var(--accent)');
  if (typeof pushNotification === 'function') pushNotification(msg, 'info', 'admins');
  try { twChatList().push({ id: uid(), conv: 'ADMINS', from: twMe(), fromName: CU.name, role: CU.role, text: msg + '\n' + items.map(function (i) { return '• ' + i.crewName + ' (' + vname(i.vessel) + ') ' + twAmt(i.amount, 'INR'); }).join('\n'), ts: new Date().toISOString() }); saveDB(); } catch (e) {}
  toast('Salary list sent to admins ✓', 'var(--ok)'); twSalPanel();
}
function twSalMarkPaid(runId, idx) {
  if (!CU || (CU.role !== 'master' && CU.role !== 'admin')) { uiAlert('Only admins can mark salaries as paid.'); return; }
  var run = twSalList().filter(function (r) { return r.id === runId; })[0]; if (!run) return; var it = run.items[idx]; if (!it || it.paid) return;
  var ref = prompt('Mark paid: ' + it.crewName + ' — ' + twAmt(it.amount, 'INR') + '\n\nPayment reference / UTR (optional):', ''); if (ref === null) return;
  it.paid = true; it.paidOn = today(); it.ref = ref; it.paidBy = CU.name;
  DB.salaries = DB.salaries || [];
  var m = (DB.crew || []).filter(function (c) { return c && c.name === it.crewName; })[0];
  DB.salaries.push(meta({ id: uid(), crewIdx: m ? DB.crew.indexOf(m) : -1, crewName: it.crewName, vessel: it.vessel, month: run.month, gross: it.amount, deductions: 0, net: it.amount, mode: 'Bank Transfer', rem: 'Salary list ' + run.month + (ref ? ' · Ref ' + ref : ''), date: today() }));
  if (run.items.every(function (i) { return i.paid; })) { run.status = 'Paid'; if (typeof pushNotification === 'function') pushNotification('✅ Salary list ' + run.month + ' fully paid', 'success', 'all'); }
  saveDB(); audit('Salary paid: ' + it.crewName + ' ' + run.month + ' ' + twAmt(it.amount, 'INR'), 'var(--ok)'); twSalPanel();
}
function twSalPanel() {
  var host = document.getElementById('p-salary'); if (!host) return;
  var box = document.getElementById('tw-sal-runs'); if (!box) { box = document.createElement('div'); box.id = 'tw-sal-runs'; var hdr = host.querySelector('.page-hdr'); if (hdr) hdr.insertAdjacentElement('afterend', box); else host.insertBefore(box, host.firstChild); }
  var admin = CU && (CU.role === 'master' || CU.role === 'admin');
  var runs = twSalList().filter(function (r) { return r.status !== 'Paid' || r.month >= today().slice(0, 7); }).sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); }).slice(0, 4);
  box.innerHTML = '<div class="data-card" style="padding:12px;margin-bottom:12px;border-left:4px solid var(--accent)"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><b>💰 Salary lists for payment</b><button class="btn btn-primary btn-sm" onclick="twSalSend()">📤 Send this month\'s list to admin</button></div>'
    + (runs.length ? runs.map(function (r) {
        var paid = r.items.filter(function (i) { return i.paid; }).length;
        return '<div style="margin-top:10px"><div style="font-size:12px;font-weight:700">' + r.month + ' — ' + r.items.length + ' crew · ' + twAmt(r.total, 'INR') + ' · <span style="color:' + (r.status === 'Paid' ? 'var(--ok)' : 'var(--warn)') + '">' + (r.status === 'Paid' ? 'All paid ✓' : paid + ' of ' + r.items.length + ' paid') + '</span> <span style="color:var(--t3);font-weight:400">sent by ' + twEsc(r.by) + '</span></div>'
          + '<table class="tw-reg-table" style="width:100%;border-collapse:collapse;margin-top:4px"><tr><th>Crew</th><th>Vessel</th><th>Amount</th><th>Bank</th><th></th></tr>' + r.items.map(function (i, k) {
            return '<tr><td>' + twEsc(i.crewName) + '</td><td>' + twEsc(vname(i.vessel)) + '</td><td>' + twAmt(i.amount, 'INR') + '</td><td style="font-size:11px">' + twEsc(i.bank) + '</td><td>' + (i.paid ? '<span style="color:var(--ok);font-weight:700">✓ Paid ' + fmtDate(i.paidOn) + (i.ref ? ' · ' + twEsc(i.ref) : '') + '</span>' : (admin ? '<button class="btn btn-ok btn-sm" onclick="twSalMarkPaid(\'' + r.id + '\',' + k + ')">✅ Mark paid</button>' : '<span style="color:var(--warn)">Pending</span>')) + '</td></tr>';
          }).join('') + '</table></div>';
      }).join('') : '<div style="font-size:12px;color:var(--t3);margin-top:6px">No lists sent yet. Staff send the month\'s list here; admins mark each salary paid.</div>') + '</div>';
}
Object.assign(window, { twSalSend: twSalSend, twSalMarkPaid: twSalMarkPaid, twSalPanel: twSalPanel });
(function () { if (typeof renderSalary !== 'function') return; var o = renderSalary; renderSalary = window.renderSalary = function () { var r = o.apply(this, arguments); try { twSalPanel(); } catch (e) {} return r; }; })();

/* ───────────── 7. Removed sections ───────────── */
(function () {
  var gone = ['expenses', 'staff-expenses', 'bank-statements'];
  var st = document.createElement('style'); st.textContent = gone.map(function (p) { return '.nav-item[data-page="' + p + '"]'; }).join(',') + '{display:none!important}'; document.head.appendChild(st);
  if (typeof canAccessPage === 'function') { var o = canAccessPage; canAccessPage = window.canAccessPage = function (p) { if (gone.indexOf(p) >= 0) return false; return o.apply(this, arguments); }; }
  if (typeof SYSTEM_SEARCH_PAGES !== 'undefined' && Array.isArray(SYSTEM_SEARCH_PAGES)) for (var i = SYSTEM_SEARCH_PAGES.length - 1; i >= 0; i--) if (gone.indexOf(SYSTEM_SEARCH_PAGES[i].page || SYSTEM_SEARCH_PAGES[i].id) >= 0) SYSTEM_SEARCH_PAGES.splice(i, 1);
})();

/* ───────────── 8. Search everything ───────────── */
var TW_SEARCH_EXTRA = [
  ['surveyApplications', 'survey-applied', '📝', 'Survey Applied', function (r) { return [r.surveyType + ' — ' + vname(r.vessel), r.authority + ' · ' + (r.status || '')]; }],
  ['ndcRecords', 'ndc', '⚓', 'NDC', function (r) { return ['NDC ' + r.ndcNo + ' — ' + vname(r.vessel), (r.fromPort || '') + ' → ' + (r.toPort || '') + ' · ' + (r.issuedBy || '')]; }],
  ['portClearances', 'port-clearance', '🛃', 'Port Clearance', function (r) { return ['PC ' + r.pcNo + ' — ' + vname(r.vessel), (r.fromPort || '') + ' → ' + (r.toPort || '')]; }],
  ['rationOrders', 'ration', '🍚', 'Crew Ration', function (r) { return [(r.ref || 'Ration') + ' — ' + vname(r.vessel), (r.vendor || '') + ' · ' + (r.status || '')]; }],
  ['partSpecs', 'part-specs', '🔩', 'Filters & Parts', function (r) { return [(r.part || r.equipment) + (r.partNo ? ' · ' + r.partNo : ''), vname(r.vessel) + ' · ' + (r.equipment || '')]; }],
  ['equipChanges2', 'equip-changes', '📡', 'Equipment change', function (r) { return [(r.equipType || '') + ' — ' + vname(r.vessel), (r.newMake || '') + ' ' + (r.newSr || '')]; }],
  ['vehicles', 'vehicles', '🚗', 'Vehicles', function (r) { return [(r.regNo || '') + ' ' + (r.model || ''), (r.driver || '') + ' ' + (r.type || '')]; }],
  ['companies', 'companies', '🏢', 'Companies', function (r) { return [r.name, (r.gst || '') + ' ' + (r.address || '')]; }],
  ['chatMessages', 'chat', '💬', 'Chat', function (r) { return [(r.fromName || r.from) + ': ' + String(r.text || '').slice(0, 80), new Date(r.ts).toLocaleString('en-IN')]; }],
  ['crewContracts', 'crew-contracts', '📄', 'Crew contract', function (r) { return [(r.crewName || r.name || 'Contract') + ' — ' + vname(r.vessel), r.rank || '']; }],
  ['signatures', 'companies', '✍', 'Signature', function (r) { return [r.name, r.desig || '']; }]
];
function twExtraSearch(q) {
  q = String(q || '').toLowerCase().trim(); if (q.length < 2) return [];
  var out = [];
  document.querySelectorAll('.nav-item[data-page]').forEach(function (n) { if (n.offsetParent && n.textContent.toLowerCase().indexOf(q) >= 0) out.push({ icon: '📂', title: n.textContent.replace(/\d+$/, '').trim(), sub: 'Open section', page: n.dataset.page }); });
  TW_SEARCH_EXTRA.forEach(function (e) {
    (DB[e[0]] || []).forEach(function (r) { if (!r || out.length > 60) return; if (JSON.stringify(r).toLowerCase().replace(/"data:[^"]*"/g, '').indexOf(q) < 0) return; var t = e[4](r); out.push({ icon: e[2], title: t[0], sub: e[3] + ' · ' + t[1], page: e[1] }); });
  });
  return out;
}
(function () {
  if (typeof runGlobalSearch !== 'function') return;
  var o = runGlobalSearch;
  runGlobalSearch = window.runGlobalSearch = function (q) {
    var r = o.apply(this, arguments);
    clearTimeout(window.__twSx); window.__twSx = setTimeout(function () {
      var res = twExtraSearch(q); if (!res.length) return;
      ['search-result-list', 'panel-search-results'].forEach(function (id) {
        var host = document.getElementById(id); if (!host) return;
        var old = host.querySelector('.tw-sx-xres'); if (old) old.remove();
        host.insertAdjacentHTML('beforeend', '<div class="tw-sx-xres"><div style="font-size:10px;font-weight:800;color:var(--accent);text-transform:uppercase;letter-spacing:.7px;padding:10px 12px 4px">More results (' + res.length + ')</div>'
          + res.map(function (x) { return '<div style="display:flex;gap:10px;padding:8px 12px;cursor:pointer;border-top:1px solid var(--b1)" onclick="try{closeGlobalSearch()}catch(e){}try{closeSearchPanel()}catch(e){};go(\'' + x.page + '\')"><span>' + x.icon + '</span><div><div style="font-size:12.5px;font-weight:700">' + twEsc(x.title) + '</div><div style="font-size:11px;color:var(--t3)">' + twEsc(x.sub) + '</div></div></div>'; }).join('') + '</div>');
        var sum = document.getElementById('search-result-summary'); if (sum && /no results|0 result/i.test(sum.textContent)) sum.textContent = res.length + ' result(s)';
      });
    }, 450);
    return r;
  };
})();

/* ───────────── 9. Text spilling out of cards (compliance pages and others) ───────────── */
(function () { var st = document.createElement('style'); st.textContent = '#compliance-content .data-card{padding:14px 18px!important;overflow:hidden}#compliance-content .data-card *{max-width:100%;overflow-wrap:anywhere}.data-card td,.data-card th{overflow-wrap:break-word;word-break:normal;hyphens:none}'; document.head.appendChild(st); })();

/* ───────────── 10. Crew contract: edit before printing, any letterhead ───────────── */
function twContractEdit(id, companyId, htmlOverride) {
  var c = (DB.crewContracts || []).filter(function (x) { return x && x.id === id; })[0]; if (!c) return;
  var v = (DB.vessels || []).filter(function (x) { return x && x.id === c.vessel; })[0];
  var co = companyId != null ? companyId : (c.companyId || (v && v.company) || '');
  var html = htmlOverride || c.bodyHtml || twEsc(c.body || '').replace(/\n/g, '<br>');
  var old = document.getElementById('tw-ed'); if (old) old.remove();
  twDocEditor({ title: 'Crew contract — ' + (c.crewName || c.name || ''), html: html, companyId: co, font: 'Georgia' });
  var ed = document.getElementById('tw-ed'), bar = ed && ed.querySelector('strong'); if (!bar) return;
  bar.insertAdjacentHTML('afterend', '<select class="fi" style="width:auto;margin-right:6px;padding:4px 6px;font-size:12px" title="Letterhead" onchange="twContractEdit(\'' + id + '\',this.value,document.getElementById(\'tw-ed-body\').innerHTML)"><option value="">No letterhead</option>' + (DB.companies || []).filter(Boolean).map(function (x) { return '<option value="' + twEsc(x.id) + '"' + (x.id === co ? ' selected' : '') + '>' + twEsc(x.name) + '</option>'; }).join('') + '</select>'
    + '<button class="btn btn-ok btn-sm" style="margin-right:6px" onclick="twContractSave(\'' + id + '\')">💾 Save changes to contract</button>');
  window.__twEdContract = { id: id, co: co };
}
function twContractSave(id) {
  var c = (DB.crewContracts || []).filter(function (x) { return x && x.id === id; })[0], b = document.getElementById('tw-ed-body'); if (!c || !b) return;
  c.bodyHtml = b.innerHTML; c.body = b.innerText; c.companyId = (window.__twEdContract || {}).co || c.companyId || ''; c._editedBy = CU ? CU.name : ''; c._editedAt = new Date().toISOString();
  saveDB(); audit('Crew contract edited: ' + (c.crewName || c.name || ''), 'var(--accent)'); toast('Contract saved ✓ — print from the toolbar', 'var(--ok)');
}
printContract = window.printContract = function (id) { twContractEdit(id); };
Object.assign(window, { twContractEdit: twContractEdit, twContractSave: twContractSave });

/* ───────────── 11. Material request: suggest the vessel's parts and earlier requests ───────────── */
document.addEventListener('focusin', function (e) {
  if (!e.target || e.target.id !== 'mr-item') return;
  var vid = (document.getElementById('mr-vessel') || {}).value, s = {};
  (DB.partSpecs || []).forEach(function (p) { if (p && (!vid || p.vessel === vid)) s[[p.part || p.equipment, p.partNo ? '(P/N ' + p.partNo + ')' : '', p.make || ''].filter(Boolean).join(' ').toUpperCase()] = 1; });
  (DB.requests || []).forEach(function (r) { if (r && r.item && (!vid || r.vessel === vid)) s[String(r.item).toUpperCase()] = 1; });
  var dl = document.getElementById('tw-mr-dl'); if (!dl) { dl = document.createElement('datalist'); dl.id = 'tw-mr-dl'; document.body.appendChild(dl); }
  dl.innerHTML = Object.keys(s).slice(0, 300).map(function (x) { return '<option value="' + x.replace(/"/g, '&quot;') + '">'; }).join('');
  e.target.setAttribute('list', 'tw-mr-dl'); e.target.setAttribute('autocomplete', 'off');
});

/* ───────────── 12. Equipment change register ───────────── */
var TW_EQ_MAP = { 'AIS': ['aisMake', null, 'aisSr'], 'RADAR': ['radarMake', 'radarModel', 'radarSr'], 'GPS': ['gpsMake', 'gpsModel', 'gpsSr'], 'ECHO SOUNDER': ['echoMake', 'echoModel', 'echoSr'], 'EPIRB': ['epirbMake', 'epirbModel', 'epirbSr'], 'SART': ['sartMake', 'sartModel', 'sartSr'], 'VHF': ['vhfMake', 'vhfModel', 'vhfSr'], 'MAIN ENGINE': ['engmodel', null, 'engSr'], 'GENERATOR': ['gensetMake', null, 'gensetSr'], 'INVERTER (SOLAR)': ['inverterMake', null, 'inverterSr'] };
if (typeof TW_REGISTERS !== 'undefined') {
  TW_REGISTERS['equip-changes'] = {
    col: 'equipChanges2', icon: '📡', title: 'Equipment changes', nav: 'Equipment Changes',
    sub: 'Every replacement of AIS, VHF, radar, GPS, EPIRB, engines… The vessel record is updated with the new make, model and serial number.',
    statuses: ['Fitted', 'Planned', 'Removed'],
    fields: [['vessel', 'Vessel', 'vessel', 1], ['equipType', 'Equipment', 'select:' + Object.keys(TW_EQ_MAP).join('|') + '|OTHER', 1], ['changeDate', 'Date of change', 'date', 1],
      ['oldMake', 'Old — make / model', 'text'], ['oldSr', 'Old — Sr. No.', 'text'], ['newMake', 'New — make', 'text', 1], ['newModel', 'New — model', 'text'], ['newSr', 'New — Sr. No.', 'text', 1],
      ['reason', 'Reason', 'text'], ['doneBy', 'Fitted by (vendor / technician)', 'text'], ['status', 'Status', 'status', 1], ['remarks', 'Remarks', 'textarea']],
    docs: [['invoice', 'Invoice / service report', 0, 1], ['cert', 'Certificate / approval (e.g. WPC, type approval)', 0, 1]],
    notify: function (r) { return '📡 ' + r.equipType + ' changed on ' + vname(r.vessel) + ': ' + (r.oldMake || '?') + ' → ' + r.newMake + ' ' + (r.newModel || '') + ' (Sr ' + r.newSr + ')'; },
    summary: function (r) { return r.equipType + ' → ' + r.newMake; }
  };
  var pgx = 'equip-changes';
  if (typeof PAGE_TITLES !== 'undefined') PAGE_TITLES[pgx] = 'Equipment changes';
  if (typeof PAGE_HOOKS !== 'undefined') PAGE_HOOKS[pgx] = 'renderReg_equip_changes';
  if (typeof ALWAYS_VISIBLE_PAGES !== 'undefined' && ALWAYS_VISIBLE_PAGES.indexOf(pgx) < 0) ALWAYS_VISIBLE_PAGES.push(pgx);
  if (typeof TW_PAGE_COLLECTIONS !== 'undefined') TW_PAGE_COLLECTIONS[pgx] = ['equipChanges2'];
  window.renderReg_equip_changes = function () { renderRegisterPage(pgx); };
  window['__twReg_equip_changes_set'] = function (k, v) { var st = window['__twReg_' + pgx] = window['__twReg_' + pgx] || {}; st[k] = v; renderRegisterPage(pgx); };
  (function () {
    function addNav() {
      var dash = document.getElementById('p-dashboard'), anchor = document.querySelector('.nav-item[data-page="equip-register"]') || document.querySelector('.nav-item[data-page="port-clearance"]');
      if (dash && !document.getElementById('p-' + pgx)) { var pg = document.createElement('div'); pg.className = 'page'; pg.id = 'p-' + pgx; dash.parentNode.appendChild(pg); }
      if (anchor && !document.querySelector('.nav-item[data-page="' + pgx + '"]')) { var n = document.createElement('div'); n.className = 'nav-item'; n.setAttribute('data-page', pgx); n.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12 12v9M8 21h8M5 8a7 7 0 0114 0M8 10a4 4 0 018 0"/><circle cx="12" cy="11" r="1"/></svg>Equipment Changes'; anchor.parentNode.insertBefore(n, anchor.nextSibling); }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addNav); else addNav();
  })();
  if (typeof twRegSave === 'function') {
    var o2 = twRegSave;
    twRegSave = window.twRegSave = function (page, id) {
      var form = {}; if (page === pgx) ['vessel', 'equipType', 'newMake', 'newModel', 'newSr', 'status', 'changeDate'].forEach(function (k) { var x = ((document.getElementById('trg-' + k) || {}).value || '').trim(); form[k] = k === 'vessel' ? x : x.toUpperCase(); });
      var r = o2.apply(this, arguments);
      if (page === pgx && form.vessel && form.status === 'FITTED') setTimeout(function () {
        var v = (DB.vessels || []).filter(function (x) { return x && x.id === form.vessel; })[0], map = TW_EQ_MAP[form.equipType]; if (!v || !map) return;
        if (map[0]) v[map[0]] = map[1] ? form.newMake : [form.newMake, form.newModel].filter(Boolean).join(' ');
        if (map[1] && form.newModel) v[map[1]] = form.newModel;
        if (map[2] && form.newSr) v[map[2]] = form.newSr;
        v.equipUpdatedAt = form.changeDate || today(); saveDB();
        audit('Vessel ' + v.name + ' record updated: ' + form.equipType + ' ' + form.newMake + ' Sr ' + form.newSr, 'var(--accent)');
        toast(v.name + ' record updated with the new ' + form.equipType.toLowerCase() + ' ✓', 'var(--ok)');
      }, 2500);
      return r;
    };
  }
}

/* ───────────── 13. Login screen: lighter background (large blur filters made typing lag on slower phones/laptops) ───────────── */
(function () { var st = document.createElement('style'); st.textContent = '#login-screen > [aria-hidden] > div{filter:none!important}#login-screen{contain:strict}'; document.head.appendChild(st); })();

/* ───────────── 14. Show the real version on the login screen, splash and sidebar ───────────── */
(function () {
  function paint() { var v = 'v' + (window.TW_APP_VERSION || ''); if (v === 'v') return; var sg = false; try { sg = /asia-southeast1/.test(FIREBASE_CONFIG.databaseURL); } catch (e) {} document.querySelectorAll('.login-ver-badge,.logo-ver,.splash-wordmark p').forEach(function (e) { var t = v + (sg && e.classList.contains('logo-ver') ? ' · SG' : ''); if (e.textContent.trim() !== t) e.textContent = t; if (e.classList.contains('logo-ver')) e.title = 'Database: ' + (sg ? 'Singapore (asia-southeast1)' : 'USA (us-central1)'); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paint); else paint();
  setTimeout(paint, 3000);
})();

/* ───────────── 15. Shrink oversized pictures stored inside company profiles ─────────────
   Logos, stamps and letterheads were stored at camera / scanner size (one logo was 3.8 MB). Every company
   save sent ~12 MB to the cloud, which timed out ("Retry") and made the app stutter. Pictures are resized
   once to a sensible print size (letterhead ≈ A4 at 150 dpi, logo / stamp / signature ≤ 600 px). */
var TW_IMG_RULES = { logo: [600, 'png'], stamp: [700, 'png'], stampImage: [700, 'png'], signature: [700, 'png'], sigImage: [700, 'png'], image: [700, 'png'], letterhead: [1240, 'jpeg'], letterheadImage: [1240, 'jpeg'], letterheadPage: [1240, 'jpeg'], footerImage: [1240, 'jpeg'], headerImage: [1240, 'jpeg'] };
function twShrinkDataUrl(src, maxW, fmt) {
  return new Promise(function (res) {
    var im = new Image();
    im.onload = function () {
      var w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, maxW / Math.max(w, 1));
      var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
      var g = c.getContext('2d'); if (fmt === 'jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
      g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height);
      var out = c.toDataURL('image/' + fmt, 0.85);
      if (fmt === 'png' && out.length > 400000) { var j = c.toDataURL('image/webp', 0.9); if (j.indexOf('data:image/webp') === 0 && j.length < out.length) out = j; }
      res(out.length < src.length * 0.9 ? out : null);
    };
    im.onerror = function () { res(null); };
    im.src = src;
  });
}
function twCompactCompanyImages(silent) {
  var jobs = [];
  ['companies', 'signatures'].forEach(function (col) {
    (DB[col] || []).forEach(function (rec) {
      if (!rec) return;
      Object.keys(TW_IMG_RULES).forEach(function (f) {
        var v = rec[f]; if (typeof v !== 'string' || v.indexOf('data:image/') !== 0 || v.length < 250000 || /svg/.test(v.slice(0, 30))) return;
        jobs.push(function () { return twShrinkDataUrl(v, TW_IMG_RULES[f][0], TW_IMG_RULES[f][1]).then(function (o) { if (o && rec[f] === v) { rec[f] = o; return v.length - o.length; } return 0; }); });
      });
    });
  });
  if (!jobs.length) { if (!silent) toast('Pictures are already a good size ✓', 'var(--ok)'); return Promise.resolve(0); }
  var saved = 0, p = Promise.resolve();
  jobs.forEach(function (j) { p = p.then(j).then(function (n) { saved += n; }); });
  return p.then(function () {
    if (saved > 0) { saveDB(); audit('Company pictures resized — ' + (saved / 1048576).toFixed(1) + ' MB smaller', 'var(--accent)'); toast('Company pictures resized — data is ' + (saved / 1048576).toFixed(1) + ' MB lighter ✓', 'var(--ok)'); }
    return saved;
  });
}
window.twCompactCompanyImages = twCompactCompanyImages;
/* checked after each sign-in for the Master / Admin (also catches newly uploaded big pictures), a while after sign-in when the app is idle */
(function () {
  var t = setInterval(function () {
    if (!window.CU || (CU.role !== 'master' && CU.role !== 'admin')) return;
    if (!window.TWSync || !TWSync.ready || !TWSync.ready()) return;
    clearInterval(t);
    setTimeout(function () { twCompactCompanyImages(true); }, 20000);
  }, 5000);
})();

/* ───────────── 16. Tasks are for office people, not vessel crew ───────────── */
function twOfficePeople() {
  var seen = {}, out = [];
  function add(p, role) {
    if (!p) return; var name = String(p.name || p.fullName || p.username || '').trim(); if (!name) return;
    var key = name.toUpperCase(); if (seen[key]) return; seen[key] = 1;
    out.push({ id: p.id || p.username || name, name: name, role: role || p.desig || p.designation || p.role || 'Staff' });
  }
  (DB.accounts || []).forEach(function (a) { if (a && a.role !== 'crew' && !a.disabled) add(a); });
  (DB.users || []).forEach(function (u) { add(u); });
  (DB.dynamicAdmins || []).forEach(function (a) { add(a, 'Admin'); });
  (DB.officeStaff || []).forEach(function (s) { add(s); });
  if (window.CU) add({ id: CU.id || CU.username, name: CU.name, role: CU.role === 'master' ? 'Master Admin' : CU.role });
  return out.sort(function (a, b) { return a.name.localeCompare(b.name); });
}
function twFillOfficeSelect(id, placeholder) {
  var el = document.getElementById(id); if (!el || el.tagName !== 'SELECT') return;
  var cur = el.value;
  el.innerHTML = '<option value="">' + placeholder + '</option>' + twOfficePeople().map(function (p) { return '<option value="' + twEsc(p.id) + '">' + twEsc(p.name) + ' (' + twEsc(p.role) + ')</option>'; }).join('');
  if (cur) el.value = cur;
}
window.twOfficePeople = twOfficePeople;
(function () {
  if (typeof openModal === 'function') { var om = openModal; openModal = window.openModal = function (id) { var r = om.apply(this, arguments); if (id === 'm-task-add') [0, 60, 400].forEach(function (ms) { setTimeout(function () { twFillOfficeSelect('tl-assign', '— Select office staff —'); }, ms); }); if (id === 'm-ticker-config') twFillOfficeSelect('tk-task-staff', 'Select office staff…'); return r; }; }
  ['fillVesselSelects', 'fillAssignSelects'].forEach(function (fn) { if (typeof window[fn] !== 'function') return; var f = window[fn]; window[fn] = function () { var r = f.apply(this, arguments); twFillOfficeSelect('tl-assign', '— Select office staff —'); return r; }; try { if (fn === 'fillVesselSelects') fillVesselSelects = window[fn]; else fillAssignSelects = window[fn]; } catch (e) {} });
  if (typeof populateStaffSelectsInTicker === 'function') { var ps = populateStaffSelectsInTicker; populateStaffSelectsInTicker = window.populateStaffSelectsInTicker = function () { var r = ps.apply(this, arguments); twFillOfficeSelect('tk-task-staff', 'Select office staff…'); return r; }; }
  if (typeof allocateStaffTaskFromTicker === 'function') {
    var al = allocateStaffTaskFromTicker;
    allocateStaffTaskFromTicker = window.allocateStaffTaskFromTicker = function () {
      var sel = document.getElementById('tk-task-staff'), nm = sel && sel.selectedIndex > 0 ? sel.options[sel.selectedIndex].text.replace(/ \([^)]*\)$/, '') : '';
      var r = al.apply(this, arguments);
      try { var t = ((DB.masterConfig || {}).allocatedTasks || [])[0]; if (t && nm && t.staffName === 'Staff Member') { t.staffName = nm; saveDB(); } } catch (e) {}
      return r;
    };
  }
})();

/* ───────────── 17. Vessel name prefix (M.V., M.T., TUG…) chosen per vessel; blank = none ───────────── */
function twVPre(v) { var p = v && String(v.prefix || '').trim(); return p ? p + ' ' : ''; }
window.twVPre = twVPre;
document.addEventListener('focusin', function (e) {
  if (!e.target || e.target.id !== 'edx-prefix') return;
  var dl = document.getElementById('tw-vpre-dl'); if (!dl) { dl = document.createElement('datalist'); dl.id = 'tw-vpre-dl'; dl.innerHTML = ['M.V.', 'M.T.', 'TUG', 'M.TUG', 'T.B.', 'M.L.', 'BARGE', 'M.B.', 'S.T.'].map(function (x) { return '<option value="' + x + '">'; }).join(''); document.body.appendChild(dl); }
  e.target.setAttribute('list', 'tw-vpre-dl');
});

/* ───────────── 18. Company documents shown in the Document Vault ───────────── */
var TW_CO_DOC_LABEL = { gst: 'GST Certificate', msme: 'MSME / Udyam Certificate', pan: 'PAN Card', coi: 'Incorporation Certificate', cin: 'Incorporation Certificate', tan: 'TAN', iec: 'IEC', cheque: 'Cancelled Cheque', partnership: 'Partnership Deed', moa: 'MOA / AOA' };
function twCoDocs(c) {
  var out = [];
  var md = c.mandatoryDocs || {};
  Object.keys(md).forEach(function (k) { var d = md[k]; if (d && (d.data || d.url)) out.push({ title: TW_CO_DOC_LABEL[k] || k.toUpperCase(), name: d.name || k, data: d.data || d.url }); });
  (Array.isArray(c.docs) ? c.docs : []).forEach(function (d) { if (d && (d.data || d.url)) out.push({ title: d.title || d.name || 'Document', name: d.name || d.title || 'document', data: d.data || d.url }); });
  ['letterheadPage', 'letterheadImage', 'stampImage'].forEach(function (k) { if (c[k] && /^data:|^https?:/.test(c[k])) out.push({ title: { letterheadPage: 'Letterhead', letterheadImage: 'Letterhead', stampImage: 'Stamp / Seal' }[k], name: k + '.png', data: c[k] }); });
  var seen = {}; return out.filter(function (d) { if (seen[d.title]) return false; seen[d.title] = 1; return true; });
}
function twCoDocView(ci, di) { var c = (DB.companies || []).filter(Boolean)[ci]; if (!c) return; var d = twCoDocs(c)[di]; if (d) twViewFile(d.data, d.name); }
window.twCoDocView = twCoDocView;
function twRenderVaultCompanies() {
  var host = document.getElementById('vault-statutory-section'); if (!host) return;
  var box = document.getElementById('tw-vault-co'); if (!box) { box = document.createElement('div'); box.id = 'tw-vault-co'; host.parentNode.insertBefore(box, host.nextSibling); }
  var cos = (DB.companies || []).filter(Boolean);
  box.innerHTML = '<div class="data-card" style="padding:14px;margin-top:14px"><div style="font-weight:800;font-size:14px;margin-bottom:10px">🏢 Company documents</div>'
    + (cos.length ? '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px">' + cos.map(function (c, ci) {
        var docs = twCoDocs(c);
        return '<div style="border:1px solid var(--b2);border-radius:10px;padding:10px"><div style="display:flex;gap:8px;align-items:center;margin-bottom:6px">' + (c.logo ? '<img src="' + twEsc(c.logo) + '" style="width:28px;height:28px;object-fit:contain">' : '🏢') + '<b style="font-size:12.5px">' + twEsc(c.name) + '</b><span style="margin-left:auto;font-size:11px;color:var(--t3)">' + docs.length + ' doc(s)</span></div>'
          + (docs.length ? docs.map(function (d, di) { return '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:4px 0;border-top:1px solid var(--b1);font-size:12px"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">📄 ' + twEsc(d.title) + '</span><button class="btn btn-ghost btn-sm tw-view-btn" onclick="twCoDocView(' + ci + ',' + di + ')">👁 View</button></div>'; }).join('') : '<div style="font-size:11px;color:var(--t3)">No documents uploaded.</div>') + '</div>';
      }).join('') + '</div>' : '<div class="empty">No companies yet.</div>') + '</div>';
}
(function () { if (typeof renderVault !== 'function') return; var o = renderVault; renderVault = window.renderVault = function () { var r = o.apply(this, arguments); try { twRenderVaultCompanies(); } catch (e) { console.warn(e); } return r; }; })();

/* certificate rows: a 📎 button to see all files of a certificate and add more */
(function () {
  if (typeof renderCerts !== 'function') return; var o = renderCerts;
  renderCerts = window.renderCerts = function () {
    var r = o.apply(this, arguments);
    document.querySelectorAll('#p-certificates [onclick^="twCertPreview("]').forEach(function (b) {
      var m = b.getAttribute('onclick').match(/twCertPreview\((\d+)\)/); if (!m || b.parentNode.querySelector('.tw-cf-btn')) return;
      var i = +m[1], c = DB.certs[i], n = c ? twCertFiles(c).length : 0;
      b.insertAdjacentHTML('afterend', '<button class="btn btn-ghost btn-sm tw-cf-btn" title="All files of this certificate — add more" onclick="twCertFilesPick(' + i + ')">📎' + (n > 1 ? ' ' + n : '+') + '</button>');
    });
    return r;
  };
})();
