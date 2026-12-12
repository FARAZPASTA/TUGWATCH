/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.41
   1. Mat. Requests › Fulfill: the window it opens was missing from the page ("can't access property
      textContent") — it is built here, and the Material Delivery Note prints in its own window.
   2. Company letterhead: files are PDF / Word / image in cloud storage; the viewer treated every one as a
      picture ("Photo not available"). PDF and pictures open on screen; Word files are offered to open / download.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function fd(d) { try { return fmtDate(d); } catch (e) { return d || '—'; } }
  function vn(id) { try { return vname(id); } catch (e) { return id; } }

  /* ───────────── 1. Fulfill window ───────────── */
  function ensureFulfill() {
    if ($i('m-fulfill')) return;
    var w = document.createElement('div'); w.className = 'overlay'; w.id = 'm-fulfill';
    w.innerHTML = '<div class="modal" style="max-width:560px"><div class="modal-title">📦 Fulfill request</div><div class="modal-sub" id="ff-sub"></div>'
      + '<input type="hidden" id="ff-idx">'
      + '<div class="fr2"><div class="fg"><label class="fl">Item</label><input class="fi" id="ff-item" readonly></div><div class="fg"><label class="fl">Unit</label><input class="fi" id="ff-unit" readonly></div></div>'
      + '<div class="fr2"><div class="fg"><label class="fl">Quantity sent *</label><input class="fi" id="ff-qty" type="number" step="any" min="0"></div><div class="fg"><label class="fl">Dispatch date</label><input class="fi" id="ff-date" type="date"></div></div>'
      + '<div class="fr2"><div class="fg"><label class="fl">Supplier</label><input class="fi" id="ff-supplier" placeholder="Who supplied it"></div><div class="fg"><label class="fl">Cost (₹)</label><input class="fi" id="ff-cost" type="number" step="any" min="0"></div></div>'
      + '<div class="fg"><label class="fl">Remarks</label><textarea class="fi" id="ff-rem" rows="2"></textarea></div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="closeModal(\'m-fulfill\')">Cancel</button><button class="btn btn-outline" style="color:var(--err)" onclick="if(confirm(\'Reject this request?\'))rejectReq()">✕ Reject</button><button class="btn btn-primary" onclick="fulfillReq()">✅ Fulfill & print delivery note</button></div></div>';
    document.body.appendChild(w);
  }
  if (typeof openFulfill === 'function') {
    var oOpen = openFulfill;
    openFulfill = window.openFulfill = function (idx) {
      ensureFulfill();
      try { return oOpen.apply(this, arguments); }
      catch (e) { console.warn('openFulfill', e); uiAlert('Could not open this request: ' + e.message); }
    };
    try { eval('openFulfill = window.openFulfill'); } catch (e) {}
  }
  /* Material Delivery Note — own print window (the page had no delivery-note layout) */
  printMDN = window.printMDN = function (r) {
    if (!r) return;
    var co = null; try { co = (typeof getActiveOrFirstCompany === 'function') ? getActiveOrFirstCompany() : null; } catch (e) {}
    var logo = co && (co.logo || '') && /^https?:|^data:image/.test(co.logo) ? '<img src="' + E(co.logo) + '" style="height:54px;margin-right:12px">' : '';
    var html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Delivery Note ' + E(r.ref) + '</title><style>'
      + 'body{font-family:Arial,Helvetica,sans-serif;color:#111;margin:28px;font-size:13px}h1{font-size:20px;margin:0}table{border-collapse:collapse;width:100%;margin-top:14px}th,td{border:1px solid #999;padding:7px 9px;text-align:left}th{background:#f1f5f9}'
      + '.meta{display:grid;grid-template-columns:1fr 1fr;gap:6px 24px;margin-top:14px}.meta b{display:inline-block;min-width:120px;color:#555;font-weight:600}.sig{display:flex;justify-content:space-between;margin-top:60px}.sig div{border-top:1px solid #333;width:40%;padding-top:6px;text-align:center}'
      + '@media print{button{display:none}}</style></head><body>'
      + '<div style="display:flex;align-items:center;border-bottom:2px solid #0b2545;padding-bottom:10px">' + logo + '<div><h1>' + E(co && co.name || 'TugWatch') + '</h1><div style="color:#555">MATERIAL DELIVERY NOTE</div></div></div>'
      + '<div class="meta"><div><b>Reference</b>' + E(r.ref) + '</div><div><b>Dispatch date</b>' + E(fd(r.dispatch_date)) + '</div><div><b>Vessel</b>' + E(vn(r.vessel)) + '</div><div><b>Supplier</b>' + E(r.dispatch_supplier || '—') + '</div>'
      + '<div><b>Requested by</b>' + E(r._by || '—') + '</div><div><b>Dispatched by</b>' + E(r.fulfilled_by || '—') + '</div></div>'
      + '<table><tr><th>#</th><th>Item</th><th>Qty requested</th><th>Qty sent</th><th>Unit</th><th>Remarks</th></tr><tr><td>1</td><td>' + E(r.item) + '</td><td>' + E(r.qty) + '</td><td><b>' + E(r.dispatch_qty) + '</b></td><td>' + E(r.unit || '') + '</td><td>' + E(r.dispatch_rem || r.rem || '') + '</td></tr></table>'
      + '<div class="sig"><div>Dispatched by</div><div>Received on board (Master / C/E)</div></div>'
      + '<p style="margin-top:30px"><button onclick="window.print()">Print</button></p></body></html>';
    var w = window.open('', '_blank');
    if (!w) { toast('Allow pop-ups for tugwatch.saarvin.in to print the delivery note', 'var(--warn)'); return; }
    w.document.open(); w.document.write(html); w.document.close();
    setTimeout(function () { try { w.focus(); w.print(); } catch (e) {} }, 500);
  };
  try { eval('printMDN = window.printMDN'); } catch (e) {}

  /* ───────────── 2. letterhead by file type ───────────── */
  function typeOf(u) {
    u = String(u || '');
    if (/^data:application\/pdf/.test(u) || u.indexOf('JVBERi') === 0) return 'pdf';
    if (/^data:image\//.test(u)) return 'img';
    var path = u; try { var m = u.match(/\/o\/([^?]+)/); if (m) path = decodeURIComponent(m[1]); } catch (e) {}
    var ext = (path.split('?')[0].match(/\.([a-z0-9]+)$/i) || [])[1] || '';
    ext = ext.toLowerCase();
    if (ext === 'pdf') return 'pdf';
    if (/^(png|jpe?g|gif|webp|bmp|svg)$/.test(ext)) return 'img';
    if (/^(docx?|odt|rtf)$/.test(ext)) return 'word';
    return ext || 'file';
  }
  function coOf(id) { var c = (DB.companies || []).filter(function (x) { return x && x.id === id; })[0]; if (!c) try { c = getActiveOrFirstCompany(); } catch (e) {} return c; }
  function lhOf(co) { return co && (co.letterheadImage || co.letterhead) || ''; }
  window.previewCompanyLetterhead = function (coId) {
    var co = coOf(coId), u = lhOf(co); if (!u) { toast('No letterhead attached', 'var(--warn)'); return; }
    var t = typeOf(u), name = (co.name || 'Company').replace(/[^a-zA-Z0-9_-]/g, '_') + '_Letterhead';
    if (t === 'pdf' || t === 'img') { twViewFile(u, name + (t === 'pdf' ? '.pdf' : '.png')); return; }
    var o = $i('tw-lhword'); if (o) o.remove();
    var w = document.createElement('div'); w.id = 'tw-lhword'; w.className = 'overlay on'; w.style.zIndex = 10080;
    w.innerHTML = '<div class="modal" style="max-width:460px"><div class="modal-title">' + E(co.name) + ' — letterhead</div><div style="font-size:13.5px;line-height:1.6;color:var(--t2)">This letterhead was uploaded as a <b>Word file (.' + E(t === 'word' ? 'docx' : t) + ')</b>. Browsers cannot show Word files on screen, so it opens in Word or downloads.<br><br>For preview and for printing letters on the letterhead, upload it again as a <b>PDF</b> or a picture (PNG / JPG) in ✏️ Edit Company.</div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-lhword\').remove()">Close</button><a class="btn btn-primary" href="' + E(u) + '" target="_blank" rel="noopener">⬇ Open / download</a></div></div>';
    document.body.appendChild(w); w.addEventListener('click', function (e) { if (e.target === w) w.remove(); });
  };
  try { eval('previewCompanyLetterhead = window.previewCompanyLetterhead'); } catch (e) {}
  var oDl = window.downloadLetterheadExplicitly;
  window.downloadLetterheadExplicitly = function (coId) {
    var co = coOf(coId), u = lhOf(co);
    if (u && /^https?:/.test(u)) { window.open(u, '_blank', 'noopener'); return; }   /* cloud file: the browser downloads / opens it with its real type */
    return oDl && oDl.apply(this, arguments);
  };
  try { eval('downloadLetterheadExplicitly = window.downloadLetterheadExplicitly'); } catch (e) {}
})();
