/* ═══════════════════════════════════════════════════════════════════════
   TugWatch 9.99.84 — diesel per trip when a tug does several jobs in a day
   The daily HSD log gives the whole day's diesel. For each tug and day:
   1. a fuel-log entry whose "Vessel assisted" matches a trip's vessel goes to that trip
      (shared equally if two trips served the same vessel);
   2. whatever is left of the day's diesel — entries with no vessel written, or only a day
      total — is split between the trips that got nothing, by their hours (start–end)
      or equally when times are missing;
   3. entries for vessels that are not in the Trip register stay with the tug's own work.
   Diesel typed on a trip by hand is kept and taken out of the day first.
   Trip register: "⛽ Fetch diesel" fills every trip in the period from the fuel log.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  function $i(id) { return document.getElementById(id); }
  function trips() { return Array.isArray(DB.tripRegister) ? DB.tripRegister : []; }
  function nm(s) { return String(s || '').toUpperCase().replace(/\b(M\.?\s?V|M\.?\s?T|MV|MT|M\/V|M\/T|SS|TUG)\b\.?/g, ' ').replace(/[^A-Z0-9]+/g, ' ').trim(); }
  function same(a, b) { a = nm(a); b = nm(b); if (!a || !b) return false; if (a === b) return true; var s = a.length < b.length ? a : b, l = s === a ? b : a; return s.length >= 4 && (' ' + l + ' ').indexOf(' ' + s + ' ') >= 0; }
  function mm(v) { var m = String(v || '').match(/^(\d{1,2}):(\d{2})/); return m ? +m[1] * 60 + +m[2] : null; }
  function dur(t) { var s = mm(t.start), e = mm(t.end); if (s == null || e == null) return 0; var d = e - s; if (d <= 0) d += 1440; return d; }
  function hm(m) { return Math.floor(m / 60) + ':' + String(Math.round(m % 60)).padStart(2, '0'); }
  function typed(t) { return t && t.diesel != null && t.diesel !== '' && !isNaN(+t.diesel) && !/^fuel log/.test(t.dieselHow || ''); }
  function namesOf(t) { return [t.ship1, t.ship2, t.ship].filter(Boolean).map(function (n) { return String(n).split('⇄'); }).reduce(function (a, b) { return a.concat(b); }, []).map(function (s) { return s.trim(); }).filter(Boolean); }
  function real(t) { return t && !t.plan; }

  var CACHE = {};
  function dayPlan(vid, date, extra) {
    var C = window.TWFuelCore; if (!C) return null;
    var R; try { R = C.costs(DB.hsd || {}, DB.bunkerReceipts || [], DB.vessels || [], (DB.masterConfig && DB.masterConfig.fuelCost) || {}, date, date); } catch (e) { return null; }
    var per = (R.per || []).filter(function (p) { return p.vid === vid; })[0];
    var jobs = (R.jobs || []).filter(function (j) { return j.vid === vid && j.date === date; });
    var dayL = per ? per.litres : jobs.reduce(function (a, j) { return a + (j.litres || 0); }, 0);
    var rate = per ? per.rate : (jobs[0] && jobs[0].rate);
    if (!dayL && !jobs.length) return { none: 1 };
    var T = trips().filter(function (t) { return real(t) && t.vid === vid && t.date === date && (!extra || t.id !== extra.id); });
    if (extra) T = T.concat([extra]);
    var out = {}; T.forEach(function (t) { out[t.id] = { L: 0, from: [] }; });
    var fixed = 0; T.forEach(function (t) { if (typed(t)) { out[t.id].typed = +t.diesel; fixed += +t.diesel; } });
    var open = T.filter(function (t) { return !typed(t); });
    var matchedL = 0, otherL = 0;
    jobs.forEach(function (j) {
      var who = open.filter(function (t) { return namesOf(t).some(function (n) { return same(j.assisted, n); }); });
      if (who.length) { who.forEach(function (t) { out[t.id].L += j.litres / who.length; out[t.id].from.push(j.assisted); }); matchedL += j.litres; }
      else if (nm(j.assisted) && !T.some(function (t) { return namesOf(t).some(function (n) { return same(j.assisted, n); }); })) otherL += j.litres; /* another vessel — the tug's own work */
    });
    var rest = Math.max(0, dayL - matchedL - otherL - fixed);
    var empty = open.filter(function (t) { return !out[t.id].L; });
    if (empty.length && rest > 0) {
      var allTimed = empty.every(function (t) { return dur(t) > 0; }), tot = empty.reduce(function (a, t) { return a + dur(t); }, 0);
      empty.forEach(function (t) { var w = allTimed && tot ? dur(t) / tot : 1 / empty.length; out[t.id].L = rest * w; out[t.id].split = { n: empty.length, how: allTimed && tot ? 'hours' : 'equal', mine: dur(t), tot: tot, rest: rest }; });
    }
    return { dayL: dayL, rate: rate, out: out, n: T.length, otherL: otherL, fixed: fixed };
  }

  function planFor(t) {
    var k = t.vid + '|' + t.date, now = Date.now(), c = CACHE[k];
    if (t.id === '__new' || !c || now - c.at > 1500) { var p = dayPlan(t.vid, t.date, t.id === '__new' || !trips().some(function (x) { return x && x.id === t.id; }) ? t : null); if (t.id === '__new') return p; c = CACHE[k] = { at: now, p: p }; }
    return c.p;
  }

  var prev = window.twTripFuelPlus;
  window.twTripFuelPlus = function (t, r) {
    try {
      if (!t || !t.vid || !t.date) return prev ? prev(t, r) : r;
      if (typed(t)) return prev ? prev(t, r) : r;
      var P = planFor(t); if (!P || P.none) return prev ? prev(t, r) : r;
      var o = P.out[t.id]; if (!o) return prev ? prev(t, r) : r;
      var L = o.L, note;
      if (o.from.length) note = P.n > 1 ? 'fuel log: "' + o.from.join('", "') + '" — 1 of ' + P.n + ' jobs that day' : 'matched "' + o.from[0] + '" in the HSD log';
      else if (o.split) note = o.split.n === 1 ? (P.n === 1 ? 'only trip that day — whole day\'s fuel' : 'rest of the day\'s fuel (' + Math.round(o.split.rest) + ' L) after the other jobs')
        : 'day\'s fuel split between ' + o.split.n + ' trips ' + (o.split.how === 'hours' ? 'by hours (' + hm(o.split.mine) + ' of ' + hm(o.split.tot) + ')' : 'equally (no times on the trips)');
      else return { how: 'nomatch', note: 'the HSD log of ' + (t.date || '') + ' has nothing left for this trip (check "Vessel assisted" names)' };
      var how = o.from.length ? 'match' : 'split';
      return { how: how === 'match' ? 'match' : 'day', note: note, litres: L, cost: P.rate ? L * P.rate : null, rate: P.rate, noRate: !P.rate };
    } catch (e) { return prev ? prev(t, r) : r; }
  };
  window.twTripDayPlan = dayPlan;

  /* ⛽ Fetch diesel — whole period, from the register */
  window.twTripFetchAll = function () {
    var from = '', to = '';
    try { var ins = document.querySelectorAll('.page.on input[type=date]'); from = ins[0] && ins[0].value; to = ins[1] && ins[1].value; } catch (e) {}
    var L = trips().filter(function (t) { return real(t) && (!from || t.date >= from) && (!to || t.date <= to); });
    var fill = 0, keep = 0, none = 0, changed = 0; CACHE = {};
    var res = {}; L.forEach(function (t) { if (typed(t)) { keep++; return; } var f = window.twTripFuel ? twTripFuel(Object.assign({}, t, { diesel: null, dieselHow: '' })) : null; res[t.id] = f; });
    L.forEach(function (t) {
      if (typed(t)) return; var f = res[t.id];
      if (!f || f.litres == null) { none++; return; }
      var v = Math.round(f.litres), how = 'fuel log: ' + f.note;
      if (t.diesel !== v || t.dieselHow !== how) { t.diesel = v; t.dieselHow = how; changed++; }
      fill++;
    });
    if (changed) { try { saveDB(); audit('⛽ Diesel fetched from the fuel log for ' + changed + ' trip(s) ' + (from || '') + ' – ' + (to || ''), 'var(--accent)'); } catch (e) {} }
    try { twRenderTrips(); } catch (e) {}
    uiAlert('⛽ Diesel from the fuel log' + (from ? ' (' + from + ' to ' + to + ')' : '') + ':\n\n• ' + fill + ' trip(s) filled' + (changed ? ' (' + changed + ' updated)' : '') + '\n• ' + keep + ' kept as typed by hand\n• ' + none + ' with no fuel log for that tug and day'
      + '\n\nWhen a tug did several jobs in a day: the fuel-log line for each vessel goes to its trip; what is left of the day is split between the other trips by their hours (or equally without times).');
  };

  /* button on the register */
  setInterval(function () {
    var btn = document.querySelector('.page.on button[onclick="twTripExcel()"]'); if (!btn || btn.parentElement.querySelector('.tw-trfetch')) return;
    if (!(window.CU && (CU.role === 'master' || CU.role === 'admin'))) return;
    var b = document.createElement('button'); b.className = 'btn btn-outline tw-trfetch'; b.textContent = '⛽ Fetch diesel'; b.title = 'Fill the diesel of every trip in this period from the HSD daily log'; b.onclick = window.twTripFetchAll;
    btn.insertAdjacentElement('afterend', b);
  }, 800);
})();
