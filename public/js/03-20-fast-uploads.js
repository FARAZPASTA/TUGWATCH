/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.14.7 — faster uploads
   Files used to go up strictly one after another. Now up to 4 upload at the same time
   (like Google Drive), which is several times faster for folders and many files, while
   still not choking a slow office or mobile connection. Originals are unchanged.
   ═══════════════════════════════════════════════════════════════════════ */
/* (the 4-at-a-time queue sits just above the real upload, in 03-12, so the uploads panel lists queued files too) */
/* many files at once, results kept in the original order */
twUploadMany = window.twUploadMany = function (items, folder, done) {
  var res = new Array(items.length), left = items.length;
  if (!left) return done([]);
  items.forEach(function (it, i) {
    uploadAttachment(it.file, folder, function (r) {
      if (r) res[i] = { key: it.key, label: it.label, name: r.name || it.file.name, url: r.url, type: r.type || it.file.type, storage: r.storage, path: r.path, at: new Date().toISOString(), by: CU ? CU.name : '' };
      if (--left === 0) done(res.filter(Boolean));
    });
  });
};

/* folder uploads: all sub-folders upload together (the 4-at-a-time limit still applies) */
(function () {
  var seqVersion = twVaultPutFiles;
  twVaultPutFiles = window.twVaultPutFiles = function (vid, cat, entries, done) {
    entries = (entries || []).filter(function (e) { return e.file && !/^\./.test(e.file.name) && !/Thumbs\.db$|desktop\.ini$/i.test(e.file.name); });
    if (!entries.length) { toast('No files found', 'var(--warn)'); return; }
    if (typeof twVFChild !== 'function') return seqVersion.apply(this, arguments);
    var baseId = cat && String(cat).indexOf('custom-') === 0 ? cat.slice(7) : '';
    var groups = {}; entries.forEach(function (e) { (groups[e.path || ''] = groups[e.path || ''] || []).push(e.file); });
    var keys = Object.keys(groups).sort(), doneN = 0, created = {}, left = keys.length;
    /* create every folder first so the tree appears straight away */
    var targets = {};
    keys.forEach(function (k) {
      if (k) { var pid = baseId; k.split('/').forEach(function (seg) { var f = twVFChild(vid, pid, seg); if (f) { pid = f.id; created[f.id] = 1; } }); targets[k] = twVFById(pid); }
      else targets[k] = baseId ? twVFById(baseId) : null;
    });
    saveDB(); try { tvxRender(); } catch (e) {}
    var stdName = ({ registry: 'Registry', survey: 'Survey', fire: 'Fire Extinguisher', insurance: 'H&M Insurance', pi: 'P&I Insurance', general: 'General Particulars', certs: 'Other Certificates' })[cat] || '';
    keys.forEach(function (k) {
      var target = targets[k];
      window.__twUpWhere = vname(vid) + ' › ' + (target ? twVFPath(target.id).map(function (f) { return f.name; }).join(' › ') : stdName);
      twUploadMany(groups[k].map(function (f) { return { file: f, key: 'doc', label: f.name }; }), 'vault/' + vid, function (up) {
        doneN += up.length;
        var rows = up.map(function (u) { return { name: u.name, url: u.url, data: u.url, type: u.type, by: u.by, at: u.at }; });
        var live = target ? (twVFById(target.id) || target) : null;
        if (live) live.files = (live.files || []).concat(rows);
        else up.forEach(function (u) { DB.certs.push(meta({ id: uid(), name: String(u.name).replace(/\.\w{2,5}$/, '').toUpperCase(), vessel: vid, folder: cat || 'certs', fileData: u.url, file: u.name, fileType: u.type, issue: '', expiry: '', auth: '' })); });
        saveDB(); try { tvxRender(); } catch (e) {}
        if (--left === 0) {
          window.__twUpWhere = ''; try { updateVaultBadge(); } catch (e) {}
          var failed = entries.length - doneN;
          toast(doneN + ' file(s) uploaded' + (Object.keys(created).length ? ' into ' + Object.keys(created).length + ' folder(s)' : '') + (failed ? ' · ' + failed + ' failed' : '') + ' ✓', failed ? 'var(--warn)' : 'var(--ok)');
          audit('Vault: ' + doneN + ' file(s) uploaded to ' + vname(vid), 'var(--ok)');
          if (done) done();
        }
      });
    });
    window.__twUpWhere = '';
  };
})();

/* moving old files to Storage: 3 at a time */
twMoveRun = window.twMoveRun = function (items, onStep) {
  var i = 0, n = 0, moved = 0, failed = 0, since = 0, running = 0;
  return new Promise(function (resolve) {
    if (!items.length) return resolve({ moved: 0, failed: 0 });
    function next() {
      while (running < 3 && i < items.length) {
        var it = items[i++]; running++;
        twMoveOne(it).then(function (b) { if (b) { moved += b; since++; } }).catch(function (e) { failed++; console.warn('Move failed', e && (e.code || e.message)); })
          .then(function () { running--; n++; if (since >= 5) { saveDB(); since = 0; } if (onStep) onStep(n, items.length, moved, failed); if (n >= items.length) { if (since) saveDB(); resolve({ moved: moved, failed: failed }); } else next(); });
      }
    }
    next();
  });
};
