import type {EquipmentItem} from './types';
import type {GearComparisonRow} from './comparisons';
import {equipmentItem,ITEMS} from './equipment';
import {ordinaryCombatEquipment} from './item-eligibility';
import {ammoApplicability,AmmoApplicability,canonicalId} from '../../vendor/osrs-dps/runtime.js';
import policy from '../../data/strict-upgrade-policy.json';
import type {ArmourPriority} from './armour';

export const STRICT_UPGRADE_POLICY_VERSION=policy.version;
const reviewed=new Map(policy.approved.map(row=>[Number(row[0]),row]));
const ammoItems=ITEMS.filter(item=>item.slot==='ammo');
const ammoSets=new Map<number,Set<number>>();
// Positive identification by reviewed ID and capabilities. A new engine item
// never inherits permission just because its name resembles ordinary armour.
export function permanentStatGear(item:EquipmentItem):boolean{
 const row=reviewed.get(item.id);
 return !!row&&row[1]===item.name&&row[2]===item.version&&row[3]===item.slot&&row[4]===item.category&&ordinaryCombatEquipment(item);
}
function ammunition(item:EquipmentItem):Set<number>{
 let found=ammoSets.get(item.id);if(found)return found;
 found=new Set(ammoItems.filter(ammo=>ammoApplicability(canonicalId(item.id),canonicalId(ammo.id))===AmmoApplicability.INCLUDED).map(ammo=>ammo.id));
 ammoSets.set(item.id,found);return found;
}
function compatibleCapabilities(better:EquipmentItem,worse:EquipmentItem):boolean{
 if(better.isTwoHanded!==worse.isTwoHanded||better.category!==worse.category)return false;
 if(reviewed.get(better.id)?.[5]!==reviewed.get(worse.id)?.[5])return false;
 if(!Number.isInteger(better.speed)||!Number.isInteger(worse.speed)||better.speed<=0||worse.speed<=0||better.speed>worse.speed)return false;
 if(['Bow','Crossbow'].includes(worse.category)){
  const available=ammunition(better);if([...ammunition(worse)].some(id=>!available.has(id)))return false;
 }
 return true;
}
const requiredStats={bonuses:['str','ranged_str','magic_str','prayer'],offensive:['stab','slash','crush','magic','ranged'],defensive:['stab','slash','crush','magic','ranged']};

/** A partial order, not an offensive score: one inferior bonus prevents hiding. */
export function strictGearUpgrade(better:EquipmentItem,worse:EquipmentItem):boolean{
 if(better.id===worse.id||better.slot!==worse.slot||!permanentStatGear(better)||!permanentStatGear(worse))return false;
 if(better.isTwoHanded!==worse.isTwoHanded||better.slot==='weapon'&&!compatibleCapabilities(better,worse))return false;
 const leftWeight=better.weight,rightWeight=worse.weight;
 if(typeof leftWeight!=='number'||typeof rightWeight!=='number'||!Number.isFinite(leftWeight)||!Number.isFinite(rightWeight)||leftWeight>rightWeight)return false;
 let strict=leftWeight<rightWeight||better.slot==='weapon'&&better.speed<worse.speed;
 for(const group of ['bonuses','offensive','defensive'] as const){
  if(!better[group]||!worse[group])return false;
  for(const key of new Set([...requiredStats[group],...Object.keys(better[group]),...Object.keys(worse[group])])){
   const left=(better[group] as Record<string,number>)[key],right=(worse[group] as Record<string,number>)[key];
   if(!Number.isFinite(left)||!Number.isFinite(right)||left<right)return false;
   strict ||= left>right;
  }
 }
 return strict;
}

/** Input must already be usable by this character. Preserve intentional pins. */
export function withoutStrictUpgrades(items:EquipmentItem[],keep:(item:EquipmentItem)=>boolean=()=>false):EquipmentItem[]{
 const groups=new Map<string,EquipmentItem[]>(),key=(item:EquipmentItem)=>item.slot+(item.slot==='weapon'?'/'+item.category+'/'+reviewed.get(item.id)?.[5]:'');
 for(const item of items)if(permanentStatGear(item)){const group=groups.get(key(item))||[];group.push(item);groups.set(key(item),group);}
 return items.filter(item=>keep(item)||!permanentStatGear(item)||!groups.get(key(item))?.some(better=>strictGearUpgrade(better,item)));
}

function usableDps(value:GearComparisonRow):boolean{
 const aggregate=value.aggregateDps??value.dps;
 return value.dps!==null&&aggregate!==null&&Number.isFinite(value.dps)&&value.dps>=0&&Number.isFinite(aggregate)&&aggregate>=0&&(value.preferenceScore===undefined||Number.isFinite(value.preferenceScore));
}
export function filterStrictUpgrades(rows:GearComparisonRow[],assumed:boolean):{rows:GearComparisonRow[];outclassed:GearComparisonRow[]}{
 const visible:GearComparisonRow[]=[],outclassed:GearComparisonRow[]=[];
 for(const row of rows){
  const item=equipmentItem(row.id);
  const upgrade=!row.selected&&usableDps(row)&&item?rows.find(other=>{
   if(!usableDps(other)||other.dps===null||!other.owned&&!assumed||other.ammoId!==row.ammoId||other.dps+1e-10<row.dps!||(other.aggregateDps??other.dps)+1e-10<(row.aggregateDps??row.dps!))return false;
   if(row.preferenceScore!==undefined&&(other.preferenceScore===undefined||other.preferenceScore+1e-10<row.preferenceScore))return false;
   if(other.pendingEquipment||other.requiresEquipmentOverride&&!row.requiresEquipmentOverride||(other.equipmentWarnings||[]).some(warning=>!row.equipmentWarnings?.includes(warning)))return false;
   const candidate=equipmentItem(other.id);return candidate&&strictGearUpgrade(candidate,item);
  }):undefined;
  if(upgrade)outclassed.push({...row,upgrade:upgrade.name});else visible.push(row);
 }
 return {rows:visible,outclassed};
}

export function compareGearRows(a:GearComparisonRow,b:GearComparisonRow,priority:ArmourPriority='prayer'):number{
 const dps=(b.preferenceScore??b.aggregateDps??-1)-(a.preferenceScore??a.aggregateDps??-1);
 const sustain=priority==='tank'?b.defence-a.defence||b.prayer-a.prayer:b.prayer-a.prayer||b.defence-a.defence;
 return Number(b.selected)-Number(a.selected)||(Math.abs(dps)>1e-10?dps:0)||sustain||a.id-b.id||(a.ammoId??0)-(b.ammoId??0);
}
