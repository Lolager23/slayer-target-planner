import assert from 'node:assert/strict';
import {readFile,writeFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root='.desktop-build/verification/weapon-ranking-audit';
const read=async path=>JSON.parse(await readFile(path,'utf8'));
const manifest=await read(root+'/manifest.json'),sources=await read('docs/reference/weapon-recommendation-sources.json');
const external=await read(root+'/source-candidates.json');
const key=name=>name.toLowerCase().replace(/\s*\((?:c|o|or|cr)\)/g,'').replace(/^(trident.*) \(e\)$/,'$1').replace(/^holy |^sanguine /,'').replace(/[^a-z0-9]/g,'');
const checked=new Set(external.map(c=>[c.id,c.family,key(c.weapon)].join(':')));
for(const source of sources.entries)for(const weapon of source.recommendations)assert.ok(checked.has([source.id,source.family,key(weapon)].join(':')),'Re-run source recommendation probes after updating recommendations.');
const dps=r=>r.aggregateDps??r.dps,round=n=>Number(n.toFixed(6));
const rows=[],improvements=[],retainedImprovements=[];let refined=0;
// Retain the best value for each cosmetic-equivalent weapon, not the last row.
function distinct(candidates){const result=new Map();for(const c of candidates){const k=key(c.weapon||c.equipment.weapon);if(!result.has(k)||dps(c)>dps(result.get(k)))result.set(k,c);}return [...result.values()].sort((a,b)=>dps(b)-dps(a));}
for(const id of manifest.ids){
 const original=await read(root+'/'+id+'.json'),expanded=await read(root+'-expanded/'+id+'.json');
 assert.equal(expanded.id,id);assert.equal(expanded.rows.length,3);
 for(const row of expanded.rows){
  // The trace keeps a screened loadout on equal DPS; the expanded run still
  // executes the refinement loop for it. "stage" identifies the retained value.
  assert.ok(row.candidates.every(c=>['screened','refined'].includes(c.stage)));refined+=row.candidates.length;
  const initial=original.rows.find(r=>r.family===row.family),references=sources.entries.filter(s=>s.id===id&&s.family===row.family);
  const sourceCandidates=external.filter(c=>c.id===id&&c.family===row.family);
  const candidates=distinct([...row.candidates,...sourceCandidates.filter(c=>c.result.supported).map(c=>({...c.result,weapon:c.result.equipment.weapon,stage:c.origin==='coverage'?'pinned candidate coverage probe':'pinned source recommendation'}))]);
  const top=candidates.slice(0,3).map(c=>({weapon:c.weapon,weaponId:c.loadout.weapon,dps:round(c.dps),aggregate:round(dps(c)),targets:c.targets??1,spell:c.spell,ammo:c.equipment.ammo||'',style:c.style.name,attack:c.style.type,stage:c.stage,equipment:c.equipment,hpDependent:!!c.hpDependent}));
  assert.ok(top.every(c=>c.dps>0&&Number.isFinite(c.dps)));assert.equal(new Set(top.map(c=>key(c.weapon))).size,top.length);
  const old=initial.winner,delta=top.length?top[0].aggregate-dps(old):0;
  if(dps(row.winner)>dps(old)+1e-5)retainedImprovements.push({id,family:row.family,oldDps:dps(old),expandedDps:dps(row.winner)});
  if(delta>1e-5)improvements.push({id,family:row.family,oldWeapon:old.equipment.weapon,oldDps:dps(old),newWeapon:top[0].weapon,newDps:top[0].aggregate});
  const flags=[];
  if(!row.supported)flags.push(row.reason.startsWith('Missing usable required')?'Protection mapping blocks this style':'App currently returns unavailable; inspect restriction/engine reason');
  if(original.encounter.allowed&&!original.encounter.allowed.includes(row.family))flags.push('Encounter style allowlist; this is not proof the style cannot work');
  if(row.family==='melee'&&references.some(s=>s.recommendations.includes('Soulreaper axe')))flags.push('Soulreaper held at zero stacks');
  if(original.location?.multi&&references.some(s=>s.recommendations.some(w=>/Venator|chinchompa|Hallowfell|Scythe/.test(w)))&&row.family!=='magic')flags.push('Area-weapon throughput is not modelled');
  if(row.family==='magic'&&original.location?.multi&&original.encounter.attack==='barrage'&&top[0]?.targets===1)flags.push('Default barrage pod is one; review actual location/stack');
  if(row.family==='magic'&&references.some(s=>s.recommendations.includes('Twinflame staff')))flags.push('Spell screening omits weaker Wave/Blast classes with weapon passives');
  if(row.family==='melee')flags.push('Best unlocked melee prayer is capped at Piety; Zeal is not selectable');
  if(row.family==='melee'&&sourceCandidates.some(c=>c.weapon==='Obligator'&&c.result.supported&&!row.candidates.some(r=>r.weapon==='Obligator')))flags.push('Obligator omitted from ordinary weapon screening');
  if(row.family==='melee'&&sourceCandidates.some(c=>c.weapon==='Ursine chainmace'&&c.result.supported&&!row.candidates.some(r=>r.weapon==='Ursine chainmace')))flags.push('Ursine chainmace omitted despite its Wilderness passive');
  if(id==='vampyre-juvinate'&&row.family==='melee')flags.push('Sunspear omitted from ordinary screening; attack DPS does not model mist/finishing method');
  if(id==='porazdir'&&row.family==='magic')flags.unshift('INVALID ENCOUNTER RANKING: requires Flames of Zamorak; current search chooses other spells and rejects sceptre god-spell autocast');
  if(row.family==='magic'&&sourceCandidates.some(c=>c.weapon==="Zorya's tome"&&!c.result.supported))flags.push('Special-only warning blocks normal Zorya attacks');
  if(original.encounter.shield?.some(s=>/dragon|wyvern/i.test(s)))flags.push('Conservative required shield excludes two-handed alternatives');
  if(['turoth','kurask'].includes(id)&&row.family==='ranged')flags.push('Broad ammunition is dropped by strongest-basic-ammo screening');
  if(['turoth','kurask'].includes(id)&&row.family==='magic')flags.push('Weapon allowlist excludes valid Magic Dart staves');
  if(original.encounter.boss||original.encounter.hybrid)flags.push('Stationary phase DPS; not whole-encounter throughput');
  if(top.some(t=>t.hpDependent))flags.push('HP-dependent DPS shown at full creature HP');
  const overlap=top.filter(t=>references.some(s=>s.recommendations.some(w=>key(w)===key(t.weapon)))).length;
  rows.push({id,name:original.name,family:row.family,form:original.form.label,formCount:original.formCount,location:original.location?.name||'',multi:original.location?.multi===true,wilderness:original.location?.wilderness===true,supported:row.supported,reason:row.reason,appWeapon:old.equipment.weapon||'',appDps:round(dps(old)),top,references,sourceCandidates:sourceCandidates.map(c=>({weapon:c.weapon,origin:c.origin||'external',supported:c.result.supported,dps:round(c.result.dps),aggregate:round(dps(c.result)),spell:c.result.spell||'',ammo:c.result.equipment?.ammo||'',reason:c.result.reason})),coverage:references.length?'Creature/family recommendation reviewed':'No creature-specific independent recommendation verified',overlap,flags});
 }
}
assert.equal(rows.length,manifest.ids.length*3);assert.equal(new Set(rows.map(r=>r.id)).size,manifest.ids.length);
const summary={date:'2026-12-04',creatures:manifest.ids.length,styleCases:rows.length,supported:rows.filter(r=>r.supported).length,unavailable:rows.filter(r=>!r.supported).length,refinedCandidates:refined,externalCandidateChecks:external.filter(c=>c.origin!=='coverage').length,coverageCandidateChecks:external.filter(c=>c.origin==='coverage').length,authoredGuideCreatures:new Set(sources.entries.filter(e=>e.kind!=='calculator').map(e=>e.id)).size,externalCalculatorCreatures:new Set(sources.entries.filter(e=>e.kind==='calculator').map(e=>e.id)).size,sourceCoveredCreatures:new Set(rows.filter(r=>r.references.length).map(r=>r.id)).size,sourceCoveredStyleCases:rows.filter(r=>r.references.length).length,retainedSearchImprovements:retainedImprovements,broaderSearchImprovements:improvements};
const csvRows=[['Creature ID','Creature','Style','Form','Location','Current app weapon','Current app aggregate DPS','Available','Reason',...Array.from({length:3},(_,i)=>['Weapon '+(i+1),'Single DPS '+(i+1),'Aggregate DPS '+(i+1),'Targets '+(i+1),'Spell '+(i+1),'Ammo '+(i+1)]).flat(),'External recommendations','Sources','Source coverage','Review flags']];
for(const r of rows)csvRows.push([r.id,r.name,r.family,r.form,r.location,r.appWeapon,r.appDps,r.supported,r.reason,...Array.from({length:3},(_,i)=>{const t=r.top[i];return t?[t.weapon,t.dps,t.aggregate,t.targets,t.spell||'',t.ammo]:['','','','','',''];}).flat(),[...new Set(r.references.flatMap(s=>s.recommendations))].join('; '),[...new Set(r.references.map(s=>s.url))].join('; '),r.coverage,r.flags.join('; ')]);
const csv=csvRows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\n')+'\n';
await writeFile('docs/reference/weapon-ranking-audit.csv',csv);
const differences=[['Creature','Style','Current weapon','Current DPS','Broader weapon','Broader DPS','Change percent','Verdict']];
for(const r of improvements){
 const verdict=r.id==='porazdir'?'Invalid spell comparison: neither current nor broader winner uses required Flames of Zamorak':r.id==='vampyre-juvinate'?'Vampyrebane candidate omitted; phase damage only, finishing method not modelled':r.newWeapon==='Ursine chainmace'?'Wilderness passive candidate omitted':r.newWeapon==='Obligator'?'Passive/attack-mode candidate omitted':'Bounded armour search miss';
 differences.push([r.id,r.family,r.oldWeapon,round(r.oldDps),r.newWeapon,r.newDps,round(100*(r.newDps/r.oldDps-1)),verdict]);
}
await writeFile('docs/reference/weapon-ranking-standouts.csv',differences.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\n')+'\n');
const payload={summary,baseline:manifest.baseline,rows};
await writeFile(root+'/report-data.json',JSON.stringify(payload));
await writeFile('docs/reference/weapon-mechanics-audit.json',JSON.stringify(await read(root+'/mechanics.json'),null,2)+'\n');
const template=await readFile('tools/weapon-audit-report.html','utf8');
assert.equal(template.split('/*AUDIT_DATA*/null').length,2);
await writeFile('docs/verification/weapon-ranking-audit.html',template.replace('/*AUDIT_DATA*/null',JSON.stringify(payload).replaceAll('<','\\u003c')));
await writeFile(root+'/summary.json',JSON.stringify({...summary,csvSha256:createHash('sha256').update(csv).digest('hex')},null,2));
console.log(JSON.stringify({...summary,broaderSearchImprovements:improvements.length,retainedSearchImprovements:retainedImprovements.length},null,2));
