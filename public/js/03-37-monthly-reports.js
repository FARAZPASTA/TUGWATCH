/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.31.0 — monthly reports
   • 📑 Monthly report: pick a month (and a vessel or all) →
       Excel pack (summary + 16 sheets) or a printable PDF per vessel on the company letterhead
   • Reachable from Reports and from Alerts
   • Email settings: monthly report on the 1st (Excel attached) and weekly summary every Monday
   ═══════════════════════════════════════════════════════════════════════ */
function twRepLastMonth() { var d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return d.toISOString().slice(0, 7); }
function twRepMissingFn(v) {
  return (typeof TVX_FOLDERS !== 'undefined' ? TVX_FOLDERS : []).filter(function (f) {
    if (!f[3]) return false; var s = typeof twFolderStatus === 'function' ? twFolderStatus(v, f[0]) : null; return s && s.s === 'miss';
  }).map(function (f) { return f[2]; });
}
function twRepPack(month, vid) {
  var co = (DB.companies || []).filter(Boolean)[0] || {};
  return TWPack.monthly(DB, month, { vessel: vid || '', missingFn: twRepMissingFn, today: today(), company: co.name || DB.masterName || '' });
}
function twMonthlyReport() {
  var old = document.getElementById('tw-rep'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-rep'; m.className = 'overlay on'; m.style.zIndex = 10070;
  m.innerHTML = '<div class="modal" style="max-width:520px"><div class="modal-title">📑 Monthly report</div>'
    + '<div class="modal-sub">Certificates, what is due next month, missing documents, NDC / port clearance / voyage permission / surveys, voyages, running hours & fuel, bunker, maintenance & drydock, deficiencies, crew & documents, crew movements, expenses, invoices and salaries.</div>'
    + '<div class="fr2"><div class="fg"><label class="fl">Month</label><input type="month" class="fi" id="tw-rep-m" value="' + twRepLastMonth() + '"></div>'
    + '<div class="fg"><label class="fl">Vessel</label><select class="fi" id="tw-rep-v"><option value="">All vessels</option>' + (DB.vessels || []).filter(Boolean).map(function (v) { return '<option value="' + twEsc(v.id) + '">' + twEsc(v.name) + '</option>'; }).join('') + '</select></div></div>'
    + '<div id="tw-rep-prev" style="font-size:12px;color:var(--t3);min-height:18px;margin:4px 0 8px"></div>'
    + '<div class="modal-footer" style="flex-wrap:wrap;gap:6px"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-rep\').remove()">Close</button>'
    + '<button class="btn btn-outline" onclick="twRepPdf()">🖨 PDF on letterhead</button><button class="btn btn-primary" onclick="twRepExcel()">📊 Excel</button></div></div>';
  document.body.appendChild(m);
  var prev = function () {
    try {
      var P = twRepPack(document.getElementById('tw-rep-m').value, document.getElementById('tw-rep-v').value), t = P.totals;
      document.getElementById('tw-rep-prev').innerHTML = '<b>' + twEsc(P.range.label) + ':</b> ' + t.voyages + ' voyages · ' + Math.round(t.fuel).toLocaleString('en-IN') + ' L fuel · ' + t.mDone + ' maintenance done · ' + t.dRaised + ' deficiencies raised, ' + t.dOpen + ' open · ' + P.due.length + ' items due in ' + twEsc(P.range.nextLabel) + ' · ' + P.missing.length + ' documents missing';
    } catch (e) { document.getElementById('tw-rep-prev').textContent = ''; console.warn(e); }
  };
  document.getElementById('tw-rep-m').onchange = prev; document.getElementById('tw-rep-v').onchange = prev; prev();
}
function twRepExcel() {
  var month = document.getElementById('tw-rep-m').value, vid = document.getElementById('tw-rep-v').value; if (!month) return;
  var P = twRepPack(month, vid), vn = vid ? vname(vid) : 'Fleet';
  twExcelDownload(P.sheets, 'TugWatch_Monthly_' + vn + '_' + month);
  try { audit('Monthly report (Excel) ' + P.range.label + ' — ' + vn, 'var(--accent)'); } catch (e) {}
}
function twRepPdf() {
  var month = document.getElementById('tw-rep-m').value, vid = document.getElementById('tw-rep-v').value; if (!month) return;
  var list = vid ? [vid] : (DB.vessels || []).filter(Boolean).map(function (v) { return v.id; });
  var T = TWPack.table, F = TWPack.fmt, E = TWPack.esc;
  var body = list.map(function (id, n) {
    var P = twRepPack(month, id), s = P.perVessel[id] || {}, R = P.range;
    var sh = {}; P.sheets.forEach(function (x) { sh[x.name] = x.rows; });
    var kpi = [['Certificates valid', s.valid], ['Expiring ≤30 d', s.soon], ['Expired', s.expired], ['Missing documents', s.missing], ['Due next month', s.dueNext], ['Voyages', s.voyages], ['Distance (NM)', Math.round(s.dist)], ['Fuel used (L)', Math.round(s.fuel)], ['Bunker received (L)', Math.round(s.bunker)], ['ME running hrs', Math.round(s.hrs * 10) / 10], ['Maintenance done', s.mDone], ['Deficiencies open', s.dOpen]];
    var cut = function (rows, cols) { return rows ? rows.map(function (r) { return cols.map(function (i) { return r[i]; }); }) : []; };
    var sec = function (t, rows) { return '<h3 style="font-size:13px;margin:14px 0 4px;color:#0B2545;border-bottom:2px solid #0B2545;padding-bottom:3px">' + E(t) + '</h3>' + T(rows); };
    var apps = ['NDC', 'Port clearances', 'Voyage permissions', 'Surveys'].map(function (k) { return sh[k] && sh[k].length > 1 ? sec(k, cut(sh[k], [1, 2, 5, 6, 7, 8, 9])) : ''; }).join('');
    return '<div style="' + (n ? 'page-break-before:always;' : '') + 'font-family:Arial,sans-serif;color:#0f172a">'
      + '<h2 style="margin:0 0 2px;font-size:18px">Monthly vessel report — ' + E(s.name || vname(id)) + '</h2><div style="font-size:12px;color:#475569;margin-bottom:10px">' + E(R.label) + ' (' + F(R.from) + ' to ' + F(R.to) + ')</div>'
      + '<table style="width:100%;border-collapse:separate;border-spacing:6px"><tr>' + kpi.map(function (k, i) { return (i && i % 4 === 0 ? '</tr><tr>' : '') + '<td style="border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px;width:25%"><div style="font-size:18px;font-weight:800">' + E(k[1] || 0) + '</div><div style="font-size:10.5px;color:#64748b">' + E(k[0]) + '</div></td>'; }).join('') + '</tr></table>'
      + sec('Certificates (status on ' + F(R.to) + ')', cut(sh['Certificates'], [1, 2, 3, 4, 5]))
      + sec('Due in ' + R.nextLabel, cut(sh['Due ' + R.nextLabel], [0, 1, 2]))
      + (sh['Missing documents'] && sh['Missing documents'].length > 1 ? sec('Documents not uploaded', cut(sh['Missing documents'], [1])) : '')
      + apps
      + (sh['Voyages'].length > 1 ? sec('Voyages', cut(sh['Voyages'], [1, 3, 4, 5, 6, 7])) : '')
      + (sh['Maintenance & drydock'].length > 1 ? sec('Maintenance & drydock', cut(sh['Maintenance & drydock'], [1, 2, 3, 4, 5, 7])) : '')
      + (sh['Deficiencies'].length > 1 ? sec('Deficiencies', cut(sh['Deficiencies'], [1, 2, 3, 4, 5, 7])) : '')
      + (sh['Crew & documents'].length > 1 ? sec('Crew & documents', cut(sh['Crew & documents'], [1, 2, 3, 4, 5, 6])) : '')
      + '<div style="font-size:10px;color:#94a3b8;margin-top:12px">Prepared by ' + E(CU ? CU.name : '') + ' on ' + F(today()) + ' · TugWatch</div></div>';
  }).join('');
  var v0 = (DB.vessels || []).filter(function (v) { return v && v.id === list[0]; })[0] || {};
  var coId = v0.company || ((DB.companies || []).filter(Boolean)[0] || {}).id;
  var title = 'Monthly report — ' + (vid ? vname(vid) : 'all vessels') + ' — ' + TWPack.range(month).label;
  if (typeof twDocEditor === 'function') twDocEditor({ title: title, html: body, companyId: coId, font: 'Arial' });
  else twPrintHtml(body, title);
  try { audit('Monthly report (PDF) ' + title, 'var(--accent)'); } catch (e) {}
}
Object.assign(window, { twMonthlyReport: twMonthlyReport, twRepExcel: twRepExcel, twRepPdf: twRepPdf });

/* entry points: Reports page card + Alerts page button */
(function () {
  if (typeof renderReports === 'function') {
    var o = renderReports;
    renderReports = window.renderReports = function () {
      var r = o.apply(this, arguments);
      try {
        var host = document.getElementById('reports-content'); if (host && !host.querySelector('.tw-rep-card')) {
          var c = document.createElement('div'); c.className = 'data-card tw-rep-card'; c.style.cssText = 'padding:14px 16px;margin-bottom:12px;display:flex;gap:12px;align-items:center;cursor:pointer;border:2px solid #1877f2';
          c.innerHTML = '<div style="font-size:28px">📑</div><div style="flex:1"><b style="font-size:14px">Monthly fleet report</b><div style="font-size:12px;color:var(--t3)">Pick a month: Excel pack for the whole fleet, or a PDF per vessel on your letterhead.</div></div><button class="btn btn-primary btn-sm">Open</button>';
          c.onclick = twMonthlyReport; host.insertBefore(c, host.children[1] || null);
        }
      } catch (e) {}
      return r;
    };
  }
  if (typeof renderAlertsCentre === 'function') {
    var oa = renderAlertsCentre;
    renderAlertsCentre = window.renderAlertsCentre = function () {
      var r = oa.apply(this, arguments);
      try { var b = document.querySelector('#p-due [onclick="twAlExcel()"]'); if (b && !document.querySelector('#p-due .tw-rep-btn')) b.insertAdjacentHTML('afterend', '<button class="btn btn-outline btn-sm tw-rep-btn" onclick="twMonthlyReport()">📑 Monthly report</button>'); } catch (e) {}
      return r;
    };
    try { if (typeof PAGE_HOOKS !== 'undefined') PAGE_HOOKS.due = 'renderAlertsCentre'; window.renderDuePage = renderAlertsCentre; } catch (e) {}
  }
})();

/* email card: monthly + weekly */
(function () {
  if (typeof twDigestCard !== 'function') return;
  var o = twDigestCard;
  twDigestCard = window.twDigestCard = function () {
    var r = o.apply(this, arguments);
    try {
      var box = document.getElementById('tw-digest-box'), save = box && box.querySelector('[onclick^="twDigestSave"]'); if (!save || box.querySelector('#tw-dg-month')) return r;
      var c = twDigestCfg();
      save.parentNode.insertAdjacentHTML('beforebegin', '<div style="border-top:1px dashed var(--b2);margin:6px 0 10px;padding-top:10px;display:grid;gap:6px">'
        + '<label style="font-size:12px;display:flex;gap:6px;align-items:center"><input type="checkbox" id="tw-dg-month" ' + (c.monthly !== false ? 'checked' : '') + '> 📑 <b>Monthly report</b> on the 1st at 08:30 — last month, Excel attached</label>'
        + '<label style="font-size:12px;display:flex;gap:6px;align-items:center"><input type="checkbox" id="tw-dg-week" ' + (c.weekly !== false ? 'checked' : '') + '> 🗓 <b>Weekly summary</b> every Monday at 08:15 — last week + next 2 weeks</label>'
        + '<div style="font-size:11px;color:var(--t3)">Same recipients as above.</div></div>');
      save.parentNode.insertAdjacentHTML('beforeend', '<button class="btn btn-outline btn-sm" onclick="twDigestTestKind(\'monthly\')">📑 Send monthly now</button><button class="btn btn-outline btn-sm" onclick="twDigestTestKind(\'weekly\')">🗓 Send weekly now</button>');
    } catch (e) { console.warn(e); }
    return r;
  };
  var os = twDigestSave;
  twDigestSave = window.twDigestSave = function (silent) {
    var c = os.apply(this, arguments);
    var a = document.getElementById('tw-dg-month'), b = document.getElementById('tw-dg-week');
    if (a) c.monthly = a.checked; if (b) c.weekly = b.checked;
    saveDB(); try { TWSync.syncNow(['masterConfig']); } catch (e) {}
    return c;
  };
})();
function twDigestTestKind(kind) {
  var c = twDigestSave(true);
  if (!c.from || !c.emails.length) return uiAlert('Enter the email address to send from and at least one address to send to.');
  var u = FB_AUTH && FB_AUTH.currentUser; if (!u) return uiAlert('Sign out and sign in again first (secure sign-in needed).');
  toast('Preparing the ' + kind + ' email…', 'var(--accent)');
  (window.TWSync && TWSync.syncNow ? TWSync.syncNow(['masterConfig']) : Promise.resolve()).catch(function () {}).then(function () { return u.getIdToken(); }).then(function (tok) {
    return fetch(TW_FN_BASE + '/digestNow', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ data: { kind: kind } }) });
  }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { r: r, j: j }; }); }).then(function (x) {
    if (x.j && x.j.result && x.j.result.sent) return toast((kind === 'monthly' ? 'Monthly report' : 'Weekly summary') + ' sent ✓', 'var(--ok)');
    var msg = (x.j && x.j.error && x.j.error.message) || ('HTTP ' + x.r.status);
    if (/kind|unknown/i.test(msg) || x.r.status === 404) msg = 'The cloud part needs updating: run UPDATE_DAILY_EMAIL.command from the 9.31.0 folder.';
    uiAlert('Not sent:\n\n' + msg);
  }).catch(function (e) { uiAlert('Not sent:\n\n' + (e && e.message || e)); });
}
window.twDigestTestKind = twDigestTestKind;
