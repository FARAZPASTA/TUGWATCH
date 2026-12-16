/* ═══════════════════════════════════════════════════════════════════════
   9.68.2 — Access for a user, step 2 (sections × View / Add / Edit / Delete /
   Upload / Open files): clear "select" controls.
   • ☑ Select all · ☐ Clear all · 👁 View only (everything) buttons
   • a tick box at the start of every row (whole row)
   • a tick box under every column heading (whole column)
   • a tick box on every group line (Fleet, Operations …) for that group
   A box shows ▣ when only some are ticked. The list keeps its scroll position.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function acts() { return (typeof TW_ACC_ACTIONS !== 'undefined' ? TW_ACC_ACTIONS : [['v'], ['a'], ['e'], ['d'], ['u'], ['f']]).map(function (a) { return a[0]; }); }
  function W() { return window.__twAccW; }
  function mods() { try { return twAccModules(); } catch (e) { return []; } }
  function has(p, a) { var r = W().data.pages[p]; return !!(r && r[a]); }
  function set(p, a, on) {
    var pages = W().data.pages, r = pages[p] = pages[p] || {};
    if (on) { r[a] = 1; if (a !== 'v') r.v = 1; }
    else { delete r[a]; if (a === 'v') { acts().forEach(function (x) { delete r[x]; }); } }
  }
  function state(cells) { var n = cells.filter(function (c) { return has(c[0], c[1]); }).length; return n === 0 ? 0 : n === cells.length ? 2 : 1; }
  function toggle(cells) { var on = state(cells) !== 2; cells.forEach(function (c) { set(c[0], c[1], on); }); }
  function cellsOf(list, actions) { var out = []; list.forEach(function (md) { actions.forEach(function (a) { out.push([md.page, a]); }); }); return out; }
  function redraw() {
    var box = document.querySelector('#tw-accw .tw-acc-grid'), sc = box && box.parentNode ? box.parentNode.scrollTop : 0;
    twAccessWizard(W().user, 2);
    var nb = document.querySelector('#tw-accw .tw-acc-grid'); if (nb && nb.parentNode) nb.parentNode.scrollTop = sc;
  }
  function cb(st, title, fn) {
    var c = document.createElement('input'); c.type = 'checkbox'; c.className = 'tw-acc-all'; c.title = title;
    c.checked = st === 2; c.indeterminate = st === 1; c.style.cssText = 'width:16px;height:16px;cursor:pointer;accent-color:#2563eb';
    c.addEventListener('click', function (e) { e.stopPropagation(); fn(); redraw(); });
    return c;
  }
  function enhance() {
    var w = W(); if (!w || w.step !== 2) return;
    var t = document.querySelector('#tw-accw .tw-acc-grid'); if (!t || t.dataset.twAll) return; t.dataset.twAll = 1;
    t.addEventListener('change', function (e) { if (e.target && e.target.matches('input[data-p]')) setTimeout(redraw, 0); });
    var A = acts(), M = mods(), bySec = {};
    M.forEach(function (md) { (bySec[md.sec] = bySec[md.sec] || []).push(md); });
    /* toolbar */
    var bar = document.createElement('div'); bar.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin:0 0 8px';
    [['☑ Select all', function () { cellsOf(M, A).forEach(function (c) { set(c[0], c[1], true); }); }],
     ['☐ Clear all', function () { M.forEach(function (md) { delete w.data.pages[md.page]; }); }],
     ['👁 View only (everything)', function () { M.forEach(function (md) { w.data.pages[md.page] = { v: 1 }; }); }],
     ['👁📂 View + open files', function () { M.forEach(function (md) { w.data.pages[md.page] = { v: 1, f: 1 }; }); }]].forEach(function (b) {
      var x = document.createElement('button'); x.type = 'button'; x.className = 'btn btn-outline btn-sm tw-ro-ok'; x.textContent = b[0];
      x.onclick = function () { b[1](); redraw(); }; bar.appendChild(x);
    });
    t.parentNode.parentNode.insertBefore(bar, t.parentNode);
    var rows = [].slice.call(t.rows);
    /* header: an empty corner + a column of "whole row" boxes */
    var h = rows[0]; var th = document.createElement('th'); th.style.width = '34px'; th.textContent = 'All'; th.style.fontSize = '10px'; h.insertBefore(th, h.firstChild);
    /* a second header line with one box per column */
    var colRow = t.insertRow(1); colRow.className = 'tw-acc-colrow';
    var c0 = colRow.insertCell(0); c0.appendChild(cb(state(cellsOf(M, A)), 'Everything', function () { toggle(cellsOf(M, A)); }));
    var c1 = colRow.insertCell(1); c1.innerHTML = '<span style="font-size:11px;color:var(--t3)">Whole column ↓</span>'; c1.style.textAlign = 'left';
    A.forEach(function (a, i) { var c = colRow.insertCell(i + 2); c.style.textAlign = 'center'; c.appendChild(cb(state(cellsOf(M, [a])), 'Whole column', function () { toggle(cellsOf(M, [a])); })); });
    colRow.style.background = 'var(--bg2,#f8fafc)';
    /* body rows */
    rows.slice(1).forEach(function (r) {
      if (r.classList.contains('sec')) {
        var name = (r.textContent || '').trim(), list = bySec[name] || [];
        var td0 = r.insertCell(0); td0.appendChild(cb(state(cellsOf(list, A)), 'Whole group: ' + name, function () { toggle(cellsOf(list, A)); }));
        if (r.cells[1]) r.cells[1].colSpan = A.length + 1;
        return;
      }
      var inp = r.querySelector('input[data-p]'); if (!inp) return; var p = inp.getAttribute('data-p');
      var md = { page: p }, td = r.insertCell(0); td.style.textAlign = 'center';
      td.appendChild(cb(state(cellsOf([md], A)), 'Whole row', function () { toggle(cellsOf([md], A)); }));
      if (r.cells[1]) r.cells[1].style.textAlign = 'left';
    });
  }
  if (typeof twAccessWizard === 'function') {
    var o = twAccessWizard;
    twAccessWizard = window.twAccessWizard = function () { var r = o.apply(this, arguments); try { enhance(); } catch (e) { console.warn('access select-all', e); } return r; };
  }
  /* the old row / column links keep the scroll position too */
  ['twAccRow', 'twAccCol'].forEach(function (fn) {
    if (typeof window[fn] !== 'function') return;
    var of = window[fn];
    window[fn] = function () { var box = document.querySelector('#tw-accw .tw-acc-grid'), sc = box ? box.parentNode.scrollTop : 0; var r = of.apply(this, arguments); var nb = document.querySelector('#tw-accw .tw-acc-grid'); if (nb) nb.parentNode.scrollTop = sc; return r; };
  });
})();
