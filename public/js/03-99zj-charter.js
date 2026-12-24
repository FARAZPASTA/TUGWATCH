/* ═══════════════════════════════════════════════════════════════════════
   9.99.9 — 📜 Charter details (admins only)
   Charterer, work order no., validity, and every extension (its own order
   no. and validity). Kept in a separate place in the database that only the
   Master and admins can read or write (tugwatch_admin) — staff phones never
   receive it, not just a hidden box. Shown on the vessel card’s Charter tab
   (now admins only; staff no longer get that tab), a list of all charters, and alerts before the validity ends.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function boss() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin')); }
  function db() { return typeof FB_DB !== 'undefined' && FB_DB ? FB_DB : null; }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function addD(d, n) { var x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); }
  function fd(d) { try { return d ? fmtDate(d) : '—'; } catch (e) { return d; } }
  function vn(id) { try { return vname(id); } catch (e) { return id || ''; } }
  function warnDays() { return +(((DB.masterConfig || {}).rules || {}).charterWarn) || 15; }
  function uidX() { return '_' + Math.random().toString(36).slice(2, 10); }
  var PATH = 'tugwatch_admin/charters';
  var S = { map: {}, live: null, err: '', loaded: false, rev: 0 };

  function load() {
    if (!boss()) { if (S.live) { try { S.live.off(); } catch (e) {} } S.live = null; S.map = {}; S.loaded = false; return; }
    if (S.live) return; var d = db(); if (!d) return;
    S.live = d.ref(PATH);
    S.live.on('value', function (s) { S.map = s.val() || {}; S.loaded = true; S.err = ''; S.rev++; paintAll(); }, function () { S.err = 'Charter details are locked by the database rules — run LOCK_SECURITY.command once (it adds the admin-only place for them).'; S.loaded = true; paintAll(); });
  }
  setInterval(load, 2000);
  function save(vid, c) {
    var d = db(); if (!d) return Promise.reject(new Error('offline'));
    c.by = (window.CU && CU.name) || ''; c.at = Date.now();
    S.map[vid] = c; S.rev++; paintAll();
    return d.ref(PATH + '/' + vid).set(JSON.parse(JSON.stringify(c))).catch(function (e) { uiAlert('Not saved in the cloud: ' + (e && e.message || e) + '\n\nIf it says permission denied, run LOCK_SECURITY.command once — it adds the admin-only place for charter details.'); throw e; });
  }
  /* the validity that counts now: the latest extension, or the order itself */
  function endOf(c) { var e = c && c.to || ''; (c && c.ext || []).forEach(function (x) { if (x && x.to && x.to > e) e = x.to; }); return e; }
  function curWo(c) { var x = (c && c.ext || []).filter(function (y) { return y && y.to; }).sort(function (a, b) { return a.to < b.to ? 1 : -1; })[0]; return x ? x.wo : c && c.wo; }
  function state(c) {
    if (!c || !c.charterer) return null;
    var e = endOf(c); if (!e) return { col: '#64748b', t: 'No validity date' };
    var dd = Math.round((new Date(e + 'T12:00:00') - new Date(td() + 'T12:00:00')) / 864e5);
    return dd < 0 ? { col: '#dc2626', t: 'Expired ' + (-dd) + ' day' + (dd < -1 ? 's' : '') + ' ago', dd: dd } : dd <= warnDays() ? { col: '#ea580c', t: dd + ' day' + (dd !== 1 ? 's' : '') + ' left', dd: dd } : { col: '#16a34a', t: 'Valid till ' + fd(e), dd: dd };
  }
  window.twCharterOf = function (vid) { return boss() ? S.map[vid] || null : null; };

  function panel(vid) {
    if (S.err) return '<div class="tw-ch-empty">🔒 ' + E(S.err) + '</div>';
    if (!S.loaded) return '<div class="tw-ch-empty">⏳ Loading…</div>';
    var c = S.map[vid], st = state(c), h = '<div class="tw-ch-note">🔒 Only the Master and admins can see this.</div>';
    if (!c || !c.charterer) return h + '<div class="tw-ch-empty">No charter recorded for this vessel.</div><button class="btn btn-primary btn-sm" onclick="event.stopPropagation();twCharterEdit(\'' + E(vid) + '\')">＋ Add charter details</button>' + hist(c);
    h += '<div class="tw-ch-card"><div class="tw-ch-top"><b style="font-size:15px">' + E(c.charterer) + '</b><span class="tw-ch-st" style="background:' + st.col + '">' + E(st.t) + '</span></div>'
      + '<div class="tw-ch-grid"><div><span>Work order no.</span><b>' + E(c.wo || '—') + '</b></div><div><span>Validity</span><b>' + fd(c.from) + ' → ' + fd(c.to) + '</b></div>' + (c.rate ? '<div><span>Rate</span><b>' + E(c.rate) + '</b></div>' : '') + (c.ref ? '<div><span>Reference / contact</span><b>' + E(c.ref) + '</b></div>' : '') + '</div>'
      + (c.notes ? '<div style="font-size:12.5px;margin-top:6px;color:var(--t2)">' + E(c.notes) + '</div>' : '')
      + ((c.ext || []).length ? '<div class="tw-ch-sub">Extensions</div>' + c.ext.map(function (x, i) { return '<div class="tw-ch-ext"><b>' + (i + 1) + '.</b> Order <b>' + E(x.wo || '—') + '</b> · ' + fd(x.from) + ' → ' + fd(x.to) + (x.notes ? ' · ' + E(x.notes) : '') + ' <a href="#" onclick="event.preventDefault();event.stopPropagation();twCharterExt(\'' + E(vid) + '\',' + i + ')">edit</a></div>'; }).join('') : '')
      + '<div class="tw-ch-sub" style="margin-top:8px">Now running on order <b>' + E(curWo(c) || '—') + '</b>, valid till <b>' + fd(endOf(c)) + '</b></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px"><button class="btn btn-primary btn-sm" onclick="event.stopPropagation();twCharterExt(\'' + E(vid) + '\')">＋ Add extension</button><button class="btn btn-outline btn-sm" onclick="event.stopPropagation();twCharterEdit(\'' + E(vid) + '\')">✏️ Edit</button><button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();twCharterEnd(\'' + E(vid) + '\')">Charter ended</button></div>'
      + '<div style="font-size:11px;color:var(--t3);margin-top:6px">Last changed by ' + E(c.by || '—') + (c.at ? ', ' + new Date(c.at).toLocaleString('en-IN') : '') + '</div></div>';
    return h + hist(c);
  }
  function hist(c) { var H = (c && c.history) || []; return H.length ? '<details style="margin-top:8px"><summary style="cursor:pointer;font-size:12.5px;font-weight:700">Earlier charters (' + H.length + ')</summary>' + H.slice().reverse().map(function (x) { return '<div class="tw-ch-ext"><b>' + E(x.charterer) + '</b> · order ' + E(x.wo || '—') + ' · ' + fd(x.from) + ' → ' + fd(endOf(x)) + ((x.ext || []).length ? ' · ' + x.ext.length + ' extension' + (x.ext.length > 1 ? 's' : '') : '') + '</div>'; }).join('') + '</details>' : ''; }

  /* the vessel card's “Charter & PO” tab becomes this admin-only tab; staff no longer get the tab at all */
  function legacy(vid) {
    var v = (DB.vessels || []).filter(function (x) { return x && x.id === vid; })[0] || {}, P = (DB.vesselPOs || []).filter(function (p) { return p && p.vessel === vid; });
    if (!v.charter && !P.length) return '';
    return '<div class="tw-ch-old"><b>⚠️ Older charter records — these are still visible to everyone</b><div style="margin:4px 0 8px">' + (v.charter ? 'Charter party on the vessel: <b>' + E(v.charter) + '</b>' + (v.charterDate ? ' since ' + fd(v.charterDate) : '') + '<br>' : '') + P.map(function (p) { return '• ' + E(p.charter) + ' · PO ' + E(p.poNo || '—') + ' · ' + fd(p.start) + ' → ' + (p.end ? fd(p.end) : 'ongoing'); }).join('<br>') + '</div><button class="btn btn-primary btn-sm" onclick="event.stopPropagation();twCharterMoveOld(\'' + E(vid) + '\')">🔒 Move them here (admins only)</button></div>';
  }
  window.twCharterMoveOld = function (vid) {
    if (!boss()) return; var v = (DB.vessels || []).filter(function (x) { return x && x.id === vid; })[0]; if (!v) return;
    var P = (DB.vesselPOs || []).filter(function (p) { return p && p.vessel === vid; });
    if (!confirm('Move ' + (P.length ? P.length + ' charter PO record' + (P.length > 1 ? 's' : '') : 'the charter party name') + ' of ' + v.name + ' into the admin-only charter record?\n\nThey will be removed from the shared data, so staff can no longer see them. A copy is kept in the admin-only record.')) return;
    var c = JSON.parse(JSON.stringify(S.map[vid] || {})); c.history = c.history || []; c.oldCopy = { at: Date.now(), vesselCharter: v.charter || '', vesselCharterDate: v.charterDate || '', pos: JSON.parse(JSON.stringify(P)) };
    var srt = P.slice().sort(function (a, b) { return String(a.start || a.date) < String(b.start || b.date) ? -1 : 1; }), last = srt[srt.length - 1];
    srt.forEach(function (p) { if (p === last && !c.charterer && (!p.end || p.end >= td())) return; c.history.push({ charterer: p.charter, wo: p.poNo || '', from: p.start || p.date || '', to: p.end || '', rate: p.value ? String(p.value) : '', notes: [p.scope, p.rem].filter(Boolean).join(' · '), ext: [], endedOn: p.end || '' }); });
    if (!c.charterer && last && (!last.end || last.end >= td())) Object.assign(c, { charterer: last.charter, wo: last.poNo || '', from: last.start || last.date || '', to: last.end || '', rate: last.value ? String(last.value) : '', notes: [last.scope, last.rem].filter(Boolean).join(' · '), ext: [] });
    if (!c.charterer && v.charter && !P.length) Object.assign(c, { charterer: v.charter, wo: '', from: v.charterDate || '', to: '', ext: [] });
    save(vid, c).then(function () {
      DB.vesselPOs = (DB.vesselPOs || []).filter(function (p) { return !(p && p.vessel === vid); }); delete v.charter; delete v.charterDate;
      try { saveDB(); } catch (e) {} try { TWSync.syncNow(['vesselPOs', 'vessels']); } catch (e) {}
      try { audit('📜 Charter records of ' + v.name + ' moved to the admin-only record', 'var(--accent)'); } catch (e) {}
      toast('🔒 Moved — staff can no longer see them' + (c.charterer && !c.to ? '. Add the validity date.' : ''), 'var(--ok)'); S.rev++; paintAll();
      if (c.charterer && !c.to) setTimeout(function () { twCharterEdit(vid); }, 400);
    }, function () {});
  };
  function inject() { [].forEach.call(document.querySelectorAll('.vacc[id^="vc-"]'), function (card) { injectOne(card); }); }
  function injectOne(card) {
    (function () {
      var vid = card.id.slice(3), tab = [].filter.call(card.querySelectorAll('.tab-bar .tab'), function (t) { return /'charter'\)/.test(t.getAttribute('onclick') || ''); })[0], p = card.querySelector('#vt-charter-' + vid);
      if (!boss()) { if (tab) tab.remove(); if (p) p.remove(); var c0 = card.querySelector('.tw-ch-chip'); if (c0) c0.remove(); return; }
      if (tab && tab.textContent !== '📜 Charter 🔒') { tab.textContent = '📜 Charter 🔒'; tab.title = 'Only the Master and admins see this tab'; }
      if (p) { var sig = S.rev + '|' + (S.err ? 1 : 0) + '|' + S.loaded + '|' + (DB.vesselPOs || []).length; if (p.dataset.sig !== sig) { p.dataset.sig = sig; p.innerHTML = panel(vid) + legacy(vid); } }
      var hr = card.querySelector('.vacc-hdr-r'), st = state(S.map[vid]), chip = card.querySelector('.tw-ch-chip');
      if (st && hr) { if (!chip) { chip = document.createElement('span'); chip.className = 'tw-ch-chip'; hr.insertBefore(chip, hr.firstChild); } var tx = '📜 ' + (S.map[vid].charterer || '') + (st.dd != null && st.dd <= warnDays() ? ' · ' + st.t : ''); if (chip.textContent !== tx) { chip.textContent = tx; chip.style.borderColor = st.col; chip.style.color = st.col; chip.title = 'Charter (admins only) — ' + st.t; } }
      else if (chip) chip.remove();
    })();
  }
  /* voyages: the charterer is filled from the admin-only record for admins */
  (function () { var t = setInterval(function () { if (typeof window.autoFillVoyageCharter !== 'function') return; clearInterval(t); var o = window.autoFillVoyageCharter; if (o.__ch) return;
    var w = function (vid) { var c = boss() && S.map[vid], el = $i('vo-charter'); if (c && c.charterer && el) { el.value = c.charterer; return; } return o.apply(this, arguments); }; w.__ch = 1; window.autoFillVoyageCharter = w; try { eval('autoFillVoyageCharter = window.autoFillVoyageCharter'); } catch (e) {} }, 1000); })();
  function paintAll() { try { if (window.TWCard) TWCard.run('data'); else inject(); } catch (e) {} var m = $i('tw-chl'); if (m) twCharters(); }
  if (window.TWCard) { TWCard.use('charter', function (card) { injectOne(card); }); TWCard.page('charters-btn', function () { chlBtn(); }); }
  else setInterval(inject, 1000);
  if (!window.TWCard) (function () { var t = setInterval(function () { if (typeof window.renderVessels !== 'function' || typeof window.toggleVC !== 'function') return; clearInterval(t);
    ['renderVessels', 'toggleVC'].forEach(function (fn) { var o = window[fn]; if (o.__twCh) return; var w = function () { var r = o.apply(this, arguments); try { inject(); } catch (e) {} return r; }; Object.keys(o).forEach(function (k) { w[k] = o[k]; }); w.__twCh = 1; window[fn] = w; }); }, 800); })();

  /* forms */
  function names() { var n = {}; Object.keys(S.map).forEach(function (k) { var c = S.map[k]; if (c && c.charterer) n[c.charterer] = 1; (c && c.history || []).forEach(function (x) { if (x.charterer) n[x.charterer] = 1; }); }); (DB.companies || []).forEach(function (c) { if (c && c.name) n[c.name] = 1; }); return Object.keys(n).sort(); }
  function modal(id, title, sub, inner, ok) {
    var o = $i(id); if (o) o.remove(); var m = document.createElement('div'); m.id = id; m.className = 'overlay on'; m.style.zIndex = 10075;
    m.innerHTML = '<div class="modal" style="max-width:600px"><div class="modal-title">' + title + '</div><div class="modal-sub">' + sub + '</div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px">' + inner + '</div><div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'' + id + '\').remove()">Cancel</button><button class="btn btn-primary" onclick="' + ok + '">💾 Save</button></div></div>';
    document.body.appendChild(m);
  }
  function f(l, i, w) { return '<div class="fg" style="margin:0' + (w ? ';grid-column:1/-1' : '') + '"><label class="fl">' + l + '</label>' + i + '</div>'; }
  function g(k) { return (($i(k) || {}).value || '').trim(); }
  window.twCharterEdit = function (vid) {
    if (!boss()) return; var c = S.map[vid] || {};
    modal('tw-che', '📜 Charter — ' + E(vn(vid)), '🔒 Only the Master and admins can see or change this.',
      f('Charterer *', '<input class="fi" id="che-ch" list="che-names" value="' + E(c.charterer || '') + '"><datalist id="che-names">' + names().map(function (n) { return '<option value="' + E(n) + '">'; }).join('') + '</datalist>')
      + f('Work order no. *', '<input class="fi" id="che-wo" value="' + E(c.wo || '') + '">')
      + f('Valid from', '<input class="fi" type="date" id="che-from" value="' + E(c.from || '') + '">') + f('Valid till *', '<input class="fi" type="date" id="che-to" value="' + E(c.to || '') + '">')
      + f('Rate (optional)', '<input class="fi" id="che-rate" value="' + E(c.rate || '') + '" placeholder="e.g. ₹1,20,000 per day">') + f('Reference / contact', '<input class="fi" id="che-ref" value="' + E(c.ref || '') + '">')
      + f('Notes', '<input class="fi" id="che-notes" value="' + E(c.notes || '') + '">', 1),
      "twCharterSave('" + E(vid) + "')");
  };
  window.twCharterSave = function (vid) {
    var c = JSON.parse(JSON.stringify(S.map[vid] || {})); var ch = g('che-ch'), wo = g('che-wo'), to = g('che-to');
    if (!ch || !wo || !to) return uiAlert('Fill in the charterer, the work order no. and the validity date.');
    if (g('che-from') && g('che-from') > to) return uiAlert('“Valid from” is after “Valid till”.');
    Object.assign(c, { charterer: ch, wo: wo, from: g('che-from'), to: to, rate: g('che-rate'), ref: g('che-ref'), notes: g('che-notes') }); c.ext = c.ext || [];
    save(vid, c).then(function () { $i('tw-che').remove(); toast('📜 Charter saved — admins only', 'var(--ok)'); try { audit('📜 Charter details changed for ' + vn(vid) + ' (admins only)', 'var(--accent)'); } catch (e) {} }, function () {});
  };
  window.twCharterExt = function (vid, i) {
    var c = S.map[vid]; if (!c) return; var x = i != null ? (c.ext || [])[i] || {} : { from: endOf(c) ? addD(endOf(c), 1) : '' };
    modal('tw-che', (i != null ? 'Extension ' + (i + 1) : '＋ Extension') + ' — ' + E(vn(vid)), 'Charter with ' + E(c.charterer) + ' · order ' + E(c.wo || '') + ', now valid till ' + fd(endOf(c)) + '.',
      f('Extension order no. *', '<input class="fi" id="che-wo" value="' + E(x.wo || '') + '">') + f('Notes', '<input class="fi" id="che-notes" value="' + E(x.notes || '') + '">')
      + f('Valid from', '<input class="fi" type="date" id="che-from" value="' + E(x.from || '') + '">') + f('Valid till *', '<input class="fi" type="date" id="che-to" value="' + E(x.to || '') + '">')
      + (i != null ? '<div style="grid-column:1/-1"><a href="#" style="color:#b91c1c;font-size:12.5px" onclick="event.preventDefault();twCharterExtDel(\'' + E(vid) + '\',' + i + ')">Remove this extension</a></div>' : ''),
      "twCharterExtSave('" + E(vid) + "'," + (i == null ? 'null' : i) + ")");
  };
  window.twCharterExtSave = function (vid, i) {
    var c = JSON.parse(JSON.stringify(S.map[vid] || {})), wo = g('che-wo'), to = g('che-to'); if (!wo || !to) return uiAlert('Fill in the extension order no. and its validity date.');
    if (g('che-from') && g('che-from') > to) return uiAlert('“Valid from” is after “Valid till”.');
    c.ext = c.ext || []; var x = { id: (i != null && c.ext[i] && c.ext[i].id) || uidX(), wo: wo, from: g('che-from'), to: to, notes: g('che-notes') };
    if (i != null) c.ext[i] = x; else c.ext.push(x);
    save(vid, c).then(function () { $i('tw-che').remove(); toast('📜 Extension saved — valid till ' + fd(endOf(c)), 'var(--ok)'); try { audit('📜 Charter extension for ' + vn(vid) + ' (admins only)', 'var(--accent)'); } catch (e) {} }, function () {});
  };
  window.twCharterExtDel = function (vid, i) { if (!confirm('Remove this extension?')) return; var c = JSON.parse(JSON.stringify(S.map[vid] || {})); (c.ext || []).splice(i, 1); save(vid, c).then(function () { var m = $i('tw-che'); if (m) m.remove(); }, function () {}); };
  window.twCharterEnd = function (vid) {
    var c = S.map[vid]; if (!c || !confirm('The charter with ' + c.charterer + ' has ended? It moves to “Earlier charters”.')) return;
    var old = JSON.parse(JSON.stringify(c)); delete old.history; old.endedOn = td();
    save(vid, { history: (c.history || []).concat(old) }).then(function () { toast('📜 Moved to earlier charters', 'var(--ok)'); }, function () {});
  };

  /* all charters in one list */
  window.twCharters = function () {
    if (!boss()) return; var o = $i('tw-chl'), keep = o && o.querySelector('.modal') ? o.querySelector('.modal').scrollTop : 0; if (o) o.remove();
    var V = (DB.vessels || []).filter(Boolean).map(function (v) { return { v: v, c: S.map[v.id], st: state(S.map[v.id]) }; }).sort(function (a, b) { var x = a.st ? (a.st.dd == null ? 9e3 : a.st.dd) : 1e4, y = b.st ? (b.st.dd == null ? 9e3 : b.st.dd) : 1e4; return x - y; });
    var m = document.createElement('div'); m.id = 'tw-chl'; m.className = 'overlay on'; m.style.zIndex = 10070;
    m.innerHTML = '<div class="modal" style="max-width:900px"><div class="modal-title">📜 Charters — all vessels</div><div class="modal-sub">🔒 Master and admins only. Sorted by what ends first; alerts start ' + warnDays() + ' days before the validity ends.</div>' + (S.err ? '<div class="tw-ch-empty">🔒 ' + E(S.err) + '</div>' : '')
      + '<div style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:12.5px"><tr style="text-align:left;color:var(--t3)"><th style="padding:6px">Vessel</th><th>Charterer</th><th>Order no. now</th><th>Valid till</th><th>Status</th><th></th></tr>'
      + V.map(function (r) { return '<tr style="border-top:1px solid var(--b1)"><td style="padding:6px"><b>' + E(r.v.name) + '</b></td><td>' + E(r.c && r.c.charterer || '—') + '</td><td>' + E(r.c && r.c.charterer ? curWo(r.c) || '—' : '') + ((r.c && r.c.ext || []).length ? ' <span style="color:var(--t3)">(' + r.c.ext.length + ' ext.)</span>' : '') + '</td><td>' + (r.c && r.c.charterer ? fd(endOf(r.c)) : '') + '</td><td>' + (r.st ? '<span class="tw-ch-st" style="background:' + r.st.col + '">' + E(r.st.t) + '</span>' : '') + '</td><td style="white-space:nowrap">' + (r.c && r.c.charterer ? '<button class="btn btn-ghost btn-sm" onclick="twCharterExt(\'' + E(r.v.id) + '\')">＋ Ext.</button>' : '') + '<button class="btn btn-ghost btn-sm" onclick="twCharterEdit(\'' + E(r.v.id) + '\')">' + (r.c && r.c.charterer ? 'Edit' : '＋ Add') + '</button></td></tr>'; }).join('') + '</table></div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-chl\').remove()">Close</button></div></div>';
    document.body.appendChild(m); if (keep) m.querySelector('.modal').scrollTop = keep;
  };
  function chlBtn() { var p = $i('p-vessels'); if (!p || !p.classList.contains('on')) return; var h = p.querySelector('.page-hdr, .page-header'); if (!boss()) { var b0 = $i('tw-chl-btn'); if (b0) b0.remove(); return; } if (h && !$i('tw-chl-btn')) { var b1 = h.querySelector('.btn'); var x = document.createElement('button'); x.className = 'btn btn-outline btn-sm'; x.id = 'tw-chl-btn'; x.textContent = '📜 Charters'; x.onclick = function () { twCharters(); }; if (b1) b1.parentNode.insertBefore(x, b1); else h.appendChild(x); } }
  if (!window.TWCard) setInterval(chlBtn, 1200);

  /* alerts (admins only) */
  function wrapAlerts() {
    var o = window.twAlertItems; if (typeof o !== 'function' || o.__ch) return;
    var w = function () {
      var list = o.apply(this, arguments) || [];
      try { if (boss()) Object.keys(S.map).forEach(function (vid) { var c = S.map[vid], st = state(c); if (!st || st.dd == null || st.dd > warnDays()) return; list.push({ key: 'charter|' + vid + '|' + endOf(c), kind: 'Maintenance', icon: '📜', who: vn(vid), vid: vid, page: 'vessels', sev: st.dd < 0 ? 'overdue' : 'soon', date: endOf(c), days: st.dd, what: 'Charter with ' + c.charterer + ' (order ' + (curWo(c) || '—') + ') — ' + st.t, note: 'Add the extension on the vessel’s 📜 Charter tab' }); }); } catch (e) {}
      return list;
    };
    w.__ch = 1; Object.keys(o).forEach(function (k) { w[k] = o[k]; }); window.twAlertItems = w; try { eval('twAlertItems = window.twAlertItems'); } catch (e) {}
  }
  wrapAlerts(); setTimeout(wrapAlerts, 1500); setTimeout(wrapAlerts, 4000);

  var st = document.createElement('style');
  st.textContent = '.tw-ch-note{font-size:11.5px;color:var(--t3);margin-bottom:8px}.tw-ch-empty{font-size:12.5px;color:var(--t3);padding:6px 0 10px}'
    + '.tw-ch-card{border:1px solid var(--b1);border-radius:12px;padding:12px 14px}.tw-ch-top{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}'
    + '.tw-ch-st{color:#fff;font-size:11px;font-weight:800;padding:3px 9px;border-radius:999px;white-space:nowrap}.tw-ch-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin-top:10px}'
    + '.tw-ch-grid span{display:block;font-size:10.5px;text-transform:uppercase;letter-spacing:.4px;color:var(--t3);font-weight:700}.tw-ch-grid b{font-size:13px}'
    + '.tw-ch-sub{font-size:12px;font-weight:700;color:var(--t2);margin:10px 0 4px}.tw-ch-ext{font-size:12.5px;padding:4px 0;border-top:1px dashed var(--b1)}'
    + '.tw-ch-old{margin-top:12px;padding:10px 12px;border:1px solid #fcd34d;background:#fffbeb;border-radius:10px;font-size:12.5px;color:#78350f}[data-theme=dark] .tw-ch-old{background:#422006;color:#fde68a}.tw-ch-chip{display:inline-flex;align-items:center;font-size:11px;font-weight:700;padding:3px 8px;border-radius:999px;border:1px solid;margin-right:4px;background:var(--bg1,#fff);max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}';
  document.head.appendChild(st);
})();
