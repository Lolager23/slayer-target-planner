const test=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild'),fs=require('node:fs');
const c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs'),d=c.catalogue;
function ui(file,globals={}){const m={exports:{}},code=buildSync({entryPoints:[file],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text;new Function('module','exports','localStorage',...Object.keys(globals),code)(m,m.exports,{getItem:()=>null,setItem(){}},...Object.values(globals));return m.exports;}
const base=c.maxedProfile(d);base.combat.enabled=false;base.assumeAllGear=false;base.points=200;base.applySetup=false;base.reserve=50;
base.goal={...base.goal,kind:'kills',quantity:150,targets:[{assignmentId:'bloodveld',variantId:'bloodveld',priority:1}]};
base.methods['bloodveld::bloodveld']={...c.defaultMethod(d,base,'bloodveld'),combatStyle:'melee',location:'Slayer Tower (basement)'};
const sourcePlan=c.optimise(d,d.masters.find(m=>m.id==='nieve'),base);
function fixture(){const p=c.clone(base),plan=c.clone(sourcePlan);p.blocks[plan.master.group]=[...plan.blocks];const row={...plan.rows.find(r=>r.id==='wyrms'),skip:.2882,reason:null,blocked:false,isTarget:false};return {p,plan,row};}

test('selected forecast and preparation stay with Nieve when the recommendation is Krystilia',()=>{
 const {renderSelectedHunt,renderMasterAlternative}=ui('src/ui/selected-hunt.ts'),{p,plan}=fixture();
 const result={medianHours:6.5,sessionChance:.331,sessionInterval:[.31,.35],successes:2000,trials:2000,unresolved:0};
 const selected=renderSelectedHunt(d,p,plan,result,false,h=>h+' hours');
 assert.match(selected,/YOUR SELECTED HUNT/);assert.match(selected,/Nieve \/ Steve/);assert.match(selected,/150 Bloodveld kills/);assert.match(selected,/6.5 hours/);
 assert.match(selected,/Slayer Tower \(basement\)/);assert.match(selected,/melee/);assert.doesNotMatch(selected,/<strong>Run forecast/);
 const alternative=renderMasterAlternative({...plan,master:d.masters.find(m=>m.id==='krystilia')},plan,p,String);
 assert.match(alternative,/RECOMMENDED ALTERNATIVE/);assert.match(alternative,/Krystilia/);assert.doesNotMatch(alternative,/Run forecast|data-forecast-master|6.5 hours/);
 assert.equal(renderMasterAlternative(plan,plan,p,String),'');
});

test('missing-point guidance names quest points without claiming supplied Slayer points are missing',()=>{
 const {renderSetupReadiness}=ui('src/ui/setup-readiness.ts'),p=c.newCharacter(d,'Essential facts');p.points=200;
 const html=renderSetupReadiness(d,p,'nieve');assert.match(html,/Still needed: Quest points for block slots\./);assert.doesNotMatch(html,/Still needed:[^<]*Current Slayer points/);
 p.questPoints=200;p.points=null;assert.match(renderSetupReadiness(d,p,'nieve'),/Still needed: Current Slayer points\./);
 p.points=200;assert.doesNotMatch(renderSetupReadiness(d,p,'nieve'),/Still needed:/);
});

test('optional skills and global completeness are disclosed rather than presented as the essential setup',()=>{
 const {renderCharacterSetup}=ui('src/ui/character-setup.ts'),p=c.newCharacter(d,'Optional facts');p.setup.step=2;
 let html=renderCharacterSetup(d,p,null),optional=html.indexOf('<details class="optional-levels">');
 assert.ok(optional>html.indexOf('data-setting="levels.slayer"'));assert.ok(html.indexOf('data-setting="levels.agility"')>optional);
 p.setup.step=6;html=renderCharacterSetup(d,p,null);assert.match(html,/Missing core skill levels/);assert.match(html,/<details class="optional-completeness">/);
 assert.doesNotMatch(html,/146 across all masters|Quest points or Slayer points/);
});

test('leaving setup for a preview is explicit and the hunt has a one-click resume at the saved step',()=>{
 const {renderCharacterSetup}=ui('src/ui/character-setup.ts'),{renderSetupResume}=ui('src/ui/setup-readiness.ts'),p=c.newCharacter(d,'Paused');p.setup.step=4;
 assert.match(renderCharacterSetup(d,p,null),/Save &amp;|Save & leave setup for a conditional preview/);
 const banner=renderSetupResume(p);assert.match(banner,/Access &amp; quests \(5\/7\)/);assert.match(banner,/Continue character setup/);assert.match(banner,/data-action="resume-setup"/);
 p.setup.complete=true;assert.equal(renderSetupResume(p),'');
});

test('one offer keeps its roll across redraw, budget/policy changes and storage restore until New offer',()=>{
 const {OfferRolls}=ui('src/ui/offer-roll.ts'),{p,plan,row}=fixture(),saved=new Map(),storage={getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)};let draws=0;
 const rolls=new OfferRolls(storage,()=>{draws++;return 2882;});const before=c.clone(p);
 assert.equal(rolls.roll(p,plan,row),2882);assert.equal(rolls.roll(p,plan,row),2882);assert.equal(draws,1);assert.deepEqual(p,before);
 p.points=100;row.skip=.5;assert.equal(rolls.roll(p,plan,row),2882);assert.equal(draws,1);
 const restored=new OfferRolls(storage,()=>assert.fail('a restored offer must not reroll'));assert.equal(restored.get(p,plan,row),2882);
 rolls.next(p,plan,row);assert.equal(rolls.get(p,plan,row),undefined);rolls.roll(p,plan,row);assert.equal(draws,2);
 p.taskHistory=[{id:'recorded-next-task'}];assert.equal(rolls.get(p,plan,row),undefined,'recording advances to a new offer scope');
});

test('offer rolls are isolated by character, master and assignment and reject damaged cache/draws',()=>{
 const {OfferRolls}=ui('src/ui/offer-roll.ts'),{p,plan,row}=fixture();const rolls=new OfferRolls({getItem:()=>'{broken',setItem(){}},()=>10);
 rolls.roll(p,plan,row);assert.equal(rolls.get({...p,id:'other'},plan,row),undefined);assert.equal(rolls.get(p,{...plan,master:{...plan.master,id:'duradel'}},row),undefined);assert.equal(rolls.get(p,plan,{...row,id:'other'}),undefined);
 assert.throws(()=>new OfferRolls(undefined,()=>0).roll(p,plan,row),/Invalid offer roll/);
});

test('roll decisions respect the cutoff, point reserve, setup costs and protected targets without spending points',()=>{
 const {offerDecision}=ui('src/ui/offer-roll.ts'),{p,plan,row}=fixture(),before=c.clone(p);
 assert.equal(offerDecision(plan,p,row,2882).action,'Skip');assert.equal(offerDecision(plan,p,row,2883).action,'Complete');assert.deepEqual(p,before);
 p.points=60;assert.equal(offerDecision(plan,p,row,1).action,'Complete');p.points=200;p.applySetup=true;plan.setupCost=150;assert.equal(offerDecision(plan,p,row,1).action,'Complete');
 p.applySetup=false;p.points=null;assert.equal(offerDecision(plan,p,row,1).action,'Enter current points');p.points=200;
 assert.equal(offerDecision(plan,p,{...row,isTarget:true},1).action,'Keep target');p.preferences[row.id]='keep';assert.equal(offerDecision(plan,p,row,1).action,'Complete');
 assert.equal(offerDecision({...plan,reason:'Unavailable'},p,row,1).action,'Review plan first');
});

test('random rolls reject the nonuniform upper tail of a 32-bit draw',()=>{
 const values=[4294967295,9999],{randomOfferRoll}=ui('src/ui/offer-roll.ts',{crypto:{getRandomValues:array=>{array[0]=values.shift();return array;}}});
 assert.equal(randomOfferRoll(),10000);assert.equal(values.length,0);
});

test('task lookup supplies an in-app roll, its stable result and separate recording controls',()=>{
 const {OfferRolls}=ui('src/ui/offer-roll.ts'),{renderLookup}=ui('src/ui/hunt-tools.ts'),{p,plan,row}=fixture();plan.rows=[row];
 const rolls=new OfferRolls(undefined,()=>1);let html=renderLookup(d,plan,p,row.name,rolls);assert.match(html,/Roll this offer once/);assert.match(html,/Advice only; no points or tasks are recorded/);
 rolls.roll(p,plan,row);html=renderLookup(d,plan,p,row.name,rolls);assert.match(html,/Skip this offer/);assert.match(html,/New offer — clear this roll/);assert.match(html,/Record paid skip/);assert.match(html,/<details><summary>Why this policy/);
});

test('location choice is beside the title, other routes and caveats do not expand on selection',()=>{
 const {renderLocation}=ui('src/ui/creature-guide.ts'),record=g.GUIDE.records.bloodveld,state={...g.defaultGuideState(),variantId:record.id,formId:record.defaultForm};
 const location=g.rankLocations(record,g.guideForm(record,state),state,base).find(l=>l.page==='Slayer Tower');assert.ok(location.travelOptions.length>1);
 const html=renderLocation(location,0,location.name),action=html.indexOf('data-guide-location=');assert.ok(action>html.indexOf('<h3>'));assert.ok(action<html.indexOf('class="guide-tags"'));
 assert.match(html,/Selected · gear and trip kit updated/);assert.match(html,/<details class="secondary-travel"><summary>Other travel options/);assert.doesNotMatch(html,/<details open/);
 assert.equal((html.match(/data-guide-location=/g)||[]).length,1);
});

test('compact view leads with target, master, points and task decision rather than modelling explanations',()=>{
 const {renderCompactHunt}=ui('src/ui/compact-hunt.ts'),{OfferRolls}=ui('src/ui/offer-roll.ts'),{p,plan,row}=fixture();plan.rows=[row];
 const rolls=new OfferRolls(undefined,()=>9999);rolls.roll(p,plan,row);
 const html=renderCompactHunt(d,p,plan,row.name,undefined,rolls,String);
 assert.ok(html.indexOf('150 Bloodveld kills')<html.indexOf('Look up an offered task'));assert.match(html,/Nieve \/ Steve/);assert.match(html,/200 points/);assert.match(html,/Complete this offer/);
 assert.ok(html.indexOf('Complete this offer')<html.indexOf('Model and preparation details'));assert.match(html,/<details><summary>Blocks and skip policy/);
 p.assumeUnknown=true;assert.match(renderCompactHunt(d,p,plan,row.name,undefined,rolls,String),/Conditional preview · unknown requirements assumed met/);
 const nav=ui('src/ui/hunt-tools.ts').renderHuntNav(d,p,[plan],plan.master.id,false,false,false,'',false,false);assert.match(nav,/data-qol="lookup"/);assert.match(nav,/data-qol="forecast"/);
});
