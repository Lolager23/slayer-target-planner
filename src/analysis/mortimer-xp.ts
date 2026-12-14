import type {Master,Profile} from '../domain/types';
import {choices} from '../rules/points';
import {outcomes,type LivePolicy} from './mortimer-offers';
import {offerDistribution,optimisePolicy,type Policy} from './mortimer-policy';
import type {XpTask,XpPlan} from './xp-hunts';
import {creatureRates} from './creature-rewards';

function candidates(ids:string[],fixed?:string[]):string[][]{
 if(fixed)return [[...fixed]];
 const sets:string[][]=[[]];
 ids.forEach((id,i)=>{sets.push([id]);for(const other of ids.slice(i+1))sets.push([id,other]);});
 return sets;
}

export function mortimerXp(master:Master,p:Profile,prepared:XpTask[],progress?:(fraction:number,current:string)=>void):XpPlan{
 const groups=prepared.flatMap((r,i)=>r.reason?[]:[outcomes(r,i,p)]);
 const recorded=p.blocks[master.group]||[],count=choices(p),sustainable=p.strategy==='sustainable';
 const pool=(blocks:string[])=>groups.filter(g=>!blocks.includes(g.id));
 const livePool=pool(recorded),liveCount=Math.min(livePool.length,choices({...p,hypotheticalChoices:null}));
 const actual=optimisePolicy(offerDistribution(livePool,liveCount,p,master),sustainable);
 const live:LivePolicy={rate:actual.rate,pointValue:actual.pointValue,count:liveCount,reason:liveCount?actual.reason:'No eligible Mortimer tasks remain.'};
 const protectedId=(id:string)=>['keep','protect'].includes(p.preferences[id]);
 const sets=candidates(groups.map(g=>g.id).filter(id=>!protectedId(id)),p.proposed[master.group]);
 const cost=(blocks:string[])=>blocks.filter(id=>!recorded.includes(id)).length*master.blockCost;
 let best:Policy|undefined,blocks:string[]=[],reason='No eligible Mortimer assignments remain.';
 for(const [i,set] of sets.entries()){
  if(i%25===0)progress?.(.75+.24*i/sets.length,'Mortimer block combinations '+(i+1)+' / '+sets.length);
  if(set.length>2){reason='Mortimer allows two blocks.';continue;}
  if(set.some(protectedId)){reason='A protected assignment cannot be blocked.';continue;}
  if(p.applySetup&&cost(set)>0&&(p.points===null||p.points-cost(set)<p.reserve)){
   if(sets.length===1)reason='The proposed blocks would exceed your spendable points.';continue;
  }
  const active=pool(set);
  if(!active.length)continue;
  const evaluate=offerDistribution(active,count,p,master);
  // At the incumbent rate and point value this is an upper bound on the
  // improvement of any sustainable policy, even before solving its budget.
  if(best){
   const trial=evaluate(best);
   if(trial.xp-best.rate*trial.minutes+best.pointValue*trial.net < -1e-7)continue;
  }
  const policy=optimisePolicy(evaluate,sustainable);
  if(policy.reason){reason=policy.reason;continue;}
  if(!best||policy.rate>best.rate+1e-8||Math.abs(policy.rate-best.rate)<1e-8&&cost(set)<cost(blocks)){
   best=policy;blocks=set;
  }
 }
 const rows=prepared.map(r=>({...r,blocked:blocks.includes(r.id),probability:0,skip:0}));
 const base={master,rows,blocks,setupCost:cost(blocks),mortimer:{count:Math.min(pool(blocks).length,count),skipChance:0,live}};
 if(!best)return {...base,reason,quality:'',slayerXpPerHour:null,killsPerHour:null,grossGpPerHour:null,netGpPerHour:null,pointsEarnedPerHour:null,pointsSpentPerHour:null};
 const evaluate=offerDistribution(pool(blocks),count,p,master);
 let minutes=0,skips=0;
 const sums=rows.map(()=>({xp:0,kills:0,minutes:0,points:0}));
 for(const {prices,weight} of best.parts){
  const totals=evaluate(prices,(o,prob)=>{
   const share=weight*prob,s=sums[o.index];
   rows[o.index].probability+=share;
   s.minutes+=o.minutes*share;s.kills+=o.kills*share;s.xp+=o.xp*share;s.points+=o.points*share;
  });
  minutes+=weight*totals.minutes;skips+=weight*totals.skips;
 }
 base.mortimer.skipChance=skips;
 // Probability here is the share of requests that end in this completion.
 // A paid reroll belongs to the entire offer, never to an arbitrary task.
 rows.forEach((row,i)=>{
  const s=sums[i],prob=row.probability;
  if(!prob)return;
  row.minutes=s.minutes/prob;row.meanKills=s.kills/prob;row.xp=s.xp/prob;row.reward=s.points/prob;
  const rates=creatureRates(p,row.variant.id,row.meanKills*60/row.minutes);
  row.gross=rates.grossGpPerHour===null?null:rates.grossGpPerHour*row.minutes/60;
  row.net=rates.netGpPerHour===null?null:rates.netGpPerHour*row.minutes/60;
 });
 const hourly=(fn:(r:XpTask)=>number|null)=>{
  let total=0;
  for(const row of rows)if(row.probability>1e-12){const value=fn(row);if(value===null)return null;total+=row.probability*value;}
  return total*60/minutes;
 };
 return {...base,reason:'',slayerXpPerHour:hourly(r=>r.xp),killsPerHour:hourly(r=>r.meanKills),
  pointsEarnedPerHour:hourly(r=>r.reward),pointsSpentPerHour:skips*master.skipCost*60/minutes,
  grossGpPerHour:hourly(r=>r.gross),netGpPerHour:hourly(r=>r.net),
  quality:'Long-run rates at your current unlock tier. Each row shows its share of all requests and the average task when chosen. Variants use their base XP rate. Clue and superior loot bonuses are excluded.'};
}
