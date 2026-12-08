const test=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs'),d=c.catalogue;
const item=name=>{const i=c.itemForLabel(name);assert.ok(i,name);return i;};
const style={name:'Spell',type:'magic',stance:'Autocast'};
function fixture(id='hellhound',names=['Staff of air','Elemental amulet']){
 const p=c.maxedProfile(d);p.assumeAllGear=false;p.combat={...c.defaultCombat(),enabled:true};p.bank=c.emptyBank();
 for(const name of names)p.bank.manual[item(name).id]=1;
 const record=g.GUIDE.records[id],state={...g.defaultGuideState(),variantId:id,formId:record.defaultForm,approach:'magic-tank'},form={...g.guideForm(record,state),elementalweaknesstype:'',elementalweaknesspercent:0};
 const cast=(spell,extra={},overrideForm=form,full=false)=>c.calculateCombat(p,record,overrideForm,{weapon:item('Staff of air').id,...extra},style,spell,false,false,full);
 return {p,record,state,form,cast};
}
function max(result){assert.ok(result.supported,result.reason);return result.maxHit;}
test('all five elemental amulets require only 59 Magic, including custom characters with unreviewed gear disabled',()=>{
 const {p}=fixture();p.levels.runecraft=1;p.levels.crafting=1;p.levels.slayer=1;
 for(const name of ['Elemental amulet','Amulet of air','Amulet of water','Amulet of earth','Amulet of fire']){
  const i=item(name);assert.deepEqual(c.itemRequirements(i),{magic:59});p.levels.magic=59;assert.ok(c.canEquip(i,p),name);
  for(const level of [58,null]){p.levels.magic=level;assert.equal(c.canEquip(i,p),false,name);p.assumeAllGear=true;assert.equal(c.canEquip(i,p),false,name);p.assumeAllGear=false;}
 }
});
test('amulets add exactly two base damage to every standard spell tier of the matching element',()=>{
 const t=fixture(),elements=[['Wind','air'],['Water','water'],['Earth','earth'],['Fire','fire']];
 for(const [tier,base]of [['Strike',8],['Bolt',12],['Blast',16],['Wave',20],['Surge',24]])for(const [spellElement,amuletElement]of elements){
  const spell=spellElement+' '+tier;assert.equal(max(t.cast(spell)),base,spell);
  assert.equal(max(t.cast(spell,{neck:item('Elemental amulet').id})),base+2,spell+' elemental');
  for(const [,element]of elements)assert.equal(max(t.cast(spell,{neck:item('Amulet of '+element).id})),base+(element===amuletElement?2:0),spell+' / '+element);
 }
});
test('each consumed raid fragment affects only its matching element and works with prayers off',()=>{
 const t=fixture();assert.equal(t.p.combat.prayer,'none');
 for(const fragment of c.ELEMENTAL_FRAGMENTS){
  Object.assign(t.p.combat,c.elementalFragmentDefaults(),{[fragment.key]:true});
  for(const other of c.ELEMENTAL_FRAGMENTS)assert.equal(max(t.cast(other.spells+' Surge')),24+(other.key===fragment.key?2:0),fragment.name+' / '+other.spells);
 }
 Object.assign(t.p.combat,c.elementalFragmentDefaults(true));for(const f of c.ELEMENTAL_FRAGMENTS)assert.equal(max(t.cast(f.spells+' Surge')),26,f.name+' only counted once');
});
test('fragment, amulet and Chaos gauntlets stack before damage percentages and elemental weakness',()=>{
 const t=fixture();t.p.combat.fragmentOfFire=true;
 const bare={neck:item('Elemental amulet').id,hands:item('Chaos gauntlets').id};assert.equal(max(t.cast('Fire Bolt',bare)),19); // 12 + 2 + 2 + 3
 const gear={neck:item('Elemental amulet').id,hands:item('Tormented bracelet').id,ring:item('Seers ring (i)').id,body:item('Ancestral robe top').id,head:item('Slayer helmet (i)').id};
 const base=24+2+2,percent=['hands','ring','body'].reduce((n,slot)=>n+item(({hands:'Tormented bracelet',ring:'Seers ring (i)',body:'Ancestral robe top'})[slot]).bonuses.magic_str,0)/1000;
 const weak={...t.form,elementalweaknesstype:'Fire',elementalweaknesspercent:100};
 const r=c.calculateCombat(t.p,t.record,weak,{weapon:item('Staff of air').id,...gear},style,'Fire Surge',true,false,false);
 assert.equal(max(r),Math.floor(Math.floor(base*(1+percent))*1.15)+base);
 const tome={...gear,shield:item('Tome of fire').id};assert.equal(max(c.calculateCombat(t.p,t.record,weak,{weapon:item('Staff of air').id,...tome},style,'Fire Surge',true,false,false)),Math.floor(r.maxHit*1.1));
});
test('fragments and elemental amulets do not increase powered staves, Ancient or demonbane spells',()=>{
 for(const [weapon,spell]of [['Trident of the seas',null],['Ancient staff','Ice Barrage'],['Purging staff','Dark Demonbane']]){
  const t=fixture(),loadout={weapon:item(weapon).id,neck:item('Elemental amulet').id};
  const calc=()=>c.calculateCombat(t.p,t.record,t.form,loadout,style,spell,false,false,false),before=calc();assert.ok(before.supported,before.reason);
  Object.assign(t.p.combat,c.elementalFragmentDefaults(true));const after=calc();assert.equal(max(after),before.maxHit);assert.equal(after.dps,before.dps);assert.ok(!after.notes.some(note=>/fragment.*consumed|amulet: \+2/i.test(note)));
 }
});
test('a matching fragment increases DPS and reduces expected kill time without changing accuracy',()=>{
 const t=fixture(),loadout={neck:item('Elemental amulet').id},before=t.cast('Fire Surge',loadout,t.form,true);t.p.combat.fragmentOfFire=true;const after=t.cast('Fire Surge',loadout,t.form,true);
 assert.equal(max(after),before.maxHit+2);assert.ok(after.dps>before.dps);assert.ok(after.ttk<before.ttk);assert.equal(after.hitChance,before.hitChance);
 assert.match(after.notes.join(' '),/Elemental amulet: \+2 base max hit/);assert.match(after.notes.join(' '),/Fragment of burning fire consumed: \+2 base max hit/);
});
test('Maxed and a crowded owned neck collection retain elemental amulets beyond the raw-stat shortlist',()=>{
 for(const id of ['ice-giant','fire-giant','frost-dragon']){
  const p=c.maxedProfile(d);Object.assign(p.combat,c.elementalFragmentDefaults());
  const record=g.GUIDE.records[id],state={...g.defaultGuideState(),variantId:id,formId:record.defaultForm,approach:'magic-prayer'},form=g.guideForm(record,state),location=g.selectedLocation(record,form,state,p);
  if(id==='fire-giant'){const bank=c.emptyBank();for(const i of c.availableItems(p))bank.manual[i.id]=1;p.bank=bank;p.assumeAllGear=false;}
  const best=c.bestOwnedGear(p,record,form,state,location);assert.ok(best.supported,best.reason);assert.ok(c.isElementalAmulet(c.equipmentItem(best.loadout.neck)),id+' / '+c.equipmentItem(best.loadout.neck)?.name);
  const comparison=c.compareOwnedSlot(p,state,best,'neck'),rows=[...comparison.rows,...comparison.outclassed],elemental=rows.find(row=>row.id===item('Elemental amulet').id);assert.ok(elemental.dps>0);assert.ok(best.dps>=elemental.dps-1e-10,id);
  const occult=rows.find(row=>row.name==='Occult necklace');assert.ok(best.dps>occult.dps,id);
 }
});
test('normal characters default off and Maxed assumes all fragments; migration preserves explicit choices',()=>{
 const p=c.maxedProfile(d),custom=c.newCharacter(d,'Custom',false);for(const {key}of c.ELEMENTAL_FRAGMENTS){assert.equal(p.combat[key],true);assert.equal(custom.combat[key],false);assert.equal(c.defaultCombat()[key],false);}
 const legacy=structuredClone(p);for(const {key}of c.ELEMENTAL_FRAGMENTS)delete legacy.combat[key];legacy.combat.fragmentOfWater=false;const before=JSON.stringify(legacy);
 const restored=c.importProfiles(d,c.exportProfiles([legacy,custom],custom.id)),upgraded=c.withDefaultMaxedProfile(d,restored.profiles,custom.id);assert.equal(JSON.stringify(legacy),before);assert.equal(upgraded.activeId,custom.id);
 const maxed=upgraded.profiles.find(p=>p.id===c.MAXED_PROFILE_ID);assert.equal(maxed.combat.fragmentOfWater,false);assert.equal(maxed.combat.fragmentOfFire,true);assert.deepEqual(upgraded.profiles.find(p=>p.id===custom.id),custom);
 assert.equal(c.withDefaultMaxedProfile(d,upgraded.profiles,custom.id).profiles,upgraded.profiles);
});
test('fragment flags round-trip, reject malformed values and survive skill/bank imports without inferring consumption',()=>{
 const t=fixture();t.p.combat.fragmentOfFire=true;const restored=c.importProfiles(d,c.exportProfiles([t.p],t.p.id)).profiles[0];assert.deepEqual(restored.combat,t.p.combat);
 for(const {key}of c.ELEMENTAL_FRAGMENTS)for(const value of [null,0,1,'true',{}])assert.throws(()=>c.validateCombat({...t.p.combat,[key]:value}),/fragment unlock/);
 const imported=c.applyBankSnapshots(t.p,[],Object.fromEntries(['attack','strength','defence','ranged','magic','prayer','hitpoints'].map(key=>[key,99])),null,true);assert.equal(imported.combat.fragmentOfFire,true);assert.equal(imported.combat.fragmentOfWater,false);
 const legacy={...t.p.combat};for(const {key}of c.ELEMENTAL_FRAGMENTS)delete legacy[key];assert.equal(c.validateCombat(legacy).fragmentOfFire,undefined);
});
test('legacy Maxed gear-assumption migration also grants missing fragments without overwriting explicit false',()=>{
 const p=c.maxedProfile(d);delete p.assumeAllGear;for(const {key}of c.ELEMENTAL_FRAGMENTS)delete p.combat[key];p.combat.fragmentOfWater=false;
 const before=JSON.stringify(p),updated=c.withDefaultMaxedProfile(d,[p],p.id).profiles[0];assert.equal(JSON.stringify(p),before);assert.equal(updated.assumeAllGear,true);assert.equal(updated.combat.fragmentOfWater,false);
 for(const {key}of c.ELEMENTAL_FRAGMENTS.filter(f=>f.key!=='fragmentOfWater'))assert.equal(updated.combat[key],true);
});
test('fragment changes invalidate combat/method keys and update calculated hunt timing',()=>{
 c.clearCombatCache();const t=fixture('ice-giant');t.p.combat.style='magic';const aid=t.record.assignmentIds[0],m=c.configuredMethod(d,t.p,aid,t.record.id),key=c.methodPreviewKey(t.p,aid,m),identity=c.combatIdentity(t.p);
 const before=c.calculateMethodPreview(d,t.p,aid,t.record.id);assert.ok(before.calculated,before.combatNote);t.p.combat.fragmentOfFire=true;
 assert.notEqual(c.combatIdentity(t.p),identity);assert.notEqual(c.methodPreviewKey(t.p,aid,m),key);const after=c.calculateMethodPreview(d,t.p,aid,t.record.id);assert.ok(after.calculated.dps>before.calculated.dps);assert.ok(after.calculated.ttk<before.calculated.ttk);
});
function ui(file){const module={exports:{}};new Function('module','exports',buildSync({entryPoints:[file],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text)(module,module.exports);return module.exports;}
test('Settings and character setup expose four independent consumed-fragment confirmations',()=>{
 const {renderSettings,loadDisplay}=ui('src/ui/settings.ts'),{renderCharacterSetup}=ui('src/ui/character-setup.ts'),p=c.newCharacter(d,'Wizard');p.setup.step=2;
 for(const html of [renderSettings(p,loadDisplay(),'forest'),renderCharacterSetup(d,p,null)])for(const fragment of c.ELEMENTAL_FRAGMENTS){assert.ok(html.includes(fragment.name));assert.match(html,new RegExp('data-boolean-toggle="combat.'+fragment.key+'" aria-pressed="false"'));}
 p.combat.fragmentOfFire=true;assert.match(renderSettings(p,loadDisplay(),'forest'),/data-boolean-toggle="combat.fragmentOfFire" aria-pressed="true"/);
 const {renderElementalUnlocks}=ui('src/ui/elemental-unlocks.ts');assert.ok(renderElementalUnlocks(p,true,'deep water').includes('Fragment of deep water'));assert.ok(!renderElementalUnlocks(p,true,'deep water').includes('data-boolean-toggle="combat.fragmentOfFire"'));
});
