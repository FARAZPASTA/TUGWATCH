/* v9.8: cloud data is merged only after this device's saved data has loaded (set true by loadDB) */
window.__twLocalReady = false;

/* CRITICAL EARLY RESET — runs synchronously before body renders */
window.onerror = function(msg, src, line, col, err) {
  // Ignore opaque cross-origin "Script error." with no location — these come from
  // external CDN scripts (e.g. Firebase SDK) failing to load offline / on file://.
  // They are not actionable and must not alarm the user.
  if ((!msg || /script error\.?/i.test(msg)) && (!line || line === 0) && !err) {
    console.warn('Ignored opaque cross-origin script error (likely offline CDN).');
    return true;
  }
  var div = document.getElementById('tw-global-error');
  if (!div) {
    div = document.createElement('div');
    div.id = 'tw-global-error';
    div.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99999;background:#dc2626;color:#fff;padding:10px 16px;font-family:monospace;font-size:11px;white-space:pre-wrap;max-height:50vh;overflow-y:auto;box-shadow:0 4px 20px rgba(0,0,0,.4)';
    document.body.appendChild(div);
  }
  /* 9.99.69: column + the first lines of the stack, so a screenshot says exactly where it failed; ✕ closes it */
  if (!div.__tw) { div.__tw = 1; div.title = 'Tap ✕ to close'; var x = document.createElement('span'); x.textContent = '✕'; x.style.cssText = 'position:sticky;top:0;float:right;font-size:18px;cursor:pointer;padding:0 4px'; x.onclick = function () { div.remove(); }; div.appendChild(x); }
  var stk = ''; try { stk = String((err && err.stack) || '').split('\n').slice(1, 4).map(function (l) { return '      ' + l.trim().replace(/https?:\/\/[^/]+\/js\//, ''); }).join('\n'); } catch (e) {}
  div.appendChild(document.createTextNode('❌ ' + msg + '\n   ' + String(src || '').replace(/https?:\/\/[^/]+\//, '') + ':' + line + ':' + (col || '') + (stk ? '\n' + stk : '') + '\n\n'));
  return false;
};
(function() {
  // Reset CU to null — no persisted session
  window.CU = null;
  // Force mobile sidebar hidden via inline style before CSS loads
  if (window.innerWidth <= 768) {
    document.documentElement.style.setProperty('--sb-display', 'none');
    document.addEventListener('DOMContentLoaded', function() {
      var sb = document.getElementById('sidebar');
      if (sb) {
        sb.style.cssText = 'position:fixed!important;left:0!important;top:0!important;width:82vw!important;max-width:300px!important;height:100vh!important;z-index:9000!important;transform:translateX(-100%)!important;transition:transform .28s cubic-bezier(.4,0,.2,1)!important;display:flex!important;flex-direction:column!important;overflow-x:hidden!important;overflow-y:auto!important;overscroll-behavior:contain;';   /* 9.99.45: the phone menu scrolls as one (was overflow:hidden) */
      }
      var main = document.getElementById('main');
      if (main) {
        main.style.cssText = 'flex:1!important;display:flex!important;flex-direction:column!important;overflow:hidden!important;min-width:0!important;width:100vw!important;margin-left:0!important;';
      }
    });
  }
  // When DOM is ready, ensure app is hidden and login is shown
  document.addEventListener('DOMContentLoaded', function() {
    var app = document.getElementById('app');
    var ls  = document.getElementById('login-screen');
    if (app) {
      app.style.display = 'none';
      app.style.removeProperty('display');
      app.style.display = 'none';
      app.classList.remove('tw-authenticated');
    }
    if (ls) {
      ls.style.display = 'flex';
      ls.style.opacity = '1';
      ls.style.visibility = 'visible';
    }
  }, true); // capture phase — fires before other DOMContentLoaded handlers
})();



// Load XLSX asynchronously — app works offline even if CDN unavailable
(function(){
  var s=document.createElement('script');
  s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
  s.async=true;
  s.onerror=function(){console.warn('TugWatch: XLSX library unavailable (offline mode). Excel export disabled.');};
  document.head.appendChild(s);
})();

// Cinematic 3D splash screen launch & transition controller (2.8s display time)
function replaySplash() {
  var sp = document.getElementById('splash-screen');
  if (!sp) return;
  sp.classList.remove('done');
  sp.style.display = 'flex';
  sp.style.visibility = 'visible';
  sp.style.opacity = '1';
  sp.style.transform = 'scale(1)';
  sp.style.filter = 'none';
  sp.style.pointerEvents = 'auto';
  setTimeout(function(){
    sp.style.opacity = '0';
    sp.style.transform = 'scale(1.06)';
    sp.style.filter = 'blur(6px)';
    sp.style.pointerEvents = 'none';
    setTimeout(function(){
      sp.classList.add('done');
      sp.style.display = 'none';
      sp.style.visibility = 'hidden';
    }, 700);
  }, 2800);
}
// Trigger splash on initial page load
setTimeout(replaySplash, 50);



/* ── UTILITIES ───────────────────────────────────────── */
var uid = () => '_' + Math.random().toString(36).slice(2,9);
var today = () => new Date().toISOString().split('T')[0];
var $ = id => document.getElementById(id);
var val = id => ($(id)||{}).value || '';
var v = id => val(id);
var num = id => parseFloat(val(id)) || 0;
var n = id => num(id);
var fmt = n  => Number(n||0).toLocaleString('en-IN');
var initials = n  => (n||'?').split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);

/* 9.99.2: dates and numbers are formatted with one shared formatter and remembered —
   building a new formatter for every cell made long lists slow */
var __twDF = null, __twDC = new Map();
function fmtDate(d) {
  if (!d) return '—';
  if (typeof d !== 'string') { try { d = String(d); } catch (e) { return '—'; } }
  var c = __twDC.get(d); if (c !== undefined) return c;
  var r;
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(d)) r = d;
  else {
    try { if (!__twDF) __twDF = new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }); var x = new Date(d + (d.includes('T') ? '' : 'T00:00:00')); r = isNaN(x) ? 'Invalid Date' : __twDF.format(x); }
    catch (e) { r = d; }
  }
  if (__twDC.size > 20000) __twDC.clear(); __twDC.set(d, r); return r;
}
(function () {
  try {
    var o = Number.prototype.toLocaleString, F = {};
    Number.prototype.toLocaleString = function (loc, opt) {
      if ((loc === 'en-IN' || loc === undefined) && (opt === undefined || (opt && typeof opt === 'object' && Object.keys(opt).length <= 2))) {
        var k = (loc || '') + '|' + (opt ? JSON.stringify(opt) : ''), f = F[k];
        if (!f) { try { f = F[k] = new Intl.NumberFormat(loc, opt); } catch (e) { return o.call(this, loc, opt); } }
        return f.format(this);
      }
      return o.call(this, loc, opt);
    };
  } catch (e) {}
})();

/* ══════════════════════════════════════════════════════════
   ADVANCED SMART MARITIME DATE INPUT & AUTO-JUMP (DD/MM/YYYY)
   Auto-jumps DD (02) -> MM (12) -> YYYY (2026) with calendar presets
   ══════════════════════════════════════════════════════════ */
function formatSmartDateInput(el, event) {
  if (!el) return;
  var val = el.value;
  var cursor = el.selectionStart;
  var clean = val.replace(/[^\d]/g, '');

  if (event && event.inputType === 'deleteContentBackward') {
    return;
  }

  // Auto-format and jump
  if (clean.length >= 2 && clean.length < 4) {
    var dd = clean.slice(0, 2);
    if (parseInt(dd, 10) > 31) dd = '31';
    if (parseInt(dd, 10) === 0) dd = '01';
    el.value = dd + '/' + clean.slice(2);
  } else if (clean.length >= 4) {
    var dd = clean.slice(0, 2);
    var mm = clean.slice(2, 4);
    var yyyy = clean.slice(4, 8);
    if (parseInt(dd, 10) > 31) dd = '31';
    if (parseInt(dd, 10) === 0) dd = '01';
    if (parseInt(mm, 10) > 12) mm = '12';
    if (parseInt(mm, 10) === 0) mm = '01';
    el.value = dd + '/' + mm + (yyyy ? '/' + yyyy : '');
  } else {
    el.value = clean;
  }
}

/* Quick Date Presets helper */
function setSmartDatePreset(inputId, offsetDays, offsetMonths, offsetYears) {
  var el = document.getElementById(inputId);
  if (!el) return;
  var d = new Date();
  if (offsetDays) d.setDate(d.getDate() + offsetDays);
  if (offsetMonths) d.setMonth(d.getMonth() + offsetMonths);
  if (offsetYears) d.setFullYear(d.getFullYear() + offsetYears);
  
  var dd = String(d.getDate()).padStart(2, '0');
  var mm = String(d.getMonth() + 1).padStart(2, '0');
  var yyyy = d.getFullYear();
  el.value = dd + '/' + mm + '/' + yyyy;
  if (el.oninput) el.oninput();
}

function parseSmartDate(str) {
  if (!str) return '';
  str = String(str).trim();
  var m1 = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m1) return m1[3] + '-' + m1[2].padStart(2, '0') + '-' + m1[1].padStart(2, '0');
  var m2 = str.match(/^(\d{2})(\d{2})(\d{2})$/);
  if (m2) {
    var y = parseInt(m2[3], 10) > 50 ? '19' + m2[3] : '20' + m2[3];
    return y + '-' + m2[2] + '-' + m2[1];
  }
  var m3 = str.match(/^(\d{2})(\d{2})(\d{4})$/);
  if (m3) return m3[3] + '-' + m3[2] + '-' + m3[1];
  return str;
}

function onVesselStatusChange(status, labelId, inputId) {
  var labelEl = document.getElementById(labelId);
  var inputEl = document.getElementById(inputId);
  var isNewbuilt = status && (status.toLowerCase().includes('newbuilt') || status.toLowerCase().includes('newbuilding'));
  if (labelEl) {
    labelEl.innerHTML = isNewbuilt ? 'Launching Date' : 'Last Dry Dock Date';
  }
  if (inputEl) {
    inputEl.placeholder = isNewbuilt ? 'e.g. 13/08/2026 or 130826' : 'e.g. 13/08/2026 or 130826';
  }
}
function daysLeft(d) {
  if (!d) return 9999;
  return Math.ceil((new Date(d + 'T00:00:00') - Date.now()) / 86400000);
}
function vname(id) { if (!id || id === 'shore') return 'Shore / General Stock'; return (DB.vessels.find(v=>v.id===id)||{name:'Unknown'}).name; }
function extClass(n) {
  const e = (n||'').split('.').pop().toUpperCase();
  if (e==='PDF') return 'fext-pdf';
  if (e==='DWG'||e==='DXF') return 'fext-dwg';
  if (['JPG','JPEG','PNG','GIF','WEBP'].includes(e)) return 'fext-img';
  return 'fext-oth';
}
function extLabel(n) { return (n||'').split('.').pop().toUpperCase(); }

function chipExpiry(d) {
  if (!d) return '<span class="chip chip-muted">—</span>';
  const days = daysLeft(d);
  if (days < 0)   return `<span class="chip chip-err">Expired</span>`;
  if (days <= 30)  return `<span class="chip chip-err">${days}d left</span>`;
  if (days <= 90)  return `<span class="chip chip-warn">${days}d left</span>`;
  return `<span class="chip chip-ok">Valid</span>`;
}
function chipStatus(s) {
  const m = {Completed:'chip-ok',Scheduled:'chip-accent',Open:'chip-err',Resolved:'chip-ok','In Progress':'chip-warn',Fulfilled:'chip-ok',Rejected:'chip-err',Pending:'chip-warn'};
  return `<span class="chip ${m[s]||'chip-muted'}">${s}</span>`;
}
function chipSev(s) {
  const m = {Low:'chip-ok',Medium:'chip-warn',High:'chip-err',Critical:'chip-err'};
  return `<span class="chip ${m[s]||'chip-muted'}">${s}</span>`;
}

/* ══════════════════════════════════════════════════════════
   UNIVERSAL IN-APP DOCUMENT VIEWER & DIRECT SHARE
   ══════════════════════════════════════════════════════════ */
window._currentPreviewDoc = null;
function viewDocumentInline(url, title, type) {
  if (!url) { toast('No document file attached', 'var(--warn)'); return; }
  window._currentPreviewDoc = { url: url, title: title || 'Document', type: type || '' };
  var tEl = $('dv-title');
  var sEl = $('dv-sub');
  var dBtn = $('dv-download-btn');
  var cEl = $('dv-container');
  
  if (tEl) tEl.textContent = title || 'Document Preview';
  if (sEl) sEl.textContent = url.startsWith('data:') ? 'Uploaded Cloud Document' : (url.length > 60 ? url.slice(0, 60) + '...' : url);
  if (dBtn) { dBtn.href = url; dBtn.setAttribute('download', (title||'document').replace(/[^a-zA-Z0-9_-]/g,'_')); }

  if (!cEl) return;
  cEl.innerHTML = '<div style="color:var(--t3);font-size:12px">Loading preview...</div>';

  var isImg = url.startsWith('data:image/') || /\.(png|jpe?g|webp|gif|svg)$/i.test(url);
  var isPdf = url.startsWith('data:application/pdf') || /\.pdf$/i.test(url);

  if (isImg) {
    cEl.innerHTML = '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;overflow:auto;padding:10px">'
      + '<img src="' + url + '" style="max-width:100%;max-height:100%;object-fit:contain;box-shadow:0 4px 12px rgba(0,0,0,0.15);border-radius:4px" alt="Preview"/></div>';
  } else if (isPdf) {
    cEl.innerHTML = '<iframe src="' + url + '#toolbar=1&navpanes=0" style="width:100%;height:100%;border:none" title="PDF Preview"></iframe>';
  } else {
    cEl.innerHTML = '<div style="text-align:center;padding:24px"><div style="font-size:32px;margin-bottom:10px">📄</div>'
      + '<div style="font-size:13px;font-weight:600;margin-bottom:6px">' + esc(title || 'Document File') + '</div>'
      + '<div style="font-size:11px;color:var(--t3);margin-bottom:14px">This file format is best viewed by opening or downloading directly.</div>'
      + '<a href="' + url + '" target="_blank" class="btn btn-primary" style="margin-right:8px">Open in New Tab ↗</a>'
      + '<a href="' + url + '" download class="btn btn-outline">Download File ⬇️</a></div>';
  }

  _doOpenModal('m-doc-viewer');
}

function shareDocCurrentWA() {
  if (!window._currentPreviewDoc) return;
  var doc = window._currentPreviewDoc;
  var text = '📄 *Document*: ' + (doc.title || 'Document') + '\n🔗 ' + (doc.url.startsWith('data:') ? '[Attached Cloud File]' : doc.url);
  var waUrl = 'https://api.whatsapp.com/send?text=' + encodeURIComponent(text);
  window.open(waUrl, '_blank');
}
/* ══════════════════════════════════════════════════════════
   IRCLASS / CLASSIFICATION SOCIETY ±3-MONTH SURVEY WINDOW ENGINE
   Window opens: Anniversary - 90 days
   Anniversary / Expiry: Date
   Window closes: Anniversary + 90 days
   ══════════════════════════════════════════════════════════ */
function getIRClassSurveyWindow(expDateStr) {
  if (!expDateStr) return { status: 'none', label: '—', chip: '<span class="chip chip-muted">—</span>' };
  var exp = new Date(expDateStr + 'T00:00:00');
  var now = new Date();
  var diffDays = Math.ceil((exp - now) / 86400000);

  var winOpenDate = new Date(exp); winOpenDate.setDate(winOpenDate.getDate() - 90);
  var winCloseDate = new Date(exp); winCloseDate.setDate(winCloseDate.getDate() + 90);

  if (diffDays > 90) {
    return {
      status: 'valid',
      diffDays: diffDays,
      windowOpen: fmtDate(winOpenDate.toISOString().split('T')[0]),
      windowClose: fmtDate(winCloseDate.toISOString().split('T')[0]),
      chip: '<span class="chip chip-ok" title="Survey Window opens ' + fmtDate(winOpenDate.toISOString().split('T')[0]) + '">Valid (' + diffDays + 'd)</span>'
    };
  } else if (diffDays >= 0) {
    return {
      status: 'window_open',
      diffDays: diffDays,
      windowOpen: fmtDate(winOpenDate.toISOString().split('T')[0]),
      windowClose: fmtDate(winCloseDate.toISOString().split('T')[0]),
      chip: '<span class="chip chip-warn" style="background:#fef3c7;color:#b45309;font-weight:700;border:1px solid #f59e0b" title="IRClass Survey Window OPEN until ' + fmtDate(winCloseDate.toISOString().split('T')[0]) + '">🟢 Survey Window OPEN (' + diffDays + 'd to Anniv)</span>'
    };
  } else if (diffDays >= -90) {
    var graceDaysLeft = 90 + diffDays;
    return {
      status: 'grace_period',
      diffDays: diffDays,
      graceDaysLeft: graceDaysLeft,
      windowClose: fmtDate(winCloseDate.toISOString().split('T')[0]),
      chip: '<span class="chip chip-err" style="background:#fee2e2;color:#b91c1c;font-weight:700;border:1px solid #ef4444" title="In +3mo grace window. Survey MUST complete before ' + fmtDate(winCloseDate.toISOString().split('T')[0]) + '">🟡 Grace Window (' + graceDaysLeft + 'd left)</span>'
    };
  } else {
    return {
      status: 'expired',
      diffDays: diffDays,
      chip: '<span class="chip chip-err" style="background:#7f1d1d;color:#fff;font-weight:700">🔴 Survey Overdue / Suspended</span>'
    };
  }
}

function formatFiFiPump(el) {
  if (!el || !el.value) return;
  var v = el.value.trim();
  if (/^\d+(\.\d+)?$/.test(v)) {
    el.value = v + ' m³/hr';
  } else if (!/m[³3]\/hr/i.test(v) && /^\d+/.test(v)) {
    el.value = v.replace(/[^\d.]/g, '') + ' m³/hr';
  }
}

function formatUSD(el) {
  if (!el || !el.value) return;
  var v = el.value.trim().replace(/[^\d.]/g, '');
  if (v && !isNaN(v)) {
    el.value = '$' + parseFloat(v).toLocaleString('en-US');
  }
}

/* ══════════════════════════════════════════════════════════
   DIRECT SHARE SUITE (WHATSAPP WEB/APP & EMAIL)
   ══════════════════════════════════════════════════════════ */
/* [removed dead duplicate: shareViaWhatsApp — later definition is the active one] */

function shareViaEmail(subject, body, link) {
  var fullBody = body + '\n\n' + (link ? 'Document Link: ' + link + '\n\n' : '');
  var mailUrl = 'mailto:?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(fullBody);
  window.location.href = mailUrl;
}

/* ══════════════════════════════════════════════════════════
   VESSEL STATUTORY & DOCUMENT EXPIRIES EXCEL EXPORT
   ══════════════════════════════════════════════════════════ */
function exportVesselDocsExpiryExcel() {
  if (typeof XLSX === 'undefined') { toast('Excel library loading...', 'var(--warn)'); return; }
  var rows = [];
  rows.push(['TugWatch Fleet Management — Vessel Documents & Statutory Expiry Master']);
  rows.push(['Generated On: ' + new Date().toLocaleString('en-IN')]);
  rows.push([]);
  rows.push(['Vessel Name', 'Category', 'Certificate / Document Name', 'Issuing Authority / Society', 'Issue Date', 'Expiry Date / Anniversary', 'Days Remaining', 'Survey Window Status', 'Document Attached']);

  (DB.vessels || []).forEach(function(v) {
    var md = v.mandatoryDocs || {};
    // Registry
    rows.push([v.name, v.type||'Tug', 'Certificate of Registry', v.regAuth || 'MMD', fmtDate(v.regIssue), 'Permanent', '—', 'Valid (Permanent)', (md.reg && md.reg.file) || v.regFile ? 'Yes' : 'No']);
    
    // Class / Survey
    var sExp = (md.survey && md.survey.expiry) || v.survExpiry;
    var sWin = getIRClassSurveyWindow(sExp);
    rows.push([v.name, v.type||'Tug', 'Certificate of Survey / Class', v.survAuth || 'IRS', fmtDate((md.survey && md.survey.issue) || v.survIssue), fmtDate(sExp), daysLeft(sExp), sWin.status, (md.survey && md.survey.file) || v.survFile ? 'Yes' : 'No']);

    // H&M Insurance
    var hmExp = (md.insurance && md.insurance.expiry) || v.insexp;
    rows.push([v.name, v.type||'Tug', 'Hull & Machinery Insurance (H&M)', v.hmInsurer || 'National Insurance', fmtDate((md.insurance && md.insurance.issue) || v.insIssue), fmtDate(hmExp), daysLeft(hmExp), daysLeft(hmExp) < 0 ? 'Expired' : 'Valid', (md.insurance && md.insurance.file) || v.insFile ? 'Yes' : 'No']);

    // P&I Insurance
    var piExp = (md.pi && md.pi.expiry) || v.piExpiry;
    rows.push([v.name, v.type||'Tug', 'P&I Insurance (' + (v.piSumUsd || '$5,000,000') + ')', v.piClub || 'The India Club', fmtDate((md.pi && md.pi.issue) || v.piIssue), fmtDate(piExp), daysLeft(piExp), daysLeft(piExp) < 0 ? 'Expired' : 'Valid', (md.pi && md.pi.file) || v.piFile ? 'Yes' : 'No']);

    // Fire Extinguisher
    var fExp = (md.fire && md.fire.expiry) || v.fireExpiry;
    rows.push([v.name, v.type||'Tug', 'Fire Extinguisher Certificate', v.fireAuth || 'Approved Agency', fmtDate((md.fire && md.fire.issue) || v.fireIssue), fmtDate(fExp), daysLeft(fExp), daysLeft(fExp) < 0 ? 'Expired' : 'Valid', (md.fire && md.fire.file) || v.fireFile ? 'Yes' : 'No']);

    // General certs
    (DB.certs || []).filter(function(c){ return c.vessel === v.id; }).forEach(function(c) {
      rows.push([v.name, v.type||'Tug', c.name, c.auth || '—', fmtDate(c.issue), fmtDate(c.expiry), daysLeft(c.expiry), daysLeft(c.expiry) < 0 ? 'Expired' : 'Valid', c.file ? 'Yes' : 'No']);
    });
  });

  var ws = XLSX.utils.aoa_to_sheet(rows);
  var wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Vessel Expiries');
  XLSX.writeFile(wb, 'TugWatch_Fleet_Document_Expiries_' + today() + '.xlsx');
  toast('Vessel Document Expiries Excel downloaded ✓', 'var(--ok)');
}

function chipUrg(s) {
  const m = {Normal:'chip-muted',Urgent:'chip-warn',Critical:'chip-err'};
  return `<span class="chip ${m[s]||'chip-muted'}">${s}</span>`;
}

function toast(msg, color, icon) {
  // Route through smartToast for queue, haptics, and icon support
  if (typeof smartToast === 'function') {
    smartToast(msg, color, icon);
    return;
  }
  // Fallback if smartToast not yet defined
  const t = $('toast'); if (!t) return;
  var tm=$('toast-msg'); if(tm) tm.innerHTML = (icon ? '<span style="margin-right:6px">' + icon + '</span>' : '') + msg;
  var td=t.querySelector('.toast-dot');
  var c = color || 'var(--ok)';
  if(td) td.style.background = c;
  t.style.borderLeft = '3px solid ' + c;
  t.classList.add('on');
  clearTimeout(t._tt);
  t._tt = setTimeout(function(){ t.classList.remove('on'); t.style.borderLeft = ''; }, c.indexOf('err') >= 0 ? 4500 : 2800);
}

/* ── uiAlert — used by all save/validate functions ─────────────
   Shows a toast error. Falls back to alert() if toast not ready. */
function uiAlert(msg, title, icon) {
  // Show as a visible, blocking alert — not a toast that disappears
  var prefix = (icon ? icon + ' ' : '⚠ ') + (title ? title + ': ' : '');
  alert(prefix + msg);
}


function audit(msg, color) {
  DB.log = DB.log || [];
  DB.activityLog = DB.activityLog || [];
  
  var entry = {
    id: uid(),
    msg: String(msg || ''),
    color: color || 'var(--accent)',
    by: CU ? (CU.name || CU.username) : 'System',
    role: CU ? (CU.role || 'system') : 'system',
    ts: new Date().toLocaleString('en-IN'),
    timestamp: Date.now()
  };

  DB.log.unshift(entry);
  DB.activityLog.unshift(entry);

  if (DB.log.length > 500) DB.log.pop();
  if (DB.activityLog.length > 500) DB.activityLog.pop();

  saveDB();

  // Live update the screen if currently on the activity page
  try {
    var activePage = document.querySelector('.page.on');
    if (activePage && (activePage.id === 'p-activity' || activePage.id === 'p-actlog')) {
      if (typeof renderActivity === 'function') renderActivity();
      if (typeof renderActLog === 'function') renderActLog();
    }
  } catch(e){}
}

/* ══════════════════════════════════════════════════════════════
   CHANGE HISTORY — field-level audit trail for critical records
   recordChange logs old->new value with who/when.
   diffRecord compares before/after objects and logs each change.
══════════════════════════════════════════════════════════════ */
function recordChange(entity, recId, label, field, oldVal, newVal) {
  if (String(oldVal==null?'':oldVal) === String(newVal==null?'':newVal)) return; // no change
  DB.changeLog = DB.changeLog || [];
  DB.changeLog.unshift({
    id: uid(), entity: entity, recId: recId, label: label||'', field: field,
    oldVal: (oldVal==null?'':String(oldVal)), newVal: (newVal==null?'':String(newVal)),
    by: CU?CU.name:'System', ts: new Date().toLocaleString('en-IN')
  });
  if (DB.changeLog.length > 1000) DB.changeLog.pop();
}
/* Compare two versions of a record across given fields and log differences */
function diffRecord(entity, recId, label, before, after, fields) {
  if (!before || !after) return;
  fields.forEach(function(f){ recordChange(entity, recId, label, f, before[f], after[f]); });
}
/* History for one record */
function recordChangeHistory(entity, recId) {
  return (DB.changeLog||[]).filter(function(c){ return c.entity===entity && c.recId===recId; });
}
function showChangeHistory(entity, recId, title) {
  var hist = recordChangeHistory(entity, recId);
  var rows = hist.map(function(c){
    return '<tr><td style="font-size:9px;color:var(--t3)">'+c.ts+'</td>'
      + '<td style="font-size:10px;font-weight:600">'+c.field+'</td>'
      + '<td style="font-size:10px;color:var(--err)">'+(c.oldVal||'—')+'</td>'
      + '<td style="font-size:10px;color:var(--ok)">'+(c.newVal||'—')+'</td>'
      + '<td style="font-size:9px;color:var(--t3)">'+c.by+'</td></tr>';
  }).join('');
  var m = document.createElement('div'); m.className='overlay on';
  m.innerHTML = '<div class="modal modal-wide" style="max-width:600px;max-height:88vh;overflow-y:auto">'
    + '<div class="modal-hdr"><div class="modal-title">📜 Change History — '+(title||entity)+'</div>'
    + '<button class="modal-close" onclick="this.closest(\'.overlay\').remove()">✕</button></div>'
    + '<table style="width:100%;font-size:11px"><thead><tr><th>When</th><th>Field</th><th>From</th><th>To</th><th>By</th></tr></thead><tbody>'
    + (rows||'<tr><td colspan=5 class=empty>No changes recorded for this record.</td></tr>')+'</tbody></table></div>';
  document.body.appendChild(m);
}


/* ══════════════════════════════════════════════════════════════
   REPORTING / EXPORT LAYER — shareable Excel reports
══════════════════════════════════════════════════════════════ */
function _xlsxOut(wb, fname) {
  if (!window.XLSX) { uiAlert('Excel library not loaded (needs internet first load).'); return; }
  XLSX.writeFile(wb, fname);
  toast('Report exported: ' + fname);
}
/* Vendor spend report */
function twExportDrydockXL() { exportExcel('drydock'); }
function reportVendorSpend() {
  var rows = [['Vendor','Category','Orders','Total Spend (₹)','Items Supplied','Avg Delivery (days)','Last Order']];
  (DB.vendors||[]).forEach(function(v){
    var st = (typeof vendorStats==='function') ? vendorStats(v.name) : {orders:0,totalSpend:0,items:0,avgDeliveryDays:null,lastOrder:null};
    if (st.orders>0) rows.push([v.name, v.cat||'', st.orders, st.totalSpend, st.items, st.avgDeliveryDays==null?'':st.avgDeliveryDays, st.lastOrder||'']);
  });
  if (rows.length===1) { uiAlert('No vendor purchase history to report.'); return; }
  var wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Vendor Spend');
  _xlsxOut(wb, 'TugWatch_VendorSpend_'+today()+'.xlsx');
}
/* Stock valuation report */
function reportStockValuation() {
  var rows = [['Item','Part No.','Category','Vessel','Qty','Unit','Unit Cost (₹)','Value (₹)','Status','Supplier']];
  (DB.spares||[]).forEach(function(s){
    rows.push([s.name, s.partno||'', s.cat||'', vname(s.vessel), Number(s.qty)||0, s.unit||'', Number(s.cost)||0, (Number(s.qty)||0)*(Number(s.cost)||0), s.status||'', s.supplier||'']);
  });
  rows.push(['','','','','','','TOTAL', stockValuation(),'','']);
  var wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Stock Valuation');
  _xlsxOut(wb, 'TugWatch_StockValuation_'+today()+'.xlsx');
}
/* Inter-company settlement report */
function reportInterCompany() {
  var stmt = (typeof interCompanyStatement==='function') ? interCompanyStatement() : [];
  if (!stmt.length) { uiAlert('No inter-company transfers to report.'); return; }
  var rows = [['Company','Issued (count)','Issued Value (₹)','Received (count)','Received Value (₹)','Net Balance (₹)','Net Position']];
  stmt.forEach(function(b){ rows.push([b.company,b.issuedCount,b.issuedVal,b.receivedCount,b.receivedVal,b.net, b.net>0?'Owed to us':b.net<0?'We owe':'Settled']); });
  var wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Inter-Company');
  _xlsxOut(wb, 'TugWatch_InterCompany_'+today()+'.xlsx');
}
/* Financial summary report (per-vessel P&L) */
function reportFinancials() {
  var ym = (document.getElementById('rep-month')||{}).value || '';
  var R = financialRollup(ym);
  var rows = [['Vessel','Revenue (₹)','Payroll','Fuel/Bunker','Procurement','Port Dues','Other Exp','Total Cost','Profit (₹)']];
  R.rows.forEach(function(r){ rows.push([vname(r.vessel), r.revenue, r.payroll, r.bunker, r.procurement, r.portDues, r.expenses, r.totalCost, r.profit]); });
  var t=R.totals;
  rows.push(['TOTAL', t.revenue, t.payroll, t.bunker, t.procurement, t.portDues, t.expenses, t.totalCost, t.profit]);
  var wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), (ym||'AllTime'));
  _xlsxOut(wb, 'TugWatch_Financials_'+(ym||'AllTime')+'.xlsx');
}
/* Consumption per vessel (from stock movements) */
function reportConsumption() {
  var rows = [['Date','Item','Qty','Type','Vessel','Reference','By']];
  (DB.stockMoves||[]).filter(function(m){return m.type==='Consumption';}).forEach(function(m){
    rows.push([m.date, m.item, m.qty, m.type, vname(m.vessel), m.ref||'', m.by||'']);
  });
  if (rows.length===1) { uiAlert('No consumption movements recorded.'); return; }
  var wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Consumption');
  _xlsxOut(wb, 'TugWatch_Consumption_'+today()+'.xlsx');
}
function renderReports() {
  var host = document.getElementById('reports-content');
  if (!host) return;
  var cards = [
    {t:'Daily Operations Report (DOR)', d:'Full day logs, engine hours, HSD soundings, voyages & crew on duty', fn:'exportDORExcel', icon:'📋'},
    {t:'Crew Sign-On / Roster Sheet', d:'IMO standard crew list with CDC, INDOS, Passport & Medical dates', fn:'exportCrewRegisterExcel', icon:'👥'},
    {t:'Monthly Bunker & Fuel Log', d:'Fuel received, supplier reconciliation, consumption & efficiency rates', fn:'exportBunkerMonthlyXLSX', icon:'⛽'},
    {t:'Drydock & Statutory Maintenance', d:'Full timeline of dockings, special surveys, shipyard costs & overhauls', fn:'twExportDrydockXL', icon:'⚓'},
    {t:'Vendor Spend Report', d:'Spend, orders, delivery performance per vendor', fn:'reportVendorSpend', icon:'🏷'},
    {t:'Stock Valuation', d:'Every item, quantity × cost, fleet total', fn:'reportStockValuation', icon:'📦'},
    {t:'Inter-Company Settlement', d:'Material issued/received between group companies', fn:'reportInterCompany', icon:'🔄'},
    {t:'Financial P&L', d:'Revenue vs cost per vessel (pick month below)', fn:'reportFinancials', icon:'💰'},
    {t:'Master Database Backup', d:'Instant full JSON snapshot of all fleet data, logs, and settings for archive', fn:'exportFullDatabaseBackup', icon:'💾'}
  ];
  host.innerHTML = '<div style="margin-bottom:12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">'
    + '<label style="font-size:11px;color:var(--t3)">Financial month:</label><input type="month" class="fi" id="rep-month" style="width:auto"/>'
    + '<span style="font-size:10px;color:var(--t3)">(blank = all-time)</span>'
    + '<div style="margin-left:auto;display:flex;gap:8px;align-items:center">'
      + '<button class="btn btn-accent btn-sm" onclick="exportFullDatabaseBackup()">💾 Backup Full Database (JSON)</button>'
      + '<label class="btn btn-outline btn-sm" style="cursor:pointer;margin:0">📥 Restore Backup<input type="file" accept=".json" style="display:none" onchange="restoreFullDatabaseBackup(this)"/></label>'
    + '</div>'
    + '</div>'
    + '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px">'
    + cards.map(function(c){
        var clickFn = typeof c.fn === 'function' ? '(' + c.fn.toString() + ')()' : c.fn + '()';
        return '<div class="data-card" style="padding:16px"><div style="font-size:22px;margin-bottom:6px">'+c.icon+'</div>'
          + '<div style="font-size:13px;font-weight:700;color:var(--t1)">'+c.t+'</div>'
          + '<div style="font-size:10px;color:var(--t3);margin:4px 0 10px">'+c.d+'</div>'
          + '<button class="btn btn-primary btn-sm" style="width:100%" onclick="'+clickFn+'">⬇ Export Excel</button></div>';
      }).join('')
    + '</div>';
}

function clearFields(ids) { ids.forEach(id=>{ const el=$(id); if(el) el.value=''; }); }

/* ══════════════════════════════════════════════════════════════
   MASTER & ADMIN EXCLUSIVE DELETIONS & APPROVAL ENGINE
   ══════════════════════════════════════════════════════════════ */

function isMasterOrAdmin() {
  if (!CU) return false;
  if (CU.role === 'master' || CU.role === 'admin' || CU.role === 'superadmin') return true;
  if ((CU.username || '').toUpperCase() === (DB.masterUsername || 'FARAZ').toUpperCase()) return true;
  return false;
}
window.isMasterOrAdmin = isMasterOrAdmin;

var _pendingDeletionContext = null;

function openDeletionRequestModal(ctx) {
  _pendingDeletionContext = ctx;
  var modal = document.getElementById('m-deletion-request');
  if (!modal) return;
  
  var targetTypeEl = document.getElementById('del-req-target-type');
  var targetTitleEl = document.getElementById('del-req-target-title');
  var targetSubEl = document.getElementById('del-req-target-sub');
  var reasonInput = document.getElementById('del-req-reason');
  
  var colName = ctx.col || 'record';
  if (targetTypeEl) targetTypeEl.textContent = colName.toUpperCase() + ' DELETION REQUEST';
  if (targetTitleEl) targetTitleEl.textContent = ctx.title || 'Selected Record';
  if (targetSubEl) targetSubEl.textContent = (ctx.vesselName ? ('Vessel: ' + ctx.vesselName + ' · ') : '') + 'Requester: ' + (CU ? (CU.name + ' (@' + CU.username + ')') : 'Staff');
  if (reasonInput) {
    reasonInput.value = '';
    setTimeout(function(){ reasonInput.focus(); }, 150);
  }
  
  openModal('m-deletion-request');
}
window.openDeletionRequestModal = openDeletionRequestModal;

function submitStaffDeletionRequest() {
  if (!_pendingDeletionContext) {
    closeModal('m-deletion-request');
    return;
  }
  var reasonInput = document.getElementById('del-req-reason');
  var reason = reasonInput ? reasonInput.value.trim() : '';
  if (!reason) {
    toast('Please enter a reason/justification for deletion', 'var(--warn)');
    if (reasonInput) reasonInput.focus();
    return;
  }

  DB.deletionRequests = twCleanList(DB.deletionRequests);
  var ctx = _pendingDeletionContext;
  var reqId = 'delreq_' + uid();
  
  var newReq = {
    id: reqId,
    col: ctx.col || 'records',
    itemId: (ctx.item ? ctx.item.id : null) || null,
    itemIndex: (typeof ctx.idx === 'number' ? ctx.idx : null),
    itemTitle: ctx.title || 'Record',
    vesselName: ctx.vesselName || (ctx.item && ctx.item.vessel ? vname(ctx.item.vessel) : '—'),
    itemSnapshot: ctx.item ? JSON.parse(JSON.stringify(ctx.item)) : null,
    requestedBy: CU ? CU.name : 'Staff User',
    requesterUsername: CU ? CU.username : 'staff',
    requesterRole: CU ? CU.role : 'staff',
    requestedAt: new Date().toISOString(),
    reason: reason,
    status: 'pending'
  };

  DB.deletionRequests.unshift(newReq);
  saveDB();
  
  if (typeof syncCollectionToCloud === 'function') {
    syncCollectionToCloud('deletionRequests');
  }

  closeModal('m-deletion-request');
  _pendingDeletionContext = null;
  updateTrashBadge();
  audit('Submitted deletion approval request for "' + newReq.itemTitle + '" (' + reason + ')', 'var(--warn)');
  toast('Deletion request submitted to Fleet Administrator for approval ✓', 'var(--ok)');
}
window.submitStaffDeletionRequest = submitStaffDeletionRequest;

function recordToRecentDeletes(col, item, title, vesselName) {
  if (!item) return;
  DB.recentDeletions = twCleanList(DB.recentDeletions);
  
  var recordTitle = title || item.name || item.title || item.item || item.desc || (col + ' Record');
  var vName = vesselName || (item.vessel ? vname(item.vessel) : '') || 'Fleet / Global';
  
  var trashEntry = {
    trashId: 'tr_' + uid(),
    col: col,
    title: recordTitle,
    vesselName: vName,
    item: JSON.parse(JSON.stringify(item)),
    deletedAt: new Date().toISOString(),
    deletedBy: (CU ? CU.name + ' (' + CU.role + ')' : 'Admin'),
    canRestore: true
  };

  // Keep last 150 deleted items
  DB.recentDeletions.unshift(trashEntry);
  if (DB.recentDeletions.length > 150) {
    DB.recentDeletions = DB.recentDeletions.slice(0, 150);
  }

  saveDB();
  if (typeof syncCollectionToCloud === 'function') {
    syncCollectionToCloud('recentDeletions');
  }
  updateTrashBadge();
}
window.recordToRecentDeletes = recordToRecentDeletes;

function updateTrashBadge() {
  var trashCount = twCleanList(DB.recentDeletions).length;
  var pendingReqs = twCleanList(DB.deletionRequests).filter(function(r){ return r && r.status === 'pending'; }).length;
  
  var b = document.getElementById('nb-trash');
  if (b) {
    var totalBadge = isMasterOrAdmin() ? (pendingReqs > 0 ? (pendingReqs + ' req') : (trashCount > 0 ? trashCount : '')) : (trashCount > 0 ? trashCount : '');
    b.textContent = totalBadge;
    b.style.display = totalBadge ? 'inline-block' : 'none';
  }

  var pendChip = document.getElementById('trash-pending-badge');
  if (pendChip) {
    pendChip.textContent = pendingReqs + ' Pending Request' + (pendingReqs === 1 ? '' : 's');
    pendChip.style.display = pendingReqs > 0 ? 'inline-flex' : 'none';
  }

  var tabReqCount = document.getElementById('trash-tab-requests-count');
  if (tabReqCount) tabReqCount.textContent = pendingReqs;

  var tabVaultCount = document.getElementById('trash-tab-vault-count');
  if (tabVaultCount) tabVaultCount.textContent = trashCount;
}
window.updateTrashBadge = updateTrashBadge;

function switchTrashTab(tab) {
  window._activeTrashTab = tab;
  var isReq = tab === 'requests';
  
  var btnReq = document.getElementById('tab-btn-del-requests');
  var btnVault = document.getElementById('tab-btn-del-vault');
  var viewReq = document.getElementById('trash-view-requests');
  var viewVault = document.getElementById('trash-view-vault');

  if (btnReq) btnReq.classList.toggle('on', isReq);
  if (btnVault) btnVault.classList.toggle('on', !isReq);
  if (viewReq) viewReq.style.display = isReq ? 'block' : 'none';
  if (viewVault) viewVault.style.display = isReq ? 'none' : 'block';

  if (isReq) renderDeletionRequests();
  else renderTrashVault();
}
window.switchTrashTab = switchTrashTab;

/* Firebase can hand lists back as objects ({"0":..,"3":..}) and with empty slots: always work on a clean list */
function twCleanList(x) { return (Array.isArray(x) ? x : (x && typeof x === 'object' ? Object.keys(x).map(function (k) { return x[k]; }) : [])).filter(function (e) { return e && typeof e === 'object'; }); }
window.twCleanList = twCleanList;

function renderTrashHub() {
  updateTrashBadge();
  var curTab = window._activeTrashTab || 'requests';
  switchTrashTab(curTab);
}
window.renderTrashHub = renderTrashHub;
window.renderTrash = renderTrashHub;

function renderDeletionRequests(filterStatus) {
  var grid = document.getElementById('delreq-list-container');
  if (!grid) return;

  var allReqs = DB.deletionRequests = twCleanList(DB.deletionRequests);
  updateTrashBadge();

  var curFilter = filterStatus || window._delReqFilter || 'all';
  window._delReqFilter = curFilter;

  document.querySelectorAll('.delreq-filter-btn').forEach(function(btn) {
    btn.classList.toggle('on', btn.getAttribute('data-filter') === curFilter);
  });

  var list = allReqs;
  if (curFilter !== 'all') {
    list = list.filter(function(x){ return x && x.status === curFilter; });
  }

  var searchQ = (val('delreq-search-input') || '').trim().toLowerCase();
  if (searchQ) {
    list = list.filter(function(x) {
      return (x.itemTitle || '').toLowerCase().includes(searchQ) ||
             (x.vesselName || '').toLowerCase().includes(searchQ) ||
             (x.requestedBy || '').toLowerCase().includes(searchQ) ||
             (x.requesterUsername || '').toLowerCase().includes(searchQ) ||
             (x.reason || '').toLowerCase().includes(searchQ);
    });
  }

  if (!list.length) {
    grid.innerHTML = '<div class="empty" style="padding:40px;text-align:center">' +
      '<div style="font-size:36px;margin-bottom:10px">📋</div>' +
      '<strong>No Deletion Requests Found</strong>' +
      '<p style="font-size:12px;color:var(--t3);max-width:440px;margin:6px auto 0">Staff members submit requests here whenever an item needs deletion. Master &amp; Fleet Admins can review, approve, or reject requests with full audit history.</p>' +
    '</div>';
    return;
  }

  var tableHtml = '<div class="data-card" style="padding:0;overflow:hidden"><table>' +
    '<thead><tr>' +
      '<th>Status</th>' +
      '<th>Target Record</th>' +
      '<th>Vessel / Module</th>' +
      '<th>Requested By</th>' +
      '<th>Reason / Justification</th>' +
      '<th>Date &amp; Time</th>' +
      '<th style="text-align:right">Admin Actions</th>' +
    '</tr></thead><tbody>' +
    list.map(function(r) {
      var reqDate = r.requestedAt ? new Date(r.requestedAt).toLocaleString('en-IN') : '—';
      var statusChip = '<span class="chip chip-warn">⏳ Pending</span>';
      if (r.status === 'approved') statusChip = '<span class="chip chip-ok">✅ Approved</span>';
      else if (r.status === 'rejected') statusChip = '<span class="chip chip-err">❌ Rejected</span>';

      var actions = '—';
      if (r.status === 'pending') {
        if (isMasterOrAdmin()) {
          actions = '<div style="display:flex;gap:6px;justify-content:flex-end">' +
            '<button class="btn btn-ok btn-sm" onclick="approveDeletionRequest(\'' + r.id + '\')" style="font-weight:700">✅ Approve &amp; Delete</button>' +
            '<button class="btn btn-danger btn-sm" onclick="rejectDeletionRequest(\'' + r.id + '\')">❌ Reject</button>' +
          '</div>';
        } else {
          actions = '<span style="font-size:10.5px;color:var(--t3)">Awaiting Admin Review</span>';
        }
      } else {
        actions = '<span style="font-size:10px;color:var(--t3)">' + esc(r.reviewedBy || 'Admin') + '</span>';
      }

      return '<tr>' +
        '<td style="white-space:nowrap">' + statusChip + '</td>' +
        '<td><strong>' + esc(r.itemTitle) + '</strong></td>' +
        '<td><span style="font-size:11px;color:var(--t2)">' + esc(r.vesselName) + ' <span style="color:var(--t3)">(' + esc(r.col) + ')</span></span></td>' +
        '<td><span style="font-size:11.5px;font-weight:600">' + esc(r.requestedBy) + '</span><div style="font-size:9.5px;color:var(--t3)">@' + esc(r.requesterUsername) + ' · ' + esc(r.requesterRole) + '</div></td>' +
        '<td style="font-size:11px;max-width:220px;color:var(--t1)"><em>"' + esc(r.reason) + '"</em>' + (r.reviewRemarks ? ('<div style="font-size:9.5px;color:var(--err);margin-top:2px"><strong>Remark:</strong> ' + esc(r.reviewRemarks) + '</div>') : '') + '</td>' +
        '<td style="font-size:10.5px;font-family:var(--fm);white-space:nowrap">' + reqDate + '</td>' +
        '<td style="text-align:right;white-space:nowrap">' + actions + '</td>' +
      '</tr>';
    }).join('') +
    '</tbody></table></div>';

  grid.innerHTML = tableHtml;
}
window.renderDeletionRequests = renderDeletionRequests;

function approveDeletionRequest(reqId) {
  if (!isMasterOrAdmin()) {
    toast('Admin or Master access required', 'var(--err)');
    return;
  }
  var req = twCleanList(DB.deletionRequests).find(function(r){ return r && r.id === reqId; });
  if (!req) { toast('Deletion request not found', 'var(--err)'); return; }
  if (req.status !== 'pending') { toast('Request already ' + req.status, 'var(--warn)'); return; }

  if (!confirm('Approve deletion of "' + req.itemTitle + '"?\n\nThis will remove the record from active service and move it into the Recycle Bin.')) return;

  var col = req.col;
  var targetItem = req.itemSnapshot;
  var removed = false;

  if (col === 'vessels') {
    var vIdx = (DB.vessels || []).findIndex(function(v){ return v && (v.id === req.itemId || v.name === req.itemTitle.replace(/^Vessel:\s*/i, '')); });
    if (vIdx !== -1) {
      targetItem = DB.vessels[vIdx];
      recordToRecentDeletes('vessels', targetItem, req.itemTitle, targetItem.name);
      DB.vessels.splice(vIdx, 1);
      removed = true;
      if (typeof updateVesselSelects === 'function') updateVesselSelects();
      if (typeof renderVessels === 'function') renderVessels();
      if (typeof renderDashboard === 'function') renderDashboard();
    }
  } else if (Array.isArray(DB[col])) {
    var itemIdx = -1;
    if (req.itemId) {
      itemIdx = DB[col].findIndex(function(x){ return x && x.id === req.itemId; });
    }
    if (itemIdx === -1 && targetItem) {
      itemIdx = DB[col].findIndex(function(x){
        return x && (
          (x.name && x.name === targetItem.name) ||
          (x.desc && x.desc === targetItem.desc) ||
          (x.title && x.title === targetItem.title) ||
          (x.id && x.id === targetItem.id)
        );
      });
    }
    if (itemIdx !== -1) {
      var it = DB[col][itemIdx];
      recordToRecentDeletes(col, it, req.itemTitle, req.vesselName);
      if (typeof freeCloudFiles === 'function') freeCloudFiles(it);
      DB[col].splice(itemIdx, 1);
      removed = true;
    }
  }

  req.status = 'approved';
  req.reviewedBy = (CU ? CU.name + ' (' + CU.role + ')' : 'Admin');
  req.reviewedAt = new Date().toISOString();

  saveDB();
  if (typeof syncCollectionToCloud === 'function') {
    if (col) syncCollectionToCloud(col);
    syncCollectionToCloud('recentDeletions');
    syncCollectionToCloud('deletionRequests');
  }

  updateTrashBadge();
  renderDeletionRequests();
  audit('Approved deletion of ' + req.itemTitle + ' (Requested by @' + req.requesterUsername + ')', 'var(--warn)');
  toast('Deletion approved & record moved to Recycle Bin ✓', 'var(--ok)');
}
window.approveDeletionRequest = approveDeletionRequest;

function rejectDeletionRequest(reqId) {
  if (!isMasterOrAdmin()) {
    toast('Admin or Master access required', 'var(--err)');
    return;
  }
  var req = twCleanList(DB.deletionRequests).find(function(r){ return r && r.id === reqId; });
  if (!req) { toast('Deletion request not found', 'var(--err)'); return; }
  if (req.status !== 'pending') { toast('Request already ' + req.status, 'var(--warn)'); return; }

  var reason = prompt('Reason for rejecting deletion request (optional):', 'Record is required for compliance/audit');
  if (reason === null) return;

  req.status = 'rejected';
  req.reviewedBy = (CU ? CU.name + ' (' + CU.role + ')' : 'Admin');
  req.reviewedAt = new Date().toISOString();
  req.reviewRemarks = reason || 'Rejected by Administrator';

  saveDB();
  if (typeof syncCollectionToCloud === 'function') {
    syncCollectionToCloud('deletionRequests');
  }

  updateTrashBadge();
  renderDeletionRequests();
  audit('Rejected deletion request for ' + req.itemTitle + ' from @' + req.requesterUsername, 'var(--err)');
  toast('Deletion request rejected', 'var(--warn)');
}
window.rejectDeletionRequest = rejectDeletionRequest;

function renderTrashVault(filterCategory) {
  var grid = document.getElementById('trash-list-container');
  if (!grid) return;

  var allDeletions = DB.recentDeletions = twCleanList(DB.recentDeletions);
  updateTrashBadge();

  var curFilter = filterCategory || window._trashFilter || 'all';
  window._trashFilter = curFilter;

  document.querySelectorAll('.trash-filter-btn').forEach(function(btn) {
    btn.classList.toggle('on', btn.getAttribute('data-filter') === curFilter);
  });

  var list = allDeletions;
  if (curFilter !== 'all') {
    list = list.filter(function(x){ return x.col === curFilter; });
  }

  var searchQ = (val('trash-search-input') || '').trim().toLowerCase();
  if (searchQ) {
    list = list.filter(function(x) {
      return (x.title || '').toLowerCase().includes(searchQ) ||
             (x.vesselName || '').toLowerCase().includes(searchQ) ||
             (x.col || '').toLowerCase().includes(searchQ) ||
             (x.deletedBy || '').toLowerCase().includes(searchQ);
    });
  }

  if (!list.length) {
    grid.innerHTML = '<div class="empty" style="padding:40px;text-align:center">' +
      '<div style="font-size:36px;margin-bottom:10px">🗑️</div>' +
      '<strong>Recycle Bin is Clean</strong>' +
      '<p style="font-size:12px;color:var(--t3);max-width:420px;margin:6px auto 0">No recently deleted items found. Whenever Master or Admins delete vessels, certificates, crew, or records, they are safely preserved here.</p>' +
    '</div>';
    return;
  }

  var COL_ICONS = {
    vessels: '🚢', certs: '📜', crew: '👤', maint: '🔧', defs: '⚠️',
    voyages: '⚓', materials: '📦', drawings: '📐', expenses: '💰',
    invoices: '📄', docCycles: '📋', companies: '🏢', letterFormats: '📝'
  };

  var tableHtml = '<div class="data-card" style="padding:0;overflow:hidden"><table>' +
    '<thead><tr>' +
      '<th>Type</th>' +
      '<th>Item / Document Name</th>' +
      '<th>Vessel / Section</th>' +
      '<th>Deleted Date &amp; Time</th>' +
      '<th>Deleted By</th>' +
      '<th style="text-align:right">Actions</th>' +
    '</tr></thead><tbody>' +
    list.map(function(t) {
      var colKey = String(t.col || 'record');
      var icon = COL_ICONS[colKey] || '📁';
      var colLabel = colKey.charAt(0).toUpperCase() + colKey.slice(1);
      var delDate = t.deletedAt ? new Date(t.deletedAt).toLocaleString('en-IN') : '—';

      var purgeBtn = isMasterOrAdmin() ? ('<button class="btn btn-danger btn-sm" onclick="purgeFromTrash(\'' + t.trashId + '\')" title="Permanently Delete Forever">❌ Purge</button>') : '';

      return '<tr>' +
        '<td style="white-space:nowrap"><span class="chip chip-info" style="font-size:9.5px">' + icon + ' ' + colLabel + '</span></td>' +
        '<td><strong>' + esc(t.title || (t.item && (t.item.name || t.item.title)) || 'Record') + '</strong></td>' +
        '<td><span style="font-size:11px;color:var(--t2)">' + esc(t.vesselName || '—') + '</span></td>' +
        '<td style="font-size:11px;font-family:var(--fm)">' + delDate + '</td>' +
        '<td style="font-size:10.5px;color:var(--t3)">' + esc(t.deletedBy || '—') + '</td>' +
        '<td style="text-align:right;white-space:nowrap">' +
          '<button class="btn btn-ok btn-sm" onclick="restoreFromTrash(\'' + t.trashId + '\')" style="margin-right:6px;font-weight:700" title="Restore back to original section">↩️ Restore</button>' +
          purgeBtn +
        '</td>' +
      '</tr>';
    }).join('') +
    '</tbody></table></div>';

  grid.innerHTML = tableHtml;
}
window.renderTrashVault = renderTrashVault;

function restoreFromTrash(trashId) {
  if (!isMasterOrAdmin()) {
    toast('Admin access required to restore items', 'var(--err)');
    return;
  }
  var allDeletions = DB.recentDeletions = twCleanList(DB.recentDeletions);
  var idx = allDeletions.findIndex(function(x){ return x.trashId === trashId; });
  if (idx === -1) return;

  var t = allDeletions[idx];
  var col = t.col;
  var item = t.item;

  if (!col || !item) {
    toast('This old entry does not say which section it came from, so it cannot be restored automatically — you can Purge it.', 'var(--err)');
    return;
  }

  DB[col] = DB[col] || [];
  if (Array.isArray(DB[col])) {
    DB[col].push(item);
  }

  allDeletions.splice(idx, 1);
  DB.recentDeletions = allDeletions;

  saveDB();
  if (typeof syncCollectionToCloud === 'function') {
    syncCollectionToCloud(col);
    syncCollectionToCloud('recentDeletions');
  }

  if (col === 'vessels') { if (typeof renderVessels === 'function') renderVessels(); if (typeof fillVesselSelects === 'function') fillVesselSelects(); }
  if (col === 'certs') { if (typeof renderCerts === 'function') renderCerts(); }
  if (col === 'crew') { if (typeof renderCrew === 'function') renderCrew(); }
  if (col === 'maint') { if (typeof renderMaint === 'function') renderMaint(); }
  if (col === 'defs') { if (typeof renderDefs === 'function') renderDefs(); }
  if (col === 'voyages') { if (typeof renderVoyages === 'function') renderVoyages(); }
  if (col === 'materials') { if (typeof renderMatProvided === 'function') renderMatProvided(); }
  if (col === 'docCycles') { if (typeof renderDocCycles === 'function') renderDocCycles(); }

  if (typeof updateBadges === 'function') updateBadges();
  renderTrashVault();

  audit('Restored from Recycle Bin: ' + t.title + ' -> ' + col, 'var(--ok)');
  toast('"' + t.title + '" restored successfully ✓', 'var(--ok)');
}
window.restoreFromTrash = restoreFromTrash;

function purgeFromTrash(trashId) {
  if (!isMasterOrAdmin()) {
    toast('Only Master & Admins can purge records', 'var(--err)');
    return;
  }
  var allDeletions = DB.recentDeletions = twCleanList(DB.recentDeletions);
  var idx = allDeletions.findIndex(function(x){ return x.trashId === trashId; });
  if (idx === -1) return;

  var t = allDeletions[idx];
  if (!confirm('Permanently purge "' + t.title + '"? This item cannot be recovered.')) return;

  allDeletions.splice(idx, 1);
  DB.recentDeletions = allDeletions;

  saveDB();
  if (typeof syncCollectionToCloud === 'function') {
    syncCollectionToCloud('recentDeletions');
  }
  renderTrashVault();
  toast('Permanently purged ✓', 'var(--warn)');
}
window.purgeFromTrash = purgeFromTrash;

function emptyTrash() {
  if (!isMasterOrAdmin()) {
    toast('Only Master & Admins can empty the Recycle Bin', 'var(--err)');
    return;
  }
  var count = twCleanList(DB.recentDeletions).length;
  if (!count) {
    toast('Recycle Bin is already empty');
    return;
  }
  if (!confirm('Are you sure you want to permanently delete ALL ' + count + ' items in the Recycle Bin? This action is irreversible.')) return;

  /* emptying the bin removes many entries at once — allow it, otherwise the mass-delete guard puts them back */
  try { if (typeof TWSync !== 'undefined' && TWSync.allowMassChange) TWSync.allowMassChange(180000); } catch (e) {}
  DB.recentDeletions = [];
  saveDB();
  if (typeof syncCollectionToCloud === 'function') {
    syncCollectionToCloud('recentDeletions');
  }
  renderTrashVault();
  toast('Recycle Bin emptied ✓', 'var(--ok)');
  audit('Emptied Recycle Bin (' + count + ' items purged)', 'var(--err)');
}
window.emptyTrash = emptyTrash;

function delItem(arr, idx, renderFn, msg) {
  if (!CU) {
    toast('Please sign in to proceed', 'var(--err)');
    return;
  }

  var deletedItem = arr ? arr[idx] : null;
  var colName = null;
  Object.keys(DB).forEach(function(k){ if (DB[k] === arr) colName = k; });
  var itemTitle = msg || (deletedItem ? (deletedItem.name || deletedItem.desc || deletedItem.title || deletedItem.type || 'Record') : 'Record');
  var vesselName = deletedItem && deletedItem.vessel ? vname(deletedItem.vessel) : '';

  // 1. IF STAFF: Intercept and route to Approval Request Modal
  if (!isMasterOrAdmin()) {
    openDeletionRequestModal({
      col: colName,
      idx: idx,
      item: deletedItem,
      title: itemTitle,
      vesselName: vesselName
    });
    return;
  }

  // 2. IF MASTER OR ADMIN: Direct Deletion to Recycle Bin
  if (!confirm('Delete this item? It will be moved to the Recycle Bin.')) return;
  
  if (colName && deletedItem) {
    recordToRecentDeletes(colName, deletedItem, itemTitle, vesselName);
  }

  if (deletedItem && typeof freeCloudFiles === 'function') freeCloudFiles(deletedItem);
  if (arr) arr.splice(idx, 1);
  saveDB();
  try {
    if (colName && typeof syncCollectionToCloud === 'function') syncCollectionToCloud(colName);
  } catch(e){}
  if (typeof renderFn === 'function') renderFn();
  updateBadges();
  audit('Deleted item: ' + itemTitle + ' (Moved to Recycle Bin)', 'var(--warn)');
  toast(itemTitle + ' moved to Recycle Bin ✓', 'var(--ok)');
}
window.delItem = delItem;

/* Irreversible action confirmation — requires typing a phrase */
function confirmIrreversible(actionLabel, onConfirm) {
  var phrase = 'DELETE ' + actionLabel.toUpperCase();
  var input = window.prompt(
    '⚠ IRREVERSIBLE ACTION\n\n' +
    'This will permanently delete: ' + actionLabel + '\n\n' +
    'Type exactly: ' + phrase + '\n\nThis cannot be undone.'
  );
  if (input === null) return; // cancelled
  if (input.trim() !== phrase) {
    uiAlert('Confirmation phrase did not match. Action cancelled.'); return;
  }
  onConfirm();
}

/* ── DATABASE ────────────────────────────────────────── */

/* ══════════════════════════════════════════════════════════
   FIREBASE CONFIGURATION & INITIALIZATION
   ══════════════════════════════════════════════════════════
   Replace the values below with YOUR Firebase project config.
   Get these from: Firebase Console → Project Settings → Your Apps
   ────────────────────────────────────────────────────────── */

var FIREBASE_CONFIG = {
  apiKey:            "AIzaSyAk9XOGXJvtvIgMc9FJ3FTvQ_me_ipMelM",
  authDomain:        "tugwatch.firebaseapp.com",
  databaseURL:       "https://tugwatch-default-rtdb.firebaseio.com",
  projectId:         "tugwatch",
  storageBucket:     "tugwatch.firebasestorage.app",
  messagingSenderId: "947938170538",
  appId:             "1:947938170538:web:7a43332af2fb3e6a8022d3"
};

// Firebase state
var FB_APP    = null;
var FB_AUTH   = null;
var FB_DB     = null;
var FB_STORAGE = null;
var FB_READY  = false;
var FB_SYNCING = false;
var FB_LISTENERS = [];  // active listeners to clean up on logout

/* ══════════════════════════════════════════════════════════════════════
   TWSync v1 — SAFE RECORD-LEVEL CLOUD SYNC ENGINE  (anti data-loss)
   ----------------------------------------------------------------------
   Replaces the old "overwrite every collection with this device's copy"
   behaviour. Each device remembers a fingerprint ("shadow") of what it last
   saw in the cloud. On save it only sends the records IT changed or deleted,
   merged into the latest cloud copy inside a Firebase transaction, so edits
   from other PCs / phones / offline devices are never wiped.
   Rules:
   • A cloud record is deleted ONLY if this device explicitly deleted it.
   • Offline edits are kept and pushed when the device reconnects.
   • Incoming live updates never erase local edits that are still pending.
   • Mass deletions (>50% of a collection) are blocked unless a restore /
     clear operation explicitly allows them.
══════════════════════════════════════════════════════════════════════ */
var TWSync = (function () {
  var ROOT = 'tugwatch';
  var META_ROOT = 'tugwatch_meta';
  var SHADOW_KEY = 'tw_sync_shadow_v1';
  var NEVER_SYNC = { backups: 1 };
  /* 9.99.68: lists only the Master and admins may load. They live in tugwatch_admin/data (admin-only in the rules), so
     staff phones never receive them. The first admin to open 9.99.68 copies the old shared copy across (nothing is
     removed); the Master then removes the shared copy with one button (a restore point is saved first). */
  var ADMIN_COLS = { bankStatements: 1, osmsInvoices: 1, osmsParties: 1, osmsSettings: 1, ahcInvoices: 1, ahcParties: 1, ahcSettings: 1 };   /* 9.99.89: AHC invoicing */   /* 9.99.79: Ocean Star invoicing & sales register */
  var ADMIN_ROOT = 'tugwatch_admin/data';
  function isBossNow() { try { return !!(window.CU && (CU.role === 'master' || CU.role === 'admin' || (typeof isTempMaster === 'function' && isTempMaster()))); } catch (e) { return false; } }
  function P(col) { return (ADMIN_COLS[col] ? ADMIN_ROOT : ROOT) + '/' + col; }
  function skipCol(col) { return !!(NEVER_SYNC[col] || (ADMIN_COLS[col] && !isBossNow())); }
  var adminReady = {}, adminWait = {};
  /* copy the old shared copy into the admin place once (only adds; never removes anything) */
  function ensureAdminCol(col) {
    if (adminReady[col]) return Promise.resolve();
    if (adminWait[col]) return adminWait[col];
    adminWait[col] = FB_DB.ref(P(col)).once('value').then(function (nv) {
      return FB_DB.ref(ROOT + '/' + col).once('value').then(function (ov) {
        var o = ov.val(), n = nv.val(); if (!o) return;
        var oa = toArr(o), na = toArr(n), have = {}; na.forEach(function (r) { if (r && r.id != null) have[r.id] = 1; });
        var add = oa.filter(function (r) { return r && (r.id == null ? !n : !have[r.id]); }); if (!add.length) return;
        var merged = na.concat(add);
        return FB_DB.ref(P(col)).set(JSON.parse(JSON.stringify(merged))).then(function () {
          try { FB_DB.ref(ADMIN_ROOT + '/_moved/' + col).update({ copiedAt: Date.now(), copied: add.length, by: (window.CU && (CU.username || CU.name)) || '' }); } catch (e) {}
          console.log('TugWatch: ' + add.length + ' ' + col + ' record(s) copied to the admin-only place');
        });
      }).catch(function () {});
    }).then(function () { adminReady[col] = 1; delete adminWait[col]; }, function () { delete adminWait[col]; });
    return adminWait[col];
  }
  window.twAdminColPath = P;
  var ACCOUNT_COLS = { accounts: 1, users: 1, dynamicAdmins: 1 };
  var LOCAL_WINS_SCALARS = { masterName: 1, masterUsername: 1, masterDesig: 1, masterPass: 1 };
  var KNOWN_ARRAYS = {};
  ('accounts users dynamicAdmins vessels crew certs maint defs voyages spares bunkerReceipts materials requests ' +
   'stockMoves equipMoves partSpecs workOrders purchaseOrders vesselPOs vendors purchases equipChanges salaries ' +
   'salary_settings paymentAdvices bankStatements invoices expenses portDues quotations quotationFormats dorEntries ' +
   'orbEntries vtmsLog vtmsDirectory checklistRecords checklistTemplates docSubmissions docCycles drydocks plasticLog ' +
   'classDieselReports portalVault complianceUploads complianceReminders letterFormats incidents crewContracts ' +
   'contractTemplates crewNOK crewMovements exCrew leaveRecords officeStaff prevOfficeStaff hireRequests vehicles ' +
   'visits visitTemplates contactsDir voyageContacts tempMasters drillRecords changeLog log taskList vaultFolders ' +
   'vaultDocs letterheadVault companyVaultLog tideCharts tideLocs alertContacts notifications activityLog ' +
   'loginHistory signOnLog disabledAdmins adminRequests companies recentDeletions securityLog fuelTransfers ' +
   'deletionRequests alertLog').split(' ').forEach(function (k) { KNOWN_ARRAYS[k] = 1; });

  /* 9.99.76: 49 record lists were missing here (scrap, raw material, trip register, off hire, port calls, PMS…). When the cloud
     sent one back as numbered entries (after a delete in the middle), a fresh device took it for a settings object — the
     page then started an empty list, and the next save deleted the old entries for everyone. */
  ('ahcInvoices ahcParties osmsInvoices osmsParties accessRequests alertAcks clients crewAttendance crewLists customCycleTemplates dailyReports dsAuthorities dupBackup engBreakdowns engModels engParts fenderMoves fenders filterChecks jobs lubeOil matLocations mobilisations ndcRecords offHire officeDocs ownDrivers pmsLog pmsTasks portCalls portClearances ports printedDocs problemReports pwCats rationItems rationOrders rawMat rhManualEntries routeBook safetyItems savedPasswords scrap sigGrants sigRequests sigUseLog signatures staffExpenses stamps towCalcs towClients tripRegister vendorBanks').split(' ').forEach(function (k) { KNOWN_ARRAYS[k] = 1; });
  /* numbered keys only (0, 1, 5 …) each holding a record = a list, whatever its name */
  function looksArr(v) { if (!v || typeof v !== 'object' || Array.isArray(v)) return false; var ks = Object.keys(v); if (!ks.length) return false; for (var i = 0; i < ks.length; i++) { if (!/^\d+$/.test(ks[i]) || !v[ks[i]] || typeof v[ks[i]] !== 'object') return false; } return true; }
  /* a device that already stored a list in the wrong shape: turn it back into a list and merge it again (merging only adds) */
  function repairShape(col) {
    if (!shadow[col] || shadow[col].t !== 'o') return false;
    if (!(KNOWN_ARRAYS[col] || looksArr(DB[col]))) return false;
    try { DB[col] = toArr(DB[col]); } catch (e) { DB[col] = []; }
    delete shadow[col]; try { if (typeof BASE !== 'undefined') { delete BASE[col]; delete BASEH[col]; } } catch (e) {}
    console.warn('TugWatch: ' + col + ' was stored in the wrong shape on this device — repaired, will merge with the cloud');
    return true;
  }
  var shadow = {};            // col -> { t:'a'|'o'|'v', h: {key:hash} | hash }
  var shadowLoaded = false;
  var tombs = {};             // col -> { encKey: ts }
  var TRIMS = /^(notifications|activityLog|auditLog|log|loginHistory|signOnLog|alertLog|problemReports|recentDeletions|changeLog|threads|chatMessages|securityLog|companyVaultLog|sigUseLog|syncLog|deleteLog|alertAcks|presence|fileHashes|recHistory)$/;
  var tombsLoaded = false, tombsAsked = Date.now();   /* 9.99.23: first-time merges wait (up to 8 s) for the list of deletions */
  function flushQueued() { if (!shadowLoaded) return; var q = queuedIncoming; queuedIncoming = {}; Object.keys(q).forEach(function (c) { applyIncoming(c, q[c].v); }); }
  var queuedIncoming = {};    // incoming values that arrived before shadow loaded
  var running = false, pending = false, timer = null, retryTimer = null;
  var stuck = {}, okRuns = {}, failStreak = 0, failingSince = 0, tooLarge = {}, tooLargeSig = {}; // v9.9.2: loop breaker + calm retry
  var connected = false;
  var massDeleteAllowedUntil = 0;
  var forceCols = {};
  var lastError = null, lastSyncAt = 0, blockedWarned = {};
  var persistTimer = null;

  /* ── helpers ─────────────────────────────────────────────── */
  function isPrivileged() {
    try {
      if (!CU) return false;
      if (CU.role === 'master' || CU.role === 'admin') return true;
      var mu = (typeof MASTER !== 'undefined' && MASTER && MASTER.username) ? String(MASTER.username).toUpperCase() : 'FARAZ';
      return String(CU.username || '').toUpperCase() === mu;
    } catch (e) { return false; }
  }
  // Normalise a value the way Firebase stores it (drops null/undefined/empty, sorts keys)
  function norm(v) {
    if (v === null || v === undefined || typeof v === 'function') return undefined;
    if (typeof v === 'number') return isFinite(v) ? v : undefined;
    if (Array.isArray(v)) {
      var a = [], any = false;
      for (var i = 0; i < v.length; i++) { var n = norm(v[i]); if (n !== undefined) any = true; a.push(n === undefined ? null : n); }
      while (a.length && a[a.length - 1] === null) a.pop();
      return any ? a : undefined;
    }
    if (typeof v === 'object') {
      var keys = Object.keys(v).sort(), o = {}, has = false;
      for (var j = 0; j < keys.length; j++) { var nv = norm(v[keys[j]]); if (nv !== undefined) { o[keys[j]] = nv; has = true; } }
      return has ? o : undefined;
    }
    return v;
  }
  function hashStr(s) {
    var h1 = 5381, h2 = 52711;
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); h1 = (h1 * 33) ^ c; h2 = (h2 * 33) ^ c; }
    return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36) + s.length.toString(36);
  }
  function hashOfFull(v) { var n = norm(v); return n === undefined ? '∅' : hashStr(JSON.stringify(n)); }
  /* v9.7: same result as before, but remembered per record. A record is fully re-read only when its
     quick signature changes (all short fields exactly; big files by length + samples of their content).
     Phones were re-reading every embedded PDF / photo / signature on every save — that was the lag. */
  var HCACHE = typeof WeakMap === 'function' ? new WeakMap() : null, SIGH = new Map();
  function quickSig(v) {
    try {
      return JSON.stringify(v, function (k, x) {
        if (typeof x === 'string' && x.length > 2048) { var L = x.length; return '\u0001' + L + ':' + x.slice(0, 64) + x.slice(-64) + x.charAt(L >> 1) + x.charAt(L >> 2) + x.charAt((L * 3) >> 2) + x.slice((L >> 1) - 32, (L >> 1) + 32); }
        return x;
      });
    } catch (e) { return null; }
  }
  function hashOf(v) {
    if (!HCACHE || !v || typeof v !== 'object') return hashOfFull(v);
    var sig = quickSig(v); if (sig === null) return hashOfFull(v);
    var c = HCACHE.get(v); if (c && c.s === sig) return c.h;
    /* v9.98: the same record arriving again from the cloud is a new object with the same content — reuse its hash */
    var h = SIGH.get(sig); if (h === undefined) { h = hashOfFull(v); if (SIGH.size > 40000) SIGH.clear(); SIGH.set(sig, h); }
    HCACHE.set(v, { s: sig, h: h }); return h;
  }
  // Make a value safe for Firebase (no undefined / NaN / functions / illegal key chars)
  function clean(v) {
    if (v === undefined || typeof v === 'function') return null;
    if (typeof v === 'number') return isFinite(v) ? v : null;
    if (v === null || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map(clean);
    var o = {};
    Object.keys(v).forEach(function (k) {
      var val = v[k];
      if (val === undefined || typeof val === 'function') return;
      var sk = /[.#$\/\[\]]/.test(k) ? k.replace(/[.#$\/\[\]]/g, '_') : k;
      if (!sk) return;
      o[sk] = clean(val);
    });
    return o;
  }
  function encKey(k) { return String(k).replace(/[.#$\/\[\]]/g, '_').slice(0, 700) || '_'; }
  function validPathKey(k) { return k && !/[.#$\/\[\]]/.test(k) && k.length < 760; }
  function toArr(val) { return (typeof safeArrayExtract === 'function') ? safeArrayExtract(val) : (Array.isArray(val) ? val : (val && typeof val === 'object' ? Object.values(val) : [])); }
  function itemKey(item) {
    if (item && item.id !== undefined && item.id !== null && item.id !== '') return 'i:' + item.id;
    if (item && item.username) return 'u:' + String(item.username).trim().toUpperCase();
    return 'h:' + hashOf(item);
  }
  function buildIndex(arr) {
    var idx = { keys: [], map: {}, h: {}, pos: {} }, seen = {};
    (arr || []).forEach(function (item, i) {
      if (!item || typeof item !== 'object') return;
      /* v9.9.1: empty records ([] / {}) can't be stored in the cloud — they made an endless "Saving" loop.
         10.0: the remembered hash tells us that too (it is '∅' for an empty record), so each record is no longer copied just to check */
      var hh = hashOf(item); if (hh === '∅') return;
      var k = itemKey(item);
      if (seen[k]) { seen[k]++; k = k + '#' + seen[k]; } else { seen[k] = 1; }
      idx.keys.push(k); idx.map[k] = item; idx.h[k] = hh; idx.pos[k] = i;
    });
    return idx;
  }
  function kindFor(col, localVal, cloudVal) {
    if (shadow[col] && shadow[col].t === 'o' && (KNOWN_ARRAYS[col] || looksArr(cloudVal))) { repairShape(col); localVal = DB[col]; }
    if (shadow[col] && shadow[col].t) return shadow[col].t;
    if (Array.isArray(localVal) || KNOWN_ARRAYS[col] || Array.isArray(cloudVal) || looksArr(cloudVal) || looksArr(localVal)) return 'a';
    var probe = (localVal !== undefined && localVal !== null) ? localVal : cloudVal;
    if (probe !== null && typeof probe === 'object') return 'o';
    return 'v';
  }
  function emptyDiff() { return { up: {}, del: [], n: 0, front: {}, edit: {} }; }

  /* ── local changes since last cloud sync ─────────────────── */
  /* 9.99.27: a record only counts as deleted if it was really on this device during this session.
     If the copy on this computer was loaded from an older save (that never had the record), the
     record missing here is not a delete — it is left in the cloud and comes back here. */
  var seenThisSession = {}, phantomRefetch = {};
  function localDiff(col) {
    var sh = shadow[col]; var d = emptyDiff();
    if (!sh) return d;
    var SEEN = seenThisSession[col] || (seenThisSession[col] = {}), phantom = 0;
    if (ACCOUNT_COLS[col] && !isPrivileged() && !forceCols[col]) return d;
    if (sh.t === 'a') {
      var idx = buildIndex(Array.isArray(DB[col]) ? DB[col] : toArr(DB[col]));
      var half = idx.keys.length / 2;
      idx.keys.forEach(function (k) { SEEN[k] = 1; });
      idx.keys.forEach(function (k) {
        if (sh.h[k] !== idx.h[k]) {
          d.up[k] = idx.map[k]; d.n++;
          if (sh.h[k]) d.edit[k] = 1;   /* the record was already in the cloud before: this is a change, not a new record */
          if (!sh.h[k] && idx.pos[k] < half && idx.keys.length > 1) d.front[k] = idx.pos[k];
        }
      });
      Object.keys(sh.h).forEach(function (k) { if (!(k in idx.map)) { if (!SEEN[k]) { phantom++; return; } d.del.push(k); d.n++; } });
    } else if (sh.t === 'o') {
      var obj = (DB[col] && typeof DB[col] === 'object') ? DB[col] : {};
      Object.keys(obj).forEach(function (k) { if (obj[k] !== undefined && obj[k] !== null) SEEN[k] = 1; });
      Object.keys(obj).forEach(function (k) {
        if (obj[k] === undefined || obj[k] === null) return;
        var h = hashOf(obj[k]);
        if (sh.h[k] !== h) { d.up[k] = obj[k]; d.n++; }
      });
      Object.keys(sh.h).forEach(function (k) { if (!(k in obj) || obj[k] === null || obj[k] === undefined) { if (!SEEN[k]) { phantom++; return; } d.del.push(k); d.n++; } });
    } else {
      if (hashOf(DB[col]) !== sh.h) { d.up.__v = DB[col]; d.n = 1; }
    }
    if (phantom && (!phantomRefetch[col] || Date.now() - phantomRefetch[col] > 60000)) {
      phantomRefetch[col] = Date.now();
      console.warn('TugWatch: ' + phantom + ' record(s) in ' + col + ' were missing from this computer\'s copy (not deleted here) — fetching them back from the cloud');
      try { withTimeout(FB_DB.ref(P(col)).once('value'), 30000).then(function (sv) { applyIncoming(col, sv.val()); try { if (typeof afterIncomingRender === 'function') afterIncomingRender(); } catch (e) {} }).catch(function () {}); } catch (e) {}
    }
    return d;
  }

  /* ── v9.41: field-level merge ─────────────────────────────
     BASE keeps the last cloud copy of every record. When this device changed a record and someone else
     changed the same record meanwhile, only the FIELDS this device changed are taken from here; every other
     field keeps the cloud value. (Before, the whole record from this device replaced the cloud one, so a
     field another person had just filled in — or vessel photos — could be wiped by an older copy.) */
  var BASE = {}, BASEH = {}, BASE_KEY = 'tw_sync_base_v1', baseTimer = null;
  function setBase(col, k, rec, h) {
    if (!rec || typeof rec !== 'object') { if (BASE[col]) { delete BASE[col][k]; delete BASEH[col][k]; } return; }
    BASE[col] = BASE[col] || {}; BASEH[col] = BASEH[col] || {};
    if (BASEH[col][k] === h && BASE[col][k]) return;
    try { var js = JSON.stringify(rec); if (js.length > 300000) { delete BASE[col][k]; delete BASEH[col][k]; return; } BASE[col][k] = JSON.parse(js); BASEH[col][k] = h; } catch (e) {}
  }
  function baseFromIndex(col, idx) {
    var keep = {}; idx.keys.forEach(function (k) { keep[k] = 1; setBase(col, k, idx.map[k], idx.h[k]); });
    if (BASE[col]) Object.keys(BASE[col]).forEach(function (k) { if (!keep[k]) { delete BASE[col][k]; delete BASEH[col][k]; } });
    persistBaseSoon();
  }
  function baseFor(col, k) { return BASE[col] && BASE[col][k] && shadow[col] && shadow[col].h && BASEH[col][k] === shadow[col].h[k] ? BASE[col][k] : null; }
  function fieldMerge(base, local, cloud) {
    if (!base || !local || !cloud || typeof local !== 'object' || typeof cloud !== 'object' || Array.isArray(local) || Array.isArray(cloud)) return local;
    var out = {}, keys = {};
    Object.keys(cloud).forEach(function (k) { out[k] = cloud[k]; });
    Object.keys(local).forEach(function (k) { keys[k] = 1; }); Object.keys(base).forEach(function (k) { keys[k] = 1; });
    Object.keys(keys).forEach(function (k) {
      if (hashOfFull(local[k]) === hashOfFull(base[k])) return;      // not changed here — keep the cloud value
      if (local[k] === undefined) delete out[k]; else out[k] = local[k];
    });
    return out;
  }
  function persistBaseSoon() {
    if (baseTimer) return;
    baseTimer = setTimeout(function () {
      baseTimer = null;
      try { if (typeof localforage !== 'undefined') localforage.setItem(BASE_KEY, { at: Date.now(), b: BASE, h: BASEH }).catch(function () {}); } catch (e) {}
    }, 1500);
  }
  function loadBase() {
    try { if (typeof localforage !== 'undefined') localforage.getItem(BASE_KEY).then(function (p) { if (p && p.b && p.h) { Object.keys(p.b).forEach(function (c) { if (!BASE[c]) { BASE[c] = p.b[c]; BASEH[c] = p.h[c] || {}; } }); } }).catch(function () {}); } catch (e) {}
  }
  loadBase();

  /* ── merge local changes into a cloud array ──────────────── */
  function mergeArr(cloudArr, d) {
    var cIdx = buildIndex(cloudArr), out = [], used = {}, delSet = {};
    d.del.forEach(function (k) { delSet[k] = 1; });
    var newFront = Object.keys(d.front).filter(function (k) { return !(k in cIdx.map); })
      .sort(function (a, b) { return d.front[a] - d.front[b]; });
    newFront.forEach(function (k) { out.push(d.up[k]); used[k] = 1; });
    cIdx.keys.forEach(function (k) {
      if (delSet[k]) return;
      if (k in d.up) { if (!used[k]) { out.push(d.up[k]); used[k] = 1; } }
      else out.push(cIdx.map[k]);
    });
    /* v9.26: a change to a record that someone else has meanwhile DELETED does not bring it back —
       the deletion wins. (This is why deleted folders kept reappearing: another device had only
       touched them, and its small change re-created the whole record in the cloud.) New records still go up. */
    Object.keys(d.up).forEach(function (k) {
      if (used[k]) return;
      if (d.edit && d.edit[k]) { console.warn('TWSync: not re-creating "' + k + '" — it was deleted on another device'); return; }
      out.push(d.up[k]); used[k] = 1;
    });
    return out;
  }
  function tsOf(x) { var t = x && (x._ts || x.updatedAt || x._updated); var n = t ? new Date(t).getTime() : 0; return isFinite(n) ? n : 0; }

  /* ── apply a cloud value to local DB (never loses pending local edits) ── */
  function applyIncoming(col, cloudVal) {
    if (!col || NEVER_SYNC[col]) { if (NEVER_SYNC[col]) { try { delete DB[col]; } catch (e) {} } return; }
    if (ADMIN_COLS[col]) {
      if (!window.CU) return;                                                         /* not signed in yet — decide later */
      if (!isBossNow()) { try { DB[col] = []; delete shadow[col]; } catch (e) {} return; }   /* staff: never kept on this device */
      if (!adminReady[col]) { ensureAdminCol(col).then(function () { FB_DB.ref(P(col)).once('value').then(function (s2) { applyIncoming(col, s2.val()); try { afterIncomingRender(); } catch (e) {} }); }); return; }
    }
    if (!shadowLoaded || (!tombsLoaded && !shadow[col] && Date.now() - tombsAsked < 8000)) { queuedIncoming[col] = { v: cloudVal }; if (shadowLoaded) setTimeout(flushQueued, 600); return; }
    var kind = kindFor(col, DB[col], cloudVal);
    var hadPending = false;
    if (kind === 'a') {
      var cloudArr = toArr(cloudVal), cIdx = buildIndex(cloudArr);
      if (!shadow[col]) {
        // First time this device sees this collection with the new engine: union-merge, nothing is deleted.
        var lIdx = buildIndex(Array.isArray(DB[col]) ? DB[col] : toArr(DB[col]));
        var result = cloudArr.slice(), pos = {};
        cIdx.keys.forEach(function (k, i) { pos[k] = i; });
        var colTombs = tombs[col] || {};
        var allowLocal = !ACCOUNT_COLS[col];   /* 9.99.23: logins come only from the cloud — a deleted user can't come back from an old device */
        var setAside = [], oldCut = Date.now() - 21 * 864e5;
        lIdx.keys.forEach(function (k) {
          if (k in cIdx.map) {
            if (allowLocal && lIdx.h[k] !== cIdx.h[k] && tsOf(lIdx.map[k]) > tsOf(cIdx.map[k])) { result[pos[k]] = lIdx.map[k]; hadPending = true; }
          } else if (allowLocal && !colTombs[encKey(k)]) {
            /* 9.99.23: a record only this device has, last changed over 3 weeks ago, was almost surely deleted elsewhere — keep it aside for the Master instead of bringing it back */
            var lt = tsOf(lIdx.map[k]);
            if (lt && lt < oldCut) setAside.push(lIdx.map[k]); else { result.push(lIdx.map[k]); hadPending = true; }
          } else if (!allowLocal && !(k in cIdx.map)) setAside.push(lIdx.map[k]);
        });
        DB[col] = result;
        if (setAside.length) { try { var SA = JSON.parse(localStorage.getItem('tw_set_aside') || '{}'); SA[col] = (SA[col] || []).concat(setAside).slice(-200); localStorage.setItem('tw_set_aside', JSON.stringify(SA)); console.warn('TugWatch: ' + setAside.length + ' old record(s) in ' + col + ' were only on this device — kept aside, not brought back'); } catch (e) {} }
        shadow[col] = { t: 'a', h: cIdx.h };
        baseFromIndex(col, cIdx);
      } else {
        var d = localDiff(col);
        hadPending = d.n > 0;
        if (hadPending) Object.keys(d.up).forEach(function (k) { if (k in cIdx.map && cIdx.h[k] !== shadow[col].h[k]) { var b = baseFor(col, k); if (b) d.up[k] = fieldMerge(b, d.up[k], cIdx.map[k]); } });
        if (hadPending) DB[col] = mergeArr(cloudArr, d);
        else {
          /* 10.0: keep this device's own copy of every record that did not change, so the next save and sync
             can reuse what they already know about it (replacing the whole list made them re-read every record) */
          var lA = Array.isArray(DB[col]) ? DB[col] : toArr(DB[col]), lI = lA.length ? buildIndex(lA) : null;
          if (lI && cIdx.keys.length === cloudArr.length) DB[col] = cIdx.keys.map(function (k) { return lI.h[k] === cIdx.h[k] && lI.map[k] ? lI.map[k] : cIdx.map[k]; });
          else DB[col] = cloudArr;
        }
        shadow[col] = { t: 'a', h: cIdx.h };
        baseFromIndex(col, cIdx);
      }
    } else if (kind === 'o') {
      var cloudObj = (cloudVal && typeof cloudVal === 'object' && !Array.isArray(cloudVal)) ? cloudVal : (Array.isArray(cloudVal) ? Object.assign({}, cloudVal) : {});
      var ch = {}; Object.keys(cloudObj).forEach(function (k) { if (cloudObj[k] !== null && cloudObj[k] !== undefined) ch[k] = hashOf(cloudObj[k]); });
      var resultO = {};
      Object.keys(cloudObj).forEach(function (k) { if (cloudObj[k] !== null && cloudObj[k] !== undefined) resultO[k] = cloudObj[k]; });
      var local = (DB[col] && typeof DB[col] === 'object') ? DB[col] : {};
      if (!shadow[col]) {
        Object.keys(local).forEach(function (k) {
          if (local[k] === null || local[k] === undefined) return;
          if (!(k in resultO)) { resultO[k] = local[k]; hadPending = true; }
          else if (hashOf(local[k]) !== ch[k] && tsOf(local[k]) > tsOf(resultO[k])) { resultO[k] = local[k]; hadPending = true; }
        });
      } else {
        var dO = localDiff(col);
        hadPending = dO.n > 0;
        Object.keys(dO.up).forEach(function (k) { var b = (k in resultO && ch[k] !== shadow[col].h[k]) ? baseFor(col, k) : null; resultO[k] = b ? fieldMerge(b, dO.up[k], resultO[k]) : dO.up[k]; });
        dO.del.forEach(function (k) { delete resultO[k]; });
      }
      DB[col] = resultO;
      shadow[col] = { t: 'o', h: ch };
      (function () { var keepO = {}; Object.keys(cloudObj).forEach(function (k) { if (ch[k]) { keepO[k] = 1; setBase(col, k, cloudObj[k], ch[k]); } }); if (BASE[col]) Object.keys(BASE[col]).forEach(function (k) { if (!keepO[k]) { delete BASE[col][k]; delete BASEH[col][k]; } }); persistBaseSoon(); })();
    } else {
      var cHash = hashOf(cloudVal);
      if (!shadow[col]) {
        var keepLocal = LOCAL_WINS_SCALARS[col] && DB[col] !== undefined && DB[col] !== null && DB[col] !== '';
        if (!keepLocal) { if (cloudVal === null || cloudVal === undefined) { /* keep local */ hadPending = DB[col] !== undefined; } else DB[col] = cloudVal; }
        else hadPending = hashOf(DB[col]) !== cHash;
      } else {
        var dv = localDiff(col);
        hadPending = dv.n > 0;
        if (!hadPending) { if (cloudVal === null || cloudVal === undefined) delete DB[col]; else DB[col] = cloudVal; }
      }
      shadow[col] = { t: 'v', h: cHash };
    }
    persistShadowSoon();
    if (hadPending) schedule();
  }

  /* ── shadow persistence ─────────────────────────────────── */
  function persistShadowSoon() {
    if (persistTimer) return;
    persistTimer = setTimeout(function () {
      persistTimer = null;
      var payload = { v: 1, at: Date.now(), s: shadow };
      try { localStorage.setItem(SHADOW_KEY, JSON.stringify(payload)); } catch (e) {}
      try { if (typeof localforage !== 'undefined') localforage.setItem(SHADOW_KEY, payload).catch(function () {}); } catch (e) {}
    }, 300);
  }
  function loadShadow(cb) {
    var best = null;
    try { var raw = localStorage.getItem(SHADOW_KEY); if (raw) best = JSON.parse(raw); } catch (e) {}
    function done(p) {
      if (p && p.s && typeof p.s === 'object') shadow = p.s;
      try { Object.keys(shadow).forEach(function (c) { if (KNOWN_ARRAYS[c] && shadow[c] && shadow[c].t === 'o') repairShape(c); }); } catch (e) {}
      shadowLoaded = true;
      var q = queuedIncoming; queuedIncoming = {};
      Object.keys(q).forEach(function (c) { applyIncoming(c, q[c].v); });
      if (cb) cb();
    }
    try {
      if (typeof localforage !== 'undefined') {
        localforage.getItem(SHADOW_KEY).then(function (p) {
          if (p && (!best || (p.at || 0) >= (best.at || 0))) best = p;
          done(best);
        }).catch(function () { done(best); });
        return;
      }
    } catch (e) {}
    done(best);
  }

  /* ── cloud writes ───────────────────────────────────────── */
  function ready() {
    if (window.__twOutdated) return false;   /* v9.22: an outdated copy of the app never writes to the cloud */
    return typeof FB_READY !== 'undefined' && FB_READY && typeof FB_DB !== 'undefined' && FB_DB &&
      shadowLoaded && connected && window.__twLocalReady !== false && (typeof _cloudHydrated === 'undefined' || _cloudHydrated);
  }
  function schedule(delay) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () { timer = null; runSync(); }, delay === undefined ? 400 : delay);
  }
  function withTimeout(p, ms) {
    return Promise.race([p, new Promise(function (_, rej) { setTimeout(function () { rej(new Error('sync timeout')); }, ms); })]);
  }
  var shownState = null, showTimer = null;
  function setIndicator(state) {
    window.TW_SYNC_STATE = state;
    /* v9.2.3: the floating "Syncing to cloud…" badge sat on top of Password / Sign Out and flashed on every
       check — it is gone; the small chip in the top bar shows the state, and only when it really changes. */
    if (state === 'syncing') { if (!showTimer && shownState !== 'syncing') showTimer = setTimeout(function () { showTimer = null; if (window.TW_SYNC_STATE === 'syncing') paint('syncing'); }, 4000); return; }
    if (showTimer) { clearTimeout(showTimer); showTimer = null; }
    paint(state);
  }
  function paint(state) {
    if (state === shownState) {
      var c0 = document.getElementById('tw-sync-chip');
      if (c0 && (window.TW_SYNC_LOG || []).length) c0.title = c0.title.split('\n\nLast saves:')[0] + '\n\nLast saves:\n' + window.TW_SYNC_LOG.slice().reverse().join('\n');
      return;
    }
    shownState = state;
    var chip = document.getElementById('tw-sync-chip');
    if (chip) {
      var map = { ok: ['☁️', 'var(--ok)', 'All changes saved to cloud'], syncing: ['⏳', 'var(--accent)', 'Saving changes to cloud…'], offline: ['📡', 'var(--warn)', 'Offline — changes are kept on this device and sync automatically when back online'], error: ['⚠️', 'var(--err)', 'Could not reach the cloud for over 2 minutes — your changes are safe on this device and will be sent automatically'], local: ['💾', 'var(--t3)', 'Saved on this device — sending to the cloud…'] };
      var m = map[state] || map.ok; chip.textContent = m[0]; chip.style.color = m[1];
      chip.title = m[2] + ((window.TW_SYNC_LOG || []).length ? '\n\nLast saves:\n' + window.TW_SYNC_LOG.slice().reverse().join('\n') : '');
    }
  }
  function blockMassDelete(col, d) {
    // Do NOT delete — forget those records from the shadow so the next cloud update restores them locally.
    d.del.forEach(function (k) { if (shadow[col] && shadow[col].h) delete shadow[col].h[k]; });
    persistShadowSoon();
    if (!blockedWarned[col]) {
      blockedWarned[col] = 1;
      console.warn('TWSync: blocked mass deletion of ' + d.del.length + ' record(s) in "' + col + '". Restoring from cloud.');
      try { if (typeof toast === 'function') toast('🛡️ Data protection: blocked deletion of ' + d.del.length + ' ' + col + ' records. Restoring from cloud…', 'var(--warn)'); } catch (e) {}
    }
    FB_DB.ref(P(col)).once('value').then(function (s) { applyIncoming(col, s.val()); afterIncomingRender(); });
  }
  function writeTombstones(col, keys) {
    if (!keys.length) return;
    var upd = {}, now = Date.now();
    keys.forEach(function (k) { upd[encKey(k)] = now; (tombs[col] = tombs[col] || {})[encKey(k)] = now; });
    try { FB_DB.ref(META_ROOT + '/tombstones/' + col).update(upd).catch(function () {}); } catch (e) {}
    /* 9.99.27: a log of every deletion sent to the cloud — who, which device, which version, which list, how many */
    try { FB_DB.ref(META_ROOT + '/deleteLog').push({ at: now, col: col, n: keys.length, keys: keys.slice(0, 20).join('|').slice(0, 400), by: (window.CU && (CU.username || CU.name)) || '?', ver: String(window.TW_APP_VERSION || ''), ua: String(navigator.userAgent || '').slice(0, 90) }).catch(function () {}); } catch (e) {}
  }
  function syncCol(col) {
    var sh = shadow[col];
    if (!sh) {
      // never seen from cloud: fetch it first (union merge), then sync on the next pass
      return withTimeout(FB_DB.ref(P(col)).once('value'), 30000).then(function (s) { applyIncoming(col, s.val()); return 'bootstrapped'; });
    }
    var d = localDiff(col);
    if (!d.n) return Promise.resolve(null);
    var shSize = sh.t === 'v' ? 1 : Object.keys(sh.h).length;
    /* 9.99.21: small lists too — a list of 2–10 records emptying in one go is never sent (e.g. the scrap register) */
    if (((d.del.length > 10 && d.del.length > shSize * 0.5) || (shSize >= 2 && d.del.length >= shSize && !Object.keys(d.up || {}).length)) && Date.now() > massDeleteAllowedUntil) { blockMassDelete(col, d); return Promise.resolve('blocked'); }
    /* 9.99.77: records only leave the cloud when a person deleted them. Several records vanishing from a list in one
       save — without going through Delete (the Recycle bin) — is never sent; they come back from the cloud instead.
       (This is how the scrap register lost its entries: the list was replaced and one new entry added, so the old
       "whole list emptied" check did not catch it.) Lists that trim themselves (logs, notifications) are left alone. */
    if (d.del.length >= 2 && !TRIMS.test(col) && Date.now() > massDeleteAllowedUntil) {
      var bin = {}; (DB.recentDeletions || []).forEach(function (t) { if (t && t.item && t.col === col) { try { bin[itemKey(t.item)] = 1; } catch (e) {} } });
      var lost = d.del.filter(function (k) { return !bin[String(k).replace(/#\d+$/, '')]; });
      if (lost.length >= 3 || (lost.length >= 2 && lost.length >= shSize * 0.5)) {
        try { FB_DB.ref(META_ROOT + '/blockedLoss').push({ at: Date.now(), col: col, n: lost.length, of: shSize, by: (window.CU && (CU.username || CU.name)) || '?', ver: String(window.TW_APP_VERSION || ''), ua: navigator.userAgent.slice(0, 120) }); } catch (e) {}
        blockMassDelete(col, { del: lost }); return Promise.resolve('blocked');
      }
    }
    /* v9.22: a deletion is only sent when someone actually used this device in the last 5 minutes.
       A tab left open for days (or an old copy waking up) must never delete records in the cloud —
       that is how companies and certificates disappeared on 6 Dec. Held deletions are undone locally. */
    if (d.del.length && !/^(log|activityLog|notifications|changeLog|recentDeletions)$/.test(col) && Date.now() - (window.__twLastHuman || 0) > 300000 && Date.now() > massDeleteAllowedUntil) {
      console.warn('TWSync: held ' + d.del.length + ' deletion(s) in "' + col + '" — nobody has used this device recently');
      blockMassDelete(col, { del: d.del.slice() });
      d = localDiff(col);
      if (!d.n) { FB_DB.ref(P(col)).once('value').then(function (s) { applyIncoming(col, s.val()); afterIncomingRender(); }); return Promise.resolve('held'); }
    }
    var ref = FB_DB.ref(P(col));
    /* v9.14.3: a list that has grown huge (pictures / PDFs stored inside it) can't be sent in one go —
       retrying it again and again only froze the app. Hold it back, say why, and let the file mover shrink it. */
    try { var sz = JSON.stringify(DB[col] || '').length; if (sz > 9 * 1048576) { tooLarge[col] = sz; tooLargeSig[col] = hashOf(DB[col]); console.warn('TWSync: "' + col + '" is too large to save (' + (sz / 1048576).toFixed(1) + ' MB) — move its files to Storage'); return Promise.resolve('toolarge'); } else delete tooLarge[col]; } catch (e) {}
    if (sh.t === 'a') {
      var upC = {}; Object.keys(d.up).forEach(function (k) { upC[k] = clean(d.up[k]); });
      var dc = { up: upC, del: d.del, n: d.n, front: d.front, edit: d.edit };
      return withTimeout(new Promise(function (resolve, reject) {
        ref.transaction(function (current) {
          var curArr = toArr(current), curIdx = buildIndex(curArr), dcm = { up: {}, del: dc.del, n: dc.n, front: dc.front, edit: dc.edit };
          /* the local copy may have been merged with newer cloud data since this save started: take the record as it is
             now on this device, and compare it with the cloud copy it was last merged with (current shadow + BASE) */
          var nowIdx = buildIndex(Array.isArray(DB[col]) ? DB[col] : toArr(DB[col])), shNow = (shadow[col] && shadow[col].h) || {};
          Object.keys(dc.up).forEach(function (k) {
            var local = nowIdx.map[k] || d.up[k];
            if (!(k in curIdx.map) || curIdx.h[k] === shNow[k]) { dcm.up[k] = nowIdx.map[k] ? clean(local) : dc.up[k]; return; }
            var b = baseFor(col, k);
            dcm.up[k] = b ? clean(fieldMerge(b, local, curIdx.map[k])) : clean(local);
          });
          var merged = mergeArr(curArr, dcm);
          return merged.length ? merged : null;
        }, function (err, committed, snap) {
          if (err) return reject(err);
          if (!committed) return reject(new Error('transaction aborted'));
          resolve(snap ? snap.val() : null);
        }, false);
      }), 45000).then(function (val) {
        writeTombstones(col, d.del);
        applyIncoming(col, val);
        return 'ok';
      });
    }
    if (sh.t === 'o') {
      var upd = {}, written = {};
      Object.keys(d.up).forEach(function (k) { if (validPathKey(k)) { upd[k] = clean(d.up[k]); written[k] = hashOf(d.up[k]); } });
      d.del.forEach(function (k) { if (validPathKey(k)) { upd[k] = null; written[k] = null; } });
      if (!Object.keys(upd).length) { Object.keys(d.up).forEach(function (k) { sh.h[k] = hashOf(d.up[k]); }); d.del.forEach(function (k) { delete sh.h[k]; }); return Promise.resolve('skipped'); }
      return withTimeout(ref.update(upd), 30000).then(function () {
        Object.keys(written).forEach(function (k) { if (written[k] === null) delete sh.h[k]; else sh.h[k] = written[k]; });
        Object.keys(written).forEach(function (k) { if (written[k] === null) setBase(col, k, null); else setBase(col, k, d.up[k], written[k]); });
        persistShadowSoon(); persistBaseSoon();
        return 'ok';
      });
    }
    var v = DB[col];
    return withTimeout(ref.set(v === undefined ? null : clean(v)), 30000).then(function () { sh.h = hashOf(v); persistShadowSoon(); return 'ok'; });
  }
  function runSync() {
    if (!ready()) { if (!connected) setIndicator('offline'); return Promise.resolve(false); }
    if (running) { pending = true; return Promise.resolve(false); }
    running = true; pending = false;
    var cols = {};
    Object.keys(DB).forEach(function (k) { cols[k] = 1; });
    Object.keys(shadow).forEach(function (k) { cols[k] = 1; });
    var list = Object.keys(cols).filter(function (k) { return !skipCol(k) && !(ADMIN_COLS[k] && !adminReady[k]) && validPathKey(k); });
    var work = list.filter(function (c) {
      if (!shadow[c]) return DB[c] !== undefined && DB[c] !== null;
      if (localDiff(c).n === 0) { delete stuck[c]; return false; }
      if (stuck[c] && stuck[c] === hashOf(DB[c])) return false; // saved already; the cloud just stores it differently
      if (tooLargeSig[c] && tooLargeSig[c] === hashOf(DB[c])) return false; // too large — waiting for its files to be moved
      return true;
    });
    if (!work.length) { running = false; forceCols = {}; setIndicator('ok'); return Promise.resolve(true); }
    try { var L = window.TW_SYNC_LOG = window.TW_SYNC_LOG || []; L.push(new Date().toLocaleTimeString('en-IN') + '  ' + work.join(', ')); if (L.length > 12) L.shift(); } catch (e) {}
    setIndicator('syncing');
    var failed = false, needAnother = false;
    var chain = Promise.resolve();
    // run a few collections in parallel batches
    var batches = []; for (var i = 0; i < work.length; i += 6) batches.push(work.slice(i, i + 6));
    batches.forEach(function (b) {
      chain = chain.then(function () {
        return Promise.all(b.map(function (c) {
          return syncCol(c).then(function (r) {
            if (r === 'bootstrapped') needAnother = true;
            if (r === 'ok' && localDiff(c).n > 0) {
              var o = okRuns[c] = okRuns[c] && Date.now() - okRuns[c].t < 60000 ? okRuns[c] : { t: Date.now(), n: 0 };
              if (++o.n >= 2) { stuck[c] = hashOf(DB[c]); console.warn('TWSync: "' + c + '" keeps differing after saving — stopped re-sending it until it changes'); }
            }
          })
            .catch(function (e) {
              if (/permission/i.test(String(e && (e.code || e.message)))) {
                console.warn('TWSync: no permission to change "' + c + '" here — keeping the cloud version');
                forceCols[c] = 0;
                return FB_DB.ref(P(c)).once('value').then(function (s) {
                  var v = s.val();
                  delete shadow[c];
                  if (kindFor(c, DB[c], v) === 'a') DB[c] = toArr(v); else if (v === null || v === undefined) delete DB[c]; else DB[c] = v;
                  applyIncoming(c, v);
                }).catch(function () {});
              }
              failed = true; lastError = (c + ': ' + (e && e.message)); console.warn('TWSync: ' + lastError);
            });
        }));
      });
    });
    return chain.then(function () {
      running = false;
      if (!failed) { forceCols = {}; lastSyncAt = Date.now(); lastError = null; failStreak = 0; failingSince = 0; }
      else { failStreak++; if (!failingSince) failingSince = Date.now(); }
      /* only call it a problem when saving has failed for over 2 minutes; until then the change is safe on this device */
      setIndicator(failed ? (Date.now() - failingSince > 120000 ? 'error' : 'local') : (Object.keys(tooLarge).length ? 'local' : 'ok'));
      /* v9.9.2: our own save finishing is not new data — do not redraw the page / ticker for it
         (other people's changes still arrive through the live listeners and redraw as before) */
      if (needAnother) afterIncomingRender();
      try { if (typeof saveToIDB === 'function') saveToIDB(DB); } catch (e) {}
      if (failed) { if (retryTimer) clearTimeout(retryTimer); retryTimer = setTimeout(function () { schedule(0); }, [8000, 20000, 45000, 90000][Math.min(failStreak - 1, 3)] || 90000); }
      if (pending || needAnother) schedule(needAnother ? 50 : 400);
      return !failed;
    });
  }
  var renderTimer = null;
  function afterIncomingRender() {
    if (renderTimer) return;
    renderTimer = setTimeout(function () {
      renderTimer = null;
      try {
        if (typeof sanitizeDB === 'function') sanitizeDB();
        if (typeof updateBadges === 'function') updateBadges();
        if (typeof renderLiveTickerBar === 'function') { try { renderLiveTickerBar(); } catch (e) {} }
        var activePage = document.querySelector('.page.on'), inCols = Object.keys(window.__twInCols || {}); window.__twInCols = {};
        /* 10.0: only redraw the open page when a list it shows has changed */
        if (activePage && inCols.length && window.twPageNeedsRedraw && !twPageNeedsRedraw(activePage.id.replace('p-', ''), inCols)) activePage = null;
        if (activePage && typeof PAGE_HOOKS !== 'undefined') {
          var hook = PAGE_HOOKS[activePage.id.replace('p-', '')];
          // never redraw under the person: while a box, list or dropdown has focus, or a window is open, wait until they leave it
          var ae = document.activeElement, busy = (ae && (/INPUT|TEXTAREA|SELECT/.test(ae.tagName) || ae.isContentEditable)) || document.querySelector('.overlay.on, #tw-reg-ed, #tw-bulk, #tw-doc-editor');
          if (busy) {
            if (!window.__twDeferredRender) { window.__twDeferredRender = true; var again = function () { document.removeEventListener('focusout', again, true); setTimeout(function () { window.__twDeferredRender = false; afterIncomingRender(); }, 1500); }; document.addEventListener('focusout', again, true); setTimeout(again, 60000); }
          } else if (hook && typeof window[hook] === 'function') { var pgn = activePage.id.replace('p-', ''); if (window.twTrackRender) twTrackRender(pgn, function () { window[hook](); }); else window[hook](); }
        }
      } catch (e) {}
    }, 250);
  }

  /* ── public API ─────────────────────────────────────────── */
  function init() {
    loadShadow(function () {
      try {
        if (typeof FB_DB !== 'undefined' && FB_DB) {
          FB_DB.ref('.info/connected').on('value', function (s) {
            connected = !!s.val();
            /* short drops (Wi-Fi blips, background tab) are normal: only show "Offline" if it lasts 10 s */
            clearTimeout(window.__twOffT);
            if (connected) setIndicator('ok'); else window.__twOffT = setTimeout(function () { if (!connected) setIndicator('offline'); }, 10000);
            if (connected) schedule(200);
          });
          tombsAsked = Date.now(); FB_DB.ref(META_ROOT + '/tombstones').once('value').then(function (s) { tombs = s.val() || {}; tombsLoaded = true; flushQueued(); }).catch(function () { tombsLoaded = true; flushQueued(); });
        }
      } catch (e) { console.warn('TWSync init:', e); }
    });
    window.addEventListener('online', function () { schedule(500); });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') runSync(); });
    window.addEventListener('beforeunload', function (e) {
      try { if (pendingCount(true) > 0) { runSync(); e.preventDefault(); e.returnValue = 'Changes are still being saved to the cloud.'; return e.returnValue; } } catch (er) {}
    });
  }
  /* 9.99.48: remembered — the full count re-reads every record of every list. Same answer while nothing was
     saved and less than 5 s passed; status screens and the leave-page check still get a fresh count. */
  var PC = { r: -1, t: 0, n: 0 };
  function pendingCount(fresh) {
    var rv = window.__twDataRev || 0, now = Date.now();
    if (!fresh && PC.r === rv && now - PC.t < 5000) return PC.n;
    PC.n = pendingCount2(); PC.r = rv; PC.t = Date.now(); return PC.n;
  }
  function pendingCount2() {
    var n = 0;
    try { Object.keys(DB).forEach(function (c) { if (!skipCol(c) && shadow[c]) n += localDiff(c).n; }); } catch (e) {}
    return n;
  }
  return {
    init: init,
    schedule: schedule,
    applyIncoming: applyIncoming,
    syncNow: function (cols) {
      (cols || []).forEach(function (c) { forceCols[c] = 1; });
      if (timer) { clearTimeout(timer); timer = null; }
      return runSync();
    },
    allowMassChange: function (ms) { massDeleteAllowedUntil = Date.now() + (ms || 300000); blockedWarned = {}; },
    pendingCount: pendingCount,
    isConnected: function () { return connected; },
    status: function () { return { connected: connected, running: running, pending: pendingCount(), lastSyncAt: lastSyncAt, lastError: lastError, shadowCollections: Object.keys(shadow).length }; },
    itemKey: itemKey,
    /* 9.99.77: put-back clears the "deleted" marks of the records it brings back, so no device removes them again */
    unTomb: function (col, items) { var ks = (items || []).map(function (it) { return encKey(itemKey(it)); }); if (!ks.length) return Promise.resolve(); var upd = {}; ks.forEach(function (k) { upd[k] = null; if (tombs[col]) delete tombs[col][k]; }); try { return FB_DB.ref(META_ROOT + '/tombstones/' + col).update(upd).catch(function () {}); } catch (e) { return Promise.resolve(); } },
    hashOf: hashOf,
    clean: clean,
    afterIncomingRender: afterIncomingRender,
    tooLarge: function () { return tooLarge; },
    _shadow: function () { return shadow; },
    _base: function () { return { b: BASE, h: BASEH }; }
  };
})();
window.TWSync = TWSync;
['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, function (e) { if (e.isTrusted) window.__twLastHuman = Date.now(); }, true); });


function initFirebase() {
  try {
    // If the Firebase SDK failed to load (offline / file://), skip silently
    if (typeof firebase === 'undefined' || window.__fbLoadError) {
      console.warn('TugWatch: Firebase SDK not loaded — running in offline/local mode.');
      FB_READY = false;
      return;
    }
    // Check if config has been set up
    if (FIREBASE_CONFIG.apiKey === 'YOUR_API_KEY') {
      console.warn('TugWatch: Firebase not configured yet. Running in offline mode.');
      FB_READY = false;
      return;
    }
    if (!firebase.apps.length) {
      FB_APP = firebase.initializeApp(FIREBASE_CONFIG);
    } else {
      FB_APP = firebase.apps[0];
    }
    FB_AUTH = firebase.auth();
    FB_DB   = firebase.database();
    try { FB_STORAGE = firebase.storage(); } catch(e){ FB_STORAGE = null; console.warn('Firebase Storage unavailable:', e); }
    FB_READY = true;
    console.log('TugWatch: Firebase initialized ✓');
    try { TWSync.init(); } catch(e) { console.warn('TWSync init failed', e); }
    // Pre-fetch accounts from cloud so new browsers have immediate credentials
    loadFromFirebase(function(){
      if (typeof ensureAccountsMigrated === 'function') ensureAccountsMigrated();
    });

    // Set persistence to LOCAL (stays logged in across browser sessions)
    FB_AUTH.setPersistence(firebase.auth.Auth.Persistence.LOCAL);

    // Listen for auth state changes
    FB_AUTH.onAuthStateChanged(function(user) {
      try { twRootKeeper(!!user); } catch (e) {}
      if (!window.__twAuthChecked) { window.__twAuthChecked = true; setTimeout(function(){ try { twVerifySecureSession(); } catch(e){} }, 2500); }
      if (user) {
        console.log('Firebase auth state: signed in as', user.email);
      } else {
        console.log('Firebase auth state: signed out');
      }
    });
  } catch(e) {
    console.error('Firebase init failed:', e);
    FB_READY = false;
  }
}

/* ══════════════════════════════════════════════════════════
   1. AUTOMATED CERTIFICATE EXPIRY EMAIL & DIGEST ALERTS
   ══════════════════════════════════════════════════════════ */
function checkAndSendCertificateEmailAlerts() {
  if (!DB.certs || !Array.isArray(DB.certs)) return;
  var todayStr = new Date().toISOString().slice(0, 10);
  var lastSent = localStorage.getItem('tw_last_email_alert_date');
  if (lastSent === todayStr) return;

  var expiring = [];
  DB.certs.forEach(function(c) {
    if (c && c.expiry) {
      var days = daysLeft(c.expiry);
      if (days <= 30) {
        expiring.push({ vessel: vname(c.vessel), cert: c.name, days: days, expiry: c.expiry });
      }
    }
  });

  /* 9.99.23: once a day for the whole company (it was once per device, so every admin's computer added its own copy) */
  if (!window.CU || (CU.role !== 'master' && CU.role !== 'admin')) return;
  if ((DB.notifications || []).some(function (n) { return n && n.date === todayStr && /Certificate Expiry Alert Digest/.test(n.title || ''); })) { localStorage.setItem('tw_last_email_alert_date', todayStr); return; }
  if (expiring.length > 0) {
    localStorage.setItem('tw_last_email_alert_date', todayStr);
    var bodyText = 'TugWatch Expiry Alert (' + todayStr + '):\n\n' + expiring.map(function(x) {
      return '• [' + x.vessel + '] ' + x.cert + ' — ' + (x.days < 0 ? 'EXPIRED' : x.days + ' days remaining') + ' (' + fmtDate(x.expiry) + ')';
    }).join('\n');

    DB.notifications = DB.notifications || [];
    DB.notifications.push(meta({
      id: uid(), title: '✉ Daily Certificate Expiry Alert Digest Generated',
      body: bodyText, type: 'alert', read: false, date: todayStr
    }));
    saveDB();
    console.log('TugWatch: Certificate expiry alert digest generated for ' + expiring.length + ' item(s)');
  }
}

/* ══════════════════════════════════════════════════════════
   2. OFFLINE SYNC QUEUE FOR LOW-CONNECTIVITY MARINERS
   ══════════════════════════════════════════════════════════ */
function getOfflineSyncQueue() {
  try {
    var raw = localStorage.getItem('tw_offline_queue');
    return raw ? JSON.parse(raw) : [];
  } catch(e) { return []; }
}

function saveOfflineSyncQueue(queue) {
  try { localStorage.setItem('tw_offline_queue', JSON.stringify(queue)); } catch(e) {}
}

function queueOfflineAction(actionType, collection, payload) {
  var queue = getOfflineSyncQueue();
  queue.push({
    id: uid(), ts: Date.now(), action: actionType, collection: collection, payload: payload,
    by: CU ? CU.name : 'Captain'
  });
  saveOfflineSyncQueue(queue);
  console.log('TugWatch: Action queued for offline sync:', actionType, collection);
  updateOfflineSyncUI();
}

function flushOfflineSyncQueue() {
  // Offline edits are now tracked automatically by TWSync (record-level diff) and pushed on reconnect.
  var queue = getOfflineSyncQueue();
  if (!FB_READY || !FB_DB) return;
  TWSync.syncNow().then(function(ok){
    if (ok && queue && queue.length) {
      localStorage.removeItem('tw_offline_queue');
      if (typeof toast === 'function') toast('⚡ Reconnected! Offline changes synced to cloud ✓', 'var(--ok)');
    }
    updateOfflineSyncUI();
  });
}

function updateOfflineSyncUI() {
  var queue = getOfflineSyncQueue();
  var banner = document.getElementById('tw-offline-banner');
  if (queue.length > 0) {
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'tw-offline-banner';
      banner.style.cssText = 'position:fixed;bottom:14px;right:14px;z-index:99999;background:var(--s2);color:var(--t1);border:1px solid var(--accent);border-radius:8px;padding:8px 14px;font-size:11px;font-weight:600;box-shadow:0 4px 14px rgba(0,0,0,0.3);display:flex;align-items:center;gap:8px';
      document.body.appendChild(banner);
    }
    banner.innerHTML = '📡 Offline Mode — <strong>' + queue.length + ' change(s) queued</strong>';
    banner.style.display = 'flex';
  } else if (banner) {
    banner.style.display = 'none';
  }
}

window.addEventListener('online', function() { flushOfflineSyncQueue(); });

/* ══════════════════════════════════════════════════════════
   3. DAILY AUTOMATED CLOUD BACKUP
   ══════════════════════════════════════════════════════════ */
function checkAndPerformDailyCloudBackup() {
  if (!FB_READY || !FB_STORAGE) return;
  if (!CU || !(CU.role === 'master' || CU.role === 'admin')) return;
  var todayStr = new Date().toISOString().slice(0, 10);
  var lastBackup = localStorage.getItem('tw_last_cloud_backup_date');
  if (lastBackup === todayStr) return;

  try {
    var dataStr = JSON.stringify(twLiveDataOnly());
    var blob = new Blob([dataStr], { type: 'application/json' });
    var backupPath = 'tugwatch/daily-json-backups/tugwatch_backup_' + todayStr + '.json';
    var ref = FB_STORAGE.ref(backupPath);
    ref.put(blob).then(function() {
      localStorage.setItem('tw_last_cloud_backup_date', todayStr);
      console.log('TugWatch: Daily automated backup created at ' + backupPath + ' ✓');
    }).catch(function(e) { console.warn('Daily cloud backup error:', e); });
  } catch(e) { console.warn('Daily backup failed:', e); }
}

function downloadFullDatabaseBackup() {
  var dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(DB, null, 2));
  var a = document.createElement('a');
  a.setAttribute("href", dataStr);
  a.setAttribute("download", "tugwatch_backup_" + new Date().toISOString().slice(0, 10) + ".json");
  document.body.appendChild(a);
  a.click();
  a.remove();
  if (typeof toast === 'function') toast('Database backup downloaded ✓', 'var(--ok)');
}

/* ══════════════════════════════════════════════════════════
   4. MULTI-CAPTAIN SIMULTANEOUS EDITING PROTECTION
   ══════════════════════════════════════════════════════════ */
function setupGranularRealtimeListeners() {
  if (!FB_READY || !FB_DB) return;
  try { if (FB_AUTH && FB_AUTH.currentUser) twRootKeeper(true); } catch (e) {}
  // Detach prior listeners to avoid duplicate callbacks
  if (Array.isArray(FB_LISTENERS)) {
    FB_LISTENERS.forEach(function(ref) { try { ref.off(); } catch(e){} });
    FB_LISTENERS = [];
  }
  try { __twWatchReset(); } catch (e) {}
  // Complete list of all 75+ system collections for 100% full multi-PC realtime replication
  var syncCollections = [
    // Fleet & Maritime Assets
    'vessels', 'crew', 'certs', 'maint', 'defs', 'voyages', 'spares',
    // Fuel & Engineering
    'bunkerReceipts', 'hsd', 'runningHoursConfig',
    // Materials & Procurement
    'materials', 'requests', 'stockMoves', 'equipMoves', 'partSpecs', 'workOrders',
    'purchaseOrders', 'vesselPOs', 'vendors', 'purchases', 'equipChanges',
    // Accounts & Finance
    'companies', 'accounts', 'users', 'dynamicAdmins', 'salaries', 'salary_settings',
    'paymentAdvices', 'bankStatements', 'osmsInvoices', 'osmsParties', 'osmsSettings', 'ahcInvoices', 'ahcParties', 'ahcSettings', 'invoices', 'expenses', 'portDues', 'quotations', 'quotationFormats',
    // Marine Logs & Compliance
    'dorEntries', 'orbEntries', 'vtmsLog', 'vtmsDirectory', 'checklistRecords', 'checklistTemplates',
    'docSubmissions', 'docCycles', 'drydocks', 'plasticLog', 'classDieselReports', 'portalVault',
    'complianceUploads', 'complianceReminders', 'letterFormats', 'incidents',
    // Crew HR & Management
    'crewContracts', 'contractTemplates', 'crewNOK', 'crewMovements', 'exCrew',
    'leaveRecords', 'leaveBalance', 'officeStaff', 'prevOfficeStaff', 'hireRequests',
    // Logistics, Transport & Contacts
    'vehicles', 'visits', 'visitTemplates', 'contactsDir', 'voyageContacts', 'tempMasters',
    // Safety, Alerts & System
    'drillRecords', 'changeLog', 'log', 'taskList', 'vaultFolders', 'vaultDocs', 'letterheadVault', 'companyVaultLog', 'tides', 'tideCharts',
    'tideLocs', 'alertContacts', 'notifications', 'activityLog', 'loginHistory', 'threads',
    'signOnLog', 'disabledAdmins', 'adminOverrides', 'adminRequests'
  ];
  
  syncCollections.forEach(function(col) {
    var ref = twFbWatch(col, function(snapshot) {
      /* v9.9.2: merge, and only if something really changed, do one combined redraw and one delayed local save. */
      var before = TWSync.hashOf(DB[col]);
      TWSync.applyIncoming(col, snapshot.val());
      if (TWSync.hashOf(DB[col]) === before) return;
      twLiveChanged(col);
    });
    if (ref && Array.isArray(FB_LISTENERS)) FB_LISTENERS.push(ref);
  });
  console.log('TugWatch: Universal Realtime Multi-User Cloud Sync Engine Active ✓');
}

var __twLiveCols = {}, __twLiveT = null, __twIdbT = null;
/* v9.98: ONE cloud listener per collection, and bursts of changes handled once.
   Before, some collections had 2–3 listeners and every save re-read the whole collection each time
   (with big fuel logs this froze phones for seconds). Now: first value at once, later changes
   are gathered for 250 ms and only the newest is applied. */
var __twWatch = {};
/* 9.99.34: logs and notes that change with every click anyone makes are taken in every 4 s at most, not on each change —
   with several people working, they kept the app busy redrawing while you typed */
var TW_LOWP = { log: 1, activityLog: 1, changeLog: 1, loginHistory: 1, signOnLog: 1, companyVaultLog: 1 };
function twFbWatch(col, fn, onErr, persist) {
  if (__twWatch[col] || typeof FB_DB === 'undefined' || !FB_DB) return null;
  var st = __twWatch[col] = { snap: null, t: 0, n: 0, persist: !!persist };
  var ref = FB_DB.ref(window.twAdminColPath ? twAdminColPath(col) : 'tugwatch/' + col);
  if (/^tugwatch_admin\//.test(ref.toString().replace(/^https?:\/\/[^/]+\//, '')) && !(window.CU && (CU.role === 'master' || CU.role === 'admin'))) { delete __twWatch[col]; return null; }
  ref.on('value', function (snap) {
    st.snap = snap; if (st.t) return;
    st.t = setTimeout(function () { st.t = 0; var x = st.snap; st.snap = null; if (!x) return; try { fn(x); } catch (e) { console.warn('sync ' + col, e); } }, st.n++ ? (TW_LOWP[col] ? 4000 : 250) : 0);
  }, onErr || function () {});
  st.ref = ref; return ref;
}
function __twWatchReset() { Object.keys(__twWatch).forEach(function (k) { var st = __twWatch[k]; if (!st.persist) { clearTimeout(st.t); delete __twWatch[k]; } }); }
window.twFbWatch = twFbWatch; window.__twWatchList = function () { return Object.keys(__twWatch); };
function twLiveChanged(col) {
  __twLiveCols[col] = 1; (window.__twInCols = window.__twInCols || {})[col] = 1; try { if (window.twSyncSeen) twSyncSeen(col); } catch (e) {}
  clearTimeout(__twIdbT); __twIdbT = setTimeout(function () { try { if (typeof saveToIDB === 'function') saveToIDB(DB); } catch (e) {} }, 4000);
  if (__twLiveT) return;
  __twLiveT = setTimeout(function () {
    __twLiveT = null; var cols = __twLiveCols; __twLiveCols = {};
    try { if ((cols.accounts || cols.users) && typeof renderUnifiedAccountsTable === 'function') renderUnifiedAccountsTable(); } catch (e) {}
    try { if (typeof updateDashCounts === 'function') updateDashCounts(); } catch (e) {}
    try { TWSync.afterIncomingRender(); } catch (e) {}
  }, 700);
}
window.twLiveChanged = twLiveChanged;

// Initialize Firebase & Production Features when page loads
document.addEventListener('DOMContentLoaded', function() {
  try { if (typeof loadDB === 'function') loadDB(); } catch (e) { console.warn('loadDB', e); }   // v9.8: saved data first
  initFirebase();
  restoreUserSession();
  setTimeout(function() {
    checkAndSendCertificateEmailAlerts();
    checkAndPerformDailyCloudBackup();
    flushOfflineSyncQueue();
    setupGranularRealtimeListeners();
  }, 800);
});

/* ── 9.68: one permanent live connection to the whole data root ───────────────
   With it, Firebase keeps one copy of the data on the device and serves every
   other read and live feed under /tugwatch from that copy (no second download),
   then sends only the changes. Before, a fresh open could download the same data
   several times (one big read + ~120 section feeds + re-attaching after sign-in). */
var __twKeeper = null, __twKeeperTry = 0;
function twRootKeeper(on) {
  if (!FB_READY || !FB_DB) return;
  if (!on) { if (__twKeeper) { try { __twKeeper.off('value'); } catch (e) {} __twKeeper = null; } return; }
  if (__twKeeper) return;
  __twKeeper = FB_DB.ref('tugwatch');
  __twKeeper.on('value', function () { __twKeeperTry = 0; window.__twKeeperLive = true; }, function (err) {
    window.__twKeeperLive = false; __twKeeper = null;
    console.warn('TugWatch: root feed stopped (' + (err && (err.code || err.message)) + ') — retrying');
    setTimeout(function () { if (FB_AUTH && FB_AUTH.currentUser) twRootKeeper(true); }, Math.min(60000, 3000 * (++__twKeeperTry)));
  });
}
window.twRootKeeper = twRootKeeper;

/* ── Firebase DB path helpers ──────────────────────────── */
function fbPath(collection) {
  // All TugWatch data is stored under /tugwatch/ in Firebase (9.99.68: admin-only lists under /tugwatch_admin/data/)
  return window.twAdminColPath ? twAdminColPath(collection) : 'tugwatch/' + collection;
}

/* ══════════════════════════════════════════════════════════════
   UNLIMITED ATTACHMENTS — Firebase Storage upload helper
   Uploads a File to Firebase Storage and returns a download URL.
   Falls back to base64 (legacy 5MB-limited) only when offline.
   Usage:
     uploadAttachment(file, 'vessels/v1/certs', function(result){
        // result = { url, name, type, size, storage:'cloud'|'local', path }
     }, function(pct){ ...progress 0-100... });
══════════════════════════════════════════════════════════════ */
function uploadAttachment(file, folder, onDone, onProgress) {
  if (!file) { if (onDone) onDone(null); return; }
  folder = (folder || 'misc').replace(/[^a-zA-Z0-9/_-]/g, '_');

  // CLOUD PATH — Firebase Storage connected -> unlimited
  if (FB_READY && FB_STORAGE) {
    try {
      var safeName = Date.now() + '_' + (file.name || 'file').replace(/[^a-zA-Z0-9._-]/g, '_');
      var path = 'tugwatch/attachments/' + folder + '/' + safeName;
      var ref = FB_STORAGE.ref(path);
      var task = ref.put(file);
      task.on('state_changed',
        function(snap){ if (onProgress) onProgress(Math.round(snap.bytesTransferred / snap.totalBytes * 100)); },
        function(err){
          console.error('Storage upload failed, falling back to base64:', err);
          _uploadAsBase64(file, onDone);
        },
        function(){
          ref.getDownloadURL().then(function(url){
            var _ext = ((file.name || '').match(/\.(\w{2,5})$/) || [])[1];
            if (_ext) url = url + '#.' + _ext.toLowerCase();
            if (onDone) onDone({ url:url, data:url, name:file.name, type:file.type, size:file.size, storage:'cloud', path:path });
          }).catch(function(err){
            console.error('getDownloadURL failed, falling back:', err);
            _uploadAsBase64(file, onDone);
          });
        }
      );
      return;
    } catch(e) {
      console.error('Storage upload threw, falling back to base64:', e);
      _uploadAsBase64(file, onDone);
      return;
    }
  }

  // OFFLINE FALLBACK — base64 in DB (subject to 5MB localStorage cap)
  _uploadAsBase64(file, onDone);
}

function _uploadAsBase64(file, onDone) {
  var reader = new FileReader();
  reader.onload = function(e){
    if (onDone) onDone({ url:e.target.result, data:e.target.result, name:file.name, type:file.type, size:file.size, storage:'local', path:null });
  };
  reader.onerror = function(){ if (onDone) onDone(null); };
  reader.readAsDataURL(file);
}

/* Delete a cloud attachment when its record is removed (best-effort) */
function deleteAttachment(att) {
  // Cloud files are kept (backups, restore points and the recycle bin still point to them)
  if (false && att && att.storage === 'cloud' && att.path && FB_READY && FB_STORAGE) {
    try { FB_STORAGE.ref(att.path).delete().catch(function(){}); } catch(e){}
  }
}

/* Scan any record for cloud-stored files and free them (best-effort) */
function freeCloudFiles(rec) {
  // Disabled on purpose: deleting cloud files would break backups, restore points and undo.
  return;
  if (!rec || typeof rec !== 'object' || !FB_READY || !FB_STORAGE) return;
  try {
    // direct path-based attachment
    if (rec.path && rec.storage === 'cloud') { try { FB_STORAGE.ref(rec.path).delete().catch(function(){}); } catch(e){} }
    if (rec.filePath && rec.fileStorage === 'cloud') { try { FB_STORAGE.ref(rec.filePath).delete().catch(function(){}); } catch(e){} }
    // any string field that is a firebase storage URL
    Object.keys(rec).forEach(function(k){
      var val = rec[k];
      if (typeof val === 'string' && val.indexOf('firebasestorage.googleapis.com') !== -1) {
        try { FB_STORAGE.refFromURL(val).delete().catch(function(){}); } catch(e){}
      } else if (Array.isArray(val)) {
        val.forEach(function(item){ if (item && typeof item === 'object') freeCloudFiles(item); });
      }
    });
  } catch(e) { console.warn('freeCloudFiles:', e); }
}

/* ── Sync DB to Firebase ───────────────────────────────── */
function syncToFirebase(collection, data) {
  if (!FB_READY || !FB_DB) return;
  if (typeof TWSync !== 'undefined') { TWSync.syncNow([collection]); return; }
  try {
    FB_DB.ref(fbPath(collection)).set(data)
      .then(function(){ console.log('Synced:', collection); })
      .catch(function(e){ console.warn('Firebase sync error:', collection, e.message); });
  } catch(e) {
    console.warn('Firebase sync error:', e);
  }
}


/* ── UNIVERSAL 1-CLICK CLOUD SYNC (safe merge, never overwrites others' data) ── */
function pushAllLocalDataToCloud(silent) {
  if (!FB_READY || !FB_DB) { if (!silent && typeof toast === 'function') toast('Cloud not connected — data is saved on this device and will sync when online.', 'var(--warn)'); return Promise.resolve(false); }
  var acc = (typeof TWSync !== 'undefined') ? ['accounts','users','dynamicAdmins'] : [];
  return TWSync.syncNow(acc).then(function(ok){
    if (!silent && typeof toast === 'function') toast(ok ? 'Cloud Database Synced ✓ All PCs & Staff now have latest data' : 'Sync will retry automatically (offline or busy)', ok ? 'var(--ok)' : 'var(--warn)');
    return ok;
  });
}
window.pushAllLocalDataToCloud = pushAllLocalDataToCloud;

/* ── Per-collection sync request (record-level merge via TWSync) ─────────── */
function syncCollectionToCloud(col) {
  if (!col) return;
  if (typeof TWSync === 'undefined') return;
  TWSync.syncNow([col]);
}
window.syncCollectionToCloud = syncCollectionToCloud;

var FB_SYNC_PENDING = false;
var _cloudHydrated = false;

function saveToFirebase() {
  // Record-level, merge-based cloud save (see TWSync). Debounced; safe to call often.
  if (!FB_READY || !FB_DB) return;
  if (typeof TWSync !== 'undefined') TWSync.schedule();
  if (typeof TWAuth !== 'undefined') TWAuth.scheduleReconcile();
}

/* ── Safe Array Converter (Handles Firebase Object vs Array) ── */
function safeArrayExtract(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val.filter(function(x){ return x && typeof x === 'object'; });
  if (typeof val === 'object') return Object.values(val).filter(function(x){ return x && typeof x === 'object'; });
  return [];
}

/* ── Load DB from Firebase ─────────────────────────────── */
function loadFromFirebase(callback) {
  if (!FB_READY || !FB_DB) { if (callback) callback(false); return; }
  /* v9.8: merge the cloud only after this device's own saved data has fully loaded */
  if (window.__twLocalReady === false) { var __w0 = Date.now(); var __wt = setInterval(function () { if (window.__twLocalReady !== false || Date.now() - __w0 > 16000) { clearInterval(__wt); loadFromFirebase(callback); } }, 100); return; }
  
  FB_DB.ref('tugwatch').once('value')
    .then(function(snapshot) {
      var data = snapshot.val();
      if (data && typeof data === 'object') {
        var arrayCollections = [
          'accounts', 'users', 'dynamicAdmins',
          'vessels', 'crew', 'certs', 'maint', 'defs', 'voyages', 'spares',
          'bunkerReceipts', 'materials', 'requests', 'stockMoves', 'equipMoves', 'partSpecs', 'workOrders',
          'purchaseOrders', 'vesselPOs', 'vendors', 'purchases', 'equipChanges', 'salaries', 'salary_settings',
          'paymentAdvices', 'bankStatements', 'invoices', 'expenses', 'portDues', 'quotations', 'quotationFormats',
          'dorEntries', 'orbEntries', 'vtmsLog', 'vtmsDirectory', 'checklistRecords', 'checklistTemplates',
          'docSubmissions', 'docCycles', 'drydocks', 'plasticLog', 'classDieselReports', 'portalVault',
          'complianceUploads', 'complianceReminders', 'letterFormats', 'incidents',
          'crewContracts', 'contractTemplates', 'crewNOK', 'crewMovements', 'exCrew',
          'leaveRecords', 'officeStaff', 'prevOfficeStaff', 'hireRequests', 'vehicles', 'visits', 'visitTemplates',
          'contactsDir', 'voyageContacts', 'tempMasters', 'drillRecords', 'changeLog', 'log', 'taskList',
          'vaultFolders', 'vaultDocs', 'letterheadVault', 'companyVaultLog', 'tideCharts', 'tideLocs', 'alertContacts', 'notifications',
          'activityLog', 'loginHistory', 'threads', 'signOnLog', 'disabledAdmins', 'adminRequests', 'companies'
        ];
        
        // SAFE MERGE of every cloud collection with local data (pending offline edits are kept)
        Object.keys(data).forEach(function(key) {
          if (key === 'backups') return; // disaster-recovery snapshots live outside the live data
          if (key === 'adminOverrides' && DB.adminOverrides && typeof DB.adminOverrides === 'object' && !TWSync._shadow()[key]) {
            DB.adminOverrides = Object.assign({}, data.adminOverrides || {}, DB.adminOverrides || {});
          }
          TWSync.applyIncoming(key, data[key]);
        });
        if (DB.backups) { try { delete DB.backups; } catch(e){} }
        if (typeof twMigrateLegacyCloudBackups === 'function') twMigrateLegacyCloudBackups(data);

        if (typeof ensureAccountsMigrated === 'function') ensureAccountsMigrated();
        sanitizeDB();
        _cloudHydrated = true;
        saveDB();
        TWSync.schedule(100);

        // KICK-OUT PROTECTION: If active user was deleted from cloud, sign them out immediately
        if (_cloudHydrated && CU && CU.role !== 'master' && (CU.username||'').toUpperCase() !== 'FARAZ') {
          var allActiveAccs = (safeArrayExtract(DB.accounts) || []).concat(safeArrayExtract(DB.users) || []);
          if (allActiveAccs.length > 0) {
            var isCurrentAlive = allActiveAccs.some(function(a){
              return a && (a.username||'').toUpperCase() === (CU.username||'').toUpperCase();
            });
            if (!isCurrentAlive) {
              console.warn('TugWatch: Active account @' + CU.username + ' was deleted by admin. Force signing out.');
              doLogout();
              toast('This account has been deleted or deactivated by the Fleet Administrator.', 'var(--err)');
              return;
            }
          }
        }
        if (typeof updateRoleVisibility === 'function') updateRoleVisibility();
        if (typeof renderUnifiedAccountsTable === 'function') renderUnifiedAccountsTable();
        if (typeof renderUsers === 'function') renderUsers();
        if (typeof renderDashboard === 'function') renderDashboard();
  // Ensure default page is dashboard — only on first load; never yank the user off the page they are on
  if (!document.querySelector('.page.on')) {
  document.querySelectorAll('.nav-item').forEach(function(n){ n.classList.remove('on'); });
  document.querySelectorAll('.page').forEach(function(p){ p.classList.remove('on'); });
  var dashNav = document.querySelector('.nav-item[data-page="dashboard"]');
  if (dashNav) dashNav.classList.add('on');
  var dashPage = document.getElementById('p-dashboard');
  if (dashPage) dashPage.classList.add('on');
  }
        console.log('TugWatch: Loaded & Merged from Firebase ✓', Object.keys(data).length, 'collections');
      }
      if (callback) callback(true);
    })
    .catch(function(e) {
      console.warn('Firebase load error:', e);
      if (callback) callback(false);
    });
}

/* ── Set up real-time listeners ─────────────────────────── */
function setupFirebaseListeners() {
  if (!FB_READY || !FB_DB) return;
  // Clean up existing listeners
  FB_LISTENERS.forEach(function(ref) { ref.off(); });
  FB_LISTENERS = []; try { __twWatchReset(); } catch (e) {}
  // Delegate cleanly to universal granular real-time engine with non-destructive merge
  if (typeof setupGranularRealtimeListeners === 'function') {
    setupGranularRealtimeListeners();
  }
}

/* ── Firebase Auth Login ────────────────────────────────── */
function doFirebaseLogin(email, password, callback) {
  if (!FB_READY || !FB_AUTH) { callback(null, 'Firebase not configured'); return; }
  
  FB_AUTH.signInWithEmailAndPassword(email, password)
    .then(function(cred) {
      callback(cred.user, null);
    })
    .catch(function(e) {
      var msg = 'Login failed';
      if (e.code === 'auth/wrong-password' || e.code === 'auth/invalid-credential') msg = 'Incorrect password';
      if (e.code === 'auth/user-not-found') msg = 'User not found';
      if (e.code === 'auth/too-many-requests') msg = 'Too many attempts — try again later';
      if (e.code === 'auth/invalid-email') msg = 'Invalid email address';
      callback(null, msg);
    });
}

/* ── Firebase Auth Logout ───────────────────────────────── */
function doFirebaseLogout() {
  if (FB_READY && FB_AUTH) {
    // Remove listeners
    FB_LISTENERS.forEach(function(ref) { ref.off(); });
    FB_LISTENERS = []; try { __twWatchReset(); } catch (e) {}
    FB_AUTH.signOut();
  }
}

/* ══════════════════════════════════════════════════════════════════════
   TWAuth — SECURE LOGIN (Firebase Authentication)
   ----------------------------------------------------------------------
   • Every person gets a real Firebase Auth login. Passwords are kept by
     Google, never stored in the TugWatch database or in this file.
   • tugwatch_logins/<USERNAME> → { email, uid }   (username → login lookup)
   • tugwatch_roles/<uid>       → { role, username } (what the database rules check)
   • STAGE 1 (migration): old stored-password login still works ONCE per
     person and immediately creates their secure login. Admin/master devices
     also convert any account that still has a stored password.
   • STAGE 2 (DB.securityConfig.authOnly): only secure logins are accepted,
     stored passwords are wiped, and the locked database rules can be published.
══════════════════════════════════════════════════════════════════════ */
/* 9.99.68: no built-in fallback for NEW backups — only the backup password the Master set. The old built-in one is
   still tried when OPENING an older file, so nothing made before stays locked. Never shown on screen. */
function twBackupDefaultPass() { return (DB && DB.securityConfig && DB.securityConfig.backupPass) || ''; }
function twBackupLegacyPass() { return 'ocap' + 'tain'; }
var TW_MASTER_DEFAULT_HASH = 'pbk3:TugWatchV3:mdefault_0:355a1f4b';
var TWAuth = (function () {
  var EMAIL_DOMAIN = 'users.tugwatch.app';
  var secondary = null;
  var reconcileTimer = null, reconciling = false, lastRoleCheck = 0;

  function norm(u) { return String(u || '').trim().toUpperCase().replace(/^@/, ''); }
  function keyOf(u) { return norm(u).replace(/[.#$\/\[\]\s]/g, '_') || '_'; }
  function newEmail(u) {
    return (norm(u).toLowerCase().replace(/[^a-z0-9]/g, '') || 'user') + '.' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + '@' + EMAIL_DOMAIN;
  }
  function ready() { return typeof FB_READY !== 'undefined' && FB_READY && FB_AUTH && FB_DB; }
  function authOnly() { return !!(DB && DB.securityConfig && DB.securityConfig.authOnly) || localStorage.getItem('tw_auth_only') === '1'; }
  function isPlain(pw) { return typeof pw === 'string' && pw.length > 0 && pw.indexOf('pbk3:') !== 0 && pw.indexOf('h:') !== 0; }
  function isAdminCU() { return CU && (CU.role === 'master' || CU.role === 'admin'); }

  function timed(p, ms) {
    return Promise.race([p, new Promise(function (_, rej) { setTimeout(function () { var e = new Error('No response from cloud'); e.code = 'auth/network-request-failed'; rej(e); }, ms || 9000); })]);
  }
  function lookup(u) { return timed(FB_DB.ref('tugwatch_logins/' + keyOf(u)).once('value'), 6000).then(function (s) { return s.val(); }); }
  function roleOf(uid) { return timed(FB_DB.ref('tugwatch_roles/' + uid).once('value')).then(function (s) { return s.val(); }); }
  function provisioner() {
    if (!secondary) {
      secondary = (firebase.apps || []).filter(function (a) { return a.name === 'tw-provisioner'; })[0] || firebase.initializeApp(FIREBASE_CONFIG, 'tw-provisioner');
    }
    return secondary.auth();
  }

  /* Create a fresh secure login for a person. opts.self = the person is logging in themselves. */
  function provision(username, password, role, opts) {
    opts = opts || {};
    if (!ready()) return Promise.reject(new Error('Cloud not connected'));
    if (String(password || '').length < 6) { var e0 = new Error('Password must be at least 6 characters'); e0.code = 'auth/weak-password'; return Promise.reject(e0); }
    var email = newEmail(username), authInst = opts.self ? FB_AUTH : provisioner(), oldLogin = null;
    return lookup(username).catch(function () { return null; }).then(function (l) {
      oldLogin = l;
      return authInst.createUserWithEmailAndPassword(email, password);
    }).then(function (cred) {
      var uid = cred.user.uid, upd = {};
      upd['tugwatch_roles/' + uid] = { role: role, username: norm(username), since: Date.now(), by: opts.self ? 'self' : norm(CU && CU.username) };
      upd['tugwatch_logins/' + keyOf(username)] = { email: email, uid: uid, updatedAt: Date.now() };
      if (oldLogin && oldLogin.uid && oldLogin.uid !== uid) upd['tugwatch_roles/' + oldLogin.uid] = null;
      return FB_DB.ref().update(upd).then(function () {
        if (!opts.self) return authInst.signOut().catch(function () {});
      }).then(function () { return { uid: uid, email: email }; });
    });
  }

  function signIn(u, p) {
    return lookup(u).then(function (l) {
      if (!l || !l.email) { var e = new Error('No secure login yet'); e.code = 'tw/no-login'; throw e; }
      return timed(FB_AUTH.signInWithEmailAndPassword(l.email, p), 15000);
    }).then(function (cred) {
      return roleOf(cred.user.uid).then(function (r) {
        if (!r || !r.role) { FB_AUTH.signOut(); var e = new Error('Access removed'); e.code = 'tw/no-role'; throw e; }
        return { uid: cred.user.uid, role: r.role, username: norm(r.username || u) };
      });
    });
  }

  /* Build the session profile (never contains a password) */
  function fetchAccounts() {
    return Promise.all(['accounts', 'users', 'dynamicAdmins', 'masterName', 'masterDesig', 'masterUsername'].map(function (k) {
      return timed(FB_DB.ref('tugwatch/' + k).once('value'), 9000).then(function (s) { return [k, s.val()]; }).catch(function () { return [k, null]; });
    })).then(function (pairs) { var o = {}; pairs.forEach(function (p) { o[p[0]] = p[1]; }); return o; });
  }
  function stripSecrets(o) { var c = Object.assign({}, o); delete c.password; delete c.pass; return c; }
  function profileFor(res, cloud) {
    cloud = cloud || {};
    if (res.role === 'master') {
      return { id: 'm1', name: cloud.masterName || DB.masterName || MASTER.name || 'Faraz', username: res.username, role: 'master',
        desig: cloud.masterDesig || DB.masterDesig || MASTER.desig || 'Managing Director',
        permissions: ['all_root', 'all_operational', 'finance_process', 'task_assign', 'vault_access'], authUid: res.uid };
    }
    var all = [].concat(toArr(cloud.accounts), toArr(cloud.dynamicAdmins), toArr(cloud.users), toArr(DB.accounts), toArr(DB.dynamicAdmins), toArr(DB.users));
    var acc = all.filter(function (a) { return a && norm(a.username) === res.username; })[0];
    var p = stripSecrets(acc || { id: res.uid, name: res.username, username: res.username, permissions: [] });
    p.role = res.role; p.authUid = res.uid; p.username = res.username;
    return p;
  }
  function toArr(v) { return Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.values(v) : []); }

  /* Offline login on a device the person has used before (hash kept only on that device) */
  function rememberOffline(u, p, profile) {
    try { localStorage.setItem('tw_oc_' + keyOf(u), JSON.stringify({ h: hashPassword(p, TW_SALT_PREFIX + 'oc_' + keyOf(u) + '_' + Date.now().toString(36)), profile: stripSecrets(profile), at: Date.now() })); } catch (e) {}
  }
  function checkOffline(u, p) {
    try {
      var o = JSON.parse(localStorage.getItem('tw_oc_' + keyOf(u)) || 'null');
      if (o && o.h && checkPassword(p, o.h)) return o.profile;
    } catch (e) {}
    return null;
  }

  function changeOwnPassword(current, next) {
    var user = FB_AUTH && FB_AUTH.currentUser;
    if (!user) return Promise.reject(new Error('Please sign out and sign in again first (secure login not active on this device).'));
    var cred = firebase.auth.EmailAuthProvider.credential(user.email, current);
    return user.reauthenticateWithCredential(cred).then(function () { return user.updatePassword(next); })
      .then(function () { if (CU) rememberOffline(CU.username, next, CU); return markPwChanged(user.uid).catch(function () {}); });
  }

  /* Admin/master devices: convert stored passwords to secure logins, remove access of deleted accounts, keep roles in step */
  function scheduleReconcile(delay) {
    if (!isAdminCU()) return;
    if (reconcileTimer) clearTimeout(reconcileTimer);
    reconcileTimer = setTimeout(reconcile, delay === undefined ? 4000 : delay);
  }
  function uniqueAccounts() {
    var idx = {}, out = [];
    [].concat(toArr(DB.accounts), toArr(DB.dynamicAdmins), toArr(DB.users)).forEach(function (a) {
      if (!a || !a.username) return;
      var k = norm(a.username);
      if (!(k in idx)) { idx[k] = out.length; out.push(a); }
      else if (isPlain(a.password) && !isPlain(out[idx[k]].password)) { out[idx[k]] = a; }
    });
    return out;
  }
  function stripStoredPassword(username, note) {
    var u = norm(username);
    ['accounts', 'dynamicAdmins', 'users'].forEach(function (col) {
      toArr(DB[col]).forEach(function (a) {
        if (a && norm(a.username) === u) { a.password = ''; a.secureLogin = true; if (note) a.securityNote = note; else delete a.securityNote; }
      });
    });
  }
  function reconcile() {
    reconcileTimer = null;
    if (reconciling || !isAdminCU() || !ready() || !FB_AUTH.currentUser || !navigator.onLine) return;
    reconciling = true;
    var changed = false, chain = Promise.resolve();
    uniqueAccounts().forEach(function (a) {
      if (!isPlain(a.password)) return;
      chain = chain.then(function () {
        /* signed in themselves already (no reset by an admin since): only drop the old stored password — never replace their login */
        return lookup(a.username).catch(function () { return null; }).then(function (l) {
          if (l && l.uid && !(+a.pwResetAt > (+l.updatedAt || 0))) { stripStoredPassword(a.username); changed = true; return; } /* 9.48: only a password an admin set AFTER the current login replaces it; an old password copied back by a stale device is just removed */
          return provision(a.username, a.password, a.role === 'admin' ? 'admin' : 'staff').then(function () {
          stripStoredPassword(a.username); changed = true;
          try { audit('🔐 Secure login created for @' + norm(a.username), 'var(--ok)'); } catch (e) {}
        }).catch(function (e) {
          if (e && e.code === 'auth/weak-password') { a.securityNote = 'Password too short — set a new one (min 6 characters)'; changed = true; }
          else console.warn('Secure login for ' + a.username + ' failed:', e && (e.code || e.message));
        });
        });
      });
    });
    // every 5 min: remove access for deleted accounts, keep role in step with account role
    if (Date.now() - lastRoleCheck > 5 * 60 * 1000) {
      chain = chain.then(function () {
        lastRoleCheck = Date.now();
        return FB_DB.ref('tugwatch_logins').once('value').then(function (s) {
          var logins = s.val() || {}, byUser = {}, upd = {};
          uniqueAccounts().forEach(function (a) { byUser[keyOf(a.username)] = a; });
          var masterKey = keyOf(DB.masterUsername || MASTER.username || 'FARAZ');
          return Promise.all(Object.keys(logins).map(function (k) {
            var l = logins[k]; if (!l || !l.uid || k === masterKey) return null;
            var acc = byUser[k];
            if (!acc) { upd['tugwatch_roles/' + l.uid] = null; upd['tugwatch_logins/' + k] = null; return null; }
            var want = acc.role === 'admin' ? 'admin' : 'staff';
            if (acc.disabled || acc.active === false) { upd['tugwatch_roles/' + l.uid] = null; return null; }
            return roleOf(l.uid).then(function (r) { if (!r || r.role !== want) upd['tugwatch_roles/' + l.uid] = { role: want, username: k, since: Date.now(), by: norm(CU.username) }; });
          })).then(function () { if (Object.keys(upd).length) return FB_DB.ref().update(upd); });
        });
      }).catch(function (e) { console.warn('Role check failed:', e && e.message); });
    }
    chain.then(function () {
      reconciling = false;
      if (changed) { saveDB(); try { TWSync.syncNow(['accounts', 'users', 'dynamicAdmins']); } catch (e) {} try { renderSecurityCenter(); } catch (e) {} }
    });
  }

  /* New-password tracking: every secure login starts "must change" until the person picks their own password */
  function pwChanged(uid) { try { if (localStorage.getItem('tw_pwchg_' + uid) === '1') return Promise.resolve(true); } catch (e) {} return timed(FB_DB.ref('tugwatch_pwchanged/' + uid).once('value'), 6000).then(function (s) { var ok = !!s.val(); if (ok) try { localStorage.setItem('tw_pwchg_' + uid, '1'); } catch (e) {} return ok; }); }
  function markPwChanged(uid) { try { localStorage.setItem('tw_pwchg_' + uid, '1'); } catch (e) {} var v = { at: Date.now(), username: CU ? norm(CU.username) : '' }, ref = FB_DB.ref('tugwatch_pwchanged/' + uid); return ref.set(v).catch(function () { return new Promise(function (r) { setTimeout(r, 3000); }).then(function () { return ref.set(v); }); }).catch(function (e) { console.warn('pwchanged flag not saved', e && e.message); }); }

  /* Status for the Security Center */
  function status() {
    if (!ready()) return Promise.resolve(null);
    return Promise.all([FB_DB.ref('tugwatch_logins').once('value'), FB_DB.ref('tugwatch_pwchanged').once('value').catch(function () { return { val: function () { return {}; } }; })]).then(function (snaps) {
      var logins = snaps[0].val() || {}, changed = snaps[1].val() || {};
      function newPw(k) { var l = logins[k]; return !!(l && l.uid && changed[l.uid]); }
      var rows = uniqueAccounts().map(function (a) {
        var k = keyOf(a.username);
        return { name: a.name || a.username, username: norm(a.username), role: a.role || 'staff', secure: !!logins[k], newPw: newPw(k), stored: isPlain(a.password) || /^(pbk3|h):/.test(a.password || ''), note: a.securityNote || '' };
      });
      var mk = keyOf(DB.masterUsername || MASTER.username || 'FARAZ');
      rows.unshift({ name: DB.masterName || MASTER.name || 'Master', username: norm(DB.masterUsername || MASTER.username || 'FARAZ'), role: 'master', secure: !!logins[mk], newPw: newPw(mk), stored: !!DB.masterPass, note: '' });
      return rows;
    });
  }

  return { pwChanged: pwChanged, markPwChanged: markPwChanged, norm: norm, keyOf: keyOf, signIn: signIn, provision: provision, fetchAccounts: fetchAccounts, profileFor: profileFor,
    rememberOffline: rememberOffline, checkOffline: checkOffline, changeOwnPassword: changeOwnPassword,
    scheduleReconcile: scheduleReconcile, reconcile: reconcile, status: status, authOnly: authOnly, isPlain: isPlain, stripSecrets: stripSecrets, ready: ready };
})();
window.TWAuth = TWAuth;

/* ── LOGIN ─────────────────────────────────────────────── */
function twLoginError(msg) {
  var err = $('l-err'); var btn = document.getElementById('login-btn');
  if (btn) { btn.textContent = 'Sign In'; btn.disabled = false; }
  if (err) { err.classList.add('on'); err.style.display = 'block'; err.textContent = msg; }
}
function twAuthErrorKind(e) {
  var c = (e && e.code) || '';
  if (c === 'auth/network-request-failed' || (typeof navigator !== 'undefined' && navigator.onLine === false)) return 'offline';
  if (c === 'auth/wrong-password' || c === 'auth/invalid-credential' || c === 'auth/invalid-login-credentials' || c === 'auth/user-not-found') return 'wrong';
  if (c === 'auth/too-many-requests') return 'locked';
  if (c === 'tw/no-login') return 'nologin';
  if (c === 'tw/no-role') return 'removed';
  if (c === 'auth/operation-not-allowed') return 'provider-off';
  if (c === 'PERMISSION_DENIED' || /permission/i.test(String(e && e.message))) return 'denied';
  return 'other';
}
async function doLogin() {
  var u = TWAuth.norm(val('l-user'));
  var p = String(val('l-pass') || '').trim();
  var err = $('l-err');
  if (err) { err.classList.remove('on'); err.style.display = 'none'; }
  if (!u || !p) { twLoginError('Please enter your user ID and password.'); return; }
  try { sessionStorage.removeItem('tw_session_user'); sessionStorage.removeItem('tw_session'); } catch (e) {}
  var btn = document.getElementById('login-btn');
  if (btn) { btn.textContent = 'Verifying…'; btn.disabled = true; }

  var kind = 'unavailable';
  if (navigator.onLine === false) kind = 'offline';
  // A. Secure login (Firebase Authentication)
  if (TWAuth.ready() && kind !== 'offline') {
    try {
      var res = await TWAuth.signIn(u, p);
      var cloud = await TWAuth.fetchAccounts();
      var profile = TWAuth.profileFor(res, cloud);
      var mustChange = !(await TWAuth.pwChanged(res.uid).catch(function () { return true; }));
      TWAuth.rememberOffline(u, p, profile);
      localStorage.setItem('tw_secure_login_seen', '1');
      if (btn) { btn.textContent = 'Sign In'; btn.disabled = false; }
      completeLoginSuccess(profile);
      if (mustChange) setTimeout(function () { twForceNewPassword(p); }, 600);
      return;
    } catch (e) { kind = twAuthErrorKind(e); console.warn('Secure login:', e && (e.code || e.message)); }
  }
  if (kind === 'wrong') { twLoginError('Incorrect user ID or password. Passwords are case-sensitive (A ≠ a). If you set a new password on another device, use the new one. Forgot it? Ask the Master to reset it.'); return; }
  if (kind === 'locked') { twLoginError('Too many attempts. Please wait a few minutes and try again.'); return; }
  if (kind === 'removed') { twLoginError('This account no longer has access. Contact the Fleet Administrator.'); return; }

  // B. No internet: allow people who have signed in on THIS device before
  if (kind === 'offline' || kind === 'unavailable') {
    var cached = TWAuth.checkOffline(u, p);
    if (cached) { if (btn) { btn.textContent = 'Sign In'; btn.disabled = false; } toast('📡 Offline sign-in — data will sync when back online', 'var(--warn)'); completeLoginSuccess(cached); return; }
  }

  // C. STAGE 1 ONLY: one-time login with the old stored password, then create the secure login
  if (TWAuth.authOnly()) {
    twLoginError(kind === 'offline' || kind === 'unavailable' ? 'No internet. Sign in once online on this device first.' : 'Invalid user ID or password.');
    return;
  }
  var dataset = DB;
  if (TWAuth.ready() && kind !== 'offline') {
    try {
      var c2 = await TWAuth.fetchAccounts();
      if (!c2.accounts && !c2.users && !c2.dynamicAdmins) throw new Error('no cloud data');
      var mp = await Promise.race([FB_DB.ref('tugwatch/masterPass').once('value').then(function (s) { return s.val(); }), new Promise(function (r) { setTimeout(function () { r(null); }, 8000); })]).catch(function () { return null; });
      dataset = Object.assign({}, DB, { accounts: c2.accounts || DB.accounts, users: c2.users || DB.users, dynamicAdmins: c2.dynamicAdmins || DB.dynamicAdmins,
        masterPass: mp || DB.masterPass, masterUsername: c2.masterUsername || DB.masterUsername, masterName: c2.masterName || DB.masterName });
    } catch (e) {}
  }
  var found = findUserInDataset(dataset, u, p);
  if (!found) { twLoginError(kind === 'offline' ? 'No internet, and this device has no saved login for this user.' : 'Incorrect user ID or password. Passwords are case-sensitive (A ≠ a). If you set a new password on another device, use the new one.'); return; }
  var role = found.role === 'master' ? 'master' : (found.role === 'admin' ? 'admin' : 'staff');
  if (TWAuth.ready() && kind === 'nologin') {
    try {
      if (btn) btn.textContent = 'Securing your account…';
      var created = await TWAuth.provision(u, p, role, { self: true });
      found = TWAuth.profileFor({ uid: created.uid, role: role, username: u }, await TWAuth.fetchAccounts());
      TWAuth.rememberOffline(u, p, found);
      var _oldP = p;
      setTimeout(function () { twForceNewPassword(_oldP); }, 900);
    } catch (e) {
      console.warn('Self-migration failed:', e && (e.code || e.message));
      if (e && e.code === 'auth/weak-password') setTimeout(function () { uiAlert('Your password is too short for secure sign-in. Please change it now (minimum 6 characters) using the 🔒 button next to your name.'); }, 1500);
      if (e && e.code === 'auth/operation-not-allowed' && role === 'master') setTimeout(function () { uiAlert('Secure sign-in is not switched on yet.\n\nFirebase console → Authentication → Sign-in method → enable "Email/Password".'); }, 1500);
    }
  }
  if (btn) { btn.textContent = 'Sign In'; btn.disabled = false; }
  completeLoginSuccess(TWAuth.stripSecrets(found));
}

/* ── FORCED NEW PASSWORD (old passwords were visible in the public code history) ── */
function twForceNewPassword(oldPw) {
  if (!CU || !FB_AUTH || !FB_AUTH.currentUser || document.getElementById('tw-force-pw')) return;
  var m = document.createElement('div'); m.className = 'overlay on'; m.id = 'tw-force-pw'; m.style.zIndex = '200000';
  m.innerHTML = '<div class="modal" style="max-width:420px">'
    + '<div class="modal-hdr"><div class="modal-title">🔐 Choose a new password</div></div>'
    + '<div style="font-size:12.5px;line-height:1.6;color:var(--t2);margin-bottom:12px">For security, everyone must set a <strong>new personal password</strong> now. Your old password can no longer be used.</div>'
    + '<div class="fg"><label class="fl">New password (min 8 characters)</label><input class="fi" type="password" id="tw-fp-new" autocomplete="new-password"/></div>'
    + '<div class="fg"><label class="fl">Type it again</label><input class="fi" type="password" id="tw-fp-again" autocomplete="new-password"/></div>'
    + '<div id="tw-fp-err" style="color:var(--err);font-size:12px;min-height:16px;margin:4px 0"></div>'
    + '<div style="display:flex;gap:8px;margin-top:6px"><button class="btn btn-ghost" style="flex:1" onclick="doLogout()">Sign out</button>'
    + '<button class="btn btn-primary" style="flex:2" id="tw-fp-save">Save new password</button></div></div>';
  document.body.appendChild(m);
  var err = function (t) { document.getElementById('tw-fp-err').textContent = t; };
  document.getElementById('tw-fp-save').onclick = function () {
    var a = document.getElementById('tw-fp-new').value, b = document.getElementById('tw-fp-again').value;
    var weak = ['ocaptain', '123456', '12345678', 'password', 'ems@avesh', 'admin123', 'staff123', 'tugwatch', 'saarvin'];
    if (a.length < 8) return err('Use at least 8 characters.');
    if (a !== b) return err('The two passwords do not match.');
    if (a === oldPw || weak.indexOf(a.toLowerCase()) >= 0) return err('Choose a new password that is not your old one.');
    var btn = document.getElementById('tw-fp-save'); btn.disabled = true; btn.textContent = 'Saving…';
    var user = FB_AUTH.currentUser;
    user.updatePassword(a).catch(function (e) {
      if (e && e.code === 'auth/requires-recent-login' && oldPw) {
        return user.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(user.email, oldPw)).then(function () { return user.updatePassword(a); });
      }
      throw e;
    }).then(function () {
      TWAuth.markPwChanged(user.uid);
    }).then(function () {
      TWAuth.rememberOffline(CU.username, a, CU);
      m.remove();
      try { audit(CU.name + ' set a new personal password', 'var(--ok)'); } catch (e) {}
      toast('✅ New password saved. Use it from now on.', 'var(--ok)');
    }).catch(function (e) {
      btn.disabled = false; btn.textContent = 'Save new password';
      err(e && e.code === 'auth/network-request-failed' ? 'No internet — try again when online.' : 'Could not save: ' + ((e && (e.code || e.message)) || 'error'));
    });
  };
  setTimeout(function () { var f = document.getElementById('tw-fp-new'); if (f) f.focus(); }, 100);
}
window.twForceNewPassword = twForceNewPassword;

/* Change own password (secure login) */
function doChangePassword() {
  if (!CU) { uiAlert('Not logged in'); return; }
  var current = (document.getElementById('chpw-current') || {}).value || '';
  var newPw = (document.getElementById('chpw-new') || {}).value || '';
  var confirm2 = (document.getElementById('chpw-confirm') || {}).value || '';
  if (!current) { uiAlert('Enter your current password'); return; }
  var _e5 = validatePassword(newPw); if (_e5) { uiAlert(_e5); return; }
  if (newPw.length < 6) { uiAlert('Password must be at least 6 characters'); return; }
  if (newPw !== confirm2) { uiAlert('New passwords do not match'); return; }
  TWAuth.changeOwnPassword(current, newPw).then(function () {
    try { if (typeof logSecurityEvent === 'function') logSecurityEvent('Password Changed', CU.username + ' (self-service)'); } catch (e) {}
    closeModal('m-change-password');
    audit(CU.name + ' changed their password', 'var(--ok)');
    toast('Password changed ✓ Use the new password next time.', 'var(--ok)');
  }).catch(function (e) {
    var k = twAuthErrorKind(e);
    uiAlert(k === 'wrong' ? 'Current password is incorrect.' : k === 'offline' ? 'You need internet to change your password.' : (e && e.message) || 'Could not change password.');
  });
}

/* Session check: people still signed in from before the upgrade must sign in once (that creates their secure login) */
function twVerifySecureSession() {
  if (!CU || !TWAuth.ready() || !navigator.onLine) return;
  var user = FB_AUTH.currentUser;
  if (!user) {
    if (localStorage.getItem('tw_auth_session_prompted') === CU.username && !TWAuth.authOnly()) return;
    localStorage.setItem('tw_auth_session_prompted', CU.username);
    try { twReauthBanner('Security upgrade: please sign out and sign in again once.'); } catch (e) {}
    return;
  }
  FB_DB.ref('tugwatch_roles/' + user.uid).once('value').then(function (s) {
    var r = s.val();
    if (!r || !r.role) { if (CU.role === 'master') { TWAuth.scheduleReconcile(3000); return; } try { twReauthBanner('Your secure sign-in needs refreshing: please sign out and sign in again.'); } catch (e) {} return; }
    if (CU.role !== r.role) { CU.role = r.role; try { sessionStorage.setItem('tw_session_user', JSON.stringify(TWAuth.stripSecrets(CU))); } catch (e) {} if (typeof updateRoleVisibility === 'function') updateRoleVisibility(); }
    TWAuth.scheduleReconcile(3000);
    if (!document.getElementById('tw-force-pw')) TWAuth.pwChanged(user.uid).then(function (ok) {
      if (!ok && !document.getElementById('tw-force-pw')) { try { twReauthBanner('Please sign out, sign in again and choose your new password.'); } catch (e) {} }
    }).catch(function () {});
  }).catch(function () {});
}


