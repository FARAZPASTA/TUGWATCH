/* ═══════════════════════════════════════════════════════════════════════
   9.99.8 — Arriving crew: keep a record of someone joining on a later date
   (e.g. a new engineer arriving on 1 January by train). They are not on
   board lists until they arrive; the office is reminded the day before and
   on the day, and a crew-transfer trip can be planned for the pickup.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function addD(d, n) { var x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); }
  function fd(d) { try { return fmtDate(d); } catch (e) { return d; } }
  function vn(id) { try { return vname(id); } catch (e) { return id || ''; } }
  function arr() { return (DB.crew || []).filter(function (c) { return c && c.arriving; }); }
  function save() { try { saveDB(); } catch (e) {} try { if (typeof syncCollectionToCloud === 'function') syncCollectionToCloud('crew'); } catch (e) {} }
  window.twCrewArriving = arr;

  window.twCrewArrive = function (id) {
    var c = id ? (DB.crew || []).filter(function (x) { return x && x.id === id; })[0] || {} : {}, o = $i('tw-carr'); if (o) o.remove();
    var vs = (DB.vessels || []).filter(Boolean).map(function (v) { return '<option value="' + E(v.id) + '"' + (v.id === c.vessel ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('');
    var ranks = {}; (DB.crew || []).forEach(function (x) { if (x && x.role) ranks[x.role] = 1; });
    var f = function (l, i, w) { return '<div class="fg" style="margin:0' + (w ? ';grid-column:1/-1' : '') + '"><label class="fl">' + l + '</label>' + i + '</div>'; };
    var m = document.createElement('div'); m.id = 'tw-carr'; m.className = 'overlay on'; m.style.zIndex = 10070;
    m.innerHTML = '<div class="modal" style="max-width:620px"><div class="modal-title">🧳 ' + (id ? 'Arriving crew member' : 'Crew member arriving') + '</div><div class="modal-sub">Kept on record now; counted on board only from the day they arrive. You get a reminder the day before and on the day.</div>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px">'
      + f('Name *', '<input class="fi" id="ca-name" value="' + E(c.name || '') + '">') + f('Rank *', '<input class="fi" id="ca-role" list="ca-ranks" value="' + E(c.role || '') + '"><datalist id="ca-ranks">' + Object.keys(ranks).map(function (r) { return '<option value="' + E(r) + '">'; }).join('') + '</datalist>')
      + f('Joining vessel *', '<select class="fi" id="ca-v"><option value="">— choose —</option>' + vs + '</select>') + f('Mobile', '<input class="fi" id="ca-mob" value="' + E(c.mob || '') + '">')
      + f('Arrival date *', '<input class="fi" type="date" id="ca-d" value="' + E(c.arrDate || '') + '">') + f('Arrival time', '<input class="fi" type="time" id="ca-t" value="' + E(c.arrTime || '') + '">')
      + f('Coming by', '<select class="fi" id="ca-mode">' + ['Train', 'Flight', 'Bus', 'Road / car', 'Other'].map(function (x) { return '<option' + (x === c.arrMode ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>') + f('Train / flight no.', '<input class="fi" id="ca-no" value="' + E(c.arrNo || '') + '" placeholder="e.g. 19116 Sayajinagari">')
      + f('Coming from', '<input class="fi" id="ca-from" value="' + E(c.arrFrom || '') + '" placeholder="e.g. Mumbai">') + f('Pickup point', '<input class="fi" id="ca-pick" value="' + E(c.arrPick || '') + '" placeholder="e.g. Gandhidham station">')
      + f('Note', '<input class="fi" id="ca-note" value="' + E(c.arrNote || '') + '" placeholder="e.g. relieving 2nd engineer, hotel booked">', 1) + '</div>'
      + (id ? '' : '<label style="display:flex;gap:6px;align-items:center;font-size:13px;margin-top:10px"><input type="checkbox" id="ca-trip"> Plan a crew-transfer trip to the vessel on the arrival day (📅 Trip Register)</label>')
      + '<div class="modal-footer">' + (id ? '<button class="btn btn-ghost" style="color:#b91c1c;margin-right:auto" onclick="twCrewArrCancel(\'' + E(id) + '\')">Not coming</button>' : '') + '<button class="btn btn-ghost" onclick="document.getElementById(\'tw-carr\').remove()">Close</button><button class="btn btn-primary" onclick="twCrewArrSave(\'' + E(id || '') + '\')">💾 Save</button></div></div>';
    document.body.appendChild(m);
  };
  window.twCrewArrSave = function (id) {
    var g = function (k) { return (($i(k) || {}).value || '').trim(); }, name = g('ca-name'), role = g('ca-role'), vid = g('ca-v'), d = g('ca-d');
    if (!name || !role || !vid || !d) return uiAlert('Fill in the name, rank, vessel and arrival date.');
    DB.crew = DB.crew || [];
    var c = id ? DB.crew.filter(function (x) { return x && x.id === id; })[0] : null;
    if (!c) { c = { id: typeof uid === 'function' ? uid() : '_' + Math.random().toString(36).slice(2, 9), createdAt: Date.now(), createdBy: (window.CU && CU.name) || '' }; DB.crew.push(c); }
    Object.assign(c, { name: name, role: role, vessel: vid, mob: g('ca-mob') || c.mob || '', arriving: 1, arrDate: d, arrTime: g('ca-t'), arrMode: g('ca-mode'), arrNo: g('ca-no'), arrFrom: g('ca-from'), arrPick: g('ca-pick'), arrNote: g('ca-note'), son: d });
    if (!id && ($i('ca-trip') || {}).checked) {
      if (!Array.isArray(DB.tripRegister)) DB.tripRegister = (DB.tripRegister && typeof DB.tripRegister === 'object' ? Object.keys(DB.tripRegister).map(function (q) { return DB.tripRegister[q]; }).filter(Boolean) : []);
      DB.tripRegister.push({ id: '_' + Math.random().toString(36).slice(2, 9), vid: '', date: d, start: g('ca-t'), location: g('ca-pick'), purpose: 'Crew transfer', crewT: 1, crewRoute: 'Jetty → vessel', ship: vn(vid), agent: '', plan: 1, crewName: name, remarks: 'Joining crew: ' + name + ' (' + role + ')', by: String((window.CU && CU.username) || '').toUpperCase(), byName: (window.CU && CU.name) || '', at: Date.now(), src: 'arriving-crew' });
      try { TWSync.syncNow(['tripRegister']); } catch (e) {}
    }
    save(); try { audit('🧳 ' + name + ' (' + role + ') arriving ' + fd(d) + ' to join ' + vn(vid), 'var(--accent)'); } catch (e) {}
    $i('tw-carr').remove(); toast('🧳 Saved — ' + name + ' arriving ' + fd(d), 'var(--ok)'); paint(); try { renderCrew(); } catch (e) {}
  };
  window.twCrewArrived = function (id) {
    var c = (DB.crew || []).filter(function (x) { return x && x.id === id; })[0]; if (!c) return;
    c.arriving = 0; c.arrived = td(); c.son = td();
    save(); try { audit('🧳 ' + c.name + ' arrived and signed on ' + vn(c.vessel), 'var(--ok)'); } catch (e) {}
    toast('✓ ' + c.name + ' signed on ' + vn(c.vessel), 'var(--ok)'); paint(); try { renderCrew(); } catch (e) {}
  };
  window.twCrewArrCancel = function (id) {
    var c = (DB.crew || []).filter(function (x) { return x && x.id === id; })[0]; if (!c) return;
    if (!confirm(c.name + ' is not coming — remove this arrival record?')) return;
    DB.crew = DB.crew.filter(function (x) { return x !== c; }); save(); try { audit('🧳 Arrival of ' + c.name + ' cancelled', 'var(--warn)'); } catch (e) {}
    var m = $i('tw-carr'); if (m) m.remove(); paint(); try { renderCrew(); } catch (e) {}
  };

  /* panel on the Crew page */
  function paint() {
    var pg = $i('p-crew'); if (!pg || !pg.classList.contains('on')) return;
    var hd = pg.querySelector('.page-hdr > div:last-child'); if (hd && !$i('tw-carr-btn')) hd.insertAdjacentHTML('afterbegin', '<button class="btn btn-primary btn-sm" id="tw-carr-btn" onclick="twCrewArrive()">🧳 Crew arriving</button>');
    var L = arr().sort(function (a, b) { return a.arrDate < b.arrDate ? -1 : 1; }), box = $i('tw-carr-list');
    if (!L.length) { if (box) box.remove(); return; }
    var h = '<div style="font-weight:800;font-size:13px;margin-bottom:6px">🧳 Arriving crew (' + L.length + ')</div>' + L.map(function (c) {
      var dd = Math.round((new Date(c.arrDate + 'T12:00:00') - new Date(td() + 'T12:00:00')) / 864e5), when = dd < 0 ? '<b style="color:#b91c1c">' + (-dd) + ' day' + (dd < -1 ? 's' : '') + ' late — arrived?</b>' : dd === 0 ? '<b style="color:#c2410c">today</b>' : dd === 1 ? '<b style="color:#c2410c">tomorrow</b>' : 'in ' + dd + ' days';
      return '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;border-top:1px solid var(--b1);padding:6px 0;font-size:12.5px"><span style="flex:1;min-width:220px"><b>' + E(c.name) + '</b> · ' + E(c.role) + ' → <b>' + E(vn(c.vessel)) + '</b><br><span style="color:var(--t3)">' + fd(c.arrDate) + (c.arrTime ? ' ' + E(c.arrTime) : '') + ' (' + when + ') · ' + E([c.arrMode, c.arrNo, c.arrFrom && 'from ' + c.arrFrom, c.arrPick && 'pickup ' + c.arrPick].filter(Boolean).join(' · ')) + (c.arrNote ? ' · ' + E(c.arrNote) : '') + '</span></span>'
        + (c.mob ? '<a class="btn btn-ghost btn-sm" href="tel:' + E(String(c.mob).replace(/[^\d+]/g, '')) + '">📞</a>' : '') + '<button class="btn btn-ghost btn-sm" onclick="twCrewArrive(\'' + E(c.id) + '\')">Edit</button>' + (dd <= 0 ? '<button class="btn btn-primary btn-sm" onclick="twCrewArrived(\'' + E(c.id) + '\')">✓ Arrived — sign on</button>' : '') + '</div>';
    }).join('');
    if (!box) { var g = $i('crew-grid'); if (!g) return; g.insertAdjacentHTML('beforebegin', '<div id="tw-carr-list" class="card" style="padding:10px 12px;margin-bottom:12px;border-left:4px solid #2563eb"></div>'); box = $i('tw-carr-list'); }
    if (box.__h !== h) { box.innerHTML = h; box.__h = h; }
  }
  setInterval(paint, 1500);
  /* the crew card shows “arriving” instead of a sign-on */
  setInterval(function () {
    var g = $i('crew-grid'); if (!g || !g.offsetParent) return;
    [].forEach.call(g.querySelectorAll('.crew-card'), function (card) {
      if (card.__arr) return; card.__arr = 1;
      var ch = card.querySelector('[data-id]'), id = ch && ch.getAttribute('data-id'), c = (DB.crew || []).filter(function (x, i) { return x && (x.id || String(i)) === id; })[0];
      if (c && c.arriving) card.querySelector('.crew-role').insertAdjacentHTML('afterend', '<div style="margin:3px 0"><span class="tr-bd" style="background:#2563eb;color:#fff;padding:2px 7px;border-radius:9px;font-size:11px;font-weight:700">🧳 Arriving ' + fd(c.arrDate) + '</span></div>');
    });
  }, 1500);

  /* reminders: the day before and on the day */
  function wrapAlerts() {
    var o = window.twAlertItems; if (typeof o !== 'function' || o.__carr) return;
    var w = function () {
      var list = o.apply(this, arguments) || [];
      try { var t = td(); arr().forEach(function (c) { if (c.arrDate > addD(t, 1)) return; var dd = c.arrDate === t ? 'today' : c.arrDate > t ? 'tomorrow' : 'on ' + fd(c.arrDate) + ' — not marked arrived'; list.push({ key: 'carr|' + c.id + '|' + c.arrDate, kind: 'Maintenance', icon: '🧳', who: c.name, vid: c.vessel, page: 'crew', sev: c.arrDate < t ? 'overdue' : 'soon', date: c.arrDate, days: null, what: c.name + ' (' + c.role + ') arriving ' + dd + ' for ' + vn(c.vessel), note: [c.arrMode, c.arrNo, c.arrTime, c.arrPick && 'pickup ' + c.arrPick].filter(Boolean).join(' · ') }); }); } catch (e) {}
      return list;
    };
    w.__carr = 1; Object.keys(o).forEach(function (k) { w[k] = o[k]; }); window.twAlertItems = w; try { eval('twAlertItems = window.twAlertItems'); } catch (e) {}
  }
  wrapAlerts(); setTimeout(wrapAlerts, 1500);
})();
