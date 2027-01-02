import {maxedKit,type GearChoice} from './maxed-kits';
import {gearValue,kitValue,budgetSeed,priceDate} from './wilderness-budget';
import {ammunitionMinimumIssue,ammunitionMinimumKey,meetsCombatAmmunitionMinimum} from './ammunition-minimum';
import {combatPreferenceScore,prayerDpsValue,prayerCandidates,loadoutPrayer} from './prayer-preference';
import {isElementalAmulet} from './elemental-spells';
import {combatCandidate} from './combat-impact';
import {ordinaryCombatEquipment} from './item-eligibility';
import {withoutStrictUpgrades} from './strict-upgrades';
import {canonicalId} from '../../vendor/osrs-dps/runtime.js';
import {allowedAmmunition,leafyWeapon,specialistWeapon} from './encounter-weapons';
import {weaponSupportsFamily,weaponStylesForFamily} from './weapon-family';
import {availableItems} from './availability';
import {isBlowpipe,isCrossbow,rangedWeaponCandidates,rangedAmmoSlotCandidates,isWeaponAmmunition,usableAmmo} from './ranged';
export {usableAmmo} from './ranged';
import {fightPlan} from '../guide/model';
import {fallbackArmour,compareLoadoutSustain,defenceBasis,type ArmourPriority,type ArmourContext} from './armour';
import {applyAreaDamage,podSize} from './area-damage';
import {automaticRequirements,equipmentRequirementWarnings,requirementDescription} from './gear-requirements';
import type {Profile} from '../domain/types';
import type {GuideRecord,GuideForm,GuideState,LocationPlan,GearSet,Family} from '../guide/types';
import type {CombatResult,CombatStyle,EquipmentItem,EquipmentSlot,Loadout} from './types';
import {EQUIPMENT_SLOTS} from './types';
import {canEquip,itemForLabel,equipmentItem,slotNames} from './equipment';
import {calculateCombat,emptyCombat,isWildernessCombat,candidateSpells} from './calculate';
import {encounter,styleRestriction} from '../guide/encounters';
import {defaultCombat} from '../state/bank';
import art from '../ui/item-art.json';
import {CombatCacheStore,combatCacheIdentity,type CombatCacheSnapshot} from './cache';

const cache=new CombatCacheStore();
let cacheObserver:((identity:string,key:string,result:CombatResult)=>void)|undefined;
let reuseObserver:((identity:string,key:string)=>void)|undefined;
export function observeCombatCache(observer:typeof cacheObserver,reuse?:typeof reuseObserver):void{
 cacheObserver=observer;reuseObserver=reuse;
}
export function restoreCombatCache(p:Profile,snapshot?:CombatCacheSnapshot):void{cache.restore(combatCacheIdentity(p),snapshot);}
export function hasOwnedGear(identity:string,key:string):boolean{return cache.has(identity,key);}
export function clearCombatCache():void{cache.clear();}
export function requirementSlots(record:GuideRecord,state:GuideState,location?:LocationPlan,p?:Profile):Partial<Record<EquipmentSlot,(i:EquipmentItem)=>boolean>>{
 const m=encounter(record),slots:Partial<Record<EquipmentSlot,(i:EquipmentItem)=>boolean>>={};
 if(m.shield)slots.shield=i=>m.shield!.some(n=>n.toLowerCase()===i.name.toLowerCase())||m.shield!.includes('Lit bug lantern')&&i.id===7053&&i.version==='Lit'||!!m.dragonfire&&['Anti-dragon shield','Dragonfire shield','Dragonfire ward'].includes(i.name)||!!m.wyvern&&['Elemental shield','Mind shield','Ancient wyvern shield'].includes(i.name);
 if(m.cape)slots.cape=i=>i.name.toLowerCase()===m.cape!.toLowerCase();
 if(m.head)slots.head=i=>i.name.toLowerCase()===m.head!.toLowerCase()||/slayer helmet/i.test(i.name);
 if(m.neck)slots.neck=i=>i.name.toLowerCase()===m.neck!.toLowerCase();
 if(m.boots)slots.feet=i=>i.name.toLowerCase()===m.boots!.toLowerCase();
 if(needsHeatProtection(p,location))slots.feet=i=>/boots of (stone|brimstone)|granite boots/i.test(i.name);
 if(m.shayzien)for(const slot of ['head','body','legs','hands','feet'] as const)slots[slot]=i=>/shayzien.*\(5\)/i.test(i.name);
 if(m.shayzien&&p?.diaries.kourend===1)slots.head=i=>/shayzien.*\(5\)|slayer helmet/i.test(i.name);
 if(['turoth','kurask'].includes(record.id))slots.weapon=leafyWeapon;
 if(['vyrewatch-sentinel','venator'].includes(record.id))slots.weapon=i=>/blisterwood|sunspear/i.test(i.name);
 if(record.id==='chompy-bird')slots.weapon=i=>/ogre bow/i.test(i.name);
 if(record.id==='lobstrosity'){slots.weapon=i=>/trident|brine sabre|dragon harpoon/i.test(i.name);slots.shield=()=>false;}
 return slots;
}
const score=(item:EquipmentItem,family:string)=>family==='melee'?item.bonuses.str*5+Math.max(item.offensive.stab,item.offensive.slash,item.offensive.crush):family==='ranged'?item.bonuses.ranged_str*5+item.offensive.ranged:item.bonuses.magic_str*30+item.offensive.magic;
function slotCandidates(items:EquipmentItem[],family:string,context?:ArmourContext,prayerValue=0):EquipmentItem[]{
 const sorted=items.sort((a,b)=>score(b,family)-score(a,family)||a.id-b.id);
 // Task multipliers and elemental base-hit effects can outweigh raw bonuses.
 const specialists=sorted.filter(i=>/slayer helmet|black mask|salve amulet|berserker necklace/i.test(i.name)||family==='magic'&&isElementalAmulet(i));
 return [...new Map([...sorted.slice(0,8),...prayerCandidates(sorted,prayerValue),...specialists,...(context&&items.some(i=>i.slot!=='weapon'&&i.slot!=='ammo')?fallbackArmour(items,context).slice(0,1):[])].map(i=>[i.id,i])).values()];
}
function setItemLookup(owned:EquipmentItem[]){
 const byName=new Map<string,EquipmentItem|undefined>();
 return (name:string)=>{
  if(!byName.has(name)){
   const base=itemForLabel(name);
   const id=base&&canonicalId(base.id);
   byName.set(name,owned.find(i=>base?canonicalId(i.id)===id:i.name.toLowerCase()===name.toLowerCase()));
  }
  return byName.get(name);
 };
}
function setSeeds(base:Loadout,findItem:ReturnType<typeof setItemLookup>,required:Partial<Record<EquipmentSlot,(i:EquipmentItem)=>boolean>>,family:string,weapon:EquipmentItem):Loadout[]{
 const result=[base];
 const add=(names:string[])=>{
  // Assumed gear and imported banks can retain a dyed/used equivalent instead
  // of the base name. Use the engine's explicit identity, never name guessing.
  const items=names.map(findItem);
  if(items.some(item=>!item))return;
  if(items.some(item=>required[item!.slot]&&!required[item!.slot]!(item!)))return;
  result.push({...base,...Object.fromEntries(items.map(item=>[item!.slot,item!.id]))});
 };
 const helmet=family==='melee'?'Void melee helm':family==='ranged'?'Void ranger helm':'Void mage helm';
 add([helmet,'Void knight top','Void knight robe','Void knight gloves']);
 add([helmet,'Elite void top','Elite void robe','Void knight gloves']);
 if(/Bow of faerdhinen|Crystal bow/i.test(weapon.name)){add(['Crystal helm','Crystal body','Crystal legs']);add(['Crystal body','Crystal legs']);add(['Slayer helmet (i)','Crystal body','Crystal legs']);add(['Black mask (i)','Crystal body','Crystal legs']);}
 if(family==='melee')add(['Obsidian helmet','Obsidian platebody','Obsidian platelegs','Berserker necklace']);
 if(weapon.name==='Eclipse atlatl')add(['Eclipse Moon helm','Eclipse Moon chestplate','Eclipse Moon tassets']);
 if(weapon.name==='Dual macuahuitl')add(['Blood Moon helm','Blood Moon chestplate','Blood Moon tassets']);
 return result;
}
function needsHeatProtection(p?:Profile,location?:LocationPlan):boolean{
 return !!location&&/karuulm/i.test(location.name)&&p?.diaries.kourend!==1;
}
// Different entrances can share a search. Keep route-specific notes out of the stored result.
export function ownedCacheKey(p:Profile,record:GuideRecord,form:GuideForm,state:GuideState,location?:LocationPlan,priority?:ArmourPriority):string{
 const mode=priority??fightPlan(record,form,state,location).defence;
 const family=state.approach==='auto'?'auto':state.approach.split('-')[0];
 return JSON.stringify([record.id,form.id,family,ammunitionMinimumKey(p,family),mode,state.onTask,isWildernessCombat(record,location),location?.wilderness?p.combat?.wildernessBudget||0:0,podSize(record,location,state.stackSize),needsHeatProtection(p,location),family==='auto'?p.gearOverrides?.[record.id]:p.gearOverrides?.[record.id]?.[family as Family],family==='auto'||family==='magic'?p.spellOverrides?.[record.id]:undefined]);
}
function forLocation(result:CombatResult,p:Profile,record:GuideRecord,state:GuideState,location?:LocationPlan):CombatResult{
 if(!result.supported)return result;
 const copy=applyAreaDamage(result,record,location,state.stackSize);
 copy.equipmentWarnings=equipmentRequirementWarnings(record,location,requirementSlots(record,state,location,p),copy.loadout);
 copy.notes.push(...copy.equipmentWarnings);
 return copy;
}
let deferredObserver:((key:string,hit:boolean)=>void)|undefined;
export function observeDeferredGear(observer?:typeof deferredObserver):void{deferredObserver=observer;}
export function cachedOwnedGear(p:Profile,record:GuideRecord,form:GuideForm,state:GuideState,location?:LocationPlan,priority?:ArmourPriority):CombatResult|undefined{
 const key=ownedCacheKey(p,record,form,state,location,priority),saved=cache.get(combatCacheIdentity(p),key);
 deferredObserver?.(key,!!saved);
 return saved&&forLocation(saved,p,record,state,location);
}
export function bestOwnedGear(p:Profile,record:GuideRecord,form:GuideForm,state:GuideState,location?:LocationPlan,priority?:ArmourPriority):CombatResult{
 const signature=combatCacheIdentity(p),key=ownedCacheKey(p,record,form,state,location,priority);
 const saved=cache.get(signature,key);
 if(saved){reuseObserver?.(signature,key);return forLocation(saved,p,record,state,location);}
 const choice=p.assumeAllGear&&maxedKit(p.id,signature,key);
 const selected=choice?finishChoice(p,record,form,state,location,priority,choice):undefined;
 const result=selected?.supported?selected:search(p,record,form,state,location,priority);
 cache.put(signature,key,result);cacheObserver?.(signature,key,structuredClone(result));return forLocation(result,p,record,state,location);
}
function search(p:Profile,record:GuideRecord,form:GuideForm,state:GuideState,location?:LocationPlan,priority?:ArmourPriority):CombatResult{
 const requestedFamily=state.approach==='auto'?undefined:state.approach.split('-')[0] as Family;
 const restriction=requestedFamily&&styleRestriction(record,requestedFamily);if(restriction)return emptyCombat(restriction);
 if(!p.bank&&!p.assumeAllGear)return emptyCombat('Import bank/equipment files or add your owned gear first.');
 const config=p.combat??defaultCombat(),requirements=requirementSlots(record,state,location,p),m=encounter(record);
 const relevant=(item:EquipmentItem)=>ordinaryCombatEquipment(item)&&combatCandidate(item,requirements[item.slot]?.(item));
 const cap=location?.wilderness?config.wildernessBudget||0:0;
 const eligible=availableItems(p).filter(i=>canEquip(i,p)&&relevant(i)&&(!cap||gearValue(i.id)<=cap));
 const mode=priority??fightPlan(record,form,state,location).defence;
 const allowed=m.allowed||['melee','ranged','magic'],requested=state.approach==='auto'?null:state.approach.split('-')[0];
 const filteredAmmo=eligible.some(item=>!meetsCombatAmmunitionMinimum(p,item,requested??'ranged'));
 const selectedSpell=p.spellOverrides?.[record.id];
 let best:CombatResult={...emptyCombat((selectedSpell&&requested!=='melee'&&requested!=='ranged'?'Selected spell '+selectedSpell+': no compatible usable autocasting setup. Check Magic level, spellbook and pinned weapon choices. ':'')+(cap?'Wilderness limit '+cap.toLocaleString()+' GP excludes unpriced or over-budget equipment. ':'')+'No compatible usable weapon/ammo setup was found. Check levels, spellbook and required protection.'+(filteredAmmo?' Ammunition below your minimum is excluded. Review Minimum ammunition in Settings or add compatible higher-tier ammunition.':'')),family:requested??'melee',ammunitionMinimum:filteredAmmo};
 const prayerValue=prayerDpsValue(p),rank=(r:CombatResult)=>combatPreferenceScore(p,r);
 const sustain=(a:Loadout,b:Loadout,context:ArmourContext)=>(prayerValue>0?loadoutPrayer(a)-loadoutPrayer(b):0)||compareLoadoutSustain(a,b,context);
 for(const family of requested?[requested]:allowed){
  if(!allowed.includes(family as 'melee'|'ranged'|'magic'))continue;
  const recorded=p.gearOverrides?.[record.id]?.[family as Family]||{};
  const pins:Loadout=Object.fromEntries(Object.entries(recorded).filter(([,id])=>{const item=equipmentItem(id);return !item||relevant(item);}).map(([slot,id])=>[slot,equipmentItem(id)?.id??id]));
  const minimumPin=Object.values(pins).map(id=>equipmentItem(id!)).filter((item):item is EquipmentItem=>!!item).find(item=>!meetsCombatAmmunitionMinimum(p,item,family));
  if(minimumPin){const issue={...emptyCombat(ammunitionMinimumIssue(p,minimumPin)!,pins),family,ammunitionMinimum:true};if(requested)return issue;if(!best.supported)best=issue;continue;}
  const permitted=eligible.filter(item=>meetsCombatAmmunitionMinimum(p,item,family));
  const owned=cap?permitted:withoutStrictUpgrades(permitted,item=>Object.values(pins).includes(item.id)||!!requirements[item.slot]?.(item));
  const invalid=Object.entries(pins).find(([slot,id])=>{const item=owned.find(i=>i.id===id);return !item||item.slot!==slot&&!(slot==='ammo'&&item.slot==='weapon')||slot==='weapon'&&!weaponSupportsFamily(item,family);});
  if(invalid){if(requested)return emptyCombat('Saved '+slotNames[invalid[0] as EquipmentSlot]+' choice is no longer usable.'+(cap?' Check the Wilderness equipment budget. ':'')+' Reset this style’s gear choices or update your bank.');continue;}
  const required=automaticRequirements(requirements,pins),forced:Loadout={};
  let missing:CombatResult|undefined;
  for(const [slot,accept]of Object.entries(required)){
   if(slot==='shield'&&record.id==='lobstrosity')continue;
   const choices=owned.filter(i=>i.slot===slot&&accept(i));
   if(!choices.length){missing={...emptyCombat((cap?'Check the Wilderness budget. Unpriced and unaffordable gear is excluded. ':'')+'Missing usable required '+slotNames[slot as EquipmentSlot]+': '+requirementDescription(record,slot as EquipmentSlot,location)+'.',{...forced,...pins}),family,missingEquipment:slot as EquipmentSlot};break;}
   if(cap)choices.sort((a,b)=>gearValue(a.id)-gearValue(b.id));
   forced[slot as EquipmentSlot]=choices[0].id;
  }
  if(missing){missing.equipmentWarnings=equipmentRequirementWarnings(record,location,requirements,missing.loadout);if(requested)return missing;if(!best.supported)best=missing;continue;}
  const context:ArmourContext={family:family as Family,priority:mode,form};
  const candidates=owned.filter(i=>(!pins.weapon||i.id===pins.weapon)&&i.slot==='weapon'&&(!required.weapon||required.weapon(i))&&(!required.shield||!i.isTwoHanded)&&weaponSupportsFamily(i,family)).sort((a,b)=>(score(b,family)+320)/(b.speed||4)-(score(a,family)+320)/(a.speed||4));
  const retained=pins.weapon?candidates:family==='ranged'?rangedWeaponCandidates(candidates):candidates;
  const specialists=retained.filter(i=>specialistWeapon(i)||isCrossbow(i)||isBlowpipe(i)||/Powered/i.test(i.category)||/Twisted bow|faerdhinen|Scythe|fang|Arclight|Emberlight|Darklight|Silverlight|Scorching bow|Purging staff|Dragon hunter|Keris|Inquisitor.s mace|rat|Bone (mace|staff|shortbow)|leaf-bladed|obsidian|toktz/i.test(i.name)||m.weapon?.some(n=>n.toLowerCase()===i.name.toLowerCase()));
  const weapons=[...new Map([...retained.slice(0,12),...prayerCandidates(retained,prayerValue),...specialists].map(i=>[i.id,i])).values()];
  const shortlist:CombatResult[]=[];
  const findItem=setItemLookup(owned);
  const locked=new Set([...Object.keys(pins),...Object.keys(required)]);
  // Preliminary scores only. The final TTK and ramping weapons still use the
  // full distribution. Slot order is stable even after removing and re-adding gear.
  const scores=new Map<string,CombatResult>();
  const wilderness=isWildernessCombat(record,location);
  const evaluate=(loadout:Loadout,style:CombatStyle,spell:string|null)=>{
   const key=JSON.stringify([style,spell,...EQUIPMENT_SLOTS.map(slot=>loadout[slot])]);
   const saved=scores.get(key);
   if(saved)return saved;
   const value=cap&&kitValue(loadout)>cap?emptyCombat('Wilderness equipment budget exceeded.'):
    applyAreaDamage(calculateCombat(p,record,form,loadout,style,spell,state.onTask,wilderness,false),record,location,state.stackSize);
   scores.set(key,value);
   return value;
  };
  // Armour choices depend on the style, incoming attacks and requirements.
  // Projectiles still need to be checked against each individual weapon.
  const armour=new Map<EquipmentSlot,EquipmentItem[]>();
  const choices=(slot:EquipmentSlot,weapon:EquipmentItem)=>{
   if(pins[slot])return owned.filter(i=>i.id===pins[slot]);
   if(slot==='ammo'&&family==='ranged')return rangedAmmoSlotCandidates(owned,weapon,i=>allowedAmmunition(record,i));
   const saved=armour.get(slot);
   if(saved)return saved;
   const pool=owned.filter(i=>i.slot===slot&&(!required[slot]||required[slot]!(i))&&(slot!=='ammo'||usableAmmo(weapon,i,family)));
   const items=slotCandidates(pool,family,context,prayerValue);
   if(slot!=='ammo')armour.set(slot,items);
   return items;
  };
  for(const weapon of weapons){
   if(family==='magic'&&p.spellOverrides?.[record.id]&&/Powered/i.test(weapon.category))continue;
   if(weapon.isTwoHanded&&pins.shield)continue;
   if(pins.ammo&&!usableAmmo(weapon,equipmentItem(pins.ammo)!,family))continue;
   const loadout:Loadout={...forced,...pins,weapon:weapon.id};
   for(const slot of EQUIPMENT_SLOTS){
    if(slot==='weapon'||forced[slot]||pins[slot]||slot==='shield'&&(weapon.isTwoHanded||record.id==='lobstrosity'))continue;
    const items=choices(slot,weapon);if(items.length)loadout[slot]=items[0].id;
   }
   const styles=weaponStylesForFamily(weapon,family).filter(s=>!/defensive|longrange/i.test(s.stance));
   const spells=family==='magic'&&!/Powered/i.test(weapon.category)?candidateSpells(p,weapon,record):[null];
   let seed=emptyCombat('No damaging style for this weapon.');
   const ammo=(isCrossbow(weapon)||isBlowpipe(weapon))?choices('ammo',weapon):[undefined];
   for(const initial of setSeeds(loadout,findItem,required,family,weapon).filter(seed=>Object.entries(pins).every(([slot,id])=>seed[slot as EquipmentSlot]===id)))for(const ammunition of ammo)for(const style of styles)for(const spell of spells){
    const equipped=ammunition?{...initial,ammo:ammunition.id}:initial;
    const value=evaluate(cap?budgetSeed(equipped,locked,cap):equipped,style,spell);if(value.supported&&(rank(value)>rank(seed)||prayerValue>0&&Math.abs(rank(value)-rank(seed))<1e-10&&sustain(value.loadout,seed.loadout,context)>0))seed=value;
   }
   if(seed.supported)shortlist.push(seed);
  }
  // Screen every retained weapon/spell first, then refine four finalists. This
  // avoids thousands of full slot searches for obviously weaker weapons.
  const ordered=shortlist.sort((a,b)=>rank(b)-rank(a));
  // The opening attacks matter on short fights. Re-score a ramping axe with
  // the full hit distribution before comparing it with other finalists.
  const ramping=p.combat?.soulMode&&p.combat.soulMode!=='fixed';
  for(let seed of ordered.filter((s,i)=>i<4||ramping&&equipmentItem(s.loadout.weapon!)?.name==='Soulreaper axe')){
   const weapon=equipmentItem(seed.loadout.weapon!)!;
   for(let pass=0;pass<2;pass++)for(const slot of EQUIPMENT_SLOTS){
    if(slot==='weapon'||pins[slot]||slot==='shield'&&(weapon.isTwoHanded||record.id==='lobstrosity'))continue;
    // Utility was chosen once by prayer bonus; it is not a DPS search dimension.
    if(slot==='ammo'&&family==='ranged'&&(!seed.loadout.ammo||!isWeaponAmmunition(weapon,equipmentItem(seed.loadout.ammo)!)))continue;
    for(const item of [...(required[slot]?[]:[undefined]),...choices(slot,weapon)]){
     const trial={...seed.loadout};if(item)trial[slot]=item.id;else delete trial[slot];
     const value=evaluate(trial,seed.style,seed.spell);
     if(value.supported&&(rank(value)>rank(seed)+1e-10||Math.abs(rank(value)-rank(seed))<1e-10&&sustain(value.loadout,seed.loadout,context)>0))seed=value;
    }
   }
   seed=completeArmour(seed,owned,{...required,...Object.fromEntries(Object.keys(pins).map(slot=>[slot,()=>true]))},context,evaluate,prayerValue>0?rank:undefined);
   if(ramping&&weapon.name==='Soulreaper axe'){
    const exact=calculateCombat(p,record,form,seed.loadout,seed.style,seed.spell,state.onTask,isWildernessCombat(record,location));
    if(exact.supported)seed=applyAreaDamage(exact,record,location,state.stackSize);
   }
   if(rank(seed)>rank(best)||Math.abs(rank(seed)-rank(best))<1e-10&&sustain(seed.loadout,best.loadout,context)>0)best=seed;
  }
 }
 if(!best.supported)return best;
 return finishChoice(p,record,form,state,location,priority,best);
}
function finishChoice(p:Profile,record:GuideRecord,form:GuideForm,state:GuideState,location:LocationPlan|undefined,priority:ArmourPriority|undefined,best:GearChoice):CombatResult{
 const mode=priority??fightPlan(record,form,state,location).defence;
 const config=p.combat??defaultCombat(),m=encounter(record),requirements=requirementSlots(record,state,location,p);
 const relevant=(item:EquipmentItem)=>ordinaryCombatEquipment(item)&&combatCandidate(item,requirements[item.slot]?.(item));
 const cap=location?.wilderness?config.wildernessBudget||0:0;
 const prayerValue=prayerDpsValue(p),rank=(r:CombatResult)=>combatPreferenceScore(p,r);
 const result=calculateCombat(p,record,form,best.loadout,best.style,best.spell,state.onTask,isWildernessCombat(record,location));
 const savedChoices=p.gearOverrides?.[record.id]?.[result.family as Family];

 if(savedChoices&&Object.values(savedChoices).some(id=>{const item=equipmentItem(id!);return item&&!relevant(item);}))result.notes.push('Saved choices without combat benefit in this encounter were ignored. The bank and saved choices are unchanged; reset this style to clear those choices.');
 if(savedChoices)result.notes.push('Combat-relevant saved gear choices for this creature/style are held fixed; remaining slots are optimised automatically. Reset gear choices to restore automatic selection.');
 if(cap)result.notes.push('Wilderness kit '+kitValue(result.loadout).toLocaleString()+' / '+cap.toLocaleString()+' GP at '+priceDate+' prices. Counts 100 projectiles. Supplies, charges, protected items and death rules excluded.');
 if(prayerValue>0){const scored=applyAreaDamage(result,record,location,state.stackSize);result.notes.push('Prayer preference: '+prayerValue+' DPS per net prayer bonus. Recommendation score = '+(scored.aggregateDps??scored.dps).toFixed(3)+' actual '+((scored.targets??1)>1?'aggregate ':'')+'DPS + '+loadoutPrayer(result.loadout)+' total prayer x '+prayerValue+' = '+rank(scored).toFixed(3)+'. Preference score is not damage; displayed DPS and kill time use the actual setup. Pinned gear and required protection remain in force.');}
 result.armourPriority=mode;result.armourFallback=best.armourFallback?.slice();
 result.notes.push('Armour defence ranking: '+defenceBasis(form)+' for '+(form['attack style']||'unknown attack style')+'. Multiple relevant defence types are averaged equally; attack frequencies and damage taken are not modelled.');
 if(best.armourFallback?.length)result.notes.push('Armour fallback ('+(mode==='prayer'?'prayer bonus first':'defence against listed attacks first')+'): '+best.armourFallback.map(slot=>slotNames[slot]+' / '+equipmentItem(result.loadout[slot]!)!.name).join('; ')+'. These slots were not DPS upgrades. Displayed DPS and kill time include the selected armour and any accuracy penalties.');
 const emptyArmour=(['body','legs'] as const).filter(slot=>!result.loadout[slot]);
 if(emptyArmour.length)result.notes.push('No compatible wearable owned armour is available for: '+emptyArmour.map(slot=>slotNames[slot]).join(', ')+'. Check bank quantities, levels and unreviewed item requirements.');
 result.notes.push('Best found by a bounded search: weapon/spell screening, full-set seeds and two slot passes for four finalists per style. Automatic protection is retained unless explicitly overridden; compatible ammunition is preserved. Not a global optimum proof.',p.assumeAllGear?'All ordinary-game equipment is assumed available for this scenario; this is not an imported bank. Runes, ammunition and charges are assumed replenishable.':'Owned quantities indicate availability. Replenishable runes, ammunition and charges are assumed; item quest/diary unlocks need review.');
 if(config.allowUnknownRequirements)result.notes.push('Unreviewed equipment skill requirements accepted by your setting.');
 if(m.boss||m.hybrid)result.notes.push('Encounter/phase DPS only; configured hunter timing is retained.');
 return result;
}
function completeArmour(seed:CombatResult,owned:EquipmentItem[],required:Partial<Record<EquipmentSlot,(i:EquipmentItem)=>boolean>>,context:ArmourContext,evaluate:(loadout:Loadout,style:CombatStyle,spell:string|null)=>CombatResult,rank?:((result:CombatResult)=>number)):CombatResult{
 const fallback:EquipmentSlot[]=[];
 for(const slot of ['body','legs'] as const){
  if(required[slot])continue;
  const bare={...seed.loadout};delete bare[slot];
  const unarmoured=evaluate(bare,seed.style,seed.spell);
  if(!unarmoured.supported||seed.dps>unarmoured.dps+1e-10)continue;
  for(const item of fallbackArmour(owned.filter(i=>i.slot===slot),context)){
   const value=evaluate({...seed.loadout,[slot]:item.id},seed.style,seed.spell);
   if(!value.supported||rank&&(rank(value)<rank(seed)-1e-10||Math.abs(rank(value)-rank(seed))<1e-10&&loadoutPrayer(value.loadout)<loadoutPrayer(seed.loadout)))continue;
   seed=value;if(!rank)fallback.push(slot);break;
  }
 }
 return {...seed,armourFallback:fallback,armourPriority:context.priority};
}
export function exampleLoadout(set:GearSet):Loadout{
 const result:Loadout={};
 const weapon=itemForLabel(set.slots.find(row=>row.slot==='Weapon')?.item||'');
 for(const row of set.slots){
  const slot=Object.entries(slotNames).find(([,label])=>label===row.slot)?.[0] as EquipmentSlot|undefined;if(!slot)continue;
  let item=itemForLabel(row.item);
  if(!item)for(const label of Object.keys(art.aliases).sort((a,b)=>b.length-a.length))if(row.item.toLowerCase().includes(label.toLowerCase())){const choice=itemForLabel(label);if(choice&&(choice.slot===slot||slot==='ammo'&&isBlowpipe(weapon)&&usableAmmo(weapon,choice,'ranged'))){item=choice;break;}}
  if(item&&(item.slot===slot||slot==='ammo'&&isBlowpipe(weapon)&&usableAmmo(weapon,item,'ranged')))result[slot]=item.id;
 }
 return result;
}
