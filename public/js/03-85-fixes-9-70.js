/* ═══════════════════════════════════════════════════════════════════════
   9.70 — fixes
   1. Excel / export for staff follows their access ("Can they download
      Excel / export data?"). Before, staff could never export.
   2. Alerts: "Open" / "Open the log" go to the exact record — fuel alerts
      open that vessel's day in the log editor; others scroll to and flash
      the record.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }

  /* ───────────── 1. export rights ───────────── */
  if (typeof canExportData === 'function') {
    var oC = canExportData;
    canExportData = window.canExportData = function () {
      if (!window.CU) return false;
      if (CU.role === 'master') return true;
      var a = null; try { a = twAccOf(CU.username); } catch (e) {}
      if (CU.role === 'staff') return !!(a && a.sens && a.sens.export !== false);
      if (a && a.sens && a.sens.export === false) return false;
      return oC.apply(this, arguments);
    };
  }

  /* ───────────── 2. alerts → the exact record ───────────── */
  function flash(el) {
    if (!el) return false;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    var o = el.style.outline, b = el.style.boxShadow;
    el.style.outline = '3px solid #f59e0b'; el.style.boxShadow = '0 0 0 6px rgba(245,158,11,.25)';
    setTimeout(function () { el.style.outline = o; el.style.boxShadow = b; }, 3500);
    return true;
  }
  window.twFuelGoDay = function (vid, date) {
    try { go('fuel'); } catch (e) {}
    var key = date + '_' + vid, n = 0;
    (function wait() {
      var pg = $i('p-fuel');
      if ((!pg || !pg.classList.contains('on')) && n++ < 20) return setTimeout(wait, 150);
      var d = $i('hsd-date'); if (d && d.value !== date) { d.value = date; d.dispatchEvent(new Event('change', { bubbles: true })); try { renderHSD(); } catch (e) {} }
      setTimeout(function () {
        var day = (DB.hsd || {})[key];
        if (!day || !(day.trips || []).length) { if (typeof twEngForm === 'function') twEngForm({ date: date, vid: vid }); return; }
        var card = document.querySelector('#p-fuel [onclick*="twHsdEdit(\'' + key + '\'"]');
        flash(card && (card.closest('.data-card,.card,.hsd-card,div[class*="card"]') || card));
        var ti = Math.max(0, day.trips.length - 1);
        if (typeof twHsdEdit === 'function') twHsdEdit(key, ti);
      }, 300);
    })();
  };
  window.twAlOpenRec = function (page, id) {
    try { go(page); } catch (e) {}
    var n = 0;
    (function find() {
      var pg = $i('p-' + page);
      var el = pg && (pg.querySelector('[data-id="' + id + '"]') || pg.querySelector('[onclick*="\'' + id + '\'"]'));
      if (el) { flash(el.closest('tr,.data-card,.card,.crew-card,.vessel-card,div[class*="card"]') || el); return; }
      if (n++ < 15) setTimeout(find, 200);
    })();
  };
  if (typeof twAlRow === 'function') {
    var oRow = twAlRow;
    twAlRow = window.twAlRow = function (it) {
      var h = oRow.apply(this, arguments);
      try {
        var to = null;
        if (it && it.fc && it.fc.vid && it.fc.date) to = "twFuelGoDay('" + it.fc.vid + "','" + it.fc.date + "')";
        else if (it && it.rec && it.rec.id && it.page && it.kind !== 'Missing document') to = "twAlOpenRec('" + it.page + "','" + String(it.rec.id).replace(/'/g, '') + "')";
        if (to) h = h.replace(/<button class="btn btn-outline btn-sm" onclick="[^"]*">Open<\/button>/, '<button class="btn btn-outline btn-sm" onclick="' + to + '">Open</button>');
      } catch (e) {}
      return h;
    };
  }
})();

/* 3. Official letter: no fixed seal (the print bar adds stamp & signature in the
   signatory space), signatory on two lines, bank numbers only if chosen.
   Pictures that are PDFs (stamp / letterhead) show as pictures on screen too. */
(function () {
  'use strict';
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  if (typeof generateCompanyLetterheadFooter === 'function') {
    var oF = generateCompanyLetterheadFooter;
    var wF = function (co) {
      var h = oF.apply(this, arguments); var c = co || (typeof getActiveOrFirstCompany === 'function' ? getActiveOrFirstCompany() : null) || {};
      if (!c.lhShowBank && h) h = h.replace(/<strong>Bank (Details|Accounts):<\/strong>[\s\S]*?(?=\s*<\/div>)/, '');
      return h;
    };
    generateCompanyLetterheadFooter = window.generateCompanyLetterheadFooter = wF;
  }
  if (typeof renderOfficialLetterPreview === 'function') {
    var oL = renderOfficialLetterPreview;
    renderOfficialLetterPreview = window.renderOfficialLetterPreview = function () {
      var r = oL.apply(this, arguments);
      try {
        var box = document.getElementById('pol-preview-container'); if (!box) return r;
        var co = (DB.companies || []).filter(function (c) { return c && c.id === (document.getElementById('pol-company') || {}).value; })[0] || getActiveOrFirstCompany() || {};
        var seal = [].filter.call(box.querySelectorAll('div'), function (d) { return /^\s*Official Company Seal\s*$/.test(d.textContent || ''); })[0];
        var row = seal && seal.parentNode && seal.parentNode.parentNode;
        if (row) {
          seal.parentNode.remove();
          var sigBox = row.lastElementChild; if (sigBox) {
            row.style.justifyContent = 'flex-end';
            var line = sigBox.firstElementChild; if (line) { line.className = 'tw-sign-slot'; line.style.height = '90px'; }
            var t = sigBox.lastElementChild, raw = (document.getElementById('pol-signatory') || {}).value || ('For ' + (co.name || ''));
            var pre = 'for ' + String(co.name || '').toLowerCase(), l1 = raw, l2 = '';
            if (raw.toLowerCase().indexOf(pre) === 0 && raw.length > pre.length) { l1 = raw.slice(0, pre.length); l2 = raw.slice(pre.length).replace(/^[\s,\-–]+/, ''); }
            if (t) t.innerHTML = E(l1).replace(/\n/g, '<br>') + (l2 ? '<br><span style="font-weight:600">' + E(l2).replace(/\n/g, '<br>') + '</span>' : '');
            sigBox.style.width = '260px';
          }
        }
      } catch (e) { console.warn('official letter', e); }
      return r;
    };
  }
  /* <img> pointing at a PDF (stamp / letterhead uploaded as PDF) → show page 1 as a picture */
  setInterval(function () {
    if (typeof twImgOf !== 'function') return;
    [].forEach.call(document.images, function (im) {
      var s = im.getAttribute('src') || ''; if (!s || im.__twPdf === s) return;
      if (!/^data:application\/pdf|\.pdf(\?|#|$)|%2Epdf\?/i.test(s)) return;
      var p = twImgOf(s); if (p) { im.__twPdf = p; im.src = p; }
    });
  }, 1500);
})();
