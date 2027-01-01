import {ammunitionMinimumIssue,meetsCombatAmmunitionMinimum} from './ammunition-minimum';
import {combatPreferenceScore,loadoutPrayer,prayerDpsValue} from './prayer-preference';
import {allowedAmmunition} from './encounter-weapons';
import {combatCandidate} from './combat-impact';
import {filterStrictUpgrades,compareGearRows} from './strict-upgrades';
import {weaponSupportsFamily,weaponStylesForFamily} from './weapon-family';
import type {Profile} from '../domain/types';
import type {GuideState,Family} from '../guide/types';
import type {CombatResult,EquipmentItem,EquipmentSlot} from './types';
import {GUIDE,guideForm,fightPlan,selectedLocation} from '../guide/model';
import {gearValue,kitValue} from './wilderness-budget';
import {availableItems} from './availability';
import {ownedItems,equipmentItem,equipmentDisplayName,canEquip,itemRequirements} from './equipment';
import {calculateCombat,isWildernessCombat,candidateSpells} from './calculate';
import {bestOwnedGear,requirementSlots,usableAmmo} from './optimise';
import {defenceScore,defenceBasis,type ArmourPriority} from './armour';
import {applyAreaDamage} from './area-damage';
import {equipmentRequirementWarnings,overridesRequiredEquipment,requirementDescription} from './gear-requirements';
import {isBlowpipe,isWeaponAmmunition,rangedWeaponCandidates,rangedAmmoCandidates} from './ranged';

export interface GearComparisonRow {preferenceScore?:number;totalPrayer?:number;requiresEquipmentOverride?:boolean;pendingEquipment?:boolean;equipmentWarnings?:string[];upgrade?:string;id:number;name:string;ammoId?:number;selected:boolean;owned:boolean;dps:number|null;aggregateDps:number|null;delta:number|null;prayer:number;defensive:Record<string,number>;defence:number;reason:string}
export interface GearComparison {missingRequirement?:string;prayerDpsValue?:number;ammunitionPolicy?:boolean;armourPriority?:ArmourPriority;outclassed?:GearComparisonRow[];assumed?:boolean;rebuildsWeapons?:boolean;slot:EquipmentSlot;selectedId:number;reason:string;context:string;notes:string;rows:GearComparisonRow[]}
interface ComparisonOptions {itemId?:number;rebuildWeapons?:boolean;progress?:(done:number,total:number,current:string)=>void}

/** Manual alternatives may override protection; warnings accompany offensive estimates. */
export function compareOwnedSlot(p:Profile,state:GuideState,result:CombatResult,slot:EquipmentSlot,options:ComparisonOptions={}):GearComparison{
 const job=prepareGearComparison(p,state,result,slot,options);
 const items=job.items.filter(item=>options.itemId===undefined||item.id===options.itemId);
 const rows=items.flatMap((item,index)=>{
  options.progress?.(index,items.length,item.name);
  return job.measure(item);
 });
 options.progress?.(items.length,items.length,'Comparison complete');
 return job.finish(rows,options.itemId!==undefined);
}

/** The inspector and worker share candidate selection. No combat is run until measure(). */
export function prepareGearComparison(p:Profile,state:GuideState,result:CombatResult,slot:EquipmentSlot,options:ComparisonOptions={}){
 const record=GUIDE.records[state.variantId],form=guideForm(record,state),location=selectedLocation(record,form,state,p);
 const cap=location?.wilderness?p.combat?.wildernessBudget:0;
 const required=requirementSlots(record,state,location,p),selectedId=result.loadout[slot]||0;
 const fallback=result.armourFallback?.includes(slot),priority=result.armourPriority==='prayer'?'prayer bonus, then relevant defence':'relevant defence, then prayer bonus';
 let reason=p.gearOverrides?.[record.id]?.[result.family as Family]?.[slot]===selectedId?'You selected this item for this creature/style. It is held fixed while the other slots are optimised. Reset this style’s gear choices to return to automatic selection.':required[slot]?'Required creature or location protection is selected automatically. You can choose an alternative with an equipment warning.':result.source==='example'?'Curated tier/style template, rather than a search of your bank. The comparison shows whether your available alternatives improve this example setup.':fallback?'This slot was not a DPS upgrade. Selected for '+priority+' from style-compatible available armour (or the least accuracy penalty when none is compatible).':'Selected by the bounded '+(prayerDpsValue(p)>0?'DPS/prayer preference':'DPS')+' search, with '+priority+' breaking equal-'+(prayerDpsValue(p)>0?'score':'DPS')+' ties.';
 const preference=(r:CombatResult)=>prayerDpsValue(p)>0?{preferenceScore:combatPreferenceScore(p,r),totalPrayer:loadoutPrayer(r.loadout)}:{};
 if(prayerDpsValue(p)>0)reason+=' Prayer preference is '+prayerDpsValue(p)+' DPS per net prayer bonus. Score = actual aggregate DPS + total setup prayer x preference; this is not extra damage. Displayed DPS and kill time remain actual combat estimates.';
 const rangedWeapon=slot==='weapon'&&result.family==='ranged';
 const rebuildsWeapons=slot==='weapon'&&result.source==='bank'&&options.rebuildWeapons===true;
 const evaluate=(item:EquipmentItem,ammoId?:number):{dps:number|null;aggregateDps:number|null;reason:string;equipmentWarnings?:string[];pendingEquipment?:boolean;preferenceScore?:number;totalPrayer?:number}=>{
  const areaNote=slot==='weapon'&&location?.multi&&/Venator bow|Hallowfell|Obligator/i.test(item.name)?' Stacked estimates require a suitable attack, spacing and a pod larger than one.':'';
  const minimumIssue=!meetsCombatAmmunitionMinimum(p,item,result.family)&&ammunitionMinimumIssue(p,item);if(minimumIssue)return {dps:null,aggregateDps:null,reason:minimumIssue};
  if(!canEquip(item,p)){
   const requirements=itemRequirements(item),missing=requirements&&Object.entries(requirements).filter(([skill,level])=>(p.levels[skill]??0)<level).map(([skill,level])=>skill+' '+level);
   return {dps:null,aggregateDps:null,reason:missing?'Requires '+missing.join(', ')+'.':'Unreviewed skill requirements are disabled.'};
  }
  if(rebuildsWeapons||!result.supported&&(!!result.missingEquipment||!!result.ammunitionMinimum)){
   // Mirror Use item without mutating the character. Explicit pins survive;
   // optional off-hands, armour and attack style follow the same bounded search.
   const family=result.family as Family,pins={...p.gearOverrides?.[record.id]?.[family],[slot]:item.id};
   if(slot==='weapon'){
    if(ammoId)pins.ammo=ammoId;else delete pins.ammo;
    if(item.isTwoHanded)delete pins.shield;
   }
   const preview={...p,gearOverrides:{...p.gearOverrides,[record.id]:{...p.gearOverrides?.[record.id],[family]:pins}}};
   const priority=result.armourPriority??fightPlan(record,form,state,location).defence;
   const best=bestOwnedGear(preview,record,form,{...state,approach:(family+'-'+priority) as GuideState['approach']},location,priority);
   return best.supported?{...preference(best),dps:best.dps,aggregateDps:best.aggregateDps??best.dps,equipmentWarnings:best.equipmentWarnings,reason:best.style.type+' / '+best.style.stance+(best.spell?' / '+best.spell:'')+'. Equipped setup preview; other unpinned slots re-optimised'+(ammoId?' with '+equipmentItem(ammoId)!.name:'')+'.'+areaNote}:{dps:null,aggregateDps:null,reason:best.reason,pendingEquipment:!!best.missingEquipment,equipmentWarnings:best.equipmentWarnings};
  }
  const loadout={...result.loadout,[slot]:item.id};
  if(rangedWeapon){if(ammoId)loadout.ammo=ammoId;else delete loadout.ammo;}
  const weapon=equipmentItem(loadout.weapon||0),ammo=equipmentItem(loadout.ammo||0);
  const removeShield=slot==='weapon'&&weapon?.isTwoHanded&&loadout.shield;
  if(removeShield)delete loadout.shield;
  if(weapon?.isTwoHanded&&loadout.shield)return {dps:null,aggregateDps:null,reason:'Two-handed weapon conflicts with the equipped off-hand. Other slots are held fixed.'};
  if(ammo&&weapon&&!usableAmmo(weapon,ammo,result.family))return {dps:null,aggregateDps:null,reason:'Ammunition is incompatible with this weapon/style.'};
  if(cap&&kitValue(loadout)>cap)return {dps:null,aggregateDps:null,reason:'This setup exceeds the Wilderness equipment budget.'};
  const styles=slot==='weapon'?weaponStylesForFamily(item,result.family).filter(s=>!/defensive|longrange/i.test(s.stance)):[result.style];
  if(slot==='weapon'&&result.family==='magic'&&p.spellOverrides?.[record.id]&&/Powered/i.test(item.category))return {dps:null,aggregateDps:null,reason:'This powered staff uses its built-in spell. Select Automatic spell to use it.'};
  const spells=slot==='weapon'&&result.family==='magic'&&!/Powered/i.test(item.category)?candidateSpells(p,item,record):[slot==='weapon'?null:result.spell];
  let best:CombatResult|undefined,issue='No attack style in the selected combat family.';
  for(const style of styles)for(const spell of spells){
   const trial=applyAreaDamage(calculateCombat(p,record,form,{...loadout},style,spell,state.onTask,isWildernessCombat(record,location),false),record,location,state.stackSize);
   if(!trial.supported){issue=trial.reason;continue;}
   if(!best||(trial.aggregateDps??trial.dps)>(best.aggregateDps??best.dps))best=trial;
  }
  return best?{...preference(best),dps:best.dps,aggregateDps:best.aggregateDps??best.dps,equipmentWarnings:equipmentRequirementWarnings(record,location,required,best.loadout),reason:(slot==='weapon'?best.style.type+' / '+best.style.stance+(best.spell?' / '+best.spell:'')+'. '+(rangedWeapon?(ammo?'With '+ammo.name+'. ':'No external ammunition needed. ')+(removeShield?(required.shield?'Required':'Optional')+' off-hand removed for this two-handed weapon. ':''):'')+'Best supported attack/spell within '+result.family+'; remaining gear held fixed.':'Other slots, attack style and spell held fixed.')+areaNote}:{dps:null,aggregateDps:null,reason:issue};
 };
 const actualOwned=new Set(ownedItems(p).map(item=>item.id));
 const relevant=(item:EquipmentItem)=>combatCandidate(item,required[item.slot]?.(item));
 const permitted=(item:EquipmentItem)=>meetsCombatAmmunitionMinimum(p,item,result.family);
 const selectedMinimumValid=Object.values(result.loadout).every(id=>{const item=equipmentItem(id!);return !item||permitted(item);});
 const combatItems=availableItems(p).filter(item=>relevant(item)&&permitted(item)&&(!cap||gearValue(item.id)<=cap));
 const available=combatItems.filter(item=>slot!=='weapon'||weaponSupportsFamily(item,result.family)),usable=combatItems.filter(item=>canEquip(item,p));
 const currentWeapon=equipmentItem(result.loadout.weapon||0);
 const currentAmmo=equipmentItem(result.loadout.ammo||0);
 const selectedWeaponAmmo=currentWeapon&&currentAmmo&&isWeaponAmmunition(currentWeapon,currentAmmo)?currentAmmo.id:undefined;
 const owned=rangedWeapon?rangedWeaponCandidates(available.filter(item=>item.slot==='weapon'),item=>canEquip(item,p),selectedId):slot==='ammo'&&isBlowpipe(currentWeapon)?available.filter(item=>usableAmmo(currentWeapon,item,'ranged')):available.filter(item=>item.slot===slot),selectedItem=equipmentItem(selectedId);
 const items=selectedItem&&relevant(selectedItem)&&(slot!=='weapon'||weaponSupportsFamily(selectedItem,result.family))&&!owned.some(item=>item.id===selectedId)?[selectedItem,...owned]:owned;
 const measure=(item:EquipmentItem):GearComparisonRow[]=>{
  const ammoOptions:(number|undefined)[]=rangedWeapon?rangedAmmoCandidates(usable,item,i=>allowedAmmunition(record,i)).map(ammo=>ammo.id):[undefined];
  if(rangedWeapon&&item.id===selectedId&&selectedWeaponAmmo&&!ammoOptions.includes(selectedWeaponAmmo))ammoOptions.unshift(selectedWeaponAmmo);
  return (ammoOptions.length?ammoOptions:[undefined]).map(ammoId=>{
  const selected=item.id===selectedId&&(!rangedWeapon||ammoId===selectedWeaponAmmo),value=selected&&result.supported&&selectedMinimumValid&&[item,...(rangedWeapon&&selectedWeaponAmmo?[equipmentItem(selectedWeaponAmmo)!]:[])].every(permitted)?{...preference(result),dps:result.dps,aggregateDps:result.aggregateDps??result.dps,equipmentWarnings:equipmentRequirementWarnings(record,location,required,result.loadout),reason:'Equipped recommendation.'}:evaluate(item,ammoId);
  return {id:item.id,name:equipmentDisplayName(item),ammoId,selected,requiresEquipmentOverride:overridesRequiredEquipment(record,required,slot,item),owned:actualOwned.has(item.id)&&(!ammoId||actualOwned.has(ammoId)),...value,delta:!result.supported||value.dps===null?null:value.dps-result.dps,prayer:item.bonuses.prayer,defensive:{...item.defensive},defence:defenceScore(item,form)};
  });
 };
 const missingRequirement=result.missingEquipment===slot?requirementDescription(record,slot,location):undefined;
 const finish=(entries:GearComparisonRow[],preview=false):GearComparison=>{
 const rows=[...entries].sort((a,b)=>compareGearRows(a,b,result.armourPriority));
 const filtered=preview?{rows}:filterStrictUpgrades(rows,p.assumeAllGear===true);
 let explanation=reason;
 if(!preview&&!p.gearOverrides?.[record.id]?.[result.family as Family]?.[slot]&&!required[slot]&&!fallback&&result.source!=='example'){
  const bestAlternative=rows.filter(row=>!row.selected&&row.dps!==null&&!row.equipmentWarnings?.length).sort((a,b)=>(b.preferenceScore??b.aggregateDps??0)-(a.preferenceScore??a.aggregateDps??0))[0];
  explanation+=!bestAlternative?' No other available item has a supported comparison without equipment warnings.':(bestAlternative.preferenceScore??bestAlternative.aggregateDps??0)>combatPreferenceScore(p,result)+1e-10?' A '+(rebuildsWeapons?'rebuilt weapon setup':rangedWeapon?'weapon/ammo combination':'one-slot swap')+' with '+bestAlternative.name+' scores higher; the bounded search missed this alternative.':' Best usable alternative: '+bestAlternative.name+' ('+bestAlternative.dps!.toFixed(3)+' single-target DPS).';
 }
 return {...filtered,missingRequirement,prayerDpsValue:prayerDpsValue(p),ammunitionPolicy:result.family==='ranged',armourPriority:result.armourPriority,slot,selectedId,reason:explanation,rebuildsWeapons,assumed:p.assumeAllGear===true,context:(p.assumeAllGear?'All gear assumed · ':'')+record.name+' / '+form.label+' · '+(location?.name||'default location'),notes:'Cosmetic and skilling-only gear without beneficial combat bonuses or a reviewed combat effect is omitted. Required protection and zero-stat combat effects are retained; this does not change bank records. DPS is the whole setup with this item, not damage attributable to the item alone. Defence relevance uses '+defenceBasis(form)+' for '+(form['attack style']||'unknown attack style: all five bonuses')+'. Hybrid attacks use the defence they roll against, not their protection prayer. Multiple relevant types are averaged equally; attack frequency and damage taken are not modelled. Weapon alternatives are filtered to the selected combat family; generic manual casting and incidental staff bash attacks are excluded. Alternatives are available gear in this slot; assumed gear is not a bank-ownership claim. Quest/diary item unlocks and charges still need review. '+(rebuildsWeapons?'Weapon rows preview the same bounded rebuild as Use item: your other explicit choices remain pinned, and unpinned armour/off-hands are re-optimised. ':'Other gear is held fixed; ')+'Ranged weapons use compatible available ammunition and remove an optional off-hand for two-handed weapons. Poisoned and unpoisoned darts/knives with identical combat stats share one attack-DPS row; poison damage is not included. Your shown variant is retained. The best usable ordinary Rune-or-lower crossbow is retained alongside Dragon/higher and distinct ammunition families. Bows evaluate every available compatible arrow tier, including seeking arrows; attack-equivalent poison/fire variants share a candidate while your shown arrow is retained. Crossbows evaluate their strongest non-enchanted bolt by Ranged strength plus every available compatible enchanted bolt; blowpipes load their strongest compatible unpoisoned dart. Two-handed weapon swaps remove an optional off-hand in every combat style; missing creature protection is flagged with an equipment warning. Weapon swaps try supported attacks/spells within the chosen combat family. Reviewed permanent stat gear with a strict usable upgrade is hidden by default: no worse combat bonuses, speed, weight or setup DPS, with at least one improvement. Weapons must preserve attack reach, attack styles and every compatible ammunition option. Unknown/special utility, protection, set effects, charges, consumables and the shown item are retained. Expand the hidden items to make an intentional downgrade. After the shown setup, rows rank by '+(prayerDpsValue(p)>0?'preference score (aggregate DPS + prayer allowance)':'aggregate DPS')+', then '+priority+'.'+(rebuildsWeapons?'':' A complete rebuild may produce a different ranking.')};
 };
 const needsOverride=(item:EquipmentItem)=>item.id!==selectedId&&overridesRequiredEquipment(record,required,slot,item);
 return {items,measure,finish,needsOverride};
}
