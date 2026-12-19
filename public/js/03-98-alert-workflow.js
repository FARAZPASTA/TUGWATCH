/* ═══════════════════════════════════════════════════════════════════════
   TugWatch 9.84 — alert settings, renewal workflow, mobilisation, who may remove alerts
   • ⚙ Alert settings: each alert type on / off and how many days before expiry it shows;
     special rules for single documents (e.g. Harbour Craft Licence 90 days)
   • Renewal right from the Alerts page, for certificates / licences (HCL…), vehicle, crew
     and insurance expiries:
       📝 Applied (date, office, receipt No., RECEIVING COPY) → 📤 share the receiving copy
       → ✅ New one received (upload the new document + new expiry) — the old one is kept
   • 🛳️ Mobilisation register: Applied → Received; on receipt the NDC copy is required and an
     NDC record is added to the NDC register by itself
   • Who may snooze / remove alerts: Master decides (Fleet Admins, all staff, or named users).
     The “added on another device” box gets ✕ remove for those people.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  var E = function (s) { return typeof twEsc === 'function' ? twEsc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var $i = function (id) { return document.getElementById(id); };
  var td = function () { return typeof today === 'function' ? today() : new Date().toISOString().slice(0, 10); };
  var fd = function (d) { return d ? (typeof fmtDate === 'function' ? fmtDate(d) : d) : '—'; };
  var vn = function (id) { return typeof vname === 'function' ? vname(id) : id; };
  var me = function () { return window.CU ? (CU.name || CU.username || '') : ''; };
  var sync = function (cols) { try { saveDB(); } catch (e) {} try { TWSync.syncNow(cols); } catch (e) {} };
  var note = function (msg, kind) { try { pushNotification(msg + ' — by ' + me(), kind || 'info', 'all'); } catch (e) {} };
  var log = function (msg, c) { try { audit(msg, c || 'var(--accent)'); } catch (e) {} };
  function isMaster() { return !!(window.CU && (CU.role === 'master' || String(CU.username || '').toUpperCase() === String(DB.masterUsername || 'FARAZ').toUpperCase())); }
  function isBoss() { return typeof isMasterOrAdmin === 'function' ? isMasterOrAdmin() : isMaster(); }
  function rawCfg() { DB.masterConfig = DB.masterConfig || {}; return DB.masterConfig.alertCfg || {}; }

  /* ───────────── who may snooze / remove alerts ───────────── */
  function canDismiss() {
    if (!window.CU) return false; if (isMaster()) return true;
    var d = rawCfg().dismiss || {}, u = String(CU.username || '').toUpperCase();
    if ((d.users || []).map(function (x) { return String(x).toUpperCase(); }).indexOf(u) >= 0) return true;
    if (CU.role === 'admin' || CU.role === 'superadmin') return d.admin !== false;
    return !!d.staff;
  }
  window.twCanDismissAlerts = canDismiss;

  /* ───────────── per-type and per-document rules ───────────── */
  var APP_KINDS = ['NDC', 'Port clearance', 'Voyage permission', 'Mobilisation'];
  var NODATE_KINDS = ['Missing document', 'Deficiency', 'Ration'];
  function normT(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9&]+/g, ' ').trim(); }
  function ruleFor(it) {
    var w = normT(it.what), best = null;
    (rawCfg().rules || []).forEach(function (r) { var n = normT(r && r.name); if (n && w.indexOf(n) >= 0 && (!best || n.length > normT(best.name).length)) best = r; });
    return best;
  }
  function leadOf(it, base) {
    var c = rawCfg(), r = ruleFor(it);
    if (r) return { show: r.on !== false, days: +r.days || +((c.lead || {})[it.kind]) || base };
    return { show: !((c.off || {})[it.kind]), days: +((c.lead || {})[it.kind]) || base };
  }
  /* look far enough ahead for the longest rule; each alert is then cut to its own days */
  if (typeof twAlCfg === 'function') {
    var oCfg = twAlCfg;
    twAlCfg = window.twAlCfg = function () {
      var c = oCfg.apply(this, arguments), r = rawCfg(), mx = c.ahead;
      Object.keys(r.lead || {}).forEach(function (k) { mx = Math.max(mx, +r.lead[k] || 0); });
      (r.rules || []).forEach(function (x) { mx = Math.max(mx, +(x && x.days) || 0); });
      c.baseAhead = c.ahead; c.ahead = Math.min(400, mx); return c;
    };
  }

  /* ───────────── which record an alert belongs to ───────────── */
  var LIST = function (col) { return (DB[col] || []).filter(Boolean); };
  function findIn(col, test) { var a = DB[col] || []; for (var i = 0; i < a.length; i++) if (a[i] && test(a[i])) return { o: a[i], i: i }; return null; }
  function srcOf(it) {
    if (!it || it.done || it.days == null || !it.date) return null;
    var d = it.date, who = it.who || '', what = it.what || '', f, h;
    if (it.kind === 'Certificate') {
      h = findIn('certs', function (c) { return c.expiry && String(c.expiry).slice(0, 10) === d && what === c.name + ' expires' && vn(c.vessel) === who; });
      if (h) return { col: 'certs', id: h.o.id, i: h.i, field: 'expiry', label: h.o.name, who: who, vessel: h.o.vessel };
    }
    if (it.kind === 'Insurance') {
      f = /^H&M/.test(what) ? 'hmTo' : /^P&I/.test(what) ? 'piExpiry' : '';
      h = f && findIn('vessels', function (v) { return v.name === who && String(v[f] || '').slice(0, 10) === d; });
      if (h) return { col: 'vessels', id: h.o.id, i: h.i, field: f, label: f === 'hmTo' ? 'H&M insurance' : 'P&I cover', who: who, vessel: h.o.id };
    }
    if (it.kind === 'Crew') {
      f = { COC: 'cexp', Medical: 'mexp', Passport: 'pexp' }[what.replace(/ expires$/, '')];
      h = f && findIn('crew', function (m) { return m.name && who.indexOf(m.name) === 0 && String(m[f] || '').slice(0, 10) === d; });
      if (h) return { col: 'crew', id: h.o.id, i: h.i, field: f, label: what.replace(/ expires$/, ''), who: who, vessel: h.o.vessel };
    }
    if (it.kind === 'Vehicle') {
      var lab = what.replace(/ expires$/, ''); f = { RC: 'rcExpiry', Insurance: 'insExpiry', PUC: 'pucExpiry', Fitness: 'fitExpiry' }[lab];
      h = findIn('vehicles', function (v) { return (v.regNo || v.model || 'Vehicle') === who && ((f && String(v[f] || '').slice(0, 10) === d) || (v.extraDocs || []).some(function (x) { return x && x.label === lab && String(x.expiry || '').slice(0, 10) === d; })); });
      if (h) {
        if (f && String(h.o[f] || '').slice(0, 10) === d) return { col: 'vehicles', id: h.o.id, i: h.i, field: f, label: lab, who: who };
        var xi = -1; (h.o.extraDocs || []).forEach(function (x, k) { if (x && x.label === lab && String(x.expiry || '').slice(0, 10) === d) xi = k; });
        if (xi >= 0) return { col: 'vehicles', id: h.o.id, i: h.i, field: 'x:' + xi, label: lab, who: who };
      }
    }
    return null;
  }
  function objOf(s) {
    var a = DB[s.col] || [], o = s.id ? a.filter(function (x) { return x && x.id === s.id; })[0] : null;
    return o || (a[s.i] && (!s.id || a[s.i].id === s.id) ? a[s.i] : null);
  }
  function getX(o, f) { if (/^x:/.test(f)) { var d = (o.extraDocs || [])[+f.slice(2)]; return d ? d.expiry : ''; } return o[f]; }
  function setX(o, f, v) { if (/^x:/.test(f)) { var d = (o.extraDocs || [])[+f.slice(2)]; if (d) d.expiry = v; } else o[f] = v; }
  /* renewal state: certificates keep the old c.renewal (Vault / Certificates use it too) */
  function stOf(s, o) { o = o || objOf(s); if (!o) return null; if (s.col === 'certs') return o.renewal || null; return (o.renew || {})[s.field] || null; }
  function setSt(s, o, v) { if (s.col === 'certs') { o.renewal = v; return; } o.renew = o.renew || {}; if (v) o.renew[s.field] = v; else delete o.renew[s.field]; }
  window.twRenSrcOf = srcOf;

  /* ───────────── the renewal window ───────────── */
  var CUR = null, ACKFILE = null;
  function twRenOpen(s) {
    var o = objOf(s); if (!o) { uiAlert('This record was not found — it may have been changed. Refresh and try again.'); return; }
    CUR = s; ACKFILE = null;
    var r = stOf(s, o) || {}, st = r.status || '', exp = getX(o, s.field);
    var days = exp ? Math.round((Date.parse(String(exp).slice(0, 10) + 'T00:00:00') - Date.parse(td() + 'T00:00:00')) / 864e5) : null;
    var period = 365; if (s.col === 'certs' && o.issue && o.expiry) { var n = Math.round((Date.parse(o.expiry) - Date.parse(o.issue)) / 864e5); if (n > 30) period = n + 1; }
    var sug = new Date(Date.parse(td() + 'T00:00:00') + (period - 1) * 864e5).toISOString().slice(0, 10);
    var old = $i('tw-rnw'); if (old) old.remove();
    var box = function (n, title, done, on, body) {
      return '<div class="tw-rn-step' + (on ? ' on' : '') + (done ? ' done' : '') + '"><div class="h"><span class="n">' + (done ? '✓' : n) + '</span><b>' + title + '</b></div>' + body + '</div>';
    };
    var ack = r.ack || null;
    var applied = st === 'applied' || st === 'issued';
    var step1 = applied
      ? '<div class="tw-rn-sum">📨 Applied on <b>' + fd(r.appliedOn) + '</b>' + (r.appliedTo ? ' to <b>' + E(r.appliedTo) + '</b>' : '') + (r.ref ? ' · receipt / ref <b>' + E(r.ref) + '</b>' : '') + (r.by ? ' · by ' + E(r.by) : '') + '</div>'
        + '<div class="tw-rn-sum">👤 Follow-up: <b>' + E(personName(r.owner) || '—') + '</b>' + (r.chaseOn ? ' · ⏰ chase on <b>' + fd(r.chaseOn) + '</b>' + (r.chaseOn <= td() ? ' <b style="color:#dc2626">(due)</b>' : '') : '') + (r.fee ? ' · fee ₹' + E(r.fee) : '') + '</div>'
        + (ack ? '<div class="tw-rn-ack">🧾 Receiving copy: <a href="#" onclick="twViewFile(\'' + E(ack.url) + '\',\'' + E(ack.name || 'Receiving copy') + '\');return false">' + E(ack.name || 'open') + '</a></div>'
          + '<div class="tw-rn-share"><span>📤 Share it:</span><button class="btn btn-sm btn-outline" onclick="twRenShare(\'wa\')">WhatsApp</button><button class="btn btn-sm btn-outline" onclick="twRenShare(\'mail\')">E-mail</button><button class="btn btn-sm btn-outline" onclick="twRenShare(\'sys\')">More…</button><button class="btn btn-sm btn-outline" onclick="twRenShare(\'copy\')">Copy link</button></div>'
          : '<div class="tw-rn-warn">No receiving copy yet. <label class="btn btn-sm btn-outline" style="cursor:pointer">📎 Add it<input type="file" accept="image/*,.pdf" capture="environment" style="display:none" onchange="twRenAddAck(this)"></label></div>')
        + '<button class="btn btn-ghost btn-sm" onclick="twRenEditApplied()">✏️ Change these details</button>'
      : '<div class="fr2"><div class="fg"><label class="fl">Applied on</label><input class="fi" type="date" id="rn-ap" value="' + (r.appliedOn || td()) + '"></div>'
        + '<div class="fg"><label class="fl">Applied to (office / authority)</label><input class="fi" id="rn-to" data-nocaps placeholder="e.g. Maritime Board / MMD / RTO" value="' + E(r.appliedTo || (s.col === 'certs' ? o.auth || '' : '')) + '"></div></div>'
        + '<div class="fg"><label class="fl">Receipt / application No.</label><input class="fi" id="rn-ref" data-nocaps value="' + E(r.ref || '') + '"></div>'
        + '<div class="fg"><label class="fl">Receiving copy (acknowledgement / receipt) — photo or PDF</label><input class="fi" type="file" id="rn-ack" accept="image/*,.pdf"></div>'
        + '<div class="fr2"><div class="fg"><label class="fl">Who follows it up?</label><select class="fi" id="rn-own">' + peopleOpts(r.owner || meU()) + '</select></div>'
        + '<div class="fg"><label class="fl">Chase if nothing comes in</label><select class="fi" id="rn-chase">' + [[3, '3 days'], [7, '7 days'], [15, '15 days'], [30, '30 days'], [0, 'don’t chase']].map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === (r.chaseDays == null ? 7 : r.chaseDays) ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></div></div>'
        + '<div class="fg"><label class="fl">Fee paid (₹, optional — used in the 12-month plan)</label><input class="fi" id="rn-fee" inputmode="decimal" placeholder="e.g. 12500" value="' + E(r.fee || '') + '"></div>'
        + '<button class="btn btn-primary tw-ro-ok" onclick="twRenSaveApplied()">📨 Save as applied</button>';
    var step2 = '<div class="fg"><label class="fl">New ' + E(s.label) + ' (photo or PDF) *</label><input class="fi" type="file" id="rn-file" multiple accept="image/*,.pdf" onchange="twRenRead()"></div>'
      + '<div id="rn-read" class="tw-rn-read">📷 Choose the new document — the dates and number are read from it for you.</div>'
      + '<div class="fr2"><div class="fg"><label class="fl">Issued on</label><input class="fi" type="date" id="rn-iss" value="' + (r.newIssue || td()) + '"></div>'
      + '<div class="fg"><label class="fl">New expiry date *</label><input class="fi" type="date" id="rn-exp" value="' + (r.newExpiry || sug) + '"></div></div>'
      + '<div class="fg"><label class="fl">New number (optional)</label><input class="fi" id="rn-no" data-nocaps value="' + E(r.newNo || '') + '"></div>'
      + '<div style="font-size:11.5px;color:var(--t3);margin:-2px 0 8px">The current document is kept as a previous version. The alert goes away once the new expiry is saved.</div>'
      + '<button class="btn btn-primary tw-ro-ok tw-noup" onclick="twRenSaveReceived()">✅ Save new ' + E(s.label) + '</button>';
    var m = document.createElement('div'); m.id = 'tw-rnw'; m.className = 'overlay on'; m.style.zIndex = 10068;
    m.innerHTML = '<div class="modal" style="max-width:580px"><div class="modal-title">🔄 Renewal — ' + E(s.label) + '</div>'
      + '<div class="modal-sub">' + E(s.who || vn(s.vessel)) + ' · expires ' + fd(exp) + (days != null ? (days < 0 ? ' · <b style="color:#dc2626">expired ' + (-days) + ' days ago</b>' : ' · <b style="color:' + (days <= 30 ? '#b45309' : '#16a34a') + '">' + days + ' days left</b>') : '') + '</div>'
      + '<div class="modal-body" style="padding:0">'
      + box(1, 'Applied for renewal', applied, !applied, step1)
      + checklistBox(s, r)
      + box(2, 'New one received', false, applied, applied ? step2 : '<div style="font-size:12.5px;color:var(--t3)">After applying, come back here when the new one arrives.</div>')
      + '</div><div class="modal-footer">' + (st && isBoss() ? '<button class="btn btn-ghost" onclick="twRenReset()">↺ Start again</button>' : '') + '<button class="btn btn-outline" onclick="document.getElementById(\'tw-rnw\').remove()">Close</button></div></div>';
    document.body.appendChild(m);
  }
  function upload(files, cb) {
    var folder = 'renewals/' + (CUR.vessel || CUR.col);
    if (typeof twUploadMany === 'function') return twUploadMany(files.map(function (f) { return { file: f, key: 'doc', label: f.name }; }), folder, function (up) { cb((up || []).map(function (u) { return { name: u.name, url: u.url || u.data, type: u.type }; })); });
    var out = [], k = 0; (function next() { if (k >= files.length) return cb(out); uploadAttachment(files[k++], folder, function (u) { if (u) out.push({ name: u.name, url: u.url || u.data, type: u.type }); next(); }); })();
  }
  function after(msg) { sync([CUR.col]); try { renderAlertsCentre(); } catch (e) {} try { twRenewRefresh(); } catch (e) {} if (msg) toast(msg, 'var(--ok)'); }
  function meU() { return window.CU ? String(CU.username || '').toUpperCase() : ''; }
  function peopleAll() {
    var seen = {}, out = [];
    if (window.CU && CU.role === 'master') { seen[meU()] = 1; out.push([meU(), CU.name || meU()]); }
    var mu = String(DB.masterUsername || 'FARAZ').toUpperCase(); if (!seen[mu]) { seen[mu] = 1; out.push([mu, DB.masterName || mu]); }
    ['accounts', 'dynamicAdmins', 'users'].forEach(function (c) { (DB[c] || []).forEach(function (a) { if (!a || !a.username || a.disabled) return; var k = String(a.username).toUpperCase(); if (seen[k]) return; seen[k] = 1; out.push([k, a.name || a.username]); }); });
    return out;
  }
  function personName(u) { var p = peopleAll().filter(function (x) { return x[0] === String(u || '').toUpperCase(); })[0]; return p ? p[1] : u; }
  function peopleOpts(sel) { return peopleAll().map(function (p) { return '<option value="' + E(p[0]) + '"' + (p[0] === sel ? ' selected' : '') + '>' + E(p[1]) + '</option>'; }).join(''); }
  window.twRenPersonName = personName;

  /* papers needed: your own list → a matching Document Cycle template → a standard list */
  var STOP = { CERTIFICATE: 1, CERT: 1, LICENCE: 1, LICENSE: 1, RENEWAL: 1, OF: 1, THE: 1, AND: 1, FOR: 1, COVER: 1, EXPIRES: 1, ENDS: 1 };
  function keyOf(label) { return normT(label).replace(/\s+/g, '_').slice(0, 60); }
  function checklistFor(s) {
    var own = ((DB.masterConfig || {}).renewalChecklists || {})[keyOf(s.label)];
    if (Array.isArray(own) && own.length) return { src: 'your list', items: own };
    var words = normT(s.label).split(' ').filter(function (w) { return w.length > 1 && !STOP[w]; }), acro = normT(s.label).split(' ').filter(function (w) { return w.length > 1; }).map(function (w) { return w[0]; }).join('');
    var tpls = [];
    try { Object.keys(CYCLE_TEMPLATES_BUILTIN).forEach(function (k) { tpls.push(Object.assign({ key: k }, CYCLE_TEMPLATES_BUILTIN[k])); }); } catch (e) {}
    (DB.customCycleTemplates || []).forEach(function (t) { if (t && t.steps) tpls.unshift(t); });
    var hit = tpls.filter(function (t) { var n = ' ' + normT(t.name) + ' '; return (words.length && words.every(function (w) { return n.indexOf(' ' + w + ' ') >= 0 || n.indexOf(w) >= 0; })) || (acro.length >= 3 && n.indexOf(' ' + acro + ' ') >= 0); })[0];
    if (!hit && /INSURANCE|H&M|P&I/.test(normT(s.label))) hit = tpls.filter(function (t) { return t.key === 'insurance'; })[0];
    if (!hit && /SURVEY/.test(normT(s.label))) hit = tpls.filter(function (t) { return t.key === 'survey'; })[0];
    if (!hit && /REGISTR/.test(normT(s.label))) hit = tpls.filter(function (t) { return t.key === 'registry'; })[0];
    if (hit) { var it = []; (hit.steps || []).forEach(function (st) { (st.docs || []).forEach(function (d) { if (d && it.indexOf(d) < 0) it.push(d); }); }); if (it.length) return { src: 'Document Cycle “' + hit.name + '”', items: it }; }
    var std = s.col === 'vehicles' ? ['Current ' + s.label + ' copy', 'RC copy', 'Insurance copy', 'Fee receipt']
      : s.col === 'crew' ? ['Current ' + s.label + ' copy', 'Passport-size photo', 'Application form', 'Fee receipt']
      : ['Application letter on company letterhead', 'Current ' + s.label + ' copy', 'Registry certificate', 'Survey certificate (valid)', 'P&I / H&M insurance', 'Crew list', 'Fee challan / receipt'];
    return { src: 'standard list', items: std };
  }
  function checklistBox(s, r) {
    var c = checklistFor(s), ch = r.check || {}, n = c.items.filter(function (x) { return ch[x]; }).length;
    return '<div class="tw-rn-step tw-rn-ck"><div class="h"><span class="n">📋</span><b>Papers needed</b><span class="tw-rn-ckn">' + n + ' / ' + c.items.length + ' ready</span></div>'
      + '<div class="tw-rn-src">From ' + E(c.src) + (isBoss() ? ' · <a href="#" onclick="twRenEditList();return false">✏️ Edit this list</a>' : '') + '</div>'
      + '<div class="tw-rn-cl">' + c.items.map(function (x, i) { return '<label><input type="checkbox" data-i="' + i + '"' + (ch[x] ? ' checked' : '') + ' onchange="twRenTick(this)"> ' + E(x) + '</label>'; }).join('') + '</div></div>';
  }
  window.twRenTick = function (cb) {
    var s = CUR, o = objOf(s); if (!o) return; var c = checklistFor(s), item = c.items[+cb.getAttribute('data-i')];
    var r = stOf(s, o) || {}; r = Object.assign({}, r); r.check = Object.assign({}, r.check || {}); if (cb.checked) r.check[item] = 1; else delete r.check[item];
    setSt(s, o, r); sync([s.col]);
    var n = c.items.filter(function (x) { return r.check[x]; }).length, el = document.querySelector('#tw-rnw .tw-rn-ckn'); if (el) el.textContent = n + ' / ' + c.items.length + ' ready';
  };
  window.twRenEditList = function () {
    var s = CUR, c = checklistFor(s), old = $i('tw-rn-el'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-rn-el'; m.className = 'overlay on'; m.style.zIndex = 10075;
    m.innerHTML = '<div class="modal" style="max-width:460px"><div class="modal-title">📋 Papers for “' + E(s.label) + '”</div><div class="modal-sub">One paper per line. Used for every ' + E(s.label) + ' renewal.</div>'
      + '<textarea class="fi" id="rn-el-t" rows="10" data-nocaps>' + E(c.items.join('\n')) + '</textarea>'
      + '<div class="modal-footer"><button class="btn btn-ghost" id="rn-el-reset">Use the default</button><button class="btn btn-ghost" onclick="document.getElementById(\'tw-rn-el\').remove()">Cancel</button><button class="btn btn-primary" id="rn-el-ok">Save list</button></div></div>';
    document.body.appendChild(m);
    var put = function (v) { DB.masterConfig = DB.masterConfig || {}; var L = DB.masterConfig.renewalChecklists = DB.masterConfig.renewalChecklists || {}; if (v) L[keyOf(s.label)] = v; else delete L[keyOf(s.label)]; sync(['masterConfig']); m.remove(); twRenOpen(s); };
    $i('rn-el-ok').onclick = function () { put($i('rn-el-t').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean)); };
    $i('rn-el-reset').onclick = function () { put(null); };
  };
  /* read the new document: expiry, issue date, number */
  window.twRenRead = function () {
    var inp = $i('rn-file'), f = inp && inp.files && inp.files[0], box = $i('rn-read'); if (!f || !box) return;
    if (typeof twOcrFile !== 'function') { box.textContent = 'Type the dates below.'; return; }
    box.className = 'tw-rn-read busy'; box.textContent = '📷 Reading the document…';
    twOcrFile(f, function (m) { if (m.status === 'recognizing text') box.textContent = '📷 Reading the document… ' + Math.round(m.progress * 100) + '%'; }).then(function (txt) {
      var X = typeof twScanExtract === 'function' ? twScanExtract(txt) : { F: {} }, F = X.F || {}, got = [];
      var v = function (x) { return x && typeof x === 'object' ? (x.v || x.value || x.date || '') : x; };
      var exp = (F.expiry || []).map(v).filter(Boolean).sort().pop(), iss = (F.issue || []).map(v).filter(Boolean)[0], no = (F.docno || []).map(v).filter(Boolean)[0];
      if (exp && exp > td()) { $i('rn-exp').value = exp; got.push('expiry ' + fd(exp)); hl('rn-exp'); }
      if (iss) { $i('rn-iss').value = iss; got.push('issued ' + fd(iss)); hl('rn-iss'); }
      if (no && $i('rn-no') && !$i('rn-no').value) { $i('rn-no').value = no; got.push('No. ' + no); hl('rn-no'); }
      box.className = 'tw-rn-read ' + (got.length ? 'ok' : 'warn');
      box.textContent = got.length ? '✅ Read from the document: ' + got.join(', ') + ' — please check before saving.' : '⚠ Could not find the dates in this document — please type them.';
    }).catch(function (e) { box.className = 'tw-rn-read warn'; box.textContent = '⚠ Could not read it (' + ((e && e.message) || 'error') + ') — please type the dates.'; });
    function hl(id) { var e = $i(id); if (e) { e.classList.add('tw-rn-hl'); setTimeout(function () { e.classList.remove('tw-rn-hl'); }, 4000); } }
  };

  window.twRenSaveApplied = function () {
    var s = CUR, o = objOf(s); if (!o) return;
    var g = function (k) { return (($i(k) || {}).value || '').trim(); }, inp = $i('rn-ack'), f = inp && inp.files && inp.files[0];
    var cd = +g('rn-chase'), ap = g('rn-ap') || td();
    var r = Object.assign({}, stOf(s, o) || {}, { status: 'applied', appliedOn: ap, appliedTo: g('rn-to'), ref: g('rn-ref'), by: me(), at: new Date().toISOString(),
      owner: g('rn-own') || meU(), chaseDays: cd, chaseOn: cd ? new Date(Date.parse(ap + 'T00:00:00') + cd * 864e5).toISOString().slice(0, 10) : '', fee: g('rn-fee').replace(/[^0-9.]/g, '') });
    if (r.owner && r.owner !== meU()) try { twNotify(r.owner, '📨 Renewal to follow up: ' + s.label, (s.who || '') + ' — applied ' + fd(ap) + (r.appliedTo ? ' to ' + r.appliedTo : '') + '. You are the follow-up person.', '/', 'ren-' + (o.id || '')); } catch (e) {}
    var fin = function () {
      setSt(s, o, r); log('Renewal applied: ' + s.label + ' — ' + (s.who || vn(s.vessel)) + (r.appliedTo ? ' (to ' + r.appliedTo + ')' : ''));
      note('📨 Renewal applied: ' + s.label + ' — ' + (s.who || vn(s.vessel)));
      after('Saved as applied ✓' + (r.ack ? ' — share the receiving copy' : '')); twRenOpen(s);
    };
    if (!f) return fin();
    ACKFILE = f; toast('Uploading the receiving copy…');
    upload([f], function (up) { if (up[0]) r.ack = up[0]; else uiAlert('The receiving copy did not upload — you can add it again.'); fin(); });
  };
  window.twRenAddAck = function (inp) {
    var s = CUR, o = objOf(s), f = inp.files && inp.files[0]; if (!o || !f) return;
    ACKFILE = f; toast('Uploading the receiving copy…');
    upload([f], function (up) { if (!up[0]) { uiAlert('Upload failed — please try again.'); return; } var r = stOf(s, o) || {}; r.ack = up[0]; setSt(s, o, r); log('Receiving copy added: ' + s.label + ' — ' + (s.who || '')); after('Receiving copy saved ✓'); twRenOpen(s); });
  };
  window.twRenEditApplied = function () { var s = CUR, o = objOf(s), r = stOf(s, o); if (!r) return; r.status = ''; twRenOpen(s); r.status = 'applied'; var b = document.querySelector('#tw-rnw .tw-ro-ok'); if (b) b.textContent = '📨 Save changes'; };
  window.twRenReset = function () {
    var s = CUR, o = objOf(s); if (!o) return;
    if (!confirmReset()) return;
    setSt(s, o, null); log('Renewal steps reset: ' + s.label + ' — ' + (s.who || '')); after('Steps cleared'); twRenOpen(s);
    function confirmReset() { return window.__twRenSure ? true : (window.__twRenSure = 1, toast('Press “Start again” once more to clear the steps', 'var(--warn)'), setTimeout(function () { window.__twRenSure = 0; }, 4000), false); }
  };
  window.twRenSaveReceived = function () {
    var s = CUR, o = objOf(s); if (!o) return;
    var g = function (k) { return (($i(k) || {}).value || '').trim(); }, inp = $i('rn-file'), files = inp && inp.files ? [].slice.call(inp.files) : [];
    if (!files.length) { uiAlert('Choose the new ' + s.label + ' (photo or PDF).'); return; }
    if (!g('rn-exp')) { uiAlert('Enter the new expiry date.'); return; }
    var r = Object.assign({}, stOf(s, o) || {}, { status: 'issued', newIssue: g('rn-iss'), newExpiry: g('rn-exp'), newNo: g('rn-no'), receivedOn: td(), receivedBy: me() });
    if (s.col === 'certs' && typeof twRenewUpload === 'function') { setSt(s, o, r); try { saveDB(); } catch (e) {} return twRenewUpload(o.id); }   /* keeps the old certificate as a previous version */
    toast('Uploading…');
    upload(files, function (up) {
      if (!up.length) { uiAlert('Upload failed — please try again.'); return; }
      var oldExp = getX(o, s.field);
      (o.renewDocs = o.renewDocs || []).unshift(Object.assign({}, r, { field: s.field, label: s.label, oldExpiry: oldExp || '', files: up, at: new Date().toISOString() }));
      setX(o, s.field, r.newExpiry); setSt(s, o, null);
      log('Renewed: ' + s.label + ' — ' + (s.who || '') + ' — valid to ' + fd(r.newExpiry), 'var(--ok)');
      note('✅ Renewed: ' + s.label + ' — ' + (s.who || '') + ', valid to ' + fd(r.newExpiry), 'success');
      var m = $i('tw-rnw'); if (m) m.remove();
      after('Renewed ✓ — valid to ' + fd(r.newExpiry));
      try { if (s.col === 'vehicles') renderVehicles(); if (s.col === 'crew') renderCrew(); if (s.col === 'vessels') renderVessels(); } catch (e) {}
    });
  };
  window.twRenShare = function (how, s) {
    s = s || CUR; var o = objOf(s), r = stOf(s, o) || {}, a = r.ack; if (!a) return;
    var txt = '📨 ' + s.label + ' renewal applied — ' + (s.who || vn(s.vessel)) + '\nApplied on ' + fd(r.appliedOn) + (r.appliedTo ? ' to ' + r.appliedTo : '') + (r.ref ? '\nReceipt / ref: ' + r.ref : '') + '\nCurrent one expires ' + fd(getX(o, s.field)) + '\nReceiving copy: ' + a.url;
    if (how === 'wa') return window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank');
    if (how === 'mail') return (location.href = 'mailto:?subject=' + encodeURIComponent(s.label + ' renewal applied — ' + (s.who || '')) + '&body=' + encodeURIComponent(txt));
    if (how === 'copy') { try { navigator.clipboard.writeText(txt); toast('Copied ✓'); } catch (e) { uiAlert(txt); } return; }
    var go = function (file) {
      var d = { title: s.label + ' — receiving copy', text: txt };
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) d.files = [file];
      if (navigator.share) navigator.share(d).catch(function () {}); else window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank');
    };
    if (ACKFILE) return go(ACKFILE);
    fetch(a.url).then(function (x) { return x.blob(); }).then(function (b) { go(new File([b], a.name || 'receiving-copy', { type: b.type || a.type || 'application/octet-stream' })); }).catch(function () { go(null); });
  };
  /* the Vault and Certificates “🔄 Renewal…” buttons open the same window */
  window.twRenew = function (certId) {
    var h = findIn('certs', function (c) { return c.id === certId; }); if (!h) return;
    twRenOpen({ col: 'certs', id: h.o.id, i: h.i, field: 'expiry', label: h.o.name || 'Certificate', who: vn(h.o.vessel), vessel: h.o.vessel });
  };
  try { twRenew = window.twRenew; } catch (e) {}
  window.twRenOpen = twRenOpen;

  /* ───────────── 🛳️ Mobilisation register ───────────── */
  if (typeof TW_REGISTERS !== 'undefined' && typeof TW_APP_PAGES !== 'undefined') {
    var pg = 'mobilisation';
    TW_REGISTERS[pg] = {
      col: 'mobilisations', icon: '🛳️', title: 'Mobilisation', nav: 'Mobilisation',
      sub: 'Record when you APPLY for mobilisation. When it is RECEIVED, upload the permission and the NDC — the NDC is added to the NDC register by itself.',
      statuses: TW_APP_STATUSES,
      fields: [['vessel', 'Vessel', 'vessel', 1], ['status', 'Status', 'status', 1], ['appliedDate', 'Applied on', 'date', 1], ['appliedTo', 'Applied to (port / MMD / client)', 'text', 1], ['refNo', 'Application / receipt No.', 'text'],
        ['fromPort', 'From', 'port', 1], ['toPort', 'To', 'port', 1], ['mobDate', 'Planned mobilisation', 'date'], ['client', 'Client / job', 'text'],
        ['mobNo', 'Mobilisation permission No.', 'text'], ['receivedDate', 'Received on', 'date'], ['ndcNo', 'NDC No.', 'text'], ['remarks', 'Remarks', 'textarea']],
      docs: [['application', 'Receiving copy (application acknowledgement)', 0], ['mobCopy', 'Mobilisation permission copy', 1], ['ndcCopy', 'NDC copy', 1], ['others', 'Other documents (any number)', 0, 1]],
      notify: function (r) {
        if (!twStatusIs(r, 'Received')) return '🛳️ MOBILISATION ' + twAppStatus(r).toUpperCase() + ' — ' + vn(r.vessel) + ': ' + (r.fromPort || '?') + ' → ' + (r.toPort || '?') + (r.appliedTo ? ' · applied to ' + r.appliedTo : '');
        return '✅ MOBILISATION RECEIVED ' + (r.mobNo || '') + ' — ' + vn(r.vessel) + ': ' + (r.fromPort || '?') + ' → ' + (r.toPort || '?') + (r.ndcNo ? ' · NDC ' + r.ndcNo : '');
      },
      summary: function (r) { return 'Mobilisation ' + (r.mobNo || '(' + twAppStatus(r).toLowerCase() + ')') + ' · ' + (r.fromPort || '?') + ' → ' + (r.toPort || '?'); }
    };
    if (TW_APP_PAGES.indexOf(pg) < 0) TW_APP_PAGES.push(pg);
    TW_APP_ONRECEIPT[pg] = ['mobNo', 'receivedDate', 'ndcNo', 'mobCopy', 'ndcCopy'];
    if (typeof PAGE_TITLES !== 'undefined') PAGE_TITLES[pg] = 'Mobilisation';
    if (typeof PAGE_HOOKS !== 'undefined') PAGE_HOOKS[pg] = 'renderReg_mobilisation';
    if (typeof ALWAYS_VISIBLE_PAGES !== 'undefined' && ALWAYS_VISIBLE_PAGES.indexOf(pg) < 0) ALWAYS_VISIBLE_PAGES.push(pg);
    if (typeof TW_PAGE_COLLECTIONS !== 'undefined') TW_PAGE_COLLECTIONS[pg] = ['mobilisations'];
    if (typeof TW_AL_KINDS !== 'undefined') TW_AL_KINDS['Mobilisation'] = '🛳️';
    window.renderReg_mobilisation = function () { renderRegisterPage(pg); };
    window.__twReg_mobilisation_set = function (k, v, keep) {
      var st = window['__twReg_' + pg] = window['__twReg_' + pg] || {}; st[k] = v; renderRegisterPage(pg);
      if (keep) { var i = document.querySelector('#p-' + pg + ' input[placeholder="Search…"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
    };
    var addNav = function () {
      var dash = $i('p-dashboard'), anchor = document.querySelector('.nav-item[data-page="ndc"]');
      if (dash && !$i('p-' + pg)) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-' + pg; dash.parentNode.appendChild(d); }
      if (anchor && !document.querySelector('.nav-item[data-page="' + pg + '"]')) {
        var nv = document.createElement('div'); nv.className = 'nav-item'; nv.setAttribute('data-page', pg);
        nv.innerHTML = '<span style="width:18px;text-align:center;font-size:14px">🛳️</span>Mobilisation';
        anchor.parentNode.insertBefore(nv, anchor);
      }
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(addNav, 0); }); else setTimeout(addNav, 0);
    /* once received: put the NDC into the NDC register too */
    if (typeof twRegSave === 'function') {
      var oSave = twRegSave;
      twRegSave = window.twRegSave = function (page) {
        var r = oSave.apply(this, arguments);
        if (page === pg) {
          var tries = 0, t = setInterval(function () {
            var done = false;
            LIST('mobilisations').forEach(function (m) {
              if (!twStatusIs(m, 'Received') || m.ndcLinked || !m.ndcNo) return;
              var copy = (m.docs || []).filter(function (x) { return x && x.key === 'ndcCopy'; });
              if (!copy.length) return;
              DB.ndcRecords = DB.ndcRecords || [];
              if (!DB.ndcRecords.some(function (n) { return n && n.ndcNo === m.ndcNo && n.vessel === m.vessel; })) {
                DB.ndcRecords.push({ id: (typeof uid === 'function' ? uid() : 'n' + Date.now()), vessel: m.vessel, status: 'Received', appliedDate: m.appliedDate || '', appliedTo: m.appliedTo || '', ndcNo: m.ndcNo, issueDate: m.receivedDate || td(), issuedBy: '', office: m.appliedTo || '',
                  fromPort: m.fromPort || '', toPort: m.toPort || '', sailDate: m.mobDate || '', purpose: 'Mobilisation' + (m.client ? ' — ' + m.client : '') + (m.mobNo ? ' (permission ' + m.mobNo + ')' : ''), remarks: 'Added from the Mobilisation register',
                  docs: copy.map(function (x) { return Object.assign({}, x); }), fromMob: m.id, _created: new Date().toISOString(), _createdBy: me(), _by: me(), _ts: new Date().toISOString() });
                log('NDC ' + m.ndcNo + ' added to the NDC register from mobilisation — ' + vn(m.vessel), 'var(--ok)');
              }
              m.ndcLinked = 1; done = true;
            });
            if (done) { sync(['mobilisations', 'ndcRecords']); toast('NDC added to the NDC register ✓', 'var(--ok)'); }
            if (done || ++tries > 40) clearInterval(t);
          }, 500);
        }
        return r;
      };
    }
  }

  /* ───────────── the alert list: settings, renewals, mobilisation ───────────── */
  if (typeof twAlertItems === 'function') {
    var oItems = twAlertItems;
    twAlertItems = window.twAlertItems = function () {
      var list = oItems.apply(this, arguments), cfg = twAlCfg(), base = cfg.baseAhead || 60, out = [];
      /* mobilisation applications */
      LIST('mobilisations').forEach(function (r) {
        if (!twStatusIs(r, 'Applied')) return;
        var waited = r.appliedDate ? Math.round((Date.parse(td() + 'T00:00:00') - Date.parse(r.appliedDate + 'T00:00:00')) / 864e5) : null;
        list.push({ key: 'app|' + r.id, kind: 'Mobilisation', icon: '🛳️', app: true, rec: r, page: 'mobilisation', who: vn(r.vessel), date: r.appliedDate, days: waited == null ? null : -waited,
          what: 'Mobilisation applied ' + (r.fromPort || '?') + ' → ' + (r.toPort || '?') + (r.appliedTo ? ' · ' + r.appliedTo : ''), note: waited != null ? 'waiting ' + waited + ' day' + (waited === 1 ? '' : 's') : '',
          sev: waited != null && waited >= (cfg.follow || 3) ? 'urgent' : 'pending', ack: typeof twAlAckOf === 'function' ? twAlAckOf('app|' + r.id) : null });
      });
      list.forEach(function (it) {
        /* settings: off, or not yet inside its days */
        var L = leadOf(it, base);
        if (!L.show && !it.done) return;
        if (!it.app && !it.done && it.days != null && it.days >= 0 && NODATE_KINDS.indexOf(it.kind) < 0 && it.days > L.days) return;
        /* renewal steps */
        var s = srcOf(it), r = s && stOf(s);
        if (s) { it.src = s; window.__twRenSrc = window.__twRenSrc || {}; window.__twRenSrc[it.key] = s; }
        if (r && r.status === 'applied') {
          var w = r.appliedOn ? Math.round((Date.parse(td() + 'T00:00:00') - Date.parse(r.appliedOn + 'T00:00:00')) / 864e5) : 0;
          it.ren = r; it.app = true; it.expDate = it.date; it.expDays = it.days; it.date = r.appliedOn; it.days = -w;
          it.sev = it.expDays < 0 ? 'overdue' : 'pending';
          it.what = it.what.replace(/ expires$/, '') + ' — renewal applied' + (r.appliedTo ? ' · ' + r.appliedTo : '');
          it.note = (it.expDays < 0 ? 'EXPIRED ' + fd(it.expDate) : 'expires ' + fd(it.expDate)) + (r.ref ? ' · receipt ' + r.ref : '') + (r.ack ? ' · 🧾 receiving copy saved' : ' · no receiving copy yet');
          if (r.owner) it.note += ' · 👤 ' + personName(r.owner);
          if (r.chaseOn && r.chaseOn <= td()) {
            it.sev = it.expDays < 0 ? 'overdue' : 'urgent'; it.note += ' · ⏰ CHASE — nothing since ' + fd(r.appliedOn); it.chase = true;
            if (r.chasedOn !== td() && r.owner) {   /* once a day, to the follow-up person */
              r.chasedOn = td(); try { saveDB(); TWSync.syncNow([s.col]); } catch (e) {}
              try { twNotify(r.owner, '⏰ Chase: ' + s.label, (s.who || '') + ' — applied ' + fd(r.appliedOn) + (r.appliedTo ? ' to ' + r.appliedTo : '') + ', nothing received yet.', '/', 'chase-' + (s.id || '')); } catch (e) {}
              try { pushNotification('⏰ Chase renewal: ' + s.label + ' — ' + (s.who || '') + ' (follow-up: ' + personName(r.owner) + ')', 'warn', 'all'); } catch (e) {}
            }
          }
        } else if (r && r.status === 'issued') {
          it.ren = r; it.sev = 'urgent'; it.note = '🆕 new one received ' + fd(r.receivedOn || '') + ' — upload it';
        }
        out.push(it);
      });
      var rank = { overdue: 0, urgent: 1, pending: 2, soon: 3, later: 4, done: 5 };
      return out.sort(function (a, b) { return ((rank[a.sev] || 3) - (rank[b.sev] || 3)) || ((a.days == null ? 999 : a.days) - (b.days == null ? 999 : b.days)); });
    };
    try { eval('twAlertItems = window.twAlertItems'); } catch (e) {}
  }
  if (typeof twAlRow === 'function') {
    var oRow = twAlRow;
    twAlRow = window.twAlRow = function (it) {
      var h = oRow.apply(this, arguments), k = E(it.key).replace(/'/g, '');
      if (it.ren && it.ren.status === 'applied' && it.expDate) h = h.replace(/<small>since [^<]*<\/small>/, '<small>applied ' + fd(it.date) + '</small>');
      if (it.src && !it.done) {
        var r = it.ren, b = '';
        if (!r) b = '<button class="btn btn-primary btn-sm" onclick="twRenFromAlert(\'' + k + '\')">📝 Applied</button>';
        else if (r.status === 'applied') b = (r.ack ? '<button class="btn btn-outline btn-sm" onclick="twRenShareAlert(\'' + k + '\')">📤 Share receipt</button>' : '') + '<button class="btn btn-primary btn-sm" onclick="twRenFromAlert(\'' + k + '\')">✅ Received</button>';
        else b = '<button class="btn btn-primary btn-sm" onclick="twRenFromAlert(\'' + k + '\')">⬆ Upload new</button>';
        h = h.replace('<div class="tal-act">', '<div class="tal-act">' + b);
      }
      if (!canDismiss()) h = h.replace(/<button class="btn btn-ghost btn-sm" onclick="twAl(Un)?[sS]nooze\([^"]*"\)?[^<]*<\/button>/g, '');
      return h;
    };
    try { eval('twAlRow = window.twAlRow'); } catch (e) {}
  }
  window.twRenFromAlert = function (k) { var s = (window.__twRenSrc || {})[k]; if (s) twRenOpen(s); };
  window.twRenShareAlert = function (k) {
    var s = (window.__twRenSrc || {})[k]; if (!s) return; CUR = s; ACKFILE = null;
    var old = $i('tw-rn-sh'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-rn-sh'; m.className = 'overlay on'; m.style.zIndex = 10070;
    m.innerHTML = '<div class="modal" style="max-width:380px"><div class="modal-title">📤 Share the receiving copy</div><div class="modal-sub">' + E(s.label) + ' — ' + E(s.who || '') + '</div>'
      + '<div style="display:grid;gap:8px">' + [['wa', '💬 WhatsApp'], ['mail', '✉️ E-mail'], ['sys', '📲 More (phone share)…'], ['copy', '🔗 Copy text and link']].map(function (x) { return '<button class="btn btn-outline" onclick="twRenShare(\'' + x[0] + '\');document.getElementById(\'tw-rn-sh\').remove()">' + x[1] + '</button>'; }).join('') + '</div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-rn-sh\').remove()">Close</button></div></div>';
    document.body.appendChild(m);
  };
  if (typeof twAlSnooze === 'function') {
    var oSn = twAlSnooze;
    twAlSnooze = window.twAlSnooze = function () { if (!canDismiss()) { uiAlert('Only people allowed by the Master can snooze or remove alerts.'); return; } return oSn.apply(this, arguments); };
    var oUn = twAlUnsnooze;
    twAlUnsnooze = window.twAlUnsnooze = function () { if (!canDismiss()) return; return oUn.apply(this, arguments); };
  }

  /* ───────────── ⚙ Alert settings ───────────── */
  var KIND_HELP = { 'Certificate': 'certificates & licences (HCL, Cargo Boat…)', 'Endorsement': 'annual endorsements', 'Insurance': 'H&M and P&I', 'Crew': 'COC, medical, passport', 'Vehicle': 'RC, insurance, PUC, fitness…', 'Survey': 'survey due dates', 'Maintenance': 'planned maintenance', 'NDC': 'NDC applications waiting', 'Port clearance': 'applications waiting', 'Voyage permission': 'applications waiting', 'Mobilisation': 'applications waiting', 'Missing document': 'statutory documents not uploaded', 'Deficiency': 'open deficiencies', 'Ration': 'ration orders' };
  function kindsAll() {
    var k = {}; Object.keys(typeof TW_AL_KINDS !== 'undefined' ? TW_AL_KINDS : {}).forEach(function (x) { k[x] = 1; });
    try { oItems().forEach(function (i) { if (i && i.kind) k[i.kind] = 1; }); } catch (e) {}
    k['Mobilisation'] = 1; return Object.keys(k);
  }
  function docNames() {
    var n = {}; LIST('certs').forEach(function (c) { var x = String(c.name || '').replace(/\s+[—-]\s+.*$/, '').trim(); if (x) n[x] = 1; });
    try { twCritList().forEach(function (c) { n[c.name] = 1; }); } catch (e) {}
    ['RC', 'PUC', 'Fitness', 'COC', 'Medical', 'Passport', 'H&M insurance', 'P&I cover'].forEach(function (x) { n[x] = 1; });
    return Object.keys(n).sort();
  }
  window.twAlSettings = function () {
    if (!isBoss()) { uiAlert('Only the Master or a Fleet Admin can change alert settings.'); return; }
    var c = twAlCfg(), r = rawCfg(), base = c.baseAhead || 60, old = $i('tw-al-cfg'); if (old) old.remove();
    var kinds = kindsAll(), rules = (r.rules || []).slice(), dis = r.dismiss || {};
    if (!rules.length) rules = [{ name: 'Harbour Craft Licence', days: 90, on: true, sample: 1 }];
    var users = LIST('users').filter(function (u) { return u.username && u.role !== 'master'; });
    var m = document.createElement('div'); m.id = 'tw-al-cfg'; m.className = 'overlay on'; m.style.zIndex = 10075;
    var kindRow = function (k) {
      var isApp = APP_KINDS.indexOf(k) >= 0, noD = NODATE_KINDS.indexOf(k) >= 0, off = (r.off || {})[k], lead = (r.lead || {})[k] || '';
      return '<div class="tal-kr" data-k="' + E(k) + '"><div><label class="tal-sw"><input type="checkbox" class="k-on"' + (off ? '' : ' checked') + '><span></span></label></div>'
        + '<div class="tal-kn"><b>' + ((typeof TW_AL_KINDS !== 'undefined' && TW_AL_KINDS[k]) || '🔔') + ' ' + E(k) + '</b><small>' + E(KIND_HELP[k] || '') + '</small></div>'
        + '<div class="tal-kd">' + (isApp || noD ? '<small class="muted">' + (isApp ? 'while waiting' : 'always') + '</small>' : '<input class="fi k-days" inputmode="numeric" placeholder="' + base + '" value="' + E(lead) + '"><small class="muted">days</small>') + '</div></div>';
    };
    var ruleRow = function (x) {
      return '<div class="tal-rule"><input class="fi r-name" list="tal-docnames" data-nocaps placeholder="Document name, e.g. Harbour Craft Licence" value="' + E(x.name || '') + '">'
        + '<input class="fi r-days" inputmode="numeric" placeholder="days" value="' + E(x.days || '') + '"><label class="tal-sw" title="Show this alert"><input type="checkbox" class="r-on"' + (x.on === false ? '' : ' checked') + '><span></span></label>'
        + '<button class="btn btn-ghost btn-sm" onclick="this.parentNode.remove()" title="Remove rule">✕</button></div>';
    };
    m.innerHTML = '<div class="modal" style="max-width:640px"><div class="modal-title">⚙ Alert settings</div><div class="modal-sub">For everyone in TugWatch. Overdue / expired items always show.</div>'
      + '<div class="modal-body" style="padding:0">'
      + '<div class="tal-sec2">Which alerts, and how many days before</div>'
      + '<div class="tal-kt"><div class="tal-kr tal-kh"><div>Show</div><div>Alert type</div><div class="tal-kd">Days before</div></div>' + kinds.map(kindRow).join('') + '</div>'
      + '<div style="font-size:11.5px;color:var(--t3);margin:4px 0 0">Blank = ' + base + ' days (the general setting below). Switch a type off to stop those alerts for everyone.</div>'
      + '<div class="tal-sec2">Special rules for particular documents</div>'
      + '<div style="font-size:12px;color:var(--t3);margin-bottom:6px">Example: Harbour Craft Licence 90 days, PUC 10 days. A rule wins over its type. Untick to stop that document’s alerts.</div>'
      + '<div id="tal-rules">' + rules.map(ruleRow).join('') + '</div><button class="btn btn-outline btn-sm" onclick="document.getElementById(\'tal-rules\').insertAdjacentHTML(\'beforeend\',window.__talRuleRow({}))">＋ Add a document rule</button>'
      + '<datalist id="tal-docnames">' + docNames().map(function (n) { return '<option value="' + E(n) + '">'; }).join('') + '</datalist>'
      + '<div class="tal-sec2">Who can snooze / remove alerts</div>'
      + '<div style="font-size:12px;color:var(--t3);margin-bottom:6px">The Master always can. This also covers the “added on another device” warning boxes.</div>'
      + '<label class="tal-ck"><input type="checkbox" id="tal-d-admin"' + (dis.admin === false ? '' : ' checked') + '> Fleet Administrators</label>'
      + '<label class="tal-ck"><input type="checkbox" id="tal-d-staff"' + (dis.staff ? ' checked' : '') + '> All staff</label>'
      + (users.length ? '<div style="font-size:12px;font-weight:700;margin:8px 0 4px">Or only these people:</div><div class="tal-users">' + users.map(function (u) { return '<label class="tal-ck"><input type="checkbox" class="tal-d-u" value="' + E(u.username) + '"' + ((dis.users || []).map(function (x) { return String(x).toUpperCase(); }).indexOf(String(u.username).toUpperCase()) >= 0 ? ' checked' : '') + '> ' + E(u.name || u.username) + ' <small class="muted">' + E(u.role || '') + '</small></label>'; }).join('') + '</div>' : '')
      + '<div class="tal-sec2">General</div>'
      + '<div class="fr2"><div class="fg"><label class="fl">Show expiries this far ahead (days)</label><input class="fi" id="tal-ahead" inputmode="numeric" value="' + base + '"></div>'
      + '<div class="fg"><label class="fl">Chase an application not received after (days)</label><input class="fi" id="tal-follow" inputmode="numeric" value="' + c.follow + '"></div></div>'
      + '<div class="fr2"><div class="fg"><label class="fl">🔔 Bell reminders this many days before</label><input class="fi" id="tal-steps" data-nocaps value="' + c.steps.join(', ') + '"></div>'
      + '<div class="fg"><label class="fl">Show an open deficiency after (days)</label><input class="fi" id="tal-def" inputmode="numeric" value="' + c.defDays + '"></div></div>'
      + '<label class="tal-ck"><input type="checkbox" id="tal-bell"' + (c.bell ? ' checked' : '') + '> Post step reminders in the 🔔 bell</label>'
      + '</div><div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-al-cfg\').remove()">Cancel</button><button class="btn btn-primary" id="tal-ok">Save</button></div></div>';
    window.__talRuleRow = ruleRow;
    document.body.appendChild(m);
    $i('tal-ok').onclick = function () {
      var off = {}, lead = {}, rs = [];
      m.querySelectorAll('.tal-kt .tal-kr[data-k]').forEach(function (tr) { var k = tr.getAttribute('data-k'); if (!tr.querySelector('.k-on').checked) off[k] = 1; var d = tr.querySelector('.k-days'); if (d && +d.value > 0) lead[k] = Math.min(400, +d.value); });
      m.querySelectorAll('#tal-rules .tal-rule').forEach(function (x) { var n = x.querySelector('.r-name').value.trim(); if (!n) return; rs.push({ name: n, days: Math.min(400, +x.querySelector('.r-days').value || 0) || '', on: x.querySelector('.r-on').checked }); });
      var steps = $i('tal-steps').value.split(/[^0-9]+/).filter(Boolean).map(Number).filter(function (n) { return n >= 0 && n <= 365; }).sort(function (a, b) { return b - a; });
      DB.masterConfig = DB.masterConfig || {};
      DB.masterConfig.alertCfg = Object.assign({}, r, {
        steps: steps.length ? steps : c.steps, follow: Math.max(1, +$i('tal-follow').value || 3), ahead: Math.min(365, Math.max(7, +$i('tal-ahead').value || 60)),
        defDays: Math.max(1, +$i('tal-def').value || 14), bell: $i('tal-bell').checked, off: off, lead: lead, rules: rs,
        dismiss: { admin: $i('tal-d-admin').checked, staff: $i('tal-d-staff').checked, users: [].map.call(m.querySelectorAll('.tal-d-u:checked'), function (x) { return x.value; }) },
        by: me(), at: new Date().toISOString()
      });
      sync(['masterConfig']); log('Alert settings changed', 'var(--t3)');
      m.remove(); try { renderAlertsCentre(); } catch (e) {} try { twAlBadge(); } catch (e) {} toast('Alert settings saved ✓', 'var(--ok)');
    };
  };
  try { twAlSettings = window.twAlSettings; } catch (e) {}

  /* ───────────── styles ───────────── */
  var st = document.createElement('style');
  st.textContent = '.tw-rn-step{border:1.5px solid var(--b2,#e5e7eb);border-radius:16px;padding:14px 16px;margin:0 0 12px;transition:box-shadow .2s}.tw-rn-step.on{border-color:var(--accent,#2563eb);box-shadow:0 6px 20px rgba(37,99,235,.12)}.tw-rn-step.done:not(.on){background:var(--s2,#f8fafc)}'
    + '.tw-rn-step .h{display:flex;gap:10px;align-items:center;margin-bottom:10px}.tw-rn-step .n{width:26px;height:26px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--b2,#e5e7eb);font-weight:800;font-size:13px;flex:0 0 auto}.tw-rn-step.on .n{background:var(--accent,#2563eb);color:#fff}.tw-rn-step.done .n{background:#16a34a;color:#fff}'
    + '.tw-rn-sum{font-size:13px;margin-bottom:8px;line-height:1.5}.tw-rn-ack{font-size:13px;margin-bottom:8px}.tw-rn-share{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px;font-size:12.5px;font-weight:700}.tw-rn-warn{font-size:12.5px;color:#b45309;display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px}'
    + '.tal-sec2{font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.7px;color:var(--t3);margin:18px 0 8px;padding-top:12px;border-top:1px solid var(--b1,#eef0f3)}.tal-sec2:first-child{border-top:0;margin-top:0;padding-top:0}'
    + '.tal-kr{display:grid;grid-template-columns:46px minmax(0,1fr) auto;gap:10px;align-items:center;padding:7px 4px;border-bottom:1px solid var(--b1,#eef0f3)}.tal-kh{font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:var(--t3);padding-top:0}'
    + '.tal-kn b{display:block;font-size:13px}.tal-kn small{font-size:11px;color:var(--t3)}.tal-kd{text-align:right;white-space:nowrap;font-size:11.5px;color:var(--t3)}.tal-kd .k-days{width:62px!important;min-height:36px!important;padding:6px 8px!important;display:inline-block;margin-right:6px;text-align:center}'
    + '.tal-kt small.muted,.tal-ck small.muted{color:var(--t3)}.tal-rule{display:grid;grid-template-columns:minmax(0,1fr) 74px 46px 34px;gap:8px;align-items:center;margin-bottom:8px}.tal-ck{display:flex;gap:8px;align-items:center;font-size:13px;margin:4px 0}.tal-users{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:2px 12px}'
    + '.tal-sw{position:relative;display:inline-block;width:40px;height:22px}.tal-sw input{opacity:0;width:0;height:0}.tal-sw span{position:absolute;inset:0;background:#cbd5e1;border-radius:22px;transition:.2s;cursor:pointer}.tal-sw span:before{content:"";position:absolute;width:16px;height:16px;left:3px;top:3px;background:#fff;border-radius:50%;transition:.2s;box-shadow:0 1px 3px rgba(0,0,0,.2)}.tal-sw input:checked+span{background:var(--accent,#2563eb)}.tal-sw input:checked+span:before{transform:translateX(18px)}'
    + '.tw-rn-ck .h{margin-bottom:4px}.tw-rn-ck .n{background:#ede9fe!important}.tw-rn-ckn{margin-left:auto;font-size:12px;font-weight:800;color:#7c3aed;background:#f5f3ff;border-radius:999px;padding:2px 10px}.tw-rn-src{font-size:11.5px;color:var(--t3);margin-bottom:8px}.tw-rn-cl{display:grid;gap:4px}.tw-rn-cl label{display:flex;gap:8px;align-items:flex-start;font-size:13px;padding:5px 8px;border-radius:9px;cursor:pointer}.tw-rn-cl label:hover{background:var(--s2,#f8fafc)}.tw-rn-cl input{margin-top:2px}'
    + '.tw-rn-read{font-size:12.5px;color:var(--t3);background:var(--s2,#f8fafc);border-radius:10px;padding:8px 10px;margin:-4px 0 10px}.tw-rn-read.busy{color:#1d4ed8;background:#eff6ff}.tw-rn-read.ok{color:#166534;background:#f0fdf4}.tw-rn-read.warn{color:#9a3412;background:#fff7ed}.tw-rn-hl{box-shadow:0 0 0 4px rgba(34,197,94,.35)!important;border-color:#22c55e!important;transition:box-shadow .3s}'
    + '.tw-miss-x{border:0;background:transparent;color:inherit;cursor:pointer;font-weight:800;margin-left:4px;padding:0 2px;opacity:.6}.tw-miss-x:hover{opacity:1}';
  document.head.appendChild(st);
})();
