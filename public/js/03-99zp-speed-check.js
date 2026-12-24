/* ═══════════════════════════════════════════════════════════════════════
   10.0 — ⏱ Speed check (Master controls)
   Measures on THIS phone or computer, with the real data:
   • how big the data is, which lists are biggest, and how many photos /
     PDFs sit inside them (those make every save and sync heavier);
   • how long a save, a sync check, the alerts list and the open page take;
   • how much the app blocks the screen while nobody touches it (15 s).
   The result can be copied and sent, so the next fixes aim at the real cause.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function ms(f) { var t = performance.now(); try { f(); } catch (e) {} return Math.round(performance.now() - t); }
  function mb(n) { return (n / 1048576).toFixed(n > 10485760 ? 0 : 1) + ' MB'; }
  /* repeating timers are counted from early in the start-up (02-99) */
  var live = window.__twLiveIv || new Set(), si = window.__twSI || window.setInterval, ci = window.__twCI || window.clearInterval;

  function files(v) { var n = 0, b = 0; (function walk(x, d) { if (d > 6 || x == null) return; if (typeof x === 'string') { if (x.length > 10000 && /^data:/.test(x)) { n++; b += x.length; } return; } if (typeof x !== 'object') return; for (var k in x) if (Object.prototype.hasOwnProperty.call(x, k)) walk(x[k], d + 1); })(v, 0); return { n: n, b: b }; }

  window.twSpeedCheck = function () {
    var o = $i('tw-spd'); if (o) o.remove();
    var m = document.createElement('div'); m.id = 'tw-spd'; m.className = 'overlay on'; m.style.zIndex = 10080;
    m.innerHTML = '<div class="modal" style="max-width:720px"><div class="modal-title">⏱ Speed check</div><div class="modal-sub">Measures this device with your real data. Leave it alone for about 20 seconds — don’t click or type.</div><div id="spd-out" style="font-size:13px">⏳ Measuring…</div><div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-spd\').remove()">Close</button><button class="btn btn-outline" id="spd-copy" disabled>📋 Copy the result</button></div></div>';
    document.body.appendChild(m);
    setTimeout(run, 300);
  };
  window.__spdRun = function () { run(); };
  function run() {
    var out = $i('spd-out'); if (!out) return;
    var R = { at: new Date().toLocaleString('en-IN'), version: window.TW_APP_VERSION || '?', device: navigator.userAgent.replace(/\s+/g, ' ').slice(0, 160), cores: navigator.hardwareConcurrency || '?', memGB: navigator.deviceMemory || '?', user: (window.CU && (CU.username || CU.name)) || '' };
    /* data */
    var sizes = [], total = 0;
    Object.keys(DB).forEach(function (k) { var s = 0; try { s = JSON.stringify(DB[k]).length; } catch (e) {} total += s; var f = s > 200000 ? files(DB[k]) : { n: 0, b: 0 }; sizes.push({ k: k, s: s, n: Array.isArray(DB[k]) ? DB[k].length : (DB[k] && typeof DB[k] === 'object' ? Object.keys(DB[k]).length : 1), f: f.n, fb: f.b }); });
    sizes.sort(function (a, b) { return b.s - a.s; });
    R.dataMB = +(total / 1048576).toFixed(1); R.lists = sizes.length;
    R.filesInside = sizes.reduce(function (a, x) { return a + x.f; }, 0); R.filesMB = +(sizes.reduce(function (a, x) { return a + x.fb; }, 0) / 1048576).toFixed(1);
    R.top = sizes.slice(0, 12).map(function (x) { return x.k + ' ' + mb(x.s) + ' (' + x.n + ' items' + (x.f ? ', ' + x.f + ' files inside' : '') + ')'; });
    /* work */
    R.saveTextMs = ms(function () { JSON.stringify(DB); });
    R.syncCheckMs = ms(function () { if (window.TWSync && TWSync.hashOf) Object.keys(DB).forEach(function (k) { var v = DB[k]; if (Array.isArray(v)) v.forEach(function (x) { TWSync.hashOf(x); }); else TWSync.hashOf(v); }); });
    R.alertsMs = ms(function () { window.__twDataRev = (window.__twDataRev || 0) + 1; var p = document.querySelector('.page.on'); if (typeof twAlertItems === 'function') twAlertItems(); });
    var pg = (document.querySelector('.page.on') || {}).id || ''; pg = pg.replace(/^p-/, ''); R.page = pg;
    R.pageDrawMs = ms(function () { var h = typeof PAGE_HOOKS !== 'undefined' && PAGE_HOOKS[pg]; if (h && typeof window[h] === 'function') window[h](); });
    R.timers = live.size;
    out.innerHTML = '⏳ Measuring how the app behaves while idle (15 s)…';
    /* idle: how much the screen is blocked, and how much the page changes */
    var muts = 0, mo = new MutationObserver(function (l) { muts += l.length; }); mo.observe(document.body, { childList: true, subtree: true, attributes: true, characterData: true });
    var blocked = 0, worst = 0, last = performance.now(), iv = si.call(window, function () { var now = performance.now(), lag = now - last - 100; if (lag > 0) { blocked += lag; if (lag > worst) worst = lag; } last = now; }, 100);
    setTimeout(function () {
      ci.call(window, iv); mo.disconnect();
      R.idleBlockedMs = Math.round(blocked); R.idleWorstMs = Math.round(worst); R.idleChanges = muts;
      show(R);
    }, 15000);
  }
  function grade(v, ok, bad) { return v <= ok ? '#15803d' : v >= bad ? '#b91c1c' : '#b45309'; }
  function show(R) {
    var out = $i('spd-out'); if (!out) return;
    var row = function (l, v, unit, ok, bad, note) { return '<tr><td>' + l + '</td><td style="font-weight:800;color:' + (ok == null ? 'inherit' : grade(v, ok, bad)) + '">' + E(v) + (unit ? ' ' + unit : '') + '</td><td style="color:var(--t3);font-size:12px">' + (note || '') + '</td></tr>'; };
    out.innerHTML = '<table class="tw-lk-t">'
      + row('Data on this device', R.dataMB, 'MB', 8, 25, R.lists + ' lists')
      + row('Photos / PDFs stored inside the data', R.filesInside, 'files, ' + R.filesMB + ' MB', 20, 150, 'these slow every save and sync — moving them to file storage helps most')
      + row('Turning the data into text (each save)', R.saveTextMs, 'ms', 40, 200)
      + row('Sync check of every record', R.syncCheckMs, 'ms', 60, 300)
      + row('Building the alerts list', R.alertsMs, 'ms', 60, 300)
      + row('Drawing this page (' + E(R.page) + ')', R.pageDrawMs, 'ms', 60, 300)
      + row('Screen blocked while idle (15 s)', R.idleBlockedMs, 'ms', 150, 1000, 'worst single pause ' + R.idleWorstMs + ' ms')
      + row('Page changes while idle (15 s)', R.idleChanges, '', 300, 3000)
      + row('Repeating timers', R.timers, '', 120, 220)
      + '</table><div style="font-size:12px;color:var(--t3);margin-top:8px"><b>Biggest lists:</b> ' + R.top.map(E).join(' · ') + '</div>'
      + '<div style="font-size:11.5px;color:var(--t3);margin-top:6px">' + E(R.device) + ' · ' + R.cores + ' cores · ' + R.memGB + ' GB · ' + E(R.version) + '</div>';
    var b = $i('spd-copy'); if (b) { b.disabled = false; b.onclick = function () { var t = 'TugWatch speed check\n' + Object.keys(R).map(function (k) { return k + ': ' + (Array.isArray(R[k]) ? '\n  ' + R[k].join('\n  ') : R[k]); }).join('\n'); try { navigator.clipboard.writeText(t).then(function () { toast('Copied — paste it in the chat', 'var(--ok)'); }); } catch (e) { uiAlert(t); } }; }
    try { audit('⏱ Speed check: data ' + R.dataMB + ' MB, idle blocked ' + R.idleBlockedMs + ' ms', 'var(--accent)'); } catch (e) {}
  }
  /* button in Master controls */
  (function () { var t = setInterval(function () { if (typeof window.twRenderMasterControls !== 'function') return; clearInterval(t); var o = window.twRenderMasterControls; if (o.__spd) return;
    var w = function () { var r = o.apply(this, arguments); try { var l = document.querySelector('#p-master-controls .tw-mc-links'); if (l && !l.querySelector('.tw-spd-btn')) l.insertAdjacentHTML('afterbegin', '<button class="tw-mc-l tw-spd-btn" onclick="twSpeedCheck()"><span>⏱</span>Speed check — what makes it slow on this device</button>'); } catch (e) {} return r; };
    w.__spd = 1; Object.keys(o).forEach(function (k) { w[k] = o[k]; }); window.twRenderMasterControls = w; try { PAGE_HOOKS['master-controls'] = 'twRenderMasterControls'; } catch (e) {} }, 700); })();
})();
