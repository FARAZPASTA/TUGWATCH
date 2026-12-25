/* ═══════════════════════════════════════════════════════════════════════
   Salary — one record of who was paid what
   TugWatch had three salary flows that did not know about each other:
     • Salary page payments (DB.salaries)
     • Crew Pay monthly sheet (DB.crewPay — days on board, extra, deduction)
     • "Send this month's list to admin" (DB.salaryRuns)
   Now: DB.salaries is the one record of payments. The sheet's "To be paid"
   is the amount everyone uses for that month; ticking Paid anywhere is seen
   everywhere; payments are matched by crew id (not by position in the list);
   crew bank details are read the same way everywhere.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function L(k) { return (window.DB && Array.isArray(DB[k]) ? DB[k] : []).filter(Boolean); }
  function U(s) { return String(s || '').toUpperCase().replace(/\s+/g, ' ').trim(); }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }

  /* bank details: crew records keep them as m.bank = {bank, acc, ifsc}; older ones as flat fields */
  window.twCrewBank = function (m) {
    m = m || {}; var b = m.bank && typeof m.bank === 'object' ? m.bank : {};
    return { bank: b.bank || b.name || (typeof m.bank === 'string' ? m.bank : '') || m.bankName || '', acc: String(b.acc || b.account || m.acNo || m.bankAc || m.account || m.accountNo || ''), ifsc: b.ifsc || m.ifsc || '', holder: b.holder || m.name || '' };
  };
  window.twCrewBankText = function (m) { var b = twCrewBank(m); return [b.bank, b.acc && 'A/c ' + b.acc, b.ifsc && 'IFSC ' + b.ifsc].filter(Boolean).join(' · '); };

  /* who is this payment for: crew id first, then exact name */
  function isFor(s, m) { if (!s || !m) return false; if (s.crewId) return s.crewId === m.id; return U(s.crewName) === U(m.name); }
  window.twSalFor = function (m, ym) { return L('salaries').filter(function (s) { return isFor(s, m) && (!ym || s.month === ym); }); };
  /* the month's amount from the Crew Pay sheet (null when the month is not saved) */
  window.twSalSheetPay = function (m, ym) {
    var sh = DB.crewPay && DB.crewPay[ym], r = sh && sh.rows && sh.rows[m.id];
    return r && r.pay != null && r.pay !== '' ? +r.pay : null;
  };
  function amountFor(m, ym) { var p = twSalSheetPay(m, ym); return p != null ? p : (Number(m.sal) || 0); }

  /* every payment gets the crew id, whoever made it (old ones too, when the name is unique) */
  function fillIds() {
    var n = 0, C = L('crew');
    L('salaries').forEach(function (s) {
      if (s.crewId) return;
      var hit = C.filter(function (m) { return U(m.name) === U(s.crewName); });
      if (hit.length === 1) { s.crewId = hit[0].id; n++; }
    });
    return n;
  }
  (function hook() {
    if (typeof window.saveDB !== 'function') return setTimeout(hook, 600);
    var o = window.saveDB; if (o.__sal) return;
    var w = function () { try { fillIds(); } catch (e) {} return o.apply(this, arguments); };
    Object.keys(o).forEach(function (k) { w[k] = o[k]; }); w.__sal = 1; window.saveDB = w; try { saveDB = w; } catch (e) {}
  })();

  /* "Send this month's list": amounts from the sheet, the right bank fields, payments matched by id */
  window.twSalDue = function (month) {
    return L('crew').filter(function (m) { return Number(m.sal) > 0 && !twSalFor(m, month).length && !(DB.crewPay && DB.crewPay[month] && DB.crewPay[month].rows && DB.crewPay[month].rows[m.id] && DB.crewPay[month].rows[m.id].paid); })
      .map(function (m) { return { crewId: m.id, crewName: m.name, vessel: m.vessel || '', rank: m.rank || m.role || '', amount: amountFor(m, month), fromSheet: twSalSheetPay(m, month) != null, bank: twCrewBankText(m), paid: false }; })
      .filter(function (i) { return i.amount > 0; });
  };
  try { twSalDue = window.twSalDue; } catch (e) {}

  /* "Pay all unpaid": same rules */
  window.processAllSalaries = function () {
    if (typeof hasPermission === 'function' && !hasPermission('finance_process')) { uiAlert('You do not have permission to process salaries.'); return; }
    var month = td().slice(0, 7); DB.salaries = DB.salaries || [];
    var due = twSalDue(month); if (!due.length) { uiAlert('Everyone with a salary is already paid for ' + month + '.'); return; }
    var total = due.reduce(function (s, i) { return s + i.amount; }, 0), sheet = due.some(function (i) { return i.fromSheet; });
    if (!confirm('Pay ' + due.length + ' unpaid crew for ' + month + '?\n\nTotal: ₹' + Math.round(total).toLocaleString('en-IN') + '\n' + (sheet ? '(Amounts from the Crew Pay sheet where it is saved; full monthly salary for the rest.)' : '(Full monthly salary — the Crew Pay sheet for ' + month + ' is not saved yet.)'))) return;
    due.forEach(function (i) { DB.salaries.push(meta({ id: uid(), crewId: i.crewId, crewName: i.crewName, vessel: i.vessel, month: month, gross: i.amount, deductions: 0, net: i.amount, mode: 'Bank Transfer', rem: 'Bulk run' + (i.fromSheet ? ' (Crew Pay sheet)' : ''), date: td() })); });
    try { renderSalary(); } catch (e) {}
    saveDB(); try { audit('Bulk salary processed: ' + due.length + ' crew for ' + month + ' — ₹' + Math.round(total).toLocaleString('en-IN'), 'var(--ok)'); } catch (e) {}
    toast(due.length + ' salaries processed for ' + month);
  };
  try { processAllSalaries = window.processAllSalaries; } catch (e) {}

  /* Salary payment form: show the sheet's amount for the chosen month */
  function formHint() {
    var cs = document.getElementById('sp-crew'), g = document.getElementById('sp-gross'); if (!cs || !g || !g.offsetParent) return;
    var m = (DB.crew || [])[parseInt(cs.value, 10)], mo = (document.getElementById('sp-month') || {}).value, el = document.getElementById('tw-sp-sheet'), h = '';
    if (m && mo) {
      var p = twSalSheetPay(m, mo), paid = twSalFor(m, mo);
      if (paid.length) h = '⚠️ Already paid for ' + mo + ': ₹' + paid.map(function (s) { return Math.round(+s.net || 0).toLocaleString('en-IN'); }).join(' + ');
      else if (p != null) h = '📅 Crew Pay sheet for ' + mo + ': <b>₹' + Math.round(p).toLocaleString('en-IN') + '</b> to be paid <button type="button" class="btn btn-ghost btn-sm" onclick="var g=document.getElementById(\'sp-gross\');g.value=' + p + ';g.dispatchEvent(new Event(\'input\',{bubbles:true}))">Use</button>';
    }
    if (!h) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'tw-sp-sheet'; el.style.cssText = 'font-size:12.5px;margin:4px 0 8px;padding:6px 9px;border-radius:8px;background:#e0f2fe;color:#075985'; (g.closest('.fg') || g).insertAdjacentElement('afterend', el); }
    if (el.__h !== h) { el.__h = h; el.innerHTML = h; }
  }
  try { TWUI.ensure('tw-sal-sheet', formHint); } catch (e) {}
})();
