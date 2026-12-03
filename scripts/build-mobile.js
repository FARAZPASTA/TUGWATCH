/**
 * Builds the web bundle for the Android / iOS app into ./www
 * The phone app runs the SAME full TugWatch app as the website (public/index.html),
 * so every fix (sync engine, backups, permissions) is identical on PC and phone.
 * Excludes APK downloads, the old 6-tab mobile shell and other large/unneeded files.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'public');
const OUT = path.join(ROOT, 'www');
const SKIP = new Set(['mobile.html', 'app.js', 'desktop.html', 'downloads', '404.html', 'sw.js']);
const SKIP_EXT = new Set(['.apk', '.aab', '.zip', '.map']);

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const name of fs.readdirSync(src)) {
    if (SKIP.has(name) || name.startsWith('.') || SKIP_EXT.has(path.extname(name).toLowerCase())) continue;
    const s = path.join(src, name), d = path.join(dst, name);
    const st = fs.statSync(s);
    if (st.isDirectory()) copyDir(s, d); else fs.copyFileSync(s, d);
  }
}

fs.rmSync(OUT, { recursive: true, force: true });
copyDir(SRC, OUT);

// sanity checks
const jsDir = path.join(OUT, 'js');
const html = [fs.readFileSync(path.join(OUT, 'index.html'), 'utf8')].concat(
  fs.existsSync(jsDir) ? fs.readdirSync(jsDir).map(f => fs.readFileSync(path.join(jsDir, f), 'utf8')) : []).join('\n');
const m = html.match(/var TW_APP_VERSION = '([\d.]+)'/);
for (const t of (fs.readFileSync(path.join(OUT, 'index.html'), 'utf8').match(/<script src="js\/[^"]+"/g) || [])) {
  if (!fs.existsSync(path.join(OUT, t.slice(13, -1)))) { console.error('Missing ' + t.slice(13, -1)); process.exit(1); }
}
for (const f of ['vendor/firebase-app-compat.js', 'vendor/firebase-database-compat.js', 'vendor/jszip.min.js', 'vendor/localforage.min.js']) {
  if (!fs.existsSync(path.join(OUT, f))) { console.error('Missing ' + f + ' — the app would not work offline.'); process.exit(1); }
}
let size = 0;
(function walk(d) { for (const n of fs.readdirSync(d)) { const p = path.join(d, n); const s = fs.statSync(p); if (s.isDirectory()) walk(p); else size += s.size; } })(OUT);
console.log('✓ Mobile web bundle built in www/  (app version ' + (m ? m[1] : '?') + ', ' + (size / 1048576).toFixed(1) + ' MB)');
