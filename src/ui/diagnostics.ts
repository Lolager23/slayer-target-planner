import type {CombatCounts} from '../combat/planner-queue';
import {escapeHtml as esc} from './html';

export function summary(counts:CombatCounts|undefined,workers:string[],cached:number,fallbacks:number,reason:string,restored:boolean){
 const {computed=0,remaining=0,shared=0,cached:reused=0,elapsedMs=0,slowest=[]}=counts||{};
 return {unique:computed+remaining+reused,computed,remaining,reused,duplicatesAvoided:shared,workers,cached,fallbacks,reason,restored,elapsedMs,slowest};
}
export function diagnosticsText(s:ReturnType<typeof summary>){
 return 'DPS queue · '+s.unique+' unique · '+s.computed+' computed · '+s.reused+' reused · '+s.duplicatesAvoided+' duplicates avoided · '+s.remaining+' remaining\n'+
  'Workers · '+(s.workers.join(', ')||'idle')+' · '+s.cached+' combat results in memory · '+s.fallbacks+' fallback rows'+(s.restored?' · saved calculations reused':'')+
  '\nLast request · '+s.reason+'\nQueued search time · '+s.elapsedMs+' ms\nSlowest queued searches · '+(s.slowest.map(t=>t.id+' '+t.ms+' ms').join(', ')||'No samples this session');
}
export function diagnosticsPanel(text:string,variants:{id:string;name:string}[],current:string){
 return '<details class="card"><summary>Calculation diagnostics</summary><p style="white-space:pre-wrap" id="diagnostic-counts">'+esc(text)+'</p><p>Queue samples exclude priority searches. Clearing calculations preserves character data. Exports contain counts, worker types and slow creature IDs only.</p><div class="tools"><label>Creature<select id="diagnostic-creature">'+[...variants].sort((a,b)=>a.name.localeCompare(b.name)).map(v=>'<option value="'+esc(v.id)+'" '+(v.id===current?'selected':'')+'>'+esc(v.name)+'</option>').join('')+'</select></label><button data-action="diagnostic-one">Recalculate creature</button><button data-action="diagnostic-clear">Clear character calculations</button><button data-action="diagnostic-export">Export anonymous report</button></div></details>';
}
