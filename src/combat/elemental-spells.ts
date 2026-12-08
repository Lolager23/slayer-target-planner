import type {CombatSettings,EquipmentItem} from './types';

export const ELEMENTAL_FRAGMENTS=[
 {key:'fragmentOfWind',name:'Fragment of whispering wind',element:'air',spells:'Wind'},
 {key:'fragmentOfWater',name:'Fragment of deep water',element:'water',spells:'Water'},
 {key:'fragmentOfEarth',name:'Fragment of living earth',element:'earth',spells:'Earth'},
 {key:'fragmentOfFire',name:'Fragment of burning fire',element:'fire',spells:'Fire'}
] as const;
export type ElementalFragmentKey=typeof ELEMENTAL_FRAGMENTS[number]['key'];
export function elementalFragmentDefaults(enabled=false):Record<ElementalFragmentKey,boolean>{
 return Object.fromEntries(ELEMENTAL_FRAGMENTS.map(fragment=>[fragment.key,enabled])) as Record<ElementalFragmentKey,boolean>;
}
/** Consumption is an account fact, independent of prayer mode and gear ownership. */
export function elementalFragmentBuffs(config:CombatSettings):Record<ElementalFragmentKey,boolean>{
 return Object.fromEntries(ELEMENTAL_FRAGMENTS.map(fragment=>[fragment.key,config[fragment.key]===true])) as Record<ElementalFragmentKey,boolean>;
}
export function isElementalAmulet(item:EquipmentItem):boolean{
 return /^(?:Elemental amulet|Amulet of (?:air|water|earth|fire))$/.test(item.name);
}
export function elementalSpellNotes(config:CombatSettings,element:string|null|undefined,neck:EquipmentItem|null|undefined):string[]{
 const fragment=ELEMENTAL_FRAGMENTS.find(f=>f.element===element);if(!fragment)return [];
 const notes:string[]=[];
 if(neck&&(neck.name==='Elemental amulet'||neck.name==='Amulet of '+element))notes.push(neck.name+': +2 base max hit for '+fragment.spells.toLowerCase()+' spells, before magic damage and elemental weakness modifiers.');
 if(config[fragment.key]===true)notes.push(fragment.name+' consumed: +2 base max hit for '+fragment.spells.toLowerCase()+' spells, stacking with a matching amulet before magic damage and elemental weakness modifiers.');
 return notes;
}
