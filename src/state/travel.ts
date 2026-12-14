import raw from '../../data/travel-options.json';
import type {Profile} from '../domain/types';
import {questState} from '../rules/access';

export interface Teleport {id:string;name:string;kind:'permanent'|'consumable';quest?:string;questGrant?:boolean;skillGrant?:{skill:string;min:number};partialQuest?:boolean;items:number[];unlimitedItems?:number[];note:string;source:string}
export const TELEPORTS=raw.teleports as Teleport[];
const RETIRED_TELEPORTS=new Set(['fairy-bjq','fairy-cis']);
export const TRAVEL_ITEM_IDS=new Set(TELEPORTS.flatMap(t=>[...t.items,...(t.unlimitedItems??[])]));
const permanentItems=(t:Teleport)=>t.kind==='permanent'?t.items:t.unlimitedItems??[];
export const TRAVEL_QUESTS=[...new Set(TELEPORTS.flatMap(t=>t.quest?[t.quest]:[]))];
export interface TeleportState {enabled:boolean;blocked:boolean;reason:string;automatic:boolean;assumed?:boolean}
export function travelStock(p:Profile):Record<string,number>{
 const stock:Record<string,number>={};
 for(const [kind,snapshot]of Object.entries(p.bank?.snapshots||{})){
  if(kind==='group_storage'&&!p.bank?.includeGroup)continue;
  for(const [id,n]of Object.entries({...snapshot?.items,...snapshot?.travelItems}))if(TRAVEL_ITEM_IDS.has(Number(id)))stock[id]=(stock[id]||0)+n;
 }
 for(const [id,n]of Object.entries(p.bank?.manual||{}))if(TRAVEL_ITEM_IDS.has(Number(id)))stock[id]=n;
 if(p.bank?.includeGroup)for(const [id,n]of Object.entries(p.bank.groupManual))if(TRAVEL_ITEM_IDS.has(Number(id)))stock[id]=(stock[id]||0)+n;
 return stock;
}
export function teleportState(p:Profile,t:Teleport):TeleportState{
 // The Heart is a destination on either talisman, with no separate unlock.
 if(t.id==='xeric-heart'){
  const talisman=TELEPORTS.find(option=>(option.id==='xeric'||option.id==='mounted-xeric')&&teleportState(p,option).enabled);
  return {enabled:!!talisman,blocked:false,automatic:true,reason:talisman?'Available with '+talisman.name+'.':'Requires a charged or mounted talisman.'};
 }
 const state=t.quest?questState(p,t.quest):2;
 if(t.quest&&(state===0||state===1&&!t.partialQuest))return {enabled:false,blocked:true,reason:'Requires '+t.quest+'. Update the quest fact in Account & access.',automatic:true};
 const stock=travelStock(p),inStock=(id:number)=>(stock[id]||0)>0;
 const owned=t.items.some(inStock)||t.unlimitedItems?.some(inStock);
 const skilled=t.skillGrant&&(p.levels[t.skillGrant.skill]??-1)>=t.skillGrant.min;
 const detected=owned||p.travel?.learned?.includes(t.id)||t.questGrant&&state===2||skilled||p.id==='builtin-maxed';
 const manual=p.travel?.overrides?.[t.id];
 const enabled=manual??!!detected;
 return {enabled,blocked:false,automatic:manual===undefined,assumed:enabled&&manual===undefined&&!owned&&!p.travel?.learned?.includes(t.id)&&!(t.questGrant&&state===2)&&!!(skilled||p.id==='builtin-maxed'),reason:manual!==undefined?'Manual travel choice.':owned?'Detected in imported items.':p.travel?.learned?.includes(t.id)?'Previously confirmed unlimited teleport.':t.questGrant&&state===2?'Confirmed by '+t.quest+'.':skilled?'Destination unlock assumed from '+t.skillGrant!.min+' '+t.skillGrant!.skill+'.':p.id==='builtin-maxed'?'Available under the Maxed travel assumption.':t.quest&&state!==2?'Quest progress or destination needs confirmation.':'Not detected; confirm availability manually.'};
}
export function travelIdentity(p:Profile):string{return JSON.stringify(TELEPORTS.map(t=>[t.id,teleportState(p,t).enabled]));}
export function setTeleport(p:Profile,id:string,enabled:boolean):void{
 const t=TELEPORTS.find(t=>t.id===id);if(!t)throw Error('Unknown teleport.');
 if(id==='xeric-heart')throw Error('Confirm a charged or mounted talisman instead.');
 if(enabled&&teleportState(p,t).blocked)throw Error('Complete or correct '+t.quest+' before enabling this destination.');
 p.travel??={overrides:{},learned:[]};p.travel.overrides[id]=enabled;
 if(enabled&&t.kind==='permanent'&&!p.travel.learned.includes(id))p.travel.learned.push(id);
}
export function learnImportedTeleports(p:Profile):void{
 // Borrowed teleports are available only while group stock is included.
 const stock=travelStock(p.bank?.includeGroup?{...p,bank:{...p.bank,includeGroup:false}}:p);
 const learned=TELEPORTS.filter(t=>permanentItems(t).some(id=>(stock[id]||0)>0)&&!teleportState(p,t).blocked).map(t=>t.id);
 if(learned.length){p.travel??={overrides:{},learned:[]};p.travel.learned=[...new Set([...p.travel.learned,...learned])];}
}
export function validateTravel(p:Profile):void{
 if(p.travel===undefined)return;
 const v=p.travel,ids=new Set([...TELEPORTS.map(t=>t.id),...RETIRED_TELEPORTS]);
 if(!v||typeof v!=='object'||!v.overrides||Array.isArray(v.overrides)||typeof v.overrides!=='object'||Object.entries(v.overrides).some(([id,n])=>!ids.has(id)||typeof n!=='boolean')||!Array.isArray(v.learned)||v.learned.length>TELEPORTS.length+RETIRED_TELEPORTS.size||v.learned.some(id=>!RETIRED_TELEPORTS.has(id)&&!TELEPORTS.some(t=>t.id===id&&(t.kind==='permanent'||t.unlimitedItems?.length))))throw Error('Invalid travel choices.');
 const editable=(id:string)=>!RETIRED_TELEPORTS.has(id)&&id!=='xeric-heart';
 p.travel={overrides:Object.fromEntries(Object.entries(v.overrides).filter(([id])=>editable(id))),learned:[...new Set(v.learned.filter(editable))]};
}
