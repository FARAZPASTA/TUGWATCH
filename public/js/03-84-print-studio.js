/* ═══════════════════════════════════════════════════════════════════════
   9.69 — Letterhead, stamp & signature on every printout ("no paper")
   1. 🖋 Letterhead & stamp settings per company (Companies page, and from
      the print bar): letterhead as FULL PAGE or HEADER STRIP, how much of
      the top / bottom to use (live preview), stamp, signature, signatory
      name & designation. Image or PDF files.
   2. A bar on top of EVERY TugWatch printout (not printed):
      company · ☑ letterhead · ☑ stamp · ☑ signature · size · "digitally
      signed" line · drag stamp/sign anywhere · 💾 Save as PDF · 🖨 Print.
   3. Permission: Master / Admin, or staff allowed under
      "🔏 stamp & signature" in their access (off unless given).
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function cos() { return (DB.companies || []).filter(Boolean); }
  function coById(id) { return cos().filter(function (c) { return c.id === id; })[0]; }
  function active() { try { return getActiveOrFirstCompany(); } catch (e) { return cos()[0]; } }
  function boss() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin')); }
  function canStamp() {
    if (boss()) return true;
    try { var a = twAccOf(CU.username); return !!(a && a.sens && a.sens.stamp === true); } catch (e) { return false; }
  }
  function img(u) { return typeof twImgOf === 'function' ? twImgOf(u) : (u || ''); }
  function clean(u) { return u ? String(u).split('#')[0] : ''; }

  /* ───────────── permission question in the access wizard (off unless given) ───────────── */
  try { if (typeof TW_ACC_SENSITIVE !== 'undefined' && !TW_ACC_SENSITIVE.some(function (q) { return q[0] === 'stamp'; })) TW_ACC_SENSITIVE.push(['stamp', '🔏 Can they put the company stamp & signature on documents?']); } catch (e) {}
  if (typeof twAccessWizard === 'function') {
    var oW = twAccessWizard;
    twAccessWizard = window.twAccessWizard = function () { try { var w = window.__twAccW; if (w && w.data && w.data.sens && w.data.sens.stamp !== true) w.data.sens.stamp = false; } catch (e) {} var r = oW.apply(this, arguments); try { var w2 = window.__twAccW; if (w2 && w2.data) { w2.data.sens = w2.data.sens || {}; if (w2.data.sens.stamp !== true) w2.data.sens.stamp = false; } } catch (e) {} return r; };
  }

  /* ───────────── letterhead: full page vs header strip ───────────── */
  var ASP = window.__twLhAspect = window.__twLhAspect || {};
  function aspect(u) { if (!u || ASP[u] !== undefined) return ASP[u]; ASP[u] = null; var i = new Image(); i.onload = function () { ASP[u] = i.naturalHeight / Math.max(1, i.naturalWidth); }; i.src = u; return null; }
  if (typeof twLhResolve === 'function') {
    var oR = twLhResolve;
    twLhResolve = window.twLhResolve = function (co) {
      var r = oR.apply(this, arguments); if (!r || !r.co) return r;
      var c = r.co;
      if (r.kind === 'strip') {
        var a = aspect(r.img), page = c.lhKind === 'page' || (c.lhKind !== 'strip' && a && a > 1.2);
        if (page) return { kind: 'page', img: r.img, top: +c.lhTopMm || 40, bottom: +c.lhBottomMm || 32, co: c };
      }
      if (r.kind === 'page') { r.top = +c.lhTopMm || r.top || 40; r.bottom = c.lhBottomMm != null && c.lhBottomMm !== '' ? +c.lhBottomMm : (r.bottom || 32); }
      return r;
    };
    setTimeout(function () { cos().forEach(function (c) { var u = clean(c.letterheadImage || c.letterhead); if (u && !/\.pdf|application\/pdf/i.test(u)) aspect(u); }); }, 3000);
  }
  /* mark letterhead blocks so the print bar can switch / change them */
  [['generateCompanyLetterheadHeader', 'tw-lh-h'], ['generateCompanyLetterheadFooter', 'tw-lh-f'], ['twLhHeaderHtml', 'tw-lh-h'], ['twLhFooterHtml', 'tw-lh-f']].forEach(function (p) {
    var f = window[p[0]]; if (typeof f !== 'function') return;
    var w = function (co) {
      var h = f.apply(this, arguments); if (!h || /class="tw-lh-[hf]"/.test(h.slice(0, 40))) return h;
      if (!co) co = active();
      return '<div class="' + p[1] + '" data-co="' + E(co && co.id || '') + '">' + h + '</div>';
    };
    window[p[0]] = w;
    try { if (p[0] === 'generateCompanyLetterheadHeader') generateCompanyLetterheadHeader = w; if (p[0] === 'generateCompanyLetterheadFooter') generateCompanyLetterheadFooter = w; } catch (e) {}
  });
  function headHtml(co) { var r = typeof twLhResolve === 'function' ? twLhResolve(co) : null; if (!r) return ''; return typeof twLhHeaderHtml === 'function' ? twLhHeaderHtml(co) : ''; }
  function footHtml(co) { return typeof twLhFooterHtml === 'function' ? twLhFooterHtml(co) : ''; }

  /* ───────────── 1. settings per company ───────────── */
  window.twLhSettings = function (coId) {
    if (!boss()) { uiAlert('Only the Master / Admin can change the letterhead, stamp and signature.'); return; }
    var co = coById(coId) || active(); if (!co) { uiAlert('Add a company first.'); return; }
    var o = $i('tw-lhs'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'tw-lhs'; o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:150500;padding:10px';
    var st = { kind: co.lhKind || '', top: +co.lhTopMm || 40, bot: co.lhBottomMm != null && co.lhBottomMm !== '' ? +co.lhBottomMm : 32 };
    function lhSrc() { var r = typeof twLhResolve === 'function' ? twLhResolve(co) : null; return r ? r.img : ''; }
    function slot(label, key, hint) {
      var u = clean(co[key]), pic = img(u);
      return '<div style="border:1px solid var(--b1);border-radius:10px;padding:8px;text-align:center"><div style="font-weight:700;font-size:12.5px;margin-bottom:4px">' + label + '</div>'
        + '<div style="height:90px;display:flex;align-items:center;justify-content:center;background:repeating-conic-gradient(#f1f5f9 0% 25%,#fff 0% 50%) 50%/14px 14px;border-radius:8px">' + (pic ? '<img src="' + E(pic) + '" style="max-height:84px;max-width:100%;object-fit:contain">' : '<span style="font-size:11.5px;color:var(--t3)">' + (u ? '⏳ preparing…' : 'none') + '</span>') + '</div>'
        + '<label class="btn btn-outline btn-sm" style="cursor:pointer;margin-top:6px">⬆ ' + (u ? 'Replace' : 'Upload') + '<input type="file" data-k="' + key + '" accept="image/*,.pdf" style="display:none"></label>' + (u ? ' <button class="btn btn-ghost btn-sm" data-x="' + key + '" style="color:var(--err)">✕</button>' : '')
        + '<div style="font-size:10.5px;color:var(--t3);margin-top:3px">' + hint + '</div></div>';
    }
    function draw() {
      var src = lhSrc(), page = st.kind === 'page' || (st.kind !== 'strip' && src && (ASP[src] || 0) > 1.2) || /application\/pdf|\.pdf/i.test(clean(co.letterheadImage || co.letterhead || co.letterheadPage));
      o.innerHTML = '<div class="modal" style="max-width:860px;width:100%;max-height:94vh;overflow:auto;background:var(--s1,#fff);border-radius:16px;padding:18px">'
        + '<div style="display:flex;align-items:center;gap:8px"><div style="font-size:18px;font-weight:800;flex:1">🖋 Letterhead, stamp & signature</div><select class="fi" id="lhs-co" style="max-width:260px">' + cos().map(function (c) { return '<option value="' + E(c.id) + '"' + (c.id === co.id ? ' selected' : '') + '>' + E(c.name) + '</option>'; }).join('') + '</select></div>'
        + '<div style="display:grid;grid-template-columns:minmax(0,1fr) 250px;gap:14px;margin-top:12px">'
        + '<div><div style="font-weight:700;font-size:13px;margin-bottom:6px">📜 Letterhead</div>'
        + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px"><label class="btn btn-outline btn-sm" style="cursor:pointer">⬆ ' + (src ? 'Replace letterhead' : 'Upload letterhead') + ' (image or PDF)<input type="file" data-k="letterheadImage" accept="image/*,.pdf" style="display:none"></label>'
        + '<select class="fi" id="lhs-kind" style="max-width:250px"><option value=""' + (!st.kind ? ' selected' : '') + '>Automatic</option><option value="page"' + (st.kind === 'page' ? ' selected' : '') + '>Full A4 page (top + bottom used)</option><option value="strip"' + (st.kind === 'strip' ? ' selected' : '') + '>Header strip only</option></select></div>'
        + (page ? '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12.5px"><label>Top part used: <b id="lhs-tv">' + st.top + ' mm</b><input type="range" id="lhs-top" min="10" max="90" value="' + st.top + '" style="width:100%"></label><label>Bottom part used: <b id="lhs-bv">' + st.bot + ' mm</b><input type="range" id="lhs-bot" min="0" max="70" value="' + st.bot + '" style="width:100%"></label></div>' : '')
        + '<div style="font-size:11.5px;color:var(--t3);margin:4px 0">' + (page ? 'Red lines show what prints at the top and bottom of every page — move the sliders until the lines sit just below the header and just above the footer.' : 'The whole picture prints at the top of every document.') + '</div>'
        + '<div style="position:relative;border:1px solid var(--b2);border-radius:6px;overflow:hidden;background:#fff;' + (page ? 'aspect-ratio:210/297' : 'min-height:60px') + '">' + (src ? '<img src="' + E(src) + '" style="width:100%;display:block' + (page ? ';height:100%;object-fit:fill' : '') + '">' : '<div style="padding:30px;text-align:center;color:var(--t3)">' + (clean(co.letterheadImage || co.letterhead || co.letterheadPage) ? '⏳ Preparing the letterhead… If this stays, upload the PDF again with the button above — it is turned into a picture automatically.' : 'No letterhead yet') + '</div>')
        + (page && src ? '<div id="lhs-tl" style="position:absolute;left:0;right:0;top:' + (st.top / 297 * 100) + '%;border-top:2px dashed #dc2626"></div><div id="lhs-bl" style="position:absolute;left:0;right:0;bottom:' + (st.bot / 297 * 100) + '%;border-top:2px dashed #dc2626"></div>' : '') + '</div></div>'
        + '<div style="display:flex;flex-direction:column;gap:8px">' + slot('🔏 Stamp / seal', 'stampImage', 'PNG with see-through background looks best') + slot('✍️ Signature', 'signatureImage', 'Sign on white paper, photo, crop')
        + '<div class="fg" style="margin:0"><label class="fl">Signatory name</label><input class="fi" id="lhs-sn" value="' + E(co.signName || '') + '" placeholder="e.g. Faraz …"></div><div class="fg" style="margin:0"><label class="fl">Designation</label><input class="fi" id="lhs-sd" value="' + E(co.signDesig || '') + '" placeholder="e.g. Director / Authorized Signatory"></div><label style="display:flex;gap:6px;align-items:center;font-size:12.5px"><input type="checkbox" id="lhs-bank"' + (co.lhShowBank ? ' checked' : '') + '> Show bank details at the bottom of letters</label></div></div>'
        + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px"><span id="lhs-msg" style="flex:1;font-size:12.5px;color:var(--t3)"></span><button class="btn btn-ghost" id="lhs-close">Close</button><button class="btn btn-primary" id="lhs-save">💾 Save</button></div></div>';
      $i('lhs-co').onchange = function () { o.remove(); twLhSettings(this.value); };
      $i('lhs-kind').onchange = function () { st.kind = this.value; draw(); };
      var t = $i('lhs-top'), b = $i('lhs-bot');
      if (t) t.oninput = function () { st.top = +t.value; $i('lhs-tv').textContent = st.top + ' mm'; var l = $i('lhs-tl'); if (l) l.style.top = (st.top / 297 * 100) + '%'; };
      if (b) b.oninput = function () { st.bot = +b.value; $i('lhs-bv').textContent = st.bot + ' mm'; var l = $i('lhs-bl'); if (l) l.style.bottom = (st.bot / 297 * 100) + '%'; };
      [].forEach.call(o.querySelectorAll('input[type=file][data-k]'), function (inp) {
        inp.onchange = function () {
          var f = inp.files[0], k = inp.getAttribute('data-k'); if (!f) return;
          $i('lhs-msg').textContent = '⏳ Uploading ' + f.name + '…';
          uploadAttachment(f, 'companies/' + co.id + '/branding', function (r) {
            if (!r || !r.url) { $i('lhs-msg').textContent = '❌ Upload failed'; return; }
            co[k] = r.url; if (k === 'letterheadImage') { delete co.letterhead; delete co.letterheadPage; }
            saveDB(); try { audit('Company ' + co.name + ': ' + k.replace('Image', '') + ' updated', 'var(--accent)'); } catch (e) {}
            try { twLhPrepare(); } catch (e) {} aspect(r.url);
            $i('lhs-msg').textContent = '✅ Uploaded'; setTimeout(draw, 1200); setTimeout(draw, 4000);
          });
        };
      });
      [].forEach.call(o.querySelectorAll('[data-x]'), function (x) { x.onclick = function () { if (!confirm('Remove this picture?')) return; delete co[x.getAttribute('data-x')]; saveDB(); draw(); }; });
      $i('lhs-close').onclick = function () { o.remove(); };
      $i('lhs-save').onclick = function () {
        co.lhKind = st.kind; co.lhTopMm = st.top; co.lhBottomMm = st.bot; co.signName = ($i('lhs-sn').value || '').trim(); co.signDesig = ($i('lhs-sd').value || '').trim(); co.lhShowBank = !!($i('lhs-bank') && $i('lhs-bank').checked);
        saveDB(); try { audit('Letterhead settings saved for ' + co.name, 'var(--accent)'); } catch (e) {}
        toast('✅ Saved', 'var(--ok)'); o.remove();
      };
    }
    document.body.appendChild(o); draw();
    if (!lhSrc()) { try { twLhPrepare(); } catch (e) {} setTimeout(function () { if ($i('tw-lhs')) draw(); }, 2500); }
  };
  /* button on every company card */
  setInterval(function () {
    if (!boss()) return;
    document.querySelectorAll('button[onclick*="previewCompanyLetterhead("]').forEach(function (b) {
      if (b.parentNode.querySelector('.tw-lhs-btn')) return;
      var id = (b.getAttribute('onclick').match(/previewCompanyLetterhead\('([^']+)'/) || [])[1]; if (!id) return;
      var n = document.createElement('button'); n.className = b.className + ' tw-lhs-btn'; n.style.cssText = b.getAttribute('style') || ''; n.innerHTML = '🖋 Letterhead & stamp';
      n.onclick = function (e) { e.stopPropagation(); twLhSettings(id); }; b.parentNode.insertBefore(n, b.nextSibling);
    });
  }, 1500);

  /* ───────────── 2. the print bar on every printout ───────────── */
  var oOpen = window.open;
  window.open = function (url) {
    var w = oOpen.apply(window, arguments);
    try { if (w && (!url || url === 'about:blank')) watch(w); } catch (e) {}
    return w;
  };
  function ask() { try { return localStorage.getItem('tw_print_ask') !== '0'; } catch (e) { return true; } }
  function watch(w) {
    var op = w.print ? w.print.bind(w) : null;
    w.__twRealPrint = op;
    try { w.print = function () { if (w.__twGo || !ask()) { setup(w); return op && op(); } w.__twWant = true; setup(w); var tb = w.document.getElementById('tw-pbar'); if (tb) { tb.classList.add('pulse'); setTimeout(function () { tb.classList.remove('pulse'); }, 1500); } }; } catch (e) {}
    var n = 0, t = setInterval(function () {
      n++; var d; try { d = w.document; } catch (e) { clearInterval(t); return; }
      if (w.closed || n > 80) { clearInterval(t); return; }
      if (d && d.body && d.body.children.length && (d.readyState === 'complete' || n > 6)) { clearInterval(t); setup(w); }
    }, 150);
  }
  function setup(w) {
    var d = w.document; if (!d || !d.body || d.getElementById('tw-pbar')) return;
    if (!/TugWatch|tw-lh-|Challan|Invoice|Letter|Report|Certificate|Crew|Vessel|Quotation|Order|List|Print/i.test((d.title || '') + d.body.innerHTML.slice(0, 4000)) && d.body.innerText.length < 20) return;
    var hasLh = !!d.querySelector('.tw-lh-h');
    var coId = (d.querySelector('.tw-lh-h') || {}).getAttribute ? d.querySelector('.tw-lh-h').getAttribute('data-co') : '';
    var co = coById(coId) || (typeof twGuessDocCo === 'function' ? twGuessDocCo(d) : null) || active(); if (!co) co = {};
    var allowed = canStamp();
    var css = d.createElement('style');
    css.textContent = '#tw-pbar{position:sticky;top:0;z-index:99999;display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:#0f172a;color:#fff;padding:8px 12px;font:13px/1.3 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.25)}'
      + '#tw-pbar select,#tw-pbar button{font:inherit;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#fff;padding:5px 9px;cursor:pointer}#tw-pbar button.p{background:#2563eb;border-color:#2563eb;font-weight:700}#tw-pbar button.g{background:#16a34a;border-color:#16a34a;font-weight:700}'
      + '#tw-pbar label{display:inline-flex;gap:4px;align-items:center;cursor:pointer;white-space:nowrap}#tw-pbar input[type=checkbox]{width:16px;height:16px}#tw-pbar .dis{opacity:.45}#tw-pbar.pulse{animation:twp 0.5s 3}@keyframes twp{50%{background:#2563eb}}'
      + '.tw-ss{position:absolute;z-index:9990;cursor:move;user-select:none;touch-action:none;text-align:center}.tw-ss img{pointer-events:none;display:inline-block;vertical-align:bottom}.tw-ss .tw-ss-t{font:600 11px/1.25 Arial,sans-serif;color:#111;margin-top:2px}.tw-ss:hover{outline:1px dashed #2563eb}'
      + '.tw-dsign{font:10.5px Arial,sans-serif;color:#334155;border-top:1px solid #cbd5e1;margin-top:10px;padding-top:4px}'
      + '@media print{#tw-pbar,.tw-pbar-sp{display:none!important}.tw-ss:hover{outline:none}}';
    d.head.appendChild(css);
    var bar = d.createElement('div'); bar.id = 'tw-pbar';
    bar.innerHTML = '<b style="margin-right:4px">🖨 TugWatch print</b>'
      + '<select id="twp-co" title="Company letterhead">' + cos().map(function (c) { return '<option value="' + E(c.id) + '"' + (c.id === co.id ? ' selected' : '') + '>' + E(c.name) + '</option>'; }).join('') + '</select>'
      + '<label><input type="checkbox" id="twp-lh"' + (hasLh ? ' checked' : '') + '> Letterhead</label>'
      + '<label class="' + (allowed ? '' : 'dis') + '" title="' + (allowed ? '' : 'Ask the Master for stamp & signature rights') + '"><input type="checkbox" id="twp-st"' + (allowed ? '' : ' disabled') + '> 🔏 Stamp</label>'
      + '<label class="' + (allowed ? '' : 'dis') + '"><input type="checkbox" id="twp-sg"' + (allowed ? '' : ' disabled') + '> ✍️ Signature</label><select id="twp-who" title="Who signs" style="display:none"></select>'
      + '<label title="Size of stamp & signature">Size <input type="range" id="twp-sz" min="50" max="200" value="100" style="width:80px"></label>'
      + '<label class="' + (allowed ? '' : 'dis') + '" title="Adds a line: digitally signed by … on …"><input type="checkbox" id="twp-ds"' + (allowed ? '' : ' disabled') + '> Digitally-signed line</label>'
      + (boss() ? '<button id="twp-set" title="Letterhead, stamp & signature settings">⚙️</button>' : '')
      + '<span style="flex:1"></span><label title="Show this bar before printing"><input type="checkbox" id="twp-ask"' + (ask() ? ' checked' : '') + '> Ask first</label>'
      + '<button class="g" id="twp-xls" title="Tables of this document as an Excel file">📊 Excel</button><button class="g" id="twp-pdf">💾 Save as PDF</button><button class="p" id="twp-print">🖨 Print</button>';
    d.body.insertBefore(bar, d.body.firstChild);
    /* the document goes into its own frame; stamp & signature are placed inside it, so they print exactly where they are dropped */
    var doc = d.createElement('div'); doc.id = 'tw-doc'; doc.style.position = 'relative';
    while (bar.nextSibling) doc.appendChild(bar.nextSibling);
    d.body.appendChild(doc);
    var $ = function (id) { return d.getElementById(id); };
    var curCo = function () { return coById($('twp-co').value) || co; };
    function setLh(on) {
      d.querySelectorAll('.tw-lh-h,.tw-lh-f').forEach(function (x) { x.remove(); });
      if (!on) return;
      var c = curCo(), h = headHtml(c), f = footHtml(c);
      if (!h) { $('twp-lh').checked = false; if (c && (c.letterheadImage || c.letterhead || c.letterheadPage)) w.alert('The letterhead is still being prepared — try again in a few seconds.'); else w.alert('No letterhead for ' + (c.name || 'this company') + ' yet. Add it with ⚙️.'); return; }
      var hw = d.createElement('div'); hw.innerHTML = h; var hn = hw.firstElementChild; if (hn && !hn.classList.contains('tw-lh-h')) { var x = d.createElement('div'); x.className = 'tw-lh-h'; x.appendChild(hn); hn = x; }
      doc.insertBefore(hn, doc.firstChild);
      if (f) { var fw = d.createElement('div'); fw.innerHTML = f; var fn = fw.firstElementChild; if (fn) { if (!fn.classList.contains('tw-lh-f')) { var y = d.createElement('div'); y.className = 'tw-lh-f'; y.appendChild(fn); fn = y; } var np = doc.querySelector('.np, button[onclick*="print()"]'); var anchor = np ? np.closest('div') : null; if (anchor && anchor.parentNode === doc) doc.insertBefore(fn, anchor); else doc.appendChild(fn); } }
    }
    function block() {
      var b = d.getElementById('tw-ss'), c = curCo(), wantSt = $('twp-st').checked, wantSg = $('twp-sg').checked, k = +$('twp-sz').value / 100;
      if (!wantSt && !wantSg) { if (b) b.remove(); return; }
      var sigs = typeof twSigsOf === 'function' ? twSigsOf(c) : [], who = sigs.filter(function (x) { return x.id === ($('twp-who') || {}).value; })[0] || sigs[0] || { img: c.signatureImage || c.signature, name: c.signName, desig: c.signDesig };
      var st = img(c.stampImage || c.stamp), sg = img(who.img);
      if (wantSt && !st && (c.stampImage || c.stamp)) w.alert('The stamp is still being prepared — try again in a few seconds.');
      if (!b) {
        b = d.createElement('div'); b.id = 'tw-ss'; b.className = 'tw-ss'; doc.appendChild(b);
        var pos = place(); b.style.left = pos.x + 'px'; b.style.top = pos.y + 'px'; b.__slot = pos.slot; drag(b);
      }
      b.innerHTML = (wantSt && st ? '<img src="' + E(st) + '" style="height:' + Math.round(95 * k) + 'px;margin-right:6px">' : '') + (wantSg && sg ? '<span style="display:inline-block"><img src="' + E(sg) + '" style="height:' + Math.round(55 * k) + 'px">' + ((who.name || who.desig) && !b.__slot ? '<div class="tw-ss-t">' + E(who.name || '') + (who.desig ? '<br><span style="font-weight:400">' + E(who.desig) + '</span>' : '') + '</div>' : '') + '</span>' : '');
      if (b.__slot && !b.__moved) { var fit = function () { var sl = doc.querySelector('.tw-sign-slot'); if (!sl || b.__moved) return; var rs = sl.getBoundingClientRect(), bs = doc.getBoundingClientRect(), bb = b.getBoundingClientRect(); b.style.left = (rs.left - bs.left + Math.max(0, (rs.width - bb.width) / 2)) + 'px'; b.style.top = (rs.top - bs.top + Math.max(0, (rs.height - bb.height) / 2)) + 'px'; }; fit(); [].forEach.call(b.querySelectorAll('img'), function (im) { if (!im.complete) im.onload = fit; }); }
      if (!b.innerHTML) { b.remove(); if ((wantSt && !(c.stampImage || c.stamp)) || (wantSg && !(c.signatureImage || c.signature))) w.alert('No ' + (wantSt && !(c.stampImage || c.stamp) ? 'stamp' : 'signature') + ' for ' + (c.name || 'this company') + ' yet' + (boss() ? ' — add it with ⚙️.' : ' — ask the Master to add it.')); }
    }
    function place() {
      var slot = doc.querySelector('.tw-sign-slot');
      if (slot) { var rs = slot.getBoundingClientRect(), bs = doc.getBoundingClientRect(); return { x: rs.left - bs.left + 6, y: rs.top - bs.top + 2, slot: true }; }
      var re = /authori[sz]ed\s+signatory|for\s+and\s+on\s+behalf|yours\s+(faithfully|sincerely|truly)|signature|issued\s+by/i, best = null;
      [].forEach.call(doc.querySelectorAll('td,div,p,span,b'), function (el) { if (el.closest('#tw-ss') || el.children.length > 3) return; if (re.test(el.textContent || '') && (el.textContent || '').length < 80) best = el; });
      var br = doc.getBoundingClientRect();
      if (best) {
        var row = best; while (row.parentElement && row.parentElement !== doc && /flex|grid/.test(getComputedStyle(row.parentElement).display)) row = row.parentElement;
        if (row.tagName === 'TD' || row.tagName === 'TH') { row.classList.add('tw-sign-slot'); if (row.offsetHeight < 80) row.style.height = '90px'; var rt = row.getBoundingClientRect(); return { x: rt.left - br.left + 6, y: rt.top - br.top + 2, slot: true }; }
        var sp = d.createElement('div'); sp.className = 'tw-sign-slot tw-sign-made'; sp.style.cssText = 'height:100px;width:300px;max-width:100%;margin-top:6px';
        row.parentNode.insertBefore(sp, row); var rs2 = sp.getBoundingClientRect(); return { x: rs2.left - br.left + 6, y: rs2.top - br.top + 2, slot: true };
      }
      return { x: Math.max(4, doc.clientWidth - 300), y: Math.max(20, doc.scrollHeight - 240) };
    }
    function drag(el) {
      var sx, sy, ox, oy, on = false;
      el.addEventListener('pointerdown', function (e) { on = true; el.__moved = true; sx = e.clientX; sy = e.clientY; ox = parseFloat(el.style.left) || 0; oy = parseFloat(el.style.top) || 0; el.setPointerCapture(e.pointerId); e.preventDefault(); });
      el.addEventListener('pointermove', function (e) { if (!on) return; el.style.left = (ox + e.clientX - sx) + 'px'; el.style.top = (oy + e.clientY - sy) + 'px'; });
      el.addEventListener('pointerup', function () { on = false; });
    }
    function dsLine() {
      var x = d.getElementById('tw-dsign'); if (x) x.remove(); if (!$('twp-ds').checked) return;
      var c = curCo(), now = new Date();
      x = d.createElement('div'); x.id = 'tw-dsign'; x.className = 'tw-dsign';
      var w2 = (typeof twSigsOf === 'function' ? twSigsOf(c) : []).filter(function (x) { return x.id === ($('twp-who') || {}).value; })[0];
      x.textContent = '✔ Digitally signed for ' + (c.name || '') + ' by ' + (w2 && w2.name ? w2.name : (window.CU ? (CU.name || CU.username) : '')) + ((w2 ? w2.desig : c.signDesig) ? ' (' + (w2 ? w2.desig : c.signDesig) + ')' : '') + ' on ' + now.toLocaleDateString('en-IN') + ' ' + now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) + '. Ref ' + Math.random().toString(36).slice(2, 8).toUpperCase() + '.';
      var f = doc.querySelector('.tw-lh-f'); if (f && f.parentNode === doc) doc.insertBefore(x, f); else doc.appendChild(x);
    }
    function remember() { try { localStorage.setItem('tw_print_opts', JSON.stringify({ st: $('twp-st').checked, sg: $('twp-sg').checked, ds: $('twp-ds').checked, sz: $('twp-sz').value })); } catch (e) {} }
    if (doc.querySelector('.tw-sign-slot')) $('twp-sz').value = 70;
    $('twp-lh').onchange = function () { setLh(this.checked); };
    function fillWho() { var sel = $('twp-who'); if (!sel) return; var L = typeof twSigsOf === 'function' ? twSigsOf(curCo()) : []; sel.innerHTML = L.map(function (x) { return '<option value="' + E(x.id) + '">' + E((x.name || 'Signatory') + (x.desig ? ' — ' + x.desig : '')) + '</option>'; }).join(''); sel.style.display = L.length > 1 ? '' : 'none'; }
    fillWho(); $('twp-who').onchange = function () { block(); };
    var prevCo = co;
    $('twp-co').onchange = function () { var nc = curCo(); try { if (typeof twSwapCoText === 'function') twSwapCoText(doc, prevCo, nc); } catch (e) {} prevCo = nc; fillWho(); if ($('twp-lh').checked) setLh(true); var ob = d.getElementById('tw-ss'); if (ob && !ob.__moved) ob.remove(); block(); dsLine(); };
    if ($('twp-xls')) { if (!doc.querySelector('table')) $('twp-xls').style.display = 'none'; $('twp-xls').onclick = function () { try { window.twDocExcel(d, doc, curCo()); } catch (e) { w.alert('Excel could not be made: ' + (e && e.message)); } }; }
    $('twp-st').onchange = $('twp-sg').onchange = $('twp-sz').oninput = function () { var b = d.getElementById('tw-ss'); if (b && this.id === 'twp-sz') b.__moved = b.__moved || false; block(); remember(); };
    $('twp-ds').onchange = function () { dsLine(); remember(); };
    if (allowed) { try { var po = JSON.parse(localStorage.getItem('tw_print_opts') || '{}'); if (po.sz && !doc.querySelector('.tw-sign-slot')) $('twp-sz').value = po.sz; if (po.st) $('twp-st').checked = true; if (po.sg) $('twp-sg').checked = true; if (po.ds) $('twp-ds').checked = true; if (po.st || po.sg) setTimeout(block, 300); if (po.ds) dsLine(); } catch (e) {} }
    $('twp-ask').onchange = function () { try { localStorage.setItem('tw_print_ask', this.checked ? '1' : '0'); } catch (e) {} };
    if ($('twp-set')) $('twp-set').onclick = function () { try { window.focus(); } catch (e) {} twLhSettings(curCo().id); };
    function go(pdf) {
      var used = [$('twp-lh').checked && 'letterhead', $('twp-st').checked && 'stamp', $('twp-sg').checked && 'signature', $('twp-ds').checked && 'digitally-signed line'].filter(Boolean);
      if ($('twp-st').checked || $('twp-sg').checked) { try { audit('Document ' + (pdf ? 'saved as PDF' : 'printed') + ' with ' + used.join(', ') + ' (' + (curCo().name || '') + '): ' + (d.title || 'document'), 'var(--accent)'); } catch (e) {} }
      if (pdf) {
        var tip = d.getElementById('tw-pdftip');
        if (!tip) { tip = d.createElement('div'); tip.id = 'tw-pdftip'; tip.className = 'tw-pbar-sp'; tip.style.cssText = 'position:fixed;top:56px;right:12px;z-index:99999;background:#16a34a;color:#fff;padding:10px 14px;border-radius:10px;font:13px system-ui;box-shadow:0 6px 20px rgba(0,0,0,.25);max-width:300px'; tip.innerHTML = 'In the window that opens, set <b>Destination</b> to <b>“Save as PDF”</b> and press <b>Save</b>. No paper used ✓'; d.body.appendChild(tip); setTimeout(function () { tip.remove(); }, 9000); }
      }
      w.__twGo = true; setTimeout(function () { try { (w.__twRealPrint || w.print)(); } finally { w.__twGo = false; } }, pdf ? 600 : 50);
    }
    $('twp-pdf').onclick = function () { go(true); };
    $('twp-print').onclick = function () { go(false); };
    if (w.__twWant) { bar.classList.add('pulse'); }
  }
})();
