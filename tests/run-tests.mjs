/* PlantCare AI V1.2 automated tests — Node only, no dependencies.
   Run: node tests/run-tests.mjs  (or npm test) */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const PC12 = require(path.join(root, "app-v12.js"));
let pass = 0, fail = 0;
function ok(name, cond) { if (cond) { pass++; console.log("PASS", name); } else { fail++; console.log("FAIL", name); } }
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const html = read("index.html"), v12 = read("app-v12.js"), sw = read("sw.js"), css = read("app-v12.css");

// pure helpers
ok("aggregateTop3 averages multi-image", (() => {
  const r = PC12.aggregateTop3([[{idx:1,score:.8},{idx:2,score:.2}],[{idx:1,score:.6},{idx:3,score:.4}]]);
  return r[0].idx === 1 && Math.abs(r[0].score - .7) < 1e-9 && r.length === 3; })());
ok("aggregateTop3 empty", PC12.aggregateTop3([]).length === 0);
ok("nextDue adds interval", PC12.nextDue("2026-12-24T00:00:00Z", 7).startsWith("2026-12-31"));
ok("isDue respects enabled", PC12.isDue({enabled:false,nextDue:"2020-01-01"}) === false &&
   PC12.isDue({enabled:true,nextDue:"2020-01-01"}) === true);
ok("validateReminder", PC12.validateReminder({type:"watering",intervalDays:7}) === null &&
   PC12.validateReminder({type:"custom",intervalDays:7,title:""}) === "title" &&
   PC12.validateReminder({type:"x",intervalDays:7}) === "type");
ok("shouldFallback controlled", PC12.shouldFallback({enabled:true,cloudProvider:"gemini",errorStatus:429}) === true &&
   PC12.shouldFallback({enabled:true,cloudProvider:"gemini",errorStatus:401}) === false &&
   PC12.shouldFallback({enabled:false,cloudProvider:"gemini",errorStatus:500}) === false &&
   PC12.shouldFallback({enabled:true,cloudProvider:null,errorStatus:500}) === false);
ok("safeImgSrc blocks javascript:", PC12.safeImgSrc("javascript:alert(1)") === "" &&
   PC12.safeImgSrc('data:image/jpeg;base64,abcd1234+/=') !== "" &&
   PC12.safeImgSrc('x" onerror="alert(1)') === "");
ok("doctor local answer honest", (() => {
  const a = PC12.doctorRuleAnswer({profile:{name:"Tomato",wateringLog:[]},diagnoses:[],dueReminders:[]}, "why yellow?", "en");
  return /No diagnosis saved/.test(a) && /uncertain/i.test(a); })());
ok("categoryOf", PC12.categoryOf("fungal", null) === "fungal" && PC12.categoryOf(null, "nutrient") === "nutrient" &&
   PC12.categoryOf("bogus", null) === "unknown");

// static / security checks
ok("version 1.2.2 package", JSON.parse(read("package.json")).version === "1.2.2");
ok("version badge in UI", html.includes("v1.2.2") && html.includes("V1.2.2"));
ok("CSP meta present", html.includes("Content-Security-Policy") &&
   html.includes("https://generativelanguage.googleapis.com") && html.includes("https://api.groq.com"));
ok("no hardcoded API keys", !/AIza[0-9A-Za-z_-]{20,}/.test(html + v12) && !/gsk_[0-9A-Za-z]{20,}/.test(html + v12));
ok("keys never persisted (guard present)", v12.includes("never persist keys") && !/localStorage\.setItem\([^)]*[Kk]ey/.test(v12));
ok("IndexedDB persistence", v12.includes("indexedDB") && v12.includes('"profiles"') && v12.includes('"reminders"'));
ok("multi-image UI", html.includes('id="thumbStrip"') && html.includes("multiple accept=") && html.includes("runLocalInferenceOne"));
ok("groq max 3 images", html.includes(".slice(0,3)"));
ok("schema category+insufficient", html.includes("conditionCategory") && html.includes("insufficientImage"));
ok("top3 cloud render", html.includes("top3CloudHtml"));
ok("engine manager", html.includes('id="engineManagerRows"') && html.includes('id="fallbackToggle"'));
ok("plants view + doctor + reminders", html.includes('id="view-plants"') && html.includes('id="doctorAsk"') && html.includes('id="remindersList"'));
ok("model integrity sha", html.includes("a8ebaf2279551114827f8aee2f501ebe17661793809b1e4db15b0f092e34a364"));
ok("SW v8 caches v12 assets", sw.includes("plantcare-shell-v8") && sw.includes("app-v12.js") && sw.includes("app-v12.css"));
ok("SW only deletes own caches", sw.includes('k.indexOf("plantcare-") === 0'));
ok("bundled model paths intact", html.includes("./assets/plant-model.onnx") &&
   fs.existsSync(path.join(root, "assets/plant-model.onnx")) &&
   fs.statSync(path.join(root, "assets/plant-model.onnx")).size === 2687635);
ok("EN/FR only nav plants", html.includes('navPlants:"My plants"') && html.includes('navPlants:"Mes plantes"'));
ok("legal updated persistence", html.includes("IndexedDB") && html.includes("24 December 2026"));
ok("no purple palette", !/#(8b5cf6|a855f7|7c3aed|9333ea)/i.test(html + read("app-v12.css")));
ok("gemini free models only", ["gemini-4-hydrogen","gemini-helium","gemini-3.8-flash","gemini-3.6-flash","gemini-3.5-flash-lite"]
   .every(m => html.includes(m)) && !html.includes("gemini-4-carbon"));
ok("groq model", html.includes("qwen/qwen3.8-27b"));

// V1.2.1 local engines: endpoint validation
ok("validateEndpoint ok", PC12.validateEndpoint("http://localhost:11434/") === "http://localhost:11434" &&
   PC12.validateEndpoint("http://127.0.0.1:1234/v1/") === "http://127.0.0.1:1234/v1" &&
   PC12.validateEndpoint("", "http://localhost:11434") === "http://localhost:11434");
ok("validateEndpoint rejects bad", PC12.validateEndpoint("javascript:alert(1)") === null &&
   PC12.validateEndpoint("ftp://localhost:21") === null &&
   PC12.validateEndpoint("http://user:pass@localhost:11434") === null &&
   PC12.validateEndpoint("not a url") === null && PC12.validateEndpoint("") === null);
// payload builders + parsers (mock shapes, no live server)
ok("ollama payload", (() => { const p = PC12.buildOllamaPayload("llava", "prompt", ["AA","BB","CC","DD","EE"]);
  return p.model === "llava" && p.stream === false && p.format === "json" &&
    p.messages[0].images.length === 4 && p.messages[0].content === "prompt"; })());
ok("local server payload", (() => { const p = PC12.buildLocalServerPayload("m", "prompt",
    ["data:image/jpeg;base64,AA"], true);
  return p.response_format.type === "json_object" &&
    p.messages[0].content[1].image_url.url.startsWith("data:image/") &&
    PC12.buildLocalServerPayload("m","p",[],false).response_format === undefined; })());
ok("response text parsers", PC12.ollamaText({message:{content:"{\"a\":1}"}}) === '{"a":1}' &&
   PC12.ollamaText({response:"x"}) === "x" && PC12.ollamaText({}) === "" &&
   PC12.openAiText({choices:[{message:{content:"y"}}]}) === "y" &&
   PC12.openAiText({choices:[{message:{content:[{text:"a"},{text:"b"}]}}]}) === "ab" &&
   PC12.openAiText(null) === "");
ok("model list parsers", PC12.parseOllamaModels({models:[{name:"llava:latest"}]})[0] === "llava:latest" &&
   PC12.parseOpenAiModels({data:[{id:"llava-v1.6"}]})[0] === "llava-v1.6" &&
   PC12.modelListed(["llava:latest"], "llava") === true &&
   PC12.modelListed(["mistral"], "llava") === false);
// mock fetch: request building for both engines (simulated, not live)
await (async () => {
  const calls = [];
  const mockFetch = (url, opts) => { calls.push([url, JSON.parse(opts.body)]);
    return Promise.resolve({ ok: true }); };
  const base = PC12.validateEndpoint("http://localhost:11434");
  await mockFetch(base + "/api/chat", { body: JSON.stringify(
    PC12.buildOllamaPayload("llava", "p", ["AA"])) });
  const base2 = PC12.validateEndpoint("http://localhost:1234/v1");
  await mockFetch(base2 + "/chat/completions", { body: JSON.stringify(
    PC12.buildLocalServerPayload("m", "p", ["data:image/jpeg;base64,AA"], true)) });
  ok("mock-fetch request shapes", calls[0][0] === "http://localhost:11434/api/chat" &&
     calls[0][1].messages[0].images[0] === "AA" &&
     calls[1][0] === "http://localhost:1234/v1/chat/completions" &&
     calls[1][1].messages[0].content[1].type === "image_url");
})();
// static wiring / security / mobile
ok("CSP allows localhost only for local engines",
   html.includes("http://localhost:*") && html.includes("http://127.0.0.1:*") &&
   !html.includes("192.168"));
ok("ollama + localserver UI", html.includes('value="ollama"') && html.includes('value="localserver"') &&
   html.includes('id="ollamaUrlInput"') && html.includes('id="localServerUrlInput"') &&
   html.includes('id="testOllamaBtn"') && html.includes('id="testLocalServerBtn"') &&
   html.includes("OLLAMA_ORIGINS=*"));
ok("local engine dispatch + doctor", v12.includes("callLocalEngine") &&
   v12.includes("/api/chat") && v12.includes("/chat/completions") &&
   v12.includes("/api/tags") && v12.includes("callLocalText"));
ok("local server key session-only", v12.includes("localServerKey") &&
   !/ollamaUrl:[^}]*localServerKey/.test(v12) &&
   v12.includes("never persist keys"));
ok("compare includes local engines", html.includes('name="compareProvider" value="ollama"') &&
   html.includes('name="compareProvider" value="localserver"'));
ok("mobile compact density", css.includes("@media(max-width:640px)") &&
   css.includes(".hero h1{font-size:27px") && css.includes(".card{padding:14px") &&
   css.includes(".engine-grid{grid-template-columns:repeat(2,1fr)") &&
   css.includes("min-height:44px") && css.includes(".bottom-nav{grid-template-columns:repeat(4,1fr)}"));
ok("legal local server EN/FR", html.includes("3b. Ollama / local server mode") &&
   html.includes("3b. Mode Ollama / serveur local"));

// V1.2.2 mobile UX regression (real-device screenshot report)
ok("css linked AFTER inline style (cascade wins)",
   html.indexOf('app-v12.css?v=1.2.2') > html.indexOf('</style>') &&
   html.indexOf('app-v12.css') === html.lastIndexOf('app-v12.css'));
ok("bottom nav 4 cols inline + sheet, no 3-col rule left",
   html.includes("grid-template-columns:repeat(4,1fr)") &&
   !html.includes("grid-template-columns:repeat(3,1fr);gap:8px;background:var(--paper)") &&
   css.includes(".bottom-nav{left:10px;right:10px") &&
   css.includes("grid-template-columns:repeat(4,1fr);gap:4px;padding:6px"));
ok("compact header + hidden version badge on phone",
   css.includes(".head-in{gap:8px;padding:6px 0;min-height:52px}") &&
   css.includes(".version-badge{display:none}") &&
   css.includes(".lang-toggle button{padding:5px 10px;min-height:38px"));
ok("hero compact, not clipped",
   css.includes(".hero{padding:16px 0 0}") && css.includes(".hero h1{font-size:30px") &&
   css.includes("@media(max-width:430px)") && css.includes(".hero h1{font-size:28px}"));
ok("small status chips", css.includes(".pill{font-size:12px;padding:4px 9px"));
ok("step tabs visible above card", css.includes(".steps{position:relative;z-index:2"));
ok("sticky analyze: hint above full-width button, above nav",
   css.includes("flex-direction:column;align-items:stretch") &&
   css.includes("bottom:calc(82px + var(--bottom-pad))") &&
   css.includes(".mobile-action .btn{flex:none;width:100%;min-height:50px") &&
   css.includes('body[data-view="diagnose"].has-photo{padding-bottom:calc(196px'));
ok("content padding clears one-row nav",
   css.includes("padding-bottom:calc(92px + var(--bottom-pad))") &&
   css.includes(".bottom-nav button{min-height:50px;font-size:11px"));
ok("SW stale-while-revalidate + reload install",
   sw.includes("stale-while-revalidate") && sw.includes('cache: "reload"') &&
   sw.includes("ignoreSearch: true"));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
