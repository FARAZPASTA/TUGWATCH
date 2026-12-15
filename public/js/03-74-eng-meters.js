/* ═══════════════════════════════════════════════════════════════════════
   9.64 — HSD trip log: hour-meter and RPM for every running period
   Each M/E and D.G start–stop line in the daily log now also has
   "HM start", "HM stop" and "RPM". The running hours by hour meter are
   shown next to the clock hours, a mismatch is pointed out, and the
   readings are kept with the trip (and appear when the day is opened again).
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function tkey(t) { var m = String(t || '').replace(/[^\d]/g, ''); if (m.length === 3) m = '0' + m; return m.slice(0, 4); }
  function n(v) { var x = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isNaN(x) ? null : x; }

  if (typeof twEngPeriodRow === 'function') {
    var oR = twEngPeriodRow;
    twEngPeriodRow = window.twEngPeriodRow = function (cls, s, e) {
      var h = oR.apply(this, arguments);
      var x = '<span class="te-mx" style="display:inline-flex;gap:4px;align-items:center;flex-wrap:wrap"><input class="fi te-hs" inputmode="decimal" placeholder="HM start" title="Hour meter at start" style="width:86px"><input class="fi te-he" inputmode="decimal" placeholder="HM stop" title="Hour meter at stop" style="width:86px"><input class="fi te-rpm" inputmode="numeric" placeholder="RPM" title="Engine RPM while running" style="width:66px"><span class="te-hmh" style="font-size:11px;color:var(--t3)"></span></span>';
      return h.replace(/<\/div>\s*$/, x + '</div>');
    };
  }
  function rows(k) { return [].slice.call(document.querySelectorAll('#te-' + k + ' .te-row')); }
  function readExtras() {
    var out = {};
    ['me', 'dg'].forEach(function (k) { rows(k).forEach(function (r) {
      var s = r.querySelector('.te-s'), e = r.querySelector('.te-e'), hs = r.querySelector('.te-hs'); if (!s || !hs) return;
      var x = { hs: n(hs.value), he: n(r.querySelector('.te-he').value), rpm: n(r.querySelector('.te-rpm').value) };
      if (x.hs == null && x.he == null && x.rpm == null) return;
      out[k + '|' + tkey(s.value) + '|' + tkey(e.value)] = x;
    }); });
    return out;
  }
  /* live: hours by hour meter vs clock */
  document.addEventListener('input', function (e) {
    var r = e.target.closest && e.target.closest('#tw-eng .te-row'); if (!r) return;
    var hs = n((r.querySelector('.te-hs') || {}).value), he = n((r.querySelector('.te-he') || {}).value), out = r.querySelector('.te-hmh'); if (!out) return;
    if (hs == null || he == null) { out.textContent = ''; return; }
    var d = he - hs; if (d < 0) { out.innerHTML = '<b style="color:#dc2626">stop &lt; start</b>'; return; }
    var span = (r.querySelector('.te-span') || {}).textContent || '', m = span.match(/(\d+):(\d+)/), clk = m ? +m[1] + +m[2] / 60 : null;
    out.innerHTML = '= ' + d.toFixed(1) + ' h by meter' + (clk != null && Math.abs(clk - d) > 0.5 ? ' <b style="color:#d97706">(clock ' + clk.toFixed(1) + ' h)</b>' : '');
  }, true);

  /* save: keep the readings with the saved periods */
  if (typeof twEngSave === 'function') {
    var oS = twEngSave;
    twEngSave = window.twEngSave = function () {
      var ex = readExtras(), vid = ($i('te-vessel') || {}).value, date = ($i('te-date') || {}).value;
      var r = oS.apply(this, arguments);
      if (Object.keys(ex).length && vid && date) {
        setTimeout(function () {
          var day = (DB.hsd || {})[date + '_' + vid]; if (!day) return; var ch = 0;
          (day.trips || []).forEach(function (t) {
            if (!t) return;
            ['me', 'dg'].forEach(function (k) {
              ((t[k] && t[k].periods) || []).forEach(function (p) { var x = ex[k + '|' + tkey(p.s) + '|' + tkey(p.e)]; if (x) { p.hs = x.hs; p.he = x.he; p.rpm = x.rpm; ch++; } });
            });
          });
          if (ch) { saveDB(); try { audit('Hour-meter / RPM readings saved for ' + (typeof vname === 'function' ? vname(vid) : vid) + ' ' + date, 'var(--accent)'); } catch (e) {} }
        }, 300);
      }
      return r;
    };
  }
  /* open again: put the readings back */
  if (typeof twEngForm === 'function') {
    var oF = twEngForm;
    twEngForm = window.twEngForm = function () {
      var r = oF.apply(this, arguments);
      setTimeout(function () {
        var vid = ($i('te-vessel') || {}).value, date = ($i('te-date') || {}).value, day = (DB.hsd || {})[date + '_' + vid]; if (!day) return;
        var map = {}; (day.trips || []).forEach(function (t) { if (!t) return; ['me', 'dg'].forEach(function (k) { ((t[k] && t[k].periods) || []).forEach(function (p) { if (p.hs != null || p.he != null || p.rpm != null) map[k + '|' + tkey(p.s) + '|' + tkey(p.e)] = p; }); }); });
        ['me', 'dg'].forEach(function (k) { rows(k).forEach(function (row) {
          var s = row.querySelector('.te-s'), e = row.querySelector('.te-e'), p = s && map[k + '|' + tkey(s.value) + '|' + tkey(e.value)]; if (!p) return;
          if (p.hs != null) row.querySelector('.te-hs').value = p.hs; if (p.he != null) row.querySelector('.te-he').value = p.he; if (p.rpm != null) row.querySelector('.te-rpm').value = p.rpm;
          row.querySelector('.te-hs').dispatchEvent(new Event('input', { bubbles: true }));
        }); });
      }, 80);
      return r;
    };
  }
  /* copy-in-standard-format: add the readings */
  if (typeof twEngCopy === 'function') {
    var oC = twEngCopy;
    twEngCopy = window.twEngCopy = function () {
      var ex = readExtras(), keys = Object.keys(ex);
      if (!keys.length || !navigator.clipboard) return oC.apply(this, arguments);
      var r = oC.apply(this, arguments);
      setTimeout(function () {
        navigator.clipboard.readText().then(function (t) {
          var add = '\nHOUR METER / RPM:\n' + keys.map(function (k) { var p = k.split('|'), x = ex[k]; return (p[0] === 'me' ? 'M/E ' : 'D.G ') + p[1].replace(/(\d\d)(\d\d)/, '$1:$2') + '-' + p[2].replace(/(\d\d)(\d\d)/, '$1:$2') + ': HM ' + (x.hs != null ? x.hs : '-') + ' → ' + (x.he != null ? x.he : '-') + (x.rpm != null ? ', RPM ' + x.rpm : ''); }).join('\n');
          return navigator.clipboard.writeText(t + add);
        }).catch(function () {});
      }, 300);
      return r;
    };
  }
})();
