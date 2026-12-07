/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.27.0 — restricted folders
   Master / Admin can mark any Vault folder 🔒 Restricted (a statutory folder, a licence folder
   or one of your own — sub-folders are restricted with it).
   Other users then see only the NAMES of the files. Dates, issuer, numbers, viewing and
   downloading are hidden. They can press “🙋 Request access”; when a Master / Admin approves,
   that person can open the folder for the time chosen (1 day, 7 days, 30 days or always).
   ═══════════════════════════════════════════════════════════════════════ */
function twFLocks() { DB.masterConfig = DB.masterConfig || {}; return DB.masterConfig.folderLocks = DB.masterConfig.folderLocks || {}; }
function twFLKey(vid, cat) { return vid + '|' + cat; }
function twIsAdminUser() { return !!(window.CU && /master|admin/.test(CU.role)); }
function twMeKey() { try { return typeof twMe === 'function' ? twMe() : String(CU.username || '').toUpperCase(); } catch (e) { return ''; } }
/* the lock that covers this folder (its own, or a parent folder's) */
function twFLOf(vid, cat) {
  var L = twFLocks();
  if (L[twFLKey(vid, cat)]) return { key: twFLKey(vid, cat), lock: L[twFLKey(vid, cat)] };
  if (String(cat).indexOf('custom-') === 0 && typeof twVFPath === 'function') {
    var path = twVFPath(cat.slice(7)).slice(0, -1).reverse();
    for (var i = 0; i < path.length; i++) { var k = twFLKey(vid, 'custom-' + path[i].id); if (L[k]) return { key: k, lock: L[k] }; }
  }
  return null;
}
function twFLCanOpen(vid, cat) {
  if (twIsAdminUser()) return true;
  var f = twFLOf(vid, cat); if (!f) return true;
  var until = f.lock.allow && f.lock.allow[twMeKey()];
  return !!(until && (until === 'always' || +until > Date.now()));
}
function twFLName(vid, cat) {
  if (String(cat).indexOf('custom-') === 0) { try { return twVFPath(cat.slice(7)).map(function (f) { return f.name; }).join(' › '); } catch (e) { return cat; } }
  var f = (typeof TVX_FOLDERS !== 'undefined' ? TVX_FOLDERS : []).filter(function (x) { return x[0] === cat; })[0];
  return f ? f[2] : cat;
}
Object.assign(window, { twFLOf: twFLOf, twFLCanOpen: twFLCanOpen });

/* Master / Admin: switch a folder's restriction on or off */
function twFLToggle(vid, cat) {
  if (!twIsAdminUser()) return;
  var L = twFLocks(), k = twFLKey(vid, cat), name = twFLName(vid, cat);
  if (L[k]) {
    if (!confirm('Remove the restriction from “' + name + '”? Everyone who can open the Vault will see its files again.')) return;
    delete L[k]; audit('Folder restriction removed: ' + name + ' (' + vname(vid) + ')', 'var(--warn)');
  } else {
    L[k] = { by: CU.name, at: new Date().toISOString(), allow: {} };
    audit('Folder restricted: ' + name + ' (' + vname(vid) + ') — others see file names only', 'var(--accent)');
  }
  saveDB(); try { TWSync.syncNow(['masterConfig']); } catch (e) {} tvxRender();
  toast(L[k] ? '🔒 Restricted — others now see file names only' : '🔓 Restriction removed', 'var(--ok)');
}
/* Master / Admin: who has access right now */
function twFLPeople(vid, cat) {
  var f = twFLOf(vid, cat); if (!f) return;
  var allow = f.lock.allow || {}, rows = Object.keys(allow).filter(function (u) { return allow[u] === 'always' || +allow[u] > Date.now(); });
  var old = document.getElementById('tw-flp'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-flp'; m.className = 'overlay on'; m.style.zIndex = 10070;
  m.innerHTML = '<div class="modal" style="max-width:440px"><div class="modal-title">🔒 ' + twEsc(twFLName(vid, cat)) + '</div><div class="modal-sub">Master and Admins can always open it. Others with access:</div>'
    + (rows.length ? rows.map(function (u) { return '<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--b1)"><b style="flex:1">@' + twEsc(u) + '</b><span style="font-size:11.5px;color:var(--t3)">' + (allow[u] === 'always' ? 'always' : 'until ' + new Date(+allow[u]).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })) + '</span><button class="btn btn-ghost btn-sm" data-u="' + twEsc(u) + '">Remove</button></div>'; }).join('') : '<div style="font-size:12.5px;color:var(--t3);padding:8px 0">Nobody else.</div>')
    + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-flp\').remove()">Close</button></div></div>';
  document.body.appendChild(m);
  m.querySelectorAll('[data-u]').forEach(function (b) { b.onclick = function () { delete twFLocks()[f.key].allow[b.getAttribute('data-u')]; saveDB(); audit('Folder access removed: @' + b.getAttribute('data-u') + ' — ' + twFLName(vid, cat), 'var(--warn)'); m.remove(); twFLPeople(vid, cat); }; });
}

/* other users: ask for access */
function twFLRequest(vid, cat) {
  var name = twFLName(vid, cat), me = twMeKey();
  var pend = (typeof twReqList === 'function' ? twReqList() : DB.accessRequests || []).filter(function (x) { return x && x.type === 'folder' && x.key === twFLKey(vid, cat) && x.user === me && x.status === 'Pending'; })[0];
  if (pend) return uiAlert('Your request for “' + name + '” is already with the Master / Admin. You will be told when it is approved.');
  var why = prompt('Request access to the folder “' + name + '” (' + vname(vid) + ')\n\nWhy do you need it? (optional)', ''); if (why === null) return;
  var x = { id: uid(), type: 'folder', key: twFLKey(vid, cat), vid: vid, cat: cat, title: 'Folder access: ' + name + ' (' + vname(vid) + ')', user: me, name: CU ? CU.name : '', role: CU ? CU.role : '', why: why, status: 'Pending', at: new Date().toISOString() };
  DB.accessRequests = DB.accessRequests || []; DB.accessRequests.push(x); saveDB();
  try { if (typeof pushNotification === 'function') pushNotification('🙋 ' + x.name + ' asks to open the folder ' + name + ' (' + vname(vid) + ')', 'info', 'admins'); } catch (e) {}
  audit('🙋 ' + x.name + ' requested access to folder ' + name, 'var(--accent)');
  toast('Request sent ✓ — you will be told when it is approved', 'var(--ok)');
}
Object.assign(window, { twFLToggle: twFLToggle, twFLPeople: twFLPeople, twFLRequest: twFLRequest });

/* approving a folder request gives access for the chosen time */
(function () {
  if (typeof twReqDecide !== 'function') return;
  var o = twReqDecide;
  twReqDecide = window.twReqDecide = function (id, ok) {
    var x = (DB.accessRequests || []).filter(function (r) { return r && r.id === id; })[0];
    if (!x || x.type !== 'folder') return o.apply(this, arguments);
    if (!twIsAdminUser() || x.status !== 'Pending') return;
    var dur = null;
    if (ok) {
      dur = prompt('Approve: ' + x.title + ' for ' + x.name + '\n\nFor how long?  1 = 1 day,  7 = 7 days,  30 = 30 days,  0 = always', '7');
      if (dur === null) return;
      dur = String(dur).trim();
    }
    var note = prompt((ok ? 'Approve' : 'Reject') + ': ' + x.title + '\n\nNote to ' + x.name + ' (optional):', ''); if (note === null) return;
    x.status = ok ? 'Approved' : 'Rejected'; x.reply = note; x.decidedBy = CU.name; x.decidedAt = new Date().toISOString();
    if (ok) {
      var L = twFLocks(); if (!L[x.key]) L[x.key] = { by: CU.name, at: new Date().toISOString(), allow: {} };
      L[x.key].allow = L[x.key].allow || {};
      L[x.key].allow[x.user] = dur === '0' ? 'always' : String(Date.now() + Math.max(1, +dur || 7) * 864e5);
      x.until = L[x.key].allow[x.user];
    }
    saveDB();
    try { if (typeof pushNotification === 'function') pushNotification((ok ? '✅ Approved: ' : '❌ Not approved: ') + x.title + (note ? ' — ' + note : ''), ok ? 'success' : 'warn', x.user); } catch (e) {}
    audit((ok ? 'Approved' : 'Rejected') + ' folder access for ' + x.name + ': ' + x.title, ok ? 'var(--ok)' : 'var(--warn)');
    try { if (typeof twRenderApprovals === 'function') twRenderApprovals(); } catch (e) {}
    toast(ok ? 'Approved ✓' : 'Rejected', ok ? 'var(--ok)' : 'var(--warn)');
  };
})();

/* nothing opens or downloads from a restricted folder without access */
(function () {
  var block = function (vid, cat) { if (twFLCanOpen(vid, cat)) return false; twFLRequestPrompt(vid, cat); return true; };
  window.twFLRequestPrompt = function (vid, cat) {
    if (confirm('🔒 “' + twFLName(vid, cat) + '” is restricted. You can see the file names only.\n\nSend a request to the Master / Admin to open it?')) twFLRequest(vid, cat);
  };
  var oo = tvxOpen; tvxOpen = window.tvxOpen = function (vid, cat) { if (block(vid, cat)) return; return oo.apply(this, arguments); };
  var od = tvxDl; tvxDl = window.tvxDl = function (vid, cat) { if (block(vid, cat)) return; return od.apply(this, arguments); };
  ['twVaultMoveDlg', 'tvxEditCert', 'twCertDatesDlg'].forEach(function (fn) {
    if (typeof window[fn] !== 'function') return; var f = window[fn];
    window[fn] = function (vid, cat) { if (typeof vid === 'string' && typeof cat === 'string' && block(vid, cat)) return; return f.apply(this, arguments); };
  });
})();

/* the explorer: 🔒 marks, the Restrict button, and names-only rows for others */
(function () {
  var st = document.createElement('style');
  st.textContent = '.tvx-lock{font-size:11px;margin-left:4px}.tvx-row.tw-locked .tvx-name small{display:none}.tvx-row.tw-locked{opacity:.92}'
    + '.tw-fl-req{border:1px solid #fca5a5;background:#fff1f2;color:#be123c;border-radius:8px;padding:5px 10px;font-weight:700;font-size:12px;cursor:pointer;white-space:nowrap}'
    + '.tw-fl-banner{display:flex;gap:10px;align-items:center;background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;border-radius:10px;padding:9px 12px;margin:10px 16px 0;font-size:12.5px;font-weight:600}';
  document.head.appendChild(st);
  var o = tvxRender;
  tvxRender = window.tvxRender = function () {
    var r = o.apply(this, arguments);
    try {
      var host = document.getElementById('vault-content'), X = window.__tvx; if (!host || !X || !X.v) return r;
      var vid = X.v, cat = X.f[vid];
      /* 🔒 next to restricted folders in the list */
      host.querySelectorAll('.tvx-f[data-cat]').forEach(function (el) {
        var c = el.getAttribute('data-cat'), f = twFLOf(vid, c), nm = el.querySelector('.nm');
        if (f && nm && !nm.querySelector('.tvx-lock')) nm.insertAdjacentHTML('beforeend', '<span class="tvx-lock" title="Restricted">' + (twFLCanOpen(vid, c) ? '🔓' : '🔒') + '</span>');
      });
      var hd = host.querySelector('#tvx-main .tvx-hd'); if (!hd || X.q) return r;
      var lock = twFLOf(vid, cat), can = twFLCanOpen(vid, cat);
      if (twIsAdminUser() && !hd.querySelector('.tw-fl-btn')) {
        var own = twFLocks()[twFLKey(vid, cat)];
        hd.insertAdjacentHTML('beforeend', lock && !own ? '<span class="tvx-btn" style="cursor:default" title="A parent folder is restricted">🔒 Restricted (parent)</span>'
          : '<button class="tvx-btn tw-fl-btn" onclick="twFLToggle(\'' + vid + '\',\'' + cat + '\')" title="Others see file names only and must request access">' + (own ? '🔓 Unrestrict' : '🔒 Restrict') + '</button>'
          + (own ? '<button class="tvx-btn" onclick="twFLPeople(\'' + vid + '\',\'' + cat + '\')">👥 Who has access</button>' : ''));
      }
      if (lock && !can) {
        /* names only: no dates, issuer, numbers, view, download, upload or menus */
        hd.querySelectorAll('button').forEach(function (b) { if (!b.classList.contains('tvx-back')) b.style.display = 'none'; });
        hd.insertAdjacentHTML('beforeend', '<button class="tw-fl-req" onclick="twFLRequest(\'' + vid + '\',\'' + cat + '\')">🙋 Request access</button>');
        if (!host.querySelector('.tw-fl-banner')) hd.insertAdjacentHTML('afterend', '<div class="tw-fl-banner">🔒 This folder is restricted. You can see the file names only — ask the Master / Admin for access.</div>');
        host.querySelectorAll('#tvx-main .tvx-row').forEach(function (row) {
          if (row.classList.contains('tvx-head')) return;
          row.classList.add('tw-locked');
          [].slice.call(row.children).forEach(function (c, i) { if (i > 1) c.innerHTML = ''; });
          var nm = row.querySelector('.tvx-name b'); if (nm) { nm.removeAttribute('onclick'); nm.style.cursor = 'default'; nm.title = 'Restricted'; }
          var last = row.lastElementChild; if (last) last.innerHTML = '<span style="font-size:15px" title="Restricted">🔒</span>';
        });
        host.querySelectorAll('#tvx-main .tvx-sub, #tvx-main .tvx-drop').forEach(function (e) { e.style.display = 'none'; });
      }
    } catch (e) { console.warn(e); }
    return r;
  };
})();

/* Certificates page: certificates filed in a restricted folder show the name only */
(function () {
  if (typeof renderCerts !== 'function') return;
  var o = renderCerts;
  renderCerts = window.renderCerts = function () {
    var r = o.apply(this, arguments);
    if (twIsAdminUser()) return r;
    try {
      var byId = {}; (DB.certs || []).forEach(function (c) { if (c) byId[c.id] = c; });
      document.querySelectorAll('#cert-tbody tr').forEach(function (tr) {
        var cb = tr.querySelector('.tw-chk-row[data-col="certs"]'), c = cb && byId[cb.getAttribute('data-id')]; if (!c) return;
        var folder = typeof twCertFolderOf === 'function' ? twCertFolderOf(c.name, c) : c.folder;
        if (twFLCanOpen(c.vessel, folder)) return;
        var cells = tr.children;
        for (var i = 3; i < cells.length; i++) cells[i].innerHTML = i === cells.length - 1 ? '<button class="tw-fl-req" onclick="twFLRequest(\'' + c.vessel + '\',\'' + folder + '\')">🔒 Request access</button>' : '<span style="color:var(--t3)">🔒</span>';
        cb.disabled = true;
      });
    } catch (e) { console.warn(e); }
    return r;
  };
})();
