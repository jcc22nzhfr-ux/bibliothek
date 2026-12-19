/* Project Zombie Apocalypse - Service Worker (nur für den eigenen Spielordner) */
'use strict';
var VERSION = '1.3.0';
var CACHE_PREFIX = 'pza-cache-';
var CACHE = CACHE_PREFIX + 'v' + VERSION;
var ASSETS = [
  './', './index.html', './manifest.webmanifest', './css/style.css',
  './js/core.js', './js/events.js', './js/game.js', './js/storage.js', './js/profiles.js', './js/chatter.js', './js/render.js', './js/pwa.js', './js/audio.js', './js/help.js', './js/ui.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || req.url.indexOf(self.registration.scope) !== 0) { return; }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) {
    if (hit) { return hit; }
    return fetch(req).catch(function () {
      if (req.mode === 'navigate') { return caches.match('./index.html'); }
      return new Response('', { status: 504, statusText: 'Offline' });
    });
  }));
});

/* Statusabfrage der Seite: sind alle Dateien wirklich gespeichert? */
self.addEventListener('message', function (e) {
  if (!e.data || e.data.type !== 'STATUS' || !e.ports || !e.ports[0]) { return; }
  var port = e.ports[0];
  caches.open(CACHE).then(function (c) {
    return Promise.all(ASSETS.map(function (a) { return c.match(a); }));
  }).then(function (r) {
    port.postMessage({ ready: r.every(function (x) { return !!x; }), version: VERSION });
  }).catch(function () { port.postMessage({ ready: false, version: VERSION }); });
});
