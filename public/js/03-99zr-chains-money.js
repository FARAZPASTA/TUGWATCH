/* ═══════════════════════════════════════════════════════════════════════
   Part 4 — engineering chain, parts & contacts books, money links, news
   • Breakdown → 🧾 parts request → 🔧 repair job → 🔁 equipment change
     (and ⚠️ incident); each breakdown shows what came out of it.
   • Low stock → one tap makes the requests.
   • 🔩 Parts book: spares + engine parts in one search.
   • 📇 Contacts book: vendors, bank details, agents/clients, VTMS, staff.
   • Money (amounts only, no invoicing): PO → 💸 payment advice with the
     vendor's bank details; bank statement vs payments entered; leave →
     salary deduction hint; equipment changes / couriers / rations / port
     dues → expenses.
   • 📰 What changed — shown once after each update.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function L(k) { return (window.DB && Array.isArray(DB[k]) ? DB[k] : []).filter(Boolean); }
  function arr(k) { if (!Array.isArray(DB[k])) DB[k] = (DB[k] && typeof DB[k] === 'object' ? Object.keys(DB[k]).map(function (q) { return DB[k][q]; }).filter(Boolean) : []); /* 9.99.76: convert, never wipe */ return DB[k]; }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function fd(d) { try { return fmtDate(String(d).slice(0, 10)); } catch (e) { return d; } }
  function vn(id) { try { return vname(id) || id; } catch (e) { return id; } }
  function num(x) { var n = parseFloat(String(x == null ? '' : x).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? 0 : n; }
  function rs(n) { return '₹' + Math.round(+n || 0).toLocaleString('en-IN'); }
  function isA() { return window.CU && (CU.role === 'master' || CU.role === 'admin'); }
  function nid() { try { return uid(); } catch (e) { return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); } }
  function M(o) { try { return typeof meta === 'function' ? meta(o) : o; } catch (e) { return o; } }
  function me() { return window.CU ? CU.name || CU.username : ''; }
  function save(cols, msg) { try { saveDB(); } catch (e) {} try { TWSync.syncNow(cols); } catch (e) {} if (msg) try { audit(msg, 'var(--accent)'); } catch (e) {} }
  function box(id, t, s, b, w) { return window.__twBox(id, t, s, b, w); }
  function U(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim(); }
  function d10(x) { return String(x || '').slice(0, 10); }
  function ref() { try { return reqRefNum(); } catch (e) { return 'REQ-' + Date.now().toString().slice(-6); } }

  /* ═════════ engineering chain ═════════ */
  function bd(id) { return L('engBreakdowns').filter(function (b) { return b.id === id; })[0]; }
  function from(col, id) { return L(col).filter(function (r) { return r.bdId === id; }); }
  window.twBdChain = function (id) { return { req: from('requests', id), job: from('maint', id), eq: from('equipChanges', id), inc: from('incidents', id) }; };
  window.twBdReq = function (id) {
    var b = bd(id); if (!b) return;
    var done = from('requests', id).map(function (r) { return r.engPartId || U(r.item); });
    var P = (b.parts || []).filter(function (u) { return done.indexOf(u.pid || U(u.name)) < 0; });
    if (!P.length) { var nm = prompt('Which part is needed? (name and part number)'); if (!nm) return; P = [{ name: nm, partNo: '', qty: 1 }]; }
    else if (!confirm('Make ' + P.length + ' parts request(s) for ' + vn(b.vessel) + '?\n\n' + P.map(function (u) { return '• ' + u.name + (u.partNo ? ' (' + u.partNo + ')' : '') + ' × ' + (u.qty || 1); }).join('\n'))) return;
    P.forEach(function (u) { arr('requests').push(M({ id: nid(), ref: ref(), date: td(), vessel: b.vessel, item: u.name, partno: u.partNo || '', qty: num(u.qty) || 1, unit: 'pcs', urg: b.status === 'Fixed' ? 'Normal' : 'High', rem: 'For breakdown ' + fd(b.date) + ': ' + String(b.what || '').slice(0, 100), status: 'Pending', reqby: me(), engPartId: u.pid || '', equipment: b.machine || '', bdId: id })); });
    save(['requests'], '🧾 ' + P.length + ' parts request(s) from breakdown on ' + vn(b.vessel)); toast('🧾 ' + P.length + ' request(s) made ✓', 'var(--ok)'); redraw();
  };
  window.twBdJob = function (id) {
    var b = bd(id); if (!b) return; if (from('maint', id).length && !confirm('A repair job already exists for this breakdown. Make another?')) return;
    arr('maint').push(M({ id: nid(), vessel: b.vessel, type: 'Repair', desc: (b.machine ? b.machine.trim() + ': ' : '') + (b.what || ''), done: b.status === 'Fixed' ? (b.fixedOn || td()) : '', cost: num(b.cost) || 0, next: '', hrs: 0, status: b.status === 'Fixed' ? 'Completed' : 'Pending', notes: 'From breakdown of ' + fd(b.date) + (b.mechanic ? ' · ' + b.mechanic : ''), bdId: id }));
    save(['maint'], '🔧 Repair job from breakdown on ' + vn(b.vessel)); toast('🔧 Repair job added to Maintenance ✓', 'var(--ok)'); redraw();
  };
  window.twBdEq = function (id) {
    var b = bd(id); if (!b) return; var nw = prompt('What was fitted in its place? (make / model / serial)'); if (nw == null) return;
    arr('equipChanges').push(M({ id: nid(), vessel: b.vessel, type: (b.machine || '').trim(), changeType: 'Replaced', oldEquip: (b.machine || '').trim(), newEquip: nw, date: b.fixedOn || td(), byVendor: b.mechanic || '', cost: num(b.cost) || '', warranty: '', reason: b.what || '', bdId: id }));
    save(['equipChanges'], '🔁 Equipment change from breakdown on ' + vn(b.vessel)); toast('🔁 Equipment change recorded ✓', 'var(--ok)'); redraw();
  };
  window.twBdInc = function (id) {
    var b = bd(id); if (!b) return; if (!confirm('Record this breakdown as an incident too (for safety / insurance)?')) return;
    arr('incidents').push(M({ id: nid(), date: b.date, time: '', vessel: b.vessel, type: 'Machinery failure', severity: 'Medium', location: '', persons: '', cause: b.what || '', action: b.mechanic ? 'Attended by ' + b.mechanic : '', corrective: '', reporter: me(), reportable: 'No', status: b.status === 'Fixed' ? 'Closed' : 'Open', bdId: id }));
    save(['incidents'], '⚠️ Incident from breakdown on ' + vn(b.vessel)); toast('⚠️ Incident recorded ✓', 'var(--ok)'); redraw();
  };
  function chainHtml(id) {
    var c = twBdChain(id), bits = [];
    if (c.req.length) bits.push('🧾 ' + c.req.length + ' request(s): ' + c.req.map(function (r) { return E(r.item) + ' — ' + E(r.status || 'Pending'); }).join(', '));
    if (c.job.length) bits.push('🔧 repair job ' + E(c.job[0].status || ''));
    if (c.eq.length) bits.push('🔁 ' + E(c.eq[0].newEquip || 'equipment changed'));
    if (c.inc.length) bits.push('⚠️ incident ' + E(c.inc[0].status || ''));
    var ed = isA() || (window.CU && CU.role === 'staff');
    return '<div class="tw-bdc">' + (bits.length ? '<div class="tw-bdc-l">🔗 ' + bits.join(' · ') + '</div>' : '') + (ed ? '<button class="btn btn-ghost btn-sm" onclick="twBdReq(\'' + id + '\')">🧾 Request parts</button><button class="btn btn-ghost btn-sm" onclick="twBdJob(\'' + id + '\')">🔧 Repair job</button><button class="btn btn-ghost btn-sm" onclick="twBdEq(\'' + id + '\')">🔁 Equipment change</button><button class="btn btn-ghost btn-sm" onclick="twBdInc(\'' + id + '\')">⚠️ Incident</button>' : '') + '</div>';
  }
  function redraw() { document.querySelectorAll('.tw-bdc').forEach(function (x) { x.remove(); }); document.querySelectorAll('[data-tw-bdc]').forEach(function (x) { x.removeAttribute('data-tw-bdc'); }); decorate(); }
  window.twLowStockReq = function () {
    var P = L('engParts').filter(function (p) { return p.minStock && p.stock !== '' && p.stock != null && num(p.stock) < num(p.minStock); });
    var open = L('requests').filter(function (r) { return r.engPartId && !/received|closed|done|cancel|fulfil/i.test(r.status || ''); }).map(function (r) { return r.engPartId; });
    P = P.filter(function (p) { return open.indexOf(p.id) < 0; });
    if (!P.length) { toast('Every low part already has an open request ✓', 'var(--ok)'); return; }
    var V = L('vessels'), v = prompt('Request ' + P.length + ' low part(s). For which boat? (leave empty for office store)\n' + V.map(function (x, i) { return (i + 1) + '. ' + x.name; }).join('\n'), '');
    if (v == null) return; var vid = V[(+v || 0) - 1] ? V[+v - 1].id : '';
    P.forEach(function (p) { arr('requests').push(M({ id: nid(), ref: ref(), date: td(), vessel: vid, item: p.name, partno: p.partNo || '', qty: Math.max(1, num(p.minStock) - num(p.stock)), unit: p.unit || 'pcs', urg: 'Normal', rem: 'Below minimum stock (' + num(p.stock) + ' / min ' + p.minStock + ')', status: 'Pending', reqby: me(), engPartId: p.id, autoReorder: true })); });
    save(['requests'], '🧾 ' + P.length + ' low-stock request(s)'); toast('🧾 ' + P.length + ' request(s) made ✓', 'var(--ok)');
  };

  /* ═════════ 🔩 parts book · 📇 contacts book ═════════ */
  window.twPartsBook = function () {
    var R = [];
    L('engParts').forEach(function (p) { R.push({ n: p.name, no: p.partNo || '', s: [p.spec, p.notes].filter(Boolean).join(' · '), st: p.stock, min: p.minStock, w: 'Engine book', id: p.id }); });
    L('spares').forEach(function (p) { R.push({ n: p.name || p.item || p.desc, no: p.partNo || p.partno || p.code || '', s: [p.cat, p.spec, p.location].filter(Boolean).join(' · '), st: p.qty != null ? p.qty : p.stock, min: p.min || p.minQty || '', w: 'Spares' + (p.vessel ? ' · ' + vn(p.vessel) : ''), id: p.id }); });
    L('partSpecs').forEach(function (p) { R.push({ n: p.name || p.part || p.item, no: p.partNo || p.partno || '', s: [p.spec, p.make, p.model].filter(Boolean).join(' · '), st: '', min: '', w: 'Part specs', id: p.id }); });
    R = R.filter(function (r) { return r.n; });
    box('tw-pb', '🔩 Parts book', 'Engine-book parts, spares and part specs in one search. Same part number from two places shows twice so you can compare stock.', '<input class="fi" id="pb-q" placeholder="🔍 Name, part number, spec, boat"><div id="pb-l" style="margin-top:8px"></div>', 820);
    function draw(q) { q = U(q); var F = R.filter(function (r) { return !q || U(r.n + ' ' + r.no + ' ' + r.s + ' ' + r.w).indexOf(q) >= 0; }); $i('pb-l').innerHTML = F.slice(0, 250).map(function (r) { var low = r.min && r.st !== '' && r.st != null && num(r.st) < num(r.min); return '<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 2px;border-bottom:1px solid var(--b1);font-size:13px"><div><b>' + E(r.n) + '</b> ' + (r.no ? '<code>' + E(r.no) + '</code>' : '') + '<div style="font-size:12px;color:var(--t3)">' + E(r.w) + (r.s ? ' · ' + E(r.s) : '') + '</div></div><div style="white-space:nowrap">' + (r.st !== '' && r.st != null ? '<span class="chip ' + (low ? 'chip-err' : 'chip-ok') + '">' + E(r.st) + (r.min ? ' / min ' + E(r.min) : '') + '</span>' : '') + '</div></div>'; }).join('') + (F.length > 250 ? '<div style="color:var(--t3)">Showing 250 of ' + F.length + '</div>' : '') || '<div style="color:var(--t3)">Nothing found.</div>'; }
    $i('pb-q').oninput = function () { draw(this.value); }; draw('');
  };
  window.twContactsBook = function () {
    var R = [], A = isA();
    function add(n, kind, ph, extra) { if (n) R.push({ n: n, k: kind, ph: String(ph || '').trim(), x: extra || '' }); }
    L('vendors').forEach(function (v) { add(v.name, '🏭 Vendor' + (v.cat ? ' · ' + v.cat : ''), v.phone || v.mobile, [v.gst && 'GST ' + v.gst, v.addr].filter(Boolean).join(' · ')); });
    L('vendorBanks').forEach(function (v) { add(v.name, '🏦 Payee', v.mobile, A ? [v.bank, v.acc && 'A/c ' + v.acc, v.ifsc, v.upi && 'UPI ' + v.upi].filter(Boolean).join(' · ') : ''); });
    L('clients').forEach(function (c) { add(c.name, '🤝 ' + (c.type || 'Agent / client'), c.phone || c.mobile, [c.email, (c.aliases || []).join(', ')].filter(Boolean).join(' · ')); });
    L('contactsDir').forEach(function (c) { add(c.name, '📇 ' + (c.cat || c.org || 'Contact'), c.phone || c.mobile, [c.org, c.email, c.desig].filter(Boolean).join(' · ')); });
    L('vtmsDirectory').forEach(function (c) { add(c.name || c.station, '📡 VTMS / port', c.phone || c.vhf, [c.vhf && 'VHF ' + c.vhf, c.email].filter(Boolean).join(' · ')); });
    L('alertContacts').forEach(function (c) { add(c.name, '🔔 Alert contact', c.phone || c.whatsapp, c.email || ''); });
    L('officeStaff').forEach(function (s) { add(s.name, '🏢 Office', s.phone || s.mobile, s.desig || ''); });
    L('crew').forEach(function (c) { add(c.name, '⚓ Crew · ' + vn(c.vessel), c.mob, c.role || ''); });
    var seen = {}; R = R.filter(function (r) { var k = U(r.n) + '|' + r.k + '|' + r.ph; if (seen[k]) return false; seen[k] = 1; return true; }).sort(function (a, b) { return a.n.localeCompare(b.n); });
    box('tw-cb', '📇 Contacts book', 'Everyone you deal with, from every list.' + (A ? ' Bank details show for admins only.' : ''), '<input class="fi" id="cb-q" placeholder="🔍 Name, phone, bank, port, GST"><div id="cb-l" style="margin-top:8px"></div>', 820);
    function draw(q) { q = U(q); var F = R.filter(function (r) { return !q || U(r.n + ' ' + r.k + ' ' + r.ph + ' ' + r.x).indexOf(q) >= 0; }); $i('cb-l').innerHTML = F.slice(0, 250).map(function (r) { var d = r.ph.replace(/[^0-9+]/g, ''); return '<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 2px;border-bottom:1px solid var(--b1);font-size:13px"><div><b>' + E(r.n) + '</b> <span style="font-size:11.5px;color:var(--t3)">' + E(r.k) + '</span>' + (r.x ? '<div style="font-size:12px;color:var(--t3)">' + E(r.x) + '</div>' : '') + '</div>' + (d.length >= 8 ? '<div style="white-space:nowrap"><a class="btn btn-ghost btn-sm" href="tel:' + E(d) + '">📞 ' + E(r.ph) + '</a><a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://wa.me/' + E(d.replace(/^\+/, '').replace(/^(\d{10})$/, '91$1')) + '">💬</a></div>' : '') + '</div>'; }).join('') + (F.length > 250 ? '<div style="color:var(--t3)">Showing 250 of ' + F.length + '</div>' : '') || '<div style="color:var(--t3)">Nothing found.</div>'; }
    $i('cb-q').oninput = function () { draw(this.value); }; draw('');
  };

  /* ═════════ money: PO → payment advice ═════════ */
  function paidFor(po) { return L('paymentAdvices').filter(function (p) { return p.poId === po.id; }); }
  function bankOf(name) { var n = U(name); if (!n) return null; return L('vendorBanks').filter(function (b) { return U(b.name) === n; })[0] || L('vendorBanks').filter(function (b) { var x = U(b.name); return x && (x.indexOf(n) >= 0 || n.indexOf(x) >= 0); })[0] || null; }
  function fillBank(b) { if (!b) return; [['pa-bank', b.bank], ['pa-acc', b.acc], ['pa-ifsc', b.ifsc]].forEach(function (f) { var el = $i(f[0]); if (el && !el.value && f[1]) el.value = f[1]; }); }
  window.twPoPay = function (id) {
    var po = L('purchaseOrders').filter(function (p) { return p.id === id; })[0]; if (!po || typeof openNewPaymentAdvice !== 'function') return;
    var paid = paidFor(po).reduce(function (s, p) { return s + num(p.amount); }, 0), due = num(po.total) - paid;
    if (paid && due <= 0 && !confirm('This PO is already fully paid (' + rs(paid) + '). Make another payment advice?')) return;
    openNewPaymentAdvice(); window.__twPaPO = po.id;
    setTimeout(function () {
      var set = function (k, v) { var el = $i(k); if (el && v != null && v !== '') el.value = v; };
      set('pa-vendor', po.supplier); set('pa-amount', due > 0 ? Math.round(due * 100) / 100 : ''); set('pa-vessel', po.vessel); set('pa-category', 'Vendor Invoice'); set('pa-status', 'Draft');
      set('pa-remarks', 'Against PO ' + (po.no || po.poNo || '') + (paid ? ' (balance; ' + rs(paid) + ' paid before)' : ''));
      var b = bankOf(po.supplier); fillBank(b);
      if (!b) toast('No bank details saved for ' + (po.supplier || 'this vendor') + ' — add them in Vendor banks', 'var(--warn)');
    }, 60);
  };
  (function hook() {
    if (typeof window.savePaymentAdvice !== 'function' || typeof window.openNewPaymentAdvice !== 'function') return setTimeout(hook, 700);
    var o = window.openNewPaymentAdvice; if (!o.__po) { var w = function () { window.__twPaPO = ''; return o.apply(this, arguments); }; w.__po = 1; window.openNewPaymentAdvice = w; try { openNewPaymentAdvice = w; } catch (e) {} }
    var s = window.savePaymentAdvice; if (s.__po) return;
    var w2 = function () {
      var po = window.__twPaPO, no = ($i('pa-no') || {}).value, r = s.apply(this, arguments);
      if (po && no) { var n = 0, t = setInterval(function () { var pa = L('paymentAdvices').filter(function (p) { return p.adviceNo === no || p.no === no; }).pop(); if (pa) { clearInterval(t); if (pa.poId !== po) { pa.poId = po; save(['paymentAdvices'], '💸 Payment advice ' + no + ' joined to its PO'); } window.__twPaPO = ''; } else if (++n > 30) clearInterval(t); }, 1000); }
      return r;
    };
    w2.__po = 1; window.savePaymentAdvice = w2; try { savePaymentAdvice = w2; } catch (e) {}
  })();

  /* ═════════ money: bank statement vs payments entered ═════════ */
  window.twBankCheck = function () {
    var S = L('bankStatements').slice().sort(function (a, b) { return String(b.periodTo || b.date).localeCompare(String(a.periodTo || a.date)); });
    if (!S.length) { uiAlert('No bank statements saved yet.'); return; }
    function inP(d, s) { d = d10(d); return d && d >= d10(s.periodFrom) && d <= d10(s.periodTo || s.periodFrom); }
    var b = S.slice(0, 24).map(function (s) {
      if (!s.periodFrom) return '<div class="data-card" style="padding:9px 12px;margin-bottom:8px"><b>' + E(s.bankName || '') + ' ' + E(s.accountNo || '') + '</b> — no period entered, can’t compare.</div>';
      var P = [];
      L('paymentAdvices').forEach(function (p) { if (inP(p.date, s) && !/draft|cancel/i.test(p.status || '') && (!s.accountNo || !p.fromAcc || p.fromAcc === s.accountNo)) P.push({ d: p.date, w: '💸 ' + (p.vendorName || p.vendor || '') + ' ' + (p.adviceNo || ''), a: num(p.amount) }); });
      L('salaries').forEach(function (p) { if (inP(p.date, s) && !/cash/i.test(p.mode || '')) P.push({ d: p.date, w: '👷 Salary ' + (p.crewName || '') + ' ' + (p.month || ''), a: num(p.net) }); });
      L('expenses').forEach(function (p) { if (inP(p.date, s) && p.mode && !/cash|personal/i.test(p.mode)) P.push({ d: p.date, w: '🧾 ' + (p.cat || 'Expense') + ' ' + String(p.desc || '').slice(0, 40), a: num(p.total || p.amount) }); });
      var got = P.reduce(function (t, x) { return t + x.a; }, 0), deb = num(s.totalDebits), diff = deb - got;
      var tone = Math.abs(diff) <= Math.max(100, deb * 0.005) ? 'var(--ok)' : 'var(--warn)';
      return '<details class="data-card" style="padding:9px 12px;margin-bottom:8px;border-left:4px solid ' + tone + '"><summary style="cursor:pointer"><b>' + E(s.bankName || '') + ' ' + E(s.accountNo || '') + '</b> · ' + fd(s.periodFrom) + ' – ' + fd(s.periodTo) + '<br><span style="font-size:13px">Statement debits <b>' + rs(deb) + '</b> · entered in TugWatch <b>' + rs(got) + '</b> · <b style="color:' + tone + '">' + (Math.abs(diff) < 1 ? 'matches ✓' : diff > 0 ? rs(diff) + ' not entered' : rs(-diff) + ' more entered than the bank shows') + '</b></span></summary>'
        + (P.length ? P.sort(function (a, b) { return String(a.d).localeCompare(String(b.d)); }).map(function (x) { return '<div style="font-size:12.5px;display:flex;justify-content:space-between;gap:8px"><span>' + fd(x.d) + ' ' + E(x.w) + '</span><b>' + rs(x.a) + '</b></div>'; }).join('') : '<div style="font-size:12.5px;color:var(--t3)">No payments entered in this period.</div>') + '</details>';
    }).join('');
    box('tw-bk', '🏦 Bank statement check', 'Compares each statement’s total debits with the payment advices, bank salaries and non-cash expenses entered for the same dates. A gap can be bank charges, cash withdrawals or a payment not entered.', b, 760);
  };

  /* ═════════ money: costs → expenses ═════════ */
  var SRC = [
    ['paymentAdvices', '💸 Payment advice', 'Vendor Payment', function (r) { return num(r.amount || r.total || r.netAmount); }, function (r) { return 'Payment ' + (r.adviceNo || '') + ' — ' + (r.vendorName || r.vendor || '') + (r.utrNo ? ' · UTR ' + r.utrNo : ''); }],
    ['equipChanges', '🔁 Equipment change', 'Repairs & Maintenance', function (r) { return num(r.cost); }, function (r) { return (r.changeType || 'Change') + ': ' + (r.newEquip || r.type || '') + (r.byVendor ? ' by ' + r.byVendor : ''); }],
    ['courierLog', '📦 Courier', 'Courier', function (r) { return num(r.amount || r.charges || r.cost || r.rate); }, function (r) { return 'Courier ' + [r.awb || r.docketNo || r.trackNo, r.to || r.toName || r.dest, r.what || r.items].filter(Boolean).join(' · '); }],
    ['rationOrders', '🥫 Ration', 'Crew Ration', function (r) { var t = num(r.total || r.grandTotal || r.amount); if (!t && Array.isArray(r.items)) r.items.forEach(function (i) { t += num(i.qty) * num(i.rate); }); return t; }, function (r) { return 'Ration ' + (r.orderNo || r.no || '') + (r.supplier ? ' — ' + r.supplier : ''); }],
    ['portDues', '⚓ Port dues', 'Port Dues', function (r) { var t = num(r.total); if (!t) ['pilotage', 'towage', 'agency', 'anchorage', 'dues', 'other'].forEach(function (k) { t += num(r[k]); }); return t; }, function (r) { return 'Port dues ' + (r.port || '') + (r.agent ? ' · ' + r.agent : '') + (r.invoice ? ' · inv ' + r.invoice : ''); }]
  ];
  function linked() { var m = {}; L('expenses').forEach(function (e) { if (e.src && e.src.col) m[e.src.col + '|' + e.src.id] = e; }); return m; }
  function costs() { var lk = linked(), out = []; SRC.forEach(function (s) { L(s[0]).forEach(function (r) { var a = s[3](r); if (a > 0 && r.id && !lk[s[0] + '|' + r.id] && !r.noExpense) out.push({ s: s, r: r, a: a, d: d10(r.date || r.arrival || r.sentOn || r.orderDate || r.departure || r._ts) }); }); }); return out.sort(function (a, b) { return String(b.d).localeCompare(String(a.d)); }); }
  function toExp(x) {
    var r = x.r, s = x.s, d = s[4](r);
    arr('expenses').push(M({ id: nid(), date: x.d || td(), vessel: r.vessel || r.vesselId || '', cat: s[2], items: [{ desc: d, qty: 1, rate: x.a, amount: x.a }], desc: d, amount: x.a, gstRate: 0, gstAmt: 0, total: x.a, paidBy: '', crewId: '', crewName: '', mode: 'Bank Transfer', billno: r.invoice || r.billNo || '', rem: 'From ' + s[1], receiptData: '', receiptFile: '', status: 'Approved', src: { col: s[0], id: r.id } }));
  }
  window.twCostsToExpenses = function () {
    if (!isA()) { toast('Admins only'); return; }
    var C = costs();
    var b = C.length ? '<div style="margin-bottom:8px"><button class="btn btn-primary btn-sm" id="ce-all">➕ Add all ' + C.length + ' (' + rs(C.reduce(function (t, x) { return t + x.a; }, 0)) + ')</button></div>' + C.slice(0, 200).map(function (x, i) { return '<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 2px;border-bottom:1px solid var(--b1);font-size:13px"><div>' + fd(x.d) + ' · ' + E(x.s[1]) + ' · <b>' + E(vn(x.r.vessel || x.r.vesselId || '')) + '</b><div style="font-size:12px;color:var(--t3)">' + E(x.s[4](x.r)) + '</div></div><div style="white-space:nowrap"><b>' + rs(x.a) + '</b> <button class="btn btn-ghost btn-sm" data-ce="' + i + '">➕ Expense</button><button class="btn btn-ghost btn-sm" data-cx="' + i + '" title="Not a company expense — stop listing it">✕</button></div></div>'; }).join('') : '<div style="color:var(--ok)">✅ Every equipment change, courier, ration order and port due with an amount is already in Expenses.</div>';
    box('tw-ce', '💰 Costs not yet in Expenses', 'Amounts entered elsewhere that are not in Expenses yet. Adding them keeps the expense totals right. (No invoices are made.)', b, 760);
    function done(msg) { save(['expenses'].concat(SRC.map(function (s) { return s[0]; })), msg); twCostsToExpenses(); }
    var all = $i('ce-all'); if (all) all.onclick = function () { if (!confirm('Add ' + C.length + ' expense(s)?')) return; C.forEach(toExp); done('💰 ' + C.length + ' cost(s) added to Expenses'); };
    document.querySelectorAll('#tw-ce [data-ce]').forEach(function (bt) { bt.onclick = function () { var x = C[+bt.getAttribute('data-ce')]; toExp(x); done('💰 ' + x.s[1] + ' ' + rs(x.a) + ' added to Expenses'); }; });
    document.querySelectorAll('#tw-ce [data-cx]').forEach(function (bt) { bt.onclick = function () { var x = C[+bt.getAttribute('data-cx')]; x.r.noExpense = true; done('💰 ' + x.s[1] + ' marked as not an expense'); }; });
  };

  /* ═════════ money: leave → salary hint ═════════ */
  function leaveHint() {
    var ded = $i('sp-ded'), cs = $i('sp-crew'); if (!ded || !cs || !ded.offsetParent) return;
    var m = (DB.crew || [])[parseInt(cs.value, 10)], mo = ($i('sp-month') || {}).value || td().slice(0, 7), h = '';
    if (m && /^\d{4}-\d{2}$/.test(mo)) {
      var a = mo + '-01', dim = new Date(+mo.slice(0, 4), +mo.slice(5, 7), 0).getDate(), z = mo + '-' + ('0' + dim).slice(-2), by = {};
      L('leaveRecords').forEach(function (l) { if (l.status !== 'Approved' || !(l.crewId === m.id || U(l.crewName) === U(m.name))) return; var f = d10(l.from) > a ? d10(l.from) : a, t = d10(l.to) < z ? d10(l.to) : z; if (f > t) return; var n = Math.round((new Date(t) - new Date(f)) / 864e5) + 1; by[l.leaveType || 'Leave'] = (by[l.leaveType || 'Leave'] || 0) + n; });
      var ks = Object.keys(by);
      if (ks.length) { var unpaid = (by.LWOP || 0) + (by.LOP || 0), sal = num(($i('sp-gross') || {}).value) || num(m.sal), cut = Math.round(sal / dim * unpaid); h = '🏖 Leave in ' + mo + ': ' + ks.map(function (k) { return k + ' ' + by[k] + ' d'; }).join(', ') + (unpaid ? ' · unpaid (LWOP/LOP) ' + unpaid + ' d ≈ <b>' + rs(cut) + '</b> <button type="button" class="btn btn-ghost btn-sm" onclick="document.getElementById(\'sp-ded\').value=' + cut + ';document.getElementById(\'sp-ded\').dispatchEvent(new Event(\'input\',{bubbles:true}))">Use</button>' : ' (all paid leave)'); }
    }
    var el = $i('tw-sp-leave');
    if (!h) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'tw-sp-leave'; el.style.cssText = 'font-size:12.5px;margin:4px 0 8px;padding:6px 9px;border-radius:8px;background:#fef9c3;color:#713f12'; (ded.closest('.fg') || ded).insertAdjacentElement('afterend', el); }
    if (el.__h !== h) { el.__h = h; el.innerHTML = h; }
  }

  /* ═════════ decorations (run by TWUI on page / data / DOM changes) ═════════ */
  function decorate() {
    /* breakdown cards */
    document.querySelectorAll('.page.on button[onclick^="twEBBreak(\'"]').forEach(function (bt) {
      var card = bt.closest('.data-card'); if (!card || card.getAttribute('data-tw-bdc')) return;
      var id = (bt.getAttribute('onclick').match(/twEBBreak\('([^']+)'/) || [])[1]; if (!id || !bd(id)) return;
      card.setAttribute('data-tw-bdc', '1'); card.insertAdjacentHTML('beforeend', chainHtml(id));
    });
    /* low stock card */
    document.querySelectorAll('.page.on .data-card > b').forEach(function (b) { if (/Below minimum stock/.test(b.textContent) && !b.parentNode.querySelector('.tw-ls')) b.insertAdjacentHTML('afterend', ' <button class="btn btn-outline btn-sm tw-ls" onclick="twLowStockReq()">🧾 Request them</button>'); });
    /* PO rows */
    var POs = DB.purchaseOrders || [];
    document.querySelectorAll('#po-tbody button[data-po-del]').forEach(function (bt) {
      var row = bt.closest('tr'); if (!row || row.querySelector('.tw-pop')) return;
      var po = POs[+bt.getAttribute('data-po-del')]; if (!po || !po.id) return;
      var paid = paidFor(po).reduce(function (s, p) { return s + num(p.amount); }, 0);
      bt.insertAdjacentHTML('beforebegin', (paid ? '<span class="chip ' + (paid >= num(po.total) ? 'chip-ok' : 'chip-warn') + '" style="font-size:9px">💸 ' + rs(paid) + '</span> ' : '') + (isA() ? '<button class="btn btn-ghost btn-sm tw-pop" title="Make a payment advice for this PO" onclick="twPoPay(\'' + E(po.id) + '\')">💸</button>' : '<span class="tw-pop"></span>'));
    });
    /* page buttons */
    [['p-expenses', 'tw-ce-b', '💰 Costs not in Expenses', 'twCostsToExpenses()'], ['p-bank-statements', 'tw-bk-b', '🔎 Check against payments', 'twBankCheck()'], ['p-spares', 'tw-pb-b', '🔩 Parts book', 'twPartsBook()'], ['p-vendors', 'tw-cb-b', '📇 Contacts book', 'twContactsBook()'], ['p-contacts-dir', 'tw-cb-b', '📇 Contacts book', 'twContactsBook()']].forEach(function (x) {
      var p = $i(x[0]); if (!p || !p.classList.contains('on') || p.querySelector('.' + x[1])) return; if (x[1] !== 'tw-pb-b' && x[1] !== 'tw-cb-b' && !isA()) return;
      var h = p.querySelector('.page-hdr'); if (h) h.insertAdjacentHTML('beforeend', '<button class="btn btn-outline btn-sm ' + x[1] + '" onclick="' + x[3] + '">' + x[2] + '</button>');
    });
    /* payment advice: fill bank details from the vendor name */
    var v = $i('pa-vendor'); if (v && v.offsetParent && v.value && v.value !== v.__tw) { v.__tw = v.value; fillBank(bankOf(v.value)); }
    leaveHint();
  }
  try { TWUI.ensure('tw-chains-money', decorate); } catch (e) {}

  /* ═════════ 📰 what changed ═════════ */
  var NEWS = {
    '9.99.89': ['🧾 AHC invoices (ADAM HAJI CHAYAN) — new page for the Master and admins: pick the party and its address, GSTIN, state and work order fill in; pick the job and vessel; the period sets the qty (a whole month = 1, part month = days ÷ days of the month); the rate comes from the last invoice for that party and vessel; CGST + SGST inside Gujarat, IGST 18% outside; ⬇ Excel in your own AHC format. ⏭ on an invoice starts the next period for the same party, job, vessel and rate.', '⛔ Breakdowns: a hire invoice shows every breakdown / off hire of that vessel inside the period — ticked ones are taken off the qty and the period line says "(LESS 2 DAYS BREAKDOWN)". The ⛔ Breakdowns tab lists them for the AHC vessels with the invoice that deducted each, and records a past breakdown (from – to). Same log as Fleet ops → Off hire.', '📒 AHC sales register in the same columns as your sales book, with the 29 invoices from your files and book (numbers 26-28 corrected to 26-27; AHC-19 and 20 set to IGST).'],
    '9.99.88': ['🧾 Ocean Star invoice lines: job and place buttons under every Description — one tap writes "Tug Utilized for Provision supply on M.T. SEA PEARL at Outer Anchorage on 02-01-2027" from the vessel and date on the invoice.'],
    '9.99.87': ['💡 Suggestions, smarter in every browser: nothing shows until 2 letters are typed, at most 6, and the same name written two ways (M.T. / MT, capitals, dots) shows once. Small slips are forgiven — "sea perl" finds M.T. SEA PEARL.', '✍️ Leave a name box with a slip and TugWatch asks "Did you mean PACE MARINE? Use it / Keep mine". A name never seen before shows "➕ New agent — saved as typed".', '🧹 Name clean-up (Master, Trip register): the same agent / vessel / location / purpose written different ways, grouped — pick the right spelling, tick the wrong ones, and every record is corrected. A restore point is saved first, and the wrong spelling is remembered so typing it later offers the right one. Different names that only look alike (Inner / Outer Anchorage, BURAQ 12 / BURAQ II) are never grouped.', '🧾 Invoices: spelling is checked before saving ("Provison" → "provision", "suppy" → "supply") — fix in one click.'],
    '9.99.86': ['🔍 Search bar: clicking it no longer stretches it over the 📌 and ⚙ buttons or drops an empty panel over the ticker — results open only when you type. On a narrow top bar the 🔍 button now opens the box properly.', '📅 Trip register: a From date after the To date (e.g. 01/09/2027 instead of 2026) used to show an empty register — the year is now corrected, with a note.'],
    '9.99.85': ['📤 Trip register upload: a trip already in TugWatch is never added twice — same tug and vessel on the same day or the day either side is skipped (⏭ in the preview).', '📤 The upload also takes "Diesel (L)" and "Invoice no" columns — the diesel is kept on the trip, and a trip with an invoice number is not asked for again in 🧾 Ocean Star invoices.'],
    '9.99.84': ['⛽ Diesel per trip when a tug does several jobs in a day: the fuel-log line for each vessel goes to its trip; what is left of the day\'s diesel is split between the other trips by their hours (equally if no times). Lines for vessels not in the Trip register stay with the tug\'s own work. Diesel typed on a trip by hand is kept.', '⛽ Fetch diesel — new button on the Trip register (Master and admins): fills the diesel of every trip in the chosen period from the HSD daily log in one go. Trips typed by hand are left alone.'],
    '9.99.83': ['💡 Suggestions (Safari): the list sits exactly under the box you are typing in, same width — it used to drift to the side.', '⌨️ Type a few letters — the best match is already highlighted: Enter or Tab takes it (Tab then moves to the next box). ↓ ↑ to choose another, Esc to close. Shift+Tab goes back without picking.', '🧠 Smarter order: what you picked before in that box comes first. Record a trip: agents who worked with the chosen tug come first, and once the agent is filled, that agent\'s vessels come first.'],
    '9.99.82': ['🖱 Forms could stop taking clicks (e.g. the Amount box on an invoice) when the one-time guided tour had started behind them. Opening any form now ends the tour, and forms always take clicks.'],
    '9.99.81': ['🧾 Invoice lines: the Amount ₹ box is full size again (a 🎤 button had squeezed it), with Description / Qty / Amount headings above.', '➕ New party… at the bottom of the Party list in an invoice — add the party there and it is picked straight away, without losing the invoice.'],
    '9.99.80': ['📎 Tug memo on trips — attach the movement memo (photo or PDF) when you record or edit a trip, or press 📎+ on the trip row. 📎 on a row opens it.', '🧾 Fortuner / BURAQ II trips: as soon as the memo is attached, Master and admins are asked "Make the Ocean Star invoice now?" — yes opens the invoice with the party, vessel and line already filled. The row shows 🧾 Invoice until it is billed, then the invoice number.', '🔔 Ocean Star invoices lists every trip that has a memo but no invoice yet, with a Make invoice button. The trip picker in an invoice marks trips with no memo.', '〰️ The line under the selected tab no longer stays stuck half-way after a slow page redraw.'],
    '9.99.79': ['🧾 Ocean Star invoices — new page (Master and admins only): pick a party and its address, GSTIN and state fill in; add lines or tick trips of Fortuner / BURAQ II from the Trip register; numbers run on by themselves (OSMS/GST26-27/041 next); CGST + SGST or IGST, round-off and amount in words are worked out; ⬇ Excel comes out in your own invoice format.', '📒 Sales register — your 40 invoices from the sales book plus every new one, month by month, in the same columns; ⬇ Excel ready to print.', '🏢 Parties — the 10 parties taken from your invoices, editable.', '🔒 Invoices, parties and the register live in the admin-only part — staff phones never receive them.'],
    '9.99.78': ['🔎 Data check › “Find lost entries in ALL backups” — searches every cloud restore point, the last 30 nightly backups and this device’s hidden copy, shows every missing entry in plain words with where it was last seen, and puts them back (checked in the cloud). Entries someone deleted on purpose are shown but not put back.'],
    '9.99.77': ['🛡️ No silent losses: entries now only leave the cloud when someone presses Delete. If a save would make several entries vanish without going through the Recycle bin, it is blocked and they come straight back (this is the check that missed the scrap register).', '🔎 Data check speaks plainly — list names as in the menu (Scrap sales, Raw material invoices…) and each entry as what · who · weight · amount · date, no codes.', '↩️ Put back now checks the cloud afterwards and tells you honestly how many entries are really back.'],
    '9.99.76': ['🛟 Fixed: entries disappearing from Raw material & scrap — and 48 other lists (Trip register, Off hire, Port calls, Port clearance, Daily reports, PMS, crew attendance, fenders, ration orders…). After a delete, the cloud sent some lists back in another shape; a fresh phone or browser mistook them for settings, and the next save wiped the old entries for everyone. Every list is now recognised, devices that stored a list in the wrong shape repair themselves, and pages never empty a list again.', '🔎 To get lost entries back: Master controls › 🔎 Data check › check against the restore points › put back the missing ones (only missing records are added).'],
    '9.99.75': ['⌨️ On a Mac, ⌘A selects the text again and ⌃A goes to the start of the line — they no longer save the form (⌘+Enter saves). On Windows, Ctrl+A still saves, Tally-style.', '🧹 No more unrelated suggestions from the browser (e.g. crew names in “Trade name”) — TugWatch’s own suggestions stay; saved logins still fill on the sign-in page.'],
    '9.99.74': ['🧭 Safari: clicking a suggestion now fills the box (Safari’s own suggestion list often ignored the click) — ↑ ↓ and Enter work too.', '⇥ Safari: Tab now moves through every field of a form — dropdowns and buttons included — reaches Save, and stays inside the form instead of jumping out. Shift+Tab goes back.'],
    '9.99.73': ['🐞 Crash reports are switched on — errors on any phone or PC go to TugWatch’s Sentry (EU) with the exact place in the code; no names, records or typed text. (Master can type  off  in 🐞 Crash reports to stop them.)', '👁️ The 🐞 Crash reports button and the backup line in ⏱ Speed check are readable again.'],
    '9.99.72': ['🐞 Crash reports (Sentry) now also catch errors while TugWatch starts and on the sign-in page — each device remembers the key once it has seen it.'],
    '9.99.71': ['👆 Dashboard number tiles now open what they count: Total vessels → Vessels, Expiring ≤ 30 days → the list of what expires, Open deficiencies → Deficiencies, Crew registered → Crew.'],
    '9.99.70': ['🎖️ Crew ranks fixed — the edit form, the add form and your rank list disagreed, so some ranks showed blank (and saving the edit could erase them). Every rank box now always shows the person’s own rank; “Other (specify)” saves what you type and adds it to your rank list; ranks kept under another field name show again.'],
    '9.99.69': ['🐞 Error messages now show exactly where they happened (and close with ✕), and automatic problem reports carry the same detail — so the phone error can be pinned down.', '🧹 No more “Possible duplicate — problemReports” pop-ups.'],
    '9.99.68': ['🔒 Bank statements now load only for the Master and admins — staff phones no longer receive them. Master: open Bank statements and press “Remove the shared copy” once (a restore point is saved first).', '🛡️ Security: whole-database backups in file storage can no longer be opened by any login; backup files are no longer locked with a built-in password, and the password is never shown on screen; the 8 pm automatic backup runs only on the Master’s / admins’ computers.', '⚡ More than half less work while TugWatch sits open — two hidden loops (ticker restarts and form checks) were running dozens of times a second. Phones stay cooler and the battery lasts longer.', '💾 Nightly backups and 6-hourly restore points now include the admin-only data (charter details, bank statements).'],
    '9.99.67': ['🔵 The loading line at the top now uses the TugWatch logo blue.', '🧹 Team chat photos and files are removed after 30 days (the messages stay) — keeps storage small. Runs every night.', '📊 Monthly report email now has an Incidents sheet; WhatsApp alerts can send open incidents and a one-line monthly owner summary on the 1st.', '🇸🇬 Ready to move the database to Singapore — run SG_MOVE.command on a quiet day (see SINGAPORE_MOVE_GUIDE.txt).'],
    '9.99.66': ['🚨 New Incidents page — report any incident or near miss with photos, add follow-up actions with who and by when, close it with the root cause, and print a report or send it on WhatsApp.', '🩺 Problem reports are grouped — the same problem shows once with a count, with 📋 Copy for Claude and ✅ Mark all fixed.', '🔒 Full backup and the monthly bunker log are now for the Master and Admins only.', '🏷️ The version number is no longer on the sign-in page — you can see it inside, under the logo.', '🧹 Error hunt — every page and button checked on computer and phone; small layout fixes on the vessel forms.'],
    '9.99.65': ['🌊 New compact sign-in bar on computers — the whole tug and both thrusters now show; the theme button sits top-right. Turn it off with Master controls → 🌊 Sign-in scene (the old card comes back).', '🎬 Firefox gets a high-quality version of the scene: Retina-sharp, 30 frames a second, propellers a little faster.'],
    '9.99.64': ['🌊 Fixed: in Firefox the sign-in video was playing but hidden behind a page rule — it now shows.'],
    '9.99.63': ['🌊 Fixed: the sign-in scene video could not play in Firefox (the offline cache was in the way). If a video ever can not play, the scene now shows as a still picture instead of a blank background.'],
    '9.99.62': ['🌊 Firefox now plays a smooth video of the sign-in scene (Firefox on Mac cannot draw it live smoothly). Safari and Chrome keep the live scene.'],
    '9.99.61': ['🌊 Sign-in scene runs smoothly on Firefox too: lighter drawing there (normal resolution, simpler blades, fewer particles) — Safari and Chrome keep full detail.'],
    '9.99.60': ['🌊 Sign-in scene: runs at the right speed in every browser (it was in slow motion on Firefox), propellers turn a little faster, and slower computers automatically get a lighter version.'],
    '9.99.59': ['🌊 New sign-in scene on computers: twin azimuth thrusters turning under the stern — night dock with floodlights in dark theme, sunlit water in light theme. Phones keep the plain, fast sign-in. Master controls → 🌊 Sign-in scene: On / Off.', '✏️ "Keep me signed in" is readable again in dark theme.'],
    '9.99.58': ['📦 Material provided: "How it reached the tug" — 🏢 from office / store, 🚚 vendor delivered direct to the tug (vendor, where it was delivered, challan / bill no.) or 🛒 bought locally. Direct deliveries show 🚚 in the list.', '🗑 Fixed: deleting one thing said "2 items deleted" and put two copies in the Recycle Bin. Undo now also brings back the newest copy.', '✨ The welcome plays each time TugWatch is opened (not on a plain refresh).'],
    '9.99.57': ['👷 Hiring: CV, certificates and ID are now really uploaded (several files) and shown on the card and in the review window. ✏️ Edit fixes any detail and adds or removes files.', '⚓ Drydock: "📓 Log & report" on each docking — add small lines as things are found (finding, work done, part needed / received, waiting, test, note) with photos; tick findings fixed and parts received. The report writes itself: open points, each engine / area, day by day, photos — print / PDF or WhatsApp.', '✨ A short welcome with the logo after signing in.'],
    '9.99.56': ['🔔 Alerts: a filter bar that stays on screen while you scroll — search, show, vessel, type and sort (most overdue first, latest first, vessel A–Z, name A–Z, type).', '👷 Hiring: new "📁 Keep on file" decision for candidates you do not hire now; "📊 Excel" downloads every candidate with all details (a second sheet lists the ones for future openings).', '🚢 Renaming a vessel now shows everywhere at once; certificate titles with the old name are offered for renaming too.', '📜 Adding a new certificate or policy that replaces an expired one moves the old one to "📁 Previous versions" — kept with its file, no more alerts. Certificates → 📁 Previous versions → "Find old ones already replaced" tidies older duplicates (a restore point is saved first).', '🧭 The logo now fills its tile exactly.'],
    '9.99.55': ['🧭 New TugWatch logo — "On course": a tug heading north-east on a compass dial. App icon, home-screen icon, browser tab, sign-in screen, sidebar and the owner report. (If an app icon already on a phone still shows the old one, remove it from the home screen and add it again.)'],
    '9.99.54': ['📄 Monthly owner report — utilisation, breakdowns and off-hire, diesel, renewals and (admins) running cost per tug, on one page to print or save as PDF, or copy a WhatsApp summary. Dashboard → 📄 Owner report, or Reports.', '📋 Renewals board — every certificate and crew document (Passport, CDC, COC, Medical) that is expired or due, in three columns: Start now → Applied → New received. Crew documents now have the same steps as certificates. Applied for more than 21 days shows ⏰ chase.', '💰 Master: a "Rate required" tickbox in the Material provided form.'],
    '9.99.53': ['🔢 Dashboard numbers open exactly what they count — Need action, Expiring in 30 days, breakdown / off-hire tugs, fuel logs missing.', '📊 Utilisation per tug on Fleet status — working / at port / off-hire / breakdown days for any month, with bars.', '💰 Item rates are remembered — enter a rate once and it fills in next time (same supplier first). A rate is now needed on material entries.', '🔒 Money totals, spend tiles and cost reports are for the Master and Admins only. Anyone can still enter rates.', '⛽ "Fuel logs missing" now counts only logs that are really missing.'],
    '9.99.52': ['📲 WhatsApp alerts (Master controls): choose people, who gets which alerts, the time and days — Preview shows exactly what each person would get. Sending starts after the one-time WHATSAPP_SETUP.', '✨ Fleet status rows slide in, a tug whose status changed flashes once, clicking a tug takes you to it; handled alerts slide away.'],
    '9.99.51': ['📜 My day: “certificates due in 15 days” now opens only those certificates, with a Show all button.'],
    '9.99.50': ['🚢 Fleet status replaces the Tug map: one row per tug — where, status, job, last update (red when old) and next due.', '⛽ Fuel watch: every tug compared with its own normal litres per hour, flagged days in one place, sensitivity set by the Master.', '✨ Calmer motion: a small ✓ on the button you pressed, numbers only count when they change, Full dashboard opens smoothly, empty required fields nudge once.', '🔑 Sign-in: no big ✓ and no green streak.'],
    '9.99.49': ['🦊 Firefox: the always-moving bits (ticker dot, pulsing chips and badges, floating icons) now rest after a moment, so Firefox stops redrawing the screen nonstop.', '📊 Speed this week now shows Freezes over 1 s for each person and device, to track the Firefox pauses from real use.'],
    '9.99.48': ['🦊 Firefox freezes fixed (found with your Firefox recording): a background check re-read every record every 1.5 seconds to count unsent changes — it now only runs while offline, and its answer is remembered. The alert list is now worked out once and reused instead of up to every second.'],
    '9.99.47': ['🦊 Firefox: much less lag — moving the mouse no longer makes Firefox re-check the whole page, the faint background pictures stop blurring and drifting on Firefox, and one page-wide rule that Firefox re-checked after every change is gone.'],
    '9.99.46': ['📝 Daily tug report fills in diesel received, hour meters and the job (from bunker receipts and the Trip Register); 📋 Same as yesterday button.', '⚡ Pages you go back to appear instantly when nothing changed.', '🖼️ Only everyday photos are made smaller — certificates and documents keep the original.', '📊 Speed this week (Master controls), 🧹 Data clean-up check, 🧒 per-person simple menus.', '🔄 New versions download in the background before you are asked to reload.'],
    '9.99.45': ['📱 Phone menu scrolls again, top to bottom — nothing hidden behind the bottom bar. The 12 tool buttons are folded into one “🧰 Tools” row (tap to open).'],
    '9.99.44': ['⚡ Faster pages: Certificates opens in about half the time, Fuel no longer freezes for a second after opening, long lists show at once and fill in the rest quietly.', '🖥️ Fast scrolling no longer leaves blank areas — pages and the side menu use far less graphics memory.', '✨ Animations kept, but pages start already mostly visible so you can read straight away.'],
    '9.99.43': ['🧭 NautiQ and 🧾 Cash vouchers now close 30 seconds after you leave them, so they stop running in the background and slowing the rest of TugWatch. Going back opens them again in a second or two.'],
    '9.99.42': ['📱 Phone: scrolling the Dashboard no longer covers it with grey boxes for 4 seconds — a finger starting a scroll was taken for a tap on a card. The grey boxes now show only after a real tap and go as soon as the page is there.'],
    '9.99.41': ['📅 Calendar (menu, ＋ or a pin): every expiry, survey, drydock, maintenance due date and crew sign-on/off in one month / week / list view — red ≤ 30 days, orange ≤ 90, green later; filter by boat and kind; click to open (FullCalendar).', '📊 Timeline tab: drydocks and repair jobs as bars; Master / Admin can drag a drydock bar to change its dates (Frappe Gantt).', '🧭 A short guided tour the first time someone uses TugWatch on a computer; press ? → “Show me around this page” any time (Driver.js).', '📷 Read photo in every form: pick a photo of a receipt, certificate or invoice — dates, amounts and lines it finds are listed; tap one to put it in the box you last clicked (Tesseract, on this device; first use downloads about 7 MB).'],
    '9.99.40': ['📗 Every Excel download now comes out finished: coloured header that stays at the top, filter arrows, ₹ amounts with commas, stripes, a TOTAL row under money columns, column widths that fit, prints on one page wide (ExcelJS). Cost per vessel gets a real 📗 Excel button.', '🖋 Stamp a PDF (🧰 Tools or ＋): company seal and signature placed on the last page or every page.', '📎 Certificates: tick rows → “📎 One PDF” joins their files (PDFs and photos) into one PDF (pdf-lib). Both are done on this device — nothing is uploaded.'],
    '9.99.39': ['✋ Drag to arrange: top-bar pins, Dashboard blocks (✋ Arrange at the bottom of the Dashboard), 🎨 Customise › Dashboard rows and ⚙ Top bar layout (SortableJS).', '📈 Cost per vessel › By type and Month by month now have proper charts — hover for figures, zoom the months, diesel litres line, save as picture (Apache ECharts). “▤ Simple bars” switches back.', '🩺 🐢 Slow taps now starts with this device’s real tap delay, page jumping and first-load time (web-vitals).', '⌨️ Keyboard shortcuts on a computer: Ctrl/⌘+S save the open form · Alt+1…9 open a pin · N quick actions · D Dashboard · ? the list.'],
    '9.99.38': ['🙂 My profile: a changed name now shows at the top right at once, and the Master’s name and designation are saved to the cloud straight away — before, sign-in brought the old name back.'],
    '9.99.37': ['🧯 The cloud now makes a restore point every 6 hours (🔎 Data check uses them) and e-mails the Master if a list suddenly loses records.', '✅ Each nightly backup is read back, unpacked and counted to prove it can be restored — shown in ⏱ Speed check.', '🛡 The database refuses to wipe a whole list unless it is the Master.', '🔐 Two-step login for Master / Admin (My profile): a code from an authenticator app; while it is on, the database refuses Master / Admin changes until the code is entered.', '🐞 Optional crash reports to Sentry (⏱ Speed check › 🐞) — errors only, no records or typed text.'],
    '9.99.36': ['🏢 Master › Branding (🎨 Customise › 🏢 Branding): pick one of 4 TugWatch logos or upload your own, set the app name, browser tab line and sign-in welcome line — for everyone (sidebar, sign-in screen, browser tab icon).', '🔎 Long drop-downs (15+ choices) become type-to-search lists when you open them (Tom Select).', '📅 On a computer, the calendar icon in a date box opens one clear calendar (flatpickr); typing a date still works.', 'Already there for the Master: 🛠 Customise everything — rename / re-icon / reorder menu items and groups, form fields, table columns, drop-down choices and any wording; 🎨 Customise › Dashboard — show, hide and reorder blocks.'],
    '9.99.35': ['🔗 Records now keep the ID of the vendor, crew member or vehicle they name — rename one and every linked record follows (filled in automatically).', '💸 Payment advices go into Expenses by themselves from today (never twice; skipped if the same vendor and amount is already there within 7 days). Older ones are listed in 💰 Costs not in Expenses to check. Master switch on the Expenses page.', '🔧 Deficiency → “🔧 Job” makes a linked repair job; completing the job resolves the deficiency.', '👤 Deleting a login now removes it from all three login lists and the sign-in index — it cannot come back.', '🖼 Photos show a soft moving shade while they load, then fade in.', '📦 ⏱ Speed check shows how many photos/PDFs are still inside the data, with a button to move them to Storage.'],
    '9.99.34': ['⚡ Lag found: after every save (and every few seconds while others worked) the app copied the WHOLE database onto this device in one go — about half a second frozen each time on a big fleet. Now only the lists that changed are copied: no freeze.', '🔕 Activity logs from other users are taken in every 4 s at most instead of on every click anyone makes.', '🙂 Edit profile works again (its window was missing). Master details are kept in the cloud for every device.', '✍️ Spell check in every text box (right-click a red-underlined word to correct it); common slips like “recieved” or “maintainance” get a one-tap Fix.', '🧹 No more “repaired 7 entries” on every start.'],
    '9.99.33': ['📊 Cost per vessel (was Cost per day): costs split into types — crew, ration, diesel, lube oil, repairs & maintenance, spares & stores, drydock & survey, port & agency, insurance & certificates, POs, other. New 📊 By type view (share of each type, per day, a coloured bar per boat) and 📅 Month by month (12 months, all boats or one boat, chart + table, Excel). Master can add his own types in ⚙️ What counts (e.g. Charter hire — words: charter, hire). Button also on the Vessels page.', '✨ More motion: buttons sink when pressed, ticks pop, a number that changes flashes green (up) or red (down), the Live dot breathes, page titles slide in, menu icons nudge on hover, empty-list icons float, messages show a timer line.', '🎉 Confetti for good moments — the last approval cleared, or a fully filled form saved (switch off in 🎨 Look & feel).'],
    '9.99.32': ['⌨️ Typing in forms about 3× quicker: the frosted-glass blur behind forms was redrawing the whole screen on every key press — gone.', '🔍 The top-bar search no longer shrinks to an icon by itself.', '📌 Pins in the top bar: right-click any menu item, vessel, row, document or folder → “Pin to top bar”; ＋📌 pins the page you are on; drag to reorder; Master can pin for everyone.', '⚙ Master: choose which top-bar buttons show and in what order, for everyone.', '🐢 ⏱ Speed check › Slow taps: lists every tap or key press that took over 0.2 s on this device — copy it to me and I can fix exactly that.'],
    '9.99.31': ['⚡ Faster: page changes about 40% quicker than 9.99.30 on a big fleet (the fuel page went from almost 2 s to a third of a second). Slow helpers now run just after the page shows instead of holding it up.', '📝 Forms redesigned: coloured header band, “X of Y required filled” bar, bigger fields with a green tick when filled, proper choice tiles, Save bar that stays in view.', '🔝 A thin loading bar at the top answers every tap at once (NProgress).', '🖼 Photos and scans load only when you scroll to them.'],
    '9.99.30': ['🔢 Numbers on a page count up to their value when it opens.', '✨ The row you just saved glows for a moment.', '🗑 A deleted row slides out and the rows below close the gap; ↩️ Undo slides it back in.', '➖ On pages with tabs (Raw/Scrap, settings…) the underline glides to the tab you pick.', '🃏 Clickable cards lift a little under the mouse.', '⚓ Pull down at the top on a phone to refresh — the anchor spins while it syncs.', '👈 On a phone, swipe a row left for ✏️ Edit / 🗑 Delete.', 'All of these switch off with 🎨 Look & feel › Animations.'],
    '9.99.29': ['🛠 Fixes: the “Deleted record / Undo” bar no longer pops up after login or an update — only after you delete something.', '📏 Certificates and other lists: the “Changed by” column stays in line when the list redraws (buttons were pushed off the edge).', '📰 The alert ticker no longer runs past the right edge.', '🧭 Pages no longer jump while they finish drawing; the page change is a short fade.', '⚡ Coming back to TugWatch from another app no longer freezes it (it was re-downloading everything).', '🎨 Forms take the colour of their page again (title, labels, Save button, selected options).'],
    '9.99.28': ['🔍 Smarter search (MiniSearch): finds words from their start, forgives small spelling mistakes, best matches first.', '⚡ Long tables show the first 150 rows at once and the rest as you scroll (or “Show all”) — big pages open faster. Typing in a page’s own search shows every row.', '🛡 The offline helper is now Google’s Workbox: tested caching, old copies thrown away, phone storage protected.'],
    '9.99.27': ['🔍 Search answers while you type, right under the box — or just start typing anywhere. Enter opens the first result.', '💊 The sidebar highlight glides to what you press, at once; 🦴 a light outline shows while a big page is being built; 🤝 the new page slides in; 👆 a soft ripple where you press; 🖱 a hand cursor on everything clickable and a “working” cursor while a page builds.', '⚡ Lighter: colour and helper work moved off the click; background helpers wait until the page is on screen.', '🛡 A record missing only from one computer’s old copy is no longer treated as deleted — it comes back from the cloud. Every deletion is now logged (Data check → Who deleted what).'],
    '9.99.26': ['📐 Top bar no longer jumps: the Approvals button was being redrawn every 3 seconds, briefly showing its full name and pushing the search and tide boxes sideways.'],
    '9.99.25': ['📐 The top bar now measures the space it really has (any screen, browser or zoom) and tidies itself: long buttons become icons first, then the tide box hides, then search becomes a 🔍 button — nothing is cut off.'],
    '9.99.24': ['💵 Salary page, Crew Pay sheet and the salary list now share one record of payments: ticking Paid in Crew Pay shows in Salary, and a payment made in Salary shows as paid in Crew Pay.', '🧮 Bulk pay and the salary list use the Crew Pay amount (days on board, extra, deduction) when the month is saved.', '🏖 Unpaid leave (LWOP / LOP) comes off the days on board by itself.', '🏦 Bank details read the same way everywhere (the salary list used to show [object Object]).', '🔗 Payments are matched to the right person even after the crew list changes.'],
    '9.99.23': ['💵 Monthly salary sheet (Crew Pay): crew grouped boat by boat with totals and each person’s bank details; tick Paid; Excel has all boats, one sheet per boat and a bank transfer list.', '🔒 A saved month keeps the salary it was saved with — a later raise no longer changes past months.', '🚫 Deleted logins can no longer come back from an old device.', '✉ The daily certificate digest is made once a day for the company, not once per computer.', '☀️ My day redesigned as tiles.'],
    '9.99.22': ['🔍 One search box in the top bar (Ctrl+K / ⌘K): pages, boats, crew, records and actions together.', '📐 Top bar tidied: on screens narrower than 1800 px the long buttons show only their icon (hover for the name), so everything fits on one line.'],
    '9.99.21': ['🛡 If part of TugWatch fails to download it now tries again by itself, and if it still can’t, a red “Reload” bar shows — no more half-loaded plain screen.', '♻️ Scrap and raw material: “✏️ Other boat / place” to type a boat that is not registered.', '🔎 Data check (Master controls): compares today’s data with the cloud restore points and puts back anything missing.', '⚡ Less work on every save when the browser’s small storage is full.'],
    '9.99.20': ['🔍 Search everything: Ctrl+K (⌘K on Mac) or the 🔍 button — boats, crew, NDC, PO, parts, vendors, tasks.', '↩️ Deleted something by mistake? Tap Undo within 10 seconds.', '📝 Forms remember what you typed if the phone locks or the page reloads.', '☀️ My day on the home screen: your tasks, things waiting for you, fuel logs and certificates.', '🎨 Each section has its own colour; status words are coloured the same everywhere; due dates say “in 3 d” or “5 d late”; vessel cards show working / in port / breakdown / off hire.', '✨ Small animations; the save button stays on screen in long forms; 🟢 Live / 🔴 Offline in words.', '📱 The phone bottom bar learns your most-used pages.', '🗜 Photos are made smaller before upload; 🎤 speak instead of typing in remarks boxes (Chrome, Edge, Safari).'],
    '9.99.19': ['📺 Ticker fixed: a tap on a phone no longer leaves it frozen, it no longer jumps back to the start when messages change, and pointing the mouse at it pauses it only while the mouse is there.'],
    '9.99.18': ['📊 Cost per day (Master controls, Salary and Expenses pages): each boat’s running cost per day — crew salary, ration, diesel used, repairs, port dues, other expenses — and each crew member’s salary per day, with unpaid leave taken off. Excel download.'],
    '9.99.17': ['📌 Any alert, material request or problem report can become a task with a person and a due date. The row shows who has it.', '👥 People: logins, office staff, crew and ex-crew in one list (Master controls).', '🩺 Data health: missing fuel logs, open port calls, NDCs without a port call, certificates due. Also in the 8 am email.', '🧒 Simple screen for crew and drivers — Master picks who and which pages.', '🛠 Breakdowns: request parts, make a repair job, record the equipment change or an incident in one tap. Low stock → requests.', '🔩 Parts book and 📇 Contacts book: one search across all lists.', '💸 PO → payment advice with the vendor’s bank details; 🏦 bank statement check; 🏖 leave shows on the salary form; 💰 costs from equipment changes, couriers, rations and port dues → Expenses.'],
    '9.99.16': ['⚡ Saving no longer freezes the screen; lighter sync; alerts reused for 2.5 s.', '⏱ Speed check in Master controls.']
  };
  window.twWhatChanged = function (all) {
    var cur = String(window.TW_APP_VERSION || ''), seen = ''; try { seen = localStorage.getItem('tw_news_seen') || ''; } catch (e) {}
    function cmp(a, b) { a = String(a).split('.'); b = String(b).split('.'); for (var i = 0; i < 4; i++) { var d = (+a[i] || 0) - (+b[i] || 0); if (d) return d; } return 0; }
    var vs = Object.keys(NEWS).filter(function (v) { return all || ((!seen || cmp(v, seen) > 0) && cmp(v, cur) <= 0); }).sort(function (a, b) { return cmp(b, a); });
    if (!vs.length) return;
    box('tw-news', '📰 What changed', all ? 'Recent updates.' : 'New in this update.', vs.map(function (v) { return '<div class="tal-sec" style="margin-top:6px">v' + E(v) + '</div>' + NEWS[v].map(function (l) { return '<div style="font-size:13.5px;margin:4px 0">' + E(l) + '</div>'; }).join(''); }).join(''), 620);
    try { localStorage.setItem('tw_news_seen', cur); } catch (e) {}
  };
  (function first() { if (!window.CU || !document.querySelector('.page.on')) return setTimeout(first, 2500); var cur = String(window.TW_APP_VERSION || ''), seen = ''; try { seen = localStorage.getItem('tw_news_seen') || ''; } catch (e) {} if (cur && seen !== cur && NEWS[cur]) setTimeout(function () { twWhatChanged(false); }, 1500); else if (!seen) try { localStorage.setItem('tw_news_seen', cur); } catch (e) {} })();

  (function () { var t = setInterval(function () { if (typeof window.twRenderMasterControls !== 'function') return; clearInterval(t); var o = window.twRenderMasterControls; if (o.__p4) return;
    var w = function () { var r = o.apply(this, arguments); try { var l = document.querySelector('#p-master-controls .tw-mc-links'); if (l && !l.querySelector('.tw-p4')) l.insertAdjacentHTML('afterbegin', '<button class="tw-mc-l tw-p4" onclick="twPartsBook()"><span>🔩</span>Parts book</button><button class="tw-mc-l tw-p4" onclick="twContactsBook()"><span>📇</span>Contacts book</button><button class="tw-mc-l tw-p4" onclick="twCostsToExpenses()"><span>💰</span>Costs → Expenses</button><button class="tw-mc-l tw-p4" onclick="twBankCheck()"><span>🏦</span>Bank check</button><button class="tw-mc-l tw-p4" onclick="twWhatChanged(true)"><span>📰</span>What changed</button>'); } catch (e) {} return r; };
    w.__p4 = 1; Object.keys(o).forEach(function (k) { w[k] = o[k]; }); window.twRenderMasterControls = w; try { PAGE_HOOKS['master-controls'] = 'twRenderMasterControls'; } catch (e) {} }, 700); })();

  var st = document.createElement('style');
  st.textContent = '.tw-bdc{margin-top:6px;padding-top:6px;border-top:1px dashed var(--b1)}.tw-bdc-l{font-size:12.5px;color:var(--t2,#334155);margin-bottom:4px}.tw-bdc .btn{margin:2px 4px 2px 0}';
  document.head.appendChild(st);
})();
