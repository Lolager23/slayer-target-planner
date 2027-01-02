import type {Family,GuideForm} from '../guide/types';
import type {EquipmentItem,Loadout} from './types';
import {equipmentItem} from './equipment';

export type ArmourPriority='tank'|'prayer';
export interface ArmourContext {family:Family;priority:ArmourPriority;form:GuideForm}

const meleeDefences=['stab','slash','crush'];
const allDefences=[...meleeDefences,'ranged','magic'];
/** Hybrid attack names describe accuracy first, then the protection prayer.
 * e.g. magical melee rolls against Magic defence, not melee armour bonuses. */
export function defenceTypes(form:GuideForm):string[]{
 const style=(form['attack style']||'').toLowerCase(),keys=new Set<string>();
 if(style.trim()==='none')return [];
 if(/\ball\b/.test(style))return allDefences;
 for(const attack of style.split(/[,;]/)){
  if(/\b(?:magical|magic(?:-based)?)\s+(?:melee|ranged)\b/.test(attack)){keys.add('magic');continue;}
  if(/\branged(?:-based)?\s+(?:melee|magic)\b/.test(attack)){keys.add('ranged');continue;}
  if(/magic/.test(attack))keys.add('magic');
  if(/ranged|missile/.test(attack))keys.add('ranged');
  const precise=meleeDefences.filter(key=>attack.includes(key));
  for(const key of precise.length?precise:/melee/.test(attack)?meleeDefences:[])keys.add(key);
 }
 return keys.size?[...keys]:allDefences;
}
export function defenceBasis(form:GuideForm):string{
 const keys=defenceTypes(form);
 return keys.length?keys.map(key=>key[0].toUpperCase()+key.slice(1)).join(' / ')+' defence':'No listed incoming attacks';
}
/** Equipment-bonus ranking against listed accuracy rolls, not a damage model. */
const defenceByStyle=new Map<string,string[]>();
export function defenceScore(item:EquipmentItem,form:GuideForm):number{
 const style=form['attack style']||'';
 let keys=defenceByStyle.get(style);
 if(!keys){keys=defenceTypes(form);defenceByStyle.set(style,keys);}
 if(!keys.length)return 0;
 return keys.reduce((sum,key)=>sum+(item.defensive[key]||0),0)/keys.length;
}
function offence(item:EquipmentItem,family:Family):number{
 return family==='magic'?item.offensive.magic:family==='ranged'?item.offensive.ranged:Math.max(item.offensive.stab,item.offensive.slash,item.offensive.crush);
}
export function compareArmour(a:EquipmentItem,b:EquipmentItem,context:ArmourContext):number{
 const defenceDifference=defenceScore(b,context.form)-defenceScore(a,context.form),prayerDifference=b.bonuses.prayer-a.bonuses.prayer;
 return (context.priority==='prayer'?prayerDifference||defenceDifference:defenceDifference||prayerDifference)||a.id-b.id;
}
export function fallbackArmour(items:EquipmentItem[],context:ArmourContext):EquipmentItem[]{
 const compatible=items.filter(item=>offence(item,context.family)>=0);
 // Prefer armour that does not penalise this style's accuracy. If all owned
 // pieces do, use the least penalising tier and disclose the actual lower DPS.
 const bestOffence=Math.max(...items.map(item=>offence(item,context.family)));
 const pool=compatible.length?compatible:items.filter(item=>offence(item,context.family)===bestOffence);
 return pool.sort((a,b)=>compareArmour(a,b,context));
}
export function compareLoadoutSustain(a:Loadout,b:Loadout,context:ArmourContext):number{
 const totals=(loadout:Loadout)=>Object.values(loadout).reduce((sum,id)=>{
  const item=equipmentItem(id!);if(item){sum.defence+=defenceScore(item,context.form);sum.prayer+=item.bonuses.prayer;}return sum;
 },{defence:0,prayer:0});
 const left=totals(a),right=totals(b),defenceDifference=left.defence-right.defence,prayerDifference=left.prayer-right.prayer;
 return context.priority==='prayer'?prayerDifference||defenceDifference:defenceDifference||prayerDifference;
}
