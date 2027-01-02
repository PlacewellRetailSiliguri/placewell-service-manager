/* Placewell: minimal service worker so the app can be installed and opens fast.
   It caches only the app shell. It never caches or touches data requests (script.google.com). */
var CACHE = 'pw-shell-v102';
var SHELL = ['./', 'index.html', 'manifest.webmanifest', 'assets/logo.jpg', 'assets/icon-192.png', 'assets/qrcode.min.js',
  'css/base.css', 'css/desktop.css', 'css/a11y.css', 'css/design.css', 'css/theme.css', 'css/motion.css', 'css/glass.css', 'css/support.css', 'css/polish.css', 'js/theme.js', 'js/motion.js', 'assets/logo-light.png', 'js/config.js', 'js/catalog.js', 'js/state.js', 'js/icons.js', 'js/helpers.js', 'js/server.js', 'js/demo.js', 'js/render.js', 'js/tables.js', 'js/modals.js', 'js/picker.js', 'js/forms.js', 'js/jobs.js', 'js/text-utils.js', 'js/challans-vendors.js', 'js/support.js', 'js/pending.js', 'js/buyback.js', 'js/office.js', 'js/access.js', 'js/actions.js', 'js/reports.js', 'js/settings.js', 'js/print.js', 'js/session.js', 'js/install.js', 'js/chrome.js', 'js/events.js', 'js/start.js'];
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
