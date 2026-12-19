/* ═══════════════════════════════════════════════════════════════════════
   TugWatch 9.85 — clean screens on phone and computer + app PIN
   • Search panel: it sat inside the glass sidebar, so on a computer it was squeezed
     into the sidebar strip and on a phone it was off the screen. Pop-up panels now
     live on the page itself.
   • Phone top bar: search, cloud, ⋯ and your photo — no more icons on top of each other.
     Corrections / Customise / Jump / Lock / PIN are in ⋯.
   • The phone alert strip no longer sits under the page; pages start below it.
   • Dashboard cards wrap on phones; the “Customise” button no longer sits on a banner;
     the + and chat buttons leave room at the end of every page.
   • 🔢 App PIN (per device): TugWatch asks for the PIN when it opens and after being
     away; 5 wrong tries = sign in with the password again. Works with fingerprint.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  var $i = function (id) { return document.getElementById(id); };
  var E = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var phone = function () { return window.matchMedia('(max-width: 768px)').matches; };
  var me = function () { return window.CU ? String(CU.username || CU.name || '').toUpperCase() : ''; };

  /* ───────────── 1. pop-up panels out of the sidebar / top bar ───────────── */
  var TRAP = '#sidebar .overlay, #topbar .overlay, #sidebar #global-search-panel, #topbar #global-search-panel, #sidebar #global-search-results, #topbar #global-search-results, #sidebar [style*="position:fixed"], #topbar [style*="position:fixed"]';
  function freePanels() { document.querySelectorAll(TRAP).forEach(function (el) { if (el.closest('.nav-item')) return; document.body.appendChild(el); }); }
  freePanels(); setInterval(freePanels, 2500);
  if (typeof openSearchPanel === 'function') { var oOSP = openSearchPanel; openSearchPanel = window.openSearchPanel = function () { freePanels(); return oOSP.apply(this, arguments); }; }
  if (typeof toggleGlobalSearch === 'function') { var oTGS = toggleGlobalSearch; toggleGlobalSearch = window.toggleGlobalSearch = function () { freePanels(); return oTGS.apply(this, arguments); }; }

  /* ───────────── 2. phone top bar: one tidy row ───────────── */
  function tidyTopbar() {
    var acts = $i('topbar-actions'), av = $i('hdr-user-av'), ms = $i('mob-search-btn'); if (!acts) return;
    var more = $i('tw-more-btn');
    if (!more) {
      more = document.createElement('button'); more.id = 'tw-more-btn'; more.className = 'btn btn-outline btn-sm tw-ro-ok'; more.title = 'More'; more.textContent = '⋯';
      more.onclick = function (ev) { ev.stopPropagation(); moreMenu(more); };
      acts.appendChild(more);
    }
    if (window.matchMedia('(max-width: 1280px)').matches) {
      if (ms && ms.parentNode !== acts) acts.insertBefore(ms, acts.firstChild);
      if (av && av.parentNode === acts && more.nextSibling !== av) acts.insertBefore(more, av);
    }
  }
  function moreMenu(btn) {
    var old = $i('tw-more-pop'); if (old) { old.remove(); return; }
    var items = [
      ['⚡', 'Jump to…', function () { var b = $i('tw-jump-btn'); if (b) b.click(); else if (typeof toggleGlobalSearch === 'function') toggleGlobalSearch(); }],
      ['✏️', 'Corrections', function () { var b = $i('tw-crx-btn'); if (b) b.click(); }, !!$i('tw-crx-btn')],
      ['🎨', 'Customise', function () { if (typeof twCustomise === 'function') twCustomise(); }],
      ['📱', 'This device (notifications, fingerprint, PIN)', function () { if (typeof twCustomise === 'function') twCustomise('dev'); }],
      ['🔢', pinOn() ? 'Change / remove PIN' : 'Set an app PIN', function () { pinSetup(); }],
      ['🔒', 'Lock now', function () { lockNow(); }, pinOn()]
    ].filter(function (x) { return x[3] !== false; });
    var d = document.createElement('div'); d.id = 'tw-more-pop';
    d.innerHTML = items.map(function (x, i) { return '<button data-i="' + i + '"><span>' + x[0] + '</span>' + E(x[1]) + '</button>'; }).join('');
    document.body.appendChild(d);
    var r = btn.getBoundingClientRect(); d.style.top = (r.bottom + 6) + 'px'; d.style.right = Math.max(8, innerWidth - r.right) + 'px';
    d.onclick = function (ev) { var b = ev.target.closest('button[data-i]'); if (!b) return; d.remove(); items[+b.getAttribute('data-i')][2](); };
    setTimeout(function () { document.addEventListener('click', function cl(ev) { if (!d.contains(ev.target)) { d.remove(); document.removeEventListener('click', cl, true); } }, true); }, 0);
  }
  /* alert ticker on phones: dot + moving text + ⚙ only */
  function tidyTicker() {
    var bar = $i('fleet-live-ticker-bar'); if (!bar) return;
    var lab = bar.querySelector('.ticker-label'), mv = bar.querySelector('.ticker-move-container'), ed = bar.querySelector('.ticker-edit-btn'), ph = phone();
    var set = function (el, k, v) { if (!el) return; if (ph) { if (el.dataset['tw' + k] == null) el.dataset['tw' + k] = el.style.getPropertyValue(k) + '|' + el.style.getPropertyPriority(k); el.style.setProperty(k, v, 'important'); } else if (el.dataset['tw' + k] != null) { var o = el.dataset['tw' + k].split('|'); el.style.setProperty(k, o[0], o[1]); delete el.dataset['tw' + k]; } };
    set(lab, 'font-size', '0px'); set(lab, 'padding', '0 10px'); set(lab, 'gap', '0px'); set(lab, 'flex', '0 0 auto');
    set(ed, 'font-size', '15px'); set(ed, 'padding', '0 10px'); set(ed, 'flex', '0 0 auto'); set(ed, 'max-width', '44px'); set(ed, 'overflow', 'hidden'); set(ed, 'white-space', 'nowrap');
    set(mv, 'min-width', '0px'); set(mv, 'flex', '1 1 auto');
    if (ed) { if (ph && !ed.dataset.twTxt) { ed.dataset.twTxt = ed.innerHTML; ed.innerHTML = '⚙️'; ed.title = 'Edit Alert Ticker'; } else if (!ph && ed.dataset.twTxt) { ed.innerHTML = ed.dataset.twTxt; delete ed.dataset.twTxt; } }
  }
  setInterval(function () { try { tidyTopbar(); tidyTicker(); } catch (e) {} }, 1500);

  /* ───────────── 3. phone alert strip: pages start below it ───────────── */
  setInterval(function () {
    var s = $i('tw-mob-alert'), c = $i('content'), h = 0;
    if (s && c && getComputedStyle(s).display !== 'none' && s.offsetParent) h = s.offsetTop + s.offsetHeight + 8;
    var v = h ? h + 'px' : '0px'; if (document.documentElement.style.getPropertyValue('--tw-strip-h') !== v) document.documentElement.style.setProperty('--tw-strip-h', v);
    document.body.classList.toggle('tw-has-strip', !!h);
  }, 800);

  /* ───────────── 4. 🔢 App PIN ───────────── */
  function pinKey() { return 'tw_pin_' + me(); }
  function pinData() { try { return JSON.parse(localStorage.getItem(pinKey()) || 'null'); } catch (e) { return null; } }
  function pinOn() { return !!(window.CU && pinData()); }
  window.twPinOn = pinOn;
  var b64 = function (buf) { var s = '', a = new Uint8Array(buf); for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); };
  var unb64 = function (s) { var r = atob(s), a = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) a[i] = r.charCodeAt(i); return a; };
  function hashPin(pin, salt) {
    var enc = new TextEncoder();
    return crypto.subtle.importKey('raw', enc.encode(pin + '|' + me()), 'PBKDF2', false, ['deriveBits'])
      .then(function (k) { return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: salt, iterations: 150000 }, k, 256); }).then(b64);
  }
  function pinSetup() {
    var on = pinOn(), d = pinData() || {}, old = $i('tw-pin-set'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-pin-set'; m.className = 'overlay on'; m.style.zIndex = 10085;
    m.innerHTML = '<div class="modal" style="max-width:380px"><div class="modal-title">🔢 App PIN</div><div class="modal-sub">For this device only (' + E(navigator.platform || 'this device') + '). TugWatch asks for it when it opens. 5 wrong tries = sign in with your password again.</div>'
      + '<div class="fg"><label class="fl">' + (on ? 'New PIN' : 'PIN') + ' (4–6 digits)</label><input class="fi tw-pin-in" id="pin-a" type="password" inputmode="numeric" maxlength="6" autocomplete="off"></div>'
      + '<div class="fg"><label class="fl">Type it again</label><input class="fi tw-pin-in" id="pin-b" type="password" inputmode="numeric" maxlength="6" autocomplete="off"></div>'
      + '<div class="fg"><label class="fl">Ask again after TugWatch was away for</label><select class="fi" id="pin-after">' + [[0, 'every time'], [1, '1 minute'], [5, '5 minutes'], [15, '15 minutes'], [60, '1 hour']].map(function (x) { return '<option value="' + x[0] + '"' + ((d.after == null ? 5 : d.after) === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></div>'
      + '<div class="modal-footer">' + (on ? '<button class="btn btn-ghost" id="pin-off" style="color:var(--err)">Remove PIN</button>' : '') + '<button class="btn btn-ghost" onclick="document.getElementById(\'tw-pin-set\').remove()">Cancel</button><button class="btn btn-primary" id="pin-ok">Save PIN</button></div></div>';
    document.body.appendChild(m);
    $i('pin-ok').onclick = function () {
      var a = $i('pin-a').value, b = $i('pin-b').value;
      if (!/^\d{4,6}$/.test(a)) { uiAlert('The PIN must be 4 to 6 digits.'); return; }
      if (a !== b) { uiAlert('The two PINs are not the same.'); return; }
      if (/^(\d)\1+$/.test(a) || '0123456789'.indexOf(a) >= 0 || '9876543210'.indexOf(a) >= 0) { uiAlert('Please choose a PIN that is harder to guess (not 1111 or 1234).'); return; }
      var salt = crypto.getRandomValues(new Uint8Array(16));
      hashPin(a, salt).then(function (h) {
        localStorage.setItem(pinKey(), JSON.stringify({ salt: b64(salt), hash: h, len: a.length, after: +$i('pin-after').value, fails: 0, at: Date.now() }));
        m.remove(); toast('🔢 PIN set for this device', 'var(--ok)'); try { audit('App PIN set on a device', 'var(--accent)'); } catch (e) {}
      }).catch(function () { uiAlert('This browser cannot set a PIN here (it needs the secure https address).'); });
    };
    var off = $i('pin-off'); if (off) off.onclick = function () { localStorage.removeItem(pinKey()); m.remove(); toast('PIN removed for this device'); try { audit('App PIN removed on a device', 'var(--t3)'); } catch (e) {} };
  }
  window.twPinSetup = pinSetup;
  var entered = '', hiddenAt = 0;
  function lockNow() { if (pinOn()) pinLock(); }
  function pinLock() {
    if (!pinOn() || $i('tw-pin-lock')) return;
    entered = '';
    var bio = typeof twBioOn === 'function' && twBioOn();
    var o = document.createElement('div'); o.id = 'tw-pin-lock';
    o.innerHTML = '<div class="tw-pl-box"><div class="tw-pl-ic">🔒</div><div class="tw-pl-t">Enter your PIN</div><div class="tw-pl-n">' + E((CU && CU.name) || '') + '</div>'
      + '<div class="tw-pl-dots" id="tw-pl-dots"></div><div class="tw-pl-msg" id="tw-pl-msg"></div>'
      + '<div class="tw-pl-pad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, bio ? '👆' : '', 0, '⌫'].map(function (k) { return '<button' + (k === '' ? ' disabled style="visibility:hidden"' : '') + ' data-k="' + k + '">' + k + '</button>'; }).join('') + '</div>'
      + '<button class="tw-pl-pw" id="tw-pl-pw">Forgot PIN — sign in with password</button></div>';
    document.body.appendChild(o);
    dots();
    o.querySelector('.tw-pl-pad').onclick = function (ev) { var b = ev.target.closest('button[data-k]'); if (b) key(b.getAttribute('data-k')); };
    $i('tw-pl-pw').onclick = function () { localStorage.removeItem(pinKey()); o.remove(); var l = $i('tw-lock'); if (l) l.remove(); if (typeof doLogout === 'function') doLogout(); };
    document.addEventListener('keydown', kb, true);
  }
  function kb(ev) { if (!$i('tw-pin-lock')) { document.removeEventListener('keydown', kb, true); return; } if (/^\d$/.test(ev.key)) key(ev.key); else if (ev.key === 'Backspace') key('⌫'); else return; ev.preventDefault(); ev.stopPropagation(); }
  function dots(err) { var d = $i('tw-pl-dots'); if (!d) return; var n = (pinData() || {}).len || 4; d.innerHTML = Array.apply(null, Array(n)).map(function (_, i) { return '<i class="' + (i < entered.length ? 'on' : '') + '"></i>'; }).join(''); d.classList.toggle('err', !!err); }
  var checking = false;
  function key(k) {
    if (checking) return;
    if (k === '👆') { var g = $i('tw-lock-go'); if (g) g.click(); return; }
    if (k === '⌫') { entered = entered.slice(0, -1); dots(); return; }
    if (entered.length >= 6) return; entered += k; dots();
    if (entered.length >= ((pinData() || {}).len || 4)) check();
  }
  function check() {
    var d = pinData(); if (!d) { unlockAll(); return; }
    var tryPin = entered; checking = true;
    hashPin(tryPin, unb64(d.salt)).then(function (h) {
      checking = false;
      if (h === d.hash) { d.fails = 0; localStorage.setItem(pinKey(), JSON.stringify(d)); unlockAll(); return; }
      d.fails = (d.fails || 0) + 1; localStorage.setItem(pinKey(), JSON.stringify(d));
      var left = 5 - d.fails, msg = $i('tw-pl-msg');
      if (left <= 0) { localStorage.removeItem(pinKey()); if (msg) msg.textContent = 'Too many wrong tries — sign in with your password.'; setTimeout(function () { var o = $i('tw-pin-lock'); if (o) o.remove(); if (typeof doLogout === 'function') doLogout(); }, 1200); return; }
      if (msg) msg.textContent = 'Wrong PIN — ' + left + ' tr' + (left === 1 ? 'y' : 'ies') + ' left'; entered = ''; dots(true);
    }).catch(function () { checking = false; });
  }
  function unlockAll() { var o = $i('tw-pin-lock'); if (o) o.remove(); var l = $i('tw-lock'); if (l) l.remove(); document.removeEventListener('keydown', kb, true); }
  /* fingerprint success removes #tw-lock → the PIN screen goes too */
  new MutationObserver(function (ms) { ms.forEach(function (m) { [].forEach.call(m.removedNodes, function (n) { if (n.id === 'tw-lock' && window.CU && $i('tw-pin-lock')) unlockAll(); }); }); }).observe(document.body, { childList: true });
  var started = false;
  setInterval(function () { if (window.CU && !started) { started = true; if (pinOn()) pinLock(); } if (!window.CU) { started = false; var o = $i('tw-pin-lock'); if (o) o.remove(); } }, 700);
  document.addEventListener('visibilitychange', function () {
    if (!pinOn()) return;
    if (document.hidden) hiddenAt = Date.now();
    else { var d = pinData() || {}; if (hiddenAt && Date.now() - hiddenAt >= (d.after == null ? 5 : +d.after) * 60000) pinLock(); }
  });
  /* PIN row in Customise › 📱 This device */
  setInterval(function () {
    var rows = $i('tw-dev-rows'); if (!rows || rows.textContent.trim() === '…' || $i('dv-pin-row')) return;
    var on = pinOn(), d = pinData() || {};
    rows.insertAdjacentHTML('beforeend', '<div class="tw-cz-row" id="dv-pin-row"><div class="tw-cz-l">🔢 App PIN<div class="tw-cz-h">' + (on ? 'On — asks ' + (d.after ? 'after ' + d.after + ' min away' : 'every time') : 'Ask for a 4–6 digit PIN when TugWatch opens') + '</div></div><div class="tw-cz-c"><button class="btn btn-' + (on ? 'outline' : 'primary') + ' btn-sm" onclick="twPinSetup()">' + (on ? 'Change / remove' : 'Set PIN') + '</button></div></div>');
  }, 700);

  /* ───────────── styles ───────────── */
  var st = document.createElement('style');
  st.textContent = [
    '#global-search-panel{position:fixed!important;inset:0!important}',
    '#tw-more-btn{display:none;font-size:18px!important;line-height:1;min-width:34px;padding:4px 8px!important}',
    '#tw-more-pop{position:fixed;z-index:100500;background:var(--s1,#fff);border:1px solid var(--b2,#e5e7eb);border-radius:16px;box-shadow:0 18px 44px rgba(15,23,42,.2);padding:6px;min-width:250px}',
    '#tw-more-pop button{display:flex;gap:10px;align-items:center;width:100%;border:0;background:transparent;padding:11px 12px;border-radius:11px;font-size:14px;text-align:left;color:inherit;cursor:pointer}#tw-more-pop button:hover{background:var(--s2,#f1f5f9)}#tw-more-pop span{width:22px;text-align:center}',
    '@media(max-width:768px){',
    '  #tw-jump-btn,#tw-cz-btn,#tw-crx-btn{display:none!important}#tw-more-btn{display:inline-flex!important;align-items:center;justify-content:center}',
    '  #topbar-actions{gap:6px!important;margin-left:auto}#mob-search-btn{position:static!important;order:0;margin:0!important}#page-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '  #topbar{gap:8px}#topbar-actions>*{flex-shrink:0}',
    '  body.tw-has-strip #content>.page{top:var(--tw-strip-h,0px)!important}#tw-mob-alert{position:relative;z-index:2}',
    '  #content>.page{padding-bottom:170px!important}',
    '  #tw-push-card{flex-direction:column!important;align-items:stretch!important;text-align:left}#tw-push-card>*{min-width:0!important;max-width:100%!important}',
    '  #p-dashboard>div[style*="space-between"]{flex-wrap:wrap!important;gap:10px!important}#p-dashboard>div[style*="space-between"]>*{min-width:0!important;max-width:100%!important;flex:1 1 100%!important}#p-dashboard>div[style*="space-between"] *{overflow-wrap:anywhere}',
    '}',
    /* laptops: keep the top-bar search usable — the subtitle goes first, then the box becomes a 🔍 button */
    '@media(max-width:1600px) and (min-width:769px){#breadcrumb{display:none!important}#global-search-wrap{min-width:170px!important}}',
    '@media(max-width:1280px) and (min-width:769px){#global-search-wrap,#breadcrumb{display:none!important}#mob-search-btn{display:flex!important;position:static!important}#tw-jump-btn,#tw-cz-btn,#tw-crx-btn,[id*="clock"],#tw-tb-clock{display:none!important}#tw-more-btn{display:inline-flex!important;align-items:center;justify-content:center}#header-user-widget{max-width:150px}#topbar-actions{margin-left:auto}}',
    '@media(max-width:1000px) and (min-width:769px){#tw-ap-btn,#tw-tools{font-size:0!important;min-width:38px}#tw-ap-btn::first-letter,#tw-tools::first-letter{font-size:15px}}',
    '@media(max-width:600px){.overlay .modal [style*="grid-template-columns"]:not(.tw-keep-grid){grid-template-columns:minmax(0,1fr)!important}}',
    '#p-dashboard>.btn.admin-only[style*="absolute"],#p-dashboard>button.btn-ghost.admin-only{position:static!important;display:flex!important;margin:0 0 8px auto!important;width:auto!important}',
    '@media(max-width:768px){#p-dashboard>.btn.admin-only[style*="absolute"],#p-dashboard>button.btn-ghost.admin-only{display:none!important}}',
    /* PIN screen */
    '#tw-pin-lock{position:fixed;inset:0;z-index:1000000;background:radial-gradient(800px 500px at 50% 0%,#1e3a8a,#0b1220 70%);color:#fff;display:flex;align-items:center;justify-content:center;padding:24px;font-family:inherit}',
    '.tw-pl-box{width:100%;max-width:320px;text-align:center}.tw-pl-ic{width:76px;height:76px;margin:0 auto 12px;border-radius:24px;background:rgba(255,255,255,.08);display:flex;align-items:center;justify-content:center;font-size:36px}',
    '.tw-pl-t{font-size:20px;font-weight:800}.tw-pl-n{color:#94a3b8;font-size:13px;margin:2px 0 18px}.tw-pl-dots{display:flex;justify-content:center;gap:14px;margin-bottom:8px;min-height:16px}.tw-pl-dots i{width:14px;height:14px;border-radius:50%;border:2px solid rgba(255,255,255,.5);transition:.15s}.tw-pl-dots i.on{background:#fff;border-color:#fff}',
    '.tw-pl-dots.err{animation:twShake .35s}@keyframes twShake{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}.tw-pl-msg{min-height:20px;color:#fca5a5;font-size:13px;margin-bottom:10px}',
    '.tw-pl-pad{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:0 auto 18px;max-width:270px}.tw-pl-pad button{height:66px;border-radius:50%;border:0;background:rgba(255,255,255,.1);color:#fff;font-size:26px;font-weight:600;cursor:pointer;transition:background .12s}.tw-pl-pad button:active{background:rgba(255,255,255,.28)}',
    '.tw-pl-pw{background:none;border:0;color:#93c5fd;font-size:13px;cursor:pointer;text-decoration:underline}'
  ].join('\n');
  document.head.appendChild(st);
})();
