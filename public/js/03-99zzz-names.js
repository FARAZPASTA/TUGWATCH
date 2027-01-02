/* ═══════════════════════════════════════════════════════════════════════
   TugWatch 9.99.87 — 🧹 Name clean-up (Master)
   Finds the same agent / vessel / location / purpose written in different ways
   ("PACE MARINE", "Pace Marine", "PACE MRINE", "M.T. SEA PEARL" / "MT SEA PEARL"),
   lets the Master pick the right spelling and tick the variants, then corrects every
   record. A cloud restore point is saved first. The wrong spellings are remembered
   (masterConfig.nameAlias) so typing them later offers the right one.
   Looks in: Trip register, Fenders and fender moves, HSD daily log (vessel assisted),
   trip locations / purposes lists, Ocean Star invoices (vessel).
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function key(v) { return window.twNameKey ? twNameKey(v) : String(v || '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim(); }
  function dist(a, b, c) { return window.twNameDist ? twNameDist(a, b, c) : (a === b ? 0 : c + 1); }
  function tol(n) { return n <= 3 ? 0 : n <= 6 ? 1 : n <= 11 ? 2 : 3; }
  function arr(k) { return Array.isArray(DB[k]) ? DB[k] : []; }
  var KINDS = { agent: '🏢 Agents', vessel: '🚢 Vessels', location: '📍 Locations', purpose: '🎯 Purposes' };
  /* every place a name lives: [kind, getter list of {get, set}] */
  function spots() {
    var S = [];
    function f(kind, col, obj, field, where) { var v = obj[field]; if (v == null || String(v).trim() === '' || typeof v !== 'string') return; S.push({ kind: kind, v: v, where: where, set: function (nv) { obj[field] = nv; }, col: col }); }
    arr('tripRegister').forEach(function (t) { if (!t) return; f('agent', 'tripRegister', t, 'agent', 'Trip'); f('agent', 'tripRegister', t, 'agent2', 'Trip'); f('location', 'tripRegister', t, 'location', 'Trip'); f('purpose', 'tripRegister', t, 'purpose', 'Trip');
      if (t.sts) { f('vessel', 'tripRegister', t, 'ship1', 'Trip'); f('vessel', 'tripRegister', t, 'ship2', 'Trip'); } else f('vessel', 'tripRegister', t, 'ship', 'Trip'); });
    ['fenders', 'fenderMoves'].forEach(function (c) { arr(c).forEach(function (x) { if (!x) return; f('agent', c, x, 'agent', 'Fenders'); f('vessel', c, x, 'ship', 'Fenders'); }); });
    arr('osmsInvoices').forEach(function (x) { if (x) f('vessel', 'osmsInvoices', x, 'vessel', 'Invoice'); });
    var H = DB.hsd && typeof DB.hsd === 'object' ? DB.hsd : {};
    Object.keys(H).forEach(function (k) { var d = H[k]; (d && Array.isArray(d.trips) ? d.trips : []).forEach(function (tt) { if (tt) f('vessel', 'hsd', tt, 'assisted', 'HSD log'); }); });
    var TL = DB.tripLists && typeof DB.tripLists === 'object' ? DB.tripLists : null;
    if (TL) [['locations', 'location'], ['purposes', 'purpose']].forEach(function (p) { var L = Array.isArray(TL[p[0]]) ? TL[p[0]] : []; L.forEach(function (v, i) { if (typeof v === 'string' && v.trim()) S.push({ kind: p[1], v: v, where: 'List', set: function (nv) { L[i] = nv; }, col: 'tripLists' }); }); });
    return S;
  }
  /* group look-alike names per kind */
  function groups() {
    var S = spots(), out = [];
    Object.keys(KINDS).forEach(function (kind) {
      var by = {}; S.filter(function (s) { return s.kind === kind; }).forEach(function (s) { var v = s.v.trim(); (by[v] = by[v] || { v: v, k: key(v), n: 0, where: {} }).n++; by[v].where[s.where] = 1; });
      var names = Object.keys(by).map(function (v) { return by[v]; }).filter(function (x) { return x.k; }).sort(function (a, b) { return b.n - a.n; });
      var used = {};
      names.forEach(function (a, i) {
        if (used[a.v]) return; var g = [a];
        for (var j = i + 1; j < names.length; j++) { var b = names[j]; if (used[b.v]) continue;
          var d = window.twNameClose ? twNameClose(a.k, b.k) : (a.k === b.k ? 0 : 99);
          var close = d < 99;
          var inside = !close && a.k.length >= 5 && b.k.length >= 5 && ((' ' + b.k + ' ').indexOf(' ' + a.k + ' ') >= 0 || (' ' + a.k + ' ').indexOf(' ' + b.k + ' ') >= 0);
          if (close || inside) { b.inside = inside && !close; g.push(b); used[b.v] = 1; } }
        if (g.length > 1) { used[a.v] = 1;
          g.sort(function (x, y) { return y.n - x.n || ((y.v === y.v.toUpperCase()) - (x.v === x.v.toUpperCase())) || y.v.length - x.v.length; });
          var top = g[0]; g.forEach(function (x, j) { x.same = j > 0 && x.k === top.k; x.tie = j > 0 && x.n === top.n && !x.same; });
          out.push({ kind: kind, names: g, tie: g.some(function (x) { return x.tie; }) }); }
      });
    });
    return out;
  }
  var G = [];
  window.twNameClean = function () {
    if (!(window.CU && CU.role === 'master')) return uiAlert('Name clean-up is for the Master.');
    G = groups();
    var old = $i('tw-nc'); if (old) old.remove();
    var w = document.createElement('div'); w.id = 'tw-nc'; w.className = 'overlay on'; w.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:flex-start;justify-content:center;z-index:9000;padding:20px 10px;overflow:auto';
    var body = !G.length ? '<div style="padding:20px;text-align:center;color:var(--t3)">✅ No look-alike names found — everything is spelt one way.</div>'
      : Object.keys(KINDS).map(function (kind) { var L = G.map(function (g, i) { return [g, i]; }).filter(function (p) { return p[0].kind === kind; }); if (!L.length) return '';
        return '<div style="font-weight:800;margin:14px 0 6px">' + KINDS[kind] + ' <span style="color:var(--t3);font-weight:600">(' + L.length + ')</span></div>'
          + L.map(function (p) { var g = p[0], gi = p[1]; return '<div class="data-card" style="padding:10px 12px;margin-bottom:8px">'
            + g.names.map(function (x, j) { return '<label style="display:flex;gap:8px;align-items:center;padding:3px 0;font-size:13.5px"><input type="radio" name="nc-' + gi + '" value="' + j + '"' + (j === 0 ? ' checked' : '') + ' title="The right spelling"><input type="checkbox" data-g="' + gi + '" data-j="' + j + '"' + (j > 0 && !x.inside && !x.tie && (x.same || g.names[0].n >= 2 * x.n) ? ' checked' : '') + (j === 0 ? ' disabled' : '') + ' title="Change this one"><span style="flex:1"><b>' + E(x.v) + '</b> <span style="color:var(--t3);font-size:12px">· ' + x.n + '× in ' + Object.keys(x.where).join(', ') + (x.inside ? ' · longer / shorter name — check before ticking' : x.tie ? ' · used as often — pick the right one' : '') + '</span></span></label>'; }).join('')
            + '<div style="margin-top:6px;display:flex;gap:6px;align-items:center"><span style="font-size:12px;color:var(--t3)">or type the right spelling:</span><input class="fi" data-own="' + gi + '" placeholder="(optional)" style="flex:1;padding:4px 8px;font-size:13px"></div></div>'; }).join(''); }).join('');
    w.innerHTML = '<div class="modal" style="max-width:760px;width:100%;background:var(--s1,#fff);border-radius:16px;padding:18px 20px">'
      + '<div style="font-size:18px;font-weight:800">🧹 Name clean-up</div><div style="font-size:13px;color:var(--t3);margin:4px 0 8px">The same name written different ways. ◉ = the right spelling, ☑ = change this one into it. Every record using a ticked spelling is corrected, a restore point is saved first, and the wrong spelling is remembered so typing it later offers the right one.</div>'
      + body + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-nc\').remove()">Close</button>' + (G.length ? '<button class="btn btn-primary" id="nc-go">✅ Correct ticked names</button>' : '') + '</div></div>';
    document.body.appendChild(w);
    [].forEach.call(w.querySelectorAll('input[type=radio]'), function (r) { r.onchange = function () { var gi = r.name.slice(3); [].forEach.call(w.querySelectorAll('input[data-g="' + gi + '"]'), function (c) { var me = c.getAttribute('data-j') === r.value; c.disabled = me; if (me) c.checked = false; }); }; });
    var go = $i('nc-go'); if (go) go.onclick = run;
  };
  function plan() {
    var P = [], w = $i('tw-nc');
    G.forEach(function (g, gi) {
      var r = w.querySelector('input[name="nc-' + gi + '"]:checked'), own = (w.querySelector('input[data-own="' + gi + '"]') || {}).value;
      var right = String(own || '').trim() || g.names[+(r ? r.value : 0)].v;
      var from = [].filter.call(w.querySelectorAll('input[data-g="' + gi + '"]:checked'), function (c) { return !c.disabled; }).map(function (c) { return g.names[+c.getAttribute('data-j')].v; });
      if (own && own.trim()) { var sel = g.names[+(r ? r.value : 0)].v; if (from.indexOf(sel) < 0 && sel !== right) from.push(sel); }
      from = from.filter(function (v) { return v !== right; });
      if (from.length) P.push({ kind: g.kind, right: right, from: from });
    });
    return P;
  }
  function run() {
    var P = plan(); if (!P.length) return uiAlert('Nothing ticked.');
    var S = spots(), n = 0; P.forEach(function (p) { S.forEach(function (s) { if (s.kind === p.kind && p.from.indexOf(s.v.trim()) >= 0) n++; }); });
    var msg = 'Correct ' + n + ' record' + (n === 1 ? '' : 's') + ':\n\n' + P.slice(0, 12).map(function (p) { return '• ' + p.from.join(', ') + '  →  ' + p.right; }).join('\n') + (P.length > 12 ? '\n… and ' + (P.length - 12) + ' more' : '') + '\n\nA restore point is saved first.';
    if (!confirm(msg)) return;
    var b = $i('nc-go'); b.disabled = true; b.textContent = '⏳ Saving a restore point…';
    Promise.resolve(typeof twCreateCloudRestorePoint === 'function' ? twCreateCloudRestorePoint('Before name clean-up (' + n + ' records)') : true).then(function (ok) {
      if (ok === false) { b.disabled = false; b.textContent = '✅ Correct ticked names'; return uiAlert('The restore point could not be saved — nothing was changed. Check the connection and try again.'); }
      var cols = {}, done = 0; S = spots();
      P.forEach(function (p) { S.forEach(function (s) { if (s.kind === p.kind && p.from.indexOf(s.v.trim()) >= 0) { s.set(p.right); cols[s.col] = 1; done++; } }); });
      /* lists of locations / purposes: no doubles after merging */
      if (DB.tripLists && typeof DB.tripLists === 'object') ['locations', 'purposes'].forEach(function (k) { var L = DB.tripLists[k]; if (Array.isArray(L)) { var seen = {}; DB.tripLists[k] = L.filter(function (v) { var u = String(v).toUpperCase(); if (seen[u]) return false; seen[u] = 1; return true; }); } });
      DB.masterConfig = DB.masterConfig || {}; var A = DB.masterConfig.nameAlias = DB.masterConfig.nameAlias || {};
      P.forEach(function (p) { A[p.kind] = A[p.kind] || {}; p.from.forEach(function (v) { var k = key(v); if (k && k !== key(p.right)) A[p.kind][k] = p.right; }); });
      saveDB(); try { TWSync.syncNow(Object.keys(cols).concat(['masterConfig'])); } catch (e) {}
      try { audit('🧹 Name clean-up: ' + done + ' record(s) corrected — ' + P.map(function (p) { return p.from.join('/') + ' → ' + p.right; }).join('; ').slice(0, 400), 'var(--accent)'); } catch (e) {}
      $i('tw-nc').remove(); toast('✅ ' + done + ' record(s) corrected', 'var(--ok)'); try { if (typeof twRenderTrips === 'function') twRenderTrips(); } catch (e) {}
      setTimeout(window.twNameClean, 400);
    });
  }
  /* button: Trip register top row (Master) */
  setInterval(function () {
    if (!(window.CU && CU.role === 'master')) return;
    var btn = document.querySelector('.page.on button[onclick="twTripExcel()"]'); if (!btn || btn.parentElement.querySelector('.tw-ncb')) return;
    var b = document.createElement('button'); b.className = 'btn btn-outline tw-ncb'; b.textContent = '🧹 Name clean-up'; b.title = 'Same agent / vessel / location written different ways — correct them in one go'; b.onclick = window.twNameClean;
    btn.parentElement.appendChild(b);
  }, 900);
})();
