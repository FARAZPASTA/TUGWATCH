/* ═══════════════════════════════════════════════════════════════════════
   9.86.1 — Search fix
   • Typing in the sidebar search box now opens the search window (before,
     it searched but never showed the results).
   • Every menu section you are allowed to open can be found by name,
     including new ones (Work Files, Access Map …) and sections inside
     collapsed menu groups.
   • Work files are searchable (job, vessel, company, port, reference).
═══════════════════════════════════════════════════════════════════════ */
(function () {
  function $i(id) { return document.getElementById(id); }
  var EXTRA_PAGES = [
    { name: 'Work Files', keywords: 'work file files mobilisation mobilization survey voyage permission registry registration transfer ownership letters forms pack application undertaking form a form 1 annexure delivery note no dues', icon: '📁', page: 'work-files', sub: 'Letters, forms and papers made for Mobilisation, Survey, Voyage, Registry and Transfer' },
    { name: 'Access Map', keywords: 'access map permissions rights who can see menu staff users grant', icon: '🔷', page: 'access-map', sub: 'Who can see and change each section' }
  ];

  function allowed(page) {
    try { if (typeof canAccessPage === 'function') return canAccessPage(page) !== false; } catch (e) {}
    return true;
  }

  /* Keep the page list complete: fixed extras + every menu item */
  function syncPages() {
    if (typeof SYSTEM_SEARCH_PAGES === 'undefined' || !Array.isArray(SYSTEM_SEARCH_PAGES)) return;
    var have = {};
    SYSTEM_SEARCH_PAGES.forEach(function (p) { if (p) have[p.page] = 1; });
    EXTRA_PAGES.forEach(function (p) { if (!have[p.page]) { SYSTEM_SEARCH_PAGES.push(p); have[p.page] = 1; } });
    document.querySelectorAll('.nav-item[data-page]').forEach(function (n) {
      var pg = n.getAttribute('data-page'); if (!pg || have[pg]) return;
      var name = (n.textContent || '').replace(/\s+/g, ' ').replace(/\s*\d+\s*$/, '').trim();
      var ic = (name.match(/^\p{Extended_Pictographic}\S*/u) || [''])[0];
      name = name.replace(/^\p{Extended_Pictographic}\S*\s*/u, '').trim(); if (!name) return;
      SYSTEM_SEARCH_PAGES.push({ name: name, keywords: name.toLowerCase() + ' ' + pg.replace(/-/g, ' '), icon: ic || '📂', page: pg, sub: 'Open section', _auto: 1 });
      have[pg] = 1;
    });
  }

  /* Hide sections the user may not open */
  if (typeof runGlobalSearch === 'function') {
    var oRun = runGlobalSearch;
    runGlobalSearch = window.runGlobalSearch = function (q) {
      try { syncPages(); } catch (e) {}
      var saved = null;
      try {
        if (typeof SYSTEM_SEARCH_PAGES !== 'undefined' && window.CU && !/master/i.test(CU.role || '')) {
          saved = SYSTEM_SEARCH_PAGES.slice();
          var keep = SYSTEM_SEARCH_PAGES.filter(function (p) { return p && allowed(p.page); });
          SYSTEM_SEARCH_PAGES.length = 0; keep.forEach(function (p) { SYSTEM_SEARCH_PAGES.push(p); });
          setTimeout(function () { SYSTEM_SEARCH_PAGES.length = 0; saved.forEach(function (p) { SYSTEM_SEARCH_PAGES.push(p); }); }, 600);
        }
      } catch (e) {}
      return oRun.apply(this, arguments);
    };
  }

  /* Work files in the record search */
  try {
    if (typeof TW_SEARCH_EXTRA !== 'undefined' && !TW_SEARCH_EXTRA.some(function (e) { return e[0] === 'workFiles'; })) {
      TW_SEARCH_EXTRA.push(['workFiles', 'work-files', '📁', 'Work file', function (r) {
        var W = window.TWWF || {}, J = (W.JOBS || {})[r.job] || {};
        var v = (DB.vessels || []).filter(function (x) { return x && x.id === r.vessel; })[0];
        return [(J.name || r.job || 'Work file') + ' — ' + ((v && v.name) || ''), (r.status || r.stage || '') + (r.created ? ' · ' + String(r.created).slice(0, 10) : '')];
      }]);
    }
  } catch (e) {}

  /* Sidebar and top-bar boxes: open the search window and keep typing there */
  function handOff(box) {
    var v = box.value; if (!v || typeof openSearchPanel !== 'function') return;
    box.value = ''; box.blur();
    openSearchPanel('');                       /* opens empty: nothing gets selected */
    var p = $i('global-search-input2'); if (!p) return;
    p.value = v; p.focus();
    try { p.setSelectionRange(v.length, v.length); } catch (e) {}
    runGlobalSearch(v);
  }
  function hook(id) {
    var s = $i(id); if (!s || s.__twHook) return; s.__twHook = 1;
    s.removeAttribute('oninput'); s.oninput = null;
    s.addEventListener('input', function () { handOff(s); });
    s.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); handOff(s); } });
  }
  if (typeof closeSearchPanel === 'function') {
    var oClose = closeSearchPanel;
    closeSearchPanel = window.closeSearchPanel = function () { var r = oClose.apply(this, arguments); var s = $i('sidebar-search-input'); if (s) s.value = ''; return r; };
  }
  function init() { hook('sidebar-search-input'); hook('global-search-input'); try { syncPages(); } catch (e) {} }
  init(); setTimeout(init, 1500); setInterval(init, 4000);
  window.twSearchSyncPages = syncPages;
})();
