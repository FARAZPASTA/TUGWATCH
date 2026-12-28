/* ═══════════════════════════════════════════════════════════════════════
   9.89 — Alerts plus
   1  · "Open" on every alert goes to the exact record (certificate,
        vessel insurance, crew document, vehicle, NDC / port clearance /
        voyage permission / survey, deficiency, maintenance, work file).
   16 · Shorter list: "📌 Needs you today" pinned on top, everything else
        grouped by vessel (one line per vessel, tap to open the group).
   3  · New fuel-log check: engines ran but nothing says what for (no job,
        no ship assisted, no trip or port call that day).
   15 · Fuel-log reminders: yesterday's log not in by 10:00 → the person who
        usually enters it gets a phone notification; still missing two hours
        later → the Master and Admins.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function J(s) { return String(s == null ? '' : s).replace(/[^A-Za-z0-9_\-|.:]/g, ''); }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function addD(d, n) { return new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
  function vn(id) { try { return vname(id); } catch (e) { return id; } }
  function vidByName(n) { var v = (DB.vessels || []).filter(function (x) { return x && x.name === n; })[0]; return v ? v.id : ''; }
  function idxOf(col, id) { var a = DB[col] || [], i = -1; a.forEach(function (x, k) { if (x && x.id === id) i = k; }); return i; }

  /* ═════════════ 1 · Open → the exact record ═════════════ */
  function openFor(it) {
    if (it.open) return it.open;
    var s = it.src;
    if (s && s.col) {
      if (s.col === 'certs') return "go('certificates');setTimeout(function(){openEdit('cert','" + J(s.id) + "')},350)";
      if (s.col === 'vessels') return "go('vessels');setTimeout(function(){openEdit('vessel','" + J(s.id) + "')},350)";
      if (s.col === 'crew') return "go('crew');setTimeout(function(){openEdit('crew','" + J(s.id) + "')},350)";
      if (s.col === 'vehicles') { var vi = idxOf('vehicles', s.id); if (vi >= 0) return "go('vehicles');setTimeout(function(){try{editVehicle(" + vi + ")}catch(e){}},350)"; }
    }
    if (it.rec && it.rec.id && it.page && typeof TW_REGISTERS !== 'undefined' && TW_REGISTERS[it.page]) return "go('" + J(it.page) + "');setTimeout(function(){twRegEdit('" + J(it.page) + "','" + J(it.rec.id) + "')},350)";
    var vid = it.vid || vidByName(String(it.who || '').split(' · ').pop());
    if (it.kind === 'Certificate' || it.kind === 'Endorsement') {
      var nm = String(it.what || '').replace(/ expires$/, '').replace(/ — annual endorsement.*$/, '').replace(/ — renewal applied.*$/, '');
      var c = (DB.certs || []).filter(function (x) { return x && x.vessel === vid && x.name === nm; })[0];
      if (c) return "go('certificates');setTimeout(function(){openEdit('cert','" + J(c.id) + "')},350)";
    }
    if (it.kind === 'Insurance' && vid) return "go('vessels');setTimeout(function(){openEdit('vessel','" + J(vid) + "')},350)";
    if (it.kind === 'Crew') {
      var cn = String(it.who || '').split(' · ')[0], m = (DB.crew || []).filter(function (x) { return x && x.name === cn; })[0];
      if (m) return "go('crew');setTimeout(function(){openEdit('crew','" + J(m.id) + "')},350)";
    }
    if (it.kind === 'Survey') {
      var sv = (DB.surveyApplications || []).filter(function (r) { return r && r.vessel === vid && r.surveyDate === it.date; })[0];
      if (sv) return "go('survey-applied');setTimeout(function(){twRegEdit('survey-applied','" + J(sv.id) + "')},350)";
    }
    if (it.kind === 'Deficiency') {
      var txt = String(it.what || '').replace(/^(Critical|Open) deficiency: /, '');
      var d = (DB.defs || []).filter(function (x) { return x && x.vessel === vid && String(x.desc || '').slice(0, 80) === txt; })[0];
      if (d) return "go('deficiency');setTimeout(function(){openEdit('def','" + J(d.id) + "')},350)";
    }
    if (it.kind === 'Maintenance') {
      var mt = (DB.maint || []).filter(function (x) { return x && x.vessel === vid && x.next === it.date; })[0];
      if (mt) return "go('maintenance');setTimeout(function(){openEdit('maint','" + J(mt.id) + "')},350)";
    }
    if (/^wf\|/.test(it.key || '') && typeof twWfOpen === 'function') return "go('work-files');setTimeout(function(){twWfOpen('" + J(String(it.key).slice(3)) + "')},350)";
    return '';
  }
  if (typeof twAlertItems === 'function') {
    var oItems = twAlertItems;
    twAlertItems = window.twAlertItems = function () {
      var l = oItems.apply(this, arguments);
      try { l.forEach(function (it) { if (it.kind === 'Missing document') return; var o = openFor(it); if (o) it.open = o; }); } catch (e) { console.warn('alert open', e); }
      return l;
    };
  }

  /* ═════════════ 16 · grouped list ═════════════ */
  if (typeof twAlRow === 'function') {
    var oRow = twAlRow;
    twAlRow = window.twAlRow = function (it) {
      var h = oRow.apply(this, arguments);
      return h.replace('<div class="tal-row ', '<div data-k="' + E(it.key) + '" class="tal-row ');
    };
  }
  function isToday(it) {
    if (it.ack || it.done) return false;
    if (it.sev === 'overdue' || it.chase) return true;
    if (it.app && it.sev === 'overdue') return true;
    if (it.days != null && it.days <= 0 && !it.ren) return true;
    if (it.kind === 'Fuel log' && it.sev === 'urgent') return true;
    return false;
  }
  function groupAlerts() {
    var host = $i('p-due'); if (!host || window.__twAlFlat) return;
    var S = window.__twAl || {}; if (S.tile) return;
    var sec = [].filter.call(host.querySelectorAll('.tal-sec'), function (s) { return /^Needs attention/.test(s.textContent); })[0]; if (!sec || sec.__grp) return;
    var rows = []; var x = sec.nextElementSibling; while (x && x.classList.contains('tal-row')) { rows.push(x); x = x.nextElementSibling; }
    if (rows.length < 6) return;
    sec.__grp = 1;
    var by = {}; (window.__twAlLast || []).forEach(function (i) { by[i.key] = i; });
    var today = [], groups = {}, order = [];
    rows.forEach(function (r) {
      var it = by[r.getAttribute('data-k')] || {};
      if (isToday(it)) { today.push(r); return; }
      var g = it.vid ? vn(it.vid) : String(it.who || 'Other').split(' · ').pop() || 'Other';
      if (it.kind === 'Crew') g = '👷 Crew documents';
      if (it.kind === 'Vehicle') g = '🚗 Vehicles';
      if (!groups[g]) { groups[g] = []; order.push(g); }
      groups[g].push({ r: r, it: it });
    });
    var frag = document.createDocumentFragment();
    var head = document.createElement('div'); head.className = 'tal-sec'; head.innerHTML = '📌 Needs you today (' + today.length + ')';
    frag.appendChild(head);
    if (today.length) today.forEach(function (r) { frag.appendChild(r); }); else { var em = document.createElement('div'); em.className = 'empty'; em.style.padding = '10px'; em.textContent = 'Nothing needs you today ✓'; frag.appendChild(em); }
    var h2 = document.createElement('div'); h2.className = 'tal-sec'; h2.innerHTML = 'Coming up — by vessel (' + (rows.length - today.length) + ') <a href="#" onclick="event.preventDefault();window.__twAlFlat=1;renderAlertsCentre()" style="font-weight:600;text-transform:none;letter-spacing:0;margin-left:8px">show as one list</a>';
    frag.appendChild(h2);
    order.sort(function (a, b) { var ma = Math.min.apply(null, groups[a].map(function (g) { return g.it.days == null ? 999 : g.it.days; })), mb = Math.min.apply(null, groups[b].map(function (g) { return g.it.days == null ? 999 : g.it.days; })); return ma - mb; });
    try { var so = (window.__twAl || {}).sort; if (so === 'late') order.reverse(); else if (so === 'vessel' || so === 'name') order.sort(function (a, b) { return String(a).localeCompare(String(b)); }); } catch (e) {}
    order.forEach(function (g) {
      var L = groups[g], kinds = {}; L.forEach(function (e) { kinds[e.it.kind] = (kinds[e.it.kind] || 0) + 1; });
      var applied = L.filter(function (e) { return e.it.ren && e.it.ren.status === 'applied'; }).length;
      var near = L.map(function (e) { return e.it; }).filter(function (i) { return i.days != null; }).sort(function (a, b) { return a.days - b.days; })[0];
      var d = document.createElement('details'); d.className = 'tal-grp';
      d.innerHTML = '<summary><b>' + E(g) + '</b><span>' + L.length + ' alert' + (L.length > 1 ? 's' : '') + ' · ' + Object.keys(kinds).map(function (k) { return (TW_AL_KINDS[k] || '') + ' ' + kinds[k] + ' ' + E(k.toLowerCase()); }).join(', ') + (applied ? ' · 📝 ' + applied + ' applied' : '') + '</span>' + (near ? '<em>next: ' + E(near.what).slice(0, 60) + ' — ' + (near.days < 0 ? Math.abs(near.days) + ' d overdue' : 'in ' + near.days + ' d') + '</em>' : '') + '</summary>';
      L.forEach(function (e) { d.appendChild(e.r); });
      frag.appendChild(d);
    });
    sec.replaceWith(frag);
  }
  if (typeof renderAlertsCentre === 'function') {
    var oRA = renderAlertsCentre;
    renderAlertsCentre = window.renderAlertsCentre = function () {
      var r = oRA.apply(this, arguments);
      try { groupAlerts(); } catch (e) { console.warn('group alerts', e); }
      try {
        var host = $i('p-due'), sec = host && [].filter.call(host.querySelectorAll('.tal-sec'), function (s) { return /^Needs attention/.test(s.textContent); })[0];
        if (sec && window.__twAlFlat && !sec.querySelector('a')) sec.insertAdjacentHTML('beforeend', ' <a href="#" onclick="event.preventDefault();window.__twAlFlat=0;renderAlertsCentre()" style="font-weight:600;text-transform:none;letter-spacing:0;margin-left:8px">group by vessel</a>');
      } catch (e) {}
      return r;
    };
  }

  /* ═════════════ 3 · ran with no purpose ═════════════ */
  function H() { return DB.hsd || {}; }
  function hrs(v) { try { return twHrs(v); } catch (e) { var m = String(v || '').match(/^(\d+):(\d+)$/); return m ? +m[1] + +m[2] / 60 : +v || 0; } }
  function noJobAlerts() {
    var out = [], cut = addD(td(), -14);
    var trips = {}; (DB.tripRegister || []).forEach(function (t) { if (t && t.vid && t.date) trips[t.vid + '|' + t.date] = 1; });
    var calls = {}; (DB.portCalls || []).forEach(function (r) { if (!r || !r.vessel) return; [r.arrival, r.departure].forEach(function (d) { if (d) calls[r.vessel + '|' + d] = 1; }); });
    var nd = {}; (DB.ndcRecords || []).forEach(function (r) { if (r && r.vessel && r.sailDate) nd[r.vessel + '|' + r.sailDate] = 1; });
    Object.keys(H()).forEach(function (k) {
      var e = H()[k]; if (!e || !e.vessel || !e.date || e.date < cut || !Array.isArray(e.trips)) return;
      var meH = 0, said = false;
      e.trips.forEach(function (t) { if (!t) return; meH += hrs(t.me && t.me.hrs); if (String(t.job || t.status || t.assisted || t.route || t.spt || '').trim()) said = true; });
      if (meH < 1 || said) return;
      var kk = e.vessel + '|' + e.date; if (trips[kk] || calls[kk] || nd[kk]) return;
      var t0 = e.trips.filter(Boolean)[0] || {};
      out.push({ key: 'hsdchk|' + (t0.id || e.date) + '|nojob', kind: 'Fuel log', who: vn(e.vessel), vid: e.vessel, date: e.date, days: null, sev: 'soon', page: 'fuel',
        what: (typeof fmtDate === 'function' ? fmtDate(e.date) : e.date) + ': M/E ran ' + (Math.round(meH * 10) / 10) + ' h but no job, ship or trip is recorded', note: 'add the job / ship assisted, or a Trip Register entry' });
    });
    return out;
  }
  if (typeof twAlertItems === 'function') {
    var oI2 = twAlertItems;
    twAlertItems = window.twAlertItems = function () {
      var l = oI2.apply(this, arguments), seen = {}; l.forEach(function (i) { seen[i.key] = 1; });
      try { noJobAlerts().forEach(function (it) { if (seen[it.key]) return; it.icon = '⛽'; it.ack = typeof twAlAckOf === 'function' ? twAlAckOf(it.key) : null; it.okable = 1; it.open = "twFuelOpen('" + J(it.vid) + "','" + J(it.date) + "','')"; l.push(it); }); } catch (e) {}
      return l;
    };
  }

  /* ═════════════ 15 · fuel-log reminders ═════════════ */
  function rcfg() { DB.masterConfig = DB.masterConfig || {}; var c = DB.masterConfig.fuelRemind = DB.masterConfig.fuelRemind || {}; if (c.on == null) c.on = true; if (!c.hour) c.hour = 10; if (c.esc == null) c.esc = 2; return c; }
  function userOfName(n) {
    n = String(n || '').trim().toUpperCase(); if (!n) return '';
    var a = (DB.accounts || []).filter(function (x) { return x && (String(x.name || '').toUpperCase() === n || String(x.username || '').toUpperCase() === n); })[0];
    return a ? String(a.username).toUpperCase() : '';
  }
  function usualEnterer(vid) {
    var cnt = {}, cut = addD(td(), -21);
    Object.keys(H()).forEach(function (k) { var e = H()[k]; if (!e || e.vessel !== vid || e.date < cut) return; (e.trips || []).forEach(function (t) { var u = userOfName(t && t._by); if (u) cnt[u] = (cnt[u] || 0) + 1; }); });
    var best = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; })[0];
    return best || '';
  }
  function remindTick() {
    if (!window.DB || !window.CU || !/master|admin/i.test(CU.role || '')) return;
    var c = rcfg(); if (!c.on) return;
    var now = new Date(), hr = now.getHours() + now.getMinutes() / 60; if (hr < c.hour) return;
    var y = addD(td(), -1), log = DB.fuelRemindLog = DB.fuelRemindLog && typeof DB.fuelRemindLog === 'object' ? DB.fuelRemindLog : {}, changed = false;
    Object.keys(log).forEach(function (k) { if (k.slice(0, 10) < addD(td(), -10)) { delete log[k]; changed = true; } });
    (DB.vessels || []).filter(Boolean).forEach(function (v) {
      if ((c.skip || []).indexOf(v.id) >= 0) return;
      var used = Object.keys(H()).some(function (k) { var e = H()[k]; return e && e.vessel === v.id && e.date >= addD(td(), -10) && (e.trips || []).length; });
      if (!used) return;
      var have = Object.keys(H()).some(function (k) { var e = H()[k]; return e && e.vessel === v.id && e.date === y && (e.trips || []).length; });
      if (have) return;
      var k = y + '|' + v.id, L = log[k] = log[k] || {};
      if (!L.s1) {
        var who = usualEnterer(v.id); L.s1 = new Date().toISOString(); L.to = who || 'BOSSES'; changed = true;
        try { twNotify(who ? [who] : 'BOSSES', '⛽ Fuel log missing — ' + v.name, 'Yesterday (' + fmtDate(y) + ') is not entered yet. Please send it now.', '/?go=fuel', 'fuelrem-' + k); } catch (e) {}
      } else if (!L.s2 && c.esc >= 0 && (Date.now() - Date.parse(L.s1)) / 36e5 >= c.esc) {
        L.s2 = new Date().toISOString(); changed = true;
        try { twNotify('BOSSES', '⛽ Still no fuel log — ' + v.name, fmtDate(y) + ' is still missing' + (L.to && L.to !== 'BOSSES' ? ' (' + L.to + ' was reminded at ' + new Date(L.s1).toTimeString().slice(0, 5) + ')' : '') + '.', '/?go=fuel', 'fuelrem2-' + k); } catch (e) {}
        try { pushNotification('⛽ Fuel log for ' + v.name + ' on ' + fmtDate(y) + ' is still missing', 'warn', 'all'); } catch (e) {}
      }
    });
    if (changed) { try { saveDB(); } catch (e) {} try { TWSync.syncNow(['fuelRemindLog']); } catch (e) {} }
  }
  setInterval(function () { try { remindTick(); } catch (e) { console.warn('fuel remind', e); } }, 5 * 60 * 1000);
  setTimeout(function () { try { remindTick(); } catch (e) {} }, 20000);
  window.twFuelRemindSettings = function () {
    var c = rcfg(), old = $i('tw-frs'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-frs'; m.className = 'overlay on'; m.style.zIndex = 10070;
    m.innerHTML = '<div class="modal" style="max-width:480px"><div class="modal-title">⏰ Fuel log reminders</div><div class="modal-sub">If a tug’s daily fuel log for yesterday is not in by the time below, the person who usually enters it gets a phone notification. If it is still missing later, the Master and Admins are told.</div>'
      + '<label class="tw-fok-n" style="border:0;padding:0"><input type="checkbox" id="frs-on"' + (c.on ? ' checked' : '') + '> Reminders on</label>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px"><div class="fg"><label class="fl">Remind at</label><select class="fi" id="frs-h">' + [7, 8, 9, 10, 11, 12, 14, 16].map(function (h) { return '<option value="' + h + '"' + (c.hour === h ? ' selected' : '') + '>' + (h < 10 ? '0' : '') + h + ':00</option>'; }).join('') + '</select></div>'
      + '<div class="fg"><label class="fl">Then tell Master / Admins after</label><select class="fi" id="frs-e">' + [[1, '1 hour'], [2, '2 hours'], [4, '4 hours'], [-1, 'never']].map(function (x) { return '<option value="' + x[0] + '"' + (c.esc === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></div></div>'
      + '<div class="fg"><label class="fl">No reminders for</label><div>' + (DB.vessels || []).filter(Boolean).map(function (v) { return '<label style="display:inline-flex;gap:5px;margin:3px 12px 3px 0;font-size:12.5px"><input type="checkbox" class="frs-sk" value="' + E(v.id) + '"' + ((c.skip || []).indexOf(v.id) >= 0 ? ' checked' : '') + '> ' + E(v.name) + '</label>'; }).join('') + '</div></div>'
      + '<div style="font-size:11.5px;color:var(--t3)">Needs TugWatch open on any Master / Admin device, and phone notifications switched on for the people being reminded.</div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-frs\').remove()">Cancel</button><button class="btn btn-primary" id="frs-ok">Save</button></div></div>';
    document.body.appendChild(m);
    $i('frs-ok').onclick = function () { c.on = $i('frs-on').checked; c.hour = +$i('frs-h').value; c.esc = +$i('frs-e').value; c.skip = [].map.call(document.querySelectorAll('.frs-sk:checked'), function (x) { return x.value; }); try { saveDB(); } catch (e) {} m.remove(); toast('Reminders saved ✓', 'var(--ok)'); };
  };
  window.twFuelRemindTick = remindTick;

  var st = document.createElement('style');
  st.textContent = '.tal-grp{border:1px solid var(--b1,#eef0f3);border-radius:12px;margin:0 0 6px;background:var(--bg1,#fff)}.tal-grp>summary{list-style:none;cursor:pointer;padding:10px 14px;display:grid;grid-template-columns:minmax(120px,auto) 1fr;gap:4px 12px;align-items:center}.tal-grp>summary::-webkit-details-marker{display:none}'
    + '.tal-grp>summary b{font-size:13.5px}.tal-grp>summary b::before{content:"▸ ";color:var(--t3)}.tal-grp[open]>summary b::before{content:"▾ "}.tal-grp>summary span{font-size:12px;color:var(--t2)}.tal-grp>summary em{grid-column:2;font-style:normal;font-size:11.5px;color:var(--t3)}'
    + '.tal-grp[open]{padding:0 6px 4px}.tal-grp .tal-row{margin-bottom:5px}@media(max-width:760px){.tal-grp>summary{grid-template-columns:1fr}.tal-grp>summary em{grid-column:1}}';
  document.head.appendChild(st);
})();
