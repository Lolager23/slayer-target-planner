import {calculationCache,type CalculationCache,type CalculationMessage,type CalculationRequest} from '../state/calculation-cache';
import type {Profile} from '../domain/types';
import type {CombatCacheStore} from '../combat/cache';
declare const MAXED_KIT_CONTEXT:string|undefined;
/** Default Maxed plans can resolve each kit directly in one planner worker.
 * Keep provisional planning for edits that can trigger many new searches. */
export function directMaxedPlan(p:Profile,identity:string):boolean{
 return typeof MAXED_KIT_CONTEXT==='string'&&p.assumeAllGear===true&&
  identity.slice(JSON.stringify(p.id).length+2)===MAXED_KIT_CONTEXT&&
  !p.combat?.ammunitionMinimums&&
  [p.methods,p.gearOverrides,p.spellOverrides,p.creatureForms].every(rows=>!Object.keys(rows??{}).length);
}

// Keep one completed planner worker briefly so the follow-up plan can
// reuse the parsed catalogue and engine. Never pool an interrupted job.
// Nested gear workers need the blob URL to remain valid for the life of
// their parent, including when that worker is briefly parked between jobs.
const urls=new WeakMap<Worker,string>();
function dispose(worker:Worker){
 worker.terminate();
 const url=urls.get(worker);if(url)URL.revokeObjectURL(url);urls.delete(worker);
}
let idle:{worker:Worker;source:string;timer:ReturnType<typeof setTimeout>}|undefined;
function park(worker:Worker,source:string){
 if(idle){clearTimeout(idle.timer);dispose(idle.worker);}
 worker.onmessage=null;
 const discard=()=>{if(idle?.worker===worker){clearTimeout(idle.timer);idle=undefined;dispose(worker);}};
 worker.onerror=discard;
 const timer=setTimeout(discard,15000);
 idle={worker,source,timer};
}
function acquire(source:string):Worker{
 if(idle?.source===source){
  const {worker,timer}=idle;clearTimeout(timer);idle=undefined;return worker;
 }
 const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
 try{const worker=new Worker(url);urls.set(worker,url);return worker;}catch(error){URL.revokeObjectURL(url);throw error;}
}

/** Check durable results before starting a CPU worker; cancellation also covers storage reads. */
export class CalculationWorker {
 onmessage:((event:{data:CalculationMessage})=>void)|null=null;
 onerror:((event?:unknown)=>void)|null=null;
 beforeStart?:(request:CalculationRequest)=>void;
 combatSource?:{store:CombatCacheStore;identity:string;keys?:ReadonlySet<string>;variantId?:string};
 private worker?:Worker;private stopped=false;
 private gearPriority?:number[];
 /** A search may arrive while the original request is still checking storage. */
 prioritiseGear(ids:number[]):void{
  this.gearPriority=ids;
  this.worker?.postMessage({kind:'gear-priority',ids});
 }
 constructor(private source:string,private cache:CalculationCache=calculationCache,private restoreTimeout=1500){}
 postMessage(request:CalculationRequest):void{
  if(!this.cache.available){this.start(request);return;}
  void this.restore(structuredClone(request)).catch(error=>{if(!this.stopped)this.onerror?.(error);});
 }
 terminate():void{this.stopped=true;if(this.worker)dispose(this.worker);this.worker=undefined;}
 private async restore(request:CalculationRequest):Promise<void>{
  let pending=true;
  const timer=setTimeout(()=>{
   if(!pending||this.stopped)return;pending=false;
   this.onmessage?.({data:{id:request.id,kind:'progress',done:0,total:1,current:'Saved calculation lookup timed out; calculating now'}});
   this.start(request);
  },this.restoreTimeout);
  try{
  const messages=request.provisionalCombat||request.refreshMasterIds?undefined:await this.cache.load(request);if(!pending||this.stopped)return;
  if(messages){for(const message of messages){if(this.stopped)break;this.onmessage?.({data:message});}return;}
  const source=this.combatSource;
  const saved=source?.store.isHydrated(source.identity)?undefined:await this.cache.combat(request.profile);
  if(!pending||this.stopped)return;
  if(saved&&source)source.store.hydrate(source.identity,saved);
  else if(saved){
   const live=request.combatCache?.identity===saved.identity?request.combatCache.entries:[];
   request.combatCache={identity:saved.identity,entries:[...new Map([...saved.entries,...live]).entries()]};
  }
  pending=false;this.start(request);
  }catch(error){if(!pending)throw error;if(!this.stopped)this.start(request);}
  finally{pending=false;clearTimeout(timer);}
 }
 private start(request:CalculationRequest):void{
  if(this.stopped)return;
  this.beforeStart?.(request);
  const source=this.combatSource;
  if(source)request.combatCache=source.store.transfer(source.identity,source.keys,source.variantId);
  const worker=acquire(this.source);this.worker=worker;
  const retained:CalculationMessage[]=[];
  worker.onmessage=async event=>{
   if(this.stopped||this.worker!==worker)return;const message=event.data as CalculationMessage;
   if(message.kind==='combat-cache')void this.cache.saveCombat(request.profile,message.key,message.result,source?.identity);
   if(message.kind==='priority-gear')retained.push(message);
   if(message.kind===request.kind){
    if(['combat-warmup','plans','xp-plans'].includes(request.kind)){
     this.worker=undefined;park(worker,this.source);
    }
    // Keep a priority guide only with the exact guide that produced it.
    const saving=this.cache.available&&!request.provisionalCombat&&!request.refreshMasterIds?this.cache.save(request,[...retained,message]):undefined;
    this.onmessage?.({data:message});
    // Display a completed result before waiting for storage. A locked/full
    // database must not keep an otherwise finished hunt at 99% indefinitely.
    await saving;return;
   }
   this.onmessage?.({data:message});
  };
  worker.onerror=event=>{if(!this.stopped)this.onerror?.(event);};worker.postMessage(request);
  if(this.gearPriority)this.prioritiseGear(this.gearPriority);
 }
}
