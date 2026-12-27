/* ═══════════════════════════════════════════════════════════════════════
   🧹 Data clean-up check (9.99.46) — Master only
   A review list, nothing happens by itself:
   • Test entries — names like TEST, DUMMY, SAMPLE, ASDF, XXX
   • Empty entries — saved with nothing filled in except id / date / who
   • Duplicates — opens the existing 🔍 Duplicate finder
   You tick what should go. Before anything is deleted a cloud restore
   point is saved; if that fails, nothing is deleted.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function isM() { return window.CU && CU.role === 'master'; }
  var SKIP = /^(auditLog|alertLog|problemReports|recHistory|loginLog|secLog|chat|messages|notifications|presence|syncLog|speed)/i;
  var NAMEF = ['name', 'title', 'item', 'ship', 'description', 'what', 'port', 'vesselName', 'supplier', 'vendor', 'subject', 'job'];
  var TEST = /(^|[^a-z])(test(ing)?|dummy|sample|asdf|qwerty|xxx+|abc ?123|lorem)([^a-z]|$)/i;
  var BORING = /^(id|_.*|createdAt|updatedAt|created|updated|at|by|addedBy|createdBy|date|company|companyId|vessel|vesselId|vid|status|type|ts|rev|sig|storage)$/;
  function label(r) { for (var i = 0; i < NAMEF.length; i++) if (r[NAMEF[i]]) return String(r[NAMEF[i]]).slice(0, 60); return r.id ? String(r.id) : '(no name)'; }
  function filled(v) { if (v == null || v === '' || v === 0 || v === false) return false; if (Array.isArray(v)) return v.some(filled); if (typeof v === 'object') return Object.keys(v).some(function (k) { return filled(v[k]); }); return String(v).trim() !== ''; }
  function scan() {
    var out = [];
    Object.keys(window.DB || {}).forEach(function (col) {
      var A = DB[col]; if (!Array.isArray(A) || SKIP.test(col)) return;
      A.forEach(function (r, i) {
        if (!r || typeof r !== 'object') return;
        var why = null;
        var keys = Object.keys(r).filter(function (k) { return !BORING.test(k); });
        if (!keys.some(function (k) { return filled(r[k]); })) why = 'empty';
        else if (NAMEF.some(function (f) { return r[f] && TEST.test(String(r[f])); })) why = 'test';
        if (why) out.push({ col: col, i: i, r: r, why: why, t: label(r), d: String(r.date || r.createdAt || r.at || '').slice(0, 10) });
      });
    });
    return out;
  }
  window.twCleanupCheck = function () {
    if (!isM()) return toast('Master only', 'var(--warn)');
    var L = scan(), by = {};
    L.forEach(function (x, n) { x.n = n; (by[x.col] = by[x.col] || []).push(x); });
    var cols = Object.keys(by).sort();
    var h = '<div style="font-size:13px;color:var(--t3);margin-bottom:8px">Found <b>' + L.filter(function (x) { return x.why === 'test'; }).length + '</b> test entries and <b>' + L.filter(function (x) { return x.why === 'empty'; }).length + '</b> empty entries. Tick what should go — a restore point is saved first. Duplicates: <button class="btn btn-ghost btn-sm" onclick="document.getElementById(\'tw-cln\').remove();twDupFinder&&twDupFinder()">🔍 Duplicate finder</button></div>'
      + (cols.length ? cols.map(function (c) {
        return '<div style="margin-top:10px;font-weight:700">' + E(c) + ' <span style="font-weight:400;color:var(--t3)">(' + by[c].length + ')</span> <a href="#" onclick="event.preventDefault();[].forEach.call(document.querySelectorAll(\'#tw-cln [data-c=&quot;' + E(c) + '&quot;]\'),function(b){b.checked=true})" style="font-size:12px;font-weight:400">tick all</a></div>'
          + by[c].map(function (x) { return '<label style="display:flex;gap:8px;align-items:center;font-size:13px;padding:3px 0"><input type="checkbox" data-n="' + x.n + '" data-c="' + E(c) + '"><span style="font-size:11px;padding:1px 6px;border-radius:8px;background:' + (x.why === 'test' ? '#fef3c7' : '#e5e7eb') + '">' + (x.why === 'test' ? 'test' : 'empty') + '</span>' + E(x.t) + (x.d ? ' <small style="color:var(--t3)">' + E(x.d) + '</small>' : '') + '</label>'; }).join('');
      }).join('') : '<div style="padding:16px 0">✅ Nothing to clean — no test or empty entries found.</div>')
      + (cols.length ? '<button class="btn btn-danger" id="cln-go" style="margin-top:14px">🗑 Delete ticked (restore point first)</button>' : '');
    var o = $i('tw-cln'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'tw-cln'; o.className = 'overlay on';
    o.innerHTML = '<div class="modal" style="max-width:720px"><div class="modal-hdr"><div class="modal-title">🧹 Data clean-up check</div><button class="modal-close" onclick="document.getElementById(\'tw-cln\').remove()">✕</button></div><div class="modal-body" style="max-height:70vh;overflow:auto">' + h + '</div></div>';
    o.onclick = function (e) { if (e.target === o) o.remove(); };
    document.body.appendChild(o);
    var go = $i('cln-go'); if (!go) return;
    go.onclick = function () {
      var pick = [].slice.call(o.querySelectorAll('input[data-n]:checked')).map(function (c) { return L[+c.getAttribute('data-n')]; });
      if (!pick.length) return uiAlert('Tick at least one entry.');
      if (!confirm('Delete ' + pick.length + ' entr' + (pick.length > 1 ? 'ies' : 'y') + '?\n\nA cloud restore point is saved first, so this can be undone from Backup.')) return;
      go.disabled = true; go.textContent = '💾 Saving a restore point…';
      var rp = typeof twCreateCloudRestorePoint === 'function' ? twCreateCloudRestorePoint('Before data clean-up (' + pick.length + ')') : Promise.resolve(false);
      rp.then(function (ok) {
        if (!ok) { go.disabled = false; go.textContent = '🗑 Delete ticked (restore point first)'; return uiAlert('The restore point could not be saved, so nothing was deleted. Check the connection and try again.'); }
        var cols2 = {};
        pick.forEach(function (x) { var A = DB[x.col], k = A.indexOf(x.r); if (k >= 0) { A.splice(k, 1); cols2[x.col] = 1; } });
        try { saveDB(); TWSync.syncNow(Object.keys(cols2)); } catch (e) {}
        try { audit('🧹 Clean-up: ' + pick.length + ' test/empty entries deleted (' + Object.keys(cols2).join(', ') + ') — restore point saved first', 'var(--warn)'); } catch (e) {}
        toast('🧹 ' + pick.length + ' deleted — restore point saved', 'var(--ok)'); o.remove();
      });
    };
  };
  try { TWUI.ensure('cln-btn', function () { var l = document.querySelector('#p-master-controls.on .tw-mc-links'); if (!l || l.querySelector('.tw-cln-btn')) return; l.insertAdjacentHTML('afterbegin', '<button class="tw-mc-l tw-cln-btn" onclick="twCleanupCheck()"><span>🧹</span>Data clean-up check</button>'); }); } catch (e) {}
})();
