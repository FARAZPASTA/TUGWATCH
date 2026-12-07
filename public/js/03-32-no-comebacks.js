/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.28.0 — deleted things stay deleted, even if an OLD copy of the app puts them back
   An outdated TugWatch (an old tab, phone or computer that was never reloaded) can still write
   back records that were deleted. Every deletion leaves a dated mark in the cloud. A Master /
   Admin device now checks: if a record comes back although its deletion mark is newer than the
   record itself, it is removed again automatically, and the Activity Log says so.
   Restoring from the Recycle Bin clears the mark, so restores keep working.
   ═══════════════════════════════════════════════════════════════════════ */
var __twTombs = {};
/* only deletions made from today on are enforced — older marks are left alone so nothing you kept is touched */
var TW_NOCOMEBACK_FROM = Date.parse('2026-12-07T12:00:00Z');
var TW_NOCOMEBACK_COLS = ['vaultFolders', 'companies', 'certs', 'vessels', 'crew', 'vaultFiles', 'vesselDocs', 'tasks', 'workOrders', 'defs', 'maint', 'materials', 'vehicles', 'contacts', 'vendors'];
function twTouchTime(x) {
  var t = 0;
  [x.updatedAt, x._ts, x._updated, x._restoredAt, x.at, x.createdAt, x.created].forEach(function (v) {
    if (v == null || v === '') return;
    var n = typeof v === 'number' ? v : (/^\d{4}-\d{2}-\d{2}/.test(String(v)) ? Date.parse(v) : NaN);   /* only unambiguous dates */
    if (isFinite(n) && n > t) t = n;
  });
  return t;
}
function twRemoveComebacks() {
  if (!window.CU || !/master|admin/.test(CU.role) || typeof itemKeyOf !== 'function') return 0;
  var removed = [];
  TW_NOCOMEBACK_COLS.forEach(function (col) {
    var marks = __twTombs[col]; if (!marks || !Array.isArray(DB[col])) return;
    var keep = DB[col].filter(function (x) {
      if (!x || !x.id) return true;
      var ts = marks['i:' + x.id]; if (!ts || ts < TW_NOCOMEBACK_FROM) return true;
      var touched = twTouchTime(x);
      if (touched && touched >= ts) return true;          /* changed or restored after it was deleted: keep */
      removed.push(col + ': ' + (x.name || x.title || x.id)); return false;
    });
    if (keep.length !== DB[col].length) DB[col] = keep;
  });
  if (removed.length) {
    try { TWSync.allowMassChange(60000); } catch (e) {}
    saveDB();
    console.warn('TugWatch: removed again (deleted earlier, put back by an old copy of the app):', removed);
    audit('Removed again ' + removed.length + ' record(s) that had been deleted but were put back by an outdated copy of TugWatch: ' + removed.slice(0, 6).join(', ') + (removed.length > 6 ? '…' : ''), 'var(--warn)');
    try { if (document.querySelector('#p-vault.on')) tvxRender(); } catch (e) {}
  }
  return removed.length;
}
function itemKeyOf(x) { return x && x.id ? 'i:' + x.id : null; }
window.twRemoveComebacks = twRemoveComebacks;
(function () {
  var start = function () {
    if (!window.FB_READY || !window.FB_DB) return setTimeout(start, 3000);
    try {
      FB_DB.ref('tugwatch_meta/tombstones').on('value', function (s) { __twTombs = s.val() || {}; setTimeout(twRemoveComebacks, 1500); });
    } catch (e) { setTimeout(start, 5000); }
  };
  setTimeout(start, 4000);
  setInterval(twRemoveComebacks, 30000);
})();

/* restoring from the Recycle Bin clears the deletion mark, so the restore is not undone */
(function () {
  if (typeof restoreFromTrash !== 'function') return;
  var o = restoreFromTrash;
  restoreFromTrash = window.restoreFromTrash = function (trashId) {
    var t = (DB.recentDeletions || []).filter(function (x) { return x && (x.trashId === trashId || x.id === trashId); })[0];
    var col = t && t.col, ids = [];
    if (t && t.item) { if (t.item.id) ids.push(t.item.id); (t.item.folders || []).forEach(function (f) { if (f && f.id) ids.push(f.id); }); }
    var r = o.apply(this, arguments);
    try {
      var real = col === 'vaultFolderTree' ? 'vaultFolders' : col, now = Date.now(), upd = {};
      (DB[real] || []).forEach(function (x) { if (x && ids.indexOf(x.id) >= 0) x._restoredAt = now; });
      ids.forEach(function (id) { upd['i:' + id] = null; if (__twTombs[real]) delete __twTombs[real]['i:' + id]; });
      if (ids.length && real) FB_DB.ref('tugwatch_meta/tombstones/' + real).update(upd).catch(function () {});
      saveDB();
    } catch (e) {}
    return r;
  };
})();

/* if a deletion could not be sent (nobody had used this device for a while), say so instead of failing silently */
(function () {
  var ow = console.warn;
  console.warn = function (m) {
    try { if (typeof m === 'string' && /held \d+ deletion/.test(m)) toast('⚠️ A deletion was not sent to the cloud because this device looked idle. Click anywhere and delete again.', 'var(--warn)'); } catch (e) {}
    return ow.apply(console, arguments);
  };
})();
