/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.23.1 — proper phone layout, steady uploads panel, faster document viewing
   • Phone: slim top bar (logo, page name, search, sync, profile); the rest moves into Menu.
     Bottom bar: Home · Vessels · Vault · Certs · Menu, highlighting the page you are on.
     Buttons in page headers scroll sideways instead of stacking; pop-ups open as sheets;
     chat and + sit above the bottom bar; the uploads panel is a small sheet.
   • The phone no longer jumps to the Dashboard (a scroll-up was read as "pull to refresh"),
     and if the phone reloads the tab you come back to the page you were on.
   • Uploads panel: rows update in place, so scrolling it no longer jumps back to the top.
   • Documents: open from a copy kept on this device after the first view (instant next time),
     show download progress, and start downloading when you point at a file.
   ═══════════════════════════════════════════════════════════════════════ */

/* ───────── 1. remember the page across a reload ───────── */
(function () {
  var sp = showPage;
  showPage = window.showPage = function (page) {
    var r = sp.apply(this, arguments);
    try { if (page && page !== 'chat') sessionStorage.setItem('tw-last-page', page); } catch (e) {}
    try { twMobNavMark(page); } catch (e) {}
    return r;
  };
  var restored = false;
  var tryRestore = function () {
    if (restored) return; var last = ''; try { last = sessionStorage.getItem('tw-last-page') || ''; } catch (e) {}
    if (!last || last === 'dashboard' || !window.CU) return;
    if (!document.getElementById('p-' + last)) return;
    restored = true;
    try { if (typeof canAccessPage === 'function' && !canAccessPage(last)) return; } catch (e) {}
    showPage(last);
  };
  if (typeof afterLoginHydration === 'function') {
    var ah = afterLoginHydration;
    afterLoginHydration = window.afterLoginHydration = function () { var r = ah.apply(this, arguments); setTimeout(tryRestore, 50); return r; };
  }
})();

/* ───────── 2. phone layout ───────── */
function twMobNavMark(page) {
  var map = { dashboard: 'dashboard', vessels: 'vessels', vault: 'vault', certificates: 'certificates' };
  document.querySelectorAll('#mobile-bottom-nav .mob-nav-item').forEach(function (it) {
    it.classList.toggle('active', !!page && it.getAttribute('data-p') === map[page]);
  });
}
window.twMobNavMark = twMobNavMark;
(function () {
  var nav = document.getElementById('mobile-bottom-nav');
  if (nav) {
    var ic = {
      dashboard: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
      vessels: '<path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 .6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M19.4 18A11.6 11.6 0 0 0 21 13l-9-4-9 4c0 1.8.6 3.5 1.6 5"/><path d="M12 9V3"/><path d="M8 5h8"/>',
      vault: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
      certificates: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><circle cx="12" cy="14" r="3"/>',
      menu: '<line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>'
    };
    var item = function (p, label, act) { return '<div class="mob-nav-item" data-p="' + p + '" onclick="' + act + '"><svg viewBox="0 0 24 24">' + ic[p] + '</svg><span>' + label + '</span></div>'; };
    nav.innerHTML = item('dashboard', 'Home', "showPage('dashboard')") + item('vessels', 'Vessels', "showPage('vessels')") + item('vault', 'Vault', "showPage('vault')")
      + item('certificates', 'Certs', "showPage('certificates')") + item('menu', 'Menu', 'toggleMobileSidebarMenu()');
    var on = document.querySelector('.page.on'); twMobNavMark(on ? on.id.replace(/^p-/, '') : 'dashboard');
  }
  var st = document.createElement('style'); st.id = 'tw-mobile-v915';
  st.textContent = [
    '@media (max-width:768px){',
    /* top bar */
    '.topbar,#topbar{height:54px!important;min-height:54px!important;padding:0 10px!important;gap:6px!important}',
    '.mob-hamburger,#mob-hamburger{display:none!important}',
    '#dash-edit-btn,#p-dashboard > .btn.admin-only{display:none!important}',
    '#tw-mob-extra{display:flex!important;gap:6px;flex-wrap:wrap;padding:8px 14px 10px;border-bottom:1px solid var(--b1)}',
    '#tw-mob-extra button{flex:1 1 45%;display:flex;align-items:center;gap:6px;justify-content:flex-start;border:1px solid var(--b2);background:var(--bg1,#fff);color:var(--t1);border-radius:10px;padding:9px 10px;font-size:13px;font-weight:600;cursor:pointer}',
    '#tw-ap-btn,#tw-tools,#live-clock,#theme-toggle,.topbar-center,#breadcrumb,.topbar-sep,#tw-tide-mini{display:none!important}',
    '#topbar-actions,.topbar-actions{gap:6px!important;margin-left:auto}',
    '#header-user-widget{padding:0!important;border:none!important;background:none!important;min-width:0!important}',
    '#header-user-widget > :not(#hdr-user-av){display:none!important}',
    '#hdr-user-av{width:32px!important;height:32px!important}',
    '#page-title{font-size:16px!important;font-weight:800!important;max-width:52vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.topbar-left::before{content:"";width:26px;height:26px;border-radius:7px;flex:none;margin-right:8px;background:url(/icons/favicon.svg) center/cover}',
    '.topbar-left{display:flex!important;align-items:center}',
    '#tw-sync-chip{transform:scale(.9)}',
    /* content */
    '.content,.main-content,#content{padding:12px 12px 150px!important}',
    '.page-hdr{display:flex!important;flex-direction:row!important;flex-wrap:wrap!important;align-items:center!important;gap:8px!important;margin-bottom:12px!important}',
    '.page-hdr > .page-hdr-title,.page-hdr > div:first-child{flex:1 0 100%!important}',
    '.page-hdr > .btn{flex:none!important;width:auto!important;margin:0!important}',
    '.page-hdr-title{font-size:19px!important;line-height:1.25!important}',
    '.page-hdr > div:last-child:not(:first-child){display:flex!important;flex-wrap:nowrap!important;overflow-x:auto;gap:8px!important;width:100%;padding-bottom:4px;-webkit-overflow-scrolling:touch;scrollbar-width:none}',
    '.page-hdr > div:last-child::-webkit-scrollbar{display:none}',
    '.page-hdr .btn{flex:none!important;white-space:nowrap!important;font-size:13px!important;padding:8px 12px!important;min-height:38px}',
    '.card,.data-card,.panel{border-radius:14px!important}',
    '.kpi-grid{gap:10px!important}',
    'table{font-size:12.5px}',
    '.table-wrap,.tbl-wrap,.data-card:has(table){overflow-x:auto;-webkit-overflow-scrolling:touch}',
    'input.fi,select.fi,textarea.fi,input,select,textarea{font-size:16px!important}',
    /* dashboard briefing buttons in one sideways row */
    '#p-dashboard .btn-lg, #p-dashboard [class*=brief] .btn{font-size:13px!important;padding:9px 12px!important}',
    /* pop-ups as bottom sheets */
    '.overlay.on{align-items:flex-end!important;padding:0!important}',
    '.overlay .modal{width:100vw!important;max-width:100vw!important;max-height:92dvh!important;border-radius:18px 18px 0 0!important;margin:0!important;overflow-y:auto}',
    '#tw-viewer .modal{height:100dvh!important;max-height:100dvh!important;border-radius:0!important}',
    /* bottom bar */
    '#mobile-bottom-nav{height:calc(62px + env(safe-area-inset-bottom))!important;padding-bottom:env(safe-area-inset-bottom)!important;box-shadow:0 -4px 18px rgba(0,0,0,.08)}',
    '#mobile-bottom-nav .mob-nav-item span{font-size:11px!important}',
    '#mobile-bottom-nav .mob-nav-item.active{color:#1877f2!important}',
    '#mobile-bottom-nav .mob-nav-item.active svg{stroke:#1877f2!important}',
    /* chat and + stacked above the bottom bar */
    '#fab-container{right:14px!important;bottom:calc(74px + env(safe-area-inset-bottom))!important;left:auto!important}',
    '#fab-main{width:50px!important;height:50px!important}',
    '#tw-chat-fab{position:fixed!important;right:16px!important;left:auto!important;bottom:calc(134px + env(safe-area-inset-bottom))!important;width:46px!important;height:46px!important;font-size:20px!important}',
    '#tw-chat-panel{left:0!important;right:0!important;bottom:0!important;top:auto!important;width:100vw!important;height:82dvh!important;max-height:82dvh!important;border-radius:18px 18px 0 0!important}',
    /* uploads panel as a small sheet */
    '#tw-up{left:8px!important;right:8px!important;width:auto!important;bottom:calc(70px + env(safe-area-inset-bottom))!important}',
    '#tw-up .b{max-height:34dvh!important}',
    /* noise that does not fit a phone */
    '#tw-kbd-hint,.tw-kbd-hint,[id*=shortcut-hint]{display:none!important}',
    '}'
  ].join('\n');
  document.head.appendChild(st);
  /* things removed from the phone top bar live at the top of Menu */
  if (typeof toggleMobileSidebarMenu === 'function') {
    var tm = toggleMobileSidebarMenu;
    toggleMobileSidebarMenu = window.toggleMobileSidebarMenu = function () {
      var sb = document.getElementById('sidebar');
      if (sb && !document.getElementById('tw-mob-extra')) {
        var box = document.createElement('div'); box.id = 'tw-mob-extra'; box.style.display = 'none';
        var add = function (label, fn) { var b = document.createElement('button'); b.type = 'button'; b.innerHTML = label; b.onclick = function () { try { toggleMobileSidebarMenu(); } catch (e) {} setTimeout(fn, 120); }; box.appendChild(b); };
        add('✅ Approvals', function () { var a = document.getElementById('tw-ap-btn'); if (a) a.click(); else showPage('approvals'); });
        [].forEach.call(document.querySelectorAll('#tw-tools .tw-tools-menu > button'), function (t) { add(t.innerHTML, function () { t.click(); }); });
        add('🌓 Light / dark', function () { var t = document.getElementById('theme-toggle'); if (t) t.click(); });
        var head = sb.querySelector('.logo-wrap'); if (head && head.nextSibling) sb.insertBefore(box, head.nextSibling); else sb.insertBefore(box, sb.firstChild);
      }
      return tm.apply(this, arguments);
    };
  }
  /* no keyboard-shortcut tips on a phone */
  if (typeof toast === 'function') { var t0 = toast; toast = window.toast = function (m) { if (window.innerWidth <= 768 && /shortcut|Ctrl\+K/i.test(String(m))) return; return t0.apply(this, arguments); }; }
  /* stop iOS / Android rubber-band reloads */
  try { document.documentElement.style.overscrollBehaviorY = 'contain'; document.body.style.overscrollBehaviorY = 'contain'; } catch (e) {}
})();

/* ───────── 3. uploads panel: update rows in place ───────── */
twUpPaint = window.twUpPaint = function () {
  var J = __twUp.jobs, box = document.getElementById('tw-up');
  if (!J.length) { if (box) box.remove(); return; }
  if (!box) {
    box = document.createElement('div'); box.id = 'tw-up';
    box.innerHTML = '<div class="h"><span></span><button class="tg"></button><button class="cl" title="Close">✕</button></div><div class="b"></div>';
    box.querySelector('.tg').onclick = function () { __twUp.min = !__twUp.min; twUpPaint(); };
    box.querySelector('.cl').onclick = function () { __twUp.jobs = []; twUpPaint(); };
    document.body.appendChild(box);
  }
  var run = J.filter(function (j) { return j.state === 'up'; }), done = J.filter(function (j) { return j.state === 'ok'; }).length, err = J.filter(function (j) { return j.state === 'err'; }).length;
  var tot = J.reduce(function (s, j) { return s + (j.size || 1); }, 0), got = J.reduce(function (s, j) { return s + (j.size || 1) * (j.state === 'up' ? j.pct : 100) / 100; }, 0);
  var title = run.length ? 'Uploading ' + run.length + ' item' + (run.length > 1 ? 's' : '') + ' · ' + Math.round(got / tot * 100) + '%' : done + ' upload' + (done !== 1 ? 's' : '') + ' complete' + (err ? ' · ' + err + ' failed' : '');
  box.className = __twUp.min ? 'min' : '';
  box.querySelector('.h span').textContent = title;
  var tg = box.querySelector('.tg'); tg.textContent = __twUp.min ? '▴' : '▾'; tg.title = __twUp.min ? 'Show' : 'Hide';
  box.querySelector('.cl').style.display = run.length ? 'none' : '';
  var list = box.querySelector('.b'), have = {};
  [].forEach.call(list.children, function (r) { have[r.getAttribute('data-id')] = r; });
  var keep = {};
  J.forEach(function (j) {
    keep[j.id] = 1;
    var r = have[j.id];
    if (!r) {
      var t = typeof tvxType === 'function' ? tvxType(j.name, j.type) : ['FILE', '#64748b'];
      r = document.createElement('div'); r.className = 'r'; r.setAttribute('data-id', j.id);
      r.innerHTML = '<div style="width:30px;height:30px;border-radius:7px;background:' + t[1] + ';color:#fff;font-size:9px;font-weight:900;display:flex;align-items:center;justify-content:center;flex:none">' + t[0] + '</div>'
        + '<div class="n"><b title="' + twEsc(j.name) + '">' + twEsc(j.name) + '</b><small>' + twEsc((j.where || 'Vault') + ' · ' + (j.size > 1048576 ? (j.size / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round((j.size || 0) / 1024)) + ' KB')) + '</small><div class="bar"><i></i></div></div><div class="st"></div>';
      list.insertBefore(r, list.firstChild); /* newest on top, existing rows stay where they are */
    }
    var st = r.querySelector('.st'), bar = r.querySelector('.bar');
    var cls = 'st ' + (j.state === 'ok' ? 'ok' : j.state === 'err' ? 'err' : ''), txt = j.state === 'ok' ? '✓' : j.state === 'err' ? '⚠' : j.pct + '%';
    if (st.className !== cls) st.className = cls; if (st.textContent !== txt) st.textContent = txt;
    if (bar) { bar.style.display = j.state === 'up' ? '' : 'none'; bar.firstChild.style.width = j.pct + '%'; }
  });
  Object.keys(have).forEach(function (id) { if (!keep[id]) have[id].remove(); });
};

/* ───────── 4. faster document viewing ───────── */
var TW_DOC_CACHE = 'tw-docs-v1', __twDocMem = {}, __twDocBusy = {};
function twDocKey(src) { return String(src || '').split('#')[0]; }
function twDocCacheable(u) { return /^https:\/\/firebasestorage\.googleapis\.com\//.test(u); }
/* get a document as a Blob: memory → device cache → network (with progress); one download per file at a time */
function twDocBlob(src, onProg) {
  var u = twDocKey(src);
  if (__twDocMem[u]) return Promise.resolve(__twDocMem[u]);
  if (__twDocBusy[u]) { if (onProg) __twDocBusy[u].listeners.push(onProg); return __twDocBusy[u].p; }
  var job = { listeners: onProg ? [onProg] : [] };
  var tell = function (a, b) { job.listeners.forEach(function (f) { try { f(a, b); } catch (e) {} }); };
  var fromCache = (window.caches && twDocCacheable(u)) ? caches.open(TW_DOC_CACHE).then(function (c) { return c.match(u); }).catch(function () { return null; }) : Promise.resolve(null);
  job.p = fromCache.then(function (hit) {
    if (hit) return hit.blob();
    return fetch(u).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      var total = +r.headers.get('content-length') || 0, type = r.headers.get('content-type') || '';
      if (!r.body || !r.body.getReader) return r.blob();
      var rd = r.body.getReader(), parts = [], got = 0;
      return (function pump() {
        return rd.read().then(function (x) {
          if (x.done) return new Blob(parts, { type: type });
          parts.push(x.value); got += x.value.length; tell(got, total); return pump();
        });
      })();
    }).then(function (b) {
      if (window.caches && twDocCacheable(u)) caches.open(TW_DOC_CACHE).then(function (c) { return c.put(u, new Response(b, { headers: { 'content-type': b.type || 'application/octet-stream' } })); }).catch(function () {});
      return b;
    });
  }).then(function (b) {
    __twDocMem[u] = b; delete __twDocBusy[u];
    var keys = Object.keys(__twDocMem); if (keys.length > 12) delete __twDocMem[keys[0]]; /* keep memory small */
    return b;
  }, function (e) { delete __twDocBusy[u]; throw e; });
  __twDocBusy[u] = job;
  return job.p;
}
window.twDocBlob = twDocBlob;
twToBlobUrl = window.twToBlobUrl = function (src, onProg) {
  if (/^blob:/.test(src)) return Promise.resolve(src);
  if (/^data:/.test(src)) return fetch(src).then(function (r) { return r.blob(); }).then(function (b) { return URL.createObjectURL(b); });
  return twDocBlob(src, onProg).then(function (b) { return URL.createObjectURL(b); });
};
(function () {
  var o = twViewFile;
  twViewFile = window.twViewFile = function (src, name) {
    var u = twDocKey(src), cached = !!__twDocMem[u];
    /* start (or join) the download before the viewer asks, so progress can be shown */
    var mb = function (n) { return (n / 1048576).toFixed(1) + ' MB'; };
    if (!cached && /^https?:/.test(u)) twDocBlob(src, function (got, total) {
      var b = document.getElementById('tw-vw-body'); if (!b || b.querySelector('iframe,img')) return;
      var pct = total ? Math.round(got / total * 100) : 0;
      b.innerHTML = '<div style="width:min(320px,80%);text-align:center"><div style="font-weight:700;margin-bottom:10px">Opening document…</div>'
        + '<div style="height:6px;background:#374151;border-radius:4px;overflow:hidden"><div style="height:100%;width:' + (total ? pct : 30) + '%;background:#38bdf8;transition:width .2s"></div></div>'
        + '<div style="font-size:12px;margin-top:8px;color:#94a3b8">' + (total ? mb(got) + ' of ' + mb(total) + ' · ' + pct + '%' : mb(got)) + '</div>'
        + '<div style="font-size:11px;margin-top:6px;color:#64748b">Next time it opens instantly from this device.</div></div>';
    }).catch(function () {});
    return o.apply(this, arguments);
  };
})();
/* pointing at a document (computer) or touching it (phone) starts the download early */
(function () {
  var pre = function (e) {
    var el = e.target.closest && e.target.closest('[onclick*="tvxOpen("],[onclick*="twViewFile("]'); if (!el) return;
    var m = String(el.getAttribute('onclick')).match(/tvxOpen\('([^']+)','([^']+)',(\d+)\)/);
    try {
      if (m) { var s = twVaultSources(m[1], m[2])[+m[3]]; if (s && /^https:/.test(String(s.data))) twDocBlob(s.data).catch(function () {}); }
    } catch (x) {}
  };
  document.addEventListener('mouseover', function (e) { clearTimeout(window.__twPreT); window.__twPreT = setTimeout(function () { pre(e); }, 180); }, true);
  document.addEventListener('touchstart', pre, { passive: true, capture: true });
})();
/* tidy the device copy now and then (keep the newest 300 documents) */
setTimeout(function () {
  if (!window.caches) return;
  caches.open(TW_DOC_CACHE).then(function (c) { return c.keys().then(function (k) { k.slice(0, Math.max(0, k.length - 300)).forEach(function (r) { c.delete(r); }); }); }).catch(function () {});
}, 30000);
