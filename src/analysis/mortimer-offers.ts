import type {Master,Profile} from '../domain/types';
import type {XpTask} from './xp-hunts';
import {mortimerKinds,modifierValues,mortimerRule,type Mortifier} from '../rules/mortimer';
import {expectedKills,combatSeconds,taskTiming} from './timing';
import {creatureXp} from './creature-rewards';

export interface Roll {assignmentId:string;kind:Mortifier;value:number|null}
export interface Yield {xp:number;minutes:number;kills:number;points:number}
export interface Prices {rate:number;pointValue:number}
export interface LivePolicy extends Prices {count:number;reason:string}
export interface MortimerPolicy {count:number;skipChance:number;live:LivePolicy}
export interface Outcome extends Yield {index:number;mass:number;score:number;protected:boolean;avoid:boolean}
export interface Group {weight:number;outcomes:Outcome[];id:string;index:number}

export function mortimerYield(row:XpTask,kind:Mortifier,value:number|null):Yield{
 const {entry,method,variant}=row,amount=value??0,base=taskTiming(entry,variant,method);
 let {minutes,kills}=base;
 if(kind==='quantity'){
  const lo=method.extended&&entry.extendedMax?entry.extendedMin:entry.minimum;
  const hi=method.extended&&entry.extendedMax?entry.extendedMax:entry.maximum;
  kills=0;
  for(let n=lo;n<=hi;n++)kills+=expectedKills(Math.max(1,n+amount),method.bracelet);
  kills/=hi-lo+1;
  minutes=method.travel+(method.timing==='task-minutes'?kills*method.rate/base.kills:combatSeconds(kills,method,base.seconds)/60);
 }
 const xp=creatureXp(variant.id,method.resolvedForm);
 if(xp===null||row.methodReason||!Number.isFinite(minutes)||minutes<=0)throw Error(row.methodReason||'Missing Slayer XP or usable timing for '+row.name);
 return {kills,minutes,xp:kills*xp*(kind==='xp'?1+amount/100:1),points:kind==='points'?amount:0};
}

export function outcomes(row:XpTask,index:number,p:Profile):Group{
 const kinds=mortimerKinds(p.mortimerTasks??0),rule=mortimerRule(row.id);
 const preference=p.preferences[row.id],group:Group={id:row.id,index,weight:row.weight,outcomes:[]};
 const usable=!row.methodReason&&row.xp!==null&&Number.isFinite(row.minutes)&&row.minutes>0;
 // Clue and superior loot rolls have identical XP, timing and point outcomes.
 const distinct=new Map<string,Outcome>();
 for(const kind of kinds){
  const values=kind==='clue'||kind==='superior'?[0]:modifierValues(rule[kind]);
  for(const value of values){
   const key=!usable?'unknown':kind==='clue'||kind==='superior'?'loot':kind+value;
   const mass=1/kinds.length/values.length,prior=distinct.get(key);
   if(prior){prior.mass+=mass;continue;}
   const result=usable?mortimerYield(row,kind,value):{xp:0,minutes:0,kills:0,points:0};
   distinct.set(key,{...result,index,mass,score:0,protected:preference==='keep'||preference==='protect',
    avoid:!usable||p.strategy!=='none'&&(preference==='avoid'||preference==='skip')});
  }
 }
 group.outcomes=[...distinct.values()];return group;
}

export function utility(y:Yield,prices:Prices):number{return y.xp-prices.rate*y.minutes+prices.pointValue*y.points;}
export function skipUtility(master:Master,p:Profile,prices:Prices):number{
 return -prices.rate*p.skipSeconds/60-prices.pointValue*master.skipCost;
}

/** Score offers with the same time and point values used by the long-run policy.
 * A pass on an unselected alternative is free. Only rejecting the whole offer costs points. */
export function chooseMortimer(plan:{master:Master;rows:XpTask[];mortimer?:MortimerPolicy},p:Profile,rolls:Roll[]){
 const {master,rows}=plan,policy=plan.mortimer?.live;
 if(!policy||policy.reason)throw Error(policy?.reason||'Wait for the Mortimer plan.');
 if(rolls.length!==policy.count)throw Error('Enter all '+policy.count+' choices.');
 if(new Set(rolls.map(r=>r.assignmentId)).size!==rolls.length)throw Error('Choose distinct assignments.');
 const offers=rolls.map(roll=>{
  const row=rows.find(r=>r.id===roll.assignmentId);
  if(!row||row.reason||p.blocks[master.group]?.includes(row.id))throw Error('Choose an eligible, unblocked assignment.');
  if(!mortimerKinds(p.mortimerTasks??0).includes(roll.kind))throw Error('Choose an unlocked modifier.');
  const bounds=mortimerRule(row.id)[roll.kind];
  if(bounds===null?roll.value!==null:roll.value===null||!modifierValues(bounds).includes(roll.value))throw Error('Choose a valid modifier value for '+row.name+'.');
  const result=mortimerYield(row,roll.kind,roll.value);
  const pref=p.preferences[row.id];
  return {...result,row,score:utility(result,policy),avoid:p.strategy!=='none'&&(pref==='skip'||pref==='avoid'),keep:pref==='keep'||pref==='protect'};
 });
 const affordable=p.points!==null&&p.points-p.reserve>=master.skipCost;
 const best=offers.reduce((a,b)=>a.avoid!==b.avoid?(a.avoid?b:a):b.score>a.score?b:a);
 const wantsSkip=p.strategy!=='none'&&!offers.some(o=>o.keep)&&(best.avoid||best.score<skipUtility(master,p,policy));
 return {offers,best,skip:wantsSkip&&affordable,wantsSkip,affordable};
}
