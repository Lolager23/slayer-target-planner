import {combatCacheIdentity,type CombatCacheStore} from '../combat/cache';
import {CalculationWorker} from './calculation-worker';
import {enhanceSelectionSurfaces} from './selection-surfaces';
import type {GearSelection} from '../combat/gear-selection';
import type {CombatResult,EquipmentSlot} from '../combat/types';
import type {GearComparison,GearComparisonRow} from '../combat/comparisons';
import {prepareGearComparison} from '../combat/comparisons';
import {WeaponSearch} from './weapon-search';
import type {Profile} from '../domain/types';
import type {GuideState,Family} from '../guide/types';
import type {GuideCombat} from '../combat/guide';
import {slotNames} from '../combat/equipment';
import {GUIDE} from '../guide/model';
import {gearStyleName,missingGearNotice,savedGearMethod} from './gear-guidance';
import {gearTable,nextGearSort,type GearSort,type GearTableDisplay} from './gear-comparison-table';
import {escapeHtml as esc} from './html';

interface ComparisonDisplay extends GearTableDisplay {showEquipmentOverrides?:boolean}
export function renderGearComparison(comparison:GearComparison,selectable=false,display:ComparisonDisplay={}):string{
 const multi=[...comparison.rows,...(comparison.outclassed||[])].some(row=>row.aggregateDps!==null&&row.dps!==row.aggregateDps);
 const all=[...comparison.rows,...comparison.outclassed||[]],overrideCount=all.filter(row=>row.requiresEquipmentOverride&&!row.selected).length;
 const visible=(row:GearComparisonRow)=>display.showEquipmentOverrides||row.selected||!row.requiresEquipmentOverride;
 const rows=comparison.rows.filter(visible),hidden=(comparison.outclassed||[]).filter(visible);
 const missing=comparison.missingRequirement?missingGearNotice(comparison.slot,comparison.missingRequirement,!!comparison.assumed):'';
 const overrides=overrideCount?`<label class="check"><input type="checkbox" data-gear-overrides ${display.showEquipmentOverrides?'checked':''}>Show alternatives that override required equipment (${overrideCount})</label>`:'';
 const ammo=comparison.ammunitionPolicy?'<p class="small muted">Ammunition below your character’s minimum is hidden, except a saved choice that needs fixing. <button data-issue-route="settings" data-issue-section="ammunition">Review minimum ammunition</button></p>':'';
 if(!rows.length&&!hidden.length){
  if(overrideCount)return missing+ammo+overrides+'<p class="notice small">No alternatives retaining the required equipment are available. Enable the checkbox above to review overrides.</p>';
  if(missing)return missing+ammo;
  return ammo+`<p class="notice">No ${comparison.assumed?'available':'owned'} ${slotNames[comparison.slot].toLowerCase()} items match this setup. ${comparison.assumed?'Review your levels and combat settings.':'<button data-gear-find="">Find equipment in Bank &amp; gear</button>'}</p>`;
 }
 const action=selectable?`<p class="small gear-save-effect">Previewing leaves your hunt unchanged.${display.styleName?` Saving an item sets <strong>${esc(display.styleName)}</strong> for this creature across its assignments. Explicit manual and measured timing stays in effect. Saved style · ${esc(display.savedStyle)}.`:' Saving an item saves the style and preserves explicit timing overrides.'} Other unpinned slots are optimised automatically.</p>`:'';
 return `${missing}${action}${ammo}${overrides}
 <p class="gear-choice-reason">${esc(comparison.missingRequirement?'Alternatives can remove required protection. Expand the warning before choosing an item.':comparison.reason)}</p><p class="small muted">${esc(comparison.context)}</p>
 ${hidden.length?`<p class="small muted">${hidden.length} strictly outclassed ${hidden.length===1?'item hidden':'items hidden'} · stat trade-offs, charged/consumable gear, special utility and your shown item are kept.</p>`:''}
 <label class="check"><input type="checkbox" data-gear-attacks ${display.showAttacks?'checked':''}>Show individual attack bonuses</label><label class="check"><input type="checkbox" data-gear-defences ${display.showDefences?'checked':''}>Show individual defensive bonuses</label>${display.sort?'<button data-gear-sort-reset>Reset order</button>':''}${rows.length?`<div class="gear-comparison-scroll">${gearTable(comparison,rows,selectable,multi,display)}</div>`:''}${hidden.length?`<details class="outclassed-gear"><summary>Show ${hidden.length} strictly outclassed ${hidden.length===1?'item':'items'}</summary><p class="small muted">These have an available reviewed stat upgrade with no worse bonuses, attack speed, weight or setup DPS. Weapon reach and ammunition options are preserved; utility and special-effect items stay visible. You can still select an intentional downgrade.</p><div class="gear-comparison-scroll">${gearTable(comparison,hidden,selectable,multi,display)}</div></details>`:''}<details><summary>Comparison assumptions</summary><p class="small muted">Cosmetic/skilling-only gear without combat benefit is omitted. Required protection and useful zero-stat effects are kept. Default order puts the shown setup first. Click a column heading to sort; click it again to reverse. Default alternatives rank by ${comparison.prayerDpsValue?'actual DPS plus your prayer preference, then ':''}${comparison.armourPriority==='tank'?(comparison.prayerDpsValue?'relevant defence, then prayer':'DPS, then relevant defence, then prayer'):(comparison.prayerDpsValue?'prayer, then relevant defence':'DPS, then prayer, then average defence against this creature’s attack types')}. DPS and Δ describe the whole setup; attack, prayer and defence are item bonuses (weapon rows add listed ammunition to attack bonuses).</p><p class="small muted">${esc(comparison.notes)}</p></details>`;
}

interface InspectorContext {store?:CombatCacheStore;profile:Profile;guide:GuideState;results?:GuideCombat;key:string}
/** Click-opened, cancellable comparisons avoid work while browsing gear slots. */
export class GearInspector {
 private panel=document.createElement('section');private anchor:HTMLElement|null=null;
 private worker?:CalculationWorker;private cache=new Map<string,GearComparison>();private contextKey='';private sequence=0;
 private comparison?:GearComparison;private showEquipmentOverrides=false;private sort?:GearSort;private expandedWarnings=new Set<string>();
 private search?:WeaponSearch;
 private selectionContext?:{context:InspectorContext;result:CombatResult;family:Family;slot:EquipmentSlot;selectable:boolean};
 constructor(private source:string,private context:()=>InspectorContext,private select?:(choice:GearSelection,context:InspectorContext,result:CombatResult)=>void){
  this.panel.id='gear-comparison';this.panel.className='gear-comparison';this.panel.setAttribute('popover','manual');this.panel.setAttribute('role','dialog');this.panel.setAttribute('aria-label','Why this gear was selected');
  document.body.append(this.panel);
  this.panel.addEventListener('input',event=>{
   const field=event.target as HTMLInputElement;
   if(field.hasAttribute('data-gear-search'))this.filterWeapons(field);
  });
  this.panel.addEventListener('click',event=>{
   if((event.target as HTMLElement).closest('[data-gear-ready]')){
    event.stopPropagation();this.showWeapons();this.panel.querySelector<HTMLElement>('[data-gear-search]')?.focus();return;
   }
   const preview=(event.target as HTMLElement).closest<HTMLButtonElement>('[data-gear-preview]');
   if(preview&&this.search){
    event.stopPropagation();
    const field=this.panel.querySelector<HTMLInputElement>('[data-gear-search]')!;
    field.value=preview.querySelector('span')!.textContent!.split(' · ')[0];
    this.filterWeapons(field,Number(preview.dataset.gearPreview));field.focus();return;
   }
   const button=(event.target as HTMLElement).closest<HTMLButtonElement>('[data-gear-warning]');if(!button)return;
   const row=document.getElementById(button.dataset.gearWarning!);if(!row||!this.panel.contains(row)||!row.classList.contains('gear-warning-row'))return;
   event.stopPropagation();const expanded=button.getAttribute('aria-expanded')!=='true';
   row.hidden=!expanded;button.setAttribute('aria-expanded',String(expanded));
   button.setAttribute('aria-label',(button.getAttribute('aria-label')||'').replace(/^(Show|Hide)/,expanded?'Hide':'Show'));
   if(expanded)this.expandedWarnings.add(row.id);else this.expandedWarnings.delete(row.id);
   this.position();
  });
  this.panel.addEventListener('change',event=>{
   const input=event.target as HTMLInputElement;
   const control=input.hasAttribute('data-gear-overrides')?'data-gear-overrides':input.hasAttribute('data-gear-defences')?'data-gear-defences':input.hasAttribute('data-gear-attacks')?'data-gear-attacks':undefined;
   if(!control)return;
   if(control==='data-gear-overrides')this.showEquipmentOverrides=input.checked;
   if(this.comparison)this.show(this.comparison);else this.showWeapons();
   this.panel.querySelector<HTMLInputElement>('['+control+']')?.focus({preventScroll:true});
  });
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&this.anchor){const anchor=this.anchor;this.close();anchor.querySelector<HTMLElement>('[data-gear-info]')?.focus();}});
  document.addEventListener('click',event=>{
   const target=event.target as HTMLElement,info=target.closest('[data-gear-info]');
   const sort=target.closest<HTMLElement>('[data-gear-sort],[data-gear-sort-reset]');
   if(sort&&this.panel.contains(sort)&&this.comparison){
    this.sort=sort.hasAttribute('data-gear-sort-reset')?undefined:nextGearSort(this.sort,sort.dataset.gearSort!);
    this.show(this.comparison);this.panel.querySelector<HTMLElement>(this.sort?'[data-gear-sort="'+this.sort.key+'"]':'[data-gear-sort="name"]')?.focus({preventScroll:true});return;
   }
   const pick=target.closest<HTMLElement>('[data-gear-pick]'),selection=this.selectionContext;
   if(pick&&selection&&selection.context.key===this.context().key&&selection.selectable){
    const row=[...this.comparison?.rows||[],...this.comparison?.outclassed||[]].find(row=>row.id===Number(pick.dataset.gearPick)&&row.ammoId===(pick.dataset.gearAmmo?Number(pick.dataset.gearAmmo):undefined));
    if(!row||row.requiresEquipmentOverride&&!row.selected&&!this.showEquipmentOverrides)return;
    this.select?.({family:selection.family,slot:selection.slot,id:Number(pick.dataset.gearPick),ammoId:pick.dataset.gearAmmo?Number(pick.dataset.gearAmmo):undefined},selection.context,selection.result);return;
   }
   if(info){const anchor=info.closest<HTMLElement>('[data-gear-slot]')!;if(this.anchor===anchor){this.close();return;}this.open(anchor);return;}
   if(target.closest('[data-gear-close]')){const anchor=this.anchor;this.close();anchor?.querySelector<HTMLElement>('[data-gear-info]')?.focus();return;}
   if(this.anchor&&!this.panel.contains(target)&&!this.anchor.contains(target))this.close();
  });
  window.addEventListener('resize',()=>this.position());
  window.addEventListener('scroll',()=>this.position(),{passive:true});
 }
 invalidate():void{this.close();this.cache.clear();this.contextKey='';}
 refresh(retainAnchor=false):void{
  if(!this.anchor)return;
  if(this.contextKey!==this.context().key){this.close();return;}
  if(this.anchor.isConnected)return;
  if(!retainAnchor){this.close();return;}
  const previous=this.anchor,replacement=[...document.querySelectorAll<HTMLElement>('[data-gear-slot]')].find(anchor=>['gearSlot','gearFamily','gearTier'].every(key=>anchor.dataset[key]===previous.dataset[key]));
  if(!replacement){this.close();return;}
  previous.querySelector('[data-gear-info]')?.setAttribute('aria-expanded','false');
  this.anchor=replacement;replacement.querySelector('[data-gear-info]')?.setAttribute('aria-expanded','true');this.position();
 }
 private close():void{
  this.worker?.terminate();this.worker=undefined;this.sequence++;
  this.comparison=undefined;this.search=undefined;this.showEquipmentOverrides=false;this.sort=undefined;this.expandedWarnings.clear();
  this.anchor?.querySelector('[data-gear-info]')?.setAttribute('aria-expanded','false');this.anchor=null;
  if(this.panel.matches(':popover-open'))this.panel.hidePopover();
 }
 private open(anchor:HTMLElement):void{
  if(anchor===this.anchor)return;
  const context=this.context(),family=anchor.dataset.gearFamily as Family,slot=anchor.dataset.gearSlot as EquipmentSlot,tier=anchor.dataset.gearTier as 'mid'|'max'|undefined,result=tier?context.results?.[tier]:context.results?.styles[family];
  if(!result||!result.supported&&!(result.ammunitionMinimum&&(slot==='ammo'||slot==='weapon'))&&result.missingEquipment!==slot&&!(result.missingEquipment&&slot==='weapon'))return;
  this.close();this.selectionContext={context,result,family,slot,selectable:!tier};this.anchor=anchor;anchor.querySelector('[data-gear-info]')?.setAttribute('aria-expanded','true');
  if(this.contextKey!==context.key){this.cache.clear();this.contextKey=context.key;}
  if(slot==='weapon'&&result.source)this.search=new WeaponSearch(prepareGearComparison(context.profile,context.guide,result,slot,{rebuildWeapons:true}));
  this.panel.innerHTML=`<header><h3>${slotNames[slot]} · ${esc(family)} gear choice</h3><button data-gear-close aria-label="Close gear comparison">×</button></header>
   ${this.search?`<label class="gear-search">Search ${context.profile.assumeAllGear?'assumed':'owned'} weapons<input type="search" data-gear-search placeholder="Weapon name or item ID" autocomplete="off"></label>
    <div class="gear-progress-line"><span data-gear-progress class="small muted">Comparing weapons…</span><button data-gear-ready hidden>Show results</button></div>`:''}
   <div class="gear-comparison-body">${this.search?.pending(false)??`<p>Comparing available ${slotNames[slot].toLowerCase()} items…</p>`}</div>`;
  this.panel.showPopover();this.position();
  this.panel.querySelector<HTMLElement>('[data-gear-search]')?.focus({preventScroll:true});
  const key=(tier||'owned')+'|'+family+'|'+slot,saved=this.cache.get(key);if(saved){this.finish(saved);return;}
  const worker=new CalculationWorker(this.source);this.worker=worker;
  if(context.store)worker.combatSource={store:context.store,identity:combatCacheIdentity(context.profile),variantId:context.guide.variantId};
  const id=++this.sequence;
  worker.onmessage=event=>{
   if(this.worker!==worker||event.data.id!==id)return;
   if(event.data.kind==='progress'||event.data.kind==='gear-item'){
    const {rows,done,total,current}=event.data;
    const progress=this.panel.querySelector('[data-gear-progress]')??this.panel.querySelector('.gear-comparison-body')!;
    progress.innerHTML='Comparing gear · '+Math.min(100,Math.floor(done/Math.max(1,total)*100))+'% · '+esc(current||'Calculating');
    if(rows&&this.search){
     this.search.add(rows);
     const status=this.panel.querySelector('[data-gear-value="'+rows[0].id+'"]');
     if(status)status.textContent=this.search.status(rows[0].id);
     this.showMeasuredWeapons();
    }
    return;
   }
   if(event.data.kind==='error'){this.showError(event.data.message);return;}
   if(event.data.kind!=='gear-detail')return;
   this.cache.set(key,event.data.result);this.finish(event.data.result);worker.terminate();this.worker=undefined;
  };
  worker.onerror=()=>this.showError('Comparison failed. Close and click the gear slot again to retry.');
  worker.postMessage({id,kind:'gear-detail',profile:context.profile,guide:context.guide,combat:result satisfies CombatResult,slot,interactive:!!this.search});
 }
 private filterWeapons(field:HTMLInputElement,id?:number):void{
  if(!this.search)return;
  this.worker?.prioritiseGear(this.search.filter(field.value,id));
  this.panel.scrollTop=0;this.panel.scrollLeft=0;this.showWeapons();
 }
 private showMeasuredWeapons():void{
  if(this.comparison)return;
  const ready=this.panel.querySelector<HTMLButtonElement>('[data-gear-ready]');
  if(!ready?.hidden)return;
  const value=this.search?.result();if(!value)return;
  // Avoid replacing a preview button under the pointer or keyboard focus.
  const active=document.activeElement;
  if(this.panel.querySelector('[data-gear-preview]:hover')||this.panel.contains(active)&&active?.matches('[data-gear-preview],[data-gear-overrides]')){
   ready.hidden=false;return;
  }
  this.showWeapons(value);
 }
 private showWeapons(comparison=this.search?.result()):void{
  if(!this.search)return;
  this.panel.querySelector<HTMLButtonElement>('[data-gear-ready]')!.hidden=true;
  if(comparison){this.show(comparison);return;}
  this.comparison=undefined;
  this.panel.querySelector('.gear-comparison-body')!.innerHTML=this.search.pending(this.showEquipmentOverrides);
 }
 private finish(value:GearComparison):void{
  if(!this.search){this.show(value);return;}
  this.search.complete=value;
  this.panel.querySelector('[data-gear-progress]')!.textContent='Weapon comparison complete';
  // A filtered preview is already usable. Do not replace its focused controls.
  this.showMeasuredWeapons();
 }
 private show(value:GearComparison):void{
  const showDefences=this.panel.querySelector<HTMLInputElement>('[data-gear-defences]')?.checked===true,showAttacks=this.panel.querySelector<HTMLInputElement>('[data-gear-attacks]')?.checked===true,scroll=this.panel.scrollTop;
  const tableScroll=[...this.panel.querySelectorAll<HTMLElement>('.gear-comparison-scroll')].map(table=>table.scrollLeft);
  const outclassedOpen=this.panel.querySelector<HTMLDetailsElement>('.outclassed-gear')?.open===true;
  this.comparison=value;
  const {context,family,selectable}=this.selectionContext!;
  const savedStyle=gearStyleName(savedGearMethod(context.profile,GUIDE.records[context.guide.variantId]).selected);
  this.panel.querySelector('.gear-comparison-body')!.innerHTML=renderGearComparison(value,selectable,{styleName:gearStyleName(family),savedStyle,showEquipmentOverrides:this.showEquipmentOverrides,showDefences,showAttacks,sort:this.sort,expandedWarnings:this.expandedWarnings});
  const outclassed=this.panel.querySelector<HTMLDetailsElement>('.outclassed-gear');if(outclassed)outclassed.open=outclassedOpen;
  enhanceSelectionSurfaces(this.panel);this.position();this.panel.scrollTop=scroll;
  this.panel.querySelectorAll<HTMLElement>('.gear-comparison-scroll').forEach((table,index)=>table.scrollLeft=tableScroll[index]??0);
 }
 private showError(message:string):void{this.worker?.terminate();this.worker=undefined;this.panel.querySelector('.gear-comparison-body')!.innerHTML='<p class="notice error">'+esc(message)+'</p>';}
 private position():void{
  if(!this.anchor?.isConnected||!this.panel.matches(':popover-open'))return;
  const rect=this.anchor.getBoundingClientRect(),height=this.panel.getBoundingClientRect().height;
  const left=Math.max(8,Math.min(rect.left,window.innerWidth-this.panel.offsetWidth-8));
  const top=rect.bottom+8+height<=window.innerHeight?rect.bottom+8:Math.max(8,rect.top-height-8);
  this.panel.style.left=left+'px';this.panel.style.top=top+'px';
 }
}
