import type {Profile} from '../domain/types';
import {derivedQuestPoints,QUEST_POINTS} from '../rules/quest-points';
import {escapeHtml as esc} from './html';

export function questPointSummary(p:Profile):string{
  const total=derivedQuestPoints(p),derived=total.complete?`${total.minimum} quest points from completed quests`:`At least ${total.minimum} confirmed quest points; ${total.missing} quest reward records missing${total.unmapped.length?`; ${total.unmapped.length} unrecognised started/completed quests: ${total.unmapped.join(", ")}`:''}`;
  return `${p.questPoints!==null?`Using ${p.questPoints} quest points (manual override). `:''}${derived}.`;
}
export function renderUnmappedQuests(p:Pick<Profile,'questImport'|'quests'>):string{
 const names=derivedQuestPoints(p).unmapped;if(!names.length)return "";
 return `<div class="notice quest-import-warning"><strong>Unrecognised quest records</strong><ul>${names.map(name=>`<li>${esc(name)}</li>`).join("")}</ul><p>These names have no reviewed quest-point reward mapping. No extra quest points are assumed for these names; the quest-derived total is a lower bound. Access still follows recognised quest states; unrecognised names grant no new access.</p><button data-issue-route="account" data-issue-field="questPoints">Enter a verified quest-point total</button><p class="small muted">Use the total shown in game as a manual override. An override changes block-slot allowance, not quest or area access.</p></div>`;
}
export function renderQuestPoints(p:Profile,compact=false):string{
  const total=derivedQuestPoints(p),unknown=p.questPoints===null&&!total.complete;
  const automatic=total.complete||total.minimum>0?`${total.minimum}${total.complete?'':'+'} from quests`:'Unknown';
  return `<div class="quest-point-setting"><label${unknown?' class="unknown-field"':''}>Quest points<input type="number" data-setting="questPoints" min="0" max="1000" value="${p.questPoints??''}" placeholder="${automatic}"></label>${unknown?'<p class="small unknown-copy">Quest data incomplete</p>':''}${p.questPoints!==null?'<button type="button" class="text-button" data-action="quest-points-auto">Use quest-derived total</button>':''}${compact?'':`<details class="quest-point-details"><summary>Details</summary>${renderUnmappedQuests(p)}<p>${esc(questPointSummary(p))}</p><p>One Slayer block slot per 50 QP, up to six, plus Lumbridge Elite. Omitted quests count as not started after importing; before importing they remain unknown. <a href="${esc(QUEST_POINTS.source.url)}" target="_blank" rel="noopener">Reward source</a> · captured ${QUEST_POINTS.captured}.</p></details>`}</div>`;
}
