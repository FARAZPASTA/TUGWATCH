/* ═══════════════════════════════════════════════════════════════════════
   9.53 — 🧾 Trip Register (freelance / agent trips)
   • Record a trip: tug, date, location (Inner / Outer Anchorage + your own),
     purpose, agent, vessel served, waiting hours, times, remarks.
   • Tug-wise view, one tab per tug; each trip can be printed on its own
     (trip slip) and each tug can be exported on its own.
   • Fuel: the HSD daily log of the same tug on the same day is searched for
     the same vessel name ("Vessel assisted"); its litres are shown, and the
     diesel cost — Master & Admins only.
   • Restrictions (Access → Trip Register):
       View  = see every trip      Add only = record trips, see only their own
       Edit / Delete as ticked     Excel = Master, Admins (unless export is locked),
       staff only when "Open files" is ticked for Trip Register and export is allowed.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var PAGE = 'trip-register';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function todayS() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function fd(d) { try { return d ? fmtDate(d) : '—'; } catch (e) { return d || '—'; } }
  function uidX() { return typeof uid === 'function' ? uid() : '_' + Math.random().toString(36).slice(2, 9); }
  function tugs(keep) { var L = (DB.vessels || []).filter(Boolean), ids = window.twTripVessels ? twTripVessels() : null; return ids ? L.filter(function (v) { return ids.indexOf(v.id) >= 0 || v.id === keep || (Array.isArray(keep) && keep.indexOf(v.id) >= 0); }) : L; }
  function allTugs() { return (DB.vessels || []).filter(Boolean); }
  function vn(id) { var v = allTugs().filter(function (x) { return x.id === id; })[0]; return v ? v.name : (id || '—'); }
  function me() { return String((window.CU && CU.username) || '').toUpperCase(); }
  function boss() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin')); }
  function isMaster() { return !!(window.CU && (CU.role === 'master' || (typeof isTempMaster === 'function' && isTempMaster()))); }
  function rights() {
    if (boss()) return { v: 1, a: 1, e: 1, d: 1, u: 1, f: 1 };
    return (typeof twAccRights === 'function' && twAccRights(PAGE)) || {};
  }
  function canSeeAll() { return !!rights().v; }
  function canExcel() {
    if (isMaster()) return true;
    if (!window.CU) return false;
    if (CU.role === 'admin') return typeof canExportData === 'function' ? !!canExportData() : true;
    var acc = typeof twAccOf === 'function' ? twAccOf() : null;
    return !!(rights().f && !(acc && acc.sens && acc.sens.export === false));
  }
  function list() { if (!Array.isArray(DB.tripRegister)) DB.tripRegister = (DB.tripRegister && typeof DB.tripRegister === 'object' ? Object.keys(DB.tripRegister).map(function (q) { return DB.tripRegister[q]; }).filter(Boolean) : []); return DB.tripRegister; }
  function lists() {
    var c = DB.tripLists && typeof DB.tripLists === 'object' ? DB.tripLists : {};
    return { locations: (Array.isArray(c.locations) && c.locations.length ? c.locations : ['Inner Anchorage', 'Outer Anchorage']).filter(Boolean),
             purposes: (Array.isArray(c.purposes) && c.purposes.length ? c.purposes : ['Berthing', 'Unberthing', 'Shifting', 'Escort', 'Pushing / pulling', 'Standby', 'Crew change / launch', 'Stores / supplies']).filter(Boolean) };
  }
  function visible() {
    var all = list().filter(Boolean);
    return canSeeAll() ? all : all.filter(function (t) { return t.by === me(); });
  }
  function hrs(v) { /* "2:30" or "2.5" → hours */
    v = String(v == null ? '' : v).trim(); if (!v) return 0;
    var m = v.match(/^(\d+):(\d{1,2})$/); if (m) return +m[1] + +m[2] / 60;
    var n = parseFloat(v); return isNaN(n) ? 0 : n;
  }
  function hfmt(h) { if (!h) return '—'; var H = Math.floor(h), M = Math.round((h - H) * 60); if (M === 60) { H++; M = 0; } return H + ':' + (M < 10 ? '0' : '') + M + ' h'; }
  function ocRow(o) {
    var C = (DB.crew || []).filter(function (c) { return c && c.name; }).sort(function (a, b) { return String(a.name) < String(b.name) ? -1 : 1; });
    return '<div class="tr-oc" style="display:grid;grid-template-columns:1.4fr 1.3fr 1fr 28px;gap:6px;margin-bottom:5px"><select class="fi tr-oc-c"><option value="">— crew member —</option>' + C.map(function (c) { return '<option value="' + E(c.id || c.name) + '"' + ((o.cid && (o.cid === c.id || o.cid === c.name)) ? ' selected' : '') + '>' + E(c.name) + ' — ' + E(c.role || c.rank || '') + ' (' + E(vn(c.vessel) || 'no tug') + ')</option>'; }).join('') + '</select>'
      + '<select class="fi tr-oc-a"><option value="join"' + (o.act === 'join' ? ' selected' : '') + '>Joins this tug</option><option value="ashore"' + (o.act === 'ashore' ? ' selected' : '') + '>Goes ashore (leave / sign off)</option><option value="move"' + (o.act === 'move' ? ' selected' : '') + '>Moves to another tug →</option></select>'
      + '<select class="fi tr-oc-to"><option value="">(tug)</option>' + allTugs().map(function (v) { return '<option value="' + E(v.id) + '"' + (o.to === v.id ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select><button type="button" class="btn btn-ghost btn-sm" onclick="this.parentNode.remove()">✕</button></div>';
  }
  window.twTripOcRow = ocRow;
  function crewById(id) { return (DB.crew || []).filter(function (c) { return c && (c.id === id || c.name === id); })[0]; }
  /* L7 · our crew moved on a crew-transfer trip → crew list and crew movements */
  function applyOurCrew(x, old) {
    var done = [], prev = (old && old.ourCrew) || [], key = function (o) { return o.cid + '|' + o.act + '|' + (o.to || ''); }, had = {}; prev.forEach(function (o) { had[key(o)] = 1; });
    DB.crewMovements = DB.crewMovements || [];
    (x.ourCrew || []).forEach(function (o) {
      if (had[key(o)]) return; var m = crewById(o.cid); if (!m) return;
      var to = o.act === 'join' ? x.vid : o.act === 'move' ? o.to : 'ASHORE', from = m.vessel || '';
      if (!to || to === from) return;
      var mv = { id: uidX(), crewName: m.name, crewNo: m.crewno || '', from: from, to: to, date: x.date, reason: 'Crew transfer trip by ' + vn(x.vid) + (x.jetty ? ' (' + x.jetty + ')' : ''), tripId: x.id || '' };
      try { mv = meta(mv); } catch (e) {} DB.crewMovements.push(mv);
      if (to === 'ASHORE') { m.lastAshore = x.date; m.ashoreFrom = from; } else { m.vessel = to; m.lastTransfer = x.date; }
      done.push(m.name + ' → ' + (to === 'ASHORE' ? 'ashore' : vn(to)));
    });
    if (done.length) { try { audit('👷 Crew moved by crew-transfer trip: ' + done.join(', '), 'var(--accent)'); } catch (e) {} try { TWSync.syncNow(['crew', 'crewMovements']); } catch (e) {} }
    return done;
  }
  var CROUTE = ['Vessel → jetty → back to vessel', 'Jetty → vessel → back to jetty', 'Jetty → vessel (one way)', 'Vessel → jetty (one way)', 'Vessel → vessel'];
  function crewTxt(t) { return t.crewT ? (t.crewRoute || 'Crew transfer') + (t.crewPax ? ' · ' + t.crewPax + ' person' + (+t.crewPax === 1 ? '' : 's') : '') + (t.alongside ? ' · went alongside' : '') + (t.jetty ? ' · ' + t.jetty : '') : ''; }
  function shipTxt(t) { return t.sts ? (t.ship1 || '?') + ' ⇄ ' + (t.ship2 || '?') : (t.ship || ''); }
  function agentTxt(t) { return t.sts && t.agent2 && t.agent2 !== t.agent ? (t.agent || '') + ' / ' + t.agent2 : (t.agent || ''); }
  var BILL = { v1: 'Vessel 1 (discharging)', v2: 'Vessel 2 (receiving)', split: 'Split 50 : 50', each: 'Each vessel billed separately' };
  function billTxt(t) { if (!t.sts) return ''; return BILL[t.billTo] || ''; }
  function rs(n) { return n == null ? '—' : '₹ ' + Math.round(n).toLocaleString('en-IN'); }
  function n0(n) { return n == null ? '—' : Math.round(n).toLocaleString('en-IN'); }

  /* ───────────── fuel from the HSD daily log ───────────── */
  function nm(s) { return String(s || '').toUpperCase().replace(/\b(M\.?\s?V|M\.?\s?T|MV|MT|M\/V|M\/T|SS|TUG)\b\.?/g, ' ').replace(/[^A-Z0-9]+/g, ' ').trim(); }
  function same(a, b) { a = nm(a); b = nm(b); if (!a || !b) return false; if (a === b) return true; var s = a.length < b.length ? a : b, l = s === a ? b : a; return s.length >= 4 && (' ' + l + ' ').indexOf(' ' + s + ' ') >= 0; }
  function fuelOf(t) { var r = fuelOf0(t); try { return window.twTripFuelPlus ? twTripFuelPlus(t, r) : r; } catch (e) { return r; } }
  function fuelOf0(t) {
    var C = window.TWFuelCore; if (!C || !t || !t.vid || !t.date) return { how: 'none', note: 'no fuel log' };
    var R; try { R = C.costs(DB.hsd || {}, DB.bunkerReceipts || [], allTugs(), (DB.masterConfig && DB.masterConfig.fuelCost) || {}, t.date, t.date); } catch (e) { return { how: 'none', note: 'fuel log could not be read' }; }
    var jobs = (R.jobs || []).filter(function (j) { return j.vid === t.vid && j.date === t.date; });
    if (!jobs.length) return { how: 'none', note: 'no HSD log for ' + vn(t.vid) + ' on ' + fd(t.date) };
    var names = [t.ship1, t.ship2, t.ship].filter(Boolean);
    var hit = jobs.filter(function (j) { return names.some(function (n) { return same(j.assisted, n); }); });
    var how = 'match', note = 'matched "' + (hit[0] ? hit[0].assisted : '') + '" in the HSD log';
    if (!hit.length) {
      var sameDay = list().filter(function (x) { return x && x.vid === t.vid && x.date === t.date; }).length;
      if (jobs.length === 1 && sameDay <= 1) { hit = jobs; how = 'day'; note = 'only trip that day — whole day\'s fuel'; }
      else return { how: 'nomatch', note: jobs.length + ' HSD entries that day, none for "' + (t.sts ? (t.ship1 || '?') + '" or "' + (t.ship2 || '?') : (t.ship || '?')) + '" (check the "Vessel assisted" name)' };
    }
    var L = 0, c = 0, noRate = false, meH = 0;
    hit.forEach(function (j) { L += j.litres || 0; meH += j.meHrs || 0; if (j.cost == null) noRate = true; else c += j.cost; });
    return { how: how, note: note, litres: L, meHrs: meH, cost: noRate ? null : c, rate: hit[0].rate, noRate: noRate };
  }
  window.twTripFuel = fuelOf;

  /* ───────────── page ───────────── */
  var ST = { tug: 'all', from: '', to: '', q: '' };
  window.twRenderTrips = function () {
    var host = $i('p-' + PAGE); if (!host) return;
    var r = rights();
    if (!r.v && !r.a) { host.innerHTML = '<div class="data-card" style="padding:24px">🔒 You don\'t have access to the Trip Register. Ask the Master to grant it.</div>'; return; }
    if (!ST.from) { var d = new Date(); ST.from = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-01'; ST.to = todayS(); }
    var all = visible().filter(function (t) { return (!ST.from || t.date >= ST.from) && (!ST.to || t.date <= ST.to); });
    if (ST.q) { var q = ST.q.toLowerCase(); all = all.filter(function (t) { return [t.agent, t.agent2, t.ship, t.ship1, t.ship2, t.sts ? 'sts ship to ship' : '', t.location, t.purpose, t.remarks, vn(t.vid)].join(' ').toLowerCase().indexOf(q) >= 0; }); }
    all.sort(function (a, b) { return (b.date + (b.start || '')).localeCompare(a.date + (a.start || '')); });
    var B = boss();
    var withT = all.map(function (t) { return t.vid; }), tabs = [['all', 'All tugs', all.length]].concat(tugs(withT).map(function (v) { return [v.id, v.name, all.filter(function (t) { return t.vid === v.id; }).length]; }));
    var shown = ST.tug === 'all' ? all : all.filter(function (t) { return t.vid === ST.tug; });
    var groups = ST.tug === 'all' ? tugs(withT).map(function (v) { return v.id; }).filter(function (id) { return shown.some(function (t) { return t.vid === id; }); }) : [ST.tug];
    var totW = shown.reduce(function (s, t) { return s + hrs(t.wait); }, 0), totL = 0, totC = 0, anyC = false;
    var F = {}; shown.forEach(function (t) { F[t.id] = fuelOf(t); if (F[t.id].litres) totL += F[t.id].litres; if (F[t.id].cost != null) { totC += F[t.id].cost; anyC = true; } });
    var th = 'style="text-align:left;padding:6px 7px;font-size:11px;color:var(--t3);font-weight:700;white-space:nowrap"', td = 'style="padding:6px 7px;vertical-align:top"', tdn = 'style="padding:6px 7px;vertical-align:top;white-space:nowrap"';
    var table = function (vid) {
      var rows = shown.filter(function (t) { return t.vid === vid; });
      return '<div class="data-card" style="margin-bottom:12px"><div style="display:flex;align-items:center;gap:8px;padding:10px 14px;border-bottom:1px solid var(--b1);flex-wrap:wrap">'
        + '<div style="font-weight:800;font-size:15px">🚢 ' + E(vn(vid)) + '</div><span style="font-size:12px;color:var(--t3)">' + rows.length + ' trip(s) · waiting ' + hfmt(rows.reduce(function (s, t) { return s + hrs(t.wait); }, 0)) + '</span>'
        + (canExcel() ? '<button class="btn btn-outline btn-sm" style="margin-left:auto" onclick="twTripExcel(\'' + vid + '\')">📥 Excel — ' + E(vn(vid)) + '</button>' : '') + '</div>'
        + '<div style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:12.8px"><tr><th ' + th + '>Date</th><th ' + th + '>Time</th><th ' + th + '>Location</th><th ' + th + '>Purpose</th><th ' + th + '>Agent</th><th ' + th + '>Vessel</th><th ' + th + '>Waiting</th><th ' + th + '>HSD used</th>' + (B ? '<th ' + th + '>Diesel cost 🔒</th>' : '') + '<th ' + th + '></th></tr>'
        + rows.map(function (t) {
          var f = F[t.id], fuel = f.litres != null ? '<b>' + n0(f.litres) + ' L</b><div style="font-size:10.5px;color:' + (f.how === 'match' ? 'var(--ok)' : '#b45309') + '">' + E(f.note) + '</div>' : '<span style="font-size:11px;color:var(--t3)">' + E(f.note) + '</span>';
          var cost = B ? '<td ' + td + '>' + (f.litres != null ? (f.cost != null ? '<b>' + rs(f.cost) + '</b><div style="font-size:10.5px;color:var(--t3)">@ ₹' + (f.rate ? f.rate.toFixed(2) : '?') + '/L</div>' : '<span style="font-size:11px;color:#b45309">no diesel rate — add bunker receipts or set a rate in 💰 Fuel cost</span>') : '—') + '</td>' : '';
          var mine = t.by === me(), canE = r.e || (mine && r.a && !t.locked), canD = r.d;
          return '<tr style="border-top:1px solid var(--b1)"><td ' + tdn + '>' + fd(t.date) + '</td><td ' + td + '>' + E((t.start || '') + (t.end ? '–' + t.end : '')) + '</td><td ' + td + '>' + E(t.location) + '</td><td ' + td + '>' + E(t.purpose) + '</td><td ' + td + '><b>' + (agentTxt(t) || t.crewT ? E(agentTxt(t)) : '<span style="color:#b45309;font-weight:700">⚠ agent?</span>') + (t.src === 'daily-report' ? ' <span title="Added from the daily tug report" style="font-size:10px;background:#e0f2fe;color:#075985;border-radius:6px;padding:1px 5px">daily report</span>' : '') + (t.ourCrew && t.ourCrew.length ? ' <span title="Our crew moved" style="font-size:10px;background:#dcfce7;color:#166534;border-radius:6px;padding:1px 5px">👷 ' + t.ourCrew.length + ' of ours</span>' : '') + '</b></td><td ' + td + '>' + (t.sts ? '<span style="display:inline-block;background:#ede9fe;color:#5b21b6;font-size:10px;font-weight:800;border-radius:6px;padding:1px 6px;margin-right:4px">STS</span>' : '') + (t.crewT ? '<span style="display:inline-block;background:#dcfce7;color:#166534;font-size:10px;font-weight:800;border-radius:6px;padding:1px 6px;margin-right:4px">CREW</span>' : '') + (window.twTripBadge ? twTripBadge(t) : '') + E(shipTxt(t)) + (t.crewT ? '<div style="font-size:10.5px;color:var(--t3)">' + E(crewTxt(t)) + (t.crewNames ? ' — ' + E(t.crewNames) : '') + '</div>' : '') + (t.sts && (t.stsStage || billTxt(t)) ? '<div style="font-size:10.5px;color:var(--t3)">' + E([t.stsStage, billTxt(t) ? 'bill: ' + billTxt(t) : ''].filter(Boolean).join(' · ')) + '</div>' : '') + (window.twTripNote ? twTripNote(t) : '') + '</td><td ' + td + '>' + hfmt(hrs(t.wait)) + '</td><td ' + td + '>' + fuel + '</td>' + cost
            + '<td ' + tdn + '><button class="btn btn-ghost btn-sm" title="Trip slip (print / PDF)" onclick="twTripSlip(\'' + t.id + '\')">🖨</button>' + (canE ? '<button class="btn btn-ghost btn-sm" title="Edit" onclick="twTripForm(\'' + t.id + '\')">✏️</button>' : '') + (canD ? '<button class="btn btn-ghost btn-sm" title="Delete" onclick="twTripDel(\'' + t.id + '\')">🗑</button>' : '') + '</td></tr>';
        }).join('') + '</table></div></div>';
    };
    host.innerHTML = '<div class="page-header" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px"><div><div class="page-title" style="font-size:22px;font-weight:800">🧾 Trip Register</div><div style="font-size:12.5px;color:var(--t3)">Tugs provided for freelance trips — agents and others' + (canSeeAll() ? '' : ' · <b>showing only the trips you recorded</b>') + '</div></div>'
      + '<div style="margin-left:auto;display:flex;gap:6px;flex-wrap:wrap">' + (r.a ? '<button class="btn btn-primary" onclick="twTripForm()">＋ Record trip</button>' : '')
      + (canExcel() ? '<button class="btn btn-outline" onclick="twTripExcel()">📥 Excel (tug-wise)</button>' : '')
      + (r.a ? '<button class="btn btn-outline" onclick="twTripImport()">📤 Upload Excel</button>' : '')
      + (B ? '<button class="btn btn-ghost" onclick="twTripLists()">⚙️ Locations & purposes</button>' : '') + '</div></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:end;margin-bottom:10px"><div class="fg" style="margin:0"><label class="fl">From</label><input class="fi" type="date" value="' + ST.from + '" onchange="twTripSet(\'from\',this.value)"></div><div class="fg" style="margin:0"><label class="fl">To</label><input class="fi" type="date" value="' + ST.to + '" onchange="twTripSet(\'to\',this.value)"></div>'
      + '<div class="fg" style="margin:0;flex:1;min-width:180px"><label class="fl">Search agent, vessel, location…</label><input class="fi" value="' + E(ST.q) + '" onchange="twTripSet(\'q\',this.value)"></div></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">' + tabs.map(function (x) { var on = ST.tug === x[0]; return '<button class="btn btn-sm ' + (on ? 'btn-primary' : 'btn-outline') + '" onclick="twTripSet(\'tug\',\'' + x[0] + '\')">' + (x[0] === 'all' ? '' : '🚢 ') + E(x[1]) + ' <span style="opacity:.7">' + x[2] + '</span></button>'; }).join('') + '</div>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-bottom:12px">'
      + [['Trips', shown.length + (shown.some(function (t) { return t.sts || t.crewT; }) ? ' (' + [shown.filter(function (t) { return t.sts; }).length + ' STS', shown.filter(function (t) { return t.crewT; }).length + ' crew'].filter(function (x) { return !/^0 /.test(x); }).join(', ') + ')' : '')], ['Waiting hours', hfmt(totW)], ['HSD used (matched)', n0(totL) + ' L']].concat(B ? [['Diesel cost 🔒', anyC ? rs(totC) : '—']] : []).map(function (k) { return '<div class="data-card" style="padding:10px 12px"><div style="font-size:11px;color:var(--t3)">' + k[0] + '</div><div style="font-size:18px;font-weight:800">' + k[1] + '</div></div>'; }).join('') + '</div>'
      + (window.twTripSmartPanel ? twTripSmartPanel(shown) : '')
      + (shown.length ? groups.map(table).join('') : '<div class="data-card" style="padding:24px;color:var(--t3)">No trips in this period.' + (r.a ? ' Press <b>＋ Record trip</b>.' : '') + '</div>')
      + (B ? '<div style="font-size:11.5px;color:var(--t3);margin-top:6px">🔒 Diesel cost is shown to Master and Admins only. It comes from the HSD daily log of the same tug on the same day where "Vessel assisted" matches the vessel name, at the bunker-receipt rate (or the rate set in 💰 Fuel cost).</div>' : '');
  };
  window.twTripSet = function (k, v) {
    ST[k] = v;
    /* 9.99.86: a From after the To (e.g. 01/09/2027 typed for 2026) showed an empty register — fix it and say so */
    if (ST.from && ST.to && ST.from > ST.to) {
      var f = ST.from, y = +f.slice(0, 4), t = ST.to, fixed = (y - 1) + f.slice(4);
      if (k === 'from' && fixed <= t) { ST.from = fixed; try { toast('📅 From was after To — changed the year to ' + (y - 1), 'var(--warn)'); } catch (e) {} }
      else { ST.from = t; ST.to = f; try { toast('📅 From was after To — swapped the two dates', 'var(--warn)'); } catch (e) {} }
    }
    twRenderTrips();
  };

  /* ───────────── form ───────────── */
  function opts(arr, cur) {
    var a = arr.slice(); if (cur && a.indexOf(cur) < 0) a.unshift(cur);
    return a.map(function (x) { return '<option' + (x === cur ? ' selected' : '') + '>' + E(x) + '</option>'; }).join('') + '<option value="__add">＋ Add new…</option>';
  }
  window.twTripForm = function (id) {
    var r = rights(), t = id ? list().filter(function (x) { return x && x.id === id; })[0] : null;
    if (t ? !(r.e || (t.by === me() && r.a)) : !r.a) { uiAlert('You don\'t have permission for this.'); return; }
    t = t || { date: todayS(), vid: ST.tug !== 'all' ? ST.tug : (tugs()[0] || {}).id };
    var L = lists(), agents = {}, ships = {};
    list().forEach(function (x) { if (!x) return; [x.agent, x.agent2].forEach(function (a) { if (a) agents[a] = 1; }); (x.sts ? [x.ship1, x.ship2] : [x.ship]).forEach(function (a) { if (a) ships[a] = 1; }); });
    var old = $i('tw-trip'); if (old) old.remove();
    var w = document.createElement('div'); w.id = 'tw-trip'; w.className = 'modal-overlay on'; w.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:9000;padding:12px';
    var f = function (lab, inner) { return '<div class="fg" style="margin:0"><label class="fl">' + lab + '</label>' + inner + '</div>'; };
    w.innerHTML = '<div class="modal" style="max-width:720px;width:100%;max-height:92vh;overflow:auto;background:var(--s1,#fff);border-radius:16px;padding:20px">'
      + '<div class="modal-title" style="font-size:18px;font-weight:800;margin-bottom:12px">🧾 ' + (id ? 'Edit trip' : 'Record a trip') + '</div>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px">'
      + f('Tug provided *', '<select class="fi" id="tr-vid">' + tugs(t.vid).map(function (v) { return '<option value="' + v.id + '"' + (v.id === t.vid ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select>')
      + f('Date *', '<input class="fi" type="date" id="tr-date" value="' + E(t.date) + '">')
      + f('Location *', '<select class="fi" id="tr-loc" onchange="twTripAddOpt(this,\'locations\')">' + opts(L.locations, t.location || L.locations[0]) + '</select>')
      + f('Purpose', '<select class="fi" id="tr-pur" onchange="twTripAddOpt(this,\'purposes\')"><option value="">—</option>' + opts(L.purposes, t.purpose || '') + '</select>')
      + f('Agent name *', '<input class="fi" id="tr-agent" list="tr-agents" value="' + E(t.agent || '') + '" placeholder="Agent / party"><datalist id="tr-agents">' + Object.keys(agents).map(function (a) { return '<option value="' + E(a) + '">'; }).join('') + '</datalist>')
      + '<div class="fg" style="margin:0;grid-column:1/-1"><label class="fl">Type of job</label><div style="display:flex;gap:8px;flex-wrap:wrap"><label class="tr-ty"><input type="radio" name="tr-ty" value="one"' + (t.sts || t.crewT ? '' : ' checked') + ' onchange="twTripType()"> 🚢 One vessel</label><label class="tr-ty"><input type="radio" name="tr-ty" value="sts"' + (t.sts ? ' checked' : '') + ' onchange="twTripType()"> 🚢⇄🚢 STS — ship to ship (two vessels)</label><label class="tr-ty"><input type="radio" name="tr-ty" value="crew"' + (t.crewT ? ' checked' : '') + ' onchange="twTripType()"> 👷 Crew transfer — jetty ⇄ vessel</label></div></div>'
      + f('Vessel name *', '<input class="fi" id="tr-ship" list="tr-ships" value="' + E(t.sts ? '' : (t.ship || '')) + '" placeholder="Ship served">').replace('class="fg"', 'class="fg tr-one"')
      + f('Route', '<select class="fi" id="tr-croute">' + CROUTE.map(function (x) { return '<option' + (x === (t.crewRoute || CROUTE[0]) ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>').replace('class="fg"', 'class="fg tr-crew"')
      + f('Jetty', '<input class="fi" id="tr-jetty" list="tr-jetties" value="' + E(t.jetty || '') + '" placeholder="e.g. Old Port jetty"><datalist id="tr-jetties">' + (function () { var J = {}; list().forEach(function (x) { if (x && x.jetty) J[x.jetty] = 1; }); return Object.keys(J).map(function (a) { return '<option value="' + E(a) + '">'; }).join(''); })() + '</datalist>').replace('class="fg"', 'class="fg tr-crew"')
      + f('No. of persons', '<input class="fi" id="tr-pax" type="number" min="0" value="' + E(t.crewPax || '') + '">').replace('class="fg"', 'class="fg tr-crew"')
      + f('Tug went alongside the vessel', '<select class="fi" id="tr-along"><option value="1"' + (t.alongside !== 0 ? ' selected' : '') + '>Yes — alongside</option><option value="0"' + (t.alongside === 0 ? ' selected' : '') + '>No — stayed off (launch / boat)</option></select>').replace('class="fg"', 'class="fg tr-crew"')
      + '<div class="fg tr-crew" style="margin:0;grid-column:1/-1"><label class="fl">Our own crew on this transfer <small style="color:var(--t3)">(optional — updates the crew list: who is on which tug)</small></label><div id="tr-ocrew">' + (t.ourCrew || []).map(function (o) { return ocRow(o); }).join('') + '</div><button type="button" class="btn btn-ghost btn-sm" onclick="document.getElementById(\'tr-ocrew\').insertAdjacentHTML(\'beforeend\', twTripOcRow({}))">＋ Our crew member</button></div>'
      + '<div class="fg tr-crew" style="margin:0;grid-column:1/-1"><label class="fl">Names / ranks <small style="color:var(--t3)">(optional — e.g. crew signing on / off, surveyor, agent)</small></label><input class="fi" id="tr-cnames" value="' + E(t.crewNames || '') + '"></div>'
      + f('Vessel 1 — discharging / mother *', '<input class="fi" id="tr-ship1" list="tr-ships" value="' + E(t.ship1 || '') + '" placeholder="e.g. MT OCEAN PRIDE">').replace('class="fg"', 'class="fg tr-sts"')
      + f('Vessel 2 — receiving / daughter *', '<input class="fi" id="tr-ship2" list="tr-ships" value="' + E(t.ship2 || '') + '" placeholder="e.g. MT SEA GLORY">').replace('class="fg"', 'class="fg tr-sts"')
      + f('Agent of vessel 2 <small style="color:var(--t3)">(blank = same agent)</small>', '<input class="fi" id="tr-agent2" list="tr-agents" value="' + E(t.agent2 || '') + '">').replace('class="fg"', 'class="fg tr-sts"')
      + f('STS stage', '<select class="fi" id="tr-stage"><option value="">—</option>' + ['Mooring (going alongside)', 'Unmooring (casting off)', 'Mooring + unmooring', 'Standby during transfer', 'Fender / hose handling', 'Escort'].map(function (x) { return '<option' + (x === t.stsStage ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>').replace('class="fg"', 'class="fg tr-sts"')
      + f('Bill to', '<select class="fi" id="tr-bill">' + Object.keys(BILL).map(function (k) { return '<option value="' + k + '"' + ((t.billTo || 'v1') === k ? ' selected' : '') + '>' + BILL[k] + '</option>'; }).join('') + '</select>').replace('class="fg"', 'class="fg tr-sts"')
      + '<datalist id="tr-ships">' + Object.keys(ships).map(function (a) { return '<option value="' + E(a) + '">'; }).join('') + '</datalist>'
      + f('Start time', '<input class="fi" type="time" id="tr-start" value="' + E(t.start || '') + '">')
      + f('End time', '<input class="fi" type="time" id="tr-end" value="' + E(t.end || '') + '">')
      + f('Waiting hours', '<input class="fi" id="tr-wait" value="' + E(t.wait || '') + '" placeholder="e.g. 2:30 or 2.5">')
      + f('Diesel used (litres)', '<div style="display:flex;gap:6px"><input class="fi" id="tr-diesel" inputmode="decimal" value="' + E(t.diesel != null ? t.diesel : '') + '" data-how="' + E(t.dieselHow || '') + '" placeholder="from the fuel log" oninput="this.dataset.how=\'typed\'"><button type="button" class="btn btn-outline btn-sm" style="white-space:nowrap" onclick="twTripDieselFetch()">⛽ Fetch</button></div>')
      + '</div>' + '<div class="fg" style="margin:10px 0 0"><label class="fl">Remarks</label><textarea class="fi" id="tr-rem" rows="2">' + E(t.remarks || '') + '</textarea></div>'
      + '<div id="tr-fuel" style="margin-top:10px;font-size:12.5px"></div>'
      + '<div class="modal-footer" style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-trip\').remove()">Cancel</button><button class="btn btn-primary" onclick="twTripSave(\'' + (id || '') + '\')">💾 Save</button></div></div>';
    document.body.appendChild(w);
    var upd = function () {
      var sts = twTripIsSts(), x = { vid: $i('tr-vid').value, date: $i('tr-date').value, start: ($i('tr-start') || {}).value, end: ($i('tr-end') || {}).value, sts: sts, ship: sts ? '' : $i('tr-ship').value, ship1: sts ? $i('tr-ship1').value : '', ship2: sts ? $i('tr-ship2').value : '', id: id || '__new' }, fu = fuelOf(x), box = $i('tr-fuel');
      box.innerHTML = fu.litres != null ? '⛽ HSD log of that day: <b>' + n0(fu.litres) + ' L</b> <span style="color:var(--t3)">(' + E(fu.note) + ')</span>' + (boss() && fu.cost != null ? ' · diesel cost <b>' + rs(fu.cost) + '</b> 🔒' : '')
        : '<span style="color:var(--t3)">⛽ ' + E(fu.note) + ' — fuel is linked automatically once the daily HSD log for this tug and day is saved with the same vessel name.</span>';
    };
    ['tr-vid', 'tr-date', 'tr-ship', 'tr-ship1', 'tr-ship2', 'tr-start', 'tr-end'].forEach(function (k) { var e0 = $i(k); if (!e0) return; e0.addEventListener('input', upd); e0.addEventListener('change', upd); });
    window.twTripDieselFetch = function () { var sts = twTripIsSts(), x = { vid: $i('tr-vid').value, date: $i('tr-date').value, start: $i('tr-start').value, end: $i('tr-end').value, sts: sts, ship: sts ? '' : $i('tr-ship').value, ship1: sts ? $i('tr-ship1').value : '', ship2: sts ? $i('tr-ship2').value : '', id: id || '__new' }, fu = fuelOf0(x); try { if (window.twTripFuelPlus) fu = twTripFuelPlus(x, fu); } catch (e) {} var d = $i('tr-diesel'); if (fu.litres == null) { uiAlert('⛽ ' + fu.note); return; } d.value = Math.round(fu.litres); d.dataset.how = 'fuel log: ' + fu.note; upd(); toast('⛽ ' + Math.round(fu.litres) + ' L from the fuel log', 'var(--ok)'); };
    window.__twTripUpd = upd; twTripType();
  };
  window.twTripIsSts = function () { var r = document.querySelector('#tw-trip input[name="tr-ty"]:checked'); return !!(r && r.value === 'sts'); };
  window.twTripIsCrew = function () { var r = document.querySelector('#tw-trip input[name="tr-ty"]:checked'); return !!(r && r.value === 'crew'); };
  window.twTripType = function () {
    var sts = twTripIsSts();
    [].forEach.call(document.querySelectorAll('#tw-trip .tr-sts'), function (x) { x.style.display = sts ? '' : 'none'; });
    [].forEach.call(document.querySelectorAll('#tw-trip .tr-one'), function (x) { x.style.display = sts ? 'none' : ''; });
    var crew = twTripIsCrew(); [].forEach.call(document.querySelectorAll('#tw-trip .tr-crew'), function (x) { x.style.display = crew ? '' : 'none'; });
    var pu = $i('tr-pur'); if (crew && pu && !pu.value) { var o = [].filter.call(pu.options, function (op) { return /crew/i.test(op.textContent); })[0]; if (o) pu.value = o.value; }
    var a = document.querySelector('#tr-agent'), l = a && a.closest('.fg').querySelector('.fl'); if (l) l.textContent = sts ? 'Agent of vessel 1 *' : crew ? 'Agent / party (who pays)' : 'Agent name *';
    if (window.__twTripUpd) try { __twTripUpd(); } catch (e) {}
  };
  window.twTripAddOpt = function (sel, key) {
    if (sel.value !== '__add') return;
    var name = (window.prompt('New ' + (key === 'locations' ? 'location' : 'purpose') + ':') || '').trim();
    if (!name) { sel.selectedIndex = 0; return; }
    DB.tripLists = DB.tripLists && typeof DB.tripLists === 'object' ? DB.tripLists : {};
    var L = lists()[key]; if (L.indexOf(name) < 0) L.push(name); DB.tripLists[key] = L; saveDB();
    var o = document.createElement('option'); o.textContent = name; sel.insertBefore(o, sel.lastElementChild); sel.value = name;
  };
  window.twTripSave = function (id) {
    var g = function (k) { var e = $i(k); return e ? e.value.trim() : ''; };
    var sts = twTripIsSts();
    var x = { vid: g('tr-vid'), date: g('tr-date'), location: g('tr-loc'), purpose: g('tr-pur'), agent: g('tr-agent'), ship: g('tr-ship'), start: g('tr-start'), end: g('tr-end'), wait: g('tr-wait'), remarks: g('tr-rem'), diesel: g('tr-diesel') === '' ? null : +g('tr-diesel'), dieselHow: g('tr-diesel') === '' ? '' : (($i('tr-diesel') || {}).dataset.how || 'typed'),
      sts: sts ? 1 : 0, ship1: sts ? g('tr-ship1') : '', ship2: sts ? g('tr-ship2') : '', agent2: sts ? g('tr-agent2') : '', stsStage: sts ? g('tr-stage') : '', billTo: sts ? g('tr-bill') : '' };
    var crew = twTripIsCrew(); x.ourCrew = crew ? [].map.call(document.querySelectorAll('#tr-ocrew .tr-oc'), function (r) { return { cid: r.querySelector('.tr-oc-c').value, act: r.querySelector('.tr-oc-a').value, to: r.querySelector('.tr-oc-to').value }; }).filter(function (o) { return o.cid; }) : [];
    if (x.ourCrew.some(function (o) { return o.act === 'move' && !o.to; })) { uiAlert('Pick the tug the crew member is moving to.'); return; }
    x.crewT = crew ? 1 : 0; x.crewRoute = crew ? g('tr-croute') : ''; x.jetty = crew ? g('tr-jetty') : ''; x.crewPax = crew ? g('tr-pax') : ''; x.crewNames = crew ? g('tr-cnames') : ''; x.alongside = crew ? (g('tr-along') === '1' ? 1 : 0) : '';
    if (sts) { x.ship = x.ship1 && x.ship2 ? x.ship1 + ' ⇄ ' + x.ship2 : ''; if (x.ship1 && x.ship2 && x.ship1.toUpperCase() === x.ship2.toUpperCase()) { uiAlert('Vessel 1 and Vessel 2 are the same — an STS needs two different vessels.'); return; } }
    if (x.purpose === '__add') x.purpose = ''; if (x.location === '__add') x.location = '';
    var miss = [['vid', 'Tug'], ['date', 'Date'], ['location', 'Location']].concat(crew ? [] : [['agent', sts ? 'Agent of vessel 1' : 'Agent name']]).concat(sts ? [['ship1', 'Vessel 1'], ['ship2', 'Vessel 2']] : [['ship', 'Vessel name']]).filter(function (k) { return !x[k[0]]; }).map(function (k) { return k[1]; });
    if (miss.length) { uiAlert('Please fill in: ' + miss.join(', ')); return; }
    if (x.wait && !hrs(x.wait) && !/^0/.test(x.wait)) { uiAlert('Waiting hours: type e.g. 2:30 or 2.5'); return; }
    var arr = list();
    var oldT = id ? JSON.parse(JSON.stringify(arr.filter(function (y) { return y && y.id === id; })[0] || {})) : null;
    if (id) { var t = arr.filter(function (y) { return y && y.id === id; })[0]; if (!t) return; Object.assign(t, x, { updAt: Date.now(), updBy: me() }); x.id = id; }
    else { var nx = Object.assign({ id: uidX(), by: me(), byName: (window.CU && CU.name) || me(), at: Date.now() }, x); arr.push(nx); x.id = nx.id; }
    var moved = []; try { moved = applyOurCrew(x, oldT); } catch (e) { console.warn('crew moves', e); }
    if (moved.length) setTimeout(function () { toast('👷 Crew list updated: ' + moved.join(', '), 'var(--ok)'); }, 600);
    saveDB();
    try { audit((id ? 'Edited' : 'Recorded') + (x.sts ? ' STS' : '') + ' trip: ' + vn(x.vid) + ' for ' + agentTxt(x) + ' (' + shipTxt(x) + ') on ' + x.date, 'var(--accent)'); } catch (e) {}
    $i('tw-trip').remove(); toast('✅ Trip saved', 'var(--ok)'); twRenderTrips();
  };
  window.twTripDel = function (id) {
    if (!rights().d) { uiAlert('You don\'t have permission to delete trips.'); return; }
    var arr = list(), i = arr.findIndex(function (y) { return y && y.id === id; }); if (i < 0) return;
    var t = arr[i];
    var go = function () { arr.splice(i, 1); saveDB(); try { audit('Deleted trip: ' + vn(t.vid) + ' / ' + t.agent + ' / ' + t.date, 'var(--danger)'); } catch (e) {} twRenderTrips(); };
    if (typeof uiConfirm === 'function') uiConfirm('Delete this trip (' + vn(t.vid) + ', ' + fd(t.date) + ', ' + t.agent + ')?', go); else if (confirm('Delete this trip?')) go();
  };

  /* ───────────── lists (Master / Admin) ───────────── */
  window.twTripLists = function () {
    if (!boss()) return;
    var L = lists(), old = $i('tw-trip'); if (old) old.remove();
    var w = document.createElement('div'); w.id = 'tw-trip'; w.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:9000;padding:12px';
    w.innerHTML = '<div class="modal" style="max-width:560px;width:100%;background:var(--s1,#fff);border-radius:16px;padding:20px"><div style="font-size:18px;font-weight:800;margin-bottom:10px">⚙️ Locations & purposes</div>'
      + '<div style="font-size:12px;color:var(--t3);margin-bottom:8px">One per line. Anyone recording a trip can also add a new one with "＋ Add new…".</div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><label class="fl">Locations</label><textarea class="fi" id="trl-loc" rows="9">' + E(L.locations.join('\n')) + '</textarea></div><div><label class="fl">Purposes</label><textarea class="fi" id="trl-pur" rows="9">' + E(L.purposes.join('\n')) + '</textarea></div></div>'
      + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-trip\').remove()">Cancel</button><button class="btn btn-primary" id="trl-save">Save</button></div></div>';
    document.body.appendChild(w);
    $i('trl-save').onclick = function () {
      var sp = function (id) { return $i(id).value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean); };
      DB.tripLists = { locations: sp('trl-loc'), purposes: sp('trl-pur') }; saveDB(); w.remove(); toast('Saved', 'var(--ok)'); twRenderTrips();
    };
  };

  /* ───────────── Excel (restricted) ───────────── */
  window.twTripExcel = function (onlyVid) {
    if (!canExcel()) { uiAlert('Excel export of the Trip Register is restricted. Ask the Master.'); return; }
    if (typeof XLSX === 'undefined') { uiAlert('Excel tool not loaded yet — try again in a moment.'); return; }
    var B = boss(), wb = XLSX.utils.book_new();
    var rows = visible().filter(function (t) { return !t.cancelled && (!ST.from || t.date >= ST.from) && (!ST.to || t.date <= ST.to) && (!onlyVid || t.vid === onlyVid); }).sort(function (a, b) { return (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')); });
    if (!rows.length) { uiAlert('No trips in this period.'); return; }
    var head = ['Date', 'Tug provided', 'Type', 'Location', 'Purpose', 'Agent', 'Vessel', 'Vessel 2 (STS)', 'Agent 2 (STS)', 'STS stage', 'Bill to', 'Start', 'End', 'Waiting hours', 'HSD used (L)', 'Fuel note'].concat(B ? ['Diesel rate (Rs/L)', 'Diesel cost (Rs)'] : []).concat(['Crew route', 'Jetty', 'Persons', 'Went alongside', 'Names / ranks', 'Remarks', 'Recorded by']);
    var line = function (t) { var f = fuelOf(t); return [t.date, vn(t.vid), t.sts ? 'STS' : t.crewT ? 'Crew transfer' : t.fend ? (t.fendAct || 'Fendering / defendering') + (t.fendNo ? ' (' + t.fendNo + ' fenders)' : '') : 'One vessel', t.location, t.purpose, t.agent, t.sts ? t.ship1 : t.ship, t.sts ? t.ship2 : '', t.sts ? (t.agent2 || t.agent) : '', t.sts ? t.stsStage || '' : '', billTxt(t), t.start || '', t.end || '', +hrs(t.wait).toFixed(2), f.litres != null ? Math.round(f.litres) : '', f.note].concat(B ? [f.rate ? +f.rate.toFixed(2) : '', f.cost != null ? Math.round(f.cost) : ''] : []).concat([t.crewT ? t.crewRoute || '' : '', t.crewT ? t.jetty || '' : '', t.crewT ? (+t.crewPax || '') : '', t.crewT ? (t.alongside ? 'Yes' : 'No') : '', t.crewT ? t.crewNames || '' : '', t.remarks || '', t.byName || t.by || '']); };
    var vids = onlyVid ? [onlyVid] : allTugs().map(function (v) { return v.id; }).filter(function (id) { return rows.some(function (t) { return t.vid === id; }); });
    if (!onlyVid) {
      var sum = [['Trip Register ' + ST.from + ' to ' + ST.to], [], ['Tug', 'Trips', 'of which STS', 'Waiting hours', 'HSD used (L)'].concat(B ? ['Diesel cost (Rs)'] : [])];
      vids.forEach(function (id) { var rr = rows.filter(function (t) { return t.vid === id; }), L = 0, C = 0; rr.forEach(function (t) { var f = fuelOf(t); L += f.litres || 0; C += f.cost || 0; }); sum.push([vn(id), rr.length, rr.filter(function (t) { return t.sts; }).length, +rr.reduce(function (s, t) { return s + hrs(t.wait); }, 0).toFixed(2), Math.round(L)].concat(B ? [Math.round(C)] : [])); });
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(sum), 'Summary');
    }
    vids.forEach(function (id) {
      var ws = XLSX.utils.aoa_to_sheet([[vn(id) + ' — trips ' + ST.from + ' to ' + ST.to], [], head].concat(rows.filter(function (t) { return t.vid === id; }).map(line)));
      ws['!cols'] = head.map(function (h) { return { wch: Math.max(10, h.length + 2) }; });
      XLSX.utils.book_append_sheet(wb, ws, String(vn(id)).replace(/[\\\/\?\*\[\]:]/g, ' ').slice(0, 31));
    });
    XLSX.writeFile(wb, 'TugWatch_Trip_Register_' + (onlyVid ? String(vn(onlyVid)).replace(/[^A-Za-z0-9]+/g, '_') + '_' : '') + ST.from + '_to_' + ST.to + '.xlsx');
    try { audit('Exported Trip Register Excel' + (onlyVid ? ' — ' + vn(onlyVid) : ''), 'var(--accent)'); } catch (e) {}
  };

  /* ───────────── single trip slip (print / save as PDF) ───────────── */
  window.twTripSlip = function (id) {
    var t = visible().filter(function (x) { return x && x.id === id; })[0]; if (!t) return;
    var f = fuelOf(t), B = boss(), v = allTugs().filter(function (x) { return x.id === t.vid; })[0] || {};
    var co = (DB.companies || []).filter(function (c) { return c && (c.id === v.company || c.id === v.companyId || c.name === v.owner); })[0] || (DB.companies || [])[0] || {};
    var row = function (k, val) { return '<tr><td style="padding:7px 10px;border:1px solid #cbd5e1;background:#f1f5f9;font-weight:700;width:34%">' + k + '</td><td style="padding:7px 10px;border:1px solid #cbd5e1">' + E(val || '—') + '</td></tr>'; };
    var html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Trip slip — ' + E(vn(t.vid)) + ' — ' + E(t.date) + '</title><style>body{font-family:Arial,sans-serif;margin:28px;color:#0f172a}h1{font-size:20px;margin:0}table{border-collapse:collapse;width:100%;font-size:14px;margin-top:14px}@media print{button{display:none}}</style></head><body>'
      + '<div style="display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #1877f2;padding-bottom:8px"><div><h1>' + E(co.name || 'TugWatch') + '</h1><div style="font-size:12px;color:#475569">Tug trip slip</div></div><div style="font-size:12px;color:#475569">Printed ' + new Date().toLocaleString('en-IN') + '</div></div>'
      + '<table>' + row('Tug provided', vn(t.vid)) + row('Date', fd(t.date)) + row('Time', (t.start || '') + (t.end ? ' – ' + t.end : '')) + row('Location', t.location) + row('Purpose', t.purpose) + (t.crewT ? row('Job', 'Crew transfer — ' + crewTxt(t)) + (t.crewNames ? row('Persons', t.crewNames) : '') : '') + (t.sts ? row('Job', 'STS — ship to ship' + (t.stsStage ? ' · ' + t.stsStage : '')) + row('Vessel 1 (discharging / mother)', t.ship1) + row('Agent — vessel 1', t.agent) + row('Vessel 2 (receiving / daughter)', t.ship2) + row('Agent — vessel 2', t.agent2 || t.agent) + row('Bill to', billTxt(t)) : row('Agent', t.agent) + row('Vessel', t.ship)) + row('Waiting hours', hfmt(hrs(t.wait)))
      + row('HSD used', f.litres != null ? n0(f.litres) + ' L' : '—') + (B ? row('Diesel cost (internal)', f.cost != null ? rs(f.cost) : '—') : '') + row('Remarks', t.remarks) + row('Recorded by', t.byName || t.by) + '</table>'
      + '<div style="display:flex;justify-content:space-between;margin-top:60px;font-size:13px"><div>______________________<br>Tug Master</div>' + (t.sts ? '<div>______________________<br>Vessel 1 / Agent</div><div>______________________<br>Vessel 2 / Agent</div>' : '<div>______________________<br>Agent / Vessel</div>') + '</div>'
      + '<div style="margin-top:24px"><button onclick="print()">🖨 Print / Save as PDF</button></div></body></html>';
    var w = window.open('', '_blank'); if (!w) { uiAlert('Allow pop-ups for this site to print the trip slip.'); return; }
    w.document.open(); w.document.write(html); w.document.close();
  };

  (function () { var st = document.createElement('style'); st.textContent = '.tr-ty{display:inline-flex;gap:6px;align-items:center;border:1.5px solid var(--b2,#e5e7eb);border-radius:10px;padding:7px 12px;cursor:pointer;font-size:13px;font-weight:700}.tr-ty:has(input:checked){border-color:var(--accent,#2563eb);background:color-mix(in srgb,var(--accent,#2563eb) 8%,transparent)}'; document.head.appendChild(st); })();
  /* ───────────── access: "Add only" users may open the page (own trips) ───────────── */
  if (typeof canAccessPage === 'function') {
    var oc = canAccessPage;
    canAccessPage = window.canAccessPage = function (page) {
      if (page === PAGE && window.CU && CU.role !== 'master') { var r = rights(); return !!(r.v || r.a); }
      return oc.apply(this, arguments);
    };
  }

  /* ───────────── page + menu + live updates ───────────── */
  var pt = setInterval(function () {
    var dash = $i('p-dashboard'), after = document.querySelector('.nav-item[data-page="voyage"]'); if (!dash || !after) return;
    if (!$i('p-' + PAGE)) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-' + PAGE; dash.parentNode.appendChild(d); }
    if (!document.querySelector('.nav-item[data-page="' + PAGE + '"]')) { var n = document.createElement('div'); n.className = 'nav-item'; n.setAttribute('data-page', PAGE); n.textContent = 'Trip Register'; after.parentNode.insertBefore(n, after.nextSibling); }
    try { if (typeof PAGE_HOOKS !== 'undefined') PAGE_HOOKS[PAGE] = 'twRenderTrips'; } catch (e) {}
    try { if (typeof PAGE_TITLES !== 'undefined') { PAGE_TITLES[PAGE] = 'Trip Register'; if (!PAGE_TITLES['safety-equip']) PAGE_TITLES['safety-equip'] = 'Safety Equipment'; } } catch (e) {}
    clearInterval(pt);
  }, 1000);
  var lt = setInterval(function () {
    if (typeof FB_DB === 'undefined' || !FB_DB || typeof TWSync === 'undefined' || !window.CU) return; clearInterval(lt);
    ['tripRegister', 'tripLists'].forEach(function (col) {
      try {
        var _w = window.twFbWatch ? function (c, f) { return twFbWatch(c, f, null, true); } : function (c, f) { return FB_DB.ref('tugwatch/' + c).on('value', f); };
        /* if another listener already keeps this list in sync, just redraw when it changes */
        if (window.__twWatchList && __twWatchList().indexOf(col) >= 0) return;
        _w(col, function (s) {
          var before = TWSync.hashOf(DB[col]); TWSync.applyIncoming(col, s.val());
          if (TWSync.hashOf(DB[col]) === before) return;
          try { if (typeof twLiveChanged === 'function') twLiveChanged(col); } catch (e) {}
          var p = $i('p-' + PAGE); if (p && (p.classList.contains('on') || p.classList.contains('active')) && !$i('tw-trip')) twRenderTrips();
        });
      } catch (e) {}
    });
  }, 1500);
  /* ───────────── 📤 upload trips from Excel (9.98.1) ───────────── */
  var IH = [['date', /^date$|^trip date$/], ['tug', /^tug( provided| name)?$/], ['type', /^(type|job type|type of job)$/], ['location', /^location$|^place$/], ['purpose', /^purpose$/], ['agent', /^agent( name)?$|^party$|^agent \/ party$/],
    ['ship', /^vessel( name)?$|^ship$|^vessel 1$|^vessel served$/], ['ship2', /^vessel 2/], ['agent2', /^agent 2/], ['stage', /^sts stage$/], ['croute', /^crew route$|^route$/], ['jetty', /^jetty$/], ['pax', /^persons$|^pax$|^no\.? of persons$/], ['along', /alongside/], ['names', /^names/], ['start', /^start( time)?$/], ['end', /^end( time)?$/], ['wait', /^waiting/], ['remarks', /^remarks?$/], ['diesel', /^diesel/], ['invno', /^invoice( no\.?| number)?$/]];
  var TPL = ['Date', 'Tug', 'Type', 'Location', 'Purpose', 'Agent', 'Vessel', 'Vessel 2 (STS)', 'Agent 2 (STS)', 'STS stage', 'Crew route', 'Jetty', 'Persons', 'Went alongside', 'Names / ranks', 'Start', 'End', 'Waiting hours', 'Remarks'];
  function hnorm(h) { return String(h || '').toLowerCase().replace(/[^a-z0-9 \/()]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function pdate(v) {
    if (v instanceof Date && !isNaN(v)) { var d = new Date(v.getTime() - v.getTimezoneOffset() * 60000); return d.toISOString().slice(0, 10); }
    if (typeof v === 'number' && v > 20000 && v < 80000) { var o = XLSX.SSF.parse_date_code(v); return o.y + '-' + String(o.m).padStart(2, '0') + '-' + String(o.d).padStart(2, '0'); }
    var s = String(v || '').trim(); if (!s) return ''; var m;
    if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0');
    if ((m = s.match(/^(\d{1,2})[\/\-. ](\d{1,2})[\/\-. ](\d{2,4})$/))) { var y = m[3].length === 2 ? '20' + m[3] : m[3]; return y + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0'); }
    var MO = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
    if ((m = s.match(/^(\d{1,2})[\-\s]([A-Za-z]{3})[a-z]*[\-\s,]+(\d{2,4})$/)) && MO[m[2].toLowerCase()]) { var y2 = m[3].length === 2 ? '20' + m[3] : m[3]; return y2 + '-' + String(MO[m[2].toLowerCase()]).padStart(2, '0') + '-' + m[1].padStart(2, '0'); }
    return '?';
  }
  function ptime(v) {
    if (v instanceof Date && !isNaN(v)) return String(v.getHours()).padStart(2, '0') + ':' + String(v.getMinutes()).padStart(2, '0');
    if (typeof v === 'number' && v >= 0 && v < 1) { var mm = Math.round(v * 1440); return String(Math.floor(mm / 60)).padStart(2, '0') + ':' + String(mm % 60).padStart(2, '0'); }
    var s = String(v || '').trim(), m = s.match(/^(\d{1,2})[:.](\d{2})/); if (m) return m[1].padStart(2, '0') + ':' + m[2]; m = s.match(/^(\d{3,4})$/); if (m) { var x = m[1].padStart(4, '0'); return x.slice(0, 2) + ':' + x.slice(2); }
    return s;
  }
  function tugOf(name) { var n = nm(name); if (!n) return null; var T = allTugs(); return T.filter(function (v) { return nm(v.name) === n; })[0] || T.filter(function (v) { return same(v.name, name); })[0] || null; }
  function rowsOf(wb) {
    var out = [];
    wb.SheetNames.forEach(function (sn) {
      var A = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: '' }), hi = -1, map = {};
      for (var i = 0; i < Math.min(A.length, 12); i++) { var H = A[i].map(hnorm); if (H.indexOf('date') >= 0 && H.some(function (h) { return /^(location|vessel|agent|tug)/.test(h); })) { hi = i; break; } }
      if (hi < 0) return;
      A[hi].forEach(function (h, c) { var k = hnorm(h); IH.forEach(function (x) { if (map[x[0]] == null && x[1].test(k)) map[x[0]] = c; }); });
      var sheetTug = tugOf(sn);
      A.slice(hi + 1).forEach(function (r, j) {
        var g = function (k) { return map[k] == null ? '' : r[map[k]]; };
        if (!String(g('date')).trim() && !String(g('ship')).trim() && !String(g('agent')).trim()) return;
        out.push({ sheet: sn, line: hi + j + 2, raw: g, sheetTug: sheetTug });
      });
    });
    return out;
  }
  function build(R) {
    var g = function (k) { var v = R.raw(k); return v instanceof Date ? v : (typeof v === 'number' ? v : String(v == null ? '' : v).trim()); };
    var ty = String(g('type')).toLowerCase(), crew = /crew/.test(ty) || (!!g('croute') && !/sts/.test(ty)), sts = /sts|ship to ship/.test(ty) || (!crew && !!g('ship2'));
    var T = tugOf(g('tug')) || (g('tug') ? null : R.sheetTug);
    var x = { date: pdate(g('date')), vid: T ? T.id : '', location: String(g('location')), purpose: String(g('purpose')), agent: String(g('agent')), start: ptime(g('start')), end: ptime(g('end')), wait: String(g('wait') === 0 ? '' : g('wait')), remarks: String(g('remarks')),
      sts: sts ? 1 : 0, ship: sts ? '' : String(g('ship')), ship1: sts ? String(g('ship')) : '', ship2: sts ? String(g('ship2')) : '', agent2: sts ? String(g('agent2')) : '', stsStage: sts ? String(g('stage')) : '', billTo: sts ? 'v1' : '',
      crewT: crew ? 1 : 0, crewRoute: crew ? String(g('croute') || CROUTE[0]) : '', jetty: crew ? String(g('jetty')) : '', crewPax: crew ? String(g('pax')) : '', alongside: crew ? (/^n/i.test(String(g('along'))) ? 0 : 1) : '', crewNames: crew ? String(g('names')) : '' };
    if (sts) x.ship = x.ship1 && x.ship2 ? x.ship1 + ' ⇄ ' + x.ship2 : '';
    /* 9.99.85: diesel and invoice number can come with the upload */
    var dz = parseFloat(String(g('diesel')).replace(/[^\d.]/g, '')); if (!isNaN(dz) && String(g('diesel')).trim() !== '') { x.diesel = Math.round(dz); x.dieselHow = 'from the uploaded sheet'; }
    var ino = String(g('invno') || '').trim(); if (ino && !/^(not|-|—|to confirm)/i.test(ino)) x.invNo = ino;
    var err = [];
    if (!x.date || x.date === '?') err.push('date not understood (' + E(String(R.raw('date'))) + ')');
    if (!x.vid) err.push(g('tug') ? 'tug “' + E(g('tug')) + '” not found' : 'tug missing');
    if (!x.location) err.push('location missing');
    if (sts ? !(x.ship1 && x.ship2) : !x.ship) err.push('vessel missing');
    if (!crew && !x.agent) err.push('agent missing');
    /* 9.99.85: a trip already in the register is never added twice — same tug, same vessel, same day or the day either side (overnight jobs) */
    var words = function (t) { return nm(shipTxt(t)).split(' ').filter(function (w) { return w.length > 2 && !/^(AND|THE|SHIP)$/.test(w); }); };
    var near = function (a, b) { var d = Math.abs(new Date(a) - new Date(b)) / 864e5; return d <= 1; };
    var xw = words(x);
    var dup = !err.length && list().some(function (y) { if (!y || y.vid !== x.vid || !near(y.date, x.date)) return false; var yw = words(y); if (!xw.length || !yw.length) return y.date === x.date && String(y.start || '') === String(x.start || ''); var hit = xw.filter(function (w) { return yw.indexOf(w) >= 0; }).length; return hit >= Math.min(xw.length, yw.length) || (y.date === x.date && hit > 0); });
    return { x: x, err: err, dup: dup, R: R };
  }
  window.twTripTemplate = function () {
    if (typeof XLSX === 'undefined') { uiAlert('Excel tool not loaded yet — try again in a moment.'); return; }
    var t1 = (tugs()[0] || {}).name || 'TUG NAME', L = lists();
    var ws = XLSX.utils.aoa_to_sheet([TPL, [todayS(), t1, 'One vessel', L.locations[0] || 'Inner Anchorage', 'Berthing', 'ABC SHIPPING', 'MV OCEAN STAR', '', '', '', '', '', '', '', '', '08:30', '11:00', '1:30', ''],
      [todayS(), t1, 'Crew transfer', L.locations[0] || 'Inner Anchorage', 'Crew change / launch', 'ABC SHIPPING', 'MV OCEAN STAR', '', '', '', CROUTE[0], 'Old Port jetty', 4, 'Yes', '2 AB sign off, 2 AB sign on', '14:00', '16:15', '0:30', ''],
      [todayS(), t1, 'STS', L.locations[1] || 'Outer Anchorage', 'Escort', 'XYZ AGENCIES', 'MT SEA GLORY', 'MT OCEAN PRIDE', '', 'Mooring (going alongside)', '', '', '', '', '', '18:00', '22:00', '', '']]);
    ws['!cols'] = TPL.map(function (h) { return { wch: Math.max(12, h.length + 2) }; });
    var help = XLSX.utils.aoa_to_sheet([['How to fill'], ['One row per trip. Delete the example rows.'], ['Type: One vessel / STS / Crew transfer'], ['Tug: the tug name as in TugWatch: ' + tugs().map(function (v) { return v.name; }).join(', ')], ['Crew route: ' + CROUTE.join(' / ')], ['Went alongside: Yes / No'], ['Dates like 21-12-2026 or 2026-12-21; times like 08:30; waiting like 1:30 or 1.5'], ['An Excel exported from the Trip Register can be uploaded back as it is.']]);
    var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Trips'); XLSX.utils.book_append_sheet(wb, help, 'How to fill');
    XLSX.writeFile(wb, 'Trip_Register_upload_template.xlsx');
  };
  window.twTripImport = function () {
    if (!rights().a) { uiAlert('You don\'t have permission to add trips.'); return; }
    var old = $i('tw-trip'); if (old) old.remove();
    var w = document.createElement('div'); w.id = 'tw-trip'; w.className = 'modal-overlay on'; w.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:9000;padding:12px';
    w.innerHTML = '<div class="modal" style="max-width:980px;width:100%;max-height:92vh;display:flex;flex-direction:column;background:var(--s1,#fff);border-radius:16px;padding:20px"><div style="font-size:18px;font-weight:800;margin-bottom:6px">📤 Upload trips from Excel</div>'
      + '<div style="font-size:12.5px;color:var(--t3);margin-bottom:10px">Use the template (or an Excel exported from here). Each row becomes a trip. You see every row before anything is saved — rows with a problem or already in the register are skipped.</div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px"><button class="btn btn-outline" onclick="twTripTemplate()">⬇ Blank template</button><label class="btn btn-primary" style="cursor:pointer">📂 Choose Excel file<input type="file" id="tr-imp-f" accept=".xlsx,.xls,.csv" style="display:none"></label><span id="tr-imp-n" style="font-size:12.5px;color:var(--t3)"></span></div>'
      + '<div id="tr-imp-out" style="overflow:auto;flex:1;min-height:0"></div>'
      + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-trip\').remove()">Cancel</button><button class="btn btn-primary" id="tr-imp-go" disabled>Import</button></div></div>';
    document.body.appendChild(w);
    var P = [];
    $i('tr-imp-f').onchange = function () {
      var f = this.files && this.files[0]; if (!f) return; $i('tr-imp-n').textContent = f.name;
      if (typeof XLSX === 'undefined') { uiAlert('Excel tool not loaded yet — try again in a moment.'); return; }
      var rd = new FileReader();
      rd.onload = function () {
        var wb; try { wb = XLSX.read(new Uint8Array(rd.result), { type: 'array', cellDates: true }); } catch (e) { uiAlert('This file could not be read as Excel.'); return; }
        P = rowsOf(wb).map(build);
        var ok = P.filter(function (p) { return !p.err.length && !p.dup; });
        var th = 'style="text-align:left;padding:5px 6px;border-bottom:2px solid var(--b2);font-size:11px;color:var(--t3);white-space:nowrap"', td = 'style="padding:5px 6px;border-bottom:1px solid var(--b1);font-size:12px;vertical-align:top"';
        $i('tr-imp-out').innerHTML = !P.length ? '<div class="data-card" style="padding:16px;color:var(--t3)">No trip rows found. The sheet needs a heading row with at least Date, Tug, Location, Vessel and Agent.</div>'
          : '<div style="font-size:13px;margin-bottom:6px"><b>' + ok.length + '</b> trip(s) ready · ' + P.filter(function (p) { return p.dup; }).length + ' already in the register · ' + P.filter(function (p) { return p.err.length; }).length + ' with problems</div><table style="width:100%;border-collapse:collapse"><tr><th ' + th + '></th><th ' + th + '>Row</th><th ' + th + '>Date</th><th ' + th + '>Tug</th><th ' + th + '>Type</th><th ' + th + '>Location</th><th ' + th + '>Agent</th><th ' + th + '>Vessel</th><th ' + th + '>Time</th><th ' + th + '>Note</th></tr>'
          + P.map(function (p) { var x = p.x; return '<tr style="background:' + (p.err.length ? '#fef2f2' : p.dup ? '#fffbeb' : 'transparent') + '"><td ' + td + '>' + (p.err.length ? '❌' : p.dup ? '⏭' : '✅') + '</td><td ' + td + '>' + E(p.R.sheet) + ' ' + p.R.line + '</td><td ' + td + '>' + E(x.date) + '</td><td ' + td + '>' + E(x.vid ? vn(x.vid) : '—') + '</td><td ' + td + '>' + (x.sts ? 'STS' : x.crewT ? '👷 Crew' : 'One vessel') + '</td><td ' + td + '>' + E(x.location) + '</td><td ' + td + '>' + E(x.agent) + '</td><td ' + td + '>' + E(shipTxt(x)) + (x.crewT ? '<div style="font-size:10.5px;color:var(--t3)">' + E(crewTxt(x)) + '</div>' : '') + '</td><td ' + td + '>' + E((x.start || '') + (x.end ? '–' + x.end : '')) + '</td><td ' + td + '>' + (p.err.length ? '<span style="color:#b91c1c">' + p.err.join('; ') + '</span>' : p.dup ? 'already recorded — skipped' : '') + '</td></tr>'; }).join('') + '</table>';
        var b = $i('tr-imp-go'); b.disabled = !ok.length; b.textContent = ok.length ? 'Import ' + ok.length + ' trip' + (ok.length > 1 ? 's' : '') : 'Nothing to import';
      };
      rd.readAsArrayBuffer(f);
    };
    $i('tr-imp-go').onclick = function () {
      var ok = P.filter(function (p) { return !p.err.length && !p.dup; }); if (!ok.length) return;
      var arr = list(), L = lists(), fname = $i('tr-imp-n').textContent, add = { locations: [], purposes: [] };
      ok.forEach(function (p, i) { arr.push(Object.assign({ id: uidX(), by: me(), byName: (window.CU && CU.name) || me(), at: Date.now() + i, imported: fname }, p.x)); if (p.x.location && L.locations.indexOf(p.x.location) < 0 && add.locations.indexOf(p.x.location) < 0) add.locations.push(p.x.location); if (p.x.purpose && L.purposes.indexOf(p.x.purpose) < 0 && add.purposes.indexOf(p.x.purpose) < 0) add.purposes.push(p.x.purpose); });
      if (add.locations.length || add.purposes.length) DB.tripLists = { locations: L.locations.concat(add.locations), purposes: L.purposes.concat(add.purposes) };
      saveDB(); try { TWSync.syncNow(['tripRegister', 'tripLists']); } catch (e) {}
      try { audit('Uploaded ' + ok.length + ' trips from Excel (' + fname + ')', 'var(--accent)'); } catch (e) {}
      w.remove(); toast('✅ ' + ok.length + ' trips added', 'var(--ok)'); twRenderTrips();
    };
  };
})();

