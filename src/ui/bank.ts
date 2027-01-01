import {itemDiff,gearAssumption} from './import-diff';
import {panel,sectionNav} from './page-sections';
import type {Profile} from '../domain/types';
import type {GuideRecord} from '../guide/types';
import {renderBankEquipment,type BankSort} from './bank-equipment';
import {bankRows} from './bank-items';
import type {BankKind} from '../combat/types';
import {emptyBank,ownedQuantities,type BankPreview} from '../state/bank';
import {equipmentItem} from '../combat/equipment';
import names from '../../data/item-names.json';
import {escapeHtml as esc} from './html';
const allNames:Record<string,string>=names;
export const itemName=(id:number)=>equipmentItem(id)?.name||allNames[id]||'Unknown item '+id;
export const BANK_KINDS:[BankKind,string][]=[['bank','Personal bank'],['inventory','Inventory'],['equipment','Worn equipment'],['group_storage','Group Storage']];
export interface BankView {query:string;previews:BankPreview[];levels:Record<string,number>|null;account:string|null;kind:string;group:boolean;slot?:string;filter?:string;page?:number;pageSize?:number;sort?:BankSort;descending?:boolean;addQuantity?:string;gearReturn?:{profileId:string;variantId:string;name:string}}
/** Open a personal equipment search without changing inventory or pending imports. */
export function gearBankSearch(view:BankView,p:Profile,record:GuideRecord,query:string):BankView{
 return {...view,query,page:0,slot:'',filter:'',group:false,addQuantity:'1',gearReturn:{profileId:p.id,variantId:record.id,name:record.name}};
}
function snapshotChanges(p:Profile,preview:BankPreview){
 const previous=p.bank?.snapshots[preview.kind]?.items??{},next=preview.snapshot.items;
 const ids=Object.keys(next),added=ids.filter(id=>!previous[id]).length;
 const changed=ids.filter(id=>previous[id]&&previous[id]!==next[id]).length;
 const removed=Object.keys(previous).filter(id=>!next[id]).length;
 return '<p>Snapshot changes · '+added+' added · '+removed+' removed · '+changed+' quantities changed.'+
  (removed&&!ids.length?' <strong>This clears all imported gear in this container.</strong>':'')+'</p>';
}
export function renderBank(p:Profile,view:BankView,desktop=false):string{
 const bank=p.bank??emptyBank(),all=Object.entries(ownedQuantities(bank)).filter(([,n])=>n>0),gear=bankRows(p,view.group).rows.filter(row=>row.quantity>0);
 const manualCount=Object.keys(bank.manual).length+Object.keys(bank.groupManual).length;
 return `<h1>Bank & gear</h1>
 <p class="muted">${esc(p.name)} · ${all.length} owned item types · ${gear.length} combat items · ${manualCount} manual ${manualCount===1?'quantity':'quantities'}</p>
 ${p.assumeAllGear?'<p class="notice"><strong>All gear assumed.</strong> Calculations can use gear outside your bank. This list shows only your actual imported/manual gear. <button data-route="settings" data-settings-section="settings-combat">Combat settings</button></p>':''}
 ${sectionNav('Bank & gear',[['stock','Recorded gear'],['add','Add equipment'],['imports',view.previews.length||view.levels?'Review import':'Import & backup']])}
 ${renderBankEquipment(p,view)}
 ${panel('imports',`<section class="card"><h2>Import gear</h2><p>Choose local RuneLite exports for ${esc(p.name)}. Gear and recognised teleport stock stay on this device.</p><div class="tools"><button data-action="find-account-exports">${desktop?'Find RuneLite character exports':'Choose RuneLite character folder'}</button><button data-bank-action="choose">Import individual gear files</button><button data-action="export-profile">Export character backup</button><button data-route="guide">Open Creature guide</button></div><label>Import source<select id="bank-import-kind"><option value="auto">Detect from export</option>${BANK_KINDS.map(([id,label])=>`<option value="${id}" ${view.kind===id?'selected':''}>${label}</option>`).join('')}</select></label><details><summary>Export instructions and Group Storage</summary><ol><li>Enable bank, inventory, equipment and character exporting in RuneLite’s Character Export plugin.</li><li>Open your bank, then use Sync Available / Open Folder. Choose bank.json, inventory.json, equipment.json and optionally character.json from the correct character folder.</li><li>Review and apply the local snapshots below. Reimporting a container replaces that snapshot, while manual quantities remain in effect.</li></ol><p>Character Export currently has no Group Storage exporter. Add shared gear under Add equipment, or import a separate items-array snapshot explicitly as Group Storage. Shared items only count when you enable them.</p><p class="small muted">A bank file may omit the account name. A snapshot is not live inventory; charges, supplies and item quest/diary unlocks need your review. Placeholder/zero-quantity rows do not count.</p></details>
 ${view.previews.length||view.levels?`<div class="notice"><h3>Review import into ${esc(p.name)}</h3>${gearAssumption(p)}${view.previews.map(preview=>`<p><strong>${esc(BANK_KINDS.find(([id])=>id===preview.kind)?.[1])}</strong>: ${Object.keys(preview.snapshot.items).length} item types · account ${esc(preview.snapshot.account||'not supplied')} · ${esc(preview.snapshot.at||'date unknown')}</p>${snapshotChanges(p,preview)}${itemDiff(p,preview)}<ul>${preview.warnings.map(w=>`<li>${esc(w)}</li>`).join('')}</ul>`).join('')}${view.levels?`<p>Base combat skills for ${esc(view.account||'account not supplied')}: ${Object.entries(view.levels).filter(([key])=>['attack','strength','defence','magic','ranged','prayer','hitpoints'].includes(key)).map(([name,n])=>esc(name)+' '+n).join(' · ')}.</p>`:''}<label class="check"><input id="bank-enable-timing" type="checkbox" checked>${p.assumeAllGear?'Enable calculated timing with all gear assumed. To use only imported gear, turn off the all-gear assumption in Combat settings.':'Enable calculated owned-gear timing after applying'}</label><div class="tools"><button data-bank-action="apply">Apply reviewed import</button><button data-bank-action="cancel">Cancel import</button></div></div>`:''}</section><section class="card"><h2>Imported containers</h2>${Object.entries(bank.snapshots).map(([kind,snapshot])=>`<p><strong>${esc(BANK_KINDS.find(([id])=>id===kind)?.[1])}</strong> · ${Object.keys(snapshot!.items).length} item types · ${esc(snapshot!.at||'timestamp unknown')}</p>`).join('')||'<p>No snapshots imported. Manual entries work without an export.</p>'}</section>`)}`;
}
