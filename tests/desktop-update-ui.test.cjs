const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{buildSync}=require('esbuild');
function ui(){const m={exports:{}},code=buildSync({entryPoints:['src/ui/updates.ts'],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text;new Function('module','exports',code)(m,m.exports);return m.exports;}
const {DesktopUpdates,renderUpdateBanner,renderUpdateSettings}=ui();
const state={phase:'ready',enabled:true,currentVersion:'4.0.0',latestVersion:'4.0.1',progress:100,message:'Verified update ready.',releaseUrl:'https://github.com/Lolager23/slayer-target-planner/releases'};

test('update controls show progress, restart, opt-out, recovery and the installed major version',()=>{
 const settings=renderUpdateSettings(state),ready=renderUpdateBanner(state),progress=renderUpdateBanner({...state,phase:'downloading',progress:42});
 assert.match(settings,/4\.0\.0/);assert.match(settings,/automatic-app-updates/);assert.match(settings,/Check for updates/);assert.match(settings,/previous application copy/);assert.match(ready,/Restart and update/);assert.match(progress,/value="42"/);
 assert.equal(renderUpdateBanner({...state,phase:'up-to-date'}),'');assert.equal(renderUpdateSettings(undefined),'');
 const off=renderUpdateBanner({...state,enabled:false});assert.match(off,/installation on close is off/);assert.doesNotMatch(off,/Or close normally/);
 assert.match(renderUpdateSettings({...state,phase:'error',message:'<untrusted>'}),/&lt;untrusted&gt;/);
});

test('preparing an update shows a bounded percentage while the planner remains open',()=>{
 const html=renderUpdateBanner({...state,phase:'installing',progress:73,message:'Checking application files · 73%.'});
 assert.match(html,/Update preparation progress/);assert.match(html,/value="73"/);assert.match(html,/73%/);assert.doesNotMatch(html,/data-update-action="restart"/);
});
test('an initial state response cannot overwrite a newer event and update choices are separate from characters',async()=>{
 let callback,resolveInitial,changes=0;const calls=[],bridge={onUpdateState:fn=>{callback=fn;return ()=>{};},updates:(action,value)=>{calls.push([action,value]);return action==='state'?new Promise(resolve=>resolveInitial=resolve):Promise.resolve({...state,enabled:value??true});}};
 const controller=new DesktopUpdates(bridge,()=>changes++);callback({...state,phase:'downloading',progress:42});resolveInitial({...state,phase:'idle'});await Promise.resolve();assert.equal(controller.state.phase,'downloading');assert.equal(controller.state.progress,42);
 await controller.action('enabled',false);assert.equal(controller.state.enabled,false);await controller.action('check');await controller.action('restart');assert.deepEqual(calls.map(c=>c[0]),['state','enabled','check','restart']);assert.ok(changes>=4);
});
test('update failures keep actionable installer text without the Electron IPC wrapper',async()=>{
 const bridge={onUpdateState:()=>()=>{},updates:async action=>{if(action==='state')return state;throw Error("Error invoking remote method 'app-update': Error: An update installer is already running. Close this app to let it finish.");}};
 const controller=new DesktopUpdates(bridge,()=>{});await assert.rejects(controller.action('restart'),{message:'An update installer is already running. Close this app to let it finish.'});
});
function mainHarness(options={}){
 const handlers={},events={},windowEvents={},contentsEvents={},calls=[];let creationOptions;let visible=false,minimized=options.minimized===true;
 const window={webContents:{setWindowOpenHandler(){},on(){},once:(key,fn)=>contentsEvents[key]=fn},setMenu(){},once:(key,fn)=>windowEvents[key]=fn,on:(key,fn)=>windowEvents[key]=fn,loadFile(){},isDestroyed:()=>false,isMinimized:()=>minimized,isVisible:()=>visible,isFocused:()=>!options.blockFocus,isAlwaysOnTop:()=>options.pinned===true,setAlwaysOnTop:value=>calls.push(['topmost',value]),moveTop(){calls.push(['move-top']);},flashFrame(value){calls.push(['flash',value]);},restore(){calls.push(['restore']);minimized=false;},show(){calls.push(['show']);visible=!options.blockVisibility;},focus(){calls.push(['focus']);}};
 const updater={snapshot:()=>state,check:async manual=>{calls.push(['check',manual]);return state;},setEnabled:async value=>{calls.push(['enabled',value]);return state;},install:async restart=>{calls.push(['install',restart]);updater.shouldInstallOnQuit=()=>false;},shouldInstallOnQuit:()=>true,healthy:async(args,visibility)=>calls.push(['healthy',args,structuredClone(visibility)])};
 const electron={app:{setName(){},setAppUserModelId(){},focus:()=>calls.push(['app-focus']),requestSingleInstanceLock:()=>true,on:(key,value)=>events[key]=value,whenReady:()=>({then(){}}),quit:()=>calls.push(['quit'])},BrowserWindow:function(value){creationOptions=value;return window;},dialog:{},shell:{},session:{},ipcMain:{handle:(name,fn)=>handlers[name]=fn}};
 const source=fs.readFileSync('desktop/main.cjs','utf8')+'\nmainWindow='+(options.beforeWindow?'undefined':'globalThis.testWindow')+';windowReady='+(!options.beforeWindow)+';updater=globalThis.testUpdater;globalThis.testCreateWindow=createWindow;';
 const args=options.normalLaunch?['planner.exe']:['planner.exe','--slayer-updated='+'a'.repeat(32)],context={testWindow:window,testUpdater:updater,process:{argv:args,platform:'win32'},__dirname:'/app',require:name=>name==='electron'?electron:name==='./navigation.cjs'?require('../desktop/navigation.cjs'):name.startsWith('./')?{}:require(name)};
 vm.runInNewContext(source,context);
 const event={sender:window.webContents,senderFrame:{url:require('node:url').pathToFileURL('/app/web/index.html').href}};return {handlers,events,calls,event,updater,create:context.testCreateWindow,windowEvents,contentsEvents,args,creationOptions:()=>creationOptions};
}

test('updated startup shows, restores and focuses its window before acknowledging health',()=>{
 for(const minimized of [false,true]){const h=mainHarness({minimized});h.create();assert.equal(h.creationOptions().show,true);assert.equal(h.calls.some(call=>call[0]==='restore'),minimized);assert.equal(h.calls.some(call=>call[0]==='healthy'),false);h.calls.length=0;h.windowEvents['ready-to-show']();assert.deepEqual(h.calls,[['show'],['focus'],['topmost',true],['move-top'],['app-focus'],['focus'],['topmost',false],['healthy',h.args,{visible:true,focused:true,trigger:'startup'}]]);}
});
test('a ready-to-show event without a visible window cannot acknowledge a successful restart',()=>{
 const h=mainHarness({blockVisibility:true});h.create();h.calls.length=0;h.windowEvents['ready-to-show']();assert.deepEqual(h.calls,[['show'],['focus'],['topmost',true],['move-top'],['app-focus'],['focus'],['topmost',false]]);
});
test('opening the EXE again restores and focuses the existing planner window',()=>{
 const h=mainHarness({minimized:true});h.events['second-instance']();assert.deepEqual(h.calls.slice(0,8),[['restore'],['show'],['focus'],['topmost',true],['move-top'],['app-focus'],['focus'],['topmost',false]]);
});

test('a restarted window that cannot take focus is raised, flashes its taskbar and records that limit',()=>{
 const h=mainHarness({blockFocus:true});h.create();h.calls.length=0;h.windowEvents['ready-to-show']();
 assert.deepEqual(h.calls.slice(-2),[['flash',true],['healthy',h.args,{visible:true,focused:false,trigger:'startup'}]]);
 assert.ok(h.calls.some(call=>call[0]==='move-top'));h.windowEvents.focus();assert.deepEqual(h.calls.at(-1),['flash',false]);
});

test('a matching second-instance restart token is forwarded after revealing the existing window',()=>{
 const h=mainHarness();h.create();h.calls.length=0;h.windowEvents['ready-to-show']();h.calls.length=0;h.events['second-instance']({},h.args);
 assert.deepEqual(h.calls.at(-1),['healthy',h.args,{visible:true,focused:true,trigger:'second-instance'}]);assert.ok(h.calls.some(call=>call[0]==='move-top'));
});

test('a restart token arriving before window creation is retained until ready-to-show',()=>{
 const h=mainHarness({beforeWindow:true}),forwarded=['planner.exe','--slayer-updated='+'b'.repeat(32)];
 h.events['second-instance']({},forwarded);assert.equal(h.calls.length,0);h.create();h.calls.length=0;h.windowEvents['ready-to-show']();
 assert.deepEqual(h.calls.at(-1),['healthy',forwarded,{visible:true,focused:true,trigger:'startup'}]);
});

test('an early second instance cannot acknowledge a visible but not-yet-ready replacement window',()=>{
 const h=mainHarness(),forwarded=['planner.exe','--slayer-updated='+'c'.repeat(32)];h.create();
 h.events['second-instance']({},forwarded);assert.equal(h.calls.some(call=>call[0]==='healthy'),false);
 h.windowEvents['ready-to-show']();assert.deepEqual(h.calls.at(-1),['healthy',forwarded,{visible:true,focused:true,trigger:'startup'}]);
});

test('the restart IPC does not quit during update preparation',async()=>{
 const h=mainHarness();let prepared;h.updater.install=()=>new Promise(resolve=>prepared=resolve);
 const action=h.handlers['app-update'](h.event,'restart');await Promise.resolve();assert.equal(h.calls.some(call=>call[0]==='quit'),false);
 prepared();await action;assert.equal(h.calls.some(call=>call[0]==='quit'),true);
});
test('native IPC accepts only the packaged main frame and a fixed set of update actions',async()=>{
 const h=mainHarness(),invoke=h.handlers['app-update'];
 for(const event of [{sender:{},senderFrame:h.event.senderFrame},{sender:h.event.sender,senderFrame:{url:'https://evil.invalid'}},{sender:h.event.sender,senderFrame:{url:'file:///app/web/index.html?override=1'}}])await assert.rejects(invoke(event,'restart'),/Unknown request/);
 assert.equal(h.calls.length,0);assert.equal((await invoke(h.event,'state')).currentVersion,'4.0.0');await invoke(h.event,'check');await invoke(h.event,'enabled',false);await assert.rejects(invoke(h.event,'arbitrary-command','C:/anything'),/Unknown update action/);await invoke(h.event,'restart');assert.deepEqual(h.calls,[['check',true],['enabled',false],['install',true],['quit']]);
});
test('normal exit queues the ready helper once and preload excludes Electron IPC event objects',async()=>{
 const h=mainHarness();let prevented=0;h.events['before-quit']({preventDefault:()=>prevented++});await Promise.resolve();assert.equal(prevented,1);assert.deepEqual(h.calls,[['install',false],['quit']]);h.events['before-quit']({preventDefault:()=>prevented++});assert.equal(prevented,1);
 let exposed,listener;const ipcRenderer={invoke:async(...args)=>args,on:(channel,fn)=>{assert.equal(channel,'app-update-state');listener=fn;},removeListener:(channel,fn)=>assert.equal(fn,listener)};
 vm.runInNewContext(fs.readFileSync('desktop/preload.cjs','utf8'),{require:()=>({contextBridge:{exposeInMainWorld:(key,value)=>exposed=value},ipcRenderer})});
 let received;const unsubscribe=exposed.onUpdateState(value=>received=value);listener({privateIpcEvent:true},state);assert.equal(received,state);unsubscribe();assert.equal(Object.isFrozen(exposed),true);
});
test('restart IPC keeps the app open if the installer does not acknowledge startup',async()=>{
 const h=mainHarness();h.updater.install=async()=>{throw Error('Installer did not confirm startup.');};
 await assert.rejects(h.handlers['app-update'](h.event,'restart'),/did not confirm/);assert.equal(h.calls.some(call=>call[0]==='quit'),false);
});
test('the hidden native helper starts outside the application directory without changing execution policy',async t=>{
 const path=require('node:path'),{EventEmitter}=require('node:events');let captured,unreferenced=false;const m={exports:{}};
 const directory=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'slayer-handoff-mock-')),job=path.join(directory,'job.json'),config={id:'a'.repeat(32),version:'4.1.1',parentPid:123};t.after(()=>fs.rmSync(directory,{recursive:true,force:true}));fs.writeFileSync(job,JSON.stringify(config));
 const spawn=(executable,args,options)=>{captured={executable,args,options};const child=new EventEmitter();child.unref=()=>unreferenced=true;child.kill=()=>{};queueMicrotask(()=>{child.emit('spawn');});setTimeout(()=>{fs.writeFileSync(path.join(directory,'helper-process.json'),JSON.stringify({pid:456}));fs.writeFileSync(path.join(directory,'helper-ready.json'),JSON.stringify({schema:1,...config,pid:456}));child.emit('exit',0);},20);return child;};
 vm.runInNewContext(fs.readFileSync('desktop/updates.cjs','utf8'),{module:m,process,Buffer,setTimeout,clearTimeout,setInterval,clearInterval,__dirname:path.resolve('desktop'),require:name=>name==='node:child_process'?{spawn}:name==='./update-feed.cjs'?require('../desktop/update-feed.cjs'):require(name)});
 await m.exports.launchHelper(job);
 assert.equal(captured.options.cwd,path.dirname(job));assert.equal(captured.options.windowsHide,true);assert.notEqual(captured.options.detached,true);assert.equal(captured.options.env.SLAYER_UPDATE_JOB,job);assert.equal(captured.args.includes('-ExecutionPolicy'),false);assert.match(captured.args.at(-1),/Start-Process.*-WindowStyle Hidden/);assert.equal(unreferenced,true);
});
test('a spawned helper without acknowledgement times out instead of allowing the app to close',async t=>{
 const path=require('node:path'),{EventEmitter}=require('node:events'),m={exports:{}};let spawned,killed=false,unreferenced=false;
 const didSpawn=new Promise(resolve=>spawned=resolve),directory=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'slayer-no-handoff-')),job=path.join(directory,'job.json');t.after(()=>fs.rmSync(directory,{recursive:true,force:true}));fs.writeFileSync(job,JSON.stringify({id:'b'.repeat(32),version:'4.1.1',parentPid:123}));
 const spawn=()=>{const child=new EventEmitter();child.kill=()=>killed=true;child.unref=()=>unreferenced=true;queueMicrotask(()=>{child.emit('spawn');spawned();});return child;};
 vm.runInNewContext(fs.readFileSync('desktop/updates.cjs','utf8'),{module:m,process,Buffer,setTimeout:(fn,delay)=>setTimeout(fn,delay===30000?40:delay),clearTimeout,setInterval,clearInterval,__dirname:path.resolve('desktop'),require:name=>name==='node:child_process'?{spawn}:name==='./update-feed.cjs'?require('../desktop/update-feed.cjs'):require(name)});
 const rejected=assert.rejects(m.exports.launchHelper(job),/did not confirm startup within 30 seconds/);
 await didSpawn;assert.equal(unreferenced,false,'spawning alone is not a successful handoff');await rejected;assert.equal(killed,true);assert.equal(unreferenced,true);
});


test('a manual reopen cannot overwrite restart health with the retained update token',()=>{
 const h=mainHarness();h.create();h.windowEvents['ready-to-show']();h.calls.length=0;
 h.events['second-instance']({},['planner.exe']);
 assert.ok(h.calls.some(call=>call[0]==='show'));assert.equal(h.calls.some(call=>call[0]==='healthy'),false);
});

test('completed load reveals and acknowledges once even when first-paint notification is absent or late',()=>{
 const h=mainHarness();h.create();h.calls.length=0;h.contentsEvents['did-finish-load']();h.windowEvents['ready-to-show']();
 assert.equal(h.calls.filter(call=>call[0]==='healthy').length,1);
});

test('the foreground reveal restores an existing compact-window pin and normal launch stays hidden until loaded',()=>{
 const pinned=mainHarness({pinned:true});pinned.create();assert.deepEqual(pinned.calls.filter(call=>call[0]==='topmost'),[['topmost',true],['topmost',true]]);
 const normal=mainHarness({normalLaunch:true});normal.create();assert.equal(normal.creationOptions().show,false);assert.equal(normal.calls.length,0);
 normal.windowEvents['ready-to-show']();assert.deepEqual(normal.calls,[['show'],['focus']]);
});
