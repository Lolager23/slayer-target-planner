import type {Catalogue,Plan,Profile,Simulation} from '../domain/types';
import type {OfferRolls} from './offer-roll';
import {blockBasisLabel} from './simulation-start';
import {huntGoalLabel} from './hunt-summary';
import {renderLookup} from './hunt-tools';
import {renderSkipPolicy} from './skip-policy';
import {escapeHtml as esc} from './html';
export function renderCompactHunt(data:Catalogue,p:Profile,plan:Plan,query:string,result:Simulation|undefined,rolls:OfferRolls,time:(hours:number|null)=>string):string{
 const assumption=p.assumeUnknown?'<p class="small conditional-hunt">Conditional preview · unknown requirements assumed met</p>':'';
 return `<section class="card compact-summary" id="selected-plan" tabindex="-1"><div class="eyebrow">HUNTING</div><h1>${esc(huntGoalLabel(data,p))}</h1><p><strong>${esc(plan.master.name)}</strong> · ${p.points===null?'Points unknown':p.points+' points'} · ${p.reserve} reserve</p>${assumption}${result?`<p class="compact-forecast">${blockBasisLabel(p,plan)} · ${time(result.medianHours)} median · ${(result.sessionChance*100).toFixed(1)}% within ${p.simulation.sessionHours} h</p>`:''}${plan.reason?`<p class="notice error">${esc(plan.reason)}</p>`:''}<div class="task-lookup" id="hunt-task-lookup" tabindex="-1"><label>Look up an offered task<input id="hunt-task-search" type="search" placeholder="Assignment or monster variant" value="${esc(query)}"></label><div id="hunt-task-results" aria-live="polite">${renderLookup(data,plan,p,query,rolls,true)}</div></div><details><summary>Blocks and skip policy</summary><p>${plan.blocks.map(id=>esc(data.assignments.find(a=>a.id===id)?.name||id)).join(', ')||'No proposed blocks'}</p>${renderSkipPolicy(data,plan,p)}</details><details><summary>Model and preparation details</summary><p>${esc(plan.quality)}</p><p>Open the full planner for methods, locations, point assumptions and complete forecast results.</p></details></section>`;
}
