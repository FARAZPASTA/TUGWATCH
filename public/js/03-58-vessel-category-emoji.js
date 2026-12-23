/* ═══════════════════════════════════════════════════════════════════════
   9.49 — Vessel category & type lists
   • "Hopper Barge" offered as a Fleet Category and as a Vessel Type
     (only added to the dropdowns — your saved lists are not changed).
   • Emojis in front of every category / type. The stored value stays the
     plain name (e.g. "Tug Boat"), so existing vessels, filters and reports
     are unaffected.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  var EMO = [
    [/hopper/i, '⛴️'], [/crane/i, '🏗️'], [/jack ?up|pontoon|platform/i, '🏗️'], [/dredg/i, '⛏️'],
    [/tug|ahts/i, '🚢'], [/barge/i, '⛴️'], [/survey/i, '🛥️'], [/offshore|supply/i, '🛢️'],
    [/steel boat/i, '⚓'], [/speed|patrol|pilot|crew boat/i, '🚤'], [/boat|craft|frp/i, '🛶'], [/irs|class/i, '📜'],
    [/inland|iwt|river/i, '🏞️'], [/coastal/i, '🌊'], [/specialis/i, '⚙️'], [/other|local/i, '📦']
  ];
  function emo(v) { for (var i = 0; i < EMO.length; i++) if (EMO[i][0].test(v)) return EMO[i][1]; return '🚢'; }
  function has(sel, name) { return [].some.call(sel.options, function (o) { return (o.value || o.text).trim().toLowerCase() === name.toLowerCase(); }); }
  function addOpt(sel, name, afterRx) {
    if (has(sel, name)) return;
    var o = document.createElement('option'); o.value = name; o.textContent = name;
    var after = [].filter.call(sel.options, function (x) { return afterRx.test(x.value || x.text); }).pop();
    if (after) after.parentNode.insertBefore(o, after.nextSibling);
    else { var oth = [].filter.call(sel.options, function (x) { return /^other/i.test(x.value); })[0]; if (oth) oth.parentNode.insertBefore(o, oth); else sel.appendChild(o); }
  }
  function decorate(sel) {
    if (!sel) return;
    var cur = sel.value;
    [].forEach.call(sel.options, function (o) {
      if (o.getAttribute('data-twe') || !o.value && !o.text) return;
      var v = o.getAttribute('value'); if (v === null) v = o.text.trim();
      if (!v) return;                                   /* "— Select —" placeholder */
      o.value = v; o.textContent = emo(v) + ' ' + v;
      o.setAttribute('data-twe', '1');
    });
    if (cur) sel.value = cur;
  }
  function run() {
    var cat = document.getElementById('v-cat');
    if (cat) { addOpt(cat, 'Hopper Barge', /^barge$/i); addOpt(cat, 'Steel Boat', /barge|pontoon/i); addOpt(cat, 'Survey Boat', /steel boat|survey/i); decorate(cat); }
    ['v-type', 'ed-type-vessel'].forEach(function (id) { var t = document.getElementById(id); if (t) { addOpt(t, 'Hopper Barge', /hopper barge|deck barge|cargo barge|barge/i); addOpt(t, 'Steel Boat', /barge|pontoon/i); addOpt(t, 'Survey Boat', /steel boat|survey/i); decorate(t); } });
    if (window.__twEditVesselId) ['ed-type', 'edx-cat'].forEach(function (id) {
      var t = document.getElementById(id); if (!t) return;
      addOpt(t, 'Hopper Barge', id === 'edx-cat' ? /^barge$/i : /barge/i); addOpt(t, 'Steel Boat', /barge|pontoon/i); addOpt(t, 'Survey Boat', /steel boat|survey/i); decorate(t);
    });
  }
  window.twVesselListEmoji = run;
  if (typeof fillDynamicSelect === 'function') {
    var f = fillDynamicSelect;
    fillDynamicSelect = window.fillDynamicSelect = function (id) { var r = f.apply(this, arguments); if (/^(v-cat|v-type|ed-type-vessel)$/.test(id)) try { run(); } catch (e) {} return r; };
  }
  if (typeof openEdit === 'function') {
    var oe = openEdit;
    openEdit = window.openEdit = function (m) { var r = oe.apply(this, arguments); if (m === 'vessel') setTimeout(function () { try { run(); } catch (e) {} }, 0); return r; };
  }
  setInterval(function () { try { run(); } catch (e) {} }, 1500);
  setTimeout(run, 300);
})();
