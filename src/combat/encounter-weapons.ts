import type {GuideRecord} from '../guide/types';
import type {EquipmentItem} from './types';

export const isLeafy=(record:GuideRecord):boolean=>['turoth','kurask'].includes(record.id);
export const broadAmmo=(item:EquipmentItem):boolean=>/^(?:Amethyst broad bolts|Broad bolts|Broad arrows|Seeking broad arrows)$/.test(item.name);
export function allowedAmmunition(record:GuideRecord,item:EquipmentItem):boolean{
 return !isLeafy(record)||broadAmmo(item);
}
export function leafyWeapon(item:EquipmentItem):boolean{
 return /leaf-bladed|slayer.s staff|(?:toxic )?staff of the dead|staff of (light|balance)/i.test(item.name)||['Bow','Crossbow'].includes(item.category);
}

/** Retain passives before raw-stat screening; the engine still validates use. */
export function specialistWeapon(item:EquipmentItem):boolean{
 return /Obligator|Ursine chainmace|Viggora.s chainmace|Venator bow|chinchompa|Hallowfell|Twinflame staff|Soulreaper axe|Sunspear|Hallowed flail|Dual macuahuitl|halberd/i.test(item.name);
}
