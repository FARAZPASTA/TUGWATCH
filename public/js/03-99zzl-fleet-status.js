/* ═══════════════════════════════════════════════════════════════════════
   🚢 Fleet status board — replaces the Tug map (9.99.50)
   The map only knew what the office typed in, so it was often stale or
   showed every tug on the same port. One row per tug instead:
   • Where      — port / jetty (from port calls, NDCs, daily reports)
   • Status     — working · at port · off-hire · breakdown
   • Job        — today's Trip Register entry, else the last daily report
   • Updated    — time of the last daily report, port call or fuel log;
                  red when older than the limit (Master ⚙, default 2 days)
   • Next due   — the nearest survey, drydock or certificate date
   Same menu place and access rules as the old map (page id fleet-map).
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function L(k) { return (window.DB && Array.isArray(DB[k]) ? DB[k] : []).filter(Boolean); }
  function d10(x) { return String(x || '').slice(0, 10); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function days(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); }
  function fd(s) { try { return typeof fmtDate === 'function' ? fmtDate(s) : s; } catch (e) { return s; } }
  function cfg() { return ((window.DB && DB.masterConfig) || {}).fleetBoard || {}; }
  var KLAB = { work: '🟢 Working', port: '🔵 At port', off: '🟠 Off-hire', down: '🔴 Breakdown' };

  function lastUpdate(v) {
    var best = '', src = '', T = today();
    function take(d, s) { d = d10(d); if (d && d <= T && d > best) { best = d; src = s; } }   /* planned (future) dates are not updates */
    L('dailyReports').forEach(function (r) { if (r.vessel === v.id) take(r.date, 'daily report'); });
    L('portCalls').forEach(function (c) { if (c.vessel === v.id) { take(c.departure || c.depDate, 'port call'); take(c.arrival || c.arrDate || c.date, 'port call'); } });
    L('tripRegister').forEach(function (t) { if (t.vid === v.id) take(t.date, 'trip register'); });
    try { var H = DB.hsd || {}; for (var k in H) { var e = H[k]; if (e && e.vessel === v.id) take(e.date, 'fuel log'); } } catch (e) {}
    return { d: best, src: src };
  }
  function job(v) {
    var T = today(), tr = L('tripRegister').filter(function (t) { return t.vid === v.id && t.date === T; });
    if (tr.length) { var t = tr[tr.length - 1]; return [t.ship, t.purpose, t.location].filter(Boolean).join(' · ') + (tr.length > 1 ? ' (+' + (tr.length - 1) + ')' : ''); }
    var R = L('dailyReports').filter(function (r) { return r.vessel === v.id; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; })[0];
    if (R) return [R.assisted, R.purpose, R.route].filter(Boolean).join(' · ') + (R.date !== T ? ' <small style="color:var(--t3)">(' + E(fd(R.date)) + ')</small>' : '');
    return '';
  }
  function nextDue(v) {
    var A = []; try { A = typeof twAlertItems === 'function' ? twAlertItems() : []; } catch (e) {}
    A = A.filter(function (i) { return !i.done && i.days != null && (i.who === v.name || i.vessel === v.id) && /certif|survey|dry.?dock|class|licen|insur|endorse|permit/i.test((i.kind || '') + ' ' + (i.what || '')); })
      .sort(function (a, b) { return a.days - b.days; });
    return A[0] || null;
  }

  window.twRenderFleetMap = function () {
    var p = $i('p-fleet-map'); if (!p) return;
    var T = today(), lim = +cfg().staleDays || 2, V = L('vessels').filter(function (v) { return !v.archived && !/sold|scrapped|left fleet/i.test(v.status || ''); });
    var rows = V.map(function (v) {
      var st = {}; try { st = window.twTugStatus ? twTugStatus(v.id) : {}; } catch (e) {}
      var w = st.where || {}, lu = lastUpdate(v), age = lu.d ? days(lu.d, T) : null, nd = nextDue(v);
      return { v: v, k: st.k || 'work', where: w.port || '', since: w.since || '', job: job(v), lu: lu, age: age, nd: nd };
    });
    var order = { down: 0, off: 1, work: 2, port: 3 };
    rows.sort(function (a, b) { return (order[a.k] - order[b.k]) || String(a.v.name).localeCompare(String(b.v.name)); });
    var cnt = { work: 0, port: 0, off: 0, down: 0 }, stale = 0; rows.forEach(function (r) { cnt[r.k] = (cnt[r.k] || 0) + 1; if (r.age == null || r.age > lim) stale++; });
    var h = '<div class="page-hdr" style="flex-wrap:wrap;gap:8px"><div><div class="page-hdr-title">🚢 Fleet status</div><div style="font-size:12px;color:var(--t3)">Every tug on one screen — where it is, what it is doing, when it was last updated and what is due next.</div></div></div>'
      + '<div class="tw-fs-sum">' + ['work', 'port', 'off', 'down'].map(function (k) { return '<span class="tw-fs-chip tw-fs-' + k + '">' + KLAB[k] + ' <b>' + (cnt[k] || 0) + '</b></span>'; }).join('')
      + (stale ? '<span class="tw-fs-chip tw-fs-stale">⏱ Not updated for over ' + lim + ' day' + (lim > 1 ? 's' : '') + ' <b>' + stale + '</b></span>' : '') + '</div>'
      + '<div class="table-wrap"><table class="tbl tw-fs"><thead><tr><th>Tug</th><th>Status</th><th>Where</th><th>Job</th><th>Last update</th><th>Next due</th></tr></thead><tbody>'
      + rows.map(function (r, ri) {
        var ageTxt = r.age == null ? 'never' : r.age === 0 ? 'today' : r.age === 1 ? 'yesterday' : r.age + ' days ago';
        var old = r.age == null || r.age > lim;
        var nd = r.nd ? '<span style="color:' + (r.nd.days < 0 ? 'var(--err,#dc2626)' : r.nd.days <= 15 ? 'var(--warn,#d97706)' : 'inherit') + '">' + E((r.nd.what || r.nd.kind || '').slice(0, 48)) + '<br><small>' + (r.nd.days < 0 ? Math.abs(r.nd.days) + ' d overdue' : 'in ' + r.nd.days + ' d') + '</small></span>' : '<span style="color:var(--t3)">—</span>';
        var chg = PREV[r.v.id] && PREV[r.v.id] !== r.k; NEXT[r.v.id] = r.k;
        return '<tr class="tw-fs-row' + (chg ? ' tw-fs-chg tw-fs-chg-' + r.k : '') + '" style="cursor:pointer;animation-delay:' + Math.min(400, ri * 28) + 'ms" onclick="twFsOpen(\'' + E(r.v.id) + '\')" title="Open ' + E(r.v.name) + '"><td><b>' + E(r.v.name) + '</b></td><td><span class="tw-fs-chip tw-fs-' + r.k + '">' + KLAB[r.k] + '</span></td>'
          + '<td>' + (E(r.where) || '<span style="color:var(--t3)">—</span>') + (r.since ? '<br><small style="color:var(--t3)">since ' + E(fd(d10(r.since))) + '</small>' : '') + '</td>'
          + '<td>' + (r.job || '<span style="color:var(--t3)">—</span>') + '</td>'
          + '<td class="' + (old ? 'tw-fs-old' : '') + '">' + ageTxt + (r.lu.src ? '<br><small>' + E(r.lu.src) + '</small>' : '') + '</td><td>' + nd + '</td></tr>';
      }).join('') + '</tbody></table></div>'
      + (rows.length ? '' : '<div class="empty" style="padding:30px">No tugs yet.</div>');
    p.innerHTML = h;
    try { localStorage.setItem('tw_fs_last', JSON.stringify(NEXT)); } catch (e) {}
    PREV = NEXT; NEXT = {};
  };
  /* 9.99.52: remember each tug's status, so a change flashes once in its new colour */
  var PREV = {}, NEXT = {}; try { PREV = JSON.parse(localStorage.getItem('tw_fs_last') || '{}') || {}; } catch (e) {}
  /* clicking a tug opens its own window, sliding in from the side */
  window.twFsOpen = function (id) {
    /* opens the Vessels page at that tug's card (not the edit form — nothing can be changed by accident) */
    var v = L('vessels').filter(function (x) { return x.id === id; })[0]; if (!v) return;
    document.body.classList.add('tw-slide-page'); setTimeout(function () { document.body.classList.remove('tw-slide-page'); }, 700);
    try { go('vessels'); } catch (e) {}
    var tries = 0; (function find() {
      var pg = document.getElementById('p-vessels'), hit = null, nm = String(v.name).toUpperCase();
      if (pg) [].some.call(pg.querySelectorAll('[data-vid], [data-id], .data-card, .tw-tc, .vcard, .vessel-card, tr'), function (el) { if (el.getAttribute('data-vid') === id || el.getAttribute('data-id') === id || (el.children.length && String(el.textContent || '').toUpperCase().indexOf(nm) >= 0 && el.getBoundingClientRect().height < 700)) { hit = el; return true; } return false; });
      if (!hit && ++tries < 12) return setTimeout(find, 150);
      if (!hit) return;
      try { hit.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { hit.scrollIntoView(); }
      hit.classList.remove('tw-fs-spot'); void hit.offsetWidth; hit.classList.add('tw-fs-spot'); setTimeout(function () { hit.classList.remove('tw-fs-spot'); }, 2200);
    })();
  };

  /* rename the menu item, title, search entry and the Dashboard shortcut */
  function relabel() {
    try { PAGE_TITLES['fleet-map'] = 'Fleet status'; PAGE_HOOKS['fleet-map'] = 'twRenderFleetMap'; } catch (e) {}
    document.querySelectorAll('.nav-item[data-page="fleet-map"]').forEach(function (n) {
      if (n.getAttribute('data-tw-orig') && n.getAttribute('data-tw-orig') !== 'Fleet status') n.setAttribute('data-tw-orig', 'Fleet status');
      if (!/Fleet status/.test(n.textContent)) { var ic = n.querySelector('.tw-nemo'); n.textContent = ''; if (ic) { ic.textContent = '🚢'; n.appendChild(ic); n.appendChild(document.createTextNode(' Fleet status')); } else n.textContent = 'Fleet status'; }
      var e2 = n.querySelector('.tw-nemo'); if (e2 && e2.textContent !== '🚢') e2.textContent = '🚢';
    });
    document.querySelectorAll('button[onclick*="go(\'fleet-map\')"]').forEach(function (b) { if (b.textContent !== '🚢 Fleet status') b.textContent = '🚢 Fleet status'; });
    try { if (typeof SYSTEM_SEARCH_PAGES !== 'undefined') SYSTEM_SEARCH_PAGES.forEach(function (x) { if (x.page === 'fleet-map') { x.name = 'Fleet status'; x.icon = '🚢'; x.keywords = 'fleet status where tugs port jetty working off hire breakdown last update next due'; } }); } catch (e) {}
  }
  try { TWUI.ensure('fleet-status-label', relabel); } catch (e) {}
  setTimeout(relabel, 1500);

  var st = document.createElement('style');
  st.textContent = '.tw-fs-sum{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}.tw-fs-chip{display:inline-block;font-size:12px;font-weight:600;padding:3px 9px;border-radius:999px;background:var(--bg2,#f1f5f9);white-space:nowrap}'
    + '.tw-fs-work{background:#dcfce7;color:#166534}.tw-fs-port{background:#dbeafe;color:#1e40af}.tw-fs-off{background:#ffedd5;color:#9a3412}.tw-fs-down{background:#fee2e2;color:#991b1b}.tw-fs-stale{background:#fee2e2;color:#991b1b}'
    + '.tw-fs-row{animation:twFsIn .32s ease-out backwards}@keyframes twFsIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}'
    + '.tw-fs-chg>td{animation:twFsChg 1.6s ease-out .3s}.tw-fs-chg-work>td{--fc:#bbf7d0}.tw-fs-chg-port>td{--fc:#bfdbfe}.tw-fs-chg-off>td{--fc:#fed7aa}.tw-fs-chg-down>td{--fc:#fecaca}@keyframes twFsChg{0%{background:var(--fc)}100%{background:transparent}}'
    + 'body.tw-slide-page #p-vessels.on{animation:twSlideIn .3s cubic-bezier(.2,.8,.2,1)}.tw-fs-spot{outline:3px solid #2563eb;outline-offset:3px;border-radius:14px;animation:twSpot 2s ease-out}@keyframes twSpot{0%{box-shadow:0 0 0 0 rgba(37,99,235,.45)}40%{box-shadow:0 0 0 10px rgba(37,99,235,0)}100%{box-shadow:none}}@keyframes twSlideIn{from{opacity:.4;transform:translateX(40px)}to{opacity:1;transform:none}}'
    + '@media (prefers-reduced-motion: reduce){.tw-fs-row,.tw-fs-chg>td,body.tw-slide-page #p-vessels.on,.tw-fs-spot{animation:none!important}}'
    + '.tw-fs td{vertical-align:top}.tw-fs-old{color:var(--err,#dc2626);font-weight:700}.tw-fs-old small{font-weight:400}'
    + '[data-theme=dark] .tw-fs-work{background:#14532d;color:#bbf7d0}[data-theme=dark] .tw-fs-port{background:#1e3a8a;color:#bfdbfe}[data-theme=dark] .tw-fs-off{background:#7c2d12;color:#fed7aa}[data-theme=dark] .tw-fs-down,[data-theme=dark] .tw-fs-stale{background:#7f1d1d;color:#fecaca}';
  document.head.appendChild(st);
})();
