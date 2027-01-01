import type {Plan,Profile,Row} from '../domain/types';
import {escapeHtml as esc} from './html';
import {creatureXp} from '../analysis/creature-rewards';

export function liveTimingSource(p:Profile,row:Row):string{
 const m=row.method;
 if(m.timing==='task-minutes')return 'Measured minutes / task';
 if(m.timing==='kills-hour')return 'Measured kills / h';
 if(m.calculated)return (p.assumeAllGear?'All gear assumed':'Owned gear')+' · '+m.calculated.dps.toFixed(2)+' DPS';
 return m.combatNote?.includes('Provisional')?'Provisional 5 DPS':(m.manualCombat?'Manual':'Configured')+' '+m.dps+' DPS';
}
export function sourceLine(p:Profile,row:Row){
 const xp=creatureXp(row.variant.id,row.method.resolvedForm);
 return esc(liveTimingSource(p,row))+' · '+(xp==null?'XP unreviewed':xp+' Slayer XP / kill from creature form');
}

type Metrics=NonNullable<NonNullable<Plan['review']>['proposed']>;
export function compareBlocks(plan:Plan,p:Profile){
 const a=plan.review?.offered,b=plan.review?.proposed;
 if(!a||!b)return '';
 const cost=b.blocks.filter(id=>!a.blocks.includes(id)).length*plan.master.blockCost;
 const cell=(v:number|null|undefined,scale:number,digits:number,suffix:string)=>v==null||!Number.isFinite(v)?'—':(v*scale).toLocaleString('en',{minimumFractionDigits:digits,maximumFractionDigits:digits})+suffix;
 function metric(label:string,key:keyof Pick<Metrics,'hours'|'chance'|'targetKillsPerHour'|'slayerXpPerHour'>,scale=1,digits=1,unit=''){
  const x=a![key],y=b![key],change=x==null||y==null?null:y-x;
  return '<tr><th>'+label+'</th><td>'+cell(x,scale,digits,unit)+'</td><td>'+cell(y,scale,digits,unit)+'</td><td>'+(change!=null&&change>0?'+':'')+cell(change,scale,digits,key==='chance'?' pp':unit)+'</td></tr>';
 }
 const warning=p.points===null?'Balance unknown':cost&&p.points-p.reserve<cost?'Short by '+(cost+p.reserve-p.points)+' points after reserve':'';
 return '<section class="block-delta"><h3>'+esc(plan.master.name)+' · Current vs proposed blocks</h3><div class="tablewrap"><table><thead><tr><th>Estimate</th><th>Current ('+a.blocks.length+')</th><th>Proposed ('+b.blocks.length+')</th><th>Change</th></tr></thead><tbody>'+
 metric('Offer wait','hours',60,1,' min')+metric('Chance / offer','chance',100,2,'%')+metric('Target kills / h','targetKillsPerHour')+metric('Slayer XP / h','slayerXpPerHour',1,0)+
 '</tbody></table></div><p class="small">New blocks cost <strong>'+cost+' points</strong>. '+(warning?warning+'. ':'')+'Both lists are modelled as already paid. No points spent. Chance changes use percentage points. '+esc(a.reason?'Current · '+a.reason:'')+' '+esc(b.reason?'Proposed · '+b.reason:'')+'</p></section>';
}
export function liveBar(p:Profile,plan:Plan|undefined,query:string,comparing:boolean,undo:boolean){
 return '<div id="hunt-task-lookup" class="live-fields"><label>Look up an offered task<input id="hunt-task-search" type="search" placeholder="Assignment or monster variant" value="'+esc(query)+'" '+(!plan?'disabled':'')+'></label>'+
 '<span><strong>'+(p.points??'Unknown')+' points</strong><small>'+p.reserve+' reserved'+(p.points!==null?' · '+Math.max(0,p.points-p.reserve)+' free':'')+'</small></span>'+
 '<button data-qol="compare-live" '+(!plan?'disabled':'')+'>'+(comparing?'Close comparison':'Compare offers')+'</button><button data-qol="undo" '+(undo?'':'disabled')+'>Undo</button></div>';
}
