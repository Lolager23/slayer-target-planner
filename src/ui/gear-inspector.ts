import {CalculationWorker} from './calculation-worker';
import {enhanceSelectionSurfaces} from './selection-surfaces';
import type {GearSelection} from '../combat/gear-selection';
import type {CombatResult,EquipmentSlot} from '../combat/types';
import type {GearComparison,GearComparisonRow} from '../combat/comparisons';
import type {Profile} from '../domain/types';
import type {GuideState,Family} from '../guide/types';
import type {GuideCombat} from '../combat/guide';
import {equipmentItem,slotNames} from '../combat/equipment';
import {ownedItemLink} from './owned-items';
import {escapeHtml as esc} from './html';

const signed=(n:number,digits=0)=>(n>0?'+':'')+n.toFixed(digits);
const offensiveBonuses=[['str','Melee STR'],['ranged_str','Ranged STR'],['magic_str','Magic damage']] as const;
function itemBonus(comparison:GearComparison,row:GearComparisonRow,key:typeof offensiveBonuses[number][0]):number{
 const item=equipmentItem(row.id),ammo=comparison.slot==='weapon'&&row.ammoId?equipmentItem(row.ammoId):undefined;
 const value=(item?.bonuses[key]??0)+(ammo?.bonuses[key]??0);
 // The pinned engine stores magic damage in tenths of a percentage point.
 return key==='magic_str'?value/10:value;
}
function gearTable(comparison:GearComparison,rows:GearComparisonRow[],selectable:boolean,multi:boolean,showDefences=false,expandedWarnings:ReadonlySet<string>=new Set()):string{
 const columns=offensiveBonuses.filter(([key])=>[...comparison.rows,...(comparison.outclassed||[])].some(row=>itemBonus(comparison,row,key)!==0));
 const columnCount=5+Number(selectable)+Number(multi)+columns.length+(showDefences?5:0);
 return `<table><thead><tr><th>${comparison.assumed?'Available':'Owned'} ${slotNames[comparison.slot].toLowerCase()}</th>${selectable?'<th>Selection</th>':''}<th>${comparison.rebuildsWeapons?'Equipped DPS':'Setup DPS'}</th><th>Δ DPS</th>${multi?'<th>Stack DPS</th>':''}${columns.map(([key,name])=>`<th title="${comparison.slot==='weapon'?'Weapon plus listed ammunition':'Item bonus'}${key==='magic_str'?'; percentage damage bonus':''}">${name}</th>`).join('')}<th>Prayer</th><th class="gear-defence-column">Stab</th><th class="gear-defence-column">Slash</th><th class="gear-defence-column">Crush</th><th class="gear-defence-column">Magic</th><th class="gear-defence-column">Ranged</th><th>Relevant defence</th></tr></thead><tbody>${rows.map(row=>{
  const item=equipmentItem(row.id),ammo=row.ammoId?equipmentItem(row.ammoId):undefined;
  const warnings=row.equipmentWarnings||[],warningId='gear-warning-'+comparison.slot+'-'+row.id+'-'+(row.ammoId??'none');
  const warningRow=warningId+'-row',expanded=expandedWarnings.has(warningRow);
  const warningButton=warnings.length?`<button type="button" class="gear-warning-toggle" data-gear-warning="${warningRow}" aria-controls="${warningRow}" aria-expanded="${expanded}" aria-label="${expanded?'Hide':'Show'} equipment warning for ${esc(row.name)}${ammo?' with '+esc(ammo.name):''}" title="Equipment warning"><span aria-hidden="true">!</span></button>`:'';
  return `<tr class="${row.selected?'equipped-comparison':''}"><td>${item?ownedItemLink(item):esc(row.name)}${warningButton}${ammo?'<small>with '+ownedItemLink(ammo)+'</small>':''}${row.upgrade?'<small>Strict upgrade: '+esc(row.upgrade)+'</small>':''}${row.selected?'<span class="badge">Shown setup</span>':''}${!row.owned?`<span class="badge">${comparison.assumed?'Assumed available':'Example · not owned'}</span>`:''}${row.dps===null||comparison.slot==='weapon'?`<small>${esc(row.reason)}</small>`:''}</td>${selectable?`<td><button data-gear-pick="${row.id}" ${row.ammoId?`data-gear-ammo="${row.ammoId}"`:''} ${row.dps===null&&!row.pendingEquipment||!row.owned&&!comparison.assumed?'disabled':''} ${warnings.length?`aria-describedby="${warningId}"`:''} aria-pressed="${row.selected}" aria-label="Use ${esc(row.name)}${ammo?' with '+esc(ammo.name):''}">${row.selected?'Keep selected':row.equipmentWarnings?.length?'Use anyway':'Use item'}</button></td>`:''}<td>${row.dps===null?row.pendingEquipment?'Other equipment needed':'Unavailable':row.dps.toFixed(3)}</td><td>${row.delta===null?'—':signed(row.delta,3)}</td>${multi?`<td>${row.aggregateDps?.toFixed(3)??'—'}</td>`:''}${columns.map(([key])=>{const bonus=itemBonus(comparison,row,key);return `<td>${bonus>0?'+':''}${Number(bonus.toFixed(2))}${key==='magic_str'?'%':''}</td>`;}).join('')}<td>${signed(row.prayer)}</td>${['stab','slash','crush','magic','ranged'].map(key=>`<td class="gear-defence-column">${signed(row.defensive[key]||0)}</td>`).join('')}<td>${signed(row.defence,1)}</td></tr>${warnings.length?`<tr id="${warningRow}" class="gear-warning-row ${row.selected?'equipped-comparison':''}" ${expanded?'':'hidden'}><td id="${warningId}" colspan="${columnCount}">${warnings.map(warning=>'<p class="notice error" role="status">'+esc(warning)+'</p>').join('')}</td></tr>`:''}`;
 }).join('')}</tbody></table>`;
}
interface ComparisonDisplay {showEquipmentOverrides?:boolean;showDefences?:boolean;expandedWarnings?:ReadonlySet<string>}
export function renderGearComparison(comparison:GearComparison,selectable=false,display:ComparisonDisplay={}):string{
 const multi=[...comparison.rows,...(comparison.outclassed||[])].some(row=>row.aggregateDps!==null&&row.dps!==row.aggregateDps);
 const all=[...comparison.rows,...comparison.outclassed||[]],overrideCount=all.filter(row=>row.requiresEquipmentOverride&&!row.selected).length;
 const visible=(row:GearComparisonRow)=>display.showEquipmentOverrides||row.selected||!row.requiresEquipmentOverride;
 const rows=comparison.rows.filter(visible),hidden=(comparison.outclassed||[]).filter(visible);
 return `<p class="gear-choice-reason">${esc(comparison.reason)}</p><p class="small muted">${esc(comparison.context)}</p><p class="small">Cosmetic/skilling-only gear without combat benefit is omitted. Required protection and useful zero-stat effects are kept. The shown setup stays first. Alternatives rank by ${comparison.armourPriority==='tank'?'DPS, then relevant defence, then prayer':'DPS, then prayer, then average defence against this creature’s attack types'}. DPS and Δ describe the whole setup; prayer and defence are item bonuses.${selectable?' Use item saves this slot for this creature/style and refreshes its task timing and associated masters. Other slots are optimised around your choices. Override alternatives are hidden until enabled below; use the red ! icon on a row to expand its equipment warning.':''}</p>${hidden.length?`<p class="small muted">${hidden.length} strictly outclassed ${hidden.length===1?'item hidden':'items hidden'} · stat trade-offs, charged/consumable gear, special utility and your shown item are kept.</p>`:''}${overrideCount?`<label class="check"><input type="checkbox" data-gear-overrides ${display.showEquipmentOverrides?'checked':''}>Show alternatives that override required equipment (${overrideCount})</label>`:''}<label class="check"><input type="checkbox" data-gear-defences ${display.showDefences?'checked':''}>Show individual defensive bonuses</label>${!rows.length&&!hidden.length&&overrideCount?'<p class="notice small">No alternatives retaining the required equipment are available. Enable the checkbox above to review overrides.</p>':''}<div class="gear-comparison-scroll">${gearTable(comparison,rows,selectable,multi,display.showDefences,display.expandedWarnings)}</div>${hidden.length?`<details class="outclassed-gear"><summary>Show ${hidden.length} strictly outclassed ${hidden.length===1?'item':'items'}</summary><p class="small muted">These have an available permanent upgrade with no worse bonuses, attack speed, weight or setup DPS. You can still select an intentional downgrade.</p><div class="gear-comparison-scroll">${gearTable(comparison,hidden,selectable,multi,display.showDefences,display.expandedWarnings)}</div></details>`:''}<details><summary>Comparison assumptions</summary><p class="small muted">${esc(comparison.notes)}</p></details>`;
}

interface InspectorContext {profile:Profile;guide:GuideState;results?:GuideCombat;key:string}
/** Click-opened, cancellable comparisons avoid work while browsing gear slots. */
export class GearInspector {
 private panel=document.createElement('section');private anchor:HTMLElement|null=null;
 private worker?:CalculationWorker;private cache=new Map<string,GearComparison>();private contextKey='';private sequence=0;
 private comparison?:GearComparison;private showEquipmentOverrides=false;private expandedWarnings=new Set<string>();
 private selectionContext?:{context:InspectorContext;result:CombatResult;family:Family;slot:EquipmentSlot;selectable:boolean};
 constructor(private source:string,private context:()=>InspectorContext,private select?:(choice:GearSelection,context:InspectorContext,result:CombatResult)=>void){
  this.panel.id='gear-comparison';this.panel.className='gear-comparison';this.panel.setAttribute('popover','manual');this.panel.setAttribute('role','dialog');this.panel.setAttribute('aria-label','Why this gear was selected');
  document.body.append(this.panel);
  this.panel.addEventListener('click',event=>{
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
   const control=input.hasAttribute('data-gear-overrides')?'data-gear-overrides':input.hasAttribute('data-gear-defences')?'data-gear-defences':undefined;
   if(!control||!this.comparison)return;
   if(control==='data-gear-overrides')this.showEquipmentOverrides=input.checked;this.show(this.comparison);
   this.panel.querySelector<HTMLInputElement>('['+control+']')?.focus({preventScroll:true});
  });
  document.addEventListener('keydown',event=>{if(event.key==='Escape'){this.close();}});
  document.addEventListener('click',event=>{
   const target=event.target as HTMLElement,info=target.closest('[data-gear-info]');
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
  this.comparison=undefined;this.showEquipmentOverrides=false;this.expandedWarnings.clear();
  this.anchor?.querySelector('[data-gear-info]')?.setAttribute('aria-expanded','false');this.anchor=null;
  if(this.panel.matches(':popover-open'))this.panel.hidePopover();
 }
 private open(anchor:HTMLElement):void{
  if(anchor===this.anchor)return;
  const context=this.context(),family=anchor.dataset.gearFamily as Family,slot=anchor.dataset.gearSlot as EquipmentSlot,tier=anchor.dataset.gearTier as 'mid'|'max'|undefined,result=tier?context.results?.[tier]:context.results?.styles[family];
  if(!result||!result.supported&&result.missingEquipment!==slot&&!(result.missingEquipment&&slot==='weapon'))return;
  this.close();this.selectionContext={context,result,family,slot,selectable:!tier};this.anchor=anchor;anchor.querySelector('[data-gear-info]')?.setAttribute('aria-expanded','true');
  if(this.contextKey!==context.key){this.cache.clear();this.contextKey=context.key;}
  this.panel.innerHTML=`<header><h3>${slotNames[slot]} · ${esc(family)} gear choice</h3><button data-gear-close aria-label="Close gear comparison">×</button></header><div class="gear-comparison-body" aria-live="polite"><p>Comparing available ${slotNames[slot].toLowerCase()} items…</p></div>`;
  this.panel.showPopover();this.position();
  const key=(tier||'owned')+'|'+family+'|'+slot,saved=this.cache.get(key);if(saved){this.show(saved);return;}
  const worker=new CalculationWorker(this.source);this.worker=worker;
  const id=++this.sequence;
  worker.onmessage=event=>{
   if(this.worker!==worker||event.data.id!==id)return;
   if(event.data.kind==='progress'){this.panel.querySelector('.gear-comparison-body')!.innerHTML='<p>Comparing gear: '+Math.min(100,Math.floor(event.data.done/Math.max(1,event.data.total)*100))+'% · '+esc(event.data.current||'Calculating')+'</p>';return;}
   if(event.data.kind==='error'){this.showError(event.data.message);return;}
   if(event.data.kind!=='gear-detail')return;
   this.cache.set(key,event.data.result);this.show(event.data.result);worker.terminate();this.worker=undefined;
  };
  worker.onerror=()=>this.showError('Comparison failed. Close and click the gear slot again to retry.');
  worker.postMessage({id,kind:'gear-detail',profile:context.profile,guide:context.guide,combat:result satisfies CombatResult,slot});
 }
 private show(value:GearComparison):void{
  const showDefences=this.panel.querySelector<HTMLInputElement>('[data-gear-defences]')?.checked===true,scroll=this.panel.scrollTop;
  const outclassedOpen=this.panel.querySelector<HTMLDetailsElement>('.outclassed-gear')?.open===true;
  this.comparison=value;
  this.panel.querySelector('.gear-comparison-body')!.innerHTML=renderGearComparison(value,this.selectionContext?.selectable,{showEquipmentOverrides:this.showEquipmentOverrides,showDefences,expandedWarnings:this.expandedWarnings});
  const outclassed=this.panel.querySelector<HTMLDetailsElement>('.outclassed-gear');if(outclassed)outclassed.open=outclassedOpen;
  enhanceSelectionSurfaces(this.panel);this.position();this.panel.scrollTop=scroll;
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
