import {build} from 'esbuild';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const dir='.desktop-build/verification/weapon-ranking-audit';await mkdir(dir,{recursive:true});
const compiled=await build({stdin:{resolveDir:process.cwd(),loader:'ts',contents:`
 import {catalogue,maxedProfile} from './src/core';
 import {GUIDE,guideForm,defaultGuideState,selectedLocation,rankLocations,fightPlan} from './src/guide/model';
 import {bestOwnedGear,clearCombatCache,requirementSlots} from './src/combat/optimise';
 import {calculateCombat,combatStyles} from './src/combat/calculate';
 import {availableItems} from './src/combat/availability';
 import {equipmentItem,itemForLabel} from './src/combat/equipment';
 import {applyAreaDamage} from './src/combat/area-damage';
 import {weaponSupportsFamily} from './src/combat/weapon-family';
 import {Calc,canonicalId} from './vendor/osrs-dps/runtime.js';
 export function probe(){
  const p=maxedProfile(catalogue);Object.assign(p.combat,{potions:'standard',prayer:'unlocked',piety:true,rigour:true,augury:true,markOfDarkness:true});
  const output=[];
  for(const [id,family,weapon,locationName,stack]of [
   ['cerberus','melee','Soulreaper axe','',undefined],['abyssal-demon','melee','Soulreaper axe','',undefined],
   ['dust-devil','ranged','Venator bow','Catacombs of Kourend',8],
   ['dust-devil','ranged','Black chinchompa','Catacombs of Kourend',8],
   ['dust-devil','magic','Kodai wand','Catacombs of Kourend',8],
   ['abyssal-demon','magic','Kodai wand','Catacombs of Kourend',8],
   ['greater-nechryael','magic','Kodai wand','Catacombs of Kourend',8],
   ['smoke-devil','magic','Kodai wand','Smoke Devil Dungeon',9],
   ['cerberus','magic','Purging staff','',undefined],['kraken','magic',"Tumeken's shadow",'',undefined],
   ['kurask','ranged','Rune crossbow','',undefined],['turoth','ranged','Rune crossbow','',undefined],
   ['aberrant-spectre','magic','Twinflame staff','',undefined],['dust-devil','melee','Hallowfell','Catacombs of Kourend',8],
   ['aviansie','melee','Noxious halberd','',undefined],['turoth','magic','Staff of the Dead','',undefined],
   ['amoxliatl','melee','Obligator','',undefined],['cerberus','melee','Obligator','',undefined],
   ['cerberus','melee',"Inquisitor's mace",'',undefined],['amoxliatl','magic',"Zorya's tome",'',undefined],
   ['sulphur-nagua','melee','Dual macuahuitl','',undefined],
   ['scorpia','melee','Ursine chainmace','',undefined],['lava-dragon','melee','Ursine chainmace','',undefined],
   ['vampyre-juvinate','melee','Sunspear','',undefined],
   ['porazdir','magic','Accursed sceptre (a)','',undefined],['porazdir','magic','Staff of the Dead','',undefined]
  ]){
   globalThis.__soulStacks=0;globalThis.__saturated=false;globalThis.__zeal=false;globalThis.__allowSpecWarnings=false;
   const record=GUIDE.records[id],state={...defaultGuideState(),variantId:id,formId:record.forms.find(f=>f.label===locationName)?.id||record.defaultForm,location:locationName,approach:family+'-prayer'},form=guideForm(record,state);
   const location=(locationName?rankLocations(record,form,state,p).find(l=>l.name.includes(locationName)):undefined)||selectedLocation(record,form,state,p);
   const base=itemForLabel(weapon),item=availableItems(p).find(i=>canonicalId(i.id)===canonicalId(base.id))||base;
   p.gearOverrides={[id]:{[family]:{weapon:item.id}}};clearCombatCache();
   const normal=bestOwnedGear(p,record,form,state,location);
   const pack=r=>({supported:r.supported,reason:r.reason,dps:r.dps,aggregate:r.aggregateDps,targets:r.targets,max:r.maxHit,accuracy:r.hitChance,style:r.style,spell:r.spell,loadout:r.loadout});
   const changes={};
   if(weapon==='Ursine chainmace'){
    const direct=calculateCombat(p,record,form,normal.loadout,normal.style,normal.spell,true,false,false);
    changes.withoutWilderness=pack(direct);
   }
   if(id==='porazdir'){
    changes.requiredGodSpell=pack(calculateCombat(p,record,form,normal.loadout,normal.style,'Flames of Zamorak',true,true,false));
   }
   if(weapon==='Soulreaper axe'){
    globalThis.__soulStacks=5;clearCombatCache();changes.fiveStacks=pack(bestOwnedGear(p,record,form,state,location));globalThis.__soulStacks=0;
   }
   if(['Obligator',"Inquisitor's mace"].includes(weapon)){
    globalThis.__zeal=true;clearCombatCache();changes.zeal=pack(bestOwnedGear(p,record,form,state,location));globalThis.__zeal=false;
   }
   if(weapon==="Zorya's tome"){
    globalThis.__allowSpecWarnings=true;clearCombatCache();changes.normalAttackOnly=pack(bestOwnedGear(p,record,form,state,location));globalThis.__allowSpecWarnings=false;
   }
   if(id==='sulphur-nagua'){
    for(const [slot,label]of [['head','Blood Moon helm'],['body','Blood Moon chestplate'],['legs','Blood Moon tassets']]){
     const base=itemForLabel(label);p.gearOverrides[id][family][slot]=availableItems(p).find(i=>canonicalId(i.id)===canonicalId(base.id)).id;
    }
    clearCombatCache();changes.bloodMoonSet=pack(bestOwnedGear(p,record,form,state,location));
   }
   if(['kurask','turoth'].includes(id)&&family==='ranged'){
    p.gearOverrides[id][family].ammo=itemForLabel('Amethyst broad bolts').id;
    clearCombatCache();changes.broadBolts=pack(bestOwnedGear(p,record,form,state,location));
   }
   if(weapon==='Twinflame staff'){
    const caster=itemForLabel('Harmonised Nightmare staff');p.gearOverrides[id][family].weapon=caster.id;clearCombatCache();
    const baseGear=normal.supported?normal.loadout:bestOwnedGear(p,record,form,state,location).loadout;
    const direct=combatStyles(item.id).filter(s=>s.type==='magic'&&s.stance==='Autocast').flatMap(style=>['Wind Wave','Wind Blast'].map(spell=>calculateCombat(p,record,form,{...baseGear,weapon:item.id},style,spell,true,false,false))).filter(r=>r.supported).sort((a,b)=>b.dps-a.dps)[0];
    if(direct)changes.manualWave=pack(direct);
    p.gearOverrides[id][family].weapon=item.id;
   }
   if(id==='aviansie'){
    const generic=GUIDE.records['aberrant-spectre'],genericState={...state,variantId:generic.id,formId:generic.defaultForm};
    p.gearOverrides={[generic.id]:{melee:{weapon:item.id}}};clearCombatCache();
    const gear=bestOwnedGear(p,generic,guideForm(generic,genericState),genericState).loadout;
    const direct=combatStyles(item.id).filter(s=>['stab','slash'].includes(s.type)).map(s=>calculateCombat(p,record,form,gear,s,null,true,false,false)).filter(r=>r.supported).sort((a,b)=>b.dps-a.dps)[0];
    if(direct)changes.engineHalberd=pack(direct);
    p.gearOverrides={[id]:{[family]:{weapon:item.id}}};
   }
   if(id==='turoth'&&family==='magic'){
    p.gearOverrides[id][family].weapon=itemForLabel("Slayer's staff (e)").id;clearCombatCache();
    const gear=bestOwnedGear(p,record,form,state,location).loadout;
    const direct=combatStyles(item.id).filter(s=>s.type==='magic').map(s=>calculateCombat(p,record,form,{...gear,weapon:item.id},s,'Magic Dart',true,false,false)).filter(r=>r.supported).sort((a,b)=>b.dps-a.dps)[0];
    if(direct)changes.engineDart=pack(direct);
    p.gearOverrides[id][family].weapon=item.id;
   }
   if(weapon==='Purging staff'){
    p.combat.markOfDarkness=false;clearCombatCache();changes.withoutMark=pack(bestOwnedGear(p,record,form,state,location));p.combat.markOfDarkness=true;
   }
   if(stack){changes.override=pack(applyAreaDamage(normal,record,location,stack));}
   if(family==='magic'&&normal.supported){
    globalThis.__saturated=true;clearCombatCache();changes.saturatedHeart=pack(bestOwnedGear(p,record,form,state,location));globalThis.__saturated=false;
   }
   output.push({id,family,weapon,location:location?.name,multi:location?.multi,normal:pack(normal),...changes});
  }
  return {cases:output};
 }
`},bundle:true,write:false,format:'esm',platform:'node',target:'node20',plugins:[{name:'audit-inputs-only',setup(b){b.onLoad({filter:/[/\\]combat[/\\]calculate\.ts$/},async a=>({loader:'ts',contents:(await readFile(a.path,'utf8')).replace('soulreaperStacks:0','soulreaperStacks:globalThis.__soulStacks||0').replace("family==='ranged'?7:4","family==='ranged'?7:globalThis.__saturated?8:4").replace('prayers.push(13)','prayers.push(globalThis.__zeal?21:13)').replace('const issues=calc.userIssues.filter(','const issues=calc.userIssues.filter(issue=>!(globalThis.__allowSpecWarnings&&/special attack/.test(issue.message))).filter(')}));}}]});
await writeFile(dir+'/probe.mjs',compiled.outputFiles[0].text);
const {probe}=await import(pathToFileURL(process.cwd()+'/'+dir+'/probe.mjs'));
const result=probe(),find=(id,weapon)=>result.cases.find(c=>c.id===id&&c.weapon===weapon);
for(const id of ['cerberus','abyssal-demon'])assert.ok(find(id,'Soulreaper axe').fiveStacks.dps>find(id,'Soulreaper axe').normal.dps);
for(const weapon of ['Venator bow','Black chinchompa','Hallowfell'])assert.equal(find('dust-devil',weapon).override.aggregate,find('dust-devil',weapon).normal.dps);
for(const id of ['abyssal-demon','greater-nechryael'])assert.ok(Math.abs(find(id,'Kodai wand').override.aggregate-8*find(id,'Kodai wand').normal.dps)<1e-9);
for(const id of ['turoth','kurask']){assert.equal(find(id,'Rune crossbow').normal.supported,false);assert.ok(find(id,'Rune crossbow').broadBolts.dps>0);}
assert.ok(find('aberrant-spectre','Twinflame staff').manualWave.dps>find('aberrant-spectre','Twinflame staff').normal.dps);
assert.ok(find('aviansie','Noxious halberd').engineHalberd.dps>0);
assert.ok(find('turoth','Staff of the Dead').engineDart.dps>0);
assert.ok(find('cerberus','Purging staff').normal.dps>find('cerberus','Purging staff').withoutMark.dps);
assert.ok(find('kraken',"Tumeken's shadow").saturatedHeart.dps>find('kraken',"Tumeken's shadow").normal.dps);
for(const id of ['amoxliatl','cerberus'])assert.ok(find(id,'Obligator').zeal.dps>find(id,'Obligator').normal.dps);
assert.ok(find('cerberus',"Inquisitor's mace").zeal.dps>find('cerberus',"Inquisitor's mace").normal.dps);
assert.equal(find('amoxliatl',"Zorya's tome").normal.supported,false);
assert.ok(find('amoxliatl',"Zorya's tome").normalAttackOnly.dps>0);
assert.ok(find('sulphur-nagua','Dual macuahuitl').bloodMoonSet.dps>find('sulphur-nagua','Dual macuahuitl').normal.dps);
for(const id of ['scorpia','lava-dragon'])assert.ok(find(id,'Ursine chainmace').normal.dps>find(id,'Ursine chainmace').withoutWilderness.dps);
for(const [id,weapon]of [['scorpia','Ursine chainmace'],['lava-dragon','Ursine chainmace'],['vampyre-juvinate','Sunspear']]){
 const original=JSON.parse(await readFile(dir+'/'+id+'.json','utf8')).rows.find(r=>r.family==='melee');
 assert.ok(find(id,weapon).normal.dps>original.winner.dps);
}
assert.notEqual(find('porazdir','Accursed sceptre (a)').normal.spell,'Flames of Zamorak');
assert.equal(find('porazdir','Accursed sceptre (a)').requiredGodSpell.supported,false);
assert.ok(find('porazdir','Staff of the Dead').requiredGodSpell.dps>0);
result.checks='30 focused assertions passed; known gaps reproduced, not corrected';
await writeFile(dir+'/mechanics.json',JSON.stringify(result,null,2));
console.log(JSON.stringify(result));
