/* ═══════════════════════════════════════════════════════════════════════
   9.99.7 — Trip Register: defendering + advance records + HSD log link
   • 🛟 Fendering / defendering as a job type: return from defendering the
     vessel (or taking fenders out), no. and type of fenders, linked to the
     STS job it belongs to (vessel + agent filled from it)
   • an STS where fenders were put on shows “↩ defendering not recorded”
     until the return trip is entered — the return trip is not lost
   • 📅 advance record: a trip entered before it happens is “Planned”.
     When the tug’s HSD daily log of that day has the job (same vessel
     assisted), the trip fills itself: start / end time, location, purpose,
     and becomes Done (marked “from HSD log”). A planned trip whose day has
     passed with no HSD entry asks: done or cancelled? Cancelled trips stay
     out of the billing Excel.
   • 🧾 billable jobs in the HSD logs that are not in the register (vessel
     assisted / STS / crew / towing…) are listed with “+ Add” (form filled
     from the log) or “Not billable”
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function fd(d) { try { return fmtDate(d); } catch (e) { return d; } }
  function addD(d, k) { return new Date(new Date(d + 'T00:00:00').getTime() + k * 864e5).toISOString().slice(0, 10); }
  function vn(id) { var v = (DB.vessels || []).filter(function (x) { return x && x.id === id; })[0]; return v ? v.name : id; }
  function reg() { if (!Array.isArray(DB.tripRegister)) DB.tripRegister = []; return DB.tripRegister; }
  function nm(s) { return String(s || '').toUpperCase().replace(/\b(M\.?\s?V|M\.?\s?T|MV|MT|M\/V|M\/T|SS|TUG|DV)\b\.?/g, ' ').replace(/[^A-Z0-9]+/g, ' ').trim(); }
  function same(a, b) { a = nm(a); b = nm(b); if (!a || !b) return false; if (a === b) return true; var s = a.length < b.length ? a : b, l = s === a ? b : a; return s.length >= 4 && (' ' + l + ' ').indexOf(' ' + s + ' ') >= 0; }
  function names(t) { return [t.ship1, t.ship2, t.ship].filter(Boolean); }
  function boss() { return !!(window.CU && /master|admin/i.test(CU.role || '')); }
  var BILLRX = /sts|ship\s*to\s*ship|crew|tow|assist|berth|unberth|moor|fender|escort|standby|stand\s*by|pilot|hire|charter|launch|transfer|supply|delivery|salvage|push|pull|shift/i, IDLE = /^(idle|at anchor|anchored|at berth|alongside jetty|no work|maintenance|repair|waiting|standby at jetty)$/i;

  /* every trip in the HSD logs */
  function hsdTrips(from, to) {
    var out = [];
    Object.keys(DB.hsd || {}).forEach(function (k) {
      var e = DB.hsd[k]; if (!e || !e.vessel || !e.date || (from && e.date < from) || (to && e.date > to)) return;
      (e.trips || []).forEach(function (t, ti) {
        if (!t) return; var me = t.me || {}, P = me.periods || [];
        out.push({ key: k, ti: ti, vid: e.vessel, date: e.date, t: t, assisted: t.assisted || '', loc: t.loc || '', job: t.job || t.status || t.purpose || '', route: t.route || '', st: me.st || (P[0] && P[0].s) || '', sp: me.sp || (P.length && P[P.length - 1].e) || '', hrs: me.hrs || '', litres: (+me.cons || 0) + (+((t.dg || {}).cons) || 0) });
      });
    });
    return out;
  }
  function billable(h) { if (h.assisted) return true; var j = String(h.job || '').trim(); return !!j && BILLRX.test(j + ' ' + h.route) && !IDLE.test(j); }
  function match(t, H) {
    var cand = H.filter(function (h) { return h.vid === t.vid && h.date === t.date; }); if (!cand.length) return null;
    var byName = cand.filter(function (h) { return h.assisted && names(t).some(function (n) { return same(h.assisted, n); }); });
    if (byName.length) return byName[0];
    var sameDay = reg().filter(function (x) { return x && !x.cancelled && x.vid === t.vid && x.date === t.date; }).length;
    if (cand.length === 1 && sameDay <= 1 && !cand[0].assisted) return cand[0];
    return null;
  }
  function covered(h) { return reg().some(function (x) { return x && x.vid === h.vid && x.date === h.date && (x.hsdLink && x.hsdLink.key === h.key && x.hsdLink.ti === h.ti || (h.assisted ? names(x).some(function (n) { return same(h.assisted, n); }) : (!names(x).length || nm(x.location) === nm(h.loc)))); }); }

  /* fill planned / incomplete trips from the HSD log */
  var SY = { r: -1 };
  function sync() {
    var rev = (window.__twDataRev || 0) + '|' + reg().length; if (SY.r === rev) return; SY.r = rev;
    var H = hsdTrips(addD(td(), -400), null), done = [];
    reg().forEach(function (t) {
      if (!t || t.cancelled || !t.vid || !t.date) return;
      if (!(t.plan || !t.start || !t.end || !t.location)) return;
      var h = match(t, H); if (!h) return;
      var ch = [];
      if (!t.start && h.st) { t.start = h.st; ch.push('start'); } if (!t.end && h.sp) { t.end = h.sp; ch.push('end'); }
      if (!t.location && h.loc) { t.location = h.loc; ch.push('location'); } if (!t.purpose && h.job) { t.purpose = h.job; ch.push('purpose'); }
      var was = t.plan; if (t.plan) { t.plan = 0; t.doneFromHsd = 1; ch.push('done'); }
      t.hsdLink = { key: h.key, ti: h.ti };
      if (ch.length) { t.hsdFill = { at: Date.now(), what: ch }; done.push(vn(t.vid) + ' ' + fd(t.date) + (was ? ' (planned → done)' : '')); }
    });
    if (done.length) { try { saveDB(); } catch (e) {} try { TWSync.syncNow(['tripRegister']); } catch (e) {} try { audit('🧾 Trip register filled from the HSD logs: ' + done.join(', '), 'var(--accent)'); } catch (e) {} }
  }
  window.twTripSync = function () { SY.r = -1; sync(); };

  /* badges and notes in the table */
  window.twTripBadge = function (t) {
    var b = '';
    if (t.cancelled) b += '<span class="tr-bd" style="background:#fee2e2;color:#991b1b">CANCELLED</span>';
    else if (t.plan) b += '<span class="tr-bd" style="background:#fef3c7;color:#92400e" title="Entered in advance — fills itself from the HSD log">📅 PLANNED</span>';
    if (t.fend) b += '<span class="tr-bd" style="background:#e0f2fe;color:#075985">' + (/^Defend/i.test(t.fendAct || '') ? '↩ DEFENDERING' : /\+/.test(t.fendAct || '') ? '🛟 FENDER + RETURN' : '🛟 FENDERING') + '</span>';
    return b;
  };
  function fendersOut(t) { return t.sts && !t.cancelled && (t.fendOut || /fender|mooring \(going|mooring \+/i.test(t.stsStage || '')); }
  function defFor(s) { return reg().filter(function (x) { return x && x.fend && !x.cancelled && /defend|\+/i.test(x.fendAct || '') && (x.linkSts === s.id || (x.date >= s.date && x.date <= addD(s.date, 20) && names(s).some(function (n) { return names(x).some(function (m) { return same(n, m); }); }))); })[0]; }
  window.twTripNote = function (t) {
    var o = '';
    if (t.fend) { var s = t.linkSts && reg().filter(function (x) { return x && x.id === t.linkSts; })[0]; o += '<div class="tr-nt">' + E([t.fendNo ? t.fendNo + ' fender' + (+t.fendNo > 1 ? 's' : '') : '', t.fendType || '', s ? 'for STS of ' + fd(s.date) + ' (' + (s.ship1 || '') + ' ⇄ ' + (s.ship2 || '') + ')' : ''].filter(Boolean).join(' · ')) + '</div>'; }
    if (fendersOut(t)) { var d = defFor(t); o += d ? '<div class="tr-nt" style="color:#15803d">✓ defendering recorded ' + fd(d.date) + '</div>' : '<div class="tr-nt" style="color:#b45309">↩ defendering not recorded yet <a href="#" onclick="event.preventDefault();twTripDefender(\'' + E(t.id) + '\')">+ record it</a></div>'; }
    if (t.doneFromHsd || (t.hsdFill && t.hsdFill.what)) o += '<div class="tr-nt" style="color:#1d4ed8">⛽ ' + (t.doneFromHsd ? 'done — ' : '') + 'filled from the HSD log' + (t.hsdFill ? ' (' + t.hsdFill.what.filter(function (x) { return x !== 'done'; }).join(', ') + ')' : '') + '</div>';
    if (t.plan && t.date < td()) o += '<div class="tr-nt" style="color:#b45309">⚠ day passed, nothing in the HSD log — <a href="#" onclick="event.preventDefault();twTripMark(\'' + E(t.id) + '\',\'done\')">✓ it was done</a> · <a href="#" onclick="event.preventDefault();twTripMark(\'' + E(t.id) + '\',\'cancel\')">✕ cancelled</a></div>';
    return o;
  };
  window.twTripMark = function (id, what) {
    var t = reg().filter(function (x) { return x && x.id === id; })[0]; if (!t) return;
    if (what === 'done') { t.plan = 0; t.doneBy = (window.CU && CU.name) || ''; } else if (what === 'cancel') { t.cancelled = 1; t.plan = 0; t.cancelBy = (window.CU && CU.name) || ''; } else if (what === 'restore') { t.cancelled = 0; }
    try { saveDB(); } catch (e) {} try { audit('🧾 Trip ' + vn(t.vid) + ' ' + fd(t.date) + ' marked ' + (what === 'done' ? 'done' : what === 'cancel' ? 'cancelled' : 'active'), 'var(--accent)'); } catch (e) {}
    twRenderTrips();
  };
  window.twTripIgnore = function (key, ti) { DB.tripIgnore = DB.tripIgnore && typeof DB.tripIgnore === 'object' ? DB.tripIgnore : {}; DB.tripIgnore[key + '#' + ti] = { by: (window.CU && CU.name) || '', at: td() }; try { saveDB(); } catch (e) {} twRenderTrips(); };

  /* the smart panel above the tables */
  var OPEN = { m: true, p: false, f: true };
  window.twTripSmartToggle = function (k) { OPEN[k] = !OPEN[k]; twRenderTrips(); };
  window.twTripSmartPanel = function () {
    try { sync(); } catch (e) { console.warn('trip sync', e); }
    var from = addD(td(), -60), ig = DB.tripIgnore || {}, H = hsdTrips(from, td());
    var miss = H.filter(function (h) { return billable(h) && !ig[h.key + '#' + h.ti] && !covered(h); }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var plan = reg().filter(function (t) { return t && t.plan && !t.cancelled; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var fend = reg().filter(function (t) { return t && fendersOut(t) && !defFor(t); });
    if (!miss.length && !plan.length && !fend.length) return '';
    var box = function (k, icon, title, n, body, tone) { return '<div class="tr-sm ' + tone + '"><div class="tr-sm-h" onclick="twTripSmartToggle(\'' + k + '\')">' + icon + ' <b>' + title + '</b> <span>' + n + '</span><i>' + (OPEN[k] ? '▾' : '▸') + '</i></div>' + (OPEN[k] ? '<div class="tr-sm-b">' + body + '</div>' : '') + '</div>'; };
    var h = '';
    if (miss.length) h += box('m', '🧾', 'In the HSD logs but not in the register — bill them?', miss.length + ' in the last 60 days', miss.slice(0, 40).map(function (x) { return '<div class="tr-sm-r"><span><b>' + E(vn(x.vid)) + '</b> · ' + fd(x.date) + (x.st ? ' · ' + E(x.st + (x.sp ? '–' + x.sp : '')) : '') + ' · ' + E([x.assisted, x.job, x.loc].filter(Boolean).join(' · ') || 'job') + (x.litres ? ' · ' + Math.round(x.litres) + ' L' : '') + '</span><button class="btn btn-primary btn-sm" onclick="twTripFromHsd(\'' + E(x.key) + '\',' + x.ti + ')">＋ Add</button><button class="btn btn-ghost btn-sm" onclick="twTripIgnore(\'' + E(x.key) + '\',' + x.ti + ')">Not billable</button></div>'; }).join(''), 'warn');
    if (fend.length) h += box('f', '↩', 'Fenders still out — defendering not recorded', fend.length, fend.map(function (t) { return '<div class="tr-sm-r"><span><b>' + E(vn(t.vid)) + '</b> · STS ' + fd(t.date) + ' · ' + E((t.ship1 || '') + ' ⇄ ' + (t.ship2 || '')) + ' · ' + E(t.agent || '') + '</span><button class="btn btn-primary btn-sm" onclick="twTripDefender(\'' + E(t.id) + '\')">＋ Record defendering</button></div>'; }).join(''), 'info');
    if (plan.length) h += box('p', '📅', 'Planned (advance records)', plan.length + (plan.some(function (t) { return t.date < td(); }) ? ' · ' + plan.filter(function (t) { return t.date < td(); }).length + ' past' : ''), plan.map(function (t) { return '<div class="tr-sm-r"><span><b>' + E(vn(t.vid)) + '</b> · ' + fd(t.date) + ' · ' + E([t.agent, names(t).join(' ⇄ '), t.location].filter(Boolean).join(' · ')) + (t.date < td() ? ' · <b style="color:#b45309">no HSD entry yet</b>' : '') + '</span><button class="btn btn-ghost btn-sm" onclick="twTripForm(\'' + E(t.id) + '\')">✏️</button>' + (t.date <= td() ? '<button class="btn btn-ghost btn-sm" onclick="twTripMark(\'' + E(t.id) + '\',\'done\')">✓ Done</button><button class="btn btn-ghost btn-sm" onclick="twTripMark(\'' + E(t.id) + '\',\'cancel\')">✕ Cancelled</button>' : '') + '</div>'; }).join(''), '');
    return '<div class="tr-smart">' + h + '</div>';
  };

  /* open the form filled from an HSD log trip / for a defendering return */
  function setv(id, v) { var el = $i(id); if (!el || v == null || v === '') return; if (el.tagName === 'SELECT' && ![].some.call(el.options, function (o) { return o.value === v || o.textContent === v; })) { var o = document.createElement('option'); o.textContent = v; el.insertBefore(o, el.lastElementChild || null); } el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); el.dispatchEvent(new Event('input', { bubbles: true })); }
  window.twTripFromHsd = function (key, ti) {
    var e = (DB.hsd || {})[key], t = e && e.trips && e.trips[ti]; if (!t) return; var me = t.me || {}, P = me.periods || [];
    twTripForm();
    setTimeout(function () {
      setv('tr-vid', e.vessel); setv('tr-date', e.date); setv('tr-loc', t.loc); setv('tr-pur', t.job || t.status);
      var j = String(t.job || '') + ' ' + String(t.route || '');
      if (/sts|ship\s*to\s*ship/i.test(j) && /⇄|&| and |\//.test(t.assisted || '')) { var r = document.querySelector('#tw-trip input[name="tr-ty"][value="sts"]'); if (r) { r.checked = true; twTripType(); } var p = String(t.assisted).split(/\s*(?:⇄|&|\/| and )\s*/i); setv('tr-ship1', p[0]); setv('tr-ship2', p[1]); }
      else if (/crew/i.test(j)) { var c = document.querySelector('#tw-trip input[name="tr-ty"][value="crew"]'); if (c) { c.checked = true; twTripType(); } setv('tr-ship', t.assisted); }
      else if (/fender/i.test(j)) { var f = document.querySelector('#tw-trip input[name="tr-ty"][value="fend"]'); if (f) { f.checked = true; twTripType(); } setv('tr-ship', t.assisted); setv('tr-fact', /defend|return|remov/i.test(j) ? 'Defendering — return with fenders from the vessel' : 'Fendering — taking fenders to the vessel'); }
      else setv('tr-ship', t.assisted);
      setv('tr-start', me.st || (P[0] && P[0].s)); setv('tr-end', me.sp || (P.length && P[P.length - 1].e));
      var rm = $i('tr-rem'); if (rm && !rm.value) rm.value = 'From the HSD log of ' + fd(e.date) + (t.route ? ' — ' + t.route : '');
      var pl = $i('tr-plan'); if (pl) pl.checked = false;
      window.__twTripHsd = { key: key, ti: ti };
    }, 120);
  };
  window.twTripDefender = function (stsId) {
    var s = reg().filter(function (x) { return x && x.id === stsId; })[0]; if (!s) return;
    twTripForm();
    setTimeout(function () {
      var f = document.querySelector('#tw-trip input[name="tr-ty"][value="fend"]'); if (f) { f.checked = true; twTripType(); }
      setv('tr-vid', s.vid); setv('tr-loc', s.location); setv('tr-agent', s.agent); setv('tr-ship', s.ship2 || s.ship1);
      setv('tr-fact', 'Defendering — return with fenders from the vessel'); setv('tr-fsts', s.id);
      setv('tr-date', s.date > td() ? s.date : td());
    }, 120);
  };

  /* form: the job type, the fender fields, advance record */
  var FACT = ['Defendering — return with fenders from the vessel', 'Fendering — taking fenders to the vessel', 'Fendering + defendering (both ways)'];
  function stsList() { return reg().filter(function (x) { return x && x.sts && !x.cancelled && x.date >= addD(td(), -30); }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }); }
  (function () {
    var t = setInterval(function () {
      if (typeof window.twTripForm !== 'function' || typeof window.twTripSave !== 'function' || typeof window.twTripType !== 'function' || typeof window.twRenderTrips !== 'function') return; clearInterval(t);
      var oF = window.twTripForm, oT = window.twTripType, oS = window.twTripSave, oR = window.twRenderTrips;
      window.twTripForm = function (id) {
        window.__twTripHsd = null;
        var r = oF.apply(this, arguments), m = $i('tw-trip'); if (!m) return r;
        var rec = id ? reg().filter(function (x) { return x && x.id === id; })[0] || {} : {};
        var ty = m.querySelector('input[name="tr-ty"]'), row = ty && ty.closest('div');
        if (row) { var l = document.createElement('label'); l.className = 'tr-ty'; l.innerHTML = '<input type="radio" name="tr-ty" value="fend"' + (rec.fend ? ' checked' : '') + ' onchange="twTripType()"> 🛟 Fendering / defendering'; row.appendChild(l); }
        var grid = m.querySelector('#tr-ship') && m.querySelector('#tr-ship').closest('.fg').parentNode;
        if (grid) {
          var S = stsList(), fg = function (lab, inner, wide) { return '<div class="fg tr-fend" style="margin:0' + (wide ? ';grid-column:1/-1' : '') + '"><label class="fl">' + lab + '</label>' + inner + '</div>'; };
          grid.insertAdjacentHTML('beforeend', fg('Fender job', '<select class="fi" id="tr-fact">' + FACT.map(function (x) { return '<option' + (x === rec.fendAct ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>')
            + fg('For the STS job', '<select class="fi" id="tr-fsts" onchange="twTripFendLink(this.value)"><option value="">— not linked —</option>' + S.map(function (x) { return '<option value="' + E(x.id) + '"' + (x.id === rec.linkSts ? ' selected' : '') + '>' + E(fd(x.date) + ' · ' + vn(x.vid) + ' · ' + (x.ship1 || '') + ' ⇄ ' + (x.ship2 || '') + (x.agent ? ' · ' + x.agent : '')) + '</option>'; }).join('') + '</select>')
            + fg('No. of fenders', '<input class="fi" id="tr-fno" type="number" min="0" value="' + E(rec.fendNo || '') + '">')
            + fg('Fender type', '<input class="fi" id="tr-ftype" list="tr-ftypes" value="' + E(rec.fendType || '') + '" placeholder="e.g. Yokohama 3.3 × 6.5 m"><datalist id="tr-ftypes"><option value="Yokohama pneumatic"><option value="Foam filled"><option value="Tyre fender"><option value="Hose + fenders"></datalist>'));
          var stsStage = $i('tr-stage');
          if (stsStage) { stsStage.closest('.fg').insertAdjacentHTML('afterend', '<div class="fg tr-sts" style="margin:0"><label class="fl">Fenders left on the vessel?</label><select class="fi" id="tr-fout"><option value="">No / not ours</option><option value="1"' + (rec.fendOut ? ' selected' : '') + '>Yes — defendering trip to follow</option></select></div>'); }
        }
        var dt = $i('tr-date');
        if (dt) { var fgD = dt.closest('.fg'); fgD.insertAdjacentHTML('beforeend', '<label style="display:flex;gap:6px;align-items:center;font-size:12px;margin-top:5px"><input type="checkbox" id="tr-plan"' + (rec.plan || (!id && false) ? ' checked' : '') + '> 📅 Advance record — not done yet</label>'); dt.addEventListener('change', function () { var p = $i('tr-plan'); if (p && dt.value > td()) p.checked = true; }); }
        twTripType(); return r;
      };
      window.twTripType = function () { var r = oT.apply(this, arguments); var f = document.querySelector('#tw-trip input[name="tr-ty"]:checked'), on = !!(f && f.value === 'fend'); [].forEach.call(document.querySelectorAll('#tw-trip .tr-fend'), function (x) { x.style.display = on ? '' : 'none'; }); if (on) [].forEach.call(document.querySelectorAll('#tw-trip .tr-one'), function (x) { x.style.display = ''; }); return r; };
      window.twTripSave = function (id) {
        var g = function (k) { var e = $i(k); return e ? (e.type === 'checkbox' ? e.checked : e.value.trim()) : ''; };
        var f = document.querySelector('#tw-trip input[name="tr-ty"]:checked'), fend = !!(f && f.value === 'fend');
        var X = { fend: fend ? 1 : 0, fendAct: fend ? g('tr-fact') : '', linkSts: fend ? g('tr-fsts') : '', fendNo: fend ? g('tr-fno') : '', fendType: fend ? g('tr-ftype') : '', fendOut: g('tr-fout') ? 1 : 0, plan: g('tr-plan') ? 1 : 0, hsd: window.__twTripHsd };
        var before = reg().length, r = oS.apply(this, arguments);
        if ($i('tw-trip')) return r;   /* not saved (a check failed) */
        var t = id ? reg().filter(function (x) { return x && x.id === id; })[0] : reg().length > before ? reg()[reg().length - 1] : null;
        if (t) {
          Object.assign(t, { fend: X.fend, fendAct: X.fendAct, linkSts: X.linkSts, fendNo: X.fendNo, fendType: X.fendType, fendOut: t.sts ? X.fendOut : 0, plan: X.plan });
          if (X.fend && !t.purpose) t.purpose = /^Defend/.test(X.fendAct) ? 'Defendering' : 'Fendering';
          if (X.hsd) { t.hsdLink = X.hsd; t.plan = 0; }
          if (t.plan && t.start && t.end && t.date < td()) t.plan = t.plan;
          try { saveDB(); } catch (e) {} SY.r = -1; twRenderTrips();
        }
        return r;
      };
      window.twRenderTrips = function () { return oR.apply(this, arguments); };
      Object.keys(oR).forEach(function (k) { window.twRenderTrips[k] = oR[k]; });
      try { if (typeof PAGE_HOOKS !== 'undefined') PAGE_HOOKS['trip-register'] = 'twRenderTrips'; } catch (e) {}
    }, 500);
  })();
  window.twTripFendLink = function (sid) { var s = reg().filter(function (x) { return x && x.id === sid; })[0]; if (!s) return; setv('tr-vid', s.vid); if (!($i('tr-agent') || {}).value) setv('tr-agent', s.agent); if (!($i('tr-ship') || {}).value) setv('tr-ship', s.ship2 || s.ship1); setv('tr-loc', s.location); };

  /* the HSD log matters for alerts too */
  if (typeof window.twAlertItems === 'function') {
    var oA = window.twAlertItems;
    var wA = function () {
      var list = oA.apply(this, arguments);
      try {
        var ig = DB.tripIgnore || {}, H = hsdTrips(addD(td(), -14), td()), miss = H.filter(function (h) { return billable(h) && !ig[h.key + '#' + h.ti] && !covered(h); });
        if (miss.length) list.push({ key: 'trmiss|' + miss.map(function (h) { return h.key + h.ti; }).join(','), kind: 'Fuel check', icon: '🧾', who: 'Trip Register', page: 'trip-register', sev: 'soon', date: td(), days: null, what: miss.length + ' job' + (miss.length > 1 ? 's' : '') + ' in the HSD logs (last 14 days) not in the Trip Register — may not be billed', note: miss.slice(0, 3).map(function (h) { return vn(h.vid) + ' ' + fd(h.date) + ' ' + (h.assisted || h.job); }).join(' · ') });
        reg().forEach(function (t) { if (t && fendersOut(t) && !defFor(t) && t.date >= addD(td(), -30)) list.push({ key: 'trdef|' + t.id, kind: 'Fuel check', icon: '↩', who: vn(t.vid), vid: t.vid, page: 'trip-register', sev: 'soon', date: t.date, days: null, what: 'Defendering not recorded for the STS of ' + fd(t.date) + ' (' + (t.ship1 || '') + ' ⇄ ' + (t.ship2 || '') + ')' }); });
      } catch (e) {}
      return list;
    };
    Object.keys(oA).forEach(function (k) { wA[k] = oA[k]; }); window.twAlertItems = wA; try { twAlertItems = wA; } catch (e) {}
  }
  var st = document.createElement('style');
  st.textContent = '.tr-bd{display:inline-block;font-size:10px;font-weight:800;border-radius:6px;padding:1px 6px;margin-right:4px}.tr-nt{font-size:10.5px;margin-top:2px}'
    + '.tr-smart{display:grid;gap:8px;margin-bottom:12px}.tr-sm{border:1px solid var(--b1);border-radius:12px;background:var(--bg1,#fff);overflow:hidden}.tr-sm.warn{border-color:#fdba74}.tr-sm.info{border-color:#93c5fd}'
    + '.tr-sm-h{display:flex;gap:8px;align-items:center;padding:9px 12px;cursor:pointer;font-size:13px}.tr-sm-h span{font-size:11.5px;color:var(--t3)}.tr-sm-h i{margin-left:auto;font-style:normal;color:var(--t3)}.tr-sm.warn .tr-sm-h{background:#fff7ed}.tr-sm.info .tr-sm-h{background:#eff6ff}'
    + '.tr-sm-b{padding:4px 12px 10px;max-height:340px;overflow:auto}.tr-sm-r{display:flex;gap:6px;align-items:center;border-top:1px solid var(--b1);padding:6px 0;font-size:12.5px}.tr-sm-r span{flex:1;min-width:0}'
    + '[data-theme=dark] .tr-sm.warn .tr-sm-h{background:#431407}[data-theme=dark] .tr-sm.info .tr-sm-h{background:#172554}';
  document.head.appendChild(st);
})();
