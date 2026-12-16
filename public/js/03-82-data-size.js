/* ═══════════════════════════════════════════════════════════════════════
   9.68 — 📊 Data size & picture shrink (Tools menu, Master / Admin)
   • Shows how big each part of the data is and which records are heaviest,
     so you can see what every device downloads when TugWatch opens.
   • "Shrink pictures inside the data": letterheads, logos, signatures and
     photos that were saved INSIDE the data (not in Storage) are re-saved
     smaller (WebP / JPEG, sharp on screen and in print). They stay inside,
     so they still show instantly and work offline.
     A full backup file is downloaded first; you see the saving and confirm.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function boss() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin')); }
  function mb(n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : n >= 1024 ? Math.round(n / 1024) + ' KB' : n + ' B'; }
  function size(v) { try { return JSON.stringify(v).length; } catch (e) { return 0; } }
  var SKIP = { backups: 1 };

  /* every embedded picture (data:image…) bigger than `min` bytes, with where it sits */
  function findPics(min) {
    var out = [];
    function walk(o, path, depth) {
      if (!o || depth > 9) return;
      if (typeof o === 'string') { if (o.length > min && o.slice(0, 11) === 'data:image/' && !/^data:image\/svg/.test(o)) out.push({ path: path.slice(), len: o.length }); return; }
      if (typeof o !== 'object') return;
      var ks = Object.keys(o); for (var i = 0; i < ks.length; i++) { path.push(ks[i]); walk(o[ks[i]], path, depth + 1); path.pop(); }
    }
    Object.keys(DB).forEach(function (c) { if (!SKIP[c]) walk(DB[c], [c], 0); });
    return out.sort(function (a, b) { return b.len - a.len; });
  }
  function getAt(p) { var o = DB; for (var i = 0; i < p.length; i++) { if (o == null) return undefined; o = o[p[i]]; } return o; }
  function setAt(p, v) { var o = DB; for (var i = 0; i < p.length - 1; i++) o = o[p[i]]; o[p[p.length - 1]] = v; }
  function label(p) {
    var c = p[0], rec = DB[c] && DB[c][p[1]], n = rec && (rec.name || rec.title || rec.label || rec.vesselName || rec.item);
    return c + (n ? ' · ' + n : '') + ' · ' + p.slice(-1)[0];
  }
  function shrink(dataUrl, isLetterhead) {
    return new Promise(function (res) {
      var img = new Image();
      img.onload = function () {
        var max = isLetterhead ? 2480 : 1800, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, max / Math.max(w, h));
        var cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
        var ctx = cv.getContext('2d'); ctx.drawImage(img, 0, 0, cv.width, cv.height);
        /* does the picture have see-through parts (signatures, stamps, logos)? */
        var see = false;
        if (!/^data:image\/jpe?g/.test(dataUrl)) { try { var px = ctx.getImageData(0, 0, cv.width, cv.height).data; for (var i = 3; i < px.length; i += 16) { if (px[i] < 250) { see = true; break; } } } catch (e) { see = true; } }
        var out = '';
        try { out = cv.toDataURL('image/webp', isLetterhead === 'letterhead' ? 0.9 : 0.82); } catch (e) {}
        if (!/^data:image\/webp/.test(out)) {
          if (see) { res(null); return; }                     /* no WebP here and JPEG would lose see-through parts: leave it as it is */
          var c2 = document.createElement('canvas'); c2.width = cv.width; c2.height = cv.height; var x2 = c2.getContext('2d'); x2.fillStyle = '#fff'; x2.fillRect(0, 0, c2.width, c2.height); x2.drawImage(cv, 0, 0);
          out = c2.toDataURL('image/jpeg', isLetterhead === 'letterhead' ? 0.9 : 0.82);
        }
        res(out.length < dataUrl.length * 0.8 ? out : null);
      };
      img.onerror = function () { res(null); };
      img.src = dataUrl;
    });
  }

  window.twDataSize = function () {
    if (!boss()) return;
    var cols = Object.keys(DB).filter(function (c) { return !SKIP[c]; }).map(function (c) { return { c: c, n: size(DB[c]), rec: Array.isArray(DB[c]) ? DB[c].length : (DB[c] && typeof DB[c] === 'object' ? Object.keys(DB[c]).length : 1) }; }).sort(function (a, b) { return b.n - a.n; });
    var total = cols.reduce(function (s, x) { return s + x.n; }, 0), pics = findPics(60000), picTotal = pics.reduce(function (s, p) { return s + p.len; }, 0);
    var o = $i('tw-dsz'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'tw-dsz'; o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:10100;padding:10px';
    o.innerHTML = '<div class="modal" style="max-width:720px;width:100%;max-height:92vh;overflow:auto;background:var(--s1,#fff);border-radius:16px;padding:18px">'
      + '<div style="font-size:18px;font-weight:800">📊 Data size</div><div style="font-size:12.5px;color:var(--t3);margin:2px 0 10px">What a device downloads when TugWatch opens fresh. Files in Storage (photos, PDFs) are not counted — they load only when opened.</div>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;margin-bottom:10px">'
      + [['Total data', mb(total)], ['Pictures inside the data', mb(picTotal) + ' (' + pics.length + ')'], ['Everything else', mb(total - picTotal)]].map(function (k) { return '<div class="data-card" style="padding:10px 12px"><div style="font-size:11px;color:var(--t3)">' + k[0] + '</div><div style="font-size:18px;font-weight:800">' + k[1] + '</div></div>'; }).join('') + '</div>'
      + (pics.length ? '<div class="data-card" style="padding:10px 12px;border-left:4px solid #f59e0b;margin-bottom:10px"><b>🖼 ' + pics.length + ' large picture(s) are stored inside the data</b><div style="font-size:12.5px;margin:3px 0 6px">They can be re-saved smaller and stay inside (instant, offline). Biggest:</div>'
        + pics.slice(0, 8).map(function (p) { return '<div style="font-size:12px;display:flex;justify-content:space-between;gap:8px"><span>' + E(label(p.path)) + '</span><b>' + mb(p.len) + '</b></div>'; }).join('')
        + '<button class="btn btn-primary btn-sm" style="margin-top:8px" id="dsz-shrink">🗜 Shrink these pictures…</button></div>' : '<div class="data-card" style="padding:10px 12px;margin-bottom:10px">✅ No large pictures inside the data.</div>')
      + '<table style="width:100%;border-collapse:collapse;font-size:13px"><tr style="color:var(--t3);font-size:10.5px;text-transform:uppercase"><th style="text-align:left;padding:6px">Section</th><th style="text-align:right;padding:6px">Records</th><th style="text-align:right;padding:6px">Size</th><th style="padding:6px;width:35%"></th></tr>'
      + cols.slice(0, 25).map(function (x) { return '<tr style="border-top:1px solid var(--b1)"><td style="padding:6px">' + E(x.c) + '</td><td style="padding:6px;text-align:right">' + x.rec + '</td><td style="padding:6px;text-align:right"><b>' + mb(x.n) + '</b></td><td style="padding:6px"><div style="height:8px;border-radius:4px;background:#2563eb;width:' + Math.max(1, Math.round(100 * x.n / (cols[0].n || 1))) + '%"></div></td></tr>'; }).join('') + '</table>'
      + '<div style="text-align:right;margin-top:10px"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-dsz\').remove()">Close</button></div></div>';
    document.body.appendChild(o);
    var sb = $i('dsz-shrink'); if (sb) sb.onclick = function () { runShrink(pics, o); };
  };

  function runShrink(pics, o) {
    var btn = $i('dsz-shrink'); btn.disabled = true; btn.textContent = '⏳ Working out the saving…';
    var todo = pics.map(function (p) { return { path: p.path, old: getAt(p.path) }; }).filter(function (x) { return typeof x.old === 'string'; });
    var i = 0, res = [];
    (function next() {
      if (i >= todo.length) return ask();
      var x = todo[i++]; btn.textContent = '⏳ ' + i + ' / ' + todo.length + '…';
      shrink(x.old, /letterhead/i.test(x.path.join('/')) ? 'letterhead' : x.path.join('/')).then(function (n) { if (n) res.push({ path: x.path, old: x.old, neu: n }); setTimeout(next, 0); });
    })();
    function ask() {
      if (!res.length) { btn.textContent = 'Already as small as they can be'; return; }
      var before = res.reduce(function (s, r) { return s + r.old.length; }, 0), after = res.reduce(function (s, r) { return s + r.neu.length; }, 0);
      var go = function () {
        /* full backup first */
        try {
          var copy = {}; Object.keys(DB).forEach(function (k) { if (!SKIP[k]) copy[k] = DB[k]; });
          var blob = new Blob([JSON.stringify({ _generator: 'TugWatch backup before picture shrink', _at: new Date().toISOString(), data: copy })], { type: 'application/json' });
          var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'TugWatch_backup_before_shrink_' + new Date().toISOString().slice(0, 10) + '.json'; document.body.appendChild(a); a.click(); a.remove();
        } catch (e) { uiAlert('Could not make the backup file — nothing was changed. ' + (e && e.message)); return; }
        var cols = {};
        res.forEach(function (r) { if (getAt(r.path) === r.old) { setAt(r.path, r.neu); cols[r.path[0]] = 1; } });
        try { if (TWSync.allowMassChange) TWSync.allowMassChange(120000); } catch (e) {}
        saveDB(); try { TWSync.syncNow(Object.keys(cols)); } catch (e) {}
        try { audit('Data size: shrank ' + res.length + ' picture(s) inside the data, ' + mb(before) + ' → ' + mb(after), 'var(--accent)'); } catch (e) {}
        o.remove(); toast('🗜 Saved ' + mb(before - after), 'var(--ok)'); setTimeout(twDataSize, 400);
      };
      var msg = res.length + ' picture(s): ' + mb(before) + ' → ' + mb(after) + ' (saves ' + mb(before - after) + ').\n\nA full backup file downloads first. The pictures stay inside the data, so they still open instantly and offline. Continue?';
      if (typeof uiConfirm === 'function') uiConfirm(msg, go); else if (confirm(msg)) go();
      btn.disabled = false; btn.textContent = '🗜 Shrink these pictures…';
    }
  }

  setInterval(function () {
    var m = document.querySelector('.tw-tools-menu'); if (!m || !boss() || m.querySelector('.tw-dsz-btn')) return;
    var b = document.createElement('button'); b.className = 'tw-tb-btn tw-dsz-btn'; b.innerHTML = '📊 <span class="hide-mobile">Data size</span>';
    b.onclick = function (e) { e.stopPropagation(); m.classList.remove('on'); twDataSize(); }; m.appendChild(b);
  }, 2000);
})();
