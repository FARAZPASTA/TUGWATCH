/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.12
   • Chat opens as a small window above the 💬 button (not the whole screen), with WhatsApp-style ticks:
       ✓ sent   ✓✓ delivered (their app has it)   ✓✓ blue = read
   • Document Vault: "⬆ Upload here" on every folder; certificates can be moved to any folder
   • Spec sheet: choose the photo and which sections to print; empty fields are always left out
   ═══════════════════════════════════════════════════════════════════════ */

/* ───────────── 1. Chat window ───────────── */
(function () {
  var st = document.createElement('style');
  st.textContent = '#tw-chat-panel{position:fixed;right:24px;bottom:96px;width:400px;height:min(600px,calc(100vh - 140px));background:var(--bg1,#fff);border:1px solid var(--b2);border-radius:16px;box-shadow:0 18px 50px rgba(0,0,0,.28);z-index:10040;display:none;flex-direction:column;overflow:hidden}'
    + '#tw-chat-panel.on{display:flex}'
    + '#tw-chat-panel .tw-cp-hdr{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#0e7490;color:#fff;font-weight:800;font-size:14px}'
    + '#tw-chat-panel .tw-cp-hdr button{background:transparent;border:none;color:#fff;font-size:16px;cursor:pointer;padding:2px 6px;border-radius:6px}#tw-chat-panel .tw-cp-hdr button:hover{background:rgba(255,255,255,.15)}'
    + '#tw-chat-panel #p-chat{display:flex!important;flex-direction:column;flex:1;min-height:0;padding:0!important;margin:0!important}'
    + '#tw-chat-panel #p-chat .page-hdr{display:none}'
    + '#tw-chat-panel #p-chat .tw-chat{display:flex!important;flex-direction:column;height:auto!important;min-height:0!important;flex:1;gap:0!important}'
    + '#tw-chat-panel #p-chat .tw-chat-list{display:flex;overflow-x:auto;overflow-y:hidden;border:none!important;border-bottom:1px solid var(--b1)!important;border-radius:0!important;flex-shrink:0;padding:6px;gap:6px}'
    + '#tw-chat-panel #p-chat .tw-chat-conv{border:1px solid var(--b2)!important;border-radius:16px;white-space:nowrap;padding:5px 10px!important;flex-shrink:0;font-size:12px!important}'
    + '#tw-chat-panel #p-chat .tw-chat-main{border:none!important;border-radius:0!important;flex:1;min-height:0}'
    + '#tw-chat-panel #p-chat .tw-msg{max-width:84%}'
    + '.tw-tick{font-size:11px;margin-left:6px;letter-spacing:-3px;opacity:.85}.tw-tick.rd{color:#7dd3fc;opacity:1}.tw-msg:not(.me) .tw-tick{display:none}'
    + '@media(max-width:768px){#tw-chat-panel{right:8px;left:8px;width:auto;bottom:76px;height:calc(100vh - 150px)}}';
  document.head.appendChild(st);
})();
function twChatPanel() {
  var p = document.getElementById('tw-chat-panel');
  if (!p) {
    p = document.createElement('div'); p.id = 'tw-chat-panel';
    p.innerHTML = '<div class="tw-cp-hdr">💬 <span style="flex:1">Chat</span><button title="Open full screen" onclick="twChatFull()">⤢</button><button title="Close" onclick="twChatClose()">✕</button></div>';
    document.body.appendChild(p);
  }
  var pc = document.getElementById('p-chat');
  if (pc && pc.parentNode !== p) { pc.__home = pc.__home || pc.parentNode; p.appendChild(pc); }
  return p;
}
function twChatOpen() {
  if (!window.CU) return;
  var p = twChatPanel();
  if (p.classList.contains('on')) return twChatClose();
  p.classList.add('on'); window.__twChatOpen = true;
  try { renderChatPage(); } catch (e) { console.warn(e); }
  setTimeout(function () { var i = document.getElementById('tw-chat-input'); if (i) i.focus(); }, 50);
}
function twChatClose() { var p = document.getElementById('tw-chat-panel'); if (p) p.classList.remove('on'); window.__twChatOpen = false; }
function twChatFull() {
  twChatClose(); var pc = document.getElementById('p-chat');
  if (pc && pc.__home && pc.parentNode !== pc.__home) pc.__home.appendChild(pc);
  window.__twChatFullPage = true; showPage('chat');
}
Object.assign(window, { twChatOpen: twChatOpen, twChatClose: twChatClose, twChatFull: twChatFull });
/* the 💬 button opens the window; going to the Chat page from elsewhere also opens the window */
setInterval(function () { var f = document.getElementById('tw-chat-fab'); if (f && !f.__tw) { f.__tw = 1; f.onclick = function (e) { e.stopPropagation(); twChatOpen(); }; } }, 1000);
(function () {
  var o = showPage;
  showPage = window.showPage = function (page) {
    if (page === 'chat' && !window.__twChatFullPage) { twChatOpen(); return; }
    if (page !== 'chat') { window.__twChatFullPage = false; var pc = document.getElementById('p-chat'); var pnl = document.getElementById('tw-chat-panel'); if (pc && pc.__home && pc.parentNode !== pc.__home && !(pnl && pnl.classList.contains('on'))) pc.__home.appendChild(pc); }
    return o.apply(this, arguments);
  };
})();
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && window.__twChatOpen) twChatClose(); });

/* ── delivered / read ticks ── */
function twChatMembers(conv) {
  var me = twMe(), all = (typeof twAccounts === 'function' ? twAccounts() : []).map(function (a) { return String(a.username || '').toUpperCase(); }).filter(Boolean);
  if (conv === 'ALL') return all;
  if (conv === 'ADMINS') return (typeof twAccounts === 'function' ? twAccounts() : []).filter(function (a) { return a.role === 'admin' || a.role === 'master'; }).map(function (a) { return String(a.username || '').toUpperCase(); });
  return String(conv).slice(3).split('|');
}
function twChatIsMember(conv) { return twChatMembers(conv).indexOf(twMe()) >= 0 || (conv === 'ADMINS' && typeof twIsBoss === 'function' && twIsBoss()) || conv === 'ALL'; }
/* this device has the messages → mark them delivered for me */
function twChatMarkDelivered() {
  if (!window.CU || typeof twChatList !== 'function') return;
  var me = twMe(), now = new Date().toISOString(), n = 0;
  twChatList().forEach(function (m) { if (!m || m.from === me || !twChatIsMember(m.conv)) return; m.dl = m.dl || {}; if (!m.dl[me]) { m.dl[me] = now; n++; } });
  if (n) saveDB();
}
function twChatMarkRead(conv) {
  if (!window.CU || !twChatIsMember(conv)) return;
  var me = twMe(), now = new Date().toISOString(), n = 0;
  twChatList().forEach(function (m) { if (!m || m.conv !== conv || m.from === me) return; m.dl = m.dl || {}; m.rd = m.rd || {}; if (!m.rd[me]) { m.rd[me] = now; if (!m.dl[me]) m.dl[me] = now; n++; } });
  if (n) saveDB();
}
function twChatTick(m) {
  var others = twChatMembers(m.conv).filter(function (u) { return u !== m.from; });
  if (!others.length) return '<span class="tw-tick">✓</span>';
  var dl = others.filter(function (u) { return m.dl && m.dl[u]; }), rd = others.filter(function (u) { return m.rd && m.rd[u]; });
  var nm = function (u) { var a = (typeof twAccounts === 'function' ? twAccounts() : []).filter(function (x) { return String(x.username).toUpperCase() === u; })[0]; return a ? (a.name || u) : u; };
  var title = rd.length ? 'Read by ' + rd.map(nm).join(', ') : (dl.length ? 'Delivered to ' + dl.map(nm).join(', ') : 'Sent');
  if (rd.length === others.length) return '<span class="tw-tick rd" title="' + twEsc(title) + '">✓✓</span>';
  if (dl.length) return '<span class="tw-tick" title="' + twEsc(title) + (rd.length ? ' · read by ' + rd.length + ' of ' + others.length : '') + '">✓✓</span>';
  return '<span class="tw-tick" title="Sent">✓</span>';
}
(function () {
  if (typeof renderChatPage !== 'function') return; var o = renderChatPage;
  renderChatPage = window.renderChatPage = function () {
    var r = o.apply(this, arguments);
    var cur = window.__twChatConv || 'ALL';
    var visible = window.__twChatOpen || (document.getElementById('p-chat') || {}).classList && document.getElementById('p-chat').classList.contains('on');
    if (visible && !document.hidden) twChatMarkRead(cur);
    var msgs = twChatList().filter(function (m) { return m.conv === cur; }).sort(function (a, b) { return String(a.ts).localeCompare(String(b.ts)); });
    var els = document.querySelectorAll('#tw-chat-msgs .tw-msg');
    if (els.length === msgs.length) msgs.forEach(function (m, i) { if (m.from === twMe()) { var s = els[i].querySelector('small'); if (s && !s.querySelector('.tw-tick')) s.insertAdjacentHTML('beforeend', twChatTick(m)); } });
    return r;
  };
})();
setInterval(function () { try { twChatMarkDelivered(); } catch (e) {} }, 8000);
/* keep ticks fresh while the chat is open */
setInterval(function () {
  if (!window.__twChatOpen || document.hidden) return; var a = document.activeElement;
  var k = twChatList().map(function (m) { return m.id + (m.dl ? Object.keys(m.dl).length : 0) + (m.rd ? Object.keys(m.rd).length : 0); }).join(',');
  if (k !== window.__twChatSig) { window.__twChatSig = k; var inp = document.getElementById('tw-chat-input'), keep = inp && a === inp; try { renderChatPage(); } catch (e) {} if (keep) { var i2 = document.getElementById('tw-chat-input'); if (i2) i2.focus(); } }
}, 3000);

/* ───────────── 2. Document Vault: upload straight into a folder; move certificates ───────────── */
var TW_FIXED_CATS = ['registry', 'survey', 'fire', 'insurance', 'pi', 'general', 'certs'];
function twVaultUploadInto(vid, cat) {
  if (String(cat).indexOf('custom-') === 0) return twVaultUpload(cat.slice(7));
  /* fixed folders hold certificates: open Add Certificate with the vessel and folder already chosen */
  openModal('m-cert');
  setTimeout(function () {
    var vs = document.getElementById('c-vessel'); if (vs) { vs.value = vid; vs.dispatchEvent(new Event('change', { bubbles: true })); }
    var f = document.getElementById('c-folder'); if (f) { f.value = cat; f.__auto = false; }
  }, 300);
}
window.twVaultUploadInto = twVaultUploadInto;
(function () {
  if (typeof renderVaultStatutoryFolders !== 'function') return; var o = renderVaultStatutoryFolders;
  renderVaultStatutoryFolders = window.renderVaultStatutoryFolders = function () {
    var r = o.apply(this, arguments);
    document.querySelectorAll('.vault-vessel-card').forEach(function (card) {
      var b = card.querySelector('[onclick*="downloadAllVesselDocs"]'), m = b && b.getAttribute('onclick').match(/downloadAllVesselDocs\('([^']+)'\)/); if (!m) return;
      var vid = m[1], cats = TW_FIXED_CATS.concat((DB.vaultFolders || []).filter(function (f) { return f && f.vessel === vid; }).map(function (f) { return 'custom-' + f.id; }));
      card.querySelectorAll('.vault-folder').forEach(function (el, i) {
        if (!cats[i] || el.querySelector('.tw-up-here')) return;
        el.insertAdjacentHTML('beforeend', '<button class="tw-up-here" style="width:calc(100% - 16px);margin:6px 8px 8px;background:#fff;border:1.5px dashed #1877f2;color:#1877f2;border-radius:8px;padding:6px;font-size:11.5px;font-weight:700;cursor:pointer" onclick="event.stopPropagation();twVaultUploadInto(\'' + vid + '\',\'' + cats[i] + '\')">⬆ Upload here</button>');
      });
      /* the small ⬆ in the folder bar becomes a clear button */
      card.querySelectorAll('.tw-vf-bar button[title="Upload into this folder"]').forEach(function (x) { x.textContent = '⬆️ Upload'; });
    });
    return r;
  };
})();
/* move a certificate to another folder from its 📎 window */
function twCertMove(i, folder) { var c = DB.certs[i]; if (!c) return; c.folder = folder; saveDB(); try { renderVaultStatutoryFolders(); } catch (e) {} toast('Moved to ' + (folder === 'auto' ? 'automatic folder' : (folder.indexOf('custom-') === 0 ? ((DB.vaultFolders || []).filter(function (f) { return 'custom-' + f.id === folder; })[0] || {}).name : folder)) + ' ✓', 'var(--ok)'); }
window.twCertMove = twCertMove;
(function () {
  if (typeof twCertFilesPick !== 'function') return; var o = twCertFilesPick;
  twCertFilesPick = window.twCertFilesPick = function (i) {
    var r = o.apply(this, arguments), c = DB.certs[i], m = document.querySelector('#tw-cfp .modal-sub'); if (!c || !m) return r;
    var mine = (DB.vaultFolders || []).filter(function (f) { return f && f.vessel === c.vessel; });
    var opts = (typeof TW_VAULT_FOLDERS !== 'undefined' ? TW_VAULT_FOLDERS : [['auto', 'Automatic']]).map(function (f) { return '<option value="' + f[0] + '">' + f[1] + '</option>'; }).join('') + mine.map(function (f) { return '<option value="custom-' + twEsc(f.id) + '">📁 ' + twEsc(f.name) + '</option>'; }).join('');
    m.insertAdjacentHTML('afterend', '<div class="fg" style="margin:8px 0"><label class="fl">Vault folder</label><select class="fi" onchange="twCertMove(' + i + ',this.value)">' + opts + '</select></div>');
    var sel = m.nextElementSibling.querySelector('select'); sel.value = c.folder || 'auto';
    return r;
  };
})();

/* ───────────── 3. Spec sheet: pick the photo and the sections ───────────── */
(function () {
  if (typeof twSpecSheet !== 'function') return;
  var orig = twSpecSheet; window.TW_SPEC_ORIG = orig;
  twSpecSheet = window.twSpecSheet = function (vid) {
    var v = (DB.vessels || []).filter(function (x) { return x && x.id === vid; })[0]; if (!v) return orig.apply(this, arguments);
    var photos = (Array.isArray(v.photos) ? v.photos : []).map(function (p) { return typeof p === 'string' ? p : (p && (p.url || p.data)); }).filter(Boolean);
    if (v.photo && photos.indexOf(v.photo) < 0) photos.unshift(v.photo);
    var groups = TW_SPEC_GROUPS.map(function (g, gi) { var n = g[1].filter(function (f) { return twSpecVal(v, f[0], f[2]); }).length; return { gi: gi, name: g[0], n: n }; });
    var certN = (DB.certs || []).filter(function (c) { return c && c.vessel === vid; }).length;
    var old = document.getElementById('tw-spec'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-spec'; m.className = 'overlay on'; m.style.zIndex = 10065;
    window.__twSpecPhoto = v.specPhoto && photos.indexOf(v.specPhoto) >= 0 ? v.specPhoto : (photos[0] || '');
    m.innerHTML = '<div class="modal" style="max-width:640px;max-height:92vh;overflow:auto"><div class="modal-title">🖨️ Spec sheet — ' + twEsc(v.name) + '</div><div class="modal-sub">Choose what goes on the sheet. Fields you haven’t filled in are always left out — nothing needs to be entered to print.</div>'
      + '<div style="font-weight:700;font-size:12.5px;margin:6px 0">Photo</div><div id="tw-spec-ph" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"></div>'
      + '<div style="font-weight:700;font-size:12.5px;margin:12px 0 6px">Sections</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 14px;font-size:12.5px">'
      + groups.map(function (g) { return '<label style="' + (g.n ? '' : 'color:var(--t3)') + '"><input type="checkbox" class="tw-spec-g" value="' + g.gi + '"' + (g.n ? ' checked' : ' disabled') + '> ' + twEsc(g.name) + ' <small>(' + (g.n ? g.n + ' filled' : 'empty') + ')</small></label>'; }).join('')
      + '<label' + (certN ? '' : ' style="color:var(--t3)"') + '><input type="checkbox" id="tw-spec-certs"' + (certN ? ' checked' : ' disabled') + '> Certificates list <small>(' + certN + ')</small></label></div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-spec\').remove()">Cancel</button><button class="btn btn-primary tw-ro-ok" onclick="twSpecGo(\'' + vid + '\')">🖨️ Make spec sheet</button></div></div>';
    document.body.appendChild(m); twSpecPhotos(vid);
  };
})();
function twSpecPhotos(vid) {
  var v = (DB.vessels || []).filter(function (x) { return x && x.id === vid; })[0], box = document.getElementById('tw-spec-ph'); if (!v || !box) return;
  var photos = (Array.isArray(v.photos) ? v.photos : []).map(function (p) { return typeof p === 'string' ? p : (p && (p.url || p.data)); }).filter(Boolean);
  if (v.photo && photos.indexOf(v.photo) < 0) photos.unshift(v.photo);
  var cur = window.__twSpecPhoto;
  box.innerHTML = '<div onclick="window.__twSpecPhoto=\'\';twSpecPhotos(\'' + vid + '\')" style="width:90px;height:64px;border-radius:8px;border:2px solid ' + (!cur ? 'var(--accent)' : 'var(--b2)') + ';display:flex;align-items:center;justify-content:center;font-size:11px;color:var(--t3);cursor:pointer">No photo</div>'
    + photos.map(function (p, i) { return '<img src="' + twEsc(p) + '" onclick="window.__twSpecPhoto=this.getAttribute(\'src\');twSpecPhotos(\'' + vid + '\')" style="width:90px;height:64px;object-fit:cover;border-radius:8px;cursor:pointer;border:3px solid ' + (p === cur ? 'var(--accent)' : 'transparent') + '">'; }).join('')
    + '<label class="btn btn-outline btn-sm" style="cursor:pointer">📷 Add photo<input type="file" accept="image/*" style="display:none" onchange="twSpecAddPhoto(\'' + vid + '\',this)"></label>';
}
function twSpecAddPhoto(vid, inp) {
  var v = (DB.vessels || []).filter(function (x) { return x && x.id === vid; })[0], f = inp.files && inp.files[0]; if (!v || !f) return;
  toast('Uploading photo…', 'var(--accent)');
  uploadAttachment(f, 'vessels/' + vid + '/photos', function (r) { if (!r) return; v.photos = Array.isArray(v.photos) ? v.photos : []; v.photos.push(r.url); saveDB(); window.__twSpecPhoto = r.url; twSpecPhotos(vid); toast('Photo added to the vessel ✓', 'var(--ok)'); });
}
function twSpecGo(vid) {
  var v = (DB.vessels || []).filter(function (x) { return x && x.id === vid; })[0]; if (!v) return;
  var keep = [].map.call(document.querySelectorAll('.tw-spec-g:checked'), function (c) { return +c.value; });
  var certs = (document.getElementById('tw-spec-certs') || {}).checked;
  var photo = window.__twSpecPhoto || '';
  v.specPhoto = photo; saveDB();
  var G = TW_SPEC_GROUPS, saveCerts = DB.certs, saveP = v.photos, saveP1 = v.photo;
  try {
    TW_SPEC_GROUPS = G.filter(function (g, i) { return keep.indexOf(i) >= 0; });
    if (!certs) DB.certs = (DB.certs || []).filter(function (c) { return c && c.vessel !== vid; });
    v.photos = photo ? [photo] : []; v.photo = photo || '';
    document.getElementById('tw-spec').remove();
    window.TW_SPEC_ORIG(vid);
  } finally { TW_SPEC_GROUPS = G; DB.certs = saveCerts; v.photos = saveP; v.photo = saveP1; }
}
Object.assign(window, { twSpecPhotos: twSpecPhotos, twSpecAddPhoto: twSpecAddPhoto, twSpecGo: twSpecGo });
