const test=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs'),d=c.catalogue;
const item=name=>{const i=c.itemForLabel(name);assert.ok(i,name);return i;};
function profile(names){const p=c.maxedProfile(d);p.assumeAllGear=false;p.bank=c.emptyBank();for(const name of names)p.bank.manual[item(name).id]=1;return p;}
function target(id,approach='melee-tank'){
 const record=g.GUIDE.records[id],state={...g.defaultGuideState(),variantId:id,formId:record.defaultForm,approach},form=g.guideForm(record,state);
 return {record,state,form,location:g.selectedLocation(record,form,state)};
}
const best=(p,t)=>c.bestOwnedGear(p,t.record,t.form,t.state,t.location);

test('hybrid attack accuracy uses its actual defence, independently of the protection prayer',()=>{
 const armour={...item('Rune platebody'),defensive:{stab:10,slash:20,crush:30,ranged:100,magic:200}},form=target('bloodveld').form;
 for(const [style,expected] of [
  ['Magical melee',200],['Magical ranged',200],['Magic-based melee',200],['Magic-based ranged',200],
  ['Ranged melee',100],['Ranged magic',100],['Ranged-based magic',100],
  ['Magical melee, Magical ranged',200],['Stab, Magical ranged',105],
  ['Ranged, Ranged magic, Magical melee',150],['Melee, Magic',65],
  ['Melee, Ranged',40],['Slash, Magic',110],['Typeless Ranged',100],
  ['Magical ranged (100% prayer penetration)',200],['None',0],['All',72],
  ['All, Magic',72],[null,72]
 ])assert.equal(c.defenceScore(armour,{...form,'attack style':style}),expected,String(style));
});

test('Bloodveld tank armour favours Magic defence over higher unrelated physical defences',()=>{
 const p=profile(['Abyssal whip',"Torag's platebody","Torag's platelegs","Karil's leathertop","Karil's leatherskirt",'Proselyte hauberk','Proselyte cuisse']);
 const bloodveld=best(p,target('bloodveld'));
 assert.equal(bloodveld.loadout.body,item("Karil's leathertop").id);assert.equal(bloodveld.loadout.legs,item("Karil's leatherskirt").id);
 assert.ok(bloodveld.notes.some(note=>note.includes('Magic defence for Magical melee')));
 const melee=best(p,target('hellhound'));assert.equal(melee.loadout.body,item("Torag's platebody").id);assert.equal(melee.loadout.legs,item("Torag's platelegs").id);
 assert.equal(bloodveld.armourPriority,'tank');
 const prayer=best(p,target('bloodveld','melee-prayer'));assert.equal(prayer.loadout.body,item('Proselyte hauberk').id);
 const exact=c.calculateCombat(p,g.GUIDE.records.bloodveld,target('bloodveld').form,bloodveld.loadout,bloodveld.style,bloodveld.spell,true,false);
 assert.equal(bloodveld.dps,exact.dps);assert.equal(bloodveld.ttk,exact.ttk);
});

test('the best defensive cape survives the offensive shortlist cutoff',()=>{
 const cape=item('Imbued Guthix cape'),p=profile(['Abyssal whip',cape.name]);
 const extras=c.ITEMS.filter(i=>i.slot==='cape'&&i.id<cape.id&&i.bonuses.str===0&&Math.max(i.offensive.stab,i.offensive.slash,i.offensive.crush)===0&&i.defensive.magic<cape.defensive.magic&&c.canEquip(i,p)&&c.ordinaryCombatEquipment(i)&&c.hasCombatImpact(i)&&!c.temporaryEquipment(i));
 assert.ok(extras.length>8);for(const i of extras)p.bank.manual[i.id]=1;
 const result=best(p,target('bloodveld'));assert.equal(result.loadout.cape,cape.id);
});

test('Tank comparisons break equal-DPS ties by relevant defence before prayer and explain the basis',()=>{
 const p=profile(['Abyssal whip',"Karil's leathertop","Black d'hide body",'Proselyte hauberk',"Torag's platebody"]),t=target('bloodveld');
 const result=best(p,t),comparison=c.compareOwnedSlot(p,t.state,result,'body');
 assert.equal(comparison.armourPriority,'tank');assert.match(comparison.notes,/Magic defence for Magical melee/);
 const black=comparison.rows.find(r=>r.id===item("Black d'hide body").id),proselyte=comparison.rows.find(r=>r.id===item('Proselyte hauberk').id);
 assert.ok(black&&proselyte);assert.equal(black.dps,proselyte.dps);assert.ok(proselyte.prayer>black.prayer);
 assert.ok(comparison.rows.indexOf(black)<comparison.rows.indexOf(proselyte));
 assert.ok(c.compareGearRows(black,proselyte,'prayer')>0);
 assert.ok(c.compareGearRows({...proselyte,aggregateDps:black.aggregateDps+1},black,'tank')<0);
 const code=buildSync({entryPoints:['src/ui/gear-inspector.ts'],bundle:true,write:false,platform:'node',format:'cjs'}).outputFiles[0].text,m={exports:{}};
 new Function('module','exports',code)(m,m.exports);
 const html=m.exports.renderGearComparison(comparison,true);assert.match(html,/DPS, then relevant defence, then prayer/);
});

test('a pinned armour choice is preserved while the remaining Tank slots use relevant defence',()=>{
 const p=profile(['Abyssal whip',"Torag's platebody","Torag's platelegs","Karil's leathertop","Karil's leatherskirt"]),t=target('bloodveld');
 p.gearOverrides={bloodveld:{melee:{body:item("Torag's platebody").id}}};const result=best(p,t);
 assert.equal(result.loadout.body,item("Torag's platebody").id);assert.equal(result.loadout.legs,item("Karil's leatherskirt").id);
});

test('guide and hunter methods share the corrected Tank choice and switching priority does not reuse Prayer gear',()=>{
 const p=profile(['Abyssal whip',"Torag's platebody","Torag's platelegs","Karil's leathertop","Karil's leatherskirt",'Proselyte hauberk','Proselyte cuisse']),t=target('bloodveld');
 const guide=c.calculateGuideCombat(p,t.state).styles.melee;assert.equal(guide.loadout.body,item("Karil's leathertop").id);
 const v=d.variants.find(v=>v.id==='bloodveld'),method={...c.defaultMethod(d,p,'bloodveld'),variantId:v.id,combatStyle:'melee',combatDefence:'tank',location:t.location.name};
 const timing=c.withCalculatedTiming(p,v,method);assert.equal(timing.calculated.dps,guide.dps);
 const praying=best(p,{...t,state:{...t.state,approach:'melee-prayer'}});assert.equal(praying.loadout.body,item('Proselyte hauberk').id);
 assert.equal(best(p,t).loadout.body,item("Karil's leathertop").id);
});
