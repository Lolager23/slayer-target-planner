import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {Worker} from 'node:worker_threads';
import {isDeepStrictEqual} from 'node:util';

const output='data/maxed-kits.json';
const options={bundle:true,write:false,target:'es2022',minify:true,define:{LOCATION_REVIEW_DETAILS:'false',MAXED_KITS:'undefined'}};

// Hash the unaccelerated gear engine and its data, independently of UI changes.
// A missing or stale table always falls back to the live bounded search.
async function fingerprint(){
 const result=await build({...options,entryPoints:['src/combat/optimise.ts'],format:'esm',metafile:true});
 const hash=createHash('sha256');
 for(const path of Object.keys(result.metafile.inputs).sort()){
  hash.update(path+'\0').update((await readFile(path,'utf8')).replaceAll('\r\n','\n')).update('\0');
 }
 return hash.digest('hex');
}
export async function maxedKitDefine(){
 const data=await readFile(output,'utf8').catch(error=>{if(error.code!=='ENOENT')throw error;});
 if(data){
  const {version,identity,kits}=JSON.parse(data);
  if(version===await fingerprint())return JSON.stringify({identity,kits});
 }
 console.warn('No current Maxed gear index. Using live search. Run npm run build:kits to refresh it.');
 return 'undefined';
}

async function generate(){
 const version=await fingerprint();
 const generator=await build({...options,platform:'node',format:'cjs',stdin:{resolveDir:process.cwd(),contents:`
  import {parentPort,workerData} from 'node:worker_threads';
  import {catalogue,maxedProfile,combatCacheIdentity} from './src/core';
  import {GUIDE,defaultGuideState} from './src/guide';
  const p=maxedProfile(catalogue),identity=combatCacheIdentity(p);
  const kits=[];
  globalThis.self={postMessage(msg){
   if(msg.kind==='error')throw Error(msg.message);
   if(msg.kind==='combat-cache'&&msg.result.supported){
    const {loadout,style,spell,armourFallback}=msg.result;
    kits.push([msg.key,{loadout,style,spell,armourFallback}]);
   }
  }};
  require('./src/worker');
  async function work(){
   const run=(kind,profile,guide)=>self.onmessage({data:{id:1,kind,profile,guide}});
   if(workerData===0)await run('xp-plans',{...p,huntMode:'xp'});
   else if(workerData===1)await run('plans',p,defaultGuideState());
   else for(const [i,record] of Object.values(GUIDE.records).entries()){
    if(i%3!==workerData-2)continue;
    const assignmentId=catalogue.variants.find(v=>v.id===record.id)?.assignmentIds[0];
    await run('gear',p,{...defaultGuideState(),variantId:record.id,formId:record.defaultForm,assignmentId});
   }
   parentPort.postMessage({identity:identity.slice(JSON.stringify(p.id).length+2),kits});
  }
  work().catch(e=>{throw e});
 `}});
 const parts=await Promise.all(Array.from({length:5},(_,workerData)=>new Promise((resolve,reject)=>{
  const worker=new Worker(generator.outputFiles[0].text,{eval:true,workerData});
  worker.once('error',reject);
  worker.once('message',part=>{console.log('Completed batch',workerData,part.kits.length);resolve(part);});
  worker.once('exit',code=>reject(Error('Generator exited without results ('+code+')')));
 })));
 const kits=new Map(),identity=parts[0].identity;
 for(const part of parts){
  if(part.identity!==identity||!part.kits.length)throw Error('Incomplete or inconsistent preset generation');
  for(const [key,kit] of part.kits){
   if(kits.has(key)&&!isDeepStrictEqual(kit,kits.get(key)))throw Error('Conflicting choices for '+key);
   kits.set(key,kit);
  }
 }
 if(version!==await fingerprint())throw Error('Combat code changed while generating the preset');
 const sorted=Object.fromEntries([...kits].sort(([a],[b])=>a<b?-1:a>b?1:0));
 await writeFile(output,JSON.stringify({version,identity,kits:sorted})+'\n');
 console.log('Generated',kits.size,'Maxed loadouts');
}
if(process.argv.includes('--generate-maxed-kits'))await generate();
