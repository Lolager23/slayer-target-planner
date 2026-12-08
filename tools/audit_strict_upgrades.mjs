/** Offline exhaustive review of the approved dominance relation; build first. */
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const require=createRequire(import.meta.url),c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs');
const policy=require('../data/strict-upgrade-policy.json'),failures=[];
const approved=c.ITEMS.filter(c.permanentStatGear),byId=new Map(approved.map(item=>[item.id,item]));
const digest=text=>createHash('sha256').update(text.replace(/\r\n/g,'\n')).digest('hex');
for(const [path,expected]of Object.entries(policy.sourceHashes))if(digest(await readFile(path,'utf8'))!==expected)failures.push('Re-review changed engine source: '+path);
for(const [id]of policy.approved)if(!byId.has(id))failures.push('Approved item no longer matches: '+id);
for(const {id}of policy.excluded)if(c.permanentStatGear(c.ITEMS_BY_ID.get(id)))failures.push('Excluded item admitted: '+id);
const ammoItems=c.ITEMS.filter(item=>item.slot==='ammo'),ammoSets=new Map();
const ammunition=item=>{if(!ammoSets.has(item.id))ammoSets.set(item.id,new Set(ammoItems.filter(ammo=>c.isWeaponAmmunition(item,ammo)).map(ammo=>ammo.id)));return ammoSets.get(item.id);};
const pairs=[];
for(const better of approved)for(const worse of approved)if(c.strictGearUpgrade(better,worse)){
 pairs.push([better.id,worse.id]);
 if(c.strictGearUpgrade(worse,better))failures.push('Symmetric upgrade: '+better.id+'/'+worse.id);
 if(better.slot==='weapon'){
  if(![...ammunition(worse)].every(id=>ammunition(better).has(id)))failures.push('Lost ammunition: '+better.id+'/'+worse.id);
  const styles=item=>c.combatStyles(item.id).map(style=>JSON.stringify(style));
  if(!styles(worse).every(style=>styles(better).includes(style)))failures.push('Lost attack style: '+better.id+'/'+worse.id);
 }
}
// Cache actual calculations per item/context instead of recalculating each pair.
const p=c.maxedProfile(c.catalogue);p.combat={...c.defaultCombat(),enabled:true,potions:'standard',prayer:'unlocked',piety:true,rigour:true,augury:true,ammunitionMinimums:Object.fromEntries(Object.keys(c.AMMUNITION_FAMILIES).map(key=>[key,'all']))};
const item=name=>{const value=c.itemForLabel(name);if(!value)throw Error('Missing fixture item '+name);return value;};
const damage=new Map();let calculations=0,damageComparisons=0;
const targets=['hellhound','ice-giant','black-demon'];
function calculate(equipment,target,style,ammo){
 const key=JSON.stringify([equipment.id,target,style,ammo?.id]);if(damage.has(key))return damage.get(key);
 const record=g.GUIDE.records[target],state={...g.defaultGuideState(),variantId:target,formId:record.defaultForm},form=g.guideForm(record,state);
 const family=style.type==='magic'?'magic':style.type==='ranged'?'ranged':'melee';
 const weapon=equipment.slot==='weapon'?equipment:item(family==='magic'?'Staff of air':family==='ranged'?'Rune crossbow':'Abyssal whip');
 const loadout={weapon:weapon.id,...(family==='ranged'?{ammo:(ammo||item('Runite bolts')).id}:{}),[equipment.slot]:equipment.id};
 const result=c.calculateCombat(p,record,form,loadout,style,family==='magic'?'Fire Surge':null,true,false,false);calculations++;damage.set(key,result);return result;
}
const armourStyles=[c.combatStyles(item('Abyssal whip').id).find(s=>s.type==='slash'),c.combatStyles(item('Rune crossbow').id).find(s=>s.stance==='Rapid'),c.combatStyles(item('Staff of air').id).find(s=>s.stance==='Autocast')];
for(const [betterId,worseId]of pairs){
 const better=byId.get(betterId),worse=byId.get(worseId),styles=worse.slot==='weapon'?c.combatStyles(worse.id).filter(s=>s.stance!=='Manual Cast'):armourStyles;
 const ammo=worse.slot==='weapon'&&['Bow','Crossbow'].includes(worse.category)?ammoItems.filter(a=>ammunition(worse).has(a.id)&&['Bronze arrow','Adamant arrow','Amethyst arrow','Bronze bolts','Adamant bolts','Runite bolts','Onyx bolts (e)'].includes(a.name)&&/^(?:Unpoisoned)?$/i.test(a.version)):[undefined];
 if(!ammo.length)failures.push('Missing ammunition audit fixture '+worseId);
 for(const target of targets)for(const style of styles)for(const ammunition of ammo){
  const left=calculate(better,target,style,ammunition),right=calculate(worse,target,style,ammunition);damageComparisons++;
  if(!left.supported||!right.supported)failures.push('Unsupported audit fixture '+betterId+'/'+worseId+'/'+target+'/'+style.name+': '+left.reason+' / '+right.reason);
  else if(left.dps+1e-10<right.dps)failures.push('DPS regression '+betterId+'/'+worseId+'/'+target+'/'+style.name);
 }
}
const report={version:policy.version,engineCommit:policy.engineCommit,scope:'All previously admitted item IDs and every approved strict-upgrade pair. Pure stat/capability dominance, not price, death loss, clue outfit requirements or in-game survival proof.',reviewed:policy.approved.length+policy.excluded.length,approved:approved.length,approvedAssumedCandidates:c.availableItems(c.maxedProfile(c.catalogue)).filter(c.permanentStatGear).length,excluded:policy.excluded,approvedBySlot:Object.fromEntries(c.EQUIPMENT_SLOTS.map(slot=>[slot,approved.filter(item=>item.slot===slot).length])),pairCount:pairs.length,targets,damageComparisons,actualCalculations:calculations,failures,pairFields:['betterId','worseId'],pairs};
const output=process.argv[2];if(output)await writeFile(output,JSON.stringify({...report,pairs:[]},null,2).replace('\"pairs\": []','\"pairs\": [\n'+pairs.map(pair=>'    '+JSON.stringify(pair)).join(',\n')+'\n  ]')+'\n');
console.log(JSON.stringify({...report,pairs:undefined,excluded:undefined,approvedBySlot:undefined,failures:failures.slice(0,8),failureCount:failures.length}));
if(failures.length)process.exitCode=1;
