// Engine payload builders, parsers and network calls. Pure helpers are
// exported for Node tests; network functions take a fetch impl for mocking.
export const FREE_MODELS = ["gemini-4-hydrogen","gemini-helium","gemini-3.8-flash","gemini-3.6-flash","gemini-3.5-flash-lite"];
export const GROQ_MODEL = "qwen/qwen3.8-27b";
export const ENGINES = ["local","gemini","groq","ollama","localserver","compare"];

export const DIAGNOSIS_SCHEMA = {type:"OBJECT",properties:{
  isPlant:{type:"BOOLEAN"},identifiedPlant:{type:"STRING"},scientificName:{type:"STRING"},
  healthScore:{type:"INTEGER"},primaryDiagnosis:{type:"STRING"},confidence:{type:"INTEGER"},
  severity:{type:"STRING",enum:["healthy","low","moderate","high","critical"]},
  conditionCategory:{type:"STRING",enum:["disease","nutrient","environmental","pest","healthy","unknown"]},
  insufficientImage:{type:"BOOLEAN"},additionalImagesRequest:{type:"STRING"},
  urgency:{type:"STRING",enum:["routine","soon","urgent","immediate"]},summary:{type:"STRING"},
  visibleEvidence:{type:"ARRAY",items:{type:"STRING"}},
  differentialDiagnoses:{type:"ARRAY",items:{type:"OBJECT",properties:{name:{type:"STRING"},likelihood:{type:"INTEGER"},reasoning:{type:"STRING"}},required:["name","likelihood","reasoning"]}},
  likelyCauses:{type:"ARRAY",items:{type:"STRING"}},immediateActions:{type:"ARRAY",items:{type:"STRING"}},
  treatmentPlan:{type:"ARRAY",items:{type:"OBJECT",properties:{step:{type:"STRING"},timing:{type:"STRING"},details:{type:"STRING"}},required:["step","timing","details"]}},
  prevention:{type:"ARRAY",items:{type:"STRING"}},consultAgronomist:{type:"STRING"},followUp:{type:"STRING"}},
  required:["isPlant","identifiedPlant","scientificName","healthScore","primaryDiagnosis","confidence","severity","conditionCategory","insufficientImage","additionalImagesRequest","urgency","summary","visibleEvidence","differentialDiagnoses","likelyCauses","immediateActions","treatmentPlan","prevention","consultAgronomist","followUp"]};

export function buildPrompt({lang,context,localTop3,imageCount,labels}) {
  const langName = lang==="fr"?"French":"English";
  return [
    `You are an expert plant pathologist examining ${imageCount>1?imageCount+" photos":"ONE photo"} of the same plant.`,
    `Respond ENTIRELY in ${langName}: every string value in the JSON must be in ${langName}.`,
    "", "User context:\n"+(context||"No extra context provided."),
    localTop3?.length ? "\nOn-device screening hint (MobileNetV2, PlantVillage 38 classes) — VERIFY against the photo, do NOT blindly accept; it only knows 14 crops from lab-style single-leaf photos:\n"+
      localTop3.map((p,i)=>`${i+1}. ${labels[p.idx][0]} — ${labels[p.idx][1]} (${Math.round(p.score*100)}%)`).join("\n") : "",
    "", "Rules:",
    "- Identify the plant as precisely as the photo allows; scientific name or empty string if unsure.",
    "- visibleEvidence ONLY from what is actually visible. Never invent details.",
    "- primaryDiagnosis: most likely condition; if healthy say so; if no plant, isPlant=false, healthScore=0, explain in summary.",
    "- healthScore 0-100, confidence 0-100 honest about photo quality and look-alikes.",
    "- differentialDiagnoses: 2-4 alternatives with likelihoods reflecting real uncertainty (top-3 with primary).",
    "- conditionCategory: disease, nutrient, environmental, pest, healthy or unknown. Do not force disease onto nutrient/environmental signs.",
    "- insufficientImage=true when photos are too blurry/dark/distant; then additionalImagesRequest says exactly which extra photos to take.",
    "- Never present as a confirmed scientific diagnosis.",
    "- immediateActions: concrete things today, by priority. treatmentPlan: 3-6 steps with timing; cultural/biological first; chemical class only if genuinely needed, follow local label, no precise dosages.",
    "- Return ONLY the JSON object matching the schema. No markdown, no commentary."
  ].join("\n");
}

const clamp=(v,lo,hi,f)=>{v=Number(v);return Number.isFinite(v)?Math.max(lo,Math.min(hi,Math.round(v))):f;};
const strArr=v=>Array.isArray(v)?v.map(String).filter(Boolean):[];
export function parseDiagnosisJson(text){
  try{const s=String(text||"").trim().replace(/^```(?:json)?\s*/i,"").replace(/\s*```$/,"");
    const a=s.indexOf("{"),b=s.lastIndexOf("}");if(a<0||b<0)throw 0;
    return JSON.parse(s.slice(a,b+1));}
  catch{const e=new Error("malformed");e.kind="malformed";throw e;}
}
export function normalizeResult(r){
  if(!r||typeof r!=="object"||!r.primaryDiagnosis){const e=new Error("malformed");e.kind="malformed";throw e;}
  const pick=(v,list,f)=>list.includes(v)?v:f;
  return {isPlant:r.isPlant!==false,identifiedPlant:String(r.identifiedPlant||"—"),
    scientificName:String(r.scientificName||""),healthScore:clamp(r.healthScore,0,100,50),
    primaryDiagnosis:String(r.primaryDiagnosis),confidence:clamp(r.confidence,0,100,50),
    severity:pick(r.severity,["healthy","low","moderate","high","critical"],"moderate"),
    urgency:pick(r.urgency,["routine","soon","urgent","immediate"],"soon"),
    conditionCategory:pick(r.conditionCategory,["disease","nutrient","environmental","pest","healthy","unknown"],"unknown"),
    insufficientImage:r.insufficientImage===true,additionalImagesRequest:String(r.additionalImagesRequest||""),
    summary:String(r.summary||""),visibleEvidence:strArr(r.visibleEvidence),
    differentialDiagnoses:(Array.isArray(r.differentialDiagnoses)?r.differentialDiagnoses:[])
      .map(d=>({name:String(d?.name||"—"),likelihood:clamp(d?.likelihood,0,100,0),reasoning:String(d?.reasoning||"")})),
    likelyCauses:strArr(r.likelyCauses),immediateActions:strArr(r.immediateActions),
    treatmentPlan:(Array.isArray(r.treatmentPlan)?r.treatmentPlan:[])
      .map(s=>({step:String(s?.step||""),timing:String(s?.timing||""),details:String(s?.details||"")})),
    prevention:strArr(r.prevention),consultAgronomist:String(r.consultAgronomist||""),followUp:String(r.followUp||"")};
}

export function validateEndpoint(raw){
  try{const u=new URL(String(raw||"").trim());
    if(!["http:","https:"].includes(u.protocol)||u.username||u.password||u.search||u.hash)throw 0;
    return u.toString().replace(/\/$/,"");}
  catch{const e=new Error("endpoint");e.kind="endpoint";throw e;}
}
export function isLocalProvider(p){return p==="ollama"||p==="localserver";}
export function classifyError(e,provider){
  const detail=String(e?.detail||""),d=detail.toLowerCase();
  if(!e)return"errGeneric";
  if(e.kind==="endpoint")return"errEndpoint";
  if(e.kind==="timeout")return"errTimeout";
  if(e.kind==="network")return isLocalProvider(provider)?"errLocalServer":"errNetwork";
  if(e.kind==="malformed")return"errMalformed";
  if(e.status===429||d.includes("quota")||d.includes("rate limit"))return"errQuota";
  if(e.status===404||d.includes("model_not_found")||(d.includes("not found")&&d.includes("model")))
    return isLocalProvider(provider)?"errLocalServerModel":"errModel";
  if(e.status===401||e.status===403||d.includes("api key"))return"errKey";
  return"errGeneric";
}
export const isQuotaOrUnavailable=e=>!!e&&([429,404,503].includes(e.status)||
  /quota|rate limit|not found|unavailable|overloaded/i.test(String(e.detail||"")));
export const shouldFallback=(e,enabled)=>!!enabled&&!!e&&e.status!==401&&e.status!==403;

export function geminiPayload(prompt,images,useSchema=true){
  const gen={responseMimeType:"application/json",temperature:0.4,maxOutputTokens:8192};
  if(useSchema)gen.responseSchema=DIAGNOSIS_SCHEMA;
  return {contents:[{role:"user",parts:[{text:prompt},
    ...images.slice(0,4).map(im=>({inlineData:{mimeType:im.mime,data:im.base64}}))]}],
    generationConfig:gen};
}
export function openAiPayload(model,prompt,images,{json=true}={}){
  const body={model,temperature:0.4,messages:[{role:"user",content:[{type:"text",text:prompt},
    ...images.slice(0,3).map(im=>({type:"image_url",image_url:{url:im.dataUrl}}))]}]};
  if(json)body.response_format={type:"json_object"};
  return body;
}
export function ollamaPayload(model,prompt,images){
  return {model,stream:false,format:"json",options:{temperature:0.4},
    messages:[{role:"user",content:prompt,images:images.slice(0,4).map(im=>im.base64)}]};
}
export const geminiText=d=>{try{return d.candidates[0].content.parts.map(p=>p.text||"").join("");}
  catch{const e=new Error("malformed");e.kind="malformed";throw e;}};
export const openAiText=d=>{try{const c=d.choices[0].message.content;
  return Array.isArray(c)?c.map(p=>p.text||"").join(""):String(c||"");}
  catch{const e=new Error("malformed");e.kind="malformed";throw e;}};
export const ollamaText=d=>{const c=d?.message?.content??d?.response;
  if(typeof c!=="string"){const e=new Error("malformed");e.kind="malformed";throw e;}return c;};
export const ollamaModels=d=>(d?.models||[]).map(m=>m.name||m.model).filter(Boolean);
export const openAiModels=d=>(d?.data||[]).map(m=>m.id).filter(Boolean);

async function fetchJson(fetchImpl,url,opts,timeoutMs=45000){
  const ctl=new AbortController();const timer=setTimeout(()=>ctl.abort(),timeoutMs);
  let res;try{res=await fetchImpl(url,{...opts,signal:ctl.signal});}
  catch(e){clearTimeout(timer);const err=new Error(e?.name==="AbortError"?"timeout":"network");
    err.kind=e?.name==="AbortError"?"timeout":"network";throw err;}
  clearTimeout(timer);
  const data=await res.json().catch(()=>null);
  if(!res.ok){const err=new Error("http "+res.status);err.status=res.status;
    err.detail=data?.error?.message||(typeof data?.error==="string"?data.error:"")||data?.message||"";
    throw err;}
  return data;
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function withRetry(fn){let last;for(const wait of[0,900,2200]){
  if(wait)await sleep(wait+Math.random()*400);
  try{return await fn();}catch(e){last=e;
    if(!(e.kind==="network"||(e.status>=500&&e.status<600)))throw e;}}throw last;}

export async function callGemini({key,model,prompt,images,fetchImpl=fetch}){
  const start=Math.max(0,FREE_MODELS.indexOf(model));
  const order=[...FREE_MODELS.slice(start),...FREE_MODELS.slice(0,start)];
  for(let i=0;i<order.length;i++){
    const m=order[i];
    const call=schema=>withRetry(()=>fetchJson(fetchImpl,
      `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`,
      {method:"POST",headers:{"x-goog-api-key":key,"Content-Type":"application/json"},
       body:JSON.stringify(geminiPayload(prompt,images,schema))}));
    try{let data;try{data=await call(true);}
      catch(e){if(e.status===400&&/schema|response_?mime/i.test(e.detail||""))data=await call(false);else throw e;}
      return {result:normalizeResult(parseDiagnosisJson(geminiText(data))),model:m,
        provider:"gemini",fallbackFrom:i>0?order[0]:null};}
    catch(e){if(isQuotaOrUnavailable(e)&&i<order.length-1)continue;e.provider="gemini";throw e;}
  }
}
export async function callGroq({key,prompt,images,fetchImpl=fetch}){
  const data=await withRetry(()=>fetchJson(fetchImpl,"https://api.groq.com/openai/v1/chat/completions",
    {method:"POST",headers:{Authorization:`Bearer ${key}`,"Content-Type":"application/json"},
     body:JSON.stringify(openAiPayload(GROQ_MODEL,prompt,images))}));
  return {result:normalizeResult(parseDiagnosisJson(openAiText(data))),model:GROQ_MODEL,provider:"groq"};
}
export async function callOllama({url,model,prompt,images,fetchImpl=fetch}){
  const base=validateEndpoint(url);
  const data=await fetchJson(fetchImpl,base+"/api/chat",
    {method:"POST",headers:{"Content-Type":"application/json"},
     body:JSON.stringify(ollamaPayload(model||"llava",prompt,images))},180000);
  return {result:normalizeResult(parseDiagnosisJson(ollamaText(data))),model:model||"llava",provider:"ollama"};
}
export async function callLocalServer({url,model,key,prompt,images,fetchImpl=fetch}){
  const base=validateEndpoint(url);
  const headers={"Content-Type":"application/json",...(key?{Authorization:`Bearer ${key}`}:{})};
  const call=json=>fetchJson(fetchImpl,base+"/chat/completions",
    {method:"POST",headers,body:JSON.stringify(openAiPayload(model,prompt,images,{json}))},180000);
  let data;try{data=await call(true);}
  catch(e){if(e.status===400)data=await call(false);else throw e;}
  return {result:normalizeResult(parseDiagnosisJson(openAiText(data))),model,provider:"localserver"};
}
export async function testEngine(provider,cfg,fetchImpl=fetch){
  if(provider==="gemini"){await fetchJson(fetchImpl,
    `https://generativelanguage.googleapis.com/v1beta/models/${cfg.model}`,
    {headers:{"x-goog-api-key":cfg.geminiKey}});return{models:[cfg.model]};}
  if(provider==="groq"){await fetchJson(fetchImpl,
    `https://api.groq.com/openai/v1/models/${GROQ_MODEL}`,
    {headers:{Authorization:`Bearer ${cfg.groqKey}`}});return{models:[GROQ_MODEL]};}
  if(provider==="ollama"){const d=await fetchJson(fetchImpl,validateEndpoint(cfg.ollamaUrl)+"/api/tags",{},15000);
    return{models:ollamaModels(d)};}
  if(provider==="localserver"){const d=await fetchJson(fetchImpl,validateEndpoint(cfg.localServerUrl)+"/models",
    {headers:cfg.localServerKey?{Authorization:`Bearer ${cfg.localServerKey}`}:{}},15000);
    return{models:openAiModels(d)};}
  throw new Error("unknown provider");
}
export async function doctorChat(provider,cfg,prompt,fetchImpl=fetch){
  if(provider==="gemini"){const d=await fetchJson(fetchImpl,
    `https://generativelanguage.googleapis.com/v1beta/models/${cfg.model}:generateContent`,
    {method:"POST",headers:{"x-goog-api-key":cfg.geminiKey,"Content-Type":"application/json"},
     body:JSON.stringify({contents:[{role:"user",parts:[{text:prompt}]}]})});
    return geminiText(d);}
  if(provider==="ollama"){const d=await fetchJson(fetchImpl,validateEndpoint(cfg.ollamaUrl)+"/api/chat",
    {method:"POST",headers:{"Content-Type":"application/json"},
     body:JSON.stringify({model:cfg.ollamaModel||"llava",stream:false,
       messages:[{role:"user",content:prompt}]})},180000);
    return ollamaText(d);}
  const isGroq=provider==="groq";
  const url=isGroq?"https://api.groq.com/openai/v1/chat/completions"
    :validateEndpoint(cfg.localServerUrl)+"/chat/completions";
  const key=isGroq?cfg.groqKey:cfg.localServerKey;
  const d=await fetchJson(fetchImpl,url,{method:"POST",
    headers:{"Content-Type":"application/json",...(key?{Authorization:`Bearer ${key}`}:{})},
    body:JSON.stringify({model:isGroq?GROQ_MODEL:cfg.localServerModel,
      messages:[{role:"user",content:prompt}]})},180000);
  return openAiText(d);
}
