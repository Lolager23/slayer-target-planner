// Read-only audit of the production optimiser. Instrumentation records its
// screened candidates and refined finalists without changing their calculations.
import {build} from 'esbuild';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

const args=process.argv.slice(2),expanded=args.includes('--expanded');
const shard=Number(args.find(a=>a.startsWith('--shard='))?.split('=')[1]||0);
const shards=Number(args.find(a=>a.startsWith('--shards='))?.split('=')[1]||1);
if(!Number.isInteger(shards)||shards<1||!Number.isInteger(shard)||shard<0||shard>=shards)throw Error('Use a positive --shards count and a zero-based --shard below that count.');
const output='.desktop-build/verification/weapon-ranking-audit'+(expanded?'-expanded':'');
await mkdir(output,{recursive:true});
const result=await build({stdin:{resolveDir:process.cwd(),loader:'ts',contents:`
 import {catalogue,maxedProfile} from './src/core';
 import {GUIDE,guideForm,defaultGuideState,selectedLocation,fightPlan} from './src/guide/model';
 import {bestOwnedGear,clearCombatCache} from './src/combat/optimise';
 import {equipmentItem} from './src/combat/equipment';
 import {encounter} from './src/guide/encounters';
 export function ids(){return Object.keys(GUIDE.records).sort();}
 export function audit(id){
  const p=maxedProfile(catalogue);Object.assign(p.combat,{potions:'standard',prayer:'unlocked',piety:true,rigour:true,augury:true,zeal:false,soulreaperStacks:0,markOfDarkness:true});
  const record=GUIDE.records[id],state={...defaultGuideState(),variantId:id,formId:record.defaultForm};
  const form=guideForm(record,state),location=selectedLocation(record,form,state,p),plan=fightPlan(record,form,state,location);
  const rows=[];
  for(const family of ['melee','ranged','magic']){
   clearCombatCache();globalThis.__auditCandidates=[];
   const start=Date.now(),winner=bestOwnedGear(p,record,form,{...state,approach:family+'-'+plan.defence},location);
   const candidates=new Map();
   for(const entry of globalThis.__auditCandidates){
    const item=equipmentItem(entry.result.loadout.weapon),key=item.name;
    const previous=candidates.get(key),r=entry.result;
    if(!previous||(r.aggregateDps??r.dps)>(previous.result.aggregateDps??previous.result.dps))candidates.set(key,{...entry,weapon:key});
   }
   const ranked=[...candidates.values()].sort((a,b)=>(b.result.aggregateDps??b.result.dps)-(a.result.aggregateDps??a.result.dps));
   const pack=r=>({...r,equipment:Object.fromEntries(Object.entries(r.loadout).map(([slot,id])=>[slot,equipmentItem(id)?.name||String(id)]))});
   rows.push({family,ms:Date.now()-start,supported:winner.supported,reason:winner.reason,winner:pack(winner),candidates:ranked.map(c=>({stage:c.stage,weapon:c.weapon,...pack(c.result)}))});
  }
  return {id,name:record.name,form,formCount:record.forms.length,assignmentIds:record.assignmentIds,location:location&&{name:location.name,multi:location.multi,wilderness:location.wilderness,available:location.available},encounter:encounter(record),rows};
 }
`},bundle:true,write:false,format:'esm',platform:'node',target:'node20',plugins:[{
 name:'record-production-finalists',setup(builder){builder.onLoad({filter:/[/\\]combat[/\\]optimise\.ts$/},async args=>{
  let contents=await readFile(args.path,'utf8');
  const patches=[
   ["if(seed.supported)shortlist.push(seed);","if(seed.supported){shortlist.push(seed);globalThis.__auditCandidates.push({stage:'screened',result:structuredClone(seed)});}"],
   ["if(rank(seed)>rank(best)||", "globalThis.__auditCandidates.push({stage:'refined',result:structuredClone(seed)});\n   if(rank(seed)>rank(best)||"]
  ];
  for(const [before,after]of patches){if(contents.split(before).length!==2)throw Error('Audit instrumentation no longer matches production: '+before);contents=contents.replace(before,after);}
  if(expanded){
   // Audit-only expansion: refine every screened weapon, keeping exactly the
   // production slot search, protections and spell/ammunition evaluation.
   contents=contents.replace('shortlist.sort((a,b)=>rank(b)-rank(a)).slice(0,4)','shortlist.sort((a,b)=>rank(b)-rank(a))');
   // Rankings need sustained DPS, not a full kill-time distribution per winner.
   contents=contents.replace('state.onTask,isWildernessCombat(record,location)),record,location,state.stackSize)','state.onTask,isWildernessCombat(record,location),false),record,location,state.stackSize)');
  }
  return {contents,loader:'ts'};
 });}
}]});
const bundle=output+'/runner-'+shard+'.mjs';await writeFile(bundle,result.outputFiles[0].text);
const runtime=await import(pathToFileURL(process.cwd()+'/'+bundle));
const all=runtime.ids(),requested=args.filter(a=>!a.startsWith('--')),ids=(requested.length?all.filter(id=>requested.includes(id)):all).filter((_,i)=>i%shards===shard);
await writeFile(output+'/manifest.json',JSON.stringify({created:new Date().toISOString(),scope:'Every supported creature; default source form and default ranked location',ids:all,baseline:'99 skills; all ordinary wearable equipment; on task; standard potions; unlocked Piety/Rigour/Augury (Zeal off); zero maintained Soulreaper stacks; Mark of Darkness; automatic spellbook; default pod sizes; no special attacks/thralls; production bounded search',optimiserSha256:createHash('sha256').update(await readFile('src/combat/optimise.ts')).digest('hex')},null,2));
let done=0;
for(const id of ids){
 const row=runtime.audit(id);await writeFile(output+'/'+id+'.json',JSON.stringify(row));
 console.log(JSON.stringify({done:++done,total:ids.length,id,ms:row.rows.reduce((n,r)=>n+r.ms,0),weapons:row.rows.map(r=>({style:r.family,supported:r.supported,top:r.candidates.slice(0,3).map(c=>[c.weapon,Number((c.aggregateDps??c.dps).toFixed(3)),c.stage])}))}));
}
