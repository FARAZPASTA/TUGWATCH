/* ═══════════════════════════════════════════════════════════════════════
   📊 Real speed numbers, automatically (9.99.46)
   Every device quietly notes how long each page takes to appear after a
   click, and how many taps took longer than 0.3 s. Once every 10 minutes
   (and when TugWatch goes to the background) a tiny daily summary is sent
   to tugwatch_meta/speed/<person>/<device>/<day> — about 1 KB a day,
   kept 14 days. Nothing about your data is sent: only page names and times.
   Master controls → 📊 Speed this week: slowest pages, and each person's
   devices, so lag is seen where it really happens.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function day() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function me() { return window.CU ? String(CU.username || CU.name || '').toUpperCase().replace(/[.#$\/\[\]]/g, '_') : ''; }
  function dev() { var d = null; try { d = localStorage.getItem('tw_dev_id'); if (!d) { d = 'd' + Math.random().toString(36).slice(2, 9); localStorage.setItem('tw_dev_id', d); } } catch (e) { d = 'dx'; } return d; }
  function devName() { var u = navigator.userAgent; var os = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? 'Android' : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : 'device'; var br = /Edg\//.test(u) ? 'Edge' : /Firefox\//.test(u) ? 'Firefox' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : ''; return os + (br ? ' · ' + br : ''); }
  function off() { try { return DB.masterConfig && DB.masterConfig.speedNumbers === false; } catch (e) { return false; } }

  var K = 'tw_spd_day', S = null, dirty = false;
  function load() { if (S && S.d === day()) return S; try { S = JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) { S = null; } if (!S || S.d !== day()) S = { d: day(), p: {}, slow: 0, taps: 0, worst: 0 }; return S; }
  function keep() { dirty = true; try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) {} }

  /* page opens: from the click to the page on screen */
  var tClick = 0;
  document.addEventListener('pointerdown', function () { tClick = performance.now(); }, true);
  function pageOpened(p) {
    if (!p || off()) return; var t0 = tClick && performance.now() - tClick < 3000 ? tClick : performance.now();
    requestAnimationFrame(function () { setTimeout(function () {
      var ms = Math.round(performance.now() - t0); if (ms > 20000) return;
      var s = load(), r = s.p[p] = s.p[p] || [0, 0, 0]; r[0]++; r[1] += ms; r[2] = Math.max(r[2], ms); keep();
    }, 0); });
  }
  try { TWBus.on('page', pageOpened); } catch (e) {}

  /* taps that took long to answer */
  try {
    new PerformanceObserver(function (l) {
      if (off()) return; var s = load(), ch = false;
      l.getEntries().forEach(function (e) { if (!/click|pointerup|keydown|tap/.test(e.name)) return; s.taps++; ch = true; if (e.duration >= 300) s.slow++; if (e.duration > s.worst) s.worst = Math.round(e.duration); });
      if (ch) keep();
    }).observe({ type: 'event', buffered: true, durationThreshold: 104 });
  } catch (e) {}

  /* 9.99.49: freezes — the page not answering for more than 1 second (Firefox's memory clean-up shows up here) */
  var lastBeat = performance.now();
  setInterval(function () {
    var now = performance.now(), gap = now - lastBeat; lastBeat = now;
    if (document.hidden || gap < 1200 || gap > 60000 || off()) return;
    var s = load(); s.fz = (s.fz || 0) + 1; s.fzMs = (s.fzMs || 0) + Math.round(gap - 200); if (gap > (s.fzMax || 0)) s.fzMax = Math.round(gap); keep();
  }, 200);
  document.addEventListener('visibilitychange', function () { lastBeat = performance.now(); });

  /* send the day's summary */
  function send() {
    if (!dirty || off() || !window.CU || typeof FB_DB === 'undefined' || !FB_DB || !navigator.onLine) return;
    var s = load(), out = { dev: devName(), at: Date.now(), slow: s.slow, taps: s.taps, worst: s.worst, fz: s.fz || 0, fzMs: s.fzMs || 0, fzMax: s.fzMax || 0, v: window.TW_APP_VERSION || '', cores: navigator.hardwareConcurrency || 0, p: {} };
    Object.keys(s.p).forEach(function (k) { var r = s.p[k]; out.p[k.replace(/[.#$\/\[\]]/g, '_')] = [r[0], Math.round(r[1] / r[0]), r[2]]; });
    dirty = false;
    try { FB_DB.ref('tugwatch_meta/speed/' + me() + '/' + dev() + '/' + s.d).set(out).catch(function () { dirty = true; }); } catch (e) { dirty = true; }
    /* keep 14 days */
    try { if (Math.random() < 0.1) FB_DB.ref('tugwatch_meta/speed/' + me() + '/' + dev()).once('value').then(function (sn) { var v = sn.val() || {}, cut = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10); Object.keys(v).forEach(function (d) { if (d < cut) FB_DB.ref('tugwatch_meta/speed/' + me() + '/' + dev() + '/' + d).remove(); }); }).catch(function () {}); } catch (e) {}
  }
  setInterval(send, 600000);
  document.addEventListener('visibilitychange', function () { if (document.hidden) send(); });

  /* ───── Master: speed this week ───── */
  window.twSpeedWeek = function () {
    if (typeof FB_DB === 'undefined' || !FB_DB) return uiAlert('Needs the cloud connection.');
    send(); dirty = true;
    FB_DB.ref('tugwatch_meta/speed').once('value').then(function (sn) {
      var all = sn.val() || {}, cut = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10), pages = {}, people = [];
      Object.keys(all).forEach(function (u) { Object.keys(all[u] || {}).forEach(function (d) {
        var days = all[u][d] || {}, n = 0, sum = 0, slow = 0, taps = 0, worst = 0, name = '', cores = 0, fz = 0, fzMs = 0, fzMax = 0;
        Object.keys(days).forEach(function (dt) { if (dt < cut) return; var x = days[dt] || {}; name = x.dev || name; cores = x.cores || cores; slow += x.slow || 0; taps += x.taps || 0; worst = Math.max(worst, x.worst || 0); fz += x.fz || 0; fzMs += x.fzMs || 0; fzMax = Math.max(fzMax, x.fzMax || 0);
          Object.keys(x.p || {}).forEach(function (p) { var r = x.p[p]; n += r[0]; sum += r[0] * r[1]; var P = pages[p] = pages[p] || [0, 0, 0]; P[0] += r[0]; P[1] += r[0] * r[1]; P[2] = Math.max(P[2], r[2]); }); });
        if (n || taps || fz) people.push({ u: u, dev: name, cores: cores, avg: n ? Math.round(sum / n) : 0, n: n, slow: slow, taps: taps, worst: worst, fz: fz, fzMs: fzMs, fzMax: fzMax });
      }); });
      var PG = Object.keys(pages).map(function (p) { var r = pages[p]; return { p: p, n: r[0], avg: Math.round(r[1] / r[0]), max: r[2] }; }).filter(function (x) { return x.n >= 2; }).sort(function (a, b) { return b.avg - a.avg; });
      var col = function (ms) { return ms >= 800 ? 'var(--err,#dc2626)' : ms >= 350 ? 'var(--warn,#d97706)' : 'var(--ok,#15803d)'; };
      var name = function (p) { try { return (PAGE_TITLES && PAGE_TITLES[p]) || p; } catch (e) { return p; } };
      var h = '<div style="font-size:12.5px;color:var(--t3);margin-bottom:10px">Last 7 days, from everyone\'s real use. Green under 0.35 s · amber under 0.8 s · red slower.</div>'
        + '<b>Slowest pages</b><table class="tbl" style="width:100%;margin:6px 0 14px"><tr><th>Page</th><th>Opened</th><th>Usually</th><th>Slowest</th></tr>'
        + (PG.slice(0, 12).map(function (x) { return '<tr><td>' + E(name(x.p)) + '</td><td>' + x.n + '×</td><td style="color:' + col(x.avg) + ';font-weight:700">' + (x.avg / 1000).toFixed(2) + ' s</td><td>' + (x.max / 1000).toFixed(1) + ' s</td></tr>'; }).join('') || '<tr><td colspan="4">No numbers yet — they arrive as people use TugWatch.</td></tr>') + '</table>'
        + '<b>People & devices</b><table class="tbl" style="width:100%;margin-top:6px"><tr><th>Who</th><th>Device</th><th>Page opens</th><th>Slow taps</th><th>Freezes over 1 s</th></tr>'
        + (people.sort(function (a, b) { return b.avg - a.avg; }).map(function (x) { return '<tr><td>' + E(x.u) + '</td><td>' + E(x.dev) + (x.cores ? ' <small>(' + x.cores + ' cores)</small>' : '') + '</td><td style="color:' + col(x.avg) + ';font-weight:700">' + (x.avg / 1000).toFixed(2) + ' s</td><td>' + x.slow + ' of ' + x.taps + '</td><td style="color:' + (x.fz ? col(x.fzMax) : 'inherit') + '">' + (x.fz ? x.fz + '× · longest ' + (x.fzMax / 1000).toFixed(1) + ' s' : 'none') + '</td></tr>'; }).join('') || '<tr><td colspan="5">—</td></tr>') + '</table>';
      var o = $i('tw-spdw'); if (o) o.remove();
      o = document.createElement('div'); o.id = 'tw-spdw'; o.className = 'overlay on';
      o.innerHTML = '<div class="modal" style="max-width:720px"><div class="modal-hdr"><div class="modal-title">📊 Speed this week</div><button class="modal-close" onclick="document.getElementById(\'tw-spdw\').remove()">✕</button></div><div class="modal-body">' + h + '</div></div>';
      o.onclick = function (e) { if (e.target === o) o.remove(); };
      document.body.appendChild(o);
    }).catch(function (e) { uiAlert('Could not read the speed numbers: ' + (e && e.message || e)); });
  };
  try { TWUI.ensure('spd-week-btn', function () { var l = document.querySelector('#p-master-controls.on .tw-mc-links'); if (!l || l.querySelector('.tw-spdw-btn')) return; l.insertAdjacentHTML('afterbegin', '<button class="tw-mc-l tw-spdw-btn" onclick="twSpeedWeek()"><span>📊</span>Speed this week</button>'); }); } catch (e) {}
})();
