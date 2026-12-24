// IndexedDB persistence. API keys are NEVER persisted (stripKeys guard).
const DB="plantcare-v2",STORE="kv";
export const stripKeys=obj=>{const c={...(obj||{})};
  delete c.geminiKey;delete c.groqKey;delete c.localServerKey;return c;};
function openDb(){return new Promise((res,rej)=>{
  const r=indexedDB.open(DB,1);
  r.onupgradeneeded=()=>r.result.createObjectStore(STORE);
  r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
export async function kvGet(key,fallback){
  try{const db=await openDb();
    return await new Promise((res,rej)=>{const q=db.transaction(STORE).objectStore(STORE).get(key);
      q.onsuccess=()=>res(q.result??fallback);q.onerror=()=>rej(q.error);});}
  catch{try{const v=localStorage.getItem(DB+":"+key);return v?JSON.parse(v):fallback;}catch{return fallback;}}
}
export async function kvSet(key,value){
  const safe=key==="settings"?stripKeys(value):value;
  try{const db=await openDb();
    await new Promise((res,rej)=>{const q=db.transaction(STORE,"readwrite").objectStore(STORE).put(safe,key);
      q.onsuccess=res;q.onerror=()=>rej(q.error);});}
  catch{try{localStorage.setItem(DB+":"+key,JSON.stringify(safe));}catch{}}
}
export const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
export function reminderDue(r,now=Date.now()){
  if(!r.enabled||r.paused)return false;
  const last=r.lastDone?new Date(r.lastDone).getTime():new Date(r.createdAt).getTime();
  return now-last>=r.everyDays*86400000;
}
export function aggregateTop3(perImage){
  const totals=new Map();
  perImage.forEach(top3=>top3.forEach(p=>totals.set(p.idx,(totals.get(p.idx)||0)+p.score/perImage.length)));
  return [...totals.entries()].map(([idx,score])=>({idx,score}))
    .sort((a,b)=>b.score-a.score).slice(0,3);
}
