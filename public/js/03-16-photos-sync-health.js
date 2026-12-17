/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.14.2
   • Photos are resized before upload (phone photos 4–8 MB → ~300 KB): faster, and never bloat the database
   • A photo that can't be shown says so (with its delete button) instead of a blank box
   • Click the cloud icon → "Sync health": connection, what is waiting to be saved, the biggest records,
     the last error — and one-click fixes (move files to Storage, retry now)
   ═══════════════════════════════════════════════════════════════════════ */

/* ───────────── 1. Resize photos before upload ───────────── */
function twShrinkImageFile(file, maxPx, q) {
  return new Promise(function (res) {
    if (!file || !/^image\/(jpeg|jpg|png|webp)$/i.test(file.type || '') || file.size < 600 * 1024) return res(file);
    var url = URL.createObjectURL(file), im = new Image();
    im.onload = function () {
      try {
        var w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, (maxPx || 2000) / Math.max(w, h));
        var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
        c.toBlob(function (b) {
          URL.revokeObjectURL(url);
          if (!b || b.size >= file.size) return res(file);
          var name = String(file.name || 'photo').replace(/\.(png|webp|jpe?g)$/i, '') + '.jpg';
          try { res(new File([b], name, { type: 'image/jpeg', lastModified: Date.now() })); } catch (e) { b.name = name; res(b); }
        }, 'image/jpeg', q || 0.85);
      } catch (e) { URL.revokeObjectURL(url); res(file); }
    };
    im.onerror = function () { URL.revokeObjectURL(url); res(file); };
    im.src = url;
  });
}
window.twShrinkImageFile = twShrinkImageFile;
(function () {
  if (typeof uploadAttachment !== 'function') return; var o = uploadAttachment;
  uploadAttachment = window.uploadAttachment = function (file, folder, onDone, onProgress) {
    var self = this, args = arguments;
    if (!file || file.__twReady || !/^image\//i.test(file.type || '') || file.size < 600 * 1024) return o.apply(self, args);   /* __twReady: already optimised (chat photos) */
    twShrinkImageFile(file, 2000, 0.85).then(function (f2) { o.call(self, f2, folder, onDone, onProgress); });
  };
})();

/* ───────────── 2. Photos that can't be shown ───────────── */
(function () {
  var st = document.createElement('style');
  st.textContent = '.tw-img-bad{position:relative}.tw-img-bad::after{content:"⚠ Photo not available";position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;font-size:11px;font-weight:700;color:#b45309;background:#fffbeb;border:1px dashed #f59e0b;border-radius:8px;padding:4px;pointer-events:none}';
  document.head.appendChild(st);
  document.addEventListener('error', function (e) {
    var t = e.target; if (!t || t.tagName !== 'IMG') return;
    var box = t.closest('.photo-thumb') || t.parentNode; if (!box || box.classList.contains('tw-img-bad')) return;
    box.classList.add('tw-img-bad'); t.style.visibility = 'hidden';
    var src = String(t.getAttribute('src') || '');
    box.title = /^blob:/.test(src) ? 'This photo was only kept for a moment on the computer that added it and was never uploaded. Delete it and upload again.' : /^data:/.test(src) ? 'This photo is damaged. Delete it and upload again.' : 'This photo could not be loaded. If you are offline it will show when you are back online; otherwise delete it and upload again.';
    (window.__twBadImgs = window.__twBadImgs || []).push(src.slice(0, 60));
  }, true);
})();
/* photos saved as temporary browser links (blob:) can never be shown on another device — drop them */
function twCleanVesselPhotos() {
  var n = 0;
  (DB.vessels || []).forEach(function (v) { if (!v || !Array.isArray(v.photos)) return; var keep = v.photos.filter(function (p) { var s = typeof p === 'string' ? p : (p && (p.url || p.data)) || ''; return s && !/^blob:/.test(s); }); if (keep.length !== v.photos.length) { n += v.photos.length - keep.length; v.photos = keep; } });
  if (n) { saveDB(); console.info('TugWatch: removed ' + n + ' photo link(s) that only existed for a moment on one computer'); }
  return n;
}
window.twCleanVesselPhotos = twCleanVesselPhotos;
setTimeout(function () { try { if (window.CU) twCleanVesselPhotos(); } catch (e) {} }, 15000);

/* ───────────── 3. Sync health ───────────── */
var __twSyncErr = [];
(function () {
  var ce = console.error, cw = console.warn;
  var grab = function (args) { var s = [].map.call(args, function (a) { return a && a.message ? a.message : String(a); }).join(' '); if (/TWSync|firebase|FIREBASE|PERMISSION|storage\//i.test(s)) { __twSyncErr.unshift({ at: new Date().toLocaleTimeString('en-IN'), msg: s.slice(0, 220) }); __twSyncErr = __twSyncErr.slice(0, 12); } };
  console.error = function () { grab(arguments); return ce.apply(console, arguments); };
  console.warn = function () { grab(arguments); return cw.apply(console, arguments); };
})();
function twSyncHealth() {
  var old = document.getElementById('tw-sh'); if (old) old.remove();
  var sizes = Object.keys(DB).map(function (k) { var n = 0; try { n = JSON.stringify(DB[k] || '').length; } catch (e) {} return [k, n]; }).sort(function (a, b) { return b[1] - a[1]; });
  var total = sizes.reduce(function (s, x) { return s + x[1]; }, 0);
  var pend = 0; try { pend = TWSync.pendingCount(); } catch (e) {}
  var conn = (function () { try { return TWSync.isConnected(); } catch (e) { return navigator.onLine; } })();
  var files = 0; try { files = twMoveScan().length; } catch (e) {}
  var mb = function (n) { return (n / 1048576).toFixed(n > 10485760 ? 0 : 1) + ' MB'; };
  var state = window.TW_SYNC_STATE || 'ok';
  var m = document.createElement('div'); m.id = 'tw-sh'; m.className = 'overlay on'; m.style.zIndex = 10085;
  m.innerHTML = '<div class="modal" style="max-width:560px;max-height:92vh;overflow:auto"><div class="modal-title">☁️ Sync health</div>'
    + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0 12px">'
    + [['Internet', navigator.onLine ? '✅ Online' : '❌ Offline'], ['Cloud connection', conn ? '✅ Connected' : '⚠️ Not connected'], ['Status', { ok: '☁️ All saved', syncing: '⏳ Saving', offline: '📡 Offline', error: '⚠️ Not saved', local: '💾 Waiting to send' }[state] || state], ['Waiting to save', pend + ' section(s)'], ['Data on this device', mb(total)], ['Files still inside the data', files ? files + ' — move them to Storage' : '✅ none']]
        .map(function (r) { return '<div style="border:1px solid var(--b2);border-radius:10px;padding:8px 10px"><div style="font-size:10.5px;color:var(--t3);text-transform:uppercase;letter-spacing:.5px">' + r[0] + '</div><div style="font-weight:800;font-size:13.5px">' + r[1] + '</div></div>'; }).join('') + '</div>'
    + '<div style="font-weight:700;font-size:12.5px;margin-bottom:4px">Biggest sections</div><div style="font-size:12px">' + sizes.slice(0, 6).map(function (x) { return '<div style="display:flex;justify-content:space-between;padding:3px 0;border-top:1px solid var(--b1)"><span>' + twEsc(x[0]) + '</span><b style="color:' + (x[1] > 2097152 ? '#dc2626' : 'var(--t2)') + '">' + mb(x[1]) + '</b></div>'; }).join('') + '</div>'
    + (__twSyncErr.length ? '<div style="font-weight:700;font-size:12.5px;margin:10px 0 4px">Recent problems</div><div style="font-size:11.5px;font-family:var(--fm,monospace);background:var(--s2,#f8fafc);border-radius:8px;padding:8px;max-height:140px;overflow:auto">' + __twSyncErr.map(function (e) { return '<div>' + e.at + ' — ' + twEsc(e.msg) + '</div>'; }).join('') + '</div>' : '')
    + ((window.__twBadImgs || []).length ? '<div style="font-size:12px;margin-top:8px;color:#b45309">⚠ ' + window.__twBadImgs.length + ' photo(s) could not be shown on this screen.</div>' : '')
    + '<div class="modal-footer" style="flex-wrap:wrap">' + (files && CU && CU.role === 'master' ? '<button class="btn btn-outline" onclick="document.getElementById(\'tw-sh\').remove();twMoveFilesTool()">📦 Move files to Storage</button>' : '')
    + '<button class="btn btn-outline" onclick="try{TWSync.syncNow().then(function(){toast(\'Saved ✓\',\'var(--ok)\');twSyncHealth()})}catch(e){}">🔄 Retry now</button><button class="btn btn-primary" onclick="document.getElementById(\'tw-sh\').remove()">Close</button></div></div>';
  document.body.appendChild(m);
}
window.twSyncHealth = twSyncHealth;
setInterval(function () { var c = document.getElementById('tw-sync-chip'); if (c && !c.__tw) { c.__tw = 1; c.removeAttribute('onclick'); c.onclick = twSyncHealth; } }, 2000);

/* a section too large to save: move its files to Storage automatically (Master / Admin), then save */
setInterval(function () {
  try {
    if (!window.CU || window.__twMoving || !navigator.onLine) return;   /* 9.72.1: staff too — their unsaved lists were stuck on their own device */
    var big = TWSync.tooLarge ? Object.keys(TWSync.tooLarge()) : []; if (!big.length) return;
    var keep = TW_MOVE_SKIP_KEYS; TW_MOVE_SKIP_KEYS = []; var items; try { items = twMoveScan().filter(function (x) { return big.indexOf(x.col) >= 0; }); } finally { TW_MOVE_SKIP_KEYS = keep; } if (!items.length) return;
    twStorageCheck().then(function (ok) {
      if (!ok) return; window.__twMoving = true; toast('Moving ' + items.length + ' file(s) out of ' + big.join(', ') + ' so it can be saved…', 'var(--accent)');
      twMoveRun(items).then(function (r) { window.__twMoving = false; try { TWSync.syncNow(); } catch (e) {} if (r.moved) toast('Done — ' + twMb(r.moved) + ' moved to Storage; saving now ✓', 'var(--ok)'); });
    });
  } catch (e) {}
}, 20000);
(function () {
  var o = twSyncHealth;
  twSyncHealth = window.twSyncHealth = function () {
    o.apply(this, arguments);
    var tl = TWSync.tooLarge ? TWSync.tooLarge() : {}, k = Object.keys(tl); if (!k.length) return;
    var g = document.querySelector('#tw-sh .modal-title'); if (g) g.insertAdjacentHTML('afterend', '<div style="background:#fef2f2;border:1px solid #fecaca;color:#991b1b;border-radius:10px;padding:10px;font-size:12.5px;margin-top:8px">⚠️ <b>' + k.map(function (c) { return twEsc(c) + ' (' + (tl[c] / 1048576).toFixed(0) + ' MB)'; }).join(', ') + '</b> is too large to save because pictures or PDFs are stored inside it. TugWatch moves those files to Storage automatically when a Master/Admin is signed in — or press <b>📦 Move files to Storage</b> below.</div>');
  };
})();
