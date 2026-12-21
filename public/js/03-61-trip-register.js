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
  function tugs() { return (DB.vessels || []).filter(Boolean); }
  function vn(id) { var v = tugs().filter(function (x) { return x.id === id; })[0]; return v ? v.name : (id || '—'); }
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
  function list() { if (!Array.isArray(DB.tripRegister)) DB.tripRegister = []; return DB.tripRegister; }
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
  function shipTxt(t) { return t.sts ? (t.ship1 || '?') + ' ⇄ ' + (t.ship2 || '?') : (t.ship || ''); }
  function agentTxt(t) { return t.sts && t.agent2 && t.agent2 !== t.agent ? (t.agent || '') + ' / ' + t.agent2 : (t.agent || ''); }
  var BILL = { v1: 'Vessel 1 (discharging)', v2: 'Vessel 2 (receiving)', split: 'Split 50 : 50', each: 'Each vessel billed separately' };
  function billTxt(t) { if (!t.sts) return ''; return BILL[t.billTo] || ''; }
  function rs(n) { return n == null ? '—' : '₹ ' + Math.round(n).toLocaleString('en-IN'); }
  function n0(n) { return n == null ? '—' : Math.round(n).toLocaleString('en-IN'); }

  /* ───────────── fuel from the HSD daily log ───────────── */
  function nm(s) { return String(s || '').toUpperCase().replace(/\b(M\.?\s?V|M\.?\s?T|MV|MT|M\/V|M\/T|SS|TUG)\b\.?/g, ' ').replace(/[^A-Z0-9]+/g, ' ').trim(); }
  function same(a, b) { a = nm(a); b = nm(b); if (!a || !b) return false; if (a === b) return true; var s = a.length < b.length ? a : b, l = s === a ? b : a; return s.length >= 4 && (' ' + l + ' ').indexOf(' ' + s + ' ') >= 0; }
  function fuelOf(t) {
    var C = window.TWFuelCore; if (!C || !t || !t.vid || !t.date) return { how: 'none', note: 'no fuel log' };
    var R; try { R = C.costs(DB.hsd || {}, DB.bunkerReceipts || [], tugs(), (DB.masterConfig && DB.masterConfig.fuelCost) || {}, t.date, t.date); } catch (e) { return { how: 'none', note: 'fuel log could not be read' }; }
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
    var tabs = [['all', 'All tugs', all.length]].concat(tugs().map(function (v) { return [v.id, v.name, all.filter(function (t) { return t.vid === v.id; }).length]; }));
    var shown = ST.tug === 'all' ? all : all.filter(function (t) { return t.vid === ST.tug; });
    var groups = ST.tug === 'all' ? tugs().map(function (v) { return v.id; }).filter(function (id) { return shown.some(function (t) { return t.vid === id; }); }) : [ST.tug];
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
          return '<tr style="border-top:1px solid var(--b1)"><td ' + tdn + '>' + fd(t.date) + '</td><td ' + td + '>' + E((t.start || '') + (t.end ? '–' + t.end : '')) + '</td><td ' + td + '>' + E(t.location) + '</td><td ' + td + '>' + E(t.purpose) + '</td><td ' + td + '><b>' + E(agentTxt(t)) + '</b></td><td ' + td + '>' + (t.sts ? '<span style="display:inline-block;background:#ede9fe;color:#5b21b6;font-size:10px;font-weight:800;border-radius:6px;padding:1px 6px;margin-right:4px">STS</span>' : '') + E(shipTxt(t)) + (t.sts && (t.stsStage || billTxt(t)) ? '<div style="font-size:10.5px;color:var(--t3)">' + E([t.stsStage, billTxt(t) ? 'bill: ' + billTxt(t) : ''].filter(Boolean).join(' · ')) + '</div>' : '') + '</td><td ' + td + '>' + hfmt(hrs(t.wait)) + '</td><td ' + td + '>' + fuel + '</td>' + cost
            + '<td ' + tdn + '><button class="btn btn-ghost btn-sm" title="Trip slip (print / PDF)" onclick="twTripSlip(\'' + t.id + '\')">🖨</button>' + (canE ? '<button class="btn btn-ghost btn-sm" title="Edit" onclick="twTripForm(\'' + t.id + '\')">✏️</button>' : '') + (canD ? '<button class="btn btn-ghost btn-sm" title="Delete" onclick="twTripDel(\'' + t.id + '\')">🗑</button>' : '') + '</td></tr>';
        }).join('') + '</table></div></div>';
    };
    host.innerHTML = '<div class="page-header" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px"><div><div class="page-title" style="font-size:22px;font-weight:800">🧾 Trip Register</div><div style="font-size:12.5px;color:var(--t3)">Tugs provided for freelance trips — agents and others' + (canSeeAll() ? '' : ' · <b>showing only the trips you recorded</b>') + '</div></div>'
      + '<div style="margin-left:auto;display:flex;gap:6px;flex-wrap:wrap">' + (r.a ? '<button class="btn btn-primary" onclick="twTripForm()">＋ Record trip</button>' : '')
      + (canExcel() ? '<button class="btn btn-outline" onclick="twTripExcel()">📥 Excel (tug-wise)</button>' : '')
      + (B ? '<button class="btn btn-ghost" onclick="twTripLists()">⚙️ Locations & purposes</button>' : '') + '</div></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:end;margin-bottom:10px"><div class="fg" style="margin:0"><label class="fl">From</label><input class="fi" type="date" value="' + ST.from + '" onchange="twTripSet(\'from\',this.value)"></div><div class="fg" style="margin:0"><label class="fl">To</label><input class="fi" type="date" value="' + ST.to + '" onchange="twTripSet(\'to\',this.value)"></div>'
      + '<div class="fg" style="margin:0;flex:1;min-width:180px"><label class="fl">Search agent, vessel, location…</label><input class="fi" value="' + E(ST.q) + '" onchange="twTripSet(\'q\',this.value)"></div></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">' + tabs.map(function (x) { var on = ST.tug === x[0]; return '<button class="btn btn-sm ' + (on ? 'btn-primary' : 'btn-outline') + '" onclick="twTripSet(\'tug\',\'' + x[0] + '\')">' + (x[0] === 'all' ? '' : '🚢 ') + E(x[1]) + ' <span style="opacity:.7">' + x[2] + '</span></button>'; }).join('') + '</div>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-bottom:12px">'
      + [['Trips', shown.length + (shown.some(function (t) { return t.sts; }) ? ' (' + shown.filter(function (t) { return t.sts; }).length + ' STS)' : '')], ['Waiting hours', hfmt(totW)], ['HSD used (matched)', n0(totL) + ' L']].concat(B ? [['Diesel cost 🔒', anyC ? rs(totC) : '—']] : []).map(function (k) { return '<div class="data-card" style="padding:10px 12px"><div style="font-size:11px;color:var(--t3)">' + k[0] + '</div><div style="font-size:18px;font-weight:800">' + k[1] + '</div></div>'; }).join('') + '</div>'
      + (shown.length ? groups.map(table).join('') : '<div class="data-card" style="padding:24px;color:var(--t3)">No trips in this period.' + (r.a ? ' Press <b>＋ Record trip</b>.' : '') + '</div>')
      + (B ? '<div style="font-size:11.5px;color:var(--t3);margin-top:6px">🔒 Diesel cost is shown to Master and Admins only. It comes from the HSD daily log of the same tug on the same day where "Vessel assisted" matches the vessel name, at the bunker-receipt rate (or the rate set in 💰 Fuel cost).</div>' : '');
  };
  window.twTripSet = function (k, v) { ST[k] = v; twRenderTrips(); };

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
      + f('Tug provided *', '<select class="fi" id="tr-vid">' + tugs().map(function (v) { return '<option value="' + v.id + '"' + (v.id === t.vid ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select>')
      + f('Date *', '<input class="fi" type="date" id="tr-date" value="' + E(t.date) + '">')
      + f('Location *', '<select class="fi" id="tr-loc" onchange="twTripAddOpt(this,\'locations\')">' + opts(L.locations, t.location || L.locations[0]) + '</select>')
      + f('Purpose', '<select class="fi" id="tr-pur" onchange="twTripAddOpt(this,\'purposes\')"><option value="">—</option>' + opts(L.purposes, t.purpose || '') + '</select>')
      + f('Agent name *', '<input class="fi" id="tr-agent" list="tr-agents" value="' + E(t.agent || '') + '" placeholder="Agent / party"><datalist id="tr-agents">' + Object.keys(agents).map(function (a) { return '<option value="' + E(a) + '">'; }).join('') + '</datalist>')
      + '<div class="fg" style="margin:0;grid-column:1/-1"><label class="fl">Type of job</label><div style="display:flex;gap:8px;flex-wrap:wrap"><label class="tr-ty"><input type="radio" name="tr-ty" value="one"' + (t.sts ? '' : ' checked') + ' onchange="twTripType()"> 🚢 One vessel</label><label class="tr-ty"><input type="radio" name="tr-ty" value="sts"' + (t.sts ? ' checked' : '') + ' onchange="twTripType()"> 🚢⇄🚢 STS — ship to ship (two vessels)</label></div></div>'
      + f('Vessel name *', '<input class="fi" id="tr-ship" list="tr-ships" value="' + E(t.sts ? '' : (t.ship || '')) + '" placeholder="Ship served">').replace('class="fg"', 'class="fg tr-one"')
      + f('Vessel 1 — discharging / mother *', '<input class="fi" id="tr-ship1" list="tr-ships" value="' + E(t.ship1 || '') + '" placeholder="e.g. MT OCEAN PRIDE">').replace('class="fg"', 'class="fg tr-sts"')
      + f('Vessel 2 — receiving / daughter *', '<input class="fi" id="tr-ship2" list="tr-ships" value="' + E(t.ship2 || '') + '" placeholder="e.g. MT SEA GLORY">').replace('class="fg"', 'class="fg tr-sts"')
      + f('Agent of vessel 2 <small style="color:var(--t3)">(blank = same agent)</small>', '<input class="fi" id="tr-agent2" list="tr-agents" value="' + E(t.agent2 || '') + '">').replace('class="fg"', 'class="fg tr-sts"')
      + f('STS stage', '<select class="fi" id="tr-stage"><option value="">—</option>' + ['Mooring (going alongside)', 'Unmooring (casting off)', 'Mooring + unmooring', 'Standby during transfer', 'Fender / hose handling', 'Escort'].map(function (x) { return '<option' + (x === t.stsStage ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>').replace('class="fg"', 'class="fg tr-sts"')
      + f('Bill to', '<select class="fi" id="tr-bill">' + Object.keys(BILL).map(function (k) { return '<option value="' + k + '"' + ((t.billTo || 'v1') === k ? ' selected' : '') + '>' + BILL[k] + '</option>'; }).join('') + '</select>').replace('class="fg"', 'class="fg tr-sts"')
      + '<datalist id="tr-ships">' + Object.keys(ships).map(function (a) { return '<option value="' + E(a) + '">'; }).join('') + '</datalist>'
      + f('Start time', '<input class="fi" type="time" id="tr-start" value="' + E(t.start || '') + '">')
      + f('End time', '<input class="fi" type="time" id="tr-end" value="' + E(t.end || '') + '">')
      + f('Waiting hours', '<input class="fi" id="tr-wait" value="' + E(t.wait || '') + '" placeholder="e.g. 2:30 or 2.5">')
      + '</div>' + '<div class="fg" style="margin:10px 0 0"><label class="fl">Remarks</label><textarea class="fi" id="tr-rem" rows="2">' + E(t.remarks || '') + '</textarea></div>'
      + '<div id="tr-fuel" style="margin-top:10px;font-size:12.5px"></div>'
      + '<div class="modal-footer" style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-trip\').remove()">Cancel</button><button class="btn btn-primary" onclick="twTripSave(\'' + (id || '') + '\')">💾 Save</button></div></div>';
    document.body.appendChild(w);
    var upd = function () {
      var sts = twTripIsSts(), x = { vid: $i('tr-vid').value, date: $i('tr-date').value, sts: sts, ship: sts ? '' : $i('tr-ship').value, ship1: sts ? $i('tr-ship1').value : '', ship2: sts ? $i('tr-ship2').value : '', id: id || '__new' }, fu = fuelOf(x), box = $i('tr-fuel');
      box.innerHTML = fu.litres != null ? '⛽ HSD log of that day: <b>' + n0(fu.litres) + ' L</b> <span style="color:var(--t3)">(' + E(fu.note) + ')</span>' + (boss() && fu.cost != null ? ' · diesel cost <b>' + rs(fu.cost) + '</b> 🔒' : '')
        : '<span style="color:var(--t3)">⛽ ' + E(fu.note) + ' — fuel is linked automatically once the daily HSD log for this tug and day is saved with the same vessel name.</span>';
    };
    ['tr-vid', 'tr-date', 'tr-ship', 'tr-ship1', 'tr-ship2'].forEach(function (k) { $i(k).addEventListener('input', upd); $i(k).addEventListener('change', upd); });
    window.__twTripUpd = upd; twTripType();
  };
  window.twTripIsSts = function () { var r = document.querySelector('#tw-trip input[name="tr-ty"]:checked'); return !!(r && r.value === 'sts'); };
  window.twTripType = function () {
    var sts = twTripIsSts();
    [].forEach.call(document.querySelectorAll('#tw-trip .tr-sts'), function (x) { x.style.display = sts ? '' : 'none'; });
    [].forEach.call(document.querySelectorAll('#tw-trip .tr-one'), function (x) { x.style.display = sts ? 'none' : ''; });
    var a = document.querySelector('#tr-agent'), l = a && a.closest('.fg').querySelector('.fl'); if (l) l.textContent = sts ? 'Agent of vessel 1 *' : 'Agent name *';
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
    var x = { vid: g('tr-vid'), date: g('tr-date'), location: g('tr-loc'), purpose: g('tr-pur'), agent: g('tr-agent'), ship: g('tr-ship'), start: g('tr-start'), end: g('tr-end'), wait: g('tr-wait'), remarks: g('tr-rem'),
      sts: sts ? 1 : 0, ship1: sts ? g('tr-ship1') : '', ship2: sts ? g('tr-ship2') : '', agent2: sts ? g('tr-agent2') : '', stsStage: sts ? g('tr-stage') : '', billTo: sts ? g('tr-bill') : '' };
    if (sts) { x.ship = x.ship1 && x.ship2 ? x.ship1 + ' ⇄ ' + x.ship2 : ''; if (x.ship1 && x.ship2 && x.ship1.toUpperCase() === x.ship2.toUpperCase()) { uiAlert('Vessel 1 and Vessel 2 are the same — an STS needs two different vessels.'); return; } }
    if (x.purpose === '__add') x.purpose = ''; if (x.location === '__add') x.location = '';
    var miss = [['vid', 'Tug'], ['date', 'Date'], ['location', 'Location'], ['agent', sts ? 'Agent of vessel 1' : 'Agent name']].concat(sts ? [['ship1', 'Vessel 1'], ['ship2', 'Vessel 2']] : [['ship', 'Vessel name']]).filter(function (k) { return !x[k[0]]; }).map(function (k) { return k[1]; });
    if (miss.length) { uiAlert('Please fill in: ' + miss.join(', ')); return; }
    if (x.wait && !hrs(x.wait) && !/^0/.test(x.wait)) { uiAlert('Waiting hours: type e.g. 2:30 or 2.5'); return; }
    var arr = list();
    if (id) { var t = arr.filter(function (y) { return y && y.id === id; })[0]; if (!t) return; Object.assign(t, x, { updAt: Date.now(), updBy: me() }); }
    else arr.push(Object.assign({ id: uidX(), by: me(), byName: (window.CU && CU.name) || me(), at: Date.now() }, x));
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
    var rows = visible().filter(function (t) { return (!ST.from || t.date >= ST.from) && (!ST.to || t.date <= ST.to) && (!onlyVid || t.vid === onlyVid); }).sort(function (a, b) { return (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')); });
    if (!rows.length) { uiAlert('No trips in this period.'); return; }
    var head = ['Date', 'Tug provided', 'Type', 'Location', 'Purpose', 'Agent', 'Vessel', 'Vessel 2 (STS)', 'Agent 2 (STS)', 'STS stage', 'Bill to', 'Start', 'End', 'Waiting hours', 'HSD used (L)', 'Fuel note'].concat(B ? ['Diesel rate (Rs/L)', 'Diesel cost (Rs)'] : []).concat(['Remarks', 'Recorded by']);
    var line = function (t) { var f = fuelOf(t); return [t.date, vn(t.vid), t.sts ? 'STS' : 'One vessel', t.location, t.purpose, t.agent, t.sts ? t.ship1 : t.ship, t.sts ? t.ship2 : '', t.sts ? (t.agent2 || t.agent) : '', t.sts ? t.stsStage || '' : '', billTxt(t), t.start || '', t.end || '', +hrs(t.wait).toFixed(2), f.litres != null ? Math.round(f.litres) : '', f.note].concat(B ? [f.rate ? +f.rate.toFixed(2) : '', f.cost != null ? Math.round(f.cost) : ''] : []).concat([t.remarks || '', t.byName || t.by || '']); };
    var vids = onlyVid ? [onlyVid] : tugs().map(function (v) { return v.id; }).filter(function (id) { return rows.some(function (t) { return t.vid === id; }); });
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
    var f = fuelOf(t), B = boss(), v = tugs().filter(function (x) { return x.id === t.vid; })[0] || {};
    var co = (DB.companies || []).filter(function (c) { return c && (c.id === v.company || c.id === v.companyId || c.name === v.owner); })[0] || (DB.companies || [])[0] || {};
    var row = function (k, val) { return '<tr><td style="padding:7px 10px;border:1px solid #cbd5e1;background:#f1f5f9;font-weight:700;width:34%">' + k + '</td><td style="padding:7px 10px;border:1px solid #cbd5e1">' + E(val || '—') + '</td></tr>'; };
    var html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Trip slip — ' + E(vn(t.vid)) + ' — ' + E(t.date) + '</title><style>body{font-family:Arial,sans-serif;margin:28px;color:#0f172a}h1{font-size:20px;margin:0}table{border-collapse:collapse;width:100%;font-size:14px;margin-top:14px}@media print{button{display:none}}</style></head><body>'
      + '<div style="display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #1877f2;padding-bottom:8px"><div><h1>' + E(co.name || 'TugWatch') + '</h1><div style="font-size:12px;color:#475569">Tug trip slip</div></div><div style="font-size:12px;color:#475569">Printed ' + new Date().toLocaleString('en-IN') + '</div></div>'
      + '<table>' + row('Tug provided', vn(t.vid)) + row('Date', fd(t.date)) + row('Time', (t.start || '') + (t.end ? ' – ' + t.end : '')) + row('Location', t.location) + row('Purpose', t.purpose) + (t.sts ? row('Job', 'STS — ship to ship' + (t.stsStage ? ' · ' + t.stsStage : '')) + row('Vessel 1 (discharging / mother)', t.ship1) + row('Agent — vessel 1', t.agent) + row('Vessel 2 (receiving / daughter)', t.ship2) + row('Agent — vessel 2', t.agent2 || t.agent) + row('Bill to', billTxt(t)) : row('Agent', t.agent) + row('Vessel', t.ship)) + row('Waiting hours', hfmt(hrs(t.wait)))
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
})();
