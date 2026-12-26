/* ═══════════════════════════════════════════════════════════════════════
   9.74 — ✨ forms (every entry pop-up: Log Voyage, HSD trip, crew, requests…)
   • Header stays on top while you scroll: icon, title, and a live
     "2 of 4 required filled" bar.
   • Save / Cancel stay at the bottom; Ctrl+Enter (⌘+Enter) saves.
   • Clean section headings, soft section cards, bigger fields with a
     glow when you type, label turns blue on the field you're in, ✓ on
     filled required fields, file pickers as drop areas.
   • Small, quick animations (fields slide in, ✓ pops). They follow the
     "Animations: Off" switch in Customise and the phone's reduce-motion.
   Only the look and helpers change — the forms save exactly as before.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var X = 'body.tw-x27 ';
  var css = [
    /* pop-up shell */
    '@media(min-width:769px){' + X + '.overlay{padding-top:24px!important;padding-bottom:24px!important}}',
    '@media(max-width:768px){' + X + '.overlay .modal>.x-mhd{top:-60px!important}' + X + '.overlay .modal>.modal-footer{bottom:0!important;padding-bottom:calc(14px + env(safe-area-inset-bottom))!important}' + X + '.overlay .modal{border-radius:24px 24px 0 0!important}}',
    X + '.overlay .modal{padding:0 24px 0!important;border-radius:24px!important;background:var(--s1,#fff)!important}',
    X + '.overlay .modal>.x-mhd{position:sticky;top:-24px;z-index:5;margin:0 -24px 14px;padding:20px 24px 14px;background:var(--s1,#fff);border-bottom:1px solid var(--x-line,#eee);border-radius:24px 24px 0 0}',
    X + '.x-mhd .x-row{display:flex;align-items:center;gap:12px;padding-right:40px}',
    X + '.x-mhd .x-ic{width:42px;height:42px;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:21px;flex-shrink:0;background:var(--x-grad);box-shadow:0 8px 18px -8px color-mix(in oklab,var(--accent) 70%,transparent)}',
    X + '.x-mhd .modal-title{font-size:20px!important;font-weight:800!important;letter-spacing:-.03em!important;margin:0!important}',
    X + '.x-mhd .modal-sub{margin:2px 0 0!important;font-size:12.5px!important;color:var(--t3)!important}',
    X + '.x-mhd .modal-close{top:20px!important;right:20px!important;width:32px!important;height:32px!important;background:color-mix(in oklab,var(--t1) 6%,transparent)!important;transition:transform .2s,background .2s!important}',
    X + '.x-mhd .modal-close:hover{transform:rotate(90deg);background:color-mix(in oklab,var(--err) 14%,transparent)!important;color:var(--err)!important}',
    X + '.x-prog{display:flex;align-items:center;gap:10px;margin-top:12px;font-size:11.5px;font-weight:650;color:var(--t3)}',
    X + '.x-prog .x-bar{flex:1;height:6px;border-radius:9px;background:color-mix(in oklab,var(--t1) 7%,transparent);overflow:hidden}',
    X + '.x-prog .x-bar i{display:block;height:100%;width:0;border-radius:9px;background:var(--x-grad);transition:width .35s cubic-bezier(.2,.8,.2,1)}',
    X + '.x-prog.done{color:var(--ok)}' + X + '.x-prog.done .x-bar i{background:linear-gradient(90deg,#16a34a,#22c55e)}',
    /* header-box variant + forms that scroll inside themselves */
    X + '.overlay .modal>.x-mhd2{display:flex!important;align-items:center;gap:12px;flex-wrap:wrap;border-bottom:1px solid var(--x-line,#eee)!important}',
    X + '.x-mhd2>div:nth-child(2){flex:1;min-width:0}' + X + '.x-mhd2 .x-prog{flex-basis:100%}' + X + '.x-mhd2 .modal-close{position:static!important}',
    X + '.x-mhd2 #edit-sub,' + X + '.x-mhd2 .modal-title+div{font-size:12.5px!important;color:var(--t3)!important;margin-top:2px}',
    X + '.overlay .modal.x-self>.x-mhd{top:0!important}' + X + '.overlay .modal.x-self>.modal-footer{bottom:0!important}',
    X + '#edit-body{padding:4px 0 0!important}',
    /* 9.82: buttons never fall off the edge — the bar wraps to a second line instead */
    X + '.overlay .modal>.modal-footer{flex-wrap:wrap!important;row-gap:8px!important}' + X + '.overlay .modal>.modal-footer>*{max-width:100%}',
    X + '.modal-footer.x-ft2{justify-content:flex-start!important;gap:8px!important}' + X + '.modal-footer.x-ft2 .tw-scan-btn{margin-right:0!important}',
    '@media(max-width:600px){' + X + '.modal-footer.x-ft2{flex-wrap:wrap!important}' + X + '.modal-footer.x-ft2 #edit-delete-btn{font-size:0!important;padding:10px 12px!important}' + X + '.modal-footer.x-ft2 #edit-delete-btn svg{width:16px!important;height:16px!important}' + X + '.modal-footer .tw-scan-btn .t{display:none}' + X + '.modal-footer .tw-scan-btn{padding:10px 12px!important}' + X + '.x-mhd .modal-sub,' + X + '.x-mhd2 #edit-sub{display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}}',
    X + '.modal .x-card{border:1px solid var(--x-line-2,#e5e7eb);border-radius:18px;padding:14px 16px 2px;margin:0 0 14px;background:linear-gradient(180deg,color-mix(in oklab,var(--accent) 3%,var(--s1)),var(--s1))}',
    X + '.modal .x-card>.x-sec:first-child{margin:0 0 12px!important}',
    /* footer */
    X + '.overlay .modal>.modal-footer{position:sticky;bottom:-24px;z-index:5;margin:18px -24px 0!important;padding:14px 24px 18px!important;border-top:1px solid var(--x-line,#e5e7eb)!important;background:var(--s1,#fff);box-shadow:0 -10px 20px -14px rgba(16,24,40,.18);border-radius:0 0 24px 24px;align-items:center}',
    X + '.modal-footer .x-hint{margin-right:auto;font-size:11px;color:var(--t3)}' + X + '.modal-footer .x-hint kbd{font:700 10.5px var(--fm);border:1px solid var(--x-line-2,#ddd);border-bottom-width:2px;border-radius:5px;padding:0 5px}',
    X + '.modal-footer .btn{padding:10px 18px!important;font-size:13.5px!important}',
    '@media(max-width:600px){' + X + '.modal-footer .x-hint{display:none}}',
    /* labels + fields */
    X + '.modal .fg{margin-bottom:12px!important}',
    X + '.modal .fr2,' + X + '.modal .fr3{gap:12px!important}',
    X + '.modal .fl{font-size:12px!important;font-weight:650!important;color:var(--t2)!important;margin-bottom:6px!important;transition:color .15s;display:flex!important;align-items:center;gap:4px}',
    X + '.modal .fg:focus-within>.fl{color:var(--accent)!important}',
    /* 9.81: labels with a "Not on this vessel" tick: tick on its own line, label keeps its width */
    X + '.modal .fl{flex-wrap:wrap}' + X + '.modal .fl .tw-na{flex-basis:100%;margin:4px 0 0!important;font-size:11.5px!important}',
    X + '.modal .form-label{display:block;font-size:12.5px;font-weight:700;color:var(--x-ink2,#475467);margin:0 0 6px}' + X + '.modal .form-input{width:100%;box-sizing:border-box;min-height:44px;padding:10px 14px;border:1.5px solid var(--x-line,#e5e7eb);border-radius:14px;background:var(--s1,#fff);font-size:14.5px;font-family:inherit;color:inherit;transition:border-color .15s,box-shadow .15s}' + X + '.modal .form-input:focus{outline:none;border-color:var(--accent,#2563eb);box-shadow:0 0 0 4px rgba(37,99,235,.12)}' + X + '.modal textarea.form-input{min-height:64px}',
    X + '.modal .fg{min-width:0}' + X + '.modal .fi{min-width:0;text-overflow:ellipsis}',
    /* 9.82: grid cells may shrink; a long dropdown no longer squashes the next column to nothing */
    '.modal [style*="grid-template-columns"]>*,.modal .fr2>*,.modal .fr3>*,.modal .fr4>*{min-width:0}',
    '.modal td:has(>input,>select,>button),.modal th{padding:3px 4px!important}.modal td>input.fi,.modal td>select.fi{min-height:40px;padding-left:10px;padding-right:8px}',
    '.modal [style*="grid-template-columns"]>*>select,.modal [style*="grid-template-columns"]>*>input{max-width:100%;width:100%}',
    /* rows of 3-4 fields flow to fit; Make / Model / Sr No groups get a full row each */
    X + '.modal .fr4,' + X + '.modal .fr4[style]{grid-template-columns:repeat(auto-fit,minmax(170px,1fr))!important}',
    X + '.modal .fr3:not(.fg>.fr3){grid-template-columns:repeat(auto-fit,minmax(190px,1fr))!important}',
    X + '.modal .fr2:has(>.fg>.fr3){grid-template-columns:1fr!important}',
    X + '.modal .fg>.fr3{grid-template-columns:1.2fr 1fr 1fr!important;gap:8px!important}',
    '@media(max-width:600px){' + X + '.modal .fg>.fr3{grid-template-columns:1fr 1fr!important}' + X + '.modal .fg>.fr3>:first-child{grid-column:1/-1}}',
    X + '.modal .req{color:var(--err);font-weight:800}',
    X + '.modal .fg.x-ok>.fl::after{content:"✓";margin-left:auto;width:16px;height:16px;border-radius:50%;background:#dcfce7;color:#15803d;font-size:10px;font-weight:900;display:inline-flex;align-items:center;justify-content:center;animation:xpop .28s cubic-bezier(.2,1.6,.4,1)}',
    '@keyframes xpop{from{transform:scale(0)}to{transform:scale(1)}}',
    X + '.modal .fi{min-height:44px;padding:11px 14px!important;font-size:14px!important;border-radius:13px!important;background:var(--s1)!important;border:1.5px solid var(--x-line-2,#dadde1)!important;box-shadow:0 1px 2px rgba(16,24,40,.04)}',
    X + '.modal textarea.fi{min-height:80px;line-height:1.45;resize:vertical}',
    X + '.modal .fi:hover{border-color:color-mix(in oklab,var(--accent) 35%,var(--b2))!important}',
    X + '.modal .fi:focus{border-color:var(--accent)!important;box-shadow:0 0 0 4px var(--accent-dim),0 1px 2px rgba(16,24,40,.04)!important;background:var(--s1)!important}',
    X + '.modal .fi[readonly]{background:color-mix(in oklab,var(--accent) 5%,var(--s1))!important;border-style:dashed!important}',
    X + '.modal input[type=number].fi::-webkit-inner-spin-button,' + X + '.modal input[type=number].fi::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}' + X + '.modal input[type=number].fi{-moz-appearance:textfield}',
    X + '.modal input[type=date].fi::-webkit-calendar-picker-indicator,' + X + '.modal input[type=datetime-local].fi::-webkit-calendar-picker-indicator,' + X + '.modal input[type=time].fi::-webkit-calendar-picker-indicator{cursor:pointer;opacity:.55;transition:opacity .15s}',
    X + '.modal select.fi{appearance:none;-webkit-appearance:none;padding-right:38px!important;background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2712%27 height=%2712%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%2364748b%27 stroke-width=%272.5%27%3E%3Cpolyline points=%276 9 12 15 18 9%27/%3E%3C/svg%3E")!important;background-repeat:no-repeat!important;background-position:right 14px center!important}',
    /* file pickers */
    X + '.modal input[type=file].fi,' + X + '.modal .fi-file{min-height:58px;padding:10px 12px!important;border:1.5px dashed color-mix(in oklab,var(--accent) 35%,var(--b2))!important;background:color-mix(in oklab,var(--accent) 4%,var(--s1))!important;color:var(--t3)!important;cursor:pointer}',
    X + '.modal input[type=file].fi:hover{background:color-mix(in oklab,var(--accent) 8%,var(--s1))!important}',
    X + '.modal input[type=file]::file-selector-button{border:0;border-radius:10px;padding:8px 14px;margin-right:12px;background:var(--x-grad);color:#fff;font-weight:700;font-family:var(--ff);cursor:pointer;box-shadow:0 4px 12px -4px color-mix(in oklab,var(--accent) 60%,transparent)}',
    X + '.modal .drop-zone{border-radius:16px!important;border:1.5px dashed color-mix(in oklab,var(--accent) 35%,var(--b2))!important;background:color-mix(in oklab,var(--accent) 4%,transparent)}',
    /* sections */
    X + '.modal .x-sec{display:flex!important;align-items:center;gap:10px;border-left:0!important;padding:0!important;margin:18px 0 10px!important;font-size:11px!important;letter-spacing:.12em!important;text-transform:uppercase;font-weight:800!important}',
    X + '.modal .x-sec::after{content:"";flex:1;height:1px;background:linear-gradient(90deg,currentColor,transparent);opacity:.25}',
    X + '.modal .x-sec::before{content:"";width:8px;height:8px;border-radius:3px;background:currentColor;box-shadow:0 0 0 4px color-mix(in oklab,currentColor 15%,transparent)}',
    X + '.modal .form-group{border-radius:18px!important;padding:14px 16px 4px!important;margin-bottom:12px!important}',
    X + '.modal .fg-blue{background:color-mix(in oklab,var(--accent) 5%,transparent)!important;border:1px solid color-mix(in oklab,var(--accent) 16%,transparent)!important}',
    X + '.modal .fg-gold{background:rgba(245,158,11,.06)!important;border:1px solid rgba(245,158,11,.2)!important}',
    X + '.modal .fg-title{font-size:11px!important;font-weight:800!important;letter-spacing:.1em!important;margin-bottom:12px!important}',
    X + '.modal hr{border:0;height:1px;background:linear-gradient(90deg,transparent,var(--x-line-2,#ddd),transparent);margin:18px 0}',
    X + '.modal input[type=checkbox],' + X + '.modal input[type=radio]{accent-color:var(--accent);width:16px;height:16px}',
    /* entrance */
    X + '.overlay.on .modal .x-in{animation:xin .38s cubic-bezier(.2,.8,.2,1) backwards}',
    '@keyframes xin{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}',
    '@media (prefers-reduced-motion:reduce){' + X + '.overlay.on .modal .x-in,' + X + '.modal .fg.x-ok>.fl::after{animation:none}}',
    'body.tw-nomotion .x-in{animation:none!important}'
  ].join('\n');
  var st = document.createElement('style'); st.id = 'tw-x27-forms'; st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  var ICONS = [[/voyage|sailing/i, '⚓'], [/hsd|fuel|bunker|diesel/i, '⛽'], [/crew|staff|employee|hire/i, '👤'], [/request|material|requirement|purchase|po\b/i, '📦'], [/vessel|tug|ship/i, '🚢'], [/cert|licen|survey|document|ndc|clearance/i, '📄'], [/maint|repair|work ?order|breakdown|engine|spare|part/i, '🛠'], [/vehicle|car/i, '🚗'], [/pay|salary|expense|invoice|advice|voucher|cash/i, '💸'], [/drill|incident|safety|deficien/i, '🦺'], [/task|todo/i, '✅'], [/company/i, '🏢'], [/contact|vendor|agent/i, '📇'], [/letter|mail|email/i, '✉️'], [/tide/i, '🌊'], [/password|login|user/i, '🔑']];
  function iconFor(t) { for (var i = 0; i < ICONS.length; i++) if (ICONS[i][0].test(t)) return ICONS[i][1]; return '📝'; }
  function on() { return document.body && document.body.classList.contains('tw-x27'); }

  function enhance(m) {
    var mh = m.querySelector(':scope>.modal-hdr');
    if (mh && mh.querySelector('.modal-title') && !mh.classList.contains('x-mhd')) {
      mh.classList.add('x-mhd', 'x-mhd2'); var t2 = mh.querySelector('.modal-title');
      var ic2 = document.createElement('div'); ic2.className = 'x-ic'; ic2.textContent = iconFor(t2.textContent); mh.insertBefore(ic2, mh.firstChild);
      var pg2 = document.createElement('div'); pg2.className = 'x-prog'; pg2.style.display = 'none'; pg2.innerHTML = '<span class="x-t"></span><div class="x-bar"><i></i></div>'; mh.appendChild(pg2);
      /* 9.82: a button bar holds buttons, not form boxes — otherwise a whole form body was taken for the footer */
      var isBar = function (c) { return c && c.tagName === 'DIV' && c.querySelector('.btn-primary') && !c.querySelector('.fg,input:not([type=hidden]):not([type=checkbox]),select,textarea'); };
      var kids = [].slice.call(m.children).reverse(), fb = kids.filter(isBar)[0];
      if (!fb) { var body2 = kids.filter(function (c) { return c.tagName === 'DIV' && c !== mh; })[0]; var last = body2 && body2.lastElementChild; if (isBar(last)) fb = last; }
      if (fb && !fb.classList.contains('modal-footer')) fb.classList.add('modal-footer', 'x-ft2');
    }
    var cs = getComputedStyle(m); m.classList.toggle('x-self', /auto|scroll/.test(cs.overflowY));
    if (m.querySelector(':scope>.x-mhd')) return; var title = m.querySelector(':scope>.modal-title'); if (!title) return;
    m.__x27 = true;
    var hd = document.createElement('div'); hd.className = 'x-mhd';
    var row = document.createElement('div'); row.className = 'x-row';
    var ic = document.createElement('div'); ic.className = 'x-ic'; ic.textContent = iconFor(title.textContent);
    var tx = document.createElement('div'); tx.style.minWidth = '0';
    var sub = m.querySelector(':scope>.modal-sub'), cls = m.querySelector(':scope>.modal-close');
    m.insertBefore(hd, title); row.appendChild(ic); row.appendChild(tx); tx.appendChild(title); if (sub) tx.appendChild(sub); hd.appendChild(row); if (cls) hd.appendChild(cls);
    var pg = document.createElement('div'); pg.className = 'x-prog'; pg.style.display = 'none'; pg.innerHTML = '<span class="x-t"></span><div class="x-bar"><i></i></div>'; hd.appendChild(pg);
    var ft = m.querySelector(':scope>.modal-footer');
    if (ft && !ft.querySelector('.x-hint') && ft.querySelector('.btn-primary') && m.querySelector('input.fi,select.fi,textarea.fi')) { var h = document.createElement('span'); h.className = 'x-hint'; h.innerHTML = '<kbd>' + (/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl') + '</kbd> + <kbd>Enter</kbd> to save'; ft.insertBefore(h, ft.firstChild); }
  }
  function reqFields(m) {
    return [].filter.call(m.querySelectorAll('.fg'), function (g) { var l = g.querySelector(':scope>.fl'); return l && l.querySelector('.req') && g.offsetParent !== null; }).map(function (g) { return { g: g, f: g.querySelector('input:not([type=checkbox]):not([type=radio]),select,textarea') }; }).filter(function (x) { return x.f; });
  }
  function filled(f) { if (f.type === 'file') return !!(f.files && f.files.length); return String(f.value || '').trim() !== ''; }
  function progress(m) {
    var pg = m.querySelector('.x-prog'); if (!pg) return;
    var L = reqFields(m); m.querySelectorAll('.fg.x-ok').forEach(function (g) { if (!L.some(function (x) { return x.g === g; })) g.classList.remove('x-ok'); });
    if (!L.length) { pg.style.display = 'none'; return; }
    var n = 0; L.forEach(function (x) { var ok = filled(x.f); if (ok) n++; x.g.classList.toggle('x-ok', ok); });
    pg.style.display = ''; pg.classList.toggle('done', n === L.length);
    pg.querySelector('.x-t').textContent = n === L.length ? '✓ All required filled' : n + ' of ' + L.length + ' required filled';
    pg.querySelector('i').style.width = Math.round(n / L.length * 100) + '%';
  }
  function tagSections(m) {
    [].forEach.call(m.querySelectorAll('div'), function (c) {
      if (c.classList.contains('x-sec') || c.closest('.x-mhd,.modal-footer,.tw-voice,#tw-cl-pill') || c.querySelector('input,select,textarea,button,.fg') || c.children.length > 1) return;
      var t = (c.textContent || '').trim(); if (!t || t.length > 90) return;
      var st = getComputedStyle(c), nx = c.nextElementSibling;
      if (st.textTransform === 'uppercase' && parseFloat(st.fontSize) <= 12.5 && +st.fontWeight >= 600 && nx && (nx.matches('.fg,.fr2,.fr3,.form-group') || nx.querySelector('.fg'))) c.classList.add('x-sec');
    });
    groupCards(m);
    [].forEach.call(m.children, function (c) { if (c.tagName === 'DIV' && !c.classList.contains('x-sec') && /border-left:\s*3px/i.test(c.getAttribute('style') || '') && !c.querySelector('input,select,textarea,.fg') && (c.textContent || '').trim().length < 60) c.classList.add('x-sec'); });
  }
  function groupCards(m) {
    var parents = []; [].forEach.call(m.querySelectorAll('.x-sec'), function (s) { var P = s.parentElement; if (P && parents.indexOf(P) < 0 && !P.classList.contains('x-card')) parents.push(P); });
    parents.forEach(function (P) {
      var kids = [].slice.call(P.children); if (kids.filter(function (k) { return k.classList.contains('x-sec'); }).length < 2) return;
      var cur = null;
      kids.forEach(function (k) {
        if (k.matches('.modal-footer,.x-mhd,.modal-hdr,.modal-close,.modal-title,.modal-sub,.x-prog,script,style,input[type=hidden]')) { cur = null; return; }
        if (k.classList.contains('x-sec')) { cur = document.createElement('div'); cur.className = 'x-card'; P.insertBefore(cur, k); cur.appendChild(k); return; }
        if (!cur) { if (!(k.matches('.fg,.fr2,.fr3') || k.querySelector(':scope>.fg'))) return; cur = document.createElement('div'); cur.className = 'x-card'; P.insertBefore(cur, k); }
        cur.appendChild(k);
      });
    });
  }
  function entrance(m) {
    tagSections(m);
    var kids = [].filter.call(m.children, function (c) { return !c.classList.contains('x-mhd') && !c.classList.contains('modal-footer'); });
    kids.forEach(function (c, i) { c.classList.remove('x-in'); void c.offsetWidth; c.style.animationDelay = Math.min(i, 10) * 0.025 + 's'; c.classList.add('x-in'); });
  }
  var openSet = new Set();
  setInterval(function () {
    if (!on()) return;
    var now = new Set();
    document.querySelectorAll('.overlay.on>.modal').forEach(function (m) {
      now.add(m); enhance(m);
      var ti = m.querySelector('.x-mhd .modal-title'), ic = m.querySelector('.x-mhd .x-ic'); if (ti && ic) { var want = iconFor(ti.textContent); if (ic.textContent !== want) ic.textContent = want; }
      if (!openSet.has(m)) { entrance(m); setTimeout(function () { progress(m); }, 60); }
    });
    openSet = now;
  }, 250);
  document.addEventListener('input', function (e) { var m = e.target.closest && e.target.closest('.overlay.on>.modal'); if (m && on()) progress(m); }, true);
  document.addEventListener('change', function (e) { var m = e.target.closest && e.target.closest('.overlay.on>.modal'); if (m && on()) setTimeout(function () { progress(m); }, 30); }, true);
  /* Ctrl / ⌘ + Enter saves the open form */
  document.addEventListener('keydown', function (e) {
    if (!(e.key === 'Enter' && (e.ctrlKey || e.metaKey))) return;
    var ms = document.querySelectorAll('.overlay.on>.modal'); if (!ms.length) return;
    var m = ms[ms.length - 1], b = m.querySelector(':scope>.modal-footer .btn-primary'); if (!b || b.disabled) return;
    e.preventDefault(); e.stopPropagation(); b.click();
  }, true);
  /* textareas grow with what you type */
  document.addEventListener('input', function (e) { var t = e.target; if (t && t.tagName === 'TEXTAREA' && t.closest('.modal') && on()) { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 2, 360) + 'px'; } }, true);
})();

/* ═══════════════════════════════════════════════════════════════════════
   9.80 — "Other": every drop-down that has an "Other" / "Others" choice
   gets a box to write what it is. The words typed become the saved value
   (so every list, report and Excel shows "Pilot boat", not "Other").
   When the record is opened again, the written value shows as chosen and
   in the box, ready to change.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function isOtherOpt(o) { return o && !o.hasAttribute('data-twc') && /^\W*\s*(other|others|any other|other\s*\(.*\))\s*$/i.test((o.textContent || '').replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu, '').trim()); }
  function otherOf(sel) { return [].filter.call(sel.options || [], isOtherOpt)[0]; }
  /* a value that is not in the list (e.g. "Pilot boat" saved earlier) → show it as the chosen item */
  var D = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
  if (D && D.set && !HTMLSelectElement.prototype.__twOther) {
    Object.defineProperty(HTMLSelectElement.prototype, 'value', {
      configurable: true, enumerable: D.enumerable, get: D.get,
      set: function (v) {
        D.set.call(this, v);
        try {
          if (v != null && v !== '' && D.get.call(this) !== String(v) && !this.multiple) {
            var oth = otherOf(this); if (!oth) return;
            var c = this.querySelector('option[data-twc]'); if (!c) { c = document.createElement('option'); c.setAttribute('data-twc', '1'); oth.parentNode.insertBefore(c, oth.nextSibling); }
            c.value = String(v); c.textContent = String(v); D.set.call(this, v); sync(this);
          }
        } catch (e) {}
      }
    });
    HTMLSelectElement.prototype.__twOther = true;
  }
  function box(sel) {
    var b = sel.nextElementSibling && sel.nextElementSibling.classList && sel.nextElementSibling.classList.contains('tw-oth') ? sel.nextElementSibling : null;
    if (!b) {
      b = document.createElement('input'); b.type = 'text'; b.className = 'fi tw-oth'; b.setAttribute('data-nocaps', '');
      var lab = sel.closest('.fg') && sel.closest('.fg').querySelector('.fl');
      b.placeholder = '✏️ Write the other ' + (lab ? lab.textContent.replace(/[*:]/g, '').replace(/\(.*\)/, '').trim().toLowerCase() : 'one') + '…';
      sel.parentNode.insertBefore(b, sel.nextSibling);
      b.addEventListener('input', function () {
        var t = b.value.trim(), oth = otherOf(sel), c = sel.querySelector('option[data-twc]');
        if (!t) { if (c) c.remove(); if (oth) D.set.call(sel, oth.value); }
        else { if (!c) { c = document.createElement('option'); c.setAttribute('data-twc', '1'); oth.parentNode.insertBefore(c, oth.nextSibling); } c.value = t; c.textContent = t; D.set.call(sel, t); }
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      });
    }
    return b;
  }
  function sync(sel) {
    if (!otherOf(sel)) return;
    var o = sel.options[sel.selectedIndex];
    if (o && !o.hasAttribute('data-twc') && !isOtherOpt(o)) {   /* an earlier "other" value kept as a plain item in an icon list */
      var EM = /^[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u, opts = [].slice.call(sel.options), withIc = opts.filter(function (x) { return EM.test((x.textContent || '').trim()); }).length;
      var grouped = sel.querySelector('optgroup') && o.parentNode === sel;
      if (o.value && (grouped || (opts.length > 4 && withIc / opts.length > 0.7 && !EM.test((o.textContent || '').trim())))) o.setAttribute('data-twc', '1');
    }
    var show = o && (isOtherOpt(o) || o.hasAttribute('data-twc'));
    var b = (show || (sel.nextElementSibling && sel.nextElementSibling.classList && sel.nextElementSibling.classList.contains('tw-oth'))) ? box(sel) : null;
    if (!b) return;
    b.style.display = show ? '' : 'none';
    if (show && o.hasAttribute('data-twc') && document.activeElement !== b) b.value = o.value;
    if (show && isOtherOpt(o) && document.activeElement !== b && !b.dataset.keep) b.value = '';
    if (!show) { var c = sel.querySelector('option[data-twc]'); if (c) c.remove(); }
  }
  document.addEventListener('change', function (e) { var s = e.target; if (s && s.tagName === 'SELECT' && !s.multiple) { sync(s); if (s.options[s.selectedIndex] && isOtherOpt(s.options[s.selectedIndex])) { var b = box(s); setTimeout(function () { b.focus(); }, 30); } } }, true);
  /* forms already showing an earlier "Other" value */
  setInterval(function () { document.querySelectorAll('.overlay.on select, .modal select').forEach(function (s) { if (!s.multiple && s.offsetParent !== null && otherOf(s)) sync(s); }); }, 1200);
  var st = document.createElement('style'); st.textContent = '.tw-oth{margin-top:8px;border-style:dashed!important;border-color:color-mix(in oklab,var(--accent) 45%,var(--b2))!important;background:color-mix(in oklab,var(--accent) 4%,var(--s1))!important}'; (document.head || document.documentElement).appendChild(st);
})();
