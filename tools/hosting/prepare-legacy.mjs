import {copyFile,mkdir,lstat,readdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
export const LEGACY_FILES=['index.html','transfer-page','legacy-transfer.js','migration.css','_redirects','_headers'];
export const DESTINATION='https://slayer-target-planner-web.pages.dev/legacy-import';
export async function prepareLegacySite(root){
 const output=path.join(root,'.desktop-build/cloudflare/legacy');
 for(const folder of ['.desktop-build','.desktop-build/cloudflare','.desktop-build/cloudflare/legacy']){
  const target=path.join(root,folder);await mkdir(target,{recursive:true});if((await lstat(target)).isSymbolicLink())throw Error('Linked legacy hosting output is forbidden.');
 }
 for(const name of await readdir(output))if(!LEGACY_FILES.includes(name)||(await lstat(path.join(output,name))).isSymbolicLink())throw Error('Unexpected or linked legacy hosting file: '+name);
 for(const name of ['transfer.html','legacy-transfer.js','migration.css']){
  const source=path.join(root,'dist',name),stat=await lstat(source);if(!stat.isFile()||stat.isSymbolicLink()||stat.size>1024*1024)throw Error('Invalid legacy transfer asset: '+name);
  await copyFile(source,path.join(output,name==='transfer.html'?'transfer-page':name));
 }
 // Explicit proxy aliases keep only the three transfer resources on the old
 // origin. Pages canonicalises .html rewrite targets, causing /transfer to
 // redirect to itself. An extensionless asset with an explicit HTML MIME type
 // avoids that platform redirect. Ordinary paths still go to the latest site.
 await writeFile(path.join(output,'_redirects'),`/transfer /transfer-page 200\n/transfer-script /legacy-transfer.js 200\n/transfer-style /migration.css 200\n/* ${DESTINATION} 301\n`);
 await writeFile(path.join(output,'_headers'),"/*\n  Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'\n  X-Frame-Options: DENY\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()\n  Cache-Control: no-store\n/transfer\n  Content-Type: text/html; charset=utf-8\n/transfer-page\n  Content-Type: text/html; charset=utf-8\n");
 await writeFile(path.join(output,'index.html'),`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${DESTINATION}"><title>Slayer Target Planner has moved</title></head><body><p><a href="${DESTINATION}">Open the latest Slayer Target Planner and transfer saved characters</a>.</p></body></html>\n`);
 return output;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
 if(execFileSync('git',['status','--porcelain'],{cwd:root,encoding:'utf8'}).trim())throw Error('Commit the reviewed migration before preparing its deployment.');
 console.log('Prepared legacy redirect and transfer assets at '+await prepareLegacySite(root));
}
