/* ═══════════════════════════════════════════════════════════════════════
   9.50
   1. Vessel photos
      • iPhone photos (HEIC / HEIF) are turned into JPG before upload —
        browsers like Firefox and Chrome cannot show HEIC, so they appeared
        as "Photo not available".
      • A photo that can't be shown now says WHY on the tile, and an iPhone
        photo already saved gets a 🔄 Convert button.
      • Photos saved as an object instead of a plain link are shown properly.
   2. Colourful emoji icons for every menu item.
═══════════════════════════════════════════════════════════════════════ */

/* ───────────── 1a. HEIC → JPG before upload ───────────── */
function twIsHeic(f) { return !!f && (/image\/hei[cf]/i.test(f.type || '') || /\.hei[cf]$/i.test(f.name || '')); }
var __twHeicLib = null;
function twLoadHeic() {
  if (window.heic2any) return Promise.resolve(window.heic2any);
  if (__twHeicLib) return __twHeicLib;
  __twHeicLib = new Promise(function (res, rej) {
    var tries = ['vendor/heic2any.min.js', 'https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js'];
    (function next() {
      var u = tries.shift(); if (!u) { __twHeicLib = null; return rej(new Error('converter not available')); }
      var s = document.createElement('script'); s.src = u;
      s.onload = function () { window.heic2any ? res(window.heic2any) : next(); };
      s.onerror = next; document.head.appendChild(s);
    })();
  });
  return __twHeicLib;
}
function twHeicToJpeg(blob, name) {
  return twLoadHeic().then(function (h) { return h({ blob: blob, toType: 'image/jpeg', quality: 0.85 }); }).then(function (out) {
    var b = Array.isArray(out) ? out[0] : out;
    var n = String(name || 'photo').replace(/\.hei[cf]$/i, '') + '.jpg';
    try { return new File([b], n, { type: 'image/jpeg', lastModified: Date.now() }); } catch (e) { b.name = n; return b; }
  });
}
window.twHeicToJpeg = twHeicToJpeg;
(function () {
  if (typeof uploadAttachment !== 'function') return; var o = uploadAttachment;
  uploadAttachment = window.uploadAttachment = function (file, folder, onDone, onProgress) {
    var self = this;
    if (!twIsHeic(file)) return o.apply(self, arguments);
    try { toast('📱 Converting iPhone photo ' + (file.name || '') + ' to JPG…', 'var(--accent)'); } catch (e) {}
    twHeicToJpeg(file, file.name).then(function (jpg) { o.call(self, jpg, folder, onDone, onProgress); }, function (err) {
      console.warn('HEIC convert failed', err);
      try { uiAlert('"' + (file.name || 'This photo') + '" is an iPhone HEIC photo and could not be converted here, so it was not added.\n\nOn the iPhone: Settings › Camera › Formats › "Most Compatible", or share the photo as JPG, then upload again.'); } catch (e) {}
      if (onDone) onDone(null);
    });
  };
})();

/* ───────────── 1b. photo strip: accept objects as well as links ───────────── */
function twPhotoSrc(p) { return typeof p === 'string' ? p : (p && (p.url || p.data || p.src)) || ''; }
window.twPhotoSrc = twPhotoSrc;
(function () {
  if (typeof renderPhotoStrip !== 'function') return; var o = renderPhotoStrip;
  renderPhotoStrip = window.renderPhotoStrip = function (vid, photos) {
    return o.call(this, vid, Array.isArray(photos) ? photos.map(twPhotoSrc) : photos);
  };
})();

/* ───────────── 1c. say why a photo can't be shown ───────────── */
(function () {
  var st = document.createElement('style');
  st.textContent = '.tw-img-bad[data-twbad]::after{content:"⚠ " attr(data-twbad)!important;font-size:10.5px!important;line-height:1.3}'
    + '.tw-heic-fix{position:absolute;left:50%;bottom:6px;transform:translateX(-50%);z-index:3;font-size:10.5px;font-weight:700;padding:3px 8px;border-radius:12px;border:1px solid #f59e0b;background:#fff;color:#b45309;cursor:pointer;white-space:nowrap}';
  document.head.appendChild(st);
  document.addEventListener('error', function (e) {
    var t = e.target; if (!t || t.tagName !== 'IMG') return;
    var box = t.closest('.photo-thumb') || t.parentNode; if (!box) return;
    var src = String(t.getAttribute('src') || '');
    var why = !src || /^(undefined|null|\[object)/.test(src) ? 'Photo link missing — delete it' :
      /^blob:/.test(src) ? 'Never uploaded — delete & upload again' :
      /\.hei[cf](\?|$|%)/i.test(src) ? 'iPhone HEIC photo — this browser can\'t show it' :
      /^data:/.test(src) ? 'Photo damaged — delete & upload again' : 'Could not load — file missing or offline';
    box.classList.add('tw-img-bad'); box.setAttribute('data-twbad', why); box.title = why;
    if (/HEIC/.test(why) && !box.querySelector('.tw-heic-fix')) {
      var del = box.querySelector('.photo-del'), vid = del && del.getAttribute('data-vid'), idx = del && +del.getAttribute('data-idx');
      if (vid) { var b = document.createElement('button'); b.className = 'tw-heic-fix'; b.textContent = '🔄 Convert'; b.onclick = function (ev) { ev.stopPropagation(); twConvertSavedHeic(vid, idx, src, b); }; box.appendChild(b); }
    }
  }, true);
})();
function twConvertSavedHeic(vid, idx, src, btn) {
  var v = (DB.vessels || []).find(function (x) { return x && x.id === vid; }); if (!v || !Array.isArray(v.photos)) return;
  if (btn) { btn.disabled = true; btn.textContent = 'Converting…'; }
  fetch(src).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); })
    .then(function (b) { return twHeicToJpeg(b, 'vessel_photo'); })
    .then(function (jpg) {
      return new Promise(function (res) { uploadAttachment(jpg, 'vessels/' + vid + '/photos', res); });
    }).then(function (r) {
      if (!r || !r.url) throw new Error('upload failed');
      var i = v.photos.map(twPhotoSrc).indexOf(src); if (i < 0) i = idx;
      v.photos[i] = r.url; saveDB();
      try { if (VC && VC.open) VC.open[vid] = true; if (VC && VC.tab) VC.tab[vid] = 'photos'; } catch (e) {}
      try { renderVessels(); } catch (e) {}
      toast('✅ Photo converted to JPG', 'var(--ok)');
      try { audit('Converted an iPhone (HEIC) photo of ' + v.name + ' to JPG', 'var(--accent)'); } catch (e) {}
    }).catch(function (e) {
      console.warn('convert saved HEIC', e);
      if (btn) { btn.disabled = false; btn.textContent = '🔄 Convert'; }
      uiAlert('This saved iPhone photo cannot be converted from here: the cloud storage does not let the browser read a saved file back (' + ((e && e.message) || 'blocked') + ').\n\nDelete it with the red x and upload the same photo again from the phone or computer — new uploads are converted to JPG automatically.');
    });
}
window.twConvertSavedHeic = twConvertSavedHeic;

/* ───────────── 2. Colourful emoji for every menu item ───────────── */
(function () {
  var MAP = [
    [/quick entry/i, '📱'], [/profitab/i, '💹'], [/year on year/i, '📈'],
    [/transporters/i, '🚚'], [/tug map/i, '🗺️'], [/fleet status/i, '🚢'], [/stamps & signatures/i, '✍️'], [/nautiq/i, '🧭'], [/towing calc/i, '🪝'], [/daily tug report/i, '📝'], [/cash vouchers/i, '🧾'], [/raw material/i, '🏗️'], [/oil change/i, '🛢️'], [/on-board stores/i, '📦'], [/fuel watch/i, '🕵️'], [/tug calendar/i, '📅'], [/^duplicates/i, '🧹'], [/fuel ledger/i, '📒'], [/health check/i, '🩺'], [/off hire/i, '🔴'], [/planned maint/i, '🗓️'], [/engine history/i, '🔧'], [/lube oil/i, '🛢️'], [/attendance/i, '📅'], [/office doc/i, '🏢'],
    [/port of call/i, '⚓'], [/work files/i, '📁'], [/access map/i, '🔷'], [/mobilis/i, '🚩'],
    [/master governance/i, '👑'], [/^dashboard/i, '📊'], [/hiring/i, '🤝'], [/approval/i, '✅'], [/expiry alerts/i, '⏰'], [/email alerts/i, '📧'], [/^alerts/i, '🚨'], [/^chat/i, '💬'],
    [/^vessels/i, '🚢'], [/^certificates/i, '📜'], [/safety equipment/i, '🧯'], [/survey applied/i, '📝'], [/^ndc/i, '🧾'], [/port clearance/i, '🛂'],
    [/equipment changes/i, '📡'], [/voyage permission/i, '🧭'], [/^maintenance/i, '🔧'], [/drydock/i, '🏗️'], [/deficienc/i, '⚠️'],
    [/voyage log/i, '⚓'], [/trip register/i, '🧾'], [/bunker/i, '⛽'], [/running hours/i, '⏱️'], [/hsd balance/i, '⚖️'], [/hsd comparison/i, '📈'], [/hsd|fuel log/i, '🛢️'], [/fuel intel/i, '🧠'],
    [/visit report/i, '🗒️'], [/mat\.? provided/i, '📦'], [/crew ration|^ration/i, '🍚'], [/mat\.? request/i, '📥'], [/equipment in/i, '🔁'], [/filters/i, '⚙️'],
    [/crew pay/i, '💰'], [/engines & spares/i, '🔧'], [/courier/i, '📮'], [/crew list/i, '🖨️'], [/ex-crew/i, '🗂️'], [/crew sign/i, '✍️'], [/crew contract/i, '📑'], [/^crew/i, '👷'], [/fleet admin/i, '🛡️'], [/^companies/i, '🏢'],
    [/user mgmt|users/i, '👥'], [/master control/i, '🎛️'], [/document vault/i, '🗄️'], [/task list/i, '📋'], [/work order/i, '🛠️'],
    [/salary/i, '💰'], [/tide/i, '🌊'], [/contacts/i, '📇'], [/vendor banks/i, '🏦'], [/vendor/i, '🏪'], [/doc cycle/i, '🔄'], [/quotation/i, '🧮'],
    [/purchase order/i, '🛒'], [/activity log/i, '🕓'], [/vehicle/i, '🚗'], [/office staff/i, '🧑‍💼'], [/doc submission/i, '📤'], [/letter & email|letter formats/i, '✉️'],
    [/drill/i, '🚒'], [/incident/i, '🚑'], [/charter|job board/i, '📌'], [/invoice/i, '🧾'], [/oil record/i, '📕'], [/vtms|port entry/i, '🗼'],
    [/safety checklist/i, '☑️'], [/next of kin/i, '👨‍👩‍👧'], [/leave/i, '🏖️'], [/port dues/i, '💳'], [/spares/i, '🧰'], [/letterhead/i, '🖋️'],
    [/ticker/i, '📰'], [/payment advice/i, '💸'], [/security log/i, '🔐'], [/compliance upload/i, '📎'], [/reports? & export/i, '📤'], [/document center/i, '🗃️'],
    [/financials/i, '💹'], [/monthly report/i, '📅'], [/recycle/i, '🗑️'], [/backup/i, '💾'], [/password/i, '🔑'], [/categories/i, '🏷️'],
    [/daily operations/i, '🗓️'], [/expiry calendar/i, '📆'], [/audit/i, '🔍'], [/expense|petty/i, '💵'], [/bank statement/i, '🏦'], [/signature|stamp/i, '✒️'],
    [/part spec/i, '🔩'], [/equip.*register/i, '📡'], [/due/i, '⏳'], [/insurance|calendar/i, '📆'], [/report/i, '📑']
  ];
  var LEAD = /^[\s←-⯿☀-➿⌀-⏿️‍\u{1F000}-\u{1FAFF}]+/u;
  function texts(n) {
    var out = [], w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT, { acceptNode: function (t) {
      for (var p = t.parentNode; p && p !== n; p = p.parentNode) if (p.classList && (p.classList.contains('tw-nemo') || p.classList.contains('nav-badge') || p.classList.contains('tw-unread')) || p.tagName === 'svg') return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT; } });
    while (w.nextNode()) out.push(w.currentNode);
    return out;
  }
  function label(n) { return texts(n).map(function (t) { return t.textContent; }).join(' ').replace(/[←-⯿☀-➿⌀-⏿️‍\u{1F000}-\u{1FAFF}]/gu, '').replace(/\s+/g, ' ').trim(); }
  function pick(t) { for (var i = 0; i < MAP.length; i++) if (MAP[i][0].test(t)) return MAP[i][1]; return '🔹'; }
  function deco() {
    document.querySelectorAll('.nav-item').forEach(function (n) {
      if (n.getAttribute('data-twnemo')) return;
      var t = label(n); if (!t) return;
      /* drop old emoji icons: emoji-only spans are hidden, a leading emoji in the label text is removed */
      [].slice.call(n.querySelectorAll('span')).forEach(function (c) { if (!c.classList.contains('nav-badge') && !c.classList.contains('tw-unread') && c.textContent.trim() && !c.textContent.replace(LEAD, '').trim()) c.style.display = 'none'; });
      texts(n).some(function (x) { if (!x.textContent.trim()) return false; if (LEAD.test(x.textContent)) x.textContent = ' ' + x.textContent.replace(LEAD, ''); return true; });
      var s = document.createElement('span'); s.className = 'tw-nemo'; s.textContent = pick(t);
      n.insertBefore(s, n.firstChild); n.setAttribute('data-twnemo', '1');
    });
  }
  var st = document.createElement('style');
  st.textContent = '.nav-item[data-twnemo] svg{display:none!important}.nav-item .tw-nemo{display:inline-flex;width:20px;flex:0 0 20px;justify-content:center;font-size:15px;line-height:1;margin-right:2px;filter:none!important}';
  document.head.appendChild(st);
  window.twMenuEmoji = deco;
  setTimeout(deco, 200); setInterval(function () { try { deco(); } catch (e) {} }, 2000);
})();
