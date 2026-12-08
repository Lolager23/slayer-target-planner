const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs'),d=c.catalogue;
const item=name=>{const found=c.itemForLabel(name);assert.ok(found,name);return found;};
const all=()=>Object.fromEntries(Object.keys(c.AMMUNITION_FAMILIES).map(f=>[f,'all']));
function fixture(names=[]){
 const p=c.maxedProfile(d);p.assumeAllGear=false;p.combat={...c.defaultCombat(),enabled:true};p.bank=c.emptyBank();
 for(const name of names)p.bank.manual[item(name).id]=100;
 const record=g.GUIDE.records.hellhound,state={...g.defaultGuideState(),variantId:record.id,formId:record.defaultForm,approach:'ranged-tank'},form=g.guideForm(record,state),location=g.selectedLocation(record,form,state,p);
 const best=(family='ranged')=>c.bestOwnedGear(p,record,form,{...state,approach:family+'-tank'},location);
 const calc=(weapon,ammo)=>c.calculateCombat(p,record,form,{weapon:item(weapon).id,...(ammo?{ammo:item(ammo).id}:{})},{name:'Rapid',type:'ranged',stance:'Rapid'},null,true,false,false);
 return {p,record,state,form,location,best,calc};
}
test('automatic metal floors use every reviewed bracket boundary; unknown defaults to all',()=>{
 const {p}=fixture();
 for(const [min,max,tier]of c.AUTOMATIC_AMMUNITION_BRACKETS)for(const level of [min,max]){
  p.levels.combat=level;for(const family of ['arrows','bolts','darts','knives','thrownaxes','javelins'])assert.equal(c.effectiveAmmunitionMinimum(p,family),tier,family+' '+level);
 }
 p.levels.combat=null;p.levels.attack=null;assert.equal(c.effectiveAmmunitionMinimum(p,'arrows'),'all');
 p.levels.attack=99;assert.equal(c.effectiveAmmunitionMinimum(p,'arrows'),'rune');
});
test('manual floors are independent, permit intentional lower tiers and round-trip through character exports',()=>{
 const {p}=fixture();p.combat.ammunitionMinimums={arrows:'all',bolts:'dragon',darts:'adamant'};
 assert.equal(c.effectiveAmmunitionMinimum(p,'arrows'),'all');assert.equal(c.effectiveAmmunitionMinimum(p,'bolts'),'dragon');assert.equal(c.effectiveAmmunitionMinimum(p,'knives'),'rune');
 const restored=c.importProfiles(d,c.exportProfiles([p],p.id)).profiles[0];assert.deepEqual(restored.combat,p.combat);
 p.levels.combat=3;assert.equal(c.effectiveAmmunitionMinimum(p,'darts'),'adamant');assert.equal(c.effectiveAmmunitionMinimum(p,'knives'),'all');
});
test('old characters migrate without a required new field; malformed policies are rejected',()=>{
 const {p}=fixture();assert.equal(c.validateCombat(p.combat).ammunitionMinimums,undefined);
 for(const value of [null,[],false,{'bogus':'rune'},{arrows:'coal'},{bolts:5},JSON.parse('{"__proto__":"rune"}'),{constructor:'rune'}])assert.throws(()=>c.validateCombat({...p.combat,ammunitionMinimums:value}),/ammunition/i);
 const valid=all();assert.deepEqual(c.validateCombat({...p.combat,ammunitionMinimums:valid}).ammunitionMinimums,valid);
});
test('seeking, poison and fire arrows and gem bolts respect underlying material',()=>{
 const {p}=fixture();
 for(const name of ['Seeking adamant arrow','Adamant fire arrow','Ruby bolts (e)','Diamond bolts (e)','Jade bolts','Sapphire bolts (e)','Barbed bolts'])assert.equal(c.meetsAmmunitionMinimum(p,item(name)),false,name);
 for(const name of ['Seeking rune arrow','Amethyst arrow','Dragon arrow','Runite bolts','Dragonstone bolts (e)','Onyx bolts (e)','Ruby dragon bolts (e)'])assert.equal(c.meetsAmmunitionMinimum(p,item(name)),true,name);
 for(const i of c.ITEMS.filter(i=>i.name==='Adamant arrow'))assert.equal(c.meetsAmmunitionMinimum(p,i),false,i.version);
});
test('every common ammunition family excludes lower material and keeps its Rune tier',()=>{
 const {p}=fixture();
 for(const [family,lower,rune]of [['arrows','Adamant arrow','Rune arrow'],['bolts','Adamant bolts','Runite bolts'],['darts','Adamant dart','Rune dart'],['knives','Adamant knife','Rune knife'],['thrownaxes','Adamant thrownaxe','Rune thrownaxe'],['javelins','Adamant javelin','Rune javelin']]){
  assert.equal(c.ammunitionTier(item(lower)).family,family);assert.equal(c.meetsAmmunitionMinimum(p,item(lower)),false,lower);assert.equal(c.meetsAmmunitionMinimum(p,item(rune)),true,rune);
 }
});
test('special progressions have independent equal brackets and single-tier ammo stays eligible',()=>{
 const {p}=fixture();p.levels.combat=3;assert.ok(c.meetsAmmunitionMinimum(p,item('Chinchompa')));
 p.levels.combat=44;assert.equal(c.meetsAmmunitionMinimum(p,item('Chinchompa')),false);assert.ok(c.meetsAmmunitionMinimum(p,item('Red chinchompa')));
 p.levels.combat=86;assert.equal(c.meetsAmmunitionMinimum(p,item('Red chinchompa')),false);assert.ok(c.meetsAmmunitionMinimum(p,item('Black chinchompa')));
 for(const [low,high]of [['Broad bolts','Amethyst broad bolts'],['Sunlight antler bolts','Moonlight antler bolts'],['Kebbit bolts','Long kebbit bolts']]){
  p.levels.combat=64;assert.ok(c.meetsAmmunitionMinimum(p,item(low)));p.levels.combat=65;assert.equal(c.meetsAmmunitionMinimum(p,item(low)),false);assert.ok(c.meetsAmmunitionMinimum(p,item(high)));
 }
 for(const name of ['Broad arrows','Seeking broad arrows','Atlatl dart','Bolt rack','Bone bolts',"Rada's blessing 4"])assert.ok(c.meetsAmmunitionMinimum(p,item(name)),name);
});
test('importing new levels updates automatic defaults and preserves manual minimums and bank edits',()=>{
 const {p}=fixture(['Rune dart']);p.levels.combat=3;p.combat.ammunitionMinimums={arrows:'steel'};const bank=structuredClone(p.bank);
 const levels=Object.fromEntries(['attack','strength','defence','hitpoints','ranged','magic','prayer'].map(s=>[s,99]));
 const imported=c.applyBankSnapshots(p,[],levels,null,true);assert.equal(imported.levels.combat,126);assert.equal(c.effectiveAmmunitionMinimum(imported,'arrows'),'steel');assert.equal(c.effectiveAmmunitionMinimum(imported,'darts'),'rune');assert.deepEqual(imported.bank,bank);
});
test('owned searches remove low darts from thrown weapons and blowpipe loads without deleting bank facts',()=>{
 const t=fixture(['Toxic blowpipe','Adamant dart','Rune dart','Dragon dart']),bank=structuredClone(t.p.bank);
 t.p.combat.ammunitionMinimums={darts:'dragon'};const result=t.best();assert.ok(result.supported,result.reason);assert.equal(result.loadout.ammo,item('Dragon dart').id);
 const rows=c.compareOwnedSlot(t.p,t.state,result,'weapon').rows;assert.ok(rows.every(r=>r.id!==item('Adamant dart').id&&r.id!==item('Rune dart').id));assert.deepEqual(t.p.bank,bank);
 const ammo=c.compareOwnedSlot(t.p,t.state,result,'ammo');assert.ok([...ammo.rows,...ammo.outclassed].every(r=>r.id===item('Dragon dart').id));
});
test('direct DPS rejects low ammunition and throwables, including bypass attempts through gear selection',()=>{
 const t=fixture(['Dark bow','Adamant arrow','Rune arrow','Adamant knife','Rune knife']);
 for(const [weapon,ammo]of [['Dark bow','Adamant arrow'],['Adamant knife',undefined]]){const r=t.calc(weapon,ammo);assert.equal(r.supported,false);assert.equal(r.ammunitionMinimum,true);assert.match(r.reason,/Minimum ammunition/);}
 const result=t.best();assert.ok(result.supported,result.reason);
 assert.throws(()=>c.selectCreatureGear(d,t.p,t.state,result,{family:'ranged',slot:'weapon',id:item('Adamant knife').id}),/cannot be used/);
 assert.throws(()=>c.selectCreatureGear(d,t.p,t.state,result,{family:'ranged',slot:'ammo',id:item('Adamant arrow').id}),/cannot be used/);
});
test('saved ammo below a raised minimum is retained visibly but cannot reuse stale DPS',()=>{
 const t=fixture(['Dark bow','Adamant arrow','Rune arrow']);t.p.combat.ammunitionMinimums={arrows:'all'};
 t.p.gearOverrides={[t.record.id]:{ranged:{weapon:item('Dark bow').id,ammo:item('Adamant arrow').id}}};const old=t.best();assert.ok(old.supported,old.reason);
 t.p.combat.ammunitionMinimums.arrows='rune';const invalid=t.best();assert.equal(invalid.supported,false);assert.equal(invalid.ammunitionMinimum,true);assert.match(invalid.reason,/Adamant arrow.*rune minimum/);
 const rows=c.compareOwnedSlot(t.p,t.state,old,'weapon').rows,shown=rows.find(row=>row.selected);assert.ok(shown);assert.equal(shown.dps,null);assert.match(shown.reason,/below the rune minimum/);
 c.selectCreatureGear(d,t.p,t.state,invalid,{family:'ranged',slot:'ammo',id:item('Rune arrow').id});assert.ok(t.best().supported);assert.equal(t.best().loadout.ammo,item('Rune arrow').id);
 c.resetCreatureGear(t.p,t.record.id,'ranged');const reset=t.best();assert.ok(reset.supported,reset.reason);assert.equal(reset.loadout.ammo,item('Rune arrow').id);
});
test('salamander tar minimums apply in every style and are the only ammo policy affecting melee/magic keys',()=>{
 const t=fixture(['Black salamander','Harralander tar']);
 for(const style of c.combatStyles(item('Black salamander').id).filter(s=>s.stance!=='Manual Cast')){
  const r=c.calculateCombat(t.p,t.record,t.form,{weapon:item('Black salamander').id,ammo:item('Harralander tar').id},style,null,false,false,false);
  assert.equal(r.supported,false);assert.equal(r.ammunitionMinimum,true,JSON.stringify(r));assert.match(r.reason,/harralander tar/i);
 }
 const key=c.ammunitionMinimumKey(t.p,'magic');t.p.combat.ammunitionMinimums={arrows:'all'};assert.equal(c.ammunitionMinimumKey(t.p,'magic'),key);
 t.p.combat.ammunitionMinimums.tar='all';assert.notEqual(c.ammunitionMinimumKey(t.p,'magic'),key);
});
test('no allowed ammo gives an actionable failure instead of silently falling back to a weaker tier',()=>{
 const t=fixture(['Magic shortbow (i)','Adamant arrow']);const result=t.best();assert.equal(result.supported,false);assert.equal(result.ammunitionMinimum,true);assert.match(result.reason,/Settings/);
 t.p.combat.ammunitionMinimums={arrows:'all'};assert.ok(t.best().supported);
 // A minimum does not waive equipment requirements or bow compatibility.
 t.p.levels.ranged=1;t.p.combat.ammunitionMinimums.arrows='dragon';assert.equal(t.best().supported,false);
});
test('ranged changes reuse melee/magic cache entries, and equal effective minimums reuse ranged entries',()=>{
 c.clearCombatCache();const t=fixture(['Abyssal whip','Trident of the seas','Dark bow','Rune arrow','Dragon arrow']);let searches=0;c.observeCombatCache(()=>searches++);
 try{
  const melee=t.best('melee'),magic=t.best('magic');t.best();assert.equal(searches,3);const identity=c.combatIdentity(t.p),base=c.combatCacheIdentity(t.p);
  t.p.combat.ammunitionMinimums={arrows:'rune'};assert.equal(c.combatIdentity(t.p),identity);t.best();assert.equal(searches,3);
  t.p.combat.ammunitionMinimums.arrows='dragon';assert.notEqual(c.combatIdentity(t.p),identity);assert.equal(c.combatCacheIdentity(t.p),base);
  assert.deepEqual(t.best('melee'),melee);assert.deepEqual(t.best('magic'),magic);assert.equal(searches,3);t.best();assert.equal(searches,4);
  const freshProfile=structuredClone(t.p);c.clearCombatCache();assert.ok(c.bestOwnedGear(freshProfile,t.record,t.form,t.state,t.location).supported);
 }finally{c.observeCombatCache(undefined);c.clearCombatCache();}
});
test('settings expose character-specific selectors, effective automatic tiers and the bolt policy',()=>{
 const source=buildSync({entryPoints:['src/ui/ammunition-settings.ts'],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text,box={module:{exports:{}},exports:{}};box.exports=box.module.exports;vm.runInNewContext(source,box);
 const {p}=fixture(),html=box.module.exports.renderAmmunitionSettings(p);
 for(const family of Object.keys(c.AMMUNITION_FAMILIES))assert.ok(html.includes('data-setting="combat.ammunitionMinimums.'+family+'"'));
 assert.ok(html.includes('Automatic · Rune'));assert.ok(html.includes('Rune minimum excludes adamant ruby and diamond bolts'));assert.ok(html.includes('id="settings-ammunition"'));
});
