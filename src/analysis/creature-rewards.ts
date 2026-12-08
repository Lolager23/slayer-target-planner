import rewards from '../../data/creature-rewards.json';
import type {Profile,Variant,Row} from '../domain/types';
import type {CombatResult} from '../combat/types';
import {GUIDE} from '../guide/model';
export interface EconomyOverride {lootGpPerKill?:number;suppliesGpPerKill?:number;suppliesGpPerHour?:number}
interface RewardRecord {measuredEncounter:boolean;forms:Record<string,{value:number|null;status:string}>;lootGpPerKill:number|null;lootStatus:string;pricedRows:number;omittedRows:number;source:{url:string};conditional:boolean}
const records=rewards.records as Record<string,RewardRecord>;
export const REWARD_DATA=rewards;
export function requiresFullEncounter(variantId:string):boolean{return records[variantId]?.measuredEncounter===true||/^reanimated-|skeleton-hellhound|greater-skeleton-hellhound/.test(variantId);}
export function creatureXp(variantId:string,formId?:string,onTask=true):number|null{
 if(!onTask)return 0;
 const id=formId??GUIDE.records[variantId]?.defaultForm;
 return id?records[variantId]?.forms[id]?.value??null:null;
}
export function lootValue(p:Profile,variantId:string):{value:number|null;status:string;source:string}{
 const manual=p.economy?.[variantId]?.lootGpPerKill,record=records[variantId];
 return {value:manual??record?.lootGpPerKill??null,status:manual!==undefined?'manual':record?.lootStatus??'unreviewed',source:record?.source.url??''};
}
export function creatureRates(p:Profile,variantId:string,killsPerHour:number|null,formId?:string,onTask=true){
 const xp=creatureXp(variantId,formId,onTask),loot=lootValue(p,variantId),cost=p.economy?.[variantId];
 const knownCost=cost?.suppliesGpPerKill!==undefined||cost?.suppliesGpPerHour!==undefined;
 const gross=killsPerHour!==null&&loot.value!==null?killsPerHour*loot.value:null;
 return {killsPerHour,xpPerKill:xp,slayerXpPerHour:killsPerHour!==null&&xp!==null?killsPerHour*xp:null,grossGpPerHour:gross,
  netGpPerHour:gross!==null&&knownCost?gross-(cost?.suppliesGpPerKill??0)*(killsPerHour??0)-(cost?.suppliesGpPerHour??0):null,lootStatus:loot.status};
}
export function combatKillRate(p:Profile,result:CombatResult,delay=0):number|null{
 const seconds=(result.effectiveTtk??result.ttk)/((p.combat?.uptime??100)/100)+delay;
 return result.supported&&Number.isFinite(seconds)&&seconds>0?3600/seconds:null;
}
export function rowXp(row:Row):number|null{
 const xp=creatureXp(row.variant.id);return xp===null?null:xp*row.meanKills;
}
export function validateEconomy(p:Profile,variants:Variant[]):void{
 if(p.economy===undefined)return;
 if(!p.economy||typeof p.economy!=='object'||Array.isArray(p.economy))throw Error('Invalid creature economy assumptions.');
 for(const [id,value]of Object.entries(p.economy)){
  if(!variants.some(v=>v.id===id)||!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid creature economy entry.');
  for(const [key,n]of Object.entries(value))if(!['lootGpPerKill','suppliesGpPerKill','suppliesGpPerHour'].includes(key)||typeof n!=='number'||!Number.isFinite(n)||n<0||n>1e12)throw Error('Loot and supply costs must be non-negative finite GP values.');
 }
}
