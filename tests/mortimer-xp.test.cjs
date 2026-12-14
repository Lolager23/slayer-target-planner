const test=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),d=c.catalogue,m=d.masters.find(m=>m.id==='mortimer');
function moduleFor(file){
 const mod={exports:{}},src=buildSync({entryPoints:['src/'+file+'.ts'],bundle:true,write:false,platform:'node',format:'cjs'}).outputFiles[0].text;
 new Function('module','exports',src)(mod,mod.exports);return mod.exports;
}
const {offerDistribution,optimisePolicy}=moduleFor('analysis/mortimer-policy');
function profile(){
 const p=c.maxedProfile(d);p.combat.enabled=false;p.assumeAllGear=false;p.strategy='sustainable';
 p.mortimerTasks=50;p.bank=c.emptyBank();p.huntMode='xp';p.applySetup=false;return p;
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);
const planFor=p=>c.optimiseXpMaster(d,m,p);
function group(index,weight,values){
 return {index,weight,id:String(index),outcomes:values.map(([xp,minutes,points],i)=>({index,xp,minutes,points,kills:1,mass:i===0?.3:.7,score:0,protected:index===2,avoid:false}))};
}
test('ranked outcome weights agree with enumerating every distinct draw order and modifier',()=>{
 const p=profile(),prices={rate:12,pointValue:.8};
 const groups=[10,8,10,8,10].map((w,i)=>group(i,w,[[30+i,20,10],[90+i,4+i,5]]));
 for(const n of [1,2,3]){
  const expected=groups.map(()=>0),actual=groups.map(()=>0);
  let skips=0;
  function visit(remaining,offer,prob){
   if(offer.length===n){
    const best=offer.reduce((a,b)=>c.utility(a,prices)>c.utility(b,prices)?a:b);
    if(!offer.some(o=>o.protected)&&c.utility(best,prices)<c.skipUtility(m,p,prices))skips+=prob;
    else expected[best.index]+=prob;
    return;
   }
   const total=remaining.reduce((s,g)=>s+g.weight,0);
   for(const g of remaining)for(const o of g.outcomes)visit(remaining.filter(x=>x!==g),[...offer,o],prob*g.weight/total*o.mass);
  }
  visit(groups,[],1);
  const totals=offerDistribution(groups,n,p,m)(prices,(o,prob)=>actual[o.index]+=prob);
  near(totals.skips,skips);actual.forEach((x,i)=>near(x,expected[i]));near(actual.reduce((a,b)=>a+b)+skips,1);
 }
});
test('sustainable policy mixes at the exact break-even rate for a two-outcome task',()=>{
 const p=profile();p.requestMinutes=1;p.skipSeconds=6;
 const g=group(0,10,[[1000,1,50],[1,100,0]]);
 const evaluate=offerDistribution([g],1,p,m),solution=optimisePolicy(evaluate,true);
 // 30% of requests give 50 points, paying for rerolls on 15% of requests.
 near(solution.rate,(.3*1000+.55)/(1+.3+.55*100+.15*.1));
 near(solution.parts.reduce((s,x)=>s+x.weight*evaluate(x.prices).net,0),0);
});
test('XP and quantity affect different parts of a task while loot modifiers leave XP unchanged',()=>{
 const p=profile();p.proposed.mortimer=[];
 const plan=planFor(p),row=plan.rows.find(r=>r.id==='aquanites');
 assert.equal(c.mortimerYield(row,'points',25).points,25);
 const normal=c.mortimerYield(row,'clue',75),boost=c.mortimerYield(row,'xp',50);
 near(normal.xp,9000);near(boost.xp,13500);near(boost.minutes,normal.minutes);
 near(c.mortimerYield(row,'quantity',75).xp,22500);
 assert.deepEqual(c.mortimerYield(row,'superior',200),normal);
 const measured={...row,method:{...row.method,timing:'task-minutes',rate:25,travel:4,bracelet:'slaughter'}};
 near(c.mortimerYield(measured,'quantity',50).minutes,54);
 near(c.mortimerYield(measured,'quantity',50).kills,100/.75);
 const hand=plan.rows.find(r=>r.id==='crawling hands');
 near(c.mortimerYield(hand,'quantity',-30).kills,12.5);
});
test('all unlock tiers use normalised probabilities and integer modifier steps, without changing the character',()=>{
 const p=profile();p.proposed.mortimer=[];
 for(const count of [0,14,15,24,25,39,40,49,50]){
  p.mortimerTasks=count;const before=JSON.stringify(p),plan=planFor(p);
  assert.ok(plan.slayerXpPerHour>0,plan.reason);assert.equal(plan.mortimer.count,count>=50?3:2);
  assert.ok(plan.pointsSpentPerHour<=plan.pointsEarnedPerHour+1e-8);
  near(plan.rows.reduce((a,b)=>a+b.probability,0)+plan.mortimer.skipChance,1);
  assert.equal(JSON.stringify(p),before);
 }
 p.mortimerTasks=null;assert.match(planFor(p).reason,/completed Mortimer tasks/);
});
test('blocks are independently checked against every legal subset on a small pool and obey the reserve',()=>{
 const p=profile(),small={...m,tasks:m.tasks.filter(t=>['aquanites','crawling hands','banshees','jellies','hydras','dark beasts'].includes(t.id))};
 const run=()=>c.optimiseXpMaster(d,small,p),best=run();let rate=0;
 const ids=small.tasks.map(t=>t.id);
 for(const a of ['',...ids])for(const b of ['',...ids]){
  if(b&&b<=a)continue;
  p.proposed.mortimer=[a,b].filter(Boolean);rate=Math.max(rate,run().slayerXpPerHour);
 }
 near(rate,best.slayerXpPerHour);
 delete p.proposed.mortimer;p.applySetup=true;p.points=p.reserve;
 assert.equal(run().setupCost,0);
 p.proposed.mortimer=['aquanites'];assert.match(run().reason,/spendable/);
 p.proposed.mortimer=ids.slice(0,3);assert.match(run().reason,/two blocks/);
});
test('live offers check real blocks, duplicates, unlock tiers, increments and actual payment capacity',()=>{
 const p=profile();p.mortimerTasks=40;p.hypotheticalChoices=3;p.strategy='funded';p.proposed.mortimer=['crawling hands'];p.blocks.mortimer=['jellies'];
 const plan=planFor(p);
 const rolls=[{assignmentId:'crawling hands',kind:'quantity',value:-15},{assignmentId:'banshees',kind:'quantity',value:-15}];
 assert.equal(plan.mortimer.live.count,2);assert.equal(plan.mortimer.count,3);
 const pick=(overrides={})=>c.chooseMortimer(plan,p,[rolls[0],{...rolls[1],...overrides}]);
 assert.throws(()=>pick(rolls[0]),/distinct/);assert.throws(()=>pick({assignmentId:'jellies'}),/unblocked/);
 assert.throws(()=>pick({value:-17}),/valid modifier/);
 p.points=p.reserve+100;assert.equal(pick().skip,true);
 p.points--;assert.equal(pick().skip,false);assert.equal(pick().wantsSkip,true);
 p.mortimerTasks=39;assert.throws(()=>pick({kind:'xp',value:50}),/unlocked/);
});
test('reprice keeps the paid reroll time and changes only GP estimates',()=>{
 const p=profile();p.strategy='funded';p.proposed.mortimer=[];p.skipSeconds=50;
 const plan=planFor(p);assert.ok(plan.mortimer.skipChance>0);
 p.economy=Object.fromEntries(plan.rows.map(r=>[r.variant.id,{lootGpPerKill:100,suppliesGpPerKill:20}]));
 const updated=c.repriceXpPlan(p,plan);near(updated.grossGpPerHour,100*plan.killsPerHour);near(updated.netGpPerHour,80*plan.killsPerHour);
 near(updated.slayerXpPerHour,plan.slayerXpPerHour);
});
