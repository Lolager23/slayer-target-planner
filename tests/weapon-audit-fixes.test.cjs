const test=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs');
const item=name=>{const i=c.itemForLabel(name);assert.ok(i,name);return i;};
function setup(names,id='hellhound',family='melee',location=''){
 const p=c.maxedProfile(c.catalogue);p.assumeAllGear=false;p.bank=c.emptyBank();p.combat={...c.defaultCombat(),enabled:true};
 for(const name of names)p.bank.manual[item(name).id]=1;
 const record=g.GUIDE.records[id],form=(location?record.forms.find(f=>f.label===location):undefined)||record.forms.find(f=>f.id===record.defaultForm);
 const state={...g.defaultGuideState(),variantId:id,formId:form.id,location,approach:family+'-tank'};
 return {p,record,form,state,get location(){return g.selectedLocation(record,form,state,p);},best(){return c.bestOwnedGear(p,record,form,state,this.location);}};
}
function direct(t,weapon,spell=null,extra={}){
 const style=c.combatStyles(item(weapon).id).find(s=>s.type===(spell?'magic':t.state.approach.split('-')[0]==='ranged'?'ranged':'crush')&&!/defensive|longrange/i.test(s.stance))||c.combatStyles(item(weapon).id)[0];
 return c.calculateCombat(t.p,t.record,t.form,{weapon:item(weapon).id,...extra},style,spell,true,c.isWildernessCombat(t.record,t.location),false);
}
function moduleAt(path){const m={exports:{}};new Function('module','exports',buildSync({entryPoints:[path],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text)(m,m.exports);return m.exports;}

test('leafy creatures select required broad ammunition before stronger ordinary ammunition is pruned',()=>{
 for(const id of ['turoth','kurask'])for(const [weapon,ammo,other]of [['Rune crossbow','Amethyst broad bolts','Runite bolts'],['Magic shortbow (i)','Broad arrows','Amethyst arrows']]){
  const t=setup([weapon,ammo,other],id,'ranged'),r=t.best();assert.ok(r.supported,r.reason);assert.equal(r.loadout.ammo,item(ammo).id);
  const rows=c.compareOwnedSlot(t.p,t.state,r,'weapon').rows.filter(row=>row.id===item(weapon).id);assert.ok(rows.some(row=>row.dps>0));assert.ok(rows.every(row=>row.ammoId===item(ammo).id||weapon.includes('shortbow')));
 }
});
test('Magic Dart works with Staff of the Dead without allowing ordinary spells against leafy creatures',()=>{
 const t=setup(['Staff of the Dead'],'turoth','magic'),r=t.best();assert.ok(r.supported,r.reason);assert.equal(r.spell,'Magic Dart');assert.equal(direct(t,'Staff of the Dead','Fire Surge').supported,false);
});
test('Porazdir only admits Flames of Zamorak, including the autocasting sceptre variant',()=>{
 const t=setup(['Accursed sceptre (a)','Trident of the seas','Purging staff'],'porazdir','magic'),r=t.best();
 assert.ok(r.supported,r.reason);assert.equal(r.spell,'Flames of Zamorak');assert.equal(r.loadout.weapon,item('Accursed sceptre (a)').id);
 for(const [weapon,spell]of [['Trident of the seas',null],['Purging staff','Dark Demonbane']]){const value=direct(t,weapon,spell);assert.equal(value.supported,false);assert.match(value.reason,/Flames of Zamorak/);}
 for(const row of c.compareOwnedSlot(t.p,t.state,r,'weapon').rows.filter(row=>row.dps!==null&&!row.selected))assert.match(row.reason,/Flames of Zamorak/);
});
test('Twinflame retains compatible lower spell tiers and evaluates their passive rather than always choosing Surge',()=>{
 const t=setup(['Twinflame staff','Slayer helmet (i)'],'aberrant-spectre','magic');
 const choices=c.candidateSpells(t.p,item('Twinflame staff'),t.record);for(const spell of ['Wind Bolt','Wind Blast','Wind Wave','Wind Surge'])assert.ok(choices.includes(spell));
 const r=t.best(),surge=c.calculateCombat(t.p,t.record,t.form,r.loadout,r.style,'Wind Surge',true,false,false);
 assert.ok(r.supported,r.reason);assert.match(r.spell,/Bolt|Blast|Wave/);assert.ok(r.dps>surge.dps);
});
test('flying creatures allow halberd reach but ordinary melee is still rejected',()=>{
 const t=setup(['Noxious halberd','Abyssal whip'],'aviansie'),r=t.best();assert.ok(r.supported,r.reason);assert.equal(r.loadout.weapon,item('Noxious halberd').id);
 assert.equal(direct(t,'Abyssal whip').supported,false);
});
test('lit lantern protection uses the equipment version and keeps two-handed weapons out',()=>{
 const t=setup(['Abyssal whip','Noxious halberd'],'harpie-bug-swarm');t.p.bank.manual[7053]=1;const r=t.best();assert.ok(r.supported,r.reason);assert.equal(r.loadout.shield,7053);assert.equal(r.loadout.weapon,item('Abyssal whip').id);
 delete t.p.bank.manual[7053];t.p.bank.manual[7051]=1;assert.equal(t.best().supported,false);
});
test('gryphon protection belongs to the cape slot and is not required for ordinary gryphons',()=>{
 const ordinary=setup(['Abyssal whip'],'gryphon');assert.ok(ordinary.best().supported,ordinary.best().reason);
 const t=setup(['Abyssal whip','Dragon defender','Tortugan shield'],'shellbane-gryphon'),r=t.best();assert.ok(r.supported,r.reason);assert.equal(r.loadout.cape,item('Tortugan shield').id);assert.equal(r.loadout.shield,item('Dragon defender').id);
 delete t.p.bank.manual[item('Tortugan shield').id];assert.match(t.best().reason,/Tortugan shield/);
});
test('passive weapons remain candidates regardless of raw-stat position',()=>{
 const {specialistWeapon}=moduleAt('src/combat/encounter-weapons.ts');
 for(const name of ['Obligator','Ursine chainmace','Sunspear','Twinflame staff','Venator bow','Hallowfell','Soulreaper axe','Dual macuahuitl','Noxious halberd','Black chinchompa'])assert.equal(specialistWeapon(item(name)),true,name);
 assert.equal(specialistWeapon(item('Abyssal whip')),false);
 const t=setup(['Ursine chainmace','Abyssal whip'],'scorpia');const r=t.best();assert.ok(r.supported,r.reason);assert.equal(r.loadout.weapon,item('Ursine chainmace').id);
});
test('normal Zorya and Rondache attacks are usable without treating unsupported normal effects as safe',()=>{
 const magic=setup(["Zorya's tome"],'amoxliatl','magic'),r=magic.best();assert.ok(r.supported,r.reason);assert.match(r.notes.join(' '),/special-attack effects are excluded/);
 const melee=setup(['Abyssal whip','Rondache']),v=melee.best();assert.ok(v.supported,v.reason);assert.equal(v.loadout.shield,item('Rondache').id);
 const {specialOnlyIssue}=moduleAt('src/combat/engine-issues.ts');assert.equal(specialOnlyIssue({type:'equipment_slot_weapon_unsupported_effect',message:'Unknown normal passive'},"Zorya's tome"),false);
 assert.equal(specialOnlyIssue({type:'equipment_slot_shield_unsupported_effect',message:"The Rondache's special attack is not yet implemented."},undefined,'Dragon defender'),false);
});
test('Zeal, maintained Soulreaper stacks and saturated heart are explicit validated combat inputs',()=>{
 const t=setup(['Soulreaper axe']);t.p.combat={...t.p.combat,prayer:'unlocked',piety:true,soulreaperStacks:0};const zero=direct(t,'Soulreaper axe');
 t.p.combat.soulreaperStacks=5;const five=direct(t,'Soulreaper axe');assert.ok(five.dps>zero.dps);assert.match(five.notes.join(' '),/5 maintained stacks/);
 t.p.combat.zeal=true;const zeal=direct(t,'Soulreaper axe');assert.ok(zeal.dps>five.dps);
 for(const [skill,level]of [['prayer',83],['attack',74],['strength',74],['defence',69]]){const base=t.p.levels[skill];t.p.levels[skill]=level;t.p.combat.zeal=true;const on=direct(t,'Soulreaper axe');t.p.combat.zeal=false;assert.equal(on.dps,direct(t,'Soulreaper axe').dps,skill);t.p.levels[skill]=base;}
 const m=setup(['Trident of the seas'],'kraken','magic');m.p.combat.potions='standard';const standard=m.best();m.p.combat.potions='saturated-heart';assert.ok(m.best().dps>standard.dps);
 const old=c.defaultCombat();delete old.zeal;delete old.soulreaperStacks;assert.equal(c.validateCombat(old).soulreaperStacks,5);assert.equal(c.validateCombat(old).zeal,false);
 assert.equal(c.validateCombat({...c.defaultCombat(),soulreaperStacks:0}).soulreaperStacks,0);for(const n of [-1,6,.5])assert.throws(()=>c.validateCombat({...c.defaultCombat(),soulreaperStacks:n}));
 const round=c.importProfiles(c.catalogue,c.exportProfiles([t.p],t.p.id)).profiles[0];assert.equal(round.combat.soulreaperStacks,5);
});
test('chinchompas use reviewed pods while secondary-hit weapons disclose their remaining limitation',()=>{
 const t=setup(['Black chinchompa','Slayer helmet (i)'],'dust-devil','ranged','Catacombs of Kourend'),r=t.best();assert.ok(r.supported,r.reason);assert.equal(r.targets,8);assert.equal(r.aggregateDps,r.dps*8);assert.equal(r.effectiveTtk,r.ttk/8);
 const single=c.applyAreaDamage(r,t.record,{...t.location,multi:false},9);assert.equal(single.targets,1);assert.equal(single.aggregateDps,r.dps);
 const v=setup(['Venator bow','Amethyst arrows','Slayer helmet (i)'],'dust-devil','ranged','Catacombs of Kourend').best();assert.match(v.notes.join(' '),/two bounces/);assert.equal(v.targets,3);assert.ok(v.aggregateDps>v.dps*2);
 t.p.methods['dust devils']={...c.defaultMethod(c.catalogue,t.p,'dust devils'),variantId:'dust-devil',location:'Catacombs of Kourend',combatStyle:'ranged',delay:2};
 const method=c.withCalculatedTiming(t.p,c.catalogue.variants.find(v=>v.id==='dust-devil'),t.p.methods['dust devils']);assert.equal(method.calculated.targets,8);assert.equal(method.calculated.dps,r.aggregateDps);assert.equal(c.combatSeconds(1,method,0),r.ttk+2);assert.equal(c.combatSeconds(16,method,0),2*(r.ttk+2));
});
test('mixed Slayer/crystal and Blood Moon seeds compete against their fully pinned equivalent',()=>{
 for(const [id,family,weapon,armour]of [['sarachnis','ranged','Bow of Faerdhinen',['Slayer helmet (i)','Crystal body','Crystal legs']],['sulphur-nagua','melee','Dual macuahuitl',['Blood Moon helm','Blood Moon chestplate','Blood Moon tassets']]]){
  const t=setup([weapon,...armour],id,family);t.p.assumeAllGear=true;t.p.combat={...t.p.combat,potions:'standard',prayer:'unlocked',piety:true,rigour:true,augury:true,zeal:false,soulreaperStacks:0};
  t.p.gearOverrides={[id]:{[family]:{weapon:item(weapon).id}}};const open=t.best();assert.ok(open.supported,open.reason);
  const canonical=moduleAt('vendor/osrs-dps/runtime.js').canonicalId;for(const name of armour){const i=c.availableItems(t.p).find(i=>canonical(i.id)===canonical(item(name).id));assert.ok(i,name);t.p.gearOverrides[id][family][i.slot]=i.id;}
  const pinned=t.best();assert.ok(pinned.supported,pinned.reason);assert.ok(open.dps>=pinned.dps-1e-10,id+' lost the beneficial set seed: '+open.dps+' < '+pinned.dps);
 }
});
test('Obligator can win an ordinary Maxed search without manually pinning it',()=>{
 const t=setup([],'amoxliatl');t.p.assumeAllGear=true;const r=t.best();assert.ok(r.supported,r.reason);assert.equal(c.equipmentItem(r.loadout.weapon).name,'Obligator');
});
test('new combat assumptions invalidate only relevant cache inputs and survive character export',()=>{
 const t=setup(['Soulreaper axe']),before=c.combatIdentity(t.p);
 for(const change of [{zeal:true},{soulreaperStacks:0},{potions:'saturated-heart'}]){const p=structuredClone(t.p);Object.assign(p.combat,change);assert.notEqual(c.combatIdentity(p),before);}
 const p=c.maxedProfile(c.catalogue);assert.equal(p.combat.zeal,true);assert.equal(c.defaultCombat().zeal,false);
});
test('reviewed Catacombs pod defaults count creatures in the selected room, excluding death spawns',()=>{
 for(const [id,targets]of [['abyssal-demon',9],['greater-nechryael',7]]){
  const t=setup(['Ancient staff','Slayer helmet (i)'],id,'magic','Catacombs of Kourend'),r=t.best();assert.ok(r.supported,r.reason);assert.equal(r.targets,targets);assert.equal(r.aggregateDps,r.dps*targets);assert.match(r.notes.join(' '),/default pod/);
  assert.equal(c.podSize(t.record,t.location,3),3);assert.equal(c.podSize(t.record,{...t.location,multi:null}),1);
 }
});
test('new combat settings expose zero stacks, heart and Zeal and the wizard records the prayer unlock',()=>{
 const {renderSettings,loadDisplay}=moduleAt('src/ui/settings.ts'),t=setup(['Soulreaper axe']);t.p.combat.soulreaperStacks=0;t.p.combat.potions='saturated-heart';t.p.combat.zeal=true;
 const html=renderSettings(t.p,loadDisplay(),'forest');assert.match(html,/data-setting="combat.soulreaperStacks"[^>]*><option value="0" selected>/);assert.match(html,/value="saturated-heart" selected/);assert.match(html,/data-setting="combat.zeal" checked/);
 const {renderCharacterSetup}=moduleAt('src/ui/character-setup.ts'),p=c.newCharacter(c.catalogue,'Wizard');p.setup.step=2;assert.match(renderCharacterSetup(c.catalogue,p,null),/data-boolean-toggle="combat.zeal"/);
});
