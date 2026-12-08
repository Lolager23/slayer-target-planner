const test=require('node:test'),assert=require('node:assert/strict');
const c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs'),d=c.catalogue;
const item=name=>{const found=c.itemForLabel(name);assert.ok(found,name);return found;};
const seeking=c.ITEMS.filter(i=>i.name.startsWith('Seeking '));
const rapid={name:'Rapid',type:'ranged',stance:'Rapid'};
function fixture(names){
 const p=c.maxedProfile(d);p.assumeAllGear=false;p.combat={...c.defaultCombat(),ammunitionMinimums:Object.fromEntries(Object.keys(c.AMMUNITION_FAMILIES).map(f=>[f,'all'])),enabled:true,allowUnknownRequirements:false};p.bank=c.emptyBank();
 for(const name of names)p.bank.manual[item(name).id]=100;
 const record=g.GUIDE.records.hellhound,state={...g.defaultGuideState(),variantId:record.id,formId:record.defaultForm,approach:'ranged-tank'},form=g.guideForm(record,state);
 return {p,record,state,form,calculate:(weapon,ammo)=>c.calculateCombat(p,record,form,{weapon:item(weapon).id,ammo:item(ammo).id},rapid,null,false,false,false)};
}
test('all nine seeking arrow equip thresholds work without unknown requirements or crafting unlocks',()=>{
 assert.equal(seeking.length,9);
 const levels={bronze:1,iron:1,steel:5,mithril:20,adamant:30,rune:40,broad:50,amethyst:50,dragon:60};
 for(const arrow of seeking){
  const {p}=fixture([]),tier=arrow.name.split(' ')[1],requirements={ranged:levels[tier],...(tier==='broad'?{slayer:55}:{})};
  p.quests={};p.questImport=undefined;p.levels.fletching=1;Object.assign(p.levels,requirements);
  assert.deepEqual(c.itemRequirements(arrow),requirements,arrow.name);assert.ok(c.canEquip(arrow,p),arrow.name);
  for(const [skill,level]of Object.entries(requirements)){
   p.levels[skill]=level-1;assert.equal(c.canEquip(arrow,p),false,arrow.name+' below '+skill);
   p.levels[skill]=null;assert.equal(c.canEquip(arrow,p),false,arrow.name+' unknown '+skill);p.levels[skill]=level;
  }
 }
});
test('bow candidates retain amethyst and every compatible seeking tier beyond the former eight-item cap',()=>{
 const p=c.maxedProfile(d),available=c.availableItems(p).filter(i=>c.canEquip(i,p));
 for(const name of ['Dark bow','Twisted bow','Scorching bow']){
  const ammo=c.rangedAmmoCandidates(available,item(name));assert.ok(ammo.some(i=>i.id===item('Amethyst arrow').id),name);
  for(const arrow of seeking)assert.ok(ammo.some(i=>i.id===arrow.id),name+' / '+arrow.name);
  for(const tier of ['Amethyst','Dragon'])assert.equal(ammo.filter(i=>new RegExp('^'+tier+'(?: fire)? arrow$').test(i.name)).length,1,name+' duplicate '+tier);
 }
 const magic=c.rangedAmmoCandidates(available,item('Magic shortbow (i)'));
 assert.ok(magic.some(i=>i.id===item('Seeking amethyst arrow').id));assert.ok(!magic.some(i=>i.id===item('Seeking dragon arrow').id));
});
test('equivalent arrows keep a real owned ID and encounter-specific broad ammunition stays eligible',()=>{
 const poisoned=c.ITEMS.find(i=>i.name==='Amethyst arrow'&&i.version==='Poison++'),plain=item('Amethyst arrow'),fire=c.ITEMS.find(i=>i.name==='Amethyst fire arrow');
 assert.deepEqual(c.rangedAmmoCandidates([poisoned],item('Dark bow')).map(i=>i.id),[poisoned.id]);
 assert.deepEqual(c.rangedAmmoCandidates([poisoned,fire,plain],item('Dark bow')).map(i=>i.id),[plain.id]);
 const ammo=c.rangedAmmoCandidates([plain,item('Seeking amethyst arrow'),item('Broad arrows'),item('Seeking broad arrows')],item('Magic shortbow (i)'),i=>/^(?:Seeking )?Broad arrows$/i.test(i.name));
 assert.deepEqual(ammo.map(i=>i.name).sort(),['Broad arrows','Seeking broad arrows']);
});
test('owned weapon comparisons include calculated amethyst and all nine seeking-arrow pairings',()=>{
 const t=fixture(['Dark bow','Amethyst arrow',...seeking.map(i=>i.name)]),result=t.calculate('Dark bow','Amethyst arrow');assert.ok(result.supported,result.reason);
 result.family='ranged';const comparison=c.compareOwnedSlot(t.p,t.state,result,'weapon'),rows=[...comparison.rows,...comparison.outclassed];
 for(const ammo of [item('Amethyst arrow'),...seeking]){
  const row=rows.find(r=>r.id===item('Dark bow').id&&r.ammoId===ammo.id);assert.ok(row,ammo.name);assert.ok(row.dps>0,ammo.name+' / '+row.reason);
 }
 assert.equal(rows.filter(r=>r.selected).length,1);
});
test('seeking accuracy and successful minimum hit are included while inaccurate attacks still miss',()=>{
 const t=fixture(['Shortbow','Bronze arrow','Seeking bronze arrow']);t.p.levels.ranged=1;
 const normal=t.calculate('Shortbow','Bronze arrow'),seek=t.calculate('Shortbow','Seeking bronze arrow');assert.ok(normal.supported,normal.reason);assert.ok(seek.supported,seek.reason);
 assert.ok(seek.hitChance>normal.hitChance);assert.ok(seek.hitChance<1);
 assert.ok(Math.abs(seek.dps-seek.hitChance*3/seek.attackSeconds)<1e-10,JSON.stringify(seek));
 assert.ok(Math.abs(normal.dps-normal.hitChance/normal.attackSeconds)<1e-10,JSON.stringify(normal));
});
test('automatic owned-gear search can choose seeking amethyst arrows',()=>{
 const t=fixture(['Magic shortbow (i)','Amethyst arrow','Seeking amethyst arrow']);
 const result=c.bestOwnedGear(t.p,t.record,t.form,t.state,g.selectedLocation(t.record,t.form,t.state,t.p));
 assert.ok(result.supported,result.reason);assert.equal(result.loadout.ammo,item('Seeking amethyst arrow').id);
 assert.ok(result.dps>t.calculate('Magic shortbow (i)','Amethyst arrow').dps);
});

test('a shown poison-arrow choice survives comparison deduplication without changing bank quantities',()=>{
 const t=fixture(['Dark bow','Amethyst arrow']),poisoned=c.ITEMS.find(i=>i.name==='Amethyst arrow'&&i.version==='Poison++');
 t.p.bank.manual[poisoned.id]=25;const before=c.clone(t.p.bank);
 const result=c.calculateCombat(t.p,t.record,t.form,{weapon:item('Dark bow').id,ammo:poisoned.id},rapid,null,false,false,false);result.family='ranged';
 const comparison=c.compareOwnedSlot(t.p,t.state,result,'weapon'),selected=[...comparison.rows,...comparison.outclassed].filter(r=>r.selected);
 assert.equal(selected.length,1);assert.equal(selected[0].ammoId,poisoned.id);assert.equal(selected[0].dps,result.dps);assert.deepEqual(t.p.bank,before);
});
