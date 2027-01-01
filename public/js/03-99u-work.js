/* ═══════════════════════════════════════════════════════════════════════
   9.92.0 — Work tools
   R2  Health check page (Master) + 🐞 Report a problem (everyone)
   R4  WhatsApp alerts to the right person (crew → crew manager, fuel → fuel
       person, certificates → office …), one tap per alert or per person
   R9  Assign an alert to a person with a due date → Task List; shows on
       their home screen; the Master sees who is late
   R12 Monthly owner's letter: profit per tug, downtime, fuel, renewals —
       1 page, print / save as PDF; offered on the home screen 1st–7th
   ← → keys (and ‹ › buttons) move between files in the file viewer
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function fd(d) { try { return d ? fmtDate(String(d).slice(0, 10)) : '—'; } catch (e) { return d || '—'; } }
  function L(k) { return (window.DB && DB[k] || []).filter(Boolean); }
  function arr(k) { if (!Array.isArray(DB[k])) DB[k] = (DB[k] && typeof DB[k] === 'object' ? Object.keys(DB[k]).map(function (q) { return DB[k][q]; }).filter(Boolean) : []); /* 9.99.76: convert, never wipe */ return DB[k]; }
  function U() { return typeof uid === 'function' ? uid() : '_' + Math.random().toString(36).slice(2, 9); }
  function boss() { return !!(window.CU && /master|admin/i.test(CU.role || '')); }
  function me() { return (window.CU && CU.name) || ''; }
  function up(s) { return String(s || '').toUpperCase().replace(/\s+/g, ' ').trim(); }
  function cfg() { DB.masterConfig = DB.masterConfig || {}; return DB.masterConfig; }
  function save(cols, what) { try { saveDB(); } catch (e) {} try { TWSync.syncNow(cols || []); } catch (e) {} if (what) try { audit(what, 'var(--accent)'); } catch (e) {} }
  function inr(n) { var neg = n < 0; n = Math.abs(Math.round(n || 0)); return (neg ? '−' : '') + '₹ ' + n.toLocaleString('en-IN'); }
  function modal(id, title, body, foot, w) {
    var o = $i(id); if (o) o.remove();
    var m = document.createElement('div'); m.id = id; m.className = 'overlay on'; m.style.zIndex = 10080;
    m.innerHTML = '<div class="modal" style="max-width:' + (w || 560) + 'px;max-height:92vh;display:flex;flex-direction:column"><div class="modal-title">' + title + '</div><div style="overflow:auto;flex:1;min-height:0">' + body + '</div><div class="modal-footer">' + (foot || '') + '<button class="btn btn-ghost" onclick="document.getElementById(\'' + id + '\').remove()">Close</button></div></div>';
    document.body.appendChild(m); return m;
  }
  function wa(mobile, text) {
    var n = String(mobile || '').replace(/\D/g, ''); if (n.length === 10) n = '91' + n;
    window.open('https://wa.me/' + (n || '') + '?text=' + encodeURIComponent(text), '_blank');
  }

  /* people the office can pick: staff logins + office staff (mobile from either) */
  function people() {
    var out = {}, add = function (name, mob, role) { var k = up(name); if (!k) return; out[k] = out[k] || { name: k, mob: '', role: role || '' }; if (mob && !out[k].mob) out[k].mob = String(mob); };
    L('users').forEach(function (u) { add(u.name, u.mobile || u.mob || u.phone, u.desig || u.role); });
    L('officeStaff').forEach(function (s) { add(s.name, s.mob || s.mobile || s.phone, s.role); });
    if (window.CU && CU.name) add(CU.name, CU.mobile || CU.mob, CU.desig || CU.role);
    return Object.keys(out).sort().map(function (k) { return out[k]; });
  }

  /* ═════════════ R2 · error collector ═════════════ */
  var ERR = window.__twErrs = window.__twErrs || [];
  function keep(msg, src, stack) { ERR.push({ at: new Date().toISOString(), msg: String(msg || '').slice(0, 300), src: String(src || '').slice(0, 120), stack: String(stack || '').split('\n').slice(1, 6).map(function (l) { return l.trim().replace(/https?:\/\/[^/]+\/js\//, ''); }).join(' | ').slice(0, 600), page: (document.querySelector('.page.on') || {}).id || '' }); if (ERR.length > 40) ERR.shift(); }
  window.addEventListener('error', function (e) { if (e.target && e.target !== window && e.target.tagName) { if (e.target.tagName === 'IMG') keep('Picture could not load', String(e.target.getAttribute('src') || '').slice(0, 60)); return; } keep(e.message, (e.filename || '').split('/').pop() + ':' + (e.lineno || '') + ':' + (e.colno || ''), e.error && e.error.stack); }, true);
  window.addEventListener('unhandledrejection', function (e) { keep('Promise: ' + ((e.reason && (e.reason.message || e.reason)) || ''), ''); });

  /* ═════════════ R2 · report a problem ═════════════ */
  function techInfo() {
    var s = {}; try { s = TWSync.status(); } catch (e) {}
    return ['Version: ' + (window.TW_APP_VERSION || '?'), 'User: ' + me() + ' (' + ((window.CU && CU.role) || '') + ')', 'Page: ' + ((document.querySelector('.page.on') || {}).id || '').replace('p-', ''), 'Device: ' + navigator.userAgent.replace(/\s+/g, ' ').slice(0, 160), 'Screen: ' + innerWidth + '×' + innerHeight, 'Online: ' + navigator.onLine + ' · cloud ' + (s.connected ? 'connected' : 'not connected') + (s.pending ? ' · ' + s.pending + ' waiting to save' : ''), 'Time: ' + new Date().toString().slice(0, 24)].concat(ERR.slice(-8).map(function (x) { return 'Error ' + x.at.slice(11, 19) + ' [' + x.page.replace('p-', '') + '] ' + x.msg + (x.src ? ' @' + x.src : ''); }));
  }
  window.twReportProblem = function () {
    var m = modal('tw-rp', '🐞 Report a problem', '<div class="fg"><label class="fl">What went wrong? <span class="req">*</span></label><textarea class="fi" id="tw-rp-w" data-nocaps rows="3" placeholder="e.g. I pressed Save on the fuel log and nothing happened"></textarea></div>'
      + '<div class="fg"><label class="fl">What did you expect?</label><input class="fi" id="tw-rp-x" data-nocaps placeholder="e.g. the entry should be saved"></div>'
      + '<div class="fg"><label class="fl">Screenshot or photo (optional)</label><input class="fi" type="file" id="tw-rp-f" accept="image/*,.pdf"></div>'
      + '<details style="font-size:11.5px;color:var(--t3)"><summary>Technical details sent with it (page, version, device, recent errors)</summary><pre style="white-space:pre-wrap;font-size:11px">' + E(techInfo().join('\n')) + '</pre></details>',
      '<button class="btn btn-primary" id="tw-rp-go">Send report</button>');
    $i('tw-rp-go').onclick = function () {
      var w = $i('tw-rp-w').value.trim(); if (!w) return uiAlert('Write what went wrong.');
      var rec = { id: U(), at: new Date().toISOString(), by: me(), what: w, expect: $i('tw-rp-x').value.trim(), tech: techInfo(), status: 'Open', files: [] };
      var done = function (upd) {
        rec.files = (upd || []).map(function (u) { return { name: u.name, url: u.url }; });
        arr('problemReports').push(rec); save(['problemReports'], '🐞 Problem reported by ' + me() + ': ' + w.slice(0, 80));
        m.remove(); toast('🐞 Report sent to the Master ✓', 'var(--ok)');
        var r = route('problems'); if (r && r.mob && !boss()) setTimeout(function () { if (confirm('Also send it on WhatsApp to ' + r.name + '?')) wa(r.mob, '🐞 *TugWatch problem* from ' + me() + '\n' + w + (rec.expect ? '\nExpected: ' + rec.expect : '') + '\nPage: ' + rec.tech[2].replace('Page: ', '')); }, 200);
      };
      var f = $i('tw-rp-f').files[0];
      if (f && typeof twUploadMany === 'function') twUploadMany([{ file: f, key: 'shot', label: f.name }], 'problem-reports', done); else done([]);
    };
  };

  /* ═════════════ R2 · Health check page ═════════════ */
  var HP = 'health';
  (function () {
    var t = setInterval(function () {
      var dash = $i('p-dashboard'), anchor = document.querySelector('#sidebar .nav-item[data-page="backup"]') || document.querySelector('#sidebar .nav-item[data-page="activity"]'); if (!dash || !anchor) return;
      if (!$i('p-' + HP)) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-' + HP; dash.parentNode.appendChild(d); }
      if (!document.querySelector('.nav-item[data-page="' + HP + '"]')) { var n = document.createElement('div'); n.className = 'nav-item admin-only'; n.setAttribute('data-page', HP); n.textContent = 'Health check'; anchor.parentNode.insertBefore(n, anchor.nextSibling); }
      try { PAGE_HOOKS[HP] = 'twRenderHealth'; PAGE_TITLES[HP] = 'Health check'; } catch (e) {}
      try { if (typeof SYSTEM_SEARCH_PAGES !== 'undefined') SYSTEM_SEARCH_PAGES.push({ name: 'Health check', keywords: 'health check problems errors sync backup version broken duplicates report', icon: '🩺', page: HP, sub: 'Health check' }); } catch (e) {}
      clearInterval(t);
    }, 800);
  })();
  var latestVer = null;
  function fetchVer() { try { fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { latestVer = j && (j.version || j.v) || null; if (document.querySelector('#p-health.on')) twRenderHealth(); }).catch(function () {}); } catch (e) {} }
  function checks() {
    var C = [], add = function (ok, title, detail, fix) { C.push({ ok: ok, title: title, detail: detail, fix: fix || '' }); };
    var s = {}; try { s = TWSync.status(); } catch (e) {}
    add(navigator.onLine && s.connected !== false ? 'ok' : 'bad', 'Internet & cloud', navigator.onLine ? (s.connected ? 'Connected' : 'Online, cloud not connected yet') + (s.pending ? ' · ' + s.pending + ' change(s) waiting to save' : '') + (s.lastSyncAt ? ' · last saved ' + new Date(s.lastSyncAt).toLocaleTimeString() : '') : 'This device is offline — changes are kept and saved when back online');
    if (s.lastError) add('warn', 'Last cloud error', String(s.lastError.message || s.lastError).slice(0, 160));
    var v = window.TW_APP_VERSION || '?';
    add(!latestVer || latestVer === v ? 'ok' : 'warn', 'App version', 'This device runs ' + v + (latestVer && latestVer !== v ? ' — newer ' + latestVer + ' is on the server: close and reopen the app' : latestVer ? ' (latest)' : ''), latestVer && latestVer !== v ? "location.reload()" : '');
    try { var b = twBackupState(); add(b.col === 'green' ? 'ok' : b.col === 'amber' ? 'warn' : 'bad', 'Backup', b.age == null ? 'No backup found' : 'Last backup ' + (b.age < 1 ? 'today' : Math.round(b.age) + ' day(s) ago') + (b.mail ? ' · e-mailed' : ''), typeof openDisasterRecoveryModal === 'function' ? 'openDisasterRecoveryModal()' : ''); } catch (e) {}
    var n = ERR.filter(function (x) { return !/Picture could not load/.test(x.msg); }).length, pics = ERR.length - n;
    add(n ? 'warn' : 'ok', 'Errors on this device (this session)', n ? n + ' error(s) — see the list below' : 'None');
    add(pics ? 'warn' : 'ok', 'Pictures that did not load', pics ? pics + ' picture(s) — usually a file deleted from storage; open the record and upload again' : 'None');
    try { var g = typeof twCertDupeGroups === 'function' ? twCertDupeGroups().length : 0; add(g ? 'warn' : 'ok', 'Duplicate certificates', g ? g + ' group(s)' : 'None', g ? 'twCertDupes()' : ''); } catch (e) {}
    var vids = {}; L('vessels').forEach(function (x) { vids[x.id] = 1; });
    var orphan = {}; ['certs', 'crew', 'hsdChecks', 'workOrders', 'engBreakdowns', 'materials', 'portCalls', 'ndcRecords', 'invoices', 'offHire'].forEach(function (k) { var c = L(k).filter(function (r) { return r.vessel && typeof r.vessel === 'string' && r.vessel.charAt(0) === '_' && !vids[r.vessel]; }).length; if (c) orphan[k] = c; });
    var on = Object.keys(orphan); add(on.length ? 'warn' : 'ok', 'Records of deleted tugs', on.length ? on.map(function (k) { return orphan[k] + ' in ' + k; }).join(', ') + ' — they still show in reports' : 'None');
    var fixed = ['registry', 'survey', 'fire', 'insurance', 'pi'];
    var nofile = L('certs').filter(function (c) { return !c.fileData; }).length, noexp = L('certs').filter(function (c) { var f = typeof twCertFolderOf === 'function' ? twCertFolderOf(c.name, c) : ''; return ['survey', 'fire', 'insurance', 'pi'].indexOf(f) >= 0 && !c.expiry; }).length;
    add(nofile || noexp ? 'warn' : 'ok', 'Certificates', (nofile ? nofile + ' without a file' : 'All have a file') + ' · ' + (noexp ? noexp + ' survey / fire / insurance without an expiry date' : 'expiry dates filled'), noexp || nofile ? "go('certificates')" : '');
    var late = window.TWHOME ? TWHOME.lateTasks().length : 0; add(late ? 'warn' : 'ok', 'Tasks past due date', late ? late + ' task(s) late' : 'None', late ? "go('tasklist')" : '');
    var open = L('problemReports').filter(function (r) { return r.status !== 'Fixed'; }).length; add(open ? 'warn' : 'ok', 'Problem reports', open ? open + ' open — see below' : 'None open');
    try { var used = 0; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); used += (localStorage.getItem(k) || '').length; } add(used > 4e6 ? 'warn' : 'ok', 'Space on this device', (used / 1048576).toFixed(1) + ' MB used by quick-start copies' + (used > 4e6 ? ' — getting full' : '')); } catch (e) {}
    return C;
  }
  window.twRenderHealth = function () {
    var p = $i('p-' + HP); if (!p) return;
    if (!boss()) { p.innerHTML = '<div class="empty" style="padding:40px">Only the Master and admins see the health check. Use 🐞 Report a problem if something is wrong.</div>'; return; }
    if (latestVer === null) { latestVer = ''; fetchVer(); }
    var C = checks(), bad = C.filter(function (c) { return c.ok === 'bad'; }).length, warn = C.filter(function (c) { return c.ok === 'warn'; }).length;
    var R = L('problemReports').slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    p.innerHTML = '<div class="page-hdr" style="flex-wrap:wrap;gap:8px"><div><div class="page-hdr-title">🩺 Health check</div><div style="font-size:12px;color:var(--t3)">Everything that can go wrong, checked in one place. Green = fine.</div></div><div style="display:flex;gap:6px"><button class="btn btn-outline btn-sm" onclick="twRenderHealth()">↻ Check again</button><button class="btn btn-outline btn-sm" onclick="twReportProblem()">🐞 Report a problem</button></div></div>'
      + '<div class="tw-hc-sum ' + (bad ? 'bad' : warn ? 'warn' : 'ok') + '">' + (bad ? '🔴 ' + bad + ' thing(s) need attention' : warn ? '🟠 ' + warn + ' thing(s) to look at' : '🟢 All good') + '</div>'
      + '<div class="tw-hc">' + C.map(function (c) { return '<div class="tw-hc-r ' + c.ok + '"><span>' + (c.ok === 'ok' ? '✅' : c.ok === 'warn' ? '⚠️' : '⛔') + '</span><div><b>' + E(c.title) + '</b><small>' + E(c.detail) + '</small></div>' + (c.fix ? '<button class="btn btn-outline btn-sm" onclick="' + E(c.fix) + '">Fix / open</button>' : '') + '</div>'; }).join('') + '</div>'
      + (ERR.length ? '<div class="tal-sec">Errors on this device</div><div class="tw-hc-err">' + ERR.slice().reverse().map(function (x) { return '<div><code>' + E(x.at.slice(11, 19)) + '</code> ' + E(x.page.replace('p-', '')) + ' — ' + E(x.msg) + (x.src ? ' <small>' + E(x.src) + '</small>' : '') + '</div>'; }).join('') + '</div>' : '')
      + '<div class="tal-sec">Problem reports (' + R.length + ')</div>'
      + (R.length ? R.map(function (r) { return '<div class="tw-hc-rep ' + (r.status === 'Fixed' ? 'fixed' : '') + '"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>' + E(r.what) + '</b><span style="font-size:11.5px;color:var(--t3)">' + E(r.by) + ' · ' + E(String(r.at).slice(0, 16).replace('T', ' ')) + '</span></div>' + (r.expect ? '<div style="font-size:12px">Expected: ' + E(r.expect) + '</div>' : '') + (r.files || []).map(function (f) { return '<a href="#" onclick="event.preventDefault();twViewFile(\'' + E(f.url) + '\',\'' + E(f.name).replace(/'/g, '') + '\')">📎 ' + E(f.name) + '</a> '; }).join('') + '<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap"><button class="btn btn-outline btn-sm" onclick="twRpCopy(\'' + r.id + '\')">📋 Copy for Claude</button>' + (r.status === 'Fixed' ? '<span style="color:#16a34a;font-weight:700;font-size:12px">✓ Fixed ' + E(r.fixedOn || '') + '</span>' : '<button class="btn btn-primary btn-sm" onclick="twRpFixed(\'' + r.id + '\')">✓ Mark fixed</button>') + '</div></div>'; }).join('') : '<div class="empty">No reports. Everyone can send one from 🐞 at the bottom of the menu.</div>');
  };
  window.twRpCopy = function (id) { var r = L('problemReports').filter(function (x) { return x.id === id; })[0]; if (!r) return; var t = 'TugWatch problem report\nBy: ' + r.by + ' at ' + r.at + '\nWhat went wrong: ' + r.what + (r.expect ? '\nExpected: ' + r.expect : '') + '\n' + (r.tech || []).join('\n'); try { navigator.clipboard.writeText(t); toast('📋 Copied — paste it to Claude', 'var(--ok)'); } catch (e) { uiAlert(t); } };
  window.twRpFixed = function (id) { var r = L('problemReports').filter(function (x) { return x.id === id; })[0]; if (!r) return; r.status = 'Fixed'; r.fixedOn = td(); r.fixedBy = me(); save(['problemReports'], 'Problem report marked fixed: ' + r.what.slice(0, 60)); twRenderHealth(); };
  /* 🐞 in the menu footer */
  setInterval(function () {
    if (!window.CU || $i('tw-rp-btn')) return;
    var sb = $i('sidebar'); if (!sb) return;
    var b = document.createElement('button'); b.id = 'tw-rp-btn'; b.className = 'tw-rp-btn'; b.innerHTML = '🐞 Report a problem'; b.onclick = function () { twReportProblem(); };
    var foot = sb.querySelector('.sidebar-footer, .sb-footer, .user-card, .sidebar-user'); if (foot) foot.parentNode.insertBefore(b, foot); else sb.appendChild(b);
  }, 1500);

  /* ═════════════ R4 · WhatsApp to the right person ═════════════ */
  var CATS = [['crew', '👷 Crew documents'], ['fuel', '⛽ Fuel log & bunkers'], ['docs', '📜 Certificates, insurance, survey'], ['port', '⚓ NDC, port clearance, voyage permission'], ['maint', '🔧 Repairs, maintenance, deficiencies'], ['vehicle', '🚗 Vehicles & drivers'], ['other', '📌 Everything else'], ['problems', '🐞 Problem reports']];
  function catOf(it) {
    var k = String(it.kind || '') + ' ' + String(it.what || '');
    if (/^Crew|COC|Medical|Passport/i.test(it.kind || '')) return 'crew';
    if (/Fuel|HSD|Bunker|Lube|Diesel/i.test(k)) return 'fuel';
    if (/Certificate|Endorsement|Insurance|Survey|Missing document/i.test(it.kind || '')) return 'docs';
    if (/NDC|Port clearance|Voyage|Mobilisation/i.test(it.kind || '')) return 'port';
    if (/Deficiency|PMS|Maintenance|Work order|Breakdown|Off hire/i.test(k)) return 'maint';
    if (/Vehicle|licence/i.test(k)) return 'vehicle';
    return 'other';
  }
  function routes() { var c = cfg(); c.waRoute = c.waRoute || {}; return c.waRoute; }
  function route(cat) { var r = routes()[cat] || routes().other; return r && (r.mob || r.name) ? r : null; }
  function alertText(it) { return '🔔 *' + it.what + '*\n🚢 ' + (it.who || '—') + (it.date ? '\n📅 ' + fd(it.date) + (it.days != null ? (it.days < 0 ? ' (' + Math.abs(it.days) + ' days overdue)' : it.days === 0 ? ' (today)' : ' (in ' + it.days + ' days)') : '') : '') + (it.note ? '\nℹ️ ' + it.note : '') + '\n— TugWatch'; }
  window.twWaRoutes = function () {
    if (!boss()) return uiAlert('Only the Master sets who gets which alert.');
    var P = people(), R = routes();
    var m = modal('tw-war', '📲 Who gets which alert on WhatsApp', '<div style="font-size:12.5px;color:var(--t3);margin-bottom:10px">Each alert gets a 📲 button that opens WhatsApp to this person with the message written. Leave a line empty to use “Everything else”.</div>'
      + CATS.map(function (c) { var r = R[c[0]] || {}; return '<div class="tw-war-r"><b>' + c[1] + '</b><select class="fi" data-c="' + c[0] + '" data-f="name"><option value="">— nobody —</option>' + P.map(function (p) { return '<option' + (p.name === r.name ? ' selected' : '') + ' data-m="' + E(p.mob) + '">' + E(p.name) + (p.role ? ' (' + E(p.role) + ')' : '') + '</option>'; }).join('') + '</select><input class="fi" data-c="' + c[0] + '" data-f="mob" placeholder="WhatsApp no." value="' + E(r.mob || '') + '"></div>'; }).join(''),
      '<button class="btn btn-primary" id="tw-war-go">💾 Save</button>', 640);
    [].forEach.call(m.querySelectorAll('select[data-c]'), function (s) { s.onchange = function () { var o = s.options[s.selectedIndex], i = m.querySelector('input[data-c="' + s.getAttribute('data-c') + '"]'); if (o && o.getAttribute('data-m') && i && !i.value) i.value = o.getAttribute('data-m'); }; });
    $i('tw-war-go').onclick = function () {
      var out = {}; CATS.forEach(function (c) { var s = m.querySelector('select[data-c="' + c[0] + '"]'), i = m.querySelector('input[data-c="' + c[0] + '"]'); var name = s.value ? up(s.options[s.selectedIndex].textContent.replace(/\s*\(.*\)$/, '')) : ''; if (name || i.value.trim()) out[c[0]] = { name: name, mob: i.value.replace(/[^\d+]/g, '') }; });
      cfg().waRoute = out; save(['masterConfig'], 'WhatsApp alert routing updated'); m.remove(); toast('📲 Saved ✓', 'var(--ok)'); try { renderAlertsCentre(); } catch (e) {}
    };
  };
  window.twWaAlert = function (key) { var it = (window.__twAlLast || []).filter(function (x) { return x.key === key; })[0]; if (!it) return; var r = route(catOf(it)); if (!r) { if (boss()) twWaRoutes(); else uiAlert('The Master has not set who gets this kind of alert.'); return; } wa(r.mob, alertText(it)); try { audit('📲 Alert sent on WhatsApp to ' + (r.name || r.mob) + ': ' + it.what, 'var(--t3)'); } catch (e) {} };
  window.twWaByPerson = function () {
    var A = (typeof twAlertItems === 'function' ? twAlertItems() : []).filter(function (i) { return !i.ack && !i.done && (i.sev === 'overdue' || i.sev === 'urgent' || i.sev === 'soon' || i.app); });
    var by = {}; A.forEach(function (i) { var r = route(catOf(i)); var k = r ? (r.name || r.mob) : '(nobody set)'; (by[k] = by[k] || { r: r, list: [] }).list.push(i); });
    var keys = Object.keys(by);
    var m = modal('tw-wap', '📲 Send alerts to each person', keys.length ? keys.map(function (k, n) { var b = by[k]; return '<div class="tw-war-r"><b>' + E(k) + '</b><span style="font-size:12px;color:var(--t3)">' + b.list.length + ' alert(s): ' + E(b.list.slice(0, 3).map(function (i) { return i.what; }).join(' · ')) + (b.list.length > 3 ? ' …' : '') + '</span>' + (b.r && b.r.mob ? '<button class="btn btn-primary btn-sm" data-n="' + n + '">📲 Send ' + b.list.length + '</button>' : '<button class="btn btn-outline btn-sm" onclick="twWaRoutes()">Set person</button>') + '</div>'; }).join('') : '<div class="empty">Nothing to send ✓</div>', boss() ? '<button class="btn btn-outline" onclick="twWaRoutes()">⚙️ Who gets what</button>' : '', 620);
    [].forEach.call(m.querySelectorAll('button[data-n]'), function (b) { b.onclick = function () { var x = by[keys[+b.getAttribute('data-n')]]; wa(x.r.mob, '*TugWatch — ' + x.list.length + ' alert(s) for you*\n\n' + x.list.map(function (i, j) { return (j + 1) + '. ' + i.what + ' — ' + (i.who || '') + (i.date ? ' (' + fd(i.date) + ')' : ''); }).join('\n') + '\n\n— sent by ' + me()); b.textContent = '✓ Sent'; }; });
  };

  /* ═════════════ R9 · assign an alert ═════════════ */
  function taskOf(key) { return L('taskList').filter(function (t) { return t.alertKey === key && t.status !== 'Done'; })[0] || null; }
  window.twAlAssign = function (key) {
    var it = (window.__twAlLast || []).filter(function (x) { return x.key === key; })[0]; if (!it) return;
    var cur = taskOf(key), P = people(), r = route(catOf(it));
    var due = cur ? cur.due : it.date && it.days != null && it.days > 3 ? new Date(Date.parse(it.date + 'T00:00:00Z') - 3 * 864e5).toISOString().slice(0, 10) : new Date(Date.parse(td() + 'T00:00:00Z') + 2 * 864e5).toISOString().slice(0, 10);
    var m = modal('tw-asg', '👤 Give this alert to someone', '<div class="modal-sub">' + E(it.icon || '') + ' ' + E(it.what) + ' — ' + E(it.who || '') + '</div>'
      + '<div class="fg"><label class="fl">Person <span class="req">*</span></label><input class="fi" id="tw-asg-p" list="tw-asg-pl" autocomplete="off" placeholder="pick or type a name" value="' + E(cur ? up(cur.assignedTo) : r && r.name ? r.name : '') + '"><datalist id="tw-asg-pl">' + P.map(function (p) { return '<option value="' + E(p.name) + '">' + E(p.role || '') + '</option>'; }).join('') + '</datalist></div>'
      + '<div class="fg"><label class="fl">Finish by <span class="req">*</span></label><input class="fi" type="date" id="tw-asg-d" value="' + E(due) + '"></div>'
      + '<div class="fg"><label class="fl">Note</label><input class="fi" id="tw-asg-n" data-nocaps value="' + E(cur ? cur.desc || '' : '') + '" placeholder="e.g. book the surveyor, send papers to agent"></div>'
      + '<label style="display:flex;gap:6px;font-size:12.5px;align-items:center"><input type="checkbox" id="tw-asg-w" checked> Also tell them on WhatsApp</label>',
      (cur ? '<button class="btn btn-outline" id="tw-asg-x">Remove</button>' : '') + '<button class="btn btn-primary" id="tw-asg-go">👤 Assign</button>');
    if ($i('tw-asg-x')) $i('tw-asg-x').onclick = function () { cur.status = 'Done'; cur.doneAt = new Date().toISOString(); cur.doneNote = 'assignment removed by ' + me(); save(['taskList'], 'Alert assignment removed: ' + it.what); m.remove(); try { renderAlertsCentre(); } catch (e) {} };
    $i('tw-asg-go').onclick = function () {
      var p = up($i('tw-asg-p').value), d = $i('tw-asg-d').value; if (!p) return uiAlert('Pick the person.'); if (!d) return uiAlert('Pick the date.');
      var vid = (L('vessels').filter(function (v) { return v.name === it.who || String(it.who || '').indexOf(v.name) >= 0; })[0] || {}).id || '';
      var t = cur || { id: U(), alertKey: key, status: 'Open', updates: [], cat: 'Alert', createdAt: new Date().toISOString(), createdBy: me() };
      Object.assign(t, { title: it.what + (it.who ? ' — ' + it.who : ''), vessel: vid, assignedId: p, assignedTo: p, due: d, desc: $i('tw-asg-n').value.trim(), priority: it.sev === 'overdue' ? 'Critical' : it.sev === 'urgent' ? 'High' : 'Normal', alertOpen: it.open || '' });
      if (!cur) { try { t = meta(t); } catch (e) {} arr('taskList').push(t); }
      save(['taskList'], '👤 Alert given to ' + p + ' (by ' + fd(d) + '): ' + it.what);
      m.remove(); toast('👤 Given to ' + p + ' ✓', 'var(--ok)'); try { renderAlertsCentre(); } catch (e) {}
      if ($i('tw-asg-w') && $i('tw-asg-w').checked) { var pp = P.filter(function (x) { return x.name === p; })[0]; if (pp && pp.mob) wa(pp.mob, '👤 *Job for you* — please finish by ' + fd(d) + '\n\n' + alertText(it) + (t.desc ? '\n📝 ' + t.desc : '')); }
    };
  };
  window.twTaskDone = function (id) { var t = L('taskList').filter(function (x) { return x.id === id; })[0]; if (!t) return; t.status = 'Done'; t.doneAt = new Date().toISOString(); t.doneBy = me(); (t.updates = t.updates || []).push({ at: t.doneAt, by: me(), text: 'Done' }); save(['taskList'], '✓ Task done: ' + t.title); toast('✓ Done', 'var(--ok)'); try { twBuildHome(true); } catch (e) {} try { renderAlertsCentre(); } catch (e) {} };

  /* buttons on every alert row */
  if (typeof twAlRow === 'function') {
    var oRow = twAlRow;
    twAlRow = window.twAlRow = function (it) {
      var h = oRow.apply(this, arguments);
      try {
        if (it.done) return h;
        var k = E(it.key).replace(/'/g, ''), t = taskOf(it.key), r = route(catOf(it));
        var chip = t ? '<span class="tw-asg-chip' + (t.due && t.due < td() ? ' late' : '') + '" onclick="twAlAssign(\'' + k + '\')">👤 ' + E(t.assignedTo) + ' · by ' + fd(t.due) + (t.due && t.due < td() ? ' · LATE' : '') + '</span>' : '';
        var btns = '<button class="btn btn-ghost btn-sm" title="Give to a person" onclick="twAlAssign(\'' + k + '\')">👤</button><button class="btn btn-ghost btn-sm" title="' + (r ? 'WhatsApp to ' + E(r.name || r.mob) : 'Set who gets this on WhatsApp') + '" onclick="twWaAlert(\'' + k + '\')">📲</button>';
        h = h.replace(/(<div class="tal-act">)/, '$1' + btns);
        if (chip) h = h.replace(/(<div class="tal-what"><b>[\s\S]*?<\/b>)/, '$1' + chip);
        if (h.indexOf('data-k=') < 0) h = h.replace('<div class="tal-row ', '<div data-k="' + k + '" class="tal-row ');
      } catch (e) {}
      return h;
    };
  }
  /* header buttons on the Alerts page */
  setInterval(function () {
    var p = document.querySelector('#p-due.on'); if (!p || p.querySelector('.tw-al-wa')) return;
    var hd = p.querySelector('.page-hdr > div:last-child') || p.querySelector('.page-hdr'); if (!hd) return;
    var late = window.TWHOME ? TWHOME.lateTasks().length : 0;
    hd.insertAdjacentHTML('beforeend', '<button class="btn btn-outline btn-sm tw-al-wa" onclick="twWaByPerson()">📲 Send to each person</button>' + (boss() ? '<button class="btn btn-outline btn-sm" onclick="twWaRoutes()">⚙️ Who gets what</button>' : '') + (late ? '<button class="btn btn-outline btn-sm" style="border-color:#dc2626;color:#dc2626" onclick="go(\'tasklist\')">👤 ' + late + ' late</button>' : ''));
  }, 1000);

  /* ═════════════ R12 · owner's letter ═════════════ */
  function monthRange(ym) { var y = +ym.slice(0, 4), m = +ym.slice(5, 7), last = new Date(y, m, 0).getDate(); return [ym + '-01', ym + '-' + ('0' + last).slice(-2)]; }
  function prevYm(ym) { var y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1; if (!m) { m = 12; y--; } return y + '-' + ('0' + m).slice(-2); }
  function monthName(ym) { return new Date(ym + '-15').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }); }
  function letterData(ym) {
    var R = monthRange(ym), P = monthRange(prevYm(ym)), V = L('vessels');
    var fuel = {}; try { (TWFuelCore.costs(DB.hsd || {}, DB.bunkerReceipts || [], V, (DB.masterConfig && DB.masterConfig.fuelCost) || {}, R[0], R[1]).per || []).forEach(function (p) { fuel[p.vid] = p; }); } catch (e) {}
    var rows = V.map(function (v) {
      var m = {}, pm = {}; try { m = twTugMoney(v.id, R[0], R[1]); pm = twTugMoney(v.id, P[0], P[1]); } catch (e) {}
      var down = 0, bd = 0; try { down = twOffHireHours(v.id, R[0], R[1]); bd = twOffHireHours(v.id, R[0], R[1], ['Breakdown']); } catch (e) {}
      var calls = L('portCalls').filter(function (c) { return c.vessel === v.id && String(c.arrival || c.arrived || c.date || '').slice(0, 7) === ym; }).length;
      return { v: v, inc: m.income || 0, cost: m.cost || 0, profit: m.profit || 0, prev: pm.profit || 0, down: down, bd: bd, lit: fuel[v.id] ? fuel[v.id].litres : 0, calls: calls };
    });
    var T = rows.reduce(function (a, r) { a.inc += r.inc; a.cost += r.cost; a.profit += r.profit; a.prev += r.prev; a.down += r.down; a.lit += r.lit; return a; }, { inc: 0, cost: 0, profit: 0, prev: 0, down: 0, lit: 0 });
    var ren = []; try { ren = twAlertItems().filter(function (i) { return !i.done && i.days != null && i.days <= 60 && /Certificate|Endorsement|Insurance|Survey|Crew|Office/.test(i.kind); }).sort(function (a, b) { return a.days - b.days; }); } catch (e) {}
    return { ym: ym, rows: rows, T: T, ren: ren };
  }
  window.twOwnerLetter = function (ym) {
    ym = ym || prevYm(td().slice(0, 7));
    var D = letterData(ym), co = (typeof getActiveOrFirstCompany === 'function' ? getActiveOrFirstCompany() : L('companies')[0]) || {};
    var lh = co.letterheadImage || co.letterhead || '', isImg = lh && !/^data:application\/pdf|\.pdf(\?|#|$)/i.test(lh);
    var best = D.rows.slice().sort(function (a, b) { return b.profit - a.profit; })[0], worst = D.rows.slice().sort(function (a, b) { return a.profit - b.profit; })[0];
    var ch = D.T.prev ? Math.round((D.T.profit - D.T.prev) / Math.abs(D.T.prev) * 100) : null;
    var sum = [
      'The fleet ' + (D.T.profit >= 0 ? 'made a profit of <b>' + inr(D.T.profit) + '</b>' : 'made a loss of <b>' + inr(-D.T.profit) + '</b>') + ' in ' + monthName(ym) + (ch != null ? ' (' + (ch >= 0 ? '▲ ' : '▼ ') + Math.abs(ch) + '% vs ' + monthName(prevYm(ym)) + ')' : '') + '.',
      best && best.profit ? 'Best tug: <b>' + E(best.v.name) + '</b> (' + inr(best.profit) + ')' + (worst && worst !== best && worst.profit < best.profit ? '; weakest: <b>' + E(worst.v.name) + '</b> (' + inr(worst.profit) + ')' : '') + '.' : '',
      D.T.down ? 'Tugs were off hire for <b>' + Math.round(D.T.down) + ' hours</b> in total.' : 'No off-hire time recorded.',
      D.T.lit ? 'Diesel used: <b>' + Math.round(D.T.lit).toLocaleString('en-IN') + ' L</b>.' : '',
      D.ren.length ? '<b>' + D.ren.length + '</b> renewal(s) due in the next 60 days' + (D.ren.filter(function (i) { return i.days < 0; }).length ? ', of which <b style="color:#b91c1c">' + D.ren.filter(function (i) { return i.days < 0; }).length + ' already expired</b>' : '') + '.' : 'No renewals due in the next 60 days.'
    ].filter(Boolean);
    var td2 = 'style="padding:5px 7px;border-bottom:1px solid #e5e7eb;text-align:right"', tl = 'style="padding:5px 7px;border-bottom:1px solid #e5e7eb"';
    var html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Owner letter ' + ym + '</title><style>@page{size:A4;margin:14mm}body{font-family:Inter,Segoe UI,Arial,sans-serif;color:#0f172a;font-size:11pt;margin:0}h1{font-size:17pt;margin:6px 0 2px}h2{font-size:11.5pt;margin:14px 0 6px;color:#0b2545;border-bottom:2px solid #0b2545;padding-bottom:2px}table{width:100%;border-collapse:collapse;font-size:9.5pt}th{background:#0b2545;color:#fff;padding:6px 7px;text-align:right}th:first-child{text-align:left}.neg{color:#b91c1c}.pos{color:#15803d}ul{margin:4px 0 0 18px;padding:0}li{margin:3px 0}.muted{color:#64748b;font-size:9pt}</style></head><body>'
      + (isImg ? '<img src="' + E(lh) + '" style="width:100%;max-height:120px;object-fit:contain">' : '<div style="font-size:15pt;font-weight:800">' + E(co.name || 'TugWatch') + '</div>')
      + '<h1>Owner’s monthly letter — ' + monthName(ym) + '</h1><div class="muted">Made by TugWatch on ' + fd(td()) + ' for ' + E(me()) + '</div>'
      + '<h2>In short</h2><ul>' + sum.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ul>'
      + '<h2>Each tug</h2><table><tr><th>Tug</th><th>Income</th><th>Cost</th><th>Profit</th><th>vs last month</th><th>Off hire (h)</th><th>Diesel (L)</th><th>Port calls</th></tr>'
      + D.rows.map(function (r) { return '<tr><td ' + tl + '><b>' + E(r.v.name) + '</b></td><td ' + td2 + '>' + inr(r.inc) + '</td><td ' + td2 + '>' + inr(r.cost) + '</td><td ' + td2 + ' class="' + (r.profit < 0 ? 'neg' : 'pos') + '"><b>' + inr(r.profit) + '</b></td><td ' + td2 + '>' + (r.prev ? (r.profit >= r.prev ? '▲ ' : '▼ ') + inr(Math.abs(r.profit - r.prev)) : '—') + '</td><td ' + td2 + '>' + (r.down ? Math.round(r.down) + (r.bd ? ' (' + Math.round(r.bd) + ' breakdown)' : '') : '—') + '</td><td ' + td2 + '>' + (r.lit ? Math.round(r.lit).toLocaleString('en-IN') : '—') + '</td><td ' + td2 + '>' + (r.calls || '—') + '</td></tr>'; }).join('')
      + '<tr><td ' + tl + '><b>Fleet</b></td><td ' + td2 + '><b>' + inr(D.T.inc) + '</b></td><td ' + td2 + '><b>' + inr(D.T.cost) + '</b></td><td ' + td2 + ' class="' + (D.T.profit < 0 ? 'neg' : 'pos') + '"><b>' + inr(D.T.profit) + '</b></td><td ' + td2 + '></td><td ' + td2 + '><b>' + Math.round(D.T.down) + '</b></td><td ' + td2 + '><b>' + Math.round(D.T.lit).toLocaleString('en-IN') + '</b></td><td ' + td2 + '></td></tr></table>'
      + '<h2>Renewals coming up (60 days)</h2>' + (D.ren.length ? '<table><tr><th>What</th><th style="text-align:left">Tug / person</th><th>Date</th><th>Days</th></tr>' + D.ren.slice(0, 18).map(function (i) { return '<tr><td ' + tl + '>' + E(i.what) + '</td><td ' + tl + '>' + E(i.who || '') + '</td><td ' + td2 + '>' + fd(i.date) + '</td><td ' + td2 + ' class="' + (i.days < 0 ? 'neg' : '') + '">' + (i.days < 0 ? Math.abs(i.days) + ' overdue' : i.days) + '</td></tr>'; }).join('') + '</table>' + (D.ren.length > 18 ? '<div class="muted">… and ' + (D.ren.length - 18) + ' more in TugWatch → Alerts.</div>' : '') : '<div class="muted">Nothing due.</div>')
      + '<div class="muted" style="margin-top:14px">Income and costs come from invoices, salaries, port dues, repairs, spares, diesel and expenses entered in TugWatch for the month. Use your browser’s Print → Save as PDF to keep or send it.</div>'
      + '<script>window.onload=function(){setTimeout(function(){window.print()},400)}<\/script></body></html>';
    var w = window.open('', '_blank'); if (!w) return uiAlert('Allow pop-ups for TugWatch to open the letter.');
    w.document.open(); w.document.write(html); w.document.close();
    try { cfg().ownerLetterSeen = cfg().ownerLetterSeen || {}; cfg().ownerLetterSeen[ym] = td(); save(['masterConfig']); } catch (e) {}
  };
  window.twOwnerLetterPick = function () {
    var cur = td().slice(0, 7), opts = []; for (var i = 1, y = cur; i <= 12; i++) { y = prevYm(y); opts.push(y); }
    var m = modal('tw-ol', '📄 Owner’s monthly letter', '<div class="fg"><label class="fl">Month</label><select class="fi" id="tw-ol-m">' + ['<option value="' + cur + '">' + monthName(cur) + ' (so far)</option>'].concat(opts.map(function (y, i) { return '<option value="' + y + '"' + (i === 0 ? ' selected' : '') + '>' + monthName(y) + '</option>'; })).join('') + '</select></div><div style="font-size:12px;color:var(--t3)">One page: profit per tug, off-hire hours, diesel, renewals coming up. It opens ready to print or save as PDF.</div>', '<button class="btn btn-primary" onclick="twOwnerLetter(document.getElementById(\'tw-ol-m\').value);document.getElementById(\'tw-ol\').remove()">📄 Make the letter</button>', 440);
  };
  /* home cards: owner letter (1st–7th) and my tasks */
  window.TWWORK = {
    homeCards: function () {
      var h = '', d = +td().slice(8, 10), ym = prevYm(td().slice(0, 7));
      if (boss() && d <= 7 && !((cfg().ownerLetterSeen || {})[ym])) h += '<div class="tw-home-card"><span>📄</span><div><b>Your owner’s letter for ' + monthName(ym) + ' is ready</b><small>Profit per tug, downtime, diesel and renewals on one page.</small></div><button class="btn btn-primary btn-sm" onclick="twOwnerLetter(\'' + ym + '\')">Open</button></div>';
      var mine = window.TWHOME ? TWHOME.myTasks() : [];
      if (mine.length) h += '<div class="tw-home-card tasks"><span>📋</span><div><b>Your tasks</b>' + mine.slice(0, 5).map(function (t) { var late = t.due && t.due < td(); return '<div class="tw-ht"><span' + (late ? ' style="color:#dc2626;font-weight:700"' : '') + '>' + E(t.title) + (t.due ? ' · by ' + fd(t.due) + (late ? ' (late)' : '') : '') + '</span>' + (t.alertOpen ? '<button class="btn btn-ghost btn-sm" onclick="' + E(t.alertOpen) + '">Open</button>' : '') + '<button class="btn btn-outline btn-sm" onclick="twTaskDone(\'' + t.id + '\')">✓ Done</button></div>'; }).join('') + (mine.length > 5 ? '<small>+ ' + (mine.length - 5) + ' more in Task List</small>' : '') + '</div></div>';
      if (boss()) { var late = window.TWHOME ? TWHOME.lateTasks() : []; if (late.length) h += '<div class="tw-home-card late"><span>⏰</span><div><b>' + late.length + ' task(s) late</b><small>' + E(late.slice(0, 4).map(function (t) { return (t.assignedTo || '?') + ': ' + t.title; }).join(' · ')) + '</small></div><button class="btn btn-outline btn-sm" onclick="go(\'tasklist\')">See</button></div>'; }
      return h;
    }
  };
  /* button on Tug Profitability and Reports */
  setInterval(function () {
    ['p-tug-profit', 'p-reports', 'p-financials'].forEach(function (id) { var p = $i(id); if (!p || !p.classList.contains('on') || p.querySelector('.tw-ol-btn')) return; var hd = p.querySelector('.page-hdr'); if (!hd) return; var b = document.createElement('button'); b.className = 'btn btn-outline btn-sm tw-ol-btn'; b.textContent = '📄 Owner’s letter'; b.onclick = twOwnerLetterPick; (hd.querySelector('div:last-child') || hd).appendChild(b); });
  }, 1200);

  /* ═════════════ ← → between files ═════════════ */
  var lastClick = null, nav = null;
  document.addEventListener('click', function (e) { if (e.target.closest && !e.target.closest('#tw-viewer')) lastClick = { el: e.target.closest('[onclick],a,button,img,.tvx-item,[data-i]') || e.target, t: Date.now() }; }, true);
  function sigOf(el) { var oc = el.getAttribute && el.getAttribute('onclick'); if (oc) { var m = oc.match(/^[\s\w.]*?([A-Za-z_$][\w$]*)\s*\(/); if (m) return 'f:' + m[1]; } return 't:' + el.tagName + '.' + String(el.className || '').split(/\s+/).filter(function (c) { return c && !/on|active|sel|hover/.test(c); }).sort().join('.'); }
  function siblingsOf(el) {
    var sig = sigOf(el), box = el.parentNode;
    for (var i = 0; i < 7 && box && box !== document.body; i++) {
      var all = [].filter.call(box.querySelectorAll(el.tagName), function (x) { return sigOf(x) === sig && x.offsetParent !== null; });
      if (all.length >= 2 && all.indexOf(el) >= 0) return all;
      box = box.parentNode;
    }
    return null;
  }
  function viewerOpened() {
    var vw = $i('tw-viewer'); if (!vw || vw.dataset.twNav) return; vw.dataset.twNav = 1;
    if (!lastClick || Date.now() - lastClick.t > 5000 || !lastClick.el.isConnected) { nav = null; return; }
    var list = siblingsOf(lastClick.el); if (!list) { nav = null; return; }
    nav = { list: list, i: list.indexOf(lastClick.el) };
    var bar = vw.querySelector('.modal > div'); if (!bar) return;
    var span = document.createElement('div'); span.className = 'tw-vw-nav';
    span.innerHTML = '<button class="btn btn-outline btn-sm" ' + (nav.i <= 0 ? 'disabled' : '') + ' title="Previous file (←)">‹</button><span>' + (nav.i + 1) + ' / ' + list.length + '</span><button class="btn btn-outline btn-sm" ' + (nav.i >= list.length - 1 ? 'disabled' : '') + ' title="Next file (→)">›</button>';
    span.children[0].onclick = function () { step(-1); }; span.children[2].onclick = function () { step(1); };
    bar.insertBefore(span, bar.children[1] || null);
    /* swipe on the title bar (phones) */
    var sx = null; bar.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true }); bar.addEventListener('touchend', function (e) { if (sx == null) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 60) step(dx < 0 ? 1 : -1); });
  }
  function step(d) {
    if (!nav) return; var j = nav.i + d; if (j < 0 || j >= nav.list.length) return;
    var el = nav.list[j]; if (!el.isConnected) return;
    var vw = $i('tw-viewer'); if (vw) vw.remove();
    var keepList = nav.list; lastClick = { el: el, t: Date.now() }; el.click();
    setTimeout(function () { var v2 = $i('tw-viewer'); if (v2 && !v2.dataset.twNav) { v2.dataset.twNav = 1; nav = { list: keepList, i: j }; var bar = v2.querySelector('.modal > div'); if (bar) { var s = document.createElement('div'); s.className = 'tw-vw-nav'; s.innerHTML = '<button class="btn btn-outline btn-sm" ' + (j <= 0 ? 'disabled' : '') + '>‹</button><span>' + (j + 1) + ' / ' + keepList.length + '</span><button class="btn btn-outline btn-sm" ' + (j >= keepList.length - 1 ? 'disabled' : '') + '>›</button>'; s.children[0].onclick = function () { step(-1); }; s.children[2].onclick = function () { step(1); }; bar.insertBefore(s, bar.children[1] || null); } } }, 60);
  }
  window.twViewerStep = step;
  new MutationObserver(function () { if ($i('tw-viewer')) viewerOpened(); }).observe(document.body || document.documentElement, { childList: true });
  document.addEventListener('keydown', function (e) {
    if (!$i('tw-viewer') || !nav) return; var t = e.target; if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } else if (e.key === 'Escape') { var v = $i('tw-viewer'); if (v) v.remove(); }
  });

  var st = document.createElement('style');
  st.textContent = '.tw-hc-sum{font-weight:800;border-radius:12px;padding:10px 14px;margin:4px 0 12px}.tw-hc-sum.ok{background:#dcfce7;color:#166534}.tw-hc-sum.warn{background:#fef3c7;color:#92400e}.tw-hc-sum.bad{background:#fee2e2;color:#991b1b}'
    + '.tw-hc{display:flex;flex-direction:column;gap:6px}.tw-hc-r{display:flex;align-items:center;gap:10px;border:1px solid var(--b1);border-left:5px solid #16a34a;border-radius:12px;padding:9px 12px;background:var(--bg1,#fff)}.tw-hc-r.warn{border-left-color:#f59e0b}.tw-hc-r.bad{border-left-color:#dc2626}.tw-hc-r>div{flex:1;min-width:0}.tw-hc-r b{display:block;font-size:13px}.tw-hc-r small{font-size:12px;color:var(--t3)}'
    + '.tw-hc-err{font-size:12px;max-height:220px;overflow:auto;background:var(--s2,#f8fafc);border-radius:10px;padding:8px 10px}.tw-hc-err div{padding:3px 0;border-bottom:1px dashed var(--b1)}.tw-hc-rep{border:1px solid var(--b1);border-radius:12px;padding:10px 12px;margin-bottom:6px;background:var(--bg1,#fff)}.tw-hc-rep.fixed{opacity:.65}'
    + '.tw-rp-btn{display:block;width:calc(100% - 20px);margin:6px 10px;border:1px dashed var(--b2);background:transparent;color:var(--t3);border-radius:10px;padding:7px;font-size:12px;font-weight:700;cursor:pointer}.tw-rp-btn:hover{color:var(--accent,#1877f2);border-color:var(--accent,#1877f2)}'
    + '.tw-war-r{display:grid;grid-template-columns:1.2fr 1fr .8fr;gap:8px;align-items:center;padding:6px 0;border-bottom:1px dashed var(--b1);font-size:12.5px}.tw-war-r>span{grid-column:2}'
    + '.tw-asg-chip{display:inline-block;margin:2px 0;font-size:11px;font-weight:700;color:#1d4ed8;background:#dbeafe;border-radius:999px;padding:1px 8px;cursor:pointer}.tw-asg-chip.late{color:#b91c1c;background:#fee2e2}'
    + '.tw-home-card{display:flex;align-items:center;gap:12px;margin-top:10px;border:1px solid var(--b1);border-radius:16px;padding:12px 14px;background:var(--bg1,#fff)}.tw-home-card>span{font-size:22px}.tw-home-card>div{flex:1;min-width:0}.tw-home-card b{display:block;font-size:13.5px}.tw-home-card small{font-size:12px;color:var(--t3)}.tw-home-card.late{border-color:#fecaca}'
    + '.tw-ht{display:flex;align-items:center;gap:6px;padding:4px 0;font-size:12.5px;border-bottom:1px dashed var(--b1)}.tw-ht>span{flex:1;min-width:0}'
    + '.tw-vw-nav{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:var(--t2)}.tw-vw-nav .btn{min-width:34px;font-size:16px;line-height:1}'
    + '[data-theme=dark] .tw-hc-r,[data-theme=dark] .tw-hc-rep,[data-theme=dark] .tw-home-card{background:#111827;border-color:#1f2937}'
    + '@media(max-width:640px){.tw-war-r{grid-template-columns:1fr}.tw-war-r>span{grid-column:auto}}';
  document.head.appendChild(st);
})();
