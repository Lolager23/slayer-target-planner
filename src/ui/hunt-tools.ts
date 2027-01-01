import {sourceLine,liveBar} from './live-hunt';
import type {Catalogue,Plan,Profile,Simulation} from '../domain/types';
import {recordedOfferPlan} from './offered-task';
import {renderOfferRoll,type OfferRolls} from './offer-roll';
import {masterOptionLabel} from './master-availability';
import {creatureName,assignmentName} from './creature-art';
import {enhanceCreaturePickers} from './creature-picker';
import {fundingForecast,taskAdvice} from '../analysis/hunt-tools';
import {timingSuggestion} from '../state/hunts';
export const escapeHtml=(v:unknown)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const esc=escapeHtml;
const taskName=(data:Catalogue,id:string)=>data.assignments.find(a=>a.id===id)?.name||id;
const names=(data:Catalogue,ids:string[])=>ids.map(id=>assignmentName(data,id,taskName(data,id))).join(', ')||'None';

export type HuntPanel='comparison'|'lookup'|'forecast';
export function renderHuntUtilities(p:Profile,presetId:string):string{
  return `<div class="hunt-utilities"><button data-qol="compact">Compact hunt</button><details class="toolbar-saved"><summary>Saved hunts</summary><div class="saved-hunt-menu"><label>Saved hunt<select id="hunt-preset"><option value="">Choose a hunt…</option>${(p.huntPresets||[]).map(h=>`<option value="${esc(h.id)}" ${h.id===presetId?'selected':''}>${esc(h.name)}</option>`).join('')}</select></label><div class="tools"><button data-qol="save-hunt">Save hunt</button>${presetId&&p.huntPresets?.some(h=>h.id===presetId)?'<button data-qol="delete-hunt">Delete saved hunt</button>':''}</div></div></details></div>`;
}
export function renderHuntNav(data:Catalogue,p:Profile,plans:Plan[],selected:string,compact:boolean,undo:boolean,redo:boolean,presetId:string,desktop:boolean,pin:boolean,complete=false,panel:HuntPanel='comparison',paused=false,query='',comparing=false):string{
  const pending=!complete&&selected&&!plans.some(plan=>plan.master.id===selected)?data.masters.find(m=>m.id===selected):undefined;
  const placeholder=pending?esc(pending.name)+(paused?' · Paused':' · Updating…'):plans.length?'Choose a master':paused?'Comparison paused':complete?'No matching masters':'Waiting for master plans…';
  const options=(pending||!plans.length||!selected?`<option value="" disabled selected>${placeholder}</option>`:'')+
    plans.map(plan=>`<option value="${esc(plan.master.id)}" ${plan.master.id===selected?'selected':''}>${esc(masterOptionLabel(data,plan,p))}</option>`).join('');
  if(compact)return `<div class="hunt-nav compact-nav"><label>Viewing strategy for<select id="hunt-master">${options}</select></label><button data-qol="compact">Full planner</button>${desktop?`<button data-qol="pin" aria-pressed="${pin}">${pin?'Unpin window':'Keep on top'}</button>`:''}<button data-qol="undo" ${undo?'':'disabled'}>Undo</button><button data-qol="redo" ${redo?'':'disabled'}>Redo</button></div>`;
  const forecastMaster=plans.find(plan=>plan.master.id===selected)?.master.name;
  const switcher=(id:HuntPanel,label:string)=>`<button data-qol="${id}" aria-pressed="${panel===id}">${label}</button>`;
  return `<div class="hunt-nav hunt-switcher" aria-label="Hunt controls">
    <div class="hunt-views" role="group" aria-label="Hunt view">${switcher('comparison','Masters')}${switcher('lookup','Blocks &amp; skips')}${switcher('forecast',forecastMaster?'Forecast · '+esc(forecastMaster):'Forecast')}</div>
    <label><span>Master</span><select id="hunt-master">${options}</select></label>
    ${liveBar(p,plans.find(plan=>plan.master.id===selected),query,comparing,undo)}
  </div>`;
}
export function renderLookup(data:Catalogue,plan:Plan,p:Profile,query:string,rolls?:OfferRolls,compact=false,exactId=''):string{
  if(!query.trim())return '';
  const future=plan,current=recordedOfferPlan(plan,p);
  if(!current)return '<p class="notice">Checking your recorded block list for this offer. Advice will appear when this master’s calculation finishes.</p>';
  plan=current;
  const currentProfile={...p,applySetup:false};
  const warning=plan.reason?`<p class="notice">Resolve this plan issue before following recommendations: ${esc(plan.reason)}</p>`:'';
  const needle=query.trim().toLowerCase();
  const priority=(r:Plan['rows'][number])=>r.name.toLowerCase()===needle?0:r.variant.name.toLowerCase()===needle?1:r.reason?4:r.name.toLowerCase().startsWith(needle)?2:3;
  const matches=plan.rows.filter(r=>exactId?r.id===exactId:(r.name+' '+r.variant.name).toLowerCase().includes(needle)).sort((a,b)=>priority(a)-priority(b));
  if(!matches.length)return '<p>No matching assignments from this master.</p>';
  return `<p class="small muted">Current-offer advice uses your recorded block list and balance. Proposed purchases apply to future offers.</p>${warning}${matches.length>10?'<p>Showing the first 10 matches. Refine your search.</p>':''}${matches.slice(0,10).map(row=>{
    const recordedBlocked=(p.blocks[plan.master.group]||[]).includes(row.id);
    const advice=recordedBlocked?{action:'Check recorded block list',detail:'This assignment is recorded as blocked for this master. If it has already been assigned, blocking does not cancel the current task. Check your in-game list and the selected master; complete or deliberately skip the current task.'}:taskAdvice(data,plan,currentProfile,row);
    if(advice.action.startsWith('Skip')){
      const budget=fundingForecast(plan,currentProfile);
      if(budget.spendable===null){advice.action='Enter current points';advice.detail='Your balance is unknown. Confirm it before paying to skip; no purchase or paid skip is assumed.';}
      else if(budget.spendable<plan.master.skipCost){advice.action='Complete';advice.detail='Complete this offer. A paid skip needs '+(plan.master.skipCost-budget.spendable)+' more spendable points after your reserve.';}
    }
    const proposed=future.blocks.includes(row.id)&&!recordedBlocked&&!['protect','keep'].includes(p.preferences[row.id]);
    const futureNote=proposed?`<p class="small future-block-note">Consider blocking for future hunts. This is an unapplied proposal (${plan.master.blockCost} points for this new block); it does not cancel this offer. No purchase is assumed.</p>`:'';
    return `<article class="lookup-result"><strong>${assignmentName(data,row.id,row.name)} · ${esc(advice.action)}</strong>${rolls&&!recordedBlocked?renderOfferRoll(plan,currentProfile,row,rolls):''}${futureNote}${compact||row.skip>0&&row.skip<1?`<details><summary>Why this policy?</summary><p>${esc(advice.detail)}</p></details>`:`<p>${esc(advice.detail)}</p>`}<p class="small muted">Completion method: ${creatureName(row.variant.id,row.variant.name)} · ${row.minutes.toFixed(1)} estimated minutes.<br>${sourceLine(p,row)}</p><div class="tools">${!row.reason&&!row.methodReason&&plan.master.id!=='mortimer'?'<button class="primary" data-qol="quick-complete" data-task="'+esc(row.id)+'">Quick complete</button>':''}<button data-qol="record-task" data-task="${esc(row.id)}" data-record-action="complete" ${row.reason?'disabled':''}>Record completed task</button><button data-qol="record-task" data-task="${esc(row.id)}" data-record-action="skip" ${row.reason?'disabled':''}>Record paid skip</button></div>${!compact&&p.taskHistory?.length?renderTimingSuggestion(p,row.id,row.variant.id):''}</article>`;
  }).join('')}`;
}
export function renderForecast(plan:Plan,p:Profile,result:Simulation|null,offered=false):string{
  if(offered)return '<p>Target already offered. No block purchase or paid skip is needed.</p>';
  const f=fundingForecast(plan,p);
  return `<section class="forecast"><h3>Point budget</h3>${!p.applySetup&&!p.useRecordedBlocks&&plan.setupCost?'<p>Proposed blocks cost '+plan.setupCost+' points. This estimate assumes you already paid for them.</p>':''}<p>${f.affordable===null?'Enter current points to calculate affordable skips.':`${f.affordable} paid skip${f.affordable===1?'':'s'} affordable now · ${f.spendable!.toFixed(0)} spendable points after ${f.setup} setup points and the ${p.reserve} reserve.`}</p>${f.setupAffordable===false?'<p class="error">The recorded balance would be below your reserve after planned setup.</p>':''}${f.drift!==null&&f.drift<-.001?'<p class="notice">This policy spends more than its estimated long-run rewards. Reduce saved skip preferences or use a funded simulation.</p>':''}<p class="small muted">${f.drift===null?esc(plan.pointsRateReason||'Use simulation for point rewards.'):`Long-run average balance: ${(Math.abs(f.drift)<.05?0:f.drift).toFixed(1)} points/hour. This average does not guarantee your next skip.`}${p.strategy.startsWith('boost')||p.strategy==='reset-turael'?' Use simulation for actual balances, warm-up and stopping-event rewards.':''}</p>${result?`<p>Simulated funding exhaustion: ${(result.exhaustionChance*100).toFixed(1)}% of trials. Mean remaining points: ${result.meanRemaining.toFixed(0)}.</p>`:'<button data-action="simulate">Simulate reserve risk</button>'}</section>`;
}
export function renderBlockChanges(data:Catalogue,plan:Plan,p:Profile):string{
  const b=plan.review?.blocks;if(!b)throw Error('Wait for the master block comparison to finish, then review it again.');
  return `<h3>Review block changes</h3><p><strong>Add:</strong> ${names(data,b.added)}<br><strong>Remove:</strong> ${names(data,b.removed)}<br><strong>New cost:</strong> ${b.cost} points. Removals give no refund.</p><p>${b.minutesSaved===null?'Time comparison unavailable for one configuration.':`${b.minutesSaved.toFixed(1)} estimated minutes saved per target offer.`} ${b.chanceGain===null?'':`${(b.chanceGain*100).toFixed(2)} percentage-point change in target chance.`}</p><p class="small muted">Compared with your recorded actual list, using the same methods and policy. Full funded hunts require simulation.</p>`;
}
export function renderTaskHistory(data:Catalogue,p:Profile):string{
  const records=p.taskHistory||[];
  return `<details><summary>Task and timing log (${records.length}/200)</summary><p class="small muted">Local observations only. Record actual kills and combat minutes excluding travel/banking; rates are applied only after review. The latest 200 records are retained. Undo reverses the last recorded action during this session.</p>${records.length?`<div class="tablewrap"><table><thead><tr><th>When / master</th><th>Task / variant</th><th>Action</th><th>Points</th><th>Streak</th><th>Combat</th></tr></thead><tbody>${[...records].reverse().slice(0,30).map(r=>`<tr><td>${esc(new Date(r.at).toLocaleString())}<small>${esc(data.masters.find(m=>m.id===r.masterId)?.name)}</small></td><td>${assignmentName(data,r.assignmentId,taskName(data,r.assignmentId))}<small>${creatureName(r.variantId,data.variants.find(v=>v.id===r.variantId)?.name||r.variantId)}</small></td><td>${esc(r.action)}</td><td>${r.pointsBefore} → ${r.pointsAfter}</td><td>${r.streakBefore} → ${r.streakAfter}</td><td>${r.kills??'—'} kills / ${r.combatMinutes??'—'} min${r.gatherMinutes||r.respawnMinutes?`<br>Gather ${r.gatherMinutes??0} min · Respawn ${r.respawnMinutes??0} min`:'' }</td></tr>`).join('')}</tbody></table></div><p class="small muted">Showing the latest 30. Profile export includes the full retained log.</p>`:'<p>No tasks recorded yet. Search an assignment above to record a completion or paid skip.</p>'}</details>`;
}
export function renderTimingSuggestion(p:Profile,aid:string,vid:string):string{
  const s=timingSuggestion(p,aid,vid);
  return s?`<div class="notice"><strong>Measured timing suggestion: ${s.rate.toFixed(1)} kills/hour</strong><p>${s.samples} completed task${s.samples===1?'':'s'} · ${s.kills} actual kills over ${s.minutes.toFixed(1)} minutes including ${(s.gather??0).toFixed(1)} gathering and ${(s.respawn??0).toFixed(1)} respawning. Check that locations and equipment match your intended method.</p><button data-qol="apply-timing" data-assignment="${esc(aid)}" data-variant="${esc(vid)}">Review measured rate</button></div>`:'';
}
/** Review dialogs keep draft inputs separate from saved characters. */
export function reviewDialog(title:string,body:string,commit='Apply'):Promise<FormData|null>{
  const dialog=document.createElement('dialog');dialog.className='review-dialog';
  dialog.innerHTML=`<form method="dialog"><h2>${esc(title)}</h2>${body}<p class="dialog-error" role="alert"></p><div class="tools"><button value="save">${esc(commit)}</button><button value="cancel" formnovalidate>Cancel</button></div></form>`;
  document.body.append(dialog);enhanceCreaturePickers(dialog);dialog.showModal();
  return new Promise(resolve=>dialog.addEventListener('close',()=>{const fields=dialog.returnValue==='save'?new FormData(dialog.querySelector('form')!):null;dialog.remove();resolve(fields);},{once:true}));
}
