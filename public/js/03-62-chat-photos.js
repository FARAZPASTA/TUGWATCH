/* ═══════════════════════════════════════════════════════════════════════
   9.54 — 📷 Pictures in Chat
   • 📷 button (several photos at once; camera on phones), paste a screenshot
     (Ctrl/⌘+V) or drag photos onto the chat.
   • Preview before sending, with the size saving shown; remove any photo;
     the typed text goes with them as the caption.
   • Smart size reduction that keeps the quality:
       – phone photos (4000 px) are brought to 2560 px on the long side —
         still sharper than any phone or laptop screen shows;
       – saved as WebP where the browser can (about 30 % smaller than JPG
         at the same look), otherwise high-quality JPG (0.86);
       – screenshots / PNG with text keep their full size (up to 4K) and stay crisp
         (WebP 0.95, or kept as PNG if that is smaller); GIFs are kept as they are;
       – the original is kept when it is already smaller;
       – iPhone HEIC photos are converted first; photo rotation is kept.
     A small preview (480 px) is made too, so the chat opens fast; the full
     picture loads only when tapped.
   • Pictures show inside the message; tap for full screen with ‹ › and ⬇ Download.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var MAXPX = 2560, THUMB = 480;
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function kb(n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
  var WEBP = (function () { try { var c = document.createElement('canvas'); c.width = c.height = 1; return c.toDataURL('image/webp').indexOf('data:image/webp') === 0; } catch (e) { return false; } })();
  function isHeic(f) { return /image\/hei[cf]/i.test(f.type || '') || /\.hei[cf]$/i.test(f.name || ''); }
  function isImg(f) { return f && (/^image\//i.test(f.type || '') || isHeic(f)); }

  function decode(blob) {
    if (window.createImageBitmap) return createImageBitmap(blob, { imageOrientation: 'from-image' }).catch(function () { return createImageBitmap(blob); }).catch(function () { return viaImg(blob); });
    return viaImg(blob);
  }
  function viaImg(blob) { return new Promise(function (res, rej) { var u = URL.createObjectURL(blob), im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { URL.revokeObjectURL(u); rej(new Error('cannot read picture')); }; im.src = u; }); }
  function enc(canvas, type, q) { return new Promise(function (res) { try { canvas.toBlob(function (b) { res(b && b.type === type ? b : null); }, type, q); } catch (e) { res(null); } }); }
  function draw(bmp, max, bg) {
    var w = bmp.width || bmp.naturalWidth, h = bmp.height || bmp.naturalHeight, k = Math.min(1, max / Math.max(w, h));
    var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    var g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    if (bg) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
    g.drawImage(bmp, 0, 0, c.width, c.height); return { c: c, w: c.width, h: c.height, ow: w, oh: h, scaled: k < 1 };
  }
  function asFile(b, name, ext) { var n = String(name || 'photo').replace(/\.[a-z0-9]+$/i, '') + '.' + ext; var f; try { f = new File([b], n, { type: b.type, lastModified: Date.now() }); } catch (e) { f = b; f.name = n; } f.__twReady = true; return f; }

  /* the smart part */
  function smart(file) {
    var start = isHeic(file) && window.twHeicToJpeg ? window.twHeicToJpeg(file, file.name) : Promise.resolve(file);
    return start.then(function (src) {
      if (/gif$/i.test(src.type)) { src.__twReady = true; return { full: src, thumb: null, w: 0, h: 0, orig: file.size, kind: 'gif' }; }
      return decode(src).then(function (bmp) {
        var png = /png$/i.test(src.type);
        var F = draw(bmp, png ? 3840 : MAXPX, !png), T = draw(bmp, THUMB, true);   /* screenshots keep full sharpness up to 4K */
        var tries = png ? [WEBP && enc(F.c, 'image/webp', 0.95)] : [WEBP && enc(F.c, 'image/webp', 0.86), enc(F.c, 'image/jpeg', 0.86)];
        return Promise.all(tries.filter(Boolean)).then(function (bs) {
          bs = bs.filter(Boolean).sort(function (a, b) { return a.size - b.size; });
          var best = bs[0], full;
          if (!best || (best.size >= src.size && !F.scaled)) { full = src; full.__twReady = true; }
          else full = asFile(best, file.name, best.type === 'image/webp' ? 'webp' : 'jpg');
          return enc(T.c, WEBP ? 'image/webp' : 'image/jpeg', 0.72).then(function (tb) {
            tb = tb || null;
            try { bmp.close && bmp.close(); } catch (e) {}
            return { full: full, thumb: tb && tb.size < full.size * 0.7 ? asFile(tb, 'thumb_' + file.name, tb.type === 'image/webp' ? 'webp' : 'jpg') : null, w: F.w, h: F.h, ow: F.ow, oh: F.oh, orig: file.size, kind: png ? 'screenshot' : 'photo' };
          });
        });
      });
    });
  }
  window.twSmartImage = smart;

  /* ───────────── pending tray ───────────── */
  var PEND = window.__twChatPend = window.__twChatPend || [];
  function addFiles(files) {
    files = [].slice.call(files || []).filter(isImg);
    if (!files.length) return false;
    files.slice(0, 20).forEach(function (f) {
      var p = { id: Math.random().toString(36).slice(2), name: f.name || 'photo', orig: f.size, state: 'busy' };
      PEND.push(p); tray();
      smart(f).then(function (r) { p.r = r; p.state = 'ok'; p.prev = URL.createObjectURL(r.thumb || r.full); tray(); },
        function (e) { p.state = 'err'; p.err = (e && e.message) || 'could not read this picture'; tray(); });
    });
    return true;
  }
  function tray() {
    var main = document.querySelector('#p-chat .tw-chat-main'); if (!main) return;
    var t = $i('tw-chat-tray');
    if (!PEND.length) { if (t) t.remove(); return; }
    if (!t) { t = document.createElement('div'); t.id = 'tw-chat-tray'; var bar = $i('tw-chat-input'); bar = bar && bar.parentNode; main.insertBefore(t, bar || null); }
    var saved = PEND.reduce(function (s, p) { return s + (p.r ? Math.max(0, p.orig - p.r.full.size) : 0); }, 0);
    t.innerHTML = '<div style="display:flex;gap:8px;overflow-x:auto;padding:8px 10px 4px">' + PEND.map(function (p) {
        var info = p.state === 'busy' ? '⏳ optimising…' : p.state === 'err' ? '⚠ ' + E(p.err) : kb(p.orig) + ' → <b>' + kb(p.r.full.size) + '</b>';
        return '<div style="position:relative;flex:0 0 auto;width:96px"><div style="width:96px;height:96px;border-radius:10px;overflow:hidden;background:var(--s2,#f1f5f9);display:flex;align-items:center;justify-content:center">'
          + (p.prev ? '<img src="' + p.prev + '" style="width:100%;height:100%;object-fit:cover">' : '<span style="font-size:26px">🖼️</span>') + '</div>'
          + '<button type="button" title="Remove" onclick="twChatPendDel(\'' + p.id + '\')" style="position:absolute;top:-6px;right:-6px;width:22px;height:22px;border-radius:50%;border:0;background:#ef4444;color:#fff;font-weight:800;cursor:pointer;line-height:22px;padding:0">×</button>'
          + '<div style="font-size:10px;color:var(--t3);margin-top:2px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + info + '</div></div>';
      }).join('') + '</div><div style="font-size:11px;color:var(--t3);padding:0 10px 6px">📷 ' + PEND.length + ' picture(s)' + (saved > 0 ? ' · ' + kb(saved) + ' smaller, same quality' : '') + ' · type a caption and press Send</div>';
  }
  window.twChatPendDel = function (id) { for (var i = 0; i < PEND.length; i++) if (PEND[i].id === id) { try { PEND[i].prev && URL.revokeObjectURL(PEND[i].prev); } catch (e) {} PEND.splice(i, 1); break; } tray(); };

  /* ───────────── send ───────────── */
  function up(f, folder) { return new Promise(function (res) { uploadAttachment(f, folder, function (r) { res(r && r.url ? r : null); }); }); }
  if (typeof twChatSend === 'function') {
    var oSend = twChatSend;
    twChatSend = window.twChatSend = function () {
      if (!PEND.length) return oSend.apply(this, arguments);
      if (PEND.some(function (p) { return p.state === 'busy'; })) { toast('⏳ Still optimising the pictures — one moment'); return; }
      var ready = PEND.filter(function (p) { return p.state === 'ok'; }); if (!ready.length) { PEND.length = 0; tray(); return; }
      var inp = $i('tw-chat-input'), text = inp ? inp.value.trim() : '', conv = window.__twChatConv || 'ALL';
      var folder = 'chat/' + conv.replace(/[^A-Z0-9]/gi, '_');
      PEND.length = 0; if (inp) inp.value = ''; tray();
      toast('📤 Sending ' + ready.length + ' picture(s)…');
      Promise.all(ready.map(function (p) {
        return Promise.all([up(p.r.full, folder), p.r.thumb ? up(p.r.thumb, folder + '/thumbs') : Promise.resolve(null)]).then(function (a) {
          try { p.prev && URL.revokeObjectURL(p.prev); } catch (e) {}
          return a[0] ? { url: a[0].url, thumb: a[1] ? a[1].url : '', name: p.r.full.name || p.name, type: p.r.full.type, w: p.r.w, h: p.r.h, size: p.r.full.size, orig: p.orig } : null;
        });
      })).then(function (imgs) {
        imgs = imgs.filter(Boolean);
        if (!imgs.length) { uiAlert('The pictures could not be uploaded. Check the internet and try again.'); return; }
        twChatList().push({ id: uid(), conv: conv, from: twMe(), fromName: CU.name || twMe(), role: CU.role, text: text,
          file: { name: imgs[0].name, url: imgs[0].url, type: imgs[0].type }, images: imgs, ts: new Date().toISOString() });
        saveDB(); window.__twChatFocus = true; renderChatPage();
        if (imgs.length < ready.length) toast((ready.length - imgs.length) + ' picture(s) could not be uploaded', 'var(--warn)');
        try { audit('Chat: sent ' + imgs.length + ' picture(s) to ' + twConvName(conv), 'var(--accent)'); } catch (e) {}
      });
    };
  }

  /* ───────────── show pictures in messages + viewer ───────────── */
  function imgsOf(m) {
    if (Array.isArray(m.images) && m.images.length) return m.images.filter(function (p) { return p && p.url; });   /* removed after 30 days → no picture */
    if (m.file && m.file.url && (/^image\//i.test(m.file.type || '') || /\.(jpe?g|png|webp|gif)(\?|$)/i.test(m.file.name || ''))) return [{ url: m.file.url, thumb: '', name: m.file.name }];
    return [];
  }
  function decorate() {
    var cur = window.__twChatConv || 'ALL';
    var msgs = twChatList().filter(function (m) { return m.conv === cur; }).sort(function (a, b) { return String(a.ts).localeCompare(String(b.ts)); });
    var els = document.querySelectorAll('#tw-chat-msgs .tw-msg'); if (els.length !== msgs.length) return;
    msgs.forEach(function (m, i) {
      var im = imgsOf(m), el = els[i]; if (!im.length || el.querySelector('.tw-cimgs')) return;
      [].slice.call(el.querySelectorAll('a')).forEach(function (a) { if (/^📎/.test(a.textContent.trim())) a.parentNode.remove(); });
      var n = im.length, cols = n === 1 ? 1 : 2;
      var g = '<div class="tw-cimgs" style="display:grid;grid-template-columns:repeat(' + cols + ',1fr);gap:3px;margin-top:5px;max-width:' + (n === 1 ? 280 : 300) + 'px">'
        + im.slice(0, 4).map(function (p, j) {
          var more = j === 3 && n > 4 ? '<div style="position:absolute;inset:0;background:rgba(0,0,0,.5);color:#fff;font-size:22px;font-weight:800;display:flex;align-items:center;justify-content:center">+' + (n - 4) + '</div>' : '';
          return '<div style="position:relative;cursor:zoom-in;border-radius:10px;overflow:hidden;background:rgba(0,0,0,.06);' + (n === 1 ? '' : 'aspect-ratio:1') + '" onclick="twChatView(\'' + m.id + '\',' + j + ')"><img loading="lazy" src="' + E(p.thumb || p.url) + '" alt="" style="display:block;width:100%;' + (n === 1 ? 'max-height:320px;object-fit:cover' : 'height:100%;object-fit:cover') + '">' + more + '</div>';
        }).join('') + '</div>';
      var sm = el.querySelector('small'); if (sm) sm.insertAdjacentHTML('afterend', g); else el.insertAdjacentHTML('beforeend', g);
    });
  }
  window.twChatView = function (mid, j) {
    var m = twChatList().filter(function (x) { return x && x.id === mid; })[0]; if (!m) return;
    var im = imgsOf(m); j = Math.max(0, Math.min(im.length - 1, j || 0));
    var old = $i('tw-cview'); if (old) old.remove();
    var w = document.createElement('div'); w.id = 'tw-cview';
    w.style.cssText = 'position:fixed;inset:0;z-index:10050;background:rgba(2,6,23,.92);display:flex;align-items:center;justify-content:center';
    var p = im[j], nav = function (d) { return im.length > 1 ? '<button onclick="event.stopPropagation();twChatView(\'' + mid + '\',' + ((j + d + im.length) % im.length) + ')" style="position:absolute;top:50%;' + (d < 0 ? 'left' : 'right') + ':14px;transform:translateY(-50%);width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.15);color:#fff;font-size:26px;cursor:pointer">' + (d < 0 ? '‹' : '›') + '</button>' : ''; };
    w.innerHTML = '<img src="' + E(p.url) + '" style="max-width:94vw;max-height:84vh;object-fit:contain;border-radius:6px;box-shadow:0 10px 40px rgba(0,0,0,.5)">'
      + nav(-1) + nav(1)
      + '<div style="position:absolute;top:12px;right:14px;display:flex;gap:8px"><a href="' + E(p.url) + '" target="_blank" rel="noopener" download="' + E(p.name || 'photo') + '" onclick="event.stopPropagation()" style="background:rgba(255,255,255,.15);color:#fff;border-radius:18px;padding:8px 14px;text-decoration:none;font-size:13px;font-weight:700">⬇ Download</a><button onclick="document.getElementById(\'tw-cview\').remove()" style="background:rgba(255,255,255,.15);color:#fff;border:0;border-radius:18px;padding:8px 14px;font-size:13px;font-weight:700;cursor:pointer">✕ Close</button></div>'
      + '<div style="position:absolute;bottom:14px;left:0;right:0;text-align:center;color:#cbd5e1;font-size:12px">' + E(m.fromName || m.from) + ' · ' + E(new Date(m.ts).toLocaleString('en-IN')) + (im.length > 1 ? ' · ' + (j + 1) + ' / ' + im.length : '') + (p.w ? ' · ' + p.w + '×' + p.h : '') + (p.size ? ' · ' + kb(p.size) + (p.orig > p.size ? ' (was ' + kb(p.orig) + ')' : '') : '') + (m.text ? '<div style="color:#fff;font-size:14px;margin-top:4px">' + E(m.text) + '</div>' : '') + '</div>';
    w.onclick = function (e) { if (e.target === w) w.remove(); };
    document.body.appendChild(w);
  };
  document.addEventListener('keydown', function (e) {
    var v = $i('tw-cview'); if (!v) return;
    if (e.key === 'Escape') { v.remove(); e.stopPropagation(); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { var b = v.querySelectorAll('button[onclick*="twChatView"]'); if (b.length) b[e.key === 'ArrowLeft' ? 0 : b.length - 1].click(); }
  }, true);

  /* ───────────── 📷 button, paste, drag & drop ───────────── */
  function addCam() {
    var bar = $i('tw-chat-input'); bar = bar && bar.parentNode; if (!bar || $i('tw-chat-cam')) return;
    var l = document.createElement('label'); l.className = 'btn btn-ghost btn-sm'; l.title = 'Send pictures (or paste / drag them here)'; l.style.cursor = 'pointer';
    l.innerHTML = '📷<input type="file" id="tw-chat-cam" accept="image/*,.heic,.heif" multiple style="display:none">';
    bar.insertBefore(l, bar.firstChild);
    $i('tw-chat-cam').onchange = function () { addFiles(this.files); this.value = ''; var i = $i('tw-chat-input'); if (i) i.focus(); };
    /* the old 📎 also sends pictures through the optimiser */
    var clip = $i('tw-chat-file');
    if (clip && !clip.__tw) { clip.__tw = 1; var o = clip.onchange; clip.onchange = function () { var f = this.files && this.files[0]; if (!f) return; if (isImg(f)) { addFiles([f]); this.value = ''; return; } return o && o.apply(this, arguments); }; }
  }
  document.addEventListener('paste', function (e) {
    var inChat = e.target && e.target.closest && e.target.closest('#p-chat, #tw-chat-panel'); if (!inChat) return;
    var items = (e.clipboardData && e.clipboardData.files) || []; if (!items.length) return;
    if (addFiles(items)) e.preventDefault();
  }, true);
  document.addEventListener('dragover', function (e) { if (e.target.closest && e.target.closest('#p-chat') && e.dataTransfer && [].indexOf.call(e.dataTransfer.types || [], 'Files') >= 0) { e.preventDefault(); var m = document.querySelector('#p-chat .tw-chat-main'); if (m) m.style.outline = '3px dashed #1877f2'; } }, true);
  document.addEventListener('dragleave', function (e) { var m = document.querySelector('#p-chat .tw-chat-main'); if (m && !(e.relatedTarget && m.contains(e.relatedTarget))) m.style.outline = ''; }, true);
  document.addEventListener('drop', function (e) { var m = document.querySelector('#p-chat .tw-chat-main'); if (m) m.style.outline = ''; if (e.target.closest && e.target.closest('#p-chat') && e.dataTransfer && e.dataTransfer.files.length) { e.preventDefault(); addFiles(e.dataTransfer.files); } }, true);

  if (typeof renderChatPage === 'function') {
    var oR = renderChatPage;
    renderChatPage = window.renderChatPage = function () { var r = oR.apply(this, arguments); try { decorate(); addCam(); tray(); } catch (e) { console.warn('chat photos', e); } return r; };
  }
  /* Excel export: say how many pictures */
  if (typeof twChatExcel === 'function') {
    window.twChatExcel = twChatExcel = (function (o) { return function () { var L = twChatList(), keep = []; L.forEach(function (m) { if (m && m.images && m.images.length > 1 && m.file) { keep.push([m, m.file.name]); m.file.name = m.images.length + ' pictures'; } }); try { return o.apply(this, arguments); } finally { keep.forEach(function (k) { k[0].file.name = k[1]; }); } }; })(twChatExcel);
  }
})();
