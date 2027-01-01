/* ═══════════════════════════════════════════════════════════════════════
   9.60 — 🖍 Mark for correction (anywhere, like highlighting a PDF)
   • Top bar 🖍 Mark: switch it on, then click any line (one item) or the
     ✚ on a card / table (the whole list) on any page. Write what is wrong,
     choose who should fix it (the person whose name is on the line is
     suggested), optionally also send it in chat with an @tag.
   • The marked line or list stays highlighted in yellow with a 🖍 note
     until it is dealt with: the person fixes it and presses ✅ Fixed (with
     a reply); the one who marked it accepts (closes) or sends it back.
   • 🖍 Corrections list in the top bar: what is waiting for you, what you
     asked others to fix, done items; 🔔 pop-up when something is marked for you.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function me() { return String((window.CU && (CU.username || CU.name)) || '').toUpperCase(); }
  function myName() { return (window.CU && CU.name) || me(); }
  function boss() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin')); }
  function list() { if (!Array.isArray(DB.corrections)) DB.corrections = (DB.corrections && typeof DB.corrections === 'object' ? Object.keys(DB.corrections).map(function (q) { return DB.corrections[q]; }).filter(Boolean) : []); return DB.corrections; }
  function uidX() { return typeof uid === 'function' ? uid() : '_' + Math.random().toString(36).slice(2, 9); }
  function people() {
    var L = (DB.accounts || []).filter(function (a) { return a && a.username; }).map(function (a) { return { u: String(a.username).toUpperCase(), name: a.name || a.username, role: a.role }; });
    if (me() && !L.some(function (x) { return x.u === me(); })) L.push({ u: me(), name: myName(), role: window.CU && CU.role });
    var mN = DB.masterName || (DB.masterConfig && DB.masterConfig.masterName), mU = String(DB.masterUsername || mN || '').toUpperCase();
    if (mU && !L.some(function (x) { return x.u === mU; })) L.push({ u: mU, name: mN || mU, role: 'master' });
    return L;
  }
  function nameOf(u) { var p = people().filter(function (x) { return x.u === u; })[0]; return p ? p.name : (u || '—'); }
  function pageNow() { var p = document.querySelector('.page.on'); return p ? p.id.replace(/^p-/, '') : ''; }
  function pageTitle(p) { try { return (typeof PAGE_TITLES !== 'undefined' && PAGE_TITLES[p]) || p; } catch (e) { return p; } }
  function norm(t) { return String(t || '').replace(/[\u{1F000}-\u{1FAFF}☀-➿️]/gu, '').replace(/\s+/g, ' ').trim().toUpperCase(); }

  /* ───────────── what can be marked, and how to find it again ───────────── */
  var LINE = 'tr, .tw-msg, .tw-os-card, .vcard, .cert-card, .list-item, li';
  var BLOCK = '.data-card, .tw-mpb, .card, .tal-card';
  function selOf(el) { var c = String(el.className || '').split(/\s+/).filter(function (x) { return x && /^[A-Za-z][\w-]*$/.test(x) && !/^tw-crx|^on$|^active$|^open$/.test(x); }); return el.tagName.toLowerCase() + (c.length ? '.' + c.join('.') : ''); }
  /* any line in any list: the element whose siblings look the same (cards, rows, folders, tiles …) */
  function itemFrom(t, pg) {
    for (var el = t; el && el !== pg && el !== document.body; el = el.parentNode) {
      if (el.nodeType !== 1) continue;
      if (el.matches(LINE) && !(el.tagName === 'TR' && !el.querySelector('td'))) return el;
      var p = el.parentNode; if (!p || p === pg) continue;
      var k1 = String(el.className || '').split(/\s+/)[0]; var same = [].filter.call(p.children, function (c) { return c.tagName === el.tagName && String(c.className || '').split(/\s+/)[0] === k1; });
      if (same.length >= 2 && el.offsetHeight >= 22 && el.offsetHeight < 600 && norm(el.textContent).length > 3 && !/^(SPAN|B|I|SMALL|BUTTON|INPUT|SELECT|OPTION|LABEL|A|IMG|SVG|PATH)$/.test(el.tagName)) return el;
    }
    return null;
  }
  window.__twCrxItem = function (t) { return itemFrom(t, document.querySelector('.page.on')); };
  function candidates(pg, a) {
    var extra = []; if (a && a.sel) try { extra = [].slice.call(pg.querySelectorAll(a.sel)); } catch (e) {}
    return [].filter.call(pg.querySelectorAll(LINE + ',' + BLOCK), function () { return true; }).concat(extra).filter(function (el, i, arr) { return arr.indexOf(el) === i; }).filter(function (el) {
      if (el.closest('#tw-crx-bar, .modal, .overlay, #tw-crx')) return false;
      if (el.tagName === 'TR' && (!el.querySelector('td') || el.closest('thead'))) return false;
      return el.offsetParent !== null && norm(el.textContent).length > 2;
    });
  }
  function idsIn(el) {
    var ids = [];
    el.querySelectorAll('[data-id],[data-key]').forEach(function (x) { ids.push(x.getAttribute('data-id') || x.getAttribute('data-key')); });
    if (el.getAttribute('data-id')) ids.push(el.getAttribute('data-id')); if (el.getAttribute('data-key')) ids.push(el.getAttribute('data-key'));
    [el].concat([].slice.call(el.querySelectorAll('[onclick]'))).forEach(function (x) { String(x.getAttribute('onclick') || '').replace(/['"]((?:_|[A-Za-z]{2,4})[A-Za-z0-9_\-]{5,})['"]/g, function (_, id) { if (!/^(mat|vessel|crew|cert|pending|done|All|Open)$/.test(id)) ids.push(id); }); });
    return ids.filter(Boolean).filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(0, 6);
  }
  function anchorOf(el) {
    var t = norm(el.textContent);
    return { kind: el.matches(BLOCK) || el.__crxList ? 'list' : 'item', tag: el.tagName, sel: selOf(el), ids: idsIn(el), fp: t.slice(0, 160), head: norm((el.querySelector('b,strong,.tw-os-name,td') || el).textContent).slice(0, 60) };
  }
  function score(el, a) {
    if (a.sel ? selOf(el) !== a.sel && !(a.kind === 'list' ? el.matches(BLOCK) : el.matches(LINE)) : (a.kind === 'list' ? !el.matches(BLOCK) : el.matches(BLOCK) && el.tagName !== a.tag)) return 0;
    var s = 0, ids = idsIn(el);
    if (a.ids && a.ids.length && ids.some(function (x) { return a.ids.indexOf(x) >= 0; })) s += a.kind === 'list' ? 5 : 10;
    var t = norm(el.textContent);
    if (a.fp && t.slice(0, 160) === a.fp) s += 8; else if (a.fp && t.indexOf(a.fp.slice(0, 50)) === 0) s += 5; else if (a.head && t.indexOf(a.head) >= 0) s += 2;
    if (el.tagName === a.tag) s += 1;
    return s;
  }
  function findEl(c, pg) {
    var best = null, bs = 0;
    candidates(pg, c.anchor).forEach(function (el) { var s = score(el, c.anchor); if (s > bs) { bs = s; best = el; } });
    return bs >= 5 ? best : null;
  }

  /* ───────────── mark mode ───────────── */
  var MODE = false, HOV = null;
  window.twMarkMode = function (on) {
    MODE = on === undefined ? !MODE : !!on;
    document.body.classList.toggle('tw-marking', MODE);
    var bar = $i('tw-crx-bar');
    if (MODE && !bar) { document.body.insertAdjacentHTML('beforeend', '<div id="tw-crx-bar">🖍 <b>Mark for correction</b> — click any line to mark that item · <b>Shift</b>+click or ✚ <i>whole list</i> to mark the whole list. <button onclick="twMarkMode(false)">Done (Esc)</button></div>'); }
    if (!MODE && bar) bar.remove();
    if (!MODE) { unhover(); document.querySelectorAll('.tw-crx-whole').forEach(function (b) { b.remove(); }); }
    else wholeBtns();
    paintBtn();
  };
  function wholeBtns() {
    var pg = document.querySelector('.page.on'); if (!pg) return;
    pg.querySelectorAll(BLOCK).forEach(function (c) {
      if (c.offsetParent === null || c.closest('.modal') || c.querySelector(':scope > .tw-crx-whole') || c.parentNode.closest(BLOCK)) return;
      var b = document.createElement('button'); b.className = 'tw-crx-whole'; b.textContent = '✚ whole list';
      b.onclick = function (e) { e.preventDefault(); e.stopPropagation(); openNew(c); };
      if (getComputedStyle(c).position === 'static') c.style.position = 'relative'; c.appendChild(b);
    });
  }
  setInterval(function () { if (MODE) wholeBtns(); }, 600);
  function unhover() { if (HOV) HOV.classList.remove('tw-crx-hov'); HOV = null; }
  function target(e) {
    var pg = document.querySelector('.page.on'); if (!pg || !pg.contains(e.target)) return null;
    if (e.target.closest('.tw-crx-tag, .tw-crx-whole')) return null;
    var el = itemFrom(e.target, pg);
    if (el && e.shiftKey) { var blk = el.closest(BLOCK) || el.parentNode; if (blk && blk !== pg && pg.contains(blk)) { blk.__crxList = true; return blk; } }
    return el && pg.contains(el) ? el : null;
  }
  window.addEventListener('mouseover', function (e) { if (!MODE) return; var t = target(e); if (t === HOV) return; unhover(); if (t) { HOV = t; t.classList.add('tw-crx-hov'); } }, true);
  window.addEventListener('click', function (e) {
    if (!MODE || e.target.closest('#tw-crx-bar, #tw-crx, .tw-crx-whole, #tw-crx-btn, .sidebar, #sidebar')) return;
    var t = target(e); if (!t) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); unhover(); openNew(t);
  }, true);
  ['mousedown', 'pointerdown', 'mouseup', 'dblclick'].forEach(function (ev) { window.addEventListener(ev, function (e) { if (!MODE || e.target.closest('#tw-crx-bar, #tw-crx, .tw-crx-whole, #tw-crx-btn, .sidebar, #sidebar')) return; if (target(e)) { e.stopPropagation(); e.stopImmediatePropagation(); if (ev !== 'mousedown' && ev !== 'pointerdown') e.preventDefault(); } }, true); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && MODE && !$i('tw-crx')) twMarkMode(false); }, true);

  /* ───────────── new mark ───────────── */
  function suggestTo(el) {
    var P = people().filter(function (p) { return p.u !== me(); });
    var look = function (t) { return P.filter(function (p) { var n = norm(p.name); return (n.length > 2 && t.indexOf(n) >= 0) || t.indexOf(p.u) >= 0; })[0]; };
    var blk = el.closest(BLOCK), hit = look(norm(el.textContent)) || (blk && blk !== el ? look(norm(blk.textContent)) : null);
    return hit ? hit.u : '';
  }
  function modal(html, w) {
    var o = $i('tw-crx'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'tw-crx'; o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:10300;padding:12px';
    o.innerHTML = '<div class="modal" style="max-width:' + (w || 560) + 'px;width:100%;max-height:92vh;overflow:auto;background:var(--s1,#fff);border-radius:16px;padding:20px">' + html + '</div>';
    o.onclick = function (e) { if (e.target === o) o.remove(); }; document.body.appendChild(o); return o;
  }
  function openNew(el) {
    var a = anchorOf(el), page = pageNow(), snip = String(el.innerText || el.textContent).replace(/\s+/g, ' ').trim().slice(0, 220);
    var sug = suggestTo(el), P = people().filter(function (p) { return p.u !== me(); });
    el.classList.add('tw-crx-pick');
    var o = modal('<div style="font-size:18px;font-weight:800;margin-bottom:6px">🖍 Mark for correction</div>'
      + '<div style="font-size:12px;color:var(--t3);margin-bottom:4px">' + E(pageTitle(page)) + ' · ' + (a.kind === 'list' ? 'whole list' : 'one item') + '</div>'
      + '<div style="background:#fef9c3;border-left:4px solid #eab308;border-radius:6px;padding:8px 10px;font-size:12.5px;margin-bottom:10px;max-height:90px;overflow:auto">' + E(snip) + '</div>'
      + '<div class="fg"><label class="fl">What is wrong / what should be corrected? *</label><textarea class="fi" id="crx-note" rows="3" placeholder="e.g. Quantity should be 20 not 2 · wrong vessel · add the part number"></textarea></div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div class="fg" style="margin:0"><label class="fl">Who should correct it</label><select class="fi" id="crx-to"><option value="">— anyone —</option>' + P.map(function (p) { return '<option value="' + E(p.u) + '"' + (p.u === sug ? ' selected' : '') + '>' + E(p.name) + ' (@' + E(p.u) + ')</option>'; }).join('') + '</select></div>'
      + '<div class="fg" style="margin:0"><label class="fl">Priority</label><select class="fi" id="crx-pri"><option>Normal</option><option>Urgent</option><option>Low</option></select></div></div>'
      + '<label style="display:flex;gap:6px;align-items:center;font-size:12.5px;margin-top:8px"><input type="checkbox" id="crx-chat" checked> Also send it in chat (tags the person)</label>'
      + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px"><button class="btn btn-ghost" id="crx-cancel">Cancel</button><button class="btn btn-primary" id="crx-save">🖍 Mark</button></div>');
    var clean = function () { el.classList.remove('tw-crx-pick'); };
    $i('crx-cancel').onclick = function () { o.remove(); clean(); };
    $i('crx-note').focus();
    $i('crx-save').onclick = function () {
      var note = $i('crx-note').value.trim(); if (!note) { $i('crx-note').focus(); return; }
      var c = { id: uidX(), page: page, pageTitle: pageTitle(page), anchor: a, snip: snip, note: note, to: $i('crx-to').value, pri: $i('crx-pri').value, by: me(), byName: myName(), at: new Date().toISOString(), status: 'open', thread: [] };
      list().push(c); saveDB();
      if ($i('crx-chat').checked) {
        try {
          var conv = c.to ? (typeof twConvKey === 'function' ? twConvKey(me(), c.to) : 'ALL') : 'ALL';
          twChatList().push({ id: uidX(), conv: conv, from: me(), fromName: myName(), role: window.CU && CU.role, text: (c.to ? '@' + c.to + ' ' : '') + '🖍 Please correct (' + c.pageTitle + '): ' + note + ' — "' + snip.slice(0, 80) + '"', file: null, ts: new Date().toISOString(), crx: c.id });
          saveDB();
        } catch (e) {}
      }
      try { audit('🖍 Marked for correction in ' + c.pageTitle + (c.to ? ' → ' + nameOf(c.to) : '') + ': ' + note, 'var(--warn)'); } catch (e) {}
      o.remove(); clean(); var pg0 = document.querySelector('.page.on'); if (pg0) pg0.__crxSig = ''; toast('🖍 Marked' + (c.to ? ' — ' + nameOf(c.to) + ' will be told' : ''), 'var(--warn)'); paint(); paintBtn();
    };
  }

  /* ───────────── show marks on the page ───────────── */
  function paint() {
    var pg = document.querySelector('.page.on'); if (!pg) return;
    var page = pg.id.replace(/^p-/, '');
    var want = list().filter(function (c) { return c && c.page === page && c.status !== 'closed'; });
    var sig = page + '|' + want.map(function (c) { return c.id + c.status + c.to + c.note.length; }).join(',');
    if (pg.__crxSig === sig && want.every(function (c) { return c.__found === false || pg.querySelector('.tw-crx-tag[data-cid="' + c.id + '"]'); })) return;
    pg.__crxSig = sig;
    pg.querySelectorAll('.tw-crx-on').forEach(function (el) { el.classList.remove('tw-crx-on', 'tw-crx-fixed'); var b = el.querySelector(':scope > .tw-crx-tag, :scope > td:last-child > .tw-crx-tag'); if (b) b.remove(); });
    pg.querySelectorAll('.tw-crx-tag').forEach(function (b) { b.remove(); });
    list().filter(function (c) { return c && c.page === page && c.status !== 'closed'; }).forEach(function (c) {
      var el = findEl(c, pg); c.__found = !!el; if (!el) return;
      el.classList.add('tw-crx-on'); if (c.status === 'fixed') el.classList.add('tw-crx-fixed');
      var tag = document.createElement('span'); tag.className = 'tw-crx-tag' + (c.status === 'fixed' ? ' fx' : ''); tag.setAttribute('data-cid', c.id);
      tag.textContent = (c.status === 'fixed' ? '✅ ' : '🖍 ') + c.note.slice(0, 60) + (c.note.length > 60 ? '…' : '') + (c.to ? ' → ' + nameOf(c.to) : '');
      tag.title = 'Open this correction'; tag.onclick = function (e) { e.preventDefault(); e.stopPropagation(); twCrxOpen(c.id); };
      var host = el.tagName === 'TR' ? (el.cells[1] || el.cells[0]) : el;
      if (host.tagName !== 'TD' && getComputedStyle(host).position === 'static') host.style.position = 'relative';
      host.appendChild(tag);
    });
  }
  setInterval(function () { try { if (!$i('tw-crx')) paint(); } catch (e) {} }, 1500);

  /* ───────────── one correction: thread, fixed, accept / reopen ───────────── */
  window.twCrxOpen = function (id) {
    var c = list().filter(function (x) { return x && x.id === id; })[0]; if (!c) return;
    var mine = c.to === me() || (!c.to && c.by !== me()), owner = c.by === me() || boss();
    var st = { open: '<span class="chip chip-warn">Open</span>', fixed: '<span class="chip chip-ok">Fixed — waiting for check</span>', closed: '<span class="chip chip-muted">Closed</span>' }[c.status];
    var o = modal('<div style="display:flex;justify-content:space-between;align-items:center"><div style="font-size:18px;font-weight:800">🖍 Correction</div>' + st + '</div>'
      + '<div style="font-size:12px;color:var(--t3);margin:4px 0 8px">' + E(c.pageTitle || c.page) + ' · ' + (c.anchor.kind === 'list' ? 'whole list' : 'one item') + ' · ' + E(c.pri || 'Normal') + ' · marked by <b>' + E(c.byName || c.by) + '</b> ' + E(new Date(c.at).toLocaleString('en-IN')) + (c.to ? ' · for <b>' + E(nameOf(c.to)) + '</b>' : ' · for anyone') + '</div>'
      + '<div style="background:#fef9c3;border-left:4px solid #eab308;border-radius:6px;padding:8px 10px;font-size:12.5px;margin-bottom:8px">' + E(c.snip) + '</div>'
      + '<div style="font-size:14px;margin-bottom:8px">🖍 <b>' + E(c.note) + '</b></div>'
      + (c.thread || []).map(function (t) { return '<div style="border-top:1px solid var(--b1);padding:6px 0;font-size:13px"><b>' + E(t.name || t.by) + '</b> <span style="color:var(--t3);font-size:11px">' + E(new Date(t.at).toLocaleString('en-IN')) + '</span><div>' + E(t.what ? t.what + (t.text ? ' — ' : '') : '') + E(t.text || '') + '</div></div>'; }).join('')
      + (c.status !== 'closed' ? '<div class="fg" style="margin-top:8px"><label class="fl">Reply</label><textarea class="fi" id="crx-reply" rows="2" placeholder="' + (mine ? 'What did you change?' : 'Add a note') + '"></textarea></div>' : '')
      + '<div style="display:flex;justify-content:space-between;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn btn-outline btn-sm" id="crx-go">📍 Show on page</button><div style="display:flex;gap:6px;flex-wrap:wrap">'
      + (c.status !== 'closed' ? '<button class="btn btn-ghost btn-sm" data-a="reply">💬 Reply</button>' : '')
      + (c.status === 'open' && (mine || owner) ? '<button class="btn btn-success btn-sm" data-a="fixed">✅ Fixed</button>' : '')
      + (c.status === 'fixed' && owner ? '<button class="btn btn-warn btn-sm" data-a="reopen">↩ Not yet — send back</button><button class="btn btn-primary btn-sm" data-a="close">✔ Accept & close</button>' : '')
      + (c.status === 'open' && owner ? '<button class="btn btn-ghost btn-sm" data-a="close">Close without fix</button>' : '')
      + (c.status === 'closed' && owner ? '<button class="btn btn-ghost btn-sm" data-a="reopen">↩ Reopen</button>' : '')
      + (owner ? '<button class="btn btn-ghost btn-sm" style="color:var(--err)" data-a="delete">🗑</button>' : '') + '</div></div>', 620);
    $i('crx-go').onclick = function () { o.remove(); twCrxGo(c.id); };
    o.querySelectorAll('[data-a]').forEach(function (b) {
      b.onclick = function () {
        var a = b.getAttribute('data-a'), txt = ($i('crx-reply') || {}).value ? $i('crx-reply').value.trim() : '';
        if (a === 'delete') { if (!confirm('Delete this correction?')) return; var i = list().indexOf(c); if (i >= 0) list().splice(i, 1); }
        else {
          if (a === 'reply' && !txt) { $i('crx-reply').focus(); return; }
          var what = { reply: '', fixed: '✅ Fixed', reopen: '↩ Sent back', close: '✔ Closed' }[a];
          c.thread = (c.thread || []).concat([{ by: me(), name: myName(), at: new Date().toISOString(), what: what, text: txt }]);
          if (a === 'fixed') { c.status = 'fixed'; c.fixedAt = new Date().toISOString(); c.fixedBy = me(); }
          if (a === 'reopen') c.status = 'open';
          if (a === 'close') { c.status = 'closed'; c.closedAt = new Date().toISOString(); }
          c.upd = Date.now();
        }
        saveDB(); try { audit('🖍 Correction ' + (a === 'delete' ? 'deleted' : a) + ' (' + (c.pageTitle || c.page) + '): ' + c.note, 'var(--accent)'); } catch (e) {}
        o.remove(); var pg1 = document.querySelector('.page.on'); if (pg1) pg1.__crxSig = ''; paint(); paintBtn();
      };
    });
  };
  window.twCrxGo = function (id) {
    var c = list().filter(function (x) { return x && x.id === id; })[0]; if (!c) return;
    try { (typeof showPage === 'function' ? showPage : go)(c.page); } catch (e) {}
    var tries = 0, t = setInterval(function () {
      var pg = document.querySelector('.page.on'); var el = pg && findEl(c, pg);
      if (el || ++tries > 12) { clearInterval(t); if (el) { paint(); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('tw-crx-flash'); setTimeout(function () { el.classList.remove('tw-crx-flash'); }, 2200); } else toast('The marked line is not on screen — it may have been changed, moved or deleted. Check filters / tabs on this page.', 'var(--warn)'); }
    }, 350);
  };

  /* ───────────── 🖍 list ───────────── */
  var TAB = 'mine';
  window.twCrxList = function (tab) {
    if (tab) TAB = tab; var L = list().filter(Boolean);
    var groups = { mine: L.filter(function (c) { return c.status !== 'closed' && (c.to === me() || (!c.to && c.by !== me())); }), asked: L.filter(function (c) { return c.status !== 'closed' && c.by === me(); }), all: boss() ? L.filter(function (c) { return c.status !== 'closed'; }) : [], done: L.filter(function (c) { return c.status === 'closed' && (c.by === me() || c.to === me() || boss()); }) };
    var tabs = [['mine', 'For me to fix'], ['asked', 'I asked others'], ['all', 'All open'], ['done', 'Closed']].filter(function (t) { return t[0] !== 'all' || boss(); });
    var rows = groups[TAB].slice().sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
    var o = modal('<div style="display:flex;justify-content:space-between;align-items:center"><div style="font-size:18px;font-weight:800">🖍 Corrections</div><button class="btn btn-primary btn-sm" onclick="document.getElementById(\'tw-crx\').remove();twMarkMode(true)">🖍 Mark something</button></div>'
      + '<div style="display:flex;gap:6px;margin:10px 0;flex-wrap:wrap">' + tabs.map(function (t) { return '<button class="btn btn-sm ' + (TAB === t[0] ? 'btn-primary' : 'btn-outline') + '" onclick="twCrxList(\'' + t[0] + '\')">' + t[1] + ' <b>' + groups[t[0]].length + '</b></button>'; }).join('') + '</div>'
      + (rows.length ? rows.map(function (c) { return '<div style="border:1px solid var(--b1);border-left:4px solid ' + (c.status === 'fixed' ? '#16a34a' : c.status === 'closed' ? '#94a3b8' : c.pri === 'Urgent' ? '#dc2626' : '#eab308') + ';border-radius:10px;padding:8px 10px;margin-bottom:8px;cursor:pointer" onclick="twCrxOpen(\'' + c.id + '\')"><div style="display:flex;justify-content:space-between;gap:8px"><b>' + E(c.note) + '</b><span style="font-size:11px;color:var(--t3);white-space:nowrap">' + E(c.pageTitle || c.page) + '</span></div><div style="font-size:11.5px;color:var(--t3);margin-top:2px">' + E(c.snip.slice(0, 110)) + '</div><div style="font-size:11px;margin-top:3px">' + E(c.byName || c.by) + ' → ' + E(c.to ? nameOf(c.to) : 'anyone') + ' · ' + E(new Date(c.at).toLocaleDateString('en-IN')) + ' · ' + (c.status === 'fixed' ? '✅ fixed, waiting for check' : c.status === 'closed' ? 'closed' : (c.pri === 'Urgent' ? '🔴 urgent' : 'open')) + (c.thread && c.thread.length ? ' · 💬 ' + c.thread.length : '') + '</div></div>'; }).join('') : '<div style="padding:16px;color:var(--t3)">Nothing here.</div>'), 680);
    o.id = 'tw-crx'; o.firstChild.id = 'tw-crx-list';
  };
  function openCount() { return list().filter(function (c) { return c && ((c.status === 'open' && (c.to === me() || (!c.to && c.by !== me()))) || (c.status === 'fixed' && c.by === me())); }).length; }
  function paintBtn() {
    var ap = $i('tw-ap-btn'); var b = $i('tw-crx-btn');
    if (!b && ap) { b = document.createElement('button'); b.id = 'tw-crx-btn'; b.className = ap.className; b.title = 'Corrections — click to see the list'; b.onclick = function () { twCrxList(); }; ap.parentNode.insertBefore(b, ap.nextSibling); }
    if (!b) return; var n = openCount();
    var h = '🖍<span class="tw-crx-txt"> Corrections</span>' + (n ? ' <span class="tw-unread">' + n + '</span>' : '');
    if (b.__h !== h) { b.__h = h; b.innerHTML = h; }   /* 9.99.22: only when it changed (was rewritten every 2 s) */
    if (b.classList.contains('tw-crx-act') !== !!MODE) b.classList.toggle('tw-crx-act', !!MODE);
  }
  setInterval(paintBtn, 2000);

  /* 🔔 new marks for me / fixed marks to check */
  setInterval(function () {
    if (!window.CU) return; var k = 'tw_crx_seen_' + me(), seen = {}; try { seen = JSON.parse(localStorage.getItem(k) || '{}'); } catch (e) {}
    var first = !Object.keys(seen).length, ch = false;
    list().forEach(function (c) {
      if (!c) return; var key = c.id + ':' + c.status + ':' + (c.thread || []).length; if (seen[key]) return; seen[key] = 1; ch = true; if (first) return;
      var last = (c.thread || [])[c.thread.length - 1];
      if (last && last.by === me()) return;
      if (c.status === 'open' && c.to === me()) toast('🖍 ' + (c.byName || c.by) + ' asked you to correct (' + (c.pageTitle || c.page) + '): ' + c.note.slice(0, 60), 'var(--warn)');
      else if (c.status === 'fixed' && c.by === me()) toast('✅ ' + nameOf(c.fixedBy) + ' fixed: ' + c.note.slice(0, 60) + ' — please check', 'var(--ok)');
      else if (last && (c.by === me() || c.to === me())) toast('💬 ' + (last.name || last.by) + ' on a correction: ' + (last.text || last.what || '').slice(0, 60), 'var(--accent)');
    });
    if (ch) try { localStorage.setItem(k, JSON.stringify(seen)); } catch (e) {}
  }, 3000);

  var st = document.createElement('style');
  st.textContent = 'body.tw-marking .page.on{cursor:crosshair}body.tw-marking .tw-crx-hov{outline:3px solid #eab308!important;outline-offset:-2px;background:rgba(253,224,71,.18)!important}'
    + '#tw-crx-bar{position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:10250;background:#facc15;color:#422006;border-radius:22px;padding:8px 14px;font-size:13px;box-shadow:0 8px 24px rgba(0,0,0,.2)}#tw-crx-bar button{margin-left:8px;border:0;border-radius:14px;padding:4px 10px;background:#422006;color:#fff;font-weight:700;cursor:pointer}'
    + '.tw-crx-whole{position:absolute;top:6px;right:6px;z-index:20;border:2px dashed #ca8a04;background:#fef9c3;color:#713f12;border-radius:14px;padding:3px 10px;font-size:11.5px;font-weight:800;cursor:pointer}'
    + '.tw-crx-on{background:rgba(253,224,71,.28)!important;box-shadow:inset 4px 0 0 #eab308}.tw-crx-on.tw-crx-fixed{background:rgba(134,239,172,.25)!important;box-shadow:inset 4px 0 0 #16a34a}.data-card.tw-crx-on,.tw-mpb.tw-crx-on{outline:2px solid #eab308}'
    + '.tw-crx-tag{display:inline-block;margin:3px 0 0 6px;background:#fde047;color:#422006;border-radius:10px;padding:1px 8px;font-size:11px;font-weight:700;cursor:pointer;white-space:normal;max-width:320px;vertical-align:middle}.tw-crx-tag.fx{background:#bbf7d0;color:#14532d}'
    + 'td .tw-crx-tag{display:block;margin:3px 0 0}.tw-crx-pick{outline:3px solid #eab308!important}.tw-crx-flash{animation:twcrx 0.7s 3}@keyframes twcrx{50%{background:#fde047}}#tw-crx-btn.tw-crx-act{background:#facc15!important}';
  document.head.appendChild(st);
})();
