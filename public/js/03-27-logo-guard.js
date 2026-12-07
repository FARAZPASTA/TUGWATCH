/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.23.0 — company logos: find them again, and never lose them again
   What went wrong: when this browser's quick storage was full, TugWatch saved a "light"
   copy with logos blanked out. Later that copy could be loaded, and the blank logos were
   saved to the cloud — so the logos vanished on every device. (Fixed in 01-02: no light copy.)
   • Guard: a logo / stamp / letterhead that a company had cannot silently turn blank any more.
   • "🔎 Find lost logos": looks through the daily cloud restore points and puts back
     logos, stamps and letterheads that are now missing.
   ═══════════════════════════════════════════════════════════════════════ */
var TW_CO_IMG_KEYS = ['logo', 'stamp', 'stampImage', 'letterheadImage', 'letterheadPage', 'letterhead'];
var __twCoImg = {};            /* company id → { field: value } last known non-empty */
function twCoImgRemember() {
  (DB.companies || []).forEach(function (c) {
    if (!c || !c.id) return;
    var m = __twCoImg[c.id] = __twCoImg[c.id] || {};
    TW_CO_IMG_KEYS.forEach(function (k) { if (typeof c[k] === 'string' && c[k].length > 20) m[k] = c[k]; });
  });
}
function twCoImgGuard() {
  if (window.__twImgClearOK && Date.now() - window.__twImgClearOK < 120000) { twCoImgRemember(); return 0; }
  var fixed = 0;
  (DB.companies || []).forEach(function (c) {
    if (!c || !c.id || !__twCoImg[c.id]) return;
    var m = __twCoImg[c.id];
    TW_CO_IMG_KEYS.forEach(function (k) { if (m[k] && !(typeof c[k] === 'string' && c[k].length > 20)) { c[k] = m[k]; fixed++; } });
  });
  if (fixed) console.warn('TugWatch: kept ' + fixed + ' company image(s) that were about to be blanked');
  twCoImgRemember();
  return fixed;
}
window.twCoImgGuard = twCoImgGuard;
(function () {
  /* remember what is there once the app has loaded, and whenever someone else's change arrives */
  setTimeout(twCoImgRemember, 3000); setInterval(twCoImgRemember, 30000);
  if (typeof saveDB === 'function') {
    var o = saveDB;
    saveDB = window.saveDB = function () { try { twCoImgGuard(); } catch (e) {} return o.apply(this, arguments); };
  }
  /* removing a letterhead / logo on purpose is still allowed */
  ['clearCompanyLetterhead', 'removeCompanyMandatoryDoc', 'twLhDelete', 'twStampDelete'].forEach(function (fn) {
    if (typeof window[fn] !== 'function') return;
    var f = window[fn];
    window[fn] = function () { window.__twImgClearOK = Date.now(); return f.apply(this, arguments); };
  });
})();

/* ───────── find lost logos in the cloud restore points ───────── */
function twFindLostLogos() {
  if (!window.CU || !/master|admin/.test(CU.role)) return uiAlert('Only Master / Fleet Admin can do this.');
  if (!FB_READY || !FB_DB) return uiAlert('Cloud not connected — try again when online.');
  var norm = function (s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); };
  var missing = function (c, k) { return !(typeof c[k] === 'string' && c[k].length > 20); };
  var want = (DB.companies || []).filter(function (c) { return c && (missing(c, 'logo') || (missing(c, 'stampImage') && missing(c, 'stamp'))); });
  if (!want.length) return toast('Every company already has its logo and stamp ✓', 'var(--ok)');
  var old = document.getElementById('tw-lostlogo'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-lostlogo'; m.className = 'overlay on'; m.style.zIndex = 10060;
  m.innerHTML = '<div class="modal" style="max-width:620px;max-height:90vh;display:flex;flex-direction:column"><div class="modal-title">🔎 Find lost logos</div><div class="modal-sub" id="tw-ll-st">Looking through the daily restore points…</div><div id="tw-ll-body" style="overflow:auto;flex:1;min-height:0"></div><div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-lostlogo\').remove()">Close</button><button class="btn btn-primary" id="tw-ll-go" disabled>Put them back</button></div></div>';
  document.body.appendChild(m);
  var st = m.querySelector('#tw-ll-st'), body = m.querySelector('#tw-ll-body'), found = {};   /* company id → {field: {v, from}} */
  FB_DB.ref('tugwatch_backups_meta/history').once('value').then(function (s) {
    var keys = Object.keys(s.val() || {}).sort().reverse().slice(0, 30);
    if (!keys.length) { st.textContent = 'No restore points found in the cloud.'; return; }
    var i = 0;
    return (function next() {
      if (i >= keys.length) return;
      var key = keys[i++];
      st.textContent = 'Checking restore point ' + i + ' of ' + keys.length + ' (' + key.replace('snapshot_', '').slice(0, 10) + ')…';
      return FB_DB.ref('tugwatch_backups/' + key + '/data/companies').once('value').then(function (cs) {
        var arr = cs.val(); arr = Array.isArray(arr) ? arr : arr ? Object.values(arr) : [];
        want.forEach(function (c) {
          var b = arr.filter(function (x) { return x && x.id === c.id; })[0] || arr.filter(function (x) { return x && norm(x.name) === norm(c.name); })[0];
          if (!b) return;
          var f = found[c.id] = found[c.id] || {};
          TW_CO_IMG_KEYS.forEach(function (k) { if (missing(c, k) && !f[k] && typeof b[k] === 'string' && b[k].length > 20) f[k] = { v: b[k], from: key.replace('snapshot_', '').slice(0, 10) }; });
        });
      }).catch(function (e) { console.warn('restore point', key, e); }).then(next);
    })();
  }).then(function () {
    var ids = Object.keys(found).filter(function (id) { return Object.keys(found[id]).length; });
    if (!ids.length) { st.textContent = 'No older copy of the missing logos was found. Please add them again with “+ Logo” (it takes a few seconds each).'; return; }
    st.textContent = 'Found in older restore points — tick what to put back:';
    body.innerHTML = ids.map(function (id) {
      var c = (DB.companies || []).filter(function (x) { return x && x.id === id; })[0];
      return '<div style="border:1px solid var(--b2);border-radius:10px;padding:10px;margin-bottom:8px"><b>' + esc(c ? c.name : id) + '</b>' + Object.keys(found[id]).map(function (k) {
        var x = found[id][k], img = /^data:image|^https?:/.test(x.v) && !/^data:application\/pdf/.test(x.v);
        return '<label style="display:flex;gap:10px;align-items:center;margin-top:8px;font-size:12.5px"><input type="checkbox" checked data-ll="' + id + '|' + k + '">' + (img ? '<img src="' + x.v + '" style="width:54px;height:54px;object-fit:contain;border:1px solid var(--b2);border-radius:8px;background:#fff">' : '📄') + '<span>' + ({ logo: 'Logo', stamp: 'Stamp / seal', stampImage: 'Stamp / seal', letterheadImage: 'Letterhead', letterheadPage: 'Letterhead page', letterhead: 'Letterhead' }[k] || k) + ' <span style="color:var(--t3)">· from ' + x.from + '</span></span></label>';
      }).join('') + '</div>';
    }).join('');
    var go = m.querySelector('#tw-ll-go'); go.disabled = false;
    go.onclick = function () {
      var n = 0;
      m.querySelectorAll('input[data-ll]:checked').forEach(function (i) {
        var p = i.getAttribute('data-ll').split('|'), c = (DB.companies || []).filter(function (x) { return x && x.id === p[0]; })[0];
        if (c && found[p[0]][p[1]]) { c[p[1]] = found[p[0]][p[1]].v; n++; }
      });
      if (!n) return;
      twCoImgRemember(); saveDB(); m.remove();
      try { renderCompanies(); } catch (e) {}
      audit('Restored ' + n + ' company logo / stamp / letterhead image(s) from restore points', 'var(--ok)');
      toast(n + ' image(s) put back ✓', 'var(--ok)');
    };
  }).catch(function (e) { st.textContent = 'Could not read restore points: ' + (e && e.message || e); });
}
window.twFindLostLogos = twFindLostLogos;

/* a button on the Companies page when any company has no logo */
(function () {
  if (typeof renderCompanies !== 'function') return;
  var o = renderCompanies;
  renderCompanies = window.renderCompanies = function () {
    var r = o.apply(this, arguments);
    try {
      var hdr = document.querySelector('#p-companies .page-hdr'); if (!hdr || !window.CU || !/master|admin/.test(CU.role)) return r;
      var miss = (DB.companies || []).filter(function (c) { return c && !(typeof c.logo === 'string' && c.logo.length > 20); }).length;
      var b = document.getElementById('tw-ll-btn');
      if (!miss) { if (b) b.remove(); return r; }
      if (!b) { b = document.createElement('button'); b.id = 'tw-ll-btn'; b.className = 'btn btn-outline'; b.onclick = twFindLostLogos; hdr.insertBefore(b, hdr.children[1] || null); }
      b.textContent = '🔎 Find lost logos (' + miss + ')';
    } catch (e) {}
    return r;
  };
})();
