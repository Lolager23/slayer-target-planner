import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {copyFile,lstat,mkdir,readFile,readdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

export const BROWSER_FILES=['index.html','planner.js','style.css','app-icon.png','creatures.png','items.png','owned-items.png','data-manifest.json','legacy-import.html','legacy-import.js','migration.css'];
const generated=['_headers','source.html','404.html','LICENSE.txt','THIRD_PARTY_NOTICES.txt'];
const repository='https://github.com/Lolager23/slayer-target-planner';
const csp="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; worker-src blob:; connect-src https://secure.runescape.com; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

async function ordinaryFile(file){
 const stat=await lstat(file);
 if(!stat.isFile()||stat.isSymbolicLink())throw Error('Not an ordinary public asset: '+file);
 if(stat.size>25*1024*1024)throw Error('Cloudflare asset exceeds 25 MiB: '+file);
 return stat;
}

function page(title,content){
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · Slayer Target Planner</title><link rel="stylesheet" href="style.css"></head><body><main><section class="card"><h1>${title}</h1>${content}<p><a href="/">Open Slayer Target Planner</a> · <a href="${repository}">GitHub</a> · <a href="${repository}/releases/latest">Download Windows app</a></p></section></main></body></html>\n`;
}

export async function prepareWebSite(root,revision){
 if(!/^[a-f0-9]{40}$/.test(revision))throw Error('A complete Git revision is required.');
 const output=path.join(root,'.desktop-build','cloudflare','site');
 // Only this explicit public allowlist is copied. Never recursively upload the project.
 for(const folder of ['.desktop-build','.desktop-build/cloudflare','.desktop-build/cloudflare/site']){
  const target=path.join(root,folder);await mkdir(target,{recursive:true});
  if((await lstat(target)).isSymbolicLink())throw Error('Linked hosting output is forbidden: '+target);
 }
 const allowed=new Set([...BROWSER_FILES,...generated]);
 for(const name of await readdir(output)){
  if(!allowed.has(name))throw Error('Unexpected file in web output; review it before uploading: '+name);
  await ordinaryFile(path.join(output,name));
 }
 for(const name of BROWSER_FILES){await ordinaryFile(path.join(root,'dist',name));await copyFile(path.join(root,'dist',name),path.join(output,name));}
 for(const [source,destination]of [['LICENSE','LICENSE.txt'],['THIRD_PARTY_NOTICES.txt','THIRD_PARTY_NOTICES.txt']]){
  await ordinaryFile(path.join(root,source));await copyFile(path.join(root,source),path.join(output,destination));
 }
 await writeFile(path.join(output,'_headers'),`/*\n  Content-Security-Policy: ${csp}\n  X-Frame-Options: DENY\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()\n`);
 await writeFile(path.join(output,'source.html'),page('Source and licences',`<p>This browser application is distributed under GPL-3.0-only. Its calculations run on your device.</p><p>Exact source revision: <a href="${repository}/tree/${revision}">${revision}</a>. <a href="${repository}/archive/${revision}.zip">Download corresponding source</a>, including the pinned combat-engine source and build instructions.</p><p><a href="LICENSE.txt">Application licence</a> · <a href="THIRD_PARTY_NOTICES.txt">Third-party notices and attribution</a></p>`));
 await writeFile(path.join(output,'404.html'),page('Page not found','<p>This address does not contain an application page.</p>'));
 const index=await readFile(path.join(output,'index.html'),'utf8');
 await writeFile(path.join(output,'index.html'),index.replace('</body>',`<footer aria-label="Web distribution"><a href="${repository}" target="_blank" rel="noopener noreferrer">GitHub</a> · <a href="source.html">Source and licences</a> · <a href="${repository}/releases/latest" target="_blank" rel="noopener noreferrer">Windows download</a></footer></body>`));
 const files={};
 for(const name of [...allowed].sort()){
  const bytes=await readFile(path.join(output,name));
  files[name]={bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
 }
 const manifest={sourceCommit:revision,sourceUrl:`${repository}/tree/${revision}`,files};
 await writeFile(path.join(root,'.desktop-build','cloudflare','manifest.json'),JSON.stringify(manifest,null,2)+'\n');
 return {output,manifest};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
 if(execFileSync('git',['status','--porcelain'],{cwd:root,encoding:'utf8'}).trim())throw Error('Commit the reviewed build before preparing a public deployment.');
 const revision=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
 const {output,manifest}=await prepareWebSite(root,revision);
 console.log(`Prepared ${Object.keys(manifest.files).length} public files at ${output}; source ${revision}.`);
}
