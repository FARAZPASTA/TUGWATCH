/* ═══════════════════════════════════════════════════════════════════════
   📲 WhatsApp alerts — who gets what (9.99.52) — Master only
   Settings (masterConfig.whatsapp):
   • People: name + WhatsApp number (office staff only)
   • For each kind of alert: who receives it, and how many days ahead
   • Send time and days of the week
   • Meta's Phone number ID and the approved template name
   Preview shows exactly what each person would receive — nothing is sent.
   The sending itself runs in the cloud (functions/whatsapp.js) once
   WHATSAPP_SETUP.command has been run with the access token, which is
   kept as a locked cloud secret and never stored in TugWatch.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function isM() { return window.CU && CU.role === 'master'; }
  function W() { DB.masterConfig = DB.masterConfig || {}; var w = DB.masterConfig.whatsapp = DB.masterConfig.whatsapp || {}; w.people = w.people || []; w.rules = w.rules || {}; return w; }
  var CATS = [
    ['certs', '📜 Certificates, insurance & surveys due', true],
    ['crew', '🪪 Crew documents due (CDC, passport, COC, medical)', true],
    ['vehicles', '🚗 Vehicle papers due', true],
    ['fuelmiss', '📭 Fuel logs missing', false],
    ['fuelchk', '⛽ Fuel watch warnings', false],
    ['defs', '⚠️ Open deficiencies', false],
    ['apps', '📄 Applications waiting (NDC, clearance, permission, survey)', false],
    ['incidents', '🚨 Open incidents', false],
    ['monthly', '📊 Monthly owner summary (1st of the month)', false]
  ];
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function digits(p) { return String(p || '').replace(/[^\d]/g, ''); }
  function norm(p) { var d = digits(p); if (d.length === 10) d = '91' + d; return d; }

  /* what each category holds, from the app's own alert list (the cloud uses the same rules) */
  function itemsFor(cat, ahead) {
    var A = []; try { A = (typeof twAlertItems === 'function' ? twAlertItems() : []).filter(function (i) { return !i.ack && !i.done; }); } catch (e) {}
    var inDays = function (i) { return i.days == null || i.days <= ahead; };
    if (cat === 'certs') return A.filter(function (i) { return /certificate|insurance|endorse|survey/i.test(i.kind || '') && !/crew/i.test(i.kind || '') && inDays(i); });
    if (cat === 'crew') return A.filter(function (i) { return /crew/i.test(i.kind || '') && inDays(i); });
    if (cat === 'vehicles') return A.filter(function (i) { return /vehicle/i.test(i.kind || '') && inDays(i); });
    if (cat === 'fuelmiss') return A.filter(function (i) { var t = (i.kind || '') + ' ' + (i.what || ''); return /fuel log|hsd|daily log/i.test(t) && /missing|not received|no fuel log|not sent/i.test(t) && !/fuel check|unusual|litres per hour/i.test(t); });
    if (cat === 'fuelchk') return A.filter(function (i) { return /fuel check/i.test(i.kind || ''); });
    if (cat === 'defs') return A.filter(function (i) { return /deficien/i.test(i.kind || ''); });
    if (cat === 'apps') return A.filter(function (i) { return /^(NDC|Port clearance|Voyage permission|Survey)$/i.test(i.kind || '') && /applied|waiting/i.test(i.what || i.note || ''); });
    if (cat === 'incidents') return (DB.incidents || []).filter(function (x) { return x && x.status !== 'Closed'; }).map(function (x) { var v = (DB.vessels || []).filter(function (t) { return t && t.id === x.vessel; })[0]; var o = (x.actions || []).filter(function (q) { return !q.done; }).length; return { who: v ? v.name : '', what: (x.type || 'Incident') + ' on ' + (x.date || '') + (o ? ' — ' + o + ' action(s) open' : '') }; });
    if (cat === 'monthly') return [{ what: '(sent on the 1st) last month: voyages · incidents and near misses · items expired and due soon · open deficiencies — full report with Excel by email' }];
    return [];
  }
  function line(i) { var d = i.days; return (i.who ? i.who + ': ' : '') + String(i.what || '').replace(/\s+/g, ' ') + (d == null ? '' : d < 0 ? ' (expired ' + (-d) + 'd ago)' : ' (in ' + d + 'd)'); }
  /* WhatsApp template text: one line, " • " between items, at most ~900 characters */
  window.twWaCompose = function (personId) {
    var w = W(), parts = [];
    CATS.forEach(function (c) {
      var r = w.rules[c[0]] || {}; if (!r.to || r.to.indexOf(personId) < 0) return;
      var L = itemsFor(c[0], +r.days || 30).slice().sort(function (a, b) { return (a.days == null ? 999 : a.days) - (b.days == null ? 999 : b.days); }); if (!L.length) return;
      parts.push(c[1].replace(/ \(.*\)$/, '') + ' (' + L.length + '): ' + L.slice(0, 8).map(line).join(' • ') + (L.length > 8 ? ' • +' + (L.length - 8) + ' more in TugWatch' : ''));
    });
    var t = parts.join(' ║ '); if (t.length > 900) t = t.slice(0, 880) + '… (open TugWatch for the rest)';
    return t;
  };

  window.twWhatsAppSetup = function () {
    if (!isM()) return toast('Master only', 'var(--warn)');
    var w = W(), P = w.people;
    var ppl = P.map(function (p, k) { return '<div class="tw-wa-p" data-k="' + k + '"><input class="fi" data-f="name" placeholder="Name" value="' + E(p.name) + '"><input class="fi" data-f="phone" placeholder="WhatsApp number e.g. 98250 12345" value="' + E(p.phone) + '" inputmode="tel"><button class="btn btn-ghost btn-sm" data-del="' + k + '">✕</button></div>'; }).join('');
    var grid = CATS.map(function (c) {
      var r = w.rules[c[0]] || {};
      return '<tr><td>' + E(c[1]) + (c[2] ? '<br><small>days ahead <input class="fi" data-days="' + c[0] + '" type="number" min="1" max="120" value="' + E(r.days || 30) + '" style="width:64px;padding:2px 6px"></small>' : '') + '</td>'
        + P.map(function (p) { return '<td style="text-align:center"><input type="checkbox" data-rule="' + c[0] + '" data-pid="' + E(p.id) + '"' + ((r.to || []).indexOf(p.id) >= 0 ? ' checked' : '') + '></td>'; }).join('') + '</tr>';
    }).join('');
    var h = '<div class="tw-wa-sec"><b>1 · On / off</b><label style="display:block;margin-top:6px"><input type="checkbox" id="wa-on"' + (w.on ? ' checked' : '') + '> Send WhatsApp alerts</label>'
      + '<div style="font-size:12px;color:var(--t3)">Messages go out only after the one-time cloud setup (WHATSAPP_SETUP.command) — until then this is a dry run.</div></div>'
      + '<div class="tw-wa-sec"><b>2 · People (office only)</b>' + (ppl || '<div style="font-size:12.5px;color:var(--t3);margin:6px 0">No one yet.</div>') + '<button class="btn btn-outline btn-sm" id="wa-add">+ Add person</button></div>'
      + '<div class="tw-wa-sec"><b>3 · Who gets what</b>' + (P.length ? '<div class="table-wrap"><table class="tbl" style="width:100%"><thead><tr><th>Alert</th>' + P.map(function (p) { return '<th style="text-align:center">' + E(p.name || '?') + '</th>'; }).join('') + '</tr></thead><tbody>' + grid + '</tbody></table></div>' : '<div style="font-size:12.5px;color:var(--t3)">Add people first, then tick here.</div>') + '</div>'
      + '<div class="tw-wa-sec"><b>4 · When</b><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:6px">Time <input class="fi" id="wa-time" type="time" value="' + E(w.time || '09:00') + '" style="width:auto">'
      + DAYS.map(function (d, i) { var on = (w.days || [1, 2, 3, 4, 5, 6]).indexOf(i) >= 0; return '<label style="font-size:13px"><input type="checkbox" data-day="' + i + '"' + (on ? ' checked' : '') + '> ' + d + '</label>'; }).join('') + '</div>'
      + '<label style="display:block;margin-top:6px;font-size:13px"><input type="checkbox" id="wa-quiet"' + (w.onlyWhenSomething !== false ? ' checked' : '') + '> Skip a person on days when nothing is due for them</label></div>'
      + '<div class="tw-wa-sec"><b>5 · Meta details</b> <small style="color:var(--t3)">(not secret — the access token is never entered here)</small><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px"><input class="fi" id="wa-pid" placeholder="Phone number ID (from Meta)" value="' + E(w.phoneId) + '" style="flex:1;min-width:200px"><input class="fi" id="wa-tpl" placeholder="Template name" value="' + E(w.template || 'tugwatch_alert') + '" style="width:180px"><input class="fi" id="wa-lang" placeholder="Language" value="' + E(w.lang || 'en') + '" style="width:80px"></div>'
      + '<div style="font-size:12px;color:var(--t3);margin-top:4px">Template to submit in Meta (category <b>Utility</b>), body: <code>TugWatch alert: {{1}}</code></div></div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn btn-primary" id="wa-save">Save</button><button class="btn btn-outline" id="wa-prev">👁 Preview messages</button>' + (P.length ? '<select class="fi" id="wa-tp" style="width:auto">' + P.map(function (p) { return '<option value="' + E(p.id) + '">' + E(p.name || '?') + '</option>'; }).join('') + '</select><button class="btn btn-ghost" id="wa-test">📤 Send a test</button>' : '')
      + (w.lastRun ? '<span style="font-size:12px;color:var(--t3);align-self:center">Last sent: ' + E(new Date(w.lastRun.at).toLocaleString('en-GB')) + ' · ' + E(w.lastRun.sent || 0) + ' message(s)' + (w.lastRun.error ? ' · ⚠ ' + E(w.lastRun.error) : '') + '</span>' : '') + '</div><div id="wa-out"></div>';
    var o = $i('tw-wa'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'tw-wa'; o.className = 'overlay on';
    o.innerHTML = '<div class="modal" style="max-width:820px"><div class="modal-hdr"><div class="modal-title">📲 WhatsApp alerts</div><button class="modal-close" onclick="document.getElementById(\'tw-wa\').remove()">✕</button></div><div class="modal-body" style="max-height:76vh;overflow:auto">' + h + '</div></div>';
    o.onclick = function (e) { if (e.target === o) o.remove(); };
    document.body.appendChild(o);

    function collect() {
      o.querySelectorAll('.tw-wa-p').forEach(function (row) { var p = P[+row.getAttribute('data-k')]; if (!p) return; p.name = row.querySelector('[data-f=name]').value.trim(); p.phone = row.querySelector('[data-f=phone]').value.trim(); });
      w.on = $i('wa-on').checked; w.time = $i('wa-time').value || '09:00';
      w.days = [].slice.call(o.querySelectorAll('[data-day]:checked')).map(function (c) { return +c.getAttribute('data-day'); });
      w.onlyWhenSomething = $i('wa-quiet').checked; w.phoneId = $i('wa-pid').value.trim(); w.template = $i('wa-tpl').value.trim() || 'tugwatch_alert'; w.lang = $i('wa-lang').value.trim() || 'en';
      CATS.forEach(function (c) { var r = w.rules[c[0]] = w.rules[c[0]] || {}; var d = o.querySelector('[data-days="' + c[0] + '"]'); if (d) r.days = Math.max(1, Math.min(120, +d.value || 30)); r.to = [].slice.call(o.querySelectorAll('[data-rule="' + c[0] + '"]:checked')).map(function (x) { return x.getAttribute('data-pid'); }); });
    }
    function save(msg) {
      collect();
      var bad = P.filter(function (p) { return p.phone && norm(p.phone).length < 11; });
      if (bad.length) return uiAlert('Check the number for ' + bad.map(function (p) { return p.name || '?'; }).join(', ') + ' — use the full mobile number, e.g. 98250 12345 or +91 98250 12345.');
      P.forEach(function (p) { p.wa = norm(p.phone); });
      try { saveDB(); TWSync.syncNow(['masterConfig']); } catch (e) {}
      try { audit('📲 WhatsApp alerts settings saved — ' + P.length + ' people, ' + (w.on ? 'ON' : 'off')); } catch (e) {}
      if (msg !== false) toast('✓ WhatsApp settings saved', 'var(--ok)');
    }
    $i('wa-add').onclick = function () { collect(); P.push({ id: 'p' + Date.now().toString(36), name: '', phone: '' }); twWhatsAppSetup(); };
    o.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { collect(); var k = +b.getAttribute('data-del'), id = P[k] && P[k].id; P.splice(k, 1); Object.keys(w.rules).forEach(function (c) { w.rules[c].to = (w.rules[c].to || []).filter(function (x) { return x !== id; }); }); twWhatsAppSetup(); }; });
    $i('wa-save').onclick = function () { save(); };
    var tb = $i('wa-test'); if (tb) tb.onclick = function () {
      save(false); var pid = $i('wa-tp').value, u = window.FB_AUTH && FB_AUTH.currentUser;
      if (!u) return uiAlert('Sign out and sign in again first (secure sign-in needed).');
      tb.disabled = true; tb.textContent = 'Sending…';
      (window.TWSync && TWSync.syncNow ? TWSync.syncNow(['masterConfig']) : Promise.resolve()).catch(function () {}).then(function () { return u.getIdToken(); }).then(function (tok) {
        return fetch(TW_FN_BASE + '/waTest', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ data: { personId: pid } }) });
      }).then(function (r) { return r.json().catch(function () { return { error: { message: 'HTTP ' + r.status } }; }); }).then(function (j) {
        tb.disabled = false; tb.textContent = '📤 Send a test';
        if (j && j.result && j.result.sent) toast('✓ Test sent on WhatsApp', 'var(--ok)');
        else uiAlert('Not sent: ' + ((j && j.error && j.error.message) || (j && j.result && j.result.errors && j.result.errors.join('; ')) || 'the WhatsApp sender is not switched on yet — run WHATSAPP_SETUP.command once') );
      }).catch(function (e) { tb.disabled = false; tb.textContent = '📤 Send a test'; uiAlert('Not sent: ' + (e && e.message || e) + ' — if WHATSAPP_SETUP.command has not been run yet, that is expected.'); });
    };
    $i('wa-prev').onclick = function () {
      collect();
      var out = P.map(function (p) { var t = twWaCompose(p.id); return '<div class="tw-wa-msg"><b>' + E(p.name || '?') + '</b> <small>' + E(p.phone || 'no number') + '</small><div class="tw-wa-bub">' + (t ? 'TugWatch alert: ' + E(t) : '<i>Nothing for this person today' + (w.onlyWhenSomething !== false ? ' — no message would be sent' : '') + '</i>') + '</div></div>'; }).join('');
      $i('wa-out').innerHTML = '<div style="margin-top:12px;font-weight:700">Preview — nothing was sent</div>' + (out || '<div>Add people first.</div>');
    };
  };

  try { TWUI.ensure('wa-mc-btn', function () { var l = document.querySelector('#p-master-controls.on .tw-mc-links'); if (!l || l.querySelector('.tw-wa-mc')) return; l.insertAdjacentHTML('afterbegin', '<button class="tw-mc-l tw-wa-mc" onclick="twWhatsAppSetup()"><span>📲</span>WhatsApp alerts</button>'); }); } catch (e) {}

  var st = document.createElement('style');
  st.textContent = '.tw-wa-sec{border:1px solid var(--b1,#e5e7eb);border-radius:12px;padding:10px 12px;margin-bottom:10px}.tw-wa-p{display:flex;gap:6px;margin:6px 0}.tw-wa-p .fi{flex:1}'
    + '.tw-wa-msg{margin-top:8px}.tw-wa-bub{margin-top:4px;background:#dcf8c6;color:#111;border-radius:10px 10px 10px 2px;padding:8px 10px;font-size:13px;line-height:1.45;white-space:pre-wrap}[data-theme=dark] .tw-wa-bub{background:#065f46;color:#ecfdf5}';
  document.head.appendChild(st);
})();
