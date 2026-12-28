/* ═══════════════════════════════════════════════════════════════════════
   9.93.0 — Small things that make daily work easier
   🪪 Tug profile card (tap any tug name)
   S2 compact / comfortable   S3 colour per company   S4 clear menu badges
   S5 tug name chips          S6 tidy phone top bar   S8 print preview
   S10 sort any column        S13 act on many rows    S14 row colours by date
   S15 drafts kept            S17 date shortcuts      S20 warn before closing
   S23 Back button works      S24 link to any record  S29 copy buttons
   S30 Indian number format   S31 last changed by     S32 Undo for 10 s
   S34 tip of the day
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function fd(d) { try { return d ? fmtDate(String(d).slice(0, 10)) : ''; } catch (e) { return d || ''; } }
  function L(k) { return (window.DB && DB[k] || []).filter(Boolean); }
  function who() { return (window.CU && (CU.username || CU.name)) || 'x'; }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  function boss() { return !!(window.CU && /master|admin/i.test(CU.role || '')); }
  function curPage() { var p = document.querySelector('.page.on'); return p ? p.id.replace(/^p-/, '') : ''; }
  function activePage() { return document.querySelector('.page.on'); }
  function topOverlay() { var o = [].filter.call(document.querySelectorAll('.overlay.on'), function (x) { return x.offsetParent !== null || getComputedStyle(x).display !== 'none'; }); return o[o.length - 1] || null; }
  function up(s) { return String(s || '').toUpperCase().replace(/\s+/g, ' ').trim(); }
  function copy(t, what) { try { navigator.clipboard.writeText(t); } catch (e) { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (x) {} a.remove(); } try { toast('📋 Copied' + (what ? ' ' + what : '') + ': ' + t, 'var(--ok)'); } catch (e) {} }
  window.twCopy = copy;
  function ask(msg, yes, no, okText) {
    var o = $i('tw-ask'); if (o) o.remove();
    var m = document.createElement('div'); m.id = 'tw-ask'; m.className = 'overlay on'; m.style.zIndex = 200500;
    m.innerHTML = '<div class="modal" style="max-width:400px"><div style="font-size:14px;font-weight:700;margin-bottom:12px">' + msg + '</div><div class="modal-footer" style="position:static"><button class="btn btn-ghost" id="tw-ask-n">Stay</button><button class="btn btn-primary" id="tw-ask-y">' + (okText || 'Yes') + '</button></div></div>';
    document.body.appendChild(m);
    $i('tw-ask-y').onclick = function () { m.remove(); yes && yes(); }; $i('tw-ask-n').onclick = function () { m.remove(); no && no(); };
  }

  /* ═════════════ helpers: tugs and companies ═════════════ */
  var vCache = { t: 0, byName: {}, byId: {} };
  function vmaps() { if (Date.now() - vCache.t < 3000) return vCache; var n = {}, i = {}; L('vessels').forEach(function (v) { if (v.name) n[up(v.name)] = v; i[v.id] = v; }); vCache = { t: Date.now(), byName: n, byId: i }; return vCache; }
  var PAL = ['#2563eb', '#16a34a', '#d97706', '#9333ea', '#0891b2', '#dc2626', '#db2777', '#65a30d', '#0d9488', '#7c3aed'];
  function coColor(id) { var c = (DB.masterConfig && DB.masterConfig.coColor) || {}; if (c[id]) return c[id]; var i = L('companies').map(function (x) { return x.id; }).indexOf(id); return i < 0 ? '#94a3b8' : PAL[i % PAL.length]; }
  window.twCoColor = coColor;
  function photoOf(v) { var p = v && ((Array.isArray(v.photos) && v.photos[0]) || v.photo || v.specPhoto); return p ? (typeof twPhotoSrc === 'function' ? twPhotoSrc(p) : (p.url || p.data || p)) : ''; }
  function status(vid) { try { return twTugStatus(vid); } catch (e) { return { color: '#16a34a', text: 'Working', k: 'work' }; } }

  /* ═════════════ 🪪 tug profile card ═════════════ */
  window.twTugCard = function (vid) {
    var v = vmaps().byId[vid]; if (!v) return;
    var st = status(vid), ph = photoOf(v), co = L('companies').filter(function (c) { return c.id === v.company; })[0];
    var crew = L('crew').filter(function (m) { return m.vessel === vid && !/sign.?off|left|ex/i.test(m.status || '') && !m.signOff; });
    var master = crew.filter(function (m) { return /master|skipper|serang|captain/i.test(m.role || m.rank || ''); })[0];
    var exp = []; try { exp = twAlertItems().filter(function (i) { return !i.done && !i.ack && i.days != null && (i.who === v.name || String(i.who || '').indexOf(v.name) >= 0); }).sort(function (a, b) { return a.days - b.days; }).slice(0, 4); } catch (e) {}
    var fuel = ''; try { var D = (TWFuelCore.days(DB.hsd || {})[vid] || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; })[0]; if (D) fuel = fd(D.date) + (D.used ? ' · ' + Math.round(D.used) + ' L used' : '') + (D.rob != null ? ' · ROB ' + Math.round(D.rob) + ' L' : ''); } catch (e) {}
    var pc = L('portCalls').filter(function (c) { return c.vessel === vid; }).sort(function (a, b) { return String(a.arrival || a.arrived || '') < String(b.arrival || b.arrived || '') ? 1 : -1; })[0];
    var off = v.officialNo || v.regNum || '';
    var row = function (k, val, cp) { return val ? '<div class="tw-tc-r"><span>' + k + '</span><b>' + E(val) + '</b>' + (cp ? '<button class="tw-cp" title="Copy" onclick="twCopy(\'' + E(String(val)).replace(/'/g, '') + '\',\'' + k + '\')">⧉</button>' : '') + '</div>' : ''; };
    var o = $i('tw-tc'); if (o) o.remove();
    var m = document.createElement('div'); m.id = 'tw-tc'; m.className = 'overlay on'; m.style.zIndex = 150800;
    m.innerHTML = '<div class="modal tw-tc"><div class="tw-tc-hd" style="--cc:' + (co ? coColor(co.id) : '#94a3b8') + '">' + (ph ? '<img src="' + E(ph) + '" alt="">' : '<div class="tw-tc-ni">🚢</div>') + '<button class="tw-tc-x" onclick="document.getElementById(\'tw-tc\').remove()">✕</button>'
      + '<div class="tw-tc-nm"><b>' + E(v.name) + '</b><span>' + E([v.type || v.cat, v.built ? 'built ' + v.built : '', v.hp ? v.hp + ' HP' : '', v.bp ? v.bp + ' T BP' : ''].filter(Boolean).join(' · ')) + '</span></div></div>'
      + '<div class="tw-tc-st"><span style="color:' + st.color + '">● ' + E(st.text) + '</span>' + (co ? '<span class="tw-tc-co" style="--cc:' + coColor(co.id) + '">' + E(co.name) + '</span>' : '') + '</div>'
      + '<div class="tw-tc-g">' + row('Official No.', off, 1) + row('IMO', v.imo, 1) + row('Call sign', v.callsign, 1) + row('Port of reg.', v.portreg) + row('GRT / NRT', [v.grt, v.nrt].filter(Boolean).join(' / ')) + row('L × B × D', [v.len, v.bre, v.dra].filter(Boolean).join(' × '))
      + row('Master', master ? master.name : '') + row('Crew on board', crew.length ? String(crew.length) : '') + row('Last fuel log', fuel) + row('Last port call', pc ? (pc.port || '') + ' · ' + fd(pc.arrival || pc.arrived) + (pc.departure ? ' → ' + fd(pc.departure) : ' (still there)') : '') + '</div>'
      + (exp.length ? '<div class="tw-tc-sec">Coming up</div>' + exp.map(function (i) { return '<div class="tw-tc-ex"><span style="color:' + (i.days < 0 ? '#dc2626' : i.days <= 7 ? '#d97706' : '#2563eb') + '">' + (i.days < 0 ? Math.abs(i.days) + ' d late' : i.days === 0 ? 'today' : 'in ' + i.days + ' d') + '</span> ' + E(i.what) + '</div>'; }).join('') : '<div class="tw-tc-ok">✅ Nothing due in the next weeks</div>')
      + '<div class="tw-tc-act"><button class="btn btn-primary btn-sm" onclick="document.getElementById(\'tw-tc\').remove();twOpenTug(\'' + vid + '\')">Open tug</button><button class="btn btn-outline btn-sm" onclick="document.getElementById(\'tw-tc\').remove();go(\'vault\');setTimeout(function(){try{tvxSet(\'v\',\'' + vid + '\')}catch(e){}},300)">📁 Documents</button>'
      + (typeof twSpecSheet === 'function' ? '<button class="btn btn-outline btn-sm" onclick="twSpecSheet(\'' + vid + '\')">📄 Spec sheet</button>' : '') + '<button class="btn btn-outline btn-sm" onclick="twTugShare(\'' + vid + '\')">📲 Share</button><button class="btn btn-ghost btn-sm" onclick="twCopyLink(\'' + vid + '\')">🔗 Link</button></div></div>';
    m.addEventListener('click', function (e) { if (e.target === m) m.remove(); });
    document.body.appendChild(m);
  };
  window.twOpenTug = function (vid) { go('vessels'); setTimeout(function () { try { if (window.VC && VC.open) VC.open[vid] = true; renderVessels(); } catch (e) {} var el = $i('vc-' + vid); if (el) { el.scrollIntoView({ block: 'start', behavior: 'smooth' }); el.classList.add('tw-flash'); setTimeout(function () { el.classList.remove('tw-flash'); }, 1600); } }, 250); };
  window.twTugShare = function (vid) {
    var v = vmaps().byId[vid]; if (!v) return; var st = status(vid), co = L('companies').filter(function (c) { return c.id === v.company; })[0];
    var t = ['🚢 *' + v.name + '*', (v.type || '') + (v.built ? ', built ' + v.built : ''), v.officialNo || v.regNum ? 'Official No.: ' + (v.officialNo || v.regNum) : '', v.imo ? 'IMO: ' + v.imo : '', v.callsign ? 'Call sign: ' + v.callsign : '', v.hp ? 'Engine: ' + v.hp + ' HP' : '', v.bp ? 'Bollard pull: ' + v.bp + ' T' : '', 'Status: ' + st.text, co ? 'Owner: ' + co.name : ''].filter(Boolean).join('\n');
    window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank');
  };
  /* 🪪 on every tug card */
  function tugCardButtons() {
    if (!window.TWCard) [].forEach.call(document.querySelectorAll('.vacc[id^="vc-"] .vacc-hdr-r'), function (r) { if (r.querySelector('.tw-tc-btn')) return; var vid = r.closest('.vacc').id.slice(3); var b = document.createElement('button'); b.className = 'btn btn-ghost btn-sm tw-tc-btn'; b.title = 'Tug card'; b.textContent = '🪪'; b.onclick = function (e) { e.stopPropagation(); twTugCard(vid); }; r.insertBefore(b, r.firstChild); });
    var vid0; [].forEach.call(document.querySelectorAll('.tw-map-r:not([data-tc])'), function (r, i) { r.setAttribute('data-tc', 1); var rows = window.__twMapRows || []; var rr = rows[i]; if (!rr) return; var b = document.createElement('button'); b.className = 'btn btn-ghost btn-sm'; b.textContent = '🪪'; b.onclick = function (e) { e.stopPropagation(); twTugCard(rr.v.id); }; r.appendChild(b); });
  }

  /* 10.0: on the vessel cards these run once, from the shared vessel-card finisher */
  if (window.TWCard) {
    TWCard.use('id-card-btn', function (card, v) { var r = card.querySelector('.vacc-hdr-r'); if (!r || r.querySelector('.tw-tc-btn')) return; var b = document.createElement('button'); b.className = 'btn btn-ghost btn-sm tw-tc-btn'; b.title = 'Tug card'; b.textContent = '🪪'; b.onclick = function (e) { e.stopPropagation(); twTugCard(v.id); }; r.insertBefore(b, r.firstChild); }, { on: 'render' });
    TWCard.use('company-edge', function (card, v) { var c = coColor(v.company); if (card.dataset.twcc === c) return; card.dataset.twcc = c; card.style.setProperty('--cc', c); card.classList.add('tw-cotop'); });
  }
  /* ═════════════ S5 · tug name chips  +  S3 company colour on rows ═════════════ */
  function chips(root) {
    var M = vmaps().byName; if (!Object.keys(M).length) return;
    [].forEach.call(root.querySelectorAll('td:not([data-twc]), .tal-who:not([data-twc])'), function (cell) {
      cell.setAttribute('data-twc', 1);
      if (cell.querySelector('input,select,textarea,button,a,img,.tw-tug')) return;
      var t = cell.textContent.replace(/^🚢\s*/, '').trim(); if (!t || t.length > 40) return;
      var v = M[up(t)]; if (!v) return;
      var st = status(v.id);
      cell.innerHTML = '<span class="tw-tug" data-v="' + E(v.id) + '" style="--cc:' + coColor(v.company) + '"><i style="background:' + st.color + '"></i>' + E(v.name) + '</span>';
      var tr = cell.closest('tr'); if (tr && !tr.style.boxShadow) tr.classList.add('tw-corow'), tr.style.setProperty('--cc', coColor(v.company));
    });
  }
  document.addEventListener('click', function (e) { var c = e.target.closest && e.target.closest('.tw-tug'); if (!c) return; e.stopPropagation(); e.preventDefault(); twTugCard(c.getAttribute('data-v')); }, true);
  function coEdges() {
    if (!window.TWCard) [].forEach.call(document.querySelectorAll('.vacc[id^="vc-"]:not([data-twcc])'), function (el) { var v = vmaps().byId[el.id.slice(3)]; if (!v) return; el.setAttribute('data-twcc', 1); el.style.setProperty('--cc', coColor(v.company)); el.classList.add('tw-cotop'); });
    var g = $i('companies-grid'); if (g) [].forEach.call(g.querySelectorAll('.data-card:not([data-twcc])'), function (card) { var b = card.querySelector('[onclick^="openCompanyEdit("]'); var m = b && b.getAttribute('onclick').match(/openCompanyEdit\('([^']+)'/); if (!m) return; card.setAttribute('data-twcc', 1); card.style.setProperty('--cc', coColor(m[1])); card.classList.add('tw-cotop'); });
    var hd = document.querySelector('#p-companies.on .page-hdr'); if (hd && boss() && !hd.querySelector('.tw-cocol-btn')) { var b2 = document.createElement('button'); b2.className = 'btn btn-outline btn-sm tw-cocol-btn'; b2.textContent = '🎨 Company colours'; b2.onclick = coColours; (hd.querySelector('div:last-child') || hd).appendChild(b2); }
  }
  function coColours() {
    var o = $i('tw-coc'); if (o) o.remove();
    var m = document.createElement('div'); m.id = 'tw-coc'; m.className = 'overlay on'; m.style.zIndex = 150700;
    m.innerHTML = '<div class="modal" style="max-width:420px"><div class="modal-title">🎨 Company colours</div><div style="font-size:12px;color:var(--t3);margin-bottom:10px">A thin line in this colour shows which company a tug, record or card belongs to.</div>' + L('companies').map(function (c) { return '<label class="tw-coc-r"><input type="color" data-c="' + E(c.id) + '" value="' + coColor(c.id) + '"> <b>' + E(c.name) + '</b></label>'; }).join('') + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-coc\').remove()">Cancel</button><button class="btn btn-primary" id="tw-coc-go">💾 Save</button></div></div>';
    document.body.appendChild(m);
    $i('tw-coc-go').onclick = function () { DB.masterConfig = DB.masterConfig || {}; var c = DB.masterConfig.coColor = {}; [].forEach.call(m.querySelectorAll('input[data-c]'), function (i) { c[i.getAttribute('data-c')] = i.value; }); try { saveDB(); TWSync.syncNow(['masterConfig']); } catch (e) {} m.remove(); [].forEach.call(document.querySelectorAll('[data-twcc]'), function (x) { x.removeAttribute('data-twcc'); }); coEdges(); toast('🎨 Saved ✓', 'var(--ok)'); };
  }

  /* ═════════════ S2 · compact / comfortable ═════════════ */
  function applyDensity() { document.body.classList.toggle('tw-compact', ls('tw_dense_' + who()) === '1'); var b = $i('tw-dense'); if (b) b.title = document.body.classList.contains('tw-compact') ? 'Comfortable view' : 'Compact view'; }
  window.twDensity = function () { ls('tw_dense_' + who(), document.body.classList.contains('tw-compact') ? '0' : '1'); applyDensity(); toast(document.body.classList.contains('tw-compact') ? '▤ Compact view — more rows on screen' : '▢ Comfortable view', 'var(--accent)'); };
  function densityButton() { var t = $i('theme-toggle'); if (!t || $i('tw-dense')) return; var b = document.createElement('button'); b.id = 'tw-dense'; b.className = t.className; b.style.cssText = t.getAttribute('style') || ''; b.innerHTML = '<span style="font-size:15px;line-height:1">▤</span>'; b.onclick = twDensity; t.insertAdjacentElement('afterend', b); applyDensity(); }

  /* ═════════════ S4 · menu badges that mean something ═════════════ */
  function badges() {
    var A = []; try { A = twAlertItems().filter(function (i) { return !i.ack && !i.done; }); } catch (e) {}
    var tone = function (list) { return list.some(function (i) { return i.sev === 'overdue' || (i.days != null && i.days < 0); }) ? 'red' : list.some(function (i) { return i.sev === 'urgent' || (i.days != null && i.days <= 7); }) ? 'amb' : 'grey'; };
    var rules = { due: tone(A), certificates: tone(A.filter(function (i) { return /Certificate|Endorsement|Insurance|Survey/.test(i.kind); })), crew: tone(A.filter(function (i) { return /^Crew/.test(i.kind); })), vehicles: tone(A.filter(function (i) { return /Vehicle/.test(i.kind); })), tasklist: L('taskList').some(function (t) { return t.status !== 'Done' && t.due && t.due < td(); }) ? 'red' : 'grey', signs: (DB.sigRequests || []).some(function (r) { return r && r.status === 'Pending'; }) ? 'amb' : 'grey' };
    [].forEach.call(document.querySelectorAll('#sidebar .nav-item[data-page] .nav-badge'), function (b) {
      var n = parseInt(String(b.textContent).replace(/\D/g, ''), 10) || 0, pg = b.closest('.nav-item').getAttribute('data-page');
      var tn = !n ? 'zero' : rules[pg] || 'grey'; if (b.getAttribute('data-tone') !== tn) b.setAttribute('data-tone', tn);
    });
  }

  /* ═════════════ S6 · phone top bar ═════════════ */
  /* the phone "⋯" menu (already in the top bar) gets the hidden buttons too */
  function phoneBar() {
    var d = $i('tw-more-pop'); if (!d || d.querySelector('.tw-mx')) return;
    var items = [['🌊', 'Tide', function () { go('tides'); }], ['✅', 'Approvals', function () { var x = $i('tw-ap-btn'); x && x.click(); }], ['🌗', 'Light / dark / auto', function () { toggleTheme(); }], ['▤', 'Compact / comfortable', function () { twDensity(); }], ['🐞', 'Report a problem', function () { try { twReportProblem(); } catch (x) {} }]];
    if (!$i('tw-ap-btn')) items.splice(1, 1);
    items.forEach(function (it) { var x = document.createElement('button'); x.className = 'tw-mx'; x.innerHTML = '<span>' + it[0] + '</span>' + it[1]; x.onclick = function (ev) { ev.stopPropagation(); d.remove(); it[2](); }; d.appendChild(x); });
  }
  new MutationObserver(function () { if ($i('tw-more-pop')) phoneBar(); }).observe(document.body || document.documentElement, { childList: true });

  /* ═════════════ S8 · print preview ═════════════ */
  var oOpen = window.open;
  window.open = function (url) {
    var w = oOpen.apply(window, arguments);
    try { if (w && (!url || url === 'about:blank') && ls('tw_pp_off_' + who()) !== '1') hookPrint(w); } catch (e) {}
    return w;
  };
  function hookPrint(w) {
    var real = w.print, realClose = w.close;
    /* pages that print and close straight away keep the preview open until you close it */
    w.close = function () { if (w.__twPP && !w.__twUserClose) return; realClose.call(w); };
    w.print = function () {
      w.__twPP = 1;
      var d = w.document; if (!d || !d.body) { w.__twPP = 0; return real.call(w); }
      if (d.getElementById('tw-pp-bar')) return;
      var st = d.createElement('style'); st.textContent = '@media screen{body{padding-top:58px!important;background:#e5e7eb}}@media print{#tw-pp-bar{display:none!important}}#tw-pp-bar{position:fixed;top:0;left:0;right:0;z-index:2147483647;display:flex;align-items:center;gap:10px;padding:10px 14px;background:#0f172a;color:#fff;font:600 13px system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.3)}#tw-pp-bar button{border:0;border-radius:999px;padding:8px 16px;font:700 13px system-ui;cursor:pointer}#tw-pp-bar .p{background:#38bdf8;color:#0f172a}#tw-pp-bar .c{background:#334155;color:#fff}#tw-pp-bar label{margin-left:auto;font-weight:500;font-size:12px;opacity:.85;display:flex;gap:6px;align-items:center}';
      d.head ? d.head.appendChild(st) : d.body.appendChild(st);
      var bar = d.createElement('div'); bar.id = 'tw-pp-bar';
      bar.innerHTML = '<span>👁 Print preview — check the stamp, signature and text</span><button class="p">🖨 Print / Save PDF</button><button class="c">✕ Close</button><label><input type="checkbox"> Print straight away next time</label>';
      d.body.appendChild(bar);
      bar.querySelector('.p').onclick = function () { real.call(w); };
      bar.querySelector('.c').onclick = function () { w.__twUserClose = 1; realClose.call(w); };
      bar.querySelector('input').onchange = function () { ls('tw_pp_off_' + who(), this.checked ? '1' : '0'); };
    };
  }

  /* ═════════════ S10 sort · S14 row colours · S30 ₹ format ═════════════ */
  function parseVal(t) {
    t = String(t || '').trim(); if (!t || t === '—' || t === '-') return null;
    var m = t.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return { d: +new Date(m[1], m[2] - 1, m[3]) };
    m = t.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/); if (m) return { d: +new Date(m[3], m[2] - 1, m[1]) };
    m = t.match(/^(\d{1,2})[\s-]([A-Za-z]{3})[a-z]*[\s,-]+(\d{4})/); if (m) { var x = Date.parse(m[1] + ' ' + m[2] + ' ' + m[3]); if (!isNaN(x)) return { d: x }; }
    var n = t.replace(/[₹,\s]|Rs\.?|L$|NM$|hrs?$|h$/gi, ''); if (/^[−-]?\d+(\.\d+)?$/.test(n)) return { n: parseFloat(n.replace('−', '-')) };
    return { s: t.toLowerCase() };
  }
  function headers(tb) { var h = tb.tHead && tb.tHead.rows[0] || (tb.rows[0] && tb.rows[0].querySelector('th') ? tb.rows[0] : null); return h ? [].slice.call(h.cells) : []; }
  function bodyRows(tb) { var hr = tb.tHead ? null : tb.rows[0]; return [].slice.call(tb.tBodies.length ? tb.tBodies[0].rows : tb.rows).filter(function (r) { return r !== hr && !r.querySelector('th'); }); }
  function tables(root) {
    [].forEach.call(root.querySelectorAll('table'), function (tb) {
      if (tb.closest('#tw-pp-bar, .fc, .gantt-container, #tw-cal') || tb.dataset.nosort) return;
      var H = headers(tb); if (!H.length || H.some(function (h) { return (h.colSpan || 1) > 1; })) return;
      /* S10 · sort */
      if (!tb.dataset.twSort) {
        tb.dataset.twSort = 1;
        H.forEach(function (th, ci) {
          if (th.querySelector('input,button,select') || th.getAttribute('onclick') || !th.textContent.trim()) return;
          th.classList.add('tw-sortable');
          th.addEventListener('click', function () {
            if (document.body.classList.contains('cz-on')) return;
            var dir = th.dataset.dir === 'asc' ? 'desc' : 'asc'; H.forEach(function (x) { delete x.dataset.dir; }); th.dataset.dir = dir;
            var rows = bodyRows(tb), pin = rows.filter(function (r) { return r.cells.length < H.length || /^total/i.test((r.cells[0] || {}).textContent || ''); }), srt = rows.filter(function (r) { return pin.indexOf(r) < 0; });
            srt.sort(function (a, b) { var x = parseVal((a.cells[ci] || {}).textContent), y = parseVal((b.cells[ci] || {}).textContent); if (!x && !y) return 0; if (!x) return 1; if (!y) return -1; var k = x.d != null && y.d != null ? x.d - y.d : x.n != null && y.n != null ? x.n - y.n : String(x.s || x.n || x.d).localeCompare(String(y.s || y.n || y.d), 'en', { numeric: true }); return dir === 'asc' ? k : -k; });
            var par = (rows[0] || {}).parentNode; if (!par) return; srt.concat(pin).forEach(function (r) { par.appendChild(r); });
          });
        });
      }
      /* S14 · colour rows by the due / expiry date */
      var dc = -1; H.forEach(function (h, i) { if (dc < 0 && /expir|due|valid|till|renew|next/i.test(h.textContent) && !/issue|done|from/i.test(h.textContent)) dc = i; });
      var now = Date.parse(td() + 'T00:00:00');
      if (dc >= 0) bodyRows(tb).forEach(function (r) { if (r.dataset.twAge) return; r.dataset.twAge = 1; var v = parseVal((r.cells[dc] || {}).textContent); if (!v || v.d == null) return; var days = Math.round((v.d - now) / 864e5); if (days < 0) r.classList.add('tw-age-od'); else if (days <= 30) r.classList.add('tw-age-soon'); });
      /* S30 · ₹ and litres in the Indian way */
      H.forEach(function (h, ci) {
        var ht = h.textContent; if (!/₹|amount|total|cost|rate|price|value|lit|ltr|\bL\b|qty|income|profit|salary|balance|paid|due amt|gross|net|expense|bill|charge/i.test(ht) || /no\.|number|year|phone|mob|a\/c|account|imo|hour|hrs|date|%|days?\b/i.test(ht)) return;
        bodyRows(tb).forEach(function (r) {
          var c = r.cells[ci]; if (!c || c.dataset.twNum || c.children.length > 1) return; c.dataset.twNum = 1;
          var el = c.children.length === 1 ? c.children[0] : c; if (el.children.length) return;
          var t = el.textContent, m = t.match(/^(\s*(?:₹|Rs\.?)?\s*)([−-]?)([\d,]+)(\.\d+)?(\s*[A-Za-z]{0,3}\s*)$/); if (!m) return;
          var n = parseInt(m[3].replace(/,/g, ''), 10); if (isNaN(n) || n < 1000) return;
          var out = m[1] + m[2] + n.toLocaleString('en-IN') + (m[4] || '') + m[5]; if (out !== t) el.textContent = out;
        });
      });
    });
  }

  /* ═════════════ S13 · act on many rows ═════════════ */
  function batchBar() {
    var bar = $i('tw-batch-bar'); if (!bar || $i('tw-bb-x')) return;
    var mk = function (id, txt, fn) { var b = document.createElement('button'); b.type = 'button'; b.id = id; b.className = 'btn btn-sm'; b.style.cssText = 'font-size:11px;font-weight:700;padding:5px 12px;border-radius:20px;background:#334155;color:#fff;border:0'; b.textContent = txt; b.onclick = fn; return b; };
    var del = $i('tw-batch-del-btn');
    [mk('tw-bb-x', '⬇ Excel', bbExcel), mk('tw-bb-a', '👤 Give to…', bbAssign)].forEach(function (b) { del ? bar.insertBefore(b, del) : bar.appendChild(b); });
  }
  function selRows() { return [].filter.call(document.querySelectorAll('.page.on .tw-chk-row:checked'), function (c) { return c.closest('tr,.vacc,.data-card,.crew-card,div'); }).map(function (c) { return { id: c.getAttribute('data-id'), col: c.getAttribute('data-col'), row: c.closest('tr') || c.closest('.vacc,.data-card,.crew-card') || c.parentNode }; }); }
  function bbExcel() {
    var S = selRows(); if (!S.length) return; var tb = S[0].row.closest && S[0].row.closest('table'), H = tb ? headers(tb).map(function (h) { return h.textContent.trim(); }) : [];
    var rows = [H.slice(1)].concat(S.map(function (s) { return s.row.cells ? [].slice.call(s.row.cells, 1).map(function (c) { return c.textContent.replace(/\s+/g, ' ').trim(); }) : [s.row.textContent.replace(/\s+/g, ' ').trim()]; }));
    try { var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Selected'); XLSX.writeFile(wb, (S[0].col || 'selected') + '_' + td() + '.xlsx'); } catch (e) { uiAlert('Excel could not be made: ' + e.message); }
  }
  function bbAssign() {
    var S = selRows(); if (!S.length) return;
    var name = prompt('Give these ' + S.length + ' item(s) to whom? (type the name)'); if (!name) return;
    var due = prompt('Finish by (YYYY-MM-DD)', new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10)) || '';
    DB.taskList = DB.taskList || [];
    S.forEach(function (s) { var t = (s.row.cells ? [].slice.call(s.row.cells, 1, 4).map(function (c) { return c.textContent.trim(); }).filter(Boolean).join(' · ') : s.row.textContent.trim()).slice(0, 140); var rec = { id: typeof uid === 'function' ? uid() : '_' + Math.random().toString(36).slice(2), title: 'Follow up: ' + t, cat: s.col || 'General', assignedId: up(name), assignedTo: up(name), due: due, status: 'Open', updates: [], refCol: s.col, refId: s.id }; try { rec = meta(rec); } catch (e) {} DB.taskList.push(rec); });
    try { saveDB(); TWSync.syncNow(['taskList']); audit('👤 ' + S.length + ' item(s) given to ' + up(name), 'var(--accent)'); } catch (e) {}
    toast('👤 ' + S.length + ' task(s) for ' + up(name) + ' ✓', 'var(--ok)');
  }

  /* ═════════════ S15 drafts · S20 warn before closing ═════════════ */
  function formKey(ov) { var t = ov.querySelector('.modal-title, .modal-hdr'); return 'tw_draft_' + who() + '_' + (ov.id || '') + '_' + (t ? t.textContent.trim().slice(0, 40) : ''); }
  function fields(ov) { return [].filter.call(ov.querySelectorAll('input[id],textarea[id],select[id]'), function (f) { return !/^(file|password|search|hidden|button|submit|checkbox|radio)$/i.test(f.type || '') && !f.closest('.tw-dr-bar') && !/search|filter|^q$/i.test(f.id); }); }
  function isEmpty(ov) { return fields(ov).filter(function (f) { return f.tagName !== 'SELECT' && f.type !== 'date'; }).every(function (f) { return !f.value || f.defaultValue === f.value; }); }
  document.addEventListener('input', function (e) {
    if (!e.isTrusted) return; var ov = e.target.closest && e.target.closest('.overlay.on'); if (!ov || ov.id === 'tw-ask' || !ov.querySelector('.modal')) return;
    ov.__twDirty = true;
    clearTimeout(ov.__twDT); ov.__twDT = setTimeout(function () {
      if (ov.__twRhId) return; /* drafts are for new entries */
      var F = fields(ov); if (F.length < 2) return; var vals = {}; F.forEach(function (f) { vals[f.id] = f.value; });
      ls(formKey(ov), JSON.stringify({ at: Date.now(), vals: vals }));
    }, 700);
  }, true);
  document.addEventListener('change', function (e) { if (!e.isTrusted) return; var ov = e.target.closest && e.target.closest('.overlay.on'); if (ov) ov.__twDirty = true; }, true);
  function offerDraft(ov) {
    if (ov.__twDraftSeen) return; ov.__twDraftSeen = 1;
    setTimeout(function () {
      if (ov.__twRhId || !ov.classList.contains('on')) return;
      var raw = ls(formKey(ov)); if (!raw) return; var d; try { d = JSON.parse(raw); } catch (e) { return; }
      if (!d || Date.now() - d.at > 7 * 864e5 || !isEmpty(ov)) return;
      var filled = Object.keys(d.vals).filter(function (k) { return d.vals[k]; }).length; if (filled < 2) return;
      var mo = ov.querySelector('.modal'); if (!mo || mo.querySelector('.tw-dr-bar')) return;
      var bar = document.createElement('div'); bar.className = 'tw-dr-bar';
      bar.innerHTML = '<span>📝 You have an unsaved draft from ' + new Date(d.at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) + '</span><button type="button" class="btn btn-primary btn-sm">Restore</button><button type="button" class="btn btn-ghost btn-sm">Discard</button>';
      var title = mo.querySelector('.modal-title, .modal-hdr'); title ? title.insertAdjacentElement('afterend', bar) : mo.insertBefore(bar, mo.firstChild);
      bar.children[1].onclick = function () { Object.keys(d.vals).forEach(function (k) { var f = $i(k); if (f && ov.contains(f) && d.vals[k] !== '') { f.value = d.vals[k]; f.dispatchEvent(new Event('input', { bubbles: true })); f.dispatchEvent(new Event('change', { bubbles: true })); } }); bar.remove(); toast('📝 Draft restored', 'var(--ok)'); };
      bar.children[2].onclick = function () { ls(formKey(ov), null); bar.remove(); };
    }, 350);
  }
  /* a successful save clears the draft and the "unsaved" mark */
  (function () { var t = setInterval(function () { if (typeof window.toast !== 'function') return; clearInterval(t); var o = window.toast; var w = function (msg) { try { if (/✓|✅|saved|added|updated|created|made/i.test(String(msg || '')) && !/fail|error|not |could not/i.test(String(msg || ''))) { var ov = topOverlay() || lastOv; if (ov) { ov.__twDirty = false; ls(formKey(ov), null); } } } catch (e) {} return o.apply(this, arguments); }; w.__tw = o.__tw; window.toast = w; try { toast = w; } catch (e) {} }, 400); })();
  var lastOv = null;
  function isCloser(el, ov) {
    if (!el) return false;
    if (el === ov) return true;
    var b = el.closest('button, .modal-close, [data-close], a'); if (!b || !ov.contains(b)) return false;
    if (b.classList.contains('modal-close') || b.hasAttribute('data-close')) return true;
    var t = (b.textContent || '').trim(), oc = b.getAttribute('onclick') || '';
    if (/^(✕|×|x|Cancel|Close|Discard)$/i.test(t)) return !/save|submit/i.test(oc);
    return /closeModal\(|\.remove\(\)/.test(oc) && !/save|submit|go\(|confirm/i.test(oc) && /^(✕|×|Cancel|Close)/i.test(t);
  }
  document.addEventListener('click', function (e) {
    if (!e.isTrusted) return; var ov = topOverlay(); if (!ov || !ov.__twDirty || ov.__twClean || ov.id === 'tw-ask') return;
    if (!isCloser(e.target, ov)) return;
    e.stopPropagation(); e.preventDefault();
    var tgt = e.target;
    ask('You have typed something that is not saved.<br><span style="font-weight:400;font-size:12.5px;color:var(--t3)">Close anyway? (A draft is kept — you can restore it next time.)</span>', function () { ov.__twClean = 1; ov.__twDirty = false; if (tgt === ov) { if (typeof closeModal === 'function' && ov.id) closeModal(ov.id); else ov.classList.remove('on'); } else tgt.click(); setTimeout(function () { ov.__twClean = 0; }, 400); }, null, 'Close without saving');
  }, true);
  window.addEventListener('beforeunload', function (e) { var ov = topOverlay(); if (ov && ov.__twDirty) { e.preventDefault(); e.returnValue = ''; } });

  /* ═════════════ S17 · date shortcuts ═════════════ */
  var dsBar = null;
  document.addEventListener('focusin', function (e) {
    var f = e.target; if (!f || f.tagName !== 'INPUT' || f.type !== 'date' || f.disabled || f.readOnly) return;
    if (!dsBar) { dsBar = document.createElement('div'); dsBar.className = 'tw-ds'; document.body.appendChild(dsBar); }
    var add = function (n) { return new Date(Date.parse(td() + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10); };
    var opts = [['Today', td()], ['Yesterday', add(-1)], ['+7 d', add(7)], ['+30 d', add(30)], ['+1 yr', add(365)], ['Clear', '']];
    dsBar.innerHTML = opts.map(function (o, i) { return '<button type="button" data-i="' + i + '">' + o[0] + '</button>'; }).join('');
    [].forEach.call(dsBar.children, function (b) { b.onmousedown = function (ev) { ev.preventDefault(); var v = opts[+b.getAttribute('data-i')][1]; f.value = v; f.dispatchEvent(new Event('input', { bubbles: true })); f.dispatchEvent(new Event('change', { bubbles: true })); var ov = f.closest('.overlay.on'); if (ov) ov.__twDirty = true; dsBar.style.display = 'none'; }; });
    var r = f.getBoundingClientRect(); dsBar.style.display = 'flex'; dsBar.style.left = Math.max(6, Math.min(r.left, innerWidth - 330)) + 'px'; dsBar.style.top = (r.bottom + 4 + 34 > innerHeight ? r.top - 36 : r.bottom + 4) + 'px';
  }, true);
  document.addEventListener('focusout', function (e) { if (dsBar && e.target && e.target.type === 'date') setTimeout(function () { if (document.activeElement && document.activeElement.type === 'date') return; dsBar.style.display = 'none'; }, 150); }, true);
  window.addEventListener('scroll', function () { if (dsBar) dsBar.style.display = 'none'; }, true);

  /* ═════════════ S23 · Back button  ·  S24 · links ═════════════ */
  var popping = false, routed = false;
  function hookGo() {
    if (typeof window.go !== 'function' || window.go.__twH) return;
    var o = window.go;
    var w = function (pg) {
      var r = o.apply(this, arguments);
      try { if (!popping && pg && typeof pg === 'string') { var h = '#p/' + pg; if (location.hash !== h) history.pushState({ twPg: pg }, '', h); } } catch (e) {}
      return r;
    };
    w.__twH = 1; window.go = w; try { go = w; } catch (e) {}
  }
  window.addEventListener('popstate', function (e) {
    var sb = $i('sidebar'); if (sb && sb.classList.contains('mob-open')) return;
    var ov = topOverlay();
    if (ov) { try { history.pushState({ twPg: curPage() }, '', '#p/' + curPage()); } catch (x) {} if (ov.__twDirty) { isCloser(ov, ov) && ov.click(); return; } if (typeof closeModal === 'function' && ov.id && document.querySelector('#' + ov.id + '.overlay')) { try { closeModal(ov.id); } catch (x) { ov.classList.remove('on'); } } else ov.remove(); return; }
    var pg = (e.state && e.state.twPg) || (String(location.hash).match(/^#p\/([\w-]+)/) || [])[1];
    if (pg && pg !== curPage() && $i('p-' + pg)) { popping = true; try { go(pg); } catch (x) {} popping = false; }
  });
  var COLPAGE = { certs: 'certificates', crew: 'crew', vessels: 'vessels', defs: 'deficiency', maint: 'maintenance', voyages: 'voyage', materials: 'mat-provided', invoices: 'invoices', workOrders: 'workorders', taskList: 'tasklist', portCalls: 'port-calls', ndcRecords: 'ndc', vendors: 'vendors', companies: 'companies', vehicles: 'vehicles', offHire: 'off-hire', courierLog: 'courier', transporters: 'transporters', expenses: 'expenses', drydocks: 'drydock', engBreakdowns: 'maintenance', quotations: 'quotations', officeDocs: 'office-docs', lubeOil: 'lube-oil', pmsTasks: 'pms', bunkerReceipts: 'bunker', portDues: 'port-dues', salaries: 'salary', letters: 'letters', jobs: 'jobs', mobilisations: 'mobilisation', portClearances: 'port-clearance', voyagePermissions: 'voyage-permission', surveyApplications: 'survey-applied' };
  function findRec(id) { if (!id || !window.DB) return null; for (var k in DB) { var a = DB[k]; if (!Array.isArray(a)) continue; for (var i = 0; i < a.length; i++) if (a[i] && a[i].id === id) return { col: k, rec: a[i] }; } return null; }
  window.twFindRec = findRec;
  window.twCopyLink = function (id) { copy(location.origin + location.pathname + '#r/' + id, 'link'); };
  window.twOpenRecLink = function (id) {
    var f = findRec(id); if (!f) { toast('That record is not here (deleted, or you have no access).', 'var(--warn)'); return; }
    if (f.col === 'vessels') return twTugCard(id);
    var pg = COLPAGE[f.col] || f.col; if (!$i('p-' + pg)) pg = 'dashboard';
    try { if (typeof twAlOpenRec === 'function') twAlOpenRec(pg, id); else go(pg); } catch (e) { go(pg); }
  };
  function route() {
    if (routed || !window.CU || !window.DB || !L('vessels').length && !L('companies').length) return; routed = true;
    var h = String(location.hash || '');
    var m = h.match(/^#r\/(.+)$/); if (m) return setTimeout(function () { twOpenRecLink(decodeURIComponent(m[1])); }, 600);
    m = h.match(/^#p\/([\w-]+)/); if (m && $i('p-' + m[1]) && m[1] !== curPage()) setTimeout(function () { popping = true; try { go(m[1]); } catch (e) {} popping = false; }, 600);
    try { history.replaceState({ twPg: curPage() }, '', location.hash && /^#p\//.test(location.hash) ? location.hash : '#p/' + curPage()); } catch (e) {}
  }
  window.addEventListener('hashchange', function () { var m = String(location.hash).match(/^#r\/(.+)$/); if (m && window.CU) twOpenRecLink(decodeURIComponent(m[1])); });

  /* ═════════════ S31 last changed · 🔗 link in every edit window ═════════════ */
  function ago(ms) { var s = (Date.now() - ms) / 1000; if (s < 90) return 'just now'; if (s < 3600) return Math.round(s / 60) + ' min ago'; if (s < 86400) return Math.round(s / 3600) + ' h ago'; if (s < 86400 * 30) return Math.round(s / 86400) + ' days ago'; return new Date(ms).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }); }
  function tsOf(r) { var t = r._ts || r.updatedAt || r.at || r.createdAt; if (!t) return null; if (typeof t === 'number') return t; var m = String(t).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4}),?\s*(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?/i); if (m) { var h = +m[4] % 12 + (/pm/i.test(m[7] || '') ? 12 : 0); return +new Date(+m[3], +m[2] - 1, +m[1], h, +m[5]); } var p = Date.parse(t); return isNaN(p) ? null : p; }
  function lastChanged() {
    [].forEach.call(document.querySelectorAll('.overlay.on'), function (ov) {
      var id = ov.__twRhId; if (!id || ov.querySelector('.tw-lc')) return;
      var H = (DB.recHistory || {})[id], last = H && H.length ? H[H.length - 1] : null, f = findRec(id);
      var at = last ? Date.parse(last.at) : f ? tsOf(f.rec) : null, by = last ? last.by : f ? f.rec._by || f.rec.by : '';
      var foot = ov.querySelector('.modal-footer'); if (!foot) return;
      var d = document.createElement('div'); d.className = 'tw-lc';
      d.innerHTML = (at ? '🕘 Last changed' + (by ? ' by <b>' + E(by) + '</b>' : '') + ', ' + ago(at) : '') + ' <button type="button" class="tw-cp" title="Copy a link to this record" onclick="twCopyLink(\'' + E(id) + '\')">🔗 Link</button>';
      foot.insertBefore(d, foot.firstChild);
    });
  }

  /* ═════════════ S29 · copy buttons ═════════════ */
  var CPRE = /^(GSTIN|GST|PAN|A\/C|Acc(?:ount)? No\.?|IFSC|IMO|Official No\.?|Off\.? No\.?|Call ?sign|MMSI|Reg(?:istration)? No\.?|Policy No\.?|CIN|TAN|UDYAM)\s*(?:No\.?)?\s*[:#.-]?\s*([A-Z0-9][A-Z0-9\/ -]{3,30})$/i;
  function copyButtons(root) {
    [].forEach.call(root.querySelectorAll('span:not([data-twcp]),div:not([data-twcp]),td:not([data-twcp]),code:not([data-twcp])'), function (el) {
      el.setAttribute('data-twcp', 1);
      if (el.children.length > 2 || el.querySelector('div,table,input,button') || el.closest('.tw-cp,button,a,.modal-footer')) return;
      var t = el.textContent.replace(/\s+/g, ' ').trim(); if (t.length > 60) return;
      var m = t.match(CPRE); if (!m) return; var v = m[2].trim();
      var b = document.createElement('button'); b.type = 'button'; b.className = 'tw-cp'; b.title = 'Copy ' + m[1]; b.textContent = '⧉';
      b.onclick = function (e) { e.stopPropagation(); e.preventDefault(); copy(v, m[1]); };
      el.appendChild(b);
    });
  }

  /* ═════════════ S32 · Undo for 10 seconds ═════════════ */
  var undoBuf = [], undoT = null;
  function undoBar(text, fn) {
    var o = $i('tw-undo'); if (o) o.remove();
    var b = document.createElement('div'); b.id = 'tw-undo'; b.className = 'tw-undo';
    b.innerHTML = '<span>' + text + '</span><button type="button">↶ Undo</button><i></i>';
    b.querySelector('button').onclick = function () { b.remove(); fn(); };
    document.body.appendChild(b); setTimeout(function () { if (b.parentNode) b.remove(); }, 10000);
  }
  function rerender() { try { var h = PAGE_HOOKS[curPage()]; if (h && typeof window[h] === 'function') window[h](); } catch (e) {} try { if (typeof renderAlertsCentre === 'function' && curPage() === 'due') renderAlertsCentre(); } catch (e) {} }
  (function () {
    var t = setInterval(function () {
      if (typeof window.recordToRecentDeletes !== 'function' || window.recordToRecentDeletes.__tw) { if (window.recordToRecentDeletes && window.recordToRecentDeletes.__tw) clearInterval(t); return; }
      clearInterval(t); var o = window.recordToRecentDeletes;
      var w = function (col, item, title) {
        var r = o.apply(this, arguments);
        try {
          if (!boss() || /copy merged|duplicate merged|old copy/i.test(String(title || ''))) return r;
          var tr = (DB.recentDeletions || []).filter(function (x) { return x && x.col === col && x.item && item && x.item.id === item.id; })[0]; if (!tr) return r;   /* newest entry (list is newest-first) */
          if (undoBuf.some(function (u) { return u.id === tr.trashId || (u.key && u.key === col + '|' + item.id); })) return r;
          undoBuf.push({ id: tr.trashId, title: tr.title, key: col + '|' + item.id }); clearTimeout(undoT);
          undoT = setTimeout(function () { var B = undoBuf.slice(); undoBuf = []; undoBar('🗑 ' + (B.length === 1 ? 'Deleted “' + E(String(B[0].title).slice(0, 50)) + '”' : B.length + ' items deleted'), function () { B.forEach(function (x) { try { restoreFromTrash(x.id); } catch (e) {} }); try { saveDB(); TWSync.syncNow(); } catch (e) {} rerender(); toast('↶ Brought back', 'var(--ok)'); }); }, 700);
        } catch (e) {}
        return r;
      };
      w.__tw = 1; window.recordToRecentDeletes = w; try { recordToRecentDeletes = w; } catch (e) {}
    }, 500);
  })();
  (function () { var t = setInterval(function () { if (typeof window.twTaskDone !== 'function' || window.twTaskDone.__tw) return; clearInterval(t); var o = window.twTaskDone; var w = function (id) { var x = L('taskList').filter(function (k) { return k.id === id; })[0], before = x ? JSON.stringify(x) : null; var r = o.apply(this, arguments); if (x && before) undoBar('✓ Marked done: ' + E(String(x.title).slice(0, 50)), function () { var b = JSON.parse(before); Object.keys(b).forEach(function (k) { x[k] = b[k]; }); delete x.doneAt; delete x.doneBy; try { saveDB(); TWSync.syncNow(['taskList']); } catch (e) {} try { twBuildHome(true); } catch (e) {} rerender(); }); return r; }; w.__tw = 1; window.twTaskDone = w; }, 500); })();

  /* ═════════════ S34 · tip of the day ═════════════ */
  var TIPS = [
    'Tap any tug name in a list to see its 🪪 tug card — status, papers due, crew and the last port.',
    'Click a column heading in any table to sort it. Click again to reverse.',
    'Press ← → in the file viewer to go through all files of a folder.',
    'Swipe an alert to the right on the phone to mark it done, to the left to snooze it.',
    'Half-filled a form and the window closed? Open it again — TugWatch offers to restore your draft.',
    'Deleted something by mistake? Press ↶ Undo in the bar at the bottom within 10 seconds.',
    'Every edit window has 🔗 Link — send it on WhatsApp and it opens straight to that record.',
    'The ▤ button at the top switches between compact and comfortable lists.',
    'Use 👤 on an alert to give it to a person with a date. It appears on their home screen.',
    'Date boxes have shortcuts: Today, Yesterday, +7 d, +30 d, +1 yr.',
    'The Health check page shows in one look if anything needs fixing.',
    'Press the browser Back button — it goes to the previous TugWatch page now.',
    'Click ⧉ next to GST, PAN, IFSC, IMO or Official No. to copy it.',
    'Your owner’s letter (profit, downtime, diesel, renewals) is on Tug Profitability → 📄 Owner’s letter.',
    'Signatures with 🔒 need the Master’s OK — ask once, and the Master can allow “always”.',
    'The 🗺 Tug map shows where each tug is, from the Port of Call register.',
    'Tick rows in a list, then ⬇ Excel or 👤 Give to… acts on all of them at once.',
    'Customise mode lets the Master rename anything, add list options and hide fields — no update needed.',
    'Each company has its own colour line — the Master can change it under Companies → 🎨 Company colours.',
    'Print preview shows the page first — tick “Print straight away next time” to skip it.'
  ];
  (function () { var t = setInterval(function () { if (!window.TWWORK || !TWWORK.homeCards || TWWORK.homeCards.__tip) return; clearInterval(t); var o = TWWORK.homeCards; var w = function () { var h = o.apply(this, arguments); try { if (ls('tw_tip_' + who()) === td()) return h; var n = Math.floor(Date.parse(td()) / 864e5) % TIPS.length; h += '<div class="tw-home-card tw-tip"><span>💡</span><div><b>Did you know?</b><small>' + E(TIPS[n]) + '</small></div><button class="btn btn-ghost btn-sm" onclick="localStorage.setItem(\'tw_tip_' + E(who()) + '\',\'' + td() + '\');this.closest(\'.tw-tip\').remove()">✕</button></div>'; } catch (e) {} return h; }; w.__tip = 1; TWWORK.homeCards = w; }, 700); })();

  /* ═════════════ heartbeat ═════════════ */
  var seenOv = null, dirty = 1, lastPg = null, idle = 0;
  /* v9.98: only look the page over again when something on it changed (it used to re-scan every table every second) */
  try { new MutationObserver(function (m) { for (var i = 0; i < m.length; i++) { var t = m[i].target; if (t && t.closest && t.closest('#fleet-live-ticker-bar, #tw-home, .tw-toast, #toast')) continue; dirty = 1; return; } }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  setInterval(function () {
    if (!window.DB || !window.CU || document.hidden) return;
    var p = activePage();
    if (!dirty && p === lastPg && ++idle < 10) return;
    dirty = 0; lastPg = p; idle = 0;
    try { hookGo(); route(); densityButton(); batchBar(); } catch (e) {}
    try { if (p) { chips(p); tables(p); copyButtons(p); } } catch (e) { console.warn('small things', e); }
    try { coEdges(); tugCardButtons(); badges(); lastChanged(); } catch (e) {}
    try { [].forEach.call(document.querySelectorAll('.overlay.on'), function (ov) { tables(ov); copyButtons(ov); offerDraft(ov); }); } catch (e) {}
    var top = topOverlay(); if (top) lastOv = top;
  }, 1000);
  /* forget "seen" marks when an overlay closes, so the next opening offers the draft again */
  setInterval(function () { [].forEach.call(document.querySelectorAll('.overlay:not(.on)'), function (ov) { if (ov.__twDraftSeen || ov.__twDirty) { ov.__twDraftSeen = 0; ov.__twDirty = false; } }); }, 1500);

  var st = document.createElement('style');
  st.textContent = [
    /* tug card */
    '.tw-tc{max-width:420px!important;padding:0!important;overflow:hidden;border-radius:20px!important}.tw-tc-hd{position:relative;height:170px;border-radius:14px;overflow:hidden;background:linear-gradient(135deg,#0b2545,#1d4ed8);border-bottom:4px solid var(--cc)}.tw-tc-hd img{width:100%;height:100%;object-fit:cover;display:block}.tw-tc-ni{font-size:64px;height:100%;display:flex;align-items:center;justify-content:center}',
    '.tw-tc-nm{position:absolute;left:0;right:0;bottom:0;padding:24px 16px 10px;background:linear-gradient(transparent,rgba(0,0,0,.7));color:#fff}.tw-tc-nm b{display:block;font-size:20px;letter-spacing:.3px}.tw-tc-nm span{font-size:12px;opacity:.9}',
    '.tw-tc-x{position:absolute;top:10px;right:10px;width:30px;height:30px;border-radius:50%;border:0;background:rgba(0,0,0,.45);color:#fff;font-size:14px;cursor:pointer}',
    '.tw-tc-st{display:flex;justify-content:space-between;gap:8px;align-items:center;padding:10px 16px 4px;font-weight:700;font-size:13px}.tw-tc-co{font-size:11.5px;color:var(--cc);border:1px solid var(--cc);border-radius:999px;padding:2px 9px}',
    '.tw-tc-g{padding:4px 16px}.tw-tc-r{display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px dashed var(--b1);font-size:12.5px}.tw-tc-r span{color:var(--t3);width:110px;flex:0 0 110px}.tw-tc-r b{flex:1;min-width:0;font-weight:700}',
    '.tw-tc-sec{padding:8px 16px 2px;font-size:11px;font-weight:800;color:var(--t3);text-transform:uppercase;letter-spacing:.6px}.tw-tc-ex{padding:3px 16px;font-size:12.5px}.tw-tc-ex span{font-weight:800}.tw-tc-ok{padding:8px 16px;font-size:12.5px;color:#16a34a;font-weight:700}',
    '.tw-tc-act{display:flex;flex-wrap:wrap;gap:6px;padding:12px 16px 16px}',
    '.tw-flash{animation:twFl 1.6s ease}@keyframes twFl{0%,60%{box-shadow:0 0 0 4px rgba(37,99,235,.45)}}',
    /* chips + company colour */
    '.tw-tug{display:inline-flex;align-items:center;gap:5px;padding:2px 9px 2px 7px;border-radius:999px;background:var(--s2,#f1f5f9);border:1px solid var(--b1);font-weight:700;font-size:12px;cursor:pointer;white-space:nowrap;box-shadow:inset 3px 0 0 var(--cc)}.tw-tug:hover{border-color:var(--accent,#2563eb)}.tw-tug i{width:7px;height:7px;border-radius:50%;display:inline-block}',
    'tr.tw-corow>td:first-child{box-shadow:inset 3px 0 0 var(--cc)}.tw-cotop{box-shadow:inset 0 3px 0 var(--cc)!important}',
    '.tw-coc-r{display:flex;align-items:center;gap:10px;padding:6px 0;border-bottom:1px dashed var(--b1)}.tw-coc-r input{width:40px;height:28px;border:0;background:none;padding:0}',
    /* S2 compact */
    'body.tw-compact table td,body.tw-compact table th{padding-top:4px!important;padding-bottom:4px!important}body.tw-compact .data-card{padding:10px!important}body.tw-compact .tal-row{padding:5px 10px!important;margin-bottom:4px!important}body.tw-compact .tw-hero-t{padding:10px 12px!important}body.tw-compact .tw-hero-t b{font-size:24px!important}body.tw-compact .nav-item{padding-top:5px!important;padding-bottom:5px!important}body.tw-compact .vacc-hdr{padding-top:8px!important;padding-bottom:8px!important}body.tw-compact .page{font-size:12.5px}',
    /* S4 badges */
    '#sidebar .nav-badge[data-tone=zero]{display:none!important}#sidebar .nav-badge[data-tone=grey]{background:var(--s2,#eef2f6)!important;color:var(--t2,#475569)!important;border-color:transparent!important}#sidebar .nav-badge[data-tone=amb]{background:#f59e0b!important;color:#fff!important}#sidebar .nav-badge[data-tone=red]{background:#dc2626!important;color:#fff!important}',
    /* S6 phone top bar */
    '@media(max-width:760px){#live-clock,#topbar-tide-mini-widget,#tw-dense,#theme-toggle,#tw-crx-btn,#tw-ap-btn{display:none!important}}',
    /* S10 / S14 */
    'th.tw-sortable{cursor:pointer;user-select:none}th.tw-sortable:hover{color:var(--accent,#2563eb)}th.tw-sortable::after{content:" ⇅";opacity:.25;font-size:.85em}th.tw-sortable[data-dir=asc]::after{content:" ▲";opacity:.9}th.tw-sortable[data-dir=desc]::after{content:" ▼";opacity:.9}',
    'tr.tw-age-od>td{background:rgba(220,38,38,.07)!important}tr.tw-age-soon>td{background:rgba(245,158,11,.09)!important}',
    /* drafts, date chips, last changed, copy, undo */
    '.tw-dr-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:#eff6ff;border:1px solid #bfdbfe;color:#1e3a8a;border-radius:12px;padding:8px 12px;margin:0 0 12px;font-size:12.5px;font-weight:600}.tw-dr-bar span{flex:1}',
    '.tw-ds{position:fixed;z-index:200400;display:none;gap:4px;background:var(--bg1,#fff);border:1px solid var(--b2);border-radius:999px;padding:4px;box-shadow:0 8px 22px rgba(15,23,42,.18)}.tw-ds button{border:0;background:var(--s2,#f1f5f9);color:var(--t1);border-radius:999px;padding:5px 10px;font-size:11.5px;font-weight:700;cursor:pointer;white-space:nowrap}.tw-ds button:hover{background:var(--accent,#2563eb);color:#fff}',
    '.tw-lc{margin-right:auto;font-size:11.5px;color:var(--t3);display:flex;align-items:center;gap:6px;flex-wrap:wrap}',
    '.tw-cp{border:1px solid var(--b2);background:var(--bg1,#fff);color:var(--t2);border-radius:6px;padding:0 5px;margin-left:5px;font-size:11px;line-height:17px;cursor:pointer;vertical-align:middle}.tw-cp:hover{color:var(--accent,#2563eb);border-color:var(--accent,#2563eb)}',
    '.tw-undo{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:200600;display:flex;align-items:center;gap:12px;background:#0f172a;color:#fff;border-radius:999px;padding:10px 12px 10px 18px;font-size:13px;font-weight:600;box-shadow:0 12px 30px rgba(0,0,0,.3);overflow:hidden;max-width:calc(100vw - 20px)}.tw-undo button{border:0;background:#38bdf8;color:#0f172a;border-radius:999px;padding:6px 14px;font-weight:800;cursor:pointer}.tw-undo i{position:absolute;left:0;bottom:0;height:3px;background:#38bdf8;animation:twUn 10s linear forwards}@keyframes twUn{from{width:100%}to{width:0}}',
    '.tw-tip{border-style:dashed!important}',
    '[data-theme=dark] .tw-dr-bar{background:#0c1a33;border-color:#1e3a8a;color:#93c5fd}[data-theme=dark] .tw-tug{background:#1f2937;border-color:#334155}[data-theme=dark] .tw-ds{background:#111827;border-color:#1f2937}[data-theme=dark] .tw-ds button{background:#1f2937;color:#e5e7eb}'
  ].join('\n');
  document.head.appendChild(st);
})();
