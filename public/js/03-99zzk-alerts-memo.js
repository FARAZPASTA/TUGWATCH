/* ═══════════════════════════════════════════════════════════════════════
   🔔 Alert list worked out once, reused (9.99.48)
   The alert list (certificates, fuel logs, permits, …) is built by 12
   add-ons stacked on each other, and about 15 places asked for it — some
   every second. A Firefox recording showed this as the second biggest cause
   of freezes. Now the list is worked out once and reused until:
   • anything is saved or arrives from the cloud,
   • you click or tap anything (so acknowledging an alert shows at once),
   • the day changes, or 30 seconds pass.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var C = { r: -1, t: 0, d: '', c: -1, v: null }, clicks = 0;
  document.addEventListener('click', function () { clicks++; }, true);
  document.addEventListener('keyup', function (e) { if (e.key === 'Enter') clicks++; }, true);
  function wrap() {
    var f = window.twAlertItems; if (typeof f !== 'function' || f.__twMemo) return;
    var g = function () {
      if (arguments.length) return f.apply(this, arguments);
      var rv = window.__twDataRev || 0, now = Date.now(), dd = new Date().toDateString();
      if (C.v && C.r === rv && C.d === dd && C.c === clicks && now - C.t < 30000) return C.v.slice();
      var v = f.apply(this, arguments) || [];
      C = { r: rv, t: Date.now(), d: dd, c: clicks, v: v }; return v.slice();
    };
    g.__twMemo = 1; Object.keys(f).forEach(function (k) { if (!(k in g)) g[k] = f[k]; });
    window.twAlertItems = g; try { twAlertItems = g; } catch (e) {}
  }
  /* other add-ons wrap twAlertItems in the first seconds — stay on the outside */
  var n = 0, t = setInterval(function () { wrap(); if (++n > 30) clearInterval(t); }, 1000);
  window.twAlertsFresh = function () { C.v = null; };
})();
