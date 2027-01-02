/* ═══════════════════════════════════════════════════════════════════════
   9.99.66 — final batch before the demo
   🐞 Problem reports, grouped: the same problem reported many times is one
      line with a count, who / which pages / which versions; reports from
      older versions are hidden by default (likely already fixed);
      "📋 Copy all for Claude" puts every open group in one paste;
      "✅ Fixed" closes a whole group.
   🚨 Incident & accident log (page "incidents"): tug, date & time, type,
      severity, where, what happened, people involved, injuries, damage,
      immediate action, photos, follow-up actions with owners and due dates,
      close-out; report to print / PDF; WhatsApp summary.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function L(k) { return (window.DB && Array.isArray(DB[k]) ? DB[k] : []).filter(Boolean); }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function fd(d) { try { return d ? fmtDate(d) : '—'; } catch (e) { return d || '—'; } }
  function vn(id) { try { return vname(id); } catch (e) { return id; } }
  function boss() { return !!(window.CU && /master|admin/.test(CU.role || '')); }
  function me() { return window.CU ? (CU.name || CU.username || '') : ''; }
  function nid() { try { return uid(); } catch (e) { return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); } }
  function save(cols, msg) { try { saveDB(); } catch (e) {} try { TWSync.syncNow(cols || []); } catch (e) {} try { if (msg) audit(msg, 'var(--accent)'); } catch (e) {} }

  /* ═══════════════ 🐞 grouped problem reports ═══════════════ */
  function key(r) { return String(r.what || '').toLowerCase().replace(/[0-9a-f]{8,}|\d+/g, '#').replace(/\s+/g, ' ').trim().slice(0, 140); }
  function techOf(r, k) { var t = (r.tech || []).filter(function (x) { return String(x).indexOf(k + ':') === 0; })[0]; return t ? String(t).slice(k.length + 1).trim() : ''; }
  var SHOW_OLD = false;
  function groups() {
    var cur = window.TW_APP_VERSION || '', G = {};
    L('problemReports').forEach(function (r) {
      var v = techOf(r, 'Version');
      if (!SHOW_OLD && r.auto && v && cur && v !== cur) return;
      var k = (r.status === 'Fixed' ? 'F|' : 'O|') + key(r), g = G[k] || (G[k] = { k: k, what: r.what, fixed: r.status === 'Fixed', n: 0, by: {}, pages: {}, vers: {}, first: r.at, last: r.at, ids: [], auto: !!r.auto, expect: r.expect, tech: r.tech || [], files: [] });
      g.n++; g.ids.push(r.id); if (r.by) g.by[r.by] = 1; var pg = techOf(r, 'Page'); if (pg) g.pages[pg] = 1; if (v) g.vers[v] = 1;
      if (String(r.at) < String(g.first)) g.first = r.at; if (String(r.at) > String(g.last)) { g.last = r.at; g.tech = r.tech || g.tech; }
      (r.files || []).forEach(function (f) { g.files.push(f); });
    });
    return Object.keys(G).map(function (k) { return G[k]; }).sort(function (a, b) { return (a.fixed - b.fixed) || (b.n - a.n) || String(b.last).localeCompare(String(a.last)); });
  }
  function hidden() { var cur = window.TW_APP_VERSION || ''; return L('problemReports').filter(function (r) { var v = techOf(r, 'Version'); return r.auto && v && cur && v !== cur; }).length; }
  function render(host) {
    var G = groups(), open = G.filter(function (g) { return !g.fixed; }), h = hidden();
    host.innerHTML = '<div class="tal-sec" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">🐞 Problem reports — ' + open.length + ' open problem' + (open.length === 1 ? '' : 's')
      + '<span style="display:flex;gap:6px;flex-wrap:wrap">' + (open.length ? '<button class="btn btn-primary btn-sm" onclick="twRpCopyAll()">📋 Copy all for Claude</button>' : '')
      + (h || SHOW_OLD ? '<button class="btn btn-outline btn-sm" onclick="twRpOld()">' + (SHOW_OLD ? 'Hide older versions' : 'Show ' + h + ' from older versions') + '</button>' : '') + '</span></div>'
      + (G.length ? G.map(function (g, i) {
        var by = Object.keys(g.by), pg = Object.keys(g.pages), vs = Object.keys(g.vers);
        return '<div class="tw-hc-rep' + (g.fixed ? ' fixed' : '') + '"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:flex-start"><div style="min-width:0"><b>' + (g.n > 1 ? '<span class="tw-rpg-n">×' + g.n + '</span> ' : '') + E(g.what) + '</b>'
          + '<div style="font-size:11.5px;color:var(--t3);margin-top:3px">' + (g.auto ? '🤖 automatic' : '🙋 reported') + ' · ' + E(by.slice(0, 4).join(', ')) + (by.length > 4 ? ' +' + (by.length - 4) : '') + (pg.length ? ' · page: ' + E(pg.slice(0, 3).join(', ')) : '') + (vs.length ? ' · v' + E(vs.join(', v')) : '') + ' · last ' + E(String(g.last).slice(0, 16).replace('T', ' ')) + '</div>'
          + (g.expect ? '<div style="font-size:12px;margin-top:3px">Expected: ' + E(g.expect) + '</div>' : '')
          + (g.files.length ? '<div style="margin-top:4px">' + g.files.slice(0, 4).map(function (f) { return '<a href="' + E(f.url) + '" target="_blank" rel="noopener" style="font-size:12px;margin-right:8px">📎 ' + E(f.name || 'screenshot') + '</a>'; }).join('') + '</div>' : '')
          + '</div><div style="display:flex;gap:6px;flex:none">' + (g.fixed ? '<span style="font-size:12px;color:var(--ok)">✅ fixed</span>' : '<button class="btn btn-outline btn-sm" onclick="twRpCopyG(' + i + ')">📋 Copy</button><button class="btn btn-outline btn-sm" onclick="twRpFixG(' + i + ')">✅ Fixed</button>') + '</div></div></div>';
      }).join('') : '<div class="empty" style="padding:14px">✅ No problem reports' + (h ? ' from this version' : '') + '.</div>');
    window.__twRpG = G;
  }
  function text(gs) {
    return 'TugWatch problem reports — version ' + (window.TW_APP_VERSION || '?') + ' — ' + td() + '\n\n' + gs.map(function (g, i) {
      return (i + 1) + '. ' + g.what + (g.n > 1 ? '  (×' + g.n + ')' : '') + '\n   ' + (g.auto ? 'automatic' : 'reported by a person') + ' · by ' + Object.keys(g.by).join(', ') + ' · pages: ' + (Object.keys(g.pages).join(', ') || '—') + ' · versions: ' + (Object.keys(g.vers).join(', ') || '—') + ' · last ' + String(g.last).slice(0, 16)
        + (g.expect ? '\n   Expected: ' + g.expect : '') + ((g.tech || []).length ? '\n   ' + g.tech.join('\n   ') : '');
    }).join('\n\n');
  }
  function copy(t) { try { navigator.clipboard.writeText(t); toast('📋 Copied — paste it to Claude', 'var(--ok)'); } catch (e) { prompt('Copy this:', t); } }
  window.twRpCopyAll = function () { copy(text((window.__twRpG || []).filter(function (g) { return !g.fixed; }))); };
  window.twRpCopyG = function (i) { var g = (window.__twRpG || [])[i]; if (g) copy(text([g])); };
  window.twRpFixG = function (i) {
    var g = (window.__twRpG || [])[i]; if (!g) return;
    L('problemReports').forEach(function (r) { if (g.ids.indexOf(r.id) >= 0) { r.status = 'Fixed'; r.fixedOn = td(); r.fixedBy = me(); } });
    save(['problemReports'], 'Problem marked fixed (×' + g.n + '): ' + String(g.what).slice(0, 60)); if (typeof twRenderHealth === 'function') twRenderHealth();
  };
  window.twRpOld = function () { SHOW_OLD = !SHOW_OLD; if (typeof twRenderHealth === 'function') twRenderHealth(); };
  var tH = setInterval(function () {
    if (typeof window.twRenderHealth !== 'function' || window.twRenderHealth.__tw66) return; clearInterval(tH);
    var oH = window.twRenderHealth;
    window.twRenderHealth = function () {
      var r = oH.apply(this, arguments);
      try {
        var p = document.querySelector('.page.on') || document; var secs = [].filter.call(p.querySelectorAll('.tal-sec'), function (s) { return /^Problem reports/.test(s.textContent.trim()); });
        if (secs.length) {
          var s = secs[0], host = document.createElement('div'); host.id = 'tw-rpg';
          var n = s.nextElementSibling; while (n && n.classList.contains('tw-hc-rep')) { var x = n.nextElementSibling; n.remove(); n = x; }
          if (n && n.classList.contains('empty')) n.remove();
          s.parentNode.replaceChild(host, s); render(host);
        }
      } catch (e) { console.warn('rp groups', e); }
      return r;
    };
    window.twRenderHealth.__tw66 = 1; try { twRenderHealth = window.twRenderHealth; } catch (e) {}
  }, 400);
  setTimeout(function () { clearInterval(tH); }, 30000);

  /* ═══════════════ 🚨 incident & accident log ═══════════════ */
  var IP = 'incidents';
  var TYPES = ['Near miss', 'Collision', 'Contact / allision (jetty, ship)', 'Grounding', 'Fire', 'Flooding', 'Man overboard', 'Injury', 'Pollution / oil spill', 'Machinery failure', 'Towline / towing incident', 'Mooring incident', 'Security', 'Other'];
  var SEV = [['nm', 'Near miss', '#0ea5e9'], ['minor', 'Minor', '#16a34a'], ['moderate', 'Moderate', '#d97706'], ['serious', 'Serious', '#dc2626'], ['major', 'Major', '#7f1d1d']];
  function sev(k) { return SEV.filter(function (x) { return x[0] === k; })[0] || SEV[1]; }
  var OLDSEV = { 'Near-Miss': 'nm', 'Near miss': 'nm', Minor: 'minor', Moderate: 'moderate', Serious: 'serious', Critical: 'major', Major: 'major' };
  /* older records (the first incident form) used other field names — read them, and keep writing both so Excel and the monthly report still work */
  function norm(x) {
    if (!x || x.__n) return x;
    try { Object.defineProperty(x, '__n', { value: 1, enumerable: false }); } catch (e) {}
    if (!x.sev) x.sev = OLDSEV[x.severity] || (/near/i.test(x.type || '') ? 'nm' : 'minor');
    if (x.what == null && x.desc != null) x.what = x.desc;
    if (x.where == null && x.location != null) x.where = x.location;
    if (!x.people && x.persons) x.people = String(x.persons).split(',').map(function (s2) { return s2.trim(); }).filter(Boolean);
    if (x.immediate == null && x.action != null) x.immediate = x.action;
    if (!x.by && x.reporter) x.by = x.reporter;
    if (!x.actions) x.actions = x.corrective ? [{ text: x.corrective, owner: '', due: '', done: x.status === 'Closed' }] : [];
    if (x.status !== 'Closed') x.status = x.status || 'Open';
    return x;
  }
  function legacy(d) { d.severity = sev(d.sev)[1].replace('Near miss', 'Near-Miss').replace('Major', 'Critical'); d.desc = d.what; d.location = d.where; d.persons = (d.people || []).join(', '); d.action = d.immediate; d.reporter = d.reporter || d.by; d.corrective = (d.actions || []).map(function (a) { return a.text; }).join('; '); d.reportable = d.reportable || 'No'; }
  function IL() { DB.incidents = Array.isArray(DB.incidents) ? DB.incidents : []; return DB.incidents.filter(Boolean).map(norm); }
  function saveI(d, msg) { if (d) legacy(d); save(['incidents'], msg); badge(); }
  function badge() { var nb = $i('nb-incidents'); if (!nb) return; var n = IL().filter(function (x) { return x.status !== 'Closed'; }).length; nb.textContent = n ? n + ' open' : String(IL().length); nb.style.background = n ? 'var(--err)' : ''; }
  function inc(id) { return IL().filter(function (x) { return x.id === id; })[0]; }
  function addPage(id, label, after, hook) {
    var t = setInterval(function () {
      var dash = $i('p-dashboard'), anchor = document.querySelector('.nav-item[data-page="' + after + '"]') || document.querySelector('.nav-item[data-page="vessels"]'); if (!dash || !anchor) return;
      if (!$i('p-' + id)) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-' + id; dash.parentNode.appendChild(d); }
      if (!document.querySelector('.nav-item[data-page="' + id + '"]')) { var n = document.createElement('div'); n.className = 'nav-item'; n.setAttribute('data-page', id); n.textContent = label; anchor.parentNode.insertBefore(n, anchor.nextSibling); }
      try { PAGE_HOOKS[id] = hook; PAGE_TITLES[id] = label; } catch (e) {}
      try { if (typeof SYSTEM_SEARCH_PAGES !== 'undefined') SYSTEM_SEARCH_PAGES.push({ name: label, keywords: 'incident accident near miss collision injury fire grounding spill', icon: '🚨', page: id, sub: label }); } catch (e) {}
      try { if (typeof TW_PAGE_COLLECTIONS !== 'undefined') TW_PAGE_COLLECTIONS[id] = ['incidents']; } catch (e) {}
      clearInterval(t);
    }, 800);
  }
  var F = { st: 'open', v: '', y: '' };
  window.twIncRender = function () {
    var p = $i('p-' + IP); if (!p) return;
    var all = IL().slice().sort(function (a, b) { return String(b.date + (b.time || '')).localeCompare(String(a.date + (a.time || ''))); });
    var yr = td().slice(0, 4), real = all.filter(function (x) { return x.sev !== 'nm'; });
    var last = real[0], since = last ? Math.max(0, Math.round((Date.parse(td()) - Date.parse(last.date)) / 864e5)) : null;
    var L2 = all.filter(function (x) { return (F.st === 'all' || (F.st === 'open' ? x.status !== 'Closed' : x.status === 'Closed')) && (!F.v || x.vessel === F.v) && (!F.y || String(x.date).slice(0, 4) === F.y); });
    var years = {}; all.forEach(function (x) { years[String(x.date).slice(0, 4)] = 1; });
    var k = function (big, lab, col) { return '<div class="tw-inc-k"><b' + (col ? ' style="color:' + col + '"' : '') + '>' + big + '</b>' + lab + '</div>'; };
    p.innerHTML = '<div class="page-hdr" style="flex-wrap:wrap;gap:8px"><div><div class="page-hdr-title">🚨 Incidents & accidents</div><div style="font-size:12px;color:var(--t3)">Every incident and near miss — what happened, who, damage, actions until closed.</div></div><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-ghost btn-sm" onclick="exportExcel(\'incidents\')">⬇ Excel</button><button class="btn btn-primary" onclick="twIncEdit()">➕ Report an incident</button></div></div>'
      + '<div style="background:#fef2f2;border-radius:10px;padding:8px 13px;margin-bottom:10px;font-size:11.5px;color:#991b1b"><b>ISM Code:</b> log every incident, accident, near miss and hazardous situation, and close it only once the follow-up is done.</div>'
      + '<div class="tw-inc-ks">' + k(since == null ? '—' : since, 'days since the last incident', since != null && since >= 30 ? '#16a34a' : null) + k(all.filter(function (x) { return x.status !== 'Closed'; }).length, 'open', null) + k(all.filter(function (x) { return String(x.date).slice(0, 4) === yr && x.sev !== 'nm'; }).length, 'incidents in ' + yr, null) + k(all.filter(function (x) { return String(x.date).slice(0, 4) === yr && x.sev === 'nm'; }).length, 'near misses in ' + yr, '#0ea5e9') + '</div>'
      + '<div class="tw-inc-f"><select class="fi" onchange="twIncF(\'st\',this.value)">' + [['open', 'Open'], ['closed', 'Closed'], ['all', 'All']].map(function (o) { return '<option value="' + o[0] + '"' + (F.st === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'
      + '<select class="fi" onchange="twIncF(\'v\',this.value)"><option value="">All tugs</option>' + (DB.vessels || []).filter(Boolean).map(function (v) { return '<option value="' + E(v.id) + '"' + (F.v === v.id ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select>'
      + '<select class="fi" onchange="twIncF(\'y\',this.value)"><option value="">All years</option>' + Object.keys(years).sort().reverse().map(function (y) { return '<option' + (F.y === y ? ' selected' : '') + '>' + y + '</option>'; }).join('') + '</select></div>'
      + (L2.length ? '<div class="tw-inc-l">' + L2.map(function (x) {
        var sv = sev(x.sev), acts = x.actions || [], openA = acts.filter(function (a) { return !a.done; }).length;
        return '<div class="tw-inc-r" onclick="twIncView(\'' + E(x.id) + '\')"><span class="tw-inc-sev" style="background:' + sv[2] + '">' + sv[1] + '</span><div style="flex:1;min-width:0"><b>' + E(x.type) + ' — ' + E(vn(x.vessel)) + '</b><div class="tw-inc-s">' + fd(x.date) + (x.time ? ' ' + E(x.time) : '') + (x.where ? ' · ' + E(x.where) : '') + ' · ' + E(String(x.what || '').slice(0, 110)) + '</div></div><div style="text-align:right;flex:none;font-size:12px">' + (x.status === 'Closed' ? '<span style="color:var(--ok)">✅ closed</span>' : '<span style="color:#b45309">● open</span>' + (openA ? '<div>' + openA + ' action' + (openA === 1 ? '' : 's') + ' open</div>' : '')) + '</div></div>';
      }).join('') + '</div>' : '<div class="empty" style="padding:30px">' + (all.length ? 'Nothing matches the filters.' : '✅ No incidents logged yet. Use ➕ Report an incident — near misses too, they show where the next accident could come from.') + '</div>');
  };
  window.twIncF = function (k, v) { F[k] = v; twIncRender(); };
  function ov(id, w, html) { var o = $i(id); if (o) o.remove(); o = document.createElement('div'); o.id = id; o.className = 'overlay on'; o.innerHTML = '<div class="modal" style="max-width:' + w + 'px">' + html + '</div>'; o.onclick = function (e) { if (e.target === o) o.remove(); }; document.body.appendChild(o); return o; }
  window.twIncEdit = function (id) {
    var x = id ? inc(id) : null, v = x || { date: td(), time: new Date().toTimeString().slice(0, 5), sev: 'minor', type: 'Near miss', status: 'Open' };
    var f = function (lab, inner, full) { return '<div class="fg"' + (full ? ' style="grid-column:1/-1"' : '') + '><label class="fl">' + lab + '</label>' + inner + '</div>'; };
    var o = ov('tw-ince', 720, '<div class="modal-title">' + (x ? '✏️ Edit incident' : '🚨 Report an incident') + '</div><div class="modal-sub">Write what you know now — it can be added to later.</div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:0 12px">'
      + f('Tug *', '<select class="fi" data-k="vessel"><option value="">—</option>' + (DB.vessels || []).filter(Boolean).map(function (t) { return '<option value="' + E(t.id) + '"' + (t.id === v.vessel ? ' selected' : '') + '>' + E(t.name) + '</option>'; }).join('') + '</select>')
      + f('Type *', '<select class="fi" data-k="type">' + TYPES.map(function (t) { return '<option' + (t === v.type ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select>')
      + f('Date *', '<input class="fi" type="date" data-k="date" value="' + E(v.date) + '">') + f('Time', '<input class="fi" type="time" data-k="time" value="' + E(v.time || '') + '">')
      + f('Severity', '<select class="fi" data-k="sev">' + SEV.map(function (s2) { return '<option value="' + s2[0] + '"' + (s2[0] === v.sev ? ' selected' : '') + '>' + s2[1] + '</option>'; }).join('') + '</select>')
      + f('Where', '<input class="fi" data-k="where" placeholder="berth, anchorage, channel…" value="' + E(v.where || '') + '">')
      + f('What happened *', '<textarea class="fi" rows="3" data-k="what">' + E(v.what || '') + '</textarea>', 1)
      + f('People involved', '<input class="fi" data-k="people" placeholder="names, separated by commas" value="' + E((v.people || []).join(', ')) + '">', 1)
      + f('Injuries', '<input class="fi" data-k="injuries" placeholder="none / who and what" value="' + E(v.injuries || '') + '">') + f('Damage', '<input class="fi" data-k="damage" placeholder="none / what was damaged" value="' + E(v.damage || '') + '">')
      + f('Immediate action taken', '<textarea class="fi" rows="2" data-k="immediate">' + E(v.immediate || '') + '</textarea>', 1)
      + f('Photos', '<input class="fi fi-file" type="file" id="ince-ph" accept="image/*" multiple capture="environment">', 1) + '</div>'
      + '<div class="modal-footer"><button class="btn btn-outline" onclick="document.getElementById(\'tw-ince\').remove()">Cancel</button><button class="btn btn-primary" id="ince-save">💾 Save</button></div>');
    $i('ince-save').onclick = function () {
      var d = x || { id: nid(), status: 'Open', actions: [], photos: [], by: me(), at: new Date().toISOString() };
      o.querySelectorAll('[data-k]').forEach(function (el) { var k2 = el.getAttribute('data-k'), val = el.value.trim(); d[k2] = k2 === 'people' ? val.split(',').map(function (s2) { return s2.trim(); }).filter(Boolean) : val; });
      if (!d.vessel || !d.date || !d.what) return uiAlert('Tug, date and what happened are needed.');
      var fs = [].slice.call(($i('ince-ph') || {}).files || []);
      var fin = function (ph) {
        d.photos = (d.photos || []).concat(ph || []); d.editedBy = me(); d.editedAt = new Date().toISOString();
        if (!x) { DB.incidents = Array.isArray(DB.incidents) ? DB.incidents : []; DB.incidents.push(d); }
        saveI(d, (x ? 'Incident edited: ' : '🚨 Incident reported: ') + d.type + ' — ' + vn(d.vessel));
        o.remove(); if ($i('p-' + IP) && $i('p-' + IP).classList.contains('on')) twIncRender(); twIncView(d.id);
      };
      if (fs.length && typeof twUploadMany === 'function') { try { toast('Uploading photos…'); } catch (e) {} twUploadMany(fs.map(function (f2) { return { file: f2, key: 'photo', label: f2.name }; }), 'incidents/' + d.id, function (u) { fin((u || []).map(function (y) { return { name: y.name, url: y.url }; })); if ((u || []).length < fs.length) uiAlert('Some photos did not upload — the incident was saved.'); }); }
      else fin([]);
    };
  };
  window.twIncView = function (id) {
    var x = inc(id); if (!x) return; var sv = sev(x.sev), acts = x.actions || [];
    var row = function (l, v) { return v ? '<div class="tw-inc-dr"><span>' + l + '</span><div>' + v + '</div></div>' : ''; };
    ov('tw-incv', 760, '<div class="modal-title"><span class="tw-inc-sev" style="background:' + sv[2] + '">' + sv[1] + '</span> ' + E(x.type) + ' — ' + E(vn(x.vessel)) + '</div><div class="modal-sub">' + fd(x.date) + (x.time ? ' ' + E(x.time) : '') + (x.where ? ' · ' + E(x.where) : '') + ' · reported by ' + E(x.by || '') + ' · ' + (x.status === 'Closed' ? '✅ closed ' + fd(x.closedOn) + (x.closedBy ? ' by ' + E(x.closedBy) : '') : '● open') + '</div>'
      + row('What happened', E(x.what)) + row('People', E((x.people || []).join(', '))) + row('Injuries', E(x.injuries)) + row('Damage', E(x.damage)) + row('Immediate action', E(x.immediate)) + row('Root cause', E(x.cause))
      + ((x.photos || []).length ? '<div class="tw-dl-ph" style="margin:8px 0">' + x.photos.map(function (ph) { return '<a href="' + E(ph.url) + '" target="_blank" rel="noopener"><img src="' + E(ph.url) + '" alt="" loading="lazy" style="width:92px;height:70px;object-fit:cover;border-radius:8px;border:1px solid var(--b1)"></a>'; }).join('') + '</div>' : '')
      + '<div style="font-weight:800;margin:12px 0 6px">Follow-up actions</div>' + (acts.length ? acts.map(function (a, i) { return '<label class="tw-inc-a' + (a.done ? ' done' : '') + '"><input type="checkbox"' + (a.done ? ' checked' : '') + ' onchange="twIncAct(\'' + E(id) + '\',' + i + ',this.checked)"> <span>' + E(a.text) + '</span><small>' + E(a.owner || '') + (a.due ? ' · due ' + fd(a.due) : '') + (a.done ? ' · done ' + fd(a.doneOn) : '') + '</small></label>'; }).join('') : '<div style="font-size:12.5px;color:var(--t3)">None yet.</div>')
      + (x.status !== 'Closed' ? '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><input class="fi" id="inca-t" placeholder="Action — e.g. replace towing hook pin" style="flex:2 1 220px"><input class="fi" id="inca-o" placeholder="Who" style="flex:1 1 110px"><input class="fi" id="inca-d" type="date" style="flex:0 1 150px"><button class="btn btn-outline btn-sm" onclick="twIncAddAct(\'' + E(id) + '\')">➕ Add</button></div>' : '')
      + '<div class="modal-footer" style="flex-wrap:wrap"><button class="btn btn-outline" onclick="twIncReport(\'' + E(id) + '\')">📄 Report</button><button class="btn btn-outline" onclick="twIncWa(\'' + E(id) + '\')">📲 WhatsApp</button><button class="btn btn-outline" onclick="document.getElementById(\'tw-incv\').remove();twIncEdit(\'' + E(id) + '\')">✏️ Edit</button>'
      + (typeof raiseDeficiencyFromIncident === 'function' ? '<button class="btn btn-outline" onclick="raiseDeficiencyFromIncident(\'' + E(id) + '\')">↪ Raise deficiency</button>' : '')
      + (x.status !== 'Closed' ? '<button class="btn btn-primary" onclick="twIncClose(\'' + E(id) + '\')">✅ Close incident</button>' : (boss() ? '<button class="btn btn-outline" onclick="twIncReopen(\'' + E(id) + '\')">↺ Reopen</button>' : '')) + '</div>');
  };
  window.twIncAddAct = function (id) { var x = inc(id); if (!x) return; var t = ($i('inca-t') || {}).value || ''; if (!t.trim()) return; (x.actions = x.actions || []).push({ text: t.trim(), owner: ($i('inca-o') || {}).value || '', due: ($i('inca-d') || {}).value || '', done: false }); saveI(x); twIncView(id); };
  window.twIncAct = function (id, i, on) { var x = inc(id); if (!x || !x.actions || !x.actions[i]) return; x.actions[i].done = on; x.actions[i].doneOn = on ? td() : ''; x.actions[i].doneBy = on ? me() : ''; saveI(x); twIncView(id); if ($i('p-' + IP) && $i('p-' + IP).classList.contains('on')) twIncRender(); };
  window.twIncClose = function (id) {
    var x = inc(id); if (!x) return; var open = (x.actions || []).filter(function (a) { return !a.done; }).length;
    var c = prompt((open ? open + ' action(s) are still open. ' : '') + 'Root cause / lesson learned (one line) — then the incident is closed:', x.cause || ''); if (c === null) return;
    x.cause = c.trim(); x.status = 'Closed'; x.closedOn = td(); x.closedBy = me(); saveI(x, 'Incident closed: ' + x.type + ' — ' + vn(x.vessel)); twIncView(id); if ($i('p-' + IP) && $i('p-' + IP).classList.contains('on')) twIncRender();
  };
  window.twIncReopen = function (id) { var x = inc(id); if (!x) return; x.status = 'Open'; x.closedOn = ''; saveI(x, 'Incident reopened: ' + x.type); twIncView(id); };
  window.twIncWa = function (id) {
    var x = inc(id); if (!x) return; var t = '*🚨 ' + x.type + ' — ' + vn(x.vessel) + '*\n' + fd(x.date) + (x.time ? ' ' + x.time : '') + (x.where ? ' · ' + x.where : '') + ' · ' + sev(x.sev)[1] + '\n\n' + x.what + (x.injuries ? '\nInjuries: ' + x.injuries : '') + (x.damage ? '\nDamage: ' + x.damage : '') + (x.immediate ? '\nAction taken: ' + x.immediate : '') + '\n\nStatus: ' + (x.status === 'Closed' ? 'closed' : 'open');
    try { navigator.clipboard.writeText(t); } catch (e) {} window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(t), '_blank');
  };
  window.twIncReport = function (id) {
    var x = inc(id); if (!x) return; var sv = sev(x.sev);
    var row = function (l, v) { return v ? '<tr><th>' + l + '</th><td>' + v + '</td></tr>' : ''; };
    var h = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Incident report — ' + E(vn(x.vessel)) + ' — ' + E(x.date) + '</title><style>body{font-family:Arial,Helvetica,sans-serif;color:#0f172a;margin:26px;font-size:12.5px}h1{font-size:20px;margin:0;color:#0b2545}h2{font-size:14px;margin:18px 0 6px;color:#0b2545;border-bottom:2px solid #e2e8f0;padding-bottom:3px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #cbd5e1;padding:5px 7px;text-align:left;vertical-align:top}th{background:#f1f5f9;width:170px}.sev{display:inline-block;color:#fff;border-radius:6px;padding:2px 8px;font-size:12px;background:' + sv[2] + '}.ph img{width:180px;height:130px;object-fit:cover;border-radius:6px;margin:4px;border:1px solid #e2e8f0}@media print{.np{display:none}body{margin:12mm}}</style></head><body>'
      + '<div class="np" style="margin-bottom:10px"><button onclick="print()" style="padding:8px 14px;font-size:14px">🖨 Print / Save as PDF</button></div>'
      + '<div style="display:flex;align-items:center;gap:12px"><img src="' + location.origin + '/icons/favicon.svg" width="44" height="44" alt=""><div><h1>Incident report — ' + E(x.type) + '</h1><div style="color:#64748b">' + E(vn(x.vessel)) + ' · ' + fd(x.date) + (x.time ? ' ' + E(x.time) : '') + ' · <span class="sev">' + sv[1] + '</span> · ' + (x.status === 'Closed' ? 'closed ' + fd(x.closedOn) : 'open') + '</div></div></div>'
      + '<h2>Details</h2><table>' + row('Where', E(x.where)) + row('What happened', E(x.what)) + row('People involved', E((x.people || []).join(', '))) + row('Injuries', E(x.injuries)) + row('Damage', E(x.damage)) + row('Immediate action', E(x.immediate)) + row('Root cause / lesson', E(x.cause)) + row('Reported by', E(x.by) + ' · ' + E(String(x.at || '').slice(0, 16).replace('T', ' '))) + '</table>'
      + '<h2>Follow-up actions</h2>' + ((x.actions || []).length ? '<table><tr><th style="width:auto">Action</th><th style="width:auto">Who</th><th style="width:auto">Due</th><th style="width:auto">Done</th></tr>' + x.actions.map(function (a) { return '<tr><td>' + E(a.text) + '</td><td>' + E(a.owner || '') + '</td><td>' + fd(a.due) + '</td><td>' + (a.done ? '✅ ' + fd(a.doneOn) : '—') + '</td></tr>'; }).join('') + '</table>' : '<p>None.</p>')
      + ((x.photos || []).length ? '<h2>Photos</h2><div class="ph">' + x.photos.map(function (ph) { return '<img src="' + E(ph.url) + '" alt="">'; }).join('') + '</div>' : '') + '</body></html>';
    var w = window.open('', '_blank'); if (!w) return uiAlert('Allow pop-ups to open the report.'); w.document.write(h); w.document.close();
  };
  /* the app already has an Incident page (nav + page) — take it over; make one only if it is missing */
  window.renderIncidents = function () { if ($i('p-' + IP)) twIncRender(); badge(); };
  try { var _om = window.openModal; if (typeof _om === 'function') window.openModal = function (id) { if (id === 'm-incident') return twIncEdit(); return _om.apply(this, arguments); }; } catch (e) {}
  try { var _vi = window.viewIncident; window.viewIncident = function (id) { return twIncView(id); }; } catch (e) {}
  if (!document.querySelector('.nav-item[data-page="' + IP + '"]')) addPage(IP, '🚨 Incidents', 'drydock', 'renderIncidents');
  else { try { PAGE_HOOKS[IP] = 'renderIncidents'; PAGE_TITLES[IP] = 'Incidents & accidents'; } catch (e) {} }
  setTimeout(badge, 3000);

  /* ═══════════════ 🔒 bank statements: Master & admins only (9.99.68) ═══════════════ */
  /* staff devices: never keep a copy (it may still be in their saved data from before) */
  setInterval(function () { try { if (window.CU && !boss() && Array.isArray(DB.bankStatements) && DB.bankStatements.length) { DB.bankStatements = []; if (typeof saveToIDB === 'function') saveToIDB(DB); } } catch (e) {} }, 3000);
  try { var _sp = window.showPage; if (typeof _sp === 'function') window.showPage = showPage = function (pg) { if (pg === 'bank-statements' && window.CU && !boss()) { try { uiAlert('Bank statements are for the Master and admins only.'); } catch (e) {} return; } return _sp.apply(this, arguments); }; } catch (e) {}
  function shared() { return FB_DB.ref('tugwatch/bankStatements').once('value').then(function (s) { return s.val(); }); }
  function bsBtn() {
    var pg = $i('p-bank-statements'); if (!pg || !window.CU || CU.role !== 'master' || typeof FB_DB === 'undefined' || !FB_DB) return;
    var hdr = pg.querySelector('.page-hdr'); if (!hdr || $i('tw-bs-move')) return;
    var b = document.createElement('div'); b.id = 'tw-bs-move'; b.style.cssText = 'display:none;width:100%;margin-top:8px;padding:9px 12px;border-radius:10px;background:#eff6ff;color:#1e3a8a;font-size:12.5px';
    b.innerHTML = '🔒 Bank statements now load only for the Master and admins. A shared copy from before is still in the database (staff phones can download it). <button class="btn btn-primary btn-sm" style="margin-left:6px" onclick="twBsFinish()">Remove the shared copy</button>';
    hdr.style.flexWrap = 'wrap'; hdr.appendChild(b);
    shared().then(function (v) { if (v) b.style.display = 'block'; }).catch(function () {});
  }
  setInterval(bsBtn, 2500);
  window.twBsFinish = function () {
    if (!window.CU || CU.role !== 'master') return;
    if (!confirm('Remove the shared copy of bank statements?\n\nA restore point is saved first, and nothing is removed unless every statement is already in the admin-only place.')) return;
    toast('💾 Saving a restore point…');
    Promise.resolve(typeof twCreateCloudRestorePoint === 'function' ? twCreateCloudRestorePoint('Before removing the shared copy of bank statements') : false).then(function (ok) {
      if (!ok) throw new Error('The restore point could not be saved — nothing was removed.');
      return Promise.all([shared(), FB_DB.ref(twAdminColPath('bankStatements')).once('value').then(function (s) { return s.val(); })]);
    }).then(function (r) {
      var arr = function (v) { return (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.keys(v).map(function (k) { return v[k]; }) : []).filter(Boolean); };
      var o = arr(r[0]), n = arr(r[1]), have = {}; n.forEach(function (x) { if (x.id != null) have[x.id] = 1; });
      var missing = o.filter(function (x) { return x.id == null ? n.length < o.length : !have[x.id]; });
      if (missing.length) throw new Error(missing.length + ' statement(s) are not in the admin-only place yet — nothing was removed. Reload TugWatch and try again.');
      return FB_DB.ref('tugwatch/bankStatements').remove().then(function () {
        try { FB_DB.ref('tugwatch_admin/data/_moved/bankStatements').update({ sharedRemovedAt: Date.now(), by: CU.username || CU.name, n: o.length }); } catch (e) {}
        try { audit('🔒 Bank statements: shared copy removed (' + o.length + ' kept in the admin-only place)', 'var(--accent)'); } catch (e) {}
        var b = $i('tw-bs-move'); if (b) b.style.display = 'none'; toast('✅ Done — staff phones no longer receive bank statements');
      });
    }).catch(function (e) { uiAlert(String(e && e.message || e)); });
  };

  /* ═══════════════ 🎖️ crew ranks (9.99.70) ═══════════════
     Ranks went missing because three lists disagreed (add form, edit form, your custom list) and the edit box was
     refilled at different moments. A rank not in the list showed blank — and saving the edit erased it.
     Now: every rank box always contains the person's own rank; "Other (specify)" saves what you typed and adds it to
     your list; the technician-visit form keeps its own roles. */
  function rankOf(c) { return c ? String(c.role || c.rank || c.designation || '').trim() : ''; }
  function rankList() { var L = []; try { L = (typeof getCategories === 'function' ? getCategories('crewRoles') : []) || []; } catch (e) {} return L.slice(); }
  function ensureOpt(sel, val) {
    if (!sel || !val) return; val = String(val);
    var has = [].some.call(sel.options, function (o) { return (o.value || o.text) === val; });
    if (!has) { var o = document.createElement('option'); o.text = val; o.value = val; var other = [].filter.call(sel.options, function (x) { return x.value === 'Other'; })[0]; sel.insertBefore(o, other || null); }
    sel.value = val;
  }
  /* the shared edit box is used by technician visits too — never fill it with crew ranks automatically */
  try { if (typeof SELECT_CAT_MAP !== 'undefined') delete SELECT_CAT_MAP['ed-role']; } catch (e) {}
  /* any list refill keeps the value that was showing, even if it is not in the list */
  try {
    var _fds = window.fillDynamicSelect;
    if (typeof _fds === 'function') window.fillDynamicSelect = fillDynamicSelect = function (id) { var sel = $i(id), cur = sel ? sel.value : ''; var r = _fds.apply(this, arguments); try { if (cur && sel && sel.value !== cur) ensureOpt(sel, cur); } catch (e) {} return r; };
    var _rds = window.refreshDynamicSelects;
    if (typeof _rds === 'function') window.refreshDynamicSelects = refreshDynamicSelects = function (key) { var sel = $i('cr-role'), cur = sel ? sel.value : ''; var r = _rds.apply(this, arguments); try { if (key === 'crewRoles' && cur && sel && sel.value !== cur) ensureOpt(sel, cur); } catch (e) {} return r; };
  } catch (e) {}
  /* crew edit: rank box = your rank list + this person's own rank, already selected */
  try {
    var _oe = window.openEdit;
    if (typeof _oe === 'function') window.openEdit = openEdit = function (mod, idx) {
      var r = _oe.apply(this, arguments);
      try {
        var sel = $i('ed-role'); if (!sel) return r;
        if (mod === 'crew') {
          var c = (DB.crew || [])[idx], own = rankOf(c), L = rankList();
          sel.innerHTML = L.map(function (x) { return '<option>' + E(x) + '</option>'; }).join('');
          ensureOpt(sel, own || L[0] || '');
          if (!own) { var o0 = document.createElement('option'); o0.value = ''; o0.text = '— choose rank —'; sel.insertBefore(o0, sel.firstChild); sel.value = ''; }
        } else if (mod === 'visit') { var v = (DB.visits || [])[idx]; if (v && v.role) ensureOpt(sel, v.role); }
      } catch (e) {}
      return r;
    };
  } catch (e) {}
  /* add crew: "Other (specify)" saves the typed rank (it used to save the word "Other") and remembers it */
  try {
    var _ac = window.addCrew;
    if (typeof _ac === 'function') window.addCrew = addCrew = function () {
      var sel = $i('cr-role'), oth = ($i('cr-role-other') || {}).value || '';
      if (sel && sel.value === 'Other') {
        oth = oth.trim(); if (!oth) return uiAlert('Type the rank in “Specify Role/Rank”.');
        ensureOpt(sel, oth);
        try { DB.customCategories = DB.customCategories || {}; var L = DB.customCategories.crewRoles || rankList(); if (L.indexOf(oth) < 0) { L.push(oth); DB.customCategories.crewRoles = L; } } catch (e) {}
      }
      return _ac.apply(this, arguments);
    };
  } catch (e) {}
  /* records that kept the rank under another name show it too (fills only empty ranks; nothing is overwritten) */
  function fixRanks() {
    try {
      if (!window.CU || !Array.isArray(DB.crew)) return 0;
      var n = 0; DB.crew.forEach(function (c) { if (c && !String(c.role || '').trim() && rankOf(c)) { c.role = rankOf(c); n++; } });
      if (n) save(['crew'], 'Crew ranks filled in from the rank field (' + n + ')');
      return n;
    } catch (e) { return 0; }
  }
  setInterval(fixRanks, 30000); setTimeout(fixRanks, 6000);
  try { var _rc = window.renderCrew; if (typeof _rc === 'function') window.renderCrew = renderCrew = function () { fixRanks(); return _rc.apply(this, arguments); }; } catch (e) {}

  /* ═══════════════ dashboard number tiles open what they count (9.99.71) ═══════════════ */
  var KPI = { 'd-v': function () { go('vessels'); }, 'd-exp': function () { if (window.twDashOpen) twDashOpen('exp'); else go('alerts'); }, 'd-def': function () { go('deficiency'); }, 'd-crew': function () { go('crew'); } };
  function kpiOf(t) { var k = t && t.closest && t.closest('.kpi'); if (!k) return null; var v = k.querySelector('.kpi-val'); return v && KPI[v.id] ? v.id : null; }
  document.addEventListener('click', function (e) { var id = kpiOf(e.target); if (id) { try { KPI[id](); } catch (x) {} } });
  document.addEventListener('keydown', function (e) { if (e.key !== 'Enter' && e.key !== ' ') return; var id = kpiOf(e.target); if (id) { e.preventDefault(); try { KPI[id](); } catch (x) {} } });
  setInterval(function () { Object.keys(KPI).forEach(function (id) { var v = $i(id), k = v && v.closest('.kpi'); if (k && !k.__tw) { k.__tw = 1; k.setAttribute('role', 'button'); k.tabIndex = 0; k.title = 'Open'; k.classList.add('tw-kpi-go'); } }); }, 2000);

  /* ═══════════════ 🧭 Safari: suggestions & Tab key (9.99.74) ═══════════════
     Safari's built-in suggestion list often ignores a click, and its Tab key skips dropdowns and buttons — so it jumped
     out of the form instead of reaching Save. On Safari: our own suggestion list, and Tab walks every field in the form
     (dropdowns and buttons included), reaches Save, and wraps round instead of leaving. */
  var SAF = (function () { try { if (localStorage.getItem('tw_force_safari') === '1') return true; } catch (e) {} var u = navigator.userAgent; return /safari/i.test(u) && !/chrome|chromium|crios|fxios|edg|android/i.test(u); })();
  /* 9.99.87: the same smart list in every browser (it used to be Safari only) */
  if (SAF || true) {
    var SG = null, sgBox = null;
    /* ── names: compare without MT / MV / M.T., dots, double spaces; forgive small typing slips ── */
    function nmKey(v) { return String(v || '').toUpperCase().replace(/\b(M\s*\.?\s*[TV]|MV|MT|M\/[TV])\b\.?/g, ' ').replace(/[^A-Z0-9]+/g, ' ').trim(); }
    function dist(a, b, cap) { /* Damerau–Levenshtein, stops early past cap */
      if (Math.abs(a.length - b.length) > cap) return cap + 1; var d = [], i, j;
      for (i = 0; i <= a.length; i++) { d[i] = [i]; } for (j = 0; j <= b.length; j++) d[0][j] = j;
      for (i = 1; i <= a.length; i++) { var mn = 99; for (j = 1; j <= b.length; j++) { var c = a[i - 1] === b[j - 1] ? 0 : 1; d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); mn = Math.min(mn, d[i][j]); } if (mn > cap) return cap + 1; }
      return d[a.length][b.length];
    }
    function tol(n) { return n <= 3 ? 0 : n <= 6 ? 1 : n <= 11 ? 2 : 3; }
    /* 9.99.87: same name with a slip — compared word by word (INNER ≠ OUTER), words with numbers must match exactly (BURAQ 12 ≠ BURAQ II) */
    function wtol(w) { return /\d/.test(w) ? 0 : w.length <= 4 ? 0 : w.length <= 7 ? 1 : 2; }
    function close(a, b) {
      if (a === b) return 0; if (a.replace(/ /g, '') === b.replace(/ /g, '')) return 1;
      var A = a.split(' '), B = b.split(' '); if (A.length !== B.length) return 99; var tot = 0;
      for (var i = 0; i < A.length; i++) { if (A[i] === B[i]) continue; var t = /\d/.test(A[i] + B[i]) ? 0 : wtol(A[i].length > B[i].length ? A[i] : B[i]); if (!t) return 99; var d = dist(A[i], B[i], t); if (d > t) return 99; tot += d; }
      return tot;
    }
    window.twNameClose = close;
    function kindOf(id) { id = String(id || '').toLowerCase(); return /agent|party|parties/.test(id) ? 'agent' : /ship|vessel|vsl/.test(id) ? 'vessel' : /loc/.test(id) ? 'location' : /purp/.test(id) ? 'purpose' : id; }
    function aliasOf(kind) { try { return ((DB.masterConfig || {}).nameAlias || {})[kind] || {}; } catch (e) { return {}; } }
    /* best spelling for what was typed: exact (ignoring MT/dots) → alias → closest within a few letters */
    function nearest(id, val, opts) {
      var k = nmKey(val); if (!k) return null; var A = aliasOf(kindOf(id)); if (A[k]) return { v: A[k], how: 'alias' };
      var best = null, bd = 99, t = tol(k.length);
      opts.forEach(function (o) { var ok = nmKey(o); if (ok === k) { best = { v: o, how: 'same' }; bd = -1; } else if (bd >= 0) { var d = close(k, ok); if (d < 99 && d < bd) { bd = d; best = { v: o, how: 'typo', d: d }; } } });
      return best;
    }
    window.twNameNearest = nearest; window.twNameKey = nmKey; window.twNameDist = dist;
    function optsOf(dl) {
      var seen = {}, out = [], A = aliasOf(kindOf(dl.id));
      [].forEach.call(dl.options, function (o) { var v = String(o.value || o.text || '').trim(), k = nmKey(v); if (!v || !k || A[k]) return;
        if (seen[k]) { var x = seen[k]; /* same name written two ways — show the capitals / fuller one */ if ((v === v.toUpperCase()) > (x.v === x.v.toUpperCase()) || ((v === v.toUpperCase()) === (x.v === x.v.toUpperCase()) && v.length > x.v.length)) x.v = v; return; }
        seen[k] = { v: v, k: k, l: o.label && o.label !== v ? o.label : '' }; out.push(seen[k]); });
      return out;
    }
    function sgClose() { if (sgBox) sgBox.style.display = 'none'; SG = null; }
    /* 9.99.83: sits exactly under the box, same width — the page zoom used to push it off to the side */
    function sgPlace(inp) {
      var r = inp.getBoundingClientRect(); sgBox.style.left = Math.max(4, r.left) + 'px'; sgBox.style.top = (r.bottom + 2) + 'px'; sgBox.style.width = Math.max(200, r.width) + 'px'; sgBox.style.minWidth = '';
      var b = sgBox.getBoundingClientRect(), L = parseFloat(sgBox.style.left), T = parseFloat(sgBox.style.top), k = b.width && sgBox.offsetWidth ? b.width / sgBox.offsetWidth : 1;
      if (Math.abs(b.left - r.left) > 2 || Math.abs(b.top - (r.bottom + 2)) > 2 || Math.abs(k - 1) > 0.01) {
        var kx = b.left > 0 && L > 0 ? b.left / L : k, ky = b.top > 0 && T > 0 ? b.top / T : k;
        sgBox.style.left = Math.max(4, r.left / kx) + 'px'; sgBox.style.top = ((r.bottom + 2) / ky) + 'px'; sgBox.style.width = Math.max(200, r.width) / k + 'px';
      }
      var b2 = sgBox.getBoundingClientRect(); if (b2.bottom > innerHeight - 6 && r.top > b2.height + 8) sgBox.style.top = (parseFloat(sgBox.style.top) - (b2.height + r.height + 4) / (k || 1)) + 'px';
    }
    /* what you pick is remembered per list, so your usual choices come first */
    function sgUse() { try { return JSON.parse(localStorage.getItem('tw_sg_use') || '{}'); } catch (e) { return {}; } }
    function sgScore(V, q, u, K) {
      var m = !q ? 1 : V === q ? 6 : V.indexOf(q) === 0 || (K && K.indexOf(q) === 0) ? 5 : (' ' + V).indexOf(' ' + q) >= 0 ? 4 : V.indexOf(q) >= 0 ? 3 : q.split(/\s+/).every(function (w) { return (' ' + V).indexOf(' ' + w) >= 0; }) ? 2 : q.split(/\s+/).every(function (w) { return V.indexOf(w) >= 0; }) ? 1 : 0;
      /* a slip in what was typed: compare with the start of the name, a few letters either way */
      if (!m && K && q.length >= 4) { /* a slip while typing: whole words compared, the last (unfinished) word against the start of the name's word */
        var qk = nmKey(q), qw = qk.split(' '), kw = K.split(' ');
        if (close(qk, K) < 99) m = 0.5;
        else if (qw.length <= kw.length) { var ok = true; for (var i = 0; i < qw.length && ok; i++) { var a = qw[i], b = i === qw.length - 1 ? kw[i].slice(0, Math.max(a.length, 1)) : kw[i]; if (a === b) continue; var t = /\d/.test(a + b) ? 0 : (Math.max(a.length, b.length) >= 4 ? 1 : 0) + (Math.max(a.length, b.length) >= 8 ? 1 : 0); ok = t > 0 && dist(a, b, t) <= t; } if (ok) m = 0.5; }
      }
      if (!m) return -1; var x = u[V] || 0; return m * 1000 + Math.min(900, (x.n || 0) * 20 + ((x.t || 0) > Date.now() - 30 * 864e5 ? 100 : 0));
    }
    function sgShow(inp) {
      var dl = $i(inp.getAttribute('data-twl') || ''); if (!dl) return sgClose();
      var q = String(inp.value || '').trim().toUpperCase();
      if (q.length < 2) return sgClose(); /* nothing until 2 letters are typed */
      var all = optsOf(dl);
      var U = sgUse()[inp.getAttribute('data-twl')] || {};
      all.forEach(function (x, i) { x.s = sgScore(x.v.toUpperCase(), q, U, x.k); x.i = i; if (x.s >= 0) x.s += Math.max(0, 60 - i); /* the page can put the most fitting ones first */ });
      var hit = all.filter(function (x) { return x.s >= 0; }).sort(function (a, b) { return b.s - a.s || a.i - b.i; }).slice(0, 6);
      if (!hit.length || (hit.length === 1 && nmKey(hit[0].v) === nmKey(q) && hit[0].v.toUpperCase() === q)) return sgClose();
      if (!sgBox) { sgBox = document.createElement('div'); sgBox.id = 'tw-sg'; document.body.appendChild(sgBox); }
      var keep = SG && SG.inp === inp && SG.q === q ? SG.sel : (q ? 0 : -1); SG = { inp: inp, list: hit, q: q, sel: Math.min(keep, hit.length - 1) }; /* typed something → the best match is ready for Enter / Tab */
      sgBox.innerHTML = hit.map(function (x, i) { return '<div data-i="' + i + '" class="' + (i === SG.sel ? 'on' : '') + '">' + E(x.v) + (x.l ? '<small>' + E(x.l) + '</small>' : '') + '</div>'; }).join('');
      [].forEach.call(sgBox.children, function (d) { d.onmousedown = function (e) { e.preventDefault(); SG.sel = +d.getAttribute('data-i'); sgPick(); }; });
      sgBox.style.display = 'block'; sgPlace(inp);
    }
    function sgPick() {
      if (!SG || SG.sel < 0) return false; var x = SG.list[SG.sel], inp = SG.inp; sgClose(); if (!x) return false;
      try { var A = sgUse(), id = inp.getAttribute('data-twl') || '', K = x.v.toUpperCase(); A[id] = A[id] || {}; A[id][K] = { n: ((A[id][K] || {}).n || 0) + 1, t: Date.now() }; localStorage.setItem('tw_sg_use', JSON.stringify(A)); } catch (e) {}
      inp.value = x.v; sgMute = 1; try { inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); } finally { sgMute = 0; } sgClose(); return true;
    }
    document.addEventListener('focusin', function (e) {
      var t = e.target; if (!t || t.tagName !== 'INPUT') return;
      var id = t.getAttribute('list'); if (id && !/^(date|time|datetime-local|month|week|color|range|number|checkbox|radio|file)$/i.test(t.type)) { if (!t.hasAttribute('data-twl')) t.setAttribute('data-twl', id); /* keep the box's own list — never swap it for another */ t.removeAttribute('list'); t.setAttribute('autocomplete', 'off'); }
      if (t.hasAttribute('data-twl')) sgShow(t);
    }, true);
    var sgMute = 0;
    window.addEventListener('input', function (e) { if (!sgMute && e.target && e.target.hasAttribute && e.target.hasAttribute('data-twl')) sgShow(e.target); }, true);
    /* another part of TugWatch turns typing into capitals and stops the typing event — so also refresh when a key is let go */
    window.addEventListener('keyup', function (e) { var t = e.target; if (!t || !t.hasAttribute || !t.hasAttribute('data-twl') || /^(Arrow|Enter|Tab|Escape|Shift|Meta|Control|Alt)/.test(e.key)) return; sgShow(t); }, true);
    document.addEventListener('focusout', function (e) { if (SG && e.target === SG.inp) setTimeout(function () { if (SG && document.activeElement !== SG.inp) sgClose(); }, 150); }, true);
    window.addEventListener('keydown', function (e) {
      if (!SG || e.target !== SG.inp) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); SG.sel = (SG.sel + (e.key === 'ArrowDown' ? 1 : -1) + SG.list.length + 1) % (SG.list.length + 1); if (SG.sel === SG.list.length) SG.sel = -1; sgShow(SG.inp); }
      else if (e.key === 'Enter') { if (SG.sel >= 0) { e.preventDefault(); e.stopPropagation(); sgPick(); } else sgClose(); }
      else if (e.key === 'Tab') { if (SG.sel >= 0 && !e.shiftKey) sgPick(); else sgClose(); }
      else if (e.key === 'Escape') { e.stopPropagation(); sgClose(); }
    }, true);
    /* 9.99.87: leaving a name box — "Did you mean …?" for a slip, a quiet note for a new name */
    function chipOff(inp) { if (inp && inp.__twNc) { inp.__twNc.remove(); inp.__twNc = null; } }
    function checkName(inp) {
      chipOff(inp); var dl = $i(inp.getAttribute('data-twl') || ''), val = String(inp.value || '').trim(); if (!dl || !val || inp.disabled || inp.readOnly) return;
      var O = optsOf(dl).map(function (x) { return x.v; }); if (!O.length) return;
      var n = nearest(dl.id, val, O), kind = kindOf(dl.id), d = document.createElement('div'); d.className = 'tw-slip tw-nmchip';
      if (n && n.v !== val && (n.how !== 'same' || n.v.toUpperCase() !== val.toUpperCase() || true)) {
        if (n.how === 'same' && n.v.toUpperCase() === val.toUpperCase()) { inp.value = n.v; return; } /* only capitals differ — just tidy it */
        d.innerHTML = '✍️ Did you mean <b>' + E(n.v) + '</b>? <button type="button">Use it</button><button type="button" class="x">Keep mine</button>';
        d.querySelector('button').onclick = function () { inp.value = n.v; sgMute = 1; try { inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); } finally { sgMute = 0; } chipOff(inp); };
        d.querySelector('.x').onclick = function () { chipOff(inp); };
      } else if (!n && /^(agent|vessel|location|purpose)$/.test(kind)) {
        d.innerHTML = '➕ New ' + kind + ' — it will be saved as typed'; d.style.opacity = '.85';
        setTimeout(function () { if (inp.__twNc === d) chipOff(inp); }, 4000);
      } else return;
      var fg = inp.closest('.fg'); if (fg) fg.appendChild(d); else inp.insertAdjacentElement('afterend', d); inp.__twNc = d; /* inside the field's own block, never as an extra grid cell */
    }
    document.addEventListener('focusout', function (e) { var t = e.target; if (t && t.hasAttribute && t.hasAttribute('data-twl')) setTimeout(function () { if (document.activeElement !== t) checkName(t); }, 180); }, true);
    document.addEventListener('focusin', function (e) { var t = e.target; if (t && t.__twNc) chipOff(t); }, true);
    window.twCheckName = checkName;
    window.addEventListener('scroll', function () { if (SG) sgPlace(SG.inp); }, true);
    window.addEventListener('resize', sgClose);

    /* Tab walks the whole form and stays inside it */
    var FOC = 'input:not([type=hidden]):not([disabled]),select:not([disabled]),textarea:not([disabled]),button:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])';
    function seen(el) { if (!el || !el.getClientRects().length) return false; var cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none'; }
    function formOf(t) { var c = t.closest('.modal, #twmf, [role="dialog"], .tw-form'); if (!c) return null; var ov = c.closest('.overlay'); if (ov && !ov.classList.contains('on') && getComputedStyle(ov).display === 'none') return null; return c; }
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab' || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      var t = e.target, c = t && t.closest ? formOf(t) : null; if (!c) return;
      var L = [].filter.call(c.querySelectorAll(FOC), function (el) { return seen(el) && !el.closest('#tw-sg'); }); if (L.length < 2) return;
      var i = L.indexOf(t); if (i < 0) return;
      var n = L[(i + (e.shiftKey ? -1 : 1) + L.length) % L.length];
      e.preventDefault(); n.focus(); try { if (n.select && /^(INPUT|TEXTAREA)$/.test(n.tagName) && !/^(checkbox|radio|file|date|time)$/i.test(n.type)) n.select(); } catch (x) {}
    }, false);
  }

  /* ═══════════════ browser AutoFill off inside TugWatch forms (9.99.75) ═══════════════
     Safari (and Chrome) offered things typed elsewhere — e.g. crew names in “Trade name”. TugWatch's own suggestions stay;
     the sign-in page is left alone so saved logins still fill. */
  document.addEventListener('focusin', function (e) {
    var t = e.target; if (!t || (t.tagName !== 'INPUT' && t.tagName !== 'TEXTAREA')) return;
    if (t.closest('#login-screen, form[data-login], .tw-login') || /^(password|hidden|checkbox|radio|file|submit|button)$/i.test(t.type || '')) return;
    if (t.getAttribute('autocomplete') !== 'off') t.setAttribute('autocomplete', 'off');
    if (!t.hasAttribute('autocorrect') && t.tagName === 'INPUT') t.setAttribute('autocorrect', 'off');
  }, true);

  var st = document.createElement('style');
  st.textContent = '#tw-sg{position:fixed;z-index:2147483000;display:none;box-sizing:border-box;background:var(--s1,#fff);border:1px solid var(--b1,#e5e7eb);border-radius:10px;box-shadow:0 12px 30px rgba(0,0,0,.18);max-height:300px;overflow:auto;font-size:13.5px;padding:3px}#tw-sg div{padding:8px 11px;cursor:pointer;border-radius:7px;display:flex;flex-direction:column}#tw-sg div.on,#tw-sg div:hover{background:rgba(22,128,176,.12)}#tw-sg small{color:var(--t3);font-size:11px}#tw-af{z-index:2147483000!important}'
    + '.tw-kpi-go{cursor:pointer;transition:transform .12s,box-shadow .12s}.tw-kpi-go:hover{transform:translateY(-1px);box-shadow:0 6px 18px rgba(15,23,42,.10)}.tw-kpi-go:focus-visible{outline:2px solid #1680B0;outline-offset:2px}'
    + '.tw-inc-ks{display:flex;flex-wrap:wrap;gap:10px;margin:6px 0 12px}.tw-inc-k{border:1px solid var(--b1);border-radius:12px;padding:9px 14px;background:var(--s1,#fff);color:var(--t3);font-size:12px;min-width:120px}.tw-inc-k b{display:block;font-size:22px;color:var(--t1)}'
    + '.tw-inc-f{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px}.tw-inc-f .fi{width:auto;min-width:130px}'
    + '.tw-inc-r{display:flex;gap:12px;align-items:center;padding:11px 13px;border:1px solid var(--b1);border-radius:12px;margin-bottom:8px;background:var(--s1,#fff);cursor:pointer}.tw-inc-r:hover{border-color:#93c5fd}.tw-inc-s{font-size:12px;color:var(--t3);margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.tw-inc-sev{display:inline-block;color:#fff;border-radius:8px;padding:3px 9px;font-size:11.5px;font-weight:700;flex:none}'
    + '.tw-inc-dr{display:flex;gap:12px;padding:6px 0;border-bottom:1px solid var(--b1);font-size:13px}.tw-inc-dr span{flex:0 0 140px;color:var(--t3)}'
    + '.tw-inc-a{display:flex;gap:8px;align-items:baseline;padding:5px 0;font-size:13px}.tw-inc-a small{color:var(--t3);margin-left:auto;font-size:11.5px}.tw-inc-a.done span{text-decoration:line-through;color:var(--t3)}'
    + '.tw-rpg-n{display:inline-block;background:#fee2e2;color:#b91c1c;border-radius:999px;padding:0 7px;font-size:11.5px;margin-right:4px}[data-theme=dark] .tw-rpg-n{background:#7f1d1d;color:#fecaca}';
  document.head.appendChild(st);
})();
