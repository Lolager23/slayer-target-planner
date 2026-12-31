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
 const weapon=equipmentItem(result.loadout.weapon||0),pod=podSize(record,location,override);
 const area=!!result.spell&&/Burst|Barrage/.test(result.spell)||/chinchompa/i.test(weapon?.name||'');
 const size=result.targetSize??1;
 const bounce=weapon?.id===27610,cleave=weapon?.name==='Hallowfell';
 const pierce=weapon?.name==='Obligator'&&/^Thrust/i.test(result.style.name);
 const capacity=area?9:bounce&&size<=2?3:cleave?3:pierce?Math.ceil(3/size):1;
 const targets=Math.min(capacity,pod);
 const max=result.maxHit||1,secondary=bounce?Math.floor(2*max/3):cleave?Math.floor(max/2):max;
 const extra=targets===1?0:bounce?2:targets-1;
 // A two-monster bounce can return to the first. Limit the useful
 // damage from each roll by the HP left on a fresh target.
 const share=extra*secondary/max;
 const hp=result.targetHp??Infinity;
 const capped=(m:number)=>hp>=m?m:hp*(2*m-hp+1)/(m+1);
 const factor=1+extra*capped(secondary)/capped(max);
 const effectiveTtk=result.ttk/factor;
 const copy={...result,notes:[...result.notes],targets,aggregateDps:result.dps*(1+share),effectiveTtk,batchSeconds:targets*effectiveTtk};
 if(targets>1){
  const path=bounce?'two bounces within two tiles, including a possible return hit':cleave?'adjacent distinct targets':pierce?'aligned targets within three tiles':'stacked in the same area';
  copy.notes.push('Stack assumption: '+targets+' targets in '+location!.name+' ('+path+'). '+extra+' additional rolls up to '+secondary+' damage. Ideal positioning, identical enemies and primary accuracy assumed. Timing estimates overkill from primary kill time and secondary HP caps. Gathering, broken stacks and secondary-only stat differences are excluded.');
 }else if(pod>1&&capacity===1&&(bounce||pierce))copy.notes.push('Single target only for this creature size and attack reach.');
 if(targets>1&&override===undefined&&/Catacombs of Kourend/i.test(location?.name||'')&&['abyssal-demon','greater-nechryael'].includes(record.id))copy.notes.push(record.id==='abyssal-demon'?'The default pod uses the nine-spawn northern room. Abyssal demon teleports can disrupt stacks; non-freezing spells or teleport anchoring and gathering time may be needed. Override the pod for another room or a smaller pull.':'The default pod uses one seven-spawn Greater nechryael room. Death spawns are not extra task targets. Override the pod for a smaller pull.');
 return copy;
}
