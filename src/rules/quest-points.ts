import raw from '../../data/quest-points.json';
import type {Profile} from '../domain/types';

export const QUEST_POINTS=raw;
export const questNameKey=(s:string)=>s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');
export const pointQuestNames=new Map(raw.quests.flatMap(q=>[q.name,...q.aliases].map(name=>[questNameKey(name),q.name] as const)));
export interface QuestPointTotal {minimum:number;complete:boolean;missing:number;unmapped:string[]}
function importedStates(p:Pick<Profile,'questImport'|'quests'>,manual:boolean):Map<string,number>{
 const states=new Map<string,number>();
 for(const group of [p.questImport?.states,p.questImport?.pointStates,p.questImport?.unknownStates,...(manual?[p.quests]:[])])for(const [name,state]of Object.entries(group||{})){
  if(state!=null)states.set(questNameKey(pointQuestNames.get(questNameKey(name))||name),state);
 }
 return states;
}
function knownPoints(states:Map<string,number>,imported:boolean):{minimum:number;missing:number}{
 let minimum=0,missing=0;
 for(const q of raw.quests.filter(q=>q.points>0&&!q.part&&q.name!=='Recipe for Disaster')){
  const state=states.get(questNameKey(q.name));
  if(state===undefined&&!imported)missing++;else if(state===2)minimum+=q.points;
 }
 const stateFor=(name:string)=>states.get(questNameKey(name));
 const parent=stateFor('Recipe for Disaster'),parts=raw.quests.filter(q=>q.part),partPoints=parts.reduce((n,q)=>n+(stateFor(q.name)===2?q.points:0),0);
 if(parent===2)minimum+=10;
 else if(parent===0&&partPoints===0){/* A not-started parent establishes zero points. */}
 else{minimum+=partPoints;if(!imported)missing+=parts.filter(q=>stateFor(q.name)===undefined).length;}
 return {minimum,missing};
}
function suppliedUnknownPoints(p:Pick<Profile,'questImport'|'quests'>,states:Map<string,number>):number{
 return Object.entries(p.questImport?.pointRewards||{}).reduce((sum,[name,reward])=>sum+(!pointQuestNames.has(questNameKey(name))&&states.get(questNameKey(name))===2?reward:0),0);
}
export function derivedQuestPoints(p:Pick<Profile,'questImport'|'quests'>):QuestPointTotal{
 const states=importedStates(p,true),known=knownPoints(states,!!p.questImport),rewards=p.questImport?.pointRewards||{};
 const names=new Map<string,string>();
 for(const name of p.questImport?.unknownPointQuests||[])if(!pointQuestNames.has(questNameKey(name)))names.set(questNameKey(name),name);
 for(const group of [p.questImport?.states,p.questImport?.pointStates,p.questImport?.unknownStates])for(const [name,state]of Object.entries(group||{}))if(state>0&&!pointQuestNames.has(questNameKey(name)))names.set(questNameKey(name),name);
 const unmapped=[...names.values()],rewardNames=new Set(Object.keys(rewards).map(questNameKey)),unrewarded=unmapped.some(name=>states.get(questNameKey(name))!==0&&!rewardNames.has(questNameKey(name)));
 let minimum=known.minimum+suppliedUnknownPoints(p,states),complete=known.missing===0&&!unrewarded;
 if(p.questImport?.reportedQuestPoints!==undefined){
  const snapshot=importedStates(p,false),baseline=knownPoints(snapshot,true).minimum+suppliedUnknownPoints(p,snapshot);
  minimum=Math.max(0,p.questImport.reportedQuestPoints+minimum-baseline);complete=true;
 }
 return {minimum,complete,missing:known.missing,unmapped};
}
export function questPointAllowance(p:Profile):{minimum:number;complete:boolean}{
  if(p.questPoints!==null)return {minimum:p.questPoints,complete:true};
  const total=derivedQuestPoints(p);
  // Unknown names add no guessed points or unlocks, and never require a hunt gate.
  return {minimum:total.minimum,complete:!!p.questImport||total.complete};
}
