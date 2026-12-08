const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),d=c.catalogue;
const g=require('../.desktop-build/guide.cjs');
const master=d.masters.find(m=>m.id==='turael');
function fixture(){const p=c.maxedProfile(d);p.assumeAllGear=false;p.bank=c.emptyBank();for(const name of ['Abyssal whip','Earmuffs'])p.bank.manual[c.itemForLabel(name).id]=1;p.goal.targets=[{assignmentId:'banshees',variantId:'twisted-banshee',priority:1}];p.strategy='none';return p;}

test('Turael alternatives come from both named creature columns, never the farming location',()=>{
 const banshees=master.tasks.find(t=>t.id==='banshees');assert.deepEqual(banshees.alternativeTitles,['Twisted Banshee']);
 assert.ok(!banshees.alternativeTitles.includes('Slayer Tower'));
 for(const [aid,ids]of [['bats',['giant-bat','albino-bat']],['bears',['artio','reanimated-bear']],['rats',['scurrius','dungeon-rat']],['spiders',['araxxor','temple-spider']]]){
  for(const id of ids)assert.ok(d.variants.find(v=>v.id===id).masterAssignments.turael.includes(aid),id);
 }
 const shared=new Set(master.tasks.map(t=>t.id));
 for(const v of d.variants)for(const aid of v.masterAssignments?.spria||[])if(shared.has(aid))assert.ok(v.masterAssignments?.turael?.includes(aid),v.id+'/'+aid);
});

test('guide assignments match the newly restored Turael spider and bird task relationships',()=>{
 for(const id of ['araxyte','undead-chicken'])assert.deepEqual(g.GUIDE.records[id].assignmentIds,d.variants.find(v=>v.id===id).assignmentIds,id);
 assert.ok(g.GUIDE.records.araxyte.assignmentIds.includes('spiders'));assert.ok(g.GUIDE.records['undead-chicken'].assignmentIds.includes('birds'));
});

test('Twisted Banshees calculate for Turael in comparisons and target hunts without a variant confirmation',()=>{
 const p=fixture(),v=d.variants.find(v=>v.id==='twisted-banshee');delete p.access['variant:twisted-banshee'];
 assert.deepEqual(c.variantEligibility(v,p,master,'banshees'),{eligible:true,unknown:[],failed:[]});
 const row=c.compareAssignment(d,p,'banshees','turael').rows.find(r=>r.variantId===v.id);
 assert.equal(row.available,true,row.reason);assert.equal(row.timingSource,'Calculated gear');assert.ok(row.killsPerHour>0);assert.ok(row.slayerXpPerHour>0);
 const plan=c.evaluate(d,master,p,[]),target=plan.rows.find(r=>r.id==='banshees');assert.equal(target.reason,'');assert.equal(target.targetFraction,1);assert.ok(plan.chance>0);assert.ok(Number.isFinite(plan.hours));
});

test('correcting creature mappings preserves Slayer, assignment quest and restricted-location gates',()=>{
 const p=fixture(),v=d.variants.find(v=>v.id==='twisted-banshee');p.combat.enabled=false;
 p.levels.slayer=14;assert.equal(c.variantEligibility(v,p,master,'banshees').eligible,false);
 p.levels.slayer=99;p.quests['Priest in Peril']=0;assert.match(c.evaluate(d,master,p,[]).rows.find(r=>r.id==='banshees').reason,/Priest in Peril/);
 p.quests['Priest in Peril']=2;p.restrictBasicAccess=true;p.access['location:Catacombs of Kourend']=0;
 assert.equal(c.compareAssignment(d,p,'banshees','turael').rows.find(r=>r.variantId===v.id).available,false);
 const konar=d.masters.find(m=>m.id==='konar'),unmapped=d.variants.find(v=>v.id==='skeleton-hellhound-vet-ion');
 assert.equal(c.variantEligibility(unmapped,fixture(),konar,'hellhounds').eligible,false);
});

test('the actual worker publishes calculated Twisted Banshee rates for Turael',()=>{
 const code=buildSync({entryPoints:['src/worker.ts'],bundle:true,write:false,format:'iife',platform:'browser'}).outputFiles[0].text,messages=[],self={postMessage:m=>messages.push(m)};
 vm.runInNewContext(code,{self,structuredClone,console});self.onmessage({data:{id:1,kind:'assignment-comparison',profile:fixture(),assignmentId:'banshees',masterId:'turael'}});
 const result=messages.at(-1);assert.equal(result.kind,'assignment-comparison');const row=result.result.rows.find(r=>r.variantId==='twisted-banshee');assert.equal(row.available,true,row.reason);assert.ok(row.killsPerHour>0);assert.equal(row.timingSource,'Calculated gear');
});
