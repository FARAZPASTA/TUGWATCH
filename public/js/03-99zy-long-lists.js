/* ═══════════════════════════════════════════════════════════════════════
   ⚡ Long lists (9.99.28)
   A page with a very long table (fuel logs, certificates, materials …) used to
   lay out and draw every row before showing anything. Now:
   • tables with more than 250 rows show the first 150 straight away; the rest
     appear as you scroll down (150 at a time), or all at once with "Show all";
     typing in the page's own search box shows all rows so nothing is missed.
     This happens before the page is drawn, so the first view is quick.
   • pages with many cards let the browser skip drawing cards that are off
     screen (content-visibility), and draw them when you scroll to them.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var LIMIT = 100, FIRST = 50, STEP = 100;   /* 9.99.44: was 250/150 — the rest now fills in quietly (see fill), so the first view can be much smaller */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (ents) {
    ents.forEach(function (en) { if (en.isIntersecting) more(en.target.__tb, STEP); });
  }, { rootMargin: '2000px 0px' }) : null;

  /* also checked on every scroll (some browsers/containers don't report the end row reliably) */
  var ACTIVE = new Set(), ck = 0;
  function check() { ck = 0; ACTIVE.forEach(function (tr) { if (!tr.isConnected) { ACTIVE.delete(tr); return; } var r = tr.getBoundingClientRect(); if (r.height && r.top < window.innerHeight + 2000) more(tr.__tb, STEP * 2); }); }
  document.addEventListener('scroll', function () { if (!ck && ACTIVE.size) ck = requestAnimationFrame(check); }, { capture: true, passive: true });
  function rows(tb) { return tb.rows; }
  function more(tb, n) {
    if (!tb || !tb.__lh) return;
    var R = rows(tb), shown = 0, i;
    for (i = 0; i < R.length && shown < n; i++) if (R[i].classList.contains('tw-lh')) { R[i].classList.remove('tw-lh'); shown++; }
    var left = 0; for (i = 0; i < R.length; i++) if (R[i].classList.contains('tw-lh')) left++;
    var s = tb.__lhRow;
    if (!left) { if (s) { if (io) io.unobserve(s); ACTIVE.delete(s); s.remove(); } tb.__lh = false; tb.__lhRow = null; return; }
    if (s) { tb.appendChild(s); s.querySelector('b').textContent = (R.length - left - 1) + ' of ' + (R.length - 1); }
  }
  function all(tb) { more(tb, 1e9); }
  /* 9.99.44: the rest of the rows are added a little at a time while you're not doing anything, so a fast scroll never
     reaches an empty part of the list */
  var idle = window.requestIdleCallback || function (f) { return setTimeout(function () { f({ timeRemaining: function () { return 8; } }); }, 40); };
  function fill(tb) {
    idle(function (d) {
      if (!tb.__lh || !tb.isConnected) return;
      var p = tb.closest('.page'); if (p && !p.classList.contains('on')) return setTimeout(function () { fill(tb); }, 800);
      do { more(tb, 60); } while (tb.__lh && d.timeRemaining() > 6);
      if (tb.__lh) fill(tb);
    }, { timeout: 400 });
  }
  window.__twLL = { more: function (tb, n) { return more(tb, n); }, check: function () { return check(); }, size: function () { return ACTIVE.size; } };
  window.twShowAllRows = function (btn) { var tb = btn.closest('tbody'); if (tb) all(tb); };

  function trim(tb) {
    if (tb.__lh || tb.__lhBusy) return;
    var R = rows(tb), n = R.length; if (n <= LIMIT) return;
    if (tb.closest('.overlay, #tw-dc, .modal')) return;   /* not inside pop-up windows */
    tb.__lhBusy = true;
    for (var i = FIRST; i < n; i++) R[i].classList.add('tw-lh');
    var cols = 1; try { cols = Math.max(1, (tb.parentNode.tHead && tb.parentNode.tHead.rows[0] ? tb.parentNode.tHead.rows[0].cells.length : R[0].cells.length)); } catch (e) {}
    var tr = document.createElement('tr'); tr.className = 'tw-lh-more';
    tr.innerHTML = '<td colspan="' + cols + '"><span>Showing <b>' + FIRST + ' of ' + n + '</b> — more appear as you scroll</span> <button type="button" class="btn btn-ghost btn-sm" onclick="twShowAllRows(this)">Show all</button></td>';
    tr.__tb = tb; tb.appendChild(tr); tb.__lhRow = tr; tb.__lh = true;
    if (io) io.observe(tr); ACTIVE.add(tr); setTimeout(check, 50);
    fill(tb);
    tb.__lhBusy = false;
  }

  /* runs as soon as a page puts rows in — before the browser draws them */
  function scan(node) {
    if (!node || node.nodeType !== 1) return;
    if (node.tagName === 'TBODY') return trim(node);
    if (node.tagName === 'TR') { var tb = node.parentNode; if (tb && tb.tagName === 'TBODY' && !tb.__lh) trim(tb); return; }
    if (node.getElementsByTagName) { var T = node.getElementsByTagName('tbody'); for (var i = 0; i < T.length; i++) trim(T[i]); }
  }
  function start() {
    var c = document.getElementById('content'); if (!c) return setTimeout(start, 500);
    new MutationObserver(function (recs) {
      var seen = new Set();
      for (var i = 0; i < recs.length; i++) {
        var r = recs[i]; if (r.type !== 'childList' || !r.addedNodes.length) continue;
        var t = r.target; if (t.tagName === 'TBODY') { if (!seen.has(t)) { seen.add(t); if (t.__lh && t.__lhRow && !t.contains(t.__lhRow)) { t.__lh = false; } trim(t); } continue; }
        for (var j = 0; j < r.addedNodes.length; j++) scan(r.addedNodes[j]);
      }
    }).observe(c, { childList: true, subtree: true });
    scan(c);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  /* searching or filtering on a page: show everything so no match is hidden */
  ['input', 'change'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var p = e.target && e.target.closest && e.target.closest('.page.on'); if (!p || e.target.closest('tr')) return;
      if (!/^(INPUT|SELECT)$/.test(e.target.tagName)) return;
      p.querySelectorAll('tbody').forEach(function (tb) { if (tb.__lh) all(tb); });
    }, true);
  });
  /* printing or exporting the page: everything */
  window.addEventListener('beforeprint', function () { document.querySelectorAll('#content tbody').forEach(function (tb) { if (tb.__lh) all(tb); }); });

  /* card pages: skip drawing cards that are off screen */
  try { TWUI.ensure('tw-cv', function () {
    var p = document.querySelector('.page.on'); if (!p || p.__cv) return;
    var C = p.querySelectorAll('.data-card'); if (C.length < 150) return;   /* 9.99.44: was 40 — skipped cards showed blank for a moment on a fast scroll */
    p.__cv = 1; p.classList.add('tw-cv');
  }); } catch (e) {}

  var st = document.createElement('style');
  st.textContent = 'tr.tw-lh{display:none!important}tr.tw-lh-more td{text-align:center;padding:12px!important;color:var(--t3);font-size:13px;background:color-mix(in srgb,var(--accent) 5%,transparent)}tr.tw-lh-more .btn{margin-left:8px}'
    + '.page.tw-cv .data-card{content-visibility:auto;contain-intrinsic-size:auto 140px}'
    + '@media print{tr.tw-lh{display:table-row!important}tr.tw-lh-more{display:none!important}}';
  document.head.appendChild(st);
})();
