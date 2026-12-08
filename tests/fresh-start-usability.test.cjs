const test=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild'),fs=require('node:fs'),vm=require('node:vm');
const c=require('../.desktop-build/core.cjs'),d=c.catalogue;
function ui(file){const m={exports:{}},code=buildSync({entryPoints:[file],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text;new Function('module','exports','localStorage',code)(m,m.exports,{getItem:()=>null,setItem(){}});return m.exports;}
const {masterQuestions,renderMasterSetup}=ui('src/ui/master-setup.ts');
function scenario(){
 const p=c.newCharacter(d,'Manual'),base=d.masters.find(m=>m.id==='nieve'),entry=base.tasks.find(e=>e.id==='bloodveld');
 p.levels.combat=95;p.levels.slayer=75;p.quests={'Priest in Peril':null,'Lost City':null};p.goal.targets=[{assignmentId:'bloodveld',variantId:'bloodveld',priority:1}];
 const data={...d,variants:d.variants.map(v=>({...v,requirements:v.id==='bloodveld'?[{kind:'quest',key:'Priest in Peril',min:2,label:'Priest in Peril'}]:[]})),masters:[{...base,requirements:[{kind:'skill',key:'combat',min:85,label:'Combat'}],tasks:[{...entry,requirements:[]}]}]};
 return {p,data};
}

test('manual checklist asks only the chosen master’s pool and target facts, one at a time',()=>{
 const {p,data}=scenario(),before=c.clone(p),questions=masterQuestions(data,p,'nieve');
 assert.deepEqual(questions.map(q=>q.key),['Priest in Peril']);assert.deepEqual(p,before);
 const html=renderMasterSetup(data,p,'nieve');assert.match(html,/Other assignments affect your target odds/);assert.match(html,/1 outstanding fact/);
 assert.match(html,/data-key="Priest in Peril"/);assert.doesNotMatch(html,/data-key="Lost City"/);assert.match(html,/conditional-preview/);
 p.quests['Priest in Peril']=0;assert.equal(masterQuestions(data,p,'nieve').length,0,'a known unmet requirement is not an unanswered question');
});

test('closed and blocked assignments do not add unrelated manual questions; desired variant requirements do',()=>{
 const {p,data}=scenario();const entry=data.masters[0].tasks[0];
 entry.requirements=[{kind:'quest',key:'Lost City',min:2,label:'Lost City'},{kind:'quest',key:'Priest in Peril',min:2,label:'Priest in Peril'}];
 p.quests['Lost City']=0;assert.equal(masterQuestions(data,p,'nieve').length,0);
 entry.requirements=[];p.blocks[data.masters[0].group]=['bloodveld'];assert.equal(masterQuestions(data,p,'nieve').length,0);
 p.blocks[data.masters[0].group]=[];assert.ok(masterQuestions(data,p,'nieve').some(q=>q.context.includes('hunt target')));
});

test('access questions use the owning quest and conditional mode remains explicitly labelled',()=>{
 const {p,data}=scenario();data.variants.find(v=>v.id==='bloodveld').requirements=[{kind:'access',key:'location:Slayer Tower',label:'Slayer Tower'}];
 assert.deepEqual(masterQuestions(data,p,'nieve').map(q=>q.key),['Priest in Peril']);
 p.assumeUnknown=true;assert.match(renderMasterSetup(data,p,'nieve'),/Conditional preview: unknown requirements are assumed met/);assert.equal(p.quests['Priest in Peril'],null);
 data.variants.find(v=>v.id==='bloodveld').requirements=[];p.methods['bloodveld::bloodveld']={...c.defaultMethod(data,p,'bloodveld'),location:'Slayer Tower'};
 assert.deepEqual(masterQuestions(data,p,'nieve').map(q=>q.key),['Priest in Peril'],'the chosen method’s location has its own owning quest');
});

test('worker refreshes wait for native form focus, coalesce and resume after editing',()=>{
 const {BackgroundRefresh}=ui('src/ui/background-refresh.ts'),timers=new Map();let next=0,editing=true,renders=0;
 const refresh=new BackgroundRefresh(()=>renders++,()=>editing,fn=>{const id=++next;timers.set(id,fn);return id;},id=>timers.delete(id));
 const flush=()=>{for(const [id,fn]of [...timers]){timers.delete(id);fn();}};
 for(let i=0;i<100;i++)refresh.request();assert.equal(timers.size,1);flush();assert.equal(renders,0);
 editing=false;refresh.resume();flush();assert.equal(renders,1);refresh.resume();flush();assert.equal(renders,1);
 refresh.request();refresh.request();flush();assert.equal(renders,2);
 refresh.hold();refresh.request();flush();assert.equal(renders,2,'pointer-down keeps the clicked surface mounted even after the debounce');
 refresh.release();flush();assert.equal(renders,3);
});

test('progress updates preserve the cancel control and expose the full message without a wrapped banner',()=>{
 const {updateCalculationStatus}=ui('src/ui/calculation-status.ts'),copy={},button={dataset:{}},root={querySelector:selector=>selector==='[data-calculation-status]'?copy:button};
 updateCalculationStatus(root,'Combat 10% · Gargoyle',true);const first=button;
 updateCalculationStatus(root,'Combat 80% · Another creature',true);assert.equal(button,first);assert.equal(button.dataset.action,'cancel');assert.equal(copy.title,copy.textContent);
 updateCalculationStatus(root,'Finished',false);assert.equal(button.dataset.action,'recalculate');assert.equal(button.textContent,'Check calculations');
 const css=fs.readFileSync('src/ui/style.css','utf8');assert.match(css,/\.statusline\{height:62px;min-height:62px;max-height:62px/);
});

test('default browser timers are called without binding the scheduler object as their receiver',()=>{
 const m={exports:{}},timers=new Map();let id=0,renders=0;
 const source=buildSync({entryPoints:['src/ui/background-refresh.ts'],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text;
 const context={module:m,exports:m.exports,setTimeout:function(fn){'use strict';assert.equal(this,undefined,'a native browser timer rejects an arbitrary class receiver');timers.set(++id,fn);return id;},clearTimeout:function(key){'use strict';assert.equal(this,undefined);timers.delete(key);}};
 vm.runInNewContext(source,context);const refresh=new m.exports.BackgroundRefresh(()=>renders++,()=>false);
 refresh.request();refresh.resume();assert.equal(timers.size,1);[...timers.values()][0]();assert.equal(renders,1);
});

test('a native select blocks redraw only while open, and a closed custom picker does not stall results',()=>{
 const m={exports:{}},code=buildSync({entryPoints:['src/ui/background-refresh.ts'],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text;
 let supports=true;new Function('module','exports','CSS',code)(m,m.exports,{supports:()=>supports});
 const {isFormEditing}=m.exports;let open=true;
 const select={matches:()=>open},active={closest:selector=>selector==='select'?select:null};
 assert.equal(isFormEditing(active),true);open=false;assert.equal(isFormEditing(active),false);
 supports=false;assert.equal(isFormEditing(active),true);assert.equal(isFormEditing(null),false);
 assert.equal(isFormEditing({closest:()=>null}),false,'closed picker button is not an editor');
 assert.equal(isFormEditing({closest:selector=>selector==='select'?null:{}}),true,'text editor or expanded custom picker blocks redraw');
});

test('manual combat levels derive from complete base skills, follow edits, and preserve explicit overrides and legacy facts',()=>{
 const {derivedCombatLevel,setCharacterLevel}=ui('src/state/combat-level.ts'),p=c.newCharacter(d,'Levels');
 for(const key of ['attack','strength','defence','hitpoints','ranged','magic','prayer'])setCharacterLevel(p,key,70);
 assert.equal(p.levels.combat,89);setCharacterLevel(p,'attack',99);assert.equal(p.levels.combat,98);
 setCharacterLevel(p,'combat',42);setCharacterLevel(p,'strength',99);assert.equal(p.levels.combat,42);
 setCharacterLevel(p,'combat',null);assert.equal(p.levels.combat,derivedCombatLevel(p.levels));
 setCharacterLevel(p,'ranged',null);assert.equal(p.levels.combat,null);
 const legacy=c.maxedProfile(d);delete legacy.autoCombatLevel;setCharacterLevel(legacy,'attack',1);assert.equal(legacy.levels.combat,126);
 const restored=c.importProfiles(d,c.exportProfiles([p],p.id)).profiles[0];assert.equal(restored.autoCombatLevel,true);
 assert.throws(()=>c.validateProfile(d,{...p,autoCombatLevel:'yes'}),/automatic combat level/);
});

test('kill/drop forecast labels describe the selected stopping event and offer time is visually secondary',()=>{
 const {huntGoalLabel,renderPracticalForecast}=ui('src/ui/hunt-summary.ts'),{renderRecommendationMetric}=ui('src/ui/planner-ranking.ts');
 const p=c.maxedProfile(d);p.goal.targets=[{assignmentId:'gargoyles',variantId:'gargoyle',priority:1}];p.goal.kind='kills';p.goal.quantity=200;
 assert.equal(huntGoalLabel(d,p),'200 Gargoyle kills');
 const plan={master:{id:'nieve',name:'Nieve / Steve',group:'normal',streakGroup:'normal',skipCost:30},blocks:[],setupCost:0,hours:.9};
 const metric=renderRecommendationMetric(plan,p,String);assert.match(metric,/Secondary: time to first target offer/);assert.doesNotMatch(metric,/<strong>/);
 const html=renderPracticalForecast(plan,p,undefined,false,String,huntGoalLabel(d,p));assert.match(html,/<h3>200 Gargoyle kills<\/h3>/);assert.match(html,/<strong>Run forecast/);
 p.goal.kind='drop';p.goal.dropId='';assert.match(huntGoalLabel(d,p),/^Obtain the selected drop from Gargoyle/);
});

test('partial skip advice gives a single-roll procedure and an actionable current point-budget warning',()=>{
 const {partialSkipInstruction}=ui('src/analysis/hunt-tools.ts'),p=c.maxedProfile(d),plan={master:{id:'mortimer',skipCost:100},setupCost:0};
 p.points=200;p.reserve=50;p.applySetup=false;let text=partialSkipInstruction(plan,p,.477);
 assert.match(text,/skip on 1–4770, otherwise complete/);assert.match(text,/do not reroll/);assert.match(text,/can afford this 100-point skip/);assert.match(text,/check every offered choice for a target first/);
 p.points=100;text=partialSkipInstruction(plan,p,.477);assert.match(text,/complete this offer/);
 p.points=null;assert.match(partialSkipInstruction(plan,p,.477),/Enter current points/);
});

test('manual setup has a direct entry, top Continue and keeps a newly confirmed quest until the next visit',()=>{
 const {renderCharacterSetup}=ui('src/ui/character-setup.ts'),p=c.newCharacter(d,'Quest lifecycle');
 let html=renderCharacterSetup(d,p,null);assert.match(html,/Set up manually — no plugin needed/);assert.ok(html.indexOf('data-action="setup-next"')<html.indexOf('setup-instructions'));
 p.setup.step=4;html=renderCharacterSetup(d,p,null);assert.match(html,/<details class="all-account-facts"><summary>Review all access and quests \(optional\)/);
 p.quests['Priest in Peril']=2;html=renderCharacterSetup(d,p,null);assert.match(html,/data-fact="quests" data-key="Priest in Peril"/);
});

test('gear comparison retains optional detailed defences while using one scrolling panel',()=>{
 const {renderGearComparison}=ui('src/ui/gear-inspector.ts');
 const comparison={slot:'weapon',selectedId:4151,context:'Gargoyle',reason:'Best DPS',notes:'Synthetic',rows:[{id:4151,name:'Abyssal whip',selected:true,owned:true,dps:4,delta:0,aggregateDps:4,prayer:0,defensive:{stab:0,slash:0,crush:0,magic:0,ranged:0},defence:0,reason:'Current'}]};
 const html=renderGearComparison(comparison,true);assert.match(html,/Show individual defensive bonuses/);assert.match(html,/gear-defence-column" aria-sort="none"><button data-gear-sort="defence:stab"/);assert.match(html,/Relevant defence/);assert.match(html,/Melee STR/);
 const css=fs.readFileSync('src/ui/style.css','utf8');assert.match(css,/\.gear-comparison-scroll\{max-height:none;overflow:visible\}/);assert.match(css,/\.tutorial-highlight \.skip-list\{max-height:none;overflow:visible\}/);assert.match(css,/\.tutorial-footer\{position:sticky;bottom:0/);
});
