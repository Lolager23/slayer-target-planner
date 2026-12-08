const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs'),d=c.catalogue;
function fixture(){const p=c.maxedProfile(d);p.assumeAllGear=false;p.bank=c.emptyBank();for(const name of ['Abyssal whip','Staff of fire','Mirror shield','Anti-dragon shield','Facemask'])p.bank.manual[c.itemForLabel(name).id]=1;return p;}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
test('boss, switch and reanimation creature methods use the same DPS timing as ordinary creatures',()=>{
 const p=fixture(),before=JSON.stringify(p);
 for(const id of ['dark-ankou','cerberus','demonic-gorilla','reanimated-bear','vorkath','scurrius','amoxliatl']){
  const v=d.variants.find(v=>v.id===id),m={...c.defaultMethod(d,p,v.assignmentIds[0]),variantId:id},resolved=c.withCalculatedTiming(p,v,m);
  assert.ok(resolved.calculated?.dps>0,id+': '+resolved.combatNote);assert.ok(resolved.calculated.ttk>0);assert.doesNotMatch(resolved.combatNote,/using configured full-fight|need measured/i);
 }
 assert.equal(JSON.stringify(p),before);
});
test('Dark Ankou, boss and switch comparisons expose calculated kills, XP and loot rates without measured confirmation',()=>{
 const p=fixture();
 for(const [aid,id]of [['ankou','dark-ankou'],['hellhounds','cerberus'],['black demons','demonic-gorilla']]){
  const row=c.compareAssignment(d,p,aid,'duradel').rows.find(r=>r.variantId===id);
  assert.equal(row.available,true,row.reason);assert.equal(row.timingSource,'Calculated gear');assert.ok(row.method.calculated?.dps>0);assert.ok(row.killsPerHour>0);assert.ok(row.slayerXpPerHour>0);
  near(row.slayerXpPerHour,row.killsPerHour*c.creatureXp(id));assert.doesNotMatch(row.reason,/full-encounter|reanimation method/);
  const loot=c.lootValue(p,id).value;if(loot!==null)near(row.grossGpPerHour,loot*row.killsPerHour);
 }
});
test('Combat method overrides retain kills/hour, task minutes and manual DPS for complex encounters',()=>{
 const p=fixture(),aid='ankou',vid='dark-ankou',v=d.variants.find(v=>v.id===vid),base={...c.defaultMethod(d,p,aid),variantId:vid,delay:0,travel:0};
 for(const [override,label,expected]of [[{timing:'kills-hour',rate:80},'Measured kills/hour',80],[{timing:'task-minutes',rate:10},'Measured task duration',null],[{manualCombat:true,dps:2},'Manual/default DPS',2*v.multiplier*3600/v.hp]]){
  p.methods[aid+'::'+vid]={...base,...override};const row=c.compareAssignment(d,p,aid,'duradel').rows.find(r=>r.variantId===vid);
  assert.equal(row.available,true,row.reason);assert.equal(row.method.calculated,undefined);assert.equal(row.timingSource,label);near(row.killsPerHour,expected??row.kills*6);
 }
 p.combat.enabled=false;assert.match(c.withCalculatedTiming(p,v,base).combatNote,/Automatic combat timing is off/);
});
test('boss XP is counted in full hunt cycles and finite simulations using the calculated row time',()=>{
 const p=fixture(),original=d.masters.find(m=>m.id==='duradel'),entry=original.tasks.find(t=>t.id==='hellhounds'),master={...original,tasks:[{...entry,minimum:10,maximum:10}]},data={...d,masters:[...d.masters.filter(m=>m.id!==master.id),master]};
 p.strategy='none';p.goal={...p.goal,kind:'kills',quantity:3,targets:[{assignmentId:'hellhounds',variantId:'cerberus',priority:1}]};p.methods['hellhounds::cerberus']={...c.defaultMethod(d,p,'hellhounds'),variantId:'cerberus',delay:0,travel:0};p.simulation.trials=100;
 const plan=c.evaluate(data,master,p,[]),row=plan.rows.find(r=>r.id==='hellhounds');assert.ok(row.method.calculated);assert.ok(plan.slayerXpPerHour>0,plan.slayerXpReason);near(plan.slayerXpPerHour,690*3600/row.seconds);
 const result=c.simulate(data,plan,p);assert.equal(result.unresolved,0);near(result.meanSlayerXp,3*690);near(result.meanHours,3*row.seconds/3600);near(result.slayerXpPerHour,690*3600/row.seconds);
});
test('the actual comparison worker publishes Dark Ankou calculated rates rather than the former measured-method gate',()=>{
 const source=buildSync({entryPoints:['src/worker.ts'],bundle:true,write:false,format:'iife',platform:'browser'}).outputFiles[0].text,messages=[],self={postMessage:m=>messages.push(m)};
 vm.runInNewContext(source,{self,structuredClone,console});self.onmessage({data:{id:1,kind:'assignment-comparison',profile:fixture(),assignmentId:'ankou',masterId:'duradel'}});
 assert.equal(messages.at(-1).kind,'assignment-comparison');const row=messages.at(-1).result.rows.find(r=>r.variantId==='dark-ankou');assert.equal(row.available,true,row.reason);assert.ok(row.method.calculated);assert.ok(row.slayerXpPerHour>0);
});
