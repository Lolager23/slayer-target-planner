const test=require('node:test'),assert=require('node:assert/strict'),cp=require('node:child_process'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs');
const compact=require('../data/location-combat-rules.json'),details=require('../data/location-combat-reviews.json');
const profile=()=>{const p=c.maxedProfile(c.catalogue);p.combat.enabled=false;return p;};
function locations(id){const r=g.GUIDE.records[id],p=profile();return r.forms.flatMap(f=>g.rankLocations(r,f,{...g.defaultGuideState(),variantId:id,formId:f.id},p));}
function location(id,name){const found=locations(id).find(l=>(l.name+' '+l.review?.name).toLowerCase().includes(name.toLowerCase()));assert.ok(found,id+' / '+name);return found;}
function moduleAt(path){const m={exports:{}};new Function('module','exports',buildSync({entryPoints:[path],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text)(m,m.exports);return m.exports;}
const normal=n=>n.replaceAll('_',' ').replace(/[’‘]/g,"'").toLowerCase().replace(/\s+/g,' ').trim();

test('every visible creature/form/location has a recorded review outcome and known facts have revisioned evidence',()=>{
 const p=profile();let checked=0;
 for(const r of Object.values(g.GUIDE.records))for(const form of r.forms){
  const s={...g.defaultGuideState(),variantId:r.id,formId:form.id};
  for(const loc of g.rankLocations(r,form,s,p)){
   checked++;assert.ok(compact.records[r.id]?.[normal(loc.name)],r.id+' / '+loc.name);
   if(loc.combatReview)for(const source of loc.combatReview.sources){
    assert.ok(source.revision||/^https:\/\/github.com\/tsbreuer\/Multi-Lines\/blob\/[a-f0-9]{40}\//.test(source.url));
    assert.match(source.url,/^https:\/\/(?:oldschool\.runescape\.wiki\/w\/|github\.com\/tsbreuer\/Multi-Lines\/blob\/)/);
   }
  }
 }
 assert.equal(checked,2059);assert.equal(Object.keys(compact.records).length,298);
});

test('ordinary dungeon table facts confirm singles and multi independently of cannon use',()=>{
 for(const [id,name,multi]of [['blue-dragon','Taverley',false],['red-dragon','Brimhaven',false],['basilisk','Fremennik',false],['abyssal-demon','Slayer Tower',false],['aviansie','God Wars',true],['sulphur-nagua','Neypotzli',false]])assert.equal(location(id,name).multi,multi,id+' / '+name);
 assert.equal(location('blue-dragon','Taverley').cannon,true);
});

test('Catacombs brutal-dragon exception does not inherit the ordinary multi flag',()=>{
 for(const id of ['brutal-blue-dragon','brutal-red-dragon','brutal-black-dragon'])assert.equal(location(id,'Catacombs').multi,false);
 assert.equal(location('dust-devil','Catacombs').multi,true);
});

test('Jormungand dagannoths are multi while the basilisk and knight rooms are single',()=>{
 assert.equal(location('dagannoth',"Jormungand").multi,true);
 for(const id of ['basilisk','basilisk-knight'])assert.equal(location(id,'Jormungand').multi,false);
});

test('known mixed rooms do not become blanket multi or accept a pod override',()=>{
 const {podSize}=moduleAt('src/combat/area-damage.ts');
 for(const [id,name]of [['gryphon','Gryphon Caves'],['araxyte','Morytania Spider Cave'],['dust-devil','Smoke Dungeon'],['ice-giant','Asgarnian Ice Dungeon'],['mature-custodian-stalker','Stalker Den']]){
  const loc=location(id,name);assert.equal(loc.combatReview.mode,'mixed');assert.equal(loc.multi,null);assert.equal(podSize(g.GUIDE.records[id],loc,9),1);
 }
});

test('Tonali Moon/Sun evidence does not spread to similarly named southern chambers',()=>{
 assert.equal(location('grimy-lizard','Moon Chamber').multi,true);assert.equal(location('earthen-nagua','Sun Chamber').multi,true);
 assert.equal(location('grimy-lizard','Southern Chamber').combatReview.mode,'mixed');assert.equal(location('earthen-nagua','Southern Cavern').multi,false);
 assert.match(location('earthen-nagua','Southern Cavern').combatReview.sources[0].title,/Lesser Nagua/);
});

test('singles-plus is confirmed separately from ordinary single and multi combat',()=>{
 for(const [id,name]of [['artio',"Hunter"],['calvar-ion','Skeletal Tomb'],['spindel','Web Chasm'],['revenant-cyclops','Revenant Caves']]){
  const loc=location(id,name);assert.equal(loc.combatReview.mode,'singles-plus');assert.equal(loc.multi,false);
 }
});

test('special tormented-demon engagement is explained without a generic multi assumption',()=>{
 const loc=location('tormented-demon','Ancient Guthixian Temple');assert.equal(loc.combatReview.mode,'special');assert.equal(loc.multi,null);assert.match(loc.combatReview.note,/one, two or three/);
});

test('synthetic Canifis townsfolk location has its own sourced single-combat review',()=>{
 const r=g.GUIDE.records.werewolf,form=r.forms.find(f=>f.combat===88),s={...g.defaultGuideState(),variantId:r.id,formId:form.id};
 const loc=g.rankLocations(r,form,s,profile()).find(l=>l.name.includes('Canifis'));assert.ok(loc);assert.equal(loc.multi,false);assert.match(loc.combatReview.note,/out of direct combat/);
});

test('UI distinguishes mixed/special/singles-plus, exposes sources and escapes evidence text',()=>{
 const ui=moduleAt('src/ui/location-combat.ts');
 const mixed=location('gryphon','Gryphon Caves');assert.match(ui.combatAreaBadge(mixed),/Multi: mixed rooms/);assert.doesNotMatch(ui.combatAreaBadge(mixed),/unconfirmed/);
 const html=ui.renderLocationCombat({...mixed,combatReview:{...mixed.combatReview,note:'<script>unsafe</script>'}});assert.match(html,/&lt;script&gt;/);assert.match(html,/OSRS Wiki revision/);assert.doesNotMatch(html,/<script>/);
 assert.match(ui.combatAreaBadge(location('artio','Hunter')),/singles-plus/);assert.match(ui.combatAreaBadge(location('tormented-demon','Ancient')),/special rules/);
});

test('unverified broad locations remain unknown rather than silently becoming single or multi',()=>{
 const loc=locations('rat').find(l=>!l.combatReview&&l.multi===null);assert.ok(loc);assert.equal(moduleAt('src/ui/location-combat.ts').renderLocationCombat(loc),'');
});

test('generation and table parsing pass offline without mutating retained sources',()=>{
 cp.execFileSync('python',['tools/build_location_combat_reviews.py','--check']);
 cp.execFileSync('python',['tests/location_combat_tables_test.py']);
 cp.execFileSync('python',['tests/location_combat_map_test.py']);
 assert.ok(Object.keys(details.sources).length>60);
});

test('calculation worker imports compact combat modes without presentation evidence',()=>{
 const built=buildSync({entryPoints:['src/worker.ts'],bundle:true,write:false,format:'iife',target:'es2022',minify:true,metafile:true,define:{LOCATION_REVIEW_DETAILS:'false'}});
 const inputs=Object.values(built.metafile.outputs)[0].inputs;
 assert.equal(inputs['data/location-combat-reviews.json']?.bytesInOutput||0,0);assert.ok(inputs['data/location-combat-rules.json'].bytesInOutput>0);
 assert.equal(inputs['data/combat-map-sources/multi-lines.json']?.bytesInOutput||0,0);
});

test('correct specialist titles restore Fossil Island wyvern, dark-beast and cave-slime facts',()=>{
 for(const id of ['spitting-wyvern','taloned-wyvern','long-tailed-wyvern','ancient-wyvern'])for(const loc of locations(id)){
  assert.equal(loc.multi,false);assert.ok(loc.combatReview.sources.some(s=>s.title==='Slayer task/Fossil Island wyverns'));
 }
 assert.equal(location('dark-beast','Mourner Tunnels').multi,false);assert.equal(location('cave-slime','Lumbridge Swamp Caves').multi,false);
});

test('mapped beach spawns are positive evidence and the UI correctly identifies the pinned map source',()=>{
 for(const [id,name]of [['sand-crab','Crabclaw Isle'],['ammonite-crab','Mushroom Forest'],['rock-crab','North of Rellekka']]){
  const loc=location(id,name);assert.equal(loc.multi,true);assert.ok(loc.combatReview.sources.some(s=>s.url.includes('/694b258744a4dcb2c9d19b18a7aae38875eb9113/')));
  const html=moduleAt('src/ui/location-combat.ts').renderLocationCombat(loc);assert.match(html,/Pinned boundary reference/);assert.doesNotMatch(html,/Wiki revision null/);
 }
});

test('zygomites use their specific Stalker Den multi spawn without changing stalker-room assumptions',()=>{
 assert.equal(location('ancient-zygomite','Stalker Den').multi,true);
 assert.equal(location('mature-custodian-stalker','Stalker Den').combatReview.mode,'mixed');
});

test('the normal frost-nagua room flag is not inherited by its solo-instanced boss variant',()=>{
 assert.equal(location('frost-nagua','Tapoyauik').multi,false);
 const boss=location('amoxliatl','Tapoyauik');assert.equal(boss.combatReview.mode,'special');assert.equal(boss.multi,null);
 assert.equal(boss.combatReview.sources[0].title,'Amoxliatl');
});
