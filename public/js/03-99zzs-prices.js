/* ═══════════════════════════════════════════════════════════════════════
   💰 Item price memory (9.99.53)
   Anyone can enter a rate. Every saved rate is remembered — nothing new is
   stored: the memory is read from past material entries (rate, or cost ÷ qty)
   and the Stores item cost.
   Next time the same item is entered:
     1. the last rate from the SAME supplier, else
     2. the last rate for that item from ANY supplier
   is filled in, with a small note "last ₹X · SUPPLIER · date".
   A rate the user typed is never overwritten.
   Used in: 📦 Material provided form, and "Provide" against material requests
   (cost there = rate × qty, filled in; a price is required when giving).
   Master can turn "rate required" off with the tickbox in the form (DB.masterConfig.priceRequired).
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function n(x) { var v = parseFloat(x); return isNaN(v) ? 0 : v; }
  function K(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim(); }
  function nf(x) { return (Math.round(n(x) * 100) / 100).toLocaleString('en-IN'); }
  function fd(s) { try { return typeof fmtDate === 'function' ? fmtDate(s) : s; } catch (e) { return s; } }
  var IDX = null, REV = -1;
  function build() {
    if (IDX && REV === (window.__twDataRev || 0)) return IDX;
    IDX = { item: {}, sup: {} }; REV = window.__twDataRev || 0;
    function put(item, sup, rate, date) {
      if (!(rate > 0) || !item) return; var k = K(item), o = { rate: Math.round(rate * 100) / 100, sup: sup || '', date: String(date || '').slice(0, 10) };
      if (!IDX.item[k] || o.date >= IDX.item[k].date) IDX.item[k] = o;
      if (sup) { var ks = k + '|' + K(sup); if (!IDX.sup[ks] || o.date >= IDX.sup[ks].date) IDX.sup[ks] = o; }
    }
    ((window.DB && DB.spares) || []).forEach(function (s) { if (s && n(s.cost) > 0) put(s.name, s.supplier, n(s.cost), '0000'); });
    ((window.DB && DB.materials) || []).forEach(function (m) { if (!m) return; var r = n(m.rate) || (n(m.cost) > 0 && n(m.qty) > 0 ? n(m.cost) / n(m.qty) : 0); put(m.item, m.supplier, r, m.date); });
    return IDX;
  }
  /* last known rate for an item: same supplier first, then any supplier */
  window.twPriceOf = function (item, sup) {
    var I = build(), k = K(item); if (!k) return null;
    var a = sup && I.sup[k + '|' + K(sup)]; if (a) return { rate: a.rate, sup: a.sup, date: a.date, same: true };
    var b = I.item[k]; return b ? { rate: b.rate, sup: b.sup, date: b.date, same: false } : null;
  };
  function note(p) { return p ? 'last ₹' + nf(p.rate) + (p.sup ? ' · ' + p.sup : '') + (p.date && p.date !== '0000' ? ' · ' + fd(p.date) : '') : ''; }

  /* ── 📦 Material provided form ── */
  function fillRow(tr) {
    var it = tr.querySelector('.twmf-item'), r = tr.querySelector('.twmf-rate'); if (!it || !r) return;
    var sup = ($i('twmf-supplier') || {}).value || '', p = twPriceOf(it.value, sup), pm = tr.querySelector('.twmf-pm');
    if (pm) pm.textContent = note(p);
    if (!p || r.dataset.mine) return;
    if (!r.value || r.dataset.auto) { r.value = p.rate; r.dataset.auto = 1; r.style.background = 'rgba(34,197,94,.08)'; try { twMF.calc(r); } catch (e) {} }
  }
  function hookForm() {
    var w = $i('twmf'); if (!w || w.__twPm) return; w.__twPm = 1;
    w.addEventListener('input', function (e) {
      var t = e.target; if (!t.classList) return;
      if (t.classList.contains('twmf-rate')) { t.dataset.mine = 1; delete t.dataset.auto; t.style.background = ''; }
      if (t.classList.contains('twmf-qty')) { var r = t.closest('tr').querySelector('.twmf-rate'); if (r && r.value) try { twMF.calc(r); } catch (er) {} }
    }, true);
    w.addEventListener('change', function (e) {
      var t = e.target; if (!t.classList) return;
      if (t.classList.contains('twmf-item')) fillRow(t.closest('tr'));
      if (t.id === 'twmf-supplier') w.querySelectorAll('#twmf-rows tr').forEach(fillRow);
    }, true);
    w.querySelectorAll('#twmf-rows tr').forEach(fillRow);
    if (window.CU && CU.role === 'master') {
      var rem = $i('twmf-remember'); if (rem && !$i('twmf-preq')) { var lb = document.createElement('label'); lb.style.cssText = 'font-size:12.5px;display:flex;gap:6px;align-items:center'; lb.innerHTML = '<input type="checkbox" id="twmf-preq"' + (DB.masterConfig && DB.masterConfig.priceRequired === false ? '' : ' checked') + '>💰 Rate required (everyone)'; rem.parentNode.insertAdjacentElement('afterend', lb);
        $i('twmf-preq').onchange = function () { DB.masterConfig = DB.masterConfig || {}; DB.masterConfig.priceRequired = this.checked; try { saveDB(); toast(this.checked ? 'Rate is now required' : 'Rate is now optional', 'var(--ok)'); } catch (e) {} }; }
    }
  }
  try { new MutationObserver(function () { if ($i('twmf') && !$i('twmf').__twPm) hookForm(); }).observe(document.body, { childList: true }); } catch (e) {}

  /* ── Provide against material requests ── */
  function fillMP(card) {
    if (!card) return; var sup = (card.querySelector('.tw-mp-s') || {}).value || '';
    card.querySelectorAll('tr[data-id]').forEach(function (tr) {
      var c = tr.querySelector('.tw-mp-c'); if (!c || c.disabled) return;
      var r = ((window.DB && DB.requests) || []).filter(function (x) { return x && x.id === tr.getAttribute('data-id'); })[0];
      var item = r ? r.item : ((tr.querySelector('b') || {}).textContent), p = twPriceOf(item, sup), q = n((tr.querySelector('.tw-mp-q') || {}).value);
      c.placeholder = p ? '₹' + nf(p.rate) + '/unit' : '₹ total *'; c.title = p ? note(p) : 'Total cost — required';
      if (p && q && (!c.value || c.dataset.auto) && !c.dataset.mine) { c.value = Math.round(p.rate * q * 100) / 100; c.dataset.auto = 1; c.style.background = 'rgba(34,197,94,.08)'; }
    });
  }
  document.addEventListener('input', function (e) {
    var t = e.target; if (!t.classList) return;
    if (t.classList.contains('tw-mp-c')) { t.dataset.mine = 1; delete t.dataset.auto; t.style.background = ''; }
    if (t.classList.contains('tw-mp-q')) fillMP(t.closest('.tw-mpb'));
  }, true);
  document.addEventListener('change', function (e) { var t = e.target; if (t.classList && t.classList.contains('tw-mp-s')) fillMP(t.closest('.tw-mpb')); }, true);
  document.addEventListener('focusin', function (e) { var t = e.target; if (t.classList && t.classList.contains('tw-mp-c') && !t.closest('.tw-mpb').__twPm) { t.closest('.tw-mpb').__twPm = 1; fillMP(t.closest('.tw-mpb')); } }, true);
  try { TWUI.ensure('mp-prices', function () { document.querySelectorAll('.tw-mpb').forEach(function (c) { if (!c.__twPm0) { c.__twPm0 = 1; fillMP(c); } }); }); } catch (e) {}

  var t0 = setInterval(function () {
    if (typeof window.twMPSave !== 'function' || window.twMPSave.__twPr) return; clearInterval(t0);
    var orig = window.twMPSave;
    window.twMPSave = function (btn) {
      if (!(window.DB && DB.masterConfig && DB.masterConfig.priceRequired === false)) {
        var card = btn && btn.closest('.tw-mpb'), miss = [];
        if (card) card.querySelectorAll('tr[data-id]').forEach(function (tr) {
          var res = (tr.querySelector('.tw-mp-r') || {}).value, c = tr.querySelector('.tw-mp-c');
          if ((res === 'give' || res === 'part') && c && !c.disabled && !(n(c.value) > 0)) miss.push(((tr.querySelector('b') || {}).textContent || '').trim().slice(0, 50));
        });
        if (miss.length) { uiAlert('Enter the cost for:\n• ' + miss.join('\n• ') + '\n\nThe rate is remembered and filled in next time.'); return; }
      }
      return orig.apply(this, arguments);
    };
    window.twMPSave.__twPr = 1;
  }, 400);
  setTimeout(function () { clearInterval(t0); }, 30000);
})();
