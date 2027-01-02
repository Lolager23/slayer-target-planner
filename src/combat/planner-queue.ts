import {parallelSearch} from './parallel-search';
import type {CombatResult} from './types';
import type {Catalogue,Master,Profile,Method,Variant} from '../domain/types';
import type {GuideRecord,GuideForm,GuideState,LocationPlan} from '../guide/types';
import {KONAR_AUDIT} from '../rules/konar-locations';
import {taskSelection} from '../analysis/planner';
import {konarSelections} from '../analysis/konar-outcomes';
import {comparisonInput} from '../analysis/assignment-comparison';
import {xpUnavailable} from '../analysis/xp-hunts';
import {combatCacheIdentity} from './cache';
import {bestOwnedGear,hasOwnedGear,ownedCacheKey} from './optimise';
import {configuredTimingReason,timingSetup} from './timing';
import {prioritisedTasks} from './priority';
import type {WildernessChoice} from './wilderness';

export interface Setup {
 record:GuideRecord; form:GuideForm; state:GuideState; location?:LocationPlan; priority:'tank'|'prayer';
}
export interface CombatCounts {elapsedMs?:number;slowest?:{id:string;ms:number}[];remaining:number;computed:number;cached:number;shared:number}
export function combatSummary(counts:CombatCounts):string{
 return 'DPS: '+counts.remaining+' remaining, '+counts.computed+' calculated, '+counts.cached+' reused from cache, '+counts.shared+' duplicates avoided';
}

/** Enumerate actual methods before computing any master-specific durations.
 * A cached setup counts once. Further references to the same key count as shared. */
export function preparePlannerCombat(data:Catalogue,profile:Profile,masters:Master[],xp:boolean,
 report:(counts:CombatCounts,current:string)=>void,priorityKeys:ReadonlySet<string>,restoredPriority:ReadonlySet<string>,received:(key:string,result:CombatResult)=>void):CombatCounts|Promise<CombatCounts>{
 const p=xp?{...profile,goal:{...profile.goal,targets:[]}}:profile;
 const identity=combatCacheIdentity(p),seen=new Set([...priorityKeys,...restoredPriority]),pending:Setup[]=[];
 const started=Date.now();
 const counts:CombatCounts={remaining:0,computed:priorityKeys.size,cached:restoredPriority.size,shared:0};
 function add(setup:Setup){
  const {record,form,state,location,priority}=setup;
  const key=ownedCacheKey(p,record,form,state,location,priority);
  if(seen.has(key)){counts.shared++;return;}
  seen.add(key);
  if(hasOwnedGear(identity,key))counts.cached++;
  else pending.push(setup);
 }
 function timing(v:Variant,method:Method,wild?:WildernessChoice){
  if(configuredTimingReason(p,method))return;
  const setup=timingSetup(p,v,method,wild);
  if(setup.record)add(setup);
 }
 for(const master of masters){
  if(xp&&xpUnavailable(master,p))continue;
  for(const entry of prioritisedTasks(master,p)){
   const {a,v,method,wild}=taskSelection(data,master,p,entry);
   timing(v,method,wild);
   const outcomes=master.id==='konar'&&KONAR_AUDIT[entry.id]?.mode==='uniform'
    ?konarSelections(data,master,p,{id:entry.id,entry}).choicesByLocation:[];
   for(const outcome of outcomes)if(outcome.variant)timing(outcome.variant,outcome.method);
   if(!xp)continue;
   for(const area of outcomes.length?outcomes.map(o=>o.location):[undefined])for(const variantId of a.variantIds){
    const input=comparisonInput(data,p,entry.id,master,variantId,'auto',area);
    if(!input.reason&&input.setup.record)add(input.setup);
   }
  }
 }
 counts.remaining=pending.length;
 function done(setup:Setup,ms:number){
  counts.elapsedMs=Date.now()-started;
  counts.slowest=[...(counts.slowest||[]),{id:setup.record.id,ms}].sort((a,b)=>b.ms-a.ms).slice(0,5);
  counts.computed++;counts.remaining--;
 }
 const describe=({record,location}:Setup)=>record.name+(location?' / '+location.name:'');
 function local(setup:Setup){
  const {record,form,state,location,priority}=setup;
  report({...counts},describe(setup));
  const before=Date.now();
  bestOwnedGear(p,record,form,state,location,priority);
  done(setup,Date.now()-before);
 }
 const finish=()=>{report({...counts},'Combat ready');return counts;};
 const parallel=parallelSearch(p,identity,pending,local,(key,result,setup,ms)=>{
  received(key,result);done(setup,ms);report({...counts},describe(setup));
 });
 if(parallel)return parallel.then(finish);
 pending.forEach(local);
 return finish();
}
