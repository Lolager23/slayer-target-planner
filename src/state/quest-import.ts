import type {Catalogue,Profile,QuestImport} from '../domain/types';
import {pointQuestNames,questNameKey} from '../rules/quest-points';
import {relevantQuests} from '../rules/access';
import {clone,validateProfile} from './profiles';

export interface QuestPreview extends QuestImport {ignored:string[];total:number;warnings:string[]}
const normal=(s:string)=>s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');
const STATE:Record<string,number>={NOT_STARTED:0,IN_PROGRESS:1,STARTED:1,FINISHED:2,COMPLETED:2};
function suppliedPoints(values:unknown[],label:string):number|undefined{
 const provided=values.filter(value=>value!==undefined);
 if(provided.some(value=>!Number.isSafeInteger(value)||(value as number)<0||(value as number)>1000))throw Error('Invalid '+label+'; use a whole QP value from 0 to 1000.');
 if(new Set(provided).size>1)throw Error('Conflicting '+label+'.');
 return provided[0] as number|undefined;
}

function safe(value:unknown,depth=0):void {
  if(depth>25)throw Error('Quest file nesting is too deep.');
  if(value&&typeof value==='object')for(const [key,item]of Object.entries(value)){
    if(['__proto__','prototype','constructor'].includes(key))throw Error('Unsafe quest file key.');
    safe(item,depth+1);
  }
}

export function parseQuestImport(data:Catalogue,text:string):QuestPreview {
  if(text.length>2_000_000)throw Error('Quest file exceeds 2 MB.');
  const value=JSON.parse(text.replace(/^\uFEFF/,''));safe(value);
  if(!value||typeof value!=='object'||!Array.isArray(value.quests)||value.quests.length>1000)throw Error('Choose a RuneLite quest export containing a quests array.');
  if(value.schemaVersion!==undefined&&value.schemaVersion!==1)throw Error('Unsupported RuneLite export schema version.');
  const names=new Map(relevantQuests(data).map(name=>[normal(name),name]));
  const pointStates:Record<string,number>={},unknownPointQuests:string[]=[];
  const unknownStates:Record<string,number>={},pointRewards:Record<string,number>={},unknownNames=new Map<string,string>();
  const reportedQuestPoints=suppliedPoints([value.questPoints,value.quest_points,value.totalQuestPoints,value.total_quest_points,value.summary?.questPoints,value.summary?.quest_points],'imported quest-point total');
  const states:Record<string,number>={},seen=new Map<string,number>(),ignored:string[]=[];
  for(const row of value.quests){
    if(!row||typeof row!=='object'||typeof row.name!=='string'||typeof row.state!=='string')throw Error('Quest entries need a name and textual RuneLite state.');
    const title=typeof row.displayName==='string'?row.displayName:row.name;
    if(!title.trim()||title.length>120)throw Error('Invalid quest name.');
    if(!Object.hasOwn(STATE,row.state))throw Error(`Unsupported state for ${title}: ${row.state}.`);
    const state=STATE[row.state],key=normal(title),name=names.get(key)||names.get(normal(row.name));
    if(seen.has(key)&&seen.get(key)!==state)throw Error(`Conflicting duplicate quest: ${title}.`);
    seen.set(key,state);
    const pointName=pointQuestNames.get(questNameKey(title))||pointQuestNames.get(questNameKey(row.name));
    if(pointName){if(Object.hasOwn(pointStates,pointName)&&pointStates[pointName]!==state)throw Error(`Conflicting aliases for ${pointName}.`);pointStates[pointName]=state;}
    else {
      const unknownName=unknownNames.get(key)||title;unknownNames.set(key,unknownName);unknownStates[unknownName]=state;
      const reward=suppliedPoints([row.questPoints,row.quest_points,row.rewards?.questPoints,row.rewards?.quest_points],title+' quest-point reward');
      if(reward!==undefined){if(Object.hasOwn(pointRewards,unknownName)&&pointRewards[unknownName]!==reward)throw Error('Conflicting quest-point rewards for '+title+'.');pointRewards[unknownName]=reward;}
      if(state>0&&!unknownPointQuests.includes(unknownName))unknownPointQuests.push(unknownName);
    }
    if(name){if(Object.hasOwn(states,name)&&states[name]!==state)throw Error(`Conflicting aliases for ${name}.`);states[name]=state;}
    else if(!ignored.includes(title))ignored.push(title);
  }
  const playerName=typeof value.player?.username==='string'?value.player.username.replace(/\u00a0/g,' ').trim():null;
  if(playerName!==null&&!/^[A-Za-z0-9 _-]{1,12}$/.test(playerName))throw Error('Invalid account name in quest export.');
  const rawDate=value.exported_at??value.lastUpdated;
  const exportedAt=typeof rawDate==='string'&&Number.isFinite(Date.parse(rawDate))?new Date(rawDate).toISOString():null;
  const warnings:string[]=[];
  warnings.push('Quest requirements omitted from this export are treated as not started. Existing manual quest overrides are preserved when selected.');
  if(!playerName)warnings.push('This export does not identify the account. Check that you chose the correct character folder.');
  if(!exportedAt)warnings.push('The export has no valid timestamp; its age is unknown.');
  return {format:value.exported_at!==undefined?'Character Export':value.player?.username&&value.schemaVersion===1?'OSRS MCP Companion':'RuneLite quest JSON',playerName,exportedAt,importedAt:null,states,pointStates,unknownPointQuests,...(Object.keys(unknownStates).length?{unknownStates}:{}),...(Object.keys(pointRewards).length?{pointRewards}:{}),...(reportedQuestPoints!==undefined?{reportedQuestPoints}:{}),ignored,total:value.quests.length,warnings};
}

export function questOverridesAfterImport(p:Profile,preview:QuestPreview,preserve:boolean):Profile['quests']{
  const imported=new Set([...Object.keys(preview.states),...Object.keys(preview.pointStates||{}),...Object.keys(preview.unknownStates||{})].map(questNameKey));
  return Object.fromEntries(Object.entries(p.quests).filter(([key])=>preserve||!imported.has(questNameKey(pointQuestNames.get(questNameKey(key))||key))));
}
export function applyQuestImport(data:Catalogue,p:Profile,preview:QuestPreview,preserveOverrides:boolean,now:string):Profile {
  if(!Number.isFinite(Date.parse(now)))throw Error('Invalid import timestamp.');
  const copy=clone(p);
  copy.negativeUnknowns=true;copy.assumeUnknown=false;
  copy.questImport={format:preview.format,playerName:preview.playerName,exportedAt:preview.exportedAt,importedAt:now,states:clone(preview.states),pointStates:clone(preview.pointStates||{}),unknownPointQuests:clone(preview.unknownPointQuests||[]),...(preview.unknownStates?{unknownStates:clone(preview.unknownStates)}:{}),...(preview.pointRewards?{pointRewards:clone(preview.pointRewards)}:{}),...(preview.reportedQuestPoints!==undefined?{reportedQuestPoints:preview.reportedQuestPoints}:{})};
  copy.quests=questOverridesAfterImport(p,preview,preserveOverrides);
  return validateProfile(data,copy);
}
