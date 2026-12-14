import type {DiaryKey,Profile} from '../domain/types';

export const DIARY_KEYS=['lumbridge','kourend','western'] as const;
export type DiaryImport=Partial<Record<DiaryKey,0|1>>;

/** Older profiles and direct edits have only the effective flag. Keep any
 * answered value until the player opts back into automatic updates. */
export function manualDiary(p:Profile,key:DiaryKey):boolean{
 const source=p.diarySources?.[key],answer=p.diaries[key];
 return answer!=null&&(!source||source.manual||answer!==(source.imported??0));
}

export function refreshDiaries(p:Profile,updates:DiaryImport={}):void{
 p.diarySources??={};
 for(const key of DIARY_KEYS){
  const manual=manualDiary(p,key),imported=updates[key]??p.diarySources[key]?.imported??null;
  p.diarySources[key]={manual,imported};
  if(!manual)p.diaries[key]=imported??0;
 }
}

export function setDiary(p:Profile,key:DiaryKey,answer:0|1|null):void{
 if(!DIARY_KEYS.includes(key))throw Error('Unknown elite diary.');
 p.diarySources??={};
 const imported=p.diarySources[key]?.imported??null;
 p.diarySources[key]={manual:answer!==null,imported};
 p.diaries[key]=answer??imported??0;
}

export function validateDiarySources(p:Profile):void{
 const sources=p.diarySources;
 if(sources===undefined)return;
 if(!sources||typeof sources!=='object'||Array.isArray(sources))throw Error('Invalid elite diary sources.');
 for(const [key,source]of Object.entries(sources)){
  if(!DIARY_KEYS.includes(key as DiaryKey)||!source||typeof source.manual!=='boolean'||
   ![null,0,1].includes(source.imported))throw Error('Invalid elite diary source.');
 }
}
