import type {Profile} from '../domain/types';
import {derivedQuestPoints,questPointAllowance,QUEST_POINTS} from '../rules/quest-points';
import {escapeHtml as esc} from './html';

export function questPointSummary(p:Profile):string{
  const total=derivedQuestPoints(p),origin=p.questImport?.reportedQuestPoints!==undefined?'from the imported total, adjusted for manual quest overrides':'from completed quests',derived=total.complete?`${total.minimum} quest points ${origin}`:`At least ${total.minimum} confirmed quest points${total.missing?`; ${total.missing} quest reward records missing`:''}`;
  return `${p.questPoints!==null?`Using ${p.questPoints} quest points (manual override). `:''}${derived}.${total.unmapped.length?` Unrecognised quests: ${total.unmapped.join(', ')}. These records do not block hunts.`:''}`;
}
export function renderUnmappedQuests(p:Pick<Profile,'questImport'|'quests'>):string{
 const names=derivedQuestPoints(p).unmapped;if(!names.length)return "";
 return `<div class="notice quest-import-warning"><strong>Unrecognised quest records · non-blocking</strong><ul>${names.map(name=>`<li>${esc(name)}</li>`).join("")}</ul><p>Supplied QP rewards or totals count towards block slots. Missing rewards add no guessed points; unrecognised names grant no new access. These records do not block hunts.</p><button data-issue-route="account" data-issue-field="questPoints">Optionally enter the in-game QP total</button><p class="small muted">A manual total changes point-based eligibility, not quest or area access from quest completions.</p></div>`;
}
export function renderQuestPoints(p:Profile,compact=false):string{
  const total=derivedQuestPoints(p),unknown=!questPointAllowance(p).complete;
  const automatic=p.questImport||total.complete||total.minimum>0?`${total.minimum}${total.complete?'':'+'} from quests`:'Unknown';
  return `<div class="quest-point-setting"><label${unknown?' class="unknown-field"':''}>Quest points<input type="number" data-setting="questPoints" min="0" max="1000" value="${p.questPoints??''}" placeholder="${automatic}"></label>${unknown?'<p class="small unknown-copy">Quest data incomplete</p>':''}${p.questPoints!==null?'<button type="button" class="text-button" data-action="quest-points-auto">Use quest-derived total</button>':''}${compact?'':`<details class="quest-point-details"><summary>Details</summary>${renderUnmappedQuests(p)}<p>${esc(questPointSummary(p))}</p><p>One Slayer block slot per 50 QP, up to six, plus Lumbridge Elite. Omitted quests count as not started after importing; before importing they remain unknown. <a href="${esc(QUEST_POINTS.source.url)}" target="_blank" rel="noopener">Reward source</a> · captured ${QUEST_POINTS.captured}.</p></details>`}</div>`;
}
