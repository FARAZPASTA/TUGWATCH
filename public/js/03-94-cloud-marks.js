/* ═══════════════════════════════════════════════════════════════════════
   9.75 — ☁ cloud marks + "waiting on another device" for every list
   • Every record row / card gets a small mark: ☁ = in the cloud,
     ⏳ = only on this device so far. Exact: compared with the copy the
     cloud has confirmed (sync engine), not guessed.
   • Each page shows a pill: "☁ All 23 saved" or "⏳ 2 only on this device".
   • Every device publishes a tiny note of its own entries that have not
     reached the cloud after a minute (title, list, who, which device).
     It is small, so it gets through even when the list itself can't.
     Other users see it: on that list's page and on the Dashboard —
     "3 entries waiting on MAHEBOOB's phone". The note clears itself as
     soon as the entries arrive.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function me() { return String((window.CU && (CU.username || CU.name)) || '').toUpperCase(); }
  var EXTRA = { courier: ['courierLog'], 'trip-register': ['tripRegister'], 'engine-book': ['engModels', 'engParts', 'engBreakdowns'], passwords: [] };
  var SKIP = /^(log|activityLog|changeLog|notifications|recentDeletions|securityLog|loginHistory|signOnLog|fileHashes|dupIgnore|backups)$/;
  function pageCols(pg) { var m = (typeof TW_PAGE_COLLECTIONS !== 'undefined' && TW_PAGE_COLLECTIONS[pg]) || EXTRA[pg] || []; return m.filter(function (c) { return !SKIP.test(c); }); }
  function titleOf(r) {
    if (!r || typeof r !== 'object') return '';
    var t = r.regNo || r.name || r.title || r.label || r.item || r.party || r.ref || r.adviceNo || r.vendor || r.desc || r.description || r.what || r.subject || r.type || r.id || '';
    var v = r.vessel && (DB.vessels || []).filter(function (x) { return x && x.id === r.vessel; })[0];
    return String(t).slice(0, 60) + (v && t !== v.name ? ' · ' + v.name : '') + (r.date ? ' · ' + r.date : '');
  }
  /* state of one record: 'cloud' | 'local' | 'changed' | null (unknown) */
  function stateOf(col, rec, sh) {
    if (!sh || sh.t !== 'a' || !sh.h) return null;
    var k = TWSync.itemKey(rec), h = sh.h[k]; if (h === undefined) return 'local';
    return h === TWSync.hashOf(rec) ? 'cloud' : 'changed';
  }
  var firstSeen = {};                 /* key → time first seen not-in-cloud (this session) */
  function scanCols(cols) {
    var out = {}, shadow = (window.TWSync && TWSync._shadow) ? TWSync._shadow() : null; if (!shadow) return out;
    cols.forEach(function (col) {
      var arr = DB[col]; if (!Array.isArray(arr)) return; var sh = shadow[col]; if (!sh) return;
      var o = out[col] = { cloud: 0, pend: [], ids: {} };
      arr.forEach(function (r) {
        if (!r || typeof r !== 'object') return; var s = stateOf(col, r, sh); if (!s) return;
        if (r.id) o.ids[r.id] = s;
        if (s === 'cloud') { o.cloud++; return; }
        var fk = col + '|' + TWSync.itemKey(r); if (!firstSeen[fk]) firstSeen[fk] = Date.now();
        o.pend.push({ r: r, s: s, k: TWSync.itemKey(r), age: Date.now() - firstSeen[fk] });
      });
    });
    return out;
  }
  window.twCloudScan = scanCols;

  /* ───────────── this device's note in the cloud ───────────── */
  function devId() { var d = null; try { d = localStorage.getItem('tw_dev_id'); if (!d) { d = 'd' + Math.random().toString(36).slice(2, 9); localStorage.setItem('tw_dev_id', d); } } catch (e) { d = 'dx'; } return d; }
  function devName() { var u = navigator.userAgent; var os = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? 'Android phone' : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows PC' : 'device'; var br = /Edg\//.test(u) ? 'Edge' : /Firefox\//.test(u) ? 'Firefox' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : ''; return os + (br ? ' · ' + br : ''); }
  function enc(k) { return String(k).replace(/[.#$\/\[\]]/g, '_').slice(0, 200); }
  var published = null, pubT = 0;
  function publish() {
    if (!window.CU || typeof FB_DB === 'undefined' || !FB_DB || !window.TWSync || !navigator.onLine) return;
    var cols = Object.keys(DB).filter(function (c) { return Array.isArray(DB[c]) && !SKIP.test(c); });
    var res = scanCols(cols), want = {};
    Object.keys(res).forEach(function (col) { res[col].pend.forEach(function (p) { if (p.age < 60000) return; want[col + '/' + enc(p.k)] = { t: titleOf(p.r), s: p.s, at: firstSeen[col + '|' + p.k] }; }); });
    var base = 'tugwatch_meta/pending/' + enc(me() || 'X') + '/' + devId();
    if (published === null) { try { published = JSON.parse(localStorage.getItem('tw_pend_pub') || '{}'); } catch (e) { published = {}; } }
    var upd = {}, n = 0;
    Object.keys(want).forEach(function (k) { if (!published[k]) { upd[k] = want[k]; n++; } });
    Object.keys(published).forEach(function (k) { if (!want[k]) { upd[k] = null; n++; } });
    var cnt = Object.keys(want).length;
    if (!cnt && !Object.keys(published).length) return;
    if (!n && Date.now() - pubT < 600000) return;
    upd._dev = devName(); upd._by = (CU && CU.name) || me(); upd._at = Date.now(); upd._n = cnt;
    try { FB_DB.ref(base).update(upd).then(function () { published = {}; Object.keys(want).forEach(function (k) { published[k] = 1; }); pubT = Date.now(); try { localStorage.setItem('tw_pend_pub', JSON.stringify(published)); } catch (e) {} if (!cnt) FB_DB.ref(base).remove().catch(function () {}); }).catch(function () {}); } catch (e) {}
  }
  setInterval(publish, 20000);

  /* everyone's notes */
  var NOTES = {}, listening = false;
  function listen() {
    if (listening || !window.CU || typeof FB_DB === 'undefined' || !FB_DB) return; listening = true;
    try { FB_DB.ref('tugwatch_meta/pending').on('value', function (s) { NOTES = s.val() || {}; }, function () { listening = false; }); } catch (e) { listening = false; }
  }
  function othersFor(cols) {
    var out = [], mine = enc(me() || 'X') + '/' + devId(), now = Date.now();
    Object.keys(NOTES || {}).forEach(function (u) {
      Object.keys(NOTES[u] || {}).forEach(function (d) {
        if (u + '/' + d === mine) return; var n = NOTES[u][d] || {}; if (now - (+n._at || 0) > 45 * 864e5) return;
        Object.keys(n).forEach(function (col) {
          if (col.charAt(0) === '_' || (cols && cols.indexOf(col) < 0)) return;
          Object.keys(n[col] || {}).forEach(function (k) {
            var x = n[col][k] || {}, id = k.replace(/^i:/, '');
            if (k.indexOf('i:') === 0 && Array.isArray(DB[col]) && DB[col].some(function (r) { return r && r.id === id; }) && x.s === 'local') return; /* arrived meanwhile */
            out.push({ col: col, t: x.t || k, by: n._by || u, dev: n._dev || 'device', at: n._at });
          });
        });
      });
    });
    return out;
  }
  window.twWaitingElsewhere = othersFor;

  /* ───────────── marks on the page ───────────── */
  var CARD = 'tr,.data-card,[class*="-card"],[class*="card-"]';
  function markRows(page, idState, idxState) {
    var ids = Object.keys(idState); if (!ids.length && !idxState) return;
    var cont = new Map(), byIdx = new Map();
    [].forEach.call(page.querySelectorAll('[onclick],[data-id]'), function (el) {
      var a = (el.getAttribute('onclick') || '') + ' ' + (el.getAttribute('data-id') || ''), m, re = /['"]?([A-Za-z0-9_-]{4,40})['"]?/g;
      if (idxState) { var mi, ri = /\b(?!showPage|go|twCPSet|toggle|setTimeout)[A-Za-z_$][\w$]*\((\d{1,5})\s*[,)]/g; while ((mi = ri.exec(a))) { var ci = el.closest(CARD); if (!ci || ci === page || ci.contains(page) || (ci.tagName !== 'TR' && ci.querySelectorAll('tr').length > 1)) continue; var si = byIdx.get(ci) || {}; si[mi[1]] = 1; byIdx.set(ci, si); } }
      while ((m = re.exec(a))) {
        var id = m[1]; if (!idState[id]) continue;
        var c = el.closest('tr') || el.closest('.data-card,[class*="-card"],[class*="card-"]'); if (!c || c === page || c.contains(page)) continue;
        if (c.tagName !== 'TR' && c.querySelectorAll('tr').length > 1) continue;
        var s = cont.get(c) || {}; s[id] = 1; cont.set(c, s);
      }
    });
    if (idxState) byIdx.forEach(function (set, c) { if (cont.has(c)) return; var k = Object.keys(set); if (k.length !== 1 || !idxState[+k[0]]) return; var o = {}; o['#' + k[0]] = 1; cont.set(c, o); idState['#' + k[0]] = idxState[+k[0]]; });
    cont.forEach(function (set, c) {
      var keys = Object.keys(set); if (keys.length !== 1) return; var st = idState[keys[0]], want = st === 'cloud' ? 'c' : 'p';
      var mk = c.querySelector(':scope .tw-cl'); if (mk && mk.closest('tr,.data-card,[class*="-card"],[class*="card-"]') !== c) mk = null;
      if (mk && mk.dataset.s === want) return; if (mk) mk.remove();
      mk = document.createElement('span'); mk.className = 'tw-cl tw-cl-' + want; mk.dataset.s = want;
      mk.textContent = want === 'c' ? '☁' : (st === 'changed' ? '⏳ edit not in cloud' : '⏳ only on this device');
      mk.title = want === 'c' ? 'Saved to the cloud' : 'Not in the cloud yet — keep TugWatch open and online';
      if (c.tagName === 'TR') { var td = c.lastElementChild; if (td) td.appendChild(mk); }
      else { if (getComputedStyle(c).position === 'static') c.style.position = 'relative'; mk.classList.add('tw-cl-abs'); c.appendChild(mk); }
    });
  }
  function pill(page, cols, res, others) {
    var p = $i('tw-cl-pill');
    var total = 0, pend = []; cols.forEach(function (c) { if (res[c]) { total += res[c].cloud + res[c].pend.length; pend = pend.concat(res[c].pend); } });
    if (!total && !others.length) { if (p) p.remove(); return; }
    var old = pend.filter(function (x) { return x.age >= 60000; }), html;
    if (!total) html = '';
    else if (!pend.length) html = '<span class="tw-clp ok">☁ All ' + total + ' saved to the cloud</span>';
    else html = '<span class="tw-clp ' + (old.length ? 'bad' : 'wait') + '">' + (old.length ? '⏳ ' + pend.length + ' only on this device' : '⏳ Saving ' + pend.length + '…') + '</span>' + (old.length ? ' <button class="btn btn-sm btn-outline tw-ro-ok" onclick="twCloudSendNow()">Send now</button>' : '');
    if (others.length) {
      var by = {}; others.forEach(function (o) { var k = o.by + ' · ' + o.dev; (by[k] = by[k] || []).push(o); });
      html += '<div class="tw-clo">📱 ' + Object.keys(by).map(function (k) { return '<b>' + by[k].length + '</b> waiting on <b>' + E(k) + '</b>: ' + by[k].slice(0, 8).map(function (o) { return '<span class="chip chip-warn" style="font-size:10.5px">' + E(o.t) + '</span>'; }).join(' ') + (by[k].length > 8 ? ' …' : ''); }).join('<br>') + '<div style="font-size:11px;opacity:.8;margin-top:3px">Ask them to open TugWatch on that device, online, and press Send now.</div></div>';
    }
    if (!p || p.parentNode !== page) { if (p) p.remove(); p = document.createElement('div'); p.id = 'tw-cl-pill'; var hd = page.querySelector('.page-hdr'); if (hd && hd.parentNode === page) page.insertBefore(p, hd.nextSibling); else page.insertBefore(p, page.firstChild); }
    if (p.dataset.sig !== html) { p.dataset.sig = html; p.innerHTML = html; }
  }
  window.twCloudSendNow = function () { if (typeof twSendStuck === 'function' && window.TWSync && Object.keys(TWSync.tooLarge() || {}).length) return twSendStuck(); try { TWSync.syncNow(); toast('Sending…', 'var(--accent)'); } catch (e) {} };
  function dashCard() {
    var d = $i('p-dashboard'); if (!d || !d.classList.contains('on')) return;
    var all = othersFor(null), c = $i('tw-cl-dash');
    if (!all.length) { if (c) c.remove(); return; }
    var by = {}; all.forEach(function (o) { var k = o.by + ' · ' + o.dev; by[k] = by[k] || {}; by[k][o.col] = (by[k][o.col] || 0) + 1; });
    var html = '<div style="font-weight:800;margin-bottom:6px">⏳ Entries waiting on other devices (not in the cloud yet)</div>' + Object.keys(by).map(function (k) { return '<div style="font-size:13px;margin:3px 0">📱 <b>' + E(k) + '</b> — ' + Object.keys(by[k]).map(function (col) { return by[k][col] + ' in ' + E(nice(col)); }).join(', ') + '</div>'; }).join('') + '<div style="font-size:11.5px;opacity:.8;margin-top:4px">They appear here automatically and disappear once they reach the cloud. Ask that person to open TugWatch on that device, online.</div>';
    if (!c) { c = document.createElement('div'); c.id = 'tw-cl-dash'; c.className = 'data-card'; c.style.cssText = 'padding:14px 16px;border-left:4px solid #d97706;margin-bottom:14px'; var h = $i('x27-hero'); d.insertBefore(c, h ? h.nextSibling : d.firstChild); }
    if (c.dataset.sig !== html) { c.dataset.sig = html; c.innerHTML = html; }
  }
  function nice(col) { var pg = Object.keys(typeof TW_PAGE_COLLECTIONS !== 'undefined' ? TW_PAGE_COLLECTIONS : {}).filter(function (p) { return TW_PAGE_COLLECTIONS[p].indexOf(col) >= 0; })[0]; try { if (pg && PAGE_TITLES[pg]) return PAGE_TITLES[pg]; } catch (e) {} return col; }
  window.twCloudListName = nice;

  setInterval(function () {
    if (!window.CU || !window.TWSync || !TWSync._shadow) return; listen();
    var page = document.querySelector('.page.on'); if (!page) return;
    dashCard();
    var pg = page.id.replace(/^p-/, ''), cols = pageCols(pg);
    if (!cols.length) { var p = $i('tw-cl-pill'); if (p) p.remove(); return; }
    var res = scanCols(cols), idState = {};
    cols.forEach(function (c) { if (res[c]) Object.keys(res[c].ids).forEach(function (id) { idState[id] = res[c].ids[id]; }); });
    var idxState = null;
    if (cols.length === 1 && Array.isArray(DB[cols[0]]) && res[cols[0]]) { var sh = TWSync._shadow()[cols[0]]; idxState = DB[cols[0]].map(function (r) { return r && typeof r === 'object' ? stateOf(cols[0], r, sh) : null; }); }
    try { markRows(page, idState, idxState); } catch (e) {}
    try { pill(page, cols, res, othersFor(cols)); } catch (e) {}
  }, 2500);

  var st = document.createElement('style');
  st.textContent = '.tw-cl{font-size:10.5px;font-weight:700;white-space:nowrap;margin-left:6px;vertical-align:middle;pointer-events:auto}.tw-cl-c{color:#0ea5e9;opacity:.55;font-size:12px}.tw-cl-p{color:#b45309;background:#fef3c7;border:1px solid #fcd34d;border-radius:999px;padding:1px 7px}'
    + '.tw-cl-abs{position:absolute;right:44px;top:14px;z-index:2}'
    + '#tw-cl-pill{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 12px}.tw-clp{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:700;border-radius:999px;padding:4px 11px;border:1px solid}'
    + '.tw-clp.ok{color:#0369a1;background:#f0f9ff;border-color:#bae6fd}.tw-clp.wait{color:#475569;background:#f8fafc;border-color:#e2e8f0}.tw-clp.bad{color:#92400e;background:#fffbeb;border-color:#fcd34d}'
    + '.tw-clo{flex-basis:100%;font-size:12.5px;color:#78350f;background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:8px 12px;line-height:1.7}'
    + '[data-theme="dark"] .tw-clp.ok{background:rgba(14,165,233,.12);border-color:rgba(14,165,233,.3);color:#7dd3fc}[data-theme="dark"] .tw-clo,[data-theme="dark"] .tw-clp.bad{background:rgba(245,158,11,.12);border-color:rgba(245,158,11,.35);color:#fcd34d}';
  (document.head || document.documentElement).appendChild(st);
})();

/* ═══════════════════════════════════════════════════════════════════════
   9.75 — vehicle registration number: format check + neat spacing
   "gj39cb2724" → "GJ 39 CB 2724"; "22bh1234aa" → "22 BH 1234 AA".
   A name or anything that is not a number plate is stopped with a clear
   message (Save anyway is still possible for special cases). Same
   number already in the list → warning.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var STATES = 'AN AP AR AS BR CG CH DD DL DN GA GJ HP HR JH JK KA KL LA LD MH ML MN MP MZ NL OD OR PB PY RJ SK TN TR TS UK UA UP WB';
  window.twRegFormat = function (raw) {
    var c = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), m;
    if ((m = /^(\d{2})(BH)(\d{4})([A-Z]{1,2})$/.exec(c))) return { ok: true, v: m[1] + ' BH ' + m[3] + ' ' + m[4] };
    if ((m = /^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{1,4})$/.exec(c)) && STATES.indexOf(m[1]) >= 0) return { ok: true, v: [m[1], m[2].length === 1 ? '0' + m[2] : m[2], m[3], m[4]].filter(Boolean).join(' ') };
    return { ok: false, v: String(raw || '').trim().toUpperCase() };
  };
  function key(v) { return String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  document.addEventListener('blur', function (e) {
    var t = e.target; if (!t || t.id !== 'veh-regNo') return;
    var f = twRegFormat(t.value); if (f.ok) t.value = f.v;
    var hint = document.getElementById('veh-reg-hint');
    if (!hint) { hint = document.createElement('div'); hint.id = 'veh-reg-hint'; hint.style.cssText = 'font-size:11.5px;margin-top:4px'; t.parentNode.appendChild(hint); }
    hint.style.color = f.ok || !t.value ? 'var(--ok)' : 'var(--err)';
    hint.textContent = !t.value ? '' : f.ok ? '✓ ' + f.v : '⚠ Not a number plate — e.g. GJ 39 CB 2724 (the owner / driver name goes in Driver)';
  }, true);
  if (typeof saveVehicle === 'function') {
    var o = saveVehicle;
    saveVehicle = window.saveVehicle = function () {
      var el = document.getElementById('veh-regNo'); if (!el) return o.apply(this, arguments);
      var f = twRegFormat(el.value), self = this, args = arguments;
      if (f.ok) el.value = f.v;
      else if (el.value.trim() && !confirm('"' + el.value.trim() + '" does not look like a registration number (e.g. GJ 39 CB 2724).\n\nIf this is the owner or driver name, press Cancel and put it in Driver instead.\n\nSave it anyway?')) { el.focus(); return; }
      var editId = (document.getElementById('veh-edit-id') || {}).value || '';
      var dup = (DB.vehicles || []).filter(function (v) { return v && v.id !== editId && key(v.regNo) === key(el.value); })[0];
      if (dup && !confirm(el.value + ' is already in Company Vehicles' + (dup.model ? ' (' + dup.model + ')' : '') + '.\n\nSave a second one anyway?')) return;
      return o.apply(self, args);
    };
  }
})();
