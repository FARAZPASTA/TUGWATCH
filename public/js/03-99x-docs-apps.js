/* ═══════════════════════════════════════════════════════════════════════
   9.93.1 — Company documents, private folder, NautiQ and Cash Vouchers
   1. Document Vault → Company documents now lists EVERY stamp (main + extra)
      and the company's signatures, with a link to Stamps & signatures.
   2. 🔐 Private folder per company for secret papers. The list of files is
      locked with a folder password (never saved anywhere): without it,
      nobody — not staff, not someone holding the database — can see which
      files exist or open them. Every opening is logged.
   3. 🧭 NautiQ and 🧾 Cash Vouchers open inside TugWatch (menu → Home).
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function cos() { return (window.DB && DB.companies || []).filter(Boolean); }
  function coById(id) { return cos().filter(function (c) { return c.id === id; })[0] || null; }
  function master() { return !!(window.CU && CU.role === 'master'); }
  function myName() { return (window.CU && CU.name) || ''; }
  function save(cols, what) { try { saveDB(); } catch (e) {} try { TWSync.syncNow(cols || []); } catch (e) {} if (what) try { audit(what, 'var(--warn)'); } catch (e) {} }
  function cfg() { DB.masterConfig = DB.masterConfig || {}; return DB.masterConfig; }

  /* ═════════════ 1 · all stamps & signatures in Company documents ═════════════ */
  if (typeof window.twCoDocs === 'function') {
    var oDocs = window.twCoDocs;
    window.twCoDocs = function (c) {
      var out = oDocs.apply(this, arguments);
      try {
        var have = {}; out.forEach(function (d) { have[String(d.data).split('#')[0]] = 1; });
        var main = String(c.stampImage || c.stamp || '').split('#')[0];
        (c.extraStamps || []).filter(function (s) { return s && s.img; }).forEach(function (s) { var k = String(s.img).split('#')[0]; if (have[k] || k === main) return; have[k] = 1; out.push({ title: 'Stamp — ' + (s.name || 'extra'), name: (s.name || 'stamp') + '.png', data: s.img }); });
        if (window.TWSIGN) TWSIGN.all().filter(function (s) { return s.coIds.indexOf(c.id) >= 0 && TWSIGN.canUse(s); }).forEach(function (s) { if (have[s.img]) return; have[s.img] = 1; out.push({ title: 'Signature — ' + (s.name || ''), name: (s.name || 'signature') + '.png', data: s.img }); });
      } catch (e) {}
      return out;
    };
    try { twCoDocs = window.twCoDocs; } catch (e) {}
  }
  /* each company box in the Vault: Private folder + Stamps & signatures links */
  function vaultBoxes() {
    var box = $i('tw-vault-co'); if (!box) return;
    var grid = box.querySelector('div[style*="grid-template-columns"]'); if (!grid) return;
    [].forEach.call(grid.children, function (card, ci) {
      if (card.querySelector('.tw-pv-row')) return;
      var nm = (card.querySelector('b') || {}).textContent || '', c = cos().filter(function (x) { return String(x.name).trim() === nm.trim(); })[0] || cos()[ci]; if (!c) return;
      var n = c.privateBox ? c.privateBox.n || 0 : 0;
      card.insertAdjacentHTML('beforeend', '<div class="tw-pv-row"><button class="btn btn-sm tw-pv-btn" onclick="twPrivate(\'' + E(c.id) + '\')">🔐 Private folder' + (c.privateBox ? ' (' + n + ')' : '') + '</button><button class="btn btn-ghost btn-sm" onclick="go(\'signs\');setTimeout(function(){try{twSignsSet(\'co\',\'' + E(c.id) + '\')}catch(e){}},300)">✍️ Stamps &amp; signatures</button></div>');
    });
  }

  if (typeof window.twRenderVaultCompanies === 'function') { var oRV = window.twRenderVaultCompanies; window.twRenderVaultCompanies = function () { var r = oRV.apply(this, arguments); try { vaultBoxes(); } catch (e) {} return r; }; try { twRenderVaultCompanies = window.twRenderVaultCompanies; } catch (e) {} }

  /* ═════════════ 2 · private folder (locked with a password) ═════════════ */
  var KEYS = {}, IDLE = {};
  var te = new TextEncoder(), tdc = new TextDecoder();
  function b64(buf) { var s = '', a = new Uint8Array(buf); for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
  function unb64(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function derive(pass, salt) { return crypto.subtle.importKey('raw', te.encode(pass), 'PBKDF2', false, ['deriveKey']).then(function (k) { return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: 250000, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }); }
  function seal(key, salt, list) { var iv = crypto.getRandomValues(new Uint8Array(12)); return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, te.encode(JSON.stringify(list))).then(function (ct) { return { v: 1, salt: b64(salt), iv: b64(iv), ct: b64(ct), n: list.length, at: new Date().toISOString(), by: myName() }; }); }
  function open(key, box) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, key, unb64(box.ct)).then(function (pt) { return JSON.parse(tdc.decode(pt)); }); }
  function touch(id) { clearTimeout(IDLE[id]); IDLE[id] = setTimeout(function () { delete KEYS[id]; var m = $i('tw-pv'); if (m && m.dataset.co === id) { m.remove(); try { toast('🔐 Private folder locked (10 min without use)', 'var(--accent)'); } catch (e) {} } }, 10 * 60000); }
  function log(c, what) { try { DB.companyVaultLog = DB.companyVaultLog || []; DB.companyVaultLog.push({ coId: c.id, coName: c.name, by: myName(), role: (window.CU || {}).role, action: what, ts: new Date().toLocaleString('en-IN') }); } catch (e) {} save(['companyVaultLog']); try { audit('🔐 ' + c.name + ' private folder: ' + what, 'var(--warn)'); } catch (e) {} }
  function shell(c, inner, foot) {
    var o = $i('tw-pv'); if (o) o.remove();
    var m = document.createElement('div'); m.id = 'tw-pv'; m.className = 'overlay on'; m.style.zIndex = 150650; m.dataset.co = c.id;
    m.innerHTML = '<div class="modal" style="max-width:640px;max-height:92vh;display:flex;flex-direction:column"><div class="modal-title">🔐 Private folder — ' + E(c.name) + '</div><div style="overflow:auto;flex:1;min-height:0">' + inner + '</div><div class="modal-footer">' + (foot || '') + '<button class="btn btn-ghost" onclick="document.getElementById(\'tw-pv\').remove()">Close</button></div></div>';
    document.body.appendChild(m); return m;
  }
  window.twPrivate = function (coId) {
    var c = coById(coId); if (!c) return;
    if (!window.crypto || !crypto.subtle) return uiAlert('This browser cannot lock files. Use Chrome, Edge, Safari or Firefox (up to date).');
    if (KEYS[coId]) return showList(c);
    if (!c.privateBox) {
      if (!master()) return uiAlert('The Master has not made a private folder for ' + c.name + ' yet.');
      var m = shell(c, '<div class="tw-pv-note">Files here are locked with a <b>folder password</b>. TugWatch never saves the password — without it, nobody (staff, or anyone holding the database) can see which files are here or open them.<br><br>⚠️ <b>Keep the password safe</b> (for example in AegisVault). If it is lost, the files in this folder cannot be found again.</div>'
        + '<div class="fg"><label class="fl">Folder password (at least 8 characters)</label><input class="fi" type="password" id="tw-pv-p1" autocomplete="new-password" data-nocaps></div><div class="fg"><label class="fl">Type it again</label><input class="fi" type="password" id="tw-pv-p2" autocomplete="new-password" data-nocaps></div>',
        '<button class="btn btn-primary" id="tw-pv-mk">🔐 Make private folder</button>');
      $i('tw-pv-mk').onclick = function () {
        var a = $i('tw-pv-p1').value, b = $i('tw-pv-p2').value; if (a.length < 8) return uiAlert('Use at least 8 characters.'); if (a !== b) return uiAlert('The two passwords are not the same.');
        var salt = crypto.getRandomValues(new Uint8Array(16));
        derive(a, salt).then(function (k) { return seal(k, salt, []).then(function (box) { (coById(coId) || c).privateBox = box; c.privateBox = box; KEYS[coId] = { key: k, salt: salt, list: [] }; touch(coId); save(['companies']); log(c, 'private folder created'); m.remove(); showList(c); }); });
      };
      return;
    }
    var m2 = shell(c, '<div class="tw-pv-note">This folder has <b>' + (c.privateBox.n || 0) + '</b> file(s). Type the folder password to open it.</div><div class="fg"><label class="fl">Folder password</label><input class="fi" type="password" id="tw-pv-pw" autocomplete="current-password" data-nocaps></div>', '<button class="btn btn-primary" id="tw-pv-go">🔓 Open</button>');
    var go2 = function () {
      var p = $i('tw-pv-pw').value; if (!p) return; var btn = $i('tw-pv-go'); btn.disabled = true; btn.textContent = 'Opening…';
      var salt = unb64(c.privateBox.salt);
      derive(p, salt).then(function (k) { return open(k, c.privateBox).then(function (list) { KEYS[coId] = { key: k, salt: salt, list: list }; touch(coId); log(c, 'opened'); m2.remove(); showList(c); }); }).catch(function () { btn.disabled = false; btn.textContent = '🔓 Open'; log(c, 'wrong password tried'); uiAlert('Wrong password.'); });
    };
    $i('tw-pv-go').onclick = go2; $i('tw-pv-pw').onkeydown = function (e) { if (e.key === 'Enter') go2(); }; setTimeout(function () { var x = $i('tw-pv-pw'); x && x.focus(); }, 50);
  };
  function persist(c) { var K = KEYS[c.id]; return seal(K.key, K.salt, K.list).then(function (box) { var live = coById(c.id) || c; live.privateBox = box; c.privateBox = box; save(['companies']); }); }
  function showList(c) {
    var K = KEYS[c.id]; if (!K) return twPrivate(c.id); touch(c.id);
    var L = K.list;
    var m = shell(c, '<div class="tw-pv-note ok">🔓 Open on this device. It locks by itself after 10 minutes without use, or when you close TugWatch.</div>'
      + '<label class="tw-pv-drop" id="tw-pv-drop"><input type="file" id="tw-pv-f" multiple hidden>⬆ Add files — tap here or drop them</label>'
      + (L.length ? '<div class="tw-pv-list">' + L.map(function (f, i) { return '<div class="tw-pv-it"><span>' + (/pdf/i.test(f.type || f.name) ? '📄' : /image/i.test(f.type || '') ? '🖼' : '📎') + '</span><div><b>' + E(f.title || f.name) + '</b><small>' + E(f.name) + ' · ' + E(String(f.at || '').slice(0, 10)) + ' · ' + E(f.by || '') + '</small></div><button class="btn btn-outline btn-sm" data-v="' + i + '">👁 View</button><button class="btn btn-ghost btn-sm" data-r="' + i + '" title="Rename">✏️</button>' + (master() ? '<button class="btn btn-ghost btn-sm" data-d="' + i + '" title="Remove">🗑</button>' : '') + '</div>'; }).join('') + '</div>' : '<div class="empty" style="padding:24px">No files yet.</div>'),
      (master() ? '<button class="btn btn-outline" id="tw-pv-chg">🔑 Change password</button>' : '') + '<button class="btn btn-outline" id="tw-pv-lock">🔒 Lock now</button>');
    var add = function (files) {
      files = [].slice.call(files || []); if (!files.length) return;
      if (typeof twUploadMany !== 'function') return uiAlert('Upload is not ready — reload and try again.');
      var rnd = Array.from(crypto.getRandomValues(new Uint8Array(12))).map(function (x) { return x.toString(16).padStart(2, '0'); }).join('');
      toast('⬆ Uploading ' + files.length + ' file(s)…', 'var(--accent)');
      twUploadMany(files.map(function (f) { return { file: f, key: 'p', label: f.name }; }), 'private/' + rnd, function (up) {
        if (!up.length) return uiAlert('Upload failed — check the connection.');
        up.forEach(function (u) { L.push({ id: Math.random().toString(36).slice(2), title: u.name.replace(/\.\w{2,5}$/, '').replace(/[_-]+/g, ' ').toUpperCase(), name: u.name, url: u.url, type: u.type || '', at: new Date().toISOString(), by: myName() }); });
        persist(c).then(function () { log(c, up.length + ' file(s) added'); toast('🔐 Saved ✓', 'var(--ok)'); showList(c); });
      });
    };
    $i('tw-pv-f').onchange = function () { add(this.files); };
    var dz = $i('tw-pv-drop'); dz.ondragover = function (e) { e.preventDefault(); dz.classList.add('on'); }; dz.ondragleave = function () { dz.classList.remove('on'); }; dz.ondrop = function (e) { e.preventDefault(); dz.classList.remove('on'); add(e.dataTransfer.files); };
    [].forEach.call(m.querySelectorAll('[data-v]'), function (b) { b.onclick = function () { var f = L[+b.getAttribute('data-v')]; touch(c.id); log(c, 'a file was viewed'); twViewFile(f.url, f.name); }; });
    [].forEach.call(m.querySelectorAll('[data-r]'), function (b) { b.onclick = function () { var f = L[+b.getAttribute('data-r')]; var n = prompt('New name', f.title || f.name); if (!n) return; f.title = n.toUpperCase(); persist(c).then(function () { showList(c); }); }; });
    [].forEach.call(m.querySelectorAll('[data-d]'), function (b) { b.onclick = function () { var i = +b.getAttribute('data-d'), f = L[i]; if (!confirm('Remove “' + (f.title || f.name) + '” from the private folder? This cannot be undone.')) return; L.splice(i, 1); persist(c).then(function () { log(c, 'a file was removed'); showList(c); }); }; });
    $i('tw-pv-lock').onclick = function () { delete KEYS[c.id]; m.remove(); toast('🔒 Locked', 'var(--accent)'); };
    if ($i('tw-pv-chg')) $i('tw-pv-chg').onclick = function () {
      var a = prompt('New folder password (at least 8 characters)'); if (!a) return; if (a.length < 8) return uiAlert('Use at least 8 characters.'); var b2 = prompt('Type the new password again'); if (a !== b2) return uiAlert('The two passwords are not the same.');
      var salt = crypto.getRandomValues(new Uint8Array(16));
      derive(a, salt).then(function (k) { KEYS[c.id].key = k; KEYS[c.id].salt = salt; return persist(c); }).then(function () { log(c, 'password changed'); toast('🔑 Password changed ✓', 'var(--ok)'); });
    };
  }
  /* button in the company's own Document Vault window, too */
  setInterval(function () {
    var ov = [].filter.call(document.querySelectorAll('.overlay.on'), function (o) { return /Document Vault|Secure Document|Company Documents/i.test((o.querySelector('.modal-title,.modal-hdr') || {}).textContent || ''); })[0];
    if (ov && !ov.querySelector('.tw-pv-btn')) {
      var title = (ov.querySelector('.modal-title,.modal-hdr') || {}).textContent || '', c = cos().filter(function (x) { return title.toUpperCase().indexOf(String(x.name).toUpperCase()) >= 0; })[0];
      if (c) { var t = ov.querySelector('.modal-title,.modal-hdr'); t.insertAdjacentHTML('afterend', '<div class="tw-pv-row" style="margin:6px 0 10px"><button class="btn btn-sm tw-pv-btn" onclick="twPrivate(\'' + E(c.id) + '\')">🔐 Private folder' + (c.privateBox ? ' (' + (c.privateBox.n || 0) + ')' : '') + '</button></div>'); }
    }
    vaultBoxes();
  }, 1200);
  window.addEventListener('pagehide', function () { KEYS = {}; });

  /* ═════════════ 3 · NautiQ and Cash Vouchers inside TugWatch ═════════════ */
  var APPS = {
    nautiq: { label: 'NautiQ routes', icon: '🧭', url: 'https://nautiq.saarvin.in/', kw: 'nautiq route distance navigation passage plan eta sea miles' },
    'cash-vouchers': { label: 'Cash vouchers', icon: '🧾', url: 'https://saarvin-vouchers.netlify.app/', kw: 'cash voucher payment receipt petty cash expense statement' }
  };
  function appUrl(id) { var o = (cfg().appLinks || {})[id]; return o || APPS[id].url; }
  Object.keys(APPS).forEach(function (id) {
    var a = APPS[id];
    var t = setInterval(function () {
      var dash = $i('p-dashboard'), anchor = document.querySelector('#sidebar .nav-item[data-page="fleet-map"]') || document.querySelector('#sidebar .nav-item[data-page="dashboard"]'); if (!dash || !anchor) return;
      if (!$i('p-' + id)) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-' + id; dash.parentNode.appendChild(d); }
      if (!document.querySelector('.nav-item[data-page="' + id + '"]')) { var n = document.createElement('div'); n.className = 'nav-item'; n.setAttribute('data-page', id); n.textContent = a.label; var after = id === 'cash-vouchers' ? (document.querySelector('#sidebar .nav-item[data-page="nautiq"]') || anchor) : anchor; after.parentNode.insertBefore(n, after.nextSibling); }
      try { PAGE_HOOKS[id] = 'twRenderApp_' + id.replace(/-/g, '_'); PAGE_TITLES[id] = a.label; } catch (e) {}
      try { if (typeof SYSTEM_SEARCH_PAGES !== 'undefined') SYSTEM_SEARCH_PAGES.push({ name: a.label, keywords: a.kw, icon: a.icon, page: id, sub: a.label }); } catch (e) {}
      clearInterval(t);
    }, 800);
    window['twRenderApp_' + id.replace(/-/g, '_')] = function () { renderApp(id); };
  });
  /* 9.99.43: a NautiQ or Cash-voucher page you have left keeps running out of sight (the map especially) and makes the
     rest of TugWatch heavier — close it 30 seconds after you leave; coming back opens it again */
  var leftAt = {};
  setInterval(function () {
    Object.keys(APPS).forEach(function (id) {
      var p = $i('p-' + id), fr = p && p.querySelector('iframe'); if (!fr) { delete leftAt[id]; return; }
      if (p.classList.contains('on')) { delete leftAt[id]; return; }
      if (!leftAt[id]) { leftAt[id] = Date.now(); return; }
      if (Date.now() - leftAt[id] > 30000) { try { fr.src = 'about:blank'; } catch (e) {} p.innerHTML = ''; delete leftAt[id]; }
    });
  }, 5000);
  function renderApp(id, extra) {
    var p = $i('p-' + id); if (!p) return; var a = APPS[id], url = appUrl(id) + (extra || '');
    var fr = p.querySelector('iframe');
    if (fr && !extra) return;
    p.innerHTML = '<div class="tw-app-bar"><b>' + a.icon + ' ' + E(a.label) + '</b><span class="tw-app-url">' + E(appUrl(id).replace(/^https?:\/\//, '')) + '</span>'
      + (id === 'nautiq' ? '<span class="tw-app-rt"><input class="fi" id="tw-rt-f" list="tw-rt-l" placeholder="From port"><span>→</span><input class="fi" id="tw-rt-t" list="tw-rt-l" placeholder="To port"><button class="btn btn-primary btn-sm" onclick="twNautiqRoute()">🧭 Route</button></span>' : '')
      + '<button class="btn btn-ghost btn-sm" onclick="twRenderApp(\'' + id + '\')">↻</button><button class="btn btn-outline btn-sm" onclick="window.open(\'' + E(appUrl(id)) + '\',\'_blank\')">Open in its own tab ↗</button>' + (master() ? '<button class="btn btn-ghost btn-sm" onclick="twAppLink(\'' + id + '\')" title="Change the address">⚙</button>' : '') + '</div>'
      + '<datalist id="tw-rt-l">' + portNames().map(function (n) { return '<option value="' + E(n) + '">'; }).join('') + '</datalist>'
      + '<div class="tw-app-wrap"><iframe src="' + E(url) + '" title="' + E(a.label) + '" allow="clipboard-write; geolocation; camera; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe><div class="tw-app-hint">If this stays blank, the site does not allow being shown inside another page — use <b>Open in its own tab ↗</b>.</div></div>';
  }
  window.twOpenNautiq = function (q) { if (curPageId() !== 'nautiq') go('nautiq'); setTimeout(function () { renderApp('nautiq', q || ''); }, 150); };
  window.twRenderApp = function (id) { var p = $i('p-' + id); if (p) p.innerHTML = ''; renderApp(id); };
  function portNames() { var s = {}; ((DB.portCalls || []).filter(Boolean)).forEach(function (c) { if (c.port) s[String(c.port).toUpperCase()] = 1; }); ((DB.ndcRecords || []).filter(Boolean)).forEach(function (r) { if (r.fromPort) s[String(r.fromPort).toUpperCase()] = 1; if (r.toPort) s[String(r.toPort).toUpperCase()] = 1; }); ['KANDLA', 'MUNDRA', 'TUNA TEKRA', 'NAVLAKHI', 'BEDI', 'SIKKA', 'VADINAR', 'OKHA', 'PORBANDAR', 'PIPAVAV', 'BHAVNAGAR', 'DAHEJ', 'HAZIRA', 'MUMBAI'].forEach(function (p) { s[p] = 1; }); return Object.keys(s).sort(); }
  window.twNautiqRoute = function (from, to) {
    from = from || ($i('tw-rt-f') || {}).value || ''; to = to || ($i('tw-rt-t') || {}).value || '';
    if (!from || !to) return uiAlert('Pick the From and To ports.');
    var tpl = cfg().nautiqRouteUrl || '?from={from}&to={to}';
    var q = tpl.replace('{from}', encodeURIComponent(from)).replace('{to}', encodeURIComponent(to));
    if (curPageId() !== 'nautiq') go('nautiq');
    setTimeout(function () { renderApp('nautiq', q.charAt(0) === '?' || q.charAt(0) === '#' ? q : ''); var f = $i('tw-rt-f'), t = $i('tw-rt-t'); if (f) f.value = from; if (t) t.value = to; }, 120);
    try { navigator.clipboard.writeText(from + ' → ' + to); } catch (e) {}
  };
  function curPageId() { var p = document.querySelector('.page.on'); return p ? p.id.replace(/^p-/, '') : ''; }
  window.twAppLink = function (id) {
    var cur = appUrl(id), n = prompt('Web address for ' + APPS[id].label, cur); if (!n) return; if (!/^https:\/\//.test(n)) return uiAlert('The address must start with https://');
    var c = cfg(); c.appLinks = c.appLinks || {}; c.appLinks[id] = n; save(['masterConfig'], APPS[id].label + ' address changed to ' + n); twRenderApp(id);
  };
  /* 🧭 Route button on port calls and NDC rows */
  setInterval(function () {
    var p = document.querySelector('#p-port-calls.on, #p-ndc.on'); if (!p) return;
    var hd = p.querySelector('.page-hdr'); if (hd && !hd.querySelector('.tw-rt-btn')) { var b = document.createElement('button'); b.className = 'btn btn-outline btn-sm tw-rt-btn'; b.textContent = '🧭 Route in NautiQ'; b.onclick = function () { go('nautiq'); }; (hd.querySelector('div:last-child') || hd).appendChild(b); }
  }, 1500);

  var st = document.createElement('style');
  st.textContent = '.tw-pv-row{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;padding-top:8px;border-top:1px dashed var(--b2)}.tw-pv-btn{background:#1e1b4b!important;color:#fff!important;border:0!important;border-radius:999px!important;font-weight:700}'
    + '.tw-pv-note{font-size:12.5px;color:var(--t2);background:#f5f3ff;border:1px solid #ddd6fe;border-radius:12px;padding:10px 12px;margin-bottom:12px}.tw-pv-note.ok{background:#ecfdf5;border-color:#a7f3d0;color:#065f46}'
    + '.tw-pv-drop{display:block;text-align:center;border:2px dashed #c4b5fd;border-radius:14px;padding:16px;cursor:pointer;font-weight:700;color:#5b21b6;margin-bottom:12px}.tw-pv-drop.on{background:#f5f3ff}'
    + '.tw-pv-list{display:flex;flex-direction:column;gap:6px}.tw-pv-it{display:flex;align-items:center;gap:8px;border:1px solid var(--b1);border-radius:12px;padding:8px 10px}.tw-pv-it>span{font-size:20px}.tw-pv-it>div{flex:1;min-width:0}.tw-pv-it b{display:block;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tw-pv-it small{font-size:11px;color:var(--t3)}'
    + '.tw-app-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 10px}.tw-app-bar>b{font-size:16px}.tw-app-url{font-size:12px;color:var(--t3);margin-right:auto}.tw-app-rt{display:flex;align-items:center;gap:6px}.tw-app-rt .fi{width:150px;min-height:34px}'
    + '.tw-app-wrap{position:relative;height:calc(100vh - 230px);min-height:480px;border:1px solid var(--b1);border-radius:16px;overflow:hidden;background:#060b14}.tw-app-wrap iframe{position:relative;z-index:1;width:100%;height:100%;border:0;background:transparent}.tw-app-hint{position:absolute;inset:auto 0 0 0;z-index:0;padding:16px;text-align:center;font-size:12.5px;color:#94a3b8}'
    + '@media(max-width:760px){.tw-app-rt{width:100%}.tw-app-rt .fi{flex:1;width:auto}.tw-app-wrap{height:calc(100vh - 260px)}}'
    + '[data-theme=dark] .tw-pv-note{background:#1e1b4b;border-color:#3730a3;color:#c7d2fe}[data-theme=dark] .tw-pv-note.ok{background:#052e16;border-color:#14532d;color:#86efac}';
  document.head.appendChild(st);
})();
