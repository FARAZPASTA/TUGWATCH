/* ═══════════════════════════════════════════════════════════════════════
   9.99.10 — Emojis in category / type / purpose lists
   Every dropdown for a category, type, purpose, job, place or mode gets a
   matching emoji in front of each choice, so lists are quick to scan.
   Only long-supported emojis are added here (they show on older phones and on
   Windows too). The saved value never changes — only what you see.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  /* first match wins: more specific words first */
  var MAP = [
    [/anchor\s*handling|\bahts?\b/i, '⚓'], [/survey\s*boat/i, '🧭'], [/crew\s*(boat|transfer|change)|^crew\b/i, '👥'], [/pilot/i, '🧭'], [/dredg/i, '🏗'],
    [/supply|\bosv\b|psv/i, '📦'], [/tanker|oil\s*barge/i, '🛢'], [/barge|pontoon/i, '⛴'], [/launch|speed\s*boat|frp|fibre|fiber/i, '🚤'], [/work\s*boat|utility|multi.?cat/i, '🛥'],
    [/steel\s*boat/i, '🚢'], [/\btug|towage|tow\s*job|towing|\btow\b/i, '⛓'], [/vessel|ship/i, '🚢'],
    [/de-?mobil/i, '⬅️'], [/mobil/i, '➡️'], [/charter/i, '🤝'], [/de-?fender/i, '↩️'], [/fender/i, '⭕'], [/\bsts\b|ship\s*to\s*ship/i, '🔄'], [/un-?berth|unmoor|cast\s*off/i, '⛵'], [/berth|moor|jetty/i, '⚓'],
    [/shift/i, '↔️'], [/escort/i, '🛡'], [/salvage|rescue|emergency/i, '🆘'], [/bunker|fuel|diesel|hsd/i, '⛽'], [/water/i, '💧'], [/stores|provision|ration/i, '🍞'],
    [/dry\s*dock|drydock/i, '🏗'], [/repair|maint|breakdown|overhaul/i, '🔧'], [/survey|inspection|audit/i, '🔍'], [/stand\s*by|standby/i, '⏸'], [/waiting|wait\b|for orders/i, '⏳'],
    [/lay.?by|idle|lay.?up/i, '💤'], [/shelter|weather|cyclone/i, '🌧'], [/anchorage|at anchor/i, '⚓'], [/beached/i, '🏖'], [/\byard\b|shipyard/i, '🏭'], [/outer/i, '🌊'],
    [/train|rail/i, '🚆'], [/flight|air/i, '✈️'], [/\bbus\b/i, '🚌'], [/road|car|taxi/i, '🚗'],
    [/fire/i, '🔥'], [/abandon/i, '🚨'], [/man\s*overboard|mob\b/i, '🆘'], [/oil\s*spill|pollution/i, '🛢'], [/first\s*aid|medical/i, '🏥'],
    [/office|admin/i, '🏢'], [/vehicle|truck|trailer/i, '🚚'], [/other|misc/i, '📌']
  ];
  var LEAD = /^[\s]*(?:[\u2190-\u2BFF\u2600-\u27BF\uFE0F\u200D]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|\uD83E[\uDD00-\uDFFF])/;
  var IDS = /(^|[-_])(cat|category|categories|type|types|kind|purpose|pur|job|act|mode|at|ty|vtype|fact|stage|reason)$/i;
  function emo(t) { for (var i = 0; i < MAP.length; i++) if (MAP[i][0].test(t)) return MAP[i][1]; return ''; }
  function decorate(sel) {
    var sig = sel.options.length + '|' + (sel.options[sel.options.length - 1] || {}).text; if (sel.dataset.emo === sig) return;
    [].forEach.call(sel.options, function (o) {
      var t = o.text; if (!o.value && !o.hasAttribute('value') && !t.trim()) return;
      if (!o.value && o.hasAttribute('value')) return;          /* “— select —” style placeholders */
      if (LEAD.test(t) || /^[\s—–-]/.test(t)) return;
      var e = emo(t); if (!e) return;
      if (!o.hasAttribute('value')) o.setAttribute('value', o.value);   /* keep what is saved exactly the same */
      o.text = e + ' ' + t;
    });
    sel.dataset.emo = sel.options.length + '|' + (sel.options[sel.options.length - 1] || {}).text;
  }
  function scan() {
    [].forEach.call(document.querySelectorAll('select[id]'), function (s) { if (IDS.test(s.id) && !/period/i.test(s.id) && !s.closest('#tw-fv-pop')) decorate(s); });
  }
  setInterval(scan, 1200);
  document.addEventListener('focusin', function (e) { var s = e.target; if (s && s.tagName === 'SELECT' && s.id && IDS.test(s.id)) decorate(s); }, true);
  window.twEmojiFor = emo;

  /* Newer emojis (🪪 ID card, 🛟 ring buoy, 🪝 hook, 🩺, 🪟) look best where the phone or computer can draw
     them. On an older device that cannot (they would show as an empty box), they are swapped for an
     older look-alike — only on that device. */
  var NEW = { '🪪': '💳', '🛟': '⭕', '🪝': '⚓', '🩺': '🏥', '🪟': '🔲', '🪨': '⛰' };
  function drawable(ch) {
    try {
      var c = document.createElement('canvas'); c.width = c.height = 24; var x = c.getContext('2d'); if (!x) return true;
      x.textBaseline = 'top'; x.font = '20px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.fillText(ch, 0, 0);
      var d = x.getImageData(0, 0, 24, 24).data;
      for (var i = 0; i < d.length; i += 4) if (d[i + 3] > 0 && (Math.abs(d[i] - d[i + 1]) > 18 || Math.abs(d[i + 1] - d[i + 2]) > 18)) return true;   /* colour = a real emoji */
      return false;
    } catch (e) { return true; }
  }
  var BAD = Object.keys(NEW).filter(function (ch) { return !drawable(ch); });
  window.__twEmojiFallback = BAD.slice();
  if (BAD.length) {
    var RX = new RegExp(BAD.join('|'), 'g'), fix = function (t) { return t.replace(RX, function (m) { return NEW[m]; }); };
    var sweep = function (root) {
      var w = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT, null), n;
      while ((n = w.nextNode())) if (RX.test(n.nodeValue)) { RX.lastIndex = 0; n.nodeValue = fix(n.nodeValue); }
      [].forEach.call((root || document.body).querySelectorAll('[title],[placeholder]'), function (e) { ['title', 'placeholder'].forEach(function (a) { var v = e.getAttribute(a); if (v && RX.test(v)) { RX.lastIndex = 0; e.setAttribute(a, fix(v)); } }); });
      RX.lastIndex = 0;
    };
    var busy = false;
    new MutationObserver(function () { if (busy) return; busy = true; requestAnimationFrame(function () { try { sweep(); } catch (e) {} busy = false; }); }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
    setTimeout(sweep, 500);
  }
})();
