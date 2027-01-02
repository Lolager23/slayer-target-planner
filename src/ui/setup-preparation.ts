import {CalculationWorker} from './calculation-worker';
import {calculationCache,calculationInputs,canonical,type CalculationCache} from '../state/calculation-cache';
import {combatCacheIdentity,type CombatCacheStore} from '../combat/cache';
import type {Profile} from '../domain/types';

/** Use quiet time in the wizard to prepare real character results. Never
 * publish them into the practice hunt or apply any changes to the profile. */
export class SetupPreparation {
 private timer?:ReturnType<typeof setTimeout>;
 private worker?:CalculationWorker;
 private signature='';
 private sequence=0;
 status='';
 constructor(private source:string,private store:CombatCacheStore,private notify:()=>void,
  private cache:CalculationCache=calculationCache,private delay=1200){}
 cancel():void{
  clearTimeout(this.timer);this.worker?.terminate();this.worker=undefined;
  this.signature='';this.status='';
 }
 schedule(profile:Profile):void{
  if(!this.cache.available||!profile.combat?.enabled||!profile.bank||profile.assumeAllGear){this.cancel();return;}
  const signature=canonical(calculationInputs({id:0,kind:'plans',profile}));
  if(signature===this.signature)return;
  this.cancel();this.signature=signature;
  const snapshot=structuredClone(profile);
  this.timer=setTimeout(()=>this.start(snapshot),this.delay);
 }
 private start(profile:Profile):void{
  if(!this.cache.available)return;
  const xp=profile.huntMode==='xp',kind=xp?'xp-plans':'plans';
  const worker=new CalculationWorker(this.source,this.cache),id=++this.sequence;
  const identity=combatCacheIdentity(profile);
  this.worker=worker;
  worker.combatSource={store:this.store,identity};
  const stop=()=>{
   if(this.worker!==worker)return;
   this.cancel();this.notify();
  };
  worker.onerror=stop;
  worker.onmessage=({data})=>{
   if(this.worker!==worker||data.id!==id)return;
   if(data.kind==='error'){stop();return;}
   if(data.kind==='combat-cache'){this.store.put(identity,data.key,data.result);return;}
   if(data.kind==='progress'){
    this.status=(xp?'XP':'Hunt')+' · '+Math.floor(100*data.done/Math.max(data.total,1))+'% · '+data.current;
    this.notify();return;
   }
   if(data.kind!==kind)return;
   worker.terminate();this.worker=undefined;this.status='';this.notify();
   // Match the strategy correction applied by the hunt mode selector.
   if(!xp){
    const strategy=['none','sustainable','funded'].includes(profile.strategy)?profile.strategy:'sustainable';
    this.timer=setTimeout(()=>this.start({...profile,huntMode:'xp',strategy}),this.delay);
   }
  };
  worker.postMessage({id,kind,profile});
 }
}
