/* Service worker : garde la maquette en cache pour qu'elle s'ouvre même hors connexion. */
var CACHE = 'darsaphir-maquette-v3-6';
var SHELL = ['./', 'index.html', 'css/leaflet.css', 'css/tokens.css', 'css/app.css', 'js/config.js', 'js/i18n.js', 'js/lang/fr.js', 'js/lang/en.js', 'js/lang/ar.js', 'js/lang/zh.js',
  'js/data.js', 'js/images.js', 'js/store.js', 'js/core.js', 'js/views-guest.js', 'js/views-account.js', 'js/views-host.js', 'js/views-admin.js', 'js/assistant.js', 'manifest.webmanifest', 'icons/icon.svg'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
/* Réseau d'abord pour avoir la dernière version, cache en secours hors connexion. */
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(fetch(e.request).then(function (res) {
    var copy = res.clone();
    caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
    return res;
  }).catch(function () { return caches.match(e.request).then(function (r) { return r || caches.match('index.html'); }); }));
});
