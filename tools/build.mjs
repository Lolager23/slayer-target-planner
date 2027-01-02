import './build_dps_engine.mjs';
import {maxedKitDefine} from './maxed-kits.mjs';
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
await mkdir('dist',{recursive:true});await mkdir('.desktop-build',{recursive:true});
const MAXED_KITS=await maxedKitDefine();
const worker=await build({entryPoints:['src/worker.ts'],bundle:true,write:false,format:'iife',target:'es2022',minify:true,define:{LOCATION_REVIEW_DETAILS:'false',MAXED_KITS}});
const calculationVersion=createHash('sha256').update(worker.outputFiles[0].text).digest('hex');
await build({entryPoints:['src/core.ts'],bundle:true,format:'cjs',platform:'node',target:'node20',outfile:'.desktop-build/core.cjs'});
await build({entryPoints:['src/guide/index.ts'],bundle:true,format:'cjs',platform:'node',target:'node20',outfile:'.desktop-build/guide.cjs'});
// Keep one shared copy of the worker. Defining a string literal via esbuild
// duplicates the entire engine at each UI call site and exceeds the Pages limit.
const workerBanner='(()=>{const WORKER_SOURCE='+JSON.stringify(worker.outputFiles[0].text)+';';
await build({banner:{js:workerBanner},footer:{js:'})();'},entryPoints:['src/ui/app.ts'],bundle:true,format:'iife',target:'es2022',minify:true,outfile:'dist/planner.js',define:{MAXED_KIT_CONTEXT:MAXED_KITS==='undefined'?'undefined':JSON.stringify(JSON.parse(MAXED_KITS).identity),CALCULATION_BUILD:JSON.stringify(calculationVersion)}});
for(const [entry,output]of [['receiver','legacy-import'],['sender','legacy-transfer']])await build({entryPoints:[`src/web-migration/${entry}.ts`],bundle:true,format:'iife',target:'es2022',minify:true,outfile:`dist/${output}.js`});
for(const file of ['legacy-import.html','transfer.html','migration.css'])await copyFile('src/web-migration/'+file,'dist/'+file);
await copyFile('src/ui/index.html','dist/index.html');await copyFile('src/ui/style.css','dist/style.css');await copyFile('desktop/icon.png','dist/app-icon.png');
await copyFile('assets/creatures.png','dist/creatures.png');
await copyFile('assets/items.png','dist/items.png');
await copyFile('assets/owned-items.png','dist/owned-items.png');
const guideData=JSON.parse(await readFile('data/creature-guide.json','utf8'));
await writeFile('dist/data-manifest.json',JSON.stringify({calculationVersion,creatureRewards:JSON.parse(await readFile('data/creature-rewards.json','utf8')).version,locationCombatReviews:JSON.parse(await readFile('data/location-combat-rules.json','utf8')).version,locationReviews:JSON.parse(await readFile('data/location-reviews.json','utf8')).version,creatureAccess:JSON.parse(await readFile('data/creature-access.json','utf8')).version,travelOptions:JSON.parse(await readFile('data/travel-options.json','utf8')).version,strictUpgrades:JSON.parse(await readFile('data/strict-upgrade-policy.json','utf8')).version,equipmentRequirementReviews:JSON.parse(await readFile('data/equipment-requirement-reviews.json','utf8')).version,slayerUnlocks:JSON.parse(await readFile('data/slayer-unlocks.json','utf8')).version,slayerExtensions:JSON.parse(await readFile('data/slayer-extensions.json','utf8')).version,konarLocations:JSON.parse(await readFile('data/konar-locations.json','utf8')).version,questPoints:JSON.parse(await readFile("data/quest-points.json","utf8")).version,combatEngine:"3da927f4280c73154fa59e4e90eb374af5123d32",equipmentRequirements:JSON.parse(await readFile("data/equipment-requirements.json","utf8")).commit,openAreas:JSON.parse(await readFile("data/open-areas.json","utf8")).version,creatureGuide:guideData.version,variantAdditions:JSON.parse(await readFile('data/variant-additions.json','utf8')).version,mortimerRules:JSON.parse(await readFile('data/mortimer-modifiers.json','utf8')).version,areaRules:JSON.parse(await readFile('data/area-access.json','utf8')).version,version:JSON.parse(await readFile('data/catalogue.json','utf8')).version,application:JSON.parse(await readFile('package.json','utf8')).version},null,2));
console.log('Built shared core, offline worker, browser UI and data manifest.');
