/* ═══════════════════════════════════════════════════════════════════════
   10.0 clean-up · part 1 — ONE place that finishes the vessel cards
   Before: nine separate add-ons each wrapped renderVessels/toggleVC or ran
   their own timer (every 0.7–2 s) to add chips, buttons and tabs to the
   vessel cards, all unaware of each other.
   Now: each add-on registers one small “finisher” here:
       TWCard.use(name, fn(card, v, ctx), { on: 'render' | 'always' })
   and they run in a fixed order, once:
     • right after the vessel list or a card is drawn (renderVessels/toggleVC);
     • when data changes while the Vessels page is open (only 'always' ones);
     • when the Vessels page is opened.
   No timers. TWBus is a tiny shared signal: TWBus.emit('data') is sent by
   the save/sync code (03-99z4) whenever data really changes.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  /* count repeating timers (for ⏱ Speed check) */
  (function () { var live = window.__twLiveIv = new Set(), si = window.__twSI = window.setInterval, ci = window.__twCI = window.clearInterval;
    window.setInterval = function () { var id = si.apply(this, arguments); live.add(id); return id; };
    window.clearInterval = function (id) { live.delete(id); return ci.apply(this, arguments); }; })();
  /* ── tiny signal bus ── */
  var H = {};
  window.TWBus = {
    on: function (ev, fn) { (H[ev] = H[ev] || []).push(fn); },
    emit: function (ev, a) { (H[ev] || []).slice().forEach(function (fn) { try { fn(a); } catch (e) { console.warn('TWBus ' + ev, e); } }); }
  };

  var FIN = [], STATS = { runs: 0, ms: 0, last: 0 };
  function vById() { var m = {}; ((window.DB && DB.vessels) || []).forEach(function (v) { if (v && v.id) m[v.id] = v; }); return m; }
  function onPage() { var p = document.getElementById('p-vessels'); return !!(p && p.classList.contains('on')); }
  function run(kind) {
    if (!window.DB) return; var t0 = performance.now(), V = vById();
    var cards = document.querySelectorAll('.vacc[id^="vc-"]');
    var ctx = { kind: kind, boss: !!(window.CU && (CU.role === 'master' || CU.role === 'admin')), master: !!(window.CU && CU.role === 'master') };
    [].forEach.call(cards, function (card) {
      var v = V[card.id.slice(3)]; if (!v) return;
      ctx.open = !!card.querySelector('.vacc-body'); ctx.hdr = card.querySelector('.vacc-hdr-r');
      FIN.forEach(function (f) {
        if (kind === 'data' && f.on === 'render') return;
        try { f.fn(card, v, ctx); } catch (e) { console.warn('vessel card · ' + f.name, e); }
      });
    });
    PAGE.forEach(function (f) { try { f.fn(ctx); } catch (e) { console.warn('vessels page · ' + f.name, e); } });
    STATS.runs++; STATS.last = Math.round(performance.now() - t0); STATS.ms += STATS.last;
  }
  var PAGE = [];
  window.TWCard = {
    /* a finisher for every vessel card */
    use: function (name, fn, opt) { FIN = FIN.filter(function (f) { return f.name !== name; }); FIN.push({ name: name, fn: fn, on: (opt && opt.on) || 'always' }); if (onPage()) schedule('render'); },
    /* something for the Vessels page as a whole (header buttons…) */
    page: function (name, fn) { PAGE = PAGE.filter(function (f) { return f.name !== name; }); PAGE.push({ name: name, fn: fn }); },
    run: function (kind) { run(kind || 'render'); },
    list: function () { return FIN.map(function (f) { return f.name + (f.on === 'render' ? ' (on draw)' : ''); }); },
    stats: function () { return { finishers: FIN.length, pageParts: PAGE.length, runs: STATS.runs, lastMs: STATS.last, totalMs: Math.round(STATS.ms) }; }
  };
  var tm = null, pend = null;
  function schedule(kind) { if (pend !== 'render') pend = kind; if (tm) return; tm = setTimeout(function () { tm = null; var k = pend; pend = null; if (onPage() || k === 'render') run(k); }, kind === 'render' ? 0 : 250); }
  TWBus.on('data', function () { if (onPage()) schedule('data'); });
  TWBus.on('page', function (p) { if (p === 'vessels') schedule('render'); });

  /* the one wrapper around the vessel list and card toggling */
  function hook() {
    ['renderVessels', 'toggleVC'].forEach(function (fn) {
      var o = window[fn]; if (typeof o !== 'function' || o.__twCard) return;
      var w = function () { var r = o.apply(this, arguments); try { run('render'); } catch (e) { console.warn('TWCard', e); } return r; };
      w.__twCard = 1; Object.keys(o).forEach(function (k) { w[k] = o[k]; });
      window[fn] = w; try { if (fn === 'renderVessels') renderVessels = w; else toggleVC = w; } catch (e) {}
    });
  }
  hook();
  window.__twCardHook = hook;
  /* ═════════ which data each page shows (fixes pages redrawing on unrelated changes) ═════════
     Every top-level list in DB gets a light “reading” marker: while a page draws (and for 1.5 s
     after, for parts drawn a moment later) we note which lists it reads. When data arrives from
     the cloud, the open page is redrawn only if one of ITS lists changed. Lists we cannot tell
     about (new ones, or a page we have not seen draw yet) still redraw as before. */
  var TRACK = null, DEPS = {}, STORE = {};
  function instrument() {
    var D = window.DB; if (!D || typeof D !== 'object') return;
    if (D.__twInst !== STORE) { STORE = {}; try { Object.defineProperty(D, '__twInst', { value: STORE, configurable: true, enumerable: false, writable: true }); } catch (e) { return; } }
    Object.keys(D).forEach(function (k) {
      var d = Object.getOwnPropertyDescriptor(D, k); if (!d || d.get || !d.configurable) return;
      STORE[k] = d.value;
      try { Object.defineProperty(D, k, { enumerable: true, configurable: true, get: function () { if (TRACK) TRACK.add(k); return STORE[k]; }, set: function (v) { STORE[k] = v; } }); } catch (e) {}
    });
  }
  window.__twInstrument = instrument;
  setInterval(instrument, 3000);
  /* parts a page draws a moment later (setTimeout / requestAnimationFrame started while it draws) count as the page too */
  (function () {
    var st0 = window.setTimeout, raf0 = window.requestAnimationFrame;
    window.setTimeout = function (f) { if (TRACK && typeof f === 'function') { var tk = TRACK, g = f; arguments[0] = function () { var p = TRACK; TRACK = tk; try { return g.apply(this, arguments); } finally { TRACK = p; } }; } return st0.apply(this, arguments); };
    if (raf0) window.requestAnimationFrame = function (f) { if (TRACK && typeof f === 'function') { var tk = TRACK, g = f; return raf0.call(window, function (t) { var p = TRACK; TRACK = tk; try { return g(t); } finally { TRACK = p; } }); } return raf0.apply(window, arguments); };
  })();
  function track(page, fn) {
    instrument();
    var set = DEPS[page] && DEPS[page].__fresh ? DEPS[page] : new Set(), prev = TRACK; set.__fresh = 1; DEPS[page] = set; TRACK = set;
    try { return fn(); } finally { TRACK = prev || null; }
  }
  window.twPageDeps = function (p) { return DEPS[p] ? Array.from(DEPS[p]) : null; };
  /* asked by the sync code before it redraws the open page */
  window.twPageNeedsRedraw = function (page, cols) {
    if (!cols || !cols.length || !DEPS[page]) return true;
    var D = window.DB || {}, inst = D.__twInst || {};
    return cols.some(function (c) { return !(c in inst) || DEPS[page].has(c); });
  };
  window.twTrackRender = track;

  /* sync activity: which lists change in the cloud, how often (Master controls shows it; a list that
     changes all the time is reported once a day as a problem, with its name) */
  var ACT = window.__twSyncAct = {};
  window.twSyncSeen = function (col) {
    var now = Date.now(), a = ACT[col] = ACT[col] || []; a.push(now); while (a.length && now - a[0] > 120000) a.shift();
    if (a.length >= 20 && window.DB && window.CU) {
      var key = 'twBusyCol_' + col + '_' + new Date().toISOString().slice(0, 10);
      try { if (localStorage.getItem(key)) return; localStorage.setItem(key, '1'); } catch (e) { return; }
      var R = DB.problemReports = Array.isArray(DB.problemReports) ? DB.problemReports : [];
      R.push({ id: '_' + Math.random().toString(36).slice(2, 10), at: new Date().toISOString(), by: (CU.name || CU.username || ''), what: 'Data “' + col + '” changed in the cloud ' + a.length + ' times in 2 minutes (pages may blink)', auto: 1, status: 'Open', files: [], tech: ['Version: ' + (window.TW_APP_VERSION || '?'), 'Page: ' + ((document.querySelector('.page.on') || {}).id || ''), 'List: ' + col] });
      try { saveDB(); TWSync.syncNow(['problemReports']); } catch (e) {}
    }
  };

  /* ═════════ TWUI.ensure — “add my button / hint when its page or form is on screen” ═════════
     Many add-ons used a timer (every 0.7–2.5 s, forever) just to check whether their button or hint
     was still there. Now they register here and are run together only when something happened:
     a page opened, a form/window opened or its content changed, data changed, or someone typed. */
  var ENS = [], ensT = null, ensRunning = false, mo = null;
  /* 9.99.31: before a page is shown only the quick add-ons run; any that has taken over 12 ms runs just after the page is on screen */
  function ensRun(light) {
    ensT = null; if (!window.DB) return; ensRunning = true;
    var T = window.__twEnsT || (window.__twEnsT = {}), late = false;
    for (var i = 0; i < ENS.length; i++) { if (light === true) { var q = T[ENS[i].name]; if (q && q[0] && (q[1] / q[0] > 6 || q[2] > 12)) { late = true; continue; } } var t0 = performance.now(); try { ENS[i].fn(); } catch (e) { if (!ENS[i].err) { ENS[i].err = 1; console.warn('TWUI · ' + ENS[i].name, e); } } var dt = performance.now() - t0, k = ENS[i].name, r = T[k] || (T[k] = [0, 0, 0]); r[0]++; r[1] += dt; if (dt > r[2]) r[2] = dt; }
    ensRunning = false; if (mo) mo.takeRecords();   /* our own changes do not trigger another round */
    if (late) (window.requestAnimationFrame || setTimeout)(function () { setTimeout(function () { ensRun(); }, 0); });
  }
  var pageAt = 0, fastN = 0; try { TWBus.on('page', function () { pageAt = Date.now(); fastN = 0; }); } catch (e) {}
  function ensSoon(ms) { if (ensT) return; if (Date.now() - pageAt < 1500 && fastN < 2 && window.requestAnimationFrame) { fastN++; ensT = -1; requestAnimationFrame(function () { if (ensT === -1) ensRun(true); }); return; } ensT = setTimeout(ensRun, ms == null ? 120 : ms); }   /* 9.99.29: just after a page change, finish before the next paint so nothing jumps */
  window.TWUI = {
    ensure: function (name, fn) { ENS = ENS.filter(function (x) { return x.name !== name; }); ENS.push({ name: name, fn: fn }); ensSoon(400); },
    now: function () { ensRun(); },
    list: function () { return ENS.map(function (x) { return x.name; }); }
  };
  function startObs() {
    if (mo || !document.body) return;
    mo = new MutationObserver(function (recs) {
      if (ensRunning) return;
      for (var i = 0; i < recs.length; i++) { var t = recs[i].target; if (t && t.closest && t.closest('#fleet-live-ticker-bar,.tw-toast,#toast,#tw-clock,.tw-clock,#clock-time,#clock-date,#live-clock,#tw-mob-alert')) continue; ensSoon(); return; }
    });
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  }
  if (document.body) startObs(); else document.addEventListener('DOMContentLoaded', startObs);
  ['input', 'change'].forEach(function (ev) { document.addEventListener(ev, function () { ensSoon(200); }, true); });
  TWBus.on('page', function () { if (ensT && ensT !== -1) { clearTimeout(ensT); } ensT = null; Promise.resolve().then(function () { if (!ensT) ensRun(true); }); });   /* 9.99.29: finish the page before it is shown — adding columns/filters after it showed made the page jump */
  TWBus.on('data', function () { ensSoon(250); });
  setInterval(function () { if (!document.hidden) ensSoon(0); }, 30000);   /* safety net: once every 30 s */

  /* tell everyone when a page opens */
  window.addEventListener('load', function () {
    var o = window.showPage; if (typeof o !== 'function' || o.__twBus) return;
    var w = function (p) { var self = this, args = arguments, r = track(String(p || ''), function () { return o.apply(self, args); }); try { TWBus.emit('page', p); } catch (e) {} return r; };
    w.__twBus = 1; Object.keys(o).forEach(function (k) { w[k] = o[k]; }); window.showPage = w; try { showPage = w; } catch (e) {}
  });
})();
