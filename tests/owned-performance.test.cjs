const test=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs'),d=c.catalogue;
const calls=[],timers=new Set(),revoked=[];
class Worker{
 constructor(url){this.url=url;calls.push(this);}
 postMessage(data){this.request=data;}
 terminate(){this.dead=true;}
 send(data){this.onmessage({data});}
}
function timer(fn,ms){const t=setTimeout(fn,ms);if(ms===15000)t.unref();timers.add(t);return t;}
const globals={Worker,setTimeout:timer,URL:{createObjectURL:()=>'blob:'+calls.length,revokeObjectURL:url=>revoked.push(url)},
 self:{location:{href:'blob:planner'}},navigator:{deviceMemory:8,hardwareConcurrency:8}};
const source=buildSync({stdin:{contents:`
 export {SetupPreparation} from './src/ui/setup-preparation';
 export {CalculationWorker} from './src/ui/calculation-worker';
 export {CombatCacheStore,combatCacheIdentity} from './src/combat/cache';
 export {helperCount,parallelSearch} from './src/combat/parallel-search';
 export {ownedCacheKey} from './src/combat/optimise';
 export {selectionProbabilities} from './src/analysis/offers';
 export {monsterFor} from './src/combat/calculate';
`,resolveDir:process.cwd()},bundle:true,platform:'node',format:'cjs',write:false}).outputFiles[0].text;
const m={exports:{}};
new Function('module','exports',...Object.keys(globals),source)(m,m.exports,...Object.values(globals));
const {SetupPreparation,CalculationWorker,CombatCacheStore,combatCacheIdentity,helperCount,parallelSearch,ownedCacheKey,selectionProbabilities,monsterFor}=m.exports;
function profile(){
 const p=c.maxedProfile(d);p.id='manual';p.assumeAllGear=false;p.bank=c.emptyBank();p.bank.manual[4151]=1;
 return p;
}
async function until(predicate){
 for(let i=0;i<200;i++){if(predicate())return;await new Promise(r=>setTimeout(r,4));}
 assert.fail('Timed out waiting for a worker');
}
test.after(()=>{for(const timer of timers)clearTimeout(timer);});

test('wizard prepares exact target and XP snapshots, reuses one worker and cancels on edits',async()=>{
 calls.length=0;
 const saved=[],cache={available:true,load:async()=>undefined,combat:async()=>undefined,save:async req=>saved.push(req)};
 const prep=new SetupPreparation('wizard',new CombatCacheStore(),()=>{},cache,1);
 const p=profile();p.strategy='reset-turael';p.huntMode='target';p.setup={step:2};
 prep.schedule(p);await until(()=>calls.length);
 const worker=calls[0],first=worker.request;
 assert.equal(first.kind,'plans');p.setup.step++;prep.schedule(p);
 assert.equal(worker.dead,undefined);
 worker.send({id:first.id,kind:'plans'});
 await until(()=>worker.request.kind==='xp-plans');
 assert.equal(worker.request.profile.strategy,'sustainable');assert.equal(p.strategy,'reset-turael');
 assert.equal(calls.length,1);assert.equal(saved.length,1);
 const stale=worker.onmessage,old=worker.request;
 p.bank.manual[4151]=0;prep.schedule(p);assert.equal(worker.dead,true);
 assert.ok(revoked.includes(worker.url));
 stale({data:{id:old.id,kind:'xp-plans'}});assert.equal(saved.length,1);
 await until(()=>calls.length===2);
 assert.equal(calls[1].request.profile.bank.manual[4151],0);
 prep.cancel();assert.equal(calls[1].dead,true);
});
test('a cancelled request cannot park or reuse an unfinished worker',()=>{
 const cache={available:false},a=new CalculationWorker('test',cache),b=new CalculationWorker('test',cache);
 a.postMessage({id:1,kind:'plans',profile:profile()});const original=calls.at(-1);
 a.terminate();b.postMessage({id:2,kind:'plans',profile:profile()});
 assert.equal(original.dead,true);assert.notEqual(calls.at(-1),original);b.terminate();
});
test('large banks use bounded parallelism and recover only missing work after a partial failure',async()=>{
 assert.equal(helperCount(25,150,12),0);assert.equal(helperCount(350,20,8),0);
 assert.equal(helperCount(350,175,2),0);assert.equal(helperCount(350,175,8,2),0);
 assert.equal(helperCount(350,175,8,4),1);assert.equal(helperCount(350,175,16,8),3);
 const p=profile();for(const item of c.availableItems(c.maxedProfile(d)).slice(0,140))p.bank.manual[item.id]=1;
 const setups=Object.values(g.GUIDE.records).slice(0,48).map(record=>({record,form:record.forms[0],state:g.defaultGuideState(),priority:'tank'}));
 const local=[],remote=[],previous=calls.length;
 const job=parallelSearch(p,combatCacheIdentity(p),setups,s=>local.push(s),(_,result,s)=>remote.push(s));
 assert.equal(calls.length,previous+1);
 const child=calls.at(-1),s=child.request.batch[0],key=ownedCacheKey(p,s.record,s.form,s.state,s.location,s.priority);
 child.send({kind:'combat-cache',key,result:{supported:false},elapsedMs:3});
 child.onerror({preventDefault(){}});
 await job;
 assert.equal(child.dead,true);assert.equal(local.length,47);assert.deepEqual(remote,[s]);
 assert.equal(new Set([...local,...remote]).size,48);
});
test('ordered Mortimer probabilities match explicit draws including targets and equal times',()=>{
 for(const n of [2,3])for(const target of [true,false]){
  const rows=[9,3,2,8,4].map((weight,i)=>({id:'edcba'[i],minutes:i%2,weight,isTarget:i>1,targetFraction:i===4?0:1,probability:0}));
  const expected=new Map(rows.map(r=>[r,0]));
  function draw(picked,total,chance){
   if(picked.length===n){
    const hits=picked.filter(r=>target&&r.isTarget&&r.targetFraction>0);
    const best=[...(hits.length?hits:picked)].sort((a,b)=>a.minutes-b.minutes||a.id.localeCompare(b.id))[0];
    expected.set(best,expected.get(best)+chance);return;
   }
   for(const r of rows)if(!picked.includes(r))draw([...picked,r],total-r.weight,chance*r.weight/total);
  }
  draw([],26,1);selectionProbabilities(rows,n,target);
  assert.deepEqual(rows.map(r=>r.probability),[...expected.values()]);
 }
});
test('isolated NPC stats and nested reductions survive repeated gear trials',()=>{
 const record=g.GUIDE.records.hellhound,form=record.forms[0],first=monsterFor(record,form),original=structuredClone(first);
 first.skills.def=700;first.defensive.magic=-300;first.attributes.push('fixture');first.inputs.defenceReductions.bgs=99;
 assert.deepEqual(monsterFor(record,form),original);
});
