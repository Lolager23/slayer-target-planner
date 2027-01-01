import {equipment,canonicalId} from '../../vendor/osrs-dps/runtime.js';
import {canonicalInventoryId} from './item-ids';
import requirements from '../../data/equipment-requirements.json';
import reviews from '../../data/equipment-requirement-reviews.json';
import itemArt from '../ui/item-art.json';
import type {EquipmentItem,EquipmentSlot,Loadout} from './types';
import type {Profile} from '../domain/types';
import {ownedQuantities,emptyBank} from '../state/bank';
import {usableEquipmentState,temporaryEquipment} from './item-eligibility';
export {temporaryEquipment} from './item-eligibility';

export const ITEMS=equipment;
export const ITEMS_BY_ID=new Map(ITEMS.map(item=>[item.id,item]));
const additions:Record<string,Record<string,number>>={
 '29589':{attack:77},'29591':{ranged:77},'29594':{attack:50,magic:77},
 '31575':{ranged:45},'31579':{ranged:55},'31583':{ranged:65},
 '26374':{ranged:80},'28869':{ranged:66,hunter:50},'34681':{ranged:80},
 '9177':{ranged:26},'21012':{ranged:70},
 // Elemental amulet family: 59 Magic to equip; altar Runecraft is creation only.
 // Verified 8 December 2026 from the four Amulet_of_<element> Wiki equipment pages.
 '34407':{magic:59},'34413':{magic:59},'34419':{magic:59},'34425':{magic:59},
 // Wiki Arrows equipment table (checked 8 December 2026). Fletching and
 // The Blood Moon Rises unlock creation; they are not equip requirements.
 // https://oldschool.runescape.wiki/w/Arrows#Seeking_arrows
 '33553':{ranged:1},'33559':{ranged:1},'33565':{ranged:5},
 '33571':{ranged:20},'33577':{ranged:30},'33583':{ranged:40},
 '33589':{ranged:50},'33595':{ranged:60},'33601':{ranged:50,slayer:55}
};
// Explicit reviewed additions cover newer equipment missing from the snapshot.
const reqs:Record<string,Record<string,number>>=requirements.requirements;
const reviewed:Record<string,Record<string,number>>=Object.fromEntries(reviews.reviews.flatMap(review=>review.ids.map(id=>[id,review.requirements as Record<string,number>])));
export function equipmentItem(id:number):EquipmentItem|undefined{return ITEMS_BY_ID.get(canonicalInventoryId(id))||ITEMS_BY_ID.get(id);}
/** Engine names omit poison suffixes, while inventory IDs remain distinct. */
export function equipmentDisplayName(item:EquipmentItem):string{
 const poison=/^Poison(\+{0,2})$/i.exec(item.version);
 return poison?item.name+'(p'+poison[1]+')':item.name;
}
const labelMatches=new Map<string,EquipmentItem|undefined>();
export function itemForLabel(label:string):EquipmentItem|undefined{
 const key=label.toLowerCase();
 if(!labelMatches.has(key))labelMatches.set(key,findLabel(label));
 return labelMatches.get(key);
}
function findLabel(label:string):EquipmentItem|undefined{
 const alias=Object.entries(itemArt.aliases).find(([name])=>name.toLowerCase()===label.toLowerCase())?.[1];
 if(alias?.itemId)return equipmentItem(alias.itemId);
 return ITEMS.filter(i=>i.name.toLowerCase()===label.toLowerCase()&&!/broken|uncharged|inactive|\b0\b/i.test(i.version)).sort((a,b)=>Number(!!a.version&&a.version.toLowerCase()!=='normal')-Number(!!b.version&&b.version.toLowerCase()!=='normal')||a.id-b.id)[0];
}
export function ownedItems(p:Profile):EquipmentItem[]{
 const owned=ownedQuantities(p.bank??emptyBank()),items=new Map<number,EquipmentItem>();
 for(const [id,n]of Object.entries(owned)){if(n<=0)continue;const item=equipmentItem(Number(id));if(item&&usableEquipmentState(item)&&!temporaryEquipment(item))items.set(item.id,item);}
 return [...items.values()].sort((a,b)=>a.id-b.id);
}
export function itemRequirements(item:EquipmentItem):Record<string,number>|null{
 // Keep an explicit per-ID requirement before inheriting the pinned engine's
 // equivalent cosmetic/charge variant. Never infer requirements from a name.
 const base=canonicalId(item.id);
 return reviewed[item.id]??additions[item.id]??reqs[item.id]??reviewed[base]??additions[base]??reqs[base]??null;
}
export function canEquip(item:EquipmentItem,p:Profile):boolean{
 const req=itemRequirements(item);
 if(req===null)return p.assumeAllGear===true||p.combat?.allowUnknownRequirements===true;
 return Object.entries(req).every(([key,level])=>(p.levels[key]??0)>=level);
}
export const slotNames:Record<EquipmentSlot,string>={head:'Head',cape:'Cape',neck:'Neck',ammo:'Ammo',weapon:'Weapon',body:'Body',shield:'Off-hand',legs:'Legs',hands:'Hands',feet:'Feet',ring:'Ring'};
export function loadoutItems(loadout:Loadout):EquipmentItem[]{return Object.values(loadout).flatMap(id=>{const item=equipmentItem(id!);return item?[item]:[];});}
