const test=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs'),data=c.catalogue;
const source=buildSync({stdin:{contents:`
 export * from './src/combat/gear-selection';
 export * from './src/combat/gear-queue';
 export * from './src/ui/gear-inspector';
 export * from './src/ui/weapon-search';
 export * from './src/ui/combat-gear';
 export * from './src/ui/bank';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text;
const mod={exports:{}};new Function('exports','module',source)(mod.exports,mod);const ui=mod.exports;
const id=name=>c.itemForLabel(name).id;
function fixture(names){
 const p=c.maxedProfile(data);p.assumeAllGear=false;p.bank=c.emptyBank();
 for(const name of names)p.bank.manual[id(name)]=1;
 const state={...g.defaultGuideState(),approach:'melee-tank'},record=g.GUIDE.records[state.variantId];
 const form=g.guideForm(record,state),location=g.selectedLocation(record,form,state,p);
 const best=()=>c.bestOwnedGear(p,record,form,state,location);
 const method=()=>c.calculateMethodPreview(data,p,'basilisks',record.id);
 const save=name=>{
  const original=structuredClone(p);
  ui.selectCreatureGear(data,p,state,best(),{slot:'weapon',family:'melee',id:id(name)});
  return ui.gearUndoRecord(data,original,c.validateProfile(data,p),record.id,'melee');
 };
 const html=(undo)=>ui.renderOwnedGear(p,record,form,state,location,c.calculateGuideCombat(p,state),undo);
 return {p,state,record,form,location,best,method,save,html};
}

test('weapon selection discloses the saved style and undo restores automatic hunt timing without reverting character edits',()=>{
 const t=fixture(['Dragon scimitar','Ursine chainmace','Trident of the seas','Mirror shield']);
 const initial=t.method(),before=t.best(),saved=structuredClone(t.p.methods);
 const comparison=c.compareOwnedSlot(t.p,t.state,before,'weapon',{rebuildWeapons:true});
 const html=ui.renderGearComparison(comparison,true,{styleName:'Melee',savedStyle:'Fastest available style'});
 assert.match(html,/Use weapon and switch to Melee/);assert.match(html,/Saved style · Fastest available style/);
 assert.deepEqual(t.p.methods,saved);
 const undo=t.save('Dragon scimitar');assert.notEqual(t.method().calculated.ttk,initial.calculated.ttk);
 const after=t.html(undo);assert.match(after,/Saved style · Melee/);assert.match(after,/Undo item and style change · restore Fastest available style/);
 t.p.points=123;
 ui.undoGearSelection(t.p,undo);
 assert.equal(t.p.points,123);assert.deepEqual(t.p.methods,saved);assert.deepEqual(t.method(),initial);
 assert.equal(t.best().ttk,before.ttk);assert.match(t.html(),/Saved hunt method: Fastest available style/);
 assert.throws(()=>ui.undoGearSelection(t.p,undo),/changed/);
});

test('undo restores previous pinned weapon and shield, manual style and rate while preserving later method changes',()=>{
 const t=fixture(['Abyssal whip','Mirror shield','Saradomin godsword']);
 const key='basilisks::basilisk-knight',prior={weapon:id('Abyssal whip'),shield:id('Mirror shield')};
 t.p.gearOverrides={[t.record.id]:{melee:{...prior}}};
 t.p.methods[key]={...c.defaultMethod(data,t.p,'basilisks'),variantId:t.record.id,combatStyle:'magic',manualCombat:true,timing:'kills-hour',rate:78};
 const undo=t.save('Saradomin godsword');assert.equal(t.p.gearOverrides[t.record.id].melee.shield,undefined);
 t.p.methods[key].travel=42;
 const different=structuredClone(t.p);different.methods[key].combatStyle='ranged';
 assert.equal(ui.canUndoGear(different,undo),false);assert.throws(()=>ui.undoGearSelection(different,undo),/changed/);
 ui.undoGearSelection(t.p,undo);
 assert.deepEqual(t.p.gearOverrides[t.record.id].melee,prior);
 const method=t.p.methods[key];assert.equal(method.combatStyle,'magic');assert.equal(method.timing,'kills-hour');assert.equal(method.rate,78);assert.equal(method.travel,42);
});

test('missing protection is explained once, links to a personal bank search and still gates overrides',()=>{
 const t=fixture(['Dragon scimitar']),original=structuredClone(t.p.bank);
 const guide=t.html();assert.equal((guide.match(/No suitable shield found in your bank/g)||[]).length,1);
 assert.doesNotMatch(guide,/Empty Off-hand does not provide/);
 const compare=overrides=>ui.renderGearComparison(c.compareOwnedSlot(t.p,t.state,t.best(),'shield'),true,{showEquipmentOverrides:overrides});
 const empty=compare(false);assert.doesNotMatch(empty,/<table|Use item/);
 for(const name of ['Mirror shield',"V's shield"]){
  assert.ok(empty.includes('Find '+name.replace("'","&#39;")));
  const view=ui.gearBankSearch({group:true,slot:'weapon',filter:'other',page:4,previews:[],kind:'auto'},t.p,t.record,name);
  const bank=ui.renderBank(t.p,view);assert.ok(bank.includes('data-bank-add="'+id(name)+'"'));
  assert.equal(view.group,false);assert.match(bank,/Back to Basilisk Knight gear/);assert.equal(view.gearReturn.variantId,t.state.variantId);
 }
 assert.deepEqual(t.p.bank,original);
 t.p.bank.manual[id('Dragon defender')]=1;assert.match(compare(false),/data-gear-overrides/);assert.doesNotMatch(compare(false),/<table/);
 assert.match(compare(true),/Equipment warning/);assert.match(compare(true),/Use anyway/);
 t.p.bank.manual[id('Mirror shield')]=1;assert.ok(t.best().dps>0);assert.doesNotMatch(compare(false),/No suitable shield/);
});

test('search names precede DPS, prioritise the next weapon and preserve the completed comparison',async()=>{
 const t=fixture(['Abyssal whip','Mirror shield','Dragon scimitar','Ursine chainmace','Saradomin godsword']);
 const best=t.best(),job=c.prepareGearComparison(t.p,t.state,best,'weapon',{rebuildWeapons:true});
 const search=new ui.WeaponSearch(job),order=[];let priority=[];
 assert.match(search.pending(false),/Ursine chainmace/);assert.match(search.pending(false),/DPS pending/);
 assert.doesNotMatch(search.pending(false),/Saradomin godsword/);assert.match(search.pending(true),/Saradomin godsword/);
 const target=id('Ursine chainmace');
 const complete=await ui.compareWeapons(job,()=>priority,(rows,done,total)=>{
  order.push(rows[0].id);search.add(rows);
  if(done===1){priority=search.filter('URSINE');assert.deepEqual(priority,[target]);assert.equal(search.result(),undefined);}
  if(done===2){assert.equal(rows[0].id,target);assert.ok(done<total);assert.ok(search.result().rows[0].dps>0);}
 },async()=>{});
 assert.equal(new Set(order).size,job.items.length);assert.equal(order.length,job.items.length);
 assert.deepEqual(complete,c.compareOwnedSlot(t.p,t.state,best,'weapon',{rebuildWeapons:true}));
 search.complete=complete;assert.equal(search.result().rows[0].id,target);
 search.filter('unowned-item');assert.match(search.pending(false),/No matching weapons/);
 search.filter('');assert.deepEqual(search.result(),complete);
});
