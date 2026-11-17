"use strict";

const CACHE = "profit-calc-v3-domestic-20261117";
const ASSETS = [
  "./",
  "./index.html",
  "./settings.html",
  "./history.html",
  "./css/style.css",
  "./js/profit.js",
  "./js/vendor/decimal.js",
  "./js/shipping-data.js",
  "./js/forms.js",
  "./js/storage.js",
  "./js/main.js",
  "./js/settings.js",
  "./js/history.js",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith('profit-calc-') && k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  e.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (!res || res.status !== 200 || res.type !== "basic") return res;
        const clone = res.clone();
        caches.open(CACHE).then((c) => c.put(req, clone));
        return res;
      }).catch(() => cached);
    })
  );
});
