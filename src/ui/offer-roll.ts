import type {Plan,Profile,Row} from '../domain/types';
import {fundingForecast} from '../analysis/hunt-tools';
import {paidSkipFraction} from '../rules/task-policy';
import {escapeHtml as esc} from './html';

interface RollStorage {getItem(key:string):string|null;setItem(key:string,value:string):void}
const STORAGE_KEY='slayer-offer-rolls-v1';
function browserStorage():RollStorage|undefined{try{return typeof localStorage==='undefined'?undefined:localStorage;}catch{return;}}
export function randomOfferRoll():number{
 const value=new Uint32Array(1);
 do{crypto.getRandomValues(value);}while(value[0]>=4294960000);
 return value[0]%10000+1;
}
export function offerRollKey(p:Profile,plan:Plan,row:Row):string{
 return JSON.stringify([p.id,plan.master.id,row.id,p.taskHistory?.at(-1)?.id||'initial-offer']);
}
/** An offer keeps its original roll across redraws, policy updates and reloads.
 * New offer is an explicit action; recording a task advances the offer scope. */
export class OfferRolls {
 private values=new Map<string,number>();
 constructor(private storage:RollStorage|undefined=browserStorage(),private draw= randomOfferRoll){
  try{const raw=storage?.getItem(STORAGE_KEY);if(raw&&raw.length<=150000){const entries=JSON.parse(raw);if(Array.isArray(entries)&&entries.length<=200)for(const entry of entries)if(Array.isArray(entry)&&typeof entry[0]==='string'&&entry[0].length<=600&&Number.isInteger(entry[1])&&entry[1]>=1&&entry[1]<=10000)this.values.set(entry[0],entry[1]);}}catch{/* A damaged optional roll cache cannot alter character facts. */}
 }
 get(p:Profile,plan:Plan,row:Row):number|undefined{return this.values.get(offerRollKey(p,plan,row));}
 roll(p:Profile,plan:Plan,row:Row):number{
  const key=offerRollKey(p,plan,row),saved=this.values.get(key);if(saved!==undefined)return saved;
  const value=this.draw();if(!Number.isInteger(value)||value<1||value>10000)throw Error('Invalid offer roll.');
  this.values.set(key,value);while(this.values.size>200)this.values.delete(this.values.keys().next().value!);this.save();return value;
 }
 next(p:Profile,plan:Plan,row:Row):void{this.values.delete(offerRollKey(p,plan,row));this.save();}
 private save():void{try{this.storage?.setItem(STORAGE_KEY,JSON.stringify([...this.values]));}catch{/* The current in-memory roll remains stable for this session. */}}
}
export function offerDecision(plan:Plan,p:Profile,row:Row,roll:number):{action:string;detail:string}{
 if(!Number.isInteger(roll)||roll<1||roll>10000)throw Error('Invalid offer roll.');
 if(plan.reason||row.reason||row.blocked)return {action:'Review plan first',detail:row.reason||plan.reason||'This assignment is blocked.'};
 const fraction=paidSkipFraction(row,p),budget=fundingForecast(plan,p);
 if(fraction<=0)return {action:row.isTarget?'Keep target':'Complete',detail:'This task is protected or the selected policy does not pay to skip it.'};
 if(budget.spendable===null)return {action:'Enter current points',detail:'A paid skip needs a known current balance.'};
 if(budget.spendable<plan.master.skipCost)return {action:'Complete',detail:`${budget.spendable} spendable points; a ${plan.master.skipCost}-point skip would breach your reserve or planned setup budget.`};
 const skip=roll<=Math.round(fraction*10000);
 return {action:skip?'Skip':'Complete',detail:skip?`Skip costs ${plan.master.skipCost} points. ${budget.spendable-plan.master.skipCost} spendable points would remain after the reserve and planned setup budget.`:'This offer’s roll falls in the completion part of the sustainable policy.'};
}
export function renderOfferRoll(plan:Plan,p:Profile,row:Row,rolls:OfferRolls):string{
 const fraction=paidSkipFraction(row,p);if(fraction<=0||fraction>=1)return '';
 const roll=rolls.get(p,plan,row),decision=roll===undefined?undefined:offerDecision(plan,p,row,roll);
 return `<section class="offer-decision" aria-label="Current offer decision for ${esc(row.name)}">${decision?`<strong class="offer-action">${esc(decision.action)} this offer</strong><p>${esc(decision.detail)}</p><p class="small muted">Roll ${roll} / 10,000 · skip cutoff ${Math.round(fraction*10000)}. This roll stays with this offer.</p><button data-next-offer="${esc(row.id)}">New offer — clear this roll</button>`:`<button class="primary" data-roll-offer="${esc(row.id)}">Roll this offer once</button><p class="small muted">Uses your current points and reserve. Advice only; no points or tasks are recorded.</p>`}${plan.master.id==='mortimer'?'<p class="small muted">Check every Mortimer choice for a target first. This decision covers one option; use the full simulation for actual multi-choice offers and modifiers.</p>':''}</section>`;
}
