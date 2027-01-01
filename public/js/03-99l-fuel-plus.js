/* ═══════════════════════════════════════════════════════════════════════
   9.89 — Fuel plus
   3  · Trips / port calls ↔ fuel log: the fuel-log forms show that day's
        trips and port calls with a "Use" button; saving a trip offers to
        put the ship into that day's fuel log.
   13 · Bunker reconciliation: every bunker receipt against the fuel log
        ("received") and the supplier bill / payment advice; fuel received
        in the log with no receipt; rate out of line. Alerts for gaps.
   22 · Lube oil: top-ups and oil changes per engine, litres per 100 running
        hours, rising use flagged.
   12 · 📷 Read from photo / PDF: NDC, port clearance and bunker receipt —
        fills the empty boxes for you to check.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function J(s) { return String(s == null ? '' : s).replace(/[^A-Za-z0-9_\-|.:]/g, ''); }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function addD(d, n) { return new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
  function fd(d) { try { return d ? fmtDate(d) : '—'; } catch (e) { return d || '—'; } }
  function vn(id) { try { return vname(id); } catch (e) { return id; } }
  function H() { return DB.hsd || {}; }
  function num(v) { var n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isNaN(n) ? 0 : n; }
  function hrs(v) { try { return twHrs(v); } catch (e) { var m = String(v || '').match(/^(\d+):(\d+)$/); return m ? +m[1] + +m[2] / 60 : +v || 0; } }
  function inr(n) { return '₹ ' + Math.round(n || 0).toLocaleString('en-IN'); }
  function nm(s) { return String(s || '').toUpperCase().replace(/\b(M\.?\s?V|M\.?\s?T|MV|MT|M\/V|M\/T|SS|TUG|PVT|LTD|LIMITED|PRIVATE|CO|COMPANY|AND|&)\b\.?/g, ' ').replace(/[^A-Z0-9]+/g, ' ').trim(); }
  function same(a, b) { a = nm(a); b = nm(b); if (!a || !b) return false; if (a === b) return true; var s = a.length < b.length ? a : b, l = s === a ? b : a; return s.length >= 4 && (' ' + l + ' ').indexOf(' ' + s + ' ') >= 0; }
  function dayEntry(vid, date) { var k = Object.keys(H()).filter(function (k) { var e = H()[k]; return e && e.vessel === vid && e.date === date; })[0]; return k ? { k: k, e: H()[k] } : null; }
  function save(cols) { try { saveDB(); } catch (e) {} try { TWSync.syncNow(cols || []); } catch (e) {} }

  /* ═════════════ 3 · that day's trips in the fuel-log forms ═════════════ */
  function thatDay(vid, date) {
    var out = [];
    (DB.tripRegister || []).forEach(function (t) { if (t && t.vid === vid && t.date === date) out.push({ ic: t.sts ? '🚢⇄🚢' : '🧾', ship: t.sts ? (t.ship1 + ' / ' + t.ship2) : t.ship, loc: t.location, job: (t.sts ? 'STS ' : '') + (t.stsStage || t.purpose || ''), txt: 'Trip: ' + (t.sts ? t.ship1 + ' ⇄ ' + t.ship2 : t.ship) + (t.location ? ' · ' + t.location : '') + (t.purpose ? ' · ' + t.purpose : '') }); });
    (DB.portCalls || []).forEach(function (r) {
      if (!r || r.vessel !== vid) return;
      if (r.arrival === date) out.push({ ic: '⚓', ship: '', loc: r.port, job: 'Arrived ' + r.port + (r.lastPort ? ' from ' + r.lastPort : ''), txt: 'Arrived ' + r.port + (r.lastPort ? ' from ' + r.lastPort : '') });
      if (r.departure === date) out.push({ ic: '⛵', ship: '', loc: r.port, job: 'Sailed ' + r.port + (r.nextPort ? ' to ' + r.nextPort : ''), txt: 'Sailed ' + r.port + (r.nextPort ? ' to ' + r.nextPort : '') });
    });
    (DB.ndcRecords || []).forEach(function (n) { if (n && n.vessel === vid && n.sailDate === date && !out.some(function (o) { return /^Sailed/.test(o.txt); })) out.push({ ic: '⚓', ship: '', loc: n.fromPort, job: 'Voyage ' + n.fromPort + ' to ' + n.toPort, txt: 'NDC ' + (n.ndcNo || '') + ': ' + n.fromPort + ' → ' + n.toPort }); });
    return out;
  }
  function hintBar() {
    [['te', 'te-vessel', 'te-date', 'te-assisted', 'te-loc', 'te-purpose'], ['he', 'he-vessel', 'he-date', 'he-ship', 'he-loc', 'he-job']].forEach(function (c) {
      var vEl = $i(c[1]), dEl = $i(c[2]); if (!vEl || !dEl) return;
      var sig = vEl.value + '|' + dEl.value, bar = $i('tw-day-' + c[0]);
      if (bar && bar.getAttribute('data-sig') === sig) return;
      var items = thatDay(vEl.value, dEl.value);
      if (!bar) { bar = document.createElement('div'); bar.id = 'tw-day-' + c[0]; bar.className = 'tw-dayhint'; var host = dEl.closest('.modal'); if (!host) return; var anchor = host.querySelector('.modal-sub') || host.querySelector('.modal-title'); anchor.parentNode.insertBefore(bar, anchor.nextSibling); }
      bar.setAttribute('data-sig', sig);
      if (!items.length) { bar.style.display = 'none'; return; }
      bar.style.display = '';
      bar.innerHTML = '<b>That day:</b> ' + items.map(function (it, i) { return '<span>' + it.ic + ' ' + E(it.txt) + ' <button type="button" data-i="' + i + '">Use</button></span>'; }).join('');
      bar.onclick = function (e) {
        var b = e.target.closest('button[data-i]'); if (!b) return; var it = items[+b.getAttribute('data-i')];
        var put = function (id, v, append) { var el = $i(id); if (!el || !v) return; if (append && el.value && el.value.toUpperCase().indexOf(String(v).toUpperCase()) < 0) el.value = el.value + ' / ' + v; else if (!el.value || !append) el.value = el.value || v; el.dispatchEvent(new Event('input', { bubbles: true })); };
        put(c[3], it.ship, true); put(c[4], it.loc); put(c[5], it.job);
        b.textContent = '✓'; b.disabled = true;
      };
    });
  }
  TWUI.ensure('day-hint', hintBar);
  if (typeof twTripSave === 'function') {
    var oTS = twTripSave;
    twTripSave = window.twTripSave = function (id) {
      var before = (DB.tripRegister || []).length, r = oTS.apply(this, arguments);
      setTimeout(function () {
        var t = id ? (DB.tripRegister || []).filter(function (x) { return x && x.id === id; })[0] : ((DB.tripRegister || []).length > before ? DB.tripRegister[DB.tripRegister.length - 1] : null);
        if (!t || $i('tw-trip')) return;
        var d = dayEntry(t.vid, t.date); if (!d) return;
        var ships = t.sts ? [t.ship1, t.ship2] : [t.ship];
        var tr = (d.e.trips || []).filter(Boolean), has = tr.some(function (x) { return ships.every(function (s) { return same(x.assisted, s) || String(x.assisted || '').toUpperCase().indexOf(String(s).toUpperCase()) >= 0; }); });
        if (has || !tr.length) return;
        offer('⛽ Put <b>' + E(ships.join(' / ')) + '</b> into the fuel log of ' + E(vn(t.vid)) + ' on ' + fd(t.date) + ' as “ship assisted”? (so the diesel used is matched to this trip)', function () {
          var d2 = dayEntry(t.vid, t.date), x = d2 && (d2.e.trips || []).filter(Boolean)[0]; if (!x) return; x.assisted = x.assisted ? x.assisted + ' / ' + ships.join(' / ') : ships.join(' / '); if (!x.loc && t.location) x.loc = t.location; if (!x.job && (t.purpose || t.stsStage)) x.job = (t.sts ? 'STS ' : '') + (t.stsStage || t.purpose);
          save(['hsd']); try { audit('Fuel log ' + vn(t.vid) + ' ' + t.date + ': ship assisted set from the Trip Register (' + ships.join(' / ') + ')', 'var(--accent)'); } catch (e) {}
          toast('Fuel log updated ✓', 'var(--ok)'); try { twRenderTrips(); } catch (e) {}
        });
      }, 400);
      return r;
    };
  }
  function offer(html, yes) {
    var old = $i('tw-offer'); if (old) old.remove();
    var d = document.createElement('div'); d.id = 'tw-offer';
    d.innerHTML = '<div>' + html + '</div><div><button class="btn btn-ghost btn-sm" data-n>Not now</button><button class="btn btn-primary btn-sm" data-y>Yes, add it</button></div>';
    document.body.appendChild(d);
    d.querySelector('[data-n]').onclick = function () { d.remove(); };
    d.querySelector('[data-y]').onclick = function () { d.remove(); yes(); };
    setTimeout(function () { if (d.parentNode) d.remove(); }, 25000);
  }

  /* ═════════════ 13 · bunker reconciliation ═════════════ */
  var RDC = { k: '', t: 0, m: null };
  function recvDays(vid) {   /* 9.99.2: worked out once for every tug, then reused (it was redone for every bunker receipt) */
    var key = (window.__twDataRev || 0);
    if (!RDC.m || RDC.k !== key || RDC.h !== DB.hsd || Date.now() - RDC.t > 60000) {
      var ks = Object.keys(H());
      var M = {};
      var h = H(); ks.forEach(function (k) { var e = h[k]; if (!e || !e.vessel || !e.date || !e.trips) return; var r = 0, T = e.trips; for (var i = 0; i < T.length; i++) { var x = T[i] && T[i].hsd && T[i].hsd.recv; if (x) r += typeof x === 'number' ? x : num(x); } if (r > 0) { var o = M[e.vessel] = M[e.vessel] || {}; o[e.date] = (o[e.date] || 0) + r; } });
      RDC = { k: key, t: Date.now(), m: M, h: DB.hsd };
    }
    return Object.assign({}, RDC.m[vid] || {});
  }
  function paidFor(br) {
    var tot = num(br.total) + num(br.gst), hit = null;
    (DB.paymentAdvices || []).forEach(function (p) {
      if (hit || !p || !same(p.vendorName || p.vendor || p.payee, br.supplier)) return;
      var bills = Array.isArray(p.bills) ? p.bills : [];
      var b = bills.filter(function (b) { return b && ((b.no && br.receiptNo && nm(b.no) === nm(br.receiptNo)) || (num(b.amt) && Math.abs(num(b.amt) - tot) <= Math.max(5, tot * 0.02)) || (num(b.amt) && Math.abs(num(b.amt) - num(br.total)) <= Math.max(5, num(br.total) * 0.02))); })[0];
      if (b || (!bills.length && Math.abs(num(p.amount) - tot) <= Math.max(5, tot * 0.02))) hit = { how: 'Payment advice ' + (p.adviceNo || '') + (p.date ? ' · ' + fd(p.date) : '') + (p.utrNo ? ' · UTR ' + p.utrNo : ''), ok: true };
    });
    if (!hit) (DB.expenses || []).forEach(function (x) { if (hit || !x) return; var t = (x.desc || '') + ' ' + (x.billno || '') + ' ' + (x.rem || ''); if ((br.receiptNo && t.toUpperCase().indexOf(String(br.receiptNo).toUpperCase()) >= 0) || (same(t, br.supplier) && Math.abs(num(x.total || x.amount) - tot) <= Math.max(5, tot * 0.02))) hit = { how: 'Expense ' + (x.billno || '') + (x.date ? ' · ' + fd(x.date) : ''), ok: true }; });
    return hit || { how: 'No bill / payment found', ok: false };
  }
  function recon() {
    var rows = [], used = {}, rates = {};
    (DB.bunkerReceipts || []).filter(Boolean).forEach(function (b) { if (num(b.rate)) (rates[b.grade || 'HSD'] = rates[b.grade || 'HSD'] || []).push({ d: b.date, r: num(b.rate) }); });
    var medRate = function (g, d) { var a = (rates[g] || []).filter(function (x) { return x.d < d; }).sort(function (x, y) { return x.d < y.d ? 1 : -1; }).slice(0, 5).map(function (x) { return x.r; }).sort(function (x, y) { return x - y; }); return a.length >= 3 ? a[Math.floor(a.length / 2)] : 0; };
    (DB.bunkerReceipts || []).filter(Boolean).forEach(function (b) {
      var vessel = (DB.vessels || []).some(function (v) { return v && v.id === b.vessel; });
      var r = { b: b, log: null, logTxt: '', logOk: null, bill: paidFor(b), rateTxt: '', issues: [] };
      if (vessel) {
        var R = recvDays(b.vessel), best = null;
        [0, 1, -1, 2, -2].forEach(function (o) { var d = addD(b.date, o); if (R[d] != null && !used[b.vessel + d] && (!best || Math.abs(R[d] - num(b.qty)) < Math.abs(best.q - num(b.qty)))) best = { d: d, q: R[d] }; });
        if (best) { used[b.vessel + best.d] = 1; var diff = best.q - num(b.qty); r.log = best; r.logOk = Math.abs(diff) <= Math.max(20, num(b.qty) * 0.01); r.logTxt = (r.logOk ? '✓ ' : '⚠ ') + fd(best.d) + ': ' + Math.round(best.q).toLocaleString('en-IN') + ' L' + (r.logOk ? '' : ' (' + (diff > 0 ? '+' : '') + Math.round(diff) + ' L)'); if (!r.logOk) r.issues.push('Fuel log differs by ' + Math.round(diff) + ' L'); }
        else { r.logOk = false; r.logTxt = '✗ not in the fuel log'; r.issues.push('Not in the fuel log'); }
      } else r.logTxt = '— shore stock';
      if (!r.bill.ok) r.issues.push('No bill / payment found');
      var mr = medRate(b.grade || 'HSD', b.date);
      if (mr && num(b.rate) && Math.abs(num(b.rate) - mr) / mr > 0.08) { r.rateTxt = (num(b.rate) > mr ? '▲ ' : '▼ ') + Math.round((num(b.rate) - mr) / mr * 100) + '% vs usual ₹' + mr; r.issues.push('Rate ' + r.rateTxt); }
      rows.push(r);
    });
    var orphans = [];
    (DB.vessels || []).filter(Boolean).forEach(function (v) { var R = recvDays(v.id); Object.keys(R).forEach(function (d) { if (!used[v.id + d]) orphans.push({ vid: v.id, d: d, q: R[d] }); }); });
    return { rows: rows.sort(function (a, b) { return a.b.date < b.b.date ? 1 : -1; }), orphans: orphans.sort(function (a, b) { return a.d < b.d ? 1 : -1; }) };
  }
  window.twBunkerRecon = function () {
    var R = recon(), old = $i('tw-brc'); if (old) old.remove();
    var bad = R.rows.filter(function (r) { return r.issues.length; }).length;
    var m = document.createElement('div'); m.id = 'tw-brc'; m.className = 'overlay on'; m.style.zIndex = 10060;
    m.innerHTML = '<div class="modal" style="max-width:1150px;width:97vw;max-height:92vh;display:flex;flex-direction:column"><div class="modal-title">🔍 Bunker reconciliation</div>'
      + '<div class="modal-sub">Each bunker receipt is checked against the fuel log (“received” within 2 days) and against a payment advice or expense for that supplier. ' + R.rows.length + ' receipt(s) · <b style="color:' + (bad ? 'var(--err)' : 'var(--ok)') + '">' + bad + ' with a gap</b> · ' + R.orphans.length + ' fuel-log receipt(s) with no bunker receipt.</div>'
      + '<div style="display:flex;gap:6px;margin:0 0 8px"><label class="tw-fok-n" style="border:0;padding:0;margin:0"><input type="checkbox" id="brc-only" onchange="[].forEach.call(document.querySelectorAll(\'#tw-brc tr.ok\'),function(r){r.style.display=this.checked?\'none\':\'\'}.bind(this))"> Only show gaps</label></div>'
      + '<div style="overflow:auto;flex:1;min-height:0"><table class="tw-brc-t"><thead><tr><th>Date</th><th>Vessel</th><th>Receipt</th><th>Supplier</th><th>Litres</th><th>Rate</th><th>Amount</th><th>In fuel log</th><th>Bill / payment</th><th></th></tr></thead><tbody>'
      + R.rows.map(function (r) { var b = r.b; return '<tr class="' + (r.issues.length ? 'bad' : 'ok') + '"><td>' + fd(b.date) + '</td><td><b>' + E(vn(b.vessel) || b.vessel) + '</b></td><td>' + E(b.receiptNo || '') + '</td><td>' + E(b.supplier || '') + '</td><td><b>' + Math.round(num(b.qty)).toLocaleString('en-IN') + ' L</b></td><td>₹' + E(b.rate || '') + (r.rateTxt ? '<small style="color:#b45309">' + E(r.rateTxt) + '</small>' : '') + '</td><td>' + inr(num(b.total) + num(b.gst)) + '</td>'
          + '<td style="color:' + (r.logOk === false ? 'var(--err)' : r.logOk ? 'var(--ok)' : 'var(--t3)') + '">' + E(r.logTxt) + '</td><td style="color:' + (r.bill.ok ? 'var(--ok)' : 'var(--err)') + '">' + (r.bill.ok ? '✓ ' : '✗ ') + E(r.bill.how) + '</td>'
          + '<td>' + ((DB.vessels || []).some(function (v) { return v && v.id === b.vessel; }) ? '<button class="btn btn-ghost btn-sm" onclick="document.getElementById(\'tw-brc\').remove();twFuelOpen(\'' + J(b.vessel) + '\',\'' + J(r.log ? r.log.d : b.date) + '\',\'\')">⛽ Log</button>' : '') + '</td></tr>'; }).join('')
      + (R.orphans.length ? '<tr><td colspan="10" style="background:var(--s2,#f8fafc);font-weight:800;font-size:12px">Fuel received in the log but no bunker receipt</td></tr>' + R.orphans.map(function (o) { return '<tr class="bad"><td>' + fd(o.d) + '</td><td><b>' + E(vn(o.vid)) + '</b></td><td colspan="3"><b>' + Math.round(o.q).toLocaleString('en-IN') + ' L</b> received in the fuel log</td><td colspan="4" style="color:var(--err)">✗ no bunker receipt — record it in Bunker, or correct the fuel log</td><td><button class="btn btn-ghost btn-sm" onclick="document.getElementById(\'tw-brc\').remove();twFuelOpen(\'' + J(o.vid) + '\',\'' + J(o.d) + '\',\'\')">⛽ Log</button></td></tr>'; }).join('') : '')
      + '</tbody></table></div><div class="modal-footer"><button class="btn btn-outline" onclick="twBunkerReconExcel()">📊 Excel</button><button class="btn btn-primary" onclick="document.getElementById(\'tw-brc\').remove()">Close</button></div></div>';
    document.body.appendChild(m);
  };
  window.twBunkerReconExcel = function () {
    var R = recon(), rows = [['Date', 'Vessel', 'Receipt no.', 'Supplier', 'Grade', 'Litres', 'Rate', 'Amount', 'GST', 'In fuel log', 'Bill / payment', 'Gaps']];
    R.rows.forEach(function (r) { var b = r.b; rows.push([b.date, vn(b.vessel) || b.vessel, b.receiptNo || '', b.supplier || '', b.grade || '', num(b.qty), num(b.rate), num(b.total), num(b.gst), r.logTxt.replace(/^[✓⚠✗—]\s*/, ''), r.bill.how, r.issues.join('; ')]); });
    var o = [['Date', 'Vessel', 'Litres received in fuel log', 'Gap']]; R.orphans.forEach(function (x) { o.push([x.d, vn(x.vid), Math.round(x.q), 'No bunker receipt']); });
    if (typeof twExcelDownload === 'function') twExcelDownload([{ name: 'Receipts', rows: rows }, { name: 'Log without receipt', rows: o }], 'TugWatch_Bunker_Reconciliation_' + td());
  };
  function bunkerAlerts() {
    var out = [], R = recon(), cut = addD(td(), -3), old = addD(td(), -60);
    R.rows.forEach(function (r) {
      var b = r.b; if (b.date > cut || b.date < old) return;
      if (r.logOk === false) out.push({ key: 'hsdbal|bnkr' + b.id + '|log', kind: 'Fuel log', who: vn(b.vessel), vid: b.vessel, date: b.date, days: null, sev: 'soon', page: 'bunker', what: 'Bunker ' + (b.receiptNo || '') + ' (' + Math.round(num(b.qty)) + ' L, ' + fd(b.date) + ') — ' + r.logTxt.replace(/^[✓⚠✗]\s*/, ''), note: 'check the fuel log “received” figure', open: "twBunkerRecon()" });
    });
    R.orphans.forEach(function (o) { if (o.d > cut || o.d < old) return; out.push({ key: 'hsdbal|orph' + o.vid + o.d + '|rcpt', kind: 'Fuel log', who: vn(o.vid), vid: o.vid, date: o.d, days: null, sev: 'soon', page: 'bunker', what: fd(o.d) + ': ' + Math.round(o.q) + ' L received in the fuel log but no bunker receipt', note: 'record the bunker receipt', open: "twBunkerRecon()" }); });
    return out;
  }

  /* ═════════════ 22 · lube oil ═════════════ */
  var LPG = 'lube-oil';
  function lube() { if (!Array.isArray(DB.lubeOil)) DB.lubeOil = (DB.lubeOil && typeof DB.lubeOil === 'object' ? Object.keys(DB.lubeOil).map(function (q) { return DB.lubeOil[q]; }).filter(Boolean) : []); if (DB.lubeOil.some(function (x) { return !x; })) DB.lubeOil = DB.lubeOil.filter(Boolean); return DB.lubeOil; }
  var ENG = ['M/E Port', 'M/E Stbd', 'D.G 1', 'D.G 2', 'Gearbox Port', 'Gearbox Stbd', 'Other'];
  function runHrs(vid, eng, from, to) {
    var me = /^M\/E|Gearbox/.test(eng), tot = 0;
    Object.keys(H()).forEach(function (k) { var e = H()[k]; if (!e || e.vessel !== vid || !e.date || e.date <= from || e.date > to) return; (e.trips || []).forEach(function (t) { if (!t) return; tot += me ? hrs(t.me && t.me.hrs) : (/1|Big|Port/i.test(eng) && t.dg && t.dg.phrs ? hrs(t.dg.phrs) : /2|Small|Stbd/i.test(eng) && t.dg && t.dg.shrs ? hrs(t.dg.shrs) : hrs(t.dg && t.dg.hrs)); }); });
    return tot;
  }
  function lubeStats(vid, eng) {
    var L = lube().filter(function (r) { return r.vessel === vid && r.engine === eng; }).sort(function (a, b) { return (a.date + (a.time || '')) < (b.date + (b.time || '')) ? -1 : 1; });
    var iv = [];
    for (var i = 1; i < L.length; i++) {
      var a = L[i - 1], b = L[i]; if (b.type === 'Oil change') continue;
      var h = num(b.hm) && num(a.hm) && num(b.hm) > num(a.hm) ? num(b.hm) - num(a.hm) : runHrs(vid, eng, a.date, b.date);
      if (h >= 5 && num(b.litres) > 0) iv.push({ d: b.date, rate: num(b.litres) / h * 100, h: h, l: num(b.litres) });
    }
    var rs = iv.slice(0, -1).map(function (x) { return x.rate; }).sort(function (x, y) { return x - y; }), med = rs.length >= 3 ? rs[Math.floor(rs.length / 2)] : 0, last = iv[iv.length - 1];
    var lastChange = L.filter(function (r) { return r.type === 'Oil change'; }).pop();
    return { list: L, iv: iv, med: med, last: last, high: !!(last && med && last.rate > med * 1.5), lastChange: lastChange, sinceChange: lastChange ? runHrs(vid, eng, lastChange.date, td()) : null };
  }
  window.twRenderLube = function () {
    var host = $i('p-' + LPG); if (!host) return;
    var vs = (DB.vessels || []).filter(Boolean), sel = window.__twLubeV || '';
    var h = '<div class="page-hdr"><div><div class="page-hdr-title">🛢️ Lube Oil</div><div style="font-size:11.5px;color:var(--t3)">Top-ups and oil changes per engine. Use is worked out per 100 running hours from the hour meters (or the fuel log). Rising use is an early sign of wear.</div></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><select class="fi" style="width:auto" onchange="window.__twLubeV=this.value;twRenderLube()"><option value="">All vessels</option>' + vs.map(function (v) { return '<option value="' + E(v.id) + '"' + (v.id === sel ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select><button class="btn btn-outline btn-sm" onclick="twLubeExcel()">📊 Excel</button><button class="btn btn-primary btn-sm" onclick="twLubeForm()">＋ Record lube oil</button></div></div>';
    var any = false;
    vs.filter(function (v) { return !sel || v.id === sel; }).forEach(function (v) {
      var engs = ENG.filter(function (e) { return lube().some(function (r) { return r.vessel === v.id && r.engine === e; }); }); if (!engs.length) return; any = true;
      h += '<div class="data-card" style="margin-bottom:10px;padding:0"><div style="padding:10px 14px;font-weight:800;border-bottom:1px solid var(--b1)">🚢 ' + E(v.name) + '</div><div class="tw-lube-g">' + engs.map(function (eng) {
        var s = lubeStats(v.id, eng), last = s.list[s.list.length - 1], bars = s.iv.slice(-8), mx = Math.max.apply(null, bars.map(function (x) { return x.rate; }).concat([1]));
        return '<div class="tw-lube-c' + (s.high ? ' hi' : '') + '"><b>' + E(eng) + '</b><div class="tw-lube-n">' + (s.last ? (Math.round(s.last.rate * 10) / 10) + ' <small>L / 100 h</small>' : '<small>needs 2 top-ups</small>') + '</div>'
          + '<div class="tw-lube-s">' + (s.med ? 'usual ' + (Math.round(s.med * 10) / 10) + ' L/100 h' : '') + (s.high ? ' · <b style="color:var(--err)">▲ ' + Math.round((s.last.rate / s.med - 1) * 100) + '% higher</b>' : '') + '</div>'
          + '<div class="tw-lube-b">' + bars.map(function (x) { return '<i style="height:' + Math.max(8, x.rate / mx * 100) + '%" title="' + fd(x.d) + ': ' + (Math.round(x.rate * 10) / 10) + ' L/100 h (' + x.l + ' L over ' + Math.round(x.h) + ' h)"></i>'; }).join('') + '</div>'
          + '<div class="tw-lube-s">Last: ' + (last ? fd(last.date) + ' · ' + E(last.type) + ' ' + E(last.litres) + ' L' : '—') + (s.lastChange ? '<br>Oil changed ' + fd(s.lastChange.date) + ' · ' + Math.round(s.sinceChange) + ' h since' : '') + '</div></div>';
      }).join('') + '</div></div>';
    });
    var L = lube().filter(function (r) { return !sel || r.vessel === sel; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 200);
    h += any ? '' : '<div class="pc-empty" style="text-align:center;padding:30px;border:2px dashed var(--b2);border-radius:16px;color:var(--t3)"><div style="font-size:30px">🛢️</div><b style="color:var(--t1)">No lube oil entries yet</b><br>Record every top-up and oil change with the hour meter reading.</div>';
    if (L.length) h += '<div class="data-card" style="padding:0;overflow:auto;margin-top:10px"><table class="tw-brc-t"><thead><tr><th>Date</th><th>Vessel</th><th>Engine</th><th>Type</th><th>Litres</th><th>Hour meter</th><th>Grade</th><th>Remarks</th><th>By</th><th></th></tr></thead><tbody>' + L.map(function (r) { return '<tr><td>' + fd(r.date) + '</td><td><b>' + E(vn(r.vessel)) + '</b></td><td>' + E(r.engine) + '</td><td>' + E(r.type) + '</td><td>' + E(r.litres) + ' L</td><td>' + E(r.hm || '') + '</td><td>' + E(r.grade || '') + '</td><td>' + E(r.remarks || '') + '</td><td><small>' + E(r._by || '') + '</small></td><td style="white-space:nowrap"><button class="btn btn-ghost btn-sm" onclick="twLubeForm(\'' + J(r.id) + '\')">✏️</button><button class="btn btn-ghost btn-sm" onclick="twLubeDel(\'' + J(r.id) + '\')">🗑</button></td></tr>'; }).join('') + '</tbody></table></div>';
    host.innerHTML = h;
  };
  window.twLubeForm = function (id) {
    var r = id ? lube().filter(function (x) { return x.id === id; })[0] : { date: td(), vessel: window.__twLubeV || ((DB.vessels || []).filter(Boolean)[0] || {}).id, type: 'Top-up', engine: 'M/E Port' };
    if (!r) return; var old = $i('tw-lube'); if (old) old.remove();
    var opt = function (a, c) { return a.map(function (x) { return '<option' + (x === c ? ' selected' : '') + '>' + E(x) + '</option>'; }).join(''); };
    var m = document.createElement('div'); m.id = 'tw-lube'; m.className = 'overlay on'; m.style.zIndex = 10060;
    m.innerHTML = '<div class="modal" style="max-width:620px"><div class="modal-title">🛢️ ' + (id ? 'Edit' : 'Record') + ' lube oil</div><div class="tw-lube-f">'
      + '<div class="fg"><label class="fl">Vessel *</label><select class="fi" id="lo-v">' + (DB.vessels || []).filter(Boolean).map(function (v) { return '<option value="' + E(v.id) + '"' + (v.id === r.vessel ? ' selected' : '') + '>' + E(v.name) + '</option>'; }).join('') + '</select></div>'
      + '<div class="fg"><label class="fl">Date *</label><input class="fi" type="date" id="lo-d" value="' + E(r.date) + '"></div>'
      + '<div class="fg"><label class="fl">Engine *</label><select class="fi" id="lo-e">' + opt(ENG, r.engine) + '</select></div>'
      + '<div class="fg"><label class="fl">Type</label><select class="fi" id="lo-t">' + opt(['Top-up', 'Oil change'], r.type) + '</select></div>'
      + '<div class="fg"><label class="fl">Litres *</label><input class="fi" type="number" step="0.5" min="0" id="lo-l" value="' + E(r.litres || '') + '"></div>'
      + '<div class="fg"><label class="fl">Hour meter reading</label><input class="fi" type="number" step="0.1" id="lo-h" value="' + E(r.hm || '') + '" placeholder="best — exact use per hour"></div>'
      + '<div class="fg"><label class="fl">Oil grade</label><input class="fi" id="lo-g" value="' + E(r.grade || '') + '" placeholder="e.g. SAE 40 / 15W-40"></div>'
      + '<div class="fg"><label class="fl">Remarks</label><input class="fi" id="lo-r" value="' + E(r.remarks || '') + '"></div></div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-lube\').remove()">Cancel</button><button class="btn btn-primary" id="lo-ok">💾 Save</button></div></div>';
    document.body.appendChild(m);
    $i('lo-ok').onclick = function () {
      var x = { vessel: $i('lo-v').value, date: $i('lo-d').value, engine: $i('lo-e').value, type: $i('lo-t').value, litres: $i('lo-l').value, hm: $i('lo-h').value, grade: $i('lo-g').value.trim(), remarks: $i('lo-r').value.trim() };
      if (!x.vessel || !x.date || !num(x.litres)) { uiAlert('Please fill in vessel, date and litres.'); return; }
      if (id) Object.assign(r, x, { _upd: new Date().toISOString() }); else lube().push(Object.assign(typeof meta === 'function' ? meta({ id: typeof uid === 'function' ? uid() : 'lo' + Date.now() }) : { id: 'lo' + Date.now() }, x));
      save(['lubeOil']); try { audit('Lube oil ' + x.type.toLowerCase() + ': ' + vn(x.vessel) + ' ' + x.engine + ' ' + x.litres + ' L', 'var(--accent)'); } catch (e) {}
      m.remove(); twRenderLube(); toast('Saved ✓', 'var(--ok)');
    };
  };
  window.twLubeDel = function (id) { var a = lube(), i = -1; a.forEach(function (x, k) { if (x.id === id) i = k; }); if (i < 0) return; if (typeof delItem === 'function') delItem(DB.lubeOil, i, twRenderLube, 'Lube oil entry'); else if (confirm('Delete?')) { a.splice(i, 1); save(['lubeOil']); twRenderLube(); } };
  window.twLubeExcel = function () {
    var rows = [['Date', 'Vessel', 'Engine', 'Type', 'Litres', 'Hour meter', 'Grade', 'Remarks', 'Entered by']];
    lube().slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (r) { rows.push([r.date, vn(r.vessel), r.engine, r.type, num(r.litres), r.hm || '', r.grade || '', r.remarks || '', r._by || '']); });
    var sum = [['Vessel', 'Engine', 'Last use (L/100 h)', 'Usual (L/100 h)', 'Flag', 'Last oil change', 'Hours since change']];
    (DB.vessels || []).filter(Boolean).forEach(function (v) { ENG.forEach(function (e) { var s = lubeStats(v.id, e); if (!s.list.length) return; sum.push([v.name, e, s.last ? Math.round(s.last.rate * 10) / 10 : '', s.med ? Math.round(s.med * 10) / 10 : '', s.high ? 'HIGH' : '', s.lastChange ? s.lastChange.date : '', s.sinceChange == null ? '' : Math.round(s.sinceChange)]); }); });
    if (typeof twExcelDownload === 'function') twExcelDownload([{ name: 'Summary', rows: sum }, { name: 'Entries', rows: rows }], 'TugWatch_Lube_Oil_' + td());
  };
  function lubeAlerts() {
    var out = [];
    (DB.vessels || []).filter(Boolean).forEach(function (v) { ENG.forEach(function (e) { var s = lubeStats(v.id, e); if (s.high && s.last.d >= addD(td(), -30)) out.push({ key: 'lube|' + v.id + '|' + e + '|' + s.last.d, kind: 'Lube oil', who: v.name, vid: v.id, date: s.last.d, days: null, sev: 'soon', page: LPG, open: "go('" + LPG + "')", okable: 1, what: e + ' lube oil use ' + (Math.round(s.last.rate * 10) / 10) + ' L/100 h — usual ' + (Math.round(s.med * 10) / 10), note: 'early sign of wear — check for leaks, blow-by, worn rings' }); }); });
    return out;
  }
  if (typeof twAlertItems === 'function') {
    var oAI = twAlertItems;
    twAlertItems = window.twAlertItems = function () {
      var l = oAI.apply(this, arguments), seen = {}; l.forEach(function (i) { seen[i.key] = 1; });
      try { bunkerAlerts().concat(lubeAlerts()).forEach(function (it) { if (seen[it.key]) return; seen[it.key] = 1; it.icon = it.kind === 'Lube oil' ? '🛢️' : '⛽'; it.ack = typeof twAlAckOf === 'function' ? twAlAckOf(it.key) : null; if (it.kind === 'Fuel log') it.okable = 1; l.push(it); }); } catch (e) { console.warn('bunker/lube alerts', e); }
      return l;
    };
  }
  try { if (typeof TW_AL_KINDS !== 'undefined') TW_AL_KINDS['Lube oil'] = '🛢️'; } catch (e) {}

  /* ═════════════ 12 · read from photo / PDF ═════════════ */
  var MON = { JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6, JUL: 7, AUG: 8, SEP: 9, SEPT: 9, OCT: 10, NOV: 11, DEC: 12 };
  function isoOf(d, m, y) { y = +y; if (y < 100) y += 2000; m = +m; d = +d; if (!(d >= 1 && d <= 31 && m >= 1 && m <= 12 && y > 2000 && y < 2100)) return ''; return y + '-' + ('0' + m).slice(-2) + '-' + ('0' + d).slice(-2); }
  function datesIn(l) {
    var out = [], re = /\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})\b/g, m;
    while ((m = re.exec(l))) { var x = isoOf(m[1], m[2], m[3]); if (x) out.push(x); }
    var re2 = /\b(\d{1,2})(?:st|nd|rd|th)?[\s\-]*([A-Za-z]{3,9})[,\s\-]*(\d{4})\b/g;
    while ((m = re2.exec(l))) { var mo = MON[m[2].toUpperCase().slice(0, 4)] || MON[m[2].toUpperCase().slice(0, 3)]; if (mo) { var y2 = isoOf(m[1], mo, m[3]); if (y2) out.push(y2); } }
    return out;
  }
  function knownPorts() { var s = {}; try { (window.TWWF && TWWF.portNames ? TWWF.portNames() : []).forEach(function (p) { s[String(p).toUpperCase()] = 1; }); } catch (e) {} ['ndcRecords', 'portClearances', 'portCalls'].forEach(function (c) { (DB[c] || []).forEach(function (r) { [r && r.fromPort, r && r.toPort, r && r.port].forEach(function (p) { if (p && String(p).length > 2) s[String(p).toUpperCase().replace(/\s+PORT$/, '')] = 1; }); }); }); ['KANDLA', 'MUNDRA', 'SIKKA', 'BEDI', 'NAVLAKHI', 'OKHA', 'PORBANDAR', 'VADINAR', 'SANGHI', 'PIPAVAV', 'HAZIRA', 'DAHEJ', 'MAGDALLA', 'BHAVNAGAR', 'JAFRABAD', 'VERAVAL', 'MANDVI', 'JAMNAGAR', 'MUMBAI', 'TUNA'].forEach(function (p) { s[p] = 1; }); return Object.keys(s); }
  function parseDoc(text, kind) {
    var T = String(text || ''), U = T.toUpperCase(), lines = T.split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean), F = {};
    var near = function (re) { for (var i = 0; i < lines.length; i++) if (re.test(lines[i])) { var d = datesIn(lines[i]).concat(datesIn(lines[i + 1] || '')); if (d.length) return d[0]; } return ''; };
    var all = []; lines.forEach(function (l) { all = all.concat(datesIn(l)); });
    var v = (DB.vessels || []).filter(Boolean).map(function (x) { return { id: x.id, n: nm(x.name) }; }).filter(function (x) { return x.n.length >= 3 && (' ' + nm(T) + ' ').indexOf(' ' + x.n + ' ') >= 0; }).sort(function (a, b) { return b.n.length - a.n.length; })[0];
    if (v) F.vessel = v.id;
    if (kind === 'bunker') {
      var q = U.match(/(\d[\d,]*(?:\.\d+)?)\s*(KL|KLS|KILO\s*LIT)/); if (q) F.qty = num(q[1]) * 1000;
      if (!F.qty) { q = U.match(/(?:QTY|QUANTITY|DELIVERED|SUPPLIED)[^\d]{0,25}(\d[\d,]*(?:\.\d+)?)/) || U.match(/(\d[\d,]*(?:\.\d+)?)\s*(?:LTRS?|LITRES?|LITERS?)\b/); if (q) F.qty = num(q[1]); }
      var rt = U.match(/RATE[^\d]{0,15}(\d[\d,]*\.?\d*)/); if (rt) F.rate = num(rt[1]);
      var rn = U.match(/(?:INVOICE|BILL|RECEIPT|DELIVERY\s*NOTE|D\.?\s*N\.?|CHALLAN|BDN)\s*(?:NO\.?|NUMBER|#)\s*[:\-.]?\s*([A-Z0-9][A-Z0-9\/\-]{2,})/); if (rn) F.receiptNo = rn[1];
      var gs = U.match(/(?:IGST|CGST\s*\+\s*SGST|GST)[^\d]{0,30}(\d[\d,]*\.\d{2})/); if (gs) F.gst = num(gs[1]);
      var tt = U.match(/(?:GRAND\s*TOTAL|TOTAL\s*AMOUNT|NET\s*AMOUNT|AMOUNT\s*PAYABLE)[^\d]{0,20}(\d[\d,]*\.?\d*)/); if (tt) F.total = num(tt[1]);
      var sup = lines.slice(0, 6).filter(function (l) { return /[A-Z]{3,}/.test(l) && !/INVOICE|TAX|BILL|RECEIPT|GSTIN|PHONE|EMAIL|DATE/i.test(l) && l.length < 60; })[0]; if (sup) F.supplier = sup.replace(/[^A-Za-z0-9 &.,\-]/g, '').trim();
      if (/HSD|HIGH\s*SPEED\s*DIESEL/.test(U)) F.grade = 'HSD'; else if (/LDO|LIGHT\s*DIESEL/.test(U)) F.grade = 'LDO';
      F.date = near(/date|dt\b/i) || all[0] || '';
      return F;
    }
    var no = U.match(/(?:N\.?\s?D\.?\s?C\.?|NO\s*DEMAND\s*CERTIFICATE|PORT\s*CLEARANCE|CLEARANCE|CERTIFICATE)\s*(?:NO\.?|NUMBER|#)\s*[:\-.]?\s*([A-Z0-9][A-Z0-9\/\-.]{2,})/) || U.match(/\b(?:NO|REF)\.?\s*[:\-]\s*([A-Z]{2,}[\/\-][A-Z0-9\/\-.]{2,})/);
    if (no) F[kind === 'pc' ? 'pcNo' : 'ndcNo'] = no[1].replace(/[.\-\/]+$/, '');
    var P = knownPorts(), fromTo = U.match(/FROM\s+([A-Z ]{3,25}?)\s+(?:PORT\s+)?TO\s+([A-Z ]{3,25}?)(?:\s+PORT|\s*[,.\n]|\s+ON\b|\s+FOR\b|$)/m);
    var cleanP = function (s) { s = String(s || '').trim().replace(/\s+PORT$/, ''); var k = P.filter(function (p) { return s.indexOf(p) >= 0 || p.indexOf(s) >= 0; }).sort(function (a, b) { return b.length - a.length; })[0]; return k || s; };
    if (fromTo) { F.fromPort = cleanP(fromTo[1]); F.toPort = cleanP(fromTo[2]); }
    else { var seen = []; P.forEach(function (p) { var i = U.indexOf(p); if (i >= 0) seen.push([i, p]); }); seen.sort(function (a, b) { return a[0] - b[0]; }); if (seen[0]) F.fromPort = seen[0][1]; if (seen[1]) F.toPort = seen[1][1]; }
    F.issueDate = near(/date|dated|issued/i) || all[0] || '';
    F.sailDate = near(/sail|depart|leav|voyage/i) || '';
    var vt = near(/valid/i); if (vt && kind !== 'pc') F.validTill = vt;
    var ms = T.match(/master\s*[:\-]?\s*(?:capt\.?\s*)?([A-Za-z][A-Za-z .]{3,30})/i); if (ms) F.master = ms[1].trim().replace(/\s{2,}.*$/, '');
    var ib = T.match(/(asst\.?\s*port\s*officer|assistant\s*port\s*officer|deputy\s*port\s*officer|port\s*officer|harbour\s*master|deputy\s*conservator|superintendent\s*of\s*customs|customs\s*officer|preventive\s*officer)/i); if (ib) F.issuedBy = ib[1].replace(/\s+/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); });
    return F;
  }
  function readInto(file, kind, map, btn) {
    if (!file) return;
    if (typeof twOcrFile !== 'function') { uiAlert('The reader is not ready yet — try again in a moment.'); return; }
    var lab = btn.textContent; btn.disabled = true; btn.textContent = '⏳ Reading…';
    twOcrFile(file, function (p) { try { btn.textContent = '⏳ Reading… ' + Math.round((p && p.progress || 0) * 100) + '%'; } catch (e) {} }).then(function (text) {
      var F = parseDoc(text, kind), done = [];
      Object.keys(map).forEach(function (k) {
        var el = $i(map[k][0]); if (!el || F[k] == null || F[k] === '' || F[k] === 0) return;
        if (String(el.value || '').trim()) return;
        el.value = F[k]; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); el.classList.add('tw-ocr-hit'); done.push(map[k][1]);
      });
      btn.disabled = false; btn.textContent = lab;
      if (done.length) toast('📷 Filled ' + done.length + ': ' + done.join(', ') + ' — please check the green boxes', 'var(--ok)');
      else uiAlert('Nothing new could be read from this file' + (text.trim() ? '' : ' (no text found — try a clearer photo)') + '. The boxes that are already filled were not changed.');
    }).catch(function (e) { btn.disabled = false; btn.textContent = lab; uiAlert('Could not read the file: ' + ((e && e.message) || e)); });
  }
  function attachTo(inputId, file) { var el = $i(inputId); if (!el || (el.files && el.files.length)) return; try { var dt = new DataTransfer(); dt.items.add(file); el.files = dt.files; el.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) {} }
  function pickFile(cb) { var i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*,.pdf'; i.onchange = function () { if (i.files[0]) cb(i.files[0]); }; i.click(); }
  TWUI.ensure('ocr-btn', function () {
    var ed = $i('tw-reg-ed'), t = ed && ed.querySelector('.modal-title');
    if (ed && t && !ed.querySelector('.tw-ocr-btn')) {
      var isN = $i('trg-ndcNo'), isP = $i('trg-pcNo');
      if (isN || isP) {
        var kind = isN ? 'ndc' : 'pc', docId = isN ? 'trg-doc-ndcCopy' : 'trg-doc-pcCopy';
        var map = { vessel: ['trg-vessel', 'vessel'], fromPort: ['trg-fromPort', 'from'], toPort: ['trg-toPort', 'to'], issueDate: ['trg-issueDate', 'issued on'], sailDate: ['trg-sailDate', 'sailing date'], master: ['trg-master', 'master'], issuedBy: ['trg-issuedBy', 'issued by'] };
        map[isN ? 'ndcNo' : 'pcNo'] = [isN ? 'trg-ndcNo' : 'trg-pcNo', isN ? 'NDC No.' : 'clearance No.']; if (isN) map.validTill = ['trg-validTill', 'valid till'];
        var b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-outline btn-sm tw-ocr-btn'; b.textContent = '📷 Read from the ' + (isN ? 'NDC' : 'clearance') + ' copy';
        b.onclick = function () { var d = $i(docId), f = d && d.files && d.files[0]; if (f) readInto(f, kind, map, b); else pickFile(function (f2) { attachTo(docId, f2); readInto(f2, kind, map, b); }); };
        t.insertAdjacentElement('afterend', b);
      }
    }
    var bk = $i('m-bunker'), bt = bk && bk.querySelector('.modal-title');
    if (bk && bt && !bk.querySelector('.tw-ocr-btn')) {
      var map2 = { vessel: ['br-vessel', 'vessel'], date: ['br-date', 'date'], receiptNo: ['br-receipt-no', 'receipt No.'], supplier: ['br-supplier', 'supplier'], grade: ['br-grade', 'grade'], qty: ['br-qty', 'litres'], rate: ['br-rate', 'rate'], total: ['br-total', 'total'], gst: ['br-gst', 'GST'] };
      var b2 = document.createElement('button'); b2.type = 'button'; b2.className = 'btn btn-outline btn-sm tw-ocr-btn'; b2.textContent = '📷 Read from the receipt / bill';
      b2.onclick = function () { var d = $i('br-doc'), f = d && d.files && d.files[0]; if (f) readInto(f, 'bunker', map2, b2); else pickFile(function (f2) { attachTo('br-doc', f2); readInto(f2, 'bunker', map2, b2); }); };
      bt.insertAdjacentElement('afterend', b2);
    }
    var bp = $i('p-bunker'), bh = bp && bp.querySelector('.page-hdr > div:last-child, .page-header > div:last-child');
    if (bh && !bh.querySelector('.tw-brc-btn')) bh.insertAdjacentHTML('afterbegin', '<button class="btn btn-outline btn-sm tw-brc-btn" onclick="twBunkerRecon()">🔍 Reconcile</button>');
    var fp = $i('p-fuel'), fh = fp && fp.querySelector('.page-hdr > div:last-child, .page-header > div:last-child');
    if (fh && !fh.querySelector('.tw-frs-btn') && window.CU && /master|admin/i.test(CU.role || '')) fh.insertAdjacentHTML('beforeend', '<button class="btn btn-ghost btn-sm tw-frs-btn" onclick="twFuelRemindSettings()" title="Fuel log reminders">⏰ Reminders</button>');
  });
  window.twParseDoc = parseDoc; window.twBunkerReconData = recon; window.twLubeStats = lubeStats;

  /* menu + page */
  var addNav = setInterval(function () {
    var dash = $i('p-dashboard'), anchor = document.querySelector('.nav-item[data-page="bunker"]') || document.querySelector('.nav-item[data-page="fuel"]');
    if (!dash || !anchor) return;
    if (!$i('p-' + LPG)) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-' + LPG; dash.parentNode.appendChild(d); }
    if (!document.querySelector('.nav-item[data-page="' + LPG + '"]')) { var n = document.createElement('div'); n.className = 'nav-item'; n.setAttribute('data-page', LPG); n.textContent = 'Lube Oil'; anchor.parentNode.insertBefore(n, anchor.nextSibling); }
    try { PAGE_HOOKS[LPG] = 'twRenderLube'; PAGE_TITLES[LPG] = 'Lube Oil'; if (typeof TW_PAGE_COLLECTIONS !== 'undefined') TW_PAGE_COLLECTIONS[LPG] = ['lubeOil', 'hsd']; } catch (e) {}
    try { if (typeof SYSTEM_SEARCH_PAGES !== 'undefined') SYSTEM_SEARCH_PAGES.push({ name: 'Lube Oil', keywords: 'lube oil lubricating top up oil change engine wear consumption', icon: '🛢️', page: LPG, sub: 'Top-ups and oil changes per engine' }); } catch (e) {}
    clearInterval(addNav);
  }, 800);

  var st = document.createElement('style');
  st.textContent = '.tw-dayhint{display:flex;flex-wrap:wrap;gap:6px;align-items:center;background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:7px 10px;margin:0 0 10px;font-size:12px;color:#1e3a8a}.tw-dayhint span{background:#fff;border-radius:999px;padding:3px 4px 3px 10px;border:1px solid #dbeafe}.tw-dayhint button{border:0;background:#2563eb;color:#fff;border-radius:999px;padding:2px 9px;font-weight:800;font-size:11px;margin-left:4px;cursor:pointer}'
    + '#tw-offer{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:10090;background:var(--s1,#fff);border:1px solid var(--b2,#e5e7eb);box-shadow:0 18px 44px rgba(15,23,42,.28);border-radius:16px;padding:12px 14px;display:flex;gap:12px;align-items:center;max-width:94vw;font-size:13px;flex-wrap:wrap}#tw-offer>div:last-child{display:flex;gap:6px;margin-left:auto}'
    + '.tw-brc-t{width:100%;border-collapse:collapse}.tw-brc-t th,.tw-brc-t td{padding:7px 9px;border-bottom:1px solid var(--b1,#eef0f3);font-size:12.3px;text-align:left;vertical-align:top}.tw-brc-t th{font-size:11px;color:var(--t3);text-transform:uppercase;letter-spacing:.3px}.tw-brc-t tr.bad td{background:#fffbeb}.tw-brc-t small{display:block;font-size:10.5px}'
    + '.tw-lube-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px;padding:10px}.tw-lube-c{border:1px solid var(--b1,#eef0f3);border-radius:12px;padding:10px 12px}.tw-lube-c.hi{border-color:#fca5a5;background:#fef2f2}.tw-lube-n{font-size:22px;font-weight:800;margin:4px 0 0}.tw-lube-n small{font-size:11px;color:var(--t3);font-weight:600}.tw-lube-s{font-size:11.5px;color:var(--t3);margin-top:4px}.tw-lube-b{display:flex;gap:3px;align-items:flex-end;height:36px;margin-top:6px}.tw-lube-b i{flex:1;background:#93c5fd;border-radius:3px 3px 0 0}.tw-lube-c.hi .tw-lube-b i:last-child{background:#ef4444}'
    + '.tw-lube-f{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}@media(max-width:640px){.tw-lube-f{grid-template-columns:1fr}}.tw-ocr-btn{margin:6px 0 8px}.tw-ocr-hit{background:#dcfce7!important;border-color:#22c55e!important}';
  document.head.appendChild(st);
})();
