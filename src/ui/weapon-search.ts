import type {GearComparison,GearComparisonRow,prepareGearComparison} from '../combat/comparisons';
import {equipmentDisplayName} from '../combat/equipment';
import {escapeHtml as esc} from './html';

/** Keep the pending list in name order. Only the status of a finished weapon
 * changes in place. Detail rows use the same result as the full comparison. */
export class WeaponSearch {
 private items:{id:number;name:string;override:boolean}[];
 private measured=new Map<number,GearComparisonRow[]>();
 private matches:typeof this.items;
 private filtered=false;
 complete?:GearComparison;
 constructor(private job:ReturnType<typeof prepareGearComparison>){
  this.items=job.items.map(item=>({id:item.id,name:equipmentDisplayName(item),override:job.needsOverride(item)}))
   .sort((a,b)=>a.name.localeCompare(b.name)||a.id-b.id);
  this.matches=this.items;
 }
 filter(query:string,itemId?:number):number[]{
  const term=query.trim().toLowerCase();
  this.filtered=!!term||itemId!==undefined;
  this.matches=this.items.filter(item=>itemId!==undefined?item.id===itemId:item.name.toLowerCase().includes(term)||String(item.id)===term);
  return this.filtered?this.matches.map(item=>item.id):[];
 }
 add(rows:GearComparisonRow[]):void{this.measured.set(rows[0].id,rows);}
 status(id:number):string{
  const rows=this.measured.get(id);if(!rows)return 'DPS pending';
  const values=rows.flatMap(row=>row.dps===null?[]:[row.dps]);
  return values.length?(rows.length>1?'Up to ':'')+Math.max(...values).toFixed(3)+' DPS':'Unavailable';
 }
 result():GearComparison|undefined{
  if(!this.filtered)return this.complete;
  if(!this.matches.length)return;
  if(this.complete){
   const ids=new Set(this.matches.map(item=>item.id));
   // A named search also reveals intentional downgrades with their upgrade labels.
   const rows=[...this.complete.rows,...this.complete.outclassed??[]].filter(row=>ids.has(row.id));
   return {...this.complete,rows,outclassed:[]};
  }
  if(this.matches.every(item=>this.measured.has(item.id))){
   return this.job.finish(this.matches.flatMap(item=>this.measured.get(item.id)!),true);
  }
 }
 pending(overrides:boolean):string{
  if(!this.matches.length)return '<p class="notice small">No matching weapons. Try a different name or item ID.</p>';
  const hidden=this.matches.filter(item=>item.override).length;
  const visible=this.matches.filter(item=>!item.override||overrides);
  return `${hidden?`<label class="check"><input type="checkbox" data-gear-overrides ${overrides?'checked':''}>Show alternatives that override required equipment (${hidden})</label>`:''}
   ${visible.length?`<p class="small muted">Preview a weapon to calculate it next. Your saved gear and style stay unchanged until you choose to use it.</p>
    <div class="gear-pending-list">${visible.map(item=>`<button data-gear-preview="${item.id}" aria-label="Preview ${esc(item.name)}"><span>${esc(item.name)}${item.override?' · Overrides protection':''}</span><span data-gear-value="${item.id}">${this.status(item.id)}</span></button>`).join('')}</div>`:'<p class="notice small">Only equipment overrides match this search. Enable the checkbox above to review overrides.</p>'}`;
 }
}
