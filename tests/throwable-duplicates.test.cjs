const test=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs'),d=c.catalogue;
const versions=name=>c.ITEMS.filter(item=>item.name===name),variant=(name,version)=>{const item=versions(name).find(item=>item.version===version);assert.ok(item,name+' / '+version);return item;};
function fixture(items,selected){
 const p=c.maxedProfile(d);p.assumeAllGear=false;p.bank=c.emptyBank();p.combat={...c.defaultCombat(),enabled:true};
 for(const item of items)p.bank.manual[item.id]=1;
 if(selected)p.gearOverrides={hellhound:{ranged:{weapon:selected.id}}};
 const record=g.GUIDE.records.hellhound,state={...g.defaultGuideState(),variantId:record.id,formId:record.defaultForm,approach:'ranged-prayer'},form=g.guideForm(record,state),location=g.selectedLocation(record,form,state,p);
 const best=()=>c.bestOwnedGear(p,record,form,state,location);return {p,record,state,form,location,best};
}
const rows=comparison=>[...comparison.rows,...comparison.outclassed||[]];

test('all ordinary poison dart and knife variants share one candidate per tier',()=>{
 const thrown=c.ITEMS.filter(item=>item.category==='Thrown'&&/ (?:dart|knife)$/.test(item.name)&&/^(?:unpoisoned|poison\+{0,2})?$/i.test(item.version));
 const names=[...new Set(thrown.map(item=>item.name))],retained=c.rangedWeaponCandidates(thrown);
 assert.ok(names.length>10);assert.equal(retained.length,names.length);
 for(const name of names){const found=retained.filter(item=>item.name===name);assert.equal(found.length,1,name);assert.match(found[0].version,/^(Unpoisoned)?$/i,name);}
});

test('poison-only ownership uses an actual owned variant without inventing unpoisoned gear',()=>{
 const owned=[variant('Dragon knife','Poison'),variant('Dragon knife','Poison++')],t=fixture(owned),before=c.clone(t.p.bank);
 const retained=c.rangedWeaponCandidates(c.availableItems(t.p));assert.deepEqual(retained.map(item=>item.id),[variant('Dragon knife','Poison++').id]);
 const result=t.best();assert.equal(result.supported,true,result.reason);assert.equal(result.loadout.weapon,retained[0].id);
 const comparison=rows(c.compareOwnedSlot(t.p,t.state,result,'weapon',{rebuildWeapons:true}));assert.equal(comparison.length,1);assert.equal(comparison[0].name,'Dragon knife(p++)');assert.equal(comparison[0].owned,true);assert.deepEqual(t.p.bank,before);
});

test('an explicit poison choice survives screening and does not add a duplicate selected row',()=>{
 for(const name of ['Dragon dart','Dragon knife'])for(const poison of ['Poison','Poison+','Poison++']){
  const selected=variant(name,poison),t=fixture(versions(name),selected),result=t.best();assert.equal(result.supported,true,result.reason);assert.equal(result.loadout.weapon,selected.id);
  assert.equal(c.rangedWeaponCandidates(versions(name),()=>true,selected.id)[0].id,selected.id);
  for(const rebuildWeapons of [false,true]){
   const found=rows(c.compareOwnedSlot(t.p,t.state,result,'weapon',{rebuildWeapons}));assert.equal(found.length,1);assert.equal(found[0].id,selected.id);assert.equal(found[0].selected,true);assert.equal(found[0].delta,0);assert.equal(found[0].dps,result.dps);assert.equal(found[0].name,c.equipmentDisplayName(selected));
  }
 }
});

test('Maxed all-gear comparisons contain one Dragon dart and one Dragon knife row',()=>{
 const t=fixture([],variant('Dragon dart','Unpoisoned'));t.p.assumeAllGear=true;const before=c.clone(t.p);
 const rapid=c.combatStyles(11230).find(style=>style.stance==='Rapid'),result=c.calculateCombat(t.p,t.record,t.form,{weapon:11230},rapid,null,true,false);
 const comparison=c.compareOwnedSlot(t.p,t.state,result,'weapon');
 for(const name of ['Dragon dart','Dragon knife'])assert.equal(rows(comparison).filter(row=>versions(name).some(item=>item.id===row.id)).length,1,name);
 assert.match(comparison.notes,/poison damage is not included/);assert.deepEqual(t.p,before);
});

test('different tiers, attack stats, speeds and weights are not collapsed as poison equivalents',()=>{
 const normal=variant('Dragon dart','Unpoisoned'),poison=variant('Dragon dart','Poison++');
 for(const difference of [{speed:4},{weight:1},{offensive:{...poison.offensive,ranged:99}},{bonuses:{...poison.bonuses,ranged_str:99}},{defensive:{...poison.defensive,magic:99}}]){
  const different={...poison,...difference,id:900000};assert.equal(c.rangedWeaponCandidates([normal,different]).length,2,JSON.stringify(difference));
 }
 assert.equal(c.rangedWeaponCandidates([normal,variant('Rune dart','Unpoisoned'),variant('Dragon knife','Unpoisoned')]).length,3);
 const unusable=variant('Dragon dart','Poison++'),usable=variant('Dragon dart','Poison');assert.equal(c.rangedWeaponCandidates([unusable,usable],item=>item.id===usable.id)[0].id,usable.id);
});

test('poison variants do not crowd out blowpipe darts or replace compatible bolts',()=>{
 const pipe=c.itemForLabel('Toxic blowpipe'),crossbow=c.itemForLabel('Rune crossbow'),bolts=c.itemForLabel('Runite bolts'),t=fixture([...versions('Dragon dart'),...versions('Dragon knife'),pipe,crossbow,bolts]);
 assert.deepEqual(c.rangedAmmoCandidates(c.availableItems(t.p),pipe).map(item=>item.id),[variant('Dragon dart','Unpoisoned').id]);
 assert.deepEqual(c.rangedAmmoCandidates(c.availableItems(t.p),crossbow).map(item=>item.id),[bolts.id]);
 assert.deepEqual(c.rangedAmmoCandidates(versions('Dragon dart').filter(item=>item.version!=='Unpoisoned'),pipe),[]);
});

test('a retained poisoned item has an explicit suffix in linked gear text',()=>{
 const m={exports:{}},code=buildSync({entryPoints:['src/ui/owned-items.ts'],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text;new Function('module','exports',code)(m,m.exports);
 for(const [version,suffix] of [['Unpoisoned',''],['Poison','(p)'],['Poison+','(p+)'],['Poison++','(p++)']]){
  const item=variant('Dragon dart',version),label='Dragon dart'+suffix;assert.equal(c.equipmentDisplayName(item),label);const html=m.exports.ownedItemLink(item);assert.ok(html.includes('<span>'+label+'</span></a>'));assert.match(html,/href="https:\/\/oldschool.runescape.wiki\/w\/Dragon_dart"/);
 }
});
