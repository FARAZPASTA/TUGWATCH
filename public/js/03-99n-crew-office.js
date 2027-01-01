/* ═══════════════════════════════════════════════════════════════════════
   9.90 — Crew & office
   9  · Crew document marks: COC / medical / passport state shown next to
        the name in every crew dropdown, on the crew cards, in Work Files
        crew lists; a warning before a port crew list goes out with
        expired documents.
   26 · Crew attendance — month-end record: on-board days per person
        worked out from sign-on, sign-off, transfers and leave; check, edit,
        save (locked). Reminder at month end. Salary payment shows the days
        and a pro-rata amount.
   34 · Office & company documents: trade licence, GST, rent agreement,
        PAN, IEC, insurance … with expiry alerts and copies.
   17 · 📦 Audit pack per tug: one indexed print / PDF with certificates,
        insurance, survey, crew & COCs, safety equipment, fuel log, oil
        record book, port calls and off hire.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function J(s) { return String(s == null ? '' : s).replace(/[^A-Za-z0-9_\-|.:]/g, ''); }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function addD(d, n) { return new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
  function fd(d) { try { return d ? fmtDate(String(d).slice(0, 10)) : '—'; } catch (e) { return d || '—'; } }
  function vn(id) { try { return vname(id); } catch (e) { return id; } }
  function vs() { return (DB.vessels || []).filter(Boolean); }
  function num(v) { var n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isNaN(n) ? 0 : n; }
  function arr(k) { if (!Array.isArray(DB[k])) DB[k] = (DB[k] && typeof DB[k] === 'object' ? Object.keys(DB[k]).map(function (q) { return DB[k][q]; }).filter(Boolean) : []); /* 9.99.76: convert, never wipe */ if (DB[k].some(function (x) { return !x; })) DB[k] = DB[k].filter(Boolean); return DB[k]; }
  function nid() { return typeof uid === 'function' ? uid() : 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function me() { return (window.CU && CU.name) || ''; }
  function boss() { return !!(window.CU && /master|admin/i.test(CU.role || '')); }
  function save(cols, what) { try { saveDB(); } catch (e) {} try { TWSync.syncNow(cols || []); } catch (e) {} if (what) try { audit(what, 'var(--accent)'); } catch (e) {} }
  function days(d) { if (!d) return null; var x = Date.parse(String(d).slice(0, 10) + 'T00:00:00Z'), t = Date.parse(td() + 'T00:00:00Z'); return isNaN(x) ? null : Math.round((x - t) / 864e5); }
  function addPage(id, label, after, hook, icon, kw) {
    var t = setInterval(function () {
      var dash = $i('p-dashboard'), anchor = document.querySelector('.nav-item[data-page="' + after + '"]'); if (!dash || !anchor) return;
      if (!$i('p-' + id)) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-' + id; dash.parentNode.appendChild(d); }
      if (!document.querySelector('.nav-item[data-page="' + id + '"]')) { var n = document.createElement('div'); n.className = 'nav-item'; n.setAttribute('data-page', id); n.textContent = label; anchor.parentNode.insertBefore(n, anchor.nextSibling); }
      try { PAGE_HOOKS[id] = hook; PAGE_TITLES[id] = label; } catch (e) {}
      try { if (typeof SYSTEM_SEARCH_PAGES !== 'undefined') SYSTEM_SEARCH_PAGES.push({ name: label, keywords: kw, icon: icon, page: id, sub: label }); } catch (e) {}
      clearInterval(t);
    }, 800);
  }

  /* ═════════════ 9 · CREW DOCUMENT MARKS ═════════════ */
  var DOCS = [['cexp', 'COC'], ['mexp', 'Medical'], ['pexp', 'Passport']];
  function crewState(m) {
    var bad = [], warn = [];
    DOCS.forEach(function (k) { var d = days(m[k[0]]); if (d == null) return; if (d < 0) bad.push(k[1] + ' expired ' + fd(m[k[0]])); else if (d <= 30) warn.push(k[1] + ' ends in ' + d + ' d'); });
    return { bad: bad, warn: warn, mark: bad.length ? '⛔' : warn.length ? '⚠️' : '', text: bad.concat(warn).join(' · ') };
  }
  window.twCrewState = crewState;
  function crewIndex() { var by = {}; (DB.crew || []).forEach(function (m) { if (m && m.name) by[String(m.name).trim().toUpperCase()] = m; }); return by; }
  function markOptions(by) {
    [].forEach.call(document.querySelectorAll('select'), function (sel) {
      if (sel.closest('#cz-ui') || sel.options.length < 2 || sel.options.length > 400) return;
      [].forEach.call(sel.options, function (o) {
        var base = o.__twCm != null ? o.__twCm : o.textContent.trim(), key = base.toUpperCase(), m = by[key] || by[key.split(' — ')[0].trim()] || by[key.split(' - ')[0].trim()] || by[key.split(' (')[0].trim()];
        if (!m) return; var s = crewState(m), want = s.mark ? base + '  ' + s.mark + ' ' + s.text : base;
        if (o.__twCm == null) { if (o.getAttribute('value') === null) o.setAttribute('value', base); o.__twCm = base; }
        if (o.textContent !== want) o.textContent = want;
      });
    });
  }
  function markText(by) {
    var scopes = ['#p-crew', '#p-work-files', '#p-crew-list', '#p-crewlist', '#tw-rts', '#wf-crew', '.overlay.on'];
    scopes.forEach(function (sc) {
      [].forEach.call(document.querySelectorAll(sc), function (root) {
        if (!root || (!root.classList.contains('overlay') && !root.closest('.page.on') && !root.closest('.overlay.on'))) return;   /* 9.99.44: no offsetParent (it re-measured the page every 2.5 s) */
        var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { var p = n.parentNode; if (!p || p.closest('.wf-paper,script,style,option,select,textarea,input,.tw-cm,#cz-ui')) return 2; var t = n.nodeValue.trim(); return t && by[t.toUpperCase()] ? 1 : 2; } });
        var nodes = []; var n; while ((n = w.nextNode())) nodes.push(n);
        nodes.forEach(function (n) {
          var m = by[n.nodeValue.trim().toUpperCase()], s = crewState(m), nx = n.nextSibling;
          var have = nx && nx.nodeType === 1 && nx.classList.contains('tw-cm') ? nx : null;
          if (!s.mark) { if (have) have.remove(); return; }
          if (have && have.getAttribute('data-t') === s.text) return;
          if (have) have.remove();
          var b = document.createElement('span'); b.className = 'tw-cm ' + (s.bad.length ? 'bad' : 'warn'); b.setAttribute('data-t', s.text); b.title = s.text; b.textContent = s.mark + ' ' + (s.bad.length ? s.bad[0] : s.warn[0]);
          n.parentNode.insertBefore(b, n.nextSibling);
        });
      });
    });
  }
  setInterval(function () { if (!window.DB || !DB.crew || document.hidden) return; if (!document.querySelector('.overlay.on, #p-crew.on, #p-work-files.on, #p-crew-list.on, #p-crewlist.on, #tw-rts')) return; try { var by = crewIndex(); markOptions(by); markText(by); } catch (e) {} }, 2500);
  /* warning before a port crew list goes out */
  if (typeof window.twWfPack === 'function') {
    var oPack = window.twWfPack;
    window.twWfPack = function (id) {
      var self = this, args = arguments;
      try {
        var W = window.TWWF, wf = (DB.workFiles || []).filter(function (x) { return x && x.id === id; })[0];
        if (W && wf) {
          var seen = {}, bad = [];
          ['port', 'actual'].forEach(function (k) { (W.crewList(wf, k) || []).forEach(function (m) { if (!m || seen[m.name]) return; seen[m.name] = 1; var s = crewState(m); if (s.bad.length) bad.push(m.name + ' — ' + s.bad.join(', ')); }); });
          if (bad.length) {
            if (typeof uiConfirm === 'function') { uiConfirm('⛔ These crew have expired documents:\n\n• ' + bad.join('\n• ') + '\n\nMake the pack anyway?', function () { oPack.apply(self, args); }); return; }
            if (!confirm('These crew have expired documents:\n\n' + bad.join('\n') + '\n\nMake the pack anyway?')) return;
          }
        }
      } catch (e) {}
      return oPack.apply(this, arguments);
    };
  }

  /* ═════════════ 26 · CREW ATTENDANCE ═════════════ */
  var AT = 'crew-attendance';
  function ym(d) { return String(d || '').slice(0, 7); }
  function mBounds(m) { var y = +m.slice(0, 4), mo = +m.slice(5, 7), last = new Date(y, mo, 0).getDate(); return { a: m + '-01', b: m + '-' + ('0' + last).slice(-2), n: last }; }
  function lastMonth() { var d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); }
  function overlap(a1, b1, a2, b2) { var a = a1 > a2 ? a1 : a2, b = b1 < b2 ? b1 : b2; return b >= a ? Math.round((Date.parse(b) - Date.parse(a)) / 864e5) + 1 : 0; }
  function leaveDays(name, id, a, b) { return (DB.leaveRecords || []).filter(function (l) { return l && (l.crewId === id || String(l.crewName || '').toUpperCase() === String(name).toUpperCase()) && !/reject|cancel/i.test(l.status || '') && l.from && l.to; }).reduce(function (s, l) { return s + overlap(a, b, l.from, l.to); }, 0); }
  function moves(name, a, b) { return (DB.crewMovements || []).filter(function (x) { return x && String(x.crewName || '').toUpperCase() === String(name).toUpperCase() && x.date >= a && x.date <= b; }).sort(function (x, y) { return x.date < y.date ? -1 : 1; }); }
  function compute(m) {
    var B = mBounds(m), end = B.b < td() ? B.b : td(), rows = [];
    if (B.a > td()) return rows;
    (DB.crew || []).forEach(function (c) {
      if (!c || !c.name || !c.vessel) return; var start = c.son && c.son > B.a ? c.son : B.a; if (start > end) return;
      var on = overlap(start, end, B.a, B.b), lv = leaveDays(c.name, c.id, start, end), mv = moves(c.name, B.a, B.b);
      rows.push({ name: c.name, crewno: c.crewno || '', role: c.role || '', vessel: vn(c.vessel), from: start, to: end, onboard: on, leave: lv, days: Math.max(0, on - lv), note: (start > B.a ? 'joined ' + fd(start) + ' ' : '') + mv.map(function (x) { return (x.from ? vn(x.from) || x.from : '?') + ' → ' + (vn(x.to) || x.to) + ' on ' + fd(x.date); }).join('; ') });
    });
    (DB.exCrew || []).forEach(function (x) {
      if (!x || !x.name || !x.relieve || x.relieve < B.a) return; var start = x.join && x.join > B.a ? x.join : B.a, stop = x.relieve < end ? x.relieve : end; if (start > stop) return;
      if (rows.some(function (r) { return r.name.toUpperCase() === String(x.name).toUpperCase(); })) return;
      var on = overlap(start, stop, B.a, B.b), lv = leaveDays(x.name, x.id, start, stop);
      rows.push({ name: x.name, crewno: x.crewno || '', role: x.role || '', vessel: x.vessels || '', from: start, to: stop, onboard: on, leave: lv, days: Math.max(0, on - lv), note: 'signed off ' + fd(x.relieve) });
    });
    return rows.sort(function (a, b) { return (a.vessel + a.name) < (b.vessel + b.name) ? -1 : 1; });
  }
  function recOf(m) { return arr('crewAttendance').filter(function (r) { return r.month === m; })[0] || null; }
  window.twAttendanceDays = function (name, m) { var r = recOf(m); if (!r) return null; var x = (r.rows || []).filter(function (y) { return String(y.name).toUpperCase() === String(name).toUpperCase(); })[0]; return x ? { days: num(x.days), of: mBounds(m).n, locked: !!r.locked, by: r.savedBy } : null; };
  var AST = { m: '' };
  window.twRenderAttendance = function () {
    var host = $i('p-' + AT); if (!host) return; if (!AST.m) AST.m = new Date().getDate() <= 10 ? lastMonth() : ym(td());
    var m = AST.m, rec = recOf(m), rows = rec ? rec.rows : compute(m), B = mBounds(m), ended = B.b < td();
    var h = '<div class="page-hdr"><div><div class="page-hdr-title">🗓 Crew Attendance — month record</div><div style="font-size:11.5px;color:var(--t3)">Days on board per person, worked out from sign-on, sign-off, transfers and approved leave. Check and change if needed, then save the month — Salary uses these days.</div></div><div style="display:flex;gap:6px;flex-wrap:wrap">'
      + '<input class="fi" type="month" value="' + m + '" onchange="twAttSet(this.value)" style="width:auto"><button class="btn btn-outline btn-sm" onclick="twAttExcel()">📊 Excel</button>'
      + (rec && rec.locked ? (boss() ? '<button class="btn btn-ghost btn-sm" onclick="twAttUnlock()">🔓 Unlock to change</button>' : '') : '<button class="btn btn-ghost btn-sm" onclick="twAttRecalc()">↻ Work out again</button><button class="btn btn-primary btn-sm" onclick="twAttSave()">📌 Save ' + (ended ? '' : 'so far for ') + E(B.a.slice(0, 7)) + '</button>') + '</div></div>';
    h += rec && rec.locked ? '<div class="tw-att-lk">🔒 Saved ' + fd(String(rec.savedAt).slice(0, 10)) + ' by ' + E(rec.savedBy || '') + ' — these days are used for salary.</div>' : !ended ? '<div class="tw-att-lk" style="background:#eff6ff;border-color:#bfdbfe;color:#1e3a8a">The month is not over yet — figures are up to today. Save it at the month end.</div>' : '<div class="tw-att-lk" style="background:#fff7ed;border-color:#fed7aa;color:#9a3412">Not saved yet — check the days and press 📌 Save.</div>';
    var tot = rows.reduce(function (s, r) { return s + num(r.days); }, 0);
    h += rows.length ? '<div class="data-card" style="padding:0;overflow:auto"><table class="tw-brc-t" id="tw-att-t"><thead><tr><th>Name</th><th>Rank</th><th>Vessel</th><th>On board</th><th>Leave</th><th>Days to pay</th><th>Notes</th></tr></thead><tbody>' + rows.map(function (r, i) {
      var ro = rec && rec.locked;
      return '<tr data-i="' + i + '"><td><b>' + E(r.name) + '</b>' + (r.crewno ? '<small>' + E(r.crewno) + '</small>' : '') + '</td><td>' + E(r.role) + '</td><td>' + E(r.vessel) + '</td><td>' + r.onboard + ' / ' + B.n + '<small>' + fd(r.from) + ' – ' + fd(r.to) + '</small></td><td>' + (ro ? r.leave : '<input class="fi att-l" type="number" min="0" value="' + r.leave + '" style="width:70px">') + '</td><td>' + (ro ? '<b>' + r.days + '</b>' : '<input class="fi att-d" type="number" min="0" max="' + B.n + '" value="' + r.days + '" style="width:80px;font-weight:800">') + '</td><td>' + (ro ? E(r.note || '') : '<input class="fi att-n" data-nocaps value="' + E(r.note || '') + '">') + '</td></tr>';
    }).join('') + '</tbody><tfoot><tr><td colspan="5"><b>' + rows.length + ' people</b></td><td><b>' + tot + '</b> days</td><td></td></tr></tfoot></table></div>' : '<div class="empty">Nobody on board in this month.</div>';
    host.innerHTML = h;
    [].forEach.call(host.querySelectorAll('.att-l'), function (inp) { inp.oninput = function () { var tr = inp.closest('tr'), r = rows[+tr.getAttribute('data-i')]; tr.querySelector('.att-d').value = Math.max(0, r.onboard - num(inp.value)); }; });
    window.__twAttRows = rows;
  };
  window.twAttSet = function (m) { AST.m = m; twRenderAttendance(); };
  window.twAttRecalc = function () { twRenderAttendance(); toast('Worked out again from crew records', 'var(--ok)'); };
  function readRows() { var rows = (window.__twAttRows || []).map(function (r) { return Object.assign({}, r); }); [].forEach.call(document.querySelectorAll('#tw-att-t tbody tr'), function (tr) { var r = rows[+tr.getAttribute('data-i')]; if (!r) return; var d = tr.querySelector('.att-d'), l = tr.querySelector('.att-l'), n = tr.querySelector('.att-n'); if (d) r.days = num(d.value); if (l) r.leave = num(l.value); if (n) r.note = n.value.trim(); }); return rows; }
  window.twAttSave = function () {
    var m = AST.m, rows = readRows(), L = arr('crewAttendance'), cur = recOf(m), rec = { id: cur ? cur.id : nid(), month: m, rows: rows, locked: true, savedBy: me(), savedAt: new Date().toISOString() };
    if (cur) Object.assign(cur, rec); else L.push(rec);
    save(['crewAttendance'], 'Crew attendance saved for ' + m + ' (' + rows.length + ' people, ' + rows.reduce(function (s, r) { return s + num(r.days); }, 0) + ' days)'); twRenderAttendance(); toast('📌 ' + m + ' saved and locked', 'var(--ok)');
  };
  window.twAttUnlock = function () { var r = recOf(AST.m); if (!r || !confirm('Unlock ' + AST.m + ' to change the days?')) return; r.locked = false; save(['crewAttendance'], 'Crew attendance ' + AST.m + ' unlocked'); twRenderAttendance(); };
  window.twAttExcel = function () { var m = AST.m, rec = recOf(m), rows = rec ? rec.rows : compute(m), x = [['Month', 'Name', 'Crew No.', 'Rank', 'Vessel', 'From', 'To', 'On board days', 'Leave days', 'Days to pay', 'Notes']]; rows.forEach(function (r) { x.push([m, r.name, r.crewno, r.role, r.vessel, r.from, r.to, r.onboard, r.leave, num(r.days), r.note || '']); }); if (typeof twExcelDownload === 'function') twExcelDownload([{ name: 'Attendance ' + m, rows: x }], 'TugWatch_Crew_Attendance_' + m); };
  /* salary payment hint */
  setInterval(function () {
    var c = $i('sp-crew'), mo = $i('sp-month'), g = $i('sp-gross'); var md = $i('m-salary-pay') && $i('m-salary-pay').querySelector('.modal'); if (!c || !mo || !g || !md || md.offsetParent === null) return;
    var crew = (DB.crew || [])[+c.value], m = mo.value, box = $i('tw-sp-att'), sig = (crew ? crew.name : '') + '|' + m;
    if (!box) { box = document.createElement('div'); box.id = 'tw-sp-att'; box.className = 'tw-att-lk'; mo.closest('.fg').appendChild(box); }
    if (box.getAttribute('data-s') === sig) return; box.setAttribute('data-s', sig);
    if (!crew || !m) { box.style.display = 'none'; return; }
    var a = twAttendanceDays(crew.name, m);
    if (!a) { box.style.display = ''; box.innerHTML = '🗓 No saved attendance for ' + E(m) + ' — <a href="#" onclick="event.preventDefault();closeModal(\'m-salary-pay\');go(\'' + AT + '\');twAttSet(\'' + m + '\')">record the month</a>'; return; }
    var pr = Math.round(num(crew.sal) * a.days / a.of);
    box.style.display = ''; box.innerHTML = '🗓 On board <b>' + a.days + ' of ' + a.of + ' days</b> in ' + E(m) + (a.locked ? ' (saved by ' + E(a.by || '') + ')' : '') + (a.days < a.of && num(crew.sal) ? ' · pro-rata ₹ ' + pr.toLocaleString('en-IN') + ' <button type="button" class="btn btn-outline btn-sm" id="tw-sp-use">Use</button>' : '');
    var u = $i('tw-sp-use'); if (u) u.onclick = function () { g.value = pr; g.dispatchEvent(new Event('input', { bubbles: true })); };
  }, 700);
  addPage(AT, 'Crew Attendance', 'crew', 'twRenderAttendance', '🗓', 'crew attendance days on board month salary present leave');

  /* ═════════════ 34 · OFFICE & COMPANY DOCUMENTS ═════════════ */
  var OD = 'office-docs', TYPES = ['Trade licence', 'GST registration', 'PAN / TAN', 'Shop & establishment', 'IEC (import–export code)', 'Udyam / MSME', 'Professional tax', 'Rent / lease agreement', 'Office insurance', 'Fire NOC', 'Port licence / permit', 'Company registration (MCA)', 'Bank KYC / mandate', 'Staff ID / gate pass', 'Vehicle permit', 'Other'];
  function od() { return arr('officeDocs'); }
  var OST = { c: '', q: '' };
  window.twRenderOfficeDocs = function () {
    var host = $i('p-' + OD); if (!host) return;
    var cos = (DB.companies || []).filter(Boolean), q = OST.q.toUpperCase();
    var L = od().filter(function (r) { return (!OST.c || r.company === OST.c) && (!q || JSON.stringify(r).toUpperCase().indexOf(q) >= 0); }).sort(function (a, b) { var x = a.expiry || '9999', y = b.expiry || '9999'; return x < y ? -1 : 1; });
    var cnt = { ex: 0, soon: 0 }; od().forEach(function (r) { var d = days(r.expiry); if (d != null && d < 0) cnt.ex++; else if (d != null && d <= 60) cnt.soon++; });
    var coName = function (id) { var c = cos.filter(function (x) { return x.id === id; })[0]; return c ? c.name : (id || '—'); };
    var h = '<div class="page-hdr"><div><div class="page-hdr-title">🏢 Office & Company Documents</div><div style="font-size:11.5px;color:var(--t3)">Licences, registrations, agreements and permits for the companies and office — with expiry alerts like the tugs.</div></div><div style="display:flex;gap:6px;flex-wrap:wrap">'
      + '<select class="fi" style="width:auto" onchange="twOdSet(\'c\',this.value)"><option value="">All companies</option>' + cos.map(function (c) { return '<option value="' + E(c.id) + '"' + (c.id === OST.c ? ' selected' : '') + '>' + E(c.name) + '</option>'; }).join('') + '</select><input class="fi" placeholder="Search…" data-nocaps value="' + E(OST.q) + '" onchange="twOdSet(\'q\',this.value)" style="width:150px"><button class="btn btn-outline btn-sm" onclick="twOdExcel()">📊 Excel</button><button class="btn btn-primary btn-sm" onclick="twOdForm()">＋ Add document</button></div></div>';
    h += '<div style="display:flex;gap:8px;margin:0 0 10px;flex-wrap:wrap"><div class="tw-att-lk" style="margin:0;background:#fef2f2;border-color:#fecaca;color:#991b1b">⛔ ' + cnt.ex + ' expired</div><div class="tw-att-lk" style="margin:0;background:#fff7ed;border-color:#fed7aa;color:#9a3412">⏳ ' + cnt.soon + ' expire within 60 days</div><div class="tw-att-lk" style="margin:0">' + od().length + ' documents</div></div>';
    h += L.length ? '<div class="data-card" style="padding:0;overflow:auto"><table class="tw-brc-t"><thead><tr><th>Document</th><th>Company</th><th>Number</th><th>Issued</th><th>Expires</th><th>Held by / place</th><th>Copy</th><th></th></tr></thead><tbody>' + L.map(function (r) {
      var d = days(r.expiry), col = d == null ? 'var(--t3)' : d < 0 ? '#dc2626' : d <= 30 ? '#d97706' : d <= 60 ? '#2563eb' : '#16a34a';
      return '<tr><td><b>' + E(r.type) + '</b>' + (r.title ? '<small>' + E(r.title) + '</small>' : '') + '</td><td>' + E(coName(r.company)) + '</td><td>' + E(r.number || '') + '</td><td>' + fd(r.issue) + '</td><td style="color:' + col + ';font-weight:700">' + (r.expiry ? fd(r.expiry) + '<small>' + (d < 0 ? Math.abs(d) + ' d overdue' : 'in ' + d + ' d') + '</small>' : '<small>no expiry</small>') + '</td><td>' + E(r.holder || '') + '</td><td>' + (r.files || []).map(function (f, k) { return '<a href="#" onclick="event.preventDefault();twViewFile(\'' + E(String(f.url || '').replace(/'/g, '%27')) + '\',\'' + E(String(f.name || '').replace(/'/g, '')) + '\')">📎 ' + (k + 1) + '</a>'; }).join(' ') + '</td><td><button class="btn btn-ghost btn-sm" onclick="twOdForm(\'' + J(r.id) + '\')">✏️</button></td></tr>';
    }).join('') + '</tbody></table></div>' : '<div style="text-align:center;padding:30px;border:2px dashed var(--b2);border-radius:16px;color:var(--t3)"><div style="font-size:30px">🏢</div><b style="color:var(--t1)">No office documents yet</b><br>Add the trade licence, GST, rent agreement and other company papers with their expiry dates.</div>';
    host.innerHTML = h;
  };
  window.twOdSet = function (k, v) { OST[k] = v; twRenderOfficeDocs(); };
  window.twOdForm = function (id) {
    var r = id ? od().filter(function (x) { return x.id === id; })[0] : { company: OST.c || ((DB.companies || []).filter(Boolean)[0] || {}).id, type: 'Trade licence', files: [] }; if (!r) return;
    var old = $i('tw-od'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-od'; m.className = 'overlay on'; m.style.zIndex = 10070;
    m.innerHTML = '<div class="modal" style="max-width:620px"><div class="modal-title">🏢 ' + (id ? 'Edit' : 'Add') + ' office document</div><div class="tw-od-g">'
      + '<div class="fg"><label class="fl">Document *</label><select class="fi" id="od-t">' + TYPES.concat(TYPES.indexOf(r.type) < 0 && r.type ? [r.type] : []).map(function (x) { return '<option' + (x === r.type ? ' selected' : '') + '>' + E(x) + '</option>'; }).join('') + '</select></div>'
      + '<div class="fg"><label class="fl">Company *</label><select class="fi" id="od-c">' + (DB.companies || []).filter(Boolean).map(function (c) { return '<option value="' + E(c.id) + '"' + (c.id === r.company ? ' selected' : '') + '>' + E(c.name) + '</option>'; }).join('') + '<option value="OFFICE"' + (r.company === 'OFFICE' ? ' selected' : '') + '>Office (all)</option></select></div>'
      + '<div class="fg"><label class="fl">Title / details</label><input class="fi" id="od-ti" data-nocaps value="' + E(r.title || '') + '" placeholder="e.g. Office no. 4, Jamnagar — rent agreement"></div>'
      + '<div class="fg"><label class="fl">Number</label><input class="fi" id="od-n" value="' + E(r.number || '') + '"></div>'
      + '<div class="fg"><label class="fl">Issued on</label><input class="fi" type="date" id="od-i" value="' + E(r.issue || '') + '"></div>'
      + '<div class="fg"><label class="fl">Expires on <small style="color:var(--t3)">(blank = no expiry)</small></label><input class="fi" type="date" id="od-e" value="' + E(r.expiry || '') + '"></div>'
      + '<div class="fg"><label class="fl">Issued by</label><input class="fi" id="od-a" value="' + E(r.auth || '') + '"></div>'
      + '<div class="fg"><label class="fl">Held by / kept at</label><input class="fi" id="od-h" value="' + E(r.holder || '') + '"></div>'
      + '<div class="fg" style="grid-column:1/-1"><label class="fl">Copies</label><input class="fi fi-file" type="file" id="od-f" multiple accept=".pdf,.jpg,.jpeg,.png">' + ((r.files || []).length ? '<div style="font-size:11.5px;margin-top:4px">' + r.files.map(function (f) { return '📎 ' + E(f.name); }).join(' · ') + '</div>' : '') + '</div>'
      + '<div class="fg" style="grid-column:1/-1"><label class="fl">Remarks</label><input class="fi" id="od-r" data-nocaps value="' + E(r.remarks || '') + '"></div></div>'
      + '<div class="modal-footer">' + (id ? '<button class="btn btn-ghost" style="color:var(--err)" id="od-x">🗑 Delete</button><span style="flex:1"></span>' : '') + '<button class="btn btn-ghost" onclick="document.getElementById(\'tw-od\').remove()">Cancel</button><button class="btn btn-primary" id="od-ok">💾 Save</button></div></div>';
    document.body.appendChild(m);
    $i('od-ok').onclick = function () {
      var x = { type: $i('od-t').value, company: $i('od-c').value, title: $i('od-ti').value.trim(), number: $i('od-n').value.trim(), issue: $i('od-i').value, expiry: $i('od-e').value, auth: $i('od-a').value.trim(), holder: $i('od-h').value.trim(), remarks: $i('od-r').value.trim() };
      var fs = [].slice.call($i('od-f').files || []), btn = $i('od-ok'); btn.disabled = true; btn.textContent = fs.length ? 'Uploading…' : 'Saving…';
      var done = function (up) { var rec = id ? r : (od().push(Object.assign({ id: nid(), files: [], by: me() }, x)), od()[od().length - 1]); Object.assign(rec, x); rec.files = (rec.files || []).concat((up || []).map(function (u) { return { name: u.name, url: u.url, type: u.type }; })); save(['officeDocs'], 'Office document ' + (id ? 'updated' : 'added') + ': ' + x.type + (x.expiry ? ' (expires ' + x.expiry + ')' : '')); m.remove(); twRenderOfficeDocs(); };
      if (fs.length && typeof twUploadMany === 'function') twUploadMany(fs.map(function (f) { return { file: f, key: 'copy', label: x.type }; }), 'office-docs', done); else done([]);
    };
    if ($i('od-x')) $i('od-x').onclick = function () { var L = od(), i = L.indexOf(r); if (i < 0) return; if (typeof delItem === 'function') { m.remove(); delItem(DB.officeDocs, i, twRenderOfficeDocs, 'Office document — ' + r.type); } else if (confirm('Delete?')) { L.splice(i, 1); save(['officeDocs']); m.remove(); twRenderOfficeDocs(); } };
  };
  window.twOdExcel = function () { var x = [['Document', 'Title', 'Company', 'Number', 'Issued', 'Expires', 'Issued by', 'Held by', 'Remarks']]; od().forEach(function (r) { var c = (DB.companies || []).filter(function (y) { return y && y.id === r.company; })[0]; x.push([r.type, r.title || '', c ? c.name : r.company, r.number || '', r.issue || '', r.expiry || '', r.auth || '', r.holder || '', r.remarks || '']); }); if (typeof twExcelDownload === 'function') twExcelDownload([{ name: 'Office documents', rows: x }], 'TugWatch_Office_Documents_' + td()); };
  addPage(OD, 'Office Documents', 'companies', 'twRenderOfficeDocs', '🏢', 'office company documents trade licence gst rent agreement pan iec permit expiry');

  /* alerts: office documents + month-end attendance */
  if (typeof twAlertItems === 'function') {
    var oAI = twAlertItems;
    twAlertItems = window.twAlertItems = function () {
      var l = oAI.apply(this, arguments), seen = {}; l.forEach(function (i) { seen[i.key] = 1; });
      var push = function (it) { if (seen[it.key]) return; seen[it.key] = 1; it.ack = typeof twAlAckOf === 'function' ? twAlAckOf(it.key) : null; l.push(it); };
      try {
        od().forEach(function (r) { var d = days(r.expiry); if (d == null || d > 60) return; var c = (DB.companies || []).filter(function (y) { return y && y.id === r.company; })[0]; push({ key: 'office|' + r.id + '|' + r.expiry, kind: 'Office document', icon: '🏢', who: c ? c.name : 'Office', date: r.expiry, days: d, sev: d < 0 ? 'overdue' : d <= 7 ? 'urgent' : d <= 30 ? 'soon' : 'later', page: OD, open: "go('" + OD + "');setTimeout(function(){twOdForm('" + J(r.id) + "')},300)", what: r.type + (r.title ? ' — ' + r.title : '') + (d < 0 ? ' expired' : ' expires') }); });
        var dd = new Date(), lm = lastMonth(), mNow = ym(td()), lastDay = new Date(dd.getFullYear(), dd.getMonth() + 1, 0).getDate();
        if (dd.getDate() <= 7 && !recOf(lm) && compute(lm).length) push({ key: 'attend|' + lm, kind: 'Crew attendance', icon: '🗓', who: 'Crew', date: td(), days: 0, sev: 'urgent', page: AT, open: "go('" + AT + "');setTimeout(function(){twAttSet('" + lm + "')},300)", what: 'Save the crew attendance for ' + lm, note: 'days on board are used for salary' });
        if (dd.getDate() === lastDay && !recOf(mNow)) push({ key: 'attend|' + mNow, kind: 'Crew attendance', icon: '🗓', who: 'Crew', date: td(), days: 0, sev: 'soon', page: AT, open: "go('" + AT + "');setTimeout(function(){twAttSet('" + mNow + "')},300)", what: 'Month ends today — save the crew attendance for ' + mNow });
      } catch (e) { console.warn('crew/office alerts', e); }
      return l;
    };
  }
  try { TW_AL_KINDS['Office document'] = '🏢'; TW_AL_KINDS['Crew attendance'] = '🗓'; } catch (e) {}

  /* ═════════════ 17 · AUDIT PACK ═════════════ */
  window.twAuditPack = function (vid) {
    var v = vs().filter(function (x) { return x.id === vid; })[0]; if (!v) return;
    var old = $i('tw-ap'); if (old) old.remove();
    var S = [['certs', 'Certificates (valid ones with copies)', 1], ['ins', 'Insurance — H&M and P&I with copies', 1], ['survey', 'Survey certificate & latest survey', 1], ['crew', 'Crew list with COC / medical / passport (+ COC copies)', 1], ['safety', 'Safety equipment', 1], ['fuel', 'Fuel log summary', 1], ['orb', 'Oil record book', 1], ['calls', 'Port calls', 0], ['offhire', 'Off hire & breakdowns', 0], ['pms', 'Planned maintenance status', 0]];
    var m = document.createElement('div'); m.id = 'tw-ap'; m.className = 'overlay on'; m.style.zIndex = 10070;
    m.innerHTML = '<div class="modal" style="max-width:520px"><div class="modal-title">📦 Audit pack — ' + E(v.name) + '</div><div class="modal-sub">One indexed document for GMB / PSC / charterer inspections. Copies of PDFs and photos are added behind the lists.</div>'
      + S.map(function (s) { return '<label class="tw-ap-c"><input type="checkbox" class="ap-s" value="' + s[0] + '"' + (s[2] ? ' checked' : '') + '> ' + s[1] + '</label>'; }).join('')
      + '<div class="fg" style="margin-top:8px"><label class="fl">Logs and records for the last</label><select class="fi" id="ap-m"><option value="1">1 month</option><option value="3" selected>3 months</option><option value="6">6 months</option><option value="12">12 months</option></select></div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-ap\').remove()">Cancel</button><button class="btn btn-primary" id="ap-ok">📦 Make the pack</button></div></div>';
    document.body.appendChild(m);
    $i('ap-ok').onclick = function () { var on = {}; [].forEach.call(document.querySelectorAll('#tw-ap .ap-s:checked'), function (c) { on[c.value] = 1; }); var mo = +$i('ap-m').value; m.remove(); build(v, on, mo); };
  };
  function build(v, on, months) {
    var W = window.TWWF || {}, w = window.open('about:blank#tw-pack', '_blank'); if (!w) { uiAlert('Allow pop-ups for this site to make the pack.'); return; }
    try { w.document.write('<p style="font:15px system-ui;padding:30px">⏳ Putting the audit pack together…</p>'); } catch (e) {}
    var from = addD(td(), -Math.round(months * 30.4)), sec = [], enc = [], n = 0, by = {};
    var addEnc = function (label, f) { if (!f) return null; var u = f.data || f.url; if (!u) return null; if (by[u]) return by[u]; n++; by[u] = n; enc.push({ no: n, label: label, f: { url: u, name: f.name || label, type: f.type || f.fileType || '' } }); return n; };
    var stat = function (d) { var x = days(d); return x == null ? '' : x < 0 ? '<b style="color:#b91c1c">EXPIRED</b>' : x <= 30 ? '<b style="color:#b45309">' + x + ' d left</b>' : 'Valid'; };
    var tbl = function (head, rows) { return '<table><tr>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr>' + rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + (c == null ? '' : c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>'; };
    var particulars = [['Type', v.type], ['Registration / BP No.', v.regNo || v.bp], ['IMO', v.imo], ['Flag', v.flag], ['GRT / NRT', [v.grt, v.nrt].filter(Boolean).join(' / ')], ['Owner', (function () { var c = (DB.companies || []).filter(function (x) { return x && x.id === v.company; })[0]; return c ? c.name : ''; })()]].filter(function (x) { return x[1]; });
    if (on.certs) {
      var C = (DB.certs || []).filter(function (c) { return c && c.vessel === v.id; }).sort(function (a, b) { return String(a.name) < String(b.name) ? -1 : 1; });
      sec.push(['Certificates', tbl(['Certificate', 'Issued', 'Expires', 'Status', 'Copy'], C.map(function (c) { var x = days(c.expiry), refs = (x == null || x >= 0) && typeof twCertFiles === 'function' ? twCertFiles(c).map(function (f) { return addEnc(c.name, f); }).filter(Boolean) : []; return [E(c.name), fd(c.issue), c.expiry ? fd(c.expiry) : '—', stat(c.expiry) || 'No expiry', refs.length ? 'Encl. ' + refs.join(', ') : '']; }))]);
    }
    if (on.ins) {
      var ins = []; ['insurance', 'pi'].forEach(function (cat) { try { (twVaultSources(v.id, cat) || []).forEach(function (s) { ins.push(addEnc((cat === 'pi' ? 'P&I' : 'H&M') + ' — ' + (s.name || ''), { data: s.data, name: s.name, type: s.type })); }); } catch (e) {} });
      sec.push(['Insurance', tbl(['Cover', 'From', 'To', 'Status'], [['H&M', fd(v.hmFrom), fd(v.hmTo), stat(v.hmTo)], ['P&I', fd(v.piFrom), fd(v.piExpiry), stat(v.piExpiry)]]) + (ins.filter(Boolean).length ? '<p>Copies: Encl. ' + ins.filter(Boolean).join(', ') + '</p>' : '')]);
    }
    if (on.survey) {
      var sv = []; try { (twVaultSources(v.id, 'survey') || []).forEach(function (s) { sv.push(addEnc('Survey — ' + (s.name || ''), { data: s.data, name: s.name, type: s.type })); }); } catch (e) {}
      var apps = (DB.surveyApplications || []).filter(function (r) { return r && r.vessel === v.id; }).sort(function (a, b) { return String(a.surveyDate || a.appliedDate) < String(b.surveyDate || b.appliedDate) ? 1 : -1; }).slice(0, 3);
      sec.push(['Survey', (apps.length ? tbl(['Survey', 'Applied', 'Survey date', 'Status'], apps.map(function (r) { return [E(r.surveyType || ''), fd(r.appliedDate), fd(r.surveyDate), E(r.status || '')]; })) : '<p>No survey applications recorded.</p>') + (sv.filter(Boolean).length ? '<p>Survey certificate: Encl. ' + sv.filter(Boolean).join(', ') + '</p>' : '')]);
    }
    if (on.crew) {
      var cr = (DB.crew || []).filter(function (m) { return m && m.vessel === v.id; });
      sec.push(['Crew on board', cr.length ? tbl(['Name', 'Rank', 'COC No.', 'COC expiry', 'Medical', 'Passport', 'CDC / INDOS', 'COC copy'], cr.map(function (m) { var coc = (m.docs || []).filter(function (d) { return d && d.key === 'coc'; }).map(function (d) { return addEnc('COC — ' + m.name, { url: d.url || d.data, name: d.name, type: d.type }); }).filter(Boolean); return [E(m.name), E(m.role || ''), E(m.coc || ''), fd(m.cexp) + ' ' + stat(m.cexp), fd(m.mexp) + ' ' + stat(m.mexp), fd(m.pexp) + ' ' + stat(m.pexp), E([m.cdc, m.indos].filter(Boolean).join(' / ')), coc.length ? 'Encl. ' + coc.join(', ') : '']; })) : '<p>No crew assigned to this tug.</p>']);
    }
    if (on.safety) {
      var si = (DB.safetyItems || []).filter(function (x) { return x && x.vessel === v.id; });
      sec.push(['Safety equipment', si.length ? tbl(['Item', 'Qty', 'Serial', 'Location', 'Last serviced', 'Next due', 'Status'], si.map(function (x) { var nx = x.expiry || (x.lastDone && x.months ? (function () { var d = new Date(x.lastDone + 'T00:00:00'); d.setMonth(d.getMonth() + +x.months); return d.toISOString().slice(0, 10); })() : ''); return [E(x.item), E(x.qty || ''), E(x.serial || ''), E(x.location || ''), fd(x.lastDone), fd(nx), stat(nx)]; })) : '<p>No safety equipment recorded.</p>']);
    }
    if (on.fuel) {
      var H = DB.hsd || {}, mon = {};
      Object.keys(H).forEach(function (k) { var e = H[k]; if (!e || e.vessel !== v.id || !e.date || e.date < from) return; var mm = e.date.slice(0, 7), x = mon[mm] = mon[mm] || { d: 0, me: 0, dg: 0, cons: 0, recv: 0 }; x.d++; (e.trips || []).forEach(function (t) { if (!t) return; var h = function (q) { try { return twHrs(q); } catch (er) { return 0; } }; x.me += h(t.me && t.me.hrs); x.dg += h(t.dg && t.dg.hrs); x.cons += num(t.me && t.me.cons) + num(t.dg && t.dg.cons); x.recv += num(t.hsd && t.hsd.recv); }); });
      sec.push(['Fuel log (last ' + months + ' month' + (months > 1 ? 's' : '') + ')', Object.keys(mon).length ? tbl(['Month', 'Days logged', 'M/E hours', 'D.G hours', 'Consumed (L)', 'Received (L)'], Object.keys(mon).sort().map(function (k) { var x = mon[k]; return [k, x.d, Math.round(x.me), Math.round(x.dg), Math.round(x.cons).toLocaleString('en-IN'), Math.round(x.recv).toLocaleString('en-IN')]; })) : '<p>No fuel log entries in this period.</p>']);
    }
    if (on.orb) {
      var ob = (DB.orbEntries || []).filter(function (x) { return x && x.vessel === v.id && x.date >= from; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
      sec.push(['Oil record book', ob.length ? tbl(['Date', 'Time', 'Code', 'Operation', 'Qty', 'Tanks', 'Officer'], ob.map(function (x) { return [fd(x.date), E(x.time || ''), E(x.code || ''), E(x.operation || ''), E(x.qty || ''), E(x.tanks || ''), E(x.officer || '')]; })) : '<p>No oil record book entries in this period.</p>']);
    }
    if (on.calls) { var pc = (DB.portCalls || []).filter(function (r) { return r && r.vessel === v.id && (r.departure || r.arrival || '') >= from; }); sec.push(['Port calls', pc.length ? tbl(['Port', 'Arrived', 'Sailed', 'Purpose'], pc.map(function (r) { return [E(r.port), fd(r.arrival), r.departure ? fd(r.departure) : 'in port', E(r.purpose || '')]; })) : '<p>No port calls in this period.</p>']); }
    if (on.offhire) { var oh = (DB.offHire || []).filter(function (r) { return r && r.vessel === v.id && String(r.to || td()) >= from; }), bd = (DB.engBreakdowns || []).filter(function (b) { return b && b.vessel === v.id && b.date >= from; }); sec.push(['Off hire & breakdowns', (oh.length ? tbl(['Off hire from', 'To', 'Reason', 'What'], oh.map(function (r) { return [String(r.from).replace('T', ' '), r.to ? String(r.to).replace('T', ' ') : 'still off hire', E(r.reason), E(r.what || '')]; })) : '<p>No off hire.</p>') + (bd.length ? tbl(['Breakdown date', 'Machine', 'What', 'Down h', 'Status'], bd.map(function (b) { return [fd(b.date), E(b.machine || ''), E(b.what || ''), E(b.downHrs || ''), E(b.status || '')]; })) : '')]); }
    if (on.pms && window.TWFLEET) { var pt = (DB.pmsTasks || []).filter(function (t) { return t && t.vessel === v.id; }); sec.push(['Planned maintenance', pt.length ? tbl(['Engine', 'Job', 'Every', 'Last done', 'Status'], pt.map(function (t) { var s = TWFLEET.pmsState(t); return [E(t.engine), E(t.task), [t.everyHrs ? t.everyHrs + ' h' : '', t.everyDays ? t.everyDays + ' d' : ''].filter(Boolean).join(' / '), fd(t.lastDate), E(s.st) + (s.left ? ' · ' + E(s.left) : '')]; })) : '<p>No planned maintenance jobs.</p>']); }
    var co = (DB.companies || []).filter(function (x) { return x && x.id === v.company; })[0];
    var head = ''; try { head = co && typeof twLhHeaderHtml === 'function' ? '<div class="lh">' + twLhHeaderHtml(co) + '</div>' : ''; } catch (e) {}
    var pages = [];
    pages.push('<div class="pg">' + head + '<div class="wf-c"><b style="font-size:18px">AUDIT PACK — ' + E(v.name) + '</b><br>Prepared ' + fd(td()) + ' by ' + E(me()) + '</div>' + (particulars.length ? tbl(['Particular', ''], particulars.map(function (p) { return [p[0], E(p[1])]; })) : '')
      + '<p style="margin-top:14px"><b>Contents</b></p><table class="idx"><tr><th style="width:9%">No.</th><th>Section</th></tr>' + sec.map(function (s, i) { return '<tr><td>' + (i + 1) + '</td><td>' + E(s[0]) + '</td></tr>'; }).join('') + (enc.length ? '<tr><td>' + (sec.length + 1) + '</td><td>Enclosures 1–' + enc.length + '</td></tr>' : '') + '</table></div>');
    sec.forEach(function (s, i) { pages.push('<div class="pg"><h3 style="font-size:15px;margin:0 0 8px">' + (i + 1) + '. ' + E(s[0]) + '</h3>' + s[1] + '</div>'); });
    var isImg = W.isImg || function (f) { return /^image\//.test(f.type || '') || /\.(png|jpe?g|gif|webp)/i.test(f.name || '') || /^data:image/.test(f.url || ''); };
    var isPdf = W.isPdf || function (f) { return /pdf/i.test((f.type || '') + (f.name || '')) || /^data:application\/pdf/.test(f.url || ''); };
    enc.reduce(function (pr, e) {
      return pr.then(function () {
        var f = e.f, cap = '<span class="encl">Encl. ' + e.no + ' — ' + E(e.label) + '</span>';
        if (isImg(f)) { pages.push('<div class="pg att">' + cap + '<img src="' + E(String(f.url).split('#')[0]) + '"></div>'); return; }
        if (isPdf(f) && W.pdfImages) return W.pdfImages(f.url).then(function (imgs) { if (imgs && imgs.length) imgs.forEach(function (d) { pages.push('<div class="pg att">' + cap + '<img src="' + d + '"></div>'); }); else pages.push('<div class="pg">' + cap + '<p>Print separately: ' + E(f.name) + '</p></div>'); }).catch(function () { pages.push('<div class="pg">' + cap + '<p>Print separately: ' + E(f.name) + '</p></div>'); });
        pages.push('<div class="pg">' + cap + '<p>Print separately: ' + E(f.name) + '</p></div>');
      });
    }, Promise.resolve()).then(function () {
      var css = (W.PACK_CSS || 'body{font-family:Arial,sans-serif}.pg{page-break-after:always;padding:14mm}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:4px}img{max-width:100%}') + 'table td,table th{font-size:11px;padding:3px 5px}h3{color:#0f172a}';
      var html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Audit pack — ' + E(v.name) + '</title><style>' + css + '</style></head><body><div id="bar"><b>📦 Audit pack — ' + E(v.name) + '</b><span style="flex:1"></span><span>' + sec.length + ' sections · ' + enc.length + ' enclosure(s)</span><button onclick="print()">🖨 Print / Save as PDF</button></div>' + pages.join('') + '</body></html>';
      try { w.document.open(); w.document.write(html); w.document.close(); } catch (e) {}
      try { audit('Audit pack made: ' + v.name + ' (' + sec.length + ' sections, ' + enc.length + ' enclosures)', 'var(--accent)'); } catch (e) {}
    });
  }
  function apBtn(card, v) { var hdr = card.querySelector('.vacc-hdr-r'); if (!hdr || hdr.querySelector('.tw-ap-btn')) return; var b = document.createElement('button'); b.className = 'btn btn-outline btn-sm tw-ap-btn'; b.style.fontSize = '10px'; b.textContent = '📦 Audit pack'; b.title = 'One indexed PDF for inspections'; b.onclick = function (e) { e.stopPropagation(); twAuditPack(v.id); }; var rp = [].filter.call(hdr.querySelectorAll('button'), function (x) { return /Report/.test(x.textContent); })[0]; if (rp) rp.insertAdjacentElement('beforebegin', b); else hdr.appendChild(b); }
  if (window.TWCard) TWCard.use('audit-pack', apBtn, { on: 'render' });
  else setInterval(function () { vs().forEach(function (v) { var c = document.querySelector('#vc-' + CSS.escape(v.id)); if (c) apBtn(c, v); }); }, 1500);

  var st = document.createElement('style');
  st.textContent = '.tw-cm{display:inline-block;margin-left:6px;font-size:10.5px;font-weight:800;border-radius:6px;padding:1px 6px;vertical-align:1px;white-space:nowrap}.tw-cm.bad{background:#fee2e2;color:#991b1b}.tw-cm.warn{background:#fef3c7;color:#92400e}'
    + '.tw-att-lk{background:#f0fdf4;border:1px solid #bbf7d0;color:#166534;border-radius:12px;padding:8px 12px;font-size:12.5px;margin:0 0 10px}#tw-sp-att{margin:6px 0 0}'
    + '.tw-od-g{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}@media(max-width:640px){.tw-od-g{grid-template-columns:1fr}}.tw-ap-c{display:flex;gap:8px;align-items:center;font-size:13px;margin:5px 0;cursor:pointer}';
  document.head.appendChild(st);
})();
