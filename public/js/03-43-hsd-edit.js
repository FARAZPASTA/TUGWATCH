/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.35.0 — Edit and delete fuel-log (HSD) entries
   • ✏️ Edit on every trip card: date, place, purpose, ship, times, hours, readings,
     consumption, opening / received / closing, remarks. Moving the date moves the entry.
     Every change is kept in the entry's edit history (who, when, what).
   • 🗑 Delete asks first, and a deleted entry can be brought back
     ("Deleted entries — restore" on that day, or Undo straight after).
   • Who can: Master and Admins any entry; others only entries they made.
   • ◀ ▶ and "Latest" next to the date, so old days are one tap away.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var esc = function (s) { return typeof twEsc === 'function' ? twEsc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var pad = function (n) { return ('0' + n).slice(-2); };
  var nowStr = function () { return new Date().toLocaleString('en-IN'); };
  var who = function () { return window.CU ? (CU.name || CU.username || 'User') : 'User'; };
  function isAdmin() { return !!(window.CU && /master|admin/i.test(CU.role || '')); }
  function canEdit(t) { if (!window.CU) return false; if (isAdmin()) return true; var me = String(who()).toUpperCase(); return !!t && String(t._by || '').toUpperCase() === me; }
  function tmin(s) { var m = String(s || '').trim().match(/^(\d{1,2})\s*[:.]\s*(\d{2})$/); if (!m) return null; var h = +m[1], mi = +m[2]; if (h > 24 || mi > 59) return null; return (h % 24) * 60 + mi; }
  function span(a, b) { a = tmin(a); b = tmin(b); if (a == null || b == null || a === b) return 0; var d = b - a; if (d <= 0) d += 1440; return d; }
  function hm(m) { m = Math.round(m || 0); return Math.floor(m / 60) + ':' + pad(m % 60); }
  function n(v) { var x = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isNaN(x) ? 0 : x; }
  function periodsText(ps) { return (ps || []).map(function (p) { return (p.s || '') + '-' + (p.e || '') + (p.note ? '  ' + p.note : ''); }).join('\n'); }
  function readPeriods(txt) {
    return String(txt || '').split('\n').map(function (l) {
      var m = l.trim().match(/^(\d{1,2}\s*[:.]\s*\d{2})\s*(?:-|–|to|\s)\s*(\d{1,2}\s*[:.]\s*\d{2})\s*(.*)$/i); if (!m) return null;
      var s = tmin(m[1]), e = tmin(m[2]); if (s == null || e == null) return null;
      var p = { s: pad(Math.floor(s / 60)) + ':' + pad(s % 60), e: pad(Math.floor(e / 60)) + ':' + pad(e % 60) }; if (m[3].trim()) p.note = m[3].trim().replace(/^[=(\s]+|[)\s]+$/g, ''); return p;
    }).filter(Boolean);
  }
  function sync() { try { saveDB(); } catch (e) {} try { if (typeof syncCollectionToCloud === 'function') syncCollectionToCloud('hsd'); } catch (e) {} try { renderHSD(); updateBadges(); } catch (e) {} }
  function day(key) { var e = DB.hsd && DB.hsd[key]; if (e && !Array.isArray(e.trips)) e.trips = []; return e; }

  /* ───────────── buttons on the trip card ───────────── */
  function hook() {
    if (typeof renderHSDTrip !== 'function' || renderHSDTrip.__twEdit) return;
    var o = renderHSDTrip;
    renderHSDTrip = window.renderHSDTrip = function (t, ti, key) {
      var h = o.apply(this, arguments);
      var btns = canEdit(t)
        ? '<button class="btn btn-ghost btn-sm" onclick="twHsdEdit(\'' + key + '\',' + ti + ')">✏️ Edit</button><button class="btn btn-danger btn-sm" onclick="delHSDTrip(\'' + key + '\',' + ti + ')">🗑 Delete</button>'
        : '<span style="font-size:10px;color:var(--t3)" title="Only Master, Admins or the person who entered it can change this">🔒</span>';
      h = h.replace(/<button class="btn btn-danger btn-sm" onclick="delHSDTrip\('[^']*',\d+\)">Remove<\/button>/, btns);
      var hist = (t && t.edits) || [];
      if (hist.length) h = h.replace(/<\/div>\s*$/, '<div style="font-size:10.5px;color:var(--t3);margin-top:6px">✏️ Edited ' + hist.length + '× — last by ' + esc(hist[hist.length - 1].by) + ', ' + esc(hist[hist.length - 1].at) + (hist[hist.length - 1].what ? ' (' + esc(hist[hist.length - 1].what) + ')' : '') + '</div></div>');
      return h;
    };
    renderHSDTrip.__twEdit = true;
  }

  /* ───────────── delete with restore ───────────── */
  window.delHSDTrip = function (key, idx) {
    var e = day(key), t = e && e.trips[idx]; if (!t) return;
    if (!canEdit(t)) { toast('Only Master, Admins or the person who entered it can delete this', 'var(--err)'); return; }
    var label = (typeof fmtDate === 'function' ? fmtDate(e.date) : e.date) + ' — ' + (typeof vname === 'function' ? vname(e.vessel) : '') + (t.me && t.me.cons ? ', M/E ' + t.me.cons + ' L' : '') + (t.hsd ? ', closing ' + t.hsd.close + ' L' : '');
    if (!confirm('Delete this fuel-log entry?\n\n' + label + '\n\nYou can restore it later from "Deleted entries" on that day.')) return;
    e.trips.splice(idx, 1);
    t._delBy = who(); t._delAt = nowStr();
    e.deleted = (Array.isArray(e.deleted) ? e.deleted : []).concat(t).slice(-20);
    sync();
    try { audit('HSD entry deleted: ' + label, 'var(--err)'); } catch (x) {}
    twUndoToast('Entry deleted', function () { twHsdRestore(key, (day(key).deleted || []).length - 1); });
  };
  window.delHSDTrip.__twEdit = true;
  window.twHsdRestore = function (key, di) {
    var e = day(key); if (!e || !e.deleted || !e.deleted[di]) return;
    var t = e.deleted.splice(di, 1)[0]; delete t._delBy; delete t._delAt;
    e.trips.push(t); sync(); toast('Entry restored');
    try { audit('HSD entry restored', 'var(--ok)'); } catch (x) {}
    var m = document.getElementById('tw-hsd-bin'); if (m) m.remove();
  };
  window.twHsdBin = function (key) {
    var e = day(key); if (!e || !e.deleted || !e.deleted.length) return;
    var old = document.getElementById('tw-hsd-bin'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-hsd-bin'; m.className = 'overlay on'; m.style.zIndex = 10070;
    m.innerHTML = '<div class="modal" style="max-width:620px"><div class="modal-title">🗑 Deleted entries — ' + esc(typeof fmtDate === 'function' ? fmtDate(e.date) : e.date) + '</div>'
      + e.deleted.map(function (t, i) {
        return '<div style="display:flex;gap:10px;align-items:center;justify-content:space-between;border:1px solid var(--bdr,#e5e7eb);border-radius:10px;padding:10px;margin-bottom:8px"><div style="font-size:13px"><b>' + esc(t.job || t.status || 'Trip') + '</b>'
          + '<div style="color:var(--t3);font-size:12px">M/E ' + esc((t.me && t.me.hrs) || '0:00') + ' · ' + n(t.me && t.me.cons) + ' L · closing ' + n(t.hsd && t.hsd.close) + ' L</div>'
          + '<div style="color:var(--t3);font-size:11px">Deleted by ' + esc(t._delBy || '—') + ', ' + esc(t._delAt || '') + '</div></div>'
          + (canEdit(t) ? '<button class="btn btn-primary btn-sm" onclick="twHsdRestore(\'' + key + '\',' + i + ')">↩ Restore</button>' : '') + '</div>';
      }).join('')
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-hsd-bin\').remove()">Close</button></div></div>';
    document.body.appendChild(m);
  };
  window.twUndoToast = function (msg, fn) {
    var old = document.getElementById('tw-undo'); if (old) old.remove();
    var d = document.createElement('div'); d.id = 'tw-undo';
    d.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#111827;color:#fff;padding:10px 14px;border-radius:12px;z-index:10080;display:flex;gap:12px;align-items:center;font-size:14px;box-shadow:0 8px 24px rgba(0,0,0,.25)';
    d.innerHTML = '<span>' + esc(msg) + '</span><button style="background:#fff;color:#111827;border:0;border-radius:8px;padding:6px 10px;font-weight:700;cursor:pointer">↩ Undo</button>';
    d.querySelector('button').onclick = function () { d.remove(); fn(); };
    document.body.appendChild(d); setTimeout(function () { if (d.parentNode) d.remove(); }, 9000);
  };

  /* ───────────── edit ───────────── */
  window.twHsdEdit = function (key, ti) {
    var e = day(key), t = e && e.trips[ti]; if (!t) return;
    if (!canEdit(t)) { toast('Only Master, Admins or the person who entered it can edit this', 'var(--err)'); return; }
    var me = t.me || {}, dg = t.dg || {}, h = t.hsd || {}, vs = (DB.vessels || []).filter(Boolean);
    var old = document.getElementById('tw-hsd-ed'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-hsd-ed'; m.className = 'overlay on'; m.style.zIndex = 10065;
    var f = function (id, label, v, extra) { return '<div><label class="fl">' + label + '</label><input class="fi" id="he-' + id + '" value="' + esc(v == null ? '' : v) + '"' + (extra || '') + '></div>'; };
    var g = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-bottom:10px';
    m.innerHTML = '<div class="modal" style="max-width:860px;max-height:92vh;overflow:auto"><div class="modal-title">✏️ Edit fuel-log entry</div>'
      + '<div class="modal-sub">Change anything that is wrong. Totals and checks are worked out again when you save. The original WhatsApp text stays attached.</div>'
      + '<div style="' + g + '"><div><label class="fl">Date</label><input type="date" class="fi" id="he-date" value="' + esc(e.date) + '"></div>'
      + '<div><label class="fl">Vessel</label><select class="fi" id="he-vessel">' + vs.map(function (v) { return '<option value="' + esc(v.id) + '"' + (v.id === e.vessel ? ' selected' : '') + '>' + esc(v.name) + '</option>'; }).join('') + '</select></div>'
      + f('loc', 'Location', t.loc) + f('job', 'Purpose / status', t.job || t.status) + f('ship', 'Ship assisted', t.assisted) + '</div>'
      + f('route', 'Route', t.route, ' style="margin-bottom:10px"')
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">'
      + '<div style="border:1px solid var(--bdr,#e5e7eb);border-radius:10px;padding:10px"><b>M/E — main engines</b>'
      + '<label class="fl">Start–stop times (one per line, e.g. 14:30-16:20 jetty to ship)</label><textarea class="fi" id="he-mep" rows="5" style="font-family:monospace">' + esc(periodsText(me.periods)) + '</textarea>'
      + '<div style="' + g + ';margin-top:8px">' + f('mehrs', 'Running hours (h:mm)', me.hrs) + f('mecons', 'Consumption (L)', me.cons, ' inputmode="decimal"') + f('mepr', 'Port hour meter', me.pr || '', ' inputmode="decimal"') + f('mesr', 'Stbd hour meter', me.sr || '', ' inputmode="decimal"') + f('meprpm', 'Port RPM counter', me.prpm || '', ' inputmode="decimal"') + f('mesrpm', 'Stbd RPM counter', me.srpm || '', ' inputmode="decimal"') + '</div>'
      + '<div id="he-mecalc" style="font-size:12px;color:var(--t3)"></div></div>'
      + '<div style="border:1px solid var(--bdr,#e5e7eb);border-radius:10px;padding:10px"><b>D.G — generators</b>'
      + '<label class="fl">Start–stop times (one per line)</label><textarea class="fi" id="he-dgp" rows="5" style="font-family:monospace">' + esc(periodsText(dg.periods)) + '</textarea>'
      + '<div style="' + g + ';margin-top:8px">' + f('dghrs', 'Total hours (h:mm)', dg.hrs) + f('dgph', 'P.DG / Big DG hours', dg.phrs || '') + f('dgsh', 'S.DG / Small DG hours', dg.shrs || '') + f('dgcons', 'Consumption (L)', dg.cons, ' inputmode="decimal"') + f('dgpr', 'Port hour meter', dg.pr || '', ' inputmode="decimal"') + f('dgsr', 'Stbd hour meter', dg.sr || '', ' inputmode="decimal"') + '</div>'
      + '<div id="he-dgcalc" style="font-size:12px;color:var(--t3)"></div></div></div>'
      + '<div style="border:1px solid var(--bdr,#e5e7eb);border-radius:10px;padding:10px;margin-top:12px"><b>HSD stock</b><div style="' + g + ';margin-top:6px">'
      + f('open', 'Opening (L)', h.open, ' inputmode="decimal"') + f('recv', 'Received (L)', h.recv, ' inputmode="decimal"') + f('close', 'Closing (L)', h.close, ' inputmode="decimal"') + '<div><label class="fl">Consumption</label><div id="he-tot" style="font-weight:700;padding:8px 0"></div></div></div>'
      + '<div id="he-chk" style="font-size:12.5px"></div></div>'
      + '<label class="fl" style="margin-top:10px">Remarks</label><textarea class="fi" id="he-rem" rows="2">' + esc(t.remarks || t.rem || '') + '</textarea>'
      + '<label class="fl" style="margin-top:8px">Why are you changing it? (kept in the history)</label><input class="fi" id="he-why" placeholder="e.g. closing figure corrected after sounding">'
      + (t.raw ? '<details style="margin-top:10px"><summary style="cursor:pointer;font-size:12.5px">Original report text</summary><pre style="white-space:pre-wrap;font-size:11.5px;background:var(--bg2,#f8fafc);padding:8px;border-radius:8px;max-height:220px;overflow:auto">' + esc(t.raw) + '</pre></details>' : '')
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-hsd-ed\').remove()">Cancel</button><button class="btn btn-primary" onclick="twHsdEditSave(\'' + key + '\',' + ti + ')">💾 Save changes</button></div></div>';
    document.body.appendChild(m);
    var v = function (id) { return document.getElementById('he-' + id).value; };
    var calc = function () {
      var mp = readPeriods(v('mep')), dp = readPeriods(v('dgp'));
      var mm = mp.reduce(function (a, p) { return a + span(p.s, p.e); }, 0), dm = dp.reduce(function (a, p) { return a + span(p.s, p.e); }, 0);
      document.getElementById('he-mecalc').textContent = mp.length ? 'Times add up to ' + hm(mm) : '';
      document.getElementById('he-dgcalc').textContent = dp.length ? 'Times add up to ' + hm(dm) : '';
      var tot = n(v('mecons')) + n(v('dgcons')), exp = n(v('open')) + n(v('recv')) - tot;
      document.getElementById('he-tot').textContent = tot + ' L';
      var W = [];
      if (Math.abs(exp - n(v('close'))) > 0.5) W.push('Closing should be ' + exp + ' L (opening + received − consumption).');
      var p = window.TWEngLog && TWEngLog.prevDay ? TWEngLog.prevDay(v('vessel'), v('date')) : null;
      if (p && p.close != null && Math.abs(p.close - n(v('open'))) > 0.5) W.push('Opening differs from the closing of ' + (typeof fmtDate === 'function' ? fmtDate(p.date) : p.date) + ' (' + p.close + ' L).');
      document.getElementById('he-chk').innerHTML = W.length ? W.map(function (x) { return '<div style="color:#b45309">⚠ ' + esc(x) + '</div>'; }).join('') : '<div style="color:#15803d">✓ Figures add up</div>';
    };
    m.addEventListener('input', calc); m.addEventListener('change', calc); calc();
  };
  window.twHsdEditSave = function (key, ti) {
    var e = day(key), t = e && e.trips[ti]; if (!t) return;
    var v = function (id) { return document.getElementById('he-' + id).value; };
    var date = v('date'), vid = v('vessel'); if (!date || !vid) { toast('Pick a date and vessel', 'var(--err)'); return; }
    var mp = readPeriods(v('mep')), dp = readPeriods(v('dgp'));
    var mm = mp.reduce(function (a, p) { return a + span(p.s, p.e); }, 0), dm = dp.reduce(function (a, p) { return a + span(p.s, p.e); }, 0);
    var nt = JSON.parse(JSON.stringify(t)), before = JSON.stringify(t);
    nt.loc = v('loc').trim(); nt.job = v('job').trim(); nt.assisted = v('ship').trim(); nt.route = v('route').trim(); nt.remarks = v('rem').trim();
    nt.me = Object.assign({}, nt.me || {}, { periods: mp, st: mp[0] ? mp[0].s : '', sp: mp.length ? mp[mp.length - 1].e : '', hrs: v('mehrs').trim() || hm(mm), cons: n(v('mecons')), pr: n(v('mepr')), sr: n(v('mesr')), prpm: n(v('meprpm')), srpm: n(v('mesrpm')) });
    nt.dg = Object.assign({}, nt.dg || {}, { periods: dp, hrs: v('dghrs').trim() || hm(dm), phrs: v('dgph').trim(), shrs: v('dgsh').trim(), cons: n(v('dgcons')), pr: n(v('dgpr')), sr: n(v('dgsr')) });
    var tot = nt.me.cons + nt.dg.cons;
    nt.hsd = { open: n(v('open')), recv: n(v('recv')), close: n(v('close')), cons: tot };
    var W = []; if (Math.abs(nt.hsd.open + nt.hsd.recv - tot - nt.hsd.close) > 0.5) W.push('closing written ' + nt.hsd.close + ' L but opening + received − consumption = ' + (nt.hsd.open + nt.hsd.recv - tot) + ' L');
    nt.checks = W;
    /* what changed, in words */
    var ch = [], cmp = function (label, a, b) { if (String(a == null ? '' : a) !== String(b == null ? '' : b)) ch.push(label + ' ' + (a === '' || a == null ? '—' : a) + ' → ' + (b === '' || b == null ? '—' : b)); };
    cmp('date', e.date, date); if (e.vessel !== vid) ch.push('vessel changed');
    cmp('M/E hrs', (t.me || {}).hrs, nt.me.hrs); cmp('M/E L', (t.me || {}).cons, nt.me.cons); cmp('D.G hrs', (t.dg || {}).hrs, nt.dg.hrs); cmp('D.G L', (t.dg || {}).cons, nt.dg.cons);
    cmp('opening', (t.hsd || {}).open, nt.hsd.open); cmp('received', (t.hsd || {}).recv, nt.hsd.recv); cmp('closing', (t.hsd || {}).close, nt.hsd.close);
    if (JSON.stringify(nt) === before && date === e.date && vid === e.vessel) { document.getElementById('tw-hsd-ed').remove(); toast('Nothing changed'); return; }
    nt.edits = (Array.isArray(t.edits) ? t.edits : []).concat({ by: who(), at: nowStr(), what: (v('why').trim() ? v('why').trim() + ' — ' : '') + (ch.join('; ') || 'details') }).slice(-15);
    nt._editedBy = who(); nt._editedAt = nowStr();
    var nkey = date + '_' + vid;
    if (nkey === key) e.trips[ti] = nt;
    else {
      e.trips.splice(ti, 1);
      if (!DB.hsd[nkey]) DB.hsd[nkey] = { date: date, vessel: vid, trips: [] };
      if (!Array.isArray(DB.hsd[nkey].trips)) DB.hsd[nkey].trips = [];
      DB.hsd[nkey].trips.push(nt);
      var di = document.getElementById('hsd-date'); if (di) di.value = date;
    }
    document.getElementById('tw-hsd-ed').remove();
    sync();
    try { audit('HSD entry edited (' + (ch.join('; ') || 'details') + ')', 'var(--info)'); } catch (x) {}
    toast('Changes saved');
  };

  /* ───────────── day navigation + deleted-entries link ───────────── */
  function shift(d) {
    var di = document.getElementById('hsd-date'); if (!di) return;
    var x = new Date(Date.parse((di.value || today()) + 'T00:00:00Z') + d * 864e5).toISOString().slice(0, 10);
    di.value = x; try { renderHSD(); } catch (e) {}
  }
  window.twHsdShift = shift;
  window.twHsdLatest = function () {
    var best = ''; Object.keys(DB.hsd || {}).forEach(function (k) { var e = DB.hsd[k]; if (e && e.date && Array.isArray(e.trips) && e.trips.filter(Boolean).length && e.date > best) best = e.date; });
    var di = document.getElementById('hsd-date'); if (di && best) { di.value = best; try { renderHSD(); } catch (e) {} }
  };
  function decorate() {
    var di = document.getElementById('hsd-date');
    if (di && !document.getElementById('tw-hsd-nav')) {
      var w = document.createElement('span'); w.id = 'tw-hsd-nav'; w.style.cssText = 'display:inline-flex;gap:4px;margin-left:6px;vertical-align:middle';
      w.innerHTML = '<button class="btn btn-ghost btn-sm" title="Day before" onclick="twHsdShift(-1)">◀</button><button class="btn btn-ghost btn-sm" title="Next day" onclick="twHsdShift(1)">▶</button><button class="btn btn-ghost btn-sm" title="Go to the latest day that has entries" onclick="twHsdLatest()">⏭ Latest</button>';
      di.insertAdjacentElement('afterend', w);
    }
    /* deleted-entries links for the day shown */
    var date = di ? di.value : ''; if (!date) return;
    var links = (DB.vessels || []).filter(Boolean).map(function (v) {
      var key = date + '_' + v.id, e = DB.hsd && DB.hsd[key];
      return e && Array.isArray(e.deleted) && e.deleted.length ? '<a href="javascript:void 0" style="margin-right:12px" onclick="twHsdBin(\'' + key + '\')">🗑 ' + esc(v.name) + ': ' + e.deleted.length + ' deleted entr' + (e.deleted.length > 1 ? 'ies' : 'y') + ' — view / restore</a>' : '';
    }).join('');
    var box = document.getElementById('tw-hsd-bins');
    if (!box) { box = document.createElement('div'); box.id = 'tw-hsd-bins'; box.style.cssText = 'font-size:12.5px;margin:6px 0'; var nav = document.getElementById('tw-hsd-nav'); var row = nav && (nav.closest('div') || nav.parentNode); if (row) row.insertAdjacentElement('afterend', box); }
    if (box.getAttribute('data-h') !== date + links) { box.innerHTML = links; box.setAttribute('data-h', date + links); }
  }
  hook();
  setInterval(function () { hook(); if (document.getElementById('hsd-date')) decorate(); }, 1200);
})();
