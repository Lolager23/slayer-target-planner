const test=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs'),d=c.catalogue;
const item=name=>{const i=c.itemForLabel(name);assert.ok(i,name);return i;};
const all=comparison=>[...comparison.rows,...comparison.outclassed||[]];
function fixture(names,variant='basilisk-knight',family='melee'){
 const p=c.maxedProfile(d);p.assumeAllGear=false;p.bank=c.emptyBank();p.combat={...c.defaultCombat(),enabled:true};
 for(const name of names)p.bank.manual[item(name).id]=1;
 const record=g.GUIDE.records[variant],state={...g.defaultGuideState(),variantId:variant,formId:record.defaultForm,approach:family+'-prayer'},form=g.guideForm(record,state),location=g.selectedLocation(record,form,state,p);
 const best=()=>c.bestOwnedGear(p,record,form,state,location);
 const choose=(name,slot='shield')=>c.selectCreatureGear(d,p,state,best(),{family,slot,id:item(name).id});
 return {p,record,state,form,location,best,choose,family};
}
function ui(file){const m={exports:{}},source=buildSync({entryPoints:[file],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text;new Function('module','exports',source)(m,m.exports);return m.exports;}

test('mirror-shield overrides persist only for the chosen creature/style and reset restores protection',()=>{
 const t=fixture(['Abyssal whip','Mirror shield','Dragon defender']),safe=t.best(),original=structuredClone(t.p);
 assert.equal(safe.loadout.shield,item('Mirror shield').id);assert.deepEqual(safe.equipmentWarnings,[]);
 const comparison=c.compareOwnedSlot(t.p,t.state,safe,'shield'),defender=all(comparison).find(row=>row.id===item('Dragon defender').id);
 assert.ok(defender.dps>0);assert.match(defender.equipmentWarnings.join(' '),/Basilisk Knight.*Jormungand.*Dragon defender.*Mirror shield/);
 assert.deepEqual(t.p,original,'inspection must not change the character');t.choose('Dragon defender');
 const result=t.best();assert.equal(result.loadout.shield,item('Dragon defender').id);assert.equal(result.dps,defender.dps);assert.ok(result.equipmentWarnings.length);
 assert.equal(t.p.gearOverrides[t.record.id].magic,undefined);assert.equal(t.p.gearOverrides.basilisk,undefined);
 const imported=c.importProfiles(d,c.exportProfiles([t.p],t.p.id)).profiles[0];
 const restored=c.bestOwnedGear(imported,t.record,t.form,t.state,t.location);assert.equal(restored.loadout.shield,result.loadout.shield);assert.deepEqual(restored.equipmentWarnings,result.equipmentWarnings);
 c.resetCreatureGear(t.p,t.record.id,'melee');assert.equal(t.best().loadout.shield,safe.loadout.shield);assert.deepEqual(t.best().equipmentWarnings,[]);
});

test('missing required gear exposes selectable alternatives without automatically choosing an unsafe setup',()=>{
 const t=fixture(['Abyssal whip','Dragon defender']),missing=t.best();assert.equal(missing.supported,false);assert.equal(missing.missingEquipment,'shield');
 const row=all(c.compareOwnedSlot(t.p,t.state,missing,'shield')).find(row=>row.id===item('Dragon defender').id);
 assert.ok(row.dps>0);assert.equal(row.delta,null);assert.ok(row.equipmentWarnings.length);
 t.choose('Dragon defender');assert.equal(t.best().supported,true);assert.equal(t.best().loadout.shield,row.id);
 const {renderOwnedGear}=ui('src/ui/combat-gear.ts');
 const html=renderOwnedGear(t.p,t.record,t.form,t.state,t.location,{styles:{melee:missing}});
 assert.match(html,/Click the missing gear slot/);assert.match(html,/data-gear-slot="shield" data-gear-family="melee"/);
});

test('an explicitly chosen two-handed weapon can bypass a missing shield and returning to one hand restores the rule',()=>{
 const t=fixture(['Saradomin godsword','Abyssal whip']),missing=t.best();
 const row=all(c.compareOwnedSlot(t.p,t.state,missing,'weapon',{rebuildWeapons:true})).find(row=>row.id===item('Saradomin godsword').id);
 assert.ok(row.dps>0);assert.match(row.equipmentWarnings.join(' '),/Empty Off-hand.*Mirror shield/);
 t.choose('Saradomin godsword','weapon');const result=t.best();assert.equal(result.supported,true);assert.equal(result.dps,row.dps);assert.equal(result.loadout.shield,undefined);
 const whip=all(c.compareOwnedSlot(t.p,t.state,result,'weapon',{rebuildWeapons:true})).find(row=>row.id===item('Abyssal whip').id);
 assert.equal(whip.dps,null);assert.ok(whip.pendingEquipment);t.choose('Abyssal whip','weapon');assert.equal(t.best().missingEquipment,'shield');
});

test('head, neck and boot protection can be manually replaced without weakening automatic selection',()=>{
 for(const [variant,required,replacement,slot] of [['dust-devil','Facemask','Neitiznot faceguard','head'],['cave-horror','Witchwood icon','Amulet of torture','neck'],['killerwatt','Insulated boots','Dragon boots','feet']]){
  const t=fixture(['Abyssal whip',required,replacement],variant),safe=t.best();assert.equal(safe.supported,true,safe.reason);assert.equal(item(required).id,safe.loadout[slot]);
  t.choose(replacement,slot);const r=t.best();assert.equal(r.supported,true,r.reason);assert.equal(r.loadout[slot],item(replacement).id);assert.ok(r.equipmentWarnings.some(w=>w.includes(t.record.name)&&w.includes(required)),variant);
 }
});

test('multiple missing set pieces can be resolved one at a time without inventing interim DPS',()=>{
 const names=['Rune crossbow','Runite bolts','Rune full helm',"Black d'hide body","Black d'hide chaps",'Barrows gloves','Ranger boots'];
 const t=fixture(names,'lizardman-shaman','ranged');
 for(const [slot,name] of [['head','Rune full helm'],['body',"Black d'hide body"],['legs',"Black d'hide chaps"],['hands','Barrows gloves'],['feet','Ranger boots']]){
  const before=t.best();assert.equal(before.missingEquipment,slot);const row=all(c.compareOwnedSlot(t.p,t.state,before,slot)).find(row=>row.id===item(name).id);
  if(slot!=='feet'){assert.equal(row.dps,null);assert.equal(row.pendingEquipment,true);}
  t.choose(name,slot);
 }
 const result=t.best();assert.equal(result.supported,true,result.reason);assert.equal(result.equipmentWarnings.length,5);
});

test('warnings appear before selection and beside combat metrics and hunter timing',()=>{
 const t=fixture(['Abyssal whip','Mirror shield','Dragon defender']),safe=t.best(),inspector=ui('src/ui/gear-inspector.ts');
 const comparison=c.compareOwnedSlot(t.p,t.state,safe,'shield'),defaultHtml=inspector.renderGearComparison(comparison,true);
 assert.match(defaultHtml,/data-gear-overrides/);assert.ok(!defaultHtml.includes('data-gear-pick="'+item('Dragon defender').id+'"'));
 const html=inspector.renderGearComparison(comparison,true,{showEquipmentOverrides:true});
 assert.match(html,/notice error.*?Equipment warning/s);assert.match(html,/>Use anyway<\/button>/);assert.match(html,/missing-equipment penalties/);
 t.choose('Dragon defender');const result=t.best(),metrics=ui('src/ui/combat-gear.ts').renderCombatMetrics(result);
 assert.ok(metrics.indexOf('Equipment warning')<metrics.indexOf('Calculated combat metrics'));assert.match(metrics,/Mirror shield/);
 const aid=t.record.assignmentIds[0],method=c.calculateMethodPreview(d,t.p,aid,t.record.id);
 assert.ok(method.calculated);assert.ok(method.calculated.equipmentWarnings.length);assert.match(method.combatNote,/Equipment warning.*Basilisk Knight/);
 const status=ui('src/ui/method-combat.ts').renderMethodCombatStatus(t.p,method,{pending:false,resolved:method,percent:100,current:t.record.name});
 assert.match(status,/notice error.*?Equipment warning/s);
});

test('manual overrides still enforce ownership, skills, ammunition and physical slot compatibility',()=>{
 const t=fixture(['Abyssal whip','Mirror shield','Dragon defender']);t.p.levels.defence=30;
 assert.throws(()=>t.choose('Dragon defender'),/cannot be used/);assert.throws(()=>t.choose('Rune kiteshield'),/cannot be used/);
 assert.throws(()=>t.choose('Abyssal whip','shield'),/cannot be used/);
 const r=fixture(['Rune crossbow','Runite bolts','Mirror shield','Adamant javelin'],'basilisk-knight','ranged');
 assert.throws(()=>r.choose('Adamant javelin','ammo'),/cannot be used/);
});

test('override alternatives default to hidden, including inside outclassed gear lists',()=>{
 const t=fixture(['Abyssal whip','Mirror shield','Dragon defender']),comparison=c.compareOwnedSlot(t.p,t.state,t.best(),'shield'),renderer=ui('src/ui/gear-inspector.ts');
 const defender=all(comparison).find(row=>row.id===item('Dragon defender').id);assert.equal(defender.requiresEquipmentOverride,true);
 const selected=all(comparison).find(row=>row.selected);assert.equal(selected.requiresEquipmentOverride,false);
 for(const source of [comparison,{...comparison,rows:[selected],outclassed:[defender]}]){
  const hidden=renderer.renderGearComparison(source,true);assert.match(hidden,/<input type="checkbox" data-gear-overrides\s*>/);assert.doesNotMatch(hidden,new RegExp('data-gear-pick="'+defender.id+'"'));
  const shown=renderer.renderGearComparison(source,true,{showEquipmentOverrides:true});assert.match(shown,/<input type="checkbox" data-gear-overrides checked>/);assert.ok(shown.includes('data-gear-pick="'+defender.id+'"'));assert.match(shown,/Equipment warning/);
 }
});

test('current overrides stay visible while unrelated gear warnings do not hide ordinary slot choices',()=>{
 const t=fixture(['Abyssal whip','Mirror shield','Dragon defender','Rune kiteshield','Proselyte hauberk',"Torag's platebody"]);t.choose('Dragon defender');
 const renderer=ui('src/ui/gear-inspector.ts'),result=t.best(),shields=c.compareOwnedSlot(t.p,t.state,result,'shield'),html=renderer.renderGearComparison(shields,true);
 assert.ok(html.includes('data-gear-pick="'+item('Dragon defender').id+'"'));assert.match(html,/Equipment warning/);assert.doesNotMatch(html,new RegExp('data-gear-pick="'+item('Rune kiteshield').id+'"'));
 const body=c.compareOwnedSlot(t.p,t.state,result,'body');assert.ok(body.rows.every(row=>row.equipmentWarnings.length&&!row.requiresEquipmentOverride));
 const bodyHtml=renderer.renderGearComparison(body,true);assert.doesNotMatch(bodyHtml,/data-gear-overrides/);assert.ok(bodyHtml.includes('data-gear-pick="'+item('Proselyte hauberk').id+'"'));
});

test('two-handed shield overrides are gated and missing gear pickers explain the opt-in',()=>{
 const t=fixture(['Abyssal whip','Mirror shield','Saradomin godsword']),renderer=ui('src/ui/gear-inspector.ts'),weapons=c.compareOwnedSlot(t.p,t.state,t.best(),'weapon',{rebuildWeapons:true});
 const sword=all(weapons).find(row=>row.id===item('Saradomin godsword').id);assert.equal(sword.requiresEquipmentOverride,true);
 assert.doesNotMatch(renderer.renderGearComparison(weapons,true),new RegExp('data-gear-pick="'+sword.id+'"'));
 const missing=fixture(['Abyssal whip','Dragon defender']),comparison=c.compareOwnedSlot(missing.p,missing.state,missing.best(),'shield');
 assert.match(renderer.renderGearComparison(comparison,true),/Enable the checkbox above to review overrides/);assert.match(renderer.renderGearComparison(comparison,true,{showEquipmentOverrides:true}),/Use anyway/);
 const normal=fixture(['Abyssal whip','Saradomin godsword'],'hellhound'),ordinary=c.compareOwnedSlot(normal.p,normal.state,normal.best(),'weapon');assert.ok(all(ordinary).every(row=>!row.requiresEquipmentOverride));assert.doesNotMatch(renderer.renderGearComparison(ordinary,true),/data-gear-overrides/);
});
