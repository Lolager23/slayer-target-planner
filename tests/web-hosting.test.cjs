const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {buildSync}=require('esbuild');
const revision='1234567890abcdef1234567890abcdef12345678';
const hosting=()=>import('../tools/hosting/prepare-web.mjs');
async function fixture(t){
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'slayer-public-web-'));t.after(()=>fs.rm(root,{recursive:true,force:true}));
 const {BROWSER_FILES}=await hosting();await fs.mkdir(path.join(root,'dist'));
 for(const name of BROWSER_FILES)await fs.writeFile(path.join(root,'dist',name),name==='index.html'?'<html><body><div id="app"></div></body></html>':'public '+name);
 for(const name of ['LICENSE','THIRD_PARTY_NOTICES.txt'])await fs.writeFile(path.join(root,name),'public licence');
 return root;
}
test('web deployment includes only public browser assets, licences and exact corresponding source',async t=>{
 const root=await fixture(t),{prepareWebSite,BROWSER_FILES}=await hosting();
 await fs.writeFile(path.join(root,'dist','bank.json'),'private account');await fs.writeFile(path.join(root,'.env'),'private token');
 const {output,manifest}=await prepareWebSite(root,revision);
 assert.equal(Object.keys(manifest.files).length,BROWSER_FILES.length+5);assert.equal(manifest.sourceCommit,revision);
 assert.deepEqual((await fs.readdir(output)).sort(),Object.keys(manifest.files));
 assert.ok(Object.values(manifest.files).every(file=>/^[a-f0-9]{64}$/.test(file.sha256)));
 const source=await fs.readFile(path.join(output,'source.html'),'utf8');assert.match(source,new RegExp('/archive/'+revision+'\\.zip'));assert.match(source,/GPL-3.0-only/);
 const index=await fs.readFile(path.join(output,'index.html'),'utf8');assert.match(index,/href="source.html"/);assert.match(index,/releases\/latest/);
 const headers=await fs.readFile(path.join(output,'_headers'),'utf8');assert.match(headers,/worker-src blob:/);assert.match(headers,/frame-ancestors 'none'/);assert.match(headers,/X-Content-Type-Options: nosniff/);assert.doesNotMatch(headers,/max-age=31536000|unsafe-eval/);
 assert.equal((await prepareWebSite(root,revision)).manifest.files['index.html'].sha256,manifest.files['index.html'].sha256);
});
test('web staging rejects unexpected files, linked destinations, oversized assets and invalid source revisions',async t=>{
 const root=await fixture(t),{prepareWebSite}=await hosting();
 await assert.rejects(prepareWebSite(root,'main'),/complete Git revision/);
 const {output}=await prepareWebSite(root,revision);await fs.writeFile(path.join(output,'character.json'),'must not upload');
 await assert.rejects(prepareWebSite(root,revision),/Unexpected file/);await fs.unlink(path.join(output,'character.json'));
 const item=path.join(root,'dist','planner.js');const handle=await fs.open(item,'w');await handle.truncate(25*1024*1024+1);await handle.close();
 await assert.rejects(prepareWebSite(root,revision),/exceeds 25 MiB/);
 const linkedRoot=await fixture(t),outside=await fs.mkdtemp(path.join(os.tmpdir(),'slayer-not-public-'));t.after(()=>fs.rm(outside,{recursive:true,force:true}));
 await fs.symlink(outside,path.join(linkedRoot,'.desktop-build'),process.platform==='win32'?'junction':'dir');
 await assert.rejects(prepareWebSite(linkedRoot,revision),/Linked hosting output/);
});
test('browser settings explain local storage, manual exports and the continuing Windows download',()=>{
 const m={exports:{}};new Function('module','exports',buildSync({entryPoints:['src/ui/browser-settings.ts'],bundle:true,write:false,format:'cjs'}).outputFiles[0].text)(m,m.exports);
 const html=m.exports.renderBrowserSettings(false);assert.match(html,/not uploaded/);assert.match(html,/do not automatically sync/);assert.match(html,/Choose your RuneLite export folder/);assert.match(html,/releases\/latest/);assert.doesNotMatch(html,/data-update-action/);
 assert.equal(m.exports.renderBrowserSettings(true),'');
});
test('bank export selection uses browser wording while desktop retains automatic discovery',()=>{
 const m={exports:{}};new Function('module','exports',buildSync({entryPoints:['src/ui/bank.ts'],bundle:true,write:false,format:'cjs'}).outputFiles[0].text)(m,m.exports);
 const c=require('../.desktop-build/core.cjs'),p=c.newCharacter(c.catalogue,'Browser'),view={query:'',group:false,kind:'auto',previews:[],levels:null};
 const browser=m.exports.renderBank(p,view,false),desktop=m.exports.renderBank(p,view,true);
 assert.match(browser,/data-action="find-account-exports">Choose RuneLite character folder/);assert.doesNotMatch(browser,/Find RuneLite character exports/);
 assert.match(desktop,/data-action="find-account-exports">Find RuneLite character exports/);
});
test('the actual browser bundle fits the Pages per-file limit',async()=>{
 const bundle=await fs.stat(path.resolve(__dirname,'../dist/planner.js'));
 assert.ok(bundle.size<=25*1024*1024,'Oversized planner bundle. Check for duplicate embedded workers.');
});
