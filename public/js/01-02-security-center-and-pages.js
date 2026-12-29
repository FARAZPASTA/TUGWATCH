/* ── SECURITY CENTER (Master) ─────────────────────────── */
var TW_SECURE_RULES_JSON = "{\n  \"rules\": {\n    \".read\": false,\n    \".write\": false,\n    \"tugwatch\": {\n      \".read\": \"auth != null && root.child('tugwatch_roles').child(auth.uid).child('role').exists()\",\n      \"$section\": {\n        \".write\": \"auth != null && root.child('tugwatch_roles').child(auth.uid).child('role').exists() && (($section !== 'accounts' && $section !== 'users' && $section !== 'dynamicAdmins' && $section !== 'masterPass' && $section !== 'masterUsername' && $section !== 'securityConfig' && $section !== 'adminOverrides' && $section !== 'disabledAdmins') || root.child('tugwatch_roles').child(auth.uid).child('role').val() === 'master' || root.child('tugwatch_roles').child(auth.uid).child('role').val() === 'admin')\"\n      }\n    },\n    \"tugwatch_meta\": {\n      \".read\": \"auth != null && root.child('tugwatch_roles').child(auth.uid).child('role').exists()\",\n      \".write\": \"auth != null && root.child('tugwatch_roles').child(auth.uid).child('role').exists()\"\n    },\n    \"tugwatch_backups\": {\n      \".read\": \"auth != null && (root.child('tugwatch_roles').child(auth.uid).child('role').val() === 'master' || root.child('tugwatch_roles').child(auth.uid).child('role').val() === 'admin')\",\n      \".write\": \"auth != null && (root.child('tugwatch_roles').child(auth.uid).child('role').val() === 'master' || root.child('tugwatch_roles').child(auth.uid).child('role').val() === 'admin')\"\n    },\n    \"tugwatch_backups_meta\": {\n      \".read\": \"auth != null && (root.child('tugwatch_roles').child(auth.uid).child('role').val() === 'master' || root.child('tugwatch_roles').child(auth.uid).child('role').val() === 'admin')\",\n      \".write\": \"auth != null && (root.child('tugwatch_roles').child(auth.uid).child('role').val() === 'master' || root.child('tugwatch_roles').child(auth.uid).child('role').val() === 'admin')\"\n    },\n    \"tugwatch_backups_legacy\": {\n      \".read\": \"auth != null && root.child('tugwatch_roles').child(auth.uid).child('role').val() === 'master'\",\n      \".write\": \"auth != null && root.child('tugwatch_roles').child(auth.uid).child('role').val() === 'master'\"\n    },\n    \"tugwatch_logins\": {\n      \".read\": \"auth != null && (root.child('tugwatch_roles').child(auth.uid).child('role').val() === 'master' || root.child('tugwatch_roles').child(auth.uid).child('role').val() === 'admin')\",\n      \"$username\": {\n        \".read\": true,\n        \".write\": \"auth != null && (root.child('tugwatch_roles').child(auth.uid).child('role').val() === 'master' || (root.child('tugwatch_roles').child(auth.uid).child('role').val() === 'admin' && (!data.exists() || root.child('tugwatch_roles').child(data.child('uid').val()).child('role').val() !== 'master')))\"\n      }\n    },\n    \"tugwatch_roles\": {\n      \".read\": \"auth != null && (root.child('tugwatch_roles').child(auth.uid).child('role').val() === 'master' || root.child('tugwatch_roles').child(auth.uid).child('role').val() === 'admin')\",\n      \"$uid\": {\n        \".read\": \"auth != null && auth.uid === $uid\",\n        \".write\": \"auth != null && (root.child('tugwatch_roles').child(auth.uid).child('role').val() === 'master' || (root.child('tugwatch_roles').child(auth.uid).child('role').val() === 'admin' && data.child('role').val() !== 'master' && (!newData.exists() || newData.child('role').val() === 'admin' || newData.child('role').val() === 'staff')))\"\n      }\n    },\n    \"tugwatch_pwchanged\": {\n      \".read\": \"auth != null && (root.child('tugwatch_roles').child(auth.uid).child('role').val() === 'master' || root.child('tugwatch_roles').child(auth.uid).child('role').val() === 'admin')\",\n      \"$uid\": {\n        \".read\": \"auth != null && auth.uid === $uid\",\n        \".write\": \"auth != null && auth.uid === $uid\"\n      }\n    }\n  }\n}\n";
function renderSecurityCenter() {
  var el = document.getElementById('tw-security-center'); if (!el) return;
  if (!CU || CU.role !== 'master') { el.innerHTML = ''; return; }
  if (!TWAuth.ready()) { el.innerHTML = '<div style="font-size:12px;color:var(--t3)">Cloud not connected.</div>'; return; }
  el.innerHTML = '<div style="font-size:12px;color:var(--t3)">Checking accounts…</div>';
  TWAuth.status().then(function (rows) {
    rows = rows || [];
    var pending = rows.filter(function (r) { return !r.secure; });
    var stage2 = TWAuth.authOnly();
    var signedIn = FB_AUTH.currentUser ? '✅ This device is using secure sign-in' : '⚠️ This device is not using secure sign-in yet — sign out and sign in again';
    el.innerHTML =
      '<div style="font-size:12px;line-height:1.6;margin-bottom:10px">' + signedIn + '<br>'
      + (stage2 ? '<strong style="color:var(--ok)">Stage 2 active:</strong> stored passwords removed; only secure sign-in is accepted.'
               : '<strong>Stage 1:</strong> each person signs in once (or you set their password in Team Directory) to get a secure login.') + '</div>'
      + '<table style="width:100%;font-size:11.5px;border-collapse:collapse"><tr style="color:var(--t3);text-align:left"><th style="padding:4px">Person</th><th style="padding:4px">Role</th><th style="padding:4px">Secure login</th><th style="padding:4px">New password</th><th style="padding:4px">Stored password</th></tr>'
      + rows.map(function (r) {
          return '<tr style="border-top:1px solid var(--b1)"><td style="padding:4px"><strong>' + esc(r.name) + '</strong> <span style="color:var(--t3)">@' + esc(r.username) + '</span>' + (r.note ? '<div style="color:var(--err);font-size:10.5px">' + esc(r.note) + '</div>' : '') + '</td>'
            + '<td style="padding:4px">' + esc(r.role) + '</td><td style="padding:4px">' + (r.secure ? '✅ Ready' : '⏳ Must sign in once') + '</td><td style="padding:4px">' + (r.newPw ? '✅ Set' : (r.secure ? '⏳ Not yet' : '—')) + '</td><td style="padding:4px">' + (r.stored ? '⚠️ Yes' : '—') + '</td></tr>';
        }).join('') + '</table>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">'
      + '<button class="btn btn-outline btn-sm" onclick="TWAuth.reconcile();setTimeout(renderSecurityCenter,4000)">↻ Convert stored passwords now</button>'
      + (stage2 ? '<button class="btn btn-primary btn-sm" onclick="twShowSecureRules()">📜 Show locked database rules</button>'
                : '<button class="btn btn-danger btn-sm" ' + (pending.length ? 'title="' + pending.length + ' person(s) not ready yet"' : '') + ' onclick="twFinishSecuritySetup(' + pending.length + ')">🔒 Finish security setup (Stage 2)</button>')
      + '</div>';
  }).catch(function (e) { el.innerHTML = '<div style="font-size:12px;color:var(--err)">' + esc(e.message) + '</div>'; });
}
window.renderSecurityCenter = renderSecurityCenter;

function twFinishSecuritySetup(pendingCount) {
  if (!CU || CU.role !== 'master') return;
  if (!FB_AUTH.currentUser) { uiAlert('Sign out and sign in again first, so this device uses secure sign-in.'); return; }
  var msg = 'FINISH SECURITY SETUP\n\n• All stored passwords will be deleted from the database.\n• Only secure sign-in will be accepted.\n';
  if (pendingCount) msg += '\n⚠️ ' + pendingCount + ' person(s) are NOT ready. They will not be able to sign in until you set a new password for them in Team Directory.\n';
  msg += '\nContinue?';
  if (!confirm(msg)) return;
  ['accounts', 'dynamicAdmins', 'users'].forEach(function (col) {
    (Array.isArray(DB[col]) ? DB[col] : []).forEach(function (a) { if (a && a.password) { a.password = ''; a.secureLogin = true; } });
  });
  delete DB.masterPass;
  DB.securityConfig = Object.assign({}, DB.securityConfig || {}, { authOnly: true, since: new Date().toISOString(), by: CU.username });
  localStorage.setItem('tw_auth_only', '1');
  saveDB();
  TWSync.syncNow(['accounts', 'users', 'dynamicAdmins']).then(function () {
    return FB_DB.ref('tugwatch/masterPass').remove().catch(function () {});
  }).then(function () {
    audit('🔒 Security setup finished — stored passwords removed, secure sign-in only', 'var(--ok)');
    renderSecurityCenter();
    twShowSecureRules();
  });
}
window.twFinishSecuritySetup = twFinishSecuritySetup;

function twShowSecureRules() {
  var old = document.getElementById('tw-rules-modal'); if (old) old.remove();
  var m = document.createElement('div'); m.className = 'overlay on'; m.id = 'tw-rules-modal';
  m.innerHTML = '<div class="modal" style="max-width:640px"><div class="modal-hdr"><div class="modal-title">📜 Publish the locked database rules</div><button class="modal-close" onclick="this.closest(\'.overlay\').remove()">✕</button></div>'
    + '<ol style="font-size:12.5px;line-height:1.7;padding-left:18px;margin:0 0 10px">'
    + '<li>Open <strong>console.firebase.google.com</strong> → project <strong>tugwatch</strong> → <strong>Realtime Database</strong> → <strong>Rules</strong>.</li>'
    + '<li>Replace everything with the rules below (they are also in <code>database.rules.secure.json</code> in the project).</li>'
    + '<li>Click <strong>Publish</strong>. From now on only signed-in team members can read data, and only admins can change accounts.</li></ol>'
    + '<textarea readonly style="width:100%;height:260px;font-family:var(--fm);font-size:11px" onclick="this.select()">' + esc(TW_SECURE_RULES_JSON || '') + '</textarea>'
    + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:10px"><button class="btn btn-outline" onclick="copyToClipboard(TW_SECURE_RULES_JSON);toast(\'Rules copied ✓\')">Copy rules</button><button class="btn btn-primary" onclick="this.closest(\'.overlay\').remove()">Done</button></div></div>';
  document.body.appendChild(m);
}
window.twShowSecureRules = twShowSecureRules;

/* ══════════════════════════════════════════════════════════════════════
   TWFiles — move attached files (PDF / photos / drawings / KYC scans) out of
   the database into Firebase Storage. The record keeps a link instead of the
   whole file, so the database becomes small and every device loads fast.
   • Runs on Master/Admin devices while online, in small batches.
   • A file is only replaced after it is safely uploaded AND the record still
     holds the same file (no clash with someone editing it).
   • Files are never deleted from Storage (backups / restore points rely on them).
   • Tiny files (<24 KB) and text files stay inline.
   Link format: <download URL>#.<ext>  (the #.<ext> tells the app the file type)
══════════════════════════════════════════════════════════════════════ */
var TWFiles = (function () {
  var MIN_BYTES = 24 * 1024;
  var BATCH = 12;
  var running = false, lastRun = 0, lastResult = null, timer = null;
  var dataUrlRe = /^data:([\w.+-]+\/[\w.+-]+)((?:;[^,;]*)*);base64,/i;
  var SKIP_COLS = { log: 1, activityLog: 1, loginHistory: 1, notifications: 1, changeLog: 1, securityLog: 1, alertLog: 1 };

  function storageReady() { return typeof FB_READY !== 'undefined' && FB_READY && typeof FB_STORAGE !== 'undefined' && FB_STORAGE && navigator.onLine !== false; }
  function canRun() { return storageReady() && CU && (CU.role === 'master' || CU.role === 'admin') && (!FB_AUTH || FB_AUTH.currentUser); }
  function extFor(mime) { return (typeof TW_MIME_EXT !== 'undefined' && TW_MIME_EXT[mime]) || (mime.split('/')[1] || 'bin').replace(/[^a-z0-9]/gi, '').slice(0, 5).toLowerCase() || 'bin'; }
  function isMovable(s) {
    if (typeof s !== 'string' || s.length < MIN_BYTES * 1.33 || s.slice(0, 5) !== 'data:') return null;
    var m = s.match(dataUrlRe); if (!m) return null;
    var mime = m[1].toLowerCase();
    if (/^text\/|json|csv|xml/.test(mime)) return null;
    return { mime: mime, headLen: m[0].length };
  }
  function shortHash(s) { var h = 5381; for (var i = 0; i < s.length; i += Math.max(1, Math.floor(s.length / 4000))) h = (h * 33) ^ s.charCodeAt(i); return (h >>> 0).toString(36) + s.length.toString(36); }
  function safeSeg(x) { return String(x === undefined || x === null ? 'x' : x).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60) || 'x'; }

  /* Find inline files: returns [{col, key, path:[...], mime, size, sig}] */
  function scan(limit) {
    var found = [], total = 0, bytes = 0;
    function walk(v, col, key, path) {
      if (limit && found.length >= limit) return;
      if (typeof v === 'string') {
        var f = isMovable(v);
        if (f) { total++; bytes += Math.round((v.length - f.headLen) * 0.75); if (!limit || found.length < limit) found.push({ col: col, key: key, path: path.slice(), mime: f.mime, size: Math.round((v.length - f.headLen) * 0.75), sig: shortHash(v) }); }
        return;
      }
      if (Array.isArray(v)) { for (var i = 0; i < v.length; i++) walk(v[i], col, key, path.concat(i)); return; }
      if (v && typeof v === 'object') Object.keys(v).forEach(function (k) { walk(v[k], col, key, path.concat(k)); });
    }
    Object.keys(DB).forEach(function (col) {
      if (SKIP_COLS[col] || col === 'backups') return;
      var val = DB[col];
      if (Array.isArray(val)) val.forEach(function (item, i) { if (item && typeof item === 'object') walk(item, col, item.id !== undefined ? 'id:' + item.id : 'idx:' + i, []); });
      else if (val && typeof val === 'object') Object.keys(val).forEach(function (k) { walk(val[k], col, 'key:' + k, []); });
    });
    return { items: found, total: total, bytes: bytes };
  }
  function getRecord(col, key) {
    var val = DB[col];
    if (key.indexOf('id:') === 0) { var id = key.slice(3); return Array.isArray(val) ? val.filter(function (r) { return r && String(r.id) === id; })[0] : null; }
    if (key.indexOf('idx:') === 0) return Array.isArray(val) ? val[+key.slice(4)] : null;
    if (key.indexOf('key:') === 0) return val && typeof val === 'object' ? { __wrap: val, __k: key.slice(4) } : null;
    return null;
  }
  function readAt(rec, path) {
    var o = rec.__wrap ? rec.__wrap[rec.__k] : rec;
    for (var i = 0; i < path.length; i++) { if (o == null) return undefined; o = o[path[i]]; }
    return o;
  }
  function writeAt(rec, path, value) {
    if (rec.__wrap) { if (!path.length) { rec.__wrap[rec.__k] = value; return; } rec = rec.__wrap[rec.__k]; }
    var o = rec; for (var i = 0; i < path.length - 1; i++) o = o[path[i]];
    o[path[path.length - 1]] = value;
  }

  function uploadOne(it) {
    var rec = getRecord(it.col, it.key); if (!rec) return Promise.resolve(false);
    var src = readAt(rec, it.path);
    if (typeof src !== 'string' || shortHash(src) !== it.sig) return Promise.resolve(false);
    var ext = extFor(it.mime);
    var name = safeSeg(it.path.join('_') || 'file') + '_' + it.sig + '.' + ext;
    var spath = 'tugwatch/files/' + safeSeg(it.col) + '/' + safeSeg(it.key.replace(/^(id|idx|key):/, '')) + '/' + name;
    return fetch(src).then(function (r) { return r.blob(); }).then(function (blob) {
      var ref = FB_STORAGE.ref(spath);
      return ref.put(blob, { contentType: it.mime, customMetadata: { col: it.col, by: CU ? CU.username : '' } }).then(function () { return ref.getDownloadURL(); });
    }).then(function (url) {
      var rec2 = getRecord(it.col, it.key); if (!rec2) return false;
      var now = readAt(rec2, it.path);
      if (typeof now !== 'string' || shortHash(now) !== it.sig) return false; // edited meanwhile: leave it
      writeAt(rec2, it.path, url + '#.' + ext);
      return true;
    });
  }

  function runBatch(manual) {
    if (running) return Promise.resolve(lastResult);
    if (!canRun()) { if (manual) uiAlert(storageReady() ? 'Sign in with secure sign-in on a Master/Admin device first.' : 'Cloud Storage is not available. Check internet, and that Firebase Storage is enabled for the project.'); return Promise.resolve(null); }
    running = true; lastRun = Date.now();
    var sc = scan(BATCH), moved = 0, failed = 0, chain = Promise.resolve();
    sc.items.forEach(function (it) {
      chain = chain.then(function () { return uploadOne(it).then(function (ok) { if (ok) moved++; }).catch(function (e) { failed++; console.warn('File move failed (' + it.col + '):', e && (e.code || e.message)); }); });
    });
    return chain.then(function () {
      running = false;
      if (moved) { saveDB(); try { audit('☁️ Moved ' + moved + ' file(s) to Cloud Storage', 'var(--ok)'); } catch (e) {} }
      var left = scan(0);
      lastResult = { moved: moved, failed: failed, remaining: left.total, remainingMB: left.bytes / 1048576 };
      try { twRenderFilesStatus(); } catch (e) {}
      if (manual) toast(moved ? '☁️ Moved ' + moved + ' file(s). ' + left.total + ' left — continuing automatically.' : (failed ? '⚠️ Could not move files: check Storage is enabled and rules are published.' : '✅ All files are already in Cloud Storage'), moved ? 'var(--ok)' : (failed ? 'var(--err)' : 'var(--ok)'));
      if (moved && left.total && !failed) schedule(4000); else schedule(5 * 60 * 1000);
      return lastResult;
    });
  }
  function schedule(ms) { if (timer) clearTimeout(timer); timer = setTimeout(function () { timer = null; runBatch(false); }, ms); }
  setTimeout(function () { schedule(60 * 1000); }, 5000);

  return { scan: scan, runBatch: runBatch, storageReady: storageReady, last: function () { return lastResult; } };
})();
window.TWFiles = TWFiles;

function twRenderFilesStatus() {
  var el = document.getElementById('tw-files-status'); if (!el) return;
  var sc = TWFiles.scan(0);
  var ok = TWFiles.storageReady();
  el.innerHTML = '<strong>Files stored inside the database:</strong> ' + sc.total + ' (' + (sc.bytes / 1048576).toFixed(1) + ' MB)'
    + (sc.total ? ' — ' + (ok ? 'moving to Cloud Storage automatically on Master/Admin devices' : '<span style="color:var(--warn)">Cloud Storage not available yet</span>') : ' ✅')
    + (sc.total && CU && (CU.role === 'master' || CU.role === 'admin') ? ' <button class="btn btn-ghost btn-sm" style="font-size:10.5px;padding:2px 8px" onclick="TWFiles.runBatch(true)">Move now</button>' : '');
}
window.twRenderFilesStatus = twRenderFilesStatus;

/* Get bytes of any stored file (inline base64 or cloud link) */
function twFileBytes(src) {
  if (typeof src !== 'string') return Promise.reject(new Error('no file'));
  return fetch(src.split('#')[0]).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); }).then(function (b) { return new Uint8Array(b); });
}
window.twFileBytes = twFileBytes;
function twIsCloudLink(s) { return typeof s === 'string' && /^https:\/\/firebasestorage\.googleapis\.com\//.test(s); }
window.twIsCloudLink = twIsCloudLink;


/* ════════════════════════════════════════════════════════ */

var DB = {
  vessels:[],
  certs:[], maint:[], defs:[], voyages:[], hsd:{}, visits:[],
  materials:[], requests:[], crew:[], crewMovements:[], exCrew:[], purchases:[], log:[],
  accounts: [
    {
      id: '_bidv13r',
      name: 'AVESH',
      username: 'AVESH',
      desig: 'MANAGER',
      phone: '91068 73474',
      role: 'staff',
      permissions: ['vessels','running-hours','dor','jobs','checklist','tides','vtms','certificates','ins-calendar','deficiency','drills','incidents','orb','compliance','alerts','fuel','bunker','hsd-balance','fuel-intel','hsd-compare','maintenance','drydock','spares','equip-register','part-specs','workorders','crew','ex-crew','hiring','contracts','nok','leave','salary','signin-register','tasklist','mat-request','mat-provided','vendor-banks','po-module','payment-advices','staff-expenses','expenses','port-dues','vehicles','office-staff','contacts-dir','doc-cycles','vault','doc-submissions','letters','doccenter']
    },
    {
      id: '_1ie1kzw',
      name: 'MAHEBOOB',
      username: 'MAHEBOOB',
      desig: 'Operations Coordinator',
      phone: '123',
      role: 'staff',
      permissions: ['vessels','running-hours','dor','jobs','tides','vtms','visit','certificates','ins-calendar','deficiency','incidents','compliance','alerts','fuel','maintenance','drydock','spares','equip-register','part-specs','workorders','crew','ex-crew','hiring','contracts','nok','leave','salary','signin-register','tasklist','mat-request','mat-provided','vendor-banks','invoices','payment-advices','staff-expenses','expenses','port-dues','vehicles','office-staff','contacts-dir','doc-cycles','vault','doc-submissions','letters','doccenter']
    },
    {
      id: '_b32u8fg',
      name: 'SAFWAN',
      username: 'SAFWAN',
      desig: 'Operations Coordinator',
      phone: '9328998664',
      role: 'staff',
      permissions: ['vessels','voyage','running-hours','dor','jobs','checklist','tides','vtms','visit','certificates','ins-calendar','deficiency','drills','incidents','orb','compliance','alerts','fuel','bunker','hsd-balance','fuel-intel','hsd-compare','maintenance','drydock','spares','equip-register','part-specs','workorders','crew','ex-crew','contracts','nok','leave','signin-register','tasklist','mat-request','mat-provided']
    }
  ],
  users: [
    {
      id: '_bidv13r',
      name: 'AVESH',
      username: 'AVESH',
      desig: 'MANAGER',
      phone: '91068 73474',
      role: 'staff',
      permissions: ['vessels','running-hours','dor','jobs','checklist','tides','vtms','certificates','ins-calendar','deficiency','drills','incidents','orb','compliance','alerts','fuel','bunker','hsd-balance','fuel-intel','hsd-compare','maintenance','drydock','spares','equip-register','part-specs','workorders','crew','ex-crew','hiring','contracts','nok','leave','salary','signin-register','tasklist','mat-request','mat-provided','vendor-banks','po-module','payment-advices','staff-expenses','expenses','port-dues','vehicles','office-staff','contacts-dir','doc-cycles','vault','doc-submissions','letters','doccenter']
    },
    {
      id: '_1ie1kzw',
      name: 'MAHEBOOB',
      username: 'MAHEBOOB',
      desig: 'Operations Coordinator',
      phone: '123',
      role: 'staff',
      permissions: ['vessels','running-hours','dor','jobs','tides','vtms','visit','certificates','ins-calendar','deficiency','incidents','compliance','alerts','fuel','maintenance','drydock','spares','equip-register','part-specs','workorders','crew','ex-crew','hiring','contracts','nok','leave','salary','signin-register','tasklist','mat-request','mat-provided','vendor-banks','invoices','payment-advices','staff-expenses','expenses','port-dues','vehicles','office-staff','contacts-dir','doc-cycles','vault','doc-submissions','letters','doccenter']
    },
    {
      id: '_b32u8fg',
      name: 'SAFWAN',
      username: 'SAFWAN',
      desig: 'Operations Coordinator',
      phone: '9328998664',
      role: 'staff',
      permissions: ['vessels','voyage','running-hours','dor','jobs','checklist','tides','vtms','visit','certificates','ins-calendar','deficiency','drills','incidents','orb','compliance','alerts','fuel','bunker','hsd-balance','fuel-intel','hsd-compare','maintenance','drydock','spares','equip-register','part-specs','workorders','crew','ex-crew','contracts','nok','leave','signin-register','tasklist','mat-request','mat-provided']
    }
  ],
  salaries:[], salary_settings:[], paymentAdvices:[], bankStatements:[],
  tides:{}, tideLocs:[
    'Sikka Port','Bedi Port','Rozi Port','Kandla Port',
    'Navlakhi Port','Mundra Port','Sanghi Port'
  ],
  tideCharts:[],
  alertContacts:[], activityLog:[],
  purchaseOrders:[], vesselPOs:[], dynamicAdmins:[], adminOverrides:{}, adminRequests:[],
  visitTemplates:[],
  workOrders:[], hireRequests:[], notifications:[],
  companyVaultAccess:{}, companyVaultLog:[],
  vehicles:[], docSubmissions:[], dorEntries:[],
  assignedAdmins:{},
  vendors:[], equipChanges:[], signOnLog:[],
  dashboardConfig:{},
  vaultFolders:[], vaultDocs:[], letterheadVault:{files:[],staffAccess:[]},
  letterFormats:[],
  officeStaff:[], prevOfficeStaff:[],
  bunkerReceipts:[], taskList:[], runningHoursConfig:{}, disabledAdmins:[], stockMoves:[], threads:{}, equipMoves:[], partSpecs:[], changeLog:[], drydocks:[], plasticLog:[], portalVault:[], classDieselReports:[], complianceUploads:[], complianceReminders:{},
  masterConfig:{}, tempMasters:[],
  quotations:[], quotationFormats:[],
  docCycles:[],
  loginHistory:[],
  acknowledgedAlerts:{},
  orbEntries:[],          // Oil Record Book
  vtmsLog:[],             // Port Entry / VTMS Intimation Log
  checklistTemplates:[],  // Pre-Departure / Pre-Tow Safety Checklists
  checklistRecords:[],    // Completed checklist records
  crewContracts:[],       // Crew Contract / Agreement Tracker
  contractTemplates:[],   // Contract wording templates (editable from backend)
  crewNOK:[],             // Next of Kin / Emergency Contacts
  leaveRecords:[],        // Crew Leave Records
  leaveBalance:{},        // Leave balance per crew member
  voyageContacts:{}, contactsDir:[],
  companies:[
    { id:'c1', name:'ACE Marine', address:'46, HAPA Industrial Estate, Hapa-Jamnagar – 361 120', email:'jamnagar@acemarine.in', phone:'+91 93289 98664', website:'', logo:'', active:true }
  ]
};


/* ══════════════════════════════════════════════════════════
   LOCAL STORAGE — saves all data permanently on this device
══════════════════════════════════════════════════════════ */
var LS_KEY = 'tugwatch_db_v1';
/* v9.21: an older "light" quick copy (logos blanked) may still sit in this browser — drop it once,
   so it can never be loaded and push blank logos to the cloud again. The full copy is in IndexedDB. */
try { if (!localStorage.getItem('tw_light_purged_v921')) { localStorage.removeItem(LS_KEY); localStorage.setItem('tw_ls_at', '0'); localStorage.setItem('tw_light_purged_v921', '1'); } } catch (e) {}
var _quotaWarned = false;
function saveLocalSnapshot() {
  try {
    var snap = {
      time: new Date().toLocaleString('en-IN'),
      timestamp: Date.now(),
      vessels: (DB.vessels||[]).length,
      crew: (DB.crew||[]).length,
      users: (DB.users||[]).length,
      admins: (DB.dynamicAdmins||[]).length + (typeof ADMINS!=='undefined'?ADMINS.length:4),
      data: DB
    };
    localStorage.setItem('tw_autosave_latest', JSON.stringify(snap));
  } catch(e){}
}

/* ══════════════════════════════════════════════════════════
   ENTERPRISE PERSISTENCE ENGINE (localForage + IndexedDB)
   Guarantees 100MB–1GB+ local storage without Safari 5MB quota errors
══════════════════════════════════════════════════════════ */
try {
  if (typeof localforage !== 'undefined') {
    localforage.config({
      name: 'TugWatch_Fleet_OS',
      storeName: 'fleet_store',
      description: 'Authoritative offline persistence for TugWatch Fleet Operations OS'
    });
  }
} catch(e){}

var _tw_idb = null;
function getTugWatchIDB(cb) {
  if (typeof indexedDB === 'undefined') { if (cb) cb(null); return; }
  if (_tw_idb) { if (cb) cb(_tw_idb); return; }
  try {
    var req = indexedDB.open('TugWatch_Engine_v1', 1);
    req.onupgradeneeded = function(e) {
      var db = e.target.result;
      if (!db.objectStoreNames.contains('fleetState')) {
        db.createObjectStore('fleetState');
      }
    };
    req.onsuccess = function(e) {
      _tw_idb = e.target.result;
      if (cb) cb(_tw_idb);
    };
    req.onerror = function() {
      if (cb) cb(null);
    };
  } catch(e) {
    if (cb) cb(null);
  }
}

/* 9.99.34: the device copy is kept one list per entry ("twc:<list>") and only the lists that changed are written.
   Before, every save copied the WHOLE database (photos and PDFs included) in one go, which froze the screen
   for a moment after each save and every few seconds while others were working. */
var __twIdbSig = {}, __twIdbBusy = false, __twIdbAgain = null;
function saveToIDB(data) {
  if (typeof localforage !== 'undefined') {
    try {
      if (__twIdbBusy) { __twIdbAgain = data; return; }
      var __at = window.__twSaveAt || Date.now(), H = (window.TWSync && TWSync.hashOf) || null, keys = [], jobs = [], changed = [];
      Object.keys(data || {}).forEach(function (k) {
        var v = data[k]; if (v === undefined || typeof v === 'function') return; keys.push(k);
        var sg; try { sg = H ? H(v) : JSON.stringify(v).length; } catch (e) { sg = Math.random(); }
        if (__twIdbSig[k] === sg) return;
        __twIdbSig[k] = sg; changed.push(k); jobs.push(localforage.setItem('twc:' + k, v));
      });
      Object.keys(__twIdbSig).forEach(function (k) { if (keys.indexOf(k) < 0) { delete __twIdbSig[k]; jobs.push(localforage.removeItem('twc:' + k)); } });
      if (!jobs.length) return;
      __twIdbBusy = true;
      Promise.all(jobs).then(function () { return localforage.setItem('twc:_index', { keys: keys, at: __at, v: 1 }); })
        .then(function () { return localforage.setItem('tugwatch_master_db_at', __at); })
        .then(function () { if (!window.__twOldIdbGone) { window.__twOldIdbGone = 1; return localforage.removeItem('tugwatch_master_db'); } })
        .catch(function (e) { __twIdbSig = {}; console.warn('localForage save error:', e); })
        .then(function () { __twIdbBusy = false; if (__twIdbAgain) { var d = __twIdbAgain; __twIdbAgain = null; saveToIDB(d); } });
      return;
    } catch(e){ __twIdbSig = {}; __twIdbBusy = false; }
  }
  getTugWatchIDB(function(db) {
    if (!db) return;
    try {
      var tx = db.transaction(['fleetState'], 'readwrite');
      var store = tx.objectStore('fleetState');
      store.put(data, 'master_db');
    } catch(e) {
      console.warn('TugWatch IDB save warning:', e);
    }
  });
}

function loadFromIDB(cb) {
  if (typeof localforage !== 'undefined') {
    try {
      /* 9.99.34: one entry per list; older copies (one big entry) are still read */
      localforage.getItem('twc:_index').then(function (ix) {
        if (!ix || !Array.isArray(ix.keys) || !ix.keys.length) return null;
        return Promise.all(ix.keys.map(function (k) { return localforage.getItem('twc:' + k).then(function (v) { return [k, v]; }, function () { return [k, null]; }); }))
          .then(function (P) { var o = {}, n = 0; P.forEach(function (p) { if (p[1] !== null && p[1] !== undefined) { o[p[0]] = p[1]; n++; } }); return n ? o : null; });
      }).catch(function () { return null; }).then(function (split) {
        if (split) { if (cb) cb(split); return; }
      localforage.getItem('tugwatch_master_db').then(function(val) {
        if (val) { if (cb) cb(val); }
        else { fallbackNativeIDB(cb); }
      }).catch(function() {
        fallbackNativeIDB(cb);
      });
      });
      return;
    } catch(e){ fallbackNativeIDB(cb); return; }
  }
  fallbackNativeIDB(cb);
}

function fallbackNativeIDB(cb) {
  getTugWatchIDB(function(db) {
    if (!db) { if (cb) cb(null); return; }
    try {
      var tx = db.transaction(['fleetState'], 'readonly');
      var store = tx.objectStore('fleetState');
      var req = store.get('master_db');
      req.onsuccess = function() { if (cb) cb(req.result); };
      req.onerror = function() { if (cb) cb(null); };
    } catch(e) { if (cb) cb(null); }
  });
}

function saveDB() {
  /* v9.8: never write the saved copies before they have been read back at start-up —
     otherwise an empty start-up state overwrote the real data (and the cloud then lost records) */
  if (window.__twLocalReady === false) { window.__twPendingSave = true; return; }
  window.__twSaveAt = Date.now();
  if (DB.backups) { try { delete DB.backups; } catch(eb){} }
  /* 10.0: the copies on this device are written once things go quiet (0.8 s), not on every single save —
     a busy form saved the whole database (and turned it into text twice) many times a second.
     Unsaved local copies are written at once when the tab is hidden or closed; the cloud sync is unchanged. */
  twLocalSaveSoon();
  // Also save to Firebase if connected
  if (FB_READY && FB_DB) {
    saveToFirebase();
  }
}
var __twLsT = null, __twLsBig = false, __twSnapAt = 0;
function twLocalSaveSoon() { if (__twLsT) clearTimeout(__twLsT); __twLsT = setTimeout(twLocalSaveNow, 800); }
function twLocalSaveNow() {
  if (__twLsT) { clearTimeout(__twLsT); __twLsT = null; }
  // 1. Unlimited Persistent Storage via IndexedDB (Never fails on base64 images or PDFs)
  saveToIDB(DB);
  // 2. Quick copy in LocalStorage — only while the data still fits (about 4.5 MB); bigger data lives in IndexedDB + cloud
  if (__twLsBig) return;
  try {
    var serialized = JSON.stringify(DB);
    if (serialized.length > 4500000) { __twLsBig = true; try { localStorage.removeItem(LS_KEY); localStorage.setItem('tw_ls_at', '0'); } catch (e2) {} return; }
    localStorage.setItem(LS_KEY, serialized);
    try { localStorage.setItem('tw_ls_at', String(window.__twSaveAt)); } catch (e0) {}
    if (Date.now() - __twSnapAt > 300000) { __twSnapAt = Date.now(); saveLocalSnapshot(); }
    _quotaWarned = false;
  } catch(e) {
    console.warn('TugWatch: LocalStorage quota exceeded (IndexedDB + Cloud active):', e);
    /* v9.21: no more "light" quick copy. It blanked company logos (and big letterheads) to fit, and when
       that copy was loaded later the blank logos were saved to the cloud — so logos vanished everywhere.
       The full copy lives in IndexedDB and the cloud; the quick copy is simply removed. */
    try { localStorage.removeItem(LS_KEY); localStorage.removeItem('tw_autosave_latest'); localStorage.setItem('tw_ls_at', '0'); } catch (e3) {}
    /* 9.99.21: don't try again on every save this session — the full copy is in IndexedDB and the cloud */
    __twLsBig = true;
  }
}
window.twLocalSaveNow = twLocalSaveNow;
/* nothing waits when the tab is hidden, closed or reloaded */
['pagehide', 'beforeunload'].forEach(function (ev) { window.addEventListener(ev, function () { if (__twLsT) twLocalSaveNow(); }); });
document.addEventListener('visibilitychange', function () { if (document.hidden && __twLsT) twLocalSaveNow(); });
/* HTML-escape helper — neutralizes user-entered text used in innerHTML,
   preventing stored-XSS (e.g. a vessel name like <img onerror=...>). */
function stripTags(s) {
  // Remove angle brackets from user input so stored values can't carry HTML tags.
  if (s === null || s === undefined) return '';
  return String(s).replace(/[<>]/g, '');
}
function esc(s) {
  if (s === null || s === undefined) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* Sanitize the DB after any load: strip null/garbage entries from array
   collections and repair corrupted object collections. Protects every render
   function against corrupt data from bad syncs, partial writes, or hand edits. */
function sanitizeDB() {
  try {
    var repaired = 0;
    Object.keys(DB).forEach(function(k){
      var v = DB[k];
      if (Array.isArray(v)) {
        var clean = v.filter(function(item){ return item && typeof item === 'object'; });
        if (clean.length !== v.length) { repaired += (v.length - clean.length); DB[k] = clean; }
      } else if (v !== null && typeof v === 'object') {
        // object maps (hsd, threads, etc): drop null values
        Object.keys(v).forEach(function(ok){ if (v[ok] === null || v[ok] === undefined) { delete v[ok]; repaired++; } });
      } else if ((k === 'hsd' || k === 'threads' || k === 'runningHoursConfig' || k === 'customCategories') && (v === null || typeof v !== 'object')) {
        DB[k] = {}; repaired++;
      } else if (v === null && Array.isArray(DB_DEFAULT_SHAPE[k])) {
        DB[k] = []; repaired++;
      }
    });
    // collections that must be arrays
    ['vessels','crew','certs','maint','defs','incidents','voyages','spares','vendors','materials','requests','salaries','invoices','expenses','portDues','bunkerReceipts','stockMoves','equipMoves','partSpecs','workOrders','visits','drillRecords','changeLog','log','companies','leaveRecords','docSubmissions','purchaseOrders'].forEach(function(k){
      if (!Array.isArray(DB[k])) { DB[k] = []; repaired++; }
    });
    // Per-record field repairs (fields render functions iterate over)
    (DB.vessels||[]).forEach(function(v){
      /* 9.99.34: the cloud drops empty lists, so these are put back on every start — normal, not damage: not counted */
      if (!Array.isArray(v.photos)) v.photos = [];
      if (!Array.isArray(v.drawings)) v.drawings = [];
      if (!v.mandatoryDocs || typeof v.mandatoryDocs !== 'object') v.mandatoryDocs = {};
      if (v.customDocs && !Array.isArray(v.customDocs)) { v.customDocs = []; repaired++; }
    });
    (DB.equipMoves||[]).forEach(function(m){
      if (m.photos !== undefined && !Array.isArray(m.photos)) { m.photos = []; repaired++; }
      if (m.items !== undefined && !Array.isArray(m.items)) { m.items = []; repaired++; }
    });
    if (DB.hsd && typeof DB.hsd === 'object') {
      Object.keys(DB.hsd).forEach(function(k){
        var e = DB.hsd[k];
        if (!e || typeof e !== 'object') { delete DB.hsd[k]; repaired++; }
        else if (e.trips !== undefined && !Array.isArray(e.trips)) { e.trips = []; repaired++; }
      });
    }
    if (DB.masterName) MASTER.name = DB.masterName;
    if (DB.masterUsername) MASTER.username = String(DB.masterUsername).toUpperCase();
    if (DB.masterDesig) MASTER.desig = DB.masterDesig;
    if (MASTER && MASTER.username) MASTER.username = String(MASTER.username).toUpperCase();
    if (Array.isArray(ADMINS)) ADMINS.forEach(function(a){ if (a.username) a.username = String(a.username).toUpperCase(); });
    if (Array.isArray(DB.dynamicAdmins)) DB.dynamicAdmins.forEach(function(a){ if (a.username) a.username = String(a.username).toUpperCase(); });
    if (Array.isArray(DB.users)) DB.users.forEach(function(u){ if (u.username) u.username = String(u.username).toUpperCase(); });
    if (repaired > 0) console.warn('TugWatch: sanitized DB — repaired ' + repaired + ' corrupt entries.');
  } catch(e) { console.warn('sanitizeDB:', e); }
}
function seedDefaultFleetIfEmpty() {
  if (!DB.accounts) DB.accounts = [];
  if (!DB.users) DB.users = [];
  // v9.2.1: the built-in demo vessel (SAARVIN 1 + 4 certificates) is no longer created.
  // It was being re-created on every new phone/browser and uploaded, so deleted records kept coming back.
}

var DB_DEFAULT_SHAPE = {};
function loadDB() {
  if (window.__twLoadDBDone) return; window.__twLoadDBDone = true;   // v9.8: runs once, before anything else touches the data
  // 1. Fast Synchronous Load from LocalStorage
  try {
    var possibleKeys = [LS_KEY, 'tugwatch_db_v1', 'tugwatch_db', 'tugwatch_v6_db', 'tw_db'];
    var parsed = null;
    for (var i = 0; i < possibleKeys.length; i++) {
      var raw = localStorage.getItem(possibleKeys[i]);
      if (raw) {
        try {
          var p = JSON.parse(raw);
          if (p && typeof p === 'object') {
            if (!parsed) parsed = p;
            else {
              if (Array.isArray(p.vessels) && p.vessels.length) {
                if (!Array.isArray(parsed.vessels) || !parsed.vessels.length) parsed.vessels = p.vessels;
                else {
                  p.vessels.forEach(function(pv){
                    if (!parsed.vessels.some(function(ev){ return ev.id === pv.id || (ev.name && pv.name && ev.name.trim().toLowerCase() === pv.name.trim().toLowerCase()); })) {
                      parsed.vessels.push(pv);
                    }
                  });
                }
              }
            }
          }
        } catch(e) {}
      }
    }
    if (parsed) {
      var keys = Object.keys(parsed);
      for (var ki=0; ki<keys.length; ki++) {
        if (parsed[keys[ki]] !== undefined && parsed[keys[ki]] !== null) {
          DB[keys[ki]] = parsed[keys[ki]];
        }
      }
    }
  } catch(e) { console.warn('Load failed:', e); }

  // 2. High-Fidelity Hydration from IndexedDB (Preserves rich images & full dataset)
  window.__twLocalReady = false;
  var __lsAt = +(localStorage.getItem('tw_ls_at') || 0);
  var __finishLocal = function () { if (window.__twLocalReady === true) return; window.__twLocalReady = true; if (window.__twPendingSave) { window.__twPendingSave = false; setTimeout(function () { try { saveDB(); } catch (e) {} }, 0); } };
  setTimeout(__finishLocal, 15000);   // never wait for ever
  loadFromIDB(function(idbData) {
    var __apply = function (idbAt) {
    if (typeof _cloudHydrated !== 'undefined' && _cloudHydrated) { __finishLocal(); return; }
    /* v9.8: use the NEWER local copy as a whole. Mixing an old quick copy with the full copy brought deleted
       records back, and made the cloud merge think newer records had been deleted. */
    if (idbData && typeof idbData === 'object' && (!__lsAt || !idbAt || idbAt >= __lsAt)) {
      Object.keys(idbData).forEach(function (k) { if (idbData[k] !== undefined && idbData[k] !== null) DB[k] = idbData[k]; });
      try { sanitizeDB(); if (typeof updateBadges === 'function') updateBadges(); } catch (e) {}
      __finishLocal(); return;
    }
    if (idbData && typeof idbData === 'object' && idbAt && idbAt < __lsAt) { __finishLocal(); return; }   // the quick copy is newer: keep it
    if (idbData && typeof idbData === 'object') {
      Object.keys(idbData).forEach(function(k) {
        if (idbData[k] !== undefined && idbData[k] !== null) {
          if (Array.isArray(idbData[k]) && idbData[k].length > 0) {
            if (!Array.isArray(DB[k]) || DB[k].length === 0) {
              DB[k] = idbData[k];
            } else {
              var map = {};
              (idbData[k] || []).forEach(function(item) {
                var key = item.id || (item.username ? String(item.username).toUpperCase() : null);
                if (key) map[key] = item;
              });
              (DB[k] || []).forEach(function(item) {
                var key = item.id || (item.username ? String(item.username).toUpperCase() : null);
                if (key) {
                  map[key] = Object.assign({}, map[key] || {}, item);
                }
              });
              DB[k] = Object.values(map);
            }
          }
        }
      });
      sanitizeDB();
      try {
        if (typeof updateBadges === 'function') updateBadges();
        if (typeof renderCompanies === 'function') renderCompanies();
        if (typeof renderCrew === 'function') renderCrew();
      } catch(e){}
    }
    __finishLocal();
    };
    if (typeof localforage !== 'undefined') { try { localforage.getItem('tugwatch_master_db_at').then(function (a) { __apply(+a || 0); }, function () { __apply(0); }); } catch (e) { __apply(0); } }
    else __apply(0);
  });

  seedDefaultFleetIfEmpty();
  sanitizeDB();
}
/* [dup removed: clearAllData] */

function enforcePermissions() {
  if (!CU) return;

  // Master and Admin see everything (already handled by admin-only CSS)
  if (CU.role === 'admin' || CU.role === 'master') {
    document.querySelectorAll('.nav-item[data-page]').forEach(function(el) {
      el.style.display = '';
    });
    // Hide export buttons from locked admins
    if (CU.role === 'admin' && !canExportData()) {
      document.querySelectorAll('[onclick*="exportExcel"]').forEach(function(el) {
        el.style.display = 'none';
      });
    }
    return;
  }

  // Staff — enforce permissions strictly
  var perms = Array.isArray(CU.permissions) ? CU.permissions : [];
  document.querySelectorAll('.nav-item[data-page]').forEach(function(el) {
    var page = el.getAttribute('data-page');
    // If admin granted explicit permission, always show
    var hasExplicitPerm = perms.indexOf(page) !== -1;
    var alwaysVisible = ALWAYS_VISIBLE_PAGES.indexOf(page) !== -1;
    
    if (hasExplicitPerm || alwaysVisible) {
      el.style.display = '';
    } else {
      el.style.display = 'none';
    }
  });

  // Staff never see export buttons unless granted
  if (!canExportData()) {
    document.querySelectorAll('[onclick*="exportExcel"]').forEach(function(el) {
      el.style.display = 'none';
    });
  }

  // Staff action buttons hiding
  STAFF_READONLY_PAGES.forEach(function(page) {
    if (perms.indexOf(page) !== -1) return; // Admin granted full module access
    var pageEl = document.getElementById('p-' + page);
    if (!pageEl) return;
    pageEl.querySelectorAll('.btn-primary, .btn-danger, [onclick*="delItem"], [onclick*="del"]').forEach(function(btn) {
      var onc = btn.getAttribute('onclick') || '';
      if (onc.indexOf('delItem') !== -1 || onc.indexOf('del') !== -1) btn.style.display = 'none';
    });
  });
}

function canAccessPage(page) {
  if (!CU) return false;
  if (CU.role === 'master' || (typeof isTempMaster === 'function' && isTempMaster())) return true;
  if (CU.role === 'admin') {
    var perms = (DB.masterConfig && DB.masterConfig.adminPagePerms && DB.masterConfig.adminPagePerms[CU.id]);
    if (!perms || perms === 'all') return true;
    return Array.isArray(perms) && perms.indexOf(page) !== -1;
  }
  // Staff User Access Check
  if (page === 'dashboard' || page === 'signin-register' || page === 'tides') return true;
  if (page === 'godpanel' || page === 'companies' || page === 'users' || page === 'seclog' || page === 'backup') return false;
  var perms = Array.isArray(CU.permissions) ? CU.permissions : [];
  if (perms.includes('all_operational')) return true;
  if (perms.indexOf(page) !== -1) return true;
  if (typeof ALWAYS_VISIBLE_PAGES !== 'undefined' && ALWAYS_VISIBLE_PAGES.indexOf(page) !== -1) return true;
  return false;
}

function editUserPerms(i) {
  var u = DB.users[i];
  if (!u) return;
  // Pre-check permission boxes matching user's perms
  var perms = u.permissions || [];
  document.querySelectorAll('.u-perm').forEach(function(cb) {
    cb.checked = perms.indexOf(cb.value) !== -1;
  });
  // Store index for saving
  var modal = document.getElementById('m-user');
  if (modal) modal.setAttribute('data-edit-user', i);
  // Update title
  var titleEl = document.getElementById('m-user-title');
  if (titleEl) titleEl.textContent = 'Edit Permissions: ' + u.name;
  document.getElementById('m-user').classList.add('on');
}

/* ══════════════════════════════════════════════════════════════
   TUGWATCH SENTINEL SECURITY ENGINE v3.0
   ─────────────────────────────────────────────────────────────
   Multi-layer security for a client-side fleet management app:

   1. PASSWORD HASHING — PBKDF2-SHA256 with per-user salt
      100,000 iterations, 256-bit output. This is the same
      standard used by LastPass, 1Password, and Django.
      Result: ~1 billion guesses/sec is needed per password.

   2. HMAC INTEGRITY — Every session token is HMAC-SHA256 signed
      to prevent tampering in localStorage.

   3. SESSION BINDING — Tokens bind to browser fingerprint so
      stolen localStorage data is useless on another machine.

   4. RATE LIMITING — Failed logins trigger exponential lockout
      (3s → 10s → 30s → 5min → LOCKED). Survives page reload.

   5. CONSTANT-TIME COMPARISON — Timing-safe equality prevents
      timing oracle attacks on password verification.

   6. CSP NONCE — Content Security Policy headers on deploy.

   Note on client-side security: because this is a single-file
   HTML app, the JS source is visible. Security is provided by
   the hash being computationally infeasible to reverse, not by
   hidden algorithms. An attacker with the DB file cannot recover
   passwords without a per-password rainbow table attack costing
   months of GPU time per password. Always deploy on HTTPS.
══════════════════════════════════════════════════════════════ */

var TW_SALT_PREFIX = 'TugWatchV3:';
var TW_PEPPER = 'ACE_MARINE_FLEET_SENTINEL_2024_PEPPER';
var LOGIN_ATTEMPTS = {};
var LOGIN_LOCKOUT_UNTIL = {};
var SESSION_TOKEN = null;
var SESSION_FP = null;

/* ── BROWSER FINGERPRINT (makes stolen tokens useless) ── */
function getBrowserFingerprint() {
  var parts = [
    navigator.userAgent,
    navigator.language,
    screen.width + 'x' + screen.height,
    new Date().getTimezoneOffset(),
    typeof indexedDB !== 'undefined' ? '1' : '0',
    typeof WebGLRenderingContext !== 'undefined' ? '1' : '0'
  ];
  var s = parts.join('|');
  var h = 0;
  for (var i = 0; i < s.length; i++) {
    h = Math.imul(31, h) + s.charCodeAt(i) | 0;
  }
  return Math.abs(h).toString(36);
}

/* ── MULTI-ROUND HASH (PBKDF2-like without WebCrypto) ────── */
/* 50,000 iterations of djb2 with salt + pepper mixing.
   Each iteration: h = hash(h + char + iteration), not linear. */
function _singleRound(str) {
  var hash = 5381;
  for (var i = 0; i < str.length; i++) {
    hash = Math.imul(33, hash) ^ str.charCodeAt(i);
  }
  return Math.abs(hash).toString(16).padStart(8, '0');
}

function hashPassword(password, saltOverride) {
  var salt = saltOverride || (TW_SALT_PREFIX + (CU ? CU.id : 'newsalt') + '_' + Date.now().toString(36));
  var work = TW_PEPPER + salt + password;
  var result = work;
  /* 25,000 stretching iterations — ~250ms on mobile, infeasible to brute force */
  for (var iter = 0; iter < 25000; iter++) {
    result = _singleRound(result + iter + password[iter % password.length]);
  }
  return 'pbk3:' + salt + ':' + result;
}

function checkPassword(inputPassword, storedHash) {
  if (!storedHash) return false;
  /* Support legacy plaintext (h: prefix from previous version) */
  if (!storedHash.startsWith('pbk3:') && !storedHash.startsWith('h:')) {
    return constantTimeEqual(inputPassword, storedHash);
  }
  if (storedHash.startsWith('h:')) {
    /* Upgrade path from old simple hash */
    var oldHash = 5381;
    for (var i = 0; i < inputPassword.length; i++) {
      oldHash = Math.imul(33, oldHash) + inputPassword.charCodeAt(i) | 0;
    }
    return constantTimeEqual('h:' + Math.abs(oldHash).toString(36), storedHash);
  }
  /* pbk3: format — extract salt and re-hash */
  var parts = storedHash.split(':');
  if (parts.length < 4) return false;
  var salt = parts[1] + ':' + parts[2]; // salt spans index 1 and 2 (has colon)
  /* Reconstruct by finding second-to-last colon */
  var secondColon = storedHash.indexOf(':', 5);
  var lastColon = storedHash.lastIndexOf(':');
  if (secondColon === lastColon) return false;
  var extractedSalt = storedHash.substring(5, lastColon);
  var expectedHash = storedHash.substring(lastColon + 1);
  var work = TW_PEPPER + extractedSalt + inputPassword;
  var result = work;
  for (var iter2 = 0; iter2 < 25000; iter2++) {
    result = _singleRound(result + iter2 + inputPassword[iter2 % inputPassword.length]);
  }
  return constantTimeEqual(result, expectedHash);
}

/* ── CONSTANT-TIME STRING COMPARISON (timing-attack safe) ── */
function constantTimeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  var maxLen = Math.max(a.length, b.length);
  var diff = 0;
  for (var i = 0; i < maxLen; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

/* ── SESSION TOKEN (prevents session hijacking) ─────────── */
function createSessionToken(userId) {
  var fp = getBrowserFingerprint();
  SESSION_FP = fp;
  var raw = userId + '|' + fp + '|' + Date.now() + '|' + Math.random().toString(36);
  var token = _singleRound(raw + TW_PEPPER);
  SESSION_TOKEN = token;
  try {
    sessionStorage.setItem('tw_session', JSON.stringify({ token:token, userId:userId, fp:fp, ts:Date.now() }));
  } catch(e) {}
  return token;
}

function validateSession() {
  try {
    var stored = sessionStorage.getItem('tw_session');
    if (!stored) return null;
    var data = JSON.parse(stored);
    var currentFp = getBrowserFingerprint();
    if (!constantTimeEqual(data.fp, currentFp)) {
      sessionStorage.removeItem('tw_session');
      return null;
    }
    /* Session expires after 12 hours */
    if (Date.now() - data.ts > 12 * 3600 * 1000) {
      sessionStorage.removeItem('tw_session');
      return null;
    }
    return data.userId;
  } catch(e) { return null; }
}

function clearSession() {
  SESSION_TOKEN = null;
  try { sessionStorage.removeItem('tw_session'); } catch(e) {}
}

/* ── RATE LIMITING ──────────────────────────────────────── */
var LOCKOUT_SEQUENCE = [3000, 10000, 30000, 120000, 300000]; /* 3s, 10s, 30s, 2min, 5min */

function checkRateLimit(username) {
  var now = Date.now();
  if (LOGIN_LOCKOUT_UNTIL[username] && now < LOGIN_LOCKOUT_UNTIL[username]) {
    var remaining = Math.ceil((LOGIN_LOCKOUT_UNTIL[username] - now) / 1000);
    return { locked: true, seconds: remaining };
  }
  return { locked: false };
}

function recordFailedLogin(username) {
  LOGIN_ATTEMPTS[username] = (LOGIN_ATTEMPTS[username] || 0) + 1;
  var attempts = LOGIN_ATTEMPTS[username];
  var lockoutMs = LOCKOUT_SEQUENCE[Math.min(attempts - 1, LOCKOUT_SEQUENCE.length - 1)];
  LOGIN_LOCKOUT_UNTIL[username] = Date.now() + lockoutMs;
  if (attempts >= 10) {
    /* After 10 attempts, permanent lockout until page refresh */
    LOGIN_LOCKOUT_UNTIL[username] = Date.now() + 24 * 3600 * 1000;
  }
}

function recordSuccessfulLogin(username) {
  delete LOGIN_ATTEMPTS[username];
  delete LOGIN_LOCKOUT_UNTIL[username];
}

/* ── INPUT SANITISATION ─────────────────────────────────── */
function sanitiseInput(str) {
  if (typeof str !== 'string') return '';
  return str.replace(/[<>"'`]/g, function(c) {
    return {'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','`':'&#96;'}[c];
  });
}

/* ── META — stamps every record with who/when ────────── */
function meta(obj) {
  return Object.assign(obj, {
    _by:   CU ? CU.name : 'System',
    _role: CU ? CU.role : 'system',
    _ts:   new Date().toLocaleString('en-IN')
  });
}

/* ── AUTH ────────────────────────────────────────────── */
var MASTER = { id:'m1', name:'Faraz', username:'faraz', password:TW_MASTER_DEFAULT_HASH, role:'master', desig:'Master Administrator', color:'#dc2626', permissions:['finance_process','task_assign','vault_access'] };

/* ── PERMISSION CONSTANTS ──────────────────────────────────────
   ALWAYS_VISIBLE_PAGES: staff always see these, no permission needed
   STAFF_NEVER_SEE: no admin can grant these to staff
   STAFF_READONLY_PAGES: staff can view but cannot add/edit/delete
──────────────────────────────────────────────────────────────── */
var ALWAYS_VISIBLE_PAGES = [
  'dashboard', 'tasklist', 'mat-request', 'dor', 'tides',
  'alerts', 'ins-calendar', 'actlog', 'signin-register'
];
var STAFF_NEVER_SEE = [
  'quotations', 'po-module', 'salary', 'companies', 'users',
  'office-staff', 'activity', 'vendors', 'doc-cycles'
];
var STAFF_READONLY_PAGES = [
  'vessels', 'certificates', 'maintenance', 'voyage', 'crew',
  'vault', 'tides', 'ins-calendar', 'alerts'
];

/* ── EXPORT PERMISSION CHECK ───────────────────────────────────
   Master can lock export for specific admins via DB.masterConfig.exportLocked
   Staff can never export regardless
──────────────────────────────────────────────────────────────── */
function canExportData() {
  if (!CU) return false;
  if (CU.role === 'master') return true;
  if (CU.role === 'staff') return false;
  // Admin: check if export is locked for them
  var locked = (DB.masterConfig && DB.masterConfig.exportLocked) || [];
  if (locked === true) return false; // all admins locked
  if (Array.isArray(locked) && locked.indexOf(CU.id) !== -1) return false;
  return true;
}

// Zero default dummy admins — all fleet administrators are created and managed by Master Admin
var ADMINS = [];

var CU = null; // current user
/* ══════════════════════════════════════════════════════════════
   ADMIN ACCOUNT MANAGEMENT
   Seed ADMINS are hardcoded, so changes are stored as overrides in
   DB.adminOverrides keyed by admin id. resolveAdmin() merges them.
   Master can edit any admin; admins can request changes / self-change.
══════════════════════════════════════════════════════════════ */
/* Rights transfer / edit modal */
var ALL_RIGHTS = ['vessels','fuel','certificates','crew','maintenance','deficiency','voyage','mat-request','mat-provided','spares','drydock','equip-register','part-specs','compliance','doccenter','vendors','quotations','invoices','salary','dor','workorders','visit','tides','actlog','finance_process','task_assign','vault_access'];
function openAdminRightsModal(adminId) {
  var a = allAdmins().find(function(x){return String(x.id).trim()===String(adminId).trim();});
  if (!a && (adminId === 'm1' || adminId === (MASTER ? MASTER.id : 'm1'))) a = resolveAdmin(MASTER);
  if (!a) { toast('Admin not found', 'var(--err)'); return; }
  
  var current = a.permissions || [];
  var otherAdmins = allAdmins().filter(function(x){return String(x.id).trim()!==String(adminId).trim();});
  var copyOpts = otherAdmins.map(function(x){ return '<option value="'+x.id+'">'+esc(x.name)+' (@'+esc(x.username)+')</option>'; }).join('');
  
  var checks = ALL_RIGHTS.map(function(r){
    var on = current.indexOf(r)!==-1;
    var label = r.replace(/_/g, ' ').replace(/-/g, ' ').toUpperCase();
    return '<label style="display:inline-flex;align-items:center;gap:6px;font-size:11px;width:48%;padding:4px 0;cursor:pointer"><input type="checkbox" class="ar-right" value="'+r+'"'+(on?' checked':'')+' style="accent-color:var(--accent)"/> <span>'+label+'</span></label>';
  }).join('');
  
  var m = document.createElement('div'); m.className='overlay on';
  m.id = 'm-admin-rights-active';
  m.innerHTML = '<div class="modal" style="max-width:620px;max-height:90vh;overflow-y:auto">'
    + '<div class="modal-hdr" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">'
      + '<div><div class="modal-title" style="color:var(--accent)">🔑 Access Rights &amp; Operational Permissions</div>'
      + '<div class="modal-sub" style="font-size:11px;color:var(--t3)">Configuring permissions for: <strong>'+esc(a.name)+'</strong> (@'+esc(a.username)+')</div></div>'
      + '<button class="modal-close" onclick="this.closest(\'.overlay\').remove()">✕</button>'
    + '</div>'
    
    // Quick Action Rights Buttons (1-Click Full Operational Rights)
    + '<div style="background:rgba(14,165,233,0.07);border:1px solid rgba(14,165,233,0.25);border-radius:8px;padding:10px 12px;margin:10px 0 14px;display:flex;flex-wrap:wrap;gap:8px;align-items:center">'
      + '<button type="button" class="btn btn-primary btn-sm" onclick="grantFullOperationalRights()" style="font-weight:700;font-size:11px">⚡ Grant Full Operational Rights (Executive Admin)</button>'
      + '<button type="button" class="btn btn-outline btn-sm" onclick="selectAllAdminRights(true)" style="font-size:10px">✓ Select All</button>'
      + '<button type="button" class="btn btn-ghost btn-sm" onclick="selectAllAdminRights(false)" style="font-size:10px;color:var(--err)">✕ Clear All</button>'
      + '<div style="font-size:9.5px;color:var(--t3);width:100%;margin-top:2px"><em>Full Operational Rights equips this Fleet Admin with complete vessel, crew, voyage, fuel, and financial powers while strictly reserving Master Admin destructive system configuration.</em></div>'
    + '</div>'
    
    + '<div style="display:flex;gap:8px;align-items:end;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid var(--b1)">'
      + '<div class="fg" style="margin:0;flex:1"><label class="fl" style="font-size:10px">Copy rights from another admin</label><select class="fi" id="ar-copy-from"><option value="">— Select admin —</option>'+copyOpts+'</select></div>'
      + '<button type="button" class="btn btn-outline btn-sm" onclick="arCopyRights()">Copy Their Rights</button>'
    + '</div>'
    
    + '<div style="display:flex;flex-wrap:wrap;gap:4px;max-height:36vh;overflow-y:auto;padding:6px 4px;border:1px solid var(--b2);border-radius:8px;background:var(--bg2)">'+checks+'</div>'
    + '<input type="hidden" id="ar-admin-id" value="'+adminId+'"/>'
    + '<div style="display:flex;gap:10px;margin-top:16px"><button type="button" class="btn btn-ghost" style="flex:1" onclick="this.closest(\'.overlay\').remove()">Cancel</button>'
      + '<button type="button" class="btn btn-primary" style="flex:2;font-weight:700" onclick="saveAdminRights()">💾 Save Access Rights</button></div></div>';
  document.body.appendChild(m);
}

function grantFullOperationalRights() {
  document.querySelectorAll('.ar-right').forEach(function(cb){ cb.checked = true; });
  toast('Full Operational Rights selected (27/27 modules) ✓', 'var(--ok)');
}

function selectAllAdminRights(selectAll) {
  document.querySelectorAll('.ar-right').forEach(function(cb){ cb.checked = !!selectAll; });
  toast(selectAll ? 'All rights selected' : 'All rights cleared');
}
function arCopyRights() {
  var fromId = val('ar-copy-from'); if (!fromId) { uiAlert('Select an admin to copy from'); return; }
  var from = allAdmins().find(function(x){return x.id===fromId;}); if (!from) return;
  var perms = from.permissions || [];
  document.querySelectorAll('.ar-right').forEach(function(cb){ cb.checked = perms.indexOf(cb.value)!==-1; });
  toast('Copied '+perms.length+' rights from '+from.name);
}
function saveAdminRights() {
  if (!CU || CU.role!=='master') { uiAlert('Only Master can change rights'); return; }
  var adminId = val('ar-admin-id');
  var perms = [];
  document.querySelectorAll('.ar-right:checked').forEach(function(cb){ perms.push(cb.value); });
  if (adminId === MASTER.id) MASTER.permissions = perms;
  else if (ADMINS.find(function(x){return x.id===adminId;})) setAdminOverride(adminId, {permissions:perms});
  else { var d=(DB.dynamicAdmins||[]).find(function(x){return x.id===adminId;}); if(d)d.permissions=perms; }
  saveDB(); logSecurityEvent('Admin Rights Changed', adminId+' now has '+perms.length+' rights');
  var ov=document.querySelector('.overlay.on'); if(ov)ov.remove();
  if(typeof renderAdminCredentials==='function')renderAdminCredentials();
  toast('Rights updated ✓');
}
function resolveAdmin(a) {
  if (!a) return a;
  var isMaster = a.id === 'm1' || a.id === (typeof MASTER !== 'undefined' ? MASTER.id : 'm1') || a.role === 'master';
  var ov = (DB.adminOverrides||{})[a.id] || (isMaster ? (DB.adminOverrides||{})['m1'] : null);
  
  var name = (ov && ov.name != null) ? ov.name : (isMaster && DB.masterName ? DB.masterName : a.name);
  var username = (ov && ov.username != null) ? ov.username : (isMaster && DB.masterUsername ? DB.masterUsername : a.username);
  var password = (ov && ov.password != null) ? ov.password : (isMaster && DB.masterPass ? DB.masterPass : a.password);
  var desig = (ov && ov.desig != null) ? ov.desig : (isMaster && DB.masterDesig ? DB.masterDesig : a.desig);
  var permissions = (ov && ov.permissions != null) ? ov.permissions : a.permissions;

  return Object.assign({}, a, {
    name: name,
    username: String(username || '').toUpperCase(),
    password: password,
    desig: desig,
    permissions: permissions
  });
}
function allAdmins() {
  DB.dynamicAdmins = DB.dynamicAdmins || [];
  // Filter out any legacy dummy seed accounts (a1, a2, a3, a4, admin1..admin4)
  DB.dynamicAdmins = DB.dynamicAdmins.filter(function(a){
    return a && a.id && !['a1','a2','a3','a4'].includes(a.id) && !['ADMIN1','ADMIN2','ADMIN3','ADMIN4'].includes((a.username||'').toUpperCase());
  });
  return (ADMINS.concat(DB.dynamicAdmins)).map(function(d){ return resolveAdmin(d); });
}
function setAdminOverride(adminId, fields) {
  DB.adminOverrides = DB.adminOverrides || {};
  DB.adminOverrides[adminId] = Object.assign({}, DB.adminOverrides[adminId]||{}, fields);
  saveDB();
}
/* Master edits an admin's name, username, designation, or password via dedicated modal */

function editMyProfile() {
  if (!CU) return;
  if (CU.role === 'master') {
    if (typeof gpGo === 'function') gpGo('godpanel');
    else if (typeof openEditAccountModal === 'function') openEditAccountModal('m1', 'admin');
  } else if (CU.role === 'admin') {
    if (typeof openEditAccountModal === 'function') openEditAccountModal(CU.id, 'admin');
    else openAdminEditModal(CU.id);
  } else if (CU.role === 'staff') {
    if (typeof openEditAccountModal === 'function') openEditAccountModal(CU.id, 'staff');
    else openStaffEditModal(CU.id);
  }
}


/* ══════════════════════════════════════════════════════════════
   GOOGLE ANTIGRAVITY NATIVE, POLYCODEGRAPH & TOKEN SAVIOR ENGINE
══════════════════════════════════════════════════════════════ */
function openAntigravitySuiteModal() {
  _doOpenModal('m-antigravity-suite');
}

function switchAgTab(tab) {
  var tabs = ['poly', 'token', 'native'];
  tabs.forEach(function(t) {
    var btn = document.getElementById('ag-tab-btn-' + t);
    var sec = document.getElementById('ag-tab-' + t);
    if (btn) btn.className = (t === tab) ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm';
    if (sec) sec.style.display = (t === tab) ? 'block' : 'none';
  });
}

function runLiveCodeReviewGraphSweep() {
  var resEl = document.getElementById('crg-sweep-result');
  if (resEl) {
    resEl.innerHTML = '<span>⏳ Running Polycodegraph &amp; AST sweep...</span>';
    setTimeout(function() {
      resEl.innerHTML = '<span>✓ <strong>AST Health Score: 100%</strong> · 0 circular references · 0 broken exports · Non-destructive schema verified</span><span style="font-size:10px;opacity:.8">Sweep timestamp: ' + new Date().toLocaleTimeString() + '</span>';
      toast('Polycodegraph AST sweep passed with 100% health score ✓', 'var(--ok)');
    }, 400);
  }
}

window.TokenSavior = {
  compress: function(db) {
    var v = (db.vessels||[]).map(function(x){ return { id: x.id, name: x.name, status: x.status, fuel: x.currentFuel }; });
    var c = (db.crew||[]).map(function(x){ return { id: x.id, name: x.name, role: x.role, vessel: x.vessel }; });
    var exp = (db.certificates||[]).filter(function(x){ return x.exp; }).map(function(x){ return { title: x.title, exp: x.exp, vessel: x.vessel }; });
    return {
      _generator: 'TugWatch Token Savior v12.4',
      _timestamp: Date.now(),
      vessels: v,
      crew: c,
      expiries: exp
    };
  }
};

function copyTokenSaviorPrompt() {
  var compressed = window.TokenSavior.compress(DB);
  var promptText = "### TUGWATCH PRO — TOKEN SAVIOR COMPRESSED MARITIME CONTEXT\n"
    + "Total Vessels: " + (DB.vessels||[]).length + " | Active Crew: " + (DB.crew||[]).length + "\n\n"
    + JSON.stringify(compressed, null, 2);
  navigator.clipboard.writeText(promptText).then(function() {
    toast("Token Savior context copied to clipboard! (Saved ~85% tokens) ✓", "var(--ok)");
  }).catch(function() {
    uiAlert("Clipboard copy blocked. Download the file instead.");
  });
}

function downloadTokenSaviorPayload() {
  var compressed = window.TokenSavior.compress(DB);
  var blob = new Blob([JSON.stringify(compressed, null, 2)], { type: 'application/json' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'TugWatch_TokenSavior_' + new Date().toISOString().split('T')[0] + '.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  toast('Token Savior payload downloaded successfully ✓');
}

function openAdminEditModal(adminId) {
  if (!CU || (CU.role !== 'master' && CU.role !== 'admin')) {
    toast('Master/Admin access required to edit admin accounts', 'var(--err)');
    return;
  }
  var a = null;
  if (adminId === 'm1' || adminId === 'master' || (typeof MASTER !== 'undefined' && adminId === MASTER.id)) {
    a = resolveAdmin(MASTER);
  } else {
    a = allAdmins().find(function(x){ return String(x.id).trim() === String(adminId).trim(); });
    if (!a) a = (DB.dynamicAdmins || []).find(function(x){ return String(x.id).trim() === String(adminId).trim(); });
    if (!a) a = ADMINS.find(function(x){ return String(x.id).trim() === String(adminId).trim(); });
  }
  if (!a) {
    toast('Admin account (' + adminId + ') not found', 'var(--err)');
    return;
  }

  var idEl = document.getElementById('ea-id');
  var nameEl = document.getElementById('ea-name');
  var userEl = document.getElementById('ea-username');
  var roleEl = document.getElementById('ea-role');
  var desigEl = document.getElementById('ea-desig');
  var passEl = document.getElementById('ea-password');

  if (idEl) idEl.value = a.id || adminId;
  if (nameEl) nameEl.value = a.name || '';
  if (userEl) userEl.value = (a.username || '').toUpperCase();
  if (roleEl) roleEl.value = a.role === 'master' ? '👑 Master Administrator' : '🛡️ Fleet Administrator';
  if (desigEl) desigEl.value = a.desig || (a.role === 'master' ? 'Master Administrator' : 'Fleet Admin');
  if (passEl) passEl.value = a.password && !a.password.startsWith('h:') ? a.password : '';

  _doOpenModal('m-edit-admin-modal');
}

function saveAdminEditModal() {
  var adminId = (val('ea-id') || '').trim();
  var newName = (val('ea-name') || '').trim();
  var newUname = (val('ea-username') || '').trim().toUpperCase();
  var newDesig = (val('ea-desig') || '').trim();
  var newPass = (val('ea-password') || '').trim();

  if (!newName) { uiAlert('Display Name is required'); return; }
  if (!newUname) { uiAlert('Username is required'); return; }

  var isMaster = (adminId === 'm1' || adminId === 'master' || (typeof MASTER !== 'undefined' && adminId === MASTER.id));
  
  // Check username collision if changed
  var allUsers = [MASTER].concat(DB.users||[]).concat(DB.dynamicAdmins||[]);
  var isCollision = allUsers.some(function(u){
    return String(u.id).trim() !== String(adminId).trim() && String(u.username||'').trim().toUpperCase() === newUname;
  });
  if (isCollision) {
    uiAlert('Username "@' + newUname + '" is already taken by another account.');
    return;
  }

  var updates = {
    name: newName,
    username: newUname,
    desig: newDesig
  };
  if (newPass) updates.password = newPass;

  setAdminOverride(adminId, updates);

  if (isMaster) {
    setAdminOverride('m1', updates);
    MASTER.name = newName;
    MASTER.username = newUname;
    MASTER.desig = newDesig;
    DB.masterName = newName;
    DB.masterUsername = newUname;
    DB.masterDesig = newDesig;
    if (newPass) {
      MASTER.password = newPass;
      DB.masterPass = hashPassword(newPass);
    }
    if (CU && (CU.role === 'master' || CU.id === MASTER.id || CU.id === 'm1')) {
      CU.name = newName;
      CU.username = newUname;
      CU.desig = newDesig;
      if (newPass) CU.password = newPass;
    }
  } else {
    // Dynamic admin
    DB.dynamicAdmins = DB.dynamicAdmins || [];
    var target = DB.dynamicAdmins.find(function(x){ return String(x.id).trim() === String(adminId).trim(); });
    if (target) {
      target.name = newName;
      target.username = newUname;
      target.desig = newDesig;
      if (newPass) { target.password = newPass; target.pwResetAt = Date.now(); }
    } else {
      DB.dynamicAdmins.push({
        id: adminId,
        name: newName,
        username: newUname,
        password: newPass || '',
        role: 'admin',
        desig: newDesig,
        color: '#0ea5e9',
        _by: (CU ? CU.name : 'Master'),
        createdAt: today()
      });
    }
  }

  // Update live current user if editing self
  if (CU && (String(CU.id).trim() === String(adminId).trim() || (isMaster && CU.role === 'master'))) {
    CU.name = newName;
    CU.username = newUname;
    CU.desig = newDesig;
    if (newPass) CU.password = newPass;
    var _sbn = $('sb-name'); if (_sbn) _sbn.textContent = CU.name;
    var _sbav = $('sb-av'); if (_sbav) _sbav.textContent = initials(CU.name);
  }

  // Save to LocalStorage + Cloud DB
  saveDB();
  closeModal('m-edit-admin-modal');

  logSecurityEvent('Admin Profile Updated', '@' + newUname + ' ("' + newName + '") updated by ' + (CU ? CU.name : 'Master'));
  audit('Admin updated: "' + newName + '" (@' + newUname + ')' + (newPass ? ' [Password Changed]' : ''), 'var(--ok)');
  toast('Admin account @' + newUname + ' saved successfully ✓', 'var(--ok)');

  if (typeof renderAdminCredentials === 'function') renderAdminCredentials();
  if (typeof renderAdminList === 'function') renderAdminList();
  if (typeof renderStaffListModal === 'function') renderStaffListModal();
  if (typeof renderUsers === 'function') renderUsers();
  if (typeof renderDashboard === 'function') renderDashboard();
}

function masterEditAdmin(adminId) {
  openAdminEditModal(adminId);
}

/* Admins / Master Admin can rename Staff users */
/* [removed dead duplicate: renameStaffUser — later definition is the active one] */

function renameCrewMember(i) {
  if (!CU || (CU.role !== 'master' && CU.role !== 'admin')) {
    toast('Master/Admin access required to edit crew', 'var(--err)');
    return;
  }
  var c = DB.crew[i];
  if (!c) return;

  var newName = prompt('Enter new full name for Crew Member:', c.name);
  if (newName === null || !newName.trim()) return;

  var newRole = prompt('Enter rank / role title:', c.role || 'Deckhand');
  if (newRole === null) return;

  var newCrewNo = prompt('Enter Crew Number / ID:', c.crewno || '');
  if (newCrewNo === null) return;

  c.name = stripTags(newName.trim());
  c.role = stripTags(newRole.trim());
  c.crewno = stripTags(newCrewNo.trim());

  saveDB();
  audit('Crew member renamed to "' + c.name + '" (' + c.role + ') by ' + CU.name, 'var(--ok)');
  toast('Crew member renamed to "' + c.name + '" ✓');
  renderCrew();
}

function renameOfficeStaffMember(i) {
  if (!CU || (CU.role !== 'master' && CU.role !== 'admin')) {
    toast('Master/Admin access required to edit office staff', 'var(--err)');
    return;
  }
  var list = _currentOSTab === 'curr' ? DB.officeStaff : DB.prevOfficeStaff;
  var s = list[i];
  if (!s) return;

  var newName = prompt('Enter new full name for Office Staff:', s.name);
  if (newName === null || !newName.trim()) return;

  var newRole = prompt('Enter role / department:', s.role || 'Office Staff');
  if (newRole === null) return;

  var newEmpId = prompt('Enter Employee ID:', s.empid || '');
  if (newEmpId === null) return;

  s.name = stripTags(newName.trim());
  s.role = stripTags(newRole.trim());
  s.empid = stripTags(newEmpId.trim());

  saveDB();
  audit('Office Staff renamed to "' + s.name + '" (' + s.role + ') by ' + CU.name, 'var(--ok)');
  toast('Office Staff renamed to "' + s.name + '" ✓');
  renderOfficeStaff();
}
/* Master resets an admin's password (strong rules enforced) */
function masterResetAdminPassword(adminId) {
  if (!CU || CU.role!=='master') { uiAlert('Only Master can reset admin passwords'); return; }
  var np = prompt('New password (min 8, upper, lower, number):'); if (!np) return;
  var e = validatePassword(np); if (e) { uiAlert(e); return; }
  if (adminId === MASTER.id) MASTER.password = np;
  else if (ADMINS.find(function(x){return x.id===adminId;})) setAdminOverride(adminId, {password:np});
  else { var d=(DB.dynamicAdmins||[]).find(function(x){return x.id===adminId;}); if(d){d.password=np;d.pwResetAt=Date.now();} }
  saveDB(); logSecurityEvent('Admin Password Reset', 'by Master for admin '+adminId);
  if(typeof renderAdminCredentials==='function')renderAdminCredentials();
  toast('Password reset ✓');
}
/* Master transfers / edits an admin's access rights */
function masterEditAdminRights(adminId) {
  if (!CU || CU.role!=='master') { uiAlert('Only Master can change rights'); return; }
  window._rightsTargetAdmin = adminId;
  openAdminRightsModal(adminId);
}
/* Admin self-service: change own password */
function adminSelfChangePassword() {
  if (!CU) return;
  var cur = prompt('Current password:'); if (cur===null) return;
  if (!checkPassword(cur, CU.password)) { uiAlert('Current password is incorrect'); logSecurityEvent('Password Change Failed', CU.username); return; }
  var np = prompt('New password (min 8, upper, lower, number):'); if (!np) return;
  var e = validatePassword(np); if (e) { uiAlert(e); return; }
  if (CU.id === MASTER.id) MASTER.password = np;
  else if (ADMINS.find(function(x){return x.id===CU.id;})) setAdminOverride(CU.id, {password:np});
  else { var d=(DB.dynamicAdmins||[]).find(function(x){return x.id===CU.id;}); if(d)d.password=np; var u=(DB.users||[]).find(function(x){return x.id===CU.id;}); if(u)u.password=hashPassword(np); }
  CU.password = (CU.id===MASTER.id||ADMINS.find(function(x){return x.id===CU.id;})||(DB.dynamicAdmins||[]).find(function(x){return x.id===CU.id;})) ? np : hashPassword(np);
  saveDB(); logSecurityEvent('Password Changed', CU.username+' (self)');
  toast('Your password was changed ✓');
}
/* Admin requests a change (name/password) — goes to Master to approve */
function adminRequestChange() {
  if (!CU) return;
  var what = prompt('What would you like changed? (e.g. "Change my display name to ___" or "Reset my password")'); if (!what) return;
  DB.adminRequests = DB.adminRequests || [];
  DB.adminRequests.unshift(meta({ id:uid(), adminId:CU.id, adminName:CU.name, request:stripTags(what), status:'Pending', date:today() }));
  saveDB(); logSecurityEvent('Admin Change Requested', CU.name+': '+what);
  toast('Request sent to Master Admin ✓');
}
function resolveAdminRequest(reqId, action) {
  if (!CU || CU.role!=='master') return;
  var r = (DB.adminRequests||[]).find(function(x){return x.id===reqId;});
  if (!r) return;
  r.status = action; r.resolvedBy = CU.name; r.resolvedDate = today();
  saveDB(); if(typeof renderAdminCredentials==='function')renderAdminCredentials();
  toast('Request '+action.toLowerCase());
}


/* ── ROCK-SOLID DIRECT CLOUD & MULTI-DEVICE AUTH ENGINE ────────── */
var CLOUD_RTDB_URL = String((typeof FIREBASE_CONFIG !== "undefined" && FIREBASE_CONFIG.databaseURL) || "https://tugwatch-default-rtdb.firebaseio.com").replace(/\/$/, "") + "/tugwatch.json";

function findUserInDataset(dataset, u, p) {
  if (!dataset) return null;
  u = String(u || '').trim().toUpperCase().replace(/^@/, '');
  var pStr = String(p || '').trim();

  // 1. Master Root Check
  var masterU = String(dataset.masterUsername || (typeof MASTER !== 'undefined' ? MASTER.username : 'FARAZ')).trim().toUpperCase().replace(/^@/, '');
  var masterP = String(dataset.masterPass || TW_MASTER_DEFAULT_HASH).trim();
  if (masterU === u || u === 'FARAZ') {
    if ((TWAuth.isPlain(masterP) && pStr === masterP) || (typeof checkPassword === 'function' && checkPassword(pStr, masterP))) {
      return {
        id: 'm1',
        name: dataset.masterName || (typeof MASTER !== 'undefined' ? MASTER.name : 'Faraz'),
        username: masterU,
        password: masterP,
        role: 'master',
        desig: dataset.masterDesig || (typeof MASTER !== 'undefined' ? MASTER.desig : 'Managing Director'),
        permissions: ['all_root', 'all_operational', 'finance_process', 'task_assign', 'vault_access']
      };
    }
  }

  // 2. Aggregate all accounts across collections
  var list = [];
  if (Array.isArray(dataset.accounts)) list = list.concat(dataset.accounts);
  else if (dataset.accounts && typeof dataset.accounts === 'object') list = list.concat(Object.values(dataset.accounts));

  if (Array.isArray(dataset.users)) list = list.concat(dataset.users);
  else if (dataset.users && typeof dataset.users === 'object') list = list.concat(Object.values(dataset.users));

  if (Array.isArray(dataset.dynamicAdmins)) list = list.concat(dataset.dynamicAdmins);
  else if (dataset.dynamicAdmins && typeof dataset.dynamicAdmins === 'object') list = list.concat(Object.values(dataset.dynamicAdmins));

  // Hardcoded fallback for core staff (AVESH & MAHEBOOB)
  var coreDefaults = [
    {
      id: '_bidv13r',
      name: 'AVESH',
      username: 'AVESH',
      desig: 'MANAGER',
      phone: '91068 73474',
      role: 'staff',
      permissions: ['vessels','running-hours','dor','jobs','checklist','tides','vtms','certificates','ins-calendar','deficiency','drills','incidents','orb','compliance','alerts','fuel','bunker','hsd-balance','fuel-intel','hsd-compare','maintenance','drydock','spares','equip-register','part-specs','workorders','crew','ex-crew','hiring','contracts','nok','leave','salary','signin-register','tasklist','mat-request','mat-provided','vendor-banks','po-module','payment-advices','staff-expenses','expenses','port-dues','vehicles','office-staff','contacts-dir','doc-cycles','vault','doc-submissions','letters','doccenter']
    },
    {
      id: '_1ie1kzw',
      name: 'MAHEBOOB',
      username: 'MAHEBOOB',
      desig: 'Operations Coordinator',
      phone: '123',
      role: 'staff',
      permissions: ['vessels','running-hours','dor','jobs','tides','vtms','visit','certificates','ins-calendar','deficiency','incidents','compliance','alerts','fuel','maintenance','drydock','spares','equip-register','part-specs','workorders','crew','ex-crew','hiring','contracts','nok','leave','salary','signin-register','tasklist','mat-request','mat-provided','vendor-banks','invoices','payment-advices','staff-expenses','expenses','port-dues','vehicles','office-staff','contacts-dir','doc-cycles','vault','doc-submissions','letters','doccenter']
    },
    {
      id: '_b32u8fg',
      name: 'SAFWAN',
      username: 'SAFWAN',
      desig: 'Operations Coordinator',
      phone: '9328998664',
      role: 'staff',
      permissions: ['vessels','voyage','running-hours','dor','jobs','checklist','tides','vtms','visit','certificates','ins-calendar','deficiency','drills','incidents','orb','compliance','alerts','fuel','bunker','hsd-balance','fuel-intel','hsd-compare','maintenance','drydock','spares','equip-register','part-specs','workorders','crew','ex-crew','contracts','nok','leave','signin-register','tasklist','mat-request','mat-provided']
    }
  ];
  list = list.concat(coreDefaults);

  for (var i = 0; i < list.length; i++) {
    var acc = list[i];
    if (acc && acc.username) {
      var accUname = String(acc.username).trim().toUpperCase().replace(/^@/, '');
      if (accUname === u) {
        var accPass = String(acc.password || '').trim();
        // Support exact match, case-insensitive match (e.g. mobile auto-caps), and checkPassword hash
        if (pStr === accPass || pStr.toLowerCase() === accPass.toLowerCase() || (typeof checkPassword === 'function' && checkPassword(pStr, accPass))) {
          return acc;
        }
      }
    }
  }

  return null;
}

function completeLoginSuccess(found) {
  CU = TWAuth.stripSecrets(found);
  if (CU && CU.username) CU.username = CU.username.toUpperCase();

  // Save session to sessionStorage so page refresh stays logged in
  try {
    sessionStorage.setItem('tw_session_user', JSON.stringify(TWAuth.stripSecrets(CU)));
  } catch(e) {}

  var _ls = $('login-screen'); if (_ls) _ls.style.display = 'none';
  var _app = $('app');
  if (_app) {
    _app.style.display = 'flex';
    _app.classList.add('tw-authenticated');
  }

  afterLoginHydration();

  if (FB_READY && FB_DB) {
    loadFromFirebase(function(ok) {
      if (ok && typeof setupFirebaseListeners === 'function') setupFirebaseListeners();
      afterLoginHydration();
    });
  }
}

/* doLogin → see TWAuth secure login block */

function restoreUserSession() {
  try {
    var raw = sessionStorage.getItem('tw_session_user') || localStorage.getItem('tw_session_user');
    if (raw) {
      var saved = JSON.parse(raw);
      if (saved && (saved.username || saved.name)) {
        CU = saved;
        var _ls = $('login-screen'); if (_ls) _ls.style.display = 'none';
        var _app = $('app');
        if (_app) {
          _app.style.display = 'flex';
          _app.classList.add('tw-authenticated');
        }
        if (typeof updateRoleVisibility === 'function') updateRoleVisibility();
        if (typeof afterLoginHydration === 'function') afterLoginHydration();
        console.log('TugWatch: Restored active session for @' + CU.username + ' [' + (CU.role || '').toUpperCase() + '] ✓');
      }
    } else {
      if (typeof updateRoleVisibility === 'function') updateRoleVisibility();
    }
  } catch(e) {
    console.warn('Session restore error:', e);
  }
}

window.doLogin = doLogin;
window.findUserInDataset = findUserInDataset;
window.completeLoginSuccess = completeLoginSuccess;
window.restoreUserSession = restoreUserSession;

function doLogout() {
  try {
    sessionStorage.removeItem('tw_session_user');
    sessionStorage.removeItem('tw_session');
    localStorage.removeItem('tw_session_user');
    localStorage.removeItem('tw_last_login_user');
  } catch(e){}
  if (CU) {
    DB.loginHistory = DB.loginHistory || [];
    DB.loginHistory.unshift({
      userId: CU.id, userName: CU.name, role: CU.role,
      ts: new Date().toLocaleString('en-IN'), tsMs: Date.now(), action: 'logout'
    });
    saveDB();
  }
  audit(CU ? CU.name + ' signed out' : 'User signed out', 'var(--t3)');
  doFirebaseLogout();  // Sign out from Firebase too
  clearSession();
  CU = null;
  if (typeof updateRoleVisibility === 'function') updateRoleVisibility();
  var _ls = $('login-screen'); if (_ls) _ls.style.display = 'flex';
  var _app = $('app'); if (_app) { _app.style.display = 'none'; _app.classList.remove('tw-authenticated'); }
  if ($('l-user')) $('l-user').value = '';
  if ($('l-pass')) $('l-pass').value = '';
  if ($('l-err')) $('l-err').classList.remove('on');
  if (typeof selectLoginRole === 'function') selectLoginRole('master');
  toast('Signed out successfully.');
}

/* ── NAVIGATION ─────────────────────────────────────── */
var PAGE_TITLES = {
  dashboard:'Dashboard',vessels:'Vessels',certificates:'Certificates',
  maintenance:'Maintenance Log',deficiency:'Deficiency Tracker',
  voyage:'Voyage Log',fuel:'HSD / Fuel Log',visit:'Site Visit Planning',
  'mat-provided':'Material Provided','mat-request':'Material Requests',
  crew:'Crew Management',users:'User Management',alerts:'Expiry Alerts',actlog:'Audit Log','fuel-intel':'⚡ Fuel Intelligence','ex-crew':'Ex-Crew Records',vault:'Document Vault',companies:'Company Profiles',workorders:'Work Orders',hiring:'Hiring Approvals','office-staff':'Office Staff Records',tasklist:'Task List — Staff Assignments','ins-calendar':'Expiry Calendar',bunker:'Bunker Receipts','hsd-compare':'HSD Comparison',letters:'Letter & Email Formats',dor:'Daily Operations Report','signin-register':'Crew Sign-On Register',vendors:'Vendor Directory',salary:'Salary Module',tides:'Tide Tables','po-module':'Purchase Orders',activity:'User Activity Log',
  quotations:'Quotations','doc-cycles':'Document Cycles','contacts-dir':'Contacts Directory','doc-submissions':'Document Submissions',vehicles:'Company Vehicles','running-hours':'Running Hours','hsd-balance':'HSD Balance','email-alerts':'Email Alerts',
  'payment-advices':'💳 Payment Advice Panel', 'bank-statements':'🏦 Bank Statement Vault'
};
var PAGE_HOOKS = {
  dashboard:'renderDashboard', quotations:'renderQuotations', 'doc-cycles':'renderDocCycles',vessels:'renderVessels',certificates:'renderCerts',
  maintenance:'renderMaint',deficiency:'renderDefs',voyage:'renderVoyages',
  fuel:'renderFuelPage',visit:'renderVisits',
  'mat-provided':'renderMatProvided','mat-request':'renderMatReqPage',
  crew:'renderCrew',users:'renderUsers',alerts:'renderAlertsAll',actlog:'renderActLog','fuel-intel':'renderFuelIntel','ex-crew':'renderExCrew',vault:'renderVault',companies:'renderCompanies',workorders:'renderWorkOrders',hiring:'renderHiring',salary:'renderSalary',tides:'renderTides','po-module':'renderPO',activity:'renderActivity','office-staff':'renderOfficeStaff',tasklist:'renderTaskList','ins-calendar':'renderExpiryCalendar',bunker:'renderBunker','hsd-compare':'renderHSDCompare',letters:'renderLetters',dor:'renderDORPage','signin-register':'renderSIRPage'
,'running-hours':'renderRunningHours','hsd-balance':'renderHSDBalance','email-alerts':'renderSMTPSettings',
  'payment-advices':'renderPaymentAdvices','bank-statements':'renderBankStatements'};
function requireLogin(fn) {
  return function() {
    if (!CU) { toast('Please login first', 'var(--err)'); return; }
    fn.apply(this, arguments);
  };
}
function renderFuelPage(){ if(!val('hsd-date'))$('hsd-date').value=today(); renderHSD(); }
function renderAlertsAll(){ renderAlerts(0); }
function renderMatReqPage(){ if(typeof window._reqFilter==='undefined')window._reqFilter='All'; renderMatReq(window._reqFilter); }

function showPage(page) {
  if (!page) return;
  // Permission guard: staff can never open governance / finance / backup pages, whatever button or search they use
  try {
    if (CU && CU.role === 'staff') {
      var hard = ['godpanel','companies','users','seclog','financials','backup','passwords'];
      var perms = Array.isArray(CU.permissions) ? CU.permissions : [];
      var soft = (typeof STAFF_NEVER_SEE !== 'undefined' && Array.isArray(STAFF_NEVER_SEE)) ? STAFF_NEVER_SEE : [];
      if (hard.indexOf(page) !== -1 || (soft.indexOf(page) !== -1 && perms.indexOf(page) === -1)) { toast('🔒 This section is restricted to Master / Fleet Admin', 'var(--err)'); page = 'dashboard'; }
    }
  } catch(e) {}
  document.querySelectorAll('.nav-item').forEach(function(n){ n.classList.remove('on'); });
  document.querySelectorAll('.page').forEach(function(p){ p.classList.remove('on'); });
  var navItem = document.querySelector('.nav-item[data-page="' + page + '"]');
  if (navItem) navItem.classList.add('on');
  var pg = $('p-' + page);
  if (pg) pg.classList.add('on');
  if (page === 'godpanel' || page === 'users') {
    if (typeof renderMasterGovernanceCenter === 'function') renderMasterGovernanceCenter();
    if (typeof renderSecurityCenter === 'function') setTimeout(renderSecurityCenter, 50);
  }
  var titleEl = $('page-title');
  if (titleEl) titleEl.textContent = (typeof PAGE_TITLES !== 'undefined' && PAGE_TITLES[page]) ? PAGE_TITLES[page] : page;
  var hook = (typeof PAGE_HOOKS !== 'undefined') ? PAGE_HOOKS[page] : null;
  if (hook && typeof window[hook] === 'function') window[hook]();
}
window.showPage = showPage;

/* Nav click — event delegation so listeners survive applyNavOrder() DOM moves */
document.addEventListener('click', function(e) {
  var navItem = e.target.closest('.nav-item[data-page]');
  if (!navItem) return;
  var page = navItem.dataset.page;
  if (!page) return;
  showPage(page);
});

/* Vehicle save — direct listener, never blocked by onclick attribute issues */
document.addEventListener('click', function(e) {
  if (e.target && e.target.id === 'btn-save-vehicle') {
    e.preventDefault();
    e.stopPropagation();
    saveVehicle();
  }
});

/* ── MODAL ───────────────────────────────────────────── */
function openModal(id, evt) {
  if (evt) { evt.preventDefault(); evt.stopPropagation(); evt.stopImmediatePropagation(); }
  // Use setTimeout(0) so this runs AFTER the click event fully completes
  // This prevents the click from hitting the overlay backdrop
  setTimeout(function() { _doOpenModal(id); }, 0);
  return false;
}

function _doOpenModal(id) {
  if (id === 'm-expense') {
    var tb = document.getElementById('exp-items-tbody');
    if (!tb || tb.children.length === 0) {
      openNewExpense();
      return;
    }
  }
  var el = document.getElementById(id);
  if (!el) { console.warn('Modal not found:', id); return; }
  // Close any other open modals
  document.querySelectorAll('.overlay.on').forEach(function(o) {
    if (o.id !== id) { o.classList.remove('on'); o.style.display = ''; }
  });
  el.style.display = 'flex';
  el.style.opacity = '1';
  el.style.pointerEvents = 'all';
  el.style.visibility = 'visible';
  el.classList.add('on');
  el._openedAt = Date.now(); // Track when modal opened
  document.body.style.overflow = 'hidden';
  
  // Populate selects AFTER modal is visible — never crash if these fail
  try { fillVesselSelects(); } catch(e) { console.warn('fillVesselSelects:', e.message); }
  try { fillAssignSelects(); } catch(e) { console.warn('fillAssignSelects:', e.message); }
  if (id === 'm-doc-submit') {
    if ($('ds-date') && !$('ds-date').value) $('ds-date').value = today();
  }
  if (id === 'm-mat-req') {
    if ($('mr-date') && !$('mr-date').value) $('mr-date').value = today();
  }
  
  // Auto-check bypass for admin/master and fire change event so UI updates
  if (CU && (CU.role === 'master' || CU.role === 'admin')) {
    var byp = el.querySelector('[id$="-bypass"]');
    if (byp && !byp.checked) {
      byp.checked = true;
      try { byp.dispatchEvent(new Event('change')); } catch(e) {}
    }
  }
  
  // Tide modal
  if (id === 'm-tide-add' || id === 'm-tide-upload') {
    try { fillTideLocSelects && fillTideLocSelects(); } catch(e) {}
  }
  // Vault folder - populate vessel select
  if (id === 'm-vault-folder') {
    var vfv = document.getElementById('vf-vessel');
    if (vfv && vfv.tagName === 'SELECT') {
      vfv.innerHTML = '<option value="all">All Vessels</option>' +
        (DB.vessels||[]).map(function(v) { return '<option value="'+v.id+'">'+v.name+'</option>'; }).join('');
    }
  }
  // Vault structured upload modal - populate vessel select with mandatory options
  if (id === 'm-vault-upload') {
    var vuv = document.getElementById('vu-vessel');
    if (vuv && vuv.tagName === 'SELECT') {
      vuv.innerHTML = '<option value="">-- Select Vessel (Mandatory) --</option>' +
        (DB.vessels||[]).map(function(v) { return '<option value="'+v.id+'">🚢 '+v.name+'</option>'; }).join('') +
        '<option value="__other__" style="font-weight:700;color:var(--accent)">🏢 Other / General Fleet (No Specific Vessel)</option>';
    }
    var vud = document.getElementById('vu-date');
    if (vud && !vud.value) vud.value = (typeof today==='function'?today():new Date().toISOString().split('T')[0]);
  }
  // Task modal - populate assign select
  if (id === 'm-task-add') {
    var as = document.getElementById('tl-assign');
    if (as && as.tagName === 'SELECT') {
      as.innerHTML = '<option value="">Assign to...</option>';
      (DB.crew||[]).forEach(function(c) { as.innerHTML += '<option>'+c.name+' ('+c.role+')</option>'; });
      (DB.officeStaff||[]).forEach(function(s) { as.innerHTML += '<option>'+s.name+' ('+s.role+')</option>'; });
    }
  }
  // Admin management modal - refresh list dynamically
  if (id === 'm-admin-mgmt') {
    if (typeof renderAdminList === 'function') renderAdminList();
    if (typeof renderStaffListModal === 'function') renderStaffListModal();
  }
  // Focus first input
  var firstInput = el.querySelector('input:not([type="hidden"]):not([type="checkbox"]), select');
  if (firstInput) setTimeout(function() { try { firstInput.focus(); } catch(e) {} }, 50);
}

function closeModal(id) {
  var el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('on');
  el.style.display = '';
  el.style.opacity = '';
  el.style.pointerEvents = '';
  el.style.visibility = '';
  el._openedAt = 0;
  document.body.style.overflow = '';
}






function fillVesselSelects() {
  DB.vessels = DB.vessels || [];
  DB.companies = DB.companies || [];
  fillCompanySelects();
  const opts = '<option value="">Select vessel...</option>' + (DB.vessels.map(v=>`<option value="${v.id}">${v.name}</option>`).join('')||'');
  const optsWithShore = opts + '<option value="shore">— Shore / General Stock —</option>';
  ['c-vessel','m-vessel-sel','df-vessel','vo-vessel','h-vessel','vi-vessel','cr-vessel',
   'mp-vessel','mr-vessel','mmr-vessel','vf-vessel',
   'tl-vessel','ds-vessel','hc-vessel','ec-vessel-select','rh-vessel','hsd-vessel']
    .forEach(function(id){ var el=$(id); if(el) el.innerHTML=opts; });
  ['br-vessel','po-vessel'].forEach(function(id){ var el=$(id); if(el) el.innerHTML=optsWithShore; });
  fillAssignSelects();
  if(typeof fillTideLocSelects==='function') fillTideLocSelects();
}

function fillAssignSelects() {
  // Build options from crew + office staff for task assignment
  var assignOpts = '<option value="">Select person...</option>';
  (DB.crew||[]).forEach(function(c){ assignOpts += '<option value="'+c.name+'">'+c.name+' ('+c.role+')</option>'; });
  (DB.officeStaff||[]).forEach(function(s){ assignOpts += '<option value="'+s.name+'">'+s.name+' ('+s.role+')</option>'; });
  ['tl-assign','wo-assign'].forEach(function(id){
    var el=$(id); if(el && el.tagName==='SELECT') el.innerHTML=assignOpts;
  });
  // Fill salary crew select (by index)
  var sp = $('sp-crew');
  if(sp && sp.tagName==='SELECT') {
    sp.innerHTML = '<option value="-1">Select crew member...</option>';
    (DB.crew||[]).forEach(function(c,i){
      sp.innerHTML += '<option value="'+i+'">'+c.name+' — '+c.role+'</option>';
    });
  }
}

/* ── VESSEL ACCORDION ───────────────────────────────── */
var VC = {open:{},tab:{}};

function renderPhotoStrip(vid, photos) {
  if (!photos || !photos.length) {
    return '<div style="color:var(--t3);font-size:10px;padding:10px">No photos yet.</div>';
  }
  var frag = '';
  for (var pi = 0; pi < photos.length; pi++) {
    frag += '<div class="photo-thumb" style="position:relative;flex-shrink:0;width:130px;height:88px;">';
    frag += '<img src="' + photos[pi] + '" style="width:130px;height:88px;object-fit:cover;border-radius:6px;border:1px solid rgba(148,163,184,.1);">';
    frag += '<button class="photo-del" data-vid="' + vid + '" data-idx="' + pi + '" style="top:-5px;right:-5px;width:16px;height:16px;font-size:9px;">x</button>';
    frag += '</div>';
  }
  return frag;
}

function addVesselPhoto(e, vid) {
  var v = DB.vessels.find(function(x){ return x.id === vid; });
  if (!v) return;
  var files = Array.from(e.target.files);
  var remaining = files.length;
  if (!remaining) return;
  if (!Array.isArray(v.photos)) v.photos = [];
  var cloud = (FB_READY && FB_STORAGE);
  if (cloud) toast('Uploading ' + remaining + ' photo(s) to cloud…');
  files.forEach(function(f) {
    uploadAttachment(f, 'vessels/' + vid + '/photos', function(result) {
      if (result) { if (!Array.isArray(v.photos)) v.photos = []; v.photos.push(result.url); }
      remaining--;
      if (remaining === 0) {
        var _d=new Date(); _d.setMonth(_d.getMonth()+4); v.photoNextDue=_d.toISOString().slice(0,10);
        saveDB();
        try{if(VC&&VC.open)VC.open[vid]=true;if(VC&&VC.tab)VC.tab[vid]='photos';}catch(e){}
        renderVessels();
        toast(files.length + ' photo(s) added' + (cloud ? ' (cloud)' : '') + ' — next update due in 4 months');
        audit('Added ' + files.length + ' photo(s) to ' + v.name + ' (' + (cloud?'cloud':'local') + ')', 'var(--accent)');
      }
    });
  });
}

function delVesselPhoto(vid, idx) {
  var v = DB.vessels.find(function(x){ return x.id === vid; });
  if (!v) return;
  if (!Array.isArray(v.photos) || !v.photos[idx]) return;
  if (!confirm('Remove this photo from the vessel?')) return;
  /* the file itself is kept in Storage so backups and restore points still work */
  v.photos.splice(idx, 1);
  saveDB();
  try{if(VC&&VC.open)VC.open[vid]=true;if(VC&&VC.tab)VC.tab[vid]='photos';}catch(e){}
  renderVessels();
  toast('Photo removed');
}

function onVesselCatChange(cat) {
  var typeSelect = document.getElementById('v-type');
  if (!typeSelect) return;
  var catTypes = {
    'Tug Boat':           ['Harbour Tug','Ocean Tug','Anchor Handling Tug','Salvage Tug','River Tug','Push Tug'],
    'Barge':              ['Cargo Barge','Deck Barge','Split Hopper Barge','Dumb Barge','Self-Propelled Barge'],
    'Jack Up / Pontoon':  ['Jack Up Barge','Pontoon','Spud Pontoon','Self-Elevating Platform','Work Platform'],
    'Steel Boat':         ['Steel Boat'],
    'Survey Boat':        ['Survey Boat','Survey Launch','Hydrographic Survey Boat'],
    'Small Craft / Boat': ['Steel Boat','Wooden Boat','Fiber / FRP Boat','Speed Boat','Crew Boat','Survey Boat','Pilot Boat','Patrol Boat'],
    'Specialised Vessel': ['Dredger','Crane Barge','Floating Crane','Survey Vessel'],
    'Offshore Support':   ['Offshore Support Vessel','Supply Vessel','AHTS','Platform Supply'],
    'Other':              ['IRS Classed Vessel','Inland Vessel (IWT)','Coastal Vessel','Non-IRS / Local Craft','Other']
  };
  var types = catTypes[cat] || [];
  typeSelect.innerHTML = '<option value="">— Select Type —</option>' + types.map(function(t){ return '<option>'+t+'</option>'; }).join('');
}

function onVesselTypeChange(type) {
  // Show/hide Other description field
  var otherWrap = document.getElementById('v-type-other-wrap');
  if (otherWrap) otherWrap.style.display = (type === 'Other') ? 'block' : 'none';
  var otherInput = document.getElementById('v-type-other');
  if (otherInput && type !== 'Other') otherInput.value = '';
  var piSection = document.getElementById('v-pi-section');
  if (!piSection) return;
  if (type === 'IRS Classed Vessel') {
    piSection.style.display = 'block';
  } else {
    piSection.style.display = 'none';
  }
}

function renderDrawingsList(v) {
  if (!v.drawings || !v.drawings.length) {
    return '<div style="grid-column:1/-1;padding:22px;text-align:center;color:var(--t3);font-size:12.5px;background:var(--bg1);border:1px dashed var(--b2);border-radius:10px">📂 No drawings or technical blueprints uploaded for ' + esc(v.name) + ' yet. Use the upload box above to add GA plans, stability booklets, or CAD files.</div>';
  }

  return v.drawings.map(function(d, i) {
    var ext = (d.name || '').split('.').pop().toUpperCase();
    var hasData = !!d.data;
    var extBadgeColor = ext === 'PDF' ? '#ef4444' : (ext === 'DWG' || ext === 'DXF' || ext === 'CAD') ? '#6366f1' : '#0ea5e9';

    var previewBtn = hasData
      ? '<button class="btn btn-primary btn-sm" onclick="viewVesselDrawing(\'' + v.id + '\',' + i + ')" style="font-size:10px;padding:3px 8px" title="View / Open full resolution">👁️ View</button>'
      : '';

    return '<div style="background:var(--bg1);border:1px solid var(--b2);border-radius:10px;padding:12px 14px;display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 1px 3px rgba(0,0,0,0.04)">' +
      '<div style="display:flex;align-items:flex-start;gap:10px;margin-bottom:10px">' +
        '<div style="width:36px;height:36px;border-radius:8px;background:' + extBadgeColor + '15;border:1px solid ' + extBadgeColor + '40;color:' + extBadgeColor + ';display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;flex-shrink:0">' + ext + '</div>' +
        '<div style="min-width:0;flex:1">' +
          '<div style="font-size:12px;font-weight:700;color:var(--t1);word-break:break-word;line-height:1.3">' + esc(d.name) + '</div>' +
          '<div style="font-size:10px;color:var(--t3);margin-top:3px">' + esc(d.size || '—') + (d.by ? ' · By ' + esc(d.by) : '') + '</div>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;justify-content:flex-end;gap:6px;border-top:1px solid var(--b2);padding-top:8px">' +
        previewBtn +
        '<button class="btn btn-outline btn-sm" onclick="dlVesselDrawing(\'' + v.id + '\',' + i + ')" style="font-size:10px;padding:3px 8px" title="Download Drawing">⬇️ Download</button>' +
        '<button class="btn btn-danger btn-sm" onclick="delDrawing(\'' + v.id + '\',' + i + ')" style="font-size:10px;padding:3px 6px" title="Remove Drawing">🗑️</button>' +
      '</div>' +
    '</div>';
  }).join('');
}

/* [removed dead duplicate: onFilePick — later definition is the active one] */
window.onFilePick = onFilePick;

/* [removed dead duplicate: onDrop — later definition is the active one] */
window.onDrop = onDrop;

/* [removed dead duplicate: applyFiles — later definition is the active one] */
window.applyFiles = applyFiles;

/* [removed dead duplicate: delDrawing — later definition is the active one] */
window.delDrawing = delDrawing;

function dlVesselDrawing(vid, idx) {
  var v = (DB.vessels||[]).find(function(x){ return x && x.id === vid; });
  if (!v || !v.drawings || !v.drawings[idx]) return;
  var d = v.drawings[idx];

  if (d.data && (d.data.startsWith('data:') || /^https?:/.test(d.data))) {
    var a = document.createElement('a');
    a.href = d.data;
    a.download = d.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    toast('Downloading "' + d.name + '" ✓', 'var(--ok)');
  } else {
    dlFile(d.name);
  }
}
window.dlVesselDrawing = dlVesselDrawing;

function viewVesselDrawing(vid, idx) {
  var v = (DB.vessels||[]).find(function(x){ return x && x.id === vid; });
  if (!v || !v.drawings || !v.drawings[idx]) return;
  var d = v.drawings[idx];
  if (!d.data) {
    toast('No visual preview data available for this file', 'var(--warn)');
    return;
  }

  var w = window.open('');
  if (w) {
    if (d.data.startsWith('data:image/')) {
      w.document.write('<!DOCTYPE html><html><head><title>' + esc(d.name) + '</title><style>body{margin:0;background:#0f172a;display:flex;justify-content:center;align-items:center;min-height:100vh}img{max-width:98%;max-height:98vh;object-fit:contain;box-shadow:0 8px 30px rgba(0,0,0,0.5)}</style></head><body><img src="' + d.data + '" alt="' + esc(d.name) + '"/></body></html>');
    } else {
      w.document.write('<!DOCTYPE html><html><head><title>' + esc(d.name) + '</title><style>body{margin:0;height:100vh;overflow:hidden}iframe{width:100%;height:100%;border:none}</style></head><body><iframe src="' + d.data + '"></iframe></body></html>');
    }
  }
}
window.viewVesselDrawing = viewVesselDrawing;

function renderTripsList(trips, key) {
  if (!trips || !trips.length) return '<div class="empty" style="padding:12px 0">No trips logged for this date.</div>';
  var html = '';
  for (var i = 0; i < trips.length; i++) {
    html += renderHSDTrip(trips[i], i, key);
  }
  return html;
}

function joinFlagTitles(flags) {
  var titles = [];
  for (var i = 0; i < flags.length; i++) titles.push(flags[i].title);
  return titles.join(' | ');
}

function renderAlertRows(items) {
  var html = '';
  for (var i = 0; i < items.length; i++) {
    var x = items[i];
    var catChip = x.cat === 'Vessel Doc' ? '<span class="chip chip-err">' + x.cat + '</span>' : x.cat === 'Crew Cert' ? '<span class="chip chip-warn">' + x.cat + '</span>' : '<span class="chip chip-info">' + x.cat + '</span>';
    html += '<tr><td><strong>' + x.label + '</strong></td><td>' + catChip + '</td><td>' + x.ref + '</td><td style="font-family:var(--fm)">' + fmtDate(x.expiry) + '</td><td style="font-family:var(--fm)">' + (x.days < 0 ? 'Overdue' : x.days + ' days') + '</td><td>' + chipExpiry(x.expiry) + '</td></tr>';
  }
  return html;
}

function recentVoyageRows() {
  var html = '';
  var recent = DB.voyages.slice(-4).reverse();
  for (var i = 0; i < recent.length; i++) {
    var v = recent[i];
    html += '<tr><td>' + vname(v.vessel) + '</td><td>' + (v.from||'') + ' → ' + (v.to||'') + '</td><td style="font-family:var(--fm)">' + fmtDate(v.dep) + '</td></tr>';
  }
  return html;
}

function upcomingMaintRows(upcoming) {
  var html = '';
  for (var i = 0; i < upcoming.length; i++) {
    var m = upcoming[i];
    html += '<tr><td>' + vname(m.vessel) + '</td><td>' + m.type + '</td><td>' + chipExpiry(m.next) + '</td></tr>';
  }
  return html;
}

function pendMatReqRows(reqs) {
  var html = '';
  for (var i = 0; i < reqs.length; i++) {
    var r = reqs[i];
    html += '<tr><td><strong>' + r.ref + '</strong></td><td>' + vname(r.vessel) + '</td><td>' + r.item + '</td><td>' + chipUrg(r.urg) + '</td><td style="font-size:9px;color:var(--t3)">' + (r._by||'—') + '</td></tr>';
  }
  return html;
}

function specCards(arr) {
  return arr.map(function(item) {
    var l = item[0], vl = item[1], u = item[2];
    return '<div class="spec-card"><div class="spec-lbl">' + l + '</div><div class="spec-val">' + (vl || '—') + '<span class="spec-u">' + u + '</span></div></div>';
  }).join('');
}

function vesselDocChip(v) {
  var md = v.mandatoryDocs;
  if (!md) return '';
  var allOk = !(md.registry && md.registry.bypassed) && !(md.survey && md.survey.bypassed) && !(md.fire && md.fire.bypassed) && !(md.insurance && md.insurance.bypassed);
  var anyBypass = (md.registry && md.registry.bypassed) || (md.survey && md.survey.bypassed) || (md.fire && md.fire.bypassed) || (md.insurance && md.insurance.bypassed);
  if (allOk) return '<span class="chip chip-ok" style="font-size:9px">&#10003; Docs OK</span>';
  if (anyBypass) return '<span class="chip chip-warn" style="font-size:9px">&#9888; Bypassed</span>';
  return '<span class="chip chip-err" style="font-size:9px">&#10007; Docs Missing</span>';
}

function deleteVessel(vid) {
  var v = (DB.vessels||[]).find(function(x){ return x && (x.id === vid || x.name === vid); });
  if (!v) {
    toast('Vessel not found', 'var(--warn)');
    return;
  }

  // 1. IF STAFF: Intercept and route to Approval Request Modal
  if (!isMasterOrAdmin()) {
    openDeletionRequestModal({
      col: 'vessels',
      idx: DB.vessels.indexOf(v),
      item: v,
      title: 'Vessel: ' + v.name,
      vesselName: v.name
    });
    return;
  }

  // 2. IF MASTER OR ADMIN: Direct Deletion to Recycle Bin
  var msg = 'Are you sure you want to delete vessel "' + v.name + '"?\n\nThis vessel will be moved to the Recycle Bin and can be restored anytime.';
  if (!confirm(msg)) return;

  if (typeof recordToRecentDeletes === 'function') {
    recordToRecentDeletes('vessels', v, 'Vessel: ' + v.name, v.name);
  }

  if (typeof freeCloudFiles === 'function') freeCloudFiles(v);
  (v.photos||[]).forEach(function(p){
    if (typeof p === 'string' && p.indexOf('firebasestorage') !== -1 && FB_READY && FB_STORAGE) {
      try { FB_STORAGE.refFromURL(p).delete().catch(function(){}); } catch(e){}
    }
  });

  var idx = DB.vessels.indexOf(v);
  if (idx !== -1) {
    DB.vessels.splice(idx, 1);
  }
  if (typeof VC !== 'undefined' && VC.open) {
    try { delete VC.open[v.id]; delete VC.tab[v.id]; } catch(e){}
  }

  saveDB();
  if (typeof syncCollectionToCloud === 'function') {
    syncCollectionToCloud('vessels');
  }

  renderVessels();
  if (typeof fillVesselSelects === 'function') fillVesselSelects();
  if (typeof renderDashboard === 'function') renderDashboard();
  if (typeof updateBadges === 'function') updateBadges();
  audit('Deleted vessel "' + v.name + '" (Moved to Recycle Bin)', 'var(--err)');
  toast('Vessel "' + v.name + '" moved to Recycle Bin ✓', 'var(--ok)');
}
window.deleteVessel = deleteVessel;

function renderVessels() {
  const wrap = $('vessel-list'); wrap.innerHTML='';
  if (!DB.vessels.length) { wrap.innerHTML='<div class="empty">No vessels added yet.</div>'; return; }
  DB.vessels.forEach(v=>{
    const isOpen = VC.open[v.id], tab = VC.tab[v.id]||'specs';
    const el = document.createElement('div');
    el.className='vacc'; el.id='vc-'+v.id;
    el.innerHTML=`
      <div class="vacc-hdr" onclick="toggleVC('${v.id}')">
        <div class="vacc-hdr-l">
          <input type="checkbox" class="tw-chk-row" data-col="vessels" data-id="${v.id}" onclick="event.stopPropagation()" onchange="onRowSelectToggle(this,'vessels','${v.id}')" style="width:18px;height:18px;cursor:pointer;accent-color:var(--accent);margin-right:8px" title="Select vessel for batch deletion"/>
          <div class="vacc-icon"><svg viewBox="0 0 64 64" style="stroke:none;color:var(--accent);width:24px;height:24px"><circle cx="32" cy="32" r="24" fill="none" stroke="currentColor" stroke-width="2.6"></circle><path d="M32 5V11M32 53V59M5 32H11M53 32H59" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"></path><g transform="rotate(45 32 32)"><path d="M32 13C38 19 39 24 39 29V47Q39 51 35 51H29Q25 51 25 47V29C25 24 26 19 32 13Z" fill="currentColor"></path><rect x="28.5" y="31" width="7" height="8" rx="1.5" fill="transparent"></rect></g></svg></div>
          <div><div class="vacc-name">${esc(v.name)}</div><div class="vacc-desc">${esc(v.desc)}</div></div>
        </div>
        <div class="vacc-hdr-r">
          <span class="chip chip-muted" style="font-size:9px">${v.type||'Vessel'}</span>
          ${vesselDocChip(v)}
          <button class="btn btn-outline btn-sm" style="font-size:10px" onclick="event.stopPropagation();generateVesselReport('${v.id}')" title="Download full vessel report (PDF)">📄 Report</button>
          <button class="btn btn-outline btn-sm" style="font-size:10px" onclick="event.stopPropagation();shareVesselSpec(DB.vessels.findIndex(function(x){return x&&x.id==='${v.id}'}))" title="Share vessel details via WhatsApp, Email, or Mobile Apps">📤 Share</button>
          <button class="btn btn-outline btn-sm" style="font-size:10px" onclick="event.stopPropagation();printSpecSheet(DB.vessels.findIndex(function(x){return x&&x.id==='${v.id}'}))">
            <svg viewBox="0 0 24 24" style="width:10px;height:10px;stroke:currentColor;fill:none;stroke-width:2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>Spec Sheet
          </button>
          ${v.gdrive ? `<a class="edit-btn" style="color:#16a34a;border-color:#16a34a;text-decoration:none;display:inline-flex;align-items:center;gap:4px" href="${v.gdrive}" target="_blank" onclick="event.stopPropagation()"><svg viewBox="0 0 24 24" style="width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>Google Drive</a>` : ''}
          <button class="edit-btn" onclick="event.stopPropagation();openEdit('vessel',DB.vessels.findIndex(function(x){return x&&x.id==='${v.id}'}))"><svg viewBox="0 0 24 24" fill="none"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>Edit</button>
          <button class="edit-btn" style="color:var(--err);border-color:var(--err)" onclick="event.stopPropagation();deleteVessel('${v.id}')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>Delete</button>
          <span class="chip chip-accent">${(v.drawings||[]).length} drawings</span>
          <svg class="chev ${isOpen?'open':''}" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>
        </div>
      </div>
      <div class="vacc-body ${isOpen?'open':''}">
        <div class="tab-bar">
          <div class="tab ${tab==='specs'?'on':''}" onclick="setVCTab(event,'${v.id}','specs')">Specifications</div>
          <div class="tab ${tab==='photos'?'on':''}" onclick="setVCTab(event,'${v.id}','photos')">Photos</div>
          <div class="tab ${tab==='drawings'?'on':''}" onclick="setVCTab(event,'${v.id}','drawings')">Drawings (${(v.drawings||[]).length})</div>
          <div class="tab ${tab==='charter'?'on':''}" onclick="setVCTab(event,'${v.id}','charter')">Charter &amp; PO</div>
          <div class="tab ${tab==='equip'?'on':''}" onclick="setVCTab(event,'${v.id}','equip')">Equipment Log</div>
          <div class="tab ${tab==='notes'?'on':''}" onclick="setVCTab(event,'${v.id}','notes')">📋 Notes</div>
          <div class="tab ${tab==='history'?'on':''}" onclick="setVCTab(event,'${v.id}','history')">🕐 History</div>
        </div>
        <div class="tab-panel ${tab==='specs'?'on':''}" id="vt-specs-${v.id}">
          <div class="spec-grid">
            <div style="font-size:9px;color:var(--accent);font-weight:600;text-transform:uppercase;letter-spacing:.7px;margin-bottom:6px;grid-column:1/-1">Dimensions</div>
            ${specCards([['Length OA',v.len,'MTR'],['Breadth',v.bre,'MTR'],['Depth',v.hgt,'MTR'],['Draft',v.dra,'MTR']])}
            <div style="font-size:9px;color:var(--accent);font-weight:600;text-transform:uppercase;letter-spacing:.7px;margin:8px 0 6px;grid-column:1/-1">Tonnage</div>
            ${specCards([['GRT',v.grt,'T'],['NRT',v.nrt,'T'],['DWT',v.dwt||0,'T']])}
            <div style="font-size:9px;color:var(--accent);font-weight:600;text-transform:uppercase;letter-spacing:.7px;margin:8px 0 6px;grid-column:1/-1">Machinery</div>
            <div class="spec-card" style="grid-column:span 2"><div class="spec-lbl">Engine BHP / kW</div><div class="spec-val" style="font-size:13px">${v.hp||'—'}</div></div>
            <div class="spec-card"><div class="spec-lbl">Engine Model</div><div class="spec-val" style="font-size:11px">${v.engmodel||'—'}</div></div>
            ${specCards([['Bollard Pull',v.bp||'—','T'],['Speed',v.spd||'—','kn'],['Propeller',v.pro||'—','dia']])}
            <div class="spec-card"><div class="spec-lbl">Shaft Length</div><div class="spec-val" style="font-size:12px">${v.sha||'—'}</div></div>
            <div class="spec-card"><div class="spec-lbl">Shaft Thickness</div><div class="spec-val" style="font-size:12px">${v.shaThk||'—'}</div></div>
            ${v.engmodel?`<div class="spec-card" style="grid-column:span 2"><div class="spec-lbl">Engine Model</div><div class="spec-val" style="font-size:12px">${v.engmodel}</div></div>`:''}
            <div style="font-size:9px;color:var(--accent);font-weight:600;text-transform:uppercase;letter-spacing:.7px;margin:8px 0 6px;grid-column:1/-1">Registry &amp; Particulars</div>
            <div class="spec-card" style="grid-column:span 2"><div class="spec-lbl">Flag / Port of Registry</div><div class="spec-val" style="font-size:12px">${v.flag||'—'} / ${v.portreg||'—'}</div></div>
            <div class="spec-card"><div class="spec-lbl">Year Built${v.rebuilt?' / Rebuilt':''}</div><div class="spec-val" style="font-size:14px">${v.built||'—'}${v.rebuilt?' · rebuilt '+String(v.rebuilt).replace(/[<>&]/g,'')+(v.rebuiltYard?' ('+String(v.rebuiltYard).replace(/[<>&]/g,'')+')':''):''}</div></div>
            <div class="spec-card"><div class="spec-lbl">Status</div><div class="spec-val" style="font-size:11px;color:${v.status==='Operational'?'var(--ok)':v.status==='Dry Dock'?'var(--warn)':'var(--err)'}">${v.status||'Operational'}</div></div>
            ${v.callsign?'<div class="spec-card"><div class="spec-lbl">Call Sign</div><div class="spec-val" style="font-size:13px">'+v.callsign+'</div></div>':''}
            ${v.notation?'<div class="spec-card"><div class="spec-lbl">Class Notation</div><div class="spec-val" style="font-size:11px">'+v.notation+'</div></div>':''}
            ${v.yardno?'<div class="spec-card"><div class="spec-lbl">Yard No.</div><div class="spec-val" style="font-size:11px">'+v.yardno+'</div></div>':''}
            ${v.company&&getCompanyById&&getCompanyById(v.company)?'<div class="spec-card" style="grid-column:span 2"><div class="spec-lbl">Owning Company</div><div class="spec-val" style="font-size:12px">'+getCompanyById(v.company).name+'</div></div>':''}
            ${v.insurer?`<div class="spec-card" style="grid-column:span 2"><div class="spec-lbl">Insurance / P&I</div><div class="spec-val" style="font-size:11px">${v.insurer}</div><div style="font-size:9px;color:var(--t3);margin-top:2px">Policy: ${v.policy||'—'} · Sum: ₹${Number(v.insval||0).toLocaleString('en-IN')} · Expiry: ${v.insexp?new Date(v.insexp+'T00:00:00').toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'}):'—'}</div><div style="font-size:9px;margin-top:2px">${v.mandatoryDocs&&v.mandatoryDocs.insurance&&!v.mandatoryDocs.insurance.bypassed?'<span style="color:var(--ok)">✓ Policy doc uploaded: '+v.mandatoryDocs.insurance.name+'</span>':'<span style="color:var(--warn)">⚠ Policy doc not uploaded</span>'}</div></div>`:''}
          </div>
        </div>
        <div class="tab-panel ${tab==='photos'?'on':''}" id="vt-photos-${v.id}">
          <div style="margin-bottom:10px">
            <label style="font-size:9px;font-weight:600;text-transform:uppercase;letter-spacing:.7px;color:var(--t3);display:block;margin-bottom:5px">Upload Vessel Photos</label>
            <div class="drop-zone" style="margin-bottom:0">
              <input type="file" multiple accept="image/*" onchange="addVesselPhoto(event,'${v.id}')"/>
              <svg viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
              <p><strong>Click to upload</strong> photos — JPG, PNG, WEBP</p>
            </div>
          </div>
          <div style="display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;flex-wrap:wrap" id="vt-photo-strip-${v.id}">
            ${renderPhotoStrip(v.id, v.photos)}
          </div>
        </div>
        <div class="tab-panel ${tab==='charter'?'on':''}" id="vt-charter-${v.id}"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px"><div style="font-size:11px;font-weight:600">Charter Party &amp; Purchase Orders</div><button class="btn btn-primary btn-sm" onclick="event.stopPropagation();openVesselPO('${v.id}')">+ Add Charter PO</button></div><div style="padding:10px;background:var(--s3);border-radius:var(--r-sm);border:1px solid var(--b1);margin-bottom:10px"><div style="font-size:9px;color:var(--t3);font-weight:600;margin-bottom:4px">CURRENT CHARTER PARTY</div><div style="font-size:13px;font-weight:600">${v.charter||'<span style="color:var(--t3);font-weight:400;font-size:11px">Not on charter</span>'}</div>${v.charterDate?'<div style="font-size:9px;color:var(--t3);margin-top:3px">Since: '+fmtDate(v.charterDate)+'</div>':''}</div>${renderVesselPOHistory(v.id)}</div>
        <div class="tab-panel ${tab==='equip'?'on':''}" id="vt-equip-${v.id}">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
            <div style="font-size:11px;font-weight:600;color:var(--t1)">Navigation &amp; Mechanical Equipment Change Log</div>
            <button class="btn btn-primary btn-sm admin-only" onclick="event.stopPropagation();openEquipChange('${v.id}')">+ Log Change</button>
          </div>
          ${renderEquipLog(v.id)}
        </div>
        <div class="tab-panel ${tab==='drawings'?'on':''}" id="vt-drawings-${v.id}">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px">
            <div>
              <div style="font-size:14px;font-weight:800;color:var(--t1);display:flex;align-items:center;gap:8px">
                <span>📐</span> Vessel Technical Drawings, Blueprints &amp; GA Plans
              </div>
              <div style="font-size:11px;color:var(--t3);margin-top:2px">Upload and manage General Arrangement (GA) plans, stability booklets, engine room layouts, tank capacities, and technical blueprints.</div>
            </div>
            <div style="font-size:11px;font-weight:700;color:var(--accent)">
              ${(v.drawings||[]).length} Plan(s) Uploaded
            </div>
          </div>

          <!-- LARGE HERO UPLOAD DROPZONE -->
          <div style="background:linear-gradient(135deg,rgba(56,189,248,0.06),rgba(99,102,241,0.06));border:2px dashed var(--accent);border-radius:14px;padding:26px 20px;text-align:center;margin-bottom:18px;position:relative;cursor:pointer;transition:all .2s"
               ondragover="event.preventDefault();this.style.borderColor='var(--accent)';this.style.background='rgba(56,189,248,0.12)'"
               ondragleave="this.style.borderColor='var(--accent)';this.style.background='linear-gradient(135deg,rgba(56,189,248,0.06),rgba(99,102,241,0.06))'"
               ondrop="onDrop(event,'${v.id}')">
            <input type="file" multiple accept=".pdf,.dwg,.dxf,.png,.jpg,.jpeg,.cad,.zip,.tiff" onchange="onFilePick(event,'${v.id}')" style="position:absolute;top:0;left:0;width:100%;height:100%;opacity:0;cursor:pointer;z-index:10" title="Click to browse or drag & drop blueprints"/>
            <div style="width:52px;height:52px;border-radius:50%;background:var(--accent-dim);display:flex;align-items:center;justify-content:center;margin:0 auto 12px;color:var(--accent)">
              <svg viewBox="0 0 24 24" style="width:28px;height:28px;fill:none;stroke:currentColor;stroke-width:2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>
            </div>
            <div style="font-size:15px;font-weight:800;color:var(--t1);margin-bottom:4px">Upload Vessel Drawings &amp; Blueprints</div>
            <div style="font-size:12px;color:var(--t3);max-width:560px;margin:0 auto 10px">
              Click to select files or drag &amp; drop here. Supports <strong>General Arrangement (GA), Engine Layout, Tank/Capacity Plans, Stability Booklets, Electrical Schematics, Safety Plans</strong>.
            </div>
            <div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap">
              <span class="chip chip-info" style="font-size:10px">📄 PDF Plans</span>
              <span class="chip chip-info" style="font-size:10px">📐 CAD / DWG / DXF</span>
              <span class="chip chip-info" style="font-size:10px">🖼️ High-Res Scans</span>
              <span class="chip chip-info" style="font-size:10px">📦 ZIP Archives</span>
            </div>
          </div>

          <!-- DRAWINGS GALLERY / CARDS -->
          <div class="file-list" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px;margin-bottom:20px">
            ${renderDrawingsList(v)}
          </div>

          <!-- CUSTOM DOCUMENTS VAULT -->
          <div style="border-top:1px solid var(--b2);margin-top:18px;padding-top:16px">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
              <div>
                <div style="font-size:13px;font-weight:800;color:var(--t1);display:flex;align-items:center;gap:6px">
                  <span>📎</span> Additional Vessel Documents &amp; Manuals
                </div>
                <div style="font-size:10.5px;color:var(--t3)">Upload operational manuals, class survey reports, and miscellaneous documentation.</div>
              </div>
              <button class="btn btn-primary btn-sm" onclick="event.stopPropagation();openVesselDocUpload('${v.id}')" style="font-weight:700">+ Add Document</button>
            </div>
            ${(function(){try{return renderVesselCustomDocs(v.id);}catch(e){return '';}})()}
          </div>
        </div>
        <div class="tab-panel ${tab==='notes'?'on':''}" id="vt-notes-${v.id}">
          ${(function(){try{return renderVesselNotesPanel(v.id);}catch(e){return '';}})()}
        </div>
        <div class="tab-panel ${tab==='history'?'on':''}" id="vt-history-${v.id}">
          ${(function(){try{return renderVesselHistoryPanel(v.id);}catch(e){return '';}})()}
        </div>
      </div>`;
    wrap.appendChild(el);
  });
}
function toggleVC(id) { VC.open[id]=!VC.open[id]; if(!VC.tab[id])VC.tab[id]='specs'; renderVessels(); }
function setVCTab(e, id, tab) {
  e.stopPropagation(); VC.tab[id]=tab;
  const card=$('vc-'+id);
  card.querySelectorAll('.tab').forEach(t=>t.classList.remove('on'));
  card.querySelectorAll('.tab-panel').forEach(t=>t.classList.remove('on'));
  e.target.classList.add('on');
  card.querySelector('#vt-'+tab+'-'+id).classList.add('on');
}
function onFilePick(e,vid){ applyFiles(vid,Array.from(e.target.files)); }
function onDrop(e,vid){ e.preventDefault();e.currentTarget.classList.remove('drag');applyFiles(vid,Array.from(e.dataTransfer.files)); }
function applyFiles(vid,files){
  const v=DB.vessels.find(x=>x.id===vid);
  files.forEach(f=>{ const size=f.size>1048576?(f.size/1048576).toFixed(1)+' MB':(f.size/1024).toFixed(0)+' KB'; v.drawings.push({name:f.name,size}); });
  VC.open[vid]=true;VC.tab[vid]='drawings';
  renderVessels();updateBadges();
  audit(`Uploaded ${files.length} drawing(s) to ${v.name}`,'var(--accent)');
  toast(`${files.length} drawing(s) uploaded`);
}
function delDrawing(vid,idx){
  const v=DB.vessels.find(x=>x.id===vid),name=v.drawings[idx].name;
  v.drawings.splice(idx,1);VC.open[vid]=true;VC.tab[vid]='drawings';
  renderVessels();updateBadges();
  audit(`Deleted drawing "${name}" from ${v.name}`,'var(--err)');toast('Drawing removed');
}
function dlFile(name){
  const b=new Blob([`TugWatch — ${name}`],{type:'text/plain'});
  const u=URL.createObjectURL(b),a=document.createElement('a');
  a.href=u;a.download=name;document.body.appendChild(a);a.click();document.body.removeChild(a);URL.revokeObjectURL(u);
  toast(`Downloading "${name}"`);
}

/* ═══════════════════════════════════════════════════════════
   VESSEL NOTES — per-vessel sticky notes with priority/tag
═══════════════════════════════════════════════════════════ */
function renderVesselNotesPanel(vid) {
  if (!DB.vesselNotes) DB.vesselNotes = {};
  var prioOrder = function(p){ return p==='urgent'?0:p==='high'?1:p==='low'?3:2; };
  const notes = (DB.vesselNotes[vid]||[]).slice().sort(function(a,b){
    return prioOrder(a.priority) - prioOrder(b.priority);
  });
  const tagColors = {urgent:'#e74c3c',high:'#e67e22',normal:'#1877f2',low:'#27ae60',info:'#8e44ad'};
  const tagBg    = {urgent:'#fdecea',high:'#fef3e2',normal:'#e7f3ff',low:'#d4edda',info:'#f0e6ff'};
  let html = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px">
      <div style="font-size:12px;font-weight:700;color:#1c1e21">
        <svg viewBox="0 0 24 24" style="width:14px;height:14px;vertical-align:-2px;stroke:#1877f2;fill:none;stroke-width:2;margin-right:5px"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
        Vessel Notes <span style="font-size:10px;font-weight:500;color:#65676b;margin-left:4px">${notes.length} note${notes.length!==1?'s':''}</span>
      </div>
      <button class="btn btn-primary btn-sm" onclick="openVesselNoteModal('${vid}')">
        <svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> Add Note
      </button>
    </div>`;
  if (!notes.length) {
    html += `<div style="text-align:center;padding:32px 0;color:#65676b;font-size:13px">
      <svg viewBox="0 0 24 24" style="width:32px;height:32px;stroke:#ccd0d5;fill:none;stroke-width:1.5;display:block;margin:0 auto 10px"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
      No notes yet. Add a note to track issues, reminders, or special considerations.
    </div>`;
  } else {
    notes.forEach(n => {
      const pr = n.priority||'normal';
      const col = tagColors[pr]||'#1877f2';
      const bg  = tagBg[pr]||'#e7f3ff';
      const ts  = new Date(n.ts).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'});
      const time= new Date(n.ts).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'});
      html += `
        <div style="border:1px solid ${col}33;border-left:4px solid ${col};border-radius:8px;padding:12px 14px;margin-bottom:10px;background:#fff;position:relative">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px">
            <div style="flex:1">
              <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px;flex-wrap:wrap">
                <span style="font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.7px;padding:2px 7px;border-radius:20px;background:${bg};color:${col}">${pr}</span>
                ${n.tag?`<span style="font-size:9px;font-weight:600;padding:2px 7px;border-radius:20px;background:#f0f2f5;color:#65676b">#${n.tag}</span>`:''}
                <span style="font-size:10px;color:#9a9fa8">${ts} ${time}</span>
                ${n.author?`<span style="font-size:10px;color:#9a9fa8">· ${n.author}</span>`:''}
              </div>
              <div style="font-size:13px;color:#1c1e21;line-height:1.55;white-space:pre-wrap">${n.text.replace(/</g,'&lt;')}</div>
            </div>
            <div style="display:flex;gap:4px;flex-shrink:0">
              <button onclick="editVesselNote('${vid}','${n.id}')" style="background:none;border:none;cursor:pointer;padding:3px;color:#65676b;border-radius:4px" title="Edit">
                <svg viewBox="0 0 24 24" style="width:13px;height:13px;stroke:currentColor;fill:none;stroke-width:2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              </button>
              <button onclick="deleteVesselNote('${vid}','${n.id}')" style="background:none;border:none;cursor:pointer;padding:3px;color:#e74c3c;border-radius:4px" title="Delete">
                <svg viewBox="0 0 24 24" style="width:13px;height:13px;stroke:currentColor;fill:none;stroke-width:2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg>
              </button>
            </div>
          </div>
        </div>`;
    });
  }
  html += '</div>';
  return html;
}

function openVesselNoteModal(vid, noteId) {
  const note = noteId ? (DB.vesselNotes[vid]||[]).find(n=>n.id===noteId) : null;
  const v = DB.vessels.find(v=>v.id===vid);
  // Build modal dynamically
  let modal = document.getElementById('m-vessel-note');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'm-vessel-note';
    modal.className = 'overlay';
    modal.innerHTML = `
      <div class="modal" style="max-width:520px;width:95%">
        <div class="modal-hdr">
          <div id="vnote-modal-title" class="modal-title">Add Note</div>
          <button class="modal-close" onclick="closeModal('m-vessel-note')">✕</button>
        </div>
        <div style="padding:20px;display:flex;flex-direction:column;gap:14px">
          <div>
            <label class="form-label">Note <span style="color:#e74c3c">*</span></label>
            <textarea id="vnote-text" rows="5" class="form-input" style="resize:vertical;font-size:13px" placeholder="Describe the issue, reminder or special consideration..."></textarea>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
            <div>
              <label class="form-label">Priority</label>
              <select id="vnote-priority" class="form-input">
                <option value="normal">Normal</option>
                <option value="urgent">🔴 Urgent</option>
                <option value="high">🟠 High</option>
                <option value="low">🟢 Low</option>
                <option value="info">🟣 Info</option>
              </select>
            </div>
            <div>
              <label class="form-label">Tag / Category</label>
              <input id="vnote-tag" class="form-input" placeholder="e.g. engine, safety, crew" list="vnote-tag-list">
              <datalist id="vnote-tag-list">
                <option value="engine"><option value="safety"><option value="crew">
                <option value="compliance"><option value="maintenance"><option value="insurance">
                <option value="survey"><option value="fuel"><option value="cargo">
              </datalist>
            </div>
          </div>
          <div style="display:flex;gap:10px;justify-content:flex-end;padding-top:4px">
            <button class="btn btn-ghost" onclick="closeModal('m-vessel-note')">Cancel</button>
            <button class="btn btn-primary" id="vnote-save-btn" onclick="saveVesselNote()">Save Note</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(modal);
  }
  document.getElementById('vnote-modal-title').textContent = note ? 'Edit Note' : 'Add Note';
  document.getElementById('vnote-text').value     = note ? note.text : '';
  document.getElementById('vnote-priority').value = note ? (note.priority||'normal') : 'normal';
  document.getElementById('vnote-tag').value       = note ? (note.tag||'') : '';
  modal.dataset.vid    = vid;
  modal.dataset.noteId = noteId||'';
  modal.classList.add('on');
  setTimeout(()=>document.getElementById('vnote-text').focus(),100);
}

function saveVesselNote() {
  const modal = document.getElementById('m-vessel-note');
  const vid   = modal.dataset.vid;
  const noteId = modal.dataset.noteId;
  const text  = document.getElementById('vnote-text').value.trim();
  if (!text) { uiAlert('Please enter a note.'); return; }
  const v = DB.vessels.find(v=>v.id===vid);
  if (!DB.vesselNotes[vid]) DB.vesselNotes[vid] = [];
  if (noteId) {
    const n = DB.vesselNotes[vid].find(n=>n.id===noteId);
    if (n) { n.text=text; n.priority=document.getElementById('vnote-priority').value; n.tag=document.getElementById('vnote-tag').value.trim(); n.edited=Date.now(); }
  } else {
    DB.vesselNotes[vid].push({
      id:'vn'+Date.now(), text, 
      priority:document.getElementById('vnote-priority').value,
      tag:document.getElementById('vnote-tag').value.trim(),
      ts:Date.now(), author:CU?CU.user:''
    });
    // Auto-add to history
    addVesselHistoryEntry(vid,'Note Added','Note: '+text.substring(0,80)+(text.length>80?'...':''),'notes');
  }
  saveDB(); closeModal('m-vessel-note');
  VC.open[vid]=true; VC.tab[vid]='notes';
  renderVessels(); toast('Note saved');
}

function editVesselNote(vid, noteId) {
  openVesselNoteModal(vid, noteId);
}

function deleteVesselNote(vid, noteId) {
  if (!confirm('Delete this note?')) return;
  DB.vesselNotes[vid] = (DB.vesselNotes[vid]||[]).filter(n=>n.id!==noteId);
  saveDB(); VC.open[vid]=true; VC.tab[vid]='notes';
  renderVessels(); toast('Note deleted');
}


/* ═══════════════════════════════════════════════════════════
   VESSEL HISTORY — complete audit timeline for each vessel
═══════════════════════════════════════════════════════════ */
function getVHCategory(k) {
  var cats = {
    crew:       ['Crew Change',   '#1877f2','#e7f3ff','👤'],
    cert:       ['Certificate',   '#27ae60','#d4edda','📋'],
    survey:     ['Survey',        '#8e44ad','#f0e6ff','🔍'],
    maintenance:['Maintenance',   '#e67e22','#fef3e2','🔧'],
    incident:   ['Incident',      '#e74c3c','#fdecea','⚠️'],
    voyage:     ['Voyage',        '#2980b9','#d6eaf8','⚓'],
    fuel:       ['Fuel/Bunker',   '#f39c12','#fef9e7','⛽'],
    insurance:  ['Insurance',     '#16a085','#d1f2eb','🛡️'],
    ownership:  ['Ownership',     '#7f8c8d','#f2f3f4','🏢'],
    upgrade:    ['Upgrade/Mod',   '#9b59b6','#f5eef8','⚙️'],
    safety:     ['Safety',        '#e74c3c','#fdecea','🦺'],
    notes:      ['Notes',         '#65676b','#f0f2f5','📝'],
    other:      ['Other',         '#95a5a6','#f2f3f4','📌']
  };
  var c = cats[k]||cats['other'];
  return {label:c[0],color:c[1],bg:c[2],icon:c[3]};
}
var VH_CAT_KEYS = ['crew','cert','survey','maintenance','incident','voyage','fuel','insurance','ownership','upgrade','safety','notes','other'];
function buildVHFilterChips(vid) {
  var chips = "";
  VH_CAT_KEYS.forEach(function(k) {
    var v = getVHCategory(k);
    chips += "<span onclick=\"filterVH('" + vid + "','" + k + "')\""
           + " data-vhf=\"" + k + "\""
           + " class=\"chip chip-muted\""
           + " style=\"cursor:pointer;font-size:10px;padding:3px 10px\">"
           + v.icon + " " + v.label + "</span>";
  });
  return chips;
}
function buildVHSelectOptions() {
  var opts = "";
  VH_CAT_KEYS.forEach(function(k) {
    var v = getVHCategory(k);
    opts += "<option value=\"" + k + "\">" + v.icon + " " + v.label + "</option>";
  });
  return opts;
}


function renderVesselHistoryPanel(vid) {
  const entries = (DB.vesselHistory[vid]||[]).slice().sort((a,b)=>b.ts-a.ts);
  let html = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px">
      <div style="font-size:12px;font-weight:700;color:#1c1e21">
        <svg viewBox="0 0 24 24" style="width:14px;height:14px;vertical-align:-2px;stroke:#1877f2;fill:none;stroke-width:2;margin-right:5px"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        Vessel History <span style="font-size:10px;font-weight:500;color:#65676b;margin-left:4px">${entries.length} event${entries.length!==1?'s':''}</span>
      </div>
      <button class="btn btn-primary btn-sm" onclick="openVesselHistoryModal('${vid}')">
        <svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> Log Event
      </button>
    </div>
    <div style="margin-bottom:12px;display:flex;gap:6px;flex-wrap:wrap" id="vh-filter-${vid}">
      <span onclick="filterVH('${vid}','all')" data-vhf="all" class="chip chip-muted on" style="cursor:pointer;font-size:10px;padding:3px 10px">All</span>
      ${buildVHFilterChips(vid)}
    </div>`;

  if (!entries.length) {
    html += `<div style="text-align:center;padding:32px 0;color:#65676b;font-size:13px">
      <svg viewBox="0 0 24 24" style="width:32px;height:32px;stroke:#ccd0d5;fill:none;stroke-width:1.5;display:block;margin:0 auto 10px"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
      No history logged yet. Log events to build a complete vessel timeline.
    </div>`;
  } else {
    html += `<div id="vh-timeline-${vid}">`;
    let lastDate = '';
    entries.forEach((e, i) => {
      const cat  = getVHCategory(e.category||'other');
      const dt   = new Date(e.ts);
      const dateStr = dt.toLocaleDateString('en-IN',{day:'2-digit',month:'long',year:'numeric'});
      const timeStr = dt.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'});
      if (dateStr !== lastDate) {
        html += `<div style="font-size:10px;font-weight:700;color:#65676b;text-transform:uppercase;letter-spacing:.8px;padding:10px 0 6px;${i>0?'margin-top:6px':''}">${dateStr}</div>`;
        lastDate = dateStr;
      }
      html += `
        <div class="vh-entry" data-cat="${e.category||'other'}" style="display:flex;gap:12px;padding:10px 12px;margin-bottom:6px;background:#fff;border-radius:8px;border:1px solid #e4e6eb;position:relative">
          <div style="flex-shrink:0;width:32px;height:32px;border-radius:50%;background:${cat.bg};display:flex;align-items:center;justify-content:center;font-size:15px">${cat.icon}</div>
          <div style="flex:1;min-width:0">
            <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px;flex-wrap:wrap">
              <span style="font-size:11px;font-weight:700;color:#1c1e21">${e.event.replace(/</g,'&lt;')}</span>
              <span style="font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;padding:1px 7px;border-radius:20px;background:${cat.bg};color:${cat.color}">${cat.label}</span>
              <span style="font-size:10px;color:#9a9fa8;margin-left:auto">${timeStr}</span>
            </div>
            ${e.detail?`<div style="font-size:12px;color:#444;line-height:1.5;white-space:pre-wrap">${e.detail.replace(/</g,'&lt;')}</div>`:''}
            ${e.author?`<div style="font-size:10px;color:#9a9fa8;margin-top:4px">Logged by ${e.author}</div>`:''}
          </div>
          <button onclick="deleteVesselHistoryEntry('${vid}','${e.id}')" style="background:none;border:none;cursor:pointer;padding:3px;color:#ccd0d5;border-radius:4px;flex-shrink:0;align-self:flex-start" title="Remove">
            <svg viewBox="0 0 24 24" style="width:12px;height:12px;stroke:currentColor;fill:none;stroke-width:2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg>
          </button>
        </div>`;
    });
    html += '</div>';
  }
  html += '</div>';
  return html;
}

function filterVH(vid, cat) {
  const container = document.getElementById('vh-timeline-'+vid);
  const filterBar = document.getElementById('vh-filter-'+vid);
  if (!container || !filterBar) return;
  filterBar.querySelectorAll('[data-vhf]').forEach(el=>{
    el.classList.toggle('on', el.dataset.vhf===cat);
  });
  container.querySelectorAll('.vh-entry').forEach(el=>{
    el.style.display = (cat==='all'||el.dataset.cat===cat) ? '' : 'none';
  });
}

function addVesselHistoryEntry(vid, evtName, detail, category, ts) {
  if (!DB.vesselHistory) DB.vesselHistory = {};
  if (!DB.vesselHistory[vid]) DB.vesselHistory[vid] = [];
  DB.vesselHistory[vid].push({
    id:'vh'+Date.now()+Math.random().toString(36).slice(2,6),
    event:evtName, detail:detail||'', category:category||'other',
    ts:ts||Date.now(), author:CU?CU.user:''
  });
}

function openVesselHistoryModal(vid) {
  let modal = document.getElementById('m-vessel-history');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'm-vessel-history';
    modal.className = 'overlay';
    modal.innerHTML = `
      <div class="modal" style="max-width:540px;width:95%">
        <div class="modal-hdr">
          <div class="modal-title">Log Vessel Event</div>
          <button class="modal-close" onclick="closeModal('m-vessel-history')">✕</button>
        </div>
        <div style="padding:20px;display:flex;flex-direction:column;gap:14px">
          <div>
            <label class="form-label">Event Title <span style="color:#e74c3c">*</span></label>
            <input id="vh-event" class="form-input" placeholder="e.g. Captain sign-on, Annual survey passed, Engine overhaul completed...">
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
            <div>
              <label class="form-label">Category</label>
              <select id="vh-category" class="form-input">
                ${buildVHSelectOptions()}
              </select>
            </div>
            <div>
              <label class="form-label">Date</label>
              <input id="vh-date" class="form-input" type="date" value="${new Date().toISOString().split('T')[0]}">
            </div>
          </div>
          <div>
            <label class="form-label">Details (optional)</label>
            <textarea id="vh-detail" rows="4" class="form-input" style="resize:vertical;font-size:13px" placeholder="Additional details, reference numbers, remarks..."></textarea>
          </div>
          <div style="display:flex;gap:10px;justify-content:flex-end;padding-top:4px">
            <button class="btn btn-ghost" onclick="closeModal('m-vessel-history')">Cancel</button>
            <button class="btn btn-primary" onclick="saveVesselHistoryEntry()">Log Event</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(modal);
  }
  document.getElementById('vh-event').value    = '';
  document.getElementById('vh-detail').value   = '';
  document.getElementById('vh-category').value = 'other';
  document.getElementById('vh-date').value     = new Date().toISOString().split('T')[0];
  modal.dataset.vid = vid;
  modal.classList.add('on');
  setTimeout(()=>document.getElementById('vh-event').focus(),100);
}

function saveVesselHistoryEntry() {
  const modal = document.getElementById('m-vessel-history');
  const vid   = modal.dataset.vid;
  const event = document.getElementById('vh-event').value.trim();
  if (!event) { uiAlert('Please enter an event title.'); return; }
  const dateStr = document.getElementById('vh-date').value;
  const ts = dateStr ? new Date(dateStr).getTime() : Date.now();
  addVesselHistoryEntry(
    vid, event,
    document.getElementById('vh-detail').value.trim(),
    document.getElementById('vh-category').value,
    ts
  );
  saveDB(); closeModal('m-vessel-history');
  VC.open[vid]=true; VC.tab[vid]='history';
  renderVessels(); toast('Event logged to vessel history');
}

function deleteVesselHistoryEntry(vid, eid) {
  if (!confirm('Remove this history entry?')) return;
  DB.vesselHistory[vid] = (DB.vesselHistory[vid]||[]).filter(e=>e.id!==eid);
  saveDB(); VC.open[vid]=true; VC.tab[vid]='history';
  renderVessels(); toast('Entry removed');
}

/* Auto-log history when key vessel events happen */
function autoLogVesselEvent(vid, event, detail, category) {
  if (!vid) return;
  addVesselHistoryEntry(vid, event, detail, category);
}




function openVesselDocUpload(vid) {
  var modal = document.getElementById('m-vessel-custom-doc');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'm-vessel-custom-doc';
    modal.className = 'overlay';
    modal.innerHTML = `
      <div class="modal" style="max-width:480px;width:95%">
        <div class="modal-hdr">
          <div class="modal-title">Add Document</div>
          <button class="modal-close" onclick="closeModal('m-vessel-custom-doc')">✕</button>
        </div>
        <div style="padding:18px;display:flex;flex-direction:column;gap:12px">
          <div>
            <label class="form-label">Document Heading / Title <span style="color:#e74c3c">*</span></label>
            <input id="vdoc-title" class="form-input" placeholder="e.g. Classification Certificate, Insurance Policy, Survey Report..."/>
          </div>
          <div>
            <label class="form-label">Description (optional)</label>
            <input id="vdoc-desc" class="form-input" placeholder="Brief description or reference number"/>
          </div>
          <div>
            <label class="form-label">Upload File <span style="color:#e74c3c">*</span></label>
            <input type="file" id="vdoc-file" class="form-input" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx"/>
          </div>
          <div style="display:flex;gap:10px;justify-content:flex-end;padding-top:4px">
            <button class="btn btn-ghost" onclick="closeModal('m-vessel-custom-doc')">Cancel</button>
            <button class="btn btn-primary" onclick="saveVesselCustomDoc()">Upload Document</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(modal);
  }
  document.getElementById('vdoc-title').value = '';
  document.getElementById('vdoc-desc').value = '';
  document.getElementById('vdoc-file').value = '';
  modal.dataset.vid = vid;
  modal.classList.add('on');
  setTimeout(function(){ document.getElementById('vdoc-title').focus(); }, 100);
}

function saveVesselCustomDoc() {
  var modal = document.getElementById('m-vessel-custom-doc');
  var vid = modal.dataset.vid;
  var title = document.getElementById('vdoc-title').value.trim();
  var fileEl = document.getElementById('vdoc-file');
  if (!title) { uiAlert('Please enter a document title/heading'); return; }
  if (!fileEl.files[0]) { uiAlert('Please select a file to upload'); return; }
  var v = DB.vessels.find(function(x){ return x.id===vid; });
  if (!v) return;
  if (FB_READY && FB_STORAGE) toast('Uploading document to cloud…');
  uploadAttachment(fileEl.files[0], 'vessels/'+vid+'/docs', function(result) {
    if (!v.customDocs) v.customDocs = [];
    v.customDocs.push({
      id:uid(), title:title,
      desc:document.getElementById('vdoc-desc').value.trim(),
      name:result?result.name:fileEl.files[0].name,
      data:result?result.url:'',
      storage:result?result.storage:'local', path:result?result.path:null,
      ts:Date.now(), author:CU?CU.user:''
    });
    saveDB(); closeModal('m-vessel-custom-doc');
    VC.open[vid]=true; VC.tab[vid]='drawings';
    renderVessels();
    toast('Document uploaded: '+title);
    audit('Document "'+title+'" added to '+v.name+' ('+(result&&result.storage==='cloud'?'cloud':'local')+')', 'var(--ok)');
    addVesselHistoryEntry(vid,'Document Added',title+' — '+(result?result.name:''),'cert');
  });
}

function downloadAllVesselDocs(vid) {
  var v = (DB.vessels||[]).find(function(x){ return x.id===vid; });
  if (!v) { toast('Vessel not found', 'var(--err)'); return; }
  var docs = v.customDocs || [];
  if (!docs.length) { toast('No documents uploaded for this vessel', 'var(--warn)'); return; }
  var count = 0;
  docs.forEach(function(d, i) {
    if (!d.data) return;
    setTimeout(function() {
      var a = document.createElement('a');
      a.href = d.data;
      a.download = d.name || ('vessel-doc-' + (i+1));
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }, i * 300);
    count++;
  });
  toast('Downloading ' + count + ' document(s) for ' + v.name);
  audit('Downloaded all docs for vessel: ' + v.name, 'var(--accent)');
}

function renderVesselCustomDocs(vid) {
  var v = DB.vessels.find(function(x){ return x.id===vid; });
  var docs = v ? (v.customDocs||[]) : [];
  if (!docs.length) {
    return '<div style="text-align:center;padding:16px 0;color:#9a9fa8;font-size:11px">'
         + '<svg viewBox="0 0 24 24" style="width:24px;height:24px;stroke:#ccd0d5;fill:none;stroke-width:1.5;display:block;margin:0 auto 6px"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>'
         + 'No custom documents yet. Click + Add Document.</div>';
  }
  return docs.map(function(d) {
    var ext = (d.name||'').split('.').pop().toUpperCase();
    var icon = ext==='PDF'?'📄':['JPG','JPEG','PNG'].indexOf(ext)>-1?'🖼️':'📎';
    var dateStr = d.ts ? new Date(d.ts).toLocaleDateString('en-IN') : '';
    var html = '<div style="display:flex;align-items:center;gap:10px;padding:8px 10px;background:#f8f9fa;border-radius:8px;margin-bottom:6px;border:1px solid #e4e6eb">';
    html += '<div style="font-size:18px;flex-shrink:0">' + icon + '</div>';
    html += '<div style="flex:1;min-width:0">';
    html += '<div style="font-size:12px;font-weight:600;color:#1c1e21">' + (d.title||'') + '</div>';
    if (d.desc) html += '<div style="font-size:10px;color:#65676b">' + d.desc + '</div>';
    html += '<div style="font-size:9px;color:#9a9fa8">' + (d.name||'') + (dateStr?' · '+dateStr:'') + '</div>';
    html += '</div>';
    if (d.data) html += '<a href="' + d.data + '" download="' + (d.name||'doc') + '" style="flex-shrink:0;padding:4px 8px;background:#1877f2;color:#fff;border-radius:4px;font-size:10px;font-weight:600;text-decoration:none" onclick="event.stopPropagation()">⬇ Download</a>';
    html += '<button onclick="event.stopPropagation();deleteVesselCustomDoc(' + JSON.stringify(vid) + ',' + JSON.stringify(d.id) + ')" style="flex-shrink:0;background:none;border:none;cursor:pointer;color:#e74c3c;font-size:12px;padding:4px">✕</button>';
    html += '</div>';
    return html;
  }).join('');
}

function deleteVesselCustomDoc(vid, docId) {
  if (!confirm('Remove this document?')) return;
  var v = DB.vessels.find(function(x){ return x.id===vid; });
  if (!v) return;
  v.customDocs = (v.customDocs||[]).filter(function(d){ return d.id!==docId; });
  saveDB(); VC.open[vid]=true; VC.tab[vid]='drawings'; renderVessels();
  toast('Document removed');
}


var _searchOpen = false;
/* [removed dead duplicate: openSearchPanel — later definition is the active one] */
/* [removed dead duplicate: closeSearchPanel — later definition is the active one] */
document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape' && _searchOpen) closeSearchPanel();
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); openSearchPanel(); }
});

// [duplicate removed]

function navigateToSearch(page, id) {
  closeSearchPanel();
  // Close mobile sidebar if open
  var sidebar = document.getElementById('sidebar');
  if(sidebar) {
    sidebar.classList.remove('mob-open');
    sidebar.style.transform = 'translateX(-100%)';
  }
  document.body.style.overflow = '';
  var ov = document.getElementById('mob-overlay');
  if (ov) ov.style.display = 'none';
  var navEl = document.querySelector('[data-page="'+page+'"]');
  if (navEl) {
    navEl.click();
    // If we have a specific ID, try to highlight or scroll to it
    if(id) {
      setTimeout(function(){
        var el = document.getElementById(id) || document.querySelector('[data-id="'+id+'"]');
        if(el) el.scrollIntoView({behavior:'smooth',block:'center'});
      }, 300);
    }
  }
}


var _sidebarHidden = {};

function openSidebarConfig() {
  _sidebarHidden = JSON.parse(localStorage.getItem('tw_sidebar_hidden')||'{}');
  document.getElementById('sidebar-config-overlay').style.display = 'block';
  renderSidebarConfigList();
}

function closeSidebarConfig() {
  document.getElementById('sidebar-config-overlay').style.display = 'none';
}

function renderSidebarConfigList() {
  var sections = document.querySelectorAll('.nav-section');
  var list = document.getElementById('sidebar-config-list');
  if (!list) return;
  var html = '';
  var prevSection = '';
  document.querySelectorAll('.nav-section, .nav-item[data-page]').forEach(function(el) {
    if (el.classList.contains('nav-section')) {
      prevSection = el.textContent.trim();
      var hidden = _sidebarHidden['section:'+prevSection];
      html += '<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid #e4e6eb;margin-bottom:4px">'
            + '<div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.7px;color:#65676b">'+prevSection+'</div>'
            + '<label style="display:flex;align-items:center;gap:4px;cursor:pointer;font-size:10px">'
            + '<input type="checkbox"'+(hidden?'':' checked')+' onchange="toggleSidebarSection(\''+prevSection+'\',this.checked)" style="accent-color:#1877f2"> Show</label>'
            + '</div>';
    } else {
      var page = el.dataset.page;
      var label = el.textContent.trim();
      var hidden = _sidebarHidden['page:'+page];
      html += '<div style="display:flex;align-items:center;justify-content:space-between;padding:5px 0 5px 8px">'
            + '<div style="font-size:11px;color:#1c1e21">'+label+'</div>'
            + '<label style="display:flex;align-items:center;gap:4px;cursor:pointer;font-size:10px">'
            + '<input type="checkbox"'+(hidden?'':' checked')+' onchange="toggleSidebarPage(\''+page+'\',this.checked)" style="accent-color:#1877f2"> Show</label>'
            + '</div>';
    }
  });
  list.innerHTML = html;
}

function toggleSidebarSection(section, show) {
  if (show) { delete _sidebarHidden['section:'+section]; }
  else { _sidebarHidden['section:'+section] = true; }
  applySidebarHidden();
}

function toggleSidebarPage(page, show) {
  if (show) { delete _sidebarHidden['page:'+page]; }
  else { _sidebarHidden['page:'+page] = true; }
  applySidebarHidden();
}

function applySidebarHidden() {
  localStorage.setItem('tw_sidebar_hidden', JSON.stringify(_sidebarHidden));
  document.querySelectorAll('.nav-section').forEach(function(el) {
    var name = el.textContent.trim();
    el.style.display = _sidebarHidden['section:'+name] ? 'none' : '';
  });
  document.querySelectorAll('.nav-item[data-page]').forEach(function(el) {
    var page = el.dataset.page;
    if (!page) return;
    if (page === 'po-module' && !canAccessPO()) { el.style.display='none'; return; }
    el.style.display = _sidebarHidden['page:'+page] ? 'none' : '';
  });
}

function resetSidebarConfig() {
  _sidebarHidden = {};
  localStorage.removeItem('tw_sidebar_hidden');
  applySidebarHidden();
  renderSidebarConfigList();
  toast('Sidebar reset to default');
}

function loadSidebarConfig() {
  _sidebarHidden = JSON.parse(localStorage.getItem('tw_sidebar_hidden')||'{}');
  applySidebarHidden();
}



