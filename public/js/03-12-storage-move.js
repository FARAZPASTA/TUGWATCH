/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.11 — move files out of the database into Firebase Storage
   • Checks that Storage is switched on (Blaze + bucket created)
   • One-time "Move files" tool for the Master Admin, with a backup first and live progress
   • Afterwards, new files saved inside the database (e.g. photos taken with no signal) are moved
     automatically in the background, a few at a time
   • Uploads with no signal don't hang: they are kept on the device and moved later
   Logos, stamps, letterheads and signatures stay where they are (already resized in 9.9.1) because
   printing and PDF making draw them directly.
   ═══════════════════════════════════════════════════════════════════════ */

/* v9.15.0: up to 4 uploads at the same time */
var TW_UP_PARALLEL = 4;
(function () {
  var active = 0, queue = [];
  function pump() {
    while (active < TW_UP_PARALLEL && queue.length) {
      var job = queue.shift(); active++;
      (function (j) {
        var finished = false, fin = function () { if (finished) return; finished = true; active--; setTimeout(pump, 0); };
        try {
          j.fn.call(j.self, j.file, j.folder, function () { fin(); if (j.done) return j.done.apply(this, arguments); }, j.prog);
        } catch (e) { console.error(e); fin(); if (j.done) j.done(null); }
      })(job);
    }
  }
  if (typeof uploadAttachment !== 'function') return; var o = uploadAttachment;
  uploadAttachment = window.uploadAttachment = function (file, folder, onDone, onProgress) {
    if (!file) return o.apply(this, arguments);
    queue.push({ fn: o, self: this, file: file, folder: folder, done: onDone, prog: onProgress }); pump();
  };
})();


var TW_MOVE_MIN = 40000;                     /* only files bigger than ~30 KB */
var TW_MOVE_SKIP_KEYS = ['logo', 'stamp', 'stampImage', 'letterhead', 'letterheadImage', 'letterheadPage', 'headerImage', 'footerImage', 'sigImage', 'signature', 'image', 'img', 'photoThumb'];
var TW_MOVE_SKIP_COLS = ['log', 'activityLog', 'notifications', 'masterPass', 'masterUsername', 'savedPasswords', 'letterheadVault'];
var __twStoreOk = null;

function twStorageCheck(force) {
  if (__twStoreOk !== null && !force) return Promise.resolve(__twStoreOk);
  return new Promise(function (res) {
    if (typeof FB_STORAGE === 'undefined' || !FB_STORAGE || !navigator.onLine) { __twStoreOk = false; return res(false); }
    try { if (FB_STORAGE.setMaxUploadRetryTime) FB_STORAGE.setMaxUploadRetryTime(60000); } catch (e) {}
    var done = false, fin = function (v) { if (done) return; done = true; __twStoreOk = v; res(v); };
    setTimeout(function () { fin(false); }, 20000);
    try {
      var ref = FB_STORAGE.ref('tugwatch/_health/ping.txt');
      ref.put(new Blob(['ok ' + new Date().toISOString()], { type: 'text/plain' })).then(function () { return ref.getDownloadURL(); }).then(function () { fin(true); }).catch(function (e) { console.warn('Storage check:', e && (e.code || e.message)); fin(false); });
    } catch (e) { fin(false); }
  });
}
function twMoveScan() {
  var found = [];
  Object.keys(DB).forEach(function (col) {
    if (TW_MOVE_SKIP_COLS.indexOf(col) >= 0) return;
    (function walk(o, path, depth, rec) {
      if (!o || typeof o !== 'object' || depth > 7) return;
      Object.keys(o).forEach(function (k) {
        var v = o[k];
        if (typeof v === 'string') {
          if (v.length > TW_MOVE_MIN && v.charCodeAt(0) === 100 && v.slice(0, 5) === 'data:' && TW_MOVE_SKIP_KEYS.indexOf(k) < 0) found.push({ holder: o, key: k, col: col, rec: (rec && (rec.id || rec.name)) || path, size: v.length });
        } else if (v && typeof v === 'object') walk(v, path + '/' + k, depth + 1, depth === 0 ? v : rec);
      });
    })(DB[col], col, 0, null);
  });
  return found;
}
function twDataUrlToBlob(d) {
  var m = /^data:([^;,]*)(;base64)?,/.exec(d); if (!m) return null;
  var body = d.slice(m[0].length), type = m[1] || 'application/octet-stream';
  if (!m[2]) return new Blob([decodeURIComponent(body)], { type: type });
  var bin = atob(body.replace(/\s/g, '')), u8 = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return new Blob([u8], { type: type });
}
var TW_EXT = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx', 'application/msword': 'doc', 'application/vnd.ms-excel': 'xls', 'text/plain': 'txt' };
function twMoveOne(it) {
  var v = it.holder[it.key];
  if (typeof v !== 'string' || v.slice(0, 5) !== 'data:') return Promise.resolve(0);
  var blob = twDataUrlToBlob(v); if (!blob) return Promise.resolve(0);
  var ext = TW_EXT[blob.type] || (blob.type.split('/')[1] || 'bin').replace(/[^a-z0-9]/gi, '').slice(0, 5) || 'bin';
  var path = 'tugwatch/moved/' + String(it.col).replace(/[^\w-]/g, '_') + '/' + String(it.rec || 'x').replace(/[^\w-]/g, '_').slice(0, 60) + '/' + it.key + '_' + Date.now() + '.' + ext;
  var ref = FB_STORAGE.ref(path);
  var prep = (window.twShrinkBlob ? window.twShrinkBlob(blob) : Promise.resolve(blob));
  return prep.then(function (b2) { blob = b2 || blob; return ref.put(blob, { contentType: blob.type, cacheControl: 'private, max-age=31536000' }); }).then(function () { return ref.getDownloadURL(); }).then(function (url) {
    if (it.holder[it.key] !== v) return 0;           /* changed meanwhile — leave it */
    it.holder[it.key] = url + '#.' + ext;
    if (it.key === 'data' && it.holder.url === v) it.holder.url = it.holder[it.key];
    if (it.key === 'url' && it.holder.data === v) it.holder.data = it.holder[it.key];
    if ('storage' in it.holder || it.key === 'data') it.holder.storage = 'cloud';
    if (!it.holder.path && it.key === 'data') it.holder.path = path;
    return v.length;
  });
}
function twMoveRun(items, onStep) {
  var i = 0, moved = 0, failed = 0, since = 0;
  return new Promise(function (resolve) {
    (function next() {
      if (i >= items.length) { if (since) saveDB(); return resolve({ moved: moved, failed: failed }); }
      var it = items[i++];
      twMoveOne(it).then(function (n) { if (n) { moved += n; since++; } }).catch(function (e) { failed++; console.warn('Move failed', it.col, it.key, e && (e.code || e.message)); })
        .then(function () { if (since >= 5) { saveDB(); since = 0; } if (onStep) onStep(i, items.length, moved, failed); setTimeout(next, 30); });
    })();
  });
}
function twMb(n) { return (n / 1048576 * 0.75).toFixed(1) + ' MB'; }   /* base64 is 4/3 of the real size */

/* ── the Master Admin tool ── */
function twMoveFilesTool() {
  var old = document.getElementById('tw-mv'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-mv'; m.className = 'overlay on'; m.style.zIndex = 10080;
  m.innerHTML = '<div class="modal" style="max-width:560px"><div class="modal-title">📦 Move files to cloud storage</div><div id="tw-mv-b" style="font-size:13px;line-height:1.6">Checking that Storage is switched on…</div><div class="modal-footer" id="tw-mv-f"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-mv\').remove()">Close</button></div></div>';
  document.body.appendChild(m);
  var B = document.getElementById('tw-mv-b'), F = document.getElementById('tw-mv-f');
  twStorageCheck(true).then(function (ok) {
    if (!ok) { B.innerHTML = '❌ <b>Storage is not reachable yet.</b><br>Check in the Firebase console: the project is on the <b>Blaze</b> plan, <b>Storage</b> has been created, and the Storage rules allow uploads. Then try again.'; return; }
    var items = twMoveScan(), total = items.reduce(function (s, x) { return s + x.size; }, 0);
    var dbNow = 0; try { dbNow = JSON.stringify(DB).length; } catch (e) {}
    if (!items.length) { B.innerHTML = '✅ Storage is working and there are no files left inside the database.<br>Database size now: <b>' + (dbNow / 1048576).toFixed(1) + ' MB</b>.'; return; }
    var byCol = {}; items.forEach(function (x) { byCol[x.col] = (byCol[x.col] || 0) + 1; });
    B.innerHTML = '✅ Storage is working.<br><br>Found <b>' + items.length + ' file(s)</b> stored inside the database — about <b>' + twMb(total) + '</b>:<br><span style="color:var(--t3);font-size:12px">' + Object.keys(byCol).map(function (c) { return c + ' (' + byCol[c] + ')'; }).join(', ') + '</span><br><br>'
      + 'They will be uploaded to Storage and the records will keep a link instead. Nothing is deleted, and every document opens as before. Keep this window open until it finishes.<br><br>'
      + '<b>Step 1 —</b> download a full backup first (recommended): <button class="btn btn-outline btn-sm" onclick="try{exportCompleteBackupWithFiles()}catch(e){try{exportFullDatabaseBackup()}catch(e2){}}">⬇ Backup with files</button>';
    F.innerHTML = '<button class="btn btn-ghost" onclick="document.getElementById(\'tw-mv\').remove()">Later</button><button class="btn btn-primary tw-ro-ok" id="tw-mv-go">Step 2 — Move ' + items.length + ' file(s)</button>';
    document.getElementById('tw-mv-go').onclick = function () {
      F.innerHTML = '<span style="color:var(--t3);font-size:12px">Working… keep this window open</span>';
      B.innerHTML = '<div style="height:10px;background:var(--b2);border-radius:6px;overflow:hidden"><div id="tw-mv-bar" style="height:100%;width:0;background:var(--accent);transition:width .2s"></div></div><div id="tw-mv-st" style="margin-top:8px"></div>';
      window.__twMoving = true;
      twMoveRun(items, function (i, n, moved, failed) {
        document.getElementById('tw-mv-bar').style.width = Math.round(i / n * 100) + '%';
        document.getElementById('tw-mv-st').textContent = i + ' of ' + n + ' · ' + twMb(moved) + ' moved' + (failed ? ' · ' + failed + ' failed (will retry later)' : '');
      }).then(function (r) {
        window.__twMoving = false;
        DB.masterConfig = DB.masterConfig || {}; DB.masterConfig.storageMovedAt = new Date().toISOString(); saveDB();
        var after = 0; try { after = JSON.stringify(DB).length; } catch (e) {}
        audit('Files moved to cloud storage: ' + twMb(r.moved) + (r.failed ? ', ' + r.failed + ' failed' : ''), 'var(--ok)');
        B.innerHTML = '✅ <b>Done.</b> ' + twMb(r.moved) + ' moved to Storage.' + (r.failed ? '<br>⚠️ ' + r.failed + ' file(s) could not be moved — they stay in the database and will be retried automatically.' : '') + '<br>Database size now: <b>' + (after / 1048576).toFixed(1) + ' MB</b> (was ' + (dbNow / 1048576).toFixed(1) + ' MB).<br><br>Other devices get the lighter data on their next open.';
        F.innerHTML = '<button class="btn btn-primary" onclick="document.getElementById(\'tw-mv\').remove()">Close</button>';
      });
    };
  });
}
window.twMoveFilesTool = twMoveFilesTool;

/* ── afterwards: move new in-database files quietly (photos taken offline, files from older screens) ── */
setInterval(function () {
  if (!window.CU || (CU.role !== 'master' && CU.role !== 'admin') || window.__twMoving || !navigator.onLine) return;
  if (!(DB.masterConfig || {}).storageMovedAt) return;
  if (!window.TWSync || !TWSync.ready || !TWSync.ready()) return;
  var items = twMoveScan().slice(0, 5); if (!items.length) return;
  twStorageCheck().then(function (ok) { if (!ok) return; window.__twMoving = true; twMoveRun(items).then(function (r) { window.__twMoving = false; if (r.moved) console.info('TugWatch: moved ' + twMb(r.moved) + ' of new files to Storage'); }); });
}, 5 * 60 * 1000);

/* ── a reminder for the Master until the move is done ── */
function twMoveNudge() {
  if (!window.CU || CU.role !== 'master' || (DB.masterConfig || {}).storageMovedAt || window.__twMoveNudged) return;
  window.__twMoveNudged = true;
  setTimeout(function () {
    var items = twMoveScan(); if (!items.length) return;
    var total = items.reduce(function (s, x) { return s + x.size; }, 0); if (total < 1048576) return;
    twStorageCheck().then(function (ok) {
      if (!ok) return;
      var b = document.createElement('div'); b.id = 'tw-mv-nudge';
      b.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:70px;z-index:9000;background:#0e7490;color:#fff;padding:10px 14px;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.25);font-size:13px;display:flex;gap:10px;align-items:center;max-width:92vw';
      b.innerHTML = '📦 Storage is on. ' + twMb(total) + ' of files can be moved out of the database to make TugWatch fast. <button class="btn btn-sm" style="background:#fff;color:#0e7490" onclick="document.getElementById(\'tw-mv-nudge\').remove();twMoveFilesTool()">Move now</button><button class="btn btn-sm" style="background:transparent;color:#fff" onclick="this.parentNode.remove()">✕</button>';
      document.body.appendChild(b);
    });
  }, 15000);
}
setInterval(twMoveNudge, 10000);

/* ── buttons: Approval Panel header and Backup page ── */
setInterval(function () {
  if (!window.CU || CU.role !== 'master') return;
  ['#p-approvals .page-hdr', '#p-backup .page-hdr'].forEach(function (sel) {
    var h = document.querySelector(sel); if (!h || h.querySelector('.tw-mv-btn')) return;
    (h.lastElementChild || h).insertAdjacentHTML('afterbegin', '<button class="btn btn-outline btn-sm tw-mv-btn tw-ro-ok" style="margin-right:6px" onclick="twMoveFilesTool()">📦 Move files to Storage</button>');
  });
}, 3000);

/* ── uploads with no signal: keep on the device straight away instead of waiting minutes ── */
(function () {
  if (typeof uploadAttachment !== 'function') return;
  var o = uploadAttachment;
  uploadAttachment = window.uploadAttachment = function (file, folder, onDone, onProgress) {
    if (file && !navigator.onLine && typeof _uploadAsBase64 === 'function') { toast('No signal — file kept on this device; it moves to the cloud automatically later', 'var(--warn)'); return _uploadAsBase64(file, onDone); }
    return o.apply(this, arguments);
  };
})();

/* ───────────── Ticker: smooth scrolling that never stalls ─────────────
   The ticker was moved by JavaScript every frame, so any moment the browser was busy (saving, a sync,
   drawing a page) it froze for that moment. Now the browser's own animation engine moves it on a separate
   thread, so it keeps gliding even while TugWatch is working. Pointing at it still stops it. */
(function () {
  var st = document.createElement('style'); st.id = 'tw-tick-kf'; document.head.appendChild(st);
  var cur = '';
  startTickerLoop = window.startTickerLoop = function () {
    try { if (typeof _tickerAnimId === 'number' && _tickerAnimId > 0) cancelAnimationFrame(_tickerAnimId); } catch (e) {}
    var el = document.getElementById('ticker-content-stream'); if (!el) return;
    var unit = el.querySelector('.ticker-unit'), w = unit ? unit.offsetWidth : 0;
    if (!w) { setTimeout(function () { if (document.getElementById('ticker-content-stream')) startTickerLoop(); }, 800); _tickerAnimId = -1; return; }
    var cfg = DB.masterConfig || {}, speedSec = (cfg.tickerSpeed && !isNaN(cfg.tickerSpeed)) ? cfg.tickerSpeed : 30;
    var pxPerSec = (60 / Math.max(speedSec, 5)) * 0.95 * 60, dur = Math.max(4, w / pxPerSec), ltr = cfg.tickerDir === 'ltr';
    var key = w + '|' + dur.toFixed(2) + '|' + ltr;
    st.textContent = '@keyframes twTick{from{transform:translate3d(' + (ltr ? -w : 0) + 'px,0,0)}to{transform:translate3d(' + (ltr ? 0 : -w) + 'px,0,0)}}'
      + '#ticker-content-stream.tw-tick{animation:twTick ' + dur.toFixed(2) + 's linear infinite!important;will-change:transform}'
      + '#ticker-content-stream.tw-tick.tw-tick-paused,#fleet-live-ticker-bar:hover #ticker-content-stream.tw-tick{animation-play-state:paused!important}';
    el.style.transform = ''; el.style.animation = ''; el.style.webkitAnimation = '';
    if (key !== cur || !el.classList.contains('tw-tick')) { cur = key; el.classList.remove('tw-tick'); void el.offsetWidth; el.classList.add('tw-tick'); }
    _tickerAnimId = -1;   /* tells older code the ticker is running */
  };
  /* follow the pause button in Ticker Settings */
  setInterval(function () { var el = document.getElementById('ticker-content-stream'); if (el) el.classList.toggle('tw-tick-paused', !!window.tickerIsPaused && !document.querySelector('#fleet-live-ticker-bar:hover')); }, 500);
  /* speed / direction changed in settings: restart with the new values */
  var lastCfg = '';
  setInterval(function () { var c = DB.masterConfig || {}, k = c.tickerSpeed + '|' + c.tickerDir; if (lastCfg && k !== lastCfg) startTickerLoop(); lastCfg = k; }, 3000);
  setTimeout(function () { if (document.getElementById('ticker-content-stream')) startTickerLoop(); }, 1500);
})();
