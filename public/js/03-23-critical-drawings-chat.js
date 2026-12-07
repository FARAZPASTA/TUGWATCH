/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.16.0 — critical licences, Drawings folder, chat minimise
   • Critical licences: Harbour Craft Licence, Cargo Boat Licence, GTL, CSR, Call Sign,
     ITC and Mobile Station Licence get their own folders (with icons and the ! sign when
     missing), for every vessel. Each can have an expiry or none. A folder can be marked
     "Not applicable" for a vessel. Master / Fleet Admin can add, rename or remove items.
   • "📋 Critical list" shows every vessel against every certificate and licence at a glance.
   • Every vessel gets a DRAWINGS folder automatically (new and existing vessels).
   • Chat window can be minimised to a small bar.
   ═══════════════════════════════════════════════════════════════════════ */
var TW_CRIT_DEFAULT = [
  { key: 'crit-hcl', icon: '🚤', name: 'Harbour Craft Licence' },
  { key: 'crit-cbl', icon: '📦', name: 'Cargo Boat Licence' },
  { key: 'crit-gtl', icon: '🧾', name: 'GTL' },
  { key: 'crit-csr', icon: '📑', name: 'CSR (Continuous Synopsis Record)' },
  { key: 'crit-callsign', icon: '📡', name: 'Call Sign' },
  { key: 'crit-itc', icon: '📏', name: 'ITC' },
  { key: 'crit-msl', icon: '📻', name: 'Mobile Station Licence' }
];
var TW_CRIT_MATCH = {
  'crit-hcl': /HARBOU?R\s*CRAFT/, 'crit-cbl': /CARGO\s*BOAT/, 'crit-gtl': /\bGTL\b/, 'crit-csr': /\bCSR\b|CONTINUOUS\s*SYNOPSIS/,
  'crit-callsign': /CALL\s*SIGN/, 'crit-itc': /\bITC\b|TONNAGE\s*CERT/, 'crit-msl': /MOBILE\s*STATION|SHIP\s*STATION|RADIO\s*(STATION\s*)?LICEN/
};
function twCritList() {
  var mc = DB.masterConfig = DB.masterConfig || {};
  var l = Array.isArray(mc.critCats) ? mc.critCats.filter(function (c) { return c && c.key && c.name; }) : null;
  return l && l.length ? l : TW_CRIT_DEFAULT;
}
function twIsCrit(cat) { return String(cat || '').indexOf('crit-') === 0; }
function twCritNA(v, key) { return !!(v && v.critNA && v.critNA[key]); }

/* put the current list into every folder list the app uses */
function twCritApply() {
  var list = twCritList();
  var strip = function (arr, keyOf) { for (var i = arr.length - 1; i >= 0; i--) if (twIsCrit(keyOf(arr[i]))) arr.splice(i, 1); };
  if (typeof TVX_FOLDERS !== 'undefined') {
    strip(TVX_FOLDERS, function (f) { return f[0]; });
    var at = TVX_FOLDERS.map(function (f) { return f[0]; }).indexOf('pi') + 1 || TVX_FOLDERS.length;
    [].splice.apply(TVX_FOLDERS, [at, 0].concat(list.map(function (c) { return [c.key, c.icon || '📄', c.name, 1]; })));
  }
  if (typeof TW_FIXED_CATS !== 'undefined') { strip(TW_FIXED_CATS, function (k) { return k; }); list.forEach(function (c) { TW_FIXED_CATS.push(c.key); }); }
  if (typeof TW_VAULT_FOLDERS !== 'undefined') {
    strip(TW_VAULT_FOLDERS, function (f) { return f[0]; });
    var at2 = TW_VAULT_FOLDERS.map(function (f) { return f[0]; }).indexOf('pi') + 1 || TW_VAULT_FOLDERS.length;
    [].splice.apply(TW_VAULT_FOLDERS, [at2, 0].concat(list.map(function (c) { return [c.key, '⭐ ' + c.name]; })));
  }
  if (typeof TW_DATED_CATS !== 'undefined') { Object.keys(TW_DATED_CATS).forEach(function (k) { if (twIsCrit(k)) delete TW_DATED_CATS[k]; }); list.forEach(function (c) { TW_DATED_CATS[c.key] = c.name; }); }
}
window.twCritApply = twCritApply;
twCritApply();

/* certificates named like a licence go to its folder automatically */
(function () {
  var o = twCertFolderOf;
  twCertFolderOf = window.twCertFolderOf = function (name, c) {
    if (c && c.folder && c.folder !== 'auto') return c.folder;
    var n = String(name || '').toUpperCase(), keys = twCritList().map(function (x) { return x.key; });
    for (var i = 0; i < keys.length; i++) { var re = TW_CRIT_MATCH[keys[i]]; if (re && re.test(n)) return keys[i]; }
    return o.apply(this, arguments);
  };
})();

/* move / copy targets list the new folders with their names */
twFolderTargets = window.twFolderTargets = function () {
  var names = {}; TVX_FOLDERS.forEach(function (f) { names[f[0]] = f[2]; });
  return (DB.vessels || []).filter(Boolean).map(function (v) {
    return '<optgroup label="🚢 ' + twEsc(v.name) + '">' + TW_FIXED_CATS.map(function (c) { return '<option value="' + v.id + '|' + c + '">' + twEsc(names[c] || c) + '</option>'; }).join('')
      + (DB.vaultFolders || []).filter(function (f) { return f && f.vessel === v.id; }).map(function (f) { return '<option value="' + v.id + '|custom-' + twEsc(f.id) + '">📁 ' + twEsc((typeof twVFPath === 'function' ? twVFPath(f.id).map(function (x) { return x.name; }).join(' › ') : f.name)) + '</option>'; }).join('') + '</optgroup>';
  }).join('');
};

/* status of one folder for one vessel */
function twFolderStatus(v, cat) {
  if (twIsCrit(cat) && twCritNA(v, cat)) return { s: 'na' };
  var items = (typeof tvxItems === 'function' ? tvxItems(v.id, cat) : []).filter(function (it) { return !it.extra; });
  if (!items.length) return { s: 'miss' };
  var dated = items.filter(function (it) { return it.expiry; }).sort(function (a, b) { return a.expiry < b.expiry ? 1 : -1; });
  if (!dated.length) return { s: 'noexp', n: items.length };
  var d = dated[0].expiry, days = Math.round((new Date(d) - new Date(today())) / 864e5);
  return { s: days < 0 ? 'bad' : days <= 30 ? 'soon' : 'ok', d: d, days: days, n: items.length };
}

/* explorer: section title, N/A badges, Not-applicable button, Critical list button */
(function () {
  var st = document.createElement('style');
  st.textContent = '.tvx-f .ct.na{background:#e5e7eb!important;color:#6b7280!important;font-size:9px!important}.tvx-f.tvx-na .nm{color:var(--t3);text-decoration:line-through}'
    + '#tw-crit .cm{width:100%;border-collapse:separate;border-spacing:0;font-size:12px}#tw-crit .cm th{position:sticky;top:0;background:var(--bg1,#fff);z-index:1;padding:8px 6px;font-size:10.5px;color:var(--t3);text-align:center;border-bottom:1px solid var(--b2);vertical-align:bottom}'
    + '#tw-crit .cm th .i{display:block;font-size:18px;margin-bottom:3px}#tw-crit .cm td{padding:6px;border-bottom:1px solid var(--b1);text-align:center}#tw-crit .cm td.vn{text-align:left;font-weight:800;white-space:nowrap;position:sticky;left:0;background:var(--bg1,#fff)}'
    + '#tw-crit .c{display:inline-flex;flex-direction:column;align-items:center;min-width:66px;padding:4px 6px;border-radius:8px;cursor:pointer;font-weight:700;line-height:1.2}#tw-crit .c small{font-weight:600;font-size:10px;opacity:.85}'
    + '#tw-crit .c.ok{background:#dcfce7;color:#166534}#tw-crit .c.soon{background:#ffedd5;color:#9a3412}#tw-crit .c.bad{background:#fee2e2;color:#991b1b}#tw-crit .c.miss{background:#fff1f2;color:#e11d48;border:1px dashed #fda4af}#tw-crit .c.noexp{background:#e0f2fe;color:#075985}#tw-crit .c.na{background:#f3f4f6;color:#9ca3af}'
    + '#tw-crit .lg{display:flex;gap:10px;flex-wrap:wrap;font-size:11px;color:var(--t3);margin:8px 0}#tw-crit .lg span{display:inline-flex;gap:4px;align-items:center}';
  document.head.appendChild(st);
  var o = tvxRender;
  tvxRender = window.tvxRender = function () {
    o.apply(this, arguments);
    var host = document.getElementById('vault-content'), X = window.__tvx; if (!host || !X || !X.v) return;
    var v = (DB.vessels || []).filter(function (x) { return x && x.id === X.v; })[0]; if (!v) return;
    var first = host.querySelector('.tvx-f[data-cat^="crit-"]');
    if (first && !host.querySelector('.tvx-sec-crit')) first.insertAdjacentHTML('beforebegin', '<div class="tvx-sec tvx-sec-crit">Critical licences</div>');
    host.querySelectorAll('.tvx-f[data-cat^="crit-"]').forEach(function (el) {
      if (!twCritNA(v, el.getAttribute('data-cat'))) return;
      el.classList.add('tvx-na'); var ct = el.querySelector('.ct'); if (ct) { ct.className = 'ct na'; ct.textContent = 'N/A'; ct.title = 'Not applicable to this vessel'; }
    });
    var top = host.querySelector('.tvx-top');
    if (top && !top.querySelector('.tvx-crit-btn')) {
      var nb = top.querySelector('[onclick^="tvxNewFolder"]');
      var b = '<button class="tvx-btn tvx-crit-btn" onclick="twCritOverview()" title="All vessels against all certificates and licences">📋 Critical list</button>';
      if (nb) nb.insertAdjacentHTML('beforebegin', b); else top.insertAdjacentHTML('beforeend', b);
    }
    var cat = X.f[X.v], hd = host.querySelector('#tvx-main .tvx-hd');
    if (!X.q && twIsCrit(cat) && hd && !hd.querySelector('.tvx-na-btn')) {
      var na = twCritNA(v, cat);
      hd.insertAdjacentHTML('beforeend', '<button class="tvx-btn tvx-na-btn" onclick="twCritToggleNA(\'' + v.id + '\',\'' + cat + '\')" title="' + (na ? 'Show the ! sign again when this is missing' : 'This vessel does not need this licence') + '">' + (na ? '↩ Applicable' : '🚫 Not applicable') + '</button>');
      if (na) { var m = host.querySelector('#tvx-main .tvx-empty b'); if (m) m.textContent = 'Marked not applicable for ' + v.name; }
    }
  };
})();
function twCritToggleNA(vid, key) {
  var v = (DB.vessels || []).filter(function (x) { return x && x.id === vid; })[0]; if (!v) return;
  v.critNA = v.critNA || {}; if (v.critNA[key]) delete v.critNA[key]; else v.critNA[key] = true;
  saveDB(); tvxRender(); var o = document.getElementById('tw-crit'); if (o) twCritOverview();
}

/* everything at a glance */
function twCritOverview() {
  var old = document.getElementById('tw-crit'); if (old) old.remove();
  var cols = TVX_FOLDERS.filter(function (f) { return f[3]; }); /* the ones that must exist */
  var vs = (typeof tvxVessels === 'function' ? tvxVessels() : DB.vessels || []).filter(Boolean);
  var lab = { ok: '✓', soon: '⏳', bad: '✕ Expired', miss: '!', noexp: '✓', na: 'N/A' };
  var issues = 0;
  var rows = vs.map(function (v) {
    return '<tr><td class="vn">🚢 ' + twEsc(v.name) + '</td>' + cols.map(function (f) {
      var s = twFolderStatus(v, f[0]); if (s.s === 'miss' || s.s === 'bad' || s.s === 'soon') issues++;
      var sub = s.s === 'ok' || s.s === 'soon' || s.s === 'bad' ? fmtDate(s.d) : s.s === 'noexp' ? 'No expiry' : s.s === 'miss' ? 'Missing' : '';
      return '<td><span class="c ' + s.s + '" title="' + twEsc(f[2]) + (s.days != null ? ' · ' + (s.days < 0 ? 'expired ' + (-s.days) + ' days ago' : s.days + ' days left') : '') + '" onclick="twCritGo(\'' + v.id + '\',\'' + f[0] + '\')">' + lab[s.s] + (sub ? '<small>' + sub + '</small>' : '') + '</span></td>';
    }).join('') + '</tr>';
  }).join('');
  var canManage = window.CU && /master|admin/i.test(String(CU.role || ''));
  var m = document.createElement('div'); m.id = 'tw-crit'; m.className = 'overlay on'; m.style.zIndex = 10060;
  m.innerHTML = '<div class="modal" style="max-width:min(1200px,98vw);width:98vw;max-height:92vh;display:flex;flex-direction:column">'
    + '<div style="display:flex;align-items:center;gap:8px"><div class="modal-title" style="flex:1;margin:0">📋 Critical certificates & licences</div>'
    + (canManage ? '<button class="btn btn-outline btn-sm" onclick="twCritManage()">⚙ Manage list</button>' : '')
    + '<button class="btn btn-outline btn-sm" onclick="twCritExport()">⬇ Excel</button><button class="btn btn-ghost btn-sm" onclick="document.getElementById(\'tw-crit\').remove()">✕</button></div>'
    + '<div class="lg"><span><b class="c ok" style="min-width:0;padding:1px 6px">✓</b>Valid</span><span><b class="c soon" style="min-width:0;padding:1px 6px">⏳</b>Expires within 30 days</span><span><b class="c bad" style="min-width:0;padding:1px 6px">✕</b>Expired</span><span><b class="c noexp" style="min-width:0;padding:1px 6px">✓</b>No expiry</span><span><b class="c miss" style="min-width:0;padding:1px 6px">!</b>Missing</span><span><b class="c na" style="min-width:0;padding:1px 6px">N/A</b>Not applicable</span><span style="margin-left:auto;font-weight:700;color:' + (issues ? '#dc2626' : '#16a34a') + '">' + (issues ? issues + ' need attention' : 'All in order') + '</span></div>'
    + '<div style="overflow:auto;flex:1;min-height:0;border:1px solid var(--b1);border-radius:10px"><table class="cm"><thead><tr><th style="text-align:left;left:0;z-index:2">Vessel</th>' + cols.map(function (f) { return '<th><span class="i">' + f[1] + '</span>' + twEsc(f[2]) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows + '</tbody></table></div>'
    + '<div style="font-size:11px;color:var(--t3);margin-top:8px">Click any box to open that folder. Missing licences that a vessel does not need can be marked “Not applicable” inside the folder.</div></div>';
  document.body.appendChild(m);
  m.addEventListener('click', function (e) { if (e.target === m) m.remove(); });
}
function twCritGo(vid, cat) {
  var o = document.getElementById('tw-crit'); if (o) o.remove();
  if (!document.querySelector('#p-vault.on')) showPage('vault');
  setTimeout(function () { window.__tvx.v = vid; window.__tvx.q = ''; window.__tvx.f[vid] = cat; tvxRender(); var t = document.querySelector('.tvx'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 150);
}
function twCritExport() {
  var cols = TVX_FOLDERS.filter(function (f) { return f[3]; }), vs = (DB.vessels || []).filter(Boolean);
  var txt = { ok: 'Valid', soon: 'Expiring', bad: 'EXPIRED', miss: 'MISSING', noexp: 'No expiry', na: 'N/A' };
  var esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
  var html = '<table border="1"><tr><th>Vessel</th>' + cols.map(function (f) { return '<th>' + esc(f[2]) + '</th>'; }).join('') + '</tr>'
    + vs.map(function (v) { return '<tr><td>' + esc(v.name) + '</td>' + cols.map(function (f) { var s = twFolderStatus(v, f[0]); return '<td>' + txt[s.s] + (s.d ? ' — ' + fmtDate(s.d) : '') + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
  var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + html], { type: 'application/vnd.ms-excel' })); a.download = 'Critical certificates ' + today() + '.xls'; document.body.appendChild(a); a.click(); a.remove();
}
function twCritManage() {
  var old = document.getElementById('tw-critm'); if (old) old.remove();
  var list = twCritList().map(function (c) { return { key: c.key, icon: c.icon, name: c.name }; });
  var m = document.createElement('div'); m.id = 'tw-critm'; m.className = 'overlay on'; m.style.zIndex = 10065;
  var paint = function () {
    m.innerHTML = '<div class="modal" style="max-width:520px"><div class="modal-title">⚙ Critical licences list</div><div class="modal-sub">These folders appear for every vessel, with the ! sign when missing.</div>'
      + list.map(function (c, i) { return '<div style="display:flex;gap:6px;margin-bottom:6px"><input class="fi" style="width:58px;text-align:center" data-i="' + i + '" data-f="icon" value="' + twEsc(c.icon || '') + '"><input class="fi" style="flex:1" data-i="' + i + '" data-f="name" value="' + twEsc(c.name) + '"><button class="btn btn-ghost btn-sm" title="Remove" data-del="' + i + '">🗑</button></div>'; }).join('')
      + '<button class="btn btn-outline btn-sm" id="tw-critm-add">＋ Add licence / certificate</button>'
      + '<div style="font-size:11px;color:var(--t3);margin-top:8px">Removing an item only hides the folder; files already in it are kept and come back if you add it again with the same name.</div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" id="tw-critm-x">Cancel</button><button class="btn btn-primary" id="tw-critm-ok">Save</button></div></div>';
    m.querySelectorAll('input[data-i]').forEach(function (inp) { inp.oninput = function () { list[+inp.getAttribute('data-i')][inp.getAttribute('data-f')] = inp.value; }; });
    m.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { list.splice(+b.getAttribute('data-del'), 1); paint(); }; });
    m.querySelector('#tw-critm-add').onclick = function () { list.push({ key: '', icon: '📄', name: '' }); paint(); var ins = m.querySelectorAll('input[data-f=name]'); if (ins.length) ins[ins.length - 1].focus(); };
    m.querySelector('#tw-critm-x').onclick = function () { m.remove(); };
    m.querySelector('#tw-critm-ok').onclick = function () {
      var out = [], seen = {};
      list.forEach(function (c) {
        var name = String(c.name || '').trim(); if (!name) return;
        var key = c.key || ('crit-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30));
        if (seen[key]) return; seen[key] = 1; out.push({ key: key, icon: String(c.icon || '📄').trim() || '📄', name: name });
      });
      DB.masterConfig = DB.masterConfig || {}; DB.masterConfig.critCats = out; saveDB(); twCritApply();
      audit('Critical licences list updated (' + out.length + ' items)', 'var(--accent)');
      m.remove(); try { tvxRender(); } catch (e) {} if (document.getElementById('tw-crit')) twCritOverview(); toast('Saved ✓', 'var(--ok)');
    };
  };
  paint(); document.body.appendChild(m);
}
Object.assign(window, { twCritOverview: twCritOverview, twCritGo: twCritGo, twCritExport: twCritExport, twCritManage: twCritManage, twCritToggleNA: twCritToggleNA, twFolderStatus: twFolderStatus, twCritList: twCritList });
/* the list can change on another computer */
setInterval(function () { var sig = JSON.stringify(twCritList()); if (sig !== window.__twCritSig) { window.__twCritSig = sig; twCritApply(); } }, 5000);
window.__twCritSig = JSON.stringify(twCritList());

/* ───────── Drawings folder for every vessel ───────── */
function twEnsureDrawings() {
  if (!window.CU || !/master|admin/.test(CU.role) || typeof twVFChild !== 'function') return;   /* one kind of user only, so two devices never both make one */
  var changed = false;
  (DB.vessels || []).forEach(function (v) {
    if (!v || !v.id || v._dwg) return; /* only once per vessel, so a deleted folder stays deleted */
    twVFChild(v.id, '', 'DRAWINGS'); v._dwg = 1; changed = true;
  });
  if (changed) { saveDB(); try { if (document.querySelector('#p-vault.on')) tvxRender(); } catch (e) {} }
}
window.twEnsureDrawings = twEnsureDrawings;
setTimeout(twEnsureDrawings, 6000);
setInterval(twEnsureDrawings, 15000);

/* ───────── chat: minimise ───────── */
(function () {
  var st = document.createElement('style');
  st.textContent = '#tw-chat-panel.min{height:auto!important;min-height:0!important;width:280px!important}#tw-chat-panel.min #p-chat{display:none!important}#tw-chat-panel.min .tw-cp-hdr{cursor:pointer}'
    + '#tw-chat-panel .tw-cp-unread{background:#ef4444;color:#fff;border-radius:10px;font-size:11px;padding:1px 7px;display:none}#tw-chat-panel.min .tw-cp-unread.on{display:inline-block}'
    + '@media(max-width:768px){#tw-chat-panel.min{left:auto!important;right:12px!important;width:220px!important;height:auto!important;bottom:calc(74px + env(safe-area-inset-bottom))!important;border-radius:14px!important}}';
  document.head.appendChild(st);
  var addBtn = function () {
    var p = document.getElementById('tw-chat-panel'), h = p && p.querySelector('.tw-cp-hdr'); if (!h || h.querySelector('.tw-cp-min')) return;
    var full = h.querySelector('[onclick="twChatFull()"]');
    var b = document.createElement('button'); b.className = 'tw-cp-min'; b.title = 'Minimise'; b.textContent = '—';
    b.onclick = function (e) { e.stopPropagation(); twChatMin(); };
    h.insertBefore(b, full || h.lastChild);
    var u = document.createElement('span'); u.className = 'tw-cp-unread'; h.insertBefore(u, b);
    h.addEventListener('click', function (e) { if (p.classList.contains('min') && e.target.tagName !== 'BUTTON') twChatMin(false); });
  };
  var o = twChatPanel;
  twChatPanel = window.twChatPanel = function () { var p = o.apply(this, arguments); addBtn(); return p; };
  var oo = twChatOpen;
  twChatOpen = window.twChatOpen = function () {
    var p = document.getElementById('tw-chat-panel');
    if (p && p.classList.contains('on') && p.classList.contains('min')) return twChatMin(false); /* 💬 brings a minimised chat back */
    return oo.apply(this, arguments);
  };
  var oc = twChatClose;
  twChatClose = window.twChatClose = function () { var p = document.getElementById('tw-chat-panel'); if (p) p.classList.remove('min'); return oc.apply(this, arguments); };
  /* unread count on the minimised bar */
  setInterval(function () {
    var p = document.getElementById('tw-chat-panel'); if (!p || !p.classList.contains('min') || !window.CU) return;
    var me = typeof twMe === 'function' ? twMe() : '', n = 0;
    (typeof twChatList === 'function' ? twChatList() : []).forEach(function (m) { if (m && m.from !== me && !(m.rd && m.rd[me]) && (typeof twChatIsMember !== 'function' || twChatIsMember(m.conv))) n++; });
    var u = p.querySelector('.tw-cp-unread'); if (u) { u.textContent = n; u.classList.toggle('on', n > 0); }
  }, 3000);
})();
function twChatMin(force) {
  var p = twChatPanel(); var on = force === undefined ? !p.classList.contains('min') : !!force;
  p.classList.toggle('min', on); p.classList.add('on'); window.__twChatOpen = true;
  var b = p.querySelector('.tw-cp-min'); if (b) { b.textContent = on ? '▴' : '—'; b.title = on ? 'Open' : 'Minimise'; }
  if (!on) { try { renderChatPage(); } catch (e) {} setTimeout(function () { var i = document.getElementById('tw-chat-input'); if (i) i.focus(); }, 50); }
}
window.twChatMin = twChatMin;
