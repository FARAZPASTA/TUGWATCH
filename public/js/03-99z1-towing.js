/* ═══════════════════════════════════════════════════════════════════════
   9.95.1 — Towing calculator (Master & admins only) — full costing
   For our own costing first; the client quotation comes at the end.
   1  Job & tug
   2  Voyage plan: tug is now at → pick up tow at → (via) → deliver at →
      tug goes to after. Legs are made by themselves with NautiQ distances:
      mobilisation (light) · tow · demobilisation (light), with port stays.
   3  Legs: speed → hours (+ weather margin) → M/E L/h from the tug’s own
      fuel log, changed for speed (light run: cube of speed; towing: square)
      → M/E litres; D.G runs all the time → D.G hours & litres
   4  Port stays: hook-up, delivery, bunkering, waiting — D.G at port and
      M/E manoeuvring hours
   5  Tug & fuel profile (from the fuel log; saved per tug): L/h, diesel price
      (last bunker receipt), lube oil %, weather margin
   6  Crew: regular crew cost per day, riding crew (number × rate × days +
      travel), victualling per person per day
   7  Port charges per port: dues, pilotage, agency, berth / anchorage per day
   8  Approvals, surveys & other: towing plan, permission, warranty surveyor
      (per day), insurance, towline wear, NDC … + tug running cost per day
      + contingency %
   9  Our total cost, cost per day / per NM, cost of each day of delay
   10 Price: cost + margin, day rate (+ fuel & pass-through), or lump sum →
      profit, margin, GST → client quotation · working sheet · Excel
   The examples from the April 2025 sheet still give the sheet’s totals.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var PG = 'towing';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function L(k) { return (window.DB && DB[k] || []).filter(Boolean); }
  function arr(k) { if (!Array.isArray(DB[k])) DB[k] = []; return DB[k]; }
  function U() { return typeof uid === 'function' ? uid() : '_' + Math.random().toString(36).slice(2, 9); }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function fd(d) { try { return d ? fmtDate(d) : ''; } catch (e) { return d || ''; } }
  function boss() { return !!(window.CU && /^(master|admin)$/i.test(CU.role || '')); }
  function n(x) { var v = parseFloat(String(x == null ? '' : x).replace(/[,₹\s]/g, '')); return isNaN(v) ? 0 : v; }
  function has(x) { return x !== '' && x != null && !isNaN(parseFloat(String(x).replace(/[,₹\s]/g, ''))); }
  function inr(x) { var neg = x < 0; x = Math.abs(Math.round(x || 0)); return (neg ? '−' : '') + '₹ ' + x.toLocaleString('en-IN'); }
  function r1(x) { return Math.round((x || 0) * 10) / 10; }
  function r2(x) { return Math.round((x || 0) * 100) / 100; }
  function lit(x) { return Math.round(x || 0).toLocaleString('en-IN') + ' L'; }
  function hrs(h) { h = h || 0; var d = Math.floor(h / 24), r = h - d * 24; return (d ? d + ' d ' : '') + r1(r) + ' h'; }
  function cfg() { DB.masterConfig = DB.masterConfig || {}; return DB.masterConfig; }
  function save(what) { try { saveDB(); } catch (e) {} try { TWSync.syncNow(['towCalcs', 'masterConfig']); } catch (e) {} if (what) try { audit(what, 'var(--accent)'); } catch (e) {} }
  var PH = { mob: '🚀 Mobilise', tow: '🪝 Tow', demob: '🏁 Return', other: '➕ Other' };
  var MODES = { tow: '🪝 Tow', light: '⛴ Light', standby: '⏸ Standby' };

  /* ═════════════ the tug’s own numbers ═════════════ */
  function hpOf(v) { var s = String(v && v.hp || ''), m = s.match(/(\d+)\s*[x×*]\s*(\d+)/i); if (m) return +m[1] * +m[2]; var all = s.match(/\d{3,5}/g); return all ? all.map(Number).reduce(function (a, b) { return a + b; }, 0) : 0; }
  function lastDieselPrice() { var R = L('bunkerReceipts').filter(function (r) { return n(r.qty) && (n(r.total) || n(r.rate)); }).sort(function (a, b) { return String(b.date || '') < String(a.date || '') ? -1 : 1; })[0]; if (!R) return 0; var p = n(R.total) && n(R.qty) ? n(R.total) / n(R.qty) : n(R.rate); return p > 1000 ? r2(p / 1000) : r2(p); }
  function profileFor(vid) {
    var v = L('vessels').filter(function (x) { return x.id === vid; })[0] || {}, saved = (cfg().towProfile || {})[vid];
    if (saved) return JSON.parse(JSON.stringify(saved));
    var N = {}; try { N = typeof twFuelNorm === 'function' ? twFuelNorm(vid) : {}; } catch (e) {}
    var hp = hpOf(v), full = hp ? hp * 0.186 : 0, spd = n(v.spd) || 10;
    var towLph = N.me ? Math.round(N.me * 1.25) : full ? Math.round(full * 0.6) : 150;
    var lightLph = N.me ? Math.round(N.me) : full ? Math.round(full * 0.45) : 110;
    return { towLph: towLph, towRefKn: 6, lightLph: lightLph, lightRefKn: spd, dgLph: N.dg || 10, dgPortHrsDay: 24, manoHrs: 2, src: N.me ? 'fuel log (last 90 days)' : hp ? 'engine power (' + hp + ' HP)' : 'typical tug' };
  }
  function meLph(c, l) {
    if (has(l.lph)) return n(l.lph);
    var P = c.prof || {}, v = n(l.speed);
    if (l.mode === 'standby') return r1(n(P.lightLph) * 0.25);
    if (l.mode === 'tow') { var f = n(P.towRefKn) ? Math.pow(v / n(P.towRefKn), 2) : 1; return r1(n(P.towLph) * Math.min(1.5, Math.max(0.5, f))); }
    var g = n(P.lightRefKn) ? Math.pow(v / n(P.lightRefKn), 3) : 1; return r1(n(P.lightLph) * Math.min(1.6, Math.max(0.25, g)));
  }

  /* ═════════════ the sums ═════════════ */
  function calc(c) {
    var P = c.prof || {}, F = c.fuel || {}, Cr = c.crew || {}, W = 1 + n(c.weatherPct) / 100, price = n(F.priceL), dgL = n(P.dgLph);
    var legs = (c.legs || []).map(function (l) {
      var raw = l.mode === 'standby' ? n(l.hours) : (n(l.speed) > 0 ? n(l.dist) / n(l.speed) : 0), h = l.mode === 'standby' ? raw : raw * W;
      var me, dg, total;
      if (has(l.kld) && !has(l.lph)) { total = n(l.kld) * 1000 * h / 24; me = total; dg = 0; }
      else { me = meLph(c, l) * h; dg = dgL * h; total = me + dg; }
      return { l: l, hours: h, meL: me, dgL: dg, litres: total, lph: has(l.kld) && !has(l.lph) ? null : meLph(c, l), cost: total * price };
    });
    var sea = legs.reduce(function (a, x) { a.h += x.hours; a.me += x.meL; a.dg += x.dgL; a.L += x.litres; a.nm += x.l.mode === 'standby' ? 0 : n(x.l.dist); if (x.l.mode !== 'standby') a.meH += x.hours; a.ph[x.l.phase || 'other'] = (a.ph[x.l.phase || 'other'] || 0) + x.hours; return a; }, { h: 0, me: 0, dg: 0, L: 0, nm: 0, meH: 0, ph: {} });
    var stays = (c.stays || []).map(function (s) { var h = n(s.hours), dgH = h * n(P.dgPortHrsDay) / 24, mano = has(s.mano) ? n(s.mano) : n(P.manoHrs); return { s: s, h: h, dgH: dgH, dgL: dgH * dgL, manoH: mano, meL: mano * n(P.towLph) * 0.5 }; });
    var port = stays.reduce(function (a, x) { a.h += x.h; a.dgH += x.dgH; a.dg += x.dgL; a.me += x.meL; a.mano += x.manoH; return a; }, { h: 0, dgH: 0, dg: 0, me: 0, mano: 0 });
    var auxL = n(F.auxL);
    var hours = sea.h + port.h, days = hours / 24;
    var fuelL = sea.L + port.dg + port.me + auxL, fuelCost = fuelL * price;
    var lubeL = fuelL * n(F.lubePct) / 100, lubeCost = lubeL * n(F.lubePriceL);
    var regN = n(Cr.regular), crewCost = n(Cr.costDay) * days;
    var riding = (Cr.riding || []).reduce(function (a, r) { var d = has(r.days) ? n(r.days) : days; a.n += n(r.n); a.cost += n(r.n) * (n(r.rate) * d + n(r.travel)); return a; }, { n: 0, cost: 0 });
    var victual = (regN + riding.n) * n(Cr.victual) * days;
    var portDaysAt = {}; stays.forEach(function (x) { var k = String(x.s.port || '').toUpperCase(); portDaysAt[k] = (portDaysAt[k] || 0) + x.h / 24; });
    var ports = (c.ports || []).map(function (p) { var d = portDaysAt[String(p.port || '').toUpperCase()] || 0; return { p: p, days: d, cost: n(p.dues) + n(p.pilot) + n(p.agency) + n(p.other) + n(p.berthDay) * d }; });
    var portCost = ports.reduce(function (a, x) { return a + x.cost; }, 0);
    var other = (c.other || []).map(function (x) { return { x: x, cost: x.perDay ? n(x.amt) * days : n(x.amt) }; });
    var otherCost = other.reduce(function (a, x) { return a + x.cost; }, 0);
    var tugCost = n(c.tugCostDay) * days, charterDay = n((c.prof || {}).charterDay), charterCost = charterDay * days;
    var base = fuelCost + lubeCost + crewCost + riding.cost + victual + portCost + otherCost + tugCost + charterCost;
    var cont = base * n(c.contPct) / 100, cost = base + cont;
    var delayDay = (dgL * n(P.dgPortHrsDay) * price) + n(Cr.costDay) + (Cr.riding || []).reduce(function (a, r) { return a + n(r.n) * n(r.rate); }, 0) + (regN + riding.n) * n(Cr.victual) + n(c.tugCostDay) + charterDay + (other.filter(function (x) { return x.x.perDay; }).reduce(function (a, x) { return a + n(x.x.amt); }, 0));
    /* price */
    var Pr = c.price || {}, priceEx = 0, passThrough = 0;
    if (Pr.method === 'dayrate') { passThrough = (Pr.fuelPass ? fuelCost + lubeCost : 0) + (Pr.costsPass ? portCost + otherCost : 0); priceEx = n(Pr.dayRate) * days + passThrough; }
    else if (Pr.method === 'lump') priceEx = n(Pr.lump);
    else priceEx = cost * (1 + n(Pr.marginPct) / 100);
    var profit = priceEx - cost, gst = priceEx * n(Pr.gstPct) / 100;
    return { legs: legs, sea: sea, stays: stays, port: port, auxL: auxL, hours: hours, days: days, fuelL: fuelL, fuelCost: fuelCost, lubeL: lubeL, lubeCost: lubeCost, crewCost: crewCost, riding: riding, victual: victual, ports: ports, portCost: portCost, other: other, otherCost: otherCost, tugCost: tugCost, charterDay: charterDay, charterCost: charterCost, base: base, priceDay: days ? priceEx / days : 0, cont: cont, cost: cost, perDay: days ? cost / days : 0, perNm: sea.nm ? cost / sea.nm : 0, delayDay: delayDay, priceEx: priceEx, profit: profit, marginOnPrice: priceEx ? profit / priceEx * 100 : 0, gst: gst, total: priceEx + gst, breakEvenDay: days ? (cost - passThrough) / days : 0, meHours: sea.meH + port.mano, dgHours: sea.h + port.dgH };
  }
  window.twTowCalc = calc;

  /* ═════════════ new, examples, old calculations ═════════════ */
  var OTHER0 = [['Towing arrangement plan approval (IRS)', 0, false], ['Towing permission (DG Shipping / MMD)', 0, false], ['Marine warranty surveyor', 0, true], ['Tow insurance / P&I extension', 0, false], ['Towline & towing gear wear', 0, false], ['NDC, port clearance & sailing permission', 0, false], ['Customs / immigration / sundries', 0, false], ['Communication & miscellaneous', 0, false]];
  function blank(vid) {
    var last = L('towCalcs').slice(-1)[0] || {};
    return { v: 2, id: '', title: '', client: '', date: td(), status: 'Draft', vessel: vid || '', company: '', tow: '', towValue: '',
      plan: { now: '', pick: '', via: '', drop: '', after: '', lightKn: '', towKn: 6, hookHrs: 12, dropHrs: 8 },
      legs: [], stays: [], weatherPct: 10, prof: profileFor(vid), fuel: { priceL: lastDieselPrice() || (last.fuel && last.fuel.priceL) || 90, lubePct: 1, lubePriceL: 250, auxL: 0 },
      crew: { regular: 8, costDay: (last.crew && last.crew.costDay) || 12000, victual: 400, riding: [] },
      ports: [], other: OTHER0.map(function (o) { return { k: o[0], amt: o[1], perDay: o[2] }; }), tugCostDay: (last.tugCostDay) || 0, contPct: 5,
      price: { method: 'margin', marginPct: 20, dayRate: (last.price && last.price.dayRate) || 150000, fuelPass: true, costsPass: true, lump: 0, gstPct: 18, validity: 15, standbyRate: '' }, notes: '' };
  }
  function fromV1(o) {
    var c = blank(o.vessel); c.title = o.title || ''; c.client = o.client || ''; c.date = o.date || td(); c.status = o.status || 'Draft'; c.company = o.company || ''; c.tow = o.tow || '';
    c.legs = (o.legs || []).map(function (l) { return { phase: 'other', from: l.from, to: l.to, mode: l.mode || 'tow', dist: l.dist, speed: l.speed, kld: l.kld, hours: l.hours }; });
    c.stays = n(o.portDays) ? [{ port: 'PORT / WAITING', hours: n(o.portDays) * 24, why: 'Port days (from the sheet)', mano: 0 }] : [];
    c.weatherPct = n(o.weatherPct); c.prof.dgLph = 0; c.prof.manoHrs = 0;
    c.fuel = { priceL: n(o.fuelPrice) / 1000, lubePct: 0, lubePriceL: 0, auxL: n(o.auxKl) * 1000 + n(o.auxKld) * n(o.portDays) * 1000 };
    c.crew = { regular: 0, costDay: 0, victual: 0, riding: [] }; c.tugCostDay = 0; c.contPct = 0;
    c.other = (o.extras || []).map(function (x) { return { k: x.k, amt: x.amt, perDay: false }; });
    c.price = { method: 'dayrate', dayRate: n(o.hirePerDay), fuelPass: true, costsPass: true, marginPct: n(o.marginPct), lump: 0, gstPct: n(o.gstPct || 18), validity: o.validity || 15 };
    c.notes = o.notes || ''; c.id = o.id || ''; c.fromSheet = true; return c;
  }
  var EX1 = {
    kol: { title: 'Mumbai / Kolkata / Mumbai + 4 days', fuelPrice: 54000, hirePerDay: 110000, portDays: 4, auxKl: 3, gstPct: 18, legs: [{ from: 'MUMBAI', to: 'KOLKATA', mode: 'tow', dist: 1850, speed: 6, kld: 1.6 }, { from: 'KOLKATA', to: 'MUMBAI', mode: 'light', dist: 1850, speed: 4.5, kld: 1.8 }], extras: [{ k: 'IRS towing arrangement plan', amt: 25000 }, { k: 'IRS towing permission', amt: 100000 }, { k: 'Port agency, customs, sundries', amt: 400000 }] },
    san: { title: 'Tug 18 T BP — Mumbai / Hazira / Okha / Mumbai', client: 'San Progress', fuelPrice: 90000, hirePerDay: 175000, portDays: 3, auxKl: 1.6, gstPct: 18, legs: [{ from: 'MUMBAI', to: 'HAZIRA', mode: 'tow', dist: 600, speed: 6, kld: 1.4 }, { from: 'HAZIRA', to: 'OKHA', mode: 'tow', dist: 600, speed: 8, kld: 2.2 }, { from: 'OKHA', to: 'MUMBAI', mode: 'light', dist: 0, speed: 2.5, kld: 1.4 }], extras: [{ k: 'Towing plan', amt: 100000 }, { k: 'Manning', amt: 0 }] }
  };
  function load(o) { var c = o && o.v === 2 ? JSON.parse(JSON.stringify(o)) : fromV1(o); if (!c.offer) c.offer = offDefaults(); c.offer.off = c.offer.off || {}; return c; }

  /* ═════════════ page ═════════════ */
  (function () {
    var t = setInterval(function () {
      var dash = $i('p-dashboard'); if (!dash || !window.CU) return;
      var anchor = document.querySelector('#sidebar .nav-item[data-page="tug-profit"]') || document.querySelector('#sidebar .nav-item[data-page="financials"]') || document.querySelector('#sidebar .nav-item[data-page="invoices"]'); if (!anchor) return;
      clearInterval(t);
      if (!$i('p-' + PG)) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-' + PG; dash.parentNode.appendChild(d); }
      try { PAGE_HOOKS[PG] = 'twRenderTowing'; PAGE_TITLES[PG] = 'Towing calculator'; } catch (e) {}
      if (!boss()) return;
      if (!document.querySelector('.nav-item[data-page="' + PG + '"]')) { var x = document.createElement('div'); x.className = 'nav-item admin-only'; x.setAttribute('data-page', PG); x.textContent = 'Towing calculator'; anchor.parentNode.insertBefore(x, anchor.nextSibling); }
      try { if (typeof SYSTEM_SEARCH_PAGES !== 'undefined') SYSTEM_SEARCH_PAGES.push({ name: 'Towing calculator', keywords: 'towing tow calculation costing quote estimate charter hire fuel tow plan lumpsum mobilisation', icon: '🪝', page: PG, sub: 'Towing calculator' }); } catch (e) {}
    }, 900);
  })();
  (function () { var t = setInterval(function () { if (typeof window.canAccessPage !== 'function' || window.canAccessPage.__tow) return; clearInterval(t); var o = window.canAccessPage; var w = function (pg) { if (pg === PG) return boss(); return o.apply(this, arguments); }; w.__tow = 1; window.canAccessPage = w; try { canAccessPage = w; } catch (e) {} }, 700); })();

  var CUR = null, VIEW = 'list';
  window.twRenderTowing = function () {
    var p = $i('p-' + PG); if (!p) return;
    if (!boss()) { p.innerHTML = '<div class="empty" style="padding:50px">🔒 The towing calculator is only for the Master and admins.</div>'; return; }
    if (VIEW === 'edit' && CUR) return editor(p);
    var C = L('towCalcs').slice().sort(function (a, b) { return String(b.date || '') < String(a.date || '') ? -1 : 1; });
    p.innerHTML = '<div class="page-hdr" style="flex-wrap:wrap;gap:8px"><div><div class="page-hdr-title">🪝 Towing calculator</div><div style="font-size:12px;color:var(--t3)">Our own costing first — fuel by speed and distance, engine & generator hours, crew, ports, approvals — then the price and the quotation. Only the Master and admins see this page.</div></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-primary" onclick="twTowNew()">＋ New towing job</button><button class="btn btn-outline" onclick="twTowExample(\'kol\')">📄 Sheet: Mumbai–Kolkata</button><button class="btn btn-outline" onclick="twTowExample(\'san\')">📄 Sheet: 18 T BP Hazira–Okha</button></div></div>'
      + (C.length ? '<table class="tw-tow-list"><thead><tr><th>Date</th><th>Job</th><th>Client</th><th>Tug</th><th>Days</th><th>Our cost</th><th>Price</th><th>Profit</th><th>Status</th><th></th></tr></thead><tbody>' + C.map(function (raw) { var c = load(raw), r = calc(c), v = L('vessels').filter(function (x) { return x.id === c.vessel; })[0]; return '<tr onclick="twTowOpen(\'' + raw.id + '\')"><td>' + E(fd(c.date)) + '</td><td><b>' + E(c.title || '—') + '</b><br><small>' + E(route(c)) + '</small></td><td>' + E(c.client || '') + '</td><td>' + E(v ? v.name : '') + '</td><td>' + r1(r.days) + '</td><td>' + inr(r.cost) + '</td><td><b>' + inr(r.priceEx) + '</b></td><td style="color:' + (r.profit < 0 ? '#dc2626' : '#16a34a') + '">' + inr(r.profit) + '</td><td><span class="tw-tow-st ' + E(String(c.status || '').toLowerCase()) + '">' + E(c.status || 'Draft') + '</span></td><td><button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();twTowDup(\'' + raw.id + '\')" title="Copy as a new scenario">⧉</button></td></tr>'; }).join('') + '</tbody></table>'
        : '<div class="empty" style="padding:40px">No towing jobs yet. Start a new one — tell it where the tug is, where the tow starts and ends — or load one of the examples from your April 2025 sheet.</div>');
  };
  function route(c) { var p = c.plan || {}; if (p.pick && p.drop) return [p.now, p.pick, p.via, p.drop, p.after].filter(Boolean).join(' → '); return (c.legs || []).map(function (l) { return l.from; }).concat([(c.legs || []).slice(-1)[0] ? c.legs.slice(-1)[0].to : '']).filter(Boolean).join(' → '); }
  window.twTowNew = function () { CUR = blank(''); CUR.offer = offDefaults(); VIEW = 'edit'; twRenderTowing(); };
  window.twTowExample = function (k) { CUR = load(JSON.parse(JSON.stringify(EX1[k]))); CUR.id = ''; VIEW = 'edit'; twRenderTowing(); };
  window.twTowOpen = function (id) { var c = L('towCalcs').filter(function (x) { return x.id === id; })[0]; if (!c) return; CUR = load(c); VIEW = 'edit'; twRenderTowing(); };
  window.twTowDup = function (id) { var c = L('towCalcs').filter(function (x) { return x.id === id; })[0]; if (!c) return; CUR = load(c); CUR.id = ''; CUR.title = (CUR.title || '') + ' (copy)'; CUR.status = 'Draft'; CUR.date = td(); VIEW = 'edit'; twRenderTowing(); };
  window.twTowBack = function () { VIEW = 'list'; CUR = null; twRenderTowing(); };

  /* ═════════════ editor ═════════════ */
  function inp(path, v, cls, extra) { return '<input class="fi ' + (cls || '') + '" data-p="' + path + '" value="' + E(v == null ? '' : v) + '"' + (extra || '') + '>'; }
  function fg(label, html, cls) { return '<div class="fg ' + (cls || '') + '"><label class="fl">' + label + '</label>' + html + '</div>'; }
  function card(no, title, sub, body) { return '<div class="tw-tow-card"><div class="tw-tow-h"><i>' + no + '</i>' + title + (sub ? '<span>' + sub + '</span>' : '') + '</div>' + body + '</div>'; }
  function editor(p) {
    var c = CUR, V = L('vessels'), C = L('companies'), P = c.prof, pl = c.plan || (c.plan = {});
    var portsInPlan = portsOf(c);
    p.innerHTML = '<div class="page-hdr" style="flex-wrap:wrap;gap:8px"><div style="display:flex;align-items:center;gap:8px"><button class="btn btn-ghost btn-sm" onclick="twTowBack()">← All</button><div class="page-hdr-title">🪝 ' + E(c.title || 'New towing job') + '</div></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-primary" onclick="twTowSave()">💾 Save</button><button class="btn btn-outline" onclick="twTowSheet()">🧾 Costing sheet</button><button class="btn btn-outline" onclick="twTowExcel()">⬇ Excel</button>' + (c.id ? '<button class="btn btn-ghost" onclick="twTowDel()">🗑</button>' : '') + '</div></div>'
      + (c.fromSheet ? '<div class="tw-tow-note">📄 This job comes from the April 2025 sheet: fuel is in KL per day per leg (as in the sheet) and the price is charter hire × days + fuel + extras, so the totals match the sheet. Add the voyage plan, crew and ports below to cost it in full.</div>' : '')
      + '<div class="tw-tow-mini" id="tw-tow-mini"></div><div class="tw-tow"><div class="tw-tow-main">'
      + card(1, 'Job & tug', '', '<div class="tw-tow-g4">' + fg('Job / title', inp('title', c.title, '', ' placeholder="e.g. Tow barge Mumbai to Okha"')) + fg('Client', inp('client', c.client))
        + fg('Tug', '<select class="fi" data-p="vessel"><option value="">—</option>' + V.map(function (v) { return '<option value="' + E(v.id) + '"' + (v.id === c.vessel ? ' selected' : '') + '>' + E(v.name) + (v.bp ? ' (' + E(v.bp) + ' T BP)' : '') + '</option>'; }).join('') + '</select>')
        + fg('Quote from (letterhead)', '<select class="fi" data-p="company"><option value="">—</option>' + C.map(function (x) { return '<option value="' + E(x.id) + '"' + (x.id === c.company ? ' selected' : '') + '>' + E(x.name) + '</option>'; }).join('') + '</select>')
        + fg('What is towed', inp('tow', c.tow, '', ' placeholder="Dumb barge 60 m, 2,500 T"')) + fg('Value of tow (₹, for insurance)', inp('towValue', c.towValue, 'num')) + fg('Date', inp('date', c.date, '', ' type="date"'))
        + fg('Status', '<select class="fi" data-p="status">' + ['Draft', 'Sent', 'Won', 'Lost'].map(function (s) { return '<option' + (s === c.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select>') + '</div>')
      + card(2, 'Voyage plan', 'tell it where the tug is and where the tow goes — the legs are made for you', '<div class="tw-tow-plan">' + fg('Tug is now at', inp('plan.now', pl.now, 'up', ' list="tw-tow-pl" placeholder="VERAVAL"')) + '<b>→</b>' + fg('Pick up the tow at', inp('plan.pick', pl.pick, 'up', ' list="tw-tow-pl" placeholder="MUMBAI"')) + '<b>→</b>' + fg('Via (optional)', inp('plan.via', pl.via, 'up', ' list="tw-tow-pl" placeholder="e.g. PORBANDAR (shelter/bunkers)"')) + '<b>→</b>' + fg('Deliver at', inp('plan.drop', pl.drop, 'up', ' list="tw-tow-pl" placeholder="OKHA"')) + '<b>→</b>' + fg('After the job the tug goes to', inp('plan.after', pl.after, 'up', ' list="tw-tow-pl" placeholder="VERAVAL (or the next job)"')) + '</div>'
        + '<div class="tw-tow-g4">' + fg('Light-run speed (kn)', inp('plan.lightKn', has(pl.lightKn) ? pl.lightKn : n(P.lightRefKn) || 10, 'num')) + fg('Towing speed (kn)', inp('plan.towKn', pl.towKn, 'num')) + fg('Hook-up time at pick-up (h)', inp('plan.hookHrs', pl.hookHrs, 'num')) + fg('Delivery / release time (h)', inp('plan.dropHrs', pl.dropHrs, 'num')) + '</div>'
        + '<button class="btn btn-primary btn-sm" onclick="twTowPlan()">🧭 Make the legs from this plan</button> <span class="tw-tow-hint">Replaces the legs and port stays below. Distances come from NautiQ’s sea routes.</span>')
      + card(3, 'Legs', 'hours × M/E litres per hour (from the tug’s fuel log, changed for speed) — D.G runs all the time', '<div class="tw-tow-legs"><div class="tw-tow-lh"><span>Part</span><span>From</span><span>To</span><span>Mode</span><span>NM</span><span>Kn</span><span>M/E L/h</span><span>Hours</span><span>M/E L</span><span>D.G L</span><span></span></div>'
        + (c.legs || []).map(function (l, i) { return '<div class="tw-tow-leg"><select class="fi" data-p="legs.' + i + '.phase">' + Object.keys(PH).map(function (k) { return '<option value="' + k + '"' + (k === (l.phase || 'other') ? ' selected' : '') + '>' + PH[k] + '</option>'; }).join('') + '</select>' + inp('legs.' + i + '.from', l.from, 'up', ' list="tw-tow-pl"') + inp('legs.' + i + '.to', l.to, 'up', ' list="tw-tow-pl"') + '<select class="fi" data-p="legs.' + i + '.mode">' + Object.keys(MODES).map(function (k) { return '<option value="' + k + '"' + (k === l.mode ? ' selected' : '') + '>' + MODES[k] + '</option>'; }).join('') + '</select>'
          + (l.mode === 'standby' ? '<span class="tw-tow-na">—</span>' + inp('legs.' + i + '.hours', l.hours, 'num', ' placeholder="hours"') : '<span class="tw-tow-nm">' + inp('legs.' + i + '.dist', l.dist, 'num', ' inputmode="decimal"') + '<button type="button" class="tw-tow-auto" title="Distance from NautiQ" onclick="twTowDist(' + i + ')">🧭</button></span>' + inp('legs.' + i + '.speed', l.speed, 'num', ' inputmode="decimal"'))
          + (has(l.kld) && !has(l.lph) ? '<span class="tw-tow-na" title="Sheet figure: KL per day">' + E(l.kld) + ' KL/d</span>' : inp('legs.' + i + '.lph', l.lph, 'num', ' data-auto="1" placeholder="' + meLph(c, l) + ' auto"'))
          + '<b class="tw-tow-o" data-o="h' + i + '"></b><b class="tw-tow-o" data-o="m' + i + '"></b><b class="tw-tow-o" data-o="g' + i + '"></b><button type="button" class="btn btn-ghost btn-sm" onclick="twTowRow(\'legs\',\'del\',' + i + ')">✕</button></div>'; }).join('')
        + '</div><div class="tw-tow-btns"><button class="btn btn-outline btn-sm" onclick="twTowRow(\'legs\',\'add\')">＋ Leg</button><button class="btn btn-outline btn-sm" onclick="twTowRow(\'legs\',\'auto\')">🧭 Fill all distances</button></div>')
      + card(4, 'Port stays', 'D.G at port and M/E manoeuvring (berthing, hooking up)', '<div class="tw-tow-tbl"><div class="tw-tow-th s"><span>Port</span><span>Why</span><span>Hours</span><span>M/E manoeuvring h</span><span></span></div>' + (c.stays || []).map(function (s, i) { return '<div class="tw-tow-tr s">' + inp('stays.' + i + '.port', s.port, 'up', ' list="tw-tow-pl"') + inp('stays.' + i + '.why', s.why, '', ' placeholder="hook-up / delivery / bunkers / waiting for weather"') + inp('stays.' + i + '.hours', s.hours, 'num') + inp('stays.' + i + '.mano', s.mano, 'num', ' placeholder="' + n(P.manoHrs) + '"') + '<button type="button" class="btn btn-ghost btn-sm" onclick="twTowRow(\'stays\',\'del\',' + i + ')">✕</button></div>'; }).join('') + '</div><button class="btn btn-outline btn-sm" onclick="twTowRow(\'stays\',\'add\')">＋ Port stay</button>')
      + card(5, 'Tug & fuel', 'from ' + E(P.src || 'the tug') + ' — saved for this tug when you press “Save as this tug’s numbers”', '<div class="tw-tow-g4">' + fg('M/E L/h when towing', inp('prof.towLph', P.towLph, 'num')) + fg('… at towing speed (kn)', inp('prof.towRefKn', P.towRefKn, 'num')) + fg('M/E L/h light run', inp('prof.lightLph', P.lightLph, 'num')) + fg('… at light speed (kn)', inp('prof.lightRefKn', P.lightRefKn, 'num'))
        + fg('D.G L/h', inp('prof.dgLph', P.dgLph, 'num')) + fg('D.G hours per day at port', inp('prof.dgPortHrsDay', P.dgPortHrsDay, 'num')) + fg('M/E manoeuvring per port call (h)', inp('prof.manoHrs', P.manoHrs, 'num')) + fg('Weather margin on sea time (%)', inp('weatherPct', c.weatherPct, 'num'))
        + fg('Diesel price (₹ per litre)', inp('fuel.priceL', c.fuel.priceL, 'num')) + fg('Lube oil (% of diesel)', inp('fuel.lubePct', c.fuel.lubePct, 'num')) + fg('Lube oil price (₹ per litre)', inp('fuel.lubePriceL', c.fuel.lubePriceL, 'num')) + fg('Other fuel lump sum (litres)', inp('fuel.auxL', c.fuel.auxL, 'num')) + '</div>'
        + (c.vessel ? '<button class="btn btn-ghost btn-sm" onclick="twTowProfSave()">💾 Save as this tug’s numbers</button>' : ''))
      + card('₹', 'Daily charter hire of the tug', 'what this tug earns per day on a normal charter (or the hire we pay if we chartered it in) — every day of this job is a day it is not on charter', '<div class="tw-tow-g4">' + fg('Charter hire per day (₹)', inp('prof.charterDay', P.charterDay, 'num', ' placeholder="e.g. 175000"')) + '<div class="tw-tow-chx" id="tw-tow-chx"></div></div><div class="tw-tow-hint">Saved with “Save as this tug’s numbers”. Leave 0 if you only want the actual running cost.</div>')
      + card(6, 'Crew', 'regular crew, riding crew, food', '<div class="tw-tow-g4">' + fg('Regular crew on board', inp('crew.regular', c.crew.regular, 'num')) + fg('Regular crew cost per day (₹, all wages)', inp('crew.costDay', c.crew.costDay, 'num')) + fg('Food / victualling per person per day (₹)', inp('crew.victual', c.crew.victual, 'num')) + '<div></div></div>'
        + '<div class="tw-tow-sub">Extra / riding crew for the tow</div><div class="tw-tow-tbl"><div class="tw-tow-th r"><span>Role</span><span>No.</span><span>₹ per day each</span><span>Days (blank = whole job)</span><span>Travel ₹ each</span><span></span></div>' + (c.crew.riding || []).map(function (r, i) { return '<div class="tw-tow-tr r">' + inp('crew.riding.' + i + '.role', r.role, '', ' list="tw-tow-rl" placeholder="Extra master / AB / tow master"') + inp('crew.riding.' + i + '.n', r.n, 'num') + inp('crew.riding.' + i + '.rate', r.rate, 'num') + inp('crew.riding.' + i + '.days', r.days, 'num') + inp('crew.riding.' + i + '.travel', r.travel, 'num') + '<button type="button" class="btn btn-ghost btn-sm" onclick="twTowRow(\'crew.riding\',\'del\',' + i + ')">✕</button></div>'; }).join('') + '</div><button class="btn btn-outline btn-sm" onclick="twTowRow(\'crew.riding\',\'add\')">＋ Riding crew</button>'
        + '<datalist id="tw-tow-rl">' + ['Additional master', 'Additional chief engineer', 'Tow master / riding master', 'Additional AB / deck hand', 'Additional oiler', 'Cook', 'Riding crew on the tow'].map(function (x) { return '<option value="' + x + '">'; }).join('') + '</datalist>')
      + card(7, 'Port charges', 'per port in the plan — berth / anchorage is × the days at that port', '<div class="tw-tow-tbl"><div class="tw-tow-th p"><span>Port</span><span>Port dues</span><span>Pilotage</span><span>Agency</span><span>Berth/anch. per day</span><span>Other</span><span>Total</span><span></span></div>' + (c.ports || []).map(function (x, i) { return '<div class="tw-tow-tr p">' + inp('ports.' + i + '.port', x.port, 'up', ' list="tw-tow-pl"') + inp('ports.' + i + '.dues', x.dues, 'num') + inp('ports.' + i + '.pilot', x.pilot, 'num') + inp('ports.' + i + '.agency', x.agency, 'num') + inp('ports.' + i + '.berthDay', x.berthDay, 'num') + inp('ports.' + i + '.other', x.other, 'num') + '<b class="tw-tow-o" data-o="p' + i + '"></b><button type="button" class="btn btn-ghost btn-sm" onclick="twTowRow(\'ports\',\'del\',' + i + ')">✕</button></div>'; }).join('') + '</div><div class="tw-tow-btns"><button class="btn btn-outline btn-sm" onclick="twTowRow(\'ports\',\'add\')">＋ Port</button>' + (portsInPlan.length ? '<button class="btn btn-outline btn-sm" onclick="twTowPortsFromPlan()">⚓ Add the ports of the plan</button>' : '') + '</div>')
      + card(8, 'Approvals, surveys & other costs', 'tick “per day” for costs that run every day', (c.other || []).map(function (x, i) { return '<div class="tw-tow-ex">' + inp('other.' + i + '.k', x.k) + inp('other.' + i + '.amt', x.amt, 'num', ' placeholder="₹"') + '<label class="tw-tow-pd"><input type="checkbox" data-p="other.' + i + '.perDay"' + (x.perDay ? ' checked' : '') + '> per day</label><b class="tw-tow-o" data-o="x' + i + '"></b><button type="button" class="btn btn-ghost btn-sm" onclick="twTowRow(\'other\',\'del\',' + i + ')">✕</button></div>'; }).join('') + '<button class="btn btn-outline btn-sm" onclick="twTowRow(\'other\',\'add\')">＋ Cost</button>'
        + '<div class="tw-tow-g4" style="margin-top:10px">' + fg('Tug running cost per day (₹) <small>maintenance, insurance, depreciation, office</small>', inp('tugCostDay', c.tugCostDay, 'num')) + fg('Contingency (%)', inp('contPct', c.contPct, 'num')) + '</div>')
      + card(9, 'Price', 'after our cost is known', priceBox(c))
      + card(10, 'Towage offer for the client', 'your offer format — barge, payment, detention and the clauses you pick', offerBox(c))
      + '</div><div class="tw-tow-side" id="tw-tow-tot"></div></div><datalist id="tw-tow-pl"></datalist>';
    fillPorts(); bind(p); bindOff(p); paint();
  }
  function priceBox(c) {
    var Pr = c.price || (c.price = {});
    var m = Pr.method || 'margin';
    return '<div class="tw-tow-meth">' + [['margin', 'Our cost + margin %'], ['dayrate', 'Day rate × days (+ fuel & costs at actual)'], ['lump', 'Lump sum I type']].map(function (x) { return '<label><input type="radio" name="tw-tow-m" data-p="price.method" value="' + x[0] + '"' + (m === x[0] ? ' checked' : '') + '> ' + x[1] + '</label>'; }).join('') + '</div>'
      + '<div class="tw-tow-g4">' + (m === 'margin' ? fg('Margin on our cost (%)', inp('price.marginPct', Pr.marginPct, 'num')) : '') + (m === 'dayrate' ? fg('Day rate (₹ per day)', inp('price.dayRate', Pr.dayRate, 'num')) + '<div class="tw-tow-cks"><label class="tw-tow-pd"><input type="checkbox" data-p="price.fuelPass"' + (Pr.fuelPass ? ' checked' : '') + '> + fuel & lube at cost</label><label class="tw-tow-pd"><input type="checkbox" data-p="price.costsPass"' + (Pr.costsPass ? ' checked' : '') + '> + port & other costs at cost</label></div>' : '') + (m === 'lump' ? fg('Lump sum (₹, before GST)', inp('price.lump', Pr.lump, 'num')) : '')
      + fg('GST (%)', inp('price.gstPct', Pr.gstPct, 'num')) + fg('Standby / delay rate in the quote (₹ per day)', inp('price.standbyRate', Pr.standbyRate, 'num', ' placeholder="auto"')) + '' + '</div>'
      + fg('Special conditions for this job (added to the offer)', '<textarea class="fi" data-p="notes" data-nocaps rows="3" placeholder="e.g. Towing gear and bridle on the tow by owner. Tow to be seaworthy with valid towing permission.">' + E(c.notes || '') + '</textarea>')
      ;
  }
  function portsOf(c) { var s = {}; var pl = c.plan || {}; [pl.now, pl.pick, pl.via, pl.drop, pl.after].forEach(function (x) { if (x) s[String(x).toUpperCase()] = 1; }); (c.stays || []).forEach(function (x) { if (x.port) s[String(x.port).toUpperCase()] = 1; }); return Object.keys(s); }
  function fillPorts() { var dl = $i('tw-tow-pl'); if (!dl) return; var s = {}; L('portCalls').forEach(function (x) { if (x.port) s[String(x.port).toUpperCase()] = 1; }); ['KANDLA', 'MUNDRA', 'TUNA', 'NAVLAKHI', 'BEDI', 'SIKKA', 'VADINAR', 'OKHA', 'PORBANDAR', 'VERAVAL', 'PIPAVAV', 'JAFRABAD', 'BHAVNAGAR', 'ALANG', 'DAHEJ', 'HAZIRA', 'MAGDALLA', 'DAMAN', 'MUMBAI', 'JNPT', 'GOA', 'MANGALORE', 'KOCHI', 'TUTICORIN', 'CHENNAI', 'VIZAG', 'PARADIP', 'HALDIA', 'KOLKATA'].forEach(function (x) { s[x] = 1; }); dl.innerHTML = Object.keys(s).sort().map(function (x) { return '<option value="' + E(x) + '">'; }).join(''); }
  function getPath(o, path) { return path.split('.').reduce(function (a, k) { return a == null ? a : a[k]; }, o); }
  function setPath(o, path, v) { var k = path.split('.'), x = o; for (var i = 0; i < k.length - 1; i++) { if (x[k[i]] == null) x[k[i]] = /^\d+$/.test(k[i + 1]) ? [] : {}; x = x[k[i]]; } x[k[k.length - 1]] = v; }
  function bind(p) {
    [].forEach.call(p.querySelectorAll('[data-p]'), function (el) {
      var ev = el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'radio' ? 'change' : 'input';
      el.addEventListener(ev, function () {
        var path = el.getAttribute('data-p'), v = el.type === 'checkbox' ? el.checked : el.classList.contains('up') ? el.value.toUpperCase() : el.value;
        if (el.type === 'radio' && !el.checked) return;
        setPath(CUR, path, v);
        if (path === 'vessel') { CUR.prof = profileFor(v); var vv = L('vessels').filter(function (x) { return x.id === v; })[0]; if (vv && vv.company && !CUR.company) CUR.company = vv.company; editor(p); return; }
        if (/\.(mode|phase)$/.test(path) || path === 'price.method' || path === 'offer.spud') { editor(p); return; }
        if (path === 'offer.cargo') { clearTimeout(el.__c); el.__c = setTimeout(function () { var had = !!el.__had, now = !!CUR.offer.cargo; el.__had = now; if (had !== now) { var y = p.scrollTop; editor(p); p.scrollTop = y; var f = p.querySelector('[data-p="offer.cargo"]'); if (f) { f.focus(); f.setSelectionRange(f.value.length, f.value.length); } } }, 700); }
        if (/^legs\.\d+\.(from|to)$/.test(path)) { clearTimeout(el.__t); el.__t = setTimeout(function () { var i = +path.split('.')[1], l = CUR.legs[i]; if (l.from && l.to && !n(l.dist)) twTowDist(i, true); }, 900); }
        paint();
      });
    });
  }
  function bindOff(p) { [].forEach.call(p.querySelectorAll('[data-off]'), function (el) { el.addEventListener('change', function () { CUR.offer.off[el.getAttribute('data-off')] = el.checked; }); }); var f = p.querySelector('[data-p="offer.cargo"]'); if (f) f.__had = !!f.value; }
  function paint() {
    var c = CUR, r = calc(c), box = $i('tw-tow-tot'); if (!box) return;
    r.legs.forEach(function (x, i) { var set = function (k, t) { var e = document.querySelector('[data-o="' + k + i + '"]'); if (e) e.textContent = t; }; set('h', r1(x.hours) + ' h'); set('m', Math.round(x.meL).toLocaleString('en-IN')); set('g', Math.round(x.dgL).toLocaleString('en-IN')); var a = document.querySelector('[data-p="legs.' + i + '.lph"][data-auto]'); if (a) a.placeholder = meLph(c, x.l) + ' auto'; });
    r.ports.forEach(function (x, i) { var e = document.querySelector('[data-o="p' + i + '"]'); if (e) e.textContent = inr(x.cost); });
    r.other.forEach(function (x, i) { var e = document.querySelector('[data-o="x' + i + '"]'); if (e) e.textContent = x.x.perDay ? '= ' + inr(x.cost) : ''; });
    var mini = $i('tw-tow-mini'); if (mini) mini.innerHTML = '<span>' + r1(r.days) + ' d · ' + lit(r.fuelL) + '</span><span>Cost <b>' + inr(r.cost) + '</b></span><span>Price <b>' + inr(r.priceEx) + '</b></span><span style="color:' + (r.profit < 0 ? '#dc2626' : '#16a34a') + '">' + r1(r.marginOnPrice) + '%</span>';
    var chx = $i('tw-tow-chx'); if (chx) chx.innerHTML = r.charterDay ? '<b>' + r1(r.days) + ' days × ' + inr(r.charterDay) + ' = ' + inr(r.charterCost) + '</b><br>The price per day of this job is ' + inr(r.priceDay) + (r.priceDay >= r.charterDay ? ' — better than charter.' : ' — <span style="color:#dc2626">less than charter</span>.') : '<span class="tw-tow-hint">Enter the day rate to see how this job compares with a normal charter.</span>';
    var row = function (a, b, cls) { return '<div class="tw-tow-r ' + (cls || '') + '"><span>' + a + '</span><b>' + b + '</b></div>'; };
    var ph = r.sea.ph;
    box.innerHTML = '<div class="tw-tow-card sticky"><div class="tw-tow-h">Our costing</div>'
      + row('Distance', r.sea.nm.toLocaleString('en-IN') + ' NM')
      + (ph.mob ? row('🚀 Mobilise', hrs(ph.mob)) : '') + (ph.tow ? row('🪝 Towing', hrs(ph.tow)) : '') + (ph.demob ? row('🏁 Return', hrs(ph.demob)) : '') + (ph.other ? row('At sea', hrs(ph.other)) : '')
      + row('At port / waiting', hrs(r.port.h)) + row('Whole job', r1(r.days) + ' days', 'b')
      + '<div class="tw-tow-sep"></div>'
      + row('M/E running', r1(r.meHours) + ' h') + row('D.G running', r1(r.dgHours) + ' h')
      + row('Diesel M/E', lit(r.sea.me + r.port.me)) + row('Diesel D.G', lit(r.sea.dg + r.port.dg)) + (r.auxL ? row('Other diesel', lit(r.auxL)) : '')
      + row('Diesel total', lit(r.fuelL) + ' · ' + inr(r.fuelCost), 'b') + (r.lubeCost ? row('Lube oil', r1(r.lubeL) + ' L · ' + inr(r.lubeCost)) : '')
      + '<div class="tw-tow-sep"></div>'
      + (r.crewCost ? row('Regular crew', inr(r.crewCost)) : '') + (r.riding.cost ? row('Riding crew (' + r.riding.n + ')', inr(r.riding.cost)) : '') + (r.victual ? row('Food', inr(r.victual)) : '')
      + (r.portCost ? row('Port charges', inr(r.portCost)) : '') + (r.otherCost ? row('Approvals & other', inr(r.otherCost)) : '') + (r.charterCost ? row('Charter hire ' + r1(r.days) + ' d × ' + inr(r.charterDay), inr(r.charterCost)) : '') + (r.tugCost ? row('Tug running cost', inr(r.tugCost)) : '') + (r.cont ? row('Contingency ' + n(c.contPct) + '%', inr(r.cont)) : '')
      + row('OUR COST', inr(r.cost), 'big')
      + row('Per day', inr(r.perDay)) + row('Per NM', r.perNm ? inr(r.perNm) : '—') + row('Each day of delay costs', inr(r.delayDay))
      + '<div class="tw-tow-sep"></div>'
      + row('Price (before GST)', inr(r.priceEx), 'b') + row('Price works out per day', inr(r.priceDay) + (r.charterDay ? ' <small style="color:' + (r.priceDay >= r.charterDay ? '#16a34a' : '#dc2626') + '">(' + (r.priceDay >= r.charterDay ? '+' : '') + Math.round((r.priceDay / r.charterDay - 1) * 100) + '% vs charter)</small>' : '')) + row('Profit', '<span style="color:' + (r.profit < 0 ? '#dc2626' : '#16a34a') + '">' + inr(r.profit) + ' · ' + r1(r.marginOnPrice) + '%</span>') + row('GST ' + n((c.price || {}).gstPct) + '%', inr(r.gst)) + row('Client pays', inr(r.total), 'b')
      + (r.breakEvenDay ? row('Break-even day rate', inr(r.breakEvenDay)) : '')
      + '</div>';
  }
  window.twTowRow = function (what, act, i) {
    var list = getPath(CUR, what); if (!Array.isArray(list)) { setPath(CUR, what, []); list = getPath(CUR, what); }
    if (act === 'del') list.splice(i, 1);
    else if (act === 'add') { if (what === 'legs') { var last = list[list.length - 1] || {}; list.push({ phase: last.phase || 'tow', from: last.to || '', to: '', mode: last.mode || 'tow', dist: '', speed: last.speed || 6 }); } else if (what === 'stays') list.push({ port: '', why: '', hours: 12 }); else if (what === 'crew.riding') list.push({ role: '', n: 1, rate: 2500, days: '', travel: 5000 }); else if (what === 'ports') list.push({ port: '', dues: 0, pilot: 0, agency: 0, berthDay: 0, other: 0 }); else list.push({ k: '', amt: 0, perDay: false }); }
    else if (act === 'auto') { var k = 0; CUR.legs.forEach(function (l, j) { if (l.mode !== 'standby' && l.from && l.to) { twTowDist(j, true); k++; } }); if (!k) return uiAlert('Fill From and To on the legs first.'); }
    editor($i('p-' + PG));
  };
  /* the plan → legs and stays */
  window.twTowPlan = function () {
    var pl = CUR.plan || {}; if (!pl.pick || !pl.drop) return uiAlert('Fill at least “Pick up the tow at” and “Deliver at”.');
    var lk = n(pl.lightKn) || n(CUR.prof.lightRefKn) || 10, tk = n(pl.towKn) || 6, legs = [], stays = [];
    if (pl.now && pl.now !== pl.pick) legs.push({ phase: 'mob', from: pl.now, to: pl.pick, mode: 'light', dist: '', speed: lk });
    stays.push({ port: pl.pick, why: 'Hook-up, formalities, sailing permission', hours: n(pl.hookHrs) || 12 });
    if (pl.via) { legs.push({ phase: 'tow', from: pl.pick, to: pl.via, mode: 'tow', dist: '', speed: tk }); stays.push({ port: pl.via, why: 'Stop on the way (shelter / bunkers / crew)', hours: 12 }); legs.push({ phase: 'tow', from: pl.via, to: pl.drop, mode: 'tow', dist: '', speed: tk }); }
    else legs.push({ phase: 'tow', from: pl.pick, to: pl.drop, mode: 'tow', dist: '', speed: tk });
    stays.push({ port: pl.drop, why: 'Delivery, release of the tow', hours: n(pl.dropHrs) || 8 });
    if (pl.after && pl.after !== pl.drop) legs.push({ phase: 'demob', from: pl.drop, to: pl.after, mode: 'light', dist: '', speed: lk });
    CUR.legs = legs; CUR.stays = stays;
    var have = {}; (CUR.ports || []).forEach(function (p) { have[String(p.port).toUpperCase()] = 1; }); [pl.pick, pl.via, pl.drop].filter(Boolean).forEach(function (x) { if (!have[x]) (CUR.ports = CUR.ports || []).push(Object.assign({ port: x }, ((cfg().towPortCharges || {})[x]) || { dues: 0, pilot: 0, agency: 0, berthDay: 0, other: 0 })); });
    if (!CUR.title) CUR.title = 'Tow ' + pl.pick + ' to ' + pl.drop;
    editor($i('p-' + PG));
    var k = 0; legs.forEach(function (l, j) { twTowDist(j, true); k++; });
    toast('🧭 ' + legs.length + ' legs and ' + stays.length + ' port stays made — distances from NautiQ', 'var(--ok)');
  };
  window.twTowPortsFromPlan = function () { var have = {}; (CUR.ports || []).forEach(function (p) { have[String(p.port).toUpperCase()] = 1; }); portsOf(CUR).forEach(function (x) { if (!have[x]) (CUR.ports = CUR.ports || []).push(Object.assign({ port: x }, ((cfg().towPortCharges || {})[x]) || { dues: 0, pilot: 0, agency: 0, berthDay: 0, other: 0 })); }); editor($i('p-' + PG)); };
  window.twTowProfSave = function () { if (!CUR.vessel) return; var c = cfg(); c.towProfile = c.towProfile || {}; c.towProfile[CUR.vessel] = Object.assign({}, CUR.prof, { src: 'saved for this tug' }); save('🪝 Towing numbers saved for ' + ((L('vessels').filter(function (v) { return v.id === CUR.vessel; })[0] || {}).name || 'tug')); toast('💾 Saved for this tug', 'var(--ok)'); };
  window.twTowDist = function (i, quiet) {
    var l = CUR.legs[i]; if (!l || !l.from || !l.to) return quiet ? 0 : uiAlert('Fill From and To first.');
    if (typeof twRouteEngine !== 'function') return uiAlert('The route engine is not available.');
    twRouteEngine(function (N) {
      var norm = function (x) { return String(x || '').toUpperCase().replace(/\(.*?\)|PORT|HARBOU?R|ANCHORAGE|INNER|OUTER/g, ' ').replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); };
      var find = function (q) { var Q = norm(q), tok = function (s) { return norm(s).split(' '); }; return N.ports.filter(function (p) { return p.id === String(q).toUpperCase().trim(); })[0] || N.ports.filter(function (p) { return norm(p.city) === Q || norm(p.name) === Q; })[0] || N.ports.filter(function (p) { return String(p.name).toUpperCase().indexOf('(' + Q + ')') >= 0; })[0] || N.ports.filter(function (p) { return tok(p.name).indexOf(Q) >= 0 || tok(p.city).indexOf(Q) >= 0; })[0] || N.ports.filter(function (p) { return Q.split(' ').some(function (t) { return t.length >= 4 && (tok(p.name).indexOf(t) >= 0 || tok(p.city).indexOf(t) >= 0); }); })[0]; };
      var a = find(l.from), b = find(l.to);
      if (!a || !b) { if (!quiet) uiAlert('Port not found in NautiQ: ' + (!a ? l.from : l.to) + '. Type the distance yourself.'); return; }
      try { var r = N.calculateSeaRoute(a.id, b.id, { speedKnots: n(l.speed) || 6, vesselDraftM: 4 }); l.dist = r.totalDistanceNM; var el = document.querySelector('[data-p="legs.' + i + '.dist"]'); if (el) el.value = l.dist; paint(); if (!quiet) toast('🧭 ' + a.name + ' → ' + b.name + ': ' + l.dist + ' NM', 'var(--ok)'); } catch (e) { if (!quiet) uiAlert('Could not work out this route.'); }
    });
  };
  window.twTowSave = function () {
    if (!CUR.title) return uiAlert('Give the job a title.');
    var r = calc(CUR); CUR.v = 2; CUR.cost = Math.round(r.cost); CUR.total = Math.round(r.priceEx); CUR.updatedAt = new Date().toISOString(); CUR.by = (window.CU && CU.name) || '';
    var pc = cfg().towPortCharges = cfg().towPortCharges || {}; (CUR.ports || []).forEach(function (x) { if (x.port) pc[String(x.port).toUpperCase()] = { dues: x.dues, pilot: x.pilot, agency: x.agency, berthDay: x.berthDay, other: x.other }; });
    var list = arr('towCalcs'), copy = JSON.parse(JSON.stringify(CUR)); delete copy.fromSheet;
    if (!CUR.id) { CUR.id = copy.id = U(); copy.createdAt = copy.updatedAt; list.push(copy); }
    else { var i = list.map(function (x) { return x && x.id; }).indexOf(CUR.id); if (i >= 0) list[i] = copy; else list.push(copy); }
    save('🪝 Towing job saved: ' + CUR.title + ' — cost ' + inr(r.cost) + ', price ' + inr(r.priceEx)); toast('💾 Saved ✓', 'var(--ok)'); editor($i('p-' + PG));
  };
  window.twTowDel = function () { if (!CUR.id || !confirm('Delete “' + CUR.title + '”? It goes to Recently deleted.')) return; var list = arr('towCalcs'), i = list.map(function (x) { return x && x.id; }).indexOf(CUR.id); if (i >= 0) { try { recordToRecentDeletes('towCalcs', list[i], 'Towing: ' + CUR.title, ''); } catch (e) {} list.splice(i, 1); } save('🪝 Towing job deleted: ' + CUR.title); twTowBack(); };

  /* ═════════════ outputs ═════════════ */
  function head(c) { var co = L('companies').filter(function (x) { return x.id === c.company; })[0]; var h = ''; try { h = co && typeof twLhHeaderHtml === 'function' ? twLhHeaderHtml(co) : ''; } catch (e) {} if (!h && co) { var lh = co.letterheadImage || co.letterhead || ''; h = lh && !/pdf/i.test(lh) ? '<img src="' + E(lh) + '" style="width:100%;max-height:120px;object-fit:contain">' : '<div style="font-size:18pt;font-weight:800">' + E(co.name) + '</div>'; } return { h: h, co: co }; }
  function openDoc(title, body) { var w = window.open('', '_blank'); if (!w) return uiAlert('Allow pop-ups for TugWatch.'); w.document.open(); w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + E(title) + '</title><style>@page{size:A4;margin:13mm}body{font-family:Arial,Helvetica,sans-serif;font-size:10pt;color:#0f172a;margin:0}h1{font-size:15pt;margin:10px 0 4px}h2{font-size:11pt;margin:14px 0 6px;border-bottom:1.5px solid #0b2545;color:#0b2545}table{width:100%;border-collapse:collapse;font-size:9pt}th{background:#0b2545;color:#fff;text-align:left;padding:5px 6px}td{border-bottom:1px solid #e5e7eb;padding:4px 6px}td.r,th.r{text-align:right}.tot td{font-weight:700;border-top:2px solid #0b2545}.big td{font-size:12pt}.muted{color:#64748b;font-size:8.5pt}</style></head><body>' + body + '<script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script></body></html>'); w.document.close(); }
  function T(rows, head2) { return '<table>' + (head2 ? '<tr>' + head2.map(function (h, i) { return '<th' + (i ? ' class="r"' : '') + '>' + h + '</th>'; }).join('') + '</tr>' : '') + rows.map(function (x) { return '<tr' + (x.cls ? ' class="' + x.cls + '"' : '') + '>' + (x.c || x).map(function (v, i) { return '<td' + (i ? ' class="r"' : '') + '>' + v + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>'; }
  window.twTowQuote = function () {
    var c = CUR, r = calc(c), H = head(c), v = L('vessels').filter(function (x) { return x.id === c.vessel; })[0], Pr = c.price || {};
    var tr = [(c.plan || {}).pick, (c.plan || {}).via, (c.plan || {}).drop].filter(Boolean).join(' – ') || route(c);
    var towDays = (r.sea.ph.tow || 0) / 24, stand = has(Pr.standbyRate) ? n(Pr.standbyRate) : Math.round(r.delayDay * (1 + n(Pr.marginPct || 20) / 100) / 1000) * 1000;
    var body = H.h + '<p style="text-align:right">Date: ' + E(fd(c.date)) + '</p>' + (c.client ? '<p>To,<br><b>' + E(c.client) + '</b></p>' : '')
      + '<h1>Quotation — towing ' + E(tr) + '</h1><p>We are pleased to offer our tug' + (v ? ' <b>' + E(v.name) + '</b>' + (v.bp ? ' (' + E(v.bp) + ' T bollard pull' + (v.hp ? ', ' + E(v.hp) + ' HP' : '') + ')' : '') : '') + ' for the towing below.</p>'
      + T([['Tow', E(c.tow || '—')], ['From', E((c.plan || {}).pick || '')], ['To', E((c.plan || {}).drop || '')], ['Towing distance (approx.)', Math.round((r.legs.filter(function (x) { return x.l.phase === 'tow' || x.l.mode === 'tow'; }).reduce(function (a, x) { return a + n(x.l.dist); }, 0))).toLocaleString('en-IN') + ' nautical miles'], ['Towing time (approx.)', r1(towDays || r.days) + ' days at about ' + E((c.plan || {}).towKn || '') + ' knots, weather permitting']])
      + '<h2>Price</h2>' + T([{ c: ['Lump sum for the towing as above', inr(r.priceEx)], cls: 'big tot' }, ['GST @ ' + n(Pr.gstPct) + '%', inr(r.gst)], { c: ['Total', inr(r.total)], cls: 'tot' }])
      + '<h2>Included</h2><ul><li>Tug with its full crew, provisions, fuel and lube oil</li><li>Mobilisation of the tug to ' + E((c.plan || {}).pick || 'the pick-up port') + ' and return after delivery</li>' + (r.riding.n ? '<li>Additional riding crew as required for the tow</li>' : '') + (c.other || []).filter(function (x) { return n(x.amt) > 0; }).map(function (x) { return '<li>' + E(x.k) + '</li>'; }).join('') + (r.portCost ? '<li>Port charges for the tug at the ports above</li>' : '') + '</ul>'
      + '<h2>Conditions</h2><ul><li>Delays beyond our control (weather, port congestion, tow not ready, permissions) charged at ' + inr(stand) + ' per day or part.</li><li>The tow to be seaworthy, with towing arrangement and permissions in order.</li>' + (c.notes ? '<li>' + E(c.notes).replace(/\n/g, '</li><li>') + '</li>' : '') + '<li>This quotation is valid for ' + n(Pr.validity || 15) + ' days.</li></ul>'
      + '<p style="margin-top:36px">For ' + E(H.co ? H.co.name : '') + '<br><br><br>Authorised signatory</p>';
    openDoc('Quotation ' + (c.title || ''), body);
  };
  window.twTowSheet = function () {
    var c = CUR, r = calc(c), H = head(c), P = c.prof, Cr = c.crew;
    var body = H.h + '<h1>Towing costing — ' + E(c.title || '') + '</h1><p class="muted">Internal — not for the client. ' + E(route(c)) + ' · made ' + E(fd(td())) + ' by ' + E((window.CU && CU.name) || '') + ' · diesel ₹' + n(c.fuel.priceL) + '/L · weather margin ' + n(c.weatherPct) + '% · M/E towing ' + n(P.towLph) + ' L/h at ' + n(P.towRefKn) + ' kn, light ' + n(P.lightLph) + ' L/h at ' + n(P.lightRefKn) + ' kn, D.G ' + n(P.dgLph) + ' L/h</p>'
      + '<h2>Legs</h2>' + T(r.legs.map(function (x) { var l = x.l; return [(PH[l.phase] || '') + ' ' + E(l.from) + ' → ' + E(l.to) + ' (' + E((MODES[l.mode] || '').replace(/^\S+\s/, '')) + ')', n(l.dist), n(l.speed), x.lph == null ? E(l.kld) + ' KL/d' : x.lph, r1(x.hours), Math.round(x.meL).toLocaleString('en-IN'), Math.round(x.dgL).toLocaleString('en-IN'), inr(x.cost)]; }).concat([{ c: ['At sea', r.sea.nm, '', '', r1(r.sea.h), Math.round(r.sea.me).toLocaleString('en-IN'), Math.round(r.sea.dg).toLocaleString('en-IN'), inr(r.sea.L * n(c.fuel.priceL))], cls: 'tot' }]), ['Leg', 'NM', 'Kn', 'M/E L/h', 'Hours', 'M/E L', 'D.G L', '₹'])
      + '<h2>Port stays</h2>' + T(r.stays.map(function (x) { return [E(x.s.port) + ' — ' + E(x.s.why || ''), r1(x.h), r1(x.dgH), Math.round(x.dgL).toLocaleString('en-IN'), r1(x.manoH), Math.round(x.meL).toLocaleString('en-IN')]; }), ['Port', 'Hours', 'D.G h', 'D.G L', 'M/E h', 'M/E L'])
      + '<h2>Cost</h2>' + T([['Diesel ' + lit(r.fuelL) + ' (M/E ' + r1(r.meHours) + ' h, D.G ' + r1(r.dgHours) + ' h)', inr(r.fuelCost)], ['Lube oil ' + r1(r.lubeL) + ' L', inr(r.lubeCost)], ['Regular crew (' + n(Cr.regular) + ') ' + r1(r.days) + ' days', inr(r.crewCost)]].concat((Cr.riding || []).map(function (x) { return ['Riding: ' + E(x.role || '') + ' × ' + n(x.n), inr(n(x.n) * (n(x.rate) * (has(x.days) ? n(x.days) : r.days) + n(x.travel)))]; })).concat([['Food (' + (n(Cr.regular) + r.riding.n) + ' people)', inr(r.victual)]]).concat(r.ports.map(function (x) { return ['Port charges ' + E(x.p.port) + (x.days ? ' (' + r1(x.days) + ' d)' : ''), inr(x.cost)]; })).concat(r.other.filter(function (x) { return x.cost; }).map(function (x) { return [E(x.x.k) + (x.x.perDay ? ' (per day)' : ''), inr(x.cost)]; })).concat([['Charter hire ' + r1(r.days) + ' d × ' + inr(r.charterDay), inr(r.charterCost)], ['Tug running cost', inr(r.tugCost)], ['Contingency ' + n(c.contPct) + '%', inr(r.cont)], { c: ['OUR COST', inr(r.cost)], cls: 'tot big' }, ['Per day / per NM', inr(r.perDay) + ' / ' + (r.perNm ? inr(r.perNm) : '—')], ['Each day of delay costs', inr(r.delayDay)], ['Price (before GST)', inr(r.priceEx)], ['Profit', inr(r.profit) + ' (' + r1(r.marginOnPrice) + '% of price)'], ['Break-even day rate', inr(r.breakEvenDay)]]));
    openDoc('Costing ' + (c.title || ''), body);
  };
  window.twTowExcel = function () {
    var c = CUR, r = calc(c), P = c.prof;
    var S1 = [['Towing costing', c.title || ''], ['Client', c.client || ''], ['Route', route(c)], ['Date', c.date || ''], [], ['Diesel ₹/L', n(c.fuel.priceL)], ['Weather margin %', n(c.weatherPct)], ['M/E L/h towing', n(P.towLph), 'at kn', n(P.towRefKn)], ['M/E L/h light', n(P.lightLph), 'at kn', n(P.lightRefKn)], ['D.G L/h', n(P.dgLph)], [], ['Whole job (days)', r2(r.days)], ['M/E hours', r1(r.meHours)], ['D.G hours', r1(r.dgHours)], ['Diesel (L)', Math.round(r.fuelL)], [],
      ['Diesel ₹', Math.round(r.fuelCost)], ['Lube ₹', Math.round(r.lubeCost)], ['Regular crew ₹', Math.round(r.crewCost)], ['Riding crew ₹', Math.round(r.riding.cost)], ['Food ₹', Math.round(r.victual)], ['Port charges ₹', Math.round(r.portCost)], ['Approvals & other ₹', Math.round(r.otherCost)], ['Charter hire ₹ (' + r2(r.days) + ' d × ' + r.charterDay + ')', Math.round(r.charterCost)], ['Tug running cost ₹', Math.round(r.tugCost)], ['Contingency ₹', Math.round(r.cont)], ['OUR COST ₹', Math.round(r.cost)], ['Per day ₹', Math.round(r.perDay)], ['Delay per day ₹', Math.round(r.delayDay)], [], ['Price before GST ₹', Math.round(r.priceEx)], ['Price per day ₹', Math.round(r.priceDay)], ['Profit ₹', Math.round(r.profit)], ['GST ₹', Math.round(r.gst)], ['Client pays ₹', Math.round(r.total)]];
    var S2 = [['Part', 'From', 'To', 'Mode', 'NM', 'Speed kn', 'M/E L/h', 'Hours', 'M/E L', 'D.G L', '₹']].concat(r.legs.map(function (x) { var l = x.l; return [(PH[l.phase] || '').replace(/^\S+\s/, ''), l.from, l.to, (MODES[l.mode] || '').replace(/^\S+\s/, ''), n(l.dist), n(l.speed), x.lph == null ? l.kld + ' KL/d' : x.lph, r2(x.hours), Math.round(x.meL), Math.round(x.dgL), Math.round(x.cost)]; }));
    var S3 = [['Port', 'Why', 'Hours', 'D.G hours', 'D.G L', 'M/E manoeuvring h', 'M/E L']].concat(r.stays.map(function (x) { return [x.s.port, x.s.why || '', r1(x.h), r1(x.dgH), Math.round(x.dgL), r1(x.manoH), Math.round(x.meL)]; }));
    var S4 = [['Cost', 'Amount ₹']].concat(r.ports.map(function (x) { return ['Port charges ' + x.p.port, Math.round(x.cost)]; })).concat(r.other.map(function (x) { return [x.x.k + (x.x.perDay ? ' (per day)' : ''), Math.round(x.cost)]; })).concat((c.crew.riding || []).map(function (x) { return ['Riding crew: ' + (x.role || '') + ' × ' + n(x.n), Math.round(n(x.n) * (n(x.rate) * (has(x.days) ? n(x.days) : r.days) + n(x.travel)))]; }));
    try { var wb = XLSX.utils.book_new(); [['Summary', S1], ['Legs', S2], ['Port stays', S3], ['Costs', S4]].forEach(function (s) { var ws = XLSX.utils.aoa_to_sheet(s[1]); ws['!cols'] = [{ wch: 30 }, { wch: 16 }, { wch: 14 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 12 }]; XLSX.utils.book_append_sheet(wb, ws, s[0]); }); XLSX.writeFile(wb, 'Towing_' + String(c.title || 'costing').replace(/[^\w]+/g, '_').slice(0, 40) + '.xlsx'); } catch (e) { uiAlert('Excel could not be made.'); }
  };

  /* ═════════════ the towage offer (your Coastal Achiever format) ═════════════ */
  var OFF_ACC = [
    ['dues', 'Port dues, pilotage, VTMS / VTS charges for both Tug and Barge at all ports, including inward and outward movements at {pick} and {drop} as well as at any intermediate port of refuge.'],
    ['agency', 'Inward and outward port agency fees for Tug and Barge at {pick}, {drop} and at all other ports — on Charterer’s account.'],
    ['pilottug', 'Pilot tug / escort tug / support tug, if required or directed by Port Authority at any port or during any part of the voyage.'],
    ['spuds', 'Removal of the spuds from the spud wells and their stowage and sea-fastening on deck, including any crane, labour, welding and materials required — and re-installation at destination, if required.', 'spud'],
    ['lashing', 'Lashing and sea-fastening of all deck cargo ({cargo}), including materials and labour.', 'cargo'],
    ['survey', 'MMD / IRS / Class survey inspection of the Barge and deck cargo sea-fastening for towing seaworthiness, if required. Cost of any remedial work arising therefrom.'],
    ['plan', 'Preparation and approval of the Towing Plan by IRS or any competent authority (48 hrs minimum required). If commissioned through Tug Owner, cost will be charged extra.'],
    ['refuge', 'All port entry / exit expenses of Tug and Barge in the event of diversion to a port of refuge due to weather, breakdown or emergency.'],
    ['support', 'Cost of any support tug engaged during the voyage due to adverse weather, port requirements or emergency.'],
    ['ins', 'Insurance for the Barge and its deck cargo as per MS Act and statutory requirements. Charterer to confirm adequate P&I / hull cover prior to commencement.'],
    ['docs', 'All statutory documents for the Barge: Registry, Survey Certificate, Stability Booklet, General Arrangement Plan, Insurance Certificate.']
  ];
  var OFF_TERMS = [
    ['detention', 'Turnaround Time & Detention', 'The Tug is allowed {freeWords} free calendar day turnaround at each port (load port {pick} and {drop} / discharge point). If the Tug is detained beyond this free period due to any cause attributable to the Charterer, a detention charge of {det} ({detWords}) per day or part thereof shall be payable by the Charterer on a standby basis, calculated from the expiry of the free period.\n<i>Detention shall apply irrespective of whether the Tug is alongside, at anchor or on standby. Detention charges shall accrue on a pro-rata basis for part days. The Tug Owner shall notify the Charterer in writing when the free period has been consumed.</i>'],
    ['depth', 'Water Depth & Access Limitation', 'The Tug shall not enter any shallow water area, tidal creek, inner channel or port basin where the available draft is less than {depthWords} metres at the lowest low water tide. The Barge / Tow shall be handed over and taken over at a safe deep-water anchorage or designated pilot boarding point where the Tug can always remain afloat.\nThe Charterer is responsible for confirming the approach depth at {pick} and at {drop} in advance. Any lighterage, inland tug or harbour tug required for the final approach shall be on Charterer’s account. If adequate depth is not confirmed in time, the Tug Owner reserves the right to delay mobilisation.'],
    ['spud', 'Spud Barge Management', 'All {spudWords} spuds MUST be removed from the spud wells and stowed flat on deck, properly secured and sea-fastened, prior to commencement of towage and throughout the voyage, as specified in the IRS-approved Towing Plan. No part of any spud shall remain submerged during the tow. If the spuds are not removed and secured as required:\nThe Tug Owner shall not be held responsible for any loss, damage, delay or incident arising from the condition of the Barge. The Tug Owner reserves the right to refuse commencement of towage until the condition is resolved, and any waiting time shall be treated as detention under Clause {cl_detention}. Charterer shall indemnify Tug Owner against any third-party claim arising from an unsecured Barge or spud.', 'spud'],
    ['cargo', 'Deck Cargo & Sea-Fastening', 'The deck cargo ({cargo}{cargoWt}){spudAnd} shall be lashed and sea-fastened by the Charterer to the satisfaction of IRS / an approved marine surveyor prior to commencement of towage. Any crane boom shall be lowered into its rest and secured. The Charterer shall provide stability calculations confirming the Barge’s stability in the towing condition with the deck cargo{spudOnDeck}.\nThe Tug Owner shall not be liable for any shifting, damage or loss of deck cargo{orSpuds}, or for any consequence thereof, during the towage. The Master may refuse to commence or continue towage if the deck cargo is found inadequately secured.', 'cargo'],
    ['weather', 'Weather & Force Majeure', 'This offer and the towing operation are subject at all times to prevailing sea, weather and swell conditions. The Master of the Tug is the sole and final judge of safe weather windows for commencement, continuation and completion of towage.\nIf weather deteriorates during the voyage beyond safe operational limits, towage shall be suspended and the Tug / Barge shall seek shelter at the nearest safe port or anchorage at Charterer’s expense. All port entry / exit charges, agency fees and port dues at any intermediate port of refuge shall be on Charterer’s account. Time lost due to adverse weather shall not be counted as detention against the Tug Owner. In the event of a named cyclone or tropical storm within the operational area, the Tug Owner reserves the right to suspend operations without penalty.'],
    ['prewx', 'Pre-Commencement Weather Assessment', 'If the Tug is mobilised and arrives at the load port or commencement point and weather conditions are assessed by the Master to be unsafe for towage:\n{share}% of the daily detention rate ({shareAmt} per day) shall be payable by the Charterer during the waiting period, the balance being borne by the Tug Owner as a goodwill contribution only, which shall not create any precedent. Once weather permits, towage shall commence immediately without further notice.'],
    ['master', 'Tug Safety & Master’s Authority', 'The Master of the Tug has absolute authority to take any action he deems necessary for the safety of the Tug, her crew, the Barge and the environment at any time during the operation. No instruction from the Charterer or any third party shall override the Master’s safety decisions.\nThe Tug Owner shall not be held liable for any delay, damage or loss arising from a safety decision taken by the Master in good faith. In the event of an emergency, the Master may cast off the towline without prior notice to the Charterer. The Charterer shall ensure the Barge is attended by a qualified person or riding crew capable of communication with the Tug at all times.'],
    ['insurance', 'Insurance Requirements', 'The Charterer shall maintain and produce evidence of the following insurance prior to commencement: Hull & Machinery insurance for the Barge (agreed value not less than market value); insurance for the deck cargo and equipment; P&I Club cover or equivalent third-party liability insurance for the Barge; any statutory insurance required under the MS Act, 1958.\nThe Tug Owner’s own insurance does not cover the Barge{insSpud}, its deck cargo or any third-party liability arising from the Barge.'],
    ['seaworthy', 'Statutory Compliance & Seaworthiness', 'The Charterer warrants that the Barge is in a seaworthy condition, fit for the intended towing operation and in possession of all valid statutory certificates, including but not limited to: IRS or DG Shipping survey certificate; valid Registry Certificate; Stability Booklet and Load Line Certificate (if applicable).\nThe Tug Owner reserves the right to refuse to commence or continue towage of the Barge if found to be unseaworthy or non-compliant.'],
    ['towplan', 'Towing Plan Approval', 'A Towing Plan approved by IRS or an equivalent competent authority is mandatory prior to commencement. Minimum 48 hours is required for towing plan approval from submission of all required documents (Registry Certificate, Survey Certificate, Insurance Certificate, GA Plan, Stability Booklet / Trim & Stability calculations including deck cargo{spudPlan}). If the Towing Plan is to be arranged through the Tug Owner, additional charges will apply and shall be quoted separately.'],
    ['liability', 'Limitation of Tug Owner’s Liability', 'The Tug Owner’s liability in respect of any claim, loss or damage arising out of or in connection with the towage operation under this offer shall be limited to the value of the Charter Hire paid, unless such loss or damage is attributable to the gross negligence or wilful misconduct of the Tug Owner or his employees.\nThe Tug Owner shall not be liable for any consequential, indirect or special damages, nor for any loss arising from a decision taken in the interest of safety of the Tug, crew or environment. The Charterer shall defend, indemnify and hold harmless the Tug Owner against any claim by third parties arising from the condition, loading or navigation of the Barge.'],
    ['law', 'Governing Law & Dispute Resolution', 'This offer and any contract arising therefrom shall be governed by the laws of the Republic of India. Any dispute arising out of or in connection with this contract which cannot be resolved by mutual negotiation within 30 days of written notice shall be referred to arbitration in {arbCity} in accordance with the Arbitration and Conciliation Act, 1996.\nThe arbitration shall be conducted by a sole arbitrator agreed upon by both parties, or in the absence of agreement, appointed by the High Court of {court}. The language of arbitration shall be English.']
  ];
  function offDefaults() {
    var d = cfg().towOfferDefaults || {};
    return Object.assign({ barge: '', bargeType: '', L: '', B: '', D: '', draftF: '', draftA: '', gt: '', nt: '', dwt: '', bargeClass: '', cargo: '', cargoWt: '', spud: false, spudN: 3, spudLen: '', depth: 4, sail: 'TBC', eta: 'TBC', destNote: 'safe deep-water anchorage or designated pilot boarding point, as mutually agreed',
      advPct: 70, leadHrs: 48, freeDays: 1, detention: 200000, wxShare: 50, escPct: 10, validity: 7, arbCity: 'Mumbai', court: 'Bombay', bank: true, sigName: (window.CU && CU.name) || '', sigMob: '', sigEmail: '', off: {} }, d);
  }
  var ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'], TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  function w2(x) { return x < 20 ? ONES[x] : TENS[Math.floor(x / 10)] + (x % 10 ? '-' + ONES[x % 10] : ''); }
  function w3(x) { var h = Math.floor(x / 100), r = x % 100; return (h ? ONES[h] + ' Hundred' + (r ? ' ' : '') : '') + (r ? w2(r) : ''); }
  function words(x) { x = Math.round(x || 0); if (!x) return 'Zero'; var out = [], cr = Math.floor(x / 1e7), lk = Math.floor(x / 1e5) % 100, th = Math.floor(x / 1000) % 100, rest = x % 1000; if (cr) out.push((cr > 99 ? words(cr) : w2(cr)) + ' Crore'); if (lk) out.push(w2(lk) + ' Lakh' + (lk > 1 ? 's' : '')); if (th) out.push(w2(th) + ' Thousand'); if (rest) out.push(w3(rest)); return out.join(' '); }
  window.twWordsINR = words;
  function inrS(x) { return 'INR ' + Math.round(x || 0).toLocaleString('en-IN') + '/-'; }
  function sm(x) { return String(x || '').toUpperCase() === 'TBC' || !x ? '<mark>TBC</mark>' : E(x); }
  function ord(d) { try { var t = new Date(d + 'T00:00:00'), dd = t.getDate(), s = (dd % 10 === 1 && dd !== 11) ? 'st' : (dd % 10 === 2 && dd !== 12) ? 'nd' : (dd % 10 === 3 && dd !== 13) ? 'rd' : 'th'; return dd + '<sup>' + s + '</sup> ' + t.toLocaleString('en-GB', { month: 'long' }) + ' ' + t.getFullYear(); } catch (e) { return fd(d); } }
  function title(s) { return String(s || '').toLowerCase().replace(/\b[a-z]/g, function (m) { return m.toUpperCase(); }); }
  function offOn(O, k, need) { if (need === 'spud' && !O.spud) return false; if (need === 'cargo' && !O.cargo) return false; return O.off[k] !== false; }
  function offerHtml(c) {
    var r = calc(c), H = head(c), O = c.offer, co = H.co || {}, v = L('vessels').filter(function (x) { return x.id === c.vessel; })[0] || {}, pl = c.plan || {};
    var owner = co.name || 'the Tug Owner'; O = Object.assign({}, O, { bargeType: title(O.bargeType) }); var pick = title(pl.pick || (c.legs[0] || {}).from || ''), drop = title(pl.drop || (c.legs.slice(-1)[0] || {}).to || ''), lump = Math.round(r.priceEx), adv = lump * n(O.advPct) / 100, bal = lump - adv;
    var size = [O.L, O.B, O.D].filter(has).length === 3 ? O.L + ' x ' + O.B + ' x ' + O.D : '';
    var V = { pick: pick, drop: drop, cargo: E(O.cargo || ''), cargoWt: has(O.cargoWt) ? ' — approx. ' + E(O.cargoWt) + ' T' : '', spudAnd: O.spud ? ', together with the stowed spuds,' : '', spudOnDeck: O.spud ? ' and spuds on deck' : '', orSpuds: O.spud ? ' or spuds' : '', insSpud: O.spud ? ', its spuds' : '', spudPlan: O.spud ? ' and stowed spuds' : '',
      freeWords: words(n(O.freeDays)).toUpperCase() + ' (' + n(O.freeDays) + ')', det: inrS(O.detention), detWords: 'Rupees ' + words(n(O.detention)), depthWords: words(n(O.depth)).toUpperCase() + ' (' + n(O.depth) + ')', spudWords: words(n(O.spudN)).toUpperCase() + ' (' + n(O.spudN) + ')', share: n(O.wxShare), shareAmt: inrS(n(O.detention) * n(O.wxShare) / 100), arbCity: E(O.arbCity), court: E(O.court) };
    var no = 0, clNo = {}; OFF_TERMS.forEach(function (t) { if (offOn(O, 't_' + t[0], t[3])) clNo[t[0]] = '7.' + (++no); }); V.cl_detention = clNo.detention || '7.1';
    var fill = function (s) { return s.replace(/\{(\w+)\}/g, function (m, k) { return V[k] != null ? V[k] : m; }); };
    var tbl = function (rows) { return '<table class="kv">' + rows.filter(Boolean).map(function (x) { return '<tr><td class="k">' + x[0] + '</td><td>' + x[1] + '</td></tr>'; }).join('') + '</table>'; };
    var bankRows = ''; if (O.bank) { var B = (co.bankAccounts && co.bankAccounts.length ? (co.bankAccounts.filter(function (x) { return x.isPrimary; })[0] || co.bankAccounts[0]) : { bankName: co.bankName, bankAccName: co.bankAccName, bankAccNo: co.bankAccNo, bankIfsc: co.bankIfsc }); if (B && B.bankAccNo) bankRows = 'Beneficiary: ' + E(B.bankAccName || co.name) + ' | Bank: ' + E(B.bankName || '') + ' | Account No: ' + E(B.bankAccNo) + ' | IFSC: ' + E(B.bankIfsc || ''); }
    var sub = 'Towage Offer — ' + E(O.bargeType || 'Barge') + (O.barge ? ' “' + E(title(O.barge)) + '”' : '') + ' from ' + E(pick) + ' to ' + E(drop);
    var h = H.h + '<p>Date: ' + ord(c.date) + '</p>' + (c.client ? '<p>To,<br><b>M/s. ' + E(String(c.client).toUpperCase()) + '</b></p>' : '') + '<p>Dear Sir,</p><p class="sub"><b><u>Subject: ' + sub + '</u></b></p>'
      + '<p>We, ' + E(String(owner).toUpperCase()) + ', are pleased to submit our towage offer for your consideration, in connection with the above-mentioned towing operation of the ' + E(O.bargeType || 'Barge') + (O.barge ? ' “' + E(title(O.barge)) + '”' : '') + ' as per the particulars below. The terms and conditions set out herein are subject to vessel suitability and weather windows at the time of mobilisation.</p>'
      + '<h2>Section 1 — Activity Schedule &amp; Vessel Particulars</h2><p><b>Tug Owner: M/s. ' + E(String(owner).toUpperCase()) + '</b></p>'
      + '<table class="grid"><tr><th>Sr. No.</th><th>Barge / Description</th><th>Towing Tug (Class)</th><th>Tentative Sailing Date</th><th>Tentative ETA — ' + E(drop) + '</th><th>Loading Location</th><th>Size (m) (L x B x D)</th></tr><tr><td>1</td><td><b>' + E(String(O.barge || '').toUpperCase()) + '</b>' + (O.bargeType ? '<br><b>(' + E(O.bargeType) + (O.cargo ? ' with Deck Cargo' : '') + ')</b>' : '') + '</td><td>' + E(v.name ? v.name + ' — ' : '') + E(v.classSociety || v['class'] || 'IRS') + ' Class' + (v.bp ? '<br>' + E(v.bp) + ' T BP' : '') + '</td><td><b>' + sm(O.sail) + '</b></td><td><b>' + sm(O.eta) + '</b></td><td>' + E(pick) + '</td><td>' + E(size) + '</td></tr></table>'
      + '<p><i>Destination: ' + E(String(drop).toUpperCase()) + ' — ' + E(O.destNote || '') + '. Sailing date and ETA shall be confirmed on mutual agreement prior to mobilisation.</i></p>'
      + '<h2>Section 2 — Barge Particulars</h2>' + tbl([['Barge Name', '<b>' + E(String(O.barge || '').toUpperCase()) + '</b>'], O.bargeType && ['Barge Type', E(O.bargeType)], size && ['Size (L x B x D)', E(O.L) + ' m x ' + E(O.B) + ' m x ' + E(O.D) + ' m'], (has(O.draftF) || has(O.draftA)) && ['Towing Draught (Fwd &amp; Aft)', E(O.draftF) + ' m Forward / ' + E(O.draftA || O.draftF) + ' m Aft'], (O.gt || O.nt || O.dwt) && ['GT / NT / DWT', E(O.gt || '—') + ' / ' + E(O.nt || '—') + ' / ' + E(O.dwt || '—')], O.bargeClass && ['Class / Registry', E(O.bargeClass)], O.spud && ['Spuds', E(String(n(O.spudN)).padStart(2, '0')) + ' (' + words(n(O.spudN)) + ') nos.' + (O.spudLen ? ' — ' + E(O.spudLen) + ' m length each' : '')], O.spud && ['Spud Condition During Tow', '<b>All spuds to be removed from the spud wells and stowed / secured on deck prior to towage</b> (no part of any spud to remain submerged). Stowage position and sea-fastening as per IRS-approved Towing Plan.'], O.cargo && ['Cargo / Equipment on Deck', E(O.cargo)], has(O.cargoWt) && ['Approx. Weight of Deck Cargo', E(O.cargoWt) + ' Tonnes']])
      + '<h2>Section 3 — Scope of Work</h2><ul><li>Mobilisation of the nominated ' + E(v.classSociety || 'IRS') + '-classed Tug to ' + E(pick) + ' (loading location).</li><li>Connection of towline and commencement of towage operation of the Barge.</li><li>Safe delivery of the Barge to the agreed arrival point at ' + E(drop) + '.</li><li>Crew, fuel, fresh water, provisions and standard deck equipment for the Tug included.</li></ul><p class="note"><i><b>Important:</b> The Tug shall operate within her natural capacities and capabilities. Operations are subject to prevailing sea and weather conditions at all times. Towing speed and ETA are indicative only and depend on the Barge’s condition, deck load, sea state and weather.</i></p>'
      + '<h2>Section 4 — Charter Hire Rate</h2>' + tbl([['Lump Sum Charter Hire', '<b>' + inrS(lump) + ' (Rupees ' + words(lump) + ' Only) for the towing activity ' + E(pick) + ' to ' + E(drop) + '</b>'], ['GST (' + n((c.price || {}).gstPct) + '%)', 'Payable extra, as applicable under GST law'], ['Rate Includes', 'Tug fuel, fresh water, crew and victualling, standard deck equipment'], ['Rate Excludes', 'All items listed under Charterer’s Account (see Section 6)'], n(O.escPct) && ['Fuel Price Escalation', 'In the event of HSD/LSFO fuel price increase exceeding ' + n(O.escPct) + '% of the prevailing rate at the time of this offer, charter hire shall be revised accordingly by mutual written agreement.']])
      + '<h2>Section 5 — Payment Terms</h2>' + tbl([n(O.advPct) >= 100 ? ['Payment', '100% of lump sum hire (' + inrS(lump) + ') + ' + n((c.price || {}).gstPct) + '% GST, payable prior to mobilisation'] : ['Advance (1st instalment)', n(O.advPct) + '% of lump sum hire (' + inrS(adv) + ') + ' + n((c.price || {}).gstPct) + '% GST, payable prior to mobilisation'], n(O.advPct) < 100 && ['Balance (2nd instalment)', (100 - n(O.advPct)) + '% of lump sum hire (' + inrS(bal) + ') + applicable GST, payable upon commencement of towage (i.e., when towline is connected and Tug begins towing)'], ['Mobilisation Lead Time', n(O.leadHrs) + ' hours minimum after receipt of ' + (n(O.advPct) >= 100 ? 'payment' : n(O.advPct) + '% advance') + ' and all required documents — to arrange crew, fuel, provisions and obtain clearances'], bankRows && ['Bank Details', bankRows]])
      + '<h2>Section 6 — Charterer’s Account (Items Not Included in Hire)</h2><p>The following items shall be arranged or paid exclusively by the Charterer:</p><ul>' + OFF_ACC.filter(function (a) { return offOn(O, 'a_' + a[0], a[2]); }).map(function (a) { return '<li>' + fill(a[1]) + '</li>'; }).join('') + '</ul>'
      + '<h2>Section 7 — Terms &amp; Conditions</h2>' + OFF_TERMS.filter(function (t) { return offOn(O, 't_' + t[0], t[3]); }).map(function (t) { var p = fill(t[2]).split('\n'); return '<h3>' + clNo[t[0]] + ' ' + t[1] + '</h3>' + p.map(function (x) { return '<p>' + x + '</p>'; }).join(''); }).join('')
      + (c.notes ? '<h3>7.' + (no + 1) + ' Special Conditions</h3>' + String(c.notes).split('\n').filter(Boolean).map(function (x) { return '<p>' + E(x) + '</p>'; }).join('') : '')
      + '<h2>Section 8 — Offer Validity</h2><p>This offer is valid for ' + n(O.validity) + ' (' + words(n(O.validity)).toLowerCase() + ') days from the date of issue, subject to the Tug remaining uncommitted during the said period. The Tug Owner reserves the right to withdraw or revise this offer without notice prior to written acceptance.</p><p>Acceptance shall be confirmed by the Charterer in writing (email acceptable).</p>'
      + '<p style="margin-top:22px">For and on behalf of<br><b>' + E(String(owner).toUpperCase()) + '</b></p><p style="margin-top:46px"><b>Authorised Signatory</b><br>' + (O.sigName ? 'Name: ' + E(O.sigName) + '<br>' : '') + (O.sigMob ? 'Mobile: ' + E(O.sigMob) + '<br>' : '') + (O.sigEmail ? 'Email: ' + E(O.sigEmail) : '') + '</p>'
      + '<p class="muted"><i>This document contains the Activity Schedule plus annexures. All pages form an integral part of this Towage Offer. This offer supersedes all prior verbal or written communications on the subject matter.</i></p>';
    return { html: h, sub: sub };
  }
  var OFF_CSS = '@page{size:A4;margin:14mm}body{font-family:Calibri,Arial,Helvetica,sans-serif;font-size:10.5pt;color:#111;line-height:1.4;margin:0}h2{font-size:11.5pt;margin:16px 0 6px;color:#0b2545}h3{font-size:10.5pt;margin:12px 0 4px}p{margin:5px 0}.sub{margin:10px 0}table{width:100%;border-collapse:collapse;margin:6px 0;font-size:9.5pt}table.grid th{background:#0b2545;color:#fff;padding:5px;border:1px solid #0b2545;font-weight:700;text-align:center}table.grid td{border:1px solid #94a3b8;padding:5px;text-align:center;vertical-align:middle}table.kv td{border:1px solid #cbd5e1;padding:5px 7px;vertical-align:top}table.kv td.k{width:28%;font-weight:700;background:#f1f5f9}ul{margin:4px 0 4px 18px;padding:0}li{margin:3px 0}mark{background:#fff59d}.muted{color:#475569;font-size:9pt;margin-top:18px}.note{background:#f8fafc;border-left:3px solid #0b2545;padding:6px 9px}';
  window.twTowOffer = function (word) {
    var c = CUR; if (!c.offer) c.offer = offDefaults();
    if (!c.offer.barge) uiAlert('Tip: fill the barge name in “Towage offer” so the offer reads properly.');
    var o = offerHtml(c), name = 'Towage_Offer_' + String((c.offer.barge || c.title || 'tow') + '_' + ((c.plan || {}).pick || '') + '_to_' + ((c.plan || {}).drop || '')).replace(/[^\w]+/g, '_').replace(/_+/g, '_').slice(0, 70);
    if (word) { var doc = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>' + E(o.sub) + '</title><style>' + OFF_CSS + '</style></head><body>' + o.html + '</body></html>'; var blob = new Blob(['\ufeff', doc], { type: 'application/msword' }), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name + '.doc'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); return; }
    var w = window.open('', '_blank'); if (!w) return uiAlert('Allow pop-ups for TugWatch.'); w.document.open(); w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + E(name) + '</title><style>' + OFF_CSS + '</style></head><body>' + o.html + '<script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script></body></html>'); w.document.close();
  };
  window.twTowOfferDefaults = function () { var O = CUR.offer || {}, keep = {}; ['depth', 'destNote', 'advPct', 'leadHrs', 'freeDays', 'detention', 'wxShare', 'escPct', 'validity', 'arbCity', 'court', 'bank', 'sigName', 'sigMob', 'sigEmail', 'off'].forEach(function (k) { keep[k] = O[k]; }); cfg().towOfferDefaults = keep; save('🪝 Towage offer defaults saved'); toast('💾 These terms will be used for new offers', 'var(--ok)'); };
  function offerBox(c) {
    var O = c.offer || (c.offer = offDefaults()); O.off = O.off || {};
    var ck = function (k, label, need) { var dis = (need === 'spud' && !O.spud) || (need === 'cargo' && !O.cargo); return '<label class="tw-tow-cl' + (dis ? ' dis' : '') + '"><input type="checkbox" data-off="' + k + '"' + (O.off[k] !== false ? ' checked' : '') + (dis ? ' disabled' : '') + '> ' + label + (dis ? ' <small>(' + (need === 'spud' ? 'spud barge only' : 'needs deck cargo') + ')</small>' : '') + '</label>'; };
    return '<div class="tw-tow-sub">Barge</div><div class="tw-tow-g4">' + fg('Barge name', inp('offer.barge', O.barge, 'up', ' placeholder="COASTAL ACHIEVER"')) + fg('Barge type', inp('offer.bargeType', O.bargeType, '', ' data-nocaps list="tw-tow-bt" placeholder="Spud Barge"')) + fg('Size L × B × D (m)', '<span class="tw-tow-3">' + inp('offer.L', O.L, 'num', ' placeholder="L"') + inp('offer.B', O.B, 'num', ' placeholder="B"') + inp('offer.D', O.D, 'num', ' placeholder="D"') + '</span>') + fg('Towing draught fwd / aft (m)', '<span class="tw-tow-3 two">' + inp('offer.draftF', O.draftF, 'num', ' placeholder="Fwd"') + inp('offer.draftA', O.draftA, 'num', ' placeholder="Aft"') + '</span>')
      + fg('GT / NT / DWT', '<span class="tw-tow-3">' + inp('offer.gt', O.gt, 'num', ' placeholder="GT"') + inp('offer.nt', O.nt, 'num', ' placeholder="NT"') + inp('offer.dwt', O.dwt, 'num', ' placeholder="DWT"') + '</span>') + fg('Class / registry', inp('offer.bargeClass', O.bargeClass, '', ' placeholder="IRS / MMD"')) + fg('Tentative sailing date', inp('offer.sail', O.sail)) + fg('Tentative ETA', inp('offer.eta', O.eta)) + '</div>'
      + fg('Destination detail', inp('offer.destNote', O.destNote, '', ' data-nocaps'))
      + '<datalist id="tw-tow-bt">' + ['Spud Barge', 'Flat Top Barge', 'Deck Cargo Barge', 'Dumb Barge', 'Crane Barge', 'Hopper Barge', 'Pontoon', 'Accommodation Barge', 'Dredger'].map(function (x) { return '<option value="' + x + '">'; }).join('') + '</datalist>'
      + '<div class="tw-tow-sub">Deck cargo &amp; spuds</div><div class="tw-tow-g4">' + fg('Cargo / equipment on deck', inp('offer.cargo', O.cargo, '', ' data-nocaps placeholder="Crane, Backhoe and Storage Container"'), 'span2') + fg('Approx. weight (T)', inp('offer.cargoWt', O.cargoWt, 'num')) + '<label class="tw-tow-pd big"><input type="checkbox" data-p="offer.spud"' + (O.spud ? ' checked' : '') + '> Spud barge</label>' + (O.spud ? fg('No. of spuds', inp('offer.spudN', O.spudN, 'num')) + fg('Spud length (m)', inp('offer.spudLen', O.spudLen, 'num')) : '') + fg('Min. water depth for the tug (m)', inp('offer.depth', O.depth, 'num')) + '</div>'
      + '<div class="tw-tow-sub">Payment, detention &amp; validity</div><div class="tw-tow-g4">' + fg('Advance before mobilisation (%)', inp('offer.advPct', O.advPct, 'num')) + fg('Mobilisation lead time (h)', inp('offer.leadHrs', O.leadHrs, 'num')) + fg('Free days at each port', inp('offer.freeDays', O.freeDays, 'num')) + fg('Detention per day (₹)', inp('offer.detention', O.detention, 'num')) + fg('Weather wait — charterer pays (%)', inp('offer.wxShare', O.wxShare, 'num')) + fg('Fuel escalation above (%)', inp('offer.escPct', O.escPct, 'num')) + fg('Offer valid (days)', inp('offer.validity', O.validity, 'num')) + '<label class="tw-tow-pd big"><input type="checkbox" data-p="offer.bank"' + (O.bank ? ' checked' : '') + '> Print bank details</label>'
      + fg('Arbitration at', inp('offer.arbCity', O.arbCity, '', ' data-nocaps')) + fg('High Court of', inp('offer.court', O.court, '', ' data-nocaps')) + '</div>'
      + '<div class="tw-tow-sub">Signatory</div><div class="tw-tow-g4">' + fg('Name', inp('offer.sigName', O.sigName, '', ' data-nocaps')) + fg('Mobile', inp('offer.sigMob', O.sigMob)) + fg('Email', inp('offer.sigEmail', O.sigEmail, '', ' data-nocaps')) + '</div>'
      + '<details class="tw-tow-det"><summary>Choose clauses — Section 6 (charterer’s account) &amp; Section 7 (terms)</summary><div class="tw-tow-cls"><b>Section 6</b>' + OFF_ACC.map(function (a) { return ck('a_' + a[0], a[1].replace(/\{\w+\}/g, '…').slice(0, 70) + '…', a[2]); }).join('') + '<b>Section 7</b>' + OFF_TERMS.map(function (t) { return ck('t_' + t[0], t[1], t[3]); }).join('') + '</div></details>'
      + '<div class="tw-tow-btns"><button class="btn btn-primary" onclick="twTowOffer()">📄 Towage offer (print / PDF)</button><button class="btn btn-outline" onclick="twTowOffer(true)">⬇ Word</button><button class="btn btn-ghost" onclick="twTowQuote()">Short quote</button><button class="btn btn-ghost btn-sm" onclick="twTowOfferDefaults()" title="Payment, detention, validity, clauses and signatory become the default for new offers">⭐ Make these terms my default</button></div>';
  }

  var st = document.createElement('style');
  st.textContent = '.tw-tow{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:14px;align-items:start}.tw-tow-main{display:flex;flex-direction:column;gap:12px;min-width:0}.tw-tow-card{background:var(--bg1,#fff);border:1px solid var(--b1);border-radius:16px;padding:12px 14px}.tw-tow-side{position:sticky;top:58px;align-self:start;max-height:calc(100vh - 170px);overflow:auto;border-radius:16px}.tw-tow-side .tw-tow-card{box-shadow:0 6px 20px rgba(15,23,42,.08)}.tw-tow-chx{grid-column:span 3;font-size:12.5px;align-self:center}'
    + '.tw-tow-h{font-weight:800;font-size:13.5px;margin-bottom:8px;display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.tw-tow-h i{font-style:normal;flex:none;background:#1877f2;color:#fff;border-radius:50%;width:22px;height:22px;display:inline-flex;align-items:center;justify-content:center;font-size:12px}.tw-tow-h span{font-weight:500;font-size:11.5px;color:var(--t3)}'
    + '.tw-tow-g4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;align-items:end}.tw-tow-g4 .fg{margin:0}.tw-tow-g4 .fl small{font-weight:500;color:var(--t3)}.tw-tow-sub{font-size:12px;font-weight:700;color:var(--t3);margin:10px 0 4px}.tw-tow-note{background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:8px 12px;margin-bottom:10px;font-size:12.5px}.tw-tow-hint{font-size:11.5px;color:var(--t3)}'
    + '.tw-tow-plan{display:grid;grid-template-columns:1fr auto 1fr auto 1fr auto 1fr auto 1fr;gap:6px;align-items:end;margin-bottom:8px}.tw-tow-plan>b{padding-bottom:10px;color:var(--t3)}.tw-tow-plan .fg{margin:0}'
    + '.tw-tow-legs,.tw-tow-tbl{overflow-x:auto}.tw-tow-lh,.tw-tow-leg{display:grid;grid-template-columns:.95fr 1fr 1fr .85fr .95fr .5fr .7fr .6fr .65fr .6fr 26px;gap:5px;align-items:center;min-width:700px}.tw-tow-lh{font-size:11px;font-weight:700;color:var(--t3);padding:0 2px 4px}.tw-tow-leg{margin-bottom:6px}.tw-tow-leg .fi,.tw-tow-tr .fi,.tw-tow-ex .fi{min-height:34px;padding:5px 6px;font-size:12.5px}'
    + '.tw-tow-th,.tw-tow-tr{display:grid;gap:5px;align-items:center;margin-bottom:5px}.tw-tow-th{font-size:11px;font-weight:700;color:var(--t3)}.tw-tow-th.s,.tw-tow-tr.s{grid-template-columns:1fr 2fr .6fr .8fr 26px}.tw-tow-th.r,.tw-tow-tr.r{grid-template-columns:2fr .5fr .9fr .9fr .9fr 26px}.tw-tow-th.p,.tw-tow-tr.p{grid-template-columns:1.2fr .8fr .8fr .8fr .9fr .8fr .9fr 26px;min-width:620px}'
    + '.tw-tow-nm{display:flex;gap:2px}.tw-tow-nm .fi{min-width:0}.tw-tow-auto{border:1px solid var(--b2);background:var(--s2,#f1f5f9);border-radius:8px;cursor:pointer;padding:0 5px}.tw-tow-o{font-size:12px;text-align:right;white-space:nowrap}.tw-tow-na{color:var(--t3);text-align:center;font-size:11.5px}'
    + '.tw-tow-ex{display:grid;grid-template-columns:1fr 130px 80px 100px 26px;gap:6px;align-items:center;margin-bottom:5px}.tw-tow-pd{display:flex;gap:4px;align-items:center;font-size:12px;white-space:nowrap}.tw-tow-btns{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}'
    + '.tw-tow-cks{grid-column:span 2;display:flex;flex-direction:column;gap:4px;padding-bottom:6px}.tw-tow-main,.tw-tow-card{min-width:0}.tw-tow-g4 .fi{width:100%;min-width:0;box-sizing:border-box}.tw-tow-mini{display:none}'
    + '.tw-tow-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}.tw-tow-3.two{grid-template-columns:1fr 1fr}.tw-tow-g4 .span2{grid-column:span 2}.tw-tow-pd.big{font-size:13px;padding-bottom:10px;font-weight:600}.tw-tow-det{margin:10px 0;border:1px solid var(--b1);border-radius:12px;padding:8px 12px}.tw-tow-det summary{cursor:pointer;font-weight:700;font-size:13px}.tw-tow-cls{display:flex;flex-direction:column;gap:4px;margin-top:8px;font-size:12.5px}.tw-tow-cls b{margin-top:6px}.tw-tow-cl{display:flex;gap:6px;align-items:flex-start}.tw-tow-cl.dis{opacity:.5}'
    + '.tw-tow-meth{display:flex;flex-wrap:wrap;gap:6px 16px;margin-bottom:10px;font-size:13px}.tw-tow-meth label{display:flex;gap:6px;align-items:center;cursor:pointer}'
    + '.tw-tow-r{display:flex;justify-content:space-between;gap:10px;font-size:12.5px;padding:3px 0}.tw-tow-r span{color:var(--t3)}.tw-tow-r.b b{font-weight:800}.tw-tow-r.big{font-size:14px;padding:8px 0}.tw-tow-r.big b{font-size:19px;color:var(--accent,#1877f2)}.tw-tow-sep{border-top:1px dashed var(--b2);margin:6px 0}'
    + '.tw-tow-list{width:100%;border-collapse:collapse;font-size:12.5px}.tw-tow-list th,.tw-tow-list td{text-align:left;padding:8px;border-bottom:1px solid var(--b1);vertical-align:top}.tw-tow-list tbody tr{cursor:pointer}.tw-tow-list tbody tr:hover{background:var(--s2,#f1f5f9)}.tw-tow-list small{color:var(--t3)}'
    + '.tw-tow-st{font-size:11px;font-weight:700;border-radius:999px;padding:2px 8px;background:#f1f5f9}.tw-tow-st.sent{background:#dbeafe;color:#1d4ed8}.tw-tow-st.won{background:#dcfce7;color:#15803d}.tw-tow-st.lost{background:#fee2e2;color:#b91c1c}'
    + '@media(max-width:600px){.tw-tow-ex{grid-template-columns:minmax(0,1fr) 90px 26px}.tw-tow-ex .tw-tow-pd{grid-column:1}.tw-tow-ex .tw-tow-o{grid-column:2}.tw-tow-ex .fi{min-width:0}.tw-tow-cks{grid-column:span 1}}'
    + '@media(max-width:1100px){.tw-tow-mini{display:flex;position:sticky;top:0;z-index:5;gap:10px;flex-wrap:wrap;justify-content:space-between;background:#0b2545;color:#fff;border-radius:12px;padding:7px 12px;margin-bottom:8px;font-size:12px}.tw-tow-mini b{color:#fff}.tw-tow{grid-template-columns:minmax(0,1fr)}.tw-tow-side{position:static;max-height:none}.tw-tow-chx{grid-column:span 2}.tw-tow-g4{grid-template-columns:1fr 1fr}.tw-tow-plan{grid-template-columns:1fr 1fr}.tw-tow-plan>b{display:none}}'
    + '[data-theme=dark] .tw-tow-card{background:#111827;border-color:#1f2937}[data-theme=dark] .tw-tow-note{background:#2a2108;border-color:#78350f;color:#fcd34d}';
  document.head.appendChild(st);
})();
