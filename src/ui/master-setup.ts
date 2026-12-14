import type {Catalogue,Profile,Requirement} from '../domain/types';
import {check,masterRequirements} from '../rules/eligibility';
import {accessFactFilter,questState,isDerivedArea} from '../rules/access';
import {defaultMethod} from '../state/profiles';
import {escapeHtml as esc} from './html';
import {numberField} from './account-fields';

export interface MasterQuestion {kind:'skill'|'quest'|'unlock'|'access';key:string;label:string;context:string}
export function masterQuestions(data:Catalogue,p:Profile,masterId:string):MasterQuestion[]{
 const master=data.masters.find(m=>m.id===masterId);if(!master)return [];
 const questions=new Map<string,MasterQuestion>();
 const add=(requirements:Requirement[],context:string):void=>{
  if(check(requirements,p).failed.length)return; // A known closed task is outside the pool.
  for(const r of requirements){
   if(!check([r],p).unknown.length)continue;
   if(r.kind==='any'){for(const alternative of r.items||[])add([alternative],context+' · one alternative is sufficient');continue;}
   if(!r.key)continue;
   if(r.kind==='access'){
    const owner=accessFactFilter(r.key,p);
    if(data.quests.includes(owner)){if(questState(p,owner)===null)add([{kind:'quest',key:owner,label:owner,min:2}],context);continue;}
    if(isDerivedArea(r.key))continue; // Derived skill gates are answered through base skills.
   }
   const id=r.kind+':'+r.key;
   if(!questions.has(id))questions.set(id,{kind:r.kind,key:r.key,label:r.label,context});
  }
 };
 add(masterRequirements(master,p),master.name);
 const targetIds=new Set(p.goal.targets.map(t=>t.assignmentId));
 const entries=[...master.tasks].sort((a,b)=>Number(targetIds.has(b.id))-Number(targetIds.has(a.id)));
 for(const entry of entries){
  if((p.blocks[master.group]||[]).includes(entry.id)||check(entry.requirements,p).failed.length)continue;
  const assignment=data.assignments.find(a=>a.id===entry.id),context=assignment?.name||entry.id;
  add(entry.requirements,context+' assignment eligibility');
  const base=defaultMethod(data,p,entry.id),target=p.goal.targets.find(t=>t.assignmentId===entry.id);
  const variantId=target?.variantId||p.methods[entry.id]?.variantId||base.variantId;
  const method=p.methods[entry.id+'::'+variantId]||p.methods[entry.id]||{...base,variantId},variant=data.variants.find(v=>v.id===method.variantId);
  if(target){const desired=data.variants.find(v=>v.id===target.variantId);if(desired)add(desired.requirements,desired.name+' hunt target');}
  if(variant)add(variant.requirements,variant.name+' completion method');
  if(method.location)add([{kind:'access',key:'location:'+method.location,label:method.location}],(variant?.name||context)+' at '+method.location);
  if(master.id==='konar')for(const location of entry.locations||[])add([{kind:'access',key:'location:'+location,label:location}],context+' · '+location);
 }
 return [...questions.values()];
}
// An incomplete character can have a known missing reward before their
// levels and quest history are available. Resolve that before pool questions.
function targetRewardNotice(data:Catalogue,p:Profile,masterId:string,wizard:boolean):string{
 const master=data.masters.find(m=>m.id===masterId);
 const ids=new Set(p.goal.targets.map(t=>t.assignmentId));
 const entries=master?.tasks.filter(task=>ids.has(task.id))||[];
 if(!master||!entries.length)return '';
 const rewards=entries.map(entry=>entry.requirements.find(r=>r.kind==='unlock'&&r.key&&
   Object.hasOwn(data.unlocks,r.key)&&(p.unlocks[r.key]??0)<(r.min??1)));
 if(rewards.some(r=>!r))return '';
 return rewards.map((r,i)=>{
  const key=r!.key!,label=esc(data.unlocks[key]),name=esc(data.assignments.find(a=>a.id===entries[i].id)?.name||entries[i].id);
  const action=wizard?'data-setup-step="3"':`data-issue-route="account" data-issue-unlock="${esc(key)}" data-issue-filter="${label}"`;
  return `<p class="notice">${esc(master.name)} requires <strong>${label}</strong> to assign ${name}. Record it only if purchased in game, or choose another master. <button ${action}>Review ${label}</button></p>`;
 }).join('');
}
export function renderMasterSetup(data:Catalogue,p:Profile,masterId:string,always=false,embedded=false):string{
 const reward=targetRewardNotice(data,p,masterId,always);
 const questions=reward?[]:masterQuestions(data,p,masterId),q=questions[0];if(!q&&!always&&!reward)return '';
 let field='';
 if(q?.kind==='quest')field=`<label>${esc(q.label)}<select data-fact="quests" data-key="${esc(q.key)}"><option value="">Unknown — choose a state</option><option value="0">Not started</option><option value="1">In progress</option><option value="2">Completed</option></select></label>`;
 if(q?.kind==='skill')field=numberField('levels.'+q.key,q.label,p.levels[q.key],q.key==='combat'?3:1,q.key==='combat'?126:99);
 if(q&&(q.kind==='unlock'||q.kind==='access'))field=`<p>${esc(q.label)}</p><div class="tools"><button data-answer-kind="${q.kind==='unlock'?'unlocks':'access'}" data-answer-key="${esc(q.key)}" data-answer-value="1">Yes</button><button data-answer-kind="${q.kind==='unlock'?'unlocks':'access'}" data-answer-key="${esc(q.key)}" data-answer-value="0">No</button></div>`;
 return `<section class="${embedded?'':'card '}master-setup" id="master-setup"><h2>Get one master ready</h2><p>Other assignments affect your target odds: their quests decide what else this master can offer. Answer only this master’s outstanding facts, one at a time.</p><label>Master to set up<select id="setup-master">${data.masters.map(m=>`<option value="${m.id}" ${m.id===masterId?'selected':''}>${esc(m.name)}</option>`).join('')}</select></label>${reward||(q?`<div class="master-question"><p class="small muted">${questions.length} outstanding ${questions.length===1?'fact':'facts'} for this master · ${esc(q.context)}</p>${field}</div>`:'<p>No unanswered eligibility or completion-method facts were found for this master. Review any remaining plan warnings for configuration or known unmet requirements.</p>')}${(always||!reward)&&!p.assumeUnknown?`<button data-action="conditional-preview">${always?'Save & leave setup for a conditional preview':'Preview with unknown requirements assumed met'}</button>`:reward?'':'<p class="notice">Conditional preview: unknown requirements are assumed met. This does not confirm them for your character.</p>'}<p class="small muted">${always?'You can continue setup from the reminder in the hunt planner. ':''}${reward?'A preview keeps unpurchased rewards off. ':''}A preview can include tasks or areas you cannot use. Known unmet requirements still apply; no quests or rewards are granted. You can return to confirmed facts in Account & access.</p></section>`;
}
