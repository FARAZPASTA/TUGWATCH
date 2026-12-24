/* ═══════════════════════════════════════════════════════════════════════
   TugWatch 9.86 — 📁 WORK FILES (part 2: screens, papers, stages, the pack)
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  var W = window.TWWF; if (!W) return;
  var E = W.E, $i = W.$i, L = W.L, td = W.td, me = W.me;
  var PG = 'work-files';
  var sync = function (cols) { try { saveDB(); } catch (e) {} try { TWSync.syncNow(cols); } catch (e) {} };
  var log = function (m, c) { try { audit(m, c || 'var(--accent)'); } catch (e) {} };
  var isMaster = function () { return !!(window.CU && (CU.role === 'master' || (typeof isTempMaster === 'function' && isTempMaster()))); };
  var isBoss = function () { return typeof isMasterOrAdmin === 'function' ? isMasterOrAdmin() : isMaster(); };
  W.files = function () { DB.workFiles = Array.isArray(DB.workFiles) ? DB.workFiles : []; return DB.workFiles; };
  W.byId = function (id) { return W.files().filter(function (f) { return f && f.id === id; })[0] || null; };
  var save = function (wf, also) { wf._ts = new Date().toISOString(); wf._by = me(); sync(['workFiles'].concat(also || [])); };
  var ST = { open: '', filter: 'open', tab: 'files' };

  /* ───────────── 📎 papers: where each one comes from ───────────── */
  function vaultFiles(vid, folders) {
    var out = [];
    (folders || []).forEach(function (f) { try { (typeof twVaultSources === 'function' ? twVaultSources(vid, f) : []).forEach(function (s) { var u = s.data || s.url; if (u) out.push({ name: s.name || f, url: u, type: s.type || '', from: 'Vault' }); }); } catch (e) {} });
    return out;
  }
  function crewFiles(m, keys) {
    return (m && Array.isArray(m.docs) ? m.docs : []).filter(function (d) { return d && keys.indexOf(d.key) >= 0 && (d.url || d.data); })
      .map(function (d) { return { name: (m.name || '') + ' — ' + String(d.key).toUpperCase() + (d.name ? ' (' + d.name + ')' : ''), url: d.url || d.data, type: d.type || '', from: 'Crew' }; });
  }
  W.paper = function (wf, it) {
    var k = it[0], kind = it[1], p = (wf.papers || {})[k] || {}, own = (p.files || []).map(function (f) { return Object.assign({ from: 'Uploaded' }, f); });
    var r = { k: k, kind: kind, title: it[2], notary: kind === 'upload' && it[3] === 1 || kind === 'letter' && it[3] === 1, na: !!p.na, off: !!p.off, files: [], letter: '', note: '', ok: false };
    if (p.na) { r.ok = true; r.note = 'not needed'; return r; }
    if (kind === 'letter' || kind === 'pay') {
      r.letter = kind === 'pay' ? (W.isPld(W.ctx(wf).c) ? 'pay_pld' : 'pay_online') : k;
      var keys = W.keysOf(wf, r.letter), x = W.ctx(wf), empty = keys.filter(function (kk) { return !W.get(wf, kk, x); });
      if (/survey_annex/.test(r.letter)) { var a = (W.fd(x.v || {}).annex) || {}, filled = (window.TW_WF_ANNEX || []).filter(function (c) { return a[c.k]; }).length; if (filled < 10) empty.push('annexure'); }
      if (/reg_form/.test(r.letter) && W.engines(x.v).some(function (e) { return !e.serial || !e.maker; })) empty.push('engines');
      r.empty = empty; r.ok = !empty.length; r.note = empty.length ? empty.length + ' blank' + (empty.length > 1 ? 's' : '') + ' to fill' : 'filled from TugWatch';
      if (kind === 'pay') r.note = (r.letter === 'pay_pld' ? 'PLD account letter' : 'online payment letter') + ' · ' + r.note;
      r.files = own; if (r.notary && p.notarized) r.note += ' · ✅ notarized copy uploaded';
      return r;
    }
    if (kind === 'vault') r.files = vaultFiles(wf.vessel, it[3]).concat(own);
    else if (kind === 'crewdoc') {
      var who = it[3] === 'MASTER_DRIVER' ? W.MASTER_DRIVER(wf) : [W.get(wf, it[3])].filter(Boolean);
      who.forEach(function (id) { r.files = r.files.concat(crewFiles(W.crewById(id), it[4])); });
      r.files = r.files.concat(own);
      if (!who.length) r.note = 'choose the ' + (it[3] === 'DRIVER_SURVEY' ? 'engine driver' : it[3] === 'MASTER_DRIVER' ? 'master and driver' : 'master') + ' as per survey';
    } else if (kind === 'crewdocs') {
      var md = W.MASTER_DRIVER(wf);
      W.crewList(wf, 'port').filter(function (m) { return md.indexOf(m.id) < 0; }).forEach(function (m) { r.files = r.files.concat(crewFiles(m, it[3])); });
      r.files = r.files.concat(own);
    } else if (kind === 'email') { r.ok = !!p.sent; r.note = p.sent ? 'sent ' + (typeof fmtDate === 'function' ? fmtDate(p.sent) : p.sent) + (p.replies ? ' · ' + p.replies + ' replied' : '') : 'not sent yet'; return r; }
    else r.files = own;
    r.ok = r.files.length > 0; if (!r.note) r.note = r.ok ? r.files.length + ' file' + (r.files.length > 1 ? 's' : '') + (r.files[0].from !== 'Uploaded' ? ' from ' + r.files[0].from : '') : 'missing';
    if (r.notary && r.ok) r.note += p.notarized ? ' · ✅ notarized' : ' · not marked notarized';
    return r;
  };
  W.progress = function (wf) { var J = W.JOBS[wf.job], all = J.items.map(function (it) { return W.paper(wf, it); }); return { all: all, ok: all.filter(function (p) { return p.ok; }).length, n: all.length }; };

  /* ───────────── 📁 the page ───────────── */
  function renderPage() {
    var host = $i('p-' + PG); if (!host) return;
    if (ST.open && W.byId(ST.open)) return renderFile(host, W.byId(ST.open));
    ST.open = '';
    var files = W.files().filter(function (f) { return ST.filter === 'all' || (ST.filter === 'done' ? f.done : !f.done); }).sort(function (a, b) { return String(b._ts || b.createdAt) < String(a._ts || a.createdAt) ? -1 : 1; });
    var due = dueSuggestions();
    host.innerHTML = '<div class="page-hdr"><div><div class="page-hdr-title">📁 Work Files</div><div style="font-size:12px;color:var(--t3)">Pick the job and the vessel — letters and forms are written for you, papers come from the Vault, one pack in the right order.</div></div>'
      + '<div class="wf-hb"><button class="btn btn-outline btn-sm" onclick="twWfPorts()">⚓ Ports &amp; offices</button><button class="btn btn-outline btn-sm" onclick="twWfVesselDetails()">🚢 Vessel details for forms</button><button class="btn btn-primary" onclick="twWfNew()">＋ New work file</button></div></div>'
      + (due.length ? '<div class="wf-due">' + due.map(function (d) { return '<div><b>' + E(d.what) + '</b> <span>' + E(d.when) + '</span><button class="btn btn-sm btn-primary" onclick="twWfNew(\'' + d.job + '\',\'' + d.vid + '\')">Start work file</button></div>'; }).join('') + '</div>' : '')
      + '<div class="wf-tabs">' + [['open', 'Open'], ['done', 'Finished'], ['all', 'All']].map(function (t) { return '<button class="' + (ST.filter === t[0] ? 'on' : '') + '" onclick="twWfSet(\'filter\',\'' + t[0] + '\')">' + t[1] + ' (' + W.files().filter(function (f) { return t[0] === 'all' || (t[0] === 'done' ? f.done : !f.done); }).length + ')</button>'; }).join('') + '</div>'
      + (files.length ? '<div class="wf-grid">' + files.map(card).join('') + '</div>'
        : '<div class="wf-empty-st"><div style="font-size:40px">📁</div><b>No work files yet</b><p>Start one for a mobilisation, survey, voyage permission, new registry or transfer of ownership.</p><button class="btn btn-primary" onclick="twWfNew()">＋ New work file</button></div>');
  }
  function card(wf) {
    var J = W.JOBS[wf.job] || { name: wf.job, icon: '📁', stages: [] }, v = W.vessel(wf.vessel) || {}, pr = W.progress(wf), x = W.ctx(wf);
    var route = wf.job === 'mobilisation' || wf.job === 'voyage' ? W.get(wf, 'FROM_PORT', x) + ' → ' + W.get(wf, 'TO_PORT', x) : wf.job === 'survey' ? 'at ' + W.get(wf, 'SURVEY_PORT', x) : wf.job === 'transfer' ? W.get(wf, 'SELLER_NAME', x) + ' → ' + W.get(wf, 'BUYER_NAME', x) : W.get(wf, 'REG_PORT_NEW', x);
    return '<div class="wf-card" onclick="twWfOpen(\'' + wf.id + '\')"><div class="wf-ci">' + J.icon + '</div><div class="wf-cm"><b>' + E(J.name) + ' — ' + E(v.name || '?') + '</b><small>' + E(route) + ' · ' + (typeof fmtDate === 'function' ? fmtDate(W.get(wf, 'DATE', x)) : '') + '</small>'
      + '<div class="wf-bar"><i style="width:' + Math.round(pr.ok / pr.n * 100) + '%"></i></div><small>' + pr.ok + ' of ' + pr.n + ' papers ready</small></div>'
      + '<span class="wf-stage s' + (wf.stage || 0) + (wf.done ? ' done' : '') + '">' + E(wf.done ? '✅ Done' : J.stages[wf.stage || 0]) + '</span></div>';
  }
  function dueSuggestions() {
    var out = [], open = {};
    W.files().forEach(function (f) { if (!f.done) open[f.job + '|' + f.vessel] = 1; });
    L('vessels').forEach(function (v) {
      var c = W.cert(v.id, /SURVEY/i), m = (v.mandatoryDocs || {}).survey || {}, d = (c && c.expiry) || m.expiry;
      if (!d || open['survey|' + v.id]) return;
      var n = Math.round((Date.parse(String(d).slice(0, 10) + 'T00:00:00') - Date.parse(td() + 'T00:00:00')) / 864e5);
      if (n <= 30) out.push({ job: 'survey', vid: v.id, what: '🔍 Survey due — ' + v.name, when: n < 0 ? 'expired ' + (-n) + ' days ago' : 'in ' + n + ' days' });
    });
    return out.slice(0, 6);
  }
  window.twWfSet = function (k, v) { ST[k] = v; renderPage(); };
  window.twWfOpen = function (id) { ST.open = id; renderPage(); try { $i('p-' + PG).scrollTop = 0; } catch (e) {} };
  window.twRenderWorkFiles = renderPage;

  /* ───────────── ＋ new work file ───────────── */
  window.twWfNew = function (job, vid) {
    var old = $i('wf-new'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'wf-new'; m.className = 'overlay on'; m.style.zIndex = 10060;
    var vs = L('vessels'), jobs = Object.keys(W.JOBS);
    m.innerHTML = '<div class="modal" style="max-width:620px"><div class="modal-title">📁 New work file</div><div class="modal-sub">Three choices — everything else is filled in for you.</div><div class="modal-body" style="padding:0">'
      + '<div class="fl" style="margin-bottom:6px">1. Which job?</div><div class="wf-jobs">' + jobs.map(function (j) { var J = W.JOBS[j]; return '<label class="wf-job"><input type="radio" name="wf-j" value="' + j + '"' + (j === (job || 'mobilisation') ? ' checked' : '') + '><span>' + J.icon + '</span><b>' + E(J.name) + '</b><small>' + E(J.office) + '</small></label>'; }).join('') + '</div>'
      + '<div class="fr2" style="margin-top:12px"><div class="fg"><label class="fl">2. Vessel</label><select class="fi" id="wf-v">' + vs.map(function (v) { return '<option value="' + E(v.id) + '"' + (v.id === vid ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select></div>'
      + '<div class="fg"><label class="fl">Company (letterhead &amp; owner)</label><select class="fi" id="wf-c"></select></div></div>'
      + '<div class="fl" style="margin:6px 0">3. Details</div><div id="wf-ask" class="fr2"></div><datalist id="wf-ports">' + W.portNames().map(function (p) { return '<option value="' + E(p) + '">'; }).join('') + '</datalist>'
      + '<datalist id="wf-cos">' + L('companies').map(function (c) { return '<option value="' + E(c.name) + '">'; }).join('') + '</datalist>'
      + '</div><div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'wf-new\').remove()">Cancel</button><button class="btn btn-primary" id="wf-go">Create work file</button></div></div>';
    document.body.appendChild(m);
    var cur = function () { var r = m.querySelector('input[name=wf-j]:checked'); return r ? r.value : 'mobilisation'; };
    var drawCo = function () { var v = W.vessel($i('wf-v').value), co = W.coOfVessel(v); $i('wf-c').innerHTML = L('companies').map(function (c) { return '<option value="' + E(c.id) + '"' + (co && c.id === co.id ? ' selected' : '') + '>' + E(c.name) + '</option>'; }).join(''); };
    var drawAsk = function () {
      var J = W.JOBS[cur()];
      $i('wf-ask').innerHTML = J.ask.map(function (k) {
        var K = W.KEYS[k], type = /DATE/.test(k) ? 'date' : 'text', list = /PORT|LOCATION/.test(k) ? ' list="wf-ports"' : /SELLER_NAME|BUYER_NAME/.test(k) ? ' list="wf-cos"' : '';
        var def = W.val({ id: '_', job: cur(), vessel: $i('wf-v').value, company: $i('wf-c').value, values: {} }, k) || '';
        return '<div class="fg"><label class="fl">' + E(K[0]) + '</label><input class="fi" data-k="' + k + '" type="' + type + '"' + list + ' data-nocaps value="' + E(def) + '"></div>';
      }).join('');
      $i('wf-ask').querySelectorAll('input[list=wf-ports]').forEach(function (i) { i.addEventListener('change', function () { i.value = String(i.value).toUpperCase().replace(/\s+PORT$/, ''); autoRoute(); }); });
    };
    var autoRoute = function () { var f = m.querySelector('[data-k=FROM_PORT]'), t = m.querySelector('[data-k=TO_PORT]'), d = m.querySelector('[data-k=DISTANCE]'), h = m.querySelector('[data-k=DURATION]'); if (!f || !t || !d) return; var p = W.port(f.value), r = p && (p.distances || {})[String(t.value).toUpperCase()]; if (r) { if (!d.value) d.value = r.nm; if (h && !h.value) h.value = r.hrs; } };
    m.querySelectorAll('input[name=wf-j]').forEach(function (r) { r.onchange = drawAsk; });
    $i('wf-v').onchange = function () { drawCo(); drawAsk(); }; drawCo(); drawAsk();
    $i('wf-go').onclick = function () {
      var j = cur(), vals = {}; m.querySelectorAll('#wf-ask [data-k]').forEach(function (i) { if (i.value.trim()) vals[i.getAttribute('data-k')] = /PORT|LOCATION/.test(i.getAttribute('data-k')) ? i.value.trim().toUpperCase().replace(/\s+PORT$/, '') : i.value.trim(); });
      if (!$i('wf-v').value) { uiAlert('Add a vessel first.'); return; }
      var miss = W.JOBS[j].ask.filter(function (k) { return /PORT|SELLER_NAME|BUYER_NAME/.test(k) && !vals[k]; });
      if (miss.length) { uiAlert('Please fill: ' + miss.map(function (k) { return W.KEYS[k][0]; }).join(', ')); return; }
      var wf = { id: (typeof uid === 'function' ? uid() : 'wf' + Date.now()), job: j, vessel: $i('wf-v').value, company: $i('wf-c').value, values: vals, stage: 0, papers: {}, crew: {}, history: [{ stage: 0, at: new Date().toISOString(), by: me(), note: 'created' }], createdAt: new Date().toISOString(), createdBy: me() };
      var sg = W.sigs(); if (sg.length) wf.sig = (sg.filter(function (s) { var co = W.company(wf.company); return co && s.co === co.name; })[0] || sg[0]).id;
      /* party details remembered from earlier transfers */
      if (j === 'transfer') ['SELLER', 'BUYER'].forEach(function (side) { var nm = String(vals[side + '_NAME'] || '').toUpperCase(), prev = W.partyMemory(nm), co = L('companies').filter(function (c) { return String(c.name).toUpperCase() === nm; })[0];
        if (prev) Object.keys(prev).forEach(function (k) { if (!vals[side + '_' + k]) vals[side + '_' + k] = prev[k]; });
        else if (co && !vals[side + '_ADDRESS']) vals[side + '_ADDRESS'] = co.address || co.addr || ''; });
      W.files().push(wf); save(wf);
      log('Work file started: ' + W.JOBS[j].name + ' — ' + (W.vessel(wf.vessel) || {}).name, 'var(--accent)');
      m.remove(); ST.open = wf.id; if (typeof showPage === 'function') showPage(PG); renderPage();
    };
  };
  /* both parties are always asked; earlier answers are offered again */
  W.partyMemory = function (name) {
    if (!name) return null; var best = null;
    W.files().forEach(function (f) { if (f.job !== 'transfer') return; ['SELLER', 'BUYER'].forEach(function (s) { var v = f.values || {}; if (String(v[s + '_NAME'] || '').toUpperCase() === name) { var o = {}; ['ADDRESS', 'PARTNER', 'PARTNER_ADDRESS', 'PARTNER2', 'RESIDENCE', 'BUSINESS'].forEach(function (k) { if (v[s + '_' + k]) o[k] = v[s + '_' + k]; }); best = o; } }); });
    return best;
  };

  /* ───────────── one work file ───────────── */
  function renderFile(host, wf) {
    var J = W.JOBS[wf.job], x = W.ctx(wf), pr = W.progress(wf), v = x.v || {};
    var keys = {}; J.items.forEach(function (it) { if (it[1] === 'letter' || it[1] === 'pay') { var p = W.paper(wf, it); W.keysOf(wf, p.letter).forEach(function (k) { keys[k] = 1; }); } });
    J.ask.forEach(function (k) { keys[k] = 1; });
    if (J.parties) ['SELLER_NAME', 'SELLER_ADDRESS', 'SELLER_PARTNER', 'SELLER_PARTNER_ADDRESS', 'SELLER_PARTNER2', 'BUYER_NAME', 'BUYER_ADDRESS', 'BUYER_PARTNER', 'BUYER_PARTNER2', 'BUYER_RESIDENCE', 'BUYER_BUSINESS', 'PURCHASE_DATE', 'PRICE', 'CHARGES_AFTER', 'REG_PORT_NEW', 'PLACE'].forEach(function (k) { keys[k] = 1; });
    if (J.items.some(function (it) { return it[3] === 'MASTER_SURVEY' || it[3] === 'MASTER_DRIVER'; })) { keys.MASTER_SURVEY = 1; if (J.items.some(function (it) { return it[3] === 'DRIVER_SURVEY' || it[3] === 'MASTER_DRIVER'; })) keys.DRIVER_SURVEY = 1; }
    var groups = { j: [], v: [], c: [] }; Object.keys(keys).forEach(function (k) { var K = W.KEYS[k]; if (K) (groups[K[1]] || groups.j).push(k); });
    var empties = Object.keys(keys).filter(function (k) { return !W.get(wf, k, x); }).length;
    var stages = J.stages, st = wf.stage || 0;
    var field = function (k) {
      var K = W.KEYS[k], val = W.get(wf, k, x), type = /DATE|_AFTER$/.test(k) ? 'date' : 'text';
      if (k === 'MASTER_SURVEY' || k === 'DRIVER_SURVEY') {
        var crew = L('crew').filter(function (m) { return m.vessel === wf.vessel || m.id === val; });
        return '<div class="fg"><label class="fl">' + E(K[0]) + '</label><select class="fi wf-in' + (val ? '' : ' wf-empty-in') + '" data-k="' + k + '"><option value="">— choose —</option>' + crew.map(function (m) { return '<option value="' + E(m.id) + '"' + (m.id === val ? ' selected' : '') + '>' + E(m.name + (m.role ? ' (' + m.role + ')' : '') + (m.coc ? ' · COC ' + m.coc : '')) + '</option>'; }).join('') + '</select></div>';
      }
      return '<div class="fg"><label class="fl">' + E(K[0]) + (K[1] === 'v' ? ' <span class="wf-sc">vessel</span>' : K[1] === 'c' ? ' <span class="wf-sc">company</span>' : '') + '</label><input class="fi wf-in' + (val ? '' : ' wf-empty-in') + '" data-k="' + k + '" type="' + type + '" data-nocaps value="' + E(val) + '"' + (/PORT|LOCATION/.test(k) ? ' list="wf-ports2"' : '') + '></div>';
    };
    var sigs = W.sigs();
    host.innerHTML = '<div class="wf-top"><button class="btn btn-ghost btn-sm" onclick="twWfSet(\'open\',\'\')">← All work files</button><div class="wf-tt">' + J.icon + ' ' + E(J.name) + ' — ' + E(v.name || '?') + '<small>' + E((x.c || {}).name || '') + ' · to ' + E(J.office) + '</small></div>'
      + '<div class="wf-act"><button class="btn btn-primary" onclick="twWfPack(\'' + wf.id + '\')">🖨 Pack (print / PDF)</button><button class="btn btn-outline" onclick="twWfWord(\'' + wf.id + '\')">📝 Word</button><button class="btn btn-outline" onclick="twWfSaveVault(\'' + wf.id + '\')">💾 Save to Vault</button>'
      + (isBoss() ? '<button class="btn btn-ghost btn-sm" onclick="twWfDelete(\'' + wf.id + '\')" title="Delete">🗑</button>' : '') + '</div></div>'
      + '<div class="wf-steps">' + stages.map(function (s, i) { return '<span class="' + (i < st || wf.done ? 'done' : i === st ? 'on' : '') + '">' + (i < st || wf.done ? '✓' : i + 1) + ' ' + E(s) + '</span>'; }).join('<i></i>') + '</div>'
      + stagePanel(wf, J)
      + '<div class="wf-cols"><div class="wf-col">'
      + '<div class="wf-box"><div class="wf-bh">📋 Papers in order <span>' + pr.ok + ' / ' + pr.n + ' ready</span></div>' + pr.all.map(function (p, i) { return paperRow(wf, p, i); }).join('') + '</div>'
      + crewBox(wf, J)
      + '</div><div class="wf-col">'
      + '<div class="wf-box"><div class="wf-bh">✍️ Details for the letters <span class="' + (empties ? 'warn' : 'ok') + '">' + (empties ? empties + ' blank' + (empties > 1 ? 's' : '') + ' to fill' : 'all filled ✓') + '</span></div>'
      + '<div class="wf-sig"><div class="fg"><label class="fl">Signed by (anyone can sign)</label><select class="fi" id="wf-sig"><option value="">— no signature (sign by hand) —</option>' + sigs.map(function (s) { return '<option value="' + E(s.id) + '"' + (s.id === wf.sig ? ' selected' : '') + '>' + E(s.name + (s.co ? ' · ' + s.co : '')) + '</option>'; }).join('') + '</select></div>'
      + '<label class="wf-ck"><input type="checkbox" id="wf-lh"' + (wf.noLh ? '' : ' checked') + '> Letterhead</label><label class="wf-ck"><input type="checkbox" id="wf-stamp"' + (wf.noStamp ? '' : ' checked') + '> Stamp</label></div>'
      + [['j', '📌 This job'], ['v', '🚢 Vessel (saved for next time)'], ['c', '🏢 Company (saved for next time)']].map(function (g) { return groups[g[0]].length ? '<div class="wf-gh">' + g[1] + '</div><div class="wf-fields">' + groups[g[0]].map(field).join('') + '</div>' : ''; }).join('')
      + (J.items.some(function (it) { return /reg_form/.test(it[0]); }) ? '<div class="wf-gh">⚙️ Engines (for Form No. 1 &amp; 2) <button class="btn btn-ghost btn-sm" onclick="twWfEngines(\'' + wf.vessel + '\',\'' + wf.id + '\')">Edit engines</button></div>' + W.engines(v).map(function (e) { return '<div class="wf-eng">' + E(e.side) + ': ' + E([e.model, e.maker, e.serial && 'Sr ' + e.serial, e.year].filter(Boolean).join(' · ') || '— not filled —') + '</div>'; }).join('') : '')
      + '<datalist id="wf-ports2">' + W.portNames().map(function (p) { return '<option value="' + E(p) + '">'; }).join('') + '</datalist>'
      + '</div>' + historyBox(wf) + '</div></div>';
    host.querySelectorAll('.wf-in').forEach(function (inp) {
      inp.onchange = function () {
        var k = inp.getAttribute('data-k'), val = inp.value.trim(); if (/PORT|LOCATION/.test(k)) val = val.toUpperCase().replace(/\s+PORT$/, '');
        W.setVal(wf, k, val); var K = W.KEYS[k] || [];
        save(wf, K[1] === 'v' ? ['vessels'] : K[1] === 'c' ? ['companies'] : []);
        inp.classList.toggle('wf-empty-in', !val);
        clearTimeout(W._rt); W._rt = setTimeout(function () { var sc = $i('p-' + PG).scrollTop; renderPage(); $i('p-' + PG).scrollTop = sc; }, 300);
      };
    });
    $i('wf-sig').onchange = function () { wf.sig = this.value; save(wf); renderPage(); };
    $i('wf-lh').onchange = function () { wf.noLh = !this.checked; save(wf); };
    $i('wf-stamp').onchange = function () { wf.noStamp = !this.checked; save(wf); };
  }
  function paperRow(wf, p, i) {
    var id = wf.id, k = p.k, isLetter = !!p.letter;
    var files = (p.files || []).slice(0, 4).map(function (f, j) { return '<a href="#" onclick="twWfViewFile(\'' + id + '\',\'' + k + '\',' + j + ');return false">' + E(String(f.name).slice(0, 40)) + '</a>'; }).join(' · ');
    return '<div class="wf-pr ' + (p.na ? 'na' : p.ok ? 'ok' : 'miss') + '"><span class="wf-pn">' + (i + 1) + '</span><div class="wf-pm"><b>' + E(p.title) + '</b><small>' + E(p.note) + (files ? ' · ' + files : '') + '</small></div><div class="wf-pa">'
      + (isLetter ? '<button class="btn btn-outline btn-sm" onclick="twWfLetter(\'' + id + '\',\'' + p.letter + '\')">' + (p.ok ? '👁 View' : '✏️ Fill') + '</button>' : '')
      + (p.kind === 'email' ? '<button class="btn btn-outline btn-sm" onclick="twWfNoDues(\'' + id + '\',\'' + k + '\')">✉️ Write e-mail</button>' : '')
      + (p.kind !== 'email' && (!isLetter || p.notary) ? '<label class="btn btn-ghost btn-sm" style="cursor:pointer" title="' + (p.notary && isLetter ? 'Upload the notarized copy' : 'Upload') + '">⬆' + (p.notary && isLetter ? ' notarized' : '') + '<input type="file" multiple accept="image/*,.pdf" style="display:none" onchange="twWfUpload(\'' + id + '\',\'' + k + '\',this)"></label>' : '')
      + (p.notary ? '<label class="wf-ck" title="Tick when the notarized copy is in hand"><input type="checkbox" ' + (((wf.papers || {})[k] || {}).notarized ? 'checked ' : '') + 'onchange="twWfFlag(\'' + id + '\',\'' + k + '\',\'notarized\',this.checked)">notarized</label>' : '')
      + '<button class="btn btn-ghost btn-sm" title="' + (p.na ? 'Needed after all' : 'Not needed this time') + '" onclick="twWfFlag(\'' + id + '\',\'' + k + '\',\'na\',' + (!p.na) + ')">' + (p.na ? '↺' : '✕') + '</button></div></div>';
  }
  function crewBox(wf, J) {
    if (!J.items.some(function (it) { return it[0] === 'crew_port'; })) return '';
    var all = W.crewOf(wf.vessel), port = W.crewList(wf, 'port'), act = W.crewList(wf, 'actual');
    var ids = function (l) { return l.map(function (m) { return m.id; }).sort().join(','); }, diff = ids(port) !== ids(act);
    var col = function (which, list) { return '<div><div class="wf-gh">' + (which === 'port' ? '🏢 Submitted to the port office' : '👷 Actual crew on board') + '</div>' + (all.length ? all.map(function (m) { return '<label class="wf-ck"><input type="checkbox" ' + (list.some(function (x) { return x.id === m.id; }) ? 'checked ' : '') + 'onchange="twWfCrew(\'' + wf.id + '\',\'' + which + '\',\'' + m.id + '\',this.checked)"> ' + E(m.name) + ' <small>' + E(m.role || '') + '</small></label>'; }).join('') : '<div class="wf-mut">No crew on this vessel in TugWatch — add them in Crew.</div>')
      + '<button class="btn btn-ghost btn-sm" onclick="twWfLetter(\'' + wf.id + '\',\'crew_' + which + '\')">👁 View list</button></div>'; };
    return '<div class="wf-box"><div class="wf-bh">👥 Crew lists <span>' + port.length + ' submitted · ' + act.length + ' actual</span></div>'
      + (diff ? '<div class="wf-warn">⚠ The list for the port office is different from the actual crew on board. The port and the insurer rely on the submitted list — please make sure it shows who really sails.</div>' : '')
      + '<div class="wf-two">' + col('port', port) + col('actual', act) + '</div></div>';
  }
  function stagePanel(wf, J) {
    var st = wf.stage || 0, s = wf.submit || {};
    if (wf.done) return '<div class="wf-stp done">✅ Finished ' + (wf.doneAt ? (typeof fmtDate === 'function' ? fmtDate(wf.doneAt.slice(0, 10)) : '') : '') + (wf.received && wf.received.files ? ' · ' + wf.received.files.length + ' document(s) received' : '') + ' <button class="btn btn-ghost btn-sm" onclick="twWfStage(\'' + wf.id + '\',\'reopen\')">Reopen</button></div>';
    if (st === 0) return '<div class="wf-stp"><b>Next:</b> fill the blanks, check the papers, print the pack → then <button class="btn btn-primary btn-sm" onclick="twWfSubmit(\'' + wf.id + '\')">📨 Mark as submitted</button></div>';
    var last = st >= J.stages.length - 1;
    return '<div class="wf-stp"><b>Submitted</b> ' + (s.on ? (typeof fmtDate === 'function' ? fmtDate(s.on) : s.on) : '') + (s.to ? ' to ' + E(s.to) : '') + (s.ref ? ' · ref ' + E(s.ref) : '') + (s.owner ? ' · 👤 ' + E(typeof twRenPersonName === 'function' ? twRenPersonName(s.owner) : s.owner) : '') + (s.chaseOn ? ' · ⏰ chase ' + (typeof fmtDate === 'function' ? fmtDate(s.chaseOn) : s.chaseOn) : '')
      + (s.ack ? ' · <a href="#" onclick="twViewFile(\'' + E(s.ack.url) + '\',\'' + E(s.ack.name) + '\');return false">🧾 receiving copy</a>' : ' · <label class="btn btn-ghost btn-sm" style="cursor:pointer">📎 add receiving copy<input type="file" accept="image/*,.pdf" style="display:none" onchange="twWfAck(\'' + wf.id + '\',this)"></label>')
      + '<div class="wf-stb">' + (last ? '' : '<button class="btn btn-outline btn-sm" onclick="twWfStage(\'' + wf.id + '\',\'next\')">→ ' + E(J.stages[st + 1]) + '</button>')
      + '<label class="btn btn-primary btn-sm" style="cursor:pointer">✅ ' + E(J.stages[J.stages.length - 1]) + ' — upload it<input type="file" multiple accept="image/*,.pdf" style="display:none" onchange="twWfReceived(\'' + wf.id + '\',this)"></label></div></div>';
  }
  function historyBox(wf) {
    var h = (wf.history || []).slice().reverse().slice(0, 8);
    var packs = (wf.packs || []).slice().reverse();
    return '<div class="wf-box"><div class="wf-bh">🕓 History</div>' + h.map(function (x) { return '<div class="wf-h">' + (typeof fmtDate === 'function' ? fmtDate(String(x.at).slice(0, 10)) : '') + ' · ' + E(x.note || '') + ' <small>' + E(x.by || '') + '</small></div>'; }).join('')
      + (packs.length ? '<div class="wf-gh">💾 Packs saved in the Vault</div>' + packs.map(function (p) { return '<div class="wf-h"><a href="#" onclick="twViewFile(\'' + E(p.url) + '\',\'' + E(p.name) + '\');return false">' + E(p.name) + '</a></div>'; }).join('') : '') + '</div>';
  }

  /* ───────────── actions ───────────── */
  function hist(wf, note) { (wf.history = wf.history || []).push({ stage: wf.stage || 0, at: new Date().toISOString(), by: me(), note: note }); }
  function up(files, folder, cb) {
    if (typeof twUploadMany === 'function') return twUploadMany(files.map(function (f) { return { file: f, key: 'doc', label: f.name }; }), folder, function (u) { cb((u || []).map(function (x) { return { name: x.name, url: x.url || x.data, type: x.type, at: new Date().toISOString() }; })); });
    var out = [], i = 0; (function n() { if (i >= files.length) return cb(out); uploadAttachment(files[i++], folder, function (u) { if (u) out.push({ name: u.name, url: u.url || u.data, type: u.type }); n(); }); })();
  }
  window.twWfUpload = function (id, k, inp) {
    var wf = W.byId(id), fs = inp.files ? [].slice.call(inp.files) : []; if (!wf || !fs.length) return;
    toast('Uploading…');
    up(fs, 'workfiles/' + wf.vessel, function (u) {
      if (!u.length) { uiAlert('Upload failed — please try again.'); return; }
      wf.papers = wf.papers || {}; var p = wf.papers[k] = wf.papers[k] || {}; p.files = (p.files || []).concat(u); p.na = false;
      hist(wf, 'uploaded ' + u.map(function (f) { return f.name; }).join(', ')); save(wf); renderPage(); toast('Saved ✓', 'var(--ok)');
    });
  };
  window.twWfFlag = function (id, k, flag, on) { var wf = W.byId(id); if (!wf) return; wf.papers = wf.papers || {}; var p = wf.papers[k] = wf.papers[k] || {}; p[flag] = !!on; save(wf); renderPage(); };
  window.twWfCrew = function (id, which, mid, on) {
    var wf = W.byId(id); if (!wf) return; wf.crew = wf.crew || {};
    var cur = (wf.crew[which] || W.crewOf(wf.vessel).map(function (m) { return m.id; })).filter(function (x) { return x !== mid; });
    if (on) cur.push(mid); wf.crew[which] = cur; save(wf); renderPage();
  };
  window.twWfViewFile = function (id, k, j) {
    var wf = W.byId(id), it = wf && W.JOBS[wf.job].items.filter(function (x) { return x[0] === k; })[0]; if (!it) return;
    var f = W.paper(wf, it).files[j]; if (f && typeof twViewFile === 'function') twViewFile(f.url, f.name);
  };
  window.twWfDelete = function (id) {
    var wf = W.byId(id); if (!wf || !isBoss()) return;
    if (!confirm('Delete this work file? The uploaded papers stay in storage.')) return;
    DB.workFiles = W.files().filter(function (f) { return f.id !== id; }); log('Work file deleted: ' + W.JOBS[wf.job].name + ' — ' + ((W.vessel(wf.vessel) || {}).name || ''), 'var(--t3)');
    try { if (window.TWSync && TWSync.allowMassChange) TWSync.allowMassChange(20000); } catch (e) {}
    sync(['workFiles']); ST.open = ''; renderPage();
  };
  /* 📨 submitted → follow up → received */
  window.twWfSubmit = function (id) {
    var wf = W.byId(id); if (!wf) return; var J = W.JOBS[wf.job], pr = W.progress(wf), miss = pr.all.filter(function (p) { return !p.ok; });
    var old = $i('wf-sub'); if (old) old.remove();
    var ppl = []; try { ppl = (typeof DB !== 'undefined') ? [].concat(L('accounts'), L('dynamicAdmins'), L('users')).filter(function (a) { return a.username; }) : []; } catch (e) {}
    var seen = {}; ppl = ppl.filter(function (a) { var u = String(a.username).toUpperCase(); if (seen[u]) return false; seen[u] = 1; return true; });
    var m = document.createElement('div'); m.id = 'wf-sub'; m.className = 'overlay on'; m.style.zIndex = 10070;
    m.innerHTML = '<div class="modal" style="max-width:480px"><div class="modal-title">📨 Mark as submitted</div><div class="modal-sub">' + E(J.name) + ' — ' + E((W.vessel(wf.vessel) || {}).name || '') + '</div>'
      + (miss.length ? '<div class="wf-warn">⚠ ' + miss.length + ' paper' + (miss.length > 1 ? 's are' : ' is') + ' not ready: ' + E(miss.map(function (p) { return p.title; }).slice(0, 4).join(', ')) + (miss.length > 4 ? '…' : '') + '</div>' : '')
      + '<div class="fr2"><div class="fg"><label class="fl">Submitted on</label><input class="fi" type="date" id="ws-on" value="' + td() + '"></div><div class="fg"><label class="fl">Submitted to</label><input class="fi" id="ws-to" data-nocaps value="' + E(J.office) + '"></div></div>'
      + '<div class="fg"><label class="fl">Receipt / inward No.</label><input class="fi" id="ws-ref" data-nocaps></div><div class="fg"><label class="fl">Receiving copy (photo or PDF)</label><input class="fi" type="file" id="ws-ack" accept="image/*,.pdf"></div>'
      + '<div class="fr2"><div class="fg"><label class="fl">Who follows it up?</label><select class="fi" id="ws-own"><option value="' + E(String(window.CU && CU.username || '').toUpperCase()) + '">Me</option>' + ppl.map(function (a) { return '<option value="' + E(String(a.username).toUpperCase()) + '">' + E(a.name || a.username) + '</option>'; }).join('') + '</select></div>'
      + '<div class="fg"><label class="fl">Chase if nothing in</label><select class="fi" id="ws-ch"><option value="3">3 days</option><option value="7" selected>7 days</option><option value="15">15 days</option><option value="0">don’t chase</option></select></div></div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'wf-sub\').remove()">Cancel</button><button class="btn btn-primary" id="ws-ok">Save</button></div></div>';
    document.body.appendChild(m);
    $i('ws-ok').onclick = function () {
      var on = $i('ws-on').value || td(), ch = +$i('ws-ch').value, f = $i('ws-ack').files[0];
      var fin = function (ack) {
        wf.submit = { on: on, to: $i('ws-to').value.trim(), ref: $i('ws-ref').value.trim(), owner: $i('ws-own').value, chaseOn: ch ? new Date(Date.parse(on + 'T00:00:00') + ch * 864e5).toISOString().slice(0, 10) : '', ack: ack || null, by: me() };
        wf.stage = 1; hist(wf, 'submitted to ' + wf.submit.to + (wf.submit.ref ? ' (ref ' + wf.submit.ref + ')' : ''));
        /* the register record (Mobilisation / Voyage permission) as Applied */
        if (J.register && typeof TW_REGISTERS !== 'undefined' && TW_REGISTERS[J.register]) {
          var col = TW_REGISTERS[J.register].col, x = W.ctx(wf); DB[col] = DB[col] || [];
          if (!wf.regId) { var r = { id: (typeof uid === 'function' ? uid() : 'r' + Date.now()), vessel: wf.vessel, status: 'Applied', appliedDate: on, appliedTo: wf.submit.to, refNo: wf.submit.ref, fromPort: W.get(wf, 'FROM_PORT', x), toPort: W.get(wf, 'TO_PORT', x), docs: ack ? [Object.assign({ key: 'application', label: 'Receiving copy' }, ack)] : [], workFile: wf.id, _created: new Date().toISOString(), _createdBy: me(), _by: me(), _ts: new Date().toISOString() };
            DB[col].push(r); wf.regId = r.id; sync([col]); }
        }
        if (wf.submit.owner && wf.submit.owner !== String(window.CU && CU.username || '').toUpperCase()) try { twNotify(wf.submit.owner, '📁 Work file to follow up: ' + J.name, (W.vessel(wf.vessel) || {}).name + ' — submitted ' + on + ' to ' + wf.submit.to, '/', 'wf-' + wf.id); } catch (e) {}
        save(wf); log('Work file submitted: ' + J.name + ' — ' + (W.vessel(wf.vessel) || {}).name, 'var(--accent)'); m.remove(); renderPage(); toast('Submitted ✓', 'var(--ok)');
      };
      if (!f) return fin(null); toast('Uploading the receiving copy…'); up([f], 'workfiles/' + wf.vessel, function (u) { fin(u[0] || null); });
    };
  };
  window.twWfAck = function (id, inp) { var wf = W.byId(id), f = inp.files && inp.files[0]; if (!wf || !f) return; up([f], 'workfiles/' + wf.vessel, function (u) { if (!u[0]) return; wf.submit = wf.submit || {}; wf.submit.ack = u[0]; hist(wf, 'receiving copy added'); save(wf); renderPage(); }); };
  window.twWfStage = function (id, how) {
    var wf = W.byId(id); if (!wf) return; var J = W.JOBS[wf.job];
    if (how === 'reopen') { wf.done = false; wf.stage = Math.max(1, J.stages.length - 2); hist(wf, 'reopened'); }
    else { wf.stage = Math.min(J.stages.length - 1, (wf.stage || 0) + 1); hist(wf, J.stages[wf.stage]); }
    save(wf); renderPage();
  };
  window.twWfReceived = function (id, inp) {
    var wf = W.byId(id), fs = inp.files ? [].slice.call(inp.files) : []; if (!wf || !fs.length) return; var J = W.JOBS[wf.job];
    toast('Uploading…');
    up(fs, 'workfiles/' + wf.vessel, function (u) {
      if (!u.length) { uiAlert('Upload failed — please try again.'); return; }
      wf.received = { on: td(), files: u, by: me() }; wf.stage = J.stages.length - 1; wf.done = true; wf.doneAt = new Date().toISOString(); hist(wf, J.stages[J.stages.length - 1] + ' — ' + u.length + ' document(s)');
      W.toVault(wf, u, J.name + ' — received');
      save(wf); log('Work file finished: ' + J.name + ' — ' + (W.vessel(wf.vessel) || {}).name, 'var(--ok)'); renderPage();
      if (wf.regId && J.register && typeof twAppReceive === 'function') setTimeout(function () { if (confirm('Open the ' + J.name + ' register entry to mark it RECEIVED (number, copy, NDC)?')) { try { showPage(J.register); } catch (e) {} setTimeout(function () { twAppReceive(J.register, wf.regId); }, 400); } }, 300);
      else if (wf.job === 'survey') toast('Tip: add the new survey certificate in Certificates so its expiry is tracked', 'var(--accent)');
    });
  };
  /* files go into a "WORK FILES" folder of the vessel in the Vault */
  W.toVault = function (wf, files, label) {
    DB.vaultFolders = Array.isArray(DB.vaultFolders) ? DB.vaultFolders : [];
    var F = DB.vaultFolders.filter(function (f) { return f && f.vessel === wf.vessel && f.name === 'WORK FILES'; })[0];
    if (!F) { F = { id: (typeof uid === 'function' ? uid() : 'vf' + Date.now()), vessel: wf.vessel, name: 'WORK FILES', files: [], by: me(), at: new Date().toISOString() }; DB.vaultFolders.push(F); }
    files.forEach(function (f) { F.files.push({ name: (label ? label + ' — ' : '') + f.name, data: f.url, url: f.url, type: f.type || '', at: new Date().toISOString(), by: me(), workFile: wf.id }); });
    sync(['vaultFolders']);
  };

  /* ───────────── ✏️ a letter: view, click a yellow blank to fill ───────────── */
  window.twWfLetter = function (id, lk) {
    var wf = W.byId(id); if (!wf) return; var Lt = W.LETTERS[lk] || { t: lk };
    var old = $i('wf-let'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'wf-let'; m.className = 'overlay on'; m.style.zIndex = 10070;
    var draw = function () {
      var x = W.ctx(wf), keys = W.keysOf(wf, lk), empty = keys.filter(function (k) { return !W.get(wf, k, x); });
      m.innerHTML = '<div class="modal wf-lm"><div class="modal-title">' + E(Lt.t) + '</div><div class="modal-sub">' + (empty.length ? '<b style="color:#b45309">' + empty.length + ' yellow blank' + (empty.length > 1 ? 's' : '') + '</b> — tap one to fill it. Vessel and company details are saved for next time.' : '✅ Everything is filled from TugWatch.')
        + (/survey_annex/.test(lk) ? ' Tap any cell of the equipment record to change it — it is kept for next year.' : '') + '</div>'
        + '<div class="modal-body wf-paper">' + (Lt.lh && !wf.noLh ? '<div class="wf-lhp">' + (letterhead(x.c) || '<i>(letterhead)</i>') + '</div>' : '') + W.render(wf, lk, 'edit') + '</div>'
        + '<div class="modal-footer">' + (/survey_annex/.test(lk) ? '<button class="btn btn-ghost" id="wf-anx-good">Fill empty conditions with GOOD</button>' : '') + '<button class="btn btn-outline" onclick="twWfPack(\'' + id + '\',\'' + lk + '\')">🖨 Print this one</button><button class="btn btn-primary" onclick="document.getElementById(\'wf-let\').remove();twRenderWorkFiles()">Done</button></div></div>';
      m.querySelectorAll('.wf-b[data-k]').forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-k'); if (k === '@port') { twWfPorts(); return; } ask(k); }; });
      m.querySelectorAll('.wf-b[data-anx]').forEach(function (b) { b.onclick = function () { askAnx(b.getAttribute('data-anx'), b.textContent.trim()); }; });
      m.querySelectorAll('.wf-b[data-k="@ENG"]').forEach(function (b) { b.onclick = function () { twWfEngines(wf.vessel, wf.id); }; });
      var g = $i('wf-anx-good'); if (g) g.onclick = function () { var v = W.vessel(wf.vessel), a = W.fd(v).annex = W.fd(v).annex || {}; (window.TW_WF_ANNEX || []).forEach(function (c) { if (!a[c.k] && /condition/i.test(colName(c))) a[c.k] = 'GOOD'; }); sync(['vessels']); draw(); };
    };
    var colName = function (c) { var hdr = { 1: 'number', 2: 'condition', 3: 'location' }; return /Accommodation|Escape|Wash|Toilet|Galley|Mess|Water tanks|Heating|Berth|Access|Lighting|guards|Guard rails|Non-slip|Ladders|Noise|Foam/.test(c.item) ? (c.col === 1 ? 'condition' : 'comment') : hdr[c.col] || ''; };
    var ask = function (k) {
      var K = W.KEYS[k] || [k], cur = W.get(wf, k);
      if (k === 'MASTER_SURVEY' || k === 'DRIVER_SURVEY') { document.getElementById('wf-let').remove(); toast('Choose them under “Details for the letters”', 'var(--accent)'); return; }
      var v = prompt(K[0] + (K[1] === 'v' ? ' (saved on the vessel)' : K[1] === 'c' ? ' (saved on the company)' : ''), cur || '');
      if (v == null) return; W.setVal(wf, k, v.trim()); save(wf, K[1] === 'v' ? ['vessels'] : K[1] === 'c' ? ['companies'] : []); draw();
    };
    var askAnx = function (k, cur) { var v = prompt('Value', cur === '\u00a0' ? '' : cur); if (v == null) return; var vs = W.vessel(wf.vessel); W.fd(vs).annex = W.fd(vs).annex || {}; W.fd(vs).annex[k] = v.trim(); sync(['vessels']); draw(); };
    document.body.appendChild(m); draw();
  };
  function letterhead(co) { try { return (typeof twLhHeaderHtml === 'function' && twLhHeaderHtml(co)) || (typeof generateCompanyLetterheadHeader === 'function' ? generateCompanyLetterheadHeader(co) : ''); } catch (e) { return ''; } }
  function letterfoot(co) { try { return (typeof twLhFooterHtml === 'function' && twLhFooterHtml(co)) || ''; } catch (e) { return ''; } }

  /* ⚙️ engines editor */
  window.twWfEngines = function (vid, wfid) {
    var v = W.vessel(vid); if (!v) return; var list = JSON.parse(JSON.stringify(W.engines(v)));
    var old = $i('wf-eng'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'wf-eng'; m.className = 'overlay on'; m.style.zIndex = 10080;
    var F = [['side', 'Which engine'], ['serial', 'Serial No.'], ['model', 'Model (e.g. CUMMINS KT 19 M3 – 600 BHP)'], ['maker', 'Made by'], ['year', 'Year of make'], ['cyl', 'Cylinders'], ['bore', 'Bore (mm)'], ['stroke', 'Stroke (mm)'], ['bhp', 'BHP']];
    var draw = function () {
      m.innerHTML = '<div class="modal" style="max-width:720px"><div class="modal-title">⚙️ Engines — ' + E(v.name) + '</div><div class="modal-sub">Used in Registry Form No. 1 and No. 2. Saved on the vessel.</div><div class="modal-body" style="padding:0">'
        + list.map(function (e, i) { return '<div class="wf-box"><div class="wf-bh">' + E(e.side || 'Engine ' + (i + 1)) + (list.length > 1 ? ' <button class="btn btn-ghost btn-sm" data-rm="' + i + '">✕</button>' : '') + '</div><div class="wf-fields">' + F.map(function (f) { return '<div class="fg"><label class="fl">' + f[1] + '</label><input class="fi" data-i="' + i + '" data-f="' + f[0] + '" data-nocaps value="' + E(e[f[0]] || '') + '"></div>'; }).join('') + '</div></div>'; }).join('')
        + '<button class="btn btn-outline btn-sm" id="we-add">＋ Add engine</button>' + (list.length > 1 ? ' <button class="btn btn-ghost btn-sm" id="we-copy">Copy engine 1 details to the others (except serial)</button>' : '')
        + '</div><div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'wf-eng\').remove()">Cancel</button><button class="btn btn-primary" id="we-ok">Save</button></div></div>';
      var read = function () { m.querySelectorAll('[data-f]').forEach(function (i) { list[+i.getAttribute('data-i')][i.getAttribute('data-f')] = i.value.trim(); }); };
      $i('we-add').onclick = function () { read(); list.push({ side: list.length === 1 ? 'STARBOARD SIDE ENGINE' : 'ENGINE ' + (list.length + 1) }); draw(); };
      var cp = $i('we-copy'); if (cp) cp.onclick = function () { read(); list.slice(1).forEach(function (e) { ['model', 'maker', 'year', 'cyl', 'bore', 'stroke', 'bhp'].forEach(function (k) { if (!e[k]) e[k] = list[0][k]; }); }); draw(); };
      m.querySelectorAll('[data-rm]').forEach(function (b) { b.onclick = function () { read(); list.splice(+b.getAttribute('data-rm'), 1); draw(); }; });
      $i('we-ok').onclick = function () { read(); W.fd(v).engines = list; sync(['vessels']); log('Engine details saved — ' + v.name); m.remove(); if ($i('wf-let')) $i('wf-let').remove(); renderPage(); };
    };
    document.body.appendChild(m); draw();
  };

  /* ───────────── 🖨 the pack ───────────── */
  var PACK_CSS = '@page{size:A4;margin:12mm 14mm}body{font-family:"Times New Roman",Georgia,serif;font-size:13.5px;color:#111;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}'
    + '.pg{page-break-after:always;position:relative;min-height:250mm}.pg:last-child{page-break-after:auto}.lh img{max-width:100%}.lhf{margin-top:18px}'
    + 'p{margin:0 0 9px;line-height:1.45}.wf-r{text-align:right}.wf-c{text-align:center;margin:0 0 12px;line-height:1.5}.wf-j{text-align:justify}.wf-sub{font-weight:bold;text-decoration:underline}'
    + 'table{border-collapse:collapse;width:100%;margin:0 0 10px}td,th{border:1px solid #444;padding:4px 6px;vertical-align:top;font-size:12.5px;text-align:left}'
    + 'table.wf-kv td:first-child{width:46%}table.wf-2s td{border:0;padding:14px 6px;width:50%}'
    + '.wf-sign{margin-top:22px;page-break-inside:avoid}.wf-sigimg{position:relative;height:84px}.wf-s-img{max-height:72px;max-width:200px;position:absolute;left:0;bottom:0}.wf-s-stamp{max-height:96px;max-width:120px;position:absolute;left:170px;bottom:-8px;opacity:.9}.wf-s-gap{display:inline-block;height:60px}'
    + '.wf-seal{text-align:right}.wf-seal .wf-sigimg{display:inline-block;width:320px}'
    + '.att{text-align:center}.att img{max-width:100%;max-height:255mm;object-fit:contain}.encl{position:absolute;right:0;top:-6mm;font:11px Arial,sans-serif;color:#555}'
    + 'h1,h2,h3,h4,h5,h6{font-size:13px;margin:2px 0;font-weight:bold;line-height:1.35}th{background:none}'
    + '.idx td{font-size:13px}#bar{position:sticky;top:0;background:#0f172a;color:#fff;padding:10px 14px;font:13px system-ui,sans-serif;display:flex;gap:10px;align-items:center;z-index:9}#bar button{font:inherit;border:0;border-radius:8px;padding:7px 14px;background:#2563eb;color:#fff;font-weight:700;cursor:pointer}'
    + '@media print{#bar{display:none}}@media screen{body{background:#e5e7eb}.pg{background:#fff;width:182mm;margin:12px auto;padding:14mm;box-shadow:0 2px 10px rgba(0,0,0,.15)}}';
  function pdfImages(url) {
    var lib = window.pdfjsLib; if (!lib) return Promise.resolve(null);
    try { if (!lib.GlobalWorkerOptions.workerSrc) lib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js'; } catch (e) {}
    var getBlob = /^data:|^blob:/.test(url) ? fetch(url).then(function (r) { return r.blob(); }) : (typeof twDocBlob === 'function' ? twDocBlob(url) : fetch(url).then(function (r) { return r.blob(); }));
    return getBlob.then(function (b) { return b.arrayBuffer(); }).then(function (buf) { return lib.getDocument({ data: new Uint8Array(buf) }).promise; }).then(function (pdf) {
      var out = [], i = 1;
      var next = function () { if (i > Math.min(pdf.numPages, 30)) return out; return pdf.getPage(i++).then(function (pg) { var vp = pg.getViewport({ scale: 1.6 }), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; return pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise.then(function () { out.push(c.toDataURL('image/jpeg', 0.82)); return next(); }); }); };
      return next();
    }).catch(function () { return null; });
  }
  function isImg(f) { return /^image\//.test(f.type || '') || /\.(png|jpe?g|gif|webp|bmp)(\?|#|$)/i.test(f.name + ' ' + f.url) || /^data:image/.test(f.url); }
  function isPdf(f) { return /pdf/i.test(f.type || '') || /\.pdf(\?|#|$)/i.test(f.name + ' ' + String(f.url).split('?')[0]) || /^data:application\/pdf/.test(f.url); }
  W.pdfImages = pdfImages; W.isImg = isImg; W.isPdf = isPdf; W.PACK_CSS = PACK_CSS;
  W.buildPack = function (wf, only, cb) {
    var J = W.JOBS[wf.job], x = W.ctx(wf), co = x.c, items = J.items.map(function (it) { return W.paper(wf, it); }).filter(function (p) { return !p.na && (!only || p.letter === only || p.k === only); });
    if (only && !items.length) items = [{ letter: only, title: (W.LETTERS[only] || {}).t || only, files: [] }];
    var pages = [], n = 0, idx = [];
    var head = letterhead(co), foot = letterfoot(co);
    var tasks = items.map(function (p) {
      return function () {
        n++; var no = n, chunks = [];
        if (p.letter) {
          var Lt = W.LETTERS[p.letter] || {}, lh = Lt.lh && !wf.noLh;
          chunks.push('<div class="pg">' + (lh ? '<div class="lh">' + head + '</div>' : '') + W.render(wf, p.letter, 'print') + (lh && foot ? '<div class="lhf">' + foot + '</div>' : '') + '</div>');
          if (p.notary && p.files && p.files.length) p.files.forEach(function (f) { if (isImg(f)) chunks.push('<div class="pg att"><span class="encl">Encl. ' + no + ' — notarized</span><img src="' + E(f.url) + '"></div>'); });
          idx.push([no, p.title, 'written by TugWatch']); pages.push(chunks.join('')); return Promise.resolve();
        }
        var fl = p.files || [];
        if (!fl.length) { idx.push([no, p.title, p.kind === 'email' ? p.note : 'NOT ATTACHED']); return Promise.resolve(); }
        idx.push([no, p.title, fl.length + ' file' + (fl.length > 1 ? 's' : '')]);
        return fl.reduce(function (pr, f) {
          return pr.then(function () {
            if (isImg(f)) { chunks.push('<div class="pg att"><span class="encl">Encl. ' + no + ' — ' + E(p.title) + '</span><img src="' + E(String(f.url).split('#')[0]) + '"></div>'); return; }
            if (isPdf(f)) return pdfImages(f.url).then(function (imgs) {
              if (imgs && imgs.length) imgs.forEach(function (d) { chunks.push('<div class="pg att"><span class="encl">Encl. ' + no + ' — ' + E(p.title) + '</span><img src="' + d + '"></div>'); });
              else chunks.push('<div class="pg"><span class="encl">Encl. ' + no + '</span><p><b>' + E(p.title) + '</b></p><p>Could not be added here — print this file separately: ' + E(f.name) + '</p></div>');
            });
            chunks.push('<div class="pg"><span class="encl">Encl. ' + no + '</span><p><b>' + E(p.title) + '</b></p><p>Print this file separately: ' + E(f.name) + '</p></div>');
          });
        }, Promise.resolve()).then(function () { pages.push(chunks.join('')); });
      };
    });
    tasks.reduce(function (pr, t) { return pr.then(t); }, Promise.resolve()).then(function () {
      var title = J.name + ' — ' + ((x.v || {}).name || '') + ' — ' + W.get(wf, 'DATE', x);
      var index = only ? '' : '<div class="pg"><div class="wf-c"><b style="font-size:16px">' + E(J.name.toUpperCase()) + ' — ' + E(W.get(wf, 'VESSEL', x)) + ' (' + E(W.get(wf, 'REG_NO', x)) + ')</b><br>' + E(W.get(wf, 'COMPANY', x)) + ' · ' + E(W.get(wf, 'DATE_LONG', x)) + '</div>'
        + '<p><b>Enclosures</b></p><table class="idx"><tr><th style="width:9%">No.</th><th>Document</th><th style="width:28%">Note</th></tr>' + idx.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + E(r[1]) + '</td><td' + (/NOT ATTACHED/.test(r[2]) ? ' style="color:#b91c1c;font-weight:bold"' : '') + '>' + E(r[2]) + '</td></tr>'; }).join('') + '</table></div>';
      var html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + E(title) + '</title><style>' + PACK_CSS + '</style></head><body><div id="bar"><b>📁 ' + E(title) + '</b><span style="flex:1"></span><span>Choose “Save as PDF” to keep a copy</span><button onclick="print()">🖨 Print / Save as PDF</button></div>' + index + pages.join('') + '</body></html>';
      cb(html, title, idx);
    });
  };
  window.twWfPack = function (id, only) {
    var wf = W.byId(id); if (!wf) return;
    var w = window.open('about:blank#tw-pack', '_blank'); if (!w) { uiAlert('Allow pop-ups for this site to print the pack.'); return; }
    try { w.document.write('<p style="font:15px system-ui;padding:30px">⏳ Putting the pack together…</p>'); } catch (e) {}
    W.buildPack(wf, only, function (html) { w.document.open(); w.document.write(html); w.document.close(); if (!only) { hist(wf, 'pack printed'); save(wf); } });
  };
  window.twWfWord = function (id) {
    var wf = W.byId(id); if (!wf) return; var J = W.JOBS[wf.job], x = W.ctx(wf);
    var letters = J.items.map(function (it) { return W.paper(wf, it); }).filter(function (p) { return p.letter && !p.na; });
    var body = letters.map(function (p) { var Lt = W.LETTERS[p.letter] || {}; return (Lt.lh && !wf.noLh ? letterhead(x.c) : '') + W.render(wf, p.letter, 'print') + '<br clear=all style="mso-special-character:line-break;page-break-before:always">'; }).join('');
    var html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><style>@page{size:21cm 29.7cm;margin:1.5cm}body{font-family:"Times New Roman";font-size:12pt}table{border-collapse:collapse;width:100%}td,th{border:1px solid #444;padding:3px 5px}.wf-r{text-align:right}.wf-c{text-align:center}.wf-sub{font-weight:bold;text-decoration:underline}.wf-s-img,.wf-s-stamp{height:70px}</style></head><body>' + body + '</body></html>';
    var b = new Blob(['\ufeff', html], { type: 'application/msword' }), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = (J.name + ' ' + ((x.v || {}).name || '') + ' ' + W.get(wf, 'DATE', x)).replace(/[^A-Za-z0-9 ._-]+/g, '') + '.doc'; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 500);
    hist(wf, 'letters downloaded for Word'); save(wf);
  };
  window.twWfSaveVault = function (id) {
    var wf = W.byId(id); if (!wf) return; toast('Putting the pack together…');
    W.buildPack(wf, null, function (html, title) {
      var f = new File([html], title.replace(/[^A-Za-z0-9 ._-]+/g, '') + '.html', { type: 'text/html' });
      up([f], 'workfiles/' + wf.vessel, function (u) {
        if (!u[0]) { uiAlert('Could not save — try again.'); return; }
        (wf.packs = wf.packs || []).push({ name: u[0].name, url: u[0].url, at: new Date().toISOString(), by: me() });
        W.toVault(wf, u, ''); hist(wf, 'pack saved in the Vault'); save(wf); renderPage(); toast('Saved in the Vault › WORK FILES ✓', 'var(--ok)');
      });
    });
  };
  /* ✉️ no-dues e-mail to every port officer */
  window.twWfNoDues = function (id, k) {
    var wf = W.byId(id); if (!wf) return; var x = W.ctx(wf), to = W.ports().map(function (p) { return p.emails; }).filter(Boolean).join(',');
    var sub = 'No dues certificate — ' + W.get(wf, 'VESSEL', x) + ' (' + W.get(wf, 'REG_NO', x) + ')';
    var body = 'Respected Sir,\n\nWe request you to kindly confirm that there are no dues pending at your port against our vessel ' + W.get(wf, 'VESSEL', x) + ', Reg. No. ' + W.get(wf, 'REG_NO', x) + ', as the ownership of the vessel is being transferred from ' + W.get(wf, 'SELLER_NAME', x) + ' to ' + W.get(wf, 'BUYER_NAME', x) + '.\n\nKindly issue a no dues certificate / confirmation at the earliest.\n\nThanking you,\nFor, ' + W.get(wf, 'SELLER_NAME', x) + '\nAuthorised Signatory';
    var old = $i('wf-nd'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'wf-nd'; m.className = 'overlay on'; m.style.zIndex = 10075;
    m.innerHTML = '<div class="modal" style="max-width:560px"><div class="modal-title">✉️ No-dues e-mail to all port officers</div><div class="modal-sub">' + (to ? 'To: ' + E(to) : '⚠ No port e-mails yet — add them in ⚓ Ports &amp; offices') + '</div>'
      + '<div class="fg"><label class="fl">Subject</label><input class="fi" id="nd-s" data-nocaps value="' + E(sub) + '"></div><div class="fg"><label class="fl">Message (change as you like)</label><textarea class="fi" id="nd-b" rows="11" data-nocaps>' + E(body) + '</textarea></div>'
      + '<div class="fr2"><div class="fg"><label class="fl">Replies received (number of ports)</label><input class="fi" id="nd-r" inputmode="numeric" value="' + E(((wf.papers || {})[k] || {}).replies || '') + '"></div></div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'wf-nd\').remove()">Close</button><button class="btn btn-outline" id="nd-save">Save replies</button><button class="btn btn-primary" id="nd-go">Open in e-mail</button></div></div>';
    document.body.appendChild(m);
    var mark = function (sent) { wf.papers = wf.papers || {}; var p = wf.papers[k] = wf.papers[k] || {}; if (sent) p.sent = td(); p.replies = $i('nd-r').value.trim(); save(wf); };
    $i('nd-save').onclick = function () { mark(false); m.remove(); renderPage(); };
    $i('nd-go').onclick = function () { location.href = 'mailto:' + encodeURIComponent(to).replace(/%2C/g, ',') + '?subject=' + encodeURIComponent($i('nd-s').value) + '&body=' + encodeURIComponent($i('nd-b').value); mark(true); hist(wf, 'no-dues e-mail opened'); save(wf); setTimeout(function () { m.remove(); renderPage(); }, 400); };
  };

  /* ───────────── ⚓ ports & offices ───────────── */
  window.twWfPorts = function (openId) {
    var old = $i('wf-ports'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'wf-ports'; m.className = 'overlay on'; m.style.zIndex = 10075;
    var draw = function (edit) {
      var ps = W.ports();
      if (edit) {
        var p = ps.filter(function (x) { return x.id === edit; })[0] || { id: '', name: '', bank: {}, distances: {} }, b = p.bank || {}, master = isMaster();
        m.innerHTML = '<div class="modal" style="max-width:640px"><div class="modal-title">⚓ ' + (p.id ? E(p.name) : 'New port') + '</div><div class="modal-body" style="padding:0">'
          + '<div class="fr2"><div class="fg"><label class="fl">Port name</label><input class="fi" id="pp-name" value="' + E(p.name) + '"></div><div class="fg"><label class="fl">GMB group (e.g. Jamnagar, Porbandar)</label><input class="fi" id="pp-group" data-nocaps value="' + E(p.group || '') + '"></div></div>'
          + '<div class="fg"><label class="fl">Voyage letters go to the CNO, GMB at… (city)</label><input class="fi" id="pp-cno" data-nocaps value="' + E(p.cno || '') + '"></div>'
          + '<div class="fr2"><div class="fg"><label class="fl">Port Officer — address lines (registry, mortgage, PLD letters)</label><textarea class="fi" id="pp-po" rows="3" data-nocaps>' + E(p.portOfficer || '') + '</textarea></div><div class="fg"><label class="fl">Payment letter addressed to</label><textarea class="fi" id="pp-pay" rows="3" data-nocaps>' + E(p.payTo || '') + '</textarea></div></div>'
          + '<div class="fg"><label class="fl">Port officer e-mails (for no-dues)</label><input class="fi" id="pp-em" data-nocaps value="' + E(p.emails || '') + '"></div>'
          + '<div class="wf-gh">🏦 Bank details for online payments ' + (master ? '' : '<small>(only the Master can change these)</small>') + (p.bankAt ? '<small> · checked ' + E(typeof fmtDate === 'function' ? fmtDate(p.bankAt) : p.bankAt) + ' by ' + E(p.bankBy || '') + '</small>' : '') + '</div>'
          + '<div class="fr2">' + [['pp-bn', 'Beneficiary name', b.name], ['pp-ba', 'Account No.', b.account], ['pp-bi', 'IFSC', b.ifsc], ['pp-bb', 'Bank & branch', b.bank]].map(function (f) { return '<div class="fg"><label class="fl">' + f[1] + '</label><input class="fi" id="' + f[0] + '" data-nocaps value="' + E(f[2] || '') + '"' + (master ? '' : ' disabled') + '></div>'; }).join('') + '</div>'
          + '<div class="wf-gh">🧭 Distances from this port</div><div id="pp-dist">' + Object.keys(p.distances || {}).map(function (t) { var d = p.distances[t]; return '<div class="wf-dr"><input class="fi" value="' + E(t) + '" data-d="to"><input class="fi" value="' + E(d.nm) + '" data-d="nm" placeholder="NM"><input class="fi" value="' + E(d.hrs) + '" data-d="hrs" placeholder="hrs"></div>'; }).join('') + '</div><button class="btn btn-ghost btn-sm" id="pp-add">＋ Add a route</button>'
          + '<div class="fg"><label class="fl">Notes / what is different at this port</label><textarea class="fi" id="pp-notes" rows="3" data-nocaps>' + E(p.notes || '') + '</textarea></div>'
          + '</div><div class="modal-footer"><button class="btn btn-ghost" id="pp-back">← Back</button><button class="btn btn-primary" id="pp-ok">Save port</button></div></div>';
        $i('pp-back').onclick = function () { draw(); };
        $i('pp-add').onclick = function () { $i('pp-dist').insertAdjacentHTML('beforeend', '<div class="wf-dr"><input class="fi" data-d="to" placeholder="To port"><input class="fi" data-d="nm" placeholder="NM"><input class="fi" data-d="hrs" placeholder="hrs"></div>'); };
        $i('pp-ok').onclick = function () {
          var nm = $i('pp-name').value.trim().toUpperCase().replace(/\s+PORT$/, ''); if (!nm) { uiAlert('Name the port.'); return; }
          if (!p.id) { p.id = 'p-' + nm.toLowerCase().replace(/[^a-z0-9]+/g, '-'); DB.ports.push(p); }
          p.name = nm; p.group = $i('pp-group').value.trim(); p.cno = $i('pp-cno').value.trim(); p.portOfficer = $i('pp-po').value.trim(); p.payTo = $i('pp-pay').value.trim(); p.emails = $i('pp-em').value.trim(); p.notes = $i('pp-notes').value.trim();
          if (master) {
            var nb = { name: $i('pp-bn').value.trim(), account: $i('pp-ba').value.trim(), ifsc: $i('pp-bi').value.trim().toUpperCase(), bank: $i('pp-bb').value.trim() };
            if (JSON.stringify(nb) !== JSON.stringify(p.bank || {})) { log('Bank details changed for ' + nm + ' port: a/c ' + (nb.account ? '…' + nb.account.slice(-4) : '—') + ' ' + nb.ifsc, '#b45309'); p.bank = nb; }
            p.bankAt = td(); p.bankBy = me();
          }
          var d = {}; $i('pp-dist').querySelectorAll('.wf-dr').forEach(function (r) { var t = r.querySelector('[data-d=to]').value.trim().toUpperCase(); if (t) d[t] = { nm: +r.querySelector('[data-d=nm]').value || '', hrs: +r.querySelector('[data-d=hrs]').value || '' }; }); p.distances = d;
          sync(['ports']); toast('Port saved ✓', 'var(--ok)'); draw();
        };
        return;
      }
      m.innerHTML = '<div class="modal" style="max-width:640px"><div class="modal-title">⚓ Ports &amp; offices</div><div class="modal-sub">Which office each letter goes to, bank details for payments, distances. Mobilisation, initial registry and carving &amp; marking always go to the CNO, GMB Gandhinagar.</div><div class="modal-body" style="padding:0">'
        + ps.map(function (p) { return '<div class="wf-pr ok" style="cursor:pointer" data-p="' + E(p.id) + '"><span class="wf-pn">⚓</span><div class="wf-pm"><b>' + E(p.name) + '</b><small>' + E([p.group && 'group ' + p.group, p.cno && 'voyage → CNO ' + p.cno, p.bank && p.bank.account ? 'bank …' + String(p.bank.account).slice(-4) : 'no bank details', Object.keys(p.distances || {}).length + ' routes'].filter(Boolean).join(' · ')) + '</small></div><div class="wf-pa"><button class="btn btn-ghost btn-sm">Edit</button></div></div>'; }).join('')
        + '</div><div class="modal-footer"><button class="btn btn-outline" id="pp-new">＋ Add a port</button><button class="btn btn-primary" onclick="document.getElementById(\'wf-ports\').remove();twRenderWorkFiles()">Done</button></div></div>';
      m.querySelectorAll('[data-p]').forEach(function (r) { r.onclick = function () { draw(r.getAttribute('data-p')); }; });
      $i('pp-new').onclick = function () { draw('new'); };
    };
    document.body.appendChild(m); draw(openId);
  };
  /* 🚢 vessel details for forms: what is still empty, per vessel */
  window.twWfVesselDetails = function (vid) {
    var old = $i('wf-vd'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'wf-vd'; m.className = 'overlay on'; m.style.zIndex = 10075;
    var vkeys = Object.keys(W.KEYS).filter(function (k) { return W.KEYS[k][1] === 'v' && !/MASTER_SURVEY|DRIVER_SURVEY/.test(k); });
    var draw = function () {
      var vs = L('vessels'), cur = W.vessel(vid) || vs[0]; if (!cur) { m.innerHTML = '<div class="modal"><div class="modal-title">No vessels yet</div></div>'; return; }
      var dummy = { id: '_', job: 'registry', vessel: cur.id, values: {} }, x = W.ctx(dummy);
      var miss = vkeys.filter(function (k) { return !W.get(dummy, k, x); });
      m.innerHTML = '<div class="modal" style="max-width:760px"><div class="modal-title">🚢 Vessel details for forms</div><div class="modal-sub">Fill these once — every work file uses them. Saved on the vessel.</div>'
        + '<div class="fg"><select class="fi" id="vd-v">' + vs.map(function (v) { var d2 = { id: '_', job: 'registry', vessel: v.id, values: {} }, x2 = W.ctx(d2), n = vkeys.filter(function (k) { return !W.get(d2, k, x2); }).length; return '<option value="' + E(v.id) + '"' + (v.id === cur.id ? ' selected' : '') + '>' + E(v.name) + ' — ' + (n ? n + ' missing' : 'complete ✓') + '</option>'; }).join('') + '</select></div>'
        + '<div class="modal-body" style="padding:0"><div class="wf-fields">' + vkeys.map(function (k) { var val = W.get(dummy, k, x); return '<div class="fg"><label class="fl">' + E(W.KEYS[k][0]) + '</label><input class="fi' + (val ? '' : ' wf-empty-in') + '" data-k="' + k + '" data-nocaps value="' + E(val) + '"></div>'; }).join('') + '</div>'
        + '<div class="wf-gh">⚙️ Engines <button class="btn btn-ghost btn-sm" id="vd-eng">Edit engines</button></div>' + W.engines(cur).map(function (e) { return '<div class="wf-eng">' + E(e.side) + ': ' + E([e.model, e.maker, e.serial && 'Sr ' + e.serial, e.year].filter(Boolean).join(' · ') || '— not filled —') + '</div>'; }).join('')
        + '</div><div class="modal-footer"><span style="flex:1;font-size:12.5px;color:var(--t3)">' + (miss.length ? miss.length + ' still empty' : 'Complete ✓') + '</span><button class="btn btn-primary" onclick="document.getElementById(\'wf-vd\').remove();twRenderWorkFiles()">Done</button></div></div>';
      $i('vd-v').onchange = function () { vid = this.value; draw(); };
      $i('vd-eng').onclick = function () { twWfEngines(cur.id); };
      m.querySelectorAll('[data-k]').forEach(function (i) { i.onchange = function () { W.setVal(dummy, i.getAttribute('data-k'), i.value.trim()); sync(['vessels']); i.classList.toggle('wf-empty-in', !i.value.trim()); }; });
    };
    document.body.appendChild(m); draw();
  };

  /* ───────────── alerts: chase submitted work files ───────────── */
  if (typeof twAlertItems === 'function') {
    var oAI = twAlertItems;
    twAlertItems = window.twAlertItems = function () {
      var list = oAI.apply(this, arguments);
      try {
        W.files().forEach(function (wf) {
          if (wf.done || !wf.submit || !wf.submit.chaseOn || wf.submit.chaseOn > td()) return;
          var J = W.JOBS[wf.job], v = W.vessel(wf.vessel) || {};
          list.unshift({ key: 'wf|' + wf.id, kind: 'Work file', icon: J.icon, what: J.name + ' — nothing back since ' + (typeof fmtDate === 'function' ? fmtDate(wf.submit.on) : wf.submit.on), who: v.name, date: wf.submit.on, days: null, sev: 'urgent', page: PG, note: wf.submit.owner ? 'follow-up: ' + wf.submit.owner : '', ack: typeof twAlAckOf === 'function' ? twAlAckOf('wf|' + wf.id) : null });
          if (wf.submit.chased !== td() && wf.submit.owner) { wf.submit.chased = td(); try { twNotify(wf.submit.owner, '⏰ Chase: ' + J.name, v.name + ' — submitted ' + wf.submit.on + ', nothing received yet.', '/', 'wfc-' + wf.id); } catch (e) {} try { saveDB(); } catch (e) {} }
        });
      } catch (e) {}
      return list;
    };
    try { if (typeof TW_AL_KINDS !== 'undefined') TW_AL_KINDS['Work file'] = '📁'; } catch (e) {}
  }

  /* ───────────── menu + page ───────────── */
  var addNav = setInterval(function () {
    var dash = $i('p-dashboard'), anchor = document.querySelector('.nav-item[data-page="doc-cycles"]') || document.querySelector('.nav-item[data-page="vault"]');
    if (!dash || !anchor) return;
    if (!$i('p-' + PG)) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-' + PG; dash.parentNode.appendChild(d); }
    if (!document.querySelector('.nav-item[data-page="' + PG + '"]')) { var n = document.createElement('div'); n.className = 'nav-item'; n.setAttribute('data-page', PG); n.innerHTML = '<span style="width:18px;text-align:center;font-size:14px">📁</span>Work Files'; anchor.parentNode.insertBefore(n, anchor); }
    try { PAGE_HOOKS[PG] = 'twRenderWorkFiles'; PAGE_TITLES[PG] = 'Work Files'; if (ALWAYS_VISIBLE_PAGES.indexOf(PG) < 0) { /* not for everyone by default — given in the Access Map */ } if (typeof TW_PAGE_COLLECTIONS !== 'undefined') TW_PAGE_COLLECTIONS[PG] = ['workFiles', 'ports']; } catch (e) {}
    clearInterval(addNav);
  }, 700);
  /* live: re-draw when another device changes a work file */
  var lastSig = '';
  TWUI.ensure('work-files-refresh', function () { var p = $i('p-' + PG); if (!p || !p.classList.contains('on') || document.querySelector('#wf-let,#wf-new,#wf-sub,#wf-eng,#wf-ports,#wf-vd,#wf-nd')) return; var s = JSON.stringify(DB.workFiles || []).length + '|' + (DB.workFiles || []).map(function (f) { return f && f._ts; }).join(); if (lastSig && s !== lastSig) renderPage(); lastSig = s; });

  var st = document.createElement('style');
  st.textContent = '.wf-hb{display:flex;gap:6px;flex-wrap:wrap;align-items:center}#p-work-files .page-hdr{flex-wrap:wrap;gap:10px}'
    + '.wf-due{display:grid;gap:6px;margin:0 0 12px}.wf-due>div{display:flex;gap:10px;align-items:center;flex-wrap:wrap;background:#fff7ed;border:1px solid #fed7aa;border-radius:12px;padding:8px 12px;font-size:13px}.wf-due span{color:#9a3412;flex:1}'
    + '.wf-tabs{display:flex;gap:6px;margin:0 0 12px}.wf-tabs button{border:1px solid var(--b2);background:var(--s1,#fff);border-radius:999px;padding:5px 12px;font-size:12.5px;font-weight:700;cursor:pointer;color:inherit}.wf-tabs button.on{background:var(--accent,#2563eb);border-color:var(--accent,#2563eb);color:#fff}'
    + '.wf-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px}.wf-card{display:grid;grid-template-columns:42px minmax(0,1fr) auto;gap:10px;align-items:center;background:var(--s1,#fff);border:1px solid var(--b1,#eef0f3);border-radius:16px;padding:12px 14px;cursor:pointer;transition:box-shadow .15s,transform .15s}.wf-card:hover{box-shadow:0 8px 24px rgba(15,23,42,.08);transform:translateY(-1px)}'
    + '.wf-ci{font-size:26px;text-align:center}.wf-cm b{display:block;font-size:14px}.wf-cm small{display:block;font-size:11.5px;color:var(--t3)}.wf-bar{height:6px;background:var(--s2,#f1f5f9);border-radius:6px;overflow:hidden;margin:6px 0 2px}.wf-bar i{display:block;height:100%;background:linear-gradient(90deg,#22c55e,#16a34a)}'
    + '.wf-stage{font-size:11px;font-weight:800;border-radius:999px;padding:3px 10px;background:#eff6ff;color:#1d4ed8;white-space:nowrap}.wf-stage.s0{background:#f1f5f9;color:#475569}.wf-stage.done{background:#dcfce7;color:#166534}'
    + '.wf-empty-st{text-align:center;padding:40px 20px;border:2px dashed var(--b2,#e5e7eb);border-radius:18px;color:var(--t3)}.wf-empty-st b{display:block;color:var(--t1);font-size:16px;margin:6px 0}'
    + '.wf-jobs{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px}.wf-job{display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto auto;column-gap:8px;align-items:center;border:1.5px solid var(--b2,#e5e7eb);border-radius:14px;padding:10px;cursor:pointer}.wf-job input{display:none}.wf-job span{grid-row:1/3;font-size:24px}.wf-job b{font-size:13px}.wf-job small{font-size:10.5px;color:var(--t3)}.wf-job:has(input:checked){border-color:var(--accent,#2563eb);background:#eff6ff}'
    + '.wf-top{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 10px}.wf-tt{flex:1;min-width:200px;font-size:19px;font-weight:800}.wf-tt small{display:block;font-size:12px;font-weight:600;color:var(--t3)}.wf-act{display:flex;gap:6px;flex-wrap:wrap}'
    + '.wf-steps{display:flex;align-items:center;gap:0;flex-wrap:wrap;margin:0 0 10px}.wf-steps span{font-size:12px;font-weight:800;padding:5px 12px;border-radius:999px;background:var(--s2,#f1f5f9);color:var(--t3)}.wf-steps span.on{background:var(--accent,#2563eb);color:#fff}.wf-steps span.done{background:#dcfce7;color:#166534}.wf-steps i{width:18px;height:2px;background:var(--b2,#e5e7eb)}'
    + '.wf-stp{background:var(--s1,#fff);border:1px solid var(--b1,#eef0f3);border-radius:14px;padding:10px 14px;font-size:13px;margin:0 0 12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}.wf-stp.done{background:#f0fdf4;border-color:#bbf7d0}.wf-stb{display:flex;gap:6px;margin-left:auto;flex-wrap:wrap}'
    + '.wf-cols{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:12px;align-items:start}@media(max-width:980px){.wf-cols{grid-template-columns:minmax(0,1fr)}}'
    + '.wf-box{background:var(--s1,#fff);border:1px solid var(--b1,#eef0f3);border-radius:16px;padding:12px 14px;margin:0 0 12px}.wf-bh{display:flex;justify-content:space-between;align-items:center;gap:8px;font-weight:800;font-size:14px;margin:0 0 8px}.wf-bh span{font-size:11.5px;font-weight:800;color:#166534;background:#f0fdf4;border-radius:999px;padding:2px 10px}.wf-bh span.warn{color:#b45309;background:#fff7ed}'
    + '.wf-pr{display:grid;grid-template-columns:28px minmax(0,1fr) auto;gap:8px;align-items:center;padding:7px 8px;border-radius:12px;border:1px solid var(--b1,#eef0f3);margin:0 0 6px;border-left:4px solid #f59e0b}.wf-pr.ok{border-left-color:#16a34a}.wf-pr.na{opacity:.55;border-left-color:#94a3b8}'
    + '.wf-pn{width:24px;height:24px;border-radius:50%;background:var(--s2,#f1f5f9);display:inline-flex;align-items:center;justify-content:center;font-size:11.5px;font-weight:800}.wf-pm b{display:block;font-size:13px}.wf-pm small{font-size:11.5px;color:var(--t3);overflow-wrap:anywhere}.wf-pa{display:flex;gap:4px;align-items:center;flex-wrap:wrap;justify-content:flex-end}.wf-pa .btn{padding:4px 8px!important;font-size:11.5px!important;min-height:0!important}'
    + '.wf-ck{display:inline-flex;gap:5px;align-items:center;font-size:12.5px;margin:2px 8px 2px 0;cursor:pointer}.wf-ck small{color:var(--t3)}.wf-two{display:grid;grid-template-columns:1fr 1fr;gap:10px}.wf-two .wf-ck{display:flex}@media(max-width:600px){.wf-two{grid-template-columns:1fr}.wf-pr{grid-template-columns:24px minmax(0,1fr)}.wf-pa{grid-column:1/-1;justify-content:flex-start}}'
    + '.wf-warn{background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;border-radius:12px;padding:8px 12px;font-size:12.5px;margin:0 0 8px}.wf-mut{font-size:12px;color:var(--t3)}'
    + '.wf-gh{font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.6px;color:var(--t3);margin:12px 0 6px;display:flex;align-items:center;gap:6px}.wf-gh .btn{text-transform:none;letter-spacing:0}.wf-fields{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:2px 10px}'
    + '.wf-sc{font-size:9.5px;font-weight:800;text-transform:uppercase;background:var(--s2,#f1f5f9);border-radius:6px;padding:1px 5px;color:var(--t3)}.wf-empty-in{background:#fffbeb!important;border-color:#fcd34d!important}.wf-sig{display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap}.wf-sig .fg{flex:1;min-width:200px;margin:0}'
    + '.wf-eng{font-size:12.5px;padding:3px 0;color:var(--t2)}.wf-h{font-size:12.5px;padding:3px 0;border-bottom:1px solid var(--b1,#eef0f3)}.wf-h small{color:var(--t3)}.wf-dr{display:grid;grid-template-columns:2fr 1fr 1fr;gap:6px;margin:0 0 6px}'
    + '.wf-lm{max-width:860px!important;width:96vw}.wf-paper{background:#fff;color:#111;font-family:"Times New Roman",Georgia,serif;font-size:14px;line-height:1.45;border:1px solid #e5e7eb;border-radius:8px;padding:22px 26px!important}.wf-paper p{margin:0 0 9px}.wf-paper table{border-collapse:collapse;width:100%;margin:0 0 10px}.wf-paper td,.wf-paper th{border:1px solid #555;padding:3px 6px;font-size:12.5px;vertical-align:top}.wf-paper h1,.wf-paper h2,.wf-paper h3,.wf-paper h4,.wf-paper h5,.wf-paper h6{font-size:13px!important;margin:2px 0!important;font-weight:bold!important;line-height:1.35!important;letter-spacing:0!important;color:#111!important;background:none!important;-webkit-text-fill-color:#111!important}.wf-paper th{background:none!important;color:#111!important;font-size:12.5px!important;text-transform:none!important;letter-spacing:0!important}.wf-paper .wf-r{text-align:right}.wf-paper .wf-c{text-align:center}.wf-paper .wf-sub{font-weight:bold;text-decoration:underline}.wf-paper table.wf-2s td{border:0}.wf-lhp{margin:-8px -10px 12px;opacity:.95}.wf-lhp img{max-width:100%}'
    + '.wf-b{background:#ecfdf5;border-bottom:2px solid #34d399;cursor:pointer;border-radius:3px;padding:0 2px}.wf-b.wf-empty{background:#fef3c7;border-bottom-color:#f59e0b;color:#92400e;font-style:italic;font-size:.9em}.wf-b:hover{outline:2px solid #2563eb}.wf-anx{display:inline-block;min-width:30px}'
    + '.wf-sigimg{position:relative;height:84px}.wf-s-img{max-height:70px;max-width:190px;position:absolute;left:0;bottom:0}.wf-s-stamp{max-height:90px;max-width:110px;position:absolute;left:160px;bottom:-6px;opacity:.9}.wf-seal{text-align:right}.wf-seal .wf-sigimg{display:inline-block;width:300px}';
  document.head.appendChild(st);
})();
