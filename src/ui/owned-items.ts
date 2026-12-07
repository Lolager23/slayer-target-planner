import atlas from './owned-art.json';
import type {EquipmentItem} from '../combat/types';
import {equipmentDisplayName} from '../combat/equipment';
import {itemWikiUrl} from './item-links';
import {escapeHtml} from './html';
const entries:Record<string,{frame:number}>=atlas.entries;
export function ownedItemIcon(item:EquipmentItem):string{
 const entry=entries[item.id];
 return entry?`<span class="owned-item-icon" aria-hidden="true" style="--item-col:${entry.frame%atlas.columns};--item-row:${Math.floor(entry.frame/atlas.columns)};--item-cols:${atlas.columns};--item-rows:${atlas.rows}"></span>`:'<span aria-hidden="true" class="unknown-item-icon">◇</span>';
}
export function ownedItemLink(item:EquipmentItem):string{
 const name=equipmentDisplayName(item);
 return `<span class="item-reference">${ownedItemIcon(item)}<a class="item-link" href="${escapeHtml(itemWikiUrl(item.name))}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(name)} — OSRS Wiki"><span>${escapeHtml(name)}</span></a></span>`;
}
