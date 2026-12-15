/* ═══════════════════════════════════════════════════════════════════════
   9.64 — Transfer fuel / material to something that is not our vessel
   • "To" in Transfer Fuel / Material now also lists other receivers:
     Crane, Barge (other party), Outside vessel, Shore tank / jetty,
     Vehicle / truck, Generator … (Master / Admin can change the list),
     with the name of the crane / party.
   • The fuel leaves our vessel's stock as usual; nothing is added to any
     of our vessels. The transfer log shows e.g. "BURAQ 12 → 🏗 Crane: KPT-7".
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function boss() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin')); }
  var DEF = ['🏗 Crane', '⛴ Barge (other party)', '🚢 Outside vessel', '🛢 Shore tank / jetty', '🚚 Vehicle / truck', '⚡ Generator', '📦 Other'];
  function cats() { var c = DB.transferTargets && Array.isArray(DB.transferTargets.cats) && DB.transferTargets.cats.length ? DB.transferTargets.cats : DEF; return c.filter(Boolean); }

  /* "EXT:…" receivers show their own name everywhere a vessel name is shown */
  if (typeof vname === 'function') {
    var oV = vname;
    vname = window.vname = function (id) { if (typeof id === 'string' && id.indexOf('EXT:') === 0) return id.slice(4); return oV.apply(this, arguments); };
  }

  if (typeof openFuelTransfer === 'function') {
    var oO = openFuelTransfer;
    openFuelTransfer = window.openFuelTransfer = function () {
      var r = oO.apply(this, arguments);
      var to = $i('ft-to'); if (!to) return r;
      var t = document.querySelector('.overlay.on .modal-title'); if (t && /Between Vessels/.test(t.textContent)) t.textContent = '⇄ Transfer Fuel / Material';
      var lab = to.closest('.fg') && to.closest('.fg').querySelector('.fl'); if (lab) lab.innerHTML = 'To <span class="req">*</span>';
      to.querySelector('option').textContent = '— Select —';
      var g1 = document.createElement('optgroup'); g1.label = 'Our vessels'; [].slice.call(to.options).slice(1).forEach(function (o) { g1.appendChild(o); }); to.appendChild(g1);
      var g2 = document.createElement('optgroup'); g2.label = 'Not our vessel'; cats().forEach(function (c) { var o = document.createElement('option'); o.value = '__other:' + c; o.textContent = c; g2.appendChild(o); }); to.appendChild(g2);
      var fg = to.closest('.fg');
      fg.insertAdjacentHTML('beforeend', '<input class="fi" id="ft-to-name" placeholder="Name — e.g. crane no. / party / vessel" style="display:none;margin-top:6px">' + (boss() ? '<a href="#" id="ft-to-edit" style="display:none;font-size:11px;margin-top:4px" onclick="event.preventDefault();twXferCats()">⚙️ change this list</a>' : ''));
      to.addEventListener('change', function () { var o = /^__other:/.test(to.value); $i('ft-to-name').style.display = o ? '' : 'none'; var ed = $i('ft-to-edit'); if (ed) ed.style.display = o ? 'inline-block' : 'none'; if (o) $i('ft-to-name').focus(); });
      return r;
    };
  }
  if (typeof submitFuelTransfer === 'function') {
    var oS = submitFuelTransfer;
    submitFuelTransfer = window.submitFuelTransfer = function () {
      var to = $i('ft-to'); if (!to || !/^__other:/.test(to.value)) return oS.apply(this, arguments);
      var cat = to.value.slice(8), nm = ($i('ft-to-name').value || '').trim();
      if (!nm && !/other/i.test(cat)) { uiAlert('Write the name of the ' + cat.replace(/^\S+\s/, '').toLowerCase() + ' (e.g. crane number / party).'); $i('ft-to-name').focus(); return; }
      var label = 'EXT:' + cat + (nm ? ': ' + nm.toUpperCase() : '');
      var from = val('ft-from'), qty = Number(val('ft-qty')) || 0, date = val('ft-date') || today(), mat = val('ft-material') || 'Diesel (HSD)';
      if (!from) { uiAlert('Select the vessel the fuel / material comes from.'); return; }
      if (qty <= 0) { uiAlert('Enter a quantity greater than 0'); return; }
      var isDiesel = /diesel|hsd/i.test(mat);
      if (isDiesel) {
        var rob = typeof getVesselFuelROB === 'function' ? getVesselFuelROB(from) : null;
        if (rob != null && qty > rob && !confirm(vname(from) + ' shows ROB ' + rob + ' L but transferring ' + qty + ' L. Continue?')) return;
        if (typeof applyFuelROBChange === 'function') applyFuelROBChange(from, date, -qty, 'Transfer to ' + label.slice(4));
      } else {
        var sp = (DB.spares || []).find(function (s) { return s.vessel === from && typeof vendorKey === 'function' && vendorKey(s.name) === vendorKey(mat); });
        if (sp && typeof recordStockMove === 'function') try { recordStockMove({ spareId: sp.id, type: 'Issue', qty: qty, ref: val('ft-ref'), rem: 'To ' + label.slice(4) }); } catch (e) {}
      }
      var rec = meta({ id: uid(), material: mat, fromVessel: from, toVessel: label, toOther: { cat: cat, name: nm }, qty: qty, unit: val('ft-unit') || (isDiesel ? 'Litres' : 'Nos'), date: date,
        ref: (typeof stripTags === 'function' ? stripTags(val('ft-ref')) : val('ft-ref')), rem: (typeof stripTags === 'function' ? stripTags(val('ft-rem')) : val('ft-rem')), by: window.CU ? CU.name : '' });
      DB.fuelTransfers = DB.fuelTransfers || []; DB.fuelTransfers.unshift(rec); saveDB();
      try { audit('Fuel/material transfer: ' + qty + ' ' + rec.unit + ' ' + mat + ' from ' + vname(from) + ' to ' + label.slice(4), 'var(--accent)'); } catch (e) {}
      var ov = document.querySelector('.overlay.on'); if (ov) ov.remove();
      try { renderHSD(); } catch (e) {} try { renderFuelTransfers(); } catch (e) {}
      toast('Transfer recorded ✓ — ' + vname(from) + ' → ' + label.slice(4));
    };
  }
  window.twXferCats = function () {
    var t = window.prompt('Receivers that are not our vessels — one per line is not possible here, so separate with commas:', cats().join(', '));
    if (t == null) return; var L = t.split(',').map(function (x) { return x.trim(); }).filter(Boolean); if (!L.length) return;
    DB.transferTargets = { cats: L, at: new Date().toISOString(), by: window.CU ? CU.name : '' }; saveDB();
    var to = $i('ft-to'); if (to) { var g = [].filter.call(to.querySelectorAll('optgroup'), function (x) { return x.label === 'Not our vessel'; })[0]; if (g) { g.innerHTML = ''; L.forEach(function (c) { var o = document.createElement('option'); o.value = '__other:' + c; o.textContent = c; g.appendChild(o); }); } }
    toast('List saved', 'var(--ok)');
  };
})();
