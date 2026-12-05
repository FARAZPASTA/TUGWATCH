/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.14.3 — real folders inside folders (like Google Drive)
   • Uploading a folder keeps its exact structure: folder › sub-folder › files
   • Folders show as a tree on the left; inside a folder you see its sub-folders first, then files
   • Each folder: open, rename, add a sub-folder, delete (with everything inside → Recycle Bin, restorable)
   ═══════════════════════════════════════════════════════════════════════ */

function twVF() { DB.vaultFolders = DB.vaultFolders || []; return DB.vaultFolders; }
function twVFById(id) { return twVF().filter(function (f) { return f && f.id === id; })[0]; }
function twVFKids(vid, pid) { return twVF().filter(function (f) { return f && f.vessel === vid && (f.parent || '') === (pid || ''); }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); }); }
function twVFDesc(id) { var out = [], f = twVFById(id); if (!f) return out; (function walk(x) { twVFKids(x.vessel, x.id).forEach(function (k) { out.push(k); walk(k); }); })(f); return out; }
function twVFPath(id) { var p = [], f = twVFById(id), guard = 0; while (f && guard++ < 20) { p.unshift(f); f = f.parent ? twVFById(f.parent) : null; } return p; }
function twVFChild(vid, pid, name) {
  name = String(name || '').trim().toUpperCase(); if (!name) return null;
  var f = twVF().filter(function (x) { return x && x.vessel === vid && (x.parent || '') === (pid || '') && String(x.name).toUpperCase() === name; })[0];
  if (!f) { f = { id: uid(), vessel: vid, parent: pid || '', name: name, files: [], by: CU ? CU.name : '', at: new Date().toISOString() }; twVF().push(f); }
  return f;
}
/* older uploads made "ENGINE / GEARBOX" single folders — turn them into real nested folders */
function twVFMigrate() {
  var ch = 0;
  twVF().slice().forEach(function (f) {
    if (!f || f.parent || String(f.name).indexOf(' / ') < 0) return;
    var parts = String(f.name).split(' / ').map(function (s) { return s.trim(); }).filter(Boolean); if (parts.length < 2) return;
    var pid = ''; parts.slice(0, -1).forEach(function (p) { var x = twVFChild(f.vessel, pid, p); pid = x.id; });
    f.parent = pid; f.name = parts[parts.length - 1]; ch++;
  });
  if (ch) saveDB();
}
window.twVFMigrate = twVFMigrate;

/* ── uploads keep the structure ── */
twVaultPutFiles = window.twVaultPutFiles = (function (prevWrapper) {
  return function (vid, cat, entries, done) {
    entries = (entries || []).filter(function (e) { return e.file && !/^\./.test(e.file.name) && !/Thumbs\.db$|desktop\.ini$/i.test(e.file.name); });
    if (!entries.length) { toast('No files found', 'var(--warn)'); return; }
    var baseId = cat && String(cat).indexOf('custom-') === 0 ? cat.slice(7) : '';
    var groups = {}; entries.forEach(function (e) { (groups[e.path || ''] = groups[e.path || ''] || []).push(e.file); });
    var keys = Object.keys(groups).sort(), doneN = 0, created = {};
    var nm = baseId ? twVFPath(baseId).map(function (f) { return f.name; }).join(' › ') : ({ registry: 'Registry', survey: 'Survey', fire: 'Fire Extinguisher', insurance: 'H&M Insurance', pi: 'P&I Insurance', general: 'General Particulars', certs: 'Other Certificates' })[cat] || '';
    (function next() {
      if (!keys.length) {
        saveDB(); window.__twUpWhere = '';
        try { tvxRender(); updateVaultBadge(); } catch (e) {}
        toast(doneN + ' file(s) uploaded' + (Object.keys(created).length ? ' into ' + Object.keys(created).length + ' folder(s)' : '') + ' ✓', 'var(--ok)'); audit('Vault: ' + doneN + ' file(s) uploaded to ' + vname(vid), 'var(--ok)');
        if (done) done(); return;
      }
      var k = keys.shift(), files = groups[k], target = null;
      if (k) { var pid = baseId; k.split('/').forEach(function (seg) { var f = twVFChild(vid, pid, seg); if (f) { pid = f.id; created[f.id] = 1; } }); target = twVFById(pid); saveDB(); }
      else if (baseId) target = twVFById(baseId);
      window.__twUpWhere = vname(vid) + ' › ' + (target ? twVFPath(target.id).map(function (f) { return f.name; }).join(' › ') : nm);
      try { tvxRender(); } catch (e) {}
      twUploadMany(files.map(function (f) { return { file: f, key: 'doc', label: f.name }; }), 'vault/' + vid, function (up) {
        doneN += up.length;
        var rows = up.map(function (u) { return { name: u.name, url: u.url, data: u.url, type: u.type, by: u.by, at: u.at }; });
        if (target) target.files = (target.files || []).concat(rows);
        else up.forEach(function (u) { DB.certs.push(meta({ id: uid(), name: String(u.name).replace(/\.\w{2,5}$/, '').toUpperCase(), vessel: vid, folder: cat || 'certs', fileData: u.url, file: u.name, fileType: u.type, issue: '', expiry: '', auth: '' })); });
        saveDB(); try { tvxRender(); } catch (e) {} next();
      });
    })();
  };
})(twVaultPutFiles);
/* dropping a whole folder on a STANDARD folder (Registry, P&I…) creates the folder under "My folders" */

/* ── folder actions ── */
function twVFNew(vid, pid) {
  var n = prompt(pid ? 'New sub-folder inside ' + (twVFById(pid) || {}).name + ':' : 'New folder name:', ''); if (!n || !n.trim()) return;
  var f = twVFChild(vid, pid || '', n); saveDB(); window.__tvx.f[vid] = 'custom-' + f.id; if (pid) (window.__tvx.col = window.__tvx.col || {})[pid] = false; tvxRender(); toast('Folder created ✓', 'var(--ok)');
}
function twVFRename(id) { var f = twVFById(id); if (!f) return; var n = prompt('Rename folder:', f.name); if (!n || !n.trim()) return; f.name = n.trim().toUpperCase(); saveDB(); tvxRender(); }
function twVFDelete(id) {
  var f = twVFById(id); if (!f) return;
  var all = [f].concat(twVFDesc(id)), files = all.reduce(function (s, x) { return s + (x.files || []).length; }, 0);
  var cats = all.map(function (x) { return 'custom-' + x.id; }), certs = (DB.certs || []).filter(function (c) { return c && cats.indexOf(c.folder) >= 0; });
  if (!confirm('Delete the folder "' + f.name + '"' + (all.length > 1 ? ' with its ' + (all.length - 1) + ' sub-folder(s)' : '') + (files ? ' and ' + files + ' file(s)' : '') + '?' + (certs.length ? '\n\n' + certs.length + ' certificate(s) filed here are kept and go back to their normal folder.' : '') + '\n\nEverything goes to the Recycle Bin and can be restored.')) return;
  try { recordToRecentDeletes('vaultFolderTree', { id: uid(), vessel: f.vessel, folders: JSON.parse(JSON.stringify(all)) }, '📁 ' + f.name + (files ? ' (' + files + ' files)' : ''), f.vessel); } catch (e) {}
  certs.forEach(function (c) { c.folder = 'auto'; });
  DB.vaultFolders = twVF().filter(function (x) { return all.indexOf(x) < 0; });
  if (window.__tvx && window.__tvx.f[f.vessel] && cats.indexOf(window.__tvx.f[f.vessel]) >= 0) window.__tvx.f[f.vessel] = f.parent ? 'custom-' + f.parent : 'registry';
  saveDB(); audit('Vault folder deleted: ' + f.name + ' (' + vname(f.vessel) + ')', 'var(--warn)'); tvxRender(); try { updateVaultBadge(); } catch (e) {}
  toast('Folder deleted — it is in the Recycle Bin', 'var(--warn)');
}
function twVFToggle(id) { var c = window.__tvx.col = window.__tvx.col || {}; c[id] = !c[id]; tvxRender(); }
Object.assign(window, { twVFNew: twVFNew, twVFRename: twVFRename, twVFDelete: twVFDelete, twVFToggle: twVFToggle });
twVaultFolderEdit = window.twVaultFolderEdit = function (fid) { twVFRename(fid); };
(function () {
  if (typeof restoreFromTrash !== 'function') return; var o = restoreFromTrash;
  restoreFromTrash = window.restoreFromTrash = function (trashId) {
    var list = DB.recentDeletions || [], t = list.filter(function (x) { return x && x.trashId === trashId; })[0];
    if (t && t.col === 'vaultFolderTree') { (t.item.folders || []).forEach(function (f) { if (!twVFById(f.id)) twVF().push(f); }); list.splice(list.indexOf(t), 1); saveDB(); toast('Folder restored to the Document Vault ✓', 'var(--ok)'); try { renderRecycleBin(); } catch (e) {} return; }
    return o.apply(this, arguments);
  };
})();

/* ── explorer: tree on the left, sub-folders inside the open folder, folder buttons ── */
tvxFolders = window.tvxFolders = function (vid) {
  twVFMigrate();
  var list = TVX_FOLDERS.map(function (f) { return { cat: f[0], icon: f[1], name: f[2], req: f[3], own: false, depth: 0 }; });
  var col = (window.__tvx && window.__tvx.col) || {};
  (function walk(pid, depth, hidden) {
    twVFKids(vid, pid).forEach(function (f) {
      var kids = twVFKids(vid, f.id).length;
      list.push({ cat: 'custom-' + f.id, icon: kids ? (col[f.id] ? '📁' : '📂') : '📁', name: f.name, req: 0, own: true, id: f.id, depth: depth, kids: kids, hidden: hidden });
      walk(f.id, depth + 1, hidden || !!col[f.id]);
    });
  })('', 0, false);
  /* folders whose parent no longer exists show at the top level */
  twVF().filter(function (f) { return f && f.vessel === vid && f.parent && !twVFById(f.parent); }).forEach(function (f) { f.parent = ''; });
  return list;
};
(function () {
  var st = document.createElement('style');
  st.textContent = '.tvx-f.tvx-hide{display:none}.tvx-car{width:14px;display:inline-block;text-align:center;color:var(--t3);font-size:10px;cursor:pointer}'
    + '.tvx-crumb{display:flex;align-items:center;gap:4px;font-size:12px;color:var(--t3);flex-wrap:wrap}.tvx-crumb a{color:#1877f2;cursor:pointer;font-weight:700}.tvx-crumb a:hover{text-decoration:underline}'
    + '.tvx-row.fold{cursor:pointer}.tvx-row.fold:hover{background:#f5f9ff}.tvx-row.fold .tvx-ft{background:#f59e0b!important;font-size:16px}';
  document.head.appendChild(st);
  var o = tvxRender;
  tvxRender = window.tvxRender = function () {
    o.apply(this, arguments);
    var X = window.__tvx, vid = X.v, cat = X.f[vid] || 'registry', host = document.getElementById('vault-content'); if (!host || !vid) return;
    var folders = tvxFolders(vid);
    /* tree indentation, carets, hidden children */
    host.querySelectorAll('.tvx-f[data-cat^="custom-"]').forEach(function (el) {
      var f = folders.filter(function (x) { return x.cat === el.getAttribute('data-cat'); })[0]; if (!f) return;
      el.style.paddingLeft = (10 + f.depth * 16) + 'px';
      if (f.hidden) el.classList.add('tvx-hide');
      var ic = el.querySelector('.ic');
      if (ic && f.kids) ic.insertAdjacentHTML('beforebegin', '<span class="tvx-car" title="Show / hide sub-folders" onclick="event.stopPropagation();twVFToggle(\'' + f.id + '\')">' + ((X.col || {})[f.id] ? '▸' : '▾') + '</span>');
      else if (ic) ic.insertAdjacentHTML('beforebegin', '<span class="tvx-car"></span>');
      var ct = el.querySelector('.ct'); if (ct && f.kids) { ct.title = ct.title + ' · ' + f.kids + ' sub-folder(s)'; }
    });
    if (X.q || String(cat).indexOf('custom-') !== 0) return;
    var id = cat.slice(7), F = twVFById(id); if (!F) return;
    /* header: breadcrumb + folder buttons */
    var hd = host.querySelector('#tvx-main .tvx-hd'); if (!hd) return;
    var h3 = hd.querySelector('h3'), path = twVFPath(id);
    if (h3) h3.outerHTML = '<div style="display:flex;flex-direction:column;gap:2px"><div class="tvx-crumb"><a onclick="tvxFolder(\'' + vid + '\',\'registry\')">🚢 ' + twEsc(vname(vid)) + '</a>' + path.slice(0, -1).map(function (p) { return ' › <a onclick="tvxFolder(\'' + vid + '\',\'custom-' + p.id + '\')">' + twEsc(p.name) + '</a>'; }).join('') + '</div><h3 style="margin:0;font-size:16px;font-weight:800">📂 ' + twEsc(F.name) + '</h3></div>';
    var oldBtn = [].filter.call(hd.querySelectorAll('.tvx-btn'), function (b) { return /Folder$/.test(b.textContent.trim()) && /✏️/.test(b.textContent); })[0]; if (oldBtn) oldBtn.remove();
    var sp = hd.querySelector('.sp');
    if (sp) sp.insertAdjacentHTML('afterend', '<button class="tvx-btn" onclick="twVFNew(\'' + vid + '\',\'' + id + '\')">📁＋ Sub-folder</button><button class="tvx-btn" onclick="twVFRename(\'' + id + '\')">✏️ Rename</button><button class="tvx-btn" style="color:#dc2626" onclick="twVFDelete(\'' + id + '\')">🗑 Delete folder</button>');
    /* sub-folders first */
    var kids = twVFKids(vid, id); if (!kids.length) return;
    var rows = kids.map(function (k) {
      var n = (k.files || []).length + (DB.certs || []).filter(function (c) { return c && c.folder === 'custom-' + k.id; }).length, s = twVFKids(vid, k.id).length;
      return '<div class="tvx-row fold" onclick="tvxFolder(\'' + vid + '\',\'custom-' + k.id + '\')" title="Open"><div class="tvx-ft">📁</div><div class="tvx-name"><b>' + twEsc(k.name) + '</b><small>' + (s ? s + ' folder(s) · ' : '') + n + ' file(s)</small></div><div class="c-iss" style="font-size:12px;color:var(--t3)">' + (k.at ? fmtDate(String(k.at).slice(0, 10)) : '—') + '</div><div class="c-exp"></div>'
        + '<div class="tvx-act"><button class="tvx-ib" title="More" onclick="event.stopPropagation();tvxMenu(this)">⋯</button><div class="tvx-menu"><button onclick="event.stopPropagation();tvxCloseMenus();tvxFolder(\'' + vid + '\',\'custom-' + k.id + '\')">📂 Open</button><button onclick="event.stopPropagation();tvxCloseMenus();twVFRename(\'' + k.id + '\')">✏️ Rename</button><button class="dg" onclick="event.stopPropagation();tvxCloseMenus();twVFDelete(\'' + k.id + '\')">🗑 Delete folder</button></div></div></div>';
    }).join('');
    var list = host.querySelector('#tvx-main .tvx-list');
    if (list) { var hdRow = list.querySelector('.tvx-row.hd'); if (hdRow) hdRow.insertAdjacentHTML('afterend', rows); else list.insertAdjacentHTML('afterbegin', rows); }
    else { var empty = host.querySelector('#tvx-main .tvx-empty'); var html = '<div class="tvx-list"><div class="tvx-row hd"><div></div><div>Name</div><div class="c-iss">Created</div><div class="c-exp"></div><div></div></div>' + rows + '</div>'; if (empty) { empty.insertAdjacentHTML('beforebegin', html); empty.style.flex = '0'; empty.style.padding = '18px'; } }
  };
  /* "New folder" buttons create real top-level folders */
  tvxNewFolder = window.tvxNewFolder = function (vid) { twVFNew(vid, ''); };
})();
/* ⋯ menu for folders in the left list (right-click) */
document.addEventListener('contextmenu', function (e) {
  var el = e.target.closest && e.target.closest('.tvx-f[data-cat^="custom-"]'); if (!el) return;
  e.preventDefault(); var id = el.getAttribute('data-cat').slice(7), vid = window.__tvx.v;
  var m = document.getElementById('tvx-ctx'); if (m) m.remove();
  m = document.createElement('div'); m.id = 'tvx-ctx'; m.className = 'tvx-menu on'; m.style.cssText = 'position:fixed;left:' + e.clientX + 'px;top:' + e.clientY + 'px;display:block';
  m.innerHTML = '<button onclick="tvxFolder(\'' + vid + '\',\'custom-' + id + '\')">📂 Open</button><button onclick="twVFNew(\'' + vid + '\',\'' + id + '\')">📁＋ Sub-folder</button><button onclick="twVFRename(\'' + id + '\')">✏️ Rename</button><button class="dg" onclick="twVFDelete(\'' + id + '\')">🗑 Delete folder</button>';
  document.body.appendChild(m); setTimeout(function () { document.addEventListener('click', function rm() { m.remove(); document.removeEventListener('click', rm); }); }, 0);
});
