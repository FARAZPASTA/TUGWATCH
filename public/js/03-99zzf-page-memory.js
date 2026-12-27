/* ═══════════════════════════════════════════════════════════════════════
   ⚡ Pages come back instantly (9.99.46)
   Going back to a page you opened before used to build it again from
   scratch. Now, when you open a page from the menu and nothing has been
   saved or synced since it was last built (same day, same person, same
   screen size, less than 5 minutes ago), the page already built is shown
   as it was — filters and scroll position included.
   Anything that changed the data → the page is built fresh, as before.
   Filters, searches and buttons on a page always redraw it as before.
   Master ⚙: masterConfig.pageMemory === false turns this off.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var NAV = null, LAST = {}, MAXAGE = 300000, STAT = window.__twPageMem = { hit: 0, miss: 0 };
  var SKIP = /^(nautiq|cash-vouchers|daily-report|godpanel|users|backup|speed-check)$/;
  function on() { try { return !(DB.masterConfig && DB.masterConfig.pageMemory === false); } catch (e) { return true; } }
  function key() {
    var d = new Date(), u = window.CU ? (CU.username || CU.name || '') : '';
    return (window.__twDataRev || 0) + '|' + d.getFullYear() + d.getMonth() + d.getDate() + '|' + u + '|' + (window.innerWidth <= 768 ? 'p' : 'd');
  }
  window.twPageForget = function (p) { if (p) delete LAST[p]; else LAST = {}; };
  try { TWBus.on('data', function () { /* key changes by itself; nothing to do */ }); } catch (e) {}

  function wrapNav() {
    var o = window.showPage; if (typeof o !== 'function' || o.__twMem) return;
    var w = function (p) { var prev = NAV; NAV = String(p || ''); try { return o.apply(this, arguments); } finally { NAV = prev; } };
    w.__twMem = 1; Object.keys(o).forEach(function (k) { if (!(k in w)) w[k] = o[k]; });
    window.showPage = w; try { showPage = w; } catch (e) {}
  }
  function wrapHooks() {
    if (typeof PAGE_HOOKS === 'undefined') return;
    Object.keys(PAGE_HOOKS).forEach(function (p) {
      if (SKIP.test(p)) return;
      var name = PAGE_HOOKS[p], f = window[name]; if (typeof f !== 'function' || f.__twMem) return;
      var g = function () {
        if (NAV === p && on() && !arguments.length) {
          var el = document.getElementById('p-' + p), L = LAST[p];
          if (L && L.k === key() && Date.now() - L.t < MAXAGE && el && el.children.length && !el.querySelector('.tw-skel,.skeleton')) { STAT.hit++; return; }
        }
        STAT.miss++;
        var r = f.apply(this, arguments);
        LAST[p] = { k: key(), t: Date.now() };
        return r;
      };
      g.__twMem = 1; Object.keys(f).forEach(function (k) { if (!(k in g)) g[k] = f[k]; });
      window[name] = g; try { if (typeof window[name] === 'function') { /* global function name points at window property */ } } catch (e) {}
    });
  }
  /* other add-ons replace page functions for a few seconds after load — keep re-applying until things settle */
  var n = 0, t = setInterval(function () { wrapNav(); wrapHooks(); if (++n > 20) clearInterval(t); }, 1000);
  window.addEventListener('load', function () { setTimeout(function () { wrapNav(); wrapHooks(); }, 1500); });
})();
