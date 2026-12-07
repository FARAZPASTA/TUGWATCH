/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.20.0 — choose what the Certificates page shows
   • "⚙ Choose what to show": tick the folders (Registry, Survey, P&I, critical licences,
     your own folders such as Manufacturer…) whose certificates belong on this page.
   • 🙈 on any row hides just that certificate (it stays in the Vault, nothing is deleted).
   • Filter chips across the top; "Show hidden" brings everything back for a moment.
   • Vessel statutory documents uploaded with the vessel (Registry, Survey, Fire, H&M, P&I)
     now appear on this page too.
   The choice is the company's: everyone sees the same focused list.
   ═══════════════════════════════════════════════════════════════════════ */
function twCvCfg() { DB.masterConfig = DB.masterConfig || {}; var c = DB.masterConfig.certView = DB.masterConfig.certView || {}; c.hideCats = c.hideCats || {}; c.hideIds = c.hideIds || {}; return c; }
var __twCv = { chip: 'all', showHidden: false, vessel: '' };
try { __twCv.vessel = localStorage.getItem('tw-cv-vessel') || ''; } catch (e) {}
function twCvCatOf(c) { try { return twCertFolderOf(c.name, c) || 'certs'; } catch (e) { return 'certs'; } }
function twCvCatName(cat) {
  if (String(cat).indexOf('custom-') === 0) { try { return '📁 ' + twVFPath(cat.slice(7)).map(function (f) { return f.name; }).join(' › '); } catch (e) { return '📁 Folder'; } }
  var f = (typeof TVX_FOLDERS !== 'undefined' ? TVX_FOLDERS : []).filter(function (x) { return x[0] === cat; })[0];
  return f ? f[1] + ' ' + f[2] : cat;
}
function twCvGroup(cat) { return /^(registry|survey|fire|insurance|pi)$/.test(cat) ? 'stat' : String(cat).indexOf('crit-') === 0 ? 'crit' : 'other'; }
function twCvHidden(id, cat) { var c = twCvCfg(); return !!(c.hideIds[id] || c.hideCats[cat]); }
/* statutory documents stored on the vessel record */
function twCvVesselDocs() {
  var out = [];
  (DB.vessels || []).forEach(function (v) {
    var md = (v && v.mandatoryDocs) || {};
    ['registry', 'survey', 'fire', 'insurance', 'pi'].forEach(function (k) {
      var d = md[k]; if (!d || d.bypassed || d.converted || !(d.data || d.url)) return;
      out.push({ id: 'md_' + v.id + '_' + k, v: v, k: k, d: d });
    });
  });
  return out;
}
(function () {
  var st = document.createElement('style');
  st.textContent = '#tw-cv-bar{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:0 0 10px}#tw-cv-bar .ch{border:1px solid var(--b2);background:var(--bg1,#fff);border-radius:16px;padding:5px 11px;font-size:12px;font-weight:700;cursor:pointer;color:var(--t2)}#tw-cv-bar .ch.on{background:#1877f2;border-color:#1877f2;color:#fff}#tw-cv-bar .sp{flex:1}'
    + '#tw-cv-bar .lnk{background:none;border:none;color:#1877f2;font-weight:700;font-size:12px;cursor:pointer}.tw-cv-hide{opacity:.55}.tw-cv-eye{background:none;border:none;cursor:pointer;font-size:14px;padding:2px 5px;opacity:.6}.tw-cv-eye:hover{opacity:1}'
    + '#cert-tbody td{vertical-align:middle}#cert-tbody td:last-child{display:table-cell!important;white-space:nowrap;text-align:right}#cert-tbody td:last-child>*{display:inline-flex;vertical-align:middle;margin:0 2px}#cert-tbody td:nth-last-child(2){white-space:nowrap;font-size:11px!important;max-width:110px;overflow:hidden;text-overflow:ellipsis}'
    + '.tw-cv-md td{background:rgba(24,119,242,.03)}.tw-cv-src{font-size:9px;color:var(--accent);margin-top:2px}';
  document.head.appendChild(st);
  var o = renderCerts;
  renderCerts = window.renderCerts = function () {
    var r = o.apply(this, arguments);
    try { twCvApply(); } catch (e) { console.warn('cert view', e); }
    return r;
  };
})();
function twCvApply() {
  var tb = document.getElementById('cert-tbody'); if (!tb) return;
  var cfg = twCvCfg(), byId = {};
  (DB.certs || []).forEach(function (c, i) { if (c) byId[c.id || String(i)] = c; });
  /* vessel statutory documents as extra rows */
  tb.querySelectorAll('tr.tw-cv-md').forEach(function (tr) { tr.remove(); });
  if (tb.querySelector('td.empty')) { if (twCvVesselDocs().length) tb.innerHTML = ''; }
  twCvVesselDocs().forEach(function (x) {
    var e = x.d.expiry, chip = e ? (typeof chipExpiry === 'function' ? chipExpiry(e) : fmtDate(e)) : '<span class="chip chip-muted">No Expiry</span>';
    var a = "'" + x.v.id + "','" + x.k + "'", idx = (typeof twVaultSources === 'function' ? twVaultSources(x.v.id, x.k) : []).map(function (s) { return s.kind; }).indexOf('md');
    tb.insertAdjacentHTML('beforeend', '<tr class="tw-cv-md" data-cv-id="' + x.id + '" data-cv-cat="' + x.k + '" data-cv-v="' + esc(x.v.id) + '"><td></td><td><strong>' + esc(String(x.d.name || twCvCatName(x.k).replace(/^\S+\s/, '')).replace(/\.\w{2,5}$/, '').toUpperCase()) + '</strong><div class="tw-cv-src">🚢 Uploaded with the vessel</div></td><td>' + esc(x.v.name) + '</td><td>' + fmtDate(x.d.issue) + '</td><td>' + fmtDate(e) + '</td><td>' + esc(x.d.auth || '') + '</td><td>' + chip + '</td><td></td>'
      + '<td style="display:flex;gap:4px"><button class="btn btn-primary btn-sm" onclick="twCvView(\'' + x.id + '\')">👁 View</button>'
      + (idx >= 0 ? '<button class="btn btn-ghost btn-sm" title="Issue / expiry dates" onclick="twCertDatesDlg(' + a + ',' + idx + ')">📅</button>' : '') + '</td></tr>');
  });
  /* hide what was chosen, add the 🙈 button, apply the chip filter */
  if (__twCv.vessel && !(DB.vessels || []).some(function (v) { return v && v.id === __twCv.vessel; })) __twCv.vessel = '';
  var counts = { all: 0, stat: 0, crit: 0, other: 0 }, hiddenN = 0;
  [].forEach.call(tb.querySelectorAll('tr'), function (tr) {
    var id, cat, vv;
    if (tr.classList.contains('tw-cv-md')) { id = tr.getAttribute('data-cv-id'); cat = tr.getAttribute('data-cv-cat'); vv = tr.getAttribute('data-cv-v'); }
    else { var cb = tr.querySelector('.tw-chk-row[data-col="certs"]'); if (!cb) return; id = cb.getAttribute('data-id'); var c = byId[id]; if (!c) return; cat = twCvCatOf(c); vv = c.vessel; tr.setAttribute('data-cv-id', id); tr.setAttribute('data-cv-cat', cat); }
    if (__twCv.vessel && vv !== __twCv.vessel) { tr.style.display = 'none'; return; }   /* vessel filter */
    [].forEach.call(tr.children, function (td) { if (td.textContent === 'undefined' || td.textContent === 'null') td.textContent = ''; });
    var hid = !!(cfg.hideIds[id] || cfg.hideCats[cat]), grp = twCvGroup(cat);
    if (hid) hiddenN++; else { counts.all++; counts[grp]++; }
    var chipOk = __twCv.chip === 'all' || __twCv.chip === grp;
    tr.style.display = (hid && !__twCv.showHidden) || !chipOk ? 'none' : '';
    tr.classList.toggle('tw-cv-hide', hid);
    var last = tr.lastElementChild;
    if (last && !last.querySelector('.tw-cv-eye')) last.insertAdjacentHTML('afterbegin', '<button class="tw-cv-eye" title="' + (cfg.hideIds[id] ? 'Show this on the Certificates page again' : 'Hide from this page (stays in the Vault)') + '" onclick="twCvToggleId(\'' + String(id).replace(/'/g, '') + '\')">' + (cfg.hideIds[id] ? '👁' : '🙈') + '</button>');
  });
  /* the bar above the table */
  var card = tb.closest('.data-card'); if (!card) return;
  var bar = document.getElementById('tw-cv-bar');
  if (!bar) { bar = document.createElement('div'); bar.id = 'tw-cv-bar'; card.parentNode.insertBefore(bar, card); }
  var ch = function (k, t) { return '<button class="ch' + (__twCv.chip === k ? ' on' : '') + '" onclick="__twCv.chip=\'' + k + '\';renderCerts()">' + t + ' (' + counts[k] + ')</button>'; };
  var vsel = '<select class="fi" style="width:auto;min-width:150px;height:32px;padding:2px 8px;font-size:12.5px;font-weight:700" title="Show one vessel" onchange="__twCv.vessel=this.value;try{localStorage.setItem(\'tw-cv-vessel\',this.value)}catch(e){};renderCerts()"><option value="">🚢 All vessels</option>'
    + (DB.vessels || []).filter(Boolean).map(function (v) { return '<option value="' + esc(v.id) + '"' + (__twCv.vessel === v.id ? ' selected' : '') + '>' + esc((typeof twVPre === 'function' ? twVPre(v) : '') + v.name) + '</option>'; }).join('') + '</select>';
  bar.innerHTML = vsel + ch('all', 'All') + ch('stat', '📋 Statutory') + ch('crit', '⭐ Critical licences') + ch('other', '📁 Other')
    + '<span class="sp"></span>' + (hiddenN ? '<button class="lnk" onclick="__twCv.showHidden=!__twCv.showHidden;renderCerts()">' + (__twCv.showHidden ? 'Hide the ' + hiddenN + ' hidden again' : 'Show ' + hiddenN + ' hidden') + '</button>' : '')
    + '<button class="btn btn-outline btn-sm admin-only" onclick="twCvChoose()">⚙ Choose what to show</button>';
}
function twCvView(id) { var x = twCvVesselDocs().filter(function (z) { return z.id === id; })[0]; if (x) twViewFile(x.d.data || x.d.url, x.d.name || 'Document'); }
function twCvToggleId(id) {
  if (!window.CU || !/master|admin/.test(CU.role)) return uiAlert('Only Master / Fleet Admin can change what this page shows.');
  var c = twCvCfg(); if (c.hideIds[id]) delete c.hideIds[id]; else c.hideIds[id] = true;
  saveDB(); renderCerts(); toast(c.hideIds[id] ? 'Hidden from this page — still in the Vault' : 'Shown again', 'var(--ok)');
}
function twCvChoose() {
  if (!window.CU || !/master|admin/.test(CU.role)) return uiAlert('Only Master / Fleet Admin can change what this page shows.');
  var cfg = twCvCfg(), cats = {}, n = {};
  (typeof TVX_FOLDERS !== 'undefined' ? TVX_FOLDERS : []).forEach(function (f) { if (!/^(general)$/.test(f[0])) cats[f[0]] = 1; });
  (DB.certs || []).forEach(function (c) { if (!c) return; var k = twCvCatOf(c); cats[k] = 1; n[k] = (n[k] || 0) + 1; });
  twCvVesselDocs().forEach(function (x) { n[x.k] = (n[x.k] || 0) + 1; });
  var list = Object.keys(cats), groups = [['stat', 'Statutory'], ['crit', 'Critical licences'], ['other', 'Other certificates & your folders']];
  var old = document.getElementById('tw-cvm'); if (old) old.remove();
  var m = document.createElement('div'); m.id = 'tw-cvm'; m.className = 'overlay on'; m.style.zIndex = 10060;
  m.innerHTML = '<div class="modal" style="max-width:560px;max-height:90vh;display:flex;flex-direction:column"><div class="modal-title">⚙ What should the Certificates page show?</div>'
    + '<div class="modal-sub">Untick folders you do not need to watch here (for example manufacturer test reports). Nothing is deleted — they stay in the Document Vault.</div>'
    + '<div style="overflow:auto;flex:1;min-height:0">' + groups.map(function (g) {
      var items = list.filter(function (k) { return twCvGroup(k) === g[0]; }); if (!items.length) return '';
      return '<div style="font-size:10.5px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;color:var(--t3);margin:12px 0 4px">' + g[1] + '</div>'
        + items.map(function (k) { return '<label style="display:flex;gap:8px;align-items:center;padding:6px 4px;border-bottom:1px solid var(--b1);font-size:13px;cursor:pointer"><input type="checkbox" data-cv="' + esc(k) + '" ' + (cfg.hideCats[k] ? '' : 'checked') + '><span style="flex:1">' + esc(twCvCatName(k)) + '</span><span style="color:var(--t3);font-size:11px">' + (n[k] || 0) + ' item(s)</span></label>'; }).join('');
    }).join('') + '</div>'
    + (Object.keys(cfg.hideIds).length ? '<div style="font-size:12px;margin-top:8px">' + Object.keys(cfg.hideIds).length + ' single certificate(s) hidden with 🙈 — <a href="#" onclick="twCvCfg().hideIds={};saveDB();renderCerts();document.getElementById(\'tw-cvm\').remove();return false">show them all again</a></div>' : '')
    + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-cvm\').remove()">Cancel</button><button class="btn btn-outline" id="tw-cvm-all">Tick all</button><button class="btn btn-primary" id="tw-cvm-ok">Save</button></div></div>';
  document.body.appendChild(m);
  m.querySelector('#tw-cvm-all').onclick = function () { m.querySelectorAll('input[data-cv]').forEach(function (i) { i.checked = true; }); };
  m.querySelector('#tw-cvm-ok').onclick = function () {
    var h = {}; m.querySelectorAll('input[data-cv]').forEach(function (i) { if (!i.checked) h[i.getAttribute('data-cv')] = true; });
    cfg.hideCats = h; saveDB(); m.remove(); renderCerts();
    audit('Certificates page: chose what to show (' + Object.keys(h).length + ' folder(s) hidden)', 'var(--accent)'); toast('Saved ✓', 'var(--ok)');
  };
}
Object.assign(window, { twCvApply: twCvApply, twCvView: twCvView, twCvToggleId: twCvToggleId, twCvChoose: twCvChoose, twCvCfg: twCvCfg, twCvVesselDocs: twCvVesselDocs, __twCv: __twCv });

/* ───────── Vault: keep the folder list where you scrolled it ─────────
   Picking a folder redraws the explorer; the list on the left (and the page) used to jump
   back to the top. Remember the scroll positions and put them back after each redraw. */
(function () {
  if (typeof tvxRender !== 'function') return;
  var o = tvxRender;
  var scroller = function (el) { for (; el && el !== document.body; el = el.parentElement) { var s = getComputedStyle(el); if (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight) return el; } return document.scrollingElement || document.documentElement; };
  tvxRender = window.tvxRender = function () {
    var host = document.getElementById('vault-content'), side = host && host.querySelector('.tvx-side');
    var keep = side ? { t: side.scrollTop, l: side.scrollLeft } : null;
    var pg = host ? scroller(host.parentElement) : null, pgTop = pg ? pg.scrollTop : 0;
    var r = o.apply(this, arguments);
    var side2 = host && host.querySelector('.tvx-side');
    if (side2 && keep) { side2.scrollTop = keep.t; side2.scrollLeft = keep.l; }
    if (pg && pg.scrollTop !== pgTop) pg.scrollTop = pgTop;
    return r;
  };
})();
