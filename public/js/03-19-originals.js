/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.21.0 — files are kept exactly as uploaded (no compression), bigger uploads allowed
   • Photos and PDFs are stored as the original files, byte for byte (digital signatures stay valid)
   • Large files go to cloud Storage with progress; if the cloud can't be reached, a large file is NOT
     squeezed into the database — you are told to try again when online
   • Uploads keep retrying for up to 10 minutes on a weak connection instead of giving up after 1 minute
   ═══════════════════════════════════════════════════════════════════════ */
window.TW_KEEP_ORIGINALS = true;
TW_PDF_MIN = Infinity;
twShrinkImageFile = window.twShrinkImageFile = function (file) { return Promise.resolve(file); };
twShrinkPdf = window.twShrinkPdf = function (blob) { return Promise.resolve(blob); };
twShrinkBlob = window.twShrinkBlob = function (b) { return Promise.resolve(b); };
twCompactCompanyImages = window.twCompactCompanyImages = function () { return Promise.resolve(0); };

(function () {
  /* longer patience for big uploads */
  var set = function () { try { if (typeof FB_STORAGE !== 'undefined' && FB_STORAGE && FB_STORAGE.setMaxUploadRetryTime) { FB_STORAGE.setMaxUploadRetryTime(10 * 60 * 1000); FB_STORAGE.setMaxOperationRetryTime && FB_STORAGE.setMaxOperationRetryTime(5 * 60 * 1000); } } catch (e) {} };
  setTimeout(set, 3000); setInterval(set, 60000);
  if (typeof twStorageCheck === 'function') { var c = twStorageCheck; twStorageCheck = window.twStorageCheck = function () { var p = c.apply(this, arguments); set(); return p; }; }
  /* never pack a large file into the database */
  if (typeof _uploadAsBase64 === 'function') {
    var b64 = _uploadAsBase64;
    _uploadAsBase64 = window._uploadAsBase64 = function (file, onDone) {
      if (file && file.size > 3 * 1048576) {
        console.error('TugWatch: ' + (file.name || 'file') + ' (' + (file.size / 1048576).toFixed(1) + ' MB) could not reach cloud Storage');
        try { uiAlert('⚠️ "' + (file.name || 'file') + '" (' + (file.size / 1048576).toFixed(1) + ' MB) could not be uploaded to the cloud.\n\nCheck the internet connection and upload it again. Large files are kept as originals in cloud Storage only.'); } catch (e) {}
        if (onDone) onDone(null); return;
      }
      return b64.apply(this, arguments);
    };
  }
})();
