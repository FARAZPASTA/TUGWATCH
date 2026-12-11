/* ══════════════════════════════════════════════════════════════════════
   v9.1 — VIEW FILES · DIGITAL SIGNATURES & STAMPS · PRINT ON LETTERHEAD
          EDITABLE CREW LIST · TICKER SETTINGS PAGE · EXCEL EVERYWHERE
   Loaded last: adds pages and upgrades earlier functions.
══════════════════════════════════════════════════════════════════════ */

/* ───────────────────────── 1. FILE VIEWER ───────────────────────── */
function twGuessType(src, name) {
  var s = String(src || ''), n = String(name || '').toLowerCase();
  var m = s.match(/^data:([^;,]+)/i);
  if (m) return m[1].toLowerCase();
  var hint = (s.split('#')[1] || '') + ' ' + n + ' ' + decodeURIComponent(s.split('?')[0]).toLowerCase();
  if (/\.pdf\b/.test(hint)) return 'application/pdf';
  if (/\.(png)\b/.test(hint)) return 'image/png';
  if (/\.(jpe?g)\b/.test(hint)) return 'image/jpeg';
  var im = hint.match(/\.(webp|gif|bmp|svg)\b/); if (im) return 'image/' + im[1].replace('svg', 'svg+xml');
  return '';
}
/* v9.37: files saved without a proper type ("application/octet-stream") made the browser download them
   and leave the viewer blank. The real type is now read from the file's first bytes. */
function twSniffType(buf) {
  var b = new Uint8Array(buf || []), h = function (i) { return b[i]; };
  if (h(0) === 0x25 && h(1) === 0x50 && h(2) === 0x44 && h(3) === 0x46) return 'application/pdf';
  if (h(0) === 0xFF && h(1) === 0xD8) return 'image/jpeg';
  if (h(0) === 0x89 && h(1) === 0x50 && h(2) === 0x4E && h(3) === 0x47) return 'image/png';
  if (h(0) === 0x47 && h(1) === 0x49 && h(2) === 0x46) return 'image/gif';
  if (h(0) === 0x52 && h(1) === 0x49 && h(2) === 0x46 && h(3) === 0x46 && h(8) === 0x57 && h(9) === 0x45) return 'image/webp';
  return '';
}
function twToBlobUrl(src, wantType) {
  if (/^blob:/.test(src)) return Promise.resolve(src);
  return fetch(String(src).split('#')[0]).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); })
    .then(function (b) {
      return b.slice(0, 16).arrayBuffer().then(function (head) {
        var t = twSniffType(head) || wantType || (b.type && b.type !== 'application/octet-stream' ? b.type : '');
        window.__twLastViewType = t;
        return URL.createObjectURL(t && t !== b.type ? new Blob([b], { type: t }) : b);
      });
    });
}
function twViewFile(src, name) {
  if (!src) { toast('No file attached', 'var(--warn)'); return; }
  name = name || 'Document';
  var type = twGuessType(src, name);
  var old = document.getElementById('tw-viewer'); if (old) old.remove();
  var ov = document.createElement('div');
  ov.id = 'tw-viewer'; ov.className = 'overlay on'; ov.style.zIndex = '150000';
  ov.innerHTML = '<div class="modal" style="max-width:min(1100px,96vw);width:96vw;height:92vh;display:flex;flex-direction:column;padding:12px">'
    + '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">'
    + '<div style="flex:1;min-width:0;font-weight:800;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">👁 ' + esc(name) + '</div>'
    + '<button class="btn btn-outline btn-sm" id="tw-vw-print">🖨️ Print</button>'
    + '<button class="btn btn-outline btn-sm" id="tw-vw-dl">⬇ Download</button>'
    + '<button class="btn btn-ghost btn-sm" onclick="document.getElementById(\'tw-viewer\').remove()">✕ Close</button></div>'
    + '<div id="tw-vw-body" style="flex:1;min-height:0;background:#1f2937;border-radius:8px;display:flex;align-items:center;justify-content:center;overflow:auto;color:#cbd5e1;font-size:13px">Loading…</div></div>';
  document.body.appendChild(ov);
  ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); });
  var body = document.getElementById('tw-vw-body');
  document.getElementById('tw-vw-dl').onclick = function () {
    var a = document.createElement('a'); a.href = String(src).split('#')[0]; a.download = name; a.target = '_blank'; document.body.appendChild(a); a.click(); a.remove();
  };
  window.__twLastViewType = '';
  twToBlobUrl(src, type).catch(function () { return String(src).split('#')[0]; }).then(function (url) {
    if (window.__twLastViewType) type = window.__twLastViewType;
    if (/^image\//.test(type)) {
      body.innerHTML = '<img src="' + url + '" style="max-width:100%;max-height:100%;object-fit:contain;background:#fff"/>';
    } else if (type === 'application/pdf' || !type) {
      body.innerHTML = '<iframe src="' + url + '" style="width:100%;height:100%;border:0;background:#fff;border-radius:6px"></iframe>';
    } else {
      body.innerHTML = '<div style="text-align:center;padding:30px">This file type (' + esc(type) + ') can\'t be shown here.<br><br>Use <strong>⬇ Download</strong> to open it.</div>';
    }
    document.getElementById('tw-vw-print').onclick = function () {
      var f = body.querySelector('iframe');
      if (f) { try { f.contentWindow.focus(); f.contentWindow.print(); return; } catch (e) {} }
      var img = body.querySelector('img');
      if (img) twPrintHtml('<img src="' + img.src + '" style="max-width:100%"/>', name);
    };
  });
  try { audit('Viewed file: ' + name, 'var(--t3)'); } catch (e) {}
}
window.twViewFile = twViewFile;

/* Run any existing "download" function, but show the file instead of saving it */
function twViewViaDownload(fn) {
  var orig = HTMLAnchorElement.prototype.click, captured = null;
  HTMLAnchorElement.prototype.click = function () {
    if (this.hasAttribute('download')) { captured = { href: this.getAttribute('href') || this.href, name: this.getAttribute('download') }; return; }
    return orig.apply(this, arguments);
  };
  var _toast = window.toast; window.toast = function () {};
  try { fn(); } catch (e) { console.warn('view:', e); }
  finally { HTMLAnchorElement.prototype.click = orig; window.toast = _toast; }
  if (captured && captured.href) twViewFile(captured.href, captured.name);
  else toast('Nothing to preview for this item', 'var(--warn)');
}
window.twViewViaDownload = twViewViaDownload;

/* Add a 👁 View button next to every single-file Download button, everywhere in the app */
function twAddViewButtons(root) {
  (root || document).querySelectorAll('button, a').forEach(function (el) {
    if (el.__twView || el.closest('#tw-viewer')) return;
    var txt = (el.textContent || '').trim();
    if (!/download/i.test(txt) || /all|backup|excel|zip|json|csv|report|archive|template/i.test(txt)) return;
    var view = null;
    if (el.tagName === 'A' && el.hasAttribute('download')) {
      var href = el.getAttribute('href') || '';
      if (!/^(data:|blob:|https?:)/.test(href)) return;
      view = function (e) { e.preventDefault(); e.stopPropagation(); twViewFile(href, el.getAttribute('download')); };
    } else {
      var oc = el.getAttribute('onclick') || '';
      if (!oc || !/download|dl[A-Z(]/i.test(oc)) return;
      view = function (e) { e.preventDefault(); e.stopPropagation(); twViewViaDownload(function () { (new Function(oc)).call(el); }); };
    }
    el.__twView = true;
    if (el.previousElementSibling && el.previousElementSibling.classList.contains('tw-view-btn')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = (el.className || 'btn btn-outline btn-sm') + ' tw-view-btn'; b.textContent = '👁 View';
    b.style.cssText = (el.getAttribute('style') || '') + ';margin-right:4px';
    if (/width:\s*100%/.test(b.style.cssText)) { b.style.width = '100%'; b.style.marginBottom = '4px'; b.style.marginRight = '0'; }
    b.addEventListener('click', view);
    el.parentNode.insertBefore(b, el);
  });
}
(function () {
  var pending = false;
  /* v9.7: only look at newly added content (not the clock / ticker ticking), and at most twice a second */
  var roots = [];
  var mo = new MutationObserver(function (muts) {
    for (var i = 0; i < muts.length; i++) {
      var t = muts[i].target; if (!t || t.nodeType !== 1) continue;
      if (t.closest && t.closest('#ticker-content-stream, .topbar, #topbar, #tw-chat-msgs, #tw-mob-alert')) continue;
      for (var j = 0; j < muts[i].addedNodes.length; j++) { var n = muts[i].addedNodes[j]; if (n.nodeType === 1 && roots.indexOf(n) < 0) roots.push(n); }
    }
    if (!roots.length || pending) return; pending = true;
    setTimeout(function () { pending = false; var r = roots; roots = []; r.forEach(function (n) { try { if (n.isConnected) { twAddViewButtons(n); if (n.matches && n.matches('button, a')) twAddViewButtons(n.parentNode); } } catch (e) {} }); }, 500);
  });
  document.addEventListener('DOMContentLoaded', function () { mo.observe(document.body, { childList: true, subtree: true }); twAddViewButtons(document.body); });
})();

/* ───────────────────── 2. SIGNATURES & STAMPS ───────────────────── */
function twCanSign() { return CU && (CU.role === 'master' || CU.role === 'admin'); }
function twSignatures() { return Array.isArray(DB.signatures) ? DB.signatures.filter(Boolean) : []; }
function twOpenSignatures() {
  if (!twCanSign()) { uiAlert('Only Master / Fleet Admin can manage signatures.'); return; }
  var old = document.getElementById('tw-sig-modal'); if (old) old.remove();
  var m = document.createElement('div'); m.className = 'overlay on'; m.id = 'tw-sig-modal'; m.style.zIndex = '140000';
  m.innerHTML = '<div class="modal" style="max-width:640px;max-height:92vh;overflow:auto">'
    + '<div class="modal-hdr"><div class="modal-title">✍️ Digital Signatures &amp; Stamps</div><button class="modal-close" onclick="this.closest(\'.overlay\').remove()">✕</button></div>'
    + '<div style="font-size:11.5px;color:var(--t2);margin-bottom:10px">Signatures are printed on letters, crew lists and other documents. Company stamps are managed in <strong>Companies → Edit Company</strong> and are added automatically when "Stamp" is ticked.</div>'
    + '<div id="tw-sig-list" style="margin-bottom:14px"></div>'
    + '<div style="border:1px solid var(--b2);border-radius:10px;padding:12px">'
    + '<div style="font-weight:800;font-size:12.5px;margin-bottom:8px">➕ Add signature</div>'
    + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div class="fg"><label class="fl">Name (as printed)</label><input class="fi" id="tw-sig-name"/></div>'
    + '<div class="fg"><label class="fl">Designation</label><input class="fi" id="tw-sig-desig" placeholder="Managing Director / Master"/></div></div>'
    + '<div style="display:flex;gap:6px;margin:6px 0"><button class="btn btn-sm btn-primary" id="tw-sig-tab-draw" onclick="twSigMode(\'draw\')">✏️ Draw</button><button class="btn btn-sm btn-outline" id="tw-sig-tab-up" onclick="twSigMode(\'up\')">📁 Upload image</button></div>'
    + '<div id="tw-sig-draw"><canvas id="tw-sig-canvas" width="560" height="170" style="width:100%;height:170px;border:1.5px dashed var(--b2);border-radius:8px;background:#fff;touch-action:none;cursor:crosshair"></canvas>'
    + '<button class="btn btn-ghost btn-sm" onclick="twSigClear()">Clear</button></div>'
    + '<div id="tw-sig-up" style="display:none"><input type="file" accept="image/png,image/jpeg,image/webp" id="tw-sig-file" class="fi"/><div style="font-size:10.5px;color:var(--t3);margin-top:4px">Tip: sign on white paper, photograph it — the white background is removed automatically.</div></div>'
    + '<button class="btn btn-primary" style="margin-top:10px;width:100%" onclick="twSigSave()">Save signature</button></div></div>';
  document.body.appendChild(m);
  twSigRenderList(); twSigInitCanvas(); window.__twSigMode = 'draw';
}
window.twOpenSignatures = twOpenSignatures;
function twSigMode(mode) {
  window.__twSigMode = mode;
  document.getElementById('tw-sig-draw').style.display = mode === 'draw' ? '' : 'none';
  document.getElementById('tw-sig-up').style.display = mode === 'up' ? '' : 'none';
  document.getElementById('tw-sig-tab-draw').className = 'btn btn-sm ' + (mode === 'draw' ? 'btn-primary' : 'btn-outline');
  document.getElementById('tw-sig-tab-up').className = 'btn btn-sm ' + (mode === 'up' ? 'btn-primary' : 'btn-outline');
}
window.twSigMode = twSigMode;
function twSigInitCanvas() {
  var c = document.getElementById('tw-sig-canvas'); if (!c) return;
  var ctx = c.getContext('2d'), drawing = false, last = null; c.__drawn = false;
  ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0b2a6b';
  function pos(e) { var r = c.getBoundingClientRect(); var t = e.touches ? e.touches[0] : e; return { x: (t.clientX - r.left) * c.width / r.width, y: (t.clientY - r.top) * c.height / r.height }; }
  function down(e) { drawing = true; last = pos(e); e.preventDefault(); }
  function move(e) { if (!drawing) return; var p = pos(e); ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); last = p; c.__drawn = true; e.preventDefault(); }
  function up() { drawing = false; }
  c.addEventListener('mousedown', down); c.addEventListener('mousemove', move); window.addEventListener('mouseup', up);
  c.addEventListener('touchstart', down, { passive: false }); c.addEventListener('touchmove', move, { passive: false }); c.addEventListener('touchend', up);
}
function twSigClear() { var c = document.getElementById('tw-sig-canvas'); if (c) { c.getContext('2d').clearRect(0, 0, c.width, c.height); c.__drawn = false; } }
window.twSigClear = twSigClear;
/* trim empty space and make white background transparent */
function twCleanSignature(imgOrCanvas, cb) {
  var w = imgOrCanvas.naturalWidth || imgOrCanvas.width, h = imgOrCanvas.naturalHeight || imgOrCanvas.height;
  var scale = Math.min(1, 900 / w);
  var c = document.createElement('canvas'); c.width = Math.round(w * scale); c.height = Math.round(h * scale);
  var x = c.getContext('2d'); x.drawImage(imgOrCanvas, 0, 0, c.width, c.height);
  var d = x.getImageData(0, 0, c.width, c.height), p = d.data, minX = c.width, minY = c.height, maxX = 0, maxY = 0;
  for (var i = 0; i < p.length; i += 4) {
    var lum = (p[i] + p[i + 1] + p[i + 2]) / 3;
    if (p[i + 3] === 0 || lum > 200) { p[i + 3] = 0; continue; }
    var px = (i / 4) % c.width, py = Math.floor(i / 4 / c.width);
    if (px < minX) minX = px; if (px > maxX) maxX = px; if (py < minY) minY = py; if (py > maxY) maxY = py;
  }
  x.putImageData(d, 0, 0);
  if (maxX <= minX || maxY <= minY) { cb(null); return; }
  var pad = 6, o = document.createElement('canvas');
  o.width = maxX - minX + pad * 2; o.height = maxY - minY + pad * 2;
  o.getContext('2d').drawImage(c, minX - pad, minY - pad, o.width, o.height, 0, 0, o.width, o.height);
  cb(o.toDataURL('image/png'));
}
function twSigSave() {
  var name = (document.getElementById('tw-sig-name').value || '').trim();
  var desig = (document.getElementById('tw-sig-desig').value || '').trim();
  if (!name) { uiAlert('Enter the name to print under the signature.'); return; }
  function store(img) {
    if (!img) { uiAlert('No signature found — draw or upload one first.'); return; }
    DB.signatures = twSignatures();
    DB.signatures.push(meta({ id: uid(), name: name, desig: desig, img: img }));
    saveDB(); audit('Signature added: ' + name, 'var(--ok)'); toast('Signature saved ✓', 'var(--ok)');
    document.getElementById('tw-sig-name').value = ''; document.getElementById('tw-sig-desig').value = '';
    twSigClear(); twSigRenderList();
  }
  if (window.__twSigMode === 'up') {
    var f = document.getElementById('tw-sig-file').files[0];
    if (!f) { uiAlert('Choose an image file.'); return; }
    var r = new FileReader(); r.onload = function () { var im = new Image(); im.onload = function () { twCleanSignature(im, store); }; im.src = r.result; }; r.readAsDataURL(f);
  } else {
    var c = document.getElementById('tw-sig-canvas');
    if (!c || !c.__drawn) { uiAlert('Draw the signature in the box first.'); return; }
    twCleanSignature(c, store);
  }
}
window.twSigSave = twSigSave;
function twSigRenderList() {
  var el = document.getElementById('tw-sig-list'); if (!el) return;
  var list = twSignatures();
  el.innerHTML = list.length ? list.map(function (s) {
    return '<div style="display:flex;align-items:center;gap:10px;padding:8px;border:1px solid var(--b1);border-radius:8px;margin-bottom:6px">'
      + '<img src="' + s.img + '" style="height:46px;max-width:180px;object-fit:contain;background:#fff;border-radius:4px"/>'
      + '<div style="flex:1"><strong>' + esc(s.name) + '</strong><div style="font-size:11px;color:var(--t3)">' + esc(s.desig || '') + '</div></div>'
      + '<button class="btn btn-danger btn-sm" onclick="twSigDelete(\'' + s.id + '\')">Remove</button></div>';
  }).join('') : '<div style="font-size:12px;color:var(--t3);padding:8px">No signatures yet.</div>';
}
function twSigDelete(id) {
  if (!confirm('Remove this signature?')) return;
  DB.signatures = twSignatures().filter(function (s) { return s.id !== id; });
  saveDB(); twSigRenderList(); audit('Signature removed', 'var(--warn)');
}
window.twSigDelete = twSigDelete;

/* Shared controls: company letterhead + signatory + stamp */
function twCompanyOptions(sel) {
  var list = DB.companies || [], act = (typeof getActiveOrFirstCompany === 'function' ? getActiveOrFirstCompany() : list[0]) || {};
  return list.map(function (c) { return '<option value="' + esc(c.id) + '"' + ((sel ? sel === c.id : c.id === act.id) ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') || '<option value="">(no company set up)</option>';
}
function twSignatoryOptions(sel) {
  var o = '<option value="">— No signature (sign by hand) —</option>';
  if (twCanSign()) o += twSignatures().map(function (s) { return '<option value="' + s.id + '"' + (s.id === sel ? ' selected' : '') + '>' + esc(s.name) + (s.desig ? ' — ' + esc(s.desig) : '') + '</option>'; }).join('');
  return o;
}
function twSignatureBlock(sigId, withStamp, company, fallbackName, fallbackDesig) {
  var s = twSignatures().filter(function (x) { return x.id === sigId; })[0];
  var stamp = withStamp && company && (company.stampImage || company.stamp);
  return '<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:34px;page-break-inside:avoid">'
    + '<div style="width:170px;text-align:center">' + (stamp ? '<img src="' + String(stamp).split('#')[0] + '" style="max-width:150px;max-height:110px;object-fit:contain;opacity:.92"/>' : '') + '</div>'
    + '<div style="text-align:center;min-width:230px">'
    + (s && twCanSign() ? '<img src="' + s.img + '" style="max-height:70px;max-width:230px;object-fit:contain;display:block;margin:0 auto -6px"/>' : '<div style="height:60px"></div>')
    + '<div style="border-top:1.5px solid #334155;padding-top:5px;font-size:11.5px;font-weight:700;color:#0f172a">' + esc(s ? s.name : (fallbackName || 'Authorised Signatory')) + '</div>'
    + '<div style="font-size:10px;color:#475569">' + esc(s ? (s.desig || '') : (fallbackDesig || '')) + (company ? '<br>For ' + esc(company.name) : '') + '</div></div></div>';
}

/* Print any HTML (letterhead + body + signature) — no paper needed: choose "Save as PDF" in the print window */
function twPrintHtml(innerHtml, title, landscape) {
  var doc = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + esc(title || 'TugWatch') + '</title><style>'
    + '@page{size:A4 ' + (landscape ? 'landscape' : 'portrait') + ';margin:12mm 14mm}'
    + 'body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:#111827;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}'
    + 'table{width:100%;border-collapse:collapse}tr{page-break-inside:avoid}img{max-width:100%}</style></head><body>' + innerHtml + '</body></html>';
  var f = document.createElement('iframe');
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(f);
  var w = f.contentWindow; w.document.open(); w.document.write(doc); w.document.close();
  var go2 = function () { try { w.focus(); w.print(); } catch (e) { var nw = window.open('', '_blank'); if (nw) { nw.document.write(doc); nw.document.close(); nw.print(); } } setTimeout(function () { f.remove(); }, 60000); };
  var imgs = w.document.images, left = imgs.length;
  if (!left) setTimeout(go2, 150); else { var done = function () { if (--left <= 0) setTimeout(go2, 100); }; for (var i = 0; i < imgs.length; i++) { if (imgs[i].complete) done(); else { imgs[i].onload = done; imgs[i].onerror = done; } } }
}
window.twPrintHtml = twPrintHtml;
function twLetterheadWrap(co, bodyHtml) {
  var head = (typeof generateCompanyLetterheadHeader === 'function' && co) ? generateCompanyLetterheadHeader(co) : '';
  var foot = (typeof generateCompanyLetterheadFooter === 'function' && co) ? generateCompanyLetterheadFooter(co) : '';
  return head + bodyHtml + foot;
}
function twFindCompany(id) { return (DB.companies || []).filter(function (c) { return c.id === id; })[0] || (typeof getActiveOrFirstCompany === 'function' ? getActiveOrFirstCompany() : null); }

/* ───────────── 3. LETTERS: print on letterhead with signature ───────────── */
function printLetterContent() {
  var preview = document.getElementById('mlv-preview');
  var text = preview ? (preview.innerText || preview.textContent || '') : '';
  twOpenLetterComposer(text);
}
window.printLetterContent = printLetterContent;
function twOpenLetterComposer(text, title) {
  var old = document.getElementById('tw-letter-comp'); if (old) old.remove();
  var m = document.createElement('div'); m.className = 'overlay on'; m.id = 'tw-letter-comp'; m.style.zIndex = '130000';
  m.innerHTML = '<div class="modal" style="max-width:900px;width:96vw;max-height:94vh;overflow:auto">'
    + '<div class="modal-hdr"><div class="modal-title">🖨️ Print Letter on Letterhead</div><button class="modal-close" onclick="this.closest(\'.overlay\').remove()">✕</button></div>'
    + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;margin-bottom:8px">'
    + '<div class="fg"><label class="fl">Company letterhead</label><select class="fi" id="tw-lc-co">' + twCompanyOptions() + '</select></div>'
    + '<div class="fg"><label class="fl">Signatory</label><select class="fi" id="tw-lc-sig">' + twSignatoryOptions() + '</select></div>'
    + '<div class="fg"><label class="fl">Date</label><input class="fi" type="date" id="tw-lc-date" value="' + today() + '"/></div>'
    + '<div class="fg" style="display:flex;align-items:flex-end;gap:12px"><label style="display:flex;gap:6px;align-items:center;font-size:12px"><input type="checkbox" id="tw-lc-stamp" checked/> Company stamp</label>'
    + (twCanSign() ? '<button class="btn btn-ghost btn-sm" onclick="twOpenSignatures()">✍️ Signatures</button>' : '') + '</div></div>'
    + '<div style="font-size:11px;color:var(--t3);margin-bottom:4px">Everything below is editable — click and type.</div>'
    + '<div id="tw-lc-body" contenteditable="true" style="min-height:380px;border:1px solid var(--b2);border-radius:8px;padding:22px 26px;background:#fff;color:#111;font-size:13px;line-height:1.7;white-space:pre-wrap">' + esc(text || '') + '</div>'
    + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:10px"><button class="btn btn-ghost" onclick="this.closest(\'.overlay\').remove()">Close</button>'
    + '<button class="btn btn-primary" onclick="twLetterPrint()">🖨️ Print / Save as PDF</button></div></div>';
  document.body.appendChild(m);
}
window.twOpenLetterComposer = twOpenLetterComposer;
function twLetterPrint() {
  var co = twFindCompany(val('tw-lc-co'));
  var body = document.getElementById('tw-lc-body').innerHTML;
  var dateLine = '<div style="text-align:right;font-size:12px;margin:6px 0 14px">Date: ' + esc(fmtDate(val('tw-lc-date') || today())) + '</div>';
  var html = twLetterheadWrap(co, dateLine + '<div style="font-size:12.5px;line-height:1.75;white-space:pre-wrap">' + body + '</div>'
    + twSignatureBlock(val('tw-lc-sig'), document.getElementById('tw-lc-stamp').checked, co));
  twPrintHtml(html, 'Letter');
  try { audit('Letter printed on ' + (co ? co.name : '') + ' letterhead', 'var(--ok)'); } catch (e) {}
}
window.twLetterPrint = twLetterPrint;

/* ───────────────────── 4. EDITABLE CREW LIST PAGE ───────────────────── */
var TW_CL_COLS = [['name', 'Full Name', 'min-width:180px'], ['rank', 'Rank / Rating', 'min-width:120px'], ['nat', 'Nationality', 'width:90px'], ['cdc', 'CDC / Passport No.', 'min-width:120px'],
  ['indos', 'INDOS No.', 'min-width:100px'], ['dob', 'Date of Birth', 'width:110px'], ['son', 'Sign-On Date', 'width:110px'], ['rem', 'Remarks', 'min-width:110px']];
function twCLState() {
  if (!window.__twCL) window.__twCL = { id: '', companyId: '', vesselName: '', vesselId: '', flag: 'Indian', imo: '', date: today(), from: '', to: '', voyage: '', title: 'CREW LIST', master: '', sigId: '', stamp: true, rows: [] };
  return window.__twCL;
}
function twCLFromVessel(vid) {
  var st = twCLState(), v = (DB.vessels || []).filter(function (x) { return x.id === vid; })[0];
  if (!v) return;
  st.vesselId = v.id; st.vesselName = v.name || ''; st.flag = v.flag || st.flag || 'Indian'; st.imo = v.officialNo || v.regNum || v.imo || '';
  st.rows = (DB.crew || []).filter(function (c) { return c && (c.vessel === v.id || c.vessel === v.name); }).map(function (c) {
    return { name: c.name || '', rank: c.role || '', nat: c.nationality || 'Indian', cdc: c.cdc || c.passport || '', indos: c.indos || '', dob: c.dob || '', son: c.son || '', rem: '' };
  });
  var mst = st.rows.filter(function (r) { return /master|captain/i.test(r.rank); })[0];
  if (mst) st.master = mst.name;
  if (!st.rows.length) st.rows.push({ name: '', rank: 'Master', nat: 'Indian', cdc: '', indos: '', dob: '', son: '', rem: '' });
}
function renderCrewListPrintPage() {
  var host = document.getElementById('p-crew-list-print'); if (!host) return;
  var st = twCLState();
  var saved = Array.isArray(DB.crewLists) ? DB.crewLists.filter(Boolean) : [];
  var vOpts = '<option value="">— load crew from a vessel —</option>' + (DB.vessels || []).map(function (v) { return '<option value="' + esc(v.id) + '"' + (v.id === st.vesselId ? ' selected' : '') + '>' + esc(v.name) + '</option>'; }).join('');
  function inp(k, label, type, extra) { return '<div class="fg"><label class="fl">' + label + '</label><input class="fi" ' + (type ? 'type="' + type + '"' : '') + ' value="' + esc(st[k] || '') + '" oninput="twCLSet(\'' + k + '\',this.value)" ' + (extra || '') + '/></div>'; }
  host.innerHTML = '<div class="page-hdr"><div><div class="page-hdr-title">🧾 Crew List — Print on Letterhead</div><div style="font-size:11px;color:var(--t3)">Everything is editable. Print or save as PDF with letterhead, signature and stamp — no paper needed.</div></div>'
    + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-outline btn-sm" onclick="twCLNew()">＋ New list</button>'
    + '<select class="fi" style="width:auto;font-size:12px" onchange="twCLLoad(this.value)"><option value="">📂 Saved lists (' + saved.length + ')</option>' + saved.slice().reverse().map(function (s) { return '<option value="' + s.id + '">' + esc((s.vesselName || 'List') + ' — ' + fmtDate(s.date)) + '</option>'; }).join('') + '</select>'
    + '<button class="btn btn-outline btn-sm" onclick="twCLSave()">💾 Save</button>'
    + '<button class="btn btn-outline btn-sm" onclick="twCLExcel()">📊 Excel</button>'
    + '<button class="btn btn-primary btn-sm" onclick="twCLPrint()">🖨️ Print / PDF</button></div></div>'
    + '<div class="data-card" style="padding:14px;margin-bottom:12px"><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px">'
    + '<div class="fg"><label class="fl">Company letterhead</label><select class="fi" onchange="twCLSet(\'companyId\',this.value)">' + twCompanyOptions(st.companyId) + '</select></div>'
    + '<div class="fg"><label class="fl">Load from vessel</label><select class="fi" onchange="if(this.value){twCLFromVessel(this.value);renderCrewListPrintPage();}">' + vOpts + '</select></div>'
    + inp('vesselName', 'Vessel name (as printed)') + inp('flag', 'Flag') + inp('imo', 'Official No.') + inp('date', 'Date', 'date')
    + inp('from', 'Port of departure') + inp('to', 'Port of arrival') + inp('voyage', 'Voyage / Ref no.') + inp('title', 'Document title') + inp('master', 'Master’s name')
    + '<div class="fg"><label class="fl">Signatory</label><select class="fi" onchange="twCLSet(\'sigId\',this.value)">' + twSignatoryOptions(st.sigId) + '</select></div>'
    + '<div class="fg" style="display:flex;align-items:flex-end;gap:10px"><label style="display:flex;gap:6px;align-items:center;font-size:12px"><input type="checkbox" ' + (st.stamp ? 'checked' : '') + ' onchange="twCLSet(\'stamp\',this.checked)"/> Company stamp</label>'
    + (twCanSign() ? '<button class="btn btn-ghost btn-sm" onclick="twOpenSignatures()">✍️ Signatures</button>' : '') + '</div></div></div>'
    + '<div class="data-card" style="padding:0;overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:12px" id="tw-cl-table"><thead><tr style="background:var(--s2)"><th style="padding:6px;width:34px">#</th>'
    + TW_CL_COLS.map(function (c) { return '<th style="padding:6px;text-align:left;' + c[2] + '">' + c[1] + '</th>'; }).join('') + '<th style="width:70px"></th></tr></thead><tbody>'
    + st.rows.map(function (r, i) {
        return '<tr style="border-top:1px solid var(--b1)"><td style="padding:4px;text-align:center;color:var(--t3)">' + (i + 1) + '</td>'
          + TW_CL_COLS.map(function (c) { return '<td style="padding:3px"><input class="fi" style="padding:5px 6px;font-size:12px" ' + (c[0] === 'dob' || c[0] === 'son' ? 'type="date" ' : '') + 'value="' + esc(r[c[0]] || '') + '" oninput="twCLRow(' + i + ',\'' + c[0] + '\',this.value)"/></td>'; }).join('')
          + '<td style="white-space:nowrap"><button class="btn btn-ghost btn-sm" title="Move up" onclick="twCLMove(' + i + ',-1)">↑</button><button class="btn btn-ghost btn-sm" style="color:var(--err)" title="Remove" onclick="twCLDel(' + i + ')">✕</button></td></tr>';
      }).join('')
    + '</tbody></table><div style="padding:8px"><button class="btn btn-outline btn-sm" onclick="twCLAdd()">＋ Add crew member</button></div></div>';
}
window.renderCrewListPrintPage = renderCrewListPrintPage;
function twCLSet(k, v) { twCLState()[k] = v; }
function twCLRow(i, k, v) { var r = twCLState().rows[i]; if (r) r[k] = v; }
function twCLAdd() { twCLState().rows.push({ name: '', rank: '', nat: 'Indian', cdc: '', indos: '', dob: '', son: '', rem: '' }); renderCrewListPrintPage(); var ins = document.querySelectorAll('#tw-cl-table tbody tr:last-child input'); if (ins[0]) ins[0].focus(); }
function twCLDel(i) { twCLState().rows.splice(i, 1); renderCrewListPrintPage(); }
function twCLMove(i, d) { var r = twCLState().rows; if (i + d < 0 || i + d >= r.length) return; var t = r[i]; r[i] = r[i + d]; r[i + d] = t; renderCrewListPrintPage(); }
function twCLNew() { window.__twCL = null; twCLState(); twCLAdd(); }
function twCLSave() {
  var st = twCLState(); DB.crewLists = Array.isArray(DB.crewLists) ? DB.crewLists.filter(Boolean) : [];
  if (!st.id) st.id = uid();
  var rec = meta(JSON.parse(JSON.stringify(st)));
  var i = DB.crewLists.findIndex(function (x) { return x.id === st.id; });
  if (i >= 0) DB.crewLists[i] = rec; else DB.crewLists.push(rec);
  saveDB(); audit('Crew list saved: ' + (st.vesselName || '') + ' ' + st.date, 'var(--ok)'); toast('Crew list saved ✓', 'var(--ok)'); renderCrewListPrintPage();
}
function twCLLoad(id) { if (!id) return; var s = (DB.crewLists || []).filter(function (x) { return x && x.id === id; })[0]; if (s) { window.__twCL = JSON.parse(JSON.stringify(s)); renderCrewListPrintPage(); } }
function twCLExcel() {
  var st = twCLState();
  twExcelDownload([{ name: 'Crew List', rows: [['Vessel', st.vesselName, 'Flag', st.flag, 'IMO', st.imo], ['Date', fmtDate(st.date), 'From', st.from, 'To', st.to], ['Voyage', st.voyage, 'Master', st.master], []]
    .concat([['#'].concat(TW_CL_COLS.map(function (c) { return c[1]; }))])
    .concat(st.rows.map(function (r, i) { return [i + 1].concat(TW_CL_COLS.map(function (c) { return (c[0] === 'dob' || c[0] === 'son') && r[c[0]] ? fmtDate(r[c[0]]) : (r[c[0]] || ''); })); })) }],
    'Crew_List_' + (st.vesselName || 'Vessel').replace(/\W+/g, '_') + '_' + st.date);
}
function twCLPrint() {
  var st = twCLState(), co = twFindCompany(st.companyId);
  var rows = st.rows.filter(function (r) { return (r.name || '').trim(); });
  if (!rows.length) { uiAlert('Add at least one crew member.'); return; }
  var info = function (l, v) { return '<div><strong>' + l + ':</strong> ' + esc(v || '—') + '</div>'; };
  var body = '<div style="text-align:center;margin:4px 0 12px"><div style="font-size:15px;font-weight:800;letter-spacing:.5px;text-transform:uppercase">' + esc(st.title || 'CREW LIST') + '</div></div>'
    + '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px 14px;border:1px solid #cbd5e1;border-radius:6px;padding:9px 12px;margin-bottom:12px;font-size:10.5px;background:#f8fafc">'
    + info('Vessel', st.vesselName) + info('Flag', st.flag) + info('IMO / Official No.', st.imo) + info('Date', fmtDate(st.date)) + info('Port of departure', st.from) + info('Port of arrival', st.to) + info('Voyage / Ref', st.voyage) + info('Master', st.master) + info('Total crew', rows.length + ' Nos.') + '</div>'
    + '<table style="width:100%;border-collapse:collapse;font-size:10px;border:1px solid #94a3b8"><thead><tr style="background:#0f172a;color:#fff"><th style="padding:6px;border:1px solid #94a3b8">#</th>'
    + TW_CL_COLS.map(function (c) { return '<th style="padding:6px;text-align:left;border:1px solid #94a3b8">' + c[1] + '</th>'; }).join('') + '</tr></thead><tbody>'
    + rows.map(function (r, i) { return '<tr><td style="padding:5px;text-align:center;border:1px solid #cbd5e1">' + (i + 1) + '</td>' + TW_CL_COLS.map(function (c) { var v = r[c[0]] || ''; if ((c[0] === 'dob' || c[0] === 'son') && v) v = fmtDate(v); return '<td style="padding:5px;border:1px solid #cbd5e1' + (c[0] === 'name' ? ';font-weight:700' : '') + '">' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('')
    + '</tbody></table>'
    + twSignatureBlock(st.sigId, st.stamp, co, st.master || 'Master', 'Master / Authorised Signatory');
  twPrintHtml(twLetterheadWrap(co, body), (st.title || 'Crew List') + ' ' + (st.vesselName || ''), rows.length > 0 && TW_CL_COLS.length > 7);
  try { audit('Crew list printed: ' + (st.vesselName || '') + ' (' + rows.length + ' crew)', 'var(--ok)'); } catch (e) {}
}
Object.assign(window, { twCLSet: twCLSet, twCLRow: twCLRow, twCLAdd: twCLAdd, twCLDel: twCLDel, twCLMove: twCLMove, twCLNew: twCLNew, twCLSave: twCLSave, twCLLoad: twCLLoad, twCLExcel: twCLExcel, twCLPrint: twCLPrint, twCLFromVessel: twCLFromVessel });

/* ───────────────────── 5. TICKER SETTINGS PAGE ───────────────────── */
function renderTickerSettingsPage() {
  var host = document.getElementById('p-ticker-settings'); if (!host) return;
  if (!CU || !(CU.role === 'master' || CU.role === 'admin')) { host.innerHTML = '<div class="empty">Only Master / Fleet Admin can change the ticker.</div>'; return; }
  var mc = DB.masterConfig || {}, cats = mc.tickerCats || { mat: true, def: true, cert: true, fuel: true, tasks: true };
  var speed = mc.tickerSpeed || 30, dir = mc.tickerDir || 'rtl', on = mc.tickerEnabled !== false;
  var msgs = Array.isArray(mc.customTickerMsgs) ? mc.customTickerMsgs : [];
  var chk = function (k, label) { return '<label style="display:flex;gap:8px;align-items:center;font-size:12.5px;padding:6px 0"><input type="checkbox" ' + (cats[k] !== false ? 'checked' : '') + ' onchange="twTkCat(\'' + k + '\',this.checked)"/> ' + label + '</label>'; };
  host.innerHTML = '<div class="page-hdr"><div><div class="page-hdr-title">📟 Live Ticker Settings</div><div style="font-size:11px;color:var(--t3)">What the scrolling alert bar shows, how fast it moves, and your own notices. Changes apply on every PC and phone.</div></div></div>'
    + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px">'
    + '<div class="data-card" style="padding:14px"><div style="font-weight:800;margin-bottom:8px">General</div>'
    + '<label style="display:flex;gap:8px;align-items:center;font-size:13px;font-weight:700;margin-bottom:10px"><input type="checkbox" ' + (on ? 'checked' : '') + ' onchange="twTkSet(\'tickerEnabled\',this.checked)"/> Show the ticker bar</label>'
    + '<div class="fg"><label class="fl">Speed — one full loop takes <strong id="tw-tk-spd-l">' + speed + '</strong> seconds (lower = faster)</label><input type="range" min="6" max="90" value="' + speed + '" style="width:100%" oninput="document.getElementById(\'tw-tk-spd-l\').textContent=this.value" onchange="twTkSet(\'tickerSpeed\',+this.value)"/></div>'
    + '<div class="fg"><label class="fl">Direction</label><select class="fi" onchange="twTkSet(\'tickerDir\',this.value)"><option value="rtl"' + (dir === 'rtl' ? ' selected' : '') + '>◀ Right to left</option><option value="ltr"' + (dir === 'ltr' ? ' selected' : '') + '>▶ Left to right</option></select></div>'
    + '<button class="btn btn-outline btn-sm" onclick="toggleTickerPause()">⏯ Pause / resume on this screen</button></div>'
    + '<div class="data-card" style="padding:14px"><div style="font-weight:800;margin-bottom:6px">What to show (real data only)</div>'
    + chk('cert', '📜 Certificates expired or due within 30 days') + chk('def', '⚠️ Open deficiencies') + chk('mat', '📦 Material requests awaiting approval') + chk('fuel', '⛽ Fuel ROB from latest soundings') + chk('tasks', '👥 Staff tasks & work orders')
    + '<button class="btn btn-ghost btn-sm" style="margin-top:6px" onclick="openTickerConfigModal(event)">👥 Allocate staff tasks…</button></div>'
    + '<div class="data-card" style="padding:14px;grid-column:1/-1"><div style="font-weight:800;margin-bottom:8px">📢 Your notices on the ticker</div>'
    + '<div style="display:grid;grid-template-columns:130px 1fr 150px 120px auto;gap:6px;align-items:end">'
    + '<div class="fg"><label class="fl">Tag</label><input class="fi" id="tw-tk-tag" placeholder="[NOTICE]"/></div>'
    + '<div class="fg"><label class="fl">Message</label><input class="fi" id="tw-tk-msg" placeholder="e.g. Pilot boarding Sikka 14:30 — all tugs standby"/></div>'
    + '<div class="fg"><label class="fl">Right-side label</label><input class="fi" id="tw-tk-delta" placeholder="▲ TODAY"/></div>'
    + '<div class="fg"><label class="fl">Colour</label><select class="fi" id="tw-tk-type"><option value="alert">🔴 Alert</option><option value="info">🔵 Info</option><option value="up">🟢 Good news</option></select></div>'
    + '<button class="btn btn-primary" onclick="twTkAddMsg()">Add</button></div>'
    + '<div style="margin-top:10px">' + (msgs.length ? msgs.map(function (m, i) {
        return '<div style="display:flex;gap:8px;align-items:center;padding:6px 8px;border-bottom:1px solid var(--b1);font-size:12px"><strong>' + esc(m.tag || '') + '</strong><span style="flex:1">' + esc(m.msg || '') + '</span><span style="color:var(--t3)">' + esc(m.delta || '') + '</span><button class="btn btn-danger btn-sm" onclick="twTkDelMsg(' + i + ')">Remove</button></div>';
      }).join('') : '<div style="font-size:12px;color:var(--t3)">No notices. Add one above.</div>') + '</div></div></div>';
}
window.renderTickerSettingsPage = renderTickerSettingsPage;
function twTkSave() { saveDB(); twApplyTickerVisibility(); try { renderLiveTickerBar(); } catch (e) {} }
function twTkSet(k, v) { DB.masterConfig = DB.masterConfig || {}; DB.masterConfig[k] = v; twTkSave(); audit('Ticker setting changed: ' + k, 'var(--t3)'); }
function twTkCat(k, v) { DB.masterConfig = DB.masterConfig || {}; var c = Object.assign({ mat: true, def: true, cert: true, fuel: true, tasks: true }, DB.masterConfig.tickerCats || {}); c[k] = v; DB.masterConfig.tickerCats = c; twTkSave(); }
function twTkAddMsg() {
  var msg = (val('tw-tk-msg') || '').trim(); if (!msg) { uiAlert('Type the message.'); return; }
  var tag = (val('tw-tk-tag') || '').trim() || '[NOTICE]'; if (tag[0] !== '[') tag = '[' + tag + ']';
  DB.masterConfig = DB.masterConfig || {}; DB.masterConfig.customTickerMsgs = Array.isArray(DB.masterConfig.customTickerMsgs) ? DB.masterConfig.customTickerMsgs : [];
  DB.masterConfig.customTickerMsgs.unshift({ tag: tag, msg: msg, delta: (val('tw-tk-delta') || '').trim(), type: val('tw-tk-type') || 'alert', _by: CU ? CU.name : '', _ts: new Date().toISOString() });
  twTkSave(); renderTickerSettingsPage(); toast('Notice added to ticker ✓', 'var(--ok)');
}
function twTkDelMsg(i) { var l = (DB.masterConfig || {}).customTickerMsgs || []; l.splice(i, 1); twTkSave(); renderTickerSettingsPage(); }
function twApplyTickerVisibility() { var b = document.getElementById('fleet-live-ticker-bar'); if (b) b.style.setProperty('display', (DB.masterConfig && DB.masterConfig.tickerEnabled === false) ? 'none' : 'flex', 'important'); }
Object.assign(window, { twTkSet: twTkSet, twTkCat: twTkCat, twTkAddMsg: twTkAddMsg, twTkDelMsg: twTkDelMsg });
/* the old settings window started with sample notices; never show those */
function renderTickerMsgList() {
  var listEl = document.getElementById('ticker-msg-list'); if (!listEl) return;
  var msgs = (DB.masterConfig && Array.isArray(DB.masterConfig.customTickerMsgs)) ? DB.masterConfig.customTickerMsgs : [];
  listEl.innerHTML = msgs.length ? msgs.map(function (m, i) { return '<div style="display:flex;gap:8px;align-items:center;padding:6px 10px;border-bottom:1px solid var(--b1);font-size:11px"><strong>' + esc(m.tag || '') + '</strong><span style="flex:1">' + esc(m.msg || '') + '</span><button class="btn btn-danger btn-sm" onclick="twTkDelMsg(' + i + ');renderTickerMsgList()">Remove</button></div>'; }).join('') : '<div class="empty">No custom notices yet.</div>';
}
window.renderTickerMsgList = renderTickerMsgList;

/* ───────────────────────── 6. EXCEL EVERYWHERE ───────────────────────── */
function twExcelReady() {
  if (window.XLSX) return true;
  uiAlert('The Excel engine is still loading. Try again in a moment.'); return false;
}
function twExcelDownload(sheets, fileBase) {
  if (typeof canExportData === 'function' && !canExportData()) { uiAlert('Export access restricted. Contact Master Admin.'); return; }
  if (!twExcelReady()) return;
  var wb = XLSX.utils.book_new(), used = {};
  sheets.forEach(function (s) {
    var ws = s.ws || XLSX.utils.aoa_to_sheet(s.rows || [[]]);
    var name = String(s.name || 'Sheet').replace(/[\\\/\?\*\[\]:]/g, ' ').slice(0, 28) || 'Sheet', n = name, k = 2;
    while (used[n.toLowerCase()]) n = name.slice(0, 25) + ' ' + (k++);
    used[n.toLowerCase()] = 1;
    if (!s.ws && s.rows && s.rows[0]) ws['!cols'] = s.rows[0].map(function (_, ci) { var mx = 8; s.rows.slice(0, 200).forEach(function (r) { var v = r && r[ci]; if (v != null) mx = Math.max(mx, Math.min(60, String(v).length + 2)); }); return { wch: mx }; });
    XLSX.utils.book_append_sheet(wb, ws, n);
  });
  XLSX.writeFile(wb, (fileBase || 'TugWatch_Export').replace(/[^\w\-]+/g, '_') + '.xlsx');
  try { audit('Excel exported: ' + fileBase, 'var(--ok)'); } catch (e) {}
}
window.twExcelDownload = twExcelDownload;
/* Turn any list of records into rows: every field becomes a column; files become "[file]" */
function twRecordsToRows(arr) {
  var list = (Array.isArray(arr) ? arr : (arr && typeof arr === 'object' ? Object.keys(arr).map(function (k) { var v = arr[k]; return (v && typeof v === 'object' && !Array.isArray(v)) ? Object.assign({ key: k }, v) : { key: k, value: v }; }) : [])).filter(function (x) { return x && typeof x === 'object'; });
  var cols = [], skip = { password: 1, pass: 1 };
  list.forEach(function (r) { Object.keys(r).forEach(function (k) { if (!skip[k] && cols.indexOf(k) < 0) cols.push(k); }); });
  var vesselish = { vessel: 1, vesselId: 1 };
  var cell = function (k, v) {
    if (v === null || v === undefined) return '';
    if (vesselish[k] && typeof vname === 'function') return vname(v);
    if (typeof v === 'string') { if (/^data:|^https:\/\/firebasestorage/.test(v)) return '[file]'; return v.length > 32000 ? v.slice(0, 32000) : v; }
    if (typeof v === 'object') { var s = JSON.stringify(v, function (kk, vv) { return typeof vv === 'string' && /^data:/.test(vv) ? '[file]' : vv; }); return s.length > 32000 ? s.slice(0, 32000) : s; }
    return v;
  };
  return [cols].concat(list.map(function (r) { return cols.map(function (k) { return cell(k, r[k]); }); }));
}
var TW_PAGE_COLLECTIONS = { vessels: ['vessels'], certificates: ['certs'], crew: ['crew'], 'ex-crew': ['exCrew'], maintenance: ['maint'], deficiency: ['defs'], voyage: ['voyages'],
  bunker: ['bunkerReceipts'], fuel: ['hsd'], 'hsd-balance': ['hsd'], spares: ['spares'], 'mat-request': ['requests'], 'mat-provided': ['materials'], vendors: ['vendors'], 'vendor-banks': ['vendors'],
  quotations: ['quotations'], 'po-module': ['purchaseOrders', 'vesselPOs'], invoices: ['invoices'], 'payment-advices': ['paymentAdvices'], 'bank-statements': ['bankStatements'],
  expenses: ['expenses'], 'staff-expenses': ['expenses'], 'port-dues': ['portDues'], vehicles: ['vehicles'], 'office-staff': ['officeStaff', 'prevOfficeStaff'], 'contacts-dir': ['contactsDir'],
  dor: ['dorEntries'], orb: ['orbEntries'], vtms: ['vtmsLog', 'vtmsDirectory'], checklist: ['checklistRecords'], drills: ['drillRecords'], incidents: ['incidents'], drydock: ['drydocks'],
  'equip-register': ['equipMoves', 'equipChanges'], 'part-specs': ['partSpecs'], workorders: ['workOrders'], hiring: ['hireRequests'], contracts: ['crewContracts'], nok: ['crewNOK'],
  leave: ['leaveRecords', 'leaveBalance'], salary: ['salaries'], 'signin-register': ['signOnLog', 'crewMovements'], tasklist: ['taskList'], visit: ['visits'], 'doc-cycles': ['docCycles'],
  vault: ['vaultDocs'], 'doc-submissions': ['docSubmissions'], letters: ['letterFormats'], companies: ['companies'], users: ['accounts'], godpanel: ['accounts'], activity: ['activityLog'], actlog: ['log'],
  compliance: ['complianceUploads', 'complianceReminders', 'plasticLog', 'classDieselReports'], tides: ['tides', 'tideLocs'], 'running-hours': ['runningHoursConfig'], trash: ['recentDeletions'], alerts: ['certs'], 'ins-calendar': ['certs'],
  'crew-list-print': ['crewLists'] };
function twExportCurrentPage() {
  var pg = document.querySelector('.page.on'); if (!pg) return;
  var id = pg.id.replace(/^p-/, ''), title = (typeof PAGE_TITLES !== 'undefined' && PAGE_TITLES[id]) || id;
  if (id === 'crew-list-print') { twCLExcel(); return; }
  var sheets = [];
  (TW_PAGE_COLLECTIONS[id] || []).forEach(function (col) { if (DB[col] && (Array.isArray(DB[col]) ? DB[col].length : Object.keys(DB[col]).length)) sheets.push({ name: col, rows: twRecordsToRows(DB[col]) }); });
  if (window.XLSX) pg.querySelectorAll('table').forEach(function (t, i) { if (t.offsetParent && t.rows.length > 1) sheets.push({ name: 'On screen ' + (i + 1), ws: XLSX.utils.table_to_sheet(t, { raw: true }) }); });
  if (!sheets.length) { uiAlert('There is nothing to export on this page yet.'); return; }
  twExcelDownload(sheets, 'TugWatch_' + title + '_' + today());
}
window.twExportCurrentPage = twExportCurrentPage;
function twExportWholeDatabase() {
  if (CU && CU.role === 'staff') { uiAlert('Only Master / Fleet Admin can export the whole database.'); return; }
  var sheets = [];
  Object.keys(DB).sort().forEach(function (col) {
    if (col === 'backups') return;
    var v = DB[col];
    if (Array.isArray(v) && v.length) sheets.push({ name: col, rows: twRecordsToRows(v) });
    else if (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length) sheets.push({ name: col, rows: twRecordsToRows(v) });
  });
  twExcelDownload(sheets, 'TugWatch_All_Data_' + today());
}
window.twExportWholeDatabase = twExportWholeDatabase;

/* ───────────────────────── 7. WIRING ───────────────────────── */
(function () {
  if (typeof PAGE_TITLES !== 'undefined') { PAGE_TITLES['crew-list-print'] = 'Crew List — Print'; PAGE_TITLES['ticker-settings'] = 'Live Ticker Settings'; }
  PAGE_HOOKS['crew-list-print'] = 'renderCrewListPrintPage';
  PAGE_HOOKS['ticker-settings'] = 'renderTickerSettingsPage';
  if (typeof ALWAYS_VISIBLE_PAGES !== 'undefined' && ALWAYS_VISIBLE_PAGES.indexOf('crew-list-print') < 0) ALWAYS_VISIBLE_PAGES.push('crew-list-print');
  if (typeof TW_SECTION_LABELS !== 'undefined') { TW_SECTION_LABELS.signatures = 'Signatures'; TW_SECTION_LABELS.crewLists = 'Crew_Lists'; }
  document.addEventListener('DOMContentLoaded', function () {
    var dash = document.getElementById('p-dashboard');
    if (dash && dash.parentNode) {
      ['crew-list-print', 'ticker-settings'].forEach(function (id) { if (!document.getElementById('p-' + id)) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-' + id; dash.parentNode.appendChild(d); } });
    }
    var crewNav = document.querySelector('.nav-item[data-page="crew"]');
    if (crewNav && !document.querySelector('.nav-item[data-page="crew-list-print"]')) {
      var n1 = document.createElement('div'); n1.className = 'nav-item'; n1.setAttribute('data-page', 'crew-list-print');
      n1.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="9" rx="2"/><path d="M6 14h12v7H6z"/></svg>Crew List (Print)';
      crewNav.parentNode.insertBefore(n1, crewNav.nextSibling);
    }
    var lhNav = document.querySelector('.nav-item[data-page="letterhead-vault"]');
    if (lhNav && !document.querySelector('.nav-item[data-page="ticker-settings"]')) {
      var n2 = document.createElement('div'); n2.className = 'nav-item admin-only'; n2.setAttribute('data-page', 'ticker-settings');
      n2.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="7" width="20" height="10" rx="2"/><path d="M6 12h4M13 12h5"/></svg>Ticker Settings';
      lhNav.parentNode.insertBefore(n2, lhNav.nextSibling);
      var n3 = document.createElement('div'); n3.className = 'nav-item admin-only'; n3.setAttribute('onclick', 'twOpenSignatures()');
      n3.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 17c3-4 5 2 7-2s3-6 5-3 2 4 6 1"/><path d="M3 21h18"/></svg>Signatures & Stamps';
      lhNav.parentNode.insertBefore(n3, n2.nextSibling);
    }
    // ticker "Edit" button → settings page for admins
    var eb = document.querySelector('#fleet-live-ticker-bar .ticker-edit-btn');
    if (eb) eb.setAttribute('onclick', "if(CU&&(CU.role==='master'||CU.role==='admin')){go('ticker-settings')}else{openTickerConfigModal(event)}");
    // Excel button in the top bar: exports whatever page is open
    var ta = document.getElementById('topbar-actions');
    if (ta && !document.getElementById('tw-excel-btn')) {
      var b = document.createElement('button'); b.id = 'tw-excel-btn'; b.className = 'btn btn-ghost btn-sm'; b.title = 'Export this page to Excel (Ctrl+E)';
      b.style.cssText = 'font-size:11px;font-weight:700;color:#107c41;border:1px solid rgba(16,124,65,.35);background:rgba(16,124,65,.06);display:flex;align-items:center;gap:4px;padding:4px 8px;border-radius:8px';
      b.innerHTML = '<span style="font-size:13px">📊</span> <span class="hide-mobile">Excel</span>'; b.onclick = twExportCurrentPage;
      ta.insertBefore(b, ta.children[1] || null);
    }
    // whole-database Excel on the Backup page
    var card = document.getElementById('tw-backup-health');
    if (card && !document.getElementById('tw-excel-all')) {
      var btnRow = card.parentNode.parentNode.querySelector('div[style*="display:flex;gap:8px;flex-wrap:wrap"]');
      if (btnRow) { var x = document.createElement('button'); x.id = 'tw-excel-all'; x.className = 'btn btn-outline btn-sm'; x.textContent = '📊 All data → Excel'; x.onclick = twExportWholeDatabase; btnRow.appendChild(x); }
    }
    twApplyTickerVisibility();
  });
  document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === 'e' || e.key === 'E') && CU) { e.preventDefault(); twExportCurrentPage(); } });
})();
