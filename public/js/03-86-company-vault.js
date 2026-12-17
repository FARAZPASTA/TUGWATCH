/* ═══════════════════════════════════════════════════════════════════════
   9.70 — Company Document Vault, redone
   • Shows EVERY file of the company: letterhead, stamp / seal, logo,
     signature, GST, MSME, PAN and all additional documents.
   • Clear cards: picture preview (or PDF mark), name, 👁 View, ⬇ Download.
   • Per-document control (Master / Admin): each card has
     "👥 Staff can see" or "🔒 Master & Admin only". Staff only ever see the
     ticked ones (e.g. GST + PAN + letterhead) — nothing else.
   • "🔓 Restrict company" (whole company, chosen people) still works.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function boss() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin')); }
  function coById(id) { return (DB.companies || []).filter(function (c) { return c && c.id === id; })[0]; }
  function isPdf(u, n, t) { return /application\/pdf/i.test(t || '') || /^data:application\/pdf/i.test(u || '') || /\.pdf(\?|#|$)/i.test(n || '') || /\.pdf(\?|#|$|%3F)/i.test(u || ''); }

  function docsOf(co) {
    var L = [], md = co.mandatoryDocs || {};
    function add(key, group, label, url, name, type) { url = url ? String(url).split('#')[0] : ''; if (url) L.push({ key: key, group: group, label: label, url: url, name: name || label, type: type || '' }); }
    add('lh', 'Branding', 'Letterhead', co.letterheadImage || co.letterhead || co.letterheadPage, co.letterheadName || 'Letterhead');
    add('stamp', 'Branding', 'Stamp / seal', co.stampImage || co.stamp, 'Stamp');
    add('logo', 'Branding', 'Logo', co.logo || co.logoData, 'Logo');
    add('sign', 'Branding', 'Signature', co.signatureImage || co.signature, 'Signature');
    [['gst', 'GST Certificate'], ['msme', 'MSME Certificate'], ['pan', 'PAN Card']].forEach(function (m) { var d = md[m[0]]; if (d) add('m:' + m[0], 'Registration', m[1], d.url || d.data, d.name, d.type); });
    (co.docs || []).filter(Boolean).forEach(function (d) { add('x:' + (d.id || d.title), 'Other documents', d.title || d.name || 'Document', d.url || d.data, d.name, d.type); });
    return L;
  }
  function staffMap(co) {
    if (co.docStaff) return co.docStaff;
    /* before 9.70: staff given the vault saw everything */
    var granted = ((DB.companyVaultAccess || {})[co.id] || []).length > 0, m = {};
    if (granted) docsOf(co).forEach(function (d) { m[d.key] = true; });
    return m;
  }
  function staffMay(co, d) { return !!staffMap(co)[d.key]; }

  function view(d) {
    if (typeof twViewFile === 'function') return twViewFile(d.url, d.name);
    window.open(d.url, '_blank');
  }
  function download(d) {
    var a = document.createElement('a'); a.href = d.url; a.download = d.name || d.label; a.target = '_blank'; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
  }

  window.openCompanyVault = function (coId) {
    var co = coById(coId); if (!co) return;
    if (typeof twCoAllowed === 'function' && !twCoAllowed(coId)) { uiAlert('🔒 The documents of ' + (co.name || 'this company') + ' are restricted. Ask the Master Admin (🙋 Request) if you need them.'); return; }
    var all = docsOf(co), B = boss();
    var list = B ? all : all.filter(function (d) { return staffMay(co, d); });
    if (!B && !list.length) { uiAlert('No documents of ' + co.name + ' are shared with you. Ask the Master Admin if you need one.'); return; }
    try { DB.companyVaultLog = DB.companyVaultLog || []; DB.companyVaultLog.push({ coId: coId, coName: co.name, by: CU.name, role: CU.role, action: 'viewed vault', ts: new Date().toLocaleString('en-IN') }); saveDB(); } catch (e) {}
    var o = $i('tw-cov'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'tw-cov'; o.className = 'overlay on'; o.style.zIndex = 10060;
    function card(d, i) {
      var pdf = isPdf(d.url, d.name, d.type), pic = !pdf && (/^data:image|\.(png|jpe?g|webp|gif|svg)(\?|#|$)/i.test(d.url) || /image\//.test(d.type) || d.group === 'Branding');
      var vis = staffMay(co, d);
      var thumb = pic ? '<img src="' + E(d.url) + '" alt="" style="max-width:100%;max-height:100%;object-fit:contain" onerror="this.replaceWith(Object.assign(document.createElement(\'span\'),{textContent:\'🖼\',style:\'font-size:34px\'}))">'
        : (pdf && typeof twImgOf === 'function' && d.group === 'Branding' && twImgOf(d.url) ? '<img src="' + E(twImgOf(d.url)) + '" style="max-width:100%;max-height:100%;object-fit:contain">' : '<div style="font-size:34px;line-height:1">' + (pdf ? '📄' : '📎') + '</div><div style="font-size:10px;font-weight:800;color:#dc2626;margin-top:2px">' + (pdf ? 'PDF' : '') + '</div>');
      return '<div style="border:1px solid var(--b2);border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:6px;background:var(--s1,#fff)">'
        + '<div style="height:96px;border-radius:8px;background:repeating-conic-gradient(#f1f5f9 0% 25%,#fff 0% 50%) 50%/14px 14px;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;cursor:pointer" data-v="' + i + '">' + thumb + '</div>'
        + '<div style="font-weight:800;font-size:13px">' + E(d.label) + '</div><div style="font-size:11px;color:var(--t3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="' + E(d.name) + '">' + E(d.name) + '</div>'
        + '<div style="display:flex;gap:6px"><button class="btn btn-primary btn-sm" style="flex:1" data-v="' + i + '">👁 View</button><button class="btn btn-outline btn-sm" data-d="' + i + '" title="Download">⬇</button></div>'
        + (B ? '<button class="btn btn-sm" data-s="' + i + '" style="border-radius:999px;font-size:11.5px;font-weight:700;' + (vis ? 'background:#dcfce7;color:#166534;border:1px solid #86efac' : 'background:#f1f5f9;color:#475569;border:1px solid #cbd5e1') + '">' + (vis ? '👥 Staff can see' : '🔒 Master & Admin only') + '</button>' : '')
        + '</div>';
    }
    function draw() {
      co = coById(coId) || co;
      all = docsOf(co); list = B ? all : all.filter(function (d) { return staffMay(co, d); });
      var groups = ['Branding', 'Registration', 'Other documents'], sm = staffMap(co), nStaff = all.filter(function (d) { return sm[d.key]; }).length;
      var missing = B ? [['m:gst', 'GST Certificate'], ['m:msme', 'MSME Certificate'], ['m:pan', 'PAN Card']].filter(function (m) { return !all.some(function (d) { return d.key === m[0]; }); }).map(function (m) { return m[1]; }) : [];
      o.innerHTML = '<div class="modal" style="max-width:900px;width:96vw;max-height:92vh;overflow:auto">'
        + '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><div class="modal-title" style="margin:0;flex:1">📂 ' + E(co.name) + ' — documents</div>'
        + (B && typeof twCoLock === 'function' ? '<button class="btn btn-outline btn-sm" id="cov-lock">🔓 Restrict company…</button>' : '') + '<button class="btn btn-ghost btn-sm" id="cov-x">✕</button></div>'
        + '<div style="font-size:11.5px;color:var(--t3);margin:2px 0 10px">' + all.length + ' file(s)' + (B ? ' · staff can see <b>' + nStaff + '</b> — tap the green / grey button on a card to change' : '') + ' · every opening is logged</div>'
        + (B ? '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px"><button class="btn btn-outline btn-sm" id="cov-all">👥 Staff can see all</button><button class="btn btn-outline btn-sm" id="cov-none">🔒 Hide all from staff</button><button class="btn btn-outline btn-sm" id="cov-edit">✏️ Upload / replace (Edit company)</button>' + (typeof twLhSettings === 'function' ? '<button class="btn btn-outline btn-sm" id="cov-lh">🖋 Letterhead & stamp</button>' : '') + '</div>' : '')
        + groups.map(function (g) {
            var gl = list.filter(function (d) { return d.group === g; }); if (!gl.length) return '';
            return '<div style="font-size:11px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;color:var(--accent);margin:8px 0 6px">' + g + '</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px">' + gl.map(function (d) { return card(d, list.indexOf(d)); }).join('') + '</div>';
          }).join('')
        + (missing.length ? '<div style="margin-top:10px;font-size:12px;color:#b91c1c">Not uploaded yet: ' + missing.join(', ') + '</div>' : '')
        + '</div>';
      $i('cov-x').onclick = function () { o.remove(); };
      if ($i('cov-lock')) $i('cov-lock').onclick = function () { twCoLock(co.id); };
      if ($i('cov-edit')) $i('cov-edit').onclick = function () { o.remove(); try { openEditCompany(co.id); } catch (e) { try { editCompany(co.id); } catch (e2) { toast('Open the company card → Edit'); } } };
      if ($i('cov-lh')) $i('cov-lh').onclick = function () { twLhSettings(co.id); };
      function setAll(v) { co = coById(coId) || co; var m = {}; all.forEach(function (d) { if (v) m[d.key] = true; }); co.docStaff = m; saveDB(); try { audit('Company documents of ' + co.name + ': staff ' + (v ? 'can see all' : 'can see none'), 'var(--accent)'); } catch (e) {} draw(); }
      if ($i('cov-all')) $i('cov-all').onclick = function () { setAll(true); };
      if ($i('cov-none')) $i('cov-none').onclick = function () { setAll(false); };
      [].forEach.call(o.querySelectorAll('[data-v]'), function (b) { b.onclick = function () { var d = list[+b.getAttribute('data-v')]; try { DB.companyVaultLog.push({ coId: co.id, coName: co.name, by: CU.name, role: CU.role, action: 'opened ' + d.label, ts: new Date().toLocaleString('en-IN') }); } catch (e) {} view(d); }; });
      [].forEach.call(o.querySelectorAll('[data-d]'), function (b) { b.onclick = function () { download(list[+b.getAttribute('data-d')]); }; });
      [].forEach.call(o.querySelectorAll('[data-s]'), function (b) { b.onclick = function () {
        co = coById(coId) || co; var d = list[+b.getAttribute('data-s')], m = Object.assign({}, staffMap(co)); if (m[d.key]) delete m[d.key]; else m[d.key] = true;
        co.docStaff = m; saveDB(); try { audit('Company document ' + co.name + ' / ' + d.label + ': ' + (m[d.key] ? 'staff can see' : 'Master & Admin only'), 'var(--accent)'); } catch (e) {} draw();
      }; });
    }
    document.body.appendChild(o); draw();
    o.addEventListener('click', function (e) { if (e.target === o) o.remove(); });
  };
  try { openCompanyVault = window.openCompanyVault; } catch (e) {}
})();
