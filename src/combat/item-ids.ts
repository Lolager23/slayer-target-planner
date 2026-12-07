import {canonicalId,equipment} from '../../vendor/osrs-dps/runtime.js';
import requirements from '../../data/equipment-requirements.json';
const noted:Record<string,string>=requirements.noted;
const unusable=new Set(equipment.filter(i=>/broken|uncharged|inactive|\b0\b/i.test(i.version)).map(i=>i.id));
const placeholders=new Set(requirements.placeholders);
// The engine retains full/partial powered-weapon IDs separately even when
// their combat properties are identical. Never include uncharged/broken states.
const charged=new Map<number,number>(),chargeGroups=new Map<string,number[]>();
for(const item of equipment){
 if(!/^(?:(?:fully|partially) )?charged$/i.test(item.version))continue;
 const key=JSON.stringify([item.name,item.slot,item.category,item.speed,item.isTwoHanded,item.weight,item.bonuses,item.offensive,item.defensive,requirements.requirements[String(item.id) as keyof typeof requirements.requirements]??null]);
 const ids=chargeGroups.get(key)||[];ids.push(item.id);chargeGroups.set(key,ids);
}
for(const ids of chargeGroups.values())if(ids.length>1)for(const id of ids)charged.set(id,ids[0]);
export const isPlaceholderId=(id:number)=>placeholders.has(id);
export function canonicalInventoryId(id:number):number{const unnoted=Number(noted[id]||id);if(unusable.has(unnoted))return unnoted;return charged.get(unnoted)??canonicalId(unnoted);}

const gearIds=new Set(equipment.map(i=>i.id));
export const isGearId=(id:number)=>gearIds.has(canonicalInventoryId(id));
