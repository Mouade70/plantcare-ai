const CACHE="plantcare-v2-shell-2";
const CORE=["./","./index.html","./manifest.webmanifest","./icon.svg",
 "./assets/plant-model.onnx","./assets/ort.wasm.min.js",
 "./assets/ort-wasm-simd-threaded.js","./assets/ort-wasm-simd-threaded.mjs","./assets/ort-wasm-simd-threaded.wasm",
 "./assets/icon-192.png","./assets/icon-512.png"];
self.addEventListener("install",e=>{e.waitUntil(
  caches.open(CACHE).then(c=>Promise.allSettled(
    CORE.map(u=>fetch(u,{cache:"reload"}).then(r=>r.ok&&c.put(u,r)))))
  .then(()=>self.skipWaiting()));});
self.addEventListener("activate",e=>{e.waitUntil(
  caches.keys().then(keys=>Promise.all(keys
    .filter(k=>k.startsWith("plantcare-")&&k!==CACHE)
    .map(k=>caches.delete(k))))
  .then(()=>self.clients.claim()));});
self.addEventListener("fetch",e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=="GET"||url.origin!==location.origin)return;
  if(e.request.mode==="navigate"){
    e.respondWith(fetch(e.request).then(r=>{
      const copy=r.clone();caches.open(CACHE).then(c=>c.put("./index.html",copy));return r;
    }).catch(()=>caches.match("./index.html")));
    return;}
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(hit=>{
    const net=fetch(e.request).then(r=>{
      if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));}
      return r;}).catch(()=>hit);
    return hit||net;}));
});
