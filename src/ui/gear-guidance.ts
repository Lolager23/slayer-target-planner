import type {Profile} from '../domain/types';
import type {Family,GuideRecord,LocationPlan} from '../guide/types';
import type {GuideCombat} from '../combat/guide';
import type {EquipmentSlot} from '../combat/types';
import {itemForLabel,slotNames} from '../combat/equipment';
import {requirementDescription} from '../combat/gear-requirements';
import {canUndoGear,type GearUndo} from '../combat/gear-selection';
import {escapeHtml as esc} from './html';

export function gearStyleName(style:string):string{
 return style==='auto'?'Fastest available style':style.charAt(0).toUpperCase()+style.slice(1);
}

export function savedGearMethod(p:Profile,record:GuideRecord){
 const assignment=record.assignmentIds.find(id=>p.goal?.targets.some(t=>t.assignmentId===id&&t.variantId===record.id))||record.assignmentIds[0];
 const method={...(p.methods?.[assignment]?.variantId===record.id?p.methods[assignment]:{}),...p.methods?.[assignment+'::'+record.id]};
 return {method,selected:method.combatStyle||p.combat?.style||'auto'};
}

export function gearReset(p:Profile,variantId:string,family:Family,selectedName:string,undo?:GearUndo):string{
 if(!p.gearOverrides?.[variantId]?.[family])return '';
 const canUndo=undo?.variantId===variantId&&undo.family===family&&canUndoGear(p,undo);
 return `<div class="gear-reset notice small"><strong>Saved style · ${esc(selectedName)}</strong>
  ${canUndo?`<button data-undo-gear="${esc(variantId)}">Undo item and style change · restore ${esc(gearStyleName(undo.previousStyle))}</button>`:''}
  <button data-reset-gear="${family}" data-reset-variant="${esc(variantId)}">Reset ${gearStyleName(family)} gear choices</button>
  <span>Reset clears this style’s items and keeps the saved style.</span></div>`;
}

export function missingGearNotice(slot:EquipmentSlot,requirement:string,assumed:boolean,styles:string[]=[]):string{
 const options=requirement.split(' / ').filter(name=>itemForLabel(name)?.slot===slot);
 const item=slot==='shield'?'shield':slotNames[slot].toLowerCase()+' item';
 const actions=options.length?options.map(name=>`<button data-gear-find="${esc(name)}">Find ${esc(name)}</button>`).join(''):'<button data-gear-find="">Find equipment in Bank &amp; gear</button>';
 return `<div class="notice gear-missing" role="status"><strong>No suitable ${item} found ${assumed?'at your levels':'in your bank'}.</strong>
  <p>${styles.length?esc(styles.join(', '))+' · ':''}Requires ${esc(requirement)}. Check your levels${assumed?'':' and record only items you own'}.${styles.length?' Click the missing gear slot to review any alternatives with a warning.':''}</p>
  ${assumed?'':`<div class="tools">${actions}</div>`}</div>`;
}

export function sharedGearRequirements(p:Profile,record:GuideRecord,location?:LocationPlan,results?:GuideCombat):string{
 const missing=new Map<EquipmentSlot,string[]>();
 for(const [family,result] of Object.entries(results?.styles??{})){
  if(result.missingEquipment)missing.set(result.missingEquipment,[...missing.get(result.missingEquipment)??[],gearStyleName(family)]);
 }
 return [...missing].map(([slot,styles])=>missingGearNotice(slot,requirementDescription(record,slot,location),!!p.assumeAllGear,styles)).join('');
}
