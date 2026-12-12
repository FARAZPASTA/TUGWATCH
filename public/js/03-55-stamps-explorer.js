/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.45 — Letterhead, Signatures & Stamps page in the Document Vault style:
   folders on the left (Signatures, each company, Other files, Staff access), a list with
   preview, type, added by / date, 👁 view, ⬇ download and ⋯ (rename, make main stamp, delete).
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function boss() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin')); }
  function cos() { return (DB.companies || []).filter(Boolean); }
  function sigs() { return (Array.isArray(DB.signatures) ? DB.signatures : []).filter(Boolean); }
  function uidX() { return typeof uid === 'function' ? uid() : '_' + Math.random().toString(36).slice(2, 9); }
  function fdt(x) { if (!x) return '—'; try { var d = typeof x === 'number' ? new Date(x) : new Date(String(x).length === 10 ? x + 'T00:00:00' : x); return isNaN(d) ? String(x).slice(0, 10) : fmtDate(d.toISOString().slice(0, 10)); } catch (e) { return '—'; } }
  function kindOf(u, t) { var p = String(u || ''); try { var m = p.match(/\/o\/([^?]+)/); if (m) p = decodeURIComponent(m[1]); } catch (e) {} if (/^data:image/.test(p) || /image\//.test(t || '') || /\.(png|jpe?g|webp|gif|svg)$/i.test(p)) return 'img'; if (/^data:application\/pdf/.test(p) || /pdf/.test(t || '') || /\.pdf$/i.test(p)) return 'pdf'; if (/\.docx?$/i.test(p) || /word/.test(t || '')) return 'doc'; return 'file'; }
  function save(col) { try { saveDB(); } catch (e) {} try { if (typeof syncCollectionToCloud === 'function') syncCollectionToCloud(col); } catch (e) {} }
  var S = window.__twLS = window.__twLS || { f: 'sig', q: '' };

  function items(f) {
    var out = [];
    if (f === 'sig') sigs().forEach(function (s) { out.push({ id: s.id, kind: 'Signature', name: s.name + (s.desig ? ' — ' + s.desig : ''), src: s.img, by: s._by, at: s._ts || s.at, ref: { t: 'sig', id: s.id } }); });
    else if (f.indexOf('co:') === 0) {
      var c = cos().filter(function (x) { return x.id === f.slice(3); })[0]; if (!c) return out;
      var lh = c.letterheadImage || c.letterhead; if (lh) out.push({ id: 'lh', kind: 'Letterhead', name: c.name + ' letterhead', src: lh, ref: { t: 'lh', co: c.id } });
      if (c.logo) out.push({ id: 'logo', kind: 'Logo', name: c.name + ' logo', src: c.logo, ref: { t: 'logo', co: c.id } });
      var main = c.stampImage || c.stamp; if (main) out.push({ id: 'main', kind: 'Stamp', name: 'Company stamp (main)', src: main, main: true, ref: { t: 'stamp', co: c.id, id: 'main' } });
      (c.extraStamps || []).filter(Boolean).forEach(function (s) { out.push({ id: s.id, kind: 'Stamp', name: s.name, src: s.img, by: s.by, at: s.at, ref: { t: 'stamp', co: c.id, id: s.id } }); });
    } else if (f === 'files') ((DB.letterheadVault || {}).files || []).filter(Boolean).forEach(function (x, i) { out.push({ id: 'f' + i, kind: kindOf(x.data, x.type) === 'img' ? 'Picture' : 'File', name: x.name, src: x.data, at: x.added, size: x.size, ref: { t: 'file', i: i } }); });
    return out;
  }
  function counts() { var c = { sig: sigs().length, files: ((DB.letterheadVault || {}).files || []).filter(Boolean).length }; cos().forEach(function (x) { c['co:' + x.id] = items('co:' + x.id).length; }); return c; }

  function badge(it) {
    var k = kindOf(it.src);
    if (k === 'img') return '<div class="tvx-ft" style="background:#fff;border:1px solid var(--b2);overflow:hidden;padding:2px"><img src="' + E(it.src) + '" style="max-width:100%;max-height:100%;object-fit:contain"></div>';
    var m = { pdf: ['PDF', '#dc2626'], doc: ['DOC', '#2563eb'], file: ['FILE', '#64748b'] }[k];
    return '<div class="tvx-ft" style="background:' + m[1] + '">' + m[0] + '</div>';
  }
  function row(it, i) {
    var canA = boss(), r = JSON.stringify(it.ref).replace(/"/g, '&quot;');
    var col = { Signature: '#7c3aed', Stamp: '#b45309', Letterhead: '#1877f2', Logo: '#0891b2', Picture: '#64748b', File: '#64748b' }[it.kind] || '#64748b';
    var menu = '';
    if (canA) {
      menu = '<button class="tvx-ib" title="More" onclick="event.stopPropagation();tvxMenu(this)">⋯</button><div class="tvx-menu">'
        + (it.ref.t === 'sig' || (it.ref.t === 'stamp' && !it.main) ? '<button onclick="tvxCloseMenus();twLsRename(' + r + ')">✏️ Rename</button>' : '')
        + (it.ref.t === 'stamp' && !it.main ? '<button onclick="tvxCloseMenus();twLsMain(' + r + ')">⭐ Make this the main stamp</button>' : '')
        + (it.ref.t === 'lh' || it.ref.t === 'logo' || it.main ? '<button onclick="tvxCloseMenus();twLsReplace(' + r + ')">⬆ Replace…</button>' : '')
        + '<button class="del" style="color:#dc2626" onclick="tvxCloseMenus();twLsDelete(' + r + ')">🗑 Delete</button></div>';
    }
    return '<div class="tvx-row">' + badge(it)
      + '<div class="tvx-name"><b title="Open" onclick="twLsOpen(' + r + ')">' + E(it.name) + (it.main ? ' ⭐' : '') + '</b><small>' + E([it.by, it.size ? Math.round(it.size / 1024) + ' KB' : ''].filter(Boolean).join(' · ') || ' ') + '</small></div>'
      + '<div class="c-iss"><span class="tvx-exp" style="background:' + col + '1a;color:' + col + '">' + E(it.kind) + '</span></div>'
      + '<div class="c-exp" style="font-size:12px;color:var(--t2)">' + fdt(it.at) + '</div>'
      + '<div class="tvx-act"><button class="tvx-ib" title="View" onclick="twLsOpen(' + r + ')">👁</button><button class="tvx-ib" title="Download" onclick="twLsDl(' + r + ')">⬇</button>' + menu + '</div></div>';
  }
  function find(ref) {
    if (ref.t === 'sig') { var s = sigs().filter(function (x) { return x.id === ref.id; })[0]; return s && { src: s.img, name: (s.name || 'Signature') + '.png' }; }
    if (ref.t === 'file') { var f = ((DB.letterheadVault || {}).files || [])[ref.i]; return f && { src: f.data, name: f.name }; }
    var c = cos().filter(function (x) { return x.id === ref.co; })[0]; if (!c) return null;
    if (ref.t === 'lh') return { src: c.letterheadImage || c.letterhead, name: c.name + ' letterhead' };
    if (ref.t === 'logo') return { src: c.logo, name: c.name + ' logo.png' };
    if (ref.t === 'stamp') { if (ref.id === 'main') return { src: c.stampImage || c.stamp, name: c.name + ' stamp.png' }; var st = (c.extraStamps || []).filter(function (x) { return x && x.id === ref.id; })[0]; return st && { src: st.img, name: st.name + '.png' }; }
    return null;
  }
  window.twLsOpen = function (ref) {
    if (ref.t === 'lh' && typeof previewCompanyLetterhead === 'function') return previewCompanyLetterhead(ref.co);
    var x = find(ref); if (!x || !x.src) return; twViewFile(x.src, x.name);
  };
  window.twLsDl = function (ref) {
    var x = find(ref); if (!x || !x.src) return;
    if (/^https?:/.test(x.src)) { window.open(x.src, '_blank', 'noopener'); return; }
    var a = document.createElement('a'); a.href = x.src; a.download = x.name; document.body.appendChild(a); a.click(); a.remove();
  };
  window.twLsRename = function (ref) {
    if (ref.t === 'sig') { var s = sigs().filter(function (x) { return x.id === ref.id; })[0]; if (!s) return; var n = prompt('Name printed under the signature:', s.name || ''); if (n === null) return; var d = prompt('Designation (optional):', s.desig || ''); if (d === null) return; s.name = n.trim() || s.name; s.desig = d.trim(); save('signatures'); }
    else { var c = cos().filter(function (x) { return x.id === ref.co; })[0], st = c && (c.extraStamps || []).filter(function (x) { return x && x.id === ref.id; })[0]; if (!st) return; var n2 = prompt('Name of this stamp:', st.name || ''); if (!n2) return; st.name = n2.trim(); save('companies'); }
    draw();
  };
  window.twLsMain = function (ref) {
    var c = cos().filter(function (x) { return x.id === ref.co; })[0], st = c && (c.extraStamps || []).filter(function (x) { return x && x.id === ref.id; })[0]; if (!st) return;
    var old = c.stampImage || c.stamp;
    c.extraStamps = c.extraStamps.filter(function (x) { return x && x.id !== ref.id; });
    if (old) c.extraStamps.unshift({ id: uidX(), name: 'Previous main stamp', img: old, at: new Date().toISOString(), by: window.CU ? CU.name : '' });
    c.stampImage = st.img; c.stamp = st.img; save('companies'); toast('Main stamp changed ✓', 'var(--ok)'); draw();
  };
  window.twLsDelete = function (ref) {
    var x = find(ref); if (!x || !confirm('Delete "' + x.name + '"?')) return;
    if (ref.t === 'sig') { DB.signatures = sigs().filter(function (s) { return s.id !== ref.id; }); save('signatures'); }
    else if (ref.t === 'file') { if (typeof deleteLetterheadFile === 'function') { deleteLetterheadFile(ref.i); } }
    else { var c = cos().filter(function (y) { return y.id === ref.co; })[0]; if (!c) return;
      if (ref.t === 'lh') { c.letterheadImage = ''; c.letterhead = ''; } else if (ref.t === 'logo') c.logo = '';
      else if (ref.id === 'main') { c.stampImage = ''; c.stamp = ''; } else c.extraStamps = (c.extraStamps || []).filter(function (s) { return s && s.id !== ref.id; });
      save('companies'); }
    try { audit('Deleted ' + x.name + ' from Letterhead & Stamps', 'var(--warn)'); } catch (e) {}
    draw();
  };
  function pick(accept, cb) { var i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.style.display = 'none'; document.body.appendChild(i); i.onchange = function () { var f = i.files && i.files[0]; i.remove(); if (f) cb(f); }; i.click(); }
  function toPng(f, clean, cb) { var r = new FileReader(); r.onload = function () { if (!clean || typeof twCleanSignature !== 'function') return cb(r.result); var im = new Image(); im.onload = function () { twCleanSignature(im, function (p) { cb(p || r.result); }); }; im.src = r.result; }; r.readAsDataURL(f); }
  window.twLsReplace = function (ref) {
    var c = cos().filter(function (x) { return x.id === ref.co; })[0]; if (!c) return;
    var isLh = ref.t === 'lh';
    pick(isLh ? '.pdf,image/*' : 'image/*', function (f) {
      var done = function (url) { if (!url) { toast('Upload failed', 'var(--err)'); return; } if (isLh) { c.letterheadImage = url; c.letterhead = url; } else if (ref.t === 'logo') c.logo = url; else { c.stampImage = url; c.stamp = url; } save('companies'); toast('Saved ✓', 'var(--ok)'); draw(); };
      if (isLh && typeof uploadAttachment === 'function') uploadAttachment(f, 'companies/' + c.id, function (res) { done(res && (res.url || res.data)); });
      else toPng(f, ref.t === 'stamp', done);
    });
  };
  window.twLsAddLetterhead = function (coId) { twLsReplace({ t: 'lh', co: coId }); };
  window.twLsAddLogo = function (coId) { twLsReplace({ t: 'logo', co: coId }); };
  window.twLsFolder = function (f) { S.f = f; draw(); };
  window.twLsSearch = function (q) { S.q = q; drawMain(); };

  var OLD = '';
  function folderList() {
    var c = counts(), f = function (id, ic, nm, n) { return '<div class="tvx-f' + (S.f === id ? ' on' : '') + '" onclick="twLsFolder(\'' + id + '\')"><span class="ic">' + ic + '</span><span class="nm">' + E(nm) + '</span>' + (n != null ? '<span class="ct' + (n ? ' ok' : '') + '">' + n + '</span>' : '') + '</div>'; };
    return '<div class="tvx-sec">Signatures</div>' + f('sig', '✍️', 'Signatures', c.sig)
      + '<div class="tvx-sec">Companies — letterhead, logo, stamps</div>' + cos().map(function (x) { return f('co:' + x.id, '🏢', x.name, c['co:' + x.id]); }).join('')
      + '<div class="tvx-sec">Other</div>' + f('files', '📁', 'Other uploaded files', c.files) + (boss() ? f('access', '🔑', 'Staff access', null) : '');
  }
  function drawMain() {
    var main = $i('tw-ls-main'); if (!main) return;
    var canA = boss(), title = '', btns = '', sub = '';
    if (S.f === 'access') { main.innerHTML = '<div class="tvx-hd"><h3>🔑 Staff access</h3><span class="sub">Give a staff member temporary access to this page</span></div><div style="padding:14px 16px" id="tw-ls-old"></div>'; var o = $i('tw-ls-old'); o.innerHTML = OLD; o.querySelectorAll('#lvault-upload').forEach(function (n) { var p = n.closest('div[style*="dashed"]'); if (p) p.remove(); }); Array.prototype.slice.call(o.children).forEach(function (ch, i) { if (i > 0) ch.remove(); }); return; }
    if (S.f === 'sig') { title = '✍️ Signatures'; sub = 'Printed on letters, crew lists and reports'; if (canA) btns = '<button class="tvx-btn pri" onclick="twOpenSignatures()">＋ Add signature</button>'; }
    else if (S.f === 'files') { title = '📁 Other uploaded files'; sub = 'Formats, samples, scans'; if (canA) btns = '<label class="tvx-btn pri" style="cursor:pointer">⬆ Upload<input type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" style="display:none" onchange="uploadToLetterheadVault(this);setTimeout(function(){renderLetterheadVault()},1500)"></label>'; }
    else { var c = cos().filter(function (x) { return 'co:' + x.id === S.f; })[0] || {}; title = '🏢 ' + E(c.name || ''); sub = 'Letterhead, logo and stamps of this company';
      if (canA) btns = '<button class="tvx-btn pri" onclick="twAddStamp();setTimeout(function(){var s=document.getElementById(\'st-co\');if(s)s.value=\'' + c.id + '\'},50)">＋ Add stamp</button>' + (!(c.letterheadImage || c.letterhead) ? '<button class="tvx-btn" onclick="twLsAddLetterhead(\'' + c.id + '\')">⬆ Letterhead</button>' : '') + (!c.logo ? '<button class="tvx-btn" onclick="twLsAddLogo(\'' + c.id + '\')">⬆ Logo</button>' : ''); }
    var q = String(S.q || '').toLowerCase(), list = items(S.f).filter(function (it) { return !q || (it.name + ' ' + it.kind).toLowerCase().indexOf(q) >= 0; });
    main.innerHTML = '<div class="tvx-hd"><h3>' + title + '</h3><span class="sub">' + E(sub) + '</span><span class="sp"></span>' + btns + '</div>'
      + (list.length ? '<div class="tvx-list"><div class="tvx-row hd"><div></div><div>Name</div><div class="c-iss">Type</div><div class="c-exp">Added</div><div></div></div>' + list.map(row).join('') + '</div>'
        : '<div class="tvx-empty" onclick="' + (S.f === 'sig' ? 'twOpenSignatures()' : S.f === 'files' ? '' : 'twAddStamp()') + '"><div class="big">' + (S.f === 'sig' ? '✍️' : '📭') + '</div><div>' + (q ? 'Nothing matches.' : S.f === 'sig' ? 'No signatures yet — tap to add one (draw or upload).' : 'Nothing here yet.') + '</div></div>');
  }
  function draw() {
    var el = $i('letterhead-vault-body'); if (!el) return;
    if (/Access Restricted/.test(el.innerHTML) && !$i('tw-ls')) return;
    if (S.f.indexOf('co:') === 0 && !cos().some(function (x) { return 'co:' + x.id === S.f; })) S.f = 'sig';
    el.innerHTML = '<div class="tvx" id="tw-ls"><div class="tvx-top"><div style="font-weight:800;font-size:14px;flex:1">🔒 Letterhead, Signatures & Stamps</div><div class="tvx-search"><input placeholder="Search…" value="' + E(S.q) + '" oninput="twLsSearch(this.value)"></div></div>'
      + '<div class="tvx-body"><div class="tvx-side">' + folderList() + '</div><div class="tvx-main" id="tw-ls-main"></div></div></div>';
    drawMain();
  }
  if (typeof renderLetterheadVault === 'function') {
    var o = renderLetterheadVault;
    renderLetterheadVault = window.renderLetterheadVault = function () {
      var r = o.apply(this, arguments);
      try {
        var el = $i('letterhead-vault-body'); if (!el || /Access Restricted/.test(el.innerHTML)) return r;
        /* keep the old staff-access panel for the 🔑 folder; drop the 9.44 summary block */
        var tmp = document.createElement('div'); tmp.innerHTML = el.innerHTML;
        Array.prototype.slice.call(tmp.children).forEach(function (ch) { if (/Signatures, stamps &amp; letterheads in use|Signatures, stamps & letterheads in use/.test(ch.innerHTML) && ch.classList.contains('data-card')) ch.remove(); });
        OLD = tmp.innerHTML;
        draw();
      } catch (e) { console.warn('stamps explorer', e); }
      return r;
    };
    try { eval('renderLetterheadVault = window.renderLetterheadVault'); } catch (e) {}
    try { if (typeof PAGE_HOOKS !== 'undefined') PAGE_HOOKS['letterhead-vault'] = 'renderLetterheadVault'; } catch (e) {}
  }
  /* after adding a signature or stamp elsewhere, refresh this page if it is open */
  ['twSigSave', 'twSigDelete', 'twStampDelete'].forEach(function (n) {
    if (typeof window[n] !== 'function') return; var f = window[n];
    window[n] = function () { var r = f.apply(this, arguments); setTimeout(function () { if ($i('tw-ls')) renderLetterheadVault(); }, 600); return r; };
  });
  var pg = document.querySelector('#p-letterhead-vault .page-hdr-title'); if (pg) pg.textContent = '🔒 Letterhead, Signatures & Stamps';
})();
