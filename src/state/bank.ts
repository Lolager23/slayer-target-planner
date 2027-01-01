import {ELEMENTAL_FRAGMENTS,elementalFragmentDefaults} from '../combat/elemental-spells';
import {validateAmmunitionMinimums} from '../combat/ammunition-minimum';
import {TRAVEL_ITEM_IDS,learnImportedTeleports} from './travel';
import type {BankKind,BankSnapshot,BankState,CombatSettings} from '../combat/types';
import {canonicalInventoryId,isPlaceholderId,isGearId} from '../combat/item-ids';
import type {Profile} from '../domain/types';
export const emptyBank=():BankState=>({version:1,account:null,snapshots:{},manual:{},groupManual:{},includeGroup:false});
export const defaultCombat=():CombatSettings=>({...elementalFragmentDefaults(),prayerDpsValue:0,enabled:false,potions:'none',prayer:'none',uptime:100,rigour:false,augury:false,piety:false,zeal:false,soulMode:'fixed',soulGap:0,soulreaperStacks:5,allowUnknownRequirements:false,spellbook:'auto',markOfDarkness:false,style:'auto'});
export function validateCombat(value:unknown):CombatSettings{
 const v={prayerDpsValue:0,markOfDarkness:false,style:'auto',zeal:false,soulreaperStacks:5,...(value as Partial<CombatSettings>)} as CombatSettings;if(!v||typeof v!=='object')throw Error('Invalid combat settings.');
 if(v.wildernessBudget!==undefined&&(!Number.isSafeInteger(v.wildernessBudget)||v.wildernessBudget<0||v.wildernessBudget>1e12))throw Error('Enter a whole Wilderness equipment budget in GP.');
 if(v.soulMode!==undefined&&!['fixed','fresh','gap'].includes(v.soulMode)||v.soulGap!==undefined&&(!Number.isFinite(v.soulGap)||v.soulGap<0||v.soulGap>3600))throw Error('Invalid Soulreaper assumptions.');
 if(!Number.isFinite(v.prayerDpsValue)||v.prayerDpsValue!<0||v.prayerDpsValue!>100)throw Error('Prayer DPS value must be between 0 and 100.');
 for(const {key}of ELEMENTAL_FRAGMENTS)if(v[key]!==undefined&&typeof v[key]!=='boolean')throw Error('Invalid elemental fragment unlock.');
 for(const key of ['enabled','rigour','augury','piety','zeal','allowUnknownRequirements','markOfDarkness'] as const)if(typeof v[key]!=='boolean')throw Error('Invalid combat switch.');
 if(!['none','standard','saturated-heart'].includes(v.potions)||!['none','standard','unlocked'].includes(v.prayer)||!['auto','standard','ancient','arceuus'].includes(v.spellbook)||!['auto','melee','ranged','magic'].includes(v.style)||!Number.isFinite(v.uptime)||v.uptime<10||v.uptime>100||!Number.isInteger(v.soulreaperStacks)||v.soulreaperStacks<0||v.soulreaperStacks>5)throw Error('Invalid combat assumptions.');
 return {...v,...(v.ammunitionMinimums===undefined?{}:{ammunitionMinimums:validateAmmunitionMinimums(v.ammunitionMinimums)})};
}
const kinds=['bank','inventory','equipment','group_storage'];
function safe(value:unknown,depth=0):void{
 if(depth>20)throw Error('Item file nesting is too deep.');
 if(value&&typeof value==='object')for(const [key,item]of Object.entries(value)){if(['__proto__','constructor','prototype'].includes(key))throw Error('Unsafe item file key.');safe(item,depth+1);}
}
export function validateQuantities(value:unknown):Record<string,number>{
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length>10000)throw Error('Invalid item quantities.');
 const result:Record<string,number>={};
 for(const [id,quantity]of Object.entries(value)){if(!/^\d{1,6}$/.test(id)||Number(id)<1||!Number.isSafeInteger(quantity)||(quantity as number)<0||(quantity as number)>2147483647)throw Error('Invalid item ID or quantity.');if(isGearId(Number(id)))result[id]=quantity as number;}
 return result;
}
export function validateTravelStock(value:unknown):Record<string,number>{
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length>1000)throw Error('Invalid teleport item quantities.');
 const result:Record<string,number>={};
 for(const [id,n]of Object.entries(value)){
  if(!Number.isSafeInteger(n)||(n as number)<0||(n as number)>2147483647)throw Error('Invalid teleport item quantity.');
  if(id==='3690')continue; // Older backups retained the uncharged lyre as teleport evidence.
  if(!TRAVEL_ITEM_IDS.has(Number(id)))throw Error('Invalid teleport item quantity.');
  result[id]=n as number;
 }
 return result;
}
export function validateBank(value:unknown):BankState{
 const v=value as BankState;if(!v||v.version!==1||!v.snapshots||typeof v.snapshots!=='object'||Array.isArray(v.snapshots)||typeof v.includeGroup!=='boolean')throw Error('Invalid bank data.');
 if(v.account!==null&&(typeof v.account!=='string'||v.account.length>30))throw Error('Invalid bank account.');
 const result=emptyBank();result.account=v.account;result.includeGroup=v.includeGroup;result.manual=validateQuantities(v.manual);result.groupManual=validateQuantities(v.groupManual);
 for(const [kind,snapshot]of Object.entries(v.snapshots)){
  if(!kinds.includes(kind)||!snapshot||typeof snapshot.label!=='string'||snapshot.label.length>100||snapshot.account!==null&&(typeof snapshot.account!=='string'||snapshot.account.length>30)||snapshot.at!==null&&(typeof snapshot.at!=='string'||!Number.isFinite(Date.parse(snapshot.at))))throw Error('Invalid bank snapshot.');
  result.snapshots[kind as BankKind]={items:validateQuantities(snapshot.items),...(snapshot.travelItems?{travelItems:validateTravelStock(snapshot.travelItems)}:{}),label:snapshot.label,account:snapshot.account,at:snapshot.at};
 }return result;
}
export interface BankPreview {kind:BankKind;snapshot:BankSnapshot;rows:number;warnings:string[]}
export function applyBankSnapshots(p:Profile,previews:BankPreview[],levels:Record<string,number>|null,account:string|null,enableTiming:boolean):Profile{
 const copy=structuredClone(p);copy.bank??=emptyBank();
 const personal=previews.filter(preview=>preview.kind!=='group_storage');
 const accounts=[copy.bank.account,account,...personal.map(preview=>preview.snapshot.account)].filter((s):s is string=>!!s);
 if(new Set(accounts.map(s=>s.toLowerCase().replace(/[_\u00a0]/g,' ').trim())).size>1)throw Error('These exports belong to different accounts. Use a separate profile for another character.');
 if(new Set(previews.map(preview=>preview.kind)).size!==previews.length)throw Error('Choose one snapshot for each container.');
 copy.bank.account=account||personal.find(preview=>preview.snapshot.account)?.snapshot.account||copy.bank.account;
 for(const preview of previews)copy.bank.snapshots[preview.kind]=structuredClone(preview.snapshot);
 copy.bank=validateBank(copy.bank);learnImportedTeleports(copy);
 if(levels){
  for(const [key,n]of Object.entries(levels))if(!/^[a-z]+$/.test(key)||!Number.isInteger(n)||n<1||n>99)throw Error('Invalid imported base skill.');
  if(['attack','strength','defence','hitpoints','ranged','magic','prayer'].some(key=>!levels[key]))throw Error('Missing imported combat skill.');
  Object.assign(copy.levels,levels);copy.levels.combat=Math.floor(.25*(levels.defence+levels.hitpoints+Math.floor(levels.prayer/2))+.325*Math.max(levels.attack+levels.strength,Math.floor(levels.ranged*1.5),Math.floor(levels.magic*1.5)));
 }
 copy.combat??=defaultCombat();copy.combat.enabled=enableTiming;return copy;
}
export function parseBankImport(text:string,selectedKind?:BankKind,filename?:string):BankPreview{
 if(text.length>5_000_000)throw Error('Item file exceeds 5 MB.');
 const value=JSON.parse(text.replace(/^\uFEFF/,''));safe(value);
 if(!value||typeof value!=='object'||!Array.isArray(value.items)||value.items.length>10000)throw Error('Choose a Character Export container JSON with an items array.');
 const namedKind=kinds.find(kind=>filename?.toLowerCase()===kind+'.json');
 const kind=value.kind===undefined?selectedKind??namedKind:value.kind;
 if(!kinds.includes(kind))throw Error('Select Bank, Inventory, Equipment or Group Storage as the source.');
 if(namedKind&&namedKind!==kind||selectedKind&&selectedKind!==kind)throw Error('Container type does not match the filename or selected source. Choose the matching export file.');
 const items:Record<string,number>={},travelItems:Record<string,number>={};let omitted=0;
 for(const row of value.items){
  if(!row||!Number.isInteger(row.id)||row.id<1||row.id>999999||!Number.isSafeInteger(row.quantity)||row.quantity<0||row.quantity>2147483647)throw Error('Each item needs a valid ID and quantity.');
  if(row.placeholder===true||row.isPlaceholder===true||row.quantity===0||isPlaceholderId(row.id))continue;
  if(TRAVEL_ITEM_IDS.has(row.id)){travelItems[row.id]=(travelItems[row.id]||0)+row.quantity;if(travelItems[row.id]>2147483647)throw Error('Combined teleport quantity is too large.');}
  const id=canonicalInventoryId(row.id);if(!isGearId(id)){omitted++;continue;}items[id]=(items[id]||0)+row.quantity;if(items[id]>2147483647)throw Error('Combined item quantity is too large.');
 }
 const account=typeof value.player?.username==='string'?value.player.username:typeof value.account_name==='string'?value.account_name:typeof value.player_name==='string'?value.player_name:typeof value.accountName==='string'?value.accountName:null;
 const date=value.exported_at??value.lastUpdated;
 const at=typeof date==='string'&&Number.isFinite(Date.parse(date))?new Date(date).toISOString():null;
 const warnings=[`${omitted} non-equipment or unmodelled item rows omitted; wearable gear/ammunition and a separate teleport-stock allowlist are retained.`,'Import replaces only this container snapshot. Manual item quantities stay in effect.'];
 if(value.kind===undefined&&!selectedKind)warnings.push('Container type inferred from '+namedKind+'.json.');
 if(!account)warnings.push('This export does not name the account; verify its character folder.');
 if(kind==='group_storage')warnings.push('Group items are shared; include them only if you can use them. Character Export does not currently export this container.');
 return {kind,snapshot:{items,...(Object.keys(travelItems).length?{travelItems}:{}),account,at,label:kind},rows:value.items.length,warnings};
}
export function ownedQuantities(bank:BankState):Record<string,number>{
 const personal:Record<string,number>={},group:Record<string,number>={};
 for(const [kind,snapshot]of Object.entries(bank.snapshots))for(const [id,qty]of Object.entries(snapshot!.items)){
  const target=kind==='group_storage'?group:personal,key=canonicalInventoryId(Number(id));target[key]=(target[key]||0)+qty;
 }
 for(const [id,n]of Object.entries(bank.manual))personal[canonicalInventoryId(Number(id))]=n;
 for(const [id,n]of Object.entries(bank.groupManual))group[canonicalInventoryId(Number(id))]=n;
 if(bank.includeGroup)for(const [id,qty]of Object.entries(group))personal[id]=(personal[id]||0)+qty;
 return personal;
}
export function groupQuantities(bank:BankState):Record<string,number>{
 return ownedQuantities({...bank,snapshots:bank.snapshots.group_storage?{group_storage:bank.snapshots.group_storage}:{},manual:{},includeGroup:true});
}
/** One override for the whole equivalent charge family; imported facts survive. */
export function setManualQuantity(bank:BankState,id:number,quantity:number|undefined,group=false):void{
 if(quantity!==undefined&&(!Number.isSafeInteger(quantity)||quantity<0||quantity>2147483647))throw Error('Enter a whole quantity between 0 and 2147483647.');
 id=canonicalInventoryId(id);if(!isGearId(id))throw Error('Choose a recognised equipment item.');
 const manual=group?bank.groupManual:bank.manual;
 for(const key of Object.keys(manual))if(canonicalInventoryId(Number(key))===id)delete manual[key];
 if(quantity!==undefined)manual[id]=quantity;
}
export function parseCharacterLevels(text:string):{levels:Record<string,number>;account:string|null}{
 if(text.length>5_000_000)throw Error('Character file exceeds 5 MB.');
 const v=JSON.parse(text.replace(/^\uFEFF/,''));safe(v);const stats=v.stats??v.skills;
 if(!stats||typeof stats!=='object'||Array.isArray(stats))throw Error('Choose character.json with named skill records.');
 const levels:Record<string,number>={};for(const [name,value]of Object.entries(stats)){
  const n=(value as {real_level?:number;level?:number})?.real_level??(value as {level?:number})?.level;
  if(typeof n==='number'&&Number.isInteger(n)&&n>=1&&n<=99)levels[name.toLowerCase()]=n;
 }
 if(!levels.attack||!levels.strength||!levels.ranged||!levels.magic||!levels.prayer)throw Error('Character file needs base combat skill levels.');
 const account=typeof v.account_name==='string'?v.account_name:typeof v.player?.username==='string'?v.player.username:typeof v.player?.name==='string'?v.player.name:null;
 return {levels,account};
}
