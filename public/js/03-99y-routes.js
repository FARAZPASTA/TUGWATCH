/* ═══════════════════════════════════════════════════════════════════════
   9.94.0 — Routes with NautiQ's own engine
   • 🧭 Route calculator inside TugWatch, using the same sea-route engine as
     NautiQ (same sea lanes, ports, channels): distance, time at the tug's
     speed, ETA, channels passed, draft warnings and a map of the route.
   • Port names typed in TugWatch (KANDLA, TUNA TEKRA, NAVLAKHI…) are matched
     to NautiQ's ports by themselves.
   • 📘 Route book keeps every route worked out, for everyone.
   • "Open full plan in NautiQ" opens NautiQ on the same route; when NautiQ
     sends a route back (it does, from 9.94 of NautiQ), it can be saved here.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function L(k) { return (window.DB && DB[k] || []).filter(Boolean); }
  function U() { return typeof uid === 'function' ? uid() : '_' + Math.random().toString(36).slice(2, 9); }
  function save(cols, what) { try { saveDB(); } catch (e) {} try { TWSync.syncNow(cols || []); } catch (e) {} if (what) try { audit(what, 'var(--accent)'); } catch (e) {} }
  function num(x, d) { var n = parseFloat(String(x == null ? '' : x).replace(/[^\d.]/g, '')); return isNaN(n) ? d : n; }
  function hm(h) { if (h == null || isNaN(h)) return '—'; var m = Math.round(h * 60); return Math.floor(m / 60) + ' h ' + ('0' + (m % 60)).slice(-2) + ' min'; }
  function localDT(d) { d = d || new Date(); var z = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return z.toISOString().slice(0, 16); }
  function fmtDT(d) { return d.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }

  /* ═════════════ engine ═════════════ */
  var waiting = [];
  function engine(cb) {
    if (window.NautiqRoute) return cb(window.NautiqRoute);
    waiting.push(cb); if (waiting.length > 1) return;
    var s = document.createElement('script'); s.src = 'vendor/nautiq-route.js?v=1';
    s.onload = function () { var w = waiting; waiting = []; w.forEach(function (f) { f(window.NautiqRoute); }); };
    s.onerror = function () { waiting = []; uiAlert('The route engine could not load. Check the connection and try again.'); };
    document.head.appendChild(s);
  }
  window.twRouteEngine = engine;
  function norm(x) { return String(x || '').toUpperCase().replace(/\(.*?\)|PORT|HARBOU?R|ANCHORAGE/g, ' ').replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function findPort(N, q) {
    var Q = String(q || '').trim().toUpperCase(); if (!Q) return null; var P = N.ports;
    var m = Q.match(/—\s*([A-Z0-9]{3,7})\s*$/) || Q.match(/^([A-Z]{2}[A-Z0-9]{3,5})$/); if (m) { var x = P.filter(function (p) { return p.id === m[1]; })[0]; if (x) return x; }
    if (/—/.test(Q)) Q = Q.split('—')[0].trim();
    var own = (DB.masterConfig && DB.masterConfig.portAlias) || {}; if (own[Q]) { var y = P.filter(function (p) { return p.id === own[Q]; })[0]; if (y) return y; }
    var n = norm(Q), tok = function (s) { return norm(s).split(' '); };
    return P.filter(function (p) { return norm(p.city) === n || norm(p.name) === n; })[0]
      || P.filter(function (p) { return String(p.name).toUpperCase().indexOf('(' + Q + ')') >= 0; })[0]
      || P.filter(function (p) { return tok(p.name).indexOf(n) >= 0 || tok(p.city).indexOf(n) >= 0; })[0]
      || P.filter(function (p) { return n.length >= 4 && (norm(p.name).indexOf(n) >= 0 || norm(p.city).indexOf(n) >= 0); })[0]
      || P.filter(function (p) { return n.split(' ').some(function (t) { return t.length >= 4 && (tok(p.name).indexOf(t) >= 0 || tok(p.city).indexOf(t) >= 0); }); })[0] || null;
  }
  function label(p) { return p ? p.name + ' — ' + p.id : ''; }
  function tugSpeed(v) { return v ? num(v.spd || v.speed || v.cruisingSpeed, 8) || 8 : 8; }
  function tugDraft(v) { return v ? num(v.dra || v.draft, 3.5) || 3.5 : 3.5; }

  /* ═════════════ the calculator ═════════════ */
  var MAP = null, last = null;
  window.twRoute = function (o) {
    o = o || {};
    engine(function (N) {
      var V = L('vessels'), v = V.filter(function (x) { return x.id === o.vid; })[0];
      var old = $i('tw-rt'); if (old) old.remove();
      var m = document.createElement('div'); m.id = 'tw-rt'; m.className = 'overlay on'; m.style.zIndex = 150700;
      var portOpts = N.ports.filter(function (p) { return p.country === 'India'; }).concat(N.ports.filter(function (p) { return p.country !== 'India'; })).map(function (p) { return '<option value="' + E(label(p)) + '">'; }).join('');
      var fp = findPort(N, o.from), tp = findPort(N, o.to);
      m.innerHTML = '<div class="modal" style="max-width:760px;max-height:94vh;display:flex;flex-direction:column"><div class="modal-title">🧭 Route — NautiQ engine</div><div style="overflow:auto;flex:1;min-height:0">'
        + '<div class="tw-rt-g"><div class="fg"><label class="fl">From port</label><input class="fi" id="tw-rt-a" list="tw-rt-pl" autocomplete="off" value="' + E(fp ? label(fp) : (o.from || '')) + '" placeholder="type: Kandla, Mundra, Navlakhi…"></div>'
        + '<button type="button" class="btn btn-ghost btn-sm tw-rt-sw" title="Swap" onclick="twRouteSwap()">⇄</button>'
        + '<div class="fg"><label class="fl">To port</label><input class="fi" id="tw-rt-b" list="tw-rt-pl" autocomplete="off" value="' + E(tp ? label(tp) : (o.to || '')) + '"></div></div>'
        + '<div class="tw-rt-g2"><div class="fg"><label class="fl">Tug</label><select class="fi" id="tw-rt-v"><option value="">—</option>' + V.map(function (x) { return '<option value="' + E(x.id) + '"' + (v && v.id === x.id ? ' selected' : '') + '>' + E(x.name) + '</option>'; }).join('') + '</select></div>'
        + '<div class="fg"><label class="fl">Speed (knots)</label><input class="fi" type="number" step="0.5" min="1" max="30" id="tw-rt-s" value="' + tugSpeed(v) + '"></div>'
        + '<div class="fg"><label class="fl">Draft (m)</label><input class="fi" type="number" step="0.1" min="0.5" max="25" id="tw-rt-d" value="' + tugDraft(v) + '"></div>'
        + '<div class="fg"><label class="fl">Sailing</label><input class="fi" type="datetime-local" id="tw-rt-t" value="' + E(o.dep ? localDT(new Date(o.dep)) : localDT()) + '"></div></div>'
        + '<datalist id="tw-rt-pl">' + portOpts + '</datalist>'
        + '<div id="tw-rt-out"></div></div><div class="modal-footer"><button class="btn btn-outline" onclick="twRouteBook()">📘 Route book</button><button class="btn btn-primary" id="tw-rt-go">🧭 Work out the route</button><button class="btn btn-ghost" onclick="document.getElementById(\'tw-rt\').remove()">Close</button></div></div>';
      document.body.appendChild(m);
      $i('tw-rt-v').onchange = function () { var x = V.filter(function (y) { return y.id === this.value; }.bind(this))[0]; if (x) { $i('tw-rt-s').value = tugSpeed(x); $i('tw-rt-d').value = tugDraft(x); } };
      $i('tw-rt-go').onclick = calc;
      ['tw-rt-a', 'tw-rt-b'].forEach(function (id) { $i(id).onkeydown = function (e) { if (e.key === 'Enter') calc(); }; });
      MAP = null;
      if (fp && tp) calc();
    });
  };
  window.twRouteSwap = function () { var a = $i('tw-rt-a'), b = $i('tw-rt-b'); var t = a.value; a.value = b.value; b.value = t; };
  function calc() {
    var N = window.NautiqRoute; if (!N) return;
    var a = findPort(N, $i('tw-rt-a').value), b = findPort(N, $i('tw-rt-b').value);
    if (!a || !b) return uiAlert('Pick both ports from the list (start typing the name).' + (!a ? '\n“' + $i('tw-rt-a').value + '” not found.' : '') + (!b ? '\n“' + $i('tw-rt-b').value + '” not found.' : ''));
    if (a.id === b.id) return uiAlert('From and To are the same port.');
    $i('tw-rt-a').value = label(a); $i('tw-rt-b').value = label(b);
    var sp = num($i('tw-rt-s').value, 8), dr = num($i('tw-rt-d').value, 3.5), dep = new Date($i('tw-rt-t').value || Date.now());
    var r; try { r = N.calculateSeaRoute(a.id, b.id, { speedKnots: sp, vesselDraftM: dr }); } catch (e) { return uiAlert('The route could not be worked out: ' + e.message); }
    var eta = new Date(dep.getTime() + (r.estimatedHours || 0) * 3600000), vid = $i('tw-rt-v').value;
    last = { from: a, to: b, r: r, speed: sp, draft: dr, dep: dep, eta: eta, vid: vid };
    var via = (r.waypoints || []).slice(1, -1).map(function (w) { return w.name; }).filter(Boolean);
    var ch = (r.detectedChannels || []).map(function (c) { return c.name; });
    var warn = (r.draftWarnings || []).map(function (w) { return typeof w === 'string' ? w : (w.message || w.name || JSON.stringify(w)); });
    $i('tw-rt-out').innerHTML = '<div class="tw-rt-res"><div class="tw-rt-big"><div><b>' + r.totalDistanceNM.toLocaleString('en-IN') + '</b><span>nautical miles</span></div><div><b>' + hm(r.estimatedHours) + '</b><span>at ' + sp + ' kn' + (r.estimatedDays >= 1 ? ' · ' + r.estimatedDays + ' days' : '') + '</span></div><div><b>' + E(fmtDT(eta)) + '</b><span>ETA (sailing ' + E(fmtDT(dep)) + ')</span></div></div>'
      + '<div class="tw-rt-line">🚢 <b>' + E(a.name) + '</b> → <b>' + E(b.name) + '</b> · ' + r.totalDistanceKM.toLocaleString('en-IN') + ' km</div>'
      + (via.length ? '<div class="tw-rt-line">🧭 Via: ' + E(via.slice(0, 8).join(' → ')) + (via.length > 8 ? ' …' : '') + '</div>' : '')
      + (ch.length ? '<div class="tw-rt-line">⚓ Channels: ' + E(ch.join(', ')) + '</div>' : '')
      + (warn.length ? '<div class="tw-rt-line warn">⚠️ ' + E(warn.join(' · ')) + '</div>' : '')
      + '<div id="tw-rt-map"></div>'
      + '<div class="tw-rt-act"><button class="btn btn-primary btn-sm" onclick="twRouteSave()">💾 Save to route book</button><button class="btn btn-outline btn-sm" onclick="twRouteOpenNautiq()">🗺 Open full plan in NautiQ</button><button class="btn btn-outline btn-sm" onclick="twRouteShare()">📲 WhatsApp</button><button class="btn btn-ghost btn-sm" onclick="twRouteCopy()">📋 Copy</button></div></div>';
    drawMap(r);
  }
  function drawMap(r) {
    var go = function () {
      var box = $i('tw-rt-map'); if (!box || !window.L) return;
      if (MAP) { try { MAP.remove(); } catch (e) {} MAP = null; }
      MAP = window.L.map(box, { zoomControl: true, attributionControl: true, scrollWheelZoom: false });
      window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 15, attribution: '© OpenStreetMap' }).addTo(MAP);
      var pts = (r.coordinates || []).map(function (c) { return Array.isArray(c) ? c : [c.lat, c.lon]; });
      var line = window.L.polyline(pts, { color: '#2563eb', weight: 4, opacity: .9 }).addTo(MAP);
      var dot = function (p, c) { return window.L.circleMarker(p, { radius: 7, color: '#fff', weight: 2, fillColor: c, fillOpacity: 1 }).addTo(MAP); };
      if (pts.length) { dot(pts[0], '#16a34a').bindTooltip(last.from.name); dot(pts[pts.length - 1], '#dc2626').bindTooltip(last.to.name); }
      setTimeout(function () { try { MAP.invalidateSize(); MAP.fitBounds(line.getBounds(), { padding: [24, 24] }); } catch (e) {} }, 60);
    };
    if (window.L && window.L.map) return go();
    if (!$i('tw-lf-css')) { var l = document.createElement('link'); l.id = 'tw-lf-css'; l.rel = 'stylesheet'; l.href = 'vendor/leaflet/leaflet.css'; document.head.appendChild(l); }
    var s = document.createElement('script'); s.src = 'vendor/leaflet/leaflet.js'; s.onload = go; document.head.appendChild(s);
  }
  function text() { var x = last; if (!x) return ''; var V = L('vessels').filter(function (v) { return v.id === x.vid; })[0]; return '🧭 *Route ' + x.from.name + ' → ' + x.to.name + '*' + (V ? '\n🚢 ' + V.name : '') + '\n📏 ' + x.r.totalDistanceNM + ' NM (' + x.r.totalDistanceKM + ' km)\n⏱ ' + hm(x.r.estimatedHours) + ' at ' + x.speed + ' kn\n🕒 Sailing ' + fmtDT(x.dep) + '\n🏁 ETA ' + fmtDT(x.eta) + '\n— TugWatch · NautiQ engine'; }
  window.twRouteCopy = function () { var t = text().replace(/\*/g, ''); try { navigator.clipboard.writeText(t); toast('📋 Copied', 'var(--ok)'); } catch (e) { uiAlert(t); } };
  window.twRouteShare = function () { window.open('https://wa.me/?text=' + encodeURIComponent(text()), '_blank'); };
  function addBook(rec) {
    var B = DB.routeBook = Array.isArray(DB.routeBook) ? DB.routeBook : [];
    B.push(rec); if (B.length > 500) B.splice(0, B.length - 500);
    save(['routeBook'], '🧭 Route saved: ' + rec.fromName + ' → ' + rec.toName + ' · ' + rec.nm + ' NM');
  }
  window.twRouteSave = function () {
    var x = last; if (!x) return;
    addBook({ id: U(), fromId: x.from.id, fromName: x.from.name, toId: x.to.id, toName: x.to.name, nm: x.r.totalDistanceNM, hours: x.r.estimatedHours, speed: x.speed, draft: x.draft, dep: x.dep.toISOString(), eta: x.eta.toISOString(), vessel: x.vid || '', by: (window.CU && CU.name) || '', at: new Date().toISOString(), src: 'TugWatch' });
    toast('💾 Saved to the route book ✓', 'var(--ok)');
  };
  window.twRouteOpenNautiq = function () {
    var x = last; if (!x) return;
    var q = '?from=' + encodeURIComponent(x.from.id) + '&to=' + encodeURIComponent(x.to.id) + '&speed=' + x.speed + '&draft=' + x.draft + '&dep=' + encodeURIComponent(localDT(x.dep));
    var m = $i('tw-rt'); if (m) m.remove();
    if (typeof window.twOpenNautiq === 'function') twOpenNautiq(q); else window.open('https://nautiq.saarvin.in/' + q, '_blank');
  };

  /* ═════════════ route book ═════════════ */
  window.twRouteBook = function () {
    var B = L('routeBook').slice().reverse(), V = {}; L('vessels').forEach(function (v) { V[v.id] = v.name; });
    var o = $i('tw-rb'); if (o) o.remove();
    var m = document.createElement('div'); m.id = 'tw-rb'; m.className = 'overlay on'; m.style.zIndex = 150750;
    m.innerHTML = '<div class="modal" style="max-width:820px;max-height:92vh;display:flex;flex-direction:column"><div class="modal-title">📘 Route book</div><div class="modal-sub">Every route worked out in TugWatch or sent back from NautiQ. Tap a row to work it out again.</div><div style="overflow:auto;flex:1;min-height:0">'
      + (B.length ? '<table class="tw-rb-t"><thead><tr><th>Date</th><th>From</th><th>To</th><th>NM</th><th>Time</th><th>Speed</th><th>Tug</th><th>By</th></tr></thead><tbody>' + B.map(function (r) { return '<tr data-f="' + E(r.fromId) + '" data-t="' + E(r.toId) + '" data-v="' + E(r.vessel || '') + '"><td>' + E(String(r.at).slice(0, 10)) + '</td><td>' + E(r.fromName) + '</td><td>' + E(r.toName) + '</td><td>' + E(r.nm) + '</td><td>' + hm(r.hours) + '</td><td>' + E(r.speed) + ' kn</td><td>' + E(V[r.vessel] || '') + '</td><td>' + E(r.by || r.src || '') + '</td></tr>'; }).join('') + '</tbody></table>' : '<div class="empty" style="padding:30px">No routes yet — work one out with 🧭 Route.</div>')
      + '</div><div class="modal-footer">' + (B.length ? '<button class="btn btn-outline" id="tw-rb-x">⬇ Excel</button>' : '') + '<button class="btn btn-ghost" onclick="document.getElementById(\'tw-rb\').remove()">Close</button></div></div>';
    document.body.appendChild(m);
    [].forEach.call(m.querySelectorAll('tbody tr'), function (tr) { tr.onclick = function () { m.remove(); twRoute({ from: tr.getAttribute('data-f'), to: tr.getAttribute('data-t'), vid: tr.getAttribute('data-v') }); }; });
    if ($i('tw-rb-x')) $i('tw-rb-x').onclick = function () { try { var rows = [['Date', 'From', 'To', 'NM', 'Hours', 'Speed kn', 'Tug', 'By']].concat(B.map(function (r) { return [String(r.at).slice(0, 10), r.fromName, r.toName, r.nm, r.hours, r.speed, V[r.vessel] || '', r.by || r.src || '']; })); var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Routes'); XLSX.writeFile(wb, 'Route_book.xlsx'); } catch (e) { uiAlert('Excel could not be made.'); } };
  };

  /* ═════════════ routes sent back by NautiQ ═════════════ */
  var lastMsg = '';
  window.addEventListener('message', function (e) {
    var ok = /^https:\/\/nautiq\.saarvin\.in$/.test(e.origin) || ((DB.masterConfig && DB.masterConfig.appLinks && DB.masterConfig.appLinks.nautiq || '').indexOf(e.origin) === 0 && e.origin.length > 8);
    if (!ok) return; var d = e.data; if (!d || d.type !== 'nautiq-route' || !d.nm) return;
    var sig = [d.fromId, d.toId, d.nm, d.speed].join('|'); if (sig === lastMsg) return; lastMsg = sig;
    var p = $i('p-nautiq'); if (!p) return; var bar = $i('tw-nq-bar');
    if (!bar) { bar = document.createElement('div'); bar.id = 'tw-nq-bar'; bar.className = 'tw-nq-bar'; var w = p.querySelector('.tw-app-wrap'); (w ? w.parentNode : p).insertBefore(bar, w || null); }
    bar.innerHTML = '<span>🧭 NautiQ: <b>' + E(d.fromName) + '</b> → <b>' + E(d.toName) + '</b> · ' + E(d.nm) + ' NM · ' + hm(d.hours) + ' at ' + E(d.speed) + ' kn</span><button class="btn btn-primary btn-sm">💾 Save to route book</button>';
    bar.querySelector('button').onclick = function () { addBook({ id: U(), fromId: d.fromId, fromName: d.fromName, toId: d.toId, toName: d.toName, nm: d.nm, hours: d.hours, speed: d.speed, draft: d.draft, dep: d.departure || '', vessel: '', by: (window.CU && CU.name) || '', at: new Date().toISOString(), src: 'NautiQ' }); bar.innerHTML = '<span>✓ Saved to the route book</span>'; };
  });

  /* ═════════════ buttons ═════════════ */
  window.twNautiqRoute = function (from, to) { twRoute({ from: from || ($i('tw-rt-f') || {}).value, to: to || ($i('tw-rt-t') || {}).value }); };
  setInterval(function () {
    [].forEach.call(document.querySelectorAll('.tw-rt-btn'), function (b) { if (!b.dataset.tw) { b.dataset.tw = 1; b.textContent = '🧭 Route'; b.onclick = function () { twRoute(); }; } });
    var tc = document.querySelector('#tw-tc .tw-tc-act'); if (tc && !tc.querySelector('.tw-tc-rt')) { var vid = ((tc.querySelector('[onclick*="twOpenTug("]') || {}).getAttribute && tc.querySelector('[onclick*="twOpenTug("]').getAttribute('onclick').match(/twOpenTug\('([^']+)'/) || [])[1]; var b = document.createElement('button'); b.className = 'btn btn-outline btn-sm tw-tc-rt'; b.textContent = '🧭 Route'; b.onclick = function () { var m = $i('tw-tc'); if (m) m.remove(); twRoute({ vid: vid }); }; tc.appendChild(b); }
    var hd = document.querySelector('#p-trip-register.on .page-hdr, #p-voyage.on .page-hdr, #p-fleet-map.on .page-hdr'); if (hd && !hd.querySelector('.tw-rt-btn')) { var b2 = document.createElement('button'); b2.className = 'btn btn-outline btn-sm tw-rt-btn'; (hd.querySelector('div:last-child') || hd).appendChild(b2); }
  }, 1000);

  var st = document.createElement('style');
  st.textContent = '.tw-rt-g{display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:end}.tw-rt-sw{margin-bottom:12px}.tw-rt-g2{display:grid;grid-template-columns:1.3fr .8fr .8fr 1.4fr;gap:8px}'
    + '.tw-rt-res{border:1px solid var(--b1);border-radius:16px;padding:12px;margin-top:4px}.tw-rt-big{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:8px}.tw-rt-big>div{background:var(--s2,#f1f5f9);border-radius:12px;padding:10px 12px}.tw-rt-big b{display:block;font-size:20px;font-weight:800;color:var(--t1)}.tw-rt-big span{font-size:11.5px;color:var(--t3)}'
    + '.tw-rt-line{font-size:12.5px;color:var(--t2);padding:3px 0}.tw-rt-line.warn{color:#b45309;font-weight:700}#tw-rt-map{height:300px;border-radius:12px;overflow:hidden;margin:8px 0;border:1px solid var(--b1)}.tw-rt-act{display:flex;flex-wrap:wrap;gap:6px}'
    + '.tw-rb-t{width:100%;border-collapse:collapse;font-size:12.5px}.tw-rb-t th,.tw-rb-t td{text-align:left;padding:6px 8px;border-bottom:1px solid var(--b1)}.tw-rb-t tbody tr{cursor:pointer}.tw-rb-t tbody tr:hover{background:var(--s2,#f1f5f9)}'
    + '.tw-nq-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:8px 12px;margin:0 0 10px;font-size:13px}.tw-nq-bar span{flex:1}'
    + '.leaflet-container .tw-img-bad::after,.leaflet-container [data-twbad]::after{display:none!important;content:none!important}.leaflet-container .tw-img-bad{background:transparent!important;border:0!important}'
    + '@media(max-width:700px){.tw-rt-g{grid-template-columns:1fr}.tw-rt-sw{justify-self:center;margin:0}.tw-rt-g2{grid-template-columns:1fr 1fr}.tw-rt-big{grid-template-columns:1fr}}'
    + '[data-theme=dark] .tw-rt-big>div{background:#1f2937}[data-theme=dark] .tw-nq-bar{background:#0c1a33;border-color:#1e3a8a;color:#bfdbfe}';
  document.head.appendChild(st);
})();
