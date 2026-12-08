const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs'),d=c.catalogue;
function fixture(names=['Staff of fire','Trident of the seas','Abyssal whip'],id='hellhound'){
 const p=c.maxedProfile(d);p.assumeAllGear=false;p.bank=c.emptyBank();p.combat={...c.defaultCombat(),enabled:true};p.blockLimit=0;
 for(const name of names)p.bank.manual[c.itemForLabel(name).id]=1;
 const record=g.GUIDE.records[id],state={...g.defaultGuideState(),variantId:id,formId:record.defaultForm,approach:'magic-tank'},form=g.guideForm(record,state),location=g.selectedLocation(record,form,state,p);
 p.goal.targets=[{assignmentId:record.assignmentIds[0],variantId:id,priority:1}];
 const best=(s=state)=>c.bestOwnedGear(p,record,form,s,location);
 return {p,record,state,form,location,best,select:spell=>c.selectCreatureSpell(d,p,state,spell,'tank')};
}
test('exact spell choice changes magic DPS and task timing; Automatic restores optimisation',()=>{
 const t=fixture(),aid=t.record.assignmentIds[0],before=t.best(),manual=c.configuredMethod(d,t.p,aid,t.record.id);
 t.p.methods[aid+'::'+t.record.id]={...manual,rate:123,delay:3};
 t.select('Fire Strike');const chosen=t.best(),timing=c.calculateMethodPreview(d,t.p,aid,t.record.id);
 assert.equal(chosen.spell,'Fire Strike');assert.ok(chosen.supported);assert.ok(chosen.dps<before.dps);assert.ok(timing.calculated.ttk>before.ttk);
 assert.equal(timing.rate,123);assert.equal(timing.delay,3);assert.equal(timing.combatStyle,'magic');assert.equal(timing.useSelectedGear,true);
 t.select('');assert.equal(t.p.spellOverrides.hellhound,undefined);assert.equal(t.best().dps,before.dps);
});
test('lower spell tiers survive candidate pruning and area throughput uses the selected spell',()=>{
 const t=fixture(['Ancient staff','Facemask'],'dust-devil');t.state.stackSize=8;t.location.multi=true;
 t.select('Ice Burst');const burst=t.best();assert.equal(burst.spell,'Ice Burst');assert.equal(burst.targets,8);assert.ok(burst.aggregateDps>burst.dps*7);
 t.select('Ice Barrage');const barrage=t.best();assert.equal(barrage.spell,'Ice Barrage');assert.ok(barrage.dps>burst.dps);
});
test('chosen spells exclude powered staffs and preserve incompatible weapon pins with an explanation',()=>{
 const t=fixture(['Trident of the seas']);assert.ok(t.best().supported);t.select('Fire Strike');assert.equal(t.best().supported,false);assert.match(t.best().reason,/Fire Strike.*compatible/i);
 t.p.bank.manual[c.itemForLabel('Staff of fire').id]=1;const chosen=t.best();assert.equal(chosen.spell,'Fire Strike');
 const comparison=c.compareOwnedSlot(t.p,t.state,chosen,'weapon');const trident=comparison.rows.find(r=>r.id===c.itemForLabel('Trident of the seas').id);assert.equal(trident.dps,null);assert.match(trident.reason,/built-in spell/);
 t.p.gearOverrides={hellhound:{magic:{weapon:c.itemForLabel('Trident of the seas').id}}};assert.equal(t.best().supported,false);
 t.select('');assert.ok(t.best().supported);assert.equal(t.best().spell,null);
});
test('spell options respect levels, configured spellbook, known quest access and creature restrictions',()=>{
 const t=fixture();t.p.levels.magic=58;assert.ok(!c.creatureSpellChoices(t.p,t.record).includes('Fire Blast'));
 t.p.quests['Desert Treasure I']=0;t.p.quests['A Kingdom Divided']=0;
 assert.ok(!c.creatureSpellChoices(t.p,t.record).includes('Ice Burst'));assert.ok(!c.creatureSpellChoices(t.p,t.record).includes('Dark Demonbane'));
 const before=JSON.stringify(t.p);assert.throws(()=>t.select('Ice Barrage'),/available spell/);assert.equal(JSON.stringify(t.p),before);
 t.p.combat.spellbook='ancient';t.p.levels.magic=99;assert.ok(c.creatureSpellChoices(t.p,t.record).includes('Ice Burst'));assert.ok(!c.creatureSpellChoices(t.p,t.record).includes('Fire Strike'));
 t.p.combat.spellbook='auto';t.p.quests['Desert Treasure I']=2;
 assert.deepEqual(c.creatureSpellChoices(t.p,g.GUIDE.records.kurask),['Magic Dart']);
});
test('spell choices round-trip in character exports; invalid entries are rejected and unavailable choices retained',()=>{
 const t=fixture();t.select('Fire Surge');const imported=c.importProfiles(d,c.exportProfiles([t.p],t.p.id)).profiles[0];assert.deepEqual(imported.spellOverrides,t.p.spellOverrides);
 imported.levels.magic=1;assert.doesNotThrow(()=>c.validateProfile(d,imported));assert.equal(c.candidateSpells(imported,undefined,t.record).length,0);
 for(const value of [[],null,{unknown:'Fire Strike'},{hellhound:4},{hellhound:'Not a spell'}])assert.throws(()=>c.validateProfile(d,{...t.p,spellOverrides:value}),/spell/);
});
test('spell edits leave other creatures and melee cache entries and method previews intact',()=>{
 c.clearCombatCache();const t=fixture(),other=g.GUIDE.records.gargoyle,os={...t.state,variantId:other.id,formId:other.defaultForm},of=g.guideForm(other,os),ol=g.selectedLocation(other,of,os,t.p),melee={...t.state,approach:'melee-tank'};
 t.best();const oldMelee=t.best(melee),oldOther=c.bestOwnedGear(t.p,other,of,os,ol),identity=c.combatIdentity(t.p);
 const key=c.methodPreviewKey(t.p,'hellhounds',c.configuredMethod(d,t.p,'hellhounds','hellhound')),otherKey=c.methodPreviewKey(t.p,'gargoyles',c.configuredMethod(d,t.p,'gargoyles','gargoyle'));
 t.select('Fire Strike');const searches=[];c.observeCombatCache((_,key)=>searches.push(JSON.parse(key)));
 try{assert.equal(t.best().spell,'Fire Strike');assert.deepEqual(t.best(melee),oldMelee);assert.deepEqual(c.bestOwnedGear(t.p,other,of,os,ol),oldOther);}finally{c.observeCombatCache(undefined);}
 assert.deepEqual(searches.map(k=>[k[0],k[2]]),[['hellhound','magic']]);assert.equal(c.combatIdentity(t.p),identity);
 assert.notEqual(c.methodPreviewKey(t.p,'hellhounds',c.configuredMethod(d,t.p,'hellhounds','hellhound')),key);assert.equal(c.methodPreviewKey(t.p,'gargoyles',c.configuredMethod(d,t.p,'gargoyles','gargoyle')),otherKey);
});
test('persisted guide/detail and method keys include only the selected creature spell',()=>{
 const mod={exports:{}};vm.runInNewContext(buildSync({entryPoints:['src/state/calculation-cache.ts'],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text,{module:mod,exports:mod.exports,require,structuredClone,console});
 const inputs=mod.exports.calculationInputs,t=fixture(),request={id:1,kind:'gear',profile:t.p,guide:t.state},key=JSON.stringify(inputs(request));
 const method={id:2,kind:'method-timing',profile:t.p,assignmentId:'hellhounds',variantId:'hellhound'},before=JSON.stringify(inputs(method));
 t.p.spellOverrides={gargoyle:'Fire Strike'};assert.equal(JSON.stringify(inputs(request)),key);assert.equal(JSON.stringify(inputs(method)),before);
 t.select('Fire Strike');assert.notEqual(JSON.stringify(inputs(request)),key);assert.notEqual(JSON.stringify(inputs(method)),before);
});

test('scoped spell worker refreshes affected masters without searching unrelated creatures',()=>{
 const source=buildSync({entryPoints:['src/worker.ts'],bundle:true,write:false,format:'iife',platform:'browser'}).outputFiles[0].text;
 const t=fixture(),store=new c.CombatCacheStore(),identity=c.combatCacheIdentity(t.p);
 function run(kind){const messages=[],self={postMessage(m){messages.push(structuredClone(m));if(m.kind==='combat-cache')store.put(identity,m.key,m.result);}};
  vm.runInNewContext(source,{self,structuredClone,console});self.onmessage({data:{id:1,kind,profile:t.p,guide:t.state,variantId:t.record.id,combatCache:store.snapshot(identity)}});return messages;}
 const initial=run('plans');assert.ok(initial.some(m=>m.kind==='plans'));
 t.select('Fire Strike');const messages=run('gear-selection');assert.equal(messages.some(m=>m.kind==='error'),false,JSON.stringify(messages.filter(m=>m.kind==='error')));
 const final=messages.find(m=>m.kind==='gear-selection');assert.deepEqual(final.plans.map(p=>p.master.id),c.gearAffectedMasters(d,t.p,t.record.id).map(m=>m.id));
 assert.deepEqual([...new Set(messages.filter(m=>m.kind==='combat-cache').map(m=>JSON.parse(m.key)[0]))],['hellhound']);
 assert.equal(messages.find(m=>m.kind==='priority-gear').result.styles.magic.spell,'Fire Strike');
 const before=initial.find(m=>m.kind==='plans').plans.find(p=>p.master.id==='duradel'),after=final.plans.find(p=>p.master.id==='duradel');
 assert.ok(after.rows.find(r=>r.id==='hellhounds').minutes>before.rows.find(r=>r.id==='hellhounds').minutes);
 assert.deepEqual(after.rows.filter(r=>r.id!=='hellhounds').map(r=>r.minutes),before.rows.filter(r=>r.id!=='hellhounds').map(r=>r.minutes));
});
