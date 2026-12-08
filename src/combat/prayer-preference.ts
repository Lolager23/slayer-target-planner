import type {Profile} from '../domain/types';
import type {CombatResult,EquipmentItem,Loadout} from './types';
import {equipmentItem} from './equipment';

/** A recommendation preference, never extra damage supplied to the engine. */
export function prayerDpsValue(p:Profile):number{return p.combat?.prayerDpsValue??0;}
export function loadoutPrayer(loadout:Loadout):number{
 return Object.values(loadout).reduce((total,id)=>total+(equipmentItem(id!)?.bonuses.prayer??0),0);
}
export function combatPreferenceScore(p:Profile,result:CombatResult):number{
 const value=prayerDpsValue(p);
 return result.supported?(result.aggregateDps??result.dps)+(value?value*loadoutPrayer(result.loadout):0):-Infinity;
}
/** Retain high-prayer alternatives outside the ordinary offensive shortlist. */
export function prayerCandidates(items:EquipmentItem[],value:number):EquipmentItem[]{
 return value>0?[...items].sort((a,b)=>b.bonuses.prayer-a.bonuses.prayer||a.id-b.id).slice(0,4):[];
}
