/* ═══════════════════════════════════════════════════════════════════════
   9.78
   💾 Backup by e-mail (+ Google Drive): the nightly cloud backup is also
      e-mailed; a one-time script in your Google account saves each one
      into a "TugWatch Backups" folder on Drive. Restore accepts the
      e-mailed .json.gz directly.
   🎙 Voice notes in tasks: speak the task (typed for you, Chrome / Edge /
      Safari / phones) and / or record a voice note that is attached to
      the task or to a staff update, with a ▶ player in the list.
   📷 Scan-to-fill: in any entry form, photograph or pick a bill,
      certificate, invoice, policy, RC… TugWatch reads it ON THE DEVICE
      (nothing is sent anywhere) and offers the numbers, dates, amounts,
      GSTIN, PAN, phone, e-mail, number plate for the matching boxes.
═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function $i(id) { return document.getElementById(id); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function isMaster() { return !!(window.CU && CU.role === 'master'); }

  /* ═════════════ 💾 BACKUP ═════════════ */
  if (typeof twDigestCard === 'function') {
    var oC = twDigestCard;
    window.twDigestCard = twDigestCard = function () {
      var r = oC.apply(this, arguments);
      try {
        var box = $i('tw-digest-box'), save = box && box.querySelector('[onclick^="twDigestSave"]'); if (!save || $i('tw-dg-bk')) return r;
        var c = twDigestCfg();
        save.parentNode.insertAdjacentHTML('beforebegin', '<div style="border-top:1px dashed var(--b2);margin:6px 0 10px;padding-top:10px;display:grid;gap:6px">'
          + '<label style="font-size:12px;display:flex;gap:6px;align-items:center"><input type="checkbox" id="tw-dg-bk" ' + (c.backupMail !== false ? 'checked' : '') + '> 💾 <b>E-mail the nightly backup</b> (02:30 every night — the whole TugWatch data as one file)</label>'
          + '<div class="fg" style="margin:0"><label class="fl">Backup goes to (leave empty = same addresses as above)</label><textarea class="fi" id="tw-dg-bkto" data-nocaps rows="2" placeholder="you@gmail.com — use the Google account whose Drive should keep the copies">' + E((c.backupEmails || []).join('\n')) + '</textarea></div>'
          + '<div style="font-size:11.5px;color:var(--t3)">📁 Want every backup saved in <b>Google Drive</b> too? <a href="#" onclick="event.preventDefault();twDriveSetup()">Set it up once (2 minutes)</a> · <span id="tw-dg-bklast"></span></div></div>');
        if (isMaster()) save.parentNode.insertAdjacentHTML('beforeend', '<button class="btn btn-outline btn-sm" onclick="twDigestSave(true);twDigestTestKind(\'backup\')">💾 E-mail a backup now</button>');
        try { FB_DB.ref('tugwatch_backups_meta/auto').once('value').then(function (s) { var v = s.val() || {}, t = $i('tw-dg-bklast'); if (!t) return; var m = v.mail, l = v.last; var when = function (x) { return new Date(x).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); }; t.innerHTML = m && m.ok ? '✅ last backup e-mailed ' + when(m.at) + (m.attached ? ' (attached, ' : ' (as a link, ') + (m.bytes / 1048576).toFixed(1) + ' MB)' : m && m.error ? '<span style="color:var(--err)">⚠ ' + E(m.error) + '</span>' : l ? 'last backup ' + when(l.at) + ' (not e-mailed yet)' : ''; }).catch(function () {}); } catch (e) {}
      } catch (e) { console.warn(e); }
      return r;
    };
  }
  if (typeof twDigestSave === 'function') {
    var oS = twDigestSave;
    window.twDigestSave = twDigestSave = function (silent) {
      var c = oS.apply(this, arguments), a = $i('tw-dg-bk'), b = $i('tw-dg-bkto');
      if (a) c.backupMail = a.checked;
      if (b) c.backupEmails = b.value.split(/[\s,;]+/).map(function (e) { return e.trim(); }).filter(function (e) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e); });
      saveDB(); try { TWSync.syncNow(['masterConfig']); } catch (e) {}
      return c;
    };
  }
  var DRIVE_SCRIPT = [
    '/* TugWatch → Google Drive. Saves every "TugWatch backup" e-mail into the Drive folder "TugWatch Backups".',
    '   Keeps the last 90 days. Runs by itself every morning. Nothing else in your mail or Drive is touched. */',
    'var FOLDER = "TugWatch Backups", KEEP_DAYS = 90;',
    'function saveTugWatchBackups() {',
    '  var it = DriveApp.getFoldersByName(FOLDER), folder = it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER);',
    '  var label = GmailApp.getUserLabelByName("TugWatch backup saved") || GmailApp.createLabel("TugWatch backup saved");',
    '  GmailApp.search(\'subject:"TugWatch backup" -label:"TugWatch backup saved" newer_than:30d\').forEach(function (t) {',
    '    t.getMessages().forEach(function (m) {',
    '      var day = (m.getSubject().match(/\\d{4}-\\d{2}-\\d{2}/) || [Utilities.formatDate(m.getDate(), "Asia/Kolkata", "yyyy-MM-dd")])[0], name = "TugWatch_backup_" + day + ".json.gz";',
    '      if (folder.getFilesByName(name).hasNext()) return;',
    '      var a = m.getAttachments().filter(function (x) { return /\\.json\\.gz$/.test(x.getName()); })[0];',
    '      if (a) { folder.createFile(a.copyBlob()).setName(name); return; }',
    '      var u = (m.getBody().match(/TWBACKUPURL:(https:[^<\\s]+)/) || [])[1];',
    '      if (u) folder.createFile(UrlFetchApp.fetch(u.replace(/&amp;/g, "&")).getBlob()).setName(name);',
    '    });',
    '    t.addLabel(label);',
    '  });',
    '  var cut = Date.now() - KEEP_DAYS * 864e5, f = folder.getFiles();',
    '  while (f.hasNext()) { var x = f.next(); if (x.getDateCreated().getTime() < cut) x.setTrashed(true); }',
    '}',
    'function setup() {',
    '  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });',
    '  ScriptApp.newTrigger("saveTugWatchBackups").timeBased().everyDays(1).atHour(5).inTimezone("Asia/Kolkata").create();',
    '  saveTugWatchBackups();',
    '}'
  ].join('\n');
  window.twDriveSetup = function () {
    var o = $i('tw-drv'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'tw-drv'; o.className = 'overlay on'; o.style.zIndex = 10080;
    o.innerHTML = '<div class="modal modal-wide" style="max-width:700px"><button class="modal-close" onclick="document.getElementById(\'tw-drv\').remove()"><svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>'
      + '<div class="modal-title">Save backups to Google Drive</div><div class="modal-sub">Once only. Runs in your own Google account — TugWatch never gets your Google password.</div>'
      + '<ol style="font-size:13.5px;line-height:1.7;padding-left:20px;margin:0 0 10px">'
      + '<li>Make sure the backup goes to your <b>Gmail</b> address (the box "Backup goes to"), Save, and press <b>💾 E-mail a backup now</b> once.</li>'
      + '<li>Open <a href="https://script.google.com/home/projects/create" target="_blank" rel="noopener"><b>script.google.com → New project</b></a> while signed in to that same Google account.</li>'
      + '<li>Delete what is there, press <b>Copy script</b> below and paste it in. Name the project "TugWatch backup".</li>'
      + '<li>At the top, pick the function <b>setup</b> and press <b>▶ Run</b>. Allow access when Google asks (Advanced → Go to TugWatch backup → Allow).</li>'
      + '<li>Done. A folder <b>"TugWatch Backups"</b> appears in your Drive; a new file lands there every morning around 05:00 and the last 90 days are kept.</li></ol>'
      + '<textarea class="fi" id="tw-drv-code" readonly rows="12" style="font-family:var(--fm);font-size:11.5px;white-space:pre">' + E(DRIVE_SCRIPT) + '</textarea>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-drv\').remove()">Close</button><button class="btn btn-primary" id="tw-drv-copy">📋 Copy script</button></div></div>';
    document.body.appendChild(o);
    $i('tw-drv-copy').onclick = function () { var t = $i('tw-drv-code'); t.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} if (navigator.clipboard) navigator.clipboard.writeText(DRIVE_SCRIPT).then(function () { toast('Script copied ✓', 'var(--ok)'); }, function () { if (ok) toast('Script copied ✓', 'var(--ok)'); }); else if (ok) toast('Script copied ✓', 'var(--ok)'); };
  };
  /* restore: accept the e-mailed .json.gz — unpacked here, then handed to the normal restore as .json */
  document.addEventListener('change', function (e) {
    var inp = e.target; if (!inp || inp.type !== 'file' || inp.__twGz) return; var f = inp.files && inp.files[0];
    if (!f || !/\.gz$/i.test(f.name) || typeof DecompressionStream === 'undefined') return;
    e.stopImmediatePropagation();
    new Response(f.stream().pipeThrough(new DecompressionStream('gzip'))).blob().then(function (b) {
      var nf = new File([b], f.name.replace(/\.gz$/i, ''), { type: 'application/json' }), dt = new DataTransfer(); dt.items.add(nf); inp.files = dt.files;
      inp.__twGz = true; inp.dispatchEvent(new Event('change', { bubbles: true })); inp.__twGz = false;
    }, function () { uiAlert('That backup file could not be opened.'); });
  }, true);
  setInterval(function () { [].forEach.call(document.querySelectorAll('input[type=file][accept=".json"]'), function (i) { i.setAttribute('accept', '.json,.gz,application/gzip'); }); }, 3000);

  /* ═════════════ 🎙 VOICE ═════════════ */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var LANGS = [['en-IN', 'English'], ['hi-IN', 'हिन्दी'], ['gu-IN', 'ગુજરાતી']];
  var V = {};   /* per form: { rec, blob, dur, url } */
  function bar(id, target) {
    var lang = localStorage.getItem('tw_voice_lang') || 'en-IN';
    return '<div class="tw-voice" id="' + id + '" data-target="' + target + '"><div class="tw-voice-row">'
      + '<button type="button" class="btn btn-outline btn-sm tw-v-speak"' + (SR ? '' : ' disabled title="Typing by voice works in Chrome, Edge and Safari, and with the 🎤 on the phone keyboard. This browser cannot."') + '>🎤 Speak' + (target === 'task' ? ' the task' : '') + '</button>'
      + '<select class="tw-v-lang" title="Language you speak">' + LANGS.map(function (l) { return '<option value="' + l[0] + '"' + (l[0] === lang ? ' selected' : '') + '>' + l[1] + '</option>'; }).join('') + '</select>'
      + '<button type="button" class="btn btn-outline btn-sm tw-v-rec">⏺ Record voice note</button><span class="tw-v-st"></span></div><div class="tw-v-play"></div></div>';
  }
  function wire(box, fillFn) {
    var key = box.id, st = box.querySelector('.tw-v-st'), sp = box.querySelector('.tw-v-speak'), rb = box.querySelector('.tw-v-rec'), pl = box.querySelector('.tw-v-play'), lg = box.querySelector('.tw-v-lang');
    V[key] = V[key] || {};
    lg.onchange = function () { try { localStorage.setItem('tw_voice_lang', lg.value); } catch (e) {} };
    var rec = null;
    sp.onclick = function () {
      if (!SR) return;
      if (rec) { rec.stop(); return; }
      rec = new SR(); rec.lang = lg.value; rec.continuous = true; rec.interimResults = true;
      var final = '';
      rec.onresult = function (ev) { var interim = ''; for (var i = ev.resultIndex; i < ev.results.length; i++) { if (ev.results[i].isFinal) final += ev.results[i][0].transcript + ' '; else interim += ev.results[i][0].transcript; } st.textContent = '🎤 ' + (final + interim).slice(-90); };
      rec.onerror = function (ev) { st.textContent = ev.error === 'not-allowed' ? '⚠ Microphone blocked — allow it in the browser' : '⚠ ' + ev.error; };
      rec.onend = function () { sp.textContent = '🎤 Speak' + (box.getAttribute('data-target') === 'task' ? ' the task' : ''); sp.classList.remove('tw-v-on'); rec = null; if (final.trim()) { fillFn(final.trim()); st.textContent = '✓ typed for you — check it'; } };
      try { rec.start(); sp.textContent = '⏹ Stop'; sp.classList.add('tw-v-on'); st.textContent = '🎤 listening… speak now'; } catch (e) { st.textContent = '⚠ ' + e.message; rec = null; }
    };
    var mr = null, chunks = [], t0 = 0, timer = null;
    rb.onclick = function () {
      if (mr) { mr.stop(); return; }
      if (!navigator.mediaDevices || !window.MediaRecorder) { st.textContent = '⚠ Recording is not possible in this browser'; return; }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        var type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm'].filter(function (t) { return MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t); })[0] || '';
        mr = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 32000 } : undefined); chunks = []; t0 = Date.now();
        mr.ondataavailable = function (ev) { if (ev.data && ev.data.size) chunks.push(ev.data); };
        mr.onstop = function () {
          stream.getTracks().forEach(function (t) { t.stop(); }); clearInterval(timer);
          var b = new Blob(chunks, { type: (mr.mimeType || 'audio/webm').split(';')[0] }), dur = Math.round((Date.now() - t0) / 1000); mr = null;
          rb.textContent = '⏺ Record again'; rb.classList.remove('tw-v-on');
          if (!b.size) { st.textContent = '⚠ nothing recorded'; return; }
          V[key].blob = b; V[key].dur = dur; if (V[key].url) URL.revokeObjectURL(V[key].url); V[key].url = URL.createObjectURL(b);
          pl.innerHTML = '<audio controls src="' + V[key].url + '"></audio><button type="button" class="btn btn-ghost btn-sm">✕ remove</button>'; st.textContent = '✓ ' + dur + ' s voice note — saved with the ' + (box.getAttribute('data-target') === 'task' ? 'task' : 'update');
          pl.querySelector('button').onclick = function () { V[key] = {}; pl.innerHTML = ''; st.textContent = ''; rb.textContent = '⏺ Record voice note'; };
        };
        mr.start(1000); rb.textContent = '⏹ Stop recording'; rb.classList.add('tw-v-on');
        timer = setInterval(function () { var s = Math.round((Date.now() - t0) / 1000); st.textContent = '⏺ recording… ' + s + ' s'; if (s >= 180 && mr) mr.stop(); }, 500);
      }, function () { st.textContent = '⚠ Microphone blocked — allow it in the browser settings'; });
    };
  }
  function reset(id) { V[id] = {}; var b = $i(id); if (!b) return; b.querySelector('.tw-v-play').innerHTML = ''; b.querySelector('.tw-v-st').textContent = ''; b.querySelector('.tw-v-rec').textContent = '⏺ Record voice note'; }
  function upload(blob, dur, cb) {
    var ext = /mp4/.test(blob.type) ? 'm4a' : /ogg/.test(blob.type) ? 'ogg' : 'webm';
    var f = new File([blob], 'voice_' + Date.now() + '.' + ext, { type: blob.type });
    if (typeof uploadAttachment !== 'function') return;
    toast('⏳ Uploading voice note…');
    uploadAttachment(f, 'tasks/voice', function (r) { if (r && r.url) cb({ url: r.url, dur: dur, by: window.CU ? CU.name : '', at: Date.now() }); else toast('⚠ Voice note could not be uploaded', 'var(--warn)'); });
  }
  /* put the bars into the task forms */
  setInterval(function () {
    var m = $i('m-task-add'); if (m && !$i('tw-v-task')) { var t = $i('tl-title'), fr = t && t.closest('.fr3,.fr2,.fg'); if (fr) { fr.insertAdjacentHTML('beforebegin', bar('tw-v-task', 'task')); wire($i('tw-v-task'), function (txt) { var ti = $i('tl-title'), de = $i('tl-desc'); var first = txt.split(/(?<=[.!?।])\s+/)[0]; if (ti && !ti.value.trim()) { ti.value = first.length > 90 ? first.slice(0, 90) : first; ti.dispatchEvent(new Event('input', { bubbles: true })); txt = txt.slice(first.length).trim(); } if (de && txt) { de.value = (de.value ? de.value + '\n' : '') + txt; de.dispatchEvent(new Event('input', { bubbles: true })); } }); } }
    var u = $i('m-task-update'); if (u && !$i('tw-v-upd')) { var n = $i('tu-note'), fg = n && n.closest('.fg'); if (fg) { fg.insertAdjacentHTML('beforebegin', bar('tw-v-upd', 'update')); wire($i('tw-v-upd'), function (txt) { var nn = $i('tu-note'); if (nn) { nn.value = (nn.value ? nn.value + ' ' : '') + txt; nn.dispatchEvent(new Event('input', { bubbles: true })); } }); } }
  }, 1200);
  if (typeof createTask === 'function') {
    var oCT = createTask;
    window.createTask = createTask = function () {
      var p = V['tw-v-task'] || {}, n0 = (DB.taskList || []).length;
      var r = oCT.apply(this, arguments);
      var t = (DB.taskList || []).length > n0 ? DB.taskList[DB.taskList.length - 1] : null;
      if (t && p.blob) { var id = t.id; upload(p.blob, p.dur, function (v) { var x = (DB.taskList || []).filter(function (y) { return y && y.id === id; })[0]; if (!x) return; x.voice = v; saveDB(); try { renderTaskList(); } catch (e) {} toast('🎙 Voice note added to the task', 'var(--ok)'); }); }
      if (t) reset('tw-v-task');
      return r;
    };
  }
  if (typeof updateTask === 'function') {
    var oUT = updateTask;
    window.updateTask = updateTask = function () {
      var p = V['tw-v-upd'] || {}, id = ($i('tu-id') || {}).value, t0 = (DB.taskList || []).filter(function (y) { return y && y.id === id; })[0], n0 = t0 ? (t0.updates || []).length : 0;
      var r = oUT.apply(this, arguments);
      var t = (DB.taskList || []).filter(function (y) { return y && y.id === id; })[0];
      if (t && p.blob && (t.updates || []).length > n0) { var k = t.updates.length - 1; upload(p.blob, p.dur, function (v) { var x = (DB.taskList || []).filter(function (y) { return y && y.id === id; })[0]; if (!x || !x.updates[k]) return; x.updates[k].voice = v; saveDB(); try { renderTaskList(); } catch (e) {} toast('🎙 Voice note added to the update', 'var(--ok)'); }); }
      if (t && (t.updates || []).length > n0) reset('tw-v-upd');
      return r;
    };
  }
  /* ▶ players in the task list */
  function players() {
    var host = $i('task-list-body'); if (!host) return;
    (DB.taskList || []).filter(Boolean).forEach(function (t) {
      var vs = []; if (t.voice && t.voice.url) vs.push({ v: t.voice, who: 'Task' }); (t.updates || []).forEach(function (u, k) { if (u && u.voice && u.voice.url) vs.push({ v: u.voice, who: (u.by || 'Update') + (u.ts ? ' · ' + u.ts : '') }); });
      if (!vs.length) return;
      var el = host.querySelector('[onclick*="' + t.id + '"]'), card = el && (el.closest('.data-card,.task-card,[class*="card"]') || el.parentNode.parentNode); if (!card || card.querySelector('.tw-v-list')) return;
      card.insertAdjacentHTML('beforeend', '<div class="tw-v-list">' + vs.map(function (x) { return '<div class="tw-v-item"><span>🎙 ' + E(x.who) + (x.v.dur ? ' · ' + x.v.dur + ' s' : '') + '</span><audio controls preload="none" src="' + E(x.v.url) + '"></audio></div>'; }).join('') + '</div>');
    });
  }
  if (typeof renderTaskList === 'function') { var oRT = renderTaskList; window.renderTaskList = renderTaskList = function () { var r = oRT.apply(this, arguments); try { players(); } catch (e) {} return r; }; }
  setInterval(function () { var p = $i('p-tasklist'); if (p && p.classList.contains('on')) try { players(); } catch (e) {} }, 2500);

  /* ═════════════ 📷 SCAN-TO-FILL ═════════════ */
  var OCR = null;
  function loadOCR(prog) {
    if (OCR) return OCR;
    OCR = new Promise(function (res, rej) {
      var go = function () {
        Tesseract.createWorker('eng', 1, { workerPath: 'vendor/ocr/worker.min.js', corePath: 'vendor/ocr/', langPath: 'vendor/ocr', gzip: true, logger: function (m) { if (prog && m && m.status) prog(m); } }).then(res, rej);
      };
      if (window.Tesseract) return go();
      var s = document.createElement('script'); s.src = 'vendor/ocr/tesseract.min.js'; s.onload = go; s.onerror = function () { OCR = null; rej(new Error('The reader could not be loaded — check the internet connection.')); }; document.head.appendChild(s);
    });
    OCR.catch(function () { OCR = null; });
    return OCR;
  }
  function toCanvasFromFile(file) {
    return new Promise(function (res, rej) {
      if (/pdf/i.test(file.type) || /\.pdf$/i.test(file.name)) {
        if (typeof pdfjsLib === 'undefined') return rej(new Error('PDF reader not loaded'));
        file.arrayBuffer().then(function (b) { return pdfjsLib.getDocument({ data: new Uint8Array(b) }).promise; }).then(function (pdf) { return pdf.getPage(1); }).then(function (pg) {
          var v0 = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: 2200 / v0.width }), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
          return pg.render({ canvasContext: x, viewport: vp }).promise.then(function () { res(c); });
        }).catch(rej);
        return;
      }
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () { var k = Math.min(1, 2400 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); var x = c.getContext('2d'); x.filter = 'grayscale(1) contrast(1.25)'; x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c); };
      im.onerror = function () { URL.revokeObjectURL(u); rej(new Error('This picture type cannot be read (use JPG / PNG / PDF).')); };
      im.src = u;
    });
  }
  var MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };
  function iso(y, m, d) { y = +y; if (y < 100) y += 2000; m = +m; d = +d; if (!(y > 1950 && y < 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return ''; return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0'); }
  function datesIn(line) {
    var out = [], m, re1 = /\b(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2,4})\b/g, re2 = /\b(\d{1,2})(?:st|nd|rd|th)?[\s.-]*(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*[\s.,-]*(\d{2,4})\b/gi, re3 = /\b(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*[\s.]+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/gi, re4 = /\b(\d{4})-(\d{2})-(\d{2})\b/g;
    while ((m = re4.exec(line))) { var a = iso(m[1], m[2], m[3]); if (a) out.push(a); }
    while ((m = re1.exec(line))) { var b = iso(m[3], m[2], m[1]); if (b) out.push(b); }
    while ((m = re2.exec(line))) { var c = iso(m[3], MON[m[2].toLowerCase().slice(0, 4)] || MON[m[2].toLowerCase().slice(0, 3)], m[1]); if (c) out.push(c); }
    while ((m = re3.exec(line))) { var d = iso(m[3], MON[m[1].toLowerCase().slice(0, 4)] || MON[m[1].toLowerCase().slice(0, 3)], m[2]); if (d) out.push(d); }
    return out;
  }
  function num(s) { var n = parseFloat(String(s).replace(/,/g, '')); return isNaN(n) ? null : n; }
  /* 9.85: read the text of any file (used by the renewal window) */
  window.twOcrFile = function (file, prog) {
    return toCanvasFromFile(file).then(function (c) { return loadOCR(prog).then(function (w) { return w.recognize(c); }); }).then(function (r) { return (r && r.data && r.data.text) || ''; });
  };
  window.twScanExtract = function (text) {
    var lines = String(text || '').split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean), F = { expiry: [], issue: [], date: [], amount: [], total: [], gstin: [], pan: [], docno: [], phone: [], email: [], reg: [], ifsc: [] };
    lines.forEach(function (l, i) {
      var low = l.toLowerCase(), ctx = (low + ' ' + (lines[i - 1] || '').toLowerCase());
      datesIn(l).forEach(function (d) { if (/expir|valid\s*(till|up\s*to|upto|until|thru)|due\s*date|renewal|next\s*due|to\s*date|date\s*of\s*expiry/.test(low) || /expir|valid till|valid up/.test(ctx)) F.expiry.push(d); else if (/issue|dated|date\s*of\s*(issue|invoice|bill)|invoice\s*date|bill\s*date|^date|from\s*date|commence/.test(low)) F.issue.push(d); else F.date.push(d); });
      var am = l.match(/(?:₹|rs\.?|inr)\s*([0-9][0-9,]*(?:\.\d{1,2})?)/i) || l.match(/([0-9]{1,3}(?:,[0-9]{2,3})+(?:\.\d{1,2})?|[0-9]+\.\d{2})\b/);
      if (am) { var v = num(am[1]); if (v && v >= 1) { if (/grand\s*total|net\s*(amount|payable)|total\s*(amount|payable)|amount\s*payable|balance\s*due|^total|invoice\s*total|premium/i.test(l)) F.total.push(v); else F.amount.push(v); } }
      (l.toUpperCase().replace(/\s+/g, '').match(/\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]/g) || []).forEach(function (g) { F.gstin.push(g); });
      (l.toUpperCase().match(/\b[A-Z]{5}\d{4}[A-Z]\b/g) || []).forEach(function (p) { F.pan.push(p); });
      (l.toUpperCase().match(/\b[A-Z]{4}0[A-Z0-9]{6}\b/g) || []).forEach(function (p) { F.ifsc.push(p); });
      (l.match(/(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/g) || []).forEach(function (p) { F.phone.push(p.replace(/[\s-]/g, '').replace(/^\+?91(?=\d{10}$)/, '')); });
      (l.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) || []).forEach(function (p) { F.email.push(p.toLowerCase()); });
      var dn = l.match(/(invoice|inv|bill|certificate|cert|policy|receipt|challan|ref(?:erence)?|licen[cs]e|registration|reg|document|doc|serial|sl|cdc|indos|passport|engine|chassis)\.?\s*(?:no|number|#)\.?\s*[:#.\-]?\s*([A-Z0-9][A-Z0-9\/\-.]{2,30})/i);
      if (dn && !/^\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4}$/.test(dn[2])) F.docno.push({ v: dn[2].replace(/[.,]$/, ''), kw: dn[1].toLowerCase().replace(/^inv$/, 'invoice').replace(/^cert$/, 'certificate').replace(/^reg$/, 'registration') });
      if (typeof twRegFormat === 'function') (l.toUpperCase().match(/\b[A-Z]{2}[\s.-]?\d{1,2}[\s.-]?[A-Z]{0,3}[\s.-]?\d{3,4}\b/g) || []).forEach(function (r) { var f = twRegFormat(r); if (f.ok) F.reg.push(f.v); });
    });
    Object.keys(F).forEach(function (k) { var seen = {}; F[k] = F[k].filter(function (x) { var s = typeof x === 'object' ? JSON.stringify(x) : String(x); if (seen[s]) return false; seen[s] = 1; return true; }); });
    if (!F.issue.length && F.date.length) F.issue = F.date.slice(0, 1);
    var best = F.total.length ? Math.max.apply(null, F.total) : F.amount.length ? Math.max.apply(null, F.amount) : null;
    var all = lines.join(' ').toLowerCase(), types = [];
    [['insurance', /insurance|policy|premium|insured|insurer/], ['puc', /\bpuc\b|pollution|emission/], ['fitness', /fitness certificate|certificate of fitness|\bfitness\b/], ['rc', /registration certificate|\brc\b|form 23/], ['medical', /medical|fit for (sea|duty)/], ['passport', /passport/], ['cdc', /\bcdc\b|continuous discharge/], ['coc', /\bcoc\b|competency/], ['invoice', /tax invoice|invoice|bill of supply/], ['licence', /licen[cs]e/]].forEach(function (t) { if (t[1].test(all)) types.push(t[0]); });
    return { F: F, amount: best, lines: lines, types: types };
  };
  function kindOf(label, inp) {
    var L = String(label || '').toLowerCase(), t = (inp.type || '').toLowerCase(), id = (inp.id || '').toLowerCase();
    if (t === 'file' || t === 'checkbox' || t === 'radio' || inp.tagName === 'SELECT' || inp.readOnly || inp.disabled) return '';
    if (t === 'date' || t === 'datetime-local') return /expir|valid|due|renew|next|till|upto|to date|end/.test(L) ? 'expiry' : /date|issue|dated|\bon\b|done|bill|invoice|from|received|paid|start/.test(L) && !/more documents|photos/.test(L) ? 'issue' : '';
    if (/gst/.test(L)) return 'gstin'; if (/\bpan\b/.test(L)) return 'pan'; if (/ifsc/.test(L)) return 'ifsc';
    if (/e-?mail/.test(L) || t === 'email') return 'email';
    if (/mobile|phone|contact no|whatsapp|\bmo\b/.test(L) || t === 'tel') return 'phone';
    if (/reg(istration)?\.? ?no|vehicle no|veh no|number plate/.test(L) || id === 'veh-regno') return 'reg';
    if (/amount|total|cost|price|value|charges|premium|fee|rate|₹|\brs\b|paid/.test(L)) return 'amount';
    if (/(\bno\b\.?|number|ref|#|serial|policy|invoice|bill|certificate|cert)/.test(L) && !/date|account|a\/c|hsn|crew no|seat|bank/.test(L)) return 'docno';
    return '';
  }
  window.twScan = function (btn) {
    var m = btn.closest('.modal'); if (!m) return;
    var pick = document.createElement('input'); pick.type = 'file'; pick.accept = 'image/*,application/pdf';
    pick.onchange = function () {
      var file = pick.files && pick.files[0]; if (!file) return;
      var o = $i('tw-scan'); if (o) o.remove();
      o = document.createElement('div'); o.id = 'tw-scan'; o.className = 'overlay on'; o.style.zIndex = 10500;
      o.innerHTML = '<div class="modal" style="max-width:620px"><div class="modal-title">📷 Reading the document…</div><div class="modal-sub">On this device — nothing is sent anywhere.</div><div class="tw-scan-bar"><i id="tw-scan-p"></i></div><div id="tw-scan-t" style="font-size:12.5px;color:var(--t3);margin-top:6px">Opening…</div><div id="tw-scan-body"></div></div>';
      document.body.appendChild(o);
      var setP = function (p, t) { var b = $i('tw-scan-p'); if (b) b.style.width = Math.round(p * 100) + '%'; if (t) { var x = $i('tw-scan-t'); if (x) x.textContent = t; } };
      var first = !window.Tesseract;
      toCanvasFromFile(file).then(function (c) {
        setP(0.08, first ? 'Getting the reader ready (first time only, about 10 MB)…' : 'Starting…');
        return loadOCR(function (mm) { if (mm.status === 'recognizing text') setP(0.15 + mm.progress * 0.85, 'Reading the text… ' + Math.round(mm.progress * 100) + '%'); else if (/load/.test(mm.status)) setP(0.1, 'Getting the reader ready…'); }).then(function (w) { return w.recognize(c); });
      }).then(function (r) { show(m, o, r.data.text || '', file); }, function (err) { var b = $i('tw-scan-body'); if (b) b.innerHTML = '<div style="color:var(--err);margin-top:10px">⚠ ' + E(err && err.message || err) + '</div><div class="modal-footer"><button class="btn btn-primary" onclick="document.getElementById(\'tw-scan\').remove()">Close</button></div>'; });
    };
    pick.click();
  };
  function show(form, o, text, file) {
    var X = twScanExtract(text), F = X.F;
    var dn0 = F.docno[0] || null;
    var vals = { expiry: F.expiry[0], issue: F.issue[0], amount: X.amount, gstin: F.gstin[0], pan: F.pan[0], ifsc: F.ifsc[0], phone: F.phone[0], email: F.email[0], reg: F.reg[0], docno: dn0 && dn0.v };
    var TYPEWORDS = { insurance: /insur|policy|premium/, puc: /puc|pollution/, fitness: /fitness/, rc: /\brc\b|registration cert/, medical: /medical/, passport: /passport/, cdc: /cdc/, coc: /coc|competency/, invoice: /invoice|bill/, licence: /licen[cs]e/ };
    function typeScore(L) { return X.types.some(function (t) { return TYPEWORDS[t] && TYPEWORDS[t].test(L); }); }
    function typed(L) { return Object.keys(TYPEWORDS).some(function (t) { return TYPEWORDS[t].test(L); }); }
    var cand = [];
    [].forEach.call(form.querySelectorAll('.fg'), function (g) {
      if (g.offsetParent === null) return;
      var lab = g.querySelector('.fl'), inp = g.querySelector('input,textarea'); if (!lab || !inp) return;
      var L = lab.textContent.toLowerCase(), k = kindOf(L, inp); if (!k || vals[k] == null || vals[k] === '') return;
      cand.push({ inp: inp, lab: lab.textContent.replace(/\*/g, '').trim(), L: L, k: k, v: String(vals[k]), cur: inp.value });
    });
    /* several boxes of one kind (RC / PUC / Fitness / Insurance expiry, Engine / Chassis / Policy no.): keep the one that fits the document */
    var rows = [];
    ['expiry', 'issue', 'docno', 'amount'].concat(['gstin', 'pan', 'ifsc', 'phone', 'email', 'reg']).forEach(function (k) {
      var L = cand.filter(function (c) { return c.k === k; }); if (!L.length) return;
      if (k === 'docno' && dn0) { var byKw = L.filter(function (c) { return c.L.indexOf(dn0.kw) >= 0 || (dn0.kw === 'policy' && /insur/.test(c.L)); }); L = byKw.length ? byKw : L.filter(function (c) { return !/engine|chassis|licen|mobile|phone|reg/.test(c.L); }).slice(0, 1); }
      else if (L.length > 1) { var t = L.filter(function (c) { return typeScore(c.L); }); L = t.length ? t : L.filter(function (c) { return !typed(c.L); }).slice(0, 1); if (!L.length) L = []; }
      rows = rows.concat(L);
    });
    var fileInp = [].filter.call(form.querySelectorAll('input[type=file]'), function (i) { return i.offsetParent !== null && !(i.files && i.files.length); })[0];
    var found = Object.keys(vals).filter(function (k) { return vals[k] != null && vals[k] !== ''; });
    var NAMES = { expiry: 'Expiry / valid till', issue: 'Date', amount: 'Amount', gstin: 'GSTIN', pan: 'PAN', ifsc: 'IFSC', phone: 'Phone', email: 'E-mail', reg: 'Number plate', docno: 'Number' };
    $i('tw-scan-p').style.width = '100%'; $i('tw-scan-t').textContent = found.length ? 'Found ' + found.length + ' thing(s). Tick what should go into the form:' : 'Nothing recognisable found — a sharper, straight photo in good light helps.';
    o.querySelector('.modal-title').textContent = '📷 Scan-to-fill';
    $i('tw-scan-body').innerHTML = (rows.length ? '<div class="tw-scan-rows">' + rows.map(function (r, i) { return '<label class="tw-scan-row"><input type="checkbox" data-i="' + i + '"' + (r.cur ? '' : ' checked') + '><span class="l">' + E(r.lab) + '</span><input class="fi" data-v="' + i + '" value="' + E(r.v) + '">' + (r.cur ? '<span class="was">now: ' + E(r.cur) + '</span>' : '') + '</label>'; }).join('') + '</div>' : (found.length ? '<div style="font-size:12.5px;margin:8px 0">This form has no box for what was found — see below to copy it.</div>' : ''))
      + (found.length ? '<div class="tw-scan-found">' + found.map(function (k) { return '<span class="chip chip-info" title="click to copy" style="cursor:pointer" data-copy="' + E(vals[k]) + '">' + NAMES[k] + ': ' + E(vals[k]) + '</span>'; }).join(' ') + '</div>' : '')
      + (fileInp ? '<label style="display:flex;gap:6px;align-items:center;font-size:12.5px;margin-top:8px"><input type="checkbox" id="tw-scan-att" checked> Also attach this ' + (/pdf/i.test(file.type) ? 'PDF' : 'photo') + ' as the document</label>' : '')
      + '<details style="margin-top:8px"><summary style="font-size:12px;cursor:pointer;color:var(--t3)">All text read</summary><textarea class="fi" rows="6" readonly style="font-size:11.5px;font-family:var(--fm)">' + E(text) + '</textarea></details>'
      + '<div class="modal-footer"><button class="btn btn-ghost" onclick="document.getElementById(\'tw-scan\').remove()">Cancel</button><button class="btn btn-primary" id="tw-scan-go">✓ Fill the form</button></div>';
    [].forEach.call(o.querySelectorAll('[data-copy]'), function (c) { c.onclick = function () { try { navigator.clipboard.writeText(c.getAttribute('data-copy')); toast('Copied', 'var(--ok)'); } catch (e) {} }; });
    $i('tw-scan-go').onclick = function () {
      var n = 0;
      rows.forEach(function (r, i) { var cb = o.querySelector('[data-i="' + i + '"]'); if (!cb || !cb.checked) return; var v = o.querySelector('[data-v="' + i + '"]').value; if (r.inp.type === 'number') v = String(num(v) == null ? '' : num(v)); r.inp.value = v; r.inp.dispatchEvent(new Event('input', { bubbles: true })); r.inp.dispatchEvent(new Event('change', { bubbles: true })); r.inp.classList.add('tw-scanned'); setTimeout(function () { r.inp.classList.remove('tw-scanned'); }, 2500); n++; });
      var att = $i('tw-scan-att'); if (fileInp && att && att.checked) { try { var dt = new DataTransfer(); dt.items.add(file); fileInp.files = dt.files; fileInp.dispatchEvent(new Event('change', { bubbles: true })); n++; } catch (e) {} }
      o.remove(); toast(n ? '✓ Filled ' + n + ' box(es) — please check them' : 'Nothing filled', n ? 'var(--ok)' : 'var(--warn)');
      try { audit('Scan-to-fill used (' + n + ' boxes)', 'var(--accent)'); } catch (e) {}
    };
  }
  /* the button: in every entry form that has date / number / text boxes */
  setInterval(function () {
    document.querySelectorAll('.overlay.on>.modal').forEach(function (m) {
      if (m.querySelector('.tw-scan-btn') || m.closest('#tw-scan,#tw-vp,#tw-cz,#tw-drv') || m.querySelector('input[type=password]')) return;
      var ft = m.querySelector(':scope>.modal-footer'); if (!ft || !ft.querySelector('.btn-primary')) return;
      var ins = [].filter.call(m.querySelectorAll('.fg input,.fg textarea'), function (i) { var l = i.closest('.fg').querySelector('.fl'); return l && kindOf(l.textContent, i); });
      if (ins.length < 2) return;
      var b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-outline tw-scan-btn'; b.innerHTML = '📷<span class="t"> Scan to fill</span>'; b.title = 'Photo or PDF of the bill / certificate — the numbers, dates and amounts are filled in for you';
      b.onclick = function () { twScan(b); };
      var hint = ft.querySelector('.x-hint'); ft.insertBefore(b, hint ? hint.nextSibling : ft.firstChild);
    });
  }, 900);

  var st = document.createElement('style');
  st.textContent = '.tw-voice{border:1px dashed color-mix(in oklab,var(--accent) 40%,var(--b2));background:color-mix(in oklab,var(--accent) 4%,transparent);border-radius:14px;padding:8px 10px;margin-bottom:12px}'
    + '.tw-voice-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.tw-v-lang{border:1px solid var(--b2);border-radius:8px;padding:4px 6px;background:var(--s1);color:var(--t1);font-size:12px}.tw-v-st{font-size:12px;color:var(--t2);flex:1;min-width:140px}'
    + '.tw-v-on{background:#fee2e2!important;border-color:#ef4444!important;color:#b91c1c!important;animation:twvp 1.2s infinite}@keyframes twvp{50%{box-shadow:0 0 0 6px rgba(239,68,68,.15)}}'
    + '.tw-v-play{display:flex;gap:6px;align-items:center;margin-top:6px}.tw-v-play:empty{display:none}.tw-v-play audio,.tw-v-item audio{height:34px;max-width:100%}'
    + '.tw-v-list{margin-top:8px;display:grid;gap:4px}.tw-v-item{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:11.5px;color:var(--t3)}'
    + '.tw-scan-bar{height:6px;border-radius:9px;background:var(--s3);overflow:hidden;margin-top:8px}.tw-scan-bar i{display:block;height:100%;width:3%;background:var(--accent);transition:width .3s}'
    + '.tw-scan-rows{display:grid;gap:6px;margin-top:10px}.tw-scan-row{display:grid;grid-template-columns:22px 1fr 1.3fr;gap:8px;align-items:center;font-size:13px}.tw-scan-row .l{font-weight:650}.tw-scan-row .was{grid-column:3;font-size:11px;color:var(--t3)}'
    + '.tw-scan-found{margin-top:10px;display:flex;gap:6px;flex-wrap:wrap}.fi.tw-scanned{box-shadow:0 0 0 4px rgba(34,197,94,.25)!important;border-color:#22c55e!important}'
    + '.modal-footer .tw-scan-btn{margin-right:auto}@media(max-width:600px){.tw-scan-row{grid-template-columns:22px 1fr}.tw-scan-row .fi{grid-column:1/-1}}';
  (document.head || document.documentElement).appendChild(st);
})();
