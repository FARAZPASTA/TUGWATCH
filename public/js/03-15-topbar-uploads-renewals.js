/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.14
   • Tidier top bar: Excel / Briefing / Backup in one "Tools" menu, Password / Sign out under your name,
     the save status is a small cloud icon
   • Uploads panel like Google Drive: every file and folder with its % progress, bottom-right
   • Certificate renewal: due in 30 days → Mark applied → Mark new issued → Upload the new certificate
     (the old one is kept as a previous version)
   ═══════════════════════════════════════════════════════════════════════ */

/* ───────────── 1. Top bar ───────────── */
(function () {
  var st = document.createElement('style');
  st.textContent = [
    '#tw-sync-chip{min-width:30px!important;width:30px;height:30px;padding:0!important;border-radius:8px!important;display:inline-flex!important;align-items:center;justify-content:center;font-size:15px!important;border:1px solid var(--b2)!important;background:var(--bg2)!important}',
    '#topbar-actions{gap:6px!important}',
    '#global-search-wrap{max-width:280px!important;min-width:140px!important}',
    '#topbar-center{min-width:0;overflow:hidden}',
    '.tw-tools{position:relative}.tw-tools-menu{position:absolute;right:0;top:38px;min-width:220px;background:var(--bg1,#fff);border:1px solid var(--b2);border-radius:12px;box-shadow:0 14px 36px rgba(0,0,0,.18);padding:6px;display:none;z-index:1000}',
    '.tw-tools-menu.on{display:block}.tw-tools-menu>button{display:flex!important;width:100%;justify-content:flex-start;gap:8px!important;border:none!important;background:none!important;padding:9px 10px!important;border-radius:8px!important;font-size:13px!important;color:var(--t1)!important}',
    '.tw-tools-menu>button:hover{background:#eef5ff!important}.tw-tools-menu>button .hide-mobile{display:inline!important}',
    '.tw-tb-btn{height:32px;border:1px solid var(--b2);background:var(--bg2);border-radius:8px;padding:0 10px;font-size:12px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:6px;color:var(--t1);position:relative}.tw-tb-btn:hover{border-color:#1877f2}',
    '#tw-ap-btn{height:32px;padding:0 10px!important;font-size:12px!important;white-space:nowrap}',
    '#live-clock #clock-date{display:none}',
    '#header-user-widget>div[style*="border-left"]{display:none!important}',
    '.tw-um{position:absolute;right:0;top:40px;min-width:200px;background:var(--bg1,#fff);border:1px solid var(--b2);border-radius:12px;box-shadow:0 14px 36px rgba(0,0,0,.18);padding:6px;display:none;z-index:1000}.tw-um.on{display:block}',
    '.tw-um button{display:block;width:100%;text-align:left;border:none;background:none;padding:9px 10px;border-radius:8px;font-size:13px;cursor:pointer;color:var(--t1)}.tw-um button:hover{background:#eef5ff}.tw-um button.dg{color:#dc2626}',
    '@media(max-width:1500px){#topbar-tide-mini-widget{display:none!important}}',
    '@media(max-width:1250px){#live-clock{display:none!important}#breadcrumb,.topbar-sep{display:none!important}}'
  ].join('');
  document.head.appendChild(st);
  function tidy() {
    var ta = document.getElementById('topbar-actions'); if (!ta) return;
    /* Tools menu */
    var tools = document.getElementById('tw-tools');
    if (!tools) {
      tools = document.createElement('div'); tools.id = 'tw-tools'; tools.className = 'tw-tools';
      tools.innerHTML = '<button class="tw-tb-btn" onclick="event.stopPropagation();this.nextElementSibling.classList.toggle(\'on\')" title="Excel, WhatsApp briefing, backup">🧰 Tools ▾</button><div class="tw-tools-menu"></div>';
      var chip = document.getElementById('tw-sync-chip'); ta.insertBefore(tools, chip ? chip.nextSibling : ta.firstChild);
    }
    var menu = tools.querySelector('.tw-tools-menu');
    [].slice.call(ta.children).forEach(function (b) {
      if (b === tools || b.tagName !== 'BUTTON') return;
      var t = b.textContent || '';
      if (/Excel|Briefing|Backup/.test(t) && !/Approvals|Request/.test(t)) { b.className = 'btn'; menu.appendChild(b); }
    });
    /* user menu under the name */
    var w = document.getElementById('header-user-widget');
    if (w && !document.getElementById('tw-um')) {
      w.style.position = 'relative';
      var arrow = document.createElement('span'); arrow.textContent = '▾'; arrow.style.cssText = 'cursor:pointer;font-size:11px;color:var(--t3);padding:0 4px'; arrow.title = 'Account';
      var um = document.createElement('div'); um.id = 'tw-um'; um.className = 'tw-um';
      um.innerHTML = '<button onclick="editMyProfile()">✏️ Edit profile</button><button onclick="openChangePassword()">🔒 Change password</button><button class="dg" onclick="doLogout()">⎋ Sign out</button>';
      arrow.onclick = function (e) { e.stopPropagation(); um.classList.toggle('on'); };
      w.appendChild(arrow); w.appendChild(um);
    }
    /* approvals: compact */
    var clock = document.getElementById('live-clock'); if (clock && !clock.title) clock.title = 'Today';
    var cd = document.getElementById('clock-date'); if (clock && cd) clock.title = cd.textContent;
  }
  document.addEventListener('click', function (e) { if (!e.target.closest || (!e.target.closest('#tw-tools') && !e.target.closest('#tw-um'))) document.querySelectorAll('.tw-tools-menu.on,.tw-um.on').forEach(function (m) { m.classList.remove('on'); }); });
  document.addEventListener('DOMContentLoaded', function () { setTimeout(tidy, 800); });
  setInterval(tidy, 3000);
})();

/* ───────────── 2. Uploads panel (like Google Drive) ───────────── */
var __twUp = { jobs: [], min: false };
(function () {
  var st = document.createElement('style');
  st.textContent = '#tw-up{position:fixed;right:24px;bottom:104px;width:360px;max-width:calc(100vw - 24px);background:var(--bg1,#fff);border:1px solid var(--b2);border-radius:14px;box-shadow:0 18px 50px rgba(0,0,0,.25);z-index:10045;overflow:hidden;font-size:13px}'
    + '#tw-up .h{display:flex;align-items:center;gap:8px;padding:11px 14px;background:#0f172a;color:#fff;font-weight:700}#tw-up .h span{flex:1}#tw-up .h button{background:none;border:none;color:#fff;cursor:pointer;font-size:15px;padding:2px 6px;border-radius:6px}#tw-up .h button:hover{background:rgba(255,255,255,.15)}'
    + '#tw-up .b{max-height:300px;overflow:auto}#tw-up.min .b{display:none}'
    + '#tw-up .r{display:flex;align-items:center;gap:10px;padding:9px 14px;border-bottom:1px solid var(--b1)}#tw-up .r .n{flex:1;min-width:0}#tw-up .r .n b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}#tw-up .r .n small{color:var(--t3);font-size:11px}'
    + '#tw-up .bar{height:4px;background:var(--b1);border-radius:3px;margin-top:4px;overflow:hidden}#tw-up .bar i{display:block;height:100%;background:#1877f2;transition:width .2s}'
    + '#tw-up .st{width:44px;text-align:right;font-weight:800;font-size:12px;color:#1877f2}#tw-up .st.ok{color:#16a34a;font-size:16px}#tw-up .st.err{color:#dc2626;font-size:15px}'
    + '@media(max-width:768px){#tw-up{right:12px;bottom:84px}}';
  document.head.appendChild(st);
})();
function twUpPaint() {
  var J = __twUp.jobs; var box = document.getElementById('tw-up');
  if (!J.length) { if (box) box.remove(); return; }
  if (!box) { box = document.createElement('div'); box.id = 'tw-up'; document.body.appendChild(box); }
  var run = J.filter(function (j) { return j.state === 'up'; }), done = J.filter(function (j) { return j.state === 'ok'; }).length, err = J.filter(function (j) { return j.state === 'err'; }).length;
  var tot = J.reduce(function (s, j) { return s + (j.size || 1); }, 0), got = J.reduce(function (s, j) { return s + (j.size || 1) * (j.state === 'up' ? j.pct : 100) / 100; }, 0);
  var title = run.length ? 'Uploading ' + run.length + ' item' + (run.length > 1 ? 's' : '') + ' · ' + Math.round(got / tot * 100) + '%' : done + ' upload' + (done !== 1 ? 's' : '') + ' complete' + (err ? ' · ' + err + ' failed' : '');
  box.className = __twUp.min ? 'min' : '';
  box.innerHTML = '<div class="h"><span>' + title + '</span><button title="' + (__twUp.min ? 'Show' : 'Hide') + '" onclick="__twUp.min=!__twUp.min;twUpPaint()">' + (__twUp.min ? '▴' : '▾') + '</button>' + (run.length ? '' : '<button title="Close" onclick="__twUp.jobs=[];twUpPaint()">✕</button>') + '</div>'
    + '<div class="b">' + J.slice().reverse().map(function (j) {
        var t = typeof tvxType === 'function' ? tvxType(j.name, j.type) : ['FILE', '#64748b'];
        return '<div class="r"><div style="width:30px;height:30px;border-radius:7px;background:' + t[1] + ';color:#fff;font-size:9px;font-weight:900;display:flex;align-items:center;justify-content:center">' + t[0] + '</div><div class="n"><b title="' + twEsc(j.name) + '">' + twEsc(j.name) + '</b><small>' + twEsc(j.where || '') + (j.size ? ' · ' + (j.size > 1048576 ? (j.size / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(j.size / 1024)) + ' KB') : '') + '</small>' + (j.state === 'up' ? '<div class="bar"><i style="width:' + j.pct + '%"></i></div>' : '') + '</div>'
          + '<div class="st ' + (j.state === 'ok' ? 'ok' : j.state === 'err' ? 'err' : '') + '">' + (j.state === 'ok' ? '✓' : j.state === 'err' ? '⚠' : j.pct + '%') + '</div></div>';
      }).join('') + '</div>';
}
window.twUpPaint = twUpPaint;
(function () {
  if (typeof uploadAttachment !== 'function') return; var o = uploadAttachment;
  uploadAttachment = window.uploadAttachment = function (file, folder, onDone, onProgress) {
    if (!file) return o.apply(this, arguments);
    var j = { id: uid(), name: file.name || 'file', size: file.size || 0, type: file.type, where: window.__twUpWhere || String(folder || '').split('/')[0], pct: 0, state: 'up' };
    __twUp.min = false; __twUp.jobs.push(j); if (__twUp.jobs.length > 60) __twUp.jobs = __twUp.jobs.slice(-60); twUpPaint();
    var last = 0;
    return o.call(this, file, folder, function (res) {
      j.state = res ? 'ok' : 'err'; j.pct = 100; twUpPaint();
      if (!__twUp.jobs.some(function (x) { return x.state === 'up'; })) setTimeout(function () { if (!__twUp.jobs.some(function (x) { return x.state === 'up'; }) && !__twUp.min) { __twUp.min = true; twUpPaint(); } }, 8000);
      if (onDone) return onDone.apply(this, arguments);
    }, function (p) { j.pct = Math.max(0, Math.min(99, p | 0)); var n = Date.now(); if (n - last > 150) { last = n; twUpPaint(); } if (onProgress) onProgress(p); });
  };
})();
/* show which folder files are going to */
(function () {
  if (typeof twVaultPutFiles !== 'function') return; var o = twVaultPutFiles;
  twVaultPutFiles = window.twVaultPutFiles = function (vid, cat, entries) {
    var nm = cat && String(cat).indexOf('custom-') === 0 ? ((DB.vaultFolders || []).filter(function (f) { return 'custom-' + f.id === cat; })[0] || {}).name : ({ registry: 'Registry', survey: 'Survey', fire: 'Fire Extinguisher', insurance: 'H&M Insurance', pi: 'P&I Insurance', general: 'General Particulars', certs: 'Other Certificates' })[cat];
    window.__twUpWhere = vname(vid) + (nm ? ' › ' + nm : '');
    var groups = {}; (entries || []).forEach(function (e) { if (e.path) groups[e.path] = 1; }); if (Object.keys(groups).length) window.__twUpWhere = vname(vid) + ' › ' + Object.keys(groups).length + ' folder(s)';
    __twUp.min = false;
    try { return o.apply(this, arguments); } finally { setTimeout(function () { window.__twUpWhere = ''; }, 100); }
  };
})();

/* ───────────── 3. Certificate renewal: applied → new issued → new document ───────────── */
function twRenewStage(c) { var r = c && c.renewal; return r && r.status ? r.status : ''; }
function twCertDays(c) { if (!c || !c.expiry) return null; var d = new Date(c.expiry); if (isNaN(d)) return null; return Math.round((d - new Date(today())) / 864e5); }
function twRenewChip(c) {
  var st = twRenewStage(c), d = twCertDays(c);
  if (st === 'applied') return '<span class="tvx-exp soon" title="Renewal applied ' + (c.renewal.appliedOn ? fmtDate(c.renewal.appliedOn) : '') + '">📨 Applied</span>';
  if (st === 'issued') return '<span class="tvx-exp" style="background:#dbeafe;color:#1d4ed8" title="New certificate issued — upload it">🆕 Issued · upload</span>';
  if (d !== null && d <= 30) return '<span class="tvx-exp bad" style="cursor:pointer" title="Start the renewal">🔄 Renew</span>';
  return '';
}
function twRenew(certId) {
  var c = (DB.certs || []).filter(function (x) { return x && x.id === certId; })[0]; if (!c) return;
  var r = c.renewal || {}, st = r.status || '', d = twCertDays(c);
  var old = document.getElementById('tw-rnw'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-rnw'; m.className = 'overlay on'; m.style.zIndex = 10068;
  var period = (function () { if (!c.issue || !c.expiry) return 365; var a = new Date(c.issue), b = new Date(c.expiry); var n = Math.round((b - a) / 864e5); return n > 30 ? n : 365; })();
  var sugExp = (function () { var base = new Date(r.newIssue || today()); base.setDate(base.getDate() + period - 1); return base.toISOString().slice(0, 10); })();
  var step = function (n, title, done, active, body) { return '<div style="border:1px solid ' + (active ? '#1877f2' : 'var(--b2)') + ';border-radius:12px;padding:12px 14px;margin-bottom:10px;' + (active ? 'box-shadow:0 2px 10px rgba(24,119,242,.15)' : '') + (done && !active ? ';opacity:.75' : '') + '"><div style="display:flex;align-items:center;gap:8px;font-weight:800"><span style="width:24px;height:24px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:12px;background:' + (done ? '#16a34a' : active ? '#1877f2' : 'var(--b2)') + ';color:#fff">' + (done ? '✓' : n) + '</span>' + title + '</div>' + (active ? '<div style="margin-top:10px">' + body + '</div>' : '') + '</div>'; };
  m.innerHTML = '<div class="modal" style="max-width:560px;max-height:92vh;overflow:auto"><div class="modal-title">🔄 Renewal — ' + twEsc(c.name || 'Certificate') + '</div>'
    + '<div class="modal-sub">' + twEsc(vname(c.vessel)) + ' · expires ' + (c.expiry ? fmtDate(c.expiry) : '—') + (d !== null ? (d < 0 ? ' · <b style="color:#dc2626">expired ' + (-d) + ' days ago</b>' : ' · <b style="color:' + (d <= 30 ? '#b45309' : '#16a34a') + '">' + d + ' days left</b>') : '') + '</div>'
    + step(1, 'Applied for renewal', !!st, !st,
        '<div class="fr2"><div class="fg"><label class="fl">Applied on</label><input class="fi" type="date" id="rn-ap" value="' + (r.appliedOn || today()) + '"></div><div class="fg"><label class="fl">Applied to</label><input class="fi" id="rn-to" placeholder="e.g. IRS / MMD / insurer" value="' + twEsc(r.appliedTo || c.auth || '') + '"></div></div>'
        + '<div class="fg"><label class="fl">Application ref. / note</label><input class="fi" id="rn-ref" value="' + twEsc(r.ref || '') + '"></div><button class="btn btn-primary tw-ro-ok" onclick="twRenewSave(\'' + c.id + '\',\'applied\')">📨 Mark applied</button>')
    + step(2, 'New certificate issued', st === 'issued', st === 'applied',
        '<div class="fr2"><div class="fg"><label class="fl">New issue date</label><input class="fi" type="date" id="rn-iss" value="' + (r.newIssue || today()) + '"></div><div class="fg"><label class="fl">New expiry date</label><input class="fi" type="date" id="rn-exp" value="' + (r.newExpiry || sugExp) + '"></div></div>'
        + '<div class="fg"><label class="fl">New certificate no. (optional)</label><input class="fi" id="rn-no" value="' + twEsc(r.newNo || '') + '"></div><button class="btn btn-primary tw-ro-ok" onclick="twRenewSave(\'' + c.id + '\',\'issued\')">🆕 Mark new issued</button>')
    + step(3, 'Upload the new certificate', false, st === 'issued',
        '<div style="font-size:12px;color:var(--t3);margin-bottom:8px">The current certificate is kept as a previous version. Select one or more files.</div><input class="fi" type="file" id="rn-file" multiple accept=".pdf,.jpg,.jpeg,.png"><div style="margin-top:10px"><button class="btn btn-primary tw-ro-ok tw-noup" onclick="twRenewUpload(\'' + c.id + '\')">⬆ Upload & finish renewal</button></div>')
    + ((c.history || []).length ? '<div style="font-size:12px;margin-top:6px"><b>Previous versions</b>' + c.history.map(function (h, i) { return '<div style="display:flex;justify-content:space-between;padding:5px 0;border-top:1px solid var(--b1)"><span>' + (h.issue ? fmtDate(h.issue) : '—') + ' → ' + (h.expiry ? fmtDate(h.expiry) : '—') + '</span><button class="btn btn-ghost btn-sm" onclick="twViewFile(DB.certs.filter(function(c){return c&&c.id===\'' + c.id + '\'})[0].history[' + i + '].fileData,\'previous.pdf\')">👁 View</button></div>'; }).join('') + '</div>' : '')
    + '<div class="modal-footer">' + (st ? '<button class="btn btn-ghost" onclick="twRenewSave(\'' + c.id + '\',\'\')">↺ Reset steps</button>' : '') + '<button class="btn btn-outline" onclick="document.getElementById(\'tw-rnw\').remove()">Close</button></div></div>';
  document.body.appendChild(m);
}
function twRenewSave(id, status) {
  var c = (DB.certs || []).filter(function (x) { return x && x.id === id; })[0]; if (!c) return;
  var g = function (k) { return ((document.getElementById(k) || {}).value || '').trim(); };
  var r = c.renewal = c.renewal || {};
  if (status === 'applied') { r.status = 'applied'; r.appliedOn = g('rn-ap') || today(); r.appliedTo = g('rn-to'); r.ref = g('rn-ref'); r.by = CU ? CU.name : ''; }
  else if (status === 'issued') { if (!g('rn-exp')) { uiAlert('Enter the new expiry date.'); return; } r.status = 'issued'; r.newIssue = g('rn-iss'); r.newExpiry = g('rn-exp'); r.newNo = g('rn-no'); }
  else { c.renewal = null; }
  saveDB(); audit('Renewal ' + (status || 'reset') + ': ' + c.name + ' (' + vname(c.vessel) + ')', 'var(--accent)');
  if (status && typeof pushNotification === 'function') pushNotification((status === 'applied' ? '📨 Renewal applied: ' : '🆕 New certificate issued: ') + c.name + ' — ' + vname(c.vessel), 'info', 'all');
  twRenewRefresh(); twRenew(id);
}
function twRenewUpload(id) {
  var c = (DB.certs || []).filter(function (x) { return x && x.id === id; })[0]; if (!c) return;
  var inp = document.getElementById('rn-file'), files = inp && inp.files ? [].slice.call(inp.files) : [];
  if (!files.length) { uiAlert('Choose the new certificate file.'); return; }
  var r = c.renewal || {};
  window.__twUpWhere = vname(c.vessel) + ' › ' + (c.name || 'certificate') + ' (renewal)';
  twUploadMany(files.map(function (f) { return { file: f, key: 'doc', label: f.name }; }), 'certs/' + (c.vessel || 'general'), function (up) {
    window.__twUpWhere = '';
    if (!up.length) { uiAlert('Upload failed — please try again.'); return; }
    c.history = c.history || [];
    c.history.unshift({ issue: c.issue, expiry: c.expiry, fileData: c.fileData, file: c.file, extraFiles: c.extraFiles || [], certNo: c.certNo || '', archivedAt: new Date().toISOString(), by: CU ? CU.name : '' });
    c.fileData = up[0].url; c.file = up[0].name; c.fileType = up[0].type; c.extraFiles = up.slice(1).map(function (u) { return { name: u.name, data: u.url, url: u.url, type: u.type, at: u.at }; });
    if (r.newIssue) c.issue = r.newIssue; if (r.newExpiry) c.expiry = r.newExpiry; if (r.newNo) c.certNo = r.newNo;
    (c.renewals = c.renewals || []).unshift(Object.assign({}, r, { completedAt: new Date().toISOString() }));
    c.renewal = null;
    saveDB(); audit('Certificate renewed: ' + c.name + ' (' + vname(c.vessel) + ') — valid to ' + (c.expiry ? fmtDate(c.expiry) : '—'), 'var(--ok)');
    if (typeof pushNotification === 'function') pushNotification('✅ Renewed: ' + c.name + ' — ' + vname(c.vessel) + ', valid to ' + (c.expiry ? fmtDate(c.expiry) : '—'), 'success', 'all');
    var m = document.getElementById('tw-rnw'); if (m) m.remove(); twRenewRefresh(); toast('Renewed ✓ — the old certificate is kept as a previous version', 'var(--ok)');
  });
}
function twRenewRefresh() { try { tvxRender(); } catch (e) {} try { renderCerts(); } catch (e) {} try { renderLiveTickerBar(); } catch (e) {} try { updateBadges(); } catch (e) {} }
Object.assign(window, { twRenew: twRenew, twRenewSave: twRenewSave, twRenewUpload: twRenewUpload, twRenewChip: twRenewChip });
/* show the renewal chip and menu item in the Vault explorer */
(function () {
  if (typeof tvxRow !== 'function') return; var o = tvxRow;
  tvxRow = window.tvxRow = function (it) {
    var h = o.apply(this, arguments);
    if (it.s && it.s.kind === 'cert' && it.s.k === 0) {
      var chip = twRenewChip(it.s.c), id = it.s.c.id;
      if (chip) h = h.replace('<div class="c-exp">', '<div class="c-exp" style="display:flex;flex-direction:column;gap:3px;align-items:flex-start">').replace(/(<div class="c-exp"[^>]*>[\s\S]*?)(<\/div><div class="tvx-act">)/, '$1<span onclick="twRenew(\'' + id + '\')" style="cursor:pointer">' + chip + '</span>$2');
      h = h.replace('<button class="dg"', '<button onclick="tvxCloseMenus();twRenew(\'' + id + '\')">🔄 Renewal…</button><button class="dg"');
    }
    return h;
  };
})();
/* and on the Certificates page */
(function () {
  if (typeof renderCerts !== 'function') return; var o = renderCerts;
  renderCerts = window.renderCerts = function () {
    var r = o.apply(this, arguments);
    document.querySelectorAll('#p-certificates [onclick^="twCertPreview("]').forEach(function (b) {
      var mm = b.getAttribute('onclick').match(/twCertPreview\((\d+)\)/); if (!mm || b.parentNode.querySelector('.tw-rn-btn')) return;
      var c = DB.certs[+mm[1]]; if (!c) return; var chip = twRenewChip(c), d = twCertDays(c);
      if (chip || (d !== null && d <= 60)) b.insertAdjacentHTML('afterend', '<button class="btn btn-ghost btn-sm tw-rn-btn" title="Renewal: applied → issued → upload" onclick="twRenew(\'' + c.id + '\')" style="padding:2px 6px">' + (chip || '🔄') + '</button>');
    });
    return r;
  };
})();
