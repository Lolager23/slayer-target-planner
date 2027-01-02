import type {Profile} from '../domain/types';
import type {CombatResult} from './types';
import type {Setup} from './planner-queue';
import {availableItems} from './availability';
import {ownedCacheKey,restoreCombatCache} from './optimise';

export function helperCount(items:number,missing:number,cores:number,memory?:number):number{
 if(items<80||missing<48||cores<4||memory!==undefined&&memory<4)return 0;
 // Each helper parses the NPC and equipment tables. Leave room for the
 // renderer and the provisional plan, even on machines with many cores.
 return Math.min(cores-3,memory!==undefined&&memory<8?1:3,Math.floor(missing/36));
}

type Receive=(key:string,result:CombatResult,setup:Setup,ms:number)=>void;
function helper(p:Profile,batch:Setup[],receive:Receive):Promise<void>{
 // The parent verifies each response against the expected cache key. On
 // failure any missing entries are computed by the normal queue below.
 const pending=new Map(batch.map(s=>[ownedCacheKey(p,s.record,s.form,s.state,s.location,s.priority),s]));
 return new Promise(resolve=>{
  let child:Worker;
  try{child=new Worker(self.location.href);}catch{resolve();return;}
  let stopped=false;
  const finish=()=>{stopped=true;clearTimeout(timer);child.terminate();resolve();};
  let timer=setTimeout(finish,30000);
  child.onerror=e=>{e.preventDefault();finish();};
  child.onmessageerror=finish;
  child.onmessage=({data})=>{
   if(stopped)return;
   if(data.kind!=='combat-cache'){finish();return;}
   const setup=pending.get(data.key);
   if(!setup||typeof data.result?.supported!=='boolean'){finish();return;}
   pending.delete(data.key);
   receive(data.key,data.result,setup,data.elapsedMs);
   clearTimeout(timer);timer=setTimeout(finish,30000);
  };
  try{child.postMessage({id:1,kind:'combat-batch',profile:p,batch});}catch{finish();}
 });
}

export function parallelSearch(p:Profile,identity:string,pending:Setup[],local:(s:Setup)=>void,receive:Receive):Promise<void>|undefined{
 if(p.assumeAllGear||pending.length<48||typeof Worker==='undefined'||typeof navigator==='undefined'||!self.location?.href.startsWith('blob:'))return;
 const count=helperCount(availableItems(p).length,pending.length,navigator.hardwareConcurrency||1,(navigator as Navigator&{deviceMemory?:number}).deviceMemory);
 if(!count)return;
 const groups=Array.from({length:count+1},()=>[] as Setup[]);
 pending.forEach((s,i)=>groups[i%groups.length].push(s));
 const completed=new Set<Setup>();
 const jobs=groups.slice(1).map(batch=>helper(p,batch,(key,result,setup,ms)=>{
  restoreCombatCache(p,{identity,entries:[[key,result]]});
  completed.add(setup);receive(key,result,setup,ms);
 }));
 // Yield between searches to stream child results, including updates that
 // can immediately finish a provisional master. All work stays off the UI.
 return (async()=>{
  for(const setup of groups[0]){
   local(setup);
   await new Promise<void>(resolve=>setTimeout(resolve,0));
  }
  await Promise.all(jobs);
  for(const group of groups.slice(1))for(const setup of group)if(!completed.has(setup))local(setup);
 })();
}
