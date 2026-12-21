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
  /* ── 9.70: richer vault ── */
  var FIL = '';
  function age(t) { return t ? Math.floor((Date.now() - t) / 86400000) : null; }
  function strength(p) {
    p = String(p || ''); var sc = 0;
    if (p.length >= 8) sc++; if (p.length >= 12) sc++; if (/[a-z]/.test(p) && /[A-Z]/.test(p)) sc++; if (/\d/.test(p)) sc++; if (/[^A-Za-z0-9]/.test(p)) sc++;
    if (/^(.)\1+$/.test(p) || /password|1234|qwerty|admin/i.test(p)) sc = Math.min(sc, 1);
    return sc <= 2 ? ['Weak', '#dc2626', 1] : sc === 3 ? ['Fair', '#d97706', 2] : sc === 4 ? ['Good', '#2563eb', 3] : ['Strong', '#16a34a', 4];
  }
  function due(d) { var n = +d.changeDays; if (!n) return false; var a = age(d.pwAt || d.updAt || d.createdAt); return a != null && a >= n; }
  function cats() { var s = {}; CATS.forEach(function (c) { if (c !== 'Other') s[c] = 1; }); ((DB.pwCats || [])).forEach(function (c) { if (c) s[c] = 1; }); Object.keys(V.items).forEach(function (k) { var c = V.items[k] && V.items[k].d && V.items[k].d.cat; if (c && c !== 'Other') s[c] = 1; }); return Object.keys(s).sort(); }
  function gen(n) { var A = 'ABCDEFGHJKLMNPQRSTUVWXYZ', a = 'abcdefghijkmnopqrstuvwxyz', d = '23456789', y = '!@#$%&*?-_+=', all = A + a + d + y, r = new Uint32Array(n || 16); crypto.getRandomValues(r); var out = [A, a, d, y].map(function (set, i) { return set[r[i] % set.length]; }); for (var i = 4; i < r.length; i++) out.push(all[r[i] % all.length]); for (var j = out.length - 1; j > 0; j--) { var k = r[j] % (j + 1), t = out[j]; out[j] = out[k]; out[k] = t; } return out.join(''); }
  function vname2(id) { try { return vname(id); } catch (e) { return id; } }
  /* 9.98.1: when someone else saves, redraw quietly — same scroll position, open passwords stay open,
     nothing redrawn at all if the list did not really change */
  var LASTSIG = '', SHOWN = {};
  function scrollers(el) { var out = []; for (var x = el; x && x !== document.body; x = x.parentElement) if (x.scrollHeight > x.clientHeight + 2) out.push([x, x.scrollTop]); var se = document.scrollingElement; if (se) out.push([se, se.scrollTop]); return out; }
  function draw() {
    var host = $i('p-' + PAGE); if (!host || !host.classList.contains('on')) return;
    var sig = ''; try { sig = JSON.stringify([V.items, V.q, V.cat, FIL, V.err, V.loaded]); } catch (e) { sig = String(Math.random()); }
    if (sig === LASTSIG && host.querySelector('#pv-q')) return;
    LASTSIG = sig;
    var keep = scrollers(host), now = Date.now();
    drawInner();
    keep.forEach(function (k) { try { k[0].scrollTop = k[1]; } catch (e) {} });
    Object.keys(SHOWN).forEach(function (id) { var left = SHOWN[id] - now; var el = $i('pv-pw-' + id), x = V.items[id]; if (left <= 0 || !el || !x || !x.d) { delete SHOWN[id]; return; } el.textContent = x.d.pw || ''; el.style.letterSpacing = 'normal'; setTimeout(function () { var e2 = $i('pv-pw-' + id); if (e2) { e2.textContent = '••••••••'; e2.style.letterSpacing = '2px'; } }, left); });
  }
  function drawInner() {
    var host = $i('p-' + PAGE); if (!host || !host.classList.contains('on')) return;
    var ae = document.activeElement, keepQ = ae && ae.id === 'pv-q', pos = keepQ ? ae.selectionStart : 0;
    var list = Object.keys(V.items).map(function (id) { var x = V.items[id] || {}; x.id = id; return x; }).filter(function (x) { return x.d; });
    var q = V.q.trim().toLowerCase(), u = me();
    var stats = { fav: list.filter(function (x) { return x.d.fav; }).length, due: list.filter(function (x) { return due(x.d); }).length, weak: list.filter(function (x) { return strength(x.d.pw)[2] <= 1; }).length, mine: list.filter(function (x) { return x.owner === u; }).length, shared: list.filter(function (x) { return x.owner !== u; }).length };
    var shown = list.filter(function (x) { var d = x.d; return (!V.cat || d.cat === V.cat) && (!q || [d.label, d.url, d.company, d.userId, d.notes, d.cat, d.tags, d.regContact, d.otpTo, x.ownerName, d.vessel ? vname2(d.vessel) : ''].join(' ').toLowerCase().indexOf(q) >= 0)
        && (!FIL || (FIL === 'fav' && d.fav) || (FIL === 'due' && due(d)) || (FIL === 'weak' && strength(d.pw)[2] <= 1) || (FIL === 'mine' && x.owner === u) || (FIL === 'shared' && x.owner !== u)); })
      .sort(function (a, b) { return ((b.d.fav ? 1 : 0) - (a.d.fav ? 1 : 0)) || String(a.d.label).localeCompare(String(b.d.label)); });
    var old = (DB.savedPasswords || []).filter(Boolean);
    var chip = function (k, lab, n) { return '<button class="btn btn-sm ' + (FIL === k ? 'btn-primary' : 'btn-outline') + ' tw-ro-ok" data-fil="' + k + '">' + lab + (n != null ? ' <b>' + n + '</b>' : '') + '</button>'; };
    host.innerHTML = '<div class="page-hdr" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px"><div><div class="page-hdr-title">🔐 Password Vault</div><div style="font-size:12px;color:var(--t3)">Website & portal logins. Each person only receives the ones they own or that are shared with them' + (boss() ? ' — as ' + (CU.role === 'master' ? 'Master' : 'Admin') + ' you see all' : '') + '.</div></div>'
      + '<div style="margin-left:auto;display:flex;gap:6px"><button class="btn btn-primary" onclick="twPvEdit()">＋ Add login</button></div></div>'
      + (V.err ? '<div class="data-card" style="padding:12px 14px;border-left:4px solid var(--err);margin-bottom:10px">⚠️ ' + E(V.err) + '</div>' : '')
      + (boss() && old.length ? '<div class="data-card" style="padding:12px 14px;border-left:4px solid #f59e0b;margin-bottom:10px"><b>' + old.length + ' password(s) are still in the old Password Manager</b>, which is downloaded to every user\'s device. <button class="btn btn-sm btn-primary" style="margin-left:6px" onclick="twPvMigrate()">🔐 Move them into the vault</button></div>' : '')
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">' + chip('', 'All', list.length) + chip('fav', '⭐ Favourites', stats.fav) + chip('due', '⏰ Change due', stats.due) + chip('weak', '⚠️ Weak', stats.weak) + chip('mine', '👤 Mine', stats.mine) + chip('shared', '🔗 Shared with me', stats.shared) + '</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px"><input class="fi" id="pv-q" data-nocaps style="flex:1;min-width:200px" placeholder="🔍 Search site, user ID, mobile, notes, vessel…" value="' + E(V.q) + '"><select class="fi" id="pv-cat" style="max-width:240px"><option value="">All categories</option>' + cats().map(function (c) { return '<option' + (c === V.cat ? ' selected' : '') + '>' + E(c) + '</option>'; }).join('') + '</select></div>'
      + (!V.loaded ? '<div class="data-card" style="padding:16px">⏳ Loading…</div>' : shown.length ? '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:10px">' + shown.map(card).join('') + '</div>' : '<div class="data-card" style="padding:18px;color:var(--t3)">' + (list.length ? 'Nothing matches.' : 'No logins yet. Press ＋ Add login.') + '</div>');
    var qi = $i('pv-q'), t; qi.oninput = function () { clearTimeout(t); t = setTimeout(function () { V.q = qi.value; draw(); }, 200); };
    $i('pv-cat').onchange = function () { V.cat = this.value; draw(); };
    [].forEach.call(host.querySelectorAll('[data-fil]'), function (b) { b.onclick = function () { FIL = b.getAttribute('data-fil'); draw(); }; });
    if (keepQ) { qi.focus(); try { qi.setSelectionRange(pos, pos); } catch (e) {} }
  }
  function card(x) {
    var d = x.d, sh = Object.keys(x.share || {}).map(function (k) { return x.share[k]; }), mine = x.owner === me(), stg = strength(d.pw), ag = age(d.pwAt || d.updAt || d.createdAt), isDue = due(d);
    var host = ''; try { host = d.url ? new URL(/^https?:/i.test(d.url) ? d.url : 'https://' + d.url).hostname : ''; } catch (e) {}
    var exp = d.acctExp ? Math.floor((new Date(d.acctExp) - new Date()) / 86400000) : null;
    return '<div class="data-card" style="padding:12px 14px' + (isDue ? ';border-left:4px solid #f59e0b' : '') + '"><div style="display:flex;gap:8px;align-items:flex-start"><div style="width:36px;height:36px;border-radius:10px;background:#f5f3ff;display:flex;align-items:center;justify-content:center;font-size:17px;flex:none">🔐</div><div style="flex:1;min-width:0"><div style="font-weight:800;font-size:14.5px">' + E(d.label) + '</div><div style="font-size:11.5px;color:var(--t3)">' + E([d.cat, d.company, d.vessel ? '🚢 ' + vname2(d.vessel) : ''].filter(Boolean).join(' · ')) + '</div></div>'
      + (canEdit(x) ? '<button class="btn btn-ghost btn-sm" title="Favourite" onclick="twPvFav(\'' + x.id + '\')" style="font-size:16px;padding:2px 6px">' + (d.fav ? '⭐' : '☆') + '</button>' : (d.fav ? '⭐' : '')) + '</div>'
      + (d.url ? '<div style="margin-top:6px;font-size:12.5px;display:flex;gap:6px;align-items:center"><a href="#" style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" onclick="event.preventDefault();twPvOpen(\'' + x.id + '\')">🌐 ' + E(host || d.url) + '</a><button class="btn btn-outline btn-sm" onclick="twPvGo(\'' + x.id + '\')" title="Copies the password, then opens the site">🔑 Copy & open</button></div>' : '')
      + '<div style="background:var(--bg2,#f8fafc);border-radius:8px;padding:8px 10px;margin-top:6px;font-size:13px;font-family:var(--fm)">'
      + '<div style="display:flex;align-items:center;gap:6px">ID: <b style="flex:1;overflow:hidden;text-overflow:ellipsis">' + E(d.userId) + '</b><button class="btn btn-ghost btn-sm" onclick="twPvCopy(\'' + x.id + '\',\'userId\')">Copy</button></div>'
      + '<div style="display:flex;align-items:center;gap:6px">Pwd: <b style="flex:1;letter-spacing:2px" id="pv-pw-' + x.id + '">••••••••</b><button class="btn btn-ghost btn-sm" onclick="twPvShow(\'' + x.id + '\')">Show</button><button class="btn btn-ghost btn-sm" onclick="twPvCopy(\'' + x.id + '\',\'pw\')">Copy</button></div></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;font-size:11px">'
      + '<span class="chip" style="font-size:10.5px;background:' + stg[1] + '1a;color:' + stg[1] + '">● ' + stg[0] + '</span>'
      + (ag != null ? '<span class="chip ' + (isDue ? 'chip-warn' : '') + '" style="font-size:10.5px">' + (isDue ? '⏰ Change due · ' : '') + 'changed ' + (ag === 0 ? 'today' : ag + ' d ago') + '</span>' : '')
      + (d.changeDays ? '<span class="chip" style="font-size:10.5px">↻ every ' + E(d.changeDays) + ' d</span>' : '')
      + (exp != null ? '<span class="chip ' + (exp < 0 ? 'chip-err' : exp <= 30 ? 'chip-warn' : '') + '" style="font-size:10.5px">📅 account ' + (exp < 0 ? 'expired' : 'expires in ' + exp + ' d') + '</span>' : '')
      + (d.tags ? String(d.tags).split(',').filter(function (t) { return t.trim(); }).map(function (t) { return '<span class="chip" style="font-size:10.5px">#' + E(t.trim()) + '</span>'; }).join('') : '') + '</div>'
      + (d.regContact || d.otpTo ? '<div style="font-size:12px;margin-top:5px">' + (d.regContact ? '📱 Registered: <b>' + E(d.regContact) + '</b> ' : '') + (d.otpTo ? '· 🔢 OTP goes to: <b>' + E(d.otpTo) + '</b>' : '') + '</div>' : '')
      + (d.secQ ? '<div style="font-size:12px;margin-top:3px">❓ ' + E(d.secQ) + ' <a href="#" onclick="event.preventDefault();this.outerHTML=\'<b>' + E(String(d.secA || '').replace(/'/g, '')) + '</b>\'">show answer</a></div>' : '')
      + (d.notes ? '<div style="font-size:12px;margin-top:5px;white-space:pre-wrap">' + E(d.notes) + '</div>' : '')
      + '<div style="font-size:11.5px;color:var(--t3);margin-top:6px">' + (mine ? '👤 Yours' : '👤 ' + E(x.ownerName || '—')) + (sh.length ? ' · 🔗 shared with ' + sh.map(function (s) { return E(s.u) + (s.m === 'edit' ? ' ✏️' : ''); }).join(', ') : '') + '</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">' + (canEdit(x) ? '<button class="btn btn-outline btn-sm" onclick="twPvEdit(\'' + x.id + '\')">✏️ Edit</button>' : '') + (canManage(x) ? '<button class="btn btn-outline btn-sm" onclick="twPvShare(\'' + x.id + '\')">🔗 Share</button>' + ((d.hist || []).length ? '<button class="btn btn-ghost btn-sm" onclick="twPvHist(\'' + x.id + '\')">🕘 History</button>' : '') + '<button class="btn btn-ghost btn-sm" style="color:var(--err)" onclick="twPvDel(\'' + x.id + '\')">🗑</button>' : '') + '</div></div>';
  }
  window.twPvFav = function (id) { var x = item(id); if (!x || !canEdit(x)) return; db().ref('tugwatch_pw/' + id + '/d/fav').set(x.d.fav ? null : true).then(function () { if (!boss()) load(); }, function (e) { uiAlert('Could not save: ' + (e && (e.code || e.message))); }); };
  window.twPvGo = function (id) { var x = item(id); if (!x) return; twPvCopy(id, 'pw'); setTimeout(function () { twPvOpen(id); }, 150); };
  window.twPvHist = function (id) {
    var x = item(id); if (!x || !canManage(x)) return;
    var h = (x.d.hist || []).slice().reverse();
    var o = modal('tw-pvh', 440, '<div style="font-size:17px;font-weight:800;margin-bottom:8px">🕘 Old passwords — ' + E(x.d.label) + '</div>' + h.map(function (p, i) { return '<div style="display:flex;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--b1);font-size:13px"><span style="flex:1;font-family:var(--fm)" id="pvh-' + i + '">••••••••</span><span style="font-size:11.5px;color:var(--t3)">until ' + (p.until ? new Date(p.until).toLocaleDateString('en-IN') : '—') + (p.by ? ' · ' + E(p.by) : '') + '</span><button class="btn btn-ghost btn-sm" data-i="' + i + '">Show</button></div>'; }).join('') + '<div style="text-align:right;margin-top:10px"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-pvh\').remove()">Close</button></div>');
    [].forEach.call(o.querySelectorAll('[data-i]'), function (b) { b.onclick = function () { var i = +b.getAttribute('data-i'), el = $i('pvh-' + i); el.textContent = el.textContent.indexOf('•') >= 0 ? h[i].pw : '••••••••'; }; });
  };

  function item(id) { var x = V.items[id]; if (x) x.id = id; return x; }
  window.twPvOpen = function (id) { var x = item(id); if (!x || !x.d.url) return; var u = /^https?:/i.test(x.d.url) ? x.d.url : 'https://' + x.d.url; window.open(u, '_blank', 'noopener'); };
  window.twPvShow = function (id) {
    var x = item(id), el = $i('pv-pw-' + id); if (!x || !el) return;
    if (el.textContent.indexOf('•') < 0) { delete SHOWN[id]; el.textContent = '••••••••'; el.style.letterSpacing = '2px'; return; }
    el.textContent = x.d.pw || ''; el.style.letterSpacing = 'normal'; SHOWN[id] = Date.now() + 10000;
    setTimeout(function () { var e2 = $i('pv-pw-' + id); delete SHOWN[id]; if (e2) { e2.textContent = '••••••••'; e2.style.letterSpacing = '2px'; } }, 10000);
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
    var inp = function (id2, v, ph, extra) { return '<input class="fi" id="' + id2 + '" data-nocaps autocomplete="off" autocapitalize="none" value="' + E(v || '') + '"' + (ph ? ' placeholder="' + E(ph) + '"' : '') + (extra || '') + '>'; };
    var o = modal('tw-pve', 680, '<div style="font-size:18px;font-weight:800;margin-bottom:10px">🔐 ' + (x ? 'Edit login' : 'New login') + '</div>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px">'
      + f('Name *', inp('pve-label', d.label, 'e.g. DG Shipping e-Samudra'))
      + f('Category — pick or type your own', inp('pve-cat', d.cat === 'Other' ? '' : d.cat, 'e.g. Port / customs, Fuel supplier portal…', ' list="pve-cats"') + '<datalist id="pve-cats">' + cats().map(function (c) { return '<option value="' + E(c) + '">'; }).join('') + '</datalist>')
      + f('Website', inp('pve-url', d.url, 'https://…'), 1)
      + f('Company', '<select class="fi" id="pve-co"><option value="">—</option>' + (DB.companies || []).filter(Boolean).map(function (c) { return '<option' + (c.name === d.company ? ' selected' : '') + '>' + E(c.name) + '</option>'; }).join('') + '</select>')
      + f('Vessel (optional)', '<select class="fi" id="pve-ves"><option value="">—</option>' + (DB.vessels || []).filter(Boolean).map(function (v) { return '<option value="' + E(v.id) + '"' + (v.id === d.vessel ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select>')
      + f('User ID / email *', inp('pve-user', d.userId))
      + f('Password *', '<div style="display:flex;gap:4px"><input class="fi" id="pve-pw" type="password" data-nocaps autocomplete="new-password" autocapitalize="none" value="' + E(d.pw) + '"><button class="btn btn-ghost btn-sm" type="button" title="Show" onclick="var i=document.getElementById(\'pve-pw\');i.type=i.type===\'password\'?\'text\':\'password\'">👁</button><button class="btn btn-outline btn-sm" type="button" id="pve-gen" title="Make a strong password">🎲 Generate</button></div><div style="height:5px;border-radius:3px;background:var(--b1);margin-top:5px;overflow:hidden"><div id="pve-bar" style="height:100%;width:0"></div></div><div id="pve-str" style="font-size:11px;margin-top:2px"></div>', 1)
      + f('Registered mobile / email', inp('pve-reg', d.regContact, 'number or email linked to this account'))
      + f('OTP goes to', inp('pve-otp', d.otpTo, 'e.g. Faraz mobile 98…, office email'))
      + f('Change password every', '<select class="fi" id="pve-chg">' + [['', 'No reminder'], ['30', '30 days'], ['60', '60 days'], ['90', '90 days'], ['180', '180 days'], ['365', '1 year']].map(function (c) { return '<option value="' + c[0] + '"' + (String(d.changeDays || '') === c[0] ? ' selected' : '') + '>' + c[1] + '</option>'; }).join('') + '</select>')
      + f('Account / subscription expires', '<input class="fi" type="date" id="pve-exp" value="' + E(d.acctExp || '') + '">')
      + f('Security question', inp('pve-sq', d.secQ)) + f('Answer', inp('pve-sa', d.secA))
      + f('Tags (comma separated)', inp('pve-tags', d.tags, 'e.g. renewal, monthly filing'), 1)
      + f('Notes', '<textarea class="fi" id="pve-notes" data-nocaps rows="2">' + E(d.notes) + '</textarea>', 1)
      + '<label style="display:flex;gap:6px;align-items:center;font-size:13px"><input type="checkbox" id="pve-fav"' + (d.fav ? ' checked' : '') + '> ⭐ Favourite (shows first)</label></div>'
      + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-pve\').remove()">Cancel</button><button class="btn btn-primary" id="pve-save">💾 Save</button></div>');
    function meter() { var s2 = strength($i('pve-pw').value), bar = $i('pve-bar'); bar.style.width = (s2[2] * 25) + '%'; bar.style.background = s2[1]; $i('pve-str').innerHTML = $i('pve-pw').value ? '<span style="color:' + s2[1] + ';font-weight:700">' + s2[0] + '</span>' + (s2[2] <= 2 ? ' — use 12+ characters with capitals, numbers and symbols' : '') : ''; }
    $i('pve-pw').oninput = meter; meter();
    $i('pve-gen').onclick = function () { var i2 = $i('pve-pw'); i2.value = gen(16); i2.type = 'text'; meter(); };
    $i('pve-save').onclick = function () {
      var g = function (k) { return ($i(k).value || '').trim(); };
      var nd = { label: g('pve-label'), cat: g('pve-cat') || 'Other', url: g('pve-url'), company: g('pve-co'), vessel: g('pve-ves'), userId: g('pve-user'), pw: $i('pve-pw').value, regContact: g('pve-reg'), otpTo: g('pve-otp'), changeDays: g('pve-chg'), acctExp: g('pve-exp'), secQ: g('pve-sq'), secA: g('pve-sa'), tags: g('pve-tags'), notes: g('pve-notes'), fav: $i('pve-fav').checked || null, updAt: Date.now(), updBy: myName() };
      if (!nd.label || !nd.userId || !nd.pw) { uiAlert('Enter the name, user ID and password.'); return; }
      nd.hist = (d.hist || []).slice(-4); nd.pwAt = d.pwAt || d.updAt || d.createdAt || Date.now();
      if (x && d.pw && nd.pw !== d.pw) { nd.hist = (d.hist || []).concat([{ pw: d.pw, until: Date.now(), by: myName() }]).slice(-5); nd.pwAt = Date.now(); }
      if (!x) nd.pwAt = Date.now();
      Object.keys(nd).forEach(function (k) { if (nd[k] === '' || nd[k] == null) delete nd[k]; }); if (!nd.hist || !nd.hist.length) delete nd.hist;
      if (nd.cat && CATS.indexOf(nd.cat) < 0 && (DB.pwCats || []).indexOf(nd.cat) < 0) { DB.pwCats = (DB.pwCats || []).concat([nd.cat]); try { saveDB(); } catch (e) {} }
      var btn = this; btn.disabled = true; btn.textContent = 'Saving…';
      var p = x ? db().ref('tugwatch_pw/' + x.id + '/d').set(Object.assign({ createdAt: d.createdAt || Date.now() }, nd))
        : (function () { var nid = newId(), up = {}; up['tugwatch_pw/' + nid] = { owner: me(), ownerName: myName(), ownerUser: myUser(), d: Object.assign({ createdAt: Date.now() }, nd) }; up['tugwatch_pw_index/' + me() + '/' + nid] = true; return db().ref().update(up); })();
      p.then(function () { o.remove(); toast('🔐 Saved', 'var(--ok)'); logA('Password vault: ' + (x ? 'updated' : 'added') + ' ' + nd.label + (x && d.pw && nd.pw !== d.pw ? ' (password changed)' : '')); if (!boss()) load(); },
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
