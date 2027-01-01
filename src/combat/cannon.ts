import type {Method} from '../domain/types';
import type {LocationPlan} from '../guide/types';
import {buyPrices} from './wilderness-budget';

// https://oldschool.runescape.wiki/w/Dwarf_multicannon
// One shot at most per game tick. Placement, misses, line of sight, target
// sharing and reload interruptions must be reflected in observed inputs.
export function validateCannon(m:Method){
 if(m.cannonRoom!==undefined&&(typeof m.cannonRoom!=='string'||m.cannonRoom.length>300))throw Error('Invalid cannon room.');
 if(m.cannonBalls!==undefined&&(!Number.isInteger(m.cannonBalls)||m.cannonBalls<0||m.cannonBalls>6000))throw Error('Use 0–6,000 steel cannonballs per hour.');
 if(m.cannonDamage!==undefined&&(!Number.isFinite(m.cannonDamage)||m.cannonDamage<0||m.cannonDamage>30))throw Error('Average useful steel cannonball damage must be between 0 and 30.');
}
export function cannonEffect(m:Method,loc?:LocationPlan){
 if(!m.cannonRoom||!m.cannonBalls||!loc?.cannon||loc.accessBlocked||loc.name!==m.cannonRoom)return;
 return {dps:m.cannonBalls*(m.cannonDamage??0)/3600,cost:m.cannonBalls*buyPrices[2]};
}
export function cannonTime(seconds:number,hp:number,targets:number,dps:number){
 // Parallel, sustained useful damage. Leave movement and other fixed delays intact.
 return dps>0&&hp>0&&seconds>0?seconds/(1+seconds*dps/(hp*targets)):seconds;
}
