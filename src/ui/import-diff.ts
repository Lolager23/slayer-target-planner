import type {Profile} from '../domain/types';
import type {BankPreview} from '../state/bank';
import names from '../../data/item-names.json';
import {escapeHtml as esc} from './html';

export function itemDiff(p:Profile,preview:BankPreview){
 const old=p.bank?.snapshots[preview.kind],next=preview.snapshot;
 const rows:string[]=[];
 for(const field of ['items','travelItems'] as const){
  const a=old?.[field]||{},b=next[field]||{};
  for(const id of new Set([...Object.keys(a),...Object.keys(b)])){
   const before=a[id]??0,after=b[id]??0;
   if(before===after)continue;
   const name=(names as Record<string,string>)[id]||id;
   const override=(preview.kind==='group_storage'?p.bank?.groupManual:p.bank?.manual)?.[id];
   rows.push('<tr><th>'+esc(name)+' <small>'+esc(id)+(field==='travelItems'?' · travel':'')+'</small></th><td>'+before+'</td><td>'+after+'</td><td>'+(after>before?'+':'')+(after-before)+(override!==undefined?' · manual total '+override+' kept':'')+'</td></tr>');
  }
 }
 return '<details class="snapshot-diff"><summary>'+esc(preview.kind.replace('_',' '))+' · '+rows.length+' quantity change'+(rows.length===1?'':'s')+'</summary>'+(rows.length?'<div class="tablewrap"><table><thead><tr><th>Snapshot item</th><th>Before</th><th>After</th><th>Change</th></tr></thead><tbody>'+rows.join('')+'</tbody></table></div>':'No change to imported quantities.')+'</details>';
}
export function gearAssumption(p:Profile){
 return '<p><strong>Destination · '+esc(p.name)+'</strong> · '+(p.assumeAllGear?'All gear assumed. Importing updates the bank. Disable the all-gear assumption to limit recommendations to owned gear.':'Owned gear with manual totals preserved.')+'</p>';
}
