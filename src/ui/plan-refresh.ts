import type {Plan} from '../domain/types';
import type {ProposalChoices} from '../analysis/plan-review';
/** A provisional pass records the exact gear keys read by each master.
 * A subsequent pass can discover new dependencies as its block choices change. */
export type PlanDependency=[masterId:string,keys:string[],missing:string[]];
export class PlanRefresh {
 // The displayed list may also contain a separate, simulated full-hunt search.
 // Only analytical rows belong in the ordinary plan cache.
 readonly completed=new Map<string,Plan>();
 choices:ProposalChoices={};
 private pending=new Map<string,{keys:string[];missing:string[]}>();
 get size(){return this.pending.size;}
 clear(keepChoices=false){this.pending.clear();this.completed.clear();if(!keepChoices)this.choices={};}
 accept(ids:string[],dependencies:PlanDependency[]=[]):void{
  for(const id of ids)this.pending.delete(id);
  for(const [id,keys,missing] of dependencies)if(missing.length)this.pending.set(id,{keys,missing});
 }
 ready(available:(key:string)=>boolean,finished:boolean):string[]{
  const ids:string[]=[];
  for(const [id,job]of this.pending)if(finished||job.missing.some(available))ids.push(id);
  return ids;
 }
 keys(ids:string[]):Set<string>{
  const keys=new Set<string>();
  for(const id of ids)for(const key of this.pending.get(id)?.keys||[])keys.add(key);
  return keys;
 }
}
