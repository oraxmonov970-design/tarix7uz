/* Oflayn ishlash uchun service worker.
   index.html: avval internetdan (3 soniyagacha), bo‘lmasa saqlangan nusxadan olinadi.
   Boshqa fayllar: avval saqlangan nusxadan. */
var CACHE = "tarix7-v1";
var FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(FILES.map(function (u) { return c.add(u).catch(function () {}); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function fallback(req) {
  return caches.match(req, { ignoreSearch: true }).then(function (r) {
    return r || caches.match("./index.html", { ignoreSearch: true });
  });
}

function networkFirst(req) {
  return new Promise(function (resolve) {
    var done = false;
    var timer = setTimeout(function () {
      fallback(req).then(function (r) { if (r && !done) { done = true; resolve(r); } });
    }, 3000);
    fetch(req).then(function (res) {
      clearTimeout(timer);
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
      }
      if (!done) { done = true; resolve(res); }
    }).catch(function () {
      clearTimeout(timer);
      fallback(req).then(function (r) {
        if (!done) { done = true; resolve(r || new Response("Oflayn: sahifa saqlanmagan.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } })); }
      });
    });
  });
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  var isPage = req.mode === "navigate" || /\/(index\.html)?$/.test(url.pathname);
  if (isPage) { e.respondWith(networkFirst(req)); return; }
  e.respondWith(
    caches.match(req).then(function (r) {
      return r || fetch(req).then(function (res) {
        if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
        return res;
      });
    })
  );
});
