/* ═══════════════════════════════════════════════════════════════════════
   9.58 — Material Provided: one line per item
   • Add / Edit opens an item list: # · item · qty · unit · cost, in order
     (↑ ↓ to reorder), "＋ Add item", and "📋 Paste a list" that splits
     "OIL FILTER, HAND GLOVES, V BELT B-41" into separate lines.
   • ⭐ Remember for this vessel (on by default): items are kept in the
     vessel's own item list and suggested next time — for Material Provided
     and for Raise Request — with the last unit and quantity used.
   • One delivery = one card on the Provided tab with all its items; an old
     entry with everything in one line can be split from Edit.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function n(x) { var v = parseFloat(x); return isNaN(v) ? 0 : v; }
  function nf(x) { return (Math.round(n(x) * 100) / 100).toLocaleString('en-IN'); }
  function fd(d) { try { return d ? fmtDate(d) : '—'; } catch (e) { return d || '—'; } }
  function vn(id) { try { return vname(id); } catch (e) { return id || '—'; } }
  function todayS() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function boss() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin')); }
  function can(page, k) { if (boss()) return true; var r = typeof twAccRights === 'function' ? twAccRights(page) : null; return !!(r && r[k]); }
  function mats() { if (!Array.isArray(DB.materials)) DB.materials = (DB.materials && typeof DB.materials === 'object' ? Object.keys(DB.materials).map(function (q) { return DB.materials[q]; }).filter(Boolean) : []); return DB.materials; }
  var UNITS0 = ['Nos', 'Pcs', 'Ltrs', 'Kgs', 'Mtrs', 'Sets', 'Pairs', 'Boxes', 'Rolls', 'Drums', 'Cans', 'Packets', 'Bags', 'Bottles'];
  var CATS0 = ['Filters', 'Lube oil & grease', 'Engine spares', 'Deck stores', 'Cleaning', 'Safety', 'Electrical', 'Paint', 'Ropes & mooring', 'Ration / provisions', 'Stationery', 'Tools', 'Other'];
  function L() { var c = DB.matLists && typeof DB.matLists === 'object' ? DB.matLists : {}; return { units: (Array.isArray(c.units) && c.units.length ? c.units : UNITS0).filter(Boolean), cats: (Array.isArray(c.cats) && c.cats.length ? c.cats : CATS0).filter(Boolean) }; }
  window.twMatLists = L;
  /* guess a category from the item name */
  var GUESS = [[/filter|strainer|element/i, 'Filters'], [/oil|grease|lub|15w|coolant|hydraulic/i, 'Lube oil & grease'], [/belt|gasket|bearing|seal|impeller|injector|nozzle|piston|liner|valve|pump|o.?ring/i, 'Engine spares'],
    [/glove|helmet|jacket|boot|goggle|mask|extinguisher|flare|lifebuoy|first aid|harness/i, 'Safety'], [/waste|cotton|jaru|broom|mop|pochha|soap|detergent|phenyl|duster|bucket/i, 'Cleaning'], [/bulb|lamp|wire|cable|battery|fuse|switch|led|relay/i, 'Electrical'],
    [/paint|primer|thinner|brush|roller/i, 'Paint'], [/rope|mooring|shackle|hawser|fender/i, 'Ropes & mooring'], [/rice|atta|dal|oil tin|sugar|tea|milk|vegetable|ration|masala|water can/i, 'Ration / provisions'], [/pen|paper|file|register|stapler|ink/i, 'Stationery'], [/spanner|wrench|hammer|drill|screwdriver|plier|tool/i, 'Tools']];
  function guessCat(name) { for (var i = 0; i < GUESS.length; i++) if (GUESS[i][0].test(name)) return L().cats.indexOf(GUESS[i][1]) >= 0 ? GUESS[i][1] : ''; return ''; }
  function splitItems(s) { return String(s || '').split(/\s*(?:\n|;|,(?!\d))\s*/).map(function (x) { return x.trim(); }).filter(Boolean); }

  /* ───────────── each vessel's own item list ───────────── */
  function cat(vid) { DB.vesselItems = DB.vesselItems && typeof DB.vesselItems === 'object' ? DB.vesselItems : {}; if (!Array.isArray(DB.vesselItems[vid])) DB.vesselItems[vid] = []; return DB.vesselItems[vid]; }
  function remember(vid, it) {
    if (!vid || !it.item) return; var L = cat(vid), k = it.item.trim().toUpperCase();
    var e = L.filter(function (x) { return String(x.name).toUpperCase() === k; })[0];
    if (!e) { e = { name: it.item.trim(), uses: 0 }; L.push(e); }
    e.unit = it.unit || e.unit || ''; if (it.cat) e.cat = it.cat; if (it.qty) e.lastQty = it.qty; e.uses = (e.uses || 0) + 1; e.last = todayS();
  }
  function suggestions(vid) {
    var seen = {}, out = [];
    cat(vid).slice().sort(function (a, b) { return (b.uses || 0) - (a.uses || 0); }).forEach(function (x) { var k = String(x.name).toUpperCase(); if (!seen[k]) { seen[k] = 1; out.push({ name: x.name, unit: x.unit, cat: x.cat, qty: x.lastQty, mine: 1, uses: x.uses }); } });
    (DB.spares || []).forEach(function (s) { if (!s || !s.name) return; if (s.vessel && s.vessel !== vid && s.vessel !== 'general') return; var k = String(s.name).toUpperCase(); if (!seen[k]) { seen[k] = 1; out.push({ name: s.name + (s.partno ? ' (' + s.partno + ')' : ''), unit: s.unit, stock: s.qty }); } });
    Object.keys(DB.vesselItems || {}).forEach(function (v2) { if (v2 === vid) return; (DB.vesselItems[v2] || []).forEach(function (x) { var k = String(x.name).toUpperCase(); if (!seen[k]) { seen[k] = 1; out.push({ name: x.name, unit: x.unit, cat: x.cat, qty: x.lastQty, fleet: vn(v2) }); } }); });
    return out;
  }
  window.twVesselItemList = suggestions;
  function datalist(id, vid) { return '<datalist id="' + id + '">' + suggestions(vid).map(function (s) { return '<option value="' + E(s.name) + '">' + (s.mine ? '⭐ ' : '') + E(s.unit || '') + (s.qty ? ' · last ' + s.qty : '') + '</option>'; }).join('') + '</datalist>'; }

  /* ───────────── the form ───────────── */
  var F = null;
  function row(it, i) {
    var u = it.unit || '';
    return '<tr data-i="' + i + '" style="border-top:1px solid var(--b1)"><td style="padding:5px 4px;color:var(--t3);text-align:right;width:26px">' + (i + 1) + '.</td>'
      + '<td style="padding:5px 4px"><input class="fi twmf-item" autocomplete="off" value="' + E(it.item || '') + '" placeholder="Item name / part no." style="min-width:240px" onchange="twMF.pick(this)"></td>'
      + '<td style="padding:5px 4px"><input class="fi twmf-qty" type="number" min="0" step="any" value="' + (it.qty === '' || it.qty == null ? '' : it.qty) + '" placeholder="Qty" style="width:80px"></td>'
      + '<td style="padding:5px 4px"><select class="fi twmf-unit" style="width:100px">' + (u && L().units.indexOf(u) < 0 ? '<option selected>' + E(u) + '</option>' : '') + L().units.map(function (x) { return '<option' + (x === u ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></td>'
      + '<td style="padding:5px 4px"><select class="fi twmf-cat" style="width:140px"><option value="">—</option>' + (it.cat && L().cats.indexOf(it.cat) < 0 ? '<option selected>' + E(it.cat) + '</option>' : '') + L().cats.map(function (x) { return '<option' + (x === it.cat ? ' selected' : '') + '>' + E(x) + '</option>'; }).join('') + '</select></td>'
      + '<td style="padding:5px 4px"><input class="fi twmf-rate" type="number" min="0" step="any" value="' + (n(it.rate) || (n(it.cost) && n(it.qty) ? Math.round(n(it.cost) / n(it.qty) * 100) / 100 : '')) + '" placeholder="₹ / unit" style="width:90px" oninput="twMF.calc(this)"><div class="twmf-pm" style="font-size:10.5px;color:var(--t3);max-width:110px">' + E(it.pm || '') + '</div></td>'
      + '<td style="padding:5px 4px"><input class="fi twmf-cost" type="number" min="0" step="any" value="' + (n(it.cost) || '') + '" placeholder="₹" style="width:90px" oninput="this.dataset.mine=1"></td>'
      + '<td style="padding:5px 2px;white-space:nowrap"><button type="button" class="btn btn-ghost btn-sm" title="Move up" onclick="twMF.mv(' + i + ',-1)">↑</button><button type="button" class="btn btn-ghost btn-sm" title="Move down" onclick="twMF.mv(' + i + ',1)">↓</button><button type="button" class="btn btn-ghost btn-sm" title="Remove" style="color:var(--err)" onclick="twMF.del(' + i + ')">✕</button></td></tr>';
  }
  function read() {
    if (!$i('twmf')) return;
    F.items = [].map.call(document.querySelectorAll('#twmf-rows tr'), function (tr) { return { item: tr.querySelector('.twmf-item').value.trim(), qty: tr.querySelector('.twmf-qty').value, unit: tr.querySelector('.twmf-unit').value, cost: tr.querySelector('.twmf-cost').value, rate: tr.querySelector('.twmf-rate').value, pm: (tr.querySelector('.twmf-pm') || {}).textContent || '', cat: tr.querySelector('.twmf-cat').value }; });
    ['date', 'vessel', 'supplier', 'rcvby', 'rem', 'via', 'at', 'dn'].forEach(function (k) { var e = $i('twmf-' + k); if (e) F[k] = e.value.trim(); });
    var r = $i('twmf-remember'); if (r) F.remember = r.checked;
  }
  function draw() {
    var old = $i('twmf'); if (old) old.remove();
    var vs = (DB.vessels || []).filter(Boolean);
    var w = document.createElement('div'); w.id = 'twmf'; w.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:9500;padding:12px';
    var tot = F.items.reduce(function (s, x) { return s + n(x.cost); }, 0);
    w.innerHTML = '<div class="modal" style="max-width:860px;width:100%;max-height:94vh;overflow:auto;background:var(--s1,#fff);border-radius:16px;padding:20px">'
      + '<div style="display:flex;justify-content:space-between;align-items:center"><div style="font-size:19px;font-weight:800">📦 ' + (F.edit ? 'Edit material provided' : 'Material provided') + '</div><button class="btn btn-ghost btn-sm" onclick="twMF.close()">✕</button></div>'
      + (F.split ? '<div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;padding:8px 12px;font-size:12.5px;margin:8px 0">This entry had all items in one line — they are split below. Fill in the <b>quantity and unit for each</b> and save.</div>' : '')
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin:10px 0">'
      + '<div class="fg" style="margin:0"><label class="fl">Date *</label><input class="fi" type="date" id="twmf-date" value="' + E(F.date) + '"></div>'
      + '<div class="fg" style="margin:0"><label class="fl">Vessel *</label><select class="fi" id="twmf-vessel" onchange="twMF.vessel()"><option value="">— choose —</option>' + vs.map(function (v) { return '<option value="' + E(v.id) + '"' + (v.id === F.vessel ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select></div>'
      + '<div class="fg" style="margin:0"><label class="fl">How it reached the tug</label><select class="fi" id="twmf-via" onchange="twMF.via(this.value)">' + [['office', '🏢 From office / store'], ['direct', '🚚 Vendor delivered direct to the tug'], ['local', '🛒 Bought locally by the crew']].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === (F.via || 'office') ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>'
      + '<div class="fg" style="margin:0"><label class="fl">' + (F.via === 'direct' ? 'Vendor *' : F.via === 'local' ? 'Shop / bought from' : 'Supplier / from') + '</label><input class="fi" id="twmf-supplier" value="' + E(F.supplier) + '"></div>'
      + '<div class="fg" style="margin:0"><label class="fl">' + (F.via === 'office' || !F.via ? 'Received by' : 'Received on board by') + '</label><input class="fi" id="twmf-rcvby" value="' + E(F.rcvby) + '"></div>'
      + (F.via === 'direct' ? '<div class="fg" style="margin:0"><label class="fl">Delivered at</label><input class="fi" id="twmf-at" placeholder="berth / jetty / anchorage" value="' + E(F.at) + '"></div><div class="fg" style="margin:0"><label class="fl">Vendor challan / bill no.</label><input class="fi" id="twmf-dn" value="' + E(F.dn) + '"></div>' : '')
      + '</div>'
      + '<div style="display:flex;align-items:center;gap:8px;margin:6px 0"><div style="font-size:11px;font-weight:800;color:var(--accent);text-transform:uppercase;letter-spacing:.6px">Items (' + F.items.length + ')</div><span style="font-size:11.5px;color:var(--t3)">' + (F.vessel ? '⭐ = in ' + E(vn(F.vessel)) + '\'s item list' : 'choose the vessel to see its usual items') + '</span></div>'
      + '<div style="border:1px solid var(--b1);border-radius:10px;overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:13px"><tr style="color:var(--t3);font-size:10.5px;text-transform:uppercase;letter-spacing:.5px;background:var(--s2,#f8fafc)"><th></th><th style="text-align:left;padding:6px 4px">Item</th><th style="text-align:left;padding:6px 4px">Qty</th><th style="text-align:left;padding:6px 4px">Unit</th><th style="text-align:left;padding:6px 4px">Category</th><th style="text-align:left;padding:6px 4px">Rate ₹ *</th><th style="text-align:left;padding:6px 4px">Cost ₹</th><th></th></tr><tbody id="twmf-rows">' + F.items.map(row).join('') + '</tbody></table></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0"><button type="button" class="btn btn-outline btn-sm" onclick="twMF.add()">＋ Add item</button><button type="button" class="btn btn-ghost btn-sm" onclick="twMF.paste()">📋 Paste a list</button>'
      + (boss() ? '<button type="button" class="btn btn-ghost btn-sm" onclick="twMatListsEdit()">⚙️ Categories & units</button>' : '') + '<label style="margin-left:auto;font-size:12.5px;display:flex;gap:6px;align-items:center"><input type="checkbox" id="twmf-remember" ' + (F.remember !== false ? 'checked' : '') + '>⭐ Remember these items for this vessel</label></div>'
      + '<div class="fg" style="margin:0"><label class="fl">Remarks</label><input class="fi" id="twmf-rem" value="' + E(F.rem) + '"></div>'
      + '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:14px;flex-wrap:wrap"><div style="font-size:12.5px;color:var(--t3)">' + (tot && boss() ? 'Total cost ₹ ' + nf(tot) : '<span style="font-size:11.5px">💡 Rates you enter are remembered and filled in next time.</span>') + '</div><div style="display:flex;gap:8px">' + (F.edit && can('mat-provided', 'd') ? '<button class="btn btn-ghost" style="color:var(--err)" onclick="twMF.remove()">🗑 Delete</button>' : '') + '<button class="btn btn-ghost" onclick="twMF.close()">Cancel</button><button class="btn btn-primary" onclick="twMF.save()">💾 Save</button></div></div></div>';
    document.body.appendChild(w);
  }
  var api = window.twMF = {
    open: function (opts) {
      opts = opts || {};
      F = { date: opts.date || todayS(), vessel: opts.vessel || '', supplier: opts.supplier || '', rcvby: opts.rcvby || '', rem: opts.rem || '', via: opts.via || 'office', at: opts.at || '', dn: opts.dn || '', items: opts.items && opts.items.length ? opts.items : [{ item: '', qty: '', unit: 'Nos' }], edit: opts.edit || null, split: !!opts.split, remember: true };
      draw();
    },
    close: function () { var w = $i('twmf'); if (w) w.remove(); F = null; },
    vessel: function () { read(); draw(); },
    add: function () { read(); F.items.push({ item: '', qty: '', unit: 'Nos' }); draw(); var L = document.querySelectorAll('#twmf-rows .twmf-item'); if (L.length) L[L.length - 1].focus(); },
    del: function (i) { read(); F.items.splice(i, 1); if (!F.items.length) F.items.push({ item: '', qty: '', unit: 'Nos' }); draw(); },
    mv: function (i, d) { read(); var j = i + d; if (j < 0 || j >= F.items.length) return; var t = F.items[i]; F.items[i] = F.items[j]; F.items[j] = t; draw(); },
    paste: function () {
      var t = window.prompt('Paste or type the items — separated by commas or one per line.\nTip: "HAND GLOVES 10 PAIRS" keeps 10 as the quantity.'); if (!t) return;
      read(); F.items = F.items.filter(function (x) { return x.item; });
      splitItems(t).forEach(function (s) {
        var m = s.match(/^(.*?)[\s\-–x×:]+(\d+(?:\.\d+)?)\s*(nos|pcs|ltrs?|litres?|kgs?|mtrs?|sets?|pairs?|boxes|box|rolls?|drums?|cans?|packets?|bags?|bottles?)?$/i);
        if (m && m[1].length > 1) F.items.push({ item: m[1].trim(), qty: m[2], unit: unitOf(m[3]) || 'Nos', cat: guessCat(m[1]) }); else F.items.push({ item: s, qty: '', unit: 'Nos', cat: guessCat(s) });
      });
      draw();
    },
    pick: function (inp) {
      var tr = inp.closest('tr'), s = suggestions(F && $i('twmf-vessel') ? $i('twmf-vessel').value : '').filter(function (x) { return String(x.name).toUpperCase() === inp.value.trim().toUpperCase(); })[0]; if (!s) return;
      var u = tr.querySelector('.twmf-unit'); if (s.unit) { if (![].some.call(u.options, function (o) { return o.text === s.unit; })) u.insertAdjacentHTML('afterbegin', '<option>' + E(s.unit) + '</option>'); u.value = s.unit; }
      var q = tr.querySelector('.twmf-qty'); if (!q.value && s.qty) q.placeholder = 'last ' + s.qty;
    },
    via: function (v) { read(); F.via = v; draw(); },
    calc: function (el) {
      var tr = el.closest('tr'), r = n(tr.querySelector('.twmf-rate').value), q = n(tr.querySelector('.twmf-qty').value), c = tr.querySelector('.twmf-cost');
      if (r && q && !c.dataset.mine) c.value = Math.round(r * q * 100) / 100;
    },
    save: function () {
      read();
      if (!F.vessel) { uiAlert('Choose the vessel.'); return; }
      var items = F.items.filter(function (x) { return x.item; });
      if (!items.length) { uiAlert('Add at least one item.'); return; }
      if (F.via === 'direct' && !F.supplier) { uiAlert('Enter the vendor who delivered it to the tug.'); return; }
      var noQ = items.filter(function (x) { return !(n(x.qty) > 0); });
      if (noQ.length) { uiAlert('Enter the quantity for:\n• ' + noQ.map(function (x) { return x.item; }).join('\n• ')); return; }
      items.forEach(function (x) { if (!(n(x.rate) > 0) && n(x.cost) > 0 && n(x.qty) > 0) x.rate = Math.round(n(x.cost) / n(x.qty) * 100) / 100; if (!(n(x.cost) > 0) && n(x.rate) > 0) x.cost = Math.round(n(x.rate) * n(x.qty) * 100) / 100; });
      var noP = items.filter(function (x) { return !(n(x.rate) > 0); });
      if (noP.length && !(window.DB && DB.masterConfig && DB.masterConfig.priceRequired === false)) { uiAlert('Enter the rate (price per unit) for:\n• ' + noP.map(function (x) { return x.item; }).join('\n• ') + '\n\nIt will be remembered and filled in next time.'); return; }
      var batch = (F.edit && F.edit.batch) || ('MPB' + Date.now().toString(36)), base = F.edit && F.edit.recs && F.edit.recs[0];
      if (F.edit) { var ids = F.edit.recs.map(function (r) { return r.id; }); for (var z = mats().length - 1; z >= 0; z--) { var mm = mats()[z]; if (mm && ((mm.id && ids.indexOf(mm.id) >= 0) || F.edit.recs.indexOf(mm) >= 0)) mats().splice(z, 1); } }
      items.forEach(function (x, k) {
        var keep = F.edit && F.edit.recs[k];
        mats().push(meta({ id: keep && keep.id && F.edit.recs.length === items.length ? keep.id : uid(), batch: batch, line: k + 1, date: F.date, vessel: F.vessel, item: x.item, qty: n(x.qty), unit: x.unit, cat: x.cat || guessCat(x.item), cost: n(x.cost), rate: n(x.rate), supplier: F.supplier, rcvby: F.rcvby, rem: F.rem, via: F.via || 'office', at: F.via === 'direct' ? F.at : '', dn: F.via === 'direct' ? F.dn : '',
          photos: (base && base.photos) || [], po: (base && base.po) || null, reqId: keep ? keep.reqId || '' : '', reqRef: keep ? keep.reqRef || '' : '' }));
        if (F.remember) remember(F.vessel, { item: x.item, qty: x.qty, unit: x.unit, cat: x.cat || guessCat(x.item) });
      });
      if (F.supplier && typeof findOrCreateVendor === 'function') try { findOrCreateVendor(F.supplier, { cat: 'Stores', source: 'material provided' }); } catch (e) {}
      saveDB();
      try { audit((F.edit ? 'Edited' : 'Recorded') + ' material provided to ' + vn(F.vessel) + ': ' + items.length + ' item(s)', 'var(--ok)'); } catch (e) {}
      api.close(); try { window.twMP && twMP('done'); } catch (e) {} try { updateBadges(); } catch (e) {}
      toast('✅ Saved — ' + items.length + ' item(s)', 'var(--ok)');
    },
    remove: function () {
      if (!F || !F.edit) return; var recs = F.edit.recs;
      var go = function () { var ids = recs.map(function (r) { return r.id; }); for (var z = mats().length - 1; z >= 0; z--) { var mm = mats()[z]; if (mm && ((mm.id && ids.indexOf(mm.id) >= 0) || recs.indexOf(mm) >= 0)) mats().splice(z, 1); } saveDB(); try { audit('Deleted material provided (' + recs.length + ' item(s)) for ' + vn(recs[0].vessel), 'var(--warn)'); } catch (e) {} api.close(); renderMatProvided(); };
      if (typeof uiConfirm === 'function') uiConfirm('Delete this delivery (' + recs.length + ' item(s))?', go); else if (confirm('Delete?')) go();
    }
  };
  function unitOf(u) { if (!u) return ''; u = u.toLowerCase(); var m = { nos: 'Nos', pc: 'Pcs', pcs: 'Pcs', ltr: 'Ltrs', ltrs: 'Ltrs', litre: 'Ltrs', litres: 'Ltrs', kg: 'Kgs', kgs: 'Kgs', mtr: 'Mtrs', mtrs: 'Mtrs', set: 'Sets', sets: 'Sets', pair: 'Pairs', pairs: 'Pairs', box: 'Boxes', boxes: 'Boxes', roll: 'Rolls', rolls: 'Rolls', drum: 'Drums', drums: 'Drums', can: 'Cans', cans: 'Cans', packet: 'Packets', packets: 'Packets', bag: 'Bags', bags: 'Bags', bottle: 'Bottles', bottles: 'Bottles' }; return m[u] || ''; }

  /* open for a delivery (all its lines) */
  function groupOf(m) { if (!m) return []; if (m.batch) return mats().filter(function (x) { return x && x.batch === m.batch; }).sort(function (a, b) { return (a.line || 0) - (b.line || 0); }); return [m]; }
  window.twMatEdit = function (id) {
    var m = mats().filter(function (x) { return x && (x.id === id || String(mats().indexOf(x)) === String(id)); })[0]; if (!m) return;
    var recs = groupOf(m), split = recs.length === 1 && splitItems(m.item).length > 1 && !m.reqId;
    var items = split ? splitItems(m.item).map(function (s) { return { item: s, qty: '', unit: m.unit || 'Nos', cat: guessCat(s) }; }) : recs.map(function (r) { return { item: r.item, qty: r.qty, unit: r.unit, cost: r.cost, cat: r.cat || '' }; });
    api.open({ date: m.date, vessel: m.vessel, supplier: m.supplier, rcvby: m.rcvby, rem: m.rem, via: m.via || '', at: m.at || '', dn: m.dn || '', items: items, edit: { recs: recs, batch: m.batch }, split: split });
  };
  /* take over Add Material and Edit */
  if (typeof openModal === 'function') {
    var oM = openModal;
    openModal = window.openModal = function (id) { if (id === 'm-mat-add') { api.open(); return false; } return oM.apply(this, arguments); };
  }
  if (typeof openEdit === 'function') {
    var oE = openEdit;
    openEdit = window.openEdit = function (kind, idx) { if (kind === 'mat') { var m = mats()[idx]; if (m) { twMatEdit(m.id || String(idx)); return; } } return oE.apply(this, arguments); };
  }

  /* Provided tab: one row per delivery, items with qty */
  if (typeof renderMatProvided === 'function') {
    var oR = renderMatProvided;
    window.renderMatProvided = renderMatProvided = function () {
      var r = oR.apply(this, arguments);
      try { var dl = {}; mats().forEach(function (x) { if (x) dl[x.batch || x.id] = 1; }); var tb = [].filter.call(document.querySelectorAll('#tw-mp > div:first-child button'), function (x) { return /Provided/.test(x.textContent); })[0]; if (tb) tb.querySelector('b').textContent = Object.keys(dl).length; } catch (e) {}
      var t = document.querySelector('#tw-mp table'); if (!t) return r;
      var seen = {};
      [].slice.call(t.rows).slice(1).forEach(function (tr) {
        var cb = tr.querySelector('.tw-chk-row'), id = cb && cb.getAttribute('data-id'), m = mats().filter(function (x) { return x && (x.id === id); })[0]; if (!m || !m.batch) return;
        if (seen[m.batch]) { tr.remove(); return; } seen[m.batch] = 1;
        var g = groupOf(m); if (g.length < 2) return;
        var c = tr.cells;
        c[3].innerHTML = '<div style="display:grid;grid-template-columns:auto 1fr auto;gap:2px 8px;font-size:12.5px">' + g.slice(0, 4).map(function (x, i) { return '<span style="color:var(--t3)">' + (i + 1) + '.</span><b>' + E(x.item) + '</b><span style="white-space:nowrap">' + nf(x.qty) + ' ' + E(x.unit || '') + '</span>'; }).join('') + '</div>' + (g.length > 4 ? '<span class="chip chip-accent" style="font-size:10px">+' + (g.length - 4) + ' more</span>' : '');
        c[4].innerHTML = '<span style="font-size:12px">' + g.length + ' items</span>';
        var cost = g.reduce(function (s, x) { return s + n(x.cost); }, 0); c[6].innerHTML = cost ? '₹' + nf(cost) : '—';
      });
      return r;
    };
  }
  /* View: whole delivery */
  if (typeof window.twMatView === 'function') {
    var oV = window.twMatView;
    window.twMatView = function (id) {
      var m = mats().filter(function (x) { return x && (x.id === id || String(mats().indexOf(x)) === String(id)); })[0]; if (!m) return;
      var g = groupOf(m); if (g.length < 2) return oV.apply(this, arguments);
      var w = document.createElement('div'); w.id = 'tw-matv'; var o = $i('tw-matv'); if (o) o.remove();
      w.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:9500;padding:12px';
      var cost = g.reduce(function (s, x) { return s + n(x.cost); }, 0);
      w.innerHTML = '<div class="modal" style="max-width:760px;width:100%;max-height:92vh;overflow:auto;background:var(--s1,#fff);border-radius:16px;padding:20px"><div style="display:flex;justify-content:space-between;align-items:center"><div style="font-size:18px;font-weight:800">📦 Material provided — ' + E(vn(m.vessel)) + '</div><button class="btn btn-ghost btn-sm" onclick="document.getElementById(\'tw-matv\').remove()">✕</button></div>'
        + '<div style="font-size:12.5px;color:var(--t3);margin:4px 0 10px">' + fd(m.date) + (m.via === 'direct' ? ' · 🚚 <b>' + E(m.supplier || 'vendor') + '</b> delivered direct to the tug' + (m.at ? ' at ' + E(m.at) : '') + (m.dn ? ' · challan ' + E(m.dn) : '') : m.via === 'local' ? ' · 🛒 bought locally' + (m.supplier ? ' from <b>' + E(m.supplier) + '</b>' : '') : (m.supplier ? ' · from <b>' + E(m.supplier) + '</b>' : '')) + (m.rcvby ? ' · received by <b>' + E(m.rcvby) + '</b>' : '') + ' · added by ' + E(m._by || '—') + '</div>'
        + '<table style="width:100%;border-collapse:collapse;font-size:13px"><tr style="background:var(--s2,#f8fafc);color:var(--t3);font-size:11px"><th style="padding:6px;text-align:right">#</th><th style="padding:6px;text-align:left">Item</th><th style="padding:6px;text-align:left">Category</th><th style="padding:6px;text-align:right">Qty</th><th style="padding:6px;text-align:left">Unit</th><th style="padding:6px;text-align:right">Cost</th><th style="padding:6px;text-align:left">Request</th></tr>'
        + g.map(function (x, i) { return '<tr style="border-top:1px solid var(--b1)"><td style="padding:6px;text-align:right;color:var(--t3)">' + (i + 1) + '</td><td style="padding:6px"><b>' + E(x.item) + '</b></td><td style="padding:6px;font-size:12px;color:var(--t3)">' + E(x.cat || '—') + '</td><td style="padding:6px;text-align:right">' + nf(x.qty) + '</td><td style="padding:6px">' + E(x.unit || '') + '</td><td style="padding:6px;text-align:right">' + (n(x.cost) ? '₹' + nf(x.cost) : '—') + '</td><td style="padding:6px">' + E(x.reqRef || '—') + '</td></tr>'; }).join('')
        + (cost ? '<tr style="border-top:2px solid var(--b1)"><td></td><td style="padding:6px"><b>Total</b></td><td></td><td></td><td></td><td style="padding:6px;text-align:right"><b>₹' + nf(cost) + '</b></td><td></td></tr>' : '') + '</table>'
        + (m.rem ? '<div style="margin-top:8px;font-size:12.5px">Remarks: ' + E(m.rem) + '</div>' : '')
        + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px"><button class="btn btn-outline btn-sm" id="twmv-dn">🖨 Delivery note</button>' + (can('mat-provided', 'e') ? '<button class="btn btn-primary btn-sm" onclick="document.getElementById(\'tw-matv\').remove();twMatEdit(\'' + E(m.id) + '\')">✏️ Edit</button>' : '') + '</div></div>';
      w.onclick = function (e) { if (e.target === w) w.remove(); };
      document.body.appendChild(w);
      $i('twmv-dn').onclick = function () { twDeliveryNote(m.vessel, m.date, m.supplier, m.rcvby, g.map(function (x) { return { item: x.item, qty: x.qty, unit: x.unit, ref: x.reqRef || '' }; })); };
    };
  }
  /* deleting a row deletes the whole delivery */
  if (typeof window.twMatDel === 'function') {
    var oD = window.twMatDel;
    window.twMatDel = function (id) { var m = mats().filter(function (x) { return x && x.id === id; })[0]; if (m && groupOf(m).length > 1) { twMatEdit(id); setTimeout(function () { api.remove(); }, 50); return; } return oD.apply(this, arguments); };
  }
  /* pending save: the items of one request become one delivery */
  if (typeof window.twMPSave === 'function') {
    var oS = window.twMPSave;
    window.twMPSave = function (btn) {
      var before = mats().length, r = oS.apply(this, arguments), b = 'MPB' + Date.now().toString(36), k = 0;
      mats().slice(before).forEach(function (m) { if (m) { m.batch = b; m.line = ++k; remember(m.vessel, m); } });
      if (mats().length > before) { saveDB(); try { renderMatProvided(); } catch (e) {} }
      return r;
    };
  }
  /* ───────────── autofill: suggestions while typing an item ───────────── */
  var AF = null;
  function afClose() { var b = $i('tw-af'); if (b) b.remove(); AF = null; }
  function rowOf(inp) { var p = inp.parentNode; while (p && p !== document.body && !p.querySelector('.twmf-unit, .mmr-unit')) p = p.parentNode; return p && p !== document.body ? p : null; }
  function vesselFor(inp) { if (inp.classList.contains('twmf-item')) return ($i('twmf-vessel') || {}).value || ''; return ($i('mmr-vessel') || {}).value || ''; }
  function afShow(inp) {
    var q = inp.value.trim().toUpperCase(), vid = vesselFor(inp), all = suggestions(vid);
    var hit = all.filter(function (x) { var N = String(x.name).toUpperCase(); return !q || N.indexOf(q) >= 0 || q.split(/\s+/).every(function (w) { return N.indexOf(w) >= 0; }); })
      .sort(function (a, b) { var A = String(a.name).toUpperCase(), B = String(b.name).toUpperCase(); var sa = (A.indexOf(q) === 0 ? 4 : 0) + (a.mine ? 3 : 0) + (a.stock != null ? 1 : 0), sb = (B.indexOf(q) === 0 ? 4 : 0) + (b.mine ? 3 : 0) + (b.stock != null ? 1 : 0); return sb - sa || (b.uses || 0) - (a.uses || 0); })
      .slice(0, 8);
    if (!hit.length || (hit.length === 1 && String(hit[0].name).toUpperCase() === q)) { afClose(); return; }
    AF = { inp: inp, list: hit, sel: AF && AF.inp === inp && AF.sel < hit.length ? AF.sel : 0 };
    var b = $i('tw-af'); if (!b) { b = document.createElement('div'); b.id = 'tw-af'; document.body.appendChild(b); }
    var r = inp.getBoundingClientRect(); b.style.left = r.left + 'px'; b.style.top = (r.bottom + 2) + 'px'; b.style.minWidth = Math.max(280, r.width) + 'px';
    var hl = function (t) { if (!q) return E(t); var i = String(t).toUpperCase().indexOf(q); return i < 0 ? E(t) : E(t.slice(0, i)) + '<u>' + E(t.slice(i, i + q.length)) + '</u>' + E(t.slice(i + q.length)); };
    b.innerHTML = hit.map(function (x, i) {
      var tag = x.mine ? '<span style="color:#b45309">⭐ ' + E(vn(vid)) + (x.uses ? ' · ' + x.uses + '×' : '') + '</span>' : x.stock != null ? '<span style="color:#15803d">📦 in stock ' + E(x.stock) + '</span>' : x.fleet ? '<span>🚢 ' + E(x.fleet) + '</span>' : '';
      return '<div class="' + (i === AF.sel ? 'on' : '') + '" data-i="' + i + '"><b>' + hl(x.name) + '</b><small>' + [x.cat, x.unit, x.qty ? 'last ' + x.qty : ''].filter(Boolean).map(E).join(' · ') + (tag ? ' · ' + tag : '') + '</small></div>';
    }).join('') + '<p>↑ ↓ choose · Enter fill · Esc close</p>';
    [].forEach.call(b.querySelectorAll('div'), function (d) { d.onmousedown = function (e) { e.preventDefault(); AF.sel = +d.getAttribute('data-i'); afPick(); }; });
  }
  function afPick() {
    if (!AF) return; var x = AF.list[AF.sel], inp = AF.inp, row = rowOf(inp); afClose(); if (!x) return;
    inp.value = x.name;
    if (row) {
      var u = row.querySelector('.twmf-unit, .mmr-unit');
      if (u && x.unit) { var has = [].filter.call(u.options, function (o) { return o.text.toLowerCase() === String(x.unit).toLowerCase() || o.text.toLowerCase().replace(/s$/, '') === String(x.unit).toLowerCase().replace(/s$/, ''); })[0]; if (!has) { u.insertAdjacentHTML('afterbegin', '<option>' + E(x.unit) + '</option>'); u.selectedIndex = 0; } else u.value = has.value || has.text; }
      var c = row.querySelector('.twmf-cat'); if (c) { var cv = x.cat || guessCat(x.name); if (cv) { if (![].some.call(c.options, function (o) { return o.text === cv; })) c.insertAdjacentHTML('beforeend', '<option>' + E(cv) + '</option>'); c.value = cv; } }
      var q = row.querySelector('.twmf-qty, .mmr-qty'); if (q && !q.value && x.qty) { q.value = x.qty; q.focus(); q.select(); return; }
      if (q) { q.focus(); return; }
    }
    inp.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function isItem(t) { return t && t.classList && (t.classList.contains('twmf-item') || t.classList.contains('mmr-item')); }
  document.addEventListener('input', function (e) { if (isItem(e.target)) afShow(e.target); }, true);
  document.addEventListener('focusin', function (e) { if (isItem(e.target)) { e.target.setAttribute('autocomplete', 'off'); e.target.removeAttribute('list'); afShow(e.target); } }, true);
  document.addEventListener('focusout', function (e) { if (isItem(e.target)) setTimeout(function () { if (AF && AF.inp === e.target && document.activeElement !== e.target) afClose(); }, 150); }, true);
  document.addEventListener('keydown', function (e) {
    if (!AF || e.target !== AF.inp) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); AF.sel = (AF.sel + (e.key === 'ArrowDown' ? 1 : -1) + AF.list.length) % AF.list.length; afShow(AF.inp); }
    else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); afPick(); }
    else if (e.key === 'Escape') { e.stopPropagation(); afClose(); }
  }, true);
  window.addEventListener('scroll', function () { if (AF) afShow(AF.inp); }, true);
  /* also fill the category when an item is typed without picking */
  document.addEventListener('change', function (e) { if (e.target && e.target.classList && e.target.classList.contains('twmf-item')) { var row = rowOf(e.target), c = row && row.querySelector('.twmf-cat'); if (c && !c.value) { var g = guessCat(e.target.value); if (g) c.value = g; } } }, true);
  var afst = document.createElement('style');
  afst.textContent = '#tw-af{position:fixed;z-index:10200;background:var(--s1,#fff);border:1px solid var(--b1,#e5e7eb);border-radius:10px;box-shadow:0 12px 30px rgba(0,0,0,.18);max-height:320px;overflow:auto;font-size:13px}'
    + '#tw-af div{padding:7px 11px;cursor:pointer;display:flex;flex-direction:column;gap:1px}#tw-af div.on,#tw-af div:hover{background:rgba(24,119,242,.1)}#tw-af small{color:var(--t3);font-size:11px}#tw-af u{text-decoration:none;background:#fde68a}#tw-af p{margin:0;padding:5px 11px;font-size:10.5px;color:var(--t3);border-top:1px solid var(--b1)}';
  document.head.appendChild(afst);

  /* ───────────── ⚙️ categories & units (Master / Admin) ───────────── */
  window.twMatListsEdit = function () {
    if (!boss()) { uiAlert('Only Master / Admin can change the lists.'); return; }
    if (F) read();
    var l = L(), o = $i('tw-matl'); if (o) o.remove();
    var w = document.createElement('div'); w.id = 'tw-matl'; w.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:9700;padding:12px';
    var vis = Object.keys(DB.vesselItems || {}).filter(function (v) { return (DB.vesselItems[v] || []).length; });
    w.innerHTML = '<div class="modal" style="max-width:640px;width:100%;max-height:92vh;overflow:auto;background:var(--s1,#fff);border-radius:16px;padding:20px"><div style="font-size:18px;font-weight:800;margin-bottom:6px">⚙️ Material categories & units</div>'
      + '<div style="font-size:12px;color:var(--t3);margin-bottom:10px">One per line, in the order they should appear. Renaming a line does not change items already saved.</div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><label class="fl">Categories</label><textarea class="fi" id="tw-matl-c" rows="12">' + E(l.cats.join('\n')) + '</textarea></div><div><label class="fl">Units</label><textarea class="fi" id="tw-matl-u" rows="12">' + E(l.units.join('\n')) + '</textarea></div></div>'
      + (vis.length ? '<div style="margin-top:12px"><label class="fl">Remembered items per vessel</label><div style="display:flex;gap:6px;flex-wrap:wrap">' + vis.map(function (v) { return '<button type="button" class="btn btn-outline btn-sm" onclick="twMatItemsOf(\'' + E(v) + '\')">🚢 ' + E(vn(v)) + ' <b>' + DB.vesselItems[v].length + '</b></button>'; }).join('') + '</div></div>' : '')
      + '<div style="display:flex;justify-content:space-between;gap:8px;margin-top:14px"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-matl-c\').value=' + E(JSON.stringify(CATS0.join('\n'))) + ';document.getElementById(\'tw-matl-u\').value=' + E(JSON.stringify(UNITS0.join('\n'))) + '">↺ Standard lists</button><div style="display:flex;gap:8px"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-matl\').remove()">Cancel</button><button class="btn btn-primary" id="tw-matl-s">Save</button></div></div></div>';
    document.body.appendChild(w);
    $i('tw-matl-s').onclick = function () {
      var sp = function (id) { var seen = {}; return $i(id).value.split('\n').map(function (x) { return x.trim(); }).filter(function (x) { if (!x || seen[x.toUpperCase()]) return false; seen[x.toUpperCase()] = 1; return true; }); };
      var c = sp('tw-matl-c'), u = sp('tw-matl-u'); if (!c.length || !u.length) { uiAlert('Keep at least one category and one unit.'); return; }
      DB.matLists = { cats: c, units: u, at: new Date().toISOString(), by: (window.CU && CU.name) || '' }; saveDB();
      try { audit('Material categories / units updated', 'var(--accent)'); } catch (e) {}
      w.remove(); toast('Saved', 'var(--ok)'); if (F && $i('twmf')) draw();
    };
  };
  window.twMatItemsOf = function (vid) {
    var Lx = (DB.vesselItems || {})[vid] || [], o = $i('tw-mati'); if (o) o.remove();
    var w = document.createElement('div'); w.id = 'tw-mati'; w.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:9800;padding:12px';
    var cats = L().cats;
    w.innerHTML = '<div class="modal" style="max-width:720px;width:100%;max-height:92vh;overflow:auto;background:var(--s1,#fff);border-radius:16px;padding:20px"><div style="font-size:18px;font-weight:800;margin-bottom:8px">⭐ ' + E(vn(vid)) + ' — remembered items</div>'
      + '<table style="width:100%;border-collapse:collapse;font-size:13px"><tr style="color:var(--t3);font-size:11px"><th style="text-align:left;padding:5px">Item</th><th style="text-align:left;padding:5px">Category</th><th style="text-align:left;padding:5px">Unit</th><th style="padding:5px">Used</th><th></th></tr>'
      + Lx.map(function (x, i) { return '<tr data-i="' + i + '" style="border-top:1px solid var(--b1)"><td style="padding:5px"><input class="fi tw-mi-n" value="' + E(x.name) + '"></td><td style="padding:5px"><select class="fi tw-mi-c"><option value="">—</option>' + cats.map(function (c) { return '<option' + (c === x.cat ? ' selected' : '') + '>' + E(c) + '</option>'; }).join('') + '</select></td><td style="padding:5px"><input class="fi tw-mi-u" value="' + E(x.unit || '') + '" style="width:90px"></td><td style="padding:5px;text-align:center">' + (x.uses || 0) + '×</td><td><button class="btn btn-ghost btn-sm" style="color:var(--err)" onclick="this.closest(\'tr\').remove()">✕</button></td></tr>'; }).join('') + '</table>'
      + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-mati\').remove()">Cancel</button><button class="btn btn-primary" id="tw-mi-s">Save</button></div></div>';
    document.body.appendChild(w);
    $i('tw-mi-s').onclick = function () {
      DB.vesselItems[vid] = [].map.call(w.querySelectorAll('tr[data-i]'), function (tr) { var x = Lx[+tr.getAttribute('data-i')] || {}; return Object.assign({}, x, { name: tr.querySelector('.tw-mi-n').value.trim(), cat: tr.querySelector('.tw-mi-c').value, unit: tr.querySelector('.tw-mi-u').value.trim() }); }).filter(function (x) { return x.name; });
      saveDB(); w.remove(); toast('Saved', 'var(--ok)'); var m = $i('tw-matl'); if (m) { m.remove(); twMatListsEdit(); }
    };
  };
  /* Raise Request uses the same units */
  setInterval(function () {
    document.querySelectorAll('.mmr-unit:not([data-twu])').forEach(function (u) { var cur = u.value, us = L().units; u.innerHTML = us.map(function (x) { return '<option' + (x.toLowerCase() === String(cur).toLowerCase() ? ' selected' : '') + '>' + E(x) + '</option>'; }).join(''); if (!u.value) u.value = us.indexOf('Nos') >= 0 ? 'Nos' : us[0]; u.setAttribute('data-twu', '1'); });
  }, 700);
})();
