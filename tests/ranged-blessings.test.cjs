const test=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs'),d=c.catalogue;
const item=name=>{const i=c.itemForLabel(name);assert.ok(i,name);return i;};
const blessingNames=['Holy blessing','Unholy blessing','Ancient blessing','War blessing','Peaceful blessing','Honourable blessing',"Rada's blessing 2","Rada's blessing 3","Rada's blessing 4"];
function scenario(names,weapon){
 const p=c.maxedProfile(d);p.assumeAllGear=false;p.combat={...c.defaultCombat(),ammunitionMinimums:Object.fromEntries(Object.keys(c.AMMUNITION_FAMILIES).map(f=>[f,'all'])),enabled:true};p.bank=c.emptyBank();
 for(const name of names)p.bank.manual[item(name).id]=1;
 p.gearOverrides={hellhound:{ranged:{weapon:item(weapon).id}}};
 const record=g.GUIDE.records.hellhound,state={...g.defaultGuideState(),variantId:record.id,formId:record.defaultForm,approach:'ranged-prayer'},form=g.guideForm(record,state),location=g.selectedLocation(record,form,state,p);
 return {p,record,state,form,location,best:()=>c.bestOwnedGear(p,record,form,state,location)};
}
const rows=comparison=>[...comparison.rows,...comparison.outclassed||[]];

test('blessings never become weapon ammunition for bows, crossbows, thrown weapons or blowpipes',()=>{
 const blessings=blessingNames.map(item);
 for(const name of ['Bow of faerdhinen','Crystal bow','Dragon dart','Rune crossbow','Magic shortbow (i)','Toxic blowpipe']){
  const weapon=item(name);assert.deepEqual(c.rangedAmmoCandidates(blessings,weapon),[],name);
  for(const blessing of blessings)assert.equal(c.isWeaponAmmunition(weapon,blessing),false,name+' / '+blessing.name);
 }
});

test('ammo-free gear selects the best prayer blessing separately and its DPS is unchanged',()=>{
 const t=scenario(['Bow of faerdhinen',...blessingNames],'Bow of faerdhinen'),before=c.clone(t.p),r=t.best();
 assert.equal(r.supported,true);assert.equal(r.loadout.ammo,item("Rada's blessing 4").id);
 assert.deepEqual(c.rangedAmmoSlotCandidates(blessingNames.map(item),item('Bow of faerdhinen')).map(i=>i.id),[item("Rada's blessing 4").id]);
 const unblessed={...r.loadout};delete unblessed.ammo;
 const plain=c.calculateCombat(t.p,t.record,t.form,unblessed,r.style,r.spell,t.state.onTask,false,false);
 assert.equal(plain.dps,r.dps);assert.equal(plain.maxHit,r.maxHit);assert.equal(plain.hitChance,r.hitChance);assert.deepEqual(t.p,before);
});

test('a blessing already equipped is retained as the selected setup without a named weapon pairing',()=>{
 const t=scenario(['Bow of faerdhinen','Crystal bow','Dragon dart',...blessingNames],'Bow of faerdhinen'),r=t.best();
 for(const rebuildWeapons of [false,true]){
  const comparison=c.compareOwnedSlot(t.p,t.state,r,'weapon',{rebuildWeapons}),available=rows(comparison);
  for(const name of ['Bow of faerdhinen','Crystal bow','Dragon dart']){
   const matches=available.filter(row=>row.id===item(name).id);assert.equal(matches.length,1,name);assert.equal(matches[0].ammoId,undefined,name);
  }
  const selected=available.filter(row=>row.selected);assert.equal(selected.length,1);assert.equal(selected[0].id,r.loadout.weapon);assert.equal(selected[0].dps,r.dps);assert.equal(selected[0].delta,0);
  const chosen=available.find(row=>row.id===item('Crystal bow').id),p=c.clone(t.p);
  c.selectCreatureGear(d,p,t.state,r,{family:'ranged',slot:'weapon',id:chosen.id,ammoId:chosen.ammoId});
  const equipped=c.bestOwnedGear(p,t.record,t.form,t.state,t.location);assert.equal(equipped.supported,true);assert.equal(equipped.loadout.weapon,chosen.id);assert.equal(equipped.loadout.ammo,item("Rada's blessing 4").id);
  if(rebuildWeapons)assert.equal(chosen.dps,equipped.dps);
 }
});

test('weapon comparisons do not reintroduce a legacy or example blessing as selected ammunition',()=>{
 const t=scenario(['Crystal bow',...blessingNames],'Crystal bow'),r=t.best();r.loadout.ammo=item('Holy blessing').id;
 for(const source of ['bank','example']){
  const found=rows(c.compareOwnedSlot(t.p,t.state,{...r,source},'weapon')).filter(row=>row.id===r.loadout.weapon);
  assert.equal(found.length,1);assert.equal(found[0].ammoId,undefined);assert.equal(found[0].selected,true);
 }
});

test('real bolts and darts retain their pairings and blessings do not replace missing required ammunition',()=>{
 const t=scenario(['Rune crossbow','Runite bolts','Ruby bolts (e)','Diamond bolts (e)','Toxic blowpipe','Dragon dart',...blessingNames],'Rune crossbow'),r=t.best();
 const comparison=rows(c.compareOwnedSlot(t.p,t.state,r,'weapon',{rebuildWeapons:true}));
 const bolts=comparison.filter(row=>row.id===item('Rune crossbow').id);
 assert.deepEqual(new Set(bolts.map(row=>row.ammoId)),new Set(['Runite bolts','Ruby bolts (e)','Diamond bolts (e)'].map(n=>item(n).id)));
 for(const row of bolts)assert.ok(row.dps>0,row.reason);
 const pipe=comparison.filter(row=>row.id===item('Toxic blowpipe').id);assert.equal(pipe.length,1);assert.equal(pipe[0].ammoId,item('Dragon dart').id);assert.ok(pipe[0].dps>0);
 const missing=scenario(['Rune crossbow',...blessingNames],'Rune crossbow');assert.equal(missing.best().supported,false);assert.deepEqual(c.rangedAmmoSlotCandidates(blessingNames.map(item),item('Rune crossbow')),[]);
});

test('blessings remain available in the ammo-slot inspector for their prayer utility',()=>{
 const t=scenario(['Bow of faerdhinen',...blessingNames],'Bow of faerdhinen'),r=t.best();
 const available=rows(c.compareOwnedSlot(t.p,t.state,r,'ammo'));
 assert.ok(available.some(row=>row.id===item("Rada's blessing 4").id&&row.selected));
 assert.ok(available.some(row=>row.id===item('Holy blessing').id&&row.dps===r.dps&&row.prayer===1));
 const m={exports:{}},source=buildSync({entryPoints:['src/ui/gear-inspector.ts'],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text;
 new Function('module','exports',source)(m,m.exports);
 const html=m.exports.renderGearComparison(c.compareOwnedSlot(t.p,t.state,r,'weapon'),true);
 assert.doesNotMatch(html,/with [^<]*(?:Holy blessing|Rada)|with <a[^>]*>[^<]*blessing/i);
});
