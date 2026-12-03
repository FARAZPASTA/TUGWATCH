/* ══════════════════════════════════════════════════════════════════════
   v9.2 — PRINT FORMATS ON LETTERHEAD + RATION MODULE
   • Every print first asks: company (letterhead) · whose signature · which stamp ·
     vessel + Official No. (auto) · date · any other blanks in the format.
   • Then the finished page opens in an editor where EVERYTHING can be changed,
     then Print / Save as PDF. No paper needed.
   • Vessel Official No. is remembered per vessel and filled in everywhere.
   • Signatures, Stamps and full-page Letterheads are saved for reuse.
   • Ration: crew ration orders to vendors, what was sent to which vessel, records & totals.
══════════════════════════════════════════════════════════════════════ */

/* ───────────── helpers ───────────── */
function twEsc(s) { return esc(s == null ? '' : s); }
function twLongDate(d) { try { var x = new Date(d || today()); return ('0' + x.getDate()).slice(-2) + ' ' + x.toLocaleString('en-GB', { month: 'long' }) + ' ' + x.getFullYear(); } catch (e) { return d; } }
function twNumDate(d) { try { var x = new Date(d || today()); return ('0' + x.getDate()).slice(-2) + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + x.getFullYear(); } catch (e) { return d; } }
function twVessel(id) { return (DB.vessels || []).filter(function (v) { return v && (v.id === id || v.name === id); })[0] || null; }
function twOfficialNo(v) { return v ? (v.officialNo || v.regNum || '') : ''; }
function twStamps() { return Array.isArray(DB.stamps) ? DB.stamps.filter(Boolean) : []; }
function twStampOptions(sel, companyId) {
  var o = '<option value="">— No stamp —</option>';
  (DB.companies || []).forEach(function (c) { if (c.stampImage || c.stamp) o += '<option value="co:' + twEsc(c.id) + '"' + (sel === 'co:' + c.id ? ' selected' : '') + '>' + twEsc(c.name) + ' — company stamp</option>'; });
  twStamps().forEach(function (s) { o += '<option value="' + s.id + '"' + (s.id === sel ? ' selected' : '') + '>' + twEsc(s.name) + '</option>'; });
  return o;
}
function twStampImg(id) {
  if (!id) return '';
  if (id.indexOf('co:') === 0) { var c = twFindCompany(id.slice(3)); return c ? String(c.stampImage || c.stamp || '').split('#')[0] : ''; }
  var s = twStamps().filter(function (x) { return x.id === id; })[0]; return s ? s.img : '';
}
function twDefaultStampFor(companyId) {
  var own = twStamps().filter(function (s) { return s.companyId === companyId; })[0];
  if (own) return own.id;
  var c = twFindCompany(companyId); return c && (c.stampImage || c.stamp) ? 'co:' + c.id : '';
}
function twVesselOptions(sel) {
  return '<option value="">— Select vessel —</option>' + (DB.vessels || []).map(function (v) { return '<option value="' + twEsc(v.id) + '"' + (v.id === sel ? ' selected' : '') + '>' + twEsc(v.name) + (twOfficialNo(v) ? ' (' + twEsc(twOfficialNo(v)) + ')' : '') + '</option>'; }).join('');
}
function twRememberOfficialNo(vesselId, offNo) {
  var v = twVessel(vesselId); offNo = String(offNo || '').trim();
  if (!v || !offNo || v.officialNo === offNo) return;
  v.officialNo = offNo; saveDB(); audit('Official No. saved for ' + v.name + ': ' + offNo, 'var(--ok)');
}

/* ───────────── built-in formats (your samples) ───────────── */
var TW_BUILTIN_FORMATS = [
  { id: 'tw-fmt-undertaking-sailing', title: 'Undertaking for Sailing (GMB)', cat: 'GMB', subcat: 'Port Clearance',
    vars: ['TO_OFFICER', 'TO_ORG', 'TO_PLACE', 'FROM_PORT', 'TO_PORT'],
    defaults: { TO_OFFICER: 'The Chief Nautical Officer', TO_ORG: 'Gujarat Maritime Board', TO_PLACE: 'Porbandar' },
    html: '<p style="text-align:right">Date: {{DATE}}</p><p><br></p>'
      + '<p>To,<br>{{TO_OFFICER}},<br>{{TO_ORG}}<br>{{TO_PLACE}}.</p><p>Dear Sir,</p>'
      + '<p style="text-align:center">Sub: Undertaking for sailing from port of {{FROM_PORT}} to {{TO_PORT}}</p>'
      + '<p style="text-align:justify"><b>I {{SIGNATORY_NAME}} authorized representative of M/s. {{COMPANY}} hereby pledge and undertaking that {{VESSEL_NAME}} Reg. No. {{OFFICIAL_NO}} will sail out from port of {{FROM_PORT}} to {{TO_PORT}} Port and will comply with all of relevant rules and regulations as laid by DG Shipping including compliance of MS Notice 03 of 2008 and or 08 of 2013 A’s May be applicable. I have checked all LSA/FFA/Navigational Equipment/Hull and Machinery, Manning compliance and found to be seaworthy and fit for above mentioned voyage.</b></p>'
      + '<p><b>We undertaking that all information provided are true.</b></p>'
      + '<p><b>Statutory permission from all other authorities will be taken as applicable under various rules and regulations.</b></p>'
      + '<p><b>Yours faithfully,</b></p>{{SIGNATURE_BLOCK}}' }
];
function twEnsureBuiltinFormats() {
  DB.letterFormats = Array.isArray(DB.letterFormats) ? DB.letterFormats : [];
  TW_BUILTIN_FORMATS.forEach(function (f) {
    if (!DB.letterFormats.some(function (l) { return l && l.id === f.id; })) {
      DB.letterFormats.push({ id: f.id, title: f.title, cat: f.cat, subcat: f.subcat, vars: f.vars, content: f.html.replace(/<br>/g, '\n').replace(/<\/p>/g, '\n\n').replace(/<[^>]+>/g, ''), html: f.html, _builtin: true, _by: 'System', _ts: today() });
    }
  });
}

/* ───────────── 1. PREPARE (ask before printing) ───────────── */
var TW_AUTO_VARS = ['COMPANY', 'SIGNATORY_NAME', 'SIGNATORY_DESIG', 'VESSEL_NAME', 'VESSEL', 'OFFICIAL_NO', 'DATE', 'DATE_NUM', 'SIGNATURE_BLOCK', 'CREW_TABLE', 'CREW_COUNT'];
function twTemplateVars(html) {
  var out = [], re = /\{\{\s*([A-Z0-9_]+)\s*\}\}/g, m;
  while ((m = re.exec(html))) if (out.indexOf(m[1]) < 0 && TW_AUTO_VARS.indexOf(m[1]) < 0) out.push(m[1]);
  return out;
}
/* opts: { title, html (template with {{VARS}}), values:{}, labels:{}, vesselId, onBuild(values) -> extra vars } */
function twPrepareDocument(opts) {
  var last = (function () { try { return JSON.parse(localStorage.getItem('tw_print_last') || '{}'); } catch (e) { return {}; } })();
  var coId = opts.companyId || last.companyId || ((typeof getActiveOrFirstCompany === 'function' && getActiveOrFirstCompany()) || {}).id || '';
  var vid = opts.vesselId || last.vesselId || '';
  var v = twVessel(vid);
  var vars = twTemplateVars(opts.html || '');
  var values = Object.assign({}, opts.defaults || {}, opts.values || {});
  var old = document.getElementById('tw-prep'); if (old) old.remove();
  var m = document.createElement('div'); m.className = 'overlay on'; m.id = 'tw-prep'; m.style.zIndex = '135000';
  m.innerHTML = '<div class="modal" style="max-width:640px;max-height:94vh;overflow:auto">'
    + '<div class="modal-hdr"><div class="modal-title">🖨️ Prepare: ' + twEsc(opts.title || 'Document') + '</div><button class="modal-close" onclick="this.closest(\'.overlay\').remove()">✕</button></div>'
    + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'
    + '<div class="fg"><label class="fl">Company (letterhead)</label><select class="fi" id="tw-p-co" onchange="document.getElementById(\'tw-p-stamp\').innerHTML=twStampOptions(twDefaultStampFor(this.value))">' + twCompanyOptions(coId) + '</select></div>'
    + '<div class="fg"><label class="fl">Whose signature</label><select class="fi" id="tw-p-sig">' + twSignatoryOptions(last.sigId) + '</select></div>'
    + '<div class="fg"><label class="fl">Stamp</label><select class="fi" id="tw-p-stamp">' + twStampOptions(last.stampId || twDefaultStampFor(coId)) + '</select></div>'
    + '<div class="fg"><label class="fl">Date</label><input class="fi" type="date" id="tw-p-date" value="' + (opts.date || today()) + '"/></div>'
    + '<div class="fg"><label class="fl">Vessel</label><select class="fi" id="tw-p-vessel" onchange="var v=twVessel(this.value);document.getElementById(\'tw-p-vname\').value=v?v.name:\'\';document.getElementById(\'tw-p-offno\').value=twOfficialNo(v)">' + twVesselOptions(vid) + '</select></div>'
    + '<div class="fg"><label class="fl">Vessel name as printed</label><input class="fi" id="tw-p-vname" value="' + twEsc(values.VESSEL_NAME || (v ? v.name : '')) + '" placeholder="M.T. RAZVI - V"/></div>'
    + '<div class="fg" style="grid-column:1/-1"><label class="fl">Official No. <span style="font-weight:400;color:var(--t3)">(saved with the vessel and filled in automatically next time)</span></label><input class="fi" id="tw-p-offno" value="' + twEsc(values.OFFICIAL_NO || twOfficialNo(v)) + '" placeholder="B.P.NO. 1557"/></div>'
    + vars.map(function (k) { return '<div class="fg"><label class="fl">' + twEsc((opts.labels && opts.labels[k]) || k.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, function (c) { return c.toUpperCase(); })) + '</label><input class="fi tw-p-var" data-k="' + k + '" value="' + twEsc(values[k] || '') + '"/></div>'; }).join('')
    + '</div>'
    + (twCanSign() ? '<div style="font-size:11px;color:var(--t3);margin:6px 0">No signature or stamp in the list? <a href="#" onclick="twOpenSignatures();return false">Add signatures, stamps &amp; letterheads</a></div>' : '')
    + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:10px"><button class="btn btn-ghost" onclick="this.closest(\'.overlay\').remove()">Cancel</button><button class="btn btn-primary" id="tw-p-go">Create document →</button></div></div>';
  document.body.appendChild(m);
  document.getElementById('tw-p-go').onclick = function () {
    var r = {
      sigLabel: opts.sigLabel,
      companyId: val('tw-p-co'), sigId: val('tw-p-sig'), stampId: val('tw-p-stamp'), date: val('tw-p-date') || today(),
      vesselId: val('tw-p-vessel'), vesselName: (val('tw-p-vname') || '').trim(), officialNo: (val('tw-p-offno') || '').trim(), vars: {}
    };
    m.querySelectorAll('.tw-p-var').forEach(function (i) { r.vars[i.getAttribute('data-k')] = i.value; });
    if (r.vesselId && r.officialNo) twRememberOfficialNo(r.vesselId, r.officialNo);
    try { localStorage.setItem('tw_print_last', JSON.stringify({ companyId: r.companyId, sigId: r.sigId, stampId: r.stampId, vesselId: r.vesselId })); } catch (e) {}
    m.remove();
    twBuildAndEdit(opts, r);
  };
}
window.twPrepareDocument = twPrepareDocument;

function twSignatureBlockHtml(r) {
  var co = twFindCompany(r.companyId), s = twSignatures().filter(function (x) { return x.id === r.sigId; })[0];
  var st = twStampImg(r.stampId);
  return '<div class="tw-sigblock" style="position:relative;margin-top:14px;min-height:120px;width:340px">'
    + '<div style="font-weight:700">For, ' + twEsc(co ? co.name : '') + '</div>'
    + (s && twCanSign() ? '<img src="' + s.img + '" style="height:58px;max-width:200px;object-fit:contain;display:block;margin:2px 0 -4px"/>' : '<div style="height:52px"></div>')
    + '<div style="font-weight:700">' + twEsc(r.sigLabel || 'Auth Signatory') + '</div>'
    + (st ? '<img src="' + st + '" style="position:absolute;left:150px;top:-8px;height:118px;max-width:150px;object-fit:contain;opacity:.95"/>' : '')
    + '</div>';
}
function twBuildAndEdit(opts, r) {
  var co = twFindCompany(r.companyId), s = twSignatures().filter(function (x) { return x.id === r.sigId; })[0];
  var map = Object.assign({}, r.vars, {
    COMPANY: co ? co.name : '', SIGNATORY_NAME: s ? s.name : '', SIGNATORY_DESIG: s ? (s.desig || '') : '',
    VESSEL_NAME: r.vesselName, VESSEL: r.vesselName, OFFICIAL_NO: r.officialNo, DATE: twLongDate(r.date), DATE_NUM: twNumDate(r.date),
    SIGNATURE_BLOCK: twSignatureBlockHtml(r)
  });
  if (opts.onBuild) Object.assign(map, opts.onBuild(r, map) || {});
  var html = String(opts.html || '').replace(/\{\{\s*([A-Z0-9_]+)\s*\}\}/g, function (all, k) {
    if (!(k in map)) return all;
    return (k === 'SIGNATURE_BLOCK' || k === 'CREW_TABLE') ? map[k] : twEsc(map[k]);
  });
  if (html.indexOf('tw-sigblock') < 0 && opts.addSignature !== false) html += map.SIGNATURE_BLOCK;
  twDocEditor({ title: opts.title, html: html, companyId: r.companyId, font: opts.font });
  try { audit('Prepared "' + (opts.title || 'document') + '" on ' + (co ? co.name : '') + ' letterhead' + (r.vesselName ? ' for ' + r.vesselName : ''), 'var(--ok)'); } catch (e) {}
}

/* ───────────── 2. EDITOR (everything editable) ───────────── */
function twLetterheadFor(companyId) {
  var co = twFindCompany(companyId) || {};
  return { page: co.letterheadPage ? String(co.letterheadPage).split('#')[0] : '', top: +co.lhTopMm || 40, bottom: +co.lhBottomMm || 32, side: +co.lhSideMm || 24, co: co };
}
function twDocEditor(o) {
  var lh = twLetterheadFor(o.companyId);
  var old = document.getElementById('tw-ed'); if (old) old.remove();
  var m = document.createElement('div'); m.className = 'overlay on'; m.id = 'tw-ed'; m.style.zIndex = '136000';
  var tb = function (cmd, label, title, arg) { return '<button class="btn btn-ghost btn-sm" title="' + title + '" onmousedown="event.preventDefault();document.execCommand(\'' + cmd + '\',false,' + (arg ? '\'' + arg + '\'' : 'null') + ')">' + label + '</button>'; };
  var headerFallback = !lh.page && typeof generateCompanyLetterheadHeader === 'function' && lh.co.id ? generateCompanyLetterheadHeader(lh.co) : '';
  var footerFallback = !lh.page && typeof generateCompanyLetterheadFooter === 'function' && lh.co.id ? generateCompanyLetterheadFooter(lh.co) : '';
  m.innerHTML = '<div class="modal" style="max-width:min(980px,98vw);width:98vw;height:96vh;display:flex;flex-direction:column;padding:10px">'
    + '<div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;margin-bottom:8px;border-bottom:1px solid var(--b1);padding-bottom:8px">'
    + '<strong style="margin-right:8px">✏️ ' + twEsc(o.title || 'Document') + '</strong>'
    + tb('bold', '<b>B</b>', 'Bold') + tb('italic', '<i>I</i>', 'Italic') + tb('underline', '<u>U</u>', 'Underline')
    + tb('justifyLeft', '⬅', 'Align left') + tb('justifyCenter', '↔', 'Centre') + tb('justifyRight', '➡', 'Align right') + tb('justifyFull', '☰', 'Justify')
    + '<select class="fi" style="width:auto;font-size:11px;padding:3px" onchange="document.execCommand(\'fontSize\',false,this.value);this.selectedIndex=0"><option>Size</option><option value="2">Small</option><option value="3">Normal</option><option value="4">Large</option><option value="5">Larger</option></select>'
    + tb('insertUnorderedList', '•', 'Bullets') + tb('undo', '↶', 'Undo') + tb('redo', '↷', 'Redo')
    + '<span style="flex:1"></span><span style="font-size:11px;color:var(--t3)">Click anywhere on the page to edit · drag-select to format</span>'
    + '<button class="btn btn-ghost btn-sm" onclick="document.getElementById(\'tw-ed\').remove()">Close</button>'
    + '<button class="btn btn-outline btn-sm" onclick="twEdSaveDraft()">💾 Save copy</button>'
    + '<button class="btn btn-primary btn-sm" onclick="twEdPrint()">🖨️ Print / Save PDF</button></div>'
    + '<div style="flex:1;overflow:auto;background:#525659;padding:18px;border-radius:6px">'
    + '<div id="tw-ed-page" style="width:210mm;min-height:297mm;margin:0 auto;background:#fff' + (lh.page ? ' url(' + lh.page + ') top center/210mm 297mm no-repeat' : '') + ';box-shadow:0 4px 18px rgba(0,0,0,.45);position:relative;color:#111;font-family:' + (o.font || 'Calibri,Carlito,Arial,sans-serif') + ';font-size:12pt;line-height:1.45">'
    + (headerFallback ? '<div style="padding:10mm ' + lh.side + 'mm 0">' + headerFallback + '</div>' : '')
    + '<div id="tw-ed-body" contenteditable="true" spellcheck="true" style="outline:none;padding:' + (lh.page ? lh.top : 8) + 'mm ' + lh.side + 'mm ' + (lh.page ? lh.bottom : 10) + 'mm">' + o.html + '</div>'
    + (footerFallback ? '<div style="padding:0 ' + lh.side + 'mm 10mm">' + footerFallback + '</div>' : '')
    + '</div></div></div>';
  document.body.appendChild(m);
  window.__twEd = { title: o.title, companyId: o.companyId, font: o.font, headerFallback: headerFallback, footerFallback: footerFallback, lh: lh };
}
window.twDocEditor = twDocEditor;
function twEdPrint() {
  var st = window.__twEd || {}, lh = st.lh || {}, body = document.getElementById('tw-ed-body').innerHTML;
  var font = st.font || 'Calibri,Carlito,Arial,sans-serif';
  var doc;
  if (lh.page) {
    // full-page letterhead on EVERY page: fixed background + header/footer spacers that repeat
    doc = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + twEsc(st.title || 'Document') + '</title><style>'
      + '@page{size:A4;margin:0}html,body{margin:0;padding:0}body{font-family:' + font + ';font-size:12pt;line-height:1.45;color:#111;-webkit-print-color-adjust:exact;print-color-adjust:exact}'
      + '.lh{position:fixed;top:0;left:0;width:210mm;height:297mm;z-index:-1}table.frame{width:100%;border-collapse:collapse}table.frame>thead td{height:' + lh.top + 'mm}table.frame>tfoot td{height:' + lh.bottom + 'mm}'
      + '.content{padding:0 ' + lh.side + 'mm}.content table{border-collapse:collapse}.content tr{page-break-inside:avoid}p{margin:0 0 .7em}</style></head><body>'
      + '<img class="lh" src="' + lh.page + '"/><table class="frame"><thead><tr><td></td></tr></thead><tfoot><tr><td></td></tr></tfoot><tbody><tr><td><div class="content">' + body + '</div></td></tr></tbody></table></body></html>';
    twPrintRaw(doc);
  } else {
    twPrintHtml((st.headerFallback || '') + '<div style="font-family:' + font + ';font-size:12pt;line-height:1.45">' + body + '</div>' + (st.footerFallback || ''), st.title);
  }
}
window.twEdPrint = twEdPrint;
function twPrintRaw(doc) {
  var f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(f); var w = f.contentWindow; w.document.open(); w.document.write(doc); w.document.close();
  var go2 = function () { try { w.focus(); w.print(); } catch (e) {} setTimeout(function () { f.remove(); }, 60000); };
  var imgs = w.document.images, left = imgs.length;
  if (!left) setTimeout(go2, 150); else { var done = function () { if (--left <= 0) setTimeout(go2, 120); }; for (var i = 0; i < imgs.length; i++) { if (imgs[i].complete) done(); else { imgs[i].onload = done; imgs[i].onerror = done; } } }
}
window.twPrintRaw = twPrintRaw;
function twEdSaveDraft() {
  var st = window.__twEd || {};
  DB.printedDocs = Array.isArray(DB.printedDocs) ? DB.printedDocs : [];
  DB.printedDocs.unshift(meta({ id: uid(), title: st.title || 'Document', companyId: st.companyId, html: document.getElementById('tw-ed-body').innerHTML, date: today() }));
  if (DB.printedDocs.length > 300) DB.printedDocs.length = 300;
  saveDB(); toast('Copy saved ✓ (Letter Formats → 🗂 Saved documents)', 'var(--ok)');
}
window.twEdSaveDraft = twEdSaveDraft;
function twOpenSavedDocs() {
  var list = Array.isArray(DB.printedDocs) ? DB.printedDocs.filter(Boolean) : [];
  var old = document.getElementById('tw-saved-docs'); if (old) old.remove();
  var m = document.createElement('div'); m.className = 'overlay on'; m.id = 'tw-saved-docs'; m.style.zIndex = '134000';
  m.innerHTML = '<div class="modal" style="max-width:620px;max-height:90vh;overflow:auto"><div class="modal-hdr"><div class="modal-title">🗂 Saved documents</div><button class="modal-close" onclick="this.closest(\'.overlay\').remove()">✕</button></div>'
    + (list.length ? list.map(function (d) { return '<div style="display:flex;gap:8px;align-items:center;padding:8px;border-bottom:1px solid var(--b1)"><div style="flex:1"><strong>' + twEsc(d.title) + '</strong><div style="font-size:11px;color:var(--t3)">' + twEsc(fmtDate(d.date)) + ' · ' + twEsc(d._by || '') + '</div></div><button class="btn btn-outline btn-sm" onclick="twReopenDoc(\'' + d.id + '\')">Open</button></div>'; }).join('') : '<div class="empty">Nothing saved yet. Use “💾 Save copy” in the editor.</div>') + '</div>';
  document.body.appendChild(m);
}
window.twOpenSavedDocs = twOpenSavedDocs;
function twReopenDoc(id) { var d = (DB.printedDocs || []).filter(function (x) { return x && x.id === id; })[0]; if (!d) return; var o = document.getElementById('tw-saved-docs'); if (o) o.remove(); twDocEditor({ title: d.title, html: d.html, companyId: d.companyId }); }
window.twReopenDoc = twReopenDoc;

/* ───────────── 3. LETTER FORMATS → Prepare → Editor ───────────── */
function twFormatHtml(lf) {
  if (lf.html) return lf.html;
  // plain-text formats: keep line breaks; old {{VESSEL_NAME}} style variables keep working
  return '<p style="text-align:right">Date: {{DATE}}</p>' + twEsc(lf.content || '').replace(/\\n/g, '\n').split(/\n{2,}/).map(function (p) { return '<p>' + p.replace(/\n/g, '<br>') + '</p>'; }).join('') + '{{SIGNATURE_BLOCK}}';
}
function twPrintFormat(id, typedValues) {
  var lf = (DB.letterFormats || []).filter(function (l) { return l && l.id === id; })[0];
  if (!lf) return;
  var builtin = TW_BUILTIN_FORMATS.filter(function (f) { return f.id === id; })[0];
  twPrepareDocument({ title: lf.title, html: twFormatHtml(lf), defaults: builtin ? builtin.defaults : {}, values: typedValues || {} });
}
window.twPrintFormat = twPrintFormat;
/* "Print" inside the Use-Template window */
function printLetterContent() {
  var vals = {}, id = null;
  document.querySelectorAll('.mlv-var-input').forEach(function (i) { id = id || i.getAttribute('data-letter-id'); if (i.value) vals[i.getAttribute('data-var')] = i.value; });
  if (!id) { var t = (document.getElementById('mlv-title') || {}).textContent; var lf = (DB.letterFormats || []).filter(function (l) { return l && l.title === t; })[0]; id = lf && lf.id; }
  if (id) { try { closeModal('m-letter-view'); } catch (e) { var lv = document.getElementById('m-letter-view'); if (lv) lv.classList.remove('on'); } twPrintFormat(id, vals); return; }
  var preview = document.getElementById('mlv-preview');
  twPrepareDocument({ title: 'Letter', html: '<p style="text-align:right">Date: {{DATE}}</p><p>' + twEsc(preview ? preview.innerText : '').replace(/\n/g, '<br>') + '</p>{{SIGNATURE_BLOCK}}' });
}
window.printLetterContent = printLetterContent;
/* add "🖨️ Print" to every format card + "Saved documents" button */
(function () {
  var orig = window.renderLetters;
  if (typeof orig !== 'function') return;
  window.renderLetters = function () {
    twEnsureBuiltinFormats();
    orig.apply(this, arguments);
    var grid = document.getElementById('letters-grid'); if (!grid) return;
    grid.querySelectorAll('[data-use-letter]').forEach(function (b) {
      if (b.parentNode.querySelector('.tw-print-fmt')) return;
      var p = document.createElement('button'); p.className = 'btn btn-outline btn-sm tw-print-fmt'; p.innerHTML = '🖨️ Print';
      p.title = 'Print on company letterhead with signature & stamp';
      var id = b.getAttribute('data-use-letter'); p.onclick = function (e) { e.stopPropagation(); twPrintFormat(id); };
      b.parentNode.insertBefore(p, b.nextSibling);
    });
    var hdr = document.querySelector('#p-letters .page-hdr');
    if (hdr && !document.getElementById('tw-saved-docs-btn')) {
      var s = document.createElement('button'); s.id = 'tw-saved-docs-btn'; s.className = 'btn btn-outline btn-sm'; s.textContent = '🗂 Saved documents'; s.onclick = twOpenSavedDocs;
      hdr.appendChild(s);
    }
  };
  renderLetters = window.renderLetters;
})();

/* ───────────── 4. CREW LIST in your format ───────────── */
function twCrewTableHtml(rows) {
  var td = 'border:1px solid #000;padding:2px 6px;vertical-align:top';
  return '<table style="width:100%;border-collapse:collapse;font-family:\'Times New Roman\',Times,serif;font-size:13.5pt;font-weight:700;margin:14px 0 28px">'
    + '<tr><th style="' + td + ';width:12%;text-align:left;font-size:14.5pt">Sr.No.</th><th style="' + td + ';width:45%;font-size:14.5pt">NAME</th><th style="' + td + ';font-size:14.5pt">RANK</th></tr>'
    + rows.map(function (r, i) { return '<tr><td style="' + td + '">' + ('0' + (i + 1)).slice(-2) + '.</td><td style="' + td + '">' + twEsc(String(r.name || '').toUpperCase()) + '</td><td style="' + td + '">' + twEsc(String(r.rank || '').toUpperCase()) + '</td></tr>'; }).join('')
    + '</table>';
}
var TW_CREWLIST_FORMAT = '<p style="text-align:right;font-family:\'Times New Roman\',Times,serif;font-weight:700;font-size:11pt">Date : {{DATE_NUM}}</p><p><br></p><p><br></p><p><br></p>'
  + '<p style="text-align:center;font-family:\'Times New Roman\',Times,serif;font-weight:700;font-size:14.5pt;text-decoration:underline;margin:0">CREW LIST {{VESSEL_TYPE}} {{VESSEL_NAME}}</p>'
  + '<p style="text-align:center;font-family:\'Times New Roman\',Times,serif;font-weight:700;font-size:14.5pt;text-decoration:underline">OFFICIAL NO. {{OFFICIAL_NO}}.</p>'
  + '{{CREW_TABLE}}<div style="font-family:\'Times New Roman\',Times,serif;font-size:11pt">{{SIGNATURE_BLOCK}}</div>';
/* the Crew List page's "Print / PDF" now uses your format → Prepare → editable page */
function twCLPrint() {
  var st = twCLState();
  var rows = st.rows.filter(function (r) { return (r.name || '').trim(); });
  if (!rows.length) { uiAlert('Add at least one crew member.'); return; }
  twPrepareDocument({
    title: 'Crew List — ' + (st.vesselName || ''), html: TW_CREWLIST_FORMAT, sigLabel: 'AUTH SIGNATORY', vesselId: st.vesselId, companyId: st.companyId, date: st.date,
    values: { VESSEL_NAME: st.vesselName, OFFICIAL_NO: st.imo, VESSEL_TYPE: st.vesselType || 'TUG' }, labels: { VESSEL_TYPE: 'Vessel type (as printed)' },
    onBuild: function () { return { CREW_TABLE: twCrewTableHtml(rows), CREW_COUNT: String(rows.length) }; }
  });
}
window.twCLPrint = twCLPrint;

/* ───────────── 5. SIGNATURES · STAMPS · LETTERHEADS store ───────────── */
(function () {
  var origOpen = window.twOpenSignatures;
  window.twOpenSignatures = function () {
    origOpen();
    var modal = document.querySelector('#tw-sig-modal .modal'); if (!modal) return;
    modal.querySelector('.modal-title').textContent = '✍️ Signatures · Stamps · Letterheads';
    var extra = document.createElement('div');
    extra.innerHTML = '<div style="border:1px solid var(--b2);border-radius:10px;padding:12px;margin-top:12px"><div style="font-weight:800;font-size:12.5px;margin-bottom:8px">🔵 Stamps</div>'
      + '<div id="tw-stamp-list"></div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px"><div class="fg"><label class="fl">Stamp name</label><input class="fi" id="tw-stamp-name" placeholder="ACE MARINE round stamp"/></div>'
      + '<div class="fg"><label class="fl">Company</label><select class="fi" id="tw-stamp-co">' + twCompanyOptions() + '</select></div></div>'
      + '<input type="file" class="fi" accept="image/*" id="tw-stamp-file"/><div style="font-size:10.5px;color:var(--t3);margin:4px 0">Photo or scan of the stamp on white paper — the background is removed automatically.</div>'
      + '<button class="btn btn-primary btn-sm" style="width:100%" onclick="twStampSave()">Save stamp</button></div>'
      + '<div style="border:1px solid var(--b2);border-radius:10px;padding:12px;margin-top:12px"><div style="font-weight:800;font-size:12.5px;margin-bottom:6px">📄 Full-page letterheads</div>'
      + '<div style="font-size:11px;color:var(--t2);margin-bottom:6px">Upload your letterhead exactly as it looks on paper (PDF or image of the whole A4 page, with logo, GST and address). Text is written in the blank middle area.</div>'
      + '<div id="tw-lh-list"></div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px"><div class="fg"><label class="fl">Company</label><select class="fi" id="tw-lh-co">' + twCompanyOptions() + '</select></div>'
      + '<div class="fg"><label class="fl">Letterhead file (PDF / JPG / PNG)</label><input type="file" class="fi" accept="application/pdf,image/*" id="tw-lh-file"/></div>'
      + '<div class="fg"><label class="fl">Top space (mm) — below the logo</label><input class="fi" type="number" id="tw-lh-top" value="40"/></div>'
      + '<div class="fg"><label class="fl">Bottom space (mm) — above the address</label><input class="fi" type="number" id="tw-lh-bottom" value="32"/></div></div>'
      + '<button class="btn btn-primary btn-sm" style="width:100%" onclick="twLetterheadSave()">Save letterhead</button></div>';
    modal.appendChild(extra);
    twStampRenderList(); twLhRenderList();
  };
  twOpenSignatures = window.twOpenSignatures;
})();
function twStampRenderList() {
  var el = document.getElementById('tw-stamp-list'); if (!el) return;
  var list = twStamps();
  el.innerHTML = list.length ? list.map(function (s) { var c = twFindCompany(s.companyId); return '<div style="display:flex;align-items:center;gap:10px;padding:6px;border:1px solid var(--b1);border-radius:8px;margin-bottom:6px"><img src="' + s.img + '" style="height:54px;width:54px;object-fit:contain;background:#fff"/><div style="flex:1"><strong>' + twEsc(s.name) + '</strong><div style="font-size:11px;color:var(--t3)">' + twEsc(c ? c.name : '') + '</div></div><button class="btn btn-danger btn-sm" onclick="twStampDelete(\'' + s.id + '\')">Remove</button></div>'; }).join('') : '<div style="font-size:12px;color:var(--t3)">No stamps saved yet.</div>';
}
function twStampSave() {
  var name = (val('tw-stamp-name') || '').trim() || 'Stamp', f = (document.getElementById('tw-stamp-file') || {}).files;
  if (!f || !f[0]) { uiAlert('Choose the stamp image.'); return; }
  var rd = new FileReader(); rd.onload = function () { var im = new Image(); im.onload = function () {
    twCleanSignature(im, function (img) {
      if (!img) { uiAlert('Could not read the stamp from this image.'); return; }
      DB.stamps = twStamps(); DB.stamps.push(meta({ id: uid(), name: name, companyId: val('tw-stamp-co'), img: img }));
      saveDB(); audit('Stamp saved: ' + name, 'var(--ok)'); toast('Stamp saved ✓', 'var(--ok)'); twStampRenderList();
    });
  }; im.src = rd.result; }; rd.readAsDataURL(f[0]);
}
function twStampDelete(id) { if (!confirm('Remove this stamp?')) return; DB.stamps = twStamps().filter(function (s) { return s.id !== id; }); saveDB(); twStampRenderList(); }
function twLhRenderList() {
  var el = document.getElementById('tw-lh-list'); if (!el) return;
  var list = (DB.companies || []).filter(function (c) { return c && c.letterheadPage; });
  el.innerHTML = list.length ? list.map(function (c) { return '<div style="display:flex;align-items:center;gap:10px;padding:6px;border:1px solid var(--b1);border-radius:8px;margin-bottom:6px"><img src="' + String(c.letterheadPage).split('#')[0] + '" style="height:70px;width:50px;object-fit:cover;border:1px solid var(--b1)"/><div style="flex:1"><strong>' + twEsc(c.name) + '</strong><div style="font-size:11px;color:var(--t3)">Top ' + (c.lhTopMm || 40) + ' mm · Bottom ' + (c.lhBottomMm || 32) + ' mm</div></div><button class="btn btn-outline btn-sm" onclick="twLhTest(\'' + c.id + '\')">Test page</button><button class="btn btn-danger btn-sm" onclick="twLhDelete(\'' + c.id + '\')">Remove</button></div>'; }).join('') : '<div style="font-size:12px;color:var(--t3)">No full-page letterheads yet (the older header-only letterhead is used until you add one).</div>';
}
function twPdfFirstPageToPng(dataUrl) {
  // The PDF engine's very first start can stall while the app is still caching files: try, and retry once.
  function attempt(ms) {
    return new Promise(function (res, rej) {
      if (typeof pdfjsLib === 'undefined') return rej(new Error('PDF engine not loaded'));
      try { if (!pdfjsLib.GlobalWorkerOptions.workerSrc) pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js'; } catch (e) {}
      var b64 = dataUrl.split(',')[1], bin = atob(b64), u8 = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      var task = pdfjsLib.getDocument({ data: u8 }), done = false;
      var t = setTimeout(function () { if (done) return; done = true; try { task.destroy(); } catch (e) {} rej(new Error('timeout')); }, ms);
      task.promise.then(function (pdf) { return pdf.getPage(1); }).then(function (page) {
        var vp0 = page.getViewport({ scale: 1 }), scale = 1240 / vp0.width, vp = page.getViewport({ scale: scale });
        var c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
        var ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
        return page.render({ canvasContext: ctx, viewport: vp }).promise.then(function () { if (done) return; done = true; clearTimeout(t); res(c.toDataURL('image/jpeg', 0.9)); });
      }).catch(function (e) { if (done) return; done = true; clearTimeout(t); rej(e); });
    });
  }
  return attempt(8000).catch(function (e) { if (e && e.message === 'timeout') return attempt(15000); throw e; });
}
function twLetterheadSave() {
  var f = (document.getElementById('tw-lh-file') || {}).files, co = twFindCompany(val('tw-lh-co'));
  if (!co) { uiAlert('Choose the company.'); return; }
  if (!f || !f[0]) { uiAlert('Choose the letterhead file.'); return; }
  toast('Reading letterhead… please wait', 'var(--accent)');
  var rd = new FileReader(); rd.onload = function () {
    var p = /pdf/i.test(f[0].type) || /\.pdf$/i.test(f[0].name) ? Promise.race([twPdfFirstPageToPng(rd.result), new Promise(function (_, j) { setTimeout(function () { j(new Error('took too long — try again, or upload the letterhead as a JPG/PNG image')); }, 25000); })]) : Promise.resolve(rd.result);
    var coId = co.id;
    p.then(function (img) {
      co = twFindCompany(coId) || co; // re-read: a cloud sync may have refreshed the data while the file was being read
      co.letterheadPage = img; co.lhTopMm = +val('tw-lh-top') || 40; co.lhBottomMm = +val('tw-lh-bottom') || 32;
      saveDB(); audit('Full-page letterhead saved for ' + co.name, 'var(--ok)'); toast('Letterhead saved ✓', 'var(--ok)'); twLhRenderList();
    }).catch(function (e) { uiAlert('Could not read this letterhead file: ' + e.message); });
  }; rd.readAsDataURL(f[0]);
}
function twLhDelete(id) { var c = twFindCompany(id); if (!c || !confirm('Remove the full-page letterhead of ' + c.name + '?')) return; delete c.letterheadPage; saveDB(); twLhRenderList(); }
function twLhTest(id) { twDocEditor({ title: 'Letterhead test', companyId: id, html: '<p style="text-align:right">Date: ' + twLongDate(today()) + '</p><p>To,<br>The Chief Nautical Officer</p><p>This is a test page. If this text overlaps the logo or the address, change the top / bottom space and save the letterhead again.</p>' }); }
Object.assign(window, { twStampSave: twStampSave, twStampDelete: twStampDelete, twLetterheadSave: twLetterheadSave, twLhDelete: twLhDelete, twLhTest: twLhTest });

/* ───────────── 6. RATION ───────────── */
var TW_RATION_ITEMS = [['Rice', 'kg'], ['Wheat Atta', 'kg'], ['Toor Dal', 'kg'], ['Moong Dal', 'kg'], ['Chana', 'kg'], ['Sugar', 'kg'], ['Salt', 'kg'], ['Cooking Oil', 'L'],
  ['Tea', 'kg'], ['Milk', 'L'], ['Milk Powder', 'kg'], ['Onion', 'kg'], ['Potato', 'kg'], ['Tomato', 'kg'], ['Green Vegetables', 'kg'], ['Ginger-Garlic', 'kg'], ['Spices (Masala)', 'pkt'],
  ['Eggs', 'tray'], ['Chicken', 'kg'], ['Fish', 'kg'], ['Bread', 'pkt'], ['Biscuits', 'pkt'], ['Drinking Water (20L can)', 'nos'], ['Water Bottles', 'case'], ['LPG Cylinder', 'nos'], ['Soap / Detergent', 'pkt']];
function twRationOrders() { return Array.isArray(DB.rationOrders) ? DB.rationOrders.filter(Boolean) : []; }
function twRationCatalog() { var c = Array.isArray(DB.rationItems) && DB.rationItems.length ? DB.rationItems : TW_RATION_ITEMS.map(function (x) { return { name: x[0], unit: x[1], rate: '' }; }); return c; }
var TW_RATION_STATUS = ['Draft', 'Ordered', 'Sent to vessel', 'Received on board', 'Cancelled'];
function twRationTotal(o) { return (o.items || []).reduce(function (s, it) { return s + (parseFloat(it.qty) || 0) * (parseFloat(it.rate) || 0); }, 0); }
function renderRationPage() {
  var host = document.getElementById('p-ration'); if (!host) return;
  var tab = window.__twRationTab || 'orders';
  var orders = twRationOrders();
  var fv = window.__twRationVessel || '';
  var shown = orders.filter(function (o) { return !fv || o.vessel === fv; }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
  var tabBtn = function (k, l) { return '<button class="btn btn-sm ' + (tab === k ? 'btn-primary' : 'btn-outline') + '" onclick="window.__twRationTab=\'' + k + '\';renderRationPage()">' + l + '</button>'; };
  var html = '<div class="page-hdr"><div><div class="page-hdr-title">🍚 Crew Ration &amp; Provisions</div><div style="font-size:11px;color:var(--t3)">Order ration from vendors, record what was sent to each vessel, and see monthly totals.</div></div>'
    + '<div style="display:flex;gap:6px;flex-wrap:wrap">' + tabBtn('orders', '📋 Orders') + tabBtn('summary', '📊 Summary') + tabBtn('items', '🧾 Item list') + '<button class="btn btn-primary btn-sm" onclick="twRationEdit()">＋ New ration order</button></div></div>';
  if (tab === 'orders') {
    html += '<div style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><select class="fi" style="width:auto" onchange="window.__twRationVessel=this.value;renderRationPage()"><option value="">All vessels</option>' + (DB.vessels || []).map(function (v) { return '<option value="' + twEsc(v.id) + '"' + (v.id === fv ? ' selected' : '') + '>' + twEsc(v.name) + '</option>'; }).join('') + '</select>'
      + '<span style="font-size:12px;color:var(--t3)">' + shown.length + ' order(s) · ₹' + fmt(Math.round(shown.reduce(function (s, o) { return s + twRationTotal(o); }, 0))) + '</span></div>';
    html += shown.length ? '<div class="data-card" style="padding:0;overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr style="background:var(--s2);text-align:left">'
      + ['Date', 'Ref', 'Vessel', 'Vendor', 'Crew × Days', 'Items', 'Amount ₹', 'Status', ''].map(function (h) { return '<th style="padding:8px">' + h + '</th>'; }).join('') + '</tr></thead><tbody>'
      + shown.map(function (o) {
          var col = o.status === 'Received on board' ? 'var(--ok)' : o.status === 'Cancelled' ? 'var(--t3)' : o.status === 'Sent to vessel' ? 'var(--accent)' : 'var(--warn)';
          return '<tr style="border-top:1px solid var(--b1)"><td style="padding:7px">' + twEsc(fmtDate(o.date)) + '</td><td style="padding:7px;font-family:var(--fm)">' + twEsc(o.ref) + '</td><td style="padding:7px">' + twEsc(vname(o.vessel)) + '</td><td style="padding:7px">' + twEsc(o.vendor || '') + '</td>'
            + '<td style="padding:7px">' + twEsc((o.crew || '—') + ' × ' + (o.days || '—')) + '</td><td style="padding:7px">' + (o.items || []).length + '</td><td style="padding:7px;font-weight:700">' + fmt(Math.round(twRationTotal(o))) + '</td>'
            + '<td style="padding:7px"><span style="color:' + col + ';font-weight:700">' + twEsc(o.status) + '</span></td>'
            + '<td style="padding:4px;white-space:nowrap"><button class="btn btn-ghost btn-sm" onclick="twRationEdit(\'' + o.id + '\')">✏️</button><button class="btn btn-ghost btn-sm" title="WhatsApp to vendor" onclick="twRationWhatsApp(\'' + o.id + '\')">📲</button><button class="btn btn-ghost btn-sm" title="Print order on letterhead" onclick="twRationPrint(\'' + o.id + '\')">🖨️</button></td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="empty">No ration orders yet. Click “＋ New ration order”.</div>';
  } else if (tab === 'summary') {
    var by = {};
    orders.filter(function (o) { return o.status !== 'Cancelled'; }).forEach(function (o) {
      var k = (o.vessel || '') + '|' + String(o.date || '').slice(0, 7);
      var b = by[k] = by[k] || { vessel: o.vessel, month: String(o.date || '').slice(0, 7), orders: 0, amount: 0, crewDays: 0 };
      b.orders++; b.amount += twRationTotal(o); b.crewDays += (parseFloat(o.crew) || 0) * (parseFloat(o.days) || 0);
    });
    var rows = Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.month.localeCompare(a.month); });
    html += rows.length ? '<div class="data-card" style="padding:0;overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr style="background:var(--s2);text-align:left"><th style="padding:8px">Month</th><th style="padding:8px">Vessel</th><th style="padding:8px">Orders</th><th style="padding:8px">Amount ₹</th><th style="padding:8px">Crew-days</th><th style="padding:8px">₹ per crew per day</th></tr></thead><tbody>'
      + rows.map(function (r) { return '<tr style="border-top:1px solid var(--b1)"><td style="padding:7px">' + twEsc(r.month) + '</td><td style="padding:7px">' + twEsc(vname(r.vessel)) + '</td><td style="padding:7px">' + r.orders + '</td><td style="padding:7px;font-weight:700">' + fmt(Math.round(r.amount)) + '</td><td style="padding:7px">' + (r.crewDays || '—') + '</td><td style="padding:7px">' + (r.crewDays ? fmt(Math.round(r.amount / r.crewDays)) : '—') + '</td></tr>'; }).join('')
      + '</tbody></table></div>' : '<div class="empty">No data yet.</div>';
  } else {
    var cat = twRationCatalog();
    html += '<div class="data-card" style="padding:12px"><div style="font-size:12px;color:var(--t3);margin-bottom:8px">These items appear as quick-add buttons in every order. Set a usual rate to pre-fill the amount.</div>'
      + '<table style="width:100%;border-collapse:collapse;font-size:12px" id="tw-ri-table"><tr style="text-align:left"><th>Item</th><th>Unit</th><th>Usual rate ₹</th><th></th></tr>'
      + cat.map(function (c, i) { return '<tr><td><input class="fi" value="' + twEsc(c.name) + '" data-i="' + i + '" data-k="name"/></td><td><input class="fi" style="width:90px" value="' + twEsc(c.unit) + '" data-i="' + i + '" data-k="unit"/></td><td><input class="fi" style="width:110px" type="number" value="' + twEsc(c.rate) + '" data-i="' + i + '" data-k="rate"/></td><td><button class="btn btn-ghost btn-sm" style="color:var(--err)" onclick="twRiDel(' + i + ')">✕</button></td></tr>'; }).join('')
      + '</table><div style="display:flex;gap:8px;margin-top:8px"><button class="btn btn-outline btn-sm" onclick="twRiAdd()">＋ Add item</button><button class="btn btn-primary btn-sm" onclick="twRiSave()">💾 Save item list</button></div></div>';
  }
  host.innerHTML = html;
}
window.renderRationPage = renderRationPage;
function twRiCollect() { var cat = twRationCatalog().map(function (c) { return Object.assign({}, c); }); document.querySelectorAll('#tw-ri-table input').forEach(function (i) { var c = cat[+i.getAttribute('data-i')]; if (c) c[i.getAttribute('data-k')] = i.value; }); return cat; }
function twRiSave() { DB.rationItems = twRiCollect().filter(function (c) { return (c.name || '').trim(); }); saveDB(); toast('Item list saved ✓', 'var(--ok)'); renderRationPage(); }
function twRiAdd() { DB.rationItems = twRiCollect(); DB.rationItems.push({ name: '', unit: 'kg', rate: '' }); renderRationPage(); }
function twRiDel(i) { DB.rationItems = twRiCollect(); DB.rationItems.splice(i, 1); renderRationPage(); }

function twRationEdit(id) {
  var o = id ? JSON.parse(JSON.stringify(twRationOrders().filter(function (x) { return x.id === id; })[0] || {})) : null;
  if (!o || !o.id) {
    var n = twRationOrders().length + 1;
    o = { id: '', ref: 'RAT-' + new Date().getFullYear() + '/' + ('00' + n).slice(-3), date: today(), vessel: (DB.vessels && DB.vessels[0] && DB.vessels[0].id) || '', vendor: '', vendorPhone: '', crew: '', days: 7, deliverAt: '', status: 'Draft', items: [], sentDate: '', receivedBy: '', notes: '' };
    var v = twVessel(o.vessel); if (v) o.crew = (DB.crew || []).filter(function (c) { return c.vessel === v.id || c.vessel === v.name; }).length || '';
  }
  window.__twRO = o;
  var old = document.getElementById('tw-ro'); if (old) old.remove();
  var m = document.createElement('div'); m.className = 'overlay on'; m.id = 'tw-ro'; m.style.zIndex = '120000';
  document.body.appendChild(m);
  twRationDraw();
}
function twRationDraw() {
  var o = window.__twRO, m = document.getElementById('tw-ro'); if (!o || !m) return;
  var vendors = (DB.vendors || []).filter(Boolean);
  var inp = function (k, label, type, extra) { return '<div class="fg"><label class="fl">' + label + '</label><input class="fi" ' + (type ? 'type="' + type + '"' : '') + ' value="' + twEsc(o[k] == null ? '' : o[k]) + '" oninput="window.__twRO[\'' + k + '\']=this.value" ' + (extra || '') + '/></div>'; };
  m.innerHTML = '<div class="modal" style="max-width:900px;width:96vw;max-height:94vh;overflow:auto">'
    + '<div class="modal-hdr"><div class="modal-title">🍚 ' + (o.id ? 'Edit' : 'New') + ' ration order</div><button class="modal-close" onclick="this.closest(\'.overlay\').remove()">✕</button></div>'
    + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px">'
    + inp('ref', 'Ref no.') + inp('date', 'Order date', 'date')
    + '<div class="fg"><label class="fl">Vessel</label><select class="fi" onchange="window.__twRO.vessel=this.value">' + twVesselOptions(o.vessel) + '</select></div>'
    + '<div class="fg"><label class="fl">Vendor</label><input class="fi" list="tw-ro-vendors" value="' + twEsc(o.vendor) + '" oninput="window.__twRO.vendor=this.value;var vv=(DB.vendors||[]).filter(function(x){return x&&x.name===this.value}.bind(this))[0];if(vv&&(vv.phone||vv.mob||vv.whatsapp)){window.__twRO.vendorPhone=vv.whatsapp||vv.phone||vv.mob;document.getElementById(\'tw-ro-vph\').value=window.__twRO.vendorPhone}"/><datalist id="tw-ro-vendors">' + vendors.map(function (x) { return '<option value="' + twEsc(x.name) + '">'; }).join('') + '</datalist></div>'
    + '<div class="fg"><label class="fl">Vendor WhatsApp / phone</label><input class="fi" id="tw-ro-vph" value="' + twEsc(o.vendorPhone) + '" oninput="window.__twRO.vendorPhone=this.value"/></div>'
    + inp('crew', 'Crew on board', 'number') + inp('days', 'For how many days', 'number') + inp('deliverAt', 'Deliver at (port / jetty)')
    + '<div class="fg"><label class="fl">Status</label><select class="fi" onchange="window.__twRO.status=this.value;twRationDraw()">' + TW_RATION_STATUS.map(function (s) { return '<option' + (s === o.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>'
    + (o.status === 'Sent to vessel' || o.status === 'Received on board' ? inp('sentDate', 'Sent / delivered on', 'date') + inp('receivedBy', 'Received on board by') : '')
    + '</div>'
    + '<div style="margin:8px 0 4px;font-weight:800;font-size:12.5px">Items</div>'
    + '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px">' + twRationCatalog().map(function (c, i) { return '<button class="btn btn-ghost btn-sm" style="font-size:10.5px;padding:2px 7px;border:1px solid var(--b2)" onclick="twRoQuick(' + i + ')">＋ ' + twEsc(c.name) + '</button>'; }).join('') + '</div>'
    + '<table style="width:100%;border-collapse:collapse;font-size:12px"><tr style="text-align:left;background:var(--s2)"><th style="padding:5px">Item</th><th style="padding:5px;width:90px">Qty</th><th style="padding:5px;width:80px">Unit</th><th style="padding:5px;width:110px">Rate ₹</th><th style="padding:5px;width:110px;text-align:right">Amount ₹</th><th style="width:36px"></th></tr>'
    + o.items.map(function (it, i) {
        var f = function (k, w, t) { return '<input class="fi" style="padding:5px;font-size:12px' + (w ? ';width:' + w : '') + '" ' + (t ? 'type="' + t + '"' : '') + ' value="' + twEsc(it[k] == null ? '' : it[k]) + '" oninput="window.__twRO.items[' + i + '][\'' + k + '\']=this.value;document.getElementById(\'tw-ro-amt' + i + '\').textContent=fmt(Math.round((parseFloat(window.__twRO.items[' + i + '].qty)||0)*(parseFloat(window.__twRO.items[' + i + '].rate)||0)));document.getElementById(\'tw-ro-tot\').textContent=fmt(Math.round(twRationTotal(window.__twRO)))"/>'; };
        return '<tr style="border-top:1px solid var(--b1)"><td style="padding:3px">' + f('name') + '</td><td style="padding:3px">' + f('qty', '', 'number') + '</td><td style="padding:3px">' + f('unit') + '</td><td style="padding:3px">' + f('rate', '', 'number') + '</td><td style="padding:3px;text-align:right;font-weight:700" id="tw-ro-amt' + i + '">' + fmt(Math.round((parseFloat(it.qty) || 0) * (parseFloat(it.rate) || 0))) + '</td><td><button class="btn btn-ghost btn-sm" style="color:var(--err)" onclick="window.__twRO.items.splice(' + i + ',1);twRationDraw()">✕</button></td></tr>';
      }).join('')
    + '<tr><td colspan="4" style="padding:6px"><button class="btn btn-outline btn-sm" onclick="window.__twRO.items.push({name:\'\',qty:\'\',unit:\'kg\',rate:\'\'});twRationDraw()">＋ Add item</button></td><td style="padding:6px;text-align:right;font-weight:800">Total ₹ <span id="tw-ro-tot">' + fmt(Math.round(twRationTotal(o))) + '</span></td><td></td></tr></table>'
    + '<div class="fg" style="margin-top:6px"><label class="fl">Notes</label><textarea class="fi" rows="2" oninput="window.__twRO.notes=this.value">' + twEsc(o.notes) + '</textarea></div>'
    + '<div style="display:flex;gap:8px;justify-content:space-between;margin-top:10px;flex-wrap:wrap">'
    + '<div>' + (o.id ? '<button class="btn btn-danger btn-sm" onclick="twRationDelete()">Delete</button>' : '') + '</div>'
    + '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-ghost" onclick="this.closest(\'.overlay\').remove()">Cancel</button>'
    + '<button class="btn btn-outline" onclick="twRationSave(true)&&twRationWhatsApp(window.__twRO.id)">📲 Save &amp; WhatsApp vendor</button>'
    + '<button class="btn btn-outline" onclick="twRationSave(true)&&twRationPrint(window.__twRO.id)">🖨️ Save &amp; print order</button>'
    + '<button class="btn btn-primary" onclick="twRationSave()">💾 Save</button></div></div></div>';
}
function twRoQuick(i) {
  var c = twRationCatalog()[i], o = window.__twRO; if (!c || !o) return;
  if (o.items.some(function (it) { return it.name === c.name; })) { toast(c.name + ' is already in the list', 'var(--warn)'); return; }
  o.items.push({ name: c.name, qty: '', unit: c.unit || '', rate: c.rate || '' }); twRationDraw();
}
function twRationSave(keepOpen) {
  var o = window.__twRO; if (!o) return false;
  o.items = (o.items || []).filter(function (it) { return (it.name || '').trim(); });
  if (!o.vessel) { uiAlert('Select the vessel.'); return false; }
  if (!o.items.length) { uiAlert('Add at least one item.'); return false; }
  DB.rationOrders = twRationOrders();
  var isNew = !o.id; if (isNew) o.id = uid();
  o.total = Math.round(twRationTotal(o));
  var rec = meta(JSON.parse(JSON.stringify(o)));
  var i = DB.rationOrders.findIndex(function (x) { return x.id === o.id; });
  if (i >= 0) DB.rationOrders[i] = rec; else DB.rationOrders.push(rec);
  saveDB(); audit('Ration order ' + (isNew ? 'created' : 'updated') + ': ' + o.ref + ' (' + vname(o.vessel) + ', ₹' + fmt(o.total) + ', ' + o.status + ')', 'var(--ok)');
  if (!keepOpen) { var m = document.getElementById('tw-ro'); if (m) m.remove(); }
  toast('Ration order saved ✓', 'var(--ok)'); renderRationPage();
  return true;
}
function twRationDelete() {
  var o = window.__twRO; if (!o || !o.id || !confirm('Delete ration order ' + o.ref + '?')) return;
  DB.rationOrders = twRationOrders().filter(function (x) { return x.id !== o.id; });
  saveDB(); audit('Ration order deleted: ' + o.ref, 'var(--warn)'); var m = document.getElementById('tw-ro'); if (m) m.remove(); renderRationPage();
}
function twRationText(o) {
  var co = (typeof getActiveOrFirstCompany === 'function' && getActiveOrFirstCompany()) || {};
  return '*RATION ORDER ' + o.ref + '*\n' + (co.name ? co.name + '\n' : '') + 'Date: ' + twNumDate(o.date) + '\nVessel: *' + vname(o.vessel) + '*' + (o.deliverAt ? '\nDeliver at: ' + o.deliverAt : '') + '\n\n'
    + o.items.map(function (it, i) { return (i + 1) + '. ' + it.name + ' — ' + (it.qty || '?') + ' ' + (it.unit || ''); }).join('\n')
    + (o.notes ? '\n\nNote: ' + o.notes : '') + '\n\nPlease confirm availability and delivery time. Thank you.';
}
function twRationWhatsApp(id) {
  var o = twRationOrders().filter(function (x) { return x.id === id; })[0]; if (!o) return;
  var ph = String(o.vendorPhone || '').replace(/[^\d]/g, ''); if (ph.length === 10) ph = '91' + ph;
  window.open('https://api.whatsapp.com/send?' + (ph ? 'phone=' + ph + '&' : '') + 'text=' + encodeURIComponent(twRationText(o)), '_blank');
  if (o.status === 'Draft') { o.status = 'Ordered'; saveDB(); renderRationPage(); }
}
function twRationPrint(id) {
  var o = twRationOrders().filter(function (x) { return x.id === id; })[0]; if (!o) return;
  var td = 'border:1px solid #000;padding:3px 6px';
  var table = '<table style="width:100%;border-collapse:collapse;font-size:11pt;margin:8px 0 16px"><tr><th style="' + td + ';width:8%">Sr.</th><th style="' + td + '">Item</th><th style="' + td + ';width:14%">Qty</th><th style="' + td + ';width:12%">Unit</th></tr>'
    + o.items.map(function (it, i) { return '<tr><td style="' + td + '">' + (i + 1) + '</td><td style="' + td + '">' + twEsc(it.name) + '</td><td style="' + td + '">' + twEsc(it.qty) + '</td><td style="' + td + '">' + twEsc(it.unit) + '</td></tr>'; }).join('') + '</table>';
  twPrepareDocument({
    title: 'Ration Order ' + o.ref, vesselId: o.vessel,
    html: '<p style="text-align:right">Date: {{DATE}}</p><p>To,<br>{{VENDOR}}</p><p style="text-align:center"><b><u>RATION ORDER — {{REF}}</u></b></p>'
      + '<p>Kindly supply the following ration / provisions for our vessel <b>{{VESSEL_NAME}}</b> (Official No. {{OFFICIAL_NO}})' + (o.deliverAt ? ' at <b>' + twEsc(o.deliverAt) + '</b>' : '') + ':</p>{{CREW_TABLE}}'
      + (o.notes ? '<p>' + twEsc(o.notes) + '</p>' : '') + '<p>Please send the bill along with the delivery.</p>{{SIGNATURE_BLOCK}}',
    values: { VENDOR: o.vendor || '', REF: o.ref }, labels: { VENDOR: 'Vendor (To)', REF: 'Order ref' },
    onBuild: function () { return { CREW_TABLE: table }; }
  });
}
Object.assign(window, { twRationEdit: twRationEdit, twRationDraw: twRationDraw, twRoQuick: twRoQuick, twRationSave: twRationSave, twRationDelete: twRationDelete, twRationWhatsApp: twRationWhatsApp, twRationPrint: twRationPrint, twRiSave: twRiSave, twRiAdd: twRiAdd, twRiDel: twRiDel, twRationTotal: twRationTotal });

/* ───────────── 7. WIRING ───────────── */
(function () {
  if (typeof PAGE_TITLES !== 'undefined') PAGE_TITLES['ration'] = 'Crew Ration & Provisions';
  PAGE_HOOKS['ration'] = 'renderRationPage';
  if (typeof ALWAYS_VISIBLE_PAGES !== 'undefined' && ALWAYS_VISIBLE_PAGES.indexOf('ration') < 0) ALWAYS_VISIBLE_PAGES.push('ration');
  if (typeof TW_PAGE_COLLECTIONS !== 'undefined') { TW_PAGE_COLLECTIONS['ration'] = ['rationOrders']; TW_PAGE_COLLECTIONS['letters'] = ['letterFormats', 'printedDocs']; }
  if (typeof TW_SECTION_LABELS !== 'undefined') { TW_SECTION_LABELS.rationOrders = 'Ration'; TW_SECTION_LABELS.stamps = 'Stamps'; TW_SECTION_LABELS.printedDocs = 'Printed_Documents'; }
  document.addEventListener('DOMContentLoaded', function () {
    var dash = document.getElementById('p-dashboard');
    if (dash && dash.parentNode && !document.getElementById('p-ration')) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-ration'; dash.parentNode.appendChild(d); }
    var anchor = document.querySelector('.nav-item[data-page="mat-request"]') || document.querySelector('.nav-item[data-page="crew"]');
    if (anchor && !document.querySelector('.nav-item[data-page="ration"]')) {
      var n = document.createElement('div'); n.className = 'nav-item'; n.setAttribute('data-page', 'ration');
      n.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 11h16a8 8 0 01-16 0z"/><path d="M8 7c0-2 2-2 2-4M12 7c0-2 2-2 2-4"/></svg>Crew Ration';
      anchor.parentNode.insertBefore(n, anchor);
    }
  });
})();
