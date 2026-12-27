/* TugWatch v9.39 — fuel checks shared by the app and the daily email (same file in functions/fuel-core.js)
   days()     one summary per vessel per day from DB.hsd
   checks()   fuel that went up with no delivery, fuel missing between days, closing that does not add up,
              hour meter not moving while the engine ran, litres per hour far from that vessel's normal
   missing()  vessels that have not sent a fuel log
   lphMonthly() M/E litres per running hour, per vessel per month
   costs()    fuel cost per vessel and per job (Master / Admin only in the app) */
(function (root) {
  'use strict';
  var arr = function (v) { return (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.keys(v).map(function (k) { return v[k]; }) : []).filter(Boolean); };
  var num = function (x) { if (x === '' || x == null) return null; if (typeof x === 'number') return isFinite(x) ? x : null; var n = +String(x).replace(/,/g, ''); return isFinite(n) ? n : null; };
  var mins = function (h) { if (h == null || h === '') return 0; var s = String(h), m = s.match(/^(\d+)[:.](\d{1,2})$/); if (m) return +m[1] * 60 + +m[2]; var n = +s; return isFinite(n) ? Math.round(n * 60) : 0; };
  var addD = function (d, n) { return new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10); };
  var gap = function (a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); };
  var fmtN = function (n) { return Math.round(n).toLocaleString('en-IN'); };
  var dmy = function (d) { var p = String(d).split('-'); var M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; return p.length === 3 ? +p[2] + ' ' + M[+p[1] - 1] : d; };

  function tripLitres(t) {
    var me = num(t.me && t.me.cons) || 0, dg = num(t.dg && t.dg.cons) || 0;
    if (me || dg) return me + dg; return num(t.hsd && t.hsd.cons) || 0;
  }
  /* 9.99.2: the day list is remembered until the fuel log changes (reports asked for it again for every tug and month) */
  var DAYC = { h: null, r: -1, t: 0, v: null };
  function days(hsd) {
    var rev = (typeof window !== 'undefined' && window.__twDataRev) || 0, now = Date.now();
    if (DAYC.v && DAYC.h === hsd && DAYC.r === rev && now - DAYC.t < 60000) return DAYC.v;
    var v = days0(hsd); DAYC = { h: hsd, r: rev, t: now, v: v }; return v;
  }
  function days0(hsd) {
    var by = {};
    Object.keys(hsd || {}).forEach(function (k) {
      var e = hsd[k]; if (!e || !e.vessel || !e.date || !Array.isArray(e.trips)) return;
      var trips = e.trips.filter(Boolean); if (!trips.length) return;
      var d = { date: e.date, vid: e.vessel, trips: trips, recv: 0, used: 0, meL: 0, meMin: 0, dgL: 0 };
      trips.forEach(function (t) {
        var h = t.hsd || {}; d.recv += num(h.recv) || 0; d.used += tripLitres(t);
        d.meL += num(t.me && t.me.cons) || 0; d.dgL += num(t.dg && t.dg.cons) || 0; d.meMin += mins(t.me && t.me.hrs);
      });
      var f = trips[0].hsd || {}, l = trips[trips.length - 1].hsd || {};
      d.open = num(f.open); d.close = num(l.close);
      var lm = trips[trips.length - 1].me || {};
      d.pr = num(lm.pr); d.sr = num(lm.sr); d.prpm = num(lm.prpm); d.srpm = num(lm.srpm);
      (by[e.vessel] = by[e.vessel] || []).push(d);
    });
    Object.keys(by).forEach(function (v) { by[v].sort(function (a, b) { return a.date < b.date ? -1 : 1; }); });
    return by;
  }
  function median(a) { if (!a.length) return null; var s = a.slice().sort(function (x, y) { return x - y; }); var m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }

  function checks(hsd, vessels, o) {
    o = o || {}; var today = o.today, from = addD(today, -(o.lookback || 30)), out = [], by = days(hsd);
    var vn = {}; arr(vessels).forEach(function (v) { vn[v.id] = v.name || v.id; });
    var tol = o.tolerance || 20;
    Object.keys(by).forEach(function (vid) {
      var L = by[vid], name = vn[vid] || vid;
      var push = function (kind, date, what, extra) { out.push(Object.assign({ key: 'fuelchk|' + kind + '|' + vid + '|' + date + (extra && extra.side ? '|' + extra.side : ''), kind: kind, vid: vid, who: name, date: date, what: what }, extra || {})); };
      /* normal litres per M/E hour for this vessel (last 120 days) */
      var samples = L.filter(function (d) { return d.date >= addD(today, -120) && d.meMin >= 60 && d.meL > 0; }).map(function (d) { return d.meL / (d.meMin / 60); });
      var norm = samples.length >= 8 ? median(samples) : null;
      L.forEach(function (d, i) {
        if (d.date < from || d.date > today) return;
        /* closing must equal opening + received − used, trip by trip */
        d.trips.forEach(function (t, j) {
          var h = t.hsd || {}, op = num(h.open), cl = num(h.close); if (op == null || cl == null || (!op && !cl)) return;
          var gv = num(h.out) || 0, exp = op + (num(h.recv) || 0) - tripLitres(t) - gv; /* diesel given out (crane, other vessel …) is part of the sum */
          if (Math.abs(exp - cl) > 5) push('arith', d.date, 'Closing stock does not add up on ' + dmy(d.date) + ': ' + fmtN(op) + ' + ' + fmtN(num(h.recv) || 0) + ' received − ' + fmtN(tripLitres(t)) + ' used' + (gv ? ' − ' + fmtN(gv) + ' given out' : '') + ' = ' + fmtN(exp) + ' L, but closing is ' + fmtN(cl) + ' L (difference ' + fmtN(Math.abs(cl - exp)) + ' L)', { side: 't' + j, diff: cl - exp });
          if (j > 0) { var pc = num((d.trips[j - 1].hsd || {}).close); if (pc != null && op != null && Math.abs(op - pc) > tol) push(op > pc ? 'gain' : 'loss', d.date, (op > pc ? 'Fuel went UP ' : 'Fuel MISSING ') + fmtN(Math.abs(op - pc)) + ' L between two entries on ' + dmy(d.date) + ' (closing ' + fmtN(pc) + ' → next opening ' + fmtN(op) + ')', { side: 'in' + j, diff: op - pc }); }
        });
        /* day to day */
        var p = L[i - 1];
        if (p && p.close != null && d.open != null && gap(p.date, d.date) <= 3) {
          var df = d.open - p.close;
          if (df > tol) push('gain', d.date, 'Fuel went UP ' + fmtN(df) + ' L with no delivery: closing ' + fmtN(p.close) + ' L on ' + dmy(p.date) + ' → opening ' + fmtN(d.open) + ' L on ' + dmy(d.date), { diff: df });
          else if (df < -tol) push('loss', d.date, 'Fuel MISSING ' + fmtN(-df) + ' L: closing ' + fmtN(p.close) + ' L on ' + dmy(p.date) + ' → opening ' + fmtN(d.open) + ' L on ' + dmy(d.date), { diff: df });
        }
        /* litres per hour far from normal */
        if (norm && d.meMin >= 60 && d.meL > 0) {
          var r = d.meL / (d.meMin / 60);
          if (r > norm * ((o && o.hi) || 1.6) || r < norm * ((o && o.lo) || 0.5)) push('lph', d.date, 'M/E used ' + Math.round(r) + ' L per hour on ' + dmy(d.date) + ' — normal for this vessel is about ' + Math.round(norm) + ' L/hr (' + fmtN(d.meL) + ' L in ' + Math.floor(d.meMin / 60) + ':' + String(d.meMin % 60).padStart(2, '0') + ' h)', { ratio: r / norm });
        }
      });
      /* hour meter / RPM counter not moving while the M/E ran (2+ running days in a row) */
      [['pr', 'port hour meter'], ['sr', 'starboard hour meter'], ['prpm', 'port RPM counter'], ['srpm', 'starboard RPM counter']].forEach(function (f) {
        var run = L.filter(function (d) { return d.meMin >= 60 && d[f[0]] != null && d[f[0]] > 0; });
        if (run.length < 3) return;
        var last = run[run.length - 1]; if (last.date < from) return;
        var k = run.length - 1, same = 0; while (k > 0 && run[k - 1][f[0]] === last[f[0]]) { same++; k--; }
        if (same >= 2) push('stuck', last.date, 'M/E ' + f[1] + ' stuck at ' + last[f[0]] + ' since ' + dmy(run[k].date) + ' although the engine ran ' + (same + 1) + ' days — check or repair the meter', { side: f[0], since: run[k].date });
      });
    });
    return out.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  }

  function expected(hsd, vessels, cfg, today) {
    cfg = cfg || {}; var by = days(hsd), list = arr(vessels);
    if (cfg.vessels && Object.keys(cfg.vessels).length) return list.filter(function (v) { return cfg.vessels[v.id]; });
    return list.filter(function (v) { var L = by[v.id] || []; return L.length && L[L.length - 1].date >= addD(today, -30); });
  }
  function missing(hsd, vessels, cfg, today, nowHM) {
    cfg = cfg || {}; if (cfg.on === false) return [];
    var by = days(hsd), out = [], cut = cfg.by || '11:00', back = cfg.back || 3;
    expected(hsd, vessels, cfg, today).forEach(function (v) {
      var have = {}; (by[v.id] || []).forEach(function (d) { have[d.date] = 1; });
      for (var i = 1; i <= back; i++) {
        var d = addD(today, -i);
        if (i === 1 && nowHM != null && nowHM < cut) continue; /* yesterday's log is not late until the set time today */
        if (!have[d]) out.push({ key: 'fuelmiss|' + v.id + '|' + d, vid: v.id, who: v.name, date: d, what: 'No fuel log received for ' + dmy(d) + (i === 1 ? ' (expected by ' + cut + ' today)' : '') });
      }
    });
    return out;
  }

  function lphMonthly(hsd) {
    var by = days(hsd), out = {};
    Object.keys(by).forEach(function (vid) {
      var m = {}; by[vid].forEach(function (d) { if (d.meMin <= 0 || d.meL <= 0) return; var ym = d.date.slice(0, 7); m[ym] = m[ym] || { L: 0, min: 0, days: 0 }; m[ym].L += d.meL; m[ym].min += d.meMin; m[ym].days++; });
      out[vid] = {}; Object.keys(m).forEach(function (ym) { out[vid][ym] = { lph: m[ym].L / (m[ym].min / 60), L: m[ym].L, hrs: m[ym].min / 60, days: m[ym].days }; });
    });
    return out;
  }

  /* price per litre: receipts of the vessel in the period → any receipt of the vessel before → fleet → manual rate */
  function rateOf(r) { var q = num(r.qty), t = num(r.total), rt = num(r.rate); if (q && t) return t / q; return rt || null; }
  function costs(hsd, receipts, vessels, cfg, from, to) {
    cfg = cfg || {}; var rec = arr(receipts).filter(function (r) { return rateOf(r) && num(r.qty); }), manual = num(cfg.rate);
    var wavg = function (list) { var q = 0, c = 0; list.forEach(function (r) { var qq = num(r.qty); q += qq; c += qq * rateOf(r); }); return q ? c / q : null; };
    var rateFor = function (vid) {
      var a = wavg(rec.filter(function (r) { return r.vessel === vid && r.date >= from && r.date <= to; })); if (a) return [a, 'bunker receipts in this period'];
      var b = rec.filter(function (r) { return r.vessel === vid && r.date <= to; }).sort(function (x, y) { return x.date < y.date ? 1 : -1; })[0]; if (b) return [rateOf(b), 'last bunker receipt (' + b.date + ')'];
      var c = wavg(rec.filter(function (r) { return r.date <= to; })); if (c) return [c, 'fleet average of bunker receipts'];
      return manual ? [manual, 'rate set in Fuel cost settings'] : [null, 'no rate — add bunker receipts with a rate, or set a rate'];
    };
    var vn = {}; arr(vessels).forEach(function (v) { vn[v.id] = v.name || v.id; });
    var by = days(hsd), per = [], jobs = [];
    Object.keys(by).forEach(function (vid) {
      var R = rateFor(vid), L = 0, meMin = 0, n = 0;
      by[vid].forEach(function (d) {
        if (d.date < from || d.date > to) return; L += d.used; meMin += d.meMin; n++;
        d.trips.forEach(function (t) {
          var lt = tripLitres(t); if (!lt) return;
          jobs.push({ date: d.date, vid: vid, vessel: vn[vid] || vid, job: t.job || t.status || '', assisted: t.assisted || '', route: t.route || '', meHrs: mins(t.me && t.me.hrs) / 60, litres: lt, rate: R[0], cost: R[0] ? lt * R[0] : null });
        });
      });
      if (n) per.push({ vid: vid, vessel: vn[vid] || vid, days: n, litres: L, meHrs: meMin / 60, rate: R[0], rateFrom: R[1], cost: R[0] ? L * R[0] : null });
    });
    var byJob = {}; jobs.forEach(function (j) { var k = (j.job || '(no purpose written)').toUpperCase().trim(); byJob[k] = byJob[k] || { job: k, n: 0, litres: 0, cost: 0 }; byJob[k].n++; byJob[k].litres += j.litres; byJob[k].cost += j.cost || 0; });
    return { per: per.sort(function (a, b) { return b.litres - a.litres; }), jobs: jobs.sort(function (a, b) { return a.date < b.date ? 1 : -1; }), byJob: Object.keys(byJob).map(function (k) { return byJob[k]; }).sort(function (a, b) { return b.litres - a.litres; }) };
  }

  var API = { tripLitres: tripLitres, days: days, checks: checks, missing: missing, expected: expected, lphMonthly: lphMonthly, costs: costs, mins: mins, addD: addD };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.TWFuelCore = API;
})(typeof window !== 'undefined' ? window : this);
