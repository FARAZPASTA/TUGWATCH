/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.27.0 — survey window before expiry, grace period after expiry,
   and annual endorsement windows, set per certificate
   ═══════════════════════════════════════════════════════════════════════ */
var TW_WIN_PRESETS = {
  none: { t: 'No window', b: 0, a: 0, annual: false },
  class: { t: 'Class / statutory — 3 months before & 3 months after', b: 90, a: 90, annual: false },
  annual: { t: 'Annual endorsement — 3 months either side of each anniversary', b: 90, a: 90, annual: true },
  ins: { t: 'Insurance / licence — renew 30 days before, no grace', b: 30, a: 0, annual: false },
  custom: { t: 'Custom…', b: null, a: null, annual: null }
};
function twWinPresetOf(c) {
  var b = +c.winBefore || 0, a = +c.winAfter || 0, an = !!c.annual;
  for (var k in TW_WIN_PRESETS) { var p = TW_WIN_PRESETS[k]; if (p.b === b && p.a === a && p.annual === an) return k; }
  return 'custom';
}
function twAddDays(iso, n) { var d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
function twDaysTo(iso) { var t = new Date(today() + 'T00:00:00'), d = new Date(String(iso).slice(0, 10) + 'T00:00:00'); return Math.round((d - t) / 864e5); }

/* where a certificate stands, taking its window into account */
function twCertWindow(c) {
  if (!c || !c.expiry) return null;
  var B = +c.winBefore || 0, A = +c.winAfter || 0, days = twDaysTo(c.expiry), out = { days: days, B: B, A: A };
  if (days < 0 && A && -days <= A) { out.state = 'grace'; out.left = A + days; out.until = twAddDays(c.expiry, A); out.text = 'In grace period · ' + out.left + ' day(s) left (until ' + fmtDate(out.until) + ')'; }
  else if (days < 0) { out.state = 'expired'; out.text = A ? 'Expired · grace ended ' + fmtDate(twAddDays(c.expiry, A)) : 'Expired ' + (-days) + ' day(s) ago'; }
  else if (B && days <= B) { out.state = 'window'; out.text = 'Survey window open · ' + days + ' day(s) to expiry' + (A ? ' (+' + A + ' days grace)' : ''); }
  else { out.state = 'valid'; out.text = B ? 'Valid · window opens ' + fmtDate(twAddDays(c.expiry, -B)) : 'Valid'; }
  /* annual endorsement: the next anniversary not yet endorsed */
  if (c.annual && c.issue) {
    var done = {}; (c.endorsements || []).forEach(function (e) { if (e && e.year) done[+e.year] = 1; });
    for (var y = 1; y < 50; y++) {
      var an = new Date(c.issue + 'T00:00:00'); an.setFullYear(an.getFullYear() + y); var a = an.toISOString().slice(0, 10);
      if (a >= c.expiry) break;
      if (done[y]) continue;
      var dd = twDaysTo(a);
      if (dd < -(A || 90)) continue;              /* long past and never recorded — done before TugWatch */
      out.endorse = { year: y, date: a, days: dd, open: dd <= (B || 90) && dd >= -(A || 90), late: dd < -(A || 90) };
      out.endorse.text = dd < 0 ? 'Annual endorsement ' + y + ' window OPEN · anniversary was ' + fmtDate(a) + ' · closes ' + fmtDate(twAddDays(a, A || 90))
        : (dd <= (B || 90) ? 'Annual endorsement ' + y + ' window OPEN · anniversary ' + fmtDate(a) : 'Next annual endorsement ' + fmtDate(a) + ' (window ' + fmtDate(twAddDays(a, -(B || 90))) + ' – ' + fmtDate(twAddDays(a, A || 90)) + ')');
      break;
    }
  }
  return out;
}
window.twCertWindow = twCertWindow;
function twWinChip(w) {
  if (!w) return '';
  var col = { grace: ['#ffedd5', '#9a3412', '⏳ Grace'], expired: ['#fee2e2', '#991b1b', 'Expired'], window: ['#fef3c7', '#92400e', '🪟 Window open'], valid: ['#dcfce7', '#166534', 'Valid'] }[w.state];
  var h = '<span class="chip" title="' + twEsc(w.text) + '" style="background:' + col[0] + ';color:' + col[1] + ';font-weight:700;white-space:nowrap">' + col[2] + (w.state === 'grace' ? ' ' + w.left + 'd' : w.state === 'window' ? ' ' + w.days + 'd' : '') + '</span>';
  if (w.endorse && (w.endorse.open || w.endorse.days < 0)) h += '<div style="font-size:10px;font-weight:700;color:' + (w.endorse.days < -60 ? '#b91c1c' : '#92400e') + ';margin-top:3px;white-space:normal;max-width:180px">📝 ' + twEsc(w.endorse.text) + '</div>';
  return h;
}

/* the settings box, used in Edit certificate and in the upload form */
function twWinFieldsHtml(c) {
  c = c || {}; var k = twWinPresetOf(c);
  return '<div class="tw-win" style="border:1px dashed var(--b2);border-radius:10px;padding:10px;margin:8px 0">'
    + '<div style="font-weight:800;font-size:12px;margin-bottom:6px">🪟 Survey window &amp; grace period</div>'
    + '<select class="fi" id="tw-win-p" onchange="twWinPick(this.value)">' + Object.keys(TW_WIN_PRESETS).map(function (p) { return '<option value="' + p + '"' + (p === k ? ' selected' : '') + '>' + TW_WIN_PRESETS[p].t + '</option>'; }).join('') + '</select>'
    + '<div id="tw-win-c" style="display:' + (k === 'custom' ? 'grid' : 'none') + ';grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">'
    + '<div class="fg" style="margin:0"><label class="fl">Window opens (days before expiry)</label><input class="fi" id="tw-win-b" type="number" min="0" value="' + (+c.winBefore || 0) + '"></div>'
    + '<div class="fg" style="margin:0"><label class="fl">Grace after expiry (days)</label><input class="fi" id="tw-win-a" type="number" min="0" value="' + (+c.winAfter || 0) + '"></div>'
    + '<label style="grid-column:1/-1;font-size:12px;display:flex;gap:6px;align-items:center"><input type="checkbox" id="tw-win-an"' + (c.annual ? ' checked' : '') + '> Annual endorsement on each anniversary (same window)</label></div>'
    + '<div style="font-size:11px;color:var(--t3);margin-top:6px">Alerts start when the window opens; after expiry it shows “In grace” (not Expired) until the grace period ends.</div></div>';
}
function twWinPick(k) { var c = document.getElementById('tw-win-c'); if (c) c.style.display = k === 'custom' ? 'grid' : 'none'; }
function twWinRead() {
  var p = document.getElementById('tw-win-p'); if (!p) return null;
  var k = p.value, P = TW_WIN_PRESETS[k];
  if (k !== 'custom') return { winBefore: P.b, winAfter: P.a, annual: P.annual };
  return { winBefore: Math.max(0, +document.getElementById('tw-win-b').value || 0), winAfter: Math.max(0, +document.getElementById('tw-win-a').value || 0), annual: document.getElementById('tw-win-an').checked };
}
/* a sensible first guess from the name */
function twWinGuess(name, folder) {
  var n = String(name || '').toUpperCase();
  if (folder === 'insurance' || folder === 'pi' || /INSURANCE|P&I|POLICY|COVER/.test(n)) return 'ins';
  if (/SURVEY|LOAD\s*LINE|IOPP|SAFETY CONSTRUCTION|CLASS/.test(n)) return 'annual';
  return 'none';
}
Object.assign(window, { twWinPick: twWinPick, twWinRead: twWinRead, twWinFieldsHtml: twWinFieldsHtml, twWinChip: twWinChip });

/* Edit certificate: add the box, and save it */
(function () {
  var oe = openEdit;
  openEdit = window.openEdit = function (module, idx) {
    var r = oe.apply(this, arguments);
    try {
      if (module !== 'cert') return r;
      var c = DB.certs[idx]; var body = document.getElementById('edit-body'); if (!c || !body || body.querySelector('.tw-win')) return r;
      var exp = document.getElementById('ed-expiry'), host = exp && exp.closest('.fr2') || body.lastElementChild;
      host.insertAdjacentHTML('afterend', twWinFieldsHtml(c.winBefore == null && c.annual == null ? Object.assign({}, c, { winBefore: TW_WIN_PRESETS[twWinGuess(c.name, c.folder)].b, winAfter: TW_WIN_PRESETS[twWinGuess(c.name, c.folder)].a, annual: TW_WIN_PRESETS[twWinGuess(c.name, c.folder)].annual }) : c));
    } catch (e) { console.warn(e); }
    return r;
  };
  var os = saveEdit;
  saveEdit = window.saveEdit = function () {
    try {
      var ctx = typeof editCtx !== 'undefined' ? editCtx : null, w = twWinRead();
      if (ctx && ctx.module === 'cert' && w && DB.certs[ctx.idx]) Object.assign(DB.certs[ctx.idx], w);
    } catch (e) {}
    return os.apply(this, arguments);
  };
})();

/* upload form (certificate folders): add the box, then copy the choice onto the new certificate(s) */
(function () {
  if (typeof twCertDetailsDlg !== 'function') return;
  var od = twCertDetailsDlg;
  twCertDetailsDlg = window.twCertDetailsDlg = function (vid, cat, files) {
    var r = od.apply(this, arguments);
    try {
      var m = document.getElementById('tw-cd'); if (!m) return r;
      var anchor = m.querySelector('#tw-cd-noexp'); anchor = anchor && anchor.closest('label');
      if (anchor && !m.querySelector('.tw-win')) { var k = twWinGuess(files && files[0] && files[0].name, cat), P = TW_WIN_PRESETS[k]; anchor.insertAdjacentHTML('afterend', twWinFieldsHtml({ winBefore: P.b, winAfter: P.a, annual: P.annual })); }
      var go = m.querySelector('#tw-cd-go'), before = (DB.certs || []).map(function (c) { return c && c.id; });
      go.addEventListener('click', function () {
        var w = twWinRead(); if (!w) return;
        /* the certificates are created after the upload finishes */
        var tries = 0, t = setInterval(function () {
          var fresh = (DB.certs || []).filter(function (c) { return c && before.indexOf(c.id) < 0 && c.vessel === vid; });
          if (fresh.length || ++tries > 300) { clearInterval(t); fresh.forEach(function (c) { Object.assign(c, w); }); if (fresh.length) { saveDB(); try { renderCerts(); } catch (e) {} } }
        }, 1000);
      }, true);
    } catch (e) { console.warn(e); }
    return r;
  };
})();

/* Certificates page: status chip follows the window */
(function () {
  var o = renderCerts;
  renderCerts = window.renderCerts = function () {
    var r = o.apply(this, arguments);
    try {
      var byId = {}; (DB.certs || []).forEach(function (c) { if (c) byId[c.id] = c; });
      document.querySelectorAll('#cert-tbody tr').forEach(function (tr) {
        var cb = tr.querySelector('.tw-chk-row[data-col="certs"]'); if (!cb) return;
        var c = byId[cb.getAttribute('data-id')]; if (!c || !(c.winBefore || c.winAfter || c.annual)) return;
        var w = twCertWindow(c), cells = tr.children; if (!w || cells.length < 7) return;
        cells[6].innerHTML = twWinChip(w) + (w.endorse && !(w.endorse.open || w.endorse.days < 0) ? '<div style="font-size:10px;color:var(--t3);margin-top:3px">📝 next endorsement ' + fmtDate(w.endorse.date) + '</div>' : '');
        if (cells[4] && c.expiry && (c.winBefore || c.winAfter)) cells[4].innerHTML = fmtDate(c.expiry) + '<div style="font-size:10px;color:var(--t3)">window ' + fmtDate(twAddDays(c.expiry, -(+c.winBefore || 0))) + (c.winAfter ? ' – ' + fmtDate(twAddDays(c.expiry, +c.winAfter)) : '') + '</div>';
      });
    } catch (e) { console.warn(e); }
    return r;
  };
})();

/* Critical list: a certificate in its grace period counts as "due", not "expired" */
(function () {
  if (typeof twFolderStatus !== 'function') return;
  var o = twFolderStatus;
  twFolderStatus = window.twFolderStatus = function (v, cat) {
    var s = o.apply(this, arguments);
    if (s.s !== 'bad') return s;
    try {
      var grace = tvxItems(v.id, cat).map(function (it) { return it.s && it.s.kind === 'cert' ? it.s.c : null; }).filter(function (c) { var w = twCertWindow(c); return w && w.state === 'grace'; })[0];
      if (grace) return { s: 'soon', d: twCertWindow(grace).until, days: twCertWindow(grace).left, n: s.n };
    } catch (e) {}
    return s;
  };
})();

/* v9.27.0: certificates that never had a window chosen get a sensible one automatically
   (Survey / Class / Safety / Load Line / IOPP / Compliance → 3 months either side + annual endorsement;
   insurance → renew 30 days before, no grace; everything else → no window). Change any of them in Edit. */
function twWinAutoFill() {
  var n = 0;
  (DB.certs || []).forEach(function (c) {
    if (!c || !c.expiry || c.winBefore != null) return;
    var k = twWinGuess(c.name, c.folder), P = TW_WIN_PRESETS[k];
    c.winBefore = P.b; c.winAfter = P.a; c.annual = P.annual; c.winAuto = true; n++;
  });
  if (n) { saveDB(); try { if (document.querySelector('#p-certificates.on')) renderCerts(); } catch (e) {} }
  return n;
}
window.twWinAutoFill = twWinAutoFill;
twWinGuess = window.twWinGuess = function (name, folder) {
  var n = String(name || '').toUpperCase();
  if (folder === 'insurance' || folder === 'pi' || /INSURANCE|P&I|POLICY|COVER\b/.test(n)) return 'ins';
  if (/SURVEY|SERVEY|LOAD\s*LINE|IOPP|CLASS|SAFETY|COMPLIANCE|ISPP|SEWAGE/.test(n)) return 'annual';
  return 'none';
};
(function () {
  var run = function () { if (window.CU && /master|admin/.test(CU.role) && !document.querySelector('.overlay.on')) twWinAutoFill(); };
  setTimeout(run, 9000); setInterval(run, 60000);
})();
