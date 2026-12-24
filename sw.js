/* PlantCare AI service worker — V1.2.2 (offline mode 2.0).
   Shell + bundled local model/runtime are cached for offline Local mode.
   Activation deletes ONLY old plantcare-* caches, never unrelated caches. */
var SHELL_CACHE = "plantcare-shell-v8";
var MODEL_CACHE = "plantcare-local-model-v3";
var SHELL = ["./", "./index.html", "./app-v12.js", "./app-v12.css",
  "./manifest.webmanifest", "./icon.svg",
  "./assets/icon-192.png", "./assets/icon-512.png",
  "./assets/icon-maskable-512.png", "./assets/apple-touch-icon.png"];
var MODEL_FILES = ["./assets/plant-model.onnx", "./assets/ort.wasm.min.js",
  "./assets/ort-wasm-simd-threaded.js", "./assets/ort-wasm-simd-threaded.wasm"];
self.addEventListener("install", function (e) {
  e.waitUntil(Promise.all([
    caches.open(SHELL_CACHE).then(function (c) { return c.addAll(SHELL.map(function (u) { return new Request(u, { cache: "reload" }); })); }),
    caches.open(MODEL_CACHE).then(function (c) { return c.addAll(MODEL_FILES); })
      .catch(function () { /* model cache is best-effort at install */ })
  ]).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) {
      return k.indexOf("plantcare-") === 0 && k !== SHELL_CACHE && k !== MODEL_CACHE;
    }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  var url = new URL(e.request.url);
  var isBundledModel = /plant-model\.onnx$|ort(-wasm)?[.-]/.test(url.pathname);
  var isFallbackCdn = url.hostname.indexOf("huggingface") > -1 ||
                      url.hostname.indexOf("jsdelivr") > -1;
  if (isBundledModel || isFallbackCdn) {
    e.respondWith(caches.open(MODEL_CACHE).then(function (c) {
      return c.match(e.request).then(function (hit) {
        return hit || fetch(e.request).then(function (res) {
          if (res.ok) c.put(e.request, res.clone());
          return res;
        });
      });
    }));
    return;
  }
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).then(function (res) {
      var copy = res.clone();
      caches.open(SHELL_CACHE).then(function (c) { c.put("./index.html", copy); });
      return res;
    }).catch(function () {
      return caches.match("./index.html");
    }));
    return;
  }
  if (url.origin === self.location.origin) {
    // stale-while-revalidate: serve cache instantly, refresh in background
    // so CSS/JS fixes reach phones without waiting for a cache purge.
    e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
      var network = fetch(e.request).then(function (res) {
        if (res.ok) {
          var copy = res.clone();
          caches.open(SHELL_CACHE).then(function (c) { c.put(e.request, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || network;
    }));
  }
});
