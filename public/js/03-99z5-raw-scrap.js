/* ═══════════════════════════════════════════════════════════════════════
   9.98.1 — Raw material & scrap register
   📥 Raw material — one record per supplier INVOICE: invoice no & date,
      supplier & GSTIN, buyer company, for which tug / stock, challan,
      vehicle, weighbridge slip, received by; item lines with size / grade,
      nos, WEIGHT (kg or MT) and RATE (per kg / MT / piece) → amount;
      GST, freight, other, round-off → invoice total; paid / part / unpaid;
      invoice copy & photos attached
   ♻️ Scrap — every scrap sale / disposal: type, source (tug / workshop),
      weight, rate per kg, buyer & GSTIN, bill no, weighbridge slip,
      vehicle, gate pass, amount received, attachments
   📊 Summary — weight and value by material, supplier, scrap type, buyer,
      month; Excel of everything
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var PG = 'raw-scrap';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function arr(k) { if (!Array.isArray(DB[k])) DB[k] = (DB[k] && typeof DB[k] === 'object' ? Object.keys(DB[k]).map(function (q) { return DB[k][q]; }).filter(Boolean) : []); /* 9.99.76: convert, never wipe */ return DB[k]; }
  function L(k) { return (window.DB && DB[k] || []).filter(Boolean); }
  function U() { return typeof uid === 'function' ? uid() : '_' + Math.random().toString(36).slice(2, 9); }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function fd(d) { try { return d ? fmtDate(d) : ''; } catch (e) { return d || ''; } }
  function n(x) { var v = parseFloat(String(x == null ? '' : x).replace(/[,₹\s]/g, '')); return isNaN(v) ? 0 : v; }
  function inr(x) { return '₹ ' + Math.round(x || 0).toLocaleString('en-IN'); }
  function kg(x) { x = x || 0; return x >= 1000 ? (Math.round(x / 10) / 100).toLocaleString('en-IN') + ' MT' : Math.round(x).toLocaleString('en-IN') + ' kg'; }
  function boss() { return !!(window.CU && /^(master|admin)$/i.test(CU.role || '')); }
  function me() { return (window.CU && (CU.name || CU.username)) || ''; }
  function vn(id) { var v = L('vessels').filter(function (x) { return x.id === id; })[0]; return v ? v.name : (id === 'stock' ? 'Stock / store' : id === 'workshop' ? 'Workshop / yard' : id || ''); }
  function save(cols, what) { try { saveDB(); } catch (e) {} try { TWSync.syncNow(cols); } catch (e) {} if (what) try { audit(what, 'var(--accent)'); } catch (e) {} }
  var MATS = ['MS Plate', 'MS Chequered plate', 'MS Angle', 'MS Channel', 'MS Beam (ISMB)', 'MS Flat', 'MS Round bar', 'MS Pipe', 'MS Square tube', 'SS Plate', 'SS Pipe', 'GI Sheet', 'GI Pipe', 'Copper pipe', 'Aluminium sheet', 'Welding electrodes', 'Wire rope', 'Chain', 'Paint', 'Timber'];
  var SCRAP = ['MS / iron scrap', 'Heavy melting scrap (HMS)', 'Cast iron', 'Stainless steel', 'Copper', 'Brass / bronze', 'Aluminium', 'Cable / wire', 'Wire rope', 'Batteries', 'Oil drums / barrels', 'Waste oil / sludge', 'Rubber / fenders', 'E-waste', 'Other'];
  var PAY = ['Unpaid', 'Part paid', 'Paid'];

  /* ═════════════ page ═════════════ */
  (function () {
    var t = setInterval(function () {
      var dash = $i('p-dashboard'), anchor = document.querySelector('#sidebar .nav-item[data-page="spares"]') || document.querySelector('.nav-item[data-page="materials"]') || document.querySelector('.nav-item[data-page="vehicles"]'); if (!dash || !anchor) return;
      clearInterval(t);
      if (!$i('p-' + PG)) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-' + PG; dash.parentNode.appendChild(d); }
      if (!document.querySelector('.nav-item[data-page="' + PG + '"]')) { var x = document.createElement('div'); x.className = 'nav-item'; x.setAttribute('data-page', PG); x.textContent = 'Raw material & scrap'; anchor.parentNode.insertBefore(x, anchor.nextSibling); }
      try { PAGE_HOOKS[PG] = 'twRenderRawScrap'; PAGE_TITLES[PG] = 'Raw material & scrap'; } catch (e) {}
      try { if (typeof SYSTEM_SEARCH_PAGES !== 'undefined') SYSTEM_SEARCH_PAGES.push({ name: 'Raw material & scrap', keywords: 'raw material steel plate invoice weight rate supplier scrap sale scrap register weighbridge buyer', icon: '🏗️', page: PG, sub: 'Raw material & scrap' }); } catch (e) {}
    }, 900);
  })();

  var S = { tab: 'raw', from: '', to: '', q: '', who: '', forV: '' };
  function inRange(d) { return (!S.from || d >= S.from) && (!S.to || d <= S.to); }
  function invCalc(r) {
    var items = (r.items || []).map(function (it) {
      var w = n(it.wt), wKg = it.unit === 'MT' ? w * 1000 : w, ru = it.rateUnit || 'kg', rate = n(it.rate);
      var amt = ru === 'nos' ? n(it.qty) * rate : ru === 'MT' ? wKg / 1000 * rate : wKg * rate;
      return { it: it, wKg: wKg, amt: amt };
    });
    var taxable = items.reduce(function (a, x) { return a + x.amt; }, 0), wKg = items.reduce(function (a, x) { return a + x.wKg; }, 0);
    var gst = taxable * n(r.gstPct) / 100, freight = n(r.freight), other = n(r.other), freightGst = freight * (r.gstOnFreight ? n(r.gstPct) / 100 : 0);
    var total = taxable + gst + freight + freightGst + other + n(r.roundOff);
    return { items: items, taxable: taxable, wKg: wKg, gst: gst + freightGst, total: total, perKg: wKg ? taxable / wKg : 0, due: Math.max(0, total - n(r.paid)) };
  }
  function scrCalc(s) { var w = n(s.wt) * (s.unit === 'MT' ? 1000 : 1), amt = n(s.rate) * (s.rateUnit === 'MT' ? w / 1000 : w), gst = amt * n(s.gstPct) / 100; return { wKg: w, amt: amt, gst: gst, total: amt + gst, due: Math.max(0, amt + gst - n(s.recv)) }; }
  window.twRawCalc = invCalc; window.twScrapCalc = scrCalc;

  window.twRenderRawScrap = function () {
    var p = $i('p-' + PG); if (!p) return;
    var y = p.scrollTop;
    var tabs = [['raw', '📥 Raw material (invoices)'], ['scrap', '♻️ Scrap'], ['sum', '📊 Summary']];
    p.innerHTML = '<div class="page-hdr" style="flex-wrap:wrap;gap:8px"><div><div class="page-hdr-title">🏗️ Raw material & scrap</div><div style="font-size:12px;color:var(--t3)">Raw material by supplier invoice — weight, rate and invoice details — and every scrap sale with weight, rate and buyer.</div></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-primary" onclick="twRawForm()">＋ Raw material invoice</button><button class="btn btn-primary" style="background:#0f766e;border-color:#0f766e" onclick="twScrapForm()">＋ Scrap sale</button><button class="btn btn-outline" onclick="twRawExcel()">⬇ Excel</button></div></div>'
      + '<div class="rs-tabs">' + tabs.map(function (t) { return '<button class="' + (S.tab === t[0] ? 'on' : '') + '" onclick="twRsSet(\'tab\',\'' + t[0] + '\')">' + t[1] + '</button>'; }).join('') + '</div>'
      + '<div class="rs-filt"><div class="fg"><label class="fl">From</label><input class="fi" type="date" value="' + E(S.from) + '" onchange="twRsSet(\'from\',this.value)"></div><div class="fg"><label class="fl">To</label><input class="fi" type="date" value="' + E(S.to) + '" onchange="twRsSet(\'to\',this.value)"></div>'
      + '<div class="fg"><label class="fl">Tug / place</label><select class="fi" onchange="twRsSet(\'forV\',this.value)"><option value="">All</option>' + places().map(function (o) { return '<option value="' + E(o[0]) + '"' + (S.forV === o[0] ? ' selected' : '') + '>' + E(o[1]) + '</option>'; }).join('') + '</select></div>'
      + '<div class="fg" style="flex:1;min-width:180px"><label class="fl">Search</label><input class="fi" id="rs-q" data-nocaps value="' + E(S.q) + '" placeholder="invoice no, supplier, buyer, material…"></div></div>'
      + '<div id="rs-body"></div>';
    var qi = $i('rs-q'), tt; qi.oninput = function () { clearTimeout(tt); tt = setTimeout(function () { S.q = qi.value; body(); }, 250); };
    body(); p.scrollTop = y;
  };
  window.twRsSet = function (k, v) { S[k] = v; twRenderRawScrap(); };
  function hit(txt) { return !S.q || txt.toLowerCase().indexOf(S.q.toLowerCase()) >= 0; }
  function rawShown() { return L('rawMat').filter(function (r) { return inRange(r.invDate || '') && (!S.forV || r.forWhat === S.forV) && hit([r.invNo, r.supplier, r.supGst, r.dcNo, r.vehicleNo, r.notes].concat((r.items || []).map(function (i) { return i.mat + ' ' + (i.grade || '') + ' ' + (i.size || ''); })).join(' ')); }).sort(function (a, b) { return String(b.invDate) < String(a.invDate) ? -1 : 1; }); }
  function scrShown() { return L('scrap').filter(function (s) { return inRange(s.date || '') && (!S.forV || s.source === S.forV) && hit([s.type, s.desc, s.buyer, s.buyerGst, s.billNo, s.vehicleNo, s.gatePass, s.notes].join(' ')); }).sort(function (a, b) { return String(b.date) < String(a.date) ? -1 : 1; }); }
  function payTag(st) { return '<span class="rs-pay ' + (st === 'Paid' ? 'ok' : st === 'Part paid' ? 'part' : 'no') + '">' + E(st || 'Unpaid') + '</span>'; }
  function body() {
    var b = $i('rs-body'); if (!b) return;
    if (S.tab === 'raw') {
      var R = rawShown(), C = R.map(invCalc), tot = C.reduce(function (a, c) { a.w += c.wKg; a.t += c.taxable; a.g += c.total; a.d += c.due; return a; }, { w: 0, t: 0, g: 0, d: 0 });
      b.innerHTML = '<div class="rs-stats"><div><b>' + R.length + '</b><span>invoices</span></div><div><b>' + kg(tot.w) + '</b><span>weight received</span></div><div><b>' + inr(tot.t) + '</b><span>value before GST</span></div><div><b>' + inr(tot.g) + '</b><span>invoice total</span></div><div><b>' + (tot.w ? '₹ ' + (tot.t / tot.w).toFixed(2) : '—') + '</b><span>average per kg</span></div><div class="' + (tot.d ? 'red' : '') + '"><b>' + inr(tot.d) + '</b><span>still to pay</span></div></div>'
        + (R.length ? '<div class="rs-tw"><table class="rs-t"><thead><tr><th>Invoice date</th><th>Invoice no.</th><th>Supplier</th><th>For</th><th>Material</th><th class="r">Weight</th><th class="r">Before GST</th><th class="r">Total</th><th>Payment</th><th></th></tr></thead><tbody>' + R.map(function (r, i) { var c = C[i]; return '<tr onclick="twRawForm(\'' + r.id + '\')"><td>' + E(fd(r.invDate)) + '</td><td><b>' + E(r.invNo) + '</b>' + (r.dcNo ? '<br><small>DC ' + E(r.dcNo) + '</small>' : '') + '</td><td>' + E(r.supplier) + (r.supGst ? '<br><small>' + E(r.supGst) + '</small>' : '') + '</td><td>' + E(vn(r.forWhat)) + '</td><td>' + (r.items || []).map(function (it) { return E(it.mat) + (it.size ? ' <small>' + E(it.size) + '</small>' : ''); }).join('<br>') + '</td><td class="r">' + kg(c.wKg) + '</td><td class="r">' + inr(c.taxable) + '<br><small>₹ ' + c.perKg.toFixed(2) + '/kg</small></td><td class="r"><b>' + inr(c.total) + '</b></td><td>' + payTag(r.payStatus) + (c.due && r.payStatus !== 'Paid' ? '<br><small>due ' + inr(c.due) + '</small>' : '') + '</td><td>' + ((r.files || []).length ? '📎' + r.files.length : '') + '</td></tr>'; }).join('') + '</tbody></table></div>'
          : '<div class="empty" style="padding:30px">No raw material invoices' + (S.q || S.from || S.to || S.forV ? ' for this filter' : ' yet — press “＋ Raw material invoice”') + '.</div>');
    } else if (S.tab === 'scrap') {
      var Q = scrShown(), D = Q.map(scrCalc), t2 = D.reduce(function (a, c) { a.w += c.wKg; a.a += c.amt; a.t += c.total; a.d += c.due; return a; }, { w: 0, a: 0, t: 0, d: 0 });
      b.innerHTML = '<div class="rs-stats"><div><b>' + Q.length + '</b><span>scrap sales</span></div><div><b>' + kg(t2.w) + '</b><span>scrap weight</span></div><div><b>' + inr(t2.a) + '</b><span>value before GST</span></div><div><b>' + inr(t2.t) + '</b><span>with GST</span></div><div><b>' + (t2.w ? '₹ ' + (t2.a / t2.w).toFixed(2) : '—') + '</b><span>average per kg</span></div><div class="' + (t2.d ? 'red' : '') + '"><b>' + inr(t2.d) + '</b><span>still to receive</span></div></div>'
        + (Q.length ? '<div class="rs-tw"><table class="rs-t"><thead><tr><th>Date</th><th>Scrap</th><th>From</th><th>Buyer</th><th>Bill / slip</th><th class="r">Weight</th><th class="r">Rate</th><th class="r">Amount</th><th>Payment</th><th></th></tr></thead><tbody>' + Q.map(function (s, i) { var c = D[i]; return '<tr onclick="twScrapForm(\'' + s.id + '\')"><td>' + E(fd(s.date)) + '</td><td><b>' + E(s.type) + '</b>' + (s.desc ? '<br><small>' + E(s.desc) + '</small>' : '') + '</td><td>' + E(vn(s.source)) + '</td><td>' + E(s.buyer) + (s.buyerGst ? '<br><small>' + E(s.buyerGst) + '</small>' : '') + '</td><td>' + E(s.billNo || '') + (s.weighSlip ? '<br><small>WB ' + E(s.weighSlip) + '</small>' : '') + (s.vehicleNo ? '<br><small>' + E(s.vehicleNo) + '</small>' : '') + '</td><td class="r">' + kg(c.wKg) + '</td><td class="r">₹ ' + n(s.rate).toLocaleString('en-IN') + '/' + (s.rateUnit === 'MT' ? 'MT' : 'kg') + '</td><td class="r"><b>' + inr(c.total) + '</b>' + (c.gst ? '<br><small>incl. GST ' + inr(c.gst) + '</small>' : '') + '</td><td>' + payTag(s.payStatus) + (c.due && s.payStatus !== 'Paid' ? '<br><small>due ' + inr(c.due) + '</small>' : '') + '</td><td>' + ((s.files || []).length ? '📎' + s.files.length : '') + '</td></tr>'; }).join('') + '</tbody></table></div>'
          : '<div class="empty" style="padding:30px">No scrap sales' + (S.q || S.from || S.to || S.forV ? ' for this filter' : ' yet — press “＋ Scrap sale”') + '.</div>');
    } else summary(b);
  }
  function group(rows, keyF, wF, vF) { var g = {}; rows.forEach(function (r) { var k = keyF(r) || '—'; g[k] = g[k] || { w: 0, v: 0, n: 0 }; g[k].w += wF(r); g[k].v += vF(r); g[k].n++; }); return Object.keys(g).map(function (k) { return [k, g[k]]; }).sort(function (a, b) { return b[1].v - a[1].v; }); }
  function gTable(title, rows, unitW) { return '<div class="rs-card"><div class="rs-h">' + title + '</div>' + (rows.length ? '<table class="rs-t sm"><tr><th></th><th class="r">Count</th><th class="r">Weight</th><th class="r">Value</th><th class="r">Per kg</th></tr>' + rows.map(function (x) { return '<tr><td>' + E(x[0]) + '</td><td class="r">' + x[1].n + '</td><td class="r">' + kg(x[1].w) + '</td><td class="r">' + inr(x[1].v) + '</td><td class="r">' + (x[1].w ? '₹ ' + (x[1].v / x[1].w).toFixed(2) : '—') + '</td></tr>'; }).join('') + '</table>' : '<div class="empty">Nothing yet.</div>') + '</div>'; }
  function summary(b) {
    var R = rawShown(), Q = scrShown(), lines = [];
    R.forEach(function (r) { invCalc(r).items.forEach(function (x) { lines.push({ r: r, it: x.it, w: x.wKg, v: x.amt }); }); });
    var month = {}; R.forEach(function (r) { var m = String(r.invDate || '').slice(0, 7), c = invCalc(r); month[m] = month[m] || { rw: 0, rv: 0, sw: 0, sv: 0 }; month[m].rw += c.wKg; month[m].rv += c.taxable; });
    Q.forEach(function (s) { var m = String(s.date || '').slice(0, 7), c = scrCalc(s); month[m] = month[m] || { rw: 0, rv: 0, sw: 0, sv: 0 }; month[m].sw += c.wKg; month[m].sv += c.amt; });
    var ms = Object.keys(month).filter(Boolean).sort().reverse();
    b.innerHTML = '<div class="rs-grid">' + gTable('📥 Raw material by item', group(lines, function (x) { return x.it.mat; }, function (x) { return x.w; }, function (x) { return x.v; }))
      + gTable('🏭 Raw material by supplier', group(R, function (r) { return r.supplier; }, function (r) { return invCalc(r).wKg; }, function (r) { return invCalc(r).taxable; }))
      + gTable('♻️ Scrap by type', group(Q, function (s) { return s.type; }, function (s) { return scrCalc(s).wKg; }, function (s) { return scrCalc(s).amt; }))
      + gTable('🤝 Scrap by buyer', group(Q, function (s) { return s.buyer; }, function (s) { return scrCalc(s).wKg; }, function (s) { return scrCalc(s).amt; }))
      + '<div class="rs-card wide"><div class="rs-h">🗓 Month by month</div>' + (ms.length ? '<table class="rs-t sm"><tr><th>Month</th><th class="r">Raw material in</th><th class="r">Value</th><th class="r">Scrap out</th><th class="r">Scrap value</th></tr>' + ms.map(function (m) { var x = month[m]; return '<tr><td>' + E(new Date(m + '-01T00:00:00').toLocaleString('en-IN', { month: 'short', year: 'numeric' })) + '</td><td class="r">' + kg(x.rw) + '</td><td class="r">' + inr(x.rv) + '</td><td class="r">' + kg(x.sw) + '</td><td class="r">' + inr(x.sv) + '</td></tr>'; }).join('') + '</table>' : '<div class="empty">Nothing yet.</div>') + '</div></div>';
  }

  /* ═════════════ shared bits for forms ═════════════ */
  function modal(id, w, html) { var o = $i(id); if (o) o.remove(); var d = document.createElement('div'); d.id = id; d.className = 'overlay on'; d.style.zIndex = 10060; d.innerHTML = '<div class="modal" style="max-width:' + w + 'px;width:100%;max-height:92vh;overflow:auto">' + html + '</div>'; document.body.appendChild(d); return d; }
  function dl(id, list) { var s = {}; list.forEach(function (x) { if (x) s[String(x).trim()] = 1; }); return '<datalist id="' + id + '">' + Object.keys(s).sort().map(function (x) { return '<option value="' + E(x) + '">'; }).join('') + '</datalist>'; }
  /* 9.99.21: boats that are not registered in TugWatch can be typed in by name */
  function places() {
    var o = [['stock', 'Stock / store'], ['workshop', 'Workshop / yard']].concat(L('vessels').map(function (v) { return [v.id, v.name]; })), have = {};
    o.forEach(function (x) { have[x[0]] = 1; });
    L('rawMat').map(function (r) { return r.forWhat; }).concat(L('scrap').map(function (x) { return x.source; })).concat((DB.masterConfig && DB.masterConfig.rsPlaces) || []).forEach(function (n) { if (n && !have[n]) { have[n] = 1; o.push([n, n + ' (not registered)']); } });
    return o;
  }
  function forOpts(cur) { var o = places(); if (cur && !o.some(function (x) { return x[0] === cur; })) o.push([cur, cur + ' (not registered)']); return o.map(function (o) { return '<option value="' + E(o[0]) + '"' + (cur === o[0] ? ' selected' : '') + '>' + E(o[1]) + '</option>'; }).join('') + '<option value="__new">✏️ Other boat / place — type the name…</option>'; }
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el || (el.id !== 'rw-for' && el.id !== 'sc-src') || el.value !== '__new') return;
    var nm = (prompt('Name of the boat or place (not registered in TugWatch):') || '').trim().toUpperCase();
    if (!nm) { el.selectedIndex = 0; return; }
    var op = document.createElement('option'); op.value = nm; op.textContent = nm + ' (not registered)'; el.insertBefore(op, el.lastElementChild); el.value = nm;
    try { DB.masterConfig = DB.masterConfig || {}; var P = DB.masterConfig.rsPlaces = DB.masterConfig.rsPlaces || []; if (P.indexOf(nm) < 0) { P.push(nm); save(['masterConfig']); } } catch (x) {}
  }, true);
  function f(label, html, span) { return '<div class="fg"' + (span ? ' style="grid-column:span ' + span + '"' : '') + '><label class="fl">' + label + '</label>' + html + '</div>'; }
  function v(id) { var e = $i(id); return e ? (e.type === 'checkbox' ? e.checked : String(e.value || '').trim()) : ''; }
  function filesHtml(F, pre) { return (F || []).map(function (x, i) { return '<span class="rs-file"><a href="' + E(x.url) + '" target="_blank" rel="noopener">📎 ' + E(x.name || 'file') + '</a><button type="button" onclick="twRsDelFile(\'' + pre + '\',' + i + ')">✕</button></span>'; }).join(''); }
  var FILES = { raw: [], scr: [] };
  window.twRsDelFile = function (pre, i) { FILES[pre].splice(i, 1); var el = $i(pre + '-files'); if (el) el.innerHTML = filesHtml(FILES[pre], pre); };
  function upload(pre, input, folder) {
    var fl = [].slice.call(input.files || []); if (!fl.length) return; var st = $i(pre + '-up'); if (st) st.textContent = '⏳ uploading ' + fl.length + '…';
    if (typeof twUploadMany !== 'function') { if (st) st.textContent = 'Upload not available'; return; }
    twUploadMany(fl.map(function (x) { return { file: x, key: 'doc', label: x.name }; }), folder, function (up) { FILES[pre] = FILES[pre].concat(up || []); var el = $i(pre + '-files'); if (el) el.innerHTML = filesHtml(FILES[pre], pre); if (st) st.textContent = (up || []).length ? '✓ attached' : '✗ upload failed'; input.value = ''; });
  }

  /* ═════════════ raw material invoice ═════════════ */
  var ITEMS = [];
  window.twRawForm = function (id) {
    var r = id ? L('rawMat').filter(function (x) { return x.id === id; })[0] : null; if (id && !r) return;
    r = r ? JSON.parse(JSON.stringify(r)) : { invDate: td(), recvDate: td(), forWhat: 'stock', gstPct: 18, payStatus: 'Unpaid', items: [{ mat: '', grade: '', size: '', qty: '', wt: '', unit: 'kg', rate: '', rateUnit: 'kg' }] };
    ITEMS = r.items && r.items.length ? r.items : [{ unit: 'kg', rateUnit: 'kg' }]; FILES.raw = (r.files || []).slice();
    var sup = L('rawMat').map(function (x) { return x.supplier; }).concat(L('vendors').map(function (x) { return x.name || x.vendorName; }));
    var mats = MATS.concat(L('rawMat').reduce(function (a, x) { return a.concat((x.items || []).map(function (i) { return i.mat; })); }, []));
    var m = modal('tw-raw', 980, '<div class="modal-title">📥 ' + (id ? 'Raw material invoice ' + E(r.invNo) : 'New raw material invoice') + '</div><div class="modal-sub">One record per supplier invoice. Weight and rate per line — the amounts work out by themselves.</div>'
      + '<div class="rs-fg">' + f('Invoice no. *', '<input class="fi" id="rw-inv" value="' + E(r.invNo || '') + '">') + f('Invoice date *', '<input class="fi" type="date" id="rw-date" value="' + E(r.invDate || '') + '">') + f('Supplier *', '<input class="fi" id="rw-sup" list="rw-sups" value="' + E(r.supplier || '') + '">' + dl('rw-sups', sup)) + f('Supplier GSTIN', '<input class="fi" id="rw-gst" value="' + E(r.supGst || '') + '">')
      + f('Bought by (company)', '<select class="fi" id="rw-co"><option value="">—</option>' + L('companies').map(function (c) { return '<option value="' + E(c.id) + '"' + (c.id === r.company ? ' selected' : '') + '>' + E(c.name) + '</option>'; }).join('') + '</select>') + f('For', '<select class="fi" id="rw-for">' + forOpts(r.forWhat) + '</select>') + f('Delivery challan no.', '<input class="fi" id="rw-dc" value="' + E(r.dcNo || '') + '">') + f('Vehicle no.', '<input class="fi" id="rw-veh" value="' + E(r.vehicleNo || '') + '">')
      + f('Weighbridge slip no.', '<input class="fi" id="rw-wb" value="' + E(r.weighSlip || '') + '">') + f('Received on', '<input class="fi" type="date" id="rw-rdate" value="' + E(r.recvDate || '') + '">') + f('Received by', '<input class="fi" id="rw-rby" data-nocaps value="' + E(r.recvBy || me()) + '">') + f('PO / order ref.', '<input class="fi" id="rw-po" value="' + E(r.poRef || '') + '">') + '</div>'
      + '<div class="rs-sub">Items</div><div class="rs-items"><div class="rs-ih"><span>Material *</span><span>Grade / spec</span><span>Size / thickness</span><span>Nos</span><span>Weight *</span><span></span><span>Rate *</span><span>per</span><span class="r">Amount</span><span></span></div><div id="rw-rows"></div></div><button class="btn btn-outline btn-sm" onclick="twRawItem()">＋ Item</button>' + dl('rw-mats', mats)
      + '<div class="rs-fg" style="margin-top:10px">' + f('GST %', '<select class="fi" id="rw-gstp">' + [0, 5, 12, 18, 28].map(function (x) { return '<option' + (n(r.gstPct) === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>') + f('Freight / transport (₹)', '<input class="fi rs-n" id="rw-fr" value="' + E(r.freight || '') + '">') + '<label class="rs-ck"><input type="checkbox" id="rw-frg"' + (r.gstOnFreight ? ' checked' : '') + '> GST on freight too</label>' + f('Loading / other (₹)', '<input class="fi rs-n" id="rw-oth" value="' + E(r.other || '') + '">') + f('Round off (₹)', '<input class="fi rs-n" id="rw-ro" value="' + E(r.roundOff || '') + '">') + '</div>'
      + '<div id="rw-tot" class="rs-tot"></div>'
      + '<div class="rs-fg">' + f('Payment', '<select class="fi" id="rw-pay">' + PAY.map(function (x) { return '<option' + (x === (r.payStatus || 'Unpaid') ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>') + f('Amount paid (₹)', '<input class="fi rs-n" id="rw-paid" value="' + E(r.paid || '') + '">') + f('Payment date / ref.', '<input class="fi" id="rw-pref" value="' + E(r.payRef || '') + '">') + f('Notes', '<input class="fi" id="rw-notes" data-nocaps value="' + E(r.notes || '') + '">') + '</div>'
      + '<div class="rs-sub">Invoice copy, challan, weighbridge slip, photos</div><div id="raw-files" class="rs-files">' + filesHtml(FILES.raw, 'raw') + '</div><label class="btn btn-outline btn-sm" style="cursor:pointer">📎 Attach<input type="file" multiple accept="image/*,.pdf" id="rw-file" style="display:none"></label> <span id="raw-up" style="font-size:12px;color:var(--t3)"></span>'
      + '<div class="modal-footer">' + (id && boss() ? '<button class="btn btn-ghost" style="margin-right:auto;color:#dc2626" onclick="twRawDel(\'' + id + '\')">🗑 Delete</button>' : '') + '<button class="btn btn-ghost" onclick="document.getElementById(\'tw-raw\').remove()">Cancel</button><button class="btn btn-primary" onclick="twRawSave(\'' + (id || '') + '\')">💾 Save</button></div>');
    $i('rw-sup').addEventListener('change', function () { var nm = this.value.trim().toUpperCase(), vd = L('vendors').filter(function (x) { return String(x.name || '').trim().toUpperCase() === nm; })[0], g = $i('rw-gst'); if (vd && vd.gst && g && !g.value) g.value = vd.gst; });
    $i('rw-file').onchange = function () { upload('raw', this, 'raw-material/' + (v('rw-inv') || 'invoice').replace(/[^\w-]+/g, '_')); };
    ['rw-gstp', 'rw-fr', 'rw-frg', 'rw-oth', 'rw-ro', 'rw-paid'].forEach(function (k) { $i(k).addEventListener('input', rawTot); $i(k).addEventListener('change', rawTot); });
    rows(); m.querySelector('#rw-inv').focus();
  };
  function rows() {
    var box = $i('rw-rows'); if (!box) return;
    box.innerHTML = ITEMS.map(function (it, i) { var s = function (k, opts) { return '<select class="fi" data-i="' + i + '" data-k="' + k + '">' + opts.map(function (o) { return '<option' + ((it[k] || opts[0]) === o ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select>'; }, t = function (k, cls, ph) { return '<input class="fi ' + (cls || '') + '" data-i="' + i + '" data-k="' + k + '" value="' + E(it[k] || '') + '"' + (ph && i === 0 ? ' placeholder="' + ph + '"' : '') + (k === 'mat' ? ' list="rw-mats"' : '') + '>'; };
      return '<div class="rs-ir">' + t('mat', '', 'MS Plate') + t('grade', '', 'IS 2062 E250') + t('size', '', '10 mm') + t('qty', 'rs-n') + t('wt', 'rs-n') + s('unit', ['kg', 'MT']) + t('rate', 'rs-n') + s('rateUnit', ['kg', 'MT', 'nos']) + '<b class="r" data-amt="' + i + '"></b><button type="button" class="btn btn-ghost btn-sm" onclick="twRawItem(' + i + ')">✕</button></div>'; }).join('');
    [].forEach.call(box.querySelectorAll('[data-k]'), function (el) { var ev = el.tagName === 'SELECT' ? 'change' : 'input'; el.addEventListener(ev, function () { ITEMS[+el.getAttribute('data-i')][el.getAttribute('data-k')] = el.value; rawTot(); }); });
    rawTot();
  }
  window.twRawItem = function (del) { if (del != null) ITEMS.splice(del, 1); else { var last = ITEMS[ITEMS.length - 1] || {}; ITEMS.push({ unit: last.unit || 'kg', rateUnit: last.rateUnit || 'kg' }); } if (!ITEMS.length) ITEMS.push({ unit: 'kg', rateUnit: 'kg' }); rows(); };
  function formRec() { return { invNo: v('rw-inv'), invDate: v('rw-date'), supplier: v('rw-sup').toUpperCase(), supGst: v('rw-gst').toUpperCase(), company: v('rw-co'), forWhat: v('rw-for'), dcNo: v('rw-dc'), vehicleNo: v('rw-veh').toUpperCase(), weighSlip: v('rw-wb'), recvDate: v('rw-rdate'), recvBy: v('rw-rby'), poRef: v('rw-po'), items: ITEMS.filter(function (i) { return i.mat || n(i.wt) || n(i.rate); }), gstPct: n(v('rw-gstp')), freight: v('rw-fr'), gstOnFreight: v('rw-frg'), other: v('rw-oth'), roundOff: v('rw-ro'), payStatus: v('rw-pay'), paid: v('rw-paid'), payRef: v('rw-pref'), notes: v('rw-notes') }; }
  function rawTot() {
    var r = formRec(); r.items = ITEMS; var c = invCalc(r);
    c.items.forEach(function (x, i) { var e = document.querySelector('[data-amt="' + i + '"]'); if (e) e.textContent = x.amt ? inr(x.amt) : ''; });
    var t = $i('rw-tot'); if (t) t.innerHTML = '<span>Weight <b>' + kg(c.wKg) + '</b></span><span>Before GST <b>' + inr(c.taxable) + '</b></span><span>GST <b>' + inr(c.gst) + '</b></span><span>Average <b>₹ ' + c.perKg.toFixed(2) + '/kg</b></span><span class="big">Invoice total <b>' + inr(c.total) + '</b></span>' + (n(r.paid) ? '<span>Still to pay <b>' + inr(c.due) + '</b></span>' : '')
      + c.items.filter(function (x) { var pk = x.wKg ? x.amt / x.wKg : 0; return x.it.rateUnit !== 'nos' && x.wKg && (pk > 1500 || pk < 1); }).map(function (x) { return '<span style="color:#b45309;width:100%">⚠ ' + E(x.it.mat || 'Item') + ': ₹ ' + (x.amt / x.wKg).toFixed(2) + ' per kg — check kg / MT</span>'; }).join('');
  }
  window.twRawSave = function (id) {
    var r = formRec(), miss = [];
    if (!r.invNo) miss.push('invoice no.'); if (!r.invDate) miss.push('invoice date'); if (!r.supplier) miss.push('supplier'); if (!r.items.length) miss.push('at least one item');
    r.items.forEach(function (it, i) { if (!it.mat || (!n(it.wt) && it.rateUnit !== 'nos') || !n(it.rate)) miss.push('item ' + (i + 1) + ': material, weight and rate'); });
    if (miss.length) return uiAlert('Please fill: ' + miss.join(', '));
    var dupe = L('rawMat').filter(function (x) { return x.id !== id && String(x.invNo).toUpperCase() === r.invNo.toUpperCase() && String(x.supplier).toUpperCase() === r.supplier; })[0];
    if (dupe && !confirm('Invoice ' + r.invNo + ' from ' + r.supplier + ' is already recorded (' + fd(dupe.invDate) + '). Save another copy anyway?')) return;
    /* L9 · a new supplier goes into Vendors too (with its GSTIN), so both lists stay the same */
    try { if (typeof findOrCreateVendor === 'function') { var vd = findOrCreateVendor(r.supplier, { cat: 'Raw material supplier', source: 'raw material invoice ' + r.invNo }); if (vd) { if (r.supGst && !vd.gst) vd.gst = r.supGst; r.vendorId = vd.id; try { TWSync.syncNow(['vendors']); } catch (e) {} } } } catch (e) {}
    var c = invCalc(r); r.total = Math.round(c.total); r.wKg = Math.round(c.wKg); r.files = FILES.raw.slice(); if (r.payStatus === 'Paid' && !n(r.paid)) r.paid = r.total;
    var list = arr('rawMat');
    if (id) { var o = list.filter(function (x) { return x && x.id === id; })[0]; if (!o) return; Object.assign(o, r, { updAt: new Date().toISOString(), updBy: me() }); }
    else list.push(Object.assign({ id: U(), by: me(), at: new Date().toISOString() }, r));
    save(['rawMat'], '📥 Raw material invoice ' + (id ? 'edited' : 'saved') + ': ' + r.invNo + ' — ' + r.supplier + ' — ' + kg(c.wKg) + ' — ' + inr(c.total));
    $i('tw-raw').remove(); toast('✅ Invoice saved', 'var(--ok)'); S.tab = 'raw'; twRenderRawScrap();
  };
  window.twRawDel = function (id) { var list = arr('rawMat'), i = list.map(function (x) { return x && x.id; }).indexOf(id); if (i < 0 || !confirm('Delete invoice ' + list[i].invNo + '? It goes to Recently deleted.')) return; try { recordToRecentDeletes('rawMat', list[i], 'Raw material invoice ' + list[i].invNo, ''); } catch (e) {} var x = list.splice(i, 1)[0]; save(['rawMat'], '🗑 Raw material invoice deleted: ' + x.invNo + ' — ' + x.supplier); $i('tw-raw').remove(); twRenderRawScrap(); };

  /* ═════════════ scrap ═════════════ */
  window.twScrapForm = function (id) {
    var s = id ? L('scrap').filter(function (x) { return x.id === id; })[0] : null; if (id && !s) return;
    s = s ? JSON.parse(JSON.stringify(s)) : { date: td(), unit: 'kg', rateUnit: 'kg', gstPct: 18, payStatus: 'Unpaid', source: 'workshop' };
    FILES.scr = (s.files || []).slice();
    var buyers = L('scrap').map(function (x) { return x.buyer; }), types = SCRAP.concat(L('scrap').map(function (x) { return x.type; }));
    modal('tw-scr', 820, '<div class="modal-title">♻️ ' + (id ? 'Scrap sale' : 'New scrap sale') + '</div><div class="modal-sub">Weight × rate = amount. Keep the weighbridge slip and the buyer’s bill attached.</div>'
      + '<div class="rs-fg">' + f('Date *', '<input class="fi" type="date" id="sc-date" value="' + E(s.date || '') + '">') + f('Scrap type *', '<input class="fi" id="sc-type" list="sc-types" value="' + E(s.type || '') + '">' + dl('sc-types', types)) + f('From', '<select class="fi" id="sc-src">' + forOpts(s.source) + '</select>') + f('Description', '<input class="fi" id="sc-desc" data-nocaps value="' + E(s.desc || '') + '" placeholder="e.g. old fender frames, cut plates">')
      + f('Weight *', '<span class="rs-2"><input class="fi rs-n" id="sc-wt" value="' + E(s.wt || '') + '"><select class="fi" id="sc-unit">' + ['kg', 'MT'].map(function (x) { return '<option' + (x === s.unit ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></span>') + f('Rate (₹) *', '<span class="rs-2"><input class="fi rs-n" id="sc-rate" value="' + E(s.rate || '') + '"><select class="fi" id="sc-ru">' + ['kg', 'MT'].map(function (x) { return '<option' + (x === (s.rateUnit || 'kg') ? ' selected' : '') + ' value="' + x + '">per ' + x + '</option>'; }).join('') + '</select></span>') + f('GST %', '<select class="fi" id="sc-gstp">' + [0, 5, 12, 18, 28].map(function (x) { return '<option' + (n(s.gstPct) === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>') + '<div></div>'
      + f('Buyer *', '<input class="fi" id="sc-buyer" list="sc-buyers" value="' + E(s.buyer || '') + '">' + dl('sc-buyers', buyers)) + f('Buyer GSTIN', '<input class="fi" id="sc-bgst" value="' + E(s.buyerGst || '') + '">') + f('Our bill / invoice no.', '<input class="fi" id="sc-bill" value="' + E(s.billNo || '') + '">') + f('Weighbridge slip no.', '<input class="fi" id="sc-wb" value="' + E(s.weighSlip || '') + '">')
      + f('Vehicle no.', '<input class="fi" id="sc-veh" value="' + E(s.vehicleNo || '') + '">') + f('Gate pass no.', '<input class="fi" id="sc-gp" value="' + E(s.gatePass || '') + '">') + f('Payment', '<select class="fi" id="sc-pay">' + ['Unpaid', 'Part paid', 'Paid'].map(function (x) { return '<option' + (x === (s.payStatus || 'Unpaid') ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>') + f('Amount received (₹)', '<input class="fi rs-n" id="sc-recv" value="' + E(s.recv || '') + '">')
      + f('Notes', '<input class="fi" id="sc-notes" data-nocaps value="' + E(s.notes || '') + '">', 4) + '</div>'
      + '<div id="sc-tot" class="rs-tot"></div>'
      + '<div class="rs-sub">Weighbridge slip, bill, photos</div><div id="scr-files" class="rs-files">' + filesHtml(FILES.scr, 'scr') + '</div><label class="btn btn-outline btn-sm" style="cursor:pointer">📎 Attach<input type="file" multiple accept="image/*,.pdf" id="sc-file" style="display:none"></label> <span id="scr-up" style="font-size:12px;color:var(--t3)"></span>'
      + '<div class="modal-footer">' + (id && boss() ? '<button class="btn btn-ghost" style="margin-right:auto;color:#dc2626" onclick="twScrapDel(\'' + id + '\')">🗑 Delete</button>' : '') + '<button class="btn btn-ghost" onclick="document.getElementById(\'tw-scr\').remove()">Cancel</button><button class="btn btn-primary" onclick="twScrapSave(\'' + (id || '') + '\')">💾 Save</button></div>');
    $i('sc-file').onchange = function () { upload('scr', this, 'scrap/' + (v('sc-date') || td())); };
    ['sc-wt', 'sc-unit', 'sc-rate', 'sc-ru', 'sc-gstp', 'sc-recv'].forEach(function (k) { $i(k).addEventListener('input', scTot); $i(k).addEventListener('change', scTot); }); scTot();
  };
  function scRec() { return { date: v('sc-date'), type: v('sc-type'), source: v('sc-src'), desc: v('sc-desc'), wt: v('sc-wt'), unit: v('sc-unit'), rate: v('sc-rate'), rateUnit: v('sc-ru'), gstPct: n(v('sc-gstp')), buyer: v('sc-buyer').toUpperCase(), buyerGst: v('sc-bgst').toUpperCase(), billNo: v('sc-bill'), weighSlip: v('sc-wb'), vehicleNo: v('sc-veh').toUpperCase(), gatePass: v('sc-gp'), payStatus: v('sc-pay'), recv: v('sc-recv'), notes: v('sc-notes') }; }
  function scTot() { var c = scrCalc(scRec()), t = $i('sc-tot'); if (t) t.innerHTML = '<span>Weight <b>' + kg(c.wKg) + '</b></span><span>Amount <b>' + inr(c.amt) + '</b></span><span>GST <b>' + inr(c.gst) + '</b></span><span class="big">Total <b>' + inr(c.total) + '</b></span>' + (n(v('sc-recv')) ? '<span>Still to receive <b>' + inr(c.due) + '</b></span>' : ''); }
  window.twScrapSave = function (id) {
    var s = scRec(), miss = []; if (!s.date) miss.push('date'); if (!s.type) miss.push('scrap type'); if (!n(s.wt)) miss.push('weight'); if (!n(s.rate)) miss.push('rate'); if (!s.buyer) miss.push('buyer');
    if (miss.length) return uiAlert('Please fill: ' + miss.join(', '));
    var c = scrCalc(s); s.total = Math.round(c.total); s.wKg = Math.round(c.wKg); s.files = FILES.scr.slice(); if (s.payStatus === 'Paid' && !n(s.recv)) s.recv = s.total;
    var list = arr('scrap');
    if (id) { var o = list.filter(function (x) { return x && x.id === id; })[0]; if (!o) return; Object.assign(o, s, { updAt: new Date().toISOString(), updBy: me() }); }
    else list.push(Object.assign({ id: U(), by: me(), at: new Date().toISOString() }, s));
    save(['scrap'], '♻️ Scrap sale ' + (id ? 'edited' : 'saved') + ': ' + s.type + ' ' + kg(c.wKg) + ' to ' + s.buyer + ' — ' + inr(c.total));
    $i('tw-scr').remove(); toast('✅ Scrap sale saved', 'var(--ok)'); S.tab = 'scrap'; twRenderRawScrap();
  };
  window.twScrapDel = function (id) { var list = arr('scrap'), i = list.map(function (x) { return x && x.id; }).indexOf(id); if (i < 0 || !confirm('Delete this scrap sale? It goes to Recently deleted.')) return; try { recordToRecentDeletes('scrap', list[i], 'Scrap sale ' + list[i].type, ''); } catch (e) {} var x = list.splice(i, 1)[0]; save(['scrap'], '🗑 Scrap sale deleted: ' + x.type + ' to ' + x.buyer); $i('tw-scr').remove(); twRenderRawScrap(); };

  /* ═════════════ Excel ═════════════ */
  window.twRawExcel = function () {
    if (typeof XLSX === 'undefined') return uiAlert('Excel tool not loaded yet — try again in a moment.');
    var R = rawShown().slice().reverse(), Q = scrShown().slice().reverse();
    var A = [['Invoice date', 'Invoice no.', 'Supplier', 'Supplier GSTIN', 'Company', 'For', 'Challan no.', 'Vehicle', 'Weighbridge slip', 'Received on', 'Received by', 'Material', 'Grade / spec', 'Size', 'Nos', 'Weight', 'Unit', 'Weight (kg)', 'Rate', 'Rate per', 'Amount', 'GST %', 'Freight', 'Other', 'Invoice total', 'Payment', 'Paid', 'Notes']];
    R.forEach(function (r) { var c = invCalc(r), co = (L('companies').filter(function (x) { return x.id === r.company; })[0] || {}).name || ''; c.items.forEach(function (x, j) { var it = x.it; A.push([r.invDate, r.invNo, r.supplier, r.supGst || '', co, vn(r.forWhat), r.dcNo || '', r.vehicleNo || '', r.weighSlip || '', r.recvDate || '', r.recvBy || '', it.mat, it.grade || '', it.size || '', n(it.qty) || '', n(it.wt), it.unit || 'kg', Math.round(x.wKg), n(it.rate), it.rateUnit || 'kg', Math.round(x.amt * 100) / 100, j ? '' : n(r.gstPct), j ? '' : n(r.freight), j ? '' : n(r.other), j ? '' : Math.round(c.total), j ? '' : r.payStatus || 'Unpaid', j ? '' : n(r.paid), j ? '' : r.notes || '']); }); });
    var B = [['Date', 'Scrap type', 'Description', 'From', 'Weight (kg)', 'Rate', 'Rate per', 'Amount', 'GST %', 'Total', 'Buyer', 'Buyer GSTIN', 'Bill no.', 'Weighbridge slip', 'Vehicle', 'Gate pass', 'Payment', 'Received', 'Notes']];
    Q.forEach(function (s) { var c = scrCalc(s); B.push([s.date, s.type, s.desc || '', vn(s.source), Math.round(c.wKg), n(s.rate), s.rateUnit || 'kg', Math.round(c.amt), n(s.gstPct), Math.round(c.total), s.buyer, s.buyerGst || '', s.billNo || '', s.weighSlip || '', s.vehicleNo || '', s.gatePass || '', s.payStatus || 'Unpaid', n(s.recv), s.notes || '']); });
    var wb = XLSX.utils.book_new(), w1 = XLSX.utils.aoa_to_sheet(A), w2 = XLSX.utils.aoa_to_sheet(B);
    w1['!cols'] = A[0].map(function (h) { return { wch: Math.max(10, h.length + 2) }; }); w2['!cols'] = B[0].map(function (h) { return { wch: Math.max(10, h.length + 2) }; });
    XLSX.utils.book_append_sheet(wb, w1, 'Raw material'); XLSX.utils.book_append_sheet(wb, w2, 'Scrap');
    XLSX.writeFile(wb, 'Raw_material_and_scrap' + (S.from ? '_' + S.from : '') + (S.to ? '_to_' + S.to : '') + '.xlsx');
  };

  /* live updates for the new lists (so another office sees a new invoice without reloading) */
  (function () { var t = setInterval(function () { if (!window.CU || typeof FB_DB === 'undefined' || !FB_DB || typeof TWSync === 'undefined' || !TWSync.applyIncoming || typeof window.twFbWatch !== 'function') return; clearInterval(t);
    ['rawMat', 'scrap', 'towCalcs', 'towClients'].forEach(function (col) { twFbWatch(col, function (sn) { var before = TWSync.hashOf(DB[col]); TWSync.applyIncoming(col, sn.val()); if (TWSync.hashOf(DB[col]) === before) return; try { twLiveChanged(col); } catch (e) {} var p = $i('p-' + PG); if (col !== 'towCalcs' && col !== 'towClients' && p && p.classList.contains('on') && !$i('tw-raw') && !$i('tw-scr')) twRenderRawScrap(); }, null, true); });
  }, 2500); })();

  var st = document.createElement('style');
  st.textContent = '.rs-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 10px}.rs-tabs button{border:1px solid var(--b2);background:transparent;border-radius:999px;padding:7px 14px;cursor:pointer;font-size:13px;font-weight:600;color:inherit}.rs-tabs button.on{background:#1877f2;color:#fff;border-color:#1877f2}'
    + '.rs-filt{display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin-bottom:10px}.rs-filt .fg{margin:0}'
    + '.rs-stats{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}.rs-stats>div{background:var(--bg1,#fff);border:1px solid var(--b1);border-radius:12px;padding:8px 12px;min-width:120px}.rs-stats b{display:block;font-size:17px}.rs-stats span{font-size:11px;color:var(--t3)}.rs-stats .red b{color:#dc2626}'
    + '.rs-tw{overflow-x:auto;background:var(--bg1,#fff);border:1px solid var(--b1);border-radius:14px}.rs-t{width:100%;border-collapse:collapse;font-size:12.5px}.rs-t th{text-align:left;font-size:11px;color:var(--t3);padding:8px;border-bottom:2px solid var(--b2);white-space:nowrap}.rs-t td{padding:8px;border-bottom:1px solid var(--b1);vertical-align:top}.rs-t tbody tr{cursor:pointer}.rs-t tbody tr:hover{background:var(--s2,#f8fafc)}.rs-t .r{text-align:right;white-space:nowrap}.rs-t small{color:var(--t3)}.rs-t.sm td,.rs-t.sm th{padding:5px 6px}'
    + '.rs-pay{font-size:11px;font-weight:700;border-radius:999px;padding:2px 8px}.rs-pay.ok{background:#dcfce7;color:#15803d}.rs-pay.part{background:#fef3c7;color:#b45309}.rs-pay.no{background:#fee2e2;color:#b91c1c}'
    + '.rs-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:10px}.rs-card{background:var(--bg1,#fff);border:1px solid var(--b1);border-radius:14px;padding:10px 12px}.rs-card.wide{grid-column:1/-1}.rs-h{font-weight:800;margin-bottom:6px}'
    + '.rs-fg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.rs-fg .fg{margin:0}.rs-sub{font-weight:800;font-size:13px;margin:12px 0 6px}.rs-ck{display:flex;gap:6px;align-items:center;font-size:12.5px;padding-top:18px}.rs-2{display:grid;grid-template-columns:1fr 80px;gap:4px}'
    + '.rs-items{overflow-x:auto}.rs-ih,.rs-ir{display:grid;grid-template-columns:1.5fr 1.1fr 1fr .55fr .8fr 66px .8fr 82px .95fr 28px;gap:5px;align-items:center;min-width:900px}.rs-ir select.fi{padding-right:18px}.rs-ih{font-size:11px;font-weight:700;color:var(--t3);margin-bottom:4px}.rs-ir{margin-bottom:5px}.rs-ir .fi{min-height:34px;padding:5px 6px;font-size:12.5px}.rs-ir .r,.rs-ih .r{text-align:right;font-size:12.5px}'
    + '.rs-tot{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:baseline;background:#f0f7ff;border:1px solid #bfdbfe;border-radius:12px;padding:9px 14px;margin:10px 0;font-size:13px}.rs-tot .big{font-size:15px}.rs-tot .big b{font-size:18px;color:#1877f2}'
    + '.rs-files{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px}.rs-file{display:inline-flex;gap:4px;align-items:center;background:var(--s2,#f1f5f9);border-radius:999px;padding:3px 10px;font-size:12px}.rs-file button{border:0;background:transparent;cursor:pointer;color:#dc2626}'
    + '@media(max-width:760px){.rs-fg{grid-template-columns:1fr 1fr}.rs-grid{grid-template-columns:1fr}.rs-ih{display:none}.rs-ir{grid-template-columns:1fr 1fr 1fr;min-width:0;border:1px solid var(--b1);border-radius:10px;padding:6px;margin-bottom:8px}.rs-ir>:first-child{grid-column:1/-1}.rs-ir .fi{min-width:0;width:100%;box-sizing:border-box}.rs-items{overflow:visible}.rs-fg .fi{min-width:0;width:100%;box-sizing:border-box}.rs-2{grid-template-columns:1fr 64px}}'
    + '[data-theme=dark] .rs-tot{background:#0b1f3a;border-color:#1e3a8a}';
  document.head.appendChild(st);
})();
