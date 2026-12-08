const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs');
function load(entry){const m={exports:{}};new Function('module','exports','require',buildSync({entryPoints:[entry],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text)(m,m.exports,require);return m.exports;}
const protocol=load('src/web-migration/protocol.ts'),merge=load('src/web-migration/merge.ts');
const snapshot=characters=>({characters,legacy:null,theme:'woodland',display:'{"animations":false}'});
function character(id='old-player'){const p=c.newCharacter(c.catalogue,'Old player');p.id=id;p.combat.enabled=false;p.points=345;p.quests['Monkey Madness II']=2;p.bank=c.emptyBank();p.bank.manual[4151]=1;p.gearOverrides={'basilisk-knight':{melee:{shield:4156}}};return c.validateProfile(c.catalogue,p);}
test('transfer accepts the existing schema, preserving bank, unlocks, gear and account facts as copies',async()=>{
 const p=character(),raw=c.exportProfiles([p],p.id),incoming=merge.legacyCharacters(c.catalogue,snapshot(raw)),choices=await merge.transferCharacters(incoming),result=merge.mergeTransfer(c.catalogue,null,choices,p.id);
 assert.equal(result.added,1);const copy=result.saved.profiles.find(p=>p.id===result.saved.activeId);assert.match(copy.id,/^previous-site-[a-f0-9]{64}$/);assert.match(copy.name,/previous website/);
 const {id,name,...facts}=copy,{id:oldId,name:oldName,...oldFacts}=p;assert.deepEqual(facts,oldFacts);assert.equal(result.saved.profiles.find(p=>p.id===c.MAXED_PROFILE_ID).name,'Maxed');
 assert.equal(merge.mergeTransfer(c.catalogue,result.text,choices,p.id).added,0);assert.equal(incoming.profiles[0].id,oldId);
});
test('repeated transfer never overwrites an edited copy or duplicates the same saved snapshot',async()=>{
 const p=character(),source={profiles:[p],activeId:p.id},a=await merge.transferCharacters(source),b=await merge.transferCharacters({profiles:[JSON.parse(JSON.stringify(p))],activeId:p.id});assert.equal(a[0].profile.id,b[0].profile.id);
 const first=merge.mergeTransfer(c.catalogue,null,a,p.id);first.saved.profiles.find(p=>p.id===a[0].profile.id).points=987;
 const next=merge.mergeTransfer(c.catalogue,c.exportProfiles(first.saved.profiles,first.saved.activeId),b,p.id);assert.equal(next.added,0);assert.equal(next.saved.profiles.find(p=>p.id===a[0].profile.id).points,987);
 p.points=346;assert.notEqual((await merge.transferCharacters(source))[0].profile.id,a[0].profile.id);
});
test('commit re-reads new-site data and quota/invalid-data failures preserve existing storage',async()=>{
 const p=character(),choices=await merge.transferCharacters({profiles:[p],activeId:p.id}),existing=character('new-player');existing.name='New player';let saved=c.exportProfiles([existing],existing.id),writes=0;
 const storage={getItem:key=>saved,setItem(key,text){assert.equal(key,c.STORAGE);writes++;saved=text;}};
 const result=merge.saveTransfer(storage,c.catalogue,choices,p.id);assert.equal(writes,1);assert.ok(result.saved.profiles.some(p=>p.id==='new-player'));
 const original=saved;assert.throws(()=>merge.saveTransfer({getItem:()=>original,setItem(){throw Error('QuotaExceededError')}},c.catalogue,choices,p.id),/Quota/);assert.equal(saved,original);
 assert.throws(()=>merge.saveTransfer({getItem:()=>'{invalid',setItem(){assert.fail('must not write')}},c.catalogue,choices,p.id));
});
test('capacity is checked before writing and users can transfer a selected subset',async()=>{
 const p=character(),choices=await merge.transferCharacters({profiles:[p],activeId:p.id}),profiles=Array.from({length:50},(_,i)=>({...p,id:'current-'+i})),raw=c.exportProfiles(profiles,profiles[0].id);
 assert.throws(()=>merge.mergeTransfer(c.catalogue,raw,choices,p.id),/50 custom/);assert.equal(merge.mergeTransfer(c.catalogue,raw,[],p.id).added,0);
});
test('messages require exact origins, actual popup/opener identity, a strong nonce and known types',()=>{
 const source={},nonce='a'.repeat(64),base={origin:protocol.OLD_ORIGIN,source,data:{type:'slayer-legacy-data',nonce}};
 assert.ok(protocol.trustedMessage(base,protocol.OLD_ORIGIN,source,nonce));
 for(const invalid of [{...base,origin:'https://evil.example'},{...base,source:{}},{...base,data:{...base.data,nonce:'b'.repeat(64)}},{...base,data:{...base.data,type:'unknown'}},{...base,data:null}])assert.equal(protocol.trustedMessage(invalid,protocol.OLD_ORIGIN,source,nonce),false);
 assert.equal(protocol.trustedMessage(base,protocol.OLD_ORIGIN,null,nonce),false);assert.equal(protocol.trustedMessage(base,protocol.OLD_ORIGIN,source,'short'),false);
});
test('transfer reads only approved storage keys, bounds data, and rejects poisoned/malformed profiles',()=>{
 const queried=[],store={getItem(key){queried.push(key);return key===c.STORAGE?'saved':key.includes('theme')?'x'.repeat(50):null;}};const data=protocol.readLegacyData(store);assert.equal(data.theme,null);assert.equal(queried.length,3);assert.ok(queried.every(k=>[c.STORAGE,protocol.THEME_KEY,protocol.DISPLAY_KEY].includes(k)));
 assert.throws(()=>protocol.readLegacyData({getItem:()=> 'x'.repeat(2_000_001)}),/2 MB/);assert.throws(()=>protocol.validateLegacyData({characters:123,legacy:null,theme:null,display:null}),/characters/);
 assert.throws(()=>protocol.validateLegacyData({...snapshot(null),error:'Storage blocked'}),/Storage blocked/);
 assert.throws(()=>merge.legacyCharacters(c.catalogue,snapshot(null)),/No saved characters/);
 assert.throws(()=>merge.legacyCharacters(c.catalogue,snapshot('{"__proto__":{},"schemaVersion":2,"profiles":[]}')),/Unsafe/);
 const p=character();p.dataVersion='future';assert.throws(()=>merge.legacyCharacters(c.catalogue,snapshot(c.exportProfiles([p],p.id))),/explicitly rebase/);
});
test('legacy v1 can be migrated without changing the old storage entry',()=>{
 const data=snapshot(null);data.legacy=JSON.stringify({settings:{level:87,dps:5}});const result=merge.legacyCharacters(c.catalogue,data);assert.equal(result.profiles[0].levels.slayer,87);assert.equal(JSON.parse(data.legacy).settings.level,87);
});
test('old-site deploy contains only static redirect/transfer assets with strict CSP',async t=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'slayer-old-site-'));t.after(()=>fs.rm(root,{recursive:true,force:true}));await fs.mkdir(path.join(root,'dist'));
 for(const name of ['transfer.html','legacy-transfer.js','migration.css'])await fs.writeFile(path.join(root,'dist',name),'public');await fs.writeFile(path.join(root,'dist','bank.json'),'private');
 const {prepareLegacySite,LEGACY_FILES}=await import('../tools/hosting/prepare-legacy.mjs'),output=await prepareLegacySite(root);
 assert.deepEqual((await fs.readdir(output)).sort(),LEGACY_FILES.slice().sort());const redirects=await fs.readFile(path.join(output,'_redirects'),'utf8');assert.match(redirects,/\/transfer \/transfer-page 200/);assert.match(redirects,/\/\* https:\/\/slayer-target-planner-web.pages.dev\/legacy-import 301/);
 const headers=await fs.readFile(path.join(output,'_headers'),'utf8');assert.match(headers,/connect-src 'none'/);assert.match(headers,/frame-ancestors 'none'/);assert.doesNotMatch(headers,/unsafe-inline|unsafe-eval|Access-Control-Allow-Origin/);
 // Cloudflare canonicalises HTML targets before serving them; the previous
 // /transfer -> /transfer.html rewrite produced a 308 back to /transfer.
 for(const line of redirects.trim().split('\n').filter(line=>line.endsWith(' 200')))assert.doesNotMatch(line.split(' ')[1],/\.html$|\/index\.html$/);
 assert.match(headers,/\/transfer\n  Content-Type: text\/html; charset=utf-8/);assert.equal(await fs.readFile(path.join(output,'transfer-page'),'utf8'),'public');
 await fs.writeFile(path.join(output,'bank.json'),'private');await assert.rejects(prepareLegacySite(root),/Unexpected/);
});
