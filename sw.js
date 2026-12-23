/* PlantCare AI service worker (v4).
   The local model + ONNX runtime are bundled in assets/, so the shell
   cache includes them for full offline Local mode when this file is
   served from the app root. When served from assets/ its scope is
   limited to assets/ by the browser, registration for the page is
   refused, and the app falls back to Cache Storage for the model. */
var SHELL_CACHE = "plantcare-shell-v5";
var MODEL_CACHE = "plantcare-local-model-v3";
var SHELL = ["./", "./index.html", "./manifest.webmanifest",
  "./icon.svg"];
var MODEL_FILES = ["./assets/plant-model.onnx", "./assets/ort.wasm.min.js", "./assets/ort-wasm-simd-threaded.js", "./assets/ort-wasm-simd-threaded.wasm"];
self.addEventListener("install", function (e) {
  e.waitUntil(Promise.all([
    caches.open(SHELL_CACHE).then(function (c) { return c.addAll(SHELL); }),
    caches.open(MODEL_CACHE).then(function (c) { return c.addAll(MODEL_FILES); })
      .catch(function () { /* model cache is best-effort at install */ })
  ]).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) {
      return k !== SHELL_CACHE && k !== MODEL_CACHE;
    }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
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
  e.respondWith(caches.match(e.request).then(function (hit) {
    return hit || fetch(e.request);
  }));
});
