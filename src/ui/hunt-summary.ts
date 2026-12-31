import type {Catalogue,Plan,Profile,Simulation} from '../domain/types';
import {creatureName} from './creature-art';
import {escapeHtml as esc} from './html';
import {renderSimulationStart,blockBasisLabel} from './simulation-start';

export function renderCompareHunt(data:Catalogue,p:Profile,short=false):string{
  return p.goal.targets.filter(target=>data.masters.some(master=>master.tasks.some(task=>task.id===target.assignmentId))).map(target=>{
    const name=data.variants.find(v=>v.id===target.variantId)?.name||target.variantId;
    return `<button data-compare-assignment="${esc(target.assignmentId)}" data-current-hunt>${short&&p.goal.targets.length===1?'Compare variants':'Compare current hunt · '+esc(name)}</button>`;
  }).join('');
}

export function renderHuntPreparation(data:Catalogue,p:Profile):string{
  const single=p.goal.targets.length===1;
  return `<div class="hunt-preparation tools">${p.goal.targets.filter(target=>target.variantId!=='boss-pool').map(target=>`<button data-prepare-hunt="${esc(target.variantId)}" data-prepare-assignment="${esc(target.assignmentId)}">${single?'Creature guide':'Prepare '+creatureName(target.variantId,data.variants.find(v=>v.id===target.variantId)?.name||target.variantId)}</button>`).join('')}${renderCompareHunt(data,p,true)}</div>`;
}

export function huntGoalLabel(data:Catalogue,p:Profile):string{
 const creatures=p.goal.targets.map(t=>data.variants.find(v=>v.id===t.variantId)?.name||t.variantId).join(' / ');
 if(p.goal.kind==='kills')return `${p.goal.quantity} ${creatures} kills`;
 if(p.goal.kind==='drop'){
  if(p.goal.customDropRate!=null)return 'Obtain a custom drop ('+Number((p.goal.customDropRate*100).toPrecision(5))+'%) from '+creatures;
  const drop=data.variants.filter(v=>p.goal.targets.some(t=>t.variantId===v.id)).flatMap(v=>v.drops).find(d=>d.id===p.goal.dropId);
  return `Obtain ${drop?.name||'the selected drop'} from ${creatures}`;
 }
 return `Receive a compatible task for ${creatures}`;
}

export function renderPracticalForecast(plan:Plan,p:Profile,result:Simulation|undefined,busy:boolean,formatTime:(hours:number|null)=>string,goalLabel='Your selected hunt goal',offered=false):string{
  return `<section class="practical-forecast" aria-label="Forecast with your current points"><h3>${esc(goalLabel)}</h3><p class="small muted">Forecast with your current points</p>${renderSimulationStart(plan,p,'summary',offered)}<div class="forecast-output">${result?`<div class="metrics"><div class="metric"><small>Simulated median goal time</small><span class="small">${offered?'Already offered':blockBasisLabel(p,plan)}</span><strong>${formatTime(result.medianHours)}</strong></div><div class="metric"><small>Success within ${p.simulation.sessionHours} hours</small><strong>${(result.sessionChance*100).toFixed(1)}%</strong><span>95% interval ${(result.sessionInterval[0]*100).toFixed(1)}–${(result.sessionInterval[1]*100).toFixed(1)}%</span></div></div><p class="small muted">${result.successes}/${result.trials} trials reached the goal; ${result.unresolved} unfinished. This finite-point forecast can differ from the long-run offer estimate.</p>`:offered?'':'<p>See the median time to reach your goal and the chance of finishing within your session. The master table estimates time to a task offer.</p>'}<div class="tools"><button class="primary" data-forecast-master="${esc(plan.master.id)}" ${busy?'disabled':''}>${busy?'Forecast running…':result?'Refresh forecast':'<strong>Run forecast</strong>'}</button>${result?`<button data-forecast-details="${esc(plan.master.id)}">Full forecast results</button>`:''}</div></div></section>`;
}
