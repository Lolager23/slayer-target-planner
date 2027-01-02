const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs');

// Run the same player adapter against the pinned sources, with neither
// distribution optimisation. Compare real returned numbers without rounding.
test('compact distributions agree with upstream for single, multi-hit, spell, bolt and NPC effects',async()=>{
 const result=await require('esbuild').build({
  entryPoints:['src/combat/calculate.ts'],bundle:true,platform:'node',format:'cjs',write:false,
  alias:{'@':path.resolve('vendor/osrs-dps/source/src')},
  define:{'process.env.NODE_ENV':'"production"','process.env.NEXT_PUBLIC_HIT_DIST_SANITY_CHECK':'false'},
  plugins:[{name:'upstream',setup(b){
   b.onResolve({filter:/[.]png$/},a=>({path:a.path,namespace:'icons'}));
   b.onLoad({filter:/.*/,namespace:'icons'},()=>({contents:'export default "";'}));
   b.onResolve({filter:/osrs-dps\/runtime\.js$/},()=>({path:path.resolve('vendor/osrs-dps/entry.ts')}));
  }}]
 });
 const m={exports:{}};
 new Function('module','exports','require',result.outputFiles[0].text)(m,m.exports,require);
 const p=c.maxedProfile(c.catalogue);
 for(const [id,weapon,type,ammo,spell=null] of [
  ['rat',4151,'slash'],['cerberus',22325,'slash'],['hellhound',28997,'crush'],
  ['cerberus',26219,'stab'],['blue-dragon',21012,'ranged',21944],
  ['cave-kraken',21012,'ranged',21944],['hellhound',12000,'magic',undefined,'Fire Surge']
 ]){
  const record=g.GUIDE.records[id],form=record.forms.find(f=>f.id===record.defaultForm);
  const name=type==='ranged'?'Rapid':type==='magic'?'Autocast':'Accurate';
  const args=[p,record,form,ammo?{weapon,ammo}:{weapon},{name,type,stance:name},spell,true,false];
  const reference=m.exports.calculateCombat(...args);
  assert.ok(reference.supported,id+' '+reference.reason);
  assert.deepEqual(c.calculateCombat(...args),reference,id+' '+weapon);
 }
});
