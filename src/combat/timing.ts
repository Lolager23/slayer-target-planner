import {cannonEffect,cannonTime} from './cannon';
import {bossOverhead} from './boss-time';
import type {Profile,Method,Variant} from '../domain/types';
import {GUIDE,defaultGuideState,formForRoom,guideForm,selectedLocation,rankLocations,fightPlan} from '../guide/model';
import {defaultCombat} from '../state/bank';
import {bestOwnedGear,cachedOwnedGear} from './optimise';
import {resolveAccess} from '../rules/access';
import type {WildernessChoice} from './wilderness';
let deferred=false;
/** Worker-local mode: never run a gear search while an interactive hunt is waiting. */
export function deferCombatTiming(value:boolean):void{deferred=value;}
export function configuredTimingReason(p:Profile,method:Method):string|undefined{
 if(!p.combat?.enabled&&!method.useSelectedGear)return 'Automatic combat timing is off for this character. Enable it in Combat settings to use calculated DPS.';
 if(method.timing==='kills-hour')return 'Measured kills per hour is selected; that measured rate takes priority over calculated DPS.';
 if(method.timing==='task-minutes')return 'Measured combat minutes per task is selected; that full-task rate takes priority over calculated DPS.';
 if(method.manualCombat)return 'This method is set to keep its manual DPS instead of automatic combat timing.';
}
export function timingSetup(p:Profile,v:Variant,method:Method,wild?:WildernessChoice){
 const config=p.combat??defaultCombat();
 const record=GUIDE.records[v.id];if(!record)return {combatNote:'No individual creature DPS mapping; using configured timing.'};
 const state={...defaultGuideState(),variantId:v.id,formId:p.creatureForms?.[v.id]||record.defaultForm,location:method.location,onTask:true,stackSize:method.stackSize,approach:(method.combatStyle||config.style||'auto')==='auto'?'auto':(method.combatStyle||config.style)+'-tank' as ReturnType<typeof defaultGuideState>['approach']};
 if(!wild&&!p.creatureForms?.[v.id]&&!state.location&&v.id==='dust-devil'&&resolveAccess('location:Catacombs of Kourend',p).value===1)state.location='Catacombs of Kourend';
 if(wild?.reason)return {combatNote:wild.reason+' Using configured timing.'};
 if(wild?.form&&wild.location){state.formId=wild.form.id;state.location=wild.location.name;}
 else if(state.location){
  const match=[...record.forms].sort((a,b)=>Number(b.id===state.formId)-Number(a.id===state.formId)).find(form=>rankLocations(record,form,state,p).some(location=>location.name===state.location));
  if(!match)return {combatNote:'Selected location does not match a supported creature form; using configured timing.'};
  state.formId=formForRoom(record,match,state.location).id;
 }
 const form=wild?.form??guideForm(record,state),location=wild?.location??selectedLocation(record,form,state,p),recommended=fightPlan(record,form,{...state,approach:'auto'},location).defence;
 if(state.location&&location?.name!==state.location)return {combatNote:'Selected location is inaccessible; using configured timing.'};
 if(!location&&record.locations.length>0)return {combatNote:'No available location remains for this creature; review the character location pool.'};
 const priority=method.combatDefence??recommended;
 return {record,form,state,location,priority};
}
export function withCalculatedTiming(p:Profile,v:Variant,method:Method,wild?:WildernessChoice):Method{
 const {calculated,combatNote,resolvedForm,resolvedHp,...base}=method;method=base;
 const retained=configuredTimingReason(p,method);
 const config=p.combat??defaultCombat();
 const setup=timingSetup(p,v,method,wild);
 if(setup.form){
  const form=setup.form;
  // Additional Wilderness levels have no independent XP entry.
  if(setup.record.forms.some(f=>f.id===form.id))method.resolvedForm=form.id;
  if(form.hitpoints&&form.hitpoints>0&&(p.creatureForms?.[v.id]||wild?.form||method.location))method.resolvedHp=form.hitpoints;
 }
 if(retained)return {...method,combatNote:retained};
 if(!setup.record)return {...method,combatNote:setup.combatNote};
 const {record,form,state,location,priority}=setup;
 if(wild?.location)method={...method,location:wild.location.name};
 const result=deferred?cachedOwnedGear(p,record,form,state,location,priority):bestOwnedGear(p,record,form,state,location,priority);
 if(!result)return {...method,timing:'dps',dps:5,combatNote:'Provisional 5 DPS while owned-gear calculations run in the background. This row updates when its combat result is ready.'};
 if(!result.supported)return {...method,combatNote:result.reason+' Using configured timing.'};
 const overhead=bossOverhead(v.id,method);
 const cannon=cannonEffect(method,location)?.dps??0;
 const seconds=(s:number,count=1)=>cannonTime(s/(config.uptime/100),form.hitpoints??v.hp,count,cannon)+overhead;
 return {...method,calculated:{equipmentWarnings:result.equipmentWarnings,ttk:seconds(result.effectiveTtk??result.ttk),batchTtk:seconds(result.batchSeconds??result.ttk,result.targets||1),targets:result.targets||1,dps:(result.aggregateDps??result.dps)+cannon,weaponId:result.loadout.weapon||0},combatNote:(cannon?'Steel cannon adds an estimated '+cannon.toFixed(2)+' DPS. ':'')+(result.equipmentWarnings?.length?result.equipmentWarnings.join(' ')+' ':'')+'Owned-gear '+result.family+' DPS'+((result.targets||1)>1?' · '+result.targets+'-target stack estimate':'')+' at '+(location?.name||'default location')+(p.creatureForms?.[v.id]&&p.creatureForms[v.id]!==form.id?' (saved form unavailable here, using location match)':'')+(form.combat?' (level '+form.combat+(v.id==='zombie'?' estimate':'')+')':'')+' / '+(result.armourPriority==='prayer'?'prayer':'tank')+' armour fallback and expected hits-to-kill; '+config.uptime+'% attack uptime. '+(overhead?'Encounter estimate adds '+overhead.toFixed(1)+' s/kill beyond delay. Edit in Combat methods. ':'')+'Legacy creature DPS multipliers are not applied.'};
}
