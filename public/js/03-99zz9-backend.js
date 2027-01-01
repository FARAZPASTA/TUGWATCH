/* ═══════════════════════════════════════════════════════════════════════
   TugWatch 9.99.37 — stronger back end (app side)
   🔐 TWO-STEP LOGIN (Master / Admin) — My profile › 🔐 Two-step login › Set up:
      scan the QR code with Google / Microsoft Authenticator, type the 6-digit code.
      From then on, after signing in, TugWatch asks for the code. The secret is kept
      only in the cloud. Until the code is entered, the database itself refuses
      Master / Admin changes (logins, roles, settings) — not just this screen.
   🧯 SAFETY NET — the cloud makes a restore point every 6 hours (🔎 Data check uses
      them) and e-mails the Master if a list suddenly loses records; the nightly backup
      is read back and counted to prove it can be restored. Shown in ⏱ Speed check.
   🐞 CRASH REPORTS (optional) — Master › paste a Sentry DSN to have errors sent to
      Sentry (sentry.io). Only the error, page and app version are sent — no records,
      no typed text, no passwords. Off until a DSN is set.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__twBackend) return; window.__twBackend = 1;
  var $i = function (id) { return document.getElementById(id); };
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  var FN = (typeof TW_FN_BASE !== 'undefined' && TW_FN_BASE) || 'https://asia-south1-tugwatch.cloudfunctions.net';
  function user() { return typeof FB_AUTH !== 'undefined' && FB_AUTH && FB_AUTH.currentUser; }
  function boss() { return window.CU && (CU.role === 'master' || CU.role === 'admin'); }
  function call(op, extra) {
    var u = user(); if (!u) return Promise.reject(new Error('Sign out and in again (secure sign-in needed)'));
    return Promise.resolve().then(function () { return u.getIdToken(); }).then(function (tok) {
      return fetch(FN + '/mfa', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ data: Object.assign({ op: op }, extra || {}) }) });
    }).then(function (r) { return r.json().then(function (j) { if (!r.ok || j.error) throw new Error((j.error && j.error.message) || ('Error ' + r.status)); return j.result; }); });
  }
  function loadQR() { return new Promise(function (res) { if (typeof qrcode === 'function') return res(); var s = document.createElement('script'); s.src = 'vendor/qrcode.js'; s.onload = res; s.onerror = res; document.head.appendChild(s); }); }
  function toastx(t, c) { try { toast(t, c || 'var(--ok)'); } catch (e) {} }

  /* ═════════ 🔐 the code screen after sign-in ═════════ */
  var asked = false;
  function claimUntil() { var u = user(); if (!u) return Promise.resolve(0); return Promise.resolve().then(function () { return u.getIdTokenResult(); }).then(function (r) { return (r.claims && r.claims.mfaUntil) || 0; }, function () { return 0; }); }
  function check() {
    if (asked || !boss() || !user() || typeof FB_DB === 'undefined' || !FB_DB) return;
    asked = true;
    FB_DB.ref('tugwatch_mfa/' + user().uid + '/on').once('value').then(function (s) {
      if (!s.val()) return;
      return claimUntil().then(function (until) { if (until > Date.now() + 60000) return; ask(); });
    }).catch(function () { asked = false; });
  }
  function ask() {
    if ($i('tw-mfa')) return;
    var o = document.createElement('div'); o.id = 'tw-mfa';
    o.innerHTML = '<div class="tw-mfa-c"><div style="font-size:34px">🔐</div><div style="font-weight:900;font-size:19px;margin:4px 0">Two-step login</div><div style="font-size:13px;color:#475569;margin-bottom:12px">Type the 6-digit code from your authenticator app.</div>'
      + '<input id="tw-mfa-in" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••" spellcheck="false">'
      + '<div id="tw-mfa-e" style="min-height:18px;font-size:12.5px;color:#dc2626;margin-top:6px"></div>'
      + '<button class="btn btn-primary" id="tw-mfa-go" style="width:100%;margin-top:6px">Continue</button>'
      + '<button class="btn btn-ghost btn-sm" id="tw-mfa-out" style="margin-top:8px">Sign out</button></div>';
    document.body.appendChild(o);
    var inp = $i('tw-mfa-in'), err = $i('tw-mfa-e'), go = $i('tw-mfa-go');
    setTimeout(function () { inp.focus(); }, 50);
    var send = function () {
      var c = inp.value.replace(/\D/g, ''); if (c.length !== 6) { err.textContent = 'Six digits, please'; return; }
      go.disabled = true; go.textContent = 'Checking…'; err.textContent = '';
      call('verify', { code: c }).then(function () { return user().getIdToken(true); }).then(function () { o.remove(); toastx('🔐 Verified for 12 hours'); })
        .catch(function (e) { err.textContent = /wrong/i.test(e.message) ? 'That code is not right — try the newest one' : e.message; go.disabled = false; go.textContent = 'Continue'; inp.select(); });
    };
    go.onclick = send; inp.addEventListener('input', function () { if (inp.value.replace(/\D/g, '').length === 6) send(); });
    $i('tw-mfa-out').onclick = function () { try { if (typeof doLogout === 'function') doLogout(); else if (typeof logout === 'function') logout(); else location.reload(); } catch (e) { location.reload(); } };
  }
  setInterval(function () { if (!window.CU) { asked = false; var o = $i('tw-mfa'); if (o) o.remove(); } else check(); }, 1500);

  /* ═════════ 🔐 set up / switch off (My profile) ═════════ */
  window.twMfaSetup = function () {
    if (!boss()) return toastx('Two-step login is for Master and Admin', 'var(--warn)');
    var b = window.__twBox('tw-mfa-s', '🔐 Two-step login', 'A 6-digit code from your phone, on top of your password', '<div id="tw-mfa-b">Checking…</div>', 520);
    var box = $i('tw-mfa-b');
    call('status').then(function (st) {
      if (st.on) {
        box.innerHTML = '<div style="padding:8px 10px;border-radius:10px;background:#f0fdf4;color:#166534;font-weight:700">✅ Two-step login is ON for your account.</div><div style="font-size:13px;margin:10px 0 6px">To switch it off, type a current code:</div><div style="display:flex;gap:6px"><input class="fi" id="tw-mfa-off" inputmode="numeric" maxlength="6" placeholder="6-digit code" style="max-width:160px" spellcheck="false"><button class="btn btn-outline" id="tw-mfa-offb">Switch off</button></div><div id="tw-mfa-m" style="font-size:12.5px;margin-top:6px"></div>';
        $i('tw-mfa-offb').onclick = function () { call('off', { code: $i('tw-mfa-off').value }).then(function () { return user().getIdToken(true); }).then(function () { b.remove(); toastx('🔐 Two-step login switched off'); }).catch(function (e) { $i('tw-mfa-m').textContent = e.message; }); };
        return;
      }
      box.innerHTML = '<ol style="font-size:13.5px;line-height:1.7;padding-left:18px;margin:0 0 8px"><li>Install <b>Google Authenticator</b> or <b>Microsoft Authenticator</b> on your phone.</li><li>Press <b>Start</b>, then scan the QR code with the app.</li><li>Type the 6-digit code it shows.</li></ol><button class="btn btn-primary" id="tw-mfa-start">Start</button>';
      $i('tw-mfa-start').onclick = function () {
        box.innerHTML = 'Preparing…';
        loadQR().then(function () { return call('start', { name: (window.CU && (CU.username || CU.name)) || 'TugWatch' }); }).then(function (r) {
          var qr = ''; try { var q = qrcode(0, 'M'); q.addData(r.uri); q.make(); qr = q.createSvgTag({ cellSize: 5, margin: 2 }); } catch (e) {}
          box.innerHTML = '<div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center"><div style="background:#fff;padding:6px;border-radius:10px;border:1px solid var(--b1)">' + (qr || '(QR not available)') + '</div><div style="font-size:12.5px;max-width:240px">Can\'t scan? In the app choose “Enter a setup key” and type:<div style="font-family:monospace;font-size:13px;word-break:break-all;margin-top:4px;padding:6px;background:var(--bg2,#f1f5f9);border-radius:8px">' + E(r.secret.replace(/(.{4})/g, '$1 ').trim()) + '</div></div></div>'
            + '<div style="display:flex;gap:6px;margin-top:12px"><input class="fi" id="tw-mfa-c1" inputmode="numeric" maxlength="6" placeholder="6-digit code" style="max-width:160px" spellcheck="false"><button class="btn btn-primary" id="tw-mfa-ok">Switch on</button></div><div id="tw-mfa-m" style="font-size:12.5px;margin-top:6px;color:#dc2626"></div>'
            + '<div style="font-size:12px;color:var(--t3);margin-top:8px">Lost your phone? Run <b>RESET_TWO_STEP.command</b> from the update folder on your Mac — it switches two-step login off for everyone.</div>';
          $i('tw-mfa-ok').onclick = function () { call('confirm', { code: $i('tw-mfa-c1').value }).then(function () { return user().getIdToken(true); }).then(function () { b.remove(); toastx('🔐 Two-step login is ON'); try { audit('🔐 Two-step login switched on by @' + CU.username, 'var(--ok)'); } catch (e) {} }).catch(function (e) { $i('tw-mfa-m').textContent = e.message; }); };
        }).catch(function (e) { box.innerHTML = '❌ ' + E(e.message) + '<div style="font-size:12px;color:var(--t3);margin-top:6px">The cloud part comes with this update: run <b>UPDATE_DAILY_EMAIL.command</b> once, then try again.</div>'; });
      };
    }).catch(function (e) { box.innerHTML = '❌ ' + E(e.message) + '<div style="font-size:12px;color:var(--t3);margin-top:6px">The cloud part comes with this update: run <b>UPDATE_DAILY_EMAIL.command</b> once, then try again.</div>'; });
  };
  /* the button in My profile */
  setInterval(function () {
    var m = document.querySelector('#m-my-profile-modal.on .modal, #m-my-profile-modal .modal'); if (!m || !boss() || m.querySelector('.tw-mfa-b')) return;
    var f = m.querySelector('.modal-footer'); if (!f) return;
    var d = document.createElement('div'); d.className = 'tw-mfa-b'; d.style.cssText = 'margin-top:10px;padding:8px 10px;border-radius:10px;background:var(--bg2,#f1f5f9);font-size:13px;display:flex;justify-content:space-between;align-items:center;gap:8px';
    d.innerHTML = '<span>🔐 <b>Two-step login</b> — a code from your phone on top of your password</span><button class="btn btn-outline btn-sm" onclick="twMfaSetup()">Set up / change</button>';
    f.insertAdjacentElement('beforebegin', d);
  }, 1200);

  /* ═════════ 🧯 backup + restore point health (⏱ Speed check, Master) ═════════ */
  window.twBackupHealth = function () {
    if (typeof FB_DB === 'undefined' || !FB_DB) return Promise.resolve(null);
    return Promise.all([FB_DB.ref('tugwatch_backups_meta/auto').once('value').then(function (s) { return s.val(); }, function () { return null; }), FB_DB.ref('tugwatch_backups_meta/cloudLast').once('value').then(function (s) { return s.val(); }, function () { return null; })]);
  };
  setInterval(function () {
    var m = document.querySelector('#tw-spd .modal'); if (!m || m.querySelector('.tw-bkh') || !boss()) return;
    var d = document.createElement('div'); d.className = 'tw-bkh'; d.style.cssText = 'margin:4px 0 8px;font-size:13px;padding:7px 10px;border-radius:10px;background:#f1f5f9;color:#0f172a;opacity:1'; d.textContent = '🧯 Checking backups…';
    var t = m.querySelector('.modal-title'); (t || m.firstChild).insertAdjacentElement('afterend', d);
    twBackupHealth().then(function (r) {
      if (!r) { d.textContent = '🧯 Backups: offline'; return; }
      var a = r[0] || {}, v = a.verify, c = r[1], ago = function (t) { var h = Math.round((Date.now() - t) / 3600000); return h < 1 ? 'just now' : h < 48 ? h + ' h ago' : Math.round(h / 24) + ' days ago'; };
      d.innerHTML = '🧯 <b>Nightly backup:</b> ' + (a.last ? ago(a.last.at) + ' (' + ((a.last.bytes || 0) / 1048576).toFixed(1) + ' MB)' : 'none yet') + (v ? (v.ok ? ' · ✅ read back and counted (' + v.records + ' records)' : ' · ⚠️ check failed' + (v.mismatch && v.mismatch.length ? ' (' + E(v.mismatch.join(', ')) + ')' : '')) : '')
        + '<br>🧯 <b>Cloud restore point:</b> ' + (c ? ago(c.at) : 'not yet — run UPDATE_DAILY_EMAIL.command once');
    });
  }, 1000);
  /* the cloud saw records go missing: tell the Master once */
  var alarmSeen = 0;
  setInterval(function () {
    if (!window.CU || CU.role !== 'master' || typeof FB_DB === 'undefined' || !FB_DB || alarmSeen) return; alarmSeen = 1;
    var q; try { q = FB_DB.ref('tugwatch_meta/dataAlarms').limitToLast(1).once('value'); } catch (e) { return; }
    q.then(function (s) {
      var v = s.val(); if (!v) return; var a = v[Object.keys(v)[0]]; if (!a || Date.now() - a.at > 3 * 864e5) return;
      var key = 'tw_alarm_' + a.at; try { if (localStorage.getItem(key)) return; localStorage.setItem(key, '1'); } catch (e) {}
      window.__twBox('tw-alarm', '⚠️ Records missing', 'The cloud noticed lists that lost records within 6 hours', '<div style="font-size:13.5px">' + (a.drops || []).map(function (d) { return '<div><b>' + E(d[0]) + '</b>: ' + d[1] + ' → ' + d[2] + '</div>'; }).join('') + '<div style="margin-top:10px">If that was not on purpose, open <a href="#" onclick="document.getElementById(\'tw-alarm\').remove();if(window.twDataCheck)twDataCheck();return false">🔎 Data check</a> and put them back.</div></div>', 520);
    }).catch(function () {});
  }, 8000);

  /* ═════════ 🐞 crash reports (opt-in) ═════════ */
  /* 9.99.72: the key is remembered on each device, so start-up and sign-in errors are caught too */
  /* 9.99.73: TugWatch's own Sentry project (EU). A DSN is a public address — it only lets the app send error reports.
     Master can still paste another one, or type  off  to stop reports. */
  var TW_DSN = 'https://883b0393ca5ed7da2650da28dbead34d@o4512695277322240.ingest.de.sentry.io/4512695288004688';
  function dsn() { var c = (window.DB && DB.masterConfig) || {}, d = String(c.sentryDsn || '').trim(); if (/^off$/i.test(d)) return ''; if (!d) d = TW_DSN; try { if (d) localStorage.setItem('tw_sentry_dsn', d); else if (window.DB && DB.masterConfig && 'sentryDsn' in DB.masterConfig) localStorage.removeItem('tw_sentry_dsn'); if (!d) d = localStorage.getItem('tw_sentry_dsn') || ''; } catch (e) {} return d; }
  var sentryOn = false;
  function startSentry() {
    var d = dsn(); if (sentryOn || !/^https:\/\/[^@]+@[^/]+\/\d+$/.test(d)) return; sentryOn = true;
    var s = document.createElement('script'); s.src = 'vendor/sentry.min.js';
    s.onload = function () {
      try {
        var S = window.Sentry;
        var client = new S.BrowserClient({ dsn: d, release: 'tugwatch@' + (window.TW_APP_VERSION || ''), environment: location.hostname, transport: S.makeFetchTransport, stackParser: S.defaultStackParser, integrations: [S.globalHandlersIntegration(), S.linkedErrorsIntegration(), S.dedupeIntegration()], sampleRate: 1, maxBreadcrumbs: 0, sendDefaultPii: false,
          beforeSend: function (ev) {
            /* only the error itself: no request bodies, no form text, no user details beyond the login name's role */
            try { delete ev.request; ev.breadcrumbs = []; ev.extra = {}; ev.user = { id: window.CU ? String(CU.role || '') : '' }; ev.tags = Object.assign({}, ev.tags || {}, { page: ((document.querySelector('.page.on') || {}).id || '').replace(/^p-/, '') }); } catch (e) {}
            return ev;
          } });
        S.getCurrentScope().setClient(client); client.init();
        window.__twSentry = client;
      } catch (e) { console.warn('Sentry', e); }
    };
    document.head.appendChild(s);
  }
  setInterval(startSentry, 5000); startSentry();
  window.twSentrySetup = function () {
    if (!window.CU || CU.role !== 'master') return toastx('Master only', 'var(--warn)');
    var b = window.__twBox('tw-sentry', '🐞 Crash reports (Sentry)', 'Errors only — no records, no typed text, no passwords', '<ol style="font-size:13.5px;line-height:1.7;padding-left:18px;margin:0 0 10px"><li>Make a free account at <b>sentry.io</b> → Create project → <b>Browser JavaScript</b>.</li><li>Copy the <b>DSN</b> it shows (starts with https:// and ends with a number).</li><li>Paste it here and save. Leave empty to switch off.</li></ol><input class="fi" id="tw-sen-d" placeholder="https://…@….ingest.sentry.io/1234567" value="' + E(dsn()) + '" spellcheck="false" data-nocaps><div style="display:flex;justify-content:flex-end;margin-top:10px"><button class="btn btn-primary" id="tw-sen-s">💾 Save</button></div>', 560);
    $i('tw-sen-s').onclick = function () { var v = $i('tw-sen-d').value.trim(); if (v && !/^https:\/\/[^@]+@[^/]+\/\d+$/.test(v)) { toastx('That does not look like a Sentry DSN', 'var(--warn)'); return; } DB.masterConfig = DB.masterConfig || {}; DB.masterConfig.sentryDsn = v; try { saveDB(); TWSync.syncNow(['masterConfig']); } catch (e) {} b.remove(); toastx(v ? '🐞 Crash reports on (from next reload)' : '🐞 Crash reports off'); };
  };
  /* reach it from ⏱ Speed check (Master) */
  setInterval(function () { var m = document.querySelector('#tw-spd .modal'); if (!m || m.querySelector('.tw-sen-b') || !window.CU || CU.role !== 'master') return; var x = document.createElement('button'); x.className = 'btn btn-sm tw-sen-b'; x.style.cssText = 'background:#fff;color:#0f172a;border:1px solid #cbd5e1;font-weight:700;margin:6px 0;opacity:1;pointer-events:auto;position:relative;z-index:5'; x.textContent = '🐞 Crash reports' + (dsn() ? ' (on)' : ''); x.onclick = window.twSentrySetup; var t = m.querySelector('.tw-bkh') || m.querySelector('.modal-title'); if (t) t.insertAdjacentElement('afterend', x); }, 1200);

  var st = document.createElement('style');
  st.textContent = '#tw-mfa{position:fixed;inset:0;z-index:2147483200;background:rgba(15,23,42,.72);display:flex;align-items:center;justify-content:center;padding:16px}.tw-mfa-c{background:#fff;border-radius:20px;padding:24px 22px;max-width:340px;width:100%;text-align:center;box-shadow:0 30px 70px rgba(0,0,0,.35)}'
    + '#tw-mfa-in{width:100%;font-size:28px;letter-spacing:.4em;text-align:center;padding:10px;border:2px solid #cbd5e1;border-radius:14px;font-family:ui-monospace,monospace;color:#0f172a}#tw-mfa-in:focus{outline:0;border-color:#2563eb;box-shadow:0 0 0 4px rgba(37,99,235,.15)}';
  (document.head || document.documentElement).appendChild(st);
})();
