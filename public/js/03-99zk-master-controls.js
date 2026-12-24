/* ═══════════════════════════════════════════════════════════════════════
   9.99.9 — 👑 Master controls (Master only)
   One page with every setting the Master can change:
   • 🎛 Field control — switch it on, then every box in every form gets a
     small 👁 button: keep it for everyone, make it read-only, hide it from
     staff, make it Master-only or hide it for everyone; rename its label.
     Also works for the buttons at the top of each page.
   • Rules & numbers — the limits the app uses (when “sailing” stops, when
     charter / fender reminders start, the waiting gap, the default tide port).
   • Shortcuts to every other settings window in the app.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function master() { return !!(window.CU && CU.role === 'master'); }
  function role() { return !window.CU ? '' : CU.role === 'master' ? 'master' : CU.role === 'admin' ? 'admin' : 'staff'; }
  function cfg() { DB.masterConfig = DB.masterConfig || {}; return DB.masterConfig; }
  function FV() { var c = cfg(); if (!c.fieldVis || typeof c.fieldVis !== 'object') c.fieldVis = {}; return c.fieldVis; }
  function RU() { var c = cfg(); if (!c.rules || typeof c.rules !== 'object') c.rules = {}; return c.rules; }
  function push() { try { saveDB(); } catch (e) {} try { TWSync.syncNow(['masterConfig']); } catch (e) { try { syncCollectionToCloud('masterConfig'); } catch (x) {} } }
  function curPage() { var p = document.querySelector('.page.on'); return p ? p.id.replace(/^p-/, '') : ''; }
  function cssId(id) { try { return CSS.escape(id); } catch (e) { return id.replace(/([^\w-])/g, '\\$1'); } }
  var WHO = [['', 'Everyone', '#16a34a'], ['ro', 'Read-only (only the Master can change it)', '#2563eb'], ['staff', 'Hide from staff (admins + Master see it)', '#ea580c'], ['master', 'Master only', '#7c3aed'], ['none', 'Hide for everyone', '#dc2626']];
  function whoOf(k) { return WHO.filter(function (w) { return w[0] === k; })[0] || WHO[0]; }
  function hiddenFor(w, r) { return r !== 'master' && (w === 'none' || w === 'master' || (w === 'staff' && r === 'staff')); }

  /* ═════════ apply the field rules ═════════ */
  var styleEl = document.createElement('style'); styleEl.id = 'tw-fv-css'; document.head.appendChild(styleEl);
  var lastCss = '';
  function apply() {
    if (!window.DB || !window.CU) return;
    var r = role(), M = FV(), css = [];
    Object.keys(M).forEach(function (id) {
      var x = M[id]; if (!x || id.indexOf('btn:') === 0) return;
      if (hiddenFor(x.w, r)) css.push('.fg:has(#' + cssId(id) + '),#' + cssId(id) + '{display:none!important}');
      else if (r === 'master' && x.w && x.w !== 'ro') css.push('.fg:has(#' + cssId(id) + '){opacity:' + (x.w === 'none' ? '.45' : '.8') + '}');
    });
    if (mode) css.push('.tw-fv-on .fg:has([id]){position:relative;outline:1px dashed rgba(124,58,237,.35);outline-offset:2px}');
    var s = css.join('\n'); if (s !== lastCss) { styleEl.textContent = s; lastCss = s; }
    Object.keys(M).forEach(function (id) {
      var x = M[id]; if (!x) return;
      if (id.indexOf('btn:') === 0) return;
      var el = document.getElementById(id); if (!el) return;
      if (x.label) { var fg = el.closest('.fg'), lb = fg && fg.querySelector('label'); if (lb) { if (!lb.dataset.fvOrig) lb.dataset.fvOrig = lb.textContent; if (lb.textContent !== x.label) lb.textContent = x.label; } }
      if (x.w === 'ro' && r !== 'master' && !el.disabled && /INPUT|SELECT|TEXTAREA/.test(el.tagName)) { el.disabled = true; el.title = 'Only the Master can change this'; }
    });
    /* buttons at the top of pages */
    var pg = curPage();
    [].forEach.call(document.querySelectorAll('.page.on .page-hdr .btn, .page.on .page-header .btn'), function (b) {
      var k = btnKey(pg, b), x = M[k];
      if (!x) { if (b.dataset.fvHid) { b.style.display = ''; delete b.dataset.fvHid; } return; }
      if (hiddenFor(x.w, r)) { if (b.style.display !== 'none') { b.style.display = 'none'; b.dataset.fvHid = 1; } }
      else if (b.dataset.fvHid) { b.style.display = ''; delete b.dataset.fvHid; }
      if (r === 'master') b.style.opacity = x.w ? '.6' : '';
      if (x.w === 'ro' && r !== 'master') b.disabled = true;
    });
  }
  function btnKey(pg, b) { return 'btn:' + pg + ':' + String(b.dataset.fvText || b.textContent).replace(/\s+/g, ' ').trim().slice(0, 40); }
  setInterval(apply, 1200);

  /* ═════════ field control mode ═════════ */
  var mode = false;
  window.twFieldMode = function (on) {
    if (!master()) return; mode = on == null ? !mode : !!on;
    document.body.classList.toggle('tw-fv-on', mode);
    var bar = $i('tw-fv-bar'); if (bar) bar.remove();
    if (mode) { document.body.insertAdjacentHTML('beforeend', '<div id="tw-fv-bar">🎛 <b>Field control</b> — open any form or page and tap <b>👁</b> next to a box or a top button to choose who sees it, or rename it. <button class="btn btn-primary btn-sm" onclick="twFieldMode(false)">Done</button></div>'); chips(); }
    else [].forEach.call(document.querySelectorAll('.tw-fv-chip'), function (c) { c.remove(); });
    lastCss = ''; apply();
  };
  function chips() {
    if (!mode) return;
    [].forEach.call(document.querySelectorAll('.fg'), function (fg) {
      if (fg.querySelector(':scope > .tw-fv-chip') || !fg.offsetParent) return;
      var el = fg.querySelector('input[id],select[id],textarea[id]'); if (!el || /^(tdo|che|fen|ca|nom|tw-fv)-/.test(el.id)) return;
      var x = FV()[el.id], w = whoOf(x && x.w), c = document.createElement('button'); c.type = 'button'; c.className = 'tw-fv-chip'; c.textContent = '👁'; c.title = 'Who sees this box: ' + w[1];
      c.style.background = w[2]; c.onclick = function (e) { e.preventDefault(); e.stopPropagation(); pop(el.id, c); };
      fg.appendChild(c);
    });
    var pg = curPage();
    [].forEach.call(document.querySelectorAll('.page.on .page-hdr .btn, .page.on .page-header .btn'), function (b) {
      if (b.querySelector('.tw-fv-chip') || /tw-fv/.test(b.className)) return;
      b.dataset.fvText = String(b.textContent).replace(/\s+/g, ' ').trim().slice(0, 40);
      var k = btnKey(pg, b), x = FV()[k], w = whoOf(x && x.w), c = document.createElement('span'); c.className = 'tw-fv-chip tw-fv-b'; c.textContent = '👁'; c.title = 'Who sees this button: ' + w[1]; c.style.background = w[2];
      c.onclick = function (e) { e.preventDefault(); e.stopPropagation(); pop(k, c, b.dataset.fvText); };
      b.appendChild(c);
    });
  }
  setInterval(chips, 1000);
  function labelOf(id) { var el = document.getElementById(id), fg = el && el.closest('.fg'), lb = fg && fg.querySelector('label'); return lb ? (lb.dataset.fvOrig || lb.textContent) : id; }
  function pop(key, anchor, btnText) {
    var o = $i('tw-fv-pop'); if (o) o.remove(); var x = FV()[key] || {}, isBtn = key.indexOf('btn:') === 0, name = isBtn ? btnText : labelOf(key);
    var m = document.createElement('div'); m.id = 'tw-fv-pop'; m.className = 'overlay on'; m.style.zIndex = 10090;
    m.innerHTML = '<div class="modal" style="max-width:440px"><div class="modal-title">👁 ' + E(name || key) + '</div><div class="modal-sub">' + (isBtn ? 'Button on the “' + E((typeof PAGE_TITLES !== 'undefined' && PAGE_TITLES[curPage()]) || curPage()) + '” page' : 'Box <code>' + E(key) + '</code> — wherever it appears') + '. You (the Master) always see everything.</div>'
      + WHO.map(function (w) { return '<label style="display:flex;gap:8px;align-items:center;padding:6px 0;font-size:13.5px"><input type="radio" name="fv-w" value="' + w[0] + '"' + ((x.w || '') === w[0] ? ' checked' : '') + '><span style="width:10px;height:10px;border-radius:50%;background:' + w[2] + '"></span>' + w[1] + '</label>'; }).join('')
      + (isBtn ? '' : '<div class="fg" style="margin-top:8px"><label class="fl">Rename the label (empty = original)</label><input class="fi" id="tw-fv-lbl" data-nocaps value="' + E(x.label || '') + '" placeholder="' + E(name) + '"></div>')
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-fv-pop\').remove()">Cancel</button><button class="btn btn-primary" id="tw-fv-ok">Save</button></div></div>';
    document.body.appendChild(m);
    $i('tw-fv-ok').onclick = function () {
      var w = (m.querySelector('input[name=fv-w]:checked') || {}).value || '', lbl = isBtn ? '' : String(($i('tw-fv-lbl') || {}).value || '').trim(), M = FV();
      if (!w && !lbl) delete M[key]; else M[key] = { w: w, label: lbl, name: name, page: curPage(), at: Date.now() };
      if (!lbl && !isBtn) { var el = document.getElementById(key), fg = el && el.closest('.fg'), lb = fg && fg.querySelector('label'); if (lb && lb.dataset.fvOrig) lb.textContent = lb.dataset.fvOrig; }
      push(); m.remove(); if (anchor) { var ww = whoOf(w); anchor.style.background = ww[2]; anchor.title = ww[1]; }
      try { audit('👑 Field control: “' + (name || key) + '” → ' + whoOf(w)[1] + (lbl ? ', renamed “' + lbl + '”' : ''), 'var(--accent)'); } catch (e) {}
      lastCss = ''; apply(); toast('Saved — applies to everyone at once', 'var(--ok)');
    };
  }
  window.twFieldRuleDel = function (k) { var M = FV(), x = M[k]; delete M[k]; if (x && x.label) { var el = document.getElementById(k), fg = el && el.closest('.fg'), lb = fg && fg.querySelector('label'); if (lb && lb.dataset.fvOrig) lb.textContent = lb.dataset.fvOrig; } push(); lastCss = ''; apply(); render(); };

  /* ═════════ the page ═════════ */
  var PG = 'master-controls';
  var RULES = [
    ['sailDays', 'Show “sailing to …” on a tug for how many days after its port clearance', 2, 'days'],
    ['charterWarn', 'Warn before a charter’s validity ends', 15, 'days'],
    ['fendDays', 'Flag fenders left out on a vessel for more than', 7, 'days', 1],
    ['waitGap', 'Count a stop between engine runs as waiting when it is at least', 15, 'minutes'],
    ['tideMin', 'Warn on a planned trip when the tide at its start time is below', 1, 'm']
  ];
  function rv(r) { return r[4] ? cfg()[r[0]] : RU()[r[0]]; }
  function render() {
    var host = $i('p-' + PG); if (!host) return;
    if (!master()) { host.innerHTML = '<div class="data-card" style="padding:20px">👑 Only the Master can open this page.</div>'; return; }
    var M = FV(), keys = Object.keys(M).sort(function (a, b) { return (M[b].at || 0) - (M[a].at || 0); });
    var has = function (f) { return typeof window[f] === 'function'; };
    var links = [['🎨', 'Look, menu & default for everyone', "twCustomise()", 'twCustomise'], ['🧩', 'Dashboard blocks', 'openDashConfig()', 'openDashConfig'], ['☰', 'Sidebar order & hidden items', 'openSidebarConfig()', 'openSidebarConfig'],
      ['👥', 'Users & what each person can do', "go('users')", 'go'], ['🔔', 'Alerts — what, who, when', 'twAlSettings()', 'twAlSettings'], ['⛽', 'Fuel checks & limits', 'twFuelAlertSettings()', 'twFuelAlertSettings'],
      ['⏰', 'Fuel log reminders', 'twFuelRemindSettings()', 'twFuelRemindSettings'], ['🛢', 'Oil change rules (hours / months)', 'twOilSettings()', 'twOilSettings'], ['🖨', 'Letterheads & print', 'twLhSettings()', 'twLhSettings'],
      ['🧹', 'Swachh settings', 'twSwachhSettings()', 'twSwachhSettings'], ['🛟', 'Fender register', 'twFenders()', 'twFenders'], ['📜', 'Charters (admins only)', 'twCharters()', 'twCharters'],
      ['⚙️', 'Master settings (company, ticker, branding, security)', "go('godpanel')", 'go'], ['🛡', 'Security log', "go('seclog')", 'go'], ['💾', 'Backups', "go('backup')", 'go']].filter(function (l) { return has(l[3]); });
    var P = window.TW_TIDE_PORTS || {};
    host.innerHTML = '<div class="page-hdr"><div class="page-hdr-title">👑 Master controls</div><div></div></div>'
      + '<div class="tw-mc-grid">'
      + '<div class="data-card tw-mc"><h3>🎛 Field control</h3><p>Choose who sees each box in any form and each button at the top of any page — or rename it. Switch it on, open the form, tap <b>👁</b>.</p><button class="btn btn-primary" onclick="twFieldMode(true)">' + (mode ? '✓ On — open any form' : 'Switch on field control') + '</button>'
      + (keys.length ? '<div class="tw-mc-sub">Your rules (' + keys.length + ')</div><div class="tw-mc-list">' + keys.map(function (k) { var x = M[k], w = whoOf(x.w); return '<div class="tw-mc-r"><span class="tw-mc-dot" style="background:' + w[2] + '"></span><span style="flex:1;min-width:0"><b>' + E(x.name || k) + '</b>' + (x.label ? ' → “' + E(x.label) + '”' : '') + '<br><small>' + E(w[1]) + ' · ' + E(k.indexOf('btn:') === 0 ? 'button on ' + (k.split(':')[1] || '') : (typeof PAGE_TITLES !== 'undefined' && PAGE_TITLES[x.page]) || x.page || '') + '</small></span><button class="btn btn-ghost btn-sm" onclick="twFieldRuleDel(\'' + E(k).replace(/'/g, "\\'") + '\')">Undo</button></div>'; }).join('') + '</div>' : '') + '</div>'
      + '<div class="data-card tw-mc"><h3>📏 Rules & numbers</h3>' + RULES.map(function (r) { var v = rv(r); return '<div class="tw-mc-n"><span>' + E(r[1]) + '</span><input class="fi" type="number" min="0" value="' + E(v == null ? r[2] : v) + '" onchange="twMcRule(\'' + r[0] + '\',this.value,' + (r[4] ? 1 : 0) + ')"><small>' + r[3] + '</small></div>'; }).join('')
      + '<div class="tw-mc-n"><span>Tide page opens at</span><select class="fi" onchange="twMcRule(\'tidePort\',this.value)">' + Object.keys(P).map(function (k) { return '<option value="' + k + '"' + ((RU().tidePort || 'sikka') === k ? ' selected' : '') + '>' + E(P[k][0]) + '</option>'; }).join('') + '</select><small></small></div>'
      + '</div>'
      + '<div class="data-card tw-mc" style="grid-column:1/-1"><h3>⚙️ Every other setting</h3><div class="tw-mc-links">' + links.map(function (l) { return '<button class="tw-mc-l" onclick="' + l[2] + '"><span>' + l[0] + '</span>' + E(l[1]) + '</button>'; }).join('') + '</div></div>'
      + '</div>';
  }
  window.twRenderMasterControls = render;
  window.twMcRule = function (k, v, top) { var val = typeof v === 'boolean' ? v : (/^\d+(\.\d+)?$/.test(String(v)) ? +v : v); if (top) cfg()[k] = val; else RU()[k] = val; push(); try { window.__twDataRev = (window.__twDataRev || 0) + 1; } catch (e) {} toast('Saved', 'var(--ok)'); try { audit('👑 Rule changed: ' + k + ' = ' + val, 'var(--accent)'); } catch (e) {} };
  /* page + menu (Master only) */
  var t = setInterval(function () {
    var dash = $i('p-dashboard'), anchor = document.querySelector('.nav-item[data-page="seclog"]') || document.querySelector('.nav-item[data-page="godpanel"]'); if (!dash || !anchor || !window.CU) return;
    if (!$i('p-' + PG)) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-' + PG; dash.parentNode.appendChild(d); }
    try { PAGE_HOOKS[PG] = 'twRenderMasterControls'; PAGE_TITLES[PG] = 'Master controls'; if (typeof TW_ACC_NEVER !== 'undefined' && TW_ACC_NEVER.indexOf(PG) < 0) TW_ACC_NEVER.push(PG); if (typeof SYSTEM_SEARCH_PAGES !== 'undefined') SYSTEM_SEARCH_PAGES.push({ name: 'Master controls', keywords: 'master controls settings customise customize field hide show rename rules limits', icon: '👑', page: PG, sub: 'Master only' }); } catch (e) {}
    clearInterval(t);
  }, 900);
  setInterval(function () {
    var n = document.querySelector('.nav-item[data-page="' + PG + '"]'), anchor = document.querySelector('.nav-item[data-page="seclog"]') || document.querySelector('.nav-item[data-page="godpanel"]');
    if (!master()) { if (n) n.style.display = 'none'; return; }
    if (!n && anchor) { n = document.createElement('div'); n.className = 'nav-item master-only'; n.setAttribute('data-page', PG); n.textContent = '👑 Master controls'; anchor.parentNode.insertBefore(n, anchor); }
    if (n && n.style.display === 'none') n.style.display = '';
  }, 1500);
  /* the tide page opens at the chosen port */
  setInterval(function () { var s = $i('lunar-port-sel'), p = RU().tidePort; if (!s || !p || s.dataset.mcSet || !s.offsetParent) return; s.dataset.mcSet = 1; if (s.value !== p && [].some.call(s.options, function (o) { return o.value === p; })) { s.value = p; try { renderTides(); } catch (e) {} } }, 1500);

  var st = document.createElement('style');
  st.textContent = '#m-unified-account-modal .modal{max-width:min(1180px,96vw)!important;width:96vw}'
    + '#tw-fv-bar{position:fixed;left:50%;transform:translateX(-50%);bottom:18px;z-index:10080;background:#1e1b4b;color:#fff;padding:10px 14px;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.3);font-size:13px;display:flex;gap:10px;align-items:center;max-width:94vw}'
    + '.tw-fv-chip{position:absolute;top:-6px;right:-6px;width:24px;height:24px;border-radius:50%;border:2px solid #fff;color:#fff;font-size:12px;line-height:18px;text-align:center;cursor:pointer;z-index:5;box-shadow:0 2px 6px rgba(0,0,0,.25);padding:0}'
    + '.tw-fv-b{position:relative;top:-8px;right:auto;margin-left:4px;display:inline-block;width:20px;height:20px;line-height:15px;font-size:10px}'
    + '.tw-mc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:14px}.tw-mc{padding:16px}.tw-mc h3{margin:0 0 6px;font-size:15px}.tw-mc p{font-size:13px;color:var(--t2);margin:0 0 10px}'
    + '.tw-mc-sub{font-size:11px;font-weight:800;color:var(--t3);text-transform:uppercase;letter-spacing:.5px;margin:14px 0 6px}.tw-mc-list{max-height:320px;overflow:auto}.tw-mc-r{display:flex;gap:8px;align-items:center;border-top:1px solid var(--b1);padding:6px 0;font-size:12.5px}.tw-mc-r small{color:var(--t3)}.tw-mc-dot{width:10px;height:10px;border-radius:50%;flex:none}'
    + '.tw-mc-n{display:grid;grid-template-columns:1fr 110px 60px;gap:8px;align-items:center;border-top:1px solid var(--b1);padding:8px 0;font-size:13px}.tw-mc-n small{color:var(--t3)}'
    + '.tw-mc-links{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px}.tw-mc-l{display:flex;gap:10px;align-items:center;text-align:left;padding:12px;border:1px solid var(--b2);border-radius:12px;background:var(--bg1,#fff);cursor:pointer;font-size:13px;font-weight:600;color:var(--t1)}.tw-mc-l:hover{border-color:var(--accent)}.tw-mc-l span{font-size:20px}'
    + '@media(max-width:768px){.tw-mc-n{grid-template-columns:1fr 90px}.tw-mc-n small{display:none}.tw-mc-grid{grid-template-columns:1fr}}';
  document.head.appendChild(st);
})();
