const test=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs'),d=c.catalogue;
function ui(file){const m={exports:{}},code=buildSync({entryPoints:[file],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text;new Function('module','exports','localStorage',code)(m,m.exports,{getItem:()=>null,setItem(){}});return m.exports;}
const {withPlanReview}=ui('src/analysis/plan-review.ts'),{renderLookup}=ui('src/ui/hunt-tools.ts'),{recordedOfferPlan}=ui('src/ui/offered-task.ts');
const {renderOwnedGear}=ui('src/ui/combat-gear.ts'),{renderTravelSettings}=ui('src/ui/travel.ts'),{locationTravel}=ui('src/guide/travel.ts');
const file=(name,value)=>({name,text:JSON.stringify(value)});
const preview=()=>c.parseAccountExports(d,[file('character.json',{stats:Object.fromEntries(['attack','strength','defence','hitpoints','ranged','magic','prayer'].map(k=>[k,{real_level:80}]))}),file('quests.json',{quests:[{name:'Bone Voyage',state:'FINISHED'}]})]);
function scenario(){const p=c.maxedProfile(d);p.assumeAllGear=false;p.combat.enabled=false;p.strategy='none';p.points=0;p.applySetup=true;p.goal.targets=[{assignmentId:'cave kraken',variantId:'kraken',priority:1}];return p;}

test('account import leaves unexported balances and streaks unchanged, including unknown and real zero',()=>{
 for(const points of [null,0,200]){
  const p=c.newCharacter(d,'Import facts');p.points=points;p.streaks.normal=null;p.streaks.wilderness=25;p.mortimerTasks=null;
  const before=c.clone(p),q=c.applyAccountExports(d,p,preview(),'2026-12-05T12:00:00Z');
  assert.equal(q.points,points);assert.deepEqual(q.streaks,p.streaks);assert.equal(q.mortimerTasks,null);assert.deepEqual(p,before);
  const ready=ui('src/ui/setup-readiness.ts').renderSetupReadiness(d,q,'nieve');
  assert.equal(ready.includes('Still needed: Current Slayer points.'),points===null);
  assert.match(q.notes.join(' '),/unanswered balance stays unknown/);
  assert.deepEqual(c.importProfiles(d,c.exportProfiles([q],q.id)).profiles[0],q);
 }
});

test('container warnings identify their file, and setup labels zero streaks as assumptions',()=>{
 const result=c.parseAccountExports(d,[file('bank.json',{kind:'bank',items:[{id:4151,quantity:1}]}),file('equipment.json',{kind:'equipment',items:[{id:4151,quantity:1}]})]);
 assert.ok(result.notes.some(n=>n.startsWith('bank.json (bank):')));assert.ok(result.notes.some(n=>n.startsWith('equipment.json (equipment):')));
 const p=c.newCharacter(d,'Defaults');p.setup.step=2;
 assert.match(ui('src/ui/character-setup.ts').renderCharacterSetup(d,p,null),/Zero streaks are starting assumptions/);
});

test('offered Gargoyles use actual blocks even when a future block proposal cannot be afforded',()=>{
 const p=scenario(),m=d.masters.find(m=>m.id==='chaeldar'),future=c.evaluate(d,m,p,['gargoyles']),before=c.clone(p);
 const reviewed=withPlanReview(d,future,p),actual=recordedOfferPlan(reviewed,p),row=actual.rows.find(r=>r.id==='gargoyles');
 assert.equal(actual.setupCost,0);assert.equal(row.blocked,false);assert.equal(row.skip,0);assert.equal(actual.reason,'');
 const html=renderLookup(d,reviewed,p,'Gargoyles');assert.match(html,/Gargoyles<\/span><\/span> · Complete|Gargoyles.* · Complete/);
 assert.match(html,/Consider blocking for future hunts/);assert.doesNotMatch(html,/ · Block<|Excluded by this proposed|Insufficient points to apply/);
 assert.equal(future.rows.find(r=>r.id==='gargoyles').blocked,true);assert.deepEqual(p,before);
 // The recorded scenario stays serialisable; it must not point back to its proposal.
 assert.doesNotThrow(()=>JSON.stringify(reviewed));assert.equal(actual.review,undefined);
});

test('recorded blocks are not treated as a new offer, and missing reviewed policy waits instead of planning in the UI',()=>{
 const p=scenario(),m=d.masters.find(m=>m.id==='chaeldar');p.blocks[m.group]=['gargoyles'];
 const reviewed=withPlanReview(d,c.evaluate(d,m,p,[]),p);
 assert.match(renderLookup(d,reviewed,p,'Gargoyles'),/Check recorded block list/);
 const withoutReview=c.evaluate(d,m,p,[]);assert.equal(recordedOfferPlan(withoutReview,p),undefined);
 assert.match(renderLookup(d,withoutReview,p,'Gargoyles'),/Advice will appear when this master’s calculation finishes/);
 p.blocks[m.group]=[];assert.equal(recordedOfferPlan(reviewed,p),undefined,'a stale worker result cannot advise with the wrong actual blocks');
});

test('current-offer advice does not pay future setup costs and checks actual skip affordability',()=>{
 const p=scenario(),m=d.masters.find(m=>m.id==='chaeldar');p.strategy='funded';p.points=80;p.preferences.gargoyles='skip';
 const reviewed=withPlanReview(d,c.evaluate(d,m,p,['gargoyles']),p);
 assert.match(renderLookup(d,reviewed,p,'Gargoyles'),/ · Skip<\/strong>/,'80 points funds one skip above a 50 reserve, without buying a block');
 p.points=0;assert.match(renderLookup(d,reviewed,p,'Gargoyles'),/ · Complete<\/strong>/);
 p.points=null;assert.match(renderLookup(d,reviewed,p,'Gargoyles'),/ · Enter current points<\/strong>/);
});

test('quest-import warnings name unknown records, explain conservative effects and link to a total override',()=>{
 const p=c.newCharacter(d,'Unmapped'),q=c.applyQuestImport(d,p,c.parseQuestImport(d,JSON.stringify({quests:[{name:'Bone Voyage',state:'FINISHED'},{name:'Future <quest>',state:'FINISHED'}]})),true,'2026-12-05');
 const {renderQuestPoints,questPointSummary}=ui('src/ui/quest-points.ts');
 assert.match(questPointSummary(q),/Future <quest>/);const html=renderQuestPoints(q);
 assert.match(html,/Future &lt;quest&gt;/);assert.doesNotMatch(html,/<quest>/);assert.match(html,/data-issue-field="questPoints"/);assert.match(html,/unrecognised names grant no new access/);assert.match(html,/not quest or area access/);
 assert.doesNotMatch(renderQuestPoints(q,true),/quest-import-warning/,'compact controls do not repeat the full warning');
 const account=ui('src/ui/account-import.ts').renderQuestImport(q,null,true,'');assert.doesNotMatch(account,/Missing quests stay unknown/);assert.match(account,/omitted quests count as not started/);assert.match(account,/Future &lt;quest&gt;/);
 const accountPreview=c.parseAccountExports(d,[file('quests.json',{quests:[{name:'Bone Voyage',state:'FINISHED'},{name:'Future <quest>',state:'FINISHED'}]})]);
 assert.match(ui('src/ui/character-setup.ts').renderExportReview(accountPreview),/Future &lt;quest&gt;/);
});

test('excluded Kraken styles explain encounter mechanics and hide empty equipment troubleshooting',()=>{
 const p=scenario(),record=g.GUIDE.records.kraken,state={...g.defaultGuideState(),variantId:'kraken',formId:record.defaultForm},form=g.guideForm(record,state);
 for(const family of ['melee','ranged']){
  const result=c.bestOwnedGear(p,record,form,{...state,approach:family+'-tank'});
  assert.equal(result.supported,false);assert.match(result.reason,family==='melee'?/Kraken.*Melee cannot/:/Kraken.*Ranged damage is heavily reduced/);
  assert.doesNotMatch(result.reason,/Check levels|Import bank/);
 }
 const html=renderOwnedGear(p,record,form,state);
 assert.match(html,/<details class="guide-gear-set excluded-style"[^>]*><summary>Melee/);assert.doesNotMatch(html,/aria-label="Melee available equipment"|aria-label="Ranged available equipment"/);
 assert.match(html,/aria-label="Magic available equipment"/);assert.doesNotMatch(html,/<details class="guide-gear-set excluded-style"[^>]* open/);
});

test('style exclusions apply to all existing encounter restrictions, and saved Magic has a clear selected label',()=>{
 const {encounter,styleRestriction}=ui('src/guide/encounters.ts');let exclusions=0;
 for(const record of Object.values(g.GUIDE.records))for(const family of ['melee','ranged','magic']){
  const allowed=encounter(record).allowed;assert.equal(!!styleRestriction(record,family),!!allowed&&!allowed.includes(family));if(styleRestriction(record,family))exclusions++;
 }assert.ok(exclusions>10);
 const p=scenario(),record=g.GUIDE.records.kraken,state={...g.defaultGuideState(),variantId:'kraken',formId:record.defaultForm};p.methods['cave kraken::kraken']={...c.defaultMethod(d,p,'cave kraken'),combatStyle:'magic'};
 assert.match(renderOwnedGear(p,record,g.guideForm(record,state),state),/✓ Selected · Magic/);
});

test('Sailing-derived DLP stays usable, with its assumption separate from confirmed options and visible on routes',()=>{
 const p=c.newCharacter(d,'Travel assumptions');p.levels.sailing=87;p.quests['Fairytale II - Cure a Queen']=2;
 const t=c.TELEPORTS.find(t=>t.id==='fairy-dlp');assert.equal(c.teleportState(p,t).enabled,true);assert.equal(c.teleportState(p,t).assumed,true);
 const html=renderTravelSettings(p,true),assumedSection=html.indexOf('<h3>Enabled by assumption</h3>');
 assert.ok(assumedSection>0);assert.ok(html.indexOf('data-teleport-toggle="fairy-dlp"')>assumedSection);
 const route=locationTravel('Grimstone Dungeon',p,[]).find(r=>r.name==='Fairy ring DLP');assert.equal(route.available,true);assert.equal(route.assumed,true);assert.match(route.reason,/assumed from 87 sailing/);
 const loc={name:'Grimstone Dungeon',page:'Grimstone Dungeon',available:true,travel:route.steps,travelOptions:[route],reasons:[],requires:[],sourceUrl:route.source};
 assert.match(ui('src/ui/creature-guide.ts').renderLocation(loc,0,''),/Available · assumed unlock/);
 c.setTeleport(p,t.id,true);assert.equal(c.teleportState(p,t).assumed,false);assert.equal(locationTravel('Grimstone Dungeon',p,[]).find(r=>r.name==='Fairy ring DLP').assumed,false);
 c.setTeleport(p,t.id,false);assert.equal(c.teleportState(p,t).enabled,false);
});
