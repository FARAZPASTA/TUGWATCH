/* ═══════════════════════════════════════════════════════════════════════
   🔎 Data check — has anything gone missing?
   Compares the live data with the cloud restore points (one is made on the
   first open of every new version, up to 14 kept). Lists, per list, the
   records that were in a restore point and are not here now, says which of
   those were deleted on purpose (Recycle bin), and puts the others back —
   only the missing ones, nothing is overwritten. Master only.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  var SKIP = /^(recentDeletions|auditLog|actLog|activityLog|syncLog|problemReports|chat|threads|notifications|loginLog|seclog|presence|_.*|masterConfig|lastSeen)$/;
  function asList(v) {
    if (Array.isArray(v)) return v.filter(function (x) { return x && typeof x === 'object'; });
    if (v && typeof v === 'object') { var vals = Object.keys(v).map(function (k) { return v[k]; }); if (vals.length && vals.every(function (x) { return x && typeof x === 'object' && x.id != null; })) return vals; }
    return null;
  }
  function isMap(v) { return v && typeof v === 'object' && !Array.isArray(v) && !asList(v); }
  function label(r) { return r.name || r.title || r.item || r.invNo || r.type || r.no || r.ndcNo || r.adviceNo || r.ref || r.desc || r.crewName || r.what || r.id; }
  function when(r) { return String(r.date || r.invDate || r.sailDate || r.issueDate || r.due || r.createdAt || '').slice(0, 10); }
  function vn(id) { try { return id ? vname(id) || id : ''; } catch (e) { return id || ''; } }

  function compare(data) {
    var out = [], trash = {};
    (window.DB.recentDeletions || []).forEach(function (t) { if (t && t.item && t.item.id != null) trash[t.col + '|' + t.item.id] = t; });
    Object.keys(data || {}).forEach(function (k) {
      if (SKIP.test(k)) return;
      var b = data[k], now = DB[k], bl = asList(b);
      if (bl) {
        var nl = asList(now) || [], have = {};
        nl.forEach(function (r) { if (r.id != null) have[r.id] = 1; });
        var miss = bl.filter(function (r) { return r.id != null && !have[r.id]; });
        if (miss.length) out.push({ col: k, kind: 'list', then: bl.length, now: nl.length, miss: miss.map(function (r) { var t = trash[k + '|' + r.id]; return { id: r.id, rec: r, trash: t }; }) });
      } else if (isMap(b)) {
        var nm = (now && typeof now === 'object') ? now : {};
        var mk = Object.keys(b).filter(function (x) { return b[x] && typeof b[x] === 'object' && !(x in nm); });
        if (mk.length) out.push({ col: k, kind: 'map', then: Object.keys(b).length, now: Object.keys(nm).length, miss: mk.map(function (x) { return { id: x, rec: b[x] }; }) });
      }
    });
    return out.sort(function (a, b) { return b.miss.length - a.miss.length; });
  }

  var CACHE = {};
  function load(key) {
    if (CACHE[key]) return Promise.resolve(CACHE[key]);
    return FB_DB.ref('tugwatch_backups/' + key + '/data').once('value').then(function (s) { CACHE[key] = s.val() || {}; return CACHE[key]; });
  }

  window.twDataCheck = function () {
    if (!window.CU || CU.role !== 'master') { toast('Master only'); return; }
    if (typeof FB_DB === 'undefined' || !FB_DB) { uiAlert('Not connected to the cloud — try again when 🟢 Live.'); return; }
    window.__twBox('tw-dck', '🔎 Data check', 'Finds records that were in a cloud restore point and are not in TugWatch now.', '<div id="dck-b">Loading restore points…</div>', 900);
    FB_DB.ref('tugwatch_backups_meta/history').once('value').then(function (s) {
      var H = s.val() || {}, keys = Object.keys(H).sort().reverse();
      if (!keys.length) { $i('dck-b').innerHTML = 'No restore points in the cloud yet.'; return; }
      $i('dck-b').innerHTML = '<div style="margin-bottom:10px"><button class="btn btn-outline btn-sm" onclick="twDeleteLog()">🗒 Who deleted what (deletion log)</button></div><div style="font-size:13px;margin-bottom:8px">Pick a restore point to compare with today, or check the last 5 together (records missing in any of them).</div>'
        + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px"><button class="btn btn-primary btn-sm" id="dck-all">🔎 Check the last 5 together</button></div>'
        + keys.slice(0, 14).map(function (k) { var m = H[k] || {}; return '<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 2px;border-bottom:1px solid var(--b1);font-size:13px"><span>🕒 <b>' + E(m.formattedTime || k) + '</b> · ' + E(m.reason || '') + ' · by ' + E(m.by || '?') + '</span><button class="btn btn-ghost btn-sm" data-dk="' + E(k) + '">Compare</button></div>'; }).join('')
        + '<div id="dck-r" style="margin-top:12px"></div>';
      document.querySelectorAll('#tw-dck [data-dk]').forEach(function (b) { b.onclick = function () { run([b.getAttribute('data-dk')], H); }; });
      $i('dck-all').onclick = function () { run(keys.slice(0, 5), H); };
    }).catch(function (e) { $i('dck-b').innerHTML = 'Could not read the restore points: ' + E(e.message || e); });
  };

  function run(keys, H) {
    var r = $i('dck-r'); r.innerHTML = '⏳ Downloading ' + keys.length + ' restore point(s)… this can take a minute on a slow line.';
    var res = {}, order = [];
    keys.reduce(function (p, k) { return p.then(function () { return load(k).then(function (d) { compare(d).forEach(function (c) { if (!res[c.col]) { res[c.col] = { col: c.col, kind: c.kind, then: c.then, now: c.now, miss: {}, from: {} }; order.push(c.col); } c.miss.forEach(function (m) { if (!res[c.col].miss[m.id]) { res[c.col].miss[m.id] = m; res[c.col].from[m.id] = (H[k] || {}).formattedTime || k; } }); }); r.innerHTML = '⏳ Checked ' + (keys.indexOf(k) + 1) + ' of ' + keys.length + '…'; }); }); }, Promise.resolve())
      .then(function () { draw(order.map(function (c) { return res[c]; })); })
      .catch(function (e) { r.innerHTML = 'Could not download: ' + E(e.message || e); });
  }

  function draw(R) {
    var r = $i('dck-r');
    var real = R.map(function (c) { var M = Object.keys(c.miss).map(function (id) { return c.miss[id]; }); return { c: c, all: M, lost: M.filter(function (m) { return !m.trash; }), del: M.filter(function (m) { return m.trash; }) }; }).filter(function (x) { return x.all.length; });
    if (!real.length) { r.innerHTML = '<div style="color:var(--ok);font-weight:700;font-size:15px">✅ Nothing is missing — every record in these restore points is in TugWatch now.</div>'; return; }
    r.innerHTML = '<div style="font-size:13px;margin-bottom:8px">“Deleted on purpose” means it is in the Recycle bin with who and when. The others disappeared without a delete — those are the ones to put back.</div>'
      + real.map(function (x, i) {
        return '<details class="data-card" style="padding:9px 12px;margin-bottom:8px;border-left:4px solid ' + (x.lost.length ? '#dc2626' : '#94a3b8') + '"' + (x.lost.length ? ' open' : '') + '><summary style="cursor:pointer"><b>' + E(x.c.col) + '</b> — ' + (x.lost.length ? '<b style="color:#dc2626">' + x.lost.length + ' missing</b>' : '') + (x.del.length ? (x.lost.length ? ' · ' : '') + x.del.length + ' deleted on purpose' : '') + ' <span style="font-size:12px;color:var(--t3)">(now ' + x.c.now + ')</span>'
          + (x.lost.length ? ' <button class="btn btn-primary btn-sm" data-put="' + i + '" style="margin-left:8px">↩️ Put back ' + x.lost.length + '</button>' : '') + '</summary>'
          + x.all.slice(0, 80).map(function (m) { var rec = m.rec || {}; return '<div style="font-size:12.5px;padding:3px 0;border-top:1px solid var(--b1)">' + (m.trash ? '🗑 ' : '❗ ') + '<b>' + E(String(label(rec)).slice(0, 60)) + '</b>' + (rec.vessel ? ' · ' + E(vn(rec.vessel)) : '') + (when(rec) ? ' · ' + E(when(rec)) : '') + (m.trash ? ' <span style="color:var(--t3)">— deleted by ' + E(m.trash.deletedBy || '?') + ' ' + E(String(m.trash.deletedAt || '').slice(0, 10)) + '</span>' : ' <span style="color:var(--t3)">— last seen in ' + E(x.c.from[m.id] || '') + '</span>') + '</div>'; }).join('') + (x.all.length > 80 ? '<div style="font-size:12px;color:var(--t3)">…and ' + (x.all.length - 80) + ' more</div>' : '')
          + '</details>';
      }).join('');
    document.querySelectorAll('#dck-r [data-put]').forEach(function (b) { b.onclick = function (e) { e.preventDefault(); putBack(real[+b.getAttribute('data-put')]); }; });
  }

  function putBack(x) {
    var col = x.c.col, L = x.lost;
    if (!confirm('Put back ' + L.length + ' missing record(s) into “' + col + '”?\n\nOnly records that are missing are added. Nothing that is there now is changed. A restore point is made first.')) return;
    toast('Making a restore point first…', 'var(--accent)');
    (window.twCreateCloudRestorePoint ? twCreateCloudRestorePoint('before putting back ' + col) : Promise.resolve(true)).then(function () {
      if (x.c.kind === 'map') { if (!DB[col] || typeof DB[col] !== 'object' || Array.isArray(DB[col])) DB[col] = {}; L.forEach(function (m) { if (!(m.id in DB[col])) DB[col][m.id] = m.rec; }); }
      else { if (!Array.isArray(DB[col])) DB[col] = asList(DB[col]) || []; var have = {}; DB[col].forEach(function (r) { if (r && r.id != null) have[r.id] = 1; }); L.forEach(function (m) { if (!have[m.id]) DB[col].push(m.rec); }); }
      try { saveDB(); TWSync.syncNow([col]); audit('↩️ Data check: put back ' + L.length + ' missing record(s) in ' + col, 'var(--ok)'); } catch (e) {}
      toast('↩️ ' + L.length + ' record(s) put back in ' + col + ' ✓', 'var(--ok)');
      x.lost = []; var p = document.querySelector('.page.on'); try { if (p) showPage(p.id.replace(/^p-/, '')); } catch (e) {}
      $i('dck-r').insertAdjacentHTML('afterbegin', '<div style="color:var(--ok);font-weight:700;margin-bottom:8px">✅ ' + E(col) + ': ' + L.length + ' record(s) put back.</div>');
    });
  }

  /* 9.99.27: every deletion sent to the cloud is logged with who, device and version */
  window.twDeleteLog = function () {
    if (!window.CU || CU.role !== 'master') return;
    window.__twBox('tw-dlog', '🗒 Deletion log', 'Every deletion sent to the cloud from 9.99.27 on: when, who, which list, how many, from which app version and device.', '<div id="dlog-b">Loading…</div>', 900);
    FB_DB.ref('tugwatch_meta/deleteLog').limitToLast(300).once('value').then(function (s) {
      var A = []; s.forEach(function (c) { A.push(c.val()); }); A.reverse();
      var q = '<input class="fi" id="dlog-q" placeholder="🔍 list name or person (e.g. scrap)" style="margin-bottom:8px">';
      function draw(f) { f = String(f || '').toUpperCase(); $i('dlog-l').innerHTML = A.filter(function (x) { return !f || (x.col + ' ' + x.by).toUpperCase().indexOf(f) >= 0; }).map(function (x) { var dev = /iPhone|iPad/.test(x.ua) ? '📱 iPhone/iPad' : /Android/.test(x.ua) ? '📱 Android' : /Mac/.test(x.ua) ? '💻 Mac' : /Windows/.test(x.ua) ? '💻 Windows' : '?'; return '<div style="font-size:12.5px;padding:5px 2px;border-bottom:1px solid var(--b1)"><b>' + new Date(x.at).toLocaleString('en-IN') + '</b> · <b>' + E(x.col) + '</b> · ' + x.n + ' record(s) · by <b>' + E(x.by) + '</b> · v' + E(x.ver) + ' · ' + dev + '</div>'; }).join('') || '<div style="color:var(--t3)">Nothing logged yet.</div>'; }
      $i('dlog-b').innerHTML = q + '<div id="dlog-l"></div>'; $i('dlog-q').oninput = function () { draw(this.value); }; draw('');
    }).catch(function (e) { $i('dlog-b').textContent = 'Could not read the log: ' + (e.message || e); });
  };
  try { TWUI.ensure('tw-dck-mc', function () { var l = document.querySelector('#p-master-controls .tw-mc-links'); if (l && !l.querySelector('.tw-dck-m')) l.insertAdjacentHTML('afterbegin', '<button class="tw-mc-l tw-dck-m" onclick="twDataCheck()"><span>🔎</span>Data check</button>'); }); } catch (e) {}
})();
