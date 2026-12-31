const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs'),d=c.catalogue;
function profile(){const p=c.maxedProfile(d);p.assumeAllGear=false;p.bank=c.emptyBank();p.combat.enabled=false;p.blockLimit=0;p.applySetup=false;for(const name of ['Abyssal whip','Staff of fire','Mirror shield','Facemask'])p.bank.manual[c.itemForLabel(name).id]=1;return p;}
function row(id='hellhounds',vid='hellhound',extra={}){const variant=d.variants.find(v=>v.id===vid),entry=d.masters.flatMap(m=>m.tasks).find(t=>t.id===id);return {id,name:id,variant,entry,method:c.defaultMethod(d,profile(),id),weight:1,minutes:10,seconds:60,meanKills:10,reward:10,probability:.5,skip:0,targetFraction:0,isTarget:false,blocked:false,reason:'',methodReason:'',unknown:[],modifierKinds:[],...extra};}
const ui=file=>{const m={exports:{}};vm.runInNewContext(buildSync({entryPoints:[file],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text,{module:m,exports:m.exports,require,structuredClone,console});return m.exports;};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
test('retained source XP handles exceptions to Hitpoints and off-task kills award no Slayer XP',()=>{
 assert.equal(c.creatureXp('cerberus'),690);assert.equal(c.creatureXp('tztok-jad'),25250);assert.equal(c.creatureXp('blue-dragon'),105);assert.equal(c.creatureXp('hellhound'),116);assert.equal(c.creatureXp('hellhound',undefined,false),0);assert.equal(c.creatureXp('boss-pool'),null);
 const result={...c.emptyCombat('fixture'),supported:true,ttk:2,effectiveTtk:.25};const p=profile();p.combat.uptime=50;assert.equal(c.combatKillRate(p,result),7200);assert.equal(c.combatKillRate(p,result,.5),3600);
});
test('loot and net profit use editable costs, preserve unknowns and allow a real zero or loss',()=>{
 const p=profile();p.economy={hellhound:{lootGpPerKill:1000,suppliesGpPerKill:50,suppliesGpPerHour:1200}};let r=c.creatureRates(p,'hellhound',120);assert.equal(r.slayerXpPerHour,13920);assert.equal(r.grossGpPerHour,120000);assert.equal(r.netGpPerHour,112800);assert.equal(r.lootStatus,'manual');
 delete p.economy.hellhound.suppliesGpPerKill;delete p.economy.hellhound.suppliesGpPerHour;assert.equal(c.creatureRates(p,'hellhound',120).netGpPerHour,null);
 p.economy.hellhound={lootGpPerKill:0,suppliesGpPerHour:10};assert.equal(c.creatureRates(p,'hellhound',120).netGpPerHour,-10);assert.equal(c.creatureRates(p,'boss-pool',120).grossGpPerHour,null);
 assert.equal(c.creatureRates(p,'hellhound',null).grossGpPerHour,null);assert.equal(c.creatureRates(p,'hellhound',120,undefined,false).slayerXpPerHour,0);
});
test('economy and hunt mode persist and reject invalid inputs without mutating unrelated character facts',()=>{
 const p=profile();p.huntMode='xp';p.economy={hellhound:{lootGpPerKill:123.5,suppliesGpPerKill:0}};const q=c.importProfiles(d,c.exportProfiles([p],p.id)).profiles[0];assert.deepEqual(q.economy,p.economy);assert.equal(q.huntMode,'xp');assert.deepEqual(q.bank,p.bank);
 for(const economy of [[],{unknown:{lootGpPerKill:1}},{hellhound:{lootGpPerKill:NaN}},{hellhound:{suppliesGpPerHour:-1}},{hellhound:{wrong:1}}])assert.throws(()=>c.validateProfile(d,{...p,economy}),/economy|GP/);
 assert.throws(()=>c.validateProfile(d,{...p,huntMode:'other'}),/hunt mode/);
});
test('variant comparisons allow configured boss estimates and retain measured overrides',()=>{
 const p=profile(),before=JSON.stringify(p),first=c.compareAssignment(d,p,'hellhounds','duradel');const cerb=first.rows.find(r=>r.variantId==='cerberus');assert.ok(cerb.killsPerHour>0);assert.equal(cerb.timingSource,'Manual/default DPS');assert.doesNotMatch(cerb.reason,/full-encounter/);assert.equal(JSON.stringify(p),before);
 assert.equal(first.rows.find(r=>r.variantId==='hellhound').xpPerKill,116);assert.ok(first.rows.find(r=>r.variantId.startsWith('skeleton-hellhound')).killsPerHour>0);
 p.methods['hellhounds::cerberus']={...c.defaultMethod(d,p,'hellhounds'),variantId:'cerberus',timing:'kills-hour',rate:60,travel:0};const measured=c.compareAssignment(d,p,'hellhounds','duradel').rows.find(r=>r.variantId==='cerberus');assert.equal(measured.killsPerHour,60);assert.equal(measured.slayerXpPerHour,41400);assert.equal(measured.timingSource,'Measured kills/hour');
});
test('full-cycle XP counts all completed creatures, partial skips, requests and boosting/reset filler',()=>{
 const p=profile();p.requestMinutes=1;p.skipSeconds=60;p.strategy='none';const a=row('hellhounds','hellhound',{isTarget:true,targetFraction:1}),b=row('gargoyles','gargoyle',{minutes:20,meanKills:20}),rows=[a,b],master=d.masters.find(m=>m.id==='duradel');
 near(c.fullCycleXp(master,rows,p,new Map()).slayerXpPerHour,(.5*1160+.5*2100)*60/16);
 p.strategy='sustainable';b.skip=.5;near(c.fullCycleXp(master,rows,p,new Map()).slayerXpPerHour,(.5*1160+.25*2100)*60/11.25);
 b.skip=0;const low=row('dogs','hellhound',{probability:1,minutes:3,meanKills:2}),filler={master:d.masters.find(m=>m.id==='turael'),rows:[low]};
 p.strategy='boost-turael';p.milestone=10;near(c.fullCycleXp(master,rows,p,new Map(),filler).slayerXpPerHour,(1630+9*232)*60/(16+9*4));
 p.strategy='reset-turael';near(c.fullCycleXp(master,rows,p,new Map(),filler).slayerXpPerHour,(.5*1160+.5*232)*60/8.5);
 p.cape=true;assert.equal(c.fullCycleXp(master,rows,p,new Map(),filler).slayerXpPerHour,null);
});
test('simulated hunt XP counts actual kills before the goal, without crediting a future task',()=>{
 const p=profile();p.goal={...p.goal,kind:'kills',targets:[{assignmentId:'hellhounds',variantId:'hellhound',priority:1}],quantity:10};p.strategy='none';p.points=1000;p.simulation.trials=100;p.current={kind:'task',masterId:'duradel',assignmentId:'hellhounds',remaining:10};
 p.methods.hellhounds={...c.defaultMethod(d,p,'hellhounds'),variantId:'hellhound',timing:'kills-hour',rate:60,travel:0,delay:0};
 const master=d.masters.find(m=>m.id==='duradel'),plan=c.evaluate(d,master,p,[]),result=c.simulate(d,plan,p);assert.equal(result.meanSlayerXp,1160);near(result.slayerXpPerHour,6960);
 p.goal.kind='offer';const offer=c.simulate(d,c.evaluate(d,master,p,[]),p);assert.equal(offer.meanSlayerXp,0);
});
test('XP skip solver meets the point budget and beats an independent feasible grid search',()=>{
 const p=profile();p.strategy='sustainable';p.requestMinutes=.2;p.skipSeconds=6;const master={...d.masters.find(m=>m.id==='duradel'),skipCost:30};
 const rows=[row('hellhounds','hellhound',{xp:100,minutes:10,probability:1/3}),row('gargoyles','gargoyle',{xp:1000,minutes:20,probability:1/3}),row('ankou','ankou',{xp:2000,minutes:30,probability:1/3})];
 c.xpSkipPolicy(rows,p,master);const rate=values=>{let xp=0,time=.2,budget=0;for(let i=0;i<3;i++){const x=values[i],r=rows[i];xp+=(1-x)*r.xp/3;time+=((1-x)*r.minutes+x*.1)/3;budget+=((1-x)*10-x*30)/3;}return {rate:xp/time,budget};};
 const actual=rate(rows.map(r=>r.skip));assert.ok(actual.budget>=-1e-8);let best=0;for(let i=0;i<=20;i++)for(let j=0;j<=20;j++)for(let k=0;k<=20;k++){const v=rate([i/20,j/20,k/20]);if(v.budget>=-1e-10)best=Math.max(best,v.rate);}assert.ok(actual.rate>=best-1e-8);
 p.preferences.hellhounds='protect';c.xpSkipPolicy(rows,p,master);assert.equal(rows[0].skip,0);
});
test('a fully skipped unusable task does not poison XP time with zero times Infinity',()=>{
 const p=profile();p.strategy='funded';p.requestMinutes=.1;const rows=[{...row(),xp:1160,gross:1,net:0,yieldReason:''},{...row('gargoyles','gargoyle',{minutes:Infinity,methodReason:'Missing method'}),xp:null,gross:null,net:null,yieldReason:''}];
 const plan=c.evaluateXp(d.masters.find(m=>m.id==='duradel'),p,rows,[]);assert.equal(plan.reason,'');assert.ok(Number.isFinite(plan.slayerXpPerHour));assert.equal(plan.rows[1].skip,1);
});
test('Konar XP variants remain confined to the randomly assigned location',()=>{
 const p=profile();p.unlocks.basilocked=1;
 for(const [vid,rate]of [['basilisk',200],['basilisk-knight',100]])p.methods['basilisks::'+vid]={...c.defaultMethod(d,p,'basilisks'),variantId:vid,timing:'kills-hour',rate,travel:0};
 const konar=d.masters.find(m=>m.id==='konar'),plan=c.optimiseXpMaster(d,konar,p),b=plan.rows.filter(r=>r.id==='basilisks');assert.ok(b.length>=2);
 const isle=b.find(r=>/Isle of Stone|Jormungand/i.test(r.method.location)),dungeon=b.find(r=>/Fremennik Slayer Dungeon/i.test(r.method.location));assert.ok(isle);assert.ok(dungeon);assert.equal(isle.variant.id,'basilisk-knight');assert.equal(dungeon.variant.id,'basilisk');near(isle.probability,dungeon.probability);
});
test('XP hunts ignore old hunt targets and explain unsupported policies without fabricating rates',()=>{
 const p=profile(),m=d.masters.find(m=>m.id==='duradel');p.huntMode='xp';const before=JSON.stringify(p.goal);const plan=c.optimiseXpMaster(d,m,p);assert.ok(plan.slayerXpPerHour>0,plan.reason);assert.equal(JSON.stringify(p.goal),before);assert.ok(plan.rows.every(r=>!r.isTarget));
 p.strategy='reset-turael';assert.equal(c.optimiseXpMaster(d,m,p).slayerXpPerHour,null);assert.match(c.optimiseXpMaster(d,m,p).reason,/XP hunts support/);
 p.strategy='sustainable';const mortimer=c.optimiseXpMaster(d,d.masters.find(m=>m.id==='mortimer'),p);assert.ok(mortimer.slayerXpPerHour>0,mortimer.reason);assert.equal(mortimer.mortimer.count,3);
});
test('comparison and guide UI distinguish full task rates, combat rates, partial loot and unknown net profit',()=>{
 const p=profile(),comparison=c.compareAssignment(d,p,'hellhounds','duradel'),view=ui('src/ui/reward-views.ts');const html=view.renderAssignmentComparison(d,p,'hellhounds','duradel','auto',comparison);
 assert.match(html,/Slayer XP \/ h/);assert.match(html,/Partial estimate/);assert.match(html,/Supply GP per kill/);assert.match(html,/Unknown/);assert.match(html,/gear and economy assumptions/);
 const {renderGuideXp}=ui('src/ui/combat-gear.ts'),r=g.GUIDE.records.hellhound,state={...g.defaultGuideState(),variantId:r.id,formId:r.defaultForm},gear={...c.emptyCombat('fixture'),supported:true,ttk:2,effectiveTtk:2};const guide=renderGuideXp(p,r,g.guideForm(r,state),state,gear);assert.match(guide,/Combat Slayer XP/);assert.match(guide,/excludes travel/);
 const boss=g.GUIDE.records.cerberus,bossHtml=renderGuideXp(p,boss,g.guideForm(boss,{...state,formId:boss.defaultForm}),state,gear);assert.match(bossHtml,/1,242,000/);assert.doesNotMatch(bossHtml,/Needs full-encounter timing/);
});

test('actual worker publishes XP plans and variant comparisons with progress and compatible saved-result shapes',()=>{
 const source=buildSync({entryPoints:['src/worker.ts'],bundle:true,write:false,format:'iife',platform:'browser'}).outputFiles[0].text,p=profile();
 const run=request=>{const messages=[],self={postMessage:m=>messages.push(structuredClone(m))};vm.runInNewContext(source,{self,structuredClone,console});self.onmessage({data:{id:1,profile:p,...request}});assert.equal(messages.some(m=>m.kind==='error'),false,JSON.stringify(messages.filter(m=>m.kind==='error')));return messages;};
 const variants=run({kind:'assignment-comparison',assignmentId:'hellhounds',masterId:'duradel',style:'melee'});assert.ok(variants.some(m=>m.kind==='progress'&&m.current.includes('Hellhound')));assert.equal(variants.at(-1).result.rows[0].style,'melee');
 const xp=run({kind:'xp-plans'});assert.equal(xp.at(-1).plans.length,d.masters.length);assert.equal(xp.filter(m=>m.kind==='xp-plan-ready').length,d.masters.length);assert.ok(xp.some(m=>m.kind==='progress'));assert.ok(xp.at(-1).plans.some(p=>p.slayerXpPerHour>0));
 const jobs=xp.filter(m=>m.kind==='combat-cache');
 assert.ok(jobs.length>0);assert.equal(xp.at(-1).combatCounts.computed,jobs.length);
 assert.equal(new Set(jobs.map(m=>m.key)).size,jobs.length);
 assert.ok(xp.findLastIndex(m=>m.kind==='combat-cache')<xp.findIndex(m=>m.kind==='xp-plan-ready'));
 const completed=xp.at(-1).plans.slice(0,-1);
 const resumed=run({kind:'xp-plans',completedXp:completed});
 const ready=resumed.filter(m=>m.kind==='xp-plan-ready');
 assert.deepEqual(ready.map(m=>m.plan.master.id),[xp.at(-1).plans.at(-1).master.id]);
 assert.deepEqual(resumed.at(-1).plans,xp.at(-1).plans);
 const {renderXpHunt}=ui('src/ui/reward-views.ts'),eligible=xp.at(-1).plans.find(plan=>!plan.reason);
 const partial=renderXpHunt(d,{...p,strategy:'funded'},[{...eligible,pointsEarnedPerHour:107,pointsSpentPerHour:1731}],'',true);
 for(const label of ['Best so far','Partial results','1 of '+d.masters.length+' checked','Resume comparison','Net Slayer points','1,624 spent / h · balance will fall','unlimited-points benchmark'])assert.ok(partial.includes(label),label);
 assert.doesNotMatch(partial,/Recommended master/);
 const complete=renderXpHunt(d,p,xp.at(-1).plans,'');
 assert.match(complete,/Recommended master/);assert.doesNotMatch(complete,/Resume comparison|Best so far/);
 const cache=ui('src/state/calculation-cache.ts');assert.equal(cache.validCalculation(xp.at(-1),'xp-plans'),true);assert.equal(cache.validCalculation(variants.at(-1),'assignment-comparison'),true);
});
