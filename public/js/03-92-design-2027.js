/* ═══════════════════════════════════════════════════════════════════════
   9.73 — ✨ "2027" design (default; Customise › Look › Style › Classic to go back)
   Floating glass sidebar and top bar, soft aurora background, layered
   cards with depth, gradient numbers, pill navigation with a glowing
   active item, refined tables / inputs / buttons / chips, glass pop-ups,
   staggered page entrance, slim alert strip, glowing action button.
   Pure styling on top of the existing screens — nothing about the data
   or the screens' behaviour changes.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var X = 'body.tw-x27 ';
  var css = [
    /* tokens */
    X + '{--x-bg:#f4f6fb;--x-glass:rgba(255,255,255,.72);--x-glass-2:rgba(255,255,255,.86);--x-line:rgba(15,23,42,.07);--x-line-2:rgba(15,23,42,.11);--x-sh-1:0 1px 2px rgba(16,24,40,.04),0 1px 1px rgba(16,24,40,.02);--x-sh-2:0 1px 2px rgba(16,24,40,.05),0 10px 30px -14px rgba(16,24,40,.18);--x-sh-3:0 2px 6px rgba(16,24,40,.06),0 24px 48px -20px rgba(16,24,40,.28);--x-ring:0 0 0 4px var(--accent-dim);--x-grad:linear-gradient(135deg,var(--accent) 0%,color-mix(in oklab,var(--accent) 55%,#8b5cf6) 100%);--x-r:18px;letter-spacing:-.006em;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;background:var(--x-bg)}',
    'body.tw-x27[data-theme="dark"],[data-theme="dark"] body.tw-x27{--x-bg:#070b14;--x-glass:rgba(17,24,39,.62);--x-glass-2:rgba(17,24,39,.82);--x-line:rgba(148,163,184,.10);--x-line-2:rgba(148,163,184,.16);--x-sh-2:0 1px 2px rgba(0,0,0,.3),0 12px 32px -16px rgba(0,0,0,.6);--x-sh-3:0 2px 8px rgba(0,0,0,.35),0 28px 56px -22px rgba(0,0,0,.75)}',
    /* aurora background */
    X + '#content{background:radial-gradient(900px 520px at 8% -8%,color-mix(in oklab,var(--accent) 16%,transparent),transparent 62%),radial-gradient(760px 480px at 100% 0%,rgba(139,92,246,.10),transparent 60%),radial-gradient(900px 600px at 60% 110%,rgba(20,184,166,.08),transparent 60%),var(--x-bg)!important}',
    X + '.page{background:transparent!important;padding:22px 26px 90px!important}',
    /* sidebar: floating glass */
    '@media(min-width:769px){' + X + '#app{background:var(--x-bg)}' + X + '#sidebar{margin:10px 0 10px 10px!important;height:calc(100vh - 20px)!important;width:248px!important;border-radius:22px!important;border:1px solid var(--x-line)!important;background:var(--x-glass)!important;backdrop-filter:saturate(1.6) blur(18px);-webkit-backdrop-filter:saturate(1.6) blur(18px);box-shadow:var(--x-sh-2)!important}}',
    X + '#sidebar .logo-wrap{background:transparent!important;border-bottom:1px solid var(--x-line)!important;padding:16px 16px 14px}',
    X + '.logo-mark{width:34px!important;height:34px!important;border-radius:11px!important;background:var(--x-grad)!important;box-shadow:0 6px 18px -4px color-mix(in oklab,var(--accent) 60%,transparent)!important}',
    X + '.logo-name{font-size:15.5px!important;font-weight:800!important;letter-spacing:-.03em!important}',
    X + 'nav{padding:8px 10px!important}',
    X + '.nav-section{font-size:10px!important;font-weight:700!important;letter-spacing:.12em!important;color:var(--t3)!important;opacity:.8;padding:16px 12px 6px!important}',
    X + '.nav-item{border-radius:12px!important;padding:8px 10px!important;gap:11px!important;font-size:13.2px!important;font-weight:550!important;color:var(--t2)!important;border:1px solid transparent!important;margin-bottom:1px!important;transition:background .18s,color .18s,transform .18s,box-shadow .18s!important}',
    X + '.nav-item:hover{background:color-mix(in oklab,var(--accent) 7%,transparent)!important;color:var(--t1)!important;transform:translateX(2px)}',
    X + '.nav-item.on{background:var(--x-grad)!important;color:#fff!important;border:1px solid transparent!important;padding-left:10px!important;font-weight:650!important;box-shadow:0 8px 20px -8px color-mix(in oklab,var(--accent) 70%,transparent),inset 0 1px 0 rgba(255,255,255,.22)!important}',
    X + '.nav-item.on span,' + X + '.nav-item.on svg{color:#fff!important}',
    X + '.nav-item.on .nav-badge{background:rgba(255,255,255,.22)!important;color:#fff!important}',
    X + '.nav-item svg{width:17px!important;height:17px!important;opacity:.85}',
    X + '.nav-badge{border-radius:999px!important;font-size:10px!important;padding:1px 7px!important;font-family:var(--ff)!important;font-weight:700!important}',
    X + '.sidebar-footer{border-top:1px solid var(--x-line)!important}',
    X + '.user-row{background:color-mix(in oklab,var(--accent) 5%,transparent)!important;border:1px solid var(--x-line)!important;border-radius:14px!important}',
    X + '#sidebar-search-input{border-radius:12px!important;background:color-mix(in oklab,var(--t1) 4%,transparent)!important;border:1px solid var(--x-line)!important}',
    /* top bar: floating glass */
    X + '#topbar{margin:10px 12px 0!important;border-radius:18px!important;border:1px solid var(--x-line)!important;background:var(--x-glass-2)!important;backdrop-filter:saturate(1.6) blur(16px);-webkit-backdrop-filter:saturate(1.6) blur(16px);box-shadow:var(--x-sh-1)!important;height:58px!important;top:10px!important}',
    X + '#page-title{font-size:17px!important;font-weight:800!important;letter-spacing:-.025em!important}',
    X + '#topbar .btn,' + X + '#topbar button,' + X + '.tw-tb-btn{border-radius:12px!important}',
    /* alert ticker: slim rounded strip */
    X + '#fleet-live-ticker-bar{margin:10px 12px 0!important;width:auto!important;border-radius:14px!important;height:40px!important;border:1px solid rgba(148,163,184,.18)!important;background:linear-gradient(90deg,#0b1220,#111a2e)!important;box-shadow:var(--x-sh-1)!important}',
    /* page headers */
    X + '.page-hdr-title,' + X + '.page h2:first-child{font-size:24px!important;font-weight:800!important;letter-spacing:-.035em!important}',
    X + '.page-hdr-title{white-space:nowrap;flex-shrink:0}',
    '@media(max-width:768px){' + X + '.page-hdr-title{font-size:20px!important;white-space:normal}}',
    /* cards */
    X + '.data-card,' + X + '.kpi,' + X + '#dash-fleet-deck>div>div,' + X + '#dash-action-center,' + X + '#p-dashboard>div:not(.kpi-grid):not([id^=tw-]):not(#d-alerts)>div.data-card{border-radius:var(--x-r)!important;border:1px solid var(--x-line)!important;background:var(--x-glass-2)!important;box-shadow:var(--x-sh-2)!important;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}',
    '@media(hover:hover){' + X + '.data-card:hover,' + X + '.kpi:hover{box-shadow:var(--x-sh-3)!important;transform:translateY(-2px)}}',
    X + '.data-card-hdr{border-bottom:1px solid var(--x-line)!important;padding:15px 18px!important}',
    X + '.data-card-title{font-weight:750!important;letter-spacing:-.015em!important}',
    /* KPI tiles */
    X + '.kpi-grid{gap:14px!important}',
    X + '.kpi{padding:20px 22px!important;overflow:hidden}',
    X + '.kpi::before{content:"";position:absolute;left:18px;right:18px;top:0;height:3px;border-radius:0 0 4px 4px;background:var(--x-grad);opacity:.85;pointer-events:none}',
    X + '.kpi{background:linear-gradient(180deg,color-mix(in oklab,var(--accent) 5%,var(--x-glass-2)),var(--x-glass-2))!important}',
    /* dashboard greeting */
    X + '#x27-hero{display:flex;align-items:flex-end;justify-content:space-between;gap:14px;flex-wrap:wrap;margin:2px 0 16px}',
    X + '#x27-hero .h1{font-size:30px;font-weight:800;letter-spacing:-.045em;line-height:1.1;color:var(--t1)}',
    X + '#x27-hero .h1 b{background:var(--x-grad);-webkit-background-clip:text;background-clip:text;color:transparent}',
    X + '#x27-hero .sub{font-size:13px;color:var(--t3);margin-top:5px}',
    X + '#x27-hero .pill{display:flex;align-items:center;gap:10px;min-width:280px;padding:10px 14px;border-radius:14px;border:1px solid var(--x-line-2);background:var(--x-glass-2);box-shadow:var(--x-sh-1);color:var(--t3);font-size:13.5px;cursor:text;transition:box-shadow .2s,border-color .2s}',
    X + '#x27-hero .pill:hover{border-color:color-mix(in oklab,var(--accent) 40%,transparent);box-shadow:var(--x-ring)}',
    X + '#x27-hero .pill kbd{margin-left:auto;font:700 11px var(--fm);border:1px solid var(--x-line-2);border-radius:6px;padding:1px 6px;color:var(--t3)}',
    'body:not(.tw-x27) #x27-hero{display:none}',
    '@media(max-width:768px){' + X + '#x27-hero .pill kbd{display:none}' + X + '#x27-hero .h1{font-size:23px}' + X + '#x27-hero .pill{min-width:0;width:100%}}',
    X + '.kpi::after{height:0!important}',
    X + '.kpi-val{font-family:var(--ff)!important;font-size:36px!important;font-weight:800!important;letter-spacing:-.04em!important;font-variant-numeric:tabular-nums;background:var(--x-grad);-webkit-background-clip:text;background-clip:text;color:transparent!important;line-height:1.1}',
    X + '.kpi-lbl{font-size:10.5px!important;letter-spacing:.1em!important;font-weight:700!important;color:var(--t3)!important}',
    /* tables */
    X + 'table th{font-size:10.5px!important;letter-spacing:.08em!important;font-weight:700!important;color:var(--t3)!important;background:transparent!important;border-bottom:1px solid var(--x-line-2)!important}',
    X + 'table td{border-color:var(--x-line)!important}',
    X + 'td{font-variant-numeric:tabular-nums}',
    /* buttons */
    X + '.btn{border-radius:11px!important;font-weight:650!important;letter-spacing:-.005em}',
    X + '.btn-primary{background:var(--x-grad)!important;color:#fff!important;border:0!important;box-shadow:0 6px 16px -6px color-mix(in oklab,var(--accent) 65%,transparent),inset 0 1px 0 rgba(255,255,255,.25)!important}',
    X + '.btn-primary:hover{filter:brightness(1.06) saturate(1.05);box-shadow:0 10px 24px -8px color-mix(in oklab,var(--accent) 75%,transparent),inset 0 1px 0 rgba(255,255,255,.25)!important}',
    X + '.btn-outline{background:var(--x-glass-2)!important;border:1px solid var(--x-line-2)!important;color:var(--t1)!important}',
    X + '.btn-outline:hover{border-color:color-mix(in oklab,var(--accent) 45%,transparent)!important;color:var(--accent)!important}',
    X + '.btn-ghost:hover{background:color-mix(in oklab,var(--accent) 8%,transparent)!important}',
    /* inputs */
    X + '.fi,' + X + 'input.fi,' + X + 'select.fi,' + X + 'textarea.fi{border-radius:12px!important;border:1px solid var(--x-line-2)!important;background:color-mix(in oklab,var(--s1) 80%,transparent)!important;transition:border-color .15s,box-shadow .15s,background .15s!important}',
    X + '.fi:hover{border-color:color-mix(in oklab,var(--accent) 30%,var(--b2))!important}',
    X + '.fl{font-weight:650!important;letter-spacing:.01em;color:var(--t2)!important}',
    /* chips */
    X + '.chip{border-radius:999px!important;font-weight:650!important;letter-spacing:.01em;border:1px solid transparent}',
    /* pop-ups */
    X + '.overlay,' + X + '#tw-cz,' + X + '#tw-jump{backdrop-filter:blur(6px) saturate(1.2)!important;-webkit-backdrop-filter:blur(6px) saturate(1.2)!important}',
    X + '.modal{border-radius:22px!important;border:1px solid var(--x-line)!important;box-shadow:var(--x-sh-3)!important}',
    X + '.modal-title{font-weight:800!important;letter-spacing:-.025em!important}',
    /* staggered entrance */
    X + '.page.on>*{animation:x27in .42s cubic-bezier(.2,.8,.2,1) backwards}',
    X + '.page.on>*:nth-child(2){animation-delay:.04s}' + X + '.page.on>*:nth-child(3){animation-delay:.08s}' + X + '.page.on>*:nth-child(4){animation-delay:.12s}' + X + '.page.on>*:nth-child(5){animation-delay:.16s}' + X + '.page.on>*:nth-child(n+6){animation-delay:.2s}',
    X + '.kpi-grid>*{animation:x27in .5s cubic-bezier(.2,.8,.2,1) backwards}' + X + '.kpi-grid>*:nth-child(2){animation-delay:.05s}' + X + '.kpi-grid>*:nth-child(3){animation-delay:.1s}' + X + '.kpi-grid>*:nth-child(4){animation-delay:.15s}',
    '@keyframes x27in{from{opacity:.35;transform:translateY(8px)}to{opacity:1;transform:none}}',
    '@media (prefers-reduced-motion:reduce){' + X + '.page.on>*,' + X + '.kpi-grid>*{animation:none}}',
    /* floating action + chat buttons */
    X + '#fab-container [class*=fab-main],' + X + '#fab-main,' + X + '#fab-btn{background:var(--x-grad)!important;box-shadow:0 14px 30px -10px color-mix(in oklab,var(--accent) 80%,transparent),inset 0 1px 0 rgba(255,255,255,.3)!important}',
    /* phone bottom bar: floating pill */
    '@media(max-width:768px){' + X + '#mobile-bottom-nav{left:10px!important;right:10px!important;bottom:10px!important;border-radius:22px!important;border:1px solid var(--x-line)!important;background:var(--x-glass-2)!important;backdrop-filter:saturate(1.6) blur(18px);-webkit-backdrop-filter:saturate(1.6) blur(18px);box-shadow:var(--x-sh-3)!important}' + X + '#topbar{margin:8px 8px 0!important;border-radius:16px!important}' + X + '.page{padding:16px 12px 110px!important}' + X + '#fleet-live-ticker-bar{margin:8px 8px 0!important}}',
    /* scrollbars inside glass */
    X + 'nav::-webkit-scrollbar{width:6px}'
  ].join('\n');
  var st = document.createElement('style'); st.id = 'tw-x27-css'; st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  function want() {
    var p = null; try { p = JSON.parse(localStorage.getItem('tw_ui_' + String((window.CU && CU.username) || '_').toUpperCase())) || JSON.parse(localStorage.getItem('tw_ui_last')) || {}; } catch (e) { p = {}; }
    var d = (window.DB && DB.masterConfig && DB.masterConfig.uiDefault) || {};
    var s = p.style || d.style || 'x27';
    return s !== 'classic';
  }
  function apply() { if (document.body) document.body.classList.toggle('tw-x27', want()); }
  if (document.body) apply(); else document.addEventListener('DOMContentLoaded', apply);
  setInterval(apply, 1500);
  window.twX27Apply = apply;
  /* greeting on the Dashboard */
  setInterval(function () {
    var d = document.getElementById('p-dashboard'); if (!d || !d.classList.contains('on') || !window.CU || !document.body.classList.contains('tw-x27')) return;
    var h = document.getElementById('x27-hero'), hr = new Date().getHours(), g = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
    var nm = String(CU.name || CU.username || '').split(/\s+/)[0]; nm = nm.charAt(0).toUpperCase() + nm.slice(1).toLowerCase();
    var nv = (DB.vessels || []).filter(Boolean).length, nc = (DB.crew || []).filter(Boolean).length, np = (DB.requests || []).filter(function (r) { return r && /pending/i.test(r.status || ''); }).length;
    var sub = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ' · ' + nv + ' vessel' + (nv === 1 ? '' : 's') + ' · ' + nc + ' crew' + (np ? ' · ' + np + ' request' + (np === 1 ? '' : 's') + ' pending' : '');
    var html = '<div><div class="h1">' + g + ', <b>' + nm.replace(/[<>&]/g, '') + '</b></div><div class="sub">' + sub + '</div></div><div class="pill" onclick="twJump&&twJump()">⚡ <span>Jump to a vessel, crew, page…</span><kbd>' + (/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K') + '</kbd></div>';
    if (!h) { h = document.createElement('div'); h.id = 'x27-hero'; var first = [].filter.call(d.children, function (c) { return !/tw-cp-strip|tw-crx-strip/.test(c.id); })[0]; d.insertBefore(h, first || d.firstChild); }
    if (h.dataset.sig !== html) { h.dataset.sig = html; h.innerHTML = html; }
    var top = [].filter.call(d.children, function (c) { return !/tw-cp-strip|tw-crx-strip/.test(c.id); })[0]; if (top && top !== h) d.insertBefore(h, top);
  }, 1200);
})();
