const test=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),d=c.catalogue;
function ui(file){
 const mod={exports:{}};
 const source=buildSync({entryPoints:['src/ui/'+file+'.ts'],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text;
 new Function('module','exports','localStorage',source)(mod,mod.exports,{getItem:()=>null});
 return mod.exports;
}
const {selectBlockBasis,renderSimulationStart}=ui('simulation-start');
const {renderSelectedHunt}=ui('selected-hunt');
const {renderPlanCosts}=ui('master-availability');
const {renderBlockUsage,taskBlocks}=ui('block-editor');
const master=id=>d.masters.find(m=>m.id===id);
function character(){
 const p=c.maxedProfile(d);p.combat.enabled=false;p.assumeAllGear=false;p.strategy='funded';return p;
}

test('a focused checkbox or controlled number leaves the worker free to refresh the view',()=>{
 const {isFormEditing}=ui('background-refresh');
 for(const selector of ['input[type=checkbox]','input[type=radio]','input[type=number][data-setting]','#task-search']){
  const input={matches:s=>s.split(',').includes(selector),closest:s=>s.includes('input')?input:null};
  assert.equal(isFormEditing(input),false,selector);
 }
 assert.equal(isFormEditing({matches:()=>false,closest:s=>s.includes('input')}),true);
});

test('a locked master explains the unlock beside the hunt with a runnable alternative and no forecast',()=>{
 const p=character(),before=c.clone(p.unlocks);
 const locked=c.optimise(d,master('nieve'),p,10),eligible=c.optimise(d,master('vannaka'),p,10);
 const html=renderSelectedHunt(d,p,locked,undefined,false,String,eligible);
 assert.match(html,/Review Basilocked/);assert.match(html,/data-use-eligible="vannaka"/);
 assert.doesNotMatch(html,/data-forecast-master|paid skips|Starting points/);
 assert.deepEqual(p.unlocks,before);
 assert.match(renderSelectedHunt(d,p,eligible,undefined,false,String),/data-forecast-master="vannaka"/);
 const impossible=c.optimise(d,master('krystilia'),p,10);
 for(const plan of [locked,impossible]){
  assert.equal(renderPlanCosts(d,plan,p),'<td>—</td>'.repeat(3));
  assert.doesNotMatch(renderSelectedHunt(d,p,plan,undefined,false,String),/paid skips|simulation-start/);
 }
 assert.match(renderPlanCosts(d,eligible,p),/420/);
 selectBlockBasis(p,'buy');
 const unpaid=c.optimise(d,master('krystilia'),p,10);
 assert.equal(unpaid.reason,impossible.reason,'a block bill cannot explain an impossible assignment');
 const unaffordable=c.optimise(d,master('chaeldar'),p,10);
 assert.match(renderSimulationStart(unaffordable,p),/40 more points needed to keep your reserve/);
 assert.match(renderSimulationStart(unaffordable,p),/data-forecast-mode="buy"[^>]*disabled/);
});

test('an unfinished manual character sees the missing target reward before other pool facts',()=>{
 const {renderMasterSetup}=ui('master-setup'),p=c.newCharacter(d,'Starting out');
 c.applyPracticeHunt(p);
 for(const wizard of [true,false]){
  const html=renderMasterSetup(d,p,'nieve',wizard);
  assert.match(html,/Review Basilocked/);assert.doesNotMatch(html,/Olaf|Brine rats/);
  if(wizard)assert.match(html,/preview keeps unpurchased rewards off/);
  else assert.doesNotMatch(html,/conditional-preview/);
  assert.match(html,wizard?/data-setup-step="3"/:/data-issue-unlock="basilocked"/);
 }
 assert.ok(!p.unlocks.basilocked);
 p.unlocks.basilocked=1;
 assert.doesNotMatch(renderMasterSetup(d,p,'nieve',true),/Review Basilocked/);
});

test('inspecting Mortimer with kill-rate ranking keeps an unavailable rate out of the metric',()=>{
 const p=character();p.objective='kills-hour';
 const plan=c.optimise(d,master('mortimer'),p,10);
 assert.equal(plan.targetKillsPerHour,null);assert.ok(plan.targetRateReason);
 const html=renderSelectedHunt(d,p,plan,undefined,false,String);
 assert.match(html,/Target creatures killed per hour<\/small><strong>—/);
 assert.ok(html.includes('Mortimer quantity'));
 const {renderRecommendationMetric}=ui('planner-ranking');
 assert.match(renderRecommendationMetric({...plan,targetKillsPerHour:NaN,targetRateReason:'<unavailable>'},p,String),/&lt;unavailable&gt;/);
});

test('a blocked target can return to proposals without editing the actual list',()=>{
 const p=character(),m=master('vannaka');
 p.blocks[m.group]=['basilisks'];selectBlockBasis(p,'recorded');
 assert.match(c.optimise(d,m,p,10).reason,/blocked/i);
 selectBlockBasis(p,'assumed');assert.ok(c.optimise(d,m,p,10).chance>0);
 assert.deepEqual(p.blocks[m.group],['basilisks']);
});

test('the affordable skip counts and result describe the chosen block policy',()=>{
 const p=character(),m=master('vannaka'),proposal=c.optimise(d,m,p,20);
 p.proposed[m.group]=proposal.blocks.slice();
 const before=c.clone(p.proposed),html=renderSimulationStart(proposal,p);
 assert.match(html,/420 points now · 1 paid skip</);assert.match(html,/0 points now · 15 paid skips/);
 assert.equal((html.match(/data-forecast-mode=/g)||[]).length,3);
 selectBlockBasis(p,'buy');assert.equal(p.applySetup,true);
 assert.match(renderSimulationStart(c.optimise(d,m,p),p),/1 paid skip affordable/);
 selectBlockBasis(p,'recorded');
 const actual=c.optimise(d,m,p);assert.deepEqual(actual.blocks,[]);assert.equal(actual.setupCost,0);assert.equal(p.applySetup,false);
 assert.deepEqual(p.proposed,before);
 const result={medianHours:1,sessionChance:1,sessionInterval:[0.9,1],successes:100,trials:100,unresolved:0};
 const summary=renderSelectedHunt(d,p,actual,result,false,String);
 assert.match(summary,/Current blocks/);assert.match(summary,/Receive a compatible task/);assert.match(summary,/Compare proposed blocks/);
 const saved=c.saveHunt(p,'Recorded',m.id,'current');
 selectBlockBasis(saved,'assumed');assert.deepEqual(c.optimise(d,m,saved).blocks,proposal.blocks);
 const loaded=c.loadHunt(d,saved,'current').profile;assert.equal(loaded.useRecordedBlocks,true);
 assert.deepEqual(c.optimise(d,m,loaded).blocks,[]);
 assert.throws(()=>c.validateProfile(d,{...p,useRecordedBlocks:'true'}),/block list selection/);
});

test('filtering a full proposal leaves every occupied slot and the actual list discoverable',()=>{
 const p=character(),m=master('nieve'),plan=c.optimise(d,m,p,10);
 const html=renderBlockUsage(d,p,m,plan);
 assert.match(html,/Actual · 0 of 7/);assert.match(html,/Proposed · 7 of 7/);
 assert.equal((html.match(/data-find-block=/g)||[]).length,7);
 assert.deepEqual(taskBlocks(p,m,plan,false),plan.blocks);
 p.proposed[m.group]=[];assert.deepEqual(taskBlocks(p,m,plan,false),[]);
});

test('hunt views separate the comparison, task decisions and a single forecast start',()=>{
 const {renderHuntNav}=ui('hunt-tools'),{renderMasterComparison}=ui('master-comparison');
 const p=character(),eligible=c.evaluate(d,master('vannaka'),p,[]),locked=c.evaluate(d,master('duradel'),p,[]);
 const visible=[eligible,locked],before=c.clone(p);
 for(const section of ['comparison','lookup','forecast']){
  const nav=renderHuntNav(d,p,visible,'vannaka',false,false,false,'',false,false,true,section);
  assert.ok(nav.includes('data-qol="'+section+'" aria-pressed="true"'));
  assert.equal(nav.match(/aria-pressed="true"/g).length,1);
  assert.match(nav,/<option value="vannaka" selected/);
 }
 const table=renderMasterComparison({data:d,profile:p,visible,selected:'duradel',best:eligible,total:d.masters.length,unavailable:2,showUnavailable:false,pendingRows:'',time:String});
 assert.match(table,/data-master="vannaka" aria-pressed="false">Vannaka<\/button><span class="best-match">Best match/);
 assert.match(table,/data-master="duradel" aria-pressed="true"/);
 assert.match(table,/Requires Basilocked/);
 assert.match(table,/data-label="Unlimited funds"/);
 assert.doesNotMatch(table,/data-forecast-master|simulation-start|hunt-task-search/);
 const forecast=renderSelectedHunt(d,p,eligible,undefined,false,String);
 assert.equal(forecast.match(/class="simulation-start"/g).length,1);
 assert.equal(forecast.match(/data-forecast-master="vannaka"/g).length,1);
 assert.deepEqual(p,before);
});
