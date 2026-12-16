/* ═══════════════════════════════════════════════════════════════════════
   9.67 — fixes
   1. Fuel log 📥 Excel → choose month / range / vessel (monthly sheet).
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function todayS() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function ym(d) { return String(d).slice(0, 7); }
  function lastDay(y) { var p = y.split('-'); return y + '-' + String(new Date(+p[0], +p[1], 0).getDate()).padStart(2, '0'); }
  function prevYm(y) { var p = y.split('-'), d = new Date(+p[0], +p[1] - 2, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }

  /* ───────────── 1. fuel Excel chooser ───────────── */
  if (typeof exportExcel === 'function') {
    var oX = exportExcel;
    exportExcel = window.exportExcel = function (type) {
      if (type !== 'hsd' || window.__twFuelXDirect) return oX.apply(this, arguments);
      twFuelExcelPick();
    };
  }
  window.twFuelExcelPick = function () {
    if (typeof canExportData === 'function' && !canExportData()) { uiAlert('Export is switched off for your account. Ask the Master Admin.'); return; }
    var cur = ym(todayS()), V = (DB.vessels || []).filter(Boolean);
    var o = $i('tw-fx'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'tw-fx'; o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:10100;padding:10px';
    o.innerHTML = '<div class="modal" style="max-width:440px;width:100%;background:var(--s1,#fff);border-radius:16px;padding:18px"><div style="font-size:18px;font-weight:800;margin-bottom:10px">📥 Fuel log — Excel</div>'
      + '<div class="fg"><label class="fl">Period</label><select class="fi" id="fx-per"><option value="this">This month</option><option value="last">Last month</option><option value="month">Choose a month…</option><option value="range">From – to dates…</option><option value="all">Everything</option></select></div>'
      + '<div class="fg" id="fx-m-w" style="display:none"><label class="fl">Month</label><input class="fi" type="month" id="fx-m" value="' + cur + '"></div>'
      + '<div id="fx-r-w" style="display:none;gap:8px"><div class="fg" style="flex:1"><label class="fl">From</label><input class="fi" type="date" id="fx-from" value="' + cur + '-01"></div><div class="fg" style="flex:1"><label class="fl">To</label><input class="fi" type="date" id="fx-to" value="' + todayS() + '"></div></div>'
      + '<div class="fg"><label class="fl">Vessel</label><select class="fi" id="fx-v"><option value="">All vessels</option>' + V.map(function (v) { return '<option value="' + E(v.id) + '">' + E(v.name) + '</option>'; }).join('') + '</select></div>'
      + '<div id="fx-msg" style="font-size:12.5px;color:var(--err);min-height:16px"></div>'
      + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-fx\').remove()">Cancel</button><button class="btn btn-primary" id="fx-go">📥 Download</button></div></div>';
    document.body.appendChild(o);
    $i('fx-per').onchange = function () { $i('fx-m-w').style.display = this.value === 'month' ? 'block' : 'none'; $i('fx-r-w').style.display = this.value === 'range' ? 'flex' : 'none'; };
    $i('fx-go').onclick = function () {
      var per = $i('fx-per').value, vid = $i('fx-v').value, from = '', to = '';
      if (per === 'this') { from = cur + '-01'; to = lastDay(cur); }
      else if (per === 'last') { var p = prevYm(cur); from = p + '-01'; to = lastDay(p); }
      else if (per === 'month') { var m = $i('fx-m').value; if (!m) return; from = m + '-01'; to = lastDay(m); }
      else if (per === 'range') { from = $i('fx-from').value; to = $i('fx-to').value; if (!from || !to || from > to) { $i('fx-msg').textContent = 'Choose a valid from and to date.'; return; } }
      var F = window.twFuelRangeData;
      try {
        if (!window.XLSX) { $i('fx-msg').textContent = 'The Excel tool has not loaded — check the internet and reload the page.'; return; }
        if (!F || !F.sheetRows) { window.__twFuelXDirect = true; try { oX('hsd'); } finally { window.__twFuelXDirect = false; } o.remove(); return; }
        var list = F.days(from, to, vid);
        if (!list.length) { $i('fx-msg').textContent = 'No fuel logs for this period' + (vid ? ' and vessel' : '') + '.'; return; }
        var vn = vid ? ((V.filter(function (v) { return v.id === vid; })[0] || {}).name || '') : '';
        var name = 'TugWatch_Fuel_' + (vn ? vn.replace(/[^A-Za-z0-9]+/g, '_') + '_' : '') + (per === 'all' ? 'all' : (per === 'range' ? from + '_to_' + to : from.slice(0, 7))) + '.xlsx';
        F.writeX(F.sheetRows(list, from, to), name);
        try { audit('Fuel Excel downloaded: ' + name, 'var(--t3)'); } catch (e) {}
        o.remove(); toast('📥 ' + name, 'var(--ok)');
      } catch (e) { console.error(e); $i('fx-msg').textContent = 'Excel failed: ' + (e && e.message || e) + ' — please send me this message.'; }
    };
  };
})();

/* 2. Crew: see uploaded files directly — the Aadhaar chip opens the file, a
   "👁 Documents" list on every card, and the Edit form lists all files. */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function byId(id) { return (DB.crew || []).filter(function (c) { return c && c.id === id; })[0]; }
  function allFiles(m) {
    var L = [];
    (Array.isArray(m.docs) ? m.docs : []).forEach(function (d) { if (d && (d.url || d.data)) L.push({ label: d.label || d.key || 'Document', name: d.name || 'file', url: d.url || d.data, key: d.key }); });
    (Array.isArray(m.extraDocs) ? m.extraDocs : []).forEach(function (d) { (d && d.files || []).forEach(function (f) { if (f && f.url) L.push({ label: d.name || 'Document', name: f.name || 'file', url: f.url }); }); });
    if (m.photo) L.unshift({ label: 'Photo', name: 'photo', url: m.photo });
    return L;
  }
  function view(f) { if (typeof twViewFile === 'function') twViewFile(f.url, f.name); else window.open(f.url, '_blank'); }
  window.twCrewFiles = function (id) {
    var m = byId(id); if (!m) return; var L = allFiles(m);
    var o = $i('tw-crf'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'tw-crf'; o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:10100;padding:10px';
    o.innerHTML = '<div class="modal" style="max-width:480px;width:100%;max-height:90vh;overflow:auto;background:var(--s1,#fff);border-radius:16px;padding:18px"><div style="font-size:18px;font-weight:800;margin-bottom:8px">📎 ' + E(m.name) + ' — documents</div>'
      + (L.length ? L.map(function (f, i) { return '<div style="display:flex;align-items:center;gap:8px;padding:8px 4px;border-bottom:1px solid var(--b1)"><div style="flex:1;min-width:0"><b style="font-size:13px">' + E(f.label) + '</b><div style="font-size:11.5px;color:var(--t3);word-break:break-all">' + E(f.name) + '</div></div><button class="btn btn-primary btn-sm" data-i="' + i + '">👁 View</button></div>'; }).join('') : '<div style="color:var(--t3);padding:8px 0">No files uploaded yet.</div>')
      + '<div style="display:flex;justify-content:space-between;gap:8px;margin-top:12px"><button class="btn btn-outline" id="crf-up">⬆ Upload / manage</button><button class="btn btn-ghost" onclick="document.getElementById(\'tw-crf\').remove()">Close</button></div></div>';
    document.body.appendChild(o);
    [].forEach.call(o.querySelectorAll('[data-i]'), function (b) { b.onclick = function () { view(L[+b.getAttribute('data-i')]); }; });
    $i('crf-up').onclick = function () { o.remove(); try { twCrewProfile(id, 'docs'); } catch (e) {} };
  };
  /* cards */
  setInterval(function () {
    var p = $i('p-crew'); if (!p || !p.classList.contains('on')) return;
    p.querySelectorAll('.crew-card').forEach(function (card) {
      var ck = card.querySelector('[data-col="crew"][data-id]'), pb = card.querySelector('[data-tw-prof]');
      var id = ck ? ck.getAttribute('data-id') : null; if (!id) return; var m = byId(id); if (!m) return;
      var ad = card.querySelector('[data-tw-ad]');
      if (ad && !ad.dataset.twV) { ad.dataset.twV = 1; var a = (m.docs || []).filter(function (d) { return d && d.key === 'aadhaar' && (d.url || d.data); }).pop(); if (a) { ad.style.cursor = 'pointer'; ad.title = 'Open the Aadhaar file'; ad.textContent = '👁 Aadhaar file'; ad.onclick = function (e) { e.stopPropagation(); view({ url: a.url || a.data, name: a.name }); }; } }
      var dc = card.querySelector('[data-tw-dc]');
      if (dc && !dc.dataset.twV) { dc.dataset.twV = 1; dc.onclick = function (e) { e.stopPropagation(); twCrewFiles(id); }; dc.title = 'See and open all files'; }
      if (dc) { var n = allFiles(m).length; dc.textContent = '👁 ' + n + ' file' + (n === 1 ? '' : 's'); }
    });
  }, 1200);
  /* edit form */
  if (typeof openEdit === 'function') {
    var oE = openEdit;
    openEdit = window.openEdit = function (module, idx) {
      var r = oE.apply(this, arguments);
      try {
        if (module !== 'crew') return r;
        var m = typeof idx === 'number' ? DB.crew[idx] : (DB.crew || []).filter(function (c) { return c && (c.id === idx || c.name === idx); })[0] || DB.crew[parseInt(idx, 10)];
        var body = $i('edit-body'); if (!m || !body) return r;
        var L = allFiles(m);
        body.insertAdjacentHTML('beforeend', '<div class="fg" style="margin-top:6px"><label class="fl">📎 Uploaded documents</label><div style="display:flex;gap:6px;flex-wrap:wrap" id="ed-crfiles">' + L.map(function (f, i) { return '<button type="button" class="btn btn-outline btn-sm" data-i="' + i + '">👁 ' + E(f.label) + '</button>'; }).join('') + '<button type="button" class="btn btn-ghost btn-sm" id="ed-crup">⬆ Upload / manage</button></div></div>');
        [].forEach.call($i('ed-crfiles').querySelectorAll('[data-i]'), function (b) { b.onclick = function () { view(L[+b.getAttribute('data-i')]); }; });
        $i('ed-crup').onclick = function () { try { closeModal('m-edit'); } catch (e) {} try { twCrewProfile(m.id, 'docs'); } catch (e) {} };
      } catch (e) { console.warn('crew edit files', e); }
      return r;
    };
  }
})();

/* 3. Letterhead everywhere: one finder for all prints.
   Order: company header strip (letterheadImage / letterhead) → the full-page
   letterhead set on the Formats page (its top and bottom are used) → an
   image in the Letterhead Vault whose file name contains the company name. */
(function () {
  'use strict';
  function clean(u) { return u ? String(u).split('#')[0] : ''; }
  function isImg(f) { return f && f.data && (/^image\//.test(f.type || '') || /\.(png|jpe?g|webp)$/i.test(f.name || '')); }
  function words(n) { return String(n || '').toUpperCase().replace(/\b(PVT|PRIVATE|LTD|LIMITED|LLP|CO|COMPANY|M\/S|THE|AND)\b/g, ' ').split(/[^A-Z0-9]+/).filter(function (w) { return w.length >= 3; }); }
  /* 9.68.1: letterheads uploaded as PDF — page 1 is turned into a picture once (in the background) and kept on this device */
  function isPdf(u) { u = String(u || ''); return /^data:application\/pdf/i.test(u) || /\.pdf(\?|#|$)/i.test(u) || /%2[Ee]pdf\?|\.pdf%3F/i.test(u) || /\.pdf\?alt=media/i.test(u); }
  var LHC = window.__twLhImg = window.__twLhImg || {}, busy = {};
  function key(u) { var h = 0, s2 = String(u); for (var i = 0; i < s2.length; i += Math.max(1, Math.floor(s2.length / 4000))) h = (h * 31 + s2.charCodeAt(i)) | 0; return 'tw_lhimg_' + s2.length + '_' + h; }
  function cached(u) { if (LHC[u]) return LHC[u]; try { var v = localStorage.getItem(key(u)); if (v) { LHC[u] = v; return v; } } catch (e) {} return null; }
  function bytesOf(u) {
    if (/^data:/i.test(u)) { var b = atob(String(u).split(',')[1] || ''), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return Promise.resolve(a); }
    var p = typeof twDocBlob === 'function' ? twDocBlob(u) : fetch(u).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); });
    return p.then(function (b) { return b.arrayBuffer(); }).then(function (x) { return new Uint8Array(x); });
  }
  function renderPdf(u) {
    if (busy[u] || cached(u) || typeof pdfjsLib === 'undefined') return;
    busy[u] = 1;
    try { if (!pdfjsLib.GlobalWorkerOptions.workerSrc) pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js'; } catch (e) {}
    bytesOf(u).then(function (a) { return pdfjsLib.getDocument({ data: a }).promise; }).then(function (pdf) { return pdf.getPage(1); }).then(function (pg) {
      var v0 = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: 2000 / v0.width });
      var c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
      var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
      return pg.render({ canvasContext: x, viewport: vp }).promise.then(function () {
        var img = ''; try { img = c.toDataURL('image/webp', 0.9); } catch (e) {} if (!/^data:image\/webp/.test(img)) img = c.toDataURL('image/jpeg', 0.9);
        LHC[u] = img; try { localStorage.setItem(key(u), img); } catch (e) {}
      });
    }).catch(function (e) { busy[u] = 0; window.__twLhErr = (e && e.message) || String(e); console.warn('Letterhead PDF could not be read:', window.__twLhErr); });
  }
  /* any company picture (stamp, signature) that may be a PDF → a picture that can be printed */
  window.twImgOf = function (u) { u = clean(u); if (!u) return ''; if (isPdf(u)) { var c = cached(u); if (!c) renderPdf(u); return c || ''; } return u; };
  window.twLhPrepare = function () { (DB.companies || []).filter(Boolean).forEach(function (co) { [co.letterheadImage, co.letterhead, co.letterheadPage, co.stampImage, co.stamp, co.signatureImage, co.signature].forEach(function (u) { u = clean(u); if (u && isPdf(u)) renderPdf(u); }); }); };
  setTimeout(function () { try { twLhPrepare(); } catch (e) {} }, 4000);
  setInterval(function () { try { twLhPrepare(); } catch (e) {} }, 60000);
  window.twLhResolve = function (co) {
    if (!co) co = typeof getActiveOrFirstCompany === 'function' ? getActiveOrFirstCompany() : null;
    if (!co) return null;
    var strip = clean(co.letterheadImage || co.letterhead);
    if (strip && isPdf(strip)) { var pi = cached(strip); if (pi) return { kind: 'page', img: pi, top: +co.lhTopMm || 40, bottom: +co.lhBottomMm || 32, co: co }; renderPdf(strip); strip = ''; }
    if (strip) return { kind: 'strip', img: strip, co: co };
    var page = clean(co.letterheadPage);
    if (page && isPdf(page)) { page = cached(page) || (renderPdf(page), ''); }
    if (page) return { kind: 'page', img: page, top: +co.lhTopMm || 40, bottom: +co.lhBottomMm || 32, co: co };
    var W = words(co.name), files = ((DB.letterheadVault || {}).files || []).filter(isImg);
    var hit = W.length ? files.filter(function (f) { var n = String(f.name || '').toUpperCase(); return W.some(function (w) { return n.indexOf(w) >= 0; }); })[0] : null;
    if (!hit && files.length === 1 && (DB.companies || []).filter(Boolean).length === 1) hit = files[0];
    if (hit) return { kind: 'page', img: hit.data, top: 40, bottom: 32, co: co, fromVault: hit.name };
    return null;
  };
  /* top / bottom slice of a full-page letterhead, sized to the printable width (A4 210 mm) */
  function slice(img, mm, bottom) {
    var h = (mm * 0.87).toFixed(1);
    return '<div style="height:' + h + 'mm;overflow:hidden;position:relative;margin:' + (bottom ? '14px 0 0' : '0 0 12px') + '"><img src="' + img + '" style="width:100%;display:block;position:absolute;left:0;' + (bottom ? 'bottom:0' : 'top:0') + '" alt=""></div>';
  }
  window.twLhHeaderHtml = function (co) { var r = twLhResolve(co); if (!r) return ''; return r.kind === 'strip' ? '<div style="text-align:center;margin-bottom:12px"><img src="' + r.img + '" style="width:100%;max-height:150px;object-fit:contain" alt=""></div>' : slice(r.img, r.top, false); };
  window.twLhFooterHtml = function (co) { var r = twLhResolve(co); return r && r.kind === 'page' ? slice(r.img, r.bottom, true) : ''; };
  if (typeof generateCompanyLetterheadHeader === 'function') {
    var oH = generateCompanyLetterheadHeader;
    generateCompanyLetterheadHeader = window.generateCompanyLetterheadHeader = function (co) {
      if (!co && typeof getActiveOrFirstCompany === 'function') co = getActiveOrFirstCompany();
      var r = twLhResolve(co);
      if (r && r.kind === 'page') return slice(r.img, r.top, false);
      if (co && isPdf(clean(co.letterheadImage || co.letterhead))) { var c2 = Object.assign({}, co); delete c2.letterheadImage; delete c2.letterhead; try { toast('⏳ Letterhead is still being prepared — print again in a few seconds' + (window.__twLhErr ? ' (' + window.__twLhErr + ')' : ''), 'var(--warn)'); } catch (e) {} return oH.call(this, c2); }
      return oH.apply(this, arguments);
    };
  }
  if (typeof generateCompanyLetterheadFooter === 'function') {
    var oF = generateCompanyLetterheadFooter;
    generateCompanyLetterheadFooter = window.generateCompanyLetterheadFooter = function (co) {
      if (!co && typeof getActiveOrFirstCompany === 'function') co = getActiveOrFirstCompany();
      var r = twLhResolve(co);
      if (r && r.kind === 'page') return slice(r.img, r.bottom, true);
      return oF.apply(this, arguments);
    };
  }
})();
