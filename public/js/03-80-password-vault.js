/* ═══════════════════════════════════════════════════════════════════════
   9.67 — 🔐 Password Vault (website / portal logins) with sharing
   Stored OUTSIDE the main data, in tugwatch_pw, protected by the database
   rules: each person's device can only download the entries they own or
   that were shared with them. Master & Admin see all.
     tugwatch_pw/<id>          { owner, ownerName, share:{uid:{u,m}}, d:{…} }
     tugwatch_pw_index/<uid>/<id> = true   (what is shared with whom)
   • Add / edit / delete, search, categories, open the site, copy ID or
     password (shows for 10 s), notes, security Q&A.
   • 🔗 Share with chosen users — "view" or "can edit"; stop sharing any time.
   • The old Password Manager list (inside the main data, downloaded by
     every user's device) moves here with one button.
   Needs the new database rules: run LOCK_SECURITY.command once after
   installing this update.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var PAGE = 'pw-vault';
  var CATS = ['Government / DG Shipping', 'Port / customs', 'Class society', 'Bank / payments', 'Tax / GST', 'Insurance', 'Email / office', 'Suppliers', 'Other'];
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function db() { return typeof FB_DB !== 'undefined' && FB_DB ? FB_DB : null; }
  function me() { return typeof FB_AUTH !== 'undefined' && FB_AUTH && FB_AUTH.currentUser ? FB_AUTH.currentUser.uid : null; }
  function boss() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin')); }
  function myName() { return (window.CU && (CU.name || CU.username)) || ''; }
  function myUser() { return String((window.CU && CU.username) || '').toUpperCase(); }
  function keyOf(u) { return String(u || '').trim().toUpperCase().replace(/^@/, '').replace(/[.#$\/\[\]\s]/g, '_') || '_'; }
  function newId() { return 'pw' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function logA(t) { try { audit(t, 'var(--accent)'); } catch (e) {} }

  var V = { items: {}, loaded: false, err: '', q: '', cat: '', live: null };
  function canEdit(x) { var u = me(); return boss() || (x && (x.owner === u || (x.share && x.share[u] && x.share[u].m === 'edit'))); }
  function canManage(x) { var u = me(); return boss() || (x && x.owner === u); }

  /* ───────────── load ───────────── */
  function load() {
    var d = db(), u = me();
    if (!d || !u) { V.err = 'Sign in with your secure login (online) to open the vault.'; V.loaded = true; draw(); return; }
    V.err = '';
    if (V.live) { try { V.live.off(); } catch (e) {} V.live = null; }
    if (boss()) {
      var r = d.ref('tugwatch_pw'); V.live = r;
      r.on('value', function (s) { V.items = s.val() || {}; V.loaded = true; draw(); }, function (e) { V.err = 'The vault is locked by the database rules. Run LOCK_SECURITY.command once (see the 9.67 notes).'; V.loaded = true; draw(); });
    } else {
      var ri = d.ref('tugwatch_pw_index/' + u); V.live = ri;
      ri.on('value', function (s) {
        var ids = Object.keys(s.val() || {});
        if (!ids.length) { V.items = {}; V.loaded = true; draw(); return; }
        Promise.all(ids.map(function (id) { return d.ref('tugwatch_pw/' + id).once('value').then(function (x) { return [id, x.val()]; }, function () { return [id, null]; }); })).then(function (L) {
          var o = {}; L.forEach(function (p) { if (p[1]) o[p[0]] = p[1]; }); V.items = o; V.loaded = true; draw();
        });
      }, function () { V.err = 'Could not open the vault. Ask the Master to run LOCK_SECURITY.command once.'; V.loaded = true; draw(); });
    }
  }

  /* ───────────── page ───────────── */
  window.twRenderPwVault = function () {
    var host = $i('p-' + PAGE); if (!host) return;
    if (!V.loaded && !V.live) { host.innerHTML = '<div class="data-card" style="padding:20px">⏳ Opening the vault…</div>'; load(); return; }
    draw();
  };
  function draw() {
    var host = $i('p-' + PAGE); if (!host || !host.classList.contains('on')) return;
    var ae = document.activeElement, keepQ = ae && ae.id === 'pv-q', pos = keepQ ? ae.selectionStart : 0;
    var list = Object.keys(V.items).map(function (id) { var x = V.items[id] || {}; x.id = id; return x; }).filter(function (x) { return x.d; });
    var q = V.q.trim().toLowerCase();
    var shown = list.filter(function (x) { var d = x.d; return (!V.cat || d.cat === V.cat) && (!q || [d.label, d.url, d.company, d.userId, d.notes, d.cat, x.ownerName].join(' ').toLowerCase().indexOf(q) >= 0); })
      .sort(function (a, b) { return String(a.d.label).localeCompare(String(b.d.label)); });
    var old = (DB.savedPasswords || []).filter(Boolean);
    host.innerHTML = '<div class="page-hdr" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px"><div><div class="page-hdr-title">🔐 Password Vault</div><div style="font-size:12px;color:var(--t3)">Website & portal logins. Each person only receives the ones they own or that are shared with them' + (boss() ? ' — as ' + (CU.role === 'master' ? 'Master' : 'Admin') + ' you see all' : '') + '.</div></div>'
      + '<div style="margin-left:auto;display:flex;gap:6px"><button class="btn btn-primary" onclick="twPvEdit()">＋ Add login</button></div></div>'
      + (V.err ? '<div class="data-card" style="padding:12px 14px;border-left:4px solid var(--err);margin-bottom:10px">⚠️ ' + E(V.err) + '</div>' : '')
      + (boss() && old.length ? '<div class="data-card" style="padding:12px 14px;border-left:4px solid #f59e0b;margin-bottom:10px"><b>' + old.length + ' password(s) are still in the old Password Manager</b>, which is downloaded to every user\'s device. <button class="btn btn-sm btn-primary" style="margin-left:6px" onclick="twPvMigrate()">🔐 Move them into the vault</button></div>' : '')
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px"><input class="fi" id="pv-q" data-nocaps style="flex:1;min-width:200px" placeholder="🔍 Search site, user ID, notes…" value="' + E(V.q) + '"><select class="fi" id="pv-cat" style="max-width:230px"><option value="">All categories</option>' + CATS.map(function (c) { return '<option' + (c === V.cat ? ' selected' : '') + '>' + E(c) + '</option>'; }).join('') + '</select></div>'
      + (!V.loaded ? '<div class="data-card" style="padding:16px">⏳ Loading…</div>' : shown.length ? '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:10px">' + shown.map(card).join('') + '</div>' : '<div class="data-card" style="padding:18px;color:var(--t3)">' + (list.length ? 'Nothing matches.' : 'No logins yet. Press ＋ Add login.') + '</div>');
    var qi = $i('pv-q'), t; qi.oninput = function () { clearTimeout(t); t = setTimeout(function () { V.q = qi.value; draw(); }, 200); };
    $i('pv-cat').onchange = function () { V.cat = this.value; draw(); };
    if (keepQ) { qi.focus(); try { qi.setSelectionRange(pos, pos); } catch (e) {} }
  }
  function card(x) {
    var d = x.d, sh = Object.keys(x.share || {}).map(function (k) { return x.share[k]; }), mine = x.owner === me();
    var host = ''; try { host = d.url ? new URL(/^https?:/i.test(d.url) ? d.url : 'https://' + d.url).hostname : ''; } catch (e) {}
    return '<div class="data-card" style="padding:12px 14px"><div style="display:flex;gap:8px;align-items:flex-start"><div style="width:34px;height:34px;border-radius:9px;background:#f5f3ff;display:flex;align-items:center;justify-content:center;font-size:17px;flex:none">🔐</div><div style="flex:1;min-width:0"><div style="font-weight:800;font-size:14.5px">' + E(d.label) + '</div><div style="font-size:11.5px;color:var(--t3)">' + E([d.cat, d.company].filter(Boolean).join(' · ')) + '</div></div></div>'
      + (d.url ? '<div style="margin-top:6px;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><a href="#" onclick="event.preventDefault();twPvOpen(\'' + x.id + '\')">🌐 ' + E(host || d.url) + '</a></div>' : '')
      + '<div style="background:var(--bg2,#f8fafc);border-radius:8px;padding:8px 10px;margin-top:6px;font-size:13px;font-family:var(--fm)">'
      + '<div style="display:flex;align-items:center;gap:6px">ID: <b style="flex:1;overflow:hidden;text-overflow:ellipsis">' + E(d.userId) + '</b><button class="btn btn-ghost btn-sm" onclick="twPvCopy(\'' + x.id + '\',\'userId\')">Copy</button></div>'
      + '<div style="display:flex;align-items:center;gap:6px">Pwd: <b style="flex:1;letter-spacing:2px" id="pv-pw-' + x.id + '">••••••••</b><button class="btn btn-ghost btn-sm" onclick="twPvShow(\'' + x.id + '\')">Show</button><button class="btn btn-ghost btn-sm" onclick="twPvCopy(\'' + x.id + '\',\'pw\')">Copy</button></div></div>'
      + (d.notes ? '<div style="font-size:12px;margin-top:5px;white-space:pre-wrap">' + E(d.notes) + '</div>' : '')
      + '<div style="font-size:11.5px;color:var(--t3);margin-top:6px">' + (mine ? '👤 Yours' : '👤 ' + E(x.ownerName || '—')) + (sh.length ? ' · 🔗 shared with ' + sh.map(function (s) { return E(s.u) + (s.m === 'edit' ? ' ✏️' : ''); }).join(', ') : '') + (d.updAt ? ' · updated ' + E(new Date(d.updAt).toLocaleDateString('en-IN')) : '') + '</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">' + (canEdit(x) ? '<button class="btn btn-outline btn-sm" onclick="twPvEdit(\'' + x.id + '\')">✏️ Edit</button>' : '') + (canManage(x) ? '<button class="btn btn-outline btn-sm" onclick="twPvShare(\'' + x.id + '\')">🔗 Share</button><button class="btn btn-ghost btn-sm" style="color:var(--err)" onclick="twPvDel(\'' + x.id + '\')">🗑</button>' : '') + '</div></div>';
  }
  function item(id) { var x = V.items[id]; if (x) x.id = id; return x; }
  window.twPvOpen = function (id) { var x = item(id); if (!x || !x.d.url) return; var u = /^https?:/i.test(x.d.url) ? x.d.url : 'https://' + x.d.url; window.open(u, '_blank', 'noopener'); };
  window.twPvShow = function (id) {
    var x = item(id), el = $i('pv-pw-' + id); if (!x || !el) return;
    if (el.textContent.indexOf('•') < 0) { el.textContent = '••••••••'; el.style.letterSpacing = '2px'; return; }
    el.textContent = x.d.pw || ''; el.style.letterSpacing = 'normal';
    setTimeout(function () { if (el) { el.textContent = '••••••••'; el.style.letterSpacing = '2px'; } }, 10000);
  };
  window.twPvCopy = function (id, k) {
    var x = item(id); if (!x) return; var v = String(x.d[k] || '');
    var done = function () { toast((k === 'pw' ? 'Password' : 'User ID') + ' copied'); };
    try { navigator.clipboard.writeText(v).then(done, function () { fallback(v); done(); }); } catch (e) { fallback(v); done(); }
  };
  function fallback(v) { var t = document.createElement('textarea'); t.value = v; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) {} t.remove(); }

  /* ───────────── add / edit ───────────── */
  function modal(id, w, html) { var o = $i(id); if (o) o.remove(); o = document.createElement('div'); o.id = id; o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:10100;padding:10px'; o.innerHTML = '<div class="modal" style="max-width:' + w + 'px;width:100%;max-height:93vh;overflow:auto;background:var(--s1,#fff);border-radius:16px;padding:18px">' + html + '</div>'; document.body.appendChild(o); return o; }
  window.twPvEdit = function (id) {
    var x = id ? item(id) : null; if (x && !canEdit(x)) return; if (!me()) { uiAlert('Sign in online with your secure login first.'); return; }
    var d = (x && x.d) || {};
    var f = function (lab, inner, wide) { return '<div class="fg" style="margin:0' + (wide ? ';grid-column:1/-1' : '') + '"><label class="fl">' + lab + '</label>' + inner + '</div>'; };
    var o = modal('tw-pve', 600, '<div style="font-size:18px;font-weight:800;margin-bottom:10px">🔐 ' + (x ? 'Edit login' : 'New login') + '</div>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px">'
      + f('Name *', '<input class="fi" id="pve-label" data-nocaps value="' + E(d.label) + '" placeholder="e.g. DG Shipping e-Samudra">')
      + f('Category', '<select class="fi" id="pve-cat">' + CATS.map(function (c) { return '<option' + (c === d.cat ? ' selected' : '') + '>' + E(c) + '</option>'; }).join('') + '</select>')
      + f('Website', '<input class="fi" id="pve-url" data-nocaps value="' + E(d.url) + '" placeholder="https://…">', 1)
      + f('Company', '<select class="fi" id="pve-co"><option value="">—</option>' + (DB.companies || []).filter(Boolean).map(function (c) { return '<option' + (c.name === d.company ? ' selected' : '') + '>' + E(c.name) + '</option>'; }).join('') + '</select>')
      + f('User ID / email *', '<input class="fi" id="pve-user" data-nocaps autocomplete="off" autocapitalize="none" value="' + E(d.userId) + '">')
      + f('Password *', '<div style="display:flex;gap:4px"><input class="fi" id="pve-pw" type="password" data-nocaps autocomplete="new-password" autocapitalize="none" value="' + E(d.pw) + '"><button class="btn btn-ghost btn-sm" type="button" onclick="var i=document.getElementById(\'pve-pw\');i.type=i.type===\'password\'?\'text\':\'password\'">👁</button></div>', 1)
      + f('Security question', '<input class="fi" id="pve-sq" data-nocaps value="' + E(d.secQ) + '">') + f('Answer', '<input class="fi" id="pve-sa" data-nocaps value="' + E(d.secA) + '">')
      + f('Notes', '<textarea class="fi" id="pve-notes" data-nocaps rows="2">' + E(d.notes) + '</textarea>', 1) + '</div>'
      + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-pve\').remove()">Cancel</button><button class="btn btn-primary" id="pve-save">💾 Save</button></div>');
    $i('pve-save').onclick = function () {
      var g = function (k) { return ($i(k).value || '').trim(); };
      var nd = { label: g('pve-label'), cat: g('pve-cat'), url: g('pve-url'), company: g('pve-co'), userId: g('pve-user'), pw: $i('pve-pw').value, secQ: g('pve-sq'), secA: g('pve-sa'), notes: g('pve-notes'), updAt: Date.now(), updBy: myName() };
      if (!nd.label || !nd.userId || !nd.pw) { uiAlert('Enter the name, user ID and password.'); return; }
      var btn = this; btn.disabled = true; btn.textContent = 'Saving…';
      var p = x ? db().ref('tugwatch_pw/' + x.id + '/d').set(Object.assign({ createdAt: d.createdAt || Date.now() }, nd))
        : (function () { var nid = newId(), up = {}; up['tugwatch_pw/' + nid] = { owner: me(), ownerName: myName(), ownerUser: myUser(), d: Object.assign({ createdAt: Date.now() }, nd) }; up['tugwatch_pw_index/' + me() + '/' + nid] = true; return db().ref().update(up); })();
      p.then(function () { o.remove(); toast('🔐 Saved', 'var(--ok)'); logA('Password vault: ' + (x ? 'updated' : 'added') + ' ' + nd.label); if (!boss()) load(); },
        function (e) { btn.disabled = false; btn.textContent = '💾 Save'; uiAlert('Could not save: ' + ((e && (e.code || e.message)) || e) + '\n\nIf this says PERMISSION_DENIED, the Master needs to run LOCK_SECURITY.command once.'); });
    };
  };
  window.twPvDel = function (id) {
    var x = item(id); if (!x || !canManage(x)) return;
    var go = function () {
      var up = {}; up['tugwatch_pw/' + id] = null;
      Object.keys(x.share || {}).concat([x.owner]).forEach(function (u) { if (u) up['tugwatch_pw_index/' + u + '/' + id] = null; });
      db().ref().update(up).then(function () { toast('Deleted'); logA('Password vault: deleted ' + x.d.label); if (!boss()) load(); }, function (e) { uiAlert('Could not delete: ' + (e && (e.code || e.message))); });
    };
    var msg = 'Delete the login "' + x.d.label + '"? Everyone it was shared with loses it too. This cannot be undone.';
    if (typeof uiConfirm === 'function') uiConfirm(msg, go); else if (confirm(msg)) go();
  };

  /* ───────────── share ───────────── */
  function people() {
    var L = [], seen = {};
    var add = function (u, n, role) { u = String(u || '').toUpperCase(); if (!u || seen[u]) return; seen[u] = 1; L.push({ u: u, n: n || u, role: role || '' }); };
    if (DB.masterUsername) add(DB.masterUsername, DB.masterName, 'master');
    (DB.accounts || []).filter(Boolean).forEach(function (a) { if (!a.disabled && !a.removed) add(a.username || a.user, a.name, a.role); });
    (DB.users || []).filter(Boolean).forEach(function (a) { add(a.username || a.user, a.name, a.role); });
    return L.filter(function (p) { return p.u !== myUser(); }).sort(function (a, b) { return a.n.localeCompare(b.n); });
  }
  window.twPvShare = function (id) {
    var x = item(id); if (!x || !canManage(x)) return;
    var cur = {}; Object.keys(x.share || {}).forEach(function (uid) { cur[String(x.share[uid].u).toUpperCase()] = { uid: uid, m: x.share[uid].m }; });
    var P = people();
    var o = modal('tw-pvs', 520, '<div style="font-size:18px;font-weight:800">🔗 Share "' + E(x.d.label) + '"</div><div style="font-size:12.5px;color:var(--t3);margin:4px 0 10px">Tick who may use this login. <b>Can edit</b> lets them change the password (they cannot share it further). Master & Admin always see every login.</div>'
      + (P.length ? P.map(function (p) { var c = cur[p.u]; return '<div style="display:flex;align-items:center;gap:8px;padding:7px 4px;border-bottom:1px solid var(--b1)"><input type="checkbox" data-u="' + E(p.u) + '"' + (c ? ' checked' : '') + ' style="width:18px;height:18px"><div style="flex:1"><b>' + E(p.n) + '</b> <span style="font-size:11.5px;color:var(--t3)">' + E(p.u) + (p.role ? ' · ' + E(p.role) : '') + '</span></div><select class="fi" data-m="' + E(p.u) + '" style="width:120px"><option value="view">View only</option><option value="edit"' + (c && c.m === 'edit' ? ' selected' : '') + '>Can edit</option></select></div>'; }).join('') : '<div style="color:var(--t3)">No other users.</div>')
      + '<div id="pvs-msg" style="font-size:12.5px;color:var(--err);min-height:16px;margin-top:6px"></div><div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-pvs\').remove()">Cancel</button><button class="btn btn-primary" id="pvs-save">Save</button></div>');
    $i('pvs-save').onclick = function () {
      var want = {}; [].forEach.call(o.querySelectorAll('input[data-u]'), function (cb) { if (cb.checked) want[cb.getAttribute('data-u')] = o.querySelector('select[data-m="' + cb.getAttribute('data-u') + '"]').value; });
      var btn = this; btn.disabled = true; btn.textContent = 'Saving…';
      Promise.all(Object.keys(want).map(function (u) { return cur[u] ? Promise.resolve([u, cur[u].uid]) : db().ref('tugwatch_logins/' + keyOf(u)).once('value').then(function (s) { var v = s.val(); return [u, v && v.uid]; }, function () { return [u, null]; }); })).then(function (pairs) {
        var missing = pairs.filter(function (p) { return !p[1]; }).map(function (p) { return p[0]; });
        var share = {}, up = {};
        pairs.forEach(function (p) { if (p[1]) share[p[1]] = { u: p[0], m: want[p[0]] }; });
        Object.keys(x.share || {}).forEach(function (uid) { if (!share[uid]) up['tugwatch_pw_index/' + uid + '/' + id] = null; });
        Object.keys(share).forEach(function (uid) { up['tugwatch_pw_index/' + uid + '/' + id] = true; });
        up['tugwatch_pw/' + id + '/share'] = Object.keys(share).length ? share : null;
        return db().ref().update(up).then(function () {
          o.remove(); toast('🔗 Sharing saved', 'var(--ok)');
          logA('Password vault: "' + x.d.label + '" shared with ' + (Object.keys(share).map(function (k) { return share[k].u + (share[k].m === 'edit' ? ' (edit)' : ''); }).join(', ') || 'nobody'));
          if (missing.length) uiAlert('Not shared with ' + missing.join(', ') + ' — they have not signed in with the new secure login yet. Share again after they sign in once.');
          if (!boss()) load();
        });
      }).catch(function (e) { btn.disabled = false; btn.textContent = 'Save'; $i('pvs-msg').textContent = 'Could not save: ' + ((e && (e.code || e.message)) || e); });
    };
  };

  /* ───────────── move the old list in ───────────── */
  window.twPvMigrate = function () {
    if (!boss() || !me()) return; var old = (DB.savedPasswords || []).filter(Boolean); if (!old.length) return;
    var go = function () {
      var up = {};
      old.forEach(function (p) {
        var nid = newId() + Math.random().toString(36).slice(2, 4);
        up['tugwatch_pw/' + nid] = { owner: me(), ownerName: myName(), ownerUser: myUser(), d: { label: p.label || p.url || 'Login', cat: 'Other', url: p.url || '', company: p.company || '', userId: p.userId || '', pw: p.password || '', secQ: p.secQ1 || '', secA: p.secA1 || '', notes: p.notes || '', createdAt: Date.now(), updAt: Date.now(), updBy: myName(), from: 'old Password Manager' } };
        up['tugwatch_pw_index/' + me() + '/' + nid] = true;
      });
      db().ref().update(up).then(function () {
        try { if (typeof TWSync !== 'undefined' && TWSync.allowMassChange) TWSync.allowMassChange(120000); } catch (e) {}
        DB.savedPasswords = []; saveDB(); try { TWSync.syncNow(['savedPasswords']); } catch (e) {}
        logA('Password vault: moved ' + old.length + ' login(s) from the old Password Manager');
        uiAlert('✅ ' + old.length + ' login(s) moved into the vault and removed from the old list.\n\nThey are yours; use 🔗 Share to give them to staff.');
        draw();
      }, function (e) { uiAlert('Nothing was moved: ' + ((e && (e.code || e.message)) || e) + '\n\nRun LOCK_SECURITY.command once (new rules), then try again.'); });
    };
    var msg = 'Move ' + old.length + ' saved password(s) into the secure vault?\n\nThey are copied into the vault first; only after that succeeds are they removed from the old list (which every user\'s device downloads).';
    if (typeof uiConfirm === 'function') uiConfirm(msg, go); else if (confirm(msg)) go();
  };

  /* ───────────── page + menu ───────────── */
  try { PAGE_TITLES[PAGE] = 'Password Vault'; PAGE_HOOKS[PAGE] = 'twRenderPwVault'; PAGE_HOOKS.passwords = 'twPvRedirect'; } catch (e) {}
  try { if (typeof TW_ACC_FREE !== 'undefined' && TW_ACC_FREE.indexOf(PAGE) < 0) TW_ACC_FREE.push(PAGE); if (typeof ALWAYS_VISIBLE_PAGES !== 'undefined' && ALWAYS_VISIBLE_PAGES.indexOf(PAGE) < 0) ALWAYS_VISIBLE_PAGES.push(PAGE); } catch (e) {}
  window.twPvRedirect = function () { setTimeout(function () { go(PAGE); }, 0); };
  var pt = setInterval(function () {
    var dash = $i('p-dashboard'); if (!dash || !window.CU) return;
    if (!$i('p-' + PAGE)) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-' + PAGE; dash.parentNode.appendChild(d); }
    var old = document.querySelector('.nav-item[data-page="passwords"]');
    if (old) { old.setAttribute('data-page', PAGE); old.classList.remove('admin-only'); old.style.display = ''; var b = old.querySelector('.nav-badge'); old.childNodes.forEach(function (n) { if (n.nodeType === 3 && /Password Manager/.test(n.textContent)) n.textContent = n.textContent.replace('Password Manager', 'Password Vault'); }); if (b) b.style.display = 'none'; }
    else if (!document.querySelector('.nav-item[data-page="' + PAGE + '"]')) { var a = document.querySelector('.nav-item[data-page="chat"]'); if (a) { var n = document.createElement('div'); n.className = 'nav-item'; n.setAttribute('data-page', PAGE); n.textContent = 'Password Vault'; a.parentNode.insertBefore(n, a.nextSibling); } }
    clearInterval(pt);
  }, 1200);
  /* page leaves → stop the live feed; sign-out → forget */
  setInterval(function () {
    var p = $i('p-' + PAGE);
    if (V.live && (!window.CU || !p || !p.classList.contains('on'))) { try { V.live.off(); } catch (e) {} V.live = null; V.loaded = false; V.items = {}; }
  }, 3000);
})();
