/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.44
   1. Approvals: an approved access request is written straight to the cloud and read back — if it can't be
      saved, you are told why (before, it could stay "Pending" with no message).
   2. 🖨 IMO Crew List (IMO FAL Form 5 layout, like your Word sample): ship, IMO, flag, ports, dates;
      name, rank, nationality, place & date of birth, passport + expiry, CDC + expiry, joining date & place;
      Master's signature and ship's stamp. Edit anything before printing; changes can be saved to the crew.
   3. Certificates: annual endorsement also for survey certificates whose name is spelt differently
      ("SERVEY"), any certificate valid 4+ years can be switched on/off; next endorsement date + window
      shown next to the expiry in the Document Vault.
   4. Ticker: more things to show (endorsements, tide, fuel logs & checks, crew documents, Swachh Sagar,
      maintenance due, yesterday's fuel use) and which vessels.
   5. Signatures, stamps & letterheads: the vault page now shows every company letterhead, logo and stamp
      and every saved signature; add more stamps per company; choose the stamp when printing a letter.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function fd(d) { try { return d ? fmtDate(d) : ''; } catch (e) { return d || ''; } }
  function todayS() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function dmy(d) { if (!d) return ''; var m = String(d).match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + '.' + m[2] + '.' + m[1] : String(d); }
  function boss() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin')); }
  function vs() { return (DB.vessels || []).filter(Boolean); }
  function vById(id) { return vs().filter(function (v) { return v.id === id; })[0]; }
  function uidX() { return typeof uid === 'function' ? uid() : '_' + Math.random().toString(36).slice(2, 9); }

  /* ───────────── 1. approvals saved for sure ───────────── */
  function cloudPut(path, val) { return FB_DB.ref('tugwatch/' + path).set(val === undefined ? null : (typeof TWSync !== 'undefined' ? TWSync.clean(val) : val)); }
  if (typeof twReqDecide === 'function') {
    var oDec = twReqDecide;
    twReqDecide = window.twReqDecide = function (id) {
      var before = (twReqList() || []).filter(function (r) { return r.id === id; })[0], was = before && before.status;
      var r = oDec.apply(this, arguments);
      try {
        var x = (twReqList() || []).filter(function (q) { return q.id === id; })[0];
        if (!x || x.status === was || typeof FB_DB === 'undefined' || !FB_DB) return r;
        toast('Saving the decision…');
        var jobs = [];
        /* the request itself: find its place in the cloud list */
        jobs.push(FB_DB.ref('tugwatch/accessRequests').once('value').then(function (s) {
          var v = s.val() || [], key = null;
          Object.keys(v).forEach(function (k) { if (v[k] && v[k].id === id) key = k; });
          if (key === null) key = Array.isArray(v) ? v.length : uidX();
          return cloudPut('accessRequests/' + key, x);
        }));
        if (x.status === 'Approved' && x.type === 'access' && x.user) {
          var e = (DB.masterConfig && DB.masterConfig.access || {})[x.user];
          if (e) jobs.push(cloudPut('masterConfig/access/' + x.user, e));
        }
        Promise.all(jobs).then(function () {
          return FB_DB.ref('tugwatch/masterConfig/access/' + (x.user || '_')).once('value');
        }).then(function (s) {
          var e = s.val(), ok = x.status !== 'Approved' || x.type !== 'access' || (e && e.pages && e.pages[x.page] && e.pages[x.page].v);
          if (ok) toast((x.status === 'Approved' ? '✅ Approved' : 'Decision') + ' and saved — ' + x.name + ' sees it after the page refreshes (about a minute)', 'var(--ok)');
          else uiAlert('The approval was not stored in the cloud. Please send this screen to Claude.');
          try { TWSync.syncNow(['accessRequests', 'masterConfig', 'accounts']); } catch (e2) {}
        }).catch(function (err) { uiAlert('Could not save the decision to the cloud: ' + (err && (err.code || err.message) || err) + '\n\nCheck the internet connection and try again.'); });
      } catch (e) { console.warn('approval save', e); }
      return r;
    };
    try { eval('twReqDecide = window.twReqDecide'); } catch (e) {}
  }

  /* ───────────── 2. IMO crew list ───────────── */
  var IMO_COLS = [['name', 'NAME'], ['role', 'RANK'], ['nat', 'NATIONALITY'], ['pob', 'PLACE OF BIRTH'], ['dob', 'DATE OF BIRTH', 'd'], ['passno', 'P.P. NO.'], ['pexp', 'D.O.E.', 'd'], ['cdc', 'CDC NO.'], ['cdcexp', 'D.O.E.', 'd'], ['son', 'JOINING DATE', 'd'], ['joinPlace', 'PLACE OF JOINING']];
  window.twImoCrewList = function (vid) {
    vid = vid || (window.__twAl && __twAl.vessel) || (vs()[0] || {}).id;
    var v = vById(vid) || {};
    var crew = (DB.crew || []).filter(function (c) { return c && c.vessel === vid && !c.signOff && !c.signoff; });
    var rows = crew.map(function (c) { var o = { id: c.id }; IMO_COLS.forEach(function (k) { var val = c[k[0]] || ''; if (k[0] === 'nat' && !val) val = 'INDIAN'; if (k[0] === 'joinPlace' && !val) val = v.stationed || v.portreg || ''; o[k[0]] = k[2] === 'd' ? dmy(val) : val; }); return o; });
    window.__twImo = { vid: vid, rows: rows };
    var old = $i('tw-imo'); if (old) old.remove();
    var w = document.createElement('div'); w.id = 'tw-imo'; w.className = 'overlay on'; w.style.zIndex = 10060;
    var inp = function (id, val, ph) { return '<input class="fi" id="' + id + '" value="' + E(val || '') + '" placeholder="' + E(ph || '') + '" data-nocaps-not>'; };
    w.innerHTML = '<div class="modal" style="max-width:1200px;width:97vw;max-height:94vh;overflow:auto"><div class="modal-title">🖨 IMO Crew List</div>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px">'
      + '<div class="fg"><label class="fl">Vessel</label><select class="fi" id="imo-v" onchange="twImoCrewList(this.value)">' + vs().map(function (x) { return '<option value="' + E(x.id) + '"' + (x.id === vid ? ' selected' : '') + '>' + E(x.name) + '</option>'; }).join('') + '</select></div>'
      + '<div class="fg"><label class="fl">IMO / Official No.</label>' + inp('imo-imo', v.imo || v.officialNo || v.regNum) + '</div>'
      + '<div class="fg"><label class="fl">Flag</label>' + inp('imo-flag', v.flag || 'INDIAN') + '</div>'
      + '<div class="fg"><label class="fl">Date</label><input class="fi" type="date" id="imo-date" value="' + todayS() + '"></div>'
      + '<div class="fg"><label class="fl">Port of arrival & dep.</label>' + inp('imo-port', v.stationed || '') + '</div>'
      + '<div class="fg"><label class="fl">Arrival / dep. date</label><input class="fi" type="date" id="imo-pdate"></div>'
      + '<div class="fg"><label class="fl">Next port</label>' + inp('imo-next', '') + '</div>'
      + '<div class="fg"><label class="fl">Last port of call</label>' + inp('imo-last', '') + '</div>'
      + '<div class="fg"><label class="fl">Last port date</label><input class="fi" type="date" id="imo-ldate"></div>'
      + '<div class="fg"><label class="fl">Company letterhead</label><select class="fi" id="imo-co"><option value="">— none (plain form) —</option>' + (typeof twCompanyOptions === 'function' ? twCompanyOptions() : '') + '</select></div>'
      + '<div class="fg"><label class="fl">Ship\'s stamp</label><select class="fi" id="imo-stamp">' + stampOptions() + '</select></div>'
      + '<div class="fg"><label class="fl">Master signs</label><select class="fi" id="imo-sig">' + (typeof twSignatoryOptions === 'function' ? twSignatoryOptions() : '<option value="">— by hand —</option>') + '</select></div>'
      + '</div>'
      + '<div style="font-size:11.5px;color:var(--t3);margin:6px 0">Click any cell to correct it. Dates as DD.MM.YYYY. ' + (crew.length ? crew.length + ' crew on board' : 'No crew on this vessel yet — add rows or add crew first') + '.</div>'
      + '<div style="overflow:auto"><table id="imo-tbl" style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr style="background:#f1f5f9"><th style="padding:5px;border:1px solid #cbd5e1">#</th>' + IMO_COLS.map(function (k) { return '<th style="padding:5px;border:1px solid #cbd5e1;white-space:nowrap">' + k[1] + '</th>'; }).join('') + '<th></th></tr></thead><tbody></tbody></table></div>'
      + '<button class="btn btn-outline btn-sm" style="margin-top:6px" onclick="twImoAddRow()">＋ Add row</button>'
      + '<div class="modal-footer" style="flex-wrap:wrap"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-imo\').remove()">Close</button>'
      + '<button class="btn btn-outline" onclick="twImoSaveCrew()">💾 Save corrections to crew records</button><button class="btn btn-outline" onclick="twImoExcel()">📥 Excel</button><button class="btn btn-primary" onclick="twImoPrint()">🖨 Print / PDF</button></div></div>';
    document.body.appendChild(w);
    drawRows();
  };
  function drawRows() {
    var S = window.__twImo, tb = document.querySelector('#imo-tbl tbody'); if (!tb) return;
    tb.innerHTML = S.rows.map(function (r, i) {
      return '<tr><td style="padding:4px;border:1px solid #cbd5e1;text-align:center">' + (i + 1) + '</td>' + IMO_COLS.map(function (k) { return '<td contenteditable="true" data-r="' + i + '" data-k="' + k[0] + '" style="padding:4px;border:1px solid #cbd5e1;min-width:' + (k[0] === 'name' ? 150 : 70) + 'px">' + E(r[k[0]] || '') + '</td>'; }).join('')
        + '<td style="border:1px solid #cbd5e1;white-space:nowrap"><button class="btn btn-ghost btn-sm" onclick="twImoMove(' + i + ',-1)">↑</button><button class="btn btn-ghost btn-sm" onclick="twImoMove(' + i + ',1)">↓</button><button class="btn btn-ghost btn-sm" style="color:var(--err)" onclick="twImoDel(' + i + ')">✕</button></td></tr>';
    }).join('');
    tb.querySelectorAll('[data-k]').forEach(function (td) { td.addEventListener('input', function () { S.rows[+td.getAttribute('data-r')][td.getAttribute('data-k')] = td.innerText.trim(); }); });
  }
  window.twImoAddRow = function () { window.__twImo.rows.push({ nat: 'INDIAN' }); drawRows(); };
  window.twImoDel = function (i) { window.__twImo.rows.splice(i, 1); drawRows(); };
  window.twImoMove = function (i, d) { var R = window.__twImo.rows, j = i + d; if (j < 0 || j >= R.length) return; var t = R[i]; R[i] = R[j]; R[j] = t; drawRows(); };
  function toIso(s) { var m = String(s || '').trim().match(/^(\d{1,2})[./\-](\d{1,2})[./\-](\d{4})$/); return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : ''; }
  window.twImoSaveCrew = function () {
    var S = window.__twImo, n = 0;
    S.rows.forEach(function (r) {
      var c = r.id && (DB.crew || []).filter(function (x) { return x && x.id === r.id; })[0]; if (!c) return; var ch = 0;
      IMO_COLS.forEach(function (k) { var val = r[k[0]] || ''; if (k[2] === 'd') { val = toIso(val); if (!val) return; } if (val && val !== c[k[0]]) { c[k[0]] = val; ch++; } });
      if (ch) { c._edited_by = window.CU ? CU.name : ''; c._edited_ts = new Date().toLocaleString('en-IN'); n++; }
    });
    try { saveDB(); syncCollectionToCloud('crew'); } catch (e) {}
    toast(n ? n + ' crew record(s) updated ✓' : 'Nothing to update', 'var(--ok)');
  };
  function imoHtml() {
    var S = window.__twImo, v = vById(S.vid) || {}, g = function (id) { return (($i(id) || {}).value || '').trim(); };
    var co = g('imo-co') && typeof twFindCompany === 'function' ? twFindCompany(g('imo-co')) : null;
    var td = 'border:1px solid #000;padding:4px 5px;font-size:10.5px', th = td + ';font-weight:700;text-align:center;background:#f3f4f6';
    var head = '<table style="width:100%;border-collapse:collapse;margin-bottom:0"><tr><td colspan="3" style="' + td + ';text-align:center;font-size:15px;font-weight:800;letter-spacing:2px">IMO CREW LIST</td></tr>'
      + '<tr><td style="' + td + '"><b>NAME OF SHIP –</b> ' + E(v.name) + '</td><td style="' + td + '"><b>IMO NO. -</b> ' + E(g('imo-imo')) + '</td><td style="' + td + '"><b>DATE :</b> ' + dmy(g('imo-date')).replace(/\./g, '/') + '</td></tr>'
      + '<tr><td style="' + td + '"><b>FLAG -</b> ' + E(g('imo-flag')) + '</td><td style="' + td + '"><b>PORT OF ARRIVAL &amp; DEP. :</b> ' + E(g('imo-port')) + '</td><td style="' + td + '"><b>DATE :</b> ' + dmy(g('imo-pdate')).replace(/\./g, '/') + '</td></tr>'
      + '<tr><td style="' + td + '"><b>NEXT PORT :</b> ' + E(g('imo-next')) + '</td><td style="' + td + '"><b>LAST PORT OF CALL :</b> ' + E(g('imo-last')) + '</td><td style="' + td + '"><b>DATE :</b> ' + dmy(g('imo-ldate')).replace(/\./g, '/') + '</td></tr></table>';
    var tbl = '<table style="width:100%;border-collapse:collapse;margin-top:-1px"><tr><th rowspan="2" style="' + th + '">Sr.No.</th><th rowspan="2" style="' + th + '">NAME</th><th rowspan="2" style="' + th + '">RANK</th><th rowspan="2" style="' + th + '">NATIONALITY</th><th rowspan="2" style="' + th + '">PLACE OF BIRTH</th><th rowspan="2" style="' + th + '">DATE OF BIRTH</th><th colspan="2" style="' + th + '">PASSPORT</th><th colspan="2" style="' + th + '">SEAMAN’S BOOK</th><th rowspan="2" style="' + th + '">JOINING DATE</th><th rowspan="2" style="' + th + '">PLACE OF JOINING</th></tr>'
      + '<tr><th style="' + th + '">P.P. NO.</th><th style="' + th + '">D.O.E.</th><th style="' + th + '">CDC NO.</th><th style="' + th + '">D.O.E.</th></tr>'
      + S.rows.map(function (r, i) { return '<tr><td style="' + td + ';text-align:center">' + (i + 1) + '</td>' + IMO_COLS.map(function (k) { return '<td style="' + td + (k[2] === 'd' ? ';text-align:center;white-space:nowrap' : '') + '">' + E(r[k[0]] || '') + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
    var stamp = g('imo-stamp'), sigId = g('imo-sig'), sig = (typeof twSignatures === 'function' ? twSignatures() : []).filter(function (s) { return s.id === sigId; })[0];
    var master = (DB.crew || []).filter(function (c) { return c && c.vessel === S.vid && /master|captain/i.test(c.role || '') && !c.signOff; })[0];
    var foot = '<div style="display:flex;justify-content:flex-end;align-items:flex-end;gap:30px;margin-top:26px;page-break-inside:avoid">'
      + (stamp ? '<img src="' + E(stamp) + '" style="max-height:105px;max-width:170px;object-fit:contain">' : '')
      + '<div style="text-align:center;min-width:220px">' + (sig ? '<img src="' + E(sig.img) + '" style="max-height:62px;max-width:210px;display:block;margin:0 auto -4px">' : '<div style="height:56px"></div>')
      + '<div style="border-top:1.5px solid #000;padding-top:4px;font-size:11px;font-weight:700">MASTER' + (master ? ' — ' + E(master.name) : '') + '</div><div style="font-size:10px">' + E(v.name || '') + '</div></div></div>';
    var body = head + tbl + foot;
    return co && typeof twLetterheadWrap === 'function' ? twLetterheadWrap(co, body) : body;
  }
  window.twImoPrint = function () {
    var S = window.__twImo, v = vById(S.vid) || {};
    if (typeof twPrintHtml === 'function') twPrintHtml(imoHtml(), 'IMO Crew List ' + (v.name || ''), true);
    try { audit('IMO crew list printed: ' + (v.name || '') + ' (' + S.rows.length + ' crew)', 'var(--ok)'); } catch (e) {}
  };
  window.twImoExcel = function () {
    if (typeof XLSX === 'undefined') { uiAlert('Excel tool not loaded yet.'); return; }
    var S = window.__twImo, v = vById(S.vid) || {}, g = function (id) { return (($i(id) || {}).value || '').trim(); };
    var aoa = [['IMO CREW LIST'], ['NAME OF SHIP', v.name, 'IMO NO.', g('imo-imo'), 'DATE', dmy(g('imo-date'))], ['FLAG', g('imo-flag'), 'PORT OF ARRIVAL & DEP.', g('imo-port'), 'DATE', dmy(g('imo-pdate'))], ['NEXT PORT', g('imo-next'), 'LAST PORT OF CALL', g('imo-last'), 'DATE', dmy(g('imo-ldate'))], [],
      ['Sr.No.', 'NAME', 'RANK', 'NATIONALITY', 'PLACE OF BIRTH', 'DATE OF BIRTH', 'PASSPORT NO.', 'PASSPORT D.O.E.', 'CDC NO.', 'CDC D.O.E.', 'JOINING DATE', 'PLACE OF JOINING']].concat(S.rows.map(function (r, i) { return [i + 1].concat(IMO_COLS.map(function (k) { return r[k[0]] || ''; })); }));
    var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), 'IMO Crew List'); XLSX.writeFile(wb, 'IMO_Crew_List_' + (v.name || '').replace(/\W+/g, '_') + '_' + todayS() + '.xlsx');
  };
  setInterval(function () {
    ['#p-crew .page-hdr > div:last-child', '#p-crew-list-print .page-hdr > div:last-child'].forEach(function (sel, i) {
      var h = document.querySelector(sel); if (!h || h.querySelector('[data-tw-imo]')) return;
      var b = document.createElement('button'); b.className = 'btn btn-outline btn-sm'; b.setAttribute('data-tw-imo', 1); b.textContent = '🖨 IMO Crew List'; b.onclick = function () { twImoCrewList(); }; h.appendChild(b);
    });
    var cl = document.querySelector('[data-page="crew-list"],[data-page="crewlist"]');
  }, 2000);

  /* ───────────── 3. annual endorsement ───────────── */
  if (typeof twCertRule === 'function') {
    var oRule = twCertRule;
    twCertRule = window.twCertRule = function (name) {
      var r = oRule.apply(this, arguments) || {};
      if (r.annual || r.noExpiry) return r;
      var n = String(name || '').toUpperCase();
      if (/\bS[EU]RV[EA]?Y\b|SURVEY|SERVEY|LOAD ?LINE|\bIOPP\b|\bCLASS(ED)? CERT|SAFETY (CONSTRUCTION|EQUIPMENT)|HARBOU?R CRAFT/.test(n) && !/APPLIED|INSURANCE|SERVICE\b/.test(n)) return Object.assign({}, r, { years: r.years || 5, annual: true });
      return r;
    };
    try { eval('twCertRule = window.twCertRule'); } catch (e) {}
  }
  function yrs(c) { if (!c.issue || !c.expiry) return 0; return Math.round((Date.parse(c.expiry) - Date.parse(c.issue)) / (365.25 * 864e5)); }
  if (typeof twEndorseSchedule === 'function') {
    var oSch = twEndorseSchedule;
    twEndorseSchedule = window.twEndorseSchedule = function (c) {
      if (!c) return [];
      if (c.annual === false) return [];
      var r = twCertRule(c.name), y = yrs(c);
      if (c.annual === true || (r.annual && c.issue)) {
        if (!c.issue) return [];
        var years = y >= 2 ? y : (r.years || 5), out = [], done = (c.endorsements || []).filter(Boolean);
        for (var k = 1; k < years; k++) { var a = new Date(c.issue + 'T00:00:00'); a.setFullYear(a.getFullYear() + k); var due = a.toISOString().slice(0, 10); if (c.expiry && due >= c.expiry) break; out.push({ year: k, due: due, done: done.filter(function (x) { return +x.year === k; })[0] || null }); }
        return out;
      }
      return oSch.apply(this, arguments);
    };
    try { eval('twEndorseSchedule = window.twEndorseSchedule'); } catch (e) {}
  }
  function win(due) { var a = new Date(due + 'T00:00:00'), b = new Date(due + 'T00:00:00'); a.setMonth(a.getMonth() - 3); b.setMonth(b.getMonth() + 3); return [a.toISOString().slice(0, 10), b.toISOString().slice(0, 10)]; }
  window.twEndorseInfo = function (c) {
    if (typeof twNextEndorsement !== 'function') return null; var nx = twNextEndorsement(c); if (!nx) return null;
    var w = win(nx.due), days = Math.round((Date.parse(nx.due) - Date.parse(todayS())) / 864e5);
    return { nx: nx, from: w[0], to: w[1], days: days, open: todayS() >= w[0] && todayS() <= w[1], late: todayS() > w[1] };
  };
  window.twEndorseToggle = function (certId) {
    var c = (DB.certs || []).filter(function (x) { return x && x.id === certId; })[0]; if (!c) return;
    var on = !!twNextEndorsement(c) || (twEndorseSchedule(c) || []).length > 0;
    c.annual = !on; try { saveDB(); syncCollectionToCloud('certs'); } catch (e) {}
    toast(c.annual ? 'Annual endorsement switched ON for ' + c.name : 'Annual endorsement switched OFF for ' + c.name, 'var(--ok)');
    try { if (typeof tvxRender === 'function') tvxRender(); } catch (e) {} try { renderCerts(); } catch (e) {}
  };
  if (typeof tvxRow === 'function') {
    var oRow = tvxRow;
    tvxRow = window.tvxRow = function (it) {
      var h = oRow.apply(this, arguments);
      try {
        if (!it || !it.s || it.s.kind !== 'cert' || it.s.k !== 0 || it.extra) return h;
        var c = it.s.c, inf = twEndorseInfo(c), add = '';
        if (inf) {
          var col = inf.late ? '#dc2626' : inf.open ? '#d97706' : '#64748b';
          add = '<div style="font-size:10.5px;margin-top:3px;color:' + col + ';white-space:nowrap" title="Window ' + fd(inf.from) + ' – ' + fd(inf.to) + '">🖊 Endorse by ' + fd(inf.nx.due) + (inf.late ? ' · overdue' : inf.open ? ' · window open' : '') + '</div>';
        } else if (c.expiry && yrs(c) >= 4 && c.annual !== false && (twEndorseSchedule(c) || []).length) {
          add = '<div style="font-size:10.5px;margin-top:3px;color:#16a34a">🖊 Endorsements done ✓</div>';
        }
        if (add) { var i = h.indexOf('<div class="tvx-act">'); if (i > 0) { var j = h.lastIndexOf('</div>', i); h = h.slice(0, j) + add + h.slice(j); } }
        var mi = h.indexOf('<div class="tvx-menu">');
        if (mi > 0 && c.expiry && yrs(c) >= 2) { var on = (twEndorseSchedule(c) || []).length > 0; h = h.slice(0, mi + 22) + '<button onclick="tvxCloseMenus();twEndorseToggle(\'' + c.id + '\')">🖊 Annual endorsement: ' + (on ? 'ON → switch off' : 'OFF → switch on') + '</button>' + (inf ? '<button onclick="tvxCloseMenus();twEndorse(' + DB.certs.indexOf(c) + ')">✍ Record endorsement ' + inf.nx.year + '</button>' : '') + h.slice(mi + 22); }
      } catch (e) { console.warn('endorse row', e); }
      return h;
    };
    try { eval('tvxRow = window.tvxRow'); } catch (e) {}
  }

  /* ───────────── 4. ticker: more to show ───────────── */
  var TK_EXTRA = [['endorse', '🖊 Annual endorsements due (90 days)', true], ['tide', '🌊 Tide at Sikka — now and next high / low water', true], ['fuellog', '📭 Fuel logs not received', true], ['fuelchk', '⛽ Fuel checks (fuel up, missing, meters)', true],
    ['crewdoc', '👷 Crew documents expiring (30 days)', true], ['swachh', '🌊 Swachh Sagar uploads due', true], ['maint', '🔧 Maintenance due (15 days)', true], ['fuelyday', '⛽ Yesterday\'s fuel use per vessel', false], ['alerts', '🔔 Urgent alerts count per vessel', false]];
  function tkOn(k, d) { var c = (DB.masterConfig && DB.masterConfig.tickerCats) || {}; return c[k] === undefined ? d : c[k] !== false; }
  function tkVesselOn(name) { var m = DB.masterConfig && DB.masterConfig.tickerVessels; if (!m) return true; var v = vs().filter(function (x) { return x.name === name; })[0]; return !v || m[v.id] !== false; }
  window.twTickerExtras = function (config, block, items, priority, S) {
    var t = todayS(), add = function (urgent, page, parts) { (urgent ? priority : items).push(block(page, parts)); };
    if (tkOn('endorse', true)) (DB.certs || []).forEach(function (c) { if (!c) return; var inf = twEndorseInfo(c); if (!inf || inf.days > 90) return; add(inf.late, 'certificates', [[S.yellow, '[ENDORSE / ' + (vById(c.vessel) || {}).name + ']'], [S.white, c.name], [inf.late ? S.red : S.yellow, (inf.late ? '▼ OVERDUE ' : '▲ DUE ') + fd(inf.nx.due)]]); });
    if (tkOn('tide', true) && window.__twTideNow) { var tn = __twTideNow; add(false, 'tides', [[S.cyan, '[TIDE / SIKKA]'], [S.white, (tn.l > 0 ? '+' : '') + tn.l.toFixed(2) + ' m ' + (tn.up ? 'RISING' : 'FALLING')], [S.cyan, tn.next ? 'NEXT ' + tn.next.type + ' ' + tn.next.time : '']]); }
    var C = window.TWFuelCore;
    if (C && tkOn('fuellog', true)) { try { C.missing(DB.hsd || {}, vs(), (DB.masterConfig || {}).fuelLog || {}, t, new Date().toTimeString().slice(0, 5)).forEach(function (m) { add(true, 'fuel', [[S.red, '[FUEL LOG / ' + m.who + ']'], [S.white, 'NOT RECEIVED FOR ' + fd(m.date).toUpperCase()], [S.red, '▼ ASK MASTER']]); }); } catch (e) {} }
    if (C && tkOn('fuelchk', true)) { try { C.checks(DB.hsd || {}, vs(), { today: t, lookback: 7 }).slice(0, 6).forEach(function (c) { add(/gain|loss/.test(c.kind), 'fuel', [[S.red, '[FUEL CHECK / ' + c.who + ']'], [S.white, c.what.slice(0, 90)], [S.yellow, fd(c.date)]]); }); } catch (e) {} }
    if (tkOn('crewdoc', true)) (DB.crew || []).forEach(function (c) { if (!c || c.signOff) return; [['pexp', 'PASSPORT'], ['cdcexp', 'CDC'], ['cexp', 'COC'], ['mexp', 'MEDICAL']].forEach(function (k) { var d = c[k[0]]; if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) return; var n = Math.round((Date.parse(d) - Date.parse(t)) / 864e5); if (n > 30) return; add(n < 0, 'crew', [[S.magenta, '[CREW / ' + ((vById(c.vessel) || {}).name || '') + ']'], [S.white, c.name + ' — ' + k[1]], [n < 0 ? S.red : S.yellow, n < 0 ? '▼ EXPIRED' : '▲ ' + n + ' DAYS']]); }); });
    if (tkOn('swachh', true) && typeof twSwachhItems === 'function') { try { twSwachhItems().forEach(function (it) { if (it.ss && it.ss.choose) return; add(false, 'fuel', [[S.cyan, '[SWACHH SAGAR / ' + it.who + ']'], [S.white, it.what.replace(/^Swachh Sagar — /, '').toUpperCase()], [S.yellow, 'DUE ' + fd(it.date)]]); }); } catch (e) {} }
    if (tkOn('maint', true)) (DB.maint || []).forEach(function (m) { if (!m || !m.next || /complet/i.test(m.status || '') && !m.next) return; var n = Math.round((Date.parse(m.next) - Date.parse(t)) / 864e5); if (isNaN(n) || n > 15) return; add(n < 0, 'maintenance', [[S.yellow, '[MAINT / ' + ((vById(m.vessel) || {}).name || '') + ']'], [S.white, m.type || m.desc || 'Maintenance'], [n < 0 ? S.red : S.yellow, n < 0 ? '▼ OVERDUE' : '▲ ' + n + ' DAYS']]); });
    if (C && tkOn('fuelyday', false)) { try { var by = C.days(DB.hsd || {}), y = new Date(Date.now() - 864e5).toISOString().slice(0, 10); vs().forEach(function (v) { var d = (by[v.id] || []).filter(function (x) { return x.date === y; })[0]; if (d) add(false, 'fuel', [[S.green, '[' + v.name + ' / YESTERDAY]'], [S.white, Math.round(d.used) + ' L USED · M/E ' + Math.floor(d.meMin / 60) + ':' + ('0' + d.meMin % 60).slice(-2) + ' H'], [S.green, 'ROB ' + (d.close != null ? Math.round(d.close) + ' L' : '—')]]); }); } catch (e) {} }
    if (tkOn('alerts', false) && typeof twAlertItems === 'function') { try { var cnt = {}; twAlertItems().forEach(function (i) { if (!i.ack && !i.done && (i.sev === 'overdue' || i.sev === 'urgent')) cnt[i.who] = (cnt[i.who] || 0) + 1; }); Object.keys(cnt).forEach(function (k) { add(false, 'due', [[S.red, '[ALERTS / ' + k + ']'], [S.white, cnt[k] + ' URGENT'], [S.red, '▼ OPEN ALERTS']]); }); } catch (e) {} }
    /* vessels switched off for the ticker */
    var m = DB.masterConfig && DB.masterConfig.tickerVessels;
    if (m) { var off = vs().filter(function (v) { return m[v.id] === false; }).map(function (v) { return String(v.name).toUpperCase(); });
      if (off.length) [items, priority].forEach(function (arr) { for (var i = arr.length - 1; i >= 0; i--) { var s = String(arr[i]).toUpperCase(); if (off.some(function (n) { return s.indexOf('/ ' + n + ']') >= 0 || s.indexOf('[' + n + ' /') >= 0 || s.indexOf('(' + n + ')') >= 0; })) arr.splice(i, 1); } }); }
    var max = +((DB.masterConfig || {}).tickerMax) || 0; if (max > 0) { var all = priority.length + items.length; if (all > max) { var keepP = Math.min(priority.length, max); priority.splice(keepP); items.splice(Math.max(0, max - keepP)); } }
  };
  if (typeof renderTickerSettingsPage === 'function') {
    var oTk = renderTickerSettingsPage;
    renderTickerSettingsPage = window.renderTickerSettingsPage = function () {
      var r = oTk.apply(this, arguments);
      try {
        var host = $i('p-ticker-settings'); if (!host || !boss()) return r;
        var grid = host.querySelector('[style*="grid-template-columns:repeat(auto-fit,minmax(300px"]'); if (!grid) return r;
        var tv = (DB.masterConfig || {}).tickerVessels || {};
        var card = document.createElement('div'); card.className = 'data-card'; card.style.padding = '14px';
        card.innerHTML = '<div style="font-weight:800;margin-bottom:6px">More to show</div>' + TK_EXTRA.map(function (k) { return '<label style="display:flex;gap:8px;align-items:center;font-size:12.5px;padding:5px 0"><input type="checkbox"' + (tkOn(k[0], k[2]) ? ' checked' : '') + ' onchange="twTkCat(\'' + k[0] + '\',this.checked)"> ' + k[1] + '</label>'; }).join('');
        var card2 = document.createElement('div'); card2.className = 'data-card'; card2.style.padding = '14px';
        card2.innerHTML = '<div style="font-weight:800;margin-bottom:6px">Which vessels</div>' + vs().map(function (v) { return '<label style="display:flex;gap:8px;align-items:center;font-size:12.5px;padding:5px 0"><input type="checkbox"' + (tv[v.id] !== false ? ' checked' : '') + ' onchange="twTkVessel(\'' + v.id + '\',this.checked)"> 🚢 ' + E(v.name) + '</label>'; }).join('')
          + '<div class="fg" style="margin-top:10px"><label class="fl">Show at most (items, 0 = all)</label><input class="fi" type="number" min="0" style="width:110px" value="' + (+((DB.masterConfig || {}).tickerMax) || 0) + '" onchange="twTkSet(\'tickerMax\',+this.value||0)"></div>';
        grid.insertBefore(card2, grid.children[2] || null); grid.insertBefore(card, card2);
      } catch (e) { console.warn('ticker settings extra', e); }
      return r;
    };
    try { eval('renderTickerSettingsPage = window.renderTickerSettingsPage'); } catch (e) {}
  }
  window.twTkVessel = function (vid, on) { DB.masterConfig = DB.masterConfig || {}; var m = Object.assign({}, DB.masterConfig.tickerVessels || {}); m[vid] = !!on; DB.masterConfig.tickerVessels = m; if (typeof twTkSave === 'function') twTkSave(); else { saveDB(); try { renderLiveTickerBar(); } catch (e) {} } };

  /* ───────────── 5. signatures, stamps & letterheads ───────────── */
  function cos() { return (DB.companies || []).filter(Boolean); }
  function stampsOf(c) { var out = []; var main = c.stampImage || c.stamp; if (main) out.push({ id: 'main', name: 'Company stamp', img: main }); (c.extraStamps || []).forEach(function (s) { if (s && s.img) out.push(s); }); return out; }
  function stampOptions() { var o = '<option value="">— no stamp —</option>'; cos().forEach(function (c) { stampsOf(c).forEach(function (s) { o += '<option value="' + E(s.img) + '">' + E(c.name + ' — ' + s.name) + '</option>'; }); }); return o; }
  window.twStampOptions = stampOptions;
  function ftype(u) { var p = String(u || ''); try { var m = p.match(/\/o\/([^?]+)/); if (m) p = decodeURIComponent(m[1]); } catch (e) {} if (/^data:image/.test(p) || /\.(png|jpe?g|webp|gif)$/i.test(p)) return 'img'; if (/^data:application\/pdf/.test(p) || /\.pdf$/i.test(p)) return 'pdf'; return 'file'; }
  function tile(title, img, btns) {
    var t = ftype(img), prev = t === 'img' ? '<img src="' + E(img) + '" style="max-width:100%;max-height:90px;object-fit:contain">' : '<div style="font-size:34px">' + (t === 'pdf' ? '📄' : '📎') + '</div>';
    return '<div style="background:var(--bg2,#f8fafc);border:1px solid var(--b2);border-radius:10px;padding:10px;text-align:center"><div style="height:96px;display:flex;align-items:center;justify-content:center;background:#fff;border-radius:8px;margin-bottom:6px">' + prev + '</div>'
      + '<div style="font-size:11.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' + E(title) + '">' + E(title) + '</div><div style="display:flex;gap:4px;justify-content:center;margin-top:6px;flex-wrap:wrap">' + btns + '</div></div>';
  }
  function section() {
    var canA = boss();
    var html = '<div class="data-card" style="padding:14px;margin-bottom:16px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><div style="font-weight:800;font-size:15px">✍️ Signatures, stamps & letterheads in use</div>'
      + (canA ? '<div style="display:flex;gap:6px"><button class="btn btn-primary btn-sm" onclick="twOpenSignatures()">＋ Add signature</button><button class="btn btn-outline btn-sm" onclick="twAddStamp()">＋ Add stamp</button></div>' : '') + '</div>'
      + '<div style="font-size:11.5px;color:var(--t3);margin:4px 0 10px">These are used when you print letters, crew lists, delivery notes and reports. Letterheads and the main stamp are changed in ✏️ Edit Company.</div>';
    var sig = typeof twSignatures === 'function' ? twSignatures() : [];
    html += '<div style="font-weight:700;font-size:12px;margin:6px 0">Signatures (' + sig.length + ')</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px">'
      + (sig.length ? sig.map(function (s) { return tile(s.name + (s.desig ? ' — ' + s.desig : ''), s.img, '<button class="btn btn-ghost btn-sm" onclick="twViewFile(\'' + E(s.img) + '\',\'Signature.png\')">👁</button>' + (canA ? '<button class="btn btn-ghost btn-sm" style="color:var(--err)" onclick="twSigDelete(\'' + s.id + '\')">🗑</button>' : '')); }).join('') : '<div style="font-size:12px;color:var(--t3)">No signatures saved yet.</div>') + '</div>';
    cos().forEach(function (c) {
      var lh = c.letterheadImage || c.letterhead, tiles = [];
      if (lh) tiles.push(tile('Letterhead', lh, '<button class="btn btn-ghost btn-sm" onclick="previewCompanyLetterhead(\'' + c.id + '\')">👁</button>'));
      if (c.logo) tiles.push(tile('Logo', c.logo, '<button class="btn btn-ghost btn-sm" onclick="twViewFile(\'' + E(c.logo) + '\',\'Logo.png\')">👁</button>'));
      stampsOf(c).forEach(function (s) { tiles.push(tile(s.name, s.img, '<button class="btn btn-ghost btn-sm" onclick="twViewFile(\'' + E(s.img) + '\',\'Stamp.png\')">👁</button>' + (canA && s.id !== 'main' ? '<button class="btn btn-ghost btn-sm" style="color:var(--err)" onclick="twStampDelete(\'' + c.id + '\',\'' + s.id + '\')">🗑</button>' : ''))); });
      html += '<div style="font-weight:700;font-size:12px;margin:12px 0 6px">🏢 ' + E(c.name) + '</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px">' + (tiles.join('') || '<div style="font-size:12px;color:var(--t3)">Nothing uploaded — use ✏️ Edit Company.</div>') + '</div>';
    });
    return html + '</div>';
  }
  if (typeof renderLetterheadVault === 'function') {
    var oLV = renderLetterheadVault;
    renderLetterheadVault = window.renderLetterheadVault = function () {
      var r = oLV.apply(this, arguments);
      try { var el = $i('letterhead-vault-body'); if (el && !/Access Restricted/.test(el.innerHTML)) el.insertAdjacentHTML('afterbegin', section()); } catch (e) { console.warn('vault section', e); }
      return r;
    };
    try { eval('renderLetterheadVault = window.renderLetterheadVault'); } catch (e) {}
    try { if (typeof PAGE_HOOKS !== 'undefined') PAGE_HOOKS['letterhead-vault'] = 'renderLetterheadVault'; } catch (e) {}
  }
  window.twSigDelete = function (id) { if (!confirm('Remove this signature?')) return; DB.signatures = (DB.signatures || []).filter(function (s) { return s && s.id !== id; }); try { saveDB(); syncCollectionToCloud('signatures'); } catch (e) {} renderLetterheadVault(); };
  window.twStampDelete = function (cid, sid) { var c = cos().filter(function (x) { return x.id === cid; })[0]; if (!c || !confirm('Remove this stamp?')) return; c.extraStamps = (c.extraStamps || []).filter(function (s) { return s && s.id !== sid; }); try { saveDB(); syncCollectionToCloud('companies'); } catch (e) {} renderLetterheadVault(); };
  window.twAddStamp = function () {
    var o = $i('tw-addst'); if (o) o.remove();
    var w = document.createElement('div'); w.id = 'tw-addst'; w.className = 'overlay on'; w.style.zIndex = 10080;
    w.innerHTML = '<div class="modal" style="max-width:460px"><div class="modal-title">＋ Add a stamp</div>'
      + '<div class="fg"><label class="fl">Company</label><select class="fi" id="st-co">' + cos().map(function (c) { return '<option value="' + E(c.id) + '">' + E(c.name) + '</option>'; }).join('') + '</select></div>'
      + '<div class="fg"><label class="fl">Name of this stamp</label><input class="fi" id="st-name" placeholder="e.g. Ship stamp BURAQ 12 / Round seal / Received stamp"></div>'
      + '<div class="fg"><label class="fl">Picture of the stamp (PNG / JPG — white background is removed)</label><input class="fi" type="file" id="st-file" accept="image/*"></div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-addst\').remove()">Cancel</button><button class="btn btn-primary" id="st-ok">Save</button></div></div>';
    document.body.appendChild(w);
    $i('st-ok').onclick = function () {
      var f = $i('st-file').files[0], name = $i('st-name').value.trim(), c = cos().filter(function (x) { return x.id === $i('st-co').value; })[0];
      if (!f || !name || !c) { uiAlert('Choose the company, give the stamp a name and pick the picture.'); return; }
      var img = new Image(), rd = new FileReader();
      rd.onload = function () { img.onload = function () { var go = function (png) { if (!png) { uiAlert('Could not read the picture.'); return; } c.extraStamps = (c.extraStamps || []).concat([{ id: uidX(), name: name, img: png, at: new Date().toISOString(), by: window.CU ? CU.name : '' }]); try { saveDB(); syncCollectionToCloud('companies'); } catch (e) {} w.remove(); toast('Stamp saved ✓', 'var(--ok)'); renderLetterheadVault(); }; if (typeof twCleanSignature === 'function') twCleanSignature(img, go); else go(rd.result); }; img.src = rd.result; };
      rd.readAsDataURL(f);
    };
  };
  /* letter composer: choose which stamp */
  if (typeof twOpenLetterComposer === 'function') {
    var oComp = twOpenLetterComposer;
    twOpenLetterComposer = window.twOpenLetterComposer = function () {
      var r = oComp.apply(this, arguments);
      try {
        var chk = $i('tw-lc-stamp'); if (chk && !$i('tw-lc-stamp-pick')) {
          var co = typeof twFindCompany === 'function' ? twFindCompany(($i('tw-lc-co') || {}).value) : null;
          var sel = document.createElement('select'); sel.className = 'fi'; sel.id = 'tw-lc-stamp-pick'; sel.style.cssText = 'width:auto;max-width:220px'; sel.innerHTML = stampOptions();
          var main = co && (co.stampImage || co.stamp); if (main) sel.value = main;
          chk.parentNode.style.display = 'none'; chk.parentNode.insertAdjacentElement('afterend', sel);
          sel.onchange = function () { chk.checked = !!sel.value; }; chk.checked = !!sel.value;
        }
      } catch (e) { console.warn('stamp pick', e); }
      return r;
    };
    try { eval('twOpenLetterComposer = window.twOpenLetterComposer'); } catch (e) {}
  }
  if (typeof twSignatureBlock === 'function') {
    var oSB = twSignatureBlock;
    twSignatureBlock = window.twSignatureBlock = function (sigId, withStamp, company) {
      var pick = $i('tw-lc-stamp-pick');
      if (pick && pick.value && withStamp && company) { var c2 = Object.assign({}, company, { stampImage: pick.value, stamp: pick.value }); var a = Array.prototype.slice.call(arguments); a[2] = c2; return oSB.apply(this, a); }
      return oSB.apply(this, arguments);
    };
    try { eval('twSignatureBlock = window.twSignatureBlock'); } catch (e) {}
  }
})();
