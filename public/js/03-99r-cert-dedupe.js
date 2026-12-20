/* ═══════════════════════════════════════════════════════════════════════
   9.91.1 — Certificates from the vessel form, and duplicate alerts
   Why it happened:
   • Add Vessel saved each document twice: once as "Insurance Policy — NAME"
     (etc.) and again a minute later as a second certificate made from the
     same file. Two certificates → two alerts.
   • "Insurance Policy — NAME" did not count as H&M insurance, so it went to
     "Other certificates" and the Insurance folder looked empty. Uploading
     the policy there made a third copy, and the vessel's own H&M date made
     a fourth alert ("H&M insurance cover ends").
   Now:
   • The vessel form makes exactly one certificate per document, in the
     right folder. "…POLICY…" / "insurance" names go to H&M Insurance.
   • Uploading into a folder that already holds a certificate asks: renewed
     one (replaces, old kept in history) · more pages of the same one ·
     a different certificate.
   • Alerts: one alert per document — copies of the same certificate and
     the vessel's own H&M / P&I date no longer repeat it.
   • Exact copies made by the old bug are merged automatically (copy kept
     in Recently deleted); "🧹 Duplicates" in the Vault shows the rest.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function vn(id) { try { return vname(id); } catch (e) { return id; } }
  function fd(d) { try { return d ? fmtDate(d) : 'no expiry'; } catch (e) { return d || ''; } }
  var FIXED = ['registry', 'survey', 'fire', 'insurance', 'pi'];
  var LBL = { registry: 'Registry Certificate', survey: 'Survey Certificate', fire: 'Fire Extinguisher Certificate', insurance: 'H&M Insurance', pi: 'P&I Insurance' };

  /* 1 · folder of a certificate: "policy" / "insurance" → H&M */
  if (typeof twCertFolderOf === 'function') {
    var oF = twCertFolderOf;
    twCertFolderOf = window.twCertFolderOf = function (name, c) {
      var r = oF.apply(this, arguments); if (r !== 'certs' || (c && c.folder && c.folder !== 'auto')) return r;
      var n = String(name || '').toUpperCase();
      if (/INSURANCE|POLICY|COVER NOTE/.test(n) && !/P\s*&\s*I|P AND I|ENTRY/.test(n)) return 'insurance';
      return r;
    };
  }
  function folderOf(c) { try { return twCertFolderOf(c.name, c); } catch (e) { return c.folder || 'certs'; } }

  /* 2 · merge exact copies left by the old double-save */
  function richness(c) { return (c.expiry ? 4 : 0) + (c.issue ? 1 : 0) + (c.certNo ? 1 : 0) + (c.auth ? 1 : 0) + ((c.renewal && 1) || 0) + ((c.extraFiles || []).length ? 1 : 0) + (String(c.id).indexOf('mdc_') === 0 ? 0.5 : 0); }
  function autoMerge() {
    if (!window.DB || !window.CU || !/master|admin/.test(CU.role || '') || window.__twLocalReady === false) return 0;
    var by = {}, n = 0;
    (DB.certs || []).forEach(function (c) { if (!c || !c.vessel || !c.fileData) return; var k = c.vessel + '|' + c.fileData; (by[k] = by[k] || []).push(c); });
    Object.keys(by).forEach(function (k) {
      var g = by[k]; if (g.length < 2) return;
      g.sort(function (a, b) { return richness(b) - richness(a); });
      var keep = g[0];
      g.slice(1).forEach(function (c) {
        ['issue', 'expiry', 'certNo', 'auth'].forEach(function (f) { if (!keep[f] && c[f]) keep[f] = c[f]; });
        if (!keep.folder || keep.folder === 'certs') { var f2 = folderOf(c); if (FIXED.indexOf(f2) >= 0) keep.folder = f2; }
        (DB.vessels || []).forEach(function (v) { if (v && v.mandatoryDocs) Object.keys(v.mandatoryDocs).forEach(function (m) { var d = v.mandatoryDocs[m]; if (d && d.converted === c.id) d.converted = keep.id; }); });
        try { recordToRecentDeletes('certs', c, (c.name || 'Certificate') + ' (copy merged)', vn(c.vessel)); } catch (e) {}
        var i = DB.certs.indexOf(c); if (i >= 0) { DB.certs.splice(i, 1); n++; }
      });
    });
    if (n) { try { saveDB(); } catch (e) {} try { audit(n + ' duplicate certificate cop' + (n === 1 ? 'y' : 'ies') + ' (same file, same vessel) merged — kept in Recently deleted', 'var(--accent)'); } catch (e) {} ['renderCerts', 'tvxRender', 'updateBadges'].forEach(function (f) { try { if (typeof window[f] === 'function') window[f](); } catch (e) {} }); }
    return n;
  }
  setTimeout(autoMerge, 9000); setInterval(autoMerge, 90000);
  window.twCertAutoMerge = autoMerge;

  /* 3 · the vessel form: one certificate per document (the converter makes it), right after saving */
  if (typeof doSaveVessel === 'function') {
    var oS = doSaveVessel;
    doSaveVessel = window.doSaveVessel = function (md) {
      var before = (DB.certs || []).length, ids = (DB.vessels || []).map(function (v) { return v && v.id; });
      var r = oS.apply(this, arguments);
      try {
        var v = (DB.vessels || []).filter(function (x) { return x && ids.indexOf(x.id) < 0; })[0];
        if (v) {
          var made = (DB.certs || []).slice(before).filter(function (c) { return c && c.vessel === v.id && !c.folder; });
          made.forEach(function (c) { var i = DB.certs.indexOf(c); if (i >= 0) DB.certs.splice(i, 1); });
          if (typeof twMdToCert === 'function') FIXED.forEach(function (k) {
            var id = twMdToCert(v, k); var c = id && (DB.certs || []).filter(function (x) { return x.id === id; })[0];
            if (c) { c.name = LBL[k].toUpperCase() + ' — ' + v.name; var m = md && md[k]; if (m) { if (m.expiry) c.expiry = m.expiry; if (m.issue) c.issue = m.issue; if (m.auth || m.club) c.auth = m.auth || m.club; } }
          });
          try { saveDB(); } catch (e) {}
        }
      } catch (e) { console.warn('vessel form certs', e); }
      return r;
    };
  }

  /* 4 · uploading into a folder that already holds a certificate */
  if (typeof twCertDetailsDlg === 'function') {
    var oD = twCertDetailsDlg;
    twCertDetailsDlg = window.twCertDetailsDlg = function (vid, cat, files, title) {
      var r = oD.apply(this, arguments);
      try {
        if (FIXED.indexOf(cat) < 0) return r;
        var have = (DB.certs || []).filter(function (c) { return c && c.vessel === vid && folderOf(c) === cat; }).sort(function (a, b) { return String(b.expiry || '') < String(a.expiry || '') ? -1 : 1; });
        if (!have.length) return r;
        var m = $i('tw-cd'), sub = m && m.querySelector('.modal-sub'); if (!sub) return r;
        var cur = have[0];
        sub.insertAdjacentHTML('afterend', '<div class="tw-cdx"><b>This folder already has:</b> ' + E(cur.name) + ' · expires ' + fd(cur.expiry) + (have.length > 1 ? ' (+' + (have.length - 1) + ' more)' : '')
          + '<label><input type="radio" name="tw-cdx" value="replace" checked> 🔄 It is the <b>renewed</b> certificate — replace it (the old one is kept in its history)</label>'
          + '<label><input type="radio" name="tw-cdx" value="pages"> 📎 More pages of the <b>same</b> certificate — add to it</label>'
          + '<label><input type="radio" name="tw-cdx" value="new"> ➕ A <b>different</b> certificate</label></div>');
        var nameEl = $i('tw-cd-name'); if (nameEl) nameEl.value = cur.name;
        var go = $i('tw-cd-go');
        go.addEventListener('click', function (ev) {
          var mode = (document.querySelector('input[name="tw-cdx"]:checked') || {}).value; if (mode === 'new') return;
          ev.preventDefault(); ev.stopImmediatePropagation();
          var g = function (id) { var e = $i(id); return e ? String(e.value || '').trim() : ''; };
          var d = { name: g('tw-cd-name') || cur.name, auth: g('tw-cd-auth'), no: g('tw-cd-no'), issue: g('tw-cd-issue'), expiry: g('tw-cd-exp') };
          var noexp = $i('tw-cd-noexp') && $i('tw-cd-noexp').checked;
          if (mode === 'replace' && !d.expiry && !noexp) { uiAlert('Enter the new expiry date, or tick "no expiry date".'); return; }
          if (d.issue && d.expiry && d.expiry < d.issue) { uiAlert('Expiry is before the issue date — please check.'); return; }
          m.remove();
          twUploadMany(files.map(function (f) { return { file: f, key: 'doc', label: f.name }; }), 'certs/' + vid, function (up) {
            if (!up.length) { uiAlert('Upload failed — please check the connection and try again.'); return; }
            var c = (DB.certs || []).filter(function (x) { return x.id === cur.id; })[0] || cur;
            if (mode === 'replace') {
              c.history = c.history || []; c.history.push({ file: c.file, fileData: c.fileData, extraFiles: c.extraFiles || [], issue: c.issue, expiry: c.expiry, certNo: c.certNo, replacedAt: new Date().toISOString(), by: (window.CU && CU.name) || '' });
              c.file = up[0].name; c.fileData = up[0].url; c.fileType = up[0].type; c.fileStorage = up[0].storage; c.filePath = up[0].path;
              c.extraFiles = up.slice(1).map(function (u) { return { name: u.name, data: u.url, url: u.url, type: u.type }; });
              c.name = d.name; c.expiry = noexp ? '' : d.expiry; if (d.issue) c.issue = d.issue; if (d.auth) c.auth = d.auth; if (d.no) c.certNo = d.no; c.folder = cat;
              if (c.renewal) { c.renewal.status = 'received'; c.renewal.receivedOn = new Date().toISOString().slice(0, 10); }
              /* older copies of the same certificate (left by the old double-save) are replaced too */
              var oldExp = c.history[c.history.length - 1].expiry || '';
              (DB.certs || []).filter(function (x) { return x && x !== c && x.vessel === vid && folderOf(x) === cat && (!x.expiry || !oldExp || x.expiry <= oldExp) && sameCert(x, c); }).forEach(function (x) {
                c.history.push({ file: x.file, fileData: x.fileData, issue: x.issue, expiry: x.expiry, certNo: x.certNo, replacedAt: new Date().toISOString(), copyOf: x.name });
                try { recordToRecentDeletes('certs', x, (x.name || 'Certificate') + ' (old copy, replaced by renewal)', vn(vid)); } catch (e) {}
                var i = DB.certs.indexOf(x); if (i >= 0) DB.certs.splice(i, 1);
              });
            } else {
              c.extraFiles = (c.extraFiles || []).concat(up.map(function (u) { return { name: u.name, data: u.url, url: u.url, type: u.type }; }));
              if (d.expiry) c.expiry = d.expiry; if (d.issue) c.issue = d.issue; if (d.auth) c.auth = d.auth; if (d.no) c.certNo = d.no;
            }
            try { twMirrorInsurance(vid, cat, { expiry: c.expiry, issue: c.issue, auth: c.auth, no: c.certNo }); } catch (e) {}
            try { saveDB(); } catch (e) {}
            try { audit((mode === 'replace' ? 'Certificate renewed: ' : 'Pages added to certificate: ') + c.name + ' — ' + vn(vid) + (c.expiry ? ' · expires ' + c.expiry : ''), 'var(--ok)'); } catch (e) {}
            toast(mode === 'replace' ? '🔄 Replaced — the old one is in its history' : '📎 Added to ' + c.name, 'var(--ok)');
            ['tvxRender', 'renderCerts', 'updateBadges', 'updateVaultBadge', 'renderDashboard'].forEach(function (f) { try { if (typeof window[f] === 'function') window[f](); } catch (e) {} });
          });
        }, true);
      } catch (e) { console.warn('cert dlg', e); }
      return r;
    };
  }

  /* 5 · one alert per document */
  function certOfItem(it) {
    if (it.src && it.src.col === 'certs') return (DB.certs || []).filter(function (c) { return c && c.id === it.src.id; })[0] || null;
    var vid = it.vid || ((DB.vessels || []).filter(function (v) { return v && v.name === String(it.who || '').split(' · ').pop(); })[0] || {}).id;
    var nm = String(it.what || '').replace(/ expires$/, '').replace(/ — (annual endorsement|renewal applied).*$/, '');
    return (DB.certs || []).filter(function (c) { return c && c.vessel === vid && c.name === nm && c.expiry === it.date; })[0] || null;
  }
  /* two alerts are the same document when: one is the vessel's own H&M/P&I date, or the folder holds one certificate per tug
     (registry, fire, H&M, P&I), or they share the file, or one came from the vessel form */
  function formMade(c) { return c && (String(c.id).indexOf('mdc_') === 0 || c.fromVesselForm || / — /.test(c.name || '')); }
  function sameDoc(a, b) {
    if (a.kind === 'Insurance' || b.kind === 'Insurance') return true;
    var ca = certOfItem(a), cb = certOfItem(b); if (!ca || !cb) return false;
    if (folderOf(ca) !== 'survey') return true;
    return (ca.fileData && ca.fileData === cb.fileData) || formMade(ca) || formMade(cb);
  }
  function sameCert(a, b) { return folderOf(a) !== 'survey' || (a.fileData && a.fileData === b.fileData) || formMade(a) || formMade(b); }
  if (typeof twAlertItems === 'function') {
    var oA = twAlertItems;
    twAlertItems = window.twAlertItems = function () {
      var l = oA.apply(this, arguments);
      try {
        var seen = {}, out = [];
        l.forEach(function (it) {
          var k = null;
          if ((it.kind === 'Certificate' || it.kind === 'Insurance') && it.date && !it.done) {
            var c = it.kind === 'Certificate' ? certOfItem(it) : null, f = c ? folderOf(c) : null;
            var vid = c ? c.vessel : (it.vid || ((DB.vessels || []).filter(function (v) { return v && v.name === it.who; })[0] || {}).id);
            if (it.kind === 'Insurance') f = /P&I/.test(it.what || '') ? 'pi' : /H&M/.test(it.what || '') ? 'insurance' : null;
            if (f && FIXED.indexOf(f) >= 0 && vid) k = vid + '|' + f + '|' + it.date;
          }
          if (!k) { out.push(it); return; }
          var prev = seen[k];
          if (prev && !sameDoc(prev, it)) { out.push(it); return; }
          if (!prev) { seen[k] = it; it.__copies = 0; out.push(it); return; }
          var better = prev.kind === 'Insurance' && it.kind === 'Certificate';
          if (better) { var i = out.indexOf(prev); it.__copies = (prev.__copies || 0) + 1; if (prev.ack && !it.ack) it.ack = prev.ack; out[i] = it; seen[k] = it; }
          else prev.__copies = (prev.__copies || 0) + 1;
        });
        out.forEach(function (it) { if (it.__copies && it.kind === 'Certificate' && certOfItem(it)) { var c = certOfItem(it), n = (DB.certs || []).filter(function (x) { return x && x.vessel === c.vessel && folderOf(x) === folderOf(c) && x.expiry === c.expiry && (x === c || sameCert(x, c)); }).length; if (n > 1) it.note = (it.note ? it.note + ' · ' : '') + n + ' copies in the Vault — tidy with 🧹 Duplicates'; } });
        return out;
      } catch (e) { console.warn('alert dedupe', e); return l; }
    };
  }

  /* 6 · duplicates finder */
  function groups() {
    var by = {};
    (DB.certs || []).forEach(function (c) { if (!c || !c.vessel) return; var f = folderOf(c); if (FIXED.indexOf(f) < 0 || !c.expiry) return; var k = c.vessel + '|' + f + '|' + c.expiry; (by[k] = by[k] || []).push(c); });
    var G = [];
    Object.keys(by).forEach(function (k) {
      var left = by[k].slice();
      while (left.length) { var a = left.shift(), g = [a]; left = left.filter(function (b) { if (g.some(function (x) { return sameCert(x, b); })) { g.push(b); return false; } return true; }); if (g.length > 1) G.push(g.sort(function (x, y) { return richness(y) - richness(x); })); }
    });
    return G;
  }
  window.twCertDupeGroups = groups;
  window.twCertDupes = function () {
    var G = groups(), old = $i('tw-cdu'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-cdu'; m.className = 'overlay on'; m.style.zIndex = 10080;
    m.innerHTML = '<div class="modal" style="max-width:660px;max-height:90vh;display:flex;flex-direction:column"><div class="modal-title">🧹 Duplicate certificates</div><div class="modal-sub">Same tug, same folder, same expiry date. Tick the one to keep — the others’ files are added to it as extra pages, and the copies go to Recently deleted.</div><div style="overflow:auto;flex:1;min-height:0">'
      + (G.length ? G.map(function (g, gi) { return '<div class="tw-cdu-g" data-g="' + gi + '"><b>🚢 ' + E(vn(g[0].vessel)) + ' · ' + E(LBL[folderOf(g[0])]) + ' · expires ' + fd(g[0].expiry) + '</b>' + g.map(function (c, i) { return '<label><input type="radio" name="cdu' + gi + '" value="' + E(c.id) + '"' + (i === 0 ? ' checked' : '') + '> ' + E(c.name) + ' <small>' + E(c.file || '') + (c.certNo ? ' · No. ' + E(c.certNo) : '') + '</small></label>'; }).join('') + '<button class="btn btn-primary btn-sm" onclick="twCertDupeMerge(' + gi + ')">Keep the ticked one, merge the rest</button></div>'; }).join('') : '<div class="empty">No duplicate certificates ✓</div>')
      + '</div><div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-cdu\').remove()">Close</button></div></div>';
    document.body.appendChild(m); window.__twCDU = G;
  };
  window.twCertDupeMerge = function (gi) {
    var g = (window.__twCDU || [])[gi]; if (!g) return; var id = (document.querySelector('input[name="cdu' + gi + '"]:checked') || {}).value;
    var keep = g.filter(function (c) { return c.id === id; })[0]; if (!keep) return;
    g.forEach(function (c) {
      if (c === keep) return;
      if (c.fileData && c.fileData !== keep.fileData && !(keep.extraFiles || []).some(function (x) { return x.data === c.fileData; })) keep.extraFiles = (keep.extraFiles || []).concat([{ name: c.file || c.name, data: c.fileData, url: c.fileData, type: c.fileType }]);
      (c.extraFiles || []).forEach(function (x) { if (!(keep.extraFiles || []).some(function (y) { return y.data === x.data; })) keep.extraFiles.push(x); });
      ['issue', 'certNo', 'auth'].forEach(function (f) { if (!keep[f] && c[f]) keep[f] = c[f]; });
      (DB.vessels || []).forEach(function (v) { if (v && v.mandatoryDocs) Object.keys(v.mandatoryDocs).forEach(function (m) { var d = v.mandatoryDocs[m]; if (d && d.converted === c.id) d.converted = keep.id; }); });
      try { recordToRecentDeletes('certs', c, (c.name || 'Certificate') + ' (duplicate merged)', vn(c.vessel)); } catch (e) {}
      var i = DB.certs.indexOf(c); if (i >= 0) DB.certs.splice(i, 1);
    });
    keep.folder = folderOf(keep);
    try { saveDB(); } catch (e) {} try { audit('Duplicate certificates merged into ' + keep.name + ' — ' + vn(keep.vessel), 'var(--accent)'); } catch (e) {}
    toast('🧹 Merged', 'var(--ok)'); twCertDupes(); ['renderCerts', 'tvxRender', 'updateBadges'].forEach(function (f) { try { if (typeof window[f] === 'function') window[f](); } catch (e) {} });
  };
  setInterval(function () {
    ['p-vault', 'p-certificates'].forEach(function (pid) {
      var p = $i(pid); if (!p || !p.classList.contains('on')) return;
      var hd = p.querySelector('.page-hdr'); if (!hd || hd.querySelector('.tw-cdu-btn')) return;
      var n = groups().length; if (!n) return;
      hd.insertAdjacentHTML('beforeend', '<button class="btn btn-outline btn-sm tw-cdu-btn" onclick="twCertDupes()" style="border-color:#f59e0b;color:#b45309">🧹 Duplicates (' + n + ')</button>');
    });
  }, 1500);

  var st = document.createElement('style');
  st.textContent = '.tw-cdx{background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:8px 12px;margin:0 0 10px;font-size:12.5px;display:flex;flex-direction:column;gap:5px}.tw-cdx label{display:flex;gap:8px;align-items:flex-start;cursor:pointer}'
    + '.tw-cdu-g{border:1px solid var(--b1,#eef0f3);border-radius:12px;padding:10px 12px;margin:0 0 8px;display:flex;flex-direction:column;gap:5px;font-size:13px}.tw-cdu-g small{color:var(--t3)}.tw-cdu-g button{align-self:flex-start;margin-top:4px}';
  document.head.appendChild(st);
})();
