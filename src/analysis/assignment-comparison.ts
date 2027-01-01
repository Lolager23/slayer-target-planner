import type {Catalogue,Profile,Method} from '../domain/types';
import type {Family} from '../guide/types';
import type {CombatResult} from '../combat/types';
import {GUIDE,defaultGuideState,rankLocations} from '../guide/model';
import {bestOwnedGear} from '../combat/optimise';
import {wildernessChoice} from '../combat/wilderness';
import {cannonEffect} from '../combat/cannon';
import {timingSetup,withCalculatedTiming} from '../combat/timing';
import {configuredMethod} from '../combat/priority';
import {variantEligibility,check} from '../rules/eligibility';
import {konarVariantAvailableAt,sameKonarLocation,konarPool} from '../rules/konar-locations';
import {taskTiming} from './timing';
import {creatureRates} from './creature-rewards';
export interface AssignmentComparisonRow extends ReturnType<typeof creatureRates> {cannonCost?:number;variantId:string;name:string;available:boolean;reason:string;location:string;style:string;gear?:CombatResult;method:Method;minutes:number;kills:number;timingSource:string;wilderness?:boolean}
export interface AssignmentComparison {assignmentId:string;masterId:string;style:string;rows:AssignmentComparisonRow[]}
export function compareAssignment(data:Catalogue,p:Profile,assignmentId:string,masterId?:string,style='auto',progress?:(done:number,total:number,current:string)=>void,forcedLocation?:string):AssignmentComparison{
 const assignment=data.assignments.find(a=>a.id===assignmentId);if(!assignment)throw Error('Choose a Slayer assignment.');
 const master=data.masters.find(m=>m.id===masterId&&m.tasks.some(t=>t.id===assignmentId))||data.masters.find(m=>m.tasks.some(t=>t.id===assignmentId));
 if(!master)throw Error('No master offers this assignment.');
 const entry=master.tasks.find(t=>t.id===assignmentId)!;
 const rows=assignment.variantIds.map((variantId,index):AssignmentComparisonRow=>{
  const input=comparisonInput(data,p,assignmentId,master,variantId,style,forcedLocation);
  const {variant,setup,status,wild}=input;
  const location=setup.location;
  let {method,reason}=input;
  progress?.(index,assignment.variantIds.length,variant.name);
  let gear:CombatResult|undefined;
  if(!reason&&setup.record){
   gear=bestOwnedGear(p,setup.record,setup.form,setup.state,location,setup.priority);
   method=withCalculatedTiming(p,variant,method,wild);
  }
  const timing=taskTiming(entry,variant,method),kph=!reason&&Number.isFinite(timing.minutes)&&timing.minutes>0?timing.kills*60/timing.minutes:null;
  if(kph===null&&!reason)reason='No finite timing; set a measured method or usable gear.';
  const cannonCost=cannonEffect(method,location)?.cost??0;
  const rates=creatureRates(p,variantId,kph,method.resolvedForm,true,cannonCost);
  return {...rates,cannonCost,wilderness:location?.wilderness,variantId,name:variant.name,available:!reason,reason:reason||(!method.calculated?(method.combatNote||'Configured timing; calculated gear is not used for this rate.'):'')+(status.unknown.length?' Unconfirmed: '+status.unknown.join('; '):'')+(check(entry.requirements,p).failed.length?' Assignment unlocks/requirements needed: '+check(entry.requirements,p).failed.join('; '):''),location:location?.name||method.location,style:gear?.family||method.combatStyle||'auto',gear,method,minutes:timing.minutes,kills:timing.kills,timingSource:method.calculated?'Calculated gear':method.timing==='kills-hour'?'Measured kills/hour':method.timing==='task-minutes'?'Measured task duration':'Manual/default DPS'};
 });
 progress?.(rows.length,rows.length,'Variant comparison ready');return {assignmentId,masterId:master.id,style,rows};
}

export function comparisonInput(data:Catalogue,p:Profile,assignmentId:string,master:Catalogue['masters'][number],variantId:string,style='auto',forcedLocation?:string){
  const entry=master.tasks.find(t=>t.id===assignmentId)!;
  const variant=data.variants.find(v=>v.id===variantId)!,record=GUIDE.records[variantId];
  const status=variantEligibility(variant,p,master,assignmentId);let reason=status.failed.join('; ');
  let method=configuredMethod(data,p,assignmentId,variantId);
  if(style!=='auto')method={...method,combatStyle:style as Family};
  if(forcedLocation){if(!konarVariantAvailableAt(entry,variant,forcedLocation,p))reason='Not present at '+forcedLocation;method={...method,location:record?.locations.find(l=>sameKonarLocation(l.name,forcedLocation)||sameKonarLocation(l.page||'',forcedLocation))?.name||forcedLocation};}
  const wild=master.id==='krystilia'?wildernessChoice(p,variant,method.location):undefined;
  if(!reason&&record&&master.id==='konar'){
   const areas=konarPool(entry,p).locations.filter(name=>konarVariantAvailableAt(entry,variant,name,p));
   const state={...defaultGuideState(),variantId,assignmentId,location:method.location};
   const forms=[...record.forms].sort((a,b)=>Number(b.id===p.creatureForms?.[variantId])-Number(a.id===p.creatureForms?.[variantId])||Number(b.id===record.defaultForm)-Number(a.id===record.defaultForm));
   // An explicit location can belong to a non-default combat level. Never
   // substitute the nearest ranked room when that exact choice is illegal.
   const match=forms.flatMap(form=>rankLocations(record,form,state,p)).find(l=>l.available&&
    (!method.location||l.name===method.location)&&areas.some(name=>sameKonarLocation(l.name,name)||sameKonarLocation(l.page||'',name)));
   if(match)method={...method,location:match.name};
   else if(method.location)reason=method.location+' is not a legal assignment location for '+master.name+'.';
   else if(record.locations.length)reason='No accessible location for '+variant.name;
  }
  // Resolve the same form, pod and armour preference for gear, timing and the XP queue.
  const setup=timingSetup(p,variant,method,wild);
  if(!record)reason=reason||'No individual creature guide; aggregate encounters need a measured method.';
  if(!setup.record)reason=reason||wild?.reason||setup.combatNote;
  if(record?.locations.length&&!setup.location?.available)reason=reason||'No accessible location for '+variant.name;
  return {variant,setup,status,wild,method,reason};
}
