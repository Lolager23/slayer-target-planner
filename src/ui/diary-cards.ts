import type {DiaryKey,Profile} from '../domain/types';
import {DIARY_KEYS,manualDiary} from '../state/diaries';
import {visibleFactKeys} from './account-import';
import {factCard} from './fact-cards';
import {interfaceIcon} from './interface-icons';

const labels:Record<DiaryKey,string>={lumbridge:'Lumbridge & Draynor Elite',kourend:'Kourend & Kebos Elite',western:'Western Provinces Elite'};
export function renderDiaryCards(p:Profile,showCompleted:boolean):string{
 const visible=visibleFactKeys(p,'diaries',[...DIARY_KEYS],key=>p.diaries[key as DiaryKey]===1,showCompleted);
 // A changed import must still be reviewable when completed cards are hidden.
 return DIARY_KEYS.filter(key=>visible.includes(key)||p.diaries[key]!==1||p.diarySources?.[key]?.imported===0).map(key=>{
  const manual=manualDiary(p,key),imported=p.diarySources?.[key]?.imported;
  const note=manual?'Saved choice.'+(imported==null?'':' Latest import says '+(imported?'Yes.':'No.'))
   :imported!=null?'From diaries.json.':p.diaries[key]===0?'Default until a diary is imported.':'';
  const card=factCard(labels[key],p.diaries[key],`data-diary-toggle="${key}"`,interfaceIcon('tasks'),note);
  return manual?`<div class="access-fact">${card}<button class="text-button" data-diary-auto="${key}">Use automatic detection</button></div>`:card;
 }).join('');
}
