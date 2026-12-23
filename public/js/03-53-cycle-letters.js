/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.43 — Doc Cycles: request letters and forms inside a step
   • Edit cycle: each step gets "📝 Letters & forms for this step" — pick a saved format from
     Letter & Email Formats, or write the text here. Blank forms (PDF / Word) still go in Reference files.
   • Open cycle: each letter has ✍️ Prepare & print (vessel, company, authority, date filled in for you;
     anything else asked once), ⬆ Signed copy (scan after signing / stamping), 👁 View. Status per letter.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function uidL() { return typeof uid === 'function' ? uid() : '_' + Math.random().toString(36).slice(2, 9); }
  function fd(d) { try { return fmtDate(d); } catch (e) { return d; } }
  function todayS() { try { return today(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function cycOf(id) { return (DB.docCycles || []).filter(function (c) { return c && c.id === id; })[0]; }
  function saveC() { try { saveDB(); } catch (e) {} try { if (typeof syncCollectionToCloud === 'function') syncCollectionToCloud('docCycles'); } catch (e) {} }
  function formats() { return (DB.letterFormats || []).filter(Boolean); }

  /* ───────────── edit cycle: letters per step ───────────── */
  function lettersHtml(n, list) {
    return (list || []).map(function (l, i) {
      return '<div class="tw-cl-row" data-i="' + i + '" style="border:1px solid var(--b2);border-radius:8px;padding:8px;margin-top:6px;background:var(--bg1,#fff)">'
        + '<div style="display:flex;gap:6px;align-items:center"><input class="form-input tw-cl-t" style="flex:1;font-size:11.5px;font-weight:600" placeholder="Letter title, e.g. Request letter to MMD" value="' + E(l.title) + '">'
        + '<button type="button" class="btn btn-ghost btn-sm" style="color:var(--err)" onclick="twClDel(' + n + ',' + i + ')">✕</button></div>'
        + '<textarea class="form-input tw-cl-c" rows="5" style="font-size:11px;margin-top:6px" placeholder="Letter text. You can use {{VESSEL_NAME}} {{IMO}} {{OFFICIAL_NO}} {{FLAG}} {{PORT_OF_REGISTRY}} {{GRT}} {{NRT}} {{OWNER_NAME}} {{COMPANY}} {{COMPANY_ADDRESS}} {{AUTHORITY}} {{DATE}} — they are filled in when you prepare it.">' + E(l.content) + '</textarea></div>';
    }).join('');
  }
  function readLetters(n) {
    var box = $i('cstep-letters-' + n); if (!box) return null;
    var old = []; try { old = JSON.parse(box.getAttribute('data-old') || '[]'); } catch (e) {}
    return Array.prototype.map.call(box.querySelectorAll('.tw-cl-row'), function (r, i) {
      var o = old[+r.getAttribute('data-i')] || {};
      return Object.assign({}, o, { id: o.id || uidL(), title: r.querySelector('.tw-cl-t').value.trim() || 'Letter ' + (i + 1), content: r.querySelector('.tw-cl-c').value });
    });
  }
  function redraw(n, list) {
    var box = $i('cstep-letters-' + n); if (!box) return;
    box.setAttribute('data-old', JSON.stringify(list)); box.innerHTML = lettersHtml(n, list);
  }
  window.twClAdd = function (n) {
    var list = readLetters(n) || [], sel = $i('cstep-lfmt-' + n), f = sel && sel.value ? formats().filter(function (x) { return x.id === sel.value; })[0] : null;
    list.push({ id: uidL(), title: f ? f.title : '', content: f ? (f.content || '') : '', fmtId: f ? f.id : '' });
    redraw(n, list); if (sel) sel.value = '';
  };
  window.twClDel = function (n, i) { var list = readLetters(n) || []; list.splice(i, 1); redraw(n, list); };

  if (typeof appendCycleStepUI === 'function') {
    var oApp = appendCycleStepUI;
    appendCycleStepUI = window.appendCycleStepUI = function (step, index) {
      var r = oApp.apply(this, arguments);
      try {
        var divs = document.querySelectorAll('#cyc-steps-list .cyc-step-ui'), div = divs[divs.length - 1], n = div.dataset.stepn;
        var opts = formats().map(function (f) { return '<option value="' + E(f.id) + '">' + E(f.title) + (f.cat ? ' — ' + E(f.cat) : '') + '</option>'; }).join('');
        var sec = document.createElement('div');
        sec.style.cssText = 'margin-top:10px;padding-top:10px;border-top:1px dashed var(--b2)';
        sec.innerHTML = '<label style="font-size:9px;font-weight:700;color:#7c3aed;text-transform:uppercase;letter-spacing:.5px;display:block;margin-bottom:6px">📝 Letters & forms to prepare in this step</label>'
          + '<div style="display:flex;gap:6px;flex-wrap:wrap"><select class="form-input" id="cstep-lfmt-' + n + '" style="flex:1;min-width:200px;font-size:11px"><option value="">— start from a saved format (Letter & Email Formats) —</option>' + opts + '</select>'
          + '<button type="button" class="btn btn-outline btn-sm" onclick="twClAdd(' + n + ')">＋ Add letter</button></div>'
          + '<div id="cstep-letters-' + n + '"></div>'
          + '<div style="font-size:10px;color:var(--t3);margin-top:4px">Blank government forms (PDF / Word) → attach them under Reference files above; upload the filled copy from the cycle later.</div>';
        div.appendChild(sec);
        redraw(n, (step && step.letters) || []);
      } catch (e) { console.warn('cycle letters UI', e); }
      return r;
    };
    try { eval('appendCycleStepUI = window.appendCycleStepUI'); } catch (e) {}
  }
  if (typeof getCycleSteps === 'function') {
    var oGet = getCycleSteps;
    getCycleSteps = window.getCycleSteps = function () {
      var steps = oGet.apply(this, arguments);
      try {
        document.querySelectorAll('.cyc-step-ui').forEach(function (div, i) { var L = readLetters(div.dataset.stepn); if (L && steps[i]) steps[i].letters = L; });
      } catch (e) { console.warn('cycle letters read', e); }
      return steps;
    };
    try { eval('getCycleSteps = window.getCycleSteps'); } catch (e) {}
  }
  /* saving an edited cycle must not lose letters already prepared / signed copies (kept by letter id) */
  if (typeof saveCycle === 'function') {
    var oSave = saveCycle;
    saveCycle = window.saveCycle = function () {
      var before = {}; (DB.docCycles || []).forEach(function (c) { if (c) before[c.id] = JSON.parse(JSON.stringify(c.steps || [])); });
      var r = oSave.apply(this, arguments);
      try {
        (DB.docCycles || []).forEach(function (c) {
          var old = before[c.id]; if (!c || !old) return;
          var byId = {}; old.forEach(function (s) { (s.letters || []).forEach(function (l) { byId[l.id] = l; }); });
          (c.steps || []).forEach(function (s, i) {
            (s.letters || []).forEach(function (l) { var o = byId[l.id]; if (o) { ['prepared', 'preparedAt', 'preparedBy', 'text', 'files'].forEach(function (k) { if (o[k] !== undefined && l[k] === undefined) l[k] = o[k]; }); } });
            if (old[i] && old[i].letterFiles && !s.letterFiles) s.letterFiles = old[i].letterFiles;
          });
        });
        saveC();
      } catch (e) { console.warn('cycle letters keep', e); }
      return r;
    };
    try { eval('saveCycle = window.saveCycle'); } catch (e) {}
  }

  /* ───────────── fill placeholders ───────────── */
  function fills(cyc, step) {
    var v = cyc.vesselId ? (DB.vessels || []).filter(function (x) { return x && x.id === cyc.vesselId; })[0] || {} : {};
    var co = null; try { co = (DB.companies || []).filter(function (c) { return c && v.company && (c.id === v.company || c.name === v.company); })[0] || getActiveOrFirstCompany(); } catch (e) {}
    co = co || {};
    return Object.assign({
      VESSEL_NAME: v.name, VESSEL: v.name, IMO: v.imo, OFFICIAL_NO: v.officialNo || v.regNum, REG_NO: v.regNum || v.officialNo, FLAG: v.flag, PORT_OF_REGISTRY: v.portreg, PORT: v.portreg,
      GRT: v.grt, NRT: v.nrt, DWT: v.dwt, LOA: v.len, BREADTH: v.bre, DEPTH: v.hgt, BUILT: v.built, CALLSIGN: v.callsign, MMSI: v.mmsi, CLASS: v.classSociety,
      OWNER_NAME: v.ownerName || co.name, OWNER: v.ownerName || co.name, MANAGER: v.managerName, COMPANY: co.name, COMPANY_ADDRESS: co.address || co.addr, GST: co.gst, PAN: co.pan, COMPANY_EMAIL: co.email, COMPANY_PHONE: co.phone,
      AUTHORITY: cyc.authority, CYCLE: cyc.name, STEP: step && step.title, DATE: fd(todayS()), CURRENT_DATE: fd(todayS()), MASTER: (function () { var m = (DB.crew || []).filter(function (c) { return c && c.vessel === v.id && /master|captain/i.test(c.role || '') && !c.signOff; })[0]; return m ? m.name : ''; })()
    }, typeof twCocFills === 'function' && v.id ? twCocFills(v.id) : {});
  }
  function apply(text, map) {
    return String(text || '').replace(/\{\{\s*([A-Z0-9_ ]+)\s*\}\}|\[([A-Z][A-Z0-9_]+)\]/g, function (all, a, b) { var k = (a || b).trim().replace(/\s+/g, '_'); return map[k] != null && map[k] !== '' ? String(map[k]) : all; });
  }
  function leftOver(text) { var s = {}, m, re = /\{\{\s*([A-Z0-9_ ]+)\s*\}\}|\[([A-Z][A-Z0-9_]+)\]/g; while ((m = re.exec(text))) s[(m[1] || m[2]).trim()] = 1; return Object.keys(s); }

  window.twClPrepare = function (cycId, si, li) {
    var cyc = cycOf(cycId), step = cyc && cyc.steps[si], l = step && (step.letters || [])[li]; if (!l) return;
    var text = apply(l.text || l.content, fills(cyc, step)), miss = leftOver(text);
    var go = function (t) {
      if (typeof twOpenLetterComposer !== 'function') { uiAlert('Letter printing is not available.'); return; }
      twOpenLetterComposer(t, l.title);
      var pb = document.querySelector('#tw-letter-comp .btn-primary');
      if (pb) pb.addEventListener('click', function () {
        var c = cycOf(cycId), s = c && c.steps[si], L = s && (s.letters || [])[li]; if (!L) return;
        var body = $i('tw-lc-body'); L.text = body ? body.innerText : t; L.prepared = true; L.preparedAt = new Date().toISOString(); L.preparedBy = window.CU ? CU.name : '';
        if (s.status === 'pending') s.status = 'inprog';
        saveC(); setTimeout(function () { if ($i('m-cycle-detail') && $i('m-cycle-detail').classList.contains('on')) openCycleDetail(cycId, si); }, 400);
      }, true);
    };
    if (!miss.length) return go(text);
    var o = $i('tw-clfill'); if (o) o.remove();
    var w = document.createElement('div'); w.id = 'tw-clfill'; w.className = 'overlay on'; w.style.zIndex = 129000;
    w.innerHTML = '<div class="modal" style="max-width:520px"><div class="modal-title">✍️ ' + E(l.title) + '</div><div class="modal-sub">Fill in what TugWatch does not know yet (leave empty to type it in the letter).</div>'
      + miss.map(function (k) { return '<div class="fg"><label class="fl">' + E(k.replace(/_/g, ' ').toLowerCase().replace(/^./, function (c) { return c.toUpperCase(); })) + '</label><input class="fi" data-k="' + E(k) + '"></div>'; }).join('')
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-clfill\').remove()">Cancel</button><button class="btn btn-primary" id="tw-clfill-ok">Continue →</button></div></div>';
    document.body.appendChild(w);
    $i('tw-clfill-ok').onclick = function () { var m = {}; w.querySelectorAll('[data-k]').forEach(function (i) { if (i.value.trim()) m[i.getAttribute('data-k')] = i.value.trim(); }); w.remove(); go(apply(text, m)); };
  };
  window.twClUpload = function (cycId, si, li) {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.pdf,image/*,.doc,.docx'; inp.multiple = true; inp.style.display = 'none'; document.body.appendChild(inp);
    inp.onchange = function () {
      var files = Array.prototype.slice.call(inp.files || []); inp.remove(); if (!files.length) return;
      var i = 0; (function next() {
        if (i >= files.length) { saveC(); toast('Signed copy saved ✓', 'var(--ok)'); openCycleDetail(cycId, si); return; }
        var f = files[i++]; toast('Uploading ' + f.name + '…');
        uploadAttachment(f, 'docCycles/' + cycId, function (res) {
          var c = cycOf(cycId), s = c && c.steps[si], L = s && (s.letters || [])[li];
          if (res && L) { L.files = (L.files || []).concat([{ name: res.name || f.name, url: res.url || '', data: res.url ? undefined : res.data, type: res.type || f.type, at: new Date().toISOString(), by: window.CU ? CU.name : '' }]); L.signed = true; }
          next();
        });
      })();
    };
    inp.click();
  };
  window.twClView = function (cycId, si, li, fi) { var c = cycOf(cycId), L = c && c.steps[si] && c.steps[si].letters[li], f = L && L.files && L.files[fi]; if (f) twViewFile(f.url || f.data, f.name); };
  window.twClAddDetail = function (cycId, si) {
    var c = cycOf(cycId), s = c && c.steps[si]; if (!s) return;
    var o = $i('tw-cladd'); if (o) o.remove();
    var w = document.createElement('div'); w.id = 'tw-cladd'; w.className = 'overlay on'; w.style.zIndex = 128000;
    w.innerHTML = '<div class="modal" style="max-width:600px"><div class="modal-title">📝 Add a letter to “' + E(s.title) + '”</div>'
      + '<div class="fg"><label class="fl">Start from a saved format</label><select class="fi" id="tw-cla-f"><option value="">— write it here —</option>' + formats().map(function (f) { return '<option value="' + E(f.id) + '">' + E(f.title) + '</option>'; }).join('') + '</select></div>'
      + '<div class="fg"><label class="fl">Title</label><input class="fi" id="tw-cla-t" placeholder="e.g. Request letter to MMD for survey"></div>'
      + '<div class="fg"><label class="fl">Text</label><textarea class="fi" id="tw-cla-c" rows="9" placeholder="To,\nThe Principal Officer, {{AUTHORITY}}\n\nSub: … for {{VESSEL_NAME}} (IMO {{IMO}})"></textarea></div>'
      + '<label style="display:flex;gap:6px;font-size:12.5px"><input type="checkbox" id="tw-cla-save"> Also save it in Letter & Email Formats for next time</label>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-cladd\').remove()">Cancel</button><button class="btn btn-primary" id="tw-cla-ok">Add</button></div></div>';
    document.body.appendChild(w);
    $i('tw-cla-f').onchange = function () { var f = formats().filter(function (x) { return x.id === this.value; }, this)[0]; if (f) { $i('tw-cla-t').value = f.title || ''; $i('tw-cla-c').value = f.content || ''; } };
    $i('tw-cla-ok').onclick = function () {
      var t = $i('tw-cla-t').value.trim(), cn = $i('tw-cla-c').value; if (!t) { uiAlert('Give the letter a title'); return; }
      var cc = cycOf(cycId), ss = cc.steps[si]; ss.letters = (ss.letters || []).concat([{ id: uidL(), title: t, content: cn, fmtId: $i('tw-cla-f').value }]);
      if ($i('tw-cla-save').checked && !$i('tw-cla-f').value) { DB.letterFormats = DB.letterFormats || []; DB.letterFormats.push({ id: uidL(), title: t, cat: 'Doc Cycles', content: cn, vars: leftOver(cn), _by: window.CU ? CU.name : '', _ts: new Date().toLocaleString('en-IN') }); }
      saveC(); w.remove(); openCycleDetail(cycId, si);
    };
  };

  /* ───────────── cycle detail: letters panel per step ───────────── */
  if (typeof openCycleDetail === 'function') {
    var oOpen = openCycleDetail;
    openCycleDetail = window.openCycleDetail = function (cycId, focusStep) {
      var r = oOpen.apply(this, arguments);
      try {
        var cyc = cycOf(cycId), body = $i('cycle-detail-body'); if (!cyc || !body) return r;
        var boxes = Array.prototype.filter.call(body.querySelectorAll(':scope > div > div'), function (d) { return /border:2px solid/.test(d.getAttribute('style') || ''); });
        cyc.steps.forEach(function (s, si) {
          var box = boxes[si]; if (!box) return;
          var L = s.letters || [];
          var html = '<div style="margin-top:10px;padding:10px;border-radius:8px;background:#faf5ff;border:1px solid #e9d5ff"><div style="display:flex;justify-content:space-between;align-items:center;gap:6px"><div style="font-size:9px;font-weight:700;color:#7c3aed;text-transform:uppercase;letter-spacing:.5px">📝 Letters & forms (' + L.length + ')</div>'
            + '<button class="btn btn-ghost btn-sm" style="font-size:10px" onclick="twClAddDetail(\'' + cycId + '\',' + si + ')">＋ Add letter</button></div>'
            + (L.length ? L.map(function (l, li) {
              var st = l.signed ? '<span class="chip chip-ok" style="font-size:9.5px">✅ Signed copy on file</span>' : l.prepared ? '<span class="chip chip-warn" style="font-size:9.5px">🖨 Prepared ' + fd((l.preparedAt || '').slice(0, 10)) + ' — upload the signed copy</span>' : '<span class="chip" style="font-size:9.5px">⬜ Not prepared</span>';
              return '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap;border-top:1px solid #ede9fe;padding:7px 0 2px;margin-top:6px"><div><div style="font-size:12px;font-weight:700">' + E(l.title) + '</div>' + st
                + (l.files || []).map(function (f, fi) { return ' <a href="#" style="font-size:10.5px" onclick="twClView(\'' + cycId + '\',' + si + ',' + li + ',' + fi + ');return false">👁 ' + E(f.name) + '</a>'; }).join('') + '</div>'
                + '<div style="display:flex;gap:5px"><button class="btn btn-primary btn-sm" style="font-size:10px" onclick="twClPrepare(\'' + cycId + '\',' + si + ',' + li + ')">✍️ Prepare & print</button><button class="btn btn-outline btn-sm" style="font-size:10px" onclick="twClUpload(\'' + cycId + '\',' + si + ',' + li + ')">⬆ Signed copy</button></div></div>';
            }).join('') : '<div style="font-size:11px;color:var(--t3);margin-top:6px">No letters for this step. Add one if the authority asks for a request letter or a filled form.</div>')
            + '</div>';
          var notes = box.querySelector('textarea[onchange*="updateCycleStepNotes"]');
          if (notes && notes.parentNode) notes.parentNode.insertAdjacentHTML('beforebegin', html); else box.insertAdjacentHTML('beforeend', html);
        });
      } catch (e) { console.warn('cycle letters detail', e); }
      return r;
    };
    try { eval('openCycleDetail = window.openCycleDetail'); } catch (e) {}
  }
})();
