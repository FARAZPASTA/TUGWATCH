/* ═══════════════════════════════════════════════════════════════════════
   9.70 — Payment Advice generator (on the Payment Advice page)
   Form: bills paid (bill no / date / amount / TDS / other deduction → net,
   total fills the Amount), paid from (our bank), vendor email & mobile,
   vendor picked → bank details from their last advice.
   Document: company letterhead · PAYMENT ADVICE · To M/s … · subject ·
   letter · bills table · amount in words · payment details (vendor account
   shown as last 4 digits) · signatory box for stamp & signature (print bar)
   · footer. WhatsApp / e-mail text. No "TugWatch" anywhere.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function n(v) { var x = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isNaN(x) ? 0 : x; }
  function inr(v) { return '₹' + n(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function fd(d) { try { return fmtDate(d); } catch (e) { return d || ''; } }
  function mask(a) { a = String(a || '').replace(/\s/g, ''); return a.length > 4 ? 'XXXX' + a.slice(-4) : a; }
  function coOf(rec) { var L = (DB.companies || []).filter(Boolean); return L.filter(function (c) { return c.id === rec.companyId; })[0] || L[0] || { name: '' }; }
  function banksOf(co) {
    var L = co.bankAccounts && co.bankAccounts.length ? co.bankAccounts : ((co.bankName || co.bankAccNo) ? [{ bankName: co.bankName, bankAccNo: co.bankAccNo, bankIfsc: co.bankIfsc }] : []);
    return L.filter(Boolean).map(function (b) { return (b.bankName || 'Bank') + ' A/c ' + mask(b.bankAccNo); });
  }
  /* Indian number words: 12,34,567.50 → Twelve Lakh Thirty Four Thousand Five Hundred Sixty Seven Rupees and Fifty Paise Only */
  var ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  var TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  function two(x) { return x < 20 ? ONES[x] : TENS[Math.floor(x / 10)] + (x % 10 ? ' ' + ONES[x % 10] : ''); }
  function three(x) { var h = Math.floor(x / 100), r = x % 100; return (h ? ONES[h] + ' Hundred' + (r ? ' ' : '') : '') + (r ? two(r) : ''); }
  function words(v) {
    v = Math.round(n(v) * 100) / 100; var r = Math.floor(v), p = Math.round((v - r) * 100);
    if (!r && !p) return 'Zero Rupees Only';
    var parts = [], cr = Math.floor(r / 10000000); r %= 10000000; var lk = Math.floor(r / 100000); r %= 100000; var th = Math.floor(r / 1000); r %= 1000;
    if (cr) parts.push((cr > 99 ? three(cr) : two(cr)) + ' Crore'); if (lk) parts.push(two(lk) + ' Lakh'); if (th) parts.push(two(th) + ' Thousand'); if (r) parts.push(three(r));
    return (parts.join(' ') || 'Zero') + ' Rupees' + (p ? ' and ' + two(p) + ' Paise' : '') + ' Only';
  }
  window.twAmountWords = words;

  /* ───────────── form extras ───────────── */
  var X = { bills: [], paidFrom: '', vEmail: '', vMobile: '', vAddr: '' };
  function billRow(b, i) {
    return '<tr data-i="' + i + '"><td><input class="fi pab-no" value="' + E(b.no || '') + '" placeholder="Bill / invoice no." style="min-width:72px"></td><td><input class="fi pab-dt" type="date" value="' + E(b.date || '') + '" style="width:134px;padding-left:8px;padding-right:4px"></td>'
      + '<td><input class="fi pab-amt" inputmode="decimal" value="' + E(b.amt || '') + '" placeholder="0" style="width:72px"></td><td><input class="fi pab-tds" inputmode="decimal" value="' + E(b.tds || '') + '" placeholder="0" style="width:56px"></td>'
      + '<td><input class="fi pab-oth" inputmode="decimal" value="' + E(b.oth || '') + '" placeholder="0" style="width:56px"></td><td class="pab-net" style="text-align:right;font-weight:700;white-space:nowrap;padding:0 6px">' + inr(n(b.amt) - n(b.tds) - n(b.oth)) + '</td>'
      + '<td><button type="button" class="btn btn-ghost btn-sm" style="color:var(--err)" data-rm="' + i + '">✕</button></td></tr>';
  }
  function readBills() { return [].map.call(document.querySelectorAll('#pa-x-bills tr[data-i]'), function (r) { return { no: r.querySelector('.pab-no').value.trim(), date: r.querySelector('.pab-dt').value, amt: r.querySelector('.pab-amt').value.trim(), tds: r.querySelector('.pab-tds').value.trim(), oth: r.querySelector('.pab-oth').value.trim() }; }).filter(function (b) { return b.no || n(b.amt); }); }
  function drawBills() {
    var t = $i('pa-x-bills'); if (!t) return;
    t.innerHTML = '<tr style="font-size:10.5px;color:var(--t3);text-transform:uppercase"><th style="text-align:left">Bill no.</th><th style="text-align:left">Bill date</th><th style="text-align:left">Amount</th><th style="text-align:left">TDS</th><th style="text-align:left">Other ded.</th><th style="text-align:right">Net paid</th><th></th></tr>' + X.bills.map(billRow).join('');
    var tot = X.bills.reduce(function (s, b) { return s + n(b.amt) - n(b.tds) - n(b.oth); }, 0);
    $i('pa-x-tot').innerHTML = X.bills.length ? 'Total net paid: <b>' + inr(tot) + '</b> <button type="button" class="btn btn-outline btn-sm" id="pa-x-use">Use as payment amount</button>' : '';
    var u = $i('pa-x-use'); if (u) u.onclick = function () { $i('pa-amount').value = tot.toFixed(2); };
    [].forEach.call(t.querySelectorAll('[data-rm]'), function (b) { b.onclick = function () { X.bills = readBills(); X.bills.splice(+b.getAttribute('data-rm'), 1); drawBills(); }; });
  }
  function inject() {
    var m = $i('m-pa-add'); if (!m || !m.classList.contains('on')) { X.injected = false; return; }
    if ($i('pa-x')) return;
    var rem = $i('pa-remarks'); if (!rem) return; var fg = rem.closest('.fg') || rem.parentNode;
    var editId = ($i('pa-edit-id') || {}).value, rec = editId ? (DB.paymentAdvices || []).filter(function (x) { return x.id === editId; })[0] : null;
    X = { bills: (rec && rec.bills ? rec.bills.slice() : []), paidFrom: rec && rec.paidFrom || '', vEmail: rec && rec.vendorEmail || '', vMobile: rec && rec.vendorMobile || '', vAddr: rec && rec.vendorAddr || '' };
    if (!X.bills.length) X.bills.push({});
    var co = (DB.companies || []).filter(function (c) { return c && c.id === ($i('pa-company') || {}).value; })[0] || (DB.companies || [])[0] || {};
    fg.insertAdjacentHTML('beforebegin', '<div id="pa-x" style="grid-column:1/-1;border:1px dashed var(--b2);border-radius:10px;padding:10px;margin:8px 0">'
      + '<div style="font-weight:800;font-size:12.5px;margin-bottom:6px">🧾 Bills paid <span style="font-weight:400;color:var(--t3)">(shown on the advice — net = amount − TDS − other)</span></div>'
      + '<div style="overflow:auto"><table id="pa-x-bills" style="width:100%;border-collapse:separate;border-spacing:4px"></table></div><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><button type="button" class="btn btn-ghost btn-sm" id="pa-x-add">＋ Add bill</button><span id="pa-x-tot" style="font-size:12.5px"></span></div>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;margin-top:8px">'
      + '<div class="fg" style="margin:0"><label class="fl">Paid from (our bank)</label><select class="fi" id="pa-x-from"><option value="">—</option>' + banksOf(co).map(function (b) { return '<option' + (b === X.paidFrom ? ' selected' : '') + '>' + E(b) + '</option>'; }).join('') + '</select></div>'
      + '<div class="fg" style="margin:0"><label class="fl">Vendor e-mail</label><input class="fi" id="pa-x-em" data-nocaps value="' + E(X.vEmail) + '"></div>'
      + '<div class="fg" style="margin:0"><label class="fl">Vendor mobile / WhatsApp</label><input class="fi" id="pa-x-mo" value="' + E(X.vMobile) + '"></div>'
      + '<div class="fg" style="margin:0;grid-column:1/-1"><label class="fl">Vendor address (on the advice)</label><input class="fi" id="pa-x-ad" value="' + E(X.vAddr) + '"></div></div></div>');
    drawBills();
    $i('pa-x-add').onclick = function () { X.bills = readBills(); X.bills.push({}); drawBills(); };
    $i('pa-x').addEventListener('input', function (e) { if (!e.target.closest('#pa-x-bills')) return; var r = e.target.closest('tr'); var net = r.querySelector('.pab-net'); if (net) net.textContent = inr(n(r.querySelector('.pab-amt').value) - n(r.querySelector('.pab-tds').value) - n(r.querySelector('.pab-oth').value)); X.bills = readBills(); var tot = X.bills.reduce(function (s, b) { return s + n(b.amt) - n(b.tds) - n(b.oth); }, 0); var tt = $i('pa-x-tot'); if (tt && X.bills.length) tt.firstChild && (tt.innerHTML = 'Total net paid: <b>' + inr(tot) + '</b> <button type="button" class="btn btn-outline btn-sm" id="pa-x-use">Use as payment amount</button>'); var u = $i('pa-x-use'); if (u) u.onclick = function () { $i('pa-amount').value = tot.toFixed(2); }; });
    /* vendor → last used bank details */
    var v = $i('pa-vendor');
    if (v && !v.getAttribute('list')) {
      var names = {}; (DB.paymentAdvices || []).forEach(function (p) { if (p && p.vendorName) names[p.vendorName] = 1; }); (DB.vendors || []).forEach(function (p) { if (p && p.name) names[p.name] = 1; });
      v.setAttribute('list', 'pa-x-vendors'); v.insertAdjacentHTML('afterend', '<datalist id="pa-x-vendors">' + Object.keys(names).sort().map(function (k) { return '<option value="' + E(k) + '">'; }).join('') + '</datalist>');
      v.addEventListener('change', function () {
        var nm = v.value.trim().toLowerCase(); if (!nm) return;
        var last = (DB.paymentAdvices || []).filter(function (p) { return p && String(p.vendorName || '').trim().toLowerCase() === nm; })[0];
        var vd = (DB.vendors || []).filter(function (p) { return p && String(p.name || '').trim().toLowerCase() === nm; })[0] || {};
        var set = function (id, val) { var el = $i(id); if (el && !el.value && val) el.value = val; };
        if (last) { set('pa-bank', last.bankName); set('pa-acc', last.accountNo); set('pa-ifsc', last.ifsc); set('pa-branch', last.branch); set('pa-x-em', last.vendorEmail); set('pa-x-mo', last.vendorMobile); set('pa-x-ad', last.vendorAddr); }
        set('pa-x-em', vd.email); set('pa-x-mo', vd.phone); set('pa-x-ad', [vd.addr, vd.city].filter(Boolean).join(', '));
        if (last || vd.name) toast('Filled from ' + (last ? 'the last payment advice' : 'the vendor list') + ' — check the bank details');
      });
    }
  }
  setInterval(inject, 600);
  if (typeof savePaymentAdvice === 'function') {
    var oSave = savePaymentAdvice;
    savePaymentAdvice = window.savePaymentAdvice = function () {
      var extra = $i('pa-x') ? { bills: readBills(), paidFrom: ($i('pa-x-from') || {}).value || '', vendorEmail: ($i('pa-x-em') || {}).value.trim(), vendorMobile: ($i('pa-x-mo') || {}).value.trim(), vendorAddr: ($i('pa-x-ad') || {}).value.trim() } : null;
      var no = (($i('pa-no') || {}).value || '').trim(), r = oSave.apply(this, arguments);
      if (extra) { var tries = 0; (function put() { var rec = (DB.paymentAdvices || []).filter(function (x) { return x && x.adviceNo === no; })[0]; if (rec) { Object.assign(rec, extra); saveDB(); return; } if (tries++ < 40) setTimeout(put, 250); })(); }
      return r;
    };
  }

  /* ───────────── the document ───────────── */
  function docHtml(rec) {
    var co = coOf(rec), bills = (rec.bills || []).filter(function (b) { return b && (b.no || n(b.amt)); });
    var head = (typeof twLhHeaderHtml === 'function' && twLhHeaderHtml(co)) || (typeof generateCompanyLetterheadHeader === 'function' ? generateCompanyLetterheadHeader(co) : '<h2 style="text-align:center">' + E(co.name) + '</h2>');
    var foot = (typeof twLhFooterHtml === 'function' && twLhFooterHtml(co)) || '';
    var total = n(rec.amount), td = 'border:1px solid #94a3b8;padding:6px 8px;font-size:12px';
    var rows = bills.length ? bills.map(function (b, i) { return '<tr><td style="' + td + ';text-align:center">' + (i + 1) + '</td><td style="' + td + '">' + E(b.no || '—') + '</td><td style="' + td + '">' + E(b.date ? fd(b.date) : '—') + '</td><td style="' + td + ';text-align:right">' + inr(b.amt) + '</td><td style="' + td + ';text-align:right">' + (n(b.tds) ? inr(b.tds) : '—') + '</td><td style="' + td + ';text-align:right">' + (n(b.oth) ? inr(b.oth) : '—') + '</td><td style="' + td + ';text-align:right;font-weight:700">' + inr(n(b.amt) - n(b.tds) - n(b.oth)) + '</td></tr>'; }).join('')
      : '<tr><td style="' + td + ';text-align:center">1</td><td style="' + td + '" colspan="5">' + E(rec.category || 'Payment') + (rec.remarks ? ' — ' + E(rec.remarks) : '') + '</td><td style="' + td + ';text-align:right;font-weight:700">' + inr(total) + '</td></tr>';
    var billTot = bills.reduce(function (s, b) { return s + n(b.amt) - n(b.tds) - n(b.oth); }, 0);
    return '<div class="tw-pa-doc" style="font-family:Arial,Helvetica,sans-serif;color:#0f172a">' + head
      + '<div style="text-align:center;margin:6px 0 12px"><span style="display:inline-block;border:2px solid #0f172a;padding:4px 22px;font-weight:800;letter-spacing:2px;font-size:15px">PAYMENT ADVICE</span></div>'
      + '<div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:10px"><div><b>Advice No:</b> ' + E(rec.adviceNo) + '</div><div><b>Date:</b> ' + E(fd(rec.date)) + '</div></div>'
      + '<div style="font-size:12.5px;line-height:1.5;margin-bottom:10px"><div style="color:#475569;font-weight:700">To,</div><div style="font-weight:800">M/s. ' + E(rec.vendorName) + '</div>' + (rec.vendorAddr ? '<div>' + E(rec.vendorAddr) + '</div>' : '') + '</div>'
      + '<div style="font-size:12.5px;margin-bottom:10px"><b>Subject:</b> Payment of ' + inr(total) + ' by ' + E(rec.paymentMode || 'bank transfer') + (rec.utrNo ? ' (UTR ' + E(rec.utrNo) + ')' : '') + '</div>'
      + '<div style="font-size:12.5px;line-height:1.6;margin-bottom:10px">Dear Sir / Madam,<br>We have made the following payment to your account. Kindly acknowledge receipt and adjust it against the bill(s) mentioned below.</div>'
      + '<table style="width:100%;border-collapse:collapse;margin-bottom:6px"><tr style="background:#f1f5f9">' + ['#', 'Bill / Invoice No.', 'Bill date', 'Bill amount', 'TDS', 'Other ded.', 'Net paid'].map(function (h, i) { return '<th style="' + td + ';text-align:' + (i >= 3 ? 'right' : i === 0 ? 'center' : 'left') + '">' + h + '</th>'; }).join('') + '</tr>' + rows
      + '<tr><td colspan="6" style="' + td + ';text-align:right;font-weight:800">Total paid</td><td style="' + td + ';text-align:right;font-weight:800">' + inr(total) + '</td></tr></table>'
      + (bills.length && Math.abs(billTot - total) > 0.5 ? '<div style="font-size:11px;color:#b45309;margin-bottom:4px">Note: bills total ' + inr(billTot) + '; amount paid ' + inr(total) + '.</div>' : '')
      + '<div style="font-size:12.5px;margin-bottom:12px"><b>Amount in words:</b> ' + words(total) + '</div>'
      + '<table style="width:100%;border-collapse:collapse;margin-bottom:12px;font-size:12px">'
      + [['Payment mode', rec.paymentMode], ['UTR / Reference', rec.utrNo], ['Payment date', fd(rec.date)], ['Paid from', rec.paidFrom], ['Credited to', [rec.bankName, rec.accountNo ? 'A/c ' + mask(rec.accountNo) : '', rec.ifsc ? 'IFSC ' + rec.ifsc : '', rec.branch].filter(Boolean).join(' · ')], ['Vessel', rec.vessel && rec.vessel !== 'All Vessels / Office' ? (function () { try { return vname(rec.vessel); } catch (e) { return rec.vessel; } })() : ''], ['Purpose', rec.category]].filter(function (r) { return r[1]; }).map(function (r) { return '<tr><td style="' + td + ';background:#f8fafc;width:30%;font-weight:700">' + r[0] + '</td><td style="' + td + '">' + E(r[1]) + '</td></tr>'; }).join('') + '</table>'
      + (rec.remarks && bills.length ? '<div style="font-size:12px;margin-bottom:10px"><b>Remarks:</b> ' + E(rec.remarks) + '</div>' : '')
      + '<div style="display:flex;justify-content:flex-end;margin-top:18px"><div style="width:260px;text-align:center;font-size:12.5px"><div style="font-weight:700">For ' + E(co.name) + '</div><div class="tw-sign-slot" style="height:90px"></div><div style="border-top:1px solid #94a3b8;padding-top:4px;font-weight:700">Authorized Signatory' + (co.signName ? '<br><span style="font-weight:400">' + E(co.signName) + (co.signDesig ? ', ' + E(co.signDesig) : '') + '</span>' : '') + '</div></div></div>'
      + '<div style="font-size:10.5px;color:#64748b;margin-top:14px">This is a payment intimation. Please quote the advice number in any correspondence.</div>'
      + foot + '</div>';
  }
  window.openPaymentAdviceVoucher = function (id) {
    var rec = (DB.paymentAdvices || []).filter(function (x) { return x && x.id === id; })[0]; if (!rec) return;
    window.__twPaCur = id;
    var area = $i('pa-voucher-printable-area'); if (area) area.innerHTML = docHtml(rec);
    openModal('m-pa-view');
    var mv = $i('m-pa-view'); if (mv && !mv.querySelector('.tw-pa-share')) {
      var pb = [].filter.call(mv.querySelectorAll('button'), function (b) { return /print/i.test(b.textContent); })[0];
      if (pb) { pb.insertAdjacentHTML('beforebegin', '<button class="btn btn-outline tw-pa-share" onclick="twPaShare(\'wa\')">📲 WhatsApp</button><button class="btn btn-outline tw-pa-share" onclick="twPaShare(\'mail\')">✉ E-mail</button>'); }
    }
  };
  window.printPaymentAdviceVoucher = function () {
    var rec = (DB.paymentAdvices || []).filter(function (x) { return x && x.id === window.__twPaCur; })[0];
    var html = rec ? docHtml(rec) : (($i('pa-voucher-printable-area') || {}).innerHTML || '');
    var w = window.open('', '_blank', 'width=900,height=1000'); if (!w) { uiAlert('Allow pop-ups for this site to print.'); return; }
    w.document.open(); w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>Payment Advice ' + E(rec ? rec.adviceNo : '') + '</title><style>@page{size:A4;margin:12mm 14mm}body{margin:0;padding:10px;-webkit-print-color-adjust:exact;print-color-adjust:exact}@media print{body{padding:0}}</style></head><body>' + html + '</body></html>'); w.document.close();
    setTimeout(function () { try { w.print(); } catch (e) {} }, 500);
  };
  window.twPaShare = function (how) {
    var rec = (DB.paymentAdvices || []).filter(function (x) { return x && x.id === window.__twPaCur; })[0]; if (!rec) return;
    var co = coOf(rec), bills = (rec.bills || []).filter(function (b) { return b && (b.no || n(b.amt)); });
    var t = 'Dear Sir / Madam,\n\nPayment advice ' + rec.adviceNo + ' dated ' + fd(rec.date) + ':\n' + inr(rec.amount) + ' paid to M/s. ' + rec.vendorName + ' by ' + (rec.paymentMode || 'bank transfer') + (rec.utrNo ? ', UTR ' + rec.utrNo : '') + '.\n'
      + (bills.length ? 'Against bill(s): ' + bills.map(function (b) { return (b.no || '—') + (b.date ? ' (' + fd(b.date) + ')' : '') + ' ' + inr(n(b.amt) - n(b.tds) - n(b.oth)); }).join(', ') + '\n' : '')
      + 'Credited to ' + [rec.bankName, rec.accountNo ? 'A/c ' + mask(rec.accountNo) : ''].filter(Boolean).join(' ') + '.\n\nKindly acknowledge receipt.\n\nRegards,\n' + (co.signName ? co.signName + '\n' : '') + co.name;
    if (how === 'wa') window.open('https://wa.me/' + String(rec.vendorMobile || '').replace(/\D/g, '').replace(/^(\d{10})$/, '91$1') + '?text=' + encodeURIComponent(t), '_blank');
    else window.location.href = 'mailto:' + encodeURIComponent(rec.vendorEmail || '') + '?subject=' + encodeURIComponent('Payment advice ' + rec.adviceNo + ' — ' + co.name) + '&body=' + encodeURIComponent(t + '\n\n(The payment advice PDF is attached.)');
  };
})();
