/* ═══════════════════════════════════════════════════════════════════════
   9.88 — 🛠 Customise everything (Master)
   ✏️ Customise mode: click anything on any screen and change it —
     • any text, heading, button or label (changes everywhere it appears)
     • menu: rename, change icon, move up / down, move to another group,
       hide for everyone, rename / reorder groups, add new groups
     • every dropdown: add, rename, hide, reorder choices
     • every form: rename, hide, reorder fields, make required, set a
       default, add your own fields (saved with the record)
     • every table: rename, hide, reorder columns
     • Work File letters: change the wording, keep the blanks
   🛠 Customise everything: one place for all of it, plus alerts, ticker,
     lists, look, and a list of every change with undo.
   Changes are company-wide and follow everyone to every device.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function isMaster() { return !!(window.CU && (CU.role === 'master' || /^FARAZ$/i.test(CU.username || ''))); }
  function norm(s) { return String(s == null ? '' : s).replace(/[\u00a0\s]+/g, ' ').replace(/\s*\*\s*$/, '').replace(/^[✓✔]\s*/, '').trim(); }
  /* 19 · who the changes are for: everyone (cz) or staff only (czStaff, laid over cz for staff) */
  var TARGET = 'all';
  function shape(c) {
    ['text', 'lists', 'forms', 'cols', 'letters'].forEach(function (k) { if (!c[k] || typeof c[k] !== 'object') c[k] = {}; });
    var m = c.menu = c.menu || {}; ['icon', 'secName', 'layout'].forEach(function (k) { if (!m[k] || typeof m[k] !== 'object') m[k] = {}; });
    if (!Array.isArray(m.secOrder)) m.secOrder = []; if (!Array.isArray(m.newSecs)) m.newSecs = [];
    return c;
  }
  function CS() { if (!window.DB) return null; DB.masterConfig = DB.masterConfig || {}; return shape(DB.masterConfig.czStaff = DB.masterConfig.czStaff || {}); }
  function C() { return TARGET === 'staff' ? CS() : C0(); }
  function staffView() { return (window.CU && !isMaster()) || (ON && TARGET === 'staff'); }
  var VC = { sig: '', v: null };
  function uni(a, b) { var o = (a || []).slice(); (b || []).forEach(function (x) { if (o.indexOf(x) < 0) o.push(x); }); return o; }
  function V() {
    var base = C0(); if (!base || !staffView()) return base;
    var s = CS(), sig = JSON.stringify([base, s]); if (VC.sig === sig) return VC.v;
    var v = JSON.parse(JSON.stringify(base));
    Object.assign(v.text, s.text); Object.assign(v.letters, s.letters);
    Object.keys(s.lists).forEach(function (k) { var a = v.lists[k] || {}, b = s.lists[k]; v.lists[k] = { add: uni(a.add, b.add), hide: uni(a.hide, b.hide), ren: Object.assign({}, a.ren, b.ren), order: (b.order && b.order.length ? b.order : a.order) || [] }; });
    Object.keys(s.forms).forEach(function (k) { var a = v.forms[k] || {}, b = s.forms[k]; v.forms[k] = { hide: uni(a.hide, b.hide), label: Object.assign({}, a.label, b.label), order: (b.order && b.order.length ? b.order : a.order) || [], req: uni(a.req, b.req), def: Object.assign({}, a.def, b.def), extra: (a.extra || []).concat((b.extra || []).filter(function (x) { return !(a.extra || []).some(function (y) { return y.k === x.k; }); })) }; });
    Object.keys(s.cols).forEach(function (k) { var a = v.cols[k] || {}, b = s.cols[k]; v.cols[k] = { hide: uni(a.hide, b.hide), label: Object.assign({}, a.label, b.label), order: (b.order && b.order.length ? b.order : a.order) || [], x: (b.x && b.x.length ? b.x : a.x) || [] }; });
    VC.sig = sig; VC.v = v; return v;
  }
  window.twCzTarget = function (t) { TARGET = t === 'staff' ? 'staff' : 'all'; VC.sig = ''; schedule(true); var sel = $i('cz-b-tg'); if (sel) sel.value = TARGET; };
  function C0() {
    if (!window.DB) return null; DB.masterConfig = DB.masterConfig || {};
    var c = DB.masterConfig.cz = DB.masterConfig.cz || {};
    ['text', 'lists', 'forms', 'cols', 'letters'].forEach(function (k) { if (!c[k] || typeof c[k] !== 'object') c[k] = {}; });
    var m = c.menu = c.menu || {}; ['icon', 'secName', 'layout'].forEach(function (k) { if (!m[k] || typeof m[k] !== 'object') m[k] = {}; });
    if (!Array.isArray(m.secOrder)) m.secOrder = []; if (!Array.isArray(m.newSecs)) m.newSecs = [];
    return c;
  }
  function uiDef() { DB.masterConfig = DB.masterConfig || {}; var d = DB.masterConfig.uiDefault = DB.masterConfig.uiDefault || {}; d.rename = d.rename || {}; d.hide = d.hide || []; return d; }
  var saveT = null;
  function save(what) {
    clearTimeout(saveT); saveT = setTimeout(function () { try { saveDB(); } catch (e) {} try { TWSync.syncNow(['masterConfig']); } catch (e) {} }, 300);
    if (what) try { audit('Customised: ' + what, 'var(--accent)'); } catch (e) {}
    schedule(true);
  }
  function emptyObj(o) { return !o || !Object.keys(o).length; }

  /* ═════════════ APPLY (runs for everyone) ═════════════ */
  var SKIP = 'script,style,textarea,input,select,option,noscript,.wf-paper,[contenteditable],#cz-ui,.cz-ui,tbody td,#tw-pack,code,pre,.pc-tl-bar';
  function applyText(root) {
    var map = (V() || {}).text; if (emptyObj(map) && !applyText.had) return; applyText.had = !emptyObj(map);
    root = root || document.body; if (!root) return;
    if (root.nodeType === 3) root = root.parentNode; if (!root || root.nodeType !== 1) return;
    if (root.closest && root.closest(SKIP)) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { var p = n.parentNode; if (!p || p.nodeType !== 1) return 2; if (p.closest(SKIP)) return 2; return n.nodeValue.trim() ? 1 : 2; } });
    var n; while ((n = w.nextNode())) {
      var cur = n.nodeValue.trim(), o = n.__czO;
      if (o !== undefined && cur !== o && cur !== (map[o] || o)) o = n.__czO = undefined;
      if (o === undefined) { if (!map[cur]) continue; o = n.__czO = cur; }
      var want = map[o] || o;
      if (cur !== want) n.nodeValue = n.nodeValue.replace(cur, want);
    }
  }
  /* ── menu ── */
  function navItems() { return [].slice.call(document.querySelectorAll('#sidebar .nav-item[data-page]:not(.tw-fav-clone)')); }
  function sections() { return [].slice.call(document.querySelectorAll('#sidebar .nav-section:not(#tw-fav-sec)')); }
  function secOrig(s) { if (!s.dataset.czo) s.dataset.czo = norm(s.textContent); return s.dataset.czo; }
  function secByOrig(name) { return sections().filter(function (s) { return secOrig(s) === name; })[0] || null; }
  function itemsOf(sec) { var out = [], x = sec.nextElementSibling; while (x && !x.classList.contains('nav-section')) { if (x.matches('.nav-item[data-page]:not(.tw-fav-clone)')) out.push(x); x = x.nextElementSibling; } return out; }
  function secOfItem(n) { var x = n.previousElementSibling; while (x && !x.classList.contains('nav-section')) x = x.previousElementSibling; return x && x.id !== 'tw-fav-sec' ? x : null; }
  function applyMenu() {
    var c = C0(); if (!c) return; var m = c.menu, nav = document.querySelector('#sidebar nav'); if (!nav) return;
    m.newSecs.forEach(function (name) { if (!secByOrig(name)) { var s = document.createElement('div'); s.className = 'nav-section cz-new-sec'; s.dataset.czo = name; s.textContent = name; var last = sections().pop(); (last ? last.parentNode : nav).appendChild(s); } });
    sections().forEach(function (s) { var o = secOrig(s), want = m.secName[o] || o; if (s.textContent.trim() !== want) s.textContent = want; });
    if (m.secOrder.length) {
      var secs = sections(), first = secs[0]; if (first) {
        var blocks = secs.map(function (s) { return { s: s, o: secOrig(s), items: itemsOf(s) }; });
        var idx = function (o) { var i = m.secOrder.indexOf(o); return i < 0 ? 1e3 + blocks.map(function (b) { return b.o; }).indexOf(o) : i; };
        var want = blocks.slice().sort(function (a, b) { return idx(a.o) - idx(b.o); });
        if (want.some(function (b, i) { return b !== blocks[i]; })) {
          var anchor = first.previousSibling, par = first.parentNode;
          want.forEach(function (b) { var ref = anchor ? anchor.nextSibling : par.firstChild; par.insertBefore(b.s, ref); anchor = b.s; b.items.forEach(function (it) { par.insertBefore(it, anchor.nextSibling); anchor = it; }); });
        }
      }
    }
    Object.keys(m.layout).forEach(function (so) {
      var s = secByOrig(so); if (!s) return; var want = m.layout[so] || [], cur = itemsOf(s).map(function (n) { return n.getAttribute('data-page'); });
      var present = want.filter(function (pg) { return document.querySelector('#sidebar .nav-item[data-page="' + pg + '"]:not(.tw-fav-clone)'); });
      var target = present.concat(cur.filter(function (pg) { return present.indexOf(pg) < 0; }));
      if (target.join('|') === cur.join('|')) return;
      var after = s;
      target.forEach(function (pg) { var n = document.querySelector('#sidebar .nav-item[data-page="' + pg + '"]:not(.tw-fav-clone)'); if (!n) return; after.parentNode.insertBefore(n, after.nextSibling); after = n; });
    });
    navItems().forEach(function (n) {
      var pg = n.getAttribute('data-page'), ic = m.icon[pg], have = n.querySelector(':scope > .cz-ic');
      if (!ic) { if (have) { have.remove(); n.classList.remove('cz-has-ic'); [].forEach.call(n.querySelectorAll('.cz-oi'), function (x) { x.classList.remove('cz-oi'); }); } return; }
      if (have && have.textContent === ic) return;
      if (!have) {
        var oi = [].filter.call(n.children, function (x) { return !x.classList.contains('nav-badge') && !x.classList.contains('cz-ic') && (/^(svg|img|i)$/i.test(x.tagName) || x.tagName === 'SPAN' && x.textContent.trim().length <= 3 && !/^nb-/.test(x.id || '')); })[0];
        if (oi) oi.classList.add('cz-oi');
        have = document.createElement('span'); have.className = 'cz-ic'; n.insertBefore(have, n.firstChild);
      }
      have.textContent = ic; n.classList.add('cz-has-ic');
    });
  }
  /* ── dropdown lists ── */
  function catKeyOf(sel) { try { return sel.id && typeof SELECT_CAT_MAP !== 'undefined' ? SELECT_CAT_MAP[sel.id] || '' : ''; } catch (e) { return ''; } }
  function fieldOf(el) { return el.closest('.fg') || el.closest('.form-group') || null; }
  function labelEl(fg) { return fg ? fg.querySelector(':scope > .fl, :scope > label, :scope > .form-label, .fl') : null; }
  function labelOrig(fg) { var l = labelEl(fg); if (!l) return ''; if (!l.dataset.czo) { var t = [].filter.call(l.childNodes, function (x) { return x.nodeType === 3; }).map(function (x) { return x.__czO || x.nodeValue; }).join(' '); l.dataset.czo = norm(t || l.textContent); } return l.dataset.czo; }
  function selKey(sel) {
    var ck = catKeyOf(sel); if (ck) return 'cat:' + ck;
    if (sel.id && !/^(czx-|tw-|pc-|wf-)/.test(sel.id) || sel.id && /^pc-(at|purpose)$/.test(sel.id)) return 'id:' + sel.id;
    var fg = fieldOf(sel), m = sel.closest('.modal'); return 'f:' + (m ? formKey(m) : (sel.closest('.page') || {}).id || '') + ':' + labelOrig(fg);
  }
  function optVal(o) { var v = o.getAttribute('value'); return v === null ? (o.__czT || o.textContent).trim() : v; }
  function applyLists(root) {
    var c = V(); if (!c || emptyObj(c.lists)) return;
    [].forEach.call((root || document).querySelectorAll('select'), function (sel) {
      if (sel.closest('#cz-ui')) return;
      var k = selKey(sel), L = c.lists[k]; if (!L) return;
      var sig = [].map.call(sel.options, function (o) { return optVal(o) + '=' + o.textContent; }).join('|');
      if (sel.__czSig === sig) return;
      var cur = sel.value;
      (L.add || []).forEach(function (a) { if (![].some.call(sel.options, function (o) { return optVal(o) === a; })) { var o = document.createElement('option'); o.value = a; o.textContent = a; sel.appendChild(o); } });
      [].slice.call(sel.options).forEach(function (o) {
        var v = optVal(o); if (o.getAttribute('value') === null) o.setAttribute('value', v);
        if ((L.hide || []).indexOf(v) >= 0 && v !== cur && v !== '') { o.remove(); return; }
        if (L.ren && L.ren[v] && o.textContent !== L.ren[v]) { o.__czT = o.__czT || o.textContent; o.textContent = L.ren[v]; }
      });
      if (L.order && L.order.length) {
        var opts = [].slice.call(sel.options).filter(function (o) { return o.parentNode === sel && optVal(o) !== ''; });
        var pos = function (o) { var i = L.order.indexOf(optVal(o)); return i < 0 ? 1e4 + opts.indexOf(o) : i; };
        opts.slice().sort(function (a, b) { return pos(a) - pos(b); }).forEach(function (o) { sel.appendChild(o); });
      }
      if (cur !== undefined) sel.value = cur;
      sel.__czSig = [].map.call(sel.options, function (o) { return optVal(o) + '=' + o.textContent; }).join('|');
    });
  }
  /* ── forms ── */
  function overlayOf(m) { return m.closest('.overlay,[id^="m-"],#tw-reg-ed,#pc-ed') || m; }
  function formKey(m) {
    var t = m.querySelector('.modal-title'), raw = t ? (t.dataset.czo || norm(t.textContent)) : '';
    if (t && !t.dataset.czo) t.dataset.czo = raw;
    var k = raw.replace(/^[^A-Za-z0-9]+/, '').replace(/^(new|add|edit|create|update|register)\b\s*[—–:-]?\s*/i, '').replace(/\s*[—–]\s*.*$/, '').trim();
    var ov = overlayOf(m);
    if (ov && ov.id === 'm-edit' && typeof editCtx !== 'undefined' && editCtx && editCtx.module) k = k || editCtx.module;
    return (k || (ov && ov.id) || 'form').toUpperCase();
  }
  function fieldKey(fg) { var l = labelOrig(fg); if (l) return 'L:' + l.toUpperCase(); var i = fg.querySelector('input,select,textarea'); return i && i.id ? 'I:' + i.id : ''; }
  function fieldsOf(m) { return [].filter.call(m.querySelectorAll('.fg'), function (fg) { return !fg.closest('.cz-xf') && fg.closest('.modal') === m && fieldKey(fg); }); }
  function visibleModals() { return [].filter.call(document.querySelectorAll('.modal'), function (m) { return m.offsetParent !== null && !m.closest('#cz-ui') && m.querySelector('.fg'); }); }
  function inputOf(fg) { return fg.querySelector('input:not([type=checkbox]):not([type=radio]):not([type=file]),select,textarea'); }
  function setLabelText(fg, txt) {
    var l = labelEl(fg); if (!l) return;
    var tn = [].filter.call(l.childNodes, function (x) { return x.nodeType === 3 && x.nodeValue.trim(); })[0];
    if (!tn) return; if (tn.__czL === undefined) tn.__czL = tn.nodeValue;
    var want = txt == null ? tn.__czL : txt + ' '; if (tn.nodeValue !== want) tn.nodeValue = want;
  }
  function applyForms() {
    var c = V(); if (!c) return;
    visibleModals().forEach(function (m) {
      var k = formKey(m), F = c.forms[k]; m.dataset.czk = k;
      if (!m.__czOpen) { m.__czOpen = 1; openedModal(m, F); }
      if (!F) { var old = m.querySelector('.cz-xf'); if (old) old.remove(); return; }
      var fs = fieldsOf(m);
      fs.forEach(function (fg) {
        var fk = fieldKey(fg);
        fg.classList.toggle('cz-hid', (F.hide || []).indexOf(fk) >= 0);
        setLabelText(fg, (F.label || {})[fk] || null);
        var req = (F.req || []).indexOf(fk) >= 0, l = labelEl(fg), st = l && l.querySelector('.cz-star');
        if (req && l && !st && !l.querySelector('.req')) l.insertAdjacentHTML('beforeend', '<span class="req cz-star"> *</span>');
        if (!req && st) st.remove();
        fg.classList.toggle('cz-req', req);
      });
      if (F.order && F.order.length) {
        var parents = []; fs.forEach(function (fg) { if (parents.indexOf(fg.parentNode) < 0) parents.push(fg.parentNode); });
        parents.forEach(function (p) {
          var kids = [].filter.call(p.children, function (x) { return fs.indexOf(x) >= 0; });
          var pos = function (fg) { var i = F.order.indexOf(fieldKey(fg)); return i < 0 ? 1e4 + kids.indexOf(fg) : i; };
          var want = kids.slice().sort(function (a, b) { return pos(a) - pos(b); });
          if (want.some(function (x, i) { return x !== kids[i]; })) { var after = kids[0].previousSibling; want.forEach(function (fg) { p.insertBefore(fg, after ? after.nextSibling : p.firstChild); after = fg; }); }
        });
      }
      renderExtra(m, F);
    });
    [].forEach.call(document.querySelectorAll('.modal'), function (m) { if (m.__czOpen && m.offsetParent === null) { m.__czOpen = 0; } });
  }
  function renderExtra(m, F) {
    var ex = (F && F.extra) || [], box = m.querySelector('.cz-xf');
    var sig = JSON.stringify(ex);
    if (!ex.length) { if (box) box.remove(); return; }
    if (box && box.dataset.sig === sig) return;
    var vals = {}; if (box) [].forEach.call(box.querySelectorAll('[data-czx]'), function (i) { vals[i.getAttribute('data-czx')] = i.type === 'checkbox' ? i.checked : i.value; }); else vals = (recordFor(m) || {}).cz || {};
    var html = ex.map(function (f) {
      var v = vals[f.k] == null ? (f.def || '') : vals[f.k], inp;
      if (f.type === 'select') inp = '<select class="fi" data-czx="' + E(f.k) + '"><option value="">— select —</option>' + (f.opts || []).map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + E(o) + '</option>'; }).join('') + '</select>';
      else if (f.type === 'yesno') inp = '<select class="fi" data-czx="' + E(f.k) + '"><option value="">—</option><option' + (v === 'Yes' ? ' selected' : '') + '>Yes</option><option' + (v === 'No' ? ' selected' : '') + '>No</option></select>';
      else if (f.type === 'textarea') inp = '<textarea class="fi" rows="2" data-czx="' + E(f.k) + '">' + E(v) + '</textarea>';
      else inp = '<input class="fi" type="' + (f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text') + '" data-czx="' + E(f.k) + '" value="' + E(v) + '">';
      return '<div class="fg cz-xfg" data-czf="' + E(f.k) + '"><label class="fl">' + E(f.label) + (f.req ? ' <span class="req">*</span>' : '') + '</label>' + inp + '</div>';
    }).join('');
    if (!box) {
      box = document.createElement('div'); box.className = 'cz-xf';
      var fs = fieldsOf(m), last = fs[fs.length - 1], foot = m.querySelector('.modal-footer');
      var host = last ? (last.parentNode.classList.contains('fr2') || last.parentNode.classList.contains('fr3') || /grid/.test(getComputedStyle(last.parentNode).display) && last.parentNode.children.length < 4 ? last.parentNode : last) : null;
      if (host && host.parentNode && !(foot && host.contains(foot))) host.parentNode.insertBefore(box, host.nextSibling); else if (foot) foot.parentNode.insertBefore(box, foot); else m.appendChild(box);
    }
    box.dataset.sig = sig; box.innerHTML = '<div class="cz-xf-h">Your own fields</div><div class="cz-xf-g">' + html + '</div>';
  }
  /* which record is this form editing? */
  var CTX = { reg: null, pc: null };
  function recordFor(m) {
    var ov = overlayOf(m), id = ov && ov.id;
    try {
      if (id === 'm-edit' && typeof editCtx !== 'undefined' && editCtx) { var cm = { cert: 'certs', maint: 'maint', def: 'defs', voyage: 'voyages', visit: 'visits', mat: 'materials', crew: 'crew', vessel: 'vessels' }[editCtx.module]; if (cm && DB[cm]) return DB[cm][editCtx.idx] || null; }
      if (window.__twEditVesselId) return (DB.vessels || []).filter(function (v) { return v && v.id === window.__twEditVesselId; })[0] || null;
      if (id === 'tw-reg-ed' && CTX.reg && CTX.reg.id && typeof TW_REGISTERS !== 'undefined') return (DB[TW_REGISTERS[CTX.reg.page].col] || []).filter(function (r) { return r && r.id === CTX.reg.id; })[0] || null;
      if (id === 'pc-ed' && CTX.pc) return (DB.portCalls || []).filter(function (r) { return r && r.id === CTX.pc; })[0] || null;
    } catch (e) {}
    return null;
  }
  function openedModal(m, F) {
    if (!F || !F.def) return;
    var editing = !!recordFor(m);
    if (editing) return;
    fieldsOf(m).forEach(function (fg) {
      var d = F.def[fieldKey(fg)], i = inputOf(fg); if (d == null || d === '' || !i || i.value) return;
      i.value = d; try { i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) {}
    });
  }
  /* save: required check + own-field values */
  function isSaveBtn(b) { if (!b || b.closest('#cz-ui')) return false; var t = (b.textContent || '').trim(); if (/cancel|close|delete|remove|back|print|preview|download/i.test(t)) return false; return /save|submit|add\b|create|update|register|confirm|send for approval|✓/i.test(t) || b.classList.contains('btn-primary'); }
  function snapshot() { var s = {}; Object.keys(DB || {}).forEach(function (k) { if (Array.isArray(DB[k])) { var ids = {}; DB[k].forEach(function (r) { if (r && r.id != null) ids[r.id] = 1; }); s[k] = ids; } }); return s; }
  document.addEventListener('click', function (e) {
    if (ON) return;
    var b = e.target && e.target.closest && e.target.closest('button,.btn'); if (!b) return;
    var m = b.closest('.modal'); if (!m || !m.dataset.czk || !isSaveBtn(b)) return;
    var c = V(), F = c && c.forms[m.dataset.czk]; if (!F) return;
    var miss = [];
    fieldsOf(m).forEach(function (fg) { var fk = fieldKey(fg); if ((F.req || []).indexOf(fk) < 0 || fg.classList.contains('cz-hid')) return; var i = inputOf(fg); if (i && !String(i.value || '').trim()) { miss.push(norm((labelEl(fg) || {}).textContent || fk)); fg.classList.add('cz-miss'); } });
    var vals = {}; [].forEach.call(m.querySelectorAll('.cz-xf [data-czx]'), function (i) { var k = i.getAttribute('data-czx'), f = (F.extra || []).filter(function (x) { return x.k === k; })[0]; vals[k] = String(i.value || '').trim(); if (f && f.req && !vals[k]) { miss.push(f.label); i.closest('.fg').classList.add('cz-miss'); } });
    if (miss.length) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); try { uiAlert('Please fill in:\n\n• ' + miss.join('\n• ')); } catch (x) { alert('Please fill in: ' + miss.join(', ')); } return; }
    if (!Object.keys(vals).length) return;
    var rec = recordFor(m);
    if (rec) { rec.cz = Object.assign(rec.cz || {}, vals); setTimeout(function () { try { saveDB(); } catch (x) {} }, 200); return; }
    var snap = snapshot(), pgOn = document.querySelector('.page.on'), pref = [];
    try { pref = (typeof TW_PAGE_COLLECTIONS !== 'undefined' && pgOn && TW_PAGE_COLLECTIONS[pgOn.id.replace(/^p-/, '')]) || []; } catch (x) {}
    var NOISE = /log|audit|notif|activity|history|chat|ack|recycle|trash|session|presence|outbox|queue|backup|undo|draft/i;
    [400, 1500, 4000].forEach(function (ms) {
      setTimeout(function () {
        if (vals.__done) return;
        var cands = [];
        Object.keys(DB).forEach(function (k) { if (!Array.isArray(DB[k]) || NOISE.test(k)) return; var sk = snap[k] || {}; DB[k].forEach(function (r) { if (r && r.id != null && !sk[r.id]) cands.push([k, r]); }); });
        if (!cands.length) return;
        cands.sort(function (a, b) { var pa = pref.indexOf(a[0]), pb = pref.indexOf(b[0]); return (pa < 0 ? 99 : pa) - (pb < 0 ? 99 : pb); });
        var v = Object.assign({}, vals); delete v.__done; var r = cands[0][1]; r.cz = Object.assign(r.cz || {}, v); vals.__done = 1; try { saveDB(); } catch (x) {}
      }, ms);
    });
  }, true);
  document.addEventListener('input', function (e) { var fg = e.target && e.target.closest && e.target.closest('.cz-miss'); if (fg) fg.classList.remove('cz-miss'); }, true);
  if (typeof twRegEdit === 'function') { var oRE = twRegEdit; twRegEdit = window.twRegEdit = function (page, id) { CTX.reg = { page: page, id: id || '' }; return oRE.apply(this, arguments); }; }
  if (typeof twPcEdit === 'function') { var oPE = twPcEdit; twPcEdit = window.twPcEdit = function (id) { CTX.pc = id || ''; return oPE.apply(this, arguments); }; }
  /* ── table columns ── */
  function thOrig(th) { if (!th.dataset.czo) { var t = [].filter.call(th.childNodes, function (x) { return x.nodeType === 3; }).map(function (x) { return x.__czO || x.__czL || x.nodeValue; }).join(' '); th.dataset.czo = norm(t || th.textContent); } return th.dataset.czo; }
  function headRow(t) { var th = t.tHead && t.tHead.rows[t.tHead.rows.length - 1]; return th || null; }
  function tableKey(t) {
    var hr = headRow(t); if (!hr) return '';
    var scope = (t.closest('.page') || {}).id || ((t.closest('.modal') || {}).dataset || {}).czk || (t.closest('[id]') || {}).id || '';
    var cells = hr.__czOrig || [].slice.call(hr.cells);
    return scope + '|' + cells.map(thOrig).filter(Boolean).slice(0, 3).join(',');
  }
  function applyCols() {
    var c = V(); if (!c || emptyObj(c.cols)) return;
    [].forEach.call(document.querySelectorAll('table'), function (t) {
      if (t.closest('#cz-ui,.wf-paper')) return;
      var hr = headRow(t); if (!hr) return;
      var k = tableKey(t), T = c.cols[k]; if (!T) return;
      if (!hr.__czOrig || hr.__czOrig.some(function (x) { return x.parentNode !== hr; })) hr.__czOrig = [].filter.call(hr.cells, function (x) { return !x.classList.contains('cz-xc'); });
      var orig = hr.__czOrig, labels = orig.map(thOrig), n = orig.length;
      orig.forEach(function (th) { var o = thOrig(th), want = (T.label || {})[o]; var tn = [].filter.call(th.childNodes, function (x) { return x.nodeType === 3 && x.nodeValue.trim(); })[0]; if (!tn) return; if (tn.__czL === undefined) tn.__czL = tn.nodeValue; var w = want || tn.__czL; if (tn.nodeValue !== w) tn.nodeValue = w; });
      var perm = labels.map(function (l, i) { return i; });
      if (T.order && T.order.length) { var pos = function (i) { var p = T.order.indexOf(labels[i]); return p < 0 ? 1e4 + i : p; }; perm.sort(function (a, b) { return pos(a) - pos(b); }); }
      var hide = labels.map(function (l) { return (T.hide || []).indexOf(l) >= 0 && !!l; });
      var sig = perm.join(',') + '|' + hide.join(',');
      [].forEach.call(t.rows, function (tr) {
        if (tr.__czSig === sig) return;
        var cells = tr === hr ? orig : (tr.__czCells && tr.__czCells.every(function (x) { return x.parentNode === tr; }) ? tr.__czCells : [].filter.call(tr.cells, function (x) { return !x.classList.contains('cz-xc'); }));
        if (cells.length !== n) return;
        tr.__czCells = cells;
        perm.forEach(function (i) { tr.appendChild(cells[i]); });
        cells.forEach(function (cl, i) { cl.classList.toggle('cz-hc', hide[i]); });
        tr.__czSig = sig;
      });
      extraCells(t, hr, T, n);
    });
  }
  /* 6 · your own fields as table columns */
  var RID = /(?:openEdit|twRegEdit|twPcEdit|twTripForm|twTripSlip|twOdForm|twPmsForm|twPmsDone|twLubeForm|twWfOpen|twOffHireEdit|twAlOpenRec|twAppReceive)\(\s*'([^']*)'(?:\s*,\s*'([^']+)')?/;
  var IDX = { sig: '', map: {} };
  function idMap() {
    var sig = Object.keys(DB).map(function (k) { return Array.isArray(DB[k]) ? k + DB[k].length : ''; }).join('');
    if (IDX.sig === sig) return IDX.map; var m = {};
    Object.keys(DB).forEach(function (k) { if (Array.isArray(DB[k])) DB[k].forEach(function (r) { if (r && r.id != null && r.cz) m[r.id] = r; }); });
    IDX.sig = sig; IDX.map = m; return m;
  }
  function rowRec(tr, M) {
    var d = tr.getAttribute('data-id') || (tr.querySelector('[data-id]') || { getAttribute: function () { return ''; } }).getAttribute('data-id'); if (d && M[d]) return M[d];
    var h = tr.innerHTML, mm = h.match(RID); if (!mm) return null; return M[mm[2] || mm[1]] || null;
  }
  function allExtras() { var out = [], seen = {}; [C0(), CS()].forEach(function (c) { if (!c) return; Object.keys(c.forms || {}).forEach(function (fk) { ((c.forms[fk] || {}).extra || []).forEach(function (x) { if (!seen[x.k]) { seen[x.k] = 1; out.push({ k: x.k, label: x.label, form: fk }); } }); }); }); return out; }
  function extraCells(t, hr, T, n) {
    var X = T.x || []; var hasX = t.querySelector('.cz-xc');
    if (!X.length) { if (hasX) [].forEach.call(t.querySelectorAll('.cz-xc'), function (c) { c.remove(); }); return; }
    var M = idMap(), sig = X.map(function (x) { return x.k; }).join(',');
    [].forEach.call(t.rows, function (tr) {
      var mine = [].filter.call(tr.cells, function (c) { return c.classList.contains('cz-xc'); });
      var isHead = tr === hr || tr.parentNode.tagName === 'THEAD';
      if (!isHead && [].filter.call(tr.cells, function (c) { return !c.classList.contains('cz-xc'); }).length !== n) return;
      var r = isHead ? null : rowRec(tr, M), vals = X.map(function (x) { return isHead ? (x.label || '') : (r && r.cz && r.cz[x.k] != null ? String(r.cz[x.k]) : ''); });
      var s2 = sig + '|' + vals.join('\u0001');
      if (tr.__czX === s2 && mine.length === X.length) return;
      mine.forEach(function (c) { c.remove(); });
      vals.forEach(function (v) { var c = document.createElement(isHead ? 'th' : 'td'); c.className = 'cz-xc'; c.textContent = v; tr.appendChild(c); });
      tr.__czX = s2;
    });
  }
  window.twCzMyFieldsExcel = function () {
    var ex = allExtras(); if (!ex.length) { uiAlert('You have not added any fields of your own yet.'); return; }
    var byForm = {}; ex.forEach(function (x) { (byForm[x.form] = byForm[x.form] || []).push(x); });
    var sheets = [];
    Object.keys(byForm).forEach(function (fk) {
      var F = byForm[fk], rows = [['Record', 'Vessel', 'Date'].concat(F.map(function (x) { return x.label; }))];
      Object.keys(DB).forEach(function (k) { if (!Array.isArray(DB[k])) return; DB[k].forEach(function (r) { if (!r || !r.cz || !F.some(function (x) { return r.cz[x.k] != null && r.cz[x.k] !== ''; })) return; var nm = r.name || r.title || r.ndcNo || r.pcNo || r.port || r.ship || r.receiptNo || r.task || r.type || r.id; var vv = r.vessel || r.vid || ''; try { vv = vv ? vname(vv) : ''; } catch (e) {} rows.push([String(nm), vv, r.date || r.issueDate || r.arrival || r.expiry || ''].concat(F.map(function (x) { return r.cz[x.k] == null ? '' : r.cz[x.k]; }))); }); });
      sheets.push({ name: String(fk).slice(0, 30) || 'Form', rows: rows });
    });
    if (typeof twExcelDownload === 'function') twExcelDownload(sheets, 'TugWatch_My_Fields');
  };
  /* ── letters (Work Files) ── */
  function hookLetters() {
    var W = window.TWWF; if (!W || W.__czL) return; W.__czL = 1;
    var oSrc = W.letterSource;
    W.letterSource = function (wf, lk) { var c = V(), L2 = W.LETTERS[lk] || {}; if (c && c.letters[lk] && !L2.crew && !L2.special) return c.letters[lk]; return oSrc.apply(this, arguments); };
  }

  /* ═════════════ scheduler ═════════════ */
  var pend = false, full = true, roots = [];
  var lastRun = 0;
  function schedule(all, root) { if (all) full = true; else if (root) roots.push(root); if (pend) return; pend = true; var wait = Math.max(30, 250 - (Date.now() - lastRun)); setTimeout(function () { (window.requestAnimationFrame || setTimeout)(run); }, wait); }
  var busy = false;
  function run() {
    pend = false; if (!window.DB || !window.CU) { roots = []; return; }
    busy = true;
    try {
      var c = C();
      if (full || roots.length > 40) { applyText(document.body); } else roots.forEach(function (r) { if (r.isConnected) applyText(r); });
      applyMenu(); applyLists(); applyForms(); applyCols(); hookLetters();
      if (ON) markEdit();
    } catch (e) { console.warn('[customise]', e); }
    full = false; roots = []; try { mo.takeRecords(); } catch (e) {} busy = false; lastRun = Date.now();
  }
  var mo = new MutationObserver(function (list) {
    if (busy) return;
    for (var i = 0; i < list.length; i++) { var r = list[i]; if (r.target && r.target.closest && r.target.closest('#cz-ui')) continue; schedule(false, r.type === 'characterData' ? r.target.parentNode : r.target); }
  });
  function startObs() { if (document.body) mo.observe(document.body, { childList: true, subtree: true, characterData: true }); }
  if (document.body) startObs(); else document.addEventListener('DOMContentLoaded', startObs);
  setInterval(function () { schedule(true); }, 4000);
  setTimeout(function () { schedule(true); }, 800);

  /* ═════════════ ✏️ CUSTOMISE MODE ═════════════ */
  var ON = false;
  function ui() { var u = $i('cz-ui'); if (!u) { u = document.createElement('div'); u.id = 'cz-ui'; u.className = 'cz-ui'; u.setAttribute('data-nocaps', ''); document.body.appendChild(u); } return u; }
  window.twCzMode = function (on) {
    if (!isMaster()) { toast('Only the Master can customise for everyone', 'var(--warn)'); return; }
    ON = on === undefined ? !ON : !!on; document.body.classList.toggle('cz-on', ON); closePop(); if (!ON) { TARGET = 'all'; VC.sig = ''; }
    var b = $i('cz-banner'); if (b) b.remove();
    if (ON) {
      b = document.createElement('div'); b.id = 'cz-banner';
      b.innerHTML = '<b>✏️ Customise mode</b><span>Click any text, menu item, dropdown, form field or table heading to change it. Hidden things show faded so you can bring them back.</span><select id="cz-b-tg" title="Who these changes are for"><option value="all">For everyone</option><option value="staff">Staff only (you see what staff see)</option></select><button id="cz-b-hub">🛠 All settings</button><button id="cz-b-done">✓ Done</button>';
      ui().appendChild(b); $i('cz-b-done').onclick = function () { twCzMode(false); }; $i('cz-b-tg').value = TARGET; $i('cz-b-tg').onchange = function () { twCzTarget(this.value); toast(this.value === 'staff' ? 'Changes now apply to staff only — you see the screen as they do' : 'Changes now apply to everyone', 'var(--accent)'); }; $i('cz-b-hub').onclick = function () { twCzHub(); };
      try { [].forEach.call(document.querySelectorAll('.overlay.on,.modal'), function () {}); } catch (e) {}
    }
    schedule(true);
  };
  function markEdit() { /* nothing extra: CSS does the faded look */ }
  function closePop() { var p = $i('cz-pop'); if (p) p.remove(); }
  function pop(x, y, title, html, wire) {
    closePop(); var p = document.createElement('div'); p.id = 'cz-pop';
    p.innerHTML = '<div class="cz-ph"><b>' + title + '</b><button class="cz-x" title="Close">✕</button></div><div class="cz-pb">' + html + '</div>';
    ui().appendChild(p);
    var w = p.offsetWidth, h = p.offsetHeight; p.style.left = Math.max(8, Math.min(x, innerWidth - w - 8)) + 'px'; p.style.top = Math.max(8, Math.min(y + 8, innerHeight - h - 8)) + 'px';
    p.querySelector('.cz-x').onclick = closePop;
    var f = p.querySelector('input,textarea'); if (f) setTimeout(function () { f.focus(); if (f.select) f.select(); }, 30);
    if (wire) wire(p);
    p.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePop(); if (e.key === 'Enter' && e.target.tagName === 'INPUT') { var b = p.querySelector('[data-ok]'); if (b) b.click(); } });
    return p;
  }
  function q(p, s) { return p.querySelector(s); }
  function on(p, s, fn) { var el = p.querySelector(s); if (el) el.onclick = fn; }

  var BLOCK = function (e) {
    if (!ON) return;
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#cz-ui') || t.closest('#tw-cz') || t.closest('#cz-hub-ov') || t.closest('#cz-list-ov') || t.closest('#cz-let-ov') || t.closest('.modal-close,[data-close]')) return;
    if (e.type === 'click') { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); route(t, e); return; }
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
  };
  ['click', 'mousedown', 'pointerdown', 'dblclick', 'submit', 'contextmenu'].forEach(function (ev) { document.addEventListener(ev, function (e) { if (ev === 'pointerdown' || ev === 'mousedown') { if (ON && e.target && e.target.closest && !e.target.closest('#cz-ui,#tw-cz,#cz-hub-ov,#cz-list-ov,#cz-let-ov,.modal-close,[data-close]') && (e.target.closest('select,a,input,textarea,label') || ev === 'mousedown')) { e.preventDefault(); e.stopPropagation(); } return; } BLOCK(e); }, true); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && ON && !$i('cz-pop')) { twCzMode(false); return; }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'E' || e.key === 'e')) { e.preventDefault(); twCzMode(); }
  }, true);

  function route(t, e) {
    var x = e.clientX, y = e.clientY;
    var n = t.closest('#sidebar .nav-item[data-page]'); if (n) return menuPop(n.classList.contains('tw-fav-clone') ? document.querySelector('#sidebar .nav-item[data-page="' + n.getAttribute('data-page') + '"]:not(.tw-fav-clone)') || n : n, x, y);
    var s = t.closest('#sidebar .nav-section'); if (s && s.id !== 'tw-fav-sec') return secPop(s, x, y);
    var th = t.closest('thead th'); if (th && !th.closest('#cz-ui')) return colPop(th, x, y);
    var m = t.closest('.modal'), fg = t.closest('.fg');
    if (m && fg && !fg.classList.contains('cz-xfg')) return fieldPop(m, fg, x, y);
    if (m && fg && fg.classList.contains('cz-xfg')) return extraPop(m, fg.getAttribute('data-czf'), x, y);
    var sel = t.closest('select'); if (sel) return listPop(sel, x, y);
    if (t.closest('tbody td')) { toast('That is your data — open the record to change it. Click a column heading to change the column.', 'var(--warn)'); return; }
    return textPop(t, x, y);
  }
  /* ── text ── */
  function textNodeIn(el) {
    if (!el) return null;
    var tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { return n.nodeValue.trim() && !n.parentNode.closest(SKIP) ? 1 : 2; } });
    var direct = [].filter.call(el.childNodes, function (c) { return c.nodeType === 3 && c.nodeValue.trim(); })[0];
    return direct || tw.nextNode();
  }
  function textPop(t, x, y) {
    var el = t, tn = null; for (var i = 0; i < 4 && el && !tn; i++) { tn = [].filter.call(el.childNodes, function (c) { return c.nodeType === 3 && c.nodeValue.trim(); })[0] || null; if (!tn) el = el.parentNode; }
    if (!tn) tn = textNodeIn(t); if (!tn) { toast('Nothing to rename here', 'var(--t3)'); return; }
    if (tn.parentNode.closest(SKIP)) { toast('This can’t be renamed here', 'var(--t3)'); return; }
    var orig = tn.__czO || tn.nodeValue.trim(), c = C(), cur = c.text[orig] || orig;
    if (orig.length > 160) { toast('That text is too long to rename', 'var(--t3)'); return; }
    pop(x, y, '✏️ Change this text', '<div class="cz-o">Original: <b>' + E(orig) + '</b></div><input class="fi" id="cz-t" value="' + E(cur) + '"><div class="cz-note">Changes it everywhere this exact text appears.</div><div class="cz-btns"><button class="btn btn-ghost btn-sm" id="cz-t-r">↺ Original</button><button class="btn btn-primary btn-sm" data-ok id="cz-t-ok">Save</button></div>', function (p) {
      on(p, '#cz-t-ok', function () { var v = q(p, '#cz-t').value.trim(); if (!v || v === orig) delete c.text[orig]; else c.text[orig] = v; tn.__czO = orig; closePop(); save('text "' + orig + '" → "' + (v || orig) + '"'); });
      on(p, '#cz-t-r', function () { delete c.text[orig]; tn.__czO = orig; closePop(); save('text "' + orig + '" back to original'); });
    });
  }
  /* ── menu ── */
  function menuPop(n, x, y) {
    var pg = n.getAttribute('data-page'), c = C(), d = uiDef(), sec = secOfItem(n), so = sec ? secOrig(sec) : '';
    var lab = (n.dataset.twOrig || norm(n.textContent).replace(/\s*\d+$/, ''));
    var secOpts = sections().map(function (s) { var o = secOrig(s); return '<option value="' + E(o) + '"' + (o === so ? ' selected' : '') + '>' + E(s.textContent.trim()) + '</option>'; }).join('');
    var hidden = d.hide.indexOf(pg) >= 0;
    pop(x, y, '📋 Menu item', '<div class="cz-o">' + E(lab) + ' <small>(' + E(pg) + ')</small></div>'
      + '<label class="cz-l">Name</label><input class="fi" id="cz-m-n" value="' + E(d.rename[pg] || lab) + '">'
      + '<label class="cz-l">Icon <small>(any emoji — blank = original)</small></label><input class="fi" id="cz-m-i" value="' + E(c.menu.icon[pg] || '') + '" placeholder="e.g. ⚓ 🚢 📁" maxlength="4" style="width:110px">'
      + '<label class="cz-l">Group</label><select class="fi" id="cz-m-s">' + secOpts + '</select>'
      + '<div class="cz-btns" style="justify-content:flex-start"><button class="btn btn-outline btn-sm" id="cz-m-up">↑ Up</button><button class="btn btn-outline btn-sm" id="cz-m-dn">↓ Down</button><button class="btn btn-outline btn-sm" id="cz-m-h">' + (hidden ? '👁 Show for everyone' : '🙈 Hide for everyone') + '</button><button class="btn btn-outline btn-sm" id="cz-m-go">↗ Open page</button></div>'
      + '<div class="cz-btns"><button class="btn btn-primary btn-sm" data-ok id="cz-m-ok">Save</button></div>', function (p) {
      var move = function (dir) { var s = secOfItem(n); if (!s) return; var o = secOrig(s), list = itemsOf(s).map(function (x) { return x.getAttribute('data-page'); }), i = list.indexOf(pg), j = i + dir; if (j < 0 || j >= list.length) return; list.splice(i, 1); list.splice(j, 0, pg); c.menu.layout[o] = list; save('menu order in ' + o); setTimeout(function () { var r = n.getBoundingClientRect(); menuPop(n, r.right, r.top); }, 60); };
      on(p, '#cz-m-up', function () { move(-1); }); on(p, '#cz-m-dn', function () { move(1); });
      on(p, '#cz-m-h', function () { var i = d.hide.indexOf(pg); if (i >= 0) d.hide.splice(i, 1); else d.hide.push(pg); closePop(); save((i >= 0 ? 'showed ' : 'hid ') + lab + ' in the menu for everyone'); try { twUiApply(); } catch (e) {} });
      on(p, '#cz-m-go', function () { twCzMode(false); try { showPage(pg); } catch (e) {} });
      on(p, '#cz-m-ok', function () {
        var nm = q(p, '#cz-m-n').value.trim(), ic = q(p, '#cz-m-i').value.trim(), ns = q(p, '#cz-m-s').value;
        if (!nm || nm === lab) delete d.rename[pg]; else d.rename[pg] = nm;
        if (ic) c.menu.icon[pg] = ic; else delete c.menu.icon[pg];
        if (ns && ns !== so) { Object.keys(c.menu.layout).forEach(function (k) { c.menu.layout[k] = c.menu.layout[k].filter(function (x) { return x !== pg; }); }); var t = secByOrig(ns); c.menu.layout[ns] = (t ? itemsOf(t).map(function (x) { return x.getAttribute('data-page'); }) : []).filter(function (x) { return x !== pg; }).concat([pg]); }
        closePop(); save('menu item ' + lab); try { twUiApply(); } catch (e) {}
      });
    });
  }
  function secPop(s, x, y) {
    var o = secOrig(s), c = C(), m = c.menu, isNew = m.newSecs.indexOf(o) >= 0;
    pop(x, y, '📂 Menu group', '<div class="cz-o">Original: <b>' + E(o) + '</b></div><label class="cz-l">Name</label><input class="fi" id="cz-s-n" value="' + E(m.secName[o] || o) + '">'
      + '<div class="cz-btns" style="justify-content:flex-start"><button class="btn btn-outline btn-sm" id="cz-s-up">↑ Move group up</button><button class="btn btn-outline btn-sm" id="cz-s-dn">↓ Move group down</button><button class="btn btn-outline btn-sm" id="cz-s-new">＋ New group</button>' + (isNew ? '<button class="btn btn-outline btn-sm" id="cz-s-del" style="color:var(--err)">🗑 Remove group</button>' : '') + '</div>'
      + '<div class="cz-note">To put items in a group, click the item and choose the group.</div><div class="cz-btns"><button class="btn btn-primary btn-sm" data-ok id="cz-s-ok">Save</button></div>', function (p) {
      var mv = function (dir) { var all = sections().map(secOrig), i = all.indexOf(o), j = i + dir; if (j < 0 || j >= all.length) return; all.splice(i, 1); all.splice(j, 0, o); m.secOrder = all; save('menu group order'); setTimeout(function () { var r = s.getBoundingClientRect(); secPop(s, r.right, r.top); }, 80); };
      on(p, '#cz-s-up', function () { mv(-1); }); on(p, '#cz-s-dn', function () { mv(1); });
      on(p, '#cz-s-new', function () { var nm = prompt('Name of the new menu group:'); if (!nm || !nm.trim()) return; nm = nm.trim(); if (secByOrig(nm)) { toast('A group with that name exists', 'var(--warn)'); return; } m.newSecs.push(nm); closePop(); save('new menu group ' + nm); toast('Group added at the end of the menu — click items and choose it', 'var(--ok)'); });
      on(p, '#cz-s-del', function () { var its = itemsOf(s); if (its.length && !confirm('Move its ' + its.length + ' item(s) back to where they were and remove the group?')) return; m.newSecs = m.newSecs.filter(function (x) { return x !== o; }); delete m.layout[o]; s.remove(); closePop(); save('removed menu group ' + o); setTimeout(function () { location.reload(); }, 400); });
      on(p, '#cz-s-ok', function () { var v = q(p, '#cz-s-n').value.trim(); if (!v || v === o) delete m.secName[o]; else m.secName[o] = v; closePop(); save('menu group ' + o); });
    });
  }
  /* ── dropdown list ── */
  function listPop(sel, x, y, back) {
    var key = selKey(sel), c = C();
    if (/^cat:/.test(key)) return catEditor(key.slice(4), sel);
    var L = c.lists[key] = c.lists[key] || {}; L.add = L.add || []; L.hide = L.hide || []; L.ren = L.ren || {}; L.order = L.order || [];
    var opts = [].filter.call(sel.options, function (o) { return optVal(o) !== ''; }).map(function (o) { return { v: optVal(o), t: o.__czT || o.textContent.trim() }; });
    L.hide.forEach(function (h) { if (!opts.some(function (o) { return o.v === h; })) opts.push({ v: h, t: h }); });
    var ord = L.order.length ? L.order : opts.map(function (o) { return o.v; });
    opts.sort(function (a, b) { var i = ord.indexOf(a.v), j = ord.indexOf(b.v); return (i < 0 ? 1e4 : i) - (j < 0 ? 1e4 : j); });
    var ov = $i('cz-list-ov'); if (ov) ov.remove(); ov = document.createElement('div'); ov.id = 'cz-list-ov'; ov.className = 'cz-ov'; ov.setAttribute('data-nocaps', '');
    var row = function (o) { return '<div class="cz-lr" data-v="' + E(o.v) + '"><input type="checkbox"' + (L.hide.indexOf(o.v) < 0 ? ' checked' : '') + ' title="Show this choice"><input class="fi" value="' + E(L.ren[o.v] || o.t) + '"><button class="btn btn-ghost btn-sm" data-u>↑</button><button class="btn btn-ghost btn-sm" data-d>↓</button>' + (L.add.indexOf(o.v) >= 0 ? '<button class="btn btn-ghost btn-sm" data-x title="Delete">🗑</button>' : '') + '</div>'; };
    ov.innerHTML = '<div class="cz-box"><div class="cz-ph"><b>☰ Edit the choices</b><button class="cz-x">✕</button></div><div class="cz-note">Untick to hide a choice, type to rename it, arrows to reorder. Records that already use a choice keep it.</div><div id="cz-lrows">' + opts.map(row).join('') + '</div>'
      + '<div class="cz-add"><input class="fi" id="cz-l-new" placeholder="Add a new choice…"><button class="btn btn-outline btn-sm" id="cz-l-add">＋ Add</button></div><div class="cz-btns"><button class="btn btn-ghost btn-sm" id="cz-l-rs">↺ Original list</button><button class="btn btn-primary btn-sm" id="cz-l-ok">Save</button></div></div>';
    document.body.appendChild(ov); closePop();
    var rows = $i('cz-lrows');
    rows.onclick = function (e) { var r = e.target.closest('.cz-lr'); if (!r) return; if (e.target.hasAttribute('data-u') && r.previousElementSibling) rows.insertBefore(r, r.previousElementSibling); if (e.target.hasAttribute('data-d') && r.nextElementSibling) rows.insertBefore(r.nextElementSibling, r); if (e.target.hasAttribute('data-x')) r.remove(); };
    $i('cz-l-add').onclick = function () { var v = $i('cz-l-new').value.trim(); if (!v) return; if ([].some.call(rows.children, function (r) { return r.getAttribute('data-v').toUpperCase() === v.toUpperCase(); })) { toast('Already in the list', 'var(--warn)'); return; } L.add.push(v); rows.insertAdjacentHTML('beforeend', row({ v: v, t: v })); $i('cz-l-new').value = ''; };
    $i('cz-l-new').onkeydown = function (e) { if (e.key === 'Enter') $i('cz-l-add').click(); };
    ov.querySelector('.cz-x').onclick = function () { ov.remove(); };
    $i('cz-l-rs').onclick = function () { if (!confirm('Go back to the original choices?')) return; delete c.lists[key]; sel.__czSig = ''; ov.remove(); save('list reset'); setTimeout(function () { location.reload(); }, 300); };
    $i('cz-l-ok').onclick = function () {
      var keep = []; L.hide = []; L.ren = {}; L.order = [];
      [].forEach.call(rows.children, function (r) { var v = r.getAttribute('data-v'), ins = r.querySelectorAll('input'); keep.push(v); L.order.push(v); if (!ins[0].checked) L.hide.push(v); var t = ins[1].value.trim(); if (t && t !== v) L.ren[v] = t; });
      L.add = L.add.filter(function (a) { return keep.indexOf(a) >= 0; });
      sel.__czSig = ''; ov.remove(); save('dropdown choices (' + key + ')');
      [].forEach.call(sel.options, function (o) { if (o.__czT) { o.textContent = o.__czT; } });
      if (L.hide.length) toast('Hidden choices come back if you reload, then stay hidden', 'var(--t3)');
    };
  }
  function catEditor(ck, sel) {
    var cur = (typeof getCategories === 'function' ? getCategories(ck) : []) || [];
    var used = []; try { Object.keys(SELECT_CAT_MAP).forEach(function (id) { if (SELECT_CAT_MAP[id] === ck) used.push(id); }); } catch (e) {}
    var ov = $i('cz-list-ov'); if (ov) ov.remove(); ov = document.createElement('div'); ov.id = 'cz-list-ov'; ov.className = 'cz-ov'; ov.setAttribute('data-nocaps', '');
    ov.innerHTML = '<div class="cz-box"><div class="cz-ph"><b>☰ ' + E(ck.replace(/([A-Z])/g, ' $1').replace(/^./, function (x) { return x.toUpperCase(); })) + '</b><button class="cz-x">✕</button></div><div class="cz-note">One choice per line. Used in ' + used.length + ' place(s) across TugWatch. Records that already use a choice keep it.</div>'
      + '<textarea class="fi" id="cz-c-ta" rows="14">' + E(cur.join('\n')) + '</textarea><div class="cz-btns"><button class="btn btn-ghost btn-sm" id="cz-c-rs">↺ Original list</button><button class="btn btn-primary btn-sm" id="cz-c-ok">Save</button></div></div>';
    document.body.appendChild(ov); closePop();
    ov.querySelector('.cz-x').onclick = function () { ov.remove(); };
    $i('cz-c-rs').onclick = function () { if (!confirm('Go back to the original list?')) return; if (DB.customCategories) delete DB.customCategories[ck]; ov.remove(); try { fillAllDynamicSelects(); } catch (e) {} save('list ' + ck + ' reset'); };
    $i('cz-c-ok').onclick = function () {
      var seen = {}, arr = $i('cz-c-ta').value.split('\n').map(function (s) { return s.trim(); }).filter(function (s) { if (!s || seen[s.toUpperCase()]) return false; seen[s.toUpperCase()] = 1; return true; });
      DB.customCategories = DB.customCategories || {}; DB.customCategories[ck] = arr; ov.remove();
      try { fillAllDynamicSelects(); } catch (e) {} try { twVesselListEmoji(); } catch (e) {} save('list ' + ck + ' (' + arr.length + ' choices)');
    };
  }
  window.twCzCategory = function (ck) { catEditor(ck); };
  /* ── form field ── */
  function F_(m) { var c = C(), k = formKey(m), F = c.forms[k] = c.forms[k] || {}; ['hide', 'order', 'req', 'extra'].forEach(function (x) { F[x] = F[x] || []; }); F.label = F.label || {}; F.def = F.def || {}; return F; }
  function fieldPop(m, fg, x, y) {
    var F = F_(m), fk = fieldKey(fg), lab = labelOrig(fg) || fk, sel = fg.querySelector('select'), inp = inputOf(fg), hid = F.hide.indexOf(fk) >= 0, req = F.req.indexOf(fk) >= 0;
    var defHtml = !inp ? '' : sel ? '<select class="fi" id="cz-f-d"><option value="">— no default —</option>' + [].filter.call(sel.options, function (o) { return optVal(o) !== ''; }).map(function (o) { var v = optVal(o); return '<option value="' + E(v) + '"' + (F.def[fk] === v ? ' selected' : '') + '>' + E(o.textContent) + '</option>'; }).join('') + '</select>'
      : '<input class="fi" id="cz-f-d" type="' + (inp.type === 'date' ? 'date' : inp.type === 'number' ? 'number' : 'text') + '" value="' + E(F.def[fk] || '') + '" placeholder="blank = no default">';
    pop(x, y, '🧾 Form field', '<div class="cz-o">Form: <b>' + E(formKey(m)) + '</b> · field: <b>' + E(lab) + '</b></div>'
      + '<label class="cz-l">Label</label><input class="fi" id="cz-f-l" value="' + E(F.label[fk] || lab) + '">'
      + (inp ? '<label class="cz-l">Default for new entries</label>' + defHtml : '')
      + '<div class="cz-chk"><label><input type="checkbox" id="cz-f-r"' + (req ? ' checked' : '') + '> Must be filled</label><label><input type="checkbox" id="cz-f-h"' + (hid ? ' checked' : '') + '> Hide this field</label></div>'
      + '<div class="cz-btns" style="justify-content:flex-start"><button class="btn btn-outline btn-sm" id="cz-f-up">↑ Move up</button><button class="btn btn-outline btn-sm" id="cz-f-dn">↓ Move down</button>' + (sel ? '<button class="btn btn-outline btn-sm" id="cz-f-ls">☰ Edit choices</button>' : '') + '<button class="btn btn-outline btn-sm" id="cz-f-add">＋ Add my own field</button><button class="btn btn-ghost btn-sm" id="cz-f-rs">↺ Reset this form</button></div>'
      + '<div class="cz-btns"><button class="btn btn-primary btn-sm" data-ok id="cz-f-ok">Save</button></div>', function (p) {
      var move = function (dir) {
        var par = fg.parentNode, sib = [].filter.call(par.children, function (x) { return x.classList.contains('fg') && !x.closest('.cz-xf'); }), i = sib.indexOf(fg), j = i + dir;
        if (j < 0 || j >= sib.length) { toast('It is already at the ' + (dir < 0 ? 'top' : 'bottom') + ' of its row / section', 'var(--t3)'); return; }
        var keys = sib.map(fieldKey); keys.splice(i, 1); keys.splice(j, 0, fk);
        var rest = F.order.filter(function (k) { return keys.indexOf(k) < 0; }); F.order = rest.concat(keys); save('field order in ' + formKey(m)); setTimeout(function () { var r = fg.getBoundingClientRect(); fieldPop(m, fg, r.left, r.bottom); }, 60);
      };
      on(p, '#cz-f-up', function () { move(-1); }); on(p, '#cz-f-dn', function () { move(1); });
      on(p, '#cz-f-ls', function () { listPop(sel, x, y); });
      on(p, '#cz-f-add', function () { extraPop(m, null, x, y); });
      on(p, '#cz-f-rs', function () { if (!confirm('Undo every change to the "' + formKey(m) + '" form (labels, hidden, order, required, defaults, your own fields)?')) return; delete C().forms[formKey(m)]; closePop(); save('form ' + formKey(m) + ' reset'); fieldsOf(m).forEach(function (f) { f.classList.remove('cz-hid', 'cz-req'); setLabelText(f, null); }); });
      on(p, '#cz-f-ok', function () {
        var l = q(p, '#cz-f-l').value.trim(); if (!l || l === lab) delete F.label[fk]; else F.label[fk] = l;
        var d = q(p, '#cz-f-d'); if (d) { if (d.value) F.def[fk] = d.value; else delete F.def[fk]; }
        var r = q(p, '#cz-f-r').checked, h = q(p, '#cz-f-h').checked;
        F.req = F.req.filter(function (k) { return k !== fk; }); if (r) F.req.push(fk);
        F.hide = F.hide.filter(function (k) { return k !== fk; }); if (h) F.hide.push(fk);
        if (h && r) { F.req = F.req.filter(function (k) { return k !== fk; }); toast('A hidden field can’t be required — kept it optional', 'var(--warn)'); }
        closePop(); save('form ' + formKey(m) + ' · ' + lab);
      });
    });
  }
  function extraPop(m, k, x, y) {
    var F = F_(m), f = k ? F.extra.filter(function (e) { return e.k === k; })[0] : null; f = f || { k: '', label: '', type: 'text', opts: [], req: false };
    var T = [['text', 'Text'], ['number', 'Number'], ['date', 'Date'], ['select', 'Dropdown'], ['yesno', 'Yes / No'], ['textarea', 'Long text']];
    pop(x, y, f.k ? '🧩 Your field' : '🧩 Add your own field', '<div class="cz-o">Form: <b>' + E(formKey(m)) + '</b> — saved with each record of this form.</div>'
      + '<label class="cz-l">Label</label><input class="fi" id="cz-e-l" value="' + E(f.label) + '" placeholder="e.g. Charter rate per day">'
      + '<label class="cz-l">Type</label><select class="fi" id="cz-e-t">' + T.map(function (t) { return '<option value="' + t[0] + '"' + (f.type === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select>'
      + '<div id="cz-e-ob"' + (f.type === 'select' ? '' : ' style="display:none"') + '><label class="cz-l">Choices (one per line)</label><textarea class="fi" id="cz-e-o" rows="4">' + E((f.opts || []).join('\n')) + '</textarea></div>'
      + '<label class="cz-l">Default</label><input class="fi" id="cz-e-d" value="' + E(f.def || '') + '">'
      + '<div class="cz-chk"><label><input type="checkbox" id="cz-e-r"' + (f.req ? ' checked' : '') + '> Must be filled</label></div>'
      + '<div class="cz-btns">' + (f.k ? '<button class="btn btn-ghost btn-sm" id="cz-e-x" style="color:var(--err)">🗑 Remove field</button>' : '') + '<button class="btn btn-primary btn-sm" data-ok id="cz-e-ok">Save</button></div>', function (p) {
      q(p, '#cz-e-t').onchange = function () { q(p, '#cz-e-ob').style.display = this.value === 'select' ? '' : 'none'; };
      on(p, '#cz-e-x', function () { if (!confirm('Remove this field from the form? Values already saved stay in the records.')) return; F.extra = F.extra.filter(function (e) { return e.k !== f.k; }); closePop(); save('removed own field ' + f.label); });
      on(p, '#cz-e-ok', function () {
        var l = q(p, '#cz-e-l').value.trim(); if (!l) { toast('Give the field a label', 'var(--warn)'); return; }
        var nf = { k: f.k || ('x' + Date.now().toString(36)), label: l, type: q(p, '#cz-e-t').value, opts: q(p, '#cz-e-o').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean), def: q(p, '#cz-e-d').value.trim(), req: q(p, '#cz-e-r').checked };
        var i = F.extra.map(function (e) { return e.k; }).indexOf(nf.k); if (i >= 0) F.extra[i] = nf; else F.extra.push(nf);
        closePop(); save('own field ' + l + ' on ' + formKey(m));
      });
    });
  }
  /* ── table column ── */
  function T_(t) { var c = C(), k = tableKey(t), T = c.cols[k] = c.cols[k] || {}; T.x = T.x || []; T.hide = T.hide || []; T.order = T.order || []; T.label = T.label || {}; return T; }
  function colPop(th, x, y) {
    var t = th.closest('table'), hr = headRow(t); if (!hr || th.parentNode !== hr) { toast('Click the bottom row of headings', 'var(--t3)'); return; }
    if (!hr.__czOrig) hr.__czOrig = [].slice.call(hr.cells);
    var T = T_(t), o = thOrig(th); if (!o) { toast('This column has no heading to work with', 'var(--t3)'); return; }
    var labels = hr.__czOrig.map(thOrig).filter(Boolean), hid = T.hide.indexOf(o) >= 0;
    pop(x, y, '▥ Table column', '<div class="cz-o">Column: <b>' + E(o) + '</b></div><label class="cz-l">Heading</label><input class="fi" id="cz-c-l" value="' + E(T.label[o] || o) + '">'
      + '<div class="cz-chk"><label><input type="checkbox" id="cz-c-h"' + (hid ? ' checked' : '') + '> Hide this column</label></div>'
      + '<div class="cz-btns" style="justify-content:flex-start"><button class="btn btn-outline btn-sm" id="cz-c-lf">← Move left</button><button class="btn btn-outline btn-sm" id="cz-c-rt">Move right →</button><button class="btn btn-ghost btn-sm" id="cz-c-rs">↺ Reset table</button></div>'
      + (T.hide.length ? '<div class="cz-note">Hidden: ' + T.hide.map(E).join(', ') + '</div>' : '')
      + (allExtras().length ? '<label class="cz-l">Your own fields as columns (at the end)</label><div class="cz-chk" style="flex-direction:column;gap:4px">' + allExtras().map(function (x) { return '<label><input type="checkbox" class="cz-c-x" value="' + E(x.k) + '" data-l="' + E(x.label) + '"' + ((T.x || []).some(function (y) { return y.k === x.k; }) ? ' checked' : '') + '> ' + E(x.label) + ' <small style="color:var(--t3)">(' + E(x.form.toLowerCase()) + ')</small></label>'; }).join('') + '</div>' : '')
      + '<div class="cz-btns"><button class="btn btn-primary btn-sm" data-ok id="cz-c-ok">Save</button></div>', function (p) {
      var mv = function (dir) {
        var cur = (T.order.length ? T.order.filter(function (l) { return labels.indexOf(l) >= 0; }) : []).concat(labels.filter(function (l) { return T.order.indexOf(l) < 0; }));
        var i = cur.indexOf(o), j = i + dir; if (j < 0 || j >= cur.length) return; cur.splice(i, 1); cur.splice(j, 0, o); T.order = cur;
        [].forEach.call(t.rows, function (tr) { tr.__czSig = ''; }); save('column order'); setTimeout(function () { var r = th.getBoundingClientRect(); colPop(th, r.left, r.bottom); }, 80);
      };
      on(p, '#cz-c-lf', function () { mv(-1); }); on(p, '#cz-c-rt', function () { mv(1); });
      on(p, '#cz-c-rs', function () { delete C().cols[tableKey(t)]; [].forEach.call(t.querySelectorAll('.cz-hc'), function (c) { c.classList.remove('cz-hc'); }); closePop(); save('table reset'); toast('Reset — the original order comes back when the page is next opened', 'var(--ok)'); });
      on(p, '#cz-c-ok', function () { var xs = p.querySelectorAll('.cz-c-x'); if (xs.length) T.x = [].filter.call(xs, function (c) { return c.checked; }).map(function (c) { return { k: c.value, label: c.getAttribute('data-l') }; }); var l = q(p, '#cz-c-l').value.trim(); if (!l || l === o) delete T.label[o]; else T.label[o] = l; T.hide = T.hide.filter(function (x) { return x !== o; }); if (q(p, '#cz-c-h').checked) T.hide.push(o); [].forEach.call(t.rows, function (tr) { tr.__czSig = ''; }); closePop(); save('column ' + o); });
    });
  }

  /* ═════════════ letters wording editor ═════════════ */
  function tokLabel(k) { var W = window.TWWF || {}; if (k === '@SIGN') return '✍ signature & stamp'; if (k === '@ENDIF') return '⟩ end if'; if (/^@IF:/.test(k)) return '⟨ only if ' + (((W.KEYS || {})[k.slice(4)] || [k.slice(4)])[0]); if (/^@LINES:/.test(k)) return (((W.KEYS || {})[k.slice(7)] || [k.slice(7)])[0]) + ' (lines)'; if (k === '@ENG') return 'engine details'; var b = (W.KEYS || {})[k] ? k : k.replace(/_(DOTS|LONG|DASH|SLASH|TITLE)$/, ''); return (((W.KEYS || {})[b] || [k])[0]) + (b !== k ? ' · ' + k.slice(b.length + 1).toLowerCase() : ''); }
  function toEditor(h) { return h.replace(/\{\{([A-Z0-9_@:]+)\}\}/g, function (_, k) { return '<span class="cz-tok" contenteditable="false" data-t="' + k + '">' + E(tokLabel(k)) + '</span>'; }); }
  function fromEditor(el) { var c = el.cloneNode(true); [].forEach.call(c.querySelectorAll('.cz-tok'), function (s) { s.replaceWith(document.createTextNode('{{' + s.getAttribute('data-t') + '}}')); }); return c.innerHTML; }
  window.twCzLetter = function (lk) {
    var W = window.TWWF; if (!W || !W.LETTERS[lk]) return; var L2 = W.LETTERS[lk];
    if (L2.crew || L2.special) { uiAlert('This one is built from your records (crew / engines) — its wording can’t be changed here.'); return; }
    var c = C(), src = c.letters[lk] || (L2.form ? (window.TW_WF_FORMS || {})[L2.form] + (L2.after || '') : L2.html || '');
    var ov = $i('cz-let-ov'); if (ov) ov.remove(); ov = document.createElement('div'); ov.id = 'cz-let-ov'; ov.className = 'cz-ov'; ov.setAttribute('data-nocaps', '');
    var keys = Object.keys(W.KEYS || {}).sort(function (a, b) { return W.KEYS[a][0] < W.KEYS[b][0] ? -1 : 1; });
    ov.innerHTML = '<div class="cz-box" style="max-width:900px;width:96vw"><div class="cz-ph"><b>✏️ Wording — ' + E(L2.t || lk) + '</b><button class="cz-x">✕</button></div>'
      + '<div class="cz-note">Type over the wording. The blue chips are blanks TugWatch fills in — move or delete them, or add one: put the cursor where you want it and pick it from the list. This becomes the wording for every new letter of this kind.</div>'
      + '<div class="cz-add"><select class="fi" id="cz-w-k"><option value="">＋ Insert a blank…</option><option value="@SIGN">✍ signature & stamp</option>' + keys.map(function (k) { return '<option value="' + k + '">' + E(W.KEYS[k][0]) + '</option>'; }).join('') + '</select><span style="font-size:11.5px;color:var(--t3)">' + (c.letters[lk] ? '✏️ Your wording is in use' : 'Original wording') + '</span></div>'
      + '<div id="cz-w-ed" class="wf-paper cz-wed" contenteditable="true">' + toEditor(src) + '</div>'
      + '<div class="cz-btns"><button class="btn btn-ghost btn-sm" id="cz-w-rs">↺ Original wording</button><button class="btn btn-primary btn-sm" id="cz-w-ok">💾 Save wording</button></div></div>';
    document.body.appendChild(ov);
    var ed = $i('cz-w-ed'), rng = null;
    ed.addEventListener('keyup', function () { var s = getSelection(); if (s.rangeCount) rng = s.getRangeAt(0).cloneRange(); });
    ed.addEventListener('mouseup', function () { var s = getSelection(); if (s.rangeCount) rng = s.getRangeAt(0).cloneRange(); });
    $i('cz-w-k').onchange = function () {
      var k = this.value; this.value = ''; if (!k) return;
      var sp = document.createElement('span'); sp.className = 'cz-tok'; sp.contentEditable = 'false'; sp.setAttribute('data-t', k); sp.textContent = tokLabel(k);
      if (rng && ed.contains(rng.startContainer)) { rng.deleteContents(); rng.insertNode(sp); rng.setStartAfter(sp); } else ed.appendChild(sp);
    };
    ov.querySelector('.cz-x').onclick = function () { ov.remove(); };
    $i('cz-w-rs').onclick = function () { if (!confirm('Go back to the original wording of this letter?')) return; delete c.letters[lk]; ov.remove(); save('letter wording ' + (L2.t || lk) + ' reset'); refreshLetter(); };
    $i('cz-w-ok').onclick = function () { c.letters[lk] = fromEditor(ed); ov.remove(); save('letter wording ' + (L2.t || lk)); refreshLetter(); toast('Wording saved ✓', 'var(--ok)'); };
  };
  function refreshLetter() { var l = $i('wf-let'); if (l && window.__twWfLetCur) try { twWfLetter(__twWfLetCur[0], __twWfLetCur[1]); } catch (e) {} }
  if (typeof window.twWfLetter === 'function') {
    var oWL = window.twWfLetter;
    window.twWfLetter = function (id, lk) {
      window.__twWfLetCur = [id, lk]; var r = oWL.apply(this, arguments);
      setTimeout(function () {
        var m = $i('wf-let'), L2 = (window.TWWF && TWWF.LETTERS[lk]) || {}; if (!m || !isMaster() || L2.crew || L2.special) return;
        var f = m.querySelector('.modal-footer') || m.querySelector('.modal'); if (!f || f.querySelector('.cz-wbtn')) return;
        f.insertAdjacentHTML('afterbegin', '<button class="btn btn-outline cz-wbtn" onclick="twCzLetter(\'' + lk + '\')">✏️ Change the wording' + (C().letters[lk] ? ' (yours)' : '') + '</button>');
      }, 30);
      return r;
    };
  }

  /* ═════════════ 🛠 HUB ═════════════ */
  function counts() {
    var c = C() || {}, f = c.forms || {}, nf = 0; Object.keys(f).forEach(function (k) { var F = f[k]; nf += (F.hide || []).length + Object.keys(F.label || {}).length + (F.req || []).length + Object.keys(F.def || {}).length + (F.extra || []).length + ((F.order || []).length ? 1 : 0); });
    var col = 0; Object.keys(c.cols || {}).forEach(function (k) { var T = c.cols[k]; col += (T.hide || []).length + Object.keys(T.label || {}).length + ((T.order || []).length ? 1 : 0); });
    var m = c.menu || {}, d = uiDef();
    return { text: Object.keys(c.text || {}).length, lists: Object.keys(c.lists || {}).length + Object.keys(DB.customCategories || {}).length, forms: nf, cols: col, letters: Object.keys(c.letters || {}).length,
      menu: Object.keys(m.icon || {}).length + Object.keys(m.secName || {}).length + Object.keys(m.layout || {}).length + (m.secOrder || []).length ? 1 : 0, menuN: Object.keys(m.icon || {}).length + Object.keys(m.secName || {}).length + Object.keys(m.layout || {}).length + (m.newSecs || []).length + Object.keys(d.rename).length + d.hide.length };
  }
  window.twCzHub = function () {
    if (!isMaster()) { toast('Only the Master can do this', 'var(--warn)'); return; }
    var ov = $i('cz-hub-ov'); if (ov) ov.remove(); ov = document.createElement('div'); ov.id = 'cz-hub-ov'; ov.className = 'cz-ov'; ov.setAttribute('data-nocaps', '');
    var n = counts(), c = C(), W = window.TWWF;
    var cats = []; try { cats = Object.keys(CAT_DEFAULTS); } catch (e) {}
    var catName = function (k) { return k.replace(/([A-Z])/g, ' $1').replace(/^./, function (x) { return x.toUpperCase(); }); };
    var card = function (ic, t, s, btns) { return '<div class="cz-card"><div class="cz-ci">' + ic + '</div><div class="cz-cm"><b>' + t + '</b><small>' + s + '</small></div><div class="cz-cb">' + btns + '</div></div>'; };
    var letters = W ? Object.keys(W.LETTERS).filter(function (k) { var L2 = W.LETTERS[k]; return !L2.crew && !L2.special; }) : [];
    ov.innerHTML = '<div class="cz-box" style="max-width:880px;width:96vw;max-height:92vh;display:flex;flex-direction:column"><div class="cz-ph"><b style="font-size:18px">🛠 Customise everything</b><button class="cz-x">✕</button></div>'
      + '<div style="overflow:auto;flex:1;min-height:0">'
      + '<div class="cz-hero"><div><b>✏️ Customise mode</b><small>Turn it on, then click anything on any screen — text, menu, dropdowns, form fields, table headings — and change it. Works on every page and pop-up. Shortcut: Ctrl + Shift + E. In the black bar choose <b>For everyone</b> or <b>Staff only</b> — staff-only changes (e.g. hide fields or columns) apply to staff and you keep the full screens.</small></div><button class="btn btn-primary" id="cz-h-mode">' + (ON ? '✓ Turn off' : '✏️ Turn on') + '</button></div>'
      + card('🎨', 'Look', 'Colours, light / dark, text size, corners, font, spacing.', '<button class="btn btn-outline btn-sm" onclick="twCzHubClose();twCustomise(\'look\')">Open</button>')
      + card('📋', 'Menu', n.menuN + ' change(s). Rename, icons, order, groups, hide for everyone — in Customise mode click the menu. Favourites and your own hidden items are in 🎨 Customise → Menu.', '<button class="btn btn-outline btn-sm" onclick="twCzHubClose();twCzMode(true)">Edit in menu</button><button class="btn btn-ghost btn-sm" onclick="twCzReset(\'menu\')">↺</button>')
      + card('🏠', 'Dashboard', 'Show, hide and move the dashboard blocks.', '<button class="btn btn-outline btn-sm" onclick="twCzHubClose();twCustomise(\'dash\')">Open</button>')
      + card('☰', 'Dropdown lists', n.lists + ' list(s) changed. The main lists are below; any other dropdown: Customise mode → click it.', '<select class="fi" style="width:auto" onchange="if(this.value){twCzCategory(this.value);this.value=\'\'}"><option value="">Choose a list…</option>' + cats.map(function (k) { return '<option value="' + k + '">' + E(catName(k)) + (DB.customCategories && DB.customCategories[k] ? ' ✏️' : '') + '</option>'; }).join('') + '</select>')
      + card('🧾', 'Forms', n.forms + ' change(s). Rename, hide, reorder fields, required, defaults, your own fields. Open any form, turn on Customise mode, click a field.', '<button class="btn btn-ghost btn-sm" onclick="twCzReset(\'forms\')">↺</button>')
      + card('🧩', 'Your own fields', 'Fields you added to forms. Show them as table columns (Customise mode → click a column heading), or download them all.', '<button class="btn btn-outline btn-sm" onclick="twCzMyFieldsExcel()">📊 Excel</button>')
      + card('▥', 'Table columns', n.cols + ' change(s). Rename, hide, reorder. Customise mode → click a column heading.', '<button class="btn btn-ghost btn-sm" onclick="twCzReset(\'cols\')">↺</button>')
      + card('🔤', 'Words on screen', n.text + ' change(s). Any heading, button or label — Customise mode → click it.', '<button class="btn btn-outline btn-sm" onclick="twCzTexts()">See list</button><button class="btn btn-ghost btn-sm" onclick="twCzReset(\'text\')">↺</button>')
      + (letters.length ? card('✉️', 'Letter wording (Work Files)', n.letters + ' letter(s) with your wording.', '<select class="fi" style="width:auto" onchange="if(this.value){twCzLetter(this.value);this.value=\'\'}"><option value="">Choose a letter…</option>' + letters.map(function (k) { return '<option value="' + k + '">' + E(W.LETTERS[k].t || k) + (c.letters[k] ? ' ✏️' : '') + '</option>'; }).join('') + '</select>') : '')
      + card('🔔', 'Alerts', 'Which alerts show, how many days before, per type and per document, who may remove them.', '<button class="btn btn-outline btn-sm" onclick="twCzHubClose();try{twAlSettings()}catch(e){showPage(\'alerts\')}">Open</button>')
      + card('📢', 'Alert ticker', 'What runs in the ticker at the top and how fast.', '<button class="btn btn-outline btn-sm" onclick="twCzHubClose();openModal(\'m-ticker-config\')">Open</button>')
      + card('⚓', 'Port of Call lists', 'Purpose and anchorage / berth choices.', '<button class="btn btn-outline btn-sm" onclick="twCzHubClose();try{twPcLists()}catch(e){}">Open</button>')
      + card('🏢', 'Branding, page titles, shortcuts', 'Company name and logo, page titles, keyboard shortcuts.', '<button class="btn btn-outline btn-sm" onclick="twCzHubClose();try{showPage(\'categories\');setTimeout(function(){switchMCCTab(\'branding\')},300)}catch(e){}">Open</button>')
      + card('🔷', 'Who sees what', 'Access Map — each person, each section.', '<button class="btn btn-outline btn-sm" onclick="twCzHubClose();showPage(\'access-map\')">Open</button>')
      + card('💾', 'Back up / move your customisation', 'Download everything you customised, or load it back.', '<button class="btn btn-outline btn-sm" onclick="twCzExport()">⬇ Download</button><button class="btn btn-outline btn-sm" onclick="twCzImport()">⬆ Load</button>')
      + '</div><div class="cz-btns"><button class="btn btn-ghost btn-sm" style="color:var(--err)" onclick="twCzReset(\'all\')">↺ Undo all customisation</button><button class="btn btn-primary btn-sm" onclick="twCzHubClose()">Done</button></div></div>';
    document.body.appendChild(ov);
    ov.querySelector('.cz-x').onclick = twCzHubClose; ov.addEventListener('mousedown', function (e) { if (e.target === ov) twCzHubClose(); });
    $i('cz-h-mode').onclick = function () { twCzHubClose(); twCzMode(!ON); };
  };
  window.twCzHubClose = function () { var o = $i('cz-hub-ov'); if (o) o.remove(); };
  window.twCzTexts = function () {
    var c = C(), keys = Object.keys(c.text);
    var ov = $i('cz-list-ov'); if (ov) ov.remove(); ov = document.createElement('div'); ov.id = 'cz-list-ov'; ov.className = 'cz-ov'; ov.setAttribute('data-nocaps', '');
    ov.innerHTML = '<div class="cz-box"><div class="cz-ph"><b>🔤 Words you changed</b><button class="cz-x">✕</button></div>' + (keys.length ? keys.map(function (k) { return '<div class="cz-lr" data-k="' + E(k) + '"><span style="flex:1"><s style="color:var(--t3)">' + E(k) + '</s> → <b>' + E(c.text[k]) + '</b></span><button class="btn btn-ghost btn-sm" data-x>↺</button></div>'; }).join('') : '<div class="empty">Nothing yet.</div>') + '</div>';
    document.body.appendChild(ov); ov.querySelector('.cz-x').onclick = function () { ov.remove(); };
    ov.onclick = function (e) { var b = e.target.closest('[data-x]'); if (!b) return; var k = b.closest('.cz-lr').getAttribute('data-k'); delete c.text[k]; b.closest('.cz-lr').remove(); save('text "' + k + '" back to original'); };
  };
  window.twCzReset = function (what) {
    var c = C0(), names = { menu: 'menu changes (names, icons, order, groups, hidden for everyone)', forms: 'form changes', cols: 'table column changes', text: 'changed words', all: 'ALL customisation (menu, lists, forms, columns, words, letter wording)' };
    if (!confirm('Undo ' + names[what] + '?\n\nA copy is downloaded first so nothing is lost.')) return;
    twCzExport();
    if (what === 'menu' || what === 'all') { c.menu = {}; var d = uiDef(); d.rename = {}; d.hide = []; }
    if (what === 'forms' || what === 'all') c.forms = {};
    if (what === 'cols' || what === 'all') c.cols = {};
    if (what === 'text' || what === 'all') c.text = {};
    if (what === 'all') { c.lists = {}; c.letters = {}; DB.masterConfig.czStaff = {}; }
    save('reset ' + what); setTimeout(function () { location.reload(); }, 600);
  };
  window.twCzExport = function () {
    var data = { tugwatch: 'customisation', at: new Date().toISOString(), by: (window.CU || {}).name || '', cz: C0(), czStaff: CS(), uiDefault: uiDef(), customCategories: DB.customCategories || {} };
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' })); a.download = 'TugWatch customisation ' + new Date().toISOString().slice(0, 10) + '.json'; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 500);
  };
  window.twCzImport = function () {
    var i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
    i.onchange = function () { var f = i.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { try { var d = JSON.parse(r.result); if (d.tugwatch !== 'customisation' || !d.cz) throw 0; if (!confirm('Replace the current customisation with this file (' + (d.at || '').slice(0, 10) + ')?')) return; DB.masterConfig.cz = d.cz; if (d.czStaff) DB.masterConfig.czStaff = d.czStaff; if (d.uiDefault) DB.masterConfig.uiDefault = d.uiDefault; if (d.customCategories) DB.customCategories = d.customCategories; save('customisation loaded from file'); setTimeout(function () { location.reload(); }, 600); } catch (e) { uiAlert('That is not a TugWatch customisation file.'); } }; r.readAsText(f); };
    i.click();
  };
  /* entry points: 🎨 Customise panel + ⋯ menu */
  setInterval(function () {
    if (!isMaster()) return;
    var hd = document.querySelector('#tw-cz .tw-cz-hd'); if (hd && !hd.querySelector('.cz-entry')) hd.insertAdjacentHTML('beforeend', '<button class="btn btn-primary btn-sm cz-entry" style="margin-left:auto;margin-right:8px" onclick="var o=document.getElementById(\'tw-cz\');if(o)o.remove();twCzHub()">🛠 Customise everything</button>');
    var mp = $i('tw-more-pop'); if (mp && !mp.querySelector('.cz-entry')) { var b = document.createElement('button'); b.className = 'cz-entry'; b.innerHTML = '<span>🛠</span>Customise everything'; b.onclick = function () { mp.remove(); twCzHub(); }; mp.appendChild(b); }
  }, 400);

  var st = document.createElement('style');
  st.textContent = '.cz-hid{display:none!important}.cz-hc{display:none!important}th.cz-xc,td.cz-xc{background:rgba(251,191,36,.08)}'
    + 'body.cz-on .cz-hid,body.cz-on .cz-hc{display:revert!important;opacity:.35;outline:1px dashed #94a3b8}body.cz-on td.cz-hc,body.cz-on th.cz-hc{display:table-cell!important}'
    + 'body.cz-on #sidebar .nav-item,body.cz-on #sidebar .nav-section,body.cz-on .modal .fg,body.cz-on thead th,body.cz-on select,body.cz-on .page-hdr-title,body.cz-on .modal-title,body.cz-on button,body.cz-on .fl,body.cz-on h1,body.cz-on h2,body.cz-on h3,body.cz-on label{cursor:pointer!important}'
    + 'body.cz-on #sidebar .nav-item:hover,body.cz-on #sidebar .nav-section:hover,body.cz-on .modal .fg:hover,body.cz-on thead th:hover,body.cz-on select:hover,body.cz-on button:hover,body.cz-on .page-hdr-title:hover,body.cz-on .modal-title:hover,body.cz-on .fl:hover,body.cz-on h2:hover,body.cz-on h3:hover{outline:2px dashed #f59e0b!important;outline-offset:2px}'
    + 'body.cz-on #sidebar .tw-c-hide{display:flex!important;opacity:.35}'
    + '#cz-banner{position:fixed;right:10px;top:6px;z-index:2147483000;background:#111827;color:#fff;border-radius:14px;padding:8px 10px 8px 14px;display:flex;gap:10px;align-items:center;box-shadow:0 12px 34px rgba(0,0,0,.35);font:13px system-ui,-apple-system,sans-serif;max-width:96vw;flex-wrap:wrap}#cz-banner span{color:#cbd5e1;font-size:11.5px;max-width:300px;line-height:1.3}@media(max-width:900px){#cz-banner span{display:none}}#cz-banner b{color:#fbbf24}#cz-banner select{border:0;border-radius:9px;padding:6px 8px;font-weight:700;background:#fbbf24;color:#111}#cz-banner button{border:0;border-radius:9px;padding:7px 12px;font-weight:800;cursor:pointer;background:#334155;color:#fff}#cz-banner #cz-b-done{background:#16a34a}'
    + '#cz-pop{position:fixed;z-index:2147483001;width:340px;max-width:94vw;background:var(--s1,#fff);color:var(--t1,#111);border:1px solid var(--b2,#e5e7eb);border-radius:16px;box-shadow:0 22px 50px rgba(15,23,42,.3);font-size:13px}'
    + '.cz-ph{display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border-bottom:1px solid var(--b1,#eef0f3)}.cz-x{border:0;background:none;font-size:16px;cursor:pointer;color:var(--t3)}.cz-pb{padding:10px 14px 12px;max-height:70vh;overflow:auto}'
    + '.cz-o{font-size:12px;color:var(--t3);margin:0 0 8px}.cz-l{display:block;font-size:11px;font-weight:800;color:var(--t3);text-transform:uppercase;letter-spacing:.4px;margin:8px 0 3px}.cz-note{font-size:11.5px;color:var(--t3);margin:6px 0}'
    + '.cz-btns{display:flex;gap:6px;justify-content:flex-end;flex-wrap:wrap;margin-top:10px}.cz-chk{display:flex;gap:14px;flex-wrap:wrap;margin:8px 0 0}.cz-chk label{display:flex;gap:6px;align-items:center;cursor:pointer}'
    + '.cz-ov{position:fixed;inset:0;z-index:2147482990;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;padding:12px}.cz-box{background:var(--s1,#fff);color:var(--t1,#111);border-radius:18px;max-width:560px;width:94vw;max-height:90vh;overflow:auto;padding:0 16px 14px;box-shadow:0 30px 70px rgba(0,0,0,.35);font-size:13px}.cz-box .cz-ph{margin:0 -16px 10px;padding:12px 16px;position:sticky;top:0;background:inherit;z-index:2}'
    + '.cz-lr{display:flex;gap:6px;align-items:center;padding:4px 0;border-bottom:1px solid var(--b1,#eef0f3)}.cz-lr .fi{flex:1}.cz-add{display:flex;gap:8px;align-items:center;margin:10px 0}.cz-add .fi{flex:1}'
    + '.cz-hero{display:flex;gap:12px;align-items:center;background:linear-gradient(135deg,#fef3c7,#fde68a);border-radius:14px;padding:12px 14px;margin:0 0 10px;color:#111}.cz-hero>div{flex:1}.cz-hero b{display:block;font-size:15px}.cz-hero small{display:block;font-size:12px;color:#713f12}'
    + '.cz-card{display:grid;grid-template-columns:36px minmax(0,1fr) auto;gap:10px;align-items:center;padding:10px 4px;border-bottom:1px solid var(--b1,#eef0f3)}.cz-ci{font-size:22px;text-align:center}.cz-cm b{display:block}.cz-cm small{display:block;color:var(--t3);font-size:11.5px}.cz-cb{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}'
    + '@media(max-width:640px){.cz-card{grid-template-columns:30px 1fr}.cz-cb{grid-column:1/-1;justify-content:flex-start}}'
    + '.cz-xf{margin:6px 0 4px;padding:8px 10px;border:1px dashed var(--b2,#d1d5db);border-radius:12px;grid-column:1/-1}.cz-xf-h{font-size:11px;font-weight:800;color:var(--t3);text-transform:uppercase;letter-spacing:.4px;margin:0 0 4px}.cz-xf-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:0 12px}'
    + '.cz-miss .fi,.cz-miss input,.cz-miss select{border-color:var(--err,#dc2626)!important;box-shadow:0 0 0 3px rgba(220,38,38,.15)!important}'
    + '.cz-ic{display:inline-block;width:18px;text-align:center;font-size:14px;margin-right:2px}.nav-item.cz-has-ic>.cz-oi,.nav-item.cz-has-ic .tw-nemo{display:none!important}'
    + '.cz-tok{display:inline-block;background:#dbeafe;color:#1e40af;border-radius:6px;padding:0 6px;margin:0 1px;font:600 12px system-ui,sans-serif;user-select:all;cursor:default}.cz-wed{border:1px solid var(--b2,#e5e7eb);border-radius:12px;padding:16px;min-height:300px;max-height:58vh;overflow:auto;background:#fff;color:#111;font-family:"Times New Roman",Georgia,serif;font-size:13.5px}'
    + '#tw-more-pop .cz-entry{display:flex;gap:10px;align-items:center;width:100%;border:0;background:none;padding:9px 12px;border-radius:10px;font:inherit;font-weight:700;cursor:pointer;color:inherit;text-align:left}';
  document.head.appendChild(st);
  window.TWCZ = { C: C, V: V, CS: CS, apply: function () { schedule(true); }, formKey: formKey, tableKey: tableKey, selKey: selKey };
})();
