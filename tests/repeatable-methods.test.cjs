const test=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs'),d=c.catalogue;
function profile(){const p=c.maxedProfile(d);p.id='repeatable-review';p.access={};p.assumeUnknown=false;p.negativeUnknowns=true;p.combat.enabled=false;p.assumeAllGear=false;p.strategy='none';return p;}
function ui(file){const m={exports:{}},code=buildSync({entryPoints:[file],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text;new Function('module','exports',code)(m,m.exports);return m.exports;}

test('every repeatable alternative derives access with no extra confirmation, including legacy disabled flags',()=>{
 const p=profile(),rules=Object.entries(c.CREATURE_ACCESS);assert.equal(rules.length,167);
 assert.equal(rules.filter(([,r])=>r.mode==='derived').length,164);assert.equal(rules.filter(([,r])=>r.mode==='confirmation').length,0);
 for(const [id,r]of rules.filter(([,r])=>r.mode==='derived')){
  p.access['variant:'+id]=0;const access=c.resolveAccess('variant:'+id,p);assert.equal(access.value,1,id+': '+access.reason);assert.notEqual(access.origin,'unknown',id);
 }
 p.restrictBasicAccess=true;assert.equal(c.resolveAccess('variant:bryophyta',p).value,0);
 assert.equal(p.access['variant:bryophyta'],0,'legacy restrictions are retained for deliberate restricted-account use');
});

test('the mixed boss method cannot block a normal master hunt after importing',()=>{
 const p=profile();p.unlocks['like-a-boss']=1;p.access['boss-pool-method']=0;p.goal.targets=[{assignmentId:'hellhounds',variantId:'hellhound',priority:1}];
 assert.equal(c.resolveAccess('boss-pool-method',p).value,1);
 for(const master of d.masters.filter(m=>m.tasks.some(t=>t.id==='hellhounds'))){
  const plan=c.evaluate(d,master,p,[]);assert.equal(plan.reason,'',master.name+': '+plan.reason);assert.ok(plan.chance>0,master.name);
  assert.ok(!plan.unknown.some(s=>/repeatable method|boss-pool-method/.test(s)),master.name);
 }
 p.restrictBasicAccess=true;assert.equal(c.resolveAccess('boss-pool-method',p).value,0);
});

test('obsolete creature flags do not invalidate combat outside restricted-account mode',()=>{
 const p=profile(),before=c.combatIdentity(p);p.access['variant:bryophyta']=0;p.access['boss-pool-method']=0;assert.equal(c.combatIdentity(p),before);
 p.restrictBasicAccess=true;const restricted=c.combatIdentity(p);p.access['variant:bryophyta']=1;assert.notEqual(c.combatIdentity(p),restricted);
});

test('catacomb shades follow the imported quest rather than five independent creature or key flags',()=>{
 const p=profile(),quest="Shades of Mort'ton",ids=['phrin-shade','riyl-shade','asyn-shade','fiyr-shade','urium-shade'];delete p.quests[quest];
 for(const state of ['NOT_STARTED','IN_PROGRESS','FINISHED']){
  const imported=c.applyQuestImport(d,p,c.parseQuestImport(d,JSON.stringify({quests:[{name:quest,state}]})),false,'2026-12-04T12:00:00Z');
  for(const id of ids){imported.access['variant:'+id]=1;const access=c.resolveAccess('variant:'+id,imported);assert.equal(access.value,state==='FINISHED'?1:0,id+' '+state);assert.match(access.reason,/Shades of Mort'ton/);assert.match(access.reason,/shade key/);}
 }
});

test('real quest and Slayer failures stay authoritative, while entry supplies are explicit assumptions',()=>{
 const p=profile();p.levels.slayer=84;assert.equal(c.resolveAccess('variant:abyssal-sire',p).value,0);
 p.levels.slayer=99;p.quests['Troubled Tortugans']=0;assert.equal(c.resolveAccess('variant:shellbane-gryphon',p).value,0);
 p.quests['Dragon Slayer I']=0;assert.equal(c.resolveAccess('variant:zombie-rat',p).value,0);p.quests['Dragon Slayer I']=1;assert.equal(c.resolveAccess('variant:zombie-rat',p).value,1);
 for(const id of ['callisto','artio','vet-ion','calvar-ion','venenatis','spindel','tzkal-zuk']){assert.match(c.resolveAccess('variant:'+id,p).reason,/Planning assumes/);assert.match(c.resolveAccess('location:'+c.CREATURE_ACCESS[id].locations[0].area,p).reason,/Planning assumes entry preparation/);}
});

test('quest-only encounters are absent from hunt and guide choices, and repeatable Titans remain',()=>{
 assert.deepEqual([...c.EXCLUDED_CREATURES].sort(),['arrg','dad','ice-troll-king']);
 for(const id of c.EXCLUDED_CREATURES){assert.ok(!d.variants.some(v=>v.id===id));assert.ok(d.assignments.every(a=>!a.variantIds.includes(id)));assert.equal(g.GUIDE.records[id],undefined);assert.equal(g.parseGuideState(JSON.stringify({variantId:id})).variantId,'basilisk-knight');}
 for(const id of ['eldric-the-ice-king','branda-the-fire-queen','pit-scorpion','undead-one'])assert.ok(d.variants.some(v=>v.id===id)&&g.GUIDE.records[id],id);
 assert.ok(d.assignments.every(a=>a.variantIds.length&&a.variantIds.every(id=>d.variants.some(v=>v.id===id))));
});

test('old quest selections migrate on a copy without reusing their timings or losing character data and history',()=>{
 const p=profile(),method={...c.defaultMethod(d,p,'trolls'),variantId:'dad',timing:'task-minutes',rate:1};
 p.goal.targets=[{assignmentId:'trolls',variantId:'dad',priority:1}];p.methods.trolls={...method,variantId:'arrg'};p.methods['trolls::dad']=method;p.methodPresets.Quest={...method,variantId:'ice-troll-king'};
 p.gearOverrides={dad:{melee:{weapon:4151}}};p.bank=c.emptyBank();p.bank.manual['4151']=2;p.points=123;
 p.taskHistory=[{id:'old-task',at:'2026-12-04T12:00:00Z',masterId:'vannaka',assignmentId:'trolls',variantId:'dad',method,action:'complete',pointsBefore:100,pointsAfter:104,streakBefore:10,streakAfter:11,modifier:'none',modifierPoints:0,kills:10,combatMinutes:2}];
 p.huntPresets=[{id:'old-hunt',name:'Old hunt',masterId:'vannaka',goal:c.clone(p.goal),strategy:p.strategy,objective:p.objective,proposed:p.proposed,preferences:p.preferences,methods:{trolls:method},milestone:10}];
 const before=JSON.stringify(p),saved=c.importProfiles(d,c.exportProfiles([p],p.id)).profiles[0],ordinary=d.assignments.find(a=>a.id==='trolls').variantIds[0];
 assert.equal(JSON.stringify(p),before);assert.equal(saved.id,p.id);assert.equal(saved.points,123);assert.deepEqual(saved.bank,p.bank);assert.deepEqual(saved.gearOverrides,p.gearOverrides);assert.deepEqual(saved.taskHistory,p.taskHistory);
 assert.equal(saved.goal.targets[0].variantId,ordinary);assert.equal(saved.methods.trolls.variantId,ordinary);assert.equal(saved.methods.trolls.timing,'dps');assert.equal(saved.methods['trolls::dad'],undefined);assert.equal(saved.methodPresets.Quest.variantId,ordinary);
 assert.equal(saved.huntPresets[0].goal.targets[0].variantId,ordinary);assert.equal(saved.huntPresets[0].methods.trolls.variantId,ordinary);assert.ok(saved.notes.some(n=>/Quest-only.*Dad.*Arrg.*Ice Troll King/.test(n)));
 assert.deepEqual(c.importProfiles(d,c.exportProfiles([saved],saved.id)).profiles[0],saved);
 p.goal.targets[0].variantId='not-a-known-creature';assert.throws(()=>c.validateProfile(d,p),/Target variant/);
});

test('normal account and wizard views omit the empty special confirmation section, restrictions remain opt-in',()=>{
 const p=profile(),account=ui('src/ui/account-import.ts'),setup=ui('src/ui/character-setup.ts');account.resetAccessChecklist();
 assert.equal(account.renderSpecialAccess(d,p,c.knownAccessKeys(d)),'');p.setup={version:2,step:4,complete:false,imports:[],tutorial:'pending'};
 assert.doesNotMatch(setup.renderCharacterSetup(d,p,null),/Special creature and repeatable-method confirmations|Manual creature restrictions/);
 p.restrictBasicAccess=true;assert.match(account.renderSpecialAccess(d,p,c.knownAccessKeys(d),'Bryophyta'),/data-key="variant:bryophyta"/);
});
