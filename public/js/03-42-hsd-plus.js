/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.34.0 — HSD log helpers
   • 😴 No-movement day: one tap per vessel (or all) — carries yesterday's closing and hour-meter
     readings, optional D.G lighting hours / litres, back-dated too
   • Hour-meter readings: last readings shown in the daily log, warning when they are left empty
   • Normal fuel use per vessel (L/hour), learnt from your own logs (Master/Admin can set it):
     a day far above or below normal is flagged; fuel with no running hours is flagged
   • Alerts: HSD log missing for a day, stock going UP with no fuel received, unusual consumption
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var H = function () { return DB.hsd || {}; };
  var trips = function (e) { return e && Array.isArray(e.trips) ? e.trips.filter(Boolean) : []; };
  var med = function (a) { if (!a.length) return 0; a = a.slice().sort(function (x, y) { return x - y; }); var m = Math.floor(a.length / 2); return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
  var r1 = function (n) { return Math.round(n * 10) / 10; };
  var addD = function (d, n) { return new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10); };

  /* normal L/hour for a vessel: set by Master/Admin, otherwise the median of its own last 90 days */
  var NC = { k: '', t: 0, v: {} };
  function norm(vid) {   /* 9.99.2: remembered until the fuel log changes */
    var k = (window.__twDataRev || 0) + '|' + (DB.hsd === NC.h);
    if (NC.k !== k || Date.now() - NC.t > 60000) NC = { k: (window.__twDataRev || 0) + '|true', t: Date.now(), v: {}, h: DB.hsd };
    var set = JSON.stringify(((DB.masterConfig || {}).fuelNorms || {})[vid] || {}), c = NC.v[vid];
    if (c && c.set === set) return c.r;
    var r = norm0(vid); NC.v[vid] = { set: set, r: r }; return r;
  }
  function norm0(vid) {
    var set = ((DB.masterConfig || {}).fuelNorms || {})[vid] || {};
    var me = [], dg = [], cut = addD(today(), -90);
    if (!NC.raw) {   /* one pass over the fuel log for every tug */
      var R = {}, h = H();
      Object.keys(h).forEach(function (k) {
        var e = h[k]; if (!e || !e.vessel || !e.date || e.date < cut) return;
        var o = R[e.vessel] = R[e.vessel] || { me: [], dg: [] };
        trips(e).forEach(function (t) {
          var mc = +((t.me || {}).cons) || 0, dc = +((t.dg || {}).cons) || 0;
          if (mc > 0) { var mh = twHrs(t.me && t.me.hrs); if (mh >= 0.5) o.me.push(mc / mh); }
          if (dc > 0) { var dh = twHrs(t.dg && t.dg.hrs); if (dh >= 0.5) o.dg.push(dc / dh); }
        });
      });
      NC.raw = R;
    }
    var rw = NC.raw[vid] || { me: [], dg: [] }; me = rw.me; dg = rw.dg;
    return { me: +set.me || (me.length >= 3 ? r1(med(me)) : 0), dg: +set.dg || (dg.length >= 3 ? r1(med(dg)) : 0), meN: me.length, dgN: dg.length, meSet: !!+set.me, dgSet: !!+set.dg };
  }
  /* problems with one day's figures */
  function dayChecks(vid, meH, meL, dgH, dgL) {
    var w = [], n = norm(vid);
    if (meL > 0 && meH <= 0) w.push('M/E fuel ' + meL + ' L but no M/E running hours');
    if (dgL > 0 && dgH <= 0) w.push('D.G fuel ' + dgL + ' L but no D.G running hours');
    if (meH > 0 && meL <= 0) w.push('M/E ran ' + TWEngLog.hm(meH * 60) + ' h but no M/E fuel entered');
    if (n.me && meH >= 0.5 && meL > 0) { var r = meL / meH; if (Math.abs(r - n.me) / n.me > 0.25) w.push('M/E used ' + r1(r) + ' L/h — normal for this vessel is about ' + n.me + ' L/h'); }
    if (n.dg && dgH >= 0.5 && dgL > 0) { var q = dgL / dgH; if (Math.abs(q - n.dg) / n.dg > 0.3) w.push('D.G used ' + r1(q) + ' L/h — normal is about ' + n.dg + ' L/h'); }
    return w;
  }
  /* add these checks to the daily log / paste / bulk checks */
  if (window.TWEngLog) {
    var of = TWEngLog.finish;
    TWEngLog.finish = function (E) {
      E = of.apply(this, arguments);
      try {
        if (E.vid) dayChecks(E.vid, (E.meMin || 0) / 60, +E.meCons || 0, (E.dgMin || 0) / 60, +E.dgCons || 0).forEach(function (w) { if (E.warnings.indexOf(w) < 0) E.warnings.push(w); });
        if ((E.meMin || E.dgMin) && E.mePr == null && E.meSr == null && E.dgPr == null && E.dgSr == null) E.warnings.push('hour-meter readings not entered');
      } catch (e) {}
      return E;
    };
  }
  /* list of fuel-log problems for the Alerts page */
  function fuelAlerts() {
    var out = [], t0 = today(), y = addD(t0, -1);
    (DB.vessels || []).filter(Boolean).forEach(function (v) {
      var days = Object.keys(H()).filter(function (k) { var e = H()[k]; return e && e.vessel === v.id && e.date; }).map(function (k) { return H()[k]; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
      var logged = days.filter(function (e) { return trips(e).length; });
      if (!logged.length) return;                                   /* vessel not using the HSD log yet */
      var first = logged[0].date, have = {}; logged.forEach(function (e) { have[e.date] = 1; });
      var miss = [];
      for (var i = 7; i >= 1; i--) { var d = addD(t0, -i); if (d >= first && !have[d]) miss.push(d); }
      if (miss.length) out.push({ key: 'hsdmiss|' + v.id + '|' + miss.join(','), kind: 'Fuel log', who: v.name, vid: v.id, date: miss[miss.length - 1], days: null, sev: miss.indexOf(y) >= 0 || miss.length > 1 ? 'urgent' : 'soon', page: 'fuel',
        what: 'HSD log missing for ' + miss.map(function (d) { return fmtDate(d); }).join(', '), note: 'use 📋 Daily log, 📥 Paste reports or 😴 No movement' });
      /* stock going up without fuel received; checks inside each day */
      var cut = addD(t0, -30);
      for (var j = 0; j < logged.length; j++) {
        var e = logged[j]; if (e.date < cut) continue;
        var ts = trips(e), last = ts[ts.length - 1], first2 = ts[0], recv = ts.reduce(function (a, t) { return a + (+((t.hsd || {}).recv) || 0); }, 0);
        var prev = logged[j - 1], pt = prev ? trips(prev) : [], pc = pt.length ? +((pt[pt.length - 1].hsd || {}).close) : null, op = +((first2.hsd || {}).open);
        if (prev && pc != null && !isNaN(op) && op - pc > 5 && !recv) out.push({ key: 'hsdup|' + v.id + '|' + e.date, kind: 'Fuel log', who: v.name, vid: v.id, date: e.date, days: null, sev: 'urgent', page: 'fuel',
          what: 'Fuel went UP ' + Math.round(op - pc) + ' L with no fuel received (' + fmtDate(prev.date) + ' closing ' + pc + ' L → ' + fmtDate(e.date) + ' opening ' + op + ' L)', note: 'missing bunker receipt or a wrong figure' });
        ts.forEach(function (t) {
          var h = t.hsd || {}, o = +h.open, c = +h.close, rv = +h.recv || 0, mc = +((t.me || {}).cons) || 0, dc = +((t.dg || {}).cons) || 0, gv = +h.out || 0;
          if (h.close !== '' && h.close != null && !isNaN(o) && !isNaN(c) && Math.abs(o + rv - mc - dc - gv - c) > 5) out.push({ key: 'hsdbal|' + (t.id || e.date) + '|' + c + '|' + gv, kind: 'Fuel log', who: v.name, vid: v.id, date: e.date, days: null, sev: 'urgent', page: 'fuel', hsdKey: e.date + '_' + v.id, tripId: t.id,
            what: 'Stock does not add up on ' + fmtDate(e.date) + ': ' + o + ' + ' + rv + ' − ' + (mc + dc) + (gv ? ' − ' + gv + ' given out' : '') + ' = ' + (o + rv - mc - dc - gv) + ' L, but closing entered ' + c + ' L — difference ' + Math.round(o + rv - mc - dc - gv - c) + ' L', note: 'if diesel was given to a crane / another vessel, open the entry (✏️) and add it under “HSD given out”' });
          dayChecks(v.id, twHrs(t.me && t.me.hrs), mc, twHrs(t.dg && t.dg.hrs), dc).forEach(function (w) {
            out.push({ key: 'hsdchk|' + (t.id || e.date) + '|' + w.slice(0, 40), kind: 'Fuel log', who: v.name, vid: v.id, date: e.date, days: null, sev: 'soon', page: 'fuel', what: fmtDate(e.date) + ': ' + w });
          });
        });
      }
    });
    return out;
  }
  window.twFuelNorm = norm; window.twFuelDayChecks = dayChecks; window.twFuelAlerts = fuelAlerts;
  if (typeof TW_AL_KINDS !== 'undefined') TW_AL_KINDS['Fuel log'] = '⛽';
  if (typeof twAlertItems === 'function') {
    var oa = twAlertItems;
    twAlertItems = window.twAlertItems = function () {
      var list = oa.apply(this, arguments), seen = {};
      list.forEach(function (i) { seen[i.key] = 1; });
      try {
        fuelAlerts().forEach(function (it) {
          if (seen[it.key]) return; seen[it.key] = 1;
          it.icon = '⛽'; it.ack = typeof twAlAckOf === 'function' ? twAlAckOf(it.key) : null; list.push(it);
        });
      } catch (e) { console.warn('fuel alerts', e); }
      var rank = { overdue: 0, urgent: 1, pending: 2, soon: 3, later: 4, done: 5 };
      return list.sort(function (a, b) { return (rank[a.sev] - rank[b.sev]) || ((a.days == null ? 999 : a.days) - (b.days == null ? 999 : b.days)); });
    };
  }
})();

/* ───────────── 😴 No-movement day ───────────── */
function twNoMove() {
  var vs = (DB.vessels || []).filter(Boolean), d0 = (document.getElementById('hsd-date') || {}).value || today();
  var old = document.getElementById('tw-nomv'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-nomv'; m.className = 'overlay on'; m.style.zIndex = 10060;
  m.innerHTML = '<div class="modal" style="max-width:900px"><div class="modal-title">😴 No-movement day</div>'
    + '<div class="modal-sub">For days the vessel did not sail. Yesterday\'s closing stock and hour-meter readings are carried over. If the D.G ran for lighting, enter its hours and litres.</div>'
    + '<div style="display:flex;gap:8px;align-items:center;margin-bottom:8px"><label class="fl" style="margin:0">Date</label><input type="date" class="fi" id="nm-date" style="width:auto" value="' + d0 + '" max="' + today() + '"></div>'
    + '<div style="overflow:auto"><table class="tbl" style="width:100%;font-size:12.5px"><thead><tr><th></th><th>Vessel</th><th>Location</th><th>D.G hours</th><th>D.G litres</th><th>Opening</th><th>Closing</th><th></th></tr></thead><tbody id="nm-rows"></tbody></table></div>'
    + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-nomv\').remove()">Cancel</button><button class="btn btn-primary" onclick="twNoMoveSave()">💾 Save ticked vessels</button></div></div>';
  document.body.appendChild(m);
  var draw = function () {
    var date = document.getElementById('nm-date').value || today();
    document.getElementById('nm-rows').innerHTML = vs.map(function (v) {
      var p = TWEngLog.prevDay(v.id, date), e = DB.hsd && DB.hsd[date + '_' + v.id], has = e && Array.isArray(e.trips) && e.trips.filter(Boolean).length;
      var lastLoc = ''; if (p) { var pe = DB.hsd[p.date + '_' + v.id], pt = pe && pe.trips ? pe.trips.filter(Boolean) : []; lastLoc = pt.length ? pt[pt.length - 1].loc || '' : ''; }
      return '<tr data-v="' + twEsc(v.id) + '"><td><input type="checkbox" class="nm-on"' + (has ? '' : ' checked') + '></td><td><b>' + twEsc(v.name) + '</b>' + (has ? '<div style="font-size:11px;color:#b45309">already has a log this day</div>' : '') + '</td>'
        + '<td><input class="fi nm-loc" value="' + twEsc(lastLoc) + '" style="min-width:110px"></td><td><input class="fi nm-dgh" placeholder="0.00" style="width:80px"></td><td><input class="fi nm-dgl" inputmode="decimal" placeholder="0" style="width:80px"></td>'
        + '<td class="nm-open">' + (p && p.close != null ? p.close + ' L' : '<input class="fi nm-op" inputmode="decimal" placeholder="enter" style="width:80px">') + '</td><td class="nm-close" style="font-weight:700"></td><td style="font-size:11px;color:var(--t3)">' + (p ? 'from ' + fmtDate(p.date) : 'no earlier log') + '</td></tr>';
    }).join('');
    calc();
  };
  var calc = function () {
    var date = document.getElementById('nm-date').value || today();
    document.querySelectorAll('#nm-rows tr').forEach(function (tr) {
      var p = TWEngLog.prevDay(tr.getAttribute('data-v'), date), op = p && p.close != null ? p.close : parseFloat((tr.querySelector('.nm-op') || {}).value);
      var dl = parseFloat(tr.querySelector('.nm-dgl').value) || 0;
      tr.querySelector('.nm-close').textContent = isNaN(op) ? '' : (op - dl) + ' L';
    });
  };
  document.getElementById('nm-date').onchange = draw; m.addEventListener('input', calc); draw();
}
function twNoMoveSave() {
  var date = document.getElementById('nm-date').value; if (!date) return uiAlert('Choose the date.');
  var list = [];
  document.querySelectorAll('#nm-rows tr').forEach(function (tr) {
    if (!tr.querySelector('.nm-on').checked) return;
    var vid = tr.getAttribute('data-v'), p = TWEngLog.prevDay(vid, date) || {}, op = p.close != null ? p.close : parseFloat((tr.querySelector('.nm-op') || {}).value);
    var dgMin = TWEngLog.hoursTyped(tr.querySelector('.nm-dgh').value) || 0, dgl = parseFloat(tr.querySelector('.nm-dgl').value) || 0;
    var E = { date: date, vid: vid, vesselName: vname(vid), location: tr.querySelector('.nm-loc').value.trim(), purpose: 'NO MOVEMENT', status: dgMin ? 'D.G RUNNING (LIGHTING)' : 'NO MOVEMENT', mePeriods: [], dgPeriods: [],
      meTotalTyped: '0', pdgTyped: dgMin ? TWEngLog.hm(dgMin).replace(':', '.') : '0', mePr: p.mePr, meSr: p.meSr, dgPr: p.dgPr != null && dgMin ? Math.round((p.dgPr + dgMin / 60) * 10) / 10 : p.dgPr, dgSr: p.dgSr,
      meCons: 0, dgCons: dgl, open: isNaN(op) ? null : op, recv: 0, close: isNaN(op) ? null : op - dgl };
    if (E.open == null) return;
    list.push(TWEngLog.finish(E));
  });
  if (!list.length) return uiAlert('Tick at least one vessel (and enter its opening stock if it has no earlier log).');
  var n = TWEngLog.save(list);
  list.forEach(function (E) { var e = DB.hsd[E.date + '_' + E.vid], t = e && e.trips[e.trips.length - 1]; if (t) t.src = 'no-movement'; });
  saveDB();
  try { audit('No-movement day ' + fmtDate(date) + ': ' + list.map(function (E) { return vname(E.vid); }).join(', '), 'var(--t3)'); } catch (e) {}
  document.getElementById('tw-nomv').remove(); try { renderHSD(); } catch (e) {} toast(n + ' vessel(s) logged ✓', 'var(--ok)');
}

/* ───────────── ⚙ Normal fuel use per vessel ───────────── */
function twFuelNorms() {
  var admin = window.CU && /master|admin/.test(CU.role), vs = (DB.vessels || []).filter(Boolean);
  var old = document.getElementById('tw-fnorm'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-fnorm'; m.className = 'overlay on'; m.style.zIndex = 10060;
  m.innerHTML = '<div class="modal" style="max-width:640px"><div class="modal-title">⚙ Normal fuel use (litres per running hour)</div>'
    + '<div class="modal-sub">Learnt from each vessel\'s own logs (last 90 days). A day more than 25 % (D.G 30 %) away from normal is flagged. ' + (admin ? 'Type a figure to fix it yourself; leave empty to keep learning.' : 'Only Master / Admin can change it.') + '</div>'
    + '<table class="tbl" style="width:100%;font-size:13px"><thead><tr><th>Vessel</th><th>M/E L/h</th><th>D.G L/h</th></tr></thead><tbody>'
    + vs.map(function (v) { var n = twFuelNorm(v.id), s = ((DB.masterConfig || {}).fuelNorms || {})[v.id] || {};
      return '<tr data-v="' + twEsc(v.id) + '"><td><b>' + twEsc(v.name) + '</b></td><td><input class="fi fn-me" inputmode="decimal" style="width:90px" value="' + (s.me || '') + '" placeholder="' + (n.me ? n.me + ' (learnt, ' + n.meN + ' days)' : 'not enough data') + '"' + (admin ? '' : ' disabled') + '></td><td><input class="fi fn-dg" inputmode="decimal" style="width:90px" value="' + (s.dg || '') + '" placeholder="' + (n.dg ? n.dg + ' (learnt, ' + n.dgN + ')' : 'not enough data') + '"' + (admin ? '' : ' disabled') + '></td></tr>'; }).join('')
    + '</tbody></table><div style="font-size:11.5px;color:var(--t3);margin-top:6px">Learning needs at least 3 days with running hours and litres.</div>'
    + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-fnorm\').remove()">Close</button>' + (admin ? '<button class="btn btn-primary" id="fn-save">Save</button>' : '') + '</div></div>';
  document.body.appendChild(m);
  var b = document.getElementById('fn-save'); if (b) b.onclick = function () {
    DB.masterConfig = DB.masterConfig || {}; var N = DB.masterConfig.fuelNorms = DB.masterConfig.fuelNorms || {};
    m.querySelectorAll('tr[data-v]').forEach(function (tr) { var v = tr.getAttribute('data-v'), me = parseFloat(tr.querySelector('.fn-me').value) || 0, dg = parseFloat(tr.querySelector('.fn-dg').value) || 0; if (me || dg) N[v] = { me: me, dg: dg }; else delete N[v]; });
    saveDB(); try { TWSync.syncNow(['masterConfig']); } catch (e) {} m.remove(); toast('Saved ✓', 'var(--ok)');
  };
}
Object.assign(window, { twNoMove: twNoMove, twNoMoveSave: twNoMoveSave, twFuelNorms: twFuelNorms });

/* buttons, last readings in the daily log, flags on trip cards */
(function () {
  var add = function () {
    var p = document.getElementById('p-fuel'), bar = p && p.querySelector('.page-hdr > div:last-child'); if (!bar || bar.querySelector('.tw-nm-btn')) return;
    var engs = bar.querySelectorAll('.tw-eng-btn'), ref = engs[engs.length - 1];
    var html = '<button class="btn btn-outline btn-sm tw-nm-btn" onclick="twNoMove()">😴 No movement</button><button class="btn btn-ghost btn-sm tw-nm-btn" onclick="twFuelNorms()" title="Normal litres per running hour">⚙ Fuel norms</button>';
    if (ref) ref.insertAdjacentHTML('afterend', html); else bar.insertAdjacentHTML('afterbegin', html);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else setTimeout(add, 0);
  if (typeof renderHSD === 'function') { var o = renderHSD; renderHSD = window.renderHSD = function () { var r = o.apply(this, arguments); try { add(); } catch (e) {} return r; }; }
  if (typeof twEngForm === 'function') {
    var of = twEngForm;
    twEngForm = window.twEngForm = function () {
      var r = of.apply(this, arguments);
      try {
        var show = function () {
          var vid = (document.getElementById('te-vessel') || {}).value, date = (document.getElementById('te-date') || {}).value; if (!vid || !date) return;
          var p = TWEngLog.prevDay(vid, date);
          ['mePr', 'meSr', 'dgPr', 'dgSr'].forEach(function (k) { var i = document.getElementById('te-' + k); if (i) i.placeholder = p && p[k] != null ? 'last: ' + p[k] + ' (' + fmtDate(p.date) + ')' : 'reading'; });
        };
        ['te-vessel', 'te-date'].forEach(function (id) { var e = document.getElementById(id); if (e) e.addEventListener('change', show); });
        show();
      } catch (e) {}
      return r;
    };
  }
  if (typeof renderHSDTrip === 'function') {
    var ot = renderHSDTrip;
    renderHSDTrip = window.renderHSDTrip = function (t, ti, key) {
      var h = ot.apply(this, arguments);
      try {
        if (!t || t.src === 'daily-log') return h;   /* daily-log trips already show their checks */
        var vid = String(key).split('_').slice(1).join('_');
        var w = twFuelDayChecks(vid, twHrs(t.me && t.me.hrs), +((t.me || {}).cons) || 0, twHrs(t.dg && t.dg.hrs), +((t.dg || {}).cons) || 0);
        var hs = t.hsd || {}, o = +hs.open, c = +hs.close, s = o + (+hs.recv || 0) - (+((t.me || {}).cons) || 0) - (+((t.dg || {}).cons) || 0);
        if (hs.close !== '' && hs.close != null && !isNaN(o) && !isNaN(c) && Math.abs(s - c) > 5) w.unshift('Stock does not add up: ' + o + ' + ' + (+hs.recv || 0) + ' − consumption = ' + s + ' L, closing entered ' + c + ' L');
        if (!w.length) return h;
        var i = h.lastIndexOf('</div>'), box = '<div style="margin-top:8px;font-size:11.5px;color:#b45309;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:6px 8px">⚠ ' + w.map(twEsc).join('<br>⚠ ') + '</div>';
        return i > 0 ? h.slice(0, i) + box + h.slice(i) : h + box;
      } catch (e) { return h; }
    };
  }
})();
