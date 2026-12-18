/* ═══════════════════════════════════════════════════════════════════════
   9.76
   • Print bar picks the company the document was made for (its name /
     GST on the page), not just the "active" one. Switching company in
     the print bar also swaps the company name and GST No. inside the
     document, so they always match the letterhead.
   • 📊 Excel in the print bar: the document's tables as an .xlsx
     (challan, delivery note, lists…), company + title on top.
   • Full-page letterheads: the header / footer height is measured from
     the picture itself, so logos and names are never cut off.
   • Challan parties: pick from Vendor Directory / companies / vessels /
     earlier challans with their GSTIN + address; a new party with a GSTIN
     is saved to the Vendor Directory automatically.
   • 🚗 Vehicle profile: everything about one vehicle on one screen.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function cos() { return (DB.companies || []).filter(Boolean); }
  function up(s) { return String(s || '').toUpperCase(); }
  function nk(s) { return up(s).replace(/[^A-Z0-9]/g, ''); }

  /* ───────────── which company is this document for? ───────────── */
  window.twGuessDocCo = function (d) {
    try {
      var m = d.querySelector('meta[name="tw-co"]'), id = m && m.getAttribute('content'); if (id) { var c0 = cos().filter(function (c) { return c.id === id; })[0]; if (c0) return c0; }
      var dc = d.querySelector('[data-co]'); if (dc) { var c1 = cos().filter(function (c) { return c.id === dc.getAttribute('data-co'); })[0]; if (c1) return c1; }
      var t = up((d.body.innerText || '').slice(0, 8000)), tk = nk(t), best = null, bs = 0;
      cos().forEach(function (c) {
        var sc = 0, g = nk(c.gst), n = up(c.name).trim();
        if (g.length > 10 && tk.indexOf(g) >= 0) sc += 10;
        if (n.length > 2) { var at = t.indexOf(n); if (at >= 0) sc += 5 + Math.max(0, 3 - at / 600); }
        if (sc > bs) { bs = sc; best = c; }
      });
      return best;
    } catch (e) { return null; }
  };
  /* swap company name / GST / address inside the document when the print bar company changes */
  window.twSwapCoText = function (doc, from, to) {
    if (!doc || !from || !to || from.id === to.id) return;
    var pairs = [];
    if (from.name && to.name) pairs.push([from.name, to.name]);
    if (from.gst && to.gst) pairs.push([from.gst, to.gst]);
    if (from.address && to.address && from.address.length > 8) pairs.push([from.address, to.address]);
    if (!pairs.length) return;
    var walker = doc.ownerDocument.createTreeWalker(doc, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = walker.nextNode())) { var p = n.parentElement; if (!p || p.closest('#tw-pbar,.tw-lh-h,.tw-lh-f,#tw-ss,#tw-dsign,script,style')) continue; list.push(n); }
    list.forEach(function (node) {
      var v = node.nodeValue, o = v;
      pairs.forEach(function (pr) {
        var esc = pr[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
        v = v.replace(new RegExp(esc, 'gi'), function (mt) { return mt === up(mt) ? up(pr[1]) : pr[1]; });
      });
      if (v !== o) node.nodeValue = v;
    });
  };

  /* ───────────── 📊 Excel from the printed document ───────────── */
  window.twDocExcel = function (d, doc, co) {
    if (typeof XLSX === 'undefined') { alert('Excel tool not loaded yet — try again in a moment.'); return; }
    var tables = [].filter.call(doc.querySelectorAll('table'), function (t) { return !t.closest('#tw-pbar,.tw-lh-h,.tw-lh-f') && !t.parentElement.closest('table'); });
    if (!tables.length) { alert('This document has no table to put in Excel.'); return; }
    var title = String(d.title || 'Document').replace(/\s+—\s+TugWatch.*$/i, '');
    var head = [[(co && co.name) || ''], [(co && co.gst ? 'GSTIN: ' + co.gst : '')], [(co && (co.address || co.addr)) || ''], [title], []].filter(function (r, i) { return i > 2 || r[0]; });
    var ws = XLSX.utils.aoa_to_sheet(head), r0 = head.length;
    tables.forEach(function (t) {
      /* skip completely empty rows (e.g. the blank lines of a challan grid) */
      var clone = t.cloneNode(true);
      [].forEach.call(clone.querySelectorAll('span,br,div'), function (x) { if (x.previousSibling && x.closest('td,th')) x.parentNode.insertBefore(d.createTextNode('  '), x); });
      [].forEach.call(clone.querySelectorAll('tr'), function (tr) { if (!(tr.textContent || '').trim() && !tr.querySelector('[rowspan]')) tr.remove(); });
      if (XLSX.utils.sheet_add_dom) { XLSX.utils.sheet_add_dom(ws, clone, { origin: r0 }); }
      else { var tmp = XLSX.utils.table_to_sheet(clone), aoa = XLSX.utils.sheet_to_json(tmp, { header: 1 }); XLSX.utils.sheet_add_aoa(ws, aoa, { origin: r0 }); }
      var rg = XLSX.utils.decode_range(ws['!ref']); r0 = rg.e.r + 2;
    });
    /* column widths from content */
    var rg2 = XLSX.utils.decode_range(ws['!ref']), cols = [];
    for (var c = rg2.s.c; c <= rg2.e.c; c++) { var mx = 8; for (var r = rg2.s.r; r <= rg2.e.r; r++) { var cell = ws[XLSX.utils.encode_cell({ r: r, c: c })]; if (cell && cell.v != null && r >= head.length) mx = Math.max(mx, Math.min(60, String(cell.v).length + 2)); } cols.push({ wch: mx }); }
    ws['!cols'] = cols;
    var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, title.replace(/[\\\/?*\[\]:]/g, ' ').slice(0, 31) || 'Sheet1');
    XLSX.writeFile(wb, title.replace(/[^\w\- ]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) + '.xlsx');
    try { audit('Excel made from print: ' + title, 'var(--accent)'); } catch (e) {}
  };

  /* ───────────── letterhead: measure header / footer from the picture ───────────── */
  var CUT = {}, BUSY = {};
  try { CUT = JSON.parse(localStorage.getItem('tw_lhcut') || '{}'); } catch (e) { CUT = {}; }
  function ckey(src) { var s = String(src || ''); if (s.slice(0, 5) === 'data:') { var h = 0; for (var i = 0; i < s.length; i += Math.max(1, (s.length / 4000) | 0)) h = (h * 31 + s.charCodeAt(i)) | 0; return 'd' + s.length + '_' + h; } return s.split('#')[0].split('&token=')[0]; }
  function measure(src) {
    var k = ckey(src); if (!src || CUT[k] || BUSY[k]) return; BUSY[k] = 1;
    var im = new Image(); if (src.slice(0, 5) !== 'data:') im.crossOrigin = 'anonymous';
    im.onload = function () {
      try {
        var W = 240, H = Math.round(W * im.naturalHeight / im.naturalWidth); if (!H) return;
        var c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(im, 0, 0, W, H);
        var px = x.getImageData(0, 0, W, H).data, ink = [];
        for (var y = 0; y < H; y++) { var n = 0; for (var xx = 0; xx < W; xx++) { var i = (y * W + xx) * 4, r = px[i], g = px[i + 1], b = px[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b); if ((r + g + b) / 3 < 222 || mx - mn > 45) n++; } ink.push(n / W > 0.004); }
        var gapN = Math.max(4, Math.round(H * 0.018)), pad = H * 0.012;
        function scan(from, dir, lim) {
          var y = from, first = -1; while (y >= 0 && y < H && Math.abs(y - from) < H * lim) { if (ink[y]) { first = y; break; } y += dir; }
          if (first < 0) return null; var last = first, gap = 0; y = first;
          while (y >= 0 && y < H && Math.abs(y - from) < H * lim) { if (ink[y]) { last = y; gap = 0; } else if (++gap >= gapN) break; y += dir; }
          if (Math.abs(y - from) >= H * lim) return null; return Math.abs(last - from) + pad;
        }
        var t = scan(0, 1, 0.42), b = scan(H - 1, -1, 0.36);
        CUT[k] = { ar: im.naturalHeight / im.naturalWidth, top: t ? Math.min(0.4, t / H) : 0, bot: b ? Math.min(0.34, b / H) : 0, at: Date.now() };
        try { localStorage.setItem('tw_lhcut', JSON.stringify(CUT)); } catch (e) {}
      } catch (e) { CUT[k] = { fail: 1 }; } finally { delete BUSY[k]; }
    };
    im.onerror = function () { delete BUSY[k]; };
    im.src = src;
  }
  window.twLhMeasure = measure;
  function frame(src, frac, ar, bottom, co) {
    return '<div class="' + (bottom ? 'tw-lh-f' : 'tw-lh-h') + '" data-co="' + E(co && co.id || '') + '" style="position:relative;overflow:hidden;width:100%;aspect-ratio:1 / ' + (ar * frac).toFixed(4) + ';margin:' + (bottom ? '14px 0 0' : '0 0 12px') + '"><img src="' + E(src) + '" alt="" style="position:absolute;left:0;' + (bottom ? 'bottom' : 'top') + ':0;width:100%;display:block"></div>';
  }
  if (typeof twLhHeaderHtml === 'function') {
    var oH = twLhHeaderHtml, oF = twLhFooterHtml;
    window.twLhHeaderHtml = function (co) {
      var r = typeof twLhResolve === 'function' ? twLhResolve(co) : null;
      if (r && r.kind === 'page') { var c = CUT[ckey(r.img)]; if (!c) measure(r.img); else if (!c.fail && c.ar) { var f = Math.max(c.top || 0, (+r.top || 40) / 297); return frame(r.img, f, c.ar, false, co); } }
      var h = oH.apply(this, arguments); if (h && co && co.id && h.indexOf('data-co') < 0) h = '<div class="tw-lh-h" data-co="' + E(co.id) + '">' + h + '</div>'; return h;
    };
    window.twLhFooterHtml = function (co) {
      var r = typeof twLhResolve === 'function' ? twLhResolve(co) : null;
      if (r && r.kind === 'page') { var c = CUT[ckey(r.img)]; if (c && !c.fail && c.ar) { var f = Math.max(c.bot || 0, (+r.bottom || 32) / 297); return frame(r.img, f, c.ar, true, co); } }
      return oF.apply(this, arguments);
    };
  }
  ['generateCompanyLetterheadHeader', 'generateCompanyLetterheadFooter'].forEach(function (fn, k) {
    if (typeof window[fn] !== 'function') return; var o = window[fn];
    window[fn] = function (co) {
      if (!co && typeof getActiveOrFirstCompany === 'function') co = getActiveOrFirstCompany();
      var r = co && typeof twLhResolve === 'function' ? twLhResolve(co) : null;
      if (r && r.kind === 'page') { var c = CUT[ckey(r.img)]; if (!c) measure(r.img); else if (!c.fail && c.ar) return frame(r.img, Math.max(k ? (c.bot || 0) : (c.top || 0), (k ? (+r.bottom || 32) : (+r.top || 40)) / 297), c.ar, !!k, co); }
      return o.apply(this, arguments);
    };
    try { if (k) generateCompanyLetterheadFooter = window[fn]; else generateCompanyLetterheadHeader = window[fn]; } catch (e) {}
  });
  /* measure every company's letterhead in the background, so prints are right first time */
  function measureAll() { if (!window.CU || typeof twLhResolve !== 'function') return; cos().forEach(function (co) { try { var r = twLhResolve(co); if (r && r.kind === 'page' && !CUT[ckey(r.img)]) measure(r.img); } catch (e) {} }); }
  setTimeout(function k() { measureAll(); setTimeout(k, window.CU ? 4000 : 1500); }, 1500);

  /* ───────────── challan parties ───────────── */
  window.twPartyList = function () {
    var out = [], seen = {};
    function add(name, kind, gst, addr) { var k = nk(name); if (!k || seen[k]) return; seen[k] = 1; out.push({ name: name, kind: kind, gst: gst || '', addr: addr || '' }); }
    (DB.vendors || []).filter(Boolean).forEach(function (v) { add(v.name || v.company, 'Vendor', v.gst, [v.addr, v.city].filter(Boolean).join(', ')); });
    cos().forEach(function (c) { add(c.name, 'Our company', c.gst, c.address || c.addr); });
    (DB.vessels || []).filter(Boolean).forEach(function (v) { add(v.name, 'Vessel', '', ''); });
    (DB.invoices || []).filter(Boolean).slice(-300).reverse().forEach(function (i) { if (i.clientName) add(i.clientName, 'Earlier challan', i.clientGst, i.toLoc); });
    return out;
  };
  document.addEventListener('change', function (e) {
    if (!e.target || e.target.id !== 'ch-dn') return;
    var p = twPartyList().filter(function (x) { return nk(x.name) === nk(e.target.value); })[0]; if (!p) return;
    var g = $i('ch-pgst'), t = $i('ch-to');
    if (g && !g.value && p.gst) g.value = p.gst;
    if (t && !t.value && p.addr) t.value = p.addr;
  }, true);
  window.twPartyRemember = function (name, gst, addr) {
    if (!name || !gst) return; var k = nk(name);
    if (cos().some(function (c) { return nk(c.name) === k; }) || (DB.vessels || []).some(function (v) { return v && nk(v.name) === k; })) return;
    DB.vendors = DB.vendors || [];
    var v = DB.vendors.filter(function (x) { return x && nk(x.name || x.company) === k; })[0];
    if (v) { if (!v.gst) { v.gst = gst; if (!v.addr && addr) v.addr = addr; toast('GSTIN saved to ' + v.name + ' in Vendor Directory', 'var(--ok)'); } return; }
    DB.vendors.push(meta({ id: typeof uid === 'function' ? uid() : '_' + Date.now().toString(36), name: name, gst: gst, addr: addr || '', cat: 'Challan party', notes: 'Added from a delivery challan' }));
    toast('✅ ' + name + ' saved to Vendor Directory with GSTIN', 'var(--ok)');
    try { audit('Vendor saved: ' + name + ' (from challan, GSTIN ' + gst + ')', 'var(--ok)'); } catch (e) {}
  };

  /* ───────────── 🚗 vehicle profile ───────────── */
  function days(d) { if (!d) return null; return Math.floor((new Date(d) - new Date(new Date().toISOString().slice(0, 10))) / 864e5); }
  function chip(d) { var n = days(d); if (n === null) return '<span class="chip chip-muted">no date</span>'; var c = n < 0 ? 'chip-err' : n <= 30 ? 'chip-warn' : 'chip-ok'; return '<span class="chip ' + c + '">' + (n < 0 ? 'expired ' + (-n) + ' d ago' : n === 0 ? 'expires today' : n + ' days left') + '</span>'; }
  function fd(d) { try { return d ? fmtDate(d) : '—'; } catch (e) { return d || '—'; } }
  var ICON = { car: '🚗', bike: '🏍', scooter: '🛵', truck: '🚚', tempo: '🛻', van: '🚐', bus: '🚌', jeep: '🚙', tractor: '🚜', crane: '🏗', forklift: '🏗' };
  function icon(t) { t = String(t || '').toLowerCase(); for (var k in ICON) if (t.indexOf(k) >= 0) return ICON[k]; return '🚗'; }
  window.twVehProfile = function (i) {
    var v = (DB.vehicles || [])[i]; if (!v) return;
    var o = $i('tw-vp'); if (o) o.remove();
    var std = [['RC Book', 'rcExpiry', 'rcData', 'rcFile'], ['Insurance', 'insExpiry', 'insData', 'insFile'], ['PUC', 'pucExpiry', 'pucData', 'pucFile'], ['Fitness', 'fitExpiry', 'fitData', 'fitFile']];
    var extra = (v.extraDocs || []).filter(Boolean);
    var cloud = null; try { var sc = twCloudScan(['vehicles']); cloud = sc.vehicles && sc.vehicles.ids[v.id]; } catch (e) {}
    var acts = [].concat(DB.activityLog || [], DB.log || []).filter(function (e) { return e && nk(e.msg).indexOf(nk(v.regNo)) >= 0; }).slice(0, 12);
    var due = std.map(function (s) { return days(v[s[1]]); }).concat(extra.map(function (x) { return days(x.expiry); })).filter(function (n) { return n !== null; });
    var worst = due.length ? Math.min.apply(null, due) : null;
    var row = function (k, val) { return val ? '<div class="vp-kv"><span>' + k + '</span><b>' + val + '</b></div>' : ''; };
    var mob = String(v.driverMob || '').replace(/[^\d+]/g, '');
    o = document.createElement('div'); o.id = 'tw-vp'; o.className = 'overlay on'; o.style.zIndex = 10050;
    o.innerHTML = '<div class="modal modal-wide" style="max-width:760px">'
      + '<button class="modal-close" onclick="document.getElementById(\'tw-vp\').remove()"><svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>'
      + '<div class="modal-title">Vehicle profile</div><div class="modal-sub">' + E(v.type || '') + (v.model ? ' · ' + E(v.model) : '') + (v.year ? ' · ' + E(v.year) : '') + '</div>'
      + '<div class="vp-hero"><div class="vp-ic">' + icon(v.type) + '</div><div style="flex:1;min-width:0"><div class="vp-reg">' + E(v.regNo || '—') + '</div><div class="vp-sub">' + E([v.model, v.year, v.type].filter(Boolean).join(' · ')) + '</div>'
      + '<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">' + (worst === null ? '<span class="chip chip-muted">no expiry dates</span>' : worst < 0 ? '<span class="chip chip-err">⚠ a document has expired</span>' : worst <= 30 ? '<span class="chip chip-warn">⏰ renewal due within ' + worst + ' days</span>' : '<span class="chip chip-ok">✓ all documents valid</span>') + (cloud ? (cloud === 'cloud' ? '<span class="chip chip-info">☁ in the cloud</span>' : '<span class="chip chip-warn">⏳ only on this device</span>') : '') + '</div></div></div>'
      + '<div class="vp-grid"><div class="vp-card"><div class="vp-h">Details</div>' + row('Registration', E(v.regNo)) + row('Type', E(v.type)) + row('Make / model', E(v.model)) + row('Year', E(v.year)) + row('Engine no.', E(v.engine)) + row('Chassis no.', E(v.chassis)) + row('Insurance company', E(v.insCo)) + row('Policy no.', E(v.insNo)) + (v.rem ? '<div class="vp-note">' + E(v.rem) + '</div>' : '') + '</div>'
      + '<div class="vp-card"><div class="vp-h">Driver</div>' + (v.driver ? '<div style="font-size:16px;font-weight:800">👤 ' + E(v.driver) + '</div>' + (mob ? '<div style="margin-top:4px">' + E(v.driverMob) + '</div><div style="display:flex;gap:6px;margin-top:8px"><a class="btn btn-outline btn-sm" href="tel:' + E(mob) + '">📞 Call</a><a class="btn btn-outline btn-sm" target="_blank" href="https://wa.me/' + E(mob.replace(/^\+/, '').replace(/^(\d{10})$/, '91$1')) + '">💬 WhatsApp</a></div>' : '') : '<div style="color:var(--t3)">No driver set.</div>') + '</div></div>'
      + '<div class="vp-card"><div class="vp-h">Documents & expiry</div><table class="vp-t">' + std.map(function (s) { return '<tr><td><b>' + s[0] + '</b></td><td>' + fd(v[s[1]]) + '</td><td>' + (v[s[1]] ? chip(v[s[1]]) : '') + '</td><td style="text-align:right">' + (v[s[2]] ? '<button class="btn btn-outline btn-sm" onclick="downloadVehicleDoc(' + i + ',\'' + s[0] + '\')">👁 View</button>' : '<span style="color:var(--t3);font-size:12px">no file</span>') + '</td></tr>'; }).join('')
      + extra.map(function (x, j) { return '<tr><td><b>' + E(x.label || 'Document') + '</b>' + (x.note ? '<div style="font-size:11px;color:var(--t3)">' + E(x.note) + '</div>' : '') + '</td><td>' + fd(x.expiry) + '</td><td>' + (x.expiry ? chip(x.expiry) : '') + '</td><td style="text-align:right">' + (x.url ? '<button class="btn btn-outline btn-sm" onclick="twViewFile(DB.vehicles[' + i + '].extraDocs[' + j + '].url, DB.vehicles[' + i + '].extraDocs[' + j + '].name)">👁 View</button>' : '') + '</td></tr>'; }).join('') + '</table>'
      + '<button class="btn btn-ghost btn-sm" style="margin-top:6px" onclick="document.getElementById(\'tw-vp\').remove();twVehDocs(' + i + ')">＋ Add a document</button></div>'
      + '<div class="vp-card"><div class="vp-h">History</div>' + (acts.length ? acts.map(function (a) { return '<div class="vp-hist"><span>' + E(a.ts || a.time || a.date || '') + '</span>' + E(a.msg) + (a.by ? ' <i>— ' + E(a.by) + '</i>' : '') + '</div>'; }).join('') : '<div style="color:var(--t3)">Nothing recorded yet.</div>') + '</div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="twVehProfilePrint(' + i + ')">🖨 Print</button><button class="btn btn-ghost" onclick="twVehProfileShare(' + i + ')">💬 Share</button><button class="btn btn-ghost" onclick="document.getElementById(\'tw-vp\').remove()">Close</button><button class="btn btn-primary" onclick="document.getElementById(\'tw-vp\').remove();editVehicle(' + i + ')">✏️ Edit</button></div></div>';
    document.body.appendChild(o);
    o.addEventListener('mousedown', function (e) { if (e.target === o) o.remove(); });
  };
  function text(v) {
    return '*' + (v.regNo || 'Vehicle') + '*' + (v.model ? '\n' + v.model : '') + (v.type ? ' (' + v.type + ')' : '') + (v.driver ? '\nDriver: ' + v.driver + (v.driverMob ? ' · ' + v.driverMob : '') : '')
      + [['RC', 'rcExpiry'], ['Insurance', 'insExpiry'], ['PUC', 'pucExpiry'], ['Fitness', 'fitExpiry']].filter(function (k) { return v[k[1]]; }).map(function (k) { return '\n' + k[0] + ' valid till ' + fd(v[k[1]]); }).join('');
  }
  window.twVehProfileShare = function (i) { var v = DB.vehicles[i]; if (v) window.open('https://wa.me/?text=' + encodeURIComponent(text(v)), '_blank'); };
  window.twVehProfilePrint = function (i) {
    var v = DB.vehicles[i]; if (!v) return; var w = window.open('', '_blank'); if (!w) { uiAlert('Allow pop-ups to print.'); return; }
    var co = (typeof getActiveOrFirstCompany === 'function' ? getActiveOrFirstCompany() : cos()[0]) || {};
    var rows = [['Registration', v.regNo], ['Type', v.type], ['Make / model', v.model], ['Year', v.year], ['Engine no.', v.engine], ['Chassis no.', v.chassis], ['Driver', (v.driver || '') + (v.driverMob ? ' · ' + v.driverMob : '')], ['Insurance', (v.insCo || '') + (v.insNo ? ' · ' + v.insNo : '')], ['RC valid till', fd(v.rcExpiry)], ['Insurance valid till', fd(v.insExpiry)], ['PUC valid till', fd(v.pucExpiry)], ['Fitness valid till', fd(v.fitExpiry)]].concat((v.extraDocs || []).filter(Boolean).map(function (x) { return [x.label, x.expiry ? 'valid till ' + fd(x.expiry) : '']; }));
    w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="tw-co" content="' + E(co.id || '') + '"><title>Vehicle ' + E(v.regNo) + '</title><style>body{font-family:Arial,sans-serif;margin:0;padding:10mm}table{border-collapse:collapse;width:100%}td{border:1px solid #cbd5e1;padding:7px 10px;font-size:13px}td:first-child{width:35%;font-weight:700;background:#f8fafc}</style></head><body><h2 style="margin:6px 0 2px">Vehicle details — ' + E(v.regNo) + '</h2><div style="color:#64748b;margin-bottom:10px">' + E(co.name || '') + ' · printed ' + new Date().toLocaleDateString('en-IN') + '</div><table>' + rows.filter(function (r) { return r[1] && String(r[1]).replace(/[—·\s]/g, ''); }).map(function (r) { return '<tr><td>' + E(r[0]) + '</td><td>' + E(r[1]) + '</td></tr>'; }).join('') + '</table><div style="margin-top:50px;display:flex;justify-content:flex-end"><div style="text-align:center;width:240px"><div class="tw-sign-slot" style="height:90px"></div><div style="border-top:1px solid #64748b;padding-top:4px;font-size:12px">Authorized Signatory</div></div></div></body></html>');
    w.document.close(); setTimeout(function () { try { w.print(); } catch (e) {} }, 400);
  };
  /* profile button + clickable number on every vehicle card */
  setInterval(function () {
    var g = $i('vehicle-grid'); if (!g || !g.offsetParent) return;
    [].forEach.call(g.children, function (card, i) {
      if (card.querySelector('.vp-btn') || !(DB.vehicles || [])[i]) return;
      var b = card.querySelector('button[onclick^="editVehicle("]'); if (!b) return;
      var idx = +((/editVehicle\((\d+)\)/.exec(b.getAttribute('onclick')) || [])[1]); if (isNaN(idx)) return;
      var p = document.createElement('button'); p.className = 'btn btn-primary btn-sm vp-btn'; p.style.fontSize = '10px'; p.textContent = '👁 Profile'; p.onclick = function (e) { e.stopPropagation(); twVehProfile(idx); };
      b.parentNode.insertBefore(p, b);
      var reg = card.querySelector('div[style*="font-weight:700"]'); if (reg) { reg.style.cursor = 'pointer'; reg.title = 'Open profile'; reg.onclick = function () { twVehProfile(idx); }; }
    });
  }, 1200);

  var st = document.createElement('style');
  st.textContent = '#tw-vp .vp-hero{display:flex;gap:14px;align-items:center;padding:14px;border-radius:18px;background:linear-gradient(135deg,color-mix(in oklab,var(--accent) 10%,transparent),transparent);border:1px solid var(--b1);margin-bottom:12px}'
    + '#tw-vp .vp-ic{width:64px;height:64px;border-radius:18px;background:var(--s1);display:flex;align-items:center;justify-content:center;font-size:34px;box-shadow:0 6px 18px -8px rgba(0,0,0,.3)}'
    + '#tw-vp .vp-reg{font-size:26px;font-weight:900;letter-spacing:.04em;font-family:var(--fm)}#tw-vp .vp-sub{color:var(--t3);font-size:13px}'
    + '#tw-vp .vp-grid{display:grid;grid-template-columns:1.3fr 1fr;gap:12px}@media(max-width:640px){#tw-vp .vp-grid{grid-template-columns:1fr}}'
    + '#tw-vp .vp-card{border:1px solid var(--b1);border-radius:16px;padding:12px 14px;margin-bottom:12px;background:var(--s1)}#tw-vp .vp-h{font-size:11px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--accent);margin-bottom:8px}'
    + '#tw-vp .vp-kv{display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-bottom:1px dashed var(--b1);font-size:13px}#tw-vp .vp-kv span{color:var(--t3)}#tw-vp .vp-note{margin-top:8px;font-size:12.5px;color:var(--t2);background:var(--s3);border-radius:10px;padding:8px}'
    + '#tw-vp .vp-t{width:100%;border-collapse:collapse;font-size:13px}#tw-vp .vp-t td{padding:7px 4px;border-bottom:1px solid var(--b1)}#tw-vp .vp-hist{font-size:12.5px;padding:5px 0;border-bottom:1px dashed var(--b1)}#tw-vp .vp-hist span{color:var(--t3);margin-right:8px;font-size:11.5px}';
  (document.head || document.documentElement).appendChild(st);
})();

/* ═══════════════════════════════════════════════════════════════════════
   9.78 — files that "could not be shown" / letterhead PDFs that would not load
   1. A download that fails is retried straight from the server (bypassing a
      copy the browser kept from before file viewing was switched on).
   2. Once a PDF letterhead has been read, the Master's TugWatch stores the
      picture of it as the letterhead (PDF kept as letterheadPdf) — so every
      device and every print uses the picture, no PDF reading needed again.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (typeof window.twDocBlob === 'function') {
    var o = window.twDocBlob;
    window.twDocBlob = function (src, onProg) {
      return o.apply(this, arguments).catch(function (err) {
        var u = String(src).split('#')[0]; if (!/^https?:/i.test(u)) throw err;
        return fetch(u, { cache: 'reload', mode: 'cors', credentials: 'omit' }).catch(function () { return fetch(u + (u.indexOf('?') >= 0 ? '&' : '?') + 'twcb=' + Date.now(), { cache: 'no-store', mode: 'cors', credentials: 'omit' }); })
          .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); })
          .catch(function () { var bk = (u.match(/\/b\/([^\/]+)\/o\//) || [])[1] || ''; try { window.__twCorsBuckets = window.__twCorsBuckets || {}; if (bk) window.__twCorsBuckets[bk] = 1; } catch (x) {} throw new Error((err && err.message || 'NetworkError') + (bk ? ' — file storage "' + bk + '"' : '')); });
      });
    };
    try { twDocBlob = window.twDocBlob; } catch (e) {}
  }
  function isPdf(u) { return /\.pdf($|\?|#)|application%2Fpdf|%2Epdf/i.test(String(u || '')) || /\.pdf/i.test(decodeURIComponent(String(u || '').split('?')[0])); }
  var doing = {};
  setInterval(function () {
    if (!window.CU || CU.role !== 'master' || typeof twImgOf !== 'function' || typeof uploadAttachment !== 'function') return;
    (DB.companies || []).filter(Boolean).forEach(function (co) {
      var u = co.letterheadImage || co.letterhead; if (!u || !isPdf(u) || doing[co.id]) return;
      var img = twImgOf(u); if (!img || img === u || String(img).slice(0, 5) !== 'data:') return;
      doing[co.id] = 1;
      fetch(img).then(function (r) { return r.blob(); }).then(function (b) {
        var f = new File([b], String(co.name || 'company').replace(/[^\w]+/g, '_') + '_letterhead.' + (/webp/.test(b.type) ? 'webp' : 'jpg'), { type: b.type });
        uploadAttachment(f, 'companies/' + co.id, function (r) {
          if (!r || !r.url) { doing[co.id] = 0; return; }
          var c = (DB.companies || []).filter(function (x) { return x && x.id === co.id; })[0]; if (!c) return;
          c.letterheadPdf = c.letterheadPdf || u; if (c.letterheadImage === u) c.letterheadImage = r.url; if (c.letterhead === u) c.letterhead = r.url;
          saveDB(); try { audit('Letterhead of ' + c.name + ' stored as a picture (PDF kept) — prints everywhere now', 'var(--ok)'); } catch (e) {}
          toast('✅ ' + c.name + ' letterhead is now ready for every print', 'var(--ok)');
        });
      }).catch(function () { doing[co.id] = 0; });
    });
  }, 15000);
})();
