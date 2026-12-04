/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.4 — Batch 2 (+ fixes)
   • No shadow "blinking" under the mouse
   • Vessel Edit: Save always visible, every field from "Add Vessel" editable, correct type list
   • Registers: Survey Applied · NDC · Port Clearance (Customs) — documents, notifications, Excel
   • Typing suggestions: previously typed values offered in every text box
   ═══════════════════════════════════════════════════════════════════════ */

/* ───────────── 0. styles ───────────── */
(function () {
  var st = document.createElement('style'); st.id = 'tw-v94-style';
  st.textContent = [
    /* hover never changes shadows / position — it flickered while the page refreshed under the pointer */
    '.data-card:hover,.kpi:hover,.alert-kpi-card:hover,.alert-row:hover,.crew-card:hover,.vacc:hover,.vault-folder:hover,.ticker-edit-btn:hover,#login-btn:hover{box-shadow:0 1px 4px rgba(0,0,0,.06)!important;transform:none!important;filter:none!important}',
    '.data-card,.kpi,.alert-kpi-card,.alert-row,.crew-card,.vacc,.vault-folder{transition:none!important}',
    /* edit window: header and buttons stay, the fields scroll in between with a visible scrollbar */
    '#m-edit .modal{display:flex!important;flex-direction:column;max-height:92vh!important;overflow:hidden!important}',
    '#m-edit #edit-body{flex:1 1 auto;min-height:0;overflow-y:scroll!important;scrollbar-width:auto;border-top:1px solid var(--b1);border-bottom:1px solid var(--b1)}',
    '#m-edit .modal > div:last-child{flex:0 0 auto;padding-top:12px!important}',
    '.tw-sec{font-size:9px;color:var(--accent);font-weight:700;text-transform:uppercase;letter-spacing:.7px;margin:14px 0 6px}',
    '.tw-reg-table td,.tw-reg-table th{padding:7px 8px;border-top:1px solid var(--b1);font-size:12px;text-align:left;vertical-align:top}',
    '.tw-reg-table th{background:var(--s2);border-top:none;white-space:nowrap}'
  ].join('\n');
  document.head.appendChild(st);
})();

/* ───────────── 1. Vessel edit ───────────── */
var TW_VESSEL_EXTRA = [
  ['Identity', [['officialNo', 'Official No.'], ['regNum', 'Registration No.'], ['company', 'Owner company', 'company'], ['cat', 'Category', 'cat'], ['callsign', 'Call sign'], ['mmsi', 'MMSI'], ['notation', 'Class notation'], ['builder', 'Builder'], ['yardno', 'Yard No.'], ['stationed', 'Stationed at'], ['gdrive', 'Drive folder link', 'url']]],
  ['Hull', [['lwl', 'Length WL (m)', 'number'], ['scandraft', 'Scantling draft (m)', 'number']]],
  ['Machinery', [['gearbox', 'Gearbox'], ['rudder', 'Rudder'], ['steer', 'Steering gear'], ['shaThk', 'Shaft dia (mm)']]],
  ['Deck', [['towhook', 'Tow hook'], ['winch', 'Towing winch'], ['windlassMotor', 'Windlass motor'], ['anchorCount', 'Anchors (no.)'], ['anchorWt', 'Anchor weight'], ['chainDia', 'Chain dia (mm)'], ['chainLen', 'Chain length']]],
  ['Tanks & accommodation', [['tankFuel', 'Fuel tank (L)'], ['tankFw', 'Fresh water tank (L)'], ['accommodation', 'Accommodation']]],
  ['Navigation & radio', [['radarMake', 'Radar make'], ['radarModel', 'Radar model'], ['radarSr', 'Radar Sr. No.'], ['gpsMake', 'GPS make'], ['gpsModel', 'GPS model'], ['gpsSr', 'GPS Sr. No.'], ['aisClass', 'AIS class'], ['aisMake', 'AIS make'], ['aisSr', 'AIS Sr. No.'], ['echoMake', 'Echo sounder make'], ['echoModel', 'Echo sounder model'], ['echoSr', 'Echo sounder Sr. No.'], ['epirbMake', 'EPIRB make'], ['epirbModel', 'EPIRB model'], ['epirbSr', 'EPIRB Sr. No.'], ['sartMake', 'SART make'], ['sartModel', 'SART model'], ['sartSr', 'SART Sr. No.']]],
  ['Safety', [['fireEquip', 'Fire fighting equipment']]],
  ['Hull & machinery / P&I', [['hmInsurer', 'H&M insurer'], ['hmPolicy', 'H&M policy No.'], ['piClub', 'P&I club'], ['piPolno', 'P&I policy No.'], ['piSumUsd', 'P&I sum (USD)'], ['piExpiry', 'P&I expiry', 'date']]]
];
function twVesselExtraHtml(r) {
  var catOpts = [].map.call((document.getElementById('v-cat') || { options: [] }).options, function (o) { return o.value; }).filter(Boolean);
  return TW_VESSEL_EXTRA.map(function (g) {
    var cells = g[1].filter(function (f) { return !document.getElementById('ed-' + f[0]); }).map(function (f) {
      var k = f[0], v = r[k] == null ? '' : r[k], input;
      if (f[2] === 'company') input = '<select class="fi" id="edx-' + k + '"><option value="">—</option>' + (DB.companies || []).filter(Boolean).map(function (c) { return '<option value="' + twEsc(c.id) + '"' + (c.id === v ? ' selected' : '') + '>' + twEsc(c.name || c.id) + '</option>'; }).join('') + '</select>';
      else if (f[2] === 'cat' && catOpts.length) input = '<select class="fi" id="edx-' + k + '"><option value="">—</option>' + catOpts.concat(v && catOpts.indexOf(v) < 0 ? [v] : []).map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + twEsc(o) + '</option>'; }).join('') + '</select>';
      else input = '<input class="fi" id="edx-' + k + '" type="' + (f[2] === 'number' || f[2] === 'date' || f[2] === 'url' ? f[2] : 'text') + '" value="' + twEsc(v) + '"' + (f[2] === 'url' ? ' data-nocaps' : '') + '>';
      return '<div class="fg"><label class="fl">' + twEsc(f[1]) + '</label>' + input + '</div>';
    });
    if (!cells.length) return '';
    var rows = []; for (var i = 0; i < cells.length; i += 2) rows.push('<div class="fr2">' + cells[i] + (cells[i + 1] || '<div></div>') + '</div>');
    return '<div class="tw-sec">' + twEsc(g[0]) + '</div>' + rows.join('');
  }).join('');
}
(function () {
  if (typeof openEdit !== 'function') return;
  var orig = openEdit;
  openEdit = window.openEdit = function (module) {
    var res = orig.apply(this, arguments);
    if (module === 'vessel' && typeof editCtx !== 'undefined' && editCtx) {
      try {
        var r = DB.vessels[editCtx.idx]; if (!r) return res;
        window.__twEditVesselId = r.id;
        /* same type list as "Add Vessel", keeping the current value */
        var src = document.getElementById('v-type'), t = document.getElementById('ed-type');
        if (src && t) {
          var opts = [].map.call(src.options, function (o) { return o.value || o.textContent; }).filter(function (x) { return x && x.indexOf('Select') < 0; });
          if (r.type && opts.indexOf(r.type) < 0) opts.unshift(r.type);
          t.innerHTML = opts.map(function (o) { return '<option' + (o === r.type ? ' selected' : '') + '>' + twEsc(o) + '</option>'; }).join('');
        }
        var body = document.getElementById('edit-body');
        if (body && !document.getElementById('edx-officialNo')) body.insertAdjacentHTML('beforeend', twVesselExtraHtml(r));
        body.scrollTop = 0;
      } catch (e) { console.warn('vessel edit extras', e); }
    } else window.__twEditVesselId = null;
    return res;
  };
})();
(function () {
  if (typeof saveEdit !== 'function') return;
  var orig = saveEdit;
  saveEdit = window.saveEdit = function () {
    var vid = window.__twEditVesselId, extra = null;
    if (vid && typeof editCtx !== 'undefined' && editCtx && editCtx.module === 'vessel') {
      extra = {};
      TW_VESSEL_EXTRA.forEach(function (g) { g[1].forEach(function (f) { var el = document.getElementById('edx-' + f[0]); if (el) extra[f[0]] = el.value.trim(); }); });
    }
    var res = orig.apply(this, arguments);
    var stillOpen = (document.getElementById('m-edit') || { classList: { contains: function () { return false; } } }).classList.contains('on');
    if (extra && stillOpen) return res;            // the main save was refused (e.g. GRT missing) — keep everything in the form
    if (extra) {
      var v = (DB.vessels || []).filter(function (x) { return x && x.id === vid; })[0];
      if (v) {
        Object.keys(extra).forEach(function (k) { v[k] = extra[k]; });
        if (extra.officialNo && !v.imo) v.imo = extra.officialNo;
        saveDB(); if (typeof renderVessels === 'function') renderVessels();
      }
      window.__twEditVesselId = null;
    }
    return res;
  };
})();

/* ───────────── 2. Registers: Survey Applied · NDC · Port Clearance ───────────── */
var TW_REGISTERS = {
  'survey-applied': {
    col: 'surveyApplications', icon: '📝', title: 'Survey Applied', nav: 'Survey Applied',
    sub: 'Record survey applications with the documents sent. Everyone is notified when a survey is applied.',
    statuses: ['Applied', 'Scheduled', 'Completed', 'Rejected', 'Withdrawn'],
    fields: [
      ['vessel', 'Vessel', 'vessel', 1], ['surveyType', 'Survey', 'select:ANNUAL SURVEY|INTERMEDIATE SURVEY|RENEWAL SURVEY|DRY-DOCK SURVEY|BOTTOM / UNDERWATER SURVEY|SPECIAL SURVEY|INITIAL SURVEY|OCCASIONAL SURVEY|OTHER', 1],
      ['appliedDate', 'Applied on', 'date', 1], ['authority', 'Applied to (authority)', 'text', 1], ['refNo', 'Application / Ref. No.', 'text'],
      ['surveyDate', 'Expected survey date', 'date'], ['place', 'Place of survey', 'text'], ['surveyor', 'Surveyor', 'text'],
      ['status', 'Status', 'status', 1], ['remarks', 'Remarks', 'textarea']
    ],
    docs: [['application', 'Application copy', 1], ['others', 'Other documents (any number)', 0, 1]],
    notify: function (r) { return '📝 SURVEY APPLIED — ' + vname(r.vessel) + ': ' + r.surveyType + ' applied to ' + r.authority + ' on ' + fmtDate(r.appliedDate) + (r.surveyDate ? ' · survey expected ' + fmtDate(r.surveyDate) : '') + (r.refNo ? ' · Ref ' + r.refNo : ''); },
    summary: function (r) { return r.surveyType + ' · ' + r.authority; }
  },
  'ndc': {
    col: 'ndcRecords', icon: '⚓', title: 'NDC — No Demand Certificate', nav: 'NDC',
    sub: 'Every NDC with voyage details, number, issuing officer and the NDC copy (mandatory).',
    fields: [
      ['vessel', 'Vessel', 'vessel', 1], ['ndcNo', 'NDC No.', 'text', 1], ['issueDate', 'Issued on', 'date', 1],
      ['issuedBy', 'Issued by (name of officer)', 'text', 1], ['office', 'Issuing office / port', 'text'],
      ['fromPort', 'Sailing from', 'port', 1], ['toPort', 'Sailing to', 'port', 1], ['sailDate', 'Sailing date', 'date', 1],
      ['purpose', 'Purpose / tow / cargo', 'text'], ['master', 'Master', 'text'], ['validTill', 'Valid till', 'date'], ['remarks', 'Remarks', 'textarea']
    ],
    docs: [['ndcCopy', 'NDC copy', 1], ['others', 'Other documents (any number)', 0, 1]],
    notify: function (r) { return '⚓ NDC ' + r.ndcNo + ' — ' + vname(r.vessel) + ': ' + r.fromPort + ' → ' + r.toPort + ', sailing ' + fmtDate(r.sailDate) + ' (issued by ' + r.issuedBy + ')'; },
    summary: function (r) { return 'NDC ' + r.ndcNo + ' · ' + r.fromPort + ' → ' + r.toPort; }
  },
  'port-clearance': {
    col: 'portClearances', icon: '🛃', title: 'Port Clearance — Customs', nav: 'Port Clearance',
    sub: 'Customs port clearance for each sailing, with the clearance copy (mandatory).',
    fields: [
      ['vessel', 'Vessel', 'vessel', 1], ['pcNo', 'Port Clearance No.', 'text', 1], ['issueDate', 'Issued on', 'date', 1],
      ['issuedBy', 'Issued by (customs officer)', 'text', 1], ['station', 'Customs station', 'text'],
      ['fromPort', 'Sailing from', 'port', 1], ['toPort', 'Sailing to', 'port', 1], ['sailDate', 'Sailing date', 'date', 1],
      ['purpose', 'Purpose / tow / cargo', 'text'], ['master', 'Master', 'text'], ['remarks', 'Remarks', 'textarea']
    ],
    docs: [['pcCopy', 'Port clearance copy', 1], ['others', 'Other documents (any number)', 0, 1]],
    notify: function (r) { return '🛃 PORT CLEARANCE ' + r.pcNo + ' — ' + vname(r.vessel) + ': ' + r.fromPort + ' → ' + r.toPort + ', sailing ' + fmtDate(r.sailDate); },
    summary: function (r) { return 'PC ' + r.pcNo + ' · ' + r.fromPort + ' → ' + r.toPort; }
  }
};
function twRegList(page) { var c = TW_REGISTERS[page].col; DB[c] = typeof twCleanList === 'function' ? twCleanList(DB[c]) : (DB[c] || []); return DB[c]; }
function twRegPorts() {
  var s = {};
  ['ndcRecords', 'portClearances', 'voyages'].forEach(function (c) { (DB[c] || []).forEach(function (r) { if (!r) return; [r.fromPort, r.toPort, r.from, r.to].forEach(function (p) { if (p) s[String(p).toUpperCase()] = 1; }); }); });
  return Object.keys(s).sort();
}
function renderRegisterPage(page) {
  var d = TW_REGISTERS[page], host = document.getElementById('p-' + page); if (!d || !host) return;
  var st = window['__twReg_' + page] = window['__twReg_' + page] || { vessel: '', month: '', q: '' };
  var list = twRegList(page).slice().sort(function (a, b) { return String(b._date || b.appliedDate || b.issueDate || '').localeCompare(String(a._date || a.appliedDate || a.issueDate || '')); });
  var dateKey = d.fields[2][0];
  var shown = list.filter(function (r) {
    if (st.vessel && r.vessel !== st.vessel) return false;
    if (st.month && String(r[dateKey] || '').slice(0, 7) !== st.month) return false;
    if (st.q && JSON.stringify(r).toUpperCase().indexOf(st.q.toUpperCase()) < 0) return false;
    return true;
  });
  var cols = d.fields.filter(function (f) { return f[2] !== 'textarea'; });
  var html = '<div class="page-hdr"><div><div class="page-hdr-title">' + d.icon + ' ' + twEsc(d.title) + '</div><div style="font-size:11px;color:var(--t3)">' + twEsc(d.sub) + '</div></div>'
    + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-outline btn-sm" onclick="twRegExcel(\'' + page + '\')">📊 Excel</button><button class="btn btn-primary btn-sm" onclick="twRegEdit(\'' + page + '\')">＋ New</button></div></div>'
    + '<div style="display:flex;gap:8px;align-items:center;margin-bottom:10px;flex-wrap:wrap">'
    + '<select class="fi" style="width:auto" onchange="__twReg_' + page.replace(/-/g, '_') + '_set(\'vessel\',this.value)"><option value="">All vessels</option>' + (DB.vessels || []).filter(Boolean).map(function (v) { return '<option value="' + twEsc(v.id) + '"' + (v.id === st.vessel ? ' selected' : '') + '>' + twEsc(v.name) + '</option>'; }).join('') + '</select>'
    + '<input class="fi" type="month" style="width:auto" value="' + twEsc(st.month) + '" onchange="__twReg_' + page.replace(/-/g, '_') + '_set(\'month\',this.value)">'
    + '<input class="fi" style="width:200px" placeholder="Search…" data-nocaps value="' + twEsc(st.q) + '" oninput="__twReg_' + page.replace(/-/g, '_') + '_set(\'q\',this.value,1)">'
    + '<span style="font-size:12px;color:var(--t3)">' + shown.length + ' record(s)</span></div>';
  if (!shown.length) html += '<div class="empty">' + (list.length ? 'Nothing matches the filter.' : 'No records yet — click “＋ New”.') + '</div>';
  else html += '<div class="data-card" style="padding:0;overflow:auto"><table class="tw-reg-table" style="width:100%;border-collapse:collapse"><thead><tr>'
    + cols.map(function (f) { return '<th>' + twEsc(f[1]) + '</th>'; }).join('') + '<th>Documents</th><th></th></tr></thead><tbody>'
    + shown.map(function (r) {
        return '<tr>' + cols.map(function (f) {
          var v = r[f[0]];
          if (f[2] === 'vessel') v = vname(v); else if (f[2] === 'date') v = v ? fmtDate(v) : '';
          if (f[2] === 'status') { var c = v === 'Completed' ? 'var(--ok)' : v === 'Rejected' ? 'var(--err)' : v === 'Scheduled' ? 'var(--accent)' : 'var(--warn)'; return '<td><b style="color:' + c + '">' + twEsc(v || '') + '</b></td>'; }
          return '<td>' + twEsc(v == null ? '' : v) + '</td>';
        }).join('')
          + '<td>' + (r.docs || []).map(function (x, i) { return '<a href="#" onclick="event.preventDefault();twRegViewDoc(\'' + page + '\',\'' + r.id + '\',' + i + ')" title="' + twEsc(x.label + ': ' + x.name) + '">📎 ' + twEsc(x.label) + '</a>'; }).join('<br>') + '</td>'
          + '<td style="white-space:nowrap"><button class="btn btn-ghost btn-sm" title="Share on WhatsApp" onclick="twRegShare(\'' + page + '\',\'' + r.id + '\')">📲</button><button class="btn btn-ghost btn-sm" title="Edit" onclick="twRegEdit(\'' + page + '\',\'' + r.id + '\')">✏️</button><button class="btn btn-ghost btn-sm" title="Delete" onclick="twRegDelete(\'' + page + '\',\'' + r.id + '\')">🗑</button></td></tr>';
      }).join('') + '</tbody></table></div>';
  host.innerHTML = html;
}
Object.keys(TW_REGISTERS).forEach(function (page) {
  window['__twReg_' + page.replace(/-/g, '_') + '_set'] = function (k, v, keepFocus) {
    var st = window['__twReg_' + page] = window['__twReg_' + page] || {}; st[k] = v; renderRegisterPage(page);
    if (keepFocus) { var i = document.querySelector('#p-' + page + ' input[placeholder="Search…"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
  };
  window['renderReg_' + page.replace(/-/g, '_')] = function () { renderRegisterPage(page); };
});
function twRegEdit(page, id) {
  var d = TW_REGISTERS[page], r = id ? twRegList(page).filter(function (x) { return x.id === id; })[0] : null; if (id && !r) return;
  r = r || { status: d.statuses ? d.statuses[0] : '' };
  var old = document.getElementById('tw-reg-ed'); if (old) old.remove();
  var ports = twRegPorts().map(function (p) { return '<option value="' + twEsc(p) + '">'; }).join('');
  var field = function (f) {
    var k = f[0], v = r[k] == null ? '' : r[k], req = f[3] ? ' <span class="req">*</span>' : '', t = f[2], inp;
    if (t === 'vessel') inp = '<select class="fi" id="trg-' + k + '"><option value="">— select —</option>' + (DB.vessels || []).filter(Boolean).map(function (x) { return '<option value="' + twEsc(x.id) + '"' + (x.id === v ? ' selected' : '') + '>' + twEsc(x.name) + '</option>'; }).join('') + '</select>';
    else if (t === 'status') inp = '<select class="fi" id="trg-' + k + '">' + d.statuses.map(function (s) { return '<option' + (s === v ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select>';
    else if (t.indexOf('select:') === 0) { var o = t.slice(7).split('|'); if (v && o.indexOf(v) < 0) o.push(v); inp = '<select class="fi" id="trg-' + k + '"><option value="">— select —</option>' + o.map(function (s) { return '<option' + (s === v ? ' selected' : '') + '>' + twEsc(s) + '</option>'; }).join('') + '</select>'; }
    else if (t === 'textarea') inp = '<textarea class="fi" id="trg-' + k + '" rows="2">' + twEsc(v) + '</textarea>';
    else inp = '<input class="fi" id="trg-' + k + '" type="' + (t === 'date' ? 'date' : 'text') + '" value="' + twEsc(v) + '"' + (t === 'port' ? ' list="trg-ports"' : '') + '>';
    return '<div class="fg"' + (t === 'textarea' ? ' style="grid-column:1/-1"' : '') + '><label class="fl">' + twEsc(f[1]) + req + '</label>' + inp + '</div>';
  };
  var docs = d.docs.map(function (dd) {
    var have = (r.docs || []).filter(function (x) { return x.key === dd[0]; });
    return '<div class="fg" style="grid-column:1/-1"><label class="fl">' + twEsc(dd[1]) + (dd[2] ? ' <span class="req">* mandatory</span>' : '') + '</label>'
      + (have.length ? '<div style="font-size:11px;margin-bottom:4px">' + have.map(function (x) { return '📎 ' + twEsc(x.name); }).join(' · ') + ' <span style="color:var(--t3)">(already attached — add more below)</span></div>' : '')
      + '<input class="fi fi-file" type="file" id="trg-doc-' + dd[0] + '" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx"' + (dd[3] ? ' multiple' : '') + '></div>';
  }).join('');
  var m = document.createElement('div'); m.id = 'tw-reg-ed'; m.className = 'overlay on'; m.style.zIndex = 10050;
  m.innerHTML = '<div class="modal" style="max-width:760px;max-height:92vh;display:flex;flex-direction:column"><div class="modal-title">' + d.icon + ' ' + (id ? 'Edit' : 'New') + ' — ' + twEsc(d.title) + '</div>'
    + '<div style="overflow-y:auto;flex:1;min-height:0;padding:4px 2px"><datalist id="trg-ports">' + ports + '</datalist><div style="display:grid;grid-template-columns:1fr 1fr;gap:0 12px">' + d.fields.map(field).join('') + docs + '</div></div>'
    + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-reg-ed\').remove()">Cancel</button><button class="btn btn-primary" id="trg-save" onclick="twRegSave(\'' + page + '\',\'' + (id || '') + '\')">💾 Save</button></div></div>';
  document.body.appendChild(m);
}
function twUploadMany(items, folder, done) {
  var out = [], i = 0;
  (function next() {
    if (i >= items.length) return done(out);
    var it = items[i++];
    uploadAttachment(it.file, folder, function (res) {
      if (res) out.push({ key: it.key, label: it.label, name: res.name || it.file.name, url: res.url, type: res.type || it.file.type, storage: res.storage, path: res.path, at: new Date().toISOString(), by: CU ? CU.name : '' });
      next();
    });
  })();
}
function twRegSave(page, id) {
  var d = TW_REGISTERS[page], list = twRegList(page), cur = id ? list.filter(function (x) { return x.id === id; })[0] : null;
  var rec = {}, missing = [];
  d.fields.forEach(function (f) { var el = document.getElementById('trg-' + f[0]); rec[f[0]] = el ? el.value.trim() : ''; if (f[3] && !rec[f[0]]) missing.push(f[1]); });
  var files = [];
  d.docs.forEach(function (dd) {
    var el = document.getElementById('trg-doc-' + dd[0]), fl = el && el.files ? [].slice.call(el.files) : [];
    var had = cur && (cur.docs || []).some(function (x) { return x.key === dd[0]; });
    if (dd[2] && !fl.length && !had) missing.push(dd[1]);
    fl.forEach(function (f) { files.push({ file: f, key: dd[0], label: dd[1].replace(/ \(.*\)$/, '') }); });
  });
  if (missing.length) { uiAlert('Please fill in:\n\n• ' + missing.join('\n• ')); return; }
  var dup = list.filter(function (x) { return x.id !== id && ((rec.ndcNo && x.ndcNo === rec.ndcNo) || (rec.pcNo && x.pcNo === rec.pcNo)); })[0];
  if (dup && !confirm('A record with this number already exists (' + vname(dup.vessel) + '). Save anyway?')) return;
  var btn = document.getElementById('trg-save'); if (btn) { btn.disabled = true; btn.textContent = files.length ? 'Uploading ' + files.length + ' file(s)…' : 'Saving…'; }
  twUploadMany(files, page + '/' + (rec.vessel || 'general'), function (up) {
    var listNow = twRegList(page), existing = id ? listNow.filter(function (x) { return x.id === id; })[0] : null;
    var isNew = !existing;
    var r = existing || { id: uid(), docs: [], _created: new Date().toISOString(), _createdBy: CU ? CU.name : '' };
    var before = existing ? JSON.stringify(existing) : '';
    Object.assign(r, rec); r.docs = (r.docs || []).concat(up); r._by = CU ? CU.name : ''; r._ts = new Date().toISOString();
    if (isNew) listNow.push(r);
    saveDB();
    var msg = d.notify(r);
    audit((isNew ? 'Added: ' : 'Updated: ') + msg, 'var(--accent)');
    if (isNew && typeof pushNotification === 'function') pushNotification(msg + ' — by ' + (CU ? CU.name : ''), 'info', 'all');
    else if (existing && d.statuses && JSON.parse(before).status !== r.status && typeof pushNotification === 'function') pushNotification(d.icon + ' ' + vname(r.vessel) + ' — ' + d.summary(r) + ': status now ' + r.status, 'info', 'all');
    var m = document.getElementById('tw-reg-ed'); if (m) m.remove();
    renderRegisterPage(page);
    toast(isNew ? 'Saved — everyone has been notified ✓' : 'Saved ✓', 'var(--ok)');
    if (isNew && confirm('Also send this on WhatsApp?')) twRegShare(page, r.id);
  });
}
function twRegDelete(page, id) {
  var list = twRegList(page), i = -1; list.forEach(function (x, j) { if (x.id === id) i = j; }); if (i < 0) return;
  delItem(DB[TW_REGISTERS[page].col], i, function () { renderRegisterPage(page); }, TW_REGISTERS[page].nav + ' — ' + TW_REGISTERS[page].summary(list[i]));
}
function twRegViewDoc(page, id, i) { var r = twRegList(page).filter(function (x) { return x.id === id; })[0]; var dd = r && (r.docs || [])[i]; if (dd) twViewFile(dd.url, dd.name); }
function twRegShare(page, id) {
  var d = TW_REGISTERS[page], r = twRegList(page).filter(function (x) { return x.id === id; })[0]; if (!r) return;
  var lines = [d.notify(r)];
  d.fields.forEach(function (f) { var v = r[f[0]]; if (!v || f[2] === 'vessel') return; lines.push(f[1] + ': ' + (f[2] === 'date' ? fmtDate(v) : v)); });
  (r.docs || []).forEach(function (x) { if (x.url && /^https?:/.test(x.url)) lines.push('📎 ' + x.label + ': ' + x.url); });
  window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(lines.join('\n')), '_blank');
}
function twRegExcel(page) {
  var d = TW_REGISTERS[page], st = window['__twReg_' + page] || {}, dateKey = d.fields[2][0];
  var rows = twRegList(page).filter(function (r) { return (!st.vessel || r.vessel === st.vessel) && (!st.month || String(r[dateKey] || '').slice(0, 7) === st.month); });
  var hdr = ['Sr.'].concat(d.fields.map(function (f) { return f[1]; }), ['Documents', 'Entered by', 'Entered on']);
  var data = rows.map(function (r, i) { return [i + 1].concat(d.fields.map(function (f) { var v = r[f[0]]; return f[2] === 'vessel' ? vname(v) : (v || ''); }), [(r.docs || []).map(function (x) { return x.label + ': ' + x.name; }).join('; '), r._createdBy || r._by || '', String(r._created || r._ts || '').slice(0, 10)]); });
  twExcelDownload([{ name: d.nav, rows: [hdr].concat(data) }], 'TugWatch_' + d.nav.replace(/\s+/g, '_') + (st.month ? '_' + st.month : ''));
}
Object.assign(window, { renderRegisterPage: renderRegisterPage, twRegEdit: twRegEdit, twRegSave: twRegSave, twRegDelete: twRegDelete, twRegViewDoc: twRegViewDoc, twRegShare: twRegShare, twRegExcel: twRegExcel });
(function () {
  Object.keys(TW_REGISTERS).forEach(function (page) {
    var d = TW_REGISTERS[page];
    if (typeof PAGE_TITLES !== 'undefined') PAGE_TITLES[page] = d.title;
    if (typeof PAGE_HOOKS !== 'undefined') PAGE_HOOKS[page] = 'renderReg_' + page.replace(/-/g, '_');
    if (typeof ALWAYS_VISIBLE_PAGES !== 'undefined' && ALWAYS_VISIBLE_PAGES.indexOf(page) < 0) ALWAYS_VISIBLE_PAGES.push(page);
    if (typeof TW_PAGE_COLLECTIONS !== 'undefined') TW_PAGE_COLLECTIONS[page] = [d.col];
  });
  function addNav() {
    var dash = document.getElementById('p-dashboard');
    var anchor = document.querySelector('.nav-item[data-page="certificates"]');
    Object.keys(TW_REGISTERS).reverse().forEach(function (page) {
      if (dash && !document.getElementById('p-' + page)) { var pg = document.createElement('div'); pg.className = 'page'; pg.id = 'p-' + page; dash.parentNode.appendChild(pg); }
      if (anchor && !document.querySelector('.nav-item[data-page="' + page + '"]')) {
        var n = document.createElement('div'); n.className = 'nav-item'; n.setAttribute('data-page', page);
        n.innerHTML = '<span style="width:18px;text-align:center;font-size:14px">' + TW_REGISTERS[page].icon + '</span>' + TW_REGISTERS[page].nav;
        anchor.parentNode.insertBefore(n, anchor.nextSibling);
      }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addNav); else addNav();
})();

/* ───────────── 3. Typing suggestions ─────────────
   Every text box remembers what was typed into it (on this device) and offers it again,
   plus names already in TugWatch (vessels, crew, vendors, ports, companies). */
(function () {
  var KEY = 'tw_suggest_v1', mem = {};
  try { mem = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { mem = {}; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} }
  function known(id) {
    var s = [];
    var add = function (arr, k) { (arr || []).forEach(function (x) { if (x && x[k]) s.push(String(x[k]).toUpperCase()); }); };
    if (/vendor|supplier|party/i.test(id)) { add(DB.vendors, 'name'); add(DB.bunkerReceipts, 'supplier'); }
    if (/port|from|to-|-to$|place|station|office/i.test(id)) s = s.concat(twRegPorts());
    if (/crew|master|name|by$|officer|surveyor|driver/i.test(id)) add(DB.crew, 'name');
    if (/auth|issuer|insurer|club/i.test(id)) { add(DB.certs, 'auth'); }
    return s;
  }
  function ok(el) {
    if (!el || el.tagName !== 'INPUT' || !el.id || el.getAttribute('list') && el.getAttribute('list').indexOf('tw-sg-') !== 0) return false;
    var t = (el.getAttribute('type') || 'text').toLowerCase(); if (t !== 'text') return false;
    if (/pass|pwd|search|l-user|lu-user|token|key|otp/i.test(el.id + ' ' + (el.placeholder || ''))) return false;
    return !(el.closest && el.closest('#tw-bulk-grid'));
  }
  document.addEventListener('focusin', function (e) {
    var el = e.target; if (!ok(el)) return;
    var id = 'tw-sg-' + el.id.replace(/[^a-z0-9_-]/gi, '');
    var vals = {}; (mem[el.id] || []).concat(known(el.id)).forEach(function (v) { if (v) vals[v] = 1; });
    var list = Object.keys(vals).slice(0, 200); if (!list.length) return;
    var dl = document.getElementById(id); if (!dl) { dl = document.createElement('datalist'); dl.id = id; document.body.appendChild(dl); }
    dl.innerHTML = list.map(function (v) { return '<option value="' + String(v).replace(/"/g, '&quot;') + '">'; }).join('');
    el.setAttribute('list', id); el.setAttribute('autocomplete', 'off');
  });
  document.addEventListener('change', function (e) {
    var el = e.target; if (!ok(el)) return;
    var v = String(el.value || '').trim(); if (v.length < 2 || v.length > 80) return;
    var a = (mem[el.id] || []).filter(function (x) { return x !== v; }); a.unshift(v); mem[el.id] = a.slice(0, 40); save();
  });
})();
