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
  function nextNo(date) {
    var y = String(date || todayS()).slice(0, 4), n = (DB.invoices || []).filter(function (i) { return i && (i.docType === 'Outward Challan' || i.type === 'Outward Challan') && String(i.no || '').indexOf('CH/' + y + '/') === 0; }).map(function (i) { return +String(i.no).split('/')[2] || 0; });
    return 'CH/' + y + '/' + String((n.length ? Math.max.apply(null, n) : 0) + 1).padStart(3, '0');
  }

  /* ───────────── options (used by the form and on its own) ───────────── */
  function optsHtml(o) {
    var co = coById(o.coId), L = lhs(co);
    return '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px">'
      + '<div class="fg" style="margin:0"><label class="fl">Company (letterhead) *</label><select class="fi" id="ch-co" onchange="twChRedraw()">' + cos().map(function (c) { return '<option value="' + E(c.id) + '"' + (c.id === co.id ? ' selected' : '') + '>' + E(c.name) + '</option>'; }).join('') + '</select></div>'
      + '<div class="fg" style="margin:0"><label class="fl">Letterhead</label><select class="fi" id="ch-lh">' + (L.length ? L.map(function (x) { return '<option value="' + E(x.id) + '"' + (x.id === o.lhId ? ' selected' : '') + '>' + E(x.name) + '</option>'; }).join('') : '<option value="">Company name & address (no image)</option>') + '</select>' + (boss() ? '<a href="#" style="font-size:11px" onclick="event.preventDefault();twChLetterheads(document.getElementById(\'ch-co\').value)">＋ add / manage letterheads</a>' : '') + '</div>'
      + '<div class="fg" style="margin:0"><label class="fl">Challan no.</label><input class="fi" id="ch-no" value="' + E(o.no || nextNo(o.date)) + '"></div>'
      + '<div class="fg" style="margin:0"><label class="fl">Sent to *</label><select class="fi" id="ch-dt">' + dests().map(function (d) { return '<option' + (d === o.destType ? ' selected' : '') + '>' + E(d) + '</option>'; }).join('') + '</select>' + (boss() ? '<a href="#" style="font-size:11px" onclick="event.preventDefault();twChDests()">⚙️ change this list</a>' : '') + '</div>'
      + '<div class="fg" style="margin:0"><label class="fl">Name / address</label><input class="fi" id="ch-dn" value="' + E(o.destName || '') + '" placeholder="e.g. vessel name, office"></div>'
      + '<div class="fg" style="margin:0"><label class="fl">Vehicle no.</label><input class="fi" id="ch-veh" value="' + E(o.vehicle || '') + '" placeholder="GJ-10-AB-1234"></div>'
      + '<div class="fg" style="margin:0"><label class="fl">Driver</label><input class="fi" id="ch-drv" value="' + E(o.driver || '') + '"></div>'
      + '<div class="fg" style="margin:0"><label class="fl">From</label><input class="fi" id="ch-from" value="' + E(o.fromLoc || '') + '" placeholder="Office store"></div>'
      + '<div class="fg" style="margin:0"><label class="fl">To (place)</label><input class="fi" id="ch-to" value="' + E(o.toLoc || '') + '" placeholder="Jetty / port"></div></div>';
  }
  function readOpts() { var g = function (id) { var e = $i(id); return e ? e.value.trim() : ''; }; return { coId: g('ch-co'), lhId: g('ch-lh'), no: g('ch-no'), destType: g('ch-dt'), destName: g('ch-dn'), vehicle: g('ch-veh'), driver: g('ch-drv'), fromLoc: g('ch-from'), toLoc: g('ch-to') }; }
  window.twChRedraw = function () { var box = $i('ch-box'); if (!box) return; var o = readOpts(); o.lhId = ''; box.innerHTML = optsHtml(o); };

  /* ───────────── make + print ───────────── */
  function makeChallan(o, recs) {
    var r0 = recs[0] || {};
    var ch = meta({ id: uidX(), docType: 'Outward Challan', type: 'Outward Challan', no: o.no || nextNo(r0.date), date: r0.date || todayS(), clientName: (o.destType || '') + (o.destName ? ': ' + o.destName : (o.destType === 'Vessel' && r0.vessel ? ': ' + vn(r0.vessel) : '')),
      items: recs.map(function (m) { return { desc: m.item + (m.cat ? ' (' + m.cat + ')' : ''), qty: +m.qty || 0, unit: m.unit || '', rate: 0, amount: 0 }; }), subtotal: 0, gstRate: 0, gstAmt: 0, total: 0, received: 0, status: 'Sent',
      coId: o.coId, lhId: o.lhId, vehicle: o.vehicle, driver: o.driver, fromLoc: o.fromLoc || r0.supplier || '', toLoc: o.toLoc, vessel: r0.vessel || '', rcvby: r0.rcvby || '', matBatch: r0.batch || '', matIds: recs.map(function (m) { return m.id; }), notes: r0.rem || '' });
    DB.invoices = DB.invoices || []; DB.invoices.push(ch);
    recs.forEach(function (m) { m.challanNo = ch.no; m.challanId = ch.id; });
    saveDB(); try { audit('Outward challan ' + ch.no + ' made for ' + ch.clientName + ' (' + recs.length + ' item(s))', 'var(--ok)'); } catch (e) {}
    try { renderInvoices(); } catch (e) {}
    return ch;
  }
  window.twChallanPrint = function (ch) {
    var co = coById(ch.coId), L = lhs(co), lh = L.filter(function (x) { return x.id === ch.lhId; })[0] || L[0];
    var head = lh ? '<div style="text-align:center;margin-bottom:12px"><img src="' + E(lh.img) + '" style="width:100%;max-height:150px;object-fit:contain"></div>' : (typeof generateCompanyLetterheadHeader === 'function' ? generateCompanyLetterheadHeader(co) : '<h2>' + E(co.name) + '</h2>');
    var html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + E(ch.no) + ' — Outward challan</title><style>body{font-family:Arial,sans-serif;margin:24px 30px;color:#0f172a;font-size:13px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #94a3b8;padding:7px 9px;text-align:left}th{background:#f1f5f9}.k td{border:0;padding:3px 0}@media print{button{display:none}@page{margin:12mm}}</style></head><body>'
      + head + '<div style="text-align:center;font-size:18px;font-weight:800;letter-spacing:1px;margin:6px 0 12px;text-decoration:underline">OUTWARD / DELIVERY CHALLAN</div>'
      + '<table class="k" style="margin-bottom:12px"><tr><td style="width:50%"><b>Challan no.:</b> ' + E(ch.no) + '</td><td><b>Date:</b> ' + E(fd(ch.date)) + '</td></tr>'
      + '<tr><td><b>Sent to:</b> ' + E(ch.clientName) + '</td><td>' + (ch.vessel ? '<b>Vessel:</b> ' + E(vn(ch.vessel)) : '') + '</td></tr>'
      + '<tr><td><b>From:</b> ' + E(ch.fromLoc || '—') + '</td><td><b>To:</b> ' + E(ch.toLoc || '—') + '</td></tr>'
      + '<tr><td><b>Vehicle no.:</b> ' + E(ch.vehicle || '—') + '</td><td><b>Driver:</b> ' + E(ch.driver || '—') + '</td></tr></table>'
      + '<table><tr><th style="width:40px">#</th><th>Description of goods</th><th style="width:90px;text-align:right">Qty</th><th style="width:90px">Unit</th><th style="width:150px">Remarks</th></tr>'
      + (ch.items || []).map(function (it, i) { return '<tr><td>' + (i + 1) + '</td><td>' + E(it.desc) + '</td><td style="text-align:right">' + E(it.qty) + '</td><td>' + E(it.unit || '') + '</td><td></td></tr>'; }).join('')
      + '<tr><td></td><td style="text-align:right"><b>Total items</b></td><td style="text-align:right"><b>' + (ch.items || []).length + '</b></td><td colspan="2"></td></tr></table>'
      + (ch.notes ? '<div style="margin-top:8px">Remarks: ' + E(ch.notes) + '</div>' : '')
      + '<div style="font-size:11.5px;margin-top:10px;color:#475569">Goods sent for own use / delivery — not for sale.</div>'
      + '<div style="display:flex;justify-content:space-between;margin-top:60px;font-size:12.5px"><div style="text-align:center">______________________<br>Issued by<br>' + E(co.name) + '</div><div style="text-align:center">______________________<br>Driver</div><div style="text-align:center">______________________<br>Received by' + (ch.rcvby ? '<br>' + E(ch.rcvby) : '') + '</div></div>'
      + '<div style="margin-top:20px"><button onclick="print()">🖨 Print / Save as PDF</button></div></body></html>';
    var w = window.open('', '_blank'); if (!w) { uiAlert('Allow pop-ups for this site to print the challan.'); return; }
    w.document.open(); w.document.write(html); w.document.close(); setTimeout(function () { try { w.print(); } catch (e) {} }, 700);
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
