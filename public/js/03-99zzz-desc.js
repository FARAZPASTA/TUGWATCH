/* ═══════════════════════════════════════════════════════════════════════
   TugWatch 9.99.88 add-on — invoice line description in two taps
   Under every Description box on an Ocean Star invoice:
     • job chips (learnt from your own invoices, most used first): Provision supply,
       Lube oil supply, Crew sign on / off, PC, …
     • place chips: Outer Anchorage, Inner Anchorage, LPO, Jetty …
   A tap writes the whole line in your format:
     "Tug Utilized for Provision supply on M.T. SEA PEARL at Outer Anchorage on 02-01-2027"
   using the Vessel and Date already on the invoice. Tap a place to change only the place.
   The text stays editable.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var JOBS0 = ['Provision supply', 'Lube oil supply', 'Crew sign on / off', 'Crew sign on', 'Crew sign off', 'PC (departure formalities)', 'Sailing & PC', 'Rope supply', 'CO2 supply', 'Store supply', 'Visitor', 'LPO Master to go on board', 'Motor at jetty', 'Crew transfer', 'STS operations', 'Fender shifting', 'Buoy shifting', 'Water supply'];
  var PLACES0 = ['Outer Anchorage', 'Inner Anchorage', 'LPO Anchorage', 'Jetty'];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function acr(s) { return s.replace(/\bco2\b/gi, 'CO2').replace(/\blpo\b/gi, 'LPO').replace(/\bpc\b/gi, 'PC').replace(/\bsts\b/gi, 'STS').replace(/\bkpt\b/gi, 'KPT').replace(/\bro-?ro\b/gi, 'RoRo'); }
  function tc(s) { s = String(s || '').trim().replace(/\s+/g, ' ').toLowerCase().replace(/\s*\d+\s*trips?$/, ''); return s ? acr(s.charAt(0).toUpperCase() + s.slice(1)) : ''; }
  function title(s) { return acr(String(s || '').trim().replace(/\s+/g, ' ').toLowerCase().replace(/(^|\s)([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); })); }
  function key(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  /* learn from the invoices already made */
  function learn() {
    var J = {}, P = {}, I = (window.DB && Array.isArray(DB.osmsInvoices)) ? DB.osmsInvoices : [];
    I.forEach(function (x) {
      if (!x || x.status === 'cancelled') return;
      (x.lines || []).forEach(function (l) {
        var c = parse(l && l.desc); if (!c) return;
        var j = tc(c.job); if (j && j.length <= 45) J[key(j)] = J[key(j)] ? { t: J[key(j)].t, n: J[key(j)].n + 1 } : { t: j, n: 1 };
        if (c.place && c.place.length <= 30) { var q = title(c.place); P[key(q)] = P[key(q)] ? { t: P[key(q)].t, n: P[key(q)].n + 1 } : { t: q, n: 1 }; }
      });
    });
    function top(M, base, max) { var L = Object.keys(M).map(function (k) { return M[k]; }).sort(function (a, b) { return b.n - a.n; }).map(function (x) { return x.t; }); base.forEach(function (b) { if (!L.some(function (x) { return key(x) === key(b); })) L.push(b); }); return L.slice(0, max); }
    return { jobs: top(J, JOBS0, 14), places: top(P, PLACES0, 6) };
  }
  function dmy(v) { var m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; }
  function val(id) { var e = document.getElementById(id); return e ? String(e.value || '').trim() : ''; }
  function parse(t) { /* pull job / place back out of a line already written */
    var m = String(t || '').trim().match(/^tug utili[sz]ed for (.+?)(?: on ((?!\d|\/|off\b|board\b)[^\/]+?))?(?: at (.+?))?(?: on (\d{1,2}[-\/.]\d{1,2}[-\/.]\d{2,4}))?\s*$/i);
    return m ? { job: m[1], vsl: m[2] || '', place: m[3] || '', date: m[4] || '' } : null;
  }
  function compose(job, vsl, place, date) { return 'Tug Utilized for ' + job + (vsl ? ' on ' + vsl : '') + (place ? ' at ' + place : '') + (date ? ' on ' + date : ''); }
  function put(ta, text) {
    ta.value = text;
    try { ta.dispatchEvent(new Event('input', { bubbles: true })); ta.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) {}
  }
  var LAST_PLACE = '';
  function bar(ta) {
    if (ta.__twDescBar) return; var host = ta.parentElement; if (!host) return;
    var L = learn(), b = document.createElement('div'); b.className = 'tw-descbar'; ta.__twDescBar = b;
    b.innerHTML = '<div class="tw-db-row">' + L.jobs.map(function (j) { return '<button type="button" class="tw-db-chip" data-job="' + esc(j) + '">' + esc(j) + '</button>'; }).join('') + '</div>'
      + '<div class="tw-db-row tw-db-pl"><span>📍</span>' + L.places.map(function (p) { return '<button type="button" class="tw-db-chip tw-db-place" data-place="' + esc(p) + '">' + esc(p) + '</button>'; }).join('') + '</div>';
    host.style.flexWrap = 'wrap'; b.style.flexBasis = '100%';
    host.appendChild(b);
    b.addEventListener('mousedown', function (e) { e.preventDefault(); }); /* keep the cursor where it is */
    b.addEventListener('click', function (e) {
      var c = e.target.closest('.tw-db-chip'); if (!c) return; e.preventDefault();
      var cur = parse(ta.value), vsl = val('on-v').toUpperCase(), date = dmy(val('on-d'));
      if (c.hasAttribute('data-job')) {
        var place = (cur && cur.place) || LAST_PLACE || L.places[0] || '';
        put(ta, compose(c.getAttribute('data-job'), (cur && cur.vsl) || vsl, place, (cur && cur.date) || date));
      } else {
        LAST_PLACE = c.getAttribute('data-place');
        if (cur) put(ta, compose(cur.job, cur.vsl || vsl, LAST_PLACE, cur.date || date));
        else if (!String(ta.value).trim()) { /* place first, job next */ }
        else put(ta, String(ta.value).replace(/\s+at\s+.+?(\s+on\s+\d|$)/i, ' at ' + LAST_PLACE + '$1'));
      }
      mark(b, ta);
    });
    mark(b, ta);
    ta.addEventListener('input', function () { mark(b, ta); });
  }
  function mark(b, ta) { var cur = parse(ta.value); [].forEach.call(b.querySelectorAll('.tw-db-chip'), function (c) { var on = cur && (c.hasAttribute('data-job') ? key(c.getAttribute('data-job')) === key(cur.job) : key(c.getAttribute('data-place')) === key(cur.place)); c.classList.toggle('on', !!on); }); }
  function scan() { var f = document.getElementById('tw-osn'); if (!f) return; [].forEach.call(f.querySelectorAll('textarea[data-k="desc"]'), bar); }
  var st = document.createElement('style');
  st.textContent = '.tw-descbar{display:flex;flex-direction:column;gap:4px;margin-top:5px}.tw-db-row{display:flex;flex-wrap:wrap;gap:4px;align-items:center}.tw-db-pl span{font-size:12px;margin-right:2px}'
    + '.tw-db-chip{border:1px solid var(--b2,#d0d7e2);background:var(--s1,#fff);color:var(--t2,#334155);border-radius:999px;padding:3px 10px;font-size:12px;font-weight:600;cursor:pointer;line-height:1.5}'
    + '.tw-db-chip:hover{border-color:var(--accent,#2563eb);color:var(--accent,#2563eb)}.tw-db-chip.on{background:var(--accent,#2563eb);border-color:var(--accent,#2563eb);color:#fff}'
    + '.tw-db-place{font-weight:500}';
  (document.head || document.documentElement).appendChild(st);
  try { new MutationObserver(function () { scan(); }).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) { setInterval(scan, 700); }
  window.twDescParse = parse; window.twDescLearn = learn;
})();
