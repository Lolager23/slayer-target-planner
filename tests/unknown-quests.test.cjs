const test=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),d=c.catalogue,metadata=require('../data/quest-points.json');
function moduleAt(file){const m={exports:{}},code=buildSync({entryPoints:[file],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text;new Function('module','exports',code)(m,m.exports);return m.exports;}
const ui=moduleAt('src/ui/quest-points.ts'),{CalculationCache}=moduleAt('src/state/calculation-cache.ts');
const row=(name,state='FINISHED',questPoints)=>({name,state,...(questPoints===undefined?{}:{questPoints})});
const text=(quests,extra={})=>JSON.stringify({quests,...extra});
const fresh=()=>c.newCharacter(d,'Future quest test',false);
function apply(p,rows,extra={},preserve=true){return c.applyQuestImport(d,p,c.parseQuestImport(d,text(rows,extra)),preserve,'2026-12-07T12:00:00Z');}
const master=d.masters.find(m=>m.id==='nieve');

test('unknown-only imports add no guessed QP or access and do not block setup or a real hunt',()=>{
 let p=fresh();p.points=500;
 p=apply(p,[row('Future quest')],{summary:{finished:200,in_progress:1}});
 assert.deepEqual(p.questImport.states,{});assert.deepEqual(p.questImport.unknownStates,{'Future quest':2});
 assert.equal(c.questState(p,'Future quest'),0);assert.equal(c.questState(p,'Song of the Elves'),0);
 assert.equal(c.resolveAccess('location:Iorwerth Dungeon',p).value,0);
 assert.equal(c.derivedQuestPoints(p).complete,false);assert.deepEqual(c.questPointAllowance(p),{minimum:0,complete:true});
 assert.deepEqual(c.blockSlots(master,p),{slots:0,unknown:false});assert.equal(c.setupUnanswered(d,p).points,false);
 assert.doesNotMatch(ui.renderQuestPoints(p),/unknown-field|Quest data incomplete/);assert.match(ui.renderUnmappedQuests(p),/non-blocking/);
 const baseline=c.maxedProfile(d);baseline.combat.enabled=false;baseline.assumeAllGear=false;baseline.questPoints=null;baseline.quests={};baseline.diaries.lumbridge=0;
 p=apply(baseline,[row('Future quest')]);p.goal.targets=[{assignmentId:'dogs',variantId:'guard-dog',priority:1}];
 const result=c.evaluate(d,d.masters.find(m=>m.id==='turael'),p,[]);assert.ok(result.chance>0);
 assert.equal(c.questPointAllowance(fresh()).complete,false);
});

test('only supplied completed-quest rewards count and cross the real block-slot threshold',()=>{
 const ones=metadata.quests.filter(q=>q.points===1&&!q.part&&q.name!=='Recipe for Disaster').slice(0,49);
 const p=apply(fresh(),[...ones.map(q=>row(q.name)),row('Future finished','FINISHED',2),row('Future started','IN_PROGRESS',20),row('Future untouched','NOT_STARTED',30)]);
 assert.equal(c.derivedQuestPoints(p).minimum,51);assert.equal(c.derivedQuestPoints(p).complete,true);
 assert.deepEqual(c.blockSlots(master,p),{slots:1,unknown:false});
 assert.deepEqual(c.importProfiles(d,c.exportProfiles([p],p.id)).profiles[0],p);
});

test('reported totals count once and respect quest-state deltas and manual total overrides',()=>{
 let p=apply(fresh(),[row("Cook's Assistant"),row('Future quest','FINISHED',2)],{summary:{quest_points:251}});
 assert.equal(c.derivedQuestPoints(p).minimum,251);assert.equal(c.blockSlots(master,p).slots,5);
 p.quests["Cook's Assistant"]=0;p.quests['Future quest']=0;assert.equal(c.derivedQuestPoints(p).minimum,248);
 p.questPoints=301;assert.equal(c.questPointAllowance(p).minimum,301);p.questPoints=null;
 assert.equal(c.questPointAllowance(p).minimum,248);
 p=apply(p,[row("Cook's Assistant"),row('Future quest','FINISHED',2)],{questPoints:251},false);
 assert.equal(c.derivedQuestPoints(p).minimum,251);assert.equal(p.quests['Future quest'],undefined);
 const partial=apply(fresh(),[row('RECIPE_FOR_DISASTER','IN_PROGRESS'),row('RECIPE_FOR_DISASTER__ANOTHER_COOKS_QUEST')],{totalQuestPoints:49});
 partial.quests['Recipe for Disaster']=2;assert.equal(c.derivedQuestPoints(partial).minimum,58);
 assert.deepEqual(c.importProfiles(d,c.exportProfiles([partial],partial.id)).profiles[0],partial);
});

test('supplied reward field aliases and duplicate names are counted once; missing values remain a lower bound',()=>{
 const p=apply(fresh(),[{name:'FUTURE_QUEST',state:'COMPLETED',rewards:{quest_points:2}},row('Future Quest','FINISHED',2),row('Another future quest')]);
 assert.equal(c.derivedQuestPoints(p).minimum,2);assert.equal(c.derivedQuestPoints(p).complete,false);
 assert.equal(Object.keys(p.questImport.pointRewards).length,1);assert.equal(c.questPointAllowance(p).complete,true);
 const zero=apply(fresh(),[row('Zero reward','FINISHED',0)]);assert.equal(c.derivedQuestPoints(zero).complete,true);
 const totalOnly=apply(fresh(),[row('Unmapped finished')],{quest_points:100,total_quest_points:100});
 assert.equal(c.derivedQuestPoints(totalOnly).minimum,100);assert.equal(c.derivedQuestPoints(totalOnly).complete,true);
});

test('legacy unknown point records and new provenance survive validation without becoming access facts',()=>{
 const p=apply(fresh(),[row('Future quest')]);delete p.questImport.unknownStates;
 p.questImport.pointStates['Future quest']=2;p.questImport.pointRewards={'Future quest':3};
 const restored=c.importProfiles(d,c.exportProfiles([p],p.id)).profiles[0];assert.equal(c.derivedQuestPoints(restored).minimum,3);
 assert.equal(c.questState(restored,'Future quest'),0);
 delete restored.questImport.pointRewards;assert.equal(c.derivedQuestPoints(restored).minimum,0);assert.equal(c.questPointAllowance(restored).complete,true);
});

test('malformed and conflicting supplied values are rejected without changing the character',()=>{
 const p=fresh(),before=structuredClone(p);
 for(const value of [-1,1.5,1001,'3',null]){
  assert.throws(()=>c.parseQuestImport(d,text([row('Future quest','FINISHED',value)])),/Invalid/);
  assert.throws(()=>c.parseQuestImport(d,text([row('Future quest')],{questPoints:value})),/Invalid/);
 }
 assert.throws(()=>c.parseQuestImport(d,text([row('Future quest','FINISHED',1),row('FUTURE_QUEST','FINISHED',2)])),/Conflicting/);
 assert.throws(()=>c.parseQuestImport(d,text([row('Future quest')],{questPoints:100,summary:{questPoints:101}})),/Conflicting/);
 const imported=apply(p,[row('Future quest')]);
 for(const [field,value] of [['unknownStates',{'Future quest':3}],['pointRewards',{'Future quest':1.5}],['reportedQuestPoints',-1]]){
  assert.throws(()=>c.validateProfile(d,{...imported,questImport:{...imported.questImport,[field]:value}}),/Invalid/);
 }
 assert.deepEqual(p,before);
});

test('combined account import accepts unknown-only quests and safely renders their optional warning',()=>{
 const name='<Future & quest>',preview=c.parseAccountExports(d,[{name:'quests.json',text:text([row(name,'FINISHED',2)])}]);
 const p=c.applyAccountExports(d,fresh(),preview,'2026-12-07T12:00:00Z');
 assert.equal(c.questPointAllowance(p).minimum,2);assert.deepEqual(p.questImport.states,{});
 assert.match(ui.renderUnmappedQuests(p),/&lt;Future &amp; quest&gt;/);assert.match(ui.questPointSummary(p),/do not block hunts/);
});

test('imported QP changes refresh hunt plans without invalidating gear DPS; metadata alone does neither',async()=>{
 const cache=new CalculationCache(undefined,'test'),p=apply(fresh(),[row('Future quest','FINISHED',49)]);
 const plans={id:1,kind:'plans',profile:p},gear={id:2,kind:'gear',profile:p,guide:{variantId:'dog'}};
 const beforePlan=await cache.key(plans),beforeGear=await cache.key(gear);
 p.questImport.pointRewards['Future quest']=50;
 assert.notEqual(await cache.key(plans),beforePlan);assert.equal(await cache.key(gear),beforeGear);
 const rewardPlan=await cache.key(plans);p.questImport.reportedQuestPoints=100;
 assert.notEqual(await cache.key(plans),rewardPlan);assert.equal(await cache.key(gear),beforeGear);
 const totalPlan=await cache.key(plans);p.questImport.importedAt='2026-12-07T13:00:00Z';
 assert.equal(await cache.key(plans),totalPlan);assert.equal(await cache.key(gear),beforeGear);
});
