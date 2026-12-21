/* ═══════════════════════════════════════════════════════════════════════
   9.91 — Fixes asked on 20 Dec
   • Crew list print: picking a company shows only that company's tugs
     (and "all" means all crew of that company).
   • Fuel log edit: "Diesel given out" can be added or changed on ANY entry,
     old ones too; it is no longer lost when an entry is edited, and the
     transfer record is kept in step. The receiving tug's form shows the
     transfer in with "Add to received".
   • Courier register: item-wise "what is inside" (item, qty, reference),
     shown in the list and in an item-wise Excel.
   • Master is final: a square set in the Access Map always decides what a
     person sees — no other old rule can hide it again.
   • Page names in the top bar instead of internal ids ("godpanel").
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function vs() { return (DB.vessels || []).filter(Boolean); }
  function vn(id) { try { return vname(id); } catch (e) { return id; } }
  function num(v) { var n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isNaN(n) ? 0 : n; }
  function me() { return (window.CU && CU.name) || ''; }
  function coOf(v) { return v.company || v.companyId || v.ownerCompany || ''; }

  /* ═════════════ crew list: company → its tugs ═════════════ */
  function coVessels(coId) { var co = (DB.companies || []).filter(function (c) { return c && c.id === coId; })[0]; return vs().filter(function (v) { return coOf(v) === coId || (co && (String(v.owner || '').toUpperCase() === String(co.name || '').toUpperCase())); }); }
  function fillPclVessels() {
    var c = $i('pcl-company'), s = $i('pcl-vessel'); if (!c || !s) return;
    var list = coVessels(c.value), useAll = !list.length, keep = s.value;
    var L = useAll ? vs() : list, ids = L.map(function (v) { return v.id; });
    var crewN = function (v) { return (DB.crew || []).filter(function (cr) { return cr && (cr.vessel === v.id || cr.vessel === v.name); }).length; };
    var tot = (DB.crew || []).filter(function (cr) { return cr && (ids.indexOf(cr.vessel) >= 0 || L.some(function (v) { return v.name === cr.vessel; })); }).length;
    s.innerHTML = '<option value="all">— All crew of ' + (useAll ? 'the fleet' : E((c.options[c.selectedIndex] || {}).text || 'this company')) + ' (' + tot + ') —</option>' + L.map(function (v) { return '<option value="' + E(v.id) + '">' + E(v.name) + ' (' + crewN(v) + ' crew)</option>'; }).join('');
    s.value = ids.indexOf(keep) >= 0 ? keep : 'all';
    s.__twCo = c.value;
    var mi = $i('pcl-master'), crewIn = (DB.crew || []).filter(function (cr) { return cr && (ids.indexOf(cr.vessel) >= 0 || L.some(function (v) { return v.name === cr.vessel; })); });
    if (mi && !useAll && !crewIn.some(function (cr) { return cr.name === mi.value; })) { var mc = crewIn.filter(function (cr) { return /master/i.test(cr.role || ''); })[0]; mi.value = mc ? mc.name : 'Master in Command'; }
  }
  if (typeof renderCrewListLetterheadPreview === 'function') {
    var oR = renderCrewListLetterheadPreview;
    renderCrewListLetterheadPreview = window.renderCrewListLetterheadPreview = function () {
      var c = $i('pcl-company'), s = $i('pcl-vessel');
      if (c && s && s.__twCo !== c.value) fillPclVessels();
      if (c && s && s.value === 'all') {
        var L = coVessels(c.value);
        if (L.length) { var keep = DB.crew, ids = L.map(function (v) { return v.id; }), names = L.map(function (v) { return v.name; }); DB.crew = (keep || []).filter(function (cr) { return cr && (ids.indexOf(cr.vessel) >= 0 || names.indexOf(cr.vessel) >= 0); }); try { return oR.apply(this, arguments); } finally { DB.crew = keep; } }
      }
      return oR.apply(this, arguments);
    };
  }
  if (typeof openPrintCrewListModal === 'function') {
    var oO = openPrintCrewListModal;
    openPrintCrewListModal = window.openPrintCrewListModal = function (vid) {
      var r = oO.apply(this, arguments), c = $i('pcl-company'), s = $i('pcl-vessel');
      if (c && vid && vid !== 'all') { var v = vs().filter(function (x) { return x.id === vid; })[0]; if (v && coOf(v) && [].some.call(c.options, function (o) { return o.value === coOf(v); })) c.value = coOf(v); }
      if (s) s.__twCo = null; fillPclVessels(); if (vid && s) s.value = vid; try { renderCrewListLetterheadPreview(); } catch (e) {}
      if (s && !s.__twHook) { s.__twHook = 1; s.addEventListener('change', function () { try { renderCrewListLetterheadPreview(); } catch (e) {} }); }
      return r;
    };
  }

  /* ═════════════ fuel log: diesel given out on any entry ═════════════ */
  function fleetMatch(name) { var n = String(name || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!n) return null; return vs().filter(function (v) { var m = String(v.name || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return m && (m === n || n.indexOf(m) >= 0 && m.length >= 4); }).sort(function (a, b) { return b.name.length - a.name.length; })[0] || null; }
  function parseOut(txt) {
    return String(txt || '').split(/\n+/).map(function (l) { l = l.trim(); if (!l) return null; var m = l.match(/(\d+(?:\.\d+)?)\s*(?:l|ltr|ltrs|litres?|liters?)?\b/i); if (!m) return null; var to = l.replace(m[0], '').replace(/^\s*(to|-|–|:)\s*/i, '').replace(/\s*(to|-|–|:)\s*$/i, '').trim(); return to ? { qty: +m[1], to: to.toUpperCase() } : null; }).filter(Boolean);
  }
  setInterval(function () {
    var m = $i('tw-hsd-ed'); if (!m || m.querySelector('#he-out') || m.querySelector('#he-xfer')) return; /* 9.98.2: the edit form has its own “HSD given out” rows now */
    var close = $i('he-close'); if (!close) return;
    var vEl = $i('he-vessel'), dEl = $i('he-date');
    var cur = (window.__twHeCur && window.__twHeCur.out) || [];
    var box = document.createElement('div'); box.className = 'tw-he-out';
    box.innerHTML = '<label class="fl">⛽ Diesel given out (transfer) — one per line, e.g. <i>500 to BURAQ 2</i> or <i>200 to SHORE TANK</i></label><textarea class="fi" id="he-out" rows="2" data-nocaps placeholder="litres to whom">' + E(cur.map(function (x) { return x.qty + ' to ' + x.to; }).join('\n')) + '</textarea><div id="he-in" style="font-size:12px;margin-top:4px"></div>';
    var host = close.closest('div[style*="border"]') || close.parentNode.parentNode; host.appendChild(box);
    var showIn = function () {
      var vid = vEl.value, d = dEl.value, ins = (DB.fuelTransfers || []).filter(function (t) { return t && t.toVessel === vid && t.date === d; });
      $i('he-in').innerHTML = ins.length ? '⬇ Transfer in on this day: ' + ins.map(function (t) { return '<b>' + t.qty + ' L</b> from ' + E(vn(t.fromVessel)); }).join(', ') + ' <button type="button" class="btn btn-outline btn-sm" id="he-in-add">Add to received</button>' : '';
      var b = $i('he-in-add'); if (b) b.onclick = function () { var r = $i('he-recv'); r.value = num(r.value) + ins.reduce(function (s, t) { return s + num(t.qty); }, 0); r.dispatchEvent(new Event('input', { bubbles: true })); b.disabled = true; b.textContent = '✓ added'; };
    };
    vEl.addEventListener('change', showIn); dEl.addEventListener('change', showIn); showIn();
  }, 500);
  if (typeof window.twHsdEdit === 'function') {
    var oE = window.twHsdEdit;
    window.twHsdEdit = function (key, ti) { var e = (DB.hsd || {})[key], t = e && e.trips && e.trips[ti]; window.__twHeCur = { out: (t && t.hsd && t.hsd.outTo) || [], key: key, ti: ti, date: e && e.date, vid: e && e.vessel }; return oE.apply(this, arguments); };
  }
  if (typeof window.twHsdEditSave === 'function') {
    var oS = window.twHsdEditSave;
    window.twHsdEditSave = function (key, ti) {
      var outEl = $i('he-out'), lines = outEl ? parseOut(outEl.value) : null, date = ($i('he-date') || {}).value, vid = ($i('he-vessel') || {}).value;
      var before = (window.__twHeCur || {}), was = JSON.stringify(before.out || []);
      var r = oS.apply(this, arguments);
      if (lines == null) return r;
      var nkey = date + '_' + vid, e = (DB.hsd || {})[nkey]; if (!e || !Array.isArray(e.trips)) return r;
      var t = nkey === key ? e.trips[ti] : e.trips[e.trips.length - 1]; if (!t) return r;
      var out = lines.reduce(function (s, x) { return s + x.qty; }, 0);
      t.hsd = t.hsd || {}; t.hsd.out = out; t.hsd.outTo = lines.length ? lines : null;
      var tot = num(t.me && t.me.cons) + num(t.dg && t.dg.cons);
      t.checks = Math.abs(num(t.hsd.open) + num(t.hsd.recv) - tot - out - num(t.hsd.close)) > 0.5 ? ['closing written ' + t.hsd.close + ' L but opening + received − consumption − given out = ' + (num(t.hsd.open) + num(t.hsd.recv) - tot - out) + ' L'] : [];
      DB.fuelTransfers = (DB.fuelTransfers || []).filter(function (x) { return !(x && x.src === 'daily-log' && ((x.fromVessel === vid && x.date === date) || (x.fromVessel === before.vid && x.date === before.date))); });
      lines.forEach(function (x) { var v = fleetMatch(x.to), to = v && v.id !== vid ? v.id : 'EXT:' + x.to; var rec = { id: typeof uid === 'function' ? uid() : 'ft' + Date.now() + Math.random(), material: 'HSD (Diesel)', fromVessel: vid, toVessel: to, toOther: v ? null : { cat: '', name: x.to }, qty: x.qty, unit: 'Litres', date: date, ref: 'Daily engine log', rem: 'Given out as written in the daily log (already taken off the closing stock)', src: 'daily-log', inDailyLog: true, by: me() }; DB.fuelTransfers.unshift(typeof meta === 'function' ? meta(rec) : rec); });
      if (JSON.stringify(lines) !== was) { try { audit('Fuel given out on ' + date + ' (' + vn(vid) + '): ' + (lines.length ? lines.map(function (x) { return x.qty + ' L to ' + x.to; }).join(', ') : 'none'), 'var(--accent)'); } catch (e2) {} }
      try { saveDB(); } catch (e3) {} try { TWSync.syncNow(['hsd', 'fuelTransfers']); } catch (e4) {} try { renderHSD(); } catch (e5) {}
      return r;
    };
  }
  /* new daily-log form: transfers in on that day */
  setInterval(function () {
    var vEl = $i('te-vessel'), dEl = $i('te-date'); if (!vEl || !dEl) return;
    var sig = vEl.value + '|' + dEl.value, bar = $i('tw-te-in'); if (bar && bar.getAttribute('data-s') === sig) return;
    var ins = (DB.fuelTransfers || []).filter(function (t) { return t && t.toVessel === vEl.value && t.date === dEl.value; });
    if (!bar) { bar = document.createElement('div'); bar.id = 'tw-te-in'; bar.className = 'tw-dayhint'; var host = dEl.closest('.modal'); if (!host) return; (host.querySelector('.modal-sub') || host.querySelector('.modal-title')).insertAdjacentElement('afterend', bar); }
    bar.setAttribute('data-s', sig); bar.style.display = ins.length ? '' : 'none';
    bar.innerHTML = ins.length ? '<b>⬇ Diesel received by transfer that day:</b> ' + ins.map(function (t) { return t.qty + ' L from ' + E(vn(t.fromVessel)); }).join(', ') + ' — remember to put it in “received”.' : '';
  }, 800);

  /* ═════════════ courier: item-wise contents ═════════════ */
  var CUR = null;
  if (typeof window.twCourForm === 'function') {
    var oCF = window.twCourForm;
    window.twCourForm = function (id) { CUR = id || null; var r = oCF.apply(this, arguments); setTimeout(itemsUI, 30); return r; };
  }
  function courList() { return (DB.courierLog || []).filter(Boolean); }
  function itemsUI() {
    var w = $i('tw-cour'), cont = $i('co-contents'); if (!w || !cont || w.querySelector('#co-items')) return;
    var rec = CUR ? courList().filter(function (x) { return x.id === CUR; })[0] : null, items = (rec && rec.items) || [];
    var fg = cont.closest('.fg'); fg.querySelector('.fl').innerHTML = 'What is inside * <small style="color:var(--t3)">— item by item</small>';
    cont.style.display = 'none';
    var box = document.createElement('div'); box.id = 'co-items';
    var row = function (it) { return '<tr><td><input class="fi ci-n" data-nocaps value="' + E(it.name || '') + '" placeholder="e.g. Original COC"></td><td><input class="fi ci-q" type="number" min="1" value="' + E(it.qty || 1) + '" style="width:64px"></td><td><input class="fi ci-r" data-nocaps value="' + E(it.ref || '') + '" placeholder="No. / name / for whom"></td><td><button type="button" class="btn btn-ghost btn-sm ci-x">✕</button></td></tr>'; };
    if (!items.length && rec && rec.contents) items = [{ name: rec.contents, qty: 1, ref: '' }];
    box.innerHTML = '<table class="tw-ci"><thead><tr><th>Item</th><th>Qty</th><th>Reference / for</th><th></th></tr></thead><tbody>' + (items.length ? items : [{}]).map(row).join('') + '</tbody></table><button type="button" class="btn btn-outline btn-sm" id="ci-add">＋ Add item</button>';
    fg.appendChild(box);
    var tb = box.querySelector('tbody');
    $i('ci-add').onclick = function () { tb.insertAdjacentHTML('beforeend', row({ qty: 1 })); tb.lastElementChild.querySelector('.ci-n').focus(); };
    tb.onclick = function (e) { if (e.target.classList.contains('ci-x')) { if (tb.children.length > 1) e.target.closest('tr').remove(); else e.target.closest('tr').querySelectorAll('input').forEach(function (i) { i.value = i.classList.contains('ci-q') ? 1 : ''; }); } };
    var read = function () { return [].map.call(tb.children, function (tr) { return { name: tr.querySelector('.ci-n').value.trim(), qty: num(tr.querySelector('.ci-q').value) || 1, ref: tr.querySelector('.ci-r').value.trim() }; }).filter(function (x) { return x.name; }); };
    var save = $i('co-save');
    save.addEventListener('click', function () {
      var it = read(); cont.value = it.map(function (x) { return (x.qty > 1 ? x.qty + ' × ' : '') + x.name + (x.ref ? ' (' + x.ref + ')' : ''); }).join(', ');
      var before = courList().length, id = CUR;
      setTimeout(function () {
        var r = id ? courList().filter(function (x) { return x.id === id; })[0] : (courList().length > before ? DB.courierLog[DB.courierLog.length - 1] : null);
        if (r) { r.items = it; try { saveDB(); } catch (e) {} }
      }, 150);
    }, true);
  }
  window.twCourItemsExcel = function () {
    var rows = [['Date', 'In / Out', 'To / From', 'Docket / AWB', 'Item', 'Qty', 'Reference / for', 'Status']];
    courList().slice().sort(function (a, b) { return String(a.date) < String(b.date) ? -1 : 1; }).forEach(function (c) { var its = (c.items && c.items.length) ? c.items : [{ name: c.contents || '', qty: 1, ref: '' }]; its.forEach(function (x) { rows.push([c.date, c.dir, c.party, c.awb || '', x.name, x.qty, x.ref || '', c.status || '']); }); });
    if (typeof twExcelDownload === 'function') twExcelDownload([{ name: 'Courier items', rows: rows }], 'TugWatch_Courier_Items');
  };
  setInterval(function () {
    var p = $i('p-courier'); if (!p || !p.classList.contains('on')) return;
    var hd = p.querySelector('.page-hdr > div:last-child'); if (hd && !hd.querySelector('.ci-xl')) hd.insertAdjacentHTML('beforeend', '<button class="btn btn-outline btn-sm ci-xl" onclick="twCourItemsExcel()">📦 Item-wise Excel</button>');
  }, 1200);

  /* ═════════════ Master is final: the Access Map decides ═════════════ */
  function accEntry() { if (!window.CU || !CU.username) return null; var m = (DB.masterConfig && DB.masterConfig.access) || {}, e = m[String(CU.username).toUpperCase()]; return e && e.pages ? e : null; }
  function isMasterU() { return !!(window.CU && (CU.role === 'master' || (typeof isTempMaster === 'function' && isTempMaster()))); }
  var finalWrap = setInterval(function () {
    if (typeof canAccessPage !== 'function' || canAccessPage.__twFinal) return;
    var oC = canAccessPage;
    var w = function (page) {
      if (isMasterU()) return oC.apply(this, arguments);
      var e = accEntry(), r = e && e.pages[page];
      if (r && typeof r === 'object' && Object.keys(r).length) return !!(r.v || r.a || r.e);
      if (r && typeof r === 'object' && !Object.keys(r).length) return false;
      return oC.apply(this, arguments);
    };
    w.__twFinal = 1; canAccessPage = window.canAccessPage = w; try { eval('canAccessPage = window.canAccessPage'); } catch (x) {}
    if (typeof twAccRights === 'function' && !twAccRights.__twFinal) {
      var oR2 = twAccRights;
      var w2 = function (page) { if (isMasterU()) return oR2.apply(this, arguments); var e = accEntry(), r = e && e.pages[page]; if (r && typeof r === 'object' && Object.keys(r).length) return r; return oR2.apply(this, arguments); };
      w2.__twFinal = 1; twAccRights = window.twAccRights = w2; try { eval('twAccRights = window.twAccRights'); } catch (x) {}
    }
    try { if (typeof twApplyMenuAccess === 'function') twApplyMenuAccess(); } catch (x) {}
  }, 1500);

  /* ═════════════ page names in the top bar ═════════════ */
  try { if (typeof PAGE_TITLES !== 'undefined') { PAGE_TITLES.godpanel = PAGE_TITLES.godpanel && !/god/i.test(PAGE_TITLES.godpanel) ? PAGE_TITLES.godpanel : 'Master Governance'; } } catch (e) {}
  setInterval(function () {
    var t = $i('page-title'); if (!t) return; var x = t.textContent.trim();
    if (!/^[a-z0-9-]+$/.test(x) && !/god\s*panel/i.test(x)) return;
    var n = document.querySelector('#sidebar .nav-item[data-page="' + x + '"]'), lab = x === 'godpanel' ? 'Master Governance' : n ? n.textContent.replace(/\d+\s*$/, '').replace(/^[^A-Za-z0-9]+/, '').trim() : '';
    if (lab) t.textContent = lab;
  }, 600);

  var st = document.createElement('style');
  st.textContent = '.tw-he-out{margin-top:10px}.tw-he-out .fl i{font-weight:500;color:var(--t3)}.tw-ci{width:100%;border-collapse:collapse;margin:0 0 6px}.tw-ci th{font-size:11px;color:var(--t3);text-align:left;padding:2px 4px}.tw-ci td{padding:2px 4px}.tw-ci .fi{padding:6px 8px}';
  document.head.appendChild(st);
})();
