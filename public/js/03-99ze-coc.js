/* ═══════════════════════════════════════════════════════════════════════
   9.99.5 — Master's and Drivers' CoC
   • the crew record keeps the CoC fully: grade, number, issued by, issue
     date, expiry (+ the copy, in the crew documents as “COC”)
   • on the vessel card (📞 Crew & contacts) the Master and every Driver
     show their CoC: ✓ / expired / missing, 👁 view the copy, ⬆ attach,
     ✏ details — and 📋 copies name + CoC details for letters and forms
   • in any form that asks for the Master / Engine Driver and has a vessel
     chosen, a “✨ from crew list” chip fills the name (and CoC no. /
     mobile boxes next to it, when the form has them)
   • the vessel profile / spec sheet lists Master and Drivers with CoC
   twKeyCrew(vid) gives { master, drivers[] } with all details.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function fd(d) { try { return d ? fmtDate(d) : '—'; } catch (e) { return d || '—'; } }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function byId(id) { return (DB.crew || []).filter(function (c) { return c && c.id === id; })[0]; }
  function vn(id) { var v = (DB.vessels || []).filter(function (x) { return x && x.id === id; })[0]; return v ? v.name : id; }
  var GRADES = ['Master (Inland) 1st Class', 'Master (Inland) 2nd Class', 'Serang', 'NCV Master', 'Master Mariner', 'Tindal', '1st Class Engine Driver', '2nd Class Engine Driver', 'Engine Driver (Inland)', 'Marine Engineer Class IV', 'Marine Engineer Class II', 'NCV Engineer'];
  var BY = ['Mercantile Marine Department (MMD)', 'DG Shipping', 'Gujarat Maritime Board (GMB)', 'Maharashtra Maritime Board (MMB)', 'IWAI', 'State Inland Vessel authority'];
  function cocFile(c) { var d = (Array.isArray(c.docs) ? c.docs : []).filter(function (x) { return x && x.key === 'coc' && (x.url || x.data); }); return d[d.length - 1] || null; }
  function cocOf(c) { return { no: c.coc || '', grade: c.cocGrade || '', by: c.cocBy || '', issue: c.cocIssue || '', exp: c.cexp || '', file: cocFile(c) }; }
  function state(c) { var k = cocOf(c); if (!k.no && !k.file) return ['missing', '#dc2626', 'CoC missing']; if (k.exp && k.exp < td()) return ['expired', '#dc2626', 'CoC expired ' + fd(k.exp)]; if (!k.file) return ['nofile', '#ea580c', 'CoC copy not attached']; if (k.exp) { var d = Math.round((new Date(k.exp + 'T00:00:00') - new Date(td() + 'T00:00:00')) / 864e5); if (d <= 60) return ['soon', '#ca8a04', 'CoC expires ' + fd(k.exp)]; } return ['ok', '#16a34a', 'CoC ✓']; }
  window.twCocOf = cocOf; window.twCocState = state;
  function info(c) { var k = cocOf(c); return { id: c.id, name: c.name, rank: c.role || '', mob: c.mob || c.mobile || c.phone || '', cocNo: k.no, cocGrade: k.grade, cocBy: k.by, cocIssue: k.issue, cocExpiry: k.exp, cocFile: k.file, indos: c.indos || '', cdc: c.cdc || '', crewNo: c.crewno || '' }; }
  window.twKeyCrew = function (vid) {
    var L = typeof twCrewOf === 'function' ? twCrewOf(vid) : [];
    var m = L.filter(function (x) { return x.r === 1; })[0] || L.filter(function (x) { return x.r === 2; })[0];
    return { master: m ? info(m.c) : null, drivers: L.filter(function (x) { return x.r === 4 || x.r === 3; }).map(function (x) { return info(x.c); }) };
  };
  function line(p) { return p.name + (p.rank ? ' (' + p.rank + ')' : '') + (p.cocNo ? ' — CoC ' + (p.cocGrade ? p.cocGrade + ' ' : '') + 'No. ' + p.cocNo + (p.cocBy ? ', ' + p.cocBy : '') + (p.cocIssue ? ', issued ' + fd(p.cocIssue) : '') + (p.cocExpiry ? ', valid till ' + fd(p.cocExpiry) : '') : ' — CoC not entered') + (p.indos ? ', INDoS ' + p.indos : '') + (p.mob ? ', Mob ' + p.mob : ''); }
  window.twKeyCrewText = function (vid) { var K = twKeyCrew(vid), t = [vn(vid)]; if (K.master) t.push('Master: ' + line(K.master)); K.drivers.forEach(function (d, i) { t.push('Driver' + (K.drivers.length > 1 ? ' ' + (i + 1) : '') + ': ' + line(d)); }); return t.join('\n'); };
  window.twKeyCrewCopy = function (vid) { var t = twKeyCrewText(vid); try { navigator.clipboard.writeText(t); toast('Master & driver details copied', 'var(--ok)'); } catch (e) { prompt('Copy:', t); } };
  /* a row in the vessel profile / spec sheet */
  window.twKeyCrewRow = function (v, row) {
    try { var K = twKeyCrew(v.id), out = ''; if (K.master) out += row('Master (CoC)', E(line(K.master))); K.drivers.forEach(function (d, i) { out += row('Driver' + (K.drivers.length > 1 ? ' ' + (i + 1) : '') + ' (CoC)', E(line(d))); }); return out; } catch (e) { return ''; }
  };
  /* the CoC line under a person on the vessel card */
  window.twCocLine = function (c, r) {
    if (!(r === 1 || r === 2 || r === 3 || r === 4)) return '';
    var k = cocOf(c), s = state(c);
    return '<div class="tw-coc"><span class="tw-coc-s" style="background:' + s[1] + '">' + E(s[2]) + '</span>'
      + (k.no ? '<span>' + E((k.grade ? k.grade + ' · ' : '') + 'No. ' + k.no + (k.exp ? ' · till ' + fd(k.exp) : '')) + '</span>' : '')
      + (k.file ? '<button class="tw-cl-b crew" onclick="event.stopPropagation();twCrewDocView(\'' + E(c.id) + '\',\'' + E(k.file.id) + '\')">👁 CoC</button>' : '')
      + '<button class="tw-cl-b crew" onclick="event.stopPropagation();twCocEdit(\'' + E(c.id) + '\')">' + (k.file ? '✏ details' : '⬆ attach CoC') + '</button></div>';
  };
  window.twCocEdit = function (id) {
    var c = byId(id); if (!c) return; var k = cocOf(c), o = $i('tw-coc'); if (o) o.remove();
    var f = function (key, l, v, type, list) { return '<div class="fg"><label class="fl">' + l + '</label><input class="fi" id="coc-' + key + '"' + (type ? ' type="' + type + '"' : '') + (list ? ' list="coc-l-' + key + '"' : '') + ' value="' + E(v) + '">' + (list ? '<datalist id="coc-l-' + key + '">' + list.map(function (x) { return '<option value="' + E(x) + '">'; }).join('') + '</datalist>' : '') + '</div>'; };
    var m = document.createElement('div'); m.id = 'tw-coc'; m.className = 'overlay on'; m.style.zIndex = 10075;
    m.innerHTML = '<div class="modal" style="max-width:560px"><div class="modal-title">📜 CoC — ' + E(c.name) + '</div><div class="modal-sub">' + E(c.role || '') + ' · ' + E(vn(c.vessel)) + '. Saved in the crew record — used on the vessel card, letters and forms.</div>'
      + '<div class="fr2">' + f('grade', 'Grade', k.grade, '', GRADES) + f('no', 'CoC number', k.no) + '</div>'
      + '<div class="fr2">' + f('by', 'Issued by', k.by, '', BY) + f('issue', 'Issue date', k.issue, 'date') + '</div>'
      + '<div class="fr2">' + f('exp', 'Valid till', k.exp, 'date') + '<div class="fg"><label class="fl">Copy of the CoC</label><div style="display:flex;gap:6px;flex-wrap:wrap">' + (k.file ? '<button class="btn btn-outline btn-sm" onclick="twCrewDocView(\'' + E(id) + '\',\'' + E(k.file.id) + '\')">👁 View</button>' : '') + '<button class="btn btn-outline btn-sm" onclick="twCocSave(\'' + E(id) + '\',1)">⬆ ' + (k.file ? 'Replace' : 'Attach') + ' copy</button></div></div></div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-coc\').remove()">Cancel</button><button class="btn btn-primary" onclick="twCocSave(\'' + E(id) + '\')">💾 Save</button></div></div>';
    document.body.appendChild(m);
  };
  window.twCocSave = function (id, thenUpload) {
    var c = byId(id); if (!c) return; var g = function (k) { var el = $i('coc-' + k); return el ? el.value.trim() : ''; };
    c.cocGrade = g('grade'); c.coc = g('no'); c.cocBy = g('by'); c.cocIssue = g('issue'); c.cexp = g('exp');
    try { saveDB(); } catch (e) {} try { TWSync.syncNow(['crew']); } catch (e) {} try { audit('CoC details saved: ' + c.name, 'var(--ok)'); } catch (e) {}
    var m = $i('tw-coc'); if (m) m.remove();
    if (thenUpload && typeof twCrewDocAdd === 'function') twCrewDocAdd(id, 'coc'); else toast('CoC saved ✓', 'var(--ok)');
    try { if (typeof twCrewInject === 'function') twCrewInject(); } catch (e) {}
  };
  /* ✨ fill Master / Driver boxes in any form from the crew list */
  var MRX = /\b(master|captain|skipper|serang|nakhuda|tindal)\b(?!.*(data|gov|admin|plan|file|account))/i, DRX = /engine\s*driver|\be\.?\s?driver\b|tug driver|\bdriver\b(?=.*(engine|tug|vessel|boat))/i;
  function labelOf(inp) { var l = inp.id && document.querySelector('label[for="' + CSS.escape(inp.id) + '"]'); if (!l) { var fg = inp.closest('.fg,.form-group,label'); l = fg && fg.querySelector('.fl,label'); } return ((l && l.textContent) || '') + ' ' + (inp.placeholder || '') + ' ' + (inp.id || ''); }
  function vesselIn(box) { var s = box.querySelectorAll('select'); for (var i = 0; i < s.length; i++) { var v = s[i].value; if (v && (DB.vessels || []).some(function (x) { return x && x.id === v; }) && /vessel|tug|boat/i.test(labelOf(s[i]) + s[i].id)) return v; } return null; }
  function fillNear(inp, p) {
    var box = inp.closest('.modal') || document; [].forEach.call(box.querySelectorAll('input'), function (x) { if (x === inp || x.value) return; var l = labelOf(x); if (!/master|driver|serang/i.test(l)) return; if (/coc|competen/i.test(l) && p.cocNo) x.value = p.cocNo; else if (/mob|phone|contact/i.test(l) && p.mob) x.value = p.mob; else if (/indos/i.test(l) && p.indos) x.value = p.indos; else return; x.dispatchEvent(new Event('input', { bubbles: true })); });
  }
  setInterval(function () {
    var ov = document.querySelectorAll('.overlay.on .modal'); if (!ov.length || !window.DB) return;
    [].forEach.call(ov, function (box) {
      var vid = vesselIn(box); [].forEach.call(box.querySelectorAll('.tw-kc-chip'), function (ch) { if (!vid || ch.dataset.v !== vid) ch.remove(); }); if (!vid) return;
      var K = twKeyCrew(vid);
      [].forEach.call(box.querySelectorAll('input[type=text],input:not([type])'), function (inp) {
        if (inp.value || inp.nextElementSibling && inp.nextElementSibling.classList.contains('tw-kc-chip')) return;
        var l = labelOf(inp); if (/coc|mob|phone|indos|no\.|number|date/i.test(l)) return;
        var who = MRX.test(l) && !/driver/i.test(l) ? K.master : DRX.test(l) ? K.drivers[0] : null; if (!who) return;
        var ch = document.createElement('button'); ch.type = 'button'; ch.className = 'tw-kc-chip'; ch.dataset.v = vid; ch.textContent = '✨ ' + who.name + ' (from crew list)';
        ch.onclick = function () { inp.value = who.name; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); fillNear(inp, who); ch.remove(); };
        inp.insertAdjacentElement('afterend', ch);
      });
    });
  }, 1200);
  var st = document.createElement('style');
  st.textContent = '.tw-coc{display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin-top:4px;font-size:11px;color:var(--t3);width:100%}.tw-coc-s{color:#fff;font-weight:700;border-radius:999px;padding:2px 8px;font-size:10.5px}'
    + '.tw-kc-chip{display:inline-block;margin-top:4px;font-size:11px;font-weight:700;border:1px dashed #6366f1;color:#4338ca;background:#eef2ff;border-radius:999px;padding:3px 9px;cursor:pointer}[data-theme=dark] .tw-kc-chip{background:#1e1b4b;color:#c7d2fe}';
  document.head.appendChild(st);
})();
