/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.14.4
   • Big files are made smaller before they are stored — without visible loss:
       – photos: max 2000 px, high-quality JPEG (from 9.14.2)
       – scanned PDFs over 2.5 MB: each page redrawn at 200 dpi (print quality) as a sharp JPEG page;
         kept only if it is at least 30 % smaller. PDFs with real text (typed documents) are never touched,
         so their text stays selectable and searchable.
   • Vault folders: a clear ← Back button
   ═══════════════════════════════════════════════════════════════════════ */

var TW_PDF_MIN = 2.5 * 1048576;

/* minimal PDF writer: one JPEG image per page */
function twJpegPdf(pages) {
  var enc = new TextEncoder(), parts = [], offs = [], len = 0;
  var push = function (x) { var b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  var obj = function (n, body) { offs[n] = len; push(n + ' 0 obj\n'); body(); push('\nendobj\n'); };
  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'.replace(/[\u0080-ÿ]/g, 'a'));
  var n = pages.length, kids = [];
  for (var i = 0; i < n; i++) kids.push((3 + i * 3) + ' 0 R');
  obj(1, function () { push('<< /Type /Catalog /Pages 2 0 R >>'); });
  obj(2, function () { push('<< /Type /Pages /Count ' + n + ' /Kids [' + kids.join(' ') + '] >>'); });
  pages.forEach(function (p, i) {
    var pg = 3 + i * 3, im = pg + 1, ct = pg + 2, w = p.w.toFixed(2), h = p.h.toFixed(2);
    obj(pg, function () { push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + w + ' ' + h + '] /Resources << /XObject << /Im' + i + ' ' + im + ' 0 R >> >> /Contents ' + ct + ' 0 R >>'); });
    obj(im, function () { push('<< /Type /XObject /Subtype /Image /Width ' + p.pw + ' /Height ' + p.ph + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + p.jpg.length + ' >>\nstream\n'); push(p.jpg); push('\nendstream'); });
    var cs = 'q ' + w + ' 0 0 ' + h + ' 0 0 cm /Im' + i + ' Do Q';
    obj(ct, function () { push('<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream'); });
  });
  var xref = len, total = 3 + n * 3;
  var x = 'xref\n0 ' + total + '\n0000000000 65535 f \n';
  for (var k = 1; k < total; k++) x += String(offs[k]).padStart(10, '0') + ' 00000 n \n';
  push(x + 'trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF');
  return new Blob(parts, { type: 'application/pdf' });
}
function twShrinkPdf(blob) {
  if (!blob || blob.size < TW_PDF_MIN || typeof pdfjsLib === 'undefined') return Promise.resolve(blob);
  return blob.arrayBuffer().then(function (ab) {
    return pdfjsLib.getDocument({ data: new Uint8Array(ab) }).promise;
  }).then(function (doc) {
    if (doc.numPages > 80) return blob;
    var pages = [], textChars = 0;
    var seq = Promise.resolve();
    for (var i = 1; i <= doc.numPages; i++) (function (n) {
      seq = seq.then(function () { return doc.getPage(n); }).then(function (page) {
        return page.getTextContent().then(function (tc) {
          tc.items.forEach(function (t) { textChars += String(t.str || '').trim().length; });
          var v1 = page.getViewport({ scale: 1 }), scale = Math.min(200 / 72, 2600 / Math.max(v1.width, v1.height));
          var vp = page.getViewport({ scale: scale }), c = document.createElement('canvas');
          c.width = Math.round(vp.width); c.height = Math.round(vp.height);
          var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
          return page.render({ canvasContext: g, viewport: vp }).promise.then(function () {
            return new Promise(function (res) { c.toBlob(function (b) { b.arrayBuffer().then(function (x) { pages.push({ w: v1.width, h: v1.height, pw: c.width, ph: c.height, jpg: new Uint8Array(x) }); c.width = c.height = 0; res(); }); }, 'image/jpeg', 0.82); });
          });
        });
      });
    })(i);
    return seq.then(function () {
      /* typed documents keep their text: don't touch them */
      if (textChars > doc.numPages * 150) return blob;
      var out = twJpegPdf(pages);
      return out.size < blob.size * 0.7 ? out : blob;
    });
  }).catch(function (e) { console.warn('PDF compression skipped:', e && e.message); return blob; });
}
function twShrinkBlob(b) {
  if (!b) return Promise.resolve(b);
  if (/pdf/i.test(b.type || '')) return twShrinkPdf(b);
  if (/^image\/(jpeg|png|webp)$/i.test(b.type || '') && b.size > 600 * 1024 && typeof twShrinkImageFile === 'function') return twShrinkImageFile(b, 2000, 0.85);
  return Promise.resolve(b);
}
Object.assign(window, { twShrinkPdf: twShrinkPdf, twShrinkBlob: twShrinkBlob, twJpegPdf: twJpegPdf });

/* new uploads: big scanned PDFs are compressed first */
(function () {
  if (typeof uploadAttachment !== 'function') return; var o = uploadAttachment;
  uploadAttachment = window.uploadAttachment = function (file, folder, onDone, onProgress) {
    var self = this, args = arguments;
    if (!file || !/pdf/i.test(file.type || file.name || '') || file.size < TW_PDF_MIN) return o.apply(self, args);
    toast('Compressing ' + (file.name || 'PDF') + ' (' + (file.size / 1048576).toFixed(1) + ' MB)…', 'var(--accent)');
    twShrinkPdf(file).then(function (b) {
      var f2 = file;
      if (b !== file) { try { f2 = new File([b], file.name || 'document.pdf', { type: 'application/pdf' }); } catch (e) { b.name = file.name; f2 = b; } toast('📉 ' + (file.name || 'PDF') + ': ' + (file.size / 1048576).toFixed(1) + ' MB → ' + (f2.size / 1048576).toFixed(1) + ' MB', 'var(--ok)'); }
      o.call(self, f2, folder, onDone, onProgress);
    });
  };
})();

/* ───────────── ← Back in folders ───────────── */
(function () {
  if (typeof tvxRender !== 'function') return; var o = tvxRender;
  tvxRender = window.tvxRender = function () {
    o.apply(this, arguments);
    var X = window.__tvx, vid = X && X.v, cat = vid && X.f[vid]; if (!cat || X.q || String(cat).indexOf('custom-') !== 0) return;
    var F = twVFById(cat.slice(7)), hd = document.querySelector('#tvx-main .tvx-hd'); if (!F || !hd || hd.querySelector('.tvx-back')) return;
    var up = F.parent ? 'custom-' + F.parent : 'registry', upName = F.parent ? (twVFById(F.parent) || {}).name : 'all folders';
    hd.insertAdjacentHTML('afterbegin', '<button class="tvx-btn tvx-back" title="Back to ' + twEsc(upName) + '" onclick="tvxFolder(\'' + vid + '\',\'' + up + '\')">← Back</button>');
  };
})();
/* Backspace / Alt+← also goes back while the Vault is open */
document.addEventListener('keydown', function (e) {
  if (!(e.key === 'Backspace' || (e.altKey && e.key === 'ArrowLeft'))) return;
  var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
  var b = document.querySelector('#p-vault.on .tvx-back, .page.on .tvx-back'); if (b) { e.preventDefault(); b.click(); }
});
