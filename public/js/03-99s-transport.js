/* ═══════════════════════════════════════════════════════════════════════
   9.91.1 — Transport register · challan vehicle & driver · small fixes
   1. "Photo damaged / link missing" was painted over whole pages: one
      broken picture marked its parent, and the parent was the page itself.
      Now only the picture's own small box is marked, the mark goes away
      when the picture loads, and hidden / empty pictures are ignored.
   2. Transporters page: transport companies with their vehicles and
      drivers, plus "Our vehicles & drivers" (company vehicles from the
      Vehicles page and our own drivers). Licence / vehicle papers alerts.
   3. Challan: pick the vehicle (ours or a transporter's) and the driver —
      vehicle no., driver, mobile and licence fill in by themselves.
   4. Free-text boxes for vehicle no., driver, transporter, vendor and
      supplier now suggest saved names as you type.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function fd(d) { try { return d ? fmtDate(d) : ''; } catch (e) { return d || ''; } }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function U() { return typeof uid === 'function' ? uid() : '_' + Math.random().toString(36).slice(2, 9); }
  function boss() { return !!(window.CU && /master|admin/i.test(CU.role || '')); }
  function save(cols, what) { try { saveDB(); } catch (e) {} try { TWSync.syncNow(cols || []); } catch (e) {} if (what) try { audit(what, 'var(--accent)'); } catch (e) {} }
  function days(d) { if (!d) return null; var x = Date.parse(String(d).slice(0, 10) + 'T00:00:00Z'), t = Date.parse(td() + 'T00:00:00Z'); return isNaN(x) ? null : Math.round((x - t) / 864e5); }
  function arr(k) { if (!Array.isArray(DB[k])) DB[k] = (DB[k] && typeof DB[k] === 'object' ? Object.keys(DB[k]).map(function (q) { return DB[k][q]; }).filter(Boolean) : []); /* 9.99.76: convert, never wipe */ return DB[k]; }
  function live(k) { return (DB[k] || []).filter(Boolean); }
  function up(s) { return String(s || '').toUpperCase().replace(/\s+/g, ' ').trim(); }

  /* ═════════════ 1 · broken-picture marks ═════════════ */
  function bigBox(b) { if (!b || b === document.body || b === document.documentElement) return true; if (b.classList && (b.classList.contains('page') || b.classList.contains('main') || b.classList.contains('content'))) return true; var r = b.getBoundingClientRect(); return r.width > 520 || r.height > 380; }
  function stillBad(box) {
    var imgs = box.tagName === 'IMG' ? [box] : [].slice.call(box.querySelectorAll('img'));
    return imgs.some(function (im) { var s = im.getAttribute('src'); if (!s) return false; var cs = getComputedStyle(im); if (im.style.display === 'none' || cs.display === 'none') return false; return im.complete && !im.naturalWidth; });
  }
  function unmark(box) { box.classList.remove('tw-img-bad'); box.removeAttribute('data-twbad'); if (/^(Photo|Never|Could not|iPhone)/.test(box.title || '')) box.title = ''; [].forEach.call(box.querySelectorAll('img'), function (im) { if (im.style.visibility === 'hidden' && im.naturalWidth) im.style.visibility = ''; }); }
  function tidyMarks() { [].forEach.call(document.querySelectorAll('.tw-img-bad'), function (b) { if (bigBox(b) || !stillBad(b)) unmark(b); }); }
  document.addEventListener('error', function (e) {
    var t = e.target; if (!t || t.tagName !== 'IMG') return;
    var src = t.getAttribute('src');
    /* an emptied / hidden picture is not a damaged photo */
    if (!src || t.style.display === 'none') { setTimeout(function () { var b = t.closest('.photo-thumb') || t.parentNode; if (b && b.classList && b.classList.contains('tw-img-bad') && !stillBad(b)) unmark(b); }, 0); return; }
    setTimeout(function () { var b = t.closest('.photo-thumb') || t.parentNode; if (b && b.classList && b.classList.contains('tw-img-bad') && bigBox(b)) { unmark(b); t.style.display = 'none'; } }, 0);
  }, true);
  document.addEventListener('load', function (e) { var t = e.target; if (!t || t.tagName !== 'IMG') return; var b = t.closest('.tw-img-bad'); if (b && !stillBad(b)) unmark(b); }, true);
  setInterval(tidyMarks, 1500);
  window.twTidyImgMarks = tidyMarks;

  /* ═════════════ 2 · Transporters register ═════════════ */
  var TP = 'transporters', VTYPES = ['Truck', 'Trailer', 'Tanker', 'Tempo / LCV', 'Pick-up', 'Car', 'Crane', 'Hydra', 'Forklift', 'Bike', 'Other'];
  function addPage(id, label, after, hook, icon, kw) {
    var t = setInterval(function () {
      var dash = $i('p-dashboard'), anchor = document.querySelector('.nav-item[data-page="' + after + '"]') || document.querySelector('.nav-item[data-page="courier"]'); if (!dash || !anchor) return;
      if (!$i('p-' + id)) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-' + id; dash.parentNode.appendChild(d); }
      if (!document.querySelector('.nav-item[data-page="' + id + '"]')) { var n = document.createElement('div'); n.className = 'nav-item'; n.setAttribute('data-page', id); n.textContent = label; anchor.parentNode.insertBefore(n, anchor.nextSibling); }
      try { PAGE_HOOKS[id] = hook; PAGE_TITLES[id] = label; } catch (e) {}
      try { if (typeof SYSTEM_SEARCH_PAGES !== 'undefined') SYSTEM_SEARCH_PAGES.push({ name: label, keywords: kw, icon: icon, page: id, sub: label }); } catch (e) {}
      clearInterval(t);
    }, 800);
  }
  addPage(TP, 'Transporters', 'vehicles', 'twRenderTransporters', '🚚', 'transporter transport company truck trailer tanker lorry driver licence vehicle hire logistics challan');

  /* all vehicles and drivers the office can pick (ours first) */
  function ownVehicles() { return live('vehicles').map(function (v) { return { key: 'own|' + v.id, src: 'own', tr: '', no: up(v.regNo), type: v.type || '', cap: '', driver: v.driver || '', mob: v.driverMob || '', lic: v.driverLic || '' }; }); }
  function ownDrivers() { return live('ownDrivers'); }
  function allVehicles() {
    var L = ownVehicles();
    live(TP).forEach(function (t) { (t.vehicles || []).filter(Boolean).forEach(function (v, i) { L.push({ key: 'tr|' + t.id + '|' + i, src: 'tr', trId: t.id, tr: t.name, no: up(v.no), type: v.type || '', cap: v.cap || '', driver: v.driver || '', mob: '', lic: '' }); }); });
    return L.filter(function (v) { return v.no; });
  }
  function driversFor(trId) {
    var D = [];
    if (!trId || trId === 'own') { ownDrivers().forEach(function (d) { D.push({ name: d.name, mob: d.mobile || '', lic: d.licence || '', exp: d.licExp || '', own: 1 }); }); live('vehicles').forEach(function (v) { if (v.driver && !D.some(function (x) { return up(x.name) === up(v.driver); })) D.push({ name: v.driver, mob: v.driverMob || '', lic: v.driverLic || '', own: 1 }); }); }
    live(TP).forEach(function (t) { if (trId && trId !== 'own' && t.id !== trId) return; if (!trId || trId !== 'own') (t.drivers || []).filter(Boolean).forEach(function (d) { D.push({ name: d.name, mob: d.mobile || '', lic: d.licence || '', exp: d.licExp || '', tr: t.name }); }); });
    return D.filter(function (d) { return d.name; });
  }
  window.TWTRANS = { allVehicles: allVehicles, driversFor: driversFor };

  var tab = 'tr', q = '';
  window.twRenderTransporters = function () {
    var p = $i('p-' + TP); if (!p) return;
    var T = live(TP), qq = q.toLowerCase();
    var trs = T.filter(function (t) { return !qq || JSON.stringify(t).toLowerCase().indexOf(qq) >= 0; }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
    var expSoon = [];
    T.forEach(function (t) { (t.drivers || []).forEach(function (d) { var n = days(d && d.licExp); if (n != null && n <= 30) expSoon.push(d.name + ' (' + t.name + ') licence ' + (n < 0 ? 'expired ' : 'ends ') + fd(d.licExp)); }); });
    ownDrivers().forEach(function (d) { var n = days(d.licExp); if (n != null && n <= 30) expSoon.push(d.name + ' (our driver) licence ' + (n < 0 ? 'expired ' : 'ends ') + fd(d.licExp)); });
    var h = '<div class="page-hdr" style="flex-wrap:wrap;gap:10px"><div><div class="page-hdr-title">🚚 Transporters</div><div style="font-size:12px;color:var(--t3)">Transport companies, their vehicles and drivers — and our own company vehicles. Pick them in a challan with one tap.</div></div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap"><input class="fi" type="search" placeholder="🔍 Search name, vehicle no., driver…" style="width:240px" value="' + E(q) + '" oninput="twTrQ(this.value)">'
      + (tab === 'tr' ? '<button class="btn btn-primary" onclick="twTrEdit()">＋ New transporter</button>' : '<button class="btn btn-primary" onclick="twOwnDrvEdit()">＋ Our driver</button><button class="btn btn-outline" onclick="go(\'vehicles\')">🚗 Company vehicles page</button>')
      + '<button class="btn btn-outline" onclick="twTrExcel()">⬇ Excel</button></div></div>'
      + '<div style="display:flex;gap:6px;margin:4px 0 12px"><button class="btn btn-sm ' + (tab === 'tr' ? 'btn-primary' : 'btn-outline') + '" onclick="twTrTab(\'tr\')">🏢 Transport companies (' + T.length + ')</button><button class="btn btn-sm ' + (tab === 'own' ? 'btn-primary' : 'btn-outline') + '" onclick="twTrTab(\'own\')">🚗 Our vehicles & drivers (' + live('vehicles').length + ' · ' + ownDrivers().length + ')</button></div>'
      + (expSoon.length ? '<div class="tw-tr-warn">⚠️ ' + expSoon.map(E).join(' · ') + '</div>' : '');
    if (tab === 'tr') {
      h += trs.length ? '<div class="tw-tr-grid">' + trs.map(function (t) {
        var vs = (t.vehicles || []).filter(Boolean), ds = (t.drivers || []).filter(Boolean);
        return '<div class="tw-tr-card"><div style="display:flex;justify-content:space-between;gap:8px"><div><b style="font-size:15px">' + E(t.name) + '</b>' + (t.gst ? '<div class="tw-tr-s">GSTIN ' + E(t.gst) + '</div>' : '') + '</div><div style="display:flex;gap:4px"><button class="btn btn-outline btn-sm" onclick="twTrEdit(\'' + t.id + '\')">✏️ Edit</button>' + (boss() ? '<button class="btn btn-ghost btn-sm" onclick="twTrDel(\'' + t.id + '\')">🗑</button>' : '') + '</div></div>'
          + '<div class="tw-tr-s">' + [t.person && '👤 ' + E(t.person), t.mobile && '📞 <a href="tel:' + E(t.mobile) + '">' + E(t.mobile) + '</a>', t.email && '✉️ ' + E(t.email), t.city && '📍 ' + E(t.city)].filter(Boolean).join(' · ') + '</div>'
          + (vs.length ? '<div class="tw-tr-l"><b>🚛 Vehicles</b> ' + vs.map(function (v) { return '<span class="tw-tr-chip">' + E(up(v.no)) + (v.type ? ' · ' + E(v.type) : '') + (v.cap ? ' · ' + E(v.cap) : '') + '</span>'; }).join('') + '</div>' : '')
          + (ds.length ? '<div class="tw-tr-l"><b>🧑‍✈️ Drivers</b> ' + ds.map(function (d) { var n = days(d.licExp); return '<span class="tw-tr-chip' + (n != null && n < 0 ? ' bad' : n != null && n <= 30 ? ' warn' : '') + '">' + E(d.name) + (d.mobile ? ' · ' + E(d.mobile) : '') + (d.licExp ? ' · lic ' + fd(d.licExp) : '') + '</span>'; }).join('') + '</div>' : '')
          + (t.rates ? '<div class="tw-tr-s">💰 ' + E(t.rates) + '</div>' : '') + '</div>';
      }).join('') + '</div>' : '<div class="empty" style="padding:40px;text-align:center">No transporters yet — add the transport companies you hire trucks, trailers or tankers from.</div>';
    } else {
      var V = live('vehicles'), D = ownDrivers();
      h += '<div class="tw-tr-grid"><div class="tw-tr-card"><b>🚗 Company vehicles</b> <span class="tw-tr-s">(edit on the Vehicles page)</span>' + (V.length ? V.map(function (v) { return '<div class="tw-tr-row"><b>' + E(up(v.regNo)) + '</b> ' + E(v.type || '') + ' ' + E(v.model || '') + (v.driver ? ' · 🧑‍✈️ ' + E(v.driver) + (v.driverMob ? ' ' + E(v.driverMob) : '') : '') + '</div>'; }).join('') : '<div class="tw-tr-s">No company vehicles yet.</div>') + '</div>'
        + '<div class="tw-tr-card"><b>🧑‍✈️ Our drivers</b>' + (D.length ? D.map(function (d) { var n = days(d.licExp); return '<div class="tw-tr-row" style="display:flex;justify-content:space-between;gap:6px"><span><b>' + E(d.name) + '</b>' + (d.mobile ? ' · ' + E(d.mobile) : '') + (d.licence ? ' · Lic ' + E(d.licence) : '') + (d.licExp ? ' · <span style="color:' + (n < 0 ? '#dc2626' : n <= 30 ? '#b45309' : 'inherit') + '">valid ' + fd(d.licExp) + '</span>' : '') + '</span><span><button class="btn btn-ghost btn-sm" onclick="twOwnDrvEdit(\'' + d.id + '\')">✏️</button>' + (boss() ? '<button class="btn btn-ghost btn-sm" onclick="twOwnDrvDel(\'' + d.id + '\')">🗑</button>' : '') + '</span></div>'; }).join('') : '<div class="tw-tr-s">No drivers yet — ＋ Our driver.</div>') + '</div></div>';
    }
    p.innerHTML = h;
  };
  window.twTrTab = function (t) { tab = t; twRenderTransporters(); };
  var qT; window.twTrQ = function (v) { q = v; clearTimeout(qT); qT = setTimeout(function () { var a = document.activeElement, pos = a && a.selectionStart; twRenderTransporters(); var i = document.querySelector('#p-' + TP + ' input[type=search]'); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (e) {} } }, 300); };

  function rowsHtml(kind, list) {
    return (list.length ? list : [{}]).map(function (x) { return rowHtml(kind, x); }).join('');
  }
  function rowHtml(kind, x) {
    x = x || {};
    if (kind === 'v') return '<div class="tw-tr-er" data-k="v"><input class="fi" data-f="no" placeholder="GJ-12-AB-1234" value="' + E(x.no || '') + '"><select class="fi" data-f="type"><option value="">type</option>' + VTYPES.map(function (t) { return '<option' + (t === x.type ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select><input class="fi" data-f="cap" placeholder="capacity e.g. 20 T" value="' + E(x.cap || '') + '"><input class="fi" data-f="driver" placeholder="usual driver" value="' + E(x.driver || '') + '"><button class="btn btn-ghost btn-sm" onclick="this.parentNode.remove()">✕</button></div>';
    return '<div class="tw-tr-er" data-k="d"><input class="fi" data-f="name" placeholder="driver name" value="' + E(x.name || '') + '"><input class="fi" data-f="mobile" placeholder="mobile" value="' + E(x.mobile || '') + '"><input class="fi" data-f="licence" placeholder="licence no." value="' + E(x.licence || '') + '"><input class="fi" type="date" data-f="licExp" title="licence valid till" value="' + E(x.licExp || '') + '"><button class="btn btn-ghost btn-sm" onclick="this.parentNode.remove()">✕</button></div>';
  }
  window.twTrAddRow = function (k) { var b = $i('tw-tr-' + k); if (b) b.insertAdjacentHTML('beforeend', rowHtml(k, {})); };
  function readRows(k) { return [].map.call(document.querySelectorAll('#tw-tr-' + k + ' .tw-tr-er'), function (r) { var o = {}; [].forEach.call(r.querySelectorAll('[data-f]'), function (i) { o[i.getAttribute('data-f')] = i.value.trim(); }); if (o.no) o.no = up(o.no); return o; }).filter(function (o) { return o.no || o.name; }); }
  window.twTrEdit = function (id) {
    var t = id ? live(TP).filter(function (x) { return x.id === id; })[0] : null; t = t || {};
    var old = $i('tw-tr-m'); if (old) old.remove();
    var f = function (lab, k, ph, ty) { return '<div class="fg" style="margin:0"><label class="fl">' + lab + '</label><input class="fi" id="tw-tr-' + k + 'i"' + (ty ? ' type="' + ty + '"' : '') + ' value="' + E(t[k] || '') + '"' + (ph ? ' placeholder="' + E(ph) + '"' : '') + '></div>'; };
    var m = document.createElement('div'); m.id = 'tw-tr-m'; m.className = 'overlay on'; m.style.zIndex = 10060;
    m.innerHTML = '<div class="modal" style="max-width:760px;max-height:92vh;display:flex;flex-direction:column"><div class="modal-title">🚚 ' + (id ? 'Edit' : 'New') + ' transporter</div><div style="overflow:auto;flex:1;min-height:0">'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' + f('Transport company name *', 'name', 'e.g. SHREE GANESH ROADLINES') + f('GSTIN', 'gst') + f('Contact person', 'person') + f('Mobile', 'mobile') + f('E-mail', 'email') + f('City / area', 'city') + '</div>'
      + '<div class="fg" style="margin:10px 0 0"><label class="fl">Address</label><input class="fi" id="tw-tr-addri" value="' + E(t.addr || '') + '"></div>'
      + '<div class="fg" style="margin:10px 0 0"><label class="fl">Rates / terms (note)</label><input class="fi" id="tw-tr-ratesi" placeholder="e.g. Gandhidham → Navlakhi 20 T ₹ 9,000" value="' + E(t.rates || '') + '"></div>'
      + '<div class="tw-tr-sec">🚛 Vehicles <button class="btn btn-outline btn-sm" onclick="twTrAddRow(\'v\')">＋ vehicle</button></div><div id="tw-tr-v">' + rowsHtml('v', (t.vehicles || []).filter(Boolean)) + '</div>'
      + '<div class="tw-tr-sec">🧑‍✈️ Drivers <button class="btn btn-outline btn-sm" onclick="twTrAddRow(\'d\')">＋ driver</button></div><div id="tw-tr-d">' + rowsHtml('d', (t.drivers || []).filter(Boolean)) + '</div>'
      + '</div><div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-tr-m\').remove()">Cancel</button><button class="btn btn-primary" id="tw-tr-go">💾 Save</button></div></div>';
    document.body.appendChild(m);
    $i('tw-tr-go').onclick = function () {
      var g = function (k) { var e = $i('tw-tr-' + k + 'i'); return e ? e.value.trim() : ''; };
      var name = up(g('name')); if (!name) return uiAlert('Enter the transport company name.');
      var dupe = live(TP).filter(function (x) { return x.id !== t.id && up(x.name) === name; })[0]; if (dupe) return uiAlert(name + ' is already in the list — open it and edit instead.');
      var rec = t.id ? t : { id: U(), createdAt: new Date().toISOString(), by: (window.CU && CU.name) || '' };
      Object.assign(rec, { name: name, gst: g('gst').toUpperCase().replace(/\s+/g, ''), person: g('person'), mobile: g('mobile'), email: g('email'), city: g('city'), addr: g('addr'), rates: g('rates'), vehicles: readRows('v'), drivers: readRows('d'), updatedAt: Date.now() });
      if (!t.id) arr(TP).push(rec);
      save([TP], 'Transporter ' + (t.id ? 'updated' : 'added') + ': ' + name);
      m.remove(); toast('🚚 Saved', 'var(--ok)'); twRenderTransporters();
    };
  };
  window.twTrDel = function (id) {
    var t = live(TP).filter(function (x) { return x.id === id; })[0]; if (!t) return;
    var go = function () { try { recordToRecentDeletes(TP, t, t.name, 'Fleet / Global'); } catch (e) {} var i = DB[TP].indexOf(t); if (i >= 0) DB[TP].splice(i, 1); save([TP], 'Transporter deleted: ' + t.name + ' (kept in Recently deleted)'); twRenderTransporters(); };
    if (typeof uiConfirm === 'function') uiConfirm('Delete ' + t.name + '? It is kept in Recently deleted.', go); else if (confirm('Delete ' + t.name + '?')) go();
  };
  window.twOwnDrvEdit = function (id) {
    var d = id ? ownDrivers().filter(function (x) { return x.id === id; })[0] : null; d = d || {};
    var old = $i('tw-od-m'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-od-m'; m.className = 'overlay on'; m.style.zIndex = 10060;
    var f = function (lab, k, ty) { return '<div class="fg" style="margin:0"><label class="fl">' + lab + '</label><input class="fi" id="tw-od-' + k + '"' + (ty ? ' type="' + ty + '"' : '') + ' value="' + E(d[k] || '') + '"></div>'; };
    m.innerHTML = '<div class="modal" style="max-width:520px"><div class="modal-title">🧑‍✈️ ' + (id ? 'Edit' : 'New') + ' company driver</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' + f('Name *', 'name') + f('Mobile', 'mobile') + f('Licence no.', 'licence') + f('Licence valid till', 'licExp', 'date') + '</div>'
      + '<div class="fg" style="margin:10px 0 0"><label class="fl">Usual vehicle</label><select class="fi" id="tw-od-veh"><option value="">—</option>' + live('vehicles').map(function (v) { return '<option' + (up(v.regNo) === d.veh ? ' selected' : '') + '>' + E(up(v.regNo)) + '</option>'; }).join('') + '</select></div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-od-m\').remove()">Cancel</button><button class="btn btn-primary" id="tw-od-go">💾 Save</button></div></div>';
    document.body.appendChild(m);
    $i('tw-od-go').onclick = function () {
      var g = function (k) { return ($i('tw-od-' + k) || {}).value || ''; };
      var name = up(g('name')); if (!name) return uiAlert('Enter the driver name.');
      var rec = d.id ? d : { id: U() }; Object.assign(rec, { name: name, mobile: g('mobile').trim(), licence: up(g('licence')), licExp: g('licExp'), veh: g('veh'), updatedAt: Date.now() });
      if (!d.id) arr('ownDrivers').push(rec);
      if (rec.veh) live('vehicles').forEach(function (v) { if (up(v.regNo) === rec.veh) { v.driver = rec.name; if (rec.mobile) v.driverMob = rec.mobile; if (rec.licence) v.driverLic = rec.licence; } });
      save(['ownDrivers', 'vehicles'], 'Company driver ' + (d.id ? 'updated' : 'added') + ': ' + name);
      m.remove(); twRenderTransporters();
    };
  };
  window.twOwnDrvDel = function (id) { var d = ownDrivers().filter(function (x) { return x.id === id; })[0]; if (!d) return; try { recordToRecentDeletes('ownDrivers', d, d.name, 'Fleet / Global'); } catch (e) {} DB.ownDrivers.splice(DB.ownDrivers.indexOf(d), 1); save(['ownDrivers'], 'Company driver deleted: ' + d.name); twRenderTransporters(); };
  window.twTrExcel = function () {
    var rows = [['Owner', 'GSTIN', 'Contact', 'Mobile', 'Vehicle no.', 'Type', 'Capacity', 'Driver', 'Driver mobile', 'Licence', 'Licence valid till']];
    live(TP).forEach(function (t) { var vs = (t.vehicles || []).filter(Boolean), ds = (t.drivers || []).filter(Boolean), n = Math.max(vs.length, ds.length, 1); for (var i = 0; i < n; i++) { var v = vs[i] || {}, d = ds[i] || {}; rows.push([t.name, t.gst || '', t.person || '', t.mobile || '', v.no || '', v.type || '', v.cap || '', d.name || v.driver || '', d.mobile || '', d.licence || '', d.licExp || '']); } });
    live('vehicles').forEach(function (v) { var d = ownDrivers().filter(function (x) { return up(x.name) === up(v.driver); })[0] || {}; rows.push(['OUR COMPANY', '', '', '', up(v.regNo), v.type || '', '', v.driver || '', v.driverMob || d.mobile || '', d.licence || v.driverLic || '', d.licExp || '']); });
    ownDrivers().forEach(function (d) { if (!live('vehicles').some(function (v) { return up(v.driver) === d.name; })) rows.push(['OUR COMPANY', '', '', '', '', '', '', d.name, d.mobile || '', d.licence || '', d.licExp || '']); });
    try { if (typeof XLSX !== 'undefined') { var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Transporters'); XLSX.writeFile(wb, 'Transporters_' + td() + '.xlsx'); return; } } catch (e) {}
    var csv = rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'Transporters_' + td() + '.csv'; a.click();
  };

  /* licence alerts */
  if (typeof twAlertItems === 'function') {
    var oA = twAlertItems;
    twAlertItems = window.twAlertItems = function () {
      var l = oA.apply(this, arguments);
      try {
        var add = function (d, who) { var n = days(d.licExp); if (n == null || n > 30) return; var key = 'drvlic|' + up(d.name) + '|' + d.licExp; if (l.some(function (x) { return x.key === key; })) return; l.push({ key: key, kind: 'Vehicle', icon: '🧑‍✈️', what: 'Driving licence — ' + d.name + (d.licence ? ' (' + d.licence + ')' : '') + (n < 0 ? ' expired' : ' expires'), who: who, date: d.licExp, days: n, page: TP, sev: n < 0 ? 'overdue' : n <= 7 ? 'urgent' : 'soon', ack: typeof twAlAckOf === 'function' ? twAlAckOf(key) : null, open: "go('" + TP + "')" }); };
        ownDrivers().forEach(function (d) { add(d, 'Our driver'); });
        live(TP).forEach(function (t) { (t.drivers || []).filter(Boolean).forEach(function (d) { add(d, t.name); }); });
      } catch (e) { console.warn('driver alerts', e); }
      return l;
    };
  }

  /* ═════════════ 3 · challan: pick the vehicle and driver ═════════════ */
  function pickHtml() {
    var V = allVehicles(), own = V.filter(function (v) { return v.src === 'own'; }), tr = V.filter(function (v) { return v.src === 'tr'; });
    var g = {}; tr.forEach(function (v) { (g[v.tr] = g[v.tr] || []).push(v); });
    var opt = function (v) { return '<option value="' + E(v.key) + '">' + E(v.no) + (v.type ? ' · ' + E(v.type) : '') + (v.driver ? ' · ' + E(v.driver) : '') + '</option>'; };
    return '<div id="ch-pick" class="tw-ch-pick"><div class="fg" style="margin:0"><label class="fl">🚚 Pick vehicle</label><select class="fi" id="ch-pv"><option value="">— type below, or pick —</option>'
      + (own.length ? '<optgroup label="Our company vehicles">' + own.map(opt).join('') + '</optgroup>' : '')
      + Object.keys(g).sort().map(function (k) { return '<optgroup label="' + E(k) + '">' + g[k].map(opt).join('') + '</optgroup>'; }).join('')
      + '</select></div><div class="fg" style="margin:0"><label class="fl">🧑‍✈️ Pick driver</label><select class="fi" id="ch-pd"></select></div>'
      + '<div style="font-size:11px;color:var(--t3);align-self:end;padding-bottom:6px">Not in the list? <a href="#" onclick="event.preventDefault();go(\'' + TP + '\');var w=document.getElementById(\'tw-ch\');if(w)w.remove()">Add in Transporters</a></div></div>';
  }
  function fillDrivers(trId, pre) {
    var s = $i('ch-pd'); if (!s) return;
    var D = driversFor(trId);
    s.innerHTML = '<option value="">— pick —</option>' + D.map(function (d, i) { return '<option value="' + i + '"' + (pre && up(pre) === up(d.name) ? ' selected' : '') + '>' + E(d.name) + (d.mob ? ' · ' + E(d.mob) : '') + (d.tr && !trId ? ' · ' + E(d.tr) : d.own && !trId ? ' · ours' : '') + '</option>'; }).join('');
    s.__D = D;
  }
  function setV(id, v) { var e = $i(id); if (e && v != null) { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } }
  function hookChallan() {
    var veh = $i('ch-veh'); if (!veh || $i('ch-pick')) return;
    var row = veh.closest('.fg'); var grid = row && row.parentNode; if (!grid) return;
    var box = document.createElement('div'); box.innerHTML = pickHtml(); grid.parentNode.insertBefore(box.firstChild, grid);
    var cur = up(veh.value), V = allVehicles(), hit = V.filter(function (v) { return v.no === cur; })[0];
    if (hit) $i('ch-pv').value = hit.key;
    fillDrivers(hit ? (hit.src === 'own' ? 'own' : hit.trId) : '', ($i('ch-drv') || {}).value);
    $i('ch-pv').onchange = function () {
      var v = allVehicles().filter(function (x) { return x.key === this.value; }.bind(this))[0];
      window.__twChTr = v ? (v.src === 'own' ? '' : v.tr) : '';
      if (!v) { fillDrivers(''); return; }
      setV('ch-veh', v.no);
      fillDrivers(v.src === 'own' ? 'own' : v.trId, v.driver);
      if (v.driver) { var D = $i('ch-pd').__D || [], d = D.filter(function (x) { return up(x.name) === up(v.driver); })[0]; setV('ch-drv', v.driver); setV('ch-lic', (d && d.lic) || v.lic || ''); window.__twChMob = (d && d.mob) || v.mob || ''; }
    };
    $i('ch-pd').onchange = function () { var d = (this.__D || [])[+this.value]; if (!d || this.value === '') return; setV('ch-drv', d.name); setV('ch-lic', d.lic || ''); window.__twChMob = d.mob || ''; if (d.tr && !window.__twChTr) window.__twChTr = d.tr; };
  }
  setInterval(function () { if ($i('ch-veh') && !$i('ch-pick')) hookChallan(); if (!$i('tw-ch')) { window.__twChTr = ''; window.__twChMob = ''; } }, 600);
  /* the transporter and driver mobile are kept on the challan and printed next to the driver */
  if (typeof window.twChallanPrint === 'function') {
    var oP = window.twChallanPrint;
    window.twChallanPrint = function (ch) {
      try {
        if (ch && !ch.__trSet && (window.__twChTr || window.__twChMob) && (ch.mode || 'vehicle') === 'vehicle') { if (window.__twChTr) ch.transporter = window.__twChTr; if (window.__twChMob) ch.driverMob = window.__twChMob; ch.__trSet = 1; window.__twChTr = ''; window.__twChMob = ''; try { saveDB(); } catch (e) {} }
        if (ch && (ch.transporter || ch.driverMob)) { var c2 = Object.assign({}, ch); c2.driver = (ch.driver || '') + (ch.driverMob ? ' · ' + ch.driverMob : '') + (ch.transporter ? ' (' + ch.transporter + ')' : ''); return oP.call(this, c2); }
      } catch (e) { console.warn('challan transporter', e); }
      return oP.apply(this, arguments);
    };
  }

  /* ═════════════ 4 · suggestions in free-text boxes ═════════════ */
  var SUG = [
    [/vehicle\s*no|veh\.?\s*no|vehicle\s*number|truck\s*no|lorry\s*no/i, function () { return allVehicles().map(function (v) { return v.no; }); }],
    [/driver/i, function () { return driversFor('').map(function (d) { return d.name; }); }],
    [/transporter|transport\s*co/i, function () { return live(TP).map(function (t) { return t.name; }); }],
    [/vendor|supplier/i, function () { return live('vendors').concat(live('vendorDirectory')).map(function (v) { return v.name || v.company || v.vendor || ''; }); }]
  ];
  document.addEventListener('focusin', function (e) {
    var t = e.target; if (!t || t.tagName !== 'INPUT' || (t.type && !/^(text|search)$/i.test(t.type)) || t.getAttribute('list') || t.id === 'ch-dn') return;
    var lab = t.closest('.fg') && t.closest('.fg').querySelector('label'); var txt = (lab ? lab.textContent : '') + ' ' + (t.placeholder || '') + ' ' + (t.id || '');
    for (var i = 0; i < SUG.length; i++) {
      if (!SUG[i][0].test(txt)) continue;
      if (/name on the challan|company name|vessel/i.test(txt) && i !== 1) return;
      var vals = []; try { vals = SUG[i][1](); } catch (x) {}
      vals = vals.filter(Boolean).filter(function (v, j, a) { return a.indexOf(v) === j; }).slice(0, 300); if (!vals.length) return;
      var id = 'tw-sug-' + i, dl = $i(id); if (!dl) { dl = document.createElement('datalist'); dl.id = id; document.body.appendChild(dl); }
      dl.innerHTML = vals.map(function (v) { return '<option value="' + E(v) + '">'; }).join('');
      t.setAttribute('list', id); t.setAttribute('autocomplete', 'off');
      return;
    }
  }, true);

  var st = document.createElement('style');
  st.textContent = '.tw-tr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:12px}.tw-tr-card{background:var(--card,#fff);border:1px solid var(--b1,#eef0f3);border-radius:14px;padding:12px 14px;display:flex;flex-direction:column;gap:6px}'
    + '.tw-tr-s{font-size:12px;color:var(--t3)}.tw-tr-l{font-size:12.5px;display:flex;flex-wrap:wrap;gap:4px;align-items:center}.tw-tr-chip{background:#f1f5f9;border-radius:8px;padding:2px 7px;font-size:11.5px}.tw-tr-chip.bad{background:#fee2e2;color:#b91c1c}.tw-tr-chip.warn{background:#fef3c7;color:#92400e}'
    + '.tw-tr-row{font-size:13px;padding:5px 0;border-bottom:1px dashed var(--b1,#eef0f3)}.tw-tr-warn{background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:8px 12px;margin:0 0 10px;font-size:12.5px;color:#92400e}'
    + '.tw-tr-sec{font-weight:700;margin:14px 0 6px;display:flex;justify-content:space-between;align-items:center}.tw-tr-er{display:grid;grid-template-columns:1.2fr 1fr 1fr 1fr auto;gap:6px;margin-bottom:6px}'
    + '.tw-ch-pick{display:grid;grid-template-columns:1fr 1fr auto;gap:10px;margin:0 0 10px;padding:10px;border:1px dashed #93c5fd;border-radius:12px;background:#eff6ff}'
    + '@media(max-width:640px){.tw-tr-er{grid-template-columns:1fr 1fr}.tw-ch-pick{grid-template-columns:1fr}}';
  document.head.appendChild(st);
})();
