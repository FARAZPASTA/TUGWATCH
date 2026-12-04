/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.3 — Batch 1
   • Everything typed in CAPITALS
   • Certificates: 👁 preview, name list by category (add your own), "Other" needs a name,
     Registry never expires, Survey-type certificates valid 5 years with annual endorsements
   • Ration: "handed over to vessel — pending" marker
   Loaded after 03-03. Uses helpers from earlier files.
   ═══════════════════════════════════════════════════════════════════════ */

/* ───────────── 1. CAPITALS while typing ─────────────
   Converts as you type (the caret stays where it is). Not changed: passwords, e-mail, web links,
   numbers, dates, search boxes, login, letter/format editors and anything marked data-nocaps. */
(function () {
  var SKIP_TYPES = { password: 1, email: 1, url: 1, number: 1, date: 1, 'datetime-local': 1, time: 1, month: 1, week: 1, file: 1, color: 1, range: 1, checkbox: 1, radio: 1, hidden: 1, search: 1 };
  var SKIP_ID = /pass|pwd|email|mail|url|link|gdrive|drive|web|site|login|l-user|lu-user|search|content|body|template|letter|format|tw-ed|json|token|key|upi|ifsc-x/i;
  function wants(el) {
    if (!el || el.dataset && el.dataset.nocaps !== undefined) return false;
    if (el.isContentEditable) return false;
    var tag = el.tagName;
    if (tag === 'TEXTAREA') return !SKIP_ID.test((el.id || '') + ' ' + (el.name || '') + ' ' + (el.className || ''));
    if (tag !== 'INPUT') return false;
    var t = (el.getAttribute('type') || 'text').toLowerCase();
    if (SKIP_TYPES[t]) return false;
    if (SKIP_ID.test((el.id || '') + ' ' + (el.name || '') + ' ' + (el.placeholder || ''))) return false;
    if (el.closest && el.closest('#login-screen,#lscreen,.login-wrap,[data-nocaps]')) return false;
    return true;
  }
  document.addEventListener('input', function (e) {
    var el = e.target; if (e.isComposing || !wants(el)) return;
    var v = el.value, up = v.toUpperCase(); if (v === up) return;
    var s = el.selectionStart, en = el.selectionEnd;
    el.value = up;
    try { if (s != null) el.setSelectionRange(s, en); } catch (x) {}
  }, true);
  window.twCapsWanted = wants;
})();

/* ───────────── 2. Certificates ───────────── */
var TW_CERT_CATALOG_DEFAULT = [
  { cat: 'Statutory', name: 'CERTIFICATE OF REGISTRY', noExpiry: true },
  { cat: 'Statutory', name: 'CERTIFICATE OF SURVEY', years: 5, annual: true },
  { cat: 'Statutory', name: 'LOAD LINE CERTIFICATE', years: 5, annual: true },
  { cat: 'Statutory', name: 'TONNAGE CERTIFICATE', noExpiry: true },
  { cat: 'Statutory', name: 'SAFE MANNING CERTIFICATE' },
  { cat: 'Pollution', name: 'IOPP CERTIFICATE', years: 5, annual: true },
  { cat: 'Pollution', name: 'SEWAGE POLLUTION (ISPP) CERTIFICATE', years: 5 },
  { cat: 'Safety', name: 'FIRE FIGHTING APPLIANCES SERVICE', years: 1 },
  { cat: 'Safety', name: 'LIFE SAVING APPLIANCES SERVICE', years: 1 },
  { cat: 'Safety', name: 'LIFE RAFT SERVICE', years: 1 },
  { cat: 'Radio', name: 'WPC RADIO LICENCE' },
  { cat: 'Insurance', name: 'HULL & MACHINERY INSURANCE', years: 1 },
  { cat: 'Insurance', name: 'P&I COVER', years: 1 },
  { cat: 'Port / Licences', name: 'GMB PORT CRAFT LICENCE', years: 1 }
];
function twCertCatalog() {
  var c = DB.certCatalog;
  if (!Array.isArray(c) || !c.length) { c = DB.certCatalog = TW_CERT_CATALOG_DEFAULT.map(function (x) { return Object.assign({ id: uid() }, x); }); }
  return c.filter(Boolean);
}
/* rule for a certificate by its name: catalogue match first, then common words */
function twCertRule(name) {
  var n = String(name || '').toUpperCase().trim(); if (!n) return {};
  var hit = twCertCatalog().filter(function (x) { return x.name && String(x.name).toUpperCase().trim() === n; })[0];
  if (hit) return hit;
  if (/REGIST(RY|RATION)/.test(n) && !/RENEW|INSURANCE/.test(n)) return { noExpiry: true };
  if (/\bSURVEY\b/.test(n) && /CERTIFICATE|CERT\b/.test(n)) return { years: 5, annual: true };
  return {};
}
function twAddYears(iso, y) { if (!iso) return ''; var d = new Date(iso + 'T00:00:00'); if (isNaN(d)) return ''; d.setFullYear(d.getFullYear() + y); d.setDate(d.getDate() - 1); return d.toISOString().slice(0, 10); }
/* annual endorsement windows (3 months either side of each anniversary, as surveyors work) */
function twEndorseSchedule(c) {
  var r = twCertRule(c.name); if (!r.annual || !c.issue) return [];
  var out = [], years = r.years || 5, done = (c.endorsements || []).filter(Boolean);
  for (var y = 1; y < years; y++) {
    var due, a = new Date(c.issue + 'T00:00:00'); a.setFullYear(a.getFullYear() + y); due = a.toISOString().slice(0, 10);
    var e = done.filter(function (x) { return +x.year === y; })[0];
    out.push({ year: y, due: due, done: e || null });
  }
  return out;
}
/* the next one to do: after the latest recorded endorsement; if none recorded yet, skip anniversaries
   that passed more than 3 months ago (done before TugWatch was used — not flagged as overdue) */
function twNextEndorsement(c) {
  var sch = twEndorseSchedule(c); if (!sch.length) return null;
  var lastDone = 0; sch.forEach(function (s) { if (s.done) lastDone = Math.max(lastDone, s.year); });
  var cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 90); cutoff = cutoff.toISOString().slice(0, 10);
  return sch.filter(function (s) { return !s.done && s.year > lastDone && (lastDone || s.due >= cutoff); })[0] || null;
}
/* data rule: registry-type certificates never expire */
function twNormalizeCerts() {
  var changed = 0;
  (DB.certs || []).forEach(function (c) { if (c && c.expiry && twCertRule(c.name).noExpiry) { c.expiry = ''; c._noExpiry = true; changed++; } });
  return changed;
}

/* name picker inside "Add Certificate" */
function twCertPickerHtml(sel) {
  var groups = {}; twCertCatalog().forEach(function (x) { (groups[x.cat || 'Other'] = groups[x.cat || 'Other'] || []).push(x); });
  return '<option value="">— choose certificate —</option>' + Object.keys(groups).map(function (g) {
    return '<optgroup label="' + twEsc(g) + '">' + groups[g].map(function (x) {
      var hint = x.noExpiry ? ' · no expiry' : x.years ? ' · ' + x.years + ' yr' + (x.annual ? ', annual endorsement' : '') : '';
      return '<option value="' + twEsc(x.name) + '"' + (sel === x.name ? ' selected' : '') + '>' + twEsc(x.name + hint) + '</option>';
    }).join('') + '</optgroup>';
  }).join('') + '<option value="__other">OTHER (type the name)</option>';
}
function twCertPickerInit() {
  var nameEl = document.getElementById('c-name'); if (!nameEl) return;
  var fg = nameEl.closest('.fg');
  if (!document.getElementById('c-pick')) {
    var w = document.createElement('div'); w.className = 'fg';
    w.innerHTML = '<label class="fl">Certificate <span class="req">*</span> <a href="#" onclick="event.preventDefault();twCertCatalogEditor()" style="float:right;font-size:11px">⚙ Edit list</a></label><select class="fi" id="c-pick" onchange="twCertPickChange()"></select><div id="c-rule-note" style="font-size:11px;color:var(--accent);margin-top:4px"></div>';
    fg.parentNode.insertBefore(w, fg);
    fg.id = 'c-name-fg'; fg.querySelector('.fl').textContent = 'Certificate name (for OTHER)';
    var iss = document.getElementById('c-issue'); if (iss) iss.addEventListener('change', twCertPickChange);
  }
  document.getElementById('c-pick').innerHTML = twCertPickerHtml('');
  twCertPickChange();
}
function twCertPickChange() {
  var pick = document.getElementById('c-pick'), nameEl = document.getElementById('c-name'), fg = document.getElementById('c-name-fg');
  var exp = document.getElementById('c-expiry'), note = document.getElementById('c-rule-note'); if (!pick) return;
  var v = pick.value;
  if (fg) fg.style.display = v === '__other' ? '' : 'none';
  if (v && v !== '__other') nameEl.value = v; else if (v !== '__other') nameEl.value = '';
  var r = v && v !== '__other' ? twCertRule(v) : twCertRule(nameEl.value);
  if (exp) { exp.disabled = !!r.noExpiry; if (r.noExpiry) exp.value = ''; }
  var iss = (document.getElementById('c-issue') || {}).value;
  if (exp && r.years && iss && (!exp.value || exp.dataset.auto === '1')) { exp.value = twAddYears(iss, r.years); exp.dataset.auto = '1'; }
  if (exp && !exp.dataset.twHook) { exp.dataset.twHook = 1; exp.addEventListener('input', function () { exp.dataset.auto = ''; }); }
  if (note) note.textContent = r.noExpiry ? 'This certificate never expires — no expiry date is kept.' : r.years ? ('Valid ' + r.years + ' year' + (r.years > 1 ? 's' : '') + (r.annual ? ', with an annual endorsement every year on the issue anniversary.' : '.') + (iss ? '' : ' Enter the issue date and the expiry fills in.')) : '';
}
function twCertCatalogEditor() {
  var old = document.getElementById('tw-cc'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-cc'; m.className = 'overlay on'; m.style.zIndex = 10060;
  var rows = twCertCatalog().map(function (x) {
    return '<tr data-id="' + x.id + '"><td><input class="fi" data-k="cat" value="' + twEsc(x.cat || '') + '"></td><td><input class="fi" data-k="name" value="' + twEsc(x.name || '') + '"></td>'
      + '<td><input class="fi" data-k="years" type="number" min="0" style="width:70px" value="' + (x.years || '') + '"></td>'
      + '<td style="text-align:center"><input type="checkbox" data-k="noExpiry"' + (x.noExpiry ? ' checked' : '') + '></td><td style="text-align:center"><input type="checkbox" data-k="annual"' + (x.annual ? ' checked' : '') + '></td>'
      + '<td><button class="btn btn-ghost btn-sm" onclick="this.closest(\'tr\').remove()">🗑</button></td></tr>';
  }).join('');
  m.innerHTML = '<div class="modal" style="max-width:820px;max-height:90vh;overflow:auto"><div class="modal-title">⚙ Certificate list</div><div class="modal-sub">Group certificates by category. "Years" fills the expiry from the issue date. "No expiry" (e.g. Registry) never expires. "Annual" adds yearly endorsements.</div>'
    + '<table style="width:100%;font-size:12px"><thead><tr style="text-align:left"><th>Category</th><th>Certificate name</th><th>Years</th><th>No expiry</th><th>Annual</th><th></th></tr></thead><tbody id="tw-cc-body">' + rows + '</tbody></table>'
    + '<button class="btn btn-outline btn-sm" style="margin-top:8px" onclick="twCertCatalogAddRow()">＋ Add certificate</button>'
    + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-cc\').remove()">Cancel</button><button class="btn btn-primary" onclick="twCertCatalogSave()">💾 Save list</button></div></div>';
  document.body.appendChild(m);
}
function twCertCatalogAddRow() {
  var tb = document.getElementById('tw-cc-body'); if (!tb) return;
  tb.insertAdjacentHTML('beforeend', '<tr data-id="' + uid() + '"><td><input class="fi" data-k="cat" value="OTHER"></td><td><input class="fi" data-k="name"></td><td><input class="fi" data-k="years" type="number" min="0" style="width:70px"></td><td style="text-align:center"><input type="checkbox" data-k="noExpiry"></td><td style="text-align:center"><input type="checkbox" data-k="annual"></td><td><button class="btn btn-ghost btn-sm" onclick="this.closest(\'tr\').remove()">🗑</button></td></tr>');
  var ins = tb.lastElementChild.querySelector('[data-k=name]'); if (ins) ins.focus();
}
function twCertCatalogSave() {
  var list = [], seen = {};
  document.querySelectorAll('#tw-cc-body tr').forEach(function (tr) {
    var g = function (k) { return tr.querySelector('[data-k=' + k + ']'); };
    var name = g('name').value.trim().toUpperCase(); if (!name || seen[name]) return; seen[name] = 1;
    list.push({ id: tr.dataset.id, cat: (g('cat').value.trim() || 'OTHER').toUpperCase(), name: name, years: parseInt(g('years').value, 10) || 0, noExpiry: g('noExpiry').checked, annual: g('annual').checked });
  });
  DB.certCatalog = list; saveDB(); audit('Certificate list updated (' + list.length + ' names)', 'var(--accent)');
  document.getElementById('tw-cc').remove(); twCertPickerInit();
  var changed = twNormalizeCerts(); if (changed) saveDB();
  if (typeof renderCerts === 'function') renderCerts();
  toast('Certificate list saved ✓', 'var(--ok)');
}
/* Add Certificate: "Other" must have a name; rules applied */
(function () {
  if (typeof addCert !== 'function') return;
  var orig = addCert;
  addCert = window.addCert = function () {
    var pick = document.getElementById('c-pick');
    if (pick) {
      if (!pick.value) { uiAlert('Choose the certificate from the list (or OTHER and type its name).'); return; }
      if (pick.value === '__other' && !String((document.getElementById('c-name') || {}).value || '').trim()) { uiAlert('You chose OTHER — the certificate name is required.'); var n = document.getElementById('c-name'); if (n) n.focus(); return; }
    }
    var r = twCertRule((document.getElementById('c-name') || {}).value);
    if (r.noExpiry) { var e = document.getElementById('c-expiry'); if (e) e.value = ''; }
    var res = orig.apply(this, arguments);
    setTimeout(twCertPickerInit, 50);
    return res;
  };
})();
/* opening the Add Certificate window refreshes the list */
(function () {
  if (typeof openModal !== 'function') return;
  var orig = openModal;
  openModal = window.openModal = function (id) { var r = orig.apply(this, arguments); if (id === 'm-cert') setTimeout(twCertPickerInit, 0); return r; };
})();

/* certificate table: 👁 preview, endorsement status, registry "no expiry" */
(function () {
  if (typeof renderCerts !== 'function') return;
  var orig = renderCerts;
  renderCerts = window.renderCerts = function () {
    if (twNormalizeCerts()) { saveDB(); audit('Registry-type certificates set to "no expiry"', 'var(--accent)'); }
    orig.apply(this, arguments);
    var tb = document.getElementById('cert-tbody'); if (!tb || !(DB.certs || []).length) return;
    [].forEach.call(tb.children, function (tr, i) {
      var c = DB.certs[i]; if (!c || tr.dataset.twx) return; tr.dataset.twx = 1;
      var tds = tr.children, act = tds[tds.length - 1];
      var src = c.fileData || twCertVaultFile(c);
      if (act && src) act.insertAdjacentHTML('afterbegin', '<button class="btn btn-ghost btn-sm" title="Preview certificate" onclick="twCertPreview(' + i + ')">👁</button>');
      var nx = twNextEndorsement(c), stat = tds[6];
      if (nx && stat) {
        var days = Math.round((new Date(nx.due + 'T00:00:00') - new Date()) / 86400000);
        var col = days < 0 ? 'var(--err)' : days <= 90 ? 'var(--warn)' : 'var(--t3)';
        stat.insertAdjacentHTML('beforeend', '<div style="font-size:10px;margin-top:3px;color:' + col + '">Annual endorsement ' + nx.year + ' due ' + fmtDate(nx.due) + (days < 0 ? ' (overdue)' : days <= 90 ? ' (window open)' : '') + ' <a href="#" onclick="event.preventDefault();twEndorse(' + i + ')">✍ Endorse</a></div>');
      } else if (twCertRule(c.name).annual && c.issue && stat) {
        stat.insertAdjacentHTML('beforeend', '<div style="font-size:10px;margin-top:3px;color:var(--ok)">All annual endorsements done ✓</div>');
      }
    });
  };
})();
function twCertVaultFile(c) {
  if (!c || !c.vessel) return '';
  var v = (DB.vessels || []).filter(function (x) { return x && x.id === c.vessel; })[0]; if (!v) return '';
  var docs = [].concat(v.docs || [], v.customDocs || [], v.vaultDocs || []).filter(Boolean);
  var d = docs.filter(function (x) { return x.name === c.file || x.fileName === c.file; })[0];
  return d ? (d.data || d.fileData || d.url || '') : '';
}
function twCertPreview(i) {
  var c = DB.certs[i]; if (!c) return;
  var src = c.fileData || twCertVaultFile(c);
  if (!src) { toast('No file attached to this certificate — open ✏️ Edit to upload one', 'var(--warn)'); return; }
  twViewFile(src, c.file || c.name);
}
function twEndorse(i) {
  var c = DB.certs[i]; if (!c) return; var nx = twNextEndorsement(c); if (!nx) return;
  var old = document.getElementById('tw-end'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-end'; m.className = 'overlay on'; m.style.zIndex = 10060;
  m.innerHTML = '<div class="modal" style="max-width:480px"><div class="modal-title">✍ Annual endorsement ' + nx.year + '</div><div class="modal-sub">' + twEsc(c.name) + ' — ' + twEsc(vname(c.vessel)) + ' · due ' + fmtDate(nx.due) + '</div>'
    + '<div class="fr2"><div class="fg"><label class="fl">Endorsed on</label><input class="fi" type="date" id="tw-end-date" value="' + today() + '"></div><div class="fg"><label class="fl">Surveyor / Authority</label><input class="fi" id="tw-end-by" value="' + twEsc(c.auth || '') + '"></div></div>'
    + '<div class="fg"><label class="fl">Endorsed certificate copy</label><input class="fi fi-file" type="file" id="tw-end-file" accept=".pdf,.jpg,.jpeg,.png"></div>'
    + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-end\').remove()">Cancel</button><button class="btn btn-primary" id="tw-end-save" onclick="twEndorseSave(\'' + c.id + '\',' + nx.year + ')">💾 Save endorsement</button></div></div>';
  document.body.appendChild(m);
}
function twEndorseSave(id, year) {
  var date = val('tw-end-date'); if (!date) { uiAlert('Enter the endorsement date'); return; }
  var f = (document.getElementById('tw-end-file') || {}).files; f = f && f[0];
  var btn = document.getElementById('tw-end-save'); if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }
  var finish = function (res) {
    var c = (DB.certs || []).filter(function (x) { return x && x.id === id; })[0]; if (!c) { uiAlert('This certificate no longer exists.'); return; }
    c.endorsements = (c.endorsements || []).filter(function (e) { return e && +e.year !== +year; });
    c.endorsements.push({ year: year, date: date, by: val('tw-end-by'), file: res ? res.name : '', fileData: res ? res.url : '', _by: CU ? CU.name : '', _ts: new Date().toISOString() });
    saveDB(); audit('Annual endorsement ' + year + ' recorded: ' + c.name + ' — ' + vname(c.vessel), 'var(--ok)');
    var m = document.getElementById('tw-end'); if (m) m.remove(); renderCerts(); toast('Endorsement saved ✓', 'var(--ok)');
  };
  if (f && typeof uploadAttachment === 'function') uploadAttachment(f, 'certs/endorsements', finish); else finish(null);
}
Object.assign(window, { twCertPickChange: twCertPickChange, twCertCatalogEditor: twCertCatalogEditor, twCertCatalogAddRow: twCertCatalogAddRow, twCertCatalogSave: twCertCatalogSave, twCertPreview: twCertPreview, twEndorse: twEndorse, twEndorseSave: twEndorseSave, twCertRule: twCertRule, twNextEndorsement: twNextEndorsement });
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', twCertPickerInit); else twCertPickerInit();

/* ───────────── 3. Ration: handed over to vessel — pending ───────────── */
function twRationPending() { return (typeof twRationOrders === 'function' ? twRationOrders() : []).filter(function (o) { return o && (o.status === 'Ordered' || o.status === 'Draft' || o.status === 'Sent to vessel'); }); }
function twRationHandover(id, to) {
  var o = (DB.rationOrders || []).filter(function (x) { return x && x.id === id; })[0]; if (!o) return;
  o.status = to;
  if (to === 'Sent to vessel') { o.sentDate = o.sentDate || today(); o.handedBy = CU ? CU.name : ''; }
  if (to === 'Received on board') { o.receivedDate = today(); o.sentDate = o.sentDate || today(); }
  o._ts = new Date().toISOString();
  saveDB(); audit('Ration ' + (o.ref || '') + ' — ' + vname(o.vessel) + ': ' + to, 'var(--ok)');
  renderRationPage(); twRationBadge(); toast('Marked: ' + to + ' ✓', 'var(--ok)');
}
function twRationBadge() {
  var n = twRationPending().filter(function (o) { return o.status !== 'Draft'; }).length;
  var nav = document.querySelector('.nav-item[data-page="ration"]'); if (!nav) return;
  var b = nav.querySelector('.tw-rat-badge');
  if (!b) { b = document.createElement('span'); b.className = 'nav-badge tw-rat-badge'; b.style.cssText = 'margin-left:auto;background:var(--warn);color:#fff;border-radius:9px;font-size:10px;padding:1px 6px'; nav.appendChild(b); }
  b.textContent = n; b.style.display = n ? '' : 'none'; b.title = n + ' ration order(s) not yet received on board';
}
(function () {
  if (typeof renderRationPage !== 'function') return;
  var orig = renderRationPage;
  renderRationPage = window.renderRationPage = function () {
    orig.apply(this, arguments); twRationBadge();
    if ((window.__twRationTab || 'orders') !== 'orders') return;
    var host = document.getElementById('p-ration'); if (!host) return;
    var pend = twRationPending().filter(function (o) { return o.status !== 'Draft'; });
    if (!pend.length) return;
    var hdr = host.querySelector('.page-hdr');
    var rows = pend.sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); }).map(function (o) {
      var waiting = Math.max(0, Math.round((new Date() - new Date((o.date || today()) + 'T00:00:00')) / 86400000));
      var stage = o.status === 'Ordered' ? '⏳ Handover to vessel pending' : '🚚 Sent — waiting for "received on board"';
      return '<div style="display:flex;align-items:center;gap:10px;padding:7px 10px;border-top:1px solid rgba(0,0,0,.06);font-size:12px;flex-wrap:wrap">'
        + '<b style="min-width:140px">' + twEsc(vname(o.vessel)) + '</b><span style="font-family:var(--fm)">' + twEsc(o.ref || '') + '</span><span>' + twEsc(o.vendor || '') + '</span>'
        + '<span style="color:var(--warn);font-weight:700">' + stage + '</span><span style="color:var(--t3)">' + waiting + ' day(s) since order</span><span style="flex:1"></span>'
        + (o.status === 'Ordered' ? '<button class="btn btn-outline btn-sm" onclick="twRationHandover(\'' + o.id + '\',\'Sent to vessel\')">🚚 Handed over to vessel</button>' : '')
        + '<button class="btn btn-primary btn-sm" onclick="twRationHandover(\'' + o.id + '\',\'Received on board\')">✅ Received on board</button></div>';
    }).join('');
    var box = '<div class="data-card" style="padding:0;margin-bottom:12px;border-left:4px solid var(--warn)"><div style="padding:9px 10px;font-weight:800;font-size:13px">⏳ Pending handover — ' + pend.length + ' order(s) not yet received on board</div>' + rows + '</div>';
    if (hdr) hdr.insertAdjacentHTML('afterend', box); else host.insertAdjacentHTML('afterbegin', box);
  };
})();
window.twRationHandover = twRationHandover;
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(twRationBadge, 1500); }); else setTimeout(twRationBadge, 1500);
