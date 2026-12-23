/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.38 — crew profile, crew documents, access move, bunker drafts
   1. Crew: 👁 Profile window — photo, details, certificates with expiry, bank (masked),
      and a Documents section: every attachment with View, Upload, Replace, Remove.
      Add Crew now really uploads the Aadhaar file and photo (before, only the file NAME was saved).
      The Add Crew form's "Exp (yrs)" boxes were really the COC / Medical / Passport EXPIRY dates
      used everywhere else — labels and box type corrected.
   2. Master: move people still on the old page list to the new access setup (one click).
   3. Bunker: fuel received in the daily logs that has no bunker receipt yet → add receipt, pre-filled.
   4. Live updates for settings / Swachh Sagar / tank dips (were only loaded at sign-in).
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return typeof esc === 'function' ? esc(s == null ? '' : s) : String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function fd(d) { try { return d ? fmtDate(d) : '—'; } catch (e) { return d || '—'; } }
  function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function daysTo(d) { if (!d || !/^\d{4}-\d{2}-\d{2}/.test(d)) return null; return Math.round((Date.parse(d.slice(0, 10) + 'T00:00:00Z') - Date.parse(today() + 'T00:00:00Z')) / 864e5); }
  function isBoss() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin')); }
  function rights() {
    if (isBoss()) return { v: 1, a: 1, e: 1, d: 1, u: 1, f: 1 };
    var r = typeof twAccRights === 'function' ? twAccRights('crew') : null; if (r) return r;
    var p = window.CU && Array.isArray(CU.permissions) ? CU.permissions : [];
    return p.indexOf('crew') >= 0 ? { v: 1, a: 1, e: 1, u: 1, f: 1 } : { v: 1 };
  }
  function sensHidden(k) { return !isBoss() && document.body.classList.contains('tw-s-no' + k); }
  function crew() { DB.crew = DB.crew || []; return DB.crew; }
  function byId(id) { return crew().filter(function (c) { return c && c.id === id; })[0]; }
  function saveCrew() { try { saveDB(); } catch (e) {} try { if (typeof syncCollectionToCloud === 'function') syncCollectionToCloud('crew'); } catch (e) {} }
  function initialsOf(n) { return String(n || '?').trim().split(/\s+/).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase(); }

  /* document slots: key, label, number field on the crew record, expiry field on the crew record */
  var SLOTS = [
    ['aadhaar', 'Aadhaar card', '', ''],
    ['passport', 'Passport', 'passno', 'pexp'],
    ['cdc', 'CDC (Continuous Discharge Certificate)', 'cdc', 'cdcexp'],
    ['coc', 'COC (Certificate of Competency)', 'coc', 'cexp'],
    ['indos', 'INDOS', 'indos', ''],
    ['medical', 'Medical fitness', '', 'mexp'],
    ['stcw', 'STCW / other certificates', '', ''],
    ['bank', 'Bank passbook / cancelled cheque', '', ''],
    ['contract', 'Contract / appointment letter', '', ''],
    ['other', 'Other', '', '']
  ];
  function slot(k) { return SLOTS.filter(function (s) { return s[0] === k; })[0] || SLOTS[SLOTS.length - 1]; }
  function docsOf(m) { m.docs = Array.isArray(m.docs) ? m.docs.filter(Boolean) : []; return m.docs; }
  function hasDoc(m, k) { return docsOf(m).some(function (d) { return d.key === k && (d.url || d.data); }); }

  function photoBox(m, w, h) {
    return m.photo ? '<img src="' + E(m.photo) + '" style="width:' + w + 'px;height:' + h + 'px;object-fit:cover;border-radius:10px;border:1px solid var(--b2);flex-shrink:0;background:#fff">'
      : '<div style="width:' + w + 'px;height:' + h + 'px;border-radius:10px;background:var(--accent-dim,#e0ecff);color:var(--accent);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:' + Math.round(w / 3) + 'px;flex-shrink:0">' + E(initialsOf(m.name)) + '</div>';
  }
  function chip(d) {
    var n = daysTo(d); if (n === null) return '<span style="color:var(--t3)">not recorded</span>';
    var c = n < 0 ? 'var(--err)' : n <= 30 ? 'var(--warn)' : 'var(--ok)';
    return '<span style="color:' + c + ';font-weight:700">' + fd(d) + '</span> <span style="font-size:11px;color:' + c + '">' + (n < 0 ? '(expired ' + (-n) + ' d ago)' : n <= 30 ? '(' + n + ' d left)' : '') + '</span>';
  }
  function resizePhoto(file, cb) {
    var r = new FileReader(); r.onload = function () {
      var img = new Image(); img.onload = function () {
        var W = 300, H = 385, c = document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d');
        var sc = Math.max(W / img.width, H / img.height), w = img.width * sc, h = img.height * sc;
        g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(img, (W - w) / 2, Math.max(0, (H - h) / 2 - (h - H) * 0.15), w, h);
        cb(c.toDataURL('image/jpeg', 0.82));
      }; img.onerror = function () { cb(''); }; img.src = r.result;
    }; r.readAsDataURL(file);
  }
  function pickFile(accept, multiple, cb) {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = accept; inp.multiple = !!multiple; inp.style.display = 'none';
    document.body.appendChild(inp);
    inp.onchange = function () { var f = Array.prototype.slice.call(inp.files || []); inp.remove(); if (f.length) cb(f); };
    inp.click();
  }
  function upload(file, m, key, extra, done) {
    if (!file) return done && done(null);
    if (file.size > 15 * 1024 * 1024) { uiAlert('That file is larger than 15 MB. Please scan at a lower resolution.'); return done && done(null); }
    toast('Uploading ' + file.name + '…');
    uploadAttachment(file, 'crew/' + (m.id || 'x'), function (res) {
      if (!res) { toast('Upload failed — please try again', 'var(--err)'); return done && done(null); }
      var d = Object.assign({ id: (typeof uid === 'function' ? uid() : String(Date.now())), key: key, label: slot(key)[1], name: res.name || file.name, url: res.url || '', type: res.type || file.type || '', storage: res.storage || '', path: res.path || '', at: new Date().toISOString(), by: window.CU ? CU.name : '' }, extra || {});
      if (!d.url && res.data) d.data = res.data;
      var cur = byId(m.id) || m; docsOf(cur).push(d); done && done(d, cur);
    });
  }

  /* ───────────── 1a. Add Crew: labels + real uploads ───────────── */
  function fixForm() {
    [['cr-cexp', 'COC Expiry'], ['cr-mexp', 'Medical Expiry'], ['cr-pexp', 'Passport Expiry']].forEach(function (f) {
      var el = $i(f[0]); if (!el || el.dataset.twFixed) return; el.dataset.twFixed = 1;
      el.type = 'date'; el.placeholder = ''; var l = el.closest('.fg') && el.closest('.fg').querySelector('.fl'); if (l) l.textContent = f[1];
    });
    var a = $i('cr-aadhar'); if (a && !a.dataset.twFixed) { a.dataset.twFixed = 1; var l2 = a.closest('.fg').querySelector('.fl'); if (l2) l2.innerHTML = 'Aadhaar Card <span style="font-weight:400;color:var(--t3)">(file is uploaded and kept)</span>'; }
    var p = $i('cr-photo'); if (p && !p.dataset.twFixed) { p.dataset.twFixed = 1; p.accept = 'image/*'; var l3 = p.closest('.fg').querySelector('.fl'); if (l3) l3.innerHTML = 'Passport-size photo'; }
  }
  setInterval(fixForm, 2000);
  if (typeof addCrew === 'function') {
    var oAdd = addCrew;
    window.addCrew = function () {
      var af = $i('cr-aadhar') && $i('cr-aadhar').files[0], pf = $i('cr-photo') && $i('cr-photo').files[0];
      var n0 = crew().length;
      oAdd.apply(this, arguments);
      if (crew().length <= n0) return;
      var m = crew()[crew().length - 1]; if (!m) return;
      if (pf) resizePhoto(pf, function (u) { if (u) { m = byId(m.id) || m; m.photo = u; saveCrew(); try { renderCrew(); } catch (e) {} } });
      if (af) upload(af, m, 'aadhaar', null, function (d, cur) { if (d) { cur.aadhar = d.name; saveCrew(); toast('Aadhaar file saved ✓', 'var(--ok)'); try { renderCrew(); } catch (e) {} } });
      if ($i('cr-photo')) $i('cr-photo').value = '';
    };
    try { eval('addCrew = window.addCrew'); } catch (e) {}
  }

  /* ───────────── 1b. cards ───────────── */
  if (typeof renderCrew === 'function') {
    var oRender = renderCrew;
    window.renderCrew = function () {
      oRender.apply(this, arguments);
      try {
        var cards = document.querySelectorAll('#crew-grid .crew-card');
        cards.forEach(function (card, i) {
          var ck = card.querySelector('[data-col="crew"][data-id]'), m = (ck && byId(ck.getAttribute('data-id'))) || crew()[i]; if (!m) return;
          var av = card.querySelector('.crew-av'); if (av && m.photo) av.outerHTML = '<img class="tw-cr-ph" src="' + E(m.photo) + '" style="width:52px;height:66px;object-fit:cover;border-radius:8px;border:1px solid var(--b2)">';
          var chipEl = card.querySelector('[data-tw-ad]') || Array.prototype.filter.call(card.querySelectorAll('.chip'), function (c) { return /Aadhaar/.test(c.textContent); })[0];
          if (chipEl) {
            chipEl.setAttribute('data-tw-ad', 1);
            var n = docsOf(m).length, cnt = card.querySelector('[data-tw-dc]');
            if (hasDoc(m, 'aadhaar')) { chipEl.className = 'chip chip-ok'; chipEl.textContent = '✓ Aadhaar file'; }
            else { chipEl.className = 'chip chip-err'; chipEl.textContent = m.aadhar ? '⚠ Aadhaar file not saved — upload again' : '✗ Aadhaar missing'; }
            if (!cnt) { chipEl.insertAdjacentHTML('afterend', ' <span class="chip" data-tw-dc="1" style="cursor:pointer"></span>'); cnt = card.querySelector('[data-tw-dc]'); }
            cnt.textContent = '📎 ' + n + ' document' + (n === 1 ? '' : 's'); cnt.onclick = function () { twCrewProfile(m.id, 'docs'); };
          }
          var btns = card.querySelector('[style*="display:flex;gap:4px"]') || card.querySelector('[style*="display:flex;gap:5px"]');
          if (btns && !btns.querySelector('[data-tw-prof]')) {
            var bt = document.createElement('button'); bt.className = 'btn btn-primary btn-sm'; bt.setAttribute('data-tw-prof', 1); bt.style.fontSize = '10px';
            bt.textContent = '👁 Profile'; btns.insertBefore(bt, btns.firstChild);
          }
          var pb = btns && btns.querySelector('[data-tw-prof]'); if (pb) pb.onclick = function () { twCrewProfile(m.id); };
        });
      } catch (e) { console.warn('crew cards', e); }
    };
    try { eval('renderCrew = window.renderCrew'); } catch (e) {}
  }

  /* ───────────── 1c. profile window ───────────── */
  window.twCrewProfile = function (id, focus) {
    var m = byId(id); if (!m) return;
    if (!m.id) return;
    var R = rights(), old = $i('tw-cr-prof'); if (old) old.remove();
    var row = function (a, b) { return '<div style="display:flex;gap:10px;padding:6px 0;border-top:1px solid var(--b1);font-size:13.5px"><div style="width:160px;color:var(--t3);flex-shrink:0">' + a + '</div><div style="font-weight:600;word-break:break-word;flex:1">' + (b || '—') + '</div></div>'; };
    var son = m.son, onb = daysTo(son); onb = onb === null ? '' : ' <span style="font-size:11.5px;color:var(--t3)">(' + (-onb) + ' days on board)</span>';
    var age = m.dob && /^\d{4}/.test(m.dob) ? Math.floor((Date.now() - Date.parse(m.dob)) / (365.25 * 864e5)) : null;
    var bank = m.bank || null, acc = bank && bank.acc ? String(bank.acc) : '';
    var accM = acc ? (acc.length > 4 ? '•'.repeat(acc.length - 4) + acc.slice(-4) : acc) : '';
    var bankHtml = !bank ? '<span style="color:var(--err)">⚠ No bank details</span>'
      : sensHidden('bank') ? '<span style="color:var(--t3)">Hidden for your account</span>'
      : E(bank.bank || '') + ' · A/C <span id="tw-cr-acc" style="font-family:var(--fm)">' + E(accM) + '</span>' + (acc.length > 4 ? ' <a href="#" style="font-size:11px" onclick="twCrewAcc();return false">show / hide</a>' : '')
        + (bank.ifsc ? '<br><span style="font-weight:400;color:var(--t2)">IFSC ' + E(bank.ifsc) + (bank.branch ? ' · ' + E(bank.branch) : '') + (bank.holder ? ' · ' + E(bank.holder) : '') + (bank.upi ? ' · UPI ' + E(bank.upi) : '') + '</span>' : '');
    var sal = sensHidden('salary') ? 'Hidden for your account' : (m.sal ? '₹' + (typeof fmt === 'function' ? fmt(m.sal) : m.sal) + ' / month' : '');

    var docs = docsOf(m);
    var docRows = SLOTS.map(function (s) {
      var list = docs.filter(function (d) { return d.key === s[0]; });
      var num = s[2] ? m[s[2]] : '', exp = s[3] ? m[s[3]] : '';
      var meta = (num ? 'No. <b>' + E(num) + '</b>' : '') + (s[3] ? (num ? ' · ' : '') + 'Expiry ' + chip(exp) : '');
      var files = list.length ? list.map(function (d) {
        var mine = isBoss() || R.d || (window.CU && d.by === CU.name);
        return '<div style="display:flex;gap:6px;align-items:center;margin-top:4px;flex-wrap:wrap"><button class="btn btn-outline btn-sm" onclick="twCrewDocView(\'' + E(m.id) + '\',\'' + E(d.id) + '\')">👁 View</button>'
          + '<span style="font-size:12px;word-break:break-all">' + E(d.name || 'file') + '</span><span style="font-size:11px;color:var(--t3)">' + E([d.by, d.at ? fd(d.at.slice(0, 10)) : ''].filter(Boolean).join(', ')) + '</span>'
          + (mine && (R.e || R.d) ? '<button class="btn btn-outline btn-sm" style="color:var(--err);padding:3px 7px" title="Remove this file" onclick="twCrewDocDel(\'' + E(m.id) + '\',\'' + E(d.id) + '\')">🗑</button>' : '') + '</div>';
      }).join('') : '<div style="font-size:12px;color:var(--t3);margin-top:3px">' + (s[0] === 'aadhaar' && m.aadhar ? '⚠ Only the file name "' + E(m.aadhar) + '" was kept when this person was added — the file itself was never saved. Please upload it again.' : 'Not uploaded') + '</div>';
      return '<div style="border:1px solid var(--b1);border-radius:10px;padding:9px 11px;' + (list.length ? '' : 'background:var(--s1,#f8fafc)') + '"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap">'
        + '<div><div style="font-weight:700;font-size:13px">' + (list.length ? '✅ ' : '⬜ ') + E(s[1]) + '</div>' + (meta ? '<div style="font-size:12px;color:var(--t2);margin-top:2px">' + meta + '</div>' : '') + '</div>'
        + (R.u || R.e || R.a ? '<button class="btn btn-outline btn-sm" onclick="twCrewDocAdd(\'' + E(m.id) + '\',\'' + s[0] + '\')">⬆ ' + (list.length ? 'Add / replace' : 'Upload') + '</button>' : '') + '</div>' + files + '</div>';
    }).join('');
    var have = SLOTS.filter(function (s) { return docs.some(function (d) { return d.key === s[0]; }); }).length;

    window.__twCrAcc = [acc, accM];
    var w = document.createElement('div'); w.id = 'tw-cr-prof'; w.className = 'overlay on'; w.style.zIndex = 10060;
    w.innerHTML = '<div class="modal" style="max-width:760px;max-height:92vh;overflow:auto">'
      + '<div style="display:flex;gap:16px;align-items:flex-start;margin-bottom:12px">' + photoBox(m, 110, 140)
      + '<div style="flex:1;min-width:0"><div style="font-size:21px;font-weight:800;line-height:1.2">' + E(m.name) + '</div><div style="color:var(--accent);font-size:14px;margin-top:3px">' + E(m.role || '') + '</div>'
      + '<div style="margin-top:6px;font-size:13px">🚢 <b>' + E(typeof vname === 'function' ? vname(m.vessel) : m.vessel) + '</b>' + (m.crewno ? ' · Crew No <b>' + E(m.crewno) + '</b>' : '') + (m.signOff ? ' · <span style="color:var(--warn)">Signed off ' + fd(m.signOff) + '</span>' : '') + '</div>'
      + '<div style="margin-top:4px;font-size:12px;color:var(--t3)">📎 ' + have + ' of ' + SLOTS.length + ' document types on file</div>'
      + '<div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap">'
      + (R.e ? '<button class="btn btn-outline btn-sm" onclick="twCrewPhoto(\'' + E(m.id) + '\')">📷 ' + (m.photo ? 'Change' : 'Add') + ' photo</button>' : '')
      + (R.e ? '<button class="btn btn-outline btn-sm" onclick="twCrewIdsEdit(\'' + E(m.id) + '\')">✏️ Numbers & expiry dates</button>' : '')
      + (R.e && typeof openEdit === 'function' ? '<button class="btn btn-outline btn-sm" onclick="document.getElementById(\'tw-cr-prof\').remove();openEdit(\'crew\',' + crew().indexOf(m) + ')">✏️ Edit details</button>' : '')
      + '</div></div></div>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:0 22px">'
      + '<div><div style="font-weight:800;font-size:12px;color:var(--t3);text-transform:uppercase;letter-spacing:.05em;margin:6px 0 2px">Personal</div>'
      + row('Date of birth', m.dob ? fd(m.dob) + (age ? ' <span style="font-weight:400;color:var(--t3)">(' + age + ' yrs)</span>' : '') : '') + row('Mobile', m.mob ? '<a href="tel:' + E(String(m.mob).replace(/\s/g, '')) + '">' + E(m.mob) + '</a>' : '') + row('Home station', E(m.station || '')) + row('Aadhaar', hasDoc(m, 'aadhaar') ? '✅ File on record' : '<span style="color:var(--err)">File missing</span>') + '</div>'
      + '<div><div style="font-weight:800;font-size:12px;color:var(--t3);text-transform:uppercase;letter-spacing:.05em;margin:6px 0 2px">Service</div>'
      + row('Sign-on', son ? fd(son) + onb : '') + row('Salary', sal) + row('Bank', bankHtml) + row('Added by', E([m._by, m._ts].filter(Boolean).join(', '))) + '</div></div>'
      + '<div style="font-weight:800;font-size:12px;color:var(--t3);text-transform:uppercase;letter-spacing:.05em;margin:14px 0 6px" id="tw-cr-docs">Documents & certificates</div>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:8px">' + docRows + '</div>'
      + '<div class="modal-footer" style="flex-wrap:wrap"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-cr-prof\').remove()">Close</button>'
      + (typeof printCrewBioData === 'function' ? '<button class="btn btn-outline" onclick="printCrewBioData(' + crew().indexOf(m) + ')">🖨 Bio-data</button>' : '')
      + (typeof generateCrewIDCard === 'function' ? '<button class="btn btn-primary" onclick="generateCrewIDCard(' + crew().indexOf(m) + ')">🆔 ID card</button>' : '') + '</div></div>';
    document.body.appendChild(w);
    w.addEventListener('click', function (e) { if (e.target === w) w.remove(); });
    if (focus === 'docs') setTimeout(function () { var d = $i('tw-cr-docs'); if (d) d.scrollIntoView({ block: 'start' }); }, 50);
  };
  window.twCrewAcc = function () { var s = $i('tw-cr-acc'), a = window.__twCrAcc || ['', '']; if (s) s.textContent = s.textContent.indexOf('•') >= 0 ? a[0] : a[1]; };
  function refresh(id, focus) { saveCrew(); try { renderCrew(); } catch (e) {} if ($i('tw-cr-prof')) twCrewProfile(id, focus); }

  window.twCrewDocView = function (id, did) {
    var m = byId(id); if (!m) return; var d = docsOf(m).filter(function (x) { return x.id === did; })[0]; if (!d) return;
    if (!isBoss() && !rights().f && !rights().v) { uiAlert('You do not have access to open files here.'); return; }
    twViewFile(d.url || d.data, d.name || d.label);
  };
  window.twCrewDocAdd = function (id, key) {
    var m = byId(id); if (!m) return; var s = slot(key);
    pickFile('.pdf,image/*', key === 'stcw' || key === 'other', function (files) {
      var i = 0; (function next() {
        if (i >= files.length) { m = byId(id) || m; if (key === 'aadhaar') m.aadhar = files[files.length - 1].name; try { audit('Crew document uploaded: ' + m.name + ' — ' + s[1], 'var(--ok)'); } catch (e) {} toast(s[1] + ' saved ✓', 'var(--ok)'); refresh(id, 'docs'); if (s[3] && !m[s[3]]) setTimeout(function () { twCrewIdsEdit(id, key); }, 300); return; }
        upload(files[i++], m, key, null, function () { next(); });
      })();
    });
  };
  window.twCrewDocDel = function (id, did) {
    var m = byId(id); if (!m) return; var d = docsOf(m).filter(function (x) { return x.id === did; })[0]; if (!d) return;
    if (!confirm('Remove "' + (d.name || d.label) + '" from ' + m.name + '\'s documents?')) return;
    (function () {
      m.docs = docsOf(m).filter(function (x) { return x.id !== did; });
      m.docsRemoved = (m.docsRemoved || []).concat([Object.assign({}, d, { removedBy: window.CU ? CU.name : '', removedAt: new Date().toISOString() })]).slice(-30);
      try { audit('Crew document removed: ' + m.name + ' — ' + (d.label || d.key), 'var(--warn)'); } catch (e) {}
      refresh(id, 'docs');
    })();
  };
  window.twCrewPhoto = function (id) {
    var m = byId(id); if (!m) return;
    pickFile('image/*', false, function (fs) { resizePhoto(fs[0], function (u) { if (!u) { uiAlert('Could not read that picture.'); return; } m = byId(id) || m; m.photo = u; toast('Photo saved ✓', 'var(--ok)'); refresh(id); }); });
  };
  window.twCrewIdsEdit = function (id, only) {
    var m = byId(id); if (!m) return; var old = $i('tw-cr-ids'); if (old) old.remove();
    var f = [['passno', 'Passport number', 'text'], ['pexp', 'Passport expiry', 'date'], ['cdc', 'CDC number', 'text'], ['cdcexp', 'CDC expiry', 'date'], ['coc', 'COC number', 'text'], ['cexp', 'COC expiry', 'date'], ['indos', 'INDOS number', 'text'], ['mexp', 'Medical fitness valid until', 'date']];
    var w = document.createElement('div'); w.id = 'tw-cr-ids'; w.className = 'overlay on'; w.style.zIndex = 10070;
    w.innerHTML = '<div class="modal" style="max-width:520px"><div class="modal-title">' + E(m.name) + ' — numbers & expiry dates</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
      + f.map(function (x) { var v = m[x[0]] || ''; if (x[2] === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(v)) v = ''; return '<div class="fg"><label class="fl">' + x[1] + '</label><input class="fi" type="' + x[2] + '" data-k="' + x[0] + '" value="' + E(v) + '"></div>'; }).join('')
      + '</div><div style="font-size:11.5px;color:var(--t3);margin-top:8px">Expiry dates show on the crew card, the Alerts page and the daily email.</div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-cr-ids\').remove()">Cancel</button><button class="btn btn-primary" id="tw-cr-ids-ok">Save</button></div></div>';
    document.body.appendChild(w);
    if (only) { var s = slot(only); var t = w.querySelector('[data-k="' + (s[3] || s[2]) + '"]'); if (t) setTimeout(function () { t.focus(); }, 50); }
    $i('tw-cr-ids-ok').onclick = function () {
      m = byId(id) || m;
      w.querySelectorAll('[data-k]').forEach(function (i) { m[i.dataset.k] = i.value.trim(); });
      m._edited_by = window.CU ? CU.name : ''; m._edited_ts = new Date().toLocaleString('en-IN');
      w.remove(); toast('Saved ✓', 'var(--ok)'); refresh(id);
    };
  };

  /* ───────────── 2. move old-style access to the new setup ───────────── */
  function legacyPeople() {
    var map = (DB.masterConfig && DB.masterConfig.access) || {}, seen = {}, out = [];
    ['accounts', 'users', 'dynamicAdmins'].forEach(function (col) {
      var a = DB[col]; a = Array.isArray(a) ? a : a && typeof a === 'object' ? Object.keys(a).map(function (k) { return a[k]; }) : [];
      a.forEach(function (u) {
        if (!u || u.role === 'master') return; var n = String(u.username || u.user || '').toUpperCase(); if (!n || seen[n]) return;
        if (!Array.isArray(u.permissions) || !u.permissions.length) return; if (map[n] && map[n].pages) return;
        seen[n] = 1; out.push({ user: n, name: u.name || n, role: u.role, pages: u.permissions.slice() });
      });
    });
    return out;
  }
  window.twAccMigrate = function (silent) {
    if (!window.CU || CU.role !== 'master') return;
    var L = legacyPeople(); if (!L.length) { if (!silent) uiAlert('Everyone already uses the new access setup.'); return; }
    var old = $i('tw-accmig'); if (old) old.remove();
    var never = typeof TW_ACC_NEVER !== 'undefined' ? TW_ACC_NEVER : [];
    var w = document.createElement('div'); w.id = 'tw-accmig'; w.className = 'overlay on'; w.style.zIndex = 10065;
    w.innerHTML = '<div class="modal" style="max-width:600px"><div class="modal-title">Move to the new access setup</div>'
      + '<div style="font-size:13px;line-height:1.6;color:var(--t2)">These people still use the old page list, so some buttons (Add, Edit, Upload) can go missing for them. Moving them keeps every page they have now and gives them, on each page:</div>'
      + '<div style="margin:8px 0;display:flex;gap:12px;flex-wrap:wrap;font-size:13px">' + [['v', 'View'], ['a', 'Add'], ['e', 'Edit'], ['u', 'Upload'], ['f', 'Open files'], ['d', 'Delete']].map(function (x) { return '<label><input type="checkbox" data-r="' + x[0] + '"' + (x[0] === 'd' ? '' : ' checked') + (x[0] === 'v' ? ' disabled' : '') + '> ' + x[1] + '</label>'; }).join('') + '</div>'
      + '<div style="font-size:12.5px;margin:4px 0 2px;color:var(--t3)">They can also see (tick to allow):</div><div style="display:flex;gap:12px;flex-wrap:wrap;font-size:13px">'
      + [['bank', 'Bank numbers'], ['salary', 'Salaries'], ['insValue', 'Insurance values'], ['export', 'Excel export']].map(function (x) { return '<label><input type="checkbox" data-s="' + x[0] + '" checked> ' + x[1] + '</label>'; }).join('') + '</div>'
      + '<div style="margin-top:10px;border-top:1px solid var(--b1)">' + L.map(function (p) { return '<label style="display:flex;gap:8px;padding:7px 0;border-bottom:1px solid var(--b1);font-size:13px"><input type="checkbox" data-u="' + E(p.user) + '" checked> <b>' + E(p.name) + '</b> <span style="color:var(--t3)">' + E(p.role || '') + ' · ' + p.pages.filter(function (x) { return never.indexOf(x) < 0; }).length + ' pages</span></label>'; }).join('') + '</div>'
      + '<div style="font-size:11.5px;color:var(--t3);margin-top:8px">You can fine-tune anyone afterwards with “Set up access”. Nothing else changes.</div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" id="tw-accmig-later">Later</button><button class="btn btn-primary" id="tw-accmig-ok">Move now</button></div></div>';
    document.body.appendChild(w);
    $i('tw-accmig-later').onclick = function () { try { localStorage.setItem('tw_accmig_later', String(Date.now())); } catch (e) {} w.remove(); };
    $i('tw-accmig-ok').onclick = function () {
      var r = {}; w.querySelectorAll('[data-r]').forEach(function (c) { if (c.checked) r[c.dataset.r] = 1; });
      var sens = {}; w.querySelectorAll('[data-s]').forEach(function (c) { sens[c.dataset.s] = c.checked; });
      var pick = {}; w.querySelectorAll('[data-u]').forEach(function (c) { if (c.checked) pick[c.dataset.u] = 1; });
      var map = (typeof twAccMap === 'function') ? twAccMap() : ((DB.masterConfig = DB.masterConfig || {}).access = DB.masterConfig.access || {}), done = [];
      L.forEach(function (p) {
        if (!pick[p.user]) return; var pages = {};
        p.pages.forEach(function (pg) { if (never.indexOf(pg) < 0) pages[pg] = Object.assign({}, r); });
        map[p.user] = { pages: pages, sens: Object.assign({}, sens), updatedAt: new Date().toISOString(), updatedBy: CU.name, migrated: true };
        done.push(p.name);
      });
      try { saveDB(); } catch (e) {} try { if (typeof syncCollectionToCloud === 'function') syncCollectionToCloud('masterConfig'); } catch (e) {}
      try { audit('Access moved to the new setup: ' + done.join(', '), 'var(--accent)'); } catch (e) {}
      w.remove(); toast(done.length ? 'Done ✓ — ' + done.join(', ') + ' now on the new access setup' : 'Nobody selected', 'var(--ok)');
    };
  };
  /* ask the Master once a day while anyone is left on the old list */
  var askT = setInterval(function () {
    if (!window.CU || !window.DB || !DB.masterConfig) return;
    clearInterval(askT); if (CU.role !== 'master') return;
    var later = 0; try { later = +localStorage.getItem('tw_accmig_later') || 0; } catch (e) {}
    if (Date.now() - later < 864e5) return;
    setTimeout(function () { if (legacyPeople().length && !document.querySelector('.overlay.on')) twAccMigrate(true); }, 6000);
  }, 3000);

  /* ───────────── 3. bunker receipts from fuel-log deliveries ───────────── */
  function deliveries() {
    var H = DB.hsd || {}, out = [];
    Object.keys(H).forEach(function (k) {
      var e = H[k]; if (!e || !Array.isArray(e.trips)) return;
      e.trips.forEach(function (t) { var q = t && t.hsd ? +t.hsd.recv || 0 : 0; if (q > 0) out.push({ date: e.date, vessel: e.vessel, qty: q }); });
    });
    var rec = (DB.bunkerReceipts || []).filter(Boolean);
    return out.filter(function (d) {
      return !rec.some(function (b) { return b.vessel === d.vessel && Math.abs((Date.parse(b.date) - Date.parse(d.date)) / 864e5) <= 2 && Math.abs((+b.qty || 0) - d.qty) <= Math.max(20, d.qty * 0.03); });
    }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  }
  window.twBunkerFromLogs = function () {
    var L = deliveries(), old = $i('tw-bunlog'); if (old) old.remove();
    var vn = function (v) { return typeof vname === 'function' ? vname(v) : v; };
    var w = document.createElement('div'); w.id = 'tw-bunlog'; w.className = 'overlay on'; w.style.zIndex = 10060;
    w.innerHTML = '<div class="modal" style="max-width:640px;max-height:90vh;overflow:auto"><div class="modal-title">⛽ Fuel received in the daily logs — no bunker receipt yet</div>'
      + (L.length ? '<div style="font-size:12.5px;color:var(--t2);margin-bottom:8px">' + L.length + ' deliver' + (L.length === 1 ? 'y' : 'ies') + '. Click “Add receipt” — the date, vessel and quantity are filled in; add the supplier, delivery-note number, rate and a photo of the note.</div>'
        + '<table style="width:100%;border-collapse:collapse;font-size:13px"><tr style="text-align:left;color:var(--t3)"><th style="padding:5px">Date</th><th style="padding:5px">Vessel</th><th style="padding:5px;text-align:right">Received (L)</th><th></th></tr>'
        + L.map(function (d, i) { return '<tr style="border-top:1px solid var(--b1)"><td style="padding:6px 5px">' + fd(d.date) + '</td><td style="padding:6px 5px">' + E(vn(d.vessel)) + '</td><td style="padding:6px 5px;text-align:right;font-family:var(--fm);font-weight:700">' + (typeof fmt === 'function' ? fmt(d.qty) : d.qty) + '</td><td style="padding:6px 5px;text-align:right"><button class="btn btn-primary btn-sm" onclick="twBunkerPrefill(' + i + ')">➕ Add receipt</button></td></tr>'; }).join('') + '</table>'
        : '<div style="padding:20px;text-align:center;color:var(--ok)">✅ Every delivery in the fuel logs has a bunker receipt.</div>')
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-bunlog\').remove()">Close</button></div></div>';
    w.__list = L; document.body.appendChild(w);
  };
  window.twBunkerPrefill = function (i) {
    var w = $i('tw-bunlog'), d = w && w.__list && w.__list[i]; if (!d) return; w.remove();
    if (typeof openModal === 'function') openModal('m-bunker');
    setTimeout(function () {
      var set = function (id, v) { var el = $i(id); if (el) { el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); el.dispatchEvent(new Event('input', { bubbles: true })); } };
      set('br-date', d.date); set('br-vessel', d.vessel); set('br-qty', d.qty); var g = $i('br-grade'); if (g && !g.value) set('br-grade', 'HSD');
      set('br-rem', 'Received as per daily fuel log of ' + fd(d.date));
    }, 150);
  };
  setInterval(function () {
    var hdr = document.querySelector('#p-bunker .page-hdr > div:last-child'); if (!hdr || $i('tw-bunlog-btn')) return;
    var n = deliveries().length; var b = document.createElement('button'); b.id = 'tw-bunlog-btn'; b.className = 'btn btn-outline btn-sm';
    b.textContent = '⛽ From fuel logs' + (n ? ' (' + n + ')' : ''); b.title = 'Deliveries in the daily fuel logs without a bunker receipt'; b.onclick = window.twBunkerFromLogs; hdr.appendChild(b);
  }, 2000);

  /* ───────────── 4. live updates for a few collections that were only read at sign-in ───────────── */
  var liveT = setInterval(function () {
    if (typeof FB_DB === 'undefined' || !FB_DB || typeof TWSync === 'undefined' || !window.CU) return;
    clearInterval(liveT);
    ['masterConfig', 'swachhSagar', 'tankDip'].forEach(function (col) {
      try {
        (window.twFbWatch ? function (c, f) { return twFbWatch(c, f, null, true); } : function (c, f) { return FB_DB.ref('tugwatch/' + c).on('value', f); })(col, function (s) {
          var before = TWSync.hashOf(DB[col]); TWSync.applyIncoming(col, s.val());
          if (TWSync.hashOf(DB[col]) !== before && typeof twLiveChanged === 'function') twLiveChanged(col);
        });
      } catch (e) { console.warn('live ' + col, e); }
    });
  }, 4000);
})();
