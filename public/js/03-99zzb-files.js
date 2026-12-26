/* ═══════════════════════════════════════════════════════════════════════
   TugWatch 9.99.40 — better files
   📗 EXCEL (ExcelJS, github.com/exceljs/exceljs, MIT) — every Excel download in
      TugWatch (35 of them) now comes out finished: coloured bold header row that
      stays at the top while you scroll, filter arrows, sensible column widths,
      ₹ amounts with commas, light stripes, and a TOTAL row under money columns.
      If anything goes wrong it falls back to the plain file, so a download never fails.
      📊 Cost per vessel also gets a real Excel button (was CSV).
   📄 PDF (pdf-lib, github.com/Hopding/pdf-lib, MIT)
      • 🖋 Stamp a PDF: pick a PDF (or photo), pick the company → its seal and
        signature are placed bottom-right of the last page (or every page)
      • 📎 Join into one PDF: tick certificates on the Certificates page →
        "📎 One PDF" puts their files (PDFs and photos) together in one file
      Both run on this device — files are not sent anywhere.
   Both libraries load only the first time they are used.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__twFiles) return; window.__twFiles = 1;
  var $i = function (id) { return document.getElementById(id); };
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function toastx(t, c) { try { toast(t, c || 'var(--ok)'); } catch (e) {} }
  function need(src) { return window.twNeed ? twNeed(src) : new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
  function save(blob, name) { var a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 1500); }

  /* ═════════ 📗 styled Excel ═════════ */
  var MONEY = /amount|total|₹|\brs\b|inr|cost|salary|pay|paid|rate|value|price|net|gross|balance|advance|deduct|bonus|allowance|fare|charge|due|debit|credit|expense|budget/i;
  var NOTMONEY = /\bno\b|number|qty|quantity|litre|liter|hours|hrs|days|%|percent|year|imo|phone|mobile|account|acc|ifsc|pin|code|id\b/i;
  function headerRow(aoa) { var best = 0, bi = 0; for (var i = 0; i < Math.min(6, aoa.length); i++) { var n = (aoa[i] || []).filter(function (x) { return x !== '' && x != null; }).length; if (n > best + 1 || (n >= 2 && n > best)) { best = n; bi = i; } } return bi; }
  function styled(wbIn, name) {
    var X = new ExcelJS.Workbook(); X.creator = 'TugWatch'; X.created = new Date();
    var accent = 'FF1E3A8A';
    (wbIn.SheetNames || []).forEach(function (sn) {
      var aoa = XLSX.utils.sheet_to_json(wbIn.Sheets[sn], { header: 1, raw: true, defval: '' });
      var ws = X.addWorksheet(String(sn).slice(0, 31) || 'Sheet', { views: [{ showGridLines: true }] });
      if (!aoa.length) return;
      var h = headerRow(aoa), head = aoa[h] || [], cols = Math.max.apply(null, aoa.map(function (r) { return (r || []).length; }).concat([1]));
      aoa.forEach(function (r) { ws.addRow(r); });
      /* titles above the header */
      for (var t = 1; t <= h; t++) { var tr = ws.getRow(t); tr.font = { bold: true, size: t === 1 ? 14 : 11, color: { argb: 'FF0F172A' } }; }
      /* header */
      var hr = ws.getRow(h + 1); hr.height = 22;
      for (var c = 1; c <= cols; c++) { var cell = hr.getCell(c); cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }; cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: accent } }; cell.alignment = { vertical: 'middle', wrapText: true }; cell.border = { bottom: { style: 'thin', color: { argb: 'FF0F172A' } } }; }
      ws.views = [{ state: 'frozen', ySplit: h + 1 }];
      var last = aoa.length;
      if (last > h + 1) ws.autoFilter = { from: { row: h + 1, column: 1 }, to: { row: last, column: cols } };
      /* money columns: header looks like money and the values are numbers */
      var money = [];
      for (c = 0; c < cols; c++) {
        var hd = String(head[c] || ''), nums = 0, tot = 0;
        for (var r = h + 1; r < last; r++) { var v = (aoa[r] || [])[c]; if (typeof v === 'number') nums++; else if (v !== '' && v != null) tot++; }
        if (MONEY.test(hd) && !NOTMONEY.test(hd) && nums > 0 && nums >= tot) money.push(c);
      }
      money.forEach(function (c) { ws.getColumn(c + 1).numFmt = '₹ #,##0;[Red]-₹ #,##0'; });
      /* stripes + light borders */
      for (r = h + 2; r <= last; r++) { var row = ws.getRow(r); if ((r - h) % 2 === 1) for (c = 1; c <= cols; c++) row.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } }; }
      /* TOTAL row */
      if (money.length && last - h > 2) {
        var lastLabel = String(((aoa[last - 1] || [])[0]) || ''); if (!/total/i.test(lastLabel)) {
          var tRow = ws.addRow([]); tRow.getCell(1).value = 'TOTAL';
          money.forEach(function (c) { var L = ws.getColumn(c + 1).letter; tRow.getCell(c + 1).value = { formula: 'SUBTOTAL(9,' + L + (h + 2) + ':' + L + last + ')' }; });
          tRow.font = { bold: true }; for (c = 1; c <= cols; c++) { tRow.getCell(c).border = { top: { style: 'double', color: { argb: 'FF0F172A' } } }; tRow.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE0E7FF' } }; }
        }
      }
      /* widths from content */
      for (c = 0; c < cols; c++) { var w = 6; for (r = 0; r < Math.min(aoa.length, 400); r++) { var x = (aoa[r] || [])[c]; var l = x == null ? 0 : String(x).length; if (r < h) continue; if (l > w) w = l; } ws.getColumn(c + 1).width = Math.min(60, Math.max(8, w + 2)); }
      ws.pageSetup = { orientation: cols > 7 ? 'landscape' : 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 };
      ws.headerFooter = { oddFooter: '&L' + String(name || '').replace(/&/g, '&&') + '&RPage &P of &N' };
    });
    return X.xlsx.writeBuffer();
  }
  (function hook() {
    if (!window.XLSX || !XLSX.writeFile) return setTimeout(hook, 1500);
    if (XLSX.writeFile.__tw) return;
    var orig = XLSX.writeFile;
    var w = function (wb, name, opts) {
      var self = this, args = arguments;
      if (!/\.xlsx$/i.test(String(name || '')) || window.__twPlainXlsx || ((window.DB && DB.masterConfig) || {}).styledExcel === false) return orig.apply(self, args);
      toastx('📗 Preparing Excel…', 'var(--accent)');
      need('vendor/exceljs.min.js').then(function () { return styled(wb, name); })
        .then(function (buf) { save(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), name); })
        .catch(function (e) { console.warn('styled Excel failed, plain file instead', e); orig.apply(self, args); });
    };
    w.__tw = 1; XLSX.writeFile = w;
  })();

  /* 📊 Cost per vessel → Excel (the CSV stays too) */
  setInterval(function () {
    var b = $i('dc-csv'); if (!b || b.__twX || !window.XLSX) return; b.__twX = 1;
    var x = document.createElement('button'); x.className = b.className; x.textContent = '📗 Excel'; x.style.marginLeft = '6px';
    x.onclick = function () {
      var t = document.querySelector('#tw-dc table'); if (!t) return toastx('Open a table view first', 'var(--warn)');
      var aoa = [].map.call(t.rows, function (r) { return [].map.call(r.cells, function (c) { var s = c.textContent.trim(), n = s.replace(/[₹,\s]/g, ''); return /^-?\d+(\.\d+)?$/.test(n) && /₹|^\d/.test(s) ? +n : s; }); });
      var wb = XLSX.utils.book_new(), title = (document.querySelector('#tw-dc .tw-bx-sub, #tw-dc .modal-sub') || {}).textContent || '';
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Cost per vessel' + (title ? ' — ' + title : '')]].concat([[]], aoa)), 'Cost per vessel');
      XLSX.writeFile(wb, 'TugWatch_Cost_per_vessel_' + new Date().toISOString().slice(0, 10) + '.xlsx');
    };
    b.insertAdjacentElement('afterend', x); b.textContent = b.textContent.replace('Excel (CSV)', 'CSV');
  }, 900);

  /* ═════════ 📄 PDF tools ═════════ */
  var PL = 'vendor/pdf-lib.min.js';
  function bytesOf(src) {
    if (!src) return Promise.resolve(null);
    if (/^data:/.test(src)) { var b = atob(src.split(',')[1] || ''), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return Promise.resolve({ bytes: a, type: (src.match(/^data:([^;,]+)/) || [])[1] || '' }); }
    return fetch(src).then(function (r) { if (!r.ok) throw new Error('Could not download a file (' + r.status + ')'); var t = r.headers.get('content-type') || ''; return r.arrayBuffer().then(function (ab) { return { bytes: new Uint8Array(ab), type: t }; }); });
  }
  function kind(f) { var b = f.bytes; if (b[0] === 0x25 && b[1] === 0x50) return 'pdf'; if (b[0] === 0x89 && b[1] === 0x50) return 'png'; if (b[0] === 0xff && b[1] === 0xd8) return 'jpg'; return /pdf/.test(f.type) ? 'pdf' : /png/.test(f.type) ? 'png' : /jpe?g/.test(f.type) ? 'jpg' : ''; }
  /* photos in other formats (webp, heic shown by the browser) → JPEG first */
  function toJpg(f) { return new Promise(function (res) { var u = URL.createObjectURL(new Blob([f.bytes], { type: f.type || 'image/*' })), im = new Image(); im.onload = function () { var c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); URL.revokeObjectURL(u); c.toBlob(function (bl) { bl.arrayBuffer().then(function (ab) { res({ bytes: new Uint8Array(ab), type: 'image/jpeg' }); }); }, 'image/jpeg', 0.9); }; im.onerror = function () { res(null); }; im.src = u; }); }
  function addImagePage(doc, f) {
    var k = kind(f); var p = k === 'png' ? doc.embedPng(f.bytes) : k === 'jpg' ? doc.embedJpg(f.bytes) : toJpg(f).then(function (j) { return j ? doc.embedJpg(j.bytes) : null; });
    return Promise.resolve(p).then(function (img) { if (!img) return; var A4 = [595.28, 841.89], s = Math.min((A4[0] - 40) / img.width, (A4[1] - 40) / img.height, 1), pg = doc.addPage(A4); pg.drawImage(img, { x: (A4[0] - img.width * s) / 2, y: (A4[1] - img.height * s) / 2, width: img.width * s, height: img.height * s }); });
  }

  /* 📎 join into one PDF */
  window.twJoinPdf = function (srcs, name) {
    if (!srcs.length) return toastx('Nothing to join', 'var(--warn)');
    toastx('📎 Joining ' + srcs.length + ' file(s)…', 'var(--accent)');
    var doc, skipped = 0;
    return need(PL).then(function () { return PDFLib.PDFDocument.create(); }).then(function (d) { doc = d; return srcs.reduce(function (pr, s) { return pr.then(function () {
      return bytesOf(s).then(function (f) { if (!f) { skipped++; return; } if (kind(f) === 'pdf') return PDFLib.PDFDocument.load(f.bytes, { ignoreEncryption: true }).then(function (src) { return doc.copyPages(src, src.getPageIndices()); }).then(function (pages) { pages.forEach(function (p) { doc.addPage(p); }); }); return addImagePage(doc, f); }).catch(function () { skipped++; });
    }); }, Promise.resolve()); }).then(function () {
      if (!doc.getPageCount()) throw new Error('None of the files could be read');
      return doc.save();
    }).then(function (b) { save(new Blob([b], { type: 'application/pdf' }), name || 'TugWatch_documents.pdf'); toastx('📎 One PDF ready' + (skipped ? ' — ' + skipped + ' file(s) could not be read' : ''), skipped ? 'var(--warn)' : 'var(--ok)'); })
      .catch(function (e) { toastx('📎 ' + e.message, 'var(--warn)'); });
  };
  /* the button on the Certificates page: works on ticked rows */
  function certFiles() {
    var rows = [].filter.call(document.querySelectorAll('#p-certificates tbody tr'), function (r) { var c = r.querySelector('input[type=checkbox]'); return c && c.checked; });
    var out = [];
    rows.forEach(function (r) {
      var f = (typeof twFindRec === 'function') ? (function () { var hs = r.innerHTML.match(/['"]([A-Za-z0-9_\-]{5,40})['"]/g) || []; for (var i = 0; i < hs.length; i++) { var x = twFindRec(hs[i].slice(1, -1)); if (x && /cert/i.test(x.col)) return x.rec; } return null; })() : null;
      var u = f && (f.fileUrl || f.url || f.file || f.fileData || f.pdf || f.scan || f.docUrl || (Array.isArray(f.files) && f.files[0] && (f.files[0].url || f.files[0].data)));
      if (!u) { var a = r.querySelector('a[href^="http"], a[href^="data:"]'); u = a && a.getAttribute('href'); }
      if (u) out.push(u);
    });
    return { n: rows.length, urls: out };
  }
  setInterval(function () {
    var p = $i('p-certificates'); if (!p || !p.classList.contains('on')) return;
    var sel = certFiles(), b = p.querySelector('.tw-join');
    if (!sel.n) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('button'); b.className = 'btn btn-primary btn-sm tw-join'; b.onclick = function () { var s = certFiles(); window.twJoinPdf(s.urls, 'TugWatch_certificates_' + new Date().toISOString().slice(0, 10) + '.pdf'); }; document.body.appendChild(b); }
    b.textContent = '📎 One PDF (' + sel.urls.length + (sel.urls.length < sel.n ? ' of ' + sel.n + ' have files' : '') + ')';
  }, 800);

  /* 🖋 stamp seal + signature */
  window.twStampPdf = function () {
    var cos = (window.DB && DB.companies || []).filter(function (c) { return c && (c.stamp || c.signature); });
    var body = '<div class="fg"><label class="fl">PDF or photo to stamp</label><input type="file" id="tw-st-f" accept="application/pdf,image/*" class="fi"></div>'
      + '<div class="fg"><label class="fl">Company</label><select class="fi" id="tw-st-c" data-native>' + (cos.length ? cos.map(function (c) { return '<option value="' + E(c.id) + '">' + E(c.name || c.shortName || 'Company') + (c.stamp ? ' · seal' : '') + (c.signature ? ' · signature' : '') + '</option>'; }).join('') : '<option value="">No company has a seal or signature yet (Master Governance › Companies)</option>') + '</select></div>'
      + '<div style="display:flex;gap:16px;flex-wrap:wrap;font-size:13.5px;margin:6px 0"><label><input type="checkbox" id="tw-st-seal" checked> Seal</label><label><input type="checkbox" id="tw-st-sign" checked> Signature</label><label><input type="radio" name="tw-st-w" value="last" checked> Last page</label><label><input type="radio" name="tw-st-w" value="all"> Every page</label></div>'
      + '<div style="font-size:12px;color:var(--t3)">Placed bottom-right. Done on this device — the file is not uploaded.</div>'
      + '<div style="display:flex;justify-content:flex-end;margin-top:12px"><button class="btn btn-primary" id="tw-st-go">🖋 Stamp and download</button></div>';
    var o = window.__twBox('tw-stamp', '🖋 Stamp a PDF', 'Company seal and signature on your document', body, 520);
    $i('tw-st-go').onclick = function () {
      var file = $i('tw-st-f').files[0], co = cos.filter(function (c) { return c.id === $i('tw-st-c').value; })[0];
      if (!file) return toastx('Pick a PDF or photo first', 'var(--warn)'); if (!co) return toastx('Pick a company with a seal or signature', 'var(--warn)');
      var all = document.querySelector('input[name=tw-st-w]:checked').value === 'all', wantSeal = $i('tw-st-seal').checked && co.stamp, wantSign = $i('tw-st-sign').checked && co.signature;
      var go = $i('tw-st-go'); go.disabled = true; go.textContent = 'Working…';
      var doc;
      need(PL).then(function () { return file.arrayBuffer(); }).then(function (ab) {
        var f = { bytes: new Uint8Array(ab), type: file.type };
        if (kind(f) === 'pdf') return PDFLib.PDFDocument.load(f.bytes, { ignoreEncryption: true }).then(function (d) { doc = d; });
        return PDFLib.PDFDocument.create().then(function (d) { doc = d; return addImagePage(doc, f); });
      }).then(function () { return Promise.all([wantSeal ? bytesOf(co.stamp) : null, wantSign ? bytesOf(co.signature) : null]); })
        .then(function (I) { return Promise.all(I.map(function (f) { if (!f) return null; var k = kind(f); return k === 'png' ? doc.embedPng(f.bytes) : k === 'jpg' ? doc.embedJpg(f.bytes) : toJpg(f).then(function (j) { return j && doc.embedJpg(j.bytes); }); })); })
        .then(function (img) {
          var pages = doc.getPages(), list = all ? pages : [pages[pages.length - 1]];
          list.forEach(function (pg) {
            var W = pg.getWidth(), m = 28, x = W - m;
            if (img[0]) { var s = 90 / Math.max(img[0].width, img[0].height); var w = img[0].width * s, h = img[0].height * s; x -= w; pg.drawImage(img[0], { x: x, y: m, width: w, height: h, opacity: 0.92 }); x -= 10; }
            if (img[1]) { var s2 = 130 / img[1].width; var w2 = img[1].width * s2, h2 = Math.min(60, img[1].height * s2); pg.drawImage(img[1], { x: x - w2, y: m + 8, width: w2, height: h2 }); }
          });
          return doc.save();
        }).then(function (b) { save(new Blob([b], { type: 'application/pdf' }), file.name.replace(/\.[^.]+$/, '') + '_stamped.pdf'); o.remove(); toastx('🖋 Stamped PDF downloaded'); })
        .catch(function (e) { go.disabled = false; go.textContent = '🖋 Stamp and download'; toastx('🖋 ' + (e.message || 'Could not stamp that file'), 'var(--warn)'); });
    };
  };
  /* reach it: 🧰 Tools menu and the quick actions (＋) */
  setInterval(function () {
    var t = document.querySelector('#tw-tools-menu, .tw-tools-menu'); if (t && !t.querySelector('.tw-st-it')) { var a = document.createElement('button'); a.className = (t.querySelector('button') || {}).className || 'btn btn-ghost btn-sm'; a.classList.add('tw-st-it'); a.textContent = '🖋 Stamp a PDF'; a.onclick = window.twStampPdf; t.appendChild(a); }
    var f = $i('fab-menu'); if (f && !f.querySelector('.tw-st-it')) { var c = f.querySelector('button, .fab-item'); if (c) { var b = c.cloneNode(false); b.classList.add('tw-st-it'); b.removeAttribute('onclick'); b.innerHTML = '🖋 Stamp a PDF'; b.onclick = function () { try { toggleFabMenu(); } catch (e) {} window.twStampPdf(); }; f.appendChild(b); } }
  }, 1500);

  var st = document.createElement('style');
  st.textContent = '.tw-join{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:80;box-shadow:0 10px 24px rgba(15,23,42,.25);border-radius:999px!important;padding:10px 20px!important;animation:twPinIn .25s ease-out}';
  (document.head || document.documentElement).appendChild(st);
})();
