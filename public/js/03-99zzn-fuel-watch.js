/* ═══════════════════════════════════════════════════════════════════════
   ⛽ Fuel watch (9.99.50)
   The fuel checks already existed as alerts (unusual litres per hour,
   fuel up with no delivery, fuel missing, closing that does not add up,
   meters not moving). This puts them on one screen, per tug:
   • normal M/E litres per hour (that tug's own last 120 days)
   • last 7 days litres per hour, and how far it is from normal
   • the flagged days of the last 30 days, newest first
   Master ⚙ sensitivity: Strict (±30 %) · Normal (+60 % / −50 %) · Relaxed.
   Opens from the Fuel page header, Master controls and search.
   (The 8 am email keeps its own copy of the checks at Normal.)
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function L(k) { return (window.DB && Array.isArray(DB[k]) ? DB[k] : []).filter(Boolean); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function addD(s, n) { return new Date(Date.parse(s + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
  function fd(s) { try { return typeof fmtDate === 'function' ? fmtDate(s) : s; } catch (e) { return s; } }
  function isM() { return window.CU && CU.role === 'master'; }
  function fc() { DB.masterConfig = DB.masterConfig || {}; return DB.masterConfig.fuelCheck = DB.masterConfig.fuelCheck || {}; }
  var SENS = { strict: [1.3, 0.7, 'Strict — flag ±30 %'], normal: [1.6, 0.5, 'Normal — flag +60 % / −50 %'], relaxed: [2.0, 0.4, 'Relaxed — flag only big jumps'] };
  function sensKey() { var c = (DB.masterConfig || {}).fuelCheck || {}; var hi = +c.hi || 1.6; return hi <= 1.35 ? 'strict' : hi >= 1.9 ? 'relaxed' : 'normal'; }
  var KIND = { gain: 'Fuel went up, no delivery', loss: 'Fuel missing between days', arith: 'Closing does not add up', stuck: 'Hour meter not moving', lph: 'Unusual litres per hour' };

  window.twFuelWatch = function () {
    var C = window.TWFuelCore; if (!C) return uiAlert('Fuel checks are not loaded yet — try again in a moment.');
    var T = today(), by = C.days(DB.hsd || {}), V = L('vessels'), cf = (DB.masterConfig || {}).fuelCheck || {};
    var chk = []; try { chk = C.checks(DB.hsd || {}, V, { today: T, lookback: 30, tolerance: +cf.tol || 20, hi: +cf.hi || 1.6, lo: +cf.lo || 0.5 }); } catch (e) {}
    var rows = V.map(function (v) {
      var D = by[v.id] || [];
      var lph = function (from, to) { var l = 0, m = 0; D.forEach(function (d) { if (d.date >= from && d.date <= to && d.meMin >= 60 && d.meL > 0) { l += d.meL; m += d.meMin; } }); return m ? l / (m / 60) : null; };
      var samp = D.filter(function (d) { return d.date >= addD(T, -120) && d.meMin >= 60 && d.meL > 0; }).map(function (d) { return d.meL / (d.meMin / 60); }).sort(function (a, b) { return a - b; });
      var norm = samp.length >= 8 ? samp[Math.floor(samp.length / 2)] : null, wk = lph(addD(T, -7), T);
      var flags = chk.filter(function (c) { return c.vid === v.id; });
      return { v: v, norm: norm, wk: wk, pct: norm && wk ? Math.round((wk / norm - 1) * 100) : null, flags: flags, n: samp.length };
    }).filter(function (r) { return r.n || r.flags.length; }).sort(function (a, b) { return b.flags.length - a.flags.length || Math.abs(b.pct || 0) - Math.abs(a.pct || 0); });
    var col = function (p) { return p == null ? 'inherit' : Math.abs(p) >= 40 ? 'var(--err,#dc2626)' : Math.abs(p) >= 20 ? 'var(--warn,#d97706)' : 'var(--ok,#15803d)'; };
    var h = '<div style="font-size:12.5px;color:var(--t3);margin-bottom:10px">Each tug is compared with its own normal (last 120 days of main-engine litres per running hour). Sensitivity: <b>' + SENS[sensKey()][2] + '</b>'
      + (isM() ? ' · <select id="fw-sens" class="fi" style="width:auto;display:inline-block;padding:2px 6px;font-size:12px">' + Object.keys(SENS).map(function (k) { return '<option value="' + k + '"' + (k === sensKey() ? ' selected' : '') + '>' + SENS[k][2] + '</option>'; }).join('') + '</select>' : '') + '</div>'
      + '<table class="tbl" style="width:100%"><thead><tr><th>Tug</th><th>Normal L/hr</th><th>Last 7 days</th><th>Difference</th><th>Flags (30 days)</th></tr></thead><tbody>'
      + (rows.map(function (r) {
        return '<tr><td><b>' + E(r.v.name) + '</b></td><td>' + (r.norm ? Math.round(r.norm) : '<small>not enough days yet</small>') + '</td><td>' + (r.wk ? Math.round(r.wk) : '—') + '</td>'
          + '<td style="color:' + col(r.pct) + ';font-weight:700">' + (r.pct == null ? '—' : (r.pct > 0 ? '+' : '') + r.pct + ' %') + '</td>'
          + '<td>' + (r.flags.length ? '<details><summary style="cursor:pointer;color:var(--err,#dc2626);font-weight:700">' + r.flags.length + ' day' + (r.flags.length > 1 ? 's' : '') + '</summary>'
            + r.flags.slice(0, 12).map(function (c) { return '<div style="font-size:12px;margin:4px 0"><b>' + E(fd(c.date)) + '</b> · ' + E(KIND[c.kind] || c.kind) + '<br><span style="color:var(--t3)">' + E(c.what) + '</span></div>'; }).join('') + '</details>' : '<span style="color:var(--ok,#15803d)">✓ none</span>') + '</td></tr>';
      }).join('') || '<tr><td colspan="5" style="padding:20px">No fuel logs with running hours yet.</td></tr>') + '</tbody></table>'
      + '<div style="font-size:12px;color:var(--t3);margin-top:10px">A flag is a reason to look, not proof — a typing mistake, a long idle day or a different job can also cause it. Open the Fuel page to check or correct the day.</div>';
    var o = $i('tw-fw'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'tw-fw'; o.className = 'overlay on';
    o.innerHTML = '<div class="modal" style="max-width:860px"><div class="modal-hdr"><div class="modal-title">⛽ Fuel watch</div><button class="modal-close" onclick="document.getElementById(\'tw-fw\').remove()">✕</button></div><div class="modal-body" style="max-height:74vh;overflow:auto">' + h + '</div></div>';
    o.onclick = function (e) { if (e.target === o) o.remove(); };
    document.body.appendChild(o);
    var s = $i('fw-sens'); if (s) s.onchange = function () {
      var k = s.value, c = fc(); c.hi = SENS[k][0]; c.lo = SENS[k][1];
      try { saveDB(); TWSync.syncNow(['masterConfig']); } catch (e) {}
      try { audit('⛽ Fuel watch sensitivity: ' + SENS[k][2]); } catch (e) {}
      try { if (window.twAlertsFresh) twAlertsFresh(); } catch (e) {}
      twFuelWatch();
    };
  };

  /* buttons: Fuel page header + Master controls; search entry */
  try { TWUI.ensure('fuel-watch-btn', function () {
    var hd = document.querySelector('#p-fuel.on .page-hdr'); if (hd && !hd.querySelector('.tw-fw-btn')) { var b = document.createElement('button'); b.className = 'btn btn-outline btn-sm tw-fw-btn'; b.textContent = '⛽ Fuel watch'; b.onclick = function () { twFuelWatch(); }; (hd.querySelector('.page-hdr-actions, .hdr-actions') || hd).appendChild(b); }
    var l = document.querySelector('#p-master-controls.on .tw-mc-links'); if (l && !l.querySelector('.tw-fw-mc')) l.insertAdjacentHTML('afterbegin', '<button class="tw-mc-l tw-fw-mc" onclick="twFuelWatch()"><span>⛽</span>Fuel watch</button>');
  }); } catch (e) {}
  setTimeout(function () { try { if (typeof SYSTEM_SEARCH_PAGES !== 'undefined' && !SYSTEM_SEARCH_PAGES.some(function (x) { return x.name === 'Fuel watch'; })) SYSTEM_SEARCH_PAGES.push({ name: 'Fuel watch', keywords: 'fuel watch litres per hour consumption unusual theft leak diesel check', icon: '⛽', page: 'fuel', sub: 'Unusual fuel use per tug' }); } catch (e) {} }, 2000);
})();
