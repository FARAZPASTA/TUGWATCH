/* ═══════════════════════════════════════════════════════════════════════
   TugWatch 9.99.41 — one calendar, timelines, guided tours, read text from photos
   📅 CALENDAR (FullCalendar, github.com/fullcalendar/fullcalendar, MIT)
      Everything with a date in one place: certificate and document expiries,
      surveys, drydocks, planned / due maintenance, crew sign-on / sign-off,
      anything else with an expiry or due date. Month, week or list view; filter by
      boat and by kind; click an item to open its record. Colours: red ≤ 30 days,
      orange ≤ 90, green later, grey past.
      Opens from the menu (📅 Calendar), the ＋ quick actions, or a top-bar pin.
   📊 TIMELINE (Frappe Gantt, github.com/frappe/gantt, MIT) — drydocks and repair
      jobs as bars. Master / Admin can drag a drydock bar to move its dates.
   🧭 GUIDED TOURS (Driver.js, github.com/kamranahmedse/driver.js, MIT) — the first
      time someone uses TugWatch on a computer, a short walk-through points out the
      main button, the search, the list and the pins — once per person. Any page:
      press ? → "🧭 Show me around this page". Master can switch the first tour off.
   📷 READ TEXT FROM A PHOTO (Tesseract.js, github.com/naptha/tesseract.js, Apache-2.0)
      In any form: 📷 → pick a photo of a receipt, certificate or invoice → the
      text it finds is listed; tap a line to put it in the box you last clicked.
      Dates and amounts found are shown first. Runs on this device; the first use
      downloads about 7 MB (kept for next time). Master can switch it off.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__twCal) return; window.__twCal = 1;
  var $i = function (id) { return document.getElementById(id); };
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function toastx(t, c) { try { toast(t, c || 'var(--ok)'); } catch (e) {} }
  function need(s) { return window.twNeed(s); }
  function mc() { return (window.DB && DB.masterConfig) || {}; }
  function boss() { return window.CU && (CU.role === 'master' || CU.role === 'admin'); }
  function d10(x) { var s = String(x || '').trim(); if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10); var m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/); if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2); return ''; }
  function vName(id) { var v = (DB.vessels || []).filter(function (x) { return x && (x.id === id || x.name === id); })[0]; return v ? v.name : (id && String(id).length < 30 ? String(id) : ''); }

  /* ═════════ 📅 collect dated things ═════════ */
  var SKIP = /^(log|activityLog|changeLog|loginHistory|signOnLog|notifications|threads|accounts|users|dynamicAdmins|masterConfig|recHistory|hsd|stockMoves|presence|expenses|salaries|invoices|paymentAdvices|bankStatements|cashVouchers|dorEntries|trips|tripRegister|voyages|fuelLogs)$/;
  var KIND = [
    [/cert|survey|document|doc|licen|insur|safety|lsa|ffa|equip/i, 'expiry', '📜 Certificates & documents', '#dc2626'],
    [/drydock/i, 'dock', '🏗 Drydock', '#0f766e'],
    [/maint|pms|job|repair|work/i, 'maint', '🔧 Maintenance', '#7c3aed'],
    [/crew|move|contract|leave/i, 'crew', '👷 Crew', '#2563eb']
  ];
  function kindOf(col) { for (var i = 0; i < KIND.length; i++) if (KIND[i][0].test(col)) return KIND[i]; return [null, 'other', '📌 Other dates', '#64748b']; }
  var DATEKEY = /^(expiry|expiryDate|expires|expDate|validTill|validUpto|validUntil|valid_to|dueDate|due|nextDue|next|nextSurvey|renewalDate|signOn|signOff|signOnDate|signOffDate|contractEnd|endDate|fromDate|toDate|dockIn|dockOut)$/;
  function events() {
    var out = [], today = new Date().toISOString().slice(0, 10);
    Object.keys(DB || {}).forEach(function (col) {
      if (SKIP.test(col) || !Array.isArray(DB[col])) return;
      var K = kindOf(col);
      DB[col].forEach(function (r) {
        if (!r || typeof r !== 'object') return;
        var name = r.name || r.title || r.certName || r.docName || r.desc || r.item || r.type || r.crewName || col;
        var vs = vName(r.vessel || r.vesselId || r.vid);
        if (col === 'drydocks' && d10(r.dockIn)) { out.push({ id: col + '|' + r.id, title: '🏗 ' + (vs || '') + ' drydock' + (r.yard ? ' · ' + r.yard : ''), start: d10(r.dockIn), end: d10(r.dockOut) ? new Date(new Date(d10(r.dockOut) + 'T12:00:00').getTime() + 864e5).toISOString().slice(0, 10) : undefined, allDay: true, color: '#0f766e', extendedProps: { k: 'dock', rec: r.id, v: r.vessel || r.vesselId || '' } }); return; }
        Object.keys(r).forEach(function (k) {
          if (!DATEKEY.test(k)) return; var d = d10(r[k]); if (!d || d < '2015-01-01' || d > '2045-12-31') return;
          if ((k === 'fromDate' || k === 'dockIn') && r.toDate) return;
          var kk = /signOn|fromDate/i.test(k) ? 'crew' : /signOff|contractEnd/i.test(k) ? 'crew' : K[1];
          if (/^(next|due|dueDate|nextDue)$/.test(k) && K[1] === 'other') kk = 'maint';
          if (kk === 'maint' && /complet|done|closed/i.test(r.status || '') && k !== 'next') return;
          var days = Math.round((new Date(d + 'T12:00:00') - new Date(today + 'T12:00:00')) / 864e5);
          var color = kk === 'expiry' ? (days < 0 ? '#94a3b8' : days <= 30 ? '#dc2626' : days <= 90 ? '#d97706' : '#16a34a') : (kindOf(kk === 'crew' ? 'crew' : kk === 'maint' ? 'maint' : col)[3]);
          var lab = /signOn/i.test(k) ? 'sign-on' : /signOff/i.test(k) ? 'sign-off' : /contractEnd/i.test(k) ? 'contract ends' : /next|due/i.test(k) ? 'due' : 'expires';
          out.push({ id: col + '|' + r.id + '|' + k, title: (vs ? vs + ' · ' : '') + String(name).slice(0, 60) + ' — ' + lab, start: d, allDay: true, color: color, extendedProps: { k: kk, rec: r.id, v: r.vessel || r.vesselId || '', days: days } });
        });
      });
    });
    return out;
  }

  /* ═════════ 📅 window ═════════ */
  var F = { k: { expiry: 1, dock: 1, maint: 1, crew: 1, other: 1 }, v: '' }, CAL = null;
  window.twCalendar = function (tab) {
    var body = '<div class="tw-cal-bar"><div class="tw-cal-tabs"><button class="btn btn-sm" data-ct="cal">📅 Calendar</button><button class="btn btn-sm" data-ct="gantt">📊 Timeline</button></div>'
      + '<select class="fi" id="tw-cal-v" data-native style="max-width:200px"><option value="">🚢 All boats</option>' + (DB.vessels || []).filter(Boolean).map(function (v) { return '<option value="' + E(v.id) + '"' + (F.v === v.id ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select>'
      + '<div class="tw-cal-k">' + [['expiry', '📜 Expiries'], ['dock', '🏗 Drydock'], ['maint', '🔧 Maintenance'], ['crew', '👷 Crew'], ['other', '📌 Other']].map(function (k) { return '<label><input type="checkbox" data-ck="' + k[0] + '"' + (F.k[k[0]] ? ' checked' : '') + '> ' + k[1] + '</label>'; }).join('') + '</div></div>'
      + '<div id="tw-cal-host" style="min-height:520px"><div style="padding:30px;text-align:center;color:var(--t3)">Loading the calendar…</div></div>'
      + '<div class="tw-cal-leg"><i style="background:#dc2626"></i>≤ 30 days <i style="background:#d97706"></i>≤ 90 days <i style="background:#16a34a"></i>later <i style="background:#94a3b8"></i>past</div>';
    var o = window.__twBox('tw-cal', '📅 Calendar', 'Expiries, surveys, drydocks, maintenance and crew dates in one place', body, 1100);
    var host = $i('tw-cal-host'), mode = tab || 'cal';
    var filt = function (L) { return L.filter(function (e) { return F.k[e.extendedProps.k] && (!F.v || e.extendedProps.v === F.v || vName(e.extendedProps.v) === vName(F.v)); }); };
    var draw = function () {
      [].forEach.call(o.querySelectorAll('[data-ct]'), function (b) { b.className = 'btn btn-sm ' + (b.getAttribute('data-ct') === mode ? 'btn-primary' : 'btn-ghost'); });
      if (mode === 'gantt') return gantt(host, F);
      need('vendor/fullcalendar.min.js').then(function () {
        host.innerHTML = '';
        CAL = new FullCalendar.Calendar(host, {
          initialView: innerWidth < 700 ? 'listMonth' : 'dayGridMonth', height: 'auto', firstDay: 1, dayMaxEvents: 4, nowIndicator: true,
          headerToolbar: { left: 'prev,next today', center: 'title', right: 'dayGridMonth,timeGridWeek,listMonth' },
          buttonText: { today: 'Today', month: 'Month', week: 'Week', list: 'List' },
          events: function (info, ok) { ok(filt(events())); },
          eventClick: function (info) { var id = info.event.extendedProps.rec; if (id && typeof twOpenRecLink === 'function') { o.remove(); twOpenRecLink(id); } },
          eventDidMount: function (info) { info.el.title = info.event.title + (info.event.extendedProps.days != null ? ' (' + (info.event.extendedProps.days < 0 ? Math.abs(info.event.extendedProps.days) + ' days ago' : 'in ' + info.event.extendedProps.days + ' days') + ')' : ''); }
        });
        CAL.render(); [120, 400, 900].forEach(function (ms) { setTimeout(function () { try { CAL.updateSize(); } catch (e) {} }, ms); });   /* the window grows in with an animation: measure again once it is full size */
      }).catch(function () { host.innerHTML = '<div style="padding:20px;color:var(--t3)">The calendar could not load (offline?).</div>'; });
    };
    [].forEach.call(o.querySelectorAll('[data-ct]'), function (b) { b.onclick = function () { mode = b.getAttribute('data-ct'); draw(); }; });
    [].forEach.call(o.querySelectorAll('[data-ck]'), function (c) { c.onchange = function () { F.k[c.getAttribute('data-ck')] = c.checked ? 1 : 0; if (mode === 'cal' && CAL) CAL.refetchEvents(); else draw(); }; });
    $i('tw-cal-v').onchange = function () { F.v = this.value; if (mode === 'cal' && CAL) CAL.refetchEvents(); else draw(); };
    draw();
  };

  /* ═════════ 📊 timeline ═════════ */
  function gantt(host, F) {
    Promise.all([need('vendor/frappe-gantt.min.css'), need('vendor/frappe-gantt.min.js')]).then(function () {
      var T = [], td = new Date().toISOString().slice(0, 10), add = function (d, n) { return new Date(new Date(d + 'T12:00:00').getTime() + n * 864e5).toISOString().slice(0, 10); };
      if (F.k.dock) (DB.drydocks || []).filter(Boolean).forEach(function (r) { var s = d10(r.dockIn); if (!s) return; if (F.v && r.vessel !== F.v && r.vesselId !== F.v) return; var e = d10(r.dockOut) || add(s, 14); T.push({ id: 'dd_' + r.id, name: '🏗 ' + (vName(r.vessel || r.vesselId) || 'Drydock') + (r.yard ? ' · ' + r.yard : ''), start: s, end: e < s ? s : e, progress: e < td ? 100 : s > td ? 0 : Math.round(100 * (new Date(td) - new Date(s)) / Math.max(1, new Date(e) - new Date(s))), custom_class: 'tw-g-dock', _r: r }); });
      if (F.k.maint) (DB.maint || []).filter(Boolean).forEach(function (m) { if (!/repair|breakdown|job|defic/i.test((m.type || '') + ' ' + (m.desc || ''))) return; if (F.v && m.vessel !== F.v) return; var s = d10(m.started || m.date || m.due || m.next || m._at); if (!s) return; var e = d10(m.done) || (/complet|done/i.test(m.status || '') ? s : (td > s ? td : add(s, 3))); T.push({ id: 'mj_' + m.id, name: '🔧 ' + (vName(m.vessel) ? vName(m.vessel) + ' · ' : '') + String(m.desc || m.type || 'Job').slice(0, 50), start: s, end: e < s ? s : e, progress: d10(m.done) ? 100 : 40, custom_class: 'tw-g-job' }); });
      T.sort(function (a, b) { return a.start < b.start ? -1 : 1; }); T = T.slice(-60);
      if (!T.length) { host.innerHTML = '<div style="padding:30px;text-align:center;color:var(--t3)">No drydocks or repair jobs with dates for this choice.</div>'; return; }
      host.innerHTML = '<div style="font-size:12px;color:var(--t3);margin-bottom:6px">' + (boss() ? 'Drag a 🏗 drydock bar or its ends to change its dates.' : '') + '</div><div class="tw-g-wrap"><svg id="tw-g"></svg></div>';
      var fix = function () { var g = $i('tw-g'); if (!g) return; ['height', 'width'].forEach(function (a) { var v = g.getAttribute(a); if (v) g.style.setProperty(a, v + 'px', 'important'); }); g.style.setProperty('max-width', 'none', 'important'); };   /* the app sizes small icons with a general svg rule — give the chart its real size */
      setTimeout(fix, 0); setTimeout(fix, 300);
      new Gantt('#tw-g', T, { view_mode: 'Week', date_format: 'YYYY-MM-DD', bar_height: 22, padding: 16, readonly: !boss(),
        on_click: function (t) { var id = t.id.replace(/^(dd|mj)_/, ''); if (typeof twOpenRecLink === 'function') { var b = $i('tw-cal'); if (b) b.remove(); twOpenRecLink(id); } },
        on_date_change: function (t, s, e) {
          if (!boss() || !/^dd_/.test(t.id)) return;
          var r = (DB.drydocks || []).filter(function (x) { return x && 'dd_' + x.id === t.id; })[0]; if (!r) return;
          r.dockIn = new Date(s.getTime() - s.getTimezoneOffset() * 60000).toISOString().slice(0, 10); r.dockOut = new Date(e.getTime() - e.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
          try { saveDB(); TWSync.syncNow(['drydocks']); audit('🏗 Drydock dates moved on the timeline: ' + r.dockIn + ' → ' + r.dockOut, 'var(--accent)'); } catch (x) {}
          toastx('🏗 Drydock dates saved');
        } });
    }).catch(function () { host.innerHTML = '<div style="padding:20px;color:var(--t3)">The timeline could not load (offline?).</div>'; });
  }

  /* reach it: menu item, ＋ quick actions */
  setInterval(function () {
    if (!window.CU) return;
    var sb = document.querySelector('#sidebar'); if (sb && !sb.querySelector('.tw-cal-nav')) {
      var ref = sb.querySelector('.nav-item[data-page="certificates"]') || sb.querySelector('.nav-item[data-page="dashboard"]');
      if (ref) { var n = ref.cloneNode(true); n.classList.remove('on', 'active'); n.classList.add('tw-cal-nav'); n.removeAttribute('data-page'); n.removeAttribute('onclick'); n.setAttribute('onclick', 'twCalendar()'); [].forEach.call(n.querySelectorAll('.nav-badge,.badge'), function (x) { x.remove(); }); var t = n.querySelector('.nav-label, .ni-label, span:last-child'); n.innerHTML = '<span class="tw-nemo">📅</span> <span>Calendar</span>'; n.title = 'Expiries, surveys, drydocks, maintenance and crew dates'; ref.insertAdjacentElement('beforebegin', n); }
    }
    var f = $i('fab-menu'); if (f && !f.querySelector('.tw-cal-it')) { var c = f.querySelector('button, .fab-item'); if (c) { var b = c.cloneNode(false); b.classList.add('tw-cal-it'); b.removeAttribute('onclick'); b.innerHTML = '📅 Calendar'; b.onclick = function () { try { toggleFabMenu(); } catch (e) {} window.twCalendar(); }; f.appendChild(b); } }
  }, 1500);

  /* ═════════ 🧭 tours ═════════ */
  function fine() { return window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches; }
  function vis(el) { return el && el.offsetParent !== null && el.getBoundingClientRect().width > 0; }
  function steps() {
    var p = document.querySelector('.page.on'); if (!p) return [];
    var S = [], t = ($i('page-title') || {}).textContent || 'This page';
    var add = function (el, title, text, side) { if (vis(el)) S.push({ element: el, popover: { title: title, description: text, side: side || 'bottom', align: 'start' } }); };
    add($i('page-title'), '👋 ' + t, 'A quick look at this page — 30 seconds. Press → or Next.');
    var main = [].filter.call(p.querySelectorAll('.btn-primary'), vis)[0]; add(main, '➕ Main button', 'Add a new entry here. On a computer, Ctrl/⌘+S saves the form when you are done.');
    add($i('tw-sx') || document.querySelector('.tw-sx'), '🔍 Search', 'Type anything — a boat, a crew name, a bill number. It forgives small spelling mistakes.');
    var tbl = [].filter.call(p.querySelectorAll('table, .data-card'), vis)[0]; add(tbl, '📋 The list', 'Click a row to open it. On a phone, swipe a row left for Edit / Delete. Right-click a row to pin it to the top bar.', 'top');
    add($i('tw-pins'), '📌 Your pins', 'Shortcuts you pin show here. Drag to reorder; Alt+1…9 opens them.');
    add(document.querySelector('.tw-cal-nav'), '📅 Calendar', 'All expiries, surveys, drydocks and crew dates in one calendar.', 'right');
    return S;
  }
  window.twTour = function (auto) {
    need('vendor/driver.css').then(function () { return need('vendor/driver.iife.js'); }).then(function () {
      var S = steps(); if (S.length < 2) { if (!auto) toastx('Nothing to show on this page', 'var(--warn)'); return; }
      var d = window.driver.js.driver({ showProgress: true, steps: S, nextBtnText: 'Next →', prevBtnText: '← Back', doneBtnText: 'Got it', progressText: '{{current}} of {{total}}', allowClose: true, overlayOpacity: 0.45 });
      window.__twTourD = d; d.drive();
    }).catch(function () {});
  };
  /* 9.99.82: a form opening over a tour left every box unclickable (the tour switches clicks off everywhere) —
     a form that opens now ends the tour, and forms always take clicks */
  (function () {
    var st = document.createElement('style'); st.id = 'tw-tour-fix';
    st.textContent = '.driver-active .overlay.on,.driver-active .overlay.on *,.driver-active .modal-overlay.on,.driver-active .modal-overlay.on *,.driver-active #tw-trip,.driver-active #tw-trip *{pointer-events:auto}';
    document.head.appendChild(st);
    function end() { var d = window.__twTourD; try { if (d && d.isActive && d.isActive()) d.destroy(); } catch (e) {} window.__twTourD = null;
      if (document.body.classList.contains('driver-active')) { document.body.classList.remove('driver-active', 'driver-fade', 'driver-simple'); [].forEach.call(document.querySelectorAll('.driver-popover,.driver-overlay'), function (x) { x.remove(); }); } }
    setInterval(function () { if (document.body.classList.contains('driver-active') && document.querySelector('.overlay.on .modal, .modal-overlay.on .modal, #tw-trip .modal')) end(); }, 400);
    window.twTourEnd = end;
  })();
  try { TWBus.on('page', function (pg) {
    if (!fine() || mc().tours === false || !window.CU) return;
    /* only once per person, on the first page they open — after that it is ❓ in the shortcuts list (press ?) */
    var key = 'tw_tour_any_' + (CU.username || '');
    try { if (localStorage.getItem(key)) return; } catch (e) { return; }
    var tries = 0, wait = function () { if (++tries > 20) return; if (document.querySelector('.overlay.on .modal, .modal-overlay .modal, #tw-mfa, #tw-force-pw, .tw-bx-o')) return setTimeout(wait, 3000); try { localStorage.setItem(key, '1'); } catch (e) {} window.twTour(true); };
    setTimeout(wait, 1500);
  }); } catch (e) {}
  /* a ❓ in the shortcuts list, and "Show me around" for the page */
  setInterval(function () { var k = document.querySelector('#tw-keys .tw-bx'); if (k && !k.querySelector('.tw-tour-b')) { var b = document.createElement('button'); b.className = 'btn btn-outline btn-sm tw-tour-b'; b.style.marginTop = '10px'; b.textContent = '🧭 Show me around this page'; b.onclick = function () { $i('tw-keys').remove(); window.twTour(); }; k.appendChild(b); } }, 1000);

  /* ═════════ 📷 read text from a photo ═════════ */
  var lastField = null;
  document.addEventListener('focusin', function (e) { var t = e.target; if (t && t.closest && t.closest('.overlay.on .modal, .modal-overlay .modal') && (/^(INPUT|TEXTAREA)$/.test(t.tagName)) && !/checkbox|radio|file|button|submit/.test(t.type || '')) lastField = t; }, true);
  var WORKER = null;
  function ocr(file, prog) {
    return need('vendor/ocr/tesseract.min.js').then(function () {
      var base = new URL('vendor/ocr/', location.href).href;
      if (!WORKER) WORKER = Tesseract.createWorker('eng', 1, { workerPath: base + 'worker.min.js', corePath: base, langPath: base.replace(/\/$/, ''), gzip: true, logger: function (m) { if (prog && m && m.progress != null) prog(m.status, m.progress); } });
      return WORKER;
    }).then(function (w) { return w.recognize(file); }).then(function (r) { return (r && r.data && r.data.text) || ''; });
  }
  function pieces(text) {
    var lines = text.split(/\n+/).map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).filter(function (l) { return l.length >= 2; });
    var dates = [], amts = [];
    text.replace(/\b(\d{1,2}[\/\-.](\d{1,2}|[A-Za-z]{3})[\/\-.](\d{2,4}))\b/g, function (m) { if (dates.indexOf(m) < 0) dates.push(m); return m; });
    text.replace(/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d{1,2})?)|\b(\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?)\b/gi, function (m, a, b) { var v = (a || b || '').replace(/,/g, ''); if (v && amts.indexOf(v) < 0) amts.push(v); return m; });
    return { lines: lines, dates: dates.slice(0, 6), amts: amts.slice(0, 6) };
  }
  window.twReadPhoto = function () {
    if (mc().ocr === false) return toastx('Reading photos is switched off by the Master', 'var(--warn)');
    var target = lastField;
    var o = window.__twBox('tw-ocr', '📷 Read text from a photo', 'Tap a line to put it in the box you last clicked', '<input type="file" accept="image/*" capture="environment" class="fi" id="tw-ocr-f"><div id="tw-ocr-o" style="margin-top:10px;font-size:13px;color:var(--t3)">' + (localStorage.getItem('tw_ocr_ok') ? '' : 'The first time, about 7 MB is downloaded and kept on this device.') + '</div>', 560);
    $i('tw-ocr-f').onchange = function () {
      var f = this.files && this.files[0]; if (!f) return; var out = $i('tw-ocr-o');
      out.innerHTML = '<div class="tw-ocr-p"><i style="width:2%"></i></div><div id="tw-ocr-s">Starting…</div>';
      ocr(f, function (s, p) { var b = out.querySelector('.tw-ocr-p i'), t = $i('tw-ocr-s'); if (b) b.style.width = Math.round(p * 100) + '%'; if (t) t.textContent = s.replace('recognizing text', 'Reading the photo').replace(/loading|initializing/i, 'Getting ready') + ' ' + Math.round(p * 100) + '%'; })
        .then(function (text) {
          try { localStorage.setItem('tw_ocr_ok', '1'); } catch (e) {}
          var P = pieces(text); if (!P.lines.length) { out.innerHTML = 'No text found — try a sharper, straighter photo in good light.'; return; }
          var chip = function (v, ic) { return '<button type="button" class="tw-ocr-c" data-v="' + E(v) + '">' + ic + ' ' + E(v) + '</button>'; };
          out.innerHTML = (P.dates.length || P.amts.length ? '<div style="margin-bottom:8px">' + P.dates.map(function (d) { return chip(d, '📅'); }).join('') + P.amts.map(function (a) { return chip(a, '₹'); }).join('') + '</div>' : '')
            + '<div class="tw-ocr-l">' + P.lines.map(function (l) { return '<button type="button" class="tw-ocr-r" data-v="' + E(l) + '">' + E(l) + '</button>'; }).join('') + '</div>'
            + '<div style="display:flex;gap:8px;margin-top:8px"><button class="btn btn-ghost btn-sm" id="tw-ocr-cp">📋 Copy all</button><span style="font-size:12px;color:var(--t3);align-self:center">' + (target ? 'Goes into: <b>' + E((target.closest('.fg') && (target.closest('.fg').querySelector('.fl') || {}).textContent) || target.placeholder || 'the last box') + '</b>' : 'Click a box in the form first, then tap a line.') + '</span></div>';
          [].forEach.call(out.querySelectorAll('[data-v]'), function (b) { b.onclick = function () {
            var v = b.getAttribute('data-v'); if (!target || !document.body.contains(target)) return toastx('Click a box in the form first', 'var(--warn)');
            if (target.type === 'date') { var d = d10(v.replace(/[.]/g, '/')); if (d) target.value = d; } else if (target.type === 'number') { target.value = v.replace(/[^\d.\-]/g, ''); } else { target.value = target.tagName === 'TEXTAREA' && target.value ? target.value + '\n' + v : v; }
            target.dispatchEvent(new Event('input', { bubbles: true })); target.dispatchEvent(new Event('change', { bubbles: true })); b.classList.add('used'); toastx('📷 Put in');
          }; });
          $i('tw-ocr-cp').onclick = function () { try { navigator.clipboard.writeText(text); toastx('📋 Copied'); } catch (e) {} };
        }).catch(function (e) { out.innerHTML = '❌ Could not read the photo' + (navigator.onLine ? '' : ' (offline the first time)') + '.'; console.warn(e); });
    };
  };
  /* a 📷 button in every open form footer */
  setInterval(function () {
    if (mc().ocr === false) return;
    [].forEach.call(document.querySelectorAll('.overlay.on .modal .modal-footer, .modal-overlay .modal .modal-footer'), function (f) {
      if (f.querySelector('.tw-ocr-b') || !f.closest('.modal').querySelector('input.fi:not([type=checkbox]):not([type=radio]):not([type=file]), textarea')) return;
      var b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-ghost btn-sm tw-ocr-b'; b.textContent = '📷 Read photo'; b.title = 'Read text from a photo of a receipt, certificate or invoice'; b.style.marginRight = 'auto';
      b.onclick = window.twReadPhoto; f.insertBefore(b, f.firstChild);
    });
  }, 1000);

  var st = document.createElement('style'); st.id = 'tw-cal-css';
  st.textContent = '.tw-cal-bar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:10px}.tw-cal-tabs{display:flex;gap:6px}.tw-cal-k{display:flex;gap:12px;flex-wrap:wrap;font-size:13px}.tw-cal-leg{display:flex;gap:6px;align-items:center;font-size:12px;color:var(--t3);margin-top:8px;flex-wrap:wrap}.tw-cal-leg i{width:12px;height:12px;border-radius:3px;display:inline-block;margin-left:8px}'
    + '#tw-cal .fc{--fc-border-color:var(--b1,#e2e8f0);--fc-today-bg-color:color-mix(in srgb,var(--accent,#2563eb) 8%,transparent);font-size:12.5px}#tw-cal .fc .fc-button{background:var(--s1,#fff);color:var(--t1);border:1px solid var(--b1,#e2e8f0);text-transform:none;box-shadow:none}#tw-cal .fc .fc-button-active,#tw-cal .fc .fc-button:hover{background:var(--accent,#2563eb)!important;color:#fff!important;border-color:var(--accent,#2563eb)!important}#tw-cal .fc-event{cursor:pointer;border-radius:5px;padding:1px 3px}#tw-cal .fc-toolbar-title{font-size:18px;font-weight:800}#tw-cal .fc table{margin:0!important;width:100%!important;table-layout:fixed!important}#tw-cal .fc .fc-daygrid-body,#tw-cal .fc .fc-scrollgrid-sync-table,#tw-cal .fc .fc-col-header,#tw-cal .fc .fc-timegrid-body,#tw-cal .fc .fc-timegrid-slots table,#tw-cal .fc .fc-timegrid-cols table{width:100%!important}#tw-cal .fc th,#tw-cal .fc td{padding:0!important;text-transform:none!important;letter-spacing:0!important;min-width:0!important;background:none;position:static}#tw-cal .fc th::after{content:none!important}#tw-cal .fc .fc-col-header-cell-cushion{padding:6px 4px!important;font-weight:700;font-size:12px;color:var(--t2)}#tw-cal .fc tr:hover td{background:none}'
    + '.tw-g-wrap{overflow:auto;border:1px solid var(--b1,#e2e8f0);border-radius:12px;max-height:62vh}.gantt .bar-wrapper.tw-g-dock .bar{fill:#14b8a6}.gantt .bar-wrapper.tw-g-dock .bar-progress{fill:#0f766e}.gantt .bar-wrapper.tw-g-job .bar{fill:#a78bfa}.gantt .bar-wrapper.tw-g-job .bar-progress{fill:#7c3aed}'
    + '.driver-popover{border-radius:14px!important;font-family:inherit!important}.driver-popover-title{font-weight:800!important}'
    + '.tw-ocr-p{height:8px;border-radius:8px;background:var(--bg2,#f1f5f9);overflow:hidden;margin-bottom:6px}.tw-ocr-p i{display:block;height:100%;background:linear-gradient(90deg,#38bdf8,#2563eb);transition:width .2s}'
    + '.tw-ocr-l{display:grid;gap:4px;max-height:42vh;overflow:auto}.tw-ocr-r,.tw-ocr-c{text-align:left;border:1px solid var(--b1,#e2e8f0);background:var(--s1,#fff);border-radius:8px;padding:6px 9px;font-size:13px;cursor:pointer;color:var(--t1)}.tw-ocr-c{display:inline-block;margin:0 6px 6px 0;font-weight:700}.tw-ocr-r:hover,.tw-ocr-c:hover{border-color:var(--accent,#2563eb)}.tw-ocr-r.used,.tw-ocr-c.used{background:#f0fdf4;border-color:#22c55e}';
  (document.head || document.documentElement).appendChild(st);
})();
