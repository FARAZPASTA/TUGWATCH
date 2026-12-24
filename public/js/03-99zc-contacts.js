/* ═══════════════════════════════════════════════════════════════════════
   9.99.3 — 📞 crew contacts on the vessel card
   Numbers come from the crew list / crew profile (mob · mobile · phone ·
   whatsapp). On every vessel card: one tap to call the Master and the
   Driver, and a “📞 Crew & contacts” tab with everyone on board —
   📞 call · 💬 WhatsApp, and “add number” for anyone without one.
   twCrewOf(vid) / twCallSheet(vid) can be used anywhere.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function nn(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function vs() { return (DB.vessels || []).filter(function (v) { return v && v.id; }); }
  var RANK = [[/master|captain|skipper|\bnkk\b/i, 1, 'Master'], [/serang|tindal/i, 2, ''], [/chief eng|c\/e\b|\bce\b/i, 3, ''], [/driver/i, 4, 'Driver'], [/chief off|c\/o\b|mate/i, 5, ''], [/second eng|2nd eng|engineer/i, 6, ''], [/bosun|sukani|helms/i, 7, ''], [/ab |a\.b|seaman|deck/i, 8, ''], [/oiler|fireman|greaser/i, 9, ''], [/cook/i, 10, '']];
  function rankOf(c) { var r = String(c.role || c.rank || ''); for (var i = 0; i < RANK.length; i++) if (RANK[i][0].test(r)) return RANK[i][1]; return 20; }
  function phoneOf(c) { var p = [c.mob, c.mobile, c.phone, c.whatsapp, c.mob2, c.contact].filter(function (x) { return x && /\d{6,}/.test(String(x).replace(/\D/g, '')); })[0]; return p ? String(p).trim() : ''; }
  function tel(p) { var d = String(p || '').replace(/[^\d+]/g, ''); if (/^\d{10}$/.test(d)) d = '+91' + d; else if (/^0\d{10}$/.test(d)) d = '+91' + d.slice(1); else if (/^91\d{10}$/.test(d)) d = '+' + d; return d; }
  function wa(p) { return tel(p).replace(/^\+/, ''); }
  function signedOff(c) { if (c && c.arriving && c.arrDate && c.arrDate > (typeof today === 'function' ? today() : '')) return true; return /sign(ed)?\s*off|left|resigned|inactive|terminated|ex-?crew/i.test(String(c.status || '')) || (c.sof && c.sof <= (typeof today === 'function' ? today() : '9999')); }
  window.twCrewOf = function (vid) {
    var v = vs().filter(function (x) { return x.id === vid; })[0]; if (!v) return [];
    var key = nn(v.name);
    return (DB.crew || []).filter(function (c) { return c && c.name && (c.vessel === vid || (c.vessel && nn(c.vessel) === key)) && !signedOff(c); })
      .map(function (c) { return { c: c, idx: DB.crew.indexOf(c), name: c.name, role: c.role || c.rank || '', ph: phoneOf(c), r: rankOf(c) }; })
      .sort(function (a, b) { return a.r - b.r || String(a.name).localeCompare(String(b.name)); });
  };
  function key(list) { var m = list.filter(function (x) { return x.r === 1; })[0] || list.filter(function (x) { return x.r === 2; })[0], d = list.filter(function (x) { return x.r === 4; }); return { m: m, d: d }; }
  function callBtn(x, lab) { return x && x.ph ? '<a class="tw-cl-b" href="tel:' + E(tel(x.ph)) + '" onclick="event.stopPropagation()" title="Call ' + E(x.name) + ' — ' + E(x.ph) + '">📞 ' + E(lab) + '</a>' : ''; }
  function rows(vid, list) {
    if (!list.length) return '<div class="tw-cl-empty">No crew on this vessel in the crew list. Add crew with their vessel set to this one, and their numbers show here.</div>';
    return '<div class="tw-cl-list">' + list.map(function (x) {
      return '<div class="tw-cl-r"><div class="tw-cl-n"><b>' + E(x.name) + '</b><span>' + E(x.role || '—') + (x.ph ? ' · ' + E(x.ph) : '') + '</span>' + (window.twCocLine ? twCocLine(x.c, x.r) : '') + '</div>'
        + (x.ph ? '<a class="tw-cl-b" href="tel:' + E(tel(x.ph)) + '" onclick="event.stopPropagation()">📞 Call</a><a class="tw-cl-b wa" href="https://wa.me/' + E(wa(x.ph)) + '" target="_blank" rel="noopener" onclick="event.stopPropagation()">💬 WhatsApp</a>'
          : '<button class="tw-cl-b none" onclick="event.stopPropagation();try{openEdit(\'crew\',' + x.idx + ')}catch(e){go(\'crew\')}">＋ add number</button>') + '</div>';
    }).join('') + '</div>';
  }
  function allNums(list) { return list.filter(function (x) { return x.ph; }).map(function (x) { return x.name + ' (' + (x.role || '') + '): ' + x.ph; }).join('\n'); }
  window.twCallSheet = function (vid) {
    var v = vs().filter(function (x) { return x.id === vid; })[0]; if (!v) return; var L = twCrewOf(vid), o = $i('tw-cls'); if (o) o.remove();
    var m = document.createElement('div'); m.id = 'tw-cls'; m.className = 'overlay on'; m.style.zIndex = 10070;
    m.innerHTML = '<div class="modal" style="max-width:520px"><div class="modal-title">📞 ' + E(v.name) + ' — crew contacts</div><div class="modal-sub">' + L.length + ' on board · ' + L.filter(function (x) { return x.ph; }).length + ' with a number. From the crew list.</div>' + rows(vid, L)
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-cls\').remove()">Close</button>' + (L.some(function (x) { return x.ph; }) ? '<button class="btn btn-outline" onclick="twCopyNums(\'' + E(vid) + '\')">📋 Copy all numbers</button>' : '') + '</div></div>';
    document.body.appendChild(m);
  };
  window.twCopyNums = function (vid) { var v = vs().filter(function (x) { return x.id === vid; })[0], t = (v ? v.name + '\n' : '') + allNums(twCrewOf(vid)); try { navigator.clipboard.writeText(t); toast('Numbers copied', 'var(--ok)'); } catch (e) { prompt('Copy:', t); } };

  /* the vessel card: call buttons in the header + a “📞 Crew & contacts” tab */
  function inject() {
    var list = $i('vessel-list'); if (!list || !list.offsetParent) return;
    var cards = list.querySelectorAll('.vacc');
    for (var i = 0; i < cards.length; i++) injectOne(cards[i]);
  }
  function injectOne(card) {
    (function () {
      var vid = card.id.replace(/^vc-/, ''), L = twCrewOf(vid), sig = L.map(function (x) { var c = x.c; return x.name + x.role + x.ph + (c.coc || '') + (c.cexp || '') + (c.cocGrade || '') + ((c.docs || []).length); }).join('|');
      if (card.getAttribute('data-twc') === sig) return;
      if (card.hasAttribute('data-twc')) { [].forEach.call(card.querySelectorAll('.tw-cl-h,#vt-crew-' + vid), function (x) { x.remove(); }); [].forEach.call(card.querySelectorAll('.tab-bar .tab'), function (x) { if (/Crew & contacts|CoC & contacts/.test(x.textContent)) x.remove(); }); }
      card.setAttribute('data-twc', sig);
      var K = key(L), hr = card.querySelector('.vacc-hdr-r');
      if (hr) {
        var h = document.createElement('span'); h.className = 'tw-cl-h';
        h.innerHTML = callBtn(K.m, K.m && K.m.r === 1 ? 'Master' : (K.m ? K.m.role || 'Master' : '')) + K.d.slice(0, 2).map(function (d, j) { return callBtn(d, K.d.length > 1 ? 'Driver ' + (j + 1) : 'Driver'); }).join('')
          + '<button class="tw-cl-b crew" onclick="event.stopPropagation();twCallSheet(\'' + E(vid) + '\')" title="Everyone on board, with numbers">👥 Crew ' + L.length + '</button>'
          + (function () { if (!window.twCocState) return ''; var bad = L.filter(function (x) { return (x.r === 1 || x.r === 2 || x.r === 4) && /missing|expired/.test(twCocState(x.c)[0]); }); return bad.length ? '<button class="tw-cl-b" style="border-color:#dc2626;color:#b91c1c;background:#fef2f2" onclick="event.stopPropagation();VC.tab[\'' + E(vid) + '\']=\'crew\';VC.open[\'' + E(vid) + '\']=true;renderVessels()" title="' + E(bad.map(function (x) { return x.name + ': ' + twCocState(x.c)[2]; }).join('\n')) + '">⚠ CoC ' + bad.length + '</button>' : ''; })();
        hr.insertBefore(h, hr.firstChild);
      }
      var bar = card.querySelector('.vacc-body .tab-bar'), body = card.querySelector('.vacc-body');
      if (bar && body && !card.querySelector('#vt-crew-' + vid)) {
        var on = false; try { on = VC.tab[vid] === 'crew'; } catch (e) {}
        var t = document.createElement('div'); t.className = 'tab' + (on ? ' on' : ''); t.textContent = '👥 Crew, CoC & contacts'; t.setAttribute('onclick', "setVCTab(event,'" + vid + "','crew')");
        bar.insertBefore(t, bar.children[1] || null);
        var p = document.createElement('div'); p.className = 'tab-panel' + (on ? ' on' : ''); p.id = 'vt-crew-' + vid;
        p.innerHTML = '<div class="tw-cl-top"><b>Crew on board</b><span>' + L.filter(function (x) { return x.ph; }).length + ' of ' + L.length + ' have a number</span>' + (L.some(function (x) { return x.ph; }) ? '<button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();twCopyNums(\'' + E(vid) + '\')">📋 Copy all numbers</button>' : '') + (window.twKeyCrewCopy ? '<button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();twKeyCrewCopy(\'' + E(vid) + '\')" title="Name, CoC grade, number, validity, INDoS and mobile — for letters and forms">📋 Master & driver details</button>' : '') + '</div>' + rows(vid, L);
        body.appendChild(p);
        if (on) { [].forEach.call(bar.querySelectorAll('.tab'), function (x) { if (x !== t) x.classList.remove('on'); }); [].forEach.call(body.querySelectorAll('.tab-panel'), function (x) { if (x !== p) x.classList.remove('on'); }); }
      }
    })();
  }
  if (window.TWCard) TWCard.use('crew-contacts', function (card) { injectOne(card); });
  else setInterval(inject, 900);
  /* inject straight after the cards are drawn, so the buttons never pop in late */
  if (!window.TWCard) (function () { var t = setInterval(function () { if (typeof window.renderVessels !== 'function' || typeof window.toggleVC !== 'function') return; clearInterval(t);
    ['renderVessels', 'toggleVC'].forEach(function (fn) { var o = window[fn]; if (o.__twCl) return; var w = function () { var r = o.apply(this, arguments); try { inject(); } catch (e) {} return r; }; Object.keys(o).forEach(function (k) { w[k] = o[k]; }); w.__twCl = 1; window[fn] = w; }); }, 800); })();
  window.twCrewInject = inject;

  var st = document.createElement('style');
  st.textContent = '.tw-cl-h{display:inline-flex;gap:4px;flex-wrap:wrap;margin-right:4px}.tw-cl-b{display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:700;padding:4px 9px;border-radius:999px;border:1px solid #16a34a;color:#15803d;background:#f0fdf4;text-decoration:none;cursor:pointer;white-space:nowrap}'
    + '.tw-cl-b.wa{border-color:#22c55e;background:#dcfce7;color:#166534}.tw-cl-b.crew{border-color:var(--b1);background:var(--s2,#f1f5f9);color:var(--t1)}.tw-cl-b.none{border-style:dashed;border-color:var(--b1);background:transparent;color:var(--t3)}'
    + '.tw-cl-list{display:grid;gap:6px;margin-top:6px}.tw-cl-r{display:flex;align-items:center;gap:6px;border:1px solid var(--b1);border-radius:10px;padding:7px 10px}.tw-cl-n{flex:1;min-width:0}.tw-cl-n b{display:block;font-size:13px}.tw-cl-n span{font-size:11px;color:var(--t3)}'
    + '.tw-cl-top{display:flex;align-items:center;gap:10px;margin-bottom:4px}.tw-cl-top span{font-size:11.5px;color:var(--t3);flex:1}.tw-cl-empty{font-size:12.5px;color:var(--t3);padding:10px}'
    + '@media(max-width:768px){.tw-cl-h .tw-cl-b{padding:6px 10px;font-size:12px}.tw-cl-r{flex-wrap:wrap}.tw-cl-r .tw-cl-b{padding:7px 12px}}'
    + '[data-theme=dark] .tw-cl-b{background:#052e16;color:#bbf7d0}[data-theme=dark] .tw-cl-b.crew{background:var(--s2);color:var(--t1)}';
  document.head.appendChild(st);
})();
