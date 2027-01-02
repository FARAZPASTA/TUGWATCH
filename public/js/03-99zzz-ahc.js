/* ═══════════════════════════════════════════════════════════════════════
   TugWatch 9.99.89 — 🧾 AHC invoices (ADAM HAJI CHAYAN) · sales register · breakdowns
   Master + Admins only. Data: ahcInvoices, ahcParties, ahcSettings (admin-only part of the cloud).
   • One-time setup: AHC_SETUP.json (invoice format, 4 parties, the 29 invoices from the files / sales book).
   • New invoice: party → address / GSTIN / state / reference fill in; job + vessel + period;
     qty from the period (a full month = 1, part month = days ÷ days of the month) less ticked
     breakdown / off-hire time of that vessel in the period; rate remembered per party + job + vessel;
     CGST + SGST inside Gujarat, IGST 18 % outside; ⬇ Excel in the AHC format.
   • ⛔ Breakdowns: the off-hire log (Fleet ops) for the AHC vessels, month by month, with what each
     invoice deducted; record a past breakdown (from – to) here.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  var PG = 'ahc-invoices', HOME = '24';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function boss() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin')); }
  function me() { return (window.CU && (CU.username || CU.name)) || ''; }
  function uid() { return 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function r2(x) { return Math.round((+x || 0) * 100) / 100; }
  function r4(x) { return Math.round((+x || 0) * 1e4) / 1e4; }
  function money(n) { return '₹ ' + r2(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function td() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function dmy(iso, sep) { var m = String(iso || '').match(/^(\d{4})-(\d\d)-(\d\d)/); return m ? m[3] + (sep || '/') + m[2] + (sep || '/') + m[1] : ''; }
  function fd(iso) { var m = String(iso || '').match(/^(\d{4})-(\d\d)-(\d\d)/); if (!m) return String(iso || ''); return +m[3] + ' ' + 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[+m[2] - 1] + ' ' + m[1]; }
  function list(k) { if (!Array.isArray(DB[k])) DB[k] = DB[k] && typeof DB[k] === 'object' ? Object.keys(DB[k]).map(function (x) { return DB[k][x]; }).filter(Boolean) : []; return DB[k]; } /* convert, never wipe */
  function S() { DB.ahcSettings = DB.ahcSettings && typeof DB.ahcSettings === 'object' && !Array.isArray(DB.ahcSettings) ? DB.ahcSettings : {}; return DB.ahcSettings; }
  function save(cols, msg) { window.__twLastHuman = Date.now(); try { saveDB(); } catch (e) {} try { TWSync.syncNow(cols); } catch (e) {} if (msg) { try { audit(msg, 'var(--accent)'); } catch (e) {} } }
  function ok(m) { try { toast(m, 'var(--ok)'); } catch (e) {} }
  function words(n) { var w = window.TW_OSMS ? TW_OSMS.words(n) : String(Math.round(n)); return w.replace(/^Rupees\s+/i, '').replace(/\s+only\s*$/i, '').toUpperCase(); }
  function fyOf(iso) { var m = String(iso || '').match(/^(\d{4})-(\d\d)/); if (!m) return ''; var y = +m[1], s = +m[2] >= 4 ? y : y - 1; return String(s).slice(2) + '-' + String(s + 1).slice(2); }
  function seqOf(no) { var m = String(no || '').match(/AHC-(\d+)/i); return m ? +m[1] : 0; }
  function nextNo(date) { var f = fyOf(date || td()), mx = 0; list('ahcInvoices').forEach(function (x) { if (x && fyOf(x.date) === f) mx = Math.max(mx, seqOf(x.no)); }); return 'AHC-' + ('0' + (mx + 1)).slice(-2) + '-' + f; }
  function parties() { return list('ahcParties').filter(Boolean).sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); }); }
  function party(id) { return list('ahcParties').filter(function (p) { return p && p.id === id; })[0]; }
  function totals(amt, stateCode) { var t = r2(amt), inter = String(stateCode || HOME) !== HOME, c = inter ? 0 : r2(t * 0.09), s = inter ? 0 : r2(t * 0.09), i = inter ? r2(t * 0.18) : 0; return { taxable: t, cgst: c, sgst: s, igst: i, total: r2(t + c + s + i), inter: inter }; }
  function totOf(x) { return x.t ? x.t.total : 0; } function gstOf(x) { return x.t ? r2(x.t.cgst + x.t.sgst + x.t.igst) : 0; }
  function descOf(x) { return [x.job, x.vessel, periodText(x)].filter(Boolean).join(' '); }
  function periodText(x) { if (x.periodText && !x.from) return x.periodText; if (!x.from) return ''; var p = x.to && x.to !== x.from ? 'FOR THE PERIOD OF ' + dmy(x.from) + ' TO ' + dmy(x.to) : 'ON ' + dmy(x.from); if (x.bdDays > 0) p += ' (LESS ' + r2(x.bdDays) + ' DAY' + (x.bdDays === 1 ? '' : 'S') + ' BREAKDOWN)'; return p; }
  function need() { return window.ExcelJS ? Promise.resolve() : (window.twNeed ? twNeed('vendor/exceljs.min.js') : Promise.reject(new Error('ExcelJS'))); }
  function saveBlob(buf, name) { var blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 2000); }
  function tplBuf() { var b = S().template; if (!b) return null; var bin = atob(b), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; }

  /* ── vessels of AHC and the fleet's vessel record for a name ── */
  function vkey(s) { return String(s || '').toUpperCase().replace(/\bM\s*\.?\s*[TV]\b\.?/g, ' ').replace(/\bIII\b/g, '3').replace(/\bVIII\b/g, '8').replace(/\bII\b/g, '2').replace(/\bIV\b/g, '4').replace(/\bVII\b/g, '7').replace(/\bVI\b/g, '6').replace(/\bV\b/g, '5').replace(/[^A-Z0-9]+/g, ''); }
  function fleetVessel(name) { var k = vkey(name); if (!k) return null; return (DB.vessels || []).filter(function (v) { return v && vkey(v.name) === k; })[0] || null; }
  function ahcVessels() { var seen = {}, out = []; list('ahcInvoices').concat([]).forEach(function (x) { if (x && x.vessel) { var k = vkey(x.vessel); if (k && !seen[k]) { seen[k] = 1; out.push(x.vessel); } } }); return out; }

  /* ── breakdown / off-hire of a vessel inside a period ── */
  function ms(s) { if (!s) return NaN; return new Date(String(s).length === 10 ? s + 'T00:00' : s).getTime(); }
  function ohIn(vid, from, to) {
    if (!vid || !from) return []; var A = ms(from), B = ms((to || from)) + 864e5; /* to the end of the last day */
    return (Array.isArray(DB.offHire) ? DB.offHire : []).filter(function (r) { return r && r.vessel === vid; }).map(function (r) {
      var a = Math.max(ms(r.from), A), b = Math.min(r.to ? ms(r.to) : Date.now(), B); return b > a ? { r: r, hrs: (b - a) / 36e5 } : null;
    }).filter(Boolean).sort(function (x, y) { return String(x.r.from).localeCompare(String(y.r.from)); });
  }
  /* qty from the period: a whole month (1st – last, or 26th – 25th) = 1; otherwise days ÷ days of the start month */
  function daysIn(iso) { var d = new Date(iso + 'T00:00'); return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); }
  function dayCount(a, b) { return Math.round((ms(b) - ms(a)) / 864e5) + 1; }
  function fullCycle(a, b) { var A = new Date(a + 'T00:00'), Bd = new Date(b + 'T00:00'); if (A.getDate() === 1 && Bd.getDate() === daysIn(b) && A.getMonth() === Bd.getMonth()) return true; var n = new Date(A.getFullYear(), A.getMonth() + 1, A.getDate() - 1); return n.getFullYear() === Bd.getFullYear() && n.getMonth() === Bd.getMonth() && n.getDate() === Bd.getDate(); }
  function qtyFor(a, b, bdDays) { if (!a || !b || ms(b) < ms(a)) return 1; var n = dayCount(a, b), base = fullCycle(a, b) ? n : daysIn(a); var q = (n - (bdDays || 0)) / base; return r4(Math.max(0, fullCycle(a, b) && !bdDays ? 1 : q)); }
  window.twAhcQty = qtyFor;

  /* ── page ── */
  function addPage() {
    var t = setInterval(function () {
      var dash = $i('p-dashboard'), anchor = document.querySelector('.nav-item[data-page="osms-invoices"]') || document.querySelector('.nav-item[data-page="bank-statements"]') || document.querySelector('.nav-item[data-page="vessels"]');
      if (!dash || !anchor || !window.CU) return; clearInterval(t); if (!boss()) return;
      if (!$i('p-' + PG)) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-' + PG; dash.parentNode.appendChild(d); }
      if (!document.querySelector('.nav-item[data-page="' + PG + '"]')) { var n = document.createElement('div'); n.className = 'nav-item'; n.setAttribute('data-page', PG); n.textContent = '🧾 AHC invoices'; anchor.parentNode.insertBefore(n, anchor.nextSibling); }
      try { PAGE_HOOKS[PG] = 'twAhcRender'; PAGE_TITLES[PG] = 'AHC invoices & sales register'; } catch (e) {}
      try { if (typeof SYSTEM_SEARCH_PAGES !== 'undefined') SYSTEM_SEARCH_PAGES.push({ name: 'AHC invoices', keywords: 'ahc adam haji chayan invoice hire manning sales register breakdown', icon: '🧾', page: PG, sub: 'Invoices, sales register, breakdowns' }); } catch (e) {}
    }, 900);
  }
  addPage();
  try { var _sp = window.showPage; if (typeof _sp === 'function') window.showPage = showPage = function (pg) { if (pg === PG && !boss()) { try { uiAlert('AHC invoices are for the Master and admins only.'); } catch (e) {} return; } return _sp.apply(this, arguments); }; } catch (e) {}

  var V = { tab: 'inv', q: '', m: '' };
  window.twAhcTab = function (t) { V.tab = t; twAhcRender(); };
  window.twAhcRender = function () {
    var p = $i('p-' + PG); if (!p) return;
    if (!boss()) { p.innerHTML = '<div class="empty" style="padding:30px">🔒 For the Master and admins only.</div>'; return; }
    if (!S().template) { p.innerHTML = setupHtml(); return; }
    var c = S().company || {}, inv = list('ahcInvoices').filter(Boolean);
    var tabs = [['inv', '🧾 Invoices'], ['reg', '📒 Sales register'], ['wo', '📑 Work orders'], ['par', '🏢 Parties'], ['bd', '⛔ Breakdowns']];
    p.innerHTML = '<div class="page-hdr" style="flex-wrap:wrap;gap:8px"><div><div class="page-hdr-title">🧾 ' + E(c.name || 'ADAM HAJI CHAYAN') + '</div><div style="font-size:12px;color:var(--t3)">GSTIN ' + E(c.gstin || '') + ' · tax invoices in your own Excel format · sales register · breakdowns — Master and admins only 🔒</div></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-primary" onclick="twAhcNew()">➕ New invoice</button><button class="btn btn-outline" onclick="twAhcRegXl()">⬇ Sales register (Excel)</button></div></div>'
      + '<div style="display:flex;gap:6px;margin:4px 0 12px;flex-wrap:wrap">' + tabs.map(function (t) { return '<button class="btn ' + (V.tab === t[0] ? 'btn-primary' : 'btn-outline') + ' btn-sm" onclick="twAhcTab(\'' + t[0] + '\')">' + t[1] + '</button>'; }).join('') + '</div><div id="ahc-body"></div>';
    var b = $i('ahc-body');
    initOrders(); b.innerHTML = V.tab === 'wo' ? woHtml() : V.tab === 'par' ? partiesHtml() : V.tab === 'reg' ? regHtml(inv) : V.tab === 'bd' ? bdHtml() : invHtml(inv);
  };
  function sorted(inv) { return inv.slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)) || seqOf(b.no) - seqOf(a.no); }); }
  function invHtml(inv) {
    var L = sorted(inv).filter(function (x) { var q = V.q.toUpperCase(); return !q || (x.no + ' ' + descOf(x) + ' ' + ((party(x.partyId) || {}).name || '')).toUpperCase().indexOf(q) >= 0; });
    var flagged = inv.filter(function (x) { return (x.flags || []).length; }).length;
    return '<div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap"><input class="fi" style="flex:1;min-width:220px" placeholder="Search number, party, vessel…" value="' + E(V.q) + '" oninput="twAhcQ(this.value)">' + (flagged ? '<span style="align-self:center;font-size:12.5px;color:#b45309;font-weight:700">⚠ ' + flagged + ' to check</span>' : '') + '</div>'
      + '<div class="data-card" style="padding:0;overflow:auto"><table class="tbl" style="width:100%;font-size:13px"><thead><tr><th>No.</th><th>Date</th><th>Party</th><th>Description</th><th style="text-align:right">Taxable</th><th style="text-align:right">GST</th><th style="text-align:right">Total</th><th></th></tr></thead><tbody id="ahc-rows">'
      + L.map(function (x) { var p = party(x.partyId) || {}, c = x.status === 'cancelled'; return '<tr style="' + (c ? 'opacity:.5;text-decoration:line-through' : '') + '"><td style="white-space:nowrap"><b>' + E(x.no) + '</b>' + ((x.flags || []).length ? ' <span title="' + E(x.flags.join(' · ')) + '" style="color:#b45309">⚠</span>' : '') + '</td><td style="white-space:nowrap">' + E(fd(x.date)) + '</td><td>' + E(p.name || '') + '</td><td style="font-size:12px">' + E(descOf(x)) + '</td><td style="text-align:right">' + money(x.t.taxable) + '</td><td style="text-align:right">' + money(gstOf(x)) + (x.t.inter ? ' <small>IGST</small>' : '') + '</td><td style="text-align:right;font-weight:700">' + money(totOf(x)) + '</td>'
        + '<td style="white-space:nowrap"><button class="btn btn-ghost btn-sm" title="Download Excel" onclick="twAhcXl(\'' + x.id + '\')">⬇</button><button class="btn btn-ghost btn-sm" title="Open / edit" onclick="twAhcNew(\'' + x.id + '\')">✏️</button><button class="btn btn-ghost btn-sm" title="Copy for the next period" onclick="twAhcNext(\'' + x.id + '\')">⏭</button><button class="btn btn-ghost btn-sm" title="Send by courier" onclick="twAhcCourier(\'' + x.id + '\')">📮</button></td></tr>'; }).join('')
      + '</tbody></table></div>';
  }
  window.twAhcQ = function (v) { V.q = v; var b = $i('ahc-body'); if (b) { b.innerHTML = invHtml(list('ahcInvoices').filter(Boolean)); var i = b.querySelector('input'); if (i) { i.focus(); i.setSelectionRange(v.length, v.length); } } };

  /* ── sales register (columns as the sales book) ── */
  function regRows(inv) { return inv.filter(function (x) { return x.status !== 'cancelled'; }).slice().sort(function (a, b) { return seqOf(a.no) - seqOf(b.no); }); }
  function regHtml(inv) {
    var R = regRows(inv), T = R.reduce(function (s, x) { s[0] += x.t.taxable; s[1] += gstOf(x); s[2] += totOf(x); return s; }, [0, 0, 0]);
    return '<div class="data-card" style="padding:0;overflow:auto"><table class="tbl" style="width:100%;font-size:12.5px"><thead><tr><th>Sr</th><th>Billing details</th><th>Invoice no</th><th>Date</th><th>Description</th><th style="text-align:right">Amount</th><th style="text-align:right">GST</th><th style="text-align:right">Total</th></tr></thead><tbody>'
      + R.map(function (x, i) { return '<tr><td>' + (i + 1) + '</td><td>' + E((party(x.partyId) || {}).name || '') + '</td><td style="white-space:nowrap">' + E(x.no) + '</td><td style="white-space:nowrap">' + E(dmy(x.date)) + '</td><td>' + E(descOf(x)) + '</td><td style="text-align:right">' + money(x.t.taxable) + '</td><td style="text-align:right">' + money(gstOf(x)) + '</td><td style="text-align:right">' + money(totOf(x)) + '</td></tr>'; }).join('')
      + '<tr style="font-weight:800"><td colspan="5">Total (' + R.length + ' invoices)</td><td style="text-align:right">' + money(T[0]) + '</td><td style="text-align:right">' + money(T[1]) + '</td><td style="text-align:right">' + money(T[2]) + '</td></tr></tbody></table></div>';
  }
  window.twAhcRegXl = function () {
    need().then(function () {
      var wb = new ExcelJS.Workbook(), ws = wb.addWorksheet('Sales book'), R = regRows(list('ahcInvoices').filter(Boolean));
      ws.columns = [{ header: 'SR NO.', width: 7 }, { header: 'BILLING DETAILS', width: 38 }, { header: 'INVOICE NO', width: 16 }, { header: 'INVOICE DATE', width: 13 }, { header: 'INVOICE DESCRIPTION', width: 62 }, { header: 'INVOICE AMOUNT', width: 16 }, { header: 'GST AMOUNT', width: 14 }, { header: 'TOTAL INVOICE AMOUNT', width: 18 }];
      R.forEach(function (x, i) { var d = String(x.date).split('-'); ws.addRow([i + 1, (party(x.partyId) || {}).name || '', x.no, new Date(+d[0], +d[1] - 1, +d[2]), descOf(x), x.t.taxable, gstOf(x), totOf(x)]); });
      var tr = ws.addRow(['', 'TOTAL', '', '', '', { formula: 'SUM(F2:F' + (R.length + 1) + ')' }, { formula: 'SUM(G2:G' + (R.length + 1) + ')' }, { formula: 'SUM(H2:H' + (R.length + 1) + ')' }]); tr.font = { bold: true };
      ws.getRow(1).font = { bold: true }; ws.getRow(1).alignment = { vertical: 'middle', wrapText: true };
      ws.eachRow(function (r, n) { if (n > 1) { r.getCell(4).numFmt = 'dd-mm-yyyy'; [6, 7, 8].forEach(function (c) { r.getCell(c).numFmt = '#,##0.00'; }); r.getCell(5).alignment = { wrapText: true, vertical: 'top' }; } r.eachCell(function (c) { c.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } }; }); });
      ws.views = [{ state: 'frozen', ySplit: 1 }]; ws.pageSetup = { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: '1:1', margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 } };
      return wb.xlsx.writeBuffer();
    }).then(function (buf) { saveBlob(buf, 'AHC SALES BOOK ' + fyOf(td()) + '.xlsx'); }).catch(function (e) { uiAlert('Could not make the Excel: ' + e.message); });
  };

  /* ── setup (one time) ── */
  function setupHtml() {
    return '<div class="data-card" style="max-width:760px;padding:18px 20px"><div style="font-size:18px;font-weight:800;margin-bottom:6px">🧾 Set up AHC invoicing</div>'
      + '<div style="font-size:13.5px;color:var(--t2);line-height:1.55">Choose <b>AHC_SETUP.json</b> from the newest TugWatch_update folder in Downloads. It holds your AHC invoice format, the 4 parties and the 29 invoices from your files and sales book. It is read once and kept in the Master / Admin-only part of TugWatch.</div>'
      + '<input type="file" id="ahc-seed" accept=".json,application/json" class="fi" style="margin-top:12px" onchange="twAhcSeed(this)"></div>';
  }
  window.twAhcSeed = function (inp) {
    var f = inp.files && inp.files[0]; if (!f) return; var rd = new FileReader();
    rd.onload = function () {
      var J; try { J = JSON.parse(rd.result); } catch (e) { return uiAlert('That is not the AHC setup file.'); }
      if (!J || J.kind !== 'TugWatch AHC setup' || !J.template) return uiAlert('That is not the AHC setup file (AHC_SETUP.json).');
      var st = S(); st.company = J.company; st.template = J.template; st.setupAt = Date.now(); st.setupBy = me();
      var P = list('ahcParties'), have = {}; P.forEach(function (p) { if (p) have[p.id] = 1; }); var addP = J.parties.filter(function (p) { return !have[p.id]; }); addP.forEach(function (p) { P.push(p); });
      var I = list('ahcInvoices'), hn = {}; I.forEach(function (x) { if (x) hn[x.no] = 1; }); var addI = J.invoices.filter(function (x) { return !hn[x.no]; }); addI.forEach(function (x) { I.push(x); });
      save(['ahcSettings', 'ahcParties', 'ahcInvoices'], '🧾 AHC invoicing set up: ' + addP.length + ' parties, ' + addI.length + ' invoices');
      uiAlert('✅ Ready.\n\n' + addP.length + ' parties and ' + addI.length + ' invoices loaded. Next number: ' + nextNo(td()) + (J.missing && J.missing.length ? '\n\nNumber' + (J.missing.length > 1 ? 's ' : ' ') + J.missing.join(', ') + ' not found in the files or the sales book.' : ''));
      twAhcRender();
    };
    rd.readAsText(f);
  };

  /* ── parties ── */
  function partiesHtml() {
    return '<div style="margin-bottom:10px"><button class="btn btn-primary btn-sm" onclick="twAhcParty()">➕ Add party</button></div>'
      + parties().map(function (p) { return '<div class="data-card" style="padding:10px 14px;margin-bottom:8px;display:flex;gap:10px;align-items:flex-start"><div style="flex:1"><b>' + E(p.name) + '</b><div style="font-size:12.5px;color:var(--t2)">' + E(p.addr) + '</div><div style="font-size:12.5px">GSTIN <b>' + E(p.gstin || '—') + '</b> · ' + E(p.state || '') + ' (' + E(p.stateCode || '') + ')' + '</div>' + (p.attn || p.phone ? '<div style="font-size:12.5px">📮 Kind Attn.: <b>' + E(p.attn || '—') + '</b>' + (p.phone ? ' · ' + E(p.phone) : '') + (p.caddr ? ' · ' + E(p.caddr) : '') + '</div>' : '<div style="font-size:12px;color:var(--t3)">📮 No kind attention set for couriers — ✏️ to add</div>') + (p.note ? '<div style="font-size:12px;color:#b45309;margin-top:2px">' + E(p.note) + '</div>' : '') + '</div><button class="btn btn-ghost btn-sm" onclick="twAhcParty(\'' + p.id + '\')">✏️</button></div>'; }).join('');
  }
  var STATES = { '24': 'GUJARAT', '27': 'MAHARASHTRA', '07': 'DELHI', '29': 'KARNATAKA', '33': 'TAMIL NADU', '32': 'KERALA', '30': 'GOA', '08': 'RAJASTHAN', '09': 'UTTAR PRADESH', '19': 'WEST BENGAL', '21': 'ODISHA', '36': 'TELANGANA', '37': 'ANDHRA PRADESH', '23': 'MADHYA PRADESH' };
  window.twAhcParty = function (id, after) {
    var p = id ? party(id) : null, o = $i('tw-ahp'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'tw-ahp'; o.className = 'overlay on'; o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:9200;padding:12px';
    var f = function (k, l, v, ph) { return '<div class="fg"><label class="fl">' + l + '</label><input class="fi" id="ahp-' + k + '" value="' + E(v || '') + '" placeholder="' + (ph || '') + '"></div>'; };
    o.innerHTML = '<div class="modal" style="max-width:560px;width:100%;background:var(--s1,#fff);border-radius:16px;padding:18px"><div style="font-weight:800;font-size:16px;margin-bottom:8px">🏢 ' + (p ? 'Edit party' : 'New party') + '</div>'
      + f('n', 'Name *', p && p.name) + f('a', 'Address', p && p.addr) + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' + f('g', 'GSTIN', p && p.gstin, '24AAAAA0000A1Z5') + f('s', 'State', p && p.state) + f('t', 'Kind attention (for courier)', p && p.attn, 'person to hand it to') + f('ph', 'Phone', p && p.phone) + '</div>' + f('ca', 'Courier address (if not the billing address)', p && p.caddr)
      + '<div style="text-align:right;margin-top:10px"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-ahp\').remove()">Cancel</button> <button class="btn btn-primary" id="ahp-ok">Save</button></div></div>';
    document.body.appendChild(o);
    $i('ahp-g').oninput = function () { var g = this.value.toUpperCase().trim(), c = g.slice(0, 2); if (STATES[c] && !$i('ahp-s').value) $i('ahp-s').value = STATES[c]; };
    $i('ahp-ok').onclick = function () {
      var n = $i('ahp-n').value.trim().toUpperCase(); if (!n) return uiAlert('Enter the party name.');
      var g = $i('ahp-g').value.trim().toUpperCase(), d = { name: n, addr: $i('ahp-a').value.trim().toUpperCase(), gstin: g, state: ($i('ahp-s').value.trim() || STATES[g.slice(0, 2)] || '').toUpperCase(), stateCode: /^\d\d/.test(g) ? g.slice(0, 2) : ((p && p.stateCode) || HOME), attn: $i('ahp-t').value.trim(), phone: $i('ahp-ph').value.trim(), caddr: $i('ahp-ca').value.trim().toUpperCase() };
      d.note = g && g.length !== 15 ? '⚠ GSTIN has ' + g.length + ' characters (a GSTIN has 15).' : '';
      if (p) Object.assign(p, d, { editedBy: me(), editedAt: Date.now() }); else { d.id = uid(); d.by = me(); d.at = Date.now(); list('ahcParties').push(d); }
      save(['ahcParties'], '🏢 AHC party ' + (p ? 'edited' : 'added') + ': ' + n); o.remove();
      if (typeof after === 'function') return after(p || d);
      V.tab = 'par'; twAhcRender();
    };
  };

  /* ── invoice form ── */
  var F = null;
  var JOBS = ['HIRE CHARGES FOR', 'MANNING CHARGES', 'SERVICE FOR SURVEY BOAT', 'MOBILIZATION CHARGES', 'DE-MOBILIZATION', 'STANDBY CHARGES'];
  function jobsList() { var c = {}; list('ahcInvoices').forEach(function (x) { if (x && x.job) c[x.job] = (c[x.job] || 0) + 1; }); var L = Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }); JOBS.forEach(function (j) { if (L.indexOf(j) < 0) L.push(j); }); return L.slice(0, 9); }
  function hsnFor(job) { var c = S().company || {}; return /DE-?MOB/i.test(job || '') ? (c.hsnDemob || '996602') : (c.hsn || '998714'); }
  function lastFor(pid, job, vsl) { var L = sorted(list('ahcInvoices').filter(function (x) { return x && x.partyId === pid && x.status !== 'cancelled'; })); return L.filter(function (x) { return (!job || x.job === job) && (!vsl || vkey(x.vessel) === vkey(vsl)); })[0] || L.filter(function (x) { return !job || x.job === job; })[0] || L[0] || null; }
  window.twAhcNew = function (id, base) {
    var x = id ? list('ahcInvoices').filter(function (y) { return y && y.id === id; })[0] : null;
    F = x ? JSON.parse(JSON.stringify(x)) : Object.assign({ id: uid(), date: td(), no: nextNo(td()), partyId: '', job: '', vessel: '', from: '', to: '', qty: 1, rate: '', hsn: hsnFor(''), ref: '', refDate: '', bd: {}, bdExtra: 0, status: 'issued' }, base || {});
    F.bd = F.bd || {}; F.isNew = !x; draw();
  };
  window.twAhcNext = function (id) { /* same party / job / vessel / rate, the period after it */
    var x = list('ahcInvoices').filter(function (y) { return y && y.id === id; })[0]; if (!x) return;
    var nf = '', nt = ''; if (x.to) { var a = new Date(x.to + 'T00:00'); a.setDate(a.getDate() + 1); nf = a.toISOString().slice(0, 10); var len = x.from ? fullCycle(x.from, x.to) : false; var b = new Date(a); if (len) { b.setMonth(b.getMonth() + 1); b.setDate(b.getDate() - 1); } else b.setMonth(b.getMonth() + 1, 0); nt = b.toISOString().slice(0, 10); }
    twAhcNew(null, { partyId: x.partyId, job: x.job, vessel: x.vessel, rate: x.rate, hsn: x.hsn, ref: x.ref, refDate: x.refDate, from: nf, to: nt });
  };
  function bdRows() { var v = fleetVessel(F.vessel); return v ? ohIn(v.id, F.from, F.to) : []; }
  function bdDays() { var h = 0; bdRows().forEach(function (o) { if (F.bd[o.r.id] !== false && (F.bd[o.r.id] === true || o.r.reason === 'Breakdown')) h += o.hrs; }); return r2(h / 24 + (+F.bdExtra || 0)); }
  function calc() { F.bdDays = /HIRE|MANNING|SURVEY|STANDBY/i.test(F.job || '') ? bdDays() : 0; if (!F.qtyManual) F.qty = F.from && F.to ? qtyFor(F.from, F.to, F.bdDays) : (F.qty || 1); var p = party(F.partyId) || {}; F.amt = r2((+F.qty || 0) * (+F.rate || 0)); F.t = totals(F.amt, p.stateCode); F.t.words = words(F.t.total); }
  var drawing = false;
  function draw() { if (drawing) return; drawing = true; try { draw0(); } finally { drawing = false; } }
  function draw0() {
    calc(); var o = $i('tw-ahn'); if (o) { try { if (document.activeElement && o.contains(document.activeElement)) document.activeElement.blur(); } catch (e) {} try { o.remove(); } catch (e) {} }
    o = document.createElement('div'); o.id = 'tw-ahn'; o.className = 'overlay on'; o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:flex-start;justify-content:center;z-index:9000;padding:16px 10px;overflow:auto';
    var p = party(F.partyId), rows = bdRows(), vs = ahcVessels(), fv = fleetVessel(F.vessel);
    var g = function (l, inner, span) { return '<div class="fg"' + (span ? ' style="grid-column:1/-1"' : '') + '><label class="fl">' + l + '</label>' + inner + '</div>'; };
    o.innerHTML = '<div class="modal" style="max-width:880px;width:100%;background:var(--s1,#fff);border-radius:16px;padding:18px 20px"><div style="font-weight:800;font-size:17px;margin-bottom:10px">🧾 ' + (F.isNew ? 'New AHC invoice ' : 'AHC invoice ') + E(F.no) + '</div>'
      + '<div style="display:grid;grid-template-columns:2fr 1fr 1fr;gap:10px">'
      + g('Party *', '<select class="fi" id="ah-p"><option value="">— choose —</option>' + parties().map(function (q) { return '<option value="' + q.id + '"' + (q.id === F.partyId ? ' selected' : '') + '>' + E(q.name) + '</option>'; }).join('') + '<option value="__new">➕ New party…</option></select>')
      + g('Date *', '<input class="fi" type="date" id="ah-d" value="' + E(F.date) + '">') + g('Invoice no.', '<input class="fi" id="ah-no" value="' + E(F.no) + '">') + '</div>'
      + (p ? '<div style="font-size:12.5px;color:var(--t3);margin:-2px 0 8px">' + E(p.addr) + ' · GSTIN ' + E(p.gstin || '—') + ' · ' + E(p.state || '') + (p.stateCode !== HOME ? ' · <b style="color:var(--accent)">IGST 18%</b>' : ' · CGST + SGST') + (p.note ? ' · <span style="color:#b45309">' + E(p.note) + '</span>' : '') + '</div>' : '')
      + woPick(p) + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' + g('Work order no. (reference)', '<input class="fi" id="ah-r" value="' + E(F.ref) + '">') + g('Work order date', '<input class="fi" type="date" id="ah-rd" value="' + E(F.refDate) + '">') + '</div>'
      + g('Job *', '<input class="fi" id="ah-j" value="' + E(F.job) + '" placeholder="HIRE CHARGES FOR" style="text-transform:uppercase"><div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:5px">' + jobsList().map(function (j) { return '<button type="button" class="btn btn-sm ' + (j === F.job ? 'btn-primary' : 'btn-outline') + '" data-job="' + E(j) + '" style="border-radius:999px;font-size:12px;padding:3px 10px">' + E(j) + '</button>'; }).join('') + '</div>', true)
      + '<div style="display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:10px">'
      + g('Vessel *', '<input class="fi" id="ah-v" list="ah-vl" value="' + E(F.vessel) + '" placeholder="M.T RAZVI-III" style="text-transform:uppercase"><datalist id="ah-vl">' + vs.map(function (v) { return '<option value="' + E(v) + '">'; }).join('') + '</datalist>' + (F.vessel && !fv && !/KCS/i.test(F.vessel) ? '<div style="font-size:11.5px;color:var(--t3)">not a TugWatch vessel — no breakdowns to look up</div>' : ''))
      + g('Period from', '<input class="fi" type="date" id="ah-f" value="' + E(F.from) + '">') + g('Period to', '<input class="fi" type="date" id="ah-t" value="' + E(F.to) + '">') + '</div>'
      /* breakdown section */
      + (/HIRE|MANNING|SURVEY|STANDBY/i.test(F.job || '') && F.from ? '<div class="data-card" style="padding:10px 12px;margin:6px 0 10px;border-left:4px solid ' + (F.bdDays > 0 ? '#dc2626' : 'var(--b2)') + '"><div style="font-weight:800;margin-bottom:4px">⛔ Breakdown / off hire in this period' + (fv ? ' — ' + E(fv.name) : '') + '</div>'
        + (rows.length ? rows.map(function (q) { var on = F.bd[q.r.id] === true || (F.bd[q.r.id] !== false && q.r.reason === 'Breakdown'); return '<label style="display:flex;gap:8px;align-items:center;font-size:13px;padding:3px 0"><input type="checkbox" data-bd="' + q.r.id + '"' + (on ? ' checked' : '') + '><span style="flex:1"><b>' + E(q.r.reason) + '</b> · ' + E(String(q.r.from).replace('T', ' ')) + ' → ' + E(q.r.to ? String(q.r.to).replace('T', ' ') : 'still off hire') + (q.r.what ? ' · ' + E(q.r.what) : '') + '</span><b>' + r2(q.hrs / 24) + ' d</b> <small style="color:var(--t3)">(' + Math.round(q.hrs * 10) / 10 + ' h)</small></label>'; }).join('') : '<div style="font-size:12.5px;color:var(--t3)">' + (fv ? 'No off hire recorded for this vessel in the period.' : 'Pick a TugWatch vessel to see its breakdowns.') + '</div>')
        + '<div style="display:flex;gap:8px;align-items:center;margin-top:6px;flex-wrap:wrap;font-size:13px"><span>Other days to deduct</span><input class="fi" id="ah-bx" inputmode="decimal" style="width:90px;padding:4px 8px" value="' + E(F.bdExtra || '') + '" placeholder="0">' + (fv ? '<button type="button" class="btn btn-outline btn-sm" onclick="twAhcBdForm(\'' + fv.id + '\', true)">➕ Record a breakdown</button>' : '') + '<span style="margin-left:auto">Deducted: <b>' + r2(F.bdDays) + ' day' + (F.bdDays === 1 ? '' : 's') + '</b></span></div></div>' : '')
      + '<div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:10px">' + g('Qty' + (F.from && F.to ? ' <small style="color:var(--t3)">(' + dayCount(F.from, F.to) + ' days' + (fullCycle(F.from, F.to) ? ', full month' : ' of ' + daysIn(F.from)) + ')</small>' : ''), '<input class="fi" id="ah-q" inputmode="decimal" value="' + E(F.qty) + '">')
      + g('Rate ₹ *', '<input class="fi" id="ah-rt" inputmode="decimal" value="' + E(F.rate) + '" style="font-weight:700">') + g('Amount ₹', '<input class="fi" id="ah-amt" value="' + E(F.amt) + '" readonly style="background:var(--s2)">') + g('HSN / SAC', '<input class="fi" id="ah-h" value="' + E(F.hsn) + '">') + '</div>'
      + '<div style="font-size:12.5px;color:var(--t3);margin:-2px 0 8px">On the invoice: <b>' + E(F.job || '…') + '</b> · <b>' + E(F.vessel || '…') + '</b> · ' + E(periodText(F)) + '</div>'
      + '<div class="data-card" style="padding:10px 14px;display:grid;grid-template-columns:1fr auto;gap:4px 14px;font-size:14px" id="ah-tot">' + totHtml() + '</div>'
      + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px;flex-wrap:wrap">' + (!F.isNew ? '<button class="btn btn-ghost" style="margin-right:auto;color:#dc2626" onclick="twAhcCancel(\'' + F.id + '\')">' + (F.status === 'cancelled' ? '↩ Restore' : '✖ Cancel invoice') + '</button>' : '') + '<button class="btn btn-ghost" onclick="document.getElementById(\'tw-ahn\').remove()">Close</button><button class="btn btn-primary" id="ah-save">💾 Save & ⬇ Excel</button></div></div>';
    document.body.appendChild(o);
    var rd = function () { sync(); draw(); };
    $i('ah-p').onchange = function () {
      if (this.value === '__new') { this.value = F.partyId || ''; sync(); twAhcParty(null, function (d) { F.partyId = d.id; F.ref = d.ref || ''; F.refDate = d.refDate || ''; draw(); }); return; }
      sync(); var q = party(F.partyId), l = lastFor(F.partyId); if (q) { F.ref = F.ref || q.ref || ''; F.refDate = F.refDate || q.refDate || ''; if (l && !F.job) { F.job = l.job; F.vessel = F.vessel || l.vessel; F.rate = F.rate || l.rate; F.hsn = l.hsn || hsnFor(l.job); F.ref = l.ref || F.ref; F.refDate = l.refDate || F.refDate; } } draw();
    };
    if ($i('ah-wo')) $i('ah-wo').onchange = function () { sync(); var w = order(this.value); F.woId = this.value; if (w) { F.ref = w.no; F.refDate = w.date || ''; F.vessel = w.vessel || F.vessel; F.job = w.job || F.job; F.rate = w.rate || F.rate; F.hsn = hsnFor(F.job); } draw(); };
    [].forEach.call(o.querySelectorAll('[data-job]'), function (b) { b.onclick = function () { sync(); F.job = b.getAttribute('data-job'); F.hsn = hsnFor(F.job); var l = lastFor(F.partyId, F.job, F.vessel); if (l && !F.rate) F.rate = l.rate; draw(); }; });
    [].forEach.call(o.querySelectorAll('[data-bd]'), function (c) { c.onchange = function () { sync(); F.bd[c.getAttribute('data-bd')] = c.checked; F.qtyManual = false; draw(); }; });
    ['ah-d', 'ah-f', 'ah-t', 'ah-v', 'ah-j'].forEach(function (k) { $i(k).onchange = function () { if (k !== 'ah-j' && k !== 'ah-v') F.qtyManual = false; if (k === 'ah-d' && F.isNew) { F.date = $i('ah-d').value; $i('ah-no').value = nextNo(F.date); } if (k === 'ah-j') F.hsn = hsnFor($i('ah-j').value); if (k === 'ah-v' || k === 'ah-j') { var vv = $i('ah-v').value, l = lastFor(F.partyId, $i('ah-j').value.toUpperCase(), vv);
        /* the same vessel billed before to this party: its work order, reference date and rate come with it */
        if (l && vkey(l.vessel) === vkey(vv)) { $i('ah-rt').value = l.rate; $i('ah-r').value = l.ref || ''; $i('ah-rd').value = l.refDate || ''; }
        else if (l && !$i('ah-rt').value) $i('ah-rt').value = l.rate; } rd(); }; });
    if ($i('ah-bx')) $i('ah-bx').onchange = function () { F.qtyManual = false; rd(); };
    $i('ah-q').oninput = function () { F.qtyManual = true; sync(); calc(); upd(); };
    $i('ah-rt').oninput = function () { sync(); calc(); upd(); };
    $i('ah-save').onclick = saveInv;
  }
  function upd() { var a = $i('ah-amt'); if (a) a.value = F.amt; var t = $i('ah-tot'); if (t) t.innerHTML = totHtml(); }
  function totHtml() { var t = F.t; return '<span>Total amount before tax</span><b style="text-align:right">' + money(t.taxable) + '</b>' + (t.inter ? '<span>Add: IGST 18%</span><span style="text-align:right">' + money(t.igst) + '</span>' : '<span>Add: CGST 9%</span><span style="text-align:right">' + money(t.cgst) + '</span><span>Add: SGST 9%</span><span style="text-align:right">' + money(t.sgst) + '</span>') + '<span style="font-weight:800">Total amount after tax</span><b style="text-align:right;font-size:16px">' + money(t.total) + '</b><span style="grid-column:1/-1;font-size:12px;color:var(--t3)">' + E(t.words) + ' ONLY</span>'; }
  function sync() {
    if (!$i('tw-ahn')) return; var v = function (id) { var e = $i(id); return e ? e.value : ''; };
    F.partyId = v('ah-p') === '__new' ? F.partyId : v('ah-p'); F.date = v('ah-d'); F.no = v('ah-no').trim(); F.ref = v('ah-r').trim(); F.refDate = v('ah-rd');
    F.job = v('ah-j').trim().toUpperCase(); F.vessel = v('ah-v').trim().toUpperCase(); F.from = v('ah-f'); F.to = v('ah-t'); F.qty = +v('ah-q') || 0; F.rate = +String(v('ah-rt')).replace(/[^\d.]/g, '') || ''; F.hsn = v('ah-h').trim(); F.bdExtra = +v('ah-bx') || 0;
  }
  function saveInv() {
    sync(); calc(); var p = party(F.partyId);
    if (!p) return uiAlert('Choose the party.'); if (!F.job) return uiAlert('Enter the job.'); if (!F.vessel) return uiAlert('Enter the vessel.'); if (!(+F.rate > 0)) return uiAlert('Enter the rate.'); if (!F.no) return uiAlert('Invoice number is needed.');
    if (F.from && F.to && ms(F.to) < ms(F.from)) return uiAlert('The period ends before it starts.');
    var dup = list('ahcInvoices').filter(function (y) { return y && y.no === F.no && y.id !== F.id && y.status !== 'cancelled'; })[0];
    if (dup && !confirm('Number ' + F.no + ' is already used (' + ((party(dup.partyId) || {}).name || '') + ', ' + fd(dup.date) + '). Save anyway?')) return;
    var wo = order(F.woId) || orderByNo(F.partyId, F.ref); if (wo) F.woId = wo.id;
    if (wo && wo.status === 'closed' && !confirm('Work order ' + wo.no + ' is closed. Bill it anyway?')) return;
    if (wo && +wo.qty > 0) { var used = woUsed(wo, F.id); if (used + (+F.qty || 0) > +wo.qty + 1e-6 && !confirm('⚠ Work order ' + wo.no + ': ordered ' + wo.qty + ', already billed ' + r4(used) + ', this invoice ' + F.qty + ' → ' + r4(used + (+F.qty || 0)) + '.\n\nThat is more than ordered. Save anyway?')) return; }
    var same = list('ahcInvoices').filter(function (y) { return y && y.id !== F.id && y.status !== 'cancelled' && y.partyId === F.partyId && vkey(y.vessel) === vkey(F.vessel) && y.job === F.job && y.from && F.from && y.from <= (F.to || F.from) && (y.to || y.from) >= F.from; })[0];
    if (same && !confirm('⚠ ' + same.no + ' already bills ' + F.vessel + ' for ' + periodText(same).toLowerCase() + '.\n\nSave this one anyway?')) return;
    var I = list('ahcInvoices'), ix = I.findIndex(function (y) { return y && y.id === F.id; }), rec = JSON.parse(JSON.stringify(F)); delete rec.isNew; rec.periodText = ''; rec.periodText = periodText(rec);
    rec.bdUsed = bdRows().filter(function (q) { return F.bd[q.r.id] === true || (F.bd[q.r.id] !== false && q.r.reason === 'Breakdown'); }).map(function (q) { return { id: q.r.id, days: r2(q.hrs / 24) }; });
    rec.editedBy = me(); rec.editedAt = Date.now(); rec.history = false; if (ix < 0) { rec.by = me(); rec.at = Date.now(); I.push(rec); } else { rec.flags = []; I[ix] = rec; }
    save(['ahcInvoices'], (ix < 0 ? '🧾 AHC invoice ' : '✏️ AHC invoice edited ') + rec.no + ' — ' + p.name + ' — ' + money(rec.t.total));
    $i('tw-ahn').remove(); twAhcRender(); twAhcXl(rec.id);
  }
  window.twAhcCancel = function (id) { var x = list('ahcInvoices').filter(function (y) { return y && y.id === id; })[0]; if (!x) return; var c = x.status === 'cancelled'; if (!confirm(c ? 'Restore ' + x.no + '?' : 'Cancel ' + x.no + '? It stays in the list, struck through, and the number is not used again.')) return; x.status = c ? 'issued' : 'cancelled'; save(['ahcInvoices'], (c ? '↩ AHC invoice restored ' : '✖ AHC invoice cancelled ') + x.no); var o = $i('tw-ahn'); if (o) o.remove(); twAhcRender(); };

  /* ── Excel in the AHC format ── */
  window.twAhcXl = function (id) {
    var x = list('ahcInvoices').filter(function (y) { return y && y.id === id; })[0], p = x && party(x.partyId), c = S().company || {}; if (!x || !p) return;
    var buf = tplBuf(); if (!buf) return uiAlert('Load AHC_SETUP.json first.');
    need().then(function () { var wb = new ExcelJS.Workbook(); return wb.xlsx.load(buf).then(function () { return wb; }); }).then(function (wb) {
      var ws = wb.worksheets[0], set = function (k, v) { ws.getCell(k).value = v; };
      var t = x.t || totals(x.rate * x.qty, p.stateCode), inter = t.inter;
      set('A5', '                          GSTIN :  ' + (c.gstin || '24AEYPC9491H1ZW'));
      set('A9', 'Invoice No: ' + x.no); set('A10', 'Invoice date: ' + dmy(x.date, '-'));
      set('A14', 'Name: ' + p.name); set('A15', 'Address: ' + (p.addr || ''));
      set('I14', x.ref ? 'REFERENCE NO: ' + x.ref : null); set('I15', x.refDate ? 'REFERENCE DATE: ' + dmy(x.refDate) : null);
      set('A17', 'GST NO: ' + (p.gstin || '')); set('A18', 'State: ' + (p.state || '')); set('G18', 'Code'); set('H18', +(p.stateCode || HOME));
      set('A21', 1); set('B21', x.job); set('G21', +x.hsn || x.hsn); set('I21', +x.qty); set('K21', +x.rate); set('N21', r2(t.taxable));
      set('B25', x.vessel); set('B27', periodText(x));
      set('N30', r2(t.taxable));
      if (inter) { set('I31', null); set('N31', null); set('I32', 'Add: IGST 18%'); set('N32', r2(t.igst)); }
      else { set('I31', 'Add: CGST 9%'); set('N31', r2(t.cgst)); set('I32', 'Add: SGST 9%'); set('N32', r2(t.sgst)); }
      set('N34', r2(t.total)); set('A31', words(t.total) + ' ONLY');
      set('A34', 'Bank Details: ' + (c.bank || 'HDFC BANK - GANDHIDHAM BRANCH')); set('A35', 'Bank A/C: ' + (c.account || '')); set('A36', 'Bank IFSC: ' + (c.ifsc || ''));
      return wb.xlsx.writeBuffer();
    }).then(fixPrintArea).then(function (b) { saveBlob(b, x.no + ' - ' + String(p.name).replace(/[^A-Z0-9 ]+/gi, '').trim().split(' ').slice(0, 3).join(' ') + ' - ' + String(x.vessel).replace(/[^A-Z0-9 -]+/gi, '').trim() + '.xlsx'); })
      .catch(function (e) { uiAlert('Could not make the Excel: ' + e.message); });
  };

  /* ── 📑 Work orders: number, date, party, vessel, job, rate, quantity ordered; billed and balance from the invoices ── */
  function orders() { var st = S(); if (!Array.isArray(st.orders)) st.orders = []; return st.orders; }
  function order(id) { return id ? orders().filter(function (w) { return w && w.id === id; })[0] : null; }
  function wkey(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]+/g, ''); }
  function orderByNo(pid, no) { if (!no) return null; return orders().filter(function (w) { return w && w.partyId === pid && wkey(w.no) === wkey(no); })[0] || null; }
  function woInv(w, skipId) { return list('ahcInvoices').filter(function (x) { return x && x.id !== skipId && x.status !== 'cancelled' && x.partyId === w.partyId && (x.woId === w.id || (!x.woId && wkey(x.ref) === wkey(w.no))); }); }
  function woUsed(w, skipId) { return r4(woInv(w, skipId).reduce(function (s, x) { return s + (+x.qty || 0); }, 0)); }
  /* first time: make the work orders from the references already on the invoices. RAZVI-VIII orders are ended. */
  function initOrders() {
    var st = S(); if (st.ordersInit) return; var O = orders(), by = {};
    list('ahcInvoices').forEach(function (x) { if (!x || !x.ref) return; var k = x.partyId + '|' + wkey(x.ref); (by[k] = by[k] || []).push(x); });
    Object.keys(by).forEach(function (k) {
      var L = by[k].sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); }), l = L[L.length - 1];
      if (orderByNo(l.partyId, l.ref)) return;
      var vs = {}; L.forEach(function (x) { vs[x.vessel] = 1; });
      O.push({ id: uid(), partyId: l.partyId, no: l.ref, date: L.map(function (x) { return x.refDate; }).filter(Boolean)[0] || '', vessel: l.vessel, job: l.job, rate: l.rate, qty: '', unit: 'month', status: /VIII|\b8\b/.test(vkey(l.vessel)) || /RAZVI8/.test(vkey(l.vessel)) ? 'closed' : 'open', note: Object.keys(vs).length > 1 ? 'used for ' + Object.keys(vs).join(', ') : '', auto: true, at: Date.now(), by: me() });
    });
    st.ordersInit = Date.now(); save(['ahcSettings'], '📑 AHC work orders made from the invoice references (' + O.length + ')');
  }
  function woHtml() {
    var O = orders().slice().sort(function (a, b) { return (a.status === 'closed') - (b.status === 'closed') || String(b.date || '').localeCompare(String(a.date || '')); });
    return '<div style="display:flex;gap:8px;align-items:center;margin-bottom:10px;flex-wrap:wrap"><button class="btn btn-primary btn-sm" onclick="twAhcWo()">➕ Add work order</button><span style="font-size:12.5px;color:var(--t3)">Ordered quantity in months (or trips / lumpsum). Billed is added up from the invoices that carry the work order number.</span></div>'
      + (O.length ? '<div class="data-card" style="padding:0;overflow:auto"><table class="tbl" style="width:100%;font-size:13px"><thead><tr><th>Work order</th><th>Party</th><th>Vessel · job</th><th style="text-align:right">Rate</th><th style="text-align:right">Ordered</th><th style="text-align:right">Billed</th><th style="text-align:right">Balance</th><th>Status</th><th></th></tr></thead><tbody>'
        + O.map(function (w) { var u = woUsed(w), q = +w.qty || 0, bal = q ? r4(q - u) : null, n = woInv(w).length; return '<tr style="' + (w.status === 'closed' ? 'opacity:.6' : '') + '"><td><b>' + E(w.no) + '</b>' + (w.date ? '<div style="font-size:11.5px;color:var(--t3)">' + E(fd(w.date)) + '</div>' : '') + '</td><td>' + E((party(w.partyId) || {}).name || '') + '</td><td>' + E(w.vessel || '') + '<div style="font-size:11.5px;color:var(--t3)">' + E(w.job || '') + (w.note ? ' · ' + E(w.note) : '') + '</div></td><td style="text-align:right">' + (w.rate ? money(w.rate) : '') + '</td>'
          + '<td style="text-align:right">' + (q ? q + ' ' + E(w.unit || '') : '<span style="color:#b45309" title="Enter the quantity on the order">⚠ not set</span>') + '</td><td style="text-align:right">' + u + ' <small style="color:var(--t3)">(' + n + ' inv.)</small></td><td style="text-align:right;font-weight:700;' + (bal != null && bal < 0 ? 'color:#dc2626' : bal != null && bal <= 1 ? 'color:#b45309' : '') + '">' + (bal == null ? '—' : bal) + '</td>'
          + '<td>' + (w.status === 'closed' ? '<span class="chip">Closed' + (w.closedOn ? ' ' + E(fd(w.closedOn)) : '') + '</span>' : '<span class="chip chip-ok">Open</span>') + '</td><td><button class="btn btn-ghost btn-sm" onclick="twAhcWo(\'' + w.id + '\')">✏️</button></td></tr>'; }).join('') + '</tbody></table></div>'
        : '<div class="empty" style="padding:20px">No work orders yet.</div>');
  }
  window.twAhcWo = function (id) {
    var w = order(id), o = $i('tw-ahw'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'tw-ahw'; o.className = 'overlay on'; o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:9200;padding:12px';
    var f = function (k, l, v, ty) { return '<div class="fg"><label class="fl">' + l + '</label><input class="fi" id="ahw-' + k + '"' + (ty ? ' type="' + ty + '"' : '') + ' value="' + E(v == null ? '' : v) + '"></div>'; };
    o.innerHTML = '<div class="modal" style="max-width:600px;width:100%;background:var(--s1,#fff);border-radius:16px;padding:18px"><div style="font-weight:800;font-size:16px;margin-bottom:8px">📑 ' + (w ? 'Work order ' + E(w.no) : 'New work order') + '</div>'
      + '<div class="fg"><label class="fl">Party *</label><select class="fi" id="ahw-p">' + parties().map(function (q) { return '<option value="' + q.id + '"' + (w && q.id === w.partyId ? ' selected' : '') + '>' + E(q.name) + '</option>'; }).join('') + '</select></div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' + f('n', 'Work order no. *', w && w.no) + f('d', 'Work order date', w && w.date, 'date') + f('v', 'Vessel', w && w.vessel) + f('j', 'Job', w && w.job) + f('r', 'Rate ₹', w && w.rate) + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">' + f('q', 'Quantity ordered', w && w.qty) + '<div class="fg"><label class="fl">Unit</label><select class="fi" id="ahw-u">' + ['month', 'trip', 'day', 'lumpsum'].map(function (u) { return '<option' + (w && w.unit === u ? ' selected' : '') + '>' + u + '</option>'; }).join('') + '</select></div></div>'
      + '<div class="fg"><label class="fl">Status</label><select class="fi" id="ahw-s"><option value="open"' + (!w || w.status !== 'closed' ? ' selected' : '') + '>Open</option><option value="closed"' + (w && w.status === 'closed' ? ' selected' : '') + '>Closed / ended</option></select></div>' + f('c', 'Ended on', w && w.closedOn, 'date') + '</div>'
      + f('x', 'Note', w && w.note)
      + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:10px">' + (w ? '<button class="btn btn-ghost" style="margin-right:auto;color:#dc2626" id="ahw-del">🗑 Delete</button>' : '') + '<button class="btn btn-ghost" onclick="document.getElementById(\'tw-ahw\').remove()">Cancel</button><button class="btn btn-primary" id="ahw-ok">Save</button></div></div>';
    document.body.appendChild(o);
    var v = function (k) { return ($i('ahw-' + k).value || '').trim(); };
    $i('ahw-ok').onclick = function () {
      if (!v('n')) return uiAlert('Enter the work order number.');
      var d = { partyId: v('p'), no: v('n').toUpperCase(), date: v('d'), vessel: v('v').toUpperCase(), job: v('j').toUpperCase(), rate: +v('r').replace(/[^\d.]/g, '') || '', qty: +v('q') || '', unit: v('u'), status: v('s'), closedOn: v('s') === 'closed' ? (v('c') || td()) : '', note: v('x') };
      var dupW = orders().filter(function (x) { return x && x !== w && x.partyId === d.partyId && wkey(x.no) === wkey(d.no); })[0]; if (dupW) return uiAlert('Work order ' + d.no + ' is already there for this party.');
      if (w) Object.assign(w, d, { editedBy: me(), editedAt: Date.now() }); else orders().push(Object.assign({ id: uid(), by: me(), at: Date.now() }, d));
      save(['ahcSettings'], '📑 AHC work order ' + (w ? 'edited' : 'added') + ': ' + d.no + (d.status === 'closed' ? ' (closed)' : '')); o.remove(); V.tab = 'wo'; twAhcRender();
    };
    if ($i('ahw-del')) $i('ahw-del').onclick = function () { var n = woInv(w).length; if (!confirm('Delete work order ' + w.no + '?' + (n ? '\n\n' + n + ' invoice(s) carry this number — they are not changed.' : ''))) return; var O = orders(), i = O.indexOf(w); if (i >= 0) O.splice(i, 1); save(['ahcSettings'], '🗑 AHC work order deleted: ' + w.no); o.remove(); twAhcRender(); };
  };
  function woPick(p) {
    if (!p) return ''; var O = orders().filter(function (w) { return w && w.partyId === p.id && (w.status !== 'closed' || w.id === F.woId); });
    if (!O.length) return '<div style="font-size:12px;color:var(--t3);margin:-2px 0 6px">No open work order for this party — type the reference below, or add one in 📑 Work orders.</div>';
    return '<div class="fg"><label class="fl">Work order</label><select class="fi" id="ah-wo"><option value="">— none —</option>' + O.map(function (w) { var u = woUsed(w, F.id), q = +w.qty || 0; return '<option value="' + w.id + '"' + (w.id === F.woId || (!F.woId && wkey(w.no) === wkey(F.ref)) ? ' selected' : '') + '>' + E(w.no + ' · ' + (w.vessel || '') + ' · ' + (w.job || '') + (q ? ' · balance ' + r4(q - u) + ' of ' + q : ' · qty not set')) + (w.status === 'closed' ? ' (closed)' : '') + '</option>'; }).join('') + '</select></div>';
  }
  /* 📮 send an invoice by courier: opens the Courier Register with the party, address, kind attention filled in */
  window.twAhcCourier = function (id) {
    var x = list('ahcInvoices').filter(function (y) { return y && y.id === id; })[0], p = x && party(x.partyId); if (!p) return;
    if (typeof twCourPrefill !== 'function') return uiAlert('The Courier Register is not available.');
    twCourPrefill({ party: p.name, place: p.caddr || p.addr, attn: p.attn || '', phone: p.phone || '', contents: 'Tax invoice ' + x.no + ' (' + x.vessel + ', ' + periodText(x).toLowerCase() + ')', item: 'Tax invoice (original)', qty: 1, ref: x.no + ' · ' + x.vessel });
  };
  /* ExcelJS re-writes the print area as $A5:$P42 when it re-saves a file; put back the original $A$5:$P$42 so only the invoice prints, on one page */
  function fixPrintArea(buf) {
    var load = window.JSZip ? Promise.resolve() : (window.twNeed ? twNeed('vendor/jszip.min.js') : Promise.reject());
    return load.then(function () { return JSZip.loadAsync(buf); }).then(function (z) {
      var f = z.file('xl/workbook.xml'); if (!f) return buf;
      return f.async('string').then(function (x) {
        x = x.replace(/(<definedName[^>]*name="_xlnm\.Print_Area"[^>]*>)[^<]*(<\/definedName>)/, "$1'original'!$$A$$5:$$P$$42$2");
        z.file('xl/workbook.xml', x); return z.generateAsync({ type: 'arraybuffer', compression: 'DEFLATE' });
      });
    }).catch(function () { return buf; });
  }
  /* ── ⛔ Breakdowns tab ── */
  function bdHtml() {
    var names = ahcVessels(), V2 = names.map(fleetVessel).filter(Boolean), seen = {}; V2 = V2.filter(function (v) { if (seen[v.id]) return false; seen[v.id] = 1; return true; });
    var used = {}; list('ahcInvoices').forEach(function (x) { if (x && x.status !== 'cancelled') (x.bdUsed || []).forEach(function (u) { used[u.id] = (used[u.id] || []).concat([x.no]); }); });
    var R = (Array.isArray(DB.offHire) ? DB.offHire : []).filter(function (r) { return r && seen[r.vessel]; }).sort(function (a, b) { return String(b.from).localeCompare(String(a.from)); });
    var vn = function (id) { return ((DB.vessels || []).filter(function (v) { return v && v.id === id; })[0] || {}).name || ''; };
    return '<div style="font-size:13px;color:var(--t2);margin-bottom:10px">Breakdowns and other off hire of the AHC vessels (' + V2.map(function (v) { return E(v.name); }).join(', ') + '). It is the same log as <b>Fleet ops → Off hire</b>: anything recorded there shows here, and a hire invoice for that vessel and period offers to deduct it.</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">' + V2.map(function (v) { return '<button class="btn btn-outline btn-sm" onclick="twAhcBdForm(\'' + v.id + '\')">➕ Breakdown — ' + E(v.name) + '</button>'; }).join('') + '</div>'
      + (R.length ? '<div class="data-card" style="padding:0;overflow:auto"><table class="tbl" style="width:100%;font-size:13px"><thead><tr><th>Vessel</th><th>Reason</th><th>From</th><th>To</th><th style="text-align:right">Days</th><th>What happened</th><th>Deducted on</th></tr></thead><tbody>'
        + R.map(function (r) { var h = ((r.to ? ms(r.to) : Date.now()) - ms(r.from)) / 36e5; return '<tr><td><b>' + E(vn(r.vessel)) + '</b></td><td>' + (r.reason === 'Breakdown' ? '⛔ ' : '') + E(r.reason) + '</td><td style="white-space:nowrap">' + E(String(r.from).replace('T', ' ')) + '</td><td style="white-space:nowrap">' + (r.to ? E(String(r.to).replace('T', ' ')) : '<b style="color:#dc2626">still off hire</b>') + '</td><td style="text-align:right">' + r2(h / 24) + '</td><td>' + E(r.what || '') + '</td><td>' + (used[r.id] ? E(used[r.id].join(', ')) : '<span style="color:var(--t3)">—</span>') + '</td></tr>'; }).join('') + '</tbody></table></div>'
        : '<div class="empty" style="padding:20px">No breakdown or off hire recorded for the AHC vessels.</div>');
  }
  /* record a past breakdown with from – to (goes into the same off-hire log) */
  window.twAhcBdForm = function (vid, fromInvoice) {
    var o = $i('tw-ahb'); if (o) o.remove(); var v = (DB.vessels || []).filter(function (x) { return x && x.id === vid; })[0]; if (!v) return;
    o = document.createElement('div'); o.id = 'tw-ahb'; o.className = 'overlay on'; o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:9300;padding:12px';
    var R = ['Breakdown', 'Repairs / maintenance', 'Dry dock', 'Survey / inspection', 'Waiting for orders', 'Weather', 'Crew shortage', 'Documents / permission', 'Other'];
    o.innerHTML = '<div class="modal" style="max-width:520px;width:100%;background:var(--s1,#fff);border-radius:16px;padding:18px"><div style="font-weight:800;font-size:16px;margin-bottom:8px">⛔ ' + E(v.name) + ' — breakdown / off hire</div>'
      + '<div class="fg"><label class="fl">Reason</label><select class="fi" id="ahb-r">' + R.map(function (r) { return '<option>' + r + '</option>'; }).join('') + '</select></div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div class="fg"><label class="fl">From *</label><input class="fi" type="datetime-local" id="ahb-f"></div><div class="fg"><label class="fl">Back on hire</label><input class="fi" type="datetime-local" id="ahb-t"></div></div>'
      + '<div class="fg"><label class="fl">What happened</label><input class="fi" id="ahb-w" placeholder="e.g. stbd M/E gearbox failure, waiting for spares"></div>'
      + '<div style="text-align:right;margin-top:10px"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-ahb\').remove()">Cancel</button> <button class="btn btn-primary" id="ahb-ok">Save</button></div></div>';
    document.body.appendChild(o);
    if (fromInvoice && F && F.from) { $i('ahb-f').value = F.from + 'T00:00'; }
    $i('ahb-ok').onclick = function () {
      var f = $i('ahb-f').value, t = $i('ahb-t').value; if (!f) return uiAlert('Enter when it went off hire.'); if (t && ms(t) <= ms(f)) return uiAlert('"Back on hire" must be after "From".');
      if (!Array.isArray(DB.offHire)) DB.offHire = [];
      var r = { id: uid(), vessel: vid, reason: $i('ahb-r').value, from: f, to: t || '', what: $i('ahb-w').value.trim(), by: me(), at: new Date().toISOString(), src: 'AHC invoices' };
      DB.offHire.push(r); save(['offHire'], '⛔ ' + v.name + ' ' + r.reason.toLowerCase() + ' recorded: ' + f.replace('T', ' ') + (t ? ' → ' + t.replace('T', ' ') : ' (still off hire)'));
      o.remove(); ok('✅ Recorded'); if (fromInvoice && $i('tw-ahn')) { sync(); F.qtyManual = false; draw(); } else twAhcRender();
    };
  };
})();
