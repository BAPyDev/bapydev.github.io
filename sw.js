"use strict";

const cachePrefix = "erp-portfolio:" + self.registration.scope + ":";
const cacheName = cachePrefix + "70b2733262348469-bf8d09b59dc149f1";
const assets = [
  "index.html",
  "ru.html",
  "workshop.jpg?v=d64ed32c9f59b5e8",
  "lights-off.svg?v=72ffd87ce9ce2b6b",
  "filaments.svg?v=0b61ff02a883729a",
  "fonts/GolosText.ttf?v=7beaf350d662e930",
  "icons/icon-192.png?v=a12fd0c30b1077ae",
  "icons/icon-512.png?v=95e3ee8a7417b657",
  "app.webmanifest?v=e2c4a95ce78d234b",
  "icons/apple-touch-icon.png?v=fccc07772e83da1f",
  "style.css?v=5054574509e34631",
  "app.js?v=fb049bbc915a9b1f",
  "production.js?v=14aae60a07f656e9",
  "spectrum/capture.js?v=70440663d853a1ee",
  "spectrum/analyzer.js?v=c84f57119c4ea3d2",
  "locale.js?v=f82104258c999f71",
  "portrait.jpg?v=62ad5da70f65115d"
].map(path => new URL(path, self.registration.scope).href);

self.addEventListener("install", event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(assets.map(url => new Request(url,{cache:"reload"})))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(cachePrefix) && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  const scope = new URL(self.registration.scope);
  if (request.mode === "navigate" && url.origin === scope.origin &&
      [scope.pathname, scope.pathname+"index.html",scope.pathname+"ru.html"].includes(url.pathname)) {
    event.respondWith((async()=>{
      try {
        const response = await fetch(request,{cache:"no-cache"});
        if(response.ok) return response;
        throw new Error("Page unavailable");
      } catch {
        return (await caches.match(url.pathname.endsWith("/ru.html") ? assets[1] : assets[0],{cacheName})) || Response.error();
      }
    })());
    return;
  }
  if (assets.includes(request.url)) {
    event.respondWith(caches.open(cacheName).then(async cache => (await cache.match(request)) || fetch(request)));
  }
});