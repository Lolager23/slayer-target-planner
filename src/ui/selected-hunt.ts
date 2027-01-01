import type {Catalogue,Plan,Profile,Simulation} from '../domain/types';
import {sourceLine} from './live-hunt';
import {alreadyOffered} from '../analysis/observed-goal';
import {renderPracticalForecast,huntGoalLabel} from './hunt-summary';
import {renderRecommendationMetric} from './planner-ranking';
import {requiredTargetUnlocks} from '../analysis/target-unlocks';
import {renderTargetUnlockWarning} from './master-availability';
import {renderPlanIssues} from './plan-issues';
import {renderSimulationStart} from './simulation-start';
import {renderExtensionAdvice} from './task-extensions';
import {escapeHtml as esc} from './html';

export function renderSelectedHunt(data:Catalogue,p:Profile,plan:Plan,result:Simulation|undefined,busy:boolean,time:(hours:number|null)=>string,alternative?:Plan,offered=alreadyOffered(p,[plan])):string{
 if(!offered&&plan.reason&&!plan.simulationOnly&&!(plan.reason.startsWith('Cape repeat policies')&&p.cape)){
  const locked=requiredTargetUnlocks(data,plan,p).length>0;
  const other=alternative&&alternative.master.id!==plan.master.id&&!alternative.reason&&alternative.chance!==null?alternative:undefined;
  const explanation=locked?renderTargetUnlockWarning(data,plan,p):`<p class="notice">${esc(plan.reason)}</p>${renderPlanIssues(data,plan,p,true)}`;
  return `<section class="card selected-hunt-summary" id="forecast-requirement" tabindex="-1"><div class="eyebrow">YOUR SELECTED HUNT</div><h2>${esc(plan.master.name)}</h2><h3>${esc(huntGoalLabel(data,p))}</h3>${explanation}
   ${other?`<p>${esc(other.master.name)} can offer a matching task now.</p><button class="primary" data-use-eligible="${esc(other.master.id)}">Use ${esc(other.master.name)}</button>`:''}
   ${!locked&&plan.reason.startsWith('Insufficient points')?renderSimulationStart(plan,p):''}</section>`;
 }
 const methods=p.goal.targets.map(target=>{
  const row=plan.rows.find(r=>r.id===target.assignmentId&&r.isTarget),method=row?.method||p.methods[target.assignmentId+'::'+target.variantId]||p.methods[target.assignmentId];
  const name=data.variants.find(v=>v.id===target.variantId)?.name||target.variantId;
  return `<li><strong>${esc(name)}</strong> · ${esc(method?.combatStyle&&method.combatStyle!=='auto'?method.combatStyle:'Fastest available style')} · ${esc(method?.location||'Configured / automatic location')}</li>`;
 }).join('');
 return `<section class="card hero selected-hunt-summary" tabindex="-1" aria-label="Selected hunt summary"><div class="eyebrow">YOUR SELECTED HUNT</div><h2>${esc(plan.master.name)}</h2>${p.assumeUnknown?'<p class="badge">Conditional assumptions enabled</p>':''}${renderPracticalForecast(plan,p,result,busy,time,huntGoalLabel(data,p),offered)}<p class="small">${plan.rows.filter(r=>r.isTarget).map(r=>esc(r.variant.name)+' · '+sourceLine(p,r)).join('<br>')}</p><details class="selected-preparation"><summary>Preparation for this hunt</summary><ul>${methods}</ul><p class="small muted">These are the hunt’s saved completion methods. Guide changes apply here when you choose a style for this creature.</p></details><details><summary>Analytical offer estimate and ranking</summary>${renderRecommendationMetric(plan,p,time)}<p class="small muted">${esc(plan.quality)}</p></details>${renderExtensionAdvice(data,plan,p,true)}</section>`;
}

export function renderMasterAlternative(best:Plan|undefined,selected:Plan|undefined,p:Profile,time:(hours:number|null)=>string):string{
 if(!best||!selected||best.master.id===selected.master.id)return '';
 return `<section class="card master-alternative" aria-label="Recommended alternative master"><div><div class="eyebrow">RECOMMENDED ALTERNATIVE · ANALYTICAL RANKING</div><h2>${esc(best.master.name)}</h2><p>Your selected hunt and forecast above use <strong>${esc(selected.master.name)}</strong>. This is a separate alternative for your chosen ranking; its full hunt needs its own forecast.</p>${renderRecommendationMetric(best,p,time)}</div><button data-master="${esc(best.master.id)}">View recommended master</button></section>`;
}
