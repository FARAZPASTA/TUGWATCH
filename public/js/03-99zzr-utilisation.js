/* ═══════════════════════════════════════════════════════════════════════
   📊 Utilisation per tug (9.99.53) — on the Fleet status page
   Each day of the chosen month counts once, in this order:
   1 Breakdown  — a breakdown open that day, or an off-hire for breakdown
   2 Off-hire   — any other off-hire period covering the day
   3 Working    — the fuel log shows the main engine ran, or a Trip
                  Register entry / daily report job exists that day
   4 At port    — everything else (idle, waiting)
   Utilisation % = working days ÷ days counted. Days before a tug's first
   record or after today are not counted. Bars fill once when shown.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function L(k) { return (window.DB && Array.isArray(DB[k]) ? DB[k] : []).filter(Boolean); }
  function d10(x) { return String(x || '').slice(0, 10); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function addD(s, n) { return new Date(Date.parse(s + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
  function monthRange(ym) { var y = +ym.slice(0, 4), m = +ym.slice(5, 7); var last = new Date(Date.UTC(y, m, 0)).getUTCDate(); return [ym + '-01', ym + '-' + ('0' + last).slice(-2)]; }
  var MONTH = null;

  window.twUtilisation = function (from, to) {
    var T = today(); if (to > T) to = T;
    var V = L('vessels').filter(function (v) { return !v.archived && !/sold|scrapped|left fleet/i.test(v.status || ''); });
    var run = {}; try { var D = window.TWFuelCore ? TWFuelCore.days(DB.hsd || {}) : {}; Object.keys(D).forEach(function (vid) { D[vid].forEach(function (d) { if (d.meMin > 0) run[vid + '|' + d.date] = 1; }); }); } catch (e) {}
    L('tripRegister').forEach(function (t) { if (t.vid && t.date) run[t.vid + '|' + d10(t.date)] = 1; });
    L('dailyReports').forEach(function (r) { if (r.vessel && r.date && (r.assisted || r.purpose || r.route)) run[r.vessel + '|' + d10(r.date)] = 1; });
    var first = {}; function seen(vid, d) { d = d10(d); if (d && (!first[vid] || d < first[vid])) first[vid] = d; }
    Object.keys(run).forEach(function (k) { var p = k.split('|'); seen(p[0], p[1]); });
    L('portCalls').forEach(function (c) { seen(c.vessel, c.arrival || c.arrDate || c.date); });
    var OH = L('offHire'), BD = L('engBreakdowns');
    return V.map(function (v) {
      var c = { work: 0, port: 0, off: 0, down: 0 }, n = 0, start = first[v.id] && first[v.id] > from ? first[v.id] : from;
      if (!first[v.id]) return { v: v, c: c, n: 0, pct: null };
      for (var d = start; d <= to; d = addD(d, 1)) {
        n++;
        var bd = BD.some(function (b) { return b.vessel === v.id && d10(b.date) && d10(b.date) <= d && (!b.fixedOn || d10(b.fixedOn) >= d); });
        var oh = OH.filter(function (r) { return r.vessel === v.id && d10(r.from) && d10(r.from) <= d && (!r.to || d10(r.to) >= d); })[0];
        if (bd || (oh && /breakdown|repair/i.test(oh.reason || ''))) c.down++;
        else if (oh) c.off++;
        else if (run[v.id + '|' + d]) c.work++;
        else c.port++;
      }
      return { v: v, c: c, n: n, pct: n ? Math.round(100 * c.work / n) : null };
    }).sort(function (a, b) { return (b.pct == null ? -1 : b.pct) - (a.pct == null ? -1 : a.pct); });
  };

  function draw() {
    var p = $i('p-fleet-map'); if (!p || !p.classList.contains('on') || !p.querySelector('.tw-fs')) return;
    var T = today(), ym = MONTH || T.slice(0, 7), r = monthRange(ym), sig = (window.__twDataRev || 0) + '|' + ym;
    var box = $i('tw-util'); if (box && box.__sig === sig && p.contains(box)) return;
    var R = twUtilisation(r[0], r[1]);
    var opts = []; for (var i = 0; i < 12; i++) { var dt = new Date(); dt.setDate(1); dt.setMonth(dt.getMonth() - i); var k = dt.getFullYear() + '-' + ('0' + (dt.getMonth() + 1)).slice(-2); opts.push('<option value="' + k + '"' + (k === ym ? ' selected' : '') + '>' + dt.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) + '</option>'); }
    var tot = { work: 0, n: 0 }; R.forEach(function (x) { tot.work += x.c.work; tot.n += x.n; });
    var seg = function (x, k, col, lab) { var w = x.n ? 100 * x.c[k] / x.n : 0; return w ? '<i class="tw-ut-s" style="--w:' + w.toFixed(1) + '%;background:' + col + '" title="' + lab + ': ' + x.c[k] + ' day' + (x.c[k] === 1 ? '' : 's') + '"></i>' : ''; };
    var h = '<div class="tw-ut-h"><div><b>📊 Utilisation</b> <span style="color:var(--t3);font-size:12.5px">— share of days each tug was working</span></div><select class="fi" id="tw-ut-m" style="width:auto">' + opts.join('') + '</select></div>'
      + '<div class="tw-ut-fleet">Fleet: <b>' + (tot.n ? Math.round(100 * tot.work / tot.n) : 0) + '%</b> of tug-days working</div>'
      + R.map(function (x, k) {
        return '<div class="tw-ut-r" style="--d:' + Math.min(500, k * 45) + 'ms"><div class="tw-ut-n">' + E(x.v.name) + '</div><div class="tw-ut-bar">' + (x.n ? seg(x, 'work', '#16a34a', 'Working') + seg(x, 'port', '#60a5fa', 'At port') + seg(x, 'off', '#f59e0b', 'Off-hire') + seg(x, 'down', '#dc2626', 'Breakdown') : '<span class="tw-ut-na">no records this month</span>') + '</div>'
          + '<div class="tw-ut-p">' + (x.pct == null ? '—' : x.pct + '%') + '</div><div class="tw-ut-d">' + (x.n ? x.c.work + ' working · ' + x.c.port + ' at port' + (x.c.off ? ' · ' + x.c.off + ' off-hire' : '') + (x.c.down ? ' · ' + x.c.down + ' breakdown' : '') : '') + '</div></div>';
      }).join('')
      + '<div class="tw-ut-k"><span><i style="background:#16a34a"></i>Working</span><span><i style="background:#60a5fa"></i>At port / idle</span><span><i style="background:#f59e0b"></i>Off-hire</span><span><i style="background:#dc2626"></i>Breakdown</span><small>Working = engine running in the fuel log, or a job in the Trip Register / daily report that day.</small></div>';
    if (!box) { box = document.createElement('div'); box.id = 'tw-util'; box.className = 'data-card'; p.appendChild(box); }
    box.innerHTML = h; box.__sig = sig;
    box.classList.remove('tw-ut-go'); void box.offsetWidth; requestAnimationFrame(function () { box.classList.add('tw-ut-go'); });
    $i('tw-ut-m').onchange = function () { MONTH = this.value; box.__sig = ''; draw(); };
  }
  try { TWUI.ensure('utilisation', draw); } catch (e) {}

  var st = document.createElement('style');
  st.textContent = '#tw-util{margin-top:14px;padding:14px}.tw-ut-h{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:6px}.tw-ut-fleet{font-size:13px;margin-bottom:10px}'
    + '.tw-ut-r{display:grid;grid-template-columns:130px 1fr 48px;gap:4px 10px;align-items:center;margin:8px 0}.tw-ut-n{font-weight:700;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.tw-ut-bar{display:flex;height:16px;border-radius:999px;overflow:hidden;background:var(--bg2,#f1f5f9)}.tw-ut-s{display:block;height:100%;width:0;transition:width .7s cubic-bezier(.2,.8,.2,1);transition-delay:var(--d,0ms)}'
    + '.tw-ut-go .tw-ut-s{width:var(--w)}.tw-ut-p{font-weight:800;text-align:right}.tw-ut-d{grid-column:2/4;font-size:11.5px;color:var(--t3)}.tw-ut-na{font-size:11.5px;color:var(--t3);padding-left:8px;line-height:16px}'
    + '.tw-ut-k{display:flex;flex-wrap:wrap;gap:12px;margin-top:10px;font-size:12px;color:var(--t3)}.tw-ut-k i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px;vertical-align:-1px}.tw-ut-k small{flex-basis:100%}'
    + '@media (max-width:600px){.tw-ut-r{grid-template-columns:90px 1fr 40px}}'
    + '@media (prefers-reduced-motion: reduce){.tw-ut-s{transition:none!important}}';
  document.head.appendChild(st);
})();
