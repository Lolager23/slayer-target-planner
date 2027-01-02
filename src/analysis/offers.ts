import type {Row} from '../domain/types';
export function selectionProbabilities(rows:Row[],n:number,target=true):void{
  rows.forEach(r=>r.probability=0);n=Math.min(n,rows.length);const weight=rows.reduce((s,r)=>s+r.weight,0);if(!weight||!n)return;
  if(n===1){rows.forEach(r=>r.probability=r.weight/weight);return;}
  // Carry the best offer through each ordered draw. Preserve both the
  // without-replacement probabilities and the order of floating-point sums.
  const better=(a:Row,b:Row)=>{
    if(target){
      const left=a.isTarget&&a.targetFraction>0,right=b.isTarget&&b.targetFraction>0;
      if(left!==right)return left?a:b;
    }
    return a.minutes<b.minutes||a.minutes===b.minutes&&a.id.localeCompare(b.id)<0?a:b;
  };
  if(n===2||n===3){
    for(const a of rows){
      const first=a.weight/weight,remaining=weight-a.weight;
      for(const b of rows)if(b!==a){
        const second=first*b.weight/remaining,best=better(a,b);
        if(n===2){best.probability+=second;continue;}
        const last=remaining-b.weight;
        for(const c of rows)if(c!==a&&c!==b)better(best,c).probability+=second*c.weight/last;
      }
    }
    return;
  }
  function recurse(picked:Row[],remaining:number,p:number):void{
    if(picked.length===n){
      const candidates=target?picked.filter(r=>r.isTarget&&r.targetFraction>0):[];
      const chosen=(candidates.length?candidates:picked).reduce((a,b)=>a.minutes<b.minutes?a:a.minutes===b.minutes&&a.id.localeCompare(b.id)<0?a:b);
      chosen.probability+=p;return;
    }
    for(const row of rows)if(!picked.includes(row))recurse([...picked,row],remaining-row.weight,p*row.weight/remaining);
  }
  recurse([],weight,1);
}
export function sampleOffer(rows:Row[],n:number,rng:()=>number):Row[]{
  const remaining=[...rows],chosen=[];for(let i=0;i<Math.min(n,rows.length);i++){
    let roll=rng()*remaining.reduce((s,r)=>s+r.weight,0),index=remaining.length-1;
    for(let j=0;j<remaining.length;j++){roll-=remaining[j].weight;if(roll<0){index=j;break;}}
    chosen.push(remaining.splice(index,1)[0]);
  }return chosen;
}
