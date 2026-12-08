import type {Profile} from '../domain/types';
import type {EquipmentItem} from './types';
import {derivedCombatLevel} from '../state/combat-level';

/** Policy tiers, not damage rankings: enchantments keep their underlying metal. */
export const AMMUNITION_FAMILIES={
 arrows:{label:'Arrows (including seeking and brutal)',tiers:['bronze','iron','steel','black','mithril','adamant','rune','amethyst','dragon']},
 bolts:{label:'Metal bolts (including enchanted)',tiers:['bronze','blurite','iron','steel','mithril','adamant','rune','dragon']},
 darts:{label:'Darts (thrown and blowpipe)',tiers:['bronze','iron','steel','black','mithril','adamant','rune','amethyst','dragon']},
 knives:{label:'Knives',tiers:['bronze','iron','steel','black','mithril','adamant','rune','dragon']},
 thrownaxes:{label:'Throwing axes',tiers:['bronze','iron','steel','mithril','adamant','rune','dragon']},
 javelins:{label:'Javelins',tiers:['bronze','iron','steel','mithril','adamant','rune','amethyst','dragon']},
 broadBolts:{label:'Broad bolts',tiers:['broad','amethyst']},
 antlerBolts:{label:'Antler bolts',tiers:['sunlight','moonlight']},
 kebbitBolts:{label:'Kebbit bolts',tiers:['kebbit','long-kebbit']},
 chinchompas:{label:'Chinchompas',tiers:['grey','red','black']},
 tar:{label:'Salamander tar',tiers:['guam','marrentill','tarromin','harralander','irit']}
} as const;
export type AmmunitionFamily=keyof typeof AMMUNITION_FAMILIES;
export type AmmunitionMinimums=Partial<Record<AmmunitionFamily,string>>;
const common=new Set<AmmunitionFamily>(['arrows','bolts','darts','knives','thrownaxes','javelins']);
const rank:Record<string,number>={bronze:0,blurite:.5,iron:1,steel:2,black:2.5,mithril:3,adamant:4,rune:5,amethyst:6,dragon:7};
export const AUTOMATIC_AMMUNITION_BRACKETS=[[3,23,'all'],[24,43,'iron'],[44,64,'steel'],[65,85,'mithril'],[86,105,'adamant'],[106,126,'rune']] as const;
export function ammunitionCombatLevel(p:Profile):number|null{return p.levels.combat??derivedCombatLevel(p.levels);}
export function effectiveAmmunitionMinimum(p:Profile,family:AmmunitionFamily):string{
 const selected=p.combat?.ammunitionMinimums?.[family]??'auto';if(selected!=='auto')return selected;
 const combat=ammunitionCombatLevel(p);if(combat===null)return 'all';
 const level=Math.max(3,Math.min(126,combat));
 if(common.has(family))return AUTOMATIC_AMMUNITION_BRACKETS.find(([min,max])=>level>=min&&level<=max)?.[2]??'all';
 const tiers=AMMUNITION_FAMILIES[family].tiers,index=Math.min(tiers.length-1,Math.floor((level-3)*tiers.length/123));
 return index===0?'all':tiers[index];
}
export function ammunitionMinimumKey(p:Profile,style='auto'):string{
 const families=style==='melee'||style==='magic'?['tar']:Object.keys(AMMUNITION_FAMILIES);
 return JSON.stringify(families.map(family=>effectiveAmmunitionMinimum(p,family as AmmunitionFamily)));
}
export function validateAmmunitionMinimums(value:unknown):AmmunitionMinimums{
 if(value===undefined)return {};
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid minimum ammunition settings.');
 const result:AmmunitionMinimums={};
 for(const [key,tier]of Object.entries(value)){
  if(!Object.hasOwn(AMMUNITION_FAMILIES,key)||typeof tier!=='string'||!['auto','all',...AMMUNITION_FAMILIES[key as AmmunitionFamily].tiers].includes(tier))throw Error('Invalid ammunition family or minimum tier.');
  result[key as AmmunitionFamily]=tier;
 }return result;
}
export function ammunitionTier(item:EquipmentItem):{family:AmmunitionFamily;tier:string}|undefined{
 const name=item.name.toLowerCase();
 if(item.slot!=='ammo'&&item.category!=='Thrown'&&!/chinchompa/i.test(name))return;
 const metal=name.match(/^(?:seeking )?(bronze|blurite|iron|steel|black|mithril|adamant|rune|runite|amethyst|dragon) (?:fire )?(arrow|brutal|bolts|dart|knife|thrownaxe|javelin)\b/);
 if(metal){const families:Record<string,AmmunitionFamily>={arrow:'arrows',brutal:'arrows',bolts:'bolts',dart:'darts',knife:'knives',thrownaxe:'thrownaxes',javelin:'javelins'};return {family:families[metal[2]],tier:metal[1]==='runite'?'rune':metal[1]};}
 const gem=name.match(/^(opal|jade|pearl|topaz|sapphire|emerald|ruby|diamond|dragonstone|onyx)( dragon)? bolts(?: \(e\))?$/);
 if(gem)return {family:'bolts',tier:gem[2]?'dragon':({opal:'bronze',jade:'blurite',pearl:'iron',topaz:'steel',sapphire:'mithril',emerald:'mithril',ruby:'adamant',diamond:'adamant',dragonstone:'rune',onyx:'rune'} as Record<string,string>)[gem[1]]};
 if(name==='barbed bolts')return {family:'bolts',tier:'bronze'};
 if(/^(amethyst )?broad bolts$/.test(name))return {family:'broadBolts',tier:name.startsWith('amethyst')?'amethyst':'broad'};
 if(/^(sunlight|moonlight) antler bolts$/.test(name))return {family:'antlerBolts',tier:name.split(' ')[0]};
 if(/^(long )?kebbit bolts$/.test(name))return {family:'kebbitBolts',tier:name.startsWith('long')?'long-kebbit':'kebbit'};
 if(/^(red |black )?chinchompa$/.test(name))return {family:'chinchompas',tier:name==='chinchompa'?'grey':name.split(' ')[0]};
 if(/^(guam|marrentill|tarromin|harralander|irit) tar$/.test(name))return {family:'tar',tier:name.split(' ')[0]};
 // Single-tier/special ammunition (broad arrows, atlatl darts, bolt racks,
 // ogre arrows, holy water, etc.) has no comparable material floor.
}
export function meetsAmmunitionMinimum(p:Profile,item:EquipmentItem):boolean{
 const classified=ammunitionTier(item);if(!classified)return true;
 const minimum=effectiveAmmunitionMinimum(p,classified.family);if(minimum==='all')return true;
 if(common.has(classified.family))return rank[classified.tier]>=rank[minimum];
 const tiers:readonly string[]=AMMUNITION_FAMILIES[classified.family].tiers;return tiers.indexOf(classified.tier)>=tiers.indexOf(minimum);
}
/** Salamanders consume tar in all three styles; ordinary ammo is ranged-only. */
export function meetsCombatAmmunitionMinimum(p:Profile,item:EquipmentItem,style:string):boolean{
 return style!=='ranged'&&ammunitionTier(item)?.family!=='tar'||meetsAmmunitionMinimum(p,item);
}
export function ammunitionMinimumIssue(p:Profile,item:EquipmentItem):string|undefined{
 const classified=ammunitionTier(item);if(!classified||meetsAmmunitionMinimum(p,item))return;
 return item.name+' is below the '+effectiveAmmunitionMinimum(p,classified.family)+' minimum for '+AMMUNITION_FAMILIES[classified.family].label.toLowerCase()+'. Choose higher-tier ammunition, reset this style’s gear choices, or lower Minimum ammunition in Settings. Your bank records are unchanged.';
}
