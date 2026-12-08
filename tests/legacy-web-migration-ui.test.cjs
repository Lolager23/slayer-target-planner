const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const c=require('../.desktop-build/core.cjs');
test('actual cross-origin windows transfer characters without uploads, overwrites or duplicate copies',{skip:process.platform!=='win32',timeout:60000},()=>{
 const scratch=path.resolve('.desktop-build/legacy-migration-tests');fs.mkdirSync(scratch,{recursive:true});const root=fs.mkdtempSync(path.join(scratch,'case-'));
 const old=c.newCharacter(c.catalogue,'Old player',false);old.id='old-player';old.bank=c.emptyBank();old.bank.manual[4151]=2;old.points=345;old.combat.enabled=false;
 const current=c.newCharacter(c.catalogue,'New player',false);current.id='new-player';current.points=777;current.combat.enabled=false;
 const oldText=c.exportProfiles([old],old.id),currentText=c.exportProfiles(c.withDefaultMaxedProfile(c.catalogue,[current],current.id).profiles,current.id);
 fs.writeFileSync(path.join(root,'runner.cjs'),`
const {app,BrowserWindow,session}=require('electron'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
app.setPath('userData',path.join(__dirname,'data'));app.disableHardwareAcceleration();
const oldOrigin='https://slayer-target-planner.pages.dev',newOrigin='https://slayer-target-planner-web.pages.dev',storage='slayer-target-planner-v2',requests=[],errors=[];
app.whenReady().then(async()=>{
 await session.defaultSession.protocol.handle('https',request=>{
  const url=new URL(request.url);requests.push({url:request.url,method:request.method});if(![oldOrigin,newOrigin].includes(url.origin))throw Error('Unexpected network destination');
  if(url.pathname==='/seed')return new Response('<html><body>Disposable storage fixture</body></html>',{headers:{'Content-Type':'text/html'}});
  const aliases={'/transfer':'transfer.html','/transfer-script':'legacy-transfer.js','/transfer-style':'migration.css','/legacy-import':'legacy-import.html','/':'index.html'};
  const name=aliases[url.pathname]||url.pathname.slice(1);if(!/^[a-z0-9.-]+$/.test(name))return new Response('Not found',{status:404});
  const file=path.join(${JSON.stringify(path.resolve('dist'))},name);if(!fs.existsSync(file))return new Response('Not found',{status:404});
  const type=name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':name.endsWith('.png')?'image/png':'text/html';
  const csp="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src https://secure.runescape.com; worker-src blob:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
  return new Response(fs.readFileSync(file),{headers:{'Content-Type':type,'Content-Security-Policy':csp,'X-Content-Type-Options':'nosniff'}});
 });
 const options={show:false,width:1200,height:1000,webPreferences:{sandbox:true,contextIsolation:true,backgroundThrottling:false}};
 const main=new BrowserWindow(options),oldWindow=new BrowserWindow(options);for(const window of [main,oldWindow])window.webContents.on('console-message',event=>{if(event.level==='error'){errors.push(event.message);console.error(event.message)}});
 main.webContents.setWindowOpenHandler(()=>({action:'allow',overrideBrowserWindowOptions:options}));
 const js=(w,code)=>w.webContents.executeJavaScript(code,true).catch(error=>{throw Error(code.slice(0,160)+' / '+error+' / '+errors.join('; '))}),wait=async code=>{const until=Date.now()+15000;while(Date.now()<until){if(await js(main,code))return;await new Promise(r=>setTimeout(r,50));}throw Error('Timed out '+code+' / '+await js(main,'document.body.innerText'))};
 await oldWindow.loadURL(oldOrigin+'/seed');await js(oldWindow,'localStorage.setItem('+JSON.stringify(storage)+','+${JSON.stringify(JSON.stringify(oldText))}+');localStorage.setItem("slayer-target-planner-theme","amethyst");');
 await main.loadURL(newOrigin+'/seed');await js(main,'localStorage.setItem('+JSON.stringify(storage)+','+${JSON.stringify(JSON.stringify(currentText))}+');');
 await main.loadURL(newOrigin+'/legacy-import');await js(main,'document.querySelector("#migration-connect").click()');await wait('document.querySelectorAll(".character-choice").length===1');
 assert.equal(await js(main,'document.querySelector(".character-choice").textContent'),'Old player');
 fs.writeFileSync(path.join(__dirname,'review.png'),(await main.webContents.capturePage()).toPNG());
 const before=await js(main,'localStorage.getItem('+JSON.stringify(storage)+')');
 await js(main,'window.originalSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==="slayer-target-planner-v2")throw new DOMException("Storage full","QuotaExceededError");return window.originalSetItem.call(this,key,value)};document.querySelector("#migration-save").click()');
 await wait('document.querySelector("#migration-status").textContent.includes("Could not save")');assert.equal(await js(main,'localStorage.getItem('+JSON.stringify(storage)+')'),before);
 await js(main,'Storage.prototype.setItem=window.originalSetItem;let value=JSON.parse(localStorage.getItem("slayer-target-planner-v2"));let other=structuredClone(value.profiles.find(p=>p.id==="new-player"));other.id="other-tab";other.name="Added in another tab";value.profiles.push(other);localStorage.setItem("slayer-target-planner-v2",JSON.stringify(value));document.querySelector("#migration-save").click()');
 await wait('document.querySelector("#migration-status").textContent.includes("1 characters saved")');
 const after=JSON.parse(await js(main,'localStorage.getItem('+JSON.stringify(storage)+')'));assert.equal(after.profiles.find(p=>p.id==='new-player').points,777);assert.ok(after.profiles.some(p=>p.id==='other-tab'));const copied=after.profiles.find(p=>p.id.startsWith('previous-site-'));assert.equal(copied.points,345);assert.equal(copied.bank.manual[4151],2);assert.equal(await js(main,'localStorage.getItem("slayer-target-planner-theme")'),'amethyst');
 assert.equal(await js(oldWindow,'localStorage.getItem('+JSON.stringify(storage)+')'),${JSON.stringify(oldText)});
 await main.reload();await wait('!!document.querySelector("#migration-connect")');await js(main,'document.querySelector("#migration-connect").click()');await wait('document.querySelector("#migration-status").textContent.includes("1 already transferred")');await js(main,'document.querySelector("#migration-save").click()');await wait('document.querySelector("#migration-status").textContent.includes("0 characters saved")');
 assert.equal(JSON.parse(await js(main,'localStorage.getItem('+JSON.stringify(storage)+')')).profiles.filter(p=>p.id.startsWith('previous-site-')).length,1);
 await js(main,'document.querySelector(".actions a").click()');await wait('!!document.querySelector("#profile-select")');assert.equal(await js(main,'document.querySelector("#profile-select").selectedOptions[0].textContent'),copied.name);
 assert.ok(requests.every(r=>r.method==='GET'&&!r.url.includes('Old%20player')&&!r.url.includes('bank.manual')));assert.deepEqual(errors,[]);
 fs.writeFileSync(path.join(__dirname,'result.json'),JSON.stringify({passed:true,requests:requests.length,profiles:after.profiles.length,oldDataUnchanged:true,quotaSafe:true,duplicateSafe:true,errors},null,2));console.log('LEGACY_MIGRATION_UI_PASSED '+__dirname);app.exit(0);
}).catch(error=>{console.error(error.stack);app.exit(1)});setTimeout(()=>app.exit(2),45000);
`);
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const result=spawnSync(path.resolve('node_modules/electron/dist/electron.exe'),[path.join(root,'runner.cjs')],{env,encoding:'utf8',windowsHide:true,timeout:50000});
 assert.equal(result.status,0,result.stderr||result.stdout||String(result.error));assert.match(result.stdout,/LEGACY_MIGRATION_UI_PASSED/);
});

