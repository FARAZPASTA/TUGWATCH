/* ═══════════════════════════════════════════════════════════════════════
   9.71 — fixes
   1. Letterhead / stamp / logo / signature uploaded as PDF are turned into
      a picture IN THE BROWSER before upload → visible and printable
      everywhere at once (no need for the storage to be readable).
   2. Company page: logo, stamp and letterhead pictures open in the viewer
      when clicked.
   3. Several signatures per company (each with name & designation), one
      default; "use a signature from another company" for the same person.
      The print bar lets you pick who signs.
   4. Crew ID card: preview of front & back (credit-card size), photo,
      details, emergency contact, valid-till; print / save as PDF with the
      print bar (stamp & signature on the back).
   5. Material Request: Engines & Spares parts are suggested for the vessel;
      picking one fills the part number, spec, unit and machine.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function boss() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin')); }
  function cos() { return (DB.companies || []).filter(Boolean); }
  function coById(id) { return cos().filter(function (c) { return c.id === id; })[0]; }
  function clean(u) { return u ? String(u).split('#')[0] : ''; }
  function img(u) { return typeof twImgOf === 'function' ? twImgOf(u) : clean(u); }
  function uidX() { return typeof uid === 'function' ? uid() : '_' + Math.random().toString(36).slice(2, 9); }

  /* ───────────── 1. PDF → picture before upload ───────────── */
  function kindOf(inp) {
    var id = inp.id || '', k = inp.getAttribute('data-k') || '';
    if (id === 'co-letterhead-file' || k === 'letterheadImage' || id === 'chl-file') return 'letterhead';
    if (id === 'co-stamp-file' || k === 'stampImage') return 'stamp';
    if (id === 'co-logo-file') return 'logo';
    if (k === 'signatureImage' || inp.classList.contains('tw-sig-up')) return 'sign';
    return '';
  }
  function isPdfFile(f) { return f && (/pdf/i.test(f.type) || /\.pdf$/i.test(f.name)); }
  window.twPdfToImageFile = function (file, kind) {
    if (typeof pdfjsLib === 'undefined') return Promise.reject(new Error('PDF reader not loaded'));
    try { if (!pdfjsLib.GlobalWorkerOptions.workerSrc) pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js'; } catch (e) {}
    return file.arrayBuffer().then(function (buf) { return pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise; }).then(function (pdf) { return pdf.getPage(1); }).then(function (pg) {
      var v0 = pg.getViewport({ scale: 1 }), W = kind === 'letterhead' ? 2000 : 900, vp = pg.getViewport({ scale: W / v0.width });
      var c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
      var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
      return pg.render({ canvasContext: x, viewport: vp }).promise.then(function () {
        if (kind !== 'letterhead') { /* stamps, logos, signatures: white paper → see-through, then trim the empty border */
          var d = x.getImageData(0, 0, c.width, c.height), p = d.data, minX = c.width, minY = c.height, maxX = 0, maxY = 0;
          for (var i = 0; i < p.length; i += 4) { if (p[i] > 238 && p[i + 1] > 238 && p[i + 2] > 238) p[i + 3] = 0; else { var q = i / 4, px = q % c.width, py = (q / c.width) | 0; if (px < minX) minX = px; if (px > maxX) maxX = px; if (py < minY) minY = py; if (py > maxY) maxY = py; } }
          x.putImageData(d, 0, 0);
          if (maxX > minX && maxY > minY) { var pad = 8, t = document.createElement('canvas'); t.width = maxX - minX + 2 * pad; t.height = maxY - minY + 2 * pad; t.getContext('2d').drawImage(c, minX - pad, minY - pad, t.width, t.height, 0, 0, t.width, t.height); c = t; }
        }
        return new Promise(function (res) { c.toBlob(function (b) { res(new File([b], String(file.name).replace(/\.pdf$/i, '') + '.png', { type: 'image/png' })); }, 'image/png'); });
      });
    });
  };
  document.addEventListener('change', function (e) {
    var inp = e.target; if (!inp || inp.type !== 'file' || inp.__twConv) return;
    var kind = kindOf(inp), f = inp.files && inp.files[0]; if (!kind || !isPdfFile(f)) return;
    e.stopImmediatePropagation(); e.preventDefault();
    try { toast('⏳ Turning the PDF into a picture…'); } catch (x) {}
    twPdfToImageFile(f, kind).then(function (nf) {
      var dt = new DataTransfer(); dt.items.add(nf); inp.files = dt.files;
      inp.__twConv = true; inp.dispatchEvent(new Event('change', { bubbles: true })); inp.__twConv = false;
      try { toast('✅ PDF turned into a picture — it now shows and prints everywhere', 'var(--ok)'); } catch (x) {}
    }, function (err) { inp.__twConv = true; inp.dispatchEvent(new Event('change', { bubbles: true })); inp.__twConv = false; console.warn('PDF convert', err); });
  }, true);

  /* ───────────── 2. company pictures open when clicked ───────────── */
  document.addEventListener('click', function (e) {
    var im = e.target; if (!im || im.tagName !== 'IMG' || im.closest('button,a,#tw-cov,#tw-lhs,.tw-viewer')) return;
    if (!im.closest('#p-companies')) return;
    var src = im.getAttribute('src') || ''; if (!src || src.length < 20) return;
    e.preventDefault(); e.stopPropagation();
    if (typeof twViewFile === 'function') twViewFile(src, im.getAttribute('alt') || 'picture'); else window.open(src, '_blank');
  }, true);
  setInterval(function () { var p = $i('p-companies'); if (!p || !p.classList.contains('on')) return; p.querySelectorAll('img').forEach(function (im) { if (!im.dataset.twv) { im.dataset.twv = 1; im.style.cursor = 'zoom-in'; im.title = im.title || 'Click to view'; } }); }, 1500);

  /* ───────────── 3. several signatures per company ───────────── */
  window.twSigsOf = function (co) {
    if (!co) return [];
    var L = (co.signatures || []).filter(function (s) { return s && s.img; }).slice();
    var leg = clean(co.signatureImage || co.signature);
    if (leg && !L.some(function (s) { return clean(s.img) === leg; })) L.unshift({ id: 'legacy', name: co.signName || '', desig: co.signDesig || '', img: leg, legacy: true });
    var def = co.defSig; L.sort(function (a, b) { return (b.id === def ? 1 : 0) - (a.id === def ? 1 : 0); });
    return L;
  };
  function setDefault(co, s) { co.defSig = s.id; co.signatureImage = s.img; co.signName = s.name || ''; co.signDesig = s.desig || ''; }
  window.twSigManager = function (coId) {
    if (!boss()) { uiAlert('Only the Master / Admin can change signatures.'); return; }
    var o = $i('tw-sigm'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'tw-sigm'; o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:150600;padding:10px';
    document.body.appendChild(o);
    function draw() {
      var co = coById(coId); if (!co) { o.remove(); return; }
      var mine = twSigsOf(co), ids = mine.map(function (s) { return clean(s.img); });
      var others = []; cos().forEach(function (c) { if (c.id === co.id) return; twSigsOf(c).forEach(function (s) { if (ids.indexOf(clean(s.img)) < 0 && !others.some(function (x) { return clean(x.s.img) === clean(s.img); })) others.push({ s: s, co: c }); }); });
      o.innerHTML = '<div class="modal" style="max-width:640px;width:100%;max-height:92vh;overflow:auto;background:var(--s1,#fff);border-radius:16px;padding:18px">'
        + '<div style="font-size:18px;font-weight:800">✍️ Signatures — ' + E(co.name) + '</div><div style="font-size:12px;color:var(--t3);margin:2px 0 10px">Everyone who may sign for this company. The ⭐ one is used unless you pick another in the print bar.</div>'
        + (mine.length ? mine.map(function (s, i) { var p = img(s.img); return '<div style="display:flex;gap:10px;align-items:center;border:1px solid var(--b1);border-radius:10px;padding:8px;margin-bottom:6px"><div style="width:120px;height:54px;background:repeating-conic-gradient(#f1f5f9 0% 25%,#fff 0% 50%) 50%/12px 12px;border-radius:6px;display:flex;align-items:center;justify-content:center;cursor:zoom-in" data-view="' + i + '">' + (p ? '<img src="' + E(p) + '" style="max-height:50px;max-width:116px;object-fit:contain">' : '⏳') + '</div>'
            + '<div style="flex:1;display:grid;grid-template-columns:1fr 1fr;gap:6px"><input class="fi" data-n="' + i + '" value="' + E(s.name) + '" placeholder="Name"><input class="fi" data-d="' + i + '" value="' + E(s.desig) + '" placeholder="Designation"></div>'
            + '<button class="btn btn-ghost btn-sm" data-def="' + i + '" title="Default signature" style="font-size:17px">' + (s.id === co.defSig || (i === 0 && !co.defSig) ? '⭐' : '☆') + '</button><button class="btn btn-ghost btn-sm" data-rm="' + i + '" style="color:var(--err)" title="Remove from this company">✕</button></div>'; }).join('') : '<div style="color:var(--t3);margin-bottom:8px">No signature yet.</div>')
        + '<div style="border:1px dashed var(--b2);border-radius:10px;padding:10px;margin-top:8px"><div style="font-weight:700;font-size:13px;margin-bottom:6px">＋ New signature</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px"><input class="fi" id="sg-n" placeholder="Name (e.g. Faraz …)"><input class="fi" id="sg-d" placeholder="Designation (e.g. Director)"></div><label class="btn btn-outline btn-sm" style="cursor:pointer;margin-top:6px">⬆ Upload signature (photo or PDF)<input type="file" class="tw-sig-up" id="sg-f" accept="image/*,.pdf" style="display:none"></label> <span id="sg-msg" style="font-size:12px;color:var(--t3)"></span><div style="font-size:11px;color:var(--t3);margin-top:4px">Sign on white paper with a dark pen, take a clear photo, crop close. White paper becomes see-through.</div></div>'
        + (others.length ? '<div style="border:1px dashed var(--b2);border-radius:10px;padding:10px;margin-top:8px"><div style="font-weight:700;font-size:13px;margin-bottom:6px">↪ Use a signature from another company</div>' + others.map(function (x, i) { var p = img(x.s.img); return '<div style="display:flex;gap:10px;align-items:center;padding:4px 0">' + (p ? '<img src="' + E(p) + '" style="height:34px;max-width:100px;object-fit:contain">' : '') + '<div style="flex:1;font-size:12.5px"><b>' + E(x.s.name || 'Signatory') + '</b>' + (x.s.desig ? ' · ' + E(x.s.desig) : '') + '<div style="font-size:11px;color:var(--t3)">from ' + E(x.co.name) + '</div></div><button class="btn btn-outline btn-sm" data-use="' + i + '">Use for ' + E(co.name) + '</button></div>'; }).join('') + '</div>' : '')
        + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px"><button class="btn btn-primary" id="sg-done">Done</button></div></div>';
      function save(msg) { saveDB(); try { audit('Signatures of ' + co.name + ': ' + msg, 'var(--accent)'); } catch (e) {} }
      function ensureList() { if (!co.signatures) co.signatures = []; mine.forEach(function (s) { if (s.legacy) { var n = { id: uidX(), name: s.name, desig: s.desig, img: s.img }; co.signatures.unshift(n); if (!co.defSig || co.defSig === 'legacy') co.defSig = n.id; s.id = n.id; s.legacy = false; } }); }
      [].forEach.call(o.querySelectorAll('[data-view]'), function (b) { b.onclick = function () { var s = mine[+b.getAttribute('data-view')]; if (typeof twViewFile === 'function') twViewFile(img(s.img) || s.img, 'signature'); }; });
      [].forEach.call(o.querySelectorAll('[data-n],[data-d]'), function (inp) { inp.onchange = function () { ensureList(); var i = +(inp.getAttribute('data-n') || inp.getAttribute('data-d')), s = co.signatures.filter(function (x) { return clean(x.img) === clean(mine[i].img); })[0]; if (!s) return; if (inp.hasAttribute('data-n')) s.name = inp.value.trim(); else s.desig = inp.value.trim(); if (co.defSig === s.id) setDefault(co, s); save('details changed'); }; });
      [].forEach.call(o.querySelectorAll('[data-def]'), function (b) { b.onclick = function () { ensureList(); var s = co.signatures.filter(function (x) { return clean(x.img) === clean(mine[+b.getAttribute('data-def')].img); })[0]; if (s) { setDefault(co, s); save('default → ' + (s.name || 'signature')); } draw(); }; });
      [].forEach.call(o.querySelectorAll('[data-rm]'), function (b) { b.onclick = function () { if (!confirm('Remove this signature from ' + co.name + '?')) return; ensureList(); var g = clean(mine[+b.getAttribute('data-rm')].img); co.signatures = co.signatures.filter(function (x) { return clean(x.img) !== g; }); if (clean(co.signatureImage) === g) { delete co.signatureImage; delete co.signature; co.defSig = ''; if (co.signatures[0]) setDefault(co, co.signatures[0]); } save('signature removed'); draw(); }; });
      [].forEach.call(o.querySelectorAll('[data-use]'), function (b) { b.onclick = function () { ensureList(); var x = others[+b.getAttribute('data-use')].s; var n = { id: uidX(), name: x.name || '', desig: x.desig || '', img: x.img, from: x.id }; co.signatures.push(n); if (!co.signatureImage) setDefault(co, n); save('added ' + (n.name || 'signature') + ' from another company'); draw(); }; });
      $i('sg-f').onchange = function () {
        var f = this.files[0]; if (!f) return; var nm = $i('sg-n').value.trim(), ds = $i('sg-d').value.trim();
        if (!nm) { uiAlert('Type the name first.'); this.value = ''; return; }
        $i('sg-msg').textContent = '⏳ Uploading…';
        uploadAttachment(f, 'companies/' + co.id + '/signatures', function (r) {
          if (!r || !r.url) { $i('sg-msg').textContent = '❌ Upload failed'; return; }
          ensureList(); var n = { id: uidX(), name: nm, desig: ds, img: r.url }; co.signatures.push(n); if (!co.signatureImage || !co.defSig) setDefault(co, n);
          save('new signature ' + nm); draw();
        });
      };
      $i('sg-done').onclick = function () { o.remove(); };
    }
    draw();
  };
  /* button next to the signature in the letterhead settings */
  setInterval(function () {
    var m = $i('tw-lhs'); if (!m || m.querySelector('.tw-sigm-btn')) return;
    var lab = [].filter.call(m.querySelectorAll('div'), function (d) { return /^\s*✍️ Signature\s*$/.test(d.textContent || ''); })[0]; if (!lab) return;
    var coId = ($i('lhs-co') || {}).value, co = coById(coId), n = twSigsOf(co).length;
    var b = document.createElement('button'); b.className = 'btn btn-primary btn-sm tw-sigm-btn'; b.style.marginTop = '6px'; b.textContent = '✍️ Manage signatures (' + n + ')';
    b.onclick = function () { twSigManager(coId); };
    lab.parentNode.appendChild(b);
  }, 700);

  /* ───────────── 4. crew ID card ───────────── */
  function crewCo(m) { var v = (DB.vessels || []).filter(function (x) { return x && x.id === m.vessel; })[0]; return (v && v.company && coById(v.company)) || (typeof getActiveOrFirstCompany === 'function' ? getActiveOrFirstCompany() : cos()[0]) || {}; }
  function fdt(d) { try { return d ? fmtDate(d) : '—'; } catch (e) { return d || '—'; } }
  function cardHtml(m, opt) {
    var co = crewCo(m), v = (DB.vessels || []).filter(function (x) { return x && x.id === m.vessel; })[0], logo = img(co.logo || co.logoData);
    var photo = m.photo ? '<img src="' + E(m.photo) + '" style="width:22mm;height:27mm;object-fit:cover;border-radius:2mm;border:0.6mm solid #fff">' : '<div style="width:22mm;height:27mm;border-radius:2mm;background:#cbd5e1;display:flex;align-items:center;justify-content:center;font:700 9mm Arial;color:#475569">' + E(String(m.name || '?').split(/\s+/).map(function (w) { return w[0]; }).join('').slice(0, 2)) + '</div>';
    var row = function (k, v2) { return v2 ? '<tr><td style="color:#64748b;padding:0.3mm 2mm 0.3mm 0;white-space:nowrap">' + k + '</td><td style="font-weight:700">' + E(v2) + '</td></tr>' : ''; };
    var S = 'width:85.6mm;height:54mm;border-radius:3mm;overflow:hidden;position:relative;font-family:Arial,Helvetica,sans-serif;box-sizing:border-box;border:0.3mm solid #cbd5e1;background:#fff;page-break-inside:avoid';
    var front = '<div style="' + S + '"><div style="background:linear-gradient(120deg,#0b2a5b,#1d4ed8);color:#fff;height:14mm;display:flex;align-items:center;gap:2.5mm;padding:0 3mm">' + (logo ? '<img src="' + E(logo) + '" style="height:10mm;max-width:16mm;object-fit:contain;background:#fff;border-radius:1.5mm;padding:0.5mm">' : '') + '<div style="flex:1;min-width:0"><div style="font-weight:800;font-size:3.4mm;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + E(co.name || '') + '</div><div style="font-size:2.2mm;opacity:.85">CREW IDENTITY CARD</div></div></div>'
      + '<div style="display:flex;gap:3mm;padding:2.5mm 3mm"><div style="margin-top:-6mm">' + photo + '</div><div style="flex:1;min-width:0"><div style="font-weight:800;font-size:3.6mm;line-height:1.1;color:#0b2a5b">' + E(m.name || '') + '</div><div style="font-size:2.6mm;color:#334155;margin-bottom:1mm">' + E(m.role || '') + (v ? ' · ' + E(v.name) : '') + '</div>'
      + '<table style="font-size:2.3mm;border-collapse:collapse">' + row('Crew No.', m.crewno) + row('CDC No.', m.cdc) + row('INDOS', m.indos) + row('DOB', m.dob ? fdt(m.dob) : '') + row('Blood', m.blood) + '</table></div></div>'
      + '<div style="position:absolute;bottom:0;left:0;right:0;background:#f1f5f9;font-size:2.3mm;display:flex;justify-content:space-between;padding:1.2mm 3mm"><span>Valid till: <b>' + E(fdt(opt.valid)) + '</b></span><span>📞 ' + E(m.mob || '—') + '</span></div></div>';
    var back = '<div style="' + S + ';padding:3mm;font-size:2.4mm;color:#0f172a"><div style="font-weight:800;font-size:2.8mm;color:#0b2a5b;margin-bottom:1.5mm">In case of emergency</div><div>' + (opt.emerg ? E(opt.emerg) : '<span style="color:#94a3b8">—</span>') + '</div>'
      + '<div style="margin-top:2mm;font-size:2.2mm;color:#334155">This card is the property of <b>' + E(co.name || '') + '</b>. If found, please return to:<br>' + E(co.address || co.addr || '') + (co.phone ? ' · ' + E(co.phone) : '') + '</div>'
      + '<div style="position:absolute;right:3mm;bottom:3mm;width:34mm;text-align:center"><div class="tw-sign-slot" style="height:14mm"></div><div style="border-top:0.3mm solid #64748b;font-size:2.1mm;padding-top:0.5mm">Authorized Signatory</div></div>'
      + '<div style="position:absolute;left:3mm;bottom:3mm;font-size:2mm;color:#64748b">Issued: ' + E(fdt(opt.issued)) + '</div></div>';
    return { front: front, back: back };
  }
  window.generateCrewIDCard = function (idx) {
    var m = typeof idx === 'number' ? (DB.crew || [])[idx] : (DB.crew || []).filter(function (c) { return c && c.id === idx; })[0]; if (!m) return;
    var today0 = new Date().toISOString().slice(0, 10), y1 = new Date(Date.now() + 365 * 864e5).toISOString().slice(0, 10);
    var opt = { valid: m.idValid || m.contractEnd || y1, emerg: m.emergency || '', issued: today0 };
    var o = $i('tw-idc'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'tw-idc'; o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:10200;padding:10px';
    document.body.appendChild(o);
    function draw() {
      var h = cardHtml(m, opt);
      o.innerHTML = '<div class="modal" style="max-width:760px;width:100%;max-height:94vh;overflow:auto;background:var(--s1,#fff);border-radius:16px;padding:18px"><div style="font-size:18px;font-weight:800;margin-bottom:8px">🆔 Crew ID card — ' + E(m.name) + '</div>'
        + '<div id="idc-prev" style="display:flex;gap:14px;flex-wrap:wrap;justify-content:center;background:#e2e8f0;border-radius:12px;padding:14px;zoom:1.25">' + h.front + h.back + '</div>'
        + (!m.photo ? '<div style="font-size:12px;color:#b45309;margin-top:6px">No photo yet — add one in the crew profile for the card.</div>' : '')
        + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;margin-top:10px"><div class="fg" style="margin:0"><label class="fl">Valid till</label><input class="fi" type="date" id="idc-valid" value="' + E(opt.valid) + '"></div><div class="fg" style="margin:0"><label class="fl">Emergency contact (name · relation · phone)</label><input class="fi" id="idc-em" value="' + E(opt.emerg) + '"></div></div>'
        + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px"><button class="btn btn-ghost" id="idc-x">Close</button><button class="btn btn-primary" id="idc-p">🖨 Print / Save as PDF</button></div></div>';
      function prev() { var q = cardHtml(m, opt); $i('idc-prev').innerHTML = q.front + q.back; }
      $i('idc-valid').onchange = function () { opt.valid = this.value; prev(); };
      $i('idc-em').oninput = function () { opt.emerg = this.value.trim(); prev(); };
      $i('idc-x').onclick = function () { o.remove(); };
      $i('idc-p').onclick = function () {
        if (opt.emerg !== (m.emergency || '') || opt.valid !== m.idValid) { m.emergency = opt.emerg; m.idValid = opt.valid; saveDB(); }
        var w = window.open('', '_blank', 'width=700,height=700'); if (!w) { uiAlert('Allow pop-ups for this site to print.'); return; }
        var hh = cardHtml(m, opt);
        w.document.open(); w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>ID card ' + E(m.name) + '</title><style>@page{size:A4;margin:12mm}body{margin:0;padding:6mm;-webkit-print-color-adjust:exact;print-color-adjust:exact}.cards{display:flex;gap:6mm;flex-wrap:wrap}.cut{font:10px Arial;color:#64748b;margin-top:4mm}</style></head><body><div class="cards">' + hh.front + hh.back + '</div><div class="cut">Cut along the edges · front and back · fold or laminate back-to-back</div></body></html>'); w.document.close();
        setTimeout(function () { try { w.print(); } catch (e) {} }, 500);
        try { audit('Crew ID card printed: ' + m.name, 'var(--accent)'); } catch (e) {}
      };
    }
    draw();
  };

  /* ───────────── 5. Material Request ← Engines & Spares ───────────── */
  function engParts(vid, q) {
    var out = [], M = {}; (DB.engModels || []).forEach(function (m) { if (m) M[m.id] = m; });
    (DB.engParts || []).forEach(function (p) {
      if (!p || !M[p.modelId]) return; var m = M[p.modelId], ins = (m.installs || []).filter(function (i) { return i && (!vid || i.vessel === vid); });
      if (vid && !ins.length) return;
      var x = vid ? ((p.exc || {})[vid] || {}) : {}; if (x.mode === 'nf') return;
      var pn = x.mode === 'diff' && x.partNo ? x.partNo : p.partNo, spec = x.mode === 'diff' && x.spec ? x.spec : p.spec;
      var hay = [p.name, p.aka, pn, spec, m.make, m.model, m.kind, ins.map(function (i) { return i.pos; }).join(' ')].join(' ').toLowerCase();
      if (q.split(/\s+/).every(function (t) { return !t || hay.indexOf(t) >= 0; })) out.push({ p: p, m: m, pn: pn, spec: spec, pos: ins.map(function (i) { return i.pos; }).filter(Boolean).join(' / '), stock: p.stock });
    });
    return out.slice(0, 8);
  }
  window.__twMrEng = null;
  if (typeof suggestParts === 'function') {
    var oS = suggestParts;
    suggestParts = window.suggestParts = function (q) {
      oS.apply(this, arguments);
      var box = $i('mr-part-suggest'); if (!box) return; q = String(q || '').trim().toLowerCase(); if (q.length < 2) return;
      var vid = ($i('mr-vessel') || {}).value || '', L = engParts(vid, q); if (!L.length) return;
      var html = L.map(function (x, i) { return '<div style="padding:8px 10px;cursor:pointer;border-bottom:1px solid var(--b1);background:#f5f3ff" onmousedown="twMrPickEng(' + i + ')"><div style="font-size:12px;font-weight:700">' + E(x.p.name) + ' <span style="font-size:8px;background:#ede9fe;color:#6d28d9;padding:1px 5px;border-radius:4px">ENGINES & SPARES</span>' + (x.stock !== '' && x.stock != null ? ' <span style="font-size:8px;background:#dcfce7;color:#15803d;padding:1px 5px;border-radius:4px">STORE ' + E(x.stock) + '</span>' : '') + '</div><div style="font-size:10px;color:var(--t3);margin-top:2px">' + [x.pn ? 'P/N ' + E(x.pn) : '', x.spec ? E(x.spec) : '', '⚙️ ' + E([x.m.make, x.m.model].filter(Boolean).join(' ')) + (x.pos ? ' · ' + E(x.pos) : '')].filter(Boolean).join(' · ') + '</div></div>'; }).join('');
      window.__twMrList = L;
      box.innerHTML = html + box.innerHTML; box.style.display = 'block';
    };
  }
  window.twMrPickEng = function (i) {
    var x = (window.__twMrList || [])[i]; if (!x) return;
    var it = $i('mr-item'); if (it) it.value = (x.p.name + (x.pn ? ' (P/N ' + x.pn + ')' : '')).toUpperCase();
    var u = $i('mr-unit'); if (u && x.p.unit) { var ok = [].some.call(u.options || [], function (o) { return o.value === x.p.unit; }); if (ok || u.tagName === 'INPUT') u.value = x.p.unit; }
    var r = $i('mr-rem'); var note = ['For ' + [x.m.make, x.m.model].filter(Boolean).join(' ') + (x.pos ? ' (' + x.pos + ')' : ''), x.spec ? 'Spec: ' + x.spec : ''].filter(Boolean).join(' · ');
    if (r && r.value.indexOf(note) < 0) r.value = (r.value ? r.value + ' · ' : '') + note;
    window.__twMrEng = { pid: x.p.id, partno: x.pn || '', equipment: [x.m.kind, x.pos, [x.m.make, x.m.model].filter(Boolean).join(' ')].filter(Boolean).join(' · '), photo: ((x.p.files || [])[0] || {}).url || '' };
    var box = $i('mr-part-suggest'); if (box) box.style.display = 'none';
    try { lookupItemPrice(); } catch (e) {}
  };
  if (typeof addMatReq === 'function') {
    var oA = addMatReq;
    addMatReq = window.addMatReq = function () {
      var eng = window.__twMrEng, item = (($i('mr-item') || {}).value || '').trim(), n0 = (DB.requests || []).length;
      var r = oA.apply(this, arguments);
      try {
        var nw = (DB.requests || []).slice(n0).filter(function (x) { return x && x.item === item; })[0];
        if (nw && eng && item.indexOf(eng.partno || '\u0000') >= 0 || (nw && eng && !eng.partno)) { if (!nw.partno) nw.partno = eng.partno; nw.engPartId = eng.pid; if (!nw.equipment) nw.equipment = eng.equipment; if (!nw.photoUrl && eng.photo) nw.photoUrl = eng.photo; saveDB(); }
      } catch (e) {}
      window.__twMrEng = null;
      return r;
    };
  }
})();
