/* ═══════════════════════════════════════════════════════════════════════
   📊 Cost per day — boat running cost and crew cost per day
   For any dates: per boat → crew salary (days on board, unpaid leave taken
   off), ration, diesel used (litres × bunker rate), repairs & equipment,
   port dues, purchase orders, other expenses → total ÷ days.
   Crew tab: each person's salary per day and cost for the dates.
   Admins only. Master chooses which costs count (saved for everyone).
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function L(k) { return (window.DB && Array.isArray(DB[k]) ? DB[k] : []).filter(Boolean); }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function fd(d) { try { return fmtDate(String(d).slice(0, 10)); } catch (e) { return d; } }
  function num(x) { var n = parseFloat(String(x == null ? '' : x).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? 0 : n; }
  function rs(n) { return '₹' + Math.round(+n || 0).toLocaleString('en-IN'); }
  function d10(x) { return String(x || '').slice(0, 10); }
  function U(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim(); }
  function isA() { return window.CU && (CU.role === 'master' || CU.role === 'admin'); }
  function isM() { return window.CU && CU.role === 'master'; }
  function days(a, b) { return a && b && a <= b ? Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5) + 1 : 0; }
  function maxd(a, b) { return !a ? b : !b ? a : a > b ? a : b; }
  function mind(a, b) { return !a ? b : !b ? a : a < b ? a : b; }
  function cfg() { DB.masterConfig = DB.masterConfig || {}; return DB.masterConfig.dayCost || {}; }
  function inP(d, F, T) { d = d10(d); return d && d >= F && d <= T; }

  var COLS = [
    ['crew', '👷 Crew salary'], ['ration', '🥫 Ration'], ['diesel', '⛽ Diesel used'], ['repairs', '🔧 Repairs & equipment'],
    ['port', '⚓ Port dues'], ['po', '🧾 Purchase orders'], ['other', '💰 Other expenses']
  ];
  var DEF_ON = { crew: 1, ration: 1, diesel: 1, repairs: 1, port: 1, po: 0, other: 1 };
  function on(k) { var c = cfg().cols; return c && k in c ? !!c[k] : !!DEF_ON[k]; }

  /* unpaid leave days for one person between F and T */
  function lwop(p, F, T) {
    var n = 0; L('leaveRecords').forEach(function (l) {
      if (l.status !== 'Approved' || !/LWOP|\bLOP\b|loss of pay|without pay|unpaid/i.test(l.leaveType || '')) return;
      if (!(l.crewId && l.crewId === p.id) && U(l.crewName) !== U(p.name)) return;
      n += days(maxd(d10(l.from), F), mind(d10(l.to), T));
    }); return n;
  }
  /* everyone who was on a boat between F and T, with their days */
  window.twCrewDays = function (F, T) {
    var out = [], vByName = {};
    L('vessels').forEach(function (v) { vByName[U(v.name)] = v.id; });
    L('crew').forEach(function (c) {
      if (!c.vessel) return; var a = maxd(F, d10(c.son)), b = T;
      if (c.arriving && c.arrDate && d10(c.arrDate) > a) a = d10(c.arrDate);
      out.push({ p: c, vid: c.vessel, from: a, to: b, now: true });
    });
    L('exCrew').forEach(function (c) {
      var rel = d10(c.relieve); if (!rel || rel < F) return;
      var vid = vByName[U(c.vessels)] || ''; if (!vid) String(c.vessels || '').split(/[,/]/).forEach(function (x) { if (!vid && vByName[U(x)]) vid = vByName[U(x)]; });
      if (!vid) return;
      out.push({ p: c, vid: vid, from: maxd(F, d10(c.join)), to: mind(T, rel), now: false });
    });
    out.forEach(function (r) {
      r.sal = num(r.p.sal); r.rate = r.sal * 12 / 365; r.onb = days(r.from, r.to); r.lw = Math.min(r.onb, lwop(r.p, r.from, r.to));
      r.paidDays = r.onb - r.lw; r.cost = r.rate * r.paidDays;
      var mm = {}; for (var d = r.from; d && d <= r.to; d = new Date(new Date(d + 'T12:00:00').getTime() + 864e5).toISOString().slice(0, 10)) mm[d.slice(0, 7)] = 1;
      r.paid = L('salaries').filter(function (s) { return mm[s.month] && (U(s.crewName) === U(r.p.name)); }).reduce(function (t, s) { return t + num(s.gross); }, 0);
    });
    return out.filter(function (r) { return r.onb > 0; });
  };
  function amt(r, keys) { for (var i = 0; i < keys.length; i++) { var n = num(r[keys[i]]); if (n) return n; } return 0; }
  function vOf(r) { return r.vessel || r.vesselId || ''; }

  window.twDayCost = function (F, T) {
    var N = days(F, T), V = {}, C = twCrewDays(F, T), rate = num(cfg().ration);
    L('vessels').forEach(function (v) { V[v.id] = { vid: v.id, name: v.name, crew: 0, ration: 0, rationEst: false, diesel: 0, litres: 0, dieselNote: '', repairs: 0, port: 0, po: 0, other: 0, heads: 0, crewDays: 0 }; });
    function add(vid, k, a) { if (V[vid] && a) V[vid][k] += a; }
    C.forEach(function (r) { if (!V[r.vid]) return; V[r.vid].crew += r.cost; V[r.vid].crewDays += r.onb; });
    L('rationOrders').forEach(function (r) { if (!inP(r.date || r.orderDate, F, T)) return; var t = amt(r, ['total', 'grandTotal', 'amount']); if (!t && Array.isArray(r.items)) r.items.forEach(function (i) { t += num(i.qty) * num(i.rate); }); add(vOf(r), 'ration', t); });
    if (rate) Object.keys(V).forEach(function (k) { var v = V[k]; if (!v.ration && v.crewDays) { v.ration = v.crewDays * rate; v.rationEst = true; } });
    try {
      var fc = window.TWFuelCore.costs(DB.hsd, DB.bunkerReceipts, DB.vessels, (DB.masterConfig || {}).fuelCost, F, T);
      (fc.per || []).forEach(function (p) { if (!V[p.vid]) return; V[p.vid].litres = p.litres; V[p.vid].diesel = p.cost || 0; V[p.vid].dieselNote = p.rate ? Math.round(p.litres).toLocaleString('en-IN') + ' L × ₹' + p.rate.toFixed(2) + ' (' + p.rateFrom + ')' : 'no diesel rate'; });
    } catch (e) {}
    L('maint').forEach(function (r) { if (inP(r.done, F, T)) add(vOf(r), 'repairs', num(r.cost)); });
    L('equipChanges').forEach(function (r) { if (inP(r.date, F, T)) add(vOf(r), 'repairs', num(r.cost)); });
    L('portDues').forEach(function (r) { if (!inP(r.date || r.arrival || r.departure, F, T)) return; var t = num(r.total); if (!t) ['pilotage', 'towage', 'agency', 'anchorage', 'dues', 'other'].forEach(function (k) { t += num(r[k]); }); add(vOf(r), 'port', t); });
    L('purchaseOrders').forEach(function (r) { if (inP(r.date, F, T) && !/cancel|reject/i.test(r.status || '')) add(vOf(r), 'po', num(r.total)); });
    L('expenses').forEach(function (r) {
      if (!inP(r.date, F, T) || (r.src && r.src.col)) return;           /* those came from a list already counted */
      var t = num(r.total || r.amount), c = String(r.cat || '');
      if (/ration|victual|provision/i.test(c)) { if (V[vOf(r)] && V[vOf(r)].rationEst) { V[vOf(r)].ration = 0; V[vOf(r)].rationEst = false; } add(vOf(r), 'ration', t); }
      else if (/port due|pilot|agency/i.test(c)) add(vOf(r), 'port', t);
      else if (/repair|maint|spare/i.test(c)) add(vOf(r), 'repairs', t);
      else add(vOf(r), 'other', t);
    });
    var R = Object.keys(V).map(function (k) { var v = V[k]; v.total = COLS.reduce(function (s, c) { return s + (on(c[0]) ? v[c[0]] : 0); }, 0); v.perDay = N ? v.total / N : 0; v.crewPerDay = N ? v.crew / N : 0; v.heads = N ? v.crewDays / N : 0; return v; })
      .filter(function (v) { return v.total > 0 || v.crewDays > 0; }).sort(function (a, b) { return b.perDay - a.perDay; });
    return { F: F, T: T, N: N, rows: R, crew: C };
  };

  window.twDayCostOpen = function (F, T, tab) {
    if (!isA()) { toast('Admins only'); return; }
    var t = td(); F = F || t.slice(0, 8) + '01'; T = T || t; tab = tab || 'boats';
    var D = twDayCost(F, T), sh = COLS.filter(function (c) { return on(c[0]); });
    var head = '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:end;margin-bottom:8px"><div class="fg" style="margin:0"><label class="fl">From</label><input class="fi" type="date" id="dc-f" value="' + F + '"></div><div class="fg" style="margin:0"><label class="fl">To</label><input class="fi" type="date" id="dc-t" value="' + T + '"></div>'
      + '<button class="btn btn-ghost btn-sm" data-dcq="m0">This month</button><button class="btn btn-ghost btn-sm" data-dcq="m1">Last month</button><button class="btn btn-ghost btn-sm" data-dcq="y">Last 12 months</button></div>'
      + '<div style="display:flex;gap:6px;margin-bottom:8px"><button class="btn btn-sm ' + (tab === 'boats' ? 'btn-primary' : 'btn-ghost') + '" data-dct="boats">🚢 Per boat</button><button class="btn btn-sm ' + (tab === 'crew' ? 'btn-primary' : 'btn-ghost') + '" data-dct="crew">👷 Crew per day</button>' + (isM() ? '<button class="btn btn-sm ' + (tab === 'set' ? 'btn-primary' : 'btn-ghost') + '" data-dct="set">⚙️ What counts</button>' : '') + '<button class="btn btn-ghost btn-sm" id="dc-csv" style="margin-left:auto">📥 Excel (CSV)</button></div>';
    var body = '', th = 'style="padding:6px 8px;text-align:right;white-space:nowrap"', tdr = 'style="padding:5px 8px;text-align:right;white-space:nowrap"';
    if (tab === 'boats') {
      var tot = { total: 0, perDay: 0 }; sh.forEach(function (c) { tot[c[0]] = 0; });
      body = D.rows.length ? '<div style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:13px"><thead><tr style="background:var(--bg2,#f1f5f9)"><th style="padding:6px 8px;text-align:left">Boat</th><th ' + th + '>Crew on board</th>' + sh.map(function (c) { return '<th ' + th + '>' + c[1] + '</th>'; }).join('') + '<th ' + th + '>Total</th><th ' + th + '>Per day</th><th ' + th + '>Crew / day</th></tr></thead><tbody>'
        + D.rows.map(function (v) { tot.total += v.total; tot.perDay += v.perDay; sh.forEach(function (c) { tot[c[0]] += v[c[0]]; }); return '<tr style="border-top:1px solid var(--b1)"><td style="padding:5px 8px"><b>' + E(v.name) + '</b></td><td ' + tdr + '>' + (v.heads ? v.heads.toFixed(1) : '—') + '</td>' + sh.map(function (c) { var x = v[c[0]], tip = c[0] === 'diesel' ? v.dieselNote : c[0] === 'ration' && v.rationEst ? 'estimated: ₹' + num(cfg().ration) + ' per person per day' : ''; return '<td ' + tdr + (tip ? ' title="' + E(tip) + '"' : '') + '>' + (x ? (c[0] === 'ration' && v.rationEst ? '~' : '') + rs(x) : '—') + '</td>'; }).join('') + '<td ' + tdr + '><b>' + rs(v.total) + '</b></td><td ' + tdr + '><b style="color:var(--accent)">' + rs(v.perDay) + '</b></td><td ' + tdr + '>' + rs(v.crewPerDay) + '</td></tr>'; }).join('')
        + '<tr style="border-top:2px solid var(--b2,#94a3b8);font-weight:700"><td style="padding:6px 8px">Fleet</td><td></td>' + sh.map(function (c) { return '<td ' + tdr + '>' + rs(tot[c[0]]) + '</td>'; }).join('') + '<td ' + tdr + '>' + rs(tot.total) + '</td><td ' + tdr + '>' + rs(tot.perDay) + '</td><td></td></tr></tbody></table></div>'
        : '<div style="color:var(--t3)">No costs or crew found for these dates.</div>';
      body += '<div style="font-size:12px;color:var(--t3);margin-top:8px">' + D.N + ' days. Crew salary = monthly salary × 12 ÷ 365 per day, for the days on board, minus unpaid leave (LWOP). Diesel = litres used in the fuel logs × bunker rate (hover to see). Expenses made with 💰 Costs → Expenses are not counted twice. Amounts only — nothing is invoiced.</div>';
    } else if (tab === 'crew') {
      var C = D.crew.slice().sort(function (a, b) { return String(a.vid).localeCompare(String(b.vid)) || b.rate - a.rate; });
      var vn = {}; L('vessels').forEach(function (v) { vn[v.id] = v.name; });
      body = C.length ? '<div style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:13px"><thead><tr style="background:var(--bg2,#f1f5f9)"><th style="padding:6px 8px;text-align:left">Name</th><th style="padding:6px 8px;text-align:left">Boat</th><th ' + th + '>Salary / month</th><th ' + th + '>Per day</th><th ' + th + '>Days on board</th><th ' + th + '>Unpaid leave</th><th ' + th + '>Cost for dates</th><th ' + th + '>Salary paid (months)</th></tr></thead><tbody>'
        + C.map(function (r) { return '<tr style="border-top:1px solid var(--b1)"><td style="padding:5px 8px"><b>' + E(r.p.name) + '</b> <span style="font-size:11.5px;color:var(--t3)">' + E(r.p.role || '') + (r.now ? '' : ' · signed off ' + fd(r.p.relieve)) + '</span></td><td style="padding:5px 8px">' + E(vn[r.vid] || '') + '</td><td ' + tdr + '>' + (r.sal ? rs(r.sal) : '<span style="color:var(--warn)">not set</span>') + '</td><td ' + tdr + '><b>' + rs(r.rate) + '</b></td><td ' + tdr + '>' + r.onb + '</td><td ' + tdr + '>' + (r.lw || '—') + '</td><td ' + tdr + '>' + rs(r.cost) + '</td><td ' + tdr + '>' + (r.paid ? rs(r.paid) : '—') + '</td></tr>'; }).join('') + '</tbody></table></div>'
        : '<div style="color:var(--t3)">No crew on board for these dates.</div>';
      body += '<div style="font-size:12px;color:var(--t3);margin-top:8px">Days on board start from the sign-on date (or arrival date) and stop at sign-off. "Salary paid" is what was entered in Salary for the months touched, to compare.</div>';
    } else {
      var c = cfg();
      body = '<div style="font-size:13px;margin-bottom:6px">Tick the costs that count in the total. Saved for all admins.</div>' + COLS.map(function (x) { return '<label style="display:block;font-size:14px;margin:4px 0"><input type="checkbox" data-dcc="' + x[0] + '"' + (on(x[0]) ? ' checked' : '') + '> ' + x[1] + (x[0] === 'po' ? ' <span style="font-size:12px;color:var(--t3)">(off by default — POs often become repairs or expenses too)</span>' : '') + '</label>'; }).join('')
        + '<div class="fg" style="margin-top:10px"><label class="fl">Ration ₹ per person per day — used only when a boat has no ration orders or ration expenses</label><input class="fi" type="number" id="dc-rr" value="' + E(c.ration || '') + '" placeholder="e.g. 250" style="max-width:180px"></div><button class="btn btn-primary" id="dc-save">Save</button>';
    }
    window.__twBox('tw-dc', '📊 Cost per day', fd(F) + ' – ' + fd(T), head + body, 1100);
    function re(f, t2, tb) { twDayCostOpen(f || $i('dc-f').value, t2 || $i('dc-t').value, tb || tab); }
    $i('dc-f').onchange = $i('dc-t').onchange = function () { re(); };
    document.querySelectorAll('#tw-dc [data-dct]').forEach(function (b) { b.onclick = function () { re(null, null, b.getAttribute('data-dct')); }; });
    document.querySelectorAll('#tw-dc [data-dcq]').forEach(function (b) { b.onclick = function () {
      var q = b.getAttribute('data-dcq'), n = new Date(t + 'T12:00:00'), f, e;
      if (q === 'm0') { f = t.slice(0, 8) + '01'; e = t; }
      else if (q === 'm1') { var p = new Date(n.getFullYear(), n.getMonth() - 1, 1, 12); f = p.toISOString().slice(0, 10); e = new Date(n.getFullYear(), n.getMonth(), 0, 12).toISOString().slice(0, 10); }
      else { var y = new Date(n.getFullYear() - 1, n.getMonth(), n.getDate() + 1, 12); f = y.toISOString().slice(0, 10); e = t; }
      re(f, e);
    }; });
    var sv = $i('dc-save'); if (sv) sv.onclick = function () { var c = {}; document.querySelectorAll('#tw-dc [data-dcc]').forEach(function (x) { c[x.getAttribute('data-dcc')] = x.checked ? 1 : 0; }); DB.masterConfig.dayCost = { cols: c, ration: num($i('dc-rr').value) || '' }; try { saveDB(); TWSync.syncNow(['masterConfig']); audit('📊 Cost per day settings changed', 'var(--accent)'); } catch (e) {} toast('Saved ✓', 'var(--ok)'); re(null, null, 'boats'); };
    $i('dc-csv').onclick = function () {
      var q = function (s) { s = String(s == null ? '' : s); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }, rows;
      if (tab === 'crew') rows = [['Name', 'Role', 'Boat', 'Salary per month', 'Per day', 'Days on board', 'Unpaid leave days', 'Cost for dates', 'Salary paid']].concat(D.crew.map(function (r) { return [r.p.name, r.p.role || '', (L('vessels').filter(function (v) { return v.id === r.vid; })[0] || {}).name || '', Math.round(r.sal), r.rate.toFixed(2), r.onb, r.lw, Math.round(r.cost), Math.round(r.paid)]; }));
      else rows = [['Boat', 'Crew on board'].concat(sh.map(function (c) { return c[1].replace(/^\S+ /, ''); }), ['Total', 'Per day', 'Crew per day'])].concat(D.rows.map(function (v) { return [v.name, v.heads.toFixed(1)].concat(sh.map(function (c) { return Math.round(v[c[0]]); }), [Math.round(v.total), Math.round(v.perDay), Math.round(v.crewPerDay)]); }));
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(function (r) { return r.map(q).join(','); }).join('\n')], { type: 'text/csv' }));
      a.download = 'Cost per day ' + F + ' to ' + T + (tab === 'crew' ? ' crew' : '') + '.csv'; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 500);
    };
  };

  /* buttons: Master controls, Salary page, Expenses page */
  try { TWUI.ensure('tw-daycost-btns', function () {
    if (!isA()) return;
    [['p-salary'], ['p-expenses']].forEach(function (x) { var p = $i(x[0]); if (!p || !p.classList.contains('on') || p.querySelector('.tw-dc-b')) return; var h = p.querySelector('.page-hdr'); if (h) h.insertAdjacentHTML('beforeend', (x[0] === 'p-salary' ? '<button class="btn btn-outline btn-sm" onclick="go(\'crew-pay\')">🗓 Monthly salary sheet (boat-wise, bank details)</button>' : '') + '<button class="btn btn-outline btn-sm tw-dc-b" onclick="twDayCostOpen(null,null,\'' + (x[0] === 'p-salary' ? 'crew' : 'boats') + '\')">📊 Cost per day</button>'); });
    var l = document.querySelector('#p-master-controls .tw-mc-links'); if (l && !l.querySelector('.tw-dc-m')) l.insertAdjacentHTML('afterbegin', '<button class="tw-mc-l tw-dc-m" onclick="twDayCostOpen()"><span>📊</span>Cost per day</button>');
  }); } catch (e) {}
})();
