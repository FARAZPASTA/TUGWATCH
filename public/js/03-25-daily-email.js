/* ═══════════════════════════════════════════════════════════════════════
   TugWatch v9.22.0 — daily expiry email (settings card in Master Control)
   The email itself is sent by the cloud every morning at 08:00 India time, even if
   nobody opens TugWatch. This card chooses who gets it and sends a test.
   ═══════════════════════════════════════════════════════════════════════ */
var TW_FN_BASE = 'https://asia-south1-tugwatch.cloudfunctions.net';
function twDigestCfg() { DB.masterConfig = DB.masterConfig || {}; return DB.masterConfig.digest = DB.masterConfig.digest || { on: true, days: 30, emails: [], from: '', onlyWhenNeeded: false }; }
function twDigestCard() {
  var el = document.getElementById('tw-security-center'); if (!el || !CU || !/master|admin/.test(CU.role)) return;
  var box = document.getElementById('tw-digest-box');
  if (!box) { box = document.createElement('div'); box.id = 'tw-digest-box'; var lb = document.getElementById('tw-lock-box'); (lb || el).parentNode.insertBefore(box, lb ? lb.nextSibling : el); }
  var c = twDigestCfg();
  box.innerHTML = '<div class="data-card" style="padding:14px;margin-bottom:12px"><div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><div style="font-weight:800;font-size:14px;flex:1">📧 Daily expiry email</div>'
    + '<label style="font-size:12px;display:flex;gap:6px;align-items:center"><input type="checkbox" id="tw-dg-on" ' + (c.on !== false ? 'checked' : '') + '> On</label></div>'
    + '<div style="font-size:12px;color:var(--t3);margin-bottom:10px">Every morning at 08:00 the cloud emails what has expired, what is due and which certificates or licences are missing — even if nobody opens TugWatch.</div>'
    + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
    + '<div class="fg"><label class="fl">Send from (Gmail address)</label><input class="fi" id="tw-dg-from" placeholder="yourname@gmail.com" value="' + esc(c.from || '') + '"></div>'
    + '<div class="fg"><label class="fl">Look ahead</label><select class="fi" id="tw-dg-days">' + [15, 30, 45, 60, 90].map(function (d) { return '<option value="' + d + '"' + (+c.days === d ? ' selected' : '') + '>' + d + ' days</option>'; }).join('') + '</select></div></div>'
    + '<div class="fg"><label class="fl">Send to (one email per line — you, the office…)</label><textarea class="fi" id="tw-dg-to" rows="3" placeholder="office@acemarine.in">' + esc((c.emails || []).join('\n')) + '</textarea></div>'
    + '<label style="font-size:12px;display:flex;gap:6px;align-items:center;margin:2px 0 10px"><input type="checkbox" id="tw-dg-quiet" ' + (c.onlyWhenNeeded ? 'checked' : '') + '> Only send when something is expired, missing, or due within 7 / 15 / 30 days</label>'
    + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button class="btn btn-primary btn-sm" onclick="twDigestSave()">Save</button><button class="btn btn-outline btn-sm" id="tw-dg-test" onclick="twDigestTest()">📨 Send a test now</button><span id="tw-dg-last" style="font-size:11.5px;color:var(--t3)"></span></div></div>';
  try {
    FB_DB.ref('tugwatch_meta/digest').once('value').then(function (s) {
      var m = s.val(), t = document.getElementById('tw-dg-last'); if (!t) return;
      if (!m) { t.textContent = 'Not sent yet. (The cloud part is set up once with SETUP_DAILY_EMAIL.command.)'; return; }
      var when = function (x) { return new Date(x).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); };
      t.innerHTML = m.ok ? '✅ Last sent ' + when(m.at) + ' to ' + m.to + ' · ' + (m.expired || 0) + ' expired, ' + (m.soon || 0) + ' due, ' + (m.missing || 0) + ' missing' + (m.test ? ' (test)' : '')
        : m.error ? '<span style="color:var(--err)">⚠ ' + esc(m.error) + '</span>' : m.skipped ? 'Skipped ' + when(m.skipped) + ' (' + esc(m.why || '') + ')' : '';
    }).catch(function () {});
  } catch (e) {}
}
function twDigestSave(silent) {
  var c = twDigestCfg();
  c.on = document.getElementById('tw-dg-on').checked;
  c.from = document.getElementById('tw-dg-from').value.trim();
  c.days = +document.getElementById('tw-dg-days').value || 30;
  c.emails = document.getElementById('tw-dg-to').value.split(/[\s,;]+/).map(function (e) { return e.trim(); }).filter(function (e) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e); });
  c.onlyWhenNeeded = document.getElementById('tw-dg-quiet').checked;
  if (c.from && !/@(gmail|googlemail)\.com$/i.test(c.from) && !silent) toast('Note: the sender must be a Gmail / Google Workspace address', 'var(--warn)');
  saveDB(); try { TWSync.syncNow(['masterConfig']); } catch (e) {}
  if (!silent) { toast('Daily email settings saved ✓', 'var(--ok)'); audit('Daily expiry email settings changed', 'var(--accent)'); }
  return c;
}
function twDigestTest() {
  var c = twDigestSave(true);
  if (!c.from || !c.emails.length) return uiAlert('Enter the Gmail address to send from and at least one address to send to.');
  var u = FB_AUTH && FB_AUTH.currentUser; if (!u) return uiAlert('Sign out and sign in again first (secure sign-in needed).');
  var b = document.getElementById('tw-dg-test'); if (b) { b.disabled = true; b.textContent = 'Sending…'; }
  var done = function () { if (b) { b.disabled = false; b.textContent = '📨 Send a test now'; } };
  /* settings must be in the cloud before the cloud reads them */
  (window.TWSync && TWSync.syncNow ? TWSync.syncNow(['masterConfig']) : Promise.resolve()).catch(function () {}).then(function () { return u.getIdToken(); }).then(function (tok) {
    return fetch(TW_FN_BASE + '/digestNow', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ data: {} }) });
  }).then(function (r) { return r.json().catch(function () { return { error: { message: 'HTTP ' + r.status } }; }).then(function (j) { return { r: r, j: j }; }); }).then(function (x) {
    done();
    if (x.j && x.j.result && x.j.result.sent) { toast('Test email sent to ' + x.j.result.to + ' address(es) ✓', 'var(--ok)'); twDigestCard(); return; }
    var msg = (x.j && x.j.error && x.j.error.message) || ('HTTP ' + x.r.status);
    if (x.r.status === 404) msg = 'The cloud part is not set up yet. Run SETUP_DAILY_EMAIL.command once on your Mac.';
    if (/Invalid login|535|Username and Password/i.test(msg)) msg = 'Gmail refused the app password. Create a new App Password for ' + c.from + ' and run SETUP_DAILY_EMAIL.command again.';
    uiAlert('Test email not sent:\n\n' + msg);
  }).catch(function (e) { done(); uiAlert('Test email not sent:\n\n' + (e && e.message || e) + '\n\nIf the cloud part is not set up yet, run SETUP_DAILY_EMAIL.command once.'); });
}
Object.assign(window, { twDigestCard: twDigestCard, twDigestSave: twDigestSave, twDigestTest: twDigestTest });
(function () {
  if (typeof renderSecurityCenter !== 'function') return;
  var o = renderSecurityCenter;
  renderSecurityCenter = window.renderSecurityCenter = function () { var r = o.apply(this, arguments); try { twDigestCard(); } catch (e) { console.warn(e); } return r; };
})();
