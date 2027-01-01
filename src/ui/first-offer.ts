import type {Catalogue,Plan,Profile} from '../domain/types';
import {masterEligibility} from '../rules/eligibility';
import {escapeHtml as esc} from './html';

// Use prepared rows for this character. The tutorial has its own synthetic profile.
export function firstOffer(data:Catalogue,p:Profile,plans:Plan[]){
 const order=['duradel','nieve','chaeldar','vannaka','mazchna','turael'];
 for(const id of order){
  const plan=plans.find(r=>r.master.id===id);if(!plan)continue;
  const master=plan.master,access=masterEligibility(master,p);
  if(!access.eligible||access.unknown.length)continue;
  const choices=plan.rows.filter(r=>!r.reason&&!r.methodReason&&!r.unknown.length&&r.weight>0&&!r.variant.id.startsWith('superior-')&&
   !r.variant.id.startsWith('reanimated-')&&!p.blocks[master.group]?.includes(r.id)&&!r.method.calculated?.equipmentWarnings?.length);
  const row=choices.sort((a,b)=>b.weight-a.weight||a.name.localeCompare(b.name))[0];
  if(!row)continue;
  const target={assignmentId:row.id,variantId:row.variant.id,priority:1},key=id+'/'+row.id+'/'+row.variant.id;
  return {target,key,master:id,html:'<section class="notice starter"><strong>First hunt for '+esc(p.name)+'</strong><p>'+esc(master.name)+' can assign '+esc(row.name)+'. Use current blocks and sustainable skips until the task is offered. This replaces the hunt target and strategy. Check your gear before fighting.</p><button class="primary" data-qol="start-eligible" data-choice="'+esc(key)+'">Hunt '+esc(row.variant.name)+'</button> <button data-qol="dismiss-start">Keep my hunt</button></section>'};
 }
 if(plans.length===data.masters.length)return {target:p.goal.targets[0],master:'',key:'',html:'<p class="notice">No unrestricted starter task confirmed. <button data-route="account">Review account access</button></p>'};
}
