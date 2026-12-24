import assert from "node:assert";
import {readFileSync,existsSync} from "node:fs";
import * as E from "../src/engines.js";
import {I18N,LEGAL} from "../src/i18n.js";
import {LOCAL_LABELS,MODEL_BYTES,MODEL_SHA256} from "../src/localEngine.js";
import {stripKeys,reminderDue,aggregateTop3} from "../src/storage.js";
let n=0;const ok=(name,fn)=>{fn();n++;console.log("✓",name);};
const img={dataUrl:"data:image/jpeg;base64,AAA",base64:"AAA",mime:"image/jpeg"};
ok("free models only",()=>{assert.equal(E.FREE_MODELS[0],"gemini-4-hydrogen");
  assert.ok(!E.FREE_MODELS.some(m=>/carbon|neon/.test(m)));});
ok("gemini payload",()=>{const p=E.geminiPayload("hi",[img,img]);
  assert.equal(p.contents[0].parts.length,3);assert.ok(p.generationConfig.responseSchema);});
ok("openai payload max3",()=>{const p=E.openAiPayload("m","hi",[img,img,img,img]);
  assert.equal(p.messages[0].content.length,4);});
ok("ollama payload",()=>{const p=E.ollamaPayload("llava","hi",[img]);
  assert.deepEqual(p.messages[0].images,["AAA"]);});
ok("normalize clamps",()=>{const r=E.normalizeResult({primaryDiagnosis:"x",healthScore:999,
  confidence:-5,conditionCategory:"bogus",severity:"bogus"});
  assert.equal(r.healthScore,100);assert.equal(r.conditionCategory,"unknown");});
ok("parse fences",()=>assert.equal(E.parseDiagnosisJson("```json\n{\"a\":1}\n```").a,1));
ok("endpoint validation",()=>{assert.equal(E.validateEndpoint("http://localhost:11434/"),"http://localhost:11434");
  assert.throws(()=>E.validateEndpoint("javascript:alert(1)"));
  assert.throws(()=>E.validateEndpoint("http://user:pass@localhost:11434"));});
ok("error classification",()=>{assert.equal(E.classifyError({status:401},"gemini"),"errKey");
  assert.equal(E.classifyError({kind:"network"},"ollama"),"errLocalServer");});
ok("fallback never masks key",()=>{assert.equal(E.shouldFallback({status:401},true),false);
  assert.equal(E.shouldFallback({kind:"network"},true),true);});
ok("keys stripped",()=>assert.deepEqual(
  stripKeys({geminiKey:"x",groqKey:"y",localServerKey:"z",lang:"fr"}),{lang:"fr"}));
ok("reminder due",()=>{const now=Date.now();
  assert.ok(reminderDue({enabled:true,everyDays:3,createdAt:new Date(now-4*864e5).toISOString()},now));});
ok("aggregate top3",()=>{const a=aggregateTop3([[{idx:1,score:.8},{idx:2,score:.2}],
  [{idx:1,score:.6},{idx:3,score:.4}]]);assert.equal(a[0].idx,1);});
ok("i18n complete",()=>assert.deepEqual(Object.keys(I18N.fr).sort(),Object.keys(I18N.en).sort()));
ok("legal complete",()=>{for(const l of["en","fr"])for(const d of["terms","privacy"])
  assert.ok(LEGAL[l][d].sections.length>=5);});
ok("38 labels model constants",()=>{assert.equal(LOCAL_LABELS.length,38);
  assert.equal(MODEL_BYTES,2687635);assert.match(MODEL_SHA256,/^a8ebaf22.*a364$/);});
ok("model file size",()=>assert.equal(
  readFileSync(new URL("../assets/plant-model.onnx",import.meta.url)).length,MODEL_BYTES));
const diag={primaryDiagnosis:"Leaf spot",identifiedPlant:"Tomato",healthScore:60,confidence:70,
  severity:"moderate",conditionCategory:"disease",summary:"s",differentialDiagnoses:[]};
const mockFetch=async(url)=>{const body=url.includes("generativelanguage")
  ?{candidates:[{content:{parts:[{text:JSON.stringify(diag)}]}}]}
  :url.includes("/api/chat")?{message:{content:JSON.stringify(diag)}}
  :url.includes("/api/tags")?{models:[{name:"llava"}]}
  :{choices:[{message:{content:JSON.stringify(diag)}}]};
  return{ok:true,status:200,json:async()=>body};};
let out=await E.callGemini({key:"k",model:"gemini-4-hydrogen",prompt:"p",images:[img],fetchImpl:mockFetch});
assert.equal(out.result.primaryDiagnosis,"Leaf spot");n++;console.log("✓ gemini mocked");
out=await E.callGroq({key:"k",prompt:"p",images:[img],fetchImpl:mockFetch});
assert.equal(out.model,E.GROQ_MODEL);n++;console.log("✓ groq mocked");
out=await E.callOllama({url:"http://localhost:11434",model:"llava",prompt:"p",images:[img],fetchImpl:mockFetch});
assert.equal(out.provider,"ollama");n++;console.log("✓ ollama mocked");
out=await E.callLocalServer({url:"http://localhost:1234/v1",model:"m",prompt:"p",images:[img],fetchImpl:mockFetch});
assert.equal(out.provider,"localserver");n++;console.log("✓ localserver mocked");
out=await E.testEngine("ollama",{ollamaUrl:"http://localhost:11434"},mockFetch);
assert.deepEqual(out.models,["llava"]);n++;console.log("✓ ollama test");
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
ok("version 2.0.2",()=>{assert.match(read("package.json"),/"version": "2\.0\.2"/);
  assert.match(read("index.html"),/V2\.0\.2/);assert.match(read("src/App.jsx"),/v2\.0\.2/);});
ok("react entry",()=>{assert.match(read("index.html"),/id="root"/);
  assert.match(read("src/main.jsx"),/createRoot/);});
ok("CSP",()=>{const h=read("index.html");assert.match(h,/wasm-unsafe-eval/);
  assert.match(h,/http:\/\/localhost:\*/);
  assert.ok(!/script-src[^;]*unsafe-inline/.test(h));});
ok("vercel vite",()=>{const v=JSON.parse(read("vercel.json"));
  assert.equal(v.outputDirectory,"dist");});
ok("mobile CSS nav/header/no purple",()=>{const css=read("src/styles.css");
  assert.match(css,/\.bottom-nav\{[^}]*grid-template-columns:repeat\(4,1fr\)/);
  assert.match(css,/\.topbar\{[^}]*min-height:52px/);
  assert.ok(!/purple|#8b5cf6|#a855f7/i.test(css));});
ok("old static removed",()=>{assert.ok(!existsSync(new URL("../app-v12.js",import.meta.url)));});
ok("sw own caches",()=>{const sw=read("public/sw.js");
  assert.match(sw,/plantcare-/);assert.match(sw,/plant-model\.onnx/);});
ok("no secrets",()=>{for(const f of["src/App.jsx","src/engines.js","index.html"])
  assert.ok(!/AIza[0-9A-Za-z_-]{20,}|gsk_[0-9A-Za-z]{20,}/.test(read(f)),f);});
ok("no emoji in UI, real SVG icons",()=>{
  const emoji=/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F\u2B00-\u2BFF]/u;
  for(const f of["src/App.jsx","src/i18n.js","src/engines.js","src/localEngine.js","src/storage.js","src/main.jsx","src/icons.jsx","index.html"])
    assert.ok(!emoji.test(read(f)),"emoji found in "+f);
  const icons=read("src/icons.jsx");
  assert.match(icons,/viewBox="0 0 24 24"/);assert.match(icons,/stroke="currentColor"/);
  for(const name of["leaf","sprout","camera","cpu","sparkles","zap","server","monitor","scale","history","settings","bell","droplet","stethoscope"])
    assert.ok(icons.includes(name+":"),"missing icon "+name);
  assert.match(read("src/App.jsx"),/from "\.\/icons\.jsx"/);
  assert.ok((read("src/App.jsx").match(/<Icon /g)||[]).length>=20,"icons used throughout");});

ok("no tech jargon in UI",()=>{
  for(const f of["src/i18n.js","index.html"])
    assert.ok(!/React|Vite|ONNX/.test(read(f)),"jargon in "+f);
  const app=read("src/App.jsx").replace(/^import React.*$/m,"");
  assert.ok(!/React|Vite|ONNX/.test(app),"jargon in App.jsx UI");});
ok("wasm paths absolute + mjs runtime present",()=>{
  const le=read("src/localEngine.js");
  assert.match(le,/new URL\("assets\/",document\.baseURI\)/);
  assert.match(le,/wasmPaths=assetBase\(\)/);
  assert.ok(!/wasmPaths="assets\//.test(le));
  assert.ok(existsSync(new URL("../assets/ort-wasm-simd-threaded.mjs",import.meta.url)));
  assert.ok(existsSync(new URL("../public/assets/ort-wasm-simd-threaded.mjs",import.meta.url)));
  assert.match(read("public/sw.js"),/ort-wasm-simd-threaded\.mjs/);});
ok("sticky analyze + compact engine list",()=>{
  const css=read("src/styles.css"),app=read("src/App.jsx");
  assert.match(css,/\.analyze-bar\{position:fixed/);
  assert.match(app,/analyze-bar/);assert.match(app,/engine-list/);
  assert.match(app,/t\("retry"\)/);});
// mocked on-device inference end-to-end (session + Image/canvas stubs)
{
  const {runLocal,__setSessionForTest}=await import("../src/localEngine.js");
  const logits=new Float32Array(38).fill(-2);logits[37]=6;logits[36]=1;
  globalThis.window={ort:{Tensor:class{constructor(t,d,dims){this.data=d;this.dims=dims;}}}};
  globalThis.Image=class{constructor(){this.naturalWidth=224;this.naturalHeight=224;}
    set src(v){queueMicrotask(()=>this.onload&&this.onload());}};
  globalThis.document={baseURI:"https://example.test/",createElement:()=>({
    width:0,height:0,getContext:()=>({drawImage(){},translate(){},scale(){},
      createLinearGradient:()=>({addColorStop(){}}),
      getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4).fill(120)})})})};
  __setSessionForTest({inputNames:["input"],outputNames:["output"],
    run:async()=>({output:{data:logits}})});
  const r=await runLocal([{dataUrl:"data:image/jpeg;base64,x",quality:{issues:[],lesion:null}}],
    a=>a[0],()=>{});
  assert.equal(r.top3.length,3);assert.equal(r.top3[0].idx,37);
  assert.ok(r.top3[0].score>.8);n++;console.log("✓ mocked on-device inference top-3");
  __setSessionForTest(null);
}
console.log(`\n${n} tests passed`);
