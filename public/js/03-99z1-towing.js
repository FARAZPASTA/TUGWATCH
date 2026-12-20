/* ═══════════════════════════════════════════════════════════════════════
   9.95.0 — Towing calculator (Master & admins only)
   Built from "Towing Calculation April 2025.xls", with more:
   • Legs: from → to (distance filled in by NautiQ's sea-route engine),
     Towing / Light run / Standby, speed, consumption KL per day
     → hours, days, KL, ₹  (same formulas as the sheet)
   • Weather margin on sea time, port / waiting days, auxiliary fuel
   • Charter hire per day × all days, extras (towing plan, IRS permission,
     agency, manning, insurance …), margin %, GST
   • Saved calculations, duplicate / compare, Excel in the sheet's layout,
     client quotation on letterhead, internal working sheet
   • Your two April 2025 examples ready to load (numbers match the sheet)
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
  function inr(x) { var neg = x < 0; x = Math.abs(Math.round(x || 0)); return (neg ? '−' : '') + '₹ ' + x.toLocaleString('en-IN'); }
  function r2(x) { return Math.round((x || 0) * 100) / 100; }
  function save(what) { try { saveDB(); } catch (e) {} try { TWSync.syncNow(['towCalcs']); } catch (e) {} if (what) try { audit(what, 'var(--accent)'); } catch (e) {} }

  /* ═════════════ the sums (same as the sheet) ═════════════ */
  function calc(c) {
    var M = 1 + n(c.weatherPct) / 100, price = n(c.fuelPrice);
    var legs = (c.legs || []).map(function (l) {
      var dist = n(l.dist), sp = n(l.speed), hrs = l.mode === 'standby' ? n(l.hours) : (sp > 0 ? dist / sp : 0), hrsM = l.mode === 'standby' ? hrs : hrs * M, days = hrsM / 24, kl = days * n(l.kld);
      return { l: l, hours: hrsM, rawHours: hrs, days: days, kl: kl, cost: kl * price };
    });
    var sea = legs.reduce(function (a, x) { a.days += x.days; a.kl += x.kl; a.cost += x.cost; a.nm += n(x.l.dist); return a; }, { days: 0, kl: 0, cost: 0, nm: 0 });
    var portDays = n(c.portDays), auxKl = portDays * n(c.auxKld) + n(c.auxKl), auxCost = auxKl * price;
    var days = sea.days + portDays, hire = days * n(c.hirePerDay);
    var extras = (c.extras || []).reduce(function (s, x) { return s + n(x.amt); }, 0);
    var fuelKl = sea.kl + auxKl, fuelCost = sea.cost + auxCost;
    var sub = fuelCost + hire + extras, margin = sub * n(c.marginPct) / 100, beforeGst = sub + margin, gst = beforeGst * n(c.gstPct) / 100, total = beforeGst + gst;
    return { legs: legs, sea: sea, portDays: portDays, auxKl: auxKl, auxCost: auxCost, days: days, hire: hire, extras: extras, fuelKl: fuelKl, fuelCost: fuelCost, sub: sub, margin: margin, beforeGst: beforeGst, gst: gst, total: total, perNm: sea.nm ? beforeGst / sea.nm : 0, perDay: days ? beforeGst / days : 0 };
  }
  window.twTowCalc = calc;

  /* ═════════════ examples from the April 2025 sheet ═════════════ */
  var EX = {
    kol: { title: 'Mumbai / Kolkata / Mumbai + 4 days', client: '', fuelPrice: 54000, hirePerDay: 110000, weatherPct: 0, portDays: 4, auxKld: 0, auxKl: 3, gstPct: 18, marginPct: 0,
      legs: [{ from: 'MUMBAI', to: 'KOLKATA', mode: 'tow', dist: 1850, speed: 6, kld: 1.6 }, { from: 'KOLKATA', to: 'MUMBAI', mode: 'light', dist: 1850, speed: 4.5, kld: 1.8 }],
      extras: [{ k: 'IRS towing arrangement plan', amt: 25000 }, { k: 'IRS towing permission', amt: 100000 }, { k: 'Port agency, customs, sundries', amt: 400000 }] },
    san: { title: 'Tug 18 T BP — Mumbai / Hazira / Okha / Mumbai', client: 'San Progress', fuelPrice: 90000, hirePerDay: 175000, weatherPct: 0, portDays: 3, auxKld: 0, auxKl: 1.6, gstPct: 18, marginPct: 0, bp: 18,
      legs: [{ from: 'MUMBAI', to: 'HAZIRA', mode: 'tow', dist: 600, speed: 6, kld: 1.4 }, { from: 'HAZIRA', to: 'OKHA', mode: 'tow', dist: 600, speed: 8, kld: 2.2 }, { from: 'OKHA', to: 'MUMBAI', mode: 'light', dist: 0, speed: 2.5, kld: 1.4 }],
      extras: [{ k: 'Towing plan', amt: 100000 }, { k: 'Manning', amt: 0 }] }
  };
  var EXTRAS0 = ['Towing arrangement plan approval (IRS)', 'Towing permission (DG / IRS)', 'Port agency, customs, sundries', 'Extra manning / riding crew', 'Tow insurance', 'Pilotage & port dues', 'Miscellaneous'];
  function blank() {
    var last = L('towCalcs').slice(-1)[0] || {};
    return { id: '', title: '', client: '', date: td(), status: 'Draft', vessel: '', company: '', fuelPrice: last.fuelPrice || 90000, hirePerDay: last.hirePerDay || 150000, weatherPct: 10, portDays: 2, auxKld: 0.5, auxKl: 0, gstPct: 18, marginPct: 0,
      legs: [{ from: '', to: '', mode: 'tow', dist: '', speed: 6, kld: 1.6 }], extras: EXTRAS0.slice(0, 3).map(function (k) { return { k: k, amt: 0 }; }), notes: '', validity: 15 };
  }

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
      try { if (typeof SYSTEM_SEARCH_PAGES !== 'undefined') SYSTEM_SEARCH_PAGES.push({ name: 'Towing calculator', keywords: 'towing tow calculation quote estimate charter hire fuel tow plan lumpsum', icon: '🪝', page: PG, sub: 'Towing calculator' }); } catch (e) {}
    }, 900);
  })();
  /* staff never get the page, even with a direct link */
  (function () { var t = setInterval(function () { if (typeof window.canAccessPage !== 'function' || window.canAccessPage.__tow) return; clearInterval(t); var o = window.canAccessPage; var w = function (pg) { if (pg === PG) return boss(); return o.apply(this, arguments); }; w.__tow = 1; window.canAccessPage = w; try { canAccessPage = w; } catch (e) {} }, 700); })();

  var CUR = null, VIEW = 'list';
  window.twRenderTowing = function () {
    var p = $i('p-' + PG); if (!p) return;
    if (!boss()) { p.innerHTML = '<div class="empty" style="padding:50px">🔒 The towing calculator is only for the Master and admins.</div>'; return; }
    if (VIEW === 'edit' && CUR) return editor(p);
    var C = L('towCalcs').slice().sort(function (a, b) { return String(b.date || '') < String(a.date || '') ? -1 : 1; });
    p.innerHTML = '<div class="page-hdr" style="flex-wrap:wrap;gap:8px"><div><div class="page-hdr-title">🪝 Towing calculator</div><div style="font-size:12px;color:var(--t3)">Distance, fuel, charter hire, extras and GST — a lump sum you can quote. Only the Master and admins see this page.</div></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-primary" onclick="twTowNew()">＋ New calculation</button><button class="btn btn-outline" onclick="twTowExample(\'kol\')">📄 Example: Mumbai–Kolkata</button><button class="btn btn-outline" onclick="twTowExample(\'san\')">📄 Example: 18 T BP Hazira–Okha</button></div></div>'
      + (C.length ? '<table class="tw-tow-list"><thead><tr><th>Date</th><th>Job</th><th>Client</th><th>Tug</th><th>Days</th><th>Fuel KL</th><th>Lump sum (+GST)</th><th>Status</th><th></th></tr></thead><tbody>' + C.map(function (c) { var r = calc(c), v = L('vessels').filter(function (x) { return x.id === c.vessel; })[0]; return '<tr onclick="twTowOpen(\'' + c.id + '\')"><td>' + E(fd(c.date)) + '</td><td><b>' + E(c.title || '—') + '</b><br><small>' + E((c.legs || []).map(function (l) { return l.from; }).concat([(c.legs || []).slice(-1)[0] ? c.legs.slice(-1)[0].to : '']).filter(Boolean).join(' → ')) + '</small></td><td>' + E(c.client || '') + '</td><td>' + E(v ? v.name : '') + '</td><td>' + r2(r.days) + '</td><td>' + r2(r.fuelKl) + '</td><td><b>' + inr(r.beforeGst) + '</b><br><small>' + inr(r.total) + ' with GST</small></td><td><span class="tw-tow-st ' + E(String(c.status || '').toLowerCase()) + '">' + E(c.status || 'Draft') + '</span></td><td><button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();twTowDup(\'' + c.id + '\')" title="Copy as a new scenario">⧉</button></td></tr>'; }).join('') + '</tbody></table>'
        : '<div class="empty" style="padding:40px">No calculations yet. Start a new one, or load one of the examples from your April 2025 sheet.</div>');
  };
  window.twTowNew = function () { CUR = blank(); VIEW = 'edit'; twRenderTowing(); };
  window.twTowExample = function (k) { var x = JSON.parse(JSON.stringify(EX[k])); CUR = Object.assign(blank(), x, { id: '', date: td(), status: 'Draft' }); VIEW = 'edit'; twRenderTowing(); };
  window.twTowOpen = function (id) { var c = L('towCalcs').filter(function (x) { return x.id === id; })[0]; if (!c) return; CUR = JSON.parse(JSON.stringify(c)); VIEW = 'edit'; twRenderTowing(); };
  window.twTowDup = function (id) { var c = L('towCalcs').filter(function (x) { return x.id === id; })[0]; if (!c) return; CUR = JSON.parse(JSON.stringify(c)); CUR.id = ''; CUR.title = (CUR.title || '') + ' (copy)'; CUR.status = 'Draft'; CUR.date = td(); VIEW = 'edit'; twRenderTowing(); };
  window.twTowBack = function () { VIEW = 'list'; CUR = null; twRenderTowing(); };

  /* ═════════════ editor ═════════════ */
  var MODES = { tow: '🪝 Tow', light: '⛴ Light', standby: '⏸ Standby' };
  function inp(path, v, cls, extra) { return '<input class="fi ' + (cls || '') + '" data-p="' + path + '" value="' + E(v == null ? '' : v) + '"' + (extra || '') + '>'; }
  function editor(p) {
    var c = CUR, V = L('vessels'), C = L('companies');
    p.innerHTML = '<div class="page-hdr" style="flex-wrap:wrap;gap:8px"><div style="display:flex;align-items:center;gap:8px"><button class="btn btn-ghost btn-sm" onclick="twTowBack()">← All</button><div class="page-hdr-title">🪝 ' + E(c.title || 'New towing calculation') + '</div></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-primary" onclick="twTowSave()">💾 Save</button><button class="btn btn-outline" onclick="twTowQuote()">📄 Quotation</button><button class="btn btn-outline" onclick="twTowSheet()">🧾 Working sheet</button><button class="btn btn-outline" onclick="twTowExcel()">⬇ Excel</button>' + (c.id ? '<button class="btn btn-ghost" onclick="twTowDel()">🗑</button>' : '') + '</div></div>'
      + '<div class="tw-tow">'
      + '<div class="tw-tow-main">'
      + '<div class="tw-tow-card"><div class="tw-tow-h">Job</div><div class="tw-tow-g4">'
      + '<div class="fg"><label class="fl">Job / title</label>' + inp('title', c.title, '', ' placeholder="e.g. Tow barge Kandla to Mumbai"') + '</div>'
      + '<div class="fg"><label class="fl">Client</label>' + inp('client', c.client) + '</div>'
      + '<div class="fg"><label class="fl">Tug</label><select class="fi" data-p="vessel"><option value="">—</option>' + V.map(function (v) { return '<option value="' + E(v.id) + '"' + (v.id === c.vessel ? ' selected' : '') + '>' + E(v.name) + (v.bp ? ' (' + E(v.bp) + ' T BP)' : '') + '</option>'; }).join('') + '</select></div>'
      + '<div class="fg"><label class="fl">Quote from (letterhead)</label><select class="fi" data-p="company"><option value="">—</option>' + C.map(function (x) { return '<option value="' + E(x.id) + '"' + (x.id === c.company ? ' selected' : '') + '>' + E(x.name) + '</option>'; }).join('') + '</select></div>'
      + '<div class="fg"><label class="fl">Date</label>' + inp('date', c.date, '', ' type="date"') + '</div>'
      + '<div class="fg"><label class="fl">Status</label><select class="fi" data-p="status">' + ['Draft', 'Sent', 'Won', 'Lost'].map(function (s) { return '<option' + (s === c.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>'
      + '<div class="fg"><label class="fl">Tow (what is towed)</label>' + inp('tow', c.tow, '', ' placeholder="e.g. Dumb barge 60 m, 2,500 T"') + '</div>'
      + '<div class="fg"><label class="fl">Quote valid (days)</label>' + inp('validity', c.validity, '', ' type="number"') + '</div></div></div>'

      + '<div class="tw-tow-card"><div class="tw-tow-h">Legs <span>distance comes from NautiQ’s sea routes — you can change it</span></div><div class="tw-tow-legs"><div class="tw-tow-lh"><span>From</span><span>To</span><span>Mode</span><span>NM</span><span>Speed kn</span><span>KL / day</span><span>Hours</span><span>KL</span><span>₹</span><span></span></div>'
      + (c.legs || []).map(function (l, i) { return '<div class="tw-tow-leg" data-i="' + i + '">' + inp('legs.' + i + '.from', l.from, 'up', ' list="tw-tow-pl" placeholder="KANDLA"') + inp('legs.' + i + '.to', l.to, 'up', ' list="tw-tow-pl" placeholder="MUMBAI"') + '<select class="fi" data-p="legs.' + i + '.mode">' + Object.keys(MODES).map(function (k) { return '<option value="' + k + '"' + (k === l.mode ? ' selected' : '') + '>' + MODES[k] + '</option>'; }).join('') + '</select>'
        + (l.mode === 'standby' ? '<span class="tw-tow-na">—</span><span class="tw-tow-na">—</span>' : '<span class="tw-tow-nm">' + inp('legs.' + i + '.dist', l.dist, 'num', ' inputmode="decimal"') + '<button type="button" class="tw-tow-auto" title="Distance from NautiQ" onclick="twTowDist(' + i + ')">🧭</button></span>' + inp('legs.' + i + '.speed', l.speed, 'num', ' inputmode="decimal"'))
        + inp('legs.' + i + '.kld', l.kld, 'num', ' inputmode="decimal"')
        + (l.mode === 'standby' ? inp('legs.' + i + '.hours', l.hours, 'num', ' inputmode="decimal" placeholder="hours"') : '<b class="tw-tow-o" data-o="h' + i + '"></b>')
        + '<b class="tw-tow-o" data-o="k' + i + '"></b><b class="tw-tow-o" data-o="c' + i + '"></b><button type="button" class="btn btn-ghost btn-sm" onclick="twTowLeg(\'del\',' + i + ')">✕</button></div>'; }).join('')
      + '</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button class="btn btn-outline btn-sm" onclick="twTowLeg(\'add\')">＋ Leg</button><button class="btn btn-outline btn-sm" onclick="twTowLeg(\'ret\')">↩ Add return trip</button><button class="btn btn-outline btn-sm" onclick="twTowLeg(\'auto\')">🧭 Fill all distances</button></div></div>'

      + '<div class="tw-tow-card"><div class="tw-tow-h">Rates & time</div><div class="tw-tow-g4">'
      + '<div class="fg"><label class="fl">Diesel price (₹ per KL)</label>' + inp('fuelPrice', c.fuelPrice, 'num') + '</div>'
      + '<div class="fg"><label class="fl">Charter hire (₹ per day)</label>' + inp('hirePerDay', c.hirePerDay, 'num') + '</div>'
      + '<div class="fg"><label class="fl">Weather margin on sea time (%)</label>' + inp('weatherPct', c.weatherPct, 'num') + '</div>'
      + '<div class="fg"><label class="fl">Days at port / waiting</label>' + inp('portDays', c.portDays, 'num') + '</div>'
      + '<div class="fg"><label class="fl">Aux fuel at port (KL per day)</label>' + inp('auxKld', c.auxKld, 'num') + '</div>'
      + '<div class="fg"><label class="fl">Aux fuel lump sum (KL)</label>' + inp('auxKl', c.auxKl, 'num') + '</div>'
      + '<div class="fg"><label class="fl">Margin / profit (%)</label>' + inp('marginPct', c.marginPct, 'num') + '</div>'
      + '<div class="fg"><label class="fl">GST (%)</label>' + inp('gstPct', c.gstPct, 'num') + '</div></div></div>'

      + '<div class="tw-tow-card"><div class="tw-tow-h">Extras</div>' + (c.extras || []).map(function (x, i) { return '<div class="tw-tow-ex">' + inp('extras.' + i + '.k', x.k, '', ' list="tw-tow-xl"') + inp('extras.' + i + '.amt', x.amt, 'num', ' inputmode="decimal" placeholder="₹"') + '<button type="button" class="btn btn-ghost btn-sm" onclick="twTowEx(\'del\',' + i + ')">✕</button></div>'; }).join('')
      + '<button class="btn btn-outline btn-sm" onclick="twTowEx(\'add\')">＋ Extra</button><datalist id="tw-tow-xl">' + EXTRAS0.map(function (k) { return '<option value="' + E(k) + '">'; }).join('') + '</datalist></div>'
      + '<div class="tw-tow-card"><div class="tw-tow-h">Notes for the quotation</div><textarea class="fi" data-p="notes" data-nocaps rows="3" placeholder="e.g. Towing gear, bridle and towline by owner of tow. Delay beyond our control charged at the daily hire rate.">' + E(c.notes || '') + '</textarea></div>'
      + '</div>'
      + '<div class="tw-tow-side" id="tw-tow-tot"></div></div>'
      + '<datalist id="tw-tow-pl"></datalist>';
    fillPorts(); bind(p); paint();
  }
  function fillPorts() { var dl = $i('tw-tow-pl'); if (!dl) return; var s = {}; L('portCalls').forEach(function (x) { if (x.port) s[String(x.port).toUpperCase()] = 1; }); ['KANDLA', 'MUNDRA', 'TUNA', 'NAVLAKHI', 'BEDI', 'SIKKA', 'VADINAR', 'OKHA', 'PORBANDAR', 'VERAVAL', 'PIPAVAV', 'BHAVNAGAR', 'ALANG', 'DAHEJ', 'HAZIRA', 'MUMBAI', 'JNPT', 'GOA', 'MANGALORE', 'KOCHI', 'TUTICORIN', 'CHENNAI', 'VIZAG', 'PARADIP', 'HALDIA', 'KOLKATA'].forEach(function (x) { s[x] = 1; }); dl.innerHTML = Object.keys(s).sort().map(function (x) { return '<option value="' + E(x) + '">'; }).join(''); }
  function setPath(o, path, v) { var k = path.split('.'), x = o; for (var i = 0; i < k.length - 1; i++) x = x[k[i]]; x[k[k.length - 1]] = v; }
  function bind(p) {
    [].forEach.call(p.querySelectorAll('[data-p]'), function (el) {
      var ev = el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(ev, function () {
        var path = el.getAttribute('data-p'), v = el.classList.contains('up') ? el.value.toUpperCase() : el.value; setPath(CUR, path, v);
        if (/^vessel$/.test(path)) { var vv = L('vessels').filter(function (x) { return x.id === v; })[0]; if (vv && vv.company && !CUR.company) { CUR.company = vv.company; } }
        if (/\.mode$/.test(path)) { editor(p); return; }
        if (/\.(from|to)$/.test(path)) { clearTimeout(el.__t); el.__t = setTimeout(function () { var i = +path.split('.')[1], l = CUR.legs[i]; if (l.from && l.to && !n(l.dist)) twTowDist(i, true); }, 900); }
        paint();
      });
    });
  }
  function paint() {
    var r = calc(CUR), box = $i('tw-tow-tot'); if (!box) return;
    r.legs.forEach(function (x, i) { var h = document.querySelector('[data-o="h' + i + '"]'), k = document.querySelector('[data-o="k' + i + '"]'), c = document.querySelector('[data-o="c' + i + '"]'); if (h) h.textContent = r2(x.hours) + ' h'; if (k) k.textContent = r2(x.kl); if (c) c.textContent = inr(x.cost); });
    var row = function (a, b, cls) { return '<div class="tw-tow-r ' + (cls || '') + '"><span>' + a + '</span><b>' + b + '</b></div>'; };
    box.innerHTML = '<div class="tw-tow-card sticky"><div class="tw-tow-h">Summary</div>'
      + row('Distance', r.sea.nm.toLocaleString('en-IN') + ' NM')
      + row('At sea' + (n(CUR.weatherPct) ? ' (+' + n(CUR.weatherPct) + '% weather)' : ''), r2(r.sea.days) + ' days')
      + row('At port / waiting', r2(r.portDays) + ' days')
      + row('Total days', r2(r.days) + ' days', 'b')
      + '<div class="tw-tow-sep"></div>'
      + row('Fuel at sea', r2(r.sea.kl) + ' KL · ' + inr(r.sea.cost))
      + row('Aux fuel', r2(r.auxKl) + ' KL · ' + inr(r.auxCost))
      + row('Fuel total', r2(r.fuelKl) + ' KL · ' + inr(r.fuelCost), 'b')
      + row('Charter hire', r2(r.days) + ' d × ' + inr(n(CUR.hirePerDay)) + ' = ' + inr(r.hire))
      + row('Extras', inr(r.extras))
      + '<div class="tw-tow-sep"></div>'
      + row('Cost', inr(r.sub)) + (n(CUR.marginPct) ? row('Margin ' + n(CUR.marginPct) + '%', inr(r.margin)) : '')
      + row('Lump sum', inr(r.beforeGst), 'big')
      + row('GST ' + n(CUR.gstPct) + '%', inr(r.gst)) + row('Total with GST', inr(r.total), 'b')
      + '<div class="tw-tow-sep"></div>'
      + row('Per day', inr(r.perDay)) + row('Per NM', r.perNm ? inr(r.perNm) : '—')
      + '</div>';
  }
  window.twTowLeg = function (what, i) {
    var Lg = CUR.legs = CUR.legs || [];
    if (what === 'add') { var last = Lg[Lg.length - 1] || {}; Lg.push({ from: last.to || '', to: '', mode: 'tow', dist: '', speed: last.speed || 6, kld: last.kld || 1.6 }); }
    else if (what === 'del') Lg.splice(i, 1);
    else if (what === 'ret') { Lg.slice().reverse().forEach(function (l) { if (l.mode === 'standby') return; Lg.push({ from: l.to, to: l.from, mode: 'light', dist: l.dist, speed: Math.max(n(l.speed), 8), kld: Math.max(0.5, r2(n(l.kld) * 0.8)) }); }); toast('↩ Return trip added as a light run (faster, less fuel) — change it if needed', 'var(--accent)'); }
    else if (what === 'auto') { var k = 0; Lg.forEach(function (l, j) { if (l.mode !== 'standby' && l.from && l.to) { twTowDist(j, true); k++; } }); if (!k) return uiAlert('Fill From and To on the legs first.'); }
    editor($i('p-' + PG));
  };
  window.twTowEx = function (what, i) { var X = CUR.extras = CUR.extras || []; if (what === 'add') X.push({ k: '', amt: 0 }); else X.splice(i, 1); editor($i('p-' + PG)); };
  window.twTowDist = function (i, quiet) {
    var l = CUR.legs[i]; if (!l || !l.from || !l.to) return quiet ? 0 : uiAlert('Fill From and To first.');
    if (typeof twRouteEngine !== 'function') return uiAlert('The route engine is not available.');
    twRouteEngine(function (N) {
      var norm = function (x) { return String(x || '').toUpperCase().replace(/\(.*?\)|PORT|HARBOU?R/g, ' ').replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); };
      var find = function (q) { var Q = norm(q), tok = function (s) { return norm(s).split(' '); }; return N.ports.filter(function (p) { return p.id === String(q).toUpperCase().trim(); })[0] || N.ports.filter(function (p) { return norm(p.city) === Q || norm(p.name) === Q; })[0] || N.ports.filter(function (p) { return String(p.name).toUpperCase().indexOf('(' + Q + ')') >= 0; })[0] || N.ports.filter(function (p) { return tok(p.name).indexOf(Q) >= 0 || tok(p.city).indexOf(Q) >= 0; })[0] || N.ports.filter(function (p) { return Q.split(' ').some(function (t) { return t.length >= 4 && (tok(p.name).indexOf(t) >= 0 || tok(p.city).indexOf(t) >= 0); }); })[0]; };
      var a = find(l.from), b = find(l.to);
      if (!a || !b) { if (!quiet) uiAlert('Port not found in NautiQ: ' + (!a ? l.from : l.to) + '. Type the distance yourself.'); return; }
      try { var r = N.calculateSeaRoute(a.id, b.id, { speedKnots: n(l.speed) || 6, vesselDraftM: 4 }); l.dist = r.totalDistanceNM; l.route = a.id + '>' + b.id; var el = document.querySelector('[data-p="legs.' + i + '.dist"]'); if (el) el.value = l.dist; paint(); if (!quiet) toast('🧭 ' + a.name + ' → ' + b.name + ': ' + l.dist + ' NM', 'var(--ok)'); } catch (e) { if (!quiet) uiAlert('Could not work out this route.'); }
    });
  };
  window.twTowSave = function () {
    if (!CUR.title) return uiAlert('Give the job a title.');
    var r = calc(CUR); CUR.total = r2(r.beforeGst); CUR.updatedAt = new Date().toISOString(); CUR.by = (window.CU && CU.name) || '';
    var list = arr('towCalcs');
    if (!CUR.id) { CUR.id = U(); CUR.createdAt = CUR.updatedAt; list.push(JSON.parse(JSON.stringify(CUR))); }
    else { var i = list.map(function (x) { return x && x.id; }).indexOf(CUR.id); if (i >= 0) list[i] = JSON.parse(JSON.stringify(CUR)); else list.push(JSON.parse(JSON.stringify(CUR))); }
    save('🪝 Towing calculation saved: ' + CUR.title + ' — ' + inr(r.beforeGst)); toast('💾 Saved ✓', 'var(--ok)'); editor($i('p-' + PG));
  };
  window.twTowDel = function () { if (!CUR.id || !confirm('Delete “' + CUR.title + '”? It goes to Recently deleted.')) return; var list = arr('towCalcs'), i = list.map(function (x) { return x && x.id; }).indexOf(CUR.id); if (i >= 0) { try { recordToRecentDeletes('towCalcs', list[i], 'Towing: ' + CUR.title, ''); } catch (e) {} list.splice(i, 1); } save('🪝 Towing calculation deleted: ' + CUR.title); twTowBack(); };

  /* ═════════════ outputs ═════════════ */
  function head(c) { var co = L('companies').filter(function (x) { return x.id === c.company; })[0]; var h = ''; try { h = co && typeof twLhHeaderHtml === 'function' ? twLhHeaderHtml(co) : ''; } catch (e) {} if (!h && co) { var lh = co.letterheadImage || co.letterhead || ''; h = lh && !/pdf/i.test(lh) ? '<img src="' + E(lh) + '" style="width:100%;max-height:120px;object-fit:contain">' : '<div style="font-size:18pt;font-weight:800">' + E(co.name) + '</div>'; } return { h: h, co: co }; }
  function openDoc(title, body) { var w = window.open('', '_blank'); if (!w) return uiAlert('Allow pop-ups for TugWatch.'); w.document.open(); w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + E(title) + '</title><style>@page{size:A4;margin:14mm}body{font-family:Arial,Helvetica,sans-serif;font-size:10.5pt;color:#0f172a;margin:0}h1{font-size:15pt;margin:10px 0 4px}h2{font-size:11pt;margin:14px 0 6px;border-bottom:1.5px solid #0b2545;color:#0b2545}table{width:100%;border-collapse:collapse;font-size:9.5pt}th{background:#0b2545;color:#fff;text-align:left;padding:5px 6px}td{border-bottom:1px solid #e5e7eb;padding:5px 6px}td.r,th.r{text-align:right}.tot td{font-weight:700;border-top:2px solid #0b2545}.big td{font-size:12pt}.muted{color:#64748b;font-size:9pt}</style></head><body>' + body + '<script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script></body></html>'); w.document.close(); }
  window.twTowQuote = function () {
    var c = CUR, r = calc(c), H = head(c), v = L('vessels').filter(function (x) { return x.id === c.vessel; })[0];
    var route = (c.legs || []).filter(function (l) { return l.mode !== 'standby'; }).map(function (l) { return l.from; }).concat([(c.legs || []).slice(-1)[0] ? c.legs.slice(-1)[0].to : '']).filter(Boolean).join(' – ');
    var body = H.h + '<p style="text-align:right">Date: ' + E(fd(c.date)) + '</p>' + (c.client ? '<p>To,<br><b>' + E(c.client) + '</b></p>' : '')
      + '<h1>Quotation — towing ' + E(route) + '</h1><p>We are pleased to offer our tug' + (v ? ' <b>' + E(v.name) + '</b>' + (v.bp ? ' (' + E(v.bp) + ' T bollard pull)' : '') : '') + ' for the towing below.</p>'
      + '<table><tr><th>Particular</th><th></th></tr>' + [['Route', route], ['Tow', c.tow || '—'], ['Distance (approx.)', r.sea.nm.toLocaleString('en-IN') + ' nautical miles'], ['Time (approx.)', r2(r.days) + ' days including ' + r2(r.portDays) + ' days at port / waiting']].map(function (x) { return '<tr><td>' + x[0] + '</td><td>' + E(x[1]) + '</td></tr>'; }).join('') + '</table>'
      + '<h2>Price</h2><table><tr class="big tot"><td>Lump sum (all inclusive as below)</td><td class="r">' + inr(r.beforeGst) + '</td></tr><tr><td>GST @ ' + n(c.gstPct) + '%</td><td class="r">' + inr(r.gst) + '</td></tr><tr class="tot"><td>Total</td><td class="r">' + inr(r.total) + '</td></tr></table>'
      + '<h2>Included</h2><ul><li>Tug with crew, fuel and lubes for the voyage</li>' + (c.extras || []).filter(function (x) { return n(x.amt) > 0; }).map(function (x) { return '<li>' + E(x.k) + '</li>'; }).join('') + '</ul>'
      + (c.notes ? '<h2>Terms</h2><p>' + E(c.notes).replace(/\n/g, '<br>') + '</p>' : '')
      + '<p class="muted">This quotation is valid for ' + n(c.validity || 15) + ' days. Distance and time are estimates; delays beyond our control are charged at ' + inr(n(c.hirePerDay)) + ' per day.</p><p style="margin-top:40px">For ' + E(H.co ? H.co.name : '') + '<br><br><br>Authorised signatory</p>';
    openDoc('Quotation ' + (c.title || ''), body);
  };
  window.twTowSheet = function () {
    var c = CUR, r = calc(c), H = head(c);
    var body = H.h + '<h1>Towing working sheet — ' + E(c.title || '') + '</h1><p class="muted">Internal. Made ' + E(fd(td())) + ' by ' + E((window.CU && CU.name) || '') + '. Diesel ' + inr(n(c.fuelPrice)) + ' / KL · hire ' + inr(n(c.hirePerDay)) + ' / day · weather margin ' + n(c.weatherPct) + '%</p>'
      + '<h2>Legs</h2><table><tr><th>From → To</th><th>Mode</th><th class="r">NM</th><th class="r">Speed</th><th class="r">Hours</th><th class="r">Days</th><th class="r">KL/day</th><th class="r">KL</th><th class="r">₹</th></tr>' + r.legs.map(function (x) { var l = x.l; return '<tr><td>' + E(l.from) + ' → ' + E(l.to) + '</td><td>' + E((MODES[l.mode] || '').replace(/^\S+\s/, '')) + '</td><td class="r">' + E(n(l.dist)) + '</td><td class="r">' + E(n(l.speed)) + '</td><td class="r">' + r2(x.hours) + '</td><td class="r">' + r2(x.days) + '</td><td class="r">' + E(n(l.kld)) + '</td><td class="r">' + r2(x.kl) + '</td><td class="r">' + inr(x.cost) + '</td></tr>'; }).join('')
      + '<tr class="tot"><td colspan="2">At sea</td><td class="r">' + r.sea.nm + '</td><td></td><td></td><td class="r">' + r2(r.sea.days) + '</td><td></td><td class="r">' + r2(r.sea.kl) + '</td><td class="r">' + inr(r.sea.cost) + '</td></tr></table>'
      + '<h2>Totals</h2><table>' + [['Port / waiting days', r2(r.portDays)], ['Aux fuel (KL)', r2(r.auxKl) + ' · ' + inr(r.auxCost)], ['Fuel total', r2(r.fuelKl) + ' KL · ' + inr(r.fuelCost)], ['Total days', r2(r.days)], ['Charter hire', inr(r.hire)]].concat((c.extras || []).map(function (x) { return [x.k || 'Extra', inr(n(x.amt))]; })).concat([['Cost', inr(r.sub)], ['Margin ' + n(c.marginPct) + '%', inr(r.margin)], ['Lump sum', inr(r.beforeGst)], ['GST ' + n(c.gstPct) + '%', inr(r.gst)], ['Total with GST', inr(r.total)], ['Per day', inr(r.perDay)], ['Per NM', r.perNm ? inr(r.perNm) : '—']]).map(function (x) { return '<tr><td>' + E(x[0]) + '</td><td class="r">' + E(x[1]) + '</td></tr>'; }).join('') + '</table>';
    openDoc('Working sheet ' + (c.title || ''), body);
  };
  window.twTowExcel = function () {
    var c = CUR, r = calc(c), rows = [['Towing calculation', c.title || ''], ['Client', c.client || ''], ['Date', c.date || ''], [], ['All in Rs.']];
    r.legs.forEach(function (x) { var l = x.l; rows.push([l.from + ' - ' + l.to + ' (' + (MODES[l.mode] || '').replace(/^\S+\s/, '') + ')', '', '', 'KL', '', 'KL']); rows.push(['Dist', 'Speed', 'Duration (Hrs)', 'Consumption', 'Consumed', 'Cost', 'Total']); rows.push([n(l.dist), n(l.speed), r2(x.hours), n(l.kld), r2(x.kl), n(c.fuelPrice), Math.round(x.cost)]); rows.push(['', '', r2(x.days), 'days']); rows.push([]); });
    rows.push(['', '', '', 'Auxiliary', r2(r.auxKl), n(c.fuelPrice), Math.round(r.auxCost)]); rows.push(['', '', '', 'Fuel consumed', r2(r.fuelKl), '', Math.round(r.fuelCost)]); rows.push([]);
    rows.push(['Days consumed', '', '', '', 'Days']); rows.push(['At sea', '', '', '', r2(r.sea.days)]); rows.push(['At port', '', '', '', r2(r.portDays)]); rows.push(['Total', '', '', '', r2(r.days)]); rows.push([]);
    rows.push(['', '', '', 'Time charter', 'per day']); rows.push(['', '', '', 'Total TC hire', n(c.hirePerDay), r2(r.days), Math.round(r.hire)]);
    (c.extras || []).forEach(function (x) { rows.push(['', '', '', x.k, '', '', Math.round(n(x.amt))]); });
    if (n(c.marginPct)) rows.push(['', '', '', 'Margin ' + n(c.marginPct) + '%', '', '', Math.round(r.margin)]);
    rows.push([]); rows.push(['', '', '', '', 'Lumpsum', 'Rs.', Math.round(r.beforeGst)]); rows.push(['', '', '', '', 'GST ' + n(c.gstPct) + '%', '', Math.round(r.gst)]); rows.push(['', '', '', '', 'Total', 'Rs.', Math.round(r.total)]);
    try { var wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(rows); ws['!cols'] = [{ wch: 34 }, { wch: 10 }, { wch: 14 }, { wch: 22 }, { wch: 12 }, { wch: 12 }, { wch: 14 }]; XLSX.utils.book_append_sheet(wb, ws, 'Towing'); XLSX.writeFile(wb, 'Towing_' + String(c.title || 'calculation').replace(/[^\w]+/g, '_').slice(0, 40) + '.xlsx'); } catch (e) { uiAlert('Excel could not be made.'); }
  };

  var st = document.createElement('style');
  st.textContent = '.tw-tow{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:14px;align-items:start}.tw-tow-main{display:flex;flex-direction:column;gap:12px;min-width:0}.tw-tow-card{background:var(--bg1,#fff);border:1px solid var(--b1);border-radius:16px;padding:12px 14px}.tw-tow-card.sticky{position:sticky;top:10px}'
    + '.tw-tow-h{font-weight:800;font-size:13.5px;margin-bottom:8px}.tw-tow-h span{font-weight:500;font-size:11.5px;color:var(--t3);margin-left:6px}.tw-tow-g4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.tw-tow-g4 .fg{margin:0}'
    + '.tw-tow-legs{overflow-x:auto}.tw-tow-lh,.tw-tow-leg{display:grid;grid-template-columns:1.15fr 1.15fr .95fr 1.05fr .6fr .6fr .65fr .55fr .95fr 26px;gap:5px;align-items:center;min-width:600px}.tw-tow-lh{font-size:11px;font-weight:700;color:var(--t3);padding:0 2px 4px}.tw-tow-leg{margin-bottom:6px}.tw-tow-leg .fi{min-height:36px;padding:6px 6px;font-size:12.5px}.tw-tow-leg select.fi{padding-right:2px}'
    + '.tw-tow-nm{display:flex;gap:2px}.tw-tow-nm .fi{min-width:0}.tw-tow-auto{border:1px solid var(--b2);background:var(--s2,#f1f5f9);border-radius:8px;cursor:pointer;padding:0 6px}.tw-tow-o{font-size:12px;text-align:right;white-space:nowrap}.tw-tow-na{color:var(--t3);text-align:center}'
    + '.tw-tow-ex{display:grid;grid-template-columns:1fr 160px 32px;gap:6px;margin-bottom:6px}'
    + '.tw-tow-r{display:flex;justify-content:space-between;gap:10px;font-size:12.5px;padding:4px 0}.tw-tow-r span{color:var(--t3)}.tw-tow-r.b b{font-weight:800}.tw-tow-r.big{font-size:15px;padding:8px 0}.tw-tow-r.big b{font-size:19px;color:var(--accent,#1877f2)}.tw-tow-sep{border-top:1px dashed var(--b2);margin:6px 0}'
    + '.tw-tow-list{width:100%;border-collapse:collapse;font-size:12.5px}.tw-tow-list th,.tw-tow-list td{text-align:left;padding:8px;border-bottom:1px solid var(--b1);vertical-align:top}.tw-tow-list tbody tr{cursor:pointer}.tw-tow-list tbody tr:hover{background:var(--s2,#f1f5f9)}.tw-tow-list small{color:var(--t3)}'
    + '.tw-tow-st{font-size:11px;font-weight:700;border-radius:999px;padding:2px 8px;background:#f1f5f9}.tw-tow-st.sent{background:#dbeafe;color:#1d4ed8}.tw-tow-st.won{background:#dcfce7;color:#15803d}.tw-tow-st.lost{background:#fee2e2;color:#b91c1c}'
    + '@media(max-width:1000px){.tw-tow{grid-template-columns:1fr}.tw-tow-card.sticky{position:static}.tw-tow-g4{grid-template-columns:1fr 1fr}}'
    + '[data-theme=dark] .tw-tow-card{background:#111827;border-color:#1f2937}';
  document.head.appendChild(st);
})();
