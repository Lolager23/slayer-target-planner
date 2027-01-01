import type {Catalogue,Plan,Profile} from '../domain/types';
import {assignmentName,creatureName} from './creature-art';
import {loadHunt,recordTask,saveHunt,timingSuggestion,type TaskInput} from '../state/hunts';
import {clone} from '../state/profiles';
import {configuredMethod} from '../combat/priority';
import {modifierKinds,rangeValues} from '../rules/points';
import {escapeHtml as esc,renderBlockChanges,reviewDialog} from './hunt-tools';

export interface HuntContext {selectedMaster?:string;data:Catalogue;profile:()=>Profile;plan:()=>Plan|undefined;commit:(p:Profile)=>void;select:(id:string)=>void}
function guard(ctx:HuntContext,before:string):void{
  if(JSON.stringify(ctx.profile())!==before)throw Error('The profile changed during review. Open the review again.');
}
export async function saveHuntDialog(ctx:HuntContext):Promise<void>{
  const p=ctx.profile(),before=JSON.stringify(p),master=ctx.plan()?.master.id||ctx.selectedMaster;
  if(!master||!ctx.data.masters.some(m=>m.id===master))throw Error('Select a master before saving the hunt.');
  const fields=await reviewDialog('Save named hunt','<p>Saves targets, strategy, objective, proposed blocks, preferences and combat methods. Account facts, actual blocks, points, current task and logs stay with this character.</p><label>Hunt name<input name="name" required maxlength="100"></label>','Save hunt');
  if(!fields)return;guard(ctx,before);
  const name=String(fields.get('name'));
  if(p.huntPresets?.some(h=>h.name.toLowerCase()===name.trim().toLowerCase())){
    if(!await reviewDialog('Replace saved hunt',`<p>Replace the saved settings for ${esc(name)}?</p>`,'Replace'))return;
    guard(ctx,before);
  }
  ctx.commit(saveHunt(p,name,master,crypto.randomUUID()));
}
export function applyHunt(ctx:HuntContext,id:string):void{
  const loaded=loadHunt(ctx.data,ctx.profile(),id);ctx.select(loaded.masterId);ctx.commit(loaded.profile);
}
export async function deleteHuntDialog(ctx:HuntContext,id:string):Promise<void>{
  const p=ctx.profile(),before=JSON.stringify(p),preset=p.huntPresets?.find(h=>h.id===id);
  if(!preset)throw Error('Choose a saved hunt first.');
  if(!await reviewDialog('Delete saved hunt',`<p>Remove ${esc(preset.name)} from this character? You can undo this during the session.</p>`,'Delete'))return;
  guard(ctx,before);const q=clone(p);q.huntPresets=q.huntPresets?.filter(h=>h.id!==id);ctx.commit(q);
}
export async function reviewBlocks(ctx:HuntContext):Promise<void>{
  const p=ctx.profile(),before=JSON.stringify(p),plan=ctx.plan();if(!plan)throw Error('Select a master first.');
  const changes=plan.review?.blocks;if(!changes)throw Error('Wait for the master block comparison to finish, then review it again.');
  if(plan.conflicts.length)throw Error(plan.conflicts.join(' '));
  const fields=await reviewDialog('Apply block-list changes',renderBlockChanges(ctx.data,plan,p)+`<label class="check"><input type="checkbox" name="deduct" checked>Deduct ${changes.cost} new-block points from my recorded balance</label><p class="small muted">Uncheck only if your current balance already reflects these purchases. This records changes you make in game; it cannot change your game account.</p>`,'Record actual list');
  if(!fields)return;guard(ctx,before);const q=clone(p);
  if(fields.has('deduct')&&changes.cost){if(q.points===null||q.points-changes.cost<q.reserve)throw Error('Enter sufficient current points to buy these blocks while preserving the reserve.');q.points-=changes.cost;}
  q.blocks[plan.master.group]=[...plan.blocks];q.proposed[plan.master.group]=[...plan.blocks];ctx.commit(q);
}
export async function recordTaskDialog(ctx:HuntContext,assignmentId:string,action:TaskInput['action'],quick=false):Promise<void>{
  const p=ctx.profile(),before=JSON.stringify(p),plan=ctx.plan();if(!plan)throw Error('Select a master first.');
  const row=plan.rows.find(r=>r.id===assignmentId);if(!row)throw Error('Task not found.');
  const mortimer=plan.master.id==='mortimer'&&action==='complete';
  const kinds=modifierKinds(p.mortimerTasks??0,row.entry);
  const fields=quick&&!mortimer&&action==='complete'?new FormData():await reviewDialog(action==='complete'?'Record completed task':'Record paid skip',`<p>${esc(plan.master.name)} · <strong>${assignmentName(ctx.data,row.id,row.name)}</strong><br>Completion method: ${creatureName(row.variant.id,row.variant.name)}. Record actions already performed in game.</p>${mortimer?`<label>Actual modifier<select name="modifier">${kinds.map(k=>`<option value="${k}">${k}</option>`).join('')}</select></label><label>Actual point modifier<input name="points" type="number" value="${rangeValues(row.entry.pointsRange)[0]}" step="5" min="0" max="10000"></label><p class="small muted">For points, valid values: ${rangeValues(row.entry.pointsRange).join(', ')}. Other modifiers do not award completion points.</p>`:''}${action==='complete'?'<div class="formgrid"><label>Actual kills (optional)<input name="kills" type="number" min="1" max="10000000" step="1"></label><label>Active fighting minutes (exclude travel and waits)<input name="minutes" type="number" min="0.01" max="10000000" step="any"></label><label>Gathering minutes<input name="gather" type="number" min="0" max="10000000" step="any"></label><label>Respawn minutes<input name="respawn" type="number" min="0" max="10000000" step="any"></label></div><p class="small muted">Leave travel and banking out. The sustained rate includes both waits. Enter real kills, including bracelet effects. Both values are needed for a timing suggestion. Check the configured method matches what you used.</p>':'<p>A paid skip costs '+plan.master.skipCost+' points, earns no reward and leaves the streak unchanged. This can record an intentional skip even when the recommended action differs.</p>'}`,'Preview changes');
  if(!fields)return;guard(ctx,before);
  const numeric=(key:string)=>fields.get(key)?Number(fields.get(key)):null;
  const next=recordTask(ctx.data,p,{masterId:plan.master.id,assignmentId,action,modifier:String(fields.get('modifier')||'none'),modifierPoints:Number(fields.get('points')||0),gatherMinutes:numeric('gather')??undefined,respawnMinutes:numeric('respawn')??undefined,combatMinutes:numeric('minutes'),kills:numeric('kills')},new Date().toISOString(),crypto.randomUUID(),row);
  const r=next.taskHistory!.at(-1)!;
  if(!await reviewDialog('Confirm task record',`<p>${esc(p.name)} · ${esc(plan.master.name)} · ${assignmentName(ctx.data,row.id,row.name)} · ${esc(action)}</p><p>Points: <strong>${r.pointsBefore} → ${r.pointsAfter}</strong><br>${esc(plan.master.streakGroup)} streak: <strong>${r.streakBefore} → ${r.streakAfter}</strong>${mortimer?`<br>Completed Mortimer tasks: ${p.mortimerTasks} → ${next.mortimerTasks}`:''}</p><p>This updates this planner only. Undo can reverse this record.</p>`,'Record task'))return;
  guard(ctx,before);ctx.commit(next);
}
export async function applyTimingDialog(ctx:HuntContext,aid:string,vid:string):Promise<void>{
  const p=ctx.profile(),before=JSON.stringify(p),suggestion=timingSuggestion(p,aid,vid);
  if(!suggestion)throw Error('No matching timing samples.');
  const m=configuredMethod(ctx.data,p,aid,vid);
  if(!await reviewDialog('Apply measured combat rate',`<p>Replace ${esc(m.timing==='dps'?(m.manualCombat?'manual DPS':'DPS timing'):m.rate+' '+m.timing)} for ${esc(p.name)}? This includes ${(suggestion.gather??0).toFixed(1)} minutes gathering and ${(suggestion.respawn??0).toFixed(1)} waiting for respawns. Separate delays are ignored for a measured rate.</p><p>Use ${suggestion.rate.toFixed(1)} actual kills/hour from ${suggestion.samples} completed task${suggestion.samples===1?'':'s'}? Travel/banking remains separate. Review equipment and locations before combining samples.</p>`,'Use measured rate'))return;
  guard(ctx,before);
  const q=clone(p),key=aid+'::'+vid;
  q.methods[key]={...m,variantId:vid,timing:'kills-hour',rate:suggestion.rate};ctx.commit(q);
}
