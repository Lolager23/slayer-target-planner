import type {CombatResult} from './types';

/** Generated from the unrestricted search. Only the winning equipment and
 * attack are stored. Damage, kill time, protections and notes stay live. */
export type GearChoice=Pick<CombatResult,'loadout'|'style'|'spell'|'armourFallback'>;
interface Preset {identity:string;kits:Record<string,GearChoice>}
declare const MAXED_KITS:Preset|undefined;

const preset=typeof MAXED_KITS==='undefined'?undefined:MAXED_KITS;
// The first field of the combat identity is the character ID. Clones with
// otherwise identical inputs can share choices, never personal cache entries.
export function maxedKit(id:string,identity:string,key:string):GearChoice|undefined{
 if(!preset||identity.slice(JSON.stringify(id).length+2)!==preset.identity)return;
 return preset.kits[key];
}
