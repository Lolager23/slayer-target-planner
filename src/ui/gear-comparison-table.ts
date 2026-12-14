import type {GearComparison,GearComparisonRow} from '../combat/comparisons';
import {equipmentItem,slotNames} from '../combat/equipment';
import {ownedItemLink} from './owned-items';
import {escapeHtml as esc} from './html';

const signed=(n:number,digits=0)=>(n>0?'+':'')+n.toFixed(digits);
const damageBonuses=[['str','Melee STR'],['ranged_str','Ranged STR'],['magic_str','Magic damage']] as const;
const accuracyTypes=['stab','slash','crush','magic','ranged'] as const;
type DamageBonus=typeof damageBonuses[number][0];
type AccuracyType=typeof accuracyTypes[number];
export type GearSortKey='name'|'preferenceScore'|'dps'|'delta'|'aggregateDps'|'prayer'|'defence'|`bonus:${DamageBonus}`|`attack:${AccuracyType}`|`defence:${AccuracyType}`;
export interface GearSort {key:GearSortKey;direction:'ascending'|'descending'}
export interface GearTableDisplay {expandedWarnings?:ReadonlySet<string>;showDefences?:boolean;showAttacks?:boolean;sort?:GearSort;styleName?:string;savedStyle?:string}
const sortKeys:readonly string[]=['name','preferenceScore','dps','delta','aggregateDps','prayer','defence',...damageBonuses.map(([key])=>'bonus:'+key),...accuracyTypes.flatMap(key=>['attack:'+key,'defence:'+key])];
export function nextGearSort(current:GearSort|undefined,key:string):GearSort|undefined{
 if(!sortKeys.includes(key))return current;
 return {key:key as GearSortKey,direction:current?.key===key?(current.direction==='ascending'?'descending':'ascending'):key==='name'?'ascending':'descending'};
}
/** Weapon rows include the listed ammunition, matching the damage-bonus columns. */
export function gearAttackBonus(comparison:GearComparison,row:GearComparisonRow,key:AccuracyType):number{
 const item=equipmentItem(row.id),ammo=comparison.slot==='weapon'&&row.ammoId?equipmentItem(row.ammoId):undefined;
 return (item?.offensive[key]??0)+(ammo?.offensive[key]??0);
}
function itemBonus(comparison:GearComparison,row:GearComparisonRow,key:DamageBonus):number{
 const item=equipmentItem(row.id),ammo=comparison.slot==='weapon'&&row.ammoId?equipmentItem(row.ammoId):undefined;
 const value=(item?.bonuses[key]??0)+(ammo?.bonuses[key]??0);
 // The pinned engine stores magic damage in tenths of a percentage point.
 return key==='magic_str'?value/10:value;
}
function sortValue(comparison:GearComparison,row:GearComparisonRow,key:GearSortKey):number|string|null{
 if(key==='name')return row.name+(row.ammoId?' / '+(equipmentItem(row.ammoId)?.name??row.ammoId):'');
 if(key.startsWith('bonus:'))return itemBonus(comparison,row,key.slice(6) as DamageBonus);
 if(key.startsWith('attack:'))return gearAttackBonus(comparison,row,key.slice(7) as AccuracyType);
 if(key.startsWith('defence:'))return row.defensive[key.slice(8)]??0;
 if(key==='preferenceScore')return row.preferenceScore??null;
 return row[key as 'dps'|'delta'|'aggregateDps'|'prayer'|'defence'];
}
/** Missing DPS stays last in either direction; equal values keep the original recommendation order. */
export function sortGearRows(comparison:GearComparison,rows:GearComparisonRow[],sort?:GearSort):GearComparisonRow[]{
 if(!sort)return [...rows];
 return rows.map((row,index)=>({row,index,value:sortValue(comparison,row,sort.key)})).sort((a,b)=>{
  if(a.value===null||b.value===null)return a.value===b.value?a.index-b.index:a.value===null?1:-1;
  const order=typeof a.value==='string'?a.value.localeCompare(String(b.value),undefined,{numeric:true}):a.value-(b.value as number);
  return order*(sort.direction==='ascending'?1:-1)||a.index-b.index;
 }).map(entry=>entry.row);
}
export function gearTable(comparison:GearComparison,rows:GearComparisonRow[],selectable:boolean,multi:boolean,display:GearTableDisplay={}):string{
 const columns=damageBonuses.filter(([key])=>[...comparison.rows,...(comparison.outclassed||[])].some(row=>itemBonus(comparison,row,key)!==0));
 const weighted=(comparison.prayerDpsValue??0)>0;
 const columnCount=5+Number(weighted)+Number(selectable)+Number(multi)+columns.length+(display.showDefences?5:0)+(display.showAttacks?5:0);
 const heading=(key:GearSortKey,name:string,css='',title='')=>`<th${css?' class="'+css+'"':''} aria-sort="${display.sort?.key===key?display.sort.direction:'none'}"><button data-gear-sort="${key}" aria-label="Sort by ${esc(title||name)}"${title?' title="'+esc(title)+'"':''}>${esc(name)}${display.sort?.key===key?'<span aria-hidden="true">'+(display.sort.direction==='ascending'?' ↑':' ↓')+'</span>':''}</button></th>`;
 return `<table><thead><tr>${heading('name',(comparison.assumed?'Available':'Owned')+' '+slotNames[comparison.slot].toLowerCase())}${selectable?'<th>Selection</th>':''}${heading('dps',comparison.rebuildsWeapons?'Equipped DPS':'Setup DPS')}${weighted?heading('preferenceScore','Preference score','','Actual aggregate DPS + total setup prayer x '+comparison.prayerDpsValue+'; not damage'):''}${heading('delta','Δ DPS')}${multi?heading('aggregateDps','Stack DPS'):''}${columns.map(([key,name])=>heading('bonus:'+key as GearSortKey,name,'',name+' · '+(comparison.slot==='weapon'?'weapon plus listed ammunition':'item bonus')+(key==='magic_str'?'; percentage damage bonus':''))).join('')}${accuracyTypes.map(key=>heading('attack:'+key as GearSortKey,key.charAt(0).toUpperCase()+key.slice(1)+' ATK','gear-attack-column',key.charAt(0).toUpperCase()+key.slice(1)+' attack bonus')).join('')}${heading('prayer','Prayer')}${accuracyTypes.map(key=>heading('defence:'+key as GearSortKey,key.charAt(0).toUpperCase()+key.slice(1),'gear-defence-column',key.charAt(0).toUpperCase()+key.slice(1)+' defence bonus')).join('')}${heading('defence','Relevant defence')}</tr></thead><tbody>${sortGearRows(comparison,rows,display.sort).map(row=>{
  const item=equipmentItem(row.id),ammo=row.ammoId?equipmentItem(row.ammoId):undefined;
  const warnings=row.equipmentWarnings||[],warningId='gear-warning-'+comparison.slot+'-'+row.id+'-'+(row.ammoId??'none');
  const use=warnings.length?'Use anyway':comparison.slot==='weapon'?'Use weapon':'Use item';
  const action=display.styleName?use+' and '+(display.styleName===display.savedStyle?'keep ':'switch to ')+display.styleName:use;
  const warningRow=warningId+'-row',expanded=display.expandedWarnings?.has(warningRow)===true;
  const warningButton=warnings.length?`<button type="button" class="gear-warning-toggle" data-gear-warning="${warningRow}" aria-controls="${warningRow}" aria-expanded="${expanded}" aria-label="${expanded?'Hide':'Show'} equipment warning for ${esc(row.name)}${ammo?' with '+esc(ammo.name):''}" title="Equipment warning"><span aria-hidden="true">!</span></button>`:'';
  return `<tr class="${row.selected?'equipped-comparison':''}"><td>${item?ownedItemLink(item):esc(row.name)}${warningButton}${ammo?'<small>with '+ownedItemLink(ammo)+'</small>':''}${row.upgrade?'<small>Strict upgrade: '+esc(row.upgrade)+'</small>':''}${row.selected?'<span class="badge">Shown setup</span>':''}${!row.owned?`<span class="badge">${comparison.assumed?'Assumed available':'Example · not owned'}</span>`:''}${row.dps===null||comparison.slot==='weapon'?`<small>${esc(row.reason)}</small>`:''}</td>${selectable?`<td><button data-gear-pick="${row.id}" ${row.ammoId?`data-gear-ammo="${row.ammoId}"`:''} ${row.dps===null&&!row.pendingEquipment||!row.owned&&!comparison.assumed?'disabled':''} ${warnings.length?`aria-describedby="${warningId}"`:''} aria-pressed="${row.selected}" aria-label="${display.styleName?esc(action)+' · ':'Use '}${esc(row.name)}${ammo?' with '+esc(ammo.name):''}">${esc(action)}</button></td>`:''}<td>${row.dps===null?row.pendingEquipment?'Other equipment needed':'Unavailable':row.dps.toFixed(3)}</td>${weighted?`<td title="${row.totalPrayer??0} total setup prayer">${row.preferenceScore?.toFixed(3)??'-'}</td>`:''}<td>${row.delta===null?'—':signed(row.delta,3)}</td>${multi?`<td>${row.aggregateDps?.toFixed(3)??'—'}</td>`:''}${columns.map(([key])=>{const bonus=itemBonus(comparison,row,key);return `<td>${bonus>0?'+':''}${Number(bonus.toFixed(2))}${key==='magic_str'?'%':''}</td>`;}).join('')}${accuracyTypes.map(key=>`<td class="gear-attack-column">${signed(gearAttackBonus(comparison,row,key))}</td>`).join('')}<td>${signed(row.prayer)}</td>${accuracyTypes.map(key=>`<td class="gear-defence-column">${signed(row.defensive[key]||0)}</td>`).join('')}<td>${signed(row.defence,1)}</td></tr>${warnings.length?`<tr id="${warningRow}" class="gear-warning-row ${row.selected?'equipped-comparison':''}" ${expanded?'':'hidden'}><td id="${warningId}" colspan="${columnCount}">${warnings.map(warning=>'<p class="notice error" role="status">'+esc(warning)+'</p>').join('')}</td></tr>`:''}`;
 }).join('')}</tbody></table>`;
}
