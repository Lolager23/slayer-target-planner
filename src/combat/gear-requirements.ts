import type {GuideRecord,LocationPlan} from '../guide/types';
import type {EquipmentItem,EquipmentSlot,Loadout} from './types';
import {encounter} from '../guide/encounters';
import {equipmentItem,slotNames} from './equipment';

export type GearRequirements=Partial<Record<EquipmentSlot,(item:EquipmentItem)=>boolean>>;

/** Gate changes that replace a required item, not warnings inherited from other slots. */
export function overridesRequiredEquipment(record:GuideRecord,required:GearRequirements,slot:EquipmentSlot,item:EquipmentItem):boolean{
 return !!required[slot]&&!required[slot]!(item)||slot==='weapon'&&item.isTwoHanded&&!!required.shield&&record.id!=='lobstrosity';
}

/** Only explicit creature/style choices relax the automatic equipment rules. */
export function automaticRequirements(required:GearRequirements,pins:Loadout):GearRequirements{
 const automatic={...required};
 for(const slot of Object.keys(required) as EquipmentSlot[]){
  const item=equipmentItem(pins[slot]||0);
  if(item&&!required[slot]!(item))delete automatic[slot];
 }
 if(equipmentItem(pins.weapon||0)?.isTwoHanded)delete automatic.shield;
 return automatic;
}

export function requirementDescription(record:GuideRecord,slot:EquipmentSlot,location?:LocationPlan):string{
 const m=encounter(record);
 if(slot==='shield')return record.id==='lobstrosity'?'empty off-hand (underwater restriction)':m.shield?.join(' / ')||'shield protection';
 if(m.shayzien&&['head','body','legs','hands','feet'].includes(slot))return 'Shayzien '+({head:'helm',body:'body',legs:'greaves',hands:'gloves',feet:'boots'} as Record<string,string>)[slot]+' (5)'+(slot==='head'?' or an eligible Slayer helmet':'');
 if(slot==='head')return m.head||'head protection';
 if(slot==='feet')return location&&/karuulm/i.test(location.name)?'Boots of stone / Boots of brimstone / Granite boots':m.boots||'protective boots';
 if(slot==='neck')return m.neck||'neck protection';
 if(slot==='cape')return m.cape||'cape protection';
 return m.weapon?.join(' / ')||'creature-specific equipment';
}

/** Offensive estimates do not model the penalties for missing creature equipment. */
export function equipmentRequirementWarnings(record:GuideRecord,location:LocationPlan|undefined,required:GearRequirements,loadout:Loadout):string[]{
 const warnings:string[]=[];
 for(const slot of Object.keys(required) as EquipmentSlot[]){
  const item=equipmentItem(loadout[slot]||0);
  if(item?required[slot]!(item):slot==='shield'&&record.id==='lobstrosity')continue;
  warnings.push('Equipment warning — '+record.name+(location?' / '+location.name:'')+': '+(item?.name||'Empty '+slotNames[slot])+' does not provide the required '+slotNames[slot]+' ('+requirementDescription(record,slot,location)+'). DPS and kill time assume uninterrupted attacks; missing-equipment penalties and additional damage are not modelled. Reset this style’s gear choices to restore automatic equipment.');
 }
 return warnings;
}
