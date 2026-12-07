/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.26.0 — certificate dates when uploading
   Uploading files into Registry, Survey, Fire, H&M Insurance, P&I Insurance or
   Other Certificates now asks for the certificate details first: name, issued
   by / insurer, policy or certificate no., issue date and expiry date. The expiry
   feeds the alerts (30 days before), the ticker and the renewal steps.
   Files already uploaded without an expiry show "＋ Add expiry" in the list.
   ═══════════════════════════════════════════════════════════════════════ */
var TW_DATED_CATS = { registry: 'Registry Certificate', survey: 'Survey Certificate', fire: 'Fire Extinguisher Certificate', insurance: 'H&M Insurance', pi: 'P&I Insurance', certs: '' };
var TW_DATED_REQ = { insurance: 1, pi: 1, survey: 1, fire: 1 };

/* keep the vessel's own insurance fields in step, so every alert list sees the date */
function twMirrorInsurance(vid, cat, d) {
  if (cat !== 'insurance' && cat !== 'pi') return;
  var v = (DB.vessels || []).filter(function (x) { return x && x.id === vid; })[0]; if (!v) return;
  if (cat === 'insurance') { if (d.expiry) { v.insexp = d.expiry; v.hmTo = d.expiry; } if (d.issue) v.hmFrom = d.issue; if (d.auth) v.hmInsurer = d.auth; if (d.no) v.hmPolicy = d.no; }
  else { if (d.expiry) v.piExpiry = d.expiry; if (d.issue) v.piFrom = d.issue; if (d.auth) v.piClub = d.auth; if (d.no) v.piPolno = d.no; }
}

function twCertDetailsDlg(vid, cat, files, title) {
  var old = document.getElementById('tw-cd'); if (old) old.remove();
  var many = files.length > 1, req = !!TW_DATED_REQ[cat];
  var base = TW_DATED_CATS[cat] || String(files[0].name || '').replace(/\.\w{2,5}$/, '').replace(/[_-]+/g, ' ');
  var authLbl = cat === 'insurance' || cat === 'pi' ? 'Insurer / P&I club' : 'Issued by (authority)';
  var noLbl = cat === 'insurance' || cat === 'pi' ? 'Policy / certificate of entry no.' : 'Certificate no.';
  var m = document.createElement('div'); m.id = 'tw-cd'; m.className = 'overlay on'; m.style.zIndex = 10070;
  m.innerHTML = '<div class="modal" style="max-width:520px"><div class="modal-title">📅 ' + twEsc(title || 'Certificate details') + '</div>'
    + '<div class="modal-sub">🚢 ' + twEsc(vname(vid)) + ' · ' + files.length + ' file' + (many ? 's' : '') + ': ' + twEsc(files.map(function (f) { return f.name; }).join(', ')).slice(0, 160) + '</div>'
    + (many ? '<div class="fg"><label class="fl">These files are</label><select class="fi" id="tw-cd-mode"><option value="one">One certificate (all pages / parts together)</option><option value="each">Separate certificates, same dates</option></select></div>' : '')
    + '<div class="fg"><label class="fl">Certificate name <span class="req">*</span></label><input class="fi" id="tw-cd-name" value="' + twEsc(base.toUpperCase()) + '"></div>'
    + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
    + '<div class="fg"><label class="fl">' + authLbl + '</label><input class="fi" id="tw-cd-auth"></div>'
    + '<div class="fg"><label class="fl">' + noLbl + '</label><input class="fi" id="tw-cd-no"></div>'
    + '<div class="fg"><label class="fl">Issue / valid from</label><input type="date" class="fi" id="tw-cd-issue"></div>'
    + '<div class="fg"><label class="fl">Expiry / valid until ' + (req ? '<span class="req">*</span>' : '') + '</label><input type="date" class="fi" id="tw-cd-exp"></div></div>'
    + '<label style="display:flex;gap:6px;align-items:center;font-size:12px;color:var(--t2);margin:2px 0 6px"><input type="checkbox" id="tw-cd-noexp"> This certificate has no expiry date</label>'
    + '<div style="font-size:11px;color:var(--t3)">You and the office get an alert 30 days before expiry, then can mark Applied → New issued → upload the new one.</div>'
    + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-cd\').remove()">Cancel</button><button class="btn btn-primary" id="tw-cd-go">⬆ Upload & save</button></div></div>';
  document.body.appendChild(m);
  document.getElementById('tw-cd-noexp').onchange = function () { var e = document.getElementById('tw-cd-exp'); e.disabled = this.checked; if (this.checked) e.value = ''; };
  document.getElementById('tw-cd-go').onclick = function () {
    var d = { name: document.getElementById('tw-cd-name').value.trim(), auth: document.getElementById('tw-cd-auth').value.trim(), no: document.getElementById('tw-cd-no').value.trim(), issue: document.getElementById('tw-cd-issue').value, expiry: document.getElementById('tw-cd-exp').value };
    var noexp = document.getElementById('tw-cd-noexp').checked, mode = many ? document.getElementById('tw-cd-mode').value : 'one';
    if (!d.name) return uiAlert('Enter the certificate name.');
    if (!d.expiry && !noexp) return uiAlert('Enter the expiry date, or tick "no expiry date". The expiry is what sends the alert 30 days before.');
    if (d.issue && d.expiry && d.expiry < d.issue) return uiAlert('Expiry is before the issue date — please check.');
    m.remove();
    window.__twUpWhere = vname(vid) + ' › ' + (TW_DATED_CATS[cat] || 'Other Certificates');
    twUploadMany(files.map(function (f) { return { file: f, key: 'doc', label: f.name }; }), 'certs/' + vid, function (up) {
      window.__twUpWhere = '';
      if (!up.length) return uiAlert('Upload failed — please check the connection and try again.');
      var mk = function (name, first, rest) {
        return meta({ id: uid(), name: name, vessel: vid, folder: cat, issue: d.issue, expiry: d.expiry, auth: d.auth, certNo: d.no,
          file: first.name, fileType: first.type, fileData: first.url, fileStorage: first.storage, filePath: first.path,
          extraFiles: rest.map(function (u) { return { name: u.name, data: u.url, url: u.url, type: u.type }; }) });
      };
      if (mode === 'each') up.forEach(function (u, i) { DB.certs.push(mk(d.name + (up.length > 1 ? ' (' + (i + 1) + ')' : ''), u, [])); });
      else DB.certs.push(mk(d.name, up[0], up.slice(1)));
      twMirrorInsurance(vid, cat, d);
      saveDB();
      audit('Certificate "' + d.name + '" uploaded — ' + vname(vid) + (d.expiry ? ' · expires ' + fmtDate(d.expiry) : ''), 'var(--ok)');
      toast('Saved ✓' + (up.length < files.length ? ' · ' + (files.length - up.length) + ' file(s) failed' : '') + (d.expiry ? ' · alert from ' + fmtDate(new Date(new Date(d.expiry) - 30 * 864e5).toISOString().slice(0, 10)) : ''), up.length < files.length ? 'var(--warn)' : 'var(--ok)');
      ['tvxRender', 'renderCerts', 'updateBadges', 'updateVaultBadge', 'renderDashboard'].forEach(function (f) { try { if (typeof window[f] === 'function') window[f](); } catch (e) {} });
    });
  };
}

/* uploading plain files into a certificate folder → ask for the details first */
(function () {
  var o = twVaultPutFiles;
  twVaultPutFiles = window.twVaultPutFiles = function (vid, cat, entries, done) {
    var list = (entries || []).filter(function (e) { return e && e.file && !/^\./.test(e.file.name); });
    if (cat && TW_DATED_CATS.hasOwnProperty(cat) && list.length && list.length <= 20 && list.every(function (e) { return !e.path; }))
      return twCertDetailsDlg(vid, cat, list.map(function (e) { return e.file; }), 'Upload to ' + (TW_DATED_CATS[cat] || 'Other Certificates'));
    return o.apply(this, arguments);
  };
})();

/* add or change dates on something already uploaded */
function twCertDatesDlg(vid, cat, i) {
  var s = twVaultSources(vid, cat)[i]; if (!s) return;
  if (s.kind === 'cert') { var k = DB.certs.indexOf(s.c); if (k >= 0) return openEdit('cert', k); }
  if (s.kind !== 'md') return;
  var md = s.v.mandatoryDocs[cat] || {};
  var old = document.getElementById('tw-cd'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-cd'; m.className = 'overlay on'; m.style.zIndex = 10070;
  m.innerHTML = '<div class="modal" style="max-width:440px"><div class="modal-title">📅 ' + twEsc(TW_DATED_CATS[cat] || 'Document') + ' — dates</div><div class="modal-sub">🚢 ' + twEsc(s.v.name) + ' · ' + twEsc(md.name || '') + '</div>'
    + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div class="fg"><label class="fl">Issue / valid from</label><input type="date" class="fi" id="tw-cd-issue" value="' + twEsc(md.issue || '') + '"></div>'
    + '<div class="fg"><label class="fl">Expiry / valid until</label><input type="date" class="fi" id="tw-cd-exp" value="' + twEsc(md.expiry || '') + '"></div>'
    + '<div class="fg"><label class="fl">Insurer / issued by</label><input class="fi" id="tw-cd-auth" value="' + twEsc(md.auth || '') + '"></div>'
    + '<div class="fg"><label class="fl">Policy / cert no.</label><input class="fi" id="tw-cd-no" value="' + twEsc(md.polno || '') + '"></div></div>'
    + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-cd\').remove()">Cancel</button><button class="btn btn-primary" id="tw-cd-go">Save</button></div></div>';
  document.body.appendChild(m);
  document.getElementById('tw-cd-go').onclick = function () {
    var d = { issue: document.getElementById('tw-cd-issue').value, expiry: document.getElementById('tw-cd-exp').value, auth: document.getElementById('tw-cd-auth').value.trim(), no: document.getElementById('tw-cd-no').value.trim() };
    if (d.issue && d.expiry && d.expiry < d.issue) return uiAlert('Expiry is before the issue date — please check.');
    var live = (DB.vessels || []).filter(function (x) { return x && x.id === vid; })[0]; if (!live) return;
    live.mandatoryDocs = live.mandatoryDocs || {}; var t = live.mandatoryDocs[cat] = live.mandatoryDocs[cat] || {};
    t.issue = d.issue; t.expiry = d.expiry; if (d.auth) t.auth = d.auth; if (d.no) t.polno = d.no;
    twMirrorInsurance(vid, cat, d); saveDB(); m.remove();
    audit('Dates updated: ' + (TW_DATED_CATS[cat] || cat) + ' — ' + live.name, 'var(--accent)'); toast('Saved ✓', 'var(--ok)');
    ['tvxRender', 'renderCerts', 'updateBadges', 'renderDashboard'].forEach(function (f) { try { if (typeof window[f] === 'function') window[f](); } catch (e) {} });
  };
}

/* in the list: "＋ Add expiry" where a certificate has no date, and 📅 in the ⋯ menu for the main documents */
(function () {
  var o = tvxRow;
  tvxRow = window.tvxRow = function (it) {
    var h = o.apply(this, arguments);
    var dated = it && !it.extra && (it.s.kind === 'md' || (it.s.kind === 'cert' && it.s.k === 0));
    if (!dated) return h;
    var a = "'" + it.vid + "','" + it.cat + "'," + it.i;
    if (!it.expiry) h = h.replace('<span class="tvx-exp none">No expiry</span>', '<button class="tvx-addexp" onclick="twCertDatesDlg(' + a + ')" title="Add issue and expiry dates">＋ Add expiry</button>');
    if (it.s.kind === 'md') h = h.replace('<div class="tvx-menu">', '<div class="tvx-menu"><button onclick="tvxCloseMenus();twCertDatesDlg(' + a + ')">📅 Edit dates / details</button>');
    return h;
  };
  var st = document.createElement('style');
  st.textContent = '.tvx-addexp{border:1px dashed #e67700;background:#fff4e6;color:#d9480f;border-radius:6px;padding:2px 8px;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap}.tvx-addexp:hover{background:#ffe8cc}';
  document.head.appendChild(st);
})();

Object.assign(window, { twCertDetailsDlg: twCertDetailsDlg, twCertDatesDlg: twCertDatesDlg, twMirrorInsurance: twMirrorInsurance });
