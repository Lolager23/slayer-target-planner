const test=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs'),d=c.catalogue;
const master=id=>d.masters.find(m=>m.id===id);
function freeze(value,seen=new WeakSet()){
 if(value&&typeof value==='object'&&!seen.has(value)){
  seen.add(value);Object.freeze(value);
  for(const child of Object.values(value))freeze(child,seen);
 }
 return value;
}
function manual(){
 const p=c.maxedProfile(d);p.combat.enabled=false;p.assumeAllGear=false;return p;
}
test('candidate blocks isolate nested Konar skips and keep frozen input and prior results intact',()=>{
 const p=manual(),m=master('konar'),base=c.prepareRows(d,m,p),rows=freeze(structuredClone(base));
 const a=c.evaluate(d,m,p,[],'A',false,rows),before=structuredClone(a);
 const multi=rows.findIndex(r=>r.locationOutcomes?.length>1&&!r.isTarget&&!r.reason);
 assert.ok(multi>=0);
 const blocked=[rows[multi].id],b=c.evaluate(d,m,p,blocked,'B',false,rows);
 assert.notEqual(a.rows[multi].locationOutcomes[0].row,b.rows[multi].locationOutcomes[0].row);
 assert.equal(b.rows[multi].blocked,true);
 assert.deepEqual(a,before);assert.deepEqual(rows,base);
 assert.deepEqual(b,c.evaluate(d,m,p,blocked,'B',false,structuredClone(base)));
});
test('reset and boost candidates reuse only matching effective filler blocks',()=>{
 for(const strategy of ['reset-turael','boost-turael','boost-mazchna']){
  const p=manual(),m=master('duradel');p.strategy=strategy;
  const rows=freeze(structuredClone(c.prepareRows(d,m,p))),cache=new Map();
  for(const blocks of [[],['hellhounds']]){
   const run=shared=>c.evaluate(d,m,p,blocks,'test',false,rows,shared);
   assert.deepEqual(run(cache),run(undefined));
  }
  assert.equal(cache.size,1,strategy);
 }
 const p=manual(),cache=new Map();p.strategy='boost-turael';
 const a=c.buildFillerPlan(d,master('spria'),p,[],cache);
 const b=c.buildFillerPlan(d,master('spria'),p,['banshees'],cache);
 assert.notEqual(a,b);assert.deepEqual(b.blocks,['banshees']);
});
test('darts and combat bonus edits are local to one evaluation',()=>{
 const item=freeze({...structuredClone(c.itemForLabel('Toxic blowpipe')),itemVars:{blowpipeDartId:1}});
 const first=c.combatItem(item),next=c.combatItem(item);
 for(const key of ['itemVars','bonuses','offensive','defensive']){
  assert.notEqual(first[key],next[key]);assert.notEqual(item[key],first[key]);
 }
 first.itemVars.blowpipeDartId=2;first.bonuses.str=999;
 assert.deepEqual(next,item);assert.equal(c.combatItem(undefined),null);
});
test('location rankings are reused only within one request, form, room list and character',()=>{
 const p=manual(),s=g.defaultGuideState(),r=g.GUIDE.records.hellhound,f=r.forms[0];
 const rank=(q=p,record=r,form=f,state=s)=>g.rankLocations(record,form,state,q);
 g.scopeLocationRankings(true);
 try{
  const a=rank(),b=rank();assert.ok(a.length);assert.notEqual(a,b);assert.equal(a[0],b[0]);
  b.pop();assert.equal(rank().length,a.length);
  assert.notEqual(rank(structuredClone(p))[0],a[0]);
  assert.notEqual(rank(p,{...r,locations:[...r.locations]})[0],a[0]);
  assert.notEqual(rank(p,r,{...f,immunecannon:'yes'})[0],a[0]);
  assert.notEqual(rank(p,r,f,{...s,onTask:!s.onTask})[0],a[0]);
  g.scopeLocationRankings(true);assert.notEqual(rank()[0],a[0]);
 }finally{g.scopeLocationRankings(false);}
 assert.notEqual(rank()[0],rank()[0]);
});
test('cache hydration preserves the live result, filters transfers and expires with its character',()=>{
 const store=new c.CombatCacheStore(10,1),live=c.emptyCombat('live'),old=c.emptyCombat('old');
 const a='["rat",1]',b='["bat",1]';
 store.put('A',a,live);store.hydrate('A',{identity:'A',entries:[[a,old],[b,old]]});
 assert.equal(store.isHydrated('A'),true);
 assert.deepEqual(store.transfer('A',undefined,'rat').entries,[[a,live]]);
 assert.deepEqual(store.transfer('A',new Set([b,'missing'])).entries,[[b,old]]);
 store.put('B',b,live);assert.equal(store.isHydrated('A'),false);
 const p=manual();assert.notEqual(c.combatCacheIdentity(p),c.combatCacheIdentity({...p,id:'different'}));
});
const src=file=>buildSync({entryPoints:[file],bundle:true,write:false,format:'cjs',platform:'node',define:{LOCATION_REVIEW_DETAILS:'false'}}).outputFiles[0].text;
const mod={exports:{}};new Function('module',src('src/ui/plan-refresh.ts'))(mod);
test('refresh batches include indirect filler lookups, omit unaffected masters and settle once',()=>{
 const p=manual();p.combat.enabled=true;p.bank=c.emptyBank();p.bank.manual[4151]=1;p.strategy='boost-turael';
 const self={postMessage:m=>{if(m.kind==='plans')self.result=m;if(m.kind==='error')throw Error(m.message)}};
 new Function('self',src('src/worker.ts'))(self);
 self.onmessage({data:{id:1,kind:'plans',profile:p,provisionalCombat:true,refreshMasterIds:['duradel']}});
 assert.deepEqual(self.result.plans.map(x=>x.master.id),['duradel']);
 const [dep]=self.result.dependencies,key=dep[2].find(k=>JSON.parse(k)[0]==='banshee');
 assert.ok(key,'Turael-only banshee contributes to a Duradel boost');
 const jobs=new mod.exports.PlanRefresh();
 jobs.accept(['duradel','other'],[dep,['other',['unrelated'],['unrelated']]]);
 assert.deepEqual(jobs.ready(k=>k===key,false),['duradel']);
 assert.equal(jobs.keys(['duradel']).has('unrelated'),false);
 jobs.accept(['duradel']);assert.deepEqual(jobs.ready(()=>false,true),['other']);
 jobs.clear();assert.deepEqual(jobs.ready(()=>true,true),[]);
});

test('recorded and assumed basis switches reuse identical proposals and paid searches stay independent',()=>{
 const p=manual(),self={postMessage(m){if(m.kind==='error')throw Error(m.message);if(m.kind==='plans')this.result=m;}};
 new Function('self',src('src/worker.ts'))(self);
 function run(useRecordedBlocks,proposalChoices,applySetup=false){
  self.onmessage({data:{kind:'plans',id:1,profile:{...p,useRecordedBlocks,applySetup},refreshMasterIds:['vannaka','mortimer'],proposalChoices}});
  return self.result;
 }
 const recorded=run(true),assumed=run(false);
 assert.equal(Object.keys(recorded.proposalChoices).length,2);
 assert.deepEqual(run(false,recorded.proposalChoices).plans,assumed.plans);
 assert.deepEqual(run(true,assumed.proposalChoices).plans,recorded.plans);
 assert.deepEqual(run(false,recorded.proposalChoices,true).plans,run(false,undefined,true).plans);
});
