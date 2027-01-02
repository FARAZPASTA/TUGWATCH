/* TugWatch 9.99.79 — 🧾 Ocean Star invoices & sales register. Master + Admins only (data lives in tugwatch_admin). */
/* TugWatch — Ocean Star invoice core (shared by the app and the tests). No page code here. */
(function (root) {
  var ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  var TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  function two(n) { return n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : ''); }
  function three(n) { var h = Math.floor(n / 100), r = n % 100; return (h ? ONES[h] + ' Hundred' + (r ? ' ' : '') : '') + (r ? two(r) : ''); }
  /* Indian words: 1,77,000 → "Rupees One Lakh Seventy Seven Thousand Only" */
  function words(amount) {
    var n = Math.round(Math.abs(+amount || 0)); if (!n) return 'Rupees Zero Only';
    var cr = Math.floor(n / 1e7), lk = Math.floor(n / 1e5) % 100, th = Math.floor(n / 1e3) % 100, rest = n % 1000, p = [];
    if (cr) p.push((cr > 99 ? words(cr).replace(/^Rupees | Only$/g, '') : two(cr)) + ' Crore');
    if (lk) p.push(two(lk) + ' Lakh'); if (th) p.push(two(th) + ' Thousand'); if (rest) p.push(three(rest));
    return 'Rupees ' + p.join(' ') + ' Only';
  }
  var r2 = function (x) { return Math.round((+x || 0) * 100) / 100; };
  /* totals: CGST + SGST 9% each inside Gujarat (24), IGST 18% for other states */
  function totals(lines, stateCode, homeCode) {
    var taxable = r2((lines || []).reduce(function (s, l) { return s + (+l.amt || 0); }, 0));
    var inter = String(stateCode || homeCode || '24') !== String(homeCode || '24');
    var cgst = inter ? 0 : r2(taxable * 0.09), sgst = inter ? 0 : r2(taxable * 0.09), igst = inter ? r2(taxable * 0.18) : 0;
    var raw = taxable + cgst + sgst + igst, total = Math.round(raw), round = r2(total - raw);
    return { taxable: taxable, cgst: cgst, sgst: sgst, igst: igst, round: round, total: total, inter: inter, words: words(total) };
  }
  function dmy(iso) { var m = String(iso || '').match(/^(\d{4})-(\d\d)-(\d\d)/); return m ? m[3] + '/' + m[2] + '/' + m[1] : String(iso || ''); }
  /* fill the company's own Excel template — only values are written, every border, font and size stays */
  function fill(ExcelJS, templateBuf, inv) {
    var wb = new ExcelJS.Workbook();
    return wb.xlsx.load(templateBuf).then(function () {
      var ws = wb.worksheets[0], t = inv.t || totals(inv.lines, inv.party && inv.party.stateCode, '24');
      var set = function (a, v) { ws.getCell(a).value = v; };
      set('A9', inv.title || 'Tax Invoice');
      set('A10', inv.toLine || ('M/s. ' + ((inv.party && inv.party.name) || '')));
      set('A12', (inv.party && inv.party.addr) || '');
      set('A14', 'GST No. :- ' + ((inv.party && inv.party.gstin) || 'Unregistered'));
      set('A15', 'Place of Supply/Service:- ' + ((inv.party && inv.party.state) || 'Gujarat') + ' (' + ((inv.party && inv.party.stateCode) || '24') + ')');
      set('M10', dmy(inv.date)); set('M12', inv.no || '');
      if (inv.vessel) { set('K14', 'Vessel'); set('M14', inv.vessel); } else { set('K14', null); set('M14', null); }
      var rows = [18, 21, 24, 27, 30];
      rows.forEach(function (r, i) {
        var l = (inv.lines || [])[i];
        set('A' + r, l ? i + 1 : null); set('C' + r, l ? l.desc || '' : null);
        set('K' + r, l ? (/^\d+$/.test(String(l.hsn || '996602')) ? +(l.hsn || 996602) : l.hsn) : null);
        set('M' + r, l ? l.qty || '' : null); set('O' + r, l ? +l.amt || 0 : null);
        if (l) ws.getCell('C' + r).alignment = Object.assign({}, ws.getCell('C' + r).alignment || {}, { wrapText: true, vertical: 'top' });
      });
      set('O34', { formula: 'SUM(O18:Q32)', result: t.taxable });
      if (t.inter) {
        set('A35', 'Integrated Goods and Services Tax @ 18%'); set('O35', { formula: 'O34*18/100', result: t.igst });
        set('A36', null); set('O36', null);
      } else {
        set('A35', 'Central Goods and Services Tax @ 9%'); set('O35', { formula: 'O34*9/100', result: t.cgst });
        set('A36', 'State Goods and Services Tax @ 9%'); set('O36', { formula: 'O34*9/100', result: t.sgst });
      }
      set('O37', { formula: 'ROUND(SUM(O34:Q36),0)-SUM(O34:Q36)', result: t.round });
      set('O39', { formula: 'SUM(O34:Q37)', result: t.total });
      set('D41', t.words);
      set('A43', inv.clause === false ? null : 'This Invoice is deemed accepted, unless within 7 days of receipt written objections are given stating the reason for the objection. Interest @ 15% P.A. Will be applicable if invoice is not paid within 15 days from the submission date.');
      wb.creator = 'TugWatch'; wb.modified = new Date();
      return wb.xlsx.writeBuffer();
    });
  }
  var api = { words: words, totals: totals, fill: fill, dmy: dmy };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TW_OSMS = api;
})(typeof window !== 'undefined' ? window : this);
(function () {
  'use strict';
  var PG = 'osms-invoices', O = window.TW_OSMS;
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function boss() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin')); }
  function me() { return (window.CU && (CU.username || CU.name)) || ''; }
  function td() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function uid() { return 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function money(n) { return '₹ ' + (Math.round((+n || 0) * 100) / 100).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 }); }
  function fd(iso) { var m = String(iso || '').match(/^(\d{4})-(\d\d)-(\d\d)/); if (!m) return String(iso || ''); return new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); }
  function list(k) { if (!Array.isArray(DB[k])) DB[k] = DB[k] && typeof DB[k] === 'object' ? Object.keys(DB[k]).map(function (q) { return DB[k][q]; }).filter(Boolean) : []; return DB[k]; }
  function S() { DB.osmsSettings = DB.osmsSettings && typeof DB.osmsSettings === 'object' ? DB.osmsSettings : {}; return DB.osmsSettings; }
  function save(cols, msg) { window.__twLastHuman = Date.now(); try { saveDB(); } catch (e) {} try { TWSync.syncNow(cols); } catch (e) {} if (msg) { try { audit(msg, 'var(--accent)'); } catch (e) {} } }
  function toastOk(m) { try { toast(m, 'var(--ok)'); } catch (e) {} }
  function fy(iso) { var m = String(iso || '').match(/^(\d{4})-(\d\d)/); if (!m) return ''; var y = +m[1], mo = +m[2], s = mo >= 4 ? y : y - 1; return String(s).slice(2) + '-' + String(s + 1).slice(2); }
  function seqOf(no) { var m = String(no || '').match(/(\d+)\s*$/); return m ? +m[1] : 0; }
  function nextNo(date) {
    var f = fy(date || td()), pre = (S().company && S().company.prefix) || 'OSMS/GST', mx = 0;
    list('osmsInvoices').forEach(function (x) { if (x && x.status !== 'draft' && String(x.no || '').indexOf(pre + f + '/') === 0) mx = Math.max(mx, seqOf(x.no)); });
    return pre + f + '/' + ('00' + (mx + 1)).slice(-3);
  }
  function parties() { return list('osmsParties').filter(Boolean).sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); }); }
  function partyLabel(p) { return p.name + (p.branch ? ' — ' + p.branch : ''); }
  function tplBuf() { var b = S().template; if (!b) return null; var bin = atob(b), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; }
  function need() { return window.ExcelJS ? Promise.resolve() : (window.twNeed ? twNeed('vendor/exceljs.min.js') : new Promise(function (res, rej) { var s = document.createElement('script'); s.src = 'vendor/exceljs.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); })); }
  function saveBlob(buf, name) { var blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 1500); }
  function tugs() { var T = ((S().company && S().company.tugs) || ['FORTUNER', 'BURAQ II']).map(function (x) { return String(x).toUpperCase().replace(/\s+/g, ' '); }); return (DB.vessels || []).filter(function (v) { var n = String(v && v.name || '').toUpperCase().replace(/\s+/g, ' ').replace(/\bBURAQ\s*2\b/, 'BURAQ II'); return v && T.some(function (t) { return n === t || n.indexOf(t) === 0; }); }); }

  /* ── page + menu (Master / Admins only) ── */
  function addPage() {
    var t = setInterval(function () {
      var dash = $i('p-dashboard'), anchor = document.querySelector('.nav-item[data-page="bank-statements"]') || document.querySelector('.nav-item[data-page="invoices"]') || document.querySelector('.nav-item[data-page="vessels"]');
      if (!dash || !anchor || !window.CU) return;
      clearInterval(t);
      if (!boss()) return;
      if (!$i('p-' + PG)) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-' + PG; dash.parentNode.appendChild(d); }
      if (!document.querySelector('.nav-item[data-page="' + PG + '"]')) { var n = document.createElement('div'); n.className = 'nav-item'; n.setAttribute('data-page', PG); n.textContent = '🧾 Ocean Star invoices'; anchor.parentNode.insertBefore(n, anchor.nextSibling); }
      try { PAGE_HOOKS[PG] = 'twOsmsRender'; PAGE_TITLES[PG] = 'Ocean Star invoices & sales register'; } catch (e) {}
      try { if (typeof SYSTEM_SEARCH_PAGES !== 'undefined') SYSTEM_SEARCH_PAGES.push({ name: 'Ocean Star invoices', keywords: 'invoice gst sales register bill osms ocean star party', icon: '🧾', page: PG, sub: 'Invoices & sales register' }); } catch (e) {}
    }, 900);
  }
  addPage();
  try { var _sp = window.showPage; if (typeof _sp === 'function') window.showPage = showPage = function (pg) { if (pg === PG && !boss()) { try { uiAlert('Invoices and the sales register are for the Master and admins only.'); } catch (e) {} return; } return _sp.apply(this, arguments); }; } catch (e) {}

  var V = { tab: 'inv', q: '', m: '' };
  window.twOsmsRender = function () {
    var p = $i('p-' + PG); if (!p) return;
    if (!boss()) { p.innerHTML = '<div class="empty" style="padding:30px">🔒 For the Master and admins only.</div>'; return; }
    if (!S().template) { p.innerHTML = setupHtml(); return; }
    var inv = list('osmsInvoices').filter(Boolean), c = S().company || {};
    var tabs = [['inv', '🧾 Invoices'], ['reg', '📒 Sales register'], ['par', '🏢 Parties']];
    p.innerHTML = '<div class="page-hdr" style="flex-wrap:wrap;gap:8px"><div><div class="page-hdr-title">🧾 ' + E(c.name || 'Ocean Star Marine Services') + '</div><div style="font-size:12px;color:var(--t3)">Tax invoices in your own Excel format · sales register · parties — Master and admins only 🔒</div></div><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-primary" onclick="twOsmsNew()">➕ New invoice</button></div></div>'
      + '<div style="display:flex;gap:6px;margin:4px 0 12px;flex-wrap:wrap">' + tabs.map(function (t) { return '<button class="btn ' + (V.tab === t[0] ? 'btn-primary' : 'btn-outline') + ' btn-sm" onclick="twOsmsTab(\'' + t[0] + '\')">' + t[1] + '</button>'; }).join('') + '</div><div id="osms-body"></div>';
    var b = $i('osms-body');
    if (V.tab === 'par') b.innerHTML = partiesHtml(); else if (V.tab === 'reg') b.innerHTML = regHtml(inv); else b.innerHTML = twOsmsWaitHtml() + invHtml(inv);
  };
  window.twOsmsTab = function (t) { V.tab = t; twOsmsRender(); };
  window.twOsmsQ = function (k, v) { V[k] = v; var b = $i('osms-body'), inv = list('osmsInvoices').filter(Boolean); if (b) b.innerHTML = V.tab === 'reg' ? regHtml(inv) : invHtml(inv); var i = $i('osms-q'); if (i && k === 'q') { i.focus(); i.setSelectionRange(v.length, v.length); } };
  function months(inv) { var m = {}; inv.forEach(function (x) { if (x.date) m[String(x.date).slice(0, 7)] = 1; }); return Object.keys(m).sort().reverse(); }
  function filt(inv) {
    var q = V.q.toUpperCase();
    return inv.filter(function (x) { return x.status !== 'draft' && (!V.m || String(x.date).slice(0, 7) === V.m) && (!q || [x.no, x.party && x.party.name, x.vessel].concat((x.lines || []).map(function (l) { return l.desc; })).join(' ').toUpperCase().indexOf(q) >= 0); })
      .sort(function (a, b) { return String(b.date).localeCompare(String(a.date)) || seqOf(b.no) - seqOf(a.no); });
  }
  function bar(inv) {
    return '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px"><input class="fi" id="osms-q" placeholder="Search number, party, vessel, work…" value="' + E(V.q) + '" oninput="twOsmsQ(\'q\',this.value)" style="flex:1 1 240px">'
      + '<select class="fi" style="width:auto" onchange="twOsmsQ(\'m\',this.value)"><option value="">All months</option>' + months(inv).map(function (m) { return '<option value="' + m + '"' + (V.m === m ? ' selected' : '') + '>' + new Date(m + '-01T00:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) + '</option>'; }).join('') + '</select></div>';
  }
  function totOf(x) { return x.t ? x.t.total : (+x.total || 0); }
  function gstOf(x) { return x.t ? (x.t.cgst + x.t.sgst + x.t.igst) : (+x.gst || 0); }
  function taxOf(x) { return x.t ? x.t.taxable : (+x.taxable || 0); }
  function invHtml(all) {
    var L = filt(all), sum = L.filter(function (x) { return x.status !== 'cancelled'; }).reduce(function (s, x) { return s + totOf(x); }, 0);
    return bar(all) + '<div style="font-size:12.5px;color:var(--t3);margin-bottom:6px">' + L.length + ' invoice(s) · ' + money(sum) + '</div>'
      + (L.length ? '<div class="tbl-wrap" style="overflow:auto"><table class="data-table" style="width:100%;font-size:13px"><thead><tr><th>No.</th><th>Date</th><th>Party</th><th>Vessel</th><th style="text-align:right">Amount</th><th style="text-align:right">GST</th><th style="text-align:right">Total</th><th></th></tr></thead><tbody>'
        + L.map(function (x) {
          var cx = x.status === 'cancelled';
          return '<tr style="' + (cx ? 'opacity:.55;text-decoration:line-through' : '') + '"><td><b>' + E(x.no) + '</b>' + (x.history ? ' <span title="From your sales book" style="font-size:10.5px;color:var(--t3)">book</span>' : '') + ((x.flags || []).length ? ' <span title="' + E(x.flags.join('\n')) + '">⚠️</span>' : '') + '</td><td>' + E(fd(x.date)) + '</td><td>' + E(x.party && x.party.name || '') + '</td><td>' + E(x.vessel || '') + '</td><td style="text-align:right">' + money(taxOf(x)) + '</td><td style="text-align:right">' + money(gstOf(x)) + '</td><td style="text-align:right"><b>' + money(totOf(x)) + '</b></td>'
            + '<td style="white-space:nowrap;text-align:right">' + (x.history ? '' : '<button class="btn btn-outline btn-sm" title="Download Excel" onclick="twOsmsXl(\'' + E(x.id) + '\')">⬇ Excel</button> ') + '<button class="btn btn-ghost btn-sm" onclick="twOsmsView(\'' + E(x.id) + '\')">Open</button></td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="empty" style="padding:26px">No invoices match.</div>');
  }
  /* sales register — the same columns as your OSMS SALES BOOK */
  function regHtml(all) {
    var L = filt(all).filter(function (x) { return x.status !== 'cancelled'; }).sort(function (a, b) { return String(a.date).localeCompare(String(b.date)) || seqOf(a.no) - seqOf(b.no); });
    var t = { a: 0, g: 0, t: 0 }, html = bar(all) + '<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px"><div style="font-size:12.5px;color:var(--t3)">Same columns as your sales book. Lines of one invoice show under it.</div><button class="btn btn-outline btn-sm" onclick="twOsmsRegXl()">⬇ Sales register (Excel)</button></div>';
    var cur = '', sr = 0, rows = '';
    L.forEach(function (x) {
      var m = String(x.date).slice(0, 7); if (m !== cur) { cur = m; rows += '<tr><td colspan="9" style="background:var(--bg2,#f1f5f9);font-weight:800">' + new Date(m + '-01T00:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) + '</td></tr>'; }
      sr++; t.a += taxOf(x); t.g += gstOf(x); t.t += totOf(x);
      (x.lines && x.lines.length ? x.lines : [{}]).forEach(function (l, i) {
        rows += '<tr' + (i ? ' style="color:var(--t2)"' : '') + '><td>' + (i ? '' : sr) + '</td><td>' + (i ? '' : E(x.party && x.party.name || '')) + '</td><td>' + E(i ? (l.vessel || '') : (x.vessel || '')) + '</td><td style="max-width:360px">' + E(l.desc || '') + '</td><td>' + (i ? '' : E(x.no) + ((x.flags || []).length ? ' <span title="' + E(x.flags.join('\n')) + '">⚠️</span>' : '')) + '</td><td>' + (i ? '' : E(O.dmy(x.date).replace(/\//g, '.'))) + '</td><td style="text-align:right">' + (x.lines && x.lines.length > 1 ? money(l.amt) : (i ? '' : money(taxOf(x)))) + '</td><td style="text-align:right">' + (i ? '' : money(gstOf(x))) + '</td><td style="text-align:right">' + (i ? '' : '<b>' + money(totOf(x)) + '</b>') + '</td></tr>';
      });
    });
    return html + '<div class="tbl-wrap" style="overflow:auto"><table class="data-table" style="width:100%;font-size:12.5px"><thead><tr><th>Sr</th><th>Company</th><th>Vessel</th><th>Description</th><th>Invoice no.</th><th>Date</th><th style="text-align:right">Amount</th><th style="text-align:right">GST</th><th style="text-align:right">Total</th></tr></thead><tbody>' + rows
      + '<tr style="font-weight:800"><td colspan="6" style="text-align:right">Total (' + sr + ' invoices)</td><td style="text-align:right">' + money(t.a) + '</td><td style="text-align:right">' + money(t.g) + '</td><td style="text-align:right">' + money(t.t) + '</td></tr></tbody></table></div>';
  }
  window.twOsmsRegXl = function () {
    var L = filt(list('osmsInvoices').filter(Boolean)).filter(function (x) { return x.status !== 'cancelled'; }).sort(function (a, b) { return String(a.date).localeCompare(String(b.date)) || seqOf(a.no) - seqOf(b.no); });
    need().then(function () {
      var wb = new ExcelJS.Workbook(), ws = wb.addWorksheet('Sales book');
      ws.columns = [{ width: 7 }, { width: 34 }, { width: 24 }, { width: 60 }, { width: 22 }, { width: 13 }, { width: 14 }, { width: 13 }, { width: 14 }];
      var thin = { style: 'thin', color: { argb: 'FF94A3B8' } }, box = { top: thin, left: thin, bottom: thin, right: thin };
      var h = ws.addRow(['SR NO', 'COMPANY', 'VESSEL NAME', 'DESCRIPTION', 'INVOICE NUMBER', 'INVOICE DATE', 'AMOUNT', 'GST', 'TOTAL']);
      h.font = { bold: true }; h.eachCell(function (c) { c.border = box; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } }; c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }; });
      var cur = '', sr = 0, T = [0, 0, 0];
      L.forEach(function (x) {
        var m = String(x.date).slice(0, 7);
        if (m !== cur) { cur = m; var mr = ws.addRow([new Date(m + '-01T00:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }).toUpperCase()]); mr.font = { bold: true }; ws.mergeCells('A' + mr.number + ':I' + mr.number); mr.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } }; }
        sr++; var ls = x.lines && x.lines.length ? x.lines : [{}], multi = ls.length > 1;
        T[0] += taxOf(x); T[1] += gstOf(x); T[2] += totOf(x);
        ls.forEach(function (l, i) {
          var r = ws.addRow([i ? null : sr, i ? null : (x.party && x.party.name || ''), i ? (l.vessel || null) : (x.vessel || ''), l.desc || '', i ? null : x.no, i ? null : O.dmy(x.date).replace(/\//g, '.'), multi ? (+l.amt || null) : (i ? null : taxOf(x)), i ? null : gstOf(x), i ? null : totOf(x)]);
          r.eachCell({ includeEmpty: true }, function (c, n) { c.border = box; c.alignment = { vertical: 'top', wrapText: n === 4 || n === 2 }; if (n >= 7) c.numFmt = '#,##,##0'; });
        });
      });
      var tr = ws.addRow([null, null, null, 'TOTAL (' + sr + ' invoices)', null, null, T[0], T[1], T[2]]); tr.font = { bold: true }; tr.eachCell({ includeEmpty: true }, function (c, n) { c.border = box; if (n >= 7) c.numFmt = '#,##,##0'; });
      ws.views = [{ state: 'frozen', ySplit: 1 }];
      ws.pageSetup = { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 } }; ws.pageSetup.printTitlesRow = '1:1';
      return wb.xlsx.writeBuffer();
    }).then(function (buf) { saveBlob(buf, 'OSMS SALES BOOK' + (V.m ? ' ' + V.m : '') + '.xlsx'); try { audit('📒 Sales register downloaded (Excel)'); } catch (e) {} }).catch(function (e) { uiAlert('Could not make the Excel: ' + (e.message || e)); });
  };

  /* ── one-time setup from the file that came with the update ── */
  function setupHtml() {
    return '<div class="data-card" style="padding:18px;max-width:720px"><div style="font-size:18px;font-weight:800;margin-bottom:6px">🧾 Set up Ocean Star invoicing</div>'
      + '<div style="font-size:13.5px;line-height:1.6;margin-bottom:12px">Choose the file <b>OSMS_SETUP.json</b> from the update folder in Downloads (<b>the newest TugWatch_update folder</b>). It holds your invoice format, the 10 parties, Ocean Star’s details and the 40 invoices from your sales book. It is read once and kept in the Master/Admin-only part of TugWatch.</div>'
      + '<input type="file" id="osms-seed" accept=".json,application/json" class="fi fi-file"><div id="osms-seed-r" style="margin-top:10px"></div></div>';
  }
  document.addEventListener('change', function (e) {
    if (!e.target || e.target.id !== 'osms-seed') return; var f = e.target.files && e.target.files[0]; if (!f) return;
    var rd = new FileReader(); rd.onload = function () {
      var j; try { j = JSON.parse(rd.result); } catch (x) { $i('osms-seed-r').innerHTML = '❌ That is not the setup file.'; return; }
      if (!j || j.kind !== 'TugWatch OSMS setup' || !j.template) { $i('osms-seed-r').innerHTML = '❌ That is not the Ocean Star setup file.'; return; }
      var st = S(); st.template = j.template; st.company = Object.assign({}, j.company, st.company || {}); st.setupAt = Date.now(); st.setupBy = me();
      var P = list('osmsParties'), haveP = {}; P.forEach(function (p) { haveP[p.id] = 1; }); var addP = (j.parties || []).filter(function (p) { return !haveP[p.id]; }); addP.forEach(function (p) { P.push(p); });
      var I = list('osmsInvoices'), haveI = {}; I.forEach(function (x) { haveI[x.no + '|' + (x.party && x.party.name)] = 1; }); var addI = (j.invoices || []).filter(function (x) { return !haveI[x.no + '|' + (x.party && x.party.name)]; }); addI.forEach(function (x) { I.push(x); });
      /* link Fortuner and BURAQ II to Ocean Star */
      var linked = [];
      try {
        DB.companies = Array.isArray(DB.companies) ? DB.companies : [];
        var co = DB.companies.filter(function (c) { return c && /ocean\s*star/i.test(c.name || ''); })[0];
        if (!co) { co = { id: 'co_osms', name: 'Ocean Star Marine Services', gst: j.company.gstin, pan: j.company.pan }; DB.companies.push(co); }
        tugs().forEach(function (v) { if (v.company !== co.id) { v.company = co.id; linked.push(v.name); } });
      } catch (x) {}
      save(['osmsSettings', 'osmsParties', 'osmsInvoices', 'vessels', 'companies'], '🧾 Ocean Star invoicing set up: ' + addP.length + ' parties, ' + addI.length + ' invoices from the sales book' + (linked.length ? ', tugs linked: ' + linked.join(', ') : ''));
      toastOk('✅ Ocean Star invoicing is ready');
      twOsmsRender();
      setTimeout(function () { try { uiAlert('✅ Ready.\n\n• ' + addP.length + ' parties\n• ' + addI.length + ' invoices from your sales book\n• Tugs linked to Ocean Star: ' + (linked.join(', ') || 'none found — check the tug names') + '\n\nNext number: ' + nextNo(td())); } catch (x) {} }, 300);
    };
    rd.readAsText(f);
  }, true);

  /* ── parties ── */
  function partiesHtml() {
    var P = parties();
    return '<div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:10px;flex-wrap:wrap"><div style="font-size:12.5px;color:var(--t3)">Picked on an invoice, these fill the address, GSTIN and state by themselves. Editing a party changes future invoices only.</div><button class="btn btn-outline btn-sm" onclick="twOsmsParty()">➕ Add party</button></div>'
      + P.map(function (p) { return '<div class="data-card" style="padding:10px 13px;margin-bottom:8px;display:flex;gap:10px;align-items:flex-start"><div style="flex:1;min-width:0"><b>' + E(partyLabel(p)) + '</b><div style="font-size:12.5px;color:var(--t3);margin-top:2px">' + E(p.addr || '') + '</div><div style="font-size:12.5px;margin-top:3px">GSTIN <b>' + E(p.gstin || '—') + '</b> · ' + E(p.state || '') + ' (' + E(p.stateCode || '') + ')' + (p.note ? ' · <span style="color:#b45309">⚠️ ' + E(p.note) + '</span>' : '') + '</div></div><button class="btn btn-ghost btn-sm" onclick="twOsmsParty(\'' + E(p.id) + '\')">✏️ Edit</button></div>'; }).join('');
  }
  var STATES = [['Gujarat', '24'], ['Maharashtra', '27'], ['Rajasthan', '08'], ['Delhi', '07'], ['Karnataka', '29'], ['Tamil Nadu', '33'], ['Kerala', '32'], ['Goa', '30'], ['West Bengal', '19'], ['Andhra Pradesh', '37'], ['Telangana', '36'], ['Odisha', '21'], ['Madhya Pradesh', '23'], ['Uttar Pradesh', '09'], ['Punjab', '03'], ['Haryana', '06'], ['Dadra and Nagar Haveli and Daman and Diu', '26'], ['Outside India', '96']];
  window.twOsmsParty = function (id, after) {
    var p = id ? parties().filter(function (x) { return x.id === id; })[0] : null, v = p || { state: 'Gujarat', stateCode: '24' };
    box('tw-osp', (p ? '✏️ ' : '➕ ') + 'Party', '<div style="display:grid;grid-template-columns:1fr 1fr;gap:0 12px">'
      + fg('Name *', '<input class="fi" id="op-n" value="' + E(v.name || '') + '">') + fg('Office / branch (optional)', '<input class="fi" id="op-b" value="' + E(v.branch || '') + '">')
      + fg('Address *', '<textarea class="fi" id="op-a" rows="2">' + E(v.addr || '') + '</textarea>', 1)
      + fg('GSTIN', '<input class="fi" id="op-g" value="' + E(v.gstin || '') + '" placeholder="24ABCDE1234F1Z5" style="text-transform:uppercase">') + fg('State', '<select class="fi" id="op-s">' + STATES.map(function (s) { return '<option value="' + s[1] + '"' + (String(v.stateCode) === s[1] ? ' selected' : '') + '>' + s[0] + ' (' + s[1] + ')</option>'; }).join('') + '</select>') + '</div>'
      + '<div style="font-size:12px;color:var(--t3)">The state comes from the first two digits of the GSTIN when you type one.</div>',
      '<button class="btn btn-primary" id="op-save">💾 Save</button>');
    $i('op-g').oninput = function () { var g = this.value.trim().toUpperCase(), c = g.slice(0, 2); if (/^\d\d$/.test(c) && [].some.call($i('op-s').options, function (o) { return o.value === c; })) $i('op-s').value = c; };
    $i('op-save').onclick = function () {
      var n = $i('op-n').value.trim(), a = $i('op-a').value.trim(), g = $i('op-g').value.trim().toUpperCase(), sc = $i('op-s').value;
      if (!n || !a) return uiAlert('Name and address are needed.');
      if (g && !/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(g)) return uiAlert('That GSTIN does not look right — 15 characters, e.g. 24ABCDE1234F1Z5.');
      var st = STATES.filter(function (s) { return s[1] === sc; })[0] || ['Gujarat', '24'];
      var d = p || { id: uid(), co: 'OSMS' }; d.name = n; d.branch = $i('op-b').value.trim(); d.addr = a; d.gstin = g; d.state = st[0]; d.stateCode = st[1]; if (g) delete d.note; d.editedBy = me(); d.editedAt = Date.now();
      if (!p) list('osmsParties').push(d);
      save(['osmsParties'], (p ? 'Party edited: ' : 'Party added: ') + n); $i('tw-osp').remove(); if (typeof after === 'function') { after(d); try { toast('✅ Party added and picked', 'var(--ok)'); } catch (e) {} return; } V.tab = 'par'; twOsmsRender();
    };
  };
  function fg(l, inner, full) { return '<div class="fg"' + (full ? ' style="grid-column:1/-1"' : '') + '><label class="fl">' + l + '</label>' + inner + '</div>'; }
  function box(id, title, body, foot, w) { var o = $i(id); if (o) o.remove(); o = document.createElement('div'); o.id = id; o.className = 'overlay on'; o.innerHTML = '<div class="modal" style="max-width:' + (w || 720) + 'px"><div class="modal-title">' + title + '</div>' + body + '<div class="modal-footer"><button class="btn btn-outline" onclick="document.getElementById(\'' + id + '\').remove()">Cancel</button>' + (foot || '') + '</div></div>'; o.onclick = function (e) { if (e.target === o) o.remove(); }; document.body.appendChild(o); return o; }

  /* ── new / edit invoice ── */
  var F = null;
  window.twOsmsNew = function (id) {
    if (!boss()) return;
    if (!parties().length) return uiAlert('Add a party first (🏢 Parties).');
    var x = id ? list('osmsInvoices').filter(function (y) { return y.id === id; })[0] : null;
    F = x ? JSON.parse(JSON.stringify(x)) : { id: uid(), co: 'OSMS', date: td(), title: 'Tax Invoice', clause: true, lines: [{ desc: '', qty: '1 Trip', amt: '', hsn: (S().company && S().company.hsn) || '996602' }], trips: [] };
    if (!x) F.no = nextNo(F.date);
    draw();
  };
  function draw() {
    var P = parties(), t = O.totals(F.lines.filter(function (l) { return +l.amt; }), F.party && F.party.stateCode, '24');
    box('tw-osn', (F.saved ? '✏️ Invoice ' : '🧾 New invoice ') + E(F.no), '<div style="display:grid;grid-template-columns:2fr 1fr 1fr;gap:0 12px">'
      + fg('Party *', '<select class="fi" id="on-p"><option value="">— choose —</option>' + P.map(function (p) { return '<option value="' + E(p.id) + '"' + (F.partyId === p.id ? ' selected' : '') + '>' + E(partyLabel(p)) + '</option>'; }).join('') + '<option value="__new">➕ New party…</option></select>')
      + fg('Date *', '<input class="fi" type="date" id="on-d" value="' + E(F.date) + '">') + fg('Invoice no.', '<input class="fi" id="on-no" value="' + E(F.no) + '">')
      + fg('Vessel', '<input class="fi" id="on-v" value="' + E(F.vessel || '') + '" placeholder="M.V. / M.T. …" style="text-transform:uppercase">') + fg('Addressed to', '<select class="fi" id="on-to"><option value="ms">M/s. party</option><option value="master"' + (F.toMaster ? ' selected' : '') + '>To the Master … C/O party</option></select>') + fg('Title', '<select class="fi" id="on-ti"><option' + (F.title !== 'Proforma Invoice' ? ' selected' : '') + '>Tax Invoice</option><option' + (F.title === 'Proforma Invoice' ? ' selected' : '') + '>Proforma Invoice</option></select>')
      + '</div>' + (F.party ? '<div style="font-size:12.5px;color:var(--t3);margin:-4px 0 8px">' + E(F.party.addr || '') + ' · GSTIN ' + E(F.party.gstin || '—') + ' · ' + E(F.party.state || '') + '</div>' : '')
      + '<div style="display:flex;justify-content:space-between;align-items:center;margin:6px 0"><b>Lines</b> <span style="font-size:12px;color:var(--t3)">up to 5, as in your format</span> <button class="btn btn-outline btn-sm" onclick="twOsmsTrips()">🚤 Add from Trip register</button></div>'
      + F.lines.map(function (l, i) { return (i === 0 ? '<div style="display:grid;grid-template-columns:minmax(0,1fr) 110px 140px 32px;gap:6px;font-size:11px;font-weight:700;color:var(--t3);text-transform:uppercase;margin-bottom:3px"><span>Description</span><span>Qty</span><span>Amount ₹</span><span></span></div>' : '') + '<div class="osms-line" style="display:grid;grid-template-columns:minmax(0,1fr) 110px 140px 32px;gap:6px;margin-bottom:6px;align-items:start"><div style="display:flex;gap:4px;align-items:flex-start;min-width:0"><textarea class="fi" rows="2" style="flex:1;min-width:0" data-l="' + i + '" data-k="desc" placeholder="Tug Utilized for … on dd-mm-yyyy">' + E(l.desc) + '</textarea></div><div style="min-width:0"><input class="fi" style="width:100%" data-l="' + i + '" data-k="qty" value="' + E(l.qty) + '" placeholder="1 Trip"></div><div style="min-width:0"><input class="fi" style="width:100%;font-weight:700" data-l="' + i + '" data-k="amt" inputmode="decimal" value="' + E(l.amt) + '" placeholder="Amount ₹"></div><button class="btn btn-ghost btn-sm" title="Remove line" onclick="twOsmsLine(' + i + ')">✕</button></div>'; }).join('')
      + (F.lines.length < 5 ? '<button class="btn btn-ghost btn-sm" onclick="twOsmsLine(-1)">➕ Line</button>' : '')
      + '<div id="on-tot" class="data-card" style="padding:10px 13px;margin-top:10px;font-size:13.5px;display:grid;grid-template-columns:1fr auto;gap:3px 16px">' + totHtml(t) + '</div>'
      + '<label style="display:flex;gap:6px;font-size:12.5px;margin-top:8px"><input type="checkbox" id="on-cl"' + (F.clause !== false ? ' checked' : '') + '> Print the “deemed accepted within 7 days / 15% interest” line</label>',
      '<button class="btn btn-primary" id="on-save">💾 Save &amp; ⬇ Excel</button>', 860);
    var sync = function () {
      F.partyId = $i('on-p').value; var p = parties().filter(function (q) { return q.id === F.partyId; })[0]; F.party = p ? { name: p.name, branch: p.branch || '', addr: p.addr, gstin: p.gstin, state: p.state, stateCode: p.stateCode } : null;
      F.date = $i('on-d').value; F.no = $i('on-no').value.trim(); F.vessel = $i('on-v').value.trim().toUpperCase(); F.toMaster = $i('on-to').value === 'master'; F.title = $i('on-ti').value; F.clause = $i('on-cl').checked;
      document.querySelectorAll('#tw-osn [data-l]').forEach(function (el) { var l = F.lines[+el.getAttribute('data-l')]; if (l) l[el.getAttribute('data-k')] = el.getAttribute('data-k') === 'amt' ? el.value.replace(/[^\d.]/g, '') : el.value; });
    };
    $i('on-p').onchange = function () {
      if (this.value === '__new') { this.value = F.partyId || ''; sync(); twOsmsParty(null, function (d) { F.partyId = d.id; F.party = { name: d.name, branch: d.branch || '', addr: d.addr, gstin: d.gstin, state: d.state, stateCode: d.stateCode }; draw(); }); return; }
      sync(); draw(); };
    $i('on-d').onchange = function () { var old = F.no; sync(); if (!F.saved && old === F.no) { F.no = nextNo(F.date); } draw(); };
    document.querySelectorAll('#tw-osn [data-k="amt"]').forEach(function (el) { el.oninput = function () { sync(); var b = $i('on-tot'); if (b) b.innerHTML = totHtml(O.totals(F.lines.filter(function (l) { return +l.amt; }), F.party && F.party.stateCode, '24')); }; });
    F.__sync = sync;
    $i('on-save').onclick = function () {
      sync();
      /* 9.99.87: spelling check before the invoice goes out */
      if (!F.__spOk && window.twSpellFixes) {
        var FX = window.twSpellFixes, bad = [], seen = {};
        F.lines.forEach(function (l) { String(l.desc || '').replace(/[A-Za-z]{3,}/g, function (w) { var f = FX[w.toLowerCase()]; if (f && f !== w.toLowerCase() && !seen[w]) { seen[w] = 1; bad.push([w, f]); } }); });
        if (bad.length) {
          var btn = this;
          return uiConfirm('✍️ Spelling: ' + bad.map(function (b) { return '"' + b[0] + '" → "' + b[1] + '"'; }).join(', ') + '\n\nFix ' + (bad.length > 1 ? 'these' : 'it') + ' and save?', function () {
            var fix = function (t) { bad.forEach(function (b) { t = String(t || '').replace(new RegExp('\\b' + b[0] + '\\b', 'g'), /^[A-Z]+$/.test(b[0]) ? b[1].toUpperCase() : /^[A-Z]/.test(b[0]) ? b[1][0].toUpperCase() + b[1].slice(1) : b[1]); }); return t; };
            F.lines.forEach(function (l) { l.desc = fix(l.desc); });
            [].forEach.call(document.querySelectorAll('#tw-osn [data-k=desc]'), function (el) { el.value = fix(el.value); });
            F.__spOk = 1; try { btn.onclick.call(btn); } finally { F.__spOk = 0; }
          });
        }
      }
      var L = F.lines.filter(function (l) { return String(l.desc || '').trim() || +l.amt; });
      if (!F.party) return uiAlert('Choose the party.');
      if (!L.length) return uiAlert('Add at least one line with an amount.');
      if (L.some(function (l) { return !(+l.amt > 0); })) return uiAlert('Every line needs an amount.');
      if (L.length > 5) return uiAlert('Your invoice format has room for 5 lines.');
      if (!F.no) return uiAlert('Invoice number is needed.');
      var dup = list('osmsInvoices').filter(function (y) { return y.no === F.no && y.id !== F.id && y.status !== 'cancelled'; })[0];
      if (dup && !confirm('Number ' + F.no + ' is already used (' + (dup.party && dup.party.name) + ', ' + fd(dup.date) + '). Save anyway?')) return;
      F.lines = L.map(function (l) { return { desc: String(l.desc).trim(), qty: String(l.qty || '').trim(), amt: +l.amt, hsn: l.hsn || '996602', trip: l.trip || '' }; });
      F.t = O.totals(F.lines, F.party.stateCode, '24');
      F.toLine = F.toMaster && F.vessel ? 'TO THE MASTER ' + F.vessel + '   C/O M/s. ' + F.party.name : 'M/s. ' + F.party.name;
      var I = list('osmsInvoices'), ix = I.findIndex(function (y) { return y.id === F.id; }), rec = JSON.parse(JSON.stringify(F)); delete rec.__sync; rec.saved = true; rec.status = rec.status || 'issued';
      rec.editedBy = me(); rec.editedAt = Date.now(); if (ix < 0) { rec.by = me(); rec.at = Date.now(); I.push(rec); } else I[ix] = rec;
      /* mark the trips as invoiced */
      var tr = list('tripRegister'); F.lines.forEach(function (l) { if (l.trip) tr.forEach(function (t) { if (t && t.id === l.trip) { t.invNo = rec.no; t.invId = rec.id; } }); });
      save(['osmsInvoices', 'tripRegister'], (ix < 0 ? '🧾 Invoice ' : '✏️ Invoice edited ') + rec.no + ' — ' + rec.party.name + ' — ' + money(rec.t.total));
      var ob = $i('tw-osn'); if (ob) ob.remove(); twOsmsRender(); twOsmsXl(rec.id);
    };
  }
  function totHtml(t) { return '<span>Total</span><b style="text-align:right">' + money(t.taxable) + '</b>' + (t.inter ? '<span>IGST @ 18%</span><span style="text-align:right">' + money(t.igst) + '</span>' : '<span>CGST @ 9%</span><span style="text-align:right">' + money(t.cgst) + '</span><span>SGST @ 9%</span><span style="text-align:right">' + money(t.sgst) + '</span>') + '<span>Round off</span><span style="text-align:right">' + money(t.round) + '</span><span><b>Grand total</b></span><b style="text-align:right;font-size:16px">' + money(t.total) + '</b><span style="grid-column:1/-1;color:var(--t3);font-size:12.5px">' + E(t.words) + '</span>'; }
  window.twOsmsLine = function (i) { if (F.__sync) F.__sync(); if (i < 0) { if (F.lines.length < 5) F.lines.push({ desc: '', qty: '1 Trip', amt: '', hsn: '996602' }); } else { F.lines.splice(i, 1); if (!F.lines.length) F.lines.push({ desc: '', qty: '1 Trip', amt: '', hsn: '996602' }); } draw(); };
  /* pick trips of Fortuner / BURAQ II that are not invoiced yet */
  window.twOsmsTrips = function () {
    if (F.__sync) F.__sync();
    var T = tugs(), ids = T.map(function (v) { return v.id; }), used = {};
    list('osmsInvoices').forEach(function (x) { if (x.status !== 'cancelled' && x.id !== F.id) (x.lines || []).forEach(function (l) { if (l.trip) used[l.trip] = x.no; }); });
    var L = list('tripRegister').filter(function (t) { return t && ids.indexOf(t.vid) >= 0; }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }).slice(0, 300);
    var pn = F.party ? String(F.party.name).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 8) : '';
    var shipOf = function (t) { return t.sts ? (t.ship1 || '') + ' / ' + (t.ship2 || '') : (t.ship || ''); };
    var tugName = function (id) { var v = T.filter(function (x) { return x.id === id; })[0]; return v ? v.name : ''; };
    box('tw-ost', '🚤 Trips — ' + E(T.map(function (v) { return v.name; }).join(', ') || 'no Ocean Star tugs found'), (L.length ? '<div style="font-size:12.5px;color:var(--t3);margin-bottom:6px">Trips of this party’s agent are on top. Already invoiced trips are marked.</div><div style="max-height:420px;overflow:auto">' + L.sort(function (a, b) { var ma = String(a.agent || '').toUpperCase().replace(/[^A-Z]/g, '').indexOf(pn) === 0 ? 0 : 1, mb = String(b.agent || '').toUpperCase().replace(/[^A-Z]/g, '').indexOf(pn) === 0 ? 0 : 1; return ma - mb || String(b.date).localeCompare(String(a.date)); }).map(function (t) {
      var u = used[t.id] || (t.invNo && t.invId !== F.id ? t.invNo : '');
      return '<label style="display:flex;gap:8px;padding:7px 4px;border-bottom:1px solid var(--b1);font-size:13px;' + (u ? 'opacity:.55' : '') + '"><input type="checkbox" value="' + E(t.id) + '"' + (u ? ' disabled' : '') + '><span style="flex:1">' + ((t.memos || []).length ? '<span title="Tug memo attached">📎</span> ' : '<span style="color:#b45309;font-size:11px;font-weight:700">⚠ no memo</span> ') + '<b>' + E(fd(t.date)) + '</b> · ' + E(tugName(t.vid)) + ' · ' + E(t.purpose || t.type || '') + ' · ' + E(shipOf(t)) + (t.location ? ' · ' + E(t.location) : '') + (t.agent ? ' · <i>' + E(t.agent) + '</i>' : '') + (u ? ' — <b>invoiced ' + E(u) + '</b>' : '') + '</span></label>';
    }).join('') + '</div>' : '<div class="empty" style="padding:20px">No trips yet for ' + E(T.map(function (v) { return v.name; }).join(', ') || 'Fortuner / BURAQ II') + '. Add them in the Trip register (the Excel import there takes back-dated trips too).</div>'),
      '<button class="btn btn-primary" id="ost-add">Add ticked trips</button>', 820);
    $i('ost-add').onclick = function () {
      var pick = [].map.call(document.querySelectorAll('#tw-ost input:checked'), function (i) { return i.value; }); if (!pick.length) return uiAlert('Tick at least one trip.');
      addTrips(pick);
      $i('tw-ost').remove(); draw();
    };
  };
  window.twOsmsXl = function (id) {
    var x = list('osmsInvoices').filter(function (y) { return y.id === id; })[0]; if (!x) return;
    var buf = tplBuf(); if (!buf) return uiAlert('The invoice format is not set up yet.');
    need().then(function () { return O.fill(ExcelJS, buf, x); }).then(function (out) { saveBlob(out, 'GST ' + String(seqOf(x.no)).padStart(3, '0') + ' - ' + String(x.party && x.party.name || '').replace(/[^\w .&-]/g, '').slice(0, 40) + '.xlsx'); try { audit('⬇ Invoice Excel ' + x.no); } catch (e) {} })
      .catch(function (e) { uiAlert('Could not make the Excel: ' + (e.message || e)); });
  };
  window.twOsmsView = function (id) {
    var x = list('osmsInvoices').filter(function (y) { return y.id === id; })[0]; if (!x) return;
    box('tw-osv', '🧾 ' + E(x.no) + (x.status === 'cancelled' ? ' — cancelled' : ''), '<div style="font-size:13.5px;line-height:1.7"><b>' + E(x.party && x.party.name) + '</b>' + (x.party && x.party.gstin ? ' · GSTIN ' + E(x.party.gstin) : '') + '<br>' + E(fd(x.date)) + (x.vessel ? ' · ' + E(x.vessel) : '') + '</div>'
      + (x.lines || []).map(function (l, i) { return '<div style="display:flex;gap:10px;padding:6px 0;border-bottom:1px solid var(--b1);font-size:13px"><span style="flex:1">' + (i + 1) + '. ' + E(l.desc) + (l.qty ? ' <i>(' + E(l.qty) + ')</i>' : '') + '</span><b>' + (l.amt != null ? money(l.amt) : '') + '</b></div>'; }).join('')
      + '<div style="text-align:right;margin-top:8px">Amount ' + money(taxOf(x)) + ' · GST ' + money(gstOf(x)) + ' · <b>Total ' + money(totOf(x)) + '</b></div>'
      + ((x.flags || []).length ? '<div style="margin-top:10px;padding:8px 11px;border-radius:9px;background:#fef3c7;color:#78350f;font-size:12.5px">⚠️ ' + x.flags.map(E).join('<br>⚠️ ') + '</div>' : '')
      + (x.history ? '<div style="font-size:12px;color:var(--t3);margin-top:8px">From your sales book (made before TugWatch) — kept as it was.</div>' : ''),
      (x.history ? '' : '<button class="btn btn-outline" onclick="document.getElementById(\'tw-osv\').remove();twOsmsNew(\'' + E(x.id) + '\')">✏️ Edit</button>' + (x.status !== 'cancelled' ? '<button class="btn btn-outline" onclick="twOsmsCancel(\'' + E(x.id) + '\')">🚫 Cancel invoice</button>' : '') + '<button class="btn btn-primary" onclick="twOsmsXl(\'' + E(x.id) + '\')">⬇ Excel</button>'), 760);
  };
  /* cancelled invoices stay in the register (struck through) — numbers are never reused */
  window.twOsmsCancel = function (id) {
    var x = list('osmsInvoices').filter(function (y) { return y.id === id; })[0]; if (!x) return;
    var why = prompt('Cancel invoice ' + x.no + '? It stays in the register, struck through, and the number is not reused.\n\nReason:'); if (why === null) return;
    x.status = 'cancelled'; x.cancelled = { by: me(), at: Date.now(), why: why.trim() };
    list('tripRegister').forEach(function (t) { if (t && t.invId === x.id) { delete t.invNo; delete t.invId; } });
    save(['osmsInvoices', 'tripRegister'], '🚫 Invoice cancelled ' + x.no + (why ? ' — ' + why : '')); var o = $i('tw-osv'); if (o) o.remove(); twOsmsRender();
  };
  /* 9.99.80: tug memo → invoice */
  function shipOf2(t) { return t.sts ? (t.ship1 || '') + ' / ' + (t.ship2 || '') : (t.ship || ''); }
  function addTrips(pick) {
    var TR = list('tripRegister');
    F.lines = F.lines.filter(function (l) { return String(l.desc || '').trim() || +l.amt; });
    pick.forEach(function (id) {
      if (F.lines.length >= 5) return; var t = TR.filter(function (x) { return x && x.id === id; })[0]; if (!t) return;
      if (F.lines.some(function (l) { return l.trip === id; })) return;
      var d = O.dmy(t.date).replace(/\//g, '-'), where = t.location ? ' at ' + t.location : '';
      F.lines.push({ desc: 'Tug Utilized for ' + (t.purpose || t.type || 'Service') + (shipOf2(t) ? ' on ' + shipOf2(t) : '') + where + ' on ' + d, qty: '1 Trip', amt: '', hsn: '996602', trip: t.id });
      if (!F.vessel && shipOf2(t)) F.vessel = String(shipOf2(t)).toUpperCase();
    });
    if (!F.lines.length) F.lines.push({ desc: '', qty: '1 Trip', amt: '', hsn: '996602' });
    if (pick.length > 5) uiAlert('Your format has room for 5 lines — the first ones were added.');
  }
  function invoicedIds() { var u = {}; list('osmsInvoices').forEach(function (x) { if (x && x.status !== 'cancelled') (x.lines || []).forEach(function (l) { if (l.trip) u[l.trip] = x.no; }); }); return u; }
  window.twOsmsTugIds = function () { return tugs().map(function (v) { return v.id; }); };
  window.twOsmsTripInv = function (id) { var t = list('tripRegister').filter(function (x) { return x && x.id === id; })[0]; return invoicedIds()[id] || (t && t.invNo) || ''; };
  window.twOsmsWaiting = function () { var ids = twOsmsTugIds(), u = invoicedIds(); return list('tripRegister').filter(function (t) { return t && ids.indexOf(t.vid) >= 0 && (t.memos || []).length && !u[t.id] && !t.invNo; }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }); };
  function partyFor(t) { var a = String(t.agent || '').toUpperCase().replace(/[^A-Z]/g, ''); if (a.length < 3) return null; return parties().filter(function (p) { var n = String(p.name || '').toUpperCase().replace(/[^A-Z]/g, ''); return n && (n.indexOf(a.slice(0, 8)) === 0 || a.indexOf(n.slice(0, 8)) === 0); })[0] || null; }
  window.twOsmsFromTrips = function (ids) {
    if (!boss()) return uiAlert('Invoices are for the Master and admins only.');
    if (!S().template) return uiAlert('Open 🧾 Ocean Star invoices and load OSMS_SETUP.json first.');
    ids = [].concat(ids || []).filter(function (id) { return !twOsmsTripInv(id); });
    if (!ids.length) return uiAlert('That trip is already invoiced.');
    var t0 = list('tripRegister').filter(function (x) { return x && x.id === ids[0]; })[0];
    twOsmsNew(); if (!F) return; F.lines = []; var p = t0 && partyFor(t0);
    if (p) { F.partyId = p.id; F.party = JSON.parse(JSON.stringify(p)); }
    addTrips(ids); draw();
    if (!p && t0) setTimeout(function () { try { toast('Pick the party — no saved party matches agent "' + (t0.agent || '') + '"', 'var(--warn)'); } catch (e) {} }, 300);
  };
  window.twOsmsWaitHtml = function () {
    var W = twOsmsWaiting(); if (!W.length) return '';
    var vn = function (id) { var v = (DB.vessels || []).filter(function (x) { return x && x.id === id; })[0]; return v ? v.name : ''; };
    return '<div class="data-card" id="osms-wait" style="padding:12px 14px;margin-bottom:12px;border-left:4px solid #d97706"><div style="font-weight:800;margin-bottom:6px">🔔 ' + W.length + (W.length > 1 ? ' trips have a tug memo' : ' trip has a tug memo') + ' and no invoice yet</div>'
      + W.slice(0, 30).map(function (t) { return '<div style="display:flex;gap:8px;align-items:center;padding:5px 0;border-top:1px solid var(--b1);font-size:13px;flex-wrap:wrap"><span style="flex:1;min-width:220px"><b>' + E(fd(t.date)) + '</b> · ' + E(vn(t.vid)) + ' · ' + E(t.agent || '') + ' · ' + E(shipOf2(t)) + '</span><button class="btn btn-ghost btn-sm" onclick="twTripMemoView(\'' + t.id + '\')">📎 Memo</button><button class="btn btn-primary btn-sm" onclick="twOsmsFromTrips([\'' + t.id + '\'])">🧾 Make invoice</button></div>'; }).join('') + '</div>';
  };
})();
