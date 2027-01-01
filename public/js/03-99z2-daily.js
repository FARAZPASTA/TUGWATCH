/* ═══════════════════════════════════════════════════════════════════════
   9.95.0 — 📝 Daily tug report (V14) · works without signal (V17)
   One form per tug per day, made for the phone:
   where the tug is · status · job · M/E and D.G times · hour meters · diesel
   · crew on board · problems with photos.
   Saving it:
   • writes the day into the fuel log (same checks as the daily engine log)
   • arrived / sailed today → Port of Call register
   • a breakdown → Repairs (engine breakdowns)
   • crew on board → days on board this month (for attendance / salary)
   Without signal everything is kept on the phone; photos are kept too and
   sent by themselves when the signal comes back.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var PG = 'daily-report';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function L(k) { return (window.DB && DB[k] || []).filter(Boolean); }
  function arr(k) { if (!Array.isArray(DB[k])) DB[k] = (DB[k] && typeof DB[k] === 'object' ? Object.keys(DB[k]).map(function (q) { return DB[k][q]; }).filter(Boolean) : []); /* 9.99.76: convert, never wipe */ return DB[k]; }
  function U() { return typeof uid === 'function' ? uid() : '_' + Math.random().toString(36).slice(2, 9); }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function fd(d) { try { return d ? fmtDate(d) : ''; } catch (e) { return d || ''; } }
  function me() { return (window.CU && CU.name) || ''; }
  function who() { return (window.CU && (CU.username || CU.name)) || 'x'; }
  function num(x) { var v = parseFloat(String(x == null ? '' : x).replace(/,/g, '')); return isNaN(v) ? null : v; }
  function up(s) { return String(s || '').toUpperCase().replace(/\s+/g, ' ').trim(); }
  function save(cols, what) { try { saveDB(); } catch (e) {} try { TWSync.syncNow(cols || []); } catch (e) {} if (what) try { audit(what, 'var(--accent)'); } catch (e) {} }
  function addD(d, k) { return new Date(Date.parse(d + 'T00:00:00Z') + k * 864e5).toISOString().slice(0, 10); }

  /* ═════════════ page in the menu (Home, after Quick Entry) ═════════════ */
  (function () {
    var t = setInterval(function () {
      var dash = $i('p-dashboard'), anchor = document.querySelector('#sidebar .nav-item[data-page="quick"]') || document.querySelector('#sidebar .nav-item[data-page="dashboard"]'); if (!dash || !anchor) return;
      if (!$i('p-' + PG)) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-' + PG; dash.parentNode.appendChild(d); }
      if (!document.querySelector('.nav-item[data-page="' + PG + '"]')) { var n = document.createElement('div'); n.className = 'nav-item'; n.setAttribute('data-page', PG); n.textContent = 'Daily tug report'; anchor.parentNode.insertBefore(n, anchor.nextSibling); }
      try { PAGE_HOOKS[PG] = 'twRenderDaily'; PAGE_TITLES[PG] = 'Daily tug report'; } catch (e) {}
      try { if (typeof SYSTEM_SEARCH_PAGES !== 'undefined') SYSTEM_SEARCH_PAGES.push({ name: 'Daily tug report', keywords: 'daily report master noon report position fuel engine hours crew on board problem', icon: '📝', page: PG, sub: 'Daily tug report' }); } catch (e) {}
      clearInterval(t);
    }, 800);
  })();

  /* ═════════════ offline photos (kept on the phone, sent later) ═════════════ */
  var store = null;
  function db() { if (store) return store; try { if (window.localforage) store = localforage.createInstance({ name: 'tugwatch', storeName: 'pending_uploads' }); } catch (e) {} return store; }
  function keepPhoto(rid, f) { var s = db(), id = U(); if (!s) return Promise.resolve(null); return s.setItem(id, { rid: rid, name: f.name || 'photo.jpg', type: f.type || 'image/jpeg', blob: f, at: Date.now() }).then(function () { return id; }); }
  var sending = false;
  function sendPending() {
    var s = db(); if (!s || sending || !navigator.onLine || typeof twUploadMany !== 'function' || !window.DB) return;
    sending = true; var keys = [];
    s.keys().then(function (k) { keys = k; return k.reduce(function (pr, id) { return pr.then(function () { return s.getItem(id).then(function (it) {
      if (!it) return s.removeItem(id);
      return new Promise(function (res) {
        var file; try { file = new File([it.blob], it.name, { type: it.type }); } catch (e) { file = it.blob; file.name = it.name; }
        twUploadMany([{ file: file, key: 'photo', label: it.name }], 'daily/' + it.rid, function (upd) {
          if (upd && upd[0] && upd[0].url && !/^data:/.test(upd[0].url)) {
            var r = L('dailyReports').filter(function (x) { return x.id === it.rid; })[0];
            if (r) { (r.photos || []).forEach(function (p) { if (p.pending === id) { p.url = upd[0].url; delete p.pending; } }); save(['dailyReports']); }
            s.removeItem(id).then(res, res);
          } else res();
        });
      });
    }); }); }, Promise.resolve()); }).then(function () { sending = false; paintNet(); }, function () { sending = false; });
  }
  window.addEventListener('online', function () { setTimeout(sendPending, 1500); paintNet(); });
  window.addEventListener('offline', paintNet);
  setInterval(sendPending, 60000);
  function paintNet() {
    var b = $i('tw-dr-net'); if (!b) return; var s = db();
    (s ? s.length() : Promise.resolve(0)).then(function (k) {
      b.className = 'tw-dr-net' + (navigator.onLine ? (k ? ' wait' : ' ok') : ' off');
      b.innerHTML = navigator.onLine ? (k ? '📤 Sending ' + k + ' photo(s) kept on this phone…' : '📶 Online — reports go to the office straight away') : '📴 No signal — reports are kept on this phone and sent by themselves when the signal comes back' + (k ? ' (' + k + ' photo(s) waiting)' : '');
    });
  }

  /* ═════════════ the form ═════════════ */
  var ST = [['working', '🟢 Working'], ['port', '🔵 At port / berth'], ['anchor', '⚓ At anchor'], ['offhire', '🟠 Off hire'], ['breakdown', '🔴 Breakdown']];
  function myTug() {
    var last = ''; try { last = localStorage.getItem('tw_dr_v_' + who()) || ''; } catch (e) {}
    var V = L('vessels'); if (last && V.some(function (v) { return v.id === last; })) return last;
    var mine = window.CU && (CU.vessel || CU.vesselId); if (mine) return mine;
    return V[0] ? V[0].id : '';
  }
  function crewOf(vid) { return L('crew').filter(function (m) { return m.vessel === vid && !/sign.?off|left|ex\b/i.test(m.status || '') && !m.signOff; }); }
  function openCall(vid) { return L('portCalls').filter(function (c) { return c.vessel === vid && !c.departure; }).sort(function (a, b) { return String(b.arrival || '') < String(a.arrival || '') ? -1 : 1; })[0] || null; }
  var F = { photos: [] };
  window.twRenderDaily = function () {
    var p = $i('p-' + PG); if (!p) return;
    var V = L('vessels'), vid = F.vid || myTug(), date = F.date || td(), v = V.filter(function (x) { return x.id === vid; })[0];
    var prev = null; try { prev = window.TWEngLog && vid ? TWEngLog.prevDay(vid, date) : null; } catch (e) {}
    var have = DB.hsd && DB.hsd[date + '_' + vid], oc = openCall(vid), crew = crewOf(vid), done = L('dailyReports').filter(function (r) { return r.vessel === vid && r.date === date; })[0];
    var row = function (k, i) { return '<div class="tw-dr-pr"><input class="fi" inputmode="numeric" placeholder="start 06:00" data-t="' + k + 's' + i + '"><span>→</span><input class="fi" inputmode="numeric" placeholder="stop 18:30" data-t="' + k + 'e' + i + '"></div>'; };
    p.innerHTML = '<div class="page-hdr"><div><div class="page-hdr-title">📝 Daily tug report</div><div style="font-size:12px;color:var(--t3)">One report per tug per day. It fills the fuel log, port calls, repairs and days on board by itself.</div></div></div>'
      + '<div id="tw-dr-net" class="tw-dr-net"></div>'
      + (done ? '<div class="tw-dr-done">✅ A report for ' + E(v ? v.name : '') + ' on ' + E(fd(date)) + ' was already sent by ' + E(done.by) + '. You can send another one (for example an evening report).</div>' : '')
      + '<div class="tw-dr">'
      + card('🚢 Tug & day', '<div class="tw-dr-g2"><div class="fg"><label class="fl">Tug</label><select class="fi" id="dr-v">' + V.map(function (x) { return '<option value="' + E(x.id) + '"' + (x.id === vid ? ' selected' : '') + '>' + E(x.name) + '</option>'; }).join('') + '</select></div><div class="fg"><label class="fl">Date</label><input class="fi" type="date" id="dr-d" value="' + E(date) + '" max="' + td() + '"></div></div>')
      + card('📍 Where & status', '<div class="tw-dr-chips" id="dr-st">' + ST.map(function (s, i) { return '<button type="button" data-s="' + s[0] + '" class="' + (i === 0 ? 'on' : '') + '">' + s[1] + '</button>'; }).join('') + '</div>'
        + '<div class="fg"><label class="fl">Location now</label><input class="fi" id="dr-loc" list="dr-pl" placeholder="e.g. KANDLA INNER ANCHORAGE" value="' + E(oc ? oc.port : '') + '"></div>'
        + '<label class="tw-dr-ck"><input type="checkbox" id="dr-arr"> Arrived at this place today at <input class="fi tw-dr-tm" id="dr-arrt" placeholder="14:30"></label>'
        + (oc ? '<label class="tw-dr-ck"><input type="checkbox" id="dr-sail"> Sailed today from <b>' + E(oc.port) + '</b> at <input class="fi tw-dr-tm" id="dr-sailt" placeholder="06:00"></label>' : ''))
      + card('🧭 Job today', '<div class="fg"><label class="fl">Route (A TO B TO C)</label><input class="fi up" id="dr-route" placeholder="INNER ANCHORAGE TO JETTY 7 TO SHIPSIDE"></div><div class="tw-dr-g2"><div class="fg"><label class="fl">Purpose</label><input class="fi up" id="dr-purpose" list="dr-jl" placeholder="BERTHING / TOWING"></div><div class="fg"><label class="fl">Ship assisted</label><input class="fi up" id="dr-assisted"></div></div><div class="tw-dr-g2"><div class="fg"><label class="fl">Agent / party</label><input class="fi up" id="dr-agent"></div><label style="display:flex;gap:6px;align-items:center;font-size:13px;padding-top:18px"><input type="checkbox" id="dr-totrip" checked> 📋 Also put this job in the Trip register</label></div>'
        + '<datalist id="dr-jl">' + ['BERTHING', 'UNBERTHING', 'SHIFTING', 'TOWING', 'ESCORTING', 'DEFENDERING', 'STANDBY', 'CREW CHANGE', 'BUNKERING', 'NO WORK'].map(function (x) { return '<option value="' + x + '">'; }).join('') + '</datalist>')
      + card('⚙️ Engines', '<div class="tw-dr-sub">Main engine running</div>' + row('me', 0) + row('me', 1) + '<div class="tw-dr-sub">Generator (D.G) running</div>' + row('dg', 0) + row('dg', 1)
        + '<div class="tw-dr-sub">Hour meters' + (prev && (prev.mePr || prev.meSr) ? ' <small>(last: M/E ' + E(prev.mePr || '—') + ' / ' + E(prev.meSr || '—') + ', D.G ' + E(prev.dgPr || '—') + ' / ' + E(prev.dgSr || '—') + ')</small>' : '') + '</div><div class="tw-dr-g4"><input class="fi" inputmode="decimal" id="dr-mepr" placeholder="M/E Port"><input class="fi" inputmode="decimal" id="dr-mesr" placeholder="M/E Stbd"><input class="fi" inputmode="decimal" id="dr-dgpr" placeholder="D.G Port"><input class="fi" inputmode="decimal" id="dr-dgsr" placeholder="D.G Stbd"></div>')
      + card('⛽ Diesel (litres)', (have ? '<div class="tw-dr-warn">The fuel log for this day is already filled — this report will not change it.</div>' : '')
        + '<div class="tw-dr-g2"><div class="fg"><label class="fl">M/E used</label><input class="fi" inputmode="decimal" id="dr-mel"></div><div class="fg"><label class="fl">D.G used</label><input class="fi" inputmode="decimal" id="dr-dgl"></div>'
        + '<div class="fg"><label class="fl">Opening' + (prev && prev.close != null ? ' <small>(yesterday’s closing)</small>' : '') + '</label><input class="fi" inputmode="decimal" id="dr-open" value="' + E(prev && prev.close != null ? prev.close : '') + '"></div><div class="fg"><label class="fl">Received</label><input class="fi" inputmode="decimal" id="dr-recv" value="0"></div>'
        + '<div class="fg"><label class="fl">Closing <small>(worked out — change if the sounding says different)</small></label><input class="fi" inputmode="decimal" id="dr-close"></div></div>')
      + card('👷 Crew on board', crew.length ? '<div class="tw-dr-crew">' + crew.map(function (m) { return '<label><input type="checkbox" checked value="' + E(m.name) + '"> ' + E(m.name) + ' <small>' + E(m.role || m.rank || '') + '</small></label>'; }).join('') + '</div>' : '<div class="tw-dr-sub">No crew listed for this tug in TugWatch.</div>')
      + card('🛠 Problems', '<textarea class="fi" id="dr-prob" data-nocaps rows="2" placeholder="Anything wrong on board? (leave empty if all OK)"></textarea><label class="tw-dr-ck"><input type="checkbox" id="dr-bd"> This is a breakdown (opens a repair job)</label>'
        + '<label class="tw-dr-ph">📷 Add photos<input type="file" id="dr-ph" accept="image/*" capture="environment" multiple hidden></label><div id="dr-phl" class="tw-dr-phl"></div>')
      + card('📝 Remarks', '<textarea class="fi" id="dr-rem" data-nocaps rows="2"></textarea>')
      + '</div>'
      + '<div class="tw-dr-bar"><button class="btn btn-outline" id="dr-msg">📲 Copy as WhatsApp report</button><button class="btn btn-primary" id="dr-go">✅ Send report</button></div>'
      + '<datalist id="dr-pl">' + places().map(function (x) { return '<option value="' + E(x) + '">'; }).join('') + '</datalist>'
      + '<div class="tal-sec">Reports of the last 14 days — ' + E(v ? v.name : '') + '</div><div id="dr-list"></div><div id="dr-days"></div>';
    wire(p); list(vid); paintNet(); sendPending();
  };
  function card(t, b) { return '<div class="tw-dr-card"><div class="tw-dr-h">' + t + '</div>' + b + '</div>'; }
  function places() { var s = {}; L('portCalls').forEach(function (c) { if (c.port) s[up(c.port)] = 1; }); L('ndcRecords').forEach(function (r) { if (r.fromPort) s[up(r.fromPort)] = 1; if (r.toPort) s[up(r.toPort)] = 1; }); ['KANDLA', 'KANDLA INNER ANCHORAGE', 'KANDLA OUTER ANCHORAGE', 'MUNDRA', 'TUNA TEKRA', 'NAVLAKHI', 'BEDI', 'SIKKA', 'VADINAR', 'OKHA'].forEach(function (x) { s[x] = 1; }); return Object.keys(s).sort(); }
  function wire(p) {
    var status = 'working';
    $i('dr-v').onchange = function () { F.vid = this.value; try { localStorage.setItem('tw_dr_v_' + who(), this.value); } catch (e) {} twRenderDaily(); };
    $i('dr-d').onchange = function () { F.date = this.value; twRenderDaily(); };
    [].forEach.call(p.querySelectorAll('#dr-st button'), function (b) { b.onclick = function () { [].forEach.call(p.querySelectorAll('#dr-st button'), function (x) { x.classList.remove('on'); }); b.classList.add('on'); status = b.getAttribute('data-s'); if (status === 'breakdown') $i('dr-bd').checked = true; }; });
    [].forEach.call(p.querySelectorAll('.up'), function (i) { i.addEventListener('input', function () { var s = i.selectionStart; i.value = i.value.toUpperCase(); try { i.setSelectionRange(s, s); } catch (e) {} }); });
    var recalc = function () { var o = num($i('dr-open').value), r = num($i('dr-recv').value) || 0, a = num($i('dr-mel').value) || 0, b = num($i('dr-dgl').value) || 0; var c = $i('dr-close'); if (o != null && !c.dataset.typed) c.value = Math.round((o + r - a - b) * 10) / 10; };
    ['dr-open', 'dr-recv', 'dr-mel', 'dr-dgl'].forEach(function (id) { $i(id).addEventListener('input', recalc); });
    $i('dr-close').addEventListener('input', function () { this.dataset.typed = this.value ? 1 : ''; });
    F.photos = [];
    $i('dr-ph').onchange = function () { [].slice.call(this.files || []).forEach(function (f) { F.photos.push(f); }); this.value = ''; $i('dr-phl').innerHTML = F.photos.map(function (f, i) { return '<span>🖼 ' + E(f.name) + ' <a href="#" onclick="event.preventDefault();twDrPhDel(' + i + ')">✕</a></span>'; }).join(''); };
    $i('dr-msg').onclick = function () { var R = read(status); var t = text(R); try { navigator.clipboard.writeText(t); toast('📋 Copied — paste it in WhatsApp', 'var(--ok)'); } catch (e) { uiAlert(t); } };
    $i('dr-go').onclick = function () { send(read(status)); };
  }
  window.twDrPhDel = function (i) { F.photos.splice(i, 1); var l = $i('dr-phl'); if (l) l.innerHTML = F.photos.map(function (f, j) { return '<span>🖼 ' + E(f.name) + ' <a href="#" onclick="event.preventDefault();twDrPhDel(' + j + ')">✕</a></span>'; }).join(''); };
  function t5(s) { s = String(s || '').trim().replace(/[.;]/, ':'); var m = s.match(/^(\d{1,2}):?(\d{2})$/); return m && +m[1] < 25 && +m[2] < 60 ? ('0' + m[1]).slice(-2) + ':' + m[2] : ''; }
  function periods(k) { var out = []; for (var i = 0; i < 2; i++) { var a = t5((document.querySelector('[data-t="' + k + 's' + i + '"]') || {}).value), b = t5((document.querySelector('[data-t="' + k + 'e' + i + '"]') || {}).value); if (a && b) out.push([a, b]); } return out; }
  function read(status) {
    var g = function (id) { var e = $i(id); return e ? String(e.value || '').trim() : ''; };
    return { vid: g('dr-v'), date: g('dr-d') || td(), status: status, loc: up(g('dr-loc')), arr: $i('dr-arr').checked, arrT: t5(g('dr-arrt')), sail: !!($i('dr-sail') && $i('dr-sail').checked), sailT: t5(g('dr-sailt')),
      route: up(g('dr-route')), purpose: up(g('dr-purpose')), assisted: up(g('dr-assisted')), me: periods('me'), dg: periods('dg'), mePr: num(g('dr-mepr')), meSr: num(g('dr-mesr')), dgPr: num(g('dr-dgpr')), dgSr: num(g('dr-dgsr')),
      meL: num(g('dr-mel')), dgL: num(g('dr-dgl')), open: num(g('dr-open')), recv: num(g('dr-recv')) || 0, close: num(g('dr-close')), crew: [].filter.call(document.querySelectorAll('.tw-dr-crew input:checked'), function (c) { return 1; }).map(function (c) { return c.value; }),
      prob: g('dr-prob'), bd: $i('dr-bd').checked, rem: g('dr-rem'), agent: up(g('dr-agent')), toTrip: !!($i('dr-totrip') && $i('dr-totrip').checked) };
  }
  function text(R) {
    var v = L('vessels').filter(function (x) { return x.id === R.vid; })[0], d = R.date.split('-');
    var L2 = [d[2] + '/' + d[1] + '/' + d[0] + '. ' + (ST.filter(function (s) { return s[0] === R.status; })[0] || ['', ''])[1].replace(/^\S+\s/, '').toUpperCase()];
    if (R.route) L2.push(R.route); if (R.purpose) L2.push('PURPOSE -- ' + R.purpose); if (R.assisted) L2.push('VESSEL -- ' + R.assisted);
    L2.push('', 'Vessel - ' + (v ? v.name : ''), 'LOCATION - ' + R.loc, 'M/E -- Start    Stop'); R.me.forEach(function (p) { L2.push('       ' + p[0] + '    ' + p[1]); });
    L2.push('DG (Lighting)', '    Start    Stop'); R.dg.forEach(function (p) { L2.push('    ' + p[0] + '    ' + p[1]); });
    if (R.mePr != null) L2.push('M/E P-side READING -- ' + R.mePr); if (R.meSr != null) L2.push('M/E S-side READING -- ' + R.meSr); if (R.dgPr != null) L2.push('DG P-side READING -- ' + R.dgPr); if (R.dgSr != null) L2.push('DG S-side READING -- ' + R.dgSr);
    L2.push('M/E consumption -- ' + (R.meL || 0) + ' Ltrs', 'D.G consumption -- ' + (R.dgL || 0) + ' Ltrs', 'H.S.D opening balance -- ' + (R.open != null ? R.open : '') + ' liter', 'H.S.D FUEL received -- ' + (R.recv || 0) + ' Liter', 'H.S.D closing stock balance -- ' + (R.close != null ? R.close : '') + ' liter');
    if (R.crew.length) L2.push('', 'CREW ON BOARD -- ' + R.crew.length + ' (' + R.crew.join(', ') + ')');
    if (R.prob) L2.push('', 'PROBLEM -- ' + R.prob); if (R.rem) L2.push('REMARKS -- ' + R.rem);
    return L2.join('\n');
  }
  function send(R) {
    if (!R.vid) return uiAlert('Pick the tug.');
    if (!R.loc && R.status !== 'working') return uiAlert('Write where the tug is.');
    var v = L('vessels').filter(function (x) { return x.id === R.vid; })[0], done = [];
    var rec = { id: U(), vessel: R.vid, date: R.date, status: R.status, location: R.loc, route: R.route, purpose: R.purpose, assisted: R.assisted, me: R.me, dg: R.dg, meters: { mePr: R.mePr, meSr: R.meSr, dgPr: R.dgPr, dgSr: R.dgSr }, fuel: { me: R.meL, dg: R.dgL, open: R.open, recv: R.recv, close: R.close }, crew: R.crew, problem: R.prob, breakdown: R.bd, remarks: R.rem, photos: [], by: me(), at: new Date().toISOString(), offline: !navigator.onLine };
    /* 1 · fuel log */
    var has = DB.hsd && DB.hsd[R.date + '_' + R.vid];
    if (!has && window.TWEngLog && (R.me.length || R.dg.length || R.meL || R.dgL || R.open != null)) {
      try {
        var En = { date: R.date, vesselName: v ? v.name : '', vid: R.vid, location: R.loc, status: (ST.filter(function (s) { return s[0] === R.status; })[0] || ['', ''])[1].replace(/^\S+\s/, '').toUpperCase(), route: R.route, purpose: R.purpose, assisted: R.assisted,
          mePeriods: R.me, dgPeriods: R.dg, mePr: R.mePr, meSr: R.meSr, dgPr: R.dgPr, dgSr: R.dgSr, meCons: R.meL || 0, dgCons: R.dgL || 0, open: R.open, recv: R.recv || 0, close: R.close, warnings: [], raw: text(R) };
        En = TWEngLog.finish(En);
        if (!En.vid) En.vid = R.vid;
        TWEngLog.save([En]); rec.fuelSaved = true; rec.checks = En.warnings || []; done.push('⛽ fuel log');
      } catch (e) { console.warn('daily report → fuel log', e); rec.fuelError = String(e.message || e); }
    }
    /* 2 · port calls */
    try {
      var PC = arr('portCalls'), oc = openCall(R.vid);
      if (R.sail && oc) { oc.departure = R.date; oc.depTime = R.sailT || ''; oc.remarks = (oc.remarks ? oc.remarks + ' · ' : '') + 'Sailed (daily report)'; done.push('⚓ sailed ' + oc.port); }
      if (R.arr && R.loc) { var c2 = { id: U(), vessel: R.vid, port: R.loc, arrival: R.date, arrTime: R.arrT || '', departure: '', depTime: '', purpose: R.purpose || '', remarks: 'From daily report by ' + me(), src: 'daily-report' }; try { c2 = meta(c2); } catch (e) {} PC.push(c2); done.push('⚓ arrived ' + R.loc); }
    } catch (e) { console.warn('daily report → port calls', e); }
    /* 2b · L8 the job goes into the Trip register (once) */
    try {
      if (R.toTrip && (window.twAutoTrips && twAutoTrips()) && R.assisted && !/NO WORK|IDLE/.test(R.purpose || '')) {
        var TR = arr('tripRegister'), shipN = String(R.assisted).toUpperCase().replace(/[^A-Z0-9]/g, '');
        var dupT = TR.some(function (x) { return x && x.vid === R.vid && x.date === R.date && String(x.ship || '').toUpperCase().replace(/[^A-Z0-9]/g, '') === shipN; });
        /* 9.99.8 T1: a planned (advance) trip for this tug and day is completed instead of adding a second one */
        var planned = TR.filter(function (x) { if (!x || x.vid !== R.vid || x.date !== R.date || x.cancelled || !x.plan) return false; var nm = function (s) { return String(s || '').toUpperCase().replace(/\b(M\.?\s?V|M\.?\s?T|MV|MT|DV|TUG)\b\.?/g, ' ').replace(/[^A-Z0-9]+/g, ' ').trim(); }; var a = nm(R.assisted); return [x.ship, x.ship1, x.ship2].some(function (s) { var b = nm(s); return b && a && (a === b || (' ' + a + ' ').indexOf(' ' + b + ' ') >= 0 || (' ' + b + ' ').indexOf(' ' + a + ' ') >= 0); }); })[0];
        if (planned) { var s1 = R.me.length ? R.me[0][0] : '', e1 = R.me.length ? R.me[R.me.length - 1][1] : ''; if (!planned.start) planned.start = s1; if (!planned.end) planned.end = e1; if (!planned.location) planned.location = R.loc || ''; if (!planned.agent && R.agent) planned.agent = R.agent; planned.plan = 0; planned.doneFromReport = rec.id || 1; rec.tripAdded = true; done.push('📋 planned trip marked done'); dupT = true; }
        if (!dupT) {
          var st0 = R.me.length ? R.me[0][0] : '', en0 = R.me.length ? R.me[R.me.length - 1][1] : '';
          TR.push({ id: U(), vid: R.vid, date: R.date, location: R.loc || String(R.route || '').split(/\s+TO\s+/)[0] || '', purpose: R.purpose || '', agent: R.agent || '', ship: R.assisted, start: st0, end: en0, wait: '', remarks: (R.route ? 'Route: ' + R.route + '. ' : '') + 'From daily report', sts: 0, crewT: /CREW/.test(R.purpose || '') ? 1 : 0, crewRoute: /CREW/.test(R.purpose || '') ? 'Vessel → jetty → back to vessel' : '', src: 'daily-report', drId: rec.id, by: me(), byName: (window.CU && CU.name) || me(), at: Date.now() });
          rec.tripAdded = true; done.push('📋 trip register' + (R.agent ? '' : ' (agent to fill)'));
        }
      }
    } catch (e) { console.warn('daily report → trip register', e); }
    /* 3 · breakdown */
    if (R.bd && R.prob) { var b = { id: U(), date: R.date, vessel: R.vid, machine: '', what: R.prob, status: 'Open', parts: [], files: [], by: me(), src: 'daily-report', reportId: rec.id }; try { b = meta(b); } catch (e) {} arr('engBreakdowns').push(b); rec.breakdownId = b.id; done.push('🔧 repair job'); }
    /* 4 · photos */
    var ph = F.photos.slice(); F.photos = [];
    arr('dailyReports').push(rec);
    save(['dailyReports', 'portCalls', 'engBreakdowns', 'tripRegister'], '📝 Daily report ' + (v ? v.name : '') + ' ' + R.date + ' by ' + me() + (done.length ? ' → ' + done.join(', ') : ''));
    var finish = function () { toast('✅ Report ' + (navigator.onLine ? 'sent' : 'kept on this phone — it goes when there is signal') + (done.length ? ' · ' + done.join(' · ') : ''), 'var(--ok)'); twRenderDaily(); if (rec.checks && rec.checks.length) setTimeout(function () { uiAlert('Report saved. Please check the fuel log:\n\n• ' + rec.checks.join('\n• ')); }, 300); };
    if (!ph.length) return finish();
    if (navigator.onLine && typeof twUploadMany === 'function') {
      twUploadMany(ph.map(function (f) { return { file: f, key: 'photo', label: f.name }; }), 'daily/' + rec.id, function (upd) {
        var ok = (upd || []).filter(function (u) { return u.url && !/^data:/.test(u.url); });
        ok.forEach(function (u) { rec.photos.push({ url: u.url, name: u.name }); });
        var left = ph.slice(ok.length);
        Promise.all(left.map(function (f) { return keepPhoto(rec.id, f).then(function (id) { if (id) rec.photos.push({ pending: id, name: f.name }); }); })).then(function () { save(['dailyReports']); finish(); });
      });
    } else Promise.all(ph.map(function (f) { return keepPhoto(rec.id, f).then(function (id) { if (id) rec.photos.push({ pending: id, name: f.name }); }); })).then(function () { save(['dailyReports']); finish(); });
  }

  /* ═════════════ recent reports and days on board ═════════════ */
  function list(vid) {
    var box = $i('dr-list'); if (!box) return;
    var R = L('dailyReports').filter(function (r) { return r.vessel === vid && r.date >= addD(td(), -14); }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : String(b.at) < String(a.at) ? -1 : 1; });
    box.innerHTML = R.length ? R.map(function (r) { var s = ST.filter(function (x) { return x[0] === r.status; })[0] || ['', '']; return '<div class="tw-dr-it"><b>' + E(fd(r.date)) + '</b><span>' + s[1] + '</span><span>' + E(r.location || '') + (r.purpose ? ' · ' + E(r.purpose) : '') + '</span><span>' + (r.fuel && r.fuel.close != null ? '⛽ ' + E(r.fuel.close) + ' L' : '') + '</span><span>' + (r.crew || []).length + ' crew</span>' + (r.problem ? '<span class="bad">🛠 ' + E(r.problem.slice(0, 50)) + '</span>' : '') + ((r.photos || []).length ? '<span>📷 ' + r.photos.length + ((r.photos || []).some(function (p) { return p.pending; }) ? ' ⏳' : '') + '</span>' : '') + '<small>' + E(r.by) + '</small></div>'; }).join('') : '<div class="empty" style="padding:16px">No reports yet for this tug.</div>';
    var m = td().slice(0, 7), cnt = {};
    L('dailyReports').filter(function (r) { return r.vessel === vid && String(r.date).slice(0, 7) === m; }).reduce(function (seen, r) { var k = r.date; (r.crew || []).forEach(function (n) { var key = n + '|' + k; if (seen[key]) return; seen[key] = 1; cnt[n] = (cnt[n] || 0) + 1; }); return seen; }, {});
    var names = Object.keys(cnt).sort();
    $i('dr-days').innerHTML = names.length ? '<div class="tal-sec">Days on board this month (from daily reports)</div><div class="tw-dr-days">' + names.map(function (n) { return '<span><b>' + E(n) + '</b> ' + cnt[n] + ' d</span>'; }).join('') + '</div>' : '';
  }
  window.twDailyDays = function (vid, month) { var cnt = {}; L('dailyReports').filter(function (r) { return (!vid || r.vessel === vid) && String(r.date).slice(0, 7) === month; }).forEach(function (r) { (r.crew || []).forEach(function (n) { cnt[n] = cnt[n] || {}; cnt[n][r.date] = 1; }); }); var out = {}; Object.keys(cnt).forEach(function (n) { out[n] = Object.keys(cnt[n]).length; }); return out; };
  /* a tile on Quick Entry */
  setInterval(function () { var q = document.querySelector('#p-quick.on'); if (!q || q.querySelector('.tw-dr-qe')) return; var g = q.querySelector('.tw-qe-grid, .qe-grid, [class*="grid"]'); var b = document.createElement('button'); b.className = 'btn btn-primary tw-dr-qe'; b.style.cssText = 'width:100%;padding:16px;font-size:16px;border-radius:16px;margin-bottom:10px'; b.textContent = '📝 Daily tug report'; b.onclick = function () { go(PG); }; (g ? g.parentNode.insertBefore(b, g) : q.insertBefore(b, q.firstChild)); }, 1200);

  var st = document.createElement('style');
  st.textContent = '.tw-dr{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:12px}.tw-dr-card{background:var(--bg1,#fff);border:1px solid var(--b1);border-radius:16px;padding:12px 14px}.tw-dr-h{font-weight:800;font-size:14px;margin-bottom:8px}'
    + '.tw-dr-g2{display:grid;grid-template-columns:1fr 1fr;gap:8px}.tw-dr-g2 .fg{margin:0 0 6px}.tw-dr-g4{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.tw-dr-sub{font-size:12px;font-weight:700;color:var(--t3);margin:8px 0 4px}.tw-dr-sub small{font-weight:500}'
    + '.tw-dr-pr{display:grid;grid-template-columns:1fr auto 1fr;gap:6px;align-items:center;margin-bottom:6px}.tw-dr-pr span{color:var(--t3)}'
    + '.tw-dr-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}.tw-dr-chips button{border:1px solid var(--b2);background:var(--bg1,#fff);color:var(--t1);border-radius:999px;padding:8px 12px;font-size:13px;font-weight:700;cursor:pointer}.tw-dr-chips button.on{background:#1877f2;border-color:#1877f2;color:#fff}'
    + '.tw-dr-ck{display:flex;align-items:center;gap:8px;font-size:13px;margin:6px 0;flex-wrap:wrap}.tw-dr-ck input[type=checkbox]{width:20px;height:20px}.tw-dr-tm{width:90px!important;min-height:34px!important}'
    + '.tw-dr-crew{display:flex;flex-direction:column;gap:4px}.tw-dr-crew label{display:flex;gap:8px;align-items:center;font-size:13.5px;padding:4px 0}.tw-dr-crew input{width:20px;height:20px}.tw-dr-crew small{color:var(--t3)}'
    + '.tw-dr-ph{display:inline-block;margin-top:8px;border:2px dashed var(--b2);border-radius:12px;padding:10px 14px;font-weight:700;cursor:pointer}.tw-dr-phl{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;font-size:12px}.tw-dr-phl span{background:var(--s2,#f1f5f9);border-radius:999px;padding:3px 9px}'
    + '.tw-dr-bar{position:sticky;bottom:0;z-index:5;display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;background:var(--bg0,rgba(248,250,252,.94));backdrop-filter:blur(6px);padding:10px 0;margin-top:10px}.tw-dr-bar .btn-primary{padding:12px 22px;font-size:15px}'
    + '.tw-dr-net{border-radius:12px;padding:8px 12px;margin:0 0 10px;font-size:12.5px;font-weight:700}.tw-dr-net.ok{background:#ecfdf5;color:#065f46}.tw-dr-net.off{background:#fef3c7;color:#92400e}.tw-dr-net.wait{background:#eff6ff;color:#1e40af}'
    + '.tw-dr-done{background:#ecfdf5;border:1px solid #a7f3d0;border-radius:12px;padding:8px 12px;margin:0 0 10px;font-size:12.5px}.tw-dr-warn{background:#fef3c7;border-radius:10px;padding:6px 10px;font-size:12px;margin-bottom:8px}'
    + '.tw-dr-it{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;border:1px solid var(--b1);border-radius:12px;padding:8px 12px;margin-bottom:6px;font-size:12.5px;background:var(--bg1,#fff)}.tw-dr-it small{margin-left:auto;color:var(--t3)}.tw-dr-it .bad{color:#b91c1c}'
    + '.tw-dr-days{display:flex;flex-wrap:wrap;gap:6px}.tw-dr-days span{background:var(--s2,#f1f5f9);border-radius:999px;padding:4px 10px;font-size:12.5px}'
    + '@media(max-width:640px){.tw-dr{grid-template-columns:1fr}.tw-dr-g4{grid-template-columns:1fr 1fr}.tw-dr-bar .btn{flex:1}}'
    + '[data-theme=dark] .tw-dr-card,[data-theme=dark] .tw-dr-it,[data-theme=dark] .tw-dr-chips button{background:#111827;border-color:#1f2937;color:#e5e7eb}[data-theme=dark] .tw-dr-bar{background:rgba(2,6,23,.9)}';
  document.head.appendChild(st);
})();
