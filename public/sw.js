/* TugWatch offline service worker
   • App pages & code: network first (always newest when online), cached copy when offline.
   • Libraries & fonts: cached after first use.
   • Cloud-stored files (PDFs/photos) you have opened: kept for offline viewing.
   • Database & sign-in traffic is never cached (handled by Firebase's own offline layer). */
var VERSION = 'tw-v9.77.0';
var APP_CACHE = VERSION + '-app';
var FILE_CACHE = 'tw-files-v1';
var PRECACHE = ['./', './index.html', './manifest.json', './css/tugwatch.css', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0', './js/app-core.min.js?v=9.77.0', './js/app-main.min.js?v=9.77.0',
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
  if (/\/js\/app-[a-z]+\.min\.js$/.test(url.pathname) && url.search) { e.respondWith(caches.open(APP_CACHE).then(function (c) { return c.match(req).then(function (hit) { return hit || fetch(req).then(function (res) { if (res && res.ok) c.put(req, res.clone()); return res; }); }); })); return; }
  // the app itself (pages, js, css): newest when online, cached when offline
  if (req.mode === 'navigate') { e.respondWith(networkFirst(req, './index.html')); return; }
  e.respondWith(networkFirst(req));
});
