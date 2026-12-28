/* ═══════════════════════════════════════════════════════════════════════
   📋 Renewals board (9.99.54) — certificates + crew documents, one place
   Columns:  🔄 Start now  →  📨 Applied  →  🆕 New received · upload  →  done
   • Certificates use the existing steps (twRenew): applied → issued → upload.
   • Crew documents (Passport, CDC, COC, Medical) get the same steps here:
     📨 Mark applied (date, where) → 🆕 New received (new expiry, new no.)
     → the crew record is updated; the old expiry is kept in the history.
   • "Start now" = expired, or expiring within the window (Master sets it,
     default 60 days). "Applied" for more than 21 days shows ⏰ chase.
   • twRenewItems(days) is shared with the 📄 Monthly owner report.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function L(k) { return (window.DB && Array.isArray(DB[k]) ? DB[k] : []).filter(Boolean); }
  function td() { return typeof today === 'function' ? today() : new Date().toISOString().slice(0, 10); }
  function fd(d) { return d ? (typeof fmtDate === 'function' ? fmtDate(d) : d) : '—'; }
  function vn(id) { try { return typeof vname === 'function' ? vname(id) : id; } catch (e) { return id; } }
  function dd(d) { return d ? Math.round((Date.parse(String(d).slice(0, 10) + 'T00:00:00') - Date.parse(td() + 'T00:00:00')) / 864e5) : null; }
  function cfg() { return ((window.DB && DB.masterConfig) || {}).renewals || {}; }
  function win() { return +cfg().days || 60; }
  function boss() { return !!(window.CU && /master|admin/i.test(CU.role || '')); }
  var DOCS = [['pexp', 'Passport', 'passno'], ['cdcexp', 'CDC', 'cdc'], ['cexp', 'COC', 'coc'], ['mexp', 'Medical', '']];
  function onBoard(m) { return !m.archived && !m.deleted && !/sign(ed)?\s*-?off|left|resign|inactive|ex-?crew/i.test(m.status || ''); }

  window.twRenewItems = function (days) {
    days = days == null ? win() : days;
    var out = [], latest = {};
    L('certs').forEach(function (c) { if (!c.expiry || c.noexp || (c.replaced && c.replaced.by)) return; var k = c.vessel + '|' + String(c.name || '').toUpperCase().trim(); if (!latest[k] || String(c.expiry) > String(latest[k].expiry)) latest[k] = c; });
    Object.keys(latest).forEach(function (k) {
      var c = latest[k], d = dd(c.expiry), st = (c.renewal && c.renewal.status) || '';
      if (!st && (d == null || d > days)) return;
      out.push({ t: 'cert', id: c.id, what: c.name || 'Certificate', who: vn(c.vessel), exp: String(c.expiry).slice(0, 10), days: d, st: st === 'issued' ? 'issued' : st === 'applied' ? 'applied' : '', on: c.renewal && c.renewal.appliedOn, to: c.renewal && c.renewal.appliedTo, icon: '📜' });
    });
    L('crew').filter(onBoard).forEach(function (m) {
      DOCS.forEach(function (D) {
        var exp = m[D[0]]; if (!exp) return; var r = (m.renew || {})[D[0]] || {}, d = dd(exp), st = r.status || '';
        if (!st && (d == null || d > days)) return;
        out.push({ t: 'crew', id: m.id, k: D[0], what: D[1], who: m.name + (m.vessel ? ' · ' + vn(m.vessel) : ''), exp: String(exp).slice(0, 10), days: d, st: st, on: r.appliedOn, to: r.appliedTo, icon: '🪪' });
      });
    });
    return out.sort(function (a, b) { return (a.days == null ? 9e9 : a.days) - (b.days == null ? 9e9 : b.days); });
  };

  function card(x, i) {
    var due = x.days == null ? '' : x.days < 0 ? '<b style="color:#dc2626">expired ' + (-x.days) + ' d ago</b>' : x.days === 0 ? '<b style="color:#dc2626">expires today</b>' : 'expires in ' + x.days + ' d';
    var wait = x.st === 'applied' && x.on ? -dd(x.on) : null;
    return '<div class="tw-rn-c" style="animation-delay:' + Math.min(400, i * 25) + 'ms" onclick="twRenewOpen(' + i + ')">'
      + '<div class="tw-rn-w">' + x.icon + ' ' + E(x.what) + '</div><div class="tw-rn-who">' + E(x.who) + '</div>'
      + '<div class="tw-rn-d">' + fd(x.exp) + ' · ' + due + '</div>'
      + (x.st === 'applied' ? '<div class="tw-rn-d">📨 applied ' + fd(x.on) + (x.to ? ' · ' + E(x.to) : '') + (wait != null && wait > 21 ? ' · <b style="color:#b45309">⏰ waiting ' + wait + ' d — chase</b>' : '') + '</div>' : '')
      + '</div>';
  }
  var ITEMS = [];
  window.twRenewals = function () {
    ITEMS = twRenewItems();
    var col = function (st, title, hint) {
      var a = []; ITEMS.forEach(function (x, i) { if (x.st === st) a.push(card(x, i)); });
      return '<div class="tw-rn-col"><div class="tw-rn-h">' + title + ' <span>' + a.length + '</span></div><div class="tw-rn-hint">' + hint + '</div>' + (a.join('') || '<div class="tw-rn-none">—</div>') + '</div>';
    };
    var o = $i('tw-rn'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'tw-rn'; o.className = 'overlay on';
    o.innerHTML = '<div class="modal tw-rn-m" style="max-width:1100px;width:96vw"><div class="modal-hdr"><div class="modal-title">📋 Renewals — certificates & crew documents</div><button class="modal-close" onclick="document.getElementById(\'tw-rn\').remove()">✕</button></div>'
      + '<div class="modal-body" style="max-height:78vh;overflow:auto"><div style="font-size:12.5px;color:var(--t3);margin-bottom:10px">Everything expired or expiring in the next <b>' + win() + ' days</b>, and every renewal already started. Tap a card for its next step.'
      + (CU && CU.role === 'master' ? ' <select class="fi" style="width:auto;display:inline-block;padding:2px 6px" onchange="twRenewWin(this.value)">' + [30, 45, 60, 90, 120].map(function (d) { return '<option' + (d === win() ? ' selected' : '') + ' value="' + d + '">' + d + ' days</option>'; }).join('') + '</select>' : '') + '</div>'
      + '<div class="tw-rn-g">' + col('', '🔄 Start now', 'not applied yet') + col('applied', '📨 Applied', 'waiting for the new one') + col('issued', '🆕 New received', 'upload it to finish') + '</div></div></div>';
    o.onclick = function (e) { if (e.target === o) o.remove(); };
    document.body.appendChild(o);
  };
  window.twRenewWin = function (d) { try { DB.masterConfig = DB.masterConfig || {}; DB.masterConfig.renewals = Object.assign({}, DB.masterConfig.renewals || {}, { days: +d }); saveDB(); } catch (e) {} twRenewals(); };
  window.twRenewOpen = function (i) {
    var x = ITEMS[i]; if (!x) return;
    if (x.t === 'cert') { if (typeof twRenew === 'function') twRenew(x.id); return; }
    crewStep(x);
  };

  /* crew document steps */
  function crewStep(x) {
    var m = L('crew').filter(function (c) { return c.id === x.id; })[0]; if (!m) return;
    var r = (m.renew || {})[x.k] || {}, D = DOCS.filter(function (d) { return d[0] === x.k; })[0];
    var o = $i('tw-rnc'); if (o) o.remove(); o = document.createElement('div'); o.id = 'tw-rnc'; o.className = 'overlay on'; o.style.zIndex = 10070;
    var body = !r.status
      ? '<div class="fg"><label class="fl">Applied on</label><input class="fi" type="date" id="rnc-on" value="' + td() + '"></div><div class="fg"><label class="fl">Applied to / through</label><input class="fi" id="rnc-to" placeholder="e.g. DG Shipping, passport office, clinic"></div><button class="btn btn-primary" onclick="twRenewCrewSave(\'' + E(x.id) + '\',\'' + x.k + '\',\'applied\')">📨 Mark applied</button>'
      : '<div style="font-size:12.5px;margin-bottom:8px">📨 Applied ' + fd(r.appliedOn) + (r.appliedTo ? ' · ' + E(r.appliedTo) : '') + '</div><div class="fg"><label class="fl">New expiry date *</label><input class="fi" type="date" id="rnc-exp"></div>' + (D[2] ? '<div class="fg"><label class="fl">New number (if changed)</label><input class="fi" id="rnc-no" value="' + E(m[D[2]] || '') + '"></div>' : '') + '<button class="btn btn-primary" onclick="twRenewCrewSave(\'' + E(x.id) + '\',\'' + x.k + '\',\'done\')">🆕 New received — update crew record</button> <button class="btn btn-ghost" onclick="twRenewCrewSave(\'' + E(x.id) + '\',\'' + x.k + '\',\'\')">↺ Reset</button>';
    o.innerHTML = '<div class="modal" style="max-width:480px"><div class="modal-title">🪪 ' + E(D[1]) + ' — ' + E(m.name) + '</div><div class="modal-sub">expires ' + fd(m[x.k]) + '</div>' + body
      + '<div style="font-size:12px;color:var(--t3);margin-top:10px">Upload the new document from the crew profile (📂 Documents).</div><div class="modal-footer"><button class="btn btn-outline" onclick="document.getElementById(\'tw-rnc\').remove()">Close</button></div></div>';
    document.body.appendChild(o);
  }
  window.twRenewCrewSave = function (id, k, st) {
    var m = L('crew').filter(function (c) { return c.id === id; })[0]; if (!m) return; var g = function (i) { return (($i(i) || {}).value || '').trim(); };
    var D = DOCS.filter(function (d) { return d[0] === k; })[0]; m.renew = m.renew || {};
    if (st === 'applied') m.renew[k] = { status: 'applied', appliedOn: g('rnc-on') || td(), appliedTo: g('rnc-to'), by: CU ? CU.name : '' };
    else if (st === 'done') {
      var ne = g('rnc-exp'); if (!ne) { uiAlert('Enter the new expiry date.'); return; }
      m.docHistory = m.docHistory || []; m.docHistory.unshift({ doc: D[1], exp: m[k], no: D[2] ? m[D[2]] || '' : '', renewedOn: td(), by: CU ? CU.name : '' });
      m[k] = ne; if (D[2] && g('rnc-no')) m[D[2]] = g('rnc-no'); delete m.renew[k];
    } else delete m.renew[k];
    try { saveDB(); audit('Crew ' + D[1] + ' renewal ' + (st || 'reset') + ': ' + m.name, 'var(--accent)'); } catch (e) {}
    try { toast(st === 'done' ? '✅ ' + D[1] + ' updated for ' + m.name : '📨 Saved', 'var(--ok)'); } catch (e) {}
    var o = $i('tw-rnc'); if (o) o.remove(); if ($i('tw-rn')) twRenewals();
  };
  /* the cert renewal modal closes → refresh the board */
  try { new MutationObserver(function () { if ($i('tw-rn') && !$i('tw-rnw') && window.__twRnW) { window.__twRnW = 0; twRenewals(); } if ($i('tw-rnw')) window.__twRnW = 1; }).observe(document.body, { childList: true }); } catch (e) {}

  /* buttons: Certificates + Crew page headers, Dashboard quick row */
  try { TWUI.ensure('renewals-btn', function () {
    ['certificates', 'crew'].forEach(function (pid) {
      var p = $i('p-' + pid); if (!p || !p.classList.contains('on') || $i('tw-rn-b-' + pid)) return;
      var h = p.querySelector('.ph-acts, .page-actions, .ph-r, .sec-hdr') || p.firstElementChild; if (!h) return;
      var b = document.createElement('button'); b.id = 'tw-rn-b-' + pid; b.className = 'btn btn-outline btn-sm'; b.textContent = '📋 Renewals'; b.onclick = twRenewals; b.style.margin = '0 6px 6px 0';
      h.appendChild(b);
    });
    var q = document.querySelector('#tw-home .tw-hero-q'); if (q && !$i('tw-rn-bq')) { var b2 = document.createElement('button'); b2.id = 'tw-rn-bq'; b2.textContent = '📋 Renewals'; b2.onclick = twRenewals; q.appendChild(b2); }
  }); } catch (e) {}

  var st = document.createElement('style');
  st.textContent = '.tw-rn-m{animation:twDlIn .28s cubic-bezier(.2,.8,.2,1)}.tw-rn-g{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}@media (max-width:800px){.tw-rn-g{grid-template-columns:1fr}}'
    + '.tw-rn-col{background:var(--bg2,#f8fafc);border:1px solid var(--b1);border-radius:14px;padding:10px}.tw-rn-h{font-weight:800;font-size:14px}.tw-rn-h span{background:var(--s1,#fff);border:1px solid var(--b1);border-radius:999px;padding:0 8px;font-size:12px;margin-left:4px}.tw-rn-hint{font-size:11.5px;color:var(--t3);margin:2px 0 8px}'
    + '.tw-rn-c{background:var(--s1,#fff);border:1px solid var(--b1);border-radius:12px;padding:9px 11px;margin-bottom:8px;cursor:pointer;animation:twDlR .3s ease-out backwards}.tw-rn-c:hover{border-color:#93c5fd}.tw-rn-w{font-weight:700;font-size:13px}.tw-rn-who{font-size:12.5px}.tw-rn-d{font-size:11.5px;color:var(--t3);margin-top:2px}.tw-rn-none{font-size:12px;color:var(--t3);padding:8px}'
    + '@media (prefers-reduced-motion: reduce){.tw-rn-m,.tw-rn-c{animation:none!important}}';
  document.head.appendChild(st);
})();
