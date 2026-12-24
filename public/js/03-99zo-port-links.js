/* ═══════════════════════════════════════════════════════════════════════
   10.0 clean-up · part 2 — fuel & ports
   P2.2  VTMS entries, port-dues bills and customs clearances belong to the
         port call they happened in (same tug, same port, within the stay).
         The link is worked out when shown — nothing is re-saved — and shows
         both ways: on the port call (“📡 2 VTMS · 🏛 ₹12,300 dues”), and on
         each VTMS / port-dues row (“⚓ KANDLA 20 Dec”). Amounts are kept as
         they are; the port call shows the dues total from the register when
         its own dues box is empty.
   P2.5  Planned trips warn before the day: tug broken down or off hire,
         certificate expired by the trip date, low water at the planned time
         (from your tide table, when that day is entered).
   P2.6  Oil record book: each bunker receipt is offered as a code H entry
         (bunkering of fuel oil), with date, quantity in m³ and place.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function L(k) { return (window.DB && Array.isArray(DB[k]) ? DB[k] : []).filter(Boolean); }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function addD(d, n) { var x = new Date(String(d).slice(0, 10) + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); }
  function fd(d) { try { return fmtDate(String(d).slice(0, 10)); } catch (e) { return d; } }
  function N(s) { return String(s || '').toUpperCase().replace(/\b(PORT|HARBOUR|HARBOR|ANCHORAGE|JETTY|OUTER|INNER|DEENDAYAL)\b/g, ' ').replace(/[^A-Z0-9]+/g, ' ').trim(); }
  function samePort(a, b) { a = N(a); b = N(b); return !!a && !!b && (a === b || (' ' + a + ' ').indexOf(' ' + b + ' ') >= 0 || (' ' + b + ' ').indexOf(' ' + a + ' ') >= 0); }
  function d10(x) { return String(x || '').slice(0, 10); }
  function rs(n) { return '₹' + Math.round(+n || 0).toLocaleString('en-IN'); }
  function vn(id) { try { return vname(id); } catch (e) { return id; } }

  /* ═════════ P2.2 links ═════════ */
  function arrOf(c) { return d10(c.arrival || c.arrDate || c.date); }
  function depOf(c) { return d10(c.departure || c.depDate || ''); }
  var PCX = { rev: -2, by: null };
  function calls(vid) {
    if (PCX.rev !== window.__twDataRev || !PCX.by) { var by = {}; L('portCalls').forEach(function (c) { if (c.vessel) (by[c.vessel] = by[c.vessel] || []).push(c); }); PCX = { rev: window.__twDataRev, by: by }; }
    return PCX.by[vid] || [];
  }
  /* the port call a dated event at a port belongs to */
  window.twPortCallOf = function (vid, port, date) {
    date = d10(date); if (!vid || !date) return null;
    var hit = calls(vid).filter(function (c) { var a = arrOf(c), d = depOf(c) || td(); return a && samePort(c.port, port) && date >= addD(a, -1) && date <= addD(d, 1); });
    hit.sort(function (a, b) { return Math.abs(new Date(arrOf(a)) - new Date(date)) - Math.abs(new Date(arrOf(b)) - new Date(date)); });
    return hit[0] || null;
  };
  window.twPortCallLinks = function (c) {
    var a = arrOf(c), d = depOf(c) || td(), inStay = function (vid, port, date) { date = d10(date); return vid === c.vessel && samePort(port, c.port) && date >= addD(a, -1) && date <= addD(d, 1); };
    var vt = L('vtmsLog').filter(function (v) { return inStay(v.vessel, v.port, v.date); });
    var du = L('portDues').filter(function (p) { return inStay(p.vessel, p.port, p.arrival || p.date); });
    var cl = L('portClearances').filter(function (p) { return p.vessel === c.vessel && (p.id === c.pcOut || (samePort(p.fromPort, c.port) && d10(p.sailDate) >= a && d10(p.sailDate) <= addD(d, 1))); });
    return { vtms: vt, dues: du, duesTotal: du.reduce(function (s, p) { return s + (+p.total || 0); }, 0), clear: cl };
  };
  /* port call rows: the linked papers */
  function decoratePortCalls() {
    var pg = $i('p-port-calls'); if (!pg || !pg.classList.contains('on')) return;
    [].forEach.call(pg.querySelectorAll('tr'), function (tr) {
      var b = tr.querySelector('[onclick^="twPcEdit(\'"]'); if (!b) return; var id = (b.getAttribute('onclick').match(/twPcEdit\('([^']+)'/) || [])[1];
      var c = L('portCalls').filter(function (x) { return x.id === id; })[0]; if (!c) return;
      var k = twPortCallLinks(c), parts = [];
      if (k.vtms.length) parts.push('<span title="' + E(k.vtms.map(function (v) { return fd(v.date) + ' ' + (v.type || '') + ' ' + (v.berth || '') + ' ' + (v.status || ''); }).join('\n')) + '">📡 ' + k.vtms.length + ' VTMS</span>');
      if (k.dues.length) parts.push('<span title="' + E(k.dues.length + ' bill(s) in Port dues') + '">🏛 ' + rs(k.duesTotal) + ' dues' + (c.dues && Math.abs((+c.dues || 0) - k.duesTotal) > 1 ? ' <b style="color:#b45309">(call says ' + rs(c.dues) + ')</b>' : '') + '</span>');
      if (k.clear.length) parts.push('<span>🛃 clearance ' + E(k.clear[0].pcNo || '') + '</span>');
      var sig = parts.join('|'), box = tr.querySelector('.pc-lk');
      if (box && box.__s === sig) return; if (!parts.length) { if (box) box.remove(); return; }
      if (!box) { var cell = tr.cells[tr.cells.length - 2] || tr.cells[tr.cells.length - 1]; if (!cell) return; box = document.createElement('div'); box.className = 'pc-lk'; cell.appendChild(box); }
      box.innerHTML = parts.join(' · '); box.__s = sig;
    });
  }
  /* VTMS and port-dues rows: which port call */
  function chip(c) { return c ? '<a class="pc-chip" href="#" onclick="event.preventDefault();go(\'port-calls\');setTimeout(function(){try{twPcEdit(\'' + E(c.id) + '\')}catch(e){}},400)" title="This belongs to the port call ' + E(c.port) + ' (arrived ' + fd(arrOf(c)) + ')">⚓ ' + E(String(c.port).slice(0, 18)) + ' ' + fd(arrOf(c)) + '</a>' : '<span class="pc-chip none" title="No port call recorded for this tug, port and date">⚓ no port call</span>'; }
  function decorateVtms() {
    var el = $i('vtms-content'); if (!el || !el.closest('.page.on')) return; var vf = $i('vtms-vessel-filter'), fil = vf ? vf.value : '';
    var E2 = L('vtmsLog').filter(function (e) { return !fil || e.vessel === fil; }).slice().reverse(), rows = el.querySelectorAll('tbody tr');
    [].forEach.call(rows, function (tr, i) { var e = E2[i]; if (!e) return; var td4 = tr.cells[3]; if (!td4) return; var h = chip(twPortCallOf(e.vessel, e.port, e.date)); var x = td4.querySelector('.pc-chip'); if (x && x.outerHTML === h) return; if (x) x.remove(); td4.insertAdjacentHTML('beforeend', '<br>' + h); });
  }
  function decorateDues() {
    var el = $i('port-dues-content'); if (!el || !el.closest('.page.on')) return;
    [].forEach.call(el.querySelectorAll('tbody tr'), function (tr) {
      var b = tr.querySelector('[onclick*="editPortDue("]'); if (!b) return; var id = b.getAttribute('data-id') || (b.getAttribute('onclick').match(/editPortDue\('([^']+)'/) || [])[1];
      var p = L('portDues').filter(function (x) { return x.id === id; })[0]; if (!p) return; var cell = tr.cells[2]; if (!cell || cell.querySelector('.pc-chip')) return;
      cell.insertAdjacentHTML('beforeend', '<br>' + chip(twPortCallOf(p.vessel, p.port, p.arrival || p.date)));
    });
  }

  /* ═════════ P2.5 planned-trip warnings ═════════ */
  function tideAt(date, hhmm) {
    var port = ((DB.masterConfig || {}).rules || {}).tidePort || 'sikka', T = ((DB.tideOfficial || {})[port] || {})[date]; if (!T || !T.length || !hhmm) return null;
    var X = []; [addD(date, -1), date, addD(date, 1)].forEach(function (d) { (((DB.tideOfficial || {})[port] || {})[d] || []).forEach(function (x) { X.push({ t: new Date(d + 'T' + x.time + ':00'), h: +x.h, type: x.type }); }); });
    X.sort(function (a, b) { return a.t - b.t; }); var at = new Date(date + 'T' + hhmm + ':00');
    for (var k = 0; k < X.length - 1; k++) { var a = X[k], b = X[k + 1]; if (at >= a.t && at <= b.t) { var f = (at - a.t) / (b.t - a.t || 1); return { h: (a.h + b.h) / 2 + (a.h - b.h) / 2 * Math.cos(Math.PI * f), rising: b.h > a.h, next: b, port: port }; } }
    return null;
  }
  window.twTripWarnings = function (t) {
    if (!t || !t.vid || !t.date) return [];
    var W = [], d = t.date;
    L('engBreakdowns').forEach(function (b) { if (b.vessel === t.vid && b.status === 'Open') W.push(['bad', '🔧 ' + (b.machine || 'breakdown') + ' broken down since ' + fd(b.date)]); });
    L('offHire').forEach(function (o) { if (o.vessel === t.vid && !o.to && String(o.from || '').slice(0, 10) <= d) W.push(['bad', '🔴 tug off hire (' + (o.reason || '') + ')']); });
    var ex = L('certs').filter(function (c) { return c.vessel === t.vid && c.expiry && c.expiry < d; });
    if (ex.length) W.push(['bad', '📜 ' + ex.length + ' certificate' + (ex.length > 1 ? 's' : '') + ' expired by ' + fd(d) + ': ' + ex.slice(0, 3).map(function (c) { return c.name; }).join(', ')]);
    var min = +(((DB.masterConfig || {}).rules || {}).tideMin) || 1.0, tide = tideAt(d, t.start);
    if (tide) W.push([tide.h < min ? 'warn' : 'ok', '🌊 ' + tide.h.toFixed(1) + ' m at ' + t.start + ' (' + (tide.rising ? 'rising' : 'falling') + ', ' + (tide.next.type === 'HW' ? 'high' : 'low') + ' water ' + tide.next.h.toFixed(1) + ' m at ' + String(tide.next.t.toTimeString()).slice(0, 5) + ')' + (tide.h < min ? ' — below ' + min + ' m' : '')]);
    return W;
  };
  /* shown under each planned trip in the register, and live in the trip form */
  (function () {
    var t = setInterval(function () { if (typeof window.twTripNote !== 'function') return; clearInterval(t); var o = window.twTripNote; if (o.__pw) return;
      var w = function (tr) { var h = o.apply(this, arguments) || ''; try { if (tr && tr.plan && !tr.cancelled && tr.date >= td()) h += twTripWarnings(tr).filter(function (x) { return x[0] !== 'ok'; }).map(function (x) { return '<div class="tr-nt" style="color:' + (x[0] === 'bad' ? '#b91c1c' : '#b45309') + '">⚠ ' + E(x[1]) + '</div>'; }).join(''); } catch (e) {} return h; };
      w.__pw = 1; window.twTripNote = w; }, 700);
  })();
  function formWarn() {
    var f = $i('tw-trip'); if (!f) return; var g = function (k) { var e = $i(k); return e ? e.value : ''; };
    var t = { vid: g('tr-vid'), date: g('tr-date'), start: g('tr-start'), plan: 1 }, W = twTripWarnings(t), box = $i('tr-warn');
    var h = W.map(function (x) { return '<div style="color:' + (x[0] === 'bad' ? '#b91c1c' : x[0] === 'warn' ? '#b45309' : 'var(--t2)') + '">' + E(x[1]) + '</div>'; }).join('');
    if (!box) { var fu = $i('tr-fuel'); if (!fu) return; box = document.createElement('div'); box.id = 'tr-warn'; box.style.cssText = 'margin-top:8px;font-size:12.5px'; fu.parentNode.insertBefore(box, fu); }
    if (box.__h !== h) { box.innerHTML = h; box.__h = h; }
  }

  /* ═════════ P2.6 oil record book from bunker receipts ═════════ */
  function orbHas(r) { return L('orbEntries').some(function (o) { return o.vessel === r.vessel && o.date === r.date && /^H/.test(o.code || '') && (o.fromBunker === r.id || Math.abs((+o.qty || 0) * 1000 - (+r.qty || 0)) < 50); }); }
  function orbSugg() {
    var pg = $i('p-orb'); if (!pg || !pg.classList.contains('on')) return; var host = $i('orb-content'); if (!host) return;
    var vf = $i('orb-vessel-filter'), fil = vf ? vf.value : '', since = addD(td(), -60);
    var S = L('bunkerReceipts').filter(function (r) { return r.vessel && r.date >= since && (+r.qty || 0) > 0 && (!fil || r.vessel === fil) && !orbHas(r) && !(DB.orbSkip || {})[r.id]; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var box = $i('tw-orb-s'), sig = S.map(function (r) { return r.id; }).join();
    if (!S.length) { if (box) box.remove(); return; }
    if (box && box.__s === sig) return;
    if (!box) { box = document.createElement('div'); box.id = 'tw-orb-s'; box.className = 'data-card'; box.style.cssText = 'padding:10px 12px;margin-bottom:10px;border-left:4px solid #b45309'; host.parentNode.insertBefore(box, host); }
    box.__s = sig;
    box.innerHTML = '<div style="font-weight:800;font-size:13px;margin-bottom:6px">⛽ Bunkering not yet in the oil record book (' + S.length + ')</div><div style="font-size:12px;color:var(--t3);margin-bottom:6px">From bunker receipts of the last 60 days — code H (bunkering of fuel oil). Check the tanks and the officer before adding.</div>'
      + S.slice(0, 12).map(function (r) { return '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;border-top:1px solid var(--b1);padding:5px 0;font-size:12.5px"><span style="flex:1;min-width:200px"><b>' + E(vn(r.vessel)) + '</b> · ' + fd(r.date) + ' · ' + (Math.round(+r.qty) || 0).toLocaleString('en-IN') + ' L (' + ((+r.qty || 0) / 1000).toFixed(2) + ' m³)' + (r.location || r.port ? ' · ' + E(r.location || r.port) : '') + (r.supplier ? ' · ' + E(r.supplier) : '') + '</span><button class="btn btn-primary btn-sm" onclick="twOrbFromBunker(\'' + E(r.id) + '\')">＋ Add as code H</button><button class="btn btn-ghost btn-sm" onclick="twOrbSkip(\'' + E(r.id) + '\')">Not needed</button></div>'; }).join('');
  }
  window.twOrbFromBunker = function (id) {
    var r = L('bunkerReceipts').filter(function (x) { return x.id === id; })[0]; if (!r || typeof openModal !== 'function') return;
    openModal('m-orb-entry');
    setTimeout(function () {
      var s = function (k, v) { var e = $i(k); if (e && v != null) { e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); } };
      s('orb-vessel', r.vessel); s('orb-date', r.date); s('orb-code', 'H'); s('orb-code-desc', 'Bunkering of fuel oil'); s('orb-qty', ((+r.qty || 0) / 1000).toFixed(2)); s('orb-position', r.location || r.port || ''); s('orb-rem', 'From bunker receipt ' + (r.receiptNo || r.billNo || '') + (r.supplier ? ' — ' + r.supplier : ''));
      window.__twOrbFrom = r.id;
    }, 150);
  };
  window.twOrbSkip = function (id) { DB.orbSkip = DB.orbSkip && typeof DB.orbSkip === 'object' ? DB.orbSkip : {}; DB.orbSkip[id] = 1; try { saveDB(); } catch (e) {} var b = $i('tw-orb-s'); if (b) b.__s = ''; orbSugg(); };
  (function () { var t = setInterval(function () { if (typeof window.saveORBEntry !== 'function') return; clearInterval(t); var o = window.saveORBEntry; if (o.__b) return;
    var w = function () { var n = L('orbEntries').length, r = o.apply(this, arguments); try { if (window.__twOrbFrom && L('orbEntries').length > n) { DB.orbEntries[DB.orbEntries.length - 1].fromBunker = window.__twOrbFrom; window.__twOrbFrom = null; saveDB(); } } catch (e) {} return r; };
    w.__b = 1; window.saveORBEntry = w; try { saveORBEntry = w; } catch (e) {} }, 800); })();

  if (window.TWUI) { TWUI.ensure('port-call-links', decoratePortCalls); TWUI.ensure('vtms-port-call', decorateVtms); TWUI.ensure('dues-port-call', decorateDues); TWUI.ensure('trip-form-warnings', formWarn); TWUI.ensure('orb-from-bunker', orbSugg); }

  var st = document.createElement('style');
  st.textContent = '.pc-lk{font-size:11.5px;color:var(--t2);margin-top:4px}.pc-lk span{white-space:nowrap}.pc-chip{display:inline-block;margin-top:3px;font-size:10.5px;font-weight:700;padding:1px 7px;border-radius:999px;background:#eff6ff;color:#1d4ed8;text-decoration:none;white-space:nowrap}.pc-chip.none{background:var(--s2,#f1f5f9);color:var(--t3)}[data-theme=dark] .pc-chip{background:#172554;color:#bfdbfe}';
  document.head.appendChild(st);
})();
