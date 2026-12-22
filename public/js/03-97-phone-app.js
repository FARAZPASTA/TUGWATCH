/* ═══════════════════════════════════════════════════════════════════════
   9.79 — TugWatch as a phone app (Play Store app = this website, full screen)
   🔔 Notifications: per device, opt-in. Chat messages (to the right
      people only), tasks given to you, staff updates on your tasks,
      access requests, and a morning summary of expiries for Master/Admin.
   🔒 Fingerprint / Face unlock: per device, opt-in. TugWatch asks for the
      phone's fingerprint (or Touch ID / Windows Hello) when opened and
      after a few minutes away. "Use password instead" signs out.
   📤 Share to TugWatch: share a PDF / photo / text from WhatsApp, Gmail,
      Files… choose where it goes: Document Vault, Chat, a new Task,
      a vehicle's documents, or Scan-to-fill.
   🔴 Unread count on the app icon (chat + alerts) where the phone allows.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function me() { return String((window.CU && (CU.username || CU.name)) || '').toUpperCase(); }
  function enc(k) { return String(k).replace(/[.#$\/\[\]]/g, '_'); }
  function devName() { var u = navigator.userAgent; var os = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? 'Android' : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows PC' : 'device'; var br = /wv\)|TugWatchApp/.test(u) ? 'app' : /Edg\//.test(u) ? 'Edge' : /Firefox\//.test(u) ? 'Firefox' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : ''; return os + (br ? ' · ' + br : ''); }
  function callFn(name, data) {
    var u = typeof FB_AUTH !== 'undefined' && FB_AUTH && FB_AUTH.currentUser; if (!u) return Promise.reject(new Error('Sign in again first.'));
    return u.getIdToken().then(function (tok) { return fetch((window.TW_FN_BASE || 'https://asia-south1-tugwatch.cloudfunctions.net') + '/' + name, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ data: data || {} }) }); })
      .then(function (r) { return r.json(); }).then(function (j) { if (j && j.error) throw new Error(j.error.message || 'error'); return j && j.result; });
  }
  window.twCallFn = callFn;

  /* ═════════════ 🔔 NOTIFICATIONS ═════════════ */
  var canPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  function b64(s) { var p = '='.repeat((4 - s.length % 4) % 4), b = (s + p).replace(/-/g, '+').replace(/_/g, '/'), r = atob(b), a = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) a[i] = r.charCodeAt(i); return a; }
  function subId(endpoint) { var h = 0, s = String(endpoint); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return 's' + (h >>> 0).toString(36); }
  function key() {
    return FB_DB.ref('tugwatch_meta/pushKey').once('value').then(function (s) { return s.val() || callFn('pushKey').then(function (r) { return r && r.key; }); });
  }
  window.twPushState = function () {
    if (!canPush) return Promise.resolve('unsupported');
    if (Notification.permission === 'denied') return Promise.resolve('blocked');
    return navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (s) { return s && localStorage.getItem('tw_push_on_' + me()) ? 'on' : 'off'; });
  };
  window.twPushEnable = function () {
    if (!canPush) { uiAlert('This browser cannot show notifications. On Android use the TugWatch app or Chrome; on iPhone add TugWatch to the Home Screen first (Share › Add to Home Screen).'); return Promise.resolve(false); }
    return Notification.requestPermission().then(function (p) {
      if (p !== 'granted') { uiAlert('Notifications were not allowed. To allow later: the 🔒 / ⓘ next to the address › Notifications › Allow (in the app: phone Settings › Apps › TugWatch › Notifications).'); return false; }
      return Promise.all([navigator.serviceWorker.ready, key()]).then(function (a) {
        var reg = a[0], k = a[1]; if (!k) throw new Error('Notification key not ready — update the cloud jobs (UPDATE_DAILY_EMAIL) first.');
        return reg.pushManager.getSubscription().then(function (old) { return old || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(k) }); });
      }).then(function (sub) {
        var j = sub.toJSON();
        return FB_DB.ref('tugwatch_meta/push/' + enc(me()) + '/' + subId(j.endpoint)).set({ sub: j, role: (CU && CU.role) || '', name: (CU && CU.name) || '', dev: devName(), at: Date.now() }).then(function () {
          try { localStorage.setItem('tw_push_on_' + me(), subId(j.endpoint)); } catch (e) {}
          toast('🔔 Notifications on for this device', 'var(--ok)');
          callFn('notify', { test: true, me: me() }).catch(function () {});
          return true;
        });
      });
    }).catch(function (e) { uiAlert('Notifications could not be switched on: ' + (e && e.message || e)); return false; });
  };
  window.twPushDisable = function () {
    return navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (s) {
      var id = localStorage.getItem('tw_push_on_' + me()); if (id) FB_DB.ref('tugwatch_meta/push/' + enc(me()) + '/' + id).remove().catch(function () {});
      try { localStorage.removeItem('tw_push_on_' + me()); } catch (e) {}
      toast('🔕 Notifications off for this device'); return s && s.unsubscribe();
    });
  };
  /* send — never blocks the screen, never fails loudly */
  window.twNotify = function (to, title, body, url, tag) {
    if (!to || (Array.isArray(to) && !to.length)) return;
    callFn('notify', { to: to, title: title, body: body, url: url || '/', tag: tag || '', me: me() }).catch(function (e) { console.warn('notify', e && e.message); });
  };
  /* chat */
  if (typeof twChatSend === 'function') {
    var oCS = twChatSend;
    window.twChatSend = twChatSend = function () {
      var inp = $i('tw-chat-input'), fEl = $i('tw-chat-file'), text = inp ? inp.value.trim() : '', hasF = !!(fEl && fEl.files && fEl.files[0]), conv = window.__twChatConv || 'ALL';
      var r = oCS.apply(this, arguments);
      if (text || hasF) {
        var to = conv === 'ALL' ? 'ALL' : conv === 'ADMINS' ? 'BOSSES' : conv.indexOf('DM:') === 0 ? conv.slice(3).split('|').filter(function (u) { return u !== me(); }) : 'ALL';
        var where = conv === 'ALL' ? ' · Everyone' : conv === 'ADMINS' ? ' · Admins' : '';
        twNotify(to, '💬 ' + ((CU && CU.name) || me()) + where, text || '📎 sent a file', '/?go=chat&conv=' + encodeURIComponent(conv), 'chat-' + conv);
      }
      return r;
    };
  }
  /* tasks */
  function userOf(id, label) {
    var u = (DB.users || []).filter(function (x) { return x && x.id === id; })[0], name = u ? u.name : String(label || '').replace(/\s*\(.*$/, '');
    var acc = (DB.accounts || []).filter(function (a) { return a && a.username && (a.id === id || a.staffId === id || (u && (a.username === u.username || String(a.name || '').toUpperCase() === String(u.name || '').toUpperCase())) || String(a.name || '').toUpperCase() === String(name).toUpperCase()); })[0];
    return acc ? String(acc.username).toUpperCase() : (u && u.username ? String(u.username).toUpperCase() : '');
  }
  if (typeof createTask === 'function') {
    var oCT = createTask;
    window.createTask = createTask = function () {
      var n0 = (DB.taskList || []).length, r = oCT.apply(this, arguments), t = (DB.taskList || []).length > n0 ? DB.taskList[DB.taskList.length - 1] : null;
      if (t) { var who = userOf(t.assignedId || t.assignedTo, t.assignedTo); if (who && who !== me()) twNotify([who], '✅ New task for you', t.title + (t.deadline ? ' — by ' + t.deadline : ''), '/?go=tasklist', 'task-' + t.id); }
      return r;
    };
  }
  if (typeof updateTask === 'function') {
    var oUT = updateTask;
    window.updateTask = updateTask = function () {
      var id = ($i('tu-id') || {}).value, t0 = (DB.taskList || []).filter(function (y) { return y && y.id === id; })[0], n0 = t0 ? (t0.updates || []).length : 0;
      var r = oUT.apply(this, arguments), t = (DB.taskList || []).filter(function (y) { return y && y.id === id; })[0];
      if (t && (t.updates || []).length > n0 && !(CU && (CU.role === 'master' || CU.role === 'admin'))) { var u = t.updates[t.updates.length - 1] || {}; twNotify('BOSSES', '📝 ' + ((CU && CU.name) || me()) + ' updated a task', t.title + (u.status ? ' — ' + u.status : '') + (u.note ? ': ' + u.note : ''), '/?go=tasklist', 'task-' + t.id); }
      return r;
    };
  }
  /* access requests (staff asking for a page / folder) */
  var reqN = null;
  setInterval(function () {
    if (!window.CU || !DB) return; var n = (DB.accessRequests || []).filter(Boolean).length;
    if (reqN !== null && n > reqN) { var x = DB.accessRequests[DB.accessRequests.length - 1] || {}; var by = String(x.by || x.user || x.username || '').toUpperCase(); if (by === me() || (!by && !(CU.role === 'master' || CU.role === 'admin'))) twNotify('BOSSES', '🔑 Access request', (x.byName || x.by || x.user || 'Staff') + ' asks for ' + (x.what || x.page || x.folder || 'access'), '/', 'acc'); }
    reqN = n;
  }, 4000);
  /* open the right page from a notification (?go=chat&conv=…) */
  (function () { try { var q = new URLSearchParams(location.search), conv = q.get('conv'); if (conv) { window.__twChatConv = conv; } } catch (e) {} })();
  /* offer once on each device, on the Dashboard */
  setInterval(function () {
    var d = $i('p-dashboard'); if (!d || !d.classList.contains('on') || !window.CU || !canPush || $i('tw-push-card')) return;
    if (localStorage.getItem('tw_push_on_' + me()) || localStorage.getItem('tw_push_nag_' + me()) || Notification.permission === 'denied') return;
    var c = document.createElement('div'); c.id = 'tw-push-card'; c.className = 'data-card'; c.style.cssText = 'padding:14px 16px;margin-bottom:14px;display:flex;gap:12px;align-items:center;flex-wrap:wrap;border-left:4px solid var(--accent)';
    c.innerHTML = '<div style="font-size:26px">🔔</div><div style="flex:1;min-width:200px"><b>Get notifications on this ' + E(devName().split(' · ')[0]) + '</b><div style="font-size:12.5px;color:var(--t3)">Chat messages, tasks for you' + (CU.role === 'master' || CU.role === 'admin' ? ', staff updates, access requests and the morning expiry summary' : '') + '.</div></div><button class="btn btn-primary btn-sm" id="tw-push-yes">Turn on</button><button class="btn btn-ghost btn-sm" id="tw-push-no">Not now</button>';
    var h = $i('x27-hero'); d.insertBefore(c, h ? h.nextSibling : d.firstChild);
    $i('tw-push-yes').onclick = function () { twPushEnable().then(function (ok) { if (ok) c.remove(); }); };
    $i('tw-push-no').onclick = function () { try { localStorage.setItem('tw_push_nag_' + me(), '1'); } catch (e) {} c.remove(); };
  }, 2500);

  /* ═════════════ 🔒 FINGERPRINT UNLOCK ═════════════ */
  var canBio = !!(window.PublicKeyCredential && navigator.credentials && navigator.credentials.create);
  function bioKey() { return 'tw_bio_' + me(); }
  function rnd(n) { var a = new Uint8Array(n); crypto.getRandomValues(a); return a; }
  function toB64(buf) { var s = '', a = new Uint8Array(buf); for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
  function fromB64(s) { var r = atob(s), a = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) a[i] = r.charCodeAt(i); return a; }
  window.twBioAvailable = function () { return canBio && PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable ? PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable() : Promise.resolve(false); };
  window.twBioOn = function () { try { return !!JSON.parse(localStorage.getItem(bioKey()) || 'null'); } catch (e) { return false; } };
  window.twBioEnable = function () {
    return twBioAvailable().then(function (ok) {
      if (!ok) { uiAlert('This device has no fingerprint / face unlock that the browser can use.'); return false; }
      return navigator.credentials.create({ publicKey: { challenge: rnd(32), rp: { name: 'TugWatch', id: location.hostname }, user: { id: rnd(16), name: me(), displayName: (CU && CU.name) || me() }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' }, timeout: 60000, attestation: 'none' } })
        .then(function (c) { localStorage.setItem(bioKey(), JSON.stringify({ id: toB64(c.rawId), after: 5, at: Date.now() })); toast('🔒 Fingerprint unlock on for this device', 'var(--ok)'); try { audit('Fingerprint unlock switched on (' + devName() + ')', 'var(--accent)'); } catch (e) {} return true; })
        .catch(function (e) { if (e && e.name !== 'NotAllowedError') uiAlert('Could not switch on: ' + (e.message || e)); return false; });
    });
  };
  window.twBioDisable = function () { try { localStorage.removeItem(bioKey()); } catch (e) {} toast('Fingerprint unlock off for this device'); };
  var lockedAt = 0, hiddenAt = 0, unlocking = false;
  function lockScreen() {
    if (!twBioOn() || $i('tw-lock')) return;
    var o = document.createElement('div'); o.id = 'tw-lock';
    o.innerHTML = '<div class="tw-lock-box"><div class="tw-lock-ic">🔒</div><div style="font-size:20px;font-weight:800">TugWatch is locked</div><div style="color:#94a3b8;font-size:13px;margin:4px 0 18px">' + E((CU && CU.name) || '') + '</div><button class="btn btn-primary" id="tw-lock-go" style="width:100%;padding:13px;font-size:15px">👆 Unlock with fingerprint</button><button class="btn btn-ghost" id="tw-lock-pw" style="width:100%;margin-top:8px;color:#cbd5e1">Use password instead</button></div>';
    document.body.appendChild(o); lockedAt = Date.now();
    $i('tw-lock-go').onclick = unlock; $i('tw-lock-pw').onclick = function () { o.remove(); if (typeof doLogout === 'function') doLogout(); };
    setTimeout(unlock, 250);
  }
  function unlock() {
    if (unlocking) return; var c; try { c = JSON.parse(localStorage.getItem(bioKey()) || 'null'); } catch (e) {} if (!c) { var l = $i('tw-lock'); if (l) l.remove(); return; }
    unlocking = true;
    navigator.credentials.get({ publicKey: { challenge: rnd(32), rpId: location.hostname, allowCredentials: [{ type: 'public-key', id: fromB64(c.id) }], userVerification: 'required', timeout: 60000 } })
      .then(function () { var l = $i('tw-lock'); if (l) l.remove(); })
      .catch(function () {}).then(function () { unlocking = false; });
  }
  var started = false;
  setInterval(function () { if (window.CU && !started) { started = true; if (twBioOn()) lockScreen(); } if (!window.CU) started = false; }, 700);
  document.addEventListener('visibilitychange', function () {
    if (!window.CU || !twBioOn()) return;
    if (document.hidden) hiddenAt = Date.now();
    else { var c = {}; try { c = JSON.parse(localStorage.getItem(bioKey())) || {}; } catch (e) {} if (hiddenAt && Date.now() - hiddenAt > (+c.after || 5) * 60000) lockScreen(); }
  });

  /* ═════════════ settings: in Customise › "📱 This device" ═════════════ */
  if (typeof twCustomise === 'function') {
    var oCz = twCustomise;
    window.twCustomise = twCustomise = function (tab) {
      var r = oCz.apply(this, arguments);
      try {
        var tabs = document.querySelector('#tw-cz .tw-cz-tabs'); if (tabs && !tabs.querySelector('[data-t="dev"]')) {
          var b = document.createElement('button'); b.className = 'tw-cz-tab'; b.setAttribute('data-t', 'dev'); b.textContent = '📱 This device'; tabs.appendChild(b);
          b.onclick = function () { [].forEach.call(tabs.children, function (x) { x.classList.toggle('on', x === b); }); drawDev(); };
          if (tab === 'dev') b.click();
        }
      } catch (e) {}
      return r;
    };
  }
  function drawDev() {
    var body = $i('cz-body'); if (!body) return;
    body.innerHTML = '<div class="tw-cz-h" style="margin-bottom:8px">These settings are for <b>' + E(devName()) + '</b> only.</div><div id="tw-dev-rows">…</div>';
    Promise.all([twPushState(), twBioAvailable()]).then(function (a) {
      var ps = a[0], bio = a[1], on = twBioOn(), c = {}; try { c = JSON.parse(localStorage.getItem(bioKey())) || {}; } catch (e) {}
      var row = function (l, h, html) { return '<div class="tw-cz-row"><div class="tw-cz-l">' + l + '<div class="tw-cz-h">' + h + '</div></div><div class="tw-cz-c">' + html + '</div></div>'; };
      $i('tw-dev-rows').innerHTML = row('🔔 Notifications', 'Chat, tasks, requests, morning summary', ps === 'unsupported' ? '<span class="tw-cz-h">Not possible in this browser' + (/iPhone|iPad/.test(navigator.userAgent) ? ' — add TugWatch to the Home Screen first' : '') + '</span>' : ps === 'blocked' ? '<span class="tw-cz-h">Blocked — allow notifications for this site / app in the phone settings</span>' : ps === 'on' ? '<button class="btn btn-outline btn-sm" id="dv-pt">Send a test</button> <button class="btn btn-ghost btn-sm" id="dv-poff">Turn off</button>' : '<button class="btn btn-primary btn-sm" id="dv-pon">Turn on</button>')
        + row('🔒 Fingerprint unlock', 'Asks for fingerprint / face when TugWatch opens', !bio ? '<span class="tw-cz-h">No fingerprint / face unlock available here</span>' : on ? '<select class="fi" id="dv-after" style="max-width:220px;display:inline-block"><option value="1">Lock after 1 min away</option><option value="5">after 5 min away</option><option value="15">after 15 min away</option><option value="60">after 1 hour away</option><option value="100000">only when opened</option></select> <button class="btn btn-ghost btn-sm" id="dv-boff">Turn off</button>' : '<button class="btn btn-primary btn-sm" id="dv-bon">Turn on</button>')
        + row('📤 Share to TugWatch', 'From WhatsApp / Gmail / Files: Share › TugWatch', '<span class="tw-cz-h">' + (/Android/.test(navigator.userAgent) ? 'Works once TugWatch is installed (Play Store app, or Chrome › Install app).' : 'Available in the Android app.') + '</span>');
      var g = function (id, f) { var x = $i(id); if (x) x.onclick = function () { Promise.resolve(f()).then(drawDev); }; };
      g('dv-pon', twPushEnable); g('dv-poff', twPushDisable); g('dv-pt', function () { return callFn('notify', { test: true, me: me() }).then(function (r) { toast(r && r.sent ? 'Test sent — look at the notifications' : 'Nothing sent — try Turn off, then Turn on', r && r.sent ? 'var(--ok)' : 'var(--warn)'); }); });
      g('dv-bon', twBioEnable); g('dv-boff', twBioDisable);
      var af = $i('dv-after'); if (af) { af.value = String(c.after || 5); af.onchange = function () { c.after = +af.value; localStorage.setItem(bioKey(), JSON.stringify(c)); toast('Saved'); }; }
    });
  }
  window.twDeviceSettings = function () { twCustomise('dev'); };

  /* ═════════════ 📤 SHARE TO TUGWATCH ═════════════ */
  function sharedItems() {
    if (!window.caches) return Promise.resolve(null);
    return caches.open('tw-share').then(function (c) {
      return c.match('/__share/meta').then(function (m) {
        if (!m) return null;
        return m.json().then(function (meta) {
          return Promise.all((meta.files || []).map(function (f, i) { return c.match('/__share/f' + i).then(function (r) { return r ? r.blob().then(function (b) { return new File([b], f.name, { type: f.type || b.type }); }) : null; }); }))
            .then(function (files) { return { meta: meta, files: files.filter(Boolean), clear: function () { return caches.delete('tw-share'); } }; });
        });
      });
    }).catch(function () { return null; });
  }
  function setFiles(inp, files) { var dt = new DataTransfer(); files.forEach(function (f) { dt.items.add(f); }); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true })); }
  function shareSheet(S) {
    var o = document.createElement('div'); o.id = 'tw-share'; o.className = 'overlay on'; o.style.zIndex = 10400;
    var txt = [S.meta.title, S.meta.text, S.meta.url].filter(Boolean).join('\n').trim();
    var list = S.files.map(function (f) { return '<div class="tw-sh-f">' + (/^image\//.test(f.type) ? '🖼' : /pdf/.test(f.type) ? '📄' : /audio/.test(f.type) ? '🎵' : '📎') + ' ' + E(f.name) + ' <span>' + (f.size / 1048576).toFixed(2) + ' MB</span></div>'; }).join('');
    var dest = [['vault', '📁', 'Document Vault', 'Save as a document (choose vessel & category)'], ['chat', '💬', 'Chat', 'Send to a chat'], ['task', '✅', 'New task', 'Text becomes the task'], ['vehicle', '🚗', 'Vehicle document', 'Add to a company vehicle'], ['scan', '📷', 'Scan-to-fill', 'Read it into a form']];
    if (/\b(PHM|STBD|HM|MAIN|D\.?G|RPM|ROB|CLOSING)\b/i.test(txt) && /\d/.test(txt) && typeof twQuickDay === 'function') dest.unshift(['quick', '⚡', 'Quick day', 'Fuel & engine reading → the day’s fuel log']);
    if (!S.files.length) dest = dest.filter(function (d) { return d[0] === 'chat' || d[0] === 'task' || d[0] === 'quick'; });
    if (!(CU.role === 'master' || CU.role === 'admin')) dest = dest.filter(function (d) { return d[0] !== 'task'; });
    o.innerHTML = '<div class="modal" style="max-width:520px"><div class="modal-title">📤 Shared to TugWatch</div><div class="modal-sub">Where should it go?</div>'
      + (list ? '<div class="tw-sh-list">' + list + '</div>' : '') + (txt ? '<div class="tw-sh-t">' + E(txt.slice(0, 400)) + '</div>' : '')
      + '<div class="tw-sh-d">' + dest.map(function (d) { return '<button class="tw-sh-b" data-d="' + d[0] + '"><span>' + d[1] + '</span><b>' + d[2] + '</b><i>' + d[3] + '</i></button>'; }).join('') + '</div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" id="tw-sh-x">Cancel</button></div></div>';
    document.body.appendChild(o);
    var done = function () { o.remove(); S.clear(); try { history.replaceState(null, '', location.pathname); } catch (e) {} };
    $i('tw-sh-x').onclick = done;
    [].forEach.call(o.querySelectorAll('[data-d]'), function (b) {
      b.onclick = function () {
        var d = b.getAttribute('data-d'); done();
        if (d === 'vault') { showPage('vault'); setTimeout(function () { if (typeof openVaultUploadModal === 'function') openVaultUploadModal(); setTimeout(function () { var t = $i('vu-title'); if (t && !t.value) t.value = (S.meta.title || S.files[0].name.replace(/\.[^.]+$/, '')).toUpperCase(); var n = $i('vu-notes'); if (n && S.meta.text) n.value = S.meta.text; var f = $i('vu-file'); if (f) setFiles(f, S.files); }, 400); }, 500); }
        else if (d === 'quick') { try { go('fuel'); } catch (e) {} setTimeout(function () { twQuickDay(null, null, txt); }, 400); }
        else if (d === 'chat') { showPage('chat'); setTimeout(function () { var i = $i('tw-chat-input'); if (i) i.value = txt; var f = $i('tw-chat-file'); if (f && S.files[0]) setFiles(f, [S.files[0]]); toast('Pick the chat and press Send', 'var(--accent)'); }, 900); }
        else if (d === 'task') { showPage('tasklist'); setTimeout(function () { openModal('m-task-add'); setTimeout(function () { var t = $i('tl-title'), de = $i('tl-desc'); var first = (S.meta.title || txt.split('\n')[0] || '').slice(0, 90); if (t) t.value = first.toUpperCase(); if (de) de.value = txt; }, 300); }, 500); }
        else if (d === 'vehicle') { showPage('vehicles'); setTimeout(function () { var v = (DB.vehicles || []).filter(Boolean); if (!v.length) return uiAlert('No vehicles yet.'); var names = v.map(function (x, i) { return (i + 1) + '. ' + x.regNo; }).join('\n'), k = +window.prompt('Which vehicle?\n' + names, '1'); if (!k || !v[k - 1]) return; var idx = DB.vehicles.indexOf(v[k - 1]); if (typeof twVehDocs === 'function') { twVehDocs(idx); setTimeout(function () { var f = document.querySelector('.overlay.on input[type=file]'); if (f) setFiles(f, [S.files[0]]); }, 600); } }, 700); }
        else if (d === 'scan') { toast('Open the form you want to fill, then press 📷 Scan to fill', 'var(--accent)'); window.__twSharedForScan = S.files[0]; }
      };
    });
  }
  /* a shared file waiting → offer it after sign-in */
  var shareChecked = false;
  setInterval(function () { if (!window.CU || shareChecked) return; shareChecked = true; sharedItems().then(function (S) { if (S && (S.files.length || S.meta.text || S.meta.url || S.meta.title)) shareSheet(S); }); }, 1000);
  /* Scan-to-fill uses the shared file instead of asking for one */
  if (typeof twScan === 'function') {
    var oSc = twScan;
    window.twScan = twScan = function (btn) {
      var f = window.__twSharedForScan; if (!f) return oSc.apply(this, arguments);
      window.__twSharedForScan = null;
      var realCreate = document.createElement.bind(document);
      document.createElement = function (tag) { var el = realCreate(tag); if (String(tag).toLowerCase() === 'input') { el.click = function () { var dt = new DataTransfer(); dt.items.add(f); el.files = dt.files; el.dispatchEvent(new Event('change')); }; document.createElement = realCreate; } return el; };
      try { return oSc.apply(this, arguments); } finally { setTimeout(function () { document.createElement = realCreate; }, 0); }
    };
  }

  /* ═════════════ 🔴 app icon badge ═════════════ */
  setInterval(function () {
    if (!window.CU || !navigator.setAppBadge) return;
    var n = 0; try { var b = document.querySelector('.nav-item[data-page="chat"] .tw-unread'); if (b && b.style.display !== 'none') n += +b.textContent || 0; } catch (e) {}
    try { var a = document.querySelector('.nav-item[data-page="alerts"] .nav-badge'); if (a) n += +a.textContent || 0; } catch (e) {}
    try { if (n) navigator.setAppBadge(n); else navigator.clearAppBadge(); } catch (e) {}
  }, 8000);

  var st = document.createElement('style');
  st.textContent = '#tw-lock{position:fixed;inset:0;z-index:999999;background:radial-gradient(800px 500px at 50% 0%,#1e3a8a,#0b1220 70%);display:flex;align-items:center;justify-content:center;padding:20px;color:#fff}'
    + '.tw-lock-box{width:100%;max-width:340px;text-align:center}.tw-lock-ic{width:84px;height:84px;margin:0 auto 14px;border-radius:26px;background:rgba(255,255,255,.08);display:flex;align-items:center;justify-content:center;font-size:40px;box-shadow:0 0 0 1px rgba(255,255,255,.12)}'
    + '.tw-sh-list{display:grid;gap:4px;margin:10px 0}.tw-sh-f{font-size:13px;padding:7px 10px;border:1px solid var(--b1);border-radius:10px;display:flex;gap:6px}.tw-sh-f span{margin-left:auto;color:var(--t3);font-size:11.5px}'
    + '.tw-sh-t{font-size:12.5px;white-space:pre-wrap;background:var(--s3);border-radius:10px;padding:8px 10px;margin:6px 0 10px;max-height:120px;overflow:auto}'
    + '.tw-sh-d{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}.tw-sh-b{text-align:left;border:1px solid var(--b1);background:var(--s1);border-radius:14px;padding:10px 12px;cursor:pointer;display:grid;grid-template-columns:30px 1fr;column-gap:8px;align-items:center}.tw-sh-b span{font-size:22px;grid-row:span 2}.tw-sh-b b{font-size:13.5px}.tw-sh-b i{font-style:normal;font-size:11.5px;color:var(--t3)}.tw-sh-b:hover{border-color:var(--accent);background:var(--accent-dim)}@media(max-width:480px){.tw-sh-d{grid-template-columns:1fr}}';
  (document.head || document.documentElement).appendChild(st);
})();
