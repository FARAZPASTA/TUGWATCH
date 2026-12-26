/* ═══════════════════════════════════════════════════════════════════════
   9.99.4 — a bunker receipt goes into the tug's fuel log
   When a bunker receipt is saved for one of our tugs (single form, bulk
   entry, any import), TugWatch asks: “Add 6,000 L to BURAQ VII’s fuel log
   on 21 Dec as received?”  Yes →
     • that day’s Received goes up by the litres (a log day is made if
       there is none: opening = the day before’s closing)
     • that day’s closing goes up by the same litres, and every later day’s
       opening and closing for that tug too — so the chain still adds up
     • the receipt remembers it (logAdded), each changed day gets a line in
       its edit history
   Deleting such a receipt asks to take the litres back out the same way.
   Receipts already matched in the log (same litres within ±3 days) are
   left alone. Older receipts: “⛽ Add missing receipts to fuel logs”.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function n(x) { var v = parseFloat(String(x == null ? '' : x).replace(/,/g, '')); return isNaN(v) ? 0 : v; }
  function has(x) { return x !== '' && x != null && !isNaN(parseFloat(String(x).replace(/,/g, ''))); }
  function fd(d) { try { return fmtDate(d); } catch (e) { return d; } }
  function vn(id) { var v = (DB.vessels || []).filter(function (x) { return x && x.id === id; })[0]; return v ? v.name : id; }
  function own(id) { return (DB.vessels || []).some(function (x) { return x && x.id === id; }); }
  function who() { return window.CU ? (CU.name || CU.username || '') : ''; }
  function now() { return new Date().toLocaleString('en-IN'); }
  function L() { return (DB.bunkerReceipts || []).filter(Boolean); }
  function nf(x) { return Math.round(x).toLocaleString('en-IN'); }
  function r2(x) { return Math.round(x * 100) / 100; }
  function note(t, what) { t.edits = (Array.isArray(t.edits) ? t.edits : []).concat({ by: who(), at: now(), what: what }).slice(-15); }

  /* is this receipt already in the fuel log? (the litres received within 3 days) */
  /* 9.99.31: the reconciliation was worked out again for every receipt (≈0.9 s on the fuel page); now once, kept until the data changes */
  var RC = { k: '', m: null };
  var SG = { r: null, s: '' };
  function sigOf() {
    var rv = window.__twDataRev; if (rv != null && SG.r === rv) return SG.s;   /* nothing saved since last time */
    SG.r = rv; SG.s = sigOf2(); return SG.s;
  }
  function sigOf2() {
    var h = 0, B = DB.bunkerReceipts || [], H = DB.hsd || {}, n2 = 0;
    function add(x) { x = String(x); for (var i = 0; i < x.length; i++) h = (h * 31 + x.charCodeAt(i)) | 0; }
    for (var i = 0; i < B.length; i++) { var r = B[i]; if (r) add(r.id + ':' + r.vessel + ':' + r.date + ':' + r.qty + ':' + (r.logAdded ? 1 : 0)); }
    for (var key in H) { var e = H[key]; n2++; if (!e || !e.trips) continue; for (var j = 0; j < e.trips.length; j++) { var t = e.trips[j]; if (t && t.hsd && t.hsd.recv) add(key + t.hsd.recv); } }
    return B.length + '|' + n2 + '|' + h;
  }
  function recon() {
    /* 9.99.44: keyed on the receipts and the litres received in the log only — any save anywhere (crew, a certificate)
       used to throw the result away, and it took about half a second to work out again each time the Fuel page opened */
    var k = sigOf();
    if (RC.k === k && RC.m) return RC.m;
    var m = {}; try { (twBunkerReconData().rows || []).forEach(function (x) { if (x.b && x.b.id != null && !(x.b.id in m)) m[x.b.id] = x; }); } catch (e) {}
    RC = { k: k, m: m }; return m;
  }
  function inLog(r) {
    if (r.logAdded) return true;
    var row = recon()[r.id]; if (row) return row.logOk === true;
    var e = (DB.hsd || {})[r.date + '_' + r.vessel]; return !!(e && (e.trips || []).some(function (t) { return n(t && t.hsd && t.hsd.recv) >= n(r.qty) - 1; }));
  }
  function candidate(r) { return r && r.id && own(r.vessel) && n(r.qty) > 0 && /^\d{4}-\d{2}-\d{2}$/.test(String(r.date || '')) && !inLog(r); }
  function dayKeys(vid) { return Object.keys(DB.hsd || {}).filter(function (k) { var e = DB.hsd[k]; return e && e.vessel === vid && e.date; }).sort(function (a, b) { return DB.hsd[a].date < DB.hsd[b].date ? -1 : 1; }); }

  /* move the litres into (sign +1) or out of (sign −1) the log */
  function apply(r, sign) {
    var vid = r.vessel, date = r.date, q = sign * n(r.qty), key = date + '_' + vid, ks = dayKeys(vid), made = false;
    if (!DB.hsd) DB.hsd = {};
    var e = DB.hsd[key];
    if (!e && sign > 0) {
      var prev = ks.filter(function (k) { return DB.hsd[k].date < date; }).pop(), pc = null;
      if (prev) { var pt = (DB.hsd[prev].trips || []).filter(Boolean); for (var i = pt.length - 1; i >= 0; i--) if (pt[i].hsd && has(pt[i].hsd.close)) { pc = n(pt[i].hsd.close); break; } }
      e = DB.hsd[key] = { vessel: vid, date: date, fromBunker: true, trips: [{ me: { hrs: '0:00', cons: 0 }, dg: { hrs: '0:00', cons: 0 }, hsd: { open: pc != null ? pc : 0, recv: 0, close: pc != null ? pc : 0, cons: 0, out: 0 }, loc: '', purpose: 'Bunker received' }] };
      made = true;
    }
    if (!e) return { days: 0 };
    var T = (e.trips || []).filter(Boolean); if (!T.length) { e.trips = T = [{ hsd: { open: 0, recv: 0, close: 0, cons: 0 } }]; }
    T.forEach(function (t, i) {
      t.hsd = t.hsd || {};
      if (i === 0) t.hsd.recv = r2(Math.max(0, n(t.hsd.recv) + q)); else if (has(t.hsd.open)) t.hsd.open = r2(n(t.hsd.open) + q);
      if (has(t.hsd.close)) t.hsd.close = r2(n(t.hsd.close) + q);
    });
    note(T[0], (sign > 0 ? '+' : '−') + nf(Math.abs(q)) + ' L received from bunker receipt ' + (r.receiptNo || '') + (r.supplier ? ' (' + r.supplier + ')' : '') + ' — closing ' + (sign > 0 ? 'raised' : 'lowered'));
    var later = 0;
    ks.forEach(function (k) {
      var x = DB.hsd[k]; if (!x || x.date <= date) return; later++;
      (x.trips || []).filter(Boolean).forEach(function (t, i) { t.hsd = t.hsd || {}; if (has(t.hsd.open)) t.hsd.open = r2(n(t.hsd.open) + q); if (has(t.hsd.close)) t.hsd.close = r2(n(t.hsd.close) + q); if (i === 0) note(t, 'Opening and closing ' + (sign > 0 ? '+' : '−') + nf(Math.abs(q)) + ' L — bunker receipt ' + (r.receiptNo || '') + ' of ' + fd(date)); });
    });
    if (sign < 0 && e.fromBunker && T.length === 1 && !n(T[0].hsd.recv) && !n((T[0].me || {}).cons) && !n((T[0].dg || {}).cons)) delete DB.hsd[key];
    return { days: later, made: made };
  }
  function commit(what) {
    try { TWSync.allowMassChange(120000); } catch (e) {}
    try { saveDB(); } catch (e) {} try { TWSync.syncNow(['hsd', 'bunkerReceipts']); } catch (e) {}
    try { audit(what, 'var(--warn)'); } catch (e) {}
    try { var pg = document.querySelector('.page.on'); var id = pg && pg.id.replace(/^p-/, ''); var fn = id && PAGE_HOOKS[id]; fn = typeof fn === 'function' ? fn : window[fn]; if (typeof fn === 'function') fn(); } catch (e) {}
  }
  function laterDays(r) { return dayKeys(r.vessel).filter(function (k) { return DB.hsd[k].date > r.date; }).length; }

  /* the question */
  window.twBunkerToLog = function (ids, quiet) {
    var R = L().filter(function (r) { return ids.indexOf(r.id) >= 0 && candidate(r); });
    if (!R.length) { if (!quiet) toast('Already in the fuel log', 'var(--ok)'); return; }
    var o = $i('tw-b2l'); if (o) o.remove();
    var m = document.createElement('div'); m.id = 'tw-b2l'; m.className = 'overlay on'; m.style.zIndex = 10080;
    m.innerHTML = '<div class="modal" style="max-width:560px"><div class="modal-title">⛽ Add to the fuel log?</div><div class="modal-sub">The litres go into <b>Received</b> on that day. That day’s closing, and every later day’s opening and closing for the tug, go up by the same litres.</div>'
      + '<div class="tw-b2l-l">' + R.map(function (r) { var d = laterDays(r), ex = !!(DB.hsd || {})[r.date + '_' + r.vessel]; return '<label><input type="checkbox" data-b2l="' + E(r.id) + '" checked> <b>' + E(vn(r.vessel)) + '</b> · ' + fd(r.date) + ' · <b>' + nf(n(r.qty)) + ' L</b>' + (r.receiptNo ? ' · ' + E(r.receiptNo) : '') + '<span>' + (ex ? 'log day exists' : 'no log that day — one is made') + (d ? ' · ' + d + ' later day' + (d > 1 ? 's' : '') + ' move up' : '') + '</span></label>'; }).join('') + '</div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-b2l\').remove()">Not now</button><button class="btn btn-primary" onclick="twBunkerToLogGo()">⛽ Add to fuel log</button></div></div>';
    document.body.appendChild(m);
  };
  window.twBunkerToLogGo = function () {
    var ids = [].slice.call(document.querySelectorAll('#tw-b2l [data-b2l]:checked')).map(function (x) { return x.getAttribute('data-b2l'); }), done = [], tot = 0;
    L().filter(function (r) { return ids.indexOf(r.id) >= 0 && candidate(r); }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (r) {
      var res = apply(r, 1); r.logAdded = { date: r.date, qty: n(r.qty), later: res.days, made: !!res.made, at: new Date().toISOString(), by: who() }; done.push(vn(r.vessel) + ' ' + fd(r.date) + ' ' + nf(n(r.qty)) + ' L'); tot += n(r.qty);
    });
    var m = $i('tw-b2l'); if (m) m.remove(); if (!done.length) return;
    snap(); commit('⛽ Bunker receipts added to fuel logs (closing raised): ' + done.join(', '));
    toast('✓ Added to the fuel log — ' + nf(tot) + ' L received, closings raised', 'var(--ok)');
  };
  window.twBunkerFromLog = function (r) {
    if (!r || !r.logAdded) return;
    var o = $i('tw-b2l'); if (o) o.remove();
    var m = document.createElement('div'); m.id = 'tw-b2l'; m.className = 'overlay on'; m.style.zIndex = 10080;
    m.innerHTML = '<div class="modal" style="max-width:520px"><div class="modal-title">⛽ Take it out of the fuel log too?</div><div class="modal-sub">This receipt had added <b>' + nf(n(r.logAdded.qty)) + ' L</b> to ' + E(vn(r.vessel)) + '’s fuel log on ' + fd(r.logAdded.date) + '. Taking it out lowers that day’s received and closing, and the later days, by the same litres.</div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-b2l\').remove()">Leave the log as it is</button><button class="btn btn-primary" id="tw-b2l-go">Take it out</button></div></div>';
    document.body.appendChild(m);
    $i('tw-b2l-go').onclick = function () { apply({ vessel: r.vessel, date: r.logAdded.date, qty: r.logAdded.qty, receiptNo: r.receiptNo, supplier: r.supplier }, -1); m.remove(); commit('⛽ Deleted bunker receipt ' + (r.receiptNo || '') + ' — ' + nf(n(r.logAdded.qty)) + ' L taken out of ' + vn(r.vessel) + '’s fuel log'); toast('Taken out of the fuel log', 'var(--ok)'); };
  };
  window.twBunkerMissing = function () { var ids = L().filter(candidate).map(function (r) { return r.id; }); if (!ids.length) return toast('Every bunker receipt is already in the fuel logs', 'var(--ok)'); twBunkerToLog(ids); };

  /* notice new and deleted receipts, whichever screen saved them */
  var KNOWN = null;
  function snap() { KNOWN = {}; L().forEach(function (r) { KNOWN[r.id] = r.logAdded ? JSON.parse(JSON.stringify(r)) : 1; }); }
  function check() {
    if (!KNOWN) return snap();
    var cur = {}, fresh = [], gone = [];
    L().forEach(function (r) { cur[r.id] = 1; if (!KNOWN[r.id]) fresh.push(r); });
    Object.keys(KNOWN).forEach(function (id) { if (!cur[id] && typeof KNOWN[id] === 'object') gone.push(KNOWN[id]); });
    snap();
    var ask = fresh.filter(candidate).map(function (r) { return r.id; });
    setTimeout(function () { if (ask.length) twBunkerToLog(ask, true); else if (gone.length) twBunkerFromLog(gone[0]); }, 350);
  }
  (function () {
    var t = setInterval(function () {
      if (!window.CU || typeof window.saveDB !== 'function' || typeof window.twLiveChanged !== 'function') return; clearInterval(t);
      setTimeout(snap, 3000);
      var oS = window.saveDB, wS = function () { var r = oS.apply(this, arguments); try { if (KNOWN) check(); } catch (e) {} return r; };
      Object.keys(oS).forEach(function (k) { wS[k] = oS[k]; }); window.saveDB = wS; try { saveDB = wS; } catch (e) {}
      var oL = window.twLiveChanged, wL = function (col) { var r = oL.apply(this, arguments); if (col === 'bunkerReceipts') try { snap(); } catch (e) {} return r; };   /* other devices’ receipts are theirs to add */
      Object.keys(oL).forEach(function (k) { wL[k] = oL[k]; }); window.twLiveChanged = wL; try { twLiveChanged = wL; } catch (e) {}
    }, 800);
  })();
  /* the button on the Bunker page */
  TWUI.ensure('bunker-btn', function () {
    var pg = $i('p-bunker'); if (!pg || !pg.classList.contains('on')) return;
    var b = pg.querySelector('.tw-b2l-btn'), c = L().filter(candidate).length;
    if (!b) { var hdr = pg.querySelector('.page-hdr'); if (!hdr) return; var host = hdr.children.length > 1 ? hdr.lastElementChild : hdr; host.insertAdjacentHTML('beforeend', '<button class="btn btn-outline btn-sm tw-b2l-btn" style="margin-left:6px" onclick="twBunkerMissing()"></button>'); b = pg.querySelector('.tw-b2l-btn'); }
    var t = '⛽ Add to fuel logs' + (c ? ' (' + c + ')' : ''); if (b.textContent !== t) b.textContent = t; b.style.display = c ? '' : 'none';
  });
  /* a reminder on the fuel / HSD pages while a receipt is not in the log */
  TWUI.ensure('bunker-bar', function () {
    var pg = document.querySelector('#p-fuel.on,#p-hsd-balance.on,#p-fuel-ledger.on'); if (!pg) return;
    var C = L().filter(candidate), b = pg.querySelector('.tw-b2l-bar');
    if (!C.length) { if (b) b.remove(); return; }
    var sig = C.map(function (r) { return r.id; }).join(); if (b && b.dataset.sig === sig) return;
    if (!b) { b = document.createElement('div'); b.className = 'tw-b2l-bar'; var hdr = pg.querySelector('.page-hdr'); if (hdr) hdr.insertAdjacentElement('afterend', b); else pg.insertBefore(b, pg.firstChild); }
    b.dataset.sig = sig;
    b.innerHTML = '⛽ <b>' + C.length + ' bunker receipt' + (C.length > 1 ? 's are' : ' is') + ' not in the fuel log yet</b> — ' + C.slice(0, 4).map(function (r) { return E(vn(r.vessel)) + ' ' + fd(r.date) + ' ' + nf(n(r.qty)) + ' L'; }).join(', ') + (C.length > 4 ? '…' : '') + ' <button class="btn btn-primary btn-sm" onclick="twBunkerMissing()">Add to fuel log</button>';
  });
  var st = document.createElement('style');
  st.textContent = '.tw-b2l-l{display:grid;gap:6px;max-height:50vh;overflow:auto;margin:8px 0}.tw-b2l-l label{display:block;border:1px solid var(--b1);border-radius:10px;padding:8px 10px;font-size:13px}.tw-b2l-l span{display:block;font-size:11px;color:var(--t3);margin:2px 0 0 22px}';
  st.textContent += '.tw-b2l-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:#fff7ed;border:1px solid #fdba74;color:#9a3412;border-radius:12px;padding:8px 12px;margin:0 0 10px;font-size:12.5px}[data-theme=dark] .tw-b2l-bar{background:#431407;color:#fed7aa;border-color:#9a3412}';
  document.head.appendChild(st);
})();
