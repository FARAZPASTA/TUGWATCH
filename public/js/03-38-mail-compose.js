/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.32.0 — ✉️ Prepare email
   Write a message in TugWatch, attach documents from the Vault (only folders you may open) or from
   this device, and send it to a registered TugWatch address (yourself, the office…) — then forward it
   from your own mailbox. Sent by the same mailbox as the daily alerts email.
   ═══════════════════════════════════════════════════════════════════════ */
window.__twMail = window.__twMail || { files: [] };
function twMailMine() {
  if (!window.CU) return '';
  if (CU.role === 'master') return DB.masterEmail || CU.email || '';
  var u = [].concat(DB.users || [], DB.dynamicAdmins || [], DB.officeStaff || []).filter(function (x) { return x && (x.id === CU.id || String(x.username || '').toUpperCase() === String(CU.username || '').toUpperCase()); })[0];
  return (u && u.email) || CU.email || '';
}
function twMailRegistered() {
  var out = [], seen = {}, add = function (e, who) { e = String(e || '').trim(); var k = e.toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) || seen[k]) return; seen[k] = 1; out.push({ email: k, who: who }); };
  add(twMailMine(), 'Me');
  add(DB.masterEmail, DB.masterName || 'Master');
  var dg = (DB.masterConfig && DB.masterConfig.digest) || {}; (dg.emails || []).forEach(function (e) { add(e, 'Daily-email list'); });
  [].concat(DB.users || [], DB.dynamicAdmins || [], DB.officeStaff || []).filter(Boolean).forEach(function (u) { add(u.email, u.name || u.username || ''); });
  return out;
}
function twMailSize(n) { return n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
function twMailOpen(pre) {
  var M = window.__twMail = { files: (pre && pre.files) || [], subject: (pre && pre.subject) || '', body: (pre && pre.body) || '' };
  var old = document.getElementById('tw-mail'); if (old) old.remove();
  var reg = twMailRegistered(), mine = twMailMine().toLowerCase();
  var m = document.createElement('div'); m.id = 'tw-mail'; m.className = 'overlay on'; m.style.zIndex = 10085;
  m.innerHTML = '<div class="modal" style="max-width:640px"><div class="modal-title">✉️ Prepare email</div>'
    + '<div class="modal-sub">It is sent to a registered TugWatch address — send it to yourself and forward it from your mailbox to anyone.</div>'
    + '<div class="fg"><label class="fl">To</label><div id="tw-mail-to" style="display:flex;flex-wrap:wrap;gap:6px">'
    + (reg.length ? reg.map(function (r) { return '<label style="display:inline-flex;gap:6px;align-items:center;border:1px solid var(--b2);border-radius:999px;padding:5px 10px;font-size:12px;cursor:pointer"><input type="checkbox" value="' + twEsc(r.email) + '"' + (r.email === mine ? ' checked' : '') + '> <b>' + twEsc(r.email) + '</b><span style="color:var(--t3)">' + twEsc(r.who) + '</span></label>'; }).join('')
      : '<div style="font-size:12px;color:var(--err)">No registered email yet. Add your email in your profile (Team / Users) or in the Daily alerts email list.</div>')
    + '</div></div>'
    + '<div class="fg"><label class="fl">Subject</label><input class="fi" id="tw-mail-s" data-nocaps value="' + twEsc(M.subject) + '" placeholder="e.g. BURAQ 12 — registry and survey certificates"></div>'
    + '<div class="fg"><label class="fl">Message</label><textarea class="fi" id="tw-mail-b" data-nocaps rows="6" placeholder="Dear Sir,&#10;&#10;Please find attached…">' + twEsc(M.body) + '</textarea></div>'
    + '<div class="fg"><label class="fl">Attachments</label><div id="tw-mail-files"></div>'
    + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button class="btn btn-outline btn-sm" onclick="twMailPick()">🗂 From the Vault</button>'
    + '<label class="btn btn-outline btn-sm" style="cursor:pointer">💻 From this device<input type="file" multiple style="display:none" onchange="twMailDevice(this)"></label></div>'
    + '<div style="font-size:11px;color:var(--t3);margin-top:4px">Up to about 22 MB attached in total; anything bigger is sent as a download link in the email.</div></div>'
    + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-mail\').remove()">Cancel</button><button class="btn btn-primary" id="tw-mail-go" onclick="twMailSend()">📨 Send</button></div></div>';
  document.body.appendChild(m);
  twMailFilesRender();
}
function twMailFilesRender() {
  var host = document.getElementById('tw-mail-files'); if (!host) return;
  var F = window.__twMail.files, tot = 0;
  F.forEach(function (f) { tot += f.size || 0; });
  host.innerHTML = F.length ? F.map(function (f, i) {
    return '<div style="display:flex;gap:8px;align-items:center;border:1px solid var(--b1);border-radius:9px;padding:6px 9px;margin-bottom:4px;font-size:12.5px"><span>📎</span><b style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + twEsc(f.name) + '</b><span style="color:var(--t3)">' + twEsc(f.where || '') + (f.size ? ' · ' + twMailSize(f.size) : '') + '</span><button class="btn btn-ghost btn-sm" onclick="__twMail.files.splice(' + i + ',1);twMailFilesRender()">✕</button></div>';
  }).join('') + (tot ? '<div style="font-size:11px;color:var(--t3)">Known size ' + twMailSize(tot) + '</div>' : '') : '<div style="font-size:12px;color:var(--t3)">No attachments yet.</div>';
}
function twMailDevice(inp) {
  var fl = [].slice.call(inp.files || []), inline = 0;
  window.__twMail.files.forEach(function (f) { if (f.data) inline += f.size || 0; });
  fl.forEach(function (f) {
    if (inline + f.size > 8 * 1048576) { toast(f.name + ': files from this device can be up to 8 MB together — upload big files to the Vault first', 'var(--warn)'); return; }
    inline += f.size;
    var r = new FileReader(); r.onload = function () { window.__twMail.files.push({ name: f.name, data: r.result, size: f.size, where: 'this device' }); twMailFilesRender(); }; r.readAsDataURL(f);
  });
  inp.value = '';
}
/* Vault picker: only folders this person may open */
function twMailPick(vid, cat) {
  var vs = (typeof tvxVessels === 'function' ? tvxVessels() : DB.vessels || []).filter(Boolean);
  vid = vid || (window.__tvx && window.__tvx.v) || (vs[0] || {}).id;
  var old = document.getElementById('tw-mail-pk'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-mail-pk'; m.className = 'overlay on'; m.style.zIndex = 10090;
  var folders = (typeof tvxFolders === 'function' ? tvxFolders(vid) : []).filter(function (f) { return typeof twFLCanOpen !== 'function' || twFLCanOpen(vid, f.cat); });
  cat = cat || (folders.filter(function (f) { return twVaultSources(vid, f.cat).some(function (s) { return s && s.data; }); })[0] || {}).cat;
  var src = cat ? twVaultSources(vid, cat).filter(function (s) { return s && s.data; }) : [];
  var path = function (f) { try { return f.own && typeof twVFPath === 'function' ? twVFPath(f.id).map(function (x) { return x.name; }).join(' › ') : f.name; } catch (e) { return f.name; } };
  m.innerHTML = '<div class="modal" style="max-width:720px"><div class="modal-title">🗂 Attach from the Vault</div>'
    + '<div style="display:flex;gap:8px;margin-bottom:8px"><select class="fi" style="width:auto" onchange="twMailPick(this.value)">' + vs.map(function (v) { return '<option value="' + twEsc(v.id) + '"' + (v.id === vid ? ' selected' : '') + '>' + twEsc(v.name) + '</option>'; }).join('') + '</select>'
    + '<select class="fi" onchange="twMailPick(\'' + vid + '\',this.value)">' + folders.map(function (f) { var n = twVaultSources(vid, f.cat).filter(function (s) { return s && s.data; }).length; return n ? '<option value="' + twEsc(f.cat) + '"' + (f.cat === cat ? ' selected' : '') + '>' + twEsc(path(f)) + ' (' + n + ')</option>' : ''; }).join('') + '</select></div>'
    + '<div style="max-height:46vh;overflow:auto;border:1px solid var(--b1);border-radius:10px;padding:6px">' + (src.length ? src.map(function (s, i) {
      return '<label style="display:flex;gap:8px;align-items:center;padding:6px 8px;border-bottom:1px solid var(--b1);font-size:12.5px;cursor:pointer"><input type="checkbox" data-i="' + i + '"><span style="flex:1">' + twEsc(s.name || 'document') + '</span><span style="color:var(--t3);font-size:11px">' + (s.expiry ? 'exp ' + fmtDate(s.expiry) : '') + '</span></label>';
    }).join('') : '<div class="empty">No files you can open in this folder.</div>') + '</div>'
    + '<div style="font-size:11px;color:var(--t3);margin-top:4px">🔒 Restricted folders you have no access to are not listed.</div>'
    + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-mail-pk\').remove()">Close</button><button class="btn btn-outline" id="tw-mail-all">Tick all</button><button class="btn btn-primary" id="tw-mail-add">Attach selected</button></div></div>';
  document.body.appendChild(m);
  document.getElementById('tw-mail-all').onclick = function () { m.querySelectorAll('input[data-i]').forEach(function (c) { c.checked = true; }); };
  document.getElementById('tw-mail-add').onclick = function () {
    var vn = vname(vid), n = 0;
    m.querySelectorAll('input[data-i]:checked').forEach(function (c) {
      var s = src[+c.getAttribute('data-i')], d = String(s.data || ''), item = { name: s.name || 'document', where: vn };
      if (/^data:/.test(d)) { item.data = d; item.size = Math.round(d.length * 0.75); } else item.url = d.split('#')[0];
      if (!window.__twMail.files.some(function (x) { return (x.url && x.url === item.url) || (x.data && x.data === item.data); })) { window.__twMail.files.push(item); n++; }
    });
    m.remove(); twMailFilesRender(); if (n) toast(n + ' file(s) attached', 'var(--ok)');
  };
}
function twMailSend() {
  var to = [].map.call(document.querySelectorAll('#tw-mail-to input:checked'), function (c) { return c.value; });
  if (!to.length) return uiAlert('Tick at least one address.');
  var subject = document.getElementById('tw-mail-s').value.trim(), body = document.getElementById('tw-mail-b').value;
  if (!subject) return uiAlert('Write a subject.');
  var inline = 0; window.__twMail.files.forEach(function (f) { if (f.data) inline += f.data.length; });
  if (inline > 9.5 * 1048576) return uiAlert('The files from this device / older Vault files are too big to send together (' + twMailSize(inline * 0.75) + '). Remove some and send them in a second email.');
  var u = FB_AUTH && FB_AUTH.currentUser; if (!u) return uiAlert('Sign out and sign in again first (secure sign-in needed).');
  var b = document.getElementById('tw-mail-go'); b.disabled = true; b.textContent = 'Sending…';
  var payload = { to: to, subject: subject, body: body, byName: CU ? CU.name : '', replyTo: twMailMine(), files: window.__twMail.files.map(function (f) { return f.data ? { name: f.name, data: f.data } : { name: f.name, url: f.url }; }) };
  u.getIdToken().then(function (tok) {
    return fetch(TW_FN_BASE + '/mailCompose', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ data: payload }) });
  }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { r: r, j: j }; }); }).then(function (x) {
    b.disabled = false; b.textContent = '📨 Send';
    var res = x.j && x.j.result;
    if (res && res.sent) {
      document.getElementById('tw-mail').remove();
      toast('Email sent to ' + to.join(', ') + ' — ' + res.attached + ' attached' + (res.linked ? ', ' + res.linked + ' as links' : '') + ' ✓', 'var(--ok)');
      try { audit('Email prepared and sent to ' + to.join(', ') + ': ' + subject + ' (' + res.attached + ' attachment(s))', 'var(--accent)'); } catch (e) {}
      return;
    }
    var msg = (x.j && x.j.error && x.j.error.message) || ('HTTP ' + x.r.status);
    if (x.r.status === 404) msg = 'The cloud part needs updating: run UPDATE_DAILY_EMAIL.command from the 9.32.0 folder.';
    uiAlert('Email not sent:\n\n' + msg);
  }).catch(function (e) { b.disabled = false; b.textContent = '📨 Send'; uiAlert('Email not sent:\n\n' + (e && e.message || e)); });
}
Object.assign(window, { twMailOpen: twMailOpen, twMailPick: twMailPick, twMailDevice: twMailDevice, twMailSend: twMailSend, twMailFilesRender: twMailFilesRender });

/* buttons: Vault (top bar and inside a folder), Certificates, Alerts, topbar */
(function () {
  if (typeof tvxRender === 'function') {
    var o = tvxRender;
    tvxRender = window.tvxRender = function () {
      var r = o.apply(this, arguments);
      try {
        var host = document.getElementById('vault-content'), top = host && host.querySelector('.tvx-top');
        if (top && !top.querySelector('.tvx-mail-btn')) {
          var nb = top.querySelector('[onclick^="tvxNewFolder"]');
          var b = '<button class="tvx-btn tvx-mail-btn" onclick="twMailOpen()" title="Write an email with documents attached">✉️ Email</button>';
          if (nb) nb.insertAdjacentHTML('beforebegin', b); else top.insertAdjacentHTML('beforeend', b);
        }
        var X = window.__tvx, hd = host && host.querySelector('#tvx-main .tvx-hd'), cat = X && X.v && X.f && X.f[X.v];
        if (hd && cat && !X.q && !hd.querySelector('.tvx-mail-f') && (typeof twFLCanOpen !== 'function' || twFLCanOpen(X.v, cat)) && twVaultSources(X.v, cat).some(function (s) { return s && s.data; })) {
          hd.insertAdjacentHTML('beforeend', '<button class="tvx-btn tvx-mail-f" onclick="twMailFolder(\'' + X.v + '\',\'' + cat + '\')" title="Email this folder">✉️ Email folder</button>');
        }
      } catch (e) {}
      return r;
    };
  }
  var addCertBtn = function () {
    var p = document.getElementById('p-certificates'); if (!p || p.querySelector('.tw-mail-cert')) return;
    var ex = [].filter.call(p.querySelectorAll('button'), function (b) { return /Export/.test(b.textContent); })[0];
    if (ex) ex.insertAdjacentHTML('beforebegin', '<button class="btn btn-outline btn-sm tw-mail-cert" onclick="twMailOpen()" style="margin-right:6px">✉️ Email</button>');
  };
  if (typeof renderCerts === 'function') { var oc = renderCerts; renderCerts = window.renderCerts = function () { var r = oc.apply(this, arguments); try { addCertBtn(); } catch (e) {} return r; }; }
  if (typeof renderAlertsCentre === 'function') {
    var oa = renderAlertsCentre;
    renderAlertsCentre = window.renderAlertsCentre = function () {
      var r = oa.apply(this, arguments);
      try { var b = document.querySelector('#p-due .tw-rep-btn') || document.querySelector('#p-due [onclick="twAlExcel()"]'); if (b && !document.querySelector('#p-due .tw-mail-al')) b.insertAdjacentHTML('afterend', '<button class="btn btn-outline btn-sm tw-mail-al" onclick="twMailOpen({subject:\'TugWatch alerts — \'+fmtDate(today()),body:twAlText().replace(/\\*/g,\'\')})">✉️ Email</button>'); } catch (e) {}
      return r;
    };
    try { window.renderDuePage = renderAlertsCentre; } catch (e) {}
  }
})();
function twMailFolder(vid, cat) {
  var files = twVaultSources(vid, cat).filter(function (s) { return s && s.data; }).map(function (s) { var d = String(s.data); return /^data:/.test(d) ? { name: s.name || 'document', data: d, size: Math.round(d.length * 0.75), where: vname(vid) } : { name: s.name || 'document', url: d.split('#')[0], where: vname(vid) }; });
  var fname = typeof twFLName === 'function' ? twFLName(vid, cat) : cat;
  twMailOpen({ subject: vname(vid) + ' — ' + fname, body: 'Dear Sir,\n\nPlease find attached the ' + fname + ' of ' + vname(vid) + '.\n\nRegards,\n' + (CU ? CU.name : ''), files: files });
}
window.twMailFolder = twMailFolder;
