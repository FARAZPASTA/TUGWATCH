/* ═══════════════════════════════════════════════════════════════════════
   9.72.1 — never lose entries silently
   When a list on this device can't reach the cloud (e.g. photos stored
   inside it made it too big), show a red bar to whoever is using the
   device — staff included — with what is stuck, and a button to send it
   now (moves the pictures to Storage, then saves). Before this, only the
   Master / Admin's device did the moving, so staff entries stayed only on
   their phone.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  var NAMES = { vehicles: 'Company Vehicles' };
  function nice(col) { if (NAMES[col]) return NAMES[col]; try { var pg = Object.keys(PAGE_HOOKS || {}).filter(function (p) { return String(p).toLowerCase() === String(col).toLowerCase(); })[0]; if (pg && PAGE_TITLES[pg]) return PAGE_TITLES[pg]; } catch (e) {} return col.replace(/([A-Z])/g, ' $1').replace(/^./, function (c) { return c.toUpperCase(); }); }
  function stuck() { try { return window.TWSync && TWSync.tooLarge ? Object.keys(TWSync.tooLarge() || {}) : []; } catch (e) { return []; } }
  window.twSendStuck = function () {
    var big = stuck(); if (!big.length) { toast('Everything is saved to the cloud ✓', 'var(--ok)'); return; }
    if (!navigator.onLine) { uiAlert('No internet here right now. Keep TugWatch open — it will send as soon as you are online.'); return; }
    if (typeof twMoveScan !== 'function' || typeof twMoveRun !== 'function') return;
    var keep = TW_MOVE_SKIP_KEYS; TW_MOVE_SKIP_KEYS = []; var items;
    try { items = twMoveScan().filter(function (x) { return big.indexOf(x.col) >= 0; }); } finally { TW_MOVE_SKIP_KEYS = keep; }
    if (!items.length) { try { TWSync.syncNow(); } catch (e) {} return; }
    twStorageCheck(true).then(function (ok) {
      if (!ok) { uiAlert('The file storage could not be reached. Keep TugWatch open and try again in a minute.'); return; }
      window.__twMoving = true; var b = $i('tw-unsent'); if (b) b.querySelector('span').textContent = '⏳ Sending — moving ' + items.length + ' picture(s) first… keep this open';
      twMoveRun(items).then(function (r) {
        window.__twMoving = false; try { TWSync.syncNow(); } catch (e) {}
        toast(r && r.moved ? '✅ Pictures moved — saving your entries to the cloud' : 'Saving…', 'var(--ok)');
        try { audit('Unsent entries rescued from this device: ' + big.map(nice).join(', '), 'var(--ok)'); } catch (e) {}
      }, function () { window.__twMoving = false; });
    });
  };
  setInterval(function () {
    if (!window.CU) return;
    var big = stuck(), b = $i('tw-unsent');
    if (!big.length) { if (b) b.remove(); return; }
    var txt = '⚠️ ' + big.map(nice).join(', ') + ': entries on this device are NOT in the cloud yet (pictures make the list too big). Keep TugWatch open and online. Do not log out or clear the browser.';
    if (!b) {
      b = document.createElement('div'); b.id = 'tw-unsent';
      b.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:16px;z-index:150500;max-width:min(760px,94vw);background:#991b1b;color:#fff;padding:10px 14px;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.3);font-size:13px;display:flex;gap:10px;align-items:center';
      b.innerHTML = '<span style="flex:1"></span><button class="btn btn-sm tw-ro-ok" style="background:#fff;color:#991b1b;font-weight:800;white-space:nowrap" onclick="twSendStuck()">Send now</button>';
      document.body.appendChild(b);
    }
    if (!window.__twMoving) { var s = b.querySelector('span'); if (s.textContent !== txt) s.textContent = txt; }
  }, 5000);
})();
