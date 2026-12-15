/* ═══════════════════════════════════════════════════════════════════════
   9.66 — Missing documents: choose "not applicable" right in the list
   • In Alerts, every missing document in a "N documents not uploaded" line
     is a chip. Tap the ones the vessel does not need → "🚫 Mark N not
     applicable". Undo straight after. Tap "✓ needed" to keep the rest.
   • 📋 Fleet grid: every required document × every vessel on one screen,
     tick = needed, untick = not applicable; a whole row or column at once.
   Uses the same vessel.critNA flags as before, so Alerts, Vault, Critical
   list and the daily email all follow.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function folders() { return (typeof TVX_FOLDERS !== 'undefined' ? TVX_FOLDERS : []).filter(function (f) { return f && f[3]; }); }
  function fol(k) { return folders().filter(function (f) { return f[0] === k; })[0] || [k, '📄', k]; }
  function ves(id) { return (DB.vessels || []).filter(function (v) { return v && v.id === id; })[0]; }
  function canSet() { if (window.CU && (CU.role === 'master' || CU.role === 'admin')) return true; var r = typeof twAccRights === 'function' ? twAccRights('vault') : null; return !!(r && r.e); }
  function stOf(v, k) { if (v.critNA && v.critNA[k]) return 'na'; try { return twFolderStatus(v, k).s; } catch (e) { return 'miss'; } }
  function refresh() { try { renderAlertsCentre(); } catch (e) {} }
  function commit(changes, label) {
    saveDB(); try { TWSync.syncNow(['vessels']); } catch (e) {}
    try { audit(label, 'var(--t3)'); } catch (e) {}
    refresh();
  }

  var css = document.createElement('style');
  css.textContent = '.tw-nac{display:flex;flex-wrap:wrap;gap:5px;margin:5px 0 3px}'
    + '.tw-nachip{border:1px solid var(--b2,#cbd5e1);background:var(--s1,#fff);border-radius:999px;padding:4px 10px;font-size:12.5px;font-weight:600;cursor:pointer;color:var(--t1,#0f172a);line-height:1.3}'
    + '.tw-nachip:hover{border-color:#dc2626}.tw-nachip.sel{background:#fee2e2;border-color:#dc2626;color:#991b1b;text-decoration:line-through}'
    + '.tw-nabar{display:none;gap:6px;align-items:center;flex-wrap:wrap;margin-top:4px}.tw-nabar.on{display:flex}'
    + '.tw-nag td,.tw-nag th{padding:6px 8px;border-bottom:1px solid var(--b1,#e2e8f0);font-size:12.5px;text-align:center}.tw-nag th{position:sticky;top:0;background:var(--s1,#fff);z-index:1}'
    + '.tw-nag td:first-child,.tw-nag th:first-child{text-align:left;position:sticky;left:0;background:var(--s1,#fff)}'
    + '.tw-nag input{width:18px;height:18px;accent-color:#16a34a;cursor:pointer}.tw-nag .na{background:#fef2f2}';
  document.head.appendChild(css);

  /* ───────────── chips in the alert line ───────────── */
  if (typeof twAlRow === 'function') {
    var orow = twAlRow;
    twAlRow = window.twAlRow = function (it) {
      var h = orow.apply(this, arguments);
      if (!it || it.kind !== 'Missing document' || !it.vid) return h;
      var keys = String(it.key || '').split('|')[2]; keys = keys ? keys.split(',') : []; if (!keys.length) return h;
      var chips = keys.map(function (k) { var f = fol(k); return '<button class="tw-nachip" data-k="' + E(k) + '" title="Tap if ' + E(it.who) + ' does not need this">' + E(f[1] || '') + ' ' + E(f[2]) + '</button>'; }).join('');
      var head = '<b>' + keys.length + ' document' + (keys.length > 1 ? 's' : '') + ' not uploaded' + (canSet() ? ' — tap the ones this vessel does <u>not</u> need' : '') + '</b>';
      var bar = '<div class="tw-nabar" data-v="' + E(it.vid) + '"><button class="btn btn-sm" style="background:#dc2626;color:#fff" data-act="apply">🚫 Mark not applicable</button><button class="btn btn-ghost btn-sm" data-act="all">Select all</button><button class="btn btn-ghost btn-sm" data-act="none">Clear</button></div>';
      var what = '<b>' + twEsc(it.what) + '</b>';
      if (h.indexOf(what) < 0) return h;
      h = h.replace(what, head + '<div class="tw-nac" data-v="' + E(it.vid) + '">' + chips + '</div>' + (canSet() ? bar : ''));
      if (it.note) h = h.replace(twEsc(it.note), 'the needed ones stay here until uploaded');
      h = h.replace(/<button class="btn btn-outline btn-sm" onclick="twAlNA\([^"]*"[^>]*>🚫 Not applicable…<\/button>/, '<button class="btn btn-outline btn-sm" onclick="twNAGrid(\'' + E(it.vid) + '\')" title="All documents × all vessels">📋 Fleet grid</button>');
      return h;
    };
  }
  document.addEventListener('click', function (e) {
    var chip = e.target.closest && e.target.closest('.tw-nachip');
    if (chip) {
      e.preventDefault(); e.stopPropagation();
      if (!canSet()) { toast('Only the Master / Admin (or Vault edit rights) can mark documents not applicable'); return; }
      chip.classList.toggle('sel');
      var box = chip.closest('.tw-nac'), bar = box && box.parentNode.querySelector('.tw-nabar'), n = box ? box.querySelectorAll('.tw-nachip.sel').length : 0;
      if (bar) { bar.classList.toggle('on', n > 0); bar.querySelector('[data-act="apply"]').textContent = '🚫 Mark ' + n + ' not applicable'; }
      return;
    }
    var b = e.target.closest && e.target.closest('.tw-nabar [data-act]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var bar2 = b.closest('.tw-nabar'), box2 = bar2.parentNode.querySelector('.tw-nac'), act = b.getAttribute('data-act');
    if (act === 'all' || act === 'none') { [].forEach.call(box2.querySelectorAll('.tw-nachip'), function (c) { c.classList.toggle('sel', act === 'all'); }); var n2 = act === 'all' ? box2.querySelectorAll('.tw-nachip').length : 0; bar2.classList.toggle('on', n2 > 0); bar2.querySelector('[data-act="apply"]').textContent = '🚫 Mark ' + n2 + ' not applicable'; return; }
    var v = ves(bar2.getAttribute('data-v')); if (!v) return;
    var ks = [].map.call(box2.querySelectorAll('.tw-nachip.sel'), function (c) { return c.getAttribute('data-k'); }); if (!ks.length) return;
    v.critNA = v.critNA || {}; ks.forEach(function (k) { v.critNA[k] = true; });
    commit(ks, 'Documents for ' + v.name + ' — not applicable: ' + ks.map(function (k) { return fol(k)[2]; }).join(', '));
    undoToast(v, ks);
  }, true);
  function undoToast(v, ks) {
    var t = $i('tw-na-undo'); if (t) t.remove();
    t = document.createElement('div'); t.id = 'tw-na-undo';
    t.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#0f172a;color:#fff;border-radius:12px;padding:10px 14px;z-index:10500;display:flex;gap:12px;align-items:center;font-size:13.5px;box-shadow:0 8px 24px rgba(0,0,0,.25);max-width:92vw';
    t.innerHTML = '<span>🚫 ' + ks.length + ' marked not applicable for <b>' + E(v.name) + '</b></span><button style="background:#fff;color:#0f172a;border:0;border-radius:8px;padding:5px 10px;font-weight:700;cursor:pointer">↩ Undo</button>';
    document.body.appendChild(t);
    var vid = v.id; t.querySelector('button').onclick = function () { v = ves(vid) || v; v.critNA = v.critNA || {}; ks.forEach(function (k) { delete v.critNA[k]; }); commit(ks, 'Documents for ' + v.name + ' — needed again (undo): ' + ks.map(function (k) { return fol(k)[2]; }).join(', ')); t.remove(); };
    setTimeout(function () { if (t.parentNode) t.remove(); }, 9000);
  }

  /* ───────────── fleet grid ───────────── */
  window.twNAGrid = function (focusVid) {
    var V = (DB.vessels || []).filter(Boolean), F = folders(); if (!V.length || !F.length) return;
    var can = canSet(), draft = {}; V.forEach(function (v) { draft[v.id] = Object.assign({}, v.critNA || {}); });
    var old = $i('tw-nag'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-nag';
    m.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:10080;padding:10px';
    function cell(v, f) {
      var na = !!draft[v.id][f[0]], s = na ? 'na' : stOf(v, f[0]);
      var mark = s === 'ok' ? '<span title="uploaded" style="color:#16a34a">✓</span>' : s === 'na' ? '' : '<span title="missing" style="color:#dc2626">!</span>';
      return '<td class="' + (na ? 'na' : '') + '"' + (v.id === focusVid ? ' style="outline:2px solid #2563eb;outline-offset:-2px"' : '') + '><input type="checkbox" data-v="' + E(v.id) + '" data-k="' + E(f[0]) + '"' + (na ? '' : ' checked') + (can ? '' : ' disabled') + '> ' + mark + '</td>';
    }
    function draw() {
      m.innerHTML = '<div class="modal" style="max-width:1100px;width:100%;max-height:94vh;display:flex;flex-direction:column;background:var(--s1,#fff);border-radius:16px;padding:16px">'
        + '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><div style="font-size:18px;font-weight:800">📋 Which documents each vessel needs</div><div style="margin-left:auto;font-size:12px;color:var(--t3)">☑ needed · ☐ not applicable · <span style="color:#16a34a">✓</span> uploaded · <span style="color:#dc2626">!</span> missing</div></div>'
        + '<div style="font-size:12.5px;color:var(--t3);margin:4px 0 8px">Untick what a vessel does not need. Tap a document name to change it for every vessel, or a vessel name for all its documents.' + (can ? '' : ' <b>View only</b> — ask the Master to change it.') + '</div>'
        + '<div style="overflow:auto;flex:1;border:1px solid var(--b1);border-radius:10px"><table class="tw-nag" style="border-collapse:collapse;width:100%"><tr><th>Document</th>' + V.map(function (v) { return '<th style="white-space:nowrap;cursor:' + (can ? 'pointer' : 'default') + '" data-col="' + E(v.id) + '" title="Tick / untick all for ' + E(v.name) + '">' + E(v.name) + '</th>'; }).join('') + '</tr>'
        + F.map(function (f) { return '<tr><td style="white-space:nowrap;cursor:' + (can ? 'pointer' : 'default') + '" data-row="' + E(f[0]) + '" title="Tick / untick for all vessels">' + E(f[1] || '') + ' ' + E(f[2]) + '</td>' + V.map(function (v) { return cell(v, f); }).join('') + '</tr>'; }).join('') + '</table></div>'
        + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:10px"><button class="btn btn-ghost" data-x="1">' + (can ? 'Cancel' : 'Close') + '</button>' + (can ? '<button class="btn btn-primary" data-save="1">💾 Save</button>' : '') + '</div></div>';
    }
    draw(); document.body.appendChild(m);
    m.addEventListener('change', function (e) { var cb = e.target; if (!cb.matches('input[data-k]')) return; var d = draft[cb.getAttribute('data-v')]; if (cb.checked) delete d[cb.getAttribute('data-k')]; else d[cb.getAttribute('data-k')] = true; cb.parentNode.classList.toggle('na', !cb.checked); });
    m.addEventListener('click', function (e) {
      if (e.target.closest('[data-x]')) { m.remove(); return; }
      if (!can) return;
      var row = e.target.closest('[data-row]'), col = e.target.closest('[data-col]');
      if (row || col) {
        var cbs = [].filter.call(m.querySelectorAll('input[data-k]'), function (c) { return row ? c.getAttribute('data-k') === row.getAttribute('data-row') : c.getAttribute('data-v') === col.getAttribute('data-col'); });
        var anyOn = cbs.some(function (c) { return c.checked; });
        cbs.forEach(function (c) { c.checked = !anyOn; c.dispatchEvent(new Event('change', { bubbles: true })); });
        return;
      }
      if (e.target.closest('[data-save]')) {
        var ch = [];
        V.forEach(function (v) {
          var before = v.critNA || {}, after = draft[v.id];
          F.forEach(function (f) { var a = !!before[f[0]], b = !!after[f[0]]; if (a !== b) ch.push(v.name + ': ' + f[2] + (b ? ' N/A' : ' needed')); });
          var clean = {}; Object.keys(after).forEach(function (k) { if (after[k]) clean[k] = true; }); v.critNA = clean;
        });
        m.remove();
        if (!ch.length) { toast('No changes'); return; }
        commit(ch, 'Required documents changed — ' + ch.slice(0, 40).join('; ') + (ch.length > 40 ? ' … +' + (ch.length - 40) : ''));
        toast('✅ Saved — ' + ch.length + ' change(s)', 'var(--ok)');
      }
    });
  };

  /* fleet grid button at the top of the Alerts page too */
  setInterval(function () {
    var p = $i('p-due'); if (!p || !p.classList.contains('on') || p.querySelector('.tw-nag-btn')) return;
    var first = p.querySelector('.tal-row'); if (!first) return;
    var b = document.createElement('button'); b.className = 'btn btn-outline btn-sm tw-nag-btn'; b.style.margin = '0 0 8px'; b.textContent = '📋 Which documents each vessel needs';
    b.onclick = function () { twNAGrid(); };
    first.parentNode.insertBefore(b, first);
  }, 1200);
})();
