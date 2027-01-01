import snapshot from '../../data/planning-prices.json';
import type {EquipmentSlot,Loadout} from './types';
import {equipmentItem} from './equipment';

export const priceDate=snapshot.date;
export const buyPrices:Record<number,number>=snapshot.prices;
export function gearValue(id:number){
 const unit=buyPrices[id];if(!unit)return Infinity;
 const item=equipmentItem(id);
 const stack=item&&(item.slot==='ammo'&&/arrow|bolt|dart|javelin|brutal/i.test(item.name)||item.slot==='weapon'&&/dart|throwing|knife|chinchompa|toktz-xil-ul/i.test(item.name));
 return unit*(stack?100:1);
}
export function kitValue(loadout:Loadout):number{
 return Object.values(loadout).reduce((sum,id)=>sum+(id?gearValue(id):0),0);
}
// Preserve pins, mandatory protection and ammunition. Start refinements with
// an affordable seed so a costly optional armour piece cannot veto a weapon.
export function budgetSeed(kit:Loadout,locked:Set<string>,cap:number):Loadout{
 const result={...kit};
 const optional=(Object.keys(result) as EquipmentSlot[]).filter(slot=>!locked.has(slot)&&slot!=='weapon'&&slot!=='ammo');
 for(const slot of optional.sort((a,b)=>gearValue(result[b]!)-gearValue(result[a]!))){
  if(kitValue(result)<=cap)break;
  delete result[slot];
 }
 return result;
}
