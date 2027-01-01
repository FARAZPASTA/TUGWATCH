/* TugWatch offline service worker — built on Google Workbox 7.4.1 (files in /workbox/, MIT licence)
   • App pages: newest from the internet when online (3 s wait), saved copy when offline.
   • The two app files (versioned): saved copy first; a missing or broken copy is fetched fresh.
     Only files that downloaded completely are saved; old versions are thrown away.
   • Libraries & fonts: saved after first use (max 60, 60 days).
   • Cloud files (PDFs/photos) you opened: kept for offline viewing (max 150, 90 days, and given up
     first if the phone runs short of space).
   • Database & sign-in traffic is never touched (Firebase handles its own offline layer). */
var VERSION = 'tw-v9.99.80';
var APP_CACHE = VERSION + '-app';
var FILE_CACHE = 'tw-files-v2';
var PRECACHE = ['./', './index.html', './manifest.json', './css/tugwatch.css', './js/app-core.min.js?v=9.99.80', './js/app-main.min.js?v=9.99.80', './vendor/minisearch.min.js', './vendor/nprogress.js', './vendor/confetti.browser.js', './js/app-main.min.js?v=9.99.80'];

importScripts('./workbox/workbox-sw.js');
workbox.setConfig({ modulePathPrefix: './workbox/', debug: false });
var R = workbox.routing, S = workbox.strategies, X = workbox.expiration, C = workbox.cacheableResponse;
workbox.core.setCacheNameDetails({ prefix: 'tw', suffix: VERSION });

/* install: save the app shell; one file failing never stops the install */
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(APP_CACHE).then(function (c) {
    return Promise.all(PRECACHE.filter(function (u, i) { return PRECACHE.indexOf(u) === i; }).map(function (u) { return c.add(new Request(u, { cache: 'reload' })).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});
/* activate: throw away every older version's saved files */
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) { if (k !== APP_CACHE && k !== FILE_CACHE && k !== 'tw-share' && k.indexOf(VERSION) < 0) return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
try { workbox.navigationPreload.enable(); } catch (e) {}

var ok200 = new C.CacheableResponsePlugin({ statuses: [200] });
var okOrOpaque = new C.CacheableResponsePlugin({ statuses: [0, 200] });

/* never cache live data, sign-in or the version check */
function skip(u) { return /firebaseio\.com|identitytoolkit|securetoken|googleapis\.com\/identity/.test(u.host + u.pathname) || u.pathname.endsWith('/version.json') || u.pathname.indexOf('/media/') === 0; }   /* videos are fetched in pieces — Firefox won't play them through the cache */

/* cloud files */
R.registerRoute(function (o) { return o.url.host === 'firebasestorage.googleapis.com' && o.request.method === 'GET'; },
  new S.CacheFirst({ cacheName: FILE_CACHE, plugins: [okOrOpaque, new X.ExpirationPlugin({ maxEntries: 150, maxAgeSeconds: 90 * 86400, purgeOnQuotaError: true })] }));
/* fonts & CDN libraries */
R.registerRoute(function (o) { return !skip(o.url) && /fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|gstatic\.com\/firebasejs/.test(o.url.host + o.url.pathname); },
  new S.CacheFirst({ cacheName: 'tw-libs', plugins: [okOrOpaque, new X.ExpirationPlugin({ maxEntries: 60, maxAgeSeconds: 60 * 86400, purgeOnQuotaError: true })] }));
/* our own vendor files */
R.registerRoute(function (o) { return o.url.origin === self.location.origin && o.url.pathname.indexOf('/vendor/') !== -1; },
  new S.CacheFirst({ cacheName: APP_CACHE, plugins: [ok200] }));
/* the two app files (versioned in the address): saved copy first, else fresh; only complete 200s are saved */
R.registerRoute(function (o) { return o.url.origin === self.location.origin && /\/js\/app-[a-z]+\.min\.js$/.test(o.url.pathname) && !!o.url.search; },
  new S.CacheFirst({ cacheName: APP_CACHE, plugins: [ok200], fetchOptions: { cache: 'reload' } }));
/* opening the app: newest when online (up to 3 s), saved copy when offline */
R.registerRoute(function (o) { return o.request.mode === 'navigate' && !skip(o.url); },
  new S.NetworkFirst({ cacheName: APP_CACHE, networkTimeoutSeconds: 3, plugins: [ok200] }));
/* everything else of ours: newest when online, saved when offline */
R.registerRoute(function (o) { return o.url.origin === self.location.origin && o.request.method === 'GET' && !skip(o.url); },
  new S.NetworkFirst({ cacheName: APP_CACHE, plugins: [ok200] }));
/* offline and never opened before: fall back to the saved app page */
R.setCatchHandler(function (o) {
  if (o.request.mode === 'navigate') return caches.match('./index.html', { ignoreSearch: true }).then(function (r) { return r || Response.error(); });
  return Response.error();
});

/* ═══ 9.79 — phone app ═══ */
/* 🔔 notifications */
self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'TugWatch', { body: d.body || '', icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', tag: d.tag || undefined, renotify: !!d.tag, data: { url: d.url || '/' }, vibrate: [80, 40, 80] }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = new URL((e.notification.data && e.notification.data.url) || '/', self.location.origin).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) { var c = list[i]; if (c.url.indexOf(self.location.origin) === 0 && 'focus' in c) { c.navigate(url).catch(function () {}); return c.focus(); } }
    return clients.openWindow(url);
  }));
});
/* 📤 Share to TugWatch: the phone posts the shared files here; they wait in a cache until TugWatch opens */
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'POST' || u.origin !== self.location.origin || u.pathname !== '/share-target') return;
  e.respondWith((async function () {
    try {
      var fd = await e.request.formData(), files = fd.getAll('files').filter(function (f) { return f && f.size; });
      await caches.delete('tw-share'); var c = await caches.open('tw-share');
      for (var i = 0; i < files.length; i++) await c.put('/__share/f' + i, new Response(files[i], { headers: { 'Content-Type': files[i].type || 'application/octet-stream' } }));
      await c.put('/__share/meta', new Response(JSON.stringify({ title: fd.get('title') || '', text: fd.get('text') || '', url: fd.get('url') || '', files: files.map(function (f) { return { name: f.name, type: f.type }; }), at: Date.now() }), { headers: { 'Content-Type': 'application/json' } }));
    } catch (x) {}
    return Response.redirect('/?share=1', 303);
  })());
});
