import type {Profile} from '../domain/types';
import type {CombatResult} from './types';
import {defaultCombat} from '../state/bank';
import {ammunitionMinimumKey} from './ammunition-minimum';
import {availableItems} from './availability';
import {isOpenArea} from '../rules/access';
import {creatureAccessRule} from '../rules/creature-access';

export interface CombatCacheSnapshot {identity:string;entries:[string,CombatResult][]}
// A worker operates on a structured-cloned, read-only character snapshot.
// The UI mutates profiles in place, so memoisation is opt-in per worker job.
let identities:WeakMap<Profile,string>|undefined;
export function scopeCombatIdentities(active:boolean):void{
 identities=active?new WeakMap():undefined;
}
/** Hunt goals/method preferences do not change the underlying combat inputs. */
export function combatIdentity(p:Profile):string{return JSON.stringify([combatCacheIdentity(p),ammunitionMinimumKey(p)]);}
/** Slot searches key ranged floors separately so melee/magic survive a policy edit. */
export function combatCacheIdentity(p:Profile):string{
 const known=identities?.get(p);
 if(known!==undefined)return known;
 const {ammunitionMinimums,...combat}={...defaultCombat(),...p.combat};
 const gear=p.assumeAllGear?[]:availableItems(p).map(item=>item.id).sort((a,b)=>a-b),questKeys=new Set([...Object.keys(p.quests),...Object.keys(p.questImport?.states||{})]);
 const sorted=(value:Record<string,unknown>)=>Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b)));
 const quests=Object.fromEntries([...questKeys].sort().map(key=>[key,p.quests[key]??p.questImport?.states[key]??null]));
 // Ordinary entrance overrides are dormant outside restricted-account mode.
 // Retired creature confirmations are also dormant; actual gated routes still matter.
 const access=Object.fromEntries(Object.entries(p.access).filter(([key])=>p.restrictBasicAccess||!isOpenArea(key)&&key!=='boss-pool-method'&&!(key.startsWith('variant:')&&creatureAccessRule(key))));
 const identity=JSON.stringify([p.id,p.assumeAllGear===true,gear,sorted(p.levels),sorted(combat),p.diaries.kourend,quests,p.restrictBasicAccess===true,sorted(access),p.negativeUnknowns??!!p.questImport]);
 identities?.set(p,identity);
 return identity;
}
/** In-memory LRU, restored from disposable calculation storage by UI workers. */
export class CombatCacheStore {
 private hydrated=new Set<string>();
 private contexts=new Map<string,Map<string,CombatResult>>();
 constructor(private entryLimit=5000,private contextLimit=3){}
 has(identity:string,key:string):boolean{return this.contexts.get(identity)?.has(key)??false;}
 get(identity:string,key:string):CombatResult|undefined{
  const entries=this.contexts.get(identity),value=entries?.get(key);if(!value)return;
  entries!.delete(key);entries!.set(key,value);this.touch(identity,entries!);return structuredClone(value);
 }
 put(identity:string,key:string,result:CombatResult):void{
  const entries=this.contexts.get(identity)||new Map<string,CombatResult>();
  entries.delete(key);entries.set(key,structuredClone(result));
  while(entries.size>this.entryLimit)entries.delete(entries.keys().next().value!);
  this.touch(identity,entries);
 }
 isHydrated(identity:string):boolean{return this.hydrated.has(identity);}
 hydrate(identity:string,saved:CombatCacheSnapshot):void{
  if(saved.identity!==identity)return;
  const live=this.contexts.get(identity)||new Map<string,CombatResult>();
  // IndexedDB already returned detached data. Newer live results take precedence.
  const entries=new Map(saved.entries.slice(-this.entryLimit));
  for(const [key,value] of live){entries.delete(key);entries.set(key,value);}
  while(entries.size>this.entryLimit)entries.delete(entries.keys().next().value!);
  this.touch(identity,entries);this.hydrated.add(identity);
 }
 /** Internal handoff only. Worker.postMessage makes the isolated copy. */
 transfer(identity:string,keys?:ReadonlySet<string>,variantId?:string):CombatCacheSnapshot{
  const entries=this.contexts.get(identity);
  if(!entries)return {identity,entries:[]};
  this.touch(identity,entries);
  if(keys){
   const selected:CombatCacheSnapshot['entries']=[];
   for(const key of keys){const result=entries.get(key);if(result)selected.push([key,result]);}
   return {identity,entries:selected};
  }
  const prefix=variantId?'['+JSON.stringify(variantId)+',':'';
  return {identity,entries:prefix?[...entries].filter(([key])=>key.startsWith(prefix)):[...entries]};
 }
 snapshot(identity:string):CombatCacheSnapshot{
  const entries=this.contexts.get(identity);if(entries)this.touch(identity,entries);
  return {identity,entries:structuredClone([...(entries||[])])};
 }
 restore(identity:string,snapshot?:CombatCacheSnapshot):void{
  if(snapshot?.identity!==identity)return;
  for(const [key,result]of snapshot.entries.slice(-this.entryLimit))this.put(identity,key,result);
 }
 size(identity:string){return this.contexts.get(identity)?.size??0;}
 invalidate(identity:string,id?:string){
  const entries=this.contexts.get(identity);
  if(!id){this.contexts.delete(identity);this.hydrated.delete(identity);}
  else if(entries)for(const key of entries.keys())if(key.startsWith('['+JSON.stringify(id)+','))entries.delete(key);
 }
 clear():void{this.contexts.clear();this.hydrated.clear();}
 private touch(identity:string,entries:Map<string,CombatResult>):void{
  this.contexts.delete(identity);this.contexts.set(identity,entries);
  while(this.contexts.size>this.contextLimit)this.invalidate(this.contexts.keys().next().value!);
 }
}
