import type {Profile,Plan,Row,Master} from '../domain/types';
import {locationActions} from './konar-outcomes';
import {offerMoments} from './offer-moments';
import {rowXp,creatureXp} from './creature-rewards';
import {measuredEncounter} from './assignment-comparison';
import {paidSkipFraction,shouldReset} from '../rules/task-policy';
export function completedXp(p:Profile,row:Row,kills:number,masterId:string):number|null{
 if(masterId==='mortimer'||!measuredEncounter(p,row.id,row.variant.id))return null;
 const xp=creatureXp(row.variant.id);return xp===null?null:xp*kills;
}
function xpMoment(rows:Row[],p:Profile,fallback:Map<Row,Row>,filter:(row:Row)=>boolean=()=>true):number|null{
 let total=0;
 for(const r of locationActions(rows).filter(r=>!r.reason&&!r.blocked)){
  const hit=r.isTarget?r.targetFraction:0,other=fallback.get(r)||r;
  for(const [row,fraction]of [[r,hit],[other,(1-hit)*(filter(other)?1-paidSkipFraction(other,p):0)]] as const){
   if(r.probability*fraction<=1e-12)continue;
   const xp=measuredEncounter(p,row.id,row.variant.id)?rowXp(row):null;if(xp===null)return null;
   total+=r.probability*fraction*xp;
  }
 }
 return total;
}
export function fullCycleXp(master:Master,rows:Row[],p:Profile,fallback:Map<Row,Row>,filler?:Plan):{slayerXpPerHour:number|null;slayerXpReason:string}{
 const unavailable=(reason:string)=>({slayerXpPerHour:null,slayerXpReason:reason});
 if(master.id==='mortimer'||p.cape)return unavailable('Modifier/cape XP rates need a dedicated model; no stationary XP estimate is shown.');
 const high=offerMoments(rows,p,fallback);let xp=xpMoment(rows,p,fallback),minutes=high.full;
 if(filler){
  const low=offerMoments(filler.rows,p,fallback),lowXp=xpMoment(filler.rows,p,fallback);
  if(p.strategy.startsWith('boost')){
   const hk=1-high.skip,lk=1-low.skip;if(hk<=0||lk<=0)return unavailable('The boosting cycle stalls.');
   minutes=high.full/hk+(p.milestone-1)*low.full/lk;xp=xp===null||lowXp===null?null:xp/hk+(p.milestone-1)*lowXp/lk;
  }else if(p.strategy==='reset-turael'){
   const action=(r:Row)=>fallback.get(r)||r,active=locationActions(rows).filter(r=>!r.reason&&!r.blocked);
   const resetRate=active.reduce((s,r)=>s+(shouldReset(master,action(r),p,filler.master)?r.probability*(1-(r.isTarget?r.targetFraction:0)):0),0);
   xp=xpMoment(rows,p,fallback,r=>!shouldReset(master,r,p,filler.master));xp=xp===null||lowXp===null?null:xp+resetRate*lowXp;
   minutes=p.requestMinutes+active.reduce((s,r)=>{const hit=r.isTarget?r.targetFraction:0,other=action(r),skip=paidSkipFraction(other,p);return s+r.probability*(hit*r.minutes+(1-hit)*(shouldReset(master,other,p,filler.master)?p.skipSeconds/60+low.full:skip*p.skipSeconds/60+(1-skip)*other.minutes));},0);
  }
 }
 if(xp===null){const missing=locationActions([...rows,...(filler?.rows||[])]).filter(r=>!r.reason&&!r.blocked&&paidSkipFraction(r,p)<1&&(creatureXp(r.variant.id)===null||!measuredEncounter(p,r.id,r.variant.id))).map(r=>r.variant.name+' at '+(r.method.location||'the configured location'));return unavailable('Sourced Slayer XP or measured full-encounter timing needed: '+[...new Set(missing)].slice(0,6).join('; '));}
 return Number.isFinite(minutes)&&minutes>0?{slayerXpPerHour:xp*60/minutes,slayerXpReason:'All completed target, intervening and applicable filler creatures over full task cycles; includes requests, skips and travel.'}:unavailable('No finite task cycle.');
}
