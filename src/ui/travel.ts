import type {Profile} from '../domain/types';
import {TELEPORTS,teleportState} from '../state/travel';
import {factCard} from './fact-cards';
import {interfaceIcon} from './interface-icons';
import {escapeHtml as esc} from './html';
import type {AcceptedTravel} from './travel-acceptance';
/** Filter existing cards locally so typing never rebuilds the form or restarts a fade. */
export function filterTravel(input:HTMLInputElement,query:string):void{
 const scope=input.closest('.travel-settings');
 if(!scope)return;
 input.value=query;
 const term=query.trim().toLowerCase();
 let visible=0;
 for(const card of scope.querySelectorAll<HTMLElement>('.travel-choice')){
  card.hidden=!(card.querySelector('[data-teleport-toggle]')?.textContent||'').toLowerCase().includes(term);
  if(!card.hidden)visible++;
 }
 const status=scope.querySelector<HTMLElement>('[role="status"]');
 if(status)status.textContent=term?visible+' matching travel options':'';
}

export function renderTravelSettings(p:Profile,showCompleted=false,wizard=false,accepted:AcceptedTravel=new Map()):string{
 const rows=TELEPORTS.filter(t=>{const s=teleportState(p,t);return t.id!=='xeric-heart'&&!(wizard&&s.blocked)&&(t.kind==='consumable'||!s.enabled||showCompleted||accepted.has(t.id));});
 const cards=(kind:string,assumed=false)=>rows.filter(t=>t.kind===kind&&!!teleportState(p,t).assumed===assumed).map(t=>{
  const s=teleportState(p,t),elapsed=!showCompleted&&s.enabled&&t.kind==='permanent'?accepted.get(t.id):undefined;
  return `<div class="travel-choice${elapsed!==undefined?' travel-accepted':''}" data-travel-id="${esc(t.id)}"${elapsed!==undefined?` style="animation-delay:-${Math.max(0,Math.round(elapsed))}ms"`:''}>${factCard(t.name,s.enabled?1:0,`data-teleport-toggle="${esc(t.id)}" ${s.blocked?'disabled':''}`,interfaceIcon('route'),s.reason+' '+t.note)}<a class="small" href="https://oldschool.runescape.wiki/w/${encodeURIComponent(t.source.replaceAll(' ','_'))}" target="_blank" rel="noopener">Teleport source</a>${p.travel?.overrides?.[t.id]!==undefined?`<button class="text-button" data-teleport-auto="${esc(t.id)}">Use automatic detection</button>`:''}${s.blocked?'<button class="text-button" data-route="account" data-destination="panel-quests">Review quest requirement</button>':''}</div>`;
 }).join('');
 return `<section class="${wizard?'':'card '}travel-settings" id="travel-options"><h2>Travel options</h2><p>Quest rewards and imported items are detected automatically. Confirmed unlimited teleports fade out after five seconds. Choose Show enabled travel to review them.</p><label>Find a teleport<input id="travel-filter" type="search" placeholder="Search by name or destination"></label><span class="small muted" role="status"></span><label class="check"><input type="checkbox" id="show-travel-completed" ${showCompleted?'checked':''}>Show enabled travel (detected, confirmed and assumed)</label><h3>Permanent unlocks and unlimited items</h3><div class="fact-grid">${cards('permanent')||'<p class="small muted">No unconfirmed unlimited travel options remain in this view.</p>'}</div>${rows.some(t=>teleportState(p,t).assumed)?`<h3>Enabled by assumption</h3><p class="small muted">These options remain usable under the stated assumptions. They are not imported or manually confirmed unlocks; use the toggle to disable one if needed.</p><div class="fact-grid">${cards('permanent',true)}${cards('consumable',true)}</div>`:''}<h3>Consumable and charged teleports</h3><p class="small muted">Detected stock is a snapshot. Recharge seeds, bring charges/supplies, and review house and destination unlocks separately. Manual No overrides detection until you choose automatic detection again.</p><div class="fact-grid">${cards('consumable')}</div></section>`;
}
