/* news-ingest-2027-01-02 */
/* news-ingest-2026-12-31 */
/* news-ingest-2026-12-30 */
/* news-ingest-2026-12-29 */
/* privacy-names-v1 */
/* Sonoro EN service worker.
   - Page/index: network-first (updates land immediately), cache fallback offline.
   - Assets (audio sprites, passage audio, phoneme engine + model
     chunks): cache-first runtime caching — each file downloads once, then
     repeat visits/plays/scores are instant and work offline.
   Nothing is precached except the shell + tiny lazy files; the ~100 MB HuBERT model (44 MB Distil fallback)
   and audio sprites are only cached after the user actually uses them. */
var VERSION = "sonoro-en-v110" /* sonoro-score-aggregation-v1 */ /* sonoro-npc-bubble-flex-v1 */; /* sonoro-longword-wpm-seo-v1 */ /* sonoro-scene-text-only-v1 */ /* sonoro-allophone-shortword-v1 */ /* sonoro-en-full-audit-2026-12-30 */ /* sonoro-g2p-class-v1 */
var SHELL = ["./", "./index.html", "manifest.webmanifest", "assets/icon-192.png", "firebase-config.js"];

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
      return Promise.all(keys.filter(function (k) {
        return k.indexOf("sonoro-en-") === 0 && k !== VERSION; })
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
  /* Code/config: network-first so engine/firebase updates land without
     a cache-version bump; cached copy is the offline fallback. */
  var isCode = /\/(engine\.js|firebase-config\.js|manifest\.webmanifest)$/.test(url.pathname);
  /* audit-fix: ?v= on code still counts as code (pathname test), and
     the offline fallback below matches ignoring the query. */
  if (isPage || isCode) {
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          e.waitUntil(caches.open(VERSION).then(function (c) {
            return c.put(isPage ? "./index.html" : req, copy);
          }));
        }
        return res;
      }).catch(function () {
        return caches.open(VERSION).then(function (c) {
          if (!isPage) return c.match(req, { ignoreSearch: true }); /* audit2-sw-ignore */
          return c.match(req, { ignoreSearch: true }).then(function (hit) {
            return hit || c.match("./index.html", { ignoreSearch: true });
          });
        });
      })
    );
    return;
  }

  /* Assets: cache-first, fill cache on first use (200 only; the cache
     key is the full request URL including ?v= cache-bust, so a new
     sprite version is never served the old cached file; range/206
     responses for audio seeking are passed through uncached). */
  e.respondWith(
    caches.open(VERSION).then(function (c) {
      return c.match(req).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          if (res && res.status === 200) {
            var copy = res.clone();
            e.waitUntil(c.put(req, copy));
          }
          return res;
        });
      });
    })
  );
});

/* sonoro-piper-tts-v1 */

/* sonoro-web-push-v1 */
self.addEventListener("push",function(e){
  var d={title:"Sonoro",body:"Time to practise 🌱 练习时间到啦",url:"./"};
  try{if(e.data)d=Object.assign(d,e.data.json())}catch(err){try{d.body=e.data.text()}catch(e2){}}
  e.waitUntil(self.registration.showNotification(d.title,{body:d.body,icon:"assets/icon-192.png",badge:"assets/icon-192.png",tag:"sonoro-reminder",renotify:true,data:{url:d.url||"./"}}));
});
self.addEventListener("notificationclick",function(e){
  e.notification.close();
  var url=(e.notification.data&&e.notification.data.url)||"./";
  e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(function(cs){
    for(var i=0;i<cs.length;i++){if("focus" in cs[i])return cs[i].focus()}
    return clients.openWindow(url);
  }));
});
self.addEventListener("pushsubscriptionchange",function(e){
  e.waitUntil(self.registration.pushManager.subscribe(e.oldSubscription?{userVisibleOnly:true,applicationServerKey:e.oldSubscription.options.applicationServerKey}:{userVisibleOnly:true}).then(function(sub){
    return fetch("https://sonoro-ai.sichengformuse.workers.dev/push/subscribe",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({subscription:sub.toJSON(),timezone:"Asia/Singapore",reminderTime:"19:00"})});
  }).catch(function(){}));
});

/* sonoro-mum-work-v1 */
/* sonoro-en-flashcards-selected-fix */

/* sonoro-email-reminders-v1 sonoro-free-launch-v1 */
