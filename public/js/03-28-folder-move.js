/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.23.0 — move a folder (with everything inside it) into another folder,
   to the top level, or to another vessel
   ═══════════════════════════════════════════════════════════════════════ */
function twVFMoveDlg(id) {
  var f = twVFById(id); if (!f) return;
  var bad = {}; bad[id] = 1; twVFDesc(id).forEach(function (d) { bad[d.id] = 1; });
  var path = function (fid) { return twVFPath(fid).map(function (x) { return x.name; }).join(' › '); };
  var opts = (DB.vessels || []).filter(Boolean).map(function (v) {
    var mine = twVF().filter(function (x) { return x && x.vessel === v.id && !bad[x.id]; }).sort(function (a, b) { return path(a.id).localeCompare(path(b.id)); });
    return '<optgroup label="🚢 ' + twEsc(v.name) + '"><option value="' + twEsc(v.id) + '|">📂 Top level of ' + twEsc(v.name) + '</option>'
      + mine.map(function (x) { return '<option value="' + twEsc(v.id) + '|' + twEsc(x.id) + '"' + (x.id === f.parent ? ' disabled' : '') + '>📁 ' + twEsc(path(x.id)) + (x.id === f.parent ? '  (here now)' : '') + '</option>'; }).join('') + '</optgroup>';
  }).join('');
  var inside = twVFDesc(id), files = [f].concat(inside).reduce(function (n, x) { return n + (x.files || []).length; }, 0);
  var old = document.getElementById('tw-vfm'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-vfm'; m.className = 'overlay on'; m.style.zIndex = 10070;
  m.innerHTML = '<div class="modal" style="max-width:480px"><div class="modal-title">📦 Move folder</div>'
    + '<div class="modal-sub">📁 ' + twEsc(path(id)) + ' · ' + inside.length + ' sub-folder(s), ' + files + ' file(s) — everything inside moves with it</div>'
    + '<div class="fg"><label class="fl">Move into</label><select class="fi" id="tw-vfm-to">' + opts + '</select></div>'
    + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-vfm\').remove()">Cancel</button><button class="btn btn-primary" id="tw-vfm-go">Move</button></div></div>';
  document.body.appendChild(m);
  var sel = m.querySelector('#tw-vfm-to'); var first = [].filter.call(sel.options, function (o) { return !o.disabled; })[0]; if (first) sel.value = first.value;
  m.querySelector('#tw-vfm-go').onclick = function () {
    var p = sel.value.split('|'), toV = p[0], toP = p[1] || '';
    /* look the folder up again: the list may have been refreshed from the cloud while the dialog was open */
    f = twVFById(id); if (!f) { m.remove(); return uiAlert('That folder no longer exists.'); }
    inside = twVFDesc(id); bad = {}; bad[id] = 1; inside.forEach(function (d) { bad[d.id] = 1; });
    if (bad[toP]) return uiAlert('A folder cannot go inside itself.');
    if (toV === f.vessel && toP === (f.parent || '')) { m.remove(); return; }
    /* same name already there → keep both, add (2) */
    var name = f.name, n = 2;
    while (twVF().some(function (x) { return x && x !== f && x.vessel === toV && (x.parent || '') === toP && String(x.name).toUpperCase() === String(name).toUpperCase(); })) name = f.name + ' (' + (n++) + ')';
    var fromV = f.vessel, moved = [f].concat(inside);
    f.parent = toP; f.name = name; f.updatedAt = Date.now();
    if (toV !== fromV) {
      moved.forEach(function (x) { x.vessel = toV; x.updatedAt = Date.now(); });
      /* certificates filed in these folders belong to the new vessel too */
      var keys = {}; moved.forEach(function (x) { keys['custom-' + x.id] = 1; });
      (DB.certs || []).forEach(function (c) { if (c && keys[c.folder]) { c.vessel = toV; c.updatedAt = Date.now(); } });
    }
    saveDB(); m.remove();
    audit('Folder moved: ' + name + ' → ' + (toP ? path(toP) : 'top level') + (toV !== fromV ? ' of ' + vname(toV) : ''), 'var(--accent)');
    toast('Moved ✓', 'var(--ok)');
    try { window.__tvx.v = toV; window.__tvx.f[toV] = 'custom-' + f.id; tvxRender(); } catch (e) {}
  };
}
window.twVFMoveDlg = twVFMoveDlg;

/* a "📦 Move" button next to every "✏️ Rename" for a folder: in the folder header, the ⋯ menus and the right-click menu */
function twVFAddMoveButtons(root) {
  [].forEach.call((root || document).querySelectorAll('button[onclick*="twVFRename(\'"]'), function (b) {
    if (b.nextElementSibling && b.nextElementSibling.getAttribute('data-vfm')) return;
    var m = String(b.getAttribute('onclick')).match(/twVFRename\('([^']+)'\)/); if (!m) return;
    var nb = document.createElement('button'); nb.className = b.className; nb.setAttribute('data-vfm', '1');
    nb.innerHTML = b.closest('.tvx-menu') || !b.classList.contains('tvx-btn') ? '📦 Move to another folder' : '📦 Move';
    nb.onclick = function (e) { e.stopPropagation(); try { tvxCloseMenus(); } catch (x) {} var cm = document.getElementById('tvx-ctx'); if (cm) cm.remove(); twVFMoveDlg(m[1]); };
    b.parentNode.insertBefore(nb, b.nextSibling);
  });
}
(function () {
  var o = tvxRender;
  tvxRender = window.tvxRender = function () { var r = o.apply(this, arguments); try { twVFAddMoveButtons(document.getElementById('vault-content')); } catch (e) {} return r; };
  document.addEventListener('contextmenu', function () { setTimeout(function () { twVFAddMoveButtons(document.body); }, 0); });
})();

/* v9.24.1: a folder's number counts everything inside it, sub-folders included
   (MANUFACTURER CERTIFICATES showed 0 although its sub-folders hold files) */
function twVFCountDeep(vid, id) {
  var n = 0;
  [id].concat(twVFDesc(id).map(function (d) { return d.id; })).forEach(function (fid) { try { n += tvxItems(vid, 'custom-' + fid).filter(function (it) { return !it.extra; }).length; } catch (e) {} });
  return n;
}
(function () {
  var o = tvxRender;
  tvxRender = window.tvxRender = function () {
    var r = o.apply(this, arguments);
    try {
      var vid = window.__tvx && window.__tvx.v; if (!vid) return r;
      document.querySelectorAll('#vault-content .tvx-f[data-cat^="custom-"]').forEach(function (el) {
        var id = el.getAttribute('data-cat').slice(7), ct = el.querySelector('.ct'); if (!ct) return;
        var own = 0; try { own = tvxItems(vid, 'custom-' + id).filter(function (it) { return !it.extra; }).length; } catch (e) {}
        var all = twVFCountDeep(vid, id);
        ct.textContent = all; ct.className = 'ct' + (all ? ' ok' : '');
        ct.title = all ? (all + ' file(s)' + (all > own ? ' — ' + own + ' here, ' + (all - own) + ' in sub-folders' : '')) : 'Empty';
      });
    } catch (e) {}
    return r;
  };
})();
