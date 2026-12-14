/* ═══════════════════════════════════════════════════════════════════════
   9.58 — Chat: delete messages, @mentions
   • 🗑 on a message: the sender can delete their own; Master / Admins can
     delete any message, in Everyone, Admins and private chats. The message
     becomes "🚫 Message deleted" for everyone (who and when is kept in the
     Audit Log), pictures included.
   • Type @ in the message box: a list of people appears (name, username,
     online first); ↑ ↓ Enter / Tab or click to pick. @NAME is highlighted in
     the message; the person tagged gets a 🔔 pop-up and the chat badge.
     @everyone tags all.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function me() { return typeof twMe === 'function' ? twMe() : ''; }
  function isBoss() { return typeof twIsBoss === 'function' && twIsBoss(); }
  function people() {
    var L = (typeof twAccounts === 'function' ? twAccounts() : []).map(function (a) { return { u: String(a.username).toUpperCase(), name: a.name || a.username, role: a.role }; });
    var mU = String((window.CU && (CU.username || CU.name)) || '').toUpperCase();
    if (mU && !L.some(function (x) { return x.u === mU; })) L.push({ u: mU, name: CU.name || mU, role: CU.role });
    var master = (DB.masterName || (DB.masterConfig && DB.masterConfig.masterName)); if (master && !L.some(function (x) { return x.role === 'master'; })) L.push({ u: String(DB.masterUsername || master).toUpperCase(), name: master, role: 'master' });
    return L;
  }
  function online(u) { try { var p = DB.presence || {}; return p[u] && Date.now() - (p[u].at || p[u].ts || 0) < 120000; } catch (e) { return false; } }

  /* ───────────── delete ───────────── */
  function msgs() { return typeof twChatList === 'function' ? twChatList() : (DB.chatMessages || []); }
  window.twChatDel = function (id) {
    var m = msgs().filter(function (x) { return x && x.id === id; })[0]; if (!m) return;
    if (!(m.from === me() || isBoss())) { uiAlert('You can delete only your own messages.'); return; }
    var go = function () {
      var what = String(m.text || '').slice(0, 60) || (m.images && m.images.length ? m.images.length + ' picture(s)' : m.file ? m.file.name : '');
      m.deleted = true; m.delBy = me(); m.delAt = new Date().toISOString(); m.text = ''; m.file = null; m.images = []; m.mentions = [];
      saveDB();
      try { audit('Chat message deleted in ' + (typeof twConvName === 'function' ? twConvName(m.conv) : m.conv) + ' (from ' + (m.fromName || m.from) + '): "' + what + '"', 'var(--warn)'); } catch (e) {}
      try { renderChatPage(); } catch (e) {}
    };
    if (typeof uiConfirm === 'function') uiConfirm('Delete this message for everyone?', go); else if (confirm('Delete this message for everyone?')) go();
  };

  /* ───────────── mentions in a text ───────────── */
  function mentionsIn(text) {
    var P = people(), out = [];
    String(text || '').replace(/@([A-Za-z0-9_.\-]+)/g, function (_, w) {
      var W = w.toUpperCase().replace(/[.\-]+$/, '');
      if (W === 'EVERYONE' || W === 'ALL') { out.push('@EVERYONE'); return _; }
      var p = P.filter(function (x) { return x.u === W || String(x.name).toUpperCase().replace(/\s+/g, '') === W; })[0];
      if (p && out.indexOf(p.u) < 0) out.push(p.u);
      return _;
    });
    return out;
  }
  window.twChatMentions = mentionsIn;
  /* store who was tagged when a message is sent (works for text and pictures) */
  setInterval(function () {
    var L = msgs(), ch = false;
    L.forEach(function (m) { if (!m || m.deleted || m.mentions || m.from !== me() || !m.text || String(m.text).indexOf('@') < 0) return; m.mentions = mentionsIn(m.text); ch = true; });
    if (ch) saveDB();
  }, 1500);

  /* ───────────── draw: 🗑 buttons, deleted messages, highlighted tags ───────────── */
  function decorate() {
    var cur = window.__twChatConv || 'ALL';
    var L = msgs().filter(function (m) { return m && m.conv === cur; }).sort(function (a, b) { return String(a.ts).localeCompare(String(b.ts)); });
    var els = document.querySelectorAll('#tw-chat-msgs .tw-msg'); if (els.length !== L.length) return;
    var P = people(), names = {}; P.forEach(function (p) { names[p.u] = p.name; });
    L.forEach(function (m, i) {
      var el = els[i]; if (el.getAttribute('data-twd')) return; el.setAttribute('data-twd', '1'); el.style.position = 'relative';
      if (m.deleted) {
        var sm = el.querySelector('small'), keep = sm ? sm.outerHTML : '';
        el.innerHTML = keep + '<div style="font-style:italic;opacity:.65">🚫 Message deleted' + (m.delBy && m.delBy !== m.from ? ' by ' + E(names[m.delBy] || m.delBy) : '') + '</div>';
        return;
      }
      /* highlight @tags in the text nodes */
      var tagged = (m.mentions || mentionsIn(m.text)).indexOf(me()) >= 0 || (m.mentions || []).indexOf('@EVERYONE') >= 0;
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), nodes = [];
      while (walker.nextNode()) { var t = walker.currentNode; if (t.parentNode && t.parentNode.tagName !== 'SMALL' && !t.parentNode.closest('small') && /@\w/.test(t.textContent)) nodes.push(t); }
      nodes.forEach(function (t) {
        var span = document.createElement('span');
        span.innerHTML = E(t.textContent).replace(/@([A-Za-z0-9_.\-]+)/g, function (all, w) {
          var W = w.toUpperCase().replace(/[.\-]+$/, ''), ok = W === 'EVERYONE' || W === 'ALL' || P.some(function (x) { return x.u === W || String(x.name).toUpperCase().replace(/\s+/g, '') === W; });
          return ok ? '<b class="tw-tag' + (W === me() || W === 'EVERYONE' || W === 'ALL' ? ' me' : '') + '">@' + E(names[W] || w) + '</b>' : all;
        });
        t.parentNode.replaceChild(span, t);
      });
      if (tagged && m.from !== me()) el.classList.add('tw-tagged');
      if (m.from === me() || isBoss()) {
        var b = document.createElement('button'); b.className = 'tw-cdel'; b.title = 'Delete message'; b.textContent = '🗑';
        b.onclick = function (e) { e.stopPropagation(); twChatDel(m.id); };
        el.appendChild(b);
      }
    });
  }
  var st = document.createElement('style');
  st.textContent = '.tw-cdel{position:absolute;top:2px;right:2px;border:0;background:rgba(255,255,255,.9);border-radius:8px;font-size:12px;padding:1px 5px;cursor:pointer;opacity:0;transition:opacity .15s}'
    + '.tw-msg:hover .tw-cdel,.tw-msg:focus-within .tw-cdel{opacity:1}@media (hover:none){.tw-cdel{opacity:.7}}'
    + '.tw-tag{background:rgba(24,119,242,.14);color:#1d4ed8;border-radius:5px;padding:0 3px}.tw-msg.me .tw-tag{background:rgba(255,255,255,.25);color:#fff}.tw-tag.me{background:#fde68a;color:#92400e}'
    + '.tw-msg.tw-tagged{box-shadow:0 0 0 2px #fbbf24}'
    + '#tw-at{position:fixed;z-index:10100;background:var(--s1,#fff);border:1px solid var(--b1,#e5e7eb);border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.18);min-width:220px;max-height:240px;overflow:auto;font-size:13px}'
    + '#tw-at div{padding:7px 10px;cursor:pointer;display:flex;gap:8px;align-items:center}#tw-at div.on,#tw-at div:hover{background:rgba(24,119,242,.1)}#tw-at small{color:var(--t3)}';
  document.head.appendChild(st);
  if (typeof renderChatPage === 'function') {
    var oR = renderChatPage;
    renderChatPage = window.renderChatPage = function () { var r = oR.apply(this, arguments); try { decorate(); } catch (e) { console.warn('chat tags', e); } return r; };
  }
  /* the Excel export shows deleted messages as such */
  if (typeof twChatExcel === 'function') {
    var oX = twChatExcel;
    window.twChatExcel = twChatExcel = function () { var L = msgs(), back = []; L.forEach(function (m) { if (m && m.deleted) { back.push(m); m.text = '[message deleted]'; } }); try { return oX.apply(this, arguments); } finally { back.forEach(function (m) { m.text = ''; }); } };
  }

  /* ───────────── @ picker while typing ───────────── */
  var AT = null;
  function closeAt() { var b = $i('tw-at'); if (b) b.remove(); AT = null; }
  function showAt(inp) {
    var v = inp.value, pos = inp.selectionStart, before = v.slice(0, pos), m = before.match(/(^|\s)@([A-Za-z0-9_.]*)$/);
    if (!m) { closeAt(); return; }
    var q = m[2].toUpperCase(), P = people().filter(function (p) { return p.u !== me(); });
    var L = [{ u: 'EVERYONE', name: 'Everyone in this chat', role: '' }].concat(P).filter(function (p) { return !q || p.u.indexOf(q) === 0 || String(p.name).toUpperCase().indexOf(q) >= 0; })
      .sort(function (a, b) { return (online(b.u) ? 1 : 0) - (online(a.u) ? 1 : 0); }).slice(0, 8);
    if (!L.length) { closeAt(); return; }
    AT = { inp: inp, start: pos - m[2].length - 1, end: pos, list: L, sel: AT && AT.sel < L.length ? AT.sel : 0 };
    var b = $i('tw-at'); if (!b) { b = document.createElement('div'); b.id = 'tw-at'; document.body.appendChild(b); }
    var r = inp.getBoundingClientRect(); b.style.left = Math.max(8, r.left) + 'px'; b.style.bottom = (window.innerHeight - r.top + 6) + 'px'; b.style.top = 'auto';
    b.innerHTML = L.map(function (p, i) { return '<div class="' + (i === AT.sel ? 'on' : '') + '" data-i="' + i + '">' + (p.u === 'EVERYONE' ? '📢' : online(p.u) ? '🟢' : '👤') + ' <span><b>' + E(p.name) + '</b> <small>@' + E(p.u) + (p.role ? ' · ' + E(p.role) : '') + '</small></span></div>'; }).join('');
    [].forEach.call(b.children, function (d) { d.onmousedown = function (e) { e.preventDefault(); AT.sel = +d.getAttribute('data-i'); pick(); }; });
  }
  function pick() {
    if (!AT) return; var p = AT.list[AT.sel], inp = AT.inp, v = inp.value;
    var ins = '@' + p.u + ' ';
    inp.value = v.slice(0, AT.start) + ins + v.slice(AT.end);
    var c = AT.start + ins.length; inp.focus(); inp.setSelectionRange(c, c); closeAt();
  }
  document.addEventListener('input', function (e) { if (e.target && e.target.id === 'tw-chat-input') showAt(e.target); }, true);
  document.addEventListener('keydown', function (e) {
    if (!AT || e.target !== AT.inp) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopImmediatePropagation(); AT.sel = (AT.sel + (e.key === 'ArrowDown' ? 1 : -1) + AT.list.length) % AT.list.length; showAt(AT.inp); }
    else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); pick(); }
    else if (e.key === 'Escape') { e.stopImmediatePropagation(); closeAt(); }
  }, true);
  document.addEventListener('click', function (e) { if (AT && !(e.target.closest && e.target.closest('#tw-at'))) closeAt(); }, true);
  document.addEventListener('focusout', function (e) { if (e.target && e.target.id === 'tw-chat-input') setTimeout(closeAt, 150); }, true);

  /* ───────────── 🔔 you were tagged ───────────── */
  var KEY = function () { return 'tw_tag_seen_' + me(); };
  setInterval(function () {
    if (!window.CU) return;
    var seen = {}; try { seen = JSON.parse(localStorage.getItem(KEY()) || '{}'); } catch (e) {}
    var first = !Object.keys(seen).length, ch = false;
    msgs().forEach(function (m) {
      if (!m || m.deleted || m.from === me() || seen[m.id]) return;
      var t = m.mentions || mentionsIn(m.text);
      if (t.indexOf(me()) < 0 && t.indexOf('@EVERYONE') < 0) return;
      seen[m.id] = 1; ch = true;
      if (first || Date.now() - Date.parse(m.ts) > 86400000) return;   /* no pop-ups for old tags */
      if (typeof twCanSeeConv === 'function' && !twCanSeeConv(m.conv)) return;
      toast('🔔 ' + (m.fromName || m.from) + ' tagged you: ' + String(m.text).slice(0, 70), 'var(--accent)');
    });
    if (ch) try { localStorage.setItem(KEY(), JSON.stringify(seen)); } catch (e) {}
  }, 3000);
})();
