import type {Master,Profile} from '../domain/types';
import {skipUtility,utility,type Group,type Outcome,type Prices} from './mortimer-offers';

// For each set of distinct assignments, sum the probabilities of the possible
// draw orders. Equal-weight assignments share coefficients, never identities.
function coefficients(weights:number[],total:number,n:number){
 const pair=(a:number,b:number)=>a/total*b/(total-a);
 const triple=(a:number,b:number,c:number)=>(pair(a,b)+pair(b,a))*c/(total-a-b);
 return weights.map(a=>weights.map(b=>n===1?[a/total]:n===2?[pair(a,b)+pair(b,a)]:weights.map(c=>
  total>a+b&&total>a+c&&total>b+c?triple(a,b,c)+triple(a,c,b)+triple(b,c,a):0)));
}

class LowerMass {
 sums:number[];squares:number[];byTask:number[]=[];
 constructor(size:number){this.sums=Array(size).fill(0);this.squares=Array(size).fill(0);}
 add(o:Outcome,bucket:number){
  const old=this.byTask[o.index]||0;
  this.byTask[o.index]=old+o.mass;
  this.sums[bucket]+=o.mass;this.squares[bucket]+=o.mass*(2*old+o.mass);
 }
 // Only lower-ranked outcomes of OTHER tasks can occur alongside this winner.
 // For two alternatives, subtract the diagonal so a task cannot appear twice.
 win(o:Outcome,bucket:number,n:number,coeff:number[][]):number{
  if(n===1)return o.mass*coeff[0][0];
  const own=this.byTask[o.index]||0;
  let sum=0;
  for(let j=0;j<this.sums.length;j++){
   const x=this.sums[j]-(j===bucket?own:0);
   if(n===2){sum+=x*coeff[j][0];continue;}
   const diag=this.squares[j]-(j===bucket?own*own:0);
   sum+=Math.max(0,x*x-diag)*.5*coeff[j][j];
   for(let k=j+1;k<this.sums.length;k++)sum+=x*(this.sums[k]-(k===bucket?own:0))*coeff[j][k];
  }
  return sum*o.mass;
 }
}

export interface Totals {minutes:number;xp:number;net:number;skips:number;invalid:boolean}
export type Accept=(o:Outcome,probability:number)=>void;
export function offerDistribution(groups:Group[],count:number,p:Profile,master:Master){
 const n=Math.min(count,groups.length),weights=[...new Set(groups.map(g=>g.weight))];
 const coeff=coefficients(weights,groups.reduce((s,g)=>s+g.weight,0),n),bucket:number[]=[];
 for(const g of groups)bucket[g.index]=weights.indexOf(g.weight);
 const options=groups.flatMap(g=>g.outcomes),protectedOffer=options.some(o=>o.protected);
 return (prices:Prices,accept?:Accept):Totals=>{
  const skip=skipUtility(master,p,prices);
  for(const o of options)o.score=o.avoid?-Infinity:utility(o,prices);
  options.sort((a,b)=>a.score-b.score||b.index-a.index);
  const lower=new LowerMass(weights.length),unprotected=protectedOffer?new LowerMass(weights.length):lower;
  const result:Totals={minutes:p.requestMinutes,xp:0,net:0,skips:0,invalid:!n};
  for(const o of options){
   const b=bucket[o.index],prob=lower.win(o,b,n,coeff[b]);
   let paid=0;
   if(p.strategy!=='none'&&!o.protected&&o.score<skip){
    paid=protectedOffer?Math.min(prob,unprotected.win(o,b,n,coeff[b])):prob;
   }
   lower.add(o,b);
   if(protectedOffer&&!o.protected)unprotected.add(o,b);
   const kept=prob-paid;
   if(kept>1e-12&&o.minutes===0)result.invalid=true;
   result.skips+=paid;result.net+=kept*o.points-paid*master.skipCost;
   result.minutes+=kept*o.minutes+paid*p.skipSeconds/60;
   result.xp+=kept*o.xp;
   if(kept>0)accept?.(o,kept);
  }
  return result;
 };
}

type Distribution=ReturnType<typeof offerDistribution>;
interface Solution extends Prices {totals:Totals}
export interface Policy extends Prices {parts:{prices:Prices;weight:number}[];reason:string}

// For a fixed XP value of a point, solve the reward/time ratio. The sustainable
// optimum is either unconstrained or at the break-even point between policies.
function solveAt(evaluate:Distribution,pointValue:number,initial:number):Solution{
 let rate=initial;
 for(let i=0;i<40;i++){
  const totals=evaluate({rate,pointValue});
  if(totals.minutes<=0||totals.invalid)return {totals,rate,pointValue};
  const next=(totals.xp+pointValue*totals.net)/totals.minutes;
  if(Math.abs(rate-next)<1e-8)return {rate:next,pointValue,totals};
  rate=next;
 }
 return {rate,pointValue,totals:evaluate({rate,pointValue})};
}
export function optimisePolicy(evaluate:Distribution,sustainable:boolean):Policy{
 const base=solveAt(evaluate,0,0);
 const single=(s:Solution,reason=''):Policy=>({rate:s.rate,pointValue:s.pointValue,parts:[{prices:s,weight:1}],reason});
 if(base.totals.invalid)return single(base,'A required task has no usable timing or Slayer XP. Check the listed methods or block the task.');
 if(base.totals.minutes<=0)return single(base,'No finite task cycle.');
 if(!sustainable||base.totals.net>=0)return single(base);
 let low=base,high=solveAt(evaluate,1,base.rate);
 while(high.totals.net<0&&high.pointValue<1e10){low=high;high=solveAt(evaluate,high.pointValue*2,low.rate);}
 if(high.totals.net<0)return single(high,'Required skips exceed Mortimer point income. Review skip preferences or blocks.');
 for(let i=0;i<32;i++){
  const mid=solveAt(evaluate,(low.pointValue+high.pointValue)/2,(low.rate+high.rate)/2);
  if(mid.totals.net<0)low=mid;else high=mid;
 }
 const fraction=high.totals.net/(high.totals.net-low.totals.net);
 const mix=(k:'xp'|'minutes')=>low.totals[k]*fraction+high.totals[k]*(1-fraction);
 return {rate:mix('xp')/mix('minutes'),pointValue:high.pointValue,reason:'',
  parts:[{prices:low,weight:fraction},{prices:high,weight:1-fraction}]};
}
