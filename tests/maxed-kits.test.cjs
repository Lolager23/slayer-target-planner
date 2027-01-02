const test=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs'),d=c.catalogue;
const {identity,kits}=require('../data/maxed-kits.json');
const define={MAXED_KITS:JSON.stringify({identity,kits}),MAXED_KIT_CONTEXT:JSON.stringify(identity),LOCATION_REVIEW_DETAILS:'false'};
function compiled(contents){
 const source=buildSync({stdin:{contents,resolveDir:process.cwd()},platform:'node',format:'cjs',bundle:true,write:false,target:'node20',define}).outputFiles[0].text;
 const m={exports:{}};new Function('module','exports','require',source)(m,m.exports,require);return m.exports;
}
const {maxedKit,directMaxedPlan,calculateGuideCombat}=compiled(`
 export {maxedKit} from './src/combat/maxed-kits';
 export {directMaxedPlan} from './src/ui/calculation-worker';
 export {calculateGuideCombat} from './src/combat/guide';
`);
const guide=g.defaultGuideState(),record=g.GUIDE.records[guide.variantId],form=g.guideForm(record,guide);
function lookup(p,state=guide){
 const loc=g.selectedLocation(record,form,state,p);
 return maxedKit(p.id,c.combatCacheIdentity(p),c.ownedCacheKey(p,record,form,state,loc));
}
test('preset stores choices only, with live damage matching the full search',()=>{
 const p=c.maxedProfile(d);
 assert.ok(directMaxedPlan(p,c.combatCacheIdentity(p)));
 assert.ok(lookup(p));
 for(const kit of Object.values(kits)){
  assert.ok(kit.loadout.weapon);
  assert.ok(Object.keys(kit).every(key=>['loadout','style','spell','armourFallback'].includes(key)));
 }
 const actual=calculateGuideCombat(p,guide);
 assert.deepEqual(actual,c.calculateGuideCombat(p,guide));
 assert.ok(actual.styles.ranged.dps>0);
});
test('duplicate characters retain exact combat settings, while gear and combat edits miss the index',()=>{
 const base=c.maxedProfile(d);
 assert.deepEqual(lookup({...base,id:'copy/"2"'}),lookup(base));
 for(const change of [
  p=>p.assumeAllGear=false,p=>p.levels.attack=75,p=>p.combat.prayer='unlocked',
  p=>p.combat.prayerDpsValue=0.05,p=>p.combat.potions='standard',
  p=>p.combat.ammunitionMinimums={arrows:'dragon'},p=>p.restrictBasicAccess=true,
  p=>p.gearOverrides={[record.id]:{melee:{weapon:1205}}},
  p=>p.spellOverrides={[record.id]:'Fire Surge'},p=>p.diaries.kourend=0
 ]){
  const p=structuredClone(base);change(p);
  assert.equal(lookup(p),undefined,String(change));
  assert.equal(directMaxedPlan(p,c.combatCacheIdentity(p)),false,String(change));
 }
 assert.equal(lookup(base,{...guide,onTask:false}),undefined);
});
test('manual weapon pins use the live search even with a matching Maxed account',()=>{
 const p=c.maxedProfile(d);
 p.gearOverrides={[record.id]:{melee:{weapon:1205}}};
 const actual=calculateGuideCombat(p,guide);
 assert.equal(actual.styles.melee.loadout.weapon,1205);
 assert.deepEqual(actual,c.calculateGuideCombat(p,guide));
});
test('worker identity and access scopes cannot affect later jobs',()=>{
 const p=c.maxedProfile(d),key='location:Catacombs of Kourend',before=c.combatCacheIdentity(p);
 c.scopeCombatIdentities(true);c.scopeAccessChecks(true);
 try{
  assert.equal(c.resolveAccess(key,p).value,1);
  assert.equal(c.combatCacheIdentity(p),before);
 }finally{c.scopeCombatIdentities(false);c.scopeAccessChecks(false);}
 p.restrictBasicAccess=true;p.access[key]=0;
 assert.equal(c.resolveAccess(key,p).value,0);
 assert.notEqual(c.combatCacheIdentity(p),before);
});
