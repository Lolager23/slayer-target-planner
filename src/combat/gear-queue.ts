import type {GearComparisonRow,prepareGearComparison} from './comparisons';

/** Let the dedicated worker receive search changes between weapon rebuilds.
 * Keep every completed row, then rank the complete set exactly once. */
export async function compareWeapons(job:ReturnType<typeof prepareGearComparison>,priority:()=>number[],
 ready:(rows:GearComparisonRow[],done:number,total:number,name:string)=>void,
 yieldToSearch=()=>new Promise<void>(resolve=>setTimeout(resolve,0))){
 const pending=new Map(job.items.map(item=>[item.id,item])),rows:GearComparisonRow[]=[];
 const total=pending.size;
 while(pending.size){
  const next=priority().find(id=>pending.has(id))??pending.keys().next().value!;
  const item=pending.get(next)!;
  const measured=job.measure(item);
  rows.push(...measured);pending.delete(next);
  ready(measured,total-pending.size,total,item.name);
  if(pending.size)await yieldToSearch();
 }
 return job.finish(rows);
}
