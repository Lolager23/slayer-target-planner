import type {Profile} from '../domain/types';
import {ELEMENTAL_FRAGMENTS} from '../combat/elemental-spells';
import {visibleFactKeys} from './account-import';
import {factCard} from './fact-cards';

export function renderElementalUnlocks(p:Profile,showCompleted=true,query=''):string{
 const visible=new Set(visibleFactKeys(p,'elemental-fragments',ELEMENTAL_FRAGMENTS.map(f=>f.key),key=>p.combat?.[key as typeof ELEMENTAL_FRAGMENTS[number]['key']]===true,showCompleted));
 const q=query.trim().toLowerCase(),fragments=ELEMENTAL_FRAGMENTS.filter(f=>visible.has(f.key)&&[f.name,f.spells,f.element].some(text=>text.toLowerCase().includes(q)));
 return `<section class="card"><h2>Elemental spell unlocks</h2><p>Confirm fragments you have <strong>broken and consumed</strong> from The Fractured Archive. Each permanently adds +2 to the base max hit of its element’s standard spells, before magic damage and elemental weakness modifiers. This stacks with a matching elemental amulet and works with prayers off.</p><div class="fact-grid">${fragments.map(fragment=>factCard(fragment.name,p.combat?.[fragment.key]===true?1:0,`data-boolean-toggle="combat.${fragment.key}"`,'',fragment.spells+' spells · +2 base max hit')).join('')}</div>${fragments.length?'':'<p class="small muted">No unconfirmed elemental fragments match this view. Enable Show completed access in Settings to review confirmed unlocks.</p>'}<p class="small muted">Bank ownership, quest completion and character exports do not prove a fragment was consumed. These confirmations survive imports. Maxed assumes all four unlocked; you can switch them off here. <a href="https://secure.runescape.com/m=news/the-fractured-archive---everything-you-need-to-know?oldschool=1" target="_blank" rel="noopener noreferrer">Raid reward details</a></p></section>`;
}
