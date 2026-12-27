/* ═══════════════════════════════════════════════════════════════════════
   📝 Daily tug report — fills in more by itself (9.99.46)
   Already filled before: opening diesel (yesterday's closing), closing
   diesel (worked out), crew on board, location (open port call).
   Now also:
   • Diesel received — from the bunker receipts of that tug and day
   • Hour meters — last reading + the hours run (from the start/stop
     times you type); still yours to change
   • Job — from the Trip Register entries of that tug and day
     (ship assisted, agent, purpose, route), and then the "also put this
     job in the Trip register" box is unticked so nothing is entered twice
   • "📋 Same as yesterday" — copies yesterday's job and times
   Anything you type yourself is never overwritten.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function num(x) { var v = parseFloat(String(x == null ? '' : x).replace(/,/g, '')); return isNaN(v) ? null : v; }
  function L(k) { return (window.DB && Array.isArray(DB[k]) ? DB[k] : []).filter(Boolean); }
  function set(id, v) { var e = $i(id); if (!e || e.dataset.twMine || (e.value && e.value !== '0')) return false; e.value = v; e.dataset.twAuto = 1; e.dispatchEvent(new Event('input', { bubbles: true })); return true; }
  function mineWatch(id) { var e = $i(id); if (!e || e.__twW) return; e.__twW = 1; e.addEventListener('input', function (ev) { if (ev.isTrusted) { e.dataset.twMine = e.value ? 1 : ''; } }); }
  function t5(s) { s = String(s || '').trim().replace(/[.;]/, ':'); var m = s.match(/^(\d{1,2}):?(\d{2})$/); return m && +m[1] < 25 && +m[2] < 60 ? (+m[1]) * 60 + (+m[2]) : null; }
  function hoursRun(k) {
    var mins = 0;
    for (var i = 0; i < 2; i++) {
      var a = t5((document.querySelector('[data-t="' + k + 's' + i + '"]') || {}).value), b = t5((document.querySelector('[data-t="' + k + 'e' + i + '"]') || {}).value);
      if (a != null && b != null) mins += b >= a ? b - a : b + 1440 - a;
    }
    return mins / 60;
  }
  function vid() { return ($i('dr-v') || {}).value; }
  function date() { return ($i('dr-d') || {}).value; }

  function fill() {
    var p = $i('p-daily-report'); if (!p || !$i('dr-v')) return;
    var v = vid(), d = date(); if (!v || !d) return;
    ['dr-recv', 'dr-mepr', 'dr-mesr', 'dr-dgpr', 'dr-dgsr', 'dr-assisted', 'dr-agent', 'dr-purpose', 'dr-route'].forEach(mineWatch);

    /* diesel received that day */
    var q = 0; L('bunkerReceipts').forEach(function (r) { if (r.vessel === v && r.date === d) q += num(r.qty) || 0; });
    if (q) { if (set('dr-recv', Math.round(q))) note('dr-recv', 'from the bunker receipt'); }

    /* job from the Trip Register */
    var T = L('tripRegister').filter(function (t) { return t.vid === v && t.date === d; });
    if (T.length) {
      var uniq = function (f) { var s = {}; T.forEach(function (t) { var x = String(f(t) || '').trim().toUpperCase(); if (x) s[x] = 1; }); return Object.keys(s).join(', '); };
      var any = false;
      any = set('dr-assisted', uniq(function (t) { return t.ship; })) || any;
      any = set('dr-agent', uniq(function (t) { return t.agent; })) || any;
      any = set('dr-purpose', uniq(function (t) { return t.purpose; })) || any;
      any = set('dr-route', uniq(function (t) { return t.location; })) || any;
      if (any) { var ck = $i('dr-totrip'); if (ck && !ck.dataset.twMine) ck.checked = false; note('dr-assisted', 'from the Trip Register (' + T.length + ' trip' + (T.length > 1 ? 's' : '') + ')'); }
    }
    meters();
    sameBtn();
  }

  /* hour meters = last reading + hours run */
  function meters() {
    var v = vid(), d = date(), prev = null; try { prev = window.TWEngLog ? TWEngLog.prevDay(v, d) : null; } catch (e) {}
    if (!prev) return;
    var me = hoursRun('me'), dg = hoursRun('dg');
    var put = function (id, last, h) { var e = $i(id); if (!e || e.dataset.twMine || last == null || !h) return; var nv = Math.round((last + h) * 10) / 10; if (String(e.value) !== String(nv)) { e.value = nv; e.dataset.twAuto = 1; } };
    put('dr-mepr', prev.mePr, me); put('dr-mesr', prev.meSr, me); put('dr-dgpr', prev.dgPr, dg); put('dr-dgsr', prev.dgSr, dg);
  }
  document.addEventListener('input', function (e) { var t = e.target; if (t && t.getAttribute && /^(me|dg)[se][01]$/.test(t.getAttribute('data-t') || '') && $i('p-daily-report') && $i('p-daily-report').contains(t)) meters(); }, true);

  function note(id, txt) { var e = $i(id); if (!e) return; var n = e.parentNode.querySelector('.tw-dr-auto'); if (!n) { n = document.createElement('div'); n.className = 'tw-dr-auto'; e.parentNode.appendChild(n); } n.textContent = '✨ Filled in ' + txt + ' — change it if needed'; }

  /* same as yesterday */
  function sameBtn() {
    var hdr = document.querySelector('#p-daily-report .page-hdr'); if (!hdr || $i('tw-dr-same')) return;
    var b = document.createElement('button'); b.id = 'tw-dr-same'; b.type = 'button'; b.className = 'btn btn-outline btn-sm'; b.textContent = '📋 Same as yesterday';
    b.onclick = function () {
      var v = vid(), d = date(), R = L('dailyReports').filter(function (r) { return r.vessel === v && r.date < d; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; })[0];
      if (!R) return toast('No earlier report for this tug', 'var(--warn)');
      ['route', 'purpose', 'assisted', 'agent'].forEach(function (k) { var e = $i('dr-' + k); if (e && R[k] && !e.dataset.twMine) { e.value = R[k]; } });
      ['me', 'dg'].forEach(function (k) { var P = R[k] || []; (Array.isArray(P) ? P : []).slice(0, 2).forEach(function (pr, i) { var a = document.querySelector('[data-t="' + k + 's' + i + '"]'), z = document.querySelector('[data-t="' + k + 'e' + i + '"]'); if (a && z && pr && pr.length === 2) { a.value = pr[0]; z.value = pr[1]; } }); });
      meters(); toast('📋 Copied from ' + R.date + ' — check and change what is different', 'var(--ok)');
    };
    hdr.appendChild(b);
  }

  var st = document.createElement('style');
  st.textContent = '.tw-dr-auto{font-size:11.5px;color:var(--ok,#15803d);margin-top:3px}#p-daily-report .page-hdr{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}';
  document.head.appendChild(st);

  var t = setInterval(function () {
    var f = window.twRenderDaily; if (typeof f !== 'function') return; clearInterval(t); if (f.__twFill) return;
    var w = function () { var r = f.apply(this, arguments); setTimeout(fill, 0); return r; }; w.__twFill = 1;
    Object.keys(f).forEach(function (k) { w[k] = f[k]; }); window.twRenderDaily = w;
  }, 300);
  document.addEventListener('change', function (e) { if (e.target && (e.target.id === 'dr-v' || e.target.id === 'dr-d')) setTimeout(fill, 50); }, true);
})();
