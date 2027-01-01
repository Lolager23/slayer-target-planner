import type {Catalogue,Plan,Profile} from '../domain/types';
import {requiredTargetUnlocks} from '../analysis/target-unlocks';
import {escapeHtml as esc} from './html';
import {renderMasterStatus,renderPlanCosts} from './master-availability';
import {renderPlanIssues,planIssueTooltip} from './plan-issues';
import {sourceLine} from './live-hunt';
import {renderTargetRateCell} from './target-rate';

interface Comparison {
 data:Catalogue;profile:Profile;visible:Plan[];selected:string;best?:Plan;
 total:number;unavailable:number;showUnavailable:boolean;pendingRows:string;paused?:boolean;
 time:(hours:number|null)=>string;
}
function masterRow(view:Comparison,plan:Plan,offers:string,chance:string):string{
 const {data,profile:p}=view,id=plan.master.id,selected=id===view.selected;
 const rewards=requiredTargetUnlocks(data,plan,p);
 const badge=id===view.best?.master.id?`<span class="best-match">${view.paused||view.total<data.masters.length?'Best so far':'Best match'}</span>`:'';
 const unlock=rewards.map(r=>`<button class="unlock-link" data-issue-route="account" data-issue-unlock="${esc(r.key)}" data-issue-filter="${esc(r.label)}">Requires ${esc(r.label)} ↗</button>`).join('');
 const issue=!unlock&&(plan.reason||p.objective==='kills-hour'&&plan.targetRateReason)?renderMasterStatus(data,plan,p):'';
 const noEstimates=plan.chance===null&&plan.hours===null&&plan.targetKillsPerHour==null&&plan.slayerXpPerHour==null&&!plan.simulationOnly&&!plan.reason?.startsWith('Cape repeat policies')&&!!(issue||unlock);
 const rate=plan.chance===null?'—':(plan.chance*100).toFixed(2)+'%';
 const wait=plan.hours===null?'—':view.time(plan.hours);
 return `<tr class="${selected?'selected':''}${noEstimates?' no-estimates':''}">
   <td><div class="master-name"><button data-master="${id}" aria-pressed="${selected}">${esc(plan.master.name)}</button>${badge}</div>
   ${unlock}${issue}${renderPlanIssues(data,plan,p)}
   ${id==='mortimer'?'<button class="text-button" data-action="mortimer-rules">Modifier rules</button>':''}</td>
   <td data-label="${offers}" title="${esc(planIssueTooltip(plan))}">${wait}</td><td data-label="${chance}">${rate}</td>
   ${renderTargetRateCell(plan,p)}
   <td title="${esc(plan.slayerXpReason||'')}">${plan.slayerXpPerHour?.toLocaleString('en-GB',{maximumFractionDigits:0})??'—'}</td>
   ${renderPlanCosts(data,plan,p)}
 </tr>`;
}

export function renderMasterComparison(view:Comparison):string{
 const {data,profile:p,visible,total,unavailable,pendingRows}=view;
 const offers=p.strategy==='funded'?'Unlimited funds':p.strategy.startsWith('boost')?'Boost offer':'Time to offer';
 const chance=p.strategy.startsWith('boost')?'Effective chance':p.strategy==='reset-turael'?'With resets':'Chance';
 const active=visible.find(plan=>plan.master.id===view.selected);
 const status=view.paused?`Provisional results · ${total} of ${data.masters.length} checked`:total===data.masters.length?(active?'Selected '+active.master.name+' · Open Blocks & skips for task advice.':'Select a master to see blocks and skips.'):`Comparing masters · ${total} of ${data.masters.length} checked`;
 const basis=p.strategy==='funded'?'Offer times assume unlimited points. Forecast uses your saved balance and streak.':
  p.goal.kind==='offer'?'Average time to receive a matching task. Forecast uses your saved balance and streak.':
  'Offer times exclude the target fight. Open Forecast for your full hunt.';
 return `<section id="master-comparison" tabindex="-1" aria-label="Compare masters">
  ${active?.rows.filter(row=>row.isTarget&&!row.reason).map(row=>'<p class="small muted">'+esc(active.master.name)+' · '+esc(row.variant.name)+' · '+sourceLine(p,row)+'</p>').join('')||''}
  <div class="compare-actions"><p>${status}</p><label>Block list for estimates<select id="comparison-blocks">
    <option value="recorded" ${p.useRecordedBlocks?'selected':''}>My current blocks</option>
    <option value="assumed" ${!p.useRecordedBlocks&&!p.applySetup?'selected':''}>Proposed · assume paid</option>
    <option value="buy" ${p.applySetup?'selected':''}>Proposed · pay from balance</option>
  </select></label><label class="check"><input id="show-unavailable" type="checkbox" ${view.showUnavailable?'checked':''}>Show unavailable masters (${unavailable})</label></div>
  <div class="tablewrap"><table aria-label="Slayer master estimates"><thead><tr>
  <th>Master</th><th>${offers}</th><th title="Probability of a matching offer per request">${chance}</th>
  <th title="Target kills over repeated task cycles, including intervening tasks, skips and travel">Target kills / h</th>
  <th title="Slayer XP from completed tasks and filler">Slayer XP / h</th><th>Blocks</th><th>Setup cost</th><th>Points / h</th>
  </tr></thead><tbody>${visible.map(plan=>masterRow(view,plan,offers,chance)).join('')}${pendingRows}
  ${!pendingRows&&total&&!visible.length?'<tr><td colspan="8">No available masters for this setup. Show unavailable masters to review their requirements.</td></tr>':''}
  </tbody></table></div>
  <div class="compare-actions"><p>${basis}</p><button class="text-button" data-action="export-results">Export CSV</button></div>
 </section>`;
}
