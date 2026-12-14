import type {Profile} from '../domain/types';
import type {XpPlan,XpTask} from '../analysis/xp-hunts';
import {chooseMortimer,type Roll} from '../analysis/mortimer-offers';
import {modifierValues,mortimerKinds,mortimerRule,type Mortifier} from '../rules/mortimer';
import {creatureName} from './creature-art';
import {escapeHtml as esc} from './html';

export interface OfferDraft {profileId:string;rolls:Partial<Roll>[]}
export function editOffer(draft:OfferDraft,p:Profile,index:number,field:string,value:string):void{
 if(draft.profileId!==p.id){draft.profileId=p.id;draft.rolls=[];}
 const item=draft.rolls[index]??{};
 if(field==='task')draft.rolls[index]={assignmentId:value};
 if(field==='kind')draft.rolls[index]={assignmentId:item.assignmentId,kind:value as Mortifier};
 if(field==='value')item.value=value===''?undefined:Number(value);
}
const labels:Record<Mortifier,string>={points:'Slayer points',quantity:'Quantity',clue:'Clue scrolls',superior:'Superior drops',xp:'Slayer XP'};
const number=(n:number|null)=>n==null?'Unknown':Math.round(n).toLocaleString('en-GB');
const option=(key:string,text:string,selected:boolean)=>`<option value="${esc(key)}" ${selected?'selected':''}>${esc(text)}</option>`;

function field(i:number,key:string,title:string,options:string,placeholder:string):string{
 return `<label>${title}<select id="mortimer-${key}-${i}" data-live-slot="${i}" data-live-field="${key}" ${options?'':'disabled'}><option value="">${placeholder}</option>${options}</select></label>`;
}
function rollCard(i:number,roll:Partial<Roll>,rolls:Partial<Roll>[],tasks:XpTask[],kinds:Mortifier[]):string{
 const {assignmentId,kind,value}=roll;
 const assignments=tasks.filter(t=>!rolls.some((r,j)=>j!==i&&r.assignmentId===t.id))
  .map(t=>option(t.id,t.name,t.id===assignmentId)).join('');
 const modifiers=assignmentId?kinds.map(k=>option(k,labels[k],k===kind)).join(''):'';
 const bounds=assignmentId&&kind?mortimerRule(assignmentId)[kind]:undefined;
 const values=bounds?modifierValues(bounds).map(n=>option(String(n),(n>0?'+':'')+n+(kind==='quantity'?' kills':kind==='points'?' points':'%'),n===value)).join(''):'';
 return `<fieldset class="mortimer-roll"><legend>Choice ${i+1}</legend>
  ${field(i,'task','Assignment',assignments,'Choose a task')}
  ${field(i,'kind','Modifier',modifiers,'Choose modifier')}
  ${field(i,'value','Value',values,bounds===null?'No listed value':'Choose value')}</fieldset>`;
}

function recommendation(plan:XpPlan,p:Profile,rolls:Roll[]):string{
 const result=chooseMortimer(plan,p,rolls),{offers,best,skip,wantsSkip}=result;
 const explanation=skip?'A fresh offer is worth more under this strategy.':wantsSkip?'A skip would be preferable, but your saved balance is unknown or too low after the reserve. This is the best completion.':
  best.points&&plan.mortimer!.live.pointValue>0?'These points help fund future skips.':'This choice makes the best use of time across repeated offers.';
 return `<div class="mortimer-result" role="status"><strong>${skip?'Skip this offer · '+plan.master.skipCost+' points':'Take '+esc(best.row.name)}</strong>
  <p>${explanation}</p></div>
  <div class="tablewrap"><table aria-label="Current Mortimer choices"><thead><tr><th>Completion variant</th><th>Avg. kills</th><th>Slayer XP</th><th>Minutes</th><th>XP / h</th><th>Points</th></tr></thead><tbody>
  ${offers.map(o=>`<tr class="${!skip&&o===best?'selected':''}"><td>${creatureName(o.row.variant.id,o.row.variant.name)}${o.avoid?'<small>Marked to skip</small>':''}</td>
   <td>${o.kills.toFixed(1)}</td><td>${number(o.xp)}</td><td>${o.minutes.toFixed(1)}</td><td>${number(o.xp*60/o.minutes)}</td><td>${o.points}</td></tr>`).join('')}
  </tbody></table></div>`;
}

export function renderMortimerChooser(p:Profile,plan:XpPlan|undefined,draft?:OfferDraft):string{
 const live=plan?.mortimer?.live;
 const heading=`<div class="pagehead"><div><div class="eyebrow">MORTIMER</div><h2>Live assignment chooser</h2></div><button data-clear-offers>Clear choices</button></div>
  <div class="mortimer-tier"><label>Completed Mortimer tasks<input data-setting="mortimerTasks" type="number" min="0" max="1000000000" step="1" value="${p.mortimerTasks??''}"></label>
  <p class="small muted">Clues at 15 · Superior drops at 25 · XP at 40 · Third choice at 50</p></div>`;
 if(!plan||!live||live.reason)return heading+`<p class="notice">${esc(live?.reason||plan?.reason||'Preparing Mortimer choices…')}</p>`;
 const tasks=plan.rows.filter(r=>!r.reason&&!p.blocks[plan.master.group]?.includes(r.id)).sort((a,b)=>a.name.localeCompare(b.name));
 const kinds=mortimerKinds(p.mortimerTasks??0);
 const rolls:Partial<Roll>[]=Array.from({length:live.count},(_,i)=>{
  const r=draft?.profileId===p.id?draft.rolls[i]:undefined;
  if(!r?.assignmentId||!tasks.some(t=>t.id===r.assignmentId))return {};
  if(!r.kind||!kinds.includes(r.kind))return {assignmentId:r.assignmentId};
  return {...r,value:mortimerRule(r.assignmentId)[r.kind]===null?null:r.value};
 });
 let result='<p class="small muted" role="status">Fill in each offered task and modifier to compare them.</p>';
 if(rolls.every(r=>r.assignmentId&&r.kind&&r.value!==undefined)){
  try{result=recommendation(plan,p,rolls as Roll[]);}
  catch(error){result='<p class="notice" role="status">'+esc(error instanceof Error?error.message:'Review your choices.')+'</p>';}
 }
 return heading+`<p>Enter the ${live.count} choices shown in game. Uses recorded blocks and ${p.points===null?'an unknown point balance':Math.max(0,p.points-p.reserve)+' spendable points'}. A skip costs ${plan.master.skipCost} points.</p>
  <div class="mortimer-rolls">${rolls.map((r,i)=>rollCard(i,r,rolls,tasks,kinds)).join('')}</div>${result}
  <details><summary>How choices are ranked</summary>
   <p>Each task uses its average size, saved combat timing, travel and bracelet. XP modifiers increase Slayer XP. Quantity changes kills. Clue and superior drop modifiers leave XP unchanged.</p>
   <p>We compare task XP against the XP you could earn in the same time at ${number(live.rate*60)} XP/h. ${live.pointValue>0?'For sustainable skips, each earned point is worth about '+number(live.pointValue)+' XP in this comparison. ':''}Choosing one task passes over the others for free. Only skipping the entire offer costs points. Your saved points, streak and blocks stay unchanged.</p>
  </details>`;
}
export function mortimerRates(plan:XpPlan):string{
 const m=plan.mortimer!;
 return `<div class="metrics"><div class="metric"><small>Offers skipped · ${m.count} choices</small><strong>${(m.skipChance*100).toFixed(1)}%</strong></div>
 <div class="metric"><small>Gross loot GP / h</small><strong>${number(plan.grossGpPerHour)}</strong></div>
 <div class="metric"><small>Net GP / h</small><strong>${number(plan.netGpPerHour)}</strong></div></div>
 <p class="small muted">Loot uses partial drop values. Net profit needs supply costs for every selected variant.</p>`;
}
