const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),policy=require('../data/strict-upgrade-policy.json'),audit=require('../data/strict-upgrade-audit.json');
const item=name=>{const i=c.itemForLabel(name);assert.ok(i,name);return i;};
function ui(file){const module={exports:{}};new Function('module','exports',buildSync({entryPoints:[file],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text)(module,module.exports);return module.exports;}
const row=(name,extras={})=>{const i=item(name);return {id:i.id,name:i.name,owned:true,selected:false,dps:4,aggregateDps:4,delta:0,prayer:i.bonuses.prayer,defence:0,defensive:i.defensive,reason:'',...extras};};

test('the complete former list is dispositioned by unique ID, with source drift forcing another review',()=>{
 const ids=new Set();for(const [id,name,version,slot,category]of policy.approved){assert.ok(!ids.has(id));ids.add(id);const i=c.ITEMS_BY_ID.get(id);assert.deepEqual([i.name,i.version,i.slot,i.category],[name,version,slot,category]);assert.ok(c.permanentStatGear(i),name);}
 for(const entry of policy.excluded){assert.ok(!ids.has(entry.id));ids.add(entry.id);assert.ok(entry.reason);assert.equal(c.permanentStatGear(c.ITEMS_BY_ID.get(entry.id)),false,entry.name);}
 assert.equal(ids.size,385);assert.equal(policy.approved.length,376);assert.equal(c.ITEMS.filter(c.permanentStatGear).length,376);
 for(const [file,expected]of Object.entries(policy.sourceHashes)){const actual=crypto.createHash('sha256').update(fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n')).digest('hex');assert.equal(actual,expected,'Re-review changed source: '+file);}
});
test('unknown IDs, altered capabilities and unreviewed variants cannot inherit stat-only status by name',()=>{
 const base=item('Rune platebody');for(const change of [{id:999999},{name:'Rune platebody (new effect)'},{version:'Charged'},{category:'Unreviewed'},{slot:'cape'}])assert.equal(c.permanentStatGear({...base,...change}),false,JSON.stringify(change));
 assert.equal(c.permanentStatGear({...base,id:999999,name:'Rune platebody',version:''}),false);
});
test('shortbows cannot hide longbows with longer reach, while true same-reach tier upgrades still work',()=>{
 for(const short of ['Shortbow','Oak shortbow','Willow shortbow','Maple shortbow','Yew shortbow'])for(const long of ['Longbow','Oak longbow','Willow longbow','Maple longbow','Yew longbow'])assert.equal(c.strictGearUpgrade(item(short),item(long)),false,short+' / '+long);
 assert.ok(c.strictGearUpgrade(item('Yew longbow'),item('Willow longbow')));assert.ok(c.strictGearUpgrade(item('Yew shortbow'),item('Willow shortbow')));
 const retained=c.withoutStrictUpgrades([item('Shortbow'),item('Longbow')]);assert.equal(retained.length,2);
});
test('utility and special-attack equipment is retained in both dominance directions',()=>{
 const glove=item('Barrows gloves');for(const name of ['Cooking gauntlets','Goldsmith gauntlets']){assert.equal(c.strictGearUpgrade(glove,item(name)),false);assert.equal(c.withoutStrictUpgrades([glove,item(name)]).length,2);}
 for(const name of ['Dramen staff','Magic shortbow','Magic longbow','Rune claws'])assert.equal(c.permanentStatGear(item(name)),false,name);
 const {bankRows,bankSuggestions}=ui('src/ui/bank-items.ts'),p=c.maxedProfile(c.catalogue);p.assumeAllGear=false;p.bank=c.emptyBank();
 for(const name of ['Cooking gauntlets','Goldsmith gauntlets','Barrows gloves','Shortbow','Longbow'])p.bank.manual[item(name).id]=1;
 const before=JSON.stringify(p.bank),names=bankRows(p).rows.map(r=>r.item.name);for(const name of ['Cooking gauntlets','Goldsmith gauntlets','Longbow'])assert.ok(names.includes(name),name);
 assert.ok(bankSuggestions(p,'Cooking gauntlets').length);assert.equal(JSON.stringify(p.bank),before);
});
test('passives, sets, protection, god gear, charges, consumables and teleports never enter the plain-stat list',()=>{
 for(const name of ['Elemental amulet','Amulet of air','Berserker necklace','Slayer helmet (i)','Void knight top','Shayzien body (5)','Crystal body','Mirror shield','Anti-dragon shield','Saradomin full helm','Amulet of eternal glory','Amulet of blood fury','Dragon dart','Dragon dagger','Magic shortbow (i)']){
  const i=item(name);assert.equal(c.permanentStatGear(i),false,name);
 }
});
test('missing or non-finite stats, unknown speed and weight cannot establish dominance',()=>{
 const better=item('Rune platebody'),worse=item('Adamant platebody');
 for(const group of ['bonuses','offensive','defensive'])for(const key of Object.keys(better[group]))for(const value of [undefined,NaN,Infinity]){
  const copy=structuredClone(better);copy[group][key]=value;assert.equal(c.strictGearUpgrade(copy,worse),false,group+'.'+key);
 }
 for(const value of [undefined,NaN,Infinity,-1,0,1.5])assert.equal(c.strictGearUpgrade({...item('Rune scimitar'),speed:value},item('Adamant scimitar')),false);
 for(const value of [undefined,NaN,Infinity])assert.equal(c.strictGearUpgrade({...better,weight:value},worse),false);
});
test('comparison hiding cannot use pending equipment, new protection warnings or invalid DPS as proof',()=>{
 const weak=row('Adamant platebody'),strong=row('Rune platebody');
 assert.equal(c.filterStrictUpgrades([weak,strong],false).outclassed.length,1);
 for(const extra of [{pendingEquipment:true},{requiresEquipmentOverride:true},{equipmentWarnings:['Missing protection']},{dps:NaN},{dps:-1},{aggregateDps:Infinity}])assert.equal(c.filterStrictUpgrades([weak,{...strong,...extra}],false).outclassed.length,0,JSON.stringify(extra));
 assert.equal(c.filterStrictUpgrades([{...weak,dps:NaN},strong],false).outclassed.length,0);
});
test('automatic search preserves explicit and encounter-required choices without mutating its candidates',()=>{
 const candidates=[item('Bronze platebody'),item('Adamant platebody'),item('Rune platebody')],before=JSON.stringify(candidates);
 assert.deepEqual(c.withoutStrictUpgrades(candidates).map(i=>i.name),['Rune platebody']);
 assert.deepEqual(c.withoutStrictUpgrades(candidates,i=>i.name==='Adamant platebody').map(i=>i.name),['Adamant platebody','Rune platebody']);assert.equal(JSON.stringify(candidates),before);
});
test('every recorded upgrade pair preserves range group, attack styles, ammunition and all stat dimensions',()=>{
 const reviews=new Map(policy.approved.map(r=>[r[0],r])),ammo=c.ITEMS.filter(i=>i.slot==='ammo');const ammoCache=new Map();
 const allowed=i=>{if(!ammoCache.has(i.id))ammoCache.set(i.id,new Set(ammo.filter(a=>c.isWeaponAmmunition(i,a)).map(a=>a.id)));return ammoCache.get(i.id);};
 for(const [left,right]of audit.pairs){const a=c.ITEMS_BY_ID.get(left),b=c.ITEMS_BY_ID.get(right);assert.ok(c.strictGearUpgrade(a,b));assert.equal(c.strictGearUpgrade(b,a),false);assert.ok(a.weight<=b.weight);
  for(const group of ['bonuses','offensive','defensive'])for(const key of Object.keys(b[group]))assert.ok(a[group][key]>=b[group][key]);
  if(a.slot==='weapon'){assert.equal(reviews.get(left)[5],reviews.get(right)[5]);assert.equal(a.category,b.category);assert.ok(a.speed<=b.speed);assert.deepEqual(c.combatStyles(a.id),c.combatStyles(b.id));if(['Bow','Crossbow'].includes(a.category))for(const id of allowed(b))assert.ok(allowed(a).has(id));}
 }
});
test('exhaustive audit reproduces the committed relation and actual DPS checks without regressions',()=>{
 const output=path.resolve('.desktop-build/strict-upgrade-audit-test.json'),run=cp.spawnSync(process.execPath,['tools/audit_strict_upgrades.mjs',output],{encoding:'utf8',windowsHide:true,timeout:30000});assert.equal(run.status,0,run.stderr||run.stdout);
 const report=JSON.parse(fs.readFileSync(output,'utf8'));assert.deepEqual(report,audit);assert.deepEqual(report.failures,[]);assert.equal(report.pairCount,2484);assert.equal(report.damageComparisons,22662);assert.equal(report.actualCalculations,3318);
});
