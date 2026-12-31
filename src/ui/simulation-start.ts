import type {BlockBasis,Plan,Profile} from '../domain/types';
import {fundingForecast} from '../analysis/hunt-tools';
import {escapeHtml as esc} from './html';



export function selectBlockBasis(p:Profile,mode:BlockBasis):void{
 p.applySetup=mode==='buy';
 if(mode==='recorded')p.useRecordedBlocks=true;else delete p.useRecordedBlocks;
}
export function blockBasisLabel(p:Profile,plan?:Plan):string{
 if(plan&&plan.blocks.length===(p.blocks[plan.master.group]||[]).length&&plan.blocks.every(id=>p.blocks[plan.master.group]?.includes(id)))return 'Current blocks';
 return p.useRecordedBlocks?'Current blocks':p.applySetup?'Pay for proposed blocks':'Proposed blocks assumed paid';
}
function blockOptions(plan:Plan,p:Profile,scope:string):string{
 const basis=p.useRecordedBlocks?'recorded':p.applySetup?'buy':'assumed';
 const choice=(key:BlockBasis,title:string,cost:number)=>{
  const available=p.points===null?null:p.points-p.reserve-cost;
  const count=available===null||plan.master.skipCost===0?null:Math.floor(Math.max(0,available)/plan.master.skipCost);
  const unaffordable=available!==null&&cost>0&&available<0;
  const detail=available===null?'Enter points':unaffordable?(-available)+' more points needed to keep your reserve':count===null?'No paid skips':count+' paid skip'+(count===1?'':'s');
  return `<label class="block-option"><input type="radio" name="forecast-blocks-${scope}" value="${key}" data-forecast-mode="${key}" data-forecast-scope="${scope}" ${basis===key?'checked':''} ${unaffordable?'disabled':''}><span>${title}<small>${cost} points now · ${detail}</small></span></label>`;
 };
 const options=p.useRecordedBlocks?'<button class="secondary" data-show-proposal>Compare proposed blocks (assume paid)</button>':
   choice('buy','Buy proposed blocks',plan.setupCost)+choice('assumed','Assume already paid',0);
 return `<fieldset class="block-options"><legend>Blocks for this hunt</legend>${choice('recorded','Use my current blocks',0)}${options}<small>Applies to all masters for this hunt. Your recorded lists stay unchanged.</small></fieldset>`;
}

/** The simulation spends an actual balance; its block proposal is a separate assumption. */
export function renderSimulationStart(plan:Plan,p:Profile,scope='summary',offered=false):string{
 if(offered)return `<aside class="simulation-start" aria-label="Simulation starting conditions"><strong>Target already offered</strong><p>Your current assignment or offer meets this goal. No wait, block purchase or skip is needed. Your balance stays at ${p.points} points.</p><p class="small muted">Change the starting situation under Full simulation to plan for your next offer.</p></aside>`;
 const budget=fundingForecast(plan,p),group=plan.master.streakGroup;
 const streak=p.streaks[group],label=group==='wilderness'?'Wilderness':group==='mortimer'?'Mortimer':'Normal';
 const recorded=p.blocks[plan.master.group]||[];
 const changed=plan.blocks.some(id=>!recorded.includes(id))||recorded.some(id=>!plan.blocks.includes(id));
 const field=(label:string,value:string,unknown=false)=>`<div${unknown?' class="simulation-unknown"':''}><dt>${label}</dt><dd>${value}</dd></div>`;
 const blocks=changed?`Proposed block list: ${plan.blocks.length} blocks (${recorded.length} currently recorded).`:`Your recorded block list: ${plan.blocks.length} blocks.`;
 const setup=plan.setupCost===0?'No new block costs.':p.applySetup?`${plan.setupCost} points deducted for new blocks before the hunt.`:`${plan.setupCost}-point block cost is NOT deducted. The simulation assumes this proposal is already in place.`;
 const early=group!=='mortimer'&&streak!==null&&streak!==undefined&&streak<4?` At streak ${streak}, the next ${4-streak} completed task${streak===3?' awards':'s award'} no points.`:'';
 const skips=budget.spendable===null?'Enter current Slayer points to calculate affordable skips.':plan.master.skipCost>0?`${budget.spendable} spendable points · ${budget.affordable} paid skip${budget.affordable===1?'':'s'} affordable at the start.`:'This master has no paid skip option.';
 return `<aside class="simulation-start" aria-label="Simulation starting conditions"><h4>Starts from your saved character</h4><dl>${field('Slayer points',p.points===null?'Not entered':`${p.points} starting points`,p.points===null)}${field('Point reserve',String(p.reserve))}${field(label+' task streak',streak===null||streak===undefined?'Not entered':String(streak),streak===null||streak===undefined)}</dl><p>${skips}</p><p class="${changed?'notice':'small muted'}">${blocks} ${setup}</p>${changed||p.useRecordedBlocks?blockOptions(plan,p,scope):''}${p.applySetup&&plan.setupCost>0&&budget.setupAffordable===false?'<p class="error">You cannot pay this block cost while preserving your point reserve.</p>':''}<p class="small muted">Uses your current points and recorded streak, rather than long-run average rewards. If a skip is unaffordable, the task is completed instead.${early} Points and streaks are not supplied by Character Export; check your saved values.</p><div class="tools"><button class="secondary" data-simulation-setting="points">Edit points &amp; reserve</button><button class="secondary" data-simulation-setting="streaks.${esc(group)}">Edit ${label.toLowerCase()} streak</button>${p.useRecordedBlocks?'':'<button class="secondary" data-simulation-setting="applySetup">Review block-cost setting</button>'}</div></aside>`;
}
