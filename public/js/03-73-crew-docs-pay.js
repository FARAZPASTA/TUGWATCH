/* ═══════════════════════════════════════════════════════════════════════
   9.64 — Crew: any number of documents, expiry alerts, attendance & pay
   1. Crew 👁 View → "📎 More documents": add as many as needed (bank details
      photo, PAN, licence, police verification, training …), each with
      number, issue and EXPIRY date and as many files as you like.
   2. New page 👷 Crew Pay & Alerts (People):
      • ⚠ Document alerts — every crew document with an expiry date
        (passport, CDC, COC, medical and the new ones) that has expired or
        expires within 60 days, in one list.
      • 📅 Attendance & pay — on the 1st of each month enter each crew
        member's days on board for last month (filled in from sign-on dates);
        the salary is worked out (monthly salary ÷ days in month × days),
        add extras / deductions, edit "to be paid", tick when paid, Excel.
        A reminder shows from the 1st until the month is entered.
      Salary figures follow the "salary" permission (Master / Admins and
      people allowed to see salaries).
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var PAGE = 'crew-pay';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function fd(d) { try { return d ? fmtDate(d) : '—'; } catch (e) { return d || '—'; } }
  function todayS() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function daysTo(d) { if (!d || !/^\d{4}-\d{2}-\d{2}/.test(d)) return null; return Math.round((Date.parse(d.slice(0, 10) + 'T00:00:00Z') - Date.parse(todayS() + 'T00:00:00Z')) / 864e5); }
  function boss() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin')); }
  function rights(p) { if (boss()) return { v: 1, a: 1, e: 1, d: 1, u: 1, f: 1 }; return (typeof twAccRights === 'function' && twAccRights(p)) || {}; }
  function salaryOk() { if (boss()) return true; var a = typeof twAccOf === 'function' ? twAccOf() : null; return !!(a && a.sens && a.sens.salary); }
  function crew() { return (DB.crew || []).filter(Boolean); }
  function byId(id) { return crew().filter(function (c) { return c.id === id; })[0]; }
  function rs(n) { return '₹' + Math.round(+n || 0).toLocaleString('en-IN'); }
  function uidX() { return typeof uid === 'function' ? uid() : '_' + Math.random().toString(36).slice(2, 9); }
  function overlay(id, w, html) { var o = $i(id); if (o) o.remove(); o = document.createElement('div'); o.id = id; o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:10100;padding:12px'; o.innerHTML = '<div class="modal" style="max-width:' + w + 'px;width:100%;max-height:92vh;overflow:auto;background:var(--s1,#fff);border-radius:16px;padding:18px">' + html + '</div>'; o.onclick = function (e) { if (e.target === o) o.remove(); }; document.body.appendChild(o); return o; }

  /* ───────────── 1. more documents in the crew View ───────────── */
  var NAMES = ['Bank details (passbook / cheque photo)', 'PAN card', 'Driving licence', 'Police verification', 'Vaccination certificate', 'Training certificate', 'Seaman book', 'Photo ID', 'Nominee / next of kin', 'Other'];
  function xdocs(m) { if (!Array.isArray(m.extraDocs)) m.extraDocs = []; return m.extraDocs; }
  function expChip(d) { var n = daysTo(d); if (n === null) return ''; var c = n < 0 ? '#dc2626' : n <= 30 ? '#d97706' : '#16a34a'; return '<span style="color:' + c + ';font-weight:700">exp. ' + fd(d) + (n < 0 ? ' (expired)' : n <= 30 ? ' (' + n + ' d)' : '') + '</span>'; }
  function section(m) {
    var R = rights('crew'), L = xdocs(m);
    return '<div id="tw-cx" style="margin-top:14px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><div style="font-weight:800;font-size:12px;color:var(--t3);text-transform:uppercase;letter-spacing:.05em">📎 More documents (' + L.length + ')</div>'
      + (R.e || R.u || R.a ? '<button class="btn btn-primary btn-sm" onclick="twCxEdit(\'' + E(m.id) + '\')">＋ Add document</button>' : '') + '</div>'
      + (L.length ? '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:8px">' + L.map(function (d) {
          return '<div style="border:1px solid var(--b1);border-radius:10px;padding:9px 11px"><div style="display:flex;justify-content:space-between;gap:6px"><b>' + E(d.name) + '</b><span style="white-space:nowrap">' + ((R.e || R.u) ? '<a href="#" onclick="event.preventDefault();twCxEdit(\'' + E(m.id) + '\',\'' + E(d.id) + '\')">✏️</a>' : '') + '</span></div>'
            + '<div style="font-size:12px;color:var(--t2);margin-top:2px">' + [d.no ? 'No. ' + E(d.no) : '', d.issue ? 'issued ' + fd(d.issue) : '', expChip(d.exp)].filter(Boolean).join(' · ') + '</div>'
            + (d.note ? '<div style="font-size:12px;margin-top:2px">' + E(d.note) + '</div>' : '')
            + '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:5px">' + (d.files || []).map(function (f, i) { return '<button class="btn btn-outline btn-sm" onclick="twCxOpen(\'' + E(m.id) + '\',\'' + E(d.id) + '\',' + i + ')">👁 ' + E(String(f.name || 'file').slice(0, 24)) + '</button>'; }).join('') + ((d.files || []).length ? '' : '<span style="font-size:11.5px;color:var(--t3)">no file yet</span>') + '</div></div>';
        }).join('') + '</div>' : '<div style="font-size:12.5px;color:var(--t3)">Add any other document — bank details photo, PAN, licence … — with its expiry date and as many files as needed.</div>')
      + '</div>';
  }
  if (typeof window.twCrewProfile === 'function') {
    var oP = window.twCrewProfile;
    window.twCrewProfile = function (id, focus) {
      var r = oP.apply(this, arguments);
      var w = $i('tw-cr-prof'), m = byId(id); if (!w || !m) return r;
      var host = w.querySelector('.modal-footer'); if (host) host.insertAdjacentHTML('beforebegin', section(m));
      var t = w.querySelector('#tw-cr-docs'); if (t && !/Main documents/.test(t.textContent)) t.textContent = 'Main documents & certificates';
      if (focus === 'more') setTimeout(function () { var x = $i('tw-cx'); if (x) x.scrollIntoView({ block: 'start' }); }, 50);
      return r;
    };
  }
  window.twCxOpen = function (id, did, i) { var m = byId(id), d = m && xdocs(m).filter(function (x) { return x.id === did; })[0], f = d && (d.files || [])[i]; if (!f) return; if (typeof twViewFile === 'function') twViewFile(f.url, f.name); else window.open(f.url, '_blank'); };
  window.twCxEdit = function (id, did) {
    var m = byId(id); if (!m) return; var d = did ? xdocs(m).filter(function (x) { return x.id === did; })[0] : null; var files = d ? (d.files || []).slice() : [];
    var o = overlay('tw-cx-ed', 520, '<div style="font-size:17px;font-weight:800;margin-bottom:10px">📎 ' + (d ? 'Edit' : 'Add') + ' document — ' + E(m.name) + '</div>'
      + '<div class="fg"><label class="fl">Document *</label><input class="fi" id="cx-name" list="cx-names" value="' + E(d ? d.name : '') + '" placeholder="e.g. Bank details, PAN card"><datalist id="cx-names">' + NAMES.map(function (n) { return '<option value="' + E(n) + '">'; }).join('') + '</datalist></div>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px"><div class="fg" style="margin:0"><label class="fl">Number</label><input class="fi" id="cx-no" value="' + E(d ? d.no : '') + '"></div><div class="fg" style="margin:0"><label class="fl">Issue date</label><input class="fi" type="date" id="cx-issue" value="' + E(d ? d.issue : '') + '"></div><div class="fg" style="margin:0"><label class="fl">Expiry date</label><input class="fi" type="date" id="cx-exp" value="' + E(d ? d.exp : '') + '"></div></div>'
      + '<div class="fg" style="margin-top:8px"><label class="fl">Note</label><input class="fi" id="cx-note" value="' + E(d ? d.note : '') + '"></div>'
      + '<div class="fg"><label class="fl">Files (as many as needed)</label><div id="cx-files"></div><label class="btn btn-outline btn-sm" style="cursor:pointer">⬆ Add files<input type="file" id="cx-pick" multiple accept=".pdf,image/*,.heic,.doc,.docx" style="display:none"></label></div>'
      + '<div style="display:flex;justify-content:space-between;gap:8px;margin-top:12px">' + (d && (rights('crew').d || boss()) ? '<button class="btn btn-ghost" style="color:var(--err)" id="cx-del">🗑 Remove</button>' : '<span></span>') + '<div style="display:flex;gap:8px"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-cx-ed\').remove()">Cancel</button><button class="btn btn-primary" id="cx-save">Save</button></div></div>');
    var busy = 0;
    function drawFiles() { $i('cx-files').innerHTML = files.map(function (f, i) { return '<div style="display:flex;gap:6px;align-items:center;font-size:12.5px;margin-bottom:3px">📄 ' + E(f.name) + ' <a href="#" style="color:var(--err)" data-i="' + i + '">remove</a></div>'; }).join('') + (busy ? '<div style="font-size:12px;color:var(--t3)">⏳ uploading ' + busy + '…</div>' : ''); [].forEach.call($i('cx-files').querySelectorAll('a[data-i]'), function (a) { a.onclick = function (e) { e.preventDefault(); files.splice(+a.getAttribute('data-i'), 1); drawFiles(); }; }); }
    drawFiles();
    $i('cx-pick').onchange = function () {
      [].slice.call(this.files).forEach(function (f) {
        busy++; drawFiles();
        uploadAttachment(f, 'crew/' + m.id + '/docs', function (r) { busy--; if (r && r.url) files.push({ name: f.name, url: r.url, type: f.type, at: new Date().toISOString(), by: window.CU ? CU.name : '' }); else toast('Could not upload ' + f.name, 'var(--warn)'); drawFiles(); });
      }); this.value = '';
    };
    $i('cx-save').onclick = function () {
      if (busy) { toast('⏳ Wait for the upload to finish'); return; }
      var name = $i('cx-name').value.trim(); if (!name) { $i('cx-name').focus(); return; }
      m = byId(id) || m;
      var rec = { id: d ? d.id : uidX(), name: name, no: $i('cx-no').value.trim(), issue: $i('cx-issue').value, exp: $i('cx-exp').value, note: $i('cx-note').value.trim(), files: files, at: d ? d.at : new Date().toISOString(), by: d ? d.by : (window.CU ? CU.name : ''), upd: new Date().toISOString() };
      var L = xdocs(m), i = L.findIndex(function (x) { return x.id === rec.id; }); if (i >= 0) L[i] = rec; else L.push(rec);
      saveDB(); try { audit('Crew document ' + (d ? 'updated' : 'added') + ': ' + m.name + ' — ' + name + (rec.exp ? ' (expires ' + rec.exp + ')' : ''), 'var(--ok)'); } catch (e) {}
      o.remove(); twCrewProfile(id, 'more');
    };
    var del = $i('cx-del'); if (del) del.onclick = function () { if (!confirm('Remove "' + d.name + '" from ' + m.name + '?')) return; m = byId(id) || m; m.extraDocs = xdocs(m).filter(function (x) { return x.id !== d.id; }); saveDB(); try { audit('Crew document removed: ' + m.name + ' — ' + d.name, 'var(--warn)'); } catch (e) {} o.remove(); twCrewProfile(id, 'more'); };
  };

  /* ───────────── 2a. document alerts ───────────── */
  var MAIN = [['pexp', 'Passport'], ['cdcexp', 'CDC'], ['cexp', 'COC'], ['mexp', 'Medical']];
  function docAlerts(within) {
    var out = [];
    crew().forEach(function (m) {
      MAIN.forEach(function (k) { var d = m[k[0]]; var n = daysTo(d); if (n !== null && n <= within) out.push({ m: m, doc: k[1], exp: d, n: n }); });
      xdocs(m).forEach(function (x) { var n = daysTo(x.exp); if (n !== null && n <= within) out.push({ m: m, doc: x.name, exp: x.exp, n: n, extra: 1 }); });
    });
    return out.sort(function (a, b) { return a.n - b.n; });
  }
  window.twCrewDocAlerts = docAlerts;

  /* ───────────── 2b. attendance & pay ───────────── */
  function ymOf(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
  function prevYM() { var d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return ymOf(d); }
  function dim(ym) { var p = ym.split('-'); return new Date(+p[0], +p[1], 0).getDate(); }
  function soff(m) { return m.soff || m.signoff || m.signOff || ''; }
  function autoDays(m, ym) {
    var st = ym + '-01', en = ym + '-' + String(dim(ym)).padStart(2, '0');
    var a = m.son && m.son > st ? m.son.slice(0, 10) : st, b = soff(m) && soff(m) < en ? soff(m).slice(0, 10) : en;
    if (m.son && m.son > en) return 0; if (soff(m) && soff(m) < st) return 0;
    return Math.max(0, Math.round((Date.parse(b) - Date.parse(a)) / 864e5) + 1);
  }
  function lwopDays(m, ym) {   /* 9.99.24: approved unpaid leave (LWOP) in that month comes off the days on board */
    var st = ym + '-01', en = ym + '-' + String(dim(ym)).padStart(2, '0'), n = 0;
    (DB.leaveRecords || []).forEach(function (l) { if (!l || l.status !== 'Approved' || !/LWOP|\bLOP\b|loss of pay|without pay|unpaid/i.test(l.leaveType || '')) return; if (!(l.crewId === m.id || String(l.crewName || '').toUpperCase() === String(m.name || '').toUpperCase())) return; var a = String(l.from || '').slice(0, 10), b = String(l.to || '').slice(0, 10); if (!a || !b) return; a = a > st ? a : st; b = b < en ? b : en; if (a <= b) n += Math.round((Date.parse(b) - Date.parse(a)) / 864e5) + 1; });
    return n;
  }
  function sheet(ym) { DB.crewPay = DB.crewPay && typeof DB.crewPay === 'object' ? DB.crewPay : {}; return DB.crewPay[ym]; }
  var ST = { tab: 'pay', ym: '' };
  window.twRenderCrewPay = function () {
    var host = $i('p-' + PAGE); if (!host) return;
    var R = rights(PAGE);
    if (!R.v) { host.innerHTML = '<div class="data-card" style="padding:24px">🔒 No access to Crew Pay & Alerts.</div>'; return; }
    if (!ST.ym) ST.ym = new Date().getDate() <= 15 ? prevYM() : ymOf(new Date());
    var al = docAlerts(60), exp = al.filter(function (x) { return x.n < 0; }).length;
    var head = '<div class="page-hdr" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px"><div><div class="page-hdr-title">👷 Crew Pay & Alerts</div><div style="font-size:12px;color:var(--t3)">Document expiries · monthly attendance · salary to be paid</div></div></div>'
      + '<div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap"><button class="btn btn-sm ' + (ST.tab === 'pay' ? 'btn-primary' : 'btn-outline') + ' tw-ro-ok" onclick="twCPSet(\'tab\',\'pay\')">📅 Attendance & pay</button><button class="btn btn-sm ' + (ST.tab === 'docs' ? 'btn-primary' : 'btn-outline') + ' tw-ro-ok" onclick="twCPSet(\'tab\',\'docs\')">⚠ Document alerts <b>' + al.length + '</b>' + (exp ? ' <span class="tw-unread">' + exp + '</span>' : '') + '</button></div>';
    if (ST.tab === 'docs') {
      host.innerHTML = head + (al.length ? '<div class="data-card" style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:13px"><tr style="color:var(--t3);font-size:10.5px;text-transform:uppercase"><th style="text-align:left;padding:8px">Crew</th><th style="text-align:left;padding:8px">Vessel</th><th style="text-align:left;padding:8px">Document</th><th style="text-align:left;padding:8px">Expiry</th><th style="text-align:left;padding:8px">Status</th><th></th></tr>'
        + al.map(function (x) { var c = x.n < 0 ? '#dc2626' : x.n <= 30 ? '#d97706' : '#ca8a04'; return '<tr style="border-top:1px solid var(--b1)"><td style="padding:8px"><b>' + E(x.m.name) + '</b><div style="font-size:11px;color:var(--t3)">' + E(x.m.role || '') + '</div></td><td style="padding:8px">' + E(typeof vname === 'function' ? vname(x.m.vessel) : '') + '</td><td style="padding:8px">' + E(x.doc) + '</td><td style="padding:8px">' + fd(x.exp) + '</td><td style="padding:8px;color:' + c + ';font-weight:700">' + (x.n < 0 ? 'Expired ' + (-x.n) + ' d ago' : x.n === 0 ? 'Expires today' : x.n + ' days left') + '</td><td style="padding:8px"><button class="btn btn-outline btn-sm tw-ro-ok" onclick="twCrewProfile(\'' + E(x.m.id) + '\',\'' + (x.extra ? 'more' : 'docs') + '\')">👁 View</button></td></tr>'; }).join('') + '</table></div>'
        : '<div class="data-card" style="padding:24px;color:var(--t3)">✓ No crew document expires in the next 60 days.</div>');
      return;
    }
    var ym = ST.ym, sh = sheet(ym), days = dim(ym), sal = salaryOk(), canE = R.e || R.a;
    var mon = new Date(ym + '-01T00:00:00').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    var people = crew().filter(function (m) { return autoDays(m, ym) > 0 || (sh && sh.rows && sh.rows[m.id]); });
    var rowsData = people.map(function (m) {
      var s = (sh && sh.rows && sh.rows[m.id]) || {}, lw = s.days != null ? 0 : Math.min(autoDays(m, ym), lwopDays(m, ym)), d = s.days != null ? s.days : autoDays(m, ym) - lw, base = s.salary != null && s.salary !== '' ? +s.salary : (+m.sal || 0);   /* 9.99.23: a saved month keeps the salary it was saved with */
      var calc = days ? Math.round(base / days * d) : 0, add = +s.add || 0, ded = +s.ded || 0, pay = s.pay != null && (s.payEdited || s.paid) ? +s.pay : calc + add - ded;
      return { m: m, s: s, d: d, base: base, calc: calc, add: add, ded: ded, pay: pay, vn: (typeof vname === 'function' ? vname(m.vessel) : '') || 'No boat', lw: lw, ext: (!s.paid && typeof twSalFor === 'function') ? twSalFor(m, ym).filter(function (x) { return x.src !== 'crewPay'; }) : [] };
    }).sort(function (a, b) { return String(a.vn).localeCompare(String(b.vn)) || String(a.m.name).localeCompare(String(b.m.name)); });
    var tot = rowsData.reduce(function (a, r) { return a + r.pay; }, 0), paid = rowsData.filter(function (r) { return r.s.paid; }).length;
    var inp = function (cls, v, w, dis) { return '<input class="fi ' + cls + '" type="number" step="any" value="' + (v === '' || v == null ? '' : v) + '" style="width:' + w + 'px;text-align:right" ' + (dis ? 'disabled' : '') + '>'; };
    host.innerHTML = head
      + '<div style="display:flex;gap:8px;align-items:end;flex-wrap:wrap;margin-bottom:10px"><div class="fg" style="margin:0"><label class="fl">Month</label><input class="fi" type="month" value="' + ym + '" onchange="twCPSet(\'ym\',this.value)"></div>'
      + '<div style="font-size:12.5px;color:var(--t3)">' + days + ' days in ' + E(mon) + (sh ? ' · saved ' + fd(String(sh.savedAt || '').slice(0, 10)) + ' by ' + E(sh.by || '') : ' · <b style="color:#b45309">not entered yet</b>') + '</div>'
      + '<div style="margin-left:auto;display:flex;gap:6px;flex-wrap:wrap">' + (canE ? '<button class="btn btn-primary btn-sm" onclick="twCPSave()">💾 Save attendance</button>' : '') + (sal && boss() ? '<button class="btn btn-outline btn-sm" onclick="twCPAllPaid()">✅ Mark all paid</button>' : '') + (sal ? '<button class="btn btn-outline btn-sm" onclick="twCPExcel()">📥 Excel</button>' : '') + '</div></div>'
      + (sal ? '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-bottom:10px"><div class="data-card" style="padding:10px 12px"><div style="font-size:11px;color:var(--t3)">Crew</div><div style="font-size:18px;font-weight:800">' + rowsData.length + '</div></div><div class="data-card" style="padding:10px 12px"><div style="font-size:11px;color:var(--t3)">To be paid</div><div style="font-size:18px;font-weight:800">' + rs(tot) + '</div></div><div class="data-card" style="padding:10px 12px"><div style="font-size:11px;color:var(--t3)">Paid</div><div style="font-size:18px;font-weight:800">' + paid + ' / ' + rowsData.length + '</div></div></div>' : '')
      + (rowsData.length ? '<div class="data-card" style="overflow:auto"><table id="tw-cp-t" style="width:100%;border-collapse:collapse;font-size:13px"><tr style="color:var(--t3);font-size:10.5px;text-transform:uppercase"><th style="text-align:left;padding:7px">Crew</th><th style="text-align:right;padding:7px">Days on board</th>'
        + (sal ? '<th style="text-align:right;padding:7px">Monthly salary</th><th style="text-align:right;padding:7px">Worked out</th><th style="text-align:right;padding:7px">+ Extra</th><th style="text-align:right;padding:7px">− Deduction</th><th style="text-align:right;padding:7px">To be paid</th><th style="padding:7px">Paid</th>' : '') + '<th style="text-align:left;padding:7px">Remarks</th></tr>'
        + rowsData.map(function (r, i) {
            var hdr = '';
            if (!i || rowsData[i - 1].vn !== r.vn) { var G = rowsData.filter(function (x) { return x.vn === r.vn; }), gt = G.reduce(function (a, x) { return a + x.pay; }, 0), gp = G.filter(function (x) { return x.s.paid; }).length;
              hdr = '<tr class="cp-vh"><td colspan="' + (sal ? 9 : 3) + '" style="padding:9px 7px 5px;font-weight:800;color:var(--accent);border-top:2px solid var(--b2)">🚢 ' + E(r.vn) + ' <span style="font-weight:600;color:var(--t3);font-size:12px">· ' + G.length + ' crew' + (sal ? ' · ' + rs(gt) + ' · ' + gp + ' of ' + G.length + ' paid' : '') + '</span></td></tr>'; }
            var bk = r.m.bank || {}, bank = sal && boss() ? '<div style="font-size:11px;color:' + (bk.acc ? 'var(--t2,#475569)' : '#b45309') + '">🏦 ' + (bk.acc ? E([bk.bank, 'A/c ' + bk.acc, bk.ifsc && 'IFSC ' + bk.ifsc].filter(Boolean).join(' · ')) : 'no bank details') + '</div>' : '';
            var was = sal && r.s.salary != null && r.s.salary !== '' && +r.s.salary !== (+r.m.sal || 0) ? '<div style="font-size:10.5px;color:#b45309">salary now ' + rs(+r.m.sal || 0) + '</div>' : '';
            return hdr + '<tr data-id="' + E(r.m.id) + '" data-base="' + r.base + '" style="border-top:1px solid var(--b1)"><td style="padding:7px"><b>' + E(r.m.name) + '</b><div style="font-size:11px;color:var(--t3)">' + E(r.m.role || '') + '</div>' + bank + was + '</td>'
              + '<td style="padding:7px;text-align:right">' + inp('cp-d', r.d, 70, !canE) + '<div style="font-size:10.5px;color:var(--t3)">of ' + days + '</div></td>'
              + (sal ? '<td style="padding:7px;text-align:right">' + rs(r.base) + '</td><td style="padding:7px;text-align:right" class="cp-calc">' + rs(r.calc) + '</td><td style="padding:7px;text-align:right">' + inp('cp-add', r.add || '', 80, !canE) + '</td><td style="padding:7px;text-align:right">' + inp('cp-ded', r.ded || '', 80, !canE) + '</td>'
                + '<td style="padding:7px;text-align:right">' + inp('cp-pay', r.pay, 100, !canE) + '</td><td style="padding:7px;text-align:center"><input type="checkbox" class="cp-paid" ' + (r.s.paid || r.ext.length ? 'checked' : '') + ' ' + (canE && !r.ext.length ? '' : 'disabled') + (r.ext.length ? ' title="Paid from the Salary page"' : '') + '><div style="font-size:10px;color:var(--t3)">' + (r.s.paidOn ? fd(r.s.paidOn) : r.ext.length ? 'paid in Salary ' + fd(r.ext[0].date) + ' · ₹' + Math.round(+r.ext[0].net || 0).toLocaleString('en-IN') : '') + (r.lw ? '<div style="color:#b45309">' + r.lw + ' d unpaid leave off</div>' : '') + '</div></td>' : '')
              + '<td style="padding:7px"><input class="fi cp-rem" value="' + E(r.s.rem || '') + '" ' + (canE ? '' : 'disabled') + '></td></tr>';
          }).join('') + '</table></div><div style="font-size:11.5px;color:var(--t3);margin-top:6px">Days on board are filled in from sign-on / sign-off dates — change them if someone was on leave. "Worked out" = monthly salary ÷ ' + days + ' × days. "To be paid" can be changed by hand.</div>'
        : '<div class="data-card" style="padding:24px;color:var(--t3)">No crew on board in ' + E(mon) + '.</div>');
    var t = $i('tw-cp-t'); if (t && sal) t.addEventListener('input', function (e) {
      var tr = e.target.closest('tr[data-id]'); if (!tr) return; var m = byId(tr.getAttribute('data-id')); if (!m) return;
      var g = function (c) { var x = tr.querySelector('.' + c); return x ? +x.value || 0 : 0; };
      var calc = days ? Math.round((+tr.getAttribute('data-base') || +m.sal || 0) / days * g('cp-d')) : 0; tr.querySelector('.cp-calc').textContent = rs(calc);
      if (!e.target.classList.contains('cp-pay')) { tr.querySelector('.cp-pay').value = calc + g('cp-add') - g('cp-ded'); tr.removeAttribute('data-ed'); } else tr.setAttribute('data-ed', '1');
    });
  };
  window.twCPSet = function (k, v) { ST[k] = v; twRenderCrewPay(); };
  window.twCPSave = function () {
    var t = $i('tw-cp-t'); if (!t) return; var ym = ST.ym, old = sheet(ym) || {}, rows = {};
    [].forEach.call(t.querySelectorAll('tr[data-id]'), function (tr) {
      var id = tr.getAttribute('data-id'), m = byId(id), prev = (old.rows || {})[id] || {}, g = function (c) { var x = tr.querySelector('.' + c); return x ? x.value : null; };
      var r = { days: +g('cp-d') || 0, rem: g('cp-rem') || '' };
      if (salaryOk()) { var paidBox = tr.querySelector('.cp-paid'); r.add = +g('cp-add') || 0; r.ded = +g('cp-ded') || 0; r.pay = +g('cp-pay') || 0; r.payEdited = tr.getAttribute('data-ed') === '1' || !!prev.payEdited; r.salary = +tr.getAttribute('data-base') || (m ? +m.sal || 0 : 0); r.paid = !!(paidBox && paidBox.checked); r.paidOn = r.paid ? (prev.paidOn || todayS()) : ''; }
      else Object.keys(prev).forEach(function (k) { if (k !== 'days' && k !== 'rem') r[k] = prev[k]; });
      rows[id] = r;
    });
    DB.crewPay = DB.crewPay || {}; DB.crewPay[ym] = { rows: rows, savedAt: new Date().toISOString(), by: window.CU ? CU.name : '' };
    /* 9.99.24: Paid here = a payment in the Salary list (and un-ticking removes only the one made from here) */
    if (salaryOk()) { DB.salaries = DB.salaries || []; var made = 0, undone = 0;
      Object.keys(rows).forEach(function (id) { var r = rows[id], m = byId(id); if (!m) return;
        var mine = DB.salaries.filter(function (x) { return x && x.src === 'crewPay' && x.crewId === id && x.month === ym; })[0];
        var other = DB.salaries.filter(function (x) { return x && x.src !== 'crewPay' && x.month === ym && (x.crewId ? x.crewId === id : String(x.crewName || '').toUpperCase() === String(m.name || '').toUpperCase()); })[0];
        if (r.paid && !other) { if (mine) { mine.gross = (r.pay || 0) + (r.ded || 0); mine.deductions = r.ded || 0; mine.net = r.pay || 0; mine.date = r.paidOn || mine.date; } else { DB.salaries.push(meta({ id: uid(), crewId: id, crewName: m.name, vessel: m.vessel, month: ym, gross: (r.pay || 0) + (r.ded || 0), deductions: r.ded || 0, net: r.pay || 0, mode: 'Bank Transfer', rem: 'Crew Pay sheet', date: r.paidOn || todayS(), src: 'crewPay' })); made++; } }
        else if (!r.paid && mine) { DB.salaries.splice(DB.salaries.indexOf(mine), 1); undone++; }
      });
      if (made || undone) try { audit('Crew Pay ' + ym + ': ' + made + ' payment(s) recorded in Salary' + (undone ? ', ' + undone + ' removed' : ''), 'var(--ok)'); } catch (e) {} }
    saveDB(); try { audit('Crew attendance / pay saved for ' + ym + ' (' + Object.keys(rows).length + ' crew)', 'var(--ok)'); } catch (e) {}
    toast('✅ Saved ' + ym, 'var(--ok)'); twRenderCrewPay();
  };
  window.twCPAllPaid = function () { document.querySelectorAll('#tw-cp-t .cp-paid').forEach(function (c) { c.checked = true; }); twCPSave(); };
  window.twCPExcel = function () {
    if (!salaryOk()) return; if (typeof XLSX === 'undefined') { uiAlert('Excel tool not loaded yet'); return; }
    var t = $i('tw-cp-t'); if (!t) return; var ym = ST.ym, days = dim(ym);
    /* 9.99.23: vessel-wise, with each person's bank details; one sheet for all boats, one per boat, and a bank transfer list */
    var sh = sheet(ym) || { rows: {} }, B = boss(), mon = new Date(ym + '-01T00:00:00').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    var H = ['Name', 'Rank', 'Days on board', 'Days in month', 'Monthly salary', 'Worked out', 'Extra', 'Deduction', 'To be paid', 'Paid', 'Paid on'].concat(B ? ['Bank', 'Account no.', 'IFSC', 'Account holder'] : []).concat(['Remarks']);
    var list = [].map.call(t.querySelectorAll('tr[data-id]'), function (tr) {
      var m = byId(tr.getAttribute('data-id')) || {}, s = sh.rows[m.id] || {}, g = function (c) { var x = tr.querySelector('.' + c); return x ? x.value : ''; }, d = +g('cp-d') || 0, base = +tr.getAttribute('data-base') || +m.sal || 0, bk = m.bank || {};
      return { v: (typeof vname === 'function' ? vname(m.vessel) : '') || 'No boat', row: [m.name, m.role || '', d, days, base, days ? Math.round(base / days * d) : 0, +g('cp-add') || 0, +g('cp-ded') || 0, +g('cp-pay') || 0, (tr.querySelector('.cp-paid') || {}).checked ? 'Yes' : 'No', s.paidOn || ''].concat(B ? [bk.bank || '', bk.acc ? String(bk.acc) : '', bk.ifsc || '', bk.holder || bk.name || m.name] : []).concat([g('cp-rem')]), m: m, pay: +g('cp-pay') || 0, paid: (tr.querySelector('.cp-paid') || {}).checked };
    });
    var boats = []; list.forEach(function (x) { if (boats.indexOf(x.v) < 0) boats.push(x.v); }); boats.sort();
    var all = [['Monthly salary — ' + mon + ' — vessel-wise'], []], grand = 0;
    boats.forEach(function (b) { var L2 = list.filter(function (x) { return x.v === b; }), st = L2.reduce(function (a, x) { return a + x.pay; }, 0); grand += st; all.push(['🚢 ' + b + ' — ' + L2.length + ' crew']); all.push(H); L2.forEach(function (x) { all.push(x.row); }); var tot = H.map(function () { return ''; }); tot[0] = 'Total ' + b; tot[8] = st; all.push(tot); all.push([]); });
    all.push(['GRAND TOTAL', '', '', '', '', '', '', '', grand]);
    var wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(all); ws['!cols'] = H.map(function (h, k) { return { wch: k === 0 ? 24 : /Account|Bank|holder|Remarks/.test(h) ? 20 : 12 }; }); XLSX.utils.book_append_sheet(wb, ws, 'All boats');
    boats.forEach(function (b) { var L2 = list.filter(function (x) { return x.v === b; }); var a = [[b + ' — salary ' + mon], [], H].concat(L2.map(function (x) { return x.row; })); var tot = H.map(function () { return ''; }); tot[0] = 'Total'; tot[8] = L2.reduce(function (z, x) { return z + x.pay; }, 0); a.push(tot); var w = XLSX.utils.aoa_to_sheet(a); w['!cols'] = ws['!cols']; XLSX.utils.book_append_sheet(wb, w, String(b).replace(/[\\/?*\[\]:]/g, ' ').slice(0, 31) || 'Boat'); });
    if (B) { var bt = [['Bank transfer list — not yet paid — ' + mon], [], ['Name', 'Vessel', 'Bank', 'Account no.', 'IFSC', 'Account holder', 'Amount']]; list.filter(function (x) { return !x.paid && x.pay > 0; }).forEach(function (x) { var bk = x.m.bank || {}; bt.push([x.m.name, x.v, bk.bank || '', bk.acc ? String(bk.acc) : 'MISSING', bk.ifsc || '', bk.holder || bk.name || x.m.name, x.pay]); }); var w2 = XLSX.utils.aoa_to_sheet(bt); w2['!cols'] = [{ wch: 24 }, { wch: 16 }, { wch: 18 }, { wch: 20 }, { wch: 14 }, { wch: 22 }, { wch: 12 }]; XLSX.utils.book_append_sheet(wb, w2, 'Bank transfer list'); }
    XLSX.writeFile(wb, 'TugWatch_Salary_' + ym + '_vessel-wise.xlsx');
    try { audit('Exported crew pay Excel ' + ym, 'var(--accent)'); } catch (e) {}
  };

  /* reminder from the 1st until last month is entered */
  setInterval(function () {
    if (!window.CU || !rights(PAGE).v) return;
    var ym = prevYM(), due = !sheet(ym), pg = document.querySelector('.page.on'); if (!pg) return;
    var show = due && /^(p-crew|p-crew-pay|p-dashboard)$/.test(pg.id), s = $i('tw-cp-strip');
    if (!show) { if (s) s.remove(); return; }
    if (s && s.parentNode === pg) return; if (s) s.remove();
    var mon = new Date(ym + '-01T00:00:00').toLocaleDateString('en-IN', { month: 'long' });
    pg.insertAdjacentHTML('afterbegin', '<div id="tw-cp-strip" style="background:#eff6ff;border:1px solid #bfdbfe;color:#1e3a8a;border-radius:10px;padding:8px 12px;margin:0 0 10px;font-size:13px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">📅 Crew attendance for <b>' + mon + '</b> is not entered yet — salary to be paid is worked out from it.<button class="btn btn-primary btn-sm tw-ro-ok" style="margin-left:auto" onclick="twCPSet(\'ym\',\'' + ym + '\');twCPSet(\'tab\',\'pay\');go(\'' + PAGE + '\')">Enter now</button></div>');
  }, 3000);

  /* page + menu */
  var pt = setInterval(function () {
    var dash = $i('p-dashboard'), after = document.querySelector('.nav-item[data-page="crew"]'); if (!dash || !after) return;
    if (!$i('p-' + PAGE)) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-' + PAGE; dash.parentNode.appendChild(d); }
    if (!document.querySelector('.nav-item[data-page="' + PAGE + '"]')) { var n = document.createElement('div'); n.className = 'nav-item'; n.setAttribute('data-page', PAGE); n.textContent = 'Crew Pay & Alerts'; after.parentNode.insertBefore(n, after.nextSibling); }
    try { PAGE_HOOKS[PAGE] = 'twRenderCrewPay'; PAGE_TITLES[PAGE] = 'Crew Pay & Alerts'; } catch (e) {}
    clearInterval(pt);
  }, 1000);
})();
