import type {Catalogue,Plan,Profile,Simulation} from '../domain/types';
import {creatureName} from './creature-art';
import {escapeHtml as esc} from './html';

export function renderHuntPreparation(data:Catalogue,p:Profile):string{
  return `<div class="hunt-preparation tools">${p.goal.targets.filter(target=>target.variantId!=='boss-pool').map(target=>`<button data-prepare-hunt="${esc(target.variantId)}" data-prepare-assignment="${esc(target.assignmentId)}">Prepare this hunt: ${creatureName(target.variantId,data.variants.find(v=>v.id===target.variantId)?.name||target.variantId)}</button>`).join('')}</div>`;
}

export function huntGoalLabel(data:Catalogue,p:Profile):string{
 const creatures=p.goal.targets.map(t=>data.variants.find(v=>v.id===t.variantId)?.name||t.variantId).join(' / ');
 if(p.goal.kind==='kills')return `${p.goal.quantity} ${creatures} kills`;
 if(p.goal.kind==='drop'){
  const drop=data.variants.flatMap(v=>v.drops).find(d=>d.id===p.goal.dropId);
  return `Obtain ${drop?.name||'the selected drop'} from ${creatures}`;
 }
 return `Receive a compatible task for ${creatures}`;
}

export function renderPracticalForecast(plan:Plan,p:Profile,result:Simulation|undefined,busy:boolean,formatTime:(hours:number|null)=>string,goalLabel='Your selected hunt goal'):string{
  return `<section class="practical-forecast" aria-label="Forecast with your current points"><h3>${esc(goalLabel)}</h3><p class="small muted">Forecast with your current points</p><p class="small muted">${esc(plan.master.name)} · ${p.points===null?'points unknown':p.points+' starting points'} · ${p.reserve} reserved · includes intervening tasks, recorded streaks and the selected hunt goal. Streaks are not imported; unedited zero streaks are starting assumptions.</p>${result?`<div class="metrics"><div class="metric"><small>Simulated median goal time</small><strong>${formatTime(result.medianHours)}</strong></div><div class="metric"><small>Success within ${p.simulation.sessionHours} hours</small><strong>${(result.sessionChance*100).toFixed(1)}%</strong><span>95% interval ${(result.sessionInterval[0]*100).toFixed(1)}–${(result.sessionInterval[1]*100).toFixed(1)}%</span></div></div><p class="small muted">${result.successes}/${result.trials} trials reached the goal; ${result.unresolved} unfinished. This finite-point forecast can differ from the long-run offer estimate.</p>`:'<div class="metric goal-forecast-needed"><small>Median time to complete this goal</small><strong>Run forecast</strong></div><p>Run a simulation using your points and hunt goal. The long-run offer estimate describes time to a compatible task, excluding target combat.</p>'}<div class="tools"><button class="primary" data-forecast-master="${esc(plan.master.id)}" ${busy?'disabled':''}>${busy?'Forecast running…':result?'Refresh forecast':'Forecast with your current points'}</button>${result?`<button data-forecast-details="${esc(plan.master.id)}">Full forecast results</button>`:''}</div></section>`;
}
