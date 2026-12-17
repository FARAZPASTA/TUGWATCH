/* ═══════════════════════════════════════════════════════════════════════
   9.64 — Outward challan straight from Material Provided
   • In the Material Provided form: "🧾 Make an outward challan" — choose
     the company (its letterhead is printed), which letterhead, where it is
     sent (Vessel / Head office / Branch office / Workshop / … — your own
     list), vehicle, driver, from / to. "Save & print challan" saves the
     items AND makes the challan, numbered CH/2026/001 …, printed on the
     letterhead.
   • An existing delivery: 👁 View → 🧾 Challan. Invoice / Outward Challan
     page: "＋ Challan from Material Provided" picks any delivery.
   • Extra letterheads only for challans can be added per company.
   • Challans are kept in Invoice / Outward Challan (type Outward Challan)
     and print again from there on the letterhead.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function fd(d) { try { return d ? fmtDate(d) : ''; } catch (e) { return d || ''; } }
  function vn(id) { try { return vname(id); } catch (e) { return id || ''; } }
  function todayS() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function boss() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin')); }
  function cos() { return (DB.companies || []).filter(Boolean); }
  function coById(id) { return cos().filter(function (c) { return c.id === id; })[0] || (typeof getActiveOrFirstCompany === 'function' ? getActiveOrFirstCompany() : cos()[0]) || { name: 'TugWatch' }; }
  function uidX() { return typeof uid === 'function' ? uid() : '_' + Math.random().toString(36).slice(2, 9); }
  var DEST0 = ['Vessel', 'Head office', 'Branch office', 'Workshop', 'Store / warehouse', 'Vendor / repairer', 'Other'];
  function dests() { var c = DB.challanLists && Array.isArray(DB.challanLists.dest) && DB.challanLists.dest.length ? DB.challanLists.dest : DEST0; return c.filter(Boolean); }
  function lhs(co) { var L = []; if (co && (co.letterheadImage || co.letterhead)) L.push({ id: 'main', name: 'Main letterhead', img: co.letterheadImage || co.letterhead }); ((co && co.challanLetterheads) || []).forEach(function (x) { if (x && x.img) L.push(x); }); return L; }
  function prefixOf(co) {
    if (co && co.challanPrefix) return String(co.challanPrefix).trim();
    var w = String((co && co.name) || 'TW').toUpperCase().replace(/\b(PVT|PRIVATE|LTD|LIMITED|LLP|M\/S|THE|AND|CO)\b/g, ' ').split(/[^A-Z0-9]+/).filter(Boolean);
    return (w.map(function (x) { return x[0]; }).join('') || 'CH').slice(0, 4);
  }
  /* 9.77: numbering per company and financial year (April–March): AM/26-27/001 — restarts each April.
     Old numbers (AM / 002) of the same company in the same year are counted, so the series continues. */
  function fyOf(date) { var d = String(date || todayS()), y = +d.slice(0, 4), m = +d.slice(5, 7); if (!y) { var t = new Date(); y = t.getFullYear(); m = t.getMonth() + 1; } var s0 = m >= 4 ? y : y - 1; return { start: s0, label: String(s0).slice(2) + '-' + String(s0 + 1).slice(2) }; }
  window.twFyOf = fyOf;
  function isCh(i) { return i && (i.docType === 'Outward Challan' || i.type === 'Outward Challan'); }
  function chOfCo(co) { var p = prefixOf(co); return (DB.invoices || []).filter(function (i) { return isCh(i) && (i.coId ? i.coId === co.id : String(i.no || '').toUpperCase().replace(/\s/g, '').indexOf(p.toUpperCase().replace(/\s/g, '') + '/') === 0); }); }
  function nextNo(date, coId) {
    var co = coById(coId) || {}, p = prefixOf(co), fy = fyOf(date);
    var n = chOfCo(co).filter(function (i) { return fyOf(i.date).start === fy.start; }).map(function (i) { var m = String(i.no || '').match(/(\d+)\s*$/); return m ? +m[1] : 0; });
    var seq = String((n.length ? Math.max.apply(null, n) : 0) + 1).padStart(3, '0');
    return co.challanNoStyle === 'plain' ? p + ' / ' + seq : p + '/' + fy.label + '/' + seq;
  }
  window.twChNextNo = nextNo;
  window.twChNumbering = function (coId) {
    var co = coById(coId); if (!co || !boss()) return;
    var p = window.prompt('Challan number prefix for ' + co.name + ':', prefixOf(co)); if (p == null) return; p = p.trim().toUpperCase().replace(/\s*\/\s*$/, '');
    var fyStyle = confirm('Number by financial year?\n\nOK  →  ' + (p || 'CH') + '/' + fyOf().label + '/001  (restarts every 1 April)\nCancel  →  ' + (p || 'CH') + ' / 001  (one running series)');
    co.challanPrefix = p; co.challanNoStyle = fyStyle ? '' : 'plain'; saveDB();
    try { audit('Challan numbering for ' + co.name + ': ' + nextNo(todayS(), co.id).replace(/\d+$/, '###'), 'var(--accent)'); } catch (e) {}
    var el = $i('ch-no'); if (el && ($i('ch-co') || {}).value === co.id) el.value = nextNo(todayS(), co.id);
    toast('Next challan: ' + nextNo(todayS(), co.id), 'var(--ok)');
  };

  /* ───────────── options (used by the form and on its own) ───────────── */
  function optsHtml(o) {
    var co = coById(o.coId), L = lhs(co), via = o.mode === 'through';
    var f = function (lab, inner, cls) { return '<div class="fg ' + (cls || '') + '" style="margin:0"><label class="fl">' + lab + '</label>' + inner + '</div>'; };
    var i = function (id, v, ph) { return '<input class="fi" id="' + id + '" value="' + E(v || '') + '"' + (ph ? ' placeholder="' + E(ph) + '"' : '') + '>'; };
    return '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px">'
      + f('Company (letterhead) *', '<select class="fi" id="ch-co" onchange="twChRedraw()">' + cos().map(function (c) { return '<option value="' + E(c.id) + '"' + (c.id === co.id ? ' selected' : '') + '>' + E(c.name) + '</option>'; }).join('') + '</select>')
      + f('Letterhead', '<select class="fi" id="ch-lh"><option value="">Automatic (company letterhead)</option>' + L.filter(function (x) { return x.id !== 'main'; }).map(function (x) { return '<option value="' + E(x.id) + '"' + (x.id === o.lhId ? ' selected' : '') + '>' + E(x.name) + '</option>'; }).join('') + '</select>' + (boss() ? '<a href="#" style="font-size:11px" onclick="event.preventDefault();twChLetterheads(document.getElementById(\'ch-co\').value)">＋ add / manage letterheads</a>' : ''))
      + f('Challan no.' + (boss() ? ' <a href="#" style="font-size:11px;font-weight:500" onclick="event.preventDefault();twChNumbering(\'' + E(co.id) + '\')">⚙️ numbering</a>' : ''), i('ch-no', o.no || nextNo(o.date, co.id)))
      + f('Sent by', '<select class="fi" id="ch-mode" onchange="twChRedraw()"><option value="vehicle">🚚 Vehicle (driver / veh no / licence)</option><option value="through"' + (via ? ' selected' : '') + '>👤 Through a person (through / mobile / KTTN)</option></select>')
      + f('Sent to *', '<select class="fi" id="ch-dt">' + dests().map(function (d) { return '<option' + (d === o.destType ? ' selected' : '') + '>' + E(d) + '</option>'; }).join('') + '</select>' + (boss() ? '<a href="#" style="font-size:11px" onclick="event.preventDefault();twChDests()">⚙️ change this list</a>' : ''))
      + f('M/s. (name on the challan)', '<input class="fi" id="ch-dn" list="ch-dn-l" autocomplete="off" value="' + E(o.destName || '') + '" placeholder="pick a saved party or type a new one"><datalist id="ch-dn-l">' + (typeof twPartyList === 'function' ? twPartyList() : []).map(function (p) { return '<option value="' + E(p.name) + '">' + E(p.kind + (p.gst ? ' · ' + p.gst : '')) + '</option>'; }).join('') + '</datalist>')
      + f('Party GSTIN', '<input class="fi" id="ch-pgst" data-nocaps autocomplete="off" style="text-transform:uppercase" value="' + E(o.destGst || '') + '" placeholder="e.g. 24AAPFA2336N1Z9 (if any)">')
      + f('Place / address', i('ch-to', o.toLoc, 'e.g. Navlakhi Port / Gandhidham'))
      + (via
        ? f('Through', i('ch-thr', o.through, 'person / courier')) + f('MO (mobile)', i('ch-mob', o.mobile)) + f('KTTN name', i('ch-kttn', o.kttn))
        : f('Driver name', i('ch-drv', o.driver)) + f('Vehicle no.', i('ch-veh', o.vehicle, 'GJ-10-AB-1234')) + f('Licence no.', i('ch-lic', o.licence)))
      + f('No. of parcels', '<input class="fi" id="ch-par" type="number" min="1" value="' + E(o.parcels || 1) + '">')
      + f('From', i('ch-from', o.fromLoc, 'Office store')) + '</div>';
  }
  function readOpts() {
    var g = function (id) { var e = $i(id); return e ? e.value.trim() : ''; };
    var o = { coId: g('ch-co'), lhId: g('ch-lh'), no: g('ch-no'), mode: g('ch-mode') || 'vehicle', destType: g('ch-dt'), destName: g('ch-dn'), destGst: g('ch-pgst').toUpperCase().replace(/\s+/g, ''), toLoc: g('ch-to'), fromLoc: g('ch-from'), parcels: +g('ch-par') || 1 };
    if (o.mode === 'through') { o.through = g('ch-thr'); o.mobile = g('ch-mob'); o.kttn = g('ch-kttn'); } else { o.driver = g('ch-drv'); o.vehicle = g('ch-veh'); o.licence = g('ch-lic'); }
    return o;
  }
  window.twChRedraw = function () { var box = $i('ch-box'); if (!box) return; var o = readOpts(); var cid = o.coId; var keepNo = box.getAttribute('data-co') === cid; if (!keepNo) o.no = ''; box.setAttribute('data-co', cid); box.innerHTML = optsHtml(o); };

  /* ───────────── make + print ───────────── */
  function makeChallan(o, recs) {
    var r0 = recs[0] || {};
    var name = o.destName || (o.destType === 'Vessel' && r0.vessel ? vn(r0.vessel) : '');
    if (o.no) { var nn = String(o.no).toUpperCase().replace(/\s/g, ''), dupe = chOfCo(coById(o.coId) || {}).filter(function (i) { return String(i.no || '').toUpperCase().replace(/\s/g, '') === nn; })[0];
      if (dupe && !confirm('Challan no. ' + o.no + ' is already used (' + (dupe.clientName || '') + ', ' + (dupe.date || '') + ').\n\nOK = use the next free number (' + nextNo(r0.date, o.coId) + ')\nCancel = keep ' + o.no + ' anyway')) {} else if (dupe) o.no = nextNo(r0.date, o.coId); }
    var ch = meta({ id: uidX(), docType: 'Outward Challan', type: 'Outward Challan', no: o.no || nextNo(r0.date, o.coId), date: r0.date || todayS(), clientName: name || o.destType || '', clientGst: o.destGst || '', destType: o.destType || '',
      items: recs.map(function (m) { return { desc: m.item + (m.cat ? ' (' + m.cat + ')' : ''), qty: +m.qty || 0, unit: m.unit || '', rate: 0, amount: 0 }; }), subtotal: 0, gstRate: 0, gstAmt: 0, total: 0, received: 0, status: 'Sent',
      coId: o.coId, lhId: o.lhId, mode: o.mode || 'vehicle', vehicle: o.vehicle || '', driver: o.driver || '', licence: o.licence || '', through: o.through || '', mobile: o.mobile || '', kttn: o.kttn || '', parcels: o.parcels || 1,
      fromLoc: o.fromLoc || r0.supplier || '', toLoc: o.toLoc || '', vessel: r0.vessel || '', rcvby: r0.rcvby || '', matBatch: r0.batch || '', matIds: recs.map(function (m) { return m.id; }), notes: r0.rem || '' });
    DB.invoices = DB.invoices || []; DB.invoices.push(ch);
    try { if (typeof twPartyRemember === 'function') twPartyRemember(name, o.destGst, o.toLoc); } catch (e) {}
    recs.forEach(function (m) { m.challanNo = ch.no; m.challanId = ch.id; });
    saveDB(); try { audit('Delivery challan ' + ch.no + ' made for ' + (ch.clientName || ch.destType) + ' (' + recs.length + ' item(s))', 'var(--ok)'); } catch (e) {}
    try { renderInvoices(); } catch (e) {}
    return ch;
  }
  /* Layout as the company's own challan: M/s. block, DELIVERY CHALLAN, driver/vehicle/licence (or
     through/MO/KTTN), Item NO / Description / Qty grid, PARCEL box, GST No., Authorized Signatory. */
  window.twChallanPrint = function (ch) {
    var co = coById(ch.coId), extra = ((co && co.challanLetterheads) || []).filter(function (x) { return x.id === ch.lhId; })[0];
    var head = extra ? '<div style="text-align:center;margin-bottom:6px"><img src="' + E(extra.img) + '" style="width:100%;max-height:150px;object-fit:contain"></div>'
      : (typeof twLhHeaderHtml === 'function' ? twLhHeaderHtml(co) : '') || (typeof generateCompanyLetterheadHeader === 'function' ? generateCompanyLetterheadHeader(co) : '<h2 style="text-align:center">' + E(co.name) + '</h2>');
    var foot = !extra && typeof twLhFooterHtml === 'function' ? twLhFooterHtml(co) : '';
    var d = String(ch.date || '').split('-'), dt = d.length === 3 ? d[2] + '/' + d[1] + '/' + d[0] : (ch.date || '');
    var via = ch.mode === 'through';
    var items = (ch.items || []).slice(), rows = Math.max(18, items.length);
    var B = 'border:1px solid #4338ca;';
    var html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + E(ch.no) + ' — Delivery challan</title><style>'
      + '@page{size:A4;margin:10mm 12mm}body{font-family:Calibri,Arial,sans-serif;color:#111;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}'
      + 'table{border-collapse:collapse;width:100%}td{' + B + 'padding:2px 6px;font-size:12.5px;font-weight:700;height:19px;vertical-align:middle}'
      + '.l{font-weight:700}.g td{height:19px}.n{text-align:center}.big{font-size:26px;font-weight:800;text-align:center}'
      + '@media print{.np{display:none}}</style></head><body>' + head
      + '<table><colgroup><col style="width:11%"><col style="width:59%"><col style="width:30%"></colgroup>'
      + '<tr><td rowspan="4" style="vertical-align:top;text-align:center">M/s.</td><td style="font-size:15px;font-weight:800">' + E(String(ch.clientName || ch.destType || '').toUpperCase()) + '</td>'
      + '<td rowspan="2" style="background:#a6a6a6;text-align:center;color:#7030a0;font-style:italic;font-size:16px;font-weight:800">DELIVERY CHALLAN</td></tr>'
      + '<tr><td>' + E(String(ch.toLoc || '').toUpperCase()) + (ch.clientGst ? '<span style="float:right">GSTIN: ' + E(ch.clientGst) + '</span>' : '') + '</td></tr>'
      + (via
        ? '<tr><td>THROGH :- ' + E(ch.through || '') + '</td><td>Challan No. ' + E(ch.no) + '</td></tr><tr><td><span style="display:inline-block;width:45%">MO :- ' + E(ch.mobile || '') + '</span>KTTN NAME :- ' + E(ch.kttn || '') + '</td><td>DATE :- ' + E(dt) + '</td></tr>'
        : '<tr><td>Driver Name :- ' + E(ch.driver || '') + '</td><td>Challan No. ' + E(ch.no) + '</td></tr><tr><td><span style="display:inline-block;width:45%">Veh No. :- ' + E(ch.vehicle || '') + '</span>LICENCE NO :- ' + E(ch.licence || '') + '</td><td>Date :- ' + E(dt) + '</td></tr>')
      + '<tr><td colspan="3" style="height:6px;padding:0;border-left:1px solid #4338ca;border-right:1px solid #4338ca"></td></tr>'
      + '<tr><td class="n">Item NO</td><td class="n">Description</td><td class="n">Qty</td></tr>';
    for (var k = 0; k < rows; k++) {
      var it = items[k];
      html += '<tr class="g"><td class="n" style="font-weight:400">' + (it ? k + 1 : '') + '</td><td style="font-weight:400">' + (it ? E(it.desc) : '') + '</td><td class="n" style="font-weight:400">' + (it ? E(it.qty) + (it.unit ? ' ' + E(it.unit) : '') : '') + '</td></tr>';
    }
    html += '<tr><td colspan="2" rowspan="2" class="big" style="height:90px">PARCEL ' + String(ch.parcels || 1).padStart(2, '0') + '</td><td style="height:19px">M/s. ' + E(co.name || '') + '</td></tr>'
      + '<tr><td class="tw-sign-slot" style="height:70px"></td></tr>'
      + '<tr><td colspan="2" style="font-size:22px;font-weight:800;text-align:center;height:30px">' + (co.gst ? 'GST No. ' + E(co.gst) : '') + '</td><td style="font-size:11.5px">Authorized Signatory</td></tr></table>'
      + (ch.notes ? '<div style="font-size:11.5px;margin-top:6px">Remarks: ' + E(ch.notes) + '</div>' : '') + foot
      + '<div class="np" style="margin-top:14px"><button onclick="print()">🖨 Print / Save as PDF</button></div></body></html>';
    var w = window.open('', '_blank'); if (!w) { uiAlert('Allow pop-ups for this site to print the challan.'); return; }
    w.document.open(); w.document.write(html); w.document.close();
    var imgs = w.document.images, left = imgs.length, go = function () { setTimeout(function () { try { w.print(); } catch (e) {} }, 250); };
    if (!left) go(); else [].forEach.call(imgs, function (im) { if (im.complete) { if (--left <= 0) go(); } else im.onload = im.onerror = function () { if (--left <= 0) go(); }; });
  };
  if (typeof printInvoiceById === 'function') {
    var oP = printInvoiceById;
    printInvoiceById = window.printInvoiceById = function (id) { var inv = (DB.invoices || []).filter(function (i) { return i && i.id === id; })[0]; if (inv && (inv.docType === 'Outward Challan' || inv.type === 'Outward Challan') && !(inv.total > 0)) return twChallanPrint(inv); return oP.apply(this, arguments); };
  }

  /* ───────────── challan for a saved delivery ───────────── */
  function recsOf(m) { return m.batch ? (DB.materials || []).filter(function (x) { return x && x.batch === m.batch; }).sort(function (a, b) { return (a.line || 0) - (b.line || 0); }) : [m]; }
  window.twChallanFor = function (matId) {
    var m = (DB.materials || []).filter(function (x) { return x && x.id === matId; })[0]; if (!m) return;
    var recs = recsOf(m);
    var ex = m.challanId && (DB.invoices || []).filter(function (i) { return i && i.id === m.challanId; })[0];
    var o0 = { coId: (typeof getActiveOrFirstCompany === 'function' ? (getActiveOrFirstCompany() || {}).id : ''), destType: 'Vessel', destName: vn(m.vessel), date: m.date, fromLoc: m.supplier, toLoc: '' };
    var w = document.createElement('div'); w.id = 'tw-ch'; var old = $i('tw-ch'); if (old) old.remove();
    w.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:10200;padding:12px';
    w.innerHTML = '<div class="modal" style="max-width:720px;width:100%;max-height:92vh;overflow:auto;background:var(--s1,#fff);border-radius:16px;padding:18px"><div style="font-size:18px;font-weight:800;margin-bottom:4px">🧾 Outward challan — ' + E(vn(m.vessel)) + '</div>'
      + '<div style="font-size:12.5px;color:var(--t3);margin-bottom:10px">' + fd(m.date) + ' · ' + recs.length + ' item(s): ' + E(recs.map(function (x) { return x.item + ' ' + x.qty + ' ' + (x.unit || ''); }).join(', ').slice(0, 200)) + '</div>'
      + (ex ? '<div style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:10px;padding:8px 12px;margin-bottom:10px;font-size:13px">Challan <b>' + E(ex.no) + '</b> already made for this delivery. <button class="btn btn-sm btn-primary" id="ch-reprint">🖨 Print it again</button></div>' : '')
      + '<div id="ch-box">' + optsHtml(o0) + '</div>'
      + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-ch\').remove()">Cancel</button><button class="btn btn-primary" id="ch-go">🧾 Make & print challan</button></div></div>';
    document.body.appendChild(w);
    if (ex) $i('ch-reprint').onclick = function () { twChallanPrint(ex); };
    $i('ch-go').onclick = function () { var o = readOpts(); if (!o.destType) return; var ch = makeChallan(o, recs); w.remove(); twChallanPrint(ch); toast('🧾 Challan ' + ch.no + ' made', 'var(--ok)'); };
  };
  /* button in the delivery View */
  var vt = setInterval(function () {
    var v = $i('tw-matv'); if (!v || v.querySelector('.tw-ch-btn')) return;
    var dn = v.querySelector('#twmv-dn') || [].filter.call(v.querySelectorAll('button'), function (b) { return /Delivery note/.test(b.textContent); })[0]; if (!dn) return;
    var ed = v.querySelector('[onclick*="twMatEdit"]'), id = ed ? (ed.getAttribute('onclick').match(/twMatEdit\('([^']+)'/) || [])[1] : null;
    if (!id) { var m = (DB.materials || []).filter(function (x) { return x && v.textContent.indexOf(x.item) >= 0; })[0]; id = m && m.id; }
    if (!id) return;
    var b = document.createElement('button'); b.className = 'btn btn-outline btn-sm tw-ch-btn'; b.textContent = '🧾 Challan'; b.onclick = function () { v.remove(); twChallanFor(id); }; dn.parentNode.insertBefore(b, dn);
  }, 600);

  /* ───────────── inside the Material Provided form ───────────── */
  var CH = null;
  setInterval(function () {
    var f = $i('twmf'); if (!f) { CH = null; return; }
    if ($i('twmf-ch')) return;
    var rem = $i('twmf-rem'); if (!rem) return;
    var host = rem.closest('.fg');
    CH = CH || { on: false, o: { coId: (typeof getActiveOrFirstCompany === 'function' ? (getActiveOrFirstCompany() || {}).id : ''), destType: 'Vessel' } };
    host.insertAdjacentHTML('beforebegin', '<div id="twmf-ch" style="border:1px dashed var(--b2);border-radius:10px;padding:8px 10px;margin:8px 0"><label style="display:flex;gap:6px;align-items:center;font-weight:700;font-size:13px"><input type="checkbox" id="ch-on" ' + (CH.on ? 'checked' : '') + '> 🧾 Make an outward challan with these items (printed on the company letterhead)</label><div id="ch-box" style="margin-top:8px;display:' + (CH.on ? 'block' : 'none') + '">' + optsHtml(CH.o) + '</div></div>');
    $i('ch-on').onchange = function () { CH.on = this.checked; $i('ch-box').style.display = CH.on ? 'block' : 'none'; var sv = f.querySelector('.btn-primary:last-child'); if (sv) sv.textContent = CH.on ? '💾 Save & print challan' : '💾 Save'; };
    f.addEventListener('input', function (e) { if (e.target.closest && e.target.closest('#ch-box')) CH.o = readOpts(); }, true);
    f.addEventListener('change', function (e) { if (e.target.closest && e.target.closest('#ch-box')) CH.o = readOpts(); }, true);
    if (CH.on) { var sv = f.querySelector('.btn-primary:last-child'); if (sv) sv.textContent = '💾 Save & print challan'; }
  }, 400);
  if (window.twMF && typeof twMF.save === 'function') {
    var oSave = twMF.save;
    twMF.save = function () {
      var want = CH && CH.on, o = want ? ($i('ch-box') ? readOpts() : CH.o) : null, before = {};
      (DB.materials || []).forEach(function (m) { if (m && m.id) before[m.id] = 1; });
      if (want && !o.vehicle && !confirm('No vehicle number for the challan — continue?')) return;
      var r = oSave.apply(this, arguments);
      if (want && !$i('twmf')) {
        var recs = (DB.materials || []).filter(function (m) { return m && m.id && !before[m.id]; });
        if (!recs.length) { var b = (DB.materials || []).filter(Boolean).slice(-1)[0]; if (b) recs = recsOf(b); }
        if (recs.length) { var ch = makeChallan(o, recs); twChallanPrint(ch); toast('🧾 Challan ' + ch.no + ' made', 'var(--ok)'); }
        CH = null;
      }
      return r;
    };
  }

  /* ───────────── Invoice / Outward Challan page: from Material Provided ───────────── */
  setInterval(function () {
    var pg = $i('p-invoices'); if (!pg || pg.querySelector('.tw-ch-from')) return;
    var hdr = pg.querySelector('.page-hdr > div:last-child'); if (!hdr) return;
    var b = document.createElement('button'); b.className = 'btn btn-outline tw-ch-from'; b.textContent = '＋ Challan from Material Provided'; b.onclick = twChallanPick; hdr.insertBefore(b, hdr.lastElementChild);
  }, 1500);
  window.twChallanPick = function () {
    var seen = {}, L = (DB.materials || []).filter(Boolean).slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }).filter(function (m) { var k = m.batch || m.id; if (seen[k]) return false; seen[k] = 1; return true; }).slice(0, 80);
    var w = document.createElement('div'); w.id = 'tw-chp'; var old = $i('tw-chp'); if (old) old.remove();
    w.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:10150;padding:12px';
    w.innerHTML = '<div class="modal" style="max-width:640px;width:100%;max-height:90vh;overflow:auto;background:var(--s1,#fff);border-radius:16px;padding:18px"><div style="font-size:18px;font-weight:800;margin-bottom:8px">🧾 Pick a delivery for the challan</div>'
      + (L.length ? L.map(function (m) { var R = recsOf(m); return '<div style="border:1px solid var(--b1);border-radius:10px;padding:8px 10px;margin-bottom:6px;cursor:pointer;display:flex;justify-content:space-between;gap:8px" onclick="document.getElementById(\'tw-chp\').remove();twChallanFor(\'' + E(m.id) + '\')"><div><b>' + E(vn(m.vessel)) + '</b> · ' + fd(m.date) + '<div style="font-size:12px;color:var(--t3)">' + E(R.map(function (x) { return x.item + ' ' + x.qty + ' ' + (x.unit || ''); }).join(', ').slice(0, 140)) + '</div></div><div style="white-space:nowrap;font-size:12px">' + R.length + ' item(s)' + (m.challanNo ? '<br><span class="chip chip-ok" style="font-size:10px">' + E(m.challanNo) + '</span>' : '') + '</div></div>'; }).join('') : '<div style="color:var(--t3)">No material provided yet.</div>')
      + '<div style="text-align:right;margin-top:8px"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-chp\').remove()">Close</button></div></div>';
    document.body.appendChild(w);
  };

  /* ───────────── lists: destinations, letterheads ───────────── */
  window.twChDests = function () {
    var t = window.prompt('Where challans are sent — separate with commas:', dests().join(', ')); if (t == null) return;
    var L = t.split(',').map(function (x) { return x.trim(); }).filter(Boolean); if (!L.length) return;
    DB.challanLists = Object.assign({}, DB.challanLists || {}, { dest: L }); saveDB();
    var s = $i('ch-dt'); if (s) { var cur = s.value; s.innerHTML = L.map(function (d) { return '<option' + (d === cur ? ' selected' : '') + '>' + E(d) + '</option>'; }).join(''); }
    toast('Saved', 'var(--ok)');
  };
  window.twChLetterheads = function (coId) {
    if (!boss()) return; var co = coById(coId); if (!co || !co.id) { uiAlert('Add the company first (Companies page).'); return; }
    var w = document.createElement('div'); w.id = 'tw-chl'; var old = $i('tw-chl'); if (old) old.remove();
    w.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:10300;padding:12px';
    function draw() {
      var L = lhs(co);
      w.innerHTML = '<div class="modal" style="max-width:600px;width:100%;max-height:90vh;overflow:auto;background:var(--s1,#fff);border-radius:16px;padding:18px"><div style="font-size:18px;font-weight:800;margin-bottom:8px">🖋 Letterheads for challans — ' + E(co.name) + '</div>'
        + (L.length ? L.map(function (x) { return '<div style="border:1px solid var(--b1);border-radius:10px;padding:8px;margin-bottom:8px"><div style="display:flex;justify-content:space-between;align-items:center"><b>' + E(x.name) + '</b>' + (x.id !== 'main' ? '<button class="btn btn-ghost btn-sm" style="color:var(--err)" data-del="' + E(x.id) + '">🗑</button>' : '<span style="font-size:11px;color:var(--t3)">from the company profile</span>') + '</div><img src="' + E(x.img) + '" style="width:100%;max-height:90px;object-fit:contain;margin-top:6px;background:#fff"></div>'; }).join('') : '<div style="color:var(--t3);margin-bottom:8px">No letterhead image yet — the company name and address are printed instead.</div>')
        + '<div class="fg"><label class="fl">Add a letterhead (image of the top part of the page)</label><input class="fi" id="chl-name" placeholder="Name, e.g. Jamnagar office"><label class="btn btn-outline btn-sm" style="cursor:pointer;margin-top:6px">⬆ Choose image<input type="file" id="chl-file" accept="image/*" style="display:none"></label> <span id="chl-st" style="font-size:12px;color:var(--t3)"></span></div>'
        + '<div style="text-align:right"><button class="btn btn-primary" onclick="document.getElementById(\'tw-chl\').remove();twChRedraw()">Done</button></div></div>';
      w.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { if (!confirm('Remove this letterhead?')) return; co.challanLetterheads = (co.challanLetterheads || []).filter(function (x) { return x.id !== b.getAttribute('data-del'); }); saveDB(); draw(); }; });
      $i('chl-file').onchange = function () {
        var f = this.files[0]; if (!f) return; var nm = ($i('chl-name').value || '').trim() || f.name.replace(/\.[^.]+$/, '');
        $i('chl-st').textContent = '⏳ uploading…';
        uploadAttachment(f, 'letterheads/' + co.id, function (r) {
          if (!r || !r.url) { $i('chl-st').textContent = 'Upload failed'; return; }
          co.challanLetterheads = (co.challanLetterheads || []).concat([{ id: uidX(), name: nm, img: r.url, at: new Date().toISOString(), by: CU ? CU.name : '' }]);
          saveDB(); try { audit('Challan letterhead added for ' + co.name + ': ' + nm, 'var(--accent)'); } catch (e) {} draw();
        });
      };
    }
    draw(); document.body.appendChild(w);
  };
})();
