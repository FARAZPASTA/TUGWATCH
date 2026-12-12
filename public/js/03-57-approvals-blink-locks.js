/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.47
   1. Approvals: Approve / Reject opened a browser pop-up (prompt). Firefox can be told to stop showing
      pop-ups for a site — after that the button did nothing at all. Now an in-app window: shows what
      is asked, what the person already has, lets you change the rights (View / Add / Edit …) and how
      long, then saves and checks it in the cloud.
   2. Less blinking: updates in the background (activity log, notifications, chat, presence…) no longer
      redraw the page you are on.
   3. Document Vault: vessel tabs slide with the mouse wheel / trackpad, by dragging, or with ‹ › buttons.
   4. Restrictions per company: 🔒 Restrict on a company in Letterhead, Signatures & Stamps and on the
      Company Document Vault — only Master, Admins and the people you tick can see that company's
      letterhead, stamps and documents. The separate "Signatures & Stamps" menu entry is removed
      (everything is in Letterhead, Signatures & Stamps).
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function boss() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin')); }
  function me() { try { return typeof twMe === 'function' ? twMe() : String(CU.username || '').toUpperCase(); } catch (e) { return ''; } }
  var ACTS = (typeof TW_ACC_ACTIONS !== 'undefined' && TW_ACC_ACTIONS) || [['v', 'View'], ['a', 'Add'], ['e', 'Edit'], ['d', 'Delete'], ['u', 'Upload'], ['f', 'Open files']];

  /* ───────────── 1. approvals without browser pop-ups ───────────── */
  if (typeof twReqDecide === 'function') {
    var oDecide = twReqDecide;   /* 9.44 wrapper (cloud write + check) around the original */
    twReqDecide = window.twReqDecide = function (id, ok) {
      var x = (twReqList() || []).filter(function (r) { return r.id === id; })[0];
      if (!x) { toast('This request is no longer there — refresh', 'var(--warn)'); return; }
      if (x.status !== 'Pending') { toast('Already ' + String(x.status).toLowerCase() + ' by ' + (x.decidedBy || '—'), 'var(--warn)'); try { twRenderApprovals(); } catch (e) {} return; }
      var has = x.type === 'access' && x.page ? (((DB.masterConfig || {}).access || {})[x.user] || {}).pages : null; has = has && has[x.page] || {};
      var o = $i('tw-dec'); if (o) o.remove();
      var w = document.createElement('div'); w.id = 'tw-dec'; w.className = 'overlay on'; w.style.zIndex = 10090;
      w.innerHTML = '<div class="modal" style="max-width:520px"><div class="modal-title">' + (ok ? '✅ Approve' : '✕ Reject') + ' — ' + E(x.name || x.user) + '</div>'
        + '<div style="font-size:13.5px;margin-bottom:8px"><b>' + E(typeof twReqTitle === 'function' ? twReqTitle(x) : x.page) + '</b>' + (x.why ? '<div style="color:var(--t2);margin-top:3px">“' + E(x.why) + '”</div>' : '') + '<div style="font-size:11.5px;color:var(--t3);margin-top:3px">Sent ' + E(new Date(x.at).toLocaleString('en-IN')) + '</div></div>'
        + (ok && x.type === 'access' ? '<div class="fg"><label class="fl">Give these rights on “' + E(typeof twAccModLabel === 'function' ? twAccModLabel(x.page) : x.page) + '”</label><div style="display:flex;gap:12px;flex-wrap:wrap;font-size:13px">'
          + ACTS.map(function (a) { var asked = (x.actions || []).indexOf(a[0]) >= 0, already = !!has[a[0]]; return '<label><input type="checkbox" data-a="' + a[0] + '"' + (asked || already ? ' checked' : '') + '> ' + a[1] + (already ? ' <span style="color:var(--ok);font-size:11px">(has)</span>' : asked ? ' <span style="color:var(--accent);font-size:11px">(asked)</span>' : '') + '</label>'; }).join('') + '</div>'
          + (Object.keys(has).length ? '<div style="font-size:11.5px;color:var(--t3);margin-top:4px">They already have some rights here — if they still cannot do something, tick it.</div>' : '') + '</div>' : '')
        + '<div class="fg"><label class="fl">Note to ' + E(x.name || x.user) + ' (optional)</label><input class="fi" id="tw-dec-note" placeholder="' + (ok ? 'e.g. Approved for drydock period' : 'e.g. Not needed for your work') + '"></div>'
        + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-dec\').remove()">Cancel</button><button class="btn ' + (ok ? 'btn-primary' : 'btn-outline') + '" id="tw-dec-ok"' + (ok ? '' : ' style="color:var(--err)"') + '>' + (ok ? '✅ Approve' : '✕ Reject') + '</button></div></div>';
      document.body.appendChild(w);
      $i('tw-dec-ok').onclick = function () {
        var note = $i('tw-dec-note').value.trim(), acts = [].map.call(w.querySelectorAll('[data-a]:checked'), function (c) { return c.getAttribute('data-a'); });
        if (ok && x.type === 'access') { if (!acts.length) { uiAlert('Tick at least View.'); return; } if (acts.indexOf('v') < 0) acts.unshift('v'); x.actions = acts; }
        w.remove();
        var op = window.prompt; window.prompt = function () { return note; };
        try { oDecide(id, ok); } finally { window.prompt = op; }
        /* add what is ticked; rights they already had are kept */
        try {
          if (ok && x.type === 'access' && x.page) {
            var e = ((DB.masterConfig || {}).access || {})[x.user]; if (e && e.pages) { var r = e.pages[x.page] = Object.assign({}, e.pages[x.page] || {}, has); acts.forEach(function (a) { r[a] = 1; }); FB_DB.ref('tugwatch/masterConfig/access/' + x.user + '/pages/' + x.page).set(r); }
          }
        } catch (e2) { console.warn('rights set', e2); }
        try { twRenderApprovals(); twReqBadge(); } catch (e3) {}
      };
      setTimeout(function () { var n = $i('tw-dec-note'); if (n) n.focus(); }, 50);
    };
    try { eval('twReqDecide = window.twReqDecide'); } catch (e) {}
  }

  /* ───────────── 2. less blinking ───────────── */
  var BG = { log: 1, activityLog: 1, notifications: 1, changeLog: 1, loginHistory: 1, signOnLog: 1, alertLog: 1, companyVaultLog: 1, chatMessages: 1, threads: 1, adminRequests: 1, accessRequests: 1 };
  var PAGE_OF = { notifications: ['notifications'], log: ['activity', 'actlog'], activityLog: ['activity', 'actlog'], chatMessages: ['chat'], accessRequests: ['approvals'], loginHistory: ['signin-register', 'seclog'], signOnLog: ['signin-register'] };
  var since = {};
  if (typeof twLiveChanged === 'function') {
    var oLC = twLiveChanged;
    twLiveChanged = window.twLiveChanged = function (col) { since[col] = 1; return oLC.apply(this, arguments); };
    try { eval('twLiveChanged = window.twLiveChanged'); } catch (e) {}
  }
  var hookT = setInterval(function () {
    if (typeof TWSync === 'undefined' || !TWSync.afterIncomingRender || TWSync.__bgHook) return; clearInterval(hookT); TWSync.__bgHook = true;
    var oAR = TWSync.afterIncomingRender;
    TWSync.afterIncomingRender = function () {
      var cols = Object.keys(since); since = {};
      var page = ((document.querySelector('.page.on') || {}).id || '').replace('p-', '');
      var onlyBg = cols.length && cols.every(function (c) { return BG[c] && (PAGE_OF[c] || []).indexOf(page) < 0; });
      if (onlyBg) { try { if (typeof updateBadges === 'function') updateBadges(); } catch (e) {} try { if (typeof twChatBadge === 'function') twChatBadge(); } catch (e) {} return; }
      return oAR.apply(this, arguments);
    };
  }, 500);

  /* ───────────── 3. vault vessel tabs slide ───────────── */
  function wireTabs() {
    var t = document.querySelector('.tvx-tabs'); if (!t || t.__twSlide) return; t.__twSlide = 1;
    t.style.scrollBehavior = 'smooth'; t.style.overscrollBehaviorX = 'contain';
    t.addEventListener('wheel', function (e) { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && t.scrollWidth > t.clientWidth) { t.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    var down = false, sx = 0, sl = 0, moved = false;
    t.addEventListener('mousedown', function (e) { down = true; moved = false; sx = e.pageX; sl = t.scrollLeft; t.style.scrollBehavior = 'auto'; });
    window.addEventListener('mouseup', function () { if (down) { down = false; t.style.scrollBehavior = 'smooth'; } });
    t.addEventListener('mousemove', function (e) { if (!down) return; var dx = e.pageX - sx; if (Math.abs(dx) > 4) moved = true; t.scrollLeft = sl - dx; });
    t.addEventListener('click', function (e) { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
    if (t.parentNode && !t.parentNode.querySelector('.tw-tab-arr')) {
      var mk = function (txt, d) { var b = document.createElement('button'); b.className = 'tvx-btn tw-tab-arr'; b.type = 'button'; b.textContent = txt; b.style.cssText = 'padding:6px 9px;flex-shrink:0'; b.onclick = function () { t.scrollLeft += d * Math.max(160, t.clientWidth * 0.6); }; return b; };
      t.parentNode.insertBefore(mk('‹', -1), t); t.parentNode.insertBefore(mk('›', 1), t.nextSibling);
    }
    var act = t.querySelector('.tvx-tab.on'); if (act && act.scrollIntoView) try { act.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (e) {}
  }
  setInterval(wireTabs, 800);
  var st = document.createElement('style');
  st.textContent = '.tvx-tabs{scrollbar-width:thin;-webkit-overflow-scrolling:touch;cursor:grab}.tvx-tabs:active{cursor:grabbing}.tvx-tabs::-webkit-scrollbar{height:6px}.tvx-tabs::-webkit-scrollbar-thumb{background:#cbd5e1;border-radius:3px}'
    + '.nav-item[onclick="twOpenSignatures()"]{display:none!important}';
  document.head.appendChild(st);

  /* ───────────── 4. per-company restrictions ───────────── */
  function locks() { return (DB.masterConfig && DB.masterConfig.companyLocks) || {}; }
  window.twCoAllowed = function (coId) { if (boss()) return true; var L = locks()[coId]; if (!L) return true; return !!(L.users && L.users[me()]); };
  window.twCoLock = function (coId) {
    if (!boss()) return; var c = (DB.companies || []).filter(function (x) { return x && x.id === coId; })[0]; if (!c) return;
    var L = locks()[coId] || null, users = [];
    ['accounts', 'users'].forEach(function (k) { var a = DB[k]; a = Array.isArray(a) ? a : a ? Object.keys(a).map(function (z) { return a[z]; }) : []; a.forEach(function (u) { if (u && u.username && u.role !== 'master' && u.role !== 'admin' && users.indexOf(String(u.username).toUpperCase()) < 0) users.push(String(u.username).toUpperCase()); }); });
    var o = $i('tw-colk'); if (o) o.remove();
    var w = document.createElement('div'); w.id = 'tw-colk'; w.className = 'overlay on'; w.style.zIndex = 10085;
    w.innerHTML = '<div class="modal" style="max-width:460px"><div class="modal-title">🔒 ' + E(c.name) + ' — who may see it</div><div class="modal-sub">Letterhead, logo, stamps and company documents of this company. Master and Admins always can.</div>'
      + '<label style="display:flex;gap:8px;align-items:center;font-size:13px;font-weight:700;margin:6px 0"><input type="checkbox" id="colk-on"' + (L ? ' checked' : '') + '> Restrict this company</label>'
      + '<div id="colk-users" style="margin-left:22px">' + (users.length ? users.map(function (u) { return '<label style="display:flex;gap:8px;align-items:center;font-size:13px;padding:3px 0"><input type="checkbox" data-u="' + E(u) + '"' + (L && L.users && L.users[u] ? ' checked' : '') + '> @' + E(u) + '</label>'; }).join('') : '<div style="font-size:12px;color:var(--t3)">No staff logins.</div>') + '</div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-colk\').remove()">Cancel</button><button class="btn btn-primary" id="colk-ok">Save</button></div></div>';
    document.body.appendChild(w);
    $i('colk-ok').onclick = function () {
      DB.masterConfig = DB.masterConfig || {}; var all = Object.assign({}, DB.masterConfig.companyLocks || {});
      if ($i('colk-on').checked) { var u = {}; w.querySelectorAll('[data-u]:checked').forEach(function (x) { u[x.getAttribute('data-u')] = true; }); all[coId] = { by: CU.name, at: new Date().toISOString(), users: u }; }
      else delete all[coId];
      DB.masterConfig.companyLocks = all;
      try { saveDB(); } catch (e) {} try { FB_DB.ref('tugwatch/masterConfig/companyLocks').set(Object.keys(all).length ? all : null); } catch (e) {}
      try { audit((all[coId] ? 'Company restricted: ' : 'Company restriction removed: ') + c.name, 'var(--accent)'); } catch (e) {}
      w.remove(); toast(all[coId] ? '🔒 ' + c.name + ' restricted' : '🔓 ' + c.name + ' open to everyone with access', 'var(--ok)');
      try { renderLetterheadVault(); } catch (e) {} try { renderCompanies(); } catch (e) {}
    };
  };
  /* letterhead / stamps page: hide restricted companies, add 🔒 button */
  if (typeof renderLetterheadVault === 'function') {
    var oLV = renderLetterheadVault;
    renderLetterheadVault = window.renderLetterheadVault = function () {
      var r = oLV.apply(this, arguments);
      try {
        var side = document.querySelector('#tw-ls .tvx-side');
        if (side) side.querySelectorAll('.tvx-f').forEach(function (f) {
          var m = String(f.getAttribute('onclick') || '').match(/twLsFolder\('co:([^']+)'\)/); if (!m) return;
          if (!twCoAllowed(m[1])) f.remove(); else if (locks()[m[1]]) { var nm = f.querySelector('.nm'); if (nm && nm.textContent.indexOf('🔒') < 0) nm.textContent = '🔒 ' + nm.textContent; }
        });
        var S = window.__twLS || {};
        if (S.f && S.f.indexOf('co:') === 0) {
          var coId = S.f.slice(3);
          if (!twCoAllowed(coId)) { S.f = 'sig'; return renderLetterheadVault(); }
          var hd = document.querySelector('#tw-ls-main .tvx-hd'); if (hd && boss() && !hd.querySelector('[data-colk]')) { var b = document.createElement('button'); b.className = 'tvx-btn'; b.setAttribute('data-colk', 1); b.textContent = locks()[coId] ? '🔒 Restricted' : '🔓 Restrict'; b.onclick = function () { twCoLock(coId); }; hd.appendChild(b); }
        }
      } catch (e) { console.warn('company locks (vault)', e); }
      return r;
    };
    try { eval('renderLetterheadVault = window.renderLetterheadVault'); } catch (e) {}
    try { if (typeof PAGE_HOOKS !== 'undefined') PAGE_HOOKS['letterhead-vault'] = 'renderLetterheadVault'; } catch (e) {}
    /* folder clicks redraw only the inner part — re-apply after a click */
    var lsT = setInterval(function () { if (typeof window.twLsFolder !== 'function' || window.twLsFolder.__lk) return; clearInterval(lsT); var of = window.twLsFolder; window.twLsFolder = function (f) { var S2 = window.__twLS || {}; S2.f = f; try { renderLetterheadVault(); } catch (x) { of(f); } }; window.twLsFolder.__lk = 1; }, 300);
  }
  if (typeof openCompanyVault === 'function') {
    var oCV = openCompanyVault;
    openCompanyVault = window.openCompanyVault = function (coId) {
      if (!twCoAllowed(coId)) { var c = (DB.companies || []).filter(function (x) { return x && x.id === coId; })[0] || {}; uiAlert('🔒 The documents of ' + (c.name || 'this company') + ' are restricted. Ask the Master Admin (🙋 Request) if you need them.'); return; }
      var r = oCV.apply(this, arguments);
      try {
        if (boss()) { var hd = document.querySelector('.overlay.on .modal-hdr'); if (hd && !hd.querySelector('[data-colk]')) { var b = document.createElement('button'); b.className = 'btn btn-outline btn-sm'; b.setAttribute('data-colk', 1); b.style.marginLeft = 'auto'; b.textContent = locks()[coId] ? '🔒 Restricted — change' : '🔓 Restrict'; b.onclick = function () { twCoLock(coId); }; hd.insertBefore(b, hd.querySelector('.modal-close')); } }
      } catch (e) {}
      return r;
    };
    try { eval('openCompanyVault = window.openCompanyVault'); } catch (e) {}
  }
  /* letter composer & IMO list: do not offer stamps / letterheads of companies the person may not see */
  if (typeof twCompanyOptions === 'function') {
    var oCO = twCompanyOptions;
    twCompanyOptions = window.twCompanyOptions = function () { var h = oCO.apply(this, arguments); if (boss()) return h; var d = document.createElement('select'); d.innerHTML = h; [].slice.call(d.options).forEach(function (op) { if (op.value && !twCoAllowed(op.value)) op.remove(); }); return d.innerHTML; };
    try { eval('twCompanyOptions = window.twCompanyOptions'); } catch (e) {}
  }
})();
