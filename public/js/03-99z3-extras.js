/* ═══════════════════════════════════════════════════════════════════════
   9.95.0 — Distance table (V6) · Renewal pack (V9) · Locked backup (V13)
   V6  📏 Port distance table: every port you use × every port, in NM (and
       hours at a speed you choose), from NautiQ's sea-route engine.
       Print for the office wall, or Excel.
   V9  📦 Renewal pack for any certificate: application letter on the
       letterhead (signature with the Master's permission rules), vessel
       particulars, the current certificate and other papers — one document.
   V13 🔐 Locked backup: the whole database in one file locked with a
       password you choose (never saved), kept on your own computer.
       Weekly reminder on the Master's home screen; open it again any time.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function L(k) { return (window.DB && DB[k] || []).filter(Boolean); }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function fd(d) { try { return d ? fmtDate(d) : ''; } catch (e) { return d || ''; } }
  function master() { return !!(window.CU && CU.role === 'master'); }
  function boss() { return !!(window.CU && /^(master|admin)$/i.test(CU.role || '')); }
  function up(s) { return String(s || '').toUpperCase().replace(/\s+/g, ' ').trim(); }
  function modal(id, title, body, foot, w) {
    var o = $i(id); if (o) o.remove();
    var m = document.createElement('div'); m.id = id; m.className = 'overlay on'; m.style.zIndex = 150760;
    m.innerHTML = '<div class="modal" style="max-width:' + (w || 560) + 'px;max-height:94vh;display:flex;flex-direction:column"><div class="modal-title">' + title + '</div><div style="overflow:auto;flex:1;min-height:0">' + body + '</div><div class="modal-footer">' + (foot || '') + '<button class="btn btn-ghost" onclick="document.getElementById(\'' + id + '\').remove()">Close</button></div></div>';
    document.body.appendChild(m); return m;
  }

  /* ═════════════ V6 · port distance table ═════════════ */
  var DEF = ['INIXY', 'INTUN', 'INMUN', 'INNAV', 'INBED', 'INROZ', 'INSIK', 'INVAD', 'INSAL', 'INOKH', 'INPBD', 'INPAV', 'INHZR', 'INBOM', 'INNSA'];
  function norm(x) { return String(x || '').toUpperCase().replace(/\(.*?\)|PORT|HARBOU?R|ANCHORAGE|INNER|OUTER/g, ' ').replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function findPort(N, q) { var Q = norm(q), tok = function (s) { return norm(s).split(' '); }; if (!Q) return null; return N.ports.filter(function (p) { return norm(p.city) === Q || norm(p.name) === Q; })[0] || N.ports.filter(function (p) { return String(p.name).toUpperCase().indexOf('(' + Q + ')') >= 0; })[0] || N.ports.filter(function (p) { return tok(p.name).indexOf(Q) >= 0 || tok(p.city).indexOf(Q) >= 0; })[0] || N.ports.filter(function (p) { return Q.split(' ').some(function (t) { return t.length >= 4 && (tok(p.name).indexOf(t) >= 0 || tok(p.city).indexOf(t) >= 0); }); })[0] || null; }
  function short(p) { var m = String(p.name).match(/\(([^)\/]+)\)/); var n = /deendayal/i.test(p.name) && m ? m[1] : String(p.name).replace(/\s*\(.*?\)\s*/g, ' ').replace(/\b(Port|Harbour|Anchorage)\b.*$/i, '').trim(); return n.length > 18 ? n.slice(0, 18) : n; }
  window.twDistTable = function () {
    if (typeof twRouteEngine !== 'function') return uiAlert('The route engine is not available.');
    twRouteEngine(function (N) {
      var used = {}; L('portCalls').forEach(function (c) { var p = findPort(N, c.port); if (p) used[p.id] = 1; }); L('ndcRecords').forEach(function (r) { [r.fromPort, r.toPort].forEach(function (x) { var p = findPort(N, x); if (p) used[p.id] = 1; }); });
      var saved = (DB.masterConfig && DB.masterConfig.distPorts) || null;
      var sel = saved && saved.length ? saved : DEF.filter(function (id) { return N.ports.some(function (p) { return p.id === id; }); }).concat(Object.keys(used).filter(function (id) { return DEF.indexOf(id) < 0; }));
      var india = N.ports.filter(function (p) { return p.country === 'India'; });
      var m = modal('tw-dt', '📏 Port distance table', '<div class="tw-dt-top"><div class="fg" style="margin:0"><label class="fl">Ports in the table <small>(tap to add or remove)</small></label><div class="tw-dt-sel" id="dt-sel"></div><input class="fi" id="dt-add" list="dt-pl" placeholder="＋ add a port — type a name"></div><div class="fg" style="margin:0"><label class="fl">Show</label><select class="fi" id="dt-mode"><option value="nm">Nautical miles</option><option value="h">Hours at speed</option></select></div><div class="fg" style="margin:0"><label class="fl">Speed (kn)</label><input class="fi" id="dt-sp" type="number" value="8" step="0.5"></div></div>'
        + '<datalist id="dt-pl">' + india.map(function (p) { return '<option value="' + E(p.name + ' — ' + p.id) + '">'; }).join('') + '</datalist><div id="dt-out" class="tw-dt-out"></div>',
        '<button class="btn btn-outline" id="dt-x">⬇ Excel</button><button class="btn btn-outline" id="dt-p">🖨 Print</button>', 1100);
      var M = {};
      function key(a, b) { return a < b ? a + '|' + b : b + '|' + a; }
      function dist(a, b) { if (a === b) return 0; var k = key(a, b); if (M[k] == null) { try { M[k] = N.calculateSeaRoute(a, b, { speedKnots: 8, vesselDraftM: 4 }).totalDistanceNM; } catch (e) { M[k] = null; } } return M[k]; }
      function P(id) { return N.ports.filter(function (p) { return p.id === id; })[0]; }
      function paint() {
        $i('dt-sel').innerHTML = sel.map(function (id) { var p = P(id); return p ? '<button type="button" data-id="' + id + '">' + E(short(p)) + ' ✕</button>' : ''; }).join('');
        [].forEach.call($i('dt-sel').children, function (b) { b.onclick = function () { sel = sel.filter(function (x) { return x !== b.getAttribute('data-id'); }); remember(); paint(); }; });
        var mode = $i('dt-mode').value, sp = parseFloat($i('dt-sp').value) || 8;
        var cell = function (a, b) { var d = dist(a, b); if (d == null) return '—'; if (a === b) return '·'; return mode === 'h' ? (Math.round(d / sp * 10) / 10) : d; };
        $i('dt-out').innerHTML = sel.length < 2 ? '<div class="empty">Add at least two ports.</div>' : '<table class="tw-dt"><thead><tr><th></th>' + sel.map(function (id) { return '<th><span>' + E(short(P(id))) + '</span></th>'; }).join('') + '</tr></thead><tbody>' + sel.map(function (a) { return '<tr><th>' + E(short(P(a))) + '</th>' + sel.map(function (b) { return '<td' + (a === b ? ' class="me"' : '') + '>' + cell(a, b) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table><div class="tw-dt-note">' + (mode === 'h' ? 'Hours at ' + sp + ' knots, no weather margin.' : 'Nautical miles by sea lanes (NautiQ engine).') + ' Approximate — for planning and quotes.</div>';
      }
      function remember() { if (!boss()) return; DB.masterConfig = DB.masterConfig || {}; DB.masterConfig.distPorts = sel.slice(); try { saveDB(); TWSync.syncNow(['masterConfig']); } catch (e) {} }
      $i('dt-add').onchange = function () { var v = this.value, m2 = v.match(/—\s*([A-Z0-9]+)\s*$/), p = m2 ? P(m2[1]) : findPort(N, v); this.value = ''; if (!p) return toast('Port not found', 'var(--warn)'); if (sel.indexOf(p.id) < 0) sel.push(p.id); remember(); paint(); };
      $i('dt-mode').onchange = paint; $i('dt-sp').oninput = paint;
      $i('dt-x').onclick = function () { var mode = $i('dt-mode').value, sp = parseFloat($i('dt-sp').value) || 8; var rows = [[mode === 'h' ? 'Hours at ' + sp + ' kn' : 'Nautical miles'].concat(sel.map(function (id) { return short(P(id)); }))].concat(sel.map(function (a) { return [short(P(a))].concat(sel.map(function (b) { var d = dist(a, b); return a === b ? 0 : d == null ? '' : mode === 'h' ? Math.round(d / sp * 10) / 10 : d; })); })); try { var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Distances'); XLSX.writeFile(wb, 'Port_distances.xlsx'); } catch (e) { uiAlert('Excel could not be made.'); } };
      $i('dt-p').onclick = function () { var w = window.open('', '_blank'); if (!w) return; w.document.open(); w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>Port distances</title><style>@page{size:A4 landscape;margin:10mm}body{font-family:Arial,sans-serif}h1{font-size:15pt}table{border-collapse:collapse}th,td{border:1px solid #94a3b8;padding:5px 6px;font-size:9.5pt;text-align:center}thead th{background:#0b2545;color:#fff}tbody th{background:#e2e8f0;text-align:left}td.me{background:#f1f5f9}</style></head><body><h1>Port distance table</h1>' + $i('dt-out').innerHTML + '<p style="font-size:8pt;color:#64748b">TugWatch · NautiQ sea-route engine · ' + fd(td()) + '</p><script>window.onload=function(){window.print()}<\/script></body></html>'); w.document.close(); };
      paint();
    });
  };
  setInterval(function () {
    var rb = $i('tw-rb'); if (rb && !rb.querySelector('.tw-dt-btn')) { var f = rb.querySelector('.modal-footer'); if (f) { var b = document.createElement('button'); b.className = 'btn btn-outline tw-dt-btn'; b.textContent = '📏 Distance table'; b.onclick = function () { rb.remove(); twDistTable(); }; f.insertBefore(b, f.firstChild); } }
    var ab = document.querySelector('#p-nautiq .tw-app-bar'); if (ab && !ab.querySelector('.tw-dt-btn')) { var b2 = document.createElement('button'); b2.className = 'btn btn-outline btn-sm tw-dt-btn'; b2.textContent = '📏 Distances'; b2.onclick = twDistTable; ab.appendChild(b2); }
  }, 1200);

  /* ═════════════ V9 · renewal pack ═════════════ */
  var KIND = { registry: 'Registry Certificate', survey: 'Survey Certificate', fire: 'Fire Fighting Appliances Certificate', insurance: 'H&M Insurance', pi: 'P&I Insurance' };
  window.twRenewalPack = function (certId) {
    var c = L('certs').filter(function (x) { return x.id === certId; })[0]; if (!c) return uiAlert('Certificate not found.');
    var v = L('vessels').filter(function (x) { return x.id === c.vessel; })[0]; if (!v) return uiAlert('This certificate has no tug.');
    var co = L('companies').filter(function (x) { return x.id === v.company; })[0], folder = typeof twCertFolderOf === 'function' ? twCertFolderOf(c.name, c) : '';
    var sigOpts = typeof twSignatoryOptions === 'function' ? twSignatoryOptions('') : '<option value="">— sign by hand —</option>';
    var others = [['reg', 'Registry certificate', 'registry'], ['ins', 'H&M insurance', 'insurance'], ['pi', 'P&I insurance', 'pi'], ['sv', 'Last survey report / certificate', 'survey']].filter(function (o) { return o[2] !== folder; });
    var m = modal('tw-rp2', '📦 Renewal pack — ' + E(c.name), '<div class="modal-sub">🚢 ' + E(v.name) + ' · expires ' + E(fd(c.expiry) || '—') + (c.auth ? ' · issued by ' + E(c.auth) : '') + '</div>'
      + '<div class="fg"><label class="fl">Letter to (authority)</label><input class="fi" id="rp2-to" value="' + E(c.auth || '') + '" placeholder="e.g. The Principal Officer, Mercantile Marine Department, Kandla"></div>'
      + '<div class="fg"><label class="fl">From (letterhead)</label><select class="fi" id="rp2-co">' + L('companies').map(function (x) { return '<option value="' + E(x.id) + '"' + (co && co.id === x.id ? ' selected' : '') + '>' + E(x.name) + '</option>'; }).join('') + '</select></div>'
      + '<div class="fg"><label class="fl">Signed by</label><select class="fi" id="tw-p-sig">' + sigOpts + '</select></div>'
      + '<label class="tw-ap-c"><input type="checkbox" id="rp2-st" checked> Company stamp</label>'
      + '<div class="tal-sec">Enclosures</div><label class="tw-ap-c"><input type="checkbox" id="rp2-cur" checked> Current ' + E(c.name) + '</label><label class="tw-ap-c"><input type="checkbox" id="rp2-part" checked> Vessel particulars</label>'
      + others.map(function (o) { return '<label class="tw-ap-c"><input type="checkbox" class="rp2-o" value="' + o[2] + '"' + (o[0] === 'reg' ? ' checked' : '') + '> ' + o[1] + '</label>'; }).join('')
      + '<div class="fg" style="margin-top:8px"><label class="fl">Extra line in the letter (optional)</label><input class="fi" id="rp2-x" data-nocaps placeholder="e.g. The vessel will be available for survey at Kandla from 05 Jan."></div>',
      '<button class="btn btn-primary" id="rp2-go">📦 Make the pack</button>', 560);
    $i('rp2-go').onclick = function () {
      var o = { to: $i('rp2-to').value.trim(), co: L('companies').filter(function (x) { return x.id === $i('rp2-co').value; })[0], sig: $i('tw-p-sig').value, stamp: $i('rp2-st').checked, cur: $i('rp2-cur').checked, part: $i('rp2-part').checked, others: [].filter.call(document.querySelectorAll('.rp2-o:checked'), function () { return 1; }).map(function (x) { return x.value; }), extra: $i('rp2-x').value.trim() };
      if (/^lock:/.test(o.sig)) return; m.remove(); buildPack(c, v, o);
    };
  };
  function buildPack(c, v, o) {
    var W = window.TWWF || {}, w = window.open('', '_blank'); if (!w) return uiAlert('Allow pop-ups for TugWatch.');
    try { w.document.write('<p style="font:15px system-ui;padding:30px">⏳ Putting the renewal pack together…</p>'); } catch (e) {}
    var enc = [], add = function (label, f) { var u = f && (f.data || f.url || f.fileData); if (!u) return; if (enc.some(function (x) { return x.f.url === u; })) return; enc.push({ no: enc.length + 1, label: label, f: { url: u, name: f.name || f.file || label, type: f.type || f.fileType || '' } }); };
    if (o.cur) (typeof twCertFiles === 'function' ? twCertFiles(c) : [{ url: c.fileData, name: c.file }]).forEach(function (f, i) { add(c.name + (i ? ' (page ' + (i + 1) + ')' : ''), f); });
    o.others.forEach(function (cat) { try { (twVaultSources(v.id, cat) || []).slice(0, 3).forEach(function (s) { add((KIND[cat] || cat) + (s.name ? ' — ' + s.name : ''), { data: s.data, name: s.name, type: s.type }); }); } catch (e) {} });
    var co = o.co, head = ''; try { head = co && typeof twLhHeaderHtml === 'function' ? twLhHeaderHtml(co) : ''; } catch (e) {}
    if (!head && co) { var lh = co.letterheadImage || co.letterhead || ''; head = lh && !/pdf/i.test(lh) ? '<img src="' + E(lh) + '" style="width:100%;max-height:110px;object-fit:contain">' : '<div style="font-size:16pt;font-weight:800">' + E(co.name) + '</div>'; }
    var sig = ''; try { sig = typeof twSignatureBlock === 'function' ? twSignatureBlock(o.sig, o.stamp, co) : ''; } catch (e) {}
    var off = v.officialNo || v.regNum || '';
    var letter = '<div class="pg">' + head + '<p style="text-align:right">Date: ' + E(fd(td())) + '</p><p>To,<br>' + E(o.to || 'The Concerned Authority').replace(/,\s*/g, ',<br>') + '</p>'
      + '<p><b>Subject: Application for renewal of ' + E(c.name) + ' — ' + E(v.name) + (off ? ' (Official No. ' + E(off) + ')' : '') + '</b></p><p>Dear Sir / Madam,</p>'
      + '<p>We, ' + E(co ? co.name : '') + ', owners / managers of the vessel <b>' + E(v.name) + '</b>' + (v.type ? ' (' + E(v.type) + ')' : '') + (off ? ', Official No. ' + E(off) : '') + (v.imo ? ', IMO ' + E(v.imo) : '') + ', request you to kindly renew the <b>' + E(c.name) + '</b>' + (c.certNo ? ' No. ' + E(c.certNo) : '') + (c.expiry ? ', which ' + (c.expiry < td() ? 'expired' : 'expires') + ' on <b>' + E(fd(c.expiry)) + '</b>' : '') + '.</p>'
      + (o.extra ? '<p>' + E(o.extra) + '</p>' : '') + '<p>The required documents are enclosed for your kind perusal. We shall be grateful for your early action.</p><p>Thanking you,<br>Yours faithfully,</p>' + sig
      + (enc.length || o.part ? '<p style="margin-top:18px"><b>Enclosures:</b></p><ol>' + (o.part ? '<li>Vessel particulars</li>' : '') + enc.map(function (e) { return '<li>' + E(e.label) + '</li>'; }).join('') + '</ol>' : '') + '</div>';
    var pages = [letter];
    if (o.part) { var P = [['Name', v.name], ['Type', v.type || v.cat], ['Official No.', off], ['IMO', v.imo], ['Call sign', v.callsign], ['Port of registry', v.portreg], ['Flag', v.flag], ['Built', [v.built, v.builder].filter(Boolean).join(' · ')], ['GRT / NRT', [v.grt, v.nrt].filter(Boolean).join(' / ')], ['Length × Breadth × Depth', [v.len, v.bre, v.dra].filter(Boolean).join(' × ')], ['Main engine', [v.engmodel, v.hp ? v.hp + ' HP' : ''].filter(Boolean).join(' · ')], ['Bollard pull', v.bp ? v.bp + ' T' : ''], ['Owner', co ? co.name : '']].filter(function (x) { return x[1]; }); pages.push('<div class="pg"><h3>Vessel particulars — ' + E(v.name) + '</h3><table>' + P.map(function (x) { return '<tr><td style="width:38%">' + E(x[0]) + '</td><td><b>' + E(x[1]) + '</b></td></tr>'; }).join('') + '</table></div>'); }
    var isImg = W.isImg || function (f) { return /^image\//.test(f.type || '') || /\.(png|jpe?g|gif|webp)/i.test(f.name || '') || /^data:image/.test(f.url || ''); };
    var isPdf = W.isPdf || function (f) { return /pdf/i.test((f.type || '') + (f.name || '')) || /^data:application\/pdf/.test(f.url || ''); };
    enc.reduce(function (pr, e) {
      return pr.then(function () {
        var f = e.f, cap = '<span class="encl">Encl. ' + e.no + ' — ' + E(e.label) + '</span>';
        if (isImg(f)) { pages.push('<div class="pg att">' + cap + '<img src="' + E(String(f.url).split('#')[0]) + '"></div>'); return; }
        if (isPdf(f) && W.pdfImages) return W.pdfImages(f.url).then(function (imgs) { if (imgs && imgs.length) imgs.forEach(function (d) { pages.push('<div class="pg att">' + cap + '<img src="' + d + '"></div>'); }); else pages.push('<div class="pg">' + cap + '<p>Print separately: ' + E(f.name) + '</p></div>'); }, function () { pages.push('<div class="pg">' + cap + '<p>Print separately: ' + E(f.name) + '</p></div>'); });
        pages.push('<div class="pg">' + cap + '<p>Print separately: ' + E(f.name) + '</p></div>');
      });
    }, Promise.resolve()).then(function () {
      var css = (W.PACK_CSS || 'body{font-family:Arial,sans-serif}.pg{page-break-after:always;padding:14mm}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:4px}img{max-width:100%}') + '.pg p{line-height:1.5}.encl{display:block;font-weight:700;margin-bottom:6px}.att img{max-width:100%;max-height:250mm;display:block;margin:0 auto}';
      try { w.document.open(); w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>Renewal pack — ' + E(c.name) + ' — ' + E(v.name) + '</title><style>' + css + '</style></head><body>' + pages.join('') + '<script>window.onload=function(){setTimeout(function(){window.print()},600)}<\/script></body></html>'); w.document.close(); } catch (e) {}
      try { audit('📦 Renewal pack made: ' + c.name + ' — ' + v.name + ' (' + enc.length + ' enclosures)', 'var(--accent)'); } catch (e) {}
    });
  }
  /* 📦 on certificate rows and on certificate alerts */
  setInterval(function () {
    [].forEach.call(document.querySelectorAll('#p-certificates.on [onclick^="twCertPreview("]'), function (b) { if (b.parentNode.querySelector('.tw-rp2-btn')) return; var m = b.getAttribute('onclick').match(/twCertPreview\((\d+)\)/); if (!m) return; var c = (DB.certs || [])[+m[1]]; if (!c || !c.id) return; b.insertAdjacentHTML('afterend', '<button class="btn btn-ghost btn-sm tw-rp2-btn" title="Renewal pack (letter + papers)" onclick="twRenewalPack(\'' + E(c.id) + '\')">📦</button>'); });
  }, 1500);
  if (typeof twAlRow === 'function') { var oR = twAlRow; twAlRow = window.twAlRow = function (it) { var h = oR.apply(this, arguments); try { if (!it.done && it.src && it.src.col === 'certs' && it.src.id) h = h.replace(/(<div class="tal-act">)/, '$1<button class="btn btn-ghost btn-sm" title="Renewal pack" onclick="twRenewalPack(\'' + E(it.src.id) + '\')">📦</button>'); } catch (e) {} return h; }; }

  /* ═════════════ V13 · locked backup on your own computer ═════════════ */
  var te = new TextEncoder();
  function b64(buf) { var s = '', a = new Uint8Array(buf), CH = 0x8000; for (var i = 0; i < a.length; i += CH) s += String.fromCharCode.apply(null, a.subarray(i, i + CH)); return btoa(s); }
  function unb64(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function derive(p, salt) { return crypto.subtle.importKey('raw', te.encode(p), 'PBKDF2', false, ['deriveKey']).then(function (k) { return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: 300000, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }); }
  function gz(bytes, how) { if (typeof CompressionStream === 'undefined') return Promise.resolve(bytes); var cs = how === 'd' ? new DecompressionStream('gzip') : new CompressionStream('gzip'); return new Response(new Blob([bytes]).stream().pipeThrough(cs)).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  window.twLockedBackup = function () {
    if (!master()) return uiAlert('Only the Master makes the locked backup.');
    var m = modal('tw-lb', '🔐 Locked backup on your computer', '<div class="tw-pv-note">The whole TugWatch database in one file, locked with a password you choose. Keep the file on your Mac (for example in iCloud Drive) and the password in AegisVault. Without the password nobody can open the file — not even you.</div>'
      + '<div class="fg"><label class="fl">Backup password (at least 10 characters)</label><input class="fi" type="password" id="lb-1" autocomplete="new-password" data-nocaps></div><div class="fg"><label class="fl">Type it again</label><input class="fi" type="password" id="lb-2" autocomplete="new-password" data-nocaps></div>',
      '<button class="btn btn-outline" onclick="twLockedBackupOpen()">📂 Open a locked backup</button><button class="btn btn-primary" id="lb-go">🔐 Make the backup file</button>', 520);
    $i('lb-go').onclick = function () {
      var a = $i('lb-1').value, b = $i('lb-2').value; if (a.length < 10) return uiAlert('Use at least 10 characters.'); if (a !== b) return uiAlert('The two passwords are not the same.');
      var btn = this; btn.disabled = true; btn.textContent = 'Locking…';
      var salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
      var raw = te.encode(JSON.stringify({ app: 'TugWatch', version: window.TW_APP_VERSION || '', at: new Date().toISOString(), by: (window.CU || {}).name, db: DB }));
      gz(raw).then(function (z) { return derive(a, salt).then(function (k) { return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, z); }); }).then(function (ct) {
        var file = JSON.stringify({ tugwatchLockedBackup: 1, v: 1, gz: typeof CompressionStream !== 'undefined', at: new Date().toISOString(), salt: b64(salt), iv: b64(iv), ct: b64(ct) });
        var u = URL.createObjectURL(new Blob([file], { type: 'application/octet-stream' })), x = document.createElement('a'); x.href = u; x.download = 'TugWatch_locked_backup_' + td() + '.twbk'; document.body.appendChild(x); x.click(); x.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
        DB.masterConfig = DB.masterConfig || {}; DB.masterConfig.lockedBackupAt = new Date().toISOString(); try { saveDB(); TWSync.syncNow(['masterConfig']); } catch (e) {}
        try { audit('🔐 Locked backup saved on the Master’s computer (' + Math.round(file.length / 1048576 * 10) / 10 + ' MB)', 'var(--ok)'); } catch (e) {}
        m.remove(); toast('🔐 Backup file saved in Downloads ✓ — move it to a safe folder', 'var(--ok)');
      }).catch(function (e) { btn.disabled = false; btn.textContent = '🔐 Make the backup file'; uiAlert('The backup could not be made: ' + (e && e.message || e)); });
    };
  };
  window.twLockedBackupOpen = function () {
    var i = document.createElement('input'); i.type = 'file'; i.accept = '.twbk,application/octet-stream,application/json';
    i.onchange = function () {
      var f = i.files[0]; if (!f) return;
      f.text().then(function (t) {
        var j; try { j = JSON.parse(t); } catch (e) { return uiAlert('This is not a TugWatch locked backup.'); } if (!j || !j.tugwatchLockedBackup) return uiAlert('This is not a TugWatch locked backup.');
        var p = prompt('Backup password'); if (!p) return;
        derive(p, unb64(j.salt)).then(function (k) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(j.iv) }, k, unb64(j.ct)); }).then(function (pt) { return j.gz ? gz(new Uint8Array(pt), 'd') : new Uint8Array(pt); }).then(function (bytes) {
          var d = JSON.parse(new TextDecoder().decode(bytes)), db = d.db || {};
          var counts = Object.keys(db).filter(function (k) { return Array.isArray(db[k]) && db[k].length; }).map(function (k) { return k + ': ' + db[k].length; }).slice(0, 14).join(' · ');
          var o = $i('tw-lb'); if (o) o.remove();
          modal('tw-lbo', '📂 Locked backup opened', '<div class="tw-pv-note ok">Made ' + E(String(d.at).slice(0, 16).replace('T', ' ')) + ' by ' + E(d.by || '') + ' (version ' + E(d.version || '?') + ').</div><div style="font-size:12px;color:var(--t2)">' + E(counts) + '</div><p style="font-size:12.5px">Nothing has been changed in TugWatch. To bring this data back, download it as a normal backup file and use <b>Backup → Restore</b>, which asks before replacing anything.</p>',
            '<button class="btn btn-primary" id="lbo-dl">⬇ Download as normal backup (.json)</button>', 520);
          $i('lbo-dl').onclick = function () { var u = URL.createObjectURL(new Blob([JSON.stringify(db)], { type: 'application/json' })), x = document.createElement('a'); x.href = u; x.download = 'TugWatch_backup_from_locked_' + String(d.at).slice(0, 10) + '.json'; document.body.appendChild(x); x.click(); x.remove(); };
        }).catch(function () { uiAlert('Wrong password, or the file is damaged.'); });
      });
    };
    i.click();
  };
  /* weekly reminder for the Master + buttons on the backup card and Health check */
  (function () { var t = setInterval(function () { if (!window.TWWORK || !TWWORK.homeCards || TWWORK.homeCards.__lb) return; clearInterval(t); var o = TWWORK.homeCards; var w = function () { var h = o.apply(this, arguments); try { if (master()) { var at = DB.masterConfig && DB.masterConfig.lockedBackupAt, age = at ? (Date.now() - Date.parse(at)) / 864e5 : 999; if (age > 7) h = '<div class="tw-home-card"><span>🔐</span><div><b>Weekly locked backup ' + (at ? 'due (last ' + Math.round(age) + ' days ago)' : 'not made yet') + '</b><small>One file with everything, locked with your password, kept on your own computer.</small></div><button class="btn btn-primary btn-sm" onclick="twLockedBackup()">Make it</button></div>' + h; } } catch (e) {} return h; }; w.__lb = 1; w.__tip = o.__tip; TWWORK.homeCards = w; }, 800); })();
  setInterval(function () {
    var bk = $i('tw-bk-dash'); if (bk && master() && !bk.querySelector('.tw-lb-btn')) { var b = document.createElement('button'); b.className = 'btn btn-outline btn-sm tw-lb-btn'; b.textContent = '🔐 Locked backup'; b.onclick = twLockedBackup; (bk.querySelector('div:last-child') || bk).appendChild(b); }
    var hc = document.querySelector('#p-health.on .tw-hc'); if (hc && master() && !hc.querySelector('.tw-lb-row')) { var at = DB.masterConfig && DB.masterConfig.lockedBackupAt, age = at ? (Date.now() - Date.parse(at)) / 864e5 : null; hc.insertAdjacentHTML('beforeend', '<div class="tw-hc-r tw-lb-row ' + (age != null && age <= 8 ? 'ok' : 'warn') + '"><span>' + (age != null && age <= 8 ? '✅' : '⚠️') + '</span><div><b>Locked backup on your computer</b><small>' + (at ? 'Last made ' + Math.round(age) + ' day(s) ago' : 'Not made yet') + ' — weekly is best</small></div><button class="btn btn-outline btn-sm" onclick="twLockedBackup()">Make now</button></div>'); }
  }, 1500);

  var st = document.createElement('style');
  st.textContent = '.tw-dt-top{display:grid;grid-template-columns:1fr 170px 110px;gap:10px;align-items:end;margin-bottom:10px}.tw-dt-sel{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px}.tw-dt-sel button{border:1px solid var(--b2);background:var(--s2,#f1f5f9);border-radius:999px;padding:3px 9px;font-size:11.5px;font-weight:700;cursor:pointer}'
    + '.tw-dt-out{overflow:auto}.tw-dt{border-collapse:collapse;font-size:12px}.tw-dt th,.tw-dt td{border:1px solid var(--b1);padding:5px 7px;text-align:center;white-space:nowrap}.tw-dt thead th{background:#0b2545;color:#fff;font-weight:700}.tw-dt tbody th{background:var(--s2,#f1f5f9);text-align:left;position:sticky;left:0}.tw-dt td.me{background:var(--s2,#f1f5f9);color:var(--t3)}.tw-dt tbody tr:hover td{background:#eff6ff}.tw-dt-note{font-size:11.5px;color:var(--t3);margin-top:6px}'
    + '@media(max-width:700px){.tw-dt-top{grid-template-columns:1fr 1fr}.tw-dt-top>.fg:first-child{grid-column:1/-1}}';
  document.head.appendChild(st);
})();
