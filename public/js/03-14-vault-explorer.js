/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.13 — Document Vault, redesigned as a file explorer
   • Vessel tabs → folder list on the left → clean file table on the right
   • Every file: view, download, and a ⋯ menu (rename, move / copy, delete)
   • Upload files or whole folders into the open folder; drag & drop anywhere on the panel
   • Search across all folders of a vessel (or every vessel)
   • Expiry shown as a coloured badge
   Also: no automatic sign-out in the middle of work; chat button hidden on the sign-in screen
   ═══════════════════════════════════════════════════════════════════════ */

var TVX_FOLDERS = [
  ['registry', '📋', 'Registry Certificate', 1], ['survey', '🔍', 'Survey Certificate', 1], ['fire', '🔥', 'Fire Extinguisher', 1],
  ['insurance', '🛡️', 'H&M Insurance', 1], ['pi', '⚓', 'P&I Insurance', 1], ['general', '📘', 'General Particulars', 0], ['certs', '📜', 'Other Certificates', 0]
];
(function () {
  var st = document.createElement('style');
  st.textContent = [
    '.tvx{border:1px solid var(--b2);border-radius:16px;background:var(--bg1,#fff);overflow:hidden;box-shadow:0 2px 10px rgba(15,23,42,.05)}',
    '.tvx-top{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:12px 14px;border-bottom:1px solid var(--b1);background:linear-gradient(180deg,rgba(24,119,242,.05),transparent)}',
    '.tvx-tabs{display:flex;gap:6px;overflow-x:auto;flex:1;min-width:200px;scrollbar-width:thin}',
    '.tvx-tab{border:1px solid var(--b2);background:var(--bg1,#fff);border-radius:999px;padding:6px 14px;font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap;color:var(--t2)}',
    '.tvx-tab.on{background:#1877f2;border-color:#1877f2;color:#fff;box-shadow:0 3px 10px rgba(24,119,242,.3)}',
    '.tvx-search{position:relative;flex:0 1 300px}.tvx-search input{width:100%;padding:8px 12px 8px 32px;border:1px solid var(--b2);border-radius:10px;font-size:13px;background:var(--bg1,#fff)}.tvx-search:before{content:"🔎";position:absolute;left:10px;top:7px;font-size:13px;opacity:.6}',
    '.tvx-body{display:grid;grid-template-columns:260px 1fr;min-height:460px}',
    '.tvx-side{border-right:1px solid var(--b1);padding:10px;background:var(--s2,#f8fafc);overflow:auto;max-height:70vh}',
    '.tvx-sec{font-size:10px;font-weight:800;letter-spacing:.8px;text-transform:uppercase;color:var(--t3);padding:10px 8px 4px}',
    '.tvx-f{display:flex;align-items:center;gap:9px;padding:8px 10px;border-radius:10px;cursor:pointer;font-size:13px;color:var(--t1);user-select:none;border:1px solid transparent}',
    '.tvx-f:hover{background:rgba(24,119,242,.07)}.tvx-f.on{background:#fff;border-color:#bfdbfe;box-shadow:0 1px 4px rgba(24,119,242,.15);font-weight:700}',
    '.tvx-f .ic{font-size:16px;width:20px;text-align:center}.tvx-f .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.tvx-f .ct{font-size:11px;font-weight:800;min-width:22px;text-align:center;padding:1px 7px;border-radius:999px;background:var(--b1);color:var(--t2)}',
    '.tvx-f .ct.miss{background:#fee2e2;color:#dc2626}.tvx-f .ct.ok{background:#dcfce7;color:#15803d}',
    '.tvx-f.tvx-drop,.tvx-main.tvx-drop{outline:2px dashed #1877f2;outline-offset:-2px;background:#eef5ff}',
    '.tvx-main{display:flex;flex-direction:column;min-width:0}',
    '.tvx-hd{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:14px 16px;border-bottom:1px solid var(--b1)}',
    '.tvx-hd h3{margin:0;font-size:16px;font-weight:800;display:flex;align-items:center;gap:8px}.tvx-hd .sub{font-size:12px;color:var(--t3)}',
    '.tvx-hd .sp{flex:1}',
    '.tvx-btn{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--b2);background:var(--bg1,#fff);border-radius:9px;padding:7px 12px;font-size:12.5px;font-weight:700;cursor:pointer;color:var(--t1)}',
    '.tvx-btn:hover{border-color:#1877f2;color:#1877f2}.tvx-btn.pri{background:#1877f2;border-color:#1877f2;color:#fff}.tvx-btn.pri:hover{background:#1565d8;color:#fff}',
    '.tvx-list{flex:1;overflow:auto;max-height:62vh}',
    '.tvx-row{display:grid;grid-template-columns:34px minmax(0,1fr) 110px 120px 118px;align-items:center;gap:10px;padding:9px 16px;border-bottom:1px solid var(--b1);font-size:13px}',
    '.tvx-row:hover{background:rgba(24,119,242,.04)}.tvx-row.hd{font-size:10.5px;font-weight:800;color:var(--t3);text-transform:uppercase;letter-spacing:.6px;background:var(--s2,#f8fafc);position:sticky;top:0;z-index:1}',
    '.tvx-ft{width:32px;height:32px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:900;color:#fff}',
    '.tvx-name{min-width:0}.tvx-name b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700;cursor:pointer}.tvx-name b:hover{color:#1877f2;text-decoration:underline}.tvx-name small{color:var(--t3);font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block}',
    '.tvx-exp{font-size:11.5px;font-weight:700;padding:3px 8px;border-radius:999px;display:inline-block;white-space:nowrap}',
    '.tvx-exp.ok{background:#dcfce7;color:#15803d}.tvx-exp.soon{background:#fef3c7;color:#b45309}.tvx-exp.bad{background:#fee2e2;color:#dc2626}.tvx-exp.none{background:var(--b1);color:var(--t3)}',
    '.tvx-act{display:flex;gap:4px;justify-content:flex-end;position:relative}',
    '.tvx-ib{width:32px;height:30px;border-radius:8px;border:1px solid var(--b2);background:var(--bg1,#fff);cursor:pointer;font-size:13px;display:inline-flex;align-items:center;justify-content:center}.tvx-ib:hover{border-color:#1877f2;background:#eef5ff}',
    '.tvx-menu{position:absolute;right:0;top:34px;background:var(--bg1,#fff);border:1px solid var(--b2);border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.18);z-index:50;min-width:170px;padding:5px;display:none}',
    '.tvx-menu.on{display:block}.tvx-menu button{display:block;width:100%;text-align:left;border:none;background:none;padding:8px 10px;border-radius:7px;font-size:12.5px;cursor:pointer;color:var(--t1)}.tvx-menu button:hover{background:#eef5ff}.tvx-menu button.dg{color:#dc2626}.tvx-menu button.dg:hover{background:#fee2e2}',
    '.tvx-empty{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:40px 20px;color:var(--t3);text-align:center;margin:16px;border:2px dashed var(--b2);border-radius:14px;cursor:pointer}',
    '.tvx-empty:hover{border-color:#1877f2;color:#1877f2;background:#f5f9ff}.tvx-empty .big{font-size:40px}',
    '.tvx-hint{font-size:11.5px;color:var(--t3);padding:10px 16px}',
    '@media(max-width:900px){.tvx-body{grid-template-columns:1fr}.tvx-side{max-height:none;border-right:none;border-bottom:1px solid var(--b1);display:flex;gap:6px;overflow-x:auto;padding:8px}.tvx-sec{display:none}.tvx-f{flex-shrink:0;border:1px solid var(--b2)}.tvx-row{grid-template-columns:30px minmax(0,1fr) 96px}.tvx-row .c-iss,.tvx-row .c-exp{display:none}.tvx-row.hd{display:none}}',
    /* hide the older card layout and its extra bars */
    '#tw-vault-tools{display:none!important}'
  ].join('');
  document.head.appendChild(st);
})();

window.__tvx = window.__tvx || { v: null, f: {}, q: '' };
function tvxVessels() { return (DB.vessels || []).filter(function (v) { return v && v.id; }); }
function tvxFolders(vid) {
  var list = TVX_FOLDERS.map(function (f) { return { cat: f[0], icon: f[1], name: f[2], req: f[3], own: false }; });
  (DB.vaultFolders || []).filter(function (f) { return f && f.vessel === vid; }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); })
    .forEach(function (f) { list.push({ cat: 'custom-' + f.id, icon: '📁', name: f.name, req: 0, own: true, id: f.id }); });
  return list;
}
function tvxType(n, t) { var e = (String(n || '').match(/\.(\w{2,5})$/) || [, ''])[1].toLowerCase(); if (!e && t) e = String(t).split('/')[1] || ''; if (/pdf/.test(e)) return ['PDF', '#dc2626']; if (/png|jpe?g|webp|gif|heic/.test(e)) return ['IMG', '#7c3aed']; if (/xls|csv/.test(e)) return ['XLS', '#15803d']; if (/doc/.test(e)) return ['DOC', '#1d4ed8']; return [(e || 'FILE').toUpperCase().slice(0, 4), '#64748b']; }
function tvxExp(d) {
  if (!d) return '<span class="tvx-exp none">No expiry</span>';
  var days = Math.round((new Date(d) - new Date(today())) / 864e5);
  var cls = days < 0 ? 'bad' : days <= 30 ? 'soon' : 'ok';
  return '<span class="tvx-exp ' + cls + '" title="' + (days < 0 ? 'Expired ' + (-days) + ' days ago' : days + ' days left') + '">' + fmtDate(d) + '</span>';
}
function tvxItems(vid, cat) {
  return twVaultSources(vid, cat).map(function (s, i) {
    var c = s.kind === 'cert' ? s.c : null;
    return { i: i, vid: vid, cat: cat, s: s, name: s.kind === 'cert' && s.k === 0 ? (c.name || s.name) : (s.kind === 'cert' ? String(s.name).replace((c.name || '') + ' ', '') : s.name), file: s.name, issue: c ? c.issue : (s.kind === 'md' ? (s.v.mandatoryDocs[cat] || {}).issue : ''), expiry: c && s.k === 0 ? c.expiry : (s.kind === 'md' ? (s.v.mandatoryDocs[cat] || {}).expiry : ''), extra: s.kind === 'cert' && s.k > 0, by: s.kind === 'file' ? ((s.F.files[s.i] || {}).by || '') : '' };
  });
}
function tvxRow(it, showFolder) {
  var t = tvxType(it.file, it.s.type), a = "'" + it.vid + "','" + it.cat + "'," + it.i;
  return '<div class="tvx-row"><div class="tvx-ft" style="background:' + t[1] + '">' + t[0] + '</div>'
    + '<div class="tvx-name"><b title="Open" onclick="tvxOpen(' + a + ')">' + twEsc(it.name || 'File') + '</b><small>' + (it.extra ? '↳ extra file · ' : '') + (showFolder ? '📁 ' + twEsc(showFolder) + ' · ' : '') + twEsc(it.file || '') + (it.by ? ' · ' + twEsc(it.by) : '') + '</small></div>'
    + '<div class="c-iss" style="font-size:12px;color:var(--t2)">' + (it.issue ? fmtDate(it.issue) : '—') + '</div>'
    + '<div class="c-exp">' + (it.extra ? '' : tvxExp(it.expiry)) + '</div>'
    + '<div class="tvx-act"><button class="tvx-ib tw-view-btn" title="View" onclick="tvxOpen(' + a + ')">👁</button><button class="tvx-ib" title="Download" onclick="tvxDl(' + a + ')">⬇</button><button class="tvx-ib" title="More" onclick="event.stopPropagation();tvxMenu(this)">⋯</button>'
    + '<div class="tvx-menu"><button onclick="tvxCloseMenus();twVaultRenFile(' + a + ')">✏️ Rename</button><button onclick="tvxCloseMenus();twVaultMoveDlg(' + a + ')">⇄ Move or copy…</button>' + (it.s.kind === 'cert' && it.s.k === 0 ? '<button onclick="tvxCloseMenus();tvxEditCert(\'' + it.s.c.id + '\')">📅 Edit dates / details</button><button onclick="tvxCloseMenus();twCertFilesPick(DB.certs.indexOf(DB.certs.filter(function(c){return c&&c.id===\'' + it.s.c.id + '\'})[0]))">📎 All files of this certificate</button>' : '') + '<button class="dg" onclick="tvxCloseMenus();twVaultDelFile(' + a + ')">🗑 Delete</button></div></div></div>';
}
function tvxMenu(b) { var m = b.nextElementSibling, on = m.classList.contains('on'); tvxCloseMenus(); if (!on) m.classList.add('on'); }
function tvxCloseMenus() { document.querySelectorAll('.tvx-menu.on').forEach(function (m) { m.classList.remove('on'); }); }
document.addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('.tvx-menu')) tvxCloseMenus(); });
function tvxOpen(vid, cat, i) { var s = twVaultSources(vid, cat)[i]; if (s) twViewFile(s.data, s.name); }
function tvxDl(vid, cat, i) {
  var s = twVaultSources(vid, cat)[i]; if (!s) return;
  try { if (typeof twToBlobUrl === 'function') return Promise.resolve(twToBlobUrl(s.data)).then(function (u) { var a = document.createElement('a'); a.href = u || s.data; a.download = s.name || 'document'; document.body.appendChild(a); a.click(); a.remove(); }); } catch (e) {}
  var a = document.createElement('a'); a.href = s.data; a.download = s.name || 'document'; a.target = '_blank'; document.body.appendChild(a); a.click(); a.remove();
}
function tvxEditCert(id) { var i = -1; (DB.certs || []).forEach(function (c, k) { if (c && c.id === id) i = k; }); if (i >= 0) openEdit('cert', i); }
function tvxPick(vid, cat, folderMode) {
  var inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; if (folderMode) { inp.webkitdirectory = true; inp.setAttribute('webkitdirectory', ''); }
  inp.style.display = 'none'; document.body.appendChild(inp);
  inp.onchange = function () {
    var list = [].slice.call(inp.files || []).map(function (f) { var p = String(f.webkitRelativePath || '').split('/'); p.pop(); return { file: f, path: folderMode ? p.join('/') : '' }; });
    inp.remove(); if (list.length) twVaultPutFiles(vid, cat, list);
  };
  inp.click();
}
function tvxSet(k, v) { window.__tvx[k] = v; if (k === 'v') window.__tvx.q = ''; tvxRender(); }
function tvxFolder(vid, cat) { window.__tvx.f[vid] = cat; window.__tvx.q = ''; tvxRender(); }
function tvxNewFolder(vid) { twVaultNewFolder(vid); var F = (DB.vaultFolders || []).filter(function (f) { return f && f.vessel === vid; }).slice(-1)[0]; if (F) { window.__tvx.f[vid] = 'custom-' + F.id; tvxRender(); } }
function tvxRender() {
  var host = document.getElementById('vault-content'); if (!host) return;
  var vs = tvxVessels();
  if (!vs.length) { host.innerHTML = '<div class="empty" style="padding:40px">No vessels yet — add a vessel to get its folders.</div>'; return; }
  var X = window.__tvx; if (!X.v || !vs.some(function (v) { return v.id === X.v; })) X.v = vs[0].id;
  var vid = X.v, folders = tvxFolders(vid), cat = X.f[vid] || 'registry';
  if (!folders.some(function (f) { return f.cat === cat; })) cat = X.f[vid] = 'registry';
  var cur = folders.filter(function (f) { return f.cat === cat; })[0];
  var counts = {}; folders.forEach(function (f) { counts[f.cat] = twVaultSources(vid, f.cat).length; });
  var q = String(X.q || '').trim().toLowerCase(), body = '';
  if (q) {
    var hits = [];
    (X.all ? vs : [vs.filter(function (v) { return v.id === vid; })[0]]).forEach(function (v) {
      tvxFolders(v.id).forEach(function (f) { tvxItems(v.id, f.cat).forEach(function (it) { if ((it.name + ' ' + it.file + ' ' + (it.issue || '') + ' ' + (it.expiry || '') + ' ' + f.name).toLowerCase().indexOf(q) >= 0) hits.push([it, (X.all ? v.name + ' › ' : '') + f.name]); }); });
    });
    body = '<div class="tvx-hd"><h3>🔎 Results for “' + twEsc(X.q) + '”</h3><span class="sub">' + hits.length + ' file(s)</span><span class="sp"></span><label style="font-size:12px"><input type="checkbox" ' + (X.all ? 'checked' : '') + ' onchange="window.__tvx.all=this.checked;tvxRender()"> all vessels</label><button class="tvx-btn" onclick="tvxSet(\'q\',\'\')">✕ Clear</button></div>'
      + '<div class="tvx-list">' + (hits.length ? '<div class="tvx-row hd"><div></div><div>Name</div><div class="c-iss">Issued</div><div class="c-exp">Expiry</div><div></div></div>' + hits.map(function (h) { return tvxRow(h[0], h[1]); }).join('') : '<div class="tvx-hint">Nothing matches.</div>') + '</div>';
  } else {
    var items = tvxItems(vid, cat);
    body = '<div class="tvx-hd"><h3>' + cur.icon + ' ' + twEsc(cur.name) + '</h3><span class="sub">' + items.length + ' file(s) · ' + twEsc(vname(vid)) + '</span><span class="sp"></span>'
      + (cur.own ? '<button class="tvx-btn" title="Rename or delete this folder" onclick="twVaultFolderEdit(\'' + cur.id + '\');setTimeout(tvxRender,300)">✏️ Folder</button>' : '')
      + (items.length ? '<button class="tvx-btn" onclick="downloadAllFolderDocs(\'' + vid + '\',\'' + cat + '\')">⬇ Download all</button>' : '')
      + '<button class="tvx-btn tw-noup" onclick="tvxPick(\'' + vid + '\',\'' + cat + '\',true)">📂 Upload folder</button><button class="tvx-btn pri tw-noup" onclick="tvxPick(\'' + vid + '\',\'' + cat + '\',false)">⬆ Upload files</button></div>'
      + (items.length ? '<div class="tvx-list"><div class="tvx-row hd"><div></div><div>Name</div><div class="c-iss">Issued</div><div class="c-exp">Expiry</div><div></div></div>' + items.map(function (it) { return tvxRow(it); }).join('') + '</div>'
        + '<div class="tvx-hint">Tip: drag files or a whole folder from your computer onto this panel or onto a folder on the left.' + (!cur.own ? ' Files added here become entries in this folder — use ⋯ › Edit dates to add issue and expiry dates.' : '') + '</div>'
        : '<div class="tvx-empty tw-noup" onclick="tvxPick(\'' + vid + '\',\'' + cat + '\',false)"><div class="big">' + cur.icon + '</div><b style="color:var(--t1)">' + (cur.req ? 'No ' + twEsc(cur.name) + ' yet' : 'This folder is empty') + '</b><div>Drop files or a folder here, or click to choose files</div></div>');
  }
  host.innerHTML = '<div class="tvx"><div class="tvx-top"><div class="tvx-tabs">' + vs.map(function (v) { return '<button class="tvx-tab' + (v.id === vid ? ' on' : '') + '" onclick="tvxSet(\'v\',\'' + v.id + '\')">🚢 ' + twEsc(v.name) + '</button>'; }).join('') + '</div>'
    + '<div class="tvx-search"><input id="tvx-q" placeholder="Search files, certificates, dates…" value="' + twEsc(X.q || '') + '" oninput="window.__tvx.q=this.value;clearTimeout(window.__tvxT);window.__tvxT=setTimeout(function(){tvxRender();var i=document.getElementById(\'tvx-q\');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},250)"></div>'
    + '<button class="tvx-btn" onclick="tvxNewFolder(\'' + vid + '\')">📁＋ New folder</button><button class="tvx-btn" onclick="downloadAllVesselDocs(\'' + vid + '\')" title="All documents of this vessel">⬇ Vessel</button></div>'
    + '<div class="tvx-body"><aside class="tvx-side"><div class="tvx-sec">Statutory</div>'
    + folders.map(function (f, i) {
        var n = counts[f.cat], cls = n ? 'ok' : (f.req ? 'miss' : '');
        return (f.own && !folders[i - 1].own ? '<div class="tvx-sec">My folders</div>' : '') + '<div class="tvx-f' + (f.cat === cat && !q ? ' on' : '') + '" data-cat="' + f.cat + '" onclick="tvxFolder(\'' + vid + '\',\'' + f.cat + '\')"><span class="ic">' + f.icon + '</span><span class="nm" title="' + twEsc(f.name) + '">' + twEsc(f.name) + '</span><span class="ct ' + cls + '" title="' + (n ? n + ' file(s)' : (f.req ? 'Missing' : 'Empty')) + '">' + (n || (f.req ? '!' : '0')) + '</span></div>';
      }).join('')
    + '<div class="tvx-f" style="color:#1877f2;margin-top:6px" onclick="tvxNewFolder(\'' + vid + '\')"><span class="ic">＋</span><span class="nm">New folder</span></div></aside>'
    + '<section class="tvx-main" id="tvx-main">' + body + '</section></div></div>';
  /* drag & drop: onto the panel → open folder; onto a folder in the list → that folder */
  var main = document.getElementById('tvx-main');
  var hook = function (el, getCat) {
    el.addEventListener('dragover', function (e) { e.preventDefault(); e.stopPropagation(); el.classList.add('tvx-drop'); });
    el.addEventListener('dragleave', function (e) { if (!el.contains(e.relatedTarget)) el.classList.remove('tvx-drop'); });
    el.addEventListener('drop', function (e) { e.preventDefault(); e.stopPropagation(); el.classList.remove('tvx-drop'); var c = getCat(); twReadDrop(e.dataTransfer).then(function (list) { twVaultPutFiles(vid, c, list); }); });
  };
  if (main) hook(main, function () { return cat; });
  host.querySelectorAll('.tvx-f[data-cat]').forEach(function (el) { hook(el, function () { return el.getAttribute('data-cat'); }); });
}
Object.assign(window, { tvxRender: tvxRender, tvxSet: tvxSet, tvxFolder: tvxFolder, tvxOpen: tvxOpen, tvxDl: tvxDl, tvxMenu: tvxMenu, tvxCloseMenus: tvxCloseMenus, tvxPick: tvxPick, tvxNewFolder: tvxNewFolder, tvxEditCert: tvxEditCert });
/* the Vault's folder area now uses this explorer */
(function () {
  if (typeof renderVaultStatutoryFolders !== 'function') return; var o = renderVaultStatutoryFolders;
  renderVaultStatutoryFolders = window.renderVaultStatutoryFolders = function () {
    var r; try { r = o.apply(this, arguments); } catch (e) { console.warn(e); }
    try { tvxRender(); } catch (e) { console.warn('Vault explorer:', e); }
    try { twVaultCount(); } catch (e) {}
    return r;
  };
  /* folder renames / deletes from the old buttons refresh the explorer */
  if (typeof twVaultFolderEdit === 'function') { var fe = twVaultFolderEdit; twVaultFolderEdit = window.twVaultFolderEdit = function () { var x = fe.apply(this, arguments); setTimeout(tvxRender, 50); return x; }; }
})();

/* ───────────── security check: a banner instead of signing you out in the middle of work ───────────── */
function twReauthBanner(msg) {
  try { var l = JSON.parse(localStorage.getItem('tw_signout_log') || '[]'); l.unshift({ at: new Date().toISOString(), reason: msg }); localStorage.setItem('tw_signout_log', JSON.stringify(l.slice(0, 20))); } catch (e) {}
  if (document.getElementById('tw-reauth')) return;
  var b = document.createElement('div'); b.id = 'tw-reauth';
  b.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:64px;z-index:10090;background:#7c2d12;color:#fff;padding:10px 14px;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.3);font-size:13px;display:flex;gap:10px;align-items:center;max-width:94vw';
  b.innerHTML = '🔐 ' + twEsc(msg) + ' Finish what you are doing first. <button class="btn btn-sm" style="background:#fff;color:#7c2d12" onclick="doLogout()">Sign out now</button><button class="btn btn-sm" style="background:transparent;color:#fff" onclick="this.parentNode.remove()">Later</button>';
  document.body.appendChild(b);
}
window.twReauthBanner = twReauthBanner;

/* chat button: never on the sign-in screen */
(function () {
  var st = document.createElement('style'); st.textContent = 'body.tw-login-on #tw-chat-fab,body.tw-login-on #tw-chat-panel{display:none!important}'; document.head.appendChild(st);
  setInterval(function () { var l = document.getElementById('login-screen'), on = !window.CU || (l && getComputedStyle(l).display !== 'none'); document.body.classList.toggle('tw-login-on', !!on); if (on && typeof twChatClose === 'function') try { twChatClose(); } catch (e) {} }, 700);
})();
