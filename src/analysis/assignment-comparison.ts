import type {Catalogue,Profile,Method} from '../domain/types';
import type {Family,GuideState} from '../guide/types';
import type {CombatResult} from '../combat/types';
import {GUIDE,defaultGuideState,guideForm,selectedLocation,fightPlan,rankLocations} from '../guide/model';
import {encounter} from '../guide/encounters';
import {bestOwnedGear} from '../combat/optimise';
import {withCalculatedTiming} from '../combat/timing';
import {configuredMethod} from '../combat/priority';
import {variantEligibility,check} from '../rules/eligibility';
import {konarVariantAvailableAt,sameKonarLocation,konarPool} from '../rules/konar-locations';
import {taskTiming} from './timing';
import {creatureRates,requiresFullEncounter} from './creature-rewards';
export interface AssignmentComparisonRow extends ReturnType<typeof creatureRates> {variantId:string;name:string;available:boolean;reason:string;location:string;style:string;gear?:CombatResult;method:Method;minutes:number;kills:number;timingSource:string;wilderness?:boolean}
export interface AssignmentComparison {assignmentId:string;masterId:string;style:string;rows:AssignmentComparisonRow[]}
export function measuredEncounter(p:Profile,aid:string,vid:string):boolean{
 const record=GUIDE.records[vid];if(!record||!encounter(record).boss&&!encounter(record).hybrid&&!requiresFullEncounter(vid))return true;
 const saved=p.methods[aid+'::'+vid]||(p.methods[aid]?.variantId===vid?p.methods[aid]:undefined);
 return !!saved&&['kills-hour','task-minutes'].includes(saved.timing)&&saved.rate>0;
}
export function compareAssignment(data:Catalogue,p:Profile,assignmentId:string,masterId?:string,style='auto',progress?:(done:number,total:number,current:string)=>void,forcedLocation?:string):AssignmentComparison{
 const assignment=data.assignments.find(a=>a.id===assignmentId);if(!assignment)throw Error('Choose a Slayer assignment.');
 const master=data.masters.find(m=>m.id===masterId&&m.tasks.some(t=>t.id===assignmentId))||data.masters.find(m=>m.tasks.some(t=>t.id===assignmentId));
 if(!master)throw Error('No master offers this assignment.');
 const entry=master.tasks.find(t=>t.id===assignmentId)!;
 const rows=assignment.variantIds.map((variantId,index):AssignmentComparisonRow=>{
  const variant=data.variants.find(v=>v.id===variantId)!,record=GUIDE.records[variantId];
  progress?.(index,assignment.variantIds.length,variant.name);
  const status=variantEligibility(variant,p,master,assignmentId);let reason=master.id==='mortimer'?'Mortimer modifier-aware XP/time is not modelled in this comparison; select another master.':status.failed.join('; ');
  let method=configuredMethod(data,p,assignmentId,variantId);
  if(style!=='auto')method={...method,combatStyle:style as Family};
  if(forcedLocation){if(!konarVariantAvailableAt(entry,variant,forcedLocation,p))reason='Not present at '+forcedLocation;method={...method,location:record?.locations.find(l=>sameKonarLocation(l.name,forcedLocation)||sameKonarLocation(l.page||'',forcedLocation))?.name||forcedLocation};}
  const state:GuideState={...defaultGuideState(),variantId,assignmentId,formId:record?.defaultForm??'base',location:method.location,stackSize:method.stackSize,approach:method.combatStyle&&method.combatStyle!=='auto'?(method.combatStyle+'-'+(method.combatDefence||'tank')) as GuideState['approach']:'auto'};
  const form=record&&guideForm(record,state);
  let location=record&&form?selectedLocation(record,form,state,p):undefined;
  if(record&&form&&(master.id==='krystilia'||master.id==='konar')){
   const legal=rankLocations(record,form,state,p).filter(l=>l.available&&(master.id==='krystilia'?l.wilderness:konarPool(entry,p).locations.some(name=>konarVariantAvailableAt(entry,variant,name,p)&&(sameKonarLocation(l.name,name)||sameKonarLocation(l.page||'',name)))));
   if(method.location&&!legal.some(l=>l.name===location?.name))reason=reason||'The saved location is not a legal assignment location for '+master.name+'.';
   location=method.location?legal.find(l=>l.name===location?.name):legal[0];
   if(location){method={...method,location:location.name};state.location=location.name;}
  }
  if(!record)reason=reason||'No individual creature guide; aggregate encounters need a measured method.';
  if(record?.locations.length&&!location?.available)reason=reason||'No accessible location for '+variant.name;
  let gear:CombatResult|undefined;
  if(!reason&&record&&form){gear=bestOwnedGear(p,record,form,state,location,method.combatDefence??fightPlan(record,form,state,location).defence);method=withCalculatedTiming(p,variant,method);}
  if(!measuredEncounter(p,assignmentId,variantId))reason=reason||'Enter measured full-encounter kills/hour or full-task minutes for this boss/phase/reanimation method in Combat methods.';
  const timing=taskTiming(entry,variant,method),kph=!reason&&Number.isFinite(timing.minutes)&&timing.minutes>0?timing.kills*60/timing.minutes:null;
  if(kph===null&&!reason)reason='No finite timing; set a measured method or usable gear.';
  const rates=creatureRates(p,variantId,kph);
  return {...rates,wilderness:location?.wilderness,variantId,name:variant.name,available:!reason,reason:reason||(!method.calculated?(method.combatNote||'Configured timing; calculated gear is not used for this rate.'):'')+(status.unknown.length?' Unconfirmed: '+status.unknown.join('; '):'')+(check(entry.requirements,p).failed.length?' Assignment unlocks/requirements needed: '+check(entry.requirements,p).failed.join('; '):''),location:location?.name||method.location,style:gear?.family||method.combatStyle||'auto',gear,method,minutes:timing.minutes,kills:timing.kills,timingSource:method.calculated?'Calculated gear':method.timing==='kills-hour'?'Measured kills/hour':method.timing==='task-minutes'?'Measured task duration':'Manual/default DPS'};
 });
 progress?.(rows.length,rows.length,'Variant comparison ready');return {assignmentId,masterId:master.id,style,rows};
}
