const test=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs'),d=c.catalogue;
function ui(file){
 const m={exports:{}},code=buildSync({entryPoints:[file],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text;
 const saved=new Map();new Function('module','exports','localStorage',code)(m,m.exports,{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)});return m.exports;
}
const setup=ui('src/ui/character-setup.ts'),guide=ui('src/ui/creature-guide.ts'),summary=ui('src/ui/hunt-summary.ts');

test('manual setup never gains import completion checkmarks and counts missing noncombat skills',()=>{
 const p=c.newCharacter(d,'Manual');p.setup.step=6;
 for(const key of ['attack','strength','defence','hitpoints','ranged','magic','prayer','slayer'])p.levels[key]=70;
 const html=setup.renderCharacterSetup(d,p,null),missing=c.setupUnanswered(d,p).skills;
 assert.ok(missing.includes('agility'));assert.ok(missing.includes('hunter'));assert.ok(missing.includes('sailing'));
 assert.match(html,/Instructions only/);assert.match(html,/No import · manual setup/);assert.doesNotMatch(html,/✓/);
 assert.match(html,/<small>Missing core skill levels<\/small><strong>0/);assert.match(html,new RegExp(missing.length+' additional skill levels'));assert.match(html,/<details class="optional-completeness">/);
 assert.match(html,/<small>Combat level<\/small><strong>Unknown/);
 p.setup.imports=['character.json'];assert.match(setup.renderCharacterSetup(d,p,null),/Import applied/);
 p.setup.step=2;const fields=setup.renderCharacterSetup(d,p,null);
 for(const skill of missing)assert.ok(fields.includes('data-setting="levels.'+skill+'"'),skill);
});

test('prepare this hunt explicitly changes the guide, carries timing location and leaves the character untouched',()=>{
 const p=c.newCharacter(d,'Hunt');p.goal.targets=[{assignmentId:'bloodveld',variantId:'bloodveld',priority:1}];
 p.methods['bloodveld::bloodveld']={...c.defaultMethod(d,p,'bloodveld'),variantId:'bloodveld',location:'Slayer Tower',combatStyle:'melee',combatDefence:'prayer',stackSize:1};
 guide.guideState.variantId='waterfiend';const before=c.clone(p);
 assert.ok(guide.prepareHuntGuide(p,'bloodveld','bloodveld'));assert.equal(guide.guideState.variantId,'bloodveld');
 assert.equal(guide.guideState.assignmentId,'bloodveld');assert.equal(guide.guideState.location,'Slayer Tower');assert.equal(guide.guideState.approach,'melee-prayer');
 assert.deepEqual(p,before);const chosen={...guide.guideState};assert.equal(guide.prepareHuntGuide(p,'waterfiend'),false);assert.deepEqual(guide.guideState,chosen);
 assert.match(summary.renderHuntPreparation(d,p),/data-prepare-hunt="bloodveld"/);
});

test('guide jumps land on focusable sections, personalised gear precedes examples and DPS labels use current levels',()=>{
 const p=c.maxedProfile(d);p.name='Seventy';p.levels.attack=70;
 const html=guide.renderCreatureGuide(d,p);
 for(const id of ['guide-owned-gear','guide-locations','guide-trip-kit','guide-combat-stats']){
  assert.ok(html.includes('data-guide-jump="'+id+'"'));assert.ok(html.includes('id="'+id+'" tabindex="-1"'));
 }
 assert.ok(html.indexOf('Best in your Slots')<html.indexOf('<div class="guide-gear-grid">'));
 assert.match(html,/High-end equipment · your levels/);assert.match(html,/Seventy's levels: Attack 70/);
 assert.doesNotMatch(html,/99 combat stats|Max stats|Max uses 99s/);
 assert.match(html,/Selected · gear and trip kit updated/);
});

test('practical forecast stays next to its own master and distinguishes finite-point results from offer estimates',()=>{
 const p=c.maxedProfile(d);p.points=120;p.reserve=50;p.simulation.sessionHours=4;
 const plan={master:{id:'nieve',name:'Nieve / Steve',group:'normal',streakGroup:'normal',skipCost:30},blocks:[],setupCost:0};
 let html=summary.renderPracticalForecast(plan,p,undefined,false,h=>h===null?'Unavailable':h+' hours');
 assert.match(html,/120 starting points/);assert.match(html,/data-forecast-master="nieve"/);assert.doesNotMatch(html,/Simulated median goal time/);
 const result={medianHours:3,sessionChance:.599,sessionInterval:[.57,.62],successes:2000,trials:2000,unresolved:0};
 html=summary.renderPracticalForecast(plan,p,result,true,h=>h+' hours');
 assert.match(html,/Simulated median goal time/);assert.match(html,/59.9%/);assert.match(html,/Forecast running…/);assert.match(html,/data-forecast-master="nieve" disabled/);
 assert.match(html,/data-forecast-details="nieve"/);assert.match(html,/finite-point forecast can differ/);
 const unknown=summary.renderPracticalForecast(plan,{...p,points:null},undefined,false,String);assert.match(unknown,/Enter current Slayer points/);
});

test('requirement recovery finds the exact quest, reward or skill after the import forms',()=>{
 const {accountRequirementControl}=ui('src/ui/requirement-focus.ts');
 const importButton={dataset:{}},quest={dataset:{fact:'quests',key:'Priest in Peril'}},reward={dataset:{factToggle:'unlocks',key:'basilocked'},querySelector:()=>({textContent:'Basilocked'})},skill={dataset:{setting:'levels.agility'}};
 const root={querySelectorAll:()=>[importButton,quest,reward,skill]};
 assert.equal(accountRequirementControl(root,'Priest in Peril'),quest);assert.equal(accountRequirementControl(root,'basilocked'),reward);
 assert.equal(accountRequirementControl(root,'Agility'),skill);assert.equal(accountRequirementControl(root,''),null);assert.equal(accountRequirementControl(root,'Missing'),null);
 const namedReward={dataset:{factToggle:'unlocks',key:'vampyres'},querySelector:()=>({textContent:'Actual Vampyre Slayer'})};
 assert.equal(accountRequirementControl({querySelectorAll:()=>[namedReward]},'Actual Vampyre Slayer'),namedReward);
});

test('a missing master skill requirement carries the exact account field in its recovery link',()=>{
 const p=c.maxedProfile(d);p.levels.combat=null;p.combat.enabled=false;
 const plan=c.optimise(d,d.masters.find(m=>m.id==='nieve'),p);
 const issues=c.explainPlanIssues(d,plan,p);assert.ok(issues.some(issue=>issue.field==='levels.combat'));
 const html=ui('src/ui/plan-issues.ts').renderPlanIssues(d,plan,p,true);assert.match(html,/data-issue-field="levels.combat"/);
});

test('Bloodveld Tower routes give room directions after every arrival option without destination lore',()=>{
 const {locationTravel}=ui('src/guide/travel.ts'),p=c.maxedProfile(d);
 const routes=locationTravel('Slayer Tower',p,['An ancient tower with a long history.'],'Slayer Tower','bloodveld');
 const walk=routes.find(r=>r.methods.length===0);assert.equal(walk.name,'Walk from Canifis');assert.ok(walk.available);
 for(const route of routes){assert.match(route.steps.join(' '),/first floor \(UK; second floor US\)/);assert.match(route.steps.join(' '),/north-west Bloodveld room/);assert.doesNotMatch(route.steps.join(' '),/ancient tower|long history/);}
 const basement=locationTravel('Slayer Tower (basement)',p,[],'Slayer Tower','bloodveld');
 assert.ok(basement.every(r=>r.steps.some(step=>step.includes('task-only basement'))));assert.ok(basement.every(r=>!r.steps.some(step=>step.includes('north-west Bloodveld'))));
 const record=g.GUIDE.records.bloodveld,state={...g.defaultGuideState(),variantId:'bloodveld',formId:record.defaultForm};
 const tower=g.rankLocations(record,g.guideForm(record,state),state,p).find(l=>l.page==='Slayer Tower');
 assert.match(tower.travel.join(' '),/first floor|task-only basement/);
 const {renderLocationCombat}=ui('src/ui/location-combat.ts');assert.match(renderLocationCombat({multi:false,combatReview:{mode:'single',note:'Reviewed',sources:[]}}),/Reviewed combat area · Single-way combat/);
});
