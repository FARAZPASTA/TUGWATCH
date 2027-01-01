/* ═══════════════════════════════════════════════════════════════════════
   9.57 — Material Requests → Material Provided, one clean workflow
   • Every material request shows up automatically on Material Provided,
     tab "⏳ Pending from requests", grouped the way it was raised
     (one card per request: vessel, date, who raised it, all its items).
   • For each item: give now (qty), Provided / Not provided, reason.
     Saving creates the Material Provided records, updates the request
     (Provided / Partly provided / Not provided + reason), reduces stock,
     and can print one delivery note for the whole request.
   • Both pages redrawn the same tidy way: columns line up, long item lists
     are folded ("+8 more"), and every row has 👁 View with the full details.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function fd(d) { try { return d ? fmtDate(d) : '—'; } catch (e) { return d || '—'; } }
  function vn(id) { try { return vname(id); } catch (e) { return id || '—'; } }
  function n(x) { var v = parseFloat(x); return isNaN(v) ? 0 : v; }
  function nf(x) { return (Math.round(n(x) * 100) / 100).toLocaleString('en-IN'); }
  function todayS() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function boss() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin')); }
  function can(page, k) { if (boss()) return true; var r = typeof twAccRights === 'function' ? twAccRights(page) : null; return !!(r && r[k]); }
  function canProvide() { return can('mat-provided', 'a') || can('mat-request', 'e'); }
  function mats() { if (!Array.isArray(DB.materials)) DB.materials = (DB.materials && typeof DB.materials === 'object' ? Object.keys(DB.materials).map(function (q) { return DB.materials[q]; }).filter(Boolean) : []); return DB.materials; }
  function reqs() { if (!Array.isArray(DB.requests)) DB.requests = (DB.requests && typeof DB.requests === 'object' ? Object.keys(DB.requests).map(function (q) { return DB.requests[q]; }).filter(Boolean) : []); return DB.requests; }
  function overlay(id, w, html) {
    var o = $i(id); if (o) o.remove();
    o = document.createElement('div'); o.id = id; o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:9500;padding:12px';
    o.innerHTML = '<div class="modal" style="max-width:' + w + 'px;width:100%;max-height:92vh;overflow:auto;background:var(--s1,#fff);border-radius:16px;padding:20px">' + html + '</div>';
    o.onclick = function (e) { if (e.target === o) o.remove(); };
    document.body.appendChild(o); return o;
  }
  /* split a typed list "OIL FILTER - 316, BY PASS FILTER, HAND GLOVES" into items */
  function splitItems(s) {
    s = String(s || '').trim(); if (!s) return [];
    var parts = s.split(/\s*(?:\n|;|,(?!\d))\s*/).map(function (x) { return x.trim(); }).filter(Boolean);
    return parts.length ? parts : [s];
  }
  function itemsCell(s, max) {
    var L = splitItems(s); max = max || 2;
    if (L.length <= max) return '<b>' + L.map(E).join('<br>') + '</b>';
    return '<b>' + L.slice(0, max).map(E).join('<br>') + '</b> <span class="chip chip-accent" style="font-size:10px">+' + (L.length - max) + ' more</span>';
  }
  var ST_LABEL = { Fulfilled: 'Provided', 'Partly provided': 'Partly provided', 'Not provided': 'Not provided', Pending: 'Pending', Approved: 'Approved', Rejected: 'Rejected', 'Clarification Required': 'Returned' };
  var ST_CHIP = { Fulfilled: 'chip-ok', 'Partly provided': 'chip-warn', 'Not provided': 'chip-err', Rejected: 'chip-err', 'Clarification Required': 'chip-warn', Approved: 'chip-accent', Pending: 'chip-accent' };
  function chip(st) { return '<span class="chip ' + (ST_CHIP[st] || 'chip-muted') + '" style="font-size:10px">' + E(ST_LABEL[st] || st || '—') + '</span>'; }
  function isOpen(r) { return r && (['Pending', 'Approved', 'Clarification Required'].indexOf(r.status || 'Pending') >= 0 || (r.status === 'Partly provided' && r.partOpen)); }
  function left(r) { return Math.max(0, n(r.qty) - n(r.providedQty)); }

  /* requests raised together = one batch */
  function bkey(r) { if (r.batch) return r.batch; var ts = String(r._ts || '').replace(/:\d\d(\s*[ap]m)?$/i, '$1'); return 'B|' + r.vessel + '|' + r.date + '|' + (r.reqby || r._by || '') + '|' + ts; }
  function batches(list) {
    var map = {}, order = [];
    list.forEach(function (r) { var k = bkey(r); if (!map[k]) { map[k] = []; order.push(k); } map[k].push(r); });
    return order.map(function (k) { var it = map[k]; return { key: k, items: it, vessel: it[0].vessel, date: it[0].date, by: it[0].reqby || it[0]._by || '—', urg: it.some(function (x) { return /urgent|critical/i.test(x.urg || ''); }) ? 'Urgent' : (it[0].urg || 'Normal'), refs: it.map(function (x) { return x.ref; }).filter(Boolean) }; });
  }
  function refRange(b) { var r = b.refs; return !r.length ? '' : r.length === 1 ? r[0] : r[0] + ' … ' + r[r.length - 1]; }
  /* new multi-item requests get a shared batch id */
  if (typeof submitMultiMatReq === 'function') {
    var oSub = submitMultiMatReq;
    submitMultiMatReq = window.submitMultiMatReq = function () {
      var before = reqs().length, r = oSub.apply(this, arguments), id = 'MRB' + Date.now().toString(36);
      if (reqs().length > before) { reqs().slice(before).forEach(function (x) { if (x) x.batch = id; }); saveDB(); }
      return r;
    };
  }

  /* ───────────── Material Provided page ───────────── */
  var MP = { tab: '' };
  function mount(pageId, boxId) {
    var pg = $i(pageId); if (!pg) return null;
    var old = pg.querySelector(':scope > .data-card'); if (old) old.style.display = 'none';
    var box = $i(boxId); if (!box) { box = document.createElement('div'); box.id = boxId; (old ? old.parentNode : pg).insertBefore(box, old || null); }
    return box;
  }
  window.renderMatProvided = renderMatProvided = function () {
    var box = mount('p-mat-provided', 'tw-mp'); if (!box) return;
    var q = String((($i('mat-search') || {}).value || '')).toLowerCase();
    var open = reqs().filter(isOpen);
    if (!MP.tab) MP.tab = open.length ? 'pending' : 'done';
    var tabs = '<div style="display:flex;gap:6px;margin-bottom:10px"><button class="btn btn-sm ' + (MP.tab === 'pending' ? 'btn-primary' : 'btn-outline') + ' tw-ro-ok" onclick="twMP(\'pending\')">⏳ Pending from requests <b>' + batches(open).length + '</b></button><button class="btn btn-sm ' + (MP.tab === 'done' ? 'btn-primary' : 'btn-outline') + ' tw-ro-ok" onclick="twMP(\'done\')">✅ Provided <b>' + mats().filter(Boolean).length + '</b></button></div>';
    if (MP.tab === 'pending') { box.innerHTML = tabs + pendingHtml(open, q); return; }
    var rows = mats().filter(function (m) { return m && (!q || [m.item, vn(m.vessel), m.supplier, m.rcvby, m.reqRef, m.rem, m.via === 'direct' ? 'direct delivered vendor 🚚 ' + (m.at || '') + ' ' + (m.dn || '') : m.via === 'local' ? 'local bought' : ''].join(' ').toLowerCase().indexOf(q) >= 0); })
      .sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
    var th = function (t, s) { return '<th style="text-align:left;padding:8px 8px;font-size:10.5px;color:var(--t3);font-weight:800;letter-spacing:.5px;text-transform:uppercase;white-space:nowrap;' + (s || '') + '">' + t + '</th>'; };
    var td = function (h, s) { return '<td style="padding:8px;vertical-align:top;border-top:1px solid var(--b1);' + (s || '') + '">' + h + '</td>'; };
    box.innerHTML = tabs + (rows.length ? '<div class="data-card" style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:13px"><tr>'
      + '<th style="width:34px;padding:8px"><input type="checkbox" class="tw-chk-master" onclick="toggleSelectAll(this,\'materials\')" title="Select all"></th>'
      + th('Date') + th('Vessel') + th('Items') + th('Qty', 'text-align:right') + th('Supplier') + th('Cost (₹)', 'text-align:right') + th('Received by') + th('Request') + th('Added by') + th('') + '</tr>'
      + rows.map(function (m) {
          var id = m.id || String(mats().indexOf(m)), chk = typeof TW_SELECTION !== 'undefined' && TW_SELECTION.col === 'materials' && TW_SELECTION.ids.has(id);
          return '<tr>' + td('<input type="checkbox" class="tw-chk-row" data-col="materials" data-id="' + E(id) + '" ' + (chk ? 'checked ' : '') + 'onchange="onRowSelectToggle(this,\'materials\',\'' + E(id) + '\')">')
            + td(fd(m.date), 'white-space:nowrap') + td('<b>' + E(vn(m.vessel)) + '</b>') + td(itemsCell(m.item), 'min-width:220px;max-width:360px')
            + td(nf(m.qty) + ' ' + E(m.unit || ''), 'text-align:right;white-space:nowrap;font-family:var(--fm)') + td((m.via === 'direct' ? '<span title="Vendor delivered direct to the tug' + (m.at ? ' at ' + E(m.at) : '') + (m.dn ? ' · challan ' + E(m.dn) : '') + '">🚚 </span>' : m.via === 'local' ? '<span title="Bought locally by the crew">🛒 </span>' : '') + E(m.supplier || '—')) + td(n(m.cost) ? '₹' + nf(m.cost) : '—', 'text-align:right;font-family:var(--fm)')
            + td(E(m.rcvby || '—')) + td(m.reqRef ? '<span class="chip chip-muted" style="font-size:10px">' + E(m.reqRef) + '</span>' : '—')
            + td('<span style="font-size:11px;color:var(--t3)">' + E(m._by || '—') + '<br>' + E(m._ts || '') + '</span>')
            + td('<div style="display:flex;gap:4px"><button class="btn btn-outline btn-sm tw-ro-ok" onclick="twMatView(\'' + E(id) + '\')">👁 View</button>' + (can('mat-provided', 'e') ? '<button class="btn btn-ghost btn-sm" title="Edit" onclick="openEdit(\'mat\',' + mats().indexOf(m) + ')">✏️</button>' : '') + (can('mat-provided', 'd') ? '<button class="btn btn-ghost btn-sm" title="Delete" style="color:var(--err)" onclick="twMatDel(\'' + E(id) + '\')">🗑</button>' : '') + '</div>', 'white-space:nowrap') + '</tr>';
        }).join('') + '</table></div>' : '<div class="data-card" style="padding:24px;color:var(--t3)">' + (q ? 'Nothing matches "' + E(q) + '".' : 'No material provided yet.') + '</div>');
  };
  window.twMP = function (t) { MP.tab = t; renderMatProvided(); };
  function pendingHtml(open, q) {
    var B = batches(open).filter(function (b) { return !q || [vn(b.vessel), b.by, refRange(b)].concat(b.items.map(function (r) { return r.item; })).join(' ').toLowerCase().indexOf(q) >= 0; });
    if (!B.length) return '<div class="data-card" style="padding:24px;color:var(--t3)">✓ Nothing pending — every material request has been dealt with.</div>';
    var cp = canProvide();
    return B.map(function (b) {
      var bid = E(b.key);
      return '<div class="data-card tw-mpb" data-key="' + bid + '" style="margin-bottom:12px"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:10px 14px;border-bottom:1px solid var(--b1)">'
        + '<div style="font-weight:800;font-size:15px">🚢 ' + E(vn(b.vessel)) + '</div><span style="font-size:12px;color:var(--t3)">' + fd(b.date) + ' · ' + E(refRange(b)) + ' · raised by ' + E(b.by) + '</span>' + (/urgent/i.test(b.urg) ? '<span class="chip chip-err" style="font-size:10px">URGENT</span>' : '')
        + '<span style="margin-left:auto;font-size:12px;color:var(--t3)">' + b.items.length + ' item(s)</span></div>'
        + '<div style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:13px"><tr style="color:var(--t3);font-size:10.5px;text-transform:uppercase;letter-spacing:.5px"><th style="text-align:left;padding:7px 10px">Item</th><th style="text-align:right;padding:7px">Asked</th><th style="text-align:right;padding:7px">Given</th><th style="padding:7px;text-align:left">Give now</th><th style="padding:7px;text-align:left">Result</th><th style="padding:7px;text-align:left">Reason (if not given in full)</th><th style="padding:7px;text-align:right">Cost ₹</th></tr>'
        + b.items.map(function (r) {
            var lf = left(r);
            return '<tr data-id="' + E(r.id) + '" style="border-top:1px solid var(--b1)"><td style="padding:7px 10px"><b>' + E(r.item) + '</b>' + (r.inStock ? ' <span class="chip chip-ok" style="font-size:9px">IN STOCK' + (r.stockQty != null ? ' · ' + r.stockQty : '') + '</span>' : '') + (r.status === 'Partly provided' ? ' ' + chip(r.status) : '') + '</td>'
              + '<td style="padding:7px;text-align:right;white-space:nowrap">' + nf(r.qty) + ' ' + E(r.unit || '') + '</td><td style="padding:7px;text-align:right">' + (n(r.providedQty) ? nf(r.providedQty) : '—') + '</td>'
              + '<td style="padding:7px"><input class="fi tw-mp-q" type="number" min="0" step="any" value="' + lf + '" style="width:90px" ' + (cp ? '' : 'disabled') + ' oninput="twMPRow(this)"></td>'
              + '<td style="padding:7px"><select class="fi tw-mp-r" style="width:150px" ' + (cp ? '' : 'disabled') + ' onchange="twMPRow(this)"><option value="give">✅ Provided</option><option value="part">◐ Part now, rest later</option><option value="no">❌ Not provided</option><option value="later">⏳ Decide later</option></select></td>'
              + '<td style="padding:7px"><input class="fi tw-mp-why" placeholder="e.g. out of stock / ordered / not needed" style="min-width:200px" ' + (cp ? '' : 'disabled') + '></td>'
              + '<td style="padding:7px"><input class="fi tw-mp-c" type="number" min="0" step="any" placeholder="optional" style="width:100px;text-align:right" ' + (cp ? '' : 'disabled') + '></td></tr>';
          }).join('') + '</table></div>'
        + (cp ? '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;padding:10px 14px;border-top:1px solid var(--b1)">'
          + '<div class="fg" style="margin:0"><label class="fl">Date provided</label><input class="fi tw-mp-d" type="date" value="' + todayS() + '"></div>'
          + '<div class="fg" style="margin:0"><label class="fl">Supplier / from</label><input class="fi tw-mp-s" placeholder="Store, vendor…"></div>'
          + '<div class="fg" style="margin:0"><label class="fl">Received by (on board)</label><input class="fi tw-mp-rb" placeholder="Name"></div>'
          + '<div class="fg" style="margin:0"><label class="fl">Remarks</label><input class="fi tw-mp-rem"></div></div>'
          + '<div style="display:flex;gap:8px;justify-content:flex-end;padding:0 14px 12px;flex-wrap:wrap"><button class="btn btn-outline btn-sm" onclick="twMPAll(this,\'give\')">✅ All provided</button><button class="btn btn-outline btn-sm" onclick="twMPAll(this,\'no\')">❌ None provided</button><button class="btn btn-primary btn-sm" onclick="twMPSave(this)">💾 Save</button></div>'
          : '<div style="padding:8px 14px;font-size:12px;color:var(--t3)">👁 You can see what is pending. Marking items as provided needs Add on Mat. Provided.</div>')
        + '</div>';
    }).join('');
  }
  window.twMPRow = function (el) {
    var tr = el.closest('tr'), r = reqs().filter(function (x) { return x && x.id === tr.getAttribute('data-id'); })[0]; if (!r) return;
    var res = tr.querySelector('.tw-mp-r'), q = tr.querySelector('.tw-mp-q'), why = tr.querySelector('.tw-mp-why');
    if (el === res) { if (res.value === 'no') q.value = 0; else if ((res.value === 'give' || res.value === 'part') && !n(q.value)) q.value = left(r); }
    if (el === q && n(q.value) > 0 && res.value === 'no') res.value = 'give';
    var short = res.value === 'give' && n(q.value) < left(r);
    why.style.borderColor = (res.value === 'no' || short) && !why.value.trim() ? '#f59e0b' : '';
    why.placeholder = res.value === 'no' ? 'Why not provided? (required)' : short ? 'Why less than asked? (required)' : 'e.g. out of stock / ordered / not needed';
  };
  window.twMPAll = function (btn, v) { btn.closest('.tw-mpb').querySelectorAll('.tw-mp-r').forEach(function (s) { s.value = v; twMPRow(s); }); };
  window.twMPSave = function (btn) {
    if (!canProvide()) { uiAlert('You need Add permission on Mat. Provided for this.'); return; }
    var card = btn.closest('.tw-mpb'), g = function (c) { var e = card.querySelector(c); return e ? e.value.trim() : ''; };
    var date = g('.tw-mp-d') || todayS(), sup = g('.tw-mp-s'), rb = g('.tw-mp-rb'), rem = g('.tw-mp-rem');
    var rows = [].map.call(card.querySelectorAll('tr[data-id]'), function (tr) {
      var r = reqs().filter(function (x) { return x && x.id === tr.getAttribute('data-id'); })[0];
      return { r: r, q: n(tr.querySelector('.tw-mp-q').value), res: tr.querySelector('.tw-mp-r').value, why: tr.querySelector('.tw-mp-why').value.trim(), cost: n(tr.querySelector('.tw-mp-c').value) };
    }).filter(function (x) { return x.r && x.res !== 'later'; });
    if (!rows.length) { uiAlert('Nothing to save — every item is set to "Later".'); return; }
    var miss = rows.filter(function (x) { return (x.res === 'no' || (x.res === 'give' && x.q < left(x.r))) && !x.why; });
    var over = rows.filter(function (x) { return x.res === 'part' && x.q >= left(x.r); }); over.forEach(function (x) { x.res = 'give'; });
    if (miss.length) { uiAlert('Please give a reason for:\n• ' + miss.map(function (x) { return x.r.item; }).join('\n• ')); return; }
    var zero = rows.filter(function (x) { return (x.res === 'give' || x.res === 'part') && !(x.q > 0); }); if (zero.length) { uiAlert('Enter the quantity given for:\n• ' + zero.map(function (x) { return x.r.item; }).join('\n• ')); return; }
    var who = (window.CU && CU.name) || '', ts = new Date().toLocaleString('en-IN'), given = [];
    if (sup && typeof findOrCreateVendor === 'function') try { findOrCreateVendor(sup, { cat: 'Stores', source: 'material provided' }); } catch (e) {}
    rows.forEach(function (x) {
      var r = x.r;
      if (x.res === 'give' || x.res === 'part') {
        var rec = meta({ id: uid(), date: date, vessel: r.vessel, item: r.item, qty: x.q, unit: r.unit || '', cost: x.cost, supplier: sup, rcvby: rb, rem: [rem, x.why].filter(Boolean).join(' · '), photos: [], reqId: r.id, reqRef: r.ref || '' });
        mats().push(rec); given.push({ item: r.item, qty: x.q, unit: r.unit || '', ref: r.ref || '', why: x.why });
        r.providedQty = n(r.providedQty) + x.q;
        r.status = r.providedQty >= n(r.qty) ? 'Fulfilled' : 'Partly provided'; r.partOpen = r.status === 'Partly provided' && x.res === 'part';
        r.dispatch_qty = r.providedQty; r.dispatch_date = date; r.dispatch_supplier = sup; r.dispatch_cost = n(r.dispatch_cost) + x.cost; r.dispatch_rem = x.why || rem;
        r.fulfilled_by = who; r.fulfilled_ts = ts; if (x.why) r.shortReason = x.why;
        if (r.stockId && typeof recordStockMove === 'function') { var sp = (DB.spares || []).filter(function (s) { return s && s.id === r.stockId; })[0]; if (sp) { try { recordStockMove({ spareId: r.stockId, type: 'Consumption', qty: x.q, vessel: r.vessel, ref: r.ref, rem: 'Provided against ' + r.ref }); if (n(sp.qty) < 0) sp.qty = 0; } catch (e) {} } }
      } else {
        r.status = n(r.providedQty) > 0 ? 'Partly provided' : 'Not provided'; r.partOpen = false; r.notProvidedReason = x.why; r.notProvidedBy = who; r.notProvidedTs = ts;
        given.push({ item: r.item, qty: 0, unit: r.unit || '', ref: r.ref || '', why: x.why, no: true });
      }
      r.history = (r.history || []).concat([{ at: ts, by: who, what: x.res !== 'no' ? 'Provided ' + x.q + ' ' + (r.unit || '') + (x.why ? ' — ' + x.why : '') : 'Not provided — ' + x.why }]);
    });
    saveDB();
    try { audit('Materials for ' + vn(rows[0].r.vessel) + ': ' + given.filter(function (x) { return !x.no; }).length + ' provided, ' + given.filter(function (x) { return x.no; }).length + ' not provided', 'var(--ok)'); } catch (e) {}
    try { updateBadges(); } catch (e) {}
    renderMatProvided(); try { renderMatReq(window._reqFilter || 'All'); } catch (e) {}
    var gv = given.filter(function (x) { return !x.no; });
    toast('✅ Saved — ' + gv.length + ' provided' + (given.length - gv.length ? ', ' + (given.length - gv.length) + ' not provided' : ''), 'var(--ok)');
    if (gv.length && confirm('Print a delivery note for these items?')) twDeliveryNote(rows[0].r.vessel, date, sup, rb, given);
  };
  window.twDeliveryNote = function (vid, date, sup, rb, list) {
    var co = (DB.companies || []).filter(Boolean)[0] || {};
    var html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Delivery note — ' + E(vn(vid)) + '</title><style>body{font-family:Arial,sans-serif;margin:28px;color:#0f172a}table{border-collapse:collapse;width:100%;font-size:13px;margin-top:12px}td,th{border:1px solid #cbd5e1;padding:7px 9px;text-align:left}th{background:#f1f5f9}@media print{button{display:none}}</style></head><body>'
      + '<div style="display:flex;justify-content:space-between;border-bottom:2px solid #1877f2;padding-bottom:8px"><div><div style="font-size:20px;font-weight:800">' + E(co.name || 'TugWatch') + '</div><div style="font-size:12px;color:#475569">Material delivery note</div></div><div style="font-size:12px;text-align:right">Vessel: <b>' + E(vn(vid)) + '</b><br>Date: ' + E(fd(date)) + '</div></div>'
      + '<div style="font-size:13px;margin-top:8px">Supplied from: <b>' + E(sup || '—') + '</b> &nbsp; · &nbsp; Received by: <b>' + E(rb || '—') + '</b></div>'
      + '<table><tr><th>#</th><th>Item</th><th>Qty</th><th>Request</th><th>Remarks</th></tr>' + list.map(function (x, i) { return '<tr><td>' + (i + 1) + '</td><td>' + E(x.item) + '</td><td>' + (x.no ? '<b style="color:#dc2626">Not provided</b>' : nf(x.qty) + ' ' + E(x.unit)) + '</td><td>' + E(x.ref) + '</td><td>' + E(x.why || '') + '</td></tr>'; }).join('') + '</table>'
      + '<div style="display:flex;justify-content:space-between;margin-top:60px;font-size:13px"><div>______________________<br>Issued by</div><div>______________________<br>Received by (vessel)</div></div><div style="margin-top:20px"><button onclick="print()">🖨 Print / Save as PDF</button></div></body></html>';
    var w = window.open('', '_blank'); if (!w) { uiAlert('Allow pop-ups for this site to print the delivery note.'); return; }
    w.document.open(); w.document.write(html); w.document.close();
  };

  /* view one Material Provided record */
  window.twMatView = function (id) {
    var m = mats().filter(function (x) { return x && (x.id === id || String(mats().indexOf(x)) === id); })[0]; if (!m) return;
    var L = splitItems(m.item), r = m.reqId ? reqs().filter(function (x) { return x && x.id === m.reqId; })[0] : null;
    var row = function (k, v) { return v ? '<tr><td style="padding:6px 10px;color:var(--t3);width:34%;border-top:1px solid var(--b1)">' + k + '</td><td style="padding:6px 10px;border-top:1px solid var(--b1)"><b>' + v + '</b></td></tr>' : ''; };
    overlay('tw-matv', 720, '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><div style="font-size:18px;font-weight:800">📦 Material provided — ' + E(vn(m.vessel)) + '</div><button class="btn btn-ghost btn-sm" onclick="document.getElementById(\'tw-matv\').remove()">✕</button></div>'
      + '<table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:12px">' + row('Date', E(fd(m.date))) + row('Vessel', E(vn(m.vessel))) + row('Quantity', E(nf(m.qty) + ' ' + (m.unit || ''))) + row('Supplier / from', E(m.supplier)) + row('Cost', n(m.cost) ? '₹ ' + nf(m.cost) : '') + row('Received by', E(m.rcvby)) + row('Remarks', E(m.rem))
      + row('Against request', r ? E((r.ref || '') + ' — asked ' + nf(r.qty) + ' ' + (r.unit || '') + ' by ' + (r.reqby || r._by || '—') + ' on ' + fd(r.date)) : (m.reqRef ? E(m.reqRef) : '')) + row('PO', m.po && m.po.no ? E(m.po.no + (m.po.date ? ' · ' + fd(m.po.date) : '')) : '') + row('Added by', E((m._by || '') + (m._ts ? ' · ' + m._ts : ''))) + '</table>'
      + '<div style="font-size:11px;font-weight:800;color:var(--accent);text-transform:uppercase;letter-spacing:.6px;margin-bottom:6px">Items (' + L.length + ')</div><div style="border:1px solid var(--b1);border-radius:10px;overflow:hidden">' + L.map(function (x, i) { return '<div style="display:flex;gap:10px;padding:7px 12px;' + (i ? 'border-top:1px solid var(--b1);' : '') + 'font-size:13px"><span style="color:var(--t3);width:22px;text-align:right">' + (i + 1) + '.</span><span>' + E(x) + '</span></div>'; }).join('') + '</div>'
      + (m.photos && m.photos.length ? '<div style="margin-top:10px;font-size:12px;color:var(--t3)">📷 ' + m.photos.length + ' photo(s): ' + m.photos.map(function (p) { return E(typeof p === 'string' ? p : (p.name || 'photo')); }).join(', ') + '</div>' : '')
      + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px"><button class="btn btn-outline btn-sm" onclick="twDeliveryNote(\'' + E(m.vessel) + '\',\'' + E(m.date) + '\',' + JSON.stringify(m.supplier || '').replace(/"/g, '&quot;') + ',' + JSON.stringify(m.rcvby || '').replace(/"/g, '&quot;') + ',[' + L.map(function (x, i) { return '{item:' + JSON.stringify(x).replace(/"/g, '&quot;') + ',qty:' + (L.length === 1 ? n(m.qty) : 0) + ',unit:' + JSON.stringify(L.length === 1 ? (m.unit || '') : '').replace(/"/g, '&quot;') + ',ref:' + JSON.stringify(m.reqRef || '').replace(/"/g, '&quot;') + '}'; }).join(',') + '])">🖨 Delivery note</button>' + (can('mat-provided', 'e') ? '<button class="btn btn-primary btn-sm" onclick="document.getElementById(\'tw-matv\').remove();openEdit(\'mat\',' + mats().indexOf(m) + ')">✏️ Edit</button>' : '') + '</div>');
  };
  window.twMatDel = function (id) {
    var i = mats().findIndex(function (x) { return x && (x.id === id || String(mats().indexOf(x)) === id); }); if (i < 0) return;
    var m = mats()[i];
    var go = function () {
      mats().splice(i, 1);
      if (m.reqId) { var r = reqs().filter(function (x) { return x && x.id === m.reqId; })[0]; if (r) { r.providedQty = Math.max(0, n(r.providedQty) - n(m.qty)); r.status = r.providedQty > 0 ? 'Partly provided' : 'Pending'; r.partOpen = r.providedQty > 0; } }
      saveDB(); try { audit('Deleted material provided: ' + String(m.item).slice(0, 60) + ' (' + vn(m.vessel) + ')', 'var(--warn)'); } catch (e) {} renderMatProvided(); try { renderMatReq(window._reqFilter || 'All'); } catch (e) {}
    };
    if (typeof uiConfirm === 'function') uiConfirm('Delete this material record?' + (m.reqId ? ' The request goes back to pending.' : ''), go); else if (confirm('Delete this material record?')) go();
  };

  /* ───────────── Material Requests page ───────────── */
  var FILTERS = [['All', 'All'], ['Open', '⏳ Open'], ['Fulfilled', '✅ Provided'], ['Partly provided', '◐ Partly provided'], ['Not provided', '❌ Not provided'], ['Rejected', '✕ Rejected']];
  window.renderMatReq = renderMatReq = function (filter) {
    if (filter !== undefined) window._reqFilter = filter;
    var f = window._reqFilter || 'All'; if (f === 'Pending') f = window._reqFilter = 'Open';
    var box = mount('p-mat-request', 'tw-mr'); if (!box) return;
    var bar = box.parentNode.querySelector('.filter-bar'); if (bar) [].forEach.call(bar.querySelectorAll('button'), function (b) { if (/renderMatReq\(/.test(b.getAttribute('onclick') || '')) b.style.display = 'none'; });
    (reqs() || []).forEach(function (r) { if (!r) return; if (!r.ref && r.reqNo) r.ref = r.reqNo; if (!r.urg && r.urgency) r.urg = r.urgency; if (!r._by && (r.requestedBy || r.by)) r._by = r.requestedBy || r.by; });
    var list = reqs().filter(Boolean).filter(function (r) { return f === 'All' ? true : f === 'Open' ? isOpen(r) : (r.status || 'Pending') === f; });
    var B = batches(list).reverse();   /* newest request first, its items in the order they were asked */
    var isB = boss() || can('mat-request', 'e');
    var head = '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">' + FILTERS.map(function (x) { var c = x[0] === 'All' ? reqs().filter(Boolean).length : reqs().filter(function (r) { return r && (x[0] === 'Open' ? isOpen(r) : (r.status || 'Pending') === x[0]); }).length; return '<button class="btn btn-sm ' + (f === x[0] ? 'btn-primary' : 'btn-outline') + ' tw-ro-ok" onclick="renderMatReq(\'' + x[0] + '\')">' + x[1] + ' <b>' + c + '</b></button>'; }).join('') + '</div>';
    if (!B.length) { box.innerHTML = head + '<div class="data-card" style="padding:24px;color:var(--t3)">No requests here.</div>'; return; }
    box.innerHTML = head + B.map(function (b) {
      var open = b.items.filter(isOpen).length;
      return '<div class="data-card" style="margin-bottom:12px"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:10px 14px;border-bottom:1px solid var(--b1)">'
        + '<div style="font-weight:800;font-size:15px">🚢 ' + E(vn(b.vessel)) + '</div><span style="font-size:12px;color:var(--t3)">' + fd(b.date) + ' · ' + E(refRange(b)) + ' · raised by ' + E(b.by) + '</span>' + (/urgent/i.test(b.urg) ? '<span class="chip chip-err" style="font-size:10px">URGENT</span>' : '')
        + '<div style="margin-left:auto;display:flex;gap:6px">' + '<button class="btn btn-outline btn-sm tw-ro-ok" onclick="twReqBatchView(\'' + E(b.key) + '\')">👁 View</button>' + (open && canProvide() ? '<button class="btn btn-primary btn-sm tw-ro-ok" onclick="twMP(\'pending\');go(\'mat-provided\')">📦 Provide</button>' : '') + '</div></div>'
        + '<div style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:13px"><tr style="color:var(--t3);font-size:10.5px;text-transform:uppercase;letter-spacing:.5px"><th style="text-align:left;padding:7px 10px">Ref</th><th style="text-align:left;padding:7px">Item</th><th style="text-align:right;padding:7px">Asked</th><th style="text-align:right;padding:7px">Given</th><th style="text-align:left;padding:7px">Status</th><th style="text-align:left;padding:7px">Note</th><th></th></tr>'
        + b.items.map(function (r) {
            var idx = reqs().indexOf(r);
            var note = r.notProvidedReason || r.shortReason || r.rejected_reason || r.returnReason || '';
            var btns = (isB && (r.status || 'Pending') === 'Pending' ? '<button class="btn btn-ghost btn-sm" title="Return for clarification" onclick="returnReqForClarification(' + idx + ')">↩</button>' : '')
              + '<button class="btn btn-ghost btn-sm" title="Trail" onclick="showRequestChain(\'' + E(r.id) + '\')">🧾</button>'
              + (can('mat-request', 'd') ? '<button class="btn btn-ghost btn-sm" title="Delete" style="color:var(--err)" onclick="twReqDelete(\'' + E(r.id) + '\')">🗑</button>' : '');
            return '<tr style="border-top:1px solid var(--b1)"><td style="padding:7px 10px;font-family:var(--fm);white-space:nowrap">' + E(r.ref || '—') + '</td><td style="padding:7px"><b>' + E(r.item) + '</b>' + (r.inStock ? ' <span class="chip chip-ok" style="font-size:9px">IN STOCK</span>' : '') + '</td>'
              + '<td style="padding:7px;text-align:right;white-space:nowrap">' + nf(r.qty) + ' ' + E(r.unit || '') + '</td><td style="padding:7px;text-align:right">' + (n(r.providedQty) || r.status === 'Fulfilled' ? nf(r.providedQty || r.dispatch_qty || r.qty) : '—') + '</td>'
              + '<td style="padding:7px">' + chip(r.status || 'Pending') + '</td><td style="padding:7px;font-size:12px;color:var(--t3);max-width:260px">' + E(note) + '</td><td style="padding:7px;white-space:nowrap;text-align:right">' + btns + '</td></tr>';
          }).join('') + '</table></div></div>';
    }).join('');
  };
  window.twReqBatchView = function (key) {
    var b = batches(reqs().filter(Boolean)).filter(function (x) { return x.key === key; })[0]; if (!b) return;
    var mt = function (r) { return mats().filter(function (m) { return m && m.reqId === r.id; }); };
    overlay('tw-reqv', 820, '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><div style="font-size:18px;font-weight:800">📥 Material request — ' + E(vn(b.vessel)) + '</div><button class="btn btn-ghost btn-sm" onclick="document.getElementById(\'tw-reqv\').remove()">✕</button></div>'
      + '<div style="font-size:12.5px;color:var(--t3);margin-bottom:10px">' + fd(b.date) + ' · ' + E(refRange(b)) + ' · raised by <b>' + E(b.by) + '</b> · urgency ' + E(b.urg) + '</div>'
      + '<table style="width:100%;border-collapse:collapse;font-size:13px"><tr style="background:var(--s2,#f8fafc);color:var(--t3);font-size:11px"><th style="text-align:left;padding:7px">Item</th><th style="text-align:right;padding:7px">Asked</th><th style="text-align:right;padding:7px">Given</th><th style="text-align:left;padding:7px">Status</th><th style="text-align:left;padding:7px">Details</th></tr>'
      + b.items.map(function (r) {
          var d = mt(r).map(function (m) { return fd(m.date) + ': ' + nf(m.qty) + ' ' + (m.unit || '') + (m.supplier ? ' from ' + m.supplier : '') + (m.rcvby ? ', received by ' + m.rcvby : ''); });
          if (r.notProvidedReason) d.push('Not provided: ' + r.notProvidedReason + (r.notProvidedBy ? ' (' + r.notProvidedBy + ')' : ''));
          if (r.shortReason) d.push('Less than asked: ' + r.shortReason);
          if (r.rejected_reason) d.push('Rejected: ' + r.rejected_reason);
          if (r.returnReason) d.push('Returned: ' + r.returnReason);
          if (r.rem) d.push('Note: ' + r.rem);
          return '<tr style="border-top:1px solid var(--b1)"><td style="padding:7px"><b>' + E(r.item) + '</b><div style="font-size:11px;color:var(--t3)">' + E(r.ref || '') + (r.partno ? ' · part ' + E(r.partno) : '') + '</div></td><td style="padding:7px;text-align:right;white-space:nowrap">' + nf(r.qty) + ' ' + E(r.unit || '') + '</td><td style="padding:7px;text-align:right">' + (n(r.providedQty) ? nf(r.providedQty) : r.status === 'Fulfilled' ? nf(r.dispatch_qty || r.qty) : '—') + '</td><td style="padding:7px">' + chip(r.status || 'Pending') + '</td><td style="padding:7px;font-size:12px">' + (d.length ? d.map(E).join('<br>') : '<span style="color:var(--t3)">—</span>') + '</td></tr>';
        }).join('') + '</table>'
      + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px">' + (b.items.some(isOpen) && canProvide() ? '<button class="btn btn-primary btn-sm" onclick="document.getElementById(\'tw-reqv\').remove();twMP(\'pending\');go(\'mat-provided\')">📦 Provide items</button>' : '') + '</div>');
  };
  try { if (typeof PAGE_HOOKS !== 'undefined') { PAGE_HOOKS['mat-provided'] = 'renderMatProvided'; PAGE_HOOKS['mat-request'] = 'renderMatReq'; } } catch (e) {}
})();
