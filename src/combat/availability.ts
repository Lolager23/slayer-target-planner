import {canonicalInventoryId} from './item-ids';
import type {Profile} from '../domain/types';
import type {EquipmentItem} from './types';
import {ITEMS,ownedItems,equipmentItem} from './equipment';
import {ordinaryCombatEquipment} from './item-eligibility';

/** Ordinary-game equipment only: activity/seasonal/PvP-only items cannot be
 * assumed usable for a normal Slayer encounter. Equivalent cosmetic/charge
 * variants share the engine's canonical identity and need one candidate. */
const assumed=[...new Map(ITEMS.filter(ordinaryCombatEquipment).map(item=>[canonicalInventoryId(item.id),equipmentItem(item.id)!])).values()].filter(ordinaryCombatEquipment);

export function availableItems(p:Profile):EquipmentItem[]{
  return p.assumeAllGear===true?[...assumed]:ownedItems(p).filter(ordinaryCombatEquipment);
}
