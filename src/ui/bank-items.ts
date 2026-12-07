import type {Profile} from '../domain/types';
import type {EquipmentItem} from '../combat/types';
import {ITEMS,equipmentItem,canEquip,equipmentDisplayName,itemRequirements} from '../combat/equipment';
import {ordinaryCombatEquipment} from '../combat/item-eligibility';
import {strictGearUpgrade,permanentStatGear} from '../combat/strict-upgrades';
import {emptyBank,ownedQuantities,groupQuantities} from '../state/bank';

const catalogue=[...new Map(ITEMS.map(item=>equipmentItem(item.id)!).filter(ordinaryCombatEquipment).map(item=>[item.id,item])).values()]
 .sort((a,b)=>equipmentDisplayName(a).localeCompare(equipmentDisplayName(b))||a.id-b.id);
const nameCounts=new Map<string,number>();for(const item of catalogue)nameCounts.set(item.name,(nameCounts.get(item.name)||0)+1);
const distinctVersions=new Set([...nameCounts].filter(([,count])=>count>1).map(([name])=>name));
export const bankItemName=(item:EquipmentItem)=>equipmentDisplayName(item)+(distinctVersions.has(item.name)&&item.version&&!/^Poison|^Unpoisoned$/i.test(item.version)?' · '+item.version:'');
export interface BankRow {item:EquipmentItem;quantity:number;manual:number|undefined;requirements:string}
const outclassed=(item:EquipmentItem,upgrades:EquipmentItem[])=>permanentStatGear(item)&&upgrades.some(better=>strictGearUpgrade(better,item));
export function bankRows(p:Profile,group=false):{rows:BankRow[];hidden:number}{
 const bank=p.bank??emptyBank(),counts=group?groupQuantities(bank):ownedQuantities(bank),manual=group?bank.groupManual:bank.manual;
 const overrides=ownedQuantities({...emptyBank(),manual});
 const ids=new Set([...Object.keys(counts),...Object.keys(manual)].map(id=>equipmentItem(Number(id))?.id).filter((id):id is number=>!!id));
 const upgrades=catalogue.filter(item=>(counts[item.id]??0)>0&&canEquip(item,p)&&permanentStatGear(item));
 let hidden=0;
 const rows:BankRow[]=[];
 for(const id of ids){
  const item=equipmentItem(id)!,quantity=counts[id]??0,override=overrides[id];
  // Zero overrides must remain reachable so users can undo a removal.
  if(!ordinaryCombatEquipment(item)||quantity>0&&outclassed(item,upgrades)){hidden++;continue;}
  const req=itemRequirements(item);
  rows.push({item,quantity,manual:override,requirements:req===null?'Unreviewed requirements':Object.entries(req).map(([key,n])=>key+' '+n).join(', ')||'No skill requirement'});
 }
 return {rows,hidden};
}
export function bankSuggestions(p:Profile,query:string,slot=''):EquipmentItem[]{
 const counts=ownedQuantities(p.bank??emptyBank()),upgrades=catalogue.filter(item=>(counts[item.id]??0)>0&&canEquip(item,p)&&permanentStatGear(item)),term=query.trim().toLowerCase();
 if(!term)return [];
 const exact=/^\d+$/.test(term)?equipmentItem(Number(term))?.id:undefined;
 return catalogue.filter(item=>(!slot||item.slot===slot)&&(exact?item.id===exact:bankItemName(item).toLowerCase().includes(term))&&!outclassed(item,upgrades));
}
