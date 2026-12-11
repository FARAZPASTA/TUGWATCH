/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.36.0 — section rights for staff, chat minimise, who is online
   • Staff who were given a section (e.g. Company Vehicles for MAHEBOOB) now see that section's
     "Add" button. Before, buttons marked for admins stayed hidden even when access was given.
     (Add and edit only — deleting still needs the delete right or an admin.)
   • Who is online: 🟢 next to people who have TugWatch open right now; in a conversation the
     top line says "Online" or "Last seen …". Everyone / Admins show who is online.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var esc = function (s) { return typeof twEsc === 'function' ? twEsc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var me = function () { try { return typeof twMe === 'function' ? twMe() : String((CU && (CU.username || CU.name)) || '').toUpperCase(); } catch (e) { return ''; } };
  function boss() { return !!(window.CU && /master|admin/i.test(CU.role || '')); }

  /* ───────────── 1. rights → buttons ───────────── */
  function rightsFor(page) {
    if (!window.CU || boss()) return null;
    var r = typeof twAccRights === 'function' ? twAccRights(page) : null;
    if (r) return r;
    var perms = Array.isArray(CU.permissions) ? CU.permissions : [];
    if (CU.role === 'staff' && perms.indexOf(page) >= 0) return { v: 1, a: 1, e: 1, d: 0 };
    return null;
  }
  window.twRightsFor = rightsFor;
  function applyButtons() {
    if (!window.CU || boss()) return;
    var pg = document.querySelector('.page.on'); if (!pg || !pg.id) return;
    var page = pg.id.replace(/^p-/, ''), r = rightsFor(page); if (!r) return;
    if (document.body.classList.contains('tw-ro')) return;            /* read-only account: leave hidden */
    pg.querySelectorAll('.admin-only').forEach(function (el) {
      if (el.classList.contains('page')) return;
      var oc = (el.getAttribute('onclick') || '') + ' ' + el.textContent;
      var isDel = /del|remove|🗑/i.test(oc), isEdit = /edit|✏/i.test(oc);
      var ok = isDel ? !!r.d : isEdit ? !!(r.e || r.a) : !!r.a;
      if (ok) { if (el.style.display === 'none') el.style.display = ''; el.classList.add('tw-ro-ok'); el.classList.remove('admin-only'); el.classList.add('tw-was-admin-only'); }
    });
  }
  window.twApplyRightsButtons = applyButtons;
  if (typeof showPage === 'function') {
    var oSP = showPage;
    showPage = window.showPage = function () { var res = oSP.apply(this, arguments); try { applyButtons(); } catch (e) {} setTimeout(function () { try { applyButtons(); } catch (e) {} }, 300); return res; };
  }
  /* the vehicle form itself: staff with the right may save */
  ['saveVehicle'].forEach(function (fn) {
    var o = window[fn]; if (typeof o !== 'function' || o.__twR) return;
    var w = window[fn] = function () {
      var r = rightsFor('vehicles');
      if (window.CU && !boss() && !r) { (window.uiAlert || alert)('You do not have access to Company Vehicles. Ask the Master Admin.'); return; }
      return o.apply(this, arguments);
    };
    w.__twR = 1; try { eval(fn + ' = window[fn]'); } catch (e) {}
  });

  /* ───────────── 2. chat window top bar ───────────── */
  var st = document.createElement('style');
  st.textContent = '#tw-chat-panel #p-chat{position:relative!important;top:auto!important;left:auto!important;inset:auto!important}#tw-chat-panel .tw-cp-hdr{flex-shrink:0;position:relative;z-index:2}'
    + '#tw-chat-panel.tw-min{height:auto!important;bottom:96px}#tw-chat-panel.tw-min>*:not(.tw-cp-hdr),#tw-chat-panel.tw-min #p-chat{display:none!important}#tw-chat-panel.tw-min .tw-cp-hdr{cursor:pointer}'
    + '.tw-on-dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:#22c55e;margin-right:5px;vertical-align:middle;box-shadow:0 0 0 2px rgba(34,197,94,.25)}'
    + '.tw-seen{font-size:11px;font-weight:500;opacity:.8;margin-left:8px}';
  document.head.appendChild(st);
  function addMin() {}

  /* ───────────── 3. who is online ───────────── */
  var P = window.__twPresence = window.__twPresence || {}, started = false, beat = null;
  var ONLINE_MS = 150000;
  function isOnline(u) { var x = P[String(u || '').toUpperCase()]; return !!(x && x.at && Date.now() - x.at < ONLINE_MS && !(x.off && x.off >= x.at)); }
  function lastSeen(u) {
    var x = P[String(u || '').toUpperCase()]; if (!x || !x.at) return 'Not seen yet';
    if (isOnline(u)) return 'Online';
    var t = Math.max(x.at || 0, x.off || 0), d = Date.now() - t, m = Math.round(d / 60000);
    var when = m < 1 ? 'just now' : m < 60 ? m + ' min ago' : (new Date(t).toDateString() === new Date().toDateString() ? 'today ' + new Date(t).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : new Date(t).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }));
    return 'Last seen ' + when;
  }
  window.twIsOnline = isOnline; window.twLastSeen = lastSeen;
  function ref(path) { try { return window.FB_DB && FB_DB.ref ? FB_DB.ref(path) : null; } catch (e) { return null; } }
  function start() {
    if (started || !window.CU || !me()) return; var root = ref('tugwatch_meta/presence'); if (!root) return;
    started = true;
    var mine = ref('tugwatch_meta/presence/' + me().replace(/[.#$\/\[\]]/g, '_'));
    var send = function () { if (!window.CU) return; try { mine.update({ at: Date.now(), name: CU.name || me(), role: CU.role || '' }); } catch (e) {} };
    send(); beat = setInterval(send, 60000);
    try { if (mine.onDisconnect) mine.onDisconnect().update({ off: (window.firebase && firebase.database && firebase.database.ServerValue) ? firebase.database.ServerValue.TIMESTAMP : Date.now() }); } catch (e) {}
    document.addEventListener('visibilitychange', function () { if (!document.hidden) send(); });
    try {
      root.on('value', function (s) {
        var v = (s && s.val && s.val()) || {}; Object.keys(P).forEach(function (k) { delete P[k]; });
        Object.keys(v).forEach(function (k) { P[k.toUpperCase()] = v[k]; });
        refreshChat();
      });
    } catch (e) {}
    window.addEventListener('beforeunload', function () { try { mine.update({ off: Date.now() }); } catch (e) {} });
  }
  /* sign out: say goodbye */
  if (typeof doLogout === 'function') { var oLo = doLogout; doLogout = window.doLogout = function () { try { var r = ref('tugwatch_meta/presence/' + me()); if (r) r.update({ off: Date.now() }); } catch (e) {} clearInterval(beat); started = false; return oLo.apply(this, arguments); }; }
  setInterval(function () { if (window.CU && !started) start(); }, 3000);

  /* conversation names get a green dot; the open conversation shows Online / Last seen */
  if (typeof twConvName === 'function') {
    var oName = twConvName;
    twConvName = window.twConvName = function (k) {
      var n = oName.apply(this, arguments);
      if (k && k.indexOf('DM:') === 0) { var p = k.slice(3).split('|'), other = p[0] === me() ? p[1] : (p[1] === me() ? p[0] : null); if (other && isOnline(other)) n = '🟢 ' + n; }
      return n;
    };
  }
  function others(k) {
    if (k === 'ALL' || k === 'ADMINS') {
      var on = Object.keys(P).filter(function (u) { return u !== me() && isOnline(u) && (k === 'ALL' || /master|admin/.test(P[u].role || '')); });
      return on.length ? '<span class="tw-seen"><span class="tw-on-dot"></span>' + on.length + ' online: ' + esc(on.map(function (u) { return P[u].name || u; }).join(', ')) + '</span>' : '<span class="tw-seen">nobody else online</span>';
    }
    var p = k.slice(3).split('|'), o = p[0] === me() ? p[1] : (p[1] === me() ? p[0] : null); if (!o) return '';
    return '<span class="tw-seen">' + (isOnline(o) ? '<span class="tw-on-dot"></span>Online' : esc(lastSeen(o))) + '</span>';
  }
  function decorate() {
    var host = document.getElementById('p-chat'); if (!host) return;
    var hdr = host.querySelector('.tw-chat-main > div'); if (!hdr) return;
    var old = hdr.querySelector('.tw-seen'); if (old) old.remove();
    var html = others(window.__twChatConv || 'ALL'); if (!html) return;
    var span = hdr.querySelector('span[style*="float:right"]');
    if (span) span.insertAdjacentHTML('beforebegin', html); else hdr.insertAdjacentHTML('beforeend', html);
  }
  function refreshChat() {
    var p = document.getElementById('tw-chat-panel'), open = (p && p.classList.contains('on')) || ((document.querySelector('.page.on') || {}).id === 'p-chat');
    if (!open) return;
    var inp = document.getElementById('tw-chat-input'); if (inp && document.activeElement === inp) { decorate(); return; }  /* never redraw while typing */
    try { renderChatPage(); } catch (e) {}
  }
  if (typeof renderChatPage === 'function') {
    var oR = renderChatPage;
    renderChatPage = window.renderChatPage = function () { var r = oR.apply(this, arguments); try { decorate(); addMin(); } catch (e) {} return r; };
  }
  /* "last seen" changes with time even when nobody writes */
  setInterval(function () { try { decorate(); } catch (e) {} }, 30000);
})();
