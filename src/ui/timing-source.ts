import type {Catalogue,Method,Plan,Profile} from '../domain/types';
import type {GuideRecord,GuideState} from '../guide/types';
import {encounter} from '../guide/encounters';
import {GUIDE} from '../guide/model';
import {configuredMethod} from '../combat/priority';
import type {MethodPreview} from './method-preview';
import {escapeHtml as esc} from './html';

/** A gear preview can exist alongside a manual method. Use the actual method
 * resolution, including a provisional or unavailable calculation, for the label. */
export function timingSource(p:Profile,method:Method):string{
 if(method.timing==='kills-hour')return 'Manual rate · Measured kills/hour';
 if(method.timing==='task-minutes')return 'Manual rate · Measured task duration';
 if(method.manualCombat)return 'Manual DPS';
 if(!method.useSelectedGear&&!p.combat?.enabled)return 'Configured DPS · automatic timing off';
 if(method.calculated){
  const record=GUIDE.records[method.variantId];
  return record&&encounter(record).boss?'Calculated DPS · extra phase downtime excluded':'Calculated DPS';
 }
 if(method.combatNote?.startsWith('Provisional'))return 'Provisional 5 DPS · calculation pending';
 return method.combatNote?'Configured DPS · calculation unavailable':'Calculating DPS…';
}
function editTiming(aid:string,vid:string):string{
 return `<button data-issue-route="methods" data-issue-assignment="${esc(aid)}" data-issue-variant="${esc(vid)}">Edit in Combat methods</button>`;
}
export function renderGuideTiming(data:Catalogue,p:Profile,s:GuideState,record:GuideRecord,preview?:MethodPreview):string{
 const aid=s.assignmentId||p.goal.targets.find(target=>target.variantId===record.id)?.assignmentId||record.assignmentIds[0];
 const assignment=data.assignments.find(a=>a.id===aid&&a.variantIds.includes(record.id));
 const variant=data.variants.find(v=>v.id===record.id);
 if(!assignment||!variant)return '';
 const method=configuredMethod(data,p,aid,variant.id),status=preview?.get(p,aid,variant,method);
 const source=status?.error?'Timing unavailable · '+status.error:timingSource(p,status?.resolved??method);
 return `<p class="active-timing">Hunt timing for ${esc(assignment.name)} · <strong>${esc(source)}</strong> ${editTiming(aid,variant.id)}</p>`;
}
export function renderTargetTiming(data:Catalogue,p:Profile,plan?:Plan,paused=false):string{
 return p.goal.targets.map(({assignmentId,variantId})=>{
  const method=plan?.rows.find(row=>row.id===assignmentId&&row.variant.id===variantId)?.method;
  const name=data.variants.find(v=>v.id===variantId)?.name??variantId;
  const source=paused&&method?.combatNote?.startsWith('Provisional')?'Provisional 5 DPS · paused':timingSource(p,method??configuredMethod(data,p,assignmentId,variantId));
  return `<p class="active-timing">${esc(name)} · <strong>${esc(!method&&plan?'No matching task for this master':source)}</strong> ${editTiming(assignmentId,variantId)}</p>`;
 }).join('');
}
