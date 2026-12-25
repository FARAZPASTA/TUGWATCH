/* ═══════════════════════════════════════════════════════════════════════
   9.67 — Chat speed + always-live data
   • Enter sends at once: the message shows first, the heavy save of the
     whole database on this device runs a moment later, and the message is
     sent to the cloud straight away (no 0.4 s wait, no full scan first).
   • Chat stays at the bottom when new messages or photos arrive; if you
     have scrolled up to read old messages, it no longer pulls you away.
   • A page left open for hours, or a laptop that slept, reconnects by
     itself when you come back: fresh sign-in token, live feed restarted,
     anything waiting is sent. Live listeners that were cut off by the
     server are started again.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ───────────── 1. fast send ───────────── */
  var deferT = null, deferring = false;
  if (typeof saveDB === 'function') {
    var oSave = saveDB;
    saveDB = window.saveDB = function () {
      if (deferring) {
        if (deferT) clearTimeout(deferT);
        deferT = setTimeout(function () {
          deferT = null; try { oSave(); } catch (e) { console.warn('save', e); }
          try { TWSync.syncNow(['chatMessages']); } catch (e) {}
        }, 40);
        return;
      }
      return oSave.apply(this, arguments);
    };
  }
  if (typeof twChatSend === 'function') {
    var oSend = twChatSend;
    twChatSend = window.twChatSend = function () {
      stick = true; deferring = true;
      try { return oSend.apply(this, arguments); }
      finally { setTimeout(function () { deferring = false; }, 0); }
    };
  }

  /* ───────────── 2. stay at the bottom ───────────── */
  var stick = true;
  function box() { return document.getElementById('tw-chat-msgs'); }
  function atBottom(b) { return b.scrollHeight - b.scrollTop - b.clientHeight < 90; }
  function toBottom(b) { b.scrollTop = b.scrollHeight; }
  document.addEventListener('scroll', function (e) { var b = box(); if (b && e.target === b) stick = atBottom(b); }, true);
  if (typeof renderChatPage === 'function') {
    var oR = renderChatPage;
    renderChatPage = window.renderChatPage = function () {
      var b0 = box(), was = b0 ? b0.scrollTop : 0, conv0 = window.__twChatConvShown;
      var r = oR.apply(this, arguments);
      var b = box(); if (!b) return r;
      var same = conv0 === (window.__twChatConv || 'ALL'); window.__twChatConvShown = window.__twChatConv || 'ALL';
      if (!same) stick = true;
      if (stick) toBottom(b); else b.scrollTop = was;
      [].forEach.call(b.querySelectorAll('img'), function (im) { if (!im.complete) im.addEventListener('load', function () { if (stick) toBottom(b); }, { once: true }); });
      return r;
    };
  }

  /* ───────────── 3. reconnect after idle / sleep ───────────── */
  function fbDb() { return typeof FB_DB !== 'undefined' && FB_DB ? FB_DB : null; }
  var hiddenAt = 0, lastKick = 0;
  function kick(why) {
    var db = fbDb(); if (!db || !window.CU) return;
    if (Date.now() - lastKick < 15000) return; lastKick = Date.now();
    var go = function () {
      try { if (db.goOffline && db.goOnline) { db.goOffline(); setTimeout(function () { try { db.goOnline(); } catch (e) {} }, 300); } } catch (e) {}
      setTimeout(function () { try { TWSync.syncNow([]); } catch (e) {} try { if (typeof twChatBadge === 'function') twChatBadge(); } catch (e) {} }, 2500);
    };
    try {
      var u = typeof FB_AUTH !== 'undefined' && FB_AUTH && FB_AUTH.currentUser;
      if (u && u.getIdToken) u.getIdToken(true).then(go, go); else go();
      try { if (typeof twRootKeeper === 'function' && !window.__twKeeperLive) twRootKeeper(true); } catch (e) {}
    } catch (e) { go(); }
    try { console.info('TugWatch: reconnecting live data (' + why + ')'); } catch (e) {}
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    /* 9.99.29: the live link mends itself; pulling it down and up re-downloaded every list and froze the app for seconds on coming back.
       Now: only if it is really cut (checked 6 s after coming back). */
    if (hiddenAt && Date.now() - hiddenAt > 60000) { var away = Math.round((Date.now() - hiddenAt) / 60000); setTimeout(function () { if (!document.hidden && (offSince && Date.now() - offSince > 5000 || window.__twKeeperLive === false)) kick('back after ' + away + ' min'); }, 6000); }
    hiddenAt = 0;
  });
  window.addEventListener('online', function () { kick('internet back'); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) kick('page restored'); });
  /* sleep detector: if the 20 s timer fires much later than it should, the computer slept */
  var tick = Date.now();
  setInterval(function () { var now = Date.now(); if (now - tick > 300000) setTimeout(function () { if (offSince || window.__twKeeperLive === false) kick('woke from sleep'); }, 8000); tick = now; }, 20000);
  /* watchdog: online but not connected to the cloud for 45 s → reconnect */
  var offSince = 0, watching = false;
  setInterval(function () {
    var db = fbDb(); if (!db || !window.CU) return;
    if (!watching) {
      watching = true;
      try { db.ref('.info/connected').on('value', function (s) { offSince = s.val() ? 0 : (offSince || Date.now()); }); } catch (e) {}
    }
    if (offSince && navigator.onLine !== false && Date.now() - offSince > 45000 && !document.hidden) { offSince = Date.now(); kick('not connected'); }
  }, 10000);

  /* ───────────── 4. listeners cut off by the server start again ───────────── */
  try {
    var Ref = window.firebase && firebase.database && firebase.database.Reference;
    if (Ref && Ref.prototype && Ref.prototype.on && !Ref.prototype.__twOn) {
      var oOn = Ref.prototype.on;
      Ref.prototype.__twOn = true;
      Ref.prototype.on = function (ev, cb, cancel, ctx) {
        var ref = this, tries = 0;
        if (typeof cancel === 'function' || (cancel && typeof cancel === 'object')) return oOn.apply(this, arguments);
        var onCancel = function (err) {
          console.warn('Live listener stopped for ' + ref.toString().replace(/^https?:\/\/[^/]+/, '') + ':', err && (err.code || err.message));
          if (tries++ > 20) return;
          setTimeout(function () {
            var tok = typeof FB_AUTH !== 'undefined' && FB_AUTH && FB_AUTH.currentUser;
            var again = function () { try { oOn.call(ref, ev, cb, onCancel); } catch (e) {} };
            if (tok && tok.getIdToken) tok.getIdToken(true).then(again, again); else again();
          }, Math.min(60000, 3000 * tries));
        };
        return oOn.call(this, ev, cb, onCancel);
      };
    }
  } catch (e) {}
})();

/* 9.67 — Oil Record Book / VTMS / checklist forms: the vessel list was filled
   once at page load (before vessels arrive from the cloud), so it stayed
   empty. Fill it every time the form opens. */
(function () {
  'use strict';
  var IDS = { 'orb-vessel': 'orb-vessel-filter', 'vtms-vessel': '', 'chk-vessel': '' };
  function fill() {
    var V = (DB.vessels || []).filter(function (v) { return v && v.id && !v.deleted && !v._deleted; });
    Object.keys(IDS).forEach(function (id) {
      var s = document.getElementById(id); if (!s) return;
      var cur = s.value || (IDS[id] && (document.getElementById(IDS[id]) || {}).value) || '';
      var have = [].map.call(s.options, function (o) { return o.value; }).filter(Boolean).join('|');
      if (have === V.map(function (v) { return v.id; }).join('|') && s.value) return;
      s.innerHTML = '<option value="">— Select vessel —</option>' + V.map(function (v) { return '<option value="' + String(v.id).replace(/"/g, '&quot;') + '">' + String(v.name || v.id).replace(/</g, '&lt;') + '</option>'; }).join('');
      if (cur && V.some(function (v) { return v.id === cur; })) s.value = cur; else if (V.length === 1) s.value = V[0].id;
    });
  }
  if (typeof openModal === 'function') {
    var oO = openModal;
    openModal = window.openModal = function (id) { var r = oO.apply(this, arguments); try { if (/m-orb|vtms|chk|checklist/i.test(String(id))) fill(); } catch (e) {} return r; };
  }
  document.addEventListener('focusin', function (e) { if (e.target && IDS.hasOwnProperty(e.target.id)) fill(); }, true);
  document.addEventListener('mousedown', function (e) { if (e.target && IDS.hasOwnProperty(e.target.id)) fill(); }, true);
  setInterval(function () { var m = document.getElementById('m-orb-entry'); if (m && m.classList.contains('on')) fill(); }, 1500);
})();
