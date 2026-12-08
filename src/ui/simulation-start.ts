import type {Plan,Profile} from '../domain/types';
import {fundingForecast} from '../analysis/hunt-tools';
import {escapeHtml as esc} from './html';

/** The simulation spends an actual balance; its block proposal is a separate assumption. */
export function renderSimulationStart(plan:Plan,p:Profile):string{
 const budget=fundingForecast(plan,p),group=plan.master.streakGroup;
 const streak=p.streaks[group],label=group==='wilderness'?'Wilderness':group==='mortimer'?'Mortimer':'Normal';
 const recorded=p.blocks[plan.master.group]||[];
 const changed=plan.blocks.some(id=>!recorded.includes(id))||recorded.some(id=>!plan.blocks.includes(id));
 const field=(label:string,value:string,unknown=false)=>`<div${unknown?' class="simulation-unknown"':''}><dt>${label}</dt><dd>${value}</dd></div>`;
 const blocks=changed?`Proposed block list: ${plan.blocks.length} blocks (${recorded.length} currently recorded).`:`Your recorded block list: ${plan.blocks.length} blocks.`;
 const setup=plan.setupCost===0?'No new block costs.':p.applySetup?`${plan.setupCost} points deducted for new blocks before the hunt.`:`${plan.setupCost}-point block cost is NOT deducted. The simulation assumes this proposal is already in place.`;
 const early=group!=='mortimer'&&streak!==null&&streak!==undefined&&streak<4?` At streak ${streak}, the next ${4-streak} completed task${streak===3?' awards':'s award'} no points.`:'';
 const skips=budget.spendable===null?'Enter current Slayer points to calculate affordable skips.':plan.master.skipCost>0?`${budget.spendable} spendable points · ${budget.affordable} paid skips affordable at the start.`:'This master has no paid skip option.';
 return `<aside class="simulation-start" aria-label="Simulation starting conditions"><h4>Starts from your saved character</h4><dl>${field('Slayer points',p.points===null?'Not entered':`${p.points} starting points`,p.points===null)}${field('Point reserve',String(p.reserve))}${field(label+' task streak',streak===null||streak===undefined?'Not entered':String(streak),streak===null||streak===undefined)}</dl><p>${skips}</p><p class="${changed?'notice':'small muted'}">${blocks} ${setup}</p>${p.applySetup&&plan.setupCost>0&&budget.setupAffordable===false?'<p class="error">You cannot pay this block cost while preserving your point reserve.</p>':''}<p class="small muted">Uses your current points and recorded streak, rather than long-run average rewards. If a skip is unaffordable, the task is completed instead.${early} Points and streaks are not supplied by Character Export; check your saved values.</p><div class="tools"><button class="secondary" data-simulation-setting="points">Edit points &amp; reserve</button><button class="secondary" data-simulation-setting="streaks.${esc(group)}">Edit ${label.toLowerCase()} streak</button><button class="secondary" data-simulation-setting="applySetup">Review block-cost setting</button></div></aside>`;
}
