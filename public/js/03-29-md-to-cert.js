/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.27.0 — documents uploaded inside the vessel form become normal certificates
   Registry / Survey / Fire / H&M / P&I files that were uploaded in Add/Edit Vessel used to be
   stored on the vessel record, so they had fewer buttons (no edit, renew, extra files, delete).
   Each one is turned into a normal certificate in the same Vault folder, with the same file,
   dates, issuer and number. The vessel keeps a pointer to it, so "Docs OK" still shows.
   ═══════════════════════════════════════════════════════════════════════ */
var TW_MD_LABEL = { registry: 'REGISTRY CERTIFICATE', survey: 'SURVEY CERTIFICATE', fire: 'FIRE EXTINGUISHER CERTIFICATE', insurance: 'H&M INSURANCE', pi: 'P&I INSURANCE' };
function twMdToCert(v, k) {
  var md = v && v.mandatoryDocs && v.mandatoryDocs[k];
  if (!md || md.bypassed || md.converted || !(md.data || md.url)) return null;
  var id = 'mdc_' + v.id + '_' + k;          /* same id on every device, so two devices never make two copies */
  var exists = (DB.certs || []).filter(function (c) { return c && c.id === id; })[0];
  if (exists && (md.url || md.data) !== exists.fileData) {
    /* a newer file was uploaded in the vessel form: it replaces the certificate's file, the old one is kept in its history */
    exists.history = exists.history || [];
    exists.history.push({ file: exists.file, fileData: exists.fileData, issue: exists.issue, expiry: exists.expiry, replacedAt: new Date().toISOString() });
    exists.fileData = md.url || md.data; exists.file = md.name || exists.file; exists.fileType = md.type || exists.fileType;
    if (md.issue) exists.issue = md.issue; if (md.expiry) exists.expiry = md.expiry; if (md.auth) exists.auth = md.auth;
    exists.updatedAt = Date.now();
  }
  if (!exists) {
    var name = String(md.name || '').replace(/\.\w{2,5}$/, '').replace(/[_]+/g, ' ').trim().toUpperCase() || TW_MD_LABEL[k];
    DB.certs = DB.certs || [];
    DB.certs.push(meta({ id: id, name: name, vessel: v.id, folder: k, issue: md.issue || '', expiry: md.expiry || '', auth: md.auth || md.issuedBy || '', certNo: md.polno || md.no || '',
      file: md.name || name + '.pdf', fileType: md.type || '', fileData: md.url || md.data, extraFiles: [], fromVesselForm: true }));
  }
  /* the vessel keeps the file link (so its "Docs OK" check still passes) but no dates — the certificate now carries them */
  v.mandatoryDocs[k] = { name: md.name || '', data: md.url || md.data, type: md.type || '', converted: id, bypassed: false };
  return id;
}
function twMdConvertAll(silent) {
  var n = 0;
  (DB.vessels || []).forEach(function (v) { if (v && v.mandatoryDocs) ['registry', 'survey', 'fire', 'insurance', 'pi'].forEach(function (k) { if (twMdToCert(v, k)) n++; }); });
  if (n) {
    saveDB();
    audit(n + ' document(s) from vessel forms turned into normal certificates', 'var(--accent)');
    if (!silent) toast(n + ' document(s) are now normal certificates ✓', 'var(--ok)');
    ['renderCerts', 'tvxRender', 'updateBadges'].forEach(function (f) { try { if (typeof window[f] === 'function' && (f !== 'tvxRender' || document.querySelector('#p-vault.on'))) window[f](); } catch (e) {} });
  }
  return n;
}
window.twMdConvertAll = twMdConvertAll;

/* converted vessel-form documents are not listed a second time in the Vault */
(function () {
  var o = twVaultSources;
  twVaultSources = window.twVaultSources = function () { return o.apply(this, arguments).filter(function (s) { return !(s.kind === 'md' && s.v && s.v.mandatoryDocs && s.v.mandatoryDocs[s.cat] && s.v.mandatoryDocs[s.cat].converted); }); };
})();

/* a new file uploaded later in the vessel form is converted too */
(function () {
  var run = function () { if (window.CU && /master|admin/.test(CU.role) && !document.querySelector('.overlay.on')) twMdConvertAll(true); };
  setTimeout(run, 8000); setInterval(run, 60000);
})();
