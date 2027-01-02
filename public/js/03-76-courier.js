/* ═══════════════════════════════════════════════════════════════════════
   9.64 — 📮 Courier Register (inward & outward)
   Every courier that leaves or reaches the office: date, ⬆ outward /
   ⬇ inward, to / from (vessel, office, company, person — your own list),
   courier company, docket / AWB no., what is inside, sent / received by,
   charges, status (sent → delivered / received), photo of the receipt.
   Filters by month and direction, search, Excel; follows access rights
   (page "Courier Register").
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var PAGE = 'courier';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function fd(d) { try { return d ? fmtDate(d) : '—'; } catch (e) { return d || '—'; } }
  function todayS() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function boss() { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin')); }
  function rights() { if (boss()) return { v: 1, a: 1, e: 1, d: 1, u: 1, f: 1 }; return (typeof twAccRights === 'function' && twAccRights(PAGE)) || {}; }
  function list() { if (!Array.isArray(DB.courierLog)) DB.courierLog = (DB.courierLog && typeof DB.courierLog === 'object' ? Object.keys(DB.courierLog).map(function (q) { return DB.courierLog[q]; }).filter(Boolean) : []); return DB.courierLog; }
  function mineOnly(L, R) { if (R.v) return L; var u = String((window.CU && CU.username) || '').toUpperCase(), n = (window.CU && CU.name) || ''; return L.filter(function (c) { return c && (c.byU === u || (n && c.by === n)); }); }
  function uidX() { return typeof uid === 'function' ? uid() : '_' + Math.random().toString(36).slice(2, 9); }
  var L0 = { couriers: ['DTDC', 'Blue Dart', 'Professional Couriers', 'India Post (Speed Post)', 'Delhivery', 'Trackon', 'By hand', 'Other'],
    parties: ['Head office', 'Branch office', 'Jamnagar office', 'DG Shipping / MMD', 'Class society (IRS)', 'Port office', 'Bank', 'Vendor', 'Agent', 'Other'] };
  function lists() { var c = DB.courierLists || {}; var v = (DB.vessels || []).filter(Boolean).map(function (x) { return '🚢 ' + x.name; }); var co = (DB.companies || []).filter(Boolean).map(function (x) { return '🏢 ' + x.name; }); return { couriers: (c.couriers && c.couriers.length ? c.couriers : L0.couriers), parties: v.concat(co, c.parties && c.parties.length ? c.parties : L0.parties) }; }
  var ST = { dir: '', ym: '', q: '' };
  var STATUS = { Outward: ['Sent', 'In transit', 'Delivered', 'Returned'], Inward: ['Received', 'Handed over', 'Returned'] };

  window.twRenderCourier = function () {
    var host = $i('p-' + PAGE); if (!host) return; var R = rights();
    if (!R.v && !R.a && !R.e) { host.innerHTML = '<div class="data-card" style="padding:24px">🔒 No access to the Courier Register.</div>'; return; }
    if (ST.ym === '') ST.ym = todayS().slice(0, 7);
    var base = mineOnly(list().filter(Boolean), R);
    var older = base.filter(function (c) { return ST.ym && ST.ym !== 'all' && String(c.date).slice(0, 7) !== ST.ym && (!ST.dir || c.dir === ST.dir); }).length;
    var all = base.filter(function (c) { return (!ST.dir || c.dir === ST.dir) && (!ST.ym || ST.ym === 'all' || String(c.date).slice(0, 7) === ST.ym); });
    if (ST.q) { var q = ST.q.toLowerCase(); all = all.filter(function (c) { return [c.party, c.place, c.attn, c.phone, c.courier, c.awb, c.contents, c.person, c.rem].join(' ').toLowerCase().indexOf(q) >= 0; }); }
    all.sort(function (a, b) { return String(b.date + (b.at || '')).localeCompare(String(a.date + (a.at || ''))); });
    var out = all.filter(function (c) { return c.dir === 'Outward'; }), inn = all.length - out.length, pend = all.filter(function (c) { return c.dir === 'Outward' && /Sent|transit/.test(c.status || 'Sent'); }).length, cost = all.reduce(function (s, c) { return s + (+c.cost || 0); }, 0);
    host.innerHTML = '<div class="page-hdr" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px"><div><div class="page-hdr-title">📮 Courier Register</div><div style="font-size:12px;color:var(--t3)">Couriers sent from and received at the office</div></div>'
      + '<div style="margin-left:auto;display:flex;gap:6px;flex-wrap:wrap">' + (R.a ? '<button class="btn btn-primary" onclick="twCourForm(null,\'Outward\')">⬆ Outward</button><button class="btn btn-primary" onclick="twCourForm(null,\'Inward\')">⬇ Inward</button>' : '') + '<button class="btn btn-outline" onclick="twCourExcel()">📥 Excel</button>' + (boss() ? '<button class="btn btn-ghost" onclick="twCourLists()">⚙️ Lists</button>' : '') + '</div></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:end;margin-bottom:10px"><div class="fg" style="margin:0"><label class="fl">Month</label><input class="fi" type="month" value="' + E(ST.ym === 'all' ? '' : ST.ym) + '" onchange="twCourSet(\'ym\',this.value||\'all\')"></div><button class="btn btn-sm ' + (ST.ym === 'all' ? 'btn-primary' : 'btn-outline') + ' tw-ro-ok" onclick="twCourSet(\'ym\',\'all\')">All months</button>'
      + ['', 'Outward', 'Inward'].map(function (d) { return '<button class="btn btn-sm ' + (ST.dir === d ? 'btn-primary' : 'btn-outline') + ' tw-ro-ok" onclick="twCourSet(\'dir\',\'' + d + '\')">' + (d === 'Outward' ? '⬆ Outward' : d === 'Inward' ? '⬇ Inward' : 'All') + '</button>'; }).join('')
      + '<div class="fg" style="margin:0;flex:1;min-width:160px"><label class="fl">Search</label><input class="fi" value="' + E(ST.q) + '" placeholder="party, docket no., contents…" onchange="twCourSet(\'q\',this.value)"></div></div>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin-bottom:10px">' + [['⬆ Outward', out.length], ['⬇ Inward', inn], ['Not yet delivered', pend], ['Charges', '₹' + Math.round(cost).toLocaleString('en-IN')]].map(function (k) { return '<div class="data-card" style="padding:10px 12px"><div style="font-size:11px;color:var(--t3)">' + k[0] + '</div><div style="font-size:18px;font-weight:800">' + k[1] + '</div></div>'; }).join('') + '</div>'
      + (all.length ? '<div class="data-card" style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:13px"><tr style="color:var(--t3);font-size:10.5px;text-transform:uppercase"><th style="text-align:left;padding:8px">Date</th><th style="text-align:left;padding:8px">In / Out</th><th style="text-align:left;padding:8px">To / From</th><th style="text-align:left;padding:8px">Courier · Docket</th><th style="text-align:left;padding:8px">Contents</th><th style="text-align:left;padding:8px">Sent / received by</th><th style="text-align:left;padding:8px">Status</th><th style="text-align:right;padding:8px">₹</th><th></th></tr>'
        + all.map(function (c) {
            var st = c.status || (c.dir === 'Outward' ? 'Sent' : 'Received'), stc = /Delivered|Received|Handed/.test(st) ? 'chip-ok' : /Returned/.test(st) ? 'chip-err' : 'chip-warn';
            return '<tr style="border-top:1px solid var(--b1)"><td style="padding:8px;white-space:nowrap">' + fd(c.date) + '</td><td style="padding:8px">' + (c.dir === 'Outward' ? '<b style="color:#1d4ed8">⬆ Out</b>' : '<b style="color:#15803d">⬇ In</b>') + '</td>'
              + '<td style="padding:8px"><b>' + E(c.party) + '</b>' + (c.attn ? '<div style="font-size:11.5px">Kind Attn.: ' + E(c.attn) + (c.phone ? ' · ' + E(c.phone) : '') + '</div>' : '') + (c.place ? '<div style="font-size:11.5px;color:var(--t3)">' + E(c.place) + '</div>' : '') + '</td><td style="padding:8px">' + E(c.courier || '') + (c.awb ? '<div style="font-family:var(--fm);font-size:12px">' + E(c.awb) + '</div>' : '') + '</td>'
              + '<td style="padding:8px;max-width:260px">' + E(c.contents || '') + '</td><td style="padding:8px">' + E(c.person || '') + '</td><td style="padding:8px"><span class="chip ' + stc + '" style="font-size:10px">' + E(st) + '</span>' + (c.doneOn ? '<div style="font-size:10.5px;color:var(--t3)">' + fd(c.doneOn) + '</div>' : '') + '</td>'
              + '<td style="padding:8px;text-align:right">' + (+c.cost ? Math.round(+c.cost).toLocaleString('en-IN') : '') + '</td><td style="padding:8px;white-space:nowrap">' + ((c.files || []).length ? '<button class="btn btn-ghost btn-sm" title="Receipt / photo" onclick="twCourFile(\'' + c.id + '\')">📎' + c.files.length + '</button>' : '') + (R.e || (R.a && c.byU === String(CU.username || '').toUpperCase()) ? '<button class="btn btn-ghost btn-sm" onclick="twCourForm(\'' + c.id + '\')">✏️</button>' : '') + (R.d ? '<button class="btn btn-ghost btn-sm" style="color:var(--err)" onclick="twCourDel(\'' + c.id + '\')">🗑</button>' : '') + '</td></tr>';
          }).join('') + '</table></div>' : '<div class="data-card" style="padding:24px;color:var(--t3)">No couriers recorded for this month.' + (R.a ? ' Press ⬆ Outward or ⬇ Inward.' : '') + (older ? '<div style="margin-top:8px"><button class="btn btn-outline btn-sm tw-ro-ok" onclick="twCourSet(\'ym\',\'all\')">Show all months (' + older + ' entr' + (older > 1 ? 'ies' : 'y') + ')</button></div>' : '') + '</div>')
      + (!R.v ? '<div style="font-size:11.5px;color:var(--t3);margin-top:6px">You see only the couriers you entered.</div>' : '');
  };
  window.twCourSet = function (k, v) { ST[k] = v; twRenderCourier(); };
  window.twCourForm = function (id, dir) {
    var R = rights(), c = id ? list().filter(function (x) { return x && x.id === id; })[0] : null;
    if (c ? !(R.e || R.a) : !R.a) { uiAlert('No permission.'); return; }
    c = c || { dir: dir || 'Outward', date: todayS(), status: dir === 'Inward' ? 'Received' : 'Sent', files: [] };
    var Ls = lists(), files = (c.files || []).slice(), busy = 0;
    var w = document.createElement('div'); w.id = 'tw-cour'; var old = $i('tw-cour'); if (old) old.remove();
    w.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:9600;padding:12px';
    var f = function (lab, inner) { return '<div class="fg" style="margin:0"><label class="fl">' + lab + '</label>' + inner + '</div>'; };
    w.innerHTML = '<div class="modal" style="max-width:680px;width:100%;max-height:92vh;overflow:auto;background:var(--s1,#fff);border-radius:16px;padding:18px"><div style="font-size:18px;font-weight:800;margin-bottom:10px">📮 ' + (id ? 'Edit courier' : c.dir === 'Inward' ? '⬇ Courier received' : '⬆ Courier sent') + '</div>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px">'
      + f('In / Out', '<select class="fi" id="co-dir"><option' + (c.dir === 'Outward' ? ' selected' : '') + '>Outward</option><option' + (c.dir === 'Inward' ? ' selected' : '') + '>Inward</option></select>')
      + f('Date *', '<input class="fi" type="date" id="co-date" value="' + E(c.date) + '">')
      + f('<span id="co-plab">' + (c.dir === 'Inward' ? 'Received from' : 'Sent to') + '</span> *', '<input class="fi" id="co-party" list="co-pl" value="' + E(c.party || '') + '" placeholder="vessel, office, company, person"><datalist id="co-pl">' + Ls.parties.map(function (p) { return '<option value="' + E(p) + '">'; }).join('') + '</datalist>')
      + f('Address', '<textarea class="fi" id="co-place" rows="2" style="resize:vertical">' + E(c.place || '') + '</textarea>')
      + f('Kind attention', '<input class="fi" id="co-attn" value="' + E(c.attn || '') + '" placeholder="person to hand it to">')
      + f('Phone', '<input class="fi" id="co-ph" inputmode="tel" value="' + E(c.phone || '') + '">')
      + f('Courier company', '<input class="fi" id="co-courier" list="co-cl" value="' + E(c.courier || '') + '"><datalist id="co-cl">' + Ls.couriers.map(function (p) { return '<option value="' + E(p) + '">'; }).join('') + '</datalist>')
      + f('Docket / AWB no.', '<input class="fi" id="co-awb" value="' + E(c.awb || '') + '">')
      + f('<span id="co-blab">' + (c.dir === 'Inward' ? 'Received by' : 'Sent by') + '</span>', '<input class="fi" id="co-person" value="' + E(c.person || (window.CU ? CU.name : '')) + '">')
      + f('Charges ₹', '<input class="fi" type="number" step="any" id="co-cost" value="' + E(c.cost || '') + '">')
      + f('Status', '<select class="fi" id="co-status"></select>')
      + f('Delivered / handed over on', '<input class="fi" type="date" id="co-done" value="' + E(c.doneOn || '') + '">')
      + '</div><div class="fg" style="margin-top:8px"><label class="fl">What is inside *</label><input class="fi" id="co-contents" value="' + E(c.contents || '') + '" placeholder="e.g. original certificates, crew passports, invoices"></div>'
      + '<div class="fg"><label class="fl">Remarks</label><input class="fi" id="co-rem" value="' + E(c.rem || '') + '"></div>'
      + '<div class="fg"><label class="fl">Receipt / photo</label><div id="co-files"></div><label class="btn btn-outline btn-sm" style="cursor:pointer">📷 Add<input type="file" id="co-pick" multiple accept="image/*,.pdf,.heic" style="display:none"></label></div>'
      + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-cour\').remove()">Cancel</button><button class="btn btn-primary" id="co-save">💾 Save</button></div></div>';
    document.body.appendChild(w);
    function st() { var d = $i('co-dir').value, cur = $i('co-status').value || c.status; $i('co-status').innerHTML = STATUS[d].map(function (s) { return '<option' + (s === cur ? ' selected' : '') + '>' + s + '</option>'; }).join(''); $i('co-plab').textContent = d === 'Inward' ? 'Received from' : 'Sent to'; $i('co-blab').textContent = d === 'Inward' ? 'Received by' : 'Sent by'; }
    st(); $i('co-dir').onchange = st;
    /* 9.99.90: address book — a vendor, AHC / Ocean Star party or anyone sent to before fills the address, kind attention and phone */
    var bk = book(); $i('co-pl').innerHTML += bk.filter(function (b) { return Ls.parties.indexOf(b.name) < 0; }).map(function (b) { return '<option value="' + E(b.name) + '">'; }).join('');
    var auto = { place: !c.place, attn: !c.attn, phone: !c.phone };
    ['co-place', 'co-attn', 'co-ph'].forEach(function (k, i) { $i(k).addEventListener('input', function () { auto[['place', 'attn', 'phone'][i]] = false; }); });
    function fillFrom() { var b = findBook($i('co-party').value); if (!b) return; if (auto.place && b.addr) $i('co-place').value = b.addr; if (auto.attn && b.attn) $i('co-attn').value = b.attn; if (auto.phone && b.phone) $i('co-ph').value = b.phone; }
    $i('co-party').addEventListener('change', fillFrom); $i('co-party').addEventListener('blur', fillFrom);
    var lb = document.createElement('button'); lb.type = 'button'; lb.className = 'btn btn-outline'; lb.textContent = '🏷 Print address label'; lb.style.marginRight = 'auto';
    lb.onclick = function () { twCourLabel({ party: $i('co-party').value, place: $i('co-place').value, attn: $i('co-attn').value, phone: $i('co-ph').value, contents: $i('co-contents').value }); };
    var ft = $i('co-save').parentNode; ft.insertBefore(lb, ft.firstChild);
    function drawF() { $i('co-files').innerHTML = files.map(function (x, i) { return '<div style="font-size:12.5px">📄 ' + E(x.name) + ' <a href="#" data-i="' + i + '" style="color:var(--err)">remove</a></div>'; }).join('') + (busy ? '<div style="font-size:12px;color:var(--t3)">⏳ uploading…</div>' : ''); [].forEach.call($i('co-files').querySelectorAll('a'), function (a) { a.onclick = function (e) { e.preventDefault(); files.splice(+a.getAttribute('data-i'), 1); drawF(); }; }); }
    drawF();
    $i('co-pick').onchange = function () { [].slice.call(this.files).forEach(function (fl) { busy++; drawF(); uploadAttachment(fl, 'courier', function (r) { busy--; if (r && r.url) files.push({ name: fl.name, url: r.url, type: fl.type }); drawF(); }); }); this.value = ''; };
    $i('co-save').onclick = function () {
      if (busy) { toast('⏳ Wait for the upload'); return; }
      var g = function (k) { return ($i(k).value || '').trim(); };
      var x = { dir: g('co-dir'), date: g('co-date'), party: g('co-party'), place: g('co-place'), attn: g('co-attn'), phone: g('co-ph'), courier: g('co-courier'), awb: g('co-awb'), person: g('co-person'), cost: +g('co-cost') || 0, status: g('co-status'), doneOn: g('co-done'), contents: g('co-contents'), rem: g('co-rem'), files: files };
      if (!x.date || !x.party || !x.contents) { uiAlert('Please fill in the date, ' + (x.dir === 'Inward' ? 'received from' : 'sent to') + ' and what is inside.'); return; }
      if (/Delivered|Handed|Received/.test(x.status) && !x.doneOn && x.dir === 'Outward') x.doneOn = todayS();
      if (id) { var t = list().filter(function (y) { return y && y.id === id; })[0]; Object.assign(t, x, { upd: Date.now(), updBy: CU ? CU.name : '' }); }
      else list().push(Object.assign({ id: uidX(), at: Date.now(), by: CU ? CU.name : '', byU: String((CU && CU.username) || '').toUpperCase(), _by: CU ? CU.name : '', _ts: new Date().toLocaleString('en-IN') }, x));
      saveDB(); try { audit('Courier ' + (x.dir === 'Inward' ? 'received from ' : 'sent to ') + x.party + (x.awb ? ' (' + x.awb + ')' : '') + ': ' + x.contents, 'var(--accent)'); } catch (e) {}
      w.remove(); toast('✅ Saved', 'var(--ok)'); twRenderCourier();
    };
  };
  function nk(x) { return String(x || '').toUpperCase().replace(/^[^A-Z0-9]+/, '').replace(/[^A-Z0-9]+/g, ' ').trim(); }
  function book() {
    var B = [], add = function (name, addr, attn, phone, src) { name = String(name || '').trim(); if (name) B.push({ name: name, addr: String(addr || '').trim(), attn: String(attn || '').trim(), phone: String(phone || '').trim(), src: src }); };
    (Array.isArray(DB.ahcParties) ? DB.ahcParties : []).forEach(function (p) { if (p) add(p.name, p.caddr || p.addr, p.attn, p.phone, 'AHC party'); });
    (Array.isArray(DB.osmsParties) ? DB.osmsParties : []).forEach(function (p) { if (p) add(p.name, p.caddr || p.addr, p.attn, p.phone, 'Ocean Star party'); });
    (Array.isArray(DB.vendors) ? DB.vendors : []).forEach(function (v) { if (v) add(v.name, [v.addr, v.city].filter(Boolean).join(', '), v.contact, v.phone, 'Vendor'); });
    list().slice().reverse().forEach(function (c) { if (c && c.dir === 'Outward' && c.party && c.place) add(c.party, c.place, c.attn, c.phone, 'Sent before'); });
    var seen = {}; return B.filter(function (b) { var k = nk(b.name); if (seen[k]) { var o = seen[k]; if (!o.attn && b.attn) o.attn = b.attn; if (!o.phone && b.phone) o.phone = b.phone; if (!o.addr && b.addr) o.addr = b.addr; return false; } seen[k] = b; return true; });
  }
  function findBook(name) { var k = nk(name); if (!k) return null; return book().filter(function (b) { return nk(b.name) === k; })[0] || null; }
  window.twCourBook = findBook;
  /* open ⬆ Outward already filled in (e.g. from an invoice) */
  window.twCourPrefill = function (o) {
    twCourForm(null, 'Outward'); var set = function (k, v) { var e = $i(k); if (e && v != null && v !== '') e.value = v; };
    var b = findBook(o.party) || {}; set('co-party', o.party); set('co-place', o.place || b.addr); set('co-attn', o.attn || b.attn); set('co-ph', o.phone || b.phone); set('co-contents', o.contents);
    /* the item-by-item table replaces "What is inside" a moment after the form opens — fill its first row */
    var n = 0, t = setInterval(function () { var r = document.querySelector('#co-items tbody tr'); if (r || ++n > 40) { clearInterval(t); if (!r) return; var a = r.querySelector('.ci-n'), q = r.querySelector('.ci-q'), f = r.querySelector('.ci-r'); if (a) a.value = o.item || o.contents || ''; if (q && o.qty) q.value = o.qty; if (f && o.ref) f.value = o.ref; } }, 50);
  };
  window.twCourLabel = function (c) {
    var from = (DB.courierLists && DB.courierLists.from) || '';
    var w = window.open('', '_blank'); if (!w) { uiAlert('Allow pop-ups to print the label.'); return; }
    var esc = function (t) { return E(t).replace(/\n/g, '<br>'); };
    w.document.write('<!doctype html><html><head><title>Address label</title><style>body{font-family:Arial,sans-serif;margin:0;padding:18mm}.lab{border:2px solid #000;padding:8mm 10mm;max-width:120mm;font-size:13pt;line-height:1.45}.to{font-size:10pt;font-weight:700;letter-spacing:.08em;color:#444}.nm{font-size:16pt;font-weight:800;margin:2mm 0}.fr{margin-top:6mm;border-top:1px dashed #888;padding-top:3mm;font-size:10pt;color:#333}@media print{body{padding:8mm}}</style></head><body><div class="lab"><div class="to">TO</div><div class="nm">' + esc(c.party) + '</div>'
      + (c.attn ? '<div><b>Kind Attn.:</b> ' + esc(c.attn) + '</div>' : '') + '<div>' + esc(c.place || '') + '</div>' + (c.phone ? '<div><b>Phone:</b> ' + esc(c.phone) + '</div>' : '') + (c.contents ? '<div style="margin-top:3mm;font-size:10.5pt"><b>Contents:</b> ' + esc(c.contents) + '</div>' : '')
      + (from ? '<div class="fr"><b>FROM:</b> ' + esc(from) + '</div>' : '') + '</div><script>setTimeout(function(){print()},300)<\/script></body></html>');
    w.document.close();
  };
  window.twCourFile = function (id) { var c = list().filter(function (x) { return x && x.id === id; })[0]; if (!c || !(c.files || []).length) return; var f = c.files[0]; if (c.files.length > 1) { var i = window.prompt(c.files.map(function (x, k) { return (k + 1) + '. ' + x.name; }).join('\n') + '\n\nWhich one? (number)', '1'); f = c.files[(+i || 1) - 1] || f; } if (typeof twViewFile === 'function') twViewFile(f.url, f.name); else window.open(f.url, '_blank'); };
  window.twCourDel = function (id) { if (!rights().d) return; var i = list().findIndex(function (x) { return x && x.id === id; }); if (i < 0) return; var c = list()[i]; var go = function () { try { if (typeof recordToRecentDeletes === 'function') recordToRecentDeletes('courierLog', c, 'Courier ' + c.party); } catch (e) {} list().splice(i, 1); saveDB(); try { audit('Courier entry deleted: ' + c.party + ' ' + (c.awb || ''), 'var(--warn)'); } catch (e) {} twRenderCourier(); }; if (typeof uiConfirm === 'function') uiConfirm('Delete this courier entry?', go); else if (confirm('Delete?')) go(); };
  window.twCourLists = function () {
    var c = DB.courierLists || {};
    var a = window.prompt('Courier companies — separate with commas:', (c.couriers && c.couriers.length ? c.couriers : L0.couriers).join(', ')); if (a == null) return;
    var b = window.prompt('Offices / parties (vessels and companies are added automatically) — separate with commas:', (c.parties && c.parties.length ? c.parties : L0.parties).join(', ')); if (b == null) return;
    var sp = function (t) { return t.split(',').map(function (x) { return x.trim(); }).filter(Boolean); };
    var fr = window.prompt('Your return address for labels (FROM) — leave blank for none:', c.from || ''); if (fr == null) fr = c.from || '';
    DB.courierLists = { couriers: sp(a), parties: sp(b), from: fr.trim() }; saveDB(); toast('Saved', 'var(--ok)');
  };
  window.twCourExcel = function () {
    if (typeof XLSX === 'undefined') { uiAlert('Excel tool not loaded yet'); return; }
    var L = mineOnly(list(), rights()).filter(function (c) { return c && (!ST.dir || c.dir === ST.dir) && (!ST.ym || ST.ym === 'all' || String(c.date).slice(0, 7) === ST.ym); });
    var rows = [['Date', 'In / Out', 'To / From', 'Address', 'Kind attention', 'Phone', 'Courier', 'Docket / AWB', 'Contents', 'Sent / received by', 'Status', 'Delivered / handed over', 'Charges', 'Remarks', 'Entered by']].concat(L.map(function (c) { return [c.date, c.dir, c.party, c.place || '', c.attn || '', c.phone || '', c.courier || '', c.awb || '', c.contents || '', c.person || '', c.status || '', c.doneOn || '', +c.cost || 0, c.rem || '', c.by || '']; }));
    var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Courier'); XLSX.writeFile(wb, 'TugWatch_Courier_Register_' + (ST.ym || 'all') + '.xlsx');
  };
  if (typeof canAccessPage === 'function') {
    var oc = canAccessPage;
    canAccessPage = window.canAccessPage = function (page) {
      if (page === PAGE && window.CU && CU.role !== 'master') { var r = rights(); if (r.v || r.a || r.e) return true; }
      return oc.apply(this, arguments);
    };
  }
  var pt = setInterval(function () {
    var dash = $i('p-dashboard'), after = document.querySelector('.nav-item[data-page="trip-register"]') || document.querySelector('.nav-item[data-page="voyage"]'); if (!dash || !after) return;
    if (!$i('p-' + PAGE)) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-' + PAGE; dash.parentNode.appendChild(d); }
    if (!document.querySelector('.nav-item[data-page="' + PAGE + '"]')) { var n = document.createElement('div'); n.className = 'nav-item'; n.setAttribute('data-page', PAGE); n.textContent = 'Courier Register'; after.parentNode.insertBefore(n, after.nextSibling); }
    try { PAGE_HOOKS[PAGE] = 'twRenderCourier'; PAGE_TITLES[PAGE] = 'Courier Register'; } catch (e) {}
    clearInterval(pt);
  }, 1200);
})();
