/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.30.0 — Alerts Centre
   • NDC and Port Clearance can be recorded when APPLIED and completed when RECEIVED
     (number, officer and copy are needed only once received)
   • New register: Voyage Permission (applied → received, valid till)
   • One Alerts page (was “Due & overdue”): expiries, endorsements, insurance, crew, vehicles,
     applications waiting (NDC / port clearance / voyage permission / survey), sailing soon without
     paperwork, missing statutory documents, open deficiencies, maintenance due, recently received
   • Snooze / mark handled with a reason (everyone sees who did it)
   • Step reminders in the bell: 90 / 60 / 30 / 15 / 7 / 3 / 1 days, on the day, then every 7 days overdue
   • Certificate “Change history” removed
   ═══════════════════════════════════════════════════════════════════════ */

/* ───────────── 0. Change history: gone ───────────── */
(function () {
  var st = document.createElement('style'); st.textContent = '[onclick^="showChangeHistory("]{display:none!important}'; document.head.appendChild(st);
  window.recordChange = function () {}; try { recordChange = window.recordChange; } catch (e) {}
})();

/* ───────────── 1. Applied → Received ───────────── */
var TW_APP_PAGES = ['ndc', 'port-clearance', 'voyage-permission'];
var TW_APP_STATUSES = ['Applied', 'Received', 'Rejected', 'Cancelled'];
/* fields needed only once the paper is in hand */
var TW_APP_ONRECEIPT = { 'ndc': ['ndcNo', 'issueDate', 'issuedBy', 'ndcCopy'], 'port-clearance': ['pcNo', 'issueDate', 'issuedBy', 'pcCopy'], 'voyage-permission': ['permNo', 'receivedDate', 'permCopy'] };
function twStatusIs(r, s) { return String((r && r.status) || '').toUpperCase() === s.toUpperCase(); }
function twAppStatus(r) { return r && r.status ? r.status : 'Received'; }   /* records from before had no status: they were received */
(function () {
  if (typeof TW_REGISTERS === 'undefined') return;
  var appFields = function (to) { return [['status', 'Status', 'status', 1], ['appliedDate', 'Applied on', 'date', 1], ['appliedTo', 'Applied to (office / authority)', 'text'], ['refNo', 'Application ref. No.', 'text']]; };
  var n = TW_REGISTERS['ndc'];
  if (n) {
    n.statuses = TW_APP_STATUSES.slice();
    var nf = n.fields.filter(function (f) { return f[0] !== 'vessel'; });
    nf.forEach(function (f) { if (f[0] === 'issueDate') f[1] = 'Received / issued on'; });
    n.fields = [n.fields[0]].concat(appFields(), nf);
    n.sub = 'Record the NDC when you APPLY; when it is RECEIVED add the number, officer and copy. Everyone is told at both steps.';
    n.notify = function (r) {
      if (!twStatusIs(r, 'Received')) return '⚓ NDC ' + twAppStatus(r).toUpperCase() + ' — ' + vname(r.vessel) + (r.fromPort || r.toPort ? ': ' + (r.fromPort || '?') + ' → ' + (r.toPort || '?') : '') + (r.sailDate ? ', sailing ' + fmtDate(r.sailDate) : '') + (r.appliedTo ? ' · applied to ' + r.appliedTo : '') + (r.appliedDate ? ' on ' + fmtDate(r.appliedDate) : '');
      return '✅ NDC RECEIVED ' + (r.ndcNo || '') + ' — ' + vname(r.vessel) + ': ' + (r.fromPort || '?') + ' → ' + (r.toPort || '?') + (r.sailDate ? ', sailing ' + fmtDate(r.sailDate) : '') + (r.issuedBy ? ' (issued by ' + r.issuedBy + ')' : '') + (r.validTill ? ' · valid till ' + fmtDate(r.validTill) : '');
    };
    n.summary = function (r) { return 'NDC ' + (r.ndcNo || '(' + twAppStatus(r).toLowerCase() + ')') + ' · ' + (r.fromPort || '?') + ' → ' + (r.toPort || '?'); };
  }
  var p = TW_REGISTERS['port-clearance'];
  if (p) {
    p.statuses = TW_APP_STATUSES.slice();
    var pf = p.fields.filter(function (f) { return f[0] !== 'vessel'; });
    pf.forEach(function (f) { if (f[0] === 'issueDate') f[1] = 'Received / issued on'; });
    p.fields = [p.fields[0]].concat(appFields(), pf);
    p.sub = 'Record the port clearance when you APPLY; when it is RECEIVED add the number, officer and copy.';
    p.notify = function (r) {
      if (!twStatusIs(r, 'Received')) return '🛃 PORT CLEARANCE ' + twAppStatus(r).toUpperCase() + ' — ' + vname(r.vessel) + (r.fromPort || r.toPort ? ': ' + (r.fromPort || '?') + ' → ' + (r.toPort || '?') : '') + (r.sailDate ? ', sailing ' + fmtDate(r.sailDate) : '');
      return '✅ PORT CLEARANCE RECEIVED ' + (r.pcNo || '') + ' — ' + vname(r.vessel) + ': ' + (r.fromPort || '?') + ' → ' + (r.toPort || '?') + (r.sailDate ? ', sailing ' + fmtDate(r.sailDate) : '');
    };
    p.summary = function (r) { return 'PC ' + (r.pcNo || '(' + twAppStatus(r).toLowerCase() + ')') + ' · ' + (r.fromPort || '?') + ' → ' + (r.toPort || '?'); };
  }
  TW_REGISTERS['voyage-permission'] = {
    col: 'voyagePermissions', icon: '🧭', title: 'Voyage Permission', nav: 'Voyage Permission',
    sub: 'Voyage permissions from MMD / port / DG Shipping: record when APPLIED, complete when RECEIVED (number, validity, copy).',
    statuses: TW_APP_STATUSES.concat(['Expired']),
    fields: [['vessel', 'Vessel', 'vessel', 1], ['status', 'Status', 'status', 1], ['appliedDate', 'Applied on', 'date', 1], ['appliedTo', 'Applied to (MMD / port / DGS…)', 'text', 1], ['refNo', 'Application ref. No.', 'text'],
      ['fromPort', 'From', 'port', 1], ['toPort', 'To', 'port', 1], ['voyageDate', 'Planned sailing', 'date'], ['purpose', 'Purpose / tow / cargo', 'text'],
      ['permNo', 'Permission No.', 'text'], ['receivedDate', 'Received on', 'date'], ['validFrom', 'Valid from', 'date'], ['validTill', 'Valid till', 'date'], ['remarks', 'Remarks', 'textarea']],
    docs: [['application', 'Application copy', 0], ['permCopy', 'Permission copy', 1], ['others', 'Other documents (any number)', 0, 1]],
    notify: function (r) {
      if (!twStatusIs(r, 'Received')) return '🧭 VOYAGE PERMISSION ' + twAppStatus(r).toUpperCase() + ' — ' + vname(r.vessel) + ': ' + (r.fromPort || '?') + ' → ' + (r.toPort || '?') + (r.voyageDate ? ', sailing ' + fmtDate(r.voyageDate) : '') + (r.appliedTo ? ' · applied to ' + r.appliedTo : '');
      return '✅ VOYAGE PERMISSION RECEIVED ' + (r.permNo || '') + ' — ' + vname(r.vessel) + ': ' + (r.fromPort || '?') + ' → ' + (r.toPort || '?') + (r.validTill ? ' · valid till ' + fmtDate(r.validTill) : '');
    },
    summary: function (r) { return 'Voyage permission ' + (r.permNo || '(' + twAppStatus(r).toLowerCase() + ')') + ' · ' + (r.fromPort || '?') + ' → ' + (r.toPort || '?'); }
  };
  var pg = 'voyage-permission';
  if (typeof PAGE_TITLES !== 'undefined') PAGE_TITLES[pg] = 'Voyage Permission';
  if (typeof PAGE_HOOKS !== 'undefined') PAGE_HOOKS[pg] = 'renderReg_voyage_permission';
  if (typeof ALWAYS_VISIBLE_PAGES !== 'undefined' && ALWAYS_VISIBLE_PAGES.indexOf(pg) < 0) ALWAYS_VISIBLE_PAGES.push(pg);
  if (typeof TW_PAGE_COLLECTIONS !== 'undefined') TW_PAGE_COLLECTIONS[pg] = ['voyagePermissions'];
  window.renderReg_voyage_permission = function () { renderRegisterPage(pg); };
  window.__twReg_voyage_permission_set = function (k, v, keep) {
    var st = window['__twReg_' + pg] = window['__twReg_' + pg] || {}; st[k] = v; renderRegisterPage(pg);
    if (keep) { var i = document.querySelector('#p-' + pg + ' input[placeholder="Search…"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
  };
  var addNav = function () {
    var dash = document.getElementById('p-dashboard'), anchor = document.querySelector('.nav-item[data-page="ndc"]');
    if (dash && !document.getElementById('p-' + pg)) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-' + pg; dash.parentNode.appendChild(d); }
    if (anchor && !document.querySelector('.nav-item[data-page="' + pg + '"]')) {
      var nv = document.createElement('div'); nv.className = 'nav-item'; nv.setAttribute('data-page', pg);
      nv.innerHTML = '<span style="width:18px;text-align:center;font-size:14px">🧭</span>Voyage Permission';
      anchor.parentNode.insertBefore(nv, anchor.nextSibling);
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(addNav, 0); }); else setTimeout(addNav, 0);

  /* records saved before this version: they were received */
  var migrate = function (page) {
    var col = TW_REGISTERS[page] && TW_REGISTERS[page].col; if (!col || !Array.isArray(DB[col])) return;
    DB[col].forEach(function (r) { if (r && !r.status) { r.status = 'Received'; if (!r.appliedDate) r.appliedDate = r.issueDate || String(r._created || '').slice(0, 10); } });
  };
  if (typeof renderRegisterPage === 'function') {
    var or = renderRegisterPage;
    renderRegisterPage = window.renderRegisterPage = function (page) {
      if (TW_APP_PAGES.indexOf(page) >= 0) migrate(page);
      var r = or.apply(this, arguments);
      if (TW_APP_PAGES.indexOf(page) >= 0) {
        var host = document.getElementById('p-' + page);
        if (host) host.querySelectorAll('td > b').forEach(function (b) {
          var t = b.textContent.trim().toUpperCase();
          if (t === 'RECEIVED') b.style.color = 'var(--ok)'; else if (t === 'APPLIED') b.style.color = 'var(--warn)'; else if (/REJECTED|EXPIRED/.test(t)) b.style.color = 'var(--err)'; else if (t === 'CANCELLED') b.style.color = 'var(--t3)';
          if (t === 'APPLIED') { var tr = b.closest('tr'), ed = tr && tr.querySelector('[onclick^="twRegEdit("]'); if (ed && !tr.querySelector('.tw-rcv')) { var m = ed.getAttribute('onclick').match(/twRegEdit\('([^']+)','([^']+)'\)/); if (m) { var bt = document.createElement('button'); bt.className = 'btn btn-outline btn-sm tw-rcv'; bt.textContent = '✅ Received'; bt.title = 'Mark as received — add the number and copy'; bt.onclick = function () { twAppReceive(m[1], m[2]); }; ed.parentNode.insertBefore(bt, ed); } } }
        });
      }
      return r;
    };
  }
  if (typeof twRegEdit === 'function') {
    var oe = twRegEdit;
    twRegEdit = window.twRegEdit = function (page, id) {
      if (TW_APP_PAGES.indexOf(page) >= 0) migrate(page);
      var r = oe.apply(this, arguments);
      if (TW_APP_PAGES.indexOf(page) >= 0) {
        var st = document.getElementById('trg-status'), need = TW_APP_ONRECEIPT[page] || [];
        var mark = function () {
          var rcv = st && /^RECEIVED$/i.test(st.value);
          need.forEach(function (k) {
            var el = document.getElementById('trg-' + k) || document.getElementById('trg-doc-' + k), fg = el && el.closest('.fg'), l = fg && fg.querySelector('.fl'); if (!l) return;
            var req = l.querySelector('.req'); if (!req) { req = document.createElement('span'); req.className = 'req'; l.appendChild(req); }
            req.textContent = rcv ? ' *' : ' (when received)'; req.style.color = rcv ? '' : 'var(--t3)';
          });
        };
        if (st) { st.addEventListener('change', mark); mark(); }
        if (!id) { var ad = document.getElementById('trg-appliedDate'); if (ad && !ad.value) ad.value = today(); }
      }
      return r;
    };
  }
  if (typeof twRegSave === 'function') {
    var os = twRegSave;
    twRegSave = window.twRegSave = function (page) {
      if (TW_APP_PAGES.indexOf(page) < 0) return os.apply(this, arguments);
      var d = TW_REGISTERS[page], need = TW_APP_ONRECEIPT[page] || [], st = document.getElementById('trg-status');
      var rcv = st && /^RECEIVED$/i.test(st.value), saved = [];
      if (rcv) { var rd = document.getElementById('trg-receivedDate'); if (rd && !rd.value) rd.value = today(); var idt = document.getElementById('trg-issueDate'); if (idt && !idt.value && page !== 'voyage-permission') idt.value = today(); }
      if (!rcv) {
        d.fields.forEach(function (f) { if (need.indexOf(f[0]) >= 0 && f[3]) { saved.push([f, 3]); f[3] = 0; } });
        d.docs.forEach(function (x) { if (need.indexOf(x[0]) >= 0 && x[2]) { saved.push([x, 2]); x[2] = 0; } });
      } else {
        d.fields.forEach(function (f) { if (need.indexOf(f[0]) >= 0 && !f[3]) { saved.push([f, 3, 0]); f[3] = 1; } });
      }
      try { return os.apply(this, arguments); }
      finally { saved.forEach(function (s) { s[0][s[1]] = s.length > 2 ? s[2] : 1; }); }
    };
  }
})();
function twAppReceive(page, id) {
  twRegEdit(page, id);
  var st = document.getElementById('trg-status'); if (!st) return;
  [].some.call(st.options, function (o) { if (/^RECEIVED$/i.test(o.value)) { st.value = o.value; return true; } });
  st.dispatchEvent(new Event('change'));
  var first = document.getElementById('trg-' + (TW_APP_ONRECEIPT[page] || [])[0]); if (first) setTimeout(function () { first.focus(); first.scrollIntoView({ block: 'center' }); }, 50);
}
window.twAppReceive = twAppReceive;

/* ───────────── 2. Every alert in one list ───────────── */
function twAlCfg() {
  var c = (DB.masterConfig && DB.masterConfig.alertCfg) || {};
  return { steps: Array.isArray(c.steps) && c.steps.length ? c.steps : [90, 60, 30, 15, 7, 3, 1, 0], follow: +c.follow || 3, ahead: +c.ahead || 60, defDays: +c.defDays || 14, bell: c.bell !== false };
}
function twAlHash(s) { var h = 5381; s = String(s); for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
function twAlDays(d) { if (!d) return null; var x = new Date(String(d).slice(0, 10) + 'T00:00:00'), t = new Date(today() + 'T00:00:00'); return isNaN(x) ? null : Math.round((x - t) / 864e5); }
function twAlAcks() { DB.alertAcks = (DB.alertAcks || []).filter(Boolean); return DB.alertAcks; }
function twAlAckOf(key) {
  var a = twAlAcks().filter(function (x) { return x.id === key; })[0];
  if (!a) return null; if (a.until && a.until !== 'done' && a.until < today()) return null; return a;
}
var TW_AL_KINDS = { 'Certificate': '📜', 'Endorsement': '🖊️', 'Insurance': '🛡️', 'Crew': '👷', 'Vehicle': '🚗', 'Survey': '📝', 'NDC': '⚓', 'Port clearance': '🛃', 'Voyage permission': '🧭', 'Missing document': '❗', 'Deficiency': '⚠️', 'Maintenance': '🔧', 'Ration': '🍚' };
/* an expiry = something with its own expiry / due date (certificates, surveys, insurance, crew & vehicle papers …) — not fuel-log checks or deficiencies */
var TW_NOT_EXPIRY = /^(Fuel log|Fuel log missing|Fuel check|Deficiency|Maintenance|Planned maintenance|Crew attendance|Ration|Missing document|Lube oil|Main engine|Backup|Access|Approval|Off hire|Mobilisation|Work file|Swachh Sagar|Stamp|Signature|Logo|Letterhead|Crew attendance)$/;
function twIsExpiry(i) { return !!(i && i.date && i.days != null && !i.app && !i.done && !TW_NOT_EXPIRY.test(i.kind || '')); }
window.twIsExpiry = twIsExpiry;
function twAlertItems() {
  var cfg = twAlCfg(), out = [], seen = {};
  var push = function (it) {
    it.key = it.key || twAlHash(it.kind + '|' + it.what + '|' + it.who + '|' + (it.date || ''));
    if (seen[it.key]) return; seen[it.key] = 1;
    if (it.days == null && it.date) it.days = twAlDays(it.date);
    if (!it.sev) it.sev = it.days == null ? 'soon' : it.days < 0 ? 'overdue' : it.days <= 7 ? 'urgent' : it.days <= 30 ? 'soon' : 'later';
    it.icon = TW_AL_KINDS[it.kind] || '🔔'; it.ack = twAlAckOf(it.key);
    out.push(it);
  };
  /* expiries already collected for the old Due page (certificates, endorsements, insurance, crew, vehicles, survey dates, rations) */
  try { (typeof twDueItems === 'function' ? twDueItems(cfg.ahead) : []).forEach(function (i) { push({ kind: i.kind, what: i.what, who: i.who, date: i.date, days: i.days, page: i.page }); }); } catch (e) {}
  /* applications: NDC · port clearance · voyage permission · survey */
  var apps = [['ndcRecords', 'NDC', 'ndc', 'sailDate'], ['portClearances', 'Port clearance', 'port-clearance', 'sailDate'], ['voyagePermissions', 'Voyage permission', 'voyage-permission', 'voyageDate'], ['surveyApplications', 'Survey', 'survey-applied', 'surveyDate']];
  apps.forEach(function (a) {
    (DB[a[0]] || []).forEach(function (r) {
      if (!r) return;
      var route = (r.fromPort || r.toPort) ? ' ' + (r.fromPort || '?') + ' → ' + (r.toPort || '?') : (r.surveyType ? ' ' + r.surveyType : '');
      if (twStatusIs(r, 'Applied')) {
        var waited = r.appliedDate ? -twAlDays(r.appliedDate) : null, sail = twAlDays(r[a[3]]);
        var urgent = sail != null && sail <= 2 && a[1] !== 'Survey';
        push({ key: 'app|' + r.id, kind: a[1], app: true, rec: r, page: a[2], who: vname(r.vessel), date: r.appliedDate, days: waited == null ? null : -waited,
          what: a[1] + ' applied' + route + (r.appliedTo ? ' · ' + r.appliedTo : ''),
          note: (waited != null ? 'waiting ' + waited + ' day' + (waited === 1 ? '' : 's') : '') + (sail != null && a[1] !== 'Survey' ? ' · sailing ' + (sail < 0 ? Math.abs(sail) + ' d ago' : sail === 0 ? 'TODAY' : 'in ' + sail + ' d') : ''),
          sev: urgent ? 'overdue' : (waited != null && waited >= cfg.follow ? 'urgent' : 'pending') });
      } else if (twStatusIs(r, 'Received') && r.validTill) {
        var vd = twAlDays(r.validTill); if (vd != null && vd <= Math.min(30, cfg.ahead) && vd >= -3) push({ kind: a[1], what: a[1] + (r.ndcNo || r.permNo ? ' ' + (r.ndcNo || r.permNo) : '') + ' validity ends' + route, who: vname(r.vessel), date: r.validTill, page: a[2] });
      }
      if ((twStatusIs(r, 'Received') || twStatusIs(r, 'Completed') || twStatusIs(r, 'Approved')) && r._ts && Date.now() - Date.parse(r._ts) < 7 * 864e5) {
        push({ key: 'done|' + r.id + '|' + r.status, kind: a[1], done: true, sev: 'done', page: a[2], who: vname(r.vessel), date: String(r._ts).slice(0, 10), days: null,
          what: a[1] + ' ' + String(r.status).toLowerCase() + route + (r.ndcNo || r.pcNo || r.permNo ? ' · No. ' + (r.ndcNo || r.pcNo || r.permNo) : ''), note: r._by ? 'by ' + r._by : '' });
      }
    });
  });
  /* missing statutory documents — one line per vessel */
  try {
    (DB.vessels || []).filter(Boolean).forEach(function (v) {
      var miss = (typeof TVX_FOLDERS !== 'undefined' ? TVX_FOLDERS : []).filter(function (f) {
        if (!f[3]) return false;
        var s = typeof twFolderStatus === 'function' ? twFolderStatus(v, f[0]) : { s: twVaultSources(v.id, f[0]).length ? 'ok' : 'miss' };
        return s && s.s === 'miss';
      });
      if (miss.length) push({ key: 'miss|' + v.id + '|' + miss.map(function (f) { return f[0]; }).join(','), kind: 'Missing document', missCount: miss.length,
        what: miss.length + ' document' + (miss.length > 1 ? 's' : '') + ' not uploaded: ' + miss.map(function (f) { return f[2]; }).join(', '), who: v.name, sev: 'urgent', page: 'vault', vid: v.id, cat: miss[0][0],
        note: 'if a vessel does not need one, mark it “Not applicable” in that folder' });
    });
  } catch (e) {}
  /* open deficiencies */
  (DB.defs || []).forEach(function (d) {
    if (!d || /clos|done|rectif|complete/i.test(d.status || '')) return;
    var age = d.date ? -twAlDays(d.date) : 0, crit = /crit|high/i.test(d.sev || '');
    if (crit || age >= cfg.defDays) push({ kind: 'Deficiency', what: (crit ? 'Critical deficiency: ' : 'Open deficiency: ') + String(d.desc || '').slice(0, 80), who: vname(d.vessel), date: d.date, days: -age, sev: crit ? 'urgent' : 'soon', note: 'open ' + age + ' days', page: 'deficiency' });
  });
  /* maintenance due */
  (DB.maint || []).forEach(function (m) {
    if (!m || !m.next || /cancel/i.test(m.status || '')) return;
    var n = twAlDays(m.next); if (n == null || n > cfg.ahead) return;
    push({ kind: 'Maintenance', what: (m.type || 'Maintenance') + (m.desc ? ' — ' + String(m.desc).slice(0, 60) : '') + ' due', who: vname(m.vessel), date: m.next, page: 'maintenance' });
  });
  var rank = { overdue: 0, urgent: 1, pending: 2, soon: 3, later: 4, done: 5 };
  return out.sort(function (a, b) { return (rank[a.sev] - rank[b.sev]) || ((a.days == null ? 999 : a.days) - (b.days == null ? 999 : b.days)); });
}
window.twAlertItems = twAlertItems;

/* ───────────── 3. Snooze / handled ───────────── */
function twAlSnooze(key) {
  var it = (window.__twAlLast || []).filter(function (x) { return x.key === key; })[0]; if (!it) return;
  var old = document.getElementById('tw-al-sn'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-al-sn'; m.className = 'overlay on'; m.style.zIndex = 10075;
  m.innerHTML = '<div class="modal" style="max-width:440px"><div class="modal-title">🔕 Snooze / mark handled</div><div class="modal-sub">' + it.icon + ' ' + twEsc(it.what) + ' — ' + twEsc(it.who) + '</div>'
    + '<div class="fg"><label class="fl">Hide it</label><select class="fi" id="tw-al-sn-u"><option value="3">for 3 days</option><option value="7" selected>for 7 days</option><option value="15">for 15 days</option><option value="30">for 30 days</option><option value="done">handled — don’t show again</option></select></div>'
    + '<div class="fg"><label class="fl">Reason (everyone sees it)</label><input class="fi" id="tw-al-sn-r" data-nocaps placeholder="e.g. survey booked 12 Jan / renewal applied / not needed"></div>'
    + '<div style="font-size:11.5px;color:var(--t3)">If the date changes (renewed certificate, new expiry) it comes back as a new alert by itself.</div>'
    + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-al-sn\').remove()">Cancel</button><button class="btn btn-primary" id="tw-al-sn-ok">Save</button></div></div>';
  document.body.appendChild(m);
  document.getElementById('tw-al-sn-ok').onclick = function () {
    var u = document.getElementById('tw-al-sn-u').value, reason = document.getElementById('tw-al-sn-r').value.trim();
    var until = u === 'done' ? 'done' : new Date(Date.parse(today() + 'T00:00:00') + (+u) * 864e5).toISOString().slice(0, 10);
    var list = twAlAcks(), cur = list.filter(function (x) { return x.id === key; })[0];
    var rec = { id: key, until: until, reason: reason, by: CU ? CU.name : '', at: new Date().toISOString(), what: it.what, who: it.who };
    if (cur) Object.assign(cur, rec); else list.push(rec);
    saveDB(); try { TWSync.syncNow(['alertAcks']); } catch (e) {}
    audit('Alert ' + (until === 'done' ? 'marked handled' : 'snoozed till ' + fmtDate(until)) + ': ' + it.what + ' — ' + it.who + (reason ? ' (' + reason + ')' : ''), 'var(--t3)');
    m.remove(); renderAlertsCentre();
  };
}
function twAlUnsnooze(key) {
  var list = twAlAcks(), i = -1; list.forEach(function (x, j) { if (x.id === key) i = j; }); if (i < 0) return;
  if (window.TWSync && TWSync.allowMassChange) TWSync.allowMassChange(30000);
  list.splice(i, 1); saveDB(); renderAlertsCentre();
}

/* ───────────── 4. The Alerts page ───────────── */
(function () {
  var st = document.createElement('style');
  st.textContent = '.tal-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:12px}'
    + '.tal-tile{border:1px solid var(--b2);border-radius:14px;padding:12px 14px;cursor:pointer;background:var(--bg1,#fff);border-left-width:5px}.tal-tile:hover{box-shadow:0 3px 12px rgba(0,0,0,.08)}.tal-tile.on{outline:2px solid #1877f2}'
    + '.tal-tile b{display:block;font-size:24px;line-height:1.1}.tal-tile span{font-size:11.5px;color:var(--t3);font-weight:700}'
    + '.tal-sec{font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.7px;color:var(--t3);margin:16px 0 6px}'
    + '.tal-row{display:grid;grid-template-columns:110px 26px minmax(0,1fr) 170px auto;gap:10px;align-items:center;padding:9px 12px;border:1px solid var(--b1);border-radius:12px;margin-bottom:6px;background:var(--bg1,#fff);border-left:5px solid var(--b2)}'
    + '.tal-row.overdue{border-left-color:#dc2626}.tal-row.urgent{border-left-color:#f59e0b}.tal-row.pending{border-left-color:#8b5cf6}.tal-row.soon{border-left-color:#1877f2}.tal-row.later{border-left-color:#94a3b8}.tal-row.done{border-left-color:#16a34a;opacity:.9}'
    + '.tal-when{font-weight:800;font-size:12.5px}.tal-when small{display:block;font-weight:500;color:var(--t3);font-size:10.5px}.tal-row .ic{font-size:18px;text-align:center}'
    + '.tal-what b{font-size:13px;display:block}.tal-what small{color:var(--t3);font-size:11px}.tal-who{font-size:12.5px;font-weight:700;color:var(--t2)}'
    + '.tal-act{display:flex;gap:4px;justify-content:flex-end;flex-wrap:wrap}.tal-act .btn{padding:4px 8px;font-size:11px}'
    + '.tal-chips{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}.tal-chip{border:1px solid var(--b2);border-radius:999px;padding:4px 10px;font-size:11.5px;font-weight:700;cursor:pointer;background:var(--bg1,#fff)}.tal-chip.on{background:#1877f2;border-color:#1877f2;color:#fff}'
    + '#p-due .page-hdr{flex-wrap:wrap;gap:8px}#p-due .page-hdr>div{min-width:0;max-width:100%}#p-due .page-hdr>div:last-child{flex-wrap:wrap!important;overflow:visible!important;white-space:normal!important}'
    + '@media(max-width:760px){.tal-tiles{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.tal-tile{padding:8px 9px;border-left-width:4px}.tal-tile b{font-size:19px}.tal-tile span{font-size:10px}.tal-row{grid-template-columns:26px minmax(0,1fr);grid-template-areas:"ic what" "ic when" "ic who" "act act"}.tal-row .ic{grid-area:ic;align-self:start}.tal-what{grid-area:what}.tal-when{grid-area:when}.tal-who{grid-area:who}.tal-act{grid-area:act;justify-content:flex-start}.tal-when small{display:inline;margin-left:6px}}';
  document.head.appendChild(st);
})();
window.__twAl = window.__twAl || { tile: '', kind: '', vessel: '' };
function twAlWhen(it) {
  if (it.done) return '<span style="color:#16a34a">✓ Done</span><small>' + fmtDate(it.date) + '</small>';
  if (it.app) return '<span style="color:' + (it.sev === 'overdue' ? '#dc2626' : it.sev === 'urgent' ? '#d97706' : '#7c3aed') + '">Waiting</span><small>since ' + (it.date ? fmtDate(it.date) : '—') + '</small>';
  if (it.days == null) return '<span style="color:#dc2626">Action</span><small>' + (it.kind === 'Missing document' ? 'missing' : '') + '</small>';
  var c = it.days < 0 ? '#dc2626' : it.days <= 7 ? '#d97706' : it.days <= 30 ? '#1877f2' : 'var(--t3)';
  return '<span style="color:' + c + '">' + (it.days < 0 ? Math.abs(it.days) + ' d overdue' : it.days === 0 ? 'TODAY' : 'in ' + it.days + ' d') + '</span><small>' + fmtDate(it.date) + '</small>';
}
function twAlRow(it) {
  var k = twEsc(it.key).replace(/'/g, '');
  var open = it.kind === 'Missing document' && it.vid ? "go('vault');setTimeout(function(){tvxSet('v','" + it.vid + "');tvxFolder('" + it.vid + "','" + it.cat + "')},300)" : "go('" + (it.page || 'dashboard') + "')";
  return '<div class="tal-row ' + it.sev + '"><div class="tal-when">' + twAlWhen(it) + '</div><div class="ic">' + it.icon + '</div>'
    + '<div class="tal-what"><b>' + twEsc(it.what) + '</b><small>' + twEsc(it.kind) + (it.note ? ' · ' + twEsc(it.note) : '') + (it.ack ? ' · 🔕 ' + (it.ack.until === 'done' ? 'handled' : 'snoozed till ' + fmtDate(it.ack.until)) + ' by ' + twEsc(it.ack.by || '') + (it.ack.reason ? ' — “' + twEsc(it.ack.reason) + '”' : '') : '') + '</small></div>'
    + '<div class="tal-who">🚢 ' + twEsc(it.who || '—') + '</div>'
    + '<div class="tal-act">'
    + (it.app && TW_APP_PAGES.indexOf(it.page) >= 0 ? '<button class="btn btn-primary btn-sm" onclick="go(\'' + it.page + '\');setTimeout(function(){twAppReceive(\'' + it.page + '\',\'' + it.rec.id + '\')},250)">✅ Received</button>' : '')
    + '<button class="btn btn-outline btn-sm" onclick="' + open + '">Open</button>'
    + (it.done ? '' : it.ack ? '<button class="btn btn-ghost btn-sm" onclick="twAlUnsnooze(\'' + k + '\')">🔔 Unsnooze</button>' : '<button class="btn btn-ghost btn-sm" onclick="twAlSnooze(\'' + k + '\')">🔕 Snooze</button>')
    + '</div></div>';
}
function renderAlertsCentre() {
  var host = document.getElementById('p-due'); if (!host) return;
  var S = window.__twAl, all = twAlertItems(); window.__twAlLast = all;
  var mine = all.filter(function (i) { return !S.vessel || i.who === vname(S.vessel); });
  var live = mine.filter(function (i) { return !i.ack && !i.done; });
  var cnt = {
    overdue: live.filter(function (i) { return twIsExpiry(i) && i.days < 0; }).length,
    week: live.filter(function (i) { return twIsExpiry(i) && i.days >= 0 && i.days <= 7; }).length,
    month: live.filter(function (i) { return twIsExpiry(i) && i.days >= 0 && i.days <= 30; }).length,
    checks: live.filter(function (i) { return !twIsExpiry(i) && !i.app && i.kind !== 'Missing document'; }).length,
    apps: live.filter(function (i) { return i.app; }).length,
    missing: live.filter(function (i) { return i.kind === 'Missing document'; }).reduce(function (a, i) { return a + (i.missCount || 1); }, 0),
    snoozed: mine.filter(function (i) { return i.ack; }).length,
    done: mine.filter(function (i) { return i.done; }).length
  };
  var tiles = [['overdue', '🔴 Expired', '#dc2626'], ['week', '🟠 Expiring in 7 days', '#f59e0b'], ['month', '🔵 Expiring in 30 days', '#1877f2'], ['apps', '🟣 Applications waiting', '#8b5cf6'], ['missing', '❗ Documents missing', '#be123c'], ['checks', '⛽ Fuel log & other checks', '#0891b2'], ['done', '✅ Received this week', '#16a34a'], ['snoozed', '🔕 Snoozed', '#94a3b8']];
  var pick = function (i) {
    if (S.kind && i.kind !== S.kind) return false;
    switch (S.tile) {
      case 'overdue': return !i.ack && twIsExpiry(i) && i.days < 0;
      case 'week': return !i.ack && twIsExpiry(i) && i.days >= 0 && i.days <= 7;
      case 'month': return !i.ack && twIsExpiry(i) && i.days >= 0 && i.days <= 30;
      case 'checks': return !i.ack && !i.done && !twIsExpiry(i) && !i.app && i.kind !== 'Missing document';
      case 'apps': return !i.ack && i.app;
      case 'missing': return !i.ack && i.kind === 'Missing document';
      case 'snoozed': return !!i.ack;
      case 'done': return i.done;
      default: return !i.ack && !i.done;
    }
  };
  var shown = mine.filter(pick), kinds = {};
  mine.filter(function (i) { return S.tile === 'snoozed' ? i.ack : S.tile === 'done' ? i.done : !i.ack && !i.done; }).forEach(function (i) { kinds[i.kind] = (kinds[i.kind] || 0) + 1; });
  var admin = window.CU && /master|admin/.test(CU.role);
  var h = '<div class="page-hdr"><div><div class="page-hdr-title">🔔 Alerts</div><div style="font-size:11px;color:var(--t3)">Everything that needs attention: expiries, applications waiting, missing documents and more. Snooze what is being handled.</div></div>'
    + '<div style="display:flex;gap:6px;flex-wrap:wrap"><select class="fi" style="width:auto" onchange="__twAl.vessel=this.value;renderAlertsCentre()"><option value="">All vessels</option>' + (DB.vessels || []).filter(Boolean).map(function (v) { return '<option value="' + twEsc(v.id) + '"' + (v.id === S.vessel ? ' selected' : '') + '>' + twEsc(v.name) + '</option>'; }).join('') + '</select>'
    + '<button class="btn btn-outline btn-sm" onclick="twAlWhatsApp()">📲 WhatsApp summary</button><button class="btn btn-outline btn-sm" onclick="twAlExcel()">📊 Excel</button>'
    + (admin ? '<button class="btn btn-outline btn-sm" onclick="twAlSettings()">⚙ Reminder settings</button>' : '') + '</div></div>'
    + '<div class="tal-tiles">' + tiles.map(function (t) { return '<div class="tal-tile' + (S.tile === t[0] ? ' on' : '') + '" style="border-left-color:' + t[2] + '" onclick="__twAl.tile=__twAl.tile===\'' + t[0] + '\'?\'\':\'' + t[0] + '\';__twAl.kind=\'\';renderAlertsCentre()"><b style="color:' + t[2] + '">' + cnt[t[0]] + '</b><span>' + t[1] + '</span></div>'; }).join('') + '</div>'
    + '<div class="tal-chips"><span class="tal-chip' + (!S.kind ? ' on' : '') + '" onclick="__twAl.kind=\'\';renderAlertsCentre()">All</span>' + Object.keys(kinds).sort().map(function (k) { return '<span class="tal-chip' + (S.kind === k ? ' on' : '') + '" onclick="__twAl.kind=\'' + k + '\';renderAlertsCentre()">' + (TW_AL_KINDS[k] || '') + ' ' + twEsc(k) + ' (' + kinds[k] + ')</span>'; }).join('') + '</div>';
  if (!S.tile) {
    var apps = shown.filter(function (i) { return i.app; }), rest = shown.filter(function (i) { return !i.app; });
    var recent = mine.filter(function (i) { return i.done && (!S.kind || i.kind === S.kind); });
    if (apps.length) h += '<div class="tal-sec">🟣 Applications waiting (' + apps.length + ')</div>' + apps.map(twAlRow).join('');
    h += '<div class="tal-sec">Needs attention (' + rest.length + ')</div>' + (rest.length ? rest.map(twAlRow).join('') : '<div class="empty">Nothing needs attention ✓</div>');
    if (recent.length) h += '<div class="tal-sec">✅ Received / completed in the last 7 days</div>' + recent.map(twAlRow).join('');
  } else h += shown.length ? shown.map(twAlRow).join('') : '<div class="empty">Nothing here ✓</div>';
  host.innerHTML = h;
  twAlBadge(all);
}
function twAlBadge(all) {
  all = all || twAlertItems();
  var n = all.filter(function (i) { return !i.ack && !i.done && (i.sev === 'overdue' || i.sev === 'urgent'); }).length;
  var nav = document.querySelector('.nav-item[data-page="due"]'); if (!nav) return;
  var b = nav.querySelector('.tw-unread'); if (!b) { b = document.createElement('span'); b.className = 'tw-unread'; b.style.marginLeft = 'auto'; nav.appendChild(b); }
  b.textContent = n; b.style.display = n ? '' : 'none';
}
function twAlText() {
  var it = twAlertItems().filter(function (i) { return !i.ack && !i.done; }), lines = ['*TugWatch — alerts ' + fmtDate(today()) + '*'];
  var sec = function (t, a) { if (!a.length) return; lines.push('', '*' + t + '*'); a.slice(0, 30).forEach(function (i) { lines.push('• ' + i.what + ' — ' + i.who + (i.app ? ' (' + i.note + ')' : i.days != null ? ' (' + (i.days < 0 ? Math.abs(i.days) + 'd overdue' : i.days === 0 ? 'today' : 'in ' + i.days + 'd') + ')' : '')); }); };
  var byDays = function (a, b) { return a.days - b.days; };
  sec('🟠 Expiring in the next 30 days', it.filter(function (i) { return twIsExpiry(i) && i.days >= 0 && i.days <= 30; }).sort(byDays));
  sec('🔴 Already expired', it.filter(function (i) { return twIsExpiry(i) && i.days < 0; }).sort(function (a, b) { return b.days - a.days; }));
  sec('🟣 Applications waiting', it.filter(function (i) { return i.app; }));
  sec('❗ Missing documents', it.filter(function (i) { return i.kind === 'Missing document'; }));
  var oth = it.filter(function (i) { return !twIsExpiry(i) && !i.app && i.kind !== 'Missing document' && (i.sev === 'overdue' || i.sev === 'urgent'); });
  if (oth.length) { lines.push('', '*⛽ Fuel log & other checks* (' + oth.length + ')'); oth.slice(0, 10).forEach(function (i) { lines.push('• ' + i.what + ' — ' + i.who); }); if (oth.length > 10) lines.push('• … and ' + (oth.length - 10) + ' more — open Alerts'); }
  if (lines.length === 1) lines.push('Nothing needs attention ✓');
  return lines.join('\n');
}
function twAlWhatsApp() { window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(twAlText()), '_blank'); }
function twAlExcel() {
  var it = twAlertItems();
  twExcelDownload([{ name: 'Alerts', rows: [['Status', 'Type', 'What', 'Vessel / who', 'Date', 'Days', 'Note', 'Snoozed / handled']].concat(it.map(function (i) {
    return [i.done ? 'Done' : i.app ? 'Waiting' : i.sev, i.kind, i.what, i.who, i.date || '', i.days == null ? '' : i.days, i.note || '', i.ack ? (i.ack.until === 'done' ? 'handled' : 'till ' + i.ack.until) + ' by ' + (i.ack.by || '') + (i.ack.reason ? ' — ' + i.ack.reason : '') : ''];
  })) }], 'TugWatch_Alerts_' + today());
}
function twAlSettings() {
  var c = twAlCfg(), old = document.getElementById('tw-al-cfg'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-al-cfg'; m.className = 'overlay on'; m.style.zIndex = 10075;
  m.innerHTML = '<div class="modal" style="max-width:480px"><div class="modal-title">⚙ Reminder settings</div><div class="modal-sub">For everyone in TugWatch.</div>'
    + '<div class="fg"><label class="fl">Remind in the 🔔 bell this many days before an expiry</label><input class="fi" id="tal-steps" data-nocaps value="' + c.steps.join(', ') + '"><div style="font-size:11px;color:var(--t3)">0 = on the day. After expiry: every 7 days until renewed or snoozed.</div></div>'
    + '<div class="fg"><label class="fl">Chase an application (NDC / port clearance / voyage permission / survey) not received after (days)</label><input class="fi" id="tal-follow" inputmode="numeric" value="' + c.follow + '"></div>'
    + '<div class="fg"><label class="fl">Show expiries this far ahead (days)</label><input class="fi" id="tal-ahead" inputmode="numeric" value="' + c.ahead + '"></div>'
    + '<div class="fg"><label class="fl">Show an open deficiency after (days)</label><input class="fi" id="tal-def" inputmode="numeric" value="' + c.defDays + '"></div>'
    + '<label style="display:flex;gap:8px;align-items:center;font-size:13px"><input type="checkbox" id="tal-bell"' + (c.bell ? ' checked' : '') + '> Post step reminders in the 🔔 bell</label>'
    + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-al-cfg\').remove()">Cancel</button><button class="btn btn-primary" id="tal-ok">Save</button></div></div>';
  document.body.appendChild(m);
  document.getElementById('tal-ok').onclick = function () {
    var steps = document.getElementById('tal-steps').value.split(/[^0-9]+/).filter(Boolean).map(Number).filter(function (n) { return n >= 0 && n <= 365; }).sort(function (a, b) { return b - a; });
    DB.masterConfig = DB.masterConfig || {};
    DB.masterConfig.alertCfg = { steps: steps.length ? steps : c.steps, follow: Math.max(1, +document.getElementById('tal-follow').value || 3), ahead: Math.min(365, Math.max(7, +document.getElementById('tal-ahead').value || 60)), defDays: Math.max(1, +document.getElementById('tal-def').value || 14), bell: document.getElementById('tal-bell').checked };
    saveDB(); try { TWSync.syncNow(['masterConfig']); } catch (e) {}
    m.remove(); renderAlertsCentre(); toast('Reminder settings saved ✓', 'var(--ok)');
  };
}
Object.assign(window, { renderAlertsCentre: renderAlertsCentre, twAlSnooze: twAlSnooze, twAlUnsnooze: twAlUnsnooze, twAlWhatsApp: twAlWhatsApp, twAlExcel: twAlExcel, twAlSettings: twAlSettings, twAlBadge: twAlBadge });
/* the old “Due & overdue” menu item becomes “Alerts” */
(function () {
  if (typeof PAGE_TITLES !== 'undefined') PAGE_TITLES.due = 'Alerts';
  if (typeof PAGE_HOOKS !== 'undefined') PAGE_HOOKS.due = 'renderAlertsCentre';
  window.renderDuePage = renderAlertsCentre; try { renderDuePage = renderAlertsCentre; } catch (e) {}
  window.twDueBadge = function () { twAlBadge(); }; try { twDueBadge = window.twDueBadge; } catch (e) {}
  var rename = function () {
    var n = document.querySelector('.nav-item[data-page="due"]'); if (!n) return;
    [].forEach.call(n.childNodes, function (c) { if (c.nodeType === 3 && /Due/.test(c.nodeValue)) c.nodeValue = 'Alerts'; });
    var ic = n.querySelector('span'); if (ic && /⏰/.test(ic.textContent)) ic.textContent = '🔔';
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(rename, 50); }); else setTimeout(rename, 50);
})();

/* ───────────── 5. Step reminders in the bell ───────────── */
function twAlStepRun() {
  if (!window.CU || typeof _cloudHydrated !== 'undefined' && !_cloudHydrated) return;
  var c = twAlCfg(); if (!c.bell) return;
  DB.alertLog = (DB.alertLog || []).filter(Boolean);
  var sent = {}; DB.alertLog.forEach(function (x) { sent[x.id] = 1; });
  var first = !DB.alertLog.length, fresh = [], now = new Date().toISOString();
  twAlertItems().forEach(function (it) {
    if (it.done || it.ack) return;
    var step = null;
    if (it.app) { if (it.sev === 'urgent' || it.sev === 'overdue') step = 'chase' + Math.floor(-(it.days || 0) / Math.max(1, c.follow)); }
    else if (it.kind === 'Missing document') step = 'missing';
    else if (it.days != null) {
      if (it.days < 0) step = 'over' + Math.floor(-it.days / 7);
      else { var s = c.steps.filter(function (x) { return x >= it.days; }).sort(function (a, b) { return a - b; })[0]; if (s != null) step = 'd' + s; }
    }
    if (step == null) return;
    var id = 'al_' + twAlHash(it.key + '|' + step);
    if (sent[id]) return; sent[id] = 1;
    DB.alertLog.push({ id: id, at: now });
    if (first || it.kind === 'Missing document' && step === 'missing' && first) return;
    var when = it.app ? it.note : it.days < 0 ? Math.abs(it.days) + ' days overdue' : it.days === 0 ? 'TODAY' : 'in ' + it.days + ' days';
    fresh.push({ id: id, msg: it.icon + ' ' + it.what + ' — ' + it.who + ' (' + when + ')', type: it.sev === 'overdue' ? 'error' : 'warning', targetRole: 'all', ts: new Date().toLocaleString('en-IN'), read: false, alert: it.key });
  });
  /* keep the log small: forget entries older than 400 days */
  var cut = new Date(Date.now() - 400 * 864e5).toISOString(); DB.alertLog = DB.alertLog.filter(function (x) { return x.at > cut; });
  if (fresh.length) {
    DB.notifications = DB.notifications || [];
    var have = {}; DB.notifications.forEach(function (n) { if (n) have[n.id] = 1; });
    fresh.forEach(function (n) { if (!have[n.id]) DB.notifications.unshift(n); });
    try { updateNotifBadge(); } catch (e) {}
    toast('🔔 ' + fresh.length + ' new reminder' + (fresh.length > 1 ? 's' : '') + ' — see Alerts', 'var(--warn)');
  }
  saveDB();
}
window.twAlStepRun = twAlStepRun;
(function () {
  var tick = function () {
    try {
      if (!window.CU || typeof _cloudHydrated !== 'undefined' && !_cloudHydrated) return;
      var k = 'tw-al-run', last = +(localStorage.getItem(k) || 0);
      if (Date.now() - last > 3 * 3600e3) { localStorage.setItem(k, String(Date.now())); twAlStepRun(); }
      twAlBadge();
      var on = document.querySelector('.page.on'); if (on && on.id === 'p-due' && !document.querySelector('#tw-al-sn,#tw-al-cfg')) { /* keep it fresh while open */ }
    } catch (e) { console.warn('alerts', e); }
  };
  setTimeout(tick, 8000); setInterval(tick, 10 * 60 * 1000);
})();

/* ───────────── 6. Tables: vessel names and dates stay on one line ───────────── */
(function () {
  var st = document.createElement('style'); st.textContent = 'td.tw-nw,th.tw-nw{white-space:nowrap!important}'; document.head.appendChild(st);
  var RX = /^(VESSEL|VESSELS|ISSUED|ISSUE DATE|EXPIRES|EXPIRY|EXPIRY DATE|DATE|DUE|DUE DATE|VALID TILL|APPLIED ON|SAILING|NEXT DUE)$/i;
  var busy = false;
  var mark = function () {
    busy = false;
    var page = document.querySelector('.page.on'); if (!page) return;
    page.querySelectorAll('table').forEach(function (t) {
      var hr = t.tHead && t.tHead.rows[0]; if (!hr) return;
      var cols = []; [].forEach.call(hr.cells, function (c, i) { if (RX.test(c.textContent.replace(/[▲▼↑↓⇅]/g, '').trim())) { cols.push(i); c.classList.add('tw-nw'); } });
      if (!cols.length) return;
      [].forEach.call(t.tBodies, function (b) { [].forEach.call(b.rows, function (r) { if (r.cells.length !== hr.cells.length) return; cols.forEach(function (i) { var c = r.cells[i]; if (c && !c.classList.contains('tw-nw') && c.textContent.trim().length <= 28) c.classList.add('tw-nw'); }); }); });
    });
  };
  var start = function () {
    var root = document.getElementById('content') || document.querySelector('.main') || document.body;
    new MutationObserver(function () { if (!busy) { busy = true; setTimeout(mark, 120); } }).observe(root, { childList: true, subtree: true });
    mark();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

/* ───────────── 7. “Not applicable” for any required document (inland vessels etc.) ───────────── */
(function () {
  if (typeof twFolderStatus === 'function') {
    var ofs = twFolderStatus;
    twFolderStatus = window.twFolderStatus = function (v, cat) { if (v && v.critNA && v.critNA[cat]) return { s: 'na' }; return ofs.apply(this, arguments); };
  }
  if (typeof tvxRender !== 'function') return;
  var o = tvxRender;
  tvxRender = window.tvxRender = function () {
    var r = o.apply(this, arguments);
    try {
      var host = document.getElementById('vault-content'), X = window.__tvx; if (!host || !X || !X.v) return r;
      var v = (DB.vessels || []).filter(function (x) { return x && x.id === X.v; })[0]; if (!v) return r;
      var req = {}; TVX_FOLDERS.forEach(function (f) { if (f[3] && !twIsCrit(f[0])) req[f[0]] = f[2]; });
      host.querySelectorAll('.tvx-f[data-cat]').forEach(function (el) {
        var c = el.getAttribute('data-cat'); if (!req[c] || !(v.critNA && v.critNA[c])) return;
        el.classList.add('tvx-na'); var ct = el.querySelector('.ct'); if (ct) { ct.className = 'ct na'; ct.textContent = 'N/A'; ct.title = 'Not applicable to this vessel'; }
      });
      var cat = X.f && X.f[X.v], hd = host.querySelector('#tvx-main .tvx-hd');
      if (!X.q && req[cat] && hd && !hd.querySelector('.tvx-na-btn')) {
        var na = !!(v.critNA && v.critNA[cat]);
        hd.insertAdjacentHTML('beforeend', '<button class="tvx-btn tvx-na-btn" onclick="twCritToggleNA(\'' + v.id + '\',\'' + cat + '\')" title="' + (na ? 'Ask for this document again' : 'This vessel does not need this document') + '">' + (na ? '↩ Needed again' : '🚫 Not applicable') + '</button>');
        if (na) { var m = host.querySelector('#tvx-main .tvx-empty b'); if (m) m.textContent = 'Marked not applicable for ' + v.name; }
      }
    } catch (e) {}
    return r;
  };
})();
function twAlNA(vid) {
  var v = (DB.vessels || []).filter(function (x) { return x && x.id === vid; })[0]; if (!v) return;
  var old = document.getElementById('tw-al-na'); if (old) old.remove();
  var rows = TVX_FOLDERS.filter(function (f) { return f[3]; }).map(function (f) {
    var s = (v.critNA && v.critNA[f[0]]) ? 'na' : twFolderStatus(v, f[0]).s;
    if (s !== 'miss' && s !== 'na') return '';
    return '<label style="display:flex;gap:10px;align-items:center;padding:8px 10px;border:1px solid var(--b1);border-radius:10px;margin-bottom:6px;cursor:pointer"><input type="checkbox" data-k="' + f[0] + '"' + (s === 'na' ? ' checked' : '') + ' style="width:18px;height:18px;accent-color:#dc2626"><span style="font-size:16px">' + f[1] + '</span><b style="font-size:13px;flex:1">' + twEsc(f[2]) + '</b><small style="color:var(--t3)">' + (s === 'na' ? 'not applicable' : 'missing') + '</small></label>';
  }).join('');
  var m = document.createElement('div'); m.id = 'tw-al-na'; m.className = 'overlay on'; m.style.zIndex = 10075;
  m.innerHTML = '<div class="modal" style="max-width:460px"><div class="modal-title">🚫 Not applicable — ' + twEsc(v.name) + '</div><div class="modal-sub">Tick the documents this vessel does not need (e.g. inland vessel). They stop showing as missing — in Alerts, the Vault, the Critical list and the daily email. Untick to ask for them again.</div>'
    + (rows || '<div class="empty">Nothing missing ✓</div>')
    + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-al-na\').remove()">Cancel</button><button class="btn btn-primary" id="tw-al-na-ok">Save</button></div></div>';
  document.body.appendChild(m);
  document.getElementById('tw-al-na-ok').onclick = function () {
    v.critNA = v.critNA || {}; var ch = [];
    m.querySelectorAll('input[data-k]').forEach(function (cb) { var k = cb.getAttribute('data-k'), was = !!v.critNA[k]; if (cb.checked) v.critNA[k] = true; else delete v.critNA[k]; if (was !== cb.checked) ch.push((cb.checked ? 'N/A: ' : 'needed again: ') + (TVX_FOLDERS.filter(function (f) { return f[0] === k; })[0] || [0, 0, k])[2]); });
    saveDB(); try { TWSync.syncNow(['vessels']); } catch (e) {}
    if (ch.length) audit('Documents for ' + v.name + ' — ' + ch.join(', '), 'var(--t3)');
    m.remove(); renderAlertsCentre(); toast('Saved ✓', 'var(--ok)');
  };
}
window.twAlNA = twAlNA;
(function () {
  var orow = twAlRow;
  twAlRow = function (it) {
    var h = orow(it);
    if (it.kind === 'Missing document' && it.vid) h = h.replace('<div class="tal-act">', '<div class="tal-act"><button class="btn btn-outline btn-sm" onclick="twAlNA(\'' + it.vid + '\')" title="This vessel does not need some of these">🚫 Not applicable…</button>');
    return h;
  };
})();
