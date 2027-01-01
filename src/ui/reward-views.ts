import {creatureForm} from './creature-form';
import {panel,sectionNav} from './page-sections';
import type {Catalogue,Profile} from '../domain/types';
import {renderMortimerChooser,mortimerRates,type OfferDraft} from './mortimer-chooser';
import {repriceXpPlan} from '../analysis/xp-hunts';
import type {XpPlan} from '../analysis/xp-hunts';
import type {AssignmentComparison,AssignmentComparisonRow} from '../analysis/assignment-comparison';
import {supplyButtons} from './supply-presets';
import {timingSource} from './timing-source';
import {renderCompareHunt} from './hunt-summary';
import {REWARD_DATA,lootValue,creatureRates} from '../analysis/creature-rewards';
import {creatureName,creatureOptions} from './creature-art';
import {ownedItemLink} from './owned-items';
import {equipmentItem,slotNames} from '../combat/equipment';
import {escapeHtml as esc} from './html';
const number=(n:number|null|undefined)=>n==null?'Unknown':Math.round(n).toLocaleString('en-GB');
export function huntModePicker(p:Profile,short=false):string{return `<label class="hunt-mode"><span>Hunt type</span><select data-setting="huntMode"><option value="target" ${p.huntMode!=='xp'?'selected':''}>${short?'Target hunt':'Hunt a particular creature'}</option><option value="xp" ${p.huntMode==='xp'?'selected':''}>Maximise Slayer XP</option></select></label>`;}
export function renderXpHunt(data:Catalogue,p:Profile,plans:XpPlan[]|undefined,selected:string,paused=false,draft?:OfferDraft):string{
 const count=plans?.length??0,total=data.masters.length,partial=count<total;
 const progress=partial?`<div role="status" class="notice xp-progress"><strong>${paused?'Partial results':'Comparing masters'} · ${count} of ${total} checked</strong>${paused?' <button data-action="resume-xp">Resume comparison</button>':'<p>Rates and the leading master can change as more results arrive.</p>'}</div>`:'';
 const balance=(plan:XpPlan)=>{
  if(plan.pointsEarnedPerHour===null||plan.pointsSpentPerHour===null)return 'Unknown';
  const net=Math.round(plan.pointsEarnedPerHour-plan.pointsSpentPerHour);
  return `${number(Math.abs(net))} ${net<0?'spent':'gained'} / h${net<0?' · balance will fall':''}`;
 };
 const sorted=(plans||[]).map(plan=>repriceXpPlan(p,plan)).sort((a,b)=>(b.slayerXpPerHour??-1)-(a.slayerXpPerHour??-1)),best=sorted.find(x=>!x.reason),current=sorted.find(x=>x.master.id===selected)||best;
 return `<div class="pagehead"><div><h1>Maximise Slayer XP</h1><p>Choose a master to see its recommended blocks and skips.</p></div></div><section class="card"><div class="formgrid">${huntModePicker(p)}<label>Strategy<select data-setting="strategy">${[['none','Complete every task'],['sustainable','Sustainable skips (long-run)'],['funded','Unlimited-funds benchmark']].map(([id,name])=>`<option value="${id}" ${id===p.strategy?'selected':''}>${name}</option>`).join('')}</select></label></div>${p.cape?'<label class="check"><input type="checkbox" data-setting="cape" checked>Cape repeats enabled (disable for XP ranking)</label>':''}<p class="small muted">Rates include full task cycles, travel, skips and your saved combat methods.</p>${p.useRecordedBlocks?'<p class="notice">XP comparisons use proposed blocks. Your target hunt still uses your recorded blocks.</p>':''}${p.strategy==='funded'?'<p class="notice">Spend available points becomes an unlimited-points benchmark here. Choose sustainable skips to balance points over time.</p>':p.strategy==='sustainable'?'<p class="small muted">Sustainable skips balance long-run rewards and costs. These rates do not predict a session with your current balance.</p>':''}${progress}${best?`<div class="metrics"><div class="metric"><small>${partial?'Best so far':'Recommended master'}</small><strong>${esc(best.master.name)}</strong></div><div class="metric"><small>Slayer XP / h</small><strong>${number(best.slayerXpPerHour)}</strong></div><div class="metric"><small>Net Slayer points</small><strong>${balance(best)}</strong></div></div>`:'<p role="status">'+(!partial?'No supported XP plan. Review the reasons below.':paused?'The comparison stopped before finding an eligible master.':'Waiting for the first eligible master…')+'</p>'}</section>
 ${sectionNav('XP planning',[['xp-masters','Compare masters'],['xp-tasks','Blocks & tasks'],['xp-live','Compare Mortimer offers']])}
 ${panel('xp-masters',`<section class="card"><div class="tablewrap"><table><thead><tr><th>Master</th><th>Slayer XP / h</th><th>Kills / h</th><th>Earned / spent points per h</th><th>Block setup cost</th></tr></thead><tbody>${sorted.map(plan=>`<tr class="${plan.master.id===current?.master.id?'selected':''}"><td><button data-xp-master="${plan.master.id}" aria-pressed="${plan.master.id===current?.master.id}">${esc(plan.master.name)}</button>${plan.master.id==='krystilia'?'<span class="badge" style="color:#ff8b82;border-color:#bc5048">Wilderness PvP</span>':''}${plan.reason?`<p class="small notice">${esc(plan.reason)}</p>`:''}</td>${plan.reason?'<td data-label="XP / h">—</td><td data-label="Kills / h">—</td><td data-label="Earn / spend per h">—</td><td data-label="Setup cost">—</td>':`<td data-label="XP / h">${number(plan.slayerXpPerHour)}</td><td data-label="Kills / h">${number(plan.killsPerHour)}</td><td data-label="Earn / spend per h">${number(plan.pointsEarnedPerHour)} / ${number(plan.pointsSpentPerHour)}</td><td data-label="Setup cost">${plan.setupCost}</td>`}</tr>`).join('')}</tbody></table></div></section>`)}
 ${panel('xp-tasks',`${current&&!current.reason?`<section class="card"><h2>${esc(current.master.name)}: blocks and task policy</h2><details><summary>How this plan was calculated</summary><p>${esc(current.quality)}</p></details>${current.mortimer?mortimerRates(current):''}<p><strong>Suggested blocks:</strong> ${current.blocks.map(id=>esc(data.assignments.find(a=>a.id===id)?.name||id)).join(', ')||'None'}. Setup: ${current.setupCost} points.</p><button data-xp-save="${current.master.id}">Save these blocks as a proposal</button><div class="tablewrap"><table><thead><tr><th>Assignment / location</th><th>Completion variant</th><th>${current.mortimer?'Chosen / request':'Action'}</th><th>Task XP / minutes</th></tr></thead><tbody>${current.rows.map(row=>`<tr><td><button data-compare-assignment="${row.id}" data-compare-master="${current.master.id}">${esc(row.name)}</button>${row.method.location?'<small>'+esc(row.method.location)+'</small>':''}</td><td data-label="Variant">${creatureName(row.variant.id,row.variant.name)}</td><td data-label="${current.mortimer?'Chosen / request':'Action'}">${row.blocked?'Block':row.reason?'Not offered':current.mortimer?(row.probability*100).toFixed(2)+'%':row.skip>=1-1e-9?'Skip':row.skip>0?'Skip '+(row.skip*100).toFixed(1)+'%':'Complete'}${row.methodReason?'<small>'+esc(row.methodReason)+'</small>':''}</td><td data-label="XP / minutes">${current.mortimer&&!row.probability?'—':number(row.xp)+' / '+(Number.isFinite(row.minutes)?row.minutes.toFixed(1):'Unknown')}</td></tr>`).join('')}</tbody></table></div></section>`:`<p class="notice">${esc(current?.reason||'Choose an available master in Compare masters.')}</p>`}`)}
 ${panel('xp-live',`<section id="mortimer-live" class="card" tabindex="-1">${renderMortimerChooser(p,sorted.find(x=>x.master.id==='mortimer'),draft)}</section>`)}`;
}
const rateLabels={xp:'Slayer XP / h',gold:'Gross loot GP / h',profit:'Net GP / h',kills:'Kills / h',perKill:'Slayer XP / kill'};
type Rate=keyof typeof rateLabels;
function metric(row:AssignmentComparisonRow,key:Rate,maxXp:number):string{
 const rates={xp:row.slayerXpPerHour,perKill:row.xpPerKill,gold:row.grossGpPerHour,kills:row.killsPerHour,profit:row.netGpPerHour};
 const value=rates[key];
 if(key==='gold')return number(value)+'<small>'+(row.lootStatus==='manual'?'Manual value':row.lootStatus==='partial-direct-drops'?'Partial estimate':'Unreviewed')+'</small>';
 if(key==='profit'&&value===null&&row.available)return 'Unknown<small>Set loot and supply costs</small>';
 if(key==='xp'&&value!==null)return `${number(value)}<meter min="0" max="${maxXp}" value="${value}" aria-label="Relative Slayer XP per hour"></meter>`;
 return number(value);
}
function variantDetails(p:Profile,row:AssignmentComparisonRow,other:Rate[],maxXp:number):string{
 const cost=p.economy?.[row.variantId],loot=lootValue(p,row.variantId);
 return `<details><summary>${esc(row.name)} · rates, gear and economy assumptions</summary>
  <dl class="variant-more-rates">${other.map(key=>`<dt>${rateLabels[key]}</dt><dd>${metric(row,key,maxXp)}</dd>`).join('')}</dl>
  <strong>${esc(row.style)}</strong>
  ${row.available&&row.reason?`<p class="small muted">${esc(row.reason)}</p>`:''}
  ${supplyButtons(row.variantId)}${row.cannonCost?'<p>Steel cannonballs · '+row.cannonCost.toLocaleString()+' GP / h included separately.</p>':''}
  <ul>${Object.entries(row.gear?.loadout||{}).map(([slot,id])=>`<li>${esc(slotNames[slot as keyof typeof slotNames])}: ${ownedItemLink(equipmentItem(id!)!)}</li>`).join('')}</ul>${[['lootGpPerKill','Gross loot GP per kill (override)'],['suppliesGpPerKill','Supply GP per kill'],['suppliesGpPerHour','Additional supply GP per hour']].map(([field,label])=>`<label>${label}<input id="reward-${field}-${row.variantId}" type="number" min="0" max="1000000000000" step="any" data-reward-variant="${row.variantId}" data-reward-field="${field}" value="${cost?.[field as keyof typeof cost]??''}" placeholder="${field==='lootGpPerKill'?loot.value??'Unknown':'Unknown; enter 0 if none'}"></label>`).join('')}<p class="small">Blank removes that override. Net = gross - supplies per kill - additional hourly supplies. <a href="${esc(loot.source)}" target="_blank" rel="noopener noreferrer">Creature and drop source</a></p><button data-reward-method="${row.variantId}">Edit in Combat methods</button>
  </details>`;
}
function variantTable(p:Profile,result:AssignmentComparison,sort:string):string{
 const rows=result.rows.map(row=>({...row,...creatureRates(p,row.variantId,row.killsPerHour,row.method.resolvedForm,true,row.cannonCost)}));
 const selected:Rate=sort==='gold'||sort==='profit'||sort==='kills'?sort:'xp';
 const value=(row:AssignmentComparisonRow)=>selected==='gold'?row.grossGpPerHour:selected==='profit'?row.netGpPerHour:selected==='kills'?row.killsPerHour:row.slayerXpPerHour;
 rows.sort((a,b)=>sort==='name'?a.name.localeCompare(b.name):(value(b)??-Infinity)-(value(a)??-Infinity)||a.name.localeCompare(b.name));
 const maxXp=Math.max(1,...rows.map(r=>r.slayerXpPerHour??0));
 const other=(['perKill','kills','xp','gold','profit'] as Rate[]).filter(key=>key!==selected);
 return `<div class="tablewrap variant-table"><table aria-label="Assignment variants by ${sort==='name'?'name':rateLabels[selected]}">
 <thead><tr><th ${sort==='name'?'aria-sort="ascending"':''}>Variant</th><th ${sort==='name'?'':'aria-sort="descending"'}>${rateLabels[selected]}</th>${other.map(key=>`<th>${rateLabels[key]}</th>`).join('')}<th>Gear and timing</th></tr></thead>
 <tbody>${rows.map((row,index)=>`<tr data-variant="${esc(row.variantId)}">
   <td class="variant-name"><span class="variant-rank">${sort==='name'||value(row)!==null?'#'+(index+1):'—'}</span> ${creatureName(row.variantId,row.name)}${creatureForm(p,row.variantId,result.assignmentId,result.masterId==='krystilia')}
   ${row.wilderness?'<span class="badge pvp-warning">Wilderness PvP</span>':''}</td>
   <td class="variant-primary" data-metric="${selected}"><span class="variant-label">${rateLabels[selected]}</span>${metric(row,selected,maxXp)}</td>
   ${other.map(key=>`<td class="variant-secondary" data-metric="${key}">${metric(row,key,maxXp)}</td>`).join('')}
   <td class="variant-info">${row.available?`<strong class="active-timing">${esc(timingSource(p,row.method))}</strong><small>${p.assumeAllGear?'All gear assumed':'Owned gear'} · XP from creature form${row.cannonCost?' · Cannon costs included':''}</small>`:`<p class="small notice error">${esc(row.reason)}</p>`}
   <small>${esc(row.location)}</small><button data-reward-guide="${esc(row.variantId)}">Open creature guide</button>
   ${variantDetails(p,row,other,maxXp)}</td>
 </tr>`).join('')}</tbody></table></div>`;
}
export function renderAssignmentComparison(data:Catalogue,p:Profile,aid:string,masterId:string,style:string,result?:AssignmentComparison,sort='xp',paused=false):string{
 return `<div class="pagehead"><div><h1>Compare variants</h1>
 <p>Compare gear, Slayer XP and profit without changing your hunt.</p></div><div class="tools">${renderCompareHunt(data,p)}</div></div>
 <section class="card variant-comparison">
 <div class="formgrid"><label>Assignment<select id="reward-assignment" data-creature-picker>${creatureOptions(data,'assignment',data.assignments.filter(a=>data.masters.some(m=>m.tasks.some(t=>t.id===a.id))).map(a=>[a.id,a.name]),aid)}</select></label><label>Task size / master<select id="reward-master">${data.masters.filter(m=>m.tasks.some(t=>t.id===aid)).map(m=>`<option value="${m.id}" ${m.id===masterId?'selected':''}>${esc(m.name)}</option>`).join('')}</select></label><label>Gear style<select id="reward-style">${['auto','melee','ranged','magic'].map(s=>`<option value="${s}" ${s===style?'selected':''}>${s==='auto'?'Saved style or fastest':s}</option>`).join('')}</select></label><label>Sort by<select id="reward-sort">${[...Object.entries(rateLabels).filter(([id])=>id!=='perKill'),['name','Name']].map(([id,name])=>`<option value="${id}" ${id===sort?'selected':''}>${name}</option>`).join('')}</select></label></div>
 <p class="notice small">Loot values are partial estimates. Enter supply costs to see net profit.</p>
 ${result?.masterId==='mortimer'?'<p class="small muted">Mortimer uses base task sizes here. Open Maximise Slayer XP to compare modifier rolls.</p>':''}${result?variantTable(p,result,sort):paused?'<p class="notice">Variant comparison stopped. <button data-action="recalculate">Recalculate</button></p>':'<p aria-busy="true">Comparing variants in the background…</p>'}
 <details><summary>How timing, Slayer XP and loot are estimated</summary>
 <p>Rates include task size, extensions, bracelets, delay and travel. Calculated DPS covers bosses and switches. Measured rates and manual overrides take priority. Previewing another style leaves your saved method unchanged.</p>
 <p>XP excludes separate waves, minions and boss-task completion bonuses. Loot uses direct drops and instant-sell prices from ${esc(REWARD_DATA.priceCaptured.slice(0,10))}, before GE fees. Shared and conditional drops, keys, chests, superiors and collection losses are only partially valued. Rare drops are long-run averages.</p>
 <p>Open a variant’s assumptions to enter a gross loot value or supply costs. Review these when your gear changes.</p></details></section>`;
}
