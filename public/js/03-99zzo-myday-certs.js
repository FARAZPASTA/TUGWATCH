/* ═══════════════════════════════════════════════════════════════════════
   📜 My day → only the certificates that are due (9.99.51)
   The "certificates due in 15 days" tile opened the whole Certificates
   list. It now opens Certificates showing only those certificates, with a
   banner ("Showing 10 certificates due in 15 days — Show all"). Leaving
   the page or pressing Show all brings the full list back.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function N(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim(); }
  var F = null;   /* { items: [...], label } while the filter is on */

  function dueCerts() {
    var H = null; try { H = window.twDataHealthItems ? twDataHealthItems() : null; } catch (e) {}
    return H ? H.certs.filter(function (c) { return c.days <= 15; }) : [];
  }
  window.twCertsDue = function (items, label) {
    items = items || dueCerts();
    F = { items: items.map(function (i) { return { w: N(i.what).replace(/ EXPIRES?.*$| DUE .*$/, ''), v: N(i.who) }; }), label: label || (items.length + ' certificate' + (items.length === 1 ? '' : 's') + ' due in 15 days') };
    try { go('certificates'); } catch (e) {}
    [60, 300, 900].forEach(function (t) { setTimeout(apply, t); });
  };
  function clear() {
    F = null; var p = $i('p-certificates'); if (!p) return;
    p.querySelectorAll('tr[data-twcf]').forEach(function (r) { r.style.display = ''; r.removeAttribute('data-twcf'); });
    var b = $i('tw-cf-ban'); if (b) b.remove();
  }
  window.twCertsDueClear = clear;
  function apply() {
    var p = $i('p-certificates'); if (!F || !p) return;
    if (!p.classList.contains('on')) { clear(); return; }
    var shown = 0;
    p.querySelectorAll('tbody').forEach(function (tb) {
      try { if (tb.__lh && window.__twLL) __twLL.more(tb, 1e9); } catch (e) {}   /* bring in rows still waiting to be added */
      [].forEach.call(tb.rows, function (r) {
        if (r.classList.contains('tw-lh-more')) return;
        var t = ' ' + N([].map.call(r.cells, function (c) { return c.textContent; }).join(' ')) + ' ', ok = F.items.some(function (i) { return i.w && t.indexOf(' ' + i.w + ' ') >= 0 && (!i.v || t.indexOf(' ' + i.v + ' ') >= 0); });
        if (ok) { shown++; if (r.getAttribute('data-twcf')) { r.style.display = ''; r.removeAttribute('data-twcf'); } }
        else if (!r.getAttribute('data-twcf')) { r.setAttribute('data-twcf', '1'); r.style.display = 'none'; }
      });
    });
    var b = $i('tw-cf-ban');
    if (!b) { b = document.createElement('div'); b.id = 'tw-cf-ban'; var hd = p.querySelector('.page-hdr'); (hd ? hd.parentNode : p).insertBefore(b, hd ? hd.nextSibling : p.firstChild); }
    var h = '📜 Showing <b>' + shown + '</b> of ' + E(F.label) + (shown < F.items.length ? ' <small>(' + (F.items.length - shown) + ' are on other pages, e.g. endorsements or insurance)</small>' : '') + ' <button class="btn btn-ghost btn-sm" onclick="twCertsDueClear()">Show all certificates</button>';
    if (b.innerHTML !== h) b.innerHTML = h;
  }
  try { TWUI.ensure('certs-due-filter', function () { if (F) apply(); }); } catch (e) {}
  try { TWBus.on('page', function (p) { if (F && p !== 'certificates') clear(); }); } catch (e) {}

  /* the My day tile */
  try { TWUI.ensure('myday-cert-tile', function () {
    var md = $i('tw-myday'); if (!md) return;
    md.querySelectorAll('.tw-md-tile[onclick*="certificates"]').forEach(function (t) {
      if (t.__twCf || !/due/i.test(t.textContent)) return; t.__twCf = 1;
      t.removeAttribute('onclick'); t.addEventListener('click', function (e) { e.preventDefault(); twCertsDue(); });
    });
  }); } catch (e) {}

  var st = document.createElement('style');
  st.textContent = '#tw-cf-ban{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 10px;padding:9px 12px;border-radius:12px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-size:13px}#tw-cf-ban small{color:#b91c1c}[data-theme=dark] #tw-cf-ban{background:#3f1d1d;border-color:#7f1d1d;color:#fecaca}';
  document.head.appendChild(st);
})();
