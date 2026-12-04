// Evaluate each reviewed external recommendation through the actual pinned-gear
// path, including weapons omitted by the normal heuristic screen.
import {build} from 'esbuild';
import {writeFile,readFile,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const dir='.desktop-build/verification/weapon-ranking-audit';await mkdir(dir,{recursive:true});
const code=await build({stdin:{resolveDir:process.cwd(),loader:'ts',contents:`
 import {catalogue,maxedProfile} from './src/core';
 import {GUIDE,defaultGuideState,guideForm,selectedLocation,fightPlan} from './src/guide/model';
 import {availableItems} from './src/combat/availability';
 import {bestOwnedGear,clearCombatCache} from './src/combat/optimise';
 import {equipmentItem,itemForLabel} from './src/combat/equipment';
 import {canonicalId} from './vendor/osrs-dps/runtime.js';
 export const nameKey=name=>name.toLowerCase().replace(/\\s*\\((?:c|o|or|cr)\\)/g,'').replace(/^(trident.*) \\(e\\)$/,'$1').replace(/^holy |^sanguine /,'').replace(/[^a-z0-9]/g,'');
 export function run(id,family,name){
  const p=maxedProfile(catalogue);Object.assign(p.combat,{potions:'standard',prayer:'unlocked',piety:true,rigour:true,augury:true,zeal:false,soulreaperStacks:0,markOfDarkness:true});
  const record=GUIDE.records[id],state={...defaultGuideState(),variantId:id,formId:record.defaultForm},form=guideForm(record,state),location=selectedLocation(record,form,state,p);
  const base=itemForLabel(name),item=availableItems(p).find(i=>i.slot==='weapon'&&(base&&canonicalId(i.id)===canonicalId(base.id)||nameKey(i.name)===nameKey(name)));
  if(!item)return {supported:false,reason:'Recommended weapon is not in the assumed ordinary equipment pool.',dps:0};
  p.gearOverrides={[id]:{[family]:{weapon:item.id}}};clearCombatCache();
  const result=bestOwnedGear(p,record,form,{...state,approach:family+'-'+fightPlan(record,form,state,location).defence},location);
  return {...result,equipment:Object.fromEntries(Object.entries(result.loadout).map(([slot,id])=>[slot,equipmentItem(id)?.name||String(id)]))};
 }
`},bundle:true,write:false,format:'esm',platform:'node',target:'node20'});
const bundle=dir+'/source-probe.mjs';await writeFile(bundle,code.outputFiles[0].text);
const {run,nameKey}=await import(pathToFileURL(process.cwd()+'/'+bundle));
const {entries}=JSON.parse(await readFile('docs/reference/weapon-recommendation-sources.json','utf8'));
const manifest=JSON.parse(await readFile(dir+'/manifest.json','utf8'));
const requested=[...entries.flatMap(e=>e.recommendations.map(weapon=>({id:e.id,family:e.family,weapon,origin:'external'}))),...manifest.ids.map(id=>({id,family:'melee',weapon:'Obligator',origin:'coverage'}))];
const queries=[...new Map(requested.reverse().map(q=>[[q.id,q.family,nameKey(q.weapon)].join(':'),q])).values()];
const output=[];
for(const [n,q]of queries.entries()){
 output.push({...q,result:run(q.id,q.family,q.weapon)});
 if(n%50===0)console.log(n+'/'+queries.length);
}
await writeFile(dir+'/source-candidates.json',JSON.stringify(output));console.log('Completed '+queries.length+' source recommendations.');
