const test=require('node:test'),assert=require('node:assert/strict');
const c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs'),data=c.catalogue;
function profile(){
 const p=c.maxedProfile(data);p.assumeAllGear=false;p.bank=c.emptyBank();
 for(const id of [4151,11865,27660])p.bank.manual[id]=1;
 p.goal.targets=[{assignmentId:'hellhounds',variantId:'hellhound',priority:1}];
 return p;
}
function rows(p,id,assignment='hellhounds'){
 const master=data.masters.find(m=>m.id===id);
 return c.prepareRows(data,{...master,tasks:master.tasks.filter(t=>t.id===assignment)},p)[0];
}
function searches(fn){
 c.clearCombatCache();const keys=[];
 c.observeCombatCache((_,key)=>keys.push(key));
 try{fn(keys);}finally{c.observeCombatCache(undefined);c.clearCombatCache();}
}
test('six Hellhound masters need two searches and keep independent quantities and routes',()=>searches(keys=>{
 const p=profile(),original=structuredClone(p);
 const normal=rows(p,'nieve'),wild=rows(p,'krystilia'),konar=rows(p,'konar');
 for(const id of ['duradel','chaeldar','vannaka'])assert.equal(rows(p,id).method.calculated.dps,normal.method.calculated.dps);
 assert.equal(keys.length,2);assert.notEqual(normal.meanKills,wild.meanKills);
 assert.equal(normal.method.calculated.weaponId,4151);assert.equal(wild.method.calculated.weaponId,27660);
 assert.ok(wild.method.calculated.dps>normal.method.calculated.dps);assert.match(wild.method.location,/Wilderness/);
 for(const outcome of konar.locationOutcomes){
  assert.equal(outcome.row.method.calculated.dps,normal.method.calculated.dps);
  assert.ok(outcome.row.method.combatNote.includes(outcome.row.method.location));
 }
 const comparison=c.compareAssignment(data,p,'hellhounds','krystilia').rows.find(r=>r.variantId==='hellhound');
 assert.equal(comparison.location,wild.method.location);assert.equal(comparison.gear.dps,wild.method.calculated.dps);
 assert.deepEqual(p,original);
}));
test('the diary, stacking, task status and creature form separate only combat-relevant searches',()=>searches(keys=>{
 const p=profile();p.diaries.kourend=0;
 const record=g.GUIDE.records.hellhound,form=record.forms[0],state={...g.defaultGuideState(),variantId:record.id};
 const gear=(name,multi,stackSize,onTask=true,f=form)=>c.bestOwnedGear(p,record,f,{...state,onTask,stackSize},{name,multi,wilderness:false},'prayer');
 gear('Catacombs of Kourend',true,1);gear('Taverley Dungeon',false,9);assert.equal(keys.length,1);
 gear('Karuulm Slayer Dungeon',false);assert.equal(keys.length,2);
 gear('Catacombs of Kourend',true,8);gear('Another room',true,8);assert.equal(keys.length,3);
 gear('Another room',true,9);gear('Another room',true,9,false);gear('Another room',true,9,true,record.forms[1]);
 assert.equal(keys.length,6);
}));
test('Wilderness assignments use supported forms, honour explicit locations and reject unavailable routes',()=>{
 const p=profile(),wild=data.masters.find(m=>m.id==='krystilia');
 const all=c.prepareRows(data,wild,p);
 for(const row of all.filter(r=>r.id!=='boss'))assert.ok(row.method.location&&!row.methodReason,row.id+' '+row.methodReason);
 for(const [id,level] of [['ent',101],['skeleton',22],['zombie',18],['greater-nechryael',200]]){
  const row=all.find(r=>r.variant.id===id);assert.ok(row.method.calculated.dps>0);assert.ok(row.method.combatNote.includes('level '+level));
 }
 const method=p.methods.hellhounds={...c.defaultMethod(data,p,'hellhounds'),variantId:'hellhound',location:'Wilderness Slayer Cave'};
 const cave=rows(p,'krystilia');assert.match(cave.method.combatNote,/level 136/);assert.equal(cave.method.location,method.location);
 method.location='Taverley Dungeon';const invalid=rows(p,'krystilia');assert.match(invalid.methodReason,/Wilderness/);assert.equal(invalid.targetFraction,0);assert.equal(invalid.method.calculated,undefined);
 method.location='';p.restrictBasicAccess=true;
 for(const name of ['Wilderness Slayer Cave','Outside of the Wilderness Resource Area'])c.setLocationAccess(p,'location:'+name,false);
 const blocked=rows(p,'krystilia');assert.equal(blocked.targetFraction,0);assert.equal(blocked.method.calculated,undefined);
});

test('comparison gear and timing follow an explicit non-default form without moving an invalid Konar choice',()=>{
 const p=profile();
 p.methods.hellhounds={...c.defaultMethod(data,p,'hellhounds'),variantId:'hellhound',location:'Wilderness Slayer Cave'};
 const compare=id=>c.compareAssignment(data,p,'hellhounds',id).rows.find(r=>r.variantId==='hellhound');
 const normal=compare('duradel'),wild=compare('krystilia'),konar=compare('konar');
 assert.equal(normal.location,'Wilderness Slayer Cave');
 assert.equal(normal.gear.loadout.weapon,27660);
 assert.equal(normal.gear.loadout.weapon,normal.method.calculated.weaponId);
 assert.equal(normal.gear.dps,wild.gear.dps);
 assert.equal(konar.available,false);
 assert.equal(konar.location,'Wilderness Slayer Cave');
 assert.match(konar.reason,/not a legal assignment location/);
 assert.equal(konar.gear,undefined);
});
