/* Placewell: minimal service worker so the app can be installed and opens fast.
   It caches only the app shell. It never caches or touches data requests (script.google.com). */
var CACHE = 'pw-shell-v16';
var SHELL = ['./', 'index.html', 'manifest.webmanifest', 'assets/logo.jpg', 'assets/icon-192.png', 'assets/qrcode.min.js'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;   // ignore data calls and fonts
  // network first (so updates show), fall back to cache when offline
  e.respondWith(fetch(r).then(function (res) {
    var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(r, copy); }); return res;
  }).catch(function () { return caches.match(r).then(function (m) { return m || caches.match('./'); }); }));
});
