/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.29.0
   • Download ALL documents of a vessel at once as one ZIP, folders kept as folders.
     Only what the person may open goes in: restricted (🔒) folders they have no access to
     are left out and listed in a note inside the ZIP.
   • Vessel details: Drive folder link removed; dimensions in MTR;
     main engines asked as number × power per engine (+ RPM, consumption per engine) with the
     totals worked out automatically; every generator asked separately;
     sewage & bilge holding tanks; “Not on this vessel” for equipment a vessel does not have.
   ═══════════════════════════════════════════════════════════════════════ */

/* ───────────── 1. Download all documents of a vessel (ZIP) ───────────── */
function twZipSafe(s) { return String(s || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-').replace(/\s+/g, ' ').trim().slice(0, 120) || 'file'; }
function twZipMayOpenFiles() {
  if (!window.CU) return false;
  if (CU.role === 'master' || /admin/.test(CU.role)) return true;
  if (document.body.classList.contains('tw-nodocs')) return false;
  try { var r = typeof twAccRights === 'function' ? twAccRights('vault') : null; if (r && !r.f) return false; } catch (e) {}
  return true;
}
function twZipFolderPath(vid, f) {
  if (f.own && typeof twVFPath === 'function') { try { return twVFPath(f.id).map(function (x) { return twZipSafe(x.name); }).join('/'); } catch (e) {} }
  return twZipSafe(f.name);
}
function twZipBlob(src) {
  src = String(src || '');
  if (/^data:|^blob:/.test(src)) return fetch(src).then(function (r) { return r.blob(); });
  if (typeof twDocBlob === 'function') return twDocBlob(src);
  return fetch(src.split('#')[0]).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); });
}
function twZipLoadLib() {
  if (typeof JSZip !== 'undefined') return Promise.resolve();
  return new Promise(function (ok, bad) {
    var s = document.createElement('script'); s.src = 'vendor/jszip.min.js';
    s.onload = ok; s.onerror = function () { s.remove(); var c = document.createElement('script'); c.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'; c.onload = ok; c.onerror = bad; document.head.appendChild(c); };
    document.head.appendChild(s);
  });
}
/* what goes in: [{path, name, data}] + the folders left out */
function twZipPlan(vid, onlyCat) {
  var files = [], skipped = [], v = (DB.vessels || []).filter(function (x) { return x && x.id === vid; })[0];
  if (!v) return { files: files, skipped: skipped };
  var folders = typeof tvxFolders === 'function' ? tvxFolders(vid) : [];
  if (onlyCat) {
    var inside = function (f) {
      if (f.cat === onlyCat) return true;
      if (!f.own || String(onlyCat).indexOf('custom-') !== 0 || typeof twVFPath !== 'function') return false;
      return twVFPath(f.id).some(function (p) { return 'custom-' + p.id === onlyCat; });
    };
    folders = folders.filter(inside);
  }
  folders.forEach(function (f) {
    var src = twVaultSources(vid, f.cat).filter(function (s) { return s && s.data; });
    if (!src.length) return;
    var path = twZipFolderPath(vid, f);
    if (typeof twFLCanOpen === 'function' && !twFLCanOpen(vid, f.cat)) { skipped.push(path + ' (' + src.length + ' file' + (src.length > 1 ? 's' : '') + ')'); return; }
    src.forEach(function (s) { files.push({ path: path, name: s.name || 'document', data: s.data }); });
  });
  if (!onlyCat) {
    (v.drawings || []).forEach(function (d) { if (d && d.data) files.push({ path: 'Drawings (vessel card)', name: d.name || 'drawing', data: d.data }); });
    (v.customDocs || []).forEach(function (d) { if (d && d.data) files.push({ path: 'Other documents', name: d.name || d.title || 'document', data: d.data }); });
  }
  /* same name twice in one folder → number it */
  var seen = {};
  files.forEach(function (f) {
    var base = twZipSafe(f.name), key = (f.path + '/' + base).toLowerCase(), n = 1;
    while (seen[key]) { n++; base = twZipSafe(f.name).replace(/(\.[^.]+)?$/, ' (' + n + ')$1'); key = (f.path + '/' + base).toLowerCase(); }
    seen[key] = 1; f.zipName = f.path + '/' + base;
  });
  return { files: files, skipped: skipped, v: v };
}
function twZipVessel(vid, onlyCat) {
  if (!twZipMayOpenFiles()) {
    uiAlert('You do not have permission to open or download files.\n\nAsk a Master / Admin for “Open files” access in the Document Vault.');
    return;
  }
  var P = twZipPlan(vid, onlyCat), v = P.v; if (!v) { toast('Vessel not found', 'var(--err)'); return; }
  var title = v.name + (onlyCat ? ' — ' + (typeof twFLName === 'function' ? twFLName(vid, onlyCat) : onlyCat) : '');
  if (!P.files.length) {
    uiAlert(P.skipped.length ? 'All documents of ' + title + ' are in restricted folders you have no access to.\n\nOpen the folder and press “🙋 Request access”.' : 'No documents uploaded for ' + title + ' yet.');
    return;
  }
  var old = document.getElementById('tw-zip'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-zip'; m.className = 'overlay on'; m.style.zIndex = 10080;
  m.innerHTML = '<div class="modal" style="max-width:460px"><div class="modal-title">⬇ All documents — ' + twEsc(title) + '</div>'
    + '<div class="modal-sub">' + P.files.length + ' file(s) in one ZIP, folders kept as folders.</div>'
    + (P.skipped.length ? '<div style="font-size:12px;background:#fef3c7;border:1px solid #fde68a;border-radius:9px;padding:8px 10px;margin:6px 0">🔒 Left out — restricted folders you have no access to:<br><b>' + P.skipped.map(twEsc).join('<br>') + '</b></div>' : '')
    + '<div style="height:8px;background:var(--b1);border-radius:6px;overflow:hidden;margin-top:10px"><div id="tw-zip-bar" style="height:100%;width:0;background:#1877f2;transition:width .2s"></div></div>'
    + '<div id="tw-zip-st" style="font-size:12px;color:var(--t3);margin-top:6px">Starting…</div>'
    + '<div class="modal-footer"><button class="btn btn-ghost" id="tw-zip-x">Cancel</button></div></div>';
  document.body.appendChild(m);
  var stop = false, done = 0, bytes = 0, failed = [], q = P.files.slice(), mb = function (n) { return (n / 1048576).toFixed(1) + ' MB'; };
  var st = function (t) { var e = document.getElementById('tw-zip-st'); if (e) e.textContent = t; };
  var bar = function (p) { var e = document.getElementById('tw-zip-bar'); if (e) e.style.width = Math.round(p * 100) + '%'; };
  document.getElementById('tw-zip-x').onclick = function () { stop = true; m.remove(); };
  twZipLoadLib().then(function () {
    var zip = new JSZip();
    var worker = function () {
      if (stop || !q.length) return Promise.resolve();
      var f = q.shift();
      return twZipBlob(f.data).then(function (b) { zip.file(f.zipName, b, { binary: true }); bytes += b.size || 0; }, function () { failed.push(f.zipName); })
        .then(function () { done++; bar(done / P.files.length * 0.9); st('Collecting ' + done + ' of ' + P.files.length + ' · ' + mb(bytes)); return worker(); });
    };
    return Promise.all([worker(), worker(), worker(), worker()]).then(function () {
      if (stop) return;
      var note = 'TugWatch — ' + title + '\nDownloaded by ' + (CU.name || CU.username || '') + ' on ' + new Date().toLocaleString('en-GB') + '\n' + (P.files.length - failed.length) + ' file(s)\n';
      if (P.skipped.length) note += '\nLeft out (restricted folders — ask a Master / Admin for access):\n  ' + P.skipped.join('\n  ') + '\n';
      if (failed.length) note += '\nCould not be downloaded (try again later):\n  ' + failed.join('\n  ') + '\n';
      zip.file('_READ ME.txt', note);
      st('Making the ZIP…');
      /* documents are already compressed — store them as they are (much faster, same size) */
      return zip.generateAsync({ type: 'blob', compression: 'STORE', streamFiles: true }, function (md) { bar(0.9 + md.percent / 1000); }).then(function (blob) {
        if (stop) return;
        var a = document.createElement('a'), u = URL.createObjectURL(blob);
        a.href = u; a.download = twZipSafe(title) + ' documents ' + (typeof today === 'function' ? today() : new Date().toISOString().slice(0, 10)) + '.zip';
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 120000);
        bar(1); st('Done — ' + mb(blob.size) + (failed.length ? ' · ' + failed.length + ' file(s) could not be downloaded (listed in “_READ ME.txt”)' : ''));
        var x = document.getElementById('tw-zip-x'); if (x) x.textContent = 'Close';
        try { audit('Downloaded all documents (ZIP): ' + title + ' — ' + (P.files.length - failed.length) + ' file(s)' + (P.skipped.length ? ', ' + P.skipped.length + ' restricted folder(s) left out' : ''), 'var(--accent)'); } catch (e) {}
      });
    });
  }).catch(function (e) { st('Could not make the ZIP: ' + (e && e.message || e)); });
}
window.twZipVessel = twZipVessel;
(function () {
  var ov = window.downloadAllVesselDocs;
  downloadAllVesselDocs = window.downloadAllVesselDocs = function (vid) { return twZipVessel(vid); };
  var of = window.downloadAllFolderDocs;
  downloadAllFolderDocs = window.downloadAllFolderDocs = function (vid, cat) {
    if (cat === 'drawings' || cat === 'customDocs' || !cat) return of ? of.apply(this, arguments) : twZipVessel(vid);
    if (typeof twFLCanOpen === 'function' && !twFLCanOpen(vid, cat)) { if (window.twFLRequestPrompt) return twFLRequestPrompt(vid, cat); return; }
    return twZipVessel(vid, cat);
  };
})();

/* ───────────── 2. Vessel details ───────────── */
/* Drive link: gone from the forms and the vessel card */
(function () {
  try {
    if (typeof TW_VESSEL_EXTRA !== 'undefined') TW_VESSEL_EXTRA.forEach(function (g) { g[1] = g[1].filter(function (f) { return f[0] !== 'gdrive' && ['engineKw', 'engineCount', 'dgcount', 'gensetMake', 'gensetKw', 'fuelHr'].indexOf(f[0]) < 0; }); });
  } catch (e) {}
  var st = document.createElement('style');
  st.textContent = '.vacc-hdr-r a.edit-btn[target="_blank"]{display:none!important}'
    + '.tw-mach{border:1px solid var(--b2);border-radius:12px;padding:10px 12px;margin:8px 0 12px;background:var(--s2,#f8fafc)}'
    + '.tw-mach h4{margin:2px 0 8px;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.7px;color:var(--accent)}'
    + '.tw-mg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-bottom:6px;align-items:end}.tw-mg .tw-w2{grid-column:span 2}'
    + '@media(max-width:640px){.tw-mg{grid-template-columns:repeat(2,minmax(0,1fr))}}'
    + '.tw-mg .fg{margin-bottom:0}.tw-auto{background:#eef5ff!important;font-weight:700;color:#1d4ed8}'
    + '.tw-dg{border:1px dashed var(--b2);border-radius:10px;padding:8px;margin:6px 0;background:var(--bg1,#fff)}.tw-dg b{font-size:12px}'
    + '.tw-na{display:inline-flex;align-items:center;gap:4px;font-size:10.5px;font-weight:600;color:var(--t3);margin-left:8px;cursor:pointer;text-transform:none;letter-spacing:0;white-space:nowrap}'
    + '.tw-na input{accent-color:#dc2626;margin:0}.tw-na-on .tw-na{color:#dc2626}'
    + '.tw-na-off input.fi,.tw-na-off select.fi{opacity:.35;pointer-events:none}'
    + '.tw-na-off .fl:after{content:" — not on this vessel";color:#dc2626;font-weight:700}'
    + '.tw-na-fg > .tw-na{display:flex;width:fit-content;margin:0 0 6px}'
    + '@media (max-width:600px){.tw-na-off .fl:after{content:""}}';
  document.head.appendChild(st);
})();

/* main engines & generators: one block, used in both Add Vessel and Edit Vessel */
var TW_DG_MAX = 4;
function twNum(x) { var n = parseFloat(String(x == null ? '' : x).replace(/,/g, '').replace(/[^0-9.\-]/g, '')); return isNaN(n) ? 0 : n; }
function twRound(n) { return Math.round(n * 10) / 10; }
/* older records: "600BHP x 2NOS = 1200BHP", "63 KVA / Kirloskar" → the new fields */
function twMachMigrate(v) {
  if (!v) return v;
  if (!v.engineBhpEach && !v.engineKwEach) {
    var s = String(v.hp || ''), m = s.match(/(\d+(?:\.\d+)?)\s*(?:B?HP)?\s*[x×*]\s*(\d+)/i);
    if (m) { v.engineBhpEach = twNum(m[1]); v.engineCount = v.engineCount || twNum(m[2]); }
    else if (twNum(v.hp) > 0) { var c = twNum(v.engineCount) || 1; v.engineBhpEach = twRound(twNum(v.hp) / c); }
    else if (twNum(v.engineKw) > 0) { var c2 = twNum(v.engineCount) || 1; v.engineKwEach = twRound(twNum(v.engineKw) / c2); }
  }
  if (!v.engineFuelEach && twNum(v.fuelHr) > 0) v.engineFuelEach = twRound(twNum(v.fuelHr) / (twNum(v.engineCount) || 1));
  for (var i = 1; i <= TW_DG_MAX; i++) {
    if (v['dg' + i + 'Kva'] || v['dg' + i + 'Make'] || v['dg' + i + 'Kw']) continue;
    var t = String(v['dg' + i] || ''); if (!t && i === 1 && (v.gensetMake || v.gensetKw)) { v.dg1Make = v.gensetMake || ''; v.dg1Kw = v.gensetKw || ''; continue; }
    if (!t) continue;
    var k = t.match(/(\d+(?:\.\d+)?)\s*KVA/i), w = t.match(/(\d+(?:\.\d+)?)\s*KW/i);
    if (k) v['dg' + i + 'Kva'] = twNum(k[1]); else if (w) v['dg' + i + 'Kw'] = twNum(w[1]);
    v['dg' + i + 'Make'] = t.replace(/(\d+(?:\.\d+)?)\s*(KVA|KW)/i, '').replace(/^[\s\/,·-]+|[\s\/,·-]+$/g, '');
  }
  return v;
}
function twMachHtml(r) {
  r = twMachMigrate(JSON.parse(JSON.stringify(r || {})));
  var nf = r.notFitted || {};
  var e = function (k) { return twEsc(r[k] == null ? '' : String(r[k])); };
  var cnt = twNum(r.engineCount) || (r.engineBhpEach || r.engineKwEach || r.hp ? 1 : 0);
  var dgc = Math.min(TW_DG_MAX, twNum(r.dgcount));
  var opt = function (n, from, sel, word) { var o = ''; for (var i = from; i <= n; i++) o += '<option value="' + i + '"' + (i === sel ? ' selected' : '') + '>' + (i === 0 ? 'None' : i + ' ' + word + (i > 1 ? 's' : '')) + '</option>'; return o; };
  var fg = function (lbl, inner, wide) { return '<div class="fg' + (wide ? ' tw-w2' : '') + '"><label class="fl">' + lbl + '</label>' + inner + '</div>'; };
  var inp = function (id, val, ph, ro) { return '<input class="fi' + (ro ? ' tw-auto' : '') + '" id="' + id + '" value="' + val + '"' + (ph ? ' placeholder="' + ph + '"' : '') + (ro ? ' readonly tabindex="-1"' : ' inputmode="decimal"') + '>'; };
  var h = '<div class="tw-mach" id="tw-mach">'
    + '<h4>⚙️ Main engines</h4><div class="tw-mg">'
    + fg('No. of main engines', '<select class="fi" id="twm-ecount">' + opt(4, 0, cnt, 'engine') + '</select>')
    + fg('Power per engine (BHP)', inp('twm-ebhp', e('engineBhpEach'), 'e.g. 600'))
    + fg('Power per engine (kW)', inp('twm-ekw', e('engineKwEach'), 'e.g. 447'))
    + fg('At RPM', inp('twm-erpm', e('engineRpm'), 'e.g. 1800'))
    + '</div><div class="tw-mg">'
    + fg('Total power (automatic)', inp('twm-etot', '', '', true), 1)
    + fg('Consumption per engine (L/hr)', inp('twm-efuel', e('engineFuelEach'), 'e.g. 90'))
    + fg('Total consumption (automatic)', inp('twm-eftot', '', '', true))
    + '</div>'
    + '<h4 style="margin-top:10px">🔌 Generators (each one separately)</h4><div class="tw-mg">'
    + fg('No. of generators', '<select class="fi" id="twm-dgcount">' + opt(TW_DG_MAX, 0, dgc, 'generator') + '</select>') + '</div>';
  for (var i = 1; i <= TW_DG_MAX; i++) {
    var sd = r['dg' + i + 'Side'] || (i === 1 ? 'Port' : i === 2 ? 'Stbd' : '');
    h += '<div class="tw-dg" data-dg="' + i + '"' + (i > dgc ? ' style="display:none"' : '') + '><b>Generator ' + i + '</b><div class="tw-mg" style="margin-top:6px">'
      + fg('Side (as in the fuel log)', '<select class="fi" id="twm-dg' + i + '-side">' + ['Port', 'Stbd', 'Emergency', 'Harbour', 'Other'].map(function (x) { return '<option' + (x === sd ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>')
      + fg('Make / model', '<input class="fi" id="twm-dg' + i + '-make" value="' + e('dg' + i + 'Make') + '" placeholder="e.g. Kirloskar 4R1040">', 1)
      + fg('Output (KVA)', inp('twm-dg' + i + '-kva', e('dg' + i + 'Kva'), 'e.g. 63'))
      + fg('Output (kW)', inp('twm-dg' + i + '-kw', e('dg' + i + 'Kw'), 'e.g. 50'))
      + fg('At RPM', inp('twm-dg' + i + '-rpm', e('dg' + i + 'Rpm'), 'e.g. 1500'))
      + fg('Consumption (L/hr)', inp('twm-dg' + i + '-fuel', e('dg' + i + 'Fuel'), 'e.g. 12'))
      + '</div></div>';
  }
  h += '<h4 style="margin-top:10px">🛢️ Holding tanks</h4><div class="tw-mg">'
    + fg('Sewage holding tank capacity', '<input class="fi" id="twm-sewage" data-nocaps value="' + e('sewageTank') + '" placeholder="e.g. 5 m³ or 2000 L">', 1)
    + fg('Bilge holding tank capacity', '<input class="fi" id="twm-bilge" data-nocaps value="' + e('bilgeTank') + '" placeholder="e.g. 3 m³ or 1500 L">', 1)
    + '</div></div>';
  return h;
}
function twMachWire(root) {
  var $$ = function (id) { return root.querySelector('#' + id); };
  var cnt = $$('twm-ecount'), bhp = $$('twm-ebhp'), kw = $$('twm-ekw'), fuel = $$('twm-efuel');
  var calc = function () {
    var n = twNum(cnt.value), b = twNum(bhp.value), k = twNum(kw.value), f = twNum(fuel.value);
    if (!b && k) b = twRound(k * 1.341); if (!k && b) k = twRound(b * 0.7457);
    $$('twm-etot').value = n && (b || k) ? (n > 1 ? n + ' × ' + b + ' = ' : '') + twRound(n * b) + ' BHP (' + twRound(n * k) + ' kW)' : '';
    $$('twm-eftot').value = n && f ? (n > 1 ? n + ' × ' + f + ' = ' : '') + twRound(n * f) + ' L/hr' : '';
  };
  bhp.addEventListener('input', function () { kw.value = twNum(bhp.value) ? twRound(twNum(bhp.value) * 0.7457) : ''; calc(); });
  kw.addEventListener('input', function () { bhp.value = twNum(kw.value) ? twRound(twNum(kw.value) * 1.341) : ''; calc(); });
  [cnt, fuel].forEach(function (x) { x.addEventListener('input', calc); x.addEventListener('change', calc); });
  if (twNum(bhp.value) && !twNum(kw.value)) kw.value = twRound(twNum(bhp.value) * 0.7457);
  if (twNum(kw.value) && !twNum(bhp.value)) bhp.value = twRound(twNum(kw.value) * 1.341);
  calc();
  var dgc = $$('twm-dgcount');
  dgc.addEventListener('change', function () { root.querySelectorAll('.tw-dg').forEach(function (d) { d.style.display = +d.getAttribute('data-dg') <= +dgc.value ? '' : 'none'; }); });
  for (var i = 1; i <= TW_DG_MAX; i++) (function (i) {
    var kva = $$('twm-dg' + i + '-kva'), k = $$('twm-dg' + i + '-kw');
    kva.addEventListener('input', function () { k.value = twNum(kva.value) ? twRound(twNum(kva.value) * 0.8) : ''; });
    k.addEventListener('input', function () { kva.value = twNum(k.value) ? twRound(twNum(k.value) / 0.8) : ''; });
    if (twNum(kva.value) && !twNum(k.value)) k.value = twRound(twNum(kva.value) * 0.8);
    if (twNum(k.value) && !twNum(kva.value)) kva.value = twRound(twNum(k.value) / 0.8);
  })(i);
}
/* read the block → fields to store on the vessel */
function twMachRead(root) {
  var g = function (id) { var e = root.querySelector('#' + id); return e ? String(e.value || '').trim() : ''; };
  var n = twNum(g('twm-ecount')), b = twNum(g('twm-ebhp')), k = twNum(g('twm-ekw')), f = twNum(g('twm-efuel'));
  if (!b && k) b = twRound(k * 1.341); if (!k && b) k = twRound(b * 0.7457);
  var o = {
    engineCount: n || '', engineBhpEach: b || '', engineKwEach: k || '', engineRpm: g('twm-erpm'), engineFuelEach: f || '',
    hp: n && b ? twRound(n * b) : (b || ''), engineKw: n && k ? twRound(n * k) : (k || ''), fuelHr: n && f ? twRound(n * f) : (f || ''),
    dgcount: g('twm-dgcount') || '0', sewageTank: g('twm-sewage'), bilgeTank: g('twm-bilge')
  };
  var dgc = twNum(o.dgcount);
  for (var i = 1; i <= TW_DG_MAX; i++) {
    var on = i <= dgc, mk = on ? g('twm-dg' + i + '-make') : '', kva = on ? twNum(g('twm-dg' + i + '-kva')) : 0, kw = on ? twNum(g('twm-dg' + i + '-kw')) : 0, rpm = on ? g('twm-dg' + i + '-rpm') : '', fu = on ? twNum(g('twm-dg' + i + '-fuel')) : 0, sd = on ? g('twm-dg' + i + '-side') : '';
    o['dg' + i + 'Side'] = sd; o['dg' + i + 'Make'] = mk; o['dg' + i + 'Kva'] = kva || ''; o['dg' + i + 'Kw'] = kw || ''; o['dg' + i + 'Rpm'] = rpm; o['dg' + i + 'Fuel'] = fu || '';
    o['dg' + i] = on ? [kva ? kva + ' KVA' : (kw ? kw + ' kW' : ''), mk].filter(Boolean).join(' / ') : '';
    o['dg' + i + 'Spec'] = on ? [sd ? sd + ' side' : '', mk, kva ? kva + ' KVA' : '', kw ? kw + ' kW' : '', rpm ? rpm + ' RPM' : '', fu ? fu + ' L/hr' : ''].filter(Boolean).join(' · ') : '';
  }
  o.gensetMake = o.dg1Make; o.gensetKw = o.dg1Kw;
  return o;
}

/* “Not on this vessel” — [key, label in the forms, fields in the spec sheet (the first one shows the note)] */
var TW_NA_EQUIP = [
  ['fifi', /fifi|fire fighting pump|^monitors/i, ['fifiClass', 'fifiPump', 'monitors']],
  ['radar', /radar/i, ['radarMake', 'radarModel', 'radarSr']],
  ['gps', /\bgps\b/i, ['gpsMake', 'gpsModel', 'gpsSr']],
  ['ais', /\bais\b/i, ['aisMake', 'aisClass', 'aisSr']],
  ['echo', /echo sounder/i, ['echoMake', 'echoModel', 'echoSr']],
  ['vhf1', /vhf radio 1/i, ['vhf1Make']],
  ['vhf2', /vhf radio 2/i, ['vhf2Make']],
  ['epirb', /epirb/i, ['epirbMake', 'epirbModel', 'epirbSr']],
  ['sart', /\bsart\b/i, ['sartMake', 'sartModel', 'sartSr']],
  ['bowThruster', /bow thruster/i, ['bowThruster']],
  ['nozzle', /kort nozzle/i, ['nozzle']],
  ['emGen', /emergency generator/i, ['emGen']],
  ['towhook', /tow(ing)? hook/i, ['towhook']],
  ['winch', /towing winch|windlass make/i, ['winch']],
  ['windlass', /windlass motor/i, ['windlassMotor']],
  ['dispersant', /dispersant/i, ['dispersant']],
  ['boom', /boom|skimmer/i, ['boom']],
  ['shorePower', /shore power/i, ['shorePower']],
  ['solar', /^solar|^panel rating|no\. of panels|^total solar|^inverter|charge controller|^battery|no\. of batteries|^installed (on|by)/i, ['solarMake', 'solarQty', 'solarWp', 'solarKw', 'inverterMake', 'inverterSr', 'inverterKw', 'controllerMake', 'batteryType', 'batteryQty', 'batteryAh', 'solarInstalled', 'solarBy']],
  ['sewage', /sewage holding/i, ['sewageTank']],
  ['bilge', /bilge holding/i, ['bilgeTank']]
];
function twNAWire(root, r) {
  var nf = (r && r.notFitted) || {};
  TW_NA_EQUIP.forEach(function (E) {
    var fgs = [].filter.call(root.querySelectorAll('.fg'), function (fg) {
      var l = fg.querySelector(':scope > .fl, :scope > label'); if (!l || fg.closest('.tw-dg')) return false;
      if (fg.offsetParent === null && !fg.closest('#v-solar-section')) return false;
      return E[1].test(l.textContent.replace(/\s+/g, ' ').trim());
    });
    if (!fgs.length) return;
    var lbl = fgs[0].querySelector('.fl, label'), w = document.createElement('label');
    w.className = 'tw-na'; w.innerHTML = '<input type="checkbox" data-na="' + E[0] + '"' + (nf[E[0]] ? ' checked' : '') + '> Not on this vessel';
    w.addEventListener('click', function (e) { e.stopPropagation(); });
    /* 9.99.66: beside the label, not inside it — on phones the label no longer wraps to 3–4 lines */
    fgs[0].classList.add('tw-na-fg'); lbl.parentNode.insertBefore(w, lbl.nextSibling);
    var cb = w.querySelector('input');
    var apply = function () { fgs.forEach(function (fg) { fg.classList.toggle('tw-na-off', cb.checked); }); fgs[0].classList.toggle('tw-na-on', cb.checked); };
    cb.addEventListener('change', apply); apply();
  });
}
function twNARead(root, prev) {
  var out = JSON.parse(JSON.stringify(prev || {}));
  root.querySelectorAll('input[data-na]').forEach(function (cb) { if (cb.checked) out[cb.getAttribute('data-na')] = true; else delete out[cb.getAttribute('data-na')]; });
  return out;
}
function twRelabelMtr(root) {
  root.querySelectorAll('label.fl, .fl').forEach(function (l) {
    l.childNodes.forEach(function (n) { if (n.nodeType === 3 && /\(m\)/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/\(m\)/g, '(MTR)'); });
  });
}
function twHideFg(id) { var e = document.getElementById(id); var fg = e && e.closest('.fg'); if (fg) fg.style.display = 'none'; return e; }

/* Add Vessel form */
function twPrepAddVessel() {
  var m = document.getElementById('m-vessel'); if (!m) return;
  var old = m.querySelector('#tw-mach'); if (old) old.remove();
  m.querySelectorAll('.tw-na').forEach(function (x) { x.remove(); }); m.querySelectorAll('.tw-na-off,.tw-na-on,.tw-na-fg').forEach(function (x) { x.classList.remove('tw-na-off', 'tw-na-on', 'tw-na-fg'); });
  twHideFg('v-gdrive'); twHideFg('v-hp');
  var heads = [].filter.call(m.querySelectorAll('.modal > div'), function (d) { return /uppercase/.test(d.getAttribute('style') || ''); });
  var dgHead = heads.filter(function (d) { return /Diesel Generator/i.test(d.textContent); })[0];
  if (dgHead) { dgHead.style.display = 'none'; ['v-dgcount', 'v-dg1', 'v-dg2', 'v-dg3'].forEach(function (id) { var e = document.getElementById(id); var row = e && e.closest('.fr2'); if (row) row.style.display = 'none'; }); dgHead.insertAdjacentHTML('beforebegin', twMachHtml({})); }
  twRelabelMtr(m);
  var mach = m.querySelector('#tw-mach'); if (mach) twMachWire(mach);
  twNAWire(m, {});
}
(function () {
  var oo = window.openModal;
  if (typeof oo === 'function') openModal = window.openModal = function (id) {
    var r = oo.apply(this, arguments);
    if (id === 'm-vessel') { try { twPrepAddVessel(); } catch (e) { console.warn('add vessel form', e); } }
    return r;
  };
  if (typeof addVessel !== 'function') return;
  var oa = addVessel;
  addVessel = window.addVessel = function () {
    var m = document.getElementById('m-vessel'), mach = m && m.querySelector('#tw-mach'), extra = mach ? twMachRead(mach) : null, nf = m ? twNARead(m, {}) : {};
    if (extra) {
      var hp = document.getElementById('v-hp'); if (hp) hp.value = extra.hp ? (twNum(extra.engineCount) > 1 ? extra.engineBhpEach + ' BHP x ' + extra.engineCount + ' = ' : '') + extra.hp + ' BHP' : '';
      var dc = document.getElementById('v-dgcount'); if (dc) { var x = Math.min(3, twNum(extra.dgcount)); dc.value = String(x); }
      [1, 2, 3].forEach(function (i) { var e = document.getElementById('v-dg' + i); if (e) e.value = extra['dg' + i] || ''; });
    }
    var g = document.getElementById('v-gdrive'); if (g) g.value = '';
    var before = {}; (DB.vessels || []).forEach(function (v) { if (v && v.id) before[v.id] = 1; });
    var res = oa.apply(this, arguments);
    var tries = 0, put = function () {
      var nv = (DB.vessels || []).filter(function (v) { return v && v.id && !before[v.id]; })[0];
      if (!nv) { if (++tries < 40) setTimeout(put, 250); return; }
      if (extra) Object.keys(extra).forEach(function (k) { nv[k] = extra[k]; });
      nv.notFitted = nf; nv.gdrive = '';
      saveDB(); try { if (typeof syncCollectionToCloud === 'function') syncCollectionToCloud('vessels'); } catch (e) {}
      if (typeof renderVessels === 'function') renderVessels();
    };
    put();
    return res;
  };
})();

/* Edit Vessel form */
(function () {
  if (typeof openEdit !== 'function') return;
  var oe = openEdit;
  openEdit = window.openEdit = function (module) {
    var res = oe.apply(this, arguments);
    if (module !== 'vessel' || typeof editCtx === 'undefined' || !editCtx) return res;
    try {
      var r = DB.vessels[editCtx.idx], body = document.getElementById('edit-body'); if (!r || !body) return res;
      ['ed-hp', 'edx-gdrive', 'edx-engineKw', 'edx-engineCount', 'edx-dgcount', 'edx-gensetMake', 'edx-gensetKw', 'edx-fuelHr'].forEach(twHideFg);
      var anchor = [].filter.call(body.querySelectorAll('.tw-sec'), function (s) { return /engine/i.test(s.textContent); })[0]
        || [].filter.call(body.children, function (d) { return /^Machinery$/i.test(d.textContent.trim()); })[0];
      var html = twMachHtml(r);
      if (anchor) anchor.insertAdjacentHTML('beforebegin', html); else body.insertAdjacentHTML('beforeend', html);
      twMachWire(body.querySelector('#tw-mach'));
      twRelabelMtr(body);
      twNAWire(body, r);
    } catch (e) { console.warn('vessel edit (machinery)', e); }
    return res;
  };
  if (typeof saveEdit !== 'function') return;
  var os = saveEdit;
  saveEdit = window.saveEdit = function () {
    var r0 = (typeof editCtx !== 'undefined' && editCtx && editCtx.module === 'vessel') ? DB.vessels[editCtx.idx] : null;
    var body = document.getElementById('edit-body'), mach = r0 && body && body.querySelector('#tw-mach');
    if (!mach) return os.apply(this, arguments);
    var vid = r0.id, extra = twMachRead(mach), nf = twNARead(body, r0.notFitted);
    var hp = document.getElementById('ed-hp'); if (hp) hp.value = extra.hp || 0;
    var res = os.apply(this, arguments);
    var open = (document.getElementById('m-edit') || { classList: { contains: function () { return false; } } }).classList.contains('on');
    if (open) return res;
    var v = (DB.vessels || []).filter(function (x) { return x && x.id === vid; })[0];
    if (v) {
      Object.keys(extra).forEach(function (k) { v[k] = extra[k]; });
      v.notFitted = nf; v.gdrive = '';
      saveDB(); try { if (typeof syncCollectionToCloud === 'function') syncCollectionToCloud('vessels'); } catch (e) {}
      if (typeof renderVessels === 'function') renderVessels();
    }
    return res;
  };
})();

/* Spec sheet / Specifications tab */
(function () {
  if (typeof TW_SPEC_GROUPS === 'undefined') return;
  TW_SPEC_GROUPS.forEach(function (g) {
    g[0] = g[0].replace('(m)', '(MTR)');
    g[1].forEach(function (f) { if (f[2] === 'm') f[2] = 'MTR'; });
    if (/^Engine/.test(g[0])) {
      g[1] = g[1].filter(function (f) { return ['hp', 'engineKw', 'engineCount'].indexOf(f[0]) < 0; });
      g[1].unshift(['engineCount', 'No. of main engines'], ['twEngEach', 'Power per engine'], ['engineRpm', 'Engine RPM', 'RPM'], ['hp', 'Total power', 'BHP'], ['engineKw', 'Total power', 'kW'], ['engineFuelEach', 'Consumption per engine', 'L/hr'], ['fuelHr', 'Total consumption', 'L/hr']);
    }
    if (/^Performance/.test(g[0])) g[1] = g[1].filter(function (f) { return f[0] !== 'fuelHr'; });
    if (/^Generators/.test(g[0])) {
      var rest = g[1].filter(function (f) { return ['dgcount', 'gensetMake', 'gensetKw'].indexOf(f[0]) < 0; });
      var dg = [['dgcount', 'No. of generators']]; for (var i = 1; i <= TW_DG_MAX; i++) dg.push(['dg' + i + 'Spec', 'Generator ' + i]);
      g[1] = dg.concat(rest);
    }
    if (/^Capacities/.test(g[0])) g[1].push(['sewageTank', 'Sewage holding tank'], ['bilgeTank', 'Bilge holding tank']);
    if (/^Navigation/.test(g[0]) && !g[1].some(function (f) { return f[0] === 'vhf1Make'; })) g[1].push(['vhf1Make', 'VHF radio 1'], ['vhf2Make', 'VHF radio 2']);
  });
  var NA = {}, NAfirst = {};
  TW_NA_EQUIP.forEach(function (E) { E[2].forEach(function (k, i) { NA[k] = E[0]; if (!i) NAfirst[k] = 1; }); });
  var o = twSpecVal;
  twSpecVal = window.twSpecVal = function (v, k, unit) {
    if (!v) return '';
    var eq = NA[k]; if (eq && v.notFitted && v.notFitted[eq]) return NAfirst[k] ? 'Not on this vessel' : '';
    if (k === 'twEngEach') { var m = twMachMigrate(JSON.parse(JSON.stringify(v))); var b = twNum(m.engineBhpEach), w = twNum(m.engineKwEach) || (b ? twRound(b * 0.7457) : 0); return b || w ? [b ? b + ' BHP' : '', w ? w + ' kW' : ''].filter(Boolean).join(' / ') : ''; }
    if (k === 'engineCount' && !twNum(v.engineCount)) return '';
    if (/^dg\dSpec$/.test(k)) { var n = +k[2]; if (n > twNum(v.dgcount) && !v[k]) return ''; return v[k] || v['dg' + n] || (n === 1 && v.gensetMake ? [v.gensetMake, v.gensetKw ? v.gensetKw + ' kW' : ''].filter(Boolean).join(' · ') : ''); }
    if (k === 'vhf1Make' || k === 'vhf2Make') { var p = k.slice(0, 4); return [v[p + 'Make'], v[p + 'Model'], v[p + 'Sr'] ? 'Sr. ' + v[p + 'Sr'] : ''].filter(Boolean).join(' · '); }
    if (k === 'dgcount' && !twNum(v.dgcount)) return '';
    return o.apply(this, arguments);
  };
})();

/* vessel cards: Drive button gone; “⬇ All documents” button */
(function () {
  if (!window.TWCard) return;
  TWCard.use('zip', function (card) {
    try {
      [card.querySelector('.vacc-hdr-r')].filter(Boolean).forEach(function (h) {
        h.querySelectorAll('a.edit-btn[target="_blank"]').forEach(function (a) { a.remove(); });
        if (h.querySelector('.tw-zip-btn')) return;
        var rep = h.querySelector('[onclick*="generateVesselReport("]'), m = rep && rep.getAttribute('onclick').match(/generateVesselReport\('([^']+)'\)/); if (!m) return;
        var b = document.createElement('button'); b.className = 'btn btn-outline btn-sm tw-zip-btn'; b.style.fontSize = '10px'; b.title = 'Download every document of this vessel as one ZIP';
        b.textContent = '⬇ All documents'; b.onclick = function (e) { e.stopPropagation(); twZipVessel(m[1]); };
        rep.parentNode.insertBefore(b, rep);
      });
    } catch (e) {}
  }, { on: 'render' });
})();

/* the Vault's “⬇ Vessel” button says what it does */
(function () {
  if (typeof tvxRender !== 'function') return;
  var o = tvxRender;
  tvxRender = window.tvxRender = function () {
    var r = o.apply(this, arguments);
    try { document.querySelectorAll('#vault-content [onclick^="downloadAllVesselDocs("]').forEach(function (b) { b.textContent = '⬇ All documents (ZIP)'; b.title = 'Every document of this vessel you may open, as one ZIP'; }); } catch (e) {}
    return r;
  };
})();
