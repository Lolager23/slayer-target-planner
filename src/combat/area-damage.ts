import type {CombatResult} from './types';
import type {GuideRecord,LocationPlan} from '../guide/types';
import {equipmentItem} from './equipment';

/** Planning pod sizes, not a dungeon-wide spawn count or measured kill rate. */
export function podSize(record:GuideRecord,location?:LocationPlan,override?:number):number{
 if(location?.multi!==true)return 1;
 if(override!==undefined)return Math.max(1,Math.min(9,Math.floor(override)));
 if(record.id==='dust-devil'&&/Catacombs of Kourend/i.test(location.name))return 8;
 if(record.id==='dust-devil'&&/Wilderness Slayer Cave/i.test(location.name))return 9;
 if(record.id==='smoke-devil'&&/Smoke Devil Dungeon/i.test(location.name))return 9;
 // Retained NPC spawn tables: nine in the northern abyssal-demon group;
 // Greater nechryael have two chambers of seven (not eight per chamber).
 if(/Catacombs of Kourend/i.test(location.name)){
  if(record.id==='abyssal-demon')return 9;
  if(record.id==='greater-nechryael')return 7;
 }
 return 1;
}
export function applyAreaDamage(result:CombatResult,record:GuideRecord,location?:LocationPlan,override?:number):CombatResult{
 const weapon=equipmentItem(result.loadout.weapon||0)?.name||'';
 const area=!!result.spell&&/Burst|Barrage/.test(result.spell)||/chinchompa/i.test(weapon);
 const targets=area?podSize(record,location,override):1;
 const copy={...result,notes:[...result.notes],targets,aggregateDps:result.dps*targets,effectiveTtk:result.ttk/targets};
 if(targets>1)copy.notes.push(`Stack assumption: ${targets} simultaneous targets in ${location!.name}, capped at nine. Aggregate DPS is single-target DPS × targets. Hunter time uses complete stack batches; gathering, respawns and imperfect stacking need uptime/delay allowances. This is an idealised throughput estimate, not an exact joint kill-time distribution.`);
 if(targets>1&&override===undefined&&/Catacombs of Kourend/i.test(location?.name||'')&&['abyssal-demon','greater-nechryael'].includes(record.id))copy.notes.push(record.id==='abyssal-demon'?'The default pod uses the nine-spawn northern room. Abyssal demon teleports can disrupt stacks; non-freezing spells or teleport anchoring and gathering time may be needed. Override the pod for another room or a smaller pull.':'The default pod uses one seven-spawn Greater nechryael room. Death spawns are not extra task targets. Override the pod for a smaller pull.');
 if(location?.multi&&/Venator bow|Hallowfell|Obligator/i.test(weapon))copy.notes.push('Secondary-target hits for '+weapon+' are not included yet. This is single-target DPS and timing, even in multi-combat; it must not be read as the weapon’s full stacked-task throughput.');
 return copy;
}
