/* ═══════════════════════════════════════════════════════════════════════
   🔢 Every Dashboard number opens what it counts (9.99.53)
   • Need action (n)          → exactly those n alerts
   • Expiring in 30 days (n)  → exactly those n (certificates, crew, insurance)
   • ● n breakdown / off hire → Fleet status showing only those tugs
   • My day "fuel logs missing" → exactly those logs
   (My day "certificates due" already opens Certificates filtered — 9.99.51.)
   Each row in a list opens its own page; the list slides in, rows fade in.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function fd(s) { try { return typeof fmtDate === 'function' ? fmtDate(s) : s; } catch (e) { return s; } }
  function live() { try { return (typeof twAlertItems === 'function' ? twAlertItems() : []).filter(function (i) { return !i.ack && !i.done; }); } catch (e) { return []; } }
  var SETS = {
    urgent: ['🔔 Need action — overdue or due this week', function () { return live().filter(function (i) { return i.sev === 'overdue' || i.sev === 'urgent'; }); }],
    exp: ['📜 Expiring in the next 30 days', function () { return live().filter(function (i) { return (window.twIsExpiry ? twIsExpiry(i) : i.days != null) && i.days >= 0 && i.days <= 30; }); }],
    fuel: ['⛽ Fuel logs missing', function () { try { return twDataHealthItems().fuel; } catch (e) { return []; } }]
  };
  var LIST = [];
  window.twDashOpen = function (key) {
    if (key === 'down' || key === 'off' || key === 'work' || key === 'port') { window.__twFsOnly = key; try { go('fleet-map'); } catch (e) {} return; }
    var S = SETS[key]; if (!S) return;
    LIST = S[1]().slice().sort(function (a, b) { return (a.days == null ? 999 : a.days) - (b.days == null ? 999 : b.days); });
    var rows = LIST.map(function (i, k) {
      var when = i.days == null ? (i.date ? fd(String(i.date).slice(0, 10)) : '') : i.days < 0 ? '<b style="color:var(--err,#dc2626)">' + (-i.days) + ' d overdue</b>' : i.days === 0 ? '<b style="color:var(--err,#dc2626)">today</b>' : 'in ' + i.days + ' d';
      return '<tr class="tw-dl-r" style="animation-delay:' + Math.min(360, k * 22) + 'ms" onclick="twDashGo(' + k + ')"><td>' + E(i.icon || '') + ' ' + E(i.kind || '') + '</td><td><b>' + E(i.who || '') + '</b></td><td>' + E(i.what || '') + '</td><td style="white-space:nowrap">' + when + '</td></tr>';
    }).join('');
    var o = $i('tw-dl'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'tw-dl'; o.className = 'overlay on';
    o.innerHTML = '<div class="modal tw-dl-m" style="max-width:860px"><div class="modal-hdr"><div class="modal-title">' + E(S[0]) + ' <span style="font-weight:400;color:var(--t3)">(' + LIST.length + ')</span></div><button class="modal-close" onclick="document.getElementById(\'tw-dl\').remove()">✕</button></div>'
      + '<div class="modal-body" style="max-height:72vh;overflow:auto">' + (LIST.length ? '<table class="tbl" style="width:100%"><thead><tr><th>Type</th><th>Tug / person</th><th>What</th><th>When</th></tr></thead><tbody>' + rows + '</tbody></table><div style="font-size:12px;color:var(--t3);margin-top:8px">Tap a row to open it.</div>' : '<div style="padding:20px">✅ Nothing here.</div>') + '</div></div>';
    o.onclick = function (e) { if (e.target === o) o.remove(); };
    document.body.appendChild(o);
  };
  window.twDashGo = function (k) {
    var i = LIST[k]; if (!i) return; var o = $i('tw-dl'); if (o) o.remove();
    if (/certificate/i.test(i.kind || '') && window.twCertsDue) return twCertsDue([i], '1 certificate');
    try { if (i.fc && window.twFuelOpen) return twFuelOpen(i.fc.vid, i.fc.date); } catch (e) {}
    try { go(i.page || 'due'); } catch (e) {}
  };

  /* hook the tiles: rewrite their onclick once each redraw */
  try { TWUI.ensure('dash-open-tiles', function () {
    var h = $i('tw-home'); if (!h) return;
    h.querySelectorAll('.tw-hero-t').forEach(function (t) {
      if (t.__twDo) return; var oc = t.getAttribute('onclick') || '', lab = (t.querySelector('.tw-hero-l') || {}).textContent || '';
      var key = /Need action/i.test(lab) ? 'urgent' : /Expiring/i.test(lab) ? 'exp' : /Tugs available/i.test(lab) ? 'fleet' : null; if (!key) return;
      t.__twDo = 1; t.removeAttribute('onclick');
      t.addEventListener('click', function (e) {
        var sp = e.target.closest('[data-fs]'); if (sp) { e.stopPropagation(); return twDashOpen(sp.getAttribute('data-fs')); }
        if (key === 'fleet') { window.__twFsOnly = null; try { go('fleet-map'); } catch (er) {} return; }
        twDashOpen(key);
      });
      if (key === 'fleet') [].forEach.call(t.querySelectorAll('small span'), function (s) { var x = s.textContent; var k2 = /breakdown/.test(x) ? 'down' : /off hire/.test(x) ? 'off' : /working/.test(x) ? 'work' : /at port/.test(x) ? 'port' : null; if (k2) { s.setAttribute('data-fs', k2); s.style.cursor = 'pointer'; s.style.textDecoration = 'underline dotted'; } });
    });
    h.querySelectorAll('button[onclick*="fleet-map"]').forEach(function (b) { if (b.textContent !== '🚢 Fleet status') b.textContent = '🚢 Fleet status'; });
    var md = $i('tw-myday'); if (md) md.querySelectorAll('.tw-md-tile[onclick*="go(\'fuel\')"]').forEach(function (t) { if (t.__twDo || !/missing/i.test(t.textContent)) return; t.__twDo = 1; t.removeAttribute('onclick'); t.addEventListener('click', function () { twDashOpen('fuel'); }); });
  }); } catch (e) {}

  /* Fleet status: show only the chosen status (from a tile) */
  try { TWUI.ensure('fs-only', function () {
    var p = $i('p-fleet-map'); if (!p || !p.classList.contains('on')) return;
    var k = window.__twFsOnly, rows = p.querySelectorAll('tr.tw-fs-row'); if (!rows.length) return;
    var ban = $i('tw-fs-only');
    if (!k) { if (ban) { ban.remove(); rows.forEach(function (r) { r.style.display = ''; }); } return; }
    var lab = { down: '🔴 Breakdown', off: '🟠 Off-hire', work: '🟢 Working', port: '🔵 At port' }[k], n = 0;
    rows.forEach(function (r) { var ok = r.querySelector('.tw-fs-' + k); r.style.display = ok ? '' : 'none'; if (ok) n++; });
    if (!ban) { ban = document.createElement('div'); ban.id = 'tw-fs-only'; var s = p.querySelector('.tw-fs-sum'); (s || p.firstChild).insertAdjacentElement('afterend', ban); }
    var h2 = 'Showing <b>' + n + '</b> tug' + (n === 1 ? '' : 's') + ' — ' + lab + ' <button class="btn btn-ghost btn-sm" onclick="window.__twFsOnly=null;twRenderFleetMap()">Show all tugs</button>';
    if (ban.innerHTML !== h2) ban.innerHTML = h2;
  }); } catch (e) {}
  try { TWBus.on('page', function (p) { if (p !== 'fleet-map') window.__twFsOnly = null; }); } catch (e) {}

  var st = document.createElement('style');
  st.textContent = '#tw-dl .tw-dl-m{animation:twDlIn .28s cubic-bezier(.2,.8,.2,1)}@keyframes twDlIn{from{opacity:.3;transform:translateY(14px)}to{opacity:1;transform:none}}'
    + '.tw-dl-r{cursor:pointer;animation:twDlR .3s ease-out backwards}.tw-dl-r:hover td{background:var(--bg2,#f1f5f9)}@keyframes twDlR{from{opacity:0;transform:translateX(-6px)}to{opacity:1;transform:none}}'
    + '#tw-fs-only,#tw-cf-ban{animation:twBanIn .3s ease-out}@keyframes twBanIn{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}'
    + '#tw-fs-only{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 10px;padding:9px 12px;border-radius:12px;background:#eff6ff;border:1px solid #bfdbfe;color:#1e3a8a;font-size:13px}[data-theme=dark] #tw-fs-only{background:#172554;border-color:#1e3a8a;color:#bfdbfe}'
    + '@media (prefers-reduced-motion: reduce){#tw-dl .tw-dl-m,.tw-dl-r,#tw-fs-only,#tw-cf-ban{animation:none!important}}';
  document.head.appendChild(st);
})();
