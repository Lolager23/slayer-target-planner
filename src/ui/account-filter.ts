import {escapeHtml as esc} from './html';

/** A planner correction may filter the account page on entry. Keep that query
 * through edits/worker refreshes, then discard it when the player leaves. */
export function resetDepartedAccountFilter(state:{route:string;accessSearch:string},previousRoute:string):void{
 if(previousRoute==='account'&&state.route!=='account')state.accessSearch='';
}

export function renderAccountFilter(query:string,id:string):string{
 return `<div class="account-filter"><label for="${esc(id)}">Filter account requirements<input id="${esc(id)}" data-account-search type="search" value="${esc(query)}" placeholder="Creature, master, quest, area or reward…"></label>${query.trim()?`<button type="button" data-clear-account-filter="${esc(id)}">Clear filter</button>`:''}</div>${query.trim()?'<p class="small muted account-filter-note">This filter applies to areas, quests, task unlocks and extensions. Leaving this page clears it.</p>':''}`;
}
