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
  /* Company Vehicles: vehicles the Activity Log says were added, but which are not in the list */
  function missingVehicles() {
    var have = {}; (DB.vehicles || []).filter(Boolean).forEach(function (v) { have[String(v.regNo || '').toUpperCase().replace(/\s+/g, '')] = 1; });
    var out = {}, del = {};
    [].concat(DB.activityLog || [], DB.log || []).filter(Boolean).forEach(function (e) {
      var m = /Vehicle (added|updated|deleted|removed)\s*:?\s*(.+)$/i.exec(String(e.msg || '')); if (!m) return;
      var reg = m[2].trim().toUpperCase().replace(/\s+/g, ''), at = e.ts || e.time || e.at || e.date || '';
      if (/deleted|removed/i.test(m[1])) { del[reg] = 1; return; }
      if (have[reg]) return;
      if (!out[reg] || String(at) > String(out[reg].at)) out[reg] = { reg: m[2].trim(), by: e.by || '', at: at };
    });
    return Object.keys(out).filter(function (k) { return !del[k]; }).map(function (k) { return out[k]; });
  }
  window.twMissingVehicles = missingVehicles;
  setInterval(function () {
    var p = $i('p-vehicles'); if (!p || !p.classList.contains('on') || !window.CU) return;
    var L = missingVehicles(), box = $i('tw-vmiss');
    if (!L.length) { if (box) box.remove(); return; }
    var who = {}; L.forEach(function (x) { if (x.by) who[x.by] = 1; });
    var html = '<div style="font-weight:800;font-size:14px;margin-bottom:4px">⚠️ ' + L.length + ' vehicle' + (L.length > 1 ? 's were' : ' was') + ' added on another device but never reached the cloud</div>'
      + '<div style="font-size:12.5px;margin-bottom:8px">They are most likely still saved on the device of <b>' + E(Object.keys(who).join(', ') || 'the person who added them') + '</b>. Ask them to open TugWatch (version 9.72.1 or newer) on that same phone / computer and browser, online, and press <b>Send now</b> on the red bar. Do not clear that browser or log out there.</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap">' + L.map(function (x) { return '<span class="chip chip-warn" title="' + E((x.by ? 'by ' + x.by : '') + (x.at ? ' · ' + x.at : '')) + '">🚗 ' + E(x.reg) + (x.by ? ' · ' + E(x.by) : '') + '</span>'; }).join('') + '</div>';
    if (!box) { box = document.createElement('div'); box.id = 'tw-vmiss'; box.className = 'data-card'; box.style.cssText = 'padding:14px 16px;border-left:4px solid #d97706;background:#fffbeb;color:#78350f;margin-bottom:12px'; var hd = p.querySelector('.page-hdr') || p.firstElementChild; if (hd && hd.nextSibling) p.insertBefore(box, hd.nextSibling); else p.insertBefore(box, p.firstChild); }
    if (box.dataset.sig !== html) { box.dataset.sig = html; box.innerHTML = html; }
  }, 2000);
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
