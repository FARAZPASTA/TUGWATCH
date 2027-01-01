/* ═══════════════════════════════════════════════════════════════════════
   9.99.0 — 🛢️ Oil change & filters  ·  📦 On-board stores
   O1 every engine has its own clock: M/E Port, M/E Stbd, D.G 1, D.G 2
   O2 hours from the hour meter (fuel log readings); typed hours only
      when there are no meter readings; a meter that goes back is a reset
   O3 every 350 h for main engines, 400 h for D.G, or 3 months — whichever
      comes first (Master can change these, per tug and engine too)
   O4 due soon (50 h before) → due → overdue (25 h past), with the
      expected date from the engine’s own daily hours
   O5 an oil change uses a kit: oil + all filters. Recording the change
      takes the whole kit off that tug’s stock; a kit not on board when
      the change is close is an alert, with “request what’s missing”
   O6 previous changes: “last changed on … at meter …” per engine, or bulk
   O7 checks: changed with no oil taken from stock, changed far too early
      or too late, meter photo
      + diesel (fuel) filter: checked every 150 h (OK / water drained /
        cleaned / changed — a change takes the filter off stock)
   M1 material provided to a tug waits for the crew to confirm it arrived
      on board; what they confirm goes into the tug’s stock, short
      deliveries are flagged to the office
   M2 every use has a reason (oil change, work order, breakdown, routine,
      given to another tug, damaged / lost) → cost per tug and engine
   M3 ➖ Used on board — two taps on the phone, any crew login;
      the office sees it in Alerts
   M6 use compared across tugs per 100 running hours
   Data: DB.lubeOil (type 'Oil change'), DB.oilCfg, DB.oilKits,
         DB.filterChecks, DB.spares, DB.stockMoves, DB.materials[].stock
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var PO = 'oil-change', PS = 'onboard-stores';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function n(x) { var v = parseFloat(String(x == null ? '' : x).replace(/,/g, '')); return isNaN(v) ? 0 : v; }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function fd(d) { try { return d ? fmtDate(d) : '—'; } catch (e) { return d || '—'; } }
  function addD(d, k) { return new Date(new Date(d + 'T00:00:00').getTime() + k * 864e5).toISOString().slice(0, 10); }
  function addMo(d, k) { var x = new Date(d + 'T00:00:00'); x.setMonth(x.getMonth() + k); return x.toISOString().slice(0, 10); }
  function dd(a, b) { return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5); }
  function vs() { return (DB.vessels || []).filter(function (v) { return v && v.id && v.name; }); }
  function vn(id) { var v = vs().filter(function (x) { return x.id === id; })[0]; return v ? v.name : (id || '—'); }
  function arr(k) { if (!Array.isArray(DB[k])) DB[k] = (DB[k] && typeof DB[k] === 'object' ? Object.keys(DB[k]).map(function (q) { return DB[k][q]; }).filter(Boolean) : []); /* 9.99.76: convert, never wipe */ return DB[k]; }
  function L(k) { return (window.DB && DB[k] || []).filter(Boolean); }
  function obj(k) { if (!DB[k] || typeof DB[k] !== 'object' || Array.isArray(DB[k])) DB[k] = {}; return DB[k]; }
  function nid() { try { return uid(); } catch (e) { return '_' + Math.random().toString(36).slice(2, 9); } }
  function M(o) { try { return meta(o); } catch (e) { o._by = window.CU ? CU.name : ''; o._ts = new Date().toLocaleString('en-IN'); return o; } }
  function who() { return window.CU ? (CU.name || CU.username || '') : ''; }
  function boss() { return !!(window.CU && /master|admin/i.test(CU.role || '')); }
  function save(cols, what) { try { saveDB(); } catch (e) {} try { TWSync.syncNow(cols); } catch (e) {} if (what) try { audit(what, 'var(--accent)'); } catch (e) {} }
  function r0(x) { return Math.round(x); }
  function nf(x) { return (Math.round(x * 10) / 10).toLocaleString('en-IN'); }
  function inr(x) { return '₹' + Math.round(x).toLocaleString('en-IN'); }
  function key(s) { try { return vendorKey(s); } catch (e) { return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); } }
  function close(id) { var m = $i(id); if (m) m.remove(); }
  function modal(id, title, sub, body, foot, w) {
    close(id); var m = document.createElement('div'); m.id = id; m.className = 'overlay on'; m.style.zIndex = 10070;
    m.innerHTML = '<div class="modal" style="max-width:' + (w || 640) + 'px"><div class="modal-title">' + title + '</div>' + (sub ? '<div class="modal-sub">' + sub + '</div>' : '') + body
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'' + id + '\').remove()">Cancel</button>' + foot + '</div></div>';
    document.body.appendChild(m); return m;
  }
  function opt(list, sel) { return list.map(function (x) { var v = Array.isArray(x) ? x[0] : x, l = Array.isArray(x) ? x[1] : x; return '<option value="' + E(v) + '"' + (v === sel ? ' selected' : '') + '>' + E(l) + '</option>'; }).join(''); }
  function vOpts(sel) { return opt(vs().map(function (v) { return [v.id, v.name]; }), sel); }
  function myTug() { try { var l = localStorage.getItem('tw_qd_v_' + ((window.CU && CU.username) || '')); if (l && vs().some(function (v) { return v.id === l; })) return l; } catch (e) {} var m = window.CU && (CU.vessel || CU.vesselId); return m || ((vs()[0] || {}).id || ''); }

  /* ═════════════ settings ═════════════ */
  function cfg() {
    DB.masterConfig = DB.masterConfig || {}; var c = DB.masterConfig.oil = DB.masterConfig.oil || {};
    if (!c.me) c.me = 350; if (!c.dg) c.dg = 400; if (c.months == null) c.months = 3; if (!c.soon) c.soon = 50; if (!c.over) c.over = 25; if (!c.ff) c.ff = 150;
    if (!DB.masterConfig.storesSince) DB.masterConfig.storesSince = addD(td(), -14);
    return c;
  }
  var ENGS = [
    { k: 'M/E Port', g: 'M/E', m: ['me', 'pr'], t: function (t) { return (t.me || {}).hrs; } },
    { k: 'M/E Stbd', g: 'M/E', m: ['me', 'sr'], t: function (t) { return (t.me || {}).hrs; } },
    { k: 'D.G 1', g: 'D.G', m: ['dg', 'pr'], t: function (t) { var d = t.dg || {}; return d.phrs || d.hrs; } },
    { k: 'D.G 2', g: 'D.G', m: ['dg', 'sr'], t: function (t) { return (t.dg || {}).shrs; } }];
  function engOf(k) { return ENGS.filter(function (e) { return e.k === k; })[0]; }
  function ivOf(vid, eng) { var c = cfg(), o = (obj('oilCfg')[vid] || {})[eng] || {}; return { iv: n(o.iv) || (engOf(eng).g === 'D.G' ? c.dg : c.me), months: o.months != null && o.months !== '' ? n(o.months) : n(c.months), off: !!o.off }; }
  function hrsOf(s) { if (s == null || s === '') return 0; s = String(s); var m = s.match(/^(\d+)[:.](\d{1,2})$/); if (m) return +m[1] + (+m[2]) / 60; return n(s); }

  /* ═════════════ readings from the fuel log (cached a few seconds) ═════════════ */
  var RC = { t: 0, v: null, n: -1 };
  function series() {
    var H = DB.hsd || {}, now = Date.now();
    var rk = (window.__twDataRev || 0); if (RC.v && RC.n === rk && RC.h === H && now - RC.t < 60000) return RC.v;
    var ks = Object.keys(H);
    var S = {};
    ks.forEach(function (k) {
      var e = H[k]; if (!e || !e.vessel || !e.date) return;
      var o = S[e.vessel] = S[e.vessel] || {};
      ENGS.forEach(function (g) {
        var mx = 0, ty = 0; (e.trips || []).forEach(function (t) { if (!t) return; var x = n((t[g.m[0]] || {})[g.m[1]]); if (x > mx) mx = x; ty += hrsOf(g.t(t)); });
        var a = o[g.k] = o[g.k] || []; a.push({ d: e.date, v: mx, ty: ty });
      });
    });
    Object.keys(S).forEach(function (v) { Object.keys(S[v]).forEach(function (g) { S[v][g].sort(function (a, b) { return a.d < b.d ? -1 : 1; }); }); });
    RC = { t: now, v: S, n: rk, h: H }; return S;
  }
  function meterAt(vid, eng, date) { var a = ((series()[vid] || {})[eng] || []), v = 0; a.forEach(function (x) { if (x.d <= date && x.v) v = x.v; }); return v || null; }
  /* hours run after a start point: meter steps (a meter going back = reset, count from there), typed hours on days without readings */
  function runSince(vid, eng, date, hm) {
    var a = ((series()[vid] || {})[eng] || []).filter(function (x) { return x.d > date; }), prev = n(hm) || meterAt(vid, eng, date) || 0, run = 0, src = 'meter', lastD = date;
    a.forEach(function (x) {
      if (x.v) {
        if (prev && x.v >= prev) { var st = x.v - prev; if (st <= 30 * Math.max(1, dd(lastD, x.d))) run += st; else if (x.ty) run += x.ty; }
        else if (prev && x.v < prev) run += Math.min(x.ty || 0, 24);
        else if (!prev) { run += x.ty || 0; src = 'typed'; }
        prev = x.v; lastD = x.d;
      } else if (x.ty) { run += x.ty; src = prev ? 'meter + typed' : 'typed'; lastD = x.d; }
    });
    return { run: run, src: src, rows: a.length };
  }
  function dailyHrs(vid, eng) { var from = addD(td(), -30), r = runSince(vid, eng, from, meterAt(vid, eng, from)); return r.rows ? r.run / 30 : 0; }
  function changes(vid, eng) { return L('lubeOil').filter(function (r) { return r.vessel === vid && r.engine === eng && r.type === 'Oil change'; }).sort(function (a, b) { return (a.date + (a._ts || '')) < (b.date + (b._ts || '')) ? -1 : 1; }); }
  function fitted(vid, eng) {
    if (ivOf(vid, eng).off) return false;
    if (/^M\/E/.test(eng)) return true;
    if (changes(vid, eng).length || L('filterChecks').some(function (f) { return f.vessel === vid && f.engine === eng; })) return true;
    return ((series()[vid] || {})[eng] || []).some(function (x) { return x.v || x.ty; });
  }

  /* ═════════════ the state of one engine ═════════════ */
  function state(vid, eng) {
    var c = cfg(), I = ivOf(vid, eng), ch = changes(vid, eng), last = ch[ch.length - 1], cur = meterAt(vid, eng, td()), avg = dailyHrs(vid, eng);
    var o = { vid: vid, eng: eng, iv: I.iv, months: I.months, last: last, meter: cur, avg: avg, stage: 'start', run: null };
    if (!last) return o;
    var lhm = n(last.hm) || meterAt(vid, eng, last.date), R = runSince(vid, eng, last.date, lhm);
    o.lastHm = lhm; o.run = R.run; o.src = R.src; o.left = I.iv - R.run; o.dueHm = lhm ? lhm + I.iv : null;
    o.daysLeft = avg > 0.05 ? o.left / avg : null; o.estDate = o.daysLeft != null ? addD(td(), Math.max(-999, Math.round(o.daysLeft))) : null;
    o.timeDue = I.months ? addMo(last.date, I.months) : null;
    var tLeft = o.timeDue ? dd(td(), o.timeDue) : null;
    if (o.timeDue && (!o.estDate || o.timeDue < o.estDate)) { o.byTime = true; }
    o.stage = R.run >= I.iv + c.over ? 'overdue' : (R.run >= I.iv || (tLeft != null && tLeft < 0)) ? 'due' : (R.run >= I.iv - c.soon || (tLeft != null && tLeft <= 14)) ? 'soon' : 'ok';
    o.tLeft = tLeft; return o;
  }
  var STG = { overdue: ['#dc2626', 'Overdue'], due: ['#ea580c', 'Due now'], soon: ['#ca8a04', 'Due soon'], ok: ['#16a34a', 'OK'], start: ['#64748b', 'Last change not entered'] };

  /* ═════════════ the kit (oil + all filters) ═════════════ */
  function spares(vid) { return L('spares').filter(function (s) { return s.vessel === vid; }); }
  function kitOf(vid, g) {
    var K = obj('oilKits'), k = vid + '|' + g;
    if (!Array.isArray(K[k])) return spares(vid).filter(function (s) { var t = (s.name || '') + ' ' + (s.equipment || '') + ' ' + (s.cat || ''); return /lube|engine oil|\boil\b|filter/i.test(t) && !/fuel|diesel|hsd|water sep|racor|hydraulic|gear\s*box|air\s*con/i.test(t) && (g === 'D.G' ? /d\.?\s*g|gen|aux|alternator/i.test(t) || !/main|m\/e|propul/i.test(t) : !/d\.?\s*g\b|gen\s*set|genset|aux/i.test(t)); }).map(function (s) { return { id: s.id, q: /oil/i.test(s.name) && !/filter/i.test(s.name) ? 0 : 1, auto: 1 }; });
    return K[k];
  }
  function kitCheck(vid, g, engines) {
    var need = [], k = kitOf(vid, g);
    k.forEach(function (x) { var s = L('spares').filter(function (y) { return y.id === x.id; })[0]; if (!s || !n(x.q)) return; var q = n(x.q) * (engines || 1); if (n(s.qty) < q) need.push({ s: s, need: q, have: n(s.qty) }); });
    return { list: k, short: need };
  }
  function useStock(s, q, info) {
    var before = n(s.qty); s.qty = Math.round((before - q) * 1000) / 1000; try { recomputeSpareStatus(s); } catch (e) {}
    var m = M(Object.assign({ id: nid(), date: info.date || td(), spareId: s.id, item: s.name, unit: s.unit || 'Nos', type: info.type || 'Consumption', qty: q, delta: -q, vessel: s.vessel, toVessel: info.toVessel || '', value: r0(q * n(s.cost)), ref: info.ref || '', rem: info.rem || '', by: who() }, info.extra || {}));
    arr('stockMoves').push(m); return m;
  }
  function addStock(s, q, info) {
    s.qty = Math.round((n(s.qty) + q) * 1000) / 1000; try { recomputeSpareStatus(s); } catch (e) {} s.lastReplen = info.date || td();
    var m = M(Object.assign({ id: nid(), date: info.date || td(), spareId: s.id, item: s.name, unit: s.unit || 'Nos', type: 'Receipt', qty: q, delta: q, vessel: s.vessel, value: r0(q * n(s.cost)), ref: info.ref || '', rem: info.rem || '', by: who() }, info.extra || {}));
    arr('stockMoves').push(m); return m;
  }
  function newSpare(vid, name, unit, cost) { var s = M({ id: nid(), name: String(name).trim(), vessel: vid, qty: 0, min: 0, unit: unit || 'Nos', cost: n(cost), cat: /filter|oil|lube/i.test(name) ? 'Consumables' : 'Spares', status: 'out' }); arr('spares').push(s); return s; }

  /* ═════════════ 🛢 record an oil change ═════════════ */
  window.twOilRec = function (vid, eng) {
    vid = vid || myTug(); eng = eng || 'M/E Port';
    var g = engOf(eng).g, sib = ENGS.filter(function (e) { return e.g === g && fitted(vid, e.k); });
    var k = kitOf(vid, g), sp = spares(vid);
    var kit = k.length ? k.map(function (x) { var s = sp.filter(function (y) { return y.id === x.id; })[0]; if (!s) return ''; var oil = /oil|lube/i.test(s.name) && !/filter/i.test(s.name); return '<label class="oc-ck"><input type="checkbox" data-kit="' + E(s.id) + '" checked> ' + E(s.name) + ' <span>on board ' + nf(n(s.qty)) + ' ' + E(s.unit || '') + '</span><input class="fi" data-kq="' + E(s.id) + '" inputmode="decimal" value="' + (oil ? '' : (n(x.q) || 1)) + '" placeholder="' + (oil ? 'litres' : 'qty') + ' per engine" style="width:110px"></label>'; }).join('')
      : '<div class="oc-note">No kit set for ' + E(g) + ' on ' + E(vn(vid)) + ' yet. <a href="#" onclick="event.preventDefault();twOilKit(\'' + E(vid) + '\',\'' + g + '\')">Set the kit</a> so the oil and filters come off stock by themselves.</div>';
    modal('tw-ocr', '🛢️ Oil changed — ' + E(vn(vid)), 'All filters are changed with the oil. The kit below comes off this tug’s stock.',
      '<div class="oc-g"><div class="fg"><label class="fl">Tug</label><select class="fi" id="ocr-v" onchange="twOilRec(this.value,\'' + E(eng) + '\')">' + vOpts(vid) + '</select></div><div class="fg"><label class="fl">Date</label><input class="fi" type="date" id="ocr-d" value="' + td() + '"></div>'
      + '<div class="fg"><label class="fl">Oil grade</label><input class="fi" id="ocr-gr" placeholder="e.g. SAE 15W-40" value="' + E(((changes(vid, eng).slice(-1)[0] || {}).grade) || '') + '"></div></div>'
      + '<div class="oc-h">Engines changed</div>' + sib.map(function (e) { var m = meterAt(vid, e.k, td()); return '<div class="oc-row"><label class="oc-ck"><input type="checkbox" data-eng="' + E(e.k) + '"' + (e.k === eng ? ' checked' : '') + '> <b>' + E(e.k) + '</b></label><input class="fi" data-hm="' + E(e.k) + '" inputmode="decimal" placeholder="hour meter" value="' + (m ? m : '') + '"><input class="fi" data-lt="' + E(e.k) + '" inputmode="decimal" placeholder="oil litres"></div>'; }).join('')
      + '<div class="oc-h">Kit used per engine (comes off stock)</div><div id="ocr-kit">' + kit + '</div>'
      + '<label class="oc-ck" style="margin-top:6px"><input type="checkbox" id="ocr-ff"> Diesel (fuel) filter changed too</label>'
      + '<div class="oc-g" style="margin-top:8px"><div class="fg"><label class="fl">📷 Hour meter photo</label><input class="fi" type="file" id="ocr-ph" accept="image/*" capture="environment"></div><div class="fg" style="grid-column:span 2"><label class="fl">Remarks</label><input class="fi" id="ocr-rm" placeholder="who changed it, where…"></div></div>',
      '<button class="btn btn-primary" onclick="twOilRecSave()">💾 Save oil change</button>', 680);
  };
  window.twOilRecSave = function () {
    var vid = ($i('ocr-v') || {}).value, date = ($i('ocr-d') || {}).value || td(), engs = [].slice.call(document.querySelectorAll('#tw-ocr [data-eng]:checked')).map(function (x) { return x.getAttribute('data-eng'); });
    if (!vid || !engs.length) return uiAlert('Tick the engine(s) changed.');
    if (date > td()) return uiAlert('The date is in the future.');
    var kit = [].slice.call(document.querySelectorAll('#tw-ocr [data-kit]:checked')).map(function (x) { var id = x.getAttribute('data-kit'), q = n(($i('tw-ocr').querySelector('[data-kq="' + id + '"]') || {}).value); return { s: L('spares').filter(function (s) { return s.id === id; })[0], q: q }; }).filter(function (x) { return x.s; });
    var short = [];
    kit.forEach(function (x) { var lt = 0; engs.forEach(function (e) { lt += /oil|lube/i.test(x.s.name) && !/filter/i.test(x.s.name) ? (n(($i('tw-ocr').querySelector('[data-lt="' + e + '"]') || {}).value) || x.q) : x.q; }); x.tot = lt; if (lt > n(x.s.qty)) short.push(x.s.name + ' (need ' + nf(lt) + ', on board ' + nf(n(x.s.qty)) + ')'); });
    if (short.length && !confirm('Stock on board is less than what was used:\n• ' + short.join('\n• ') + '\n\nSave anyway? (stock goes below zero and the office is told)')) return;
    var files = ($i('ocr-ph') && $i('ocr-ph').files) ? [].slice.call($i('ocr-ph').files) : [];
    var fin = function (ph) {
      var recs = [];
      engs.forEach(function (e) {
        var st = state(vid, e), hm = n(($i('tw-ocr').querySelector('[data-hm="' + e + '"]') || {}).value) || meterAt(vid, e, date) || '', lt = n(($i('tw-ocr').querySelector('[data-lt="' + e + '"]') || {}).value);
        var flags = []; if (st.run != null && st.run < st.iv * 0.7) flags.push('early'); if (st.run != null && st.run > st.iv + cfg().over) flags.push('late');
        var r = M({ id: nid(), vessel: vid, date: date, engine: e, type: 'Oil change', litres: lt || '', hm: hm, grade: ($i('ocr-gr') || {}).value || '', remarks: ($i('ocr-rm') || {}).value || '', runAtChange: st.run != null ? Math.round(st.run) : null, flags: flags, filters: kit.map(function (x) { return x.s.name; }), fuelFilter: !!($i('ocr-ff') || {}).checked, photos: ph || [], moves: [] });
        arr('lubeOil').push(r); recs.push(r);
      });
      kit.forEach(function (x) { if (!x.tot) return; var m = useStock(x.s, x.tot, { date: date, ref: 'Oil change ' + engs.join(' + '), rem: 'oil change kit', extra: { reason: 'Oil change', engine: engs.join(' + '), oilRec: recs[0].id } }); recs.forEach(function (r) { r.moves.push(m.id); }); });
      var oilOut = kit.some(function (x) { return x.tot && /oil|lube/i.test(x.s.name) && !/filter/i.test(x.s.name); });
      recs.forEach(function (r) { if (!oilOut) r.flags.push('no oil from stock'); if (short.length) r.flags.push('stock short'); });
      if (recs[0].fuelFilter) engs.forEach(function (e) { arr('filterChecks').push(M({ id: nid(), vessel: vid, engine: e, date: date, hm: recs[0].hm, result: 'Changed', remarks: 'with the oil change' })); });
      save(['lubeOil', 'spares', 'stockMoves', 'filterChecks'], '🛢️ Oil change: ' + vn(vid) + ' ' + engs.join(' + ') + ' on ' + fd(date) + (kit.length ? ' — kit taken off stock' : ''));
      close('tw-ocr'); toast('🛢️ Oil change saved — next due in ' + ivOf(vid, engs[0]).iv + ' h', 'var(--ok)'); rr();
    };
    if (files.length && typeof twUploadMany === 'function') twUploadMany(files.map(function (f) { return { file: f, key: 'meter', label: f.name }; }), 'oil-change/' + vid, function (u) { fin((u || []).map(function (x) { return { name: x.name, url: x.url || x.data, type: x.type }; })); });
    else fin([]);
  };

  /* ═════════════ 🕘 previous changes (start point) ═════════════ */
  window.twOilStart = function (vid) {
    vid = vid || myTug();
    modal('tw-ocs', '🕘 Previous oil changes — ' + E(vn(vid)), 'Enter when each engine last had its oil changed and the hour meter then. TugWatch counts from there. Older history can come in with 📥 Bulk on the Lube Oil page.',
      '<div class="fg"><label class="fl">Tug</label><select class="fi" id="ocs-v" onchange="twOilStart(this.value)">' + vOpts(vid) + '</select></div>'
      + ENGS.map(function (e) { var l = changes(vid, e.k).slice(-1)[0]; return '<div class="oc-row"><b style="min-width:80px">' + E(e.k) + '</b><input class="fi" type="date" data-sd="' + E(e.k) + '" value="' + E(l ? l.date : '') + '"><input class="fi" data-sh="' + E(e.k) + '" inputmode="decimal" placeholder="hour meter then" value="' + E(l ? l.hm || '' : '') + '"><label class="oc-ck" title="this tug has no such engine"><input type="checkbox" data-off="' + E(e.k) + '"' + (ivOf(vid, e.k).off ? ' checked' : '') + '> not fitted</label></div>'; }).join(''),
      '<button class="btn btn-primary" onclick="twOilStartSave()">💾 Save</button>', 620);
  };
  window.twOilStartSave = function () {
    var vid = $i('ocs-v').value, m = $i('tw-ocs'), n0 = 0, C = obj('oilCfg'), c = C[vid] = C[vid] || {};
    ENGS.forEach(function (e) {
      var d = (m.querySelector('[data-sd="' + e.k + '"]') || {}).value, h = n((m.querySelector('[data-sh="' + e.k + '"]') || {}).value), off = (m.querySelector('[data-off="' + e.k + '"]') || {}).checked;
      c[e.k] = c[e.k] || {}; c[e.k].off = !!off;
      if (!d || off) return; if (d > td()) return;
      var l = changes(vid, e.k).slice(-1)[0];
      if (l && l.date === d) { if (h && n(l.hm) !== h) { l.hm = h; n0++; } return; }
      if (l && l.date > d) return;
      arr('lubeOil').push(M({ id: nid(), vessel: vid, date: d, engine: e.k, type: 'Oil change', litres: '', hm: h || '', remarks: 'previous change (entered as start point)', backfill: true, flags: [] })); n0++;
    });
    save(['lubeOil', 'oilCfg'], '🕘 Previous oil changes entered for ' + vn(vid)); close('tw-ocs'); toast(n0 + ' start point(s) saved', 'var(--ok)'); rr();
  };

  /* ═════════════ 🧰 kit editor ═════════════ */
  window.twOilKit = function (vid, g) {
    vid = vid || myTug(); g = g || 'M/E';
    var k = kitOf(vid, g), sp = spares(vid).sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
    var q = function (id) { var x = k.filter(function (y) { return y.id === id; })[0]; return x ? x.q : ''; };
    modal('tw-ock', '🧰 Oil change kit — ' + E(vn(vid)) + ' · ' + E(g), 'What is used for ONE engine at each oil change: the oil (litres) and every filter. Tick the items and set the quantity.',
      '<div class="oc-g"><div class="fg"><label class="fl">Tug</label><select class="fi" id="ock-v" onchange="twOilKit(this.value,document.getElementById(\'ock-g\').value)">' + vOpts(vid) + '</select></div><div class="fg"><label class="fl">Engines</label><select class="fi" id="ock-g" onchange="twOilKit(document.getElementById(\'ock-v\').value,this.value)">' + opt([['M/E', 'Main engines'], ['D.G', 'Generators (D.G)']], g) + '</select></div></div>'
      + '<input class="fi" placeholder="🔍 find an item" oninput="var t=this.value.toLowerCase();[].forEach.call(document.querySelectorAll(\'#ock-l .oc-ck\'),function(r){r.style.display=r.textContent.toLowerCase().indexOf(t)>=0?\'\':\'none\'})" style="margin:6px 0">'
      + '<div id="ock-l" class="oc-list">' + (sp.length ? sp.map(function (s) { var on = q(s.id) !== '' || (k.some(function (x) { return x.id === s.id; })); return '<label class="oc-ck"><input type="checkbox" data-ki="' + E(s.id) + '"' + (on ? ' checked' : '') + '> ' + E(s.name) + (s.partno ? ' <span>' + E(s.partno) + '</span>' : '') + ' <span>on board ' + nf(n(s.qty)) + ' ' + E(s.unit || '') + '</span><input class="fi" data-kiq="' + E(s.id) + '" inputmode="decimal" value="' + E(q(s.id)) + '" placeholder="per engine" style="width:96px"></label>'; }).join('') : '<div class="oc-note">This tug has no stock items yet — add them below.</div>') + '</div>'
      + '<div class="oc-h">Not in the list? Add it to this tug’s stock</div><div class="oc-row"><input class="fi" id="ock-nn" placeholder="e.g. Lube oil filter LF9009"><input class="fi" id="ock-nq" inputmode="decimal" placeholder="on board now"><input class="fi" id="ock-nu" placeholder="unit (Nos / Ltr)" style="width:110px"><button class="btn btn-outline btn-sm" onclick="twOilKitAdd()">+ Add</button></div>',
      '<button class="btn btn-primary" onclick="twOilKitSave()">💾 Save kit</button>', 700);
  };
  window.twOilKitAdd = function () {
    var vid = $i('ock-v').value, nm = $i('ock-nn').value.trim(); if (!nm) return;
    if (spares(vid).some(function (s) { return key(s.name) === key(nm); })) return uiAlert('“' + nm + '” is already in this tug’s stock — tick it in the list.');
    var s = newSpare(vid, nm, $i('ock-nu').value || (/oil|lube/i.test(nm) && !/filter/i.test(nm) ? 'Ltr' : 'Nos')); var q = n($i('ock-nq').value); if (q) addStock(s, q, { rem: 'opening stock (kit set-up)' });
    twOilKitSave(true); twOilKit(vid, $i('ock-g') ? $i('ock-g').value : 'M/E'); var c = $i('tw-ock').querySelector('[data-ki="' + s.id + '"]'); if (c) c.checked = true;
  };
  window.twOilKitSave = function (stay) {
    var vid = $i('ock-v').value, g = $i('ock-g').value, m = $i('tw-ock');
    obj('oilKits')[vid + '|' + g] = [].slice.call(m.querySelectorAll('[data-ki]:checked')).map(function (x) { var id = x.getAttribute('data-ki'); return { id: id, q: n((m.querySelector('[data-kiq="' + id + '"]') || {}).value) }; });
    save(['oilKits', 'spares', 'stockMoves'], stay ? '' : '🧰 Oil change kit set for ' + vn(vid) + ' ' + g);
    if (!stay) { close('tw-ock'); toast('Kit saved', 'var(--ok)'); rr(); }
  };
  window.twOilKitRequest = function (vid, g) {
    var S = state(vid, ENGS.filter(function (e) { return e.g === g; })[0].k), kc = kitCheck(vid, g, ENGS.filter(function (e) { return e.g === g && fitted(vid, e.k); }).length), n1 = 0;
    kc.short.forEach(function (x) {
      if (L('requests').some(function (r) { return r.vessel === vid && key(r.item) === key(x.s.name) && /pending|approved/i.test(r.status || ''); })) return;
      var ref = ''; try { ref = reqRefNum(); } catch (e) { ref = 'REQ-' + Date.now().toString().slice(-5); }
      arr('requests').push(M({ id: nid(), ref: ref, date: td(), vessel: vid, item: x.s.name, qty: Math.ceil(x.need - x.have), unit: x.s.unit || 'Nos', urg: S.stage === 'overdue' || S.stage === 'due' ? 'Urgent' : 'Normal', status: 'Pending', rem: 'For the ' + g + ' oil change' + (S.estDate ? ' due about ' + fd(S.estDate) : ''), partno: x.s.partno || '', oilKit: true })); n1++;
    });
    save(['requests'], n1 ? '📋 Oil change kit requested for ' + vn(vid) : ''); toast(n1 ? n1 + ' material request(s) raised' : 'Already requested', n1 ? 'var(--ok)' : 'var(--warn)'); try { updateBadges(); } catch (e) {} rr();
  };

  /* ═════════════ ⛽ diesel filter check ═════════════ */
  function ffLast(vid, eng) { return L('filterChecks').filter(function (f) { return f.vessel === vid && f.engine === eng; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }).slice(-1)[0]; }
  function ffState(vid, eng) {
    var f = ffLast(vid, eng), c = cfg(); if (!f) { var l = changes(vid, eng).slice(-1)[0]; if (!l) return null; f = { date: l.date, hm: l.hm, virtual: 1 }; }
    var R = runSince(vid, eng, f.date, n(f.hm) || meterAt(vid, eng, f.date)); return { last: f, run: R.run, due: R.run >= c.ff, left: c.ff - R.run };
  }
  window.twFfCheck = function (vid, eng) {
    vid = vid || myTug(); eng = eng || 'M/E Port';
    var fs = spares(vid).filter(function (s) { return /fuel|diesel|hsd|racor|water sep/i.test(s.name + ' ' + (s.cat || '')) && /filter|element|separator/i.test(s.name); });
    modal('tw-ffc', '⛽ Diesel filter check — ' + E(vn(vid)), 'Check every ' + cfg().ff + ' running hours: drain water, look at the bowl, change the element when needed.',
      '<div class="oc-g"><div class="fg"><label class="fl">Tug</label><select class="fi" id="ffc-v" onchange="twFfCheck(this.value,document.getElementById(\'ffc-e\').value)">' + vOpts(vid) + '</select></div><div class="fg"><label class="fl">Engine</label><select class="fi" id="ffc-e">' + opt(ENGS.filter(function (e) { return fitted(vid, e.k); }).map(function (e) { return e.k; }), eng) + '</select></div><div class="fg"><label class="fl">Date</label><input class="fi" type="date" id="ffc-d" value="' + td() + '"></div>'
      + '<div class="fg"><label class="fl">Hour meter</label><input class="fi" id="ffc-h" inputmode="decimal" value="' + E(meterAt(vid, eng, td()) || '') + '"></div><div class="fg"><label class="fl">Result</label><select class="fi" id="ffc-r" onchange="document.getElementById(\'ffc-ch\').style.display=this.value===\'Changed\'?\'\':\'none\'">' + opt(['OK', 'Water drained', 'Cleaned', 'Changed', 'Needs change — no spare']) + '</select></div></div>'
      + '<div id="ffc-ch" style="display:none" class="oc-g"><div class="fg"><label class="fl">Filter taken from stock</label><select class="fi" id="ffc-s"><option value="">— none from stock —</option>' + opt(fs.map(function (s) { return [s.id, s.name + ' (on board ' + nf(n(s.qty)) + ')']; })) + '</select></div><div class="fg"><label class="fl">Qty</label><input class="fi" id="ffc-q" inputmode="decimal" value="1"></div></div>'
      + '<div class="fg"><label class="fl">Remarks</label><input class="fi" id="ffc-rm" placeholder="water found, dirty bowl…"></div>',
      '<button class="btn btn-primary" onclick="twFfSave()">💾 Save check</button>', 620);
  };
  window.twFfSave = function () {
    var vid = $i('ffc-v').value, eng = $i('ffc-e').value, r = $i('ffc-r').value, d = $i('ffc-d').value || td(), rec = M({ id: nid(), vessel: vid, engine: eng, date: d, hm: n($i('ffc-h').value) || '', result: r, remarks: $i('ffc-rm').value });
    if (r === 'Changed' && $i('ffc-s').value) { var s = L('spares').filter(function (x) { return x.id === $i('ffc-s').value; })[0]; if (s) rec.move = useStock(s, n($i('ffc-q').value) || 1, { date: d, ref: 'Diesel filter ' + eng, extra: { reason: 'Diesel filter', engine: eng } }).id; }
    arr('filterChecks').push(rec); save(['filterChecks', 'spares', 'stockMoves'], '⛽ Diesel filter ' + r.toLowerCase() + ': ' + vn(vid) + ' ' + eng); close('tw-ffc'); toast('Filter check saved', 'var(--ok)'); rr();
  };
  window.twOilSettings = function () {
    if (!boss()) return uiAlert('Only the Master or an admin can change these.');
    var c = cfg(), f = function (id, l, v, h) { return '<div class="fg"><label class="fl">' + l + '</label><input class="fi" id="ocf-' + id + '" inputmode="decimal" value="' + E(v) + '">' + (h ? '<div class="oc-note">' + h + '</div>' : '') + '</div>'; };
    modal('tw-ocf', '⚙ Oil change settings', 'For the whole fleet. A tug or engine can be different — set it in the table below.',
      '<div class="oc-g">' + f('me', 'Main engines — every (hours)', c.me) + f('dg', 'D.G — every (hours)', c.dg) + f('mo', 'Or every (months) — 0 = off', c.months, 'oil ages even when the tug sits idle') + f('soon', 'Warn before (hours)', c.soon) + f('over', 'Overdue after (hours past)', c.over) + f('ff', 'Diesel filter check every (hours)', c.ff) + '</div>'
      + '<div class="oc-h">Per tug / engine (leave empty = fleet setting)</div><div class="oc-list">' + vs().map(function (v) { return ENGS.map(function (e) { var o = (obj('oilCfg')[v.id] || {})[e.k] || {}; return '<div class="oc-row"><span style="min-width:150px">' + E(v.name) + ' · ' + E(e.k) + '</span><input class="fi" data-oi="' + E(v.id + '|' + e.k) + '" inputmode="decimal" placeholder="' + (e.g === 'D.G' ? c.dg : c.me) + ' h" value="' + E(o.iv || '') + '"></div>'; }).join(''); }).join('') + '</div>',
      '<button class="btn btn-primary" onclick="twOilSettingsSave()">💾 Save</button>', 620);
  };
  window.twOilSettingsSave = function () {
    var c = cfg(), g = function (k) { return n($i('ocf-' + k).value); };
    c.me = g('me') || 350; c.dg = g('dg') || 400; c.months = g('mo'); c.soon = g('soon') || 50; c.over = g('over') || 25; c.ff = g('ff') || 150;
    var C = obj('oilCfg'); [].forEach.call(document.querySelectorAll('#tw-ocf [data-oi]'), function (x) { var p = x.getAttribute('data-oi').split('|'), o = (C[p[0]] = C[p[0]] || {}); o[p[1]] = o[p[1]] || {}; o[p[1]].iv = n(x.value) || ''; });
    save(['masterConfig', 'oilCfg'], '⚙ Oil change intervals: M/E ' + c.me + ' h, D.G ' + c.dg + ' h' + (c.months ? ', or ' + c.months + ' months' : '')); close('tw-ocf'); toast('Saved', 'var(--ok)'); rr();
  };

  /* ═════════════ the oil change page ═════════════ */
  var SO = { v: '' };
  window.twRenderOil = function () {
    var p = $i('p-' + PO); if (!p) return;
    var c = cfg(), SR = series(), V = vs().filter(function (v) { return (!SO.v || v.id === SO.v) && (SO.v || SR[v.id] || changes(v.id, 'M/E Port').length || changes(v.id, 'M/E Stbd').length); }), hidden = vs().length - V.length, cnt = { overdue: 0, due: 0, soon: 0, start: 0 }, body = '';
    V.forEach(function (v) {
      var E4 = ENGS.filter(function (e) { return fitted(v.id, e.k); }); if (!E4.length) return;
      var rows = E4.map(function (e) {
        var s = state(v.id, e.k), st = STG[s.stage], ff = ffState(v.id, e.k); if (cnt[s.stage] != null) cnt[s.stage]++;
        var kc = kitCheck(v.id, e.g, 1);
        return '<tr><td data-l=""><b>' + E(e.k) + '</b><div class="oc-sub">every ' + s.iv + ' h' + (s.months ? ' / ' + s.months + ' mo' : '') + '</div></td>'
          + '<td data-l="Last change">' + (s.last ? fd(s.last.date) + '<div class="oc-sub">' + (s.lastHm ? 'meter ' + nf(s.lastHm) : 'no meter') + (s.last.backfill ? ' · start point' : '') + '</div>' : '<a href="#" onclick="event.preventDefault();twOilStart(\'' + E(v.id) + '\')">enter last change</a>') + '</td>'
          + '<td data-l="Meter now">' + (s.meter ? nf(s.meter) : '—') + '<div class="oc-sub">' + (s.avg ? nf(s.avg) + ' h a day' : 'no recent hours') + '</div></td>'
          + '<td class="r" data-l="Run since">' + (s.run != null ? '<b>' + r0(s.run) + ' h</b><div class="oc-sub">' + E(s.src || '') + '</div>' : '—') + '</td>'
          + '<td data-l="Next">' + (s.run != null ? (s.left >= 0 ? r0(s.left) + ' h left' : '<b style="color:#dc2626">' + r0(-s.left) + ' h past</b>') + '<div class="oc-sub">' + (s.dueHm ? 'at meter ' + nf(s.dueHm) : '') + (s.estDate && s.left > 0 ? ' · ≈ ' + fd(s.estDate) : '') + (s.timeDue ? '<br>by date ' + fd(s.timeDue) : '') + '</div>' : '—') + '</td>'
          + '<td data-l="Status"><span class="oc-st" style="background:' + st[0] + '">' + st[1] + (s.byTime && (s.stage === 'due' || s.stage === 'soon') && s.run < s.iv - c.soon ? ' (time)' : '') + '</span></td>'
          + '<td data-l="Kit">' + (kc.list.length ? (kc.short.length ? '<span class="oc-bad" title="' + E(kc.short.map(function (x) { return x.s.name + ': need ' + x.need + ', have ' + x.have; }).join('\n')) + '">⚠ ' + kc.short.length + ' short</span>' : '<span class="oc-ok">✓ on board</span>') : '<a href="#" onclick="event.preventDefault();twOilKit(\'' + E(v.id) + '\',\'' + e.g + '\')">set kit</a>') + '</td>'
          + '<td data-l="Diesel filter">' + (ff ? (ff.due ? '<span class="oc-bad">check now</span>' : r0(ff.left) + ' h') + '<div class="oc-sub">' + (ff.last.virtual ? 'since oil change' : E(ff.last.result) + ' ' + fd(ff.last.date)) + '</div>' : '—') + '</td>'
          + '<td class="oc-act"><button class="btn btn-primary btn-sm" onclick="twOilRec(\'' + E(v.id) + '\',\'' + E(e.k) + '\')">🛢 Oil changed</button><button class="btn btn-outline btn-sm" onclick="twFfCheck(\'' + E(v.id) + '\',\'' + E(e.k) + '\')">⛽ Filter</button></td></tr>';
      }).join('');
      var shortG = ['M/E', 'D.G'].filter(function (g) { return E4.some(function (e) { return e.g === g; }) && kitCheck(v.id, g, 1).short.length; });
      body += '<div class="data-card oc-card"><div class="oc-ch"><b>🚢 ' + E(v.name) + '</b><span><button class="btn btn-ghost btn-sm" onclick="twOilStart(\'' + E(v.id) + '\')">🕘 Previous changes</button><button class="btn btn-ghost btn-sm" onclick="twOilKit(\'' + E(v.id) + '\',\'M/E\')">🧰 Kit</button>'
        + shortG.map(function (g) { return '<button class="btn btn-outline btn-sm" onclick="twOilKitRequest(\'' + E(v.id) + '\',\'' + g + '\')">📋 Request ' + g + ' kit</button>'; }).join('') + '</span></div>'
        + '<div style="overflow:auto"><table class="oc-t oc-eng" data-nosort="1"><thead><tr><th>Engine</th><th>Last change</th><th>Meter now</th><th>Run since</th><th>Next</th><th>Status</th><th>Kit</th><th>Diesel filter</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
    });
    var hist = L('lubeOil').filter(function (r) { return r.type === 'Oil change' && (!SO.v || r.vessel === SO.v); }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 40);
    p.innerHTML = '<div class="page-hdr"><div><div class="page-hdr-title">🛢️ Oil change & filters</div><div style="font-size:11.5px;color:var(--t3)">Main engines every ' + c.me + ' h, D.G every ' + c.dg + ' h' + (c.months ? ' or ' + c.months + ' months' : '') + ' — counted from each engine’s hour meter in the fuel log. All filters are changed with the oil; the kit comes off the tug’s stock.</div></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><select class="fi" style="width:auto" onchange="window.__twOcV=this.value;twOilSet(this.value)"><option value="">All tugs</option>' + vOpts(SO.v) + '</select>' + (boss() ? '<button class="btn btn-ghost btn-sm" onclick="twOilSettings()">⚙ Intervals</button>' : '') + '<button class="btn btn-outline btn-sm" onclick="if(typeof twBulkEntry===\'function\')twBulkEntry(\'lube\')">📥 Bulk old changes</button><button class="btn btn-primary btn-sm" onclick="twOilRec(SO_V())">🛢 Oil changed</button></div></div>'
      + '<div class="oc-chips">' + ['overdue', 'due', 'soon', 'start'].map(function (k) { return '<div style="border-color:' + STG[k][0] + '"><b style="color:' + STG[k][0] + '">' + cnt[k] + '</b><span>' + STG[k][1] + '</span></div>'; }).join('') + '</div>'
      + (body || '<div class="data-card" style="padding:18px">No tug has a fuel log or an oil change yet. Start with 🕘 Previous changes for a tug.</div>') + (!SO.v && hidden > 0 ? '<div class="oc-note" style="margin:-4px 2px 10px">' + hidden + ' vessel(s) with no fuel log are not shown — pick one above to set it up.</div>' : '')
      + '<div class="data-card oc-card"><div class="oc-ch"><b>History</b><span class="oc-sub">flags: early = under 70% of the interval · late = past overdue · no oil from stock</span></div><div style="overflow:auto"><table class="oc-t"><thead><tr><th>Date</th><th>Tug</th><th>Engine</th><th>Meter</th><th>Run at change</th><th>Oil</th><th>Filters</th><th>Checks</th><th>By</th></tr></thead><tbody>'
      + (hist.length ? hist.map(function (r) { return '<tr><td>' + fd(r.date) + '</td><td>' + E(vn(r.vessel)) + '</td><td>' + E(r.engine) + '</td><td>' + (r.hm ? nf(n(r.hm)) : '—') + '</td><td>' + (r.runAtChange != null ? r.runAtChange + ' h' : '—') + '</td><td>' + (r.litres ? E(r.litres) + ' L ' : '') + E(r.grade || '') + '</td><td class="oc-sub">' + E((r.filters || []).join(', ') || (r.backfill ? 'start point' : '—')) + '</td><td>' + ((r.flags || []).map(function (f) { return '<span class="oc-bad">' + E(f) + '</span>'; }).join(' ') || (r.backfill ? '' : '<span class="oc-ok">✓</span>')) + ((r.photos || []).length ? ' 📷' : '') + '</td><td class="oc-sub">' + E(r._by || '') + '</td></tr>'; }).join('') : '<tr><td colspan="9" class="oc-sub">No oil changes recorded yet.</td></tr>')
      + '</tbody></table></div></div>';
  };
  window.SO_V = function () { return SO.v || myTug(); };
  window.twOilSet = function (v) { SO.v = v; twRenderOil(); };

  /* ═════════════ 📦 on-board stores ═════════════ */
  var REASONS = ['Oil change', 'Work order / repair', 'Breakdown', 'Routine use', 'Given to another tug', 'Damaged / lost'];
  function pendingMat() { var since = cfg() && DB.masterConfig.storesSince; return L('materials').filter(function (m) { return !m.stock && m.vessel && vs().some(function (v) { return v.id === m.vessel; }) && String(m.date || '') >= since; }); }
  function matchSpare(vid, name) { var k = key(name); return spares(vid).filter(function (s) { return key(s.name) === k || (s.partno && k.indexOf(key(s.partno)) >= 0); })[0]; }
  window.twStConfirm = function (mid) {
    var m = L('materials').filter(function (x) { return x.id === mid; })[0]; if (!m) return;
    var s = matchSpare(m.vessel, m.item), sp = spares(m.vessel);
    modal('tw-stc', '📦 Received on board? — ' + E(vn(m.vessel)), 'Count what actually came on board. That goes into the tug’s stock; anything short is told to the office.',
      '<div class="oc-note" style="margin-bottom:8px"><b>' + E(m.item) + '</b> — sent ' + nf(n(m.qty)) + ' ' + E(m.unit || '') + ' on ' + fd(m.date) + (m.supplier ? ' · ' + E(m.supplier) : '') + (m.rcvby ? ' · received by ' + E(m.rcvby) : '') + '</div>'
      + '<div class="oc-g"><div class="fg"><label class="fl">Quantity on board</label><input class="fi" id="stc-q" inputmode="decimal" value="' + E(m.qty) + '"></div><div class="fg"><label class="fl">Stock item</label><select class="fi" id="stc-s"><option value="new">➕ new item: ' + E(m.item) + '</option>' + opt(sp.map(function (x) { return [x.id, x.name + ' (' + nf(n(x.qty)) + ' ' + (x.unit || '') + ')']; }), s ? s.id : '') + '</select></div><div class="fg"><label class="fl">Note</label><input class="fi" id="stc-rm" placeholder="damaged, wrong part…"></div></div>',
      '<button class="btn btn-ghost" onclick="twStConfirmSave(\'' + E(mid) + '\',1)" title="used straight away / a service, not kept on board">Not kept in stock</button><button class="btn btn-primary" onclick="twStConfirmSave(\'' + E(mid) + '\')">✓ Received on board</button>', 600);
  };
  window.twStConfirmSave = function (mid, skip) {
    var m = L('materials').filter(function (x) { return x.id === mid; })[0]; if (!m) return;
    if (skip) { m.stock = { state: 'skip', by: who(), at: new Date().toISOString() }; save(['materials'], '📦 ' + m.item + ' — not kept in stock (' + vn(m.vessel) + ')'); close('tw-stc'); rr(); return; }
    var q = n($i('stc-q').value), sid = $i('stc-s').value, s = sid === 'new' ? newSpare(m.vessel, m.item, m.unit, n(m.cost) && n(m.qty) ? n(m.cost) / n(m.qty) : 0) : L('spares').filter(function (x) { return x.id === sid; })[0];
    if (!s) return; if (!s.cost && n(m.cost) && n(m.qty)) s.cost = Math.round(n(m.cost) / n(m.qty) * 100) / 100; if (m.supplier && !s.supplier) s.supplier = m.supplier;
    var mv = q > 0 ? addStock(s, q, { date: td(), ref: 'Material provided ' + fd(m.date), rem: $i('stc-rm').value, extra: { matId: m.id } }) : null;
    var short = Math.max(0, n(m.qty) - q);
    m.stock = { state: 'received', qty: q, short: short, spareId: s.id, move: mv ? mv.id : '', by: who(), at: new Date().toISOString(), note: $i('stc-rm').value };
    save(['materials', 'spares', 'stockMoves'], '📦 Received on ' + vn(m.vessel) + ': ' + m.item + ' ' + q + (short ? ' — SHORT by ' + short : ''));
    close('tw-stc'); toast(short ? '⚠ Saved — ' + short + ' short, the office is told' : '✓ In stock', short ? 'var(--warn)' : 'var(--ok)'); rr();
  };
  window.twStOlder = function () {
    if (!boss()) return; var d = prompt('Also ask the crew to confirm materials provided since (yyyy-mm-dd):', addD(td(), -30)); if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return;
    DB.masterConfig.storesSince = d; save(['masterConfig'], '📦 Stock confirmation from ' + d); rr();
  };
  window.twStUse = function (vid, sid) {
    vid = vid || myTug();
    var sp = spares(vid).sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); }), wo = L('workOrders').filter(function (w) { return w.vessel === vid && !/closed|complete|done/i.test(w.status || ''); }), bd = L('engBreakdowns').filter(function (b) { return b.vessel === vid && !/closed|fixed|done/i.test(b.status || ''); });
    modal('tw-stu', '➖ Used on board', 'Tell the office what was used. It comes off the tug’s stock.',
      '<div class="oc-g"><div class="fg"><label class="fl">Tug</label><select class="fi" id="stu-v" onchange="twStUse(this.value)">' + vOpts(vid) + '</select></div><div class="fg"><label class="fl">Date</label><input class="fi" type="date" id="stu-d" value="' + td() + '"></div></div>'
      + '<div class="fg"><label class="fl">Item</label><select class="fi" id="stu-s" onchange="document.getElementById(\'stu-nw\').style.display=this.value===\'new\'?\'\':\'none\'">' + opt(sp.map(function (x) { return [x.id, x.name + ' — on board ' + nf(n(x.qty)) + ' ' + (x.unit || '')]; }), sid) + '<option value="new">✏ not in the list — type it</option></select><input class="fi" id="stu-nw" placeholder="item name" style="display:' + (sp.length ? 'none' : '') + ';margin-top:6px"></div>'
      + '<div class="oc-g"><div class="fg"><label class="fl">Quantity used</label><input class="fi" id="stu-q" inputmode="decimal" value="1"></div><div class="fg"><label class="fl">Used for</label><select class="fi" id="stu-r" onchange="twStUseWhy()">' + opt(REASONS, 'Routine use') + '</select></div>'
      + '<div class="fg"><label class="fl">Engine / place</label><select class="fi" id="stu-e">' + opt(['', 'M/E Port', 'M/E Stbd', 'D.G 1', 'D.G 2', 'Gearbox', 'Deck', 'Pump', 'Hull', 'Other']) + '</select></div></div>'
      + '<div class="fg" id="stu-wo" style="display:none"><label class="fl">Work order</label><select class="fi" id="stu-wos"><option value="">—</option>' + opt(wo.map(function (w) { return [w.id, (w.woNo || w.no || w.ref || '') + ' ' + (w.title || w.desc || w.task || '')]; })) + '</select></div>'
      + '<div class="fg" id="stu-bd" style="display:none"><label class="fl">Breakdown</label><select class="fi" id="stu-bds"><option value="">—</option>' + opt(bd.map(function (b) { return [b.id, fd(b.date) + ' ' + (b.what || b.machine || '')]; })) + '</select></div>'
      + '<div class="fg" id="stu-to" style="display:none"><label class="fl">Given to tug</label><select class="fi" id="stu-tov">' + opt(vs().filter(function (v) { return v.id !== vid; }).map(function (v) { return [v.id, v.name]; })) + '</select></div>'
      + '<div class="fg"><label class="fl">Note</label><input class="fi" id="stu-rm" placeholder="what for, who used it…"></div>',
      '<button class="btn btn-primary" onclick="twStUseSave()">💾 Save — tell the office</button>', 560);
  };
  window.twStUseWhy = function () { var r = $i('stu-r').value; $i('stu-wo').style.display = /work order/i.test(r) ? '' : 'none'; $i('stu-bd').style.display = /breakdown/i.test(r) ? '' : 'none'; $i('stu-to').style.display = /another tug/i.test(r) ? '' : 'none'; };
  window.twStUseSave = function () {
    var vid = $i('stu-v').value, sid = $i('stu-s').value, q = n($i('stu-q').value), r = $i('stu-r').value, d = $i('stu-d').value || td();
    if (!q || q <= 0) return uiAlert('Enter the quantity used.');
    var s = sid === 'new' || !sid ? (function () { var nm = $i('stu-nw').value.trim(); if (!nm) return null; return matchSpare(vid, nm) || newSpare(vid, nm); })() : L('spares').filter(function (x) { return x.id === sid; })[0];
    if (!s) return uiAlert('Pick the item or type its name.');
    var neg = n(s.qty) < q, ex = { reason: r, engine: $i('stu-e').value, woId: /work order/i.test(r) ? $i('stu-wos').value : '', bdId: /breakdown/i.test(r) ? $i('stu-bds').value : '', notInStock: neg };
    if (/another tug/i.test(r)) {
      var to = $i('stu-tov').value, t = matchSpare(to, s.name) || newSpare(to, s.name, s.unit, s.cost); if (!t.partno && s.partno) t.partno = s.partno;
      var mv = useStock(s, q, { date: d, type: 'Transfer', toVessel: to, ref: 'Given to ' + vn(to), rem: $i('stu-rm').value, extra: ex }); addStock(t, q, { date: d, ref: 'From ' + vn(vid), extra: { fromMove: mv.id } });
    } else useStock(s, q, { date: d, ref: r, rem: $i('stu-rm').value, extra: ex });
    save(['spares', 'stockMoves'], '➖ Used on ' + vn(vid) + ': ' + s.name + ' × ' + q + ' — ' + r + (neg ? ' (more than in stock)' : ''));
    close('tw-stu'); toast('Saved — the office can see it in Alerts', 'var(--ok)'); rr();
  };
  /* running hours of a tug in a period (main engines, meters first) */
  function tugHours(vid, from) { var a = runSince(vid, 'M/E Port', from, meterAt(vid, 'M/E Port', from)).run, b = runSince(vid, 'M/E Stbd', from, meterAt(vid, 'M/E Stbd', from)).run; return Math.max(a, b); }
  function compare(days) {
    var from = addD(td(), -(days || 90)), H = {}, U = {};
    vs().forEach(function (v) { H[v.id] = tugHours(v.id, from); });
    L('stockMoves').forEach(function (m) { if (!m.vessel || m.date < from || !(m.type === 'Consumption' || (m.type === 'Transfer' && m.reason))) return; if (m.type === 'Transfer') return; var k = key(m.item); var o = U[k] = U[k] || { name: m.item, unit: m.unit, by: {} }; var b = o.by[m.vessel] = o.by[m.vessel] || { q: 0, v: 0 }; b.q += n(m.qty); b.v += n(m.value); });
    return Object.keys(U).map(function (k) {
      var o = U[k], rates = [];
      Object.keys(o.by).forEach(function (vid) { var h = H[vid]; o.by[vid].h = h; o.by[vid].per = h >= 20 ? o.by[vid].q / h * 100 : null; if (o.by[vid].per != null) rates.push(o.by[vid].per); });
      rates.sort(function (a, b) { return a - b; }); o.med = rates.length ? rates[Math.floor((rates.length - 1) / 2)] : null;
      Object.keys(o.by).forEach(function (vid) { var b = o.by[vid]; b.hi = o.med && rates.length >= 2 && b.per != null && b.per > o.med * 2; });
      return o;
    }).sort(function (a, b) { return Object.keys(b.by).length - Object.keys(a.by).length || String(a.name).localeCompare(String(b.name)); });
  }
  window.twStCompare = compare;
  var SS = { tab: 'stock', v: '', r: '', q: '' };
  window.twStSet = function (k, v) { SS[k] = v; twRenderStores(); };
  window.twRenderStores = function () {
    var p = $i('p-' + PS); if (!p) return;
    var pend = pendingMat(), V = vs().filter(function (v) { return !SS.v || v.id === SS.v; }), tabs = [['stock', '📦 Stock on board'], ['confirm', '✅ Confirm received' + (pend.length ? ' (' + pend.length + ')' : '')], ['used', '➖ Used'], ['compare', '⚖ Compare tugs']];
    var h = '<div class="page-hdr"><div><div class="page-hdr-title">📦 On-board stores</div><div style="font-size:11.5px;color:var(--t3)">Material provided goes into the tug’s stock when the crew confirm it came on board; every use is told to the office with its reason.</div></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><select class="fi" style="width:auto" onchange="twStSet(\'v\',this.value)"><option value="">All tugs</option>' + vOpts(SS.v) + '</select><button class="btn btn-primary btn-sm" onclick="twStUse(' + (SS.v ? '\'' + E(SS.v) + '\'' : '') + ')">➖ Used on board</button></div></div>'
      + '<div class="fl-tabs oc-tabs">' + tabs.map(function (t) { return '<button class="' + (SS.tab === t[0] ? 'on' : '') + '" onclick="twStSet(\'tab\',\'' + t[0] + '\')">' + t[1] + '</button>'; }).join('') + '</div>';
    if (SS.tab === 'stock') {
      var q = SS.q.toLowerCase(), since = addD(td(), -90), used = {};
      L('stockMoves').forEach(function (m) { if (m.date >= since && m.delta < 0) used[m.spareId] = (used[m.spareId] || 0) + n(m.qty); });
      h += '<input class="fi" placeholder="🔍 search items" value="' + E(SS.q) + '" oninput="clearTimeout(window.__twStQ);var v=this.value;window.__twStQ=setTimeout(function(){twStSet(\'q\',v);var i=document.querySelector(\'#p-onboard-stores input[placeholder^=&quot;🔍&quot;]\');if(i){i.focus();i.setSelectionRange(v.length,v.length)}},300)" style="max-width:320px;margin-bottom:8px">';
      V.forEach(function (v) {
        var sp = spares(v.id).filter(function (s) { return !q || (s.name + ' ' + (s.partno || '') + ' ' + (s.equipment || '')).toLowerCase().indexOf(q) >= 0; }); if (!sp.length) return;
        var kits = {}; ['M/E', 'D.G'].forEach(function (g) { kitOf(v.id, g).forEach(function (x) { kits[x.id] = g; }); });
        var val = sp.reduce(function (a, s) { return a + n(s.qty) * n(s.cost); }, 0);
        h += '<div class="data-card oc-card"><div class="oc-ch"><b>🚢 ' + E(v.name) + '</b><span class="oc-sub">' + sp.length + ' items' + (val ? ' · worth ' + inr(val) : '') + '</span></div><div style="overflow:auto"><table class="oc-t"><thead><tr><th>Item</th><th>Part no.</th><th class="r">On board</th><th class="r">Min</th><th>Status</th><th class="r">Used 90 d</th><th></th></tr></thead><tbody>'
          + sp.sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); }).map(function (s) { var st = n(s.qty) < 0 ? ['#7c3aed', 'below zero'] : n(s.qty) === 0 ? ['#dc2626', 'out'] : n(s.min) && n(s.qty) <= n(s.min) ? ['#ea580c', 'low'] : ['#16a34a', 'ok']; return '<tr><td>' + E(s.name) + (kits[s.id] ? ' <span class="oc-tag">' + kits[s.id] + ' oil kit</span>' : '') + '</td><td class="oc-sub">' + E(s.partno || '') + '</td><td class="r"><b>' + nf(n(s.qty)) + '</b> ' + E(s.unit || '') + '</td><td class="r">' + (n(s.min) || '') + '</td><td><span class="oc-st" style="background:' + st[0] + '">' + st[1] + '</span></td><td class="r">' + (used[s.id] ? nf(used[s.id]) : '') + '</td><td><button class="btn btn-outline btn-sm" onclick="twStUse(\'' + E(v.id) + '\',\'' + E(s.id) + '\')">➖ Used</button></td></tr>'; }).join('') + '</tbody></table></div></div>';
      });
      if (!V.some(function (v) { return spares(v.id).length; })) h += '<div class="data-card" style="padding:18px">No stock items yet. Add them on the Spares page, or let “Material provided” fill it as the crew confirm deliveries.</div>';
    } else if (SS.tab === 'confirm') {
      var P = pend.filter(function (m) { return !SS.v || m.vessel === SS.v; }), done = L('materials').filter(function (m) { return m.stock && m.stock.state === 'received' && (!SS.v || m.vessel === SS.v); }).sort(function (a, b) { return String(b.stock.at) < String(a.stock.at) ? -1 : 1; }).slice(0, 30);
      h += '<div class="oc-note" style="margin-bottom:8px">Materials provided since ' + fd(DB.masterConfig.storesSince) + ' wait here until someone on the tug confirms them.' + (boss() ? ' <a href="#" onclick="event.preventDefault();twStOlder()">Include older deliveries…</a>' : '') + '</div>'
        + '<div class="data-card" style="padding:0;overflow:auto"><table class="oc-t"><thead><tr><th>Date</th><th>Tug</th><th>Item</th><th class="r">Sent</th><th>Supplier</th><th>Waiting</th><th></th></tr></thead><tbody>'
        + (P.length ? P.map(function (m) { var w = dd(m.date, td()); return '<tr><td>' + fd(m.date) + '</td><td>' + E(vn(m.vessel)) + '</td><td>' + E(m.item) + '</td><td class="r">' + nf(n(m.qty)) + ' ' + E(m.unit || '') + '</td><td class="oc-sub">' + E(m.supplier || '') + '</td><td>' + (w > 3 ? '<span class="oc-bad">' + w + ' days</span>' : w + ' d') + '</td><td><button class="btn btn-primary btn-sm" onclick="twStConfirm(\'' + E(m.id) + '\')">✓ Received?</button></td></tr>'; }).join('') : '<tr><td colspan="7" class="oc-sub">Nothing waiting.</td></tr>') + '</tbody></table></div>'
        + '<div class="oc-h" style="margin-top:12px">Recently confirmed</div><div class="data-card" style="padding:0;overflow:auto"><table class="oc-t"><thead><tr><th>Sent</th><th>Tug</th><th>Item</th><th class="r">Sent</th><th class="r">On board</th><th>By</th></tr></thead><tbody>'
        + (done.length ? done.map(function (m) { return '<tr><td>' + fd(m.date) + '</td><td>' + E(vn(m.vessel)) + '</td><td>' + E(m.item) + '</td><td class="r">' + nf(n(m.qty)) + '</td><td class="r">' + nf(n(m.stock.qty)) + (m.stock.short ? ' <span class="oc-bad">short ' + nf(m.stock.short) + '</span>' : '') + '</td><td class="oc-sub">' + E(m.stock.by) + '</td></tr>'; }).join('') : '<tr><td colspan="6" class="oc-sub">None yet.</td></tr>') + '</tbody></table></div>';
    } else if (SS.tab === 'used') {
      var U = L('stockMoves').filter(function (m) { return (m.delta < 0 || m.type === 'Consumption') && (!SS.v || m.vessel === SS.v) && (!SS.r || (m.reason || m.type) === SS.r); }).sort(function (a, b) { return (b.date + (b._ts || '')) < (a.date + (a._ts || '')) ? -1 : 1; }).slice(0, 300);
      var byR = {}; U.forEach(function (m) { var r = m.reason || (m.type === 'Transfer' ? 'Given to another tug' : 'Other'); byR[r] = (byR[r] || 0) + n(m.value); });
      h += '<div class="oc-chips">' + Object.keys(byR).map(function (r) { return '<div><b>' + inr(byR[r]) + '</b><span>' + E(r) + '</span></div>'; }).join('') + '</div>'
        + '<div class="fl-bar"><select class="fi" onchange="twStSet(\'r\',this.value)"><option value="">Every reason</option>' + opt(REASONS.concat(['Consumption', 'Transfer']), SS.r) + '</select></div>'
        + '<div class="data-card" style="padding:0;overflow:auto"><table class="oc-t"><thead><tr><th>Date</th><th>Tug</th><th>Item</th><th class="r">Qty</th><th>Used for</th><th>Engine</th><th class="r">Value</th><th>Note</th><th>By</th></tr></thead><tbody>'
        + (U.length ? U.map(function (m) { return '<tr><td>' + fd(m.date) + '</td><td>' + E(vn(m.vessel)) + '</td><td>' + E(m.item) + (m.notInStock ? ' <span class="oc-bad" title="used more than the stock showed">not in stock</span>' : '') + '</td><td class="r">' + nf(n(m.qty)) + ' ' + E(m.unit || '') + '</td><td>' + E(m.reason || m.type) + (m.toVessel ? ' → ' + E(vn(m.toVessel)) : '') + '</td><td>' + E(m.engine || '') + '</td><td class="r">' + (n(m.value) ? inr(n(m.value)) : '') + '</td><td class="oc-sub">' + E(m.rem || m.ref || '') + '</td><td class="oc-sub">' + E(m.by || m._by || '') + '</td></tr>'; }).join('') : '<tr><td colspan="9" class="oc-sub">Nothing used yet.</td></tr>') + '</tbody></table></div>';
    } else {
      var C = compare(90), VV = vs();
      h += '<div class="oc-note" style="margin-bottom:8px">Quantity used per 100 main-engine running hours, last 90 days. <b>Red</b> = more than twice the fleet’s usual for that item.</div><div class="data-card" style="padding:0;overflow:auto"><table class="oc-t"><thead><tr><th>Item</th>' + VV.map(function (v) { return '<th class="r">' + E(v.name) + '</th>'; }).join('') + '<th class="r">Fleet usual</th></tr></thead><tbody>'
        + (C.length ? C.map(function (o) { return '<tr><td>' + E(o.name) + ' <span class="oc-sub">' + E(o.unit || '') + '</span></td>' + VV.map(function (v) { var b = o.by[v.id]; return '<td class="r' + (b && b.hi ? ' oc-hi' : '') + '">' + (b ? (b.per != null ? nf(b.per) : '<span class="oc-sub">' + nf(b.q) + ' used, few hours</span>') : '') + '</td>'; }).join('') + '<td class="r">' + (o.med != null ? nf(o.med) : '') + '</td></tr>'; }).join('') : '<tr><td colspan="' + (VV.length + 2) + '" class="oc-sub">Nothing used in the last 90 days.</td></tr>') + '</tbody></table></div>';
    }
    p.innerHTML = h;
  };
  function rr() { try { var a = $i('p-' + PO), b = $i('p-' + PS); if (a && a.classList.contains('on')) twRenderOil(); if (b && b.classList.contains('on')) twRenderStores(); } catch (e) { console.warn(e); } try { if (typeof twRenderLube === 'function' && $i('p-lube-oil') && $i('p-lube-oil').classList.contains('on')) twRenderLube(); } catch (e) {} }

  /* ═════════════ alerts ═════════════ */
  function items() {
    var out = [], c = cfg();
    var SR = series();
    vs().forEach(function (v) {
      if (!SR[v.id] && !L('lubeOil').some(function (r) { return r.vessel === v.id; })) return;
      var shortDone = {};
      ENGS.forEach(function (e) {
        if (!fitted(v.id, e.k)) return; var s = state(v.id, e.k);
        if (s.stage === 'overdue' || s.stage === 'due' || s.stage === 'soon') {
          out.push({ key: 'oil|' + v.id + '|' + e.k + '|' + (s.last ? s.last.id : '') + '|' + s.stage, kind: 'Lube oil', icon: '🛢️', who: v.name, vid: v.id, page: PO, date: s.estDate || td(), days: s.daysLeft != null ? Math.round(s.daysLeft) : null,
            sev: s.stage === 'overdue' ? 'overdue' : s.stage === 'due' ? 'urgent' : 'soon',
            what: 'Oil change ' + (s.stage === 'soon' ? 'due soon' : s.stage === 'due' ? 'due now' : 'OVERDUE') + ' — ' + e.k + ': ' + r0(s.run) + ' h run (every ' + s.iv + ' h)' + (s.byTime && s.tLeft != null && s.tLeft <= 14 ? ' · ' + s.months + ' months on ' + fd(s.timeDue) : ''),
            note: s.left >= 0 ? r0(s.left) + ' h left' + (s.estDate ? ' · about ' + fd(s.estDate) : '') : r0(-s.left) + ' h past due' });
          if (!shortDone[e.g]) { shortDone[e.g] = 1; var kc = kitCheck(v.id, e.g, ENGS.filter(function (x) { return x.g === e.g && fitted(v.id, x.k); }).length); if (kc.short.length) out.push({ key: 'oilkit|' + v.id + '|' + e.g + '|' + (s.last ? s.last.id : ''), kind: 'Maintenance', icon: '🧰', who: v.name, vid: v.id, page: PO, sev: s.stage === 'soon' ? 'soon' : 'urgent', date: td(), days: null, what: e.g + ' oil change kit not on board: ' + kc.short.map(function (x) { return x.s.name + ' (need ' + nf(x.need) + ', have ' + nf(x.have) + ')'; }).join(', '), note: 'press 📋 Request kit on the Oil change page' }); }
        }
        var f = ffState(v.id, e.k); if (f && f.due) out.push({ key: 'ff|' + v.id + '|' + e.k + '|' + (f.last.id || f.last.date), kind: 'Lube oil', icon: '⛽', who: v.name, vid: v.id, page: PO, sev: 'soon', date: td(), days: null, what: 'Diesel filter check — ' + e.k + ': ' + r0(f.run) + ' h since the last check (every ' + c.ff + ' h)' });
      });
    });
    pendingMat().forEach(function (m) { var w = dd(m.date, td()); if (w < 1) return; out.push({ key: 'stc|' + m.id, kind: 'Maintenance', icon: '📦', who: vn(m.vessel), vid: m.vessel, page: PS, sev: w > 5 ? 'urgent' : 'soon', date: m.date, days: null, what: 'Confirm on board: ' + m.item + ' × ' + nf(n(m.qty)) + ' ' + (m.unit || '') + ' (sent ' + fd(m.date) + ')', note: w + ' days waiting' }); });
    L('materials').forEach(function (m) { if (m.stock && m.stock.short > 0 && dd(String(m.stock.at).slice(0, 10), td()) <= 30) out.push({ key: 'stshort|' + m.id, kind: 'Maintenance', icon: '📦', who: vn(m.vessel), vid: m.vessel, page: PS, sev: 'urgent', date: String(m.stock.at).slice(0, 10), days: null, what: 'Short delivery: ' + m.item + ' — sent ' + nf(n(m.qty)) + ', on board ' + nf(n(m.stock.qty)), note: 'confirmed by ' + (m.stock.by || '') }); });
    var since = addD(td(), -3); L('stockMoves').forEach(function (m) { if (m.date < since || !m.reason || m.reason === 'Oil change' || m.reason === 'Diesel filter' || m.delta >= 0) return; out.push({ key: 'stuse|' + m.id, kind: 'Maintenance', icon: '➖', who: vn(m.vessel), vid: m.vessel, page: PS, sev: m.notInStock ? 'urgent' : 'later', date: m.date, days: null, what: 'Used on board: ' + m.item + ' × ' + nf(n(m.qty)) + ' — ' + m.reason + (m.toVessel ? ' → ' + vn(m.toVessel) : '') + (m.notInStock ? ' (more than the stock showed)' : ''), note: 'by ' + (m.by || m._by || '') }); });
    return out;
  }
  window.twOilItems = items; window.twOilState = state; window.twOilEngs = ENGS; window.twOilFitted = fitted;
  if (typeof window.twAlertItems === 'function') {
    var oA = window.twAlertItems;
    var wA = function () {
      var list = oA.apply(this, arguments), seen = {}; list.forEach(function (i) { seen[i.key] = 1; });
      try { items().forEach(function (it) { if (seen[it.key]) return; it.ack = typeof twAlAckOf === 'function' ? twAlAckOf(it.key) : null; list.push(it); }); } catch (e) { console.warn('oil alerts', e); }
      var rank = { overdue: 0, urgent: 1, pending: 2, soon: 3, later: 4, done: 5 };
      return list.sort(function (a, b) { return ((rank[a.sev] || 3) - (rank[b.sev] || 3)) || ((a.days == null ? 999 : a.days) - (b.days == null ? 999 : b.days)); });
    };
    Object.keys(oA).forEach(function (k) { wA[k] = oA[k]; });
    window.twAlertItems = wA; try { twAlertItems = wA; } catch (e) {}
  }
  try { if (typeof TW_AL_KINDS === 'object') { TW_AL_KINDS['Lube oil'] = TW_AL_KINDS['Lube oil'] || '🛢️'; TW_AL_KINDS.Maintenance = TW_AL_KINDS.Maintenance || '🔧'; } } catch (e) {}

  /* ═════════════ pages, nav, live ═════════════ */
  (function () {
    var t = setInterval(function () {
      var dash = $i('p-dashboard'), a1 = document.querySelector('#sidebar .nav-item[data-page="lube-oil"]') || document.querySelector('#sidebar .nav-item[data-page="fuel"]'), a2 = document.querySelector('#sidebar .nav-item[data-page="spares"]') || document.querySelector('#sidebar .nav-item[data-page="mat-provided"]');
      if (!dash || !a1 || !a2 || !window.CU) return; clearInterval(t);
      [[PO, 'Oil change & filters', a1, 'twRenderOil', 'oil change 350 hours 400 hours engine oil filter lube due overdue kit diesel filter check generator dg main engine'], [PS, 'On-board stores', a2, 'twRenderStores', 'on board stores stock inventory used consumption material received confirm deduct spares compare tugs']].forEach(function (x) {
        if (!$i('p-' + x[0])) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-' + x[0]; dash.parentNode.appendChild(d); }
        if (!document.querySelector('.nav-item[data-page="' + x[0] + '"]')) { var nv = document.createElement('div'); nv.className = 'nav-item'; nv.setAttribute('data-page', x[0]); nv.textContent = x[1]; x[2].parentNode.insertBefore(nv, x[2].nextSibling); }
        try { PAGE_HOOKS[x[0]] = x[3]; PAGE_TITLES[x[0]] = x[1]; } catch (e) {}
        try { if (typeof SYSTEM_SEARCH_PAGES !== 'undefined') SYSTEM_SEARCH_PAGES.push({ name: x[1], keywords: x[4], icon: x[0] === PO ? '🛢️' : '📦', page: x[0], sub: x[1] }); } catch (e) {}
      });
    }, 900);
  })();
  (function () { var t = setInterval(function () { if (!window.CU || typeof FB_DB === 'undefined' || !FB_DB || typeof TWSync === 'undefined' || !TWSync.applyIncoming || typeof window.twFbWatch !== 'function') return; clearInterval(t);
    ['oilKits', 'oilCfg', 'filterChecks'].forEach(function (col) { twFbWatch(col, function (sn) { var before = TWSync.hashOf(DB[col]); TWSync.applyIncoming(col, sn.val()); if (TWSync.hashOf(DB[col]) === before) return; try { twLiveChanged(col); } catch (e) {} if (!document.querySelector('#tw-ocr,#tw-ock,#tw-ocs,#tw-ffc,#tw-stu,#tw-stc')) rr(); }, null, true); });
  }, 1500); })();
  /* ➖ Used on board + 🛢 Oil changed on the Spares and Lube Oil pages */
  TWUI.ensure('stores-btns', function () {
    var sp = $i('p-spares'); if (sp && sp.classList.contains('on') && !sp.querySelector('.tw-stu-btn')) { var h = sp.querySelector('.page-hdr'); if (h) (h.children.length > 1 ? h.lastElementChild : h).insertAdjacentHTML('afterbegin', '<button class="btn btn-outline btn-sm tw-stu-btn" onclick="twStUse()">➖ Used on board</button> '); }
    var lo = $i('p-lube-oil'); if (lo && lo.classList.contains('on') && !lo.querySelector('.tw-ocl-btn')) { var g = lo.querySelector('.page-hdr'); if (g) (g.children.length > 1 ? g.lastElementChild : g).insertAdjacentHTML('afterbegin', '<button class="btn btn-outline btn-sm tw-ocl-btn" onclick="go(\'' + PO + '\')">🛢 Oil change due list</button> '); }
  });

  var st = document.createElement('style');
  st.textContent = '.oc-card{padding:0;margin-bottom:10px}.oc-ch{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:9px 12px;border-bottom:1px solid var(--b1)}.oc-ch span{display:flex;gap:4px;flex-wrap:wrap}'
    + '.oc-t{border-collapse:collapse;width:100%;font-size:12.5px}.oc-t th{text-align:left;font-size:11px;color:var(--t3);font-weight:700;padding:6px 8px;border-bottom:1px solid var(--b1);white-space:nowrap}.oc-t td{padding:6px 8px;border-bottom:1px solid var(--b1);vertical-align:top}.oc-t .r{text-align:right}'
    + '.oc-sub{font-size:10.5px;color:var(--t3)}.oc-st{display:inline-block;color:#fff;font-weight:700;font-size:11px;border-radius:999px;padding:2px 9px;white-space:nowrap}.oc-bad{color:#dc2626;font-weight:700;font-size:11.5px}.oc-ok{color:#16a34a;font-weight:700;font-size:11.5px}'
    + '.oc-act{white-space:nowrap}.oc-act .btn{margin:0 2px 2px 0}.oc-chips{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 10px}.oc-chips>div{border:1px solid var(--b1);border-left-width:4px;border-radius:10px;padding:6px 12px;background:var(--bg1,#fff);min-width:110px}.oc-chips b{display:block;font-size:18px}.oc-chips span{font-size:11px;color:var(--t3)}'
    + '.oc-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.oc-g .fg{margin:0}.oc-h{font-weight:800;font-size:12px;margin:12px 0 6px;color:var(--t3);text-transform:uppercase;letter-spacing:.04em}'
    + '.oc-row{display:flex;gap:6px;align-items:center;margin-bottom:6px;flex-wrap:wrap}.oc-row .fi{width:auto;flex:1;min-width:110px}.oc-ck{display:flex;gap:6px;align-items:center;font-size:13px;padding:4px 0;flex-wrap:wrap}.oc-ck span{font-size:11px;color:var(--t3)}.oc-ck .fi{margin-left:auto}'
    + '.oc-list{max-height:46vh;overflow:auto;border:1px solid var(--b1);border-radius:10px;padding:4px 10px}.oc-note{font-size:12px;color:var(--t3)}.oc-tag{font-size:10px;background:#e0f2fe;color:#075985;border-radius:6px;padding:1px 6px;margin-left:4px}.oc-hi{background:#fee2e2;font-weight:700}'
    + '@media(max-width:760px){.oc-eng thead{display:none}.oc-eng tr{display:grid;grid-template-columns:1fr 1fr;gap:2px 10px;padding:8px 10px;border-bottom:1px solid var(--b1)}.oc-eng td{border:0;padding:3px 0}.oc-eng td.r{text-align:left}.oc-eng td[data-l]:not([data-l=""])::before{content:attr(data-l);display:block;font-size:10px;color:var(--t3);font-weight:700;text-transform:uppercase}.oc-eng td.oc-act{grid-column:1/-1}.oc-eng td:first-child{grid-column:1/-1}'
    + '.oc-g{grid-template-columns:1fr 1fr}.oc-t{font-size:12px}.oc-chips>div{min-width:44%}}[data-theme=dark] .oc-hi{background:#3a0b0b}[data-theme=dark] .oc-tag{background:#0b2545;color:#bae6fd}';
  document.head.appendChild(st);
})();
