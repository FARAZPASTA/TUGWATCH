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
  /* tell everyone when a page opens */
  window.addEventListener('load', function () {
    var o = window.showPage; if (typeof o !== 'function' || o.__twBus) return;
    var w = function (p) { var r = o.apply(this, arguments); try { TWBus.emit('page', p); } catch (e) {} return r; };
    w.__twBus = 1; Object.keys(o).forEach(function (k) { w[k] = o[k]; }); window.showPage = w; try { showPage = w; } catch (e) {}
  });
})();
