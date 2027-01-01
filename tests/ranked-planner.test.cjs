const test=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),d=c.catalogue;
const exportsForTests={exports:{}};
const modules=['analysis/plan-review','combat/wilderness-budget','combat/cannon','ui/supply-presets','ui/first-offer','ui/live-hunt','ui/import-diff','ui/hunt-tools','ui/trip-checklist','ui/character-setup'];
const build=buildSync({stdin:{contents:modules.map(m=>"export * from './src/"+m+"'").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',platform:'node',define:{LOCATION_REVIEW_DETAILS:'false'}});
new Function('module','exports',build.outputFiles[0].text)(exportsForTests,exportsForTests.exports);
const x=exportsForTests.exports,master=id=>d.masters.find(m=>m.id===id);
function manual(){
 const p=c.maxedProfile(d);p.assumeAllGear=false;p.combat.enabled=false;p.useRecordedBlocks=true;p.applySetup=false;return p;
}
test('the same two block scenarios appear on either basis without charging or changing the character',()=>{
 const p=manual(),m=master('vannaka'),before=structuredClone(p);
 const plan=x.withPlanReview(d,c.optimise(d,m,p),p),ui=x.compareBlocks(plan,p);
 assert.match(ui,/Current vs proposed/);assert.match(ui,/No points spent/);
 assert.equal(plan.review.offered.blocks.length,0);assert.ok(plan.review.proposed.blocks.length>0);
 const q={...p,useRecordedBlocks:false},proposal=x.withPlanReview(d,c.optimise(d,m,q),q);
 assert.deepEqual(plan.review.proposed,proposal.review.proposed);
 assert.equal(plan.review.offered.hours,proposal.review.offered.hours);assert.deepEqual(p,before);
});
test('the first suggestion follows actual eligibility and avoids recorded blocks and locked examples',()=>{
 const p=manual(),m=master('turael');p.levels.slayer=1;
 const plan=c.evaluate(d,m,p,[]),a=x.firstOffer(d,p,[plan]);assert.ok(a?.master);
 assert.notEqual(a.target.variantId,'basilisk-knight');
 p.blocks[m.group]=[a.target.assignmentId];assert.notEqual(x.firstOffer(d,p,[plan])?.target.assignmentId,a.target.assignmentId);
 assert.equal(x.firstOffer(d,p,[{...plan,rows:plan.rows.map(r=>({...r,unknown:['not known']}))}]),undefined);
});
test('live comparison keeps exact choices distinct and displays timing and XP sources',()=>{
 const p=manual(),plan=x.withPlanReview(d,c.optimise(d,master('vannaka'),p),p);
 const row=plan.rows.find(r=>r.id==='basilisks');
 const text=x.renderLookup(d,plan,p,'b',undefined,true,row.id);
 assert.equal(text.split('class="lookup-result"').length,2);assert.match(text,/XP \/ kill/);assert.match(text,/quick-complete/);
 assert.match(x.liveBar(p,plan,'',true,true),/500 points.*50 reserved.*Close comparison/);
 assert.equal(x.liveTimingSource(p,{...row,method:{timing:'kills-hour'}}),'Measured kills / h');
});
test('timing calibration includes gathering and respawns exactly once, excluding skips',()=>{
 const p=manual(),m=master('vannaka'),r=c.evaluate(d,m,p,[]).rows.find(row=>row.id==='basilisks');
 const input={masterId:m.id,assignmentId:r.id,action:'complete',kills:100,combatMinutes:16,gatherMinutes:3,respawnMinutes:1,modifier:'none',modifierPoints:0};
 const at=new Date(0).toISOString(),q=c.recordTask(d,p,input,at,'task-1',r);
 assert.equal(c.timingSuggestion(q,r.id,r.variant.id).rate,300);
 assert.equal(c.timingSuggestion(p,r.id,r.variant.id),null);
 assert.throws(()=>c.recordTask(d,p,{...input,respawnMinutes:-1},at,'bad',r),/wait times/);
});
test('snapshot review names changed, removed and added gear with explicit quantities',()=>{
 const p=manual();p.bank=c.emptyBank();p.bank.snapshots.bank={items:{4151:4,1540:2}};p.bank.manual[4151]=8;
 const view=x.itemDiff(p,{kind:'bank',snapshot:{items:{4151:1,385:5}}});
 assert.match(view,/3 quantity changes/);assert.match(view,/manual total 8 kept/);assert.match(view,/>-2</);assert.match(view,/>\+5</);
});
test('cannon arithmetic requires a matching confirmed room and validated shot inputs',()=>{
 const m={cannonRoom:'Test',cannonDamage:6,cannonBalls:900};
 for(const loc of [{name:'Test',cannon:null},{name:'Test',cannon:false},{name:'Other',cannon:true},{name:'Test',cannon:true,accessBlocked:true}])assert.equal(x.cannonEffect(m,loc),undefined);
 const effect=x.cannonEffect(m,{name:'Test',cannon:true});
 assert.equal(effect.dps,1.5);assert.equal(effect.cost,900*219);
 assert.throws(()=>x.validateCannon({...m,cannonDamage:31}));assert.throws(()=>x.validateCannon({...m,cannonBalls:6001}));
 assert.equal(x.cannonTime(10,100,1,10),5);assert.equal(x.cannonTime(10,100,2,10),10/1.5);
});
test('cannon boosts calculated kill rate only and does not override measurements or manual DPS',()=>{
 const p=c.maxedProfile(d),v=d.variants.find(v=>v.id==='kalphite-worker'),m=c.configuredMethod(d,p,'kalphite',v.id);
 const setup=c.timingSetup(p,v,m);assert.equal(setup.location.cannon,true);
 const cannon={...m,cannonRoom:setup.location.name,cannonBalls:900,cannonDamage:6};
 const plain=c.withCalculatedTiming(p,v,m),boost=c.withCalculatedTiming(p,v,cannon);
 assert.equal(boost.calculated.dps,plain.calculated.dps+1.5);assert.ok(boost.calculated.ttk<plain.calculated.ttk);
 for(const change of [{manualCombat:true},{timing:'kills-hour',rate:99},{timing:'task-minutes',rate:30}]){
  const result=c.withCalculatedTiming(p,v,{...cannon,...change});assert.equal(result.calculated,undefined);assert.equal(result.rate,change.rate??m.rate);
 }
});
test('preset and cannon cost combine with the manual per-kill cost once',()=>{
 const p=manual(),hour=x.supplyPresets[0].gp;p.economy={hellhound:{lootGpPerKill:1000,suppliesGpPerKill:70,suppliesGpPerHour:hour}};
 assert.equal(hour,10068);assert.equal(c.creatureRates(p,'hellhound',300,undefined,true,14000).netGpPerHour,300*930-hour-14000);
});
test('Wilderness recommendations fit a whole-kit cap, reject over-budget pins and ignore cap outside PvP',()=>{
 const p=c.maxedProfile(d),v=d.variants.find(v=>v.id==='hellhound'),m=c.configuredMethod(d,p,'hellhounds',v.id);
 const {record,form,state,location}=c.timingSetup(p,v,m);state.approach='melee-tank';
 const wild={...location,wilderness:true};p.combat.wildernessBudget=250000;
 const a=c.bestOwnedGear(p,record,form,state,wild);assert.ok(a.supported,a.reason);
 assert.ok(x.kitValue(a.loadout)<=250000);assert.equal(x.gearValue(999999),Infinity);
 p.gearOverrides={hellhound:{melee:{weapon:4151}}};
 assert.equal(c.bestOwnedGear(p,record,form,state,wild).supported,false);
 const route={...wild,name:'King Black Dragon Lair'};
 assert.equal(c.isWildernessCombat(record,route),false);
 assert.equal(c.bestOwnedGear(p,record,form,state,route).supported,false);
 assert.equal(c.bestOwnedGear(p,record,form,state,location).loadout.weapon,4151);
 p.combat.wildernessBudget=-1;assert.throws(()=>c.validateProfile(d,p),/Wilderness equipment budget/);
});

test('a proposed comparison uses the same worker search limit regardless of the visible basis',()=>{
 for(const id of ['mortimer','vannaka']){
  const p=manual(),m=master(id),limit=x.plannerSearchLimit(id);
  const reviewed=q=>x.withPlanReview(d,c.optimise(d,m,q,limit),q,limit).review;
  assert.deepEqual(reviewed(p).proposed,reviewed({...p,useRecordedBlocks:false}).proposed);
 }
});
test('only a valid selected hunt exposes deletion',()=>{
 const p=manual(),render=id=>x.renderHuntUtilities(p,id);
 assert.doesNotMatch(render(''),/delete-hunt/);
 p.huntPresets=[{name:'One',id:'a'}];
 for(const id of ['','stale'])assert.doesNotMatch(render(id),/delete-hunt/);
 assert.match(render('a'),/delete-hunt/);
});
test('wizard current step is a marker and all other steps remain shortcuts',()=>{
 const p=manual();
 for(let step=0;step<7;step++){
  p.setup={version:2,step,complete:false,imports:[],tutorial:'pending'};
  const progress=x.renderCharacterSetup(d,p,null).match(/<ol class="setup-progress"[\s\S]*?<\/ol>/)[0];
  assert.equal((progress.match(/data-setup-step=/g)||[]).length,6);
  assert.doesNotMatch(progress,new RegExp('data-setup-step="'+step+'"'));
  assert.match(progress,/aria-current="step"><div class="current-step"/);
 }
});
test('packing state follows the trip through rerenders, excludes missing items and isolates characters',()=>{
 const trips=new x.TripChecklist();
 function kit(id,room='tower',names=['Food','Potion']){
  const reset={},items=names.map(tripItem=>({dataset:{tripItem}}));
  const card={dataset:{tripRoom:room},querySelectorAll:()=>items,querySelector:()=>reset};
  trips.restore({querySelector:()=>card},id);
  return {items,reset};
 }
 const first=kit('A');first.items[0].checked=true;first.items[0].onchange();
 trips.restore({querySelector:()=>null},'A');
 assert.equal(kit('B').items[0].checked,false);
 const next=kit('A','tower',['Potion','Food']);assert.equal(next.items[1].checked,true);
 next.reset.onclick();assert.equal(kit('A').items[0].checked,false);
 first.items[0].checked=true;first.items[0].onchange();kit('A','tower',['Potion']);
 assert.equal(kit('A').items[0].checked,false);
 first.items[0].checked=true;first.items[0].onchange();assert.equal(kit('A','cave').items[0].checked,false);
});
