import type {Catalogue,Method,Profile} from '../domain/types';

/** Retain recorded history, but never carry quest-boss timing into ordinary mobs. */
export function retireQuestSelections(data:Catalogue,p:Profile,defaults:(data:Catalogue,p:Profile,id:string)=>Method):void{
 const retired=new Map((data.retiredVariants||[]).map(v=>[v.id,v]));
 const changed=new Set<string>();
 for(const target of Array.isArray(p.goal?.targets)?p.goal.targets:[]){
  const previous=retired.get(target?.variantId),assignment=data.assignments.find(a=>a.id===target?.assignmentId);
  if(previous&&assignment&&previous.assignmentIds.includes(assignment.id)&&assignment.variantIds.length){target.variantId=assignment.variantIds[0];changed.add(previous.name);}
 }
 for(const [key,method]of Object.entries(p.methods)){
  const previous=retired.get(method?.variantId),aid=key.split('::')[0];
  if(!previous||!previous.assignmentIds.includes(aid))continue;
  if(key.includes('::')){if(key===aid+'::'+previous.id)delete p.methods[key];else continue;}
  else p.methods[key]=defaults(data,p,aid);
  changed.add(previous.name);
 }
 for(const [name,method]of Object.entries(p.methodPresets)){
  const previous=retired.get(method?.variantId);if(!previous)continue;
  p.methodPresets[name]=defaults(data,p,previous.assignmentIds[0]);changed.add(previous.name);
 }
 if(changed.size)p.notes.push('Quest-only Slayer selections replaced with ordinary assignment variants: '+[...changed].join(', ')+'. Their timing overrides were reset; recorded task history is retained.');
}
