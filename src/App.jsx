import React,{useEffect,useMemo,useRef,useState} from "react";
import {I18N,LEGAL} from "./i18n.js";
import * as E from "./engines.js";
import {LOCAL_LABELS,CARE_GUIDANCE,localLabel,runLocal,selfTest,verifyModel,ensureLocal,analyzeQuality} from "./localEngine.js";
import {Icon} from "./icons.jsx";
import {kvGet,kvSet,uid,reminderDue,aggregateTop3} from "./storage.js";

const ENGINE_META=[
 {id:"local",icon:"smartphone",name:"engineLocal",sub:"engineLocalSub"},
 {id:"gemini",icon:"sparkles",name:"engineGemini",sub:"engineGeminiSub"},
 {id:"groq",icon:"zap",name:"engineGroq",sub:"engineGroqSub"},
 {id:"ollama",icon:"server",name:"engineOllama",sub:"engineOllamaSub"},
 {id:"localserver",icon:"monitor",name:"engineLocalServer",sub:"engineLocalServerSub"},
 {id:"compare",icon:"scale",name:"engineCompare",sub:"engineCompareSub"}];
const DEFAULT_SETTINGS={lang:"en",engine:"local",compareProvider:"gemini",model:E.FREE_MODELS[0],
 ollamaUrl:"http://localhost:11434",ollamaModel:"llava",localServerUrl:"http://localhost:1234/v1",
 localServerModel:"",fallback:true,consent:false,remindersPaused:false};

function loadImageFile(file){
 return new Promise((resolve,reject)=>{
  if(!file.type?.startsWith("image/"))return reject(new Error("image"));
  if(file.size>20*1024*1024)return reject(new Error("payload"));
  const url=URL.createObjectURL(file),img=new Image();
  img.onload=()=>{try{
    const scale=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));
    let w=Math.round(img.naturalWidth*scale),h=Math.round(img.naturalHeight*scale);
    let cv=document.createElement("canvas");cv.width=w;cv.height=h;
    cv.getContext("2d").drawImage(img,0,0,w,h);
    let q=.85,dataUrl=cv.toDataURL("image/jpeg",q);
    while(dataUrl.length>1200000&&q>.45){q-=.12;dataUrl=cv.toDataURL("image/jpeg",q);}
    while(dataUrl.length>1200000&&Math.max(cv.width,cv.height)>800){
      const n=document.createElement("canvas");
      n.width=Math.round(cv.width*.8);n.height=Math.round(cv.height*.8);
      n.getContext("2d").drawImage(cv,0,0,n.width,n.height);cv=n;
      dataUrl=cv.toDataURL("image/jpeg",.72);}
    const ts=Math.min(1,320/Math.max(cv.width,cv.height));
    const tc=document.createElement("canvas");
    tc.width=Math.round(cv.width*ts);tc.height=Math.round(cv.height*ts);
    tc.getContext("2d").drawImage(cv,0,0,tc.width,tc.height);
    URL.revokeObjectURL(url);
    resolve({dataUrl,base64:dataUrl.split(",")[1],mime:"image/jpeg",
      thumb:tc.toDataURL("image/jpeg",.75),name:file.name||"photo.jpg",
      quality:analyzeQuality(cv,img.naturalWidth,img.naturalHeight)});
  }catch(e){reject(e);}};
  img.onerror=()=>reject(new Error("image"));img.src=url;});
}

export default function App(){
 const [view,setView]=useState("diagnose");
 const [settings,setSettings]=useState(DEFAULT_SETTINGS);
 const [keys,setKeys]=useState({geminiKey:"",groqKey:"",localServerKey:""}); // session only
 const [images,setImages]=useState([]);
 const [ctx,setCtx]=useState({name:"",location:"",watering:"",sunlight:"",notes:"",plantId:""});
 const [busy,setBusy]=useState(false);const [progress,setProgress]=useState(0);
 const [entry,setEntry]=useState(null);
 const [error,setError]=useState(null);
 const [qualityOk,setQualityOk]=useState(false);
 const [history,setHistory]=useState([]);
 const [plants,setPlants]=useState([]);
 const [reminders,setReminders]=useState([]);
 const [online,setOnline]=useState(navigator.onLine);
 const [installEvt,setInstallEvt]=useState(null);
 const [legal,setLegal]=useState(null);
 const [toast,setToast]=useState("");
 const [testResults,setTestResults]=useState({});
 const camRef=useRef(),galRef=useRef();
 const lang=settings.lang,t=k=>I18N[lang][k]||I18N.en[k]||k;
 const cfg={...settings,...keys};

 useEffect(()=>{(async()=>{
   const s=await kvGet("settings",null);if(s)setSettings({...DEFAULT_SETTINGS,...s});
   setHistory(await kvGet("history",[]));setPlants(await kvGet("plants",[]));
   setReminders(await kvGet("reminders",[]));})();
   const on=()=>setOnline(true),off=()=>setOnline(false);
   addEventListener("online",on);addEventListener("offline",off);
   const bip=e=>{e.preventDefault();setInstallEvt(e);};
   addEventListener("beforeinstallprompt",bip);
   const paste=e=>{const f=[...(e.clipboardData?.files||[])].filter(f=>f.type.startsWith("image/"));
     if(f.length)addFiles(f);};
   addEventListener("paste",paste);
   return()=>{removeEventListener("online",on);removeEventListener("offline",off);
     removeEventListener("beforeinstallprompt",bip);removeEventListener("paste",paste);};
 },[]);
 useEffect(()=>{document.documentElement.lang=lang;},[lang]);
 const saveSettings=s=>{setSettings(s);kvSet("settings",s);};
 const patchSettings=p=>saveSettings({...settings,...p});
 const persist=(key,val,setter)=>{setter(val);kvSet(key,val);};
 const showToast=m=>{setToast(m);setTimeout(()=>setToast(""),3200);};
 const dueCount=useMemo(()=>settings.remindersPaused?0:
   reminders.filter(r=>reminderDue(r)).length,[reminders,settings.remindersPaused]);

 async function addFiles(files){
   try{const loaded=[];
     for(const f of [...files].slice(0,4))loaded.push(await loadImageFile(f));
     setImages(prev=>[...prev,...loaded].slice(-4));setQualityOk(false);setError(null);
   }catch{setError({msg:t("errImage"),detail:""});}
 }
 const provider=settings.engine==="compare"?settings.compareProvider
   :["gemini","groq","ollama","localserver"].includes(settings.engine)?settings.engine:null;
 const needsKey=provider==="gemini"||provider==="groq";
 const hasKey=!needsKey||!!keys[provider+"Key"];

 function contextText(){
   const lines=[];
   if(ctx.name)lines.push("Plant name given by user: "+ctx.name);
   if(ctx.location)lines.push("Location: "+ctx.location);
   if(ctx.watering)lines.push("Watering: "+ctx.watering);
   if(ctx.sunlight)lines.push("Sunlight: "+ctx.sunlight);
   if(ctx.notes)lines.push("User symptoms/notes: "+ctx.notes);
   const plant=plants.find(p=>p.id===ctx.plantId);
   if(plant)lines.push(`Saved plant profile: ${plant.name} (${plant.category||""}). Notes: ${plant.notes||""}`);
   return lines.join("\n")||"No extra context provided.";
 }
 async function callProvider(p,localTop3){
   const prompt=E.buildPrompt({lang,context:contextText(),localTop3,
     imageCount:images.length,labels:LOCAL_LABELS});
   if(p==="gemini")return E.callGemini({key:keys.geminiKey,model:settings.model,prompt,images});
   if(p==="groq")return E.callGroq({key:keys.groqKey,prompt,images});
   if(p==="ollama")return E.callOllama({url:settings.ollamaUrl,model:settings.ollamaModel,prompt,images});
   return E.callLocalServer({url:settings.localServerUrl,model:settings.localServerModel,
     key:keys.localServerKey,prompt,images});
 }
 async function analyze(){
   if(!images.length){setError({msg:t("needPhoto"),detail:""});return;}
   setBusy(true);setProgress(5);setError(null);setEntry(null);
   const base={id:uid(),date:new Date().toISOString(),engine:settings.engine,
     plantId:ctx.plantId||null,thumb:images[0].thumb,context:{...ctx}};
   try{
     let result=null,local=null,model=null,fallbackNote=null,usedProvider=provider;
     if(settings.engine==="local"||settings.engine==="compare"){
       local=await runLocal(images,aggregateTop3,setProgress);
     }
     if(provider){
       try{const out=await callProvider(provider,local?.top3);
         result=out.result;model=out.model;
         if(out.fallbackFrom)fallbackNote=`${out.fallbackFrom} > ${out.model}`;
       }catch(e){
         if(E.shouldFallback(e,settings.fallback)){
           if(!local)local=await runLocal(images,aggregateTop3,setProgress);
           fallbackNote=`${provider}: ${t(E.classifyError(e,provider))} > Local`;
           usedProvider=null;
         }else throw e;
       }
     }
     const done={...base,result,local,model,provider:usedProvider,fallbackNote};
     setEntry(done);
     persist("history",[done,...history].slice(0,50),setHistory);
     showToast(t("saveHistory"));
   }catch(e){
     setError({msg:t(e.kind==="local"?"errLocal":E.classifyError(e,provider)),
       detail:String(e.detail||e.message||"").slice(0,300)});
   }finally{setBusy(false);setProgress(0);}
 }
 const qualityIssues=images[0]?.quality?.issues||[];

 return <div className="app">
  <header className="topbar">
    <div className="brand"><span className="logo"><Icon name="leaf" size={20}/></span>
      <strong>PlantCare <span className="ai-badge">AI</span></strong>
      <span className="ver">v2.0.2</span></div>
    <div className="lang" role="group" aria-label="Language">
      {["en","fr"].map(l=><button key={l} className={lang===l?"on":""}
        onClick={()=>patchSettings({lang:l})}>{l.toUpperCase()}</button>)}
    </div>
  </header>

  <main>
  {view==="diagnose"&&<section>
    <div className="hero"><h1>{t("hero1")}<br/><span className="hl">{t("hero2")}</span></h1>
      <p>{t("heroSub")}</p>
      {(dueCount>0||installEvt)&&<div className="chips">
        {dueCount>0&&<span className="chip warn"><Icon name="bell" size={14}/> {dueCount} {t("dueReminders")}</span>}
        {installEvt&&<button className="chip btn-chip" onClick={async()=>{installEvt.prompt();setInstallEvt(null);}}>{t("install")}</button>}
      </div>}
    </div>

    {!settings.consent&&<div className="card consent"><h2>{t("consentTitle")}</h2>
      <p>{t("consentBody")}</p>
      <div className="row-gap">
        <button className="btn primary" onClick={()=>patchSettings({consent:true})}>{t("consentAccept")}</button>
      </div></div>}

    <ol className="steps"><li className="on">{t("stepPhoto")}</li>
      <li className={images.length?"on":""}>{t("stepEngine")}</li>
      <li className={entry?"on":""}>{t("stepResult")}</li></ol>

    <div className="card">
      <div className="drop" role="button" tabIndex={0} aria-label={t("dropTitle")}
        onClick={()=>galRef.current.click()}
        onDragOver={e=>e.preventDefault()}
        onDrop={e=>{e.preventDefault();addFiles(e.dataTransfer.files);}}>
        <div className="drop-icon"><Icon name="leaf" size={34}/></div><strong>{t("dropTitle")}</strong><p>{t("dropSub")}</p>
      </div>
      <input ref={camRef} type="file" accept="image/*" capture="environment" hidden
        onChange={e=>{addFiles(e.target.files);e.target.value="";}}/>
      <input ref={galRef} type="file" accept="image/*" multiple hidden
        onChange={e=>{addFiles(e.target.files);e.target.value="";}}/>
      <div className="row-gap">
        <button className="btn grow" onClick={()=>camRef.current.click()}><Icon name="camera" size={18}/> {t("camera")}</button>
        <button className="btn grow" onClick={()=>galRef.current.click()}><Icon name="image" size={18}/> {t("gallery")}</button>
      </div>
      {images.length>0&&<div className="thumbs">{images.map((im,i)=>
        <figure key={i}><img src={im.thumb} alt=""/>
          <button aria-label="Remove" onClick={()=>setImages(images.filter((_,j)=>j!==i))}><Icon name="x" size={14}/></button>
        </figure>)}</div>}
      {qualityIssues.length>0&&!qualityOk&&<div className="alert warn">
        <strong>{t("qualityTitle")}</strong><p>{t("qualityBody")}</p>
        <ul>{qualityIssues.map(k=><li key={k}>{t(k)}</li>)}</ul>
        <div className="row-gap">
          <button className="btn small" onClick={()=>camRef.current.click()}>{t("qualityRetake")}</button>
          <button className="btn small primary" onClick={()=>setQualityOk(true)}>{t("qualityProceed")}</button>
        </div></div>}
    </div>

    <details className="card"><summary>{t("context")}</summary>
      <div className="form">
        <label>{t("plantName")}<input value={ctx.name}
          onChange={e=>setCtx({...ctx,name:e.target.value})}/></label>
        <label>{t("linkPlant")}<select value={ctx.plantId}
          onChange={e=>setCtx({...ctx,plantId:e.target.value})}>
          <option value="">{t("none")}</option>
          {plants.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label>{t("location")}<select value={ctx.location}
          onChange={e=>setCtx({...ctx,location:e.target.value})}>
          <option value="">{t("none")}</option><option>{t("indoor")}</option><option>{t("outdoor")}</option></select></label>
        <label>{t("watering")}<input value={ctx.watering}
          onChange={e=>setCtx({...ctx,watering:e.target.value})} placeholder="e.g. 2x / week"/></label>
        <label>{t("sunlight")}<input value={ctx.sunlight}
          onChange={e=>setCtx({...ctx,sunlight:e.target.value})} placeholder="e.g. bright indirect"/></label>
        <label>{t("notes")}<textarea rows={3} value={ctx.notes}
          onChange={e=>setCtx({...ctx,notes:e.target.value})}/></label>
      </div></details>

    <div className="card"><h2>{t("engine")}</h2>
      <div className="engine-list" role="radiogroup">{ENGINE_META.map(m=>
        <button key={m.id} className={"engine"+(settings.engine===m.id?" on":"")} role="radio" aria-checked={settings.engine===m.id}
          onClick={()=>patchSettings({engine:m.id})}>
          <span className="e-icon"><Icon name={m.icon} size={22}/></span><strong>{t(m.name)}</strong>
          <small>{t(m.sub)}</small></button>)}</div>
      {settings.engine==="compare"&&<label className="field">{t("compareWith")}
        <select value={settings.compareProvider}
          onChange={e=>patchSettings({compareProvider:e.target.value})}>
          {["gemini","groq","ollama","localserver"].map(p=>
            <option key={p} value={p}>{t(ENGINE_META.find(m=>m.id===p).name)}</option>)}
        </select></label>}
      {needsKey&&!hasKey&&<div className="alert warn">{t("errKey")}
        <button className="btn small" onClick={()=>setView("settings")}>{t("settings")}</button></div>}
      <p className="hint">{settings.engine==="local"?t("readyLocal"):t("readyCloud")}</p>

    </div>

    <div className="analyze-bar">
      {busy&&<div className="progress" role="progressbar" aria-valuenow={progress} aria-valuemin="0" aria-valuemax="100">
        <i style={{width:Math.max(8,progress)+"%"}}/></div>}
      <button className="btn primary big" disabled={busy||!images.length||!settings.consent}
        onClick={analyze}>{busy?(progress>0&&progress<100?t("loadingEngine"):t("analyzing")):<><Icon name="search" size={19}/> {t("analyze")}</>}</button>
    </div>
    {error&&<div className="alert error" role="alert"><strong>{t("error")}</strong>
      <p>{error.msg}</p>{error.detail&&<code>{error.detail}</code>}<button className="btn small primary" onClick={analyze}>{t("retry")}</button></div>}
    {entry&&<Result entry={entry} t={t} lang={lang}
      onNew={()=>{setEntry(null);setImages([]);window.scrollTo({top:0,behavior:"smooth"});}}/>}
  </section>}

  {view==="plants"&&<Plants t={t} lang={lang} plants={plants} history={history}
    reminders={reminders} settings={settings} cfg={cfg} provider={provider}
    persist={persist} setPlants={setPlants} setReminders={setReminders}
    patchSettings={patchSettings} showToast={showToast}/>}
  {view==="history"&&<section><h1 className="page-title">{t("historyTitle")}</h1>
    {!history.length&&<div className="card"><p>{t("noHistory")}</p></div>}
    {history.map(h=><button key={h.id} className="card hist" onClick={()=>{setEntry(h);setView("diagnose");}}>
      {h.thumb&&<img src={h.thumb} alt=""/>}
      <span><strong>{h.result?.identifiedPlant||(h.local?localLabel(h.local.top3[0].idx,lang).plant:"—")}</strong>
      <small>{h.result?.primaryDiagnosis||(h.local?localLabel(h.local.top3[0].idx,lang).condition:"")}</small>
      <small>{new Date(h.date).toLocaleString(lang)} · {h.provider||"local"}{h.model?" · "+h.model:""}</small></span>
    </button>)}
    {history.length>0&&<button className="btn danger" onClick={()=>persist("history",[],setHistory)}>{t("clearHistory")}</button>}
  </section>}
  {view==="settings"&&<Settings t={t} lang={lang} settings={settings} keys={keys}
    setKeys={setKeys} patchSettings={patchSettings} online={online}
    testResults={testResults} setTestResults={setTestResults} cfg={cfg}
    setLegal={setLegal} showToast={showToast}/>}
  </main>

  <footer>{t("footer")} <button className="link" onClick={()=>setLegal("terms")}>{t("terms")}</button>
    {" · "}<button className="link" onClick={()=>setLegal("privacy")}>{t("privacy")}</button></footer>

  <nav className="bottom-nav">
    {[["diagnose","leaf",t("diagnose")],["plants","sprout",t("plants")],
      ["history","history",t("history")],["settings","settings",t("settings")]].map(([id,icon,label])=>
      <button key={id} className={view===id?"on":""}
        onClick={()=>{setView(id);window.scrollTo({top:0});}}>
        <span className="nav-icon"><Icon name={icon} size={21}/></span><small>{label}</small></button>)}
  </nav>
  {toast&&<div className="toast">{toast}</div>}
  {legal&&<div className="modal" onClick={()=>setLegal(null)}>
    <div className="modal-card" onClick={e=>e.stopPropagation()}>
      <button className="modal-x" aria-label="Close" onClick={()=>setLegal(null)}><Icon name="x" size={16}/></button>
      <h2>{LEGAL[lang][legal].title}</h2><p>{LEGAL[lang][legal].intro}</p>
      {LEGAL[lang][legal].sections.map(([h,b])=><div key={h}><h3>{h}</h3><p>{b}</p></div>)}
    </div></div>}
 </div>;
}

function Bars({items}){return <div className="preds">{items.map((p,i)=>
  <div key={i} className={"pred"+(i===0?" top":"")}>
    <div className="pred-head"><strong>{p.name}</strong><span>{Math.round(p.pct)}%</span></div>
    {p.sub&&<small>{p.sub}</small>}
    <div className="bar"><i style={{width:Math.min(100,p.pct)+"%"}}/></div>
    {p.reasoning&&<p className="reason">{p.reasoning}</p>}
  </div>)}</div>;}

function Result({entry,t,lang,onNew}){
 const r=entry.result,local=entry.local;
 const topLocal=local?localLabel(local.top3[0].idx,lang):null;
 let agreement=null;
 if(r&&local){const hay=(r.identifiedPlant+" "+r.primaryDiagnosis+" "+r.summary).toLowerCase();
   const plantHit=hay.includes(LOCAL_LABELS[local.top3[0].idx][0].split(" (")[0].toLowerCase());
   const condHit=hay.includes(LOCAL_LABELS[local.top3[0].idx][1].toLowerCase().split(" ")[0]);
   agreement=plantHit&&condHit?"agree":(plantHit||condHit)?"partial":"disagree";}
 const care=local?(CARE_GUIDANCE[lang]||CARE_GUIDANCE.en)[topLocal.category]||[]:[];
 return <section className="result"><h2 className="page-title">{t("result")}</h2>
  {entry.fallbackNote&&<div className="alert warn"><strong>{t("fallbackTitle")}</strong>
    <p>{entry.fallbackNote}</p></div>}
  {agreement&&<div className="alert info"><strong>{t("agreement")}:</strong> {t(agreement)}</div>}
  {r&&<div className="card">
    <div className="result-head"><div><h3>{r.identifiedPlant}</h3>
      {r.scientificName&&<em>{r.scientificName}</em>}</div>
      <div className="score">{r.healthScore}<small>/100 {t("health")}</small></div></div>
    <p className="diag">{r.primaryDiagnosis}</p>
    <div className="chips"><span className="chip">{t("cat_"+r.conditionCategory)}</span>
      <span className="chip">{t("severity")}: {r.severity}</span>
      <span className="chip">{t("confidence")}: {r.confidence}%</span>
      {entry.model&&<span className="chip">{entry.model}</span>}</div>
    {r.insufficientImage&&<div className="alert warn"><strong>{t("insufficient")}</strong>
      <p>{r.additionalImagesRequest}</p></div>}
    <p>{r.summary}</p><p className="hint">{t("confidenceNote")}</p>
    <h4>{t("top3")}</h4>
    <Bars items={[{name:r.primaryDiagnosis,pct:r.confidence},
      ...r.differentialDiagnoses.slice(0,2).map(d=>({name:d.name,pct:d.likelihood,reasoning:d.reasoning}))]}/>
    <Section title={t("evidence")} items={r.visibleEvidence}/>
    <Section title={t("causes")} items={r.likelyCauses}/>
    <Section title={t("actions")} items={r.immediateActions}/>
    {r.treatmentPlan.length>0&&<><h4>{t("treatment")}</h4><ol className="plan">
      {r.treatmentPlan.map((s,i)=><li key={i}><strong>{s.step}</strong>
        {s.timing&&<span className="chip">{s.timing}</span>}<p>{s.details}</p></li>)}</ol></>}
    <Section title={t("prevention")} items={r.prevention}/>
    {r.consultAgronomist&&<><h4>{t("agronomist")}</h4><p>{r.consultAgronomist}</p></>}
    {r.followUp&&<><h4>{t("followUp")}</h4><p>{r.followUp}</p></>}
  </div>}
  {local&&<div className="card">
    <h3><Icon name="smartphone" size={20}/> {topLocal.plant} — {topLocal.condition}</h3>
    <div className="chips"><span className="chip">{t("cat_"+topLocal.category)}</span>
      <span className="chip">{t("reliability")}: {t("rel"+local.reliability.level[0].toUpperCase()+local.reliability.level.slice(1))}</span>
      {local.imageCount>1&&<span className="chip">{local.imagesAgree}/{local.imageCount} <Icon name="camera" size={13}/></span>}</div>
    <p className="hint">{t("confidenceNote")}</p>
    <Bars items={local.top3.map(p=>{const l=localLabel(p.idx,lang);
      return{name:l.condition,pct:p.score*100,sub:l.plant+" · "+t("cat_"+l.category)};})}/>
    {local.lesion!=null&&topLocal.category!=="healthy"&&
      <p className="lesion"><Icon name="leaf" size={16}/> ~{Math.round(local.lesion*100)}%</p>}
    <Section title={t("care")} items={care}/>
    <p className="hint">{t("limits")}</p>
  </div>}
  <button className="btn primary big" onClick={onNew}>{t("newDiagnosis")}</button>
 </section>;
}
function Section({title,items}){if(!items?.length)return null;
 return <><h4>{title}</h4><ul className="ticks">{items.map((x,i)=><li key={i}>{x}</li>)}</ul></>;}

function Plants({t,lang,plants,history,reminders,settings,cfg,provider,persist,
  setPlants,setReminders,patchSettings,showToast}){
 const [form,setForm]=useState(null);
 const [obs,setObs]=useState({});
 const [remForm,setRemForm]=useState({plantId:"",type:"wateringR",everyDays:3,label:""});
 const [question,setQuestion]=useState("");
 const [answer,setAnswer]=useState("");
 const [asking,setAsking]=useState(false);
 const savePlant=()=>{if(!form.name.trim())return;
   const list=form.id?plants.map(p=>p.id===form.id?form:p)
     :[...plants,{...form,id:uid(),createdAt:new Date().toISOString(),observations:[],watering:[]}];
   persist("plants",list,setPlants);setForm(null);};
 const updatePlant=(id,patch)=>persist("plants",
   plants.map(p=>p.id===id?{...p,...patch}:p),setPlants);
 async function askDoctor(){
   if(!question.trim())return;setAsking(true);setAnswer("");
   const context=plants.map(p=>`${p.name} (${p.category||""}) notes:${p.notes||""} `+
     `observations:${(p.observations||[]).slice(-3).map(o=>o.text).join("; ")} `+
     `watered:${(p.watering||[]).slice(-3).join(", ")}`).join("\n");
   const diags=history.slice(0,5).map(h=>h.result?
     `${h.result.identifiedPlant}: ${h.result.primaryDiagnosis}`:
     h.local?localLabel(h.local.top3[0].idx,lang).condition:"").join("\n");
   const prompt=`You are a plant doctor. Answer in ${lang==="fr"?"French":"English"}, practical, transparent about uncertainty, never a confirmed diagnosis.\nPlants:\n${context||"none"}\nRecent diagnoses:\n${diags||"none"}\nQuestion: ${question}`;
   try{
     const p=provider||(cfg.geminiKey?"gemini":cfg.groqKey?"groq":null);
     if(p&&(p==="ollama"||p==="localserver"||cfg[p+"Key"])){
       setAnswer(await E.doctorChat(p,cfg,prompt));
     }else{
       const due=reminders.filter(r=>reminderDue(r));
       setAnswer(`${t("doctorLocalNote")}\n\n${plants.length?plants.map(p=>
         `${p.name}: ${(p.observations||[]).slice(-1)[0]?.text||p.notes||"—"}`).join("\n"):"—"}`+
         (due.length?`\n${due.length} ${t("dueReminders")}`:"")+
         `\n\n${history[0]?.result?t("summary")+": "+history[0].result.summary:""}`);
     }
   }catch(e){setAnswer(t(E.classifyError(e,provider))+" "+String(e.detail||e.message||""));}
   setAsking(false);
 }
 return <section><h1 className="page-title">{t("plantsTitle")}</h1>
  {!plants.length&&!form&&<div className="card"><p>{t("noPlants")}</p></div>}
  <div className="plant-grid">{plants.map(p=><div className="card plant" key={p.id}>
    {p.photo&&<img className="plant-img" src={p.photo} alt=""/>}
    <h3>{p.name}</h3><small>{p.category} · {history.filter(h=>h.plantId===p.id).length} {t("diagnoses")}</small>
    {p.notes&&<p>{p.notes}</p>}
    <h4>{t("observations")}</h4>
    <ul className="ticks">{(p.observations||[]).slice(-5).map((o,i)=>
      <li key={i}>{o.text} <small>{new Date(o.date).toLocaleDateString(lang)}</small></li>)}</ul>
    <div className="row-gap"><input className="grow" value={obs[p.id]||""}
      onChange={e=>setObs({...obs,[p.id]:e.target.value})} placeholder={t("addObservation")}/>
      <button className="btn small" onClick={()=>{if(!obs[p.id])return;
        updatePlant(p.id,{observations:[...(p.observations||[]),
          {text:obs[p.id],date:new Date().toISOString()}]});setObs({...obs,[p.id]:""});}}>+</button></div>
    <h4>{t("wateringLog")}</h4>
    <p><small>{(p.watering||[]).slice(-5).map(d=>new Date(d).toLocaleDateString(lang)).join(" · ")||"—"}</small></p>
    <div className="row-gap">
      <button className="btn small primary" onClick={()=>
        updatePlant(p.id,{watering:[...(p.watering||[]),new Date().toISOString()]})}><Icon name="droplet" size={16}/> {t("wateredToday")}</button>
      <button className="btn small" onClick={()=>setForm(p)}>{t("editPlant")}</button>
      <button className="btn small danger" onClick={()=>
        persist("plants",plants.filter(x=>x.id!==p.id),setPlants)}>{t("delete")}</button>
    </div></div>)}</div>
  {form?<div className="card"><h2>{form.id?t("editPlant"):t("addPlant")}</h2><div className="form">
    <label>{t("name")}<input value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
    <label>{t("category")}<input value={form.category||""} onChange={e=>setForm({...form,category:e.target.value})}/></label>
    <label>{t("notesLabel")}<textarea rows={3} value={form.notes||""}
      onChange={e=>setForm({...form,notes:e.target.value})}/></label>
    <label>{t("photo")}<input type="file" accept="image/*" onChange={async e=>{
      if(e.target.files[0]){const im=await loadImageFile(e.target.files[0]);
        setForm(f=>({...f,photo:im.thumb}));}}}/></label>
    <div className="row-gap"><button className="btn primary" onClick={savePlant}>{t("save")}</button>
      <button className="btn" onClick={()=>setForm(null)}>{t("cancel")}</button></div>
  </div></div>
  :<button className="btn primary big" onClick={()=>setForm({name:"",category:"",notes:""})}><Icon name="plus" size={17}/> {t("addPlant")}</button>}

  <div className="card"><h2><Icon name="stethoscope" size={21}/> {t("doctor")}</h2><p className="hint">{t("doctorSub")}</p>
    <textarea rows={3} value={question} placeholder={t("doctorPlaceholder")}
      onChange={e=>setQuestion(e.target.value)}/>
    <button className="btn primary" disabled={asking} onClick={askDoctor}>
      {asking?t("analyzing"):t("ask")}</button>
    {answer&&<div className="answer">{answer}</div>}</div>

  <div className="card"><h2><Icon name="bell" size={21}/> {t("reminders")}</h2>
    <label className="check"><input type="checkbox" checked={settings.remindersPaused}
      onChange={e=>patchSettings({remindersPaused:e.target.checked})}/>{t("pauseAll")}</label>
    {reminders.map(r=><div className="reminder" key={r.id}>
      <span>{reminderDue(r)&&!settings.remindersPaused?<span className="due-dot" aria-hidden="true"/>:""}{t(r.type)||r.label}
        {r.label&&r.type==="custom"?" "+r.label:""} · {plants.find(p=>p.id===r.plantId)?.name||""}
        <small> / {r.everyDays}d</small></span>
      <span className="row-gap">
        <button className="btn small" onClick={()=>{persist("reminders",
          reminders.map(x=>x.id===r.id?{...x,lastDone:new Date().toISOString()}:x),setReminders);
          if(r.type==="wateringR"&&r.plantId){const p=plants.find(x=>x.id===r.plantId);
            if(p)updatePlant(p.id,{watering:[...(p.watering||[]),new Date().toISOString()]});}}}>{t("done")}</button>
        <button className="btn small" onClick={()=>persist("reminders",
          reminders.map(x=>x.id===r.id?{...x,enabled:!x.enabled}:x),setReminders)} aria-label={r.enabled?"Pause":"Resume"}><Icon name={r.enabled?"pause":"play"} size={15}/></button>
        <button className="btn small danger" onClick={()=>persist("reminders",
          reminders.filter(x=>x.id!==r.id),setReminders)} aria-label="Delete"><Icon name="x" size={15}/></button></span></div>)}
    <div className="form">
      <label>{t("plants")}<select value={remForm.plantId}
        onChange={e=>setRemForm({...remForm,plantId:e.target.value})}>
        <option value="">{t("none")}</option>
        {plants.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label>{t("reminderType")}<select value={remForm.type}
        onChange={e=>setRemForm({...remForm,type:e.target.value})}>
        {["wateringR","fertilizing","light","custom"].map(x=>
          <option key={x} value={x}>{t(x)}</option>)}</select></label>
      {remForm.type==="custom"&&<label>{t("name")}<input value={remForm.label}
        onChange={e=>setRemForm({...remForm,label:e.target.value})}/></label>}
      <label>{t("everyDays")}<input type="number" min="1" max="365" value={remForm.everyDays}
        onChange={e=>setRemForm({...remForm,everyDays:Math.max(1,Number(e.target.value)||1)})}/></label>
      <div className="row-gap">
        <button className="btn primary" onClick={()=>persist("reminders",
          [...reminders,{...remForm,id:uid(),enabled:true,createdAt:new Date().toISOString(),lastDone:null}],
          setReminders)}><Icon name="plus" size={17}/> {t("addReminder")}</button>
        {"Notification" in window&&<button className="btn" onClick={async()=>{
          const p=await Notification.requestPermission();showToast(p);}}>{t("enableNotifications")}</button>}
      </div></div></div>
 </section>;
}

function Settings({t,lang,settings,keys,setKeys,patchSettings,online,
  testResults,setTestResults,cfg,setLegal,showToast}){
 const [show,setShow]=useState({});
 const [localMsg,setLocalMsg]=useState("");
 async function runTest(p){
   setTestResults(r=>({...r,[p]:{busy:true}}));
   try{let msg;
     if(p==="local"){const v=await verifyModel();
       msg=`${(v.bytes/1048576).toFixed(2)} MB · SHA-256 ${v.hashOk===null?"?":v.hashOk?"OK":"MISMATCH"}`;}
     else{const out=await E.testEngine(p,cfg);
       msg=`${t("testOk")} · ${t("modelsFound")}: ${out.models.slice(0,6).join(", ")||"—"}`;}
     setTestResults(r=>({...r,[p]:{ok:true,msg}}));
   }catch(e){setTestResults(r=>({...r,[p]:{ok:false,
     msg:t(E.classifyError(e,p))+" "+String(e.detail||e.message||"").slice(0,160)}}));}
 }
 const keyField=(label,field)=> <label>{label}
   <span className="row-gap"><input className="grow" type={show[field]?"text":"password"}
     value={keys[field]} autoComplete="off"
     onChange={e=>setKeys({...keys,[field]:e.target.value})}/>
   <button type="button" className="btn small"
     onClick={()=>setShow({...show,[field]:!show[field]})}>{show[field]?t("hide"):t("show")}</button>
   {keys[field]&&<button type="button" className="btn small danger"
     onClick={()=>setKeys({...keys,[field]:""})}>{t("remove")}</button>}</span></label>;
 const statusFor=id=>id==="local"?t("statusReady")
   :(id==="gemini"||id==="groq")&&!keys[id+"Key"]?t("statusNeedsKey")
   :!online&&!E.isLocalProvider(id)?t("statusOffline"):t("statusReady");
 return <section><h1 className="page-title">{t("settingsTitle")}</h1>
  <h2 className="group-title">{t("engine")}</h2><div className="card"><h2>{t("engineManager")}</h2>
    {ENGINE_META.filter(m=>m.id!=="compare").map(m=><div className="manager-row" key={m.id}>
      <span className="manager-name"><Icon name={m.icon} size={18}/> <strong>{t(m.name)}</strong>
        {settings.engine===m.id&&<span className="chip on-chip">{t("active")}</span>}
        <small>{statusFor(m.id)}</small>
        {testResults[m.id]&&<small className={testResults[m.id].ok?"ok-text":"err-text"}>
          {testResults[m.id].busy?t("testing"):testResults[m.id].msg}</small>}</span>
      <span className="row-gap">
        <button className="btn small" onClick={()=>patchSettings({engine:m.id})}>{t("active")}</button>
        <button className="btn small" disabled={testResults[m.id]?.busy}
          onClick={()=>runTest(m.id)}>{t("test")}</button></span></div>)}
    <label className="check"><input type="checkbox" checked={settings.fallback}
      onChange={e=>patchSettings({fallback:e.target.checked})}/>{t("fallbackToggle")}</label>
  </div>
  <div className="card"><h2><Icon name="sparkles" size={21}/> Gemini</h2><div className="form">
    {keyField(t("geminiKey"),"geminiKey")}
    <label>{t("geminiModel")}<select value={settings.model}
      onChange={e=>patchSettings({model:e.target.value})}>
      {E.FREE_MODELS.map(m=><option key={m} value={m}>{m} · FREE</option>)}</select></label>
    <p className="hint">{t("keySession")}</p></div></div>
  <div className="card"><h2><Icon name="zap" size={21}/> Groq</h2><div className="form">
    {keyField(t("groqKey"),"groqKey")}<p className="hint">{E.GROQ_MODEL} · {t("keySession")}</p></div></div>
  <div className="card"><h2><Icon name="server" size={21}/> Ollama</h2><div className="form">
    <label>{t("ollamaUrl")}<input value={settings.ollamaUrl}
      onChange={e=>patchSettings({ollamaUrl:e.target.value})}/></label>
    <label>{t("ollamaModel")}<input value={settings.ollamaModel} list="ollama-models"
      onChange={e=>patchSettings({ollamaModel:e.target.value})}/></label>
    <datalist id="ollama-models"><option value="llava"/><option value="llama3.2-vision"/>
      <option value="qwen2.5vl"/></datalist>
    <p className="hint">{t("ollamaHelp")}</p></div></div>
  <div className="card"><h2><Icon name="monitor" size={21}/> {t("engineLocalServer")}</h2><div className="form">
    <label>{t("localServerUrl")}<input value={settings.localServerUrl}
      onChange={e=>patchSettings({localServerUrl:e.target.value})}/></label>
    <label>{t("localServerModel")}<input value={settings.localServerModel}
      onChange={e=>patchSettings({localServerModel:e.target.value})}/></label>
    {keyField(t("localServerKey"),"localServerKey")}
    <p className="hint">{t("localServerHelp")}</p></div></div>
  <div className="card"><h2><Icon name="cpu" size={21}/> {t("localEngine")}</h2><p>{t("localHelp")}</p>
    <div className="row-gap">
      <button className="btn" onClick={()=>runTest("local")}>{t("modelCheck")}</button>
      <button className="btn" onClick={async()=>{setLocalMsg(t("testing"));
        try{await ensureLocal();setLocalMsg(t("statusReady"));}
        catch(e){setLocalMsg(t("errLocal")+" "+e.message);}}}>{t("preload")}</button>
      <button className="btn primary" onClick={async()=>{setLocalMsg(t("testing"));
        try{const r=await selfTest(lang);
          setLocalMsg(`${r.ms} ms · ${r.classes} classes · ${r.label}`);}
        catch(e){setLocalMsg(t("errLocal")+" "+String(e.message||"").slice(0,200));}}}>{t("selfTest")}</button>
    </div>
    {testResults.local&&<p className={testResults.local.ok?"ok-text":"err-text"}>
      {testResults.local.busy?t("testing"):testResults.local.msg}</p>}
    {localMsg&&<p>{localMsg}</p>}</div>
  <h2 className="group-title">{t("legal")}</h2><div className="card"><h2>{t("legal")}</h2><div className="row-gap">
    <button className="btn" onClick={()=>setLegal("terms")}>{t("terms")}</button>
    <button className="btn" onClick={()=>setLegal("privacy")}>{t("privacy")}</button></div>
    <p className="hint">{t("version")} 2.0.2</p></div>
 </section>;
}
