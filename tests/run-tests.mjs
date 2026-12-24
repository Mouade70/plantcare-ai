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
const html = read("index.html"), v12 = read("app-v12.js"), sw = read("sw.js");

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
ok("version 1.2.0 package", JSON.parse(read("package.json")).version === "1.2.0");
ok("version badge in UI", html.includes("v1.2.0"));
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
ok("SW v6 caches v12 assets", sw.includes("plantcare-shell-v6") && sw.includes("app-v12.js") && sw.includes("app-v12.css"));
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

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
