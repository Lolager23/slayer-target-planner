const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{buildSync,transformSync}=require('esbuild');
const m={exports:{}};new Function('module','exports',buildSync({entryPoints:['src/ui/export-picker.ts'],bundle:true,write:false,format:'cjs'}).outputFiles[0].text)(m,m.exports);
const {BrowserExportPicker,browserExportFolders,EXPORT_PICKER_ID}=m.exports;
const failure=name=>Object.assign(new Error(name),{name});
function file(name){const value={name,size:2,text:()=>{throw Error('Contents must not be read before review');}};return {kind:'file',name,reads:0,async getFile(){this.reads++;return value;}};}
function directory(name,children=[]){return {kind:'directory',name,lookups:[],async getFileHandle(key){this.lookups.push(key);const handle=children.find(child=>child.name===key);if(!handle)throw failure('NotFoundError');if(handle.kind!=='file')throw failure('TypeMismatchError');return handle;},async *values(){yield*children;}};}

test('browser folder and file pickers share a stable remembered location and request read-only folder access',async()=>{
 const bank=file('bank.json'),account=directory('Test Player',[bank]),requests=[];
 const picker=new BrowserExportPicker({showDirectoryPicker:async options=>{requests.push(options);return account;},showOpenFilePicker:async options=>{requests.push(options);return [bank];}});
 const groups=await picker.folder(()=>assert.fail('No legacy picker expected'));assert.deepEqual(Object.keys(groups),['Test Player']);assert.equal(groups['Test Player'][0].name,'bank.json');
 assert.deepEqual(requests[0],{id:EXPORT_PICKER_ID,mode:'read'});
 await picker.folder(()=>{});await picker.files(()=>{});
 assert.equal(requests[1].startIn,account);assert.equal(requests[2].startIn,account);assert.ok(requests.every(r=>r.id===EXPORT_PICKER_ID));assert.equal(requests[2].multiple,true);assert.equal(requests[2].types[0].accept['application/json'][0],'.json');
 const newSession=[];await new BrowserExportPicker({showDirectoryPicker:async options=>{newSession.push(options);return account;}}).folder(()=>{});assert.equal(newSession[0].id,EXPORT_PICKER_ID,'the browser can restore the purpose-specific location across app sessions');
});
test('character folders inspect named files only and never recurse into nested backups or unrelated data',async()=>{
 const bank=file('bank.json'),privateFile=file('passwords.json'),nested=file('quests.json'),folder=directory('Player',[bank,privateFile,directory('backup',[nested])]);
 const groups=await browserExportFolders(folder);assert.deepEqual(Object.keys(groups),['Player']);assert.deepEqual(groups.Player.map(f=>f.name),['bank.json']);assert.equal(bank.reads,1);assert.equal(privateFile.reads,0);assert.equal(nested.reads,0);
 assert.deepEqual(folder.lookups,['character.json','bank.json','inventory.json','equipment.json','quests.json','diaries.json']);
});
test('choosing character-exporter lists its character folders without reading their JSON contents',async()=>{
 const first=file('character.json'),second=file('bank.json'),unrelated=file('private-notes.json');
 const groups=await browserExportFolders(directory('character-exporter',[directory('First',[first]),directory('Second',[second]),unrelated,directory('Empty')]));
 assert.deepEqual(Object.keys(groups),['character-exporter/First','character-exporter/Second']);assert.equal(groups['character-exporter/Second'][0].name,'bank.json');assert.equal(unrelated.reads,0);
});
test('unsupported browsers use standard inputs; cancelling does not open a second dialog or erase the last directory',async()=>{
 let folders=0,files=0;const legacy=new BrowserExportPicker({});assert.equal(await legacy.folder(()=>folders++),null);assert.equal(await legacy.files(()=>files++),null);assert.equal(folders,1);assert.equal(files,1);
 for(const environment of [{location:{protocol:'file:'}},{isSecureContext:false}]){
  const offline=new BrowserExportPicker({...environment,showDirectoryPicker:()=>assert.fail('Keep the legacy offline picker'),showOpenFilePicker:()=>assert.fail('Keep the legacy offline picker')});
  assert.equal(await offline.folder(()=>folders++),null);assert.equal(await offline.files(()=>files++),null);
 }
 assert.equal(folders,3);assert.equal(files,3);
 const folder=directory('Player',[file('bank.json')]),seen=[];let cancelled=false;
 const picker=new BrowserExportPicker({showDirectoryPicker:async options=>{seen.push(options);if(cancelled)throw failure('AbortError');return folder;},showOpenFilePicker:async()=>{throw failure('AbortError');}});
 await picker.folder(()=>{});cancelled=true;assert.equal(await picker.folder(()=>assert.fail('No fallback after cancellation')),null);assert.equal(await picker.files(()=>assert.fail('No fallback after cancellation')),null);assert.equal(seen[1].startIn,folder);
});
test('permission errors are reported and never trigger broader file access or a second permission prompt',async()=>{
 for(const name of ['NotAllowedError','SecurityError']){
  const picker=new BrowserExportPicker({showDirectoryPicker:async()=>{throw failure(name);},showOpenFilePicker:async()=>{throw failure(name);}});
  await assert.rejects(picker.folder(()=>assert.fail('No fallback after refusal')),{name});await assert.rejects(picker.files(()=>assert.fail('No fallback after refusal')),{name});
 }
 const folder=directory('Player');folder.getFileHandle=async()=>{throw failure('NotAllowedError');};await assert.rejects(browserExportFolders(folder),{name:'NotAllowedError'});
});
test('file/scan limits reject oversized selections and unknown names before retrieving their contents',async()=>{
 const secret=file('credentials.json'),picker=new BrowserExportPicker({showOpenFilePicker:async()=>[secret]});await assert.rejects(picker.files(()=>{}),/named Character Export/);assert.equal(secret.reads,0);
 const bank=file('bank.json'),many=new BrowserExportPicker({showOpenFilePicker:async()=>Array(11).fill(bank)});await assert.rejects(many.files(()=>{}),/at most 10/);assert.equal(bank.reads,0);
 await assert.rejects(browserExportFolders(directory('Too broad',Array.from({length:501},(_,i)=>directory(String(i))))),/specific RuneLite character/);
 const proto=await browserExportFolders(directory('__proto__',[bank]));assert.ok(Object.hasOwn(proto,'__proto__'));assert.equal(Object.getPrototypeOf(proto),Object.prototype);
});
test('a folder selected for an old character or superseded request cannot replace the current import review',async()=>{
 const source=fs.readFileSync('src/ui/app.ts','utf8'),start=source.indexOf('async function chooseBrowserExports('),end=source.indexOf('function startTutorial(',start);
 const code=transformSync(source.slice(start,end)+'\nglobalThis.choose=chooseBrowserExports;',{loader:'ts'}).code;
 async function run(change,reject=false){
  let complete;const selected=new Promise((resolve,fail)=>complete=reject?fail:resolve),calls=[];
  const context={state:{activeId:'First',exportRequest:0},lastOrigin:{route:'setup'},browserExportPicker:{folder:()=>selected},exportError:error=>calls.push(['error',error]),resetExportDiscovery:()=>calls.push(['reset']),reviewExportFolders:groups=>calls.push(['review',groups])};
  vm.createContext(context);vm.runInContext(code,context);const pending=context.choose('folder');change(context.state);complete(reject?failure('NotAllowedError'):{Player:[{name:'bank.json'}]});await pending;return calls;
 }
 assert.deepEqual(await run(state=>state.activeId='Second'),[]);assert.deepEqual(await run(state=>state.exportRequest++),[]);assert.deepEqual(await run(state=>state.activeId='Second',true),[]);
 const valid=await run(()=>{});assert.deepEqual(valid.map(call=>call[0]),['reset','review']);
});
test('setup controls use the remembered browser pickers and preserve native desktop folder discovery',async()=>{
 const source=fs.readFileSync('src/ui/app.ts','utf8'),start=source.indexOf('async function onboardingAction(');
 const code=transformSync(source.slice(start)+'\nglobalThis.action=onboardingAction;',{loader:'ts'}).code;
 const calls=[],context={state:{route:'setup'},window:{},chooseBrowserExports:async kind=>calls.push(kind),findAccountExports:async mode=>calls.push('desktop:'+mode),exportError:()=>assert.fail('No picker error'),$:id=>({click:()=>calls.push(id)})};
 vm.createContext(context);vm.runInContext(code,context);
 await context.action('choose-account-folder');await context.action('choose-account-exports');assert.deepEqual(calls,['folder','files']);
 calls.length=0;context.window.slayerDesktop={characterExports(){}};
 await context.action('choose-account-folder');await context.action('choose-account-exports');assert.deepEqual(calls,['desktop:choose','account-file-import']);
});
