/* SpeakUp service worker.
   - Page/index: network-first (updates land immediately), cache fallback offline.
   - Assets (audio sprites, passage audio, word map, phoneme engine + model
     chunks): cache-first runtime caching — each file downloads once, then
     repeat visits/plays/scores are instant and work offline.
   Nothing is precached except the shell + tiny lazy files; the 44 MB model
   and audio sprites are only cached after the user actually uses them. */
var VERSION = "speakup-v4";
var SHELL = ["./", "./index.html", "assets/phoneme/engine.js",
  "assets/audio/words-map.json"];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(VERSION).then(function (c) {
      return Promise.all(SHELL.map(function (u) {
        return c.add(u).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== VERSION; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return; /* CDN/Kokoro: network */
  if (url.protocol === "blob:" || url.protocol === "data:") return;

  var isPage = req.mode === "navigate"
    || url.pathname.endsWith("/") || url.pathname.endsWith("/index.html");
  if (isPage) {
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(VERSION).then(function (c) { c.put("./index.html", copy); });
        }
        return res;
      }).catch(function () {
        return caches.match("./index.html", { ignoreSearch: true });
      })
    );
    return;
  }

  /* Assets: cache-first, fill cache on first use (200 only; range/206
     responses for audio seeking are passed through uncached). */
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(VERSION).then(function (c) { c.put(req, copy); });
        }
        return res;
      });
    })
  );
});
