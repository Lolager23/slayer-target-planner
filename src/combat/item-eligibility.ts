import exclusions from '../../data/assumed-gear-exclusions.json';
import type {EquipmentItem} from './types';
import {hasCombatImpact} from './combat-impact';

export function temporaryEquipment(item:EquipmentItem):boolean{
 return /\((basic|attuned|perfected)\)/i.test(item.name)||item.id>=22227&&item.id<=22230||/last man standing|emir.s arena|beta|tournament/i.test(item.version);
}

/** Uncharged jewellery retains its stats; unpowered weapons/armour do not. */
export function usableEquipmentState(item:EquipmentItem):boolean{
 return !/empty|broken|inactive|\b0\b/i.test(item.version)&&
  (!/uncharged/i.test(item.version)||['neck','ring','shield'].includes(item.slot));
}

export function ordinaryCombatEquipment(item:EquipmentItem):boolean{
 return usableEquipmentState(item)&&hasCombatImpact(item)&&!temporaryEquipment(item)&&
  !Object.hasOwn(exclusions.items,item.id)&&
  !/historical|obsolete|removed|unobtainable|deadman|last man standing|emir.s arena|beta|tournament|leagues|\(bh\)|blighted/i.test(item.name+' '+item.version)&&
  (!/^echo /i.test(item.name)||/^echo boots$/i.test(item.name));
}
