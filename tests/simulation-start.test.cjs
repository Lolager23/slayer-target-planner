const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {buildSync,transformSync}=require('esbuild'),c=require('../.desktop-build/core.cjs'),d=c.catalogue;
const mod={exports:{}};new Function('module','exports',buildSync({entryPoints:['src/ui/simulation-start.ts'],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text)(mod,mod.exports);
const {renderSimulationStart}=mod.exports;
function fixture(){
 const p=c.maxedProfile(d),master=d.masters.find(m=>m.id==='duradel');
 p.combat.enabled=false;p.points=170;p.reserve=50;p.streaks.normal=0;p.blocks={};
 p.goal.targets=[{assignmentId:'hellhounds',variantId:'cerberus',priority:1}];
 const blocks=['dagannoth','greater demons','nechryael','gargoyles','abyssal demons','cave kraken','drakes'];
 return {p,plan:c.evaluate(d,master,p,blocks)};
}
test('finite forecast exposes the reported 170-point start, four skips and zero-streak warm-up',()=>{
 const {p,plan}=fixture(),before=c.clone(p),html=renderSimulationStart(plan,p);
 assert.match(html,/170 starting points/);assert.match(html,/Point reserve<\/dt><dd>50/);assert.match(html,/Normal task streak<\/dt><dd>0/);
 assert.match(html,/120 spendable points · 4 paid skips affordable/);assert.match(html,/next 4 completed tasks award no points/);
 assert.match(html,/7 blocks \(0 currently recorded\)/);assert.match(html,/700-point block cost is NOT deducted/);
 assert.match(html,/proposal is already in place/);assert.match(html,/If a skip is unaffordable, the task is completed/);assert.deepEqual(p,before);
});
test('charged setup changes the displayed spendable balance and exposes unaffordable proposals',()=>{
 const {p,plan}=fixture();p.applySetup=true;
 let html=renderSimulationStart(plan,p);assert.match(html,/700 points deducted/);assert.match(html,/0 spendable points · 0 paid skips/);assert.match(html,/cannot pay this block cost/);assert.doesNotMatch(html,/NOT deducted/);
 p.points=1000;html=renderSimulationStart(plan,p);assert.match(html,/250 spendable points · 8 paid skips/);assert.doesNotMatch(html,/cannot pay/);
});
test('unknown facts remain distinct from zero and streak groups select their own edit control',()=>{
 const {p,plan}=fixture();p.points=null;p.streaks.normal=null;
 let html=renderSimulationStart(plan,p);assert.match(html,/Enter current Slayer points/);assert.equal((html.match(/simulation-unknown/g)||[]).length,2);assert.doesNotMatch(html,/next 4|0 starting points|0 paid skips/);
 plan.master={...plan.master,streakGroup:'wilderness'};p.streaks.wilderness=3;
 html=renderSimulationStart(plan,p);assert.match(html,/Wilderness task streak<\/dt><dd>3/);assert.match(html,/next 1 completed task awards no points/);assert.match(html,/data-simulation-setting="streaks.wilderness"/);
 plan.master={...plan.master,streakGroup:'mortimer'};p.streaks.mortimer=0;
 html=renderSimulationStart(plan,p);assert.match(html,/Mortimer task streak<\/dt><dd>0/);assert.doesNotMatch(html,/completed tasks award no points/);
});
test('a matching recorded block list has no proposal warning, regardless of order',()=>{
 const {p,plan}=fixture();p.blocks[plan.master.group]=[...plan.blocks].reverse();plan.setupCost=0;p.streaks.normal=10;
 const html=renderSimulationStart(plan,p);assert.match(html,/Your recorded block list: 7 blocks/);assert.match(html,/No new block costs/);assert.doesNotMatch(html,/Proposed block list|NOT deducted|next .* completed/);
});
test('editing a simulation start opens the main planner field rather than its Quick setup duplicate',()=>{
 const source=fs.readFileSync('src/ui/app.ts','utf8'),start=source.indexOf('function openFeedbackFix('),end=source.indexOf('\n}',start)+2;
 const focus=[],state={route:'plan'},main={name:'main'},quick={name:'quick'},content={contains:element=>element===main};let renders=0;
 const context={state,CSS:{escape:value=>value},$:()=>content,renderShell:()=>renders++,focusCorrection:element=>focus.push(element),document:{querySelectorAll:()=>[quick,main]}};
 vm.createContext(context);vm.runInContext(transformSync(source.slice(start,end),{loader:'ts'}).code,context);
 for(const setting of ['points','streaks.normal','applySetup'])context.openFeedbackFix({route:'plan',setting});
 assert.equal(renders,3);assert.deepEqual(focus,[main,main,main]);
 assert.match(source,/if\(button.dataset.simulationSetting\)\{openFeedbackFix/);
 const panel=source.slice(source.indexOf('function simulationPanel(')).split('\n}')[0];
 assert.match(panel,/<details [^>]*id="hunt-simulation"><summary>Full simulation/);
 assert.match(panel,/Uses the points, streak and blocks shown above/);
 assert.doesNotMatch(panel,/renderSimulationStart\(/);
});
