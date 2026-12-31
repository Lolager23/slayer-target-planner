import type {CombatSettings} from './types';

type Swing={dps:number;hits:()=>{damage:number;probability:number}[]};
export function openingStacks(config:CombatSettings):number{
 if(config.soulMode==='fresh')return 0;
 const lost=config.soulMode==='gap'?Math.floor((config.soulGap??0)/30):0;
 return Math.max(0,(config.soulreaperStacks??5)-lost);
}

/** A miss still advances the stack. At five, solve the miss self-loop
 * before working backwards through the earlier swings. DPS includes overkill,
 * whereas seconds stop at the killing attack. */
export function soulFight(hp:number,seconds:number,first:number,swings:Swing[],full:boolean){
 if(!full){
  let remaining=hp,count=0;
  for(let i=first;i<5&&remaining>0;i++){
   const mean=swings[i].dps*seconds;
   count+=mean>0?Math.min(1,remaining/mean):1;remaining-=mean;
  }
  return {dps:hp/(count*seconds+Math.max(0,remaining)/swings[5].dps),ttk:0};
 }
 let time=new Float64Array(hp+1),damage=new Float64Array(hp+1);
 for(let s=5;s>=first;s--){
  const hits=swings[s].hits(),rest=s===5?time:new Float64Array(hp+1),total=s===5?damage:new Float64Array(hp+1);
  const progress=s===5?hits.reduce((n,h)=>n+(h.damage>0?h.probability:0),0):1;
  if(progress<=0)throw Error('Soulreaper cannot damage this target.');
  for(let h=1;h<=hp;h++){
   let t=seconds,d=swings[s].dps*seconds;
   for(const hit of hits){
    if(hit.damage>=h||s===5&&!hit.damage)continue;
    t+=hit.probability*time[h-hit.damage];d+=hit.probability*damage[h-hit.damage];
   }
   rest[h]=t/progress;total[h]=d/progress;
  }
  time=rest;damage=total;
 }
 return {dps:damage[hp]/time[hp],ttk:time[hp]};
}
