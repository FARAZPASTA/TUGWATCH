/* ═══════════════════════════════════════════════════════════════════════
   9.88.1 — Fuel-log alerts: Open goes straight to the entry · ✓ It's OK
   • "Open" on a fuel-log alert opens that day's entry for that tug in the
     edit form (missing day → the new-entry form for that day and tug).
   • "✓ It's OK" accepts the figure with a reason (D.G ran extra hours,
     heavy load, idling …). The alert goes away for everyone and the reason
     is kept on the alert and in the Activity Log. Master / Admin can also
     change the vessel's normal L/hour from the same box.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function J(s) { return String(s == null ? '' : s).replace(/[^A-Za-z0-9_\-|.:]/g, ''); }
  function boss() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin')); }
  function canOk() { try { return typeof twCanDismissAlerts === 'function' ? twCanDismissAlerts() : boss(); } catch (e) { return boss(); } }

  /* find the day-entry key and the trip index for a fuel alert */
  function locate(vid, date, tripId) {
    var H = DB.hsd || {}, key = null, ti = 0;
    Object.keys(H).some(function (k) {
      var e = H[k]; if (!e || e.vessel !== vid || e.date !== date) return false;
      key = k; var ts = Array.isArray(e.trips) ? e.trips : [];
      if (tripId) ts.forEach(function (t, i) { if (t && t.id === tripId) ti = i; });
      return true;
    });
    return { key: key, ti: ti };
  }
  window.twFuelOpen = function (vid, date, tripId) {
    var L = locate(vid, date, tripId);
    if (typeof twFuelGoDay === 'function') twFuelGoDay(vid, date); else try { go('fuel'); } catch (e) {}
    if (L.key && typeof twHsdEdit === 'function') setTimeout(function () { try { twHsdEdit(L.key, L.ti); } catch (e) {} }, 650);
  };

  var OKABLE = /^(hsdchk|hsdbal|hsdup)\|/;
  function decorate(it) {
    if (!it || it.kind !== 'Fuel log' || !it.vid || !it.date || it.open) return;
    var parts = String(it.key || '').split('|'), tid = /^(hsdchk|hsdbal)$/.test(parts[0]) && parts[1] !== it.date ? parts[1] : '';
    if (/^hsdmiss\|/.test(it.key)) it.open = "twFuelGoDay('" + J(it.vid) + "','" + J(it.date) + "')";
    else it.open = "twFuelOpen('" + J(it.vid) + "','" + J(it.date) + "','" + J(tid) + "')";
    if (OKABLE.test(it.key)) it.okable = 1;
  }
  if (typeof twAlertItems === 'function') {
    var oItems = twAlertItems;
    twAlertItems = window.twAlertItems = function () { var l = oItems.apply(this, arguments); try { l.forEach(decorate); } catch (e) {} return l; };
  }
  if (typeof twAlRow === 'function') {
    var oRow = twAlRow;
    twAlRow = window.twAlRow = function (it) {
      decorate(it);
      var h = oRow.apply(this, arguments);
      if (!it.open) return h;
      h = h.replace(/<button class="btn btn-outline btn-sm" onclick="[^"]*">Open<\/button>/, '<button class="btn btn-outline btn-sm" onclick="' + it.open + '">Open</button>');
      if (it.okable && !it.ack && !it.done && canOk()) {
        var k = J(it.key), btn = '<button class="btn btn-sm tw-ok-btn" title="The figure is right — accept it with a reason" onclick="twFuelOk(\'' + k + '\')">✓ It’s OK</button>';
        var at = h.indexOf('<button class="btn btn-ghost btn-sm" onclick="twAlSnooze(');
        h = at >= 0 ? h.slice(0, at) + btn + h.slice(at) : h.replace('</div></div>', btn + '</div></div>');
      }
      return h;
    };
  }

  var REASONS = {
    lh: ['D.G / engine ran extra hours — figure is right', 'Heavy load (towing, pumping, AC, fire-fighting drill)', 'Hours were noted short — consumption accepted', 'Engine idling / warm-up / standby', 'New or repaired engine — running in'],
    nohrs: ['Running hours not noted — fuel figure is right', 'Fuel used for other work (transfer, cleaning, supply to another craft)', 'Fuel was for the previous day — accepted', 'Sounding correction'],
    lube: ['Top-up after an oil or filter change', 'Leak found and fixed', 'Heavy running period — figure is right', 'Figures checked — correct'],
    stock: ['Bunker receipt is coming — figure is right', 'Sounding correction / tank re-measured', 'Fuel returned / transferred back', 'Figures checked with the Master — correct']
  };
  window.twFuelOk = function (key) {
    var it = (window.__twAlLast || []).filter(function (x) { return J(x.key) === key; })[0];
    if (!it) { try { it = twAlertItems().filter(function (x) { return J(x.key) === key; })[0]; } catch (e) {} }
    if (!it) return;
    var w = String(it.what || ''), type = it.kind === 'Lube oil' ? 'lube' : /L\/h|normal/.test(w) ? 'lh' : /no (M\/E|D\.G) running hours|no M\/E fuel/.test(w) ? 'nohrs' : 'stock';
    var isDG = /D\.G/.test(w), meas = (w.match(/used ([\d.]+) L\/h/) || [])[1], cur = 0;
    try { var n = twFuelNorm(it.vid); cur = isDG ? n.dg : n.me; } catch (e) {}
    var old = $i('tw-fok'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-fok'; m.className = 'overlay on'; m.style.zIndex = 10080;
    m.innerHTML = '<div class="modal" style="max-width:500px"><div class="modal-title">✓ It’s OK — accept this figure</div><div class="modal-sub">⛽ ' + E(w) + ' — ' + E(it.who || '') + '</div>'
      + '<div class="fg"><label class="fl">Why is it OK? <b style="color:var(--err)">*</b></label><div class="tw-fok-r">' + REASONS[type].map(function (r, i) { return '<label><input type="radio" name="fok" value="' + E(r) + '"' + (i === 0 ? ' checked' : '') + '> ' + E(r) + '</label>'; }).join('') + '<label><input type="radio" name="fok" value="__o"> Other:</label></div>'
      + '<input class="fi" id="fok-t" data-nocaps placeholder="Add a note (optional — needed if you pick Other)" style="margin-top:6px"></div>'
      + (type === 'lh' && boss() ? '<label class="tw-fok-n"><input type="checkbox" id="fok-n"> Also change the normal ' + (isDG ? 'D.G' : 'M/E') + ' use for ' + E(it.who || 'this vessel') + ' to <input class="fi" id="fok-v" type="number" step="0.1" min="0" value="' + E(cur || meas || '') + '" style="width:80px;display:inline-block"> L/h <small>(now ' + (cur || '—') + ' L/h · this day ' + (meas || '—') + ' L/h). Only if this vessel <b>normally</b> uses a different amount — one unusual day is not a reason.</small></label>' : '')
      + '<div style="font-size:11.5px;color:var(--t3);margin-top:8px">The alert is removed for everyone. The reason stays on it (Alerts → handled) and in the Activity Log. If the entry is changed later and still looks wrong, it comes back.</div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-fok\').remove()">Cancel</button><button class="btn btn-outline" onclick="document.getElementById(\'tw-fok\').remove();' + E(it.open || '') + '">✏️ Open the entry instead</button><button class="btn btn-primary" id="fok-ok">✓ Accept</button></div></div>';
    document.body.appendChild(m);
    $i('fok-ok').onclick = function () {
      var r = (document.querySelector('#tw-fok input[name=fok]:checked') || {}).value, note = $i('fok-t').value.trim();
      if (r === '__o' && note.length < 3) { $i('fok-t').focus(); $i('fok-t').style.borderColor = 'var(--err)'; toast('Please write why', 'var(--err)'); return; }
      var reason = (r === '__o' ? note : r + (note ? ' — ' + note : ''));
      var list = twAlAcks(), cur2 = list.filter(function (x) { return x.id === it.key; })[0];
      var rec = { id: it.key, until: 'done', ok: 1, reason: '✓ OK: ' + reason, by: (window.CU && CU.name) || '', at: new Date().toISOString(), what: it.what, who: it.who };
      if (cur2) Object.assign(cur2, rec); else list.push(rec);
      var nb = $i('fok-n');
      if (nb && nb.checked) {
        var v = +$i('fok-v').value;
        if (v > 0) { DB.masterConfig = DB.masterConfig || {}; var N = DB.masterConfig.fuelNorms = DB.masterConfig.fuelNorms || {}; N[it.vid] = N[it.vid] || {}; N[it.vid][isDG ? 'dg' : 'me'] = v;
          try { audit('Normal ' + (isDG ? 'D.G' : 'M/E') + ' fuel use for ' + it.who + ' set to ' + v + ' L/h (from an alert)', 'var(--accent)'); } catch (e) {} }
      }
      try { saveDB(); } catch (e) {} try { TWSync.syncNow(['alertAcks', 'masterConfig']); } catch (e) {}
      try { audit('Fuel alert accepted as OK: ' + it.what + ' — ' + it.who + ' (' + reason + ')', 'var(--ok)'); } catch (e) {}
      m.remove(); toast('✓ Accepted', 'var(--ok)'); try { renderAlertsCentre(); } catch (e) {}
    };
  };
  var st = document.createElement('style');
  st.textContent = '.tw-ok-btn{background:#dcfce7!important;color:#166534!important;border:1px solid #86efac!important;font-weight:800}'
    + '.tw-fok-r{display:flex;flex-direction:column;gap:6px}.tw-fok-r label{display:flex;gap:8px;align-items:flex-start;font-size:13px;cursor:pointer}.tw-fok-n{display:block;margin-top:10px;font-size:12.5px;padding:8px 10px;border:1px dashed var(--b2,#d1d5db);border-radius:10px}';
  document.head.appendChild(st);
})();
