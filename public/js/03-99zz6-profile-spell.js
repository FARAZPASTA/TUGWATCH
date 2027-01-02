/* ═══════════════════════════════════════════════════════════════════════
   TugWatch 9.99.34
   🙂 MY PROFILE — the profile window's screen was missing from the page, so
      "Edit profile" did nothing. It is built here (name, designation, phone,
      WhatsApp, email, KYC documents). Passwords are changed only in
      🔒 Change password (never typed into the profile).
      The Master's details are also kept in the cloud (masterConfig.masterProfile)
      so they show on every device.
   ✍️ SPELL CHECK — every text box and note is checked by the browser (red
      underline → right-click for the right spelling, or "Add to dictionary").
      Codes, numbers, IMO / registration / account fields, emails and
      passwords are left alone. When you leave a box with a common slip
      (recieved, maintainance…) a small "Did you mean…? Fix" shows under it.
      Master can switch it off: masterConfig.spell = false.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__twProfSpell) return; window.__twProfSpell = 1;
  var $i = function (id) { return document.getElementById(id); };
  function mc() { return (window.DB && DB.masterConfig) || {}; }

  /* ═════════ 🙂 profile window ═════════ */
  function build() {
    if ($i('m-my-profile-modal')) return;
    var f = function (id, lab, type, ph) { return '<div class="fg"><label class="fl" for="' + id + '">' + lab + '</label><input class="fi" id="' + id + '" type="' + (type || 'text') + '" placeholder="' + (ph || '') + '"' + (type === 'email' ? ' spellcheck="false" autocomplete="email"' : type === 'tel' ? ' spellcheck="false" autocomplete="tel"' : '') + '></div>'; };
    var o = document.createElement('div'); o.className = 'overlay'; o.id = 'm-my-profile-modal';
    o.innerHTML = '<div class="modal" style="max-width:620px">'
      + '<div class="modal-title">🙂 My profile</div>'
      + '<div class="modal-sub"><b id="mp-display-badge"></b> · <span id="mp-user-badge"></span> · <span id="mp-role-badge"></span></div>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px">'
      + f('mp-name', 'Display name *', 'text', 'Your name') + f('mp-desig', 'Designation', 'text', 'e.g. Operations Manager')
      + f('mp-phone', 'Phone', 'tel', '+91 …') + f('mp-whatsapp', 'WhatsApp', 'tel', '+91 …') + f('mp-email', 'Email', 'email', 'name@company.com')
      + '</div>'
      + '<div style="margin-top:12px;font-weight:800;font-size:13px">📎 KYC documents</div>'
      + '<div id="mp-docs-list-container" style="display:grid;gap:6px;margin:6px 0"></div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end"><div class="fg" style="flex:1;min-width:180px;margin:0"><label class="fl" for="mp-new-doc-title">Document title</label><input class="fi" id="mp-new-doc-title" placeholder="e.g. Aadhaar card"></div>'
      + '<label class="btn btn-outline btn-sm" style="cursor:pointer">📁 Choose file<input type="file" id="mp-new-doc-file" accept="image/*,application/pdf" style="display:none" onchange="handleMyDocSelected(this)"></label>'
      + '<button type="button" class="btn btn-outline btn-sm" onclick="addDocToMyProfileList()">＋ Attach</button></div>'
      + '<div id="mp-selected-file-label" style="font-size:12px;color:var(--t3);margin-top:4px"></div>'
      + '<div style="font-size:12px;color:var(--t3);margin-top:10px">🔒 To change your password use <a href="#" onclick="closeModal(\'m-my-profile-modal\');if(typeof openChangePassword===\'function\')openChangePassword();return false">Change password</a>.</div>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="closeModal(\'m-my-profile-modal\')">Cancel</button><button class="btn btn-primary" onclick="saveMyProfileSelfService()">💾 Save profile</button></div>'
      + '</div>';
    o.addEventListener('click', function (e) { if (e.target === o) { try { closeModal('m-my-profile-modal'); } catch (x) { o.classList.remove('on'); } } });
    document.body.appendChild(o);
  }
  /* the Master's details: cloud copy wins over this device's */
  function masterFromCloud() {
    var p = mc().masterProfile; if (!p || !window.DB) return;
    ['name', 'desig', 'phone', 'whatsapp', 'email'].forEach(function (k) { var K = 'master' + k.charAt(0).toUpperCase() + k.slice(1); if (p[k] != null && p[k] !== '') DB[K] = p[k]; });
  }
  (function hook() {
    if (typeof window.openMyProfileModal !== 'function' || typeof window.saveMyProfileSelfService !== 'function') return setTimeout(hook, 600);
    if (window.openMyProfileModal.__tw) return;
    var oO = window.openMyProfileModal, oS = window.saveMyProfileSelfService;
    var wO = function () { build(); if (window.CU && CU.role === 'master') masterFromCloud(); return oO.apply(this, arguments); };
    var wS = function () {
      var r = oS.apply(this, arguments);
      try {
        if (window.CU && CU.role === 'master') {
          DB.masterConfig = DB.masterConfig || {};
          DB.masterConfig.masterProfile = { name: DB.masterName || '', desig: DB.masterDesig || '', phone: DB.masterPhone || '', whatsapp: DB.masterWhatsapp || '', email: DB.masterEmail || '', at: new Date().toISOString() };
          saveDB(); TWSync.syncNow(['masterConfig', 'masterName', 'masterDesig']);
          /* 9.99.38: sign-in reads the Master's name from the cloud — put it there straight away, or the old name came back at the next sign-in */
          try { if (typeof FB_DB !== 'undefined' && FB_DB) { FB_DB.ref('tugwatch/masterName').set(DB.masterName || ''); FB_DB.ref('tugwatch/masterDesig').set(DB.masterDesig || ''); } } catch (e) {}
          try { if (typeof MASTER !== 'undefined') MASTER.name = DB.masterName; } catch (e) {}
        }
        /* the name and picture at the top right change at once, not only after a reload */
        try { if (typeof updateRoleVisibility === 'function') updateRoleVisibility(); } catch (e) {}
      } catch (e) {}
      return r;
    };
    wO.__tw = wS.__tw = 1;
    window.openMyProfileModal = wO; try { openMyProfileModal = wO; } catch (e) {}
    window.saveMyProfileSelfService = wS; try { saveMyProfileSelfService = wS; } catch (e) {}
    window.editMyProfile = function () { wO(); }; try { editMyProfile = window.editMyProfile; } catch (e) {}
  })();

  /* ═════════ ✍️ spell check ═════════ */
  function spellOn() { return mc().spell !== false; }
  var SKIP = /(^|[-_ ])(no|num|number|code|imo|reg|regn|id|ifsc|acc|account|gst|gstin|pan|phone|mobile|tel|whatsapp|email|mail|user|username|pass|password|pin|otp|url|link|ref|invoice|vin|chassis|engine ?no|serial|sr|call ?sign|mmsi|qty|rate|amount|litre|hrs|hours)([-_ ]|$)/i;
  function eligible(el) {
    if (!el || el.readOnly || el.disabled) return false;
    if (el.tagName === 'TEXTAREA') return true;
    if (el.tagName !== 'INPUT') return !!el.isContentEditable;
    var t = (el.type || 'text').toLowerCase(); if (t !== 'text' && t !== 'search') return false;
    var lab = el.id && document.querySelector('label[for="' + el.id + '"]'), labT = lab ? lab.textContent : ((el.closest('.fg') || {}).textContent || '');
    var key = [el.id, el.name, el.placeholder, labT.slice(0, 60), el.getAttribute('autocomplete')].join(' ');
    if (SKIP.test(key.replace(/([a-z])([A-Z])/g, '$1 $2'))) return false;
    if (el.closest('#tw-sx, .tw-sx, #global-search-wrap, [role="search"]')) return false;
    return true;
  }
  document.addEventListener('focusin', function (e) {
    var el = e.target; if (!spellOn() || !el || el.__twSp) return; el.__twSp = 1;
    if (eligible(el)) { if (el.getAttribute('spellcheck') !== 'false' || el.tagName === 'TEXTAREA') { el.spellcheck = true; el.setAttribute('lang', el.getAttribute('lang') || 'en-IN'); } }
    else if (el.tagName === 'INPUT') el.spellcheck = false;
  }, true);

  /* common slips → "Did you mean…?" (never changed without your tap) */
  var FIX = {
    recieved: 'received', recieve: 'receive', recieving: 'receiving', maintainance: 'maintenance', maintenence: 'maintenance', maintanance: 'maintenance', mantainance: 'maintenance',
    certifcate: 'certificate', certificat: 'certificate', certficate: 'certificate', cerificate: 'certificate', equipments: 'equipment', equipmnet: 'equipment',
    vessle: 'vessel', vessal: 'vessel', vesel: 'vessel', anchorge: 'anchorage', anchorrage: 'anchorage', ancorage: 'anchorage', hydralic: 'hydraulic', hydrulic: 'hydraulic',
    generater: 'generator', genrator: 'generator', compresser: 'compressor', bilg: 'bilge', propellor: 'propeller', propelor: 'propeller', rudar: 'rudder',
    seperate: 'separate', seperator: 'separator', seprator: 'separator', occured: 'occurred', occurence: 'occurrence', untill: 'until', tommorow: 'tomorrow', tomorow: 'tomorrow',
    definately: 'definitely', accomodation: 'accommodation', alongwith: 'along with', inspite: 'in spite', wich: 'which', thier: 'their', teh: 'the', adn: 'and', recived: 'received',
    payed: 'paid', reciept: 'receipt', reciepts: 'receipts', amout: 'amount', ammount: 'amount', quantiy: 'quantity', qauntity: 'quantity', delivary: 'delivery', delievery: 'delivery',
    survay: 'survey', inspecton: 'inspection', insepction: 'inspection', calibaration: 'calibration', callibration: 'calibration', lubricaton: 'lubrication', lubrcation: 'lubrication',
    provison: 'provision', provisons: 'provisions', provission: 'provision', porvision: 'provision', suppy: 'supply', suply: 'supply', supplly: 'supply', utilzed: 'utilized', utlized: 'utilized', utilsed: 'utilised',
    anchrage: 'anchorage', ancharage: 'anchorage', outter: 'outer', iner: 'inner', lubeoil: 'lube oil', lubricent: 'lubricant', drumms: 'drums', persnal: 'personnel', personel: 'personnel',
    transfr: 'transfer', tranfer: 'transfer', trasfer: 'transfer', crewchange: 'crew change', singoff: 'sign off', singon: 'sign on', formalites: 'formalities', formalties: 'formalities',
    departre: 'departure', depature: 'departure', arival: 'arrival', arrivel: 'arrival', invoce: 'invoice', invioce: 'invoice', recipt: 'receipt', rupess: 'rupees', rupes: 'rupees', onley: 'only', tugg: 'tug', tuge: 'tug', fendar: 'fender', fendor: 'fender',
    deisel: 'diesel', diesal: 'diesel', bunkring: 'bunkering', bunkerring: 'bunkering', jetti: 'jetty', jettty: 'jetty', pilote: 'pilot'
  };
  function slips(t) { var out = [], seen = {}; String(t || '').replace(/[A-Za-z]{3,}/g, function (w) { var f = FIX[w.toLowerCase()]; if (f && f !== w.toLowerCase() && !seen[w]) { seen[w] = 1; out.push([w, w[0] === w[0].toUpperCase() ? (w === w.toUpperCase() ? f.toUpperCase() : f.charAt(0).toUpperCase() + f.slice(1)) : f]); } return w; }); return out; }
  document.addEventListener('focusout', function (e) {
    var el = e.target; if (!spellOn() || !el || !el.__twSp || !eligible(el) || el.isContentEditable) return;
    var S = slips(el.value); var old = el.__twSl; if (old) { old.remove(); el.__twSl = null; }
    if (!S.length) return;
    var d = document.createElement('div'); d.className = 'tw-slip';
    d.innerHTML = '✍️ Did you mean ' + S.slice(0, 3).map(function (p) { return '<b>' + p[1] + '</b>'; }).join(', ') + '? <button type="button">Fix</button><button type="button" class="x" title="Leave it">✕</button>';
    el.insertAdjacentElement('afterend', d); el.__twSl = d;
    d.querySelector('button').onclick = function () { var v = el.value; S.forEach(function (p) { v = v.replace(new RegExp('\\b' + p[0] + '\\b', 'g'), p[1]); }); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); d.remove(); el.__twSl = null; };
    d.querySelector('.x').onclick = function () { d.remove(); el.__twSl = null; };
  }, true);
  window.twSpellFixes = FIX;

  var st = document.createElement('style'); st.id = 'tw-ps-css';
  st.textContent = '.tw-slip{display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:12px;margin-top:4px;padding:5px 8px;border-radius:8px;background:#fefce8;border:1px solid #fde68a;color:#854d0e;animation:twSlipIn .2s ease-out}'
    + '.tw-slip button{border:0;border-radius:6px;padding:2px 9px;font-weight:700;font-size:12px;cursor:pointer;background:#facc15;color:#422006}.tw-slip button.x{background:transparent;color:#a16207;padding:2px 5px}'
    + '@keyframes twSlipIn{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:none}}[data-theme=dark] .tw-slip{background:#422006;border-color:#854d0e;color:#fde68a}';
  (document.head || document.documentElement).appendChild(st);
})();
