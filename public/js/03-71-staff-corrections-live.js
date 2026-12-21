/* ═══════════════════════════════════════════════════════════════════════
   9.64 — Corrections for everyone + live updates for the newer sections
   • The 🖍 Corrections button was placed next to the Approvals button, which
     staff do not have — so staff never had the button: they saw the pop-up
     once and could not find the correction again, and could not mark
     anything themselves. Now every user has the button (top bar; in the
     phone menu too), and a yellow strip on top of the page stays until
     the corrections waiting for them are dealt with.
   • Corrections, trips, couriers, crew pay, challans and the other newer
     lists now update live on every device (before, some only arrived after
     signing in again).
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function me() { return String((window.CU && (CU.username || CU.name)) || '').toUpperCase(); }

  /* the button for everyone */
  function place() {
    if (!window.CU) return;
    var b = $i('tw-crx-btn');
    if (!b) {
      var chip = $i('tw-sync-chip'), bar = chip && chip.parentNode;
      if (!bar) return;
      b = document.createElement('button'); b.id = 'tw-crx-btn'; b.className = 'btn btn-outline btn-sm tw-ro-ok'; b.style.marginRight = '6px';
      b.onclick = function () { twCrxList(); };
      var ap = $i('tw-ap-btn') || $i('tw-rq-btn');
      bar.insertBefore(b, ap ? ap.nextSibling : chip);
    }
    /* phone menu */
    var mx = $i('tw-mob-extra');
    if (mx && !$i('tw-crx-mob')) { var m = document.createElement('button'); m.id = 'tw-crx-mob'; m.innerHTML = '🖍 Corrections'; m.onclick = function () { try { twCrxList(); } catch (e) {} }; mx.appendChild(m); }
  }
  setInterval(place, 1500);
  var st = document.createElement('style'); st.textContent = '@media (max-width:768px){#tw-crx-btn{display:inline-flex!important}}'
    + '#tw-crx-strip{background:#fef9c3;border:1px solid #fde047;color:#713f12;border-radius:10px;padding:8px 12px;margin:0 0 10px;font-size:13px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}'
    + '#tw-crx-strip button{margin-left:auto}';
  document.head.appendChild(st);

  /* the strip: stays while something waits for me */
  setInterval(function () {
    if (!window.CU) return;
    var L = (DB.corrections || []).filter(function (c) { return c && ((c.status === 'open' && (c.to === me() || (!c.to && c.by !== me()))) || (c.status === 'fixed' && c.by === me())); });
    var pg = document.querySelector('.page.on'); if (!pg) return;
    var s = $i('tw-crx-strip');
    if (!L.length) { if (s) s.remove(); return; }
    var fix = L.filter(function (c) { return c.status === 'open'; }), chk = L.length - fix.length;
    var txt = '🖍 ' + (fix.length ? '<b>' + fix.length + '</b> correction' + (fix.length > 1 ? 's' : '') + ' waiting for you' : '') + (fix.length && chk ? ' · ' : '') + (chk ? '<b>' + chk + '</b> fixed — please check' : '')
      + (fix[0] ? ' <span style="opacity:.8">— latest: "' + String(fix[0].note).replace(/[<>&]/g, '').slice(0, 60) + '" (' + (fix[0].pageTitle || fix[0].page) + ')</span>' : '');
    if (!s || s.parentNode !== pg) { if (s) s.remove(); s = document.createElement('div'); s.id = 'tw-crx-strip'; pg.insertBefore(s, pg.firstChild); }
    if (s.getAttribute('data-t') !== txt) { s.setAttribute('data-t', txt); s.innerHTML = '<span>' + txt + '</span><button class="btn btn-sm btn-primary tw-ro-ok" onclick="twCrxList()">Open</button>'; }
  }, 2000);

  /* live listeners for the newer lists (attach once, after sign-in) */
  var COLS = ['corrections', 'tripRegister', 'tripLists', 'courierLog', 'courierLists', 'crewPay', 'transferTargets', 'challanLists', 'vesselItems', 'matLists', 'tankLevels', 'dupIgnore', 'fileHashes', 'officeStaff', 'safetyItems', 'engModels', 'engParts', 'engBreakdowns'];
  var on = {};
  setInterval(function () {
    if (!window.CU || typeof FB_DB === 'undefined' || !FB_DB || typeof TWSync === 'undefined' || !TWSync.applyIncoming) return;
    COLS.forEach(function (col) {
      if (on[col]) return; on[col] = 1;
      try {
        (window.twFbWatch ? function (c, f, e) { return twFbWatch(c, f, e, true); } : function (c, f, e) { return FB_DB.ref('tugwatch/' + c).on('value', f, e); })(col, function (s) {
          var before = TWSync.hashOf ? TWSync.hashOf(DB[col]) : JSON.stringify(DB[col] || null);
          try { TWSync.applyIncoming(col, s.val()); } catch (e) { return; }
          var after = TWSync.hashOf ? TWSync.hashOf(DB[col]) : JSON.stringify(DB[col] || null);
          if (after === before) return;
          try { var pg = document.querySelector('.page.on'), p = pg && pg.id.replace(/^p-/, ''), h = typeof PAGE_HOOKS !== 'undefined' && PAGE_HOOKS[p]; if (h && typeof window[h] === 'function' && !document.querySelector('.overlay.on, #twmf, #tw-trip, #tw-crx, #tw-cour')) window[h](); } catch (e) {}
        }, function () {});
      } catch (e) {}
    });
  }, 2500);
})();
