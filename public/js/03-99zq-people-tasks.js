/* ═══════════════════════════════════════════════════════════════════════
   Part 3 — people, tasks, data health, simple mode
   • 📌 Make a task (owner + due date) from an alert, a material request
     or a problem report; the row then shows who has it.
   • 👥 People: one list of logins, office staff, crew and ex-crew, with
     the boats each ex-crew member served on.
   • 🩺 Data health: fuel logs missing, port calls still open, NDCs not
     joined to a port call, certificates expiring (also in the daily email).
   • 🧒 Simple mode: chosen logins (crew, drivers) see only a few pages,
     with bigger buttons. Master picks who and which pages.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function L(k) { return (window.DB && Array.isArray(DB[k]) ? DB[k] : []).filter(Boolean); }
  function arr(k) { if (!Array.isArray(DB[k])) DB[k] = (DB[k] && typeof DB[k] === 'object' ? Object.keys(DB[k]).map(function (q) { return DB[k][q]; }).filter(Boolean) : []); /* 9.99.76: convert, never wipe */ return DB[k]; }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function addD(d, n) { var x = new Date(String(d).slice(0, 10) + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); }
  function fd(d) { try { return fmtDate(String(d).slice(0, 10)); } catch (e) { return d; } }
  function vn(id) { try { return vname(id) || id; } catch (e) { return id; } }
  function isM() { return window.CU && CU.role === 'master'; }
  function isA() { return window.CU && (CU.role === 'master' || CU.role === 'admin'); }
  function nid() { try { return uid(); } catch (e) { return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); } }
  function M(o) { try { return typeof meta === 'function' ? meta(o) : o; } catch (e) { return o; } }
  function save(cols, msg) { try { saveDB(); } catch (e) {} try { TWSync.syncNow(cols); } catch (e) {} if (msg) try { audit(msg, 'var(--accent)'); } catch (e) {} }
  function mc() { DB.masterConfig = DB.masterConfig || {}; return DB.masterConfig; }
  function box(id, title, sub, body, wide) {
    var o = $i(id); if (o) o.remove();
    var m = document.createElement('div'); m.id = id; m.className = 'overlay on'; m.style.zIndex = 10070;
    m.innerHTML = '<div class="modal" style="max-width:' + (wide || 640) + 'px;max-height:88vh;overflow:auto"><div class="modal-title">' + title + '</div>' + (sub ? '<div class="modal-sub">' + sub + '</div>' : '') + '<div class="tw-bx">' + body + '</div><div class="modal-actions" style="margin-top:12px"><button class="btn btn-ghost" onclick="document.getElementById(\'' + id + '\').remove()">Close</button></div></div>';
    m.addEventListener('click', function (e) { if (e.target === m) m.remove(); });
    document.body.appendChild(m); return m;
  }
  window.__twBox = box;

  /* ═════════ 📌 tasks from anything ═════════ */
  function staff() {
    var S = [], seen = {};
    function add(id, name, tag) { if (!id || !name || seen[id]) return; seen[id] = 1; S.push({ id: id, name: name, tag: tag }); }
    L('users').forEach(function (u) { add(u.id, u.name, u.desig || 'Staff'); });
    try { (typeof ADMINS !== 'undefined' ? ADMINS : window.ADMINS || []).concat(L('dynamicAdmins')).forEach(function (a) { add(a.id, a.name, 'Admin'); }); } catch (e) {}
    if (window.CU) add(CU.id || CU.username, CU.name || CU.username, CU.role === 'master' ? 'Master' : CU.role);
    L('accounts').forEach(function (a) { add(a.id, a.name, a.desig || a.role || ''); });
    L('officeStaff').forEach(function (s) { add(s.id, s.name, s.desig || 'Office'); });
    return S.sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
  }
  function tasksFor(key) { return L('taskList').filter(function (t) { return t.src && t.src.key === key; }); }
  function openTask(key) { return tasksFor(key).filter(function (t) { return !/^(done|completed|closed)$/i.test(t.status || ''); })[0] || null; }
  window.twTaskChip = function (key) {
    var t = openTask(key); if (!t) return '';
    var late = t.due && t.due < td();
    return '<span class="tw-tk-chip' + (late ? ' late' : '') + '" title="' + E(t.title) + '">📌 ' + E(t.assignedTo || '—') + (t.due ? ' · ' + (late ? 'late, ' : 'by ') + fd(t.due) : '') + '</span>';
  };
  window.twMakeTask = function (src) {
    if (!window.CU) return;
    var ex = openTask(src.key);
    if (ex && !confirm('📌 ' + (ex.assignedTo || 'Someone') + ' already has this (due ' + (ex.due ? fd(ex.due) : '—') + '). Make another task anyway?')) return;
    var S = staff();
    var b = '<div class="fg"><label class="fl">What to do</label><input class="fi" id="tk-t" value="' + E(src.title || '') + '"></div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div class="fg"><label class="fl">Who</label><select class="fi" id="tk-w"><option value="">— choose —</option>' + S.map(function (s) { return '<option value="' + E(s.id) + '">' + E(s.name) + (s.tag ? ' (' + E(s.tag) + ')' : '') + '</option>'; }).join('') + '</select></div>'
      + '<div class="fg"><label class="fl">Finish by</label><input class="fi" type="date" id="tk-d" value="' + addD(td(), src.days || 3) + '"></div></div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div class="fg"><label class="fl">Priority</label><select class="fi" id="tk-p"><option>Normal</option><option>High</option><option>Urgent</option><option>Low</option></select></div>'
      + '<div class="fg"><label class="fl">Boat</label><select class="fi" id="tk-v"><option value="">General / Office</option>' + L('vessels').map(function (v) { return '<option value="' + E(v.id) + '"' + (v.id === src.vessel ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select></div></div>'
      + '<div class="fg"><label class="fl">Note</label><textarea class="fi" id="tk-n" rows="2">' + E(src.note || '') + '</textarea></div>'
      + '<button class="btn btn-primary" id="tk-save">📌 Make the task</button>';
    box('tw-tk', '📌 Make a task', 'It shows in Tasks and on this row until it is done.', b, 520);
    $i('tk-save').onclick = function () {
      var t = $i('tk-t').value.trim(), w = $i('tk-w'); if (!t) { uiAlert('Write what to do.'); return; }
      if (!w.value) { uiAlert('Choose who will do it.'); return; }
      var who = w.options[w.selectedIndex].text.replace(/ \([^)]*\)$/, '');
      arr('taskList').push(M({ id: nid(), title: t, cat: src.cat || 'Follow-up', vessel: $i('tk-v').value, priority: $i('tk-p').value, desc: $i('tk-n').value, assignedId: w.value, assignedTo: who, due: $i('tk-d').value, status: 'Open', updates: [], src: { type: src.type, key: src.key, id: src.id || '' } }));
      save(['taskList'], '📌 Task for ' + who + ': ' + t.slice(0, 80));
      $i('tw-tk').remove(); toast('📌 Task given to ' + who + ' ✓', 'var(--ok)');
      try { if (src.type === 'alert' && typeof renderAlertsCentre === 'function') renderAlertsCentre(); } catch (e) {}
      try { TWUI.run && TWUI.run(); } catch (e) {}
      decorate();
    };
  };

  /* alerts: wrap the row builder */
  (function hook() {
    if (typeof window.twAlRow !== 'function') return setTimeout(hook, 600);
    var o = window.twAlRow; if (o.__tk) return;
    var w = function (it) {
      var h = o.apply(this, arguments); try {
        var key = 'al|' + String(it.key || '');
        window.__twAlByKey = window.__twAlByKey || {}; window.__twAlByKey[key] = it;
        var ins = (window.twTaskChip(key) || '') + '<button class="btn btn-ghost btn-sm" title="Give this to someone with a due date" onclick="twAlTask(\'' + E(key).replace(/'/g, '') + '\')">📌</button>';
        var i = h.lastIndexOf('</div></div>'); if (i > 0) h = h.slice(0, i) + ins + h.slice(i);
      } catch (e) {} return h;
    };
    w.__tk = 1; Object.keys(o).forEach(function (k) { w[k] = o[k]; }); window.twAlRow = w; try { twAlRow = w; } catch (e) {}
  })();
  window.twAlTask = function (key) {
    var it = (window.__twAlByKey || {})[key] || {};
    var vid = ''; L('vessels').forEach(function (v) { if (v.name === it.who) vid = v.id; });
    twMakeTask({ type: 'alert', key: key, title: (it.what || '') + (it.kind ? ' — ' + it.kind : ''), vessel: it.vid || vid, note: it.note || '', days: it.days > 0 ? Math.min(it.days, 7) : 2, cat: 'Compliance' });
  };

  /* material requests and problem reports: a 📌 button on each row */
  function decorate() {
    var R = L('requests');
    document.querySelectorAll('.page.on button[onclick^="twReqDelete(\'"], .page.on button[onclick^="openFulfill("]').forEach(function (b) {
      var row = b.closest('tr'); if (!row || row.querySelector('.tw-tk-b')) return;
      var a = b.getAttribute('onclick'), m = a.match(/twReqDelete\('([^']+)'/), r = null;
      if (m) r = R.filter(function (x) { return x.id === m[1]; })[0]; else { m = a.match(/openFulfill\((\d+)\)/); if (m) r = (DB.requests || [])[+m[1]]; }
      if (!r || !r.id) return;
      var key = 'rq|' + r.id;
      b.insertAdjacentHTML('beforebegin', (twTaskChip(key) || '') + '<button class="btn btn-ghost btn-sm tw-tk-b" title="Give this request to someone" onclick="twReqTask(\'' + E(r.id) + '\')">📌</button>');
    });
    document.querySelectorAll('.page.on button[onclick^="twRpCopy(\'"]').forEach(function (b) {
      var row = b.closest('.tw-hc-rep') || b.parentNode; if (!row || row.querySelector('.tw-tk-b')) return;
      var id = (b.getAttribute('onclick').match(/twRpCopy\('([^']+)'/) || [])[1]; if (!id) return;
      b.insertAdjacentHTML('afterend', (twTaskChip('pr|' + id) || '') + '<button class="btn btn-ghost btn-sm tw-tk-b" title="Give this problem to someone" onclick="twRpTask(\'' + E(id) + '\')">📌 Task</button>');
    });
  }
  window.twReqTask = function (id) { var r = L('requests').filter(function (x) { return x.id === id; })[0]; if (!r) return; twMakeTask({ type: 'request', key: 'rq|' + id, id: id, title: 'Get ' + (r.item || 'item') + (r.qty ? ' × ' + r.qty + ' ' + (r.unit || '') : '') + ' (' + (r.ref || 'request') + ')', vessel: r.vessel, days: /urgent|high/i.test(r.urg || '') ? 1 : 4, cat: 'Purchase', note: r.rem || '' }); };
  window.twRpTask = function (id) { var r = L('problemReports').filter(function (x) { return x.id === id; })[0]; if (!r) return; twMakeTask({ type: 'problem', key: 'pr|' + id, id: id, title: 'Fix: ' + String(r.what || '').slice(0, 120), days: 3, cat: 'IT / App', note: 'Reported by ' + (r.by || '?') }); };
  try { TWUI.ensure('tw-task-buttons', decorate); } catch (e) {}

  /* ═════════ 👥 People ═════════ */
  function people() {
    var P = [], byName = {};
    function key(n) { return String(n || '').toUpperCase().replace(/[^A-Z]/g, ''); }
    function put(name, kind, x) { if (!name) return; var k = key(name), p = byName[k]; if (!p) { p = byName[k] = { name: name, kinds: [], phone: '', role: '', vessel: '', login: null, past: [], ids: [] }; P.push(p); } if (p.kinds.indexOf(kind) < 0) p.kinds.push(kind); if (x.phone && !p.phone) p.phone = x.phone; if (x.role && !p.role) p.role = x.role; if (x.vessel && !p.vessel) p.vessel = x.vessel; if (x.login) p.login = x.login; if (x.past) p.past = p.past.concat(x.past); return p; }
    L('accounts').concat(L('users')).forEach(function (a) { put(a.name, 'Login', { phone: a.phone || a.mobile, role: a.desig || a.role, login: a }); });
    try { (typeof ADMINS !== 'undefined' ? ADMINS : []).concat(L('dynamicAdmins')).forEach(function (a) { put(a.name, 'Login', { role: 'Admin', phone: a.phone || '', login: { username: a.username || a.id, role: 'admin' } }); }); } catch (e) {}
    L('officeStaff').forEach(function (s) { put(s.name, 'Office', { phone: s.phone || s.mobile, role: s.desig || s.role }); });
    L('prevOfficeStaff').forEach(function (s) { put(s.name, 'Ex-office', { phone: s.phone || s.mobile, role: s.desig || s.role }); });
    L('crew').forEach(function (c) { put(c.name, 'Crew', { phone: c.mob || c.phone, role: c.role, vessel: c.vessel }); });
    L('exCrew').forEach(function (c) { put(c.name, 'Ex-crew', { phone: c.mob || c.phone, role: c.role, past: [{ v: c.vessel || c.lastVessel || '', from: c.joinDate || c.join || '', to: c.signOff || c.leftOn || c.exitDate || c.date || '' }] }); });
    L('crewMovements').forEach(function (m) { var p = byName[key(m.crewName || m.name)]; if (p) p.past.push({ v: m.vessel || m.toVessel || m.fromVessel || '', from: m.date || '', to: '', what: m.type || m.action || '' }); });
    var tm = L('tempMasters');
    P.forEach(function (p) { if (p.login) { var u = p.login.username || p.login.id; p.temp = tm.filter(function (t) { return t.user === u && t.until > new Date().toISOString(); })[0] || null; } });
    return P.sort(function (a, b) { return a.name.localeCompare(b.name); });
  }
  window.twPeople = function () {
    if (!isA()) { toast('Admins only'); return; }
    var P = people(), f = { q: '', k: '' };
    var kinds = ['Login', 'Office', 'Crew', 'Ex-crew', 'Ex-office'];
    var b = '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px"><input class="fi" id="pp-q" placeholder="🔍 Name, phone, job, boat" style="flex:1;min-width:180px"><select class="fi" id="pp-k" style="width:auto"><option value="">Everyone (' + P.length + ')</option>' + kinds.map(function (k) { return '<option>' + k + '</option>'; }).join('') + '</select></div><div id="pp-list"></div>';
    box('tw-pp', '👥 People', 'Logins, office staff, crew and ex-crew in one list. The same name in two lists shows once.' + (isM() ? ' Tick 🧒 to give a login the simple screen.' : ''), b, 820);
    function draw() {
      var q = f.q.toUpperCase(), sm = (mc().simpleMode || {}).on || {};
      var R = P.filter(function (p) { return (!f.k || p.kinds.indexOf(f.k) >= 0) && (!q || (p.name + ' ' + p.phone + ' ' + p.role + ' ' + vn(p.vessel)).toUpperCase().indexOf(q) >= 0); });
      $i('pp-list').innerHTML = R.slice(0, 300).map(function (p) {
        var u = p.login ? (p.login.username || p.login.id) : '';
        var past = p.past.filter(function (x) { return x.v; }).map(function (x) { return vn(x.v) + (x.from || x.to ? ' (' + [x.from && fd(x.from), x.to && fd(x.to)].filter(Boolean).join(' – ') + ')' : ''); });
        return '<div class="data-card" style="padding:8px 11px;margin-bottom:6px;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><div><b>' + E(p.name) + '</b> <span style="font-size:11.5px;color:var(--t3)">' + p.kinds.map(function (k) { return { Login: '🔑', Office: '🏢', Crew: '⚓', 'Ex-crew': '📜', 'Ex-office': '📜' }[k] + ' ' + k; }).join(' · ') + '</span>'
          + '<div style="font-size:12.5px">' + [p.role && E(p.role), p.vessel && '🚢 ' + E(vn(p.vessel)), p.phone && '📞 ' + E(p.phone), p.temp && '👑 temporary master till ' + fd(p.temp.until)].filter(Boolean).join(' · ') + '</div>'
          + (past.length ? '<div style="font-size:12px;color:var(--t3)">Served on: ' + past.slice(0, 8).map(E).join(', ') + '</div>' : '') + '</div>'
          + (isM() && u && p.login.role !== 'master' && p.login.role !== 'admin' ? '<label style="font-size:12.5px;white-space:nowrap"><input type="checkbox" data-sm="' + E(u) + '"' + (sm[u] ? ' checked' : '') + '> 🧒 Simple screen</label>' : '') + '</div>';
      }).join('') + (R.length > 300 ? '<div style="color:var(--t3)">Showing 300 of ' + R.length + ' — search to narrow.</div>' : '') || '<div style="color:var(--t3)">Nobody matches.</div>';
      $i('pp-list').querySelectorAll('[data-sm]').forEach(function (c) { c.onchange = function () { var S = mc().simpleMode = mc().simpleMode || {}; S.on = S.on || {}; if (c.checked) S.on[c.getAttribute('data-sm')] = 1; else delete S.on[c.getAttribute('data-sm')]; save(['masterConfig'], '🧒 Simple screen ' + (c.checked ? 'on' : 'off') + ' for ' + c.getAttribute('data-sm')); }; });
    }
    $i('pp-q').oninput = function () { f.q = this.value; draw(); }; $i('pp-k').onchange = function () { f.k = this.value; draw(); };
    draw();
  };

  /* ═════════ 🩺 Data health ═════════ */
  window.twDataHealthItems = function () {
    var T = td(), out = { fuel: [], fuelNotes: [], pc: [], ndc: [], certs: [] }, used = {};
    var A = []; try { A = window.__twAlLast || (typeof twAlertItems === 'function' ? twAlertItems() : []); } catch (e) {}
    A.forEach(function (i) { if (i.ack || i.done) return; var s = (i.kind || '') + ' ' + (i.what || ''); if (/HSD|fuel log|daily log/i.test(s)) { if (/missing|not received|no fuel log|not sent|no log/i.test(s)) out.fuel.push(i); else out.fuelNotes.push(i); }   /* 9.99.53: only real missing logs count as missing; the rest are notes about a log */ else if (/certif|licen|survey|class/i.test(i.kind || '') && i.days <= 30) out.certs.push(i); });
    var d10 = function (x) { return String(x || '').slice(0, 10); };
    L('portCalls').forEach(function (c) { if (c.ndcOut) used[c.ndcOut] = 1; if (c.ndcIn) used[c.ndcIn] = 1; var a = d10(c.arrival || c.arrDate || c.date); if (a && a <= T && !d10(c.departure || c.depDate)) out.pc.push({ c: c, a: a, n: Math.round((new Date(T) - new Date(a)) / 864e5) }); });
    out.pc.sort(function (a, b) { return b.n - a.n; });
    L('ndcRecords').forEach(function (r) { var d = d10(r.sailDate || r.issueDate || r.date); if (d && !used[r.id] && d <= T && d >= addD(T, -30)) out.ndc.push(r); });
    return out;
  };
  window.twDataHealth = function () {
    var H = twDataHealthItems();
    function sec(t, list, row, page, ok) { return '<div class="tal-sec" style="margin-top:10px">' + t + ' (' + list.length + ')' + (list.length && page ? ' <button class="btn btn-ghost btn-sm" onclick="document.getElementById(\'tw-dh\').remove();go(\'' + page + '\')">Open</button>' : '') + '</div>' + (list.length ? list.slice(0, 40).map(function (x) { return '<div style="font-size:13px;padding:2px 0">' + row(x) + '</div>'; }).join('') : '<div style="font-size:13px;color:var(--ok)">✅ ' + ok + '</div>'); }
    var b = sec('⛽ Fuel logs missing', H.fuel, function (i) { return '<b>' + E(i.who || '') + '</b> — ' + E(i.what || ''); }, 'fuel', 'All boats sent their logs.')
      + (H.fuelNotes.length ? sec('📝 Fuel log notes to check', H.fuelNotes, function (i) { return '<b>' + E(i.who || '') + '</b> — ' + E(i.what || ''); }, 'fuel', '') : '')
      + sec('⚓ Port calls still open', H.pc, function (x) { return '<b>' + E(vn(x.c.vessel)) + '</b> at ' + E(x.c.port || '?') + ' since ' + fd(x.a) + ' (' + x.n + ' d)'; }, 'vtms', 'No port call left open.')
      + sec('📄 NDCs not joined to a port call (30 days)', H.ndc, function (r) { return '<b>' + E(vn(r.vessel)) + '</b> ' + E(r.ndcNo || '') + ' ' + E((r.fromPort || '?') + ' → ' + (r.toPort || '?')) + ' · ' + fd(r.sailDate || r.issueDate || r.date); }, '', 'Every NDC belongs to a port call.')
      + sec('📜 Certificates expired or due in 30 days', H.certs, function (i) { return '<b>' + E(i.who || '') + '</b> — ' + E(i.what || '') + ' · ' + (i.days < 0 ? Math.abs(i.days) + ' d overdue' : 'in ' + i.days + ' d'); }, 'certificates', 'Nothing due in 30 days.')
      + '<div style="font-size:12px;color:var(--t3);margin-top:10px">The same list goes in the 8 am daily email (after UPDATE_DAILY_EMAIL is run once). No bills or invoices are checked here.</div>';
    box('tw-dh', '🩺 Data health', 'Things missing or left open in the data.', b, 680);
  };

  /* ═════════ 🧒 Simple mode ═════════ */
  var SIMPLE_DEF = ['dashboard', 'fuel', 'tasklist', 'vehicles', 'leave', 'mat-request'];
  function simpleOn() { if (!window.CU || CU.role === 'master' || CU.role === 'admin') return false; var S = (window.DB && DB.masterConfig && DB.masterConfig.simpleMode) || {}; return !!(S.on && (S.on[CU.username] || S.on[CU.id])); }
  function simplePages() { var S = (DB.masterConfig && DB.masterConfig.simpleMode) || {}, u = window.CU ? (CU.username || CU.id) : ''; var by = S.pagesBy && u && S.pagesBy[u]; if (by && by.length) return by; return (S.pages && S.pages.length ? S.pages : SIMPLE_DEF); }   /* 9.99.46: a person can have their own list */
  /* 9.99.46: each person's own pages, picked from what they really opened (📊 speed numbers, last 14 days) */
  window.twSimpleFromUse = function (u) {
    if (!isM() || typeof FB_DB === 'undefined' || !FB_DB) return;
    var key = String(u).toUpperCase().replace(/[.#$\/\[\]]/g, '_');
    FB_DB.ref('tugwatch_meta/speed/' + key).once('value').then(function (sn) {
      var all = sn.val() || {}, cnt = {};
      Object.keys(all).forEach(function (d) { Object.keys(all[d] || {}).forEach(function (day) { var p = (all[d][day] || {}).p || {}; Object.keys(p).forEach(function (k) { cnt[k] = (cnt[k] || 0) + (p[k][0] || 0); }); }); });
      var L2 = Object.keys(cnt).filter(function (k) { return cnt[k] >= 2 && document.querySelector('.nav-item[data-page="' + k + '"]'); }).sort(function (a, b) { return cnt[b] - cnt[a]; }).slice(0, 12);
      if (!L2.length) { uiAlert('No use recorded yet for ' + u + '. Numbers arrive once they use TugWatch 9.99.46 for a day or two.'); return; }
      if (L2.indexOf('dashboard') < 0) L2.unshift('dashboard');
      var S = mc().simpleMode = mc().simpleMode || {}; S.pagesBy = S.pagesBy || {}; S.pagesBy[u] = L2;
      save(['masterConfig'], '🧒 Simple screen for ' + u + ': ' + L2.join(', ')); toast('✓ ' + u + ' now sees ' + L2.length + ' pages they use', 'var(--ok)'); var x = $i('tw-sp'); if (x) { x.remove(); twSimpleSetup(); }
    }).catch(function (e) { uiAlert('Could not read: ' + (e && e.message || e)); });
  };
  window.twSimpleShared = function (u) { var S = mc().simpleMode = mc().simpleMode || {}; if (S.pagesBy) delete S.pagesBy[u]; save(['masterConfig'], '🧒 Simple screen for ' + u + ': shared list'); var x = $i('tw-sp'); if (x) { x.remove(); twSimpleSetup(); } };
  function applySimple() {
    var on = simpleOn(), b = document.body; if (!b) return;
    if (b.classList.contains('tw-simple') !== on) b.classList.toggle('tw-simple', on);
    if (!on) return;
    var P = simplePages();
    document.querySelectorAll('.nav-item[data-page]').forEach(function (n) { var ok = P.indexOf(n.getAttribute('data-page')) >= 0; if (n.classList.contains('tw-sok') !== ok) n.classList.toggle('tw-sok', ok); });
    var cur = document.querySelector('.page.on'); if (cur && P.indexOf(cur.id.replace(/^p-/, '')) < 0 && typeof showPage === 'function' && !applySimple.busy) { applySimple.busy = 1; setTimeout(function () { applySimple.busy = 0; try { showPage(P[0]); } catch (e) {} }, 0); }
  }
  try { TWUI.ensure('tw-simple-mode', applySimple); } catch (e) {}
  window.twSimpleSetup = function () {
    if (!isM()) { toast('Master only'); return; }
    var S = mc().simpleMode = mc().simpleMode || {}, P = simplePages();
    var all = [].slice.call(document.querySelectorAll('.nav-item[data-page]')).map(function (n) { return { p: n.getAttribute('data-page'), t: (n.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40) }; }).filter(function (x, i, A) { return x.p && x.t && A.map(function (y) { return y.p; }).indexOf(x.p) === i; });
    var n = Object.keys(S.on || {}).length;
    var b = '<div style="font-size:13px;margin-bottom:8px">' + n + ' login(s) use the simple screen. Choose them in 👥 People.</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:4px">' + all.map(function (x) { return '<label style="font-size:13px"><input type="checkbox" data-sp="' + E(x.p) + '"' + (P.indexOf(x.p) >= 0 ? ' checked' : '') + '> ' + E(x.t) + '</label>'; }).join('') + '</div><button class="btn btn-primary" style="margin-top:10px" id="sp-save">Save pages</button> <button class="btn btn-ghost" onclick="twPeople()">👥 Choose people</button>'
      + (n ? '<div style="margin-top:14px;font-weight:700">Per person</div><div style="font-size:12px;color:var(--t3);margin-bottom:6px">Give someone only the pages they really use (from the last 14 days), or the shared list above.</div>' + Object.keys(S.on || {}).map(function (u) { var own = S.pagesBy && S.pagesBy[u]; return '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:6px 0;border-top:1px solid var(--b1)"><b style="min-width:110px">' + E(u) + '</b><span style="font-size:12px;color:var(--t3);flex:1">' + (own ? own.length + ' own pages: ' + E(own.join(', ')) : 'shared list') + '</span><button class="btn btn-outline btn-sm" onclick="twSimpleFromUse(\'' + E(u) + '\')">✨ From what they use</button>' + (own ? '<button class="btn btn-ghost btn-sm" onclick="twSimpleShared(\'' + E(u) + '\')">Shared list</button>' : '') + '</div>'; }).join('') : '');
    box('tw-sp', '🧒 Simple screen', 'Pages shown to logins with the simple screen. Buttons and text are bigger for them.', b, 720);
    $i('sp-save').onclick = function () { var L2 = [].slice.call(document.querySelectorAll('#tw-sp [data-sp]:checked')).map(function (c) { return c.getAttribute('data-sp'); }); if (!L2.length) { uiAlert('Tick at least one page.'); return; } S.pages = L2; save(['masterConfig'], '🧒 Simple screen pages: ' + L2.join(', ')); toast('Saved ✓', 'var(--ok)'); $i('tw-sp').remove(); };
  };

  /* ═════════ Master controls buttons ═════════ */
  (function () { var t = setInterval(function () { if (typeof window.twRenderMasterControls !== 'function') return; clearInterval(t); var o = window.twRenderMasterControls; if (o.__p3) return;
    var w = function () { var r = o.apply(this, arguments); try { var l = document.querySelector('#p-master-controls .tw-mc-links'); if (l && !l.querySelector('.tw-p3')) l.insertAdjacentHTML('afterbegin', '<button class="tw-mc-l tw-p3" onclick="twPeople()"><span>👥</span>People</button><button class="tw-mc-l tw-p3" onclick="twDataHealth()"><span>🩺</span>Data health</button><button class="tw-mc-l tw-p3" onclick="twSimpleSetup()"><span>🧒</span>Simple screen</button>'); } catch (e) {} return r; };
    w.__p3 = 1; Object.keys(o).forEach(function (k) { w[k] = o[k]; }); window.twRenderMasterControls = w; try { PAGE_HOOKS['master-controls'] = 'twRenderMasterControls'; } catch (e) {} }, 700); })();

  var st = document.createElement('style');
  st.textContent = '.tw-tk-chip{display:inline-block;font-size:11px;font-weight:700;padding:2px 7px;border-radius:10px;background:#e0f2fe;color:#075985;margin-right:4px;white-space:nowrap}.tw-tk-chip.late{background:#fee2e2;color:#991b1b}'
    + 'body.tw-simple .nav-item[data-page]:not(.tw-sok){display:none!important}body.tw-simple #sidebar .nav-item.tw-sok.tw-ngc{display:flex!important}body.tw-simple .tw-ng{display:none!important}body.tw-simple .btn{min-height:42px;font-size:15px}body.tw-simple .fi{min-height:44px;font-size:16px}body.tw-simple .page{font-size:15px}';
  document.head.appendChild(st);
})();
