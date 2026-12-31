import type {Catalogue,Profile,Master,Method} from '../domain/types';
import type {GuideState,Family} from '../guide/types';
import type {CombatResult,EquipmentSlot,Loadout} from './types';
import {compareOwnedSlot} from './comparisons';
import {configuredMethod} from './priority';
import {creatureSpellChoices} from './calculate';
import {GUIDE} from '../guide/model';
import {equipmentItem} from './equipment';

export interface GearSelection {family:Family;slot:EquipmentSlot;id:number;ammoId?:number}
const timingFields=['combatStyle','combatDefence','stackSize','timing','manualCombat','useSelectedGear'] as const;
export interface GearUndo {
 profileId:string;variantId:string;family:Family;previousStyle:string;
 before?:Loadout;after:Loadout;
 methods:{key:string;before?:Method;after:Method;inherited:Method}[];
}

/** Only the affected style and assignment methods belong to this edit. */
export function gearUndoRecord(data:Catalogue,before:Profile,after:Profile,variantId:string,family:Family):GearUndo{
 const assignments=data.variants.find(v=>v.id===variantId)!.assignmentIds;
 const methods=assignments.map(assignment=>{
  const key=assignment+'::'+variantId;
  return {key,before:before.methods[key],after:after.methods[key],inherited:configuredMethod(data,before,assignment,variantId)};
 });
 const active=assignments.findIndex(id=>before.goal.targets.some(t=>t.assignmentId===id&&t.variantId===variantId));
 const previousStyle=methods[Math.max(0,active)].inherited.combatStyle||before.combat?.style||'auto';
 return structuredClone({profileId:before.id,variantId,family,previousStyle,methods,
  before:before.gearOverrides?.[variantId]?.[family],after:after.gearOverrides![variantId][family]!});
}
export function canUndoGear(p:Profile,undo:GearUndo):boolean{
 const current=p.gearOverrides?.[undo.variantId]?.[undo.family];
 return p.id===undo.profileId&&!!current&&Object.keys(current).length===Object.keys(undo.after).length&&
  Object.entries(undo.after).every(([slot,id])=>current[slot as EquipmentSlot]===id)&&
  undo.methods.every(({key,after})=>p.methods[key]&&timingFields.every(field=>p.methods[key][field]===after[field]));
}
export function undoGearSelection(p:Profile,undo:GearUndo):void{
 if(!canUndoGear(p,undo))throw Error('The saved gear or combat method has changed. Review the current setup.');
 if(undo.before)p.gearOverrides![undo.variantId][undo.family]={...undo.before};
 else resetCreatureGear(p,undo.variantId,undo.family);
 for(const {key,before,after,inherited} of undo.methods){
  const method=p.methods[key];
  // Remove newly created overrides entirely unless the player has since edited them.
  const changed=(Object.keys(method) as (keyof Method)[]).some(field=>method[field]!==after[field]);
  if(!before&&!changed){delete p.methods[key];continue;}
  const previous=before??inherited;
  for(const field of timingFields){
   if(previous[field]===undefined)delete method[field];
   else Object.assign(method,{[field]:previous[field]});
  }
 }
}

/** Accept a validated one-slot swap, never DPS figures supplied by the UI. */
export function selectCreatureGear(data:Catalogue,p:Profile,state:GuideState,result:CombatResult,choice:GearSelection):void{
 if(result.source!=='bank'||result.family!==choice.family||!result.supported&&!(result.ammunitionMinimum&&(choice.slot==='ammo'||choice.slot==='weapon'))&&result.missingEquipment!==choice.slot&&!(result.missingEquipment&&choice.slot==='weapon'))throw Error('Choose an available character gear setup first.');
 const comparison=compareOwnedSlot(p,state,result,choice.slot,{itemId:choice.id});
 const row=[...comparison.rows,...(comparison.outclassed||[])].find(row=>row.id===choice.id&&row.ammoId===choice.ammoId);
 if(!row||row.dps===null&&!row.pendingEquipment||!row.owned&&!p.assumeAllGear)throw Error('This item cannot be used in the current setup. Review its levels and ammunition.');
 p.gearOverrides??={};p.gearOverrides[state.variantId]??={};
 const pins=p.gearOverrides[state.variantId][choice.family]??={};pins[choice.slot]=choice.id;
 if(choice.slot==='weapon'){
  if(choice.ammoId)pins.ammo=choice.ammoId;else delete pins.ammo;
  if(equipmentItem(choice.id)?.isTwoHanded)delete pins.shield;
 }
 // Selecting gear also selects this style for each assignment of this creature.
 // This action opts only these methods into calculated timing; retain rate fields
 // so measured/manual values can still be restored in Combat methods.
 useCreatureTiming(data,p,state,choice.family,result.armourPriority);
}

/** Include filler dependencies: changing a Turael task can change other masters. */
export function gearAffectedMasters(data:Catalogue,p:Profile,variantId:string):Master[]{
 const assignments=new Set(data.variants.find(v=>v.id===variantId)?.assignmentIds||[]);
 const direct=(master:Master)=>master.tasks.some(task=>assignments.has(task.id));
 const fillerId=p.strategy==='boost-mazchna'?'mazchna':p.strategy==='boost-turael'||p.strategy==='reset-turael'?'turael':undefined;
 const fillerChanged=!!fillerId&&data.masters.some(master=>master.id===fillerId&&direct(master));
 return data.masters.filter(master=>direct(master)||fillerChanged&&(p.strategy==='reset-turael'||master.streakGroup==='normal'));
}

export function resetCreatureGear(p:Profile,variantId:string,family:Family):void{
 delete p.gearOverrides?.[variantId]?.[family];
 if(p.gearOverrides?.[variantId]&&!Object.keys(p.gearOverrides[variantId]).length)delete p.gearOverrides[variantId];
}

/** A spell is a creature-specific magic choice, independent of gear slot pins. */
export function selectCreatureSpell(data:Catalogue,p:Profile,state:GuideState,spell:string,priority?:'tank'|'prayer'):void{
 const record=GUIDE.records[state.variantId];
 if(!record||spell&&!creatureSpellChoices(p,record).includes(spell))throw Error('Choose an available spell for this creature, Magic level and spellbook.');
 p.spellOverrides??={};
 if(spell)p.spellOverrides[state.variantId]=spell;else delete p.spellOverrides[state.variantId];
 useCreatureTiming(data,p,state,'magic',priority);
}
function useCreatureTiming(data:Catalogue,p:Profile,state:GuideState,family:Family,priority?:'tank'|'prayer'):void{
 const variant=data.variants.find(v=>v.id===state.variantId)!;
 for(const assignment of variant.assignmentIds){
  const method=configuredMethod(data,p,assignment,variant.id);
  p.methods[assignment+'::'+variant.id]={...method,combatStyle:family,combatDefence:priority,stackSize:state.stackSize??method.stackSize,...(method.timing==='dps'&&!method.manualCombat?{useSelectedGear:true}:{})};
 }
}
