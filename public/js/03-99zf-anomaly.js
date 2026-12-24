/* ═══════════════════════════════════════════════════════════════════════
   9.99.6 — Anomaly Report put right
   • opening vs closing: Trip 2, 3… are checked against the trip before them
     on the same day (they were wrongly checked against yesterday), Trip 1
     against the last logged day (named, even if it was days earlier)
   • stock maths counts “HSD given out” (it was left out → false alarms)
   • “large receipt when stock was not low” uses the tank capacity from the
     vessel profile: flagged only when the receipt would overfill the tank,
     or the tank was already more than 70 % full
   • D.G: port and stbd D.G each have their own normal L/hr (vessel profile →
     machinery → Generator 1 / 2 with their side). Expected = port hours ×
     port L/hr + stbd hours × stbd L/hr; flagged only above that, so a bigger
     D.G burning more is not called an anomaly. With nothing in the profile,
     each D.G’s own usual from the log is used.
   • every flag: 💡 likely cause, ✏ correct it right there (the log entry
     opens on top of the report), ✎ corrected-by marks, and the report
     opens on the vessel that was clicked
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function n(x) { var v = parseFloat(String(x == null ? '' : x).replace(/,/g, '')); return isNaN(v) ? 0 : v; }
  function has(x) { return x !== '' && x != null && !isNaN(parseFloat(x)); }
  function fd(d) { try { return fmtDate(d); } catch (e) { return d; } }
  function nf(x) { return Math.round(x).toLocaleString('en-IN'); }
  function mins(s) { try { return parseMins(s); } catch (e) { var m = String(s || '').match(/^(\d+)[:.](\d{1,2})$/); return m ? +m[1] + m[2] / 60 : n(s); } }
  function vOf(id) { return (DB.vessels || []).filter(function (v) { return v && v.id === id; })[0] || {}; }
  function capL(v) { var c = n(v.fuelTank || v.tankFuel || v.hsdCapacity); return c && c < 100 ? c * 1000 : c; }

  /* the two D.G’s of a vessel, from the vessel profile */
  window.twDgOf = function (vid) {
    var v = vOf(vid), out = { port: null, stbd: null, list: [] }, cnt = Math.max(n(v.dgcount), v.dg2Make || v.dg2Kva || v.dg2Kw || v.dg2Fuel ? 2 : v.dg1Make || v.dg1Kva || v.dg1Kw || v.dg1Fuel || v.gensetMake ? 1 : 0);
    for (var i = 1; i <= Math.max(cnt, 2); i++) {
      if (!(v['dg' + i + 'Make'] || v['dg' + i + 'Kva'] || v['dg' + i + 'Kw'] || v['dg' + i + 'Fuel'] || (i === 1 && (v.gensetMake || v.gensetKw)))) continue;
      var side = v['dg' + i + 'Side'] || (i === 1 ? 'Port' : i === 2 ? 'Stbd' : ''), d = { i: i, side: side, make: v['dg' + i + 'Make'] || (i === 1 ? v.gensetMake : '') || '', kva: n(v['dg' + i + 'Kva']), kw: n(v['dg' + i + 'Kw'] || (i === 1 ? v.gensetKw : 0)), lph: n(v['dg' + i + 'Fuel']) };
      if (!d.kw && d.kva) d.kw = Math.round(d.kva * 0.8); out.list.push(d);
      if (/port/i.test(side) && !out.port) out.port = d; else if (/stb/i.test(side) && !out.stbd) out.stbd = d;
    }
    return out;
  };
  /* each D.G’s usual L/hr from the log (days when only that one ran) */
  var LC = { r: -1, v: {} };
  function learned(vid) {
    var rev = window.__twDataRev || 0; if (LC.r !== rev) LC = { r: rev, v: {} }; if (LC.v[vid]) return LC.v[vid];
    var P = [], S = [];
    Object.keys(DB.hsd || {}).forEach(function (k) { var e = DB.hsd[k]; if (!e || e.vessel !== vid) return; (e.trips || []).forEach(function (t) { var d = t && t.dg; if (!d || !n(d.cons)) return; var p = mins(d.phrs), s = mins(d.shrs); if (p >= 1 && !s) P.push(n(d.cons) / p); else if (s >= 1 && !p) S.push(n(d.cons) / s); }); });
    var med = function (a) { a.sort(function (x, y) { return x - y; }); return a.length >= 3 ? a[Math.floor(a.length / 2)] : 0; };
    return (LC.v[vid] = { port: med(P), stbd: med(S) });
  }
  function prevLog(vid, date) { var best = null; Object.keys(DB.hsd || {}).forEach(function (k) { var e = DB.hsd[k]; if (e && e.vessel === vid && e.date < date && (e.trips || []).length && (!best || e.date > best.date)) best = { e: e, key: k, date: e.date }; }); return best; }
  function near(a, b) { return Math.abs(a - b) <= Math.max(5, Math.abs(b) * 0.01); }
  function swapped(a, b) { a = String(Math.round(a)); b = String(Math.round(b)); if (a.length !== b.length || a === b) return false; var d = []; for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) d.push(i); return d.length === 2 && d[1] === d[0] + 1 && a[d[0]] === b[d[1]] && a[d[1]] === b[d[0]]; }

  function chain(t, vid, date, ti, trips) {
    var h = t.hsd || {}; if (!has(h.open)) return null;
    var prev, label, pk = null, pti = 0;
    if (ti > 0) { var pt = trips[ti - 1]; if (!pt || !pt.hsd || !has(pt.hsd.close)) return null; prev = n(pt.hsd.close); label = 'Trip ' + ti + '’s closing (same day)'; pk = date + '_' + vid; pti = ti - 1; }
    else { var p = prevLog(vid, date); if (!p) return null; var lt = p.e.trips[p.e.trips.length - 1]; if (!lt || !lt.hsd || !has(lt.hsd.close)) return null; prev = n(lt.hsd.close); label = 'closing of ' + fd(p.date) + (p.date !== (function () { var d = new Date(date + 'T00:00:00'); d.setDate(d.getDate() - 1); return d.toISOString().slice(0, 10); })() ? ' (last log before this day)' : ''); pk = p.key; pti = p.e.trips.length - 1; }
    var open = n(h.open), gap = open - prev; if (Math.abs(gap) <= FI_CONFIG.chainBreakTolerance) return null;
    /* likely cause */
    var sug = '', bk = (DB.bunkerReceipts || []).filter(function (b) { return b && b.vessel === vid && Math.abs((new Date(b.date) - new Date(date)) / 864e5) <= 2; });
    var xin = (DB.fuelTransfers || []).filter(function (x) { return x && x.toVessel === vid && Math.abs((new Date(x.date) - new Date(date)) / 864e5) <= 1; });
    if (gap > 0 && !n(h.recv) && bk.some(function (b) { return near(n(b.qty), gap); })) sug = 'There is a bunker receipt of ' + nf(gap) + ' L around this day — it looks added to the opening instead of “Received”. Put ' + nf(prev) + ' L as opening and ' + nf(gap) + ' L as received.';
    else if (gap > 0 && xin.some(function (x) { return near(n(x.qty), gap); })) sug = 'Diesel was transferred in (' + nf(gap) + ' L) — put it under “Received”, and opening = ' + nf(prev) + ' L.';
    else if (ti === 0 && trips.length > 1 && trips.some(function (x, j) { return j > 0 && x.hsd && near(n(x.hsd.open), prev); })) sug = 'Another trip of this day starts at ' + nf(prev) + ' L — the trips may be in the wrong order.';
    else if (swapped(open, prev)) sug = 'Looks like a typing slip (two digits swapped: ' + nf(prev) + ' ↔ ' + nf(open) + '). Opening should be ' + nf(prev) + ' L.';
    else if (gap < 0 && near(-gap, n(((trips[ti - 1] || {}).hsd || {}).out))) sug = 'The difference equals the diesel given out — it may have been taken off twice.';
    else sug = 'If the ' + (ti > 0 ? 'previous trip' : 'previous day') + '’s closing (' + nf(prev) + ' L) is right, the opening should be ' + nf(prev) + ' L. If the opening is right (fresh sounding), correct that closing instead.';
    var dir = gap < 0 ? 'lower' : 'higher';
    return { type: 'CHAIN_BREAK', severity: 'critical', title: '🔴 Opening does not match the ' + (ti > 0 ? 'previous trip' : 'previous closing'),
      detail: label.charAt(0).toUpperCase() + label.slice(1) + ': ' + nf(prev) + ' L → opening entered: ' + nf(open) + ' L' + (ti > 0 ? ' (Trip ' + (ti + 1) + ')' : '') + '. Gap ' + nf(Math.abs(gap)) + ' L (entered ' + dir + ').',
      suggest: sug, prevKey: pk, prevTi: pti, prevLabel: ti > 0 ? 'Trip ' + ti : fd(pk.split('_')[0]) + ' log', fixOpen: prev };
  }
  function maths(t) {
    var h = t.hsd || {}; if (!(has(h.open) || has(h.close))) return null;
    var me = n((t.me || {}).cons), dg = n((t.dg || {}).cons), cons = has(h.cons) ? n(h.cons) : me + dg, out = n(h.out);
    var exp = n(h.open) + n(h.recv) - out - n(h.close), diff = exp - cons;
    if (Math.abs(diff) <= Math.max(FI_CONFIG.mathToleranceLtr, 2)) return null;
    var sug = Math.abs((me + dg) - exp) <= 2 ? 'Main + D.G add up (' + nf(me + dg) + ' L) — only the total consumption box is wrong.' : diff > 0 ? nf(diff) + ' L more left the tank than was used — if it was given to another vessel / crane, enter it under “HSD given out”.' : nf(-diff) + ' L less left the tank than was used — check the closing sounding or a missing “Received”.';
    return { type: 'MATH_FRAUD', severity: 'critical', title: '🔴 Stock does not add up',
      detail: 'Opening ' + nf(n(h.open)) + ' + received ' + nf(n(h.recv)) + (out ? ' − given out ' + nf(out) : '') + ' − closing ' + nf(n(h.close)) + ' = ' + nf(exp) + ' L used, but ' + nf(cons) + ' L was logged. Difference ' + nf(Math.abs(diff)) + ' L.', suggest: sug };
  }
  function phantom(t, vid, date) {
    var h = t.hsd || {}, r = n(h.recv); if (r <= 0) return null;
    var v = vOf(vid), cap = capL(v), p = prevLog(vid, date); var lt = p && p.e.trips[p.e.trips.length - 1], pc = lt && lt.hsd && has(lt.hsd.close) ? n(lt.hsd.close) : (has(h.open) ? n(h.open) : null);
    if (pc == null) return null;
    if (!cap) return r > 1000 && pc > 0 && pc >= r * 1.5 ? { type: 'PHANTOM_RECV', severity: 'warning', title: '🟡 Large receipt while the tank still had more than it received', detail: 'Received ' + nf(r) + ' L when ' + nf(pc) + ' L was already on board.', suggest: 'Enter the diesel tank capacity in the vessel profile (Tanks → Fuel tank) so TugWatch can tell if this could fit in the tank.' } : null;
    if (pc + r > cap * 1.03) return { type: 'PHANTOM_RECV', severity: 'critical', title: '🔴 Received more than the tank can hold', detail: nf(pc) + ' L on board + ' + nf(r) + ' L received = ' + nf(pc + r) + ' L, but the tank holds ' + nf(cap) + ' L.', suggest: 'Either part of it was given straight to someone else (enter it under “HSD given out”), the received litres are wrong, or the tank capacity in the vessel profile is wrong.' };
    if (pc > cap * 0.7 && r > 500) return { type: 'PHANTOM_RECV', severity: 'warning', title: '🟡 Receipt when the tank was already ' + Math.round(pc / cap * 100) + '% full', detail: 'Received ' + nf(r) + ' L with ' + nf(pc) + ' L of ' + nf(cap) + ' L already on board.', suggest: 'Usually fine if planned for a long job; check the delivery note matches.' };
    return null;
  }
  function dgCheck(t, vid) {
    var d = t.dg || {}, cons = n(d.cons); if (cons <= 5) return null;
    var D = twDgOf(vid), Lr = learned(vid), ph = mins(d.phrs), sh = mins(d.shrs), tot = mins(d.hrs);
    var rp = (D.port && D.port.lph) || Lr.port, rs = (D.stbd && D.stbd.lph) || Lr.stbd, exp = 0, parts = [];
    if (ph || sh) { if (ph && rp) { exp += ph * rp; parts.push('port ' + ph.toFixed(1) + ' h × ' + rp.toFixed(1)); } if (sh && rs) { exp += sh * rs; parts.push('stbd ' + sh.toFixed(1) + ' h × ' + rs.toFixed(1)); } if ((ph && !rp) || (sh && !rs)) return null; }
    else if (tot) { var r = rp && rs ? Math.max(rp, rs) : rp || rs; if (!r) return null; exp = tot * r; parts.push(tot.toFixed(1) + ' h × ' + r.toFixed(1) + ' (the bigger D.G, as port/stbd hours were not split)'); }
    else return cons > 20 ? { type: 'DG_NOHRS', severity: 'warning', title: '🟡 D.G litres with no D.G hours', detail: nf(cons) + ' L burnt by the D.G but no hours were entered.', suggest: 'Enter the port / stbd D.G hours (or start–stop times) for this day.' } : null;
    if (cons <= exp * 1.3 + 10) return null;
    var src = (D.port && D.port.lph) || (D.stbd && D.stbd.lph) ? 'vessel profile' : 'this vessel’s own log';
    return { type: 'DG_HIGH', severity: 'warning', title: '🟡 D.G used more than normal for its hours', detail: 'Expected about ' + nf(exp) + ' L (' + parts.join(' + ') + ' L/hr, from the ' + src + ') — logged ' + nf(cons) + ' L, ' + Math.round((cons / exp - 1) * 100) + '% more.',
      suggest: (D.port || D.stbd ? '' : 'Enter each D.G’s side and normal L/hr in the vessel profile (Edit → Generators) so the check knows which D.G is bigger. ') + 'Check whether the hours were split right between port and stbd D.G.' };
  }
  function run(orig) {
    return function (trip, vesselId, date, avg) {
      var base = [];
      try { base = orig.apply(this, arguments).filter(function (f) { return ['CHAIN_BREAK', 'MATH_FRAUD', 'PHANTOM_RECV'].indexOf(f.type) < 0; }); } catch (e) {}
      try {
        var e = (DB.hsd || {})[date + '_' + vesselId], trips = (e && e.trips) || [], ti = Math.max(0, trips.indexOf(trip));
        [chain(trip, vesselId, date, ti, trips), maths(trip), phantom(trip, vesselId, date), dgCheck(trip, vesselId)].forEach(function (f) { if (f) base.unshift(f); });
        base.forEach(function (f) { if (!f.suggest) f.suggest = ({ RATE_HIGH: 'Check the running hours — too few hours for the litres makes the rate look impossible.', ZERO_CONS: 'Enter the main engine litres for this day.', SPIKE: 'Compare with the RPM / hour meter photos for this day.', VESSEL_OUTLIER: 'Compare engine size and the jobs done — a bigger tug or a long tow burns more.', PORT_STBD_RPM: 'Check the RPM counter readings or photos for both engines.' })[f.type] || ''; });
      } catch (x) { console.warn('anomaly', x); }
      return base;
    };
  }
  (function () { var t = setInterval(function () { if (typeof window.analyseTrip !== 'function' || typeof FI_CONFIG === 'undefined') return; clearInterval(t); if (window.analyseTrip.__tw) return; var w = run(window.analyseTrip); w.__tw = 1; window.analyseTrip = w; try { analyseTrip = w; } catch (e) {} }, 300); })();

  /* ✏ correct it right there */
  window.twFiFix = function (key, ti, type) {
    if (typeof twHsdEdit !== 'function') return twFlOpen && twFlOpen(key);
    twHsdEdit(key, ti || 0);
    setTimeout(function () { var id = type === 'CHAIN_BREAK' ? 'he-open' : /MATH|PHANTOM/.test(type) ? 'he-close' : /DG/.test(type) ? 'he-dgcons' : ''; var el = id && document.getElementById(id); if (el) { el.scrollIntoView({ block: 'center' }); el.focus(); el.select && el.select(); el.style.boxShadow = '0 0 0 3px #f59e0b'; } }, 250);
  };
  /* after a correction the report refreshes itself */
  (function () { var t = setInterval(function () { if (typeof window.twHsdEditSave !== 'function') return; clearInterval(t); var o = window.twHsdEditSave; if (o.__twFi) return; var w = function () { var r = o.apply(this, arguments); setTimeout(function () { var p = document.getElementById('p-fuel-intel'); if (p && p.classList.contains('on') && typeof renderFuelIntel === 'function') renderFuelIntel(); }, 300); return r; }; Object.keys(o).forEach(function (k) { w[k] = o[k]; }); w.__twFi = 1; window.twHsdEditSave = w; }, 700); })();
  /* open the report on the clicked vessel, at that day */
  window.twFiGo = function (vid, date) {
    window.__fiVid = vid; try { go('fuel-intel'); } catch (e) { var n0 = document.querySelector('[data-page=fuel-intel]'); if (n0) n0.click(); }
    setTimeout(function () { try { renderFuelIntel(); } catch (e) {} var c = document.getElementById('fi-card-' + vid); if (!c) return; var rows = [].filter.call(c.querySelectorAll('.fi-alert-row'), function (r) { return r.textContent.indexOf(date) >= 0; }); var tgt = rows[0] || c; tgt.scrollIntoView({ block: 'center' }); rows.forEach(function (r) { r.style.outline = '2px solid #f59e0b'; r.style.outlineOffset = '2px'; }); }, 500);
  };
  /* the vessel filter on the report page */
  TWUI.ensure('fi-vessel-select', function () {
    var p = document.getElementById('p-fuel-intel'); if (!p || !p.classList.contains('on') || p.querySelector('#tw-fi-vsel')) return;
    var r = document.getElementById('fi-range'); if (!r) return;
    var s = document.createElement('select'); s.id = 'tw-fi-vsel'; s.className = r.className || 'fi'; s.style.marginLeft = '6px'; s.style.width = 'auto';
    s.innerHTML = '<option value="">All vessels</option>' + (DB.vessels || []).filter(Boolean).map(function (v) { return '<option value="' + v.id + '"' + (v.id === window.__fiVid ? ' selected' : '') + '>' + String(v.name).replace(/</g, '') + '</option>'; }).join('');
    s.onchange = function () { window.__fiVid = s.value; renderFuelIntel(); }; r.insertAdjacentElement('afterend', s);
  });
  /* the fuel log edit form: what each D.G should burn */
  TWUI.ensure('dg-expected', function () {
    var m = document.getElementById('tw-hsd-ed'); if (!m) return; var box = document.getElementById('he-dgcalc'), vs = document.getElementById('he-vessel'); if (!box || !vs) return;
    var D = twDgOf(vs.value), lab = function (id, d, side) { var l = document.getElementById(id); l = l && l.closest('div') && l.closest('div').querySelector('.fl'); if (l) { var t = side + ' D.G hours' + (d ? ' (' + [d.kva ? d.kva + ' KVA' : d.kw ? d.kw + ' kW' : '', d.lph ? d.lph + ' L/h' : ''].filter(Boolean).join(' · ') + ')' : ''); if (l.textContent !== t) l.textContent = t; } };
    lab('he-dgph', D.port, 'Port'); lab('he-dgsh', D.stbd, 'Stbd');
    var L = learned(vs.value), rp = (D.port && D.port.lph) || L.port, rs = (D.stbd && D.stbd.lph) || L.stbd, ph = mins(document.getElementById('he-dgph').value), sh = mins(document.getElementById('he-dgsh').value);
    var ex = (ph && rp ? ph * rp : 0) + (sh && rs ? sh * rs : 0), id = 'tw-dg-exp', x = document.getElementById(id);
    if (!x) { x = document.createElement('div'); x.id = id; x.style.cssText = 'font-size:12px;margin-top:2px'; box.insertAdjacentElement('afterend', x); }
    var t = ex ? 'Normal for these hours ≈ ' + nf(ex) + ' L' + (n(document.getElementById('he-dgcons').value) > ex * 1.3 + 10 ? ' — ⚠ more than normal' : '') : '';
    if (x.textContent !== t) { x.textContent = t; x.style.color = /⚠/.test(t) ? '#b45309' : 'var(--t3)'; }
  });
  var st = document.createElement('style');
  st.textContent = '.tw-fi-sug{margin-top:5px;font-size:12px;color:#1e40af;background:#eff6ff;border-radius:8px;padding:5px 8px}.tw-fi-ed{margin-top:4px;font-size:11px;color:#15803d}.tw-fi-act{margin-top:6px;display:flex;gap:6px;flex-wrap:wrap}.tw-fi-only{font-size:12.5px;margin:0 0 10px;padding:8px 12px;border-radius:10px;background:#eff6ff;color:#1e3a8a}'
    + '[data-theme=dark] .tw-fi-sug{background:#172554;color:#bfdbfe}[data-theme=dark] .tw-fi-only{background:#172554;color:#bfdbfe}';
  document.head.appendChild(st);
})();
