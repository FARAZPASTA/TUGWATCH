/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.32.6 — data guards
   HSD / fuel: when the last trip of a day is deleted, the cloud drops the empty list and the day
   comes back without “trips” — pages then crashed (“d.trips is undefined”). Every day entry now
   always has a trips list, whatever the cloud sends.
   ═══════════════════════════════════════════════════════════════════════ */
function twHsdFix() {
  var H = window.DB && DB.hsd; if (!H || typeof H !== 'object') return;
  Object.keys(H).forEach(function (k) {
    var e = H[k]; if (!e || typeof e !== 'object') return;
    if (!Array.isArray(e.trips)) e.trips = e.trips && typeof e.trips === 'object' ? Object.keys(e.trips).map(function (i) { return e.trips[i]; }).filter(Boolean) : [];
    e.trips.forEach(function (t) { if (t && typeof t === 'object') { t.me = t.me || {}; t.dg = t.dg || {}; t.hsd = t.hsd || {}; } });
  });
}
window.twHsdFix = twHsdFix;
(function () {
  ['showPage', 'go', 'renderHSD', 'renderHSDBalance', 'renderDashboard', 'renderRunningHours', 'renderAlertTicker'].forEach(function (n) {
    var o = window[n]; if (typeof o !== 'function') return;
    window[n] = function () { try { twHsdFix(); } catch (e) {} return o.apply(this, arguments); };
    try { eval(n + ' = window[n]'); } catch (e) {}
  });
  setInterval(function () { try { twHsdFix(); } catch (e) {} }, 1500);
})();
