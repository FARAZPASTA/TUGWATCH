/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.7 — phone fixes
   • Menu: taps inside the menu reach the menu (the dark backdrop was on top of it)
   • Alert strip instead of the ticker: one message at a time, tap to open "Due & overdue"
   • Lighter screen: fewer things in the top bar, no ticker animation running on phones
   • PDFs open on phones (drawn page by page with pdf.js; phones can't show PDFs in a frame)
   ═══════════════════════════════════════════════════════════════════════ */
function twIsPhone() { return window.innerWidth <= 768; }

/* ───────────── 1. Menu backdrop under the menu ───────────── */
(function () {
  function fix() {
    var ov = document.getElementById('mob-overlay'), sb = document.getElementById('sidebar');
    if (!ov || !sb || !sb.parentNode) return false;
    if (ov.parentNode !== sb.parentNode || ov.nextElementSibling !== sb) sb.parentNode.insertBefore(ov, sb);  // same layer, just below the menu
    return true;
  }
  var tries = 0, t = setInterval(function () { if (fix() || ++tries > 40) clearInterval(t); }, 250);
  document.addEventListener('DOMContentLoaded', fix);
  /* also make sure tapping a menu item opens its page (even if another handler closes the menu first) */
  document.addEventListener('touchend', function (e) {
    if (!twIsPhone()) return;
    var item = e.target.closest && e.target.closest('#sidebar .nav-item[data-page]'); if (!item) return;
    item.__twTapAt = Date.now();
  }, true);
})();

/* ───────────── 2. Styles for phones ───────────── */
(function () {
  var st = document.createElement('style');
  st.textContent = ''
    + '#tw-mob-alert{display:none;align-items:center;gap:8px;margin:0 0 10px;padding:9px 12px;border-radius:12px;font-size:12.5px;font-weight:600;cursor:pointer;background:var(--s2);border:1px solid var(--b1);min-height:40px}'
    + '#tw-mob-alert .tw-ma-txt{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;transition:opacity .25s}'
    + '#tw-mob-alert .tw-ma-n{font-size:11px;padding:2px 8px;border-radius:9px;color:#fff;font-weight:800;white-space:nowrap}'
    + '#tw-pdfv{position:fixed;inset:0;z-index:150001;background:#2a2f36;display:flex;flex-direction:column}'
    + '#tw-pdfv .bar{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#111;color:#fff;font-size:13px}'
    + '#tw-pdfv .pages{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:10px;display:flex;flex-direction:column;align-items:center;gap:10px}'
    + '#tw-pdfv canvas{width:100%;max-width:900px;height:auto;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.4)}'
    + '@media (max-width:768px){'
    + '#fleet-live-ticker-bar{display:none!important}'
    + '#topbar-tide-mini-widget,#live-clock,#global-search-wrap,#topbar-actions [onclick*="twExportCurrentPage"],#topbar-actions [onclick^="openWhatsAppFleetBriefingModal"],#topbar-actions [onclick^="openDisasterRecoveryModal"],#header-user-widget .user-role,#header-user-widget button[title="Change password"],#breadcrumb{display:none!important}'
    + '.page-hdr{flex-wrap:wrap;gap:8px}.page-hdr .btn{font-size:11px;padding:6px 9px}'
    + '.kpi-grid,.kpis{grid-template-columns:1fr 1fr!important;gap:8px!important}.kpi{padding:10px!important}'
    + '.data-card{padding:10px!important;border-radius:12px!important}'
    + 'table{font-size:12px}'
    + '#tw-mob-alert{display:flex}'
    + '#fab-container{bottom:18px!important;right:14px!important}'
    + '#content-parallax-bg{display:none!important}*,*::before,*::after{animation-iteration-count:1!important;animation-duration:.01s!important}'
    + '}';
  document.head.appendChild(st);
})();

/* ───────────── 3. Alert strip (phones) instead of the ticker ───────────── */
function twMobAlertItems() {
  var items = [];
  try {
    var due = typeof twDueItems === 'function' ? twDueItems(30) : [];
    var over = due.filter(function (i) { return i.days < 0; }), week = due.filter(function (i) { return i.days >= 0 && i.days <= 7; });
    over.slice(0, 6).forEach(function (i) { items.push({ c: 'var(--err)', t: '🔴 ' + i.what + ' — ' + i.who, n: Math.abs(i.days) + 'd late' }); });
    week.slice(0, 6).forEach(function (i) { items.push({ c: 'var(--warn)', t: '🟠 ' + i.what + ' — ' + i.who, n: i.days === 0 ? 'today' : 'in ' + i.days + 'd' }); });
    (DB.defs || []).filter(function (d) { return d && !/closed|resolved/i.test(d.status || ''); }).slice(0, 3).forEach(function (d) { items.push({ c: 'var(--err)', t: '⚠ Defect: ' + (d.title || d.desc || d.item || '') + ' — ' + vname(d.vessel), n: d.sev || '' }); });
    (DB.requests || []).filter(function (r) { return r && r.status === 'Pending'; }).slice(0, 3).forEach(function (r) { items.push({ c: 'var(--accent)', t: '📦 Request ' + (r.ref || '') + ': ' + (r.item || '') + ' — ' + vname(r.vessel), n: r.urg || 'pending' }); });
    var custom = (DB.masterConfig && DB.masterConfig.customTickerMsgs) || [];
    (Array.isArray(custom) ? custom : []).slice(0, 3).forEach(function (m) { var tx = typeof m === 'string' ? m : (m && (m.text || m.msg)); if (tx) items.push({ c: 'var(--accent)', t: '📢 ' + tx, n: '' }); });
  } catch (e) {}
  if (!items.length) items.push({ c: 'var(--ok)', t: '✅ All clear — nothing overdue or due this week', n: '' });
  return items;
}
(function () {
  var idx = 0, items = [];
  function host() {
    var el = document.getElementById('tw-mob-alert'); if (el) return el;
    var main = document.getElementById('content'); if (!main) return null;
    el = document.createElement('div'); el.id = 'tw-mob-alert';
    el.innerHTML = '<span class="tw-ma-txt"></span><span class="tw-ma-n"></span><span style="color:var(--t3)">›</span>';
    el.onclick = function () { if (typeof go === 'function') go('due'); };
    var firstPage = main.querySelector('.page'); main.insertBefore(el, firstPage || main.firstChild); return el;
  }
  function show() {
    if (!twIsPhone() || !CU) return;
    var el = host(); if (!el) return;
    if (!items.length || idx === 0) items = twMobAlertItems();
    var it = items[idx % items.length]; idx = (idx + 1) % Math.max(items.length, 1);
    var tx = el.querySelector('.tw-ma-txt'), n = el.querySelector('.tw-ma-n');
    tx.style.opacity = 0;
    setTimeout(function () { tx.textContent = it.t; n.textContent = it.n || (items.length > 1 ? (idx || items.length) + '/' + items.length : ''); n.style.background = it.c; n.style.display = n.textContent ? '' : 'none'; el.style.borderLeft = '4px solid ' + it.c; tx.style.opacity = 1; }, 250);
  }
  setInterval(show, 5000); setTimeout(show, 4000);
  /* ticker animation is not needed on phones: stop it so the phone stays responsive */
  setInterval(function () {
    var tb = document.getElementById('fleet-live-ticker-bar'); if (tb) { if (twIsPhone()) tb.style.setProperty('display', 'none', 'important'); else if (tb.style.display === 'none') tb.style.removeProperty('display'); }
    if (twIsPhone() && typeof _tickerAnimId !== 'undefined' && _tickerAnimId) { cancelAnimationFrame(_tickerAnimId); _tickerAnimId = null; }
    else if (!twIsPhone() && typeof _tickerAnimId !== 'undefined' && !_tickerAnimId && typeof startTickerLoop === 'function' && document.getElementById('ticker-content-stream')) startTickerLoop();
  }, 2000);
})();

/* ───────────── 4. PDF viewer that works on phones ───────────── */
function twIsPdf(src, name) { return /^data:application\/pdf/i.test(src) || /\.pdf(\?|#|$)/i.test(String(name || '')) || /\.pdf(\?|#|$)/i.test(String(src).split('?')[0]) || /#\.pdf$/i.test(String(src)); }
function twPdfView(src, name) {
  var old = document.getElementById('tw-pdfv'); if (old) old.remove();
  var v = document.createElement('div'); v.id = 'tw-pdfv';
  v.innerHTML = '<div class="bar"><b style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + twEsc(name || 'Document') + '</b><span id="tw-pdfv-st" style="font-size:11px;color:#aaa">Opening…</span>'
    + '<a class="btn btn-sm" style="background:#333;color:#fff" id="tw-pdfv-dl" download="' + twEsc(name || 'document.pdf') + '">⬇</a><button class="btn btn-sm" style="background:#333;color:#fff" onclick="document.getElementById(\'tw-pdfv\').remove()">✕ Close</button></div><div class="pages" id="tw-pdfv-pages"></div>';
  document.body.appendChild(v);
  var dl = document.getElementById('tw-pdfv-dl'); dl.href = src;
  var st = document.getElementById('tw-pdfv-st'), pages = document.getElementById('tw-pdfv-pages');
  if (typeof pdfjsLib === 'undefined') { st.textContent = 'PDF reader not loaded — use ⬇'; return; }
  try { if (!pdfjsLib.GlobalWorkerOptions.workerSrc) pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js'; } catch (e) {}
  var load;
  if (/^data:/i.test(src)) { var b64 = src.split(',')[1] || '', bin = atob(b64), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); load = pdfjsLib.getDocument({ data: u }).promise; }
  else load = pdfjsLib.getDocument({ url: src.replace(/#\.pdf$/i, ''), withCredentials: false }).promise;
  load.then(function (pdf) {
    st.textContent = pdf.numPages + ' page' + (pdf.numPages > 1 ? 's' : '');
    var w = Math.min(pages.clientWidth - 20, 900) || 360, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var n = 1;
    (function next() {
      if (n > pdf.numPages || !document.getElementById('tw-pdfv')) return;
      pdf.getPage(n).then(function (pg) {
        var vp0 = pg.getViewport({ scale: 1 }), sc = (w / vp0.width) * dpr, vp = pg.getViewport({ scale: sc });
        var c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; pages.appendChild(c);
        return pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
      }).then(function () { n++; setTimeout(next, 0); }).catch(function () { n++; next(); });
    })();
  }).catch(function (e) { st.textContent = 'Could not open here — tap ⬇ to download'; pages.innerHTML = '<div style="color:#ddd;padding:30px;text-align:center">' + twEsc(e && e.message || 'Error') + '</div>'; });
}
(function () {
  if (typeof twViewFile !== 'function') return;
  var orig = twViewFile;
  twViewFile = window.twViewFile = function (src, name) {
    if (src && twIsPdf(src, name) && (twIsPhone() || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent))) return twPdfView(src, name);
    return orig.apply(this, arguments);
  };
})();
window.twPdfView = twPdfView;
