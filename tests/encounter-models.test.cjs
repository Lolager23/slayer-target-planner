const test=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs');
function moduleAt(path){
 const m={exports:{}};
 new Function('module','exports',buildSync({entryPoints:[path],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text)(m,m.exports);
 return m.exports;
}
test('secondary hits respect pods, sizes, attack styles, charging and maximum damage',()=>{
 const r=g.GUIDE.records['dust-devil'],loc={name:'Catacombs of Kourend',multi:true};
 const area=(weapon,size=1,pod=8,name='Thrust-Acc',multi=true)=>c.applyAreaDamage({loadout:{weapon},style:{name},targetSize:size,targetHp:100,maxHit:31,dps:10,ttk:12,notes:[]},r,{...loc,multi},pod);
 assert.equal(area(27610).targets,3);
 assert.equal(area(27610,1,2).targets,2);
 assert.equal(area(27610,3).targets,1);
 assert.equal(area(27610,1,1).aggregateDps,10);
 assert.equal(area(27610,1,8,'Rapid',false).targets,1);
 assert.equal(area(27612).targets,1);
 assert.ok(Math.abs(area(34027).aggregateDps-(10+300/31))<1e-9);
 assert.equal(area(34715).targets,3);
 assert.equal(area(34715,2).targets,2);
 assert.equal(area(34715,1,9,'Smash').targets,1);
});
test('Soulreaper grants stacks after misses, decays at 30s, stops on lethal attacks',()=>{
 const {openingStacks,soulFight}=moduleAt('src/combat/soul-stacks.ts');
 for(const [gap,expected]of [[29.9,5],[30,4],[60,3],[150,0],[900,0]])assert.equal(openingStacks({soulMode:'gap',soulGap:gap,soulreaperStacks:5}),expected);
 const swings=[0,1,2,3,4,5].map(d=>({dps:d,hits:()=>[{damage:d,probability:1}]}));
 assert.deepEqual(soulFight(1,1,0,swings,true),{ttk:2,dps:.5});
 assert.equal(soulFight(2,1,1,swings,true).ttk,2);
 assert.equal(soulFight(11,1,5,swings,true).ttk,3);
 const p=c.maxedProfile(c.catalogue),r=g.GUIDE.records.hellhound,id=c.itemForLabel('Soulreaper axe').id;
 const calc=()=>c.calculateCombat(p,r,r.forms[0],{weapon:id},c.combatStyles(id)[0],null,true,false,true);
 p.combat.soulMode='fresh';const fresh=calc();p.combat.soulMode='fixed';const full=calc();
 assert.ok(fresh.supported,fresh.reason);assert.ok(fresh.ttk>full.ttk&&fresh.dps<full.dps);
});
test('boss travel, looting and respawn overlap only as configured',()=>{
 const {bossOverhead}=moduleAt('src/combat/boss-time.ts');
 assert.equal(bossOverhead('cerberus',{delay:3}),18.5);
 assert.equal(bossOverhead('araxxor',{delay:3}),29);
 assert.equal(bossOverhead('rat',{delay:3}),0);
 const p=c.maxedProfile(c.catalogue),v=c.catalogue.variants.find(v=>v.id==='cerberus');
 const manual=c.withCalculatedTiming(p,v,{...p.methods.hellhounds,variantId:v.id,timing:'kills-hour',rate:40});
 assert.equal(manual.calculated,undefined);assert.equal(manual.rate,40);
});
test('level selection survives export, changes method timing and cannot silently match a different spawn',()=>{
 const p=c.maxedProfile(c.catalogue),v=c.catalogue.variants.find(v=>v.id==='dust-devil'),r=g.GUIDE.records[v.id];
 const wanted=r.forms.find(f=>f.id!==r.defaultForm);p.creatureForms={[v.id]:wanted.id};
 const copy=c.importProfiles(c.catalogue,c.exportProfiles([p],p.id)).profiles[0];
 const setup=c.timingSetup(copy,v,{location:''});assert.equal(setup.form.id,wanted.id);
 const other=c.timingSetup(copy,v,{location:'not a room'});assert.ok(other.combatNote);
});
test('equal-level Wyrmling forms follow the room without changing combat state',()=>{
 const p=c.maxedProfile(c.catalogue),v=c.catalogue.variants.find(v=>v.id==='wyrmling'),r=g.GUIDE.records[v.id];
 for(const f of r.forms){
  p.creatureForms={[v.id]:f.id};
  for(const room of r.locations){
   const setup=c.timingSetup(p,v,{location:room.name});
   assert.equal(setup.form.label,f.label.split(' (')[0]+' ('+room.name.split(' - ')[0]+')');
  }
 }
});
test('diagnostic summaries contain no character or bank data',()=>{
 const {summary}=moduleAt('src/ui/diagnostics.ts');
 const r=summary({computed:10,cached:20,remaining:3,shared:17,character:'private'},['plans'],42,1,'Startup',true);
 assert.equal(r.unique,33);assert.equal(r.duplicatesAvoided,17);assert.ok(!JSON.stringify(r).includes('private'));
});
test('measured Dust Devil XP follows the selected room, with no extra timing applied',()=>{
 const p=c.maxedProfile(c.catalogue);p.assumeAllGear=false;p.bank=c.emptyBank();
 p.methods['dust devils::dust-devil']={...p.methods['dust devils'],timing:'kills-hour',rate:300,travel:0,variantId:'dust-devil'};
 for(const [form,xp]of [['form-3',39000],['form-1',31500],['form-3',39000]]){
  p.creatureForms={'dust-devil':form};
  const row=c.compareAssignment(c.catalogue,p,'dust devils','nieve').rows.find(r=>r.variantId==='dust-devil');
  assert.equal(row.killsPerHour,300);assert.equal(row.slayerXpPerHour,xp);
 }
});
test('Magic axes become accessible at the same Thieving level as the Krystilia task',()=>{
 const p=c.maxedProfile(c.catalogue);p.combat.enabled=false;p.goal.targets=[];
 const m=c.catalogue.masters.find(m=>m.id==='krystilia');
 for(const level of [22,23,29]){
  p.levels.thieving=level;
  const row=c.prepareRows(c.catalogue,m,p).find(r=>r.id==='magic axes');
  assert.equal(!row.reason,level>=23);
  assert.equal(!row.methodReason,level>=23);
 }
});

test('spells never revoke measured and manual timing overrides',()=>{
 const p=c.maxedProfile(c.catalogue),v='hellhound',aid='hellhounds',state={...g.defaultGuideState(),variantId:v};
 for(const timing of ['kills-hour','task-minutes','dps']){
  p.methods[aid+'::'+v]={...c.defaultMethod(c.catalogue,p,aid),variantId:v,timing,manualCombat:true,rate:300};
  c.selectCreatureSpell(c.catalogue,p,state,'Fire Strike','tank');
  const method=c.configuredMethod(c.catalogue,p,aid,v);
  assert.equal(method.timing,timing);assert.equal(method.manualCombat,true);assert.equal(method.rate,300);
 }
});
test('custom drop names and exact offer matches do not leak other creatures',()=>{
 const {huntGoalLabel}=moduleAt('src/ui/hunt-summary.ts'),{renderLookup}=moduleAt('src/ui/hunt-tools.ts');
 const p=c.maxedProfile(c.catalogue);p.combat.enabled=false;
 p.goal={...p.goal,kind:'drop',customDropRate:.01,targets:[{assignmentId:'fire giants',variantId:'fire-giant',priority:1}]};
 const label=huntGoalLabel(c.catalogue,p);assert.match(label,/custom drop.*1%/i);assert.doesNotMatch(label,/jaw/i);
 const m=c.catalogue.masters.find(m=>m.id==='vannaka'),plan=c.evaluate(c.catalogue,m,p,[]);
 const html=renderLookup(c.catalogue,plan,p,'Ogres');
 assert.ok(html.indexOf('Ogres')>=0&&html.indexOf('Ogres')<html.indexOf('Mogres'));
});
test('live skip advice distinguishes the streak award and normal bears from reanimation',()=>{
 const p=c.maxedProfile(c.catalogue);p.combat.enabled=false;
 const m=c.catalogue.masters.find(m=>m.id==='duradel');p.streaks.normal=99;p.preferences['black demons']='skip';
 const plan=c.evaluate(c.catalogue,m,p,[]),row=plan.rows.find(r=>r.id==='black demons');
 assert.match(c.taskAdvice(c.catalogue,plan,p,row).detail,/next completion here pays 375/);
 const t=c.catalogue.masters.find(m=>m.id==='turael');
 assert.doesNotMatch(c.prepareRows(c.catalogue,t,p).find(r=>r.id==='bears').variant.id,/reanimated/);
});

test('a proposed block shortfall keeps the eligible master visible with a switch to recorded blocks',()=>{
 const p=c.maxedProfile(c.catalogue),master=c.catalogue.masters.find(m=>m.id==='duradel');
 p.combat.enabled=false;p.points=50;p.reserve=50;p.applySetup=true;p.unlocks.basilocked=1;
 const plan=c.evaluate(c.catalogue,master,p,['black demons']);
 const {canShowAvailableMaster,renderMasterStatus}=moduleAt('src/ui/master-availability.ts');
 assert.match(plan.reason,/Insufficient points/);
 assert.equal(canShowAvailableMaster(c.catalogue,plan,p),true);
 assert.match(renderMasterStatus(c.catalogue,plan,p),/data-current-blocks/);
});
test('an empty replacement on Maxed explains what clears and which gear is used',()=>{
 const {renderBank}=moduleAt('src/ui/bank.ts'),p=c.maxedProfile(c.catalogue);
 p.bank=c.emptyBank();p.bank.snapshots.bank={items:{4151:1},label:'Test'};
 const html=renderBank(p,{previews:[{snapshot:{items:{}},kind:'bank',warnings:[]}],query:'',group:false,kind:'auto'});
 assert.match(html,/1 removed/);assert.match(html,/clears all imported gear/);assert.match(html,/timing with all gear assumed/);
});
