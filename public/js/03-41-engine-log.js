/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.33.0 — Daily engine & fuel log in the fleet's standard format
   • 📋 Daily log: the same fields as the WhatsApp report (route, purpose, ship assisted, M/E and
     D.G start/stop times, hour-meter readings P/S, consumption, opening / received / closing)
     — totals, consumption and closing stock worked out and checked automatically
   • 📥 Paste reports: paste one or MANY WhatsApp reports (back-dated too) → checked → saved
   • 🗂 Bulk entry: a table to type many back-dated days for one vessel
   • Checks: typed totals vs times, opening vs previous closing, closing vs consumption,
     hour-meter readings vs running hours
   • 📲 Copy any day back out in the standard format
   Saved as normal HSD trips, so HSD/Fuel, balances, running hours and reports use it.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var pad = function (n) { return ('0' + n).slice(-2); };
  var num = function (x) { var n = parseFloat(String(x == null ? '' : x).replace(/,/g, '').replace(/[^0-9.\-]/g, '')); return isNaN(n) ? 0 : n; };
  /* "05:10" "5.10" "0510" "5:10" → minutes since midnight */
  function tmin(s) {
    s = String(s || '').trim(); var m = s.match(/^(\d{1,3})\s*[:.;\/]\s*(\d{2})$/) || s.match(/^(\d{2})(\d{2})$/);
    if (!m) return null; var h = +m[1], mi = +m[2]; if (h > 24 || mi > 59) return null; return (h % 24) * 60 + mi;
  }
  function tstr(m) { return m == null ? '' : pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60); }
  function span(p) { var a = tmin(p[0]), b = tmin(p[1]); if (a == null || b == null || a === b) return 0; var d = b - a; if (d <= 0) d += 1440; return d; }
  function hm(mins) { mins = Math.round(mins || 0); return Math.floor(mins / 60) + ':' + pad(mins % 60); }
  /* their way of writing hours: "7.40" = 7 h 40 min; "8.2" = 8 h 20 min; "7:40" too */
  function hoursTyped(s) {
    s = String(s == null ? '' : s).trim(); if (!s) return null;
    var m = s.match(/^(\d+)\s*[.:,;]\s*(\d{1,2})$/); if (m) { var mi = m[2].length === 1 ? +m[2] * 10 : +m[2]; return mi < 60 ? +m[1] * 60 + mi : Math.round(parseFloat(s) * 60); }
    var n = parseFloat(s); return isNaN(n) ? null : Math.round(n * 60);
  }
  var norm = function (s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); };
  function fleetMatch(name) {
    var n = norm(name); if (!n) return null;
    var vs = (DB.vessels || []).filter(Boolean), hit = vs.filter(function (v) { return norm(v.name) === n; })[0];
    if (!hit) hit = vs.filter(function (v) { var k = norm(v.name); return k && (k.indexOf(n) >= 0 || n.indexOf(k) >= 0) && Math.min(k.length, n.length) >= 4; })[0];
    return hit || null;
  }
  function isoDate(s) {
    var m = String(s || '').match(/(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/); if (!m) return '';
    var y = +m[3]; if (y < 100) y += 2000; var d = +m[1], mo = +m[2]; if (mo > 12 || d > 31) return '';
    return y + '-' + pad(mo) + '-' + pad(d);
  }

  /* every time in a line: 14:30  14.30  10;12  16:00/16:24  15/33  0015  016:22 */
  var TIME_RE = /(?:^|[^\d.])(\d{1,3}\s*[:.;\/]\s*\d{2})(?![\d])|(?:^|[^\d.:])(\d{4})(?![\d.:])/g;
  function timesIn(l) {
    var out = [], m; TIME_RE.lastIndex = 0;
    while ((m = TIME_RE.exec(l))) { var t = (m[1] || m[2]).replace(/\s+/g, ''); if (tmin(t) != null) out.push(t); }
    return out;
  }
  /* a written total: "10.15 Minutes" = 10 h 15; "00 :18 Minutes"; "25 Minutes" = 25 min; "13.40 HOURSE"; "06 hours" */
  function totalIn(str) {
    var m = String(str || '').match(/(\d+\s*[.:,;]\s*\d{1,2}|\d+)\s*(MIN\w*|HOU?RS?E?|HRS?)?/i); if (!m) return null;
    var v = m[1].replace(/\s+/g, '');
    if (/^\d+$/.test(v) && m[2] && /^MIN/i.test(m[2]) && +v > 0 && +v < 60) return '0:' + pad(+v);
    return v;
  }
  /* ───────────── parse one WhatsApp report ───────────── */
  function parseOne(text) {
    var lines = String(text || '').replace(/\r/g, '').split('\n').map(function (l) { return l.replace(/ /g, ' ').trim(); });
    var E = { raw: text, mePeriods: [], dgPeriods: [], warnings: [] };
    var val = function (l) { var m = l.match(/(?:--+|[-–—=:])\s*([^-–—=:].*)$/); return m ? m[1].trim() : ''; };
    var section = '';
    lines.forEach(function (l, i) {
      if (!l || /^[-_=*]{4,}$/.test(l)) return;
      var U = l.toUpperCase();
      if (!E.date) { var d = isoDate(l); if (d) { E.date = d; var rest = l.replace(/^\D*\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}\.?\s*/, '').trim(); rest = rest.replace(/^[\s,.\-–]+|[\s,.\-–]+$/g, ''); if (rest) E.status = rest.replace(/\s*,\s*/g, ', '); return; } }
      var times = timesIn(l);
      var lead = /^[\[(]?\s*\d/.test(l);
      /* section headers */
      if (section !== 'cons' && /^M\s*\/?\s*E\b/.test(U) && !/READ|REDING|RDG|CONSUM|TOTAL|SIDE/.test(U) && (/START/.test(U) || /^M\s*\/?\s*E\W*(RUNNING)?\W*$/.test(U))) { section = 'me'; if (times.length >= 2) E.mePeriods.push([times[0], times[1]]); return; }
      if (section !== 'cons' && /^D\s*\.?\s*G\b/.test(U) && !/READ|REDING|RDG|CONSUM|HOUR|TOTAL|SIDE/.test(U)) { section = 'dg'; if (times.length >= 2) E.dgPeriods.push([times[0], times[1]]); if (!E.vesselName && /FOR\s/.test(U)) E.status = (E.status ? E.status + ', ' : '') + l.replace(/^D\s*\.?\s*G\W*/i, ''); return; }
      if (/LIGHTING/.test(U)) { section = 'dg'; if (times.length >= 2) E.dgPeriods.push([times[0], times[1]]); return; }
      if (/^DIESEL\s*CONSUM/.test(U)) { section = 'cons'; return; }
      if (/^START\b/.test(U)) return;
      /* time pairs inside a section */
      if (times.length >= 2 && lead && (section === 'me' || section === 'dg')) { (section === 'me' ? E.mePeriods : E.dgPeriods).push([times[0], times[1]]); if (/[A-Z]{3}/.test(U)) E.remarks = (E.remarks ? E.remarks + '; ' : '') + l.replace(/[\[\]]/g, '').trim(); return; }
      if (lead && times.length === 1 && /^\s*\d{1,3}\s*[:.;\/]\s*\d{2}\W*$/.test(l) && (section === 'me' || section === 'dg')) return;
      /* key lines */
      if (/PURPOSE/.test(U)) { E.purpose = val(l); section = ''; return; }
      if (/LOCATION/.test(U)) { E.location = val(l); section = ''; return; }
      if (/^VESSEL\b/.test(U)) {
        var vn = val(l).replace(/[,\s]+$/, ''), parts = vn.split(/\bVESSEL\b/i);
        if (parts.length > 1) { E.vesselName = parts[0].trim(); var as = parts.slice(1).join(' ').replace(/^[\sNn]{0,3}[-–—:]*\s*/, '').replace(/^N\b\W*/i, '').replace(/[,\s\-]+$/, '').trim(); if (as) E.assisted = as; }
        else if (fleetMatch(vn)) E.vesselName = vn; else if (vn) E.assisted = (E.assisted ? E.assisted + ', ' : '') + vn;
        section = ''; return;
      }
      if (!E.vesselName && l.length < 20 && fleetMatch(l) && !times.length) { E.vesselName = l; section = ''; return; }
      if (/TOTAL\s*RUNNING/.test(U) && !/^[PS]\s*\.?\s*D\s*\.?\s*G/.test(U)) {
        var after = l.replace(/^.*?RUNNING(\s*HOU?RS?E?)?/i, '');
        if (/^M\s*\/?\s*E/.test(U) || (section === 'me' && !/D\s*\.?\s*G/.test(U))) E.meTotalTyped = totalIn(after);
        else if (/D\s*\.?\s*G/.test(U) || section === 'dg') E.dgTotalTyped = totalIn(after);
        section = ''; return;
      }
      if (/^P\s*\.?\s*D\s*\.?\s*G\s*\+\s*S/.test(U)) { var mb = l.match(/RUNNING(\s*HOU?RS?E?)?(.*)$/i); E.dgTotalTyped = totalIn(mb ? mb[2] : l.replace(/^[^\d]*/, '')); section = ''; return; }
      if (/^P\s*\.?\s*D\s*\.?\s*G/.test(U)) { var pa = l.replace(/^P\s*\.?\s*D\s*\.?\s*G\W*/i, ''), pt = pa.split(/TOTAL/i); E.pdgTyped = /RUNNING/i.test(pt[0]) ? totalIn(pt[0].replace(/^.*?RUNNING(\s*HOU?RS?E?)?/i, '')) : totalIn(pt[0]); if (pt[1]) { E.dgTotalTyped = totalIn(pt[1].replace(/^.*?RUNNING(\s*HOU?RS?E?)?/i, '')); if (E.pdgTyped == null) E.pdgTyped = E.dgTotalTyped; } section = ''; return; }
      if (/^S\s*\.?\s*D\s*\.?\s*G/.test(U)) { var sa = l.replace(/^S\s*\.?\s*D\s*\.?\s*G\W*/i, ''), st = sa.split(/TOTAL/i); E.sdgTyped = /RUNNING/i.test(st[0]) ? totalIn(st[0].replace(/^.*?RUNNING(\s*HOU?RS?E?)?/i, '')) : totalIn(st[0]); if (st[1]) { E.dgTotalTyped = totalIn(st[1].replace(/^.*?RUNNING(\s*HOU?RS?E?)?/i, '')); if (E.sdgTyped == null) E.sdgTyped = hm(Math.max(0, (hoursTyped(E.dgTotalTyped) || 0) - (hoursTyped(E.pdgTyped) || 0))); } section = ''; return; }
      if (/^TOTAL\s*RUNNING/.test(U.replace(/^\W+/, ''))) { E.dgTotalTyped = totalIn(l.replace(/^.*?RUNNING(\s*HOU?RS?E?)?/i, '')); section = ''; return; }
      var lastNum = function () { var t = l.replace(/[^0-9]*$/, ''), m = t.match(/(\d[\d,]*\.?\d*)$/); return m ? num(m[1]) : null; };
      if (/READ|REDING|RDG/.test(U)) {
        var isME = /^M\s*\/?\s*E/.test(U), isDG = /^D\s*\.?\s*G/.test(U);
        if (isME) E._rd = 'me'; else if (isDG) E._rd = 'dg'; else if (E._rd === 'me') isME = true; else if (E._rd === 'dg') isDG = true;
        var side0 = U.replace(/^M\s*\/?\s*E\W*|^D\s*\.?\s*G\W*/, ''), sideP = /^P\b|^P\W|PORT/.test(side0), sideS = /^S\b|^S\W|STB|STAR/.test(side0), side = sideP ? 'P' : sideS ? 'S' : /\bP\b|\bP-|PORT|P\s*-\s*SA?IDE|-\s*P\s*-/.test(side0) ? 'P' : /\bS\b|STB|STAR|S\s*-\s*SA?IDE|-\s*S\s*-/.test(side0) ? 'S' : '';
        var rm = l.match(/R\w*D\w*NG\W*(\d[\d,]*(?:\.\d+)?)/i), v = rm ? num(rm[1]) : lastNum(); if (v == null) return;
        if (/PROBLEM|FAULT|DEFECT/i.test(U)) E.remarks = (E.remarks ? E.remarks + '; ' : '') + (isME ? 'M/E ' : 'D.G ') + side + ' meter: ' + (l.match(/\(([^)]*)\)/) || [, 'problem'])[1];
        if (isME && side === 'P') E.mePr = v; else if (isME && side === 'S') E.meSr = v; else if (isDG && side === 'P') E.dgPr = v; else if (isDG && side === 'S') E.dgSr = v;
        section = ''; return;
      }
      /* "D/G - 05hrs" (generator hours written with a slash) */
      if (/^D\s*[\/.]\s*G\b/.test(U) && !/CONS|READ|REDING|RDG/.test(U) && /\d/.test(U) && /H/.test(U.replace(/^D\s*[\/.]\s*G/, ''))) { E.dgTotalTyped = totalIn(l.replace(/^D\s*[\/.]\s*G\W*/i, '')); if (E.pdgTyped == null && E.sdgTyped == null) E.pdgTyped = E.dgTotalTyped; section = ''; return; }
      /* diesel given out: "Crane give this HSD-35 ltr", "HSD given to crane 35 L", "transfer to BURAQ 2 - 100 ltr" */
      if (/\b(GIVE|GIVEN|GAVE|SUPPL\w*|TRANSFER\w*|PROVIDED|DELIVER\w*|SHIFTED|ISSUED)\b/.test(U) && !/RECEIV|RECEV|RCVD|R[EI]+C[EI]+V/.test(U)) {
        var gq = lastNum();
        if (gq != null && gq > 0) {
          var mTo = l.match(/\bTO\s+(?:THE\s+)?([A-Za-z0-9 .\-\/]+?)(?:\s*[-\u2013:=]|\s+\d|\s+HSD|\s+DIESEL|$)/i);
          var who = mTo ? mTo[1] : l.split(/\b(?:give|given|gave|suppl\w*|transfer\w*|provided|deliver\w*|shifted|issued)\b/i)[0];
          who = String(who || '').replace(/\b(HSD|H\.S\.D|DIESEL|FUEL|THIS|THE|TO|LTRS?|LITERS?|LITRES?|QTY)\b/gi, ' ').replace(/[^A-Za-z0-9 .\-\/]/g, ' ').replace(/\s+/g, ' ').replace(/^[\s.\-]+|[\s.\-]+$/g, '').trim();
          (E.xferOut = E.xferOut || []).push({ to: who || 'Other', qty: gq }); section = ''; return;
        }
      }
      /* hour meters written as "HRS S- 1032.4" / "HRS P- 175.4" (main engines) */
      if (/^(M\s*\/?\s*E\s*)?H(OU)?RS?\.?\s*[-:]?\s*(P|S|PORT|STBD|STB)\b/.test(U)) {
        var hv = lastNum(); if (hv != null) { if (/^(M\s*\/?\s*E\s*)?H(OU)?RS?\.?\s*[-:]?\s*P/.test(U)) E.mePr = hv; else E.meSr = hv; section = ''; return; }
      }
      /* "M/E con-205 D/G con 15 ltr" — both on one line, "con" for consumption */
      if (/\bCONS?\b|\bCON\s*[-\u2013:=]|CON\d/.test(U) && !/CONSUM/.test(U)) {
        var mc = U.match(/M\s*\/?\s*E\s*CONS?\W*(\d[\d,]*\.?\d*)/), dc = U.match(/D\s*[\/.]?\s*G\s*CONS?\W*(\d[\d,]*\.?\d*)/);
        if (mc || dc) { if (mc) E.meCons = num(mc[1]); if (dc) E.dgCons = num(dc[1]); section = ''; return; }
        if (/TOTAL/.test(U)) { var tc = lastNum(); if (tc != null) E.totalTyped = tc; section = ''; return; }
      }
      if (/CONSUM/.test(U)) {
        var c = lastNum(); if (c == null) return;
        if (/TOTAL/.test(U)) E.totalTyped = c; else if (/^M\s*\/?\s*E/.test(U)) E.meCons = c; else if (/^D\s*\.?\s*G/.test(U)) E.dgCons = c; section = ''; return;
      }
      if (section === 'cons') {
        if (/^M\s*\/?\s*E/.test(U)) { E.meCons = lastNum(); return; }
        if (/^D\s*\.?\s*G/.test(U)) { E.dgCons = lastNum(); return; }
        if (/^TOTAL/.test(U)) { E.totalTyped = lastNum(); section = ''; return; }
      }
      if (/OPE?N+ING/.test(U)) { E.open = lastNum(); section = ''; return; }
      if (/R[EI]+C[EI]+V|RECV|RECEIV|RCVD/.test(U)) { E.recv = lastNum() || 0; section = ''; return; }
      if (/CLOSING/.test(U)) { E.close = lastNum(); section = ''; return; }
      if (/^[A-Z ]{1,10}=\s*[\d.]+/.test(U)) { E.extra = (E.extra ? E.extra + ' ' : '') + l; return; }
      if (/^\[?\s*HM\s*[-=]/.test(U)) { var hmv = U.match(/HM\s*[-=]\s*([\d.]+)/), hma = U.match(/HMA\s*[-=]\s*([\d.]+)/); E.extra = (E.extra ? E.extra + ' ' : '') + (hmv ? 'HM=' + hmv[1].replace(/\.$/, '') : '') + (hma ? ' HMA=' + hma[1].replace(/\.$/, '') : ''); return; }
      /* the route line: several “TO” */
      if (!E.route && (U.match(/\bTO\b/g) || []).length >= 1 && !/:/.test(l) && i < 6) { E.route = l.replace(/\s+/g, ' ').replace(/[,\s]+$/, ''); return; }
      if (E.date && !E.vesselName && !times.length && /[A-Z]{3}/.test(U) && !/DIESEL\s*REQ/.test(U)) { var tx = l.replace(/[,\s]+$/, ''); if (E.route) E.route += ' ' + tx; else E.status = (E.status ? E.status + ', ' : '') + tx; return; }
      if (/DIESEL\s*REQ/.test(U)) { E.remarks = (E.remarks ? E.remarks + '; ' : '') + 'Diesel requirement raised'; return; }
    });
    return finish(E);
  }
  /* totals + checks */
  function finish(E) {
    var v = fleetMatch(E.vesselName); E.vid = v ? v.id : (E.vid || '');
    var uniq = function (arr) { var seen = {}; return arr.filter(function (p) { var k = tmin(p[0]) + '-' + tmin(p[1]); if (seen[k]) return false; seen[k] = 1; return true; }); };
    E.mePeriods = uniq(E.mePeriods); E.dgPeriods = uniq(E.dgPeriods);
    E.meMin = E.mePeriods.reduce(function (a, p) { return a + span(p); }, 0);
    E.dgMin = E.dgPeriods.reduce(function (a, p) { return a + span(p); }, 0);
    var tME = hoursTyped(E.meTotalTyped), tP = hoursTyped(E.pdgTyped), tS = hoursTyped(E.sdgTyped), tT = hoursTyped(E.dgTotalTyped);
    E.dgSplit = tP != null || tS != null;
    if (tP == null && tS == null && tT != null) tP = tT;
    delete E._rd;
    if (!E.mePeriods.length && tME != null) E.meMin = tME;
    if (!E.dgPeriods.length && (tP != null || tS != null)) E.dgMin = (tP || 0) + (tS || 0);
    E.pdgMin = tP != null ? tP : Math.max(0, E.dgMin - (tS || 0)); E.sdgMin = tS || 0;
    var W = E.warnings = [];
    var pv = E.vid && E.date ? sameDayPrev(E) || prevDay(E.vid, E.date) : null, nearPv = pv && (pv.date === E.date || pv.date === dayBefore(E.date));
    if (nearPv && tME != null && E.mePeriods.length && Math.abs(tME - E.meMin) > 2) {
      var ds = [['mePr'], ['meSr']].map(function (k) { return E[k] != null && pv[k] != null ? (E[k] - pv[k]) * 60 : null; }).filter(function (x) { return x != null && x >= 0; });
      if (ds.length) { var mm = Math.max.apply(null, ds); if (Math.abs(mm - tME) + 15 < Math.abs(mm - E.meMin)) { E.fixes = (E.fixes || []).concat('M/E hours taken as the written ' + hm(tME) + ' (the start/stop times add up to ' + hm(E.meMin) + ', the hour meters agree with ' + hm(tME) + ')'); E.meTimes = E.meMin; E.meMin = tME; } }
    }
    if (!E.date) W.push('no date');
    if (!E.vid) W.push('vessel not recognised' + (E.vesselName ? ' (' + E.vesselName + ')' : ''));
    if (tME != null && E.mePeriods.length && E.meTimes == null && Math.abs(tME - E.meMin) > 2) W.push('M/E total written ' + hm(tME) + ' but the times add up to ' + hm(E.meMin));
    var tDG = (tP || 0) + (tS || 0);
    if ((tP != null || tS != null) && E.dgPeriods.length && Math.abs(tDG - E.dgMin) > 2) W.push('D.G total written ' + hm(tDG) + ' but the times add up to ' + hm(E.dgMin));
    E.meCons = num(E.meCons); E.dgCons = num(E.dgCons); E.total = E.meCons + E.dgCons;
    E.xferOut = (E.xferOut || []).filter(function (x) { return x && +x.qty > 0; }).map(function (x) { return { to: String(x.to || 'Other').trim(), qty: +x.qty }; }); E.xfer = E.xferOut.reduce(function (a, x) { return a + x.qty; }, 0);
    if (E.totalTyped != null && Math.abs(E.totalTyped - E.total) > 0.5 && Math.abs(E.totalTyped - E.total - E.xfer) > 0.5) W.push('total consumption written ' + E.totalTyped + ' L but M/E + D.G = ' + E.total + ' L');
    E.recv = num(E.recv);
    /* many reports write the opening AFTER the fuel came in: opening − consumption = closing */
    if (E.recv > 0 && E.open != null && E.close != null && Math.abs(E.open + E.recv - E.total - E.xfer - E.close) > 0.5 && Math.abs(E.open - E.total - E.xfer - E.close) <= 0.5) {
      E.openWritten = E.open; E.open = E.open - E.recv; E.fixes = (E.fixes || []).concat('opening ' + E.openWritten + ' L already included the ' + E.recv + ' L received; opening taken as ' + E.open + ' L');
    }
    if (E.open != null && E.close != null) { var exp = E.open + E.recv - E.total - E.xfer; if (Math.abs(exp - E.close) > 0.5) W.push('closing written ' + E.close + ' L but opening + received − consumption' + (E.xfer ? ' − given out' : '') + ' = ' + exp + ' L'); }
    else if (E.open != null && E.close == null) E.close = E.open + E.recv - E.total - E.xfer;
    /* against the previous saved day */
    var prev = E.vid && E.date ? sameDayPrev(E) || prevDay(E.vid, E.date) : null;
    if (prev) {
      if (E.open != null && prev.close != null && Math.abs(prev.close - E.open) > 0.5) W.push('opening ' + E.open + ' L ≠ closing of ' + fmtDate(prev.date) + ' (' + prev.close + ' L)');
      var near = prev.date === E.date || prev.date === dayBefore(E.date);
      [['mePr', 'M/E P', E.meMin], ['meSr', 'M/E S', E.meMin], ['dgPr', 'D.G P', E.pdgMin], ['dgSr', 'D.G S', E.sdgMin]].forEach(function (k) {
        if (E[k[0]] == null || prev[k[0]] == null) return;
        var d = E[k[0]] - prev[k[0]];
        if (d < -0.05) W.push(k[1] + ' hour meter went DOWN (' + prev[k[0]] + ' → ' + E[k[0]] + ')');
        else if (near && (k[0].indexOf('dg') !== 0 || E.dgSplit) && Math.abs(d * 60 - k[2]) > 45) W.push(k[1] + ' hour meter moved ' + (Math.round(d * 10) / 10) + ' h but the times say ' + hm(k[2]));
      });
      /* no P/S split written for the generators: compare both meters together */
      if (near && !E.dgSplit && E.dgPr != null && E.dgSr != null && prev.dgPr != null && prev.dgSr != null) {
        var dd = (E.dgPr - prev.dgPr) + (E.dgSr - prev.dgSr);
        if (dd >= -0.05 && Math.abs(dd * 60 - E.dgMin) > 45) W.push('D.G hour meters moved ' + (Math.round(dd * 10) / 10) + ' h but the times say ' + hm(E.dgMin));
      }
    }
    E.dup = E.vid && E.date ? isDup(E) : false;
    return E;
  }
  /* a second report for the same day follows on from the first one */
  function sameDayPrev(E) {
    var e = DB.hsd && DB.hsd[E.date + '_' + E.vid], t = e && (e.trips || []).filter(Boolean); if (!t || !t.length || isDup(E)) return null;
    var last = t[t.length - 1], me = last.me || {}, dg = last.dg || {}, h = last.hsd || {}, n = function (x) { return x == null || x === '' || isNaN(x) || +x <= 0 ? null : +x; };
    return { date: E.date, close: h.close != null && h.close !== '' ? +h.close : null, mePr: n(me.pr), meSr: n(me.sr), dgPr: n(dg.pr), dgSr: n(dg.sr) };
  }
  function dayBefore(d) { return new Date(Date.parse(d + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10); }
  function prevDay(vid, date) {
    var best = null;
    Object.keys(DB.hsd || {}).forEach(function (k) {
      var e = DB.hsd[k]; if (!e || e.vessel !== vid || !e.date || e.date >= date) return;
      var t = (e.trips || []).filter(Boolean); if (!t.length) return;
      if (!best || e.date > best.date) {
        var last = t[t.length - 1], rd = function (path) { for (var i = t.length - 1; i >= 0; i--) { var o = t[i], v = path(o); if (v != null && v !== '' && !isNaN(v) && +v > 0) return +v; } return null; };
        best = { date: e.date, close: last.hsd && last.hsd.close != null && last.hsd.close !== '' ? +last.hsd.close : null,
          mePr: rd(function (o) { return o.me && o.me.pr; }), meSr: rd(function (o) { return o.me && o.me.sr; }), dgPr: rd(function (o) { return o.dg && o.dg.pr; }), dgSr: rd(function (o) { return o.dg && o.dg.sr; }) };
      }
    });
    return best;
  }
  function isDup(E) {
    var e = DB.hsd && DB.hsd[E.date + '_' + E.vid]; if (!e) return false;
    return (e.trips || []).some(function (t) { return t && t.hsd && +t.hsd.close === +E.close && +((t.me || {}).cons || 0) === +E.meCons && +((t.dg || {}).cons || 0) === +E.dgCons; });
  }
  function parseMany(text) {
    var L = String(text || '').replace(/\r/g, '').split('\n'), blocks = [], cur = [];
    var flush = function () { var t = cur.join('\n').trim(); if (t) blocks.push(t); cur = []; };
    L.forEach(function (l) {
      var startsNew = /^\s*\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}/.test(l) && cur.some(function (x) { return /CLOSING|CONSUM|OPENING/i.test(x); });
      if (startsNew) flush();
      cur.push(l);
      if (/CLOSING/i.test(l)) { /* the closing line ends a report, extra lines after it still belong to it */ }
    });
    flush();
    /* blocks split only by dashes */
    var out = [];
    blocks.forEach(function (b) { b.split(/\n\s*[-_=]{8,}\s*\n(?=[\s\S]*\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4})/).forEach(function (x) { if (x.trim()) out.push(x); }); });
    return out.map(parseOne).filter(function (E) { return E.date || E.meCons || E.close != null; });
  }
  /* ───────────── save as an HSD trip ───────────── */
  function toTrip(E) {
    E.mePeriods = (E.mePeriods || []).filter(function (p) { return span(p) > 0; }); E.dgPeriods = (E.dgPeriods || []).filter(function (p) { return span(p) > 0; });
    var legs = String(E.route || '').split(/\s+TO\s+/i).map(function (s) { return s.trim(); }).filter(Boolean);
    return meta({
      id: uid(), src: 'daily-log', loc: E.location || '', spt: legs[0] || '', ept: legs[legs.length - 1] || '', job: E.purpose || '',
      route: E.route || '', status: E.status || '', assisted: E.assisted || '', extra: E.extra || '', remarks: [E.remarks].concat(E.fixes || []).filter(Boolean).join('; '),
      me: { st: E.mePeriods[0] ? tstr(tmin(E.mePeriods[0][0])) : '', sp: E.mePeriods.length ? tstr(tmin(E.mePeriods[E.mePeriods.length - 1][1])) : '', hrs: hm(E.meMin), cons: E.meCons || 0, pr: E.mePr || 0, sr: E.meSr || 0, prpm: E.prpm || 0, srpm: E.srpm || 0,
        periods: E.mePeriods.map(function (p) { return { s: tstr(tmin(p[0])), e: tstr(tmin(p[1])) }; }) },
      dg: { periods: E.dgPeriods.map(function (p) { return { s: tstr(tmin(p[0])), e: tstr(tmin(p[1])) }; }), hrs: hm(E.dgMin), phrs: hm(E.pdgMin), shrs: hm(E.sdgMin), cons: E.dgCons || 0, pr: E.dgPr || 0, sr: E.dgSr || 0 },
      hsd: { open: E.open != null ? E.open : 0, recv: E.recv || 0, close: E.close != null ? E.close : 0, cons: E.total || 0, out: E.xfer || 0, outTo: E.xferOut && E.xferOut.length ? E.xferOut : null },
      checks: (E.warnings || []).slice(0, 8), raw: E.raw ? String(E.raw).slice(0, 4000) : '', photos: 0
    });
  }
  /* diesel given out in the daily log → a Fuel transfer record (the closing stock already includes it, so the stock is not taken off again) */
  function recordXfers(E) {
    (E.xferOut || []).forEach(function (x) {
      var v = fleetMatch(x.to), to = v && v.id !== E.vid ? v.id : 'EXT:' + x.to;
      DB.fuelTransfers = DB.fuelTransfers || [];
      if (DB.fuelTransfers.some(function (t) { return t && t.src === 'daily-log' && t.fromVessel === E.vid && t.date === E.date && +t.qty === +x.qty && t.toVessel === to; })) return;
      DB.fuelTransfers.unshift(meta({ id: uid(), material: 'HSD (Diesel)', fromVessel: E.vid, toVessel: to, toOther: v ? null : { cat: '', name: x.to }, qty: +x.qty, unit: 'Litres', date: E.date,
        ref: 'Daily engine log', rem: 'Given out as written in the daily log (already taken off the closing stock)', src: 'daily-log', inDailyLog: true, by: window.CU ? CU.name : '' }));
      try { audit('Fuel given out (daily log): ' + x.qty + ' L from ' + vname(E.vid) + ' to ' + x.to, 'var(--accent)'); } catch (e) {}
    });
  }
  function saveEntries(list) {
    var n = 0; DB.hsd = DB.hsd || {};
    list.sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (E) {
      var key = E.date + '_' + E.vid; if (!DB.hsd[key]) DB.hsd[key] = { date: E.date, vessel: E.vid, trips: [] };
      if (!Array.isArray(DB.hsd[key].trips)) DB.hsd[key].trips = [];
      DB.hsd[key].trips.push(toTrip(E)); n++;
      try { recordXfers(E); } catch (e) { console.warn('daily-log transfer', e); }
    });
    saveDB(); try { if (typeof syncCollectionToCloud === 'function') syncCollectionToCloud('hsd'); } catch (e) {}
    try { renderHSD(); updateBadges(); } catch (e) {}
    return n;
  }
  /* ───────────── standard format out ───────────── */
  function toText(t, date, vid) {
    var me = t.me || {}, dg = t.dg || {}, h = t.hsd || {}, L = [];
    var dd = String(date || '').split('-'); L.push((dd.length === 3 ? dd[2] + '/' + dd[1] + '/' + dd[0] : date) + '. ' + (t.status || ((me.cons ? 'M.E. RUNNING' : '') + (dg.cons ? (me.cons ? ', ' : '') + 'D.G. RUNNING' : ''))));
    if (t.route) L.push(t.route);
    if (t.job) L.push('PURPOSE -- ' + t.job);
    if (t.assisted) L.push('VESSEL -- ' + t.assisted);
    L.push('', 'Vessel - ' + vname(vid), 'LOCATION - ' + (t.loc || ''));
    L.push('M/E -- Start    Stop'); (me.periods && me.periods.length ? me.periods : me.st ? [{ s: me.st, e: me.sp }] : []).forEach(function (p) { L.push('       ' + p.s + '    ' + p.e); });
    L.push('M/E -- total running hours -- ' + String(me.hrs || '0:00').replace(':', '.') + ' HOURS');
    L.push('DG (Lighting)', '    Start    Stop'); (dg.periods || []).forEach(function (p) { L.push('    ' + p.s + '    ' + p.e); });
    L.push('P.DG -- ' + String(dg.phrs || dg.hrs || '0:00').replace(':', '.') + ' HOURS', 'S.DG -- ' + String(dg.shrs || '0:00').replace(':', '.') + ' HOURS  total running -- ' + String(dg.hrs || '0:00').replace(':', '.') + ' HOURS');
    L.push('M/E P-side READING -- ' + (me.pr || ''), 'M/E S-side READING -- ' + (me.sr || ''), 'DG P-side READING -- ' + (dg.pr || ''), 'DG S-side READING -- ' + (dg.sr || ''));
    L.push('M/E consumption -- ' + (me.cons || 0) + ' Ltrs', 'D.G consumption -- ' + (dg.cons || 0) + ' Ltrs', 'TOTAL CONSUMPTION -- ' + ((+me.cons || 0) + (+dg.cons || 0)) + ' Liter');
    L.push('H.S.D opening balance -- ' + (h.open || 0) + ' liter', 'H.S.D FUEL received -- ' + (h.recv || 0) + ' Liter');
    (h.outTo || []).forEach(function (x) { L.push('H.S.D given to ' + x.to + ' -- ' + x.qty + ' Liter'); });
    if (+h.out) L.push('TOTAL (consumption + given out) -- ' + ((+me.cons || 0) + (+dg.cons || 0) + (+h.out || 0)) + ' Liter');
    L.push('H.S.D closing stock balance -- ' + (h.close || 0) + ' liter');
    if (t.extra) L.push('----------------------------------------------------------', t.extra);
    return L.join('\n');
  }
  window.TWEngLog = { parse: parseOne, parseMany: parseMany, toTrip: toTrip, save: saveEntries, toText: toText, hm: hm, hoursTyped: hoursTyped, span: span, finish: finish, prevDay: prevDay };
})();

/* ───────────── 📋 Daily log form ───────────── */
function twEngForm(pre) {
  var E = pre || {}, vs = (DB.vessels || []).filter(Boolean), d0 = (document.getElementById('hsd-date') || {}).value || today();
  var old = document.getElementById('tw-eng'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-eng'; m.className = 'overlay on'; m.style.zIndex = 10060;
  var pr = function (rows, cls) { return (rows && rows.length ? rows : [['', '']]).map(function (p) { return twEngPeriodRow(cls, p[0], p[1]); }).join(''); };
  m.innerHTML = '<div class="modal" style="max-width:860px"><div class="modal-title">📋 Daily engine & fuel log</div>'
    + '<div class="modal-sub">Same as your WhatsApp report. Paste a report in the box to fill everything, or type it in. Totals, consumption and closing stock are worked out and checked.</div>'
    + '<details style="margin-bottom:10px"' + (pre ? '' : ' open') + '><summary style="cursor:pointer;font-weight:700;font-size:12.5px">📥 Paste a WhatsApp report here to fill the form</summary><textarea class="fi" id="te-paste" data-nocaps rows="5" placeholder="26/11/2026. D.G.Running, M.E. RUNNING&#10;INNER ANCHOR TO KPT JETTY …"></textarea><button class="btn btn-outline btn-sm" style="margin-top:6px" onclick="twEngFill()">Fill the form from this text</button></details>'
    + '<div class="tw-eg">'
    + '<div class="fg"><label class="fl">Date</label><input type="date" class="fi" id="te-date" value="' + (E.date || d0) + '"></div>'
    + '<div class="fg"><label class="fl">Vessel</label><select class="fi" id="te-vessel">' + vs.map(function (v) { return '<option value="' + twEsc(v.id) + '"' + (v.id === E.vid ? ' selected' : '') + '>' + twEsc(v.name) + '</option>'; }).join('') + '</select></div>'
    + '<div class="fg"><label class="fl">Location</label><input class="fi" id="te-loc" value="' + twEsc(E.location || '') + '" placeholder="VADINAR"></div>'
    + '<div class="fg"><label class="fl">Status</label><input class="fi" id="te-status" value="' + twEsc(E.status || '') + '" placeholder="D.G RUNNING, M.E RUNNING"></div>'
    + '<div class="fg tw-eg2"><label class="fl">Route (A TO B TO C …)</label><input class="fi" id="te-route" value="' + twEsc(E.route || '') + '" placeholder="INNER ANCHOR TO KPT JETTY TO SHIPSIDE"></div>'
    + '<div class="fg"><label class="fl">Purpose</label><input class="fi" id="te-purpose" value="' + twEsc(E.purpose || '') + '" placeholder="DEFENDERING / BERTHING"></div>'
    + '<div class="fg"><label class="fl">Vessel assisted</label><input class="fi" id="te-assisted" value="' + twEsc(E.assisted || '') + '" placeholder="Ship name"></div>'
    + '</div>'
    + '<div class="tw-eg" style="margin-top:4px"><div><div class="tal-sec" style="margin-top:6px">⚙️ M/E running (start – stop)</div><div id="te-me">' + pr(E.mePeriods, 'me') + '</div><button class="btn btn-ghost btn-sm" onclick="twEngAddRow(\'me\')">＋ period</button><div class="te-tot" id="te-me-tot"></div></div>'
    + '<div><div class="tal-sec" style="margin-top:6px">🔌 D.G running — lighting (start – stop)</div><div id="te-dg">' + pr(E.dgPeriods, 'dg') + '</div><button class="btn btn-ghost btn-sm" onclick="twEngAddRow(\'dg\')">＋ period</button><div class="te-tot" id="te-dg-tot"></div>'
    + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px"><div class="fg"><label class="fl">P.DG hours</label><input class="fi" id="te-pdg" value="' + twEsc(E.pdgTyped || '') + '" placeholder="auto"></div><div class="fg"><label class="fl">S.DG hours</label><input class="fi" id="te-sdg" value="' + twEsc(E.sdgTyped || '') + '" placeholder="0"></div></div></div></div>'
    + '<div class="tal-sec">🕒 Hour-meter readings</div><div class="tw-eg4">'
    + ['mePr|M/E P-side', 'meSr|M/E S-side', 'dgPr|D.G P-side', 'dgSr|D.G S-side'].map(function (x) { var k = x.split('|'); return '<div class="fg"><label class="fl">' + k[1] + '</label><input class="fi" inputmode="decimal" id="te-' + k[0] + '" value="' + (E[k[0]] != null ? E[k[0]] : '') + '"></div>'; }).join('') + '</div>'
    + '<div class="tal-sec">⛽ Consumption & H.S.D stock (litres)</div><div class="tw-eg4">'
    + '<div class="fg"><label class="fl">M/E consumption</label><input class="fi" inputmode="decimal" id="te-mecons" value="' + (E.meCons || '') + '"></div>'
    + '<div class="fg"><label class="fl">D.G consumption</label><input class="fi" inputmode="decimal" id="te-dgcons" value="' + (E.dgCons || '') + '"></div>'
    + '<div class="fg"><label class="fl">Total (automatic)</label><input class="fi tw-auto" id="te-total" readonly tabindex="-1"></div>'
    + '<div class="fg"><label class="fl">Opening balance</label><input class="fi" inputmode="decimal" id="te-open" value="' + (E.open != null ? E.open : '') + '" placeholder="auto: last closing"></div>'
    + '<div class="fg"><label class="fl">Received</label><input class="fi" inputmode="decimal" id="te-recv" value="' + (E.recv || '') + '" placeholder="0"></div>'
    + '<div class="fg"><label class="fl">Closing (automatic)</label><input class="fi tw-auto" id="te-close" readonly tabindex="-1"></div>'
    + '<div class="fg tw-eg2"><label class="fl">Other readings / remarks</label><input class="fi" id="te-extra" value="' + twEsc(E.extra || '') + '" placeholder="HM=8.2 HMA=46.95"></div></div>'
    + '<div id="te-checks" style="font-size:12px;margin-top:6px"></div>'
    + '<div class="modal-footer" style="flex-wrap:wrap;gap:6px"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-eng\').remove()">Cancel</button><button class="btn btn-outline" onclick="twEngCopy()">📲 Copy in standard format</button><button class="btn btn-primary" onclick="twEngSave()">💾 Save</button></div></div>';
  document.body.appendChild(m);
  try { twEngXferUI(E.xferOut || []); } catch (e) { console.warn('xfer ui', e); }
  m.addEventListener('input', twEngCalc); m.addEventListener('change', twEngCalc);
  twEngCalc();
}
/* "HSD given out" rows: crane, another vessel, a truck … (taken off the closing stock and kept as a Fuel transfer) */
function twEngXferUI(list) {
  var chk = document.getElementById('te-checks'); if (!chk || document.getElementById('te-xfer')) return;
  var names = (DB.vessels || []).filter(Boolean).map(function (v) { return v.name; })
    .concat(((DB.transferTargets || {}).cats || ['Crane', 'Barge (other party)', 'Outside vessel', 'Shore tank / jetty', 'Vehicle / truck', 'Generator']).map(function (c) { return String(c.name || c).replace(/^\W+\s*/, ''); }));
  chk.insertAdjacentHTML('beforebegin', '<div style="border:1px dashed var(--b2);border-radius:10px;padding:8px 10px;margin-top:8px"><div style="font-weight:700;font-size:12.5px;margin-bottom:4px">⛽ HSD given out <span style="font-weight:400;color:var(--t3)">(crane, another vessel, truck… — comes off the closing stock and is kept as a Fuel transfer)</span></div><div id="te-xfer"></div><button type="button" class="btn btn-ghost btn-sm" onclick="twEngXferRow()">＋ Add</button><datalist id="te-xfer-dl">' + names.map(function (n) { return '<option value="' + twEsc(n) + '">'; }).join('') + '</datalist></div>');
  (list.length ? list : []).forEach(function (x) { twEngXferRow(x.to, x.qty); });
}
function twEngXferRow(to, qty) {
  var h = document.getElementById('te-xfer'); if (!h) return;
  h.insertAdjacentHTML('beforeend', '<div class="tx-row" style="display:flex;gap:6px;align-items:center;margin-bottom:4px"><input class="fi tx-to" list="te-xfer-dl" placeholder="Given to (e.g. Crane KPT-7)" value="' + twEsc(to || '') + '" style="flex:1"><input class="fi tx-q" inputmode="decimal" placeholder="Litres" value="' + (qty != null ? qty : '') + '" style="width:110px"><button type="button" class="btn btn-ghost btn-sm" style="color:var(--err)" onclick="this.parentNode.remove();twEngCalc()">✕</button></div>');
}
window.twEngXferRow = twEngXferRow;
function twEngPeriodRow(cls, s, e) {
  return '<div class="te-row" style="display:flex;gap:6px;align-items:center;margin-bottom:4px"><input class="fi te-s" data-k="' + cls + '" placeholder="05:10" value="' + twEsc(s || '') + '" style="width:90px"><span>–</span><input class="fi te-e" data-k="' + cls + '" placeholder="06:00" value="' + twEsc(e || '') + '" style="width:90px"><span class="te-span" style="font-size:11px;color:var(--t3);min-width:46px"></span><button class="btn btn-ghost btn-sm" onclick="this.parentNode.remove();twEngCalc()">✕</button></div>';
}
function twEngAddRow(k) { document.getElementById('te-' + k).insertAdjacentHTML('beforeend', twEngPeriodRow(k, '', '')); }
function twEngRead() {
  var g = function (id) { var e = document.getElementById(id); return e ? e.value.trim() : ''; };
  var per = function (k) { return [].map.call(document.querySelectorAll('#te-' + k + ' .te-row'), function (r) { return [r.querySelector('.te-s').value.trim(), r.querySelector('.te-e').value.trim()]; }).filter(function (p) { return p[0] && p[1]; }); };
  var n = function (id) { var v = g(id); return v === '' ? null : parseFloat(v.replace(/,/g, '')); };
  var E = { date: g('te-date'), vid: g('te-vessel'), location: g('te-loc'), status: g('te-status'), route: g('te-route'), purpose: g('te-purpose'), assisted: g('te-assisted'),
    mePeriods: per('me'), dgPeriods: per('dg'), pdgTyped: g('te-pdg'), sdgTyped: g('te-sdg'), mePr: n('te-mePr'), meSr: n('te-meSr'), dgPr: n('te-dgPr'), dgSr: n('te-dgSr'),
    meCons: n('te-mecons') || 0, dgCons: n('te-dgcons') || 0, open: n('te-open'), recv: n('te-recv') || 0, extra: g('te-extra'),
    xferOut: [].map.call(document.querySelectorAll('#te-xfer .tx-row'), function (r) { return { to: r.querySelector('.tx-to').value.trim(), qty: parseFloat(String(r.querySelector('.tx-q').value).replace(/,/g, '')) || 0 }; }).filter(function (x) { return x.qty > 0; }) };
  if (E.open == null && E.vid && E.date) { var p = TWEngLog.prevDay(E.vid, E.date); if (p && p.close != null) { E.open = p.close; E.openAuto = true; } }
  E.close = E.open != null ? E.open + E.recv - E.meCons - E.dgCons - E.xferOut.reduce(function (a, x) { return a + x.qty; }, 0) : null;
  E.vesselName = vname(E.vid);
  return TWEngLog.finish(E);
}
function twEngCalc() {
  if (!document.getElementById('tw-eng')) return;
  document.querySelectorAll('#tw-eng .te-row').forEach(function (r) { var s = TWEngLog.span([r.querySelector('.te-s').value, r.querySelector('.te-e').value]); r.querySelector('.te-span').textContent = s ? TWEngLog.hm(s) : ''; });
  var E = twEngRead();
  document.getElementById('te-me-tot').innerHTML = 'M/E total: <b>' + TWEngLog.hm(E.meMin) + '</b> h';
  document.getElementById('te-dg-tot').innerHTML = 'D.G total: <b>' + TWEngLog.hm(E.dgMin) + '</b> h';
  document.getElementById('te-total').value = (E.meCons + E.dgCons) + ' L';
  document.getElementById('te-close').value = E.close != null ? E.close + ' L' : '';
  var op = document.getElementById('te-open'); if (E.openAuto && op && !op.value) op.placeholder = 'auto: ' + E.open + ' (last closing)';
  var ws = E.warnings.filter(function (w) { return !/no date|vessel not recognised|closing written/.test(w); });
  document.getElementById('te-checks').innerHTML = ws.length ? ws.map(function (w) { return '<div style="color:#b45309">⚠ ' + twEsc(w) + '</div>'; }).join('') : '<div style="color:var(--ok)">✓ Times, totals and stock add up.</div>';
}
function twEngFill() {
  var t = document.getElementById('te-paste').value; if (!t.trim()) return;
  var E = TWEngLog.parse(t);
  if (!E.vid) { var sel = document.getElementById('te-vessel'); if (sel) E.vid = sel.value; }
  twEngForm(E); toast('Filled from the report — check and press Save', 'var(--ok)');
}
function twEngSave() {
  var E = twEngRead();
  if (!E.date || !E.vid) return uiAlert('Choose the date and the vessel.');
  if (!E.meMin && !E.dgMin && !E.meCons && !E.dgCons) return uiAlert('Nothing to save — enter running times or consumption.');
  if (E.dup && !confirm('This day already has the same entry for ' + vname(E.vid) + '. Save it again anyway?')) return;
  var raw = (document.getElementById('te-paste') || {}).value; if (raw) E.raw = raw;
  TWEngLog.save([E]);
  try { audit('Daily engine log ' + fmtDate(E.date) + ' — ' + vname(E.vid) + ': M/E ' + TWEngLog.hm(E.meMin) + ' h, D.G ' + TWEngLog.hm(E.dgMin) + ' h, ' + (E.meCons + E.dgCons) + ' L', 'var(--warn)'); } catch (e) {}
  document.getElementById('tw-eng').remove(); toast('Daily log saved ✓', 'var(--ok)');
}
function twEngCopy() {
  var E = twEngRead(), t = TWEngLog.toTrip(E), txt = TWEngLog.toText(t, E.date, E.vid);
  (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { toast('Copied — paste it in WhatsApp', 'var(--ok)'); }, function () { uiAlert(txt); });
}

/* ───────────── 📥 Paste many reports (back-dated) ───────────── */
function twEngBulkPaste() {
  var old = document.getElementById('tw-engb'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-engb'; m.className = 'overlay on'; m.style.zIndex = 10060;
  m.innerHTML = '<div class="modal" style="max-width:980px"><div class="modal-title">📥 Paste reports — one or many days</div>'
    + '<div class="modal-sub">Paste as many WhatsApp reports as you like (e.g. a whole month copied from the group). Each one starts with its date. They are checked before anything is saved.</div>'
    + '<textarea class="fi" id="teb-text" data-nocaps rows="9" placeholder="26/11/2026. D.G.Running, M.E. RUNNING …&#10;…&#10;H.S.D closing stock balance -- 1435 liter&#10;27/11/2026. …"></textarea>'
    + '<div style="display:flex;gap:8px;align-items:center;margin:8px 0;flex-wrap:wrap"><button class="btn btn-primary btn-sm" onclick="twEngBulkCheck()">🔍 Read the reports</button><span style="font-size:12px;color:var(--t3)">Reports without a recognised vessel go to:</span><select class="fi" id="teb-vdef" style="width:auto">' + (DB.vessels || []).filter(Boolean).map(function (v) { return '<option value="' + twEsc(v.id) + '">' + twEsc(v.name) + '</option>'; }).join('') + '</select></div>'
    + '<div id="teb-out"></div>'
    + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-engb\').remove()">Close</button><button class="btn btn-primary" id="teb-save" disabled onclick="twEngBulkSave()">💾 Save ticked days</button></div></div>';
  document.body.appendChild(m);
}
function twEngBulkCheck() {
  var list = TWEngLog.parseMany(document.getElementById('teb-text').value), def = document.getElementById('teb-vdef').value;
  list.forEach(function (E) { if (!E.vid) { E.vid = def; E.vesselName = vname(def); TWEngLog.finish(E); E.warnings = E.warnings.filter(function (w) { return !/vessel not recognised/.test(w); }); E.warnings.unshift('vessel not in the text — using ' + vname(def)); } });
  /* checks across the pasted days themselves (opening vs the day before in the paste) */
  list.sort(function (a, b) { return (a.vid + a.date) < (b.vid + b.date) ? -1 : 1; });
  for (var i = 1; i < list.length; i++) { var a = list[i - 1], b = list[i]; if (a.vid === b.vid && a.close != null && b.open != null && Math.abs(a.close - b.open) > 0.5) b.warnings.push('opening ' + b.open + ' L ≠ closing of ' + fmtDate(a.date) + ' (' + a.close + ' L)'); }
  window.__twEngB = list;
  var h = '<div style="max-height:46vh;overflow:auto"><table class="tbl" style="width:100%;font-size:12px"><thead><tr><th></th><th>Date</th><th>Vessel</th><th>Purpose / route</th><th>M/E</th><th>D.G</th><th>Cons. (L)</th><th>Open → Close</th><th>Checks</th></tr></thead><tbody>'
    + list.map(function (E, i) {
      var bad = !E.date || !E.vid;
      return '<tr' + (E.dup ? ' style="opacity:.55"' : '') + '><td><input type="checkbox" data-i="' + i + '"' + (!bad && !E.dup ? ' checked' : '') + (bad ? ' disabled' : '') + '></td><td style="white-space:nowrap">' + (E.date ? fmtDate(E.date) : '<b style="color:var(--err)">?</b>') + '</td><td>' + twEsc(vname(E.vid)) + '</td><td>' + twEsc((E.purpose || '') + (E.assisted ? ' · ' + E.assisted : '')) + '<div style="color:var(--t3);font-size:11px">' + twEsc(E.route || '') + '</div></td>'
        + '<td>' + TWEngLog.hm(E.meMin) + '</td><td>' + TWEngLog.hm(E.dgMin) + '</td><td>' + (E.meCons + E.dgCons) + '</td><td style="white-space:nowrap">' + (E.open != null ? E.open : '?') + ' → ' + (E.close != null ? E.close : '?') + '</td>'
        + '<td>' + (E.dup ? '<span style="color:var(--t3)">already saved</span>' : E.warnings.length ? E.warnings.map(function (w) { return '<div style="color:#b45309">⚠ ' + twEsc(w) + '</div>'; }).join('') : '<span style="color:var(--ok)">✓</span>') + '</td></tr>';
    }).join('') + '</tbody></table></div>'
    + '<div style="font-size:12px;color:var(--t3);margin-top:6px">' + list.length + ' report(s) read · ⚠ = please check, you can still save · faded = already in TugWatch</div>';
  document.getElementById('teb-out').innerHTML = list.length ? h : '<div class="empty">No report found — each one must start with its date (e.g. 26/11/2026).</div>';
  document.getElementById('teb-save').disabled = !list.length;
}
function twEngBulkSave() {
  var list = window.__twEngB || [], pick = [].map.call(document.querySelectorAll('#teb-out input[data-i]:checked'), function (c) { return list[+c.getAttribute('data-i')]; });
  if (!pick.length) return uiAlert('Tick at least one day.');
  var n = TWEngLog.save(pick);
  try { audit('Daily engine logs pasted: ' + n + ' day(s) (' + pick.map(function (E) { return fmtDate(E.date); }).join(', ').slice(0, 200) + ')', 'var(--warn)'); } catch (e) {}
  document.getElementById('tw-engb').remove(); toast(n + ' day(s) saved ✓', 'var(--ok)');
}

/* ───────────── 🗂 Bulk table for back-dated days (one vessel) ───────────── */
function twEngGrid() {
  var old = document.getElementById('tw-engg'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-engg'; m.className = 'overlay on'; m.style.zIndex = 10060;
  var vs = (DB.vessels || []).filter(Boolean);
  m.innerHTML = '<div class="modal" style="max-width:1100px"><div class="modal-title">🗂 Bulk entry — back-dated days</div>'
    + '<div class="modal-sub">One row per day. Hours as 7.40 or 7:40 (= 7 h 40 min). Opening is carried from the row above; closing is worked out. Tip: you can paste columns straight from Excel into the first cell.</div>'
    + '<div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;flex-wrap:wrap"><label class="fl" style="margin:0">Vessel</label><select class="fi" id="teg-v" style="width:auto">' + vs.map(function (v) { return '<option value="' + twEsc(v.id) + '">' + twEsc(v.name) + '</option>'; }).join('') + '</select>'
    + '<label class="fl" style="margin:0 0 0 10px">From</label><input type="date" class="fi" id="teg-from" style="width:auto" value="' + new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10) + '"><label class="fl" style="margin:0">days</label><input type="number" class="fi" id="teg-n" value="7" min="1" max="62" style="width:70px"><button class="btn btn-outline btn-sm" onclick="twEngGridRows()">Make rows</button></div>'
    + '<div style="overflow:auto;max-height:52vh"><table class="tbl" id="teg-t" style="font-size:12px;min-width:1000px"><thead><tr><th>Date</th><th>Location</th><th>Purpose</th><th>M/E hrs</th><th>D.G hrs</th><th>M/E P rdg</th><th>M/E S rdg</th><th>D.G P rdg</th><th>D.G S rdg</th><th>M/E L</th><th>D.G L</th><th>Opening</th><th>Received</th><th>Closing</th></tr></thead><tbody></tbody></table></div>'
    + '<div id="teg-msg" style="font-size:12px;margin-top:6px"></div>'
    + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-engg\').remove()">Close</button><button class="btn btn-primary" onclick="twEngGridSave()">💾 Save filled rows</button></div></div>';
  document.body.appendChild(m);
  m.addEventListener('input', twEngGridCalc);
  m.addEventListener('paste', function (ev) {
    var t = ev.target; if (!t.classList || !t.classList.contains('teg-c')) return;
    var txt = (ev.clipboardData || window.clipboardData).getData('text'); if (!/\t|\n/.test(txt)) return;
    ev.preventDefault();
    var rows = txt.replace(/\r/g, '').split('\n').filter(function (l) { return l.trim(); }).map(function (l) { return l.split('\t'); });
    var tr = t.closest('tr'), all = [].slice.call(document.querySelectorAll('#teg-t tbody tr')), r0 = all.indexOf(tr), cells0 = [].slice.call(tr.querySelectorAll('.teg-c')), c0 = cells0.indexOf(t);
    rows.forEach(function (cols, i) { var row = all[r0 + i]; if (!row) return; var cs = row.querySelectorAll('.teg-c'); cols.forEach(function (v, j) { if (cs[c0 + j]) cs[c0 + j].value = v.trim(); }); });
    twEngGridCalc();
  });
  twEngGridRows();
}
var TEG_COLS = ['date', 'loc', 'purpose', 'mehrs', 'dghrs', 'mePr', 'meSr', 'dgPr', 'dgSr', 'mecons', 'dgcons', 'open', 'recv'];
function twEngGridRows() {
  var from = document.getElementById('teg-from').value, n = Math.min(62, Math.max(1, +document.getElementById('teg-n').value || 7)), tb = document.querySelector('#teg-t tbody'), h = '';
  for (var i = 0; i < n; i++) {
    var d = new Date(Date.parse(from + 'T00:00:00Z') + i * 864e5).toISOString().slice(0, 10);
    h += '<tr>' + TEG_COLS.map(function (k) { return '<td style="padding:2px"><input class="fi teg-c" data-k="' + k + '" ' + (k === 'date' ? 'type="date" value="' + d + '"' : (/hrs$/.test(k) ? 'placeholder="0.00"' : /loc|purpose/.test(k) ? '' : 'inputmode="decimal"')) + ' style="padding:5px 6px;min-width:' + (k === 'date' ? 128 : /loc|purpose/.test(k) ? 110 : 70) + 'px"></td>'; }).join('') + '<td class="teg-close" style="font-weight:700;white-space:nowrap"></td></tr>';
  }
  tb.innerHTML = h; twEngGridCalc();
}
function twEngGridRead() {
  var vid = document.getElementById('teg-v').value, out = [], carry = null;
  [].forEach.call(document.querySelectorAll('#teg-t tbody tr'), function (tr) {
    var o = {}; tr.querySelectorAll('.teg-c').forEach(function (c) { o[c.getAttribute('data-k')] = c.value.trim(); });
    var filled = ['mehrs', 'dghrs', 'mecons', 'dgcons', 'recv', 'open'].some(function (k) { return o[k] !== ''; });
    var f = function (k) { return o[k] === '' ? null : parseFloat(o[k].replace(/,/g, '')); };
    var me = TWEngLog.hoursTyped(o.mehrs) || 0, dg = TWEngLog.hoursTyped(o.dghrs) || 0;
    var open = f('open'); if (open == null && carry != null) open = carry;
    if (open == null && filled && o.date) { var p = TWEngLog.prevDay(vid, o.date); if (p && p.close != null) open = p.close; }
    var close = open != null ? open + (f('recv') || 0) - (f('mecons') || 0) - (f('dgcons') || 0) : null;
    if (filled) carry = close;
    tr.querySelector('.teg-close').textContent = filled && close != null ? close + ' L' : '';
    var oc = tr.querySelector('[data-k=open]'); if (oc && !oc.value && open != null && filled) oc.placeholder = String(open);
    if (filled) out.push({ date: o.date, vid: vid, vesselName: vname(vid), location: o.loc, purpose: o.purpose, mePeriods: [], dgPeriods: [], meTotalTyped: o.mehrs, pdgTyped: o.dghrs, mePr: f('mePr'), meSr: f('meSr'), dgPr: f('dgPr'), dgSr: f('dgSr'), meCons: f('mecons') || 0, dgCons: f('dgcons') || 0, open: open, recv: f('recv') || 0, close: close, _me: me, _dg: dg });
  });
  return out;
}
function twEngGridCalc() { if (document.getElementById('tw-engg')) { var r = twEngGridRead(); document.getElementById('teg-msg').textContent = r.length ? r.length + ' day(s) filled' : ''; } }
function twEngGridSave() {
  var rows = twEngGridRead().map(function (E) { return TWEngLog.finish(E); });
  if (!rows.length) return uiAlert('Fill at least one row.');
  var dups = rows.filter(function (E) { return E.dup; });
  if (dups.length && !confirm(dups.length + ' of these day(s) already have the same entry. Save them again anyway?')) rows = rows.filter(function (E) { return !E.dup; });
  var n = TWEngLog.save(rows);
  try { audit('Bulk engine log: ' + n + ' day(s) for ' + vname(rows[0].vid), 'var(--warn)'); } catch (e) {}
  document.getElementById('tw-engg').remove(); toast(n + ' day(s) saved ✓', 'var(--ok)');
}
Object.assign(window, { twEngForm: twEngForm, twEngAddRow: twEngAddRow, twEngCalc: twEngCalc, twEngFill: twEngFill, twEngSave: twEngSave, twEngCopy: twEngCopy, twEngBulkPaste: twEngBulkPaste, twEngBulkCheck: twEngBulkCheck, twEngBulkSave: twEngBulkSave, twEngGrid: twEngGrid, twEngGridRows: twEngGridRows, twEngGridSave: twEngGridSave });

/* buttons on HSD / Fuel + show the new details on each trip card */
(function () {
  var st = document.createElement('style');
  st.textContent = '.tw-eg{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px}.tw-eg .fg,.tw-eg4 .fg{margin-bottom:0}.tw-eg2{grid-column:span 2}.tw-eg4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.te-tot{font-size:12px;margin-top:4px}'
    + '@media(max-width:640px){.tw-eg4{grid-template-columns:repeat(2,minmax(0,1fr))}.tw-eg2{grid-column:auto}}';
  document.head.appendChild(st);
  var add = function () {
    var p = document.getElementById('p-fuel'), bar = p && p.querySelector('.page-hdr > div:last-child'); if (!bar || bar.querySelector('.tw-eng-btn')) return;
    bar.insertAdjacentHTML('afterbegin', '<button class="btn btn-primary btn-sm tw-eng-btn" onclick="twEngForm()" style="font-weight:700">📋 Daily log</button><button class="btn btn-outline btn-sm tw-eng-btn" onclick="twEngBulkPaste()">📥 Paste reports</button><button class="btn btn-outline btn-sm tw-eng-btn" onclick="twEngGrid()">🗂 Bulk entry</button>');
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
  if (typeof renderHSD === 'function') {
    var o = renderHSD;
    renderHSD = window.renderHSD = function () {
      try { twHsdFix && twHsdFix(); } catch (e) {}
      var r = o.apply(this, arguments);
      try { add(); } catch (e) {}
      return r;
    };
  }
})();
(function () {
  if (typeof renderHSDTrip !== 'function') return;
  var o = renderHSDTrip;
  renderHSDTrip = window.renderHSDTrip = function (t, ti, key) {
    var h = o.apply(this, arguments);
    try {
      if (!t || t.src !== 'daily-log') return h;
      var kp = String(key).split('_'), date = kp[0], vid = kp.slice(1).join('_');
      var per = function (arr) { return (arr || []).map(function (p) { return p.s + '–' + p.e; }).join(', '); };
      var info = '<div class="tw-eng-info" style="font-size:11.5px;color:var(--t2);margin-top:8px;border-top:1px dashed var(--b2);padding-top:6px">'
        + (t.status ? '<div>' + twEsc(t.status) + '</div>' : '') + (t.route ? '<div>🧭 ' + twEsc(t.route) + '</div>' : '') + (t.assisted ? '<div>🚢 Assisted: <b>' + twEsc(t.assisted) + '</b></div>' : '')
        + (t.me && t.me.periods && t.me.periods.length ? '<div>⚙️ M/E: ' + per(t.me.periods) + ' = <b>' + twEsc(t.me.hrs) + '</b> h</div>' : '')
        + (t.dg && t.dg.periods && t.dg.periods.length ? '<div>🔌 D.G: ' + per(t.dg.periods) + ' = <b>' + twEsc(t.dg.hrs) + '</b> h (P ' + twEsc(t.dg.phrs || '') + ', S ' + twEsc(t.dg.shrs || '0:00') + ')</div>' : '')
        + (t.extra ? '<div>' + twEsc(t.extra) + '</div>' : '')
        + (t.checks && t.checks.length ? '<div style="color:#b45309">⚠ ' + t.checks.map(twEsc).join('<br>⚠ ') + '</div>' : '')
        + '<button class="btn btn-ghost btn-sm" style="font-size:10px;padding:1px 6px;margin-top:4px" onclick="twEngCopyTrip(\'' + date + '\',\'' + vid + '\',\'' + t.id + '\')">📲 Copy in standard format</button></div>';
      var i = h.lastIndexOf('</div>'); return i > 0 ? h.slice(0, i) + info + h.slice(i) : h + info;
    } catch (e) { return h; }
  };
})();
function twEngCopyTrip(date, vid, tid) {
  var e = DB.hsd[date + '_' + vid], t = e && (e.trips || []).filter(function (x) { return x && x.id === tid; })[0]; if (!t) return;
  var txt = TWEngLog.toText(t, date, vid);
  (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { toast('Copied — paste it in WhatsApp', 'var(--ok)'); }, function () { uiAlert(txt); });
}
window.twEngCopyTrip = twEngCopyTrip;

/* the old “Add Trip” form: show the date it will be saved under, and let it be changed (back-dated trips) */
(function () {
  if (typeof openHSDModal !== 'function') return;
  var o = openHSDModal;
  openHSDModal = window.openHSDModal = function () {
    var r = o.apply(this, arguments);
    try {
      var m = document.getElementById('m-hsd'), page = document.getElementById('hsd-date');
      if (m && page) {
        if (!page.value) page.value = today();
        var box = m.querySelector('#h-date-box');
        if (!box) {
          var v = m.querySelector('#h-vessel'), fg = v && (v.closest('.fr3') || v.closest('.fr2') || v.closest('.fg'));
          var html = '<div id="h-date-box" class="fg" style="background:#eef5ff;border:1px solid #bfdbfe;border-radius:10px;padding:8px 10px;margin-bottom:10px"><label class="fl">📅 Date of this trip (change it for a back-dated entry)</label><input type="date" class="fi" id="h-date-pick" style="max-width:200px;font-weight:700"></div>';
          if (fg) fg.insertAdjacentHTML('beforebegin', html); else (m.querySelector('.modal') || m).insertAdjacentHTML('afterbegin', html);
          m.querySelector('#h-date-pick').addEventListener('change', function () { page.value = this.value || today(); try { renderHSD(); } catch (e) {} });
        }
        m.querySelector('#h-date-pick').value = page.value;
        m.querySelector('#h-date-pick').max = today();
      }
    } catch (e) { console.warn(e); }
    return r;
  };
})();
