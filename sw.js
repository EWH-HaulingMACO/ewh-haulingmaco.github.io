// Menyimpan file aplikasi di HP supaya tetap bisa dibuka tanpa sinyal.
// Naikkan angka versi kalau file aplikasi diperbarui.
var CACHE = 'ewh-v2';
var FILES = ['./', './index.html', './config.js', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
var CDN = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(FILES).then(function () { return c.add(CDN).catch(function () {}); });
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;                                   // data ke server tidak disimpan
  if (url.origin !== location.origin && url.href !== CDN) return;     // Google Apps Script, dll.
  // Coba ambil versi terbaru (maks. 4 detik); kalau tidak ada sinyal, pakai yang tersimpan di HP.
  e.respondWith(new Promise(function (res) {
    var selesai = false;
    function dariCache() {
      if (selesai) return; selesai = true;
      caches.match(req, { ignoreSearch: true }).then(function (r) { res(r || caches.match('./index.html')); });
    }
    var t = setTimeout(dariCache, 4000);
    fetch(req).then(function (r) {
      if (r && r.ok) { var salin = r.clone(); caches.open(CACHE).then(function (c) { c.put(req, salin); }); }
      if (!selesai) { selesai = true; clearTimeout(t); res(r); }
    }).catch(function () { clearTimeout(t); dariCache(); });
  }));
});