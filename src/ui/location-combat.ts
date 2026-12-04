import type {LocationPlan} from '../guide/types';
import {combatAreaLabel} from '../guide/location-combat';

const esc=(value:unknown)=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));

export function combatAreaBadge(location:LocationPlan):string{
 const review=location.combatReview;
 return `<span class="badge" title="${esc(review?.note||'Combat-area rules have not been verified for this exact spawn.')} Multi-combat does not confirm stack size or cannon permission.">Multi: ${esc(combatAreaLabel(review,location.multi))}</span>`;
}

export function renderLocationCombat(location:LocationPlan):string{
 const review=location.combatReview;if(!review)return '';
 return `<details class="location-combat-notes"><summary>Reviewed combat area · ${esc(combatAreaLabel(review,location.multi))}</summary><p class="small">${esc(review.note)}</p>${review.sources.map(source=>`<p class="small muted"><a href="${esc(source.url)}" target="_blank" rel="noopener">${esc(source.title)}</a> · ${source.revision?'OSRS Wiki revision '+source.revision:'Pinned boundary reference'}</p>`).join('')}</details>`;
}
