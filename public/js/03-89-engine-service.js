/* ═══════════════════════════════════════════════════════════════════════
   9.71 — Engines & Spares: installed-in tick boxes + service schedule
   • Engine form: tick the boats it is installed in (1 engine, or Port + Stbd).
   • Part form: if the engine is not on any boat yet, tick the boats there.
   • 🛠 Service schedule per engine model: "every N hours / N days" with the
     parts it needs. Tab "🛠 Service due": every machine on every boat —
     Due / Due soon / OK / Never done — from the hour-meter readings in the
     engine log. ✅ Done (date + hours) · 📋 Request parts (Material Requests).
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function boss() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin')); }
  function R() { if (boss()) return { v: 1, a: 1, e: 1, d: 1 }; return (typeof twAccRights === 'function' && twAccRights('engine-book')) || {}; }
  function models() { return (DB.engModels || []).filter(Boolean); }
  function model(id) { return models().filter(function (m) { return m.id === id; })[0]; }
  function parts() { return (DB.engParts || []).filter(Boolean); }
  function vessels() { return (DB.vessels || []).filter(Boolean); }
  function vn(id) { try { return vname(id); } catch (e) { return id; } }
  function mname(m) { return m ? [m.make, m.model].filter(Boolean).join(' ') || m.kind || 'Machine' : '—'; }
  function todayS() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function fd(d) { try { return d ? fmtDate(d) : '—'; } catch (e) { return d || '—'; } }
  function uidX() { return typeof uid === 'function' ? uid() : '_' + Math.random().toString(36).slice(2, 9); }
  function days(a, b) { return Math.floor((new Date(b) - new Date(a)) / 864e5); }

  /* ───────────── installed-in tick boxes (engine form) ───────────── */
  setInterval(function () {
    var m = $i('tw-ebme'), insBox = $i('ebm-ins'); if (!m || !insBox || $i('ebm-quick')) return;
    var kind = ($i('ebm-kind') || {}).value || '';
    var wrap = document.createElement('div'); wrap.id = 'ebm-quick'; wrap.style.cssText = 'border:1px dashed var(--b2);border-radius:10px;padding:8px 10px;margin:4px 0 8px';
    wrap.innerHTML = '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px"><b style="font-size:12.5px">Tick the boats it is installed in</b><select class="fi" id="ebm-twin" style="max-width:220px;padding:4px 8px"><option value="2"' + (/Main|Generator/.test(kind) ? ' selected' : '') + '>Port + Stbd (2 per boat)</option><option value="1"' + (/Main|Generator/.test(kind) ? '' : ' selected') + '>1 per boat</option></select></div><div id="ebm-vchips" style="display:flex;gap:6px;flex-wrap:wrap"></div>';
    insBox.parentNode.insertBefore(wrap, insBox);
    function rowsFor(vid) { return [].filter.call(insBox.querySelectorAll('[data-k]'), function (r) { return (r.querySelector('.ei-v') || {}).value === vid; }); }
    function chips() {
      $i('ebm-vchips').innerHTML = vessels().map(function (v) { var on = rowsFor(v.id).length > 0; return '<label style="display:inline-flex;gap:5px;align-items:center;border:1px solid ' + (on ? '#2563eb' : 'var(--b2)') + ';background:' + (on ? '#eff6ff' : 'transparent') + ';border-radius:999px;padding:4px 10px;font-size:12.5px;cursor:pointer"><input type="checkbox" data-v="' + E(v.id) + '"' + (on ? ' checked' : '') + '> ' + E(v.name) + '</label>'; }).join('');
      [].forEach.call($i('ebm-vchips').querySelectorAll('input[data-v]'), function (cb) {
        cb.onchange = function () {
          var vid = cb.getAttribute('data-v'), k = ($i('ebm-kind') || {}).value || '';
          if (cb.checked) {
            var twin = $i('ebm-twin').value === '2', base = /Generator/.test(k) ? 'D.G' : /Gear/.test(k) ? 'gearbox' : /Main/.test(k) ? 'M/E' : (k || 'unit');
            (twin ? ['Port ' + base, 'Stbd ' + base] : [/Main/.test(k) ? 'M/E' : base]).forEach(function (pos) {
              $i('ebm-addins').click();
              var rows = insBox.querySelectorAll('[data-k]'), r = rows[rows.length - 1]; if (!r) return;
              r.querySelector('.ei-v').value = vid; r.querySelector('.ei-p').value = pos;
            });
          } else {
            var g = 0, rr; while ((rr = rowsFor(vid)).length && g++ < 20) { var x = rr[0].querySelector('.ei-x'); if (!x) break; x.click(); }
          }
          setTimeout(chips, 50);
        };
      });
    }
    chips();
    insBox.addEventListener('change', function (e) { if (e.target.classList.contains('ei-v')) setTimeout(chips, 50); });
  }, 500);

  /* ───────────── part form: boats when the engine has none ───────────── */
  setInterval(function () {
    var m = $i('tw-ebp'), exc = $i('ebp-exc'); if (!m || !exc || $i('ebp-quick')) return;
    var mm = model(($i('ebp-m') || {}).value); if (!mm || (mm.installs || []).filter(Boolean).length) return;
    exc.insertAdjacentHTML('beforeend', '<div id="ebp-quick" style="margin-top:6px"><div style="font-size:12.5px;font-weight:700;margin-bottom:4px">This engine is installed in which boats?</div><div style="display:flex;gap:6px;flex-wrap:wrap">' + vessels().map(function (v) { return '<label style="display:inline-flex;gap:5px;align-items:center;border:1px solid var(--b2);border-radius:999px;padding:3px 9px;font-size:12.5px"><input type="checkbox" data-qv="' + E(v.id) + '"> ' + E(v.name) + '</label>'; }).join('') + '</div><div style="font-size:11px;color:var(--t3);margin-top:3px">Saved to the engine (' + E(mname(mm)) + ') with the part.</div></div>');
    $i('ebp-m').addEventListener('change', function () { var q = $i('ebp-quick'); if (q) q.remove(); });
  }, 500);
  document.addEventListener('click', function (e) {
    if (!e.target || e.target.id !== 'ebp-save') return;
    var q = $i('ebp-quick'); if (!q) return;
    var mm = model(($i('ebp-m') || {}).value); if (!mm) return;
    var picked = [].filter.call(q.querySelectorAll('input[data-qv]'), function (c) { return c.checked; }).map(function (c) { return c.getAttribute('data-qv'); });
    if (!picked.length) return;
    mm.installs = (mm.installs || []).concat(picked.map(function (v) { return { id: uidX(), vessel: v, pos: '', serial: '', note: '', files: [] }; }));
    try { audit('Engine ' + mname(mm) + ' installed in ' + picked.map(vn).join(', '), 'var(--accent)'); } catch (x) {}
  }, true);

  /* ───────────── service schedule ───────────── */
  function lastHM(vid) {
    var best = null;
    Object.keys(DB.hsd || {}).forEach(function (k) { var d = DB.hsd[k]; if (!d || d.vessel !== vid) return; (d.trips || []).forEach(function (t) { ((t && t.me && t.me.periods) || []).forEach(function (p) { if (p.he != null && p.he !== '' && (!best || d.date >= best.date)) best = { date: d.date, v: +p.he }; }); }); });
    return best;
  }
  function svcList() {
    var out = [];
    models().forEach(function (m) {
      (m.services || []).filter(Boolean).forEach(function (s) {
        (m.installs || []).filter(Boolean).forEach(function (ins) {
          var last = (ins.done || {})[s.id], hm = /Main/.test(m.kind) ? lastHM(ins.vessel) : null, now = todayS();
          var dDays = last && s.everyD ? +s.everyD - days(last.date, now) : null;
          var dHrs = last && s.everyH && hm && last.hm != null ? +s.everyH - (hm.v - +last.hm) : null;
          var left = [dDays != null ? dDays / Math.max(1, +s.everyD) : null, dHrs != null ? dHrs / Math.max(1, +s.everyH) : null].filter(function (x) { return x != null; });
          var st = !last ? 'never' : (dDays != null && dDays <= 0) || (dHrs != null && dHrs <= 0) ? 'due' : left.some(function (x) { return x <= 0.1; }) ? 'soon' : 'ok';
          out.push({ m: m, s: s, ins: ins, last: last, hm: hm, dDays: dDays, dHrs: dHrs, st: st });
        });
      });
    });
    var rank = { due: 0, never: 1, soon: 2, ok: 3 };
    return out.sort(function (a, b) { return rank[a.st] - rank[b.st] || vn(a.ins.vessel).localeCompare(vn(b.ins.vessel)); });
  }
  window.twEBSvcDue = function () { return svcList().filter(function (x) { return x.st === 'due'; }).length; };
  var SV = { boat: '', on: false };
  function drawSvc() {
    var b = $i('eb-body'); if (!b) return;
    var L = svcList().filter(function (x) { return !SV.boat || x.ins.vessel === SV.boat; }), r = R();
    var col = { due: '#dc2626', never: '#7c3aed', soon: '#d97706', ok: '#16a34a' }, lab = { due: 'DUE', never: 'Never done', soon: 'Due soon', ok: 'OK' };
    var cnt = { due: 0, never: 0, soon: 0, ok: 0 }; svcList().forEach(function (x) { cnt[x.st]++; });
    b.innerHTML = '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin-bottom:10px"><div class="fg" style="margin:0"><label class="fl">Boat</label><select class="fi" id="sv-boat"><option value="">All boats</option>' + vessels().map(function (v) { return '<option value="' + E(v.id) + '"' + (v.id === SV.boat ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select></div>'
      + ['due', 'never', 'soon', 'ok'].map(function (k) { return '<div class="data-card" style="padding:8px 12px;border-left:4px solid ' + col[k] + '"><div style="font-size:11px;color:var(--t3)">' + lab[k] + '</div><div style="font-size:18px;font-weight:800">' + cnt[k] + '</div></div>'; }).join('') + '</div>'
      + (L.length ? L.map(function (x, i) {
          var nxt = [x.dHrs != null ? (x.dHrs <= 0 ? Math.abs(Math.round(x.dHrs)) + ' h overdue' : Math.round(x.dHrs) + ' h left') : '', x.dDays != null ? (x.dDays <= 0 ? Math.abs(x.dDays) + ' d overdue' : x.dDays + ' d left') : ''].filter(Boolean).join(' · ');
          return '<div class="data-card" style="padding:10px 12px;margin-bottom:8px;border-left:4px solid ' + col[x.st] + ';display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:220px"><div style="font-weight:800">' + E(x.s.name) + ' <span class="chip" style="font-size:10px;background:' + col[x.st] + '1a;color:' + col[x.st] + '">' + lab[x.st] + '</span></div>'
            + '<div style="font-size:12.5px">🚢 <b>' + E(vn(x.ins.vessel)) + '</b> ' + E(x.ins.pos || '') + ' · ⚙️ ' + E(mname(x.m)) + '</div>'
            + '<div style="font-size:11.5px;color:var(--t3)">Every ' + [x.s.everyH ? x.s.everyH + ' h' : '', x.s.everyD ? x.s.everyD + ' days' : ''].filter(Boolean).join(' or ') + ' · last: ' + (x.last ? fd(x.last.date) + (x.last.hm != null ? ' at ' + x.last.hm + ' h' : '') : 'never recorded') + (x.hm ? ' · meter now ' + x.hm.v + ' h' : '') + (nxt ? ' · <b>' + nxt + '</b>' : '') + '</div></div>'
            + (r.a || r.e ? '<button class="btn btn-primary btn-sm" data-done="' + i + '">✅ Done</button>' : '') + ((x.s.parts || []).length ? '<button class="btn btn-outline btn-sm" data-req="' + i + '">📋 Request parts (' + x.s.parts.length + ')</button>' : '') + '</div>';
        }).join('') : '<div class="data-card" style="padding:18px;color:var(--t3)">No service schedule yet. Open an engine (⚙️ Engines & machines → a model) and add services such as "Oil & filter change every 250 h or 90 days".</div>');
    $i('sv-boat').onchange = function () { SV.boat = this.value; drawSvc(); };
    [].forEach.call(b.querySelectorAll('[data-done]'), function (btn) { btn.onclick = function () {
      var x = L[+btn.getAttribute('data-done')]; var hm = x.hm ? x.hm.v : '';
      var a = window.prompt('Service "' + x.s.name + '" done on ' + vn(x.ins.vessel) + ' ' + (x.ins.pos || '') + '.\nDate (YYYY-MM-DD):', todayS()); if (!a) return;
      var h = window.prompt('Hour-meter reading when done (leave empty if none):', hm);
      x.ins.done = x.ins.done || {}; x.ins.done[x.s.id] = { date: a, hm: h === '' || h == null ? null : +h, by: CU ? CU.name : '' };
      saveDB(); try { audit('Service done: ' + x.s.name + ' — ' + vn(x.ins.vessel) + ' ' + (x.ins.pos || '') + ' (' + mname(x.m) + ')', 'var(--ok)'); } catch (e) {}
      drawSvc();
    }; });
    [].forEach.call(b.querySelectorAll('[data-req]'), function (btn) { btn.onclick = function () {
      var x = L[+btn.getAttribute('data-req')], list = (x.s.parts || []).map(function (sp) { var p = parts().filter(function (q) { return q.id === sp.pid; })[0]; return p ? { p: p, qty: sp.qty || 1 } : null; }).filter(Boolean);
      if (!list.length) return;
      if (!confirm('Raise ' + list.length + ' Material Request(s) for "' + x.s.name + '" on ' + vn(x.ins.vessel) + ' ' + (x.ins.pos || '') + '?\n\n' + list.map(function (y) { return '• ' + y.p.name + ' × ' + y.qty; }).join('\n'))) return;
      list.forEach(function (y) {
        var ex = (y.p.exc || {})[x.ins.vessel] || {}, pn = ex.mode === 'diff' && ex.partNo ? ex.partNo : y.p.partNo;
        var item = (y.p.name + (pn ? ' (P/N ' + pn + ')' : '') + ' — ' + mname(x.m) + (x.ins.pos ? ' ' + x.ins.pos : '')).toUpperCase();
        var ref = typeof reqRefNum === 'function' ? reqRefNum() : 'REQ-' + Date.now();
        DB.requests = DB.requests || [];
        DB.requests.push(meta({ id: uidX(), ref: ref, date: todayS(), vessel: x.ins.vessel, item: item, qty: +y.qty || 1, unit: y.p.unit || 'NOS', urg: x.st === 'due' ? 'Urgent' : 'Normal', status: 'Pending', partno: pn || '', engPartId: y.p.id, equipment: [x.m.kind, x.ins.pos, mname(x.m)].filter(Boolean).join(' · '), rem: 'For service: ' + x.s.name, reqby: CU ? CU.name : '', _by: CU ? CU.name : '' }));
      });
      saveDB(); try { audit('Material requests raised for service ' + x.s.name + ' — ' + vn(x.ins.vessel), 'var(--accent)'); } catch (e) {}
      toast('📋 ' + list.length + ' request(s) raised', 'var(--ok)');
    }; });
  }
  /* tab on the page */
  setInterval(function () {
    var pg = $i('p-engine-book'); if (!pg || !pg.classList.contains('on')) return;
    var tabs = [].filter.call(pg.querySelectorAll('button'), function (b) { return /Find a part|Engines & machines|By boat|Breakdowns/.test(b.textContent); });
    if (!tabs.length || pg.querySelector('.tw-sv-tab')) return;
    var n = twEBSvcDue(), t = document.createElement('button'); t.className = 'btn btn-sm tw-ro-ok tw-sv-tab ' + (SV.on ? 'btn-primary' : 'btn-outline'); t.innerHTML = '🛠 Service due' + (n ? ' <b style="background:#dc2626;color:#fff;border-radius:999px;padding:0 6px;margin-left:4px">' + n + '</b>' : '');
    tabs[tabs.length - 1].parentNode.appendChild(t);
    t.onclick = function () { SV.on = true; tabs.forEach(function (b) { b.classList.remove('btn-primary'); b.classList.add('btn-outline'); }); t.classList.add('btn-primary'); t.classList.remove('btn-outline'); drawSvc(); };
    tabs.forEach(function (b) { b.addEventListener('click', function () { SV.on = false; }, true); });
    if (SV.on) { tabs.forEach(function (b) { b.classList.remove('btn-primary'); b.classList.add('btn-outline'); }); drawSvc(); }
  }, 600);

  /* service schedule inside the engine model view */
  if (typeof twEBModelView === 'function') {
    var oV = twEBModelView;
    twEBModelView = window.twEBModelView = function (id) {
      var r = oV.apply(this, arguments);
      try {
        var box = $i('tw-ebm') && $i('tw-ebm').querySelector('.modal'), m = model(id); if (!box || !m) return r;
        var can = R().e || R().a, pl = parts().filter(function (p) { return p.modelId === id; });
        var html = '<div class="tal-sec" style="margin-top:12px;display:flex;justify-content:space-between;align-items:center">🛠 Service schedule (' + (m.services || []).length + ')' + (can ? '<button class="btn btn-primary btn-sm" id="sv-add">＋ Service</button>' : '') + '</div>'
          + ((m.services || []).length ? '<table style="width:100%;border-collapse:collapse;font-size:12.5px">' + m.services.map(function (s, i) { return '<tr style="border-top:1px solid var(--b1)"><td style="padding:5px"><b>' + E(s.name) + '</b></td><td style="padding:5px">every ' + [s.everyH ? s.everyH + ' h' : '', s.everyD ? s.everyD + ' d' : ''].filter(Boolean).join(' or ') + '</td><td style="padding:5px;font-size:12px">' + (s.parts || []).map(function (sp) { var p = pl.filter(function (q) { return q.id === sp.pid; })[0]; return p ? E(p.name) + ' ×' + sp.qty : ''; }).filter(Boolean).join(', ') + '</td><td style="padding:5px;white-space:nowrap">' + (can ? '<button class="btn btn-ghost btn-sm" data-sve="' + i + '">✏️</button><button class="btn btn-ghost btn-sm" style="color:var(--err)" data-svd="' + i + '">🗑</button>' : '') + '</td></tr>'; }).join('') + '</table>' : '<div style="font-size:12.5px;color:var(--t3)">e.g. "Oil & filter change — every 250 h or 90 days", "Fuel filters — every 500 h", "Top overhaul — every 6000 h".</div>');
        box.insertAdjacentHTML('beforeend', html);
        var edit = function (i) {
          var s = i == null ? { id: uidX(), name: '', everyH: '', everyD: '', parts: [] } : JSON.parse(JSON.stringify(m.services[i]));
          var w = document.createElement('div'); w.id = 'tw-sve'; w.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:10300;padding:10px';
          w.innerHTML = '<div class="modal" style="max-width:520px;width:100%;max-height:90vh;overflow:auto;background:var(--s1,#fff);border-radius:16px;padding:18px"><div style="font-size:17px;font-weight:800;margin-bottom:8px">🛠 Service — ' + E(mname(m)) + '</div>'
            + '<div class="fg"><label class="fl">Service name *</label><input class="fi" id="sve-n" value="' + E(s.name) + '" placeholder="Oil & filter change"></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div class="fg" style="margin:0"><label class="fl">Every … running hours</label><input class="fi" id="sve-h" type="number" value="' + E(s.everyH) + '" placeholder="250"></div><div class="fg" style="margin:0"><label class="fl">or every … days</label><input class="fi" id="sve-d" type="number" value="' + E(s.everyD) + '" placeholder="90"></div></div>'
            + '<div class="fg" style="margin-top:8px"><label class="fl">Parts needed</label>' + (pl.length ? pl.map(function (p) { var sp = (s.parts || []).filter(function (x) { return x.pid === p.id; })[0]; return '<div style="display:flex;gap:6px;align-items:center;margin-bottom:3px;font-size:12.5px"><input type="checkbox" data-pp="' + E(p.id) + '"' + (sp ? ' checked' : '') + '><span style="flex:1">' + E(p.name) + (p.partNo ? ' <span style="color:var(--t3)">' + E(p.partNo) + '</span>' : '') + '</span><input class="fi" data-pq="' + E(p.id) + '" type="number" min="1" value="' + E(sp ? sp.qty : (p.qty || 1)) + '" style="width:70px;padding:3px 6px"></div>'; }).join('') : '<div style="font-size:12px;color:var(--t3)">Add parts to this engine first.</div>') + '</div>'
            + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:10px"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-sve\').remove()">Cancel</button><button class="btn btn-primary" id="sve-s">💾 Save</button></div></div>';
          document.body.appendChild(w);
          $i('sve-s').onclick = function () {
            s.name = $i('sve-n').value.trim(); s.everyH = $i('sve-h').value; s.everyD = $i('sve-d').value;
            if (!s.name || (!s.everyH && !s.everyD)) { uiAlert('Give the service a name and how often (hours or days).'); return; }
            s.parts = [].filter.call(w.querySelectorAll('[data-pp]'), function (c) { return c.checked; }).map(function (c) { var pid = c.getAttribute('data-pp'); return { pid: pid, qty: +(w.querySelector('[data-pq="' + pid + '"]') || {}).value || 1 }; });
            var mm = model(id); mm.services = mm.services || []; if (i == null) mm.services.push(s); else mm.services[i] = s;
            saveDB(); try { audit('Service schedule ' + (i == null ? 'added' : 'changed') + ': ' + s.name + ' — ' + mname(mm), 'var(--accent)'); } catch (e) {}
            w.remove(); twEBModelView(id);
          };
        };
        if ($i('sv-add')) $i('sv-add').onclick = function () { edit(null); };
        [].forEach.call(box.querySelectorAll('[data-sve]'), function (b) { b.onclick = function () { edit(+b.getAttribute('data-sve')); }; });
        [].forEach.call(box.querySelectorAll('[data-svd]'), function (b) { b.onclick = function () { if (!confirm('Delete this service?')) return; var mm = model(id); mm.services.splice(+b.getAttribute('data-svd'), 1); saveDB(); twEBModelView(id); }; });
      } catch (e) { console.warn('service schedule', e); }
      return r;
    };
  }
})();
