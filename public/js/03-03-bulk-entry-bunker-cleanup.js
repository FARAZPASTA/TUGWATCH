/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.2.1 — Bulk entry (bunker receipts, running hours),
   bunker receipt edit / delete, and removal of the old built-in demo data.
   Loaded after 03-02. Uses helpers from earlier files: val, uid, meta,
   saveDB, audit, toast, fmt, fmtDate, vname, twEsc, twExcelDownload, delItem.
   ═══════════════════════════════════════════════════════════════════════ */

/* ───────────── shared helpers ───────────── */
function twBkList(name) { DB[name] = (typeof twCleanList === 'function') ? twCleanList(DB[name]) : (DB[name] || []); return DB[name]; }
function twNormName(s) { return String(s || '').toLowerCase().replace(/^\s*(m\.?\s*t\.?|m\.?\s*v\.?|tug|t\.?\s*b\.?)\s+/, '').replace(/[^a-z0-9]/g, ''); }
/* vessel typed in a sheet → vessel id ('shore' for shore stock, null when not found) */
function twMatchVessel(text, allowShore) {
  var t = String(text == null ? '' : text).trim(); if (!t) return null;
  if (allowShore && /^shore|general stock/i.test(t)) return 'shore';
  var vs = (DB.vessels || []).filter(Boolean), n = twNormName(t);
  var hit = vs.filter(function (v) { return v.id === t; })[0]
    || vs.filter(function (v) { return twNormName(v.name) === n; })[0]
    || vs.filter(function (v) { return [v.officialNo, v.regNum, v.imo].some(function (x) { return x && String(x).trim().toLowerCase() === t.toLowerCase(); }); })[0];
  return hit ? hit.id : null;
}
/* any date style people type in Excel → yyyy-mm-dd ('' when not a date) */
function twParseDate(x) {
  if (x == null || x === '') return '';
  if (x instanceof Date && !isNaN(x)) return new Date(x.getTime() - x.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  if (typeof x === 'number' && x > 20000 && x < 80000) { var d = new Date(Math.round((x - 25569) * 86400000)); return d.toISOString().slice(0, 10); }
  var s = String(x).trim(), m;
  if ((m = s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/))) return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
  if ((m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})$/))) { var y = m[3].length === 2 ? '20' + m[3] : m[3]; return y + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2); }
  var mon = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  if ((m = s.match(/^(\d{1,2})[\s\-\/.]*([a-z]{3})[a-z]*[\s\-\/.,]*(\d{2,4})$/i)) && mon[m[2].toLowerCase()]) { var yy = m[3].length === 2 ? '20' + m[3] : m[3]; return yy + '-' + ('0' + mon[m[2].toLowerCase()]).slice(-2) + '-' + ('0' + m[1]).slice(-2); }
  return '';
}
function twParseNum(x) { if (typeof x === 'number') return x; var s = String(x == null ? '' : x).replace(/[,₹\s]|rs\.?|ltrs?|litres?|hrs?|hours?/gi, ''); if (s === '') return NaN; return parseFloat(s); }

/* ───────────── bulk entry definitions ───────────── */
var TW_BULK = {
  bunker: {
    title: '⛽ Bulk entry — Bunker receipts', col: 'bunkerReceipts', shore: true,
    help: 'One row per bunker receipt. Copy rows from Excel and paste into the first cell (Ctrl+V), or import an Excel / CSV file. Vessel can be the vessel name or its Official No.',
    cols: [
      { k: 'date', l: 'Date', req: true, type: 'date', w: 128, alias: ['date', 'dt', 'delivery date'] },
      { k: 'vessel', l: 'Vessel', req: true, type: 'vessel', w: 150, alias: ['vessel', 'tug', 'boat', 'ship'] },
      { k: 'receiptNo', l: 'Receipt / DN No.', w: 110, alias: ['receipt', 'dn', 'bdn', 'note', 'voucher'] },
      { k: 'supplier', l: 'Supplier', req: true, w: 150, vendor: true, alias: ['supplier', 'vendor', 'party'] },
      { k: 'grade', l: 'Grade', w: 70, def: 'HSD', alias: ['grade', 'fuel', 'product'] },
      { k: 'qty', l: 'Qty (L)', req: true, type: 'num', w: 80, alias: ['qty', 'quantity', 'litre', 'liter', 'ltr'] },
      { k: 'rate', l: 'Rate ₹/L', type: 'num', w: 75, alias: ['rate', 'price'] },
      { k: 'gst', l: 'GST ₹', type: 'num', w: 70, alias: ['gst', 'tax'] },
      { k: 'vehicle', l: 'Vehicle No.', w: 100, alias: ['vehicle', 'tanker', 'truck'] },
      { k: 'driver', l: 'Driver', w: 100, alias: ['driver'] },
      { k: 'rem', l: 'Remarks', w: 140, alias: ['remark', 'note', 'comment'] }
    ],
    dupKey: function (r) { return r.receiptNo ? (r.vessel + '|' + String(r.receiptNo).trim().toLowerCase()) : ''; },
    build: function (r) {
      var qty = r.qty, rate = isNaN(r.rate) ? 0 : r.rate;
      return meta({ id: uid(), date: r.date, vessel: r.vessel, receiptNo: r.receiptNo || '', supplier: r.supplier, grade: r.grade || 'HSD',
        qty: qty, rate: rate, total: Math.round(qty * rate * 100) / 100, gst: isNaN(r.gst) ? 0 : r.gst,
        vehicle: r.vehicle || '', driver: r.driver || '', rem: r.rem || '', docFile: '', docData: '', bulk: true });
    },
    after: function (recs) {
      recs.forEach(function (r, i) { if (!r.receiptNo) r.receiptNo = 'DN-' + String(DB.bunkerReceipts.length - recs.length + i + 1).padStart(4, '0'); });
      if (typeof findOrCreateVendor === 'function') { var seen = {}; recs.forEach(function (r) { var k = r.supplier.toLowerCase(); if (!seen[k]) { seen[k] = 1; try { findOrCreateVendor(r.supplier, { cat: 'Fuel & Lubricants', source: 'bunker receipt' }); } catch (e) {} } }); }
      if (typeof renderBunker === 'function') renderBunker();
    }
  },
  hours: {
    title: '⏱ Bulk entry — Running hours', col: 'rhManualEntries',
    help: 'One row per day per vessel: the engine running hours for that day. Paste from Excel into the first cell (Ctrl+V), or import an Excel / CSV file.',
    cols: [
      { k: 'date', l: 'Date', req: true, type: 'date', w: 120, alias: ['date', 'dt', 'day'] },
      { k: 'vessel', l: 'Vessel', req: true, type: 'vessel', w: 180, alias: ['vessel', 'tug', 'boat', 'ship'] },
      { k: 'hrs', l: 'Running hours', req: true, type: 'num', w: 110, alias: ['hour', 'hrs', 'running', 'rh'] },
      { k: 'note', l: 'Note', w: 260, alias: ['note', 'remark', 'comment', 'job', 'detail'] }
    ],
    dupKey: function (r) { return r.vessel + '|' + r.date + '|' + r.hrs; },
    build: function (r) { return { id: uid(), vessel: r.vessel, date: r.date, hrs: r.hrs, note: r.note || 'Bulk entry', _by: CU ? CU.name : '', _ts: new Date().toLocaleString('en-IN'), bulk: true }; },
    after: function () { if (typeof renderRunningHours === 'function') renderRunningHours(); }
  }
};
function twBulkExisting(kind) {
  var d = TW_BULK[kind], set = {};
  twBkList(d.col).forEach(function (r) {
    var k = d.existKey ? d.existKey(r) : d.dupKey({ vessel: r.vessel, receiptNo: r.receiptNo, date: r.date, hrs: parseFloat(r.hrs) });
    if (k) set[k] = 1;
  });
  return set;
}

/* ───────────── the grid ───────────── */
function twBulkEntry(kind) {
  var d = TW_BULK[kind]; if (!d) return;
  var old = document.getElementById('tw-bulk'); if (old) old.remove();
  window.__twBulkKind = kind;
  var vnames = (DB.vessels || []).filter(Boolean).map(function (v) { return '<option value="' + twEsc(v.name) + '">'; }).join('') + (d.shore ? '<option value="Shore stock">' : '');
  var m = document.createElement('div'); m.id = 'tw-bulk'; m.className = 'overlay on'; m.style.zIndex = 10050;
  m.innerHTML = '<div class="modal" style="max-width:min(1200px,96vw);width:96vw;max-height:94vh;display:flex;flex-direction:column">'
    + '<div class="modal-hdr" style="display:flex;justify-content:space-between;align-items:center"><div class="modal-title">' + d.title + '</div><button class="btn btn-ghost btn-sm" onclick="twBulkClose()">✕</button></div>'
    + '<div style="font-size:11.5px;color:var(--t3);margin:4px 0 10px">' + d.help + '</div>'
    + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">'
    + '<button class="btn btn-outline btn-sm" onclick="twBulkTemplate()">⬇ Excel template</button>'
    + '<label class="btn btn-outline btn-sm" style="cursor:pointer">📂 Import Excel / CSV<input type="file" id="tw-bulk-file" accept=".xlsx,.xls,.csv" style="display:none" onchange="twBulkImport(this)"></label>'
    + '<button class="btn btn-outline btn-sm" onclick="twBulkAddRows(10)">＋ 10 rows</button>'
    + '<button class="btn btn-ghost btn-sm" onclick="if(confirm(\'Clear all rows in this grid?\'))twBulkFill([])">Clear grid</button>'
    + '<button class="btn btn-ghost btn-sm" id="tw-bulk-only" onclick="twBulkOnlyBad()" title="Hide the rows that are fine">⚠ Only problem rows</button><button class="btn btn-ghost btn-sm" onclick="twBulkNextBad()" title="Jump to the next red cell">→ Next problem</button><button class="btn btn-ghost btn-sm" onclick="twBulkFixCols(false)" title="Numbers in the wrong column? Put every column where its content belongs">🔀 Fix shifted columns</button><button class="btn btn-ghost btn-sm" onclick="twBulkHistory(\'' + kind + '\')">📜 Earlier imports</button>'
    + '<span style="flex:1"></span><span id="tw-bulk-status" style="font-size:12px;align-self:center"></span></div>'
    + '<datalist id="tw-bulk-vessels">' + vnames + '</datalist>'
    + '<datalist id="tw-bulk-vendors">' + twBulkVendorNames().map(function (x) { return '<option value="' + twEsc(x) + '">'; }).join('') + '</datalist>'
    + d.cols.filter(function (c) { return c.list; }).map(function (c) { return '<datalist id="tw-bulk-l-' + c.k + '">' + c.list.map(function (x) { return '<option value="' + twEsc(x) + '">'; }).join('') + '</datalist>'; }).join('')
    + '<div style="overflow:auto;flex:1;border:1px solid var(--b1);border-radius:8px"><table id="tw-bulk-grid" style="border-collapse:collapse;font-size:12px;min-width:100%"><thead><tr style="background:var(--s2);position:sticky;top:0;z-index:1"><th style="padding:6px;width:34px">#</th>'
    + d.cols.map(function (c) { return '<th style="padding:6px;text-align:left;min-width:' + c.w + 'px">' + twEsc(c.l) + (c.req ? ' <span style="color:var(--err)">*</span>' : '') + '</th>'; }).join('')
    + '<th></th></tr></thead><tbody></tbody></table></div>'
    + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:10px"><button class="btn btn-outline" onclick="twBulkCheck(true)">✔ Check</button><button class="btn btn-primary" onclick="twBulkSave()">💾 Save all rows</button></div></div>';
  document.body.appendChild(m);
  var tb = m.querySelector('tbody');
  tb.addEventListener('paste', twBulkPaste);
  tb.addEventListener('input', function () { clearTimeout(window.__twBulkT); window.__twBulkT = setTimeout(function () { twBulkCheck(false); }, 400); });
  tb.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); var td = e.target.closest('td'), tr = td.parentNode, ci = [].indexOf.call(tr.children, td); var nx = tr.nextElementSibling || (twBulkAddRows(5), tr.nextElementSibling); var inp = nx && nx.children[ci] && nx.children[ci].querySelector('input'); if (inp) inp.focus(); } });
  twBulkFill([]);
}
function twBulkClose() { var m = document.getElementById('tw-bulk'); if (!m) return; var n = twBulkRead().length; if (n && !confirm(n + ' row(s) are not saved yet. Close anyway?')) return; m.remove(); }
function twBulkRowHtml(d, vals) {
  vals = vals || {};
  return '<tr><td style="padding:2px 6px;color:var(--t3);text-align:center" class="tw-bulk-n"></td>' + d.cols.map(function (c) {
    var v = vals[c.k] != null ? vals[c.k] : '';
    return '<td style="padding:1px"><input class="fi" data-k="' + c.k + '" value="' + twEsc(v) + '"' + (c.type === 'vessel' ? ' list="tw-bulk-vessels"' : c.vendor ? ' list="tw-bulk-vendors"' : c.list ? ' list="tw-bulk-l-' + c.k + '"' : '') + (c.type === 'date' ? ' placeholder="dd-mm-yyyy"' : '') + (c.type === 'num' ? ' inputmode="decimal"' : '') + ' style="padding:5px 6px;font-size:12px;border-radius:4px;width:100%;min-width:' + (c.w - 6) + 'px"></td>';
  }).join('') + '<td style="padding:1px"><button class="btn btn-ghost btn-sm" title="Remove row" onclick="this.closest(\'tr\').remove();twBulkNumber();twBulkCheck(false)">✕</button></td></tr>';
}
function twBulkNumber() { document.querySelectorAll('#tw-bulk-grid tbody tr').forEach(function (tr, i) { tr.querySelector('.tw-bulk-n').textContent = i + 1; }); }
function twBulkAddRows(n, valsList) {
  var d = TW_BULK[window.__twBulkKind], tb = document.querySelector('#tw-bulk-grid tbody'); if (!tb) return;
  var h = ''; for (var i = 0; i < n; i++) h += twBulkRowHtml(d, valsList && valsList[i]);
  tb.insertAdjacentHTML('beforeend', h); twBulkNumber();
}
function twBulkFill(rows) {
  var tb = document.querySelector('#tw-bulk-grid tbody'); if (!tb) return; tb.innerHTML = '';
  twBulkAddRows(Math.max(rows.length + 5, 12), rows); twBulkCheck(false);
}
/* paste a block copied from Excel: fills from the cell you pasted into, adding rows as needed */
function twBulkPaste(e) {
  var t = e.target; if (!t || t.tagName !== 'INPUT') return;
  var txt = (e.clipboardData || window.clipboardData).getData('text'); if (!txt || !/[\t\n]/.test(txt.replace(/\n$/, ''))) return;
  e.preventDefault();
  var lines = txt.replace(/\r/g, '').replace(/\n+$/, '').split('\n').map(function (l) { return l.split('\t'); });
  var td = t.closest('td'), tr = td.parentNode, tb = tr.parentNode, ci = [].indexOf.call(tr.children, td), ri = [].indexOf.call(tb.children, tr);
  var d = TW_BULK[window.__twBulkKind];
  /* a header row copied with the data: map columns by name */
  var map = null;
  if (ci === 1 && lines.length > 1 && twBulkHeaderMap(lines[0], d, lines.slice(1))) { map = twBulkHeaderMap(lines[0], d, lines.slice(1)); twBulkShowMap(twBulkMapText(map, lines[0], d)); lines = lines.slice(1); }
  var need = ri + lines.length - tb.children.length; if (need > 0) twBulkAddRows(need + 3);
  lines.forEach(function (cells, li) {
    var row = tb.children[ri + li];
    if (map) { d.cols.forEach(function (c) { var j = map[c.k]; if (j != null) { var inp = row.querySelector('input[data-k="' + c.k + '"]'); if (inp) inp.value = (cells[j] || '').trim(); } }); }
    else cells.forEach(function (v, j) { var cell = row.children[ci + j]; var inp = cell && cell.querySelector('input'); if (inp) inp.value = v.trim(); });
  });
  if (!map && lines.length && lines[0].length >= 3) twBulkFixCols(true); else twBulkCheck(false);
}
/* header row → {key: column index}; null when it does not look like a header.
   9.98.4: scored, not first-come — exact heading wins over a word inside a heading, and the
   values under a heading must fit (a quantity column must hold numbers, “Unit / UOM / Ltr”
   columns are never taken as the quantity, a grade column is not a column of numbers). */
function twBulkHeaderMap(hdr, d, sample) {
  var H = hdr.map(function (h) { return String(h == null ? '' : h).toLowerCase().replace(/[^a-z0-9₹ ]/g, ' ').replace(/\s+/g, ' ').trim(); });
  sample = (sample || []).slice(0, 25);
  var numShare = function (j) { var a = 0, b = 0; sample.forEach(function (r) { var v = r && r[j]; if (v === '' || v == null) return; b++; if (typeof v === 'number' || /^[\s₹]*-?[\d,]+(\.\d+)?\s*(l|ltr|ltrs|litres?|liters?)?\s*$/i.test(String(v))) a++; }); return b ? a / b : -1; };
  var cand = [];
  d.cols.forEach(function (c) {
    H.forEach(function (h, j) {
      if (!h) return; var words = h.split(' '), sc = 0, lab = c.l.toLowerCase().replace(/[^a-z0-9₹ ]/g, ' ').replace(/\s+/g, ' ').trim();
      if (h === lab || h === c.k.toLowerCase()) sc = 100;
      else if (c.alias.some(function (a) { return h === a; })) sc = 90;
      else if (c.alias.some(function (a) { return words[0] === a || words.indexOf(a) >= 0; })) sc = 70;
      else if (c.alias.some(function (a) { return h.indexOf(a) !== -1; })) sc = 45;
      if (!sc) return;
      var isUnit = /\b(unit|uom|u o m|units)\b/.test(h) || /^(l|ltr|ltrs|litres?|liters?)$/.test(h);
      if (c.k === 'qty' && isUnit) return;
      if (c.k === 'qty' && /\b(qty|quantity)\b/.test(h)) sc += 25;
      if (c.k === 'grade' && /\b(qty|quantity|ltr|litre|liter|amount|rate|price)\b/.test(h)) sc -= 60;
      if ((c.k === 'rate' || c.k === 'gst') && /\b(qty|quantity)\b/.test(h)) sc -= 60;
      if (c.k === 'receiptNo' && /\b(remark|note s|comment)\b/.test(h) && !/\b(dn|bdn|receipt)\b/.test(h)) sc -= 40;
      var ns = numShare(j);
      if (c.type === 'num' && ns >= 0) sc += ns >= 0.8 ? 15 : ns < 0.3 ? -70 : 0;
      if ((c.k === 'grade' || c.k === 'supplier' || c.k === 'vessel') && ns >= 0.8) sc -= 70;
      if (sc > 20) cand.push({ k: c.k, j: j, sc: sc });
    });
  });
  cand.sort(function (a, b) { return b.sc - a.sc; });
  var map = {}, used = {}, hits = 0;
  cand.forEach(function (x) { if (map[x.k] != null || used[x.j]) return; map[x.k] = x.j; used[x.j] = 1; hits++; });
  return hits >= 2 ? map : null;
}
function twBulkMapText(map, hdr, d) { return d.cols.filter(function (c) { return map[c.k] != null; }).map(function (c) { return c.l.replace(/\s*\*$/, '') + ' ← “' + String(hdr[map[c.k]] || '').trim() + '”'; }).join(' · '); }
function twBulkRead() {
  var out = [];
  document.querySelectorAll('#tw-bulk-grid tbody tr').forEach(function (tr) {
    var o = { _tr: tr }, any = false;
    tr.querySelectorAll('input[data-k]').forEach(function (i) { o[i.dataset.k] = i.value.trim(); if (o[i.dataset.k]) any = true; });
    if (any) out.push(o);
  });
  return out;
}
/* validates every row; marks problem cells red; returns {ok:[clean rows], bad:n} */
function twBulkCheck(loud) {
  var d = TW_BULK[window.__twBulkKind]; if (!d) return { ok: [], bad: 0 };
  var rows = twBulkRead(), existing = twBulkExisting(window.__twBulkKind), inGrid = {}, ok = [], bad = 0;
  document.querySelectorAll('#tw-bulk-grid input').forEach(function (i) { i.style.background = ''; i.title = ''; delete i.dataset.sug; delete i.dataset.err; i.classList.remove('tw-bk-bad', 'tw-bk-sug'); var c = i.closest('td'); if (c) c.classList.remove('tw-bk-bad', 'tw-bk-sug'); });
  rows.forEach(function (raw) {
    var r = {}, probs = 0;
    var why = [], flag = function (k, msg) { var i = raw._tr.querySelector('input[data-k="' + k + '"]'); if (i) { i.title = msg; i.dataset.err = msg; i.classList.add('tw-bk-bad'); var c = i.closest('td'); if (c) c.classList.add('tw-bk-bad'); } var cl = d.cols.filter(function (x) { return x.k === k; })[0]; why.push((cl ? cl.l.replace(/\s*\(.*\)$/, '') : k) + ': ' + msg + (i && i.value && !/required/.test(msg) && msg.indexOf(i.value) < 0 ? ' (it says “' + i.value.slice(0, 24) + '”)' : '')); probs++; };
    d.cols.forEach(function (c) {
      var v = raw[c.k];
      if (!v) { if (c.def) v = c.def; else if (c.req) { flag(c.k, c.l + ' is required'); return; } else return; }
      if (c.type === 'date') { var dt = twParseDate(v); if (!dt) return flag(c.k, 'Not a date — use dd-mm-yyyy'); if (dt > today()) return flag(c.k, 'Date is in the future'); r[c.k] = dt; }
      else if (c.type === 'num') { var n = twParseNum(String(v).replace(/\s*(l|ltr|ltrs|litres?|liters?|kl)\.?\s*$/i, '').replace(/^₹\s*/, '')); if (isNaN(n) || n < 0) return flag(c.k, 'Not a number'); if (c.k === 'hrs' && n > 24) return flag(c.k, 'More than 24 hours in one day'); r[c.k] = n; }
      else if (c.type === 'vessel') { var id = twMatchVessel(v, d.shore); if (!id) return flag(c.k, 'No vessel called "' + v + '" — pick from the list'); r[c.k] = id; }
      else r[c.k] = v;
    });
    if (!probs && d.cols.some(function (c) { return c.k === 'qty'; }) && !(r.qty > 0)) flag('qty', 'Quantity must be more than 0');
    if (!probs && d.cols.some(function (c) { return c.k === 'hrs'; }) && !(r.hrs > 0)) flag('hrs', 'Hours must be more than 0');
    if (!probs) {
      var key = d.dupKey(r);
      if (key && existing[key]) flag(d.cols[1].k === 'vessel' && r.receiptNo ? 'receiptNo' : 'date', 'Already entered earlier — this would be a duplicate');
      else if (key && inGrid[key]) flag(r.receiptNo ? 'receiptNo' : 'date', 'Same row appears twice in this grid');
      if (key) inGrid[key] = 1;
    }
    if (probs) bad++; else { r._tr = raw._tr; ok.push(r); }
    twBulkWhyCell(raw._tr, why);
    d.cols.forEach(function (c) { if (!c.vendor || !raw[c.k]) return; var sug = twBulkSpell(raw[c.k]); if (sug) { var i = raw._tr.querySelector('input[data-k="' + c.k + '"]'); if (i) { i.classList.add('tw-bk-sug'); if (i.closest('td')) i.closest('td').classList.add('tw-bk-sug'); i.title = 'Did you mean “' + sug + '”? (click the ✎ button below the grid to fix all)'; i.dataset.sug = sug; } } });
  });
  document.querySelectorAll('#tw-bulk-grid tbody tr').forEach(function (tr) { if (rows.every(function (r) { return r._tr !== tr; })) twBulkWhyCell(tr, []); });
  twBulkUnknownNames(rows, d);
  var st = document.getElementById('tw-bulk-status');
  if (st) st.innerHTML = rows.length ? ('<b style="color:var(--ok)">' + ok.length + ' ready</b>' + (bad ? ' · <b style="color:var(--err)">' + bad + ' with problems</b> (the reason is in the red “Problem” column at the end of each row)' : '')) : '<span style="color:var(--t3)">No rows yet</span>';
  if (loud) toast(bad ? bad + ' row(s) need fixing — see the red cells' : ok.length + ' row(s) look good ✓', bad ? 'var(--warn)' : 'var(--ok)');
  var ns = document.querySelectorAll('#tw-bulk-grid input[data-sug]').length, sb = document.getElementById('tw-bulk-spell');
  if (st) { if (!sb && ns) { st.insertAdjacentHTML('afterend', '<button class="btn btn-outline btn-sm" id="tw-bulk-spell" style="margin-left:6px" onclick="twBulkFixSpell()"></button>'); sb = document.getElementById('tw-bulk-spell'); } if (sb) { sb.style.display = ns ? '' : 'none'; sb.textContent = '✎ Fix ' + ns + ' name spelling(s)'; } }
  if (window.__twBulkOnly) twBulkOnlyBad(true);
  return { ok: ok, bad: bad };
}
/* what is wrong, counted — shown instead of a bare “every row has a problem” */
function twBulkWhy() {
  var cnt = {}, d = TW_BULK[window.__twBulkKind] || { cols: [] }, lab = {}; d.cols.forEach(function (c) { lab[c.k] = c.l; });
  document.querySelectorAll('#tw-bulk-grid input[data-k]').forEach(function (i) { if (!i.title) return; var k = lab[i.dataset.k] + ': ' + i.title.replace(/"[^"]*"/, '“…”') + (i.value && i.title === 'Not a number' ? ' (it says “' + i.value.slice(0, 15) + '”)' : ''); cnt[k] = (cnt[k] || 0) + 1; });
  var top = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; }).slice(0, 4);
  return top.length ? '\n\nMost common:\n' + top.map(function (k) { return '• ' + k + ' — ' + cnt[k] + ' row(s)'; }).join('\n') + (top.some(function (k) { return /Qty|Grade|Rate/.test(k) && /number/.test(k); }) ? '\n\nIf the columns look shifted, use “Clear grid” and import again — the columns are now matched by their headings.' : '') : '';
}
function twBulkShowMap(txt) { var st = document.getElementById('tw-bulk-map'); if (!st) { var s0 = document.getElementById('tw-bulk-status'); if (!s0) return; st = document.createElement('div'); st.id = 'tw-bulk-map'; st.style.cssText = 'font-size:11.5px;color:var(--t3);margin:4px 0;width:100%'; s0.parentNode.insertBefore(st, s0.nextSibling); } if (/^🔀/.test(txt)) { st.innerHTML = txt; st.style.color = '#b45309'; st.style.fontWeight = '700'; } else { st.textContent = 'Columns read from your file: ' + txt; st.style.color = 'var(--t3)'; st.style.fontWeight = ''; } }
function twBulkSave() {
  var kind = window.__twBulkKind, d = TW_BULK[kind]; if (!d) return;
  var res = twBulkCheck(false);
  if (!res.ok.length) { if (res.bad) { var fx = twBulkFixCols(true); if (fx) { res = twBulkCheck(false); if (res.ok.length) { toast('Columns were shifted — fixed by what is in them. Check and press Save again.', 'var(--warn)'); return; } } } uiAlert(res.bad ? 'Every row has a problem — the red cells show where, and the “Problem” column at the end of each row says why.' + twBulkWhy() : 'Nothing to save yet — type or paste some rows.'); return; }
  if (res.bad && !confirm(res.ok.length + ' row(s) are fine and will be saved.\n' + res.bad + ' row(s) have problems and will stay in the grid for you to fix.\n\nSave the good rows now?')) return;
  var list = twBkList(d.col), batch = 'bk' + Date.now().toString(36), recs = res.ok.map(function (r) { var o = d.build(r); o.bulkBatch = batch; return o; });
  recs.forEach(function (r) { list.push(r); });
  if (d.after) d.after(recs);
  var kept = twBkList(d.col).filter(function (r) { return r && r.bulkBatch === batch; }).length;
  DB.bulkImports = Array.isArray(DB.bulkImports) ? DB.bulkImports : [];
  DB.bulkImports.unshift({ id: batch, kind: kind, col: d.col, title: String(d.title).replace(/^\W+\s*/, ''), at: new Date().toISOString(), by: (window.CU && CU.name) || '', file: window.__twBulkFile || 'typed / pasted', rows: kept, skipped: res.bad });
  if (DB.bulkImports.length > 300) DB.bulkImports.length = 300;
  window.__twBulkFile = '';
  if (typeof syncCollectionToCloud === 'function') { try { syncCollectionToCloud('bulkImports'); } catch (e) {} }
  saveDB();
  if (typeof syncCollectionToCloud === 'function') { try { syncCollectionToCloud(d.col); } catch (e) {} }
  if (typeof updateBadges === 'function') updateBadges();
  audit('Bulk entry: ' + recs.length + ' ' + (d.noun || (kind === 'bunker' ? 'bunker receipt(s)' : 'running-hours row(s)')) + ' added', 'var(--ok)');
  res.ok.forEach(function (r) { r._tr.remove(); }); twBulkNumber();
  toast(recs.length + ' row(s) saved ✓', 'var(--ok)');
  if (!res.bad) { var m = document.getElementById('tw-bulk'); if (m) m.remove(); } else twBulkCheck(false);
}
function twBulkTemplate() {
  var d = TW_BULK[window.__twBulkKind]; if (!d) return;
  var v = (DB.vessels || []).filter(Boolean)[0], ex = {};
  if (d.example) ex = d.example(v);
  else if (window.__twBulkKind === 'bunker') ex = { date: twNumDateSafe(today()), vessel: v ? v.name : '', receiptNo: 'DN-1001', supplier: 'Supplier name', grade: 'HSD', qty: 5000, rate: 92.5, gst: '', vehicle: 'GJ10 AB 1234', driver: '', rem: '' };
  else ex = { date: twNumDateSafe(today()), vessel: v ? v.name : '', hrs: 8.5, note: 'Harbour towage' };
  var vesselRows = [['Vessel names you can use']].concat((DB.vessels || []).filter(Boolean).map(function (x) { return [x.name + (x.officialNo ? '  (Official No. ' + x.officialNo + ')' : '')]; }));
  twExcelDownload([{ name: 'Entries', rows: [d.cols.map(function (c) { return c.l; }), d.cols.map(function (c) { return ex[c.k] != null ? ex[c.k] : ''; })] }, { name: 'Vessels', rows: vesselRows }],
    'TugWatch_' + (d.file || (window.__twBulkKind === 'bunker' ? 'Bunker' : 'RunningHours')) + '_template');
}
function twNumDateSafe(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '-' + p[1] + '-' + p[0] : iso; }
function twBulkImport(inp) {
  var f = inp.files && inp.files[0]; if (!f) return;
  if (typeof XLSX === 'undefined') { uiAlert('The Excel reader is still loading — try again in a moment.'); return; }
  var d = TW_BULK[window.__twBulkKind], rd = new FileReader(); window.__twBulkFile = f.name;
  rd.onload = function () {
    try {
      var wb = XLSX.read(new Uint8Array(rd.result), { type: 'array', cellDates: true });
      var ws = wb.Sheets[wb.SheetNames[0]], aoa = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' });
      var hi = -1, map = null;
      for (var i = 0; i < Math.min(aoa.length, 15); i++) { map = twBulkHeaderMap(aoa[i], d, aoa.slice(i + 1, i + 26)); if (map) { hi = i; break; } }
      if (map) twBulkShowMap(twBulkMapText(map, aoa[hi], d));
      if (!map) {   /* 9.99.3: no headings — load the columns in order, then put them right by what is in them */
        var rows0 = aoa.filter(function (r) { return r.some(function (c) { return String(c).trim() !== ''; }); }).map(function (r) { var o = {}; d.cols.forEach(function (c, j) { var v = r[j]; if (v instanceof Date || (c.type === 'date' && typeof v === 'number')) v = twNumDateSafe(twParseDate(v)); o[c.k] = v == null ? '' : String(v); }); return o; });
        twBulkFill(rows0); var fx = twBulkFixCols(true); toast(rows0.length + ' row(s) loaded from ' + f.name + (fx ? ' — no headings, so columns were placed by what is in them' : ' — no headings found, check the columns') , 'var(--warn)'); inp.value = ''; return;
      }
      var rows = aoa.slice(hi + 1).filter(function (r) { return r.some(function (c) { return String(c).trim() !== ''; }); }).map(function (r) {
        var o = {}; d.cols.forEach(function (c) { var j = map[c.k]; if (j == null) return; var v = r[j];
          if (v instanceof Date) v = twNumDateSafe(twParseDate(v)); else if (c.type === 'date' && typeof v === 'number') v = twNumDateSafe(twParseDate(v));
          o[c.k] = v == null ? '' : String(v); }); return o;
      });
      twBulkFill(rows);
      toast(rows.length + ' row(s) loaded from ' + f.name + ' — check them, then Save', 'var(--accent)');
    } catch (e) { uiAlert('Could not read this file: ' + e.message); }
    inp.value = '';
  };
  rd.readAsArrayBuffer(f);
}
/* ── 9.98.5: supplier names, spelling, problem rows, earlier imports & undo ── */
function twBulkVendorNames() { var s = {}; (DB.vendors || []).forEach(function (v) { if (v && v.name) s[String(v.name).trim().toUpperCase()] = 1; }); return Object.keys(s).sort(); }
function twBulkLev(a, b) { if (a === b) return 0; var m = a.length, n = b.length; if (!m || !n) return m || n; var p = [], i, j; for (j = 0; j <= n; j++) p[j] = j; for (i = 1; i <= m; i++) { var prev = p[0]; p[0] = i; for (j = 1; j <= n; j++) { var t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; } } return p[n]; }
/* a name that is close to — but not the same as — a vendor already in TugWatch */
function twBulkSpell(v) {
  var k = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (k.length < 4) return '';
  var best = '', bd = 99; twBulkVendorNames().forEach(function (nm) { var q = nm.replace(/[^A-Z0-9]/g, ''); if (q === k) { bd = -1; return; } if (bd < 0) return; var d = twBulkLev(k, q); if (d < bd) { bd = d; best = nm; } });
  return bd > 0 && bd <= Math.max(2, Math.round(k.length * 0.22)) ? best : '';
}
function twBulkFixSpell() { var n = 0; document.querySelectorAll('#tw-bulk-grid input[data-sug]').forEach(function (i) { i.value = i.dataset.sug; n++; }); twBulkCheck(false); toast('✎ ' + n + ' name(s) corrected', 'var(--ok)'); }
function twBulkOnlyBad(keep) {
  if (!keep) window.__twBulkOnly = !window.__twBulkOnly;
  document.querySelectorAll('#tw-bulk-grid tbody tr').forEach(function (tr) { var bad = [].some.call(tr.querySelectorAll('input[data-k]'), function (i) { return i.title && !i.dataset.sug; }), empty = ![].some.call(tr.querySelectorAll('input[data-k]'), function (i) { return i.value.trim(); }); tr.style.display = window.__twBulkOnly && !bad && !empty ? 'none' : ''; });
  var b = document.getElementById('tw-bulk-only'); if (b) b.textContent = window.__twBulkOnly ? '☰ Show all rows' : '⚠ Only problem rows';
}
function twBulkNextBad() {
  var all = [].filter.call(document.querySelectorAll('#tw-bulk-grid input[data-k]'), function (i) { return i.title && i.offsetParent; }); if (!all.length) { toast('No problems left ✓', 'var(--ok)'); return; }
  var cur = document.activeElement, idx = all.indexOf(cur), nx = all[(idx + 1) % all.length]; nx.focus(); nx.select && nx.select(); toast(nx.title, 'var(--warn)');
}
function twBulkHistory(kind) {
  var L = (DB.bulkImports || []).filter(function (x) { return x && (!kind || x.kind === kind); });
  var boss = window.CU && /^(master|admin)$/i.test(CU.role || '');
  var old = document.getElementById('tw-bulk-hist'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-bulk-hist'; m.className = 'overlay on'; m.style.zIndex = 10070;
  m.innerHTML = '<div class="modal" style="max-width:860px;width:96vw"><div class="modal-title">📜 Earlier imports' + (kind && TW_BULK[kind] ? ' — ' + twEsc(String(TW_BULK[kind].title).replace(/^\W+\s*/, '').replace(/^Bulk entry — /, '')) : '') + '</div><div class="modal-sub">Every bulk entry is kept here: which file, who, how many rows. A wrong import can be taken back in one go — and put back again.</div>'
    + (L.length ? '<div style="max-height:60vh;overflow:auto"><table class="tbl" style="width:100%;font-size:12.5px"><thead><tr><th>When</th><th>Register</th><th>File</th><th>By</th><th style="text-align:right">Saved</th><th style="text-align:right">Left with problems</th><th></th></tr></thead><tbody>'
      + L.map(function (x) { var mine = boss || x.by === ((window.CU && CU.name) || ''); return '<tr style="' + (x.undone ? 'opacity:.6' : '') + '"><td>' + twEsc(new Date(x.at).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })) + '</td><td>' + twEsc(x.title || x.col) + '</td><td>' + twEsc(x.file || '') + '</td><td>' + twEsc(x.by || '') + '</td><td style="text-align:right">' + (x.rows || 0) + '</td><td style="text-align:right">' + (x.skipped || 0) + '</td><td>'
        + (!mine ? '' : x.undone ? '<span style="font-size:11px">undone ' + twEsc(new Date(x.undone.at).toLocaleDateString('en-IN')) + '</span> <button class="btn btn-ghost btn-sm" onclick="twBulkRedo(\'' + x.id + '\')">↪ Put back</button>' : '<button class="btn btn-outline btn-sm" onclick="twBulkUndo(\'' + x.id + '\')">↩ Undo this import</button>') + '</td></tr>'; }).join('') + '</tbody></table></div>'
      : '<div class="empty" style="padding:24px">No bulk imports yet.</div>')
    + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-bulk-hist\').remove()">Close</button></div></div>';
  document.body.appendChild(m);
}
function twBulkAfter(col) { try { var k = Object.keys(TW_BULK).filter(function (q) { return TW_BULK[q].col === col; })[0]; if (k && TW_BULK[k].after) TW_BULK[k].after([]); } catch (e) {} try { if (typeof syncCollectionToCloud === 'function') syncCollectionToCloud(col); } catch (e) {} }
function twBulkUndo(id) {
  var x = (DB.bulkImports || []).filter(function (y) { return y && y.id === id; })[0]; if (!x || x.undone) return;
  var list = twBkList(x.col), take = list.filter(function (r) { return r && r.bulkBatch === id; });
  if (!take.length) { uiAlert('The rows of this import are not there any more (already deleted).'); return; }
  if (!confirm('Take back this import?\n\n' + take.length + ' row(s) from “' + (x.file || '') + '” (' + (x.title || x.col) + ') will be removed.\nYou can put them back from this list later.')) return;
  DB[x.col] = list.filter(function (r) { return !(r && r.bulkBatch === id); });
  x.undone = { at: new Date().toISOString(), by: (window.CU && CU.name) || '', rows: take };
  saveDB(); twBulkAfter(x.col); try { syncCollectionToCloud('bulkImports'); } catch (e) {}
  audit('↩ Bulk import undone: ' + take.length + ' row(s) of ' + (x.title || x.col) + ' (' + (x.file || '') + ')', 'var(--warn)');
  toast('↩ ' + take.length + ' row(s) taken back', 'var(--ok)'); twBulkHistory(document.getElementById('tw-bulk') ? window.__twBulkKind : '');
}
function twBulkRedo(id) {
  var x = (DB.bulkImports || []).filter(function (y) { return y && y.id === id; })[0]; if (!x || !x.undone) return;
  var list = twBkList(x.col), have = {}; list.forEach(function (r) { if (r && r.id) have[r.id] = 1; });
  var back = (x.undone.rows || []).filter(function (r) { return r && !have[r.id]; }); back.forEach(function (r) { list.push(r); });
  delete x.undone; saveDB(); twBulkAfter(x.col); try { syncCollectionToCloud('bulkImports'); } catch (e) {}
  audit('↪ Bulk import put back: ' + back.length + ' row(s) of ' + (x.title || x.col), 'var(--ok)');
  toast('↪ ' + back.length + ' row(s) put back', 'var(--ok)'); twBulkHistory(document.getElementById('tw-bulk') ? window.__twBulkKind : '');
}
Object.assign(window, { twBulkSpell: twBulkSpell, twBulkFixSpell: twBulkFixSpell, twBulkOnlyBad: twBulkOnlyBad, twBulkNextBad: twBulkNextBad, twBulkHistory: twBulkHistory, twBulkUndo: twBulkUndo, twBulkRedo: twBulkRedo });
Object.assign(window, { twBulkEntry: twBulkEntry, twBulkClose: twBulkClose, twBulkAddRows: twBulkAddRows, twBulkFill: twBulkFill, twBulkCheck: twBulkCheck, twBulkSave: twBulkSave, twBulkTemplate: twBulkTemplate, twBulkImport: twBulkImport, twBulkNumber: twBulkNumber, twMatchVessel: twMatchVessel, twParseDate: twParseDate });

/* ───────────── bunker receipts: edit & delete ───────────── */
(function () {
  if (typeof renderBunker !== 'function') return;
  var orig = renderBunker;
  renderBunker = window.renderBunker = function () {
    twBkList('bunkerReceipts');
    orig.apply(this, arguments);
    var tb = document.getElementById('bunker-tbody'); if (!tb) return;
    var thr = tb.parentNode.querySelector('thead tr');
    if (thr && !thr.querySelector('.tw-bk-act')) thr.insertAdjacentHTML('beforeend', '<th class="tw-bk-act"></th>');
    var list = DB.bunkerReceipts; if (!list.length) return;
    var rev = list.slice().reverse();
    [].forEach.call(tb.children, function (tr, i) {
      var r = rev[i]; if (!r || tr.querySelector('.tw-bk-act')) return;
      tr.insertAdjacentHTML('beforeend', '<td class="tw-bk-act" style="white-space:nowrap">'
        + (r.docData ? '<button class="btn btn-ghost btn-sm" title="View receipt" onclick="twBunkerView(\'' + r.id + '\')">👁</button>' : '')
        + '<button class="btn btn-ghost btn-sm" title="Edit" onclick="twBunkerEdit(\'' + r.id + '\')">✏️</button>'
        + '<button class="btn btn-ghost btn-sm" title="Delete" onclick="twBunkerDelete(\'' + r.id + '\')">🗑</button></td>');
    });
  };
})();
function twBunkerFind(id) { var l = twBkList('bunkerReceipts'); for (var i = 0; i < l.length; i++) if (l[i].id === id) return i; return -1; }
function twBunkerView(id) { var i = twBunkerFind(id); if (i < 0) return; var r = DB.bunkerReceipts[i]; if (typeof twViewFile === 'function') twViewFile(r.docData, r.docFile || 'bunker-receipt'); else window.open(r.docData, '_blank'); }
function twBunkerDelete(id) {
  var i = twBunkerFind(id); if (i < 0) { toast('This receipt was already removed', 'var(--warn)'); return; }
  var r = DB.bunkerReceipts[i];
  delItem(DB.bunkerReceipts, i, renderBunker, 'Bunker receipt ' + (r.receiptNo || '') + ' — ' + vname(r.vessel) + ' ' + fmt(r.qty) + 'L');
}
function twBunkerEdit(id) {
  var i = twBunkerFind(id); if (i < 0) return; var r = DB.bunkerReceipts[i];
  var old = document.getElementById('tw-bk-ed'); if (old) old.remove();
  var vopts = (DB.vessels || []).filter(Boolean).map(function (v) { return '<option value="' + twEsc(v.id) + '"' + (v.id === r.vessel ? ' selected' : '') + '>' + twEsc(v.name) + '</option>'; }).join('') + '<option value="shore"' + (r.vessel === 'shore' ? ' selected' : '') + '>— Shore / General Stock —</option>';
  var f = function (k, l, type) { return '<div class="fg"><label class="fl">' + l + '</label><input class="fi" id="tw-bk-' + k + '" type="' + (type || 'text') + '" value="' + twEsc(r[k] == null ? '' : r[k]) + '"></div>'; };
  var m = document.createElement('div'); m.id = 'tw-bk-ed'; m.className = 'overlay on'; m.style.zIndex = 10050;
  m.innerHTML = '<div class="modal" style="max-width:640px"><div class="modal-hdr" style="display:flex;justify-content:space-between"><div class="modal-title">✏️ Edit bunker receipt</div><button class="btn btn-ghost btn-sm" onclick="document.getElementById(\'tw-bk-ed\').remove()">✕</button></div>'
    + '<div class="fr3">' + f('date', 'Date', 'date') + '<div class="fg"><label class="fl">Vessel</label><select class="fi" id="tw-bk-vessel">' + vopts + '</select></div>' + f('receiptNo', 'Receipt / DN No.') + '</div>'
    + '<div class="fr3">' + f('supplier', 'Supplier') + f('grade', 'Grade') + f('qty', 'Qty (L)', 'number') + '</div>'
    + '<div class="fr3">' + f('rate', 'Rate ₹/L', 'number') + f('gst', 'GST ₹', 'number') + f('vehicle', 'Vehicle No.') + '</div>'
    + '<div class="fr2">' + f('driver', 'Driver') + f('rem', 'Remarks') + '</div>'
    + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:10px"><button class="btn btn-outline" onclick="document.getElementById(\'tw-bk-ed\').remove()">Cancel</button><button class="btn btn-primary" onclick="twBunkerEditSave(\'' + r.id + '\')">💾 Save changes</button></div></div>';
  document.body.appendChild(m);
}
function twBunkerEditSave(id) {
  var i = twBunkerFind(id); if (i < 0) { uiAlert('This receipt no longer exists (it may have been deleted on another device).'); return; }
  var g = function (k) { var e = document.getElementById('tw-bk-' + k); return e ? e.value.trim() : ''; };
  var qty = parseFloat(g('qty')) || 0, rate = parseFloat(g('rate')) || 0;
  if (!g('date') || !g('vessel') || !g('supplier') || !(qty > 0)) { uiAlert('Date, vessel, supplier and a quantity above 0 are required.'); return; }
  var before = DB.bunkerReceipts[i];
  var rec = meta(Object.assign({}, before, { date: g('date'), vessel: g('vessel'), receiptNo: g('receiptNo'), supplier: g('supplier'), grade: g('grade') || 'HSD', qty: qty, rate: rate, total: Math.round(qty * rate * 100) / 100, gst: parseFloat(g('gst')) || 0, vehicle: g('vehicle'), driver: g('driver'), rem: g('rem') }));
  DB.bunkerReceipts[i] = rec;
  saveDB(); if (typeof syncCollectionToCloud === 'function') { try { syncCollectionToCloud('bunkerReceipts'); } catch (e) {} }
  audit('Bunker receipt edited: ' + (rec.receiptNo || '') + ' ' + vname(rec.vessel) + ' — ' + fmt(before.qty) + 'L → ' + fmt(qty) + 'L', 'var(--warn)');
  document.getElementById('tw-bk-ed').remove(); renderBunker(); toast('Bunker receipt updated ✓', 'var(--ok)');
}
Object.assign(window, { twBunkerView: twBunkerView, twBunkerDelete: twBunkerDelete, twBunkerEdit: twBunkerEdit, twBunkerEditSave: twBunkerEditSave });

/* ───────────── buttons on the pages ───────────── */
function twBulkButtons() {
  [['p-bunker', 'bunker'], ['p-running-hours', 'hours']].forEach(function (x) {
    var pg = document.getElementById(x[0]); if (!pg || pg.querySelector('.tw-bulk-btn')) return;
    var hdr = pg.querySelector('.page-hdr'); if (!hdr) return;
    var host = hdr.querySelector('div:last-child') && hdr.children.length > 1 ? hdr.lastElementChild : hdr;
    host.insertAdjacentHTML('beforeend', '<button class="btn btn-outline btn-sm tw-bulk-btn" style="margin-left:6px" onclick="twBulkEntry(\'' + x[1] + '\')">📥 Bulk entry</button>');
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', twBulkButtons); else twBulkButtons();

/* ───────────── remove the old built-in demo data (SAARVIN 1) ─────────────
   Older versions created a sample vessel "SAARVIN 1" with 4 sample certificates on every new
   phone / browser, and uploaded them. Only those exact sample records are removed:
   the vessel must still carry the fake sample details, and a certificate must have the sample
   name, belong to that vessel and have no file attached. Anything you entered yourself is kept. */
var TW_DEMO_CERT_NAMES = ['Certificate of Registry — SAARVIN 1', 'Certificate of Survey / Class — SAARVIN 1', 'Hull & Machinery Insurance — SAARVIN 1', 'P&I Club Cover ($5M USD) — SAARVIN 1'];
function twIsDemoVessel(v) {
  if (!v || v.id !== 'v_saarvin_1') return false;
  var marks = [v.imo === '9845210', v.regNum === 'MUM-8921', v.radarSr === 'FUR-84920', v.hmPolicy === 'NIA-MAR-2026-9481', v.builder === 'Shoft Shipyard Pvt Ltd'];
  return marks.filter(Boolean).length >= 2;
}
function twRemoveDemoData() {
  if (typeof CU === 'undefined' || !CU || !DB) return 0;
  var vs = twBkList('vessels'), demoV = vs.filter(twIsDemoVessel), realSameId = vs.some(function (v) { return v.id === 'v_saarvin_1' && !twIsDemoVessel(v); });
  var certs = twBkList('certs');
  var demoC = realSameId ? [] : certs.filter(function (c) { return c.vessel === 'v_saarvin_1' && TW_DEMO_CERT_NAMES.indexOf(c.name) !== -1 && !/data:|https?:/.test(JSON.stringify(c)); });
  var reqs = twBkList('requests'), demoR = realSameId ? [] : reqs.filter(function (r) { return r && /^req_00\d$/.test(r.id || '') && r.vessel === 'v_saarvin_1'; });
  if (demoR.length) { DB.requests = reqs.filter(function (r) { return demoR.indexOf(r) === -1; }); saveDB(); audit('Removed ' + demoR.length + ' built-in sample material request(s)', 'var(--warn)'); try { if (typeof renderMatReq === 'function') renderMatReq(window._reqFilter || 'All'); } catch (e) {} }
  if (!demoV.length && !demoC.length) return demoR.length;
  if (window.TWSync && TWSync.allowMassChange) TWSync.allowMassChange(60000);
  DB.vessels = vs.filter(function (v) { return demoV.indexOf(v) === -1; });
  DB.certs = certs.filter(function (c) { return demoC.indexOf(c) === -1; });
  saveDB();
  try { if (typeof syncCollectionToCloud === 'function') { syncCollectionToCloud('vessels'); syncCollectionToCloud('certs'); } } catch (e) {}
  audit('Removed old built-in demo data: ' + (demoV.length ? 'vessel SAARVIN 1 + ' : '') + demoC.length + ' sample certificate(s)', 'var(--warn)');
  try { if (typeof fillVesselSelects === 'function') fillVesselSelects(); if (typeof updateBadges === 'function') updateBadges(); } catch (e) {}
  return demoV.length + demoC.length;
}
window.twRemoveDemoData = twRemoveDemoData;
/* runs after login and whenever cloud data arrives (sanitizeDB is called then) */
(function () {
  if (typeof sanitizeDB !== 'function') return;
  var orig = sanitizeDB, t = null;
  sanitizeDB = window.sanitizeDB = function () {
    var r = orig.apply(this, arguments);
    clearTimeout(t); t = setTimeout(function () { try { twRemoveDemoData(); } catch (e) { console.warn('demo cleanup', e); } }, 2500);
    return r;
  };
})();
setInterval(function () { try { twRemoveDemoData(); } catch (e) {} }, 60000);

/* ───────────── when the browser blocks pop-ups ─────────────
   Firefox/Chrome can be told "don't allow this site to show dialogs". After that every
   confirm() answers "No" instantly and alert() shows nothing, so Delete / Remove buttons
   silently did nothing. If a confirm comes back "No" faster than a person could click, we ask
   again in our own window and, on OK, repeat the click that started it. */
(function () {
  var nativeConfirm = window.confirm.bind(window), nativeAlert = window.alert.bind(window);
  var lastEl = null, lastAt = 0, allowOnce = false;
  document.addEventListener('click', function (e) { var el = e.target && e.target.closest && e.target.closest('button,a,[onclick],input[type=checkbox]'); if (el) { lastEl = el; lastAt = Date.now(); } }, true);
  function box(msg, withCancel, onOk) {
    var old = document.getElementById('tw-confirm'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-confirm'; m.className = 'overlay on'; m.style.zIndex = 2147483000;
    m.innerHTML = '<div class="modal" style="max-width:440px"><div style="white-space:pre-wrap;font-size:13.5px;line-height:1.5;margin:4px 0 16px">' + twEsc(String(msg == null ? '' : msg)) + '</div>'
      + '<div style="display:flex;justify-content:flex-end;gap:8px">' + (withCancel ? '<button class="btn btn-outline" id="tw-confirm-no">Cancel</button>' : '') + '<button class="btn btn-primary" id="tw-confirm-yes">OK</button></div></div>';
    document.body.appendChild(m);
    var yes = m.querySelector('#tw-confirm-yes'), no = m.querySelector('#tw-confirm-no');
    yes.onclick = function () { m.remove(); if (onOk) onOk(); };
    if (no) no.onclick = function () { m.remove(); };
    setTimeout(function () { yes.focus(); }, 30);
  }
  window.confirm = function (msg) {
    if (allowOnce) { allowOnce = false; return true; }
    var t = Date.now(), r = nativeConfirm(msg);
    if (r || Date.now() - t > 40) return r;          // a real answer from the person
    var el = lastEl, recent = Date.now() - lastAt < 1500;
    if (!el || !recent) return r;                       // not started by a click: keep "No"
    box(msg, true, function () { if (el.isConnected) { allowOnce = true; try { el.click(); } finally { allowOnce = false; } } else toast('The list changed — please click again', 'var(--warn)'); });
    return false;
  };
  window.alert = function (msg) {
    var t = Date.now(); nativeAlert(msg);
    if (Date.now() - t < 40) box(msg, false);           // blocked: show it in the page instead
  };
})();


/* ═════════════ 9.99.3 — problem column, shifted-column repair, unknown names ═════════════ */
function twBulkWhyCell(tr, why) {
  var tbl = document.getElementById('tw-bulk-grid'); if (!tbl || !tr) return;
  var hr = tbl.tHead && tbl.tHead.rows[0];
  if (hr && !hr.querySelector('.tw-bk-whyh')) { var th = document.createElement('th'); th.className = 'tw-bk-whyh'; th.style.cssText = 'padding:6px;text-align:left;min-width:220px;color:var(--err)'; th.textContent = 'Problem'; hr.appendChild(th); }
  var c = tr.querySelector('td.tw-bk-why'); if (!c) { c = document.createElement('td'); c.className = 'tw-bk-why'; tr.appendChild(c); }
  c.textContent = why.join(' · '); c.classList.toggle('on', !!why.length);
}
/* what a column of values looks like */
function twBulkColStats(vals, shore) {
  var n = 0, st = { date: 0, vessel: 0, num: 0, unit: 0, grade: 0, vendor: 0, vehicle: 0, text: 0, blank: 0, big: 0, n: 0 };
  var vend = {}; try { twBulkVendorNames().forEach(function (x) { vend[twNormName(x)] = 1; }); } catch (e) {}
  vals.slice(0, 60).forEach(function (v) {
    v = String(v == null ? '' : v).trim(); if (!v) { st.blank++; return; } n++;
    var isUnit = /^(l|lt|ltr|ltrs|litres?|liters?|kl|nos|kg|mt)\.?$/i.test(v), isNum = !isUnit && !isNaN(twParseNum(v.replace(/\s*(l|ltr|ltrs|litres?|liters?)\.?$/i, ''))) && /\d/.test(v) && !/[a-z]{3,}/i.test(v.replace(/ltrs?|litres?|liters?/i, ''));
    var isDate = !!twParseDate(v) && !/^\d{1,6}(\.\d+)?$/.test(v);
    if (isDate) st.date++; else if (isUnit) st.unit++; else if (isNum) { st.num++; if (twParseNum(v) >= 200) st.big++; }
    if (!isDate && !isNum && !isUnit) {
      st.text++;
      if (twMatchVessel(v, shore)) st.vessel++;
      if (/^(hsd|diesel|mgo|lsmgo|lshfo|hfo|fo|lube|petrol|ms|lsd)$/i.test(v)) st.grade++;
      if (vend[twNormName(v)] || /petrol|petroleum|oil|fuel|energ|trader|agenc|enterpris|corporation|ltd|limited|pvt|& co|bunker|marine serv/i.test(v)) st.vendor++;
      if (/^[a-z]{2}[\s-]?\d{1,2}[\s-]?[a-z]{0,3}[\s-]?\d{3,4}$/i.test(v)) st.vehicle++;
    }
  });
  st.n = n; Object.keys(st).forEach(function (k) { if (k !== 'n' && k !== 'blank' && k !== 'big') st[k] = n ? st[k] / n : 0; }); st.big = n ? st.big / n : 0;
  return st;
}
function twBulkFit(c, st) {
  if (!st.n) return 0;
  if (c.type === 'date') return st.date;
  if (c.type === 'vessel') return st.vessel >= 0.3 ? 0.6 + st.vessel * 0.4 : (st.text > 0.8 && !st.vendor && !st.grade ? 0.35 : 0);
  if (c.type === 'num') return st.num >= 0.6 ? st.num * (c.k === 'qty' ? 1 + st.big * 0.2 : 1) : 0;
  if (c.k === 'grade') return st.grade;
  if (c.vendor) return st.vendor >= 0.3 ? 0.5 + st.vendor * 0.5 : 0;
  if (c.k === 'vehicle') return st.vehicle;
  return st.text * 0.3;
}
/* put every column where its content belongs (numbers in Grade and “LTR” in Qty, and so on) */
function twBulkFixCols(auto) {
  var d = TW_BULK[window.__twBulkKind]; if (!d) return false;
  var trs = [].filter.call(document.querySelectorAll('#tw-bulk-grid tbody tr'), function (tr) { return [].some.call(tr.querySelectorAll('input[data-k]'), function (i) { return i.value.trim(); }); });
  if (!trs.length) { if (!auto) toast('No rows yet'); return false; }
  var vals = {}; d.cols.forEach(function (c) { vals[c.k] = trs.map(function (tr) { var i = tr.querySelector('input[data-k="' + c.k + '"]'); return i ? i.value : ''; }); });
  var stats = {}; d.cols.forEach(function (c) { stats[c.k] = twBulkColStats(vals[c.k], d.shore); });
  /* best home for each target field */
  var cand = []; d.cols.forEach(function (t) { d.cols.forEach(function (s) { var f = twBulkFit(t, stats[s.k]); if (f > 0) cand.push({ t: t.k, s: s.k, f: f + (t.k === s.k ? 0.05 : 0) }); }); });
  cand.sort(function (a, b) { return b.f - a.f; });
  var map = {}, used = {};
  cand.forEach(function (x) { if (map[x.t] != null || used[x.s] || x.f < 0.3) return; map[x.t] = x.s; used[x.s] = 1; });
  /* fields with nothing that fits keep their own column, if nobody took it and it is not a column of units */
  d.cols.forEach(function (c) { if (map[c.k] == null && !used[c.k] && stats[c.k].unit < 0.6) { map[c.k] = c.k; used[c.k] = 1; } });
  var moves = d.cols.filter(function (c) { return map[c.k] !== c.k; });
  if (!moves.length) { if (!auto) toast('The columns already look right', 'var(--ok)'); twBulkCheck(false); return false; }
  /* would it be better? count type misfits before and after */
  var misfit = function (m) { var bad = 0; d.cols.forEach(function (c) { var src = m ? m[c.k] : c.k; if (src == null) return; var st = stats[src]; if (!st.n) return; if (c.type === 'num' && st.num < 0.6) bad += 2; if (c.type === 'date' && st.date < 0.6) bad += 2; if (c.type === 'vessel' && st.vessel < 0.3) bad++; if (c.k === 'grade' && st.num > 0.6) bad++; if (st.unit > 0.6) bad++; }); return bad; };
  if (misfit(map) >= misfit(null)) { if (!auto) toast('Could not find a better placement — fix the red cells by hand', 'var(--warn)'); twBulkCheck(false); return false; }
  var before = trs.map(function (tr) { var o = {}; d.cols.forEach(function (c) { var i = tr.querySelector('input[data-k="' + c.k + '"]'); o[c.k] = i ? i.value : ''; }); return o; });
  window.__twBulkUndoCols = { trs: trs, before: before };
  trs.forEach(function (tr, r) { d.cols.forEach(function (c) { var i = tr.querySelector('input[data-k="' + c.k + '"]'); if (!i) return; var src = map[c.k]; i.value = src != null ? before[r][src] : ''; }); });
  var lab = {}; d.cols.forEach(function (c) { lab[c.k] = c.l.replace(/\s*\*$/, ''); });
  var txt = moves.map(function (c) { return map[c.k] != null ? lab[c.k] + ' ← what was under ' + lab[map[c.k]] : lab[c.k] + ' emptied' + (c.def ? ' (' + c.def + ')' : ''); }).join(' · ');
  twBulkShowMap('🔀 Columns put right by what is in them: ' + twEsc(txt) + ' <a href="#" onclick="event.preventDefault();twBulkUndoCols()">↩ undo</a>');
  twBulkCheck(false); if (!auto) toast('Columns put right ✓', 'var(--ok)');
  return true;
}
function twBulkUndoCols() {
  var u = window.__twBulkUndoCols, d = TW_BULK[window.__twBulkKind]; if (!u || !d) return;
  u.trs.forEach(function (tr, r) { d.cols.forEach(function (c) { var i = tr.querySelector('input[data-k="' + c.k + '"]'); if (i) i.value = u.before[r][c.k]; }); });
  window.__twBulkUndoCols = null; var m = document.getElementById('tw-bulk-map'); if (m) m.innerHTML = 'Columns put back as pasted.'; twBulkCheck(false);
}
/* names in the Vessel column that are not vessels: pick what each one is, once for all rows */
function twBulkUnknownNames(rows, d) {
  var vc = d.cols.filter(function (c) { return c.type === 'vessel'; })[0], box = document.getElementById('tw-bulk-unk'); if (!vc) return;
  var U = {}; rows.forEach(function (r) { var v = String(r[vc.k] || '').trim(); if (v && !twMatchVessel(v, d.shore)) U[v] = (U[v] || 0) + 1; });
  var names = Object.keys(U);
  if (!names.length) { if (box) box.remove(); return; }
  var st = document.getElementById('tw-bulk-status'); if (!st) return;
  if (!box) { box = document.createElement('div'); box.id = 'tw-bulk-unk'; var bar = st.parentNode; bar.parentNode.insertBefore(box, bar.nextSibling); }
  var veh = (DB.vehicles || []).filter(Boolean), isVeh = function (n) { var k = twNormName(n); return veh.some(function (x) { return [x.name, x.model, x.regNo, x.reg, x.no].some(function (y) { return y && twNormName(y) === k; }); }) || /fortuner|innova|bolero|scorpio|creta|swift|dzire|ertiga|xuv|thar|car|jeep|bike|activa|truck|tanker/i.test(n); };
  var vopt = (DB.vessels || []).filter(Boolean).map(function (v) { return '<option value="' + twEsc(v.name) + '">' + twEsc(v.name) + '</option>'; }).join('');
  box.innerHTML = '<b>Not a vessel name:</b> ' + names.slice(0, 12).map(function (nm) { return '<span class="tw-bk-unk"><b>' + twEsc(nm) + '</b> (' + U[nm] + ' row' + (U[nm] > 1 ? 's' : '') + ') → <select onchange="twBulkMapName(this)" data-nm="' + twEsc(nm) + '"><option value="">choose…</option>' + vopt + (d.shore ? '<option value="__veh"' + '>' + (isVeh(nm) ? '🚗 It is a vehicle — Shore, vehicle ' + twEsc(nm) : '🏢 Shore / office') + '</option>' : '') + '<option value="__del">✕ remove these rows</option></select></span>'; }).join(' ');
}
function twBulkMapName(sel) {
  var nm = sel.getAttribute('data-nm'), to = sel.value, d = TW_BULK[window.__twBulkKind]; if (!to || !d) return;
  var vc = d.cols.filter(function (c) { return c.type === 'vessel'; })[0], n = 0;
  [].slice.call(document.querySelectorAll('#tw-bulk-grid tbody tr')).forEach(function (tr) {
    var i = tr.querySelector('input[data-k="' + vc.k + '"]'); if (!i || i.value.trim() !== nm) return; n++;
    if (to === '__del') { tr.remove(); return; }
    if (to === '__veh') { i.value = 'Shore'; var vh = tr.querySelector('input[data-k="vehicle"]'); if (vh && !vh.value.trim()) vh.value = nm; return; }
    i.value = to;
  });
  try { twBulkNumber(); } catch (e) {}
  toast(n + ' row(s) changed', 'var(--ok)'); twBulkCheck(false);
}
(function () {
  var st = document.createElement('style');
  st.textContent = '#tw-bulk-grid td.tw-bk-bad{background:#fecaca!important;box-shadow:inset 0 0 0 2px #dc2626}#tw-bulk-grid input.tw-bk-bad{background:#fee2e2!important;color:#991b1b!important;font-weight:700;border-color:#dc2626!important}'
    + '#tw-bulk-grid td.tw-bk-sug{background:#fef3c7!important;box-shadow:inset 0 0 0 2px #f59e0b}#tw-bulk-grid input.tw-bk-sug{background:#fffbeb!important}'
    + '#tw-bulk-grid td.tw-bk-why{font-size:11.5px;padding:2px 8px;white-space:nowrap;color:var(--t3)}#tw-bulk-grid td.tw-bk-why.on{color:#b91c1c;font-weight:700;background:#fef2f2}'
    + '#tw-bulk-unk{font-size:12px;margin:6px 0;padding:6px 10px;border:1px solid #fca5a5;background:#fef2f2;border-radius:8px;display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center}#tw-bulk-unk select{font-size:12px;padding:2px 4px;border-radius:6px;border:1px solid var(--b1)}'
    + '[data-theme=dark] #tw-bulk-grid td.tw-bk-bad{background:#4c0519!important}[data-theme=dark] #tw-bulk-grid input.tw-bk-bad{background:#3b0a14!important;color:#fecaca!important}[data-theme=dark] #tw-bulk-grid td.tw-bk-why.on{background:#3b0a14;color:#fecaca}[data-theme=dark] #tw-bulk-unk{background:#3b0a14;border-color:#7f1d1d}';
  document.head.appendChild(st);
})();
