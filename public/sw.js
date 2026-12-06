/* TugWatch offline service worker
   • App pages & code: network first (always newest when online), cached copy when offline.
   • Libraries & fonts: cached after first use.
   • Cloud-stored files (PDFs/photos) you have opened: kept for offline viewing.
   • Database & sign-in traffic is never cached (handled by Firebase's own offline layer). */
var VERSION = 'tw-v9.16.0';
var APP_CACHE = VERSION + '-app';
var FILE_CACHE = 'tw-files-v1';
var PRECACHE = ['./', './index.html', './manifest.json', './css/tugwatch.css',
  './js/01-01-core-firebase-sync-login-data.js',
  './js/01-02-security-center-and-pages.js',
  './js/01-03-quotations.js',
  './js/01-04-company-profiles.js',
  './js/01-05-salary-module.js',
  './js/01-06-excel-export.js',
  './js/01-07-task-escalation-system.js',
  './js/01-08-pre-departure-pre-tow-safety-checklist.js',
  './js/01-09-bank-statement-vault-audit-panel.js',
  './js/01-10-tugwatch-keyboard-shortcuts-system.js',
  './js/02-01-master-governance-and-backup.js',
  './js/02-02-team-directory-accounts.js',
  './js/02-03-expiry-alerts-briefing-restore.js',
  './js/03-01-view-sign-print-excel.js',
  './js/03-02-formats-print-ration.js',
  './js/03-03-bulk-entry-bunker-cleanup.js',
  './js/03-04-certs-caps-ration.js',
  './js/03-05-vessel-edit-registers.js',
  './js/03-06-company-access-vehicles-chat.js',
  './js/03-07-fleet-pro.js',
  './js/03-08-mobile.js',
  './js/03-09-vessel-data-fixes.js',
  './js/03-10-ops-fixes.js',
  './js/03-11-access-requests.js',
  './js/03-12-storage-move.js',
  './js/03-13-chat-panel-folders-spec.js',
  './js/03-14-vault-explorer.js',
  './js/03-15-topbar-uploads-renewals.js',
  './js/03-16-photos-sync-health.js',
  './js/03-17-nested-folders.js',
  './js/03-18-compress-back.js',
  './js/03-19-originals.js',
  './js/03-20-fast-uploads.js',
  './js/03-21-cert-dates.js',
  './js/03-22-mobile-viewer.js',
  './js/03-23-critical-drawings-chat.js',
  './vendor/firebase-app-compat.js', './vendor/firebase-auth-compat.js', './vendor/firebase-database-compat.js',
  './vendor/firebase-storage-compat.js', './vendor/jszip.min.js', './vendor/xlsx.full.min.js', './vendor/localforage.min.js', './vendor/pdf.min.js', './vendor/pdf.worker.min.js'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(APP_CACHE).then(function (c) {
    return Promise.all(PRECACHE.map(function (u) { return c.add(new Request(u, { cache: 'reload' })).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) { if (k !== APP_CACHE && k !== FILE_CACHE) return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function networkFirst(req, fallbackUrl) {
  return fetch(req).then(function (res) {
    if (res && res.ok) { var copy = res.clone(); caches.open(APP_CACHE).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: true }).then(function (hit) { return hit || (fallbackUrl ? caches.match(fallbackUrl) : undefined) || Response.error(); });
  });
}
function cacheFirst(req, cacheName, limit) {
  return caches.open(cacheName).then(function (c) {
    return c.match(req, { ignoreSearch: cacheName === APP_CACHE }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && (res.ok || res.type === 'opaque')) {
          c.put(req, res.clone());
          if (limit) c.keys().then(function (ks) { if (ks.length > limit) c.delete(ks[0]); });
        }
        return res;
      });
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  // never cache live data or sign-in
  if (/firebaseio\.com|identitytoolkit|securetoken|googleapis\.com\/identity/.test(url.host + url.pathname)) return;
  if (url.pathname.endsWith('/version.json')) return;
  // cloud files: keep a copy after first view (path contains a content hash, so it never goes stale)
  if (url.host === 'firebasestorage.googleapis.com') { e.respondWith(cacheFirst(req, FILE_CACHE, 400)); return; }
  // fonts & CDN libraries
  if (/fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|gstatic\.com\/firebasejs/.test(url.host + url.pathname)) { e.respondWith(cacheFirst(req, APP_CACHE)); return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf('/vendor/') !== -1) { e.respondWith(cacheFirst(req, APP_CACHE)); return; }
  // the app itself (pages, js, css): newest when online, cached when offline
  if (req.mode === 'navigate') { e.respondWith(networkFirst(req, './index.html')); return; }
  e.respondWith(networkFirst(req));
});
