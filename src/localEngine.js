// Bundled ONNX local engine: MobileNetV2 PlantVillage 38 classes.
export const assetBase=()=>new URL("assets/",document.baseURI).href;
export const MODEL_URL="assets/plant-model.onnx";
export const MODEL_BYTES=2687635;
export const MODEL_SHA256="a8ebaf2279551114827f8aee2f501ebe17661793809b1e4db15b0f092e34a364"
export const LOCAL_LABELS=[
["Apple","Apple scab","Pommier","Tavelure du pommier","fungal","scab tavelure"],
["Apple","Black rot","Pommier","Pourriture noire","fungal","black rot pourriture noire"],
["Apple","Cedar apple rust","Pommier","Rouille grillagée","fungal","cedar rust rouille"],
["Apple","Healthy","Pommier","Saine","healthy","healthy saine sain"],
["Blueberry","Healthy","Myrtille","Saine","healthy","healthy saine sain"],
["Cherry","Powdery mildew","Cerisier","Oïdium","fungal","powdery mildew oidium oïdium"],
["Cherry","Healthy","Cerisier","Saine","healthy","healthy saine sain"],
["Corn (maize)","Cercospora / gray leaf spot","Maïs","Cercosporiose / taches grises","fungal","cercospora gray leaf spot cercosporiose"],
["Corn (maize)","Common rust","Maïs","Rouille commune","fungal","common rust rouille"],
["Corn (maize)","Northern leaf blight","Maïs","Helminthosporiose","fungal","northern leaf blight helminthosporiose"],
["Corn (maize)","Healthy","Maïs","Saine","healthy","healthy saine sain"],
["Grape","Black rot","Vigne","Pourriture noire (black-rot)","fungal","black rot pourriture noire"],
["Grape","Esca (black measles)","Vigne","Esca","fungal","esca measles"],
["Grape","Isariopsis leaf spot","Vigne","Taches foliaires à Isariopsis","fungal","isariopsis leaf spot"],
["Grape","Healthy","Vigne","Saine","healthy","healthy saine sain"],
["Orange","Citrus greening (HLB)","Oranger","Greening des agrumes (HLB)","bacterial","greening huanglongbing hlb"],
["Peach","Bacterial spot","Pêcher","Tache bactérienne","bacterial","bacterial spot tache bacterienne bactérienne"],
["Peach","Healthy","Pêcher","Saine","healthy","healthy saine sain"],
["Bell pepper","Bacterial spot","Poivron","Tache bactérienne","bacterial","bacterial spot tache bacterienne bactérienne"],
["Bell pepper","Healthy","Poivron","Saine","healthy","healthy saine sain"],
["Potato","Early blight","Pomme de terre","Alternariose (early blight)","fungal","early blight alternariose alternaria"],
["Potato","Late blight","Pomme de terre","Mildiou (late blight)","fungal","late blight mildiou phytophthora"],
["Potato","Healthy","Pomme de terre","Saine","healthy","healthy saine sain"],
["Raspberry","Healthy","Framboisier","Saine","healthy","healthy saine sain"],
["Soybean","Healthy","Soja","Saine","healthy","healthy saine sain"],
["Squash","Powdery mildew","Courge","Oïdium","fungal","powdery mildew oidium oïdium"],
["Strawberry","Leaf scorch","Fraisier","Brûlure des feuilles","fungal","leaf scorch brulure brûlure"],
["Strawberry","Healthy","Fraisier","Saine","healthy","healthy saine sain"],
["Tomato","Bacterial spot","Tomate","Tache bactérienne","bacterial","bacterial spot tache bacterienne bactérienne"],
["Tomato","Early blight","Tomate","Alternariose (early blight)","fungal","early blight alternariose alternaria"],
["Tomato","Late blight","Tomate","Mildiou (late blight)","fungal","late blight mildiou phytophthora"],
["Tomato","Leaf mold","Tomate","Cladosporiose (moisissure des feuilles)","fungal","leaf mold mould cladosporiose"],
["Tomato","Septoria leaf spot","Tomate","Septoriose","fungal","septoria septoriose"],
["Tomato","Spider mites (two-spotted)","Tomate","Acariens (araignée rouge)","pest","spider mite acarien araignee araignée"],
["Tomato","Target spot","Tomate","Tache cible (corynesporiose)","fungal","target spot corynespora corynesporiose"],
["Tomato","Yellow leaf curl virus","Tomate","Virus de l'enroulement jaune","viral","yellow leaf curl enroulement jaune tylcv"],
["Tomato","Mosaic virus","Tomate","Virus de la mosaïque","viral","mosaic mosaique mosaïque"],
["Tomato","Healthy","Tomate","Saine","healthy","healthy saine sain"]
];
export const CARE_GUIDANCE={
en:{
 healthy:["Keep your current watering and light routine — the leaf looks healthy.","Check the underside of leaves weekly for early spots or insects.","Feed lightly in the growing season; avoid excess nitrogen, which invites disease.","Re-photograph in 1–2 weeks to confirm it stays clean."],
 fungal:["Remove and bin (don't compost) the worst-hit leaves; disinfect tools after.","Water at the base in the morning, never over the leaves; improve air flow by spacing/pruning.","Mulch to stop soil splashing spores onto leaves.","If it spreads, use a locally approved fungicide (e.g. copper or sulfur based) exactly per label, or ask a local agronomist."],
 bacterial:["Remove infected leaves with clean tools; avoid working on wet plants.","Avoid overhead watering and splashing; water the soil, not the foliage.","Disinfect tools between plants — bacteria spread on hands and blades.","Copper-based sprays can slow some bacterial spots; follow the local label and confirm the diagnosis first."],
 viral:["There is no cure for plant viruses: remove and bin heavily infected plants to protect neighbours.","Control sap-sucking insects (whitefly, aphids) that spread viruses; use nets/traps where possible.","Wash hands and disinfect tools after handling infected plants; don't save seed from them.","Replant with certified virus-free seed/seedlings and rotate crops."],
 pest:["Check leaf undersides with a magnifier for mites and fine webbing.","Blast leaves with water (undersides too) every few days; raise humidity — mites hate it.","Remove the worst leaves; avoid broad insecticides that kill mite predators.","If severe, use insecticidal soap or a locally approved miticide per label."],
 nutrient:["Yellowing patterns often mean feeding or pH problems, not disease: check soil moisture first — overwatering mimics deficiency.","Test soil pH if you can; many nutrients lock out outside pH 6–7.","Feed with a balanced fertilizer at label rate; correct one thing at a time and watch new growth.","If only old leaves yellow, nitrogen is likely; if new leaves pale between veins, think iron/magnesium — confirm with a soil test."]
},
fr:{
 healthy:["Gardez votre routine d'arrosage et de lumière — la feuille semble saine.","Inspectez le dessous des feuilles chaque semaine (taches, insectes).","Fertilisez légèrement en saison ; évitez l'excès d'azote, qui favorise les maladies.","Rephotographiez dans 1–2 semaines pour confirmer que tout reste propre."],
 fungal:["Retirez et jetez (sans composter) les feuilles les plus touchées ; désinfectez les outils ensuite.","Arrosez au pied le matin, jamais sur les feuilles ; améliorez l'aération (espacement, taille).","Paillez pour empêcher les éclaboussures de sol porteuses de spores.","Si cela s'étend, utilisez un fongicide homologué localement (cuivre, soufre…) selon l'étiquette, ou demandez à un agronome local."],
 bacterial:["Retirez les feuilles infectées avec des outils propres ; évitez de travailler sur plantes mouillées.","Évitez l'arrosage par aspersion ; arrosez le sol, pas le feuillage.","Désinfectez les outils entre plantes — les bactéries voyagent sur mains et lames.","Les pulvérisations à base de cuivre peuvent ralentir certaines taches bactériennes ; suivez l'étiquette locale et confirmez d'abord le diagnostic."],
 viral:["Aucun remède contre les virus végétaux : retirez et jetez les plantes très infectées pour protéger les voisines.","Contrôlez les insectes piqueurs-suceurs (aleurodes, pucerons) qui propagent les virus ; filets/pièges si possible.","Lavez-vous les mains et désinfectez les outils après manipulation ; ne gardez pas leurs graines.","Replantez avec des semences/plants certifiés sans virus et pratiquez la rotation."],
 pest:["Inspectez le dessous des feuilles à la loupe : acariens et fines toiles.","Aspergez les feuilles d'eau (dessous aussi) tous les quelques jours ; augmentez l'humidité — les acariens la détestent.","Retirez les pires feuilles ; évitez les insecticides larges qui tuent leurs prédateurs.","Si c'est grave, savon insecticide ou acaricide homologué localement, selon l'étiquette."],
 nutrient:["Les jaunissements sont souvent un problème de nutrition ou de pH, pas une maladie : vérifiez d'abord l'humidité du sol — l'excès d'eau imite une carence.","Testez le pH du sol si possible ; beaucoup de nutriments se bloquent hors pH 6–7.","Fertilisez avec un engrais équilibré à la dose de l'étiquette ; corrigez une chose à la fois et observez les nouvelles pousses.","Vieilles feuilles jaunes : pensez azote ; jeunes feuilles pâles entre nervures : fer/magnésium — confirmez par une analyse de sol."]
}};

export const localLabel=(idx,lang)=>{const L=LOCAL_LABELS[idx]||LOCAL_LABELS[0];
  return lang==="fr"?{plant:L[2],condition:L[3],category:L[4]}:{plant:L[0],condition:L[1],category:L[4]};};
let session=null,loading=null;
export const localReady=()=>!!session;
function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement("script");
  s.src=src;s.onload=res;s.onerror=()=>rej(new Error("runtime load failed"));document.head.appendChild(s);});}
export async function verifyModel(fetchImpl=fetch){
  const res=await fetchImpl(typeof document!=="undefined"?assetBase()+"plant-model.onnx":MODEL_URL);
  if(!res.ok)throw new Error("model http "+res.status);
  const buf=await res.arrayBuffer();
  let hashOk=null;
  try{const h=await crypto.subtle.digest("SHA-256",buf);
    hashOk=[...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,"0")).join("")===MODEL_SHA256;}
  catch{hashOk=null;}
  return {bytes:buf.byteLength,sizeOk:buf.byteLength===MODEL_BYTES,hashOk,buffer:buf};
}
export async function ensureLocal(onProgress){
  if(session)return session; if(loading)return loading;
  loading=(async()=>{
    onProgress?.(10);
    if(!window.ort)await loadScript(assetBase()+"ort.wasm.min.js");
    if(!window.ort)throw new Error("on-device runtime missing");
    window.ort.env.wasm.wasmPaths=assetBase();window.ort.env.wasm.numThreads=1;
    onProgress?.(35);
    const {buffer,sizeOk,hashOk}=await verifyModel();
    if(!sizeOk||hashOk===false)throw new Error("model integrity check failed");
    onProgress?.(80);
    session=await window.ort.InferenceSession.create(buffer,
      {executionProviders:["wasm"],graphOptimizationLevel:"all"});
    onProgress?.(100);return session;
  })().catch(e=>{loading=null;throw e;});
  return loading;
}
export function analyzeQuality(canvas,origW,origH){
  try{const S=256,scale=Math.min(1,S/Math.max(canvas.width,canvas.height));
    const w=Math.max(8,Math.round(canvas.width*scale)),h=Math.max(8,Math.round(canvas.height*scale));
    const cv=document.createElement("canvas");cv.width=w;cv.height=h;
    const ctx=cv.getContext("2d");ctx.drawImage(canvas,0,0,w,h);
    const px=ctx.getImageData(0,0,w,h).data,n=w*h,gray=new Float32Array(n);
    let sum=0,dark=0,bright=0,green=0,lesion=0;
    for(let i=0;i<n;i++){const r=px[i*4],g=px[i*4+1],b=px[i*4+2],y=.299*r+.587*g+.114*b;
      gray[i]=y;sum+=y;if(y<28)dark++;if(y>242)bright++;
      const isG=g>62&&g-r>12&&g-b>10&&g>r*1.07;
      const isY=r>110&&g>88&&b<115&&r-b>45&&g-b>22&&!isG;
      const isB=r>=52&&r<=195&&g<r*.84&&b<g*.92&&r-b>28;
      if(isG)green++;else if(isY||isB)lesion++;}
    const mean=sum/n;let lapSq=0,lapSum=0,lapN=0;
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;
      const lap=4*gray[i]-gray[i-1]-gray[i+1]-gray[i-w]-gray[i+w];
      lapSum+=lap;lapSq+=lap*lap;lapN++;}
    const lapVar=lapN?Math.max(0,lapSq/lapN-(lapSum/lapN)**2):0;
    const issues=[];
    if(lapVar<55)issues.push("qBlur");
    if(mean<55||dark/n>.45)issues.push("qDark");
    if(mean>208||bright/n>.35)issues.push("qBright");
    if(green/n<.10)issues.push("qGreen");
    if(Math.max(origW||0,origH||0)<640)issues.push("qSmall");
    return {issues,lesion:(green+lesion)>n*.06?lesion/(green+lesion):null,green:green/n};
  }catch{return{issues:[],lesion:null,green:0};}
}
function tensorFromCanvas(src,mode){
  const W=src.width,H=src.height,min=Math.min(W,H);
  const side=mode==="wide"?min:min*224/256,sx=(W-side)/2,sy=(H-side)/2;
  const cv=document.createElement("canvas");cv.width=224;cv.height=224;
  const ctx=cv.getContext("2d");
  if(mode==="flip"){ctx.translate(224,0);ctx.scale(-1,1);}
  ctx.drawImage(src,sx,sy,side,side,0,0,224,224);
  const px=ctx.getImageData(0,0,224,224).data;
  let gain=1,offset=0;
  if(mode==="bright"){let sum=0,sq=0;const N=224*224;
    for(let j=0;j<N;j++){const y=.299*px[j*4]+.587*px[j*4+1]+.114*px[j*4+2];sum+=y;sq+=y*y;}
    const m=sum/N,sd=Math.sqrt(Math.max(1,sq/N-m*m));
    gain=Math.max(.6,Math.min(1.8,55/sd));offset=128-m*gain;}
  const data=new Float32Array(3*224*224);
  for(let i=0;i<224*224;i++)for(let c=0;c<3;c++){
    const v=Math.max(0,Math.min(255,px[i*4+c]*gain+offset));
    data[c*224*224+i]=(v/255-.5)/.5;}
  return new window.ort.Tensor("float32",data,[1,3,224,224]);
}
const softmax=logits=>{const m=Math.max(...logits),ex=logits.map(v=>Math.exp(v-m));
  const s=ex.reduce((a,b)=>a+b,0);return ex.map(v=>v/s);};
async function inferOne(image,onProgress){
  const sess=await ensureLocal(onProgress);
  const img=await new Promise((res,rej)=>{const i=new Image();
    i.onload=()=>res(i);i.onerror=()=>rej(new Error("image decode"));i.src=image.dataUrl;});
  const src=document.createElement("canvas");
  src.width=img.naturalWidth;src.height=img.naturalHeight;
  src.getContext("2d").drawImage(img,0,0);
  const modes=["center","wide","flip","bright"];let avg=null;const views=[];
  for(const mode of modes){
    const out=await sess.run({[sess.inputNames[0]]:tensorFromCanvas(src,mode)});
    const probs=softmax([...out[sess.outputNames[0]].data]);
    avg=avg?avg.map((v,i)=>v+probs[i]):probs.slice();
    const best=probs.indexOf(Math.max(...probs));
    views.push({mode,idx:best,score:probs[best]});
  }
  avg=avg.map(v=>v/modes.length);
  const top3=avg.map((score,idx)=>({idx,score})).sort((a,b)=>b.score-a.score).slice(0,3);
  const agree=views.filter(v=>v.idx===top3[0].idx).length;
  const entropy=-avg.reduce((a,v)=>v>0?a+v*Math.log(v):a,0)/Math.log(avg.length);
  const margin=top3[0].score-(top3[1]?.score||0);
  let level=(top3[0].score>=.72&&margin>=.35&&agree>=3)?"high"
    :(top3[0].score<.5||margin<.12||entropy>.58||(agree<=1&&top3[0].score<.65))?"low":"medium";
  if(level==="high"&&(image.quality?.issues.length||0)>=2)level="medium";
  return {top3,views,agree,reliability:{level,top:top3[0].score,margin,entropy},
    lesion:image.quality?.lesion??null,quality:image.quality?.issues||[]};
}
export async function runLocal(images,aggregate,onProgress){
  const imgs=images.slice(0,4);
  if(imgs.length===1)return inferOne(imgs[0],onProgress);
  const results=[];for(const im of imgs)results.push(await inferOne(im,onProgress));
  const top3=aggregate(results.map(r=>r.top3));
  return {...results[0],top3,imageCount:imgs.length,
    imagesAgree:results.filter(r=>r.top3[0].idx===top3[0].idx).length,
    perImage:results.map(r=>r.top3)};
}
export async function selfTest(lang){
  const t0=performance.now();const sess=await ensureLocal();
  const cv=document.createElement("canvas");cv.width=224;cv.height=224;
  const ctx=cv.getContext("2d"),g=ctx.createLinearGradient(0,0,224,224);
  g.addColorStop(0,"#2e8b3a");g.addColorStop(1,"#14532d");
  ctx.fillStyle=g;ctx.fillRect(0,0,224,224);
  ctx.strokeStyle="#0f3d1e";ctx.lineWidth=5;
  ctx.beginPath();ctx.moveTo(112,220);ctx.lineTo(112,8);ctx.stroke();
  const out=await sess.run({[sess.inputNames[0]]:tensorFromCanvas(cv,"center")});
  const probs=softmax([...out[sess.outputNames[0]].data]);
  const best=probs.indexOf(Math.max(...probs)),lab=localLabel(best,lang);
  return {ms:Math.round(performance.now()-t0),label:`${lab.plant} — ${lab.condition}`,
    classes:probs.length};
}

export function __setSessionForTest(s){session=s;loading=null;}
