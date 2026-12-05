const test=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild'),fs=require('node:fs');
const c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs'),d=c.catalogue;
function ui(file,globals={}){const m={exports:{}},code=buildSync({entryPoints:[file],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text;new Function('module','exports',...Object.keys(globals),code)(m,m.exports,...Object.values(globals));return m.exports;}
const {renderExportReview}=ui('src/ui/character-setup.ts');
const exportFile=(name,kind)=>({name,text:JSON.stringify({kind,items:[{id:4151,quantity:1}]})});

test('repeated import warnings are grouped by file without hiding account uncertainty or general warnings',()=>{
 const preview=c.parseAccountExports(d,['bank','inventory','equipment'].map(kind=>exportFile(kind+'.json',kind))),before=c.clone(preview),html=renderExportReview(preview);
 for(const kind of ['bank','inventory','equipment'])assert.match(html,new RegExp('<details class="import-container-notes"><summary>'+kind+'\\.json · 1 gear entry'));
 assert.doesNotMatch(html,/<details class="import-container-notes" open|<p class="small">bank.json \(bank\):/);
 assert.match(html,/Account name absent in bank.json, inventory.json, equipment.json/);assert.doesNotMatch(html,/No account name supplied\. Verify every file/);
 assert.match(html,/Quest states were not selected/);assert.match(html,/Slayer points and streaks are not exported/);
 assert.deepEqual(preview,before);
});

test('file details escape warnings, show all original notes once and handle files with no gear',()=>{
 const {renderImportNotes}=ui('src/ui/import-notes.ts');
 const warning='<unreviewed> row',preview={containers:[{kind:'bank',snapshot:{items:{},travelItems:{'2552':1},account:'Test'},warnings:[warning,warning]}],notes:['bank.json (bank): '+warning,'General <warning>']};
 const html=renderImportNotes(preview);assert.equal((html.match(/&lt;unreviewed&gt;/g)||[]).length,1);assert.match(html,/0 gear entries · 1 teleport type/);assert.match(html,/General &lt;warning&gt;/);assert.doesNotMatch(html,/<unreviewed>|Account name absent/);
});

test('saved style and automatic style are explicit, and viewing another location does not claim it is selected',()=>{
 const {renderOwnedGear}=ui('src/ui/combat-gear.ts'),record=g.GUIDE.records.kraken,state={...g.defaultGuideState(),variantId:'kraken',formId:record.defaultForm},form=g.guideForm(record,state),p=c.maxedProfile(d);
 p.methods['cave kraken']={...c.defaultMethod(d,p,'cave kraken'),variantId:'kraken',combatStyle:'magic',location:'Kraken Cove'};
 let html=renderOwnedGear(p,record,form,state,{name:'Kraken Cove'});
 assert.match(html,/Saved hunt method: Magic/);assert.match(html,/selected-style" data-view-anchor="owned-magic"/);assert.match(html,/✓ Selected · Magic/);
 html=renderOwnedGear(p,record,form,state,{name:'Other location'});assert.match(html,/The guide is showing another location/);assert.doesNotMatch(html,/✓ Selected · Magic/);assert.match(html,/Use Magic at this location/);
 p.methods['cave kraken'].combatStyle='auto';html=renderOwnedGear(p,record,form,state,{name:'Kraken Cove'});assert.match(html,/✓ Selected · Fastest available style/);
 p.methods['cave kraken'].variantId='cave-kraken';p.methods['cave kraken'].combatStyle='ranged';html=renderOwnedGear(p,record,form,state,{name:'Kraken Cove'});assert.doesNotMatch(html,/Saved hunt method: Ranged/,'a different variant does not supply this guide’s saved style');
});

test('pending combat metrics retain their results region and distinguish placeholders from calculated values',()=>{
 const {renderCombatMetrics}=ui('src/ui/combat-gear.ts');assert.match(renderCombatMetrics(),/combat-metrics metrics-pending" aria-busy="true"/);assert.match(renderCombatMetrics(),/aria-hidden="true"/);assert.doesNotMatch(renderCombatMetrics(),/>0\.000</);
 const ready=renderCombatMetrics({supported:true,dps:5,ttk:20,maxHit:30,hitChance:.75,attackSeconds:2.4,style:{type:'magic',stance:'Accurate'}});assert.match(ready,/<div class="combat-metrics">/);assert.match(ready,/5\.000/);assert.doesNotMatch(ready,/aria-busy/);
});

function layout(){
 const window={scrollY:600,innerHeight:800,scrollTo({top}){this.scrollY=top;}};let entries=[],active=null;
 const node=(id,top,height=80)=>({id,top,height,type:'button',closest:()=>true,getAttribute:()=>null,getBoundingClientRect(){return {top:this.top-window.scrollY,bottom:this.top+this.height-window.scrollY};},focus(){},hasAttribute:()=>false});
 const document={get activeElement(){return active;},querySelectorAll(selector){return selector==='details'?[]:selector.startsWith('#')?entries.filter(e=>e.id===selector.slice(1)):entries;}};
 const {preserveView}=ui('src/ui/view.ts',{document,window,CSS:{escape:s=>s}});
 return {window,node,preserveView,set(nodes,editor=null){entries=nodes;active=editor;}};
}

test('late result growth above a focused main control preserves its screen position during background refresh',()=>{
 const h=layout(),field=h.node('hunt-task-search',780);h.set([field],field);const restore=h.preserveView(true);field.top+=240;restore();
 assert.equal(h.window.scrollY,840);assert.equal(field.getBoundingClientRect().top,180);
});

test('a visible reading landmark stays put when earlier panels grow, shrink or browser scroll anchoring already ran',()=>{
 for(const [growth,browserScroll] of [[180,0],[-140,0],[180,180]]){
  const h=layout(),landmark=h.node('guide-locations',820);h.set([landmark]);const restore=h.preserveView(true);landmark.top+=growth;h.window.scrollY+=browserScroll;restore();assert.equal(landmark.getBoundingClientRect().top,220);
 }
});

test('removed landmarks, page-top results and ordinary user renders keep the existing scroll policy',()=>{
 const h=layout(),landmark=h.node('guide-locations',820);h.set([landmark]);let restore=h.preserveView(true);h.set([]);restore();assert.equal(h.window.scrollY,600);
 h.set([landmark]);restore=h.preserveView(false);landmark.top+=200;restore();assert.equal(h.window.scrollY,600);
 h.window.scrollY=0;landmark.top=200;restore=h.preserveView(true);landmark.top+=200;restore();assert.equal(h.window.scrollY,0);
});

test('tutorial, strategy labels and skip explanations use plain language for long-run estimates',()=>{
 const p=c.maxedProfile(d);p.combat.enabled=false;p.goal.targets=[{assignmentId:'basilisks',variantId:'basilisk-knight',priority:1}];
 const plan=c.evaluate(d,d.masters.find(m=>m.id==='nieve'),p,[]);
 const tutorial=ui('src/ui/first-hunt.ts').renderFirstHunt(d,p,[plan],2,p.strategy,plan.master.id);
 assert.match(tutorial,/Average wait/);assert.doesNotMatch(tutorial,/stationary/i);
 assert.equal(ui('src/ui/strategy-summary.ts').offerTimeLabel(p),'Average wait for target task');
 assert.doesNotMatch(ui('src/ui/skip-policy.ts').renderSkipPolicy(d,plan,p),/stationary/i);
});
