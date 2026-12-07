import type {Catalogue,Requirement} from '../domain/types';
import unlocks from '../../data/slayer-unlocks.json';

export interface UnlockTag {kind:'creature'|'master';label:string;creatureId?:string}
function usesUnlock(requirements:Requirement[],key:string):boolean{
 return requirements.some(r=>r.kind==='unlock'&&r.key===key||r.kind==='any'&&usesUnlock(r.items||[],key));
}

/** Use task dependencies, including removal/weight rewards, rather than guessing
 * affected masters from prose. Non-gating rewards can declare their scope. */
export function unlockTags(data:Catalogue,key:string):UnlockTag[]{
 const declared=(unlocks.rewards as Record<string,{assignmentIds?:string[];masterIds?:string[]}>)[key];
 const assignments=new Set<string>(),masters=new Set<string>();
 for(const master of data.masters)for(const task of master.tasks){
  const explicit=declared?.assignmentIds?.includes(task.id)&&declared.masterIds?.includes(master.id);
  if(!usesUnlock(task.requirements,key)&&task.unlockWeight?.key!==key&&!explicit)continue;
  assignments.add(task.id);masters.add(master.id);
 }
 return [...data.assignments.filter(a=>assignments.has(a.id)).map(a=>({kind:'creature' as const,label:a.name,creatureId:a.variantIds[0]})),...data.masters.filter(m=>masters.has(m.id)).map(m=>({kind:'master' as const,label:m.name}))];
}
