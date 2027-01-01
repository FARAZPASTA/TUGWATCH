/* ═══════════════════════════════════════════════════════════════════════
   9.92.1 — Stamps & signatures, as many as you want
   • One library: every signature (any person, any company) and every stamp
     (company main, extra company stamps, general stamps). Add without limit.
   • Any signature can be used on any document of any company.
   • Only the Master uses every signature freely. Anyone else picks a 🔒
     signature → asks the Master → Master allows "today only" / "always" /
     refuses (home card, Alerts, Stamps & signatures page). The person is told.
   • Every use of a signature is logged (who, whose signature, which page).
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function td() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function fd(d) { try { return d ? fmtDate(String(d).slice(0, 10)) : ''; } catch (e) { return d || ''; } }
  function U() { return typeof uid === 'function' ? uid() : '_' + Math.random().toString(36).slice(2, 9); }
  function cos() { return (window.DB && DB.companies || []).filter(Boolean); }
  function coName(id) { var c = cos().filter(function (x) { return x.id === id; })[0]; return c ? c.name : ''; }
  function master() { return !!(window.CU && CU.role === 'master'); }
  function me() { return window.CU ? String(CU.username || CU.name || '').toUpperCase() : ''; }
  function myName() { return (window.CU && CU.name) || me(); }
  function cfg() { DB.masterConfig = DB.masterConfig || {}; return DB.masterConfig; }
  function arr(k) { if (!Array.isArray(DB[k])) DB[k] = (DB[k] && typeof DB[k] === 'object' ? Object.keys(DB[k]).map(function (q) { return DB[k][q]; }).filter(Boolean) : []); /* 9.99.76: convert, never wipe */ return DB[k]; }
  function save(cols, what) { try { saveDB(); } catch (e) {} try { TWSync.syncNow(cols || []); } catch (e) {} if (what) try { audit(what, 'var(--warn)'); } catch (e) {} }
  function clean(u) { return u ? String(u).split('#')[0] : ''; }
  function hash(s) { s = clean(s); var h = 5381, n = s.length, step = Math.max(1, Math.floor(n / 4000)); for (var i = 0; i < n; i += step) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return 'h' + (h >>> 0).toString(36) + n.toString(36); }
  function accounts() { return (DB.accounts || DB.users || []).filter(function (a) { return a && (a.username || a.name) && a.role !== 'master'; }).map(function (a) { return { u: String(a.username || a.name).toUpperCase(), name: a.name || a.username, role: a.role || '' }; }); }

  /* the original per-company list (03-88), kept for reading */
  var sigsOfOrig = typeof window.twSigsOf === 'function' ? window.twSigsOf : function (co) { var L = (co && co.signatures || []).filter(function (s) { return s && s.img; }); var leg = co && clean(co.signatureImage || co.signature); if (leg && !L.some(function (s) { return clean(s.img) === leg; })) L.unshift({ id: 'legacy', name: co.signName || '', desig: co.signDesig || '', img: leg }); return L; };

  /* ═════════════ library ═════════════ */
  function allSigs() {
    var out = [], byH = {};
    var add = function (o) { if (!o.img) return; var h = hash(o.img); if (byH[h]) { o.coIds.forEach(function (c) { if (byH[h].coIds.indexOf(c) < 0) byH[h].coIds.push(c); }); (o.allowed || []).forEach(function (u) { if (byH[h].allowed.indexOf(u) < 0) byH[h].allowed.push(u); }); return; } o.h = h; byH[h] = o; out.push(o); };
    (DB.signatures || []).filter(Boolean).forEach(function (s) { add({ id: s.id, key: 'g:' + s.id, src: 'g', rec: s, name: s.name || '', desig: s.desig || '', img: clean(s.img), coIds: (s.companies || []).slice(), allowed: (s.allowedUsers || []).map(function (u) { return String(u).toUpperCase(); }) }); });
    cos().forEach(function (c) { sigsOfOrig(c).forEach(function (s) { add({ id: s.id, key: c.id + ':' + s.id, src: 'co', co: c, rec: s, name: s.name || '', desig: s.desig || '', img: clean(s.img), coIds: [c.id], allowed: [] }); }); });
    return out;
  }
  function always() { var c = cfg(); c.sigAlways = c.sigAlways || {}; return c.sigAlways; }
  function canUse(s, user) {
    user = user || me(); if (!s) return false;
    if (user === me() && master()) return true;
    if (s.allowed.indexOf(user) >= 0) return true;
    if ((always()[s.h] || []).indexOf(user) >= 0) return true;
    return (DB.sigGrants || []).some(function (g) { return g && g.h === s.h && g.user === user && g.until >= td(); });
  }
  function byH(h) { return allSigs().filter(function (s) { return s.h === h; })[0] || null; }
  window.TWSIGN = { all: allSigs, canUse: canUse, byH: byH, hash: hash };

  /* everything a print uses: only what this person may use right now */
  function usable() { return allSigs().filter(function (s) { return canUse(s); }); }
  function asOld(s) { return { id: s.src === 'g' ? s.id : s.key, name: s.name, desig: s.desig, img: s.img, h: s.h, companies: s.coIds }; }
  window.twSignatures = function () { return usable().map(asOld); };
  try { twSignatures = window.twSignatures; } catch (e) {}
  window.twCanSign = function () { return master() || usable().length > 0; };
  try { twCanSign = window.twCanSign; } catch (e) {}
  window.twSigAllowed = function (s) { var x = s && (s.h ? byH(s.h) : allSigs().filter(function (y) { return y.id === s.id || y.key === s.id; })[0]); return !!(x && canUse(x)); };
  try { twSigAllowed = window.twSigAllowed; } catch (e) {}

  /* the main picker: this company's signatures first, then every other one; 🔒 = ask the Master */
  window.twSignatoryOptions = function (sel) {
    var coEl = $i('tw-p-co') || $i('tw-lc-co') || document.querySelector('.overlay.on select[id$="-co"]'), coId = coEl ? coEl.value : '';
    var A = allSigs(), mine = A.filter(function (s) { return coId && s.coIds.indexOf(coId) >= 0; }), rest = A.filter(function (s) { return mine.indexOf(s) < 0; });
    var opt = function (s) { var ok = canUse(s), v = ok ? asOld(s).id : 'lock:' + s.h; return '<option value="' + E(v) + '"' + (ok && (v === sel || s.id === sel) ? ' selected' : '') + '>' + (ok ? '' : '🔒 ') + E(s.name || 'Signature') + (s.desig ? ' — ' + E(s.desig) : '') + (s.coIds.length ? ' (' + E(s.coIds.map(coName).filter(Boolean).join(', ').slice(0, 40)) + ')' : '') + (ok ? '' : ' — ask Master') + '</option>'; };
    return '<option value="">— No signature (sign by hand) —</option>'
      + (mine.length ? '<optgroup label="This company">' + mine.map(opt).join('') + '</optgroup>' : '')
      + (rest.length ? '<optgroup label="' + (mine.length ? 'Other signatures' : 'Signatures') + '">' + rest.map(opt).join('') + '</optgroup>' : '');
  };
  try { twSignatoryOptions = window.twSignatoryOptions; } catch (e) {}
  /* print studio & others: the company's own first, then every other usable one */
  window.twSigsOf = function (co) {
    var own = sigsOfOrig(co).filter(function (s) { var x = byH(hash(s.img)); return !x || canUse(x); });
    var hs = own.map(function (s) { return hash(s.img); });
    var others = usable().filter(function (s) { return hs.indexOf(s.h) < 0; }).map(function (s) { return { id: 'x:' + s.h, name: s.name, desig: s.desig, img: s.img, other: true }; });
    return own.concat(others);
  };
  /* work files */
  (function () { var t = setInterval(function () { if (!window.TWWF) return; clearInterval(t); TWWF.sigs = function () { return usable().map(function (s) { return { id: s.src === 'g' ? 'g:' + s.id : s.key, name: s.name, desig: s.desig, img: s.img, co: s.coIds.map(coName).join(', ') }; }); }; }, 500); })();

  /* picking a 🔒 signature → ask */
  document.addEventListener('change', function (e) {
    var s = e.target; if (!s || s.tagName !== 'SELECT' || String(s.value).indexOf('lock:') !== 0) return;
    var h = s.value.slice(5); s.value = ''; try { s.dispatchEvent(new Event('change', { bubbles: true })); } catch (x) {}
    twSigAsk(h);
  }, true);

  /* every use is logged */
  function logUse(img) {
    try {
      var s = byH(hash(img)); if (!s) return;
      var k = '__sigLog_' + s.h; if (window[k] && Date.now() - window[k] < 60000) return; window[k] = Date.now();
      var L = arr('sigUseLog'); L.push({ h: s.h, name: s.name, by: myName(), at: new Date().toISOString(), page: ((document.querySelector('.page.on') || {}).id || '').replace('p-', '') });
      if (L.length > 400) L.splice(0, L.length - 400);
      save(['sigUseLog']); if (!master()) try { audit('✍️ Signature of ' + s.name + ' used by ' + myName(), 'var(--warn)'); } catch (e) {}
    } catch (e) {}
  }
  ['twSignatureBlock', 'twSignatureBlockHtml'].forEach(function (fn) {
    var o = window[fn]; if (typeof o !== 'function') return;
    window[fn] = function () { var h = o.apply(this, arguments); try { var m = String(h).match(/<img src="([^"]+)" style="(?:max-)?height:(?:70|58)px/); if (m) logUse(m[1]); } catch (e) {} return h; };
    try { if (fn === 'twSignatureBlock') twSignatureBlock = window[fn]; else twSignatureBlockHtml = window[fn]; } catch (e) {}
  });

  /* ═════════════ asking & approving ═════════════ */
  function modal(id, title, body, foot, w) {
    var o = $i(id); if (o) o.remove();
    var m = document.createElement('div'); m.id = id; m.className = 'overlay on'; m.style.zIndex = 150700;
    m.innerHTML = '<div class="modal" style="max-width:' + (w || 520) + 'px;max-height:92vh;display:flex;flex-direction:column"><div class="modal-title">' + title + '</div><div style="overflow:auto;flex:1;min-height:0">' + body + '</div><div class="modal-footer">' + (foot || '') + '<button class="btn btn-ghost" onclick="document.getElementById(\'' + id + '\').remove()">Close</button></div></div>';
    document.body.appendChild(m); return m;
  }
  function masterMob() { var r = cfg().waRoute || {}; var x = r.docs || r.other || r.problems; return x && x.mob ? x.mob : (cfg().masterMobile || ''); }
  window.twSigAsk = function (h) {
    var s = byH(h); if (!s) return;
    var pend = (DB.sigRequests || []).filter(function (r) { return r && r.h === h && r.by === me() && r.status === 'Pending'; })[0];
    if (pend) return uiAlert('You already asked to use ' + s.name + '’s signature. The Master has not answered yet.');
    var m = modal('tw-sga', '🔒 Ask to use a signature', '<div style="display:flex;gap:12px;align-items:center;margin-bottom:10px"><div class="tw-sg-img"><img src="' + E(s.img) + '" alt=""></div><div><b>' + E(s.name) + '</b><div style="font-size:12px;color:var(--t3)">' + E(s.desig || '') + '</div></div></div>'
      + '<div class="fg"><label class="fl">For which document? <span class="req">*</span></label><input class="fi" id="tw-sga-f" data-nocaps placeholder="e.g. NDC letter for BURAQ 12 to Kandla port"></div>'
      + '<div class="fg"><label class="fl">I need it</label><select class="fi" id="tw-sga-s"><option value="once">today only</option><option value="always">always</option></select></div>'
      + '<label style="display:flex;gap:6px;align-items:center;font-size:12.5px"><input type="checkbox" id="tw-sga-w" checked> Also tell the Master on WhatsApp</label>',
      '<button class="btn btn-primary" id="tw-sga-go">Ask the Master</button>');
    $i('tw-sga-go').onclick = function () {
      var f = $i('tw-sga-f').value.trim(); if (!f) return uiAlert('Write which document it is for.');
      var r = { id: U(), h: h, name: s.name, by: me(), byName: myName(), for: f, scope: $i('tw-sga-s').value, at: new Date().toISOString(), status: 'Pending' };
      arr('sigRequests').push(r); save(['sigRequests'], '✍️ ' + myName() + ' asked to use ' + s.name + '’s signature — ' + f);
      m.remove(); toast('✍️ Asked the Master ✓ — you will see the answer here', 'var(--ok)');
      if ($i('tw-sga-w') && $i('tw-sga-w').checked !== false) { var n = String(masterMob()).replace(/\D/g, ''); if (n.length === 10) n = '91' + n; window.open('https://wa.me/' + n + '?text=' + encodeURIComponent('✍️ *Signature permission*\n' + myName() + ' wants to use *' + s.name + '*’s signature (' + (r.scope === 'always' ? 'always' : 'today only') + ')\nFor: ' + f + '\nOpen TugWatch to allow or refuse.'), '_blank'); }
    };
  };
  window.twSigDecide = function (id, how) {
    if (!master()) return uiAlert('Only the Master can allow signatures.');
    var r = (DB.sigRequests || []).filter(function (x) { return x && x.id === id; })[0]; if (!r || r.status !== 'Pending') return;
    r.status = how === 'no' ? 'Refused' : 'Allowed'; r.how = how; r.decidedBy = myName(); r.decidedAt = new Date().toISOString();
    if (how === 'once') arr('sigGrants').push({ id: U(), h: r.h, user: r.by, until: td(), by: myName(), at: r.decidedAt, req: r.id });
    if (how === 'always') { var a = always(); a[r.h] = a[r.h] || []; if (a[r.h].indexOf(r.by) < 0) a[r.h].push(r.by); }
    save(['sigRequests', 'sigGrants', 'masterConfig'], '✍️ ' + (how === 'no' ? 'Refused' : 'Allowed (' + (how === 'once' ? 'today only' : 'always') + ')') + ': ' + r.byName + ' → ' + r.name + '’s signature — ' + r.for);
    toast(how === 'no' ? 'Refused' : '✓ Allowed', how === 'no' ? 'var(--warn)' : 'var(--ok)');
    try { twBuildHome && twBuildHome(true); } catch (e) {} if ($i('p-signs') && $i('p-signs').classList.contains('on')) twRenderSigns();
  };
  window.twSigPerm = function (h) {
    if (!master()) return;
    var s = byH(h); if (!s) return; var A = accounts(), al = always()[h] || [];
    var m = modal('tw-sgp', '🔐 Who may always use ' + E(s.name) + '’s signature', '<div style="font-size:12.5px;color:var(--t3);margin-bottom:8px">Ticked people can use it any time. Everyone else has to ask you first. You can always use it.</div>'
      + A.map(function (a) { return '<label class="tw-sg-pp"><input type="checkbox" value="' + E(a.u) + '"' + (al.indexOf(a.u) >= 0 || s.allowed.indexOf(a.u) >= 0 ? ' checked' : '') + '> <b>' + E(a.name) + '</b> <small>' + E(a.u) + (a.role ? ' · ' + E(a.role) : '') + '</small></label>'; }).join('') || '<div class="empty">No staff logins.</div>',
      '<button class="btn btn-primary" id="tw-sgp-go">💾 Save</button>');
    $i('tw-sgp-go').onclick = function () {
      var on = [].filter.call(m.querySelectorAll('input[type=checkbox]'), function (c) { return c.checked; }).map(function (c) { return c.value; });
      always()[h] = on;
      /* old per-signature lists follow the same choice */
      if (s.src === 'g' && s.rec) s.rec.allowedUsers = on.slice();
      (DB.sigGrants || []).forEach(function (g) { if (g && g.h === h && on.indexOf(g.user) < 0 && g.until >= td()) g.until = ''; });
      save(['masterConfig', 'signatures', 'sigGrants'], '🔐 Signature permission changed: ' + s.name + ' → ' + (on.join(', ') || 'nobody (ask each time)'));
      m.remove(); twRenderSigns();
    };
  };

  /* tell the person when the Master answers */
  setInterval(function () {
    if (!window.CU || !window.DB) return;
    (DB.sigRequests || []).forEach(function (r) {
      if (!r || r.by !== me() || r.status === 'Pending') return;
      var k = 'tw_sgr_' + r.id; try { if (localStorage.getItem(k)) return; localStorage.setItem(k, '1'); } catch (e) { return; }
      toast(r.status === 'Allowed' ? '✅ The Master allowed ' + r.name + '’s signature (' + (r.how === 'always' ? 'always' : 'today') + ')' : '⛔ The Master refused ' + r.name + '’s signature', r.status === 'Allowed' ? 'var(--ok)' : 'var(--err)');
    });
  }, 4000);

  /* alerts + home card for the Master */
  if (typeof twAlertItems === 'function') {
    var oA = twAlertItems;
    twAlertItems = window.twAlertItems = function () {
      var l = oA.apply(this, arguments);
      try { if (master()) (DB.sigRequests || []).filter(function (r) { return r && r.status === 'Pending'; }).forEach(function (r) { l.push({ key: 'sigreq|' + r.id, kind: 'Approval', icon: '✍️', what: r.byName + ' asks to use ' + r.name + '’s signature (' + (r.scope === 'always' ? 'always' : 'today') + ') — ' + r.for, who: 'Office', date: String(r.at).slice(0, 10), days: 0, sev: 'urgent', page: 'signs', open: "go('signs')", ack: null }); }); } catch (e) {}
      return l;
    };
  }
  (function () { var t = setInterval(function () { if (!window.TWWORK || !TWWORK.homeCards) return; clearInterval(t); var o = TWWORK.homeCards; TWWORK.homeCards = function () { var h = o.apply(this, arguments); try { if (master()) { var P = (DB.sigRequests || []).filter(function (r) { return r && r.status === 'Pending'; }); if (P.length) h = '<div class="tw-home-card" style="border-color:#c4b5fd"><span>✍️</span><div><b>' + P.length + ' signature request' + (P.length === 1 ? '' : 's') + '</b>' + P.slice(0, 4).map(reqRow).join('') + '</div></div>' + h; } } catch (e) {} return h; }; }, 600); })();
  function reqRow(r) { var s = byH(r.h); return '<div class="tw-sg-req">' + (s ? '<img src="' + E(s.img) + '" alt="">' : '') + '<span><b>' + E(r.byName) + '</b> → ' + E(r.name) + ' <small>(' + (r.scope === 'always' ? 'always' : 'today') + ') · ' + E(r.for) + '</small></span><button class="btn btn-primary btn-sm" onclick="twSigDecide(\'' + r.id + '\',\'once\')">Allow today</button><button class="btn btn-outline btn-sm" onclick="twSigDecide(\'' + r.id + '\',\'always\')">Always</button><button class="btn btn-ghost btn-sm" onclick="twSigDecide(\'' + r.id + '\',\'no\')">Refuse</button></div>'; }

  /* ═════════════ stamps ═════════════ */
  function allStamps() {
    var out = [];
    cos().forEach(function (c) { var m = c.stampImage || c.stamp; if (m) out.push({ key: 'co:' + c.id, kind: 'main', co: c, name: 'Main stamp', img: clean(m) }); (c.extraStamps || []).filter(function (s) { return s && s.img; }).forEach(function (s) { out.push({ key: 'x:' + c.id + ':' + s.id, kind: 'extra', co: c, rec: s, name: s.name, img: clean(s.img) }); }); });
    (DB.stamps || []).filter(function (s) { return s && s.img; }).forEach(function (s) { out.push({ key: s.id, kind: 'gen', rec: s, name: s.name, img: clean(s.img), co: s.companyId ? cos().filter(function (c) { return c.id === s.companyId; })[0] : null }); });
    return out;
  }
  window.TWSIGN.stamps = allStamps;
  /* every stamp in every stamp picker (value = picture, as the newer pickers use; old ids still read) */
  var oStImg = window.twStampImg;
  window.twStampImg = function (id) { if (!id) return ''; if (/^(data:|https?:|blob:)/.test(id)) return id; var x = allStamps().filter(function (s) { return s.key === id || (s.rec && s.rec.id === id); })[0]; if (x) return x.img; return typeof oStImg === 'function' ? oStImg(id) : ''; };
  try { twStampImg = window.twStampImg; } catch (e) {}
  window.twStampOptions = function (sel, companyId) {
    var A = allStamps(), mine = A.filter(function (s) { return companyId && s.co && s.co.id === companyId; }), rest = A.filter(function (s) { return mine.indexOf(s) < 0; });
    var opt = function (s) { var v = s.kind === 'main' ? s.key : s.kind === 'gen' ? s.rec.id : s.img; return '<option value="' + E(v) + '"' + (sel && (sel === v || sel === s.img || sel === s.key) ? ' selected' : '') + '>' + E((s.co ? s.co.name + ' — ' : '') + s.name) + '</option>'; };
    return '<option value="">— No stamp —</option>' + (mine.length ? '<optgroup label="This company">' + mine.map(opt).join('') + '</optgroup>' : '') + (rest.length ? '<optgroup label="' + (mine.length ? 'Other stamps' : 'Stamps') + '">' + rest.map(opt).join('') + '</optgroup>' : '');
  };
  try { twStampOptions = window.twStampOptions; } catch (e) {}

  /* ═════════════ picture tidy: white background removed ═════════════ */
  function cleanPic(file, cb) {
    var rd = new FileReader();
    rd.onload = function () {
      var im = new Image();
      im.onload = function () {
        var k = Math.min(1, 700 / Math.max(im.width, im.height)), w = Math.round(im.width * k), h = Math.round(im.height * k);
        var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h);
        try { var d = x.getImageData(0, 0, w, h), p = d.data; for (var i = 0; i < p.length; i += 4) { var m = Math.min(p[i], p[i + 1], p[i + 2]); if (m > 225) p[i + 3] = 0; else if (m > 190) p[i + 3] = Math.round(p[i + 3] * (225 - m) / 35); } x.putImageData(d, 0, 0); } catch (e) {}
        cb(c.toDataURL('image/png'));
      };
      im.onerror = function () { cb(null); }; im.src = rd.result;
    };
    rd.readAsDataURL(file);
  }
  function drawPad(box) {
    box.innerHTML = '<canvas width="560" height="170" class="tw-sg-pad"></canvas><button type="button" class="btn btn-ghost btn-sm">Clear</button>';
    var c = box.querySelector('canvas'), x = c.getContext('2d'), down = false, last = null; x.lineWidth = 2.6; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#0b2a6b';
    var pos = function (e) { var r = c.getBoundingClientRect(), t = e.touches ? e.touches[0] : e; return [(t.clientX - r.left) * c.width / r.width, (t.clientY - r.top) * c.height / r.height]; };
    var st = function (e) { down = true; last = pos(e); e.preventDefault(); }, mv = function (e) { if (!down) return; var p = pos(e); x.beginPath(); x.moveTo(last[0], last[1]); x.lineTo(p[0], p[1]); x.stroke(); last = p; c.dataset.drawn = 1; e.preventDefault(); }, en = function () { down = false; };
    c.addEventListener('mousedown', st); c.addEventListener('mousemove', mv); window.addEventListener('mouseup', en);
    c.addEventListener('touchstart', st, { passive: false }); c.addEventListener('touchmove', mv, { passive: false }); c.addEventListener('touchend', en);
    box.querySelector('button').onclick = function () { x.clearRect(0, 0, c.width, c.height); delete c.dataset.drawn; };
    return c;
  }

  /* ═════════════ add / edit ═════════════ */
  window.twSigAdd = function (coId, editH) {
    if (!master()) return uiAlert('Only the Master adds signatures.');
    var ed = editH ? byH(editH) : null;
    var m = modal('tw-sgn', ed ? '✏️ Edit signature' : '✍️ Add a signature', '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div class="fg"><label class="fl">Name (as printed) <span class="req">*</span></label><input class="fi" id="tw-sgn-n" value="' + E(ed ? ed.name : '') + '"></div><div class="fg"><label class="fl">Designation</label><input class="fi" id="tw-sgn-d" value="' + E(ed ? ed.desig : '') + '" placeholder="Director / Master / Proprietor"></div></div>'
      + '<div class="fg"><label class="fl">Usually signs for (optional — it can still be used for any company)</label><div class="tw-sg-cos">' + cos().map(function (c) { return '<label><input type="checkbox" value="' + E(c.id) + '"' + ((ed ? ed.coIds.indexOf(c.id) >= 0 : coId === c.id) ? ' checked' : '') + '> ' + E(c.name) + '</label>'; }).join('') + '</div></div>'
      + (ed ? '<div class="tw-sg-img big"><img src="' + E(ed.img) + '"></div><div style="font-size:11.5px;color:var(--t3);margin:4px 0">To change the picture, upload or draw a new one below (or leave it).</div>' : '')
      + '<div style="display:flex;gap:6px;margin:6px 0"><button type="button" class="btn btn-sm btn-primary" id="tw-sgn-t1">📁 Upload picture</button><button type="button" class="btn btn-sm btn-outline" id="tw-sgn-t2">✏️ Draw</button></div>'
      + '<div id="tw-sgn-up"><input type="file" class="fi" id="tw-sgn-f" accept="image/*"><div style="font-size:11px;color:var(--t3);margin-top:4px">Sign on white paper and take a photo — the white is removed by itself.</div></div><div id="tw-sgn-dr" style="display:none"></div>',
      '<button class="btn btn-primary" id="tw-sgn-go">💾 Save signature</button>', 620);
    var pad = null, mode = 'up';
    $i('tw-sgn-t1').onclick = function () { mode = 'up'; $i('tw-sgn-up').style.display = ''; $i('tw-sgn-dr').style.display = 'none'; this.className = 'btn btn-sm btn-primary'; $i('tw-sgn-t2').className = 'btn btn-sm btn-outline'; };
    $i('tw-sgn-t2').onclick = function () { mode = 'dr'; $i('tw-sgn-up').style.display = 'none'; $i('tw-sgn-dr').style.display = ''; if (!pad) pad = drawPad($i('tw-sgn-dr')); this.className = 'btn btn-sm btn-primary'; $i('tw-sgn-t1').className = 'btn btn-sm btn-outline'; };
    $i('tw-sgn-go').onclick = function () {
      var name = $i('tw-sgn-n').value.trim(), desig = $i('tw-sgn-d').value.trim(), cs = [].filter.call(m.querySelectorAll('.tw-sg-cos input'), function (c) { return c.checked; }).map(function (c) { return c.value; });
      if (!name) return uiAlert('Write the name.');
      var fin = function (img) {
        if (!img && !ed) return uiAlert('Upload or draw the signature.');
        if (ed) {
          var r = ed.rec; r.name = name; r.desig = desig; if (img) r.img = img;
          if (ed.src === 'g') r.companies = cs; else if (ed.src === 'co' && ed.rec.id === 'legacy') { ed.co.signName = name; ed.co.signDesig = desig; if (img) ed.co.signatureImage = img; }
          if (img && img !== ed.img) { var a = always(); a[hash(img)] = a[ed.h] || []; }
          save(['signatures', 'companies', 'masterConfig'], '✍️ Signature edited: ' + name);
        } else {
          arr('signatures').push({ id: U(), name: name, desig: desig, img: img, companies: cs, allowedUsers: [], at: new Date().toISOString(), by: myName() });
          save(['signatures'], '✍️ Signature added: ' + name);
        }
        m.remove(); toast('✍️ Saved ✓', 'var(--ok)'); try { twRenderSigns(); } catch (e) {}
      };
      if (mode === 'dr') { if (!pad || !pad.dataset.drawn) return ed ? fin(null) : uiAlert('Draw the signature first.'); return fin(pad.toDataURL('image/png')); }
      var f = $i('tw-sgn-f').files[0]; if (!f) return fin(null);
      cleanPic(f, function (png) { if (!png) return uiAlert('Could not read the picture.'); fin(png); });
    };
  };
  window.twSigDel = function (h) {
    if (!master()) return; var s = byH(h); if (!s) return;
    var go = function () {
      try { recordToRecentDeletes(s.src === 'g' ? 'signatures' : 'companies', s.rec, 'Signature: ' + s.name, ''); } catch (e) {}
      DB.signatures = (DB.signatures || []).filter(function (x) { return !x || hash(x.img) !== h; });
      cos().forEach(function (c) { if (c.signatures) c.signatures = c.signatures.filter(function (x) { return !x || hash(x.img) !== h; }); if (c.signatureImage && hash(c.signatureImage) === h) { c.signatureImage = ''; c.signature = ''; } });
      delete always()[h];
      save(['signatures', 'companies', 'masterConfig'], '🗑 Signature deleted: ' + s.name + ' (kept in Recently deleted)'); twRenderSigns();
    };
    if (typeof uiConfirm === 'function') uiConfirm('Delete ' + s.name + '’s signature? It is kept in Recently deleted.', go); else if (confirm('Delete this signature?')) go();
  };
  window.twStampAdd2 = function (coId, editKey) {
    if (!(window.CU && /master|admin/.test(CU.role || ''))) return uiAlert('Only the Master / admin adds stamps.');
    var ed = editKey ? allStamps().filter(function (s) { return s.key === editKey; })[0] : null;
    var m = modal('tw-stn', ed ? '✏️ Edit stamp' : '🔵 Add a stamp', '<div class="fg"><label class="fl">Name of this stamp <span class="req">*</span></label><input class="fi" id="tw-stn-n" value="' + E(ed ? ed.name : '') + '" placeholder="e.g. Round seal / Received stamp / BURAQ 12 ship stamp"></div>'
      + (ed && ed.kind === 'main' ? '' : '<div class="fg"><label class="fl">Company</label><select class="fi" id="tw-stn-c"><option value="">Not for one company</option>' + cos().map(function (c) { return '<option value="' + E(c.id) + '"' + ((ed ? ed.co && ed.co.id === c.id : coId === c.id) ? ' selected' : '') + '>' + E(c.name) + '</option>'; }).join('') + '</select></div>')
      + (ed ? '<div class="tw-sg-img big"><img src="' + E(ed.img) + '"></div>' : '')
      + '<div class="fg"><label class="fl">Picture ' + (ed ? '(only to change it)' : '<span class="req">*</span>') + '</label><input class="fi" type="file" id="tw-stn-f" accept="image/*"><div style="font-size:11px;color:var(--t3);margin-top:4px">Stamp on white paper and take a photo — the white is removed by itself.</div></div>',
      '<button class="btn btn-primary" id="tw-stn-go">💾 Save stamp</button>');
    $i('tw-stn-go').onclick = function () {
      var name = $i('tw-stn-n').value.trim(), cEl = $i('tw-stn-c'), cid = cEl ? cEl.value : (ed && ed.co ? ed.co.id : ''); if (!name) return uiAlert('Give the stamp a name.');
      var fin = function (img) {
        if (!img && !ed) return uiAlert('Pick the picture of the stamp.');
        if (ed) {
          if (ed.kind === 'main') { if (img) { ed.co.stampImage = img; ed.co.stamp = img; } }
          else {
            var rec = ed.rec; rec.name = name; if (img) rec.img = img;
            var nowCo = ed.kind === 'extra' ? ed.co.id : (rec.companyId || '');
            if (nowCo !== cid) { /* moved to another company / general */
              if (ed.kind === 'extra') ed.co.extraStamps = (ed.co.extraStamps || []).filter(function (x) { return x !== rec; }); else DB.stamps = (DB.stamps || []).filter(function (x) { return x !== rec; });
              var to = cos().filter(function (c) { return c.id === cid; })[0]; if (to) to.extraStamps = (to.extraStamps || []).concat([rec]); else arr('stamps').push(Object.assign(rec, { companyId: '' }));
            }
          }
          save(['companies', 'stamps'], '🔵 Stamp edited: ' + name);
        } else {
          var rec2 = { id: U(), name: name, img: img, at: new Date().toISOString(), by: myName() }, co = cos().filter(function (c) { return c.id === cid; })[0];
          if (co) { if (!(co.stampImage || co.stamp)) { co.stampImage = img; co.stamp = img; } else co.extraStamps = (co.extraStamps || []).concat([rec2]); } else arr('stamps').push(Object.assign(rec2, { companyId: '' }));
          save(['companies', 'stamps'], '🔵 Stamp added: ' + name + (co ? ' (' + co.name + ')' : ''));
        }
        m.remove(); toast('🔵 Saved ✓', 'var(--ok)'); try { twRenderSigns(); } catch (e) {} try { if (typeof renderCompanies === 'function' && $i('p-companies') && $i('p-companies').classList.contains('on')) renderCompanies(); } catch (e) {}
      };
      var f = $i('tw-stn-f').files[0]; if (!f) return fin(null);
      cleanPic(f, function (png) { if (!png) return uiAlert('Could not read the picture.'); fin(png); });
    };
  };
  window.twStampDel2 = function (key) {
    var s = allStamps().filter(function (x) { return x.key === key; })[0]; if (!s || !master()) return;
    var go = function () {
      try { recordToRecentDeletes(s.kind === 'gen' ? 'stamps' : 'companies', s.rec || { name: s.name, img: s.img, co: s.co && s.co.id }, 'Stamp: ' + s.name, s.co ? s.co.name : ''); } catch (e) {}
      if (s.kind === 'main') { s.co.stampImage = ''; s.co.stamp = ''; var nx = (s.co.extraStamps || [])[0]; if (nx) { s.co.stampImage = nx.img; s.co.stamp = nx.img; s.co.extraStamps = s.co.extraStamps.slice(1); } }
      else if (s.kind === 'extra') s.co.extraStamps = (s.co.extraStamps || []).filter(function (x) { return x !== s.rec; });
      else DB.stamps = (DB.stamps || []).filter(function (x) { return x !== s.rec; });
      save(['companies', 'stamps'], '🗑 Stamp deleted: ' + s.name + ' (kept in Recently deleted)'); twRenderSigns();
    };
    if (typeof uiConfirm === 'function') uiConfirm('Delete the stamp “' + s.name + '”? It is kept in Recently deleted.', go); else if (confirm('Delete this stamp?')) go();
  };
  window.twStampMain = function (key) {
    var s = allStamps().filter(function (x) { return x.key === key; })[0]; if (!s || !s.co || s.kind !== 'extra') return;
    var c = s.co, old = c.stampImage || c.stamp; c.stampImage = s.img; c.stamp = s.img;
    c.extraStamps = (c.extraStamps || []).filter(function (x) { return x !== s.rec; }); if (old) c.extraStamps.unshift({ id: U(), name: 'Former main stamp', img: clean(old), at: new Date().toISOString(), by: myName() });
    save(['companies'], '⭐ Main stamp of ' + c.name + ' changed to ' + s.name); twRenderSigns();
  };

  /* ═════════════ the page ═════════════ */
  var SP = 'signs', F = { co: '', tab: 'sig' };
  (function () {
    var t = setInterval(function () {
      var dash = $i('p-dashboard'), anchor = document.querySelector('#sidebar .nav-item[data-page="letterhead-vault"]') || document.querySelector('#sidebar .nav-item[data-page="vault"]'); if (!dash || !anchor) return;
      if (!$i('p-' + SP)) { var d = document.createElement('div'); d.className = 'page'; d.id = 'p-' + SP; dash.parentNode.appendChild(d); }
      if (!document.querySelector('.nav-item[data-page="' + SP + '"]')) { var n = document.createElement('div'); n.className = 'nav-item'; n.setAttribute('data-page', SP); n.textContent = 'Stamps & signatures'; anchor.parentNode.insertBefore(n, anchor.nextSibling); }
      try { PAGE_HOOKS[SP] = 'twRenderSigns'; PAGE_TITLES[SP] = 'Stamps & signatures'; } catch (e) {}
      try { if (typeof SYSTEM_SEARCH_PAGES !== 'undefined') SYSTEM_SEARCH_PAGES.push({ name: 'Stamps & signatures', keywords: 'stamp seal signature sign permission authorised signatory', icon: '✍️', page: SP, sub: 'Stamps & signatures' }); } catch (e) {}
      clearInterval(t);
    }, 800);
  })();
  window.twSignsSet = function (k, v) { F[k] = v; twRenderSigns(); };
  window.twRenderSigns = function () {
    var p = $i('p-' + SP); if (!p) return;
    var S = allSigs(), T = allStamps(), R = (DB.sigRequests || []).filter(Boolean).slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; }), P = R.filter(function (r) { return r.status === 'Pending'; });
    var fs = function (x) { return !F.co || (x.coIds ? x.coIds.indexOf(F.co) >= 0 : x.co && x.co.id === F.co); };
    var h = '<div class="page-hdr" style="flex-wrap:wrap;gap:8px"><div><div class="page-hdr-title">✍️ Stamps & signatures</div><div style="font-size:12px;color:var(--t3)">Add as many as you want. Any signature can go on any document — ' + (master() ? 'you use all of them; others ask you first.' : 'the ones with 🔒 need the Master’s permission.') + '</div></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><select class="fi" style="width:auto" onchange="twSignsSet(\'co\',this.value)"><option value="">All companies</option>' + cos().map(function (c) { return '<option value="' + E(c.id) + '"' + (F.co === c.id ? ' selected' : '') + '>' + E(c.name) + '</option>'; }).join('') + '</select>'
      + (master() ? '<button class="btn btn-primary" onclick="twSigAdd(\'' + E(F.co) + '\')">✍️ ＋ Signature</button>' : '') + (window.CU && /master|admin/.test(CU.role || '') ? '<button class="btn btn-primary" onclick="twStampAdd2(\'' + E(F.co) + '\')">🔵 ＋ Stamp</button>' : '') + '</div></div>'
      + '<div class="tw-sg-tabs">' + [['sig', '✍️ Signatures (' + S.filter(fs).length + ')'], ['st', '🔵 Stamps (' + T.filter(fs).length + ')'], ['req', '🔐 Requests' + (P.length ? ' (' + P.length + ' waiting)' : '')], ['log', '🧾 Used by']].map(function (t) { return '<button class="btn btn-sm ' + (F.tab === t[0] ? 'btn-primary' : 'btn-outline') + '" onclick="twSignsSet(\'tab\',\'' + t[0] + '\')">' + t[1] + '</button>'; }).join('') + '</div>';
    if (F.tab === 'sig') {
      var list = S.filter(fs);
      h += list.length ? '<div class="tw-sg-grid">' + list.map(function (s) {
        var ok = canUse(s), al = (always()[s.h] || []).concat(s.allowed).filter(function (v, i, a) { return a.indexOf(v) === i; });
        return '<div class="tw-sg-card' + (ok ? '' : ' locked') + '"><div class="tw-sg-img"><img src="' + E(s.img) + '" alt="" loading="lazy">' + (ok ? '' : '<span class="tw-sg-lock">🔒</span>') + '</div><b>' + E(s.name || '—') + '</b><small>' + E(s.desig || '') + '</small>'
          + '<div class="tw-sg-tags">' + (s.coIds.length ? s.coIds.map(function (c) { return '<span>' + E(coName(c)) + '</span>'; }).join('') : '<span>any company</span>') + '</div>'
          + (master() ? '<div class="tw-sg-who">' + (al.length ? '✅ always: ' + E(al.join(', ')) : '🔐 everyone asks you') + '</div><div class="tw-sg-act"><button class="btn btn-outline btn-sm" onclick="twSigPerm(\'' + s.h + '\')">🔐 Who may use</button><button class="btn btn-ghost btn-sm" onclick="twSigAdd(\'\',\'' + s.h + '\')">✏️</button><button class="btn btn-ghost btn-sm" onclick="twSigDel(\'' + s.h + '\')">🗑</button></div>' : '<div class="tw-sg-act">' + (ok ? '<span style="color:#16a34a;font-weight:700;font-size:12px">✓ You may use it</span>' : '<button class="btn btn-primary btn-sm" onclick="twSigAsk(\'' + s.h + '\')">🔒 Ask to use</button>') + '</div>')
          + '</div>';
      }).join('') + '</div>' : '<div class="empty" style="padding:40px">No signatures' + (F.co ? ' for this company' : '') + ' yet.</div>';
    } else if (F.tab === 'st') {
      var ls = T.filter(fs);
      h += ls.length ? '<div class="tw-sg-grid">' + ls.map(function (s) {
        return '<div class="tw-sg-card"><div class="tw-sg-img st"><img src="' + E(s.img) + '" alt="" loading="lazy"></div><b>' + E(s.name) + (s.kind === 'main' ? ' ⭐' : '') + '</b><small>' + E(s.co ? s.co.name : 'Not for one company') + '</small>'
          + (window.CU && /master|admin/.test(CU.role || '') ? '<div class="tw-sg-act">' + (s.kind === 'extra' ? '<button class="btn btn-outline btn-sm" onclick="twStampMain(\'' + E(s.key) + '\')" title="Use as the main stamp of this company">⭐ Main</button>' : '') + '<button class="btn btn-ghost btn-sm" onclick="twStampAdd2(\'\',\'' + E(s.key) + '\')">✏️</button>' + (master() ? '<button class="btn btn-ghost btn-sm" onclick="twStampDel2(\'' + E(s.key) + '\')">🗑</button>' : '') + '</div>' : '') + '</div>';
      }).join('') + '</div>' : '<div class="empty" style="padding:40px">No stamps' + (F.co ? ' for this company' : '') + ' yet.</div>';
    } else if (F.tab === 'req') {
      var mine = master() ? R : R.filter(function (r) { return r.by === me(); });
      h += mine.length ? mine.map(function (r) { return r.status === 'Pending' && master() ? '<div class="tw-sg-rq">' + reqRow(r) + '<small>' + E(String(r.at).slice(0, 16).replace('T', ' ')) + '</small></div>' : '<div class="tw-sg-rq done"><span>' + (r.status === 'Allowed' ? '✅' : r.status === 'Refused' ? '⛔' : '⏳') + '</span><div><b>' + E(r.byName) + '</b> → ' + E(r.name) + ' <small>' + E(r.for) + '</small><div style="font-size:11.5px;color:var(--t3)">' + E(String(r.at).slice(0, 16).replace('T', ' ')) + ' · ' + E(r.status) + (r.how ? ' (' + (r.how === 'once' ? 'today only' : r.how === 'always' ? 'always' : '') + ')' : '') + (r.decidedBy ? ' by ' + E(r.decidedBy) : '') + '</div></div></div>'; }).join('') : '<div class="empty" style="padding:30px">No requests.</div>';
    } else {
      var Lg = (DB.sigUseLog || []).filter(Boolean).slice().reverse().slice(0, 150);
      h += Lg.length ? '<table class="tw-sg-tb"><tr><th>When</th><th>Signature</th><th>Used by</th><th>Page</th></tr>' + Lg.map(function (x) { return '<tr><td>' + E(String(x.at).slice(0, 16).replace('T', ' ')) + '</td><td>' + E(x.name) + '</td><td>' + E(x.by) + '</td><td>' + E(x.page) + '</td></tr>'; }).join('') + '</table>' : '<div class="empty" style="padding:30px">No signature used yet.</div>';
    }
    p.innerHTML = h;
  };

  /* buttons in the company form and on the old signature window */
  setInterval(function () {
    var z = $i('co-stamp-dropzone'); if (z && !$i('tw-co-sg') && z.offsetParent) {
      var idEl = document.getElementById('co-id'), coId = idEl ? idEl.value : '';
      var n = allStamps().filter(function (s) { return s.co && s.co.id === coId; }).length, k = allSigs().filter(function (s) { return s.coIds.indexOf(coId) >= 0; }).length;
      z.insertAdjacentHTML('afterend', '<div id="tw-co-sg" class="tw-co-sg"><span>🔵 ' + n + ' stamp' + (n === 1 ? '' : 's') + ' · ✍️ ' + k + ' signature' + (k === 1 ? '' : 's') + ' for this company</span>' + (coId ? '<button type="button" class="btn btn-outline btn-sm" onclick="twStampAdd2(\'' + E(coId) + '\')">＋ Stamp</button>' + (master() ? '<button type="button" class="btn btn-outline btn-sm" onclick="twSigAdd(\'' + E(coId) + '\')">＋ Signature</button>' : '') : '') + '<button type="button" class="btn btn-ghost btn-sm" onclick="go(\'signs\');var o=document.querySelector(\'.overlay.on\');if(o&&typeof closeModal===\'function\')closeModal(o.id)">See all</button></div>');
    }
    var sm = $i('tw-sig-modal'); if (sm && !sm.querySelector('.tw-sg-goto')) { var hd = sm.querySelector('.modal-hdr, .modal-title'); if (hd) hd.insertAdjacentHTML('afterend', '<div class="tw-sg-goto"><button class="btn btn-primary btn-sm" onclick="this.closest(\'.overlay\').remove();go(\'signs\')">✍️ Open Stamps & signatures (all of them, permissions, requests)</button></div>'); }
  }, 900);

  var st = document.createElement('style');
  st.textContent = '.tw-sg-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 12px}.tw-sg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}'
    + '.tw-sg-card{border:1px solid var(--b1);border-radius:14px;padding:10px;background:var(--bg1,#fff);display:flex;flex-direction:column;gap:3px}.tw-sg-card b{font-size:13.5px}.tw-sg-card small{font-size:11.5px;color:var(--t3)}.tw-sg-card.locked .tw-sg-img img{filter:blur(3px) grayscale(1);opacity:.6}'
    + '.tw-sg-img{position:relative;height:96px;border-radius:10px;display:flex;align-items:center;justify-content:center;background:repeating-conic-gradient(#f1f5f9 0% 25%,#fff 0% 50%) 50%/16px 16px;margin-bottom:4px;overflow:hidden}.tw-sg-img img{max-width:92%;max-height:86px;object-fit:contain}.tw-sg-img.big{height:110px;width:100%}.tw-sg-lock{position:absolute;font-size:26px}'
    + '.tw-sga .tw-sg-img,#tw-sga .tw-sg-img{width:140px;height:70px;flex:0 0 140px}'
    + '.tw-sg-tags{display:flex;flex-wrap:wrap;gap:3px}.tw-sg-tags span{font-size:10.5px;background:var(--s2,#f1f5f9);border-radius:999px;padding:1px 7px}.tw-sg-who{font-size:11.5px;color:var(--t2)}.tw-sg-act{display:flex;gap:4px;flex-wrap:wrap;margin-top:4px}'
    + '.tw-sg-cos{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12.5px}.tw-sg-pad{width:100%;height:170px;border:1.5px dashed var(--b2);border-radius:10px;background:#fff;touch-action:none;cursor:crosshair}'
    + '.tw-sg-pp{display:flex;gap:8px;align-items:center;padding:6px 0;border-bottom:1px dashed var(--b1);font-size:13px}.tw-sg-pp small{color:var(--t3)}'
    + '.tw-sg-req{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:6px 0;border-bottom:1px dashed var(--b1);font-size:12.5px}.tw-sg-req img{width:60px;height:30px;object-fit:contain;background:#fff;border-radius:6px}.tw-sg-req>span{flex:1;min-width:160px}.tw-sg-req small{color:var(--t3)}'
    + '.tw-sg-rq{border:1px solid var(--b1);border-radius:12px;padding:8px 12px;margin-bottom:6px;background:var(--bg1,#fff)}.tw-sg-rq.done{display:flex;gap:10px;align-items:center}.tw-sg-rq>small{font-size:11px;color:var(--t3)}'
    + '.tw-sg-tb{width:100%;border-collapse:collapse;font-size:12.5px}.tw-sg-tb th,.tw-sg-tb td{text-align:left;padding:6px 8px;border-bottom:1px solid var(--b1)}'
    + '.tw-co-sg{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:6px 0 0;font-size:12px;color:var(--t2);background:var(--s2,#f8fafc);border-radius:10px;padding:6px 10px}.tw-co-sg span{flex:1}.tw-sg-goto{margin:6px 0 10px}'
    + '[data-theme=dark] .tw-sg-card,[data-theme=dark] .tw-sg-rq{background:#111827;border-color:#1f2937}[data-theme=dark] .tw-sg-img{background:repeating-conic-gradient(#e5e7eb 0% 25%,#f8fafc 0% 50%) 50%/16px 16px}';
  document.head.appendChild(st);
})();
