/* ═══════════════════════════════════════════════════════════════════════
   9.99.0 — 🕵️ Fuel watch · 📅 Tug calendar · 🧹 Duplicates · 👤 typed by
   N1 pilferage watch: per tug per week — hour average against the tug’s
      own usual, closing gaps, diesel received with no bunker receipt,
      D.G litres with no D.G hours, typed hours above the meters,
      an oil change with no oil from stock → one score with the reasons
   N3 monthly diesel report for owners: fleet summary + a page per tug;
      print / save as PDF, Excel, or copy the summary to WhatsApp / email
   N4 bunker receipts ↔ “received” in the fuel log, by tug and month
   N5 duplicate finder for every register, with merge (and undo)
   N6 data health score per tug, with what to fix
   N7 “typed by / changed by” column on lists + filter by person
   N8 tug calendar: charter, towing job, port call, dry dock, breakdown,
      off hire, working, idle — per day; double bookings flagged;
      oil change due shown
   N9 idle-day cost: idle days × (daily running cost + charter rate)
   N11 Quick day from the phone home screen (/?quick=1)
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var PW = 'fuel-watch', PC = 'tug-calendar', PD = 'duplicates';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function n(x) { var v = parseFloat(String(x == null ? '' : x).replace(/,/g, '')); return isNaN(v) ? 0 : v; }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function fd(d) { try { return d ? fmtDate(d) : '—'; } catch (e) { return d || '—'; } }
  function addD(d, k) { return new Date(new Date(d + 'T00:00:00').getTime() + k * 864e5).toISOString().slice(0, 10); }
  function dd(a, b) { return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5); }
  function ym(d) { return String(d || '').slice(0, 7); }
  function addM(y, k) { var d = new Date(y + '-01T00:00:00'); d.setMonth(d.getMonth() + k); return d.toISOString().slice(0, 7); }
  function lastDay(y) { return addD(addM(y, 1) + '-01', -1); }
  function mname(y) { var d = new Date(y + '-01T00:00:00'); return d.toLocaleString('en-GB', { month: 'long', year: 'numeric' }); }
  function vs() { return (DB.vessels || []).filter(function (v) { return v && v.id && v.name; }); }
  function vn(id) { var v = vs().filter(function (x) { return x.id === id; })[0]; return v ? v.name : (id || '—'); }
  function L(k) { return (window.DB && DB[k] || []).filter(Boolean); }
  function arr(k) { if (!Array.isArray(DB[k])) DB[k] = (DB[k] && typeof DB[k] === 'object' ? Object.keys(DB[k]).map(function (q) { return DB[k][q]; }).filter(Boolean) : []); /* 9.99.76: convert, never wipe */ return DB[k]; }
  function obj(k) { if (!DB[k] || typeof DB[k] !== 'object' || Array.isArray(DB[k])) DB[k] = {}; return DB[k]; }
  function boss() { return !!(window.CU && /master|admin/i.test(CU.role || '')); }
  function who() { return window.CU ? (CU.name || CU.username || '') : ''; }
  function save(cols, what) { try { saveDB(); } catch (e) {} try { TWSync.syncNow(cols); } catch (e) {} if (what) try { audit(what, 'var(--accent)'); } catch (e) {} }
  function nf(x) { return x == null ? '—' : (Math.round(x * 10) / 10).toLocaleString('en-IN'); }
  function n0(x) { return x == null ? '—' : Math.round(x).toLocaleString('en-IN'); }
  function inr(x) { return '₹' + Math.round(x || 0).toLocaleString('en-IN'); }
  function med(a) { a = a.filter(function (x) { return x != null && isFinite(x); }).sort(function (x, y) { return x - y; }); return a.length ? a[Math.floor((a.length - 1) / 2)] : null; }
  function opt(list, sel) { return list.map(function (x) { var v = Array.isArray(x) ? x[0] : x, l = Array.isArray(x) ? x[1] : x; return '<option value="' + E(v) + '"' + (v === sel ? ' selected' : '') + '>' + E(l) + '</option>'; }).join(''); }
  function close(id) { var m = $i(id); if (m) m.remove(); }
  function modal(id, title, sub, body, foot, w) {
    close(id); var m = document.createElement('div'); m.id = id; m.className = 'overlay on'; m.style.zIndex = 10070;
    m.innerHTML = '<div class="modal" style="max-width:' + (w || 640) + 'px"><div class="modal-title">' + title + '</div>' + (sub ? '<div class="modal-sub">' + sub + '</div>' : '') + body + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'' + id + '\').remove()">Close</button>' + (foot || '') + '</div></div>';
    document.body.appendChild(m); return m;
  }
  function mon(d) { var x = new Date(d + 'T00:00:00'), k = (x.getDay() + 6) % 7; return addD(d, -k); }
  function FL() { return window.twFl || null; }
  function active() { var since = addD(td(), -120), H = DB.hsd || {}, on = {}; Object.keys(H).forEach(function (k) { var e = H[k]; if (e && e.vessel && e.date >= since) on[e.vessel] = 1; }); var A = vs().filter(function (v) { return on[v.id]; }); return A.length ? A : vs().slice(0, 0); }

  /* ═════════════ day lines with meter steps (shared by N1 / N3 / N6) ═════════════ */
  var DC = { t: 0, n: -1, v: {} };
  function allLines(vid) {
    var ks = (window.__twDataRev || 0), now = Date.now();
    if (DC.n !== ks || DC.h !== DB.hsd || now - DC.t > 60000) DC = { t: now, n: ks, v: {}, h: DB.hsd };
    if (DC.v[vid]) return DC.v[vid];
    var F = FL(); if (!F) return [];
    var D = F.daysOf(vid, '1990-01-01', td()), prev = { pHM: null, sHM: null, close: null, date: '' }, out = [];
    D.forEach(function (d) {
      var ph = d.pHM && prev.pHM && d.pHM >= prev.pHM && d.pHM - prev.pHM <= 30 ? d.pHM - prev.pHM : null, sh = d.sHM && prev.sHM && d.sHM >= prev.sHM && d.sHM - prev.sHM <= 30 ? d.sHM - prev.sHM : null;
      var o = Object.assign({}, d, { hmRun: ph != null || sh != null ? (ph || 0) + (sh || 0) : null, meterH: ph != null || sh != null ? Math.max(ph || 0, sh || 0) : null, prevClose: prev.close, prevDate: prev.date });
      o.gapOpen = d.open != null && prev.close != null && dd(prev.date, d.date) <= 3 ? d.open - prev.close : null;
      o.gapDay = d.open != null && d.close != null ? d.close - (d.open + d.recv - d.main - d.dg - d.given) : null;
      out.push(o);
      if (d.pHM) prev.pHM = d.pHM; if (d.sHM) prev.sHM = d.sHM; if (d.close != null) { prev.close = d.close; prev.date = d.date; }
    });
    DC.v[vid] = out; return out;
  }
  function lines(vid, from, to) { return allLines(vid).filter(function (d) { return d.date >= from && d.date <= to; }); }
  var RCN = { t: 0, v: null };
  function recon() { var now = Date.now(), k = (window.__twDataRev || 0); if (RCN.v && RCN.k === k && now - RCN.t < 60000) return RCN.v; var r = { rows: [], orphans: [] }; try { r = twBunkerReconData(); } catch (e) {} RCN = { t: now, k: k, v: r }; return r; }
  function orphansOf(vid, from, to) { try { return (recon().orphans || []).filter(function (o) { return o.vid === vid && o.d >= from && o.d <= to; }); } catch (e) { return []; } }

  /* ═════════════ N1 pilferage watch ═════════════ */
  function weekStats(vid, wk) {
    var to = addD(wk, 6), Ls = lines(vid, wk, to > td() ? td() : to), w = { wk: wk, vid: vid, days: Ls.length, main: 0, hm: 0, mainHm: 0, dg: 0, dgH: 0, gap: 0, gapDays: [], dgNoH: 0, dgNoHDays: [], typedOver: [], recv: 0 };
    Ls.forEach(function (d) {
      w.main += d.main; w.dg += d.dg; w.dgH += d.dgH || 0; w.recv += d.recv;
      if (d.hmRun) { w.hm += d.hmRun; w.mainHm += d.main; }
      var g = Math.abs(d.gapOpen || 0) > 5 ? Math.abs(d.gapOpen) : 0, g2 = Math.abs(d.gapDay || 0) > 5 ? Math.abs(d.gapDay) : 0;
      if (g + g2) { w.gap += g + g2; w.gapDays.push({ d: d.date, key: d.key, l: g + g2 }); }
      if (d.dg > 20 && !(d.dgH > 0)) { w.dgNoH += d.dg; w.dgNoHDays.push({ d: d.date, key: d.key, l: d.dg }); }
      if (d.typed != null && d.meterH != null && d.typed - d.meterH > 1) w.typedOver.push({ d: d.date, key: d.key, t: d.typed, m: d.meterH });
    });
    w.hourAvg = w.hm ? w.mainHm / w.hm : null; w.dgLph = w.dgH ? w.dg / w.dgH : null;
    w.orph = orphansOf(vid, wk, to); w.orphL = w.orph.reduce(function (a, o) { return a + n(o.q); }, 0);
    w.oilNoStock = L('lubeOil').filter(function (r) { return r.vessel === vid && r.date >= wk && r.date <= to && (r.flags || []).indexOf('no oil from stock') >= 0; }).length;
    return w;
  }
  var WC = { t: 0, v: null };
  function watch(weeks) {
    weeks = weeks || 8; var now = Date.now(), wk = (window.__twDataRev || 0); if (WC.v && WC.w === weeks && WC.k === wk && now - WC.t < 60000) return WC.v;
    var cur = mon(td()), out = {};
    active().forEach(function (v) {
      var W = []; for (var i = weeks + 11; i >= 0; i--) W.push(weekStats(v.id, addD(cur, -7 * i)));
      out[v.id] = W.slice(-weeks).map(function (w, j) {
        var base = W.slice(0, W.length - weeks + j).slice(-12), bh = med(base.map(function (x) { return x.hourAvg; })), bd = med(base.map(function (x) { return x.dgLph; }));
        var sc = 0, why = [];
        if (w.days === 0) return Object.assign(w, { score: null, why: ['no fuel log this week'] });
        if (w.days < 3) return Object.assign(w, { score: null, why: ['only ' + w.days + ' day(s) logged — scored from 3 days'] });
        if (w.hourAvg && bh) { var r = w.hourAvg / bh; w.ratio = r; if (r > 1.3) { sc += 35; } else if (r > 1.2) { sc += 25; } else if (r > 1.1) { sc += 15; } if (r > 1.1) why.push('Hour average ' + w.hourAvg.toFixed(1) + ' L per engine-hour — ' + Math.round((r - 1) * 100) + '% above this tug’s usual ' + bh.toFixed(1)); }
        if (w.gap > 500) sc += 30; else if (w.gap > 200) sc += 20; else if (w.gap > 50) sc += 10; if (w.gap > 50) why.push(n0(w.gap) + ' L of stock that does not add up (closing / opening gaps on ' + w.gapDays.length + ' day' + (w.gapDays.length === 1 ? '' : 's') + ')');
        if (w.orphL > 0) { sc += 20; why.push(n0(w.orphL) + ' L “received” in the fuel log with no bunker receipt'); }
        if (w.dgNoH > 50) { sc += 15; why.push(n0(w.dgNoH) + ' L burnt by the D.G with no D.G hours typed'); }
        if (w.dgLph && bd && w.dgLph > bd * 1.25 && w.dgH >= 10) { sc += 10; why.push('D.G ' + w.dgLph.toFixed(1) + ' L/h against its usual ' + bd.toFixed(1)); }
        if (w.typedOver.length >= 2) { sc += 10; why.push('Running hours typed higher than the meters on ' + w.typedOver.length + ' days (makes the average look normal)'); }
        if (w.oilNoStock) { sc += 5; why.push('Oil change with no oil taken from stock'); }
        w.base = bh; w.score = Math.min(100, sc); w.why = why; return w;
      });
    });
    WC = { t: now, w: weeks, k: wk, v: out }; return out;
  }
  function lvl(s) { return s == null ? ['#94a3b8', '—'] : s >= 60 ? ['#dc2626', 'High'] : s >= 35 ? ['#ea580c', 'Watch'] : ['#16a34a', 'OK']; }
  window.twWatchWeek = function (vid, wk) {
    var w = (watch(8)[vid] || []).filter(function (x) { return x.wk === wk; })[0]; if (!w) return;
    var lv = lvl(w.score), link = function (k, d) { return '<a href="#" onclick="event.preventDefault();document.getElementById(\'tw-ww\').remove();twFlOpen(\'' + E(k) + '\')">' + fd(d) + '</a>'; };
    modal('tw-ww', '🕵️ ' + E(vn(vid)) + ' — week of ' + fd(wk), 'Score <b style="color:' + lv[0] + '">' + (w.score == null ? '—' : w.score) + ' · ' + lv[1] + '</b>. These are reasons to look, not proof — check the days below.',
      '<ul class="fw-why">' + (w.why.length ? w.why.map(function (x) { return '<li>' + E(x) + '</li>'; }).join('') : '<li>Nothing unusual.</li>') + '</ul>'
      + '<div class="fw-g"><div><b>' + n0(w.main) + ' L</b><span>main engines</span></div><div><b>' + nf(w.hm) + ' h</b><span>engine-hours (meters)</span></div><div><b>' + (w.hourAvg ? w.hourAvg.toFixed(1) : '—') + '</b><span>L / engine-hour' + (w.base ? ' (usual ' + w.base.toFixed(1) + ')' : '') + '</span></div><div><b>' + n0(w.dg) + ' L</b><span>D.G · ' + nf(w.dgH) + ' h</span></div><div><b>' + n0(w.recv) + ' L</b><span>received</span></div></div>'
      + (w.gapDays.length ? '<div class="oc-h">Days that do not add up</div>' + w.gapDays.map(function (g) { return '<div>' + link(g.key, g.d) + ' — ' + n0(g.l) + ' L</div>'; }).join('') : '')
      + (w.orph.length ? '<div class="oc-h">Received without a bunker receipt</div>' + w.orph.map(function (o) { return '<div>' + link(o.d + '_' + vid, o.d) + ' — ' + n0(o.q) + ' L</div>'; }).join('') : '')
      + (w.dgNoHDays.length ? '<div class="oc-h">D.G litres with no hours</div>' + w.dgNoHDays.map(function (g) { return '<div>' + link(g.key, g.d) + ' — ' + n0(g.l) + ' L</div>'; }).join('') : '')
      + (w.typedOver.length ? '<div class="oc-h">Hours typed above the meters</div>' + w.typedOver.map(function (g) { var F = FL(); return '<div>' + link(g.key, g.d) + ' — typed ' + F.hmT(g.t) + ', meters ' + F.hmT(g.m) + '</div>'; }).join('') : ''), '', 620);
  };

  /* ═════════════ N6 data health ═════════════ */
  function health(vid) {
    var from = addD(td(), -30), to = addD(td(), -1), Ls = lines(vid, from, to), parts = [], fix = [];
    var p = function (k, got, max, txt) { parts.push({ k: k, got: got, max: max }); if (got < max * 0.95 && txt) fix.push(txt); };
    var days = Ls.length; p('Fuel log every day', Math.min(30, days) / 30 * 30, 30, (30 - days) + ' of the last 30 days have no fuel log');
    var met = Ls.filter(function (d) { return d.pHM || d.sHM; }).length; p('Hour meter readings', days ? met / days * 15 : 0, 15, days - met ? (days - met) + ' logged days without hour meter readings' : '');
    var ch = Ls.filter(function (d) { return d.gapOpen != null; }), chOk = ch.filter(function (d) { return Math.abs(d.gapOpen) <= 5 && !(Math.abs(d.gapDay || 0) > 5); }).length; p('Stock adds up day to day', ch.length ? chOk / ch.length * 15 : (days ? 15 : 0), 15, ch.length - chOk ? (ch.length - chOk) + ' days where opening ≠ yesterday’s closing or the day does not add up' : '');
    var typ = Ls.filter(function (d) { return d.meterH != null; }), tOk = typ.filter(function (d) { return d.typed != null && Math.abs(d.typed - d.meterH) <= Math.max(0.75, 0.25 * Math.max(d.typed, d.meterH)); }).length; p('Typed hours match the meters', typ.length ? tOk / typ.length * 10 : (days ? 10 : 0), 10, typ.length - tOk ? (typ.length - tOk) + ' days where typed hours differ from the meters' : '');
    var R = []; try { R = (recon().rows || []).filter(function (r) { return r.b.vessel === vid && r.b.date >= from; }); } catch (e) {}
    var rOk = R.filter(function (r) { return r.logOk; }).length, orph = orphansOf(vid, from, to).length; p('Bunker receipts match the log', (R.length + orph) ? rOk / (R.length + orph) * 10 : 10, 10, (R.length - rOk + orph) ? (R.length - rOk + orph) + ' bunker receipt(s) / receipts not matching the fuel log' : '');
    var E4 = (window.twOilEngs || []).filter(function (e) { try { return twOilFitted(vid, e.k); } catch (x) { return false; } }), set = E4.filter(function (e) { try { return twOilState(vid, e.k).last; } catch (x) { return false; } }).length; p('Oil change start points', E4.length ? set / E4.length * 10 : 10, 10, E4.length - set ? (E4.length - set) + ' engine(s) without the last oil change entered' : '');
    var pend = L('materials').filter(function (m) { return m.vessel === vid && !m.stock && String(m.date || '') >= ((DB.masterConfig || {}).storesSince || td()) && dd(m.date, td()) > 3; }).length; p('Deliveries confirmed on board', pend ? Math.max(0, 5 - pend) : 5, 5, pend ? pend + ' material deliveries not confirmed on board' : '');
    var dup = 0; try { dup = dups().filter(function (g) { return g.recs.some(function (r) { return r.vessel === vid; }); }).length; } catch (e) {} p('No duplicate entries', dup ? Math.max(0, 5 - dup) : 5, 5, dup ? dup + ' possible duplicate entr' + (dup === 1 ? 'y' : 'ies') + ' — see 🧹 Duplicates' : '');
    var sc = Math.round(parts.reduce(function (a, x) { return a + x.got; }, 0));
    return { score: sc, parts: parts, fix: fix };
  }
  window.twHealth = health;

  /* ═════════════ N3 monthly report ═════════════ */
  function rateOf(y) { var R = L('bunkerReceipts').filter(function (b) { return n(b.rate) && ym(b.date) <= y; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 6).map(function (b) { return n(b.rate); }); return med(R); }
  function monthOf(vid, y) {
    var Lg = typeof twFuelLedger === 'function' ? twFuelLedger(vid, y) : null; if (!Lg) return null;
    var t = Lg.tot, prevAvg = []; for (var i = 1; i <= 6; i++) { try { var p = twFuelLedger(vid, addM(y, -i)).tot.hourAvg; if (p) prevAvg.push(p); } catch (e) {} }
    var work = Lg.lines.filter(function (l) { return l.main > 0; }).length, logged = Lg.lines.length, D = dd(y + '-01', lastDay(y)) + 1;
    var oil = L('lubeOil').filter(function (r) { return r.vessel === vid && ym(r.date) === y && r.type === 'Oil change' && !r.backfill; });
    var ws = (watch(8)[vid] || []).filter(function (w) { return ym(w.wk) === y || ym(addD(w.wk, 6)) === y; }), mx = ws.reduce(function (a, w) { return Math.max(a, w.score || 0); }, 0);
    return { vid: vid, y: y, Lg: Lg, t: t, usual: med(prevAvg), work: work, logged: logged, days: D, idle: logged - work, oil: oil, watchMax: ws.length ? mx : null, rate: rateOf(y) };
  }
  function reportHTML(y) {
    var M = vs().map(function (v) { return monthOf(v.id, y); }).filter(function (m) { return m && m.logged; }), co = '';
    try { co = ((DB.companies || []).filter(Boolean)[0] || {}).name || ''; } catch (e) {}
    var tot = M.reduce(function (a, m) { a.main += m.t.main; a.dg += m.t.dg; a.recv += m.t.recv; a.given += m.t.given; a.hm += m.t.hm; a.cost += (m.t.main + m.t.dg) * (m.rate || 0); return a; }, { main: 0, dg: 0, recv: 0, given: 0, hm: 0, cost: 0 });
    var row = function (m) { var d = m.t.hourAvg && m.usual ? (m.t.hourAvg / m.usual - 1) * 100 : null; return '<tr><td><b>' + E(vn(m.vid)) + '</b></td><td>' + m.work + ' / ' + m.days + '</td><td>' + nf(m.t.hm) + '</td><td>' + n0(m.t.main) + '</td><td>' + n0(m.t.dg) + '</td><td>' + n0(m.t.main + m.t.dg) + '</td><td>' + n0(m.t.recv) + '</td><td>' + n0(m.t.given) + '</td><td>' + n0(m.t.open) + '</td><td>' + n0(m.t.close) + '</td><td>' + (m.t.hourAvg ? m.t.hourAvg.toFixed(1) : '—') + (d != null ? ' <small style="color:' + (d > 10 ? '#dc2626' : d < -10 ? '#16a34a' : '#64748b') + '">' + (d > 0 ? '+' : '') + Math.round(d) + '%</small>' : '') + '</td><td>' + (m.rate ? inr((m.t.main + m.t.dg) * m.rate) : '—') + '</td></tr>'; };
    var h = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Diesel report ' + E(mname(y)) + '</title><style>body{font-family:Arial,Helvetica,sans-serif;color:#0f172a;margin:24px;font-size:12px}h1{font-size:20px;margin:0}h2{font-size:15px;margin:18px 0 6px;color:#0b2545}table{border-collapse:collapse;width:100%;margin:6px 0}th,td{border:1px solid #cbd5e1;padding:4px 6px;text-align:right}th{background:#0b2545;color:#fff;font-size:11px}td:first-child,th:first-child{text-align:left}.sub{color:#64748b;font-size:11px}.pg{page-break-before:always}.k{display:inline-block;border:1px solid #cbd5e1;border-radius:8px;padding:6px 10px;margin:0 6px 6px 0}.k b{display:block;font-size:16px}ul{margin:4px 0 0 18px;padding:0}@media print{body{margin:10mm}}</style></head><body>'
      + '<h1>Diesel report — ' + E(mname(y)) + '</h1><div class="sub">' + E(co) + ' · made by TugWatch on ' + fd(td()) + ' · litres from the daily fuel logs, hours from the engine hour meters</div>'
      + '<div style="margin-top:10px"><span class="k"><b>' + n0(tot.main + tot.dg) + ' L</b>burnt (main ' + n0(tot.main) + ' + D.G ' + n0(tot.dg) + ')</span><span class="k"><b>' + n0(tot.recv) + ' L</b>received</span><span class="k"><b>' + n0(tot.given) + ' L</b>given out</span><span class="k"><b>' + nf(tot.hm) + ' h</b>engine-hours</span>' + (tot.cost ? '<span class="k"><b>' + inr(tot.cost) + '</b>diesel cost (at bunker rate)</span>' : '') + '</div>'
      + '<h2>Fleet summary</h2><table><thead><tr><th>Tug</th><th>Days working</th><th>Engine-hours</th><th>Main L</th><th>D.G L</th><th>Total L</th><th>Received</th><th>Given out</th><th>Opening</th><th>Closing</th><th>L / engine-hour (vs usual)</th><th>Cost</th></tr></thead><tbody>' + M.map(row).join('') + '</tbody></table>';
    M.forEach(function (m) {
      var notes = []; if (m.watchMax != null && m.watchMax >= 35) notes.push('Fuel watch score up to ' + m.watchMax + ' this month — see the week details in TugWatch');
      if (m.t.f1) notes.push(m.t.f1 + ' day(s) where typed running hours did not match the meters');
      if (m.oil.length) notes.push('Oil changed: ' + m.oil.map(function (o) { return o.engine + ' ' + fd(o.date); }).join(', '));
      if (m.idle > 0) notes.push(m.idle + ' logged day(s) without main engine running');
      var wk = {}; m.Lg.lines.forEach(function (l) { var k = mon(l.date); var o = wk[k] = wk[k] || { main: 0, dg: 0, hm: 0, mh: 0, recv: 0 }; o.main += l.main; o.dg += l.dg; o.recv += l.recv; if (l.hmRun) { o.hm += l.hmRun; o.mh += l.main; } });
      h += '<div class="pg"></div><h2>' + E(vn(m.vid)) + ' — ' + E(mname(y)) + '</h2><table><thead><tr><th>Opening</th><th>Received</th><th>Main</th><th>D.G</th><th>Given out</th><th>Closing</th><th>Engine-hours</th><th>L / engine-hour</th><th>L / RPM</th><th>D.G L/h</th></tr></thead><tbody><tr><td>' + n0(m.t.open) + '</td><td>' + n0(m.t.recv) + '</td><td>' + n0(m.t.main) + '</td><td>' + n0(m.t.dg) + '</td><td>' + n0(m.t.given) + '</td><td>' + n0(m.t.close) + '</td><td>' + nf(m.t.hm) + '</td><td>' + (m.t.hourAvg ? m.t.hourAvg.toFixed(1) : '—') + '</td><td>' + (m.t.avgRpm ? m.t.avgRpm.toFixed(2) : '—') + '</td><td>' + (m.t.dgLph ? m.t.dgLph.toFixed(1) : '—') + '</td></tr></tbody></table>'
        + '<table><thead><tr><th>Week of</th><th>Main L</th><th>D.G L</th><th>Received</th><th>Engine-hours</th><th>L / engine-hour</th></tr></thead><tbody>' + Object.keys(wk).sort().map(function (k) { var o = wk[k]; return '<tr><td>' + fd(k) + '</td><td>' + n0(o.main) + '</td><td>' + n0(o.dg) + '</td><td>' + n0(o.recv) + '</td><td>' + nf(o.hm) + '</td><td>' + (o.hm ? (o.mh / o.hm).toFixed(1) : '—') + '</td></tr>'; }).join('') + '</tbody></table>'
        + (notes.length ? '<ul>' + notes.map(function (x) { return '<li>' + E(x) + '</li>'; }).join('') + '</ul>' : '');
    });
    return { html: h + '</body></html>', M: M, tot: tot };
  }
  window.twMonthReport = reportHTML;
  window.twReportPrint = function (y) { var R = reportHTML(y), w = window.open('', '_blank'); if (!w) return uiAlert('Allow pop-ups to print the report.'); w.document.write(R.html); w.document.close(); setTimeout(function () { try { w.focus(); w.print(); } catch (e) {} }, 400); };
  window.twReportExcel = function (y) {
    var R = reportHTML(y), S = [['Tug', 'Days working', 'Days in month', 'Engine-hours', 'Main L', 'D.G L', 'Total L', 'Received L', 'Given out L', 'Opening L', 'Closing L', 'L per engine-hour', 'Usual L per engine-hour', 'L per RPM', 'D.G L/h', 'Diesel rate', 'Cost']];
    R.M.forEach(function (m) { var r = function (x, k) { return x == null ? '' : Math.round(x * k) / k; }; S.push([vn(m.vid), m.work, m.days, r(m.t.hm, 10), r(m.t.main, 1), r(m.t.dg, 1), r(m.t.main + m.t.dg, 1), r(m.t.recv, 1), r(m.t.given, 1), r(m.t.open, 1), r(m.t.close, 1), r(m.t.hourAvg, 100), r(m.usual, 100), r(m.t.avgRpm, 1000), r(m.t.dgLph, 100), m.rate || '', m.rate ? Math.round((m.t.main + m.t.dg) * m.rate) : '']); });
    var sheets = [{ name: 'Fleet ' + y, rows: S }];
    R.M.forEach(function (m) { var rows = [['Date', 'PHM', 'STBD HM', 'Engine-hours', 'Opening', 'Received', 'Main', 'D.G', 'Given out', 'Closing', 'L per engine-hour']]; m.Lg.lines.forEach(function (l) { rows.push([l.date, l.pHM || '', l.sHM || '', l.hmRun != null ? Math.round(l.hmRun * 10) / 10 : '', l.open == null ? '' : l.open, l.recv || '', l.main || '', l.dg || '', l.given || '', l.close == null ? '' : l.close, l.hourAvg ? Math.round(l.hourAvg * 100) / 100 : '']); }); sheets.push({ name: String(vn(m.vid)).slice(0, 28), rows: rows }); });
    if (typeof twExcelDownload === 'function') twExcelDownload(sheets, 'TugWatch_Diesel_Report_' + y); else uiAlert('Excel is not available.');
  };
  window.twReportText = function (y) {
    var R = reportHTML(y), t = '*Diesel report — ' + mname(y) + '*\n' + R.M.map(function (m) { return '• ' + vn(m.vid) + ': ' + n0(m.t.main + m.t.dg) + ' L (main ' + n0(m.t.main) + ', D.G ' + n0(m.t.dg) + '), ' + nf(m.t.hm) + ' engine-h, ' + (m.t.hourAvg ? m.t.hourAvg.toFixed(1) + ' L/engine-h' : '') + (m.usual && m.t.hourAvg ? ' (usual ' + m.usual.toFixed(1) + ')' : '') + ', closing ' + n0(m.t.close) + ' L'; }).join('\n') + '\n*Fleet:* ' + n0(R.tot.main + R.tot.dg) + ' L burnt, ' + n0(R.tot.recv) + ' L received' + (R.tot.cost ? ', ≈ ' + inr(R.tot.cost) : '');
    try { navigator.clipboard.writeText(t); toast('Summary copied — paste it in WhatsApp or an email', 'var(--ok)'); } catch (e) { prompt('Copy this:', t); }
    return t;
  };

  /* ═════════════ the Fuel watch page (N1 · N4 · N6 · N3) ═════════════ */
  var SW = { tab: 'watch', y: '', b: 'issues' };
  window.twFwSet = function (k, v) { SW[k] = v; twRenderWatch(); };
  window.twRenderWatch = function () {
    var p = $i('p-' + PW); if (!p) return;
    var tabs = [['watch', '🕵️ Pilferage watch'], ['bunker', '🧾 Bunker ↔ fuel log'], ['health', '🩺 Data health'], ['report', '📄 Monthly report']], h = '';
    h += '<div class="page-hdr"><div><div class="page-hdr-title">🕵️ Fuel watch</div><div style="font-size:11.5px;color:var(--t3)">Each tug is compared with its own usual. A high score is a reason to look at those days, not proof.</div></div></div>'
      + '<div class="fl-tabs">' + tabs.map(function (t) { return '<button class="' + (SW.tab === t[0] ? 'on' : '') + '" onclick="twFwSet(\'tab\',\'' + t[0] + '\')">' + t[1] + '</button>'; }).join('') + '</div>';
    if (SW.tab === 'watch') {
      var W = watch(8), AC = active(), weeks = (W[(AC[0] || {}).id] || []).map(function (w) { return w.wk; });
      h += '<div class="data-card" style="padding:0;overflow:auto"><table class="oc-t fw-t" data-nosort="1"><thead><tr><th>Tug</th>' + weeks.map(function (w) { return '<th>' + fd(w).replace(/ \d{4}$/, '') + '</th>'; }).join('') + '</tr></thead><tbody>'
        + (AC.length ? '' : '<tr><td class="oc-sub">No fuel logs in the last 4 months.</td></tr>') + AC.map(function (v) { return '<tr><td><b>' + E(v.name) + '</b></td>' + (W[v.id] || []).map(function (w) { var l = lvl(w.score); return '<td class="fw-c" onclick="twWatchWeek(\'' + E(v.id) + '\',\'' + w.wk + '\')" title="' + E(w.why.join('\n')) + '"><span style="background:' + l[0] + '">' + (w.score == null ? '—' : w.score) + '</span><small>' + (w.hourAvg ? w.hourAvg.toFixed(1) + ' L/eh' : w.days ? w.days + ' d' : '') + '</small></td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'
        + '<div class="fl-note">Score parts: hour average above the tug’s own 12-week usual (up to 35) · stock that does not add up (up to 30) · received with no bunker receipt (20) · D.G litres with no D.G hours (15) · D.G litres per hour high (10) · typed hours above the meters (10) · oil change with no oil from stock (5). 35+ = watch, 60+ = high (also in Alerts). Click a week for the days.</div>';
    } else if (SW.tab === 'bunker') {
      var R = { rows: [], orphans: [] }; try { R = twBunkerReconData(); } catch (e) {}
      var y = SW.y || ym(td()), rows = R.rows.filter(function (r) { return ym(r.b.date) === y; }), orph = R.orphans.filter(function (o) { return ym(o.d) === y; });
      var byV = {}; vs().forEach(function (v) { byV[v.id] = { rc: 0, lg: 0, n: 0, bad: 0 }; });
      rows.forEach(function (r) { var o = byV[r.b.vessel]; if (!o) return; o.rc += n(r.b.qty); o.n++; if (r.logOk === false) o.bad++; if (r.log) o.lg += n(r.log.q); });
      orph.forEach(function (x) { if (byV[x.vid]) { byV[x.vid].lg += n(x.q); byV[x.vid].bad++; } });
      var show = SW.b === 'all' ? rows : rows.filter(function (r) { return r.issues.length; });
      h += '<div class="fl-bar"><input class="fi" type="month" value="' + y + '" onchange="twFwSet(\'y\',this.value)"><select class="fi" onchange="twFwSet(\'b\',this.value)">' + opt([['issues', 'Only problems'], ['all', 'All receipts']], SW.b) + '</select><button class="btn btn-outline btn-sm" onclick="if(typeof twBunkerReconExcel===\'function\')twBunkerReconExcel()">📊 Excel</button></div>'
        + '<div class="data-card" style="padding:0;overflow:auto"><table class="oc-t"><thead><tr><th>Tug</th><th class="r">Bunker receipts</th><th class="r">Litres on receipts</th><th class="r">Received in fuel log</th><th class="r">Difference</th><th>Problems</th></tr></thead><tbody>'
        + vs().map(function (v) { var o = byV[v.id], df = o.lg - o.rc; if (!o.n && !o.lg) return ''; return '<tr><td><b>' + E(v.name) + '</b></td><td class="r">' + o.n + '</td><td class="r">' + n0(o.rc) + '</td><td class="r">' + n0(o.lg) + '</td><td class="r" style="color:' + (Math.abs(df) > 50 ? '#dc2626' : 'inherit') + '">' + (df > 0 ? '+' : '') + n0(df) + '</td><td>' + (o.bad ? '<span class="oc-bad">' + o.bad + '</span>' : '<span class="oc-ok">✓</span>') + '</td></tr>'; }).join('') + '</tbody></table></div>'
        + '<div class="oc-h" style="margin-top:12px">Receipts</div><div class="data-card" style="padding:0;overflow:auto"><table class="oc-t"><thead><tr><th>Date</th><th>Tug</th><th>Receipt</th><th>Supplier</th><th class="r">Litres</th><th>Fuel log</th><th>Problems</th><th></th></tr></thead><tbody>'
        + (show.length ? show.map(function (r) { var b = r.b; return '<tr><td>' + fd(b.date) + '</td><td>' + E(vn(b.vessel)) + '</td><td>' + E(b.receiptNo || '') + '</td><td class="oc-sub">' + E(b.supplier || '') + '</td><td class="r">' + n0(n(b.qty)) + '</td><td>' + E(r.logTxt) + '</td><td class="oc-sub">' + E(r.issues.join(' · ')) + '</td><td>' + (r.log ? '<button class="btn btn-ghost btn-sm" onclick="twFlOpen(\'' + E(r.log.d + '_' + b.vessel) + '\')">Open day</button>' : (r.logOk === false ? '<button class="btn btn-ghost btn-sm" onclick="if(typeof twBunkerToLog===\'function\')twBunkerToLog([\'' + E(b.id) + '\']);else twFlOpen(\'' + E(b.date + '_' + b.vessel) + '\')">⛽ Add to log</button>' : '')) + '</td></tr>'; }).join('') : '<tr><td colspan="8" class="oc-sub">No problems this month.</td></tr>') + '</tbody></table></div>'
        + '<div class="oc-h" style="margin-top:12px">Received in the fuel log with no bunker receipt</div><div class="data-card" style="padding:0;overflow:auto"><table class="oc-t"><thead><tr><th>Date</th><th>Tug</th><th class="r">Litres</th><th></th></tr></thead><tbody>'
        + (orph.length ? orph.map(function (o) { return '<tr><td>' + fd(o.d) + '</td><td>' + E(vn(o.vid)) + '</td><td class="r">' + n0(o.q) + '</td><td><button class="btn btn-ghost btn-sm" onclick="twFlOpen(\'' + E(o.d + '_' + o.vid) + '\')">Open day</button> <button class="btn btn-ghost btn-sm" onclick="go(\'bunker\')">+ Bunker receipt</button></td></tr>'; }).join('') : '<tr><td colspan="4" class="oc-sub">None.</td></tr>') + '</tbody></table></div>';
    } else if (SW.tab === 'health') {
      h += '<div class="fw-hg">' + active().map(function (v) { var H = health(v.id), c = H.score >= 85 ? '#16a34a' : H.score >= 65 ? '#ca8a04' : '#dc2626'; return '<div class="data-card fw-h"><div class="fw-hs" style="border-color:' + c + ';color:' + c + '">' + H.score + '</div><b>' + E(v.name) + '</b><div class="fw-bars">' + H.parts.map(function (x) { return '<div title="' + E(x.k) + ': ' + Math.round(x.got) + ' / ' + x.max + '"><span style="width:' + Math.round(x.got / x.max * 100) + '%"></span><i>' + E(x.k) + '</i></div>'; }).join('') + '</div>' + (H.fix.length ? '<ul class="fw-why">' + H.fix.map(function (f) { return '<li>' + E(f) + '</li>'; }).join('') + '</ul>' : '<div class="oc-ok" style="margin-top:6px">✓ Clean for the last 30 days</div>') + '</div>'; }).join('') + '</div>'
        + '<div class="fl-note">Last 30 days. 100 = every day logged with meter readings, stock adding up, receipts matching, oil change start points entered, deliveries confirmed and no duplicates.</div>';
    } else {
      var y2 = SW.y || addM(ym(td()), -1), R2 = reportHTML(y2);
      h += '<div class="fl-bar"><input class="fi" type="month" value="' + y2 + '" onchange="twFwSet(\'y\',this.value)"><button class="btn btn-primary btn-sm" onclick="twReportPrint(\'' + y2 + '\')">🖨 Print / save PDF</button><button class="btn btn-outline btn-sm" onclick="twReportExcel(\'' + y2 + '\')">📊 Excel</button><button class="btn btn-outline btn-sm" onclick="twReportText(\'' + y2 + '\')">📋 Copy summary (WhatsApp / email)</button></div>'
        + '<div class="fl-note">Fleet summary first, then one page per tug. Save as PDF from the print window and attach it to the owners’ email.</div>'
        + (R2.M.length ? '<iframe class="fw-frame" title="report preview"></iframe>' : '<div class="data-card" style="padding:18px">No fuel logs for ' + E(mname(y2)) + '.</div>');
      p.innerHTML = h; var fr = p.querySelector('.fw-frame'); if (fr) { try { fr.srcdoc = R2.html; } catch (e) {} } return;
    }
    p.innerHTML = h;
  };

  /* ═════════════ N5 duplicate finder ═════════════ */
  var SKIPC = /^(recHistory|hsd|users|dynamicAdmins|accounts|masterConfig|fieldMemory|bulkImports|dupBackup|stockMoves|equipMoves|auditLog|audit|threads|trash|recycle|deletionRequests|accessRequests|loginLog|sessions|notifications|alertAcks|chat)/i;
  var DATEF = ['date', 'invDate', 'billDate', 'arrival', 'from', 'start', 'dockIn', 'sailDate', 'voyageDate', 'appliedDate', 'dep'];
  var LABF = ['receiptNo', 'invNo', 'invoiceNo', 'billNo', 'challanNo', 'adviceNo', 'no', 'ref', 'certNo', 'passportNo', 'cdc', 'regNo', 'name', 'item', 'title', 'what', 'port', 'supplier', 'buyer', 'type'];
  var AMTF = ['qty', 'litres', 'amount', 'total', 'value', 'nos', 'stock', 'cost', 'rate'];
  function first(r, F) { for (var i = 0; i < F.length; i++) { var v = r[F[i]]; if (v != null && v !== '' && typeof v !== 'object') return [F[i], String(v).trim()]; } return null; }
  function sigOf(c, r) {
    if (c === 'spares') return r.name ? 'n|' + key(r.name) + '|' + (r.vessel || '') + '|' + key(r.partno || '') : null;
    if (c === 'vendors') return r.name ? 'v|' + key(r.name) : null;
    if (c === 'vessels' || c === 'companies') return r.name ? 'n|' + key(r.name) : null;
    if (c === 'crew') return r.name ? 'c|' + key(r.name) + '|' + key(r.cdc || r.passportNo || r.dob || '') : null;
    var d = first(r, DATEF), l = first(r, LABF), a = first(r, AMTF), vsl = r.vessel || r.vid || '';
    var parts = [d && String(d[1]).slice(0, 10), vsl, l && key(l[1]), a && String(n(a[1]))].filter(Boolean);
    if (parts.length < 3 || !(l || a) || !d) return null;
    return [d ? d[1].slice(0, 10) : '', vsl, l ? l[0] + ':' + key(l[1]) : '', a ? a[0] + ':' + n(a[1]) : ''].join('|');
  }
  function key(s) { try { return vendorKey(s); } catch (e) { return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); } }
  var DPC = { t: 0, v: null };
  function dups() {
    var now = Date.now(), tot = 0; Object.keys(DB || {}).forEach(function (c) { if (Array.isArray(DB[c])) tot += DB[c].length; }); if (DPC.v && DPC.n === tot && now - DPC.t < 6000) return DPC.v;
    var out = [];
    Object.keys(DB || {}).forEach(function (c) {
      if (SKIPC.test(c) || !Array.isArray(DB[c]) || DB[c].length < 2 || DB[c].length > 20000) return;
      var G = {}; DB[c].forEach(function (r) { if (!r || typeof r !== 'object' || r.id == null) return; var s = sigOf(c, r); if (!s) return; (G[s] = G[s] || []).push(r); });
      Object.keys(G).forEach(function (s) { if (G[s].length > 1) out.push({ c: c, sig: s, recs: G[s] }); });
    });
    DPC = { t: now, n: tot, v: out }; return out;
  }
  window.twDups = dups;
  function filled(r) { return Object.keys(r).filter(function (k) { var v = r[k]; return v != null && v !== '' && !(Array.isArray(v) && !v.length); }).length; }
  function lab(r) { var l = first(r, LABF), d = first(r, DATEF), a = first(r, AMTF); return [d && fd(d[1].slice(0, 10)), r.vessel ? vn(r.vessel) : '', l && l[1], a && (a[0] + ' ' + a[1])].filter(Boolean).join(' · '); }
  window.twDupMerge = function (gi, keepId) {
    if (!boss()) return uiAlert('Only the Master or an admin can merge.');
    var g = dups()[gi]; if (!g) return; var keep = g.recs.filter(function (r) { return r.id === keepId; })[0] || g.recs.slice().sort(function (a, b) { return filled(b) - filled(a); })[0];
    var others = g.recs.filter(function (r) { return r !== keep; });
    if (!confirm('Keep 1 and remove ' + others.length + ' duplicate(s) from “' + g.c + '”?\nEmpty boxes in the one kept are filled from the others. A copy is kept so it can be undone.')) return;
    var B = arr('dupBackup');
    others.forEach(function (o) {
      Object.keys(o).forEach(function (k) { var v = keep[k]; if ((v == null || v === '' || (Array.isArray(v) && !v.length)) && o[k] != null && o[k] !== '') keep[k] = o[k]; else if (Array.isArray(v) && Array.isArray(o[k]) && /photos|files|docs|attach/i.test(k)) o[k].forEach(function (x) { if (v.indexOf(x) < 0 && !v.some(function (y) { return JSON.stringify(y) === JSON.stringify(x); })) v.push(x); }); });
      if (g.c === 'spares') { keep.qty = n(keep.qty) + n(o.qty); L('stockMoves').forEach(function (m) { if (m.spareId === o.id) m.spareId = keep.id; }); var K = obj('oilKits'); Object.keys(K).forEach(function (k) { (K[k] || []).forEach(function (x) { if (x.id === o.id) x.id = keep.id; }); }); try { recomputeSpareStatus(keep); } catch (e) {} }
      B.push({ at: new Date().toISOString(), by: who(), c: g.c, keep: keep.id, rec: JSON.parse(JSON.stringify(o)) });
    });
    if (B.length > 200) B.splice(0, B.length - 200);
    DB[g.c] = DB[g.c].filter(function (r) { return others.indexOf(r) < 0; });
    try { TWSync.allowMassChange(60000); } catch (e) {}
    DPC.v = null; save([g.c, 'dupBackup', 'stockMoves', 'oilKits'], '🧹 Merged ' + (others.length + 1) + ' duplicate ' + g.c + ' entries (' + lab(keep) + ')'); toast('Merged', 'var(--ok)'); twRenderDups();
  };
  window.twDupNot = function (gi) { var g = dups()[gi]; if (!g) return; var N = obj('dupNot'); N[g.c + '|' + g.sig] = { by: who(), at: td(), ids: g.recs.map(function (r) { return r.id; }) }; DPC.v = null; save(['dupNot']); twRenderDups(); };
  window.twDupUndo = function (i) {
    if (!boss()) return; var B = arr('dupBackup'), b = B[i]; if (!b) return;
    if (arr(b.c).some(function (r) { return r && r.id === b.rec.id; })) { B.splice(i, 1); save(['dupBackup']); return twRenderDups(); }
    if (b.c === 'spares') { var k = L('spares').filter(function (s) { return s.id === b.keep; })[0]; if (k) { k.qty = n(k.qty) - n(b.rec.qty); try { recomputeSpareStatus(k); } catch (e) {} } }
    arr(b.c).push(b.rec); B.splice(i, 1); DPC.v = null; save([b.c, 'dupBackup', 'spares'], '↩ Restored a merged ' + b.c + ' entry'); toast('Restored', 'var(--ok)'); twRenderDups();
  };
  var SD = { c: '' };
  window.twRenderDups = function () {
    var p = $i('p-' + PD); if (!p) return;
    var N = obj('dupNot'), G = dups().map(function (g, i) { g.i = i; return g; }).filter(function (g) { var x = N[g.c + '|' + g.sig]; return !(x && g.recs.every(function (r) { return x.ids.indexOf(r.id) >= 0; })); });
    var cols = {}; G.forEach(function (g) { cols[g.c] = (cols[g.c] || 0) + 1; });
    var show = G.filter(function (g) { return !SD.c || g.c === SD.c; }).slice(0, 150), B = arr('dupBackup');
    p.innerHTML = '<div class="page-hdr"><div><div class="page-hdr-title">🧹 Duplicates</div><div style="font-size:11.5px;color:var(--t3)">Entries typed twice in any register: same date, tug, number / name and amount. Merge keeps one (filling its empty boxes from the others). Stock items are added together.</div></div></div>'
      + '<div class="fl-tabs" style="flex-wrap:wrap"><button class="' + (!SD.c ? 'on' : '') + '" onclick="twDupSet(\'\')">All (' + G.length + ')</button>' + Object.keys(cols).sort().map(function (c) { return '<button class="' + (SD.c === c ? 'on' : '') + '" onclick="twDupSet(\'' + E(c) + '\')">' + E(c) + ' (' + cols[c] + ')</button>'; }).join('') + '</div>'
      + (show.length ? show.map(function (g) { var best = g.recs.slice().sort(function (a, b) { return filled(b) - filled(a); })[0]; return '<div class="data-card oc-card"><div class="oc-ch"><b>' + E(g.c) + ' · ' + g.recs.length + ' alike</b><span>' + (g.c === 'vendors' ? '<button class="btn btn-outline btn-sm" onclick="go(\'vendors\')">Use ✏ Rename / merge on Vendors</button>' : boss() ? '<button class="btn btn-primary btn-sm" onclick="twDupMerge(' + g.i + ')">🧹 Merge (keep the fullest)</button>' : '') + '<button class="btn btn-ghost btn-sm" onclick="twDupNot(' + g.i + ')">Not a duplicate</button></span></div>'
        + '<table class="oc-t"><tbody>' + g.recs.map(function (r) { return '<tr><td>' + (r === best ? '⭐ ' : '') + E(lab(r)) + '</td><td class="oc-sub">' + filled(r) + ' boxes filled</td><td class="oc-sub">typed by ' + E(r._by || r.by || '—') + ' ' + E(r._ts || '') + '</td><td>' + (boss() && g.c !== 'vendors' ? '<button class="btn btn-ghost btn-sm" onclick="twDupMerge(' + g.i + ',\'' + E(r.id) + '\')">Keep this one</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>'; }).join('') : '<div class="data-card" style="padding:18px">✓ No duplicates found.</div>')
      + (B.length && boss() ? '<div class="oc-h" style="margin-top:14px">Recently merged (can be undone)</div><div class="data-card" style="padding:0;overflow:auto"><table class="oc-t"><tbody>' + B.slice(-20).reverse().map(function (b, j) { var i = B.length - 1 - j; return '<tr><td>' + E(b.c) + '</td><td>' + E(lab(b.rec)) + '</td><td class="oc-sub">' + E(b.by) + ' ' + E(String(b.at).slice(0, 10)) + '</td><td><button class="btn btn-ghost btn-sm" onclick="twDupUndo(' + i + ')">↩ Undo</button></td></tr>'; }).join('') + '</tbody></table></div>' : '');
  };
  window.twDupSet = function (c) { SD.c = c; twRenderDups(); };

  /* ═════════════ N8 / N9 tug calendar ═════════════ */
  var KIND = { dock: ['#7c3aed', 'Dry dock', 'D'], down: ['#dc2626', 'Breakdown / off hire', 'B'], tow: ['#0369a1', 'Towing job', 'T'], charter: ['#0d9488', 'Charter', 'C'], port: ['#64748b', 'Port call', 'P'], work: ['#16a34a', 'Working', 'W'], idle: ['#f59e0b', 'Idle', 'I'] };
  function span(a, b, from, to) { a = String(a || '').slice(0, 10); b = String(b || '').slice(0, 10) || a; if (!a) return null; if (b < a) b = a; if (b < from || a > to) return null; return [a < from ? from : a, b > to ? to : b]; }
  function events(y) {
    var from = y + '-01', to = lastDay(y), tdy = td(), ev = [];
    var add = function (vid, k, a, b, t, ref) { var s = span(a, b, from, to); if (s && vid) ev.push({ vid: vid, k: k, a: s[0], b: s[1], t: t, ref: ref }); };
    L('drydocks').forEach(function (d) { add(d.vessel, 'dock', d.dockIn, d.dockOut || (d.dockIn && d.dockIn <= tdy ? tdy : d.dockIn), 'Dry dock ' + (d.yard || d.location || ''), d.id); });
    L('offHire').forEach(function (o) { add(o.vessel, 'down', o.from, o.to || tdy, 'Off hire — ' + (o.reason || '') + (o.what ? ' (' + o.what + ')' : ''), o.id); });
    L('engBreakdowns').forEach(function (b) { if (b.src === 'daily-report' && !b.fixedOn) return; add(b.vessel, 'down', b.date, b.fixedOn || b.closedOn || b.date, 'Breakdown — ' + (b.what || b.machine || ''), b.id); });
    L('jobs').forEach(function (j) { var tow = /tow/i.test((j.type || '') + ' ' + (j.name || '')); add(j.vessel, tow ? 'tow' : 'charter', j.start, j.end || (j.start <= tdy && !/complete|closed|done/i.test(j.status || '') ? tdy : j.start), (j.ref || '') + ' ' + (j.clientName || '') + (j.from ? ' ' + j.from + '→' + (j.to || '') : ''), j.id); });
    L('vesselPOs').forEach(function (p) { add(p.vessel, 'charter', p.start || p.date, p.end || tdy, 'Charter ' + (p.charter || '') + (p.poNo ? ' PO ' + p.poNo : ''), p.id); });
    L('portCalls').forEach(function (c) { add(c.vessel, 'port', c.arrival, c.departure || (String(c.arrival || '').slice(0, 10) <= tdy ? tdy : c.arrival), 'Port call ' + (c.port || ''), c.id); });
    return ev;
  }
  function dayKind(vid, d, ev) {
    var on = ev.filter(function (e) { return e.vid === vid && e.a <= d && e.b >= d; }), pr = ['dock', 'down', 'tow', 'charter', 'port'];
    for (var i = 0; i < pr.length; i++) if (on.some(function (e) { return e.k === pr[i]; })) return { k: pr[i], on: on };
    var dr = L('dailyReports').filter(function (r) { return r.vessel === vid && r.date === d; })[0];
    if (dr && /breakdown|offhire/.test(dr.status || '')) return { k: 'down', on: on, dr: dr };
    var h = (DB.hsd || {})[d + '_' + vid];
    if (h && (h.trips || []).some(function (t) { return t && (n((t.me || {}).cons) > 0 || (FL() && FL().typedH((t.me || {}).hrs) > 0)); })) return { k: 'work', on: on };
    if (dr && dr.status === 'working') return { k: 'work', on: on, dr: dr };
    if (h || dr) return { k: 'idle', on: on, dr: dr };
    return { k: '', on: on };
  }
  function clash(ev) {
    var out = [], J = ev.filter(function (e) { return e.k === 'tow' || e.k === 'charter' || e.k === 'dock'; });
    J.forEach(function (a, i) { J.slice(i + 1).forEach(function (b) { if (a.vid === b.vid && a.ref !== b.ref && a.a <= b.b && b.a <= a.b && !(a.k === 'charter' && b.k === 'tow')) out.push({ vid: a.vid, a: a, b: b, from: a.a > b.a ? a.a : b.a, to: a.b < b.b ? a.b : b.b }); }); });
    return out;
  }
  function costCfg(vid) { var C = obj('tugCost'); return C[vid] || {}; }
  var SC = { y: '' };
  window.twCalSet = function (k, v) { SC[k] = v; twRenderCal(); };
  window.twRenderCal = function () {
    var p = $i('p-' + PC); if (!p) return;
    var y = SC.y || ym(td()), from = y + '-01', to = lastDay(y), N = dd(from, to) + 1, ev = events(y), cl = clash(ev), days = [];
    for (var i = 0; i < N; i++) days.push(addD(from, i));
    var oil = {}; try { vs().forEach(function (v) { (window.twOilEngs || []).forEach(function (e) { if (!twOilFitted(v.id, e.k)) return; var s = twOilState(v.id, e.k); if (s.estDate && s.estDate >= from && s.estDate <= to && s.stage !== 'ok') (oil[v.id + s.estDate] = oil[v.id + s.estDate] || []).push(e.k); else if (s.stage === 'overdue' || s.stage === 'due') (oil[v.id + td()] = oil[v.id + td()] || []).push(e.k); }); }); } catch (e) {}
    var sum = {}, tot = { idle: 0, cost: 0 };
    var body = vs().map(function (v) {
      var S = sum[v.id] = { work: 0, idle: 0, down: 0, dock: 0, tow: 0, charter: 0, port: 0 }, c = costCfg(v.id);
      var cells = days.map(function (d) {
        var k = d > td() ? dayKind(v.id, d, ev) : dayKind(v.id, d, ev); if (d > td() && (k.k === 'idle' || k.k === 'work')) k = { k: '', on: k.on };
        if (k.k && S[k.k] != null && d <= td()) S[k.k]++;
        var x = KIND[k.k], cls = cl.some(function (q) { return q.vid === v.id && q.from <= d && q.to >= d; }), o = oil[v.id + d];
        return '<td class="cal-d' + (d === td() ? ' tdy' : '') + (cls ? ' clash' : '') + '" onclick="twCalDay(\'' + E(v.id) + '\',\'' + d + '\')" title="' + E(fd(d) + (x ? ' — ' + x[1] : '') + (k.on.length ? '\n' + k.on.map(function (e) { return e.t; }).join('\n') : '') + (o ? '\n🛢 oil change due: ' + o.join(', ') : '') + (cls ? '\n⚠ double booked' : '')) + '">' + (x ? '<i style="background:' + x[0] + '">' + x[2] + '</i>' : '') + (o ? '<b class="cal-oil">🛢</b>' : '') + '</td>';
      }).join('');
      var rate = n(c.cost) + n(c.rate), lost = S.idle * rate; tot.idle += S.idle; tot.cost += lost;
      return '<tr><td class="cal-n"><b>' + E(v.name) + '</b></td>' + cells + '<td class="r">' + (S.work + S.tow + S.charter) + '</td><td class="r">' + S.idle + '</td><td class="r">' + (S.down + S.dock) + '</td><td class="r">' + (rate ? '<b>' + inr(lost) + '</b>' : '<a href="#" onclick="event.preventDefault();twCalCost()">set cost</a>') + '</td></tr>';
    }).join('');
    p.innerHTML = '<div class="page-hdr"><div><div class="page-hdr-title">📅 Tug calendar</div><div style="font-size:11.5px;color:var(--t3)">What each tug did each day — from jobs, charters, port calls, dry dock, breakdowns / off hire, daily reports and the fuel log. A red outline = booked twice. 🛢 = oil change due.</div></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-ghost btn-sm" onclick="twCalSet(\'y\',\'' + addM(y, -1) + '\')">◀</button><input class="fi" type="month" value="' + y + '" style="width:auto" onchange="twCalSet(\'y\',this.value)"><button class="btn btn-ghost btn-sm" onclick="twCalSet(\'y\',\'' + addM(y, 1) + '\')">▶</button>' + (boss() ? '<button class="btn btn-outline btn-sm" onclick="twCalCost()">₹ Daily cost & charter rate</button>' : '') + '</div></div>'
      + '<div class="cal-leg">' + Object.keys(KIND).map(function (k) { return '<span><i style="background:' + KIND[k][0] + '">' + KIND[k][2] + '</i>' + KIND[k][1] + '</span>'; }).join('') + '</div>'
      + (cl.length ? '<div class="fl-alert">⚠ <b>Double booked:</b> ' + cl.map(function (q) { return E(vn(q.vid)) + ' ' + fd(q.from) + (q.to !== q.from ? '–' + fd(q.to) : '') + ': ' + E(q.a.t) + ' <i>and</i> ' + E(q.b.t); }).join(' · ') + '</div>' : '')
      + '<div class="data-card" style="padding:0;overflow:auto"><table class="cal-t" data-nosort="1"><thead><tr><th class="cal-n">Tug</th>' + days.map(function (d) { var x = new Date(d + 'T00:00:00'); return '<th class="' + (x.getDay() === 0 ? 'sun' : '') + (d === td() ? ' tdy' : '') + '">' + x.getDate() + '<small>' + 'SMTWTFS'[x.getDay()] + '</small></th>'; }).join('') + '<th>Work</th><th>Idle</th><th>Down</th><th>Idle cost</th></tr></thead><tbody>' + body + '</tbody></table></div>'
      + '<div class="fl-note">Idle cost = idle days × (daily running cost + the charter rate the tug could have earned). Idle = a fuel log or daily report with no main engine running and no job. Total this month: <b>' + tot.idle + ' idle tug-days' + (tot.cost ? ' · ' + inr(tot.cost) : '') + '</b>.</div>';
  };
  window.twCalDay = function (vid, d) {
    var k = dayKind(vid, d, events(ym(d))), h = (DB.hsd || {})[d + '_' + vid], x = KIND[k.k];
    modal('tw-cd', '📅 ' + E(vn(vid)) + ' — ' + fd(d), x ? '<b style="color:' + x[0] + '">' + x[1] + '</b>' : 'Nothing recorded',
      (k.on.length ? '<ul class="fw-why">' + k.on.map(function (e) { return '<li><b style="color:' + KIND[e.k][0] + '">' + KIND[e.k][1] + '</b> ' + fd(e.a) + (e.b !== e.a ? ' → ' + fd(e.b) : '') + ' — ' + E(e.t) + '</li>'; }).join('') + '</ul>' : '')
      + (k.dr ? '<div class="oc-note">Daily report: ' + E(k.dr.status || '') + ' ' + E(k.dr.location || '') + ' ' + E(k.dr.purpose || '') + '</div>' : '')
      + (h ? '<div class="oc-note">Fuel log: ' + (h.trips || []).map(function (t) { return 'main ' + n0(n((t.me || {}).cons)) + ' L, ' + E((t.me || {}).hrs || '0:00') + ' h, D.G ' + n0(n((t.dg || {}).cons)) + ' L'; }).join(' / ') + '</div>' : ''),
      (h ? '<button class="btn btn-outline" onclick="document.getElementById(\'tw-cd\').remove();twFlOpen(\'' + E(d + '_' + vid) + '\')">Open fuel log</button>' : '') + '<button class="btn btn-outline" onclick="document.getElementById(\'tw-cd\').remove();go(\'jobs\')">+ Job / charter</button>', 520);
  };
  window.twCalCost = function () {
    if (!boss()) return uiAlert('Only the Master or an admin can set costs.');
    modal('tw-cc', '₹ Daily cost & charter rate', 'Used for idle-day cost: what one idle day costs (crew, food, insurance, upkeep) and what the tug earns on a normal charter day.',
      '<div class="oc-list">' + vs().map(function (v) { var c = costCfg(v.id); return '<div class="oc-row"><b style="min-width:120px">' + E(v.name) + '</b><input class="fi" data-cc="' + E(v.id) + '" inputmode="decimal" placeholder="running cost ₹/day" value="' + E(c.cost || '') + '"><input class="fi" data-cr="' + E(v.id) + '" inputmode="decimal" placeholder="charter rate ₹/day" value="' + E(c.rate || '') + '"></div>'; }).join('') + '</div>',
      '<button class="btn btn-primary" onclick="twCalCostSave()">💾 Save</button>', 600);
  };
  window.twCalCostSave = function () { var C = obj('tugCost'); vs().forEach(function (v) { var a = document.querySelector('#tw-cc [data-cc="' + v.id + '"]'), b = document.querySelector('#tw-cc [data-cr="' + v.id + '"]'); C[v.id] = { cost: n(a && a.value) || '', rate: n(b && b.value) || '' }; }); save(['tugCost'], '₹ Tug daily cost / charter rate updated'); close('tw-cc'); twRenderCal(); };
  window.twCalendarData = function (y) { return { events: events(y), clash: clash(events(y)) }; };

  /* ═════════════ alerts: fuel watch + double booking ═════════════ */
  function items() {
    var out = [], W = watch(8), cur = mon(td());
    active().forEach(function (v) { (W[v.id] || []).slice(-2).forEach(function (w) { if (w.score == null || w.score < 35) return; out.push({ key: 'fw|' + v.id + '|' + w.wk + '|' + (w.score >= 60 ? 'h' : 'w'), kind: 'Fuel check', icon: '🕵️', who: v.name, vid: v.id, page: PW, sev: w.score >= 60 ? 'urgent' : 'soon', date: w.wk, days: null, what: 'Fuel watch ' + w.score + ' (' + (w.score >= 60 ? 'high' : 'watch') + ') — week of ' + fd(w.wk) + (w.wk === cur ? ' (this week so far)' : ''), note: w.why.slice(0, 2).join(' · ') }); }); });
    [ym(td()), addM(ym(td()), 1)].forEach(function (y) { clash(events(y)).forEach(function (q) { if (q.to < td()) return; out.push({ key: 'clash|' + q.a.ref + '|' + q.b.ref, kind: 'Fuel check', icon: '📅', who: vn(q.vid), vid: q.vid, page: PC, sev: 'urgent', date: q.from, days: null, what: 'Double booked ' + fd(q.from) + (q.to !== q.from ? '–' + fd(q.to) : '') + ': ' + q.a.t + ' and ' + q.b.t }); }); });
    return out;
  }
  window.twWatchItems = items;
  if (typeof window.twAlertItems === 'function') {
    var oA = window.twAlertItems;
    var wA = function () { var list = oA.apply(this, arguments), seen = {}; list.forEach(function (i) { seen[i.key] = 1; }); try { items().forEach(function (it) { if (seen[it.key]) return; it.ack = typeof twAlAckOf === 'function' ? twAlAckOf(it.key) : null; list.push(it); }); } catch (e) { console.warn('watch alerts', e); } return list; };
    Object.keys(oA).forEach(function (k) { wA[k] = oA[k]; }); window.twAlertItems = wA; try { twAlertItems = wA; } catch (e) {}
  }

  /* ═════════════ N7 — typed by / changed by on lists ═════════════ */
  var IX = { t: 0, n: -1, m: null };
  function index() {
    var now = Date.now(), tot = 0; Object.keys(DB || {}).forEach(function (c) { if (Array.isArray(DB[c])) tot += DB[c].length; });
    if (IX.m && IX.n === tot && now - IX.t < 15000) return IX.m;
    var m = Object.create(null);
    Object.keys(DB || {}).forEach(function (c) { if (!Array.isArray(DB[c]) || /^(recHistory|stockMoves|auditLog|dupBackup|bulkImports)$/.test(c)) return; DB[c].forEach(function (r) { if (r && r.id != null && typeof r.id !== 'object') { var k = String(r.id); if (k.length >= 4 && !m[k]) m[k] = { r: r, c: c }; } }); });
    IX = { t: now, n: tot, m: m }; return m;
  }
  function byOf(r) {
    var typed = r._by || r.by || r.createdBy || r.addedBy || '', ch = r._edited_by || r.editedBy || r.updBy || '';
    try { var H = (DB.recHistory || {})[r.id]; if (Array.isArray(H)) { for (var i = H.length - 1; i >= 0; i--) { if (H[i].ev === 'changed') { ch = H[i].by; break; } } if (!typed) { var c = H.filter(function (x) { return x.ev === 'created'; })[0]; if (c) typed = c.by; } } } catch (e) {}
    return { t: String(typed || ''), c: ch && ch !== typed ? String(ch) : '' };
  }
  var RX = /['"]([A-Za-z0-9_\-]{4,40})['"]/g;
  function rowRec(tr, m) {
    var did = tr.getAttribute('data-id') || ''; if (did && m[did]) return m[did].r;
    var hs = (tr.getAttribute('onclick') || '') + ' ' + tr.innerHTML.replace(/&quot;|&#39;/g, "'");
    RX.lastIndex = 0; var mt; while ((mt = RX.exec(hs))) { if (/\d/.test(mt[1]) && m[mt[1]]) return m[mt[1]].r; }
    return null;
  }
  function enhance(tb) {
    if (tb.__twBy || tb.closest('.overlay,.modal,.no-by') || /\b(fl-t|cal-t|fw-t|no-by)\b/.test(tb.className)) return;
    var body = tb.tBodies[0]; if (!body) return;
    var rows = [].slice.call(body.rows), hr = tb.tHead && tb.tHead.rows.length ? tb.tHead.rows[tb.tHead.rows.length - 1] : null, extraH = tb.tHead ? [].slice.call(tb.tHead.rows, 0, -1) : [];
    if (!hr && rows.length && rows[0].querySelector('th') && !rows[0].querySelector('td')) { hr = rows.shift(); }
    if (rows.length < 2 || !hr) { if (rows.length >= 2 || !hr) tb.__twBy = 1; return; }
    var m = index(), map = rows.map(function (tr) { return rowRec(tr, m); }), hit = map.filter(Boolean).length;
    tb.__twBy = 1; if (hit < 2 || hit < rows.filter(function (r) { return r.cells.length > 1; }).length * 0.6) return;
    var has = /added by|typed by|entered by|created by|^\s*by\s*$|recorded by/i.test([].map.call(hr.cells, function (c) { return c.textContent; }).join('|').replace(/\|/g, '\n')) || [].some.call(hr.cells, function (c) { return /^(added|typed|entered|created|recorded)?\s*by$/i.test(c.textContent.replace(/[⇅↕▲▼\s]+$/, '').trim()); });
    var B = map.map(function (r) { return r ? byOf(r) : null; }), anyCh = B.some(function (b) { return b && b.c; }), col = !has || anyCh;
    var nh = hr.cells.length, before = nh > 2 ? nh - 1 : nh;   /* the By column goes before the last (actions) column */
    var put = function (row, el) { var n = row.cells.length, ref = before < nh && n >= 2 ? row.cells[n === nh ? before : n - 1] : null; row.insertBefore(el, ref); };
    if (col) { var th = document.createElement('th'); th.className = 'tw-by'; th.textContent = has ? 'Changed by' : 'By'; put(hr, th); extraH.forEach(function (r) { var x = document.createElement('th'); x.className = 'tw-by'; put(r, x); }); }
    var people = {};
    rows.forEach(function (tr, i) {
      if (tr.cells.length === 1 && tr.cells[0].colSpan > 1) { if (col) tr.cells[0].colSpan++; return; }
      var td0 = document.createElement('td'); td0.className = 'tw-by'; var b = B[i];
      if (b) { td0.innerHTML = has ? (b.c ? '✎ ' + E(b.c) : '') : E(b.t) + (b.c ? '<small>✎ ' + E(b.c) + '</small>' : ''); tr.setAttribute('data-twby', (b.t + '|' + b.c).toUpperCase()); if (b.t) people[b.t.toUpperCase()] = 1; if (b.c) people[b.c.toUpperCase()] = 1; }
      if (col) put(tr, td0);
    });
    var P = Object.keys(people).sort(); if (P.length < 1) return;
    var par = tb.parentElement, host = par && par !== body && (par.scrollWidth > par.clientWidth + 2 || /auto|scroll/.test(getComputedStyle(par).overflowX)) && par.children.length === 1 ? par : tb;
    if (host.previousElementSibling && host.previousElementSibling.classList.contains('tw-byf')) host.previousElementSibling.remove();
    var f = document.createElement('div'); f.className = 'tw-byf'; f.innerHTML = '<select class="fi" title="Show only the entries typed or changed by"><option value="">👤 Typed / changed by: anyone</option>' + P.map(function (p) { return '<option value="' + E(p) + '">' + E(p) + '</option>'; }).join('') + '</select>';
    host.parentNode.insertBefore(f, host);
    var sel = f.firstChild, pid = (document.querySelector('.page.on') || {}).id || '', mem = (window.__twByF || {})[pid];
    sel.onchange = function () { var v = sel.value; (window.__twByF = window.__twByF || {})[pid] = v; rows.forEach(function (tr) { var w = tr.getAttribute('data-twby') || ''; tr.style.display = !v || w.split('|').indexOf(v) >= 0 ? '' : 'none'; }); };
    if (mem && P.indexOf(mem) >= 0) { sel.value = mem; sel.onchange(); }
  }
  /* a page that redraws only its rows leaves the header with the extra column: take it off and add it again */
  function stale(tb) {
    var h = tb.tHead && tb.tHead.querySelector('th.tw-by'), b = tb.tBodies[0]; if (!h || !b) return false;
    for (var i = 0; i < b.rows.length && i < 30; i++) { var r = b.rows[i]; if (r.cells.length > 1 && !r.querySelector('td.tw-by')) return true; }
    return false;
  }
  function reset(tb) { [].forEach.call(tb.querySelectorAll('th.tw-by,td.tw-by'), function (c) { c.remove(); }); var f = (tb.parentElement && tb.parentElement.previousElementSibling && tb.parentElement.previousElementSibling.classList.contains('tw-byf')) ? tb.parentElement.previousElementSibling : (tb.previousElementSibling && tb.previousElementSibling.classList.contains('tw-byf') ? tb.previousElementSibling : null); if (f) f.remove(); tb.__twBy = 0; }
  function scan() { if (!window.CU || document.hidden) return; var pg = document.querySelector('.page.on'); if (!pg) return; var T = pg.querySelectorAll('table'); for (var i = 0; i < T.length && i < 40; i++) { if (T[i].__twBy && stale(T[i])) reset(T[i]); if (!T[i].__twBy) try { enhance(T[i]); } catch (e) { T[i].__twBy = 1; } } }
  TWUI.ensure('by-filter', scan);
  window.twByScan = scan;

  /* ═════════════ N11 — Quick day from the home screen ═════════════ */
  (function () {
    var q = new URLSearchParams(location.search); if (q.get('quick') == null) return;
    var t = setInterval(function () { if (!window.CU || !window.DB || typeof twQuickDay !== 'function' || !(DB.vessels || []).length) return; clearInterval(t); setTimeout(function () { try { go('fuel'); } catch (e) {} twQuickDay(null, null, q.get('text') || ''); try { history.replaceState(null, '', location.pathname); } catch (e) {} }, 900); }, 700);
  })();
  window.twQuickHome = function () {
    var u = location.origin + '/?quick=1';
    modal('tw-qh', '📲 Quick day on the phone home screen', '',
      '<div class="oc-note" style="font-size:13px;line-height:1.6"><b>Android (TugWatch app installed):</b> press and hold the TugWatch icon → drag <b>“Quick day”</b> to the home screen.<br><b>iPhone:</b> open <b>' + E(u) + '</b> in Safari → Share → <b>Add to Home Screen</b>. It opens straight into Quick day for your tug.<br><b>WhatsApp:</b> long-press a reading message → Share → TugWatch → <b>⚡ Quick day</b>.</div>',
      '<button class="btn btn-primary" onclick="try{navigator.clipboard.writeText(\'' + E(u) + '\');toast(\'Link copied\',\'var(--ok)\')}catch(e){}">📋 Copy the link</button>', 520);
  };

  /* ═════════════ pages, nav ═════════════ */
  (function () {
    var t = setInterval(function () {
      var dash = $i('p-dashboard'), a1 = document.querySelector('#sidebar .nav-item[data-page="fuel-ledger"]') || document.querySelector('#sidebar .nav-item[data-page="fuel"]'), a2 = document.querySelector('#sidebar .nav-item[data-page="jobs"]') || document.querySelector('#sidebar .nav-item[data-page="vessels"]'), a3 = document.querySelector('#sidebar .nav-item[data-page="tasklist"]') || document.querySelector('#sidebar .nav-item[data-page="vessels"]');
      if (!dash || !a1 || !a2 || !a3 || !window.CU) return; clearInterval(t);
      [[PW, 'Fuel watch', a1, 'twRenderWatch', '🕵️', 'fuel watch pilferage theft diesel missing score monthly diesel report owners bunker reconciliation receipts data health'], [PC, 'Tug calendar', a2, 'twRenderCal', '📅', 'tug calendar schedule booking double booked charter towing job port call dry dock breakdown idle days idle cost'], [PD, 'Duplicates', a3, 'twRenderDups', '🧹', 'duplicates duplicate entries typed twice merge clean up']].forEach(function (x) {
        if (!$i('p-' + x[0])) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-' + x[0]; dash.parentNode.appendChild(d); }
        if (!document.querySelector('.nav-item[data-page="' + x[0] + '"]')) { var nv = document.createElement('div'); nv.className = 'nav-item'; nv.setAttribute('data-page', x[0]); nv.textContent = x[1]; x[2].parentNode.insertBefore(nv, x[2].nextSibling); }
        try { PAGE_HOOKS[x[0]] = x[3]; PAGE_TITLES[x[0]] = x[1]; } catch (e) {}
        try { if (typeof SYSTEM_SEARCH_PAGES !== 'undefined') SYSTEM_SEARCH_PAGES.push({ name: x[1], keywords: x[5], icon: x[4], page: x[0], sub: x[1] }); } catch (e) {}
      });
    }, 900);
  })();
  (function () { var t = setInterval(function () { if (!window.CU || typeof FB_DB === 'undefined' || !FB_DB || typeof TWSync === 'undefined' || !TWSync.applyIncoming || typeof window.twFbWatch !== 'function') return; clearInterval(t);
    ['tugCost', 'dupNot', 'dupBackup'].forEach(function (col) { twFbWatch(col, function (sn) { var before = TWSync.hashOf(DB[col]); TWSync.applyIncoming(col, sn.val()); if (TWSync.hashOf(DB[col]) === before) return; try { twLiveChanged(col); } catch (e) {} }, null, true); });
  }, 1500); })();
  /* 📲 link next to ⚡ Quick day on the Fuel page */
  TWUI.ensure('quick-hint-btn', function () { var b = document.querySelector('.tw-qd-btn'); if (b && !document.querySelector('.tw-qh-btn')) b.insertAdjacentHTML('afterend', '<button class="btn btn-ghost btn-sm tw-qh-btn" style="margin-left:4px" title="Quick day on the phone home screen" onclick="twQuickHome()">📲</button>'); });

  var st = document.createElement('style');
  st.textContent = '.fw-t td,.fw-t th{text-align:center}.fw-t td:first-child,.fw-t th:first-child{text-align:left}.fw-c{cursor:pointer}.fw-c:hover{background:var(--s2,#f1f5f9)}.fw-c span{display:inline-block;min-width:34px;color:#fff;font-weight:800;border-radius:8px;padding:3px 6px}.fw-c small{display:block;font-size:10px;color:var(--t3);margin-top:2px}'
    + '.fw-why{margin:6px 0 4px 18px;padding:0;font-size:12.5px;line-height:1.5}.fw-g{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.fw-g>div{border:1px solid var(--b1);border-radius:10px;padding:6px 10px;min-width:110px}.fw-g b{display:block;font-size:16px}.fw-g span{font-size:11px;color:var(--t3)}'
    + '.fw-hg{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px}.fw-h{padding:12px;position:relative}.fw-hs{position:absolute;right:12px;top:10px;width:46px;height:46px;border:3px solid;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:16px}'
    + '.fw-bars{margin-top:10px;display:grid;gap:4px}.fw-bars>div{position:relative;background:var(--s2,#f1f5f9);border-radius:6px;height:18px;overflow:hidden}.fw-bars span{position:absolute;left:0;top:0;bottom:0;background:#bfdbfe}.fw-bars i{position:relative;font-style:normal;font-size:10.5px;padding-left:6px;line-height:18px}'
    + '.fw-frame{width:100%;height:70vh;border:1px solid var(--b1);border-radius:12px;background:#fff}'
    + '.cal-t{border-collapse:collapse;font-size:11px}.cal-t th{font-size:10.5px;padding:3px 2px;min-width:22px;color:var(--t3);border-bottom:1px solid var(--b1)}.cal-t th small{display:block;font-size:9px}.cal-t th.sun{color:#dc2626}.cal-t .tdy{background:#e0f2fe}.cal-t td{border-bottom:1px solid var(--b1);padding:2px;text-align:center}.cal-t .r{text-align:right;padding:2px 6px;white-space:nowrap}'
    + '.cal-n{position:sticky;left:0;background:var(--bg1,#fff);z-index:1;text-align:left!important;padding:3px 8px!important;white-space:nowrap}.cal-d{cursor:pointer;position:relative}.cal-d i{display:block;width:20px;height:20px;border-radius:5px;color:#fff;font-style:normal;font-weight:700;line-height:20px;font-size:10px;margin:auto}.cal-d.clash{outline:2px solid #dc2626;outline-offset:-2px}.cal-oil{position:absolute;top:-4px;right:-3px;font-size:11px}'
    + '.cal-leg{display:flex;flex-wrap:wrap;gap:10px;font-size:11.5px;margin:6px 0 8px}.cal-leg span{display:flex;align-items:center;gap:4px}.cal-leg i{display:inline-block;width:16px;height:16px;border-radius:4px;color:#fff;font-style:normal;font-size:9px;font-weight:700;text-align:center;line-height:16px}'
    + 'td.tw-by{font-size:11px;color:var(--t3);white-space:nowrap}td.tw-by small{display:block;font-size:10px}.tw-byf{margin:0 0 6px}.tw-byf .fi{width:auto;max-width:260px;font-size:12px;padding:4px 8px}@media print{.tw-by,.tw-byf{display:none!important}}'
    + '[data-theme=dark] .cal-t .tdy{background:#0b2545}[data-theme=dark] .fw-frame{background:#fff}';
  document.head.appendChild(st);
})();
