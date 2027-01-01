/* ═══════════════════════════════════════════════════════════════════════
   9.65 — ⚙️ Engines & Spares book
   Arranged ENGINE MODEL first:
     model (Cummins KTA19-M3: specs, manual, agent)
       ├─ installed in: BURAQ 12 Port / Stbd, BURAQ 2 Port / Stbd, QASWA Port …
       └─ parts — entered once, fit every boat with that model
            per-boat exception: "different part on QASWA" / "not fitted on BURAQ 2"
   One search box: "qaswa gasket" → QASWA's engine parts with QASWA's
   exceptions applied; "3075xxx" → every boat it fits + stock.
   📋 Request → Material Request filled in. 📤 Share → WhatsApp text.
   🛠 Breakdown log: what failed, parts used (stock goes down), mechanic,
   cost, hours off-hire; "parts used most" shows what to keep in stock.
   Old "Filters & Parts" entries show in search and can be imported.
   Data: DB.engModels, DB.engParts, DB.engBreakdowns.  Page: engine-book.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var PAGE = 'engine-book';
  var KINDS = ['Main engine', 'Generator (D.G)', 'Gearbox', 'Pump', 'Compressor', 'Steering', 'Winch', 'Other'];
  var KSYN = { 'Main engine': 'me m/e main engine propulsion', 'Generator (D.G)': 'dg d.g generator genset aux auxiliary alternator', Gearbox: 'gearbox gear box reduction', Pump: 'pump', Compressor: 'compressor air', Steering: 'steering', Winch: 'winch towing', Other: '' };
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function fd(d) { try { return d ? fmtDate(d) : '—'; } catch (e) { return d || '—'; } }
  function vn(id) { try { return vname(id); } catch (e) { return id || '—'; } }
  function todayS() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function uidX() { return typeof uid === 'function' ? uid() : '_' + Math.random().toString(36).slice(2, 9); }
  function num(x) { var v = parseFloat(x); return isNaN(v) ? 0 : v; }
  function boss() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin')); }
  function R() { if (boss()) return { v: 1, a: 1, e: 1, d: 1, u: 1, f: 1 }; return (typeof twAccRights === 'function' && twAccRights(PAGE)) || {}; }
  function arr(k) { if (!Array.isArray(DB[k])) DB[k] = (DB[k] && typeof DB[k] === 'object' ? Object.keys(DB[k]).map(function (q) { return DB[k][q]; }).filter(Boolean) : []); /* 9.99.76: convert, never wipe */ return DB[k]; }
  function models() { return arr('engModels').filter(Boolean); }
  function parts() { return arr('engParts').filter(Boolean); }
  function bds() { return arr('engBreakdowns').filter(Boolean); }
  function model(id) { return models().filter(function (m) { return m.id === id; })[0]; }
  function part(id) { return parts().filter(function (p) { return p.id === id; })[0]; }
  function vessels() { return (DB.vessels || []).filter(Boolean); }
  function mname(m) { return m ? [m.make, m.model].filter(Boolean).join(' ') || m.kind || 'Machine' : '—'; }
  function low(s) { return String(s || '').toLowerCase(); }
  function nz(s) { return low(s).replace(/[^a-z0-9]+/g, ' ').trim(); }
  function save(msg) { saveDB(); if (msg) try { audit(msg, 'var(--accent)'); } catch (e) {} }
  function overlay(id, w, html, z) {
    var o = $i(id); if (o) o.remove();
    o = document.createElement('div'); o.id = id; o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:' + (z || 9600) + ';padding:10px';
    o.innerHTML = '<div class="modal" style="max-width:' + w + 'px;width:100%;max-height:93vh;overflow:auto;background:var(--s1,#fff);border-radius:16px;padding:18px">' + html + '</div>';
    document.body.appendChild(o); return o;
  }
  function close(id) { var o = $i(id); if (o) o.remove(); }
  function fg(lab, inner, wide) { return '<div class="fg" style="margin:0' + (wide ? ';grid-column:1/-1' : '') + '"><label class="fl">' + lab + '</label>' + inner + '</div>'; }
  function inp(id, v, ph, type) { return '<input class="fi" id="' + id + '"' + (type ? ' type="' + type + '"' : '') + ' value="' + E(v == null ? '' : v) + '"' + (ph ? ' placeholder="' + E(ph) + '"' : '') + '>'; }
  function gv(id) { var e = $i(id); return e ? String(e.value || '').trim() : ''; }
  var GRID = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px';
  /* files: list + add button; returns {html, bind(onChange)} */
  function filesBox(key, files, folder) {
    var st = { files: (files || []).slice(), busy: 0 };
    function draw() {
      var b = $i(key); if (!b) return;
      b.innerHTML = st.files.map(function (f, i) { var img = /^image|\.(jpe?g|png|webp|gif)(\?|$)/i.test((f.type || '') + ' ' + f.url); return '<span style="display:inline-flex;align-items:center;gap:4px;border:1px solid var(--b1);border-radius:8px;padding:3px 6px;margin:2px;font-size:12px">' + (img ? '<img src="' + E(f.url) + '" style="width:34px;height:34px;object-fit:cover;border-radius:4px">' : '📄') + '<a href="#" data-o="' + i + '">' + E(String(f.name || 'file').slice(0, 22)) + '</a><a href="#" data-x="' + i + '" style="color:var(--err)">✕</a></span>'; }).join('')
        + '<label class="btn btn-outline btn-sm" style="cursor:pointer;margin:2px">' + (st.label || '📷 Add') + '<input type="file" multiple accept="image/*,.pdf,.heic,.heif" style="display:none"></label>' + (st.busy ? ' <span style="font-size:12px;color:var(--t3)">⏳ uploading ' + st.busy + '…</span>' : '');
      [].forEach.call(b.querySelectorAll('[data-x]'), function (a) { a.onclick = function (e) { e.preventDefault(); st.files.splice(+a.getAttribute('data-x'), 1); draw(); }; });
      [].forEach.call(b.querySelectorAll('[data-o]'), function (a) { a.onclick = function (e) { e.preventDefault(); var f = st.files[+a.getAttribute('data-o')]; openFile(f); }; });
      b.querySelector('input[type=file]').onchange = function () { [].slice.call(this.files).forEach(function (fl) { st.busy++; draw(); uploadAttachment(fl, folder, function (r) { st.busy--; if (r && r.url) st.files.push({ name: fl.name, url: r.url, type: fl.type || '' }); draw(); }); }); };
    }
    st.draw = draw; return st;
  }
  function openFile(f) { if (!f) return; if (typeof twViewFile === 'function') twViewFile(f.url, f.name); else window.open(f.url, '_blank'); }
  function thumb(files) { var f = (files || []).filter(function (x) { return /^image|\.(jpe?g|png|webp)(\?|$)/i.test((x.type || '') + ' ' + x.url); })[0]; return f ? '<img src="' + E(f.url) + '" style="width:54px;height:54px;object-fit:cover;border-radius:8px;cursor:pointer;flex:none" onclick="event.stopPropagation();twViewFile&&twViewFile(\'' + E(f.url) + '\',\'' + E(f.name || '') + '\')">' : '<div style="width:54px;height:54px;border-radius:8px;background:var(--s2,#f1f5f9);display:flex;align-items:center;justify-content:center;font-size:22px;flex:none">⚙️</div>'; }

  /* ───────────── part as it applies on one boat ───────────── */
  function onBoat(p, vid) {
    var x = (p.exc || {})[vid];
    if (x && x.mode === 'nf') return null;
    if (x && x.mode === 'diff') return { partNo: x.partNo || p.partNo, spec: x.spec || p.spec, note: x.note || '', diff: true };
    return { partNo: p.partNo, spec: p.spec, note: '', diff: false };
  }
  function installsOf(m) { return (m.installs || []).filter(Boolean); }
  function fitsText(p) {
    var m = model(p.modelId); if (!m) return '';
    var byV = {}; installsOf(m).forEach(function (i) { if (!onBoat(p, i.vessel)) return; (byV[i.vessel] = byV[i.vessel] || []).push(i.pos || ''); });
    return Object.keys(byV).map(function (v) { var x = (p.exc || {})[v]; return vn(v) + (byV[v].filter(Boolean).length ? ' (' + byV[v].filter(Boolean).join(', ') + ')' : '') + (x && x.mode === 'diff' ? ' ⚠️' : ''); }).join(' · ');
  }
  function lastHM(vid) {
    var best = null;
    Object.keys(DB.hsd || {}).forEach(function (k) { var d = DB.hsd[k]; if (!d || d.vessel !== vid) return; (d.trips || []).forEach(function (t) { ((t && t.me && t.me.periods) || []).forEach(function (p) { if (p.he != null && (!best || d.date >= best.date)) best = { date: d.date, v: p.he }; }); }); });
    return best;
  }

  /* ───────────── search ───────────── */
  function vesselsIn(q) {
    var s = ' ' + nz(q) + ' ', hit = [];
    vessels().slice().sort(function (a, b) { return nz(b.name).length - nz(a.name).length; }).forEach(function (v) {
      var n = nz(v.name).replace(/^(m t|mt|m v|tug)\s+/, ''); if (!n) return;
      var re = new RegExp('(^|\\s)(m t\\s+|mt\\s+)?' + n.replace(/\s+/g, '\\s+') + '(\\s|$)');
      if (re.test(s)) { hit.push(v.id); s = s.replace(re, ' '); }
    });
    return { ids: hit, rest: s.trim() };
  }
  function search(q) {
    var vv = vesselsIn(q), toks = vv.rest.split(/\s+/).filter(Boolean), out = [];
    var match = function (hay) { hay = ' ' + nz(hay) + ' '; return toks.every(function (t) { return hay.indexOf(t) >= 0 || hay.replace(/\s/g, '').indexOf(t) >= 0; }); };
    parts().forEach(function (p) {
      var m = model(p.modelId); if (!m) return;
      var base = [p.name, p.partNo, p.aka, p.spec, p.notes, m.make, m.model, m.kind, KSYN[m.kind] || ''].join(' ');
      var ex = Object.keys(p.exc || {}).map(function (k) { return (p.exc[k].partNo || '') + ' ' + (p.exc[k].spec || ''); }).join(' ');
      if (vv.ids.length) {
        vv.ids.forEach(function (vid) {
          var ins = installsOf(m).filter(function (i) { return i.vessel === vid; }); if (!ins.length) return;
          var eff = onBoat(p, vid); if (!eff) return;
          if (!toks.length || match(base + ' ' + eff.partNo + ' ' + eff.spec + ' ' + ins.map(function (i) { return i.pos + ' ' + i.serial; }).join(' '))) out.push({ p: p, m: m, vid: vid, eff: eff, ins: ins });
        });
      } else if (toks.length && match(base + ' ' + ex + ' ' + installsOf(m).map(function (i) { return vn(i.vessel) + ' ' + i.pos + ' ' + i.serial; }).join(' '))) out.push({ p: p, m: m, eff: { partNo: p.partNo, spec: p.spec } });
    });
    var mods = models().filter(function (m) {
      var ins = installsOf(m).filter(function (i) { return !vv.ids.length || vv.ids.indexOf(i.vessel) >= 0; });
      if (vv.ids.length && !ins.length) return false;
      return !toks.length ? vv.ids.length : match([m.make, m.model, m.kind, KSYN[m.kind] || '', (m.specs || {}).other, ins.map(function (i) { return vn(i.vessel) + ' ' + i.pos + ' ' + i.serial; }).join(' ')].join(' '));
    });
    var old = (DB.partSpecs || []).filter(function (p) { return p && !p.engImported && (!vv.ids.length || vv.ids.indexOf(p.vessel) >= 0) && (toks.length || vv.ids.length) && match([p.equipment, p.part, p.partNo, p.make, p.model, p.spec, p.size, p.rem].join(' ')); });
    return { parts: out.slice(0, 80), models: mods.slice(0, 20), old: old.slice(0, 30), vids: vv.ids };
  }

  window.__twEBSearch = search;
  /* ───────────── page ───────────── */
  var ST = { tab: 'search', q: '', boat: '', bdV: '' };
  window.twEBSet = function (k, v) { ST[k] = v; twRenderEngBook(); };
  window.twRenderEngBook = function () {
    var host = $i('p-' + PAGE); if (!host) return; var r = R();
    if (!r.v && !r.a) { host.innerHTML = '<div class="data-card" style="padding:24px">🔒 No access to Engines & Spares.</div>'; return; }
    var tabs = [['search', '🔍 Find a part'], ['models', '⚙️ Engines & machines'], ['boat', '🚢 By boat'], ['bd', '🛠 Breakdowns']];
    host.innerHTML = '<div class="page-hdr" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px"><div><div class="page-hdr-title">⚙️ Engines & Spares</div><div style="font-size:12px;color:var(--t3)">Engine models, which boats have them, their parts and part numbers</div></div>'
      + '<div style="margin-left:auto;display:flex;gap:6px;flex-wrap:wrap">' + (r.a ? '<button class="btn btn-primary" onclick="twEBModel()">＋ Engine / machine</button><button class="btn btn-outline" onclick="twEBPart()">＋ Part</button><button class="btn btn-outline" onclick="twEBBreak()">🛠 Breakdown</button>' : '') + (boss() && (DB.partSpecs || []).some(function (p) { return p && !p.engImported; }) ? '<button class="btn btn-ghost" onclick="twEBImport()">⤵ Import Filters & Parts</button>' : '') + '</div></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">' + tabs.map(function (t) { return '<button class="btn btn-sm tw-ro-ok ' + (ST.tab === t[0] ? 'btn-primary' : 'btn-outline') + '" onclick="twEBSet(\'tab\',\'' + t[0] + '\')">' + t[1] + '</button>'; }).join('') + '</div><div id="eb-body"></div>';
    var b = $i('eb-body');
    if (ST.tab === 'search') drawSearch(b); else if (ST.tab === 'models') drawModels(b); else if (ST.tab === 'boat') drawBoat(b); else drawBD(b);
  };
  function drawSearch(b) {
    b.innerHTML = '<div class="data-card" style="padding:12px;margin-bottom:10px"><input class="fi" id="eb-q" data-nocaps autocomplete="off" style="font-size:17px;padding:12px" placeholder="🔍 e.g.  qaswa gasket  ·  buraq 12 dg fuel filter  ·  3075xxx" value="' + E(ST.q) + '"><div style="font-size:11.5px;color:var(--t3);margin-top:5px">Type the boat and the part the mechanic asked for. Part numbers, other names and specs are searched too. 🎤 Voice typing on the phone keyboard works.</div></div><div id="eb-res"></div>';
    var q = $i('eb-q'), t; q.oninput = function () { clearTimeout(t); t = setTimeout(function () { ST.q = q.value; drawRes(); }, 180); };
    var q0 = q.value; setTimeout(function () { try { if (q.value !== q0 || document.activeElement === q) return; q.focus(); var l = q.value.length; q.setSelectionRange(l, l); } catch (e) {} }, 30);
    drawRes();
  }
  function partCard(x) {
    var p = x.p, m = x.m, eff = x.eff, r = R();
    var stock = p.stock != null && p.stock !== '' ? num(p.stock) : null, low_ = stock != null && p.minStock && stock < num(p.minStock);
    return '<div class="data-card" style="padding:10px 12px;margin-bottom:8px;display:flex;gap:10px;align-items:flex-start">' + thumb(p.files)
      + '<div style="flex:1;min-width:0"><div style="font-weight:800;font-size:15px">' + E(p.name) + (p.aka ? ' <span style="font-weight:400;font-size:12px;color:var(--t3)">(' + E(p.aka) + ')</span>' : '') + '</div>'
      + '<div style="font-size:13.5px;margin-top:2px">P/N <b style="font-family:var(--fm)">' + E(eff.partNo || '—') + '</b>' + (eff.spec ? ' · ' + E(eff.spec) : '') + (p.qty ? ' · ' + E(p.qty) + ' per engine' : '') + '</div>'
      + (eff.diff ? '<div style="font-size:12.5px;color:#b45309;font-weight:700">⚠️ Different on ' + E(vn(x.vid)) + (eff.note ? ': ' + E(eff.note) : '') + ' (others use ' + E(p.partNo || '—') + ')</div>' : '')
      + '<div style="font-size:12px;color:var(--t3);margin-top:2px">⚙️ ' + E(m.kind || '') + ' · ' + E(mname(m)) + (x.vid ? ' · 🚢 ' + E(vn(x.vid)) + ' ' + E(x.ins.map(function (i) { return i.pos; }).filter(Boolean).join(', ')) : '') + '</div>'
      + '<div style="font-size:12px;margin-top:2px">Fits: ' + E(fitsText(p) || '—') + '</div>'
      + '<div style="font-size:12px;margin-top:2px">' + (stock != null ? '<span class="chip ' + (low_ ? 'chip-err' : stock > 0 ? 'chip-ok' : 'chip-warn') + '" style="font-size:10px">In store: ' + stock + (p.unit ? ' ' + E(p.unit) : '') + (low_ ? ' — below ' + E(p.minStock) : '') + '</span> ' : '') + (p.supplier ? '🏪 ' + E(p.supplier) : '') + (p.price && R().f !== 0 ? ' · ₹' + num(p.price).toLocaleString('en-IN') + (p.priceDate ? ' (' + fd(p.priceDate) + ')' : '') : '') + '</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button class="btn btn-primary btn-sm" onclick="twEBRequest(\'' + p.id + '\',\'' + (x.vid || '') + '\')">📋 Request</button><button class="btn btn-outline btn-sm" onclick="twEBShare(\'' + p.id + '\',\'' + (x.vid || '') + '\')">📤 Share</button><button class="btn btn-ghost btn-sm tw-ro-ok" onclick="twEBModelView(\'' + m.id + '\')">⚙️ Engine</button>' + (r.e ? '<button class="btn btn-ghost btn-sm" onclick="twEBPart(\'' + p.id + '\')">✏️</button>' : '') + '</div></div></div>';
  }
  function drawRes() {
    var box = $i('eb-res'); if (!box) return;
    if (!ST.q.trim()) {
      var lowS = parts().filter(function (p) { return p.minStock && p.stock !== '' && p.stock != null && num(p.stock) < num(p.minStock); });
      box.innerHTML = '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-bottom:10px">' + [['⚙️ Engine / machine models', models().length], ['🚢 Machines installed', models().reduce(function (s, m) { return s + installsOf(m).length; }, 0)], ['🔩 Parts', parts().length], ['🛠 Open breakdowns', bds().filter(function (x) { return x.status !== 'Fixed'; }).length]].map(function (k) { return '<div class="data-card" style="padding:10px 12px"><div style="font-size:11px;color:var(--t3)">' + k[0] + '</div><div style="font-size:20px;font-weight:800">' + k[1] + '</div></div>'; }).join('') + '</div>'
        + (lowS.length ? '<div class="data-card" style="padding:10px 12px;border-left:4px solid var(--err)"><b>🔻 Below minimum stock (' + lowS.length + ')</b>' + lowS.slice(0, 15).map(function (p) { return '<div style="font-size:13px;margin-top:3px">' + E(p.name) + ' — ' + E(p.partNo || '') + ' · ' + E(mname(model(p.modelId))) + ': <b>' + num(p.stock) + '</b> / min ' + E(p.minStock) + '</div>'; }).join('') + '</div>' : '')
        + (!models().length ? '<div class="data-card" style="padding:18px;margin-top:10px">Start with <b>＋ Engine / machine</b>: one entry per model (e.g. Cummins KTA19-M3), then tick the boats it is installed in. A photo of the nameplate is enough to start.</div>' : '');
      return;
    }
    var r = search(ST.q);
    box.innerHTML = (r.vids.length ? '<div style="font-size:12.5px;margin-bottom:6px">🚢 Showing parts for <b>' + r.vids.map(vn).map(E).join(', ') + '</b> — that boat\'s own differences already applied.</div>' : '')
      + (r.parts.length ? r.parts.map(partCard).join('') : '<div class="data-card" style="padding:14px;color:var(--t3)">No part found' + (R().a ? ' — <a href="#" onclick="event.preventDefault();twEBPart()">add it</a> so the next person finds it.' : '.') + '</div>')
      + (r.models.length ? '<div style="font-weight:800;margin:12px 0 6px">⚙️ Engines / machines</div>' + r.models.map(function (m) { return '<div class="data-card" style="padding:8px 12px;margin-bottom:6px;cursor:pointer" onclick="twEBModelView(\'' + m.id + '\')"><b>' + E(mname(m)) + '</b> <span style="font-size:12px;color:var(--t3)">' + E(m.kind || '') + ' · ' + installsOf(m).map(function (i) { return vn(i.vessel) + (i.pos ? ' ' + i.pos : ''); }).map(E).join(', ') + '</span></div>'; }).join('') : '')
      + (r.old.length ? '<div style="font-weight:800;margin:12px 0 6px">🗂 From the old Filters & Parts list</div>' + r.old.map(function (p) { return '<div class="data-card" style="padding:8px 12px;margin-bottom:6px;font-size:13px"><b>' + E(p.part || p.equipment) + '</b> ' + (p.partNo ? 'P/N <b>' + E(p.partNo) + '</b> ' : '') + E([p.spec, p.size].filter(Boolean).join(' ')) + '<div style="font-size:12px;color:var(--t3)">' + E(vn(p.vessel)) + ' · ' + E(p.equipment || '') + ' ' + E([p.make, p.model].filter(Boolean).join(' ')) + '</div>' + (typeof twPartRequest === 'function' ? '<button class="btn btn-outline btn-sm" style="margin-top:4px" onclick="twPartRequest(\'' + p.id + '\')">📋 Request</button>' : '') + '</div>'; }).join('') : '');
  }
  function drawModels(b) {
    var r = R(), L = models().slice().sort(function (a, c) { return (KINDS.indexOf(a.kind) - KINDS.indexOf(c.kind)) || mname(a).localeCompare(mname(c)); });
    b.innerHTML = L.length ? L.map(function (m) {
      var pc = parts().filter(function (p) { return p.modelId === m.id; }).length, ins = installsOf(m);
      return '<div class="data-card" style="padding:10px 12px;margin-bottom:8px;display:flex;gap:10px;cursor:pointer" onclick="twEBModelView(\'' + m.id + '\')">' + thumb(m.files) + '<div style="flex:1"><div style="font-weight:800;font-size:15px">' + E(mname(m)) + ' <span class="chip chip-accent" style="font-size:10px">' + E(m.kind || '') + '</span></div>'
        + '<div style="font-size:12.5px;color:var(--t3)">' + E([m.specs && m.specs.power, m.specs && m.specs.rpm ? m.specs.rpm + ' rpm' : '', m.specs && m.specs.cyl ? m.specs.cyl + ' cyl' : ''].filter(Boolean).join(' · ')) + '</div>'
        + '<div style="font-size:13px;margin-top:3px">🚢 ' + (ins.length ? ins.map(function (i) { return '<b>' + E(vn(i.vessel)) + '</b>' + (i.pos ? ' ' + E(i.pos) : ''); }).join(' · ') : '<span style="color:var(--t3)">not linked to any boat yet</span>') + '</div><div style="font-size:12px;margin-top:2px">🔩 ' + pc + ' part(s)</div></div></div>';
    }).join('') : '<div class="data-card" style="padding:18px;color:var(--t3)">No engines or machines yet.' + (r.a ? ' Press ＋ Engine / machine.' : '') + '</div>';
  }
  function drawBoat(b) {
    var vs = vessels(); if (!ST.boat && vs[0]) ST.boat = vs[0].id;
    var ins = []; models().forEach(function (m) { installsOf(m).forEach(function (i) { if (i.vessel === ST.boat) ins.push({ m: m, i: i }); }); });
    var hm = lastHM(ST.boat);
    b.innerHTML = '<div class="fg" style="max-width:280px"><label class="fl">Boat</label><select class="fi" onchange="twEBSet(\'boat\',this.value)">' + vs.map(function (v) { return '<option value="' + E(v.id) + '"' + (v.id === ST.boat ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select></div>'
      + (hm ? '<div style="font-size:12.5px;margin-bottom:8px">🕒 Last M/E hour-meter reading: <b>' + E(hm.v) + '</b> (' + fd(hm.date) + ', from the engine log)</div>' : '')
      + (ins.length ? ins.sort(function (a, c) { return KINDS.indexOf(a.m.kind) - KINDS.indexOf(c.m.kind); }).map(function (x) {
          var pl = parts().filter(function (p) { return p.modelId === x.m.id; }).map(function (p) { return { p: p, eff: onBoat(p, ST.boat) }; }).filter(function (y) { return y.eff; });
          return '<div class="data-card" style="padding:10px 12px;margin-bottom:8px"><div style="display:flex;gap:10px;align-items:center">' + thumb(x.i.files && x.i.files.length ? x.i.files : x.m.files) + '<div style="flex:1"><div style="font-weight:800">' + E(x.i.pos || x.m.kind) + ' — ' + E(mname(x.m)) + '</div><div style="font-size:12px;color:var(--t3)">' + E(x.m.kind || '') + (x.i.serial ? ' · S/No ' + E(x.i.serial) : '') + (x.i.note ? ' · ' + E(x.i.note) : '') + '</div></div><button class="btn btn-ghost btn-sm tw-ro-ok" onclick="twEBModelView(\'' + x.m.id + '\')">Open</button></div>'
            + (pl.length ? '<table style="width:100%;border-collapse:collapse;font-size:12.5px;margin-top:6px">' + pl.map(function (y) { return '<tr style="border-top:1px solid var(--b1)"><td style="padding:5px">' + E(y.p.name) + '</td><td style="padding:5px;font-family:var(--fm)">' + E(y.eff.partNo || '') + (y.eff.diff ? ' ⚠️' : '') + '</td><td style="padding:5px">' + E(y.eff.spec || '') + '</td><td style="padding:5px;text-align:right"><button class="btn btn-ghost btn-sm" onclick="twEBRequest(\'' + y.p.id + '\',\'' + ST.boat + '\')">📋</button></td></tr>'; }).join('') + '</table>' : '<div style="font-size:12px;color:var(--t3);margin-top:4px">No parts entered for this model yet.</div>') + '</div>';
        }).join('') : '<div class="data-card" style="padding:18px;color:var(--t3)">No engines or machines linked to this boat yet. Open an engine model and add this boat under "Installed in".</div>');
  }
  function drawBD(b) {
    var r = R(), L = bds().filter(function (x) { return !ST.bdV || x.vessel === ST.bdV; }).sort(function (a, c) { return String(c.date).localeCompare(String(a.date)); });
    var used = {}; L.forEach(function (x) { (x.parts || []).forEach(function (u) { var k = u.pid || u.name; used[k] = used[k] || { name: u.name, partNo: u.partNo, n: 0, q: 0 }; used[k].n++; used[k].q += num(u.qty); }); });
    var top = Object.keys(used).map(function (k) { return used[k]; }).sort(function (a, c) { return c.n - a.n; }).slice(0, 8);
    var down = L.reduce(function (s, x) { return s + num(x.downHrs); }, 0), cost = L.reduce(function (s, x) { return s + num(x.cost); }, 0);
    b.innerHTML = '<div style="display:flex;gap:6px;align-items:end;flex-wrap:wrap;margin-bottom:8px"><div class="fg" style="margin:0"><label class="fl">Boat</label><select class="fi" onchange="twEBSet(\'bdV\',this.value)"><option value="">All boats</option>' + vessels().map(function (v) { return '<option value="' + E(v.id) + '"' + (v.id === ST.bdV ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select></div><button class="btn btn-outline btn-sm" onclick="twEBBdExcel()">📥 Excel</button></div>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-bottom:8px">' + [['Breakdowns', L.length], ['Still open', L.filter(function (x) { return x.status !== 'Fixed'; }).length], ['Hours off-hire', Math.round(down * 10) / 10], ['Cost', '₹' + Math.round(cost).toLocaleString('en-IN')]].map(function (k) { return '<div class="data-card" style="padding:10px 12px"><div style="font-size:11px;color:var(--t3)">' + k[0] + '</div><div style="font-size:18px;font-weight:800">' + k[1] + '</div></div>'; }).join('') + '</div>'
      + (top.length ? '<div class="data-card" style="padding:10px 12px;margin-bottom:8px"><b>🔁 Parts used most — keep these in stock</b>' + top.map(function (t) { return '<div style="font-size:13px;margin-top:3px">' + E(t.name) + (t.partNo ? ' <span style="font-family:var(--fm)">' + E(t.partNo) + '</span>' : '') + ' — used in ' + t.n + ' breakdown(s), ' + t.q + ' pcs</div>'; }).join('') + '</div>' : '')
      + (L.length ? L.map(function (x) {
          var m = model(x.modelId), ins = m && installsOf(m).filter(function (i) { return i.id === x.installId; })[0];
          return '<div class="data-card" style="padding:10px 12px;margin-bottom:8px;border-left:4px solid ' + (x.status === 'Fixed' ? 'var(--ok)' : 'var(--err)') + '"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><div><b>' + fd(x.date) + ' · ' + E(vn(x.vessel)) + '</b> — ' + E(ins ? ins.pos || '' : '') + ' ' + E(m ? mname(m) : x.machine || '') + '</div><div><span class="chip ' + (x.status === 'Fixed' ? 'chip-ok' : 'chip-err') + '" style="font-size:10px">' + E(x.status || 'Open') + (x.fixedOn ? ' ' + fd(x.fixedOn) : '') + '</span></div></div>'
            + '<div style="font-size:13.5px;margin-top:3px">' + E(x.what) + '</div>'
            + ((x.parts || []).length ? '<div style="font-size:12.5px;margin-top:3px">🔩 ' + x.parts.map(function (u) { return E(u.name) + (u.partNo ? ' (' + E(u.partNo) + ')' : '') + ' × ' + E(u.qty); }).join(', ') + '</div>' : '')
            + '<div style="font-size:12px;color:var(--t3);margin-top:3px">' + [x.mechanic ? '👨‍🔧 ' + E(x.mechanic) : '', x.downHrs ? '⏱ ' + E(x.downHrs) + ' h off-hire' : '', x.cost ? '₹' + num(x.cost).toLocaleString('en-IN') : '', x.rem ? E(x.rem) : ''].filter(Boolean).join(' · ') + '</div>'
            + '<div style="margin-top:4px">' + ((x.files || []).length ? '<button class="btn btn-ghost btn-sm tw-ro-ok" onclick="twEBBdFile(\'' + x.id + '\')">📎 ' + x.files.length + '</button>' : '') + (r.e || r.a ? '<button class="btn btn-ghost btn-sm" onclick="twEBBreak(\'' + x.id + '\')">✏️ Edit</button>' : '') + (r.d ? '<button class="btn btn-ghost btn-sm" style="color:var(--err)" onclick="twEBDel(\'engBreakdowns\',\'' + x.id + '\')">🗑</button>' : '') + '</div></div>';
        }).join('') : '<div class="data-card" style="padding:18px;color:var(--t3)">No breakdowns recorded.</div>');
  }

  /* ───────────── engine model: view + edit ───────────── */
  window.twEBModelView = function (id) {
    var m = model(id); if (!m) return; var r = R(), sp = m.specs || {};
    var pl = parts().filter(function (p) { return p.modelId === id; }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); }), ins = installsOf(m);
    overlay('tw-ebm', 820, '<div style="display:flex;gap:12px;align-items:flex-start">' + thumb(m.files) + '<div style="flex:1"><div style="font-size:19px;font-weight:800">' + E(mname(m)) + '</div><div style="font-size:12.5px;color:var(--t3)">' + E(m.kind || '') + '</div>'
      + '<div style="font-size:13px;margin-top:4px">' + [['Power', sp.power], ['RPM', sp.rpm], ['Cylinders', sp.cyl], ['Other', sp.other]].filter(function (k) { return k[1]; }).map(function (k) { return k[0] + ': <b>' + E(k[1]) + '</b>'; }).join(' · ') + '</div>'
      + (m.agent ? '<div style="font-size:13px;margin-top:2px">🧑‍🔧 Service agent: <b>' + E(m.agent) + '</b>' + (m.agentPhone ? ' <a href="tel:' + E(m.agentPhone) + '">📞 ' + E(m.agentPhone) + '</a>' : '') + '</div>' : '')
      + (m.notes ? '<div style="font-size:12.5px;margin-top:2px">' + E(m.notes) + '</div>' : '')
      + ((m.files || []).length ? '<div style="margin-top:4px">' + m.files.map(function (f, i) { return '<a href="#" style="font-size:12.5px;margin-right:8px" onclick="event.preventDefault();twEBOpenF(\'' + id + '\',' + i + ')">📄 ' + E(f.name) + '</a>'; }).join('') + '</div>' : '') + '</div>'
      + '<div style="display:flex;gap:6px">' + (r.e ? '<button class="btn btn-outline btn-sm" onclick="twEBModel(\'' + id + '\')">✏️ Edit</button>' : '') + (r.d ? '<button class="btn btn-ghost btn-sm" style="color:var(--err)" onclick="twEBDel(\'engModels\',\'' + id + '\')">🗑</button>' : '') + '<button class="btn btn-ghost btn-sm" onclick="document.getElementById(\'tw-ebm\').remove()">✕</button></div></div>'
      + '<div class="tal-sec" style="margin-top:12px">🚢 Installed in (' + ins.length + ')</div>'
      + (ins.length ? '<table style="width:100%;border-collapse:collapse;font-size:13px">' + ins.map(function (i) { var hm = /main/i.test(m.kind) ? lastHM(i.vessel) : null; return '<tr style="border-top:1px solid var(--b1)"><td style="padding:6px"><b>' + E(vn(i.vessel)) + '</b></td><td style="padding:6px">' + E(i.pos || '') + '</td><td style="padding:6px;font-family:var(--fm)">' + (i.serial ? 'S/No ' + E(i.serial) : '') + '</td><td style="padding:6px;font-size:12px;color:var(--t3)">' + E(i.note || '') + (hm ? ' 🕒 HM ' + E(hm.v) : '') + '</td><td style="padding:6px">' + ((i.files || []).length ? '<a href="#" onclick="event.preventDefault();twViewFile&&twViewFile(\'' + E(i.files[0].url) + '\',\'nameplate\')">📷</a>' : '') + '</td></tr>'; }).join('') + '</table>' : '<div style="font-size:12.5px;color:var(--t3)">Not linked to any boat — press ✏️ Edit.</div>')
      + '<div class="tal-sec" style="margin-top:12px;display:flex;justify-content:space-between;align-items:center">🔩 Parts (' + pl.length + ')' + (r.a ? '<button class="btn btn-primary btn-sm" onclick="twEBPart(null,\'' + id + '\')">＋ Part</button>' : '') + '</div>'
      + (pl.length ? '<div style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:12.5px"><tr style="color:var(--t3);font-size:10.5px;text-transform:uppercase"><th style="text-align:left;padding:5px">Part</th><th style="text-align:left;padding:5px">P/N</th><th style="text-align:left;padding:5px">Spec</th><th style="text-align:left;padding:5px">Differences</th><th style="text-align:right;padding:5px">Store</th><th></th></tr>'
        + pl.map(function (p) { var ex = Object.keys(p.exc || {}).filter(function (v) { return p.exc[v] && p.exc[v].mode; }).map(function (v) { var x = p.exc[v]; return x.mode === 'nf' ? '❌ not on ' + vn(v) : '⚠️ ' + vn(v) + ': ' + (x.partNo || '') + (x.note ? ' (' + x.note + ')' : ''); }); return '<tr style="border-top:1px solid var(--b1)"><td style="padding:5px"><b>' + E(p.name) + '</b>' + (p.aka ? '<div style="font-size:11px;color:var(--t3)">' + E(p.aka) + '</div>' : '') + '</td><td style="padding:5px;font-family:var(--fm)">' + E(p.partNo || '') + '</td><td style="padding:5px">' + E(p.spec || '') + '</td><td style="padding:5px;font-size:12px">' + (ex.length ? ex.map(E).join('<br>') : '<span style="color:var(--t3)">same on all</span>') + '</td><td style="padding:5px;text-align:right">' + (p.stock !== '' && p.stock != null ? E(p.stock) : '') + '</td><td style="padding:5px;white-space:nowrap"><button class="btn btn-ghost btn-sm" onclick="twEBRequest(\'' + p.id + '\')">📋</button>' + (r.e ? '<button class="btn btn-ghost btn-sm" onclick="twEBPart(\'' + p.id + '\')">✏️</button>' : '') + '</td></tr>'; }).join('') + '</table></div>' : '<div style="font-size:12.5px;color:var(--t3)">No parts yet.</div>'), 9600);
  };
  window.twEBOpenF = function (id, i) { var m = model(id); if (m) openFile((m.files || [])[i]); };
  window.twEBModel = function (id) {
    var r = R(), m = id ? model(id) : null; if (m ? !r.e : !r.a) { uiAlert('No permission.'); return; }
    m = m || { kind: 'Main engine', specs: {}, installs: [], files: [] };
    var ins = installsOf(m).map(function (i) { return Object.assign({}, i); }), sp = m.specs || {};
    var mf = filesBox('ebm-files', m.files, 'engines/models');
    var o = overlay('tw-ebme', 760, '<div style="font-size:18px;font-weight:800;margin-bottom:10px">⚙️ ' + (id ? 'Edit' : 'New') + ' engine / machine model</div>'
      + '<div style="' + GRID + '">' + fg('Type', '<select class="fi" id="ebm-kind">' + KINDS.map(function (k) { return '<option' + (k === m.kind ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select>') + fg('Make *', inp('ebm-make', m.make, 'Cummins / Caterpillar / Yanmar')) + fg('Model *', inp('ebm-model', m.model, 'KTA19-M3'))
      + fg('Power', inp('ebm-power', sp.power, '500 HP / 373 kW')) + fg('RPM', inp('ebm-rpm', sp.rpm, '1800')) + fg('Cylinders', inp('ebm-cyl', sp.cyl, '6'))
      + fg('Other specs', inp('ebm-other', sp.other, 'Oil 38 L · coolant 60 L · firing order …'), 1) + fg('Service agent', inp('ebm-agent', m.agent)) + fg('Agent phone', inp('ebm-ph', m.agentPhone, '', 'tel')) + fg('Notes', inp('ebm-notes', m.notes), 1) + '</div>'
      + '<div class="fg" style="margin-top:8px"><label class="fl">Manual / parts book / photos</label><div id="ebm-files"></div></div>'
      + '<div class="tal-sec" style="margin-top:10px">🚢 Installed in</div><div id="ebm-ins"></div><button class="btn btn-ghost btn-sm" id="ebm-addins">＋ Add a boat</button>'
      + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-ebme\').remove()">Cancel</button><button class="btn btn-primary" id="ebm-save">💾 Save</button></div>', 9700);
    mf.draw();
    var boxes = {};
    function drawIns() {
      var h = $i('ebm-ins');
      h.innerHTML = ins.map(function (i, k) { return '<div style="display:grid;grid-template-columns:1.2fr 1fr 1fr 1.2fr auto;gap:6px;align-items:center;margin-bottom:6px" data-k="' + k + '"><select class="fi ei-v">' + vessels().map(function (v) { return '<option value="' + E(v.id) + '"' + (v.id === i.vessel ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select><input class="fi ei-p" list="ebm-pos" value="' + E(i.pos || '') + '" placeholder="Port M/E"><input class="fi ei-s" value="' + E(i.serial || '') + '" placeholder="Serial no."><input class="fi ei-n" value="' + E(i.note || '') + '" placeholder="note (modified pump …)"><button class="btn btn-ghost btn-sm ei-x" style="color:var(--err)">✕</button><div style="grid-column:1/-1" id="ebi-' + E(i.id) + '"></div></div>'; }).join('')
        + '<datalist id="ebm-pos">' + ['Port M/E', 'Stbd M/E', 'Centre M/E', 'Port D.G', 'Stbd D.G', 'Emergency D.G', 'Port gearbox', 'Stbd gearbox', 'Fire pump', 'Bilge pump', 'Air compressor'].map(function (p) { return '<option value="' + p + '">'; }).join('') + '</datalist>';
      ins.forEach(function (i) { var fb = boxes[i.id] || (boxes[i.id] = filesBox('ebi-' + i.id, i.files, 'engines/nameplates')); fb.label = '📷 Nameplate photo'; fb.draw(); });
      [].forEach.call(h.querySelectorAll('.ei-x'), function (b) { b.onclick = function () { readIns(); ins.splice(+b.closest('[data-k]').getAttribute('data-k'), 1); drawIns(); }; });
    }
    function readIns() { [].forEach.call($i('ebm-ins').querySelectorAll('[data-k]'), function (row) { var i = ins[+row.getAttribute('data-k')]; if (!i) return; i.vessel = row.querySelector('.ei-v').value; i.pos = row.querySelector('.ei-p').value.trim(); i.serial = row.querySelector('.ei-s').value.trim(); i.note = row.querySelector('.ei-n').value.trim(); i.files = (boxes[i.id] && boxes[i.id].files) || i.files || []; }); }
    drawIns();
    $i('ebm-addins').onclick = function () { readIns(); ins.push({ id: uidX(), vessel: (vessels()[0] || {}).id, pos: '', serial: '', note: '', files: [] }); drawIns(); };
    $i('ebm-save').onclick = function () {
      readIns(); if (mf.busy || Object.keys(boxes).some(function (k) { return boxes[k].busy; })) { toast('⏳ Wait for the upload'); return; }
      var x = { kind: gv('ebm-kind'), make: gv('ebm-make'), model: gv('ebm-model'), specs: { power: gv('ebm-power'), rpm: gv('ebm-rpm'), cyl: gv('ebm-cyl'), other: gv('ebm-other') }, agent: gv('ebm-agent'), agentPhone: gv('ebm-ph'), notes: gv('ebm-notes'), files: mf.files, installs: ins };
      if (!x.make && !x.model) { uiAlert('Enter the make and model (as on the nameplate).'); return; }
      var dup = models().filter(function (y) { return y.id !== id && nz(mname(y)) === nz(mname(x)) && y.kind === x.kind; })[0];
      if (dup && !confirm(mname(x) + ' already exists. Save a second one anyway?\n(Better: open the existing one and add this boat under "Installed in".)')) return;
      if (id) { Object.assign(model(id), x, { upd: Date.now(), updBy: CU ? CU.name : '' }); } else { x = meta(Object.assign({ id: uidX() }, x)); arr('engModels').push(x); id = x.id; }
      save('Engine / machine ' + (m.id ? 'updated' : 'added') + ': ' + mname(x) + ' — ' + ins.map(function (i) { return vn(i.vessel) + ' ' + i.pos; }).join(', '));
      close('tw-ebme'); toast('✅ Saved', 'var(--ok)'); twRenderEngBook(); if ($i('tw-ebm')) twEBModelView(id);
    };
  };

  /* ───────────── part edit, with per-boat differences ───────────── */
  window.twEBPart = function (id, modelId) {
    var r = R(), p = id ? part(id) : null; if (p ? !r.e : !r.a) { uiAlert('No permission.'); return; }
    if (!models().length) { uiAlert('Add the engine / machine model first.'); return; }
    p = p || { modelId: modelId || (models()[0] || {}).id, exc: {}, files: [] };
    var exc = JSON.parse(JSON.stringify(p.exc || {})), pf = filesBox('ebp-files', p.files, 'engines/parts');
    var o = overlay('tw-ebp', 720, '<div style="font-size:18px;font-weight:800;margin-bottom:10px">🔩 ' + (id ? 'Edit part' : 'New part') + '</div>'
      + '<div style="' + GRID + '">' + fg('Engine / machine *', '<select class="fi" id="ebp-m">' + models().map(function (m) { return '<option value="' + E(m.id) + '"' + (m.id === p.modelId ? ' selected' : '') + '>' + E(mname(m)) + ' — ' + E(m.kind) + '</option>'; }).join('') + '</select>', 1)
      + fg('Part name *', inp('ebp-name', p.name, 'Rocker cover gasket')) + fg('Part no.', inp('ebp-no', p.partNo, '3075xxx')) + fg('Other names the crew use', inp('ebp-aka', p.aka, 'tappet cover packing'))
      + fg('Size / spec', inp('ebp-spec', p.spec, '6PK1590 / 3/4" BSP')) + fg('Qty fitted per engine', inp('ebp-qty', p.qty, '6')) + fg('Unit', inp('ebp-unit', p.unit || 'NOS'))
      + fg('In store now', inp('ebp-stock', p.stock, '', 'number')) + fg('Keep at least', inp('ebp-min', p.minStock, '', 'number')) + fg('Supplier', inp('ebp-sup', p.supplier))
      + fg('Last price ₹', inp('ebp-price', p.price, '', 'number')) + fg('Price date', inp('ebp-pd', p.priceDate, '', 'date')) + fg('Notes', inp('ebp-notes', p.notes), 1) + '</div>'
      + '<div class="fg" style="margin-top:8px"><label class="fl">Photos (new part, old part, box label)</label><div id="ebp-files"></div></div>'
      + '<div class="tal-sec" style="margin-top:10px">🚢 Same on every boat? Mark only the ones that are different</div><div id="ebp-exc"></div>'
      + '<div style="display:flex;justify-content:space-between;gap:8px;margin-top:14px">' + (id && r.d ? '<button class="btn btn-ghost" style="color:var(--err)" onclick="twEBDel(\'engParts\',\'' + id + '\')">🗑 Delete</button>' : '<span></span>') + '<div style="display:flex;gap:8px"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-ebp\').remove()">Cancel</button><button class="btn btn-primary" id="ebp-save">💾 Save</button></div></div>', 9800);
    pf.draw();
    function drawExc() {
      var m = model(gv('ebp-m')), seen = {}, rows = [];
      installsOf(m || {}).forEach(function (i) { if (seen[i.vessel]) return; seen[i.vessel] = 1; rows.push(i.vessel); });
      $i('ebp-exc').innerHTML = rows.length ? rows.map(function (v) { var x = exc[v] || {}; return '<div style="display:grid;grid-template-columns:1fr 1.1fr 1fr 1.2fr;gap:6px;align-items:center;margin-bottom:6px" data-v="' + E(v) + '"><b style="font-size:13px">' + E(vn(v)) + '</b><select class="fi ex-m"><option value="">✅ Same part</option><option value="diff"' + (x.mode === 'diff' ? ' selected' : '') + '>⚠️ Different part</option><option value="nf"' + (x.mode === 'nf' ? ' selected' : '') + '>❌ Not fitted</option></select><input class="fi ex-n" placeholder="its part no." value="' + E(x.partNo || '') + '"' + (x.mode === 'diff' ? '' : ' style="visibility:hidden"') + '><input class="fi ex-t" placeholder="why / spec" value="' + E(x.note || '') + '"' + (x.mode ? '' : ' style="visibility:hidden"') + '></div>'; }).join('') + '<div style="font-size:11.5px;color:var(--t3)">A part only on one boat: mark the other boats "Not fitted".</div>' : '<div style="font-size:12.5px;color:var(--t3)">This model is not linked to any boat yet.</div>';
      [].forEach.call($i('ebp-exc').querySelectorAll('.ex-m'), function (s) { s.onchange = function () { var row = s.closest('[data-v]'); row.querySelector('.ex-n').style.visibility = s.value === 'diff' ? 'visible' : 'hidden'; row.querySelector('.ex-t').style.visibility = s.value ? 'visible' : 'hidden'; }; });
    }
    function readExc() { var out = {}; [].forEach.call($i('ebp-exc').querySelectorAll('[data-v]'), function (row) { var md = row.querySelector('.ex-m').value; if (md) out[row.getAttribute('data-v')] = { mode: md, partNo: md === 'diff' ? row.querySelector('.ex-n').value.trim() : '', note: row.querySelector('.ex-t').value.trim() }; }); return out; }
    drawExc(); $i('ebp-m').onchange = function () { exc = readExc(); drawExc(); };
    $i('ebp-save').onclick = function () {
      if (pf.busy) { toast('⏳ Wait for the upload'); return; }
      var x = { modelId: gv('ebp-m'), name: gv('ebp-name'), partNo: gv('ebp-no'), aka: gv('ebp-aka'), spec: gv('ebp-spec'), qty: gv('ebp-qty'), unit: gv('ebp-unit'), stock: gv('ebp-stock'), minStock: gv('ebp-min'), supplier: gv('ebp-sup'), price: gv('ebp-price'), priceDate: gv('ebp-pd'), notes: gv('ebp-notes'), files: pf.files, exc: readExc() };
      if (!x.name) { uiAlert('Enter the part name.'); return; }
      var dup = parts().filter(function (y) { return y.id !== id && y.modelId === x.modelId && ((x.partNo && nz(y.partNo) === nz(x.partNo)) || nz(y.name) === nz(x.name)); })[0];
      if (dup && !confirm('"' + dup.name + '" (' + (dup.partNo || 'no P/N') + ') is already in this engine. Save another?')) return;
      if (id) Object.assign(part(id), x, { upd: Date.now(), updBy: CU ? CU.name : '' }); else arr('engParts').push(meta(Object.assign({ id: uidX() }, x)));
      save('Engine part ' + (id ? 'updated' : 'added') + ': ' + x.name + ' ' + x.partNo + ' — ' + mname(model(x.modelId)));
      close('tw-ebp'); toast('✅ Saved', 'var(--ok)'); twRenderEngBook(); if ($i('tw-ebm')) twEBModelView(x.modelId);
    };
  };

  /* ───────────── request / share ───────────── */
  function pickBoat(p, vid, then) {
    var m = model(p.modelId), vs = []; installsOf(m || {}).forEach(function (i) { if (vs.indexOf(i.vessel) < 0 && onBoat(p, i.vessel)) vs.push(i.vessel); });
    if (vid || vs.length === 1) return then(vid || vs[0]);
    var o = overlay('tw-ebpick', 360, '<div style="font-weight:800;margin-bottom:8px">For which boat?</div>' + (vs.length ? vs : vessels().map(function (v) { return v.id; })).map(function (v) { return '<button class="btn btn-outline" style="width:100%;margin-bottom:6px" data-v="' + E(v) + '">' + E(vn(v)) + '</button>'; }).join('') + '<button class="btn btn-ghost" style="width:100%" onclick="document.getElementById(\'tw-ebpick\').remove()">Cancel</button>', 9900);
    [].forEach.call(o.querySelectorAll('[data-v]'), function (b) { b.onclick = function () { o.remove(); then(b.getAttribute('data-v')); }; });
  }
  window.twEBRequest = function (pid, vid) {
    var p = part(pid); if (!p) return;
    if (!boss() && !(typeof twAccRights === 'function' && (twAccRights('mat-request') || {}).a)) { uiAlert('You do not have "Add" on Material Requests. Ask the Master to allow it.'); return; }
    pickBoat(p, vid, function (v) {
      var eff = onBoat(p, v) || { partNo: p.partNo, spec: p.spec }, m = model(p.modelId), pos = installsOf(m).filter(function (i) { return i.vessel === v; }).map(function (i) { return i.pos; }).filter(Boolean).join(' / ');
      var qty = window.prompt(p.name + (eff.partNo ? ' — P/N ' + eff.partNo : '') + '\nfor ' + vn(v) + ' ' + pos + ' (' + mname(m) + ')' + (p.stock !== '' && p.stock != null ? '\nIn store: ' + p.stock : '') + '\n\nQuantity needed:', '1'); if (qty == null) return;
      var urg = confirm('Is it URGENT (breakdown)?\nOK = Urgent · Cancel = Normal') ? 'Urgent' : 'Normal';
      var item = [p.name, eff.partNo ? '(P/N ' + eff.partNo + ')' : '', eff.spec || '', '— ' + mname(m) + (pos ? ' ' + pos : '')].filter(Boolean).join(' ').toUpperCase();
      var ref = typeof reqRefNum === 'function' ? reqRefNum() : 'REQ-' + String(arr('requests').length + 1).padStart(3, '0');
      arr('requests').push(meta({ id: uidX(), ref: ref, date: todayS(), vessel: v, item: item, qty: num(qty) || 1, unit: p.unit || 'NOS', urg: urg, status: 'Pending', partno: eff.partNo || '', engPartId: p.id, photoUrl: ((p.files || [])[0] || {}).url || '', rem: 'From Engines & Spares' + (eff.diff ? ' (boat-specific part)' : ''), reqby: CU ? CU.name : '', _by: CU ? CU.name : '', _ts: new Date().toLocaleString('en-IN') }));
      save('Material request ' + ref + ' raised: ' + item + ' × ' + qty + ' for ' + vn(v));
      if (typeof pushNotification === 'function') try { pushNotification('📦 ' + ref + ': ' + item + ' × ' + qty + ' for ' + vn(v) + (urg === 'Urgent' ? ' — URGENT' : ''), urg === 'Urgent' ? 'warn' : 'info', 'admins'); } catch (e) {}
      toast('📋 Request ' + ref + ' raised', 'var(--ok)');
    });
  };
  window.twEBShare = function (pid, vid) {
    var p = part(pid); if (!p) return;
    pickBoat(p, vid, function (v) {
      var eff = onBoat(p, v) || p, m = model(p.modelId), pos = installsOf(m).filter(function (i) { return i.vessel === v; }).map(function (i) { return (i.pos || '') + (i.serial ? ' S/No ' + i.serial : ''); }).join(', ');
      var t = '*' + p.name + '*' + (eff.partNo ? '\nPart no: ' + eff.partNo : '') + (eff.spec ? '\nSpec: ' + eff.spec : '') + '\nEngine: ' + mname(m) + ' (' + (m.kind || '') + ')' + (m.specs && m.specs.power ? ', ' + m.specs.power : '') + '\nBoat: ' + vn(v) + (pos ? ' — ' + pos : '') + (p.qty ? '\nQty per engine: ' + p.qty : '') + (((p.files || [])[0] || {}).url ? '\nPhoto: ' + p.files[0].url : '');
      if (navigator.share) navigator.share({ text: t }).catch(function () {});
      else window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank');
    });
  };

  /* ───────────── breakdown log ───────────── */
  window.twEBBreak = function (id) {
    var r = R(), x = id ? bds().filter(function (b) { return b.id === id; })[0] : null; if (x ? !(r.e || r.a) : !r.a) { uiAlert('No permission.'); return; }
    x = x || { date: todayS(), vessel: (vessels()[0] || {}).id, status: 'Open', parts: [], files: [] };
    var used = (x.parts || []).map(function (u) { return Object.assign({}, u); }), bf = filesBox('ebb-files', x.files, 'engines/breakdowns');
    var o = overlay('tw-ebb', 720, '<div style="font-size:18px;font-weight:800;margin-bottom:10px">🛠 ' + (id ? 'Edit breakdown' : 'Breakdown') + '</div>'
      + '<div style="' + GRID + '">' + fg('Date *', inp('ebb-date', x.date, '', 'date')) + fg('Boat *', '<select class="fi" id="ebb-v">' + vessels().map(function (v) { return '<option value="' + E(v.id) + '"' + (v.id === x.vessel ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select>') + fg('Machine', '<select class="fi" id="ebb-i"></select>')
      + fg('What failed / what was done *', '<textarea class="fi" id="ebb-what" rows="2">' + E(x.what || '') + '</textarea>', 1)
      + fg('Mechanic', inp('ebb-mech', x.mechanic)) + fg('Hours off-hire', inp('ebb-down', x.downHrs, '', 'number')) + fg('Cost ₹', inp('ebb-cost', x.cost, '', 'number'))
      + fg('Status', '<select class="fi" id="ebb-st"><option' + (x.status !== 'Fixed' ? ' selected' : '') + '>Open</option><option' + (x.status === 'Fixed' ? ' selected' : '') + '>Fixed</option></select>') + fg('Fixed on', inp('ebb-fx', x.fixedOn, '', 'date')) + fg('Remarks', inp('ebb-rem', x.rem)) + '</div>'
      + '<div class="tal-sec" style="margin-top:10px">🔩 Parts used</div><div id="ebb-parts"></div><div style="display:flex;gap:6px;align-items:center"><select class="fi" id="ebb-padd" style="max-width:340px"></select><button class="btn btn-ghost btn-sm" id="ebb-pbtn">＋ Add</button></div>'
      + (id ? '' : '<label style="display:flex;gap:6px;align-items:center;font-size:13px;margin-top:6px"><input type="checkbox" id="ebb-deduct" checked> Take the parts used off the store stock</label>')
      + '<div class="fg" style="margin-top:8px"><label class="fl">Photos / reports</label><div id="ebb-files"></div></div>'
      + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-ebb\').remove()">Cancel</button><button class="btn btn-primary" id="ebb-save">💾 Save</button></div>', 9800);
    bf.draw();
    function insOn(v) { var L = []; models().forEach(function (m) { installsOf(m).forEach(function (i) { if (i.vessel === v) L.push({ m: m, i: i }); }); }); return L; }
    function fillI() {
      var v = gv('ebb-v'), L = insOn(v);
      $i('ebb-i').innerHTML = '<option value="">— other / not listed —</option>' + L.map(function (y) { return '<option value="' + E(y.i.id) + '"' + (y.i.id === x.installId ? ' selected' : '') + '>' + E((y.i.pos ? y.i.pos + ' — ' : '') + mname(y.m)) + '</option>'; }).join('');
      fillP();
    }
    function fillP() {
      var v = gv('ebb-v'), iid = gv('ebb-i'), L = insOn(v).filter(function (y) { return !iid || y.i.id === iid; }), mids = L.map(function (y) { return y.m.id; });
      $i('ebb-padd').innerHTML = '<option value="">Pick a part…</option>' + parts().filter(function (p) { return mids.indexOf(p.modelId) >= 0 && onBoat(p, v); }).map(function (p) { var e = onBoat(p, v); return '<option value="' + E(p.id) + '">' + E(p.name + (e.partNo ? ' — ' + e.partNo : '')) + '</option>'; }).join('') + '<option value="__free">✍️ Type a part not in the list…</option>';
    }
    function drawU() { $i('ebb-parts').innerHTML = used.map(function (u, k) { return '<div style="display:flex;gap:6px;align-items:center;margin-bottom:4px;font-size:13px"><span style="flex:1">' + E(u.name) + (u.partNo ? ' <span style="font-family:var(--fm)">' + E(u.partNo) + '</span>' : '') + '</span><input class="fi" style="width:80px" type="number" step="any" data-q="' + k + '" value="' + E(u.qty) + '"><button class="btn btn-ghost btn-sm" style="color:var(--err)" data-x="' + k + '">✕</button></div>'; }).join(''); [].forEach.call($i('ebb-parts').querySelectorAll('[data-x]'), function (b) { b.onclick = function () { used.splice(+b.getAttribute('data-x'), 1); drawU(); }; }); [].forEach.call($i('ebb-parts').querySelectorAll('[data-q]'), function (q) { q.oninput = function () { used[+q.getAttribute('data-q')].qty = num(q.value); }; }); }
    fillI(); drawU(); $i('ebb-v').onchange = fillI; $i('ebb-i').onchange = fillP;
    $i('ebb-pbtn').onclick = function () {
      var pid = gv('ebb-padd'); if (!pid) return;
      if (pid === '__free') { var nm = window.prompt('Part name and number:'); if (nm) used.push({ name: nm, partNo: '', qty: 1 }); }
      else { var p = part(pid), e = onBoat(p, gv('ebb-v')) || p; used.push({ pid: pid, name: p.name, partNo: e.partNo || '', qty: 1 }); }
      drawU();
    };
    $i('ebb-save').onclick = function () {
      if (bf.busy) { toast('⏳ Wait for the upload'); return; }
      var ins = null, mod = null; models().forEach(function (m) { installsOf(m).forEach(function (i) { if (i.id === gv('ebb-i')) { ins = i; mod = m; } }); });
      var y = { date: gv('ebb-date'), vessel: gv('ebb-v'), installId: ins ? ins.id : '', modelId: mod ? mod.id : '', machine: ins ? (ins.pos || '') + ' ' + mname(mod) : '', what: gv('ebb-what'), mechanic: gv('ebb-mech'), downHrs: num(gv('ebb-down')) || '', cost: num(gv('ebb-cost')) || '', status: gv('ebb-st'), fixedOn: gv('ebb-fx'), rem: gv('ebb-rem'), parts: used, files: bf.files };
      if (!y.date || !y.what) { uiAlert('Enter the date and what failed.'); return; }
      if (y.status === 'Fixed' && !y.fixedOn) y.fixedOn = todayS();
      if (!id && $i('ebb-deduct') && $i('ebb-deduct').checked) used.forEach(function (u) { var p = u.pid && part(u.pid); if (p && p.stock !== '' && p.stock != null) p.stock = String(Math.max(0, num(p.stock) - num(u.qty))); });
      if (id) Object.assign(bds().filter(function (b) { return b.id === id; })[0], y, { upd: Date.now(), updBy: CU ? CU.name : '' }); else arr('engBreakdowns').push(meta(Object.assign({ id: uidX(), by: CU ? CU.name : '' }, y)));
      save('Breakdown ' + (id ? 'updated' : 'recorded') + ': ' + vn(y.vessel) + ' ' + y.machine + ' — ' + y.what.slice(0, 80));
      close('tw-ebb'); toast('✅ Saved', 'var(--ok)'); ST.tab = 'bd'; twRenderEngBook();
    };
  };
  window.twEBBdFile = function (id) { var x = bds().filter(function (b) { return b.id === id; })[0]; if (x && x.files && x.files[0]) openFile(x.files[0]); };
  window.twEBBdExcel = function () {
    if (typeof XLSX === 'undefined') { uiAlert('Excel tool not loaded yet'); return; }
    if (typeof canExportData === 'function' && !boss() && !canExportData()) { uiAlert('Excel export is not allowed for your login.'); return; }
    var L = bds().filter(function (x) { return !ST.bdV || x.vessel === ST.bdV; });
    var rows = [['Date', 'Boat', 'Machine', 'What failed', 'Parts used', 'Mechanic', 'Hours off-hire', 'Cost', 'Status', 'Fixed on', 'Remarks']].concat(L.map(function (x) { return [x.date, vn(x.vessel), x.machine || '', x.what, (x.parts || []).map(function (u) { return u.name + (u.partNo ? ' ' + u.partNo : '') + ' x' + u.qty; }).join('; '), x.mechanic || '', num(x.downHrs), num(x.cost), x.status || '', x.fixedOn || '', x.rem || '']; }));
    var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Breakdowns'); XLSX.writeFile(wb, 'TugWatch_Breakdowns.xlsx');
  };

  /* ───────────── delete ───────────── */
  window.twEBDel = function (col, id) {
    if (!R().d) return; var L = arr(col), i = L.findIndex(function (x) { return x && x.id === id; }); if (i < 0) return;
    var x = L[i], label = col === 'engModels' ? mname(x) : col === 'engParts' ? x.name : 'Breakdown ' + x.date;
    var extra = col === 'engModels' ? parts().filter(function (p) { return p.modelId === id; }).length : 0;
    var go = function () {
      try { if (typeof recordToRecentDeletes === 'function') recordToRecentDeletes(col, x, label); } catch (e) {}
      L.splice(i, 1);
      if (extra) DB.engParts = arr('engParts').filter(function (p) { if (p && p.modelId === id) { try { recordToRecentDeletes && recordToRecentDeletes('engParts', p, p.name); } catch (e) {} return false; } return true; });
      save(label + ' deleted' + (extra ? ' with ' + extra + ' part(s)' : '')); ['tw-ebm', 'tw-ebp'].forEach(close); twRenderEngBook();
    };
    var msg = 'Delete ' + label + (extra ? ' and its ' + extra + ' part(s)' : '') + '? It can be restored from Recently deleted.';
    if (typeof uiConfirm === 'function') uiConfirm(msg, go); else if (confirm(msg)) go();
  };

  /* ───────────── import the old "Filters & Parts" list ───────────── */
  window.twEBImport = function () {
    if (!boss()) return; var L = (DB.partSpecs || []).filter(function (p) { return p && !p.engImported; }); if (!L.length) return;
    if (!confirm('Copy ' + L.length + ' entries from Filters & Parts into Engines & Spares?\n\nEntries with the same make + model become ONE engine model, with each boat added under it. The old list stays as it is.')) return;
    var made = 0, added = 0;
    function kindOf(eq) { eq = low(eq); return /gen|d\.?g|alternat|aux/.test(eq) ? 'Generator (D.G)' : /gear/.test(eq) ? 'Gearbox' : /pump/.test(eq) ? 'Pump' : /compress/.test(eq) ? 'Compressor' : /steer/.test(eq) ? 'Steering' : /winch/.test(eq) ? 'Winch' : /engine|m\/?e\b|main/.test(eq) ? 'Main engine' : 'Other'; }
    L.forEach(function (s) {
      var kind = kindOf(s.equipment), make = s.make || '', mdl = s.model || (make ? '' : s.equipment || 'Unknown');
      var m = models().filter(function (x) { return nz(x.make) === nz(make) && nz(x.model) === nz(mdl) && x.kind === kind; })[0];
      if (!m) { m = meta({ id: uidX(), kind: kind, make: make, model: mdl, specs: {}, installs: [], files: [], notes: 'Imported from Filters & Parts' }); arr('engModels').push(m); made++; }
      if (s.vessel && !installsOf(m).some(function (i) { return i.vessel === s.vessel; })) m.installs.push({ id: uidX(), vessel: s.vessel, pos: s.equipment || '', serial: '', note: '', files: [] });
      if (s.part || s.partNo) {
        var p = parts().filter(function (x) { return x.modelId === m.id && ((s.partNo && nz(x.partNo) === nz(s.partNo)) || nz(x.name) === nz(s.part)); })[0];
        if (!p) { arr('engParts').push(meta({ id: uidX(), modelId: m.id, name: s.part || s.equipment, partNo: s.partNo || '', spec: [s.spec, s.size].filter(Boolean).join(' '), qty: s.qty || '', unit: 'NOS', notes: s.rem || '', files: s.photoUrl ? [{ name: 'photo', url: s.photoUrl, type: 'image/jpeg' }] : [], exc: {} })); added++; }
        else if (s.partNo && p.partNo && nz(p.partNo) !== nz(s.partNo) && s.vessel) { p.exc = p.exc || {}; p.exc[s.vessel] = { mode: 'diff', partNo: s.partNo, note: 'from Filters & Parts' }; }
      }
      s.engImported = true;
    });
    save('Imported ' + L.length + ' Filters & Parts entries → ' + made + ' engine model(s), ' + added + ' part(s)');
    uiAlert('Done: ' + made + ' engine / machine model(s) and ' + added + ' part(s) made.\n\nPlease open each model and check the make / model, and merge any that are really the same engine.');
    ST.tab = 'models'; twRenderEngBook();
  };

  /* ───────────── nav + live refresh ───────────── */
  var pt = setInterval(function () {
    var dash = $i('p-dashboard'), after = document.querySelector('.nav-item[data-page="part-specs"]') || document.querySelector('.nav-item[data-page="spares"]') || document.querySelector('.nav-item[data-page="maintenance"]'); if (!dash || !after) return;
    if (!$i('p-' + PAGE)) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-' + PAGE; dash.parentNode.appendChild(d); }
    if (!document.querySelector('.nav-item[data-page="' + PAGE + '"]')) { var n = document.createElement('div'); n.className = 'nav-item'; n.setAttribute('data-page', PAGE); n.textContent = 'Engines & Spares'; after.parentNode.insertBefore(n, after.nextSibling); }
    try { PAGE_HOOKS[PAGE] = 'twRenderEngBook'; PAGE_TITLES[PAGE] = 'Engines & Spares'; } catch (e) {}
    clearInterval(pt);
  }, 1200);
  var sig = '';
  setInterval(function () {
    var pg = $i('p-' + PAGE); if (!pg || !pg.classList.contains('on')) return;
    if (document.querySelector('#tw-ebme,#tw-ebp,#tw-ebb') || (document.activeElement && document.activeElement.id === 'eb-q' && ST.tab !== 'search')) return;
    var s = JSON.stringify([arr('engModels').length, arr('engParts').length, arr('engBreakdowns').length, (DB.engParts || []).reduce(function (a, p) { return a + (p && p.upd || 0); }, 0), (DB.engModels || []).reduce(function (a, p) { return a + (p && p.upd || 0); }, 0)]);
    if (sig && s !== sig) { if (ST.tab === 'search') drawRes(); else twRenderEngBook(); } sig = s;
  }, 2500);
})();
