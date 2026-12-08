import {ammoApplicability,AmmoApplicability,canonicalId} from '../../vendor/osrs-dps/runtime.js';
import type {EquipmentItem} from './types';

// Dart caps: Wiki Blowpipe ammunition table; Rosewood's July 2026 rune upgrade.
const dartCaps={'Toxic blowpipe':35,'Blazing blowpipe':35,'Camphor blowpipe':17,'Ironwood blowpipe':17,'Rosewood blowpipe':26} as const;
export const isBlowpipe=(weapon:EquipmentItem|null|undefined):weapon is EquipmentItem&{name:keyof typeof dartCaps}=>!!weapon&&Object.hasOwn(dartCaps,weapon.name);
export const isCrossbow=(weapon:EquipmentItem):boolean=>weapon.category==='Crossbow';
export function usableAmmo(weapon:EquipmentItem,ammo:EquipmentItem,family:string):boolean{
 if(isBlowpipe(weapon))return family==='ranged'&&/^(Bronze|Iron|Steel|Black|Mithril|Adamant|Rune|Amethyst|Dragon) dart$/.test(ammo.name)&&! /poison/i.test(ammo.version.replace('Unpoisoned',''))&&ammo.bonuses.ranged_str<=dartCaps[weapon.name];
 const applicability=ammoApplicability(canonicalId(weapon.id),canonicalId(ammo.id));
 return applicability!==AmmoApplicability.INVALID&&(family==='ranged'&&applicability===AmmoApplicability.INCLUDED||ammo.bonuses.prayer>0);
}
/** An ammo-slot prayer item can be wearable without being weapon ammunition. */
export function isWeaponAmmunition(weapon:EquipmentItem,item:EquipmentItem):boolean{
 return isBlowpipe(weapon)?usableAmmo(weapon,item,'ranged'):ammoApplicability(canonicalId(weapon.id),canonicalId(item.id))===AmmoApplicability.INCLUDED;
}
export function uniqueEquipment(items:EquipmentItem[]):EquipmentItem[]{
 return [...new Map(items.map(item=>[canonicalId(item.id),item])).values()];
}
/** Poison does not contribute to the attack-DPS model. Keep actual inventory IDs
 * but screen each otherwise identical dart/knife once; explicit choices survive. */
function uniqueThrowables(items:EquipmentItem[],usable:(item:EquipmentItem)=>boolean,selectedId?:number):EquipmentItem[]{
 const groups=new Map<string,EquipmentItem>();
 const stats=(value:object)=>Object.entries(value).sort(([a],[b])=>a.localeCompare(b));
 const poisonRank=(item:EquipmentItem)=>/^unpoisoned$|^$/i.test(item.version)?0:/^poison\+\+$/i.test(item.version)?1:/^poison\+$/i.test(item.version)?2:3;
 const ranked=[...items].sort((a,b)=>Number(b.id===selectedId)-Number(a.id===selectedId)||Number(usable(b))-Number(usable(a))||poisonRank(a)-poisonRank(b)||a.id-b.id);
 for(const item of ranked){
  const throwable=item.category==='Thrown'&&/ (?:dart|knife)$/i.test(item.name)&&/^(?:unpoisoned|poison\+{0,2})?$/i.test(item.version);
  const key=throwable?JSON.stringify([item.name.toLowerCase(),item.speed,item.isTwoHanded,item.weight,stats(item.bonuses),stats(item.offensive),stats(item.defensive)]):'id:'+item.id;
  if(!groups.has(key))groups.set(key,item);
 }
 const retained=new Set([...groups.values()].map(item=>item.id));return items.filter(item=>retained.has(item.id));
}
/** Collapse ordinary metal crossbows and attack-equivalent poison throwables. */
export function rangedWeaponCandidates(items:EquipmentItem[],usable:(item:EquipmentItem)=>boolean=()=>true,selectedId?:number):EquipmentItem[]{
 const unique=uniqueThrowables(uniqueEquipment(items),usable,selectedId),ordinary=(item:EquipmentItem)=>/^(?:Crossbow|Phoenix crossbow|(?:Bronze|Blurite|Iron|Steel|Mithril|Adamant|Rune) crossbow(?: \(or\))?)$/.test(item.name);
 const best=unique.filter(item=>ordinary(item)&&usable(item)).sort((a,b)=>b.offensive.ranged-a.offensive.ranged||a.id-b.id)[0];
 return unique.filter(item=>!ordinary(item)||item.id===best?.id);
}
/** Poison and fire variants share attack DPS. Keep an actual available ID,
 * preferring its plain arrow; seeking arrows remain a distinct passive. */
function uniqueArrowVariants(items:EquipmentItem[]):EquipmentItem[]{
 const groups=new Map<string,EquipmentItem>();
 const stats=(value:object)=>Object.entries(value).sort(([a],[b])=>a.localeCompare(b));
 const plain=(item:EquipmentItem)=>/^(Bronze|Iron|Steel|Mithril|Adamant|Rune|Amethyst|Dragon) arrow$/.test(item.name)&&/^(Unpoisoned)?$/i.test(item.version);
 for(const item of [...items].sort((a,b)=>Number(plain(b))-Number(plain(a))||a.id-b.id)){
  const arrow=/^(Bronze|Iron|Steel|Mithril|Adamant|Rune|Amethyst|Dragon)(?: fire)? arrow$/.test(item.name)&&/^(?:Unpoisoned|Poison\+{0,2}|Lit|Unlit)?$/i.test(item.version);
  const key=arrow?JSON.stringify([item.name.replace(' fire arrow',' arrow'),item.weight,stats(item.bonuses),stats(item.offensive),stats(item.defensive)]):'id:'+item.id;
  if(!groups.has(key))groups.set(key,item);
 }
 const retained=new Set([...groups.values()].map(item=>item.id));return items.filter(item=>retained.has(item.id));
}

/** Bows retain every distinct arrow tier/passive. Crossbows retain their
 * strongest non-enchanted bolt and every owned enchantment. */
export function rangedAmmoCandidates(owned:EquipmentItem[],weapon:EquipmentItem,required:(item:EquipmentItem)=>boolean=()=>true):EquipmentItem[]{
 const compatible=uniqueEquipment(owned.filter(item=>(item.slot==='ammo'||isBlowpipe(weapon))&&isWeaponAmmunition(weapon,item)&&required(item)))
  .sort((a,b)=>b.bonuses.ranged_str-a.bonuses.ranged_str||b.offensive.ranged-a.offensive.ranged||Number(/poison/i.test(a.version.replace('Unpoisoned','')))-Number(/poison/i.test(b.version.replace('Unpoisoned','')))||a.id-b.id);
 if(isBlowpipe(weapon))return compatible.slice(0,1);
 if(weapon.category==='Bow')return uniqueArrowVariants(compatible);
 if(!isCrossbow(weapon))return compatible.slice(0,8);
 return [...compatible.filter(item=>!item.name.endsWith('(e)')).slice(0,1),...compatible.filter(item=>item.name.endsWith('(e)'))];
}
/** Select prayer utility separately, without creating blessing/DPS pairings. */
export function rangedAmmoSlotCandidates(owned:EquipmentItem[],weapon:EquipmentItem,required:(item:EquipmentItem)=>boolean=()=>true):EquipmentItem[]{
 const ammunition=rangedAmmoCandidates(owned,weapon,required);
 if(ammunition.length)return ammunition;
 return uniqueEquipment(owned.filter(item=>item.slot==='ammo'&&usableAmmo(weapon,item,'ranged')&&!isWeaponAmmunition(weapon,item)&&required(item)))
  .sort((a,b)=>b.bonuses.prayer-a.bonuses.prayer||a.id-b.id).slice(0,1);
}
