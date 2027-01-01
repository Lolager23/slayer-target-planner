import {panel} from './page-sections';
import type {Profile} from '../domain/types';
import type {BankView} from './bank';
import {bankRows,bankSuggestions,bankItemName,type BankRow} from './bank-items';
import {EQUIPMENT_SLOTS} from '../combat/types';
import {slotNames} from '../combat/equipment';
import {ownedItemIcon,ownedItemLink} from './owned-items';
import {escapeHtml as esc} from './html';

export const BANK_PAGE_SIZES=[10,25,50,100] as const;
export const BANK_SORTS=['name','slot','quantity','manual','requirements'] as const;
export type BankSort=typeof BANK_SORTS[number];
export function bankViewAction(view:BankView,action:string,value:string):boolean{
 if(action==='sort'&&BANK_SORTS.includes(value as BankSort)){view.descending=(view.sort||'name')===value?!view.descending:false;view.sort=value as BankSort;view.page=0;}
 else if(action==='page'){const page=Number(value);if(!Number.isSafeInteger(page)||page<0)return false;view.page=page;}
 else if(action==='size'){const size=Number(value);if(!BANK_PAGE_SIZES.includes(size as typeof BANK_PAGE_SIZES[number]))return false;view.pageSize=size;view.page=0;}
 else if(action==='filter'){view.filter=value;view.page=0;}
 else if(action==='slot'){view.slot=value;view.page=0;}
 else return false;
 return true;
}
export function bankPage(p:Profile,view:BankView){
 const {rows,hidden}=bankRows(p,view.group),term=(view.filter||'').trim().toLowerCase(),sort=view.sort||'name';
 const filtered=rows.filter(row=>(!view.slot||row.item.slot===view.slot)&&(!term||bankItemName(row.item).toLowerCase().includes(term)||String(row.item.id)===term));
 const value=(row:BankRow)=>sort==='name'?bankItemName(row.item):sort==='slot'?slotNames[row.item.slot]:sort==='quantity'?row.quantity:sort==='manual'?row.manual??-1:row.requirements;
 filtered.sort((a,b)=>{const left=value(a),right=value(b);return (typeof left==='number'&&typeof right==='number'?left-right:String(left).localeCompare(String(right)))*(view.descending?-1:1)||a.item.id-b.item.id;});
 const size=BANK_PAGE_SIZES.includes(view.pageSize as typeof BANK_PAGE_SIZES[number])?view.pageSize!:25,pages=Math.max(1,Math.ceil(filtered.length/size)),page=Math.max(0,Math.min(pages-1,view.page||0));
 return {rows:filtered.slice(page*size,(page+1)*size),count:filtered.length,hidden,page,pages,size};
}
function pagination(page:ReturnType<typeof bankPage>,position='top'):string{
 if(page.pages<=1)return '';
 return `<div class="bank-pagination"><span>${page.count?`${page.page*page.size+1}–${Math.min((page.page+1)*page.size,page.count)} of ${page.count} items`:'No matching items'}</span><div class="tools"><button id="bank-page-${position}-first" data-bank-page="0" ${page.page===0?'disabled':''} aria-label="First equipment page">« First</button><button id="bank-page-${position}-previous" data-bank-page="${Math.max(0,page.page-1)}" ${page.page===0?'disabled':''}>Previous</button><span>Page ${page.page+1} of ${page.pages}</span><button id="bank-page-${position}-next" data-bank-page="${page.page+1}" ${page.page===page.pages-1?'disabled':''}>Next</button><button id="bank-page-${position}-last" data-bank-page="${page.pages-1}" ${page.page===page.pages-1?'disabled':''} aria-label="Last equipment page">Last »</button></div></div>`;
}
export function renderBankEquipment(p:Profile,view:BankView):string{
 const page=bankPage(p,view),suggestions=bankSuggestions(p,view.query),sort=view.sort||'name';
 const header=(key:BankSort,label:string)=>`<th scope="col" aria-sort="${key===sort?(view.descending?'descending':'ascending'):'none'}"><button id="bank-sort-${key}" data-bank-sort="${key}">${label}<span aria-hidden="true">${key===sort?(view.descending?' ↓':' ↑'):' ↕'}</span></button></th>`;
 return `<div class="bank-container">${view.group?'Editing shared gear':'Editing personal gear'}<label>Container<select id="bank-manual-group"><option value="personal" ${!view.group?'selected':''}>Personal items</option><option value="group" ${view.group?'selected':''}>Group Storage</option></select></label></div>
 ${panel('add',`<section class="card bank-add"><div class="bank-section-heading"><div><h2>Add equipment</h2><p class="muted">Find an item, then add it to your recorded gear.</p></div></div>
 ${view.gearReturn?.profileId===p.id?`<div class="gear-bank-return"><button data-gear-return="${esc(view.gearReturn.variantId)}">Back to ${esc(view.gearReturn.name)} gear</button><span class="small">Only add items you own. Searching leaves your bank unchanged.</span></div>`:''}
 <div class="bank-add-controls"><label>Find equipment or item ID<input id="bank-query" type="search" value="${esc(view.query)}" placeholder="e.g. Abyssal whip" aria-controls="bank-search-results"></label><label>Quantity to add<input id="bank-add-quantity" type="number" value="${esc(view.addQuantity??'1')}" min="1" max="2147483647" step="1"></label></div>${view.query.trim()?`<div class="bank-search-caption">${suggestions.length} matching equipment ${suggestions.length===1?'type':'types'}</div><div id="bank-search-results" class="bank-suggestions" aria-label="Matching equipment">${suggestions.map(item=>`<button id="bank-add-${item.id}" data-bank-add="${item.id}" aria-label="Add ${esc(bankItemName(item))}">${ownedItemIcon(item)}<span><strong>${esc(bankItemName(item))}</strong><small>${slotNames[item.slot]} · #${item.id}</small></span><span class="bank-add-label">+ Add</span></button>`).join('')||'<p class="muted">No combat equipment matches. Try another name or item ID.</p>'}</div>`:'<p class="small muted">Equivalent charge variants share one item. Broken or unpowered gear is not treated as charged.</p>'}</section>`)}
 ${panel('stock',`<section class="card bank-owned"><div class="bank-section-heading"><div><h2>${view.group?'Group Storage':'Your'} combat gear</h2><p class="muted">${page.hidden?`${page.hidden} non-combat, obsolete or strictly outclassed ${page.hidden===1?'entry hidden':'entries hidden'}. `:''}Imported records are retained.</p></div><label>Rows per page<select id="bank-page-size">${BANK_PAGE_SIZES.map(size=>`<option value="${size}" ${page.size===size?'selected':''}>${size}</option>`).join('')}</select></label></div><div class="bank-filters"><label>Search owned equipment<input id="bank-filter" type="search" value="${esc(view.filter||'')}" placeholder="Filter your gear"></label><label>Filter by gear slot<select id="bank-slot"><option value="">All gear slots</option>${EQUIPMENT_SLOTS.map(slot=>`<option value="${slot}" ${view.slot===slot?'selected':''}>${slotNames[slot]}</option>`).join('')}</select></label></div><label class="check"><input type="checkbox" data-bank-include-group ${p.bank?.includeGroup?'checked':''}>Include available Group Storage gear in Best in your Slots</label>${pagination(page)}<div class="tablewrap bank-table"><table><caption class="sr-only">Recorded combat equipment. Select a column heading to sort.</caption><thead><tr>${header('name','Item')}${header('slot','Slot')}${header('quantity','Available total')}${header('manual',(view.group?'Group':'Personal')+' manual total')}${header('requirements','Requirements')}<th scope="col">Override</th></tr></thead><tbody>${page.rows.map(row=>`<tr><td>${ownedItemLink(row.item)}<small>#${row.item.id}</small></td><td>${slotNames[row.item.slot]}</td><td>${row.quantity.toLocaleString()}</td><td><input type="number" min="0" max="2147483647" step="1" id="owned-quantity-${row.item.id}" aria-label="Manual quantity of ${esc(bankItemName(row.item))}" data-bank-quantity="${row.item.id}" value="${row.manual??''}" placeholder="Auto"></td><td>${esc(row.requirements)}</td><td><button data-bank-clear="${row.item.id}" ${row.manual===undefined?'disabled':''}>Clear manual</button></td></tr>`).join('')||'<tr><td colspan="6" class="bank-empty">No matching combat gear. <button data-section-view="add">Add equipment</button> <button data-section-view="imports">Import gear</button></td></tr>'}</tbody></table></div>${pagination(page,'bottom')}<p class="small muted bank-help">Manual quantities replace imported totals and survive later imports. Set zero to mark an item unavailable, or clear manual to use the imported quantity.</p></section>`)}`;
}
