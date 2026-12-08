const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs'),d=c.catalogue;
function fixture(names=['Abyssal whip','Fighter torso','Proselyte hauberk'],id='hellhound',approach='melee-tank'){
 const p=c.maxedProfile(d);p.assumeAllGear=false;p.bank=c.emptyBank();p.combat={...c.defaultCombat(),enabled:true};
 for(const name of names)p.bank.manual[c.itemForLabel(name).id]=1;
 const record=g.GUIDE.records[id],state={...g.defaultGuideState(),variantId:id,formId:record.defaultForm,approach},form=g.guideForm(record,state),location=g.selectedLocation(record,form,state,p);
 return {p,record,state,form,location,best:()=>c.bestOwnedGear(p,record,form,state,location)};
}
function ui(file){const mod={exports:{}};vm.runInNewContext(buildSync({entryPoints:[file],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text,{module:mod,exports:mod.exports,require,structuredClone,console});return mod.exports;}
test('8 prayer at 0.05 accepts less than 0.4 DPS loss, ties at 0.4 and rejects a larger loss',()=>{
 const t=fixture();t.p.combat.prayerDpsValue=.05;
 const base={...c.emptyCombat('fixture'),supported:true,dps:10,loadout:{body:c.itemForLabel('Fighter torso').id}},prayer={...base,loadout:{body:c.itemForLabel('Proselyte hauberk').id}};
 assert.equal(c.loadoutPrayer(prayer.loadout),8);
 const score=loss=>c.combatPreferenceScore(t.p,{...prayer,dps:10-loss});
 assert.ok(score(.39)>c.combatPreferenceScore(t.p,base));assert.equal(score(.4),c.combatPreferenceScore(t.p,base));assert.ok(score(.41)<c.combatPreferenceScore(t.p,base));
 assert.equal(c.combatPreferenceScore(t.p,{...prayer,supported:false}),-Infinity);
});
test('real recommendations cross the net-prayer threshold while actual DPS and kill time retain the loss',()=>{
 const t=fixture(),fast=t.best(),comparisons=c.compareOwnedSlot(t.p,t.state,fast,'body'),prayer=comparisons.rows.find(r=>r.name==='Proselyte hauberk');
 assert.equal(c.equipmentItem(fast.loadout.body).name,'Fighter torso');const threshold=(fast.dps-prayer.dps)/8;assert.ok(threshold>0&&threshold<.05);
 t.p.combat.prayerDpsValue=threshold-.0001;assert.equal(t.best().loadout.body,fast.loadout.body);
 t.p.combat.prayerDpsValue=threshold;assert.equal(c.equipmentItem(t.best().loadout.body).name,'Proselyte hauberk');
 t.p.combat.prayerDpsValue=threshold+.0001;const chosen=t.best();assert.equal(c.equipmentItem(chosen.loadout.body).name,'Proselyte hauberk');assert.equal(chosen.dps,prayer.dps);assert.ok(chosen.ttk>fast.ttk);assert.match(chosen.notes.join(' '),/Preference score is not damage/);
 t.p.combat.prayerDpsValue=0;assert.deepEqual(t.best(),fast);
});
test('preference uses net setup prayer, and stacked attacks use aggregate damage units',()=>{
 const t=fixture();t.p.combat.prayerDpsValue=.05;
 const base={...c.emptyCombat('fixture'),supported:true,dps:5,aggregateDps:40,targets:8,loadout:{body:c.itemForLabel('Proselyte hauberk').id,legs:c.itemForLabel('Proselyte cuisse').id}};
 assert.equal(c.combatPreferenceScore(t.p,base),40+c.loadoutPrayer(base.loadout)*.05);assert.equal(base.dps,5);assert.equal(base.aggregateDps,40);
 const noBody={...base,loadout:{legs:base.loadout.legs}};assert.ok(Math.abs(c.combatPreferenceScore(t.p,base)-c.combatPreferenceScore(t.p,noBody)-.4)<1e-10);
});
test('prayer candidates outside the offensive shortlist stay eligible; zero retains the old shortlist',()=>{
 const items=c.ITEMS.filter(i=>i.slot==='body'),prayer=c.itemForLabel('Proselyte hauberk');const pool=[...items.filter(i=>i.bonuses.prayer<8).slice(0,15),prayer];
 assert.deepEqual(c.prayerCandidates(pool,0),[]);assert.ok(c.prayerCandidates(pool,.05).some(i=>i.id===prayer.id));assert.equal(pool.at(-1).id,prayer.id);
});
test('strong prayer preferences retain protection, ownership and explicit pins',()=>{
 const t=fixture(['Abyssal whip','Mirror shield','Book of balance','Fighter torso','Proselyte hauberk'],'basilisk-knight');t.p.combat.prayerDpsValue=100;
 assert.equal(c.equipmentItem(t.best().loadout.shield).name,'Mirror shield');
 const before=t.best();c.selectCreatureGear(d,t.p,t.state,before,{family:'melee',slot:'body',id:c.itemForLabel('Fighter torso').id});assert.equal(c.equipmentItem(t.best().loadout.body).name,'Fighter torso');
 assert.ok(Object.values(t.best().loadout).every(id=>t.p.bank.manual[id]));
});
test('setting is character-specific, validates numeric bounds and migrates/persists without changing old defaults',()=>{
 const t=fixture(),old={...t.p.combat};delete old.prayerDpsValue;assert.equal(c.validateCombat(old).prayerDpsValue,0);assert.equal(c.defaultCombat().prayerDpsValue,0);
 for(const invalid of [-1,NaN,Infinity,'0.05',101,null])assert.throws(()=>c.validateCombat({...old,prayerDpsValue:invalid}),/Prayer DPS/);
 t.p.combat.prayerDpsValue=.05;const imported=c.importProfiles(d,c.exportProfiles([t.p],t.p.id)).profiles[0];assert.equal(imported.combat.prayerDpsValue,.05);assert.equal(fixture().p.combat.prayerDpsValue,0);
});
test('changing prayer preference invalidates cached combat and task timing keys',()=>{
 const t=fixture(),aid=t.record.assignmentIds[0],identity=c.combatIdentity(t.p),key=c.methodPreviewKey(t.p,aid,c.configuredMethod(d,t.p,aid,t.record.id));
 const fast=c.calculateMethodPreview(d,t.p,aid,t.record.id);t.p.combat.prayerDpsValue=.05;const slower=c.calculateMethodPreview(d,t.p,aid,t.record.id);
 assert.notEqual(c.combatIdentity(t.p),identity);assert.notEqual(c.methodPreviewKey(t.p,aid,c.configuredMethod(d,t.p,aid,t.record.id)),key);assert.ok(slower.calculated.ttk>fast.calculated.ttk);
});
test('comparison explanations and sortable preference scores use full setup prayer without overstating DPS',()=>{
 const t=fixture();t.p.combat.prayerDpsValue=.05;const result=t.best(),comparison=c.compareOwnedSlot(t.p,t.state,result,'body');
 assert.equal(comparison.prayerDpsValue,.05);assert.match(comparison.reason,/DPS\/prayer preference/);assert.doesNotMatch(comparison.reason,/bounded search missed/);
 const selected=comparison.rows.find(r=>r.selected);assert.equal(selected.dps,result.dps);assert.equal(selected.preferenceScore,c.combatPreferenceScore(t.p,result));assert.equal(selected.totalPrayer,c.loadoutPrayer(result.loadout));
 const {gearTable,sortGearRows}=ui('src/ui/gear-comparison-table.ts'),html=gearTable(comparison,comparison.rows,true,false);assert.match(html,/Preference score/);assert.match(html,/not damage/);
 const sorted=sortGearRows(comparison,comparison.rows,{key:'preferenceScore',direction:'descending'});assert.equal(sorted[0].id,selected.id);
 t.p.combat.prayerDpsValue=0;const ordinary=c.compareOwnedSlot(t.p,t.state,t.best(),'body');assert.doesNotMatch(gearTable(ordinary,ordinary.rows,true,false),/Preference score/);
});

test('strict-upgrade filtering cannot hide a setup with a better prayer preference score',()=>{
 const {filterStrictUpgrades}=ui('src/combat/strict-upgrades.ts');
 const row=(name,score)=>{const i=c.itemForLabel(name);return {id:i.id,name,owned:true,selected:false,dps:4,aggregateDps:4,delta:0,prayer:i.bonuses.prayer,defence:0,defensive:i.defensive,reason:'',preferenceScore:score};};
 const lower=row('Willow longbow',5),higher=row('Yew longbow',4);assert.ok(c.strictGearUpgrade(c.equipmentItem(higher.id),c.equipmentItem(lower.id)));
 assert.equal(filterStrictUpgrades([lower,higher],false).rows.length,2);
 higher.preferenceScore=5;assert.equal(filterStrictUpgrades([lower,higher],false).outclassed[0].id,lower.id);
 higher.preferenceScore=NaN;assert.equal(filterStrictUpgrades([lower,higher],false).outclassed.length,0);
});
