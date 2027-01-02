import type {Catalogue,Master,Profile,Row} from '../domain/types';
import {mortimerXp} from './mortimer-xp';
import type {MortimerPolicy} from './mortimer-offers';
import {prepareRows} from './planner';
import {compareAssignment} from './assignment-comparison';
import {creatureRates} from './creature-rewards';
import {masterEligibility,blockSlots} from '../rules/eligibility';
import {negativeUnknowns} from '../rules/unknown-policy';
import {pointRewardUnknown} from '../rules/points';
export interface XpTask extends Row {xp:number|null;gross:number|null;net:number|null;yieldReason:string}
export interface XpPlan {mortimer?:MortimerPolicy;master:Master;rows:XpTask[];blocks:string[];setupCost:number;slayerXpPerHour:number|null;grossGpPerHour:number|null;netGpPerHour:number|null;killsPerHour:number|null;pointsEarnedPerHour:number|null;pointsSpentPerHour:number|null;reason:string;quality:string}
const sum=(rows:XpTask[],fn:(r:XpTask)=>number)=>rows.reduce((s,r)=>s+fn(r),0);
/** Fractional skip decisions maximise XP/time subject to the stationary point budget.
 * Dinkelbach turns the ratio into a linear objective; its one resource constraint
 * is solved by fractional knapsack, with keep/skip preferences held fixed. */
export function xpSkipPolicy(rows:XpTask[],p:Profile,master:Master):void{
 const active=rows.filter(r=>!r.blocked&&!r.reason),protectedRow=(r:XpTask)=>['keep','protect'].includes(p.preferences[r.id]);
 const mandatory=(r:XpTask)=>!protectedRow(r)&&(['skip','avoid'].includes(p.preferences[r.id])||!!r.methodReason||r.xp===null);
 let rate=0;
 for(let iteration=0;iteration<60;iteration++){
  for(const r of active)r.skip=p.strategy==='none'?0:mandatory(r)?1:0;
  let budget=sum(active,r=>r.probability*((1-r.skip)*r.reward-r.skip*master.skipCost));
  const choices=active.filter(r=>!protectedRow(r)&&!mandatory(r)).map(r=>({r,gain:rate*(r.minutes-p.skipSeconds/60)-(r.xp??0),cost:r.probability*(r.reward+master.skipCost)})).filter(x=>x.gain>1e-10).sort((a,b)=>b.r.probability*b.gain/Math.max(1e-12,b.cost)-a.r.probability*a.gain/Math.max(1e-12,a.cost)||a.r.id.localeCompare(b.r.id));
  if(p.strategy!=='none')for(const {r,cost}of choices){r.skip=p.strategy==='funded'||cost===0?1:Math.min(1,Math.max(0,budget/cost));budget-=r.skip*cost;}
  const minutes=p.requestMinutes+sum(active,r=>r.probability*((r.skip<1?(1-r.skip)*r.minutes:0)+r.skip*p.skipSeconds/60));
  const next=minutes>0?sum(active,r=>r.probability*(1-r.skip)*(r.xp??0))/minutes:0;
  if(Math.abs(next-rate)<1e-9)break;rate=next;
 }
}
export function evaluateXp(master:Master,p:Profile,prepared:XpTask[],blocks:string[]):XpPlan{
 // Only probability, skip and block flags are candidate-specific. Nested
 // gear, variant and location details stay read-only during scoring.
 const rows=prepared.map(row=>({...row})),weights=new Map(rows.filter(r=>!r.reason&&!blocks.includes(r.id)).map(r=>[r.id,r.weight]));
 const total=[...weights.values()].reduce((a,b)=>a+b,0);
 for(const row of rows){row.blocked=blocks.includes(row.id);row.probability=!row.reason&&!row.blocked&&total?row.weight/total*(row.locationOutcomes?.[0]?.weight??1):0;}
 xpSkipPolicy(rows,p,master);
 const active=rows.filter(r=>r.probability>0),minutes=p.requestMinutes+sum(active,r=>r.probability*((r.skip<1?(1-r.skip)*r.minutes:0)+r.skip*p.skipSeconds/60)),kept=active.filter(r=>r.skip<1-1e-10);
 const earned=sum(active,r=>r.probability*(1-r.skip)*r.reward),spent=sum(active,r=>r.probability*r.skip*master.skipCost);
 const setupCost=blocks.filter(id=>!(p.blocks[master.group]||[]).includes(id)).length*master.blockCost;
 let reason=blocks.some(id=>['keep','protect'].includes(p.preferences[id]))?'A protected assignment cannot be blocked.':!total?'No eligible assignments remain.':kept.some(r=>r.methodReason||r.xp===null)?'A kept task needs a usable completion method and sourced Slayer XP.':p.strategy==='sustainable'&&spent>earned+1e-8?'Required skips exceed the sustainable point income.':!Number.isFinite(minutes)||minutes<=0?'No finite task cycle.':'';
 if(p.applySetup&&(p.points===null||p.points-setupCost<p.reserve))reason='Record enough points for the proposed blocks while preserving your reserve.';
 const hourly=(fn:(r:XpTask)=>number)=>!reason?sum(active,r=>r.probability*(1-r.skip)*fn(r))*60/minutes:null;
 return {master,rows,blocks,setupCost,slayerXpPerHour:hourly(r=>r.xp??0),killsPerHour:hourly(r=>r.meanKills),grossGpPerHour:kept.some(r=>r.gross===null)?null:hourly(r=>r.gross??0),netGpPerHour:kept.some(r=>r.net===null)?null:hourly(r=>r.net??0),pointsEarnedPerHour:!reason?earned*60/minutes:null,pointsSpentPerHour:!reason?spent*60/minutes:null,reason,quality:'Long-run full-task cycles; requests, skips, extensions, bracelets and travel included. Block search is bounded. Sustainable points use the steady-state reward cycle; current points/streaks are not a finite-session forecast. Loot is a partial dated estimate; net profit needs supply costs.'};
}
export function xpUnavailable(master:Master,p:Profile):string{
 const unsupported=master.id==='mortimer'&&p.mortimerTasks===null?'Enter completed Mortimer tasks to determine your unlocked modifiers.':p.cape?'Disable cape repeats for the stationary XP model.':!['none','sustainable','funded'].includes(p.strategy)?'XP hunts support complete-all, sustainable skips or an unlimited-funds benchmark; choose one of these strategies.':'';
 if(unsupported)return unsupported;
 const status=masterEligibility(master,p);if(status.failed.length)return status.failed.join('; ');
 const pointsUnknown=pointRewardUnknown(master,p);if(pointsUnknown.length&&!p.assumeUnknown&&!negativeUnknowns(p)&&p.strategy==='sustainable')return pointsUnknown.join('; ');
 return '';
}
export function optimiseXpMaster(data:Catalogue,master:Master,p:Profile,progress?:(fraction:number,current:string)=>void):XpPlan{
 const unsupported=xpUnavailable(master,p);
 const empty=():XpPlan=>({master,rows:[],blocks:[],setupCost:0,slayerXpPerHour:null,grossGpPerHour:null,netGpPerHour:null,killsPerHour:null,pointsEarnedPerHour:null,pointsSpentPerHour:null,reason:unsupported,quality:''});
 if(unsupported)return empty();
 const scenario={...p,goal:{...p.goal,targets:[]}};
 const base=prepareRows(data,master,scenario),prepared:XpTask[]=[];
 for(const [index,parent]of base.entries()){
  const outcomes=parent.locationOutcomes?.map(o=>({row:o.row,location:o.location,weight:o.weight}))||[{row:parent,location:undefined,weight:1}];
  for(const outcome of outcomes){
   progress?.(.75*index/base.length,parent.name+(outcome.location?' / '+outcome.location:''));
   const comparison=compareAssignment(data,scenario,parent.id,master.id,'auto',undefined,outcome.location);
   const selected=comparison.rows.filter(r=>r.available&&r.slayerXpPerHour!==null).sort((a,b)=>b.slayerXpPerHour!-a.slayerXpPerHour!||a.variantId.localeCompare(b.variantId))[0];
   const row=outcome.row,variant=selected?data.variants.find(v=>v.id===selected.variantId)!:row.variant;
   const rates=selected?creatureRates(p,variant.id,selected.kills*60/selected.minutes,selected.method.resolvedForm):null;
   prepared.push({...row,locationOutcomes:outcome.location?[{location:outcome.location,weight:outcome.weight,row:{...row,locationOutcomes:undefined}}]:undefined,weight:parent.weight,variant,method:selected?.method||row.method,minutes:selected?.minutes||row.minutes,meanKills:selected?.kills||row.meanKills,isTarget:false,targetFraction:0,
    methodReason:selected?'':comparison.rows.map(r=>r.name+': '+(r.reason||'Slayer XP is unreviewed')).join('; '),xp:selected&&rates?.xpPerKill!==null?selected.kills*(rates?.xpPerKill??0):null,gross:rates?.grossGpPerHour!==null&&rates?.grossGpPerHour!==undefined?rates.grossGpPerHour*selected!.minutes/60:null,net:rates?.netGpPerHour!==null&&rates?.netGpPerHour!==undefined?rates.netGpPerHour*selected!.minutes/60:null,yieldReason:selected?.reason||'No reviewed available variant'});
  }
 }
 if(master.id==='mortimer')return mortimerXp(master,p,prepared,progress);
 const slots=blockSlots(master,p).slots,candidates=[...new Set(prepared.filter(r=>!r.reason&&!['keep','protect'].includes(p.preferences[r.id])).map(r=>r.id))];
 const fixed=p.proposed[master.group];
 if(fixed){const result=evaluateXp(master,p,prepared,fixed);if(fixed.length>slots)result.reason='Proposed blocks exceed confirmed block slots.';return result;}
 let best=evaluateXp(master,p,prepared,[]),evaluations=1;
 const score=(plan:XpPlan)=>plan.reason?-Infinity:plan.slayerXpPerHour??-Infinity;
 const seeds=[(p.blocks[master.group]||[]).filter(id=>candidates.includes(id))];
 const slow=[...candidates].sort((a,b)=>{const mean=(id:string)=>{const rows=prepared.filter(r=>r.id===id);return rows.reduce((s,r)=>s+(r.xp??0),0)/Math.max(1e-9,rows.reduce((s,r)=>s+r.minutes,0));};return mean(a)-mean(b);});
 for(let n=1;n<=Math.min(slots,slow.length);n++)seeds.push(slow.slice(0,n));
 for(const seed of seeds){const plan=evaluateXp(master,p,prepared,seed);evaluations++;if(score(plan)>score(best))best=plan;}
 let improved=true;
 while(improved&&evaluations<180){
  improved=false;const current=best.blocks,neighbours=[...current.map(id=>current.filter(x=>x!==id)),...(current.length<slots?candidates.filter(id=>!current.includes(id)).map(id=>[...current,id]):[]),...current.flatMap(id=>candidates.filter(x=>!current.includes(x)).map(x=>current.map(v=>v===id?x:v)))];
  for(const blocks of neighbours){if(evaluations>=180)break;const plan=evaluateXp(master,p,prepared,blocks);evaluations++;if(score(plan)>score(best)+1e-8){best=plan;improved=true;}}
  progress?.(.75+.24*evaluations/180,'XP blocks and sustainable skip policy / '+evaluations);
 }
 best.quality+=' '+evaluations+' block evaluations. '+(p.strategy==='funded'?'Unlimited-funds benchmark; ignores your finite point balance.':'');return best;
}

/** Loot/cost edits are arithmetic only; keep gear searches and XP policies intact. */
export function repriceXpPlan(p:Profile,plan:XpPlan):XpPlan{
 const rows=plan.rows.map(row=>{if(!Number.isFinite(row.minutes)||row.minutes<=0)return {...row,gross:null,net:null};const rates=creatureRates(p,row.variant.id,row.meanKills*60/row.minutes);return {...row,gross:rates.grossGpPerHour===null?null:rates.grossGpPerHour*row.minutes/60,net:rates.netGpPerHour===null?null:rates.netGpPerHour*row.minutes/60};});
 const active=rows.filter(r=>r.probability>0),kept=active.filter(r=>r.skip<1-1e-10),minutes=p.requestMinutes+(plan.mortimer?.skipChance??0)*p.skipSeconds/60+sum(active,r=>r.probability*((r.skip<1?(1-r.skip)*r.minutes:0)+r.skip*p.skipSeconds/60));
 const hourly=(key:'gross'|'net')=>plan.reason||kept.some(r=>r[key]===null)?null:sum(active,r=>r.skip<1?r.probability*(1-r.skip)*(r[key]??0):0)*60/minutes;
 return {...plan,rows,grossGpPerHour:hourly('gross'),netGpPerHour:hourly('net')};
}
