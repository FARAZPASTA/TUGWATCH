/* ═══════════════════════════════════════════════════════════════════════
   TugWatch 9.99.80 — tug memo on trips
   • Record / edit trip: "📎 Tug memo" — attach the movement memo (photo or PDF).
   • Trip register rows: 📎 opens the memo; 📎+ attaches one straight from the row.
   • Ocean Star tugs (Fortuner, BURAQ II): once the memo is in, Master / admins are
     asked "make the invoice now?", and the row shows 🧾 Invoice until it is billed,
     then the invoice number.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function boss() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin')); }
  function trips() { return Array.isArray(DB.tripRegister) ? DB.tripRegister : []; }
  function byId(id) { return trips().filter(function (t) { return t && t.id === id; })[0]; }
  function osmsTug(t) { try { return !!(t && window.twOsmsTugIds && twOsmsTugIds().indexOf(t.vid) >= 0); } catch (e) { return false; } }
  function invNo(t) { try { return window.twOsmsTripInv ? twOsmsTripInv(t.id) : (t.invNo || ''); } catch (e) { return t.invNo || ''; } }
  var ACCEPT = 'image/*,.pdf,application/pdf';
  var KEEP = null; /* memos kept while the form is open */

  function memoBox() {
    return '<div class="fg" id="tr-memo-wrap" style="margin:10px 0 0"><label class="fl">📎 Tug memo <small style="color:var(--t3)">(movement memo — photo or PDF; needed before invoicing)</small></label>'
      + '<div id="tr-memo-list" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px"></div>'
      + '<input type="file" id="tr-memo" accept="' + ACCEPT + '" multiple class="fi" style="padding:6px"></div>';
  }
  function drawKeep() {
    var b = $i('tr-memo-list'); if (!b) return;
    b.innerHTML = (KEEP || []).map(function (m, i) { return '<span style="display:inline-flex;align-items:center;gap:4px;border:1px solid var(--b2);border-radius:999px;padding:3px 4px 3px 10px;font-size:12.5px"><a href="#" onclick="twTripMemoOpen(' + i + ');return false">📎 ' + E(m.name || 'memo') + '</a><button type="button" class="btn btn-ghost btn-sm" title="Remove" style="padding:0 6px" onclick="twTripMemoDrop(' + i + ')">✕</button></span>'; }).join('');
  }
  window.twTripMemoOpen = function (i) { var m = (KEEP || [])[i]; if (m) openMemo(m); };
  window.twTripMemoDrop = function (i) { if (KEEP) { KEEP.splice(i, 1); drawKeep(); } };
  function openMemo(m) { if (typeof twViewFile === 'function') twViewFile(m.url, m.name || 'Tug memo'); else window.open(m.url, '_blank'); }
  window.twTripMemoView = function (id) {
    var t = byId(id), L = (t && t.memos) || []; if (!L.length) return uiAlert('No tug memo attached to this trip yet.');
    if (L.length === 1) return openMemo(L[0]);
    var old = $i('tw-trmv'); if (old) old.remove();
    var w = document.createElement('div'); w.id = 'tw-trmv'; w.className = 'modal-overlay on'; w.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:9100;padding:12px';
    w.innerHTML = '<div class="modal" style="max-width:420px;width:100%;background:var(--s1,#fff);border-radius:16px;padding:18px"><div style="font-weight:800;margin-bottom:10px">📎 Tug memos</div>'
      + L.map(function (m, i) { return '<div style="padding:6px 0;border-top:1px solid var(--b1)"><a href="#" data-i="' + i + '">📎 ' + E(m.name || ('memo ' + (i + 1))) + '</a></div>'; }).join('')
      + '<div style="text-align:right;margin-top:10px"><button class="btn btn-ghost" onclick="this.closest(\'#tw-trmv\').remove()">Close</button></div></div>';
    document.body.appendChild(w);
    [].forEach.call(w.querySelectorAll('a[data-i]'), function (a) { a.onclick = function (e) { e.preventDefault(); openMemo(L[+a.dataset.i]); }; });
  };

  function upload(files, done) {
    files = [].slice.call(files || []); if (!files.length) return done([]);
    var items = files.map(function (f) { return { file: f, key: 'memo', label: 'Tug memo' }; });
    try { toast('📤 Uploading tug memo…'); } catch (e) {}
    var go = typeof twUploadMany === 'function' ? twUploadMany : function (it, folder, cb) { var out = [], n = it.length; it.forEach(function (x) { uploadAttachment(x.file, folder, function (r) { if (r) out.push({ name: r.name || x.file.name, url: r.url, type: r.type || x.file.type, storage: r.storage, path: r.path, at: new Date().toISOString(), by: CU ? CU.name : '' }); if (--n === 0) cb(out); }); }); };
    go(items, 'trip-memos', function (res) {
      res = (res || []).filter(function (r) { return r && r.url; }).map(function (r) { return { name: r.name, url: r.url, type: r.type, storage: r.storage, path: r.path, at: r.at, by: r.by }; });
      if (res.length < files.length) uiAlert('⚠ ' + (files.length - res.length) + ' memo file(s) did not upload — check the connection and attach again.');
      done(res);
    });
  }
  function afterMemo(t, isNew) {
    try { var h = document.querySelector('.page.on [onclick^="twTripForm"], .page.on [onclick^="twTripSlip"]'); if (h && typeof twRenderTrips === 'function') twRenderTrips(); } catch (e) {}
    if (!isNew || !boss() || !osmsTug(t) || invNo(t) || !window.twOsmsFromTrips) return;
    var ask = 'Tug memo attached for ' + (t.agent || 'this trip') + ' (' + (t.ship || '') + ', ' + (typeof fmtDate === 'function' ? fmtDate(t.date) : t.date) + ').\n\nMake the Ocean Star invoice now?';
    setTimeout(function () { if (typeof uiConfirm === 'function') uiConfirm(ask, function () { twOsmsFromTrips([t.id]); }); else if (confirm(ask)) twOsmsFromTrips([t.id]); }, 450);
  }
  function setMemos(t, keep, added) {
    var had = (t.memos || []).length;
    t.memos = (keep || []).concat(added || []);
    if (!t.memos.length) delete t.memos;
    if (added && added.length) { t.memoAt = Date.now(); t.memoBy = (window.CU && CU.name) || ''; try { audit('Tug memo attached: trip ' + (t.agent || '') + ' (' + (t.ship || '') + ') on ' + t.date, 'var(--accent)'); } catch (e) {} }
    return !had && (t.memos || []).length > 0;
  }

  /* 9.99.83: suggestions that fit what is already filled — agents who worked with this tug first (newest first),
     and the vessels this agent brought first */
  function U(s) { return String(s || '').trim().toUpperCase(); }
  function fill(dl, vals) { if (!dl) return; var seen = {}; dl.innerHTML = vals.map(U).filter(function (v) { if (!v || seen[v]) return false; seen[v] = 1; return true; }).map(function (v) { return '<option value="' + E(v) + '">'; }).join(''); } /* in capitals, as the boxes save them */
  function smartLists() {
    var vid = ($i('tr-vid') || {}).value, ag = U(($i('tr-agent') || {}).value), ag2 = U(($i('tr-agent2') || {}).value);
    var T = trips().filter(Boolean).slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    var agents = [], ships = [], other = [];
    T.forEach(function (t) { if (t.vid === vid) agents.push(t.agent, t.agent2); });
    T.forEach(function (t) { agents.push(t.agent, t.agent2); });
    T.forEach(function (t) { var mine = ag && (U(t.agent) === ag || U(t.agent2) === ag || (ag2 && (U(t.agent) === ag2 || U(t.agent2) === ag2))); (mine ? ships : other).push.apply(mine ? ships : other, t.sts ? [t.ship1, t.ship2] : [t.ship]); });
    fill($i('tr-agents'), agents); fill($i('tr-ships'), ships.concat(other));
  }

  /* quick attach from the row */
  window.twTripMemoAdd = function (id) {
    var t = byId(id); if (!t) return;
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = ACCEPT; inp.multiple = true; inp.style.display = 'none'; document.body.appendChild(inp);
    inp.onchange = function () {
      var fs = inp.files; inp.remove();
      upload(fs, function (res) { if (!res.length) return; var t2 = byId(id); if (!t2) return; var first = setMemos(t2, t2.memos || [], res); saveDB(); try { toast('✅ Tug memo attached', 'var(--ok)'); } catch (e) {} afterMemo(t2, first); });
    };
    inp.click();
  };

  function hook() {
    if (typeof window.twTripForm !== 'function' || typeof window.twTripSave !== 'function' || typeof window.twRenderTrips !== 'function') return false;
    if (window.twTripForm.__memo) return true;
    var form0 = window.twTripForm;
    window.twTripForm = function (id) {
      var r = form0.apply(this, arguments);
      var w = $i('tw-trip'); if (!w || $i('tr-memo-wrap')) return r;
      var t = id ? byId(id) : null; KEEP = JSON.parse(JSON.stringify((t && t.memos) || []));
      var anchor = $i('tr-fuel'); if (anchor) anchor.insertAdjacentHTML('beforebegin', memoBox()); drawKeep();
      try { smartLists(); ['tr-vid', 'tr-agent', 'tr-agent2'].forEach(function (k) { var e = $i(k); if (e) { e.addEventListener('change', smartLists); e.addEventListener('blur', smartLists); } }); } catch (e) {}
      return r;
    };
    window.twTripForm.__memo = 1;
    var save0 = window.twTripSave;
    window.twTripSave = function (id) {
      var inp = $i('tr-memo'), files = inp && inp.files ? [].slice.call(inp.files) : [], keep = (KEEP || []).slice();
      var before = {}; trips().forEach(function (t) { if (t) before[t.id] = 1; });
      var r = save0.apply(this, arguments);
      if ($i('tw-trip')) return r; /* not saved (a field was missing) */
      var t = id ? byId(id) : trips().filter(function (x) { return x && !before[x.id]; }).pop();
      if (!t) return r;
      var hadBefore = (t.memos || []).length > 0;
      var changed = JSON.stringify(keep) !== JSON.stringify(t.memos || []);
      if (changed && !files.length) { setMemos(t, keep, []); saveDB(); }
      if (files.length) upload(files, function (res) { var t2 = byId(t.id); if (!t2) return; setMemos(t2, keep, res); saveDB(); if (res.length) try { toast('✅ Tug memo attached', 'var(--ok)'); } catch (e) {} afterMemo(t2, !hadBefore && res.length > 0); });
      else if (!id && osmsTug(t) && boss()) setTimeout(function () { try { toast('📎 Attach the tug memo to this trip to invoice it', 'var(--warn)'); } catch (e) {} }, 700);
      KEEP = null;
      return r;
    };
    var render0 = window.twRenderTrips;
    window.twRenderTrips = function () { var r = render0.apply(this, arguments); try { decorate(); } catch (e) { console.warn('memo rows', e); } return r; };
    try { decorate(); } catch (e) {}
    return true;
  }
  function decorate() {
    var B = boss();
    [].forEach.call(document.querySelectorAll('button[onclick^="twTripSlip(\'"]'), function (btn) {
      var cell = btn.parentElement; if (!cell || cell.querySelector('.tr-memo-b')) return;
      var id = (btn.getAttribute('onclick').match(/twTripSlip\('([^']+)'/) || [])[1], t = id && byId(id); if (!t) return;
      var has = (t.memos || []).length, o = osmsTug(t), no = o ? invNo(t) : '';
      var h = has ? '<button class="btn btn-ghost btn-sm tr-memo-b" title="Open the tug memo" onclick="twTripMemoView(\'' + id + '\')">📎</button>'
        : '<button class="btn btn-ghost btn-sm tr-memo-b" title="Attach the tug memo" style="' + (o ? 'color:#b45309;font-weight:800' : '') + '" onclick="twTripMemoAdd(\'' + id + '\')">📎+</button>';
      if (o && B) h += no ? '<span class="tr-memo-inv" title="Invoiced" style="font-size:11px;font-weight:700;color:var(--ok);white-space:nowrap;margin-left:4px">🧾 ' + E(String(no).split('/').pop()) + '</span>'
        : (has ? '<button class="btn btn-primary btn-sm tr-memo-inv" title="Make the Ocean Star invoice" onclick="twOsmsFromTrips([\'' + id + '\'])">🧾 Invoice</button>' : '');
      btn.insertAdjacentHTML('beforebegin', h);
    });
  }
  if (!hook()) { var n = 0, iv = setInterval(function () { if (hook() || ++n > 60) clearInterval(iv); }, 500); }
})();
