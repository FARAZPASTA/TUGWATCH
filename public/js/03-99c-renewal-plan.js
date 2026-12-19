/* ═══════════════════════════════════════════════════════════════════════
   TugWatch 9.85 — Ready to sail?, 12-month renewal plan, reason to remove an alert
   • ✔ Ready to sail?  For a vessel and job dates: certificates & licences, insurance,
     crew COC / medical / passport valid till the job ends; NDC (and port clearance /
     voyage permission) in; no missing statutory documents; open deficiencies; safety
     equipment. On Mobilisation rows, the Mobilisation page and its alerts.
   • 📅 12-month plan: every renewal falling due month by month with the expected fee
     (last fee paid, or the amount you type) and monthly totals — Excel too.
   • Snoozing / removing an alert or a warning needs a reason (kept in the Activity Log).
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  var $i = function (id) { return document.getElementById(id); };
  var E = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var td = function () { return typeof today === 'function' ? today() : new Date().toISOString().slice(0, 10); };
  var fd = function (d) { return d ? (typeof fmtDate === 'function' ? fmtDate(d) : d) : '—'; };
  var vn = function (id) { return typeof vname === 'function' ? vname(id) : id; };
  var L = function (c) { return (DB[c] || []).filter(Boolean); };
  var addD = function (d, n) { return new Date(Date.parse(String(d).slice(0, 10) + 'T00:00:00') + n * 864e5).toISOString().slice(0, 10); };
  var dd = function (d) { return d ? Math.round((Date.parse(String(d).slice(0, 10) + 'T00:00:00') - Date.parse(td() + 'T00:00:00')) / 864e5) : null; };
  var inr = function (n) { return '₹' + Math.round(+n || 0).toLocaleString('en-IN'); };
  var normT = function (s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9&]+/g, ' ').trim(); };
  var keyOf = function (label) { return normT(label).replace(/\s+/g, '_').slice(0, 60); };

  /* ═════════════ ✔ READY TO SAIL? ═════════════ */
  function rts(vid, from, to, mob) {
    var out = { bad: [], warn: [], ok: [] }, v = L('vessels').filter(function (x) { return x.id === vid; })[0] || {};
    var judge = function (label, exp, page, extra) {
      if (!exp) return;
      exp = String(exp).slice(0, 10);
      if (exp < from) out.bad.push({ t: label, d: 'EXPIRED on ' + fd(exp), page: page, x: extra });
      else if (exp < to) out.bad.push({ t: label, d: 'expires ' + fd(exp) + ' — before the job ends (' + fd(to) + ')', page: page, x: extra });
      else if (exp < addD(to, 30)) out.warn.push({ t: label, d: 'expires ' + fd(exp) + ', soon after the job', page: page, x: extra });
      else out.ok.push({ t: label, d: 'valid till ' + fd(exp), page: page });
    };
    /* certificates & licences */
    L('certs').filter(function (c) { return c.vessel === vid; }).forEach(function (c) {
      if (typeof twCertRule === 'function' && twCertRule(c.name).noExpiry) return;
      var ren = c.renewal && c.renewal.status === 'applied' ? ' · renewal applied ' + fd(c.renewal.appliedOn) : '';
      judge('📜 ' + c.name, c.expiry, 'certificates', ren);
    });
    judge('🛡️ H&M insurance', v.hmTo, 'vessels'); judge('🛡️ P&I cover', v.piExpiry, 'vessels');
    /* statutory documents missing */
    try {
      (typeof TVX_FOLDERS !== 'undefined' ? TVX_FOLDERS : []).forEach(function (f) {
        if (!f[3]) return; var s = typeof twFolderStatus === 'function' ? twFolderStatus(v, f[0]) : null;
        if (s && s.s === 'miss') out.bad.push({ t: '❗ ' + f[2], d: 'not uploaded in the Document Vault', page: 'vault' });
      });
    } catch (e) {}
    /* crew on board */
    var crew = L('crew').filter(function (m) { return m.vessel === vid && !/sign.?off|signed off|left|ex.?crew|inactive/i.test(m.status || ''); });
    if (!crew.length) out.warn.push({ t: '👷 Crew', d: 'nobody is on this vessel in the crew list', page: 'crew' });
    crew.forEach(function (m) { [['cexp', 'COC'], ['mexp', 'Medical'], ['pexp', 'Passport']].forEach(function (k) { if (m[k[0]]) judge('👷 ' + m.name + ' — ' + k[1], m[k[0]], 'crew'); else if (k[0] !== 'pexp') out.warn.push({ t: '👷 ' + m.name + ' — ' + k[1], d: 'no expiry date entered', page: 'crew' }); }); });
    /* NDC, port clearance, voyage permission */
    var near = function (r, dk) { var d = String(r[dk] || r.issueDate || r.receivedDate || '').slice(0, 10); return d && d >= addD(from, -20) && d <= to; };
    var rec = function (r) { return /RECEIVED|COMPLETED|APPROVED/i.test(r.status || 'Received'); };
    var ndc = L('ndcRecords').filter(function (r) { return r.vessel === vid && rec(r) && near(r, 'sailDate'); });
    if (mob && mob.ndcNo) out.ok.push({ t: '⚓ NDC', d: 'No. ' + mob.ndcNo + ' (from the mobilisation)', page: 'ndc' });
    else if (ndc.length) out.ok.push({ t: '⚓ NDC', d: 'No. ' + (ndc[0].ndcNo || '—') + ', ' + fd(ndc[0].issueDate || ndc[0].sailDate), page: 'ndc' });
    else { var ap = L('ndcRecords').filter(function (r) { return r.vessel === vid && /APPLIED/i.test(r.status || ''); }); out.bad.push({ t: '⚓ NDC', d: ap.length ? 'applied ' + fd(ap[0].appliedDate) + ' — not received yet' : 'no NDC for this sailing', page: 'ndc' }); }
    [['portClearances', '🛃 Port clearance', 'port-clearance', 'sailDate'], ['voyagePermissions', '🧭 Voyage permission', 'voyage-permission', 'voyageDate']].forEach(function (x) {
      var got = L(x[0]).filter(function (r) { return r.vessel === vid && rec(r) && near(r, x[3]); });
      if (got.length) out.ok.push({ t: x[1], d: 'received ' + fd(got[0].issueDate || got[0].receivedDate || got[0][x[3]]), page: x[2] });
      else out.warn.push({ t: x[1], d: 'none for these dates — needed only if this sailing requires it', page: x[2] });
    });
    /* deficiencies */
    L('defs').filter(function (d) { return d.vessel === vid && !/clos|done|rectif|complete/i.test(d.status || ''); }).forEach(function (d) {
      (/crit|high/i.test(d.sev || '') ? out.bad : out.warn).push({ t: '⚠️ Deficiency', d: String(d.desc || '').slice(0, 90) + (d.date ? ' (open since ' + fd(d.date) + ')' : ''), page: 'deficiency' });
    });
    /* safety equipment */
    L('safetyItems').filter(function (s) { return s.vessel === vid; }).forEach(function (s) {
      var due = s.expiry || ''; if (!due && s.lastDone && +s.months) { var x = new Date(s.lastDone + 'T00:00:00'); x.setMonth(x.getMonth() + +s.months); due = x.toISOString().slice(0, 10); }
      if (due && due < to) out[due < from ? 'bad' : 'warn'].push({ t: '🧯 ' + s.item, d: (due < from ? 'EXPIRED ' : 'expires ') + fd(due), page: 'safety-equip' });
    });
    return out;
  }
  window.twReadyToSail = function (vid, from, to, mobId) {
    var mob = mobId ? L('mobilisations').filter(function (m) { return m.id === mobId; })[0] : null;
    vid = vid || (mob && mob.vessel) || ((L('vessels')[0] || {}).id); from = from || (mob && mob.mobDate) || td(); to = to || addD(from, 30);
    var R = rts(vid, from, to, mob), old = $i('tw-rts'); if (old) old.remove();
    var verdict = R.bad.length ? ['bad', '❌ NOT ready — ' + R.bad.length + ' problem' + (R.bad.length > 1 ? 's' : '')] : R.warn.length ? ['warn', '⚠ Ready, with ' + R.warn.length + ' point' + (R.warn.length > 1 ? 's' : '') + ' to check'] : ['ok', '✅ Ready to sail'];
    var row = function (x, k) { return '<div class="rts-r ' + k + '"><span class="rts-ic">' + (k === 'bad' ? '❌' : k === 'warn' ? '⚠' : '✅') + '</span><div><b>' + E(x.t) + '</b><small>' + E(x.d) + E(x.x || '') + '</small></div>' + (x.page ? '<button class="btn btn-ghost btn-sm" onclick="document.getElementById(\'tw-rts\').remove();go(\'' + x.page + '\')">Open</button>' : '') + '</div>'; };
    var m = document.createElement('div'); m.id = 'tw-rts'; m.className = 'overlay on'; m.style.zIndex = 10070;
    m.innerHTML = '<div class="modal" style="max-width:640px"><div class="modal-title">✔ Ready to sail?</div><div class="modal-sub">' + (mob ? 'Mobilisation ' + E((mob.fromPort || '?') + ' → ' + (mob.toPort || '?')) + (mob.client ? ' · ' + E(mob.client) : '') : 'Checks every paper against the job dates') + '</div>'
      + '<div class="modal-body" style="padding:0"><div class="rts-f"><div class="fg"><label class="fl">Vessel</label><select class="fi" id="rts-v">' + L('vessels').map(function (v) { return '<option value="' + E(v.id) + '"' + (v.id === vid ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select></div>'
      + '<div class="fg"><label class="fl">Sails / mobilises on</label><input class="fi" type="date" id="rts-a" value="' + from + '"></div><div class="fg"><label class="fl">Job ends (about)</label><input class="fi" type="date" id="rts-b" value="' + to + '"></div></div>'
      + '<div class="rts-v ' + verdict[0] + '">' + verdict[1] + '<small>' + R.ok.length + ' fine · ' + R.warn.length + ' to check · ' + R.bad.length + ' problems</small></div>'
      + (R.bad.length ? '<div class="rts-h">Must be sorted before sailing</div>' + R.bad.map(function (x) { return row(x, 'bad'); }).join('') : '')
      + (R.warn.length ? '<div class="rts-h">Check</div>' + R.warn.map(function (x) { return row(x, 'warn'); }).join('') : '')
      + (R.ok.length ? '<details class="rts-okd"' + (R.bad.length + R.warn.length ? '' : ' open') + '><summary>' + R.ok.length + ' in order</summary>' + R.ok.map(function (x) { return row(x, 'ok'); }).join('') + '</details>' : '')
      + '</div><div class="modal-footer"><button class="btn btn-outline" id="rts-wa">💬 WhatsApp</button><button class="btn btn-outline" id="rts-pr">🖨 Print</button><button class="btn btn-primary" onclick="document.getElementById(\'tw-rts\').remove()">Close</button></div></div>';
    document.body.appendChild(m);
    var re = function () { twReadyToSail($i('rts-v').value, $i('rts-a').value, $i('rts-b').value, mobId); };
    ['rts-v', 'rts-a', 'rts-b'].forEach(function (id) { $i(id).onchange = re; });
    var text = function () {
      var t = '✔ READY TO SAIL? — ' + vn(vid) + '\n' + fd(from) + ' → ' + fd(to) + '\n' + verdict[1] + '\n';
      if (R.bad.length) t += '\nMUST BE SORTED:\n' + R.bad.map(function (x) { return '❌ ' + x.t.replace(/^\S+\s/, '') + ' — ' + x.d; }).join('\n');
      if (R.warn.length) t += '\n\nCHECK:\n' + R.warn.map(function (x) { return '⚠ ' + x.t.replace(/^\S+\s/, '') + ' — ' + x.d; }).join('\n');
      return t;
    };
    $i('rts-wa').onclick = function () { window.open('https://wa.me/?text=' + encodeURIComponent(text()), '_blank'); };
    $i('rts-pr').onclick = function () {
      var w = window.open('', '_blank'); if (!w) return;
      w.document.write('<html><head><title>Ready to sail — ' + E(vn(vid)) + '</title><style>body{font-family:Arial,sans-serif;padding:24px;font-size:13px}h2{margin:0 0 4px}.r{padding:6px 0;border-bottom:1px solid #eee}small{color:#555}</style></head><body><h2>Ready to sail? — ' + E(vn(vid)) + '</h2><div>' + fd(from) + ' → ' + fd(to) + '</div><h3>' + E(verdict[1]) + '</h3>'
        + [['bad', '❌'], ['warn', '⚠'], ['ok', '✅']].map(function (k) { return R[k[0]].map(function (x) { return '<div class="r">' + k[1] + ' <b>' + E(x.t) + '</b> — <small>' + E(x.d) + '</small></div>'; }).join(''); }).join('') + '<p style="margin-top:20px;color:#777">TugWatch · ' + new Date().toLocaleString() + '</p></body></html>');
      w.document.close(); setTimeout(function () { w.print(); }, 300);
    };
    return R;
  };
  window.twRtsCheck = rts;
  /* buttons: Mobilisation page header + rows, mobilisation alerts */
  if (typeof renderRegisterPage === 'function') {
    var oR = renderRegisterPage;
    renderRegisterPage = window.renderRegisterPage = function (page) {
      var r = oR.apply(this, arguments);
      if (page === 'mobilisation') {
        var host = $i('p-mobilisation'); if (!host) return r;
        var hb = host.querySelector('.page-hdr .btn-primary, .page-hdr button');
        if (hb && !host.querySelector('#rts-hdr')) hb.insertAdjacentHTML('beforebegin', '<button class="btn btn-outline" id="rts-hdr" onclick="twReadyToSail()">✔ Ready to sail?</button>');
        host.querySelectorAll('[onclick^="twRegEdit(\'mobilisation\'"]').forEach(function (b) {
          var m = b.getAttribute('onclick').match(/twRegEdit\('mobilisation','([^']+)'\)/); if (!m || b.parentNode.querySelector('.rts-b')) return;
          b.insertAdjacentHTML('beforebegin', '<button class="btn btn-ghost btn-sm rts-b" title="Ready to sail?" onclick="event.stopPropagation();twReadyToSail(null,null,null,\'' + m[1] + '\')">✔ Ready?</button>');
        });
      }
      return r;
    };
  }
  if (typeof twAlRow === 'function') {
    var oRow = twAlRow;
    twAlRow = window.twAlRow = function (it) {
      var h = oRow.apply(this, arguments);
      if (it.kind === 'Mobilisation' && it.rec) h = h.replace('<div class="tal-act">', '<div class="tal-act"><button class="btn btn-outline btn-sm" onclick="twReadyToSail(null,null,null,\'' + E(it.rec.id) + '\')">✔ Ready?</button>');
      return h;
    };
  }

  /* ═════════════ 📅 12-MONTH RENEWAL PLAN ═════════════ */
  var KINDS = ['Certificate', 'Endorsement', 'Insurance', 'Crew', 'Vehicle'];
  function feeOf(it) {
    var s = typeof twRenSrcOf === 'function' ? twRenSrcOf(it) : null, o = null;
    if (s) { o = (DB[s.col] || []).filter(function (x) { return x && x.id === s.id; })[0]; }
    var label = String(it.what || '').replace(/ expires$| cover ends$/, '');
    if (o) {
      var h = s.col === 'certs' ? (o.renewal && o.renewal.fee ? [o.renewal] : []).concat(o.renewals || []) : (o.renewDocs || []).filter(function (x) { return x.field === s.field; });
      var last = h.filter(function (x) { return x && +x.fee; })[0]; if (last) return { v: +last.fee, src: 'last paid' };
    }
    var est = ((DB.masterConfig || {}).renewalFees || {})[keyOf(label.replace(/\s+[—-]\s+.*$/, ''))];
    return est ? { v: +est, src: 'your estimate' } : { v: 0, src: '' };
  }
  var PS = { v: '', k: '' };
  window.twRenewalPlan = function () {
    var all = (typeof twDueItems === 'function' ? twDueItems(366) : []).filter(function (i) { return KINDS.indexOf(i.kind) >= 0; });
    if (PS.v) all = all.filter(function (i) { return i.who === PS.v || String(i.who).indexOf(' · ' + PS.v) > 0; });
    if (PS.k) all = all.filter(function (i) { return i.kind === PS.k; });
    var months = [], t0 = new Date(td() + 'T00:00:00');
    for (var k = 0; k < 12; k++) { var d = new Date(t0.getFullYear(), t0.getMonth() + k, 1); months.push({ ym: d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'), name: d.toLocaleString('en-IN', { month: 'long', year: 'numeric' }), items: [] }); }
    var over = { ym: 'over', name: 'Overdue now', items: [] };
    all.forEach(function (i) { i.fee = feeOf(i); if (i.days < 0) over.items.push(i); else { var m = months.filter(function (x) { return x.ym === String(i.date).slice(0, 7); })[0]; if (m) m.items.push(i); } });
    var cols = (over.items.length ? [over] : []).concat(months), grand = 0, unknown = 0;
    cols.forEach(function (c) { c.total = c.items.reduce(function (a, i) { return a + (i.fee.v || 0); }, 0); grand += c.total; unknown += c.items.filter(function (i) { return !i.fee.v; }).length; });
    window.__twPlan = cols;
    var old = $i('tw-plan'); if (old) old.remove();
    var vs = {}; (typeof twDueItems === 'function' ? twDueItems(366) : []).forEach(function (i) { if (KINDS.indexOf(i.kind) >= 0) vs[String(i.who).split(' · ').pop()] = 1; });
    var m = document.createElement('div'); m.id = 'tw-plan'; m.className = 'overlay on'; m.style.zIndex = 10070;
    m.innerHTML = '<div class="modal tw-plan-m"><div class="modal-title">📅 Renewal plan — next 12 months</div><div class="modal-sub">Every certificate, licence, insurance, crew document and vehicle paper falling due, with the expected fee. Tap a fee to set your estimate.</div>'
      + '<div class="modal-body" style="padding:0"><div class="pl-bar"><select class="fi" onchange="window.__plS(\'v\',this.value)"><option value="">All vessels / people</option>' + Object.keys(vs).sort().map(function (v) { return '<option' + (v === PS.v ? ' selected' : '') + '>' + E(v) + '</option>'; }).join('') + '</select>'
      + '<select class="fi" onchange="window.__plS(\'k\',this.value)"><option value="">All types</option>' + KINDS.map(function (k) { return '<option' + (k === PS.k ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select>'
      + '<div class="pl-sum"><b>' + all.length + '</b> renewals · expected <b>' + inr(grand) + '</b>' + (unknown ? ' <small>(' + unknown + ' without a fee)</small>' : '') + '</div></div>'
      + '<div class="pl-grid">' + cols.map(function (c) {
        return '<div class="pl-c' + (c.ym === 'over' ? ' over' : '') + (c.items.length ? '' : ' empty') + '"><div class="pl-h"><b>' + E(c.name) + '</b><span>' + c.items.length + ' · ' + inr(c.total) + '</span></div>'
          + (c.items.length ? c.items.map(function (i, n) { return '<div class="pl-i"><span class="pl-d">' + fd(i.date).replace(/ \d{4}$/, '') + '</span><div><b>' + E(String(i.what).replace(/ expires$| cover ends$/, '')) + '</b><small>' + E(i.who) + '</small></div><button class="pl-fee' + (i.fee.v ? '' : ' none') + '" title="' + E(i.fee.src || 'set an estimate') + '" onclick="twPlanFee(\'' + c.ym + '\',' + n + ')">' + (i.fee.v ? inr(i.fee.v) : '+ fee') + '</button></div>'; }).join('') : '<div class="pl-none">Nothing due</div>')
          + '</div>';
      }).join('') + '</div></div><div class="modal-footer"><button class="btn btn-outline" onclick="twPlanExcel()">📊 Excel</button><button class="btn btn-primary" onclick="document.getElementById(\'tw-plan\').remove()">Close</button></div></div>';
    document.body.appendChild(m);
  };
  window.__plS = function (k, v) { PS[k] = v; twRenewalPlan(); };
  window.twPlanFee = function (ym, n) {
    var c = (window.__twPlan || []).filter(function (x) { return x.ym === ym; })[0], i = c && c.items[n]; if (!i) return;
    var label = String(i.what).replace(/ expires$| cover ends$/, '').replace(/\s+[—-]\s+.*$/, '');
    var old = $i('tw-plf'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-plf'; m.className = 'overlay on'; m.style.zIndex = 10080;
    m.innerHTML = '<div class="modal" style="max-width:360px"><div class="modal-title">₹ Expected fee</div><div class="modal-sub">For every “' + E(label) + '” renewal' + (i.fee.src === 'last paid' ? ' (last paid ' + inr(i.fee.v) + ')' : '') + '</div><div class="fg"><input class="fi" id="plf-v" inputmode="decimal" value="' + (i.fee.src === 'your estimate' ? i.fee.v : '') + '" placeholder="e.g. 15000"></div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-plf\').remove()">Cancel</button><button class="btn btn-primary" id="plf-ok">Save</button></div></div>';
    document.body.appendChild(m); $i('plf-v').focus();
    $i('plf-ok').onclick = function () {
      DB.masterConfig = DB.masterConfig || {}; var F = DB.masterConfig.renewalFees = DB.masterConfig.renewalFees || {}, v = +String($i('plf-v').value).replace(/[^0-9.]/g, '');
      if (v) F[keyOf(label)] = v; else delete F[keyOf(label)];
      try { saveDB(); TWSync.syncNow(['masterConfig']); } catch (e) {}
      m.remove(); twRenewalPlan();
    };
  };
  window.twPlanExcel = function () {
    var rows = [['Month', 'Due date', 'What', 'Vessel / person', 'Type', 'Expected fee (₹)', 'Fee from']];
    (window.__twPlan || []).forEach(function (c) { c.items.forEach(function (i) { rows.push([c.name, i.date, String(i.what).replace(/ expires$/, ''), i.who, i.kind, i.fee.v || '', i.fee.src || '']); }); });
    if (typeof twExcelDownload === 'function') twExcelDownload([{ name: 'Renewal plan', rows: rows }], 'TugWatch_Renewal_Plan_' + td());
    else if (window.XLSX) { var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Renewal plan'); XLSX.writeFile(wb, 'TugWatch_Renewal_Plan_' + td() + '.xlsx'); }
  };
  /* button on the Alerts page */
  if (typeof renderAlertsCentre === 'function') {
    var oAC = renderAlertsCentre;
    renderAlertsCentre = window.renderAlertsCentre = function () {
      var r = oAC.apply(this, arguments);
      var host = $i('p-due'), bar = host && host.querySelector('.page-hdr > div:last-child');
      if (bar && !bar.querySelector('#pl-btn')) bar.insertAdjacentHTML('afterbegin', '<button class="btn btn-outline btn-sm" id="pl-btn" onclick="twRenewalPlan()">📅 12-month plan</button>');
      return r;
    };
  }

  /* ═════════════ a reason is needed to snooze / remove ═════════════ */
  if (typeof twAlSnooze === 'function') {
    var oSn = twAlSnooze;
    twAlSnooze = window.twAlSnooze = function () {
      var r = oSn.apply(this, arguments), ok = $i('tw-al-sn-ok'), inp = $i('tw-al-sn-r');
      if (ok && inp) {
        var orig = ok.onclick; inp.placeholder = 'Required — e.g. survey booked 12 Jan / renewal applied / not needed for this vessel';
        var lab = inp.closest('.fg') && inp.closest('.fg').querySelector('.fl'); if (lab) lab.innerHTML = 'Reason <b style="color:var(--err)">*</b> (everyone sees it)';
        ok.onclick = function () { if (inp.value.trim().length < 3) { inp.focus(); inp.style.borderColor = 'var(--err)'; try { toast('Please write why — it is kept in the Activity Log', 'var(--err)'); } catch (e) {} return; } return orig.apply(this, arguments); };
      }
      return r;
    };
  }
  if (typeof twMissDismiss === 'function') {
    var oMD = twMissDismiss;
    window.twMissDismiss = function (keys) {
      if (!(typeof twCanDismissAlerts === 'function' && twCanDismissAlerts())) return oMD(keys);
      var old = $i('tw-mrs'); if (old) old.remove();
      var m = document.createElement('div'); m.id = 'tw-mrs'; m.className = 'overlay on'; m.style.zIndex = 10080;
      m.innerHTML = '<div class="modal" style="max-width:420px"><div class="modal-title">✕ Remove ' + (keys.length > 1 ? keys.length + ' warnings' : 'this warning') + '</div><div class="modal-sub">The entry itself is NOT recovered by this. Write why it is not needed.</div>'
        + '<div class="fg"><label class="fl">Reason <b style="color:var(--err)">*</b></label><input class="fi" id="mrs-r" data-nocaps placeholder="e.g. entered again by Maheboob / duplicate / test entry"></div>'
        + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-mrs\').remove()">Cancel</button><button class="btn btn-primary" id="mrs-ok">Remove</button></div></div>';
      document.body.appendChild(m); $i('mrs-r').focus();
      $i('mrs-ok').onclick = function () {
        var why = $i('mrs-r').value.trim(); if (why.length < 3) { $i('mrs-r').style.borderColor = 'var(--err)'; return; }
        m.remove(); oMD(keys);
        (DB.alertAcks || []).forEach(function (a) { if (a && keys.indexOf(a.id) >= 0) a.reason = why; });
        try { audit('Reason for removing ' + keys.length + ' warning(s): ' + why, 'var(--t3)'); saveDB(); TWSync.syncNow(['alertAcks']); } catch (e) {}
      };
    };
  }

  var st = document.createElement('style');
  st.textContent = '.rts-f{display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:10px}@media(max-width:600px){.rts-f{grid-template-columns:1fr}}'
    + '.rts-v{border-radius:16px;padding:14px 16px;font-size:17px;font-weight:800;margin:4px 0 12px}.rts-v small{display:block;font-size:12px;font-weight:600;opacity:.8;margin-top:2px}.rts-v.bad{background:#fef2f2;color:#991b1b}.rts-v.warn{background:#fffbeb;color:#92400e}.rts-v.ok{background:#f0fdf4;color:#166534}'
    + '.rts-h{font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.7px;color:var(--t3);margin:12px 0 6px}.rts-r{display:grid;grid-template-columns:24px minmax(0,1fr) auto;gap:8px;align-items:center;padding:8px 10px;border-radius:12px;border:1px solid var(--b1,#eef0f3);margin-bottom:6px}.rts-r b{font-size:13px;display:block}.rts-r small{font-size:11.5px;color:var(--t3)}.rts-r.bad{border-left:4px solid #dc2626}.rts-r.warn{border-left:4px solid #f59e0b}.rts-r.ok{border-left:4px solid #16a34a}'
    + '.rts-okd summary{cursor:pointer;font-size:12.5px;font-weight:700;color:#166534;margin:12px 0 6px}'
    + '.tw-plan-m{max-width:1180px!important;width:96vw}.pl-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px}.pl-bar .fi{width:auto!important;min-width:170px}.pl-sum{margin-left:auto;font-size:13px}.pl-sum small{color:var(--t3)}'
    + '.pl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}.pl-c{border:1px solid var(--b1,#eef0f3);border-radius:16px;padding:10px;background:var(--s1,#fff)}.pl-c.over{border-color:#fecaca;background:#fff7f7}.pl-c.empty{opacity:.55}'
    + '.pl-h{display:flex;justify-content:space-between;align-items:baseline;gap:6px;margin-bottom:6px}.pl-h b{font-size:13.5px}.pl-h span{font-size:11.5px;font-weight:700;color:#1d4ed8}.pl-c.over .pl-h span{color:#b91c1c}'
    + '.pl-i{display:grid;grid-template-columns:46px minmax(0,1fr) auto;gap:6px;align-items:center;padding:6px 4px;border-top:1px solid var(--b1,#eef0f3)}.pl-d{font-size:11px;font-weight:800;color:var(--t3)}.pl-i b{font-size:12.5px;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pl-i small{font-size:11px;color:var(--t3);display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.pl-fee{border:0;background:#eff6ff;color:#1d4ed8;font-weight:800;font-size:11.5px;border-radius:8px;padding:4px 7px;cursor:pointer;white-space:nowrap}.pl-fee.none{background:var(--s2,#f1f5f9);color:var(--t3);font-weight:600}.pl-none{font-size:12px;color:var(--t3);padding:6px 4px}';
  document.head.appendChild(st);
})();
