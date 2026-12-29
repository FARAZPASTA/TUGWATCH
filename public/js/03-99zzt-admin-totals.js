/* ═══════════════════════════════════════════════════════════════════════
   🔒 Money totals — Master & Admins only (9.99.53)
   Anyone can still enter a rate / cost on an item. What staff no longer see:
   • money summary tiles (any tile whose figure is in ₹, e.g. Total spend,
     Total dock spend, Total cost)
   • "Total" rows in ₹ at the bottom of tables
   • money reports: Vendor spend, Stock valuation, Financial P&L,
     Inter-company settlement, Drydock costs (Excel)
   • 9.99.66: Master Database Backup (all data, salaries included) and the
     Monthly Bunker & Fuel Log (diesel rates)
   Already admin-only before: 💰 Fuel cost, 📊 Cost per day, charter details.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function A() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin' || (typeof isTempMaster === 'function' && isTempMaster()))); }
  window.twSeesMoney = A;
  function no() { try { uiAlert('Money totals, cost reports and full backups are for the Master and Admins only.'); } catch (e) { alert('Admins only'); } }
  ['reportVendorSpend', 'reportStockValuation', 'reportFinancials', 'reportInterCompany', 'twExportDrydockXL', 'twDayCost', 'twFuelCost', 'exportFullDatabaseBackup', 'exportBunkerMonthlyXLSX'].forEach(function (f) {
    var t = setInterval(function () {
      var o = window[f]; if (typeof o !== 'function') return; clearInterval(t); if (o.__twA) return;
      window[f] = function () { if (!A()) return no(); return o.apply(this, arguments); }; window[f].__twA = 1;
    }, 500);
    setTimeout(function () { clearInterval(t); }, 30000);
  });
  var MONEY = /₹|\bRs\.?\s?\d|\bINR\b/;
  function sweep() {
    var on = !A(); document.documentElement.classList.toggle('tw-nomoney', on); if (!on) return;
    var pg = document.querySelector('.page.on') || document.body;
    pg.querySelectorAll('.kpi:not([data-twm])').forEach(function (k) {
      k.setAttribute('data-twm', '1'); var v = k.querySelector('.kpi-val'), l = (k.querySelector('.kpi-lbl') || {}).textContent || '';
      if ((v && MONEY.test(v.textContent)) || /spend|total cost|expense|fuel cost|amount|value/i.test(l)) k.classList.add('tw-money');
    });
    pg.querySelectorAll('tr:not([data-twm])').forEach(function (tr) {
      tr.setAttribute('data-twm', '1'); var c = [].filter.call(tr.cells, function (x) { return x.textContent.trim(); })[0];
      if (c && /^(grand\s+)?totals?:?$/i.test(c.textContent.trim()) && MONEY.test(tr.textContent)) tr.classList.add('tw-money');
    });
    pg.querySelectorAll('button[onclick]:not([data-twm])').forEach(function (b) {
      b.setAttribute('data-twm', '1');
      if (/reportVendorSpend|reportStockValuation|reportFinancials|reportInterCompany|twExportDrydockXL|exportFullDatabaseBackup|exportBunkerMonthlyXLSX/.test(b.getAttribute('onclick') || '')) (b.closest('.data-card') || b).classList.add('tw-money');
    });
  }
  try { TWUI.ensure('admin-money', sweep); } catch (e) { setInterval(sweep, 2000); }
  var st = document.createElement('style');
  st.textContent = 'html.tw-nomoney .tw-money{display:none!important}';
  document.head.appendChild(st);
})();
