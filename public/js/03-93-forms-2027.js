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
    X + '.overlay.on .modal .x-in{animation:xin .38s cubic-bezier(.2,.8,.2,1) both}',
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
    [].forEach.call(m.children, function (c) { if (c.tagName === 'DIV' && !c.classList.contains('x-sec') && /border-left:\s*3px/i.test(c.getAttribute('style') || '') && !c.querySelector('input,select,textarea,.fg') && (c.textContent || '').trim().length < 60) c.classList.add('x-sec'); });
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
