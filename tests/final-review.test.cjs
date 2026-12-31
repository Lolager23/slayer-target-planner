const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {buildSync,transformSync}=require('esbuild'),c=require('../.desktop-build/core.cjs'),d=c.catalogue;
const mod={exports:{}};
const contents=['analysis/observed-goal','ui/selected-hunt','ui/hunt-tools','state/maxed-profile'].map(f=>"export * from './src/"+f+"'").join('\n');
new Function('module','exports',buildSync({stdin:{contents,resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'cjs'}).outputFiles[0].text)(mod,mod.exports);
const {alreadyOffered,renderSelectedHunt,renderHuntUtilities,characterNotes}=mod.exports;
function fixture(){
 const p=c.maxedProfile(d),master=d.masters.find(m=>m.id==='vannaka');
 p.combat.enabled=false;p.points=500;p.reserve=50;p.applySetup=false;
 p.current={kind:'task',masterId:'vannaka',assignmentId:'basilisks',remaining:42};
 const blocks=c.optimise(d,master,p).blocks;
 p.applySetup=true;
 return {p,master,blocks};
}
test('the forecast honours an existing task before pricing optional future blocks',()=>{
 const {p,master,blocks}=fixture();
 for(const balance of [100,500]){
  p.points=balance;
  const plan=c.evaluate(d,master,p,blocks),before=JSON.stringify(plan);
  assert.equal(plan.setupCost,420);
  const result=c.simulate(d,plan,p);
  assert.equal(result.meanRemaining,balance);assert.equal(result.medianHours,0);
  for(const outcome of [undefined,result]){
   const html=renderSelectedHunt(d,p,plan,outcome,false,String);
   assert.match(html,/Target already offered/);assert.match(html,/data-forecast-master="vannaka"/);
   assert.doesNotMatch(html,/420 points|Insufficient points|more points needed|cannot pay/);
  }
  assert.equal(JSON.stringify(plan),before);
 }
});
test('new rolls, nonmatching tasks and kill or drop goals still respect the budget',()=>{
 const {p,master,blocks}=fixture();p.points=100;
 const plan=c.evaluate(d,master,p,blocks);
 for(const [goal,kind,id]of [['kills','task','basilisks'],['drop','task','basilisks'],['offer','new',''],['offer','task','bears']]){
  p.current.kind=kind;p.current.assignmentId=id;p.goal.kind=goal;
  assert.equal(alreadyOffered(p,[plan]),false);
  const html=renderSelectedHunt(d,p,plan,undefined,false,String);
  assert.match(html,/Insufficient points/);assert.doesNotMatch(html,/Target already offered/);
 }
});
test('only the actual offer master and confirmed compatible location can satisfy a partial target',()=>{
 const {p,master,blocks}=fixture(),plan=c.evaluate(d,master,p,blocks);
 p.current={kind:'offer',masterId:'konar',options:[{assignmentId:'basilisks'}]};
 const row={...plan.rows.find(r=>r.id==='basilisks'),targetFraction:0.5};
 const konar={master:{id:'konar'},rows:[row]};
 assert.equal(alreadyOffered(p,[plan]),false);
 for(const target of [undefined,false,true]){
  p.current.options[0].target=target;
  assert.equal(alreadyOffered(p,[plan,konar]),target===true);
 }
 row.reason='locked';assert.equal(alreadyOffered(p,[konar]),false);
});
test('undo and redo release a loaded hunt so a single choice can reapply it',()=>{
 const source=fs.readFileSync('src/ui/app.ts','utf8');
 const code=transformSync(source.slice(source.indexOf('function restoreHistory('),source.indexOf('function huntContext(')),{loader:'ts'}).code;
 const {p}=fixture(),saved=c.saveHunt(p,'Knights','vannaka','knights');
 const other=c.clone(saved);other.goal.targets=[{assignmentId:'zombies',variantId:'vorkath',priority:1}];
 const snapshot={profiles:[other],activeId:p.id};
 const state={history:{undo:()=>snapshot,redo:()=>snapshot},changed(){}};
 for(const redo of [false,true]){
  state.selectedPresetId='knights';
  vm.runInNewContext(code+';restoreHistory(redo)',{state,redo,resetImportReviews(){}});
  assert.equal(state.selectedPresetId,'');
  assert.doesNotMatch(renderHuntUtilities(other,state.selectedPresetId),/value="knights" selected/);
  assert.equal(c.loadHunt(d,other,'knights').profile.goal.targets[0].variantId,'basilisk-knight');
 }
});
test('character notes follow the effective gear pool even for existing Maxed backups',()=>{
 const p=c.maxedProfile(d);const original=[...p.notes];
 p.assumeAllGear=false;assert.match(characterNotes(p).join(' '),/Only recorded gear/);
 assert.doesNotMatch(characterNotes(p).join(' '),/All ordinary-game gear/);
 p.assumeAllGear=true;assert.match(characterNotes(p).join(' '),/All ordinary-game gear/);
 assert.deepEqual(p.notes,original);
});
