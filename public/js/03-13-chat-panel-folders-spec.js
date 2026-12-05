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

/* ───────────── 4. Vault folders stay open; move / copy a file to another folder ───────────── */
var __twOpenFolders = {};
function twVaultSources(vid, cat) {
  var v = (DB.vessels || []).filter(function (x) { return x && x.id === vid; })[0]; if (!v) return [];
  var out = [], md = v.mandatoryDocs || {};
  var certsIn = function (test) { (DB.certs || []).filter(function (c) { return c && c.vessel === vid && c.fileData && test(c); }).forEach(function (c) { twCertFiles(c).forEach(function (f, k) { out.push({ kind: 'cert', c: c, k: k, name: f.name, data: f.data, type: f.type }); }); }); };
  if (String(cat).indexOf('custom-') === 0) {
    var F = (DB.vaultFolders || []).filter(function (f) { return f && 'custom-' + f.id === cat; })[0]; if (!F) return [];
    (F.files || []).forEach(function (fo, i) { out.push({ kind: 'file', F: F, i: i, name: fo.name, data: fo.data || fo.url, type: fo.type }); });
    certsIn(function (c) { return c.folder === cat; });
  } else {
    if (cat !== 'certs' && md[cat] && !md[cat].bypassed && md[cat].data) out.push({ kind: 'md', v: v, cat: cat, name: md[cat].name, data: md[cat].data, type: md[cat].type });
    certsIn(function (c) { return twCertFolderOf(c.name, c) === cat; });
  }
  return out;
}
function twFolderTargets(srcVid) {
  var names = { registry: 'Registry Certificate', survey: 'Survey Certificate', fire: 'Fire Extinguisher', insurance: 'H&M Insurance', pi: 'P&I Insurance', general: 'General Particulars', certs: 'Other Certificates' };
  return (DB.vessels || []).filter(Boolean).map(function (v) {
    return '<optgroup label="🚢 ' + twEsc(v.name) + '">' + TW_FIXED_CATS.map(function (c) { return '<option value="' + v.id + '|' + c + '">' + names[c] + '</option>'; }).join('')
      + (DB.vaultFolders || []).filter(function (f) { return f && f.vessel === v.id; }).map(function (f) { return '<option value="' + v.id + '|custom-' + twEsc(f.id) + '">📁 ' + twEsc(f.name) + '</option>'; }).join('') + '</optgroup>';
  }).join('');
}
function twVaultMoveDlg(vid, cat, idx) {
  var s = twVaultSources(vid, cat)[idx]; if (!s) return;
  var old = document.getElementById('tw-mvf'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-mvf'; m.className = 'overlay on'; m.style.zIndex = 10066;
  m.innerHTML = '<div class="modal" style="max-width:480px"><div class="modal-title">⇄ Move or copy</div><div class="modal-sub">📄 ' + twEsc(s.name || 'File') + '</div>'
    + '<div class="fg"><label class="fl">To folder</label><select class="fi" id="tw-mvf-to">' + twFolderTargets(vid) + '</select></div>'
    + (s.kind === 'md' ? '<div style="font-size:12px;color:var(--t3)">This is the vessel’s main document for this folder, so it can be copied but not moved.</div>' : '')
    + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-mvf\').remove()">Cancel</button><button class="btn btn-outline tw-ro-ok" onclick="twVaultMoveDo(\'' + vid + '\',\'' + cat + '\',' + idx + ',true)">📋 Copy</button>'
    + (s.kind !== 'md' ? '<button class="btn btn-primary tw-ro-ok" onclick="twVaultMoveDo(\'' + vid + '\',\'' + cat + '\',' + idx + ',false)">➡️ Move</button>' : '') + '</div></div>';
  document.body.appendChild(m);
  var sel = document.getElementById('tw-mvf-to'); var first = [].filter.call(sel.options, function (o) { return o.value !== vid + '|' + cat; })[0]; if (first) sel.value = first.value;
}
function twVaultMoveDo(vid, cat, idx, copy) {
  var s = twVaultSources(vid, cat)[idx], to = (document.getElementById('tw-mvf-to') || {}).value; if (!s || !to) return;
  var tv = to.split('|')[0], tc = to.split('|')[1]; if (tv === vid && tc === cat) { uiAlert('That is the same folder.'); return; }
  var fileObj = { name: s.name, data: s.data, url: s.data, type: s.type, at: new Date().toISOString(), by: CU ? CU.name : '' };
  var putFile = function () {
    if (tc.indexOf('custom-') === 0) { var G = (DB.vaultFolders || []).filter(function (f) { return 'custom-' + f.id === tc; })[0]; if (!G) return false; G.files = (G.files || []).concat([fileObj]); return true; }
    DB.certs.push(meta({ id: uid(), name: String(s.name || 'Document').replace(/\.\w{2,5}$/, '').toUpperCase(), vessel: tv, folder: tc, fileData: s.data, file: s.name, fileType: s.type, issue: '', expiry: '', auth: '' }));
    return true;
  };
  if (s.kind === 'cert' && s.k === 0) {
    if (copy) { var cl = JSON.parse(JSON.stringify(s.c)); cl.id = uid(); cl.vessel = tv; cl.folder = tc; DB.certs.push(cl); }
    else { s.c.vessel = tv; s.c.folder = tc; }
  } else {
    if (!putFile()) return;
    if (!copy) { if (s.kind === 'file') s.F.files.splice(s.i, 1); else if (s.kind === 'cert') s.c.extraFiles.splice(s.k - 1, 1); }
  }
  saveDB(); audit((copy ? 'Copied ' : 'Moved ') + (s.name || 'file') + ' to ' + vname(tv), 'var(--accent)');
  document.getElementById('tw-mvf').remove(); try { renderVaultStatutoryFolders(); } catch (e) {} try { renderCerts(); } catch (e) {}
  toast((copy ? 'Copied' : 'Moved') + ' ✓', 'var(--ok)');
}
Object.assign(window, { twVaultMoveDlg: twVaultMoveDlg, twVaultMoveDo: twVaultMoveDo });
(function () {
  var o = renderVaultStatutoryFolders;
  renderVaultStatutoryFolders = window.renderVaultStatutoryFolders = function () {
    var r = o.apply(this, arguments);
    document.querySelectorAll('.vault-vessel-card').forEach(function (card) {
      var b = card.querySelector('[onclick*="downloadAllVesselDocs"]'), m = b && b.getAttribute('onclick').match(/downloadAllVesselDocs\('([^']+)'\)/); if (!m) return;
      var vid = m[1];
      card.querySelectorAll('.vault-folder').forEach(function (el, i) {
        var key = vid + '|' + i;
        /* only a click on the folder's top opens / closes it; clicks inside the file list don't */
        el.removeAttribute('onclick');
        el.onclick = function (e) { if (e.target.closest('.vault-folder-docs, button, a, input, select')) return; el.classList.toggle('open'); __twOpenFolders[key] = el.classList.contains('open'); };
        if (__twOpenFolders[key]) el.classList.add('open');
        /* ⇄ move / copy on every file */
        el.querySelectorAll('.vault-doc-row').forEach(function (row) {
          var d = row.querySelector('[data-cat][data-di]'); if (!d || row.querySelector('.tw-mv1')) return;
          d.insertAdjacentHTML('beforebegin', '<button class="tw-mv1" title="Move or copy to another folder" style="background:#fff;color:#1877f2;border:1px solid #1877f2;border-radius:8px;padding:4px 8px;font-size:11px;font-weight:700;cursor:pointer;flex-shrink:0;margin-right:4px" onclick="event.stopPropagation();twVaultMoveDlg(\'' + vid + '\',\'' + d.getAttribute('data-cat') + '\',' + d.getAttribute('data-di') + ')">⇄</button>'
            + '<button title="View" style="background:#fff;color:#1877f2;border:1px solid #1877f2;border-radius:8px;padding:4px 8px;font-size:11px;font-weight:700;cursor:pointer;flex-shrink:0;margin-right:4px" onclick="event.stopPropagation();downloadVaultDoc(\'' + vid + '\',\'' + d.getAttribute('data-cat') + '\',' + d.getAttribute('data-di') + ')">👁</button>');
        });
      });
    });
    return r;
  };
})();

/* ───────────── 5. Upload Document / Permission: several files at once ───────────── */
var __twVuFiles = [];
(function () {
  if (typeof handleVaultFileSelection !== 'function') return; var h = handleVaultFileSelection;
  handleVaultFileSelection = window.handleVaultFileSelection = function (input) {
    __twVuFiles = input && input.files ? [].slice.call(input.files) : [];
    var r = h.apply(this, arguments);
    if (__twVuFiles.length > 1) { var lbl = document.getElementById('vu-file-label'), meta = document.getElementById('vu-file-meta'); if (lbl) lbl.textContent = __twVuFiles.length + ' files selected'; if (meta) meta.textContent = '📎 ' + __twVuFiles.map(function (f) { return f.name; }).join(', '); }
    return r;
  };
  if (typeof clearVaultUploadFile === 'function') { var c0 = clearVaultUploadFile; clearVaultUploadFile = window.clearVaultUploadFile = function () { __twVuFiles = []; return c0.apply(this, arguments); }; }
  if (typeof saveVaultDocument !== 'function') return; var sv = saveVaultDocument;
  saveVaultDocument = window.saveVaultDocument = function () {
    if (__twVuFiles.length < 2) return sv.apply(this, arguments);
    var title = String(val('vu-title') || '').trim(), vesselId = val('vu-vessel');
    if (!title) { uiAlert('Document Heading / Subject is required.'); return; }
    if (!vesselId) { uiAlert('Vessel selection is mandatory. Choose a vessel or "Other / General Fleet".'); return; }
    var files = __twVuFiles.slice(), base = { category: val('vu-category') || 'General Documents & Emails', refNo: String(val('vu-ref') || '').trim(), docDate: val('vu-date') || today(), notes: String(val('vu-notes') || '').trim() };
    var vObj = (DB.vessels || []).filter(function (v) { return v && v.id === vesselId; })[0], vesselName = vObj ? vObj.name : 'Other / General Fleet';
    var btn = document.getElementById('btn-save-vault-doc'); if (btn) { btn.disabled = true; btn.textContent = 'Uploading ' + files.length + ' files…'; }
    twUploadMany(files.map(function (f) { return { file: f, key: 'doc', label: f.name }; }), 'vault-docs', function (up) {
      if (btn) { btn.disabled = false; btn.textContent = 'Save to Document Vault'; }
      DB.vaultDocs = DB.vaultDocs || [];
      up.forEach(function (u, i) {
        var f = files.filter(function (x) { return x.name === u.name; })[0] || files[i] || {};
        DB.vaultDocs.unshift({ id: uid(), title: up.length > 1 ? title + ' — ' + String(u.name).replace(/\.\w{2,5}$/, '') : title, vessel: vesselId, vesselName: vesselName, category: base.category, refNo: base.refNo, docDate: base.docDate, notes: base.notes, fileName: u.name, fileType: u.type || f.type, fileData: u.url, storage: u.storage, path: u.path, fileSize: f.size, uploadedBy: CU ? CU.name : 'Admin', uploadedAt: new Date().toISOString() });
      });
      saveDB(); audit('Uploaded ' + up.length + ' documents to the Vault: ' + title, 'var(--ok)');
      toast(up.length + ' documents saved to the Vault ✓', 'var(--ok)');
      closeModal('m-vault-upload'); clearVaultUploadFile(); renderVault();
    });
  };
})();

/* file pickers made on the fly are attached to the page so the browser doesn't drop them before you choose */
(function () {
  var mk = document.createElement.bind(document);
  ['twVaultUpload', 'twCertMoreFiles'].forEach(function (fn) {
    if (typeof window[fn] !== 'function') return; var o = window[fn];
    window[fn] = function () {
      var ce = document.createElement; document.createElement = function (t) { var el = mk(t); if (String(t).toLowerCase() === 'input') { el.style.display = 'none'; document.body.appendChild(el); setTimeout(function () { el.addEventListener('change', function () { setTimeout(function () { el.remove(); }, 1000); }); }, 0); } return el; };
      try { return o.apply(this, arguments); } finally { document.createElement = ce; }
    };
    try { if (fn === 'twVaultUpload') twVaultUpload = window[fn]; else twCertMoreFiles = window[fn]; } catch (e) {}
  });
})();

/* ───────────── 6. Delete or rename a file inside a folder ───────────── */
function twVaultDel(vid, cat, idx) {
  var s = twVaultSources(vid, cat)[idx]; if (!s) return;
  var what = s.kind === 'cert' && s.k === 0 ? 'the certificate "' + (s.c.name || '') + '"' + ((s.c.extraFiles || []).length ? ' and its ' + (s.c.extraFiles.length + 1) + ' files' : '') : '"' + (s.name || 'this file') + '"';
  if (!confirm('Delete ' + what + '?\n\nIt goes to the Recycle Bin, so it can be restored.')) return;
  var rb = function (col, rec, label) { try { recordToRecentDeletes(col, rec, label, ''); } catch (e) {} };
  if (s.kind === 'file') { var fo = s.F.files[s.i]; rb('vaultFiles', Object.assign({ id: uid(), folder: s.F.name, vessel: s.F.vessel }, fo), (fo.name || 'File') + ' (from folder ' + s.F.name + ')'); s.F.files.splice(s.i, 1); }
  else if (s.kind === 'cert' && s.k === 0) { rb('certs', s.c, s.c.name); var i = DB.certs.indexOf(s.c); if (i >= 0) DB.certs.splice(i, 1); }
  else if (s.kind === 'cert') { var ef = s.c.extraFiles[s.k - 1]; rb('certFiles', Object.assign({ id: uid(), cert: s.c.name }, ef), (ef.name || 'File') + ' (from ' + s.c.name + ')'); s.c.extraFiles.splice(s.k - 1, 1); }
  else if (s.kind === 'md') { rb('vesselDocs', Object.assign({ id: uid(), vessel: vid, cat: cat }, s.v.mandatoryDocs[cat]), (s.name || cat) + ' (' + s.v.name + ')'); delete s.v.mandatoryDocs[cat]; }
  saveDB(); audit('Deleted from the Vault: ' + (s.name || ''), 'var(--warn)');
  try { renderVaultStatutoryFolders(); } catch (e) {} try { renderCerts(); updateBadges(); } catch (e) {}
  toast('Deleted — it is in the Recycle Bin if you need it back', 'var(--ok)');
}
function twVaultRename(vid, cat, idx) {
  var s = twVaultSources(vid, cat)[idx]; if (!s) return;
  if (s.kind === 'cert' && s.k === 0) { var n = prompt('Certificate name:', s.c.name || ''); if (!n || !n.trim()) return; s.c.name = n.trim().toUpperCase(); }
  else if (s.kind === 'file') { var fo = s.F.files[s.i], ext = (String(fo.name).match(/\.\w{2,5}$/) || [''])[0], n2 = prompt('File name:', String(fo.name).replace(/\.\w{2,5}$/, '')); if (!n2 || !n2.trim()) return; fo.name = n2.trim() + ext; }
  else if (s.kind === 'cert') { var ef = s.c.extraFiles[s.k - 1], ext2 = (String(ef.name).match(/\.\w{2,5}$/) || [''])[0], n3 = prompt('File name:', String(ef.name).replace(/\.\w{2,5}$/, '')); if (!n3 || !n3.trim()) return; ef.name = n3.trim() + ext2; }
  else { uiAlert('This is the vessel’s main document — replace it from the vessel profile.'); return; }
  saveDB(); try { renderVaultStatutoryFolders(); } catch (e) {} toast('Renamed ✓', 'var(--ok)');
}
Object.assign(window, { twVaultDel: twVaultDel, twVaultRename: twVaultRename });
(function () {
  var o = renderVaultStatutoryFolders;
  renderVaultStatutoryFolders = window.renderVaultStatutoryFolders = function () {
    var r = o.apply(this, arguments);
    document.querySelectorAll('.vault-vessel-card .vault-doc-row').forEach(function (row) {
      var d = row.querySelector('button[data-cat][data-di]'), mv = row.querySelector('.tw-mv1'); if (!d || !mv || row.querySelector('.tw-del1')) return;
      var a = "'" + d.getAttribute('data-vid') + "','" + d.getAttribute('data-cat') + "'," + d.getAttribute('data-di');
      var st = 'background:#fff;border-radius:8px;padding:4px 8px;font-size:11px;font-weight:700;cursor:pointer;flex-shrink:0;margin-right:4px;';
      mv.insertAdjacentHTML('beforebegin', '<button class="tw-ren1" title="Rename" style="' + st + 'color:#65676b;border:1px solid #ccd0d5" onclick="event.stopPropagation();twVaultRename(' + a + ')">✏️</button><button class="tw-del1" title="Delete" style="' + st + 'color:#fa3e3e;border:1px solid #fa3e3e" onclick="event.stopPropagation();twVaultDel(' + a + ')">🗑</button>');
    });
    return r;
  };
})();

/* ───────────── 6. Vault: delete / rename files, upload whole folders, drag & drop, search ───────────── */
function twVaultDelFile(vid, cat, idx) {
  var s = twVaultSources(vid, cat)[idx]; if (!s) return;
  var what = s.kind === 'cert' && s.k === 0 ? 'the certificate "' + s.c.name + '"' + ((s.c.extraFiles || []).length ? ' and its ' + (s.c.extraFiles.length + 1) + ' files' : '') : '"' + (s.name || 'this file') + '"';
  if (!confirm('Delete ' + what + '?\n\nIt goes to the Recycle Bin, so it can be restored.')) return;
  try {
    if (s.kind === 'file') { recordToRecentDeletes('vaultFiles', { id: uid(), folder: s.F.id, vessel: vid, file: s.F.files[s.i] }, s.name, vid); s.F.files.splice(s.i, 1); }
    else if (s.kind === 'cert' && s.k === 0) { recordToRecentDeletes('certs', s.c, s.c.name, vid); DB.certs.splice(DB.certs.indexOf(s.c), 1); }
    else if (s.kind === 'cert') { s.c.extraFiles.splice(s.k - 1, 1); }
    else if (s.kind === 'md') { recordToRecentDeletes('vesselDocs', { id: uid(), vessel: vid, cat: cat, doc: s.v.mandatoryDocs[cat] }, s.name, vid); delete s.v.mandatoryDocs[cat]; }
  } catch (e) { console.warn(e); }
  saveDB(); audit('Vault: deleted ' + (s.name || 'file') + ' (' + vname(vid) + ')', 'var(--warn)');
  try { renderVaultStatutoryFolders(); renderCerts(); updateVaultBadge(); } catch (e) {} toast('Deleted — it is in the Recycle Bin', 'var(--warn)');
}
function twVaultRenFile(vid, cat, idx) {
  var s = twVaultSources(vid, cat)[idx]; if (!s) return;
  var cur = s.kind === 'cert' && s.k === 0 ? s.c.name : s.name, n = prompt('New name:', cur); if (!n || !n.trim() || n === cur) return; n = n.trim();
  if (s.kind === 'file') s.F.files[s.i].name = /\.\w{2,5}$/.test(n) ? n : n + ((String(s.name).match(/\.\w{2,5}$/) || [''])[0]);
  else if (s.kind === 'cert' && s.k === 0) s.c.name = n.toUpperCase();
  else if (s.kind === 'cert') s.c.extraFiles[s.k - 1].name = n;
  else if (s.kind === 'md') s.v.mandatoryDocs[cat].name = n;
  saveDB(); try { renderVaultStatutoryFolders(); renderCerts(); } catch (e) {} toast('Renamed ✓', 'var(--ok)');
}
function twVaultFolderByName(vid, name) {
  DB.vaultFolders = DB.vaultFolders || []; name = String(name).trim().toUpperCase();
  var F = DB.vaultFolders.filter(function (f) { return f && f.vessel === vid && String(f.name).toUpperCase() === name; })[0];
  if (!F) { F = { id: uid(), vessel: vid, name: name, files: [], by: CU ? CU.name : '', at: new Date().toISOString() }; DB.vaultFolders.push(F); }
  return F;
}
/* files: [{file, path}] — path is the folder path inside what was chosen ("" for loose files) */
function twVaultPutFiles(vid, cat, entries, done) {
  entries = entries.filter(function (e) { return e.file && !/^\./.test(e.file.name) && !/Thumbs\.db$/i.test(e.file.name); });
  if (!entries.length) { toast('No files found', 'var(--warn)'); return; }
  var groups = {};
  entries.forEach(function (e) { var k = e.path || ''; (groups[k] = groups[k] || []).push(e.file); });
  var keys = Object.keys(groups), total = entries.length, doneN = 0;
  toast('Uploading ' + total + ' file(s)' + (keys.length > 1 || keys[0] ? ' in ' + keys.length + ' folder(s)' : '') + '…', 'var(--accent)');
  (function next() {
    if (!keys.length) { saveDB(); try { renderVaultStatutoryFolders(); updateVaultBadge(); } catch (e) {} toast(doneN + ' file(s) uploaded ✓', 'var(--ok)'); audit('Vault: ' + doneN + ' file(s) uploaded to ' + vname(vid), 'var(--ok)'); if (done) done(); return; }
    var k = keys.shift(), files = groups[k];
    twUploadMany(files.map(function (f) { return { file: f, key: 'doc', label: f.name }; }), 'vault/' + vid, function (up) {
      doneN += up.length;
      if (k) { /* a chosen folder: keep its name (sub-folders as "PARENT / SUB") */ var F = twVaultFolderByName(vid, k.split('/').join(' / ')); F.files = (F.files || []).concat(up.map(function (u) { return { name: u.name, url: u.url, data: u.url, type: u.type, by: u.by, at: u.at }; })); }
      else if (String(cat).indexOf('custom-') === 0) { var G = (DB.vaultFolders || []).filter(function (f) { return 'custom-' + f.id === cat; })[0]; if (G) G.files = (G.files || []).concat(up.map(function (u) { return { name: u.name, url: u.url, data: u.url, type: u.type, by: u.by, at: u.at }; })); }
      else up.forEach(function (u) { DB.certs.push(meta({ id: uid(), name: String(u.name).replace(/\.\w{2,5}$/, '').toUpperCase(), vessel: vid, folder: cat || 'certs', fileData: u.url, file: u.name, fileType: u.type, issue: '', expiry: '', auth: '' })); });
      saveDB(); next();
    });
  })();
}
function twVaultPickFolder(vid) {
  var inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; inp.webkitdirectory = true; inp.setAttribute('webkitdirectory', ''); inp.style.display = 'none'; document.body.appendChild(inp);
  inp.onchange = function () {
    var list = [].slice.call(inp.files || []).map(function (f) { var p = String(f.webkitRelativePath || f.name).split('/'); p.pop(); return { file: f, path: p.join('/') }; });
    inp.remove(); if (list.length) twVaultPutFiles(vid, null, list);
  };
  inp.click();
}
/* drag & drop: files or whole folders */
function twReadDrop(dt) {
  var items = dt.items ? [].slice.call(dt.items) : [], out = [];
  var entries = items.map(function (it) { return it.webkitGetAsEntry ? it.webkitGetAsEntry() : null; }).filter(Boolean);
  if (!entries.length) return Promise.resolve([].slice.call(dt.files || []).map(function (f) { return { file: f, path: '' }; }));
  function walk(en, path) {
    return new Promise(function (res) {
      if (en.isFile) en.file(function (f) { out.push({ file: f, path: path }); res(); }, function () { res(); });
      else if (en.isDirectory) {
        var rd = en.createReader(), all = [];
        (function more() { rd.readEntries(function (batch) { if (!batch.length) { Promise.all(all.map(function (c) { return walk(c, path ? path + '/' + en.name : en.name); })).then(res); return; } all = all.concat([].slice.call(batch)); more(); }, function () { res(); }); })();
      } else res();
    });
  }
  return Promise.all(entries.map(function (e) { return walk(e, ''); })).then(function () { return out; });
}
Object.assign(window, { twVaultDelFile: twVaultDelFile, twVaultRenFile: twVaultRenFile, twVaultPickFolder: twVaultPickFolder, twVaultPutFiles: twVaultPutFiles });

(function () {
  var st = document.createElement('style');
  st.textContent = '.vault-folder.tw-drop{outline:3px dashed #1877f2;outline-offset:-3px;background:#eef5ff}.vault-vessel-card.tw-drop{outline:3px dashed #0e7490;outline-offset:4px}'
    + '.tw-vx-btn{background:#fff;border:1px solid var(--b2);border-radius:7px;padding:3px 7px;font-size:11px;cursor:pointer;flex-shrink:0;margin-right:3px}.tw-vx-btn:hover{border-color:#1877f2}'
    + '#tw-vault-tools{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:10px 0;padding:10px 12px;background:var(--bg1,#fff);border:1px solid var(--b2);border-radius:12px}'
    + '#tw-vault-tools input{flex:1;min-width:200px}.vault-doc-row.tw-hit{background:#fff8d6;border-radius:6px}.vault-folder.tw-nohit{opacity:.35}'
    + '.vault-folder .vault-folder-docs{max-height:340px;overflow:auto}';
  document.head.appendChild(st);
})();
function twVaultSearch(q) {
  window.__twVaultQ = q = String(q || '').trim().toLowerCase();
  document.querySelectorAll('.vault-vessel-card .vault-folder').forEach(function (f) {
    var rows = f.querySelectorAll('.vault-doc-row'), hit = 0;
    rows.forEach(function (r) { var m = q && r.textContent.toLowerCase().indexOf(q) >= 0; r.classList.toggle('tw-hit', !!m); if (m) hit++; });
    var nameHit = q && (f.querySelector('.vault-folder-name') || {}).textContent.toLowerCase().indexOf(q) >= 0;
    f.classList.toggle('tw-nohit', !!q && !hit && !nameHit);
    if (q && hit) f.classList.add('open');
  });
}
window.twVaultSearch = twVaultSearch;
function twVaultAll(open) { document.querySelectorAll('.vault-vessel-card .vault-folder').forEach(function (f, i) { f.classList.toggle('open', open); }); Object.keys(__twOpenFolders).forEach(function (k) { __twOpenFolders[k] = open; }); document.querySelectorAll('.vault-vessel-card').forEach(function (card) { var b = card.querySelector('[onclick*="downloadAllVesselDocs"]'), m = b && b.getAttribute('onclick').match(/downloadAllVesselDocs\('([^']+)'\)/); if (m) card.querySelectorAll('.vault-folder').forEach(function (f, i) { __twOpenFolders[m[1] + '|' + i] = open; }); }); }
window.twVaultAll = twVaultAll;
(function () {
  var o = renderVaultStatutoryFolders;
  renderVaultStatutoryFolders = window.renderVaultStatutoryFolders = function () {
    var r = o.apply(this, arguments);
    var sec = document.getElementById('vault-statutory-section');
    if (sec && !document.getElementById('tw-vault-tools')) sec.insertAdjacentHTML('beforebegin', '<div id="tw-vault-tools">🔎 <input class="fi" placeholder="Search every folder — file name, certificate, date…" oninput="twVaultSearch(this.value)"><button class="btn btn-outline btn-sm" onclick="twVaultAll(true)">Open all</button><button class="btn btn-outline btn-sm" onclick="twVaultAll(false)">Close all</button><span style="font-size:11.5px;color:var(--t3)">Tip: drag files — or a whole folder from your computer — onto a folder or a vessel.</span></div>');
    document.querySelectorAll('.vault-vessel-card').forEach(function (card) {
      var b = card.querySelector('[onclick*="downloadAllVesselDocs"]'), m = b && b.getAttribute('onclick').match(/downloadAllVesselDocs\('([^']+)'\)/); if (!m) return;
      var vid = m[1], cats = TW_FIXED_CATS.concat((DB.vaultFolders || []).filter(function (f) { return f && f.vessel === vid; }).map(function (f) { return 'custom-' + f.id; }));
      var bar = card.querySelector('.tw-vf-bar');
      if (bar && !bar.querySelector('.tw-up-dir')) bar.querySelector('button').insertAdjacentHTML('afterend', '<button class="btn btn-outline btn-sm tw-up-dir" onclick="twVaultPickFolder(\'' + vid + '\')" title="Choose a folder on your computer — it is uploaded with its name and sub-folders">📂⬆ Upload a folder</button>');
      card.querySelectorAll('.vault-folder').forEach(function (el, i) {
        var cat = cats[i]; if (!cat) return;
        el.querySelectorAll('.vault-doc-row').forEach(function (row) {
          var d = row.querySelector('[data-cat][data-di]'); if (!d || row.querySelector('.tw-del1')) return;
          var di = d.getAttribute('data-di');
          d.insertAdjacentHTML('afterend', '<button class="tw-vx-btn tw-ren1" title="Rename" onclick="event.stopPropagation();twVaultRenFile(\'' + vid + '\',\'' + cat + '\',' + di + ')">✏️</button><button class="tw-vx-btn tw-del1" title="Delete (goes to Recycle Bin)" style="color:#e11d48" onclick="event.stopPropagation();twVaultDelFile(\'' + vid + '\',\'' + cat + '\',' + di + ')">🗑</button>');
        });
        if (el.__twDrop) return; el.__twDrop = 1;
        el.addEventListener('dragover', function (e) { e.preventDefault(); e.stopPropagation(); el.classList.add('tw-drop'); });
        el.addEventListener('dragleave', function () { el.classList.remove('tw-drop'); });
        el.addEventListener('drop', function (e) { e.preventDefault(); e.stopPropagation(); el.classList.remove('tw-drop'); twReadDrop(e.dataTransfer).then(function (list) { /* folders dropped on a folder keep their own names */ twVaultPutFiles(vid, cat, list); }); });
      });
      if (!card.__twDrop) {
        card.__twDrop = 1;
        card.addEventListener('dragover', function (e) { e.preventDefault(); card.classList.add('tw-drop'); });
        card.addEventListener('dragleave', function (e) { if (!card.contains(e.relatedTarget)) card.classList.remove('tw-drop'); });
        card.addEventListener('drop', function (e) { e.preventDefault(); card.classList.remove('tw-drop'); twReadDrop(e.dataTransfer).then(function (list) { twVaultPutFiles(vid, 'certs', list.map(function (x) { return x; })); }); });
      }
    });
    if (window.__twVaultQ) { var si = document.querySelector('#tw-vault-tools input'); if (si && !si.value) si.value = window.__twVaultQ; twVaultSearch(window.__twVaultQ); }
    twVaultCount();
    return r;
  };
})();
/* menu badge: every document in the Vault, not only the general uploads */
function twVaultCount() {
  var n = (DB.vaultDocs || []).filter(Boolean).length + (DB.vaultFolders || []).reduce(function (s, f) { return s + ((f && f.files) || []).length; }, 0);
  (DB.certs || []).forEach(function (c) { if (c && c.fileData) n += twCertFiles(c).length; });
  (DB.vessels || []).forEach(function (v) { var md = (v && v.mandatoryDocs) || {}; Object.keys(md).forEach(function (k) { if (md[k] && md[k].data && !md[k].bypassed) n++; }); });
  var nb = document.getElementById('nb-vault'); if (nb && nb.textContent !== String(n)) nb.textContent = n;
  return n;
}
window.twVaultCount = twVaultCount;
setInterval(twVaultCount, 4000);
(function () { if (typeof updateVaultBadge === 'function') { var u = updateVaultBadge; updateVaultBadge = window.updateVaultBadge = function () { var r = u.apply(this, arguments); twVaultCount(); return r; }; } })();
/* Recycle Bin: put deleted Vault files back where they were */
(function () {
  if (typeof restoreFromTrash !== 'function') return; var o = restoreFromTrash;
  restoreFromTrash = window.restoreFromTrash = function (trashId) {
    var list = DB.recentDeletions || [], t = list.filter(function (x) { return x && x.trashId === trashId; })[0];
    if (t && (t.col === 'vaultFiles' || t.col === 'vesselDocs')) {
      var it = t.item || {};
      if (t.col === 'vaultFiles') { var F = (DB.vaultFolders || []).filter(function (f) { return f && f.id === it.folder; })[0] || twVaultFolderByName(it.vessel, 'RESTORED FILES'); F.files = (F.files || []).concat([it.file]); }
      else { var v = (DB.vessels || []).filter(function (x) { return x && x.id === it.vessel; })[0]; if (v) { v.mandatoryDocs = v.mandatoryDocs || {}; v.mandatoryDocs[it.cat] = it.doc; } }
      list.splice(list.indexOf(t), 1); saveDB(); toast('Restored to the Document Vault ✓', 'var(--ok)'); try { if (typeof renderRecycleBin === 'function') renderRecycleBin(); } catch (e) {} try { showPage((document.querySelector('.page.on') || {}).id.slice(2)); } catch (e) {}
      return;
    }
    return o.apply(this, arguments);
  };
})();
(function () { if (typeof updateVaultSummaryCounts === 'function') { var u = updateVaultSummaryCounts; updateVaultSummaryCounts = window.updateVaultSummaryCounts = function () { var r = u.apply(this, arguments); twVaultCount(); return r; }; } if (typeof renderVault === 'function') { var rv = renderVault; renderVault = window.renderVault = function () { var r = rv.apply(this, arguments); twVaultCount(); return r; }; } })();
