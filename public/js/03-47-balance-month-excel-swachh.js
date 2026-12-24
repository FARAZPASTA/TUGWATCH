/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.37.0
   • Document viewer: PDFs are drawn by TugWatch itself (page by page), so they open on screen in
     every browser — before, a browser set to "save PDFs" downloaded them and the viewer stayed blank
     (Govt ID of staff, certificates, Vault files …). ⬇ Download and 🖨 Print still work.
   • HSD Balance: worked out from the daily fuel logs (latest closing = fuel on board), with
     received / used / hours for the last 30 days, average a day and days left. Before, it only
     counted Bunker Receipts, so it showed 0 L. A dip reading can still be entered and is compared.
   • HSD / Fuel: 📅 Month view — every entry of the month on one page, per vessel, with ⚠ checks
     and ✏️ Edit / 🗑 Delete on each line. "Day" goes back to the one-day view.
   • 📊 Excel bulk entry: download a ready template, fill it in Excel (one line per day / trip),
     upload it — every line is checked and shown before saving, like 📥 Paste reports.
   • Swachh Sagar (DGS portal): monthly reminders per vessel — Fuel consumption data and
     Single-use plastic — due by the 10th of the next month (changeable). Mark ✅ Uploaded.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var esc = function (s) { return typeof twEsc === 'function' ? twEsc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var pad = function (n) { return ('0' + n).slice(-2); };
  var num = function (v) { var x = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isNaN(x) ? 0 : x; };
  var hrs = function (v) { return typeof twHrs === 'function' ? twHrs(v) : num(v); };
  var hm = function (h) { var m = Math.round((h || 0) * 60); return Math.floor(m / 60) + ':' + pad(m % 60); };
  var L = function (v) { return Math.round(v || 0).toLocaleString('en-IN'); };
  var fd = function (d) { return d ? (typeof fmtDate === 'function' ? fmtDate(d) : d) : ''; };
  var todayS = function () { return typeof today === 'function' ? today() : new Date().toISOString().slice(0, 10); };
  var addD = function (d, k) { return new Date(Date.parse(d + 'T00:00:00Z') + k * 864e5).toISOString().slice(0, 10); };
  var vs = function () { return (DB.vessels || []).filter(Boolean); };
  var vn = function (id) { var v = vs().filter(function (x) { return x.id === id; })[0]; return v ? v.name : id; };
  var trips = function (e) { return (e && Array.isArray(e.trips) ? e.trips : []).filter(Boolean); };
  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function daysOf(vid) { return Object.keys(DB.hsd || {}).map(function (k) { var e = DB.hsd[k]; return e && e.vessel === vid && e.date && trips(e).length ? { k: k, e: e } : null; }).filter(Boolean).sort(function (a, b) { return a.e.date < b.e.date ? -1 : 1; }); }

  /* ───────────── 1. PDF viewer that does not depend on the browser's PDF setting ───────────── */
  function isPdf(src, name) { return typeof twIsPdf === 'function' ? twIsPdf(src, name) : /\.pdf\b/i.test(String(name || '') + ' ' + String(src).split('?')[0]) || /^data:application\/pdf/i.test(src); }
  function getBytes(src) {
    if (/^data:/i.test(src)) { var b = atob(String(src).split(',')[1] || ''), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return Promise.resolve(u); }
    var p = typeof twDocBlob === 'function' ? twDocBlob(src) : fetch(String(src).split('#')[0]).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); });
    return p.then(function (b) { return b.arrayBuffer(); }).then(function (a) { return new Uint8Array(a); });
  }
  function pdfViewer(src, name) {
    var old = document.getElementById('tw-viewer'); if (old) old.remove();
    var ov = document.createElement('div'); ov.id = 'tw-viewer'; ov.className = 'overlay on'; ov.style.zIndex = '150000';
    ov.innerHTML = '<div class="modal" style="max-width:min(1100px,96vw);width:96vw;height:92vh;display:flex;flex-direction:column;padding:12px">'
      + '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><div style="flex:1;min-width:0;font-weight:800;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">👁 ' + esc(name) + '</div>'
      + '<span id="tw-vw-st" style="font-size:11px;color:var(--t3)">Opening…</span>'
      + '<button class="btn btn-outline btn-sm" id="tw-vw-zo" title="Smaller">−</button><button class="btn btn-outline btn-sm" id="tw-vw-zi" title="Bigger">+</button>'
      + '<button class="btn btn-outline btn-sm" id="tw-vw-print">🖨️ Print</button><button class="btn btn-outline btn-sm" id="tw-vw-dl">⬇ Download</button>'
      + '<button class="btn btn-ghost btn-sm" onclick="document.getElementById(\'tw-viewer\').remove()">✕ Close</button></div>'
      + '<div id="tw-vw-body" style="flex:1;min-height:0;background:#374151;border-radius:8px;overflow:auto;padding:12px;text-align:center"></div></div>';
    document.body.appendChild(ov);
    ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); });
    var body = document.getElementById('tw-vw-body'), st = document.getElementById('tw-vw-st'), bytes = null, pdf = null, zoom = 1;
    document.getElementById('tw-vw-dl').onclick = function () {
      var a = document.createElement('a'); a.download = name || 'document.pdf';
      a.href = bytes ? URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })) : String(src).split('#')[0]; a.target = '_blank';
      document.body.appendChild(a); a.click(); a.remove();
    };
    document.getElementById('tw-vw-print').onclick = function () {
      var imgs = [].map.call(body.querySelectorAll('canvas'), function (c) { return '<img src="' + c.toDataURL('image/jpeg', 0.92) + '" style="width:100%;page-break-after:always;display:block">'; }).join('');
      if (!imgs) return;
      var w = window.open('', '_blank'); if (!w) { (window.uiAlert || alert)('Allow pop-ups to print.'); return; }
      w.document.write('<!DOCTYPE html><html><head><title>' + esc(name) + '</title><style>@page{margin:8mm}body{margin:0}</style></head><body>' + imgs + '</body></html>'); w.document.close();
      setTimeout(function () { w.focus(); w.print(); }, 400);
    };
    var draw = function () {
      if (!pdf) return; body.innerHTML = '';
      var w = Math.min(body.clientWidth - 30, 1000) * zoom, dpr = Math.min(window.devicePixelRatio || 1, 2), n = 1;
      (function next() {
        if (n > pdf.numPages || !document.getElementById('tw-viewer')) return;
        pdf.getPage(n).then(function (pg) {
          var vp0 = pg.getViewport({ scale: 1 }), sc = (w / vp0.width) * dpr, vp = pg.getViewport({ scale: sc });
          var c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; c.style.cssText = 'width:' + Math.round(vp.width / dpr) + 'px;max-width:none;background:#fff;margin:0 auto 12px;display:block;box-shadow:0 2px 10px rgba(0,0,0,.35)';
          body.appendChild(c); return pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
        }).then(function () { n++; setTimeout(next, 0); }, function () { n++; next(); });
      })();
    };
    document.getElementById('tw-vw-zi').onclick = function () { zoom = Math.min(3, zoom * 1.25); draw(); };
    document.getElementById('tw-vw-zo').onclick = function () { zoom = Math.max(0.4, zoom / 1.25); draw(); };
    try { if (!pdfjsLib.GlobalWorkerOptions.workerSrc) pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js'; } catch (e) {}
    getBytes(src).then(function (u) { bytes = u; return pdfjsLib.getDocument({ data: u.slice(0) }).promise; }).then(function (p) {
      pdf = p; st.textContent = p.numPages + ' page' + (p.numPages > 1 ? 's' : ''); draw();
    }).catch(function (e) {
      st.textContent = '';
      var bk = (String(src).match(/\/b\/([^\/]+)\/o\//) || [])[1] || '';
      body.innerHTML = '<iframe src="' + esc(String(src).split('#')[0]) + '" style="width:100%;height:100%;min-height:70vh;border:0;background:#fff;border-radius:8px"></iframe>'
        + '<div style="color:#cbd5e1;font-size:11.5px;padding:6px 2px">Shown directly (the in-app reader could not open it' + (bk ? ' — file storage "' + esc(bk) + '" does not allow it yet' : '') + '). If nothing shows, use <b>⬇ Download</b>.</div>';
      try { window.__twCorsBuckets = window.__twCorsBuckets || {}; if (bk) window.__twCorsBuckets[bk] = 1; } catch (x) {}
    });
    try { audit('Viewed file: ' + name, 'var(--t3)'); } catch (e) {}
  }
  window.twPdfViewer = pdfViewer;
  if (typeof twViewFile === 'function') {
    var oV = twViewFile;
    twViewFile = window.twViewFile = function (src, name) {
      if (src && typeof pdfjsLib !== 'undefined' && isPdf(src, name || '')) {
        if (window.CU && CU.role !== 'master' && typeof twLimits === 'function' && twLimits().noDocs) { (window.uiAlert || alert)('Your account is not allowed to open documents. Ask the Master Admin.'); return; }
        return pdfViewer(src, name || 'Document.pdf');
      }
      return oV.apply(this, arguments);
    };
  }
  /* blobs saved without a type: give them their real type so pictures show instead of downloading */
  if (typeof twToBlobUrl === 'function' && typeof twSniffType === 'function') {
    var oB = twToBlobUrl;
    twToBlobUrl = window.twToBlobUrl = function (src, x) {
      if (/^blob:/.test(src) || !(typeof twDocBlob === 'function')) return oB.apply(this, arguments);
      return twDocBlob(src, typeof x === 'function' ? x : null).then(function (b) {
        return b.slice(0, 16).arrayBuffer().then(function (head) {
          var t = twSniffType(head) || (b.type && b.type !== 'application/octet-stream' ? b.type : '') || (typeof x === 'string' ? x : '');
          window.__twLastViewType = t;
          return URL.createObjectURL(t && t !== b.type ? new Blob([b], { type: t }) : b);
        });
      });
    };
  }

  /* ───────────── 2. HSD Balance from the daily logs ───────────── */
  function capL(v) { var c = num(v.fuelTank); if (c) return c < 100 ? c * 1000 : c; var m = num(v.tankFuel); return m ? (m < 100 ? m * 1000 : m) : 0; }
  window.twHsdBalanceOf = function (vid) {
    var list = daysOf(vid); if (!list.length) return null;
    var last = list[list.length - 1], lt = trips(last.e), lh = lt[lt.length - 1].hsd || {};
    var from = addD(last.e.date, -29), r = { vid: vid, rob: num(lh.close), robDate: last.e.date, recv: 0, used: 0, me: 0, dg: 0, meH: 0, days: 0, recvList: [], first: list[0].e.date };
    list.forEach(function (d) {
      if (d.e.date < from) return; r.days++;
      trips(d.e).forEach(function (t) { var h = t.hsd || {}, m = num((t.me || {}).cons), g = num((t.dg || {}).cons); r.me += m; r.dg += g; r.used += m + g; r.meH += hrs((t.me || {}).hrs); if (num(h.recv)) { r.recv += num(h.recv); r.recvList.push({ date: d.e.date, l: num(h.recv) }); } });
    });
    var span = Math.max(1, Math.round((Date.parse(last.e.date) - Date.parse(from < r.first ? r.first : from)) / 864e5) + 1);
    r.avg = r.used / span; r.span = span; r.left = r.avg > 0 ? Math.floor(r.rob / r.avg) : null;
    return r;
  };
  window.renderHSDBalance = function () {
    var cont = document.getElementById('hsd-balance-content'); if (!cont) return;
    if (!vs().length) { cont.innerHTML = '<div class="empty">No vessels registered.</div>'; return; }
    var note = cont.previousElementSibling; if (note && /Balance = Total bunker/.test(note.textContent)) note.style.display = 'none';
    DB.tankDip = DB.tankDip || {};
    cont.innerHTML = '<div style="background:var(--bg2);border:1px solid var(--b2);border-radius:10px;padding:10px 14px;font-size:12.5px;margin-bottom:14px">Fuel on board = the <b>closing figure of the latest daily fuel log</b> (HSD / Fuel). Received, used and hours are for the <b>last 30 days</b> of logs. A dip reading can be entered to compare with the log.</div>'
      + vs().map(function (v) {
        var r = twHsdBalanceOf(v.id), cap = capL(v), dip = DB.tankDip[v.id] || (DB.tankOverride && DB.tankOverride[v.id] ? { l: num(DB.tankOverride[v.id]), date: '' } : null);
        var rob = r ? r.rob : null, pct = cap && rob != null ? Math.min(100, Math.round(rob / cap * 100)) : null;
        var col = pct == null ? '#fff' : pct > 50 ? '#86efac' : pct > 20 ? '#fde68a' : '#fca5a5';
        var stale = r && r.robDate < addD(todayS(), -2);
        var box = function (lab, val, c) { return '<div style="background:var(--bg2,#f0f2f5);border-radius:8px;padding:9px;text-align:center"><div style="font-size:17px;font-weight:800;color:' + c + '">' + val + '</div><div style="font-size:10.5px;color:var(--t3);margin-top:2px">' + lab + '</div></div>'; };
        return '<div class="data-card" style="margin-bottom:16px;overflow:hidden">'
          + '<div style="background:linear-gradient(135deg,#1877f2,#0d6ef0);padding:16px 20px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">'
          + '<div><div style="font-size:16px;font-weight:800;color:#fff">' + esc(v.name) + '</div><div style="font-size:11px;color:rgba(255,255,255,.85)">' + esc(v.type || '') + (v.imo ? ' · ' + esc(v.imo) : '') + '</div></div>'
          + '<div style="text-align:right"><div style="font-size:30px;font-weight:900;color:' + col + '">' + (rob == null ? '—' : L(rob) + ' L') + '</div>'
          + '<div style="font-size:11px;color:rgba(255,255,255,.85)">' + (r ? 'on board · from the log of ' + fd(r.robDate) + (stale ? ' ⚠ old' : '') : 'no fuel log yet') + '</div>'
          + (r && r.left != null ? '<div style="font-size:11px;background:rgba(255,255,255,.18);border-radius:8px;padding:2px 8px;margin-top:4px;display:inline-block;color:#fff">≈ ' + r.left + ' days at the 30-day average</div>' : '') + '</div></div>'
          + '<div style="padding:16px 20px">'
          + '<div style="display:flex;justify-content:space-between;font-size:12px;color:var(--t3);margin-bottom:5px"><span>Tank level</span>' + (cap ? '<span>Capacity: ' + L(cap) + ' L</span>' : '<span style="color:#b45309">Add the fuel tank capacity in Edit vessel to see the %</span>') + '</div>'
          + '<div style="height:12px;background:#e4e6eb;border-radius:6px;overflow:hidden"><div style="height:100%;width:' + (pct || 0) + '%;background:' + (pct == null ? '#9ca3af' : pct > 50 ? '#16a34a' : pct > 20 ? '#d97706' : '#dc2626') + '"></div></div>'
          + '<div style="text-align:center;font-size:11px;font-weight:700;margin:3px 0 12px">' + (pct == null ? '' : pct + '%') + '</div>'
          + (r ? '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-bottom:12px">'
            + box('Received (30 days)', L(r.recv) + ' L', '#1877f2') + box('Used (30 days)', L(r.used) + ' L', '#dc2626') + box('M/E ' + L(r.me) + ' L · D.G ' + L(r.dg) + ' L', hm(r.meH) + ' h M/E', '#16a34a') + box('Average a day', L(r.avg) + ' L', '#d97706') + '</div>'
            + (r.recvList.length ? '<div style="font-size:12px;color:var(--t3);margin-bottom:10px">Fuel received: ' + r.recvList.map(function (x) { return fd(x.date) + ' — ' + L(x.l) + ' L'; }).join(' · ') + '</div>' : '') : '')
          + '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;border-top:1px solid var(--b1);padding-top:12px"><span style="font-size:12px;color:var(--t3);flex:1;min-width:180px">Dip / sounding reading (optional):</span>'
          + '<input type="number" class="fi" id="dip-l-' + v.id + '" value="' + (dip ? dip.l : '') + '" placeholder="Litres" style="width:120px"><input type="date" class="fi" id="dip-d-' + v.id + '" value="' + (dip && dip.date ? dip.date : todayS()) + '" style="width:150px">'
          + '<button class="btn btn-outline btn-sm" onclick="twSaveDip(\'' + v.id + '\')">Save</button><button class="btn btn-ghost btn-sm" onclick="go(\'fuel\');setTimeout(function(){twHsdMonth(true)},300)">📅 Month log</button></div>'
          + (dip && dip.l && rob != null ? '<div style="font-size:12px;margin-top:6px;color:' + (Math.abs(dip.l - rob) > 50 ? '#b45309' : '#15803d') + '">Dip ' + L(dip.l) + ' L' + (dip.date ? ' (' + fd(dip.date) + ')' : '') + ' vs log ' + L(rob) + ' L → difference ' + (dip.l - rob > 0 ? '+' : '') + L(dip.l - rob) + ' L</div>' : '')
          + '</div></div>';
      }).join('');
  };
  window.twSaveDip = function (vid) {
    var l = num((document.getElementById('dip-l-' + vid) || {}).value), d = (document.getElementById('dip-d-' + vid) || {}).value || todayS();
    DB.tankDip = DB.tankDip || {};
    if (!l) { delete DB.tankDip[vid]; if (DB.tankOverride) delete DB.tankOverride[vid]; }
    else DB.tankDip[vid] = { l: l, date: d, by: window.CU ? CU.name : '' };
    try { saveDB(); } catch (e) {} toast(l ? 'Dip reading saved' : 'Dip reading removed'); renderHSDBalance();
  };
  try { eval('renderHSDBalance = window.renderHSDBalance'); } catch (e) {}

  /* ───────────── 3. Month view on HSD / Fuel ───────────── */
  var monthOn = false;
  window.twHsdMonth = function (on) {
    monthOn = on === undefined ? !monthOn : !!on;
    try { renderHSD(); } catch (e) {}
  };
  function monthTable() {
    var di = document.getElementById('hsd-date'), d0 = (di && di.value) || todayS(), ym = d0.slice(0, 7);
    var from = ym + '-01', to = ym + '-' + pad(new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5), 0)).getUTCDate());
    var data = window.twFuelRangeData ? twFuelRangeData.days(from, to, '') : [];
    var byKey = {}; data.forEach(function (d) { byKey[d.key] = d; });
    var html = '<div style="display:flex;align-items:center;gap:8px;margin:4px 0 10px;flex-wrap:wrap"><b style="font-size:16px">📅 ' + MON[+ym.slice(5) - 1] + ' ' + ym.slice(0, 4) + '</b>'
      + '<button class="btn btn-ghost btn-sm" onclick="twHsdMonthShift(-1)">◀ Month</button><button class="btn btn-ghost btn-sm" onclick="twHsdMonthShift(1)">Month ▶</button>'
      + '<span style="font-size:12px;color:var(--t3)">Tap a date to open that day · ⚠ = figures to check</span></div>';
    vs().forEach(function (v) {
      var keys = Object.keys(DB.hsd || {}).filter(function (k) { var e = DB.hsd[k]; return e && e.vessel === v.id && e.date >= from && e.date <= to && trips(e).length; }).sort(function (a, b) { return DB.hsd[a].date < DB.hsd[b].date ? -1 : 1; });
      if (!keys.length) return;
      var tot = { mh: 0, ml: 0, dh: 0, dl: 0, r: 0 }, rows = '';
      keys.forEach(function (k) {
        var e = DB.hsd[k], d = byKey[k], warn = d ? d.warn : [];
        trips(e).forEach(function (t, ti) {
          var me = t.me || {}, dg = t.dg || {}, h = t.hsd || {}, mh = hrs(me.hrs), dh = hrs(dg.hrs);
          tot.mh += mh; tot.ml += num(me.cons); tot.dh += dh; tot.dl += num(dg.cons); tot.r += num(h.recv);
          var bad = ti === 0 && warn.length, can = typeof window.twCanEditHsd === 'function' ? twCanEditHsd(t) : true;
          rows += '<tr style="border-top:1px solid var(--b1)' + (bad ? ';background:#fffbeb' : '') + '">'
            + '<td style="padding:5px 8px;white-space:nowrap">' + (ti === 0 ? '<a href="javascript:void 0" onclick="twHsdMonth(false);document.getElementById(\'hsd-date\').value=\'' + e.date + '\';renderHSD()">' + fd(e.date) + '</a>' : '<span style="color:var(--t3)">″ trip ' + (ti + 1) + '</span>') + '</td>'
            + '<td style="padding:5px 8px;max-width:240px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' + esc([t.job || t.status, t.assisted, t.route].filter(Boolean).join(' — ')) + '">' + esc([t.job || t.status, t.assisted].filter(Boolean).join(' — ') || (mh ? '' : 'No movement')) + '</td>'
            + ['<td class="r">' + (mh ? hm(mh) : '') + '</td>', '<td class="r">' + (num(me.cons) ? L(me.cons) : '') + '</td>', '<td class="r">' + (dh ? hm(dh) : '') + '</td>', '<td class="r">' + (num(dg.cons) ? L(dg.cons) : '') + '</td>',
              '<td class="r">' + (h.open === '' || h.open == null ? '' : L(h.open)) + '</td>', '<td class="r">' + (num(h.recv) ? '<b style="color:#15803d">+' + L(h.recv) + '</b>' : '') + '</td>', '<td class="r"><b>' + (h.close === '' || h.close == null ? '' : L(h.close)) + '</b></td>'].join('')
            + '<td style="padding:5px 8px;font-size:11.5px;color:' + (bad ? '#b45309' : '#15803d') + '" title="' + esc(warn.join('\n')) + '">' + (ti === 0 ? (bad ? '⚠ ' + esc(warn[0]) + (warn.length > 1 ? ' (+' + (warn.length - 1) + ')' : '') : '✓') : '') + '</td>'
            + '<td style="padding:5px 8px;white-space:nowrap">' + (can ? '<button class="btn btn-ghost btn-sm" title="Edit" onclick="twHsdEdit(\'' + k + '\',' + ti + ')">✏️</button><button class="btn btn-ghost btn-sm" title="Delete" onclick="delHSDTrip(\'' + k + '\',' + ti + ')">🗑</button>' : '🔒') + '</td></tr>';
        });
      });
      html += '<div class="data-card" style="margin-bottom:14px;overflow:hidden"><div style="padding:10px 14px;font-weight:800;border-bottom:1px solid var(--b1);display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px"><span>⚓ ' + esc(v.name) + ' — ' + keys.length + ' days logged</span>'
        + '<span style="font-weight:500;font-size:12.5px;color:var(--t3)">M/E ' + hm(tot.mh) + ' h · ' + L(tot.ml) + ' L · D.G ' + hm(tot.dh) + ' h · ' + L(tot.dl) + ' L · received ' + L(tot.r) + ' L</span></div>'
        + '<div style="overflow:auto;max-height:70vh"><table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead><tr style="background:var(--s2,#f4f6fa);position:sticky;top:0"><th style="text-align:left;padding:6px 8px">Date</th><th style="text-align:left;padding:6px 8px">Work</th><th class="r">M/E h</th><th class="r">M/E L</th><th class="r">D.G h</th><th class="r">D.G L</th><th class="r">Opening</th><th class="r">Received</th><th class="r">Closing</th><th style="text-align:left;padding:6px 8px">Check</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
    });
    if (html.indexOf('data-card') < 0) html += '<div class="empty" style="padding:30px">No fuel logs in this month.</div>';
    return html;
  }
  window.twHsdMonthShift = function (k) {
    var di = document.getElementById('hsd-date'); if (!di) return;
    var d = (di.value || todayS()).slice(0, 7).split('-'), y = +d[0], m = +d[1] + k; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; }
    di.value = y + '-' + pad(m) + '-01'; try { renderHSD(); } catch (e) {}
  };
  var stM = document.createElement('style'); stM.textContent = '#tw-hsd-month th.r,#tw-hsd-month td.r{text-align:right;padding:5px 8px;white-space:nowrap}.tw-hsd-tog .on{background:var(--accent)!important;color:#fff!important}';
  document.head.appendChild(stM);
  if (typeof renderHSD === 'function') {
    var oH = renderHSD;
    renderHSD = window.renderHSD = function () {
      var r = oH.apply(this, arguments);
      try {
        var cards = document.getElementById('hsd-cards'), kpi = document.querySelector('#p-fuel .kpi-grid'), box = document.getElementById('tw-hsd-month');
        if (cards && !box) { box = document.createElement('div'); box.id = 'tw-hsd-month'; cards.parentNode.insertBefore(box, cards); }
        var di = document.getElementById('hsd-date');
        if (di && !document.getElementById('tw-hsd-tog')) {
          var t = document.createElement('span'); t.id = 'tw-hsd-tog'; t.className = 'tw-hsd-tog'; t.style.cssText = 'display:inline-flex;gap:0;margin-left:8px;border:1px solid var(--b2);border-radius:8px;overflow:hidden;vertical-align:middle';
          t.innerHTML = '<button class="btn btn-ghost btn-sm" style="border-radius:0" data-m="0" onclick="twHsdMonth(false)">Day</button><button class="btn btn-ghost btn-sm" style="border-radius:0" data-m="1" onclick="twHsdMonth(true)">📅 Month</button>';
          var anchor = document.getElementById('tw-hsd-nav') || di; anchor.insertAdjacentElement('afterend', t);
        }
        document.querySelectorAll('#tw-hsd-tog button').forEach(function (b) { b.classList.toggle('on', (b.getAttribute('data-m') === '1') === monthOn); });
        if (cards) cards.style.display = monthOn ? 'none' : '';
        if (kpi) kpi.style.display = monthOn ? 'none' : '';
        if (box) box.innerHTML = monthOn ? monthTable() : '';
      } catch (e) { console.warn('month view', e); }
      return r;
    };
  }
  /* edit rights used in the month view (same rule as the day cards) */
  window.twCanEditHsd = window.twCanEditHsd || function (t) { if (!window.CU) return false; if (/master|admin/i.test(CU.role || '')) return true; return !!t && String(t._by || '').toUpperCase() === String(CU.name || CU.username || '').toUpperCase(); };

  /* ───────────── 4. Excel template → upload → check → save ───────────── */
  var COLS = ['Date (DD/MM/YYYY)', 'Vessel', 'Location', 'Purpose / status', 'Ship assisted', 'Route', 'M/E times (start-stop, comma between)', 'M/E total hours (h:mm) if no times', 'M/E port hour meter', 'M/E stbd hour meter', 'Port RPM counter', 'Stbd RPM counter', 'D.G times (start-stop, comma between)', 'P.DG / Big DG hours (h:mm)', 'S.DG / Small DG hours (h:mm)', 'D.G port hour meter', 'D.G stbd hour meter', 'M/E litres', 'D.G litres', 'Opening (L)', 'Received (L)', 'Closing (L)', 'Remarks'];
  window.twFuelTemplate = function () {
    if (!window.XLSX) { (window.uiAlert || alert)('Excel library not loaded — check the internet connection and try again.'); return; }
    var v0 = vs()[0] ? vs()[0].name : 'BURAQ 12';
    var rows = [COLS,
      ['01/12/2026', v0, 'VADINAR', 'FENDERING', 'MV EXAMPLE', 'ANCHOR TO JETTY TO ANCHOR', '12:00-14:30, 20:50-02:00', '', 1234.2, 347.0, '', '', '12:00-14:30', '2:30', '', 1004.6, 854.6, 385, 52, 1872, 0, '', 'EXAMPLE — delete this line'],
      ['02/12/2026', v0, 'VADINAR', 'NO MOVEMENT', '', '', '', '0:00', 1234.2, 347.0, '', '', '', '', '', 1004.6, 854.6, 0, 0, '', 0, '', 'EXAMPLE — delete this line']];
    var help = [['How to fill the fuel log template'], [],
      ['• One line per day (or per trip — two trips on one day = two lines with the same date).'],
      ['• Date: 26/11/2026. Vessel: exactly as in TugWatch: ' + vs().map(function (v) { return v.name; }).join(', ') + '.'],
      ['• Times: 14:30-16:20 (several: 14:30-16:20, 22:15-02:25). Overnight is fine. Or leave times empty and write the total hours (7:40).'],
      ['• Readings: the hour-meter readings at the END of the day. Litres: M/E and D.G consumption that day.'],
      ['• Opening: leave empty to take yesterday\'s closing automatically. Closing: leave empty and it is worked out (opening + received − used).'],
      ['• Delete the two EXAMPLE lines. Then HSD / Fuel → 📊 Excel bulk entry → Upload. Every line is checked before saving; nothing is overwritten.']];
    var wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = COLS.map(function (c) { return { wch: Math.max(12, Math.min(34, c.length + 2)) }; });
    XLSX.utils.book_append_sheet(wb, ws, 'Fuel log');
    var wh = XLSX.utils.aoa_to_sheet(help); wh['!cols'] = [{ wch: 120 }]; XLSX.utils.book_append_sheet(wb, wh, 'How to fill');
    XLSX.writeFile(wb, 'TugWatch_Fuel_Log_Template.xlsx');
  };
  function cellDate(x) {
    if (x instanceof Date && !isNaN(x)) { var d = new Date(x.getTime() - x.getTimezoneOffset() * 60000); return d.toISOString().slice(0, 10); }
    if (typeof x === 'number' && x > 20000 && x < 80000) return new Date(Math.round((x - 25569) * 864e5)).toISOString().slice(0, 10);
    var m = String(x || '').trim().match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/); if (m) { var y = +m[3]; if (y < 100) y += 2000; return y + '-' + pad(+m[2]) + '-' + pad(+m[1]); }
    m = String(x || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[0] : '';
  }
  function cellHm(x) {
    if (x === '' || x == null) return '';
    if (x instanceof Date && !isNaN(x)) return x.getHours() + ':' + pad(x.getMinutes());
    if (typeof x === 'number' && x < 1) { var mm = Math.round(x * 1440); return Math.floor(mm / 60) + ':' + pad(mm % 60); }
    return String(x).trim();
  }
  function cellNum(x) { if (x === '' || x == null) return null; var v = parseFloat(String(x).replace(/,/g, '')); return isNaN(v) ? null : v; }
  function periods(s) { return String(s || '').split(/[,;\n]+/).map(function (p) { var m = p.trim().match(/^(\d{1,2}[:.]\d{2})\s*(?:-|–|to|\s)\s*(\d{1,2}[:.]\d{2})$/i); return m ? [m[1].replace('.', ':'), m[2].replace('.', ':')] : null; }).filter(Boolean); }
  function rowsToEntries(aoa) {
    var head = (aoa[0] || []).map(function (h) { return String(h || '').toLowerCase(); }), idx = {};
    var find = function (re) { for (var i = 0; i < head.length; i++) if (re.test(head[i])) return i; return -1; };
    idx.date = find(/^date/); idx.v = find(/^vessel/); idx.loc = find(/^location/); idx.pur = find(/^purpose/); idx.ship = find(/^ship/); idx.route = find(/^route/);
    idx.met = find(/^m\/e times/); idx.meh = find(/^m\/e total/); idx.mepr = find(/^m\/e port/); idx.mesr = find(/^m\/e stbd/); idx.prpm = find(/^port rpm/); idx.srpm = find(/^stbd rpm/);
    idx.dgt = find(/^d\.g times/); idx.pdg = find(/^p\.dg/); idx.sdg = find(/^s\.dg/); idx.dgpr = find(/^d\.g port/); idx.dgsr = find(/^d\.g stbd/);
    idx.mel = find(/^m\/e litres/); idx.dgl = find(/^d\.g litres/); idx.op = find(/^opening/); idx.rc = find(/^received/); idx.cl = find(/^closing/); idx.rem = find(/^remarks/);
    if (idx.date < 0 || idx.v < 0) return { err: 'This does not look like the TugWatch template (no "Date" and "Vessel" columns). Download the template and fill that.' };
    var g = function (r, k) { return idx[k] >= 0 ? r[idx[k]] : ''; };
    var out = [];
    aoa.slice(1).forEach(function (r, i) {
      if (!r || !r.some(function (c) { return c !== '' && c != null; })) return;
      if (/^EXAMPLE/i.test(String(g(r, 'rem') || ''))) return;
      var vname0 = String(g(r, 'v') || '').trim(), v = vs().filter(function (x) { return x.name.toUpperCase().replace(/[^A-Z0-9]/g, '') === vname0.toUpperCase().replace(/[^A-Z0-9]/g, ''); })[0];
      var E = { line: i + 2, raw: 'Excel line ' + (i + 2), date: cellDate(g(r, 'date')), vid: v ? v.id : '', vesselName: v ? v.name : vname0, location: String(g(r, 'loc') || ''), status: String(g(r, 'pur') || ''), assisted: String(g(r, 'ship') || ''), route: String(g(r, 'route') || ''),
        mePeriods: periods(g(r, 'met')), dgPeriods: periods(g(r, 'dgt')), meTotalTyped: cellHm(g(r, 'meh')) || undefined, pdgTyped: cellHm(g(r, 'pdg')) || undefined, sdgTyped: cellHm(g(r, 'sdg')) || undefined,
        mePr: cellNum(g(r, 'mepr')), meSr: cellNum(g(r, 'mesr')), dgPr: cellNum(g(r, 'dgpr')), dgSr: cellNum(g(r, 'dgsr')), prpm: cellNum(g(r, 'prpm')), srpm: cellNum(g(r, 'srpm')),
        meCons: cellNum(g(r, 'mel')) || 0, dgCons: cellNum(g(r, 'dgl')) || 0, open: cellNum(g(r, 'op')), recv: cellNum(g(r, 'rc')) || 0, close: cellNum(g(r, 'cl')), remarks: String(g(r, 'rem') || ''), warnings: [] };
      out.push(E);
    });
    /* fill opening from the line before / the saved log, closing from the sums */
    out.sort(function (a, b) { return (a.vid + a.date + pad(a.line)) < (b.vid + b.date + pad(b.line)) ? -1 : 1; });
    var lastClose = {}, prevLine = {};
    out.forEach(function (E) {
      if (E.open == null) { if (lastClose[E.vid] != null) E.open = lastClose[E.vid]; else if (E.vid && E.date && window.TWEngLog) { var p = TWEngLog.prevDay(E.vid, E.date); if (p && p.close != null) E.open = p.close; } if (E.open != null) E.openAuto = true; }
      if (E.close == null && E.open != null) { E.close = E.open + E.recv - E.meCons - E.dgCons; E.closeAuto = true; }
      if (E.close != null) lastClose[E.vid] = E.close;
      try { TWEngLog.finish(E); } catch (e) { E.warnings = (E.warnings || []).concat('could not check: ' + e.message); }
      if (!E.date) E.warnings.unshift('date not understood');
      if (!E.vid) { E.warnings = E.warnings.filter(function (w) { return !/vessel not recogni/.test(w); }); E.warnings.unshift('vessel "' + vname0safe(E) + '" not found in TugWatch — write it exactly as in TugWatch'); }
      /* the line before in the file is the day before: compare with it, not with what is saved */
      var pl = prevLine[E.vid];
      if (pl) {
        E.warnings = E.warnings.filter(function (w) { return !/^opening .* ≠ closing of /.test(w) && !/hour meter (moved|went)/.test(w) || (pl.date !== E.date && pl.date !== addD(E.date, -1)); });
        if (!E.openAuto && pl.close != null && E.open != null && Math.abs(pl.close - E.open) > 0.5) E.warnings.unshift('opening ' + E.open + ' L ≠ closing of the line before (' + fd(pl.date) + ', ' + pl.close + ' L)');
      }
      prevLine[E.vid] = E;
      if (E.prpm != null || E.srpm != null) E.warnings = E.warnings.filter(function (w) { return !/hour-meter readings not entered/.test(w); });
      if (E.openAuto) E.warnings.push('opening taken from the day before (' + E.open + ' L)');
    });
    return { list: out };
  }
  function vname0safe(E) { return E.vesselName || ''; }
  window.twFuelExcelBulk = function () {
    var old = document.getElementById('tw-fxl'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-fxl'; m.className = 'overlay on'; m.style.zIndex = 10060;
    m.innerHTML = '<div class="modal" style="max-width:1100px;width:96vw"><div class="modal-title">📊 Excel bulk entry — fuel log</div>'
      + '<div class="modal-sub">1. Download the template · 2. Fill one line per day in Excel (as many days and vessels as you like) · 3. Upload it here. Every line is checked and shown before anything is saved; days already in TugWatch are not overwritten.</div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0"><button class="btn btn-outline btn-sm" onclick="twFuelTemplate()">⬇ 1. Download template</button>'
      + '<label class="btn btn-primary btn-sm" style="cursor:pointer">⬆ 3. Upload filled file<input type="file" id="fxl-file" accept=".xlsx,.xls,.csv" style="display:none"></label><span id="fxl-msg" style="font-size:12px;color:var(--t3)"></span></div>'
      + '<div id="fxl-out"></div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-fxl\').remove()">Close</button><button class="btn btn-primary" id="fxl-save" disabled onclick="twFuelExcelSave()">💾 Save ticked lines</button></div></div>';
    document.body.appendChild(m);
    document.getElementById('fxl-file').onchange = function () {
      var f = this.files && this.files[0]; if (!f) return;
      if (!window.XLSX) { (window.uiAlert || alert)('Excel library not loaded.'); return; }
      document.getElementById('fxl-msg').textContent = 'Reading ' + f.name + '…';
      f.arrayBuffer().then(function (buf) {
        var wb = XLSX.read(buf, { type: 'array', cellDates: true }), ws = wb.Sheets['Fuel log'] || wb.Sheets[wb.SheetNames[0]];
        var aoa = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' });
        var res = rowsToEntries(aoa);
        if (res.err) { document.getElementById('fxl-out').innerHTML = '<div class="empty" style="color:#b91c1c">' + esc(res.err) + '</div>'; document.getElementById('fxl-msg').textContent = ''; return; }
        window.__twFxl = res.list; drawPreview(res.list); document.getElementById('fxl-msg').textContent = f.name + ' — ' + res.list.length + ' line(s)';
      }).catch(function (e) { document.getElementById('fxl-msg').textContent = 'Could not read the file: ' + e.message; });
    };
  };
  function drawPreview(list) {
    var h = '<div style="max-height:52vh;overflow:auto"><table class="tbl" style="width:100%;font-size:12px"><thead><tr><th></th><th>Line</th><th>Date</th><th>Vessel</th><th>Work</th><th>M/E</th><th>D.G</th><th>Used (L)</th><th>Open → Close</th><th>Checks</th></tr></thead><tbody>'
      + list.map(function (E, i) {
        var bad = !E.date || !E.vid;
        return '<tr' + (E.dup ? ' style="opacity:.55"' : '') + '><td><input type="checkbox" data-i="' + i + '"' + (!bad && !E.dup ? ' checked' : '') + (bad ? ' disabled' : '') + '></td><td>' + E.line + '</td><td style="white-space:nowrap">' + (E.date ? fd(E.date) : '<b style="color:#b91c1c">?</b>') + '</td><td>' + esc(E.vid ? vn(E.vid) : E.vesselName) + '</td>'
          + '<td>' + esc([E.status, E.assisted].filter(Boolean).join(' — ')) + '</td><td>' + TWEngLog.hm(E.meMin) + '</td><td>' + TWEngLog.hm(E.dgMin) + '</td><td>' + (E.meCons + E.dgCons) + '</td>'
          + '<td style="white-space:nowrap">' + (E.open != null ? E.open : '?') + ' → ' + (E.close != null ? E.close : '?') + '</td>'
          + '<td>' + (E.dup ? '<span style="color:var(--t3)">already saved — skipped</span>' : E.warnings.length ? E.warnings.map(function (w) { return '<div style="color:#b45309">⚠ ' + esc(w) + '</div>'; }).join('') : '<span style="color:#15803d">✓</span>') + '</td></tr>';
      }).join('') + '</tbody></table></div><div style="font-size:12px;color:var(--t3);margin-top:6px">⚠ = please check (you can still save) · faded = already in TugWatch · lines without a date or a known vessel cannot be saved</div>';
    document.getElementById('fxl-out').innerHTML = list.length ? h : '<div class="empty">No lines found under the headings.</div>';
    document.getElementById('fxl-save').disabled = !list.length;
  }
  window.twFuelExcelSave = function () {
    var list = window.__twFxl || [], pick = [].map.call(document.querySelectorAll('#fxl-out input[data-i]:checked'), function (c) { return list[+c.getAttribute('data-i')]; });
    if (!pick.length) { (window.uiAlert || alert)('Tick at least one line.'); return; }
    pick.forEach(function (E) { E.src = 'excel'; });
    var n = TWEngLog.save(pick);
    /* RPM counters are not part of the daily-log trip: add them */
    pick.forEach(function (E) {
      if (E.prpm == null && E.srpm == null) return;
      var e = DB.hsd[E.date + '_' + E.vid], t = e && trips(e); if (!t || !t.length) return;
      var tt = t[t.length - 1]; tt.me = tt.me || {}; if (E.prpm != null) tt.me.prpm = E.prpm; if (E.srpm != null) tt.me.srpm = E.srpm;
    });
    try { saveDB(); } catch (e) {}
    try { audit('Fuel log Excel upload: ' + n + ' line(s)', 'var(--warn)'); } catch (e) {}
    document.getElementById('tw-fxl').remove(); toast(n + ' line(s) saved ✓', 'var(--ok)'); try { renderHSD(); } catch (e) {}
  };
  /* button on HSD / Fuel */
  TWUI.ensure('fuel-excel-btn', function () {
    var hdr = document.querySelector('#p-fuel .page-hdr > div:last-child'); if (!hdr || document.getElementById('tw-fxl-btn')) return;
    var b = document.createElement('button'); b.id = 'tw-fxl-btn'; b.className = 'btn btn-outline btn-sm'; b.textContent = '📊 Excel bulk entry'; b.onclick = window.twFuelExcelBulk;
    hdr.appendChild(b);
  });

  /* ───────────── 5. Swachh Sagar reminders ───────────── */
  function ssCfg() { var c = (DB.masterConfig && DB.masterConfig.swachh) || {}; return { on: c.on == null ? true : c.on, dueDay: c.dueDay || 10, skip: c.skip || {}, since: c.since, chosen: !!c.chosen, vessels: c.vessels || null }; }
  /* only vessels ticked in ⚙ — Swachh Sagar does not apply to every vessel. Until someone chooses, one reminder asks to choose. */
  function ssOn(c, vid) { if (c.vessels) return !!c.vessels[vid]; if (c.chosen) return !c.skip[vid]; return false; }
  function ssDone() { DB.swachhSagar = DB.swachhSagar || {}; return DB.swachhSagar; }
  var SS_TYPES = { fuel: ['⛽', 'Fuel consumption data'], sup: ['🧴', 'Single-use plastic data'] };
  function prevYm(d) { var y = +d.slice(0, 4), m = +d.slice(5, 7) - 1; if (m < 1) { m = 12; y--; } return y + '-' + pad(m); }
  function ymName(ym) { return MON[+ym.slice(5) - 1] + ' ' + ym.slice(0, 4); }
  window.twSwachhItems = function () {
    var c = ssCfg(); if (!c.on) return [];
    var t0 = todayS(), out = [], done = ssDone();
    if (!c.vessels && !c.chosen) return [{ key: 'swachh|choose|' + t0.slice(0, 7), kind: 'Swachh Sagar', icon: '🌊', who: 'Swachh Sagar', date: t0, page: 'fuel', ss: { choose: 1 },
      what: 'Swachh Sagar — choose which vessels have to report (not every vessel does)', note: 'Tap ⚙ and tick only the vessels registered on swachhsagar.irclass.net' }];
    var months = [prevYm(t0)]; var p2 = prevYm(months[0] + '-01'); if (c.since && p2 >= c.since) months.unshift(p2);
    months.forEach(function (ym) {
      var nxt = +ym.slice(5) === 12 ? (+ym.slice(0, 4) + 1) + '-01' : ym.slice(0, 4) + '-' + pad(+ym.slice(5) + 1), due = nxt + '-' + pad(Math.min(28, c.dueDay));
      vs().forEach(function (v) {
        if (!ssOn(c, v.id)) return;
        Object.keys(SS_TYPES).forEach(function (ty) {
          var key = 'swachh|' + v.id + '|' + ym + '|' + ty, rec = done[v.id + '_' + ym + '_' + ty];
          if (rec) return;
          out.push({ key: key, kind: 'Swachh Sagar', icon: SS_TYPES[ty][0], who: v.name, vid: v.id, date: due, page: 'fuel', ss: { vid: v.id, ym: ym, ty: ty },
            what: 'Swachh Sagar — upload ' + SS_TYPES[ty][1] + ' for ' + ymName(ym), note: 'DGS portal swachhsagar.irclass.net · due ' + fd(due) });
        });
      });
    });
    return out;
  };
  window.twSwachhMark = function (vid, ym, ty) {
    var ref = prompt('Mark as uploaded to Swachh Sagar.\n\n' + vn(vid) + ' — ' + SS_TYPES[ty][1] + ' — ' + ymName(ym) + '\n\nReference / note (optional):', '');
    if (ref === null) return;
    ssDone()[vid + '_' + ym + '_' + ty] = { by: window.CU ? CU.name : '', at: new Date().toISOString(), ref: ref };
    try { saveDB(); } catch (e) {} toast('Marked as uploaded ✓', 'var(--ok)');
    try { renderAlertsCentre(); } catch (e) {} try { updateBadges(); } catch (e) {}
  };
  window.twSwachhFigures = function (vid, ym) {
    var last = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5), 0)).getUTCDate();
    if (typeof twFuelRange === 'function') twFuelRange({ vid: vid, type: 'custom', from: ym + '-01', to: ym + '-' + pad(last) });
  };
  window.twSwachhSettings = function () {
    var c = ssCfg(), old = document.getElementById('tw-ssset'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'tw-ssset'; m.className = 'overlay on'; m.style.zIndex = 10070;
    m.innerHTML = '<div class="modal" style="max-width:520px"><div class="modal-title">⚙ Swachh Sagar reminders</div><div class="modal-sub">Every month, fuel consumption data and single-use plastic data of the month before are uploaded on the DGS Swachh Sagar portal. TugWatch reminds you until each one is marked ✅ Uploaded.</div>'
      + '<label style="display:flex;gap:8px;align-items:center;margin:8px 0"><input type="checkbox" id="ss-on"' + (c.on ? ' checked' : '') + '> Remind me</label>'
      + '<div class="fg"><label class="fl">Due by day of the next month</label><input class="fi" id="ss-day" type="number" min="1" max="28" value="' + c.dueDay + '" style="width:100px"></div>'
      + '<div class="fg"><label class="fl">Vessels to remind for</label>' + vs().map(function (v) { return '<label style="display:flex;gap:8px;align-items:center;margin:4px 0"><input type="checkbox" class="ss-v" data-v="' + esc(v.id) + '"' + (ssOn(c, v.id) ? ' checked' : '') + '> ' + esc(v.name) + '</label>'; }).join('') + '</div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-ssset\').remove()">Cancel</button><button class="btn btn-primary" onclick="twSwachhSave()">Save</button></div></div>';
    document.body.appendChild(m);
  };
  window.twSwachhSave = function () {
    DB.masterConfig = DB.masterConfig || {}; var c = DB.masterConfig.swachh = Object.assign({}, DB.masterConfig.swachh || {});
    c.on = document.getElementById('ss-on').checked; c.dueDay = Math.max(1, Math.min(28, +document.getElementById('ss-day').value || 10));
    c.vessels = {}; document.querySelectorAll('#tw-ssset .ss-v').forEach(function (x) { c.vessels[x.getAttribute('data-v')] = x.checked; });
    c.chosen = true; delete c.skip;
    if (!c.since) c.since = prevYm(todayS());
    try { if (typeof syncCollectionToCloud === 'function') syncCollectionToCloud('masterConfig'); } catch (e) {}
    try { saveDB(); } catch (e) {} document.getElementById('tw-ssset').remove(); toast('Saved'); try { renderAlertsCentre(); } catch (e) {}
  };
  if (typeof TW_AL_KINDS !== 'undefined') TW_AL_KINDS['Swachh Sagar'] = '🌊';
  if (typeof twAlertItems === 'function') {
    var oA = twAlertItems;
    twAlertItems = window.twAlertItems = function () {
      var list = oA.apply(this, arguments), seen = {}; list.forEach(function (i) { seen[i.key] = 1; });
      try {
        twSwachhItems().forEach(function (it) {
          if (seen[it.key]) return;
          it.days = typeof twAlDays === 'function' ? twAlDays(it.date) : null;
          it.sev = it.days == null ? 'soon' : it.days < 0 ? 'overdue' : it.days <= 7 ? 'urgent' : 'soon';
          it.ack = typeof twAlAckOf === 'function' ? twAlAckOf(it.key) : null; list.push(it);
        });
      } catch (e) { console.warn('swachh', e); }
      var rank = { overdue: 0, urgent: 1, pending: 2, soon: 3, later: 4, done: 5 };
      return list.sort(function (a, b) { return (rank[a.sev] - rank[b.sev]) || ((a.days == null ? 999 : a.days) - (b.days == null ? 999 : b.days)); });
    };
    try { eval('twAlertItems = window.twAlertItems'); } catch (e) {}
  }
  if (typeof twAlRow === 'function') {
    var oRow = twAlRow;
    twAlRow = window.twAlRow = function (it) {
      var h = oRow.apply(this, arguments); if (!it || !it.ss) return h;
      var s = it.ss;
      if (s.choose) return h.replace('<div class="tal-act">', '<div class="tal-act"><button class="btn btn-primary btn-sm" onclick="twSwachhSettings()">⚙ Choose vessels</button>').replace(/<button class="btn btn-outline btn-sm" onclick="go\('fuel'\)">Open<\/button>/, '');
      var btns = '<button class="btn btn-primary btn-sm" onclick="twSwachhMark(\'' + s.vid + '\',\'' + s.ym + '\',\'' + s.ty + '\')">✅ Uploaded</button>'
        + (s.ty === 'fuel' ? '<button class="btn btn-outline btn-sm" onclick="twSwachhFigures(\'' + s.vid + '\',\'' + s.ym + '\')">📊 Month figures</button>' : '')
        + '<button class="btn btn-ghost btn-sm" title="Swachh Sagar settings" onclick="twSwachhSettings()">⚙</button>';
      return h.replace('<div class="tal-act">', '<div class="tal-act">' + btns).replace(/<button class="btn btn-outline btn-sm" onclick="go\('fuel'\)">Open<\/button>/, '');
    };
    try { eval('twAlRow = window.twAlRow'); } catch (e) {}
  }
})();
