/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.46
   1. Live updates for EVERY section. Access requests, chat, Recycle Bin, signatures, certificate list
      and a few others were read only at sign-in — so a request sent by staff did not reach the Master
      until the page was reloaded. Now they arrive within seconds, with a 🔔 toast for new requests.
   2. 🧯 Safety Equipment register: things on board that expire or need servicing — SCBA cylinders,
      EEBD, flares & smoke signals, line-throwing rockets, extinguishers, CO₂, lifebuoy lights, lifejacket
      lights, liferaft, HRU, EPIRB / SART batteries, medical chest, gas detector, fire hoses …
      Standard list in one click, expiry / next service with colours, ♻ Replaced / serviced (history kept),
      certificate or photo upload, Alerts page + daily email + ticker.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function todayS() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function fd(d) { try { return d ? fmtDate(d) : '—'; } catch (e) { return d || '—'; } }
  function uidX() { return typeof uid === 'function' ? uid() : '_' + Math.random().toString(36).slice(2, 9); }
  function vs() { return (DB.vessels || []).filter(Boolean); }
  function vn(id) { var v = vs().filter(function (x) { return x.id === id; })[0]; return v ? v.name : (id || '—'); }
  function boss() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin')); }
  function addMonths(d, m) { if (!d || !m) return ''; var x = new Date(d + 'T00:00:00'); if (isNaN(x)) return ''; x.setMonth(x.getMonth() + +m); return x.toISOString().slice(0, 10); }
  function daysTo(d) { if (!d) return null; return Math.round((Date.parse(d + 'T00:00:00') - Date.parse(todayS() + 'T00:00:00')) / 864e5); }

  /* ───────────── 1. live updates for every section ───────────── */
  var CORE = 'vessels crew certs maint defs voyages spares bunkerReceipts hsd runningHoursConfig materials requests stockMoves equipMoves partSpecs workOrders purchaseOrders vesselPOs vendors purchases equipChanges companies accounts users dynamicAdmins salaries salary_settings paymentAdvices bankStatements invoices expenses portDues quotations quotationFormats dorEntries orbEntries vtmsLog vtmsDirectory checklistRecords checklistTemplates docSubmissions docCycles drydocks plasticLog classDieselReports portalVault complianceUploads complianceReminders letterFormats incidents crewContracts contractTemplates crewNOK crewMovements exCrew leaveRecords leaveBalance officeStaff prevOfficeStaff hireRequests vehicles visits visitTemplates contactsDir voyageContacts tempMasters drillRecords changeLog log taskList vaultFolders vaultDocs letterheadVault companyVaultLog tides tideCharts tideLocs alertContacts notifications activityLog loginHistory threads signOnLog disabledAdmins adminOverrides adminRequests masterConfig swachhSagar tankDip backups'.split(' ');
  var EXTRA = ['accessRequests', 'chatMessages', 'recentDeletions', 'deleteRequests', 'recycleRequests', 'signatures', 'certCatalog', 'vendorBanks', 'alertAcks', 'crewLists', 'vesselHistory', 'customCycleTemplates', 'alertLog', 'safetyItems', 'hiring', 'salaryRuns', 'ndcRecords', 'portClearances', 'voyagePermissions', 'surveyApplied'];
  var started = false;
  function startLive() {
    if (started || typeof FB_DB === 'undefined' || !FB_DB || typeof TWSync === 'undefined' || !window.CU || !window.DB) return; started = true;
    var cols = {}; EXTRA.forEach(function (c) { cols[c] = 1; });
    Object.keys(DB).forEach(function (c) { var v = DB[c]; if (v && typeof v === 'object' && /^[A-Za-z][A-Za-z0-9_]*$/.test(c)) cols[c] = 1; });
    CORE.forEach(function (c) { delete cols[c]; });
    var seenReq = {}; (DB.accessRequests || []).forEach(function (r) { if (r) seenReq[r.id] = 1; });
    Object.keys(cols).forEach(function (col) {
      try {
        if (DB[col] && JSON.stringify(DB[col]).length > 3 * 1048576) return;
        (window.twFbWatch ? function (c, f) { return twFbWatch(c, f, null, true); } : function (c, f) { return FB_DB.ref('tugwatch/' + c).on('value', f); })(col, function (s) {
          var before = TWSync.hashOf(DB[col]); TWSync.applyIncoming(col, s.val());
          if (TWSync.hashOf(DB[col]) === before) return;
          if (typeof twLiveChanged === 'function') twLiveChanged(col);
          if (col === 'accessRequests') {
            (DB.accessRequests || []).forEach(function (r) {
              if (!r || seenReq[r.id]) return; seenReq[r.id] = 1;
              if (boss() && r.status === 'Pending' && r.user !== String(CU.username || '').toUpperCase()) toast('🔔 New request from ' + (r.name || r.user) + ' — open Approvals', 'var(--accent)');
            });
            try { twReqBadge(); } catch (e) {} try { if ($i('p-approvals') && $i('p-approvals').classList.contains('active')) twRenderApprovals(); } catch (e) {}
          }
          if (col === 'chatMessages') { try { twChatBadge(); } catch (e) {} try { var cp = $i('tw-chat-panel'); var ae = document.activeElement; if ((cp && cp.offsetParent) || ($i('p-chat') && ($i('p-chat').classList.contains('on') || $i('p-chat').classList.contains('active')))) { window.__twChatFocus = !!(ae && ae.id === 'tw-chat-input'); renderChatPage(); } } catch (e) {} }
        });
      } catch (e) { console.warn('live ' + col, e); }
    });
  }
  setInterval(startLive, 3000);

  /* ───────────── 2. safety equipment ───────────── */
  /* [category, item, months until expiry/next service, what the date means] */
  var PRESET = [
    ['Breathing apparatus', 'SCBA set — annual service', 12, 'service'], ['Breathing apparatus', 'SCBA cylinder — hydrostatic test', 60, 'test'], ['Breathing apparatus', 'EEBD (emergency escape set)', 12, 'service'],
    ['Pyrotechnics', 'Rocket parachute flares', 36, 'expiry'], ['Pyrotechnics', 'Hand flares', 36, 'expiry'], ['Pyrotechnics', 'Buoyant smoke signals', 36, 'expiry'], ['Pyrotechnics', 'Line-throwing apparatus rockets', 36, 'expiry'],
    ['Lifebuoys & lifejackets', 'Lifebuoy self-igniting lights (battery)', 36, 'expiry'], ['Lifebuoys & lifejackets', 'Lifebuoy self-activating smoke signal', 36, 'expiry'], ['Lifebuoys & lifejackets', 'Lifejacket lights (battery)', 60, 'expiry'], ['Lifebuoys & lifejackets', 'Lifejackets — inspection', 12, 'service'],
    ['Liferaft', 'Liferaft — annual service', 12, 'service'], ['Liferaft', 'Hydrostatic release unit (HRU)', 24, 'expiry'],
    ['Radio & GMDSS', 'EPIRB battery', 48, 'expiry'], ['Radio & GMDSS', 'EPIRB hydrostatic release', 24, 'expiry'], ['Radio & GMDSS', 'SART battery', 60, 'expiry'], ['Radio & GMDSS', 'Handheld VHF primary batteries', 48, 'expiry'],
    ['Fire fighting', 'Portable fire extinguishers — annual service', 12, 'service'], ['Fire fighting', 'Fire extinguishers — hydrostatic test', 60, 'test'], ['Fire fighting', 'Fixed CO₂ system — annual check', 12, 'service'], ['Fire fighting', 'Fire hoses — pressure test', 12, 'service'], ['Fire fighting', "Fireman's outfit — inspection", 12, 'service'],
    ['Medical & gas', 'Medical chest / first-aid medicines', 12, 'expiry'], ['Medical & gas', 'Portable gas detector — calibration', 6, 'service'], ['Medical & gas', 'Oxygen resuscitator cylinder', 60, 'test'],
    ['Other', 'Emergency lights / batteries', 12, 'service']
  ];
  function list() { DB.safetyItems = (Array.isArray(DB.safetyItems) ? DB.safetyItems : []).filter(Boolean); return DB.safetyItems; }
  function saveS() { try { saveDB(); } catch (e) {} try { syncCollectionToCloud('safetyItems'); } catch (e) {} }
  function due(it) { return it.expiry || (it.lastDone && it.months ? addMonths(it.lastDone, it.months) : ''); }
  function stat(it) { var d = daysTo(due(it)); if (d === null) return ['none', 'No date', 9e9]; if (d < 0) return ['bad', 'Expired ' + (-d) + ' d ago', d]; if (d <= 30) return ['soon', d + ' days left', d]; if (d <= 90) return ['warn', Math.round(d / 7) + ' weeks left', d]; return ['ok', 'OK', d]; }
  var F = window.__twSE = window.__twSE || { v: '', q: '', st: '' };
  function rights() { if (boss()) return { v: 1, a: 1, e: 1, d: 1, u: 1 }; return (typeof twAccRights === 'function' && twAccRights('safety-equip')) || { v: 1 }; }

  window.twRenderSafety = function () {
    var host = $i('p-safety-equip'); if (!host) return;
    var R = rights(), all = list(), q = String(F.q || '').toLowerCase();
    var rows = all.filter(function (it) { return (!F.v || it.vessel === F.v) && (!q || (it.item + ' ' + it.cat + ' ' + (it.serial || '') + ' ' + (it.location || '')).toLowerCase().indexOf(q) >= 0) && (!F.st || stat(it)[0] === F.st || (F.st === 'soon' && stat(it)[0] === 'bad')); })
      .sort(function (a, b) { return stat(a)[2] - stat(b)[2]; });
    var cnt = { bad: 0, soon: 0, warn: 0 }; all.filter(function (it) { return !F.v || it.vessel === F.v; }).forEach(function (it) { var s = stat(it)[0]; if (cnt[s] !== undefined) cnt[s]++; });
    var chip = { bad: 'background:#fee2e2;color:#dc2626', soon: 'background:#fef3c7;color:#b45309', warn: 'background:#e0f2fe;color:#0369a1', ok: 'background:#dcfce7;color:#15803d', none: 'background:var(--b1);color:var(--t3)' };
    host.innerHTML = '<div class="page-hdr"><div><div class="page-hdr-title">🧯 Safety Equipment & Expiry</div><div style="font-size:11px;color:var(--t3)">Everything on board that expires or needs servicing — flares, SCBA, extinguishers, batteries, liferaft, medicines…</div></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap">' + (R.a ? '<button class="btn btn-outline btn-sm" onclick="twSafetyPreset()">📋 Add standard list</button><button class="btn btn-primary btn-sm" onclick="twSafetyEdit()">＋ Add item</button>' : '') + '<button class="btn btn-outline btn-sm" onclick="twSafetyExcel()">📥 Excel</button></div></div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">'
      + '<select class="fi" style="width:auto" onchange="__twSE.v=this.value;twRenderSafety()"><option value="">All vessels</option>' + vs().map(function (v) { return '<option value="' + E(v.id) + '"' + (F.v === v.id ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select>'
      + '<input class="fi" style="flex:1;min-width:180px" placeholder="Search item, serial, location…" value="' + E(F.q) + '" oninput="__twSE.q=this.value;clearTimeout(window.__twSEt);window.__twSEt=setTimeout(twRenderSafety,250)">'
      + [['', 'All (' + all.filter(function (it) { return !F.v || it.vessel === F.v; }).length + ')'], ['bad', '🔴 Expired (' + cnt.bad + ')'], ['soon', '🟠 ≤ 30 days (' + cnt.soon + ')'], ['warn', '🔵 ≤ 90 days (' + cnt.warn + ')']].map(function (b) { return '<button class="btn btn-sm ' + (F.st === b[0] ? 'btn-primary' : 'btn-outline') + '" style="border-radius:999px" onclick="__twSE.st=\'' + b[0] + '\';twRenderSafety()">' + b[1] + '</button>'; }).join('') + '</div>'
      + (rows.length ? '<div class="data-card" style="padding:0;overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:13px"><thead><tr style="text-align:left;color:var(--t3);font-size:11px;text-transform:uppercase;background:var(--s2,#f8fafc)"><th style="padding:9px">Item</th><th style="padding:9px">Vessel</th><th style="padding:9px">Qty / serial / location</th><th style="padding:9px">Last done</th><th style="padding:9px">Expiry / next due</th><th style="padding:9px"></th></tr></thead><tbody>'
        + rows.map(function (it) {
          var s = stat(it);
          return '<tr style="border-top:1px solid var(--b1)"><td style="padding:9px"><b>' + E(it.item) + '</b><div style="font-size:11px;color:var(--t3)">' + E(it.cat || '') + (it.files && it.files.length ? ' · 📎 ' + it.files.length : '') + '</div></td><td style="padding:9px">' + E(vn(it.vessel)) + '</td>'
            + '<td style="padding:9px;font-size:12px">' + E([it.qty ? 'Qty ' + it.qty : '', it.serial, it.location].filter(Boolean).join(' · ') || '—') + '</td><td style="padding:9px;font-size:12px">' + fd(it.lastDone) + '</td>'
            + '<td style="padding:9px"><b>' + fd(due(it)) + '</b> <span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;' + chip[s[0]] + '">' + s[1] + '</span></td>'
            + '<td style="padding:9px;white-space:nowrap;text-align:right">' + (R.e ? '<button class="btn btn-primary btn-sm" onclick="twSafetyDone(\'' + it.id + '\')">♻ Replaced / serviced</button> <button class="btn btn-ghost btn-sm" onclick="twSafetyEdit(\'' + it.id + '\')">✏️</button>' : '') + (it.files && it.files.length ? ' <button class="btn btn-ghost btn-sm" title="View certificate / photo" onclick="twSafetyFile(\'' + it.id + '\')">👁</button>' : '') + (R.d ? ' <button class="btn btn-ghost btn-sm" style="color:var(--err)" onclick="twSafetyDel(\'' + it.id + '\')">🗑</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>'
        : '<div class="data-card" style="padding:40px;text-align:center;color:var(--t3)"><div style="font-size:40px">🧯</div><div style="margin:8px 0">' + (all.length ? 'Nothing matches.' : 'No equipment recorded yet.') + '</div>' + (!all.length && R.a ? '<button class="btn btn-primary" onclick="twSafetyPreset()">📋 Add the standard list for a vessel</button>' : '') + '</div>');
  };
  window.twSafetyPreset = function () {
    var o = $i('tw-sep'); if (o) o.remove();
    var w = document.createElement('div'); w.id = 'tw-sep'; w.className = 'overlay on'; w.style.zIndex = 10060;
    var groups = {}; PRESET.forEach(function (p, i) { (groups[p[0]] = groups[p[0]] || []).push([p, i]); });
    w.innerHTML = '<div class="modal" style="max-width:640px;max-height:92vh;overflow:auto"><div class="modal-title">📋 Standard safety equipment list</div><div class="modal-sub">Tick what the vessel carries. Afterwards enter the expiry or last-service date of each item (✏️).</div>'
      + '<div class="fg"><label class="fl">Vessel</label><select class="fi" id="sep-v">' + vs().map(function (v) { return '<option value="' + E(v.id) + '"' + (F.v === v.id ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select></div>'
      + Object.keys(groups).map(function (g) { return '<div style="font-weight:800;font-size:12px;color:var(--t3);text-transform:uppercase;margin:10px 0 4px">' + E(g) + '</div>' + groups[g].map(function (x) { return '<label style="display:flex;gap:8px;align-items:center;font-size:13px;padding:3px 0"><input type="checkbox" data-p="' + x[1] + '" checked> ' + E(x[0][1]) + ' <span style="color:var(--t3);font-size:11px">· every ' + (x[0][2] % 12 ? x[0][2] + ' months' : x[0][2] / 12 + ' year' + (x[0][2] > 12 ? 's' : '')) + '</span></label>'; }).join(''); }).join('')
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-sep\').remove()">Cancel</button><button class="btn btn-primary" id="sep-ok">Add ticked items</button></div></div>';
    document.body.appendChild(w);
    $i('sep-ok').onclick = function () {
      var vid = $i('sep-v').value, have = {}, n = 0; list().forEach(function (it) { if (it.vessel === vid) have[it.item] = 1; });
      w.querySelectorAll('[data-p]:checked').forEach(function (c) { var p = PRESET[+c.getAttribute('data-p')]; if (have[p[1]]) return; list().push({ id: uidX(), vessel: vid, cat: p[0], item: p[1], months: p[2], kind: p[3], qty: '', serial: '', location: '', lastDone: '', expiry: '', files: [], history: [], _by: window.CU ? CU.name : '', _ts: new Date().toISOString() }); n++; });
      saveS(); w.remove(); F.v = vid; twRenderSafety(); toast(n + ' item(s) added — now enter their dates with ✏️', 'var(--ok)');
    };
  };
  window.twSafetyEdit = function (id) {
    var it = id ? list().filter(function (x) { return x.id === id; })[0] : { vessel: F.v || (vs()[0] || {}).id, cat: 'Other', months: 12, files: [], history: [] };
    if (!it) return; var o = $i('tw-sed'); if (o) o.remove();
    var cats = {}; PRESET.forEach(function (p) { cats[p[0]] = 1; });
    var w = document.createElement('div'); w.id = 'tw-sed'; w.className = 'overlay on'; w.style.zIndex = 10065;
    var f = function (k, l, t, extra) { return '<div class="fg"><label class="fl">' + l + '</label><input class="fi" id="sed-' + k + '" ' + (t ? 'type="' + t + '"' : '') + ' value="' + E(it[k] || '') + '" ' + (extra || '') + '></div>'; };
    w.innerHTML = '<div class="modal" style="max-width:560px"><div class="modal-title">' + (id ? '✏️ ' + E(it.item) : '＋ Safety equipment item') + '</div>'
      + '<div class="fr2"><div class="fg"><label class="fl">Vessel</label><select class="fi" id="sed-vessel">' + vs().map(function (v) { return '<option value="' + E(v.id) + '"' + (it.vessel === v.id ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select></div>'
      + '<div class="fg"><label class="fl">Group</label><select class="fi" id="sed-cat">' + Object.keys(cats).map(function (c) { return '<option' + (it.cat === c ? ' selected' : '') + '>' + E(c) + '</option>'; }).join('') + '</select></div></div>'
      + f('item', 'Item *') + '<div class="fr2">' + f('qty', 'Quantity') + f('serial', 'Serial / batch no.') + '</div>' + f('location', 'Where on board')
      + '<div class="fr2">' + f('lastDone', 'Last serviced / fitted', 'date') + f('months', 'Every (months)', 'number', 'min="0"') + '</div>'
      + f('expiry', 'Expiry date (leave empty to count from last service)', 'date')
      + '<div class="fg"><label class="fl">Certificate / photo (optional)</label><input class="fi" type="file" id="sed-file" accept=".pdf,image/*"></div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-sed\').remove()">Cancel</button><button class="btn btn-primary" id="sed-ok">Save</button></div></div>';
    document.body.appendChild(w);
    $i('sed-ok').onclick = function () {
      var g = function (k) { return ($i('sed-' + k).value || '').trim(); }; if (!g('item')) { uiAlert('Enter the item'); return; }
      var rec = id ? list().filter(function (x) { return x.id === id; })[0] : null;
      if (!rec) { rec = { id: uidX(), files: [], history: [], _by: window.CU ? CU.name : '', _ts: new Date().toISOString() }; list().push(rec); }
      ['vessel', 'cat', 'item', 'qty', 'serial', 'location', 'lastDone', 'expiry'].forEach(function (k) { rec[k] = g(k); }); rec.months = +g('months') || 0;
      rec._edited_by = window.CU ? CU.name : ''; rec._edited_ts = new Date().toISOString();
      var file = $i('sed-file').files[0];
      var fin = function () { saveS(); w.remove(); twRenderSafety(); toast('Saved ✓', 'var(--ok)'); };
      if (file && typeof uploadAttachment === 'function') { toast('Uploading…'); uploadAttachment(file, 'safety/' + rec.vessel, function (res) { var r2 = list().filter(function (x) { return x.id === rec.id; })[0] || rec; if (res) r2.files = (r2.files || []).concat([{ name: res.name || file.name, url: res.url || '', data: res.url ? undefined : res.data, at: new Date().toISOString() }]); fin(); }); }
      else fin();
    };
  };
  window.twSafetyDone = function (id) {
    var it = list().filter(function (x) { return x.id === id; })[0]; if (!it) return; var o = $i('tw-sdn'); if (o) o.remove();
    var nxt = it.months ? addMonths(todayS(), it.months) : '';
    var w = document.createElement('div'); w.id = 'tw-sdn'; w.className = 'overlay on'; w.style.zIndex = 10065;
    w.innerHTML = '<div class="modal" style="max-width:480px"><div class="modal-title">♻ ' + E(it.item) + '</div><div class="modal-sub">' + E(vn(it.vessel)) + ' — record the replacement or service</div>'
      + '<div class="fr2"><div class="fg"><label class="fl">Done on</label><input class="fi" type="date" id="sdn-d" value="' + todayS() + '"></div><div class="fg"><label class="fl">New expiry / next due</label><input class="fi" type="date" id="sdn-x" value="' + nxt + '"></div></div>'
      + '<div class="fr2"><div class="fg"><label class="fl">New serial / batch</label><input class="fi" id="sdn-s" value="' + E(it.serial || '') + '"></div><div class="fg"><label class="fl">By (company / person)</label><input class="fi" id="sdn-b"></div></div>'
      + '<div class="fg"><label class="fl">Service certificate / photo</label><input class="fi" type="file" id="sdn-f" accept=".pdf,image/*"></div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-sdn\').remove()">Cancel</button><button class="btn btn-primary" id="sdn-ok">Save</button></div></div>';
    document.body.appendChild(w);
    $i('sdn-d').onchange = function () { if (it.months) $i('sdn-x').value = addMonths(this.value, it.months); };
    $i('sdn-ok').onclick = function () {
      var r = list().filter(function (x) { return x.id === id; })[0] || it, d = $i('sdn-d').value, x = $i('sdn-x').value; if (!d) { uiAlert('Enter the date'); return; }
      r.history = (r.history || []).concat([{ at: d, oldExpiry: due(r), oldSerial: r.serial || '', by: $i('sdn-b').value.trim(), who: window.CU ? CU.name : '' }]);
      r.lastDone = d; r.expiry = x; r.serial = $i('sdn-s').value.trim();
      var f = $i('sdn-f').files[0], fin = function () { saveS(); w.remove(); twRenderSafety(); toast('Recorded ✓ — next due ' + fd(due(r)), 'var(--ok)'); try { audit('Safety equipment replaced/serviced: ' + r.item + ' (' + vn(r.vessel) + ')', 'var(--ok)'); } catch (e) {} };
      if (f && typeof uploadAttachment === 'function') uploadAttachment(f, 'safety/' + r.vessel, function (res) { if (res) r.files = (r.files || []).concat([{ name: res.name || f.name, url: res.url || '', data: res.url ? undefined : res.data, at: new Date().toISOString() }]); fin(); });
      else fin();
    };
  };
  window.twSafetyFile = function (id) { var it = list().filter(function (x) { return x.id === id; })[0], f = it && it.files && it.files[it.files.length - 1]; if (f) twViewFile(f.url || f.data, f.name); };
  window.twSafetyDel = function (id) { var it = list().filter(function (x) { return x.id === id; })[0]; if (!it || !confirm('Delete "' + it.item + '" (' + vn(it.vessel) + ')?')) return; DB.safetyItems = list().filter(function (x) { return x.id !== id; }); saveS(); twRenderSafety(); };
  window.twSafetyExcel = function () {
    if (typeof XLSX === 'undefined') { uiAlert('Excel tool not loaded yet.'); return; }
    var aoa = [['Vessel', 'Group', 'Item', 'Qty', 'Serial / batch', 'Location', 'Last done', 'Every (months)', 'Expiry / next due', 'Status']].concat(list().filter(function (it) { return !F.v || it.vessel === F.v; }).map(function (it) { return [vn(it.vessel), it.cat, it.item, it.qty, it.serial, it.location, it.lastDone, it.months, due(it), stat(it)[1]]; }));
    var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), 'Safety equipment'); XLSX.writeFile(wb, 'TugWatch_Safety_Equipment_' + todayS() + '.xlsx');
  };
  /* page + menu entry */
  var pt = setInterval(function () {
    var dash = $i('p-dashboard'), certNav = document.querySelector('.nav-item[data-page="certificates"]'); if (!dash || !certNav) return;
    if (!$i('p-safety-equip')) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-safety-equip'; dash.parentNode.appendChild(d); }
    if (!document.querySelector('.nav-item[data-page="safety-equip"]')) { var n = document.createElement('div'); n.className = 'nav-item'; n.setAttribute('data-page', 'safety-equip'); n.innerHTML = '<span style="width:18px;text-align:center;font-size:15px">🧯</span>Safety Equipment'; certNav.parentNode.insertBefore(n, certNav.nextSibling); }
    try { if (typeof PAGE_HOOKS !== 'undefined') PAGE_HOOKS['safety-equip'] = 'twRenderSafety'; } catch (e) {}
    clearInterval(pt);
  }, 1000);
  /* Alerts page */
  if (typeof twAlertItems === 'function') {
    var oA = twAlertItems;
    twAlertItems = window.twAlertItems = function () {
      var L = oA.apply(this, arguments), seen = {}; L.forEach(function (i) { seen[i.key] = 1; });
      list().forEach(function (it) {
        var d = due(it), n = daysTo(d); if (n === null || n > 30) return; var key = 'safety|' + it.id + '|' + d; if (seen[key]) return;
        L.push({ key: key, kind: 'Safety equipment', icon: '🧯', who: vn(it.vessel), vid: it.vessel, date: d, page: 'safety-equip', what: it.item + (n < 0 ? ' — expired' : ' — due') + (it.qty ? ' (qty ' + it.qty + ')' : ''), note: 'Replace or service, then tap ♻ on the Safety Equipment page', days: n, sev: n < 0 ? 'overdue' : 'urgent', ack: typeof twAlAckOf === 'function' ? twAlAckOf(key) : null });
      });
      return L;
    };
    try { eval('twAlertItems = window.twAlertItems'); } catch (e) {}
    if (typeof TW_AL_KINDS !== 'undefined') TW_AL_KINDS['Safety equipment'] = '🧯';
  }
  /* ticker */
  if (typeof twTickerExtras === 'function') {
    var oT = twTickerExtras;
    window.twTickerExtras = function (config, block, items, priority, S) {
      oT.apply(this, arguments);
      var c = (DB.masterConfig && DB.masterConfig.tickerCats) || {}; if (c.safety === false) return;
      list().forEach(function (it) { var n = daysTo(due(it)); if (n === null || n > 30) return; (n < 0 ? priority : items).push(block('safety-equip', [[S.red, '[SAFETY / ' + vn(it.vessel) + ']'], [S.white, it.item], [n < 0 ? S.red : S.yellow, n < 0 ? '▼ EXPIRED' : '▲ ' + n + ' DAYS']])); });
    };
  }
})();
