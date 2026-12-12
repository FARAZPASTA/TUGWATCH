/* ═══════════════════════════════════════════════════════════════════════
   9.51
   1. Vessel photos: uploading several photos at once kept only some of them.
      While the photos were uploading, a change from another device replaced
      the vessel record, and the finished photos were added to the old copy.
      Each photo is now added to the vessel as it is at that moment, and
      re-checked before saving.
   2. Service tanks in the vessel profile (1, 2 or more, each with name and
      capacity) and fuel gauges for opening and closing balance — in the
      daily fuel log form, on HSD Balance and in the vessel's Specifications.
═══════════════════════════════════════════════════════════════════════ */

/* ───────────── 1. Photos ───────────── */
function twVesselById(id) { return (DB.vessels || []).filter(function (x) { return x && x.id === id; })[0] || null; }
addVesselPhoto = window.addVesselPhoto = function (e, vid) {
  if (!twVesselById(vid)) return;
  var files = Array.from((e && e.target && e.target.files) || []), left = files.length, got = [];
  if (!left) return;
  var cloud = (typeof FB_READY !== 'undefined' && FB_READY && FB_STORAGE);
  if (cloud) toast('Uploading ' + left + ' photo(s) to cloud…');
  function addAll() {
    var v = twVesselById(vid); if (!v) return 0;
    if (!Array.isArray(v.photos)) v.photos = [];
    var have = v.photos.map(twPhotoSrc), n = 0;
    got.forEach(function (u) { if (have.indexOf(u) < 0) { v.photos.push(u); have.push(u); n++; } });
    return n;
  }
  files.forEach(function (f) {
    uploadAttachment(f, 'vessels/' + vid + '/photos', function (r) {
      if (r && r.url) { got.push(r.url); addAll(); }
      if (--left) return;
      addAll();
      var v = twVesselById(vid); if (!v) return;
      var d = new Date(); d.setMonth(d.getMonth() + 4); v.photoNextDue = d.toISOString().slice(0, 10);
      saveDB();
      /* one more check a moment later, in case another device's update arrived just now */
      setTimeout(function () { if (addAll()) { saveDB(); try { renderVessels(); } catch (x) {} } }, 2500);
      try { if (VC && VC.open) VC.open[vid] = true; if (VC && VC.tab) VC.tab[vid] = 'photos'; } catch (x) {}
      try { renderVessels(); } catch (x) {}
      var bad = files.length - got.length;
      toast(got.length + ' photo(s) added' + (bad ? ' — ' + bad + ' could not be uploaded' : '') + ' — next update due in 4 months', bad ? 'var(--warn)' : undefined);
      try { audit('Added ' + got.length + ' photo(s) to ' + v.name, 'var(--accent)'); } catch (x) {}
    });
  });
};

/* ───────────── 2. Service tanks ───────────── */
function twSvcTanks(v) {
  if (!v) return [];
  var t = Array.isArray(v.serviceTanks) ? v.serviceTanks.filter(function (x) { return x && +x.cap > 0; }) : [];
  return t;
}
function twTankCap(v) {
  var t = twSvcTanks(v); if (t.length) return t.reduce(function (s, x) { return s + +x.cap; }, 0);
  var c = parseFloat(v && (v.fuelTank || v.tankFuel)) || 0; return c && c < 100 ? c * 1000 : c;
}
window.twSvcTanks = twSvcTanks; window.twTankCap = twTankCap;
function twL(n) { return Math.round(n).toLocaleString('en-IN'); }

(function () { var st = document.createElement('style'); st.textContent = 'svg.tw-gsvg{flex:none}svg.tw-gsvg text{stroke:none!important;stroke-width:0!important;font-family:system-ui,sans-serif}svg.tw-gsvg path,svg.tw-gsvg line{fill:none}svg.tw-gsvg circle{stroke:none}'; document.head.appendChild(st); })();
/* a fuel gauge: half dial E–½–F with a needle */
function twGauge(litres, cap, label, size) {
  size = size || 150;
  var known = litres != null && !isNaN(litres) && cap > 0;
  var p = known ? Math.max(0, Math.min(1, litres / cap)) : 0;
  var col = !known ? '#9ca3af' : p > 0.5 ? '#16a34a' : p > 0.2 ? '#d97706' : '#dc2626';
  var r = 60, cx = 80, cy = 78, a = Math.PI * (1 - p);
  var arc = function (from, to, c, w) {
    var x1 = cx + r * Math.cos(Math.PI * (1 - from)), y1 = cy - r * Math.sin(Math.PI * (1 - from));
    var x2 = cx + r * Math.cos(Math.PI * (1 - to)), y2 = cy - r * Math.sin(Math.PI * (1 - to));
    return '<path d="M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' A' + r + ' ' + r + ' 0 0 1 ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + '" stroke="' + c + '" stroke-width="' + (w || 12) + '" fill="none" stroke-linecap="butt"/>';
  };
  var nx = cx + (r - 14) * Math.cos(a), ny = cy - (r - 14) * Math.sin(a);
  var ticks = [0, 0.25, 0.5, 0.75, 1].map(function (t) { var aa = Math.PI * (1 - t); return '<line x1="' + (cx + (r + 8) * Math.cos(aa)).toFixed(1) + '" y1="' + (cy - (r + 8) * Math.sin(aa)).toFixed(1) + '" x2="' + (cx + (r - 8) * Math.cos(aa)).toFixed(1) + '" y2="' + (cy - (r - 8) * Math.sin(aa)).toFixed(1) + '" stroke="#64748b" stroke-width="2"/>'; }).join('');
  return '<div class="tw-gauge" style="display:inline-flex;flex-direction:column;align-items:center;width:' + size + 'px">'
    + '<svg class="tw-gsvg" viewBox="0 0 160 100" width="' + size + '" height="' + Math.round(size * 0.625) + '" style="width:' + size + 'px!important;height:' + Math.round(size * 0.625) + 'px!important;max-width:none;display:block;overflow:visible">'
    + arc(0, 0.2, '#fecaca') + arc(0.2, 0.5, '#fde68a') + arc(0.5, 1, '#bbf7d0')
    + (known ? arc(0, Math.max(0.001, p), col, 6) : '') + ticks
    + '<text x="' + (cx - r - 2) + '" y="96" font-size="11" font-weight="800" fill="#dc2626" text-anchor="middle">E</text>'
    + '<text x="' + cx + '" y="6" font-size="10" font-weight="700" fill="#64748b" text-anchor="middle">½</text>'
    + '<text x="' + (cx + r + 2) + '" y="96" font-size="11" font-weight="800" fill="#16a34a" text-anchor="middle">F</text>'
    + '<text x="' + (cx - 22) + '" y="96" font-size="13" text-anchor="middle">⛽</text>'
    + (known ? '<line x1="' + cx + '" y1="' + cy + '" x2="' + nx.toFixed(1) + '" y2="' + ny.toFixed(1) + '" stroke="#0f172a" stroke-width="3.5" stroke-linecap="round"/>' : '')
    + '<circle cx="' + cx + '" cy="' + cy + '" r="6" fill="#0f172a"/>'
    + '<text x="' + (cx + 24) + '" y="96" font-size="12" font-weight="800" fill="' + col + '" text-anchor="middle">' + (known ? Math.round(p * 100) + '%' : '—') + '</text>'
    + '</svg>'
    + '<div style="font-size:12.5px;font-weight:800;margin-top:-2px">' + (litres != null && !isNaN(litres) ? twL(litres) + ' L' : '—') + (cap ? '<span style="font-weight:500;color:var(--t3)"> / ' + twL(cap) + '</span>' : '') + '</div>'
    + '<div style="font-size:10.5px;color:var(--t3);text-align:center">' + twEsc(label || '') + '</div></div>';
}
window.twGauge = twGauge;

/* split a total over the tanks: readings typed per tank win; otherwise by capacity share */
function twTankSplit(v, total, per) {
  var t = twSvcTanks(v); if (!t.length || total == null) return null;
  per = per || [];
  var typed = t.map(function (x, i) { var n = parseFloat(per[i]); return isNaN(n) ? null : n; });
  if (typed.every(function (x) { return x != null; })) return { l: typed, est: false };
  var known = typed.reduce(function (s, x) { return s + (x || 0); }, 0), restCap = t.reduce(function (s, x, i) { return s + (typed[i] == null ? +x.cap : 0); }, 0);
  var rest = Math.max(0, total - known);
  return { l: t.map(function (x, i) { return typed[i] != null ? typed[i] : (restCap ? rest * (+x.cap / restCap) : 0); }), est: true };
}
function twGaugeSet(v, open, close, perOpen, perClose) {
  if (!v) return '';
  var cap = twTankCap(v), t = twSvcTanks(v);
  if (!cap) return '<div style="font-size:12px;color:#b45309;padding:6px 0">⛽ Add the service tanks (name and capacity) in the vessel\'s <b>✏️ Edit details</b> to see fuel gauges.</div>';
  var row = function (title, tot, per) {
    var s = twTankSplit(v, tot, per);
    var g = (t.length > 1 && s) ? t.map(function (x, i) { return twGauge(s.l[i], +x.cap, x.name + (s.est ? ' (est.)' : ''), 120); }).join('') : '';
    return '<div style="flex:1;min-width:240px;background:var(--s2,#f8fafc);border:1px solid var(--b1,#e5e7eb);border-radius:12px;padding:8px 10px">'
      + '<div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.6px;color:var(--accent);margin-bottom:4px">' + title + '</div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end;justify-content:center">' + twGauge(tot, cap, t.length > 1 ? 'All service tanks' : (t[0] ? t[0].name : 'Fuel tank'), 150) + g + '</div></div>';
  };
  return '<div class="tw-gauges" style="display:flex;gap:10px;flex-wrap:wrap;margin:8px 0">' + row('Opening balance', open, perOpen) + row('Closing balance', close, perClose) + '</div>';
}
window.twGaugeSet = twGaugeSet;

/* tank geometry: volume from dimensions, and litres at a sounding (fuel height) */
var TWTank = {
  section: function (d) {   /* returns {w0 bottom width, w1 top width, H} for flat-floored shapes */
    var H = +d.H, B = +d.B;
    if (d.shape === 'slope') { var a = +d.ang; if (!(a > 0 && a <= 90)) return { err: 'Enter the slope angle in degrees (1–90). 90° means a straight side.' }; var off = (+d.ns === 2 ? 2 : 1) * H / Math.tan(a * Math.PI / 180); return { w0: B - off, w1: B, H: H, off: off }; }
    if (d.shape === 'trap') return { w0: +d.Bb, w1: B, H: H };
    return { w0: B, w1: B, H: H };
  },
  litresAt: function (d, h) {
    if (!d || !(h >= 0)) return null;
    var r = TWTank._vol(d, h); return r == null ? null : r * 1000;
  },
  _vol: function (d, h) {
    var L = +d.L, D = +d.D, H = +d.H;
    if (d.shape === 'vcyl') { if (h > H) return null; return Math.PI * D * D / 4 * h; }
    if (d.shape === 'hcyl') { var r = D / 2; if (h > D) return null; h = Math.max(0, h); return L * (r * r * Math.acos((r - h) / r) - (r - h) * Math.sqrt(Math.max(0, 2 * r * h - h * h))); }
    var s = TWTank.section(d); if (s.err || h > s.H) return null;
    var wh = s.w0 + (s.w1 - s.w0) * (h / s.H);
    return (s.w0 + wh) / 2 * h * L;
  },
  volume: function (d) {
    var need = { box: ['L', 'B', 'H'], slope: ['L', 'B', 'H', 'ang'], trap: ['L', 'B', 'Bb', 'H'], vcyl: ['D', 'H'], hcyl: ['D', 'L'] }[d.shape] || [];
    for (var i = 0; i < need.length; i++) if (!(+d[need[i]] > 0)) return { err: 'Fill in all the sizes in metres.' };
    var note = '';
    if (d.shape === 'slope' || d.shape === 'trap') {
      var s = TWTank.section(d); if (s.err) return s;
      if (s.w0 <= 0) return { err: 'With this angle the sides meet before the bottom — check the angle (measured from the tank floor) or the width.' };
      if (d.shape === 'slope') note = 'bottom width works out to ' + s.w0.toFixed(2) + ' m';
    }
    var full = d.shape === 'hcyl' ? +d.D : +d.H;
    return { m3: TWTank._vol(d, full), note: note };
  }
};
window.TWTank = TWTank;

/* 2a. vessel profile: edit the service tanks */
(function () {
  var SHAPES = [['box', 'Rectangular box'], ['slope', 'Box with sloped side(s) — angle in degrees'], ['trap', 'Sloped — top & bottom width known'], ['vcyl', 'Round, standing (vertical cylinder)'], ['hcyl', 'Round, lying (horizontal cylinder)']];
  var FIELDS = { box: ['L', 'B', 'H'], slope: ['L', 'B', 'H', 'ang', 'ns'], trap: ['L', 'B', 'Bb', 'H'], vcyl: ['D', 'H'], hcyl: ['D', 'L'] };
  var LAB = { L: 'Length (m)', B: 'Width at top (m)', Bb: 'Width at bottom (m)', H: 'Height / depth (m)', D: 'Diameter (m)', ang: 'Slope angle (°)', ns: 'Sloped sides' };
  function rowsHtml(list) {
    return list.map(function (x) {
      var d = x.dims || {}, shp = d.shape || 'box';
      return '<div class="tw-svt-row" style="border:1px solid var(--b1,#e5e7eb);border-radius:10px;padding:8px;margin-bottom:8px">'
        + '<div style="display:grid;grid-template-columns:1.4fr 1fr auto auto;gap:6px">'
        + '<input class="fi tw-svt-n" placeholder="e.g. Service tank (P)" value="' + twEsc(x.name || '') + '">'
        + '<input class="fi tw-svt-c" type="number" inputmode="decimal" placeholder="Capacity (L)" value="' + (x.cap || '') + '" title="Capacity in litres — filled in from the dimensions, or type it">'
        + '<button type="button" class="btn btn-outline btn-sm" onclick="var p=this.parentNode.nextElementSibling;p.style.display=p.style.display===\'none\'?\'block\':\'none\'">📐 Dimensions</button>'
        + '<button type="button" class="btn btn-ghost btn-sm" onclick="this.closest(\'.tw-svt-row\').remove()" title="Remove">✕</button></div>'
        + '<div class="tw-svt-dim" style="display:' + (x.dims ? 'block' : 'none') + ';margin-top:8px">'
        + '<div style="display:grid;grid-template-columns:1fr 120px;gap:10px;align-items:start"><div>'
        + '<select class="fi tw-svt-shape" style="margin-bottom:6px">' + SHAPES.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === shp ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'
        + '<div class="tw-svt-f" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:6px">'
        + ['L', 'B', 'Bb', 'H', 'D', 'ang', 'ns'].map(function (k) {
            var inp = k === 'ns' ? '<select class="fi tw-svt-v" data-k="ns"><option value="1"' + (d.ns == 2 ? '' : ' selected') + '>1 side</option><option value="2"' + (d.ns == 2 ? ' selected' : '') + '>Both sides</option></select>'
              : '<input class="fi tw-svt-v" data-k="' + k + '" type="number" inputmode="decimal" step="any" value="' + (d[k] != null ? d[k] : '') + '" placeholder="' + (k === 'ang' ? 'e.g. 60' : 'm') + '">';
            return '<div class="tw-svt-fk" data-k="' + k + '"><div style="font-size:10.5px;color:var(--t3);margin-bottom:2px">' + LAB[k] + '</div>' + inp + '</div>';
          }).join('') + '</div>'
        + '<div class="tw-svt-out" style="font-size:12.5px;margin-top:6px"></div>'
        + '<div style="display:flex;gap:6px;align-items:center;margin-top:6px;font-size:11.5px;color:var(--t3)">Check a sounding: <input class="fi tw-svt-snd" style="width:90px" placeholder="cm"> <span class="tw-svt-sndo"></span></div>'
        + '</div><div class="tw-svt-pic"></div></div></div></div>';
    }).join('');
  }
  function readDims(r) {
    var p = r.querySelector('.tw-svt-dim'); if (!p || p.style.display === 'none') return null;
    var d = { shape: r.querySelector('.tw-svt-shape').value };
    r.querySelectorAll('.tw-svt-v').forEach(function (i) { var k = i.getAttribute('data-k'); if (FIELDS[d.shape].indexOf(k) >= 0 && i.value !== '') d[k] = parseFloat(i.value); });
    return d;
  }
  function readRow(r) { return { name: r.querySelector('.tw-svt-n').value.trim(), cap: parseFloat(r.querySelector('.tw-svt-c').value) || 0, dims: readDims(r) }; }
  window.__twSvtRead = readRow;
  /* little cross-section sketch */
  function pic(shape, d) {
    var st = 'stroke="#1877f2" stroke-width="2" fill="#dbeafe"', t = 'font-size="9" fill="#475569"';
    if (shape === 'vcyl') return '<svg class="tw-gsvg" viewBox="0 0 120 100" style="width:120px!important;height:100px!important"><ellipse cx="60" cy="18" rx="35" ry="9" ' + st + '/><path d="M25 18v62a35 9 0 0 0 70 0V18" ' + st + '/><text x="60" y="98" ' + t + ' text-anchor="middle">Ø D, height H</text></svg>';
    if (shape === 'hcyl') return '<svg class="tw-gsvg" viewBox="0 0 120 100" style="width:120px!important;height:100px!important"><circle cx="60" cy="48" r="34" ' + st + '/><path d="M26 60h68" stroke="#f59e0b" stroke-width="2" stroke-dasharray="4 3"/><text x="60" y="96" ' + t + ' text-anchor="middle">end view · Ø D, length L</text></svg>';
    if (shape === 'slope' || shape === 'trap') {
      var two = shape === 'slope' && d && d.ns == 2, off = 26;
      var pts = two ? '10,15 110,15 ' + (110 - off) + ',80 ' + (10 + off) + ',80' : '10,15 110,15 110,80 ' + (10 + off) + ',80';
      return '<svg class="tw-gsvg" viewBox="0 0 120 100" style="width:120px!important;height:100px!important"><polygon points="' + pts + '" ' + st + '/>'
        + '<path d="M' + (10 + off) + ' 80 h22" stroke="#64748b" stroke-width="1"/><path d="M' + (10 + off + 14) + ' 80 A14 14 0 0 0 ' + (10 + off - 4) + ' 68" stroke="#dc2626" stroke-width="1.5" fill="none"/>'
        + '<text x="' + (10 + off + 18) + '" y="74" font-size="10" fill="#dc2626" font-weight="700">' + (shape === 'slope' ? 'θ' : '') + '</text>'
        + '<text x="60" y="11" ' + t + ' text-anchor="middle">top width B</text><text x="60" y="94" ' + t + ' text-anchor="middle">' + (shape === 'slope' ? 'θ = angle from the tank floor' : 'bottom width') + '</text></svg>';
    }
    return '<svg class="tw-gsvg" viewBox="0 0 120 100" style="width:120px!important;height:100px!important"><path d="M15 30l20-15h70l-20 15z M15 30h70v55H15z M85 30l20-15v55l-20 15" ' + st + '/><text x="50" y="98" ' + t + ' text-anchor="middle">L × B × H</text></svg>';
  }
  function upd(r, auto) {
    var d = readDims(r); if (!d) return;
    r.querySelectorAll('.tw-svt-fk').forEach(function (f) { f.style.display = FIELDS[d.shape].indexOf(f.getAttribute('data-k')) >= 0 ? '' : 'none'; });
    var bl = r.querySelector('.tw-svt-fk[data-k="B"] div'); if (bl) bl.textContent = d.shape === 'box' ? 'Width (m)' : 'Width at top (m)';
    r.querySelector('.tw-svt-pic').innerHTML = pic(d.shape, d);
    var res = TWTank.volume(d), out = r.querySelector('.tw-svt-out');
    if (res.err) { out.innerHTML = '<span style="color:#b45309">' + res.err + '</span>'; return; }
    out.innerHTML = '= <b>' + res.m3.toFixed(3) + ' m³ (CBM)</b> = <b>' + twL(res.m3 * 1000) + ' litres</b> <span style="color:var(--t3)">· safe filling at 95%: ' + twL(res.m3 * 950) + ' L' + (res.note ? ' · ' + res.note : '') + '</span>';
    if (auto) r.querySelector('.tw-svt-c').value = Math.round(res.m3 * 1000);
    var sv = r.querySelector('.tw-svt-snd').value.trim(), so = r.querySelector('.tw-svt-sndo');
    if (sv) { var l = TWTank.litresAt(d, parseFloat(sv) / 100); so.innerHTML = l == null ? 'higher than the tank' : '→ <b>' + twL(l) + ' L</b>'; } else so.textContent = '';
  }
  document.addEventListener('input', function (e) { var r = e.target.closest && e.target.closest('.tw-svt-row'); if (r && e.target.closest('.tw-svt-dim')) upd(r, !e.target.classList.contains('tw-svt-snd')); }, true);
  document.addEventListener('change', function (e) { var r = e.target.closest && e.target.closest('.tw-svt-row'); if (r && e.target.closest('.tw-svt-dim')) upd(r, true); }, true);
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.tw-svt-row .btn-outline'); if (b) setTimeout(function () { upd(b.closest('.tw-svt-row'), false); }, 0); }, true);
  window.twSvtAdd = function () { var b = document.getElementById('tw-svt-list'); if (b) b.insertAdjacentHTML('beforeend', rowsHtml([{ name: 'Service tank ' + (b.children.length + 1), cap: '' }])); };
  window.twSvtPreset = function (n) {
    var b = document.getElementById('tw-svt-list'); if (!b) return;
    var cur = [].map.call(b.querySelectorAll('.tw-svt-row'), readRow);
    var names = n === 1 ? ['Service tank'] : ['Service tank (P)', 'Service tank (S)'];
    b.innerHTML = rowsHtml(names.map(function (nm, i) { var c = cur[i] || {}; return { name: (c.name && n === cur.length) ? c.name : nm, cap: c.cap || '', dims: c.dims }; }));
    b.querySelectorAll('.tw-svt-row').forEach(function (r) { upd(r, false); });
  };
  window.__twSvtUpdAll = function () { document.querySelectorAll('#tw-svt-list .tw-svt-row').forEach(function (r) { upd(r, false); }); };
  function inject() {
    var body = document.getElementById('edit-body'), vid = window.__twEditVesselId;
    if (!body || !vid || document.getElementById('tw-svt')) return;
    var v = twVesselById(vid); if (!v) return;
    var list = Array.isArray(v.serviceTanks) && v.serviceTanks.length ? v.serviceTanks : [{ name: 'Service tank (P)', cap: '' }, { name: 'Service tank (S)', cap: '' }];
    body.insertAdjacentHTML('beforeend', '<div id="tw-svt"><div class="tw-sec">⛽ Service tanks</div>'
      + '<div style="font-size:11.5px;color:var(--t3);margin-bottom:6px">Most vessels have 2 service tanks, a few have 1. The fuel gauges for opening and closing balance use these capacities.</div>'
      + '<div style="display:flex;gap:6px;margin-bottom:8px"><button type="button" class="btn btn-outline btn-sm" onclick="twSvtPreset(1)">1 tank</button><button type="button" class="btn btn-outline btn-sm" onclick="twSvtPreset(2)">2 tanks</button><button type="button" class="btn btn-ghost btn-sm" onclick="twSvtAdd()">＋ add tank</button></div>'
      + '<div id="tw-svt-list">' + rowsHtml(list) + '</div></div>');
    window.__twSvtUpdAll();
  }
  if (typeof openEdit === 'function') {
    var oe = openEdit;
    openEdit = window.openEdit = function (m) { var r = oe.apply(this, arguments); if (m === 'vessel') setTimeout(inject, 30); return r; };
  }
  if (typeof saveEdit === 'function') {
    var se = saveEdit;
    saveEdit = window.saveEdit = function () {
      var vid = window.__twEditVesselId, box = document.getElementById('tw-svt-list'), tanks = null;
      if (vid && box) tanks = [].map.call(box.querySelectorAll('.tw-svt-row'), function (r) { var x = window.__twSvtRead(r); x.name = x.name || 'Service tank'; if (!x.dims) delete x.dims; return x; }).filter(function (x) { return x.cap > 0; });
      var res = se.apply(this, arguments);
      var open = (document.getElementById('m-edit') || { classList: { contains: function () { return false; } } }).classList.contains('on');
      if (tanks && !open) {
        var v = twVesselById(vid);
        if (v && JSON.stringify(v.serviceTanks || []) !== JSON.stringify(tanks)) { v.serviceTanks = tanks; saveDB(); try { renderVessels(); } catch (e) {} }
      }
      return res;
    };
  }
})();

/* 2b. Specifications tab: show the tanks with a gauge of the latest closing figure */
function twLatestFuel(vid) {
  var best = null;
  Object.keys(DB.hsd || {}).forEach(function (k) {
    var e = DB.hsd[k]; if (!e || e.vessel !== vid || !e.date) return;
    var trips = (Array.isArray(e.trips) ? e.trips : Object.values(e.trips || {})).filter(Boolean); if (!trips.length) return;
    var t0 = trips[0].hsd || {}, tl = trips[trips.length - 1].hsd || {};
    var date = e.date;
    if (!best || date > best.date) best = { date: date, open: parseFloat(t0.open), close: parseFloat(tl.close), key: date + '_' + vid };
  });
  if (best) { var p = (DB.tankLevels || {})[best.key] || {}; best.perOpen = p.open; best.perClose = p.close; }
  return best;
}
window.twLatestFuel = twLatestFuel;
(function () {
  if (typeof renderVessels !== 'function') return;
  var o = renderVessels;
  renderVessels = window.renderVessels = function () {
    var r = o.apply(this, arguments);
    (DB.vessels || []).forEach(function (v) {
      var p = v && document.getElementById('vt-specs-' + v.id); if (!p || p.querySelector('.tw-svt-view')) return;
      var t = twSvcTanks(v), f = twLatestFuel(v.id);
      var h = '<div class="tw-svt-view" style="margin-top:6px"><div style="font-size:10px;font-weight:800;color:var(--accent);text-transform:uppercase;letter-spacing:.7px;margin-bottom:6px">⛽ Service tanks</div>';
      if (!t.length) h += '<div style="font-size:12px;color:var(--t3)">Not entered yet — add them in ✏️ Edit details (most vessels: 2 tanks, a few: 1).</div>';
      else h += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px">' + t.map(function (x) { return '<div style="background:var(--s2);border-radius:8px;padding:7px 10px"><div style="font-size:10px;color:var(--t3)">' + twEsc(x.name) + '</div><div style="font-size:12.5px;font-weight:700">' + twL(x.cap) + ' L</div></div>'; }).join('')
        + '<div style="background:var(--s2);border-radius:8px;padding:7px 10px"><div style="font-size:10px;color:var(--t3)">Total</div><div style="font-size:12.5px;font-weight:700">' + twL(twTankCap(v)) + ' L</div></div></div>'
        + (f ? '<div style="font-size:11.5px;color:var(--t3)">Fuel log of ' + fmtDate(f.date) + '</div>' + twGaugeSet(v, isNaN(f.open) ? null : f.open, isNaN(f.close) ? null : f.close, f.perOpen, f.perClose) : '');
      p.insertAdjacentHTML('beforeend', h + '</div>');
    });
    return r;
  };
})();

/* 2c. daily fuel log form: per-tank readings (optional) + live gauges */
(function () {
  function vOf() { var s = document.getElementById('te-vessel'); return s ? twVesselById(s.value) : null; }
  function per(kind) {
    var t = twSvcTanks(vOf());
    return [].map.call(document.querySelectorAll('#tw-eng .tw-tk-' + kind), function (i, j) {
      var raw = i.value.trim().toLowerCase(); if (raw === '') return null;
      var m = raw.match(/^([\d.]+)\s*(cm|m)$/), tk = t[j];
      var hint = i.parentNode.parentNode.querySelector('.tw-tk-hint');
      if (m && tk && tk.dims) { var l = TWTank.litresAt(tk.dims, parseFloat(m[1]) / (m[2] === 'cm' ? 100 : 1)); if (hint) hint.textContent = l == null ? raw + ' is higher than the tank' : raw + ' sounding ≈ ' + twL(l) + ' L'; return l == null ? null : Math.round(l); }
      if (m && hint) hint.textContent = 'add the tank dimensions to convert soundings';
      return parseFloat(raw);
    });
  }
  function build() {
    var m = document.getElementById('tw-eng'); if (!m) return;
    var host = document.getElementById('tw-eng-gauges');
    if (!host) { var chk = document.getElementById('te-checks'); if (!chk) return; chk.insertAdjacentHTML('beforebegin', '<div id="tw-eng-tanks"></div><div id="tw-eng-gauges"></div>'); host = document.getElementById('tw-eng-gauges'); }
    var v = vOf(), t = twSvcTanks(v), box = document.getElementById('tw-eng-tanks');
    var sig = (v ? v.id : '') + ':' + t.length;
    if (box.getAttribute('data-sig') !== sig) {
      box.setAttribute('data-sig', sig);
      var key = (document.getElementById('te-date') || {}).value + '_' + (v ? v.id : ''), saved = (DB.tankLevels || {})[key] || {};
      box.innerHTML = t.length >= 1 ? '<div class="tal-sec">🛢️ Reading in each service tank (optional — litres)</div><div style="display:grid;grid-template-columns:repeat(' + t.length + ',1fr);gap:8px">'
        + t.map(function (x, i) { return '<div><div style="font-size:11.5px;font-weight:700;margin-bottom:3px">' + twEsc(x.name) + ' <span style="color:var(--t3);font-weight:500">(' + twL(x.cap) + ' L)</span></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:4px"><input class="fi tw-tk-o" inputmode="decimal" placeholder="Opening" value="' + (saved.open && saved.open[i] != null ? saved.open[i] : '') + '"><input class="fi tw-tk-c" inputmode="decimal" placeholder="Closing" value="' + (saved.close && saved.close[i] != null ? saved.close[i] : '') + '"></div><div class="tw-tk-hint" style="font-size:10.5px;color:#1877f2;min-height:13px"></div></div>'; }).join('')
        + '</div><div style="font-size:11px;color:var(--t3);margin-top:3px">Type litres, or a sounding like <b>45cm</b> (converted using the tank dimensions). If every tank\'s opening is filled, the total opening balance is filled in for you. Empty tanks are estimated by capacity.</div>' : '';
    }
    var op = per('o');
    if (t.length >= 1 && op.length && op.every(function (x) { return x != null && !isNaN(x); })) {
      var o = document.getElementById('te-open'), sum = op.reduce(function (s, x) { return s + x; }, 0);
      if (o && String(parseFloat(o.value)) !== String(sum)) { o.value = sum; try { twEngCalc(); } catch (e) {} return; }
    }
    var E = null; try { E = twEngRead(); } catch (e) {}
    host.innerHTML = v ? twGaugeSet(v, E ? E.open : null, E ? E.close : null, per('o'), per('c')) : '';
  }
  if (typeof twEngCalc === 'function') {
    var c = twEngCalc;
    twEngCalc = window.twEngCalc = function () { var r = c.apply(this, arguments); try { build(); } catch (e) { console.warn('gauges', e); } return r; };
    window.twEngCalc = twEngCalc;
  }
  if (typeof twEngSave === 'function') {
    var s = twEngSave;
    twEngSave = window.twEngSave = function () {
      var v = vOf(), d = (document.getElementById('te-date') || {}).value, po = per('o'), pc = per('c');
      var r = s.apply(this, arguments);
      if (v && d && (po.some(function (x) { return x != null; }) || pc.some(function (x) { return x != null; }))) {
        DB.tankLevels = DB.tankLevels || {};
        DB.tankLevels[d + '_' + v.id] = { open: po, close: pc, at: Date.now(), by: window.CU ? CU.name : '' };
        try { saveDB(); } catch (e) {}
      }
      return r;
    };
  }
})();

/* 2d. HSD Balance page: gauges for the latest log */
(function () {
  var o = window.renderHSDBalance; if (typeof o !== 'function') return;
  window.renderHSDBalance = function () {
    var r = o.apply(this, arguments);
    var cont = document.getElementById('hsd-balance-content'); if (!cont) return r;
    var cards = [].slice.call(cont.querySelectorAll(':scope > .data-card'));
    (DB.vessels || []).filter(Boolean).forEach(function (v) {
      var card = cards.filter(function (c) { var h = c.querySelector(':scope > div:first-child > div:first-child > div:first-child'); return h && h.textContent.trim() === String(v.name || '').trim(); })[0];
      if (!card || card.querySelector('.tw-gauges, .tw-gauge-note')) return;
      var f = twLatestFuel(v.id), pad = card.children[1]; if (!pad) return;
      var h = f ? '<div style="font-size:11.5px;color:var(--t3)">⛽ Service tanks — fuel log of ' + fmtDate(f.date) + '</div>' + twGaugeSet(v, isNaN(f.open) ? null : f.open, isNaN(f.close) ? null : f.close, f.perOpen, f.perClose) : '';
      if (!twTankCap(v)) h = '<div class="tw-gauge-note">' + twGaugeSet(v, null, null) + '</div>';
      pad.insertAdjacentHTML('afterbegin', h);
      /* the old single bar is replaced by the gauges once tanks are known */
      if (twTankCap(v)) [].slice.call(pad.children).forEach(function (d, j, all) {
        if (/^Tank level/.test(d.textContent.trim()) && d.tagName === 'DIV' && d.children.length === 2) { var a1 = all[j + 1], a2 = all[j + 2]; d.remove(); if (a1) a1.remove(); if (a2 && !a2.textContent.trim() || a2 && /^\d+%$/.test(a2.textContent.trim())) a2.remove(); }
      });
    });
    return r;
  };
  try { eval('renderHSDBalance = window.renderHSDBalance'); } catch (e) {}
})();
