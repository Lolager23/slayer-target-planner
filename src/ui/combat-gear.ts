import {creatureXp,combatKillRate} from '../analysis/creature-rewards';
import {creatureSpellChoices} from '../combat/calculate';
import {styleRestriction} from '../guide/encounters';
import {fightPlan} from '../guide/model';
import {creatureName} from './creature-art';
import type {Profile} from '../domain/types';
import type {GuideRecord,GuideForm,GuideState,LocationPlan,Family} from '../guide/types';
import type {CombatResult} from '../combat/types';
import type {GuideCombat} from '../combat/guide';
import {EQUIPMENT_SLOTS} from '../combat/types';
import {equipmentItem,slotNames} from '../combat/equipment';
import {ownedItemLink} from './owned-items';
import {escapeHtml as esc} from './html';
import {itemText} from './item-links';
import type {GearUndo} from '../combat/gear-selection';
import {gearReset,gearStyleName,sharedGearRequirements,savedGearMethod} from './gear-guidance';

export function renderCombatMetrics(result?:CombatResult,sharedRequirements=false):string{
 if(sharedRequirements&&result?.missingEquipment){
  const slot=slotNames[result.missingEquipment];
  const otherWarnings=result.equipmentWarnings?.filter(warning=>!warning.includes('Empty '+slot+' does not provide'))||[];
  return `<p class="small muted">DPS unavailable · ${slot} required</p>${otherWarnings.map(warning=>`<p class="notice error" role="status">${esc(warning)}</p>`).join('')}`;
 }
 if(!result)return `<div class="combat-metrics metrics-pending" aria-busy="true"><p class="small">Calculating equipment in a background worker. See progress above.</p><div class="gear-dps" aria-hidden="true">${['Single-target DPS','One creature kill time','Max hit / hit chance','Attack cycle'].map(label=>`<div><small>${label}</small><strong>—</strong></div>`).join('')}</div></div>`;
 if(!result.supported)return `<p class="notice small">DPS unavailable: ${esc(result.reason)}${result.ammunitionMinimum?' <button data-issue-route="settings" data-issue-section="ammunition">Review minimum ammunition</button>':''}${result.missingEquipment?' Click the missing gear slot to choose an alternative with a warning.':''}</p>${(result.equipmentWarnings||[]).map(warning=>`<p class="notice error" role="status">${esc(warning)}</p>`).join('')}`;
 const targets=result.targets||1;
 return `<div class="combat-metrics">${(result.equipmentWarnings||[]).map(warning=>`<p class="notice error" role="status">${esc(warning)}</p>`).join('')}<div class="gear-dps" aria-label="Calculated combat metrics"><div><small>${result.burn?'Sustained DPS incl. burn':result.hpDependent?'Full-HP single-target DPS':'Single-target DPS'}</small><strong>${result.dps.toFixed(3)}</strong></div><div><small>${result.burn?.trials?'Estimated ' :''}one creature kill time</small><strong>${result.ttk.toFixed(2)} s</strong></div><div><small>Max hit / hit chance</small><strong>${result.maxHit} / ${(result.hitChance*100).toFixed(1)}%</strong></div><div><small>${targets>1?'Aggregate DPS / '+targets+' targets':'Attack cycle'}</small><strong>${targets>1?(result.aggregateDps||result.dps).toFixed(3):result.attackSeconds.toFixed(1)+' s'}</strong></div></div><p class="small muted">${esc(result.style.type)} / ${esc(result.style.stance)}${result.spell?' / '+esc(result.spell):''}. ${targets>1?'Ideal stacked throughput; hunter time includes complete batches.':'Continuous attacks; excludes healing, movement and travel.'}</p></div>`;
}
function equipmentGrid(result:CombatResult|undefined,family:string):string{
 return `<div class="guide-equipment" aria-label="${family} available equipment">${EQUIPMENT_SLOTS.map(slot=>{
  const item=result?.loadout[slot]?equipmentItem(result.loadout[slot]!):undefined;
  const inspect=result?.supported||!!result?.ammunitionMinimum&&(slot==='weapon'||slot==='ammo')||result?.missingEquipment===slot||!!result?.missingEquipment&&slot==='weapon';
  return `<div class="guide-slot slot-${slot==='shield'?'off-hand':slot}" ${inspect?`data-gear-slot="${slot}" data-gear-family="${family.toLowerCase()}"`:''}><small>${slotNames[slot]}</small><strong>${item?ownedItemLink(item):'<span class="empty-equipment" title="'+(result?.supported&&(slot==='body'||slot==='legs')?'No compatible wearable available armour is available for this slot.':'Empty slot')+'">—</span>'}</strong>${inspect?`<button class="gear-info" data-gear-info aria-label="Why ${esc(item?.name||slotNames[slot])}? Compare available ${slotNames[slot].toLowerCase()} gear" aria-controls="gear-comparison" aria-expanded="false">ⓘ</button>`:''}</div>`;
 }).join('')}${result?.spell?`<div class="guide-slot slot-spell"><small>Spell / replenishable runes assumed</small><strong>${itemText(result.spell)}</strong></div>`:''}</div>`;
}
export function renderOwnedGear(p:Profile,record:GuideRecord,form:GuideForm,state:GuideState,location?:LocationPlan,results?:GuideCombat,gearUndo?:GearUndo):string{
 const defence=fightPlan(record,form,state,location).defence;
 const {method,selected}=savedGearMethod(p,record);
 const sameLocation=method?.location?method.location===location?.name:!state.location,selectedName=gearStyleName(selected);
 return `<section class="owned-options"><h2>Best in your Slots</h2>${(p.combat?.prayerDpsValue??0)>0?`<p class="notice small">Prayer preference: ${p.combat!.prayerDpsValue} DPS per net prayer bonus. Recommendations may trade damage for prayer; displayed DPS and task times use the actual selected gear.</p>`:''}${p.assumeAllGear?'<p class="notice"><strong>All gear assumed.</strong> Searching ordinary-game equipment without requiring a bank import. This is a scenario assumption, not your recorded inventory.</p>':''}<p class="small muted">Select a slot to compare gear. Saving an item sets that style for ${creatureName(record.id,record.name)}. Measured rates still take priority.</p><details><summary>How gear selection works</summary><p>Each style uses combat gear and required protection. When damage is tied, prayer setups favour prayer bonus and tank setups favour relevant defence. Previewing gear leaves your hunt unchanged. Choosing a style saves this location without changing your targets.</p></details>${location?.wilderness?'<p class="notice error">These sets can risk expensive equipment in the Wilderness. No protected-item or risk-budget assumption is made.</p>':''}<p class="gear-selection-status"><strong>Saved hunt method: ${selectedName}</strong>${method?.location?` · ${esc(method.location)}`:' · automatic location'}${!sameLocation?'<br>The guide is showing another location. Choose a style below to save it for this location.':''}</p>${sharedGearRequirements(p,record,location,results)}<div class="style-shortcuts tools" aria-label="Jump to gear style">${['melee','ranged','magic'].map(id=>`<button data-guide-jump="owned-${id}">${id[0].toUpperCase()+id.slice(1)}</button>`).join('')}</div><div class="owned-style-grid">${(['melee','ranged','magic'] as Family[]).map(family=>{
  const result=results?.styles[family],name=family==='magic'?'Magic':family==='ranged'?'Ranged':'Melee';
  const restriction=styleRestriction(record,family);if(restriction)return `<details class="guide-gear-set excluded-style" id="owned-${family}" tabindex="-1" data-view-anchor="owned-${family}"><summary>${name} · not recommended for ${esc(record.name)}</summary><p>${esc(restriction)}</p></details>`;
  return `<article id="owned-${family}" tabindex="-1" class="guide-gear-set owned${selected===family&&sameLocation?' selected-style':''}" data-view-anchor="owned-${family}"><div class="guide-gear-title"><span class="badge">${p.assumeAllGear?'Assumed':'Owned'} / ${esc(p.name)}</span><h3>${name}</h3>${result?.supported?`<p class="small muted">${result.armourPriority==='prayer'?'Prayer-first':'Defence-first'} armour fallback</p>`:''}</div>${gearReset(p,record.id,family,selectedName,gearUndo)}${family==='magic'?renderSpellSelector(p,record):''}${renderCombatMetrics(result,true)}${renderGuideXp(p,record,form,state,result)}${equipmentGrid(result,name)}<button data-use-style="${family}" data-use-variant="${esc(record.id)}" data-use-location="${esc(location?.name||'')}" data-use-defence="${defence}" aria-pressed="${selected===family&&sameLocation}" ${result?.supported?'':'disabled'}>${selected===family&&sameLocation?'✓ Selected · '+name:'Use '+name+' at this location'}</button><details><summary>Combat assumptions and checks</summary><ul>${(result?.notes||[]).map(note=>`<li>${esc(note)}</li>`).join('')}<li>Special attacks, thralls, movement and healing are not included. Expected kill time includes misses and overkill.</li><li>Skill requirements are checked; item quest/diary unlocks and charges need review.</li></ul></details></article>`;
 }).join('')}</div><div class="tools"><button data-route="bank">Update owned gear</button><button data-route="settings" data-settings-section="settings-combat">Combat assumptions and spellbooks</button><button data-use-style="auto" data-use-variant="${esc(record.id)}" data-use-location="${esc(location?.name||'')}" data-use-defence="${defence}" aria-pressed="${selected==='auto'&&sameLocation}">${selected==='auto'&&sameLocation?'✓ Selected · Fastest available style':'Use fastest available style at this location'}</button></div></section>`;
}

export function renderSpellSelector(p:Profile,record:GuideRecord):string{
 const selected=p.spellOverrides?.[record.id]||'',choices=creatureSpellChoices(p,record);
 return `<label>Magic spell<select data-creature-spell aria-label="Magic spell for ${esc(record.name)}"><option value="" ${!selected?'selected':''}>Automatic (best available spell or powered staff)</option>${selected&&!choices.includes(selected)?`<option value="${esc(selected)}" selected disabled>${esc(selected)} - currently unavailable</option>`:''}${choices.map(name=>`<option value="${esc(name)}" ${selected===name?'selected':''}>${esc(name)}</option>`).join('')}</select></label><p class="small muted">Applying a supported spell selects Magic for this creature. Measured and manual timing stays in effect. Powered staves require Automatic. Runes are assumed available. Reset a pinned weapon if it cannot cast your chosen spell.</p>`;
}

export function renderGuideXp(p:Profile,record:GuideRecord,form:GuideForm,state:GuideState,result?:CombatResult):string{
 const xp=creatureXp(record.id,form.id,state.onTask),rate=result?combatKillRate(p,result):null;
 return `<p class="notice small"><strong>Slayer XP / kill: ${xp??'Unreviewed'}</strong> &middot; <strong>Combat Slayer XP / h: ${xp===0?'0':xp!==null&&rate!==null?Math.round(xp*rate).toLocaleString():'Calculating / unavailable'}</strong><br>${!state.onTask?'Off-task Slayer XP is zero.':'Combat-only estimate at your attack uptime and stack size; excludes travel, respawns, gathering and configured between-kill delay. Hunt and variant tables include configured task overhead. Override timing in Combat methods when needed.'}</p>`;
}
