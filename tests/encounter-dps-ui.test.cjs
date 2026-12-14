const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{spawnSync}=require('node:child_process');
const c=require('../.desktop-build/core.cjs');
test('Dark Ankou comparison uses calculated DPS until its Combat method is overridden in the actual UI',{skip:process.platform!=='win32',timeout:70000},()=>{
 const scratch=path.resolve('.desktop-build/encounter-dps-ui');fs.mkdirSync(scratch,{recursive:true});const root=fs.mkdtempSync(path.join(scratch,'case-'));
 const p=c.maxedProfile(c.catalogue);p.id='encounter-dps-ui';p.name='Encounter timing fixture';delete p.maxedPresetVersion;p.assumeAllGear=false;p.bank=c.emptyBank();p.bank.manual[c.itemForLabel('Abyssal whip').id]=1;p.goal.targets=[{assignmentId:'ankou',variantId:'dark-ankou',priority:1}];p.setup={version:2,step:6,complete:true,imports:[],tutorial:'skipped'};
 fs.writeFileSync(path.join(root,'seed.js'),'localStorage.setItem('+JSON.stringify(c.STORAGE)+','+JSON.stringify(c.exportProfiles([p],p.id))+');localStorage.setItem("slayer-welcome-v1","complete");localStorage.setItem("slayer-display-settings-v1",\'{"animations":false}\');');
 fs.copyFileSync(path.resolve('dist/app-icon.png'),path.join(root,'app-icon.png'));
 fs.writeFileSync(path.join(root,'app.html'),'<html><head><link rel="stylesheet" href="'+pathToFileURL(path.resolve('dist/style.css')).href+'"><script src="seed.js"></script><script defer src="'+pathToFileURL(path.resolve('dist/planner.js')).href+'"></script></head><body><div id="app"></div></body></html>');
 fs.writeFileSync(path.join(root,'runner.cjs'),`
const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');app.setPath('userData',path.join(__dirname,'data'));app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const window=new BrowserWindow({show:false,width:1500,height:1100,webPreferences:{sandbox:true,contextIsolation:true,backgroundThrottling:false}}),errors=[];
 window.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message)});await window.loadFile(path.join(__dirname,'app.html'));
 const js=code=>window.webContents.executeJavaScript(code,true).catch(error=>{throw Error(code+' / '+error+' / '+errors.join('; '))}),wait=async code=>{const until=Date.now()+45000;while(Date.now()<until){if(await js(code))return;await new Promise(r=>setTimeout(r,75));}throw Error('Timed out '+code+' / '+await js('document.body.innerText.slice(0,5000)'));};
 await wait('!!document.querySelector("[data-route=variants]")');await js('document.querySelector("[data-route=variants]").click()');await wait('!!document.querySelector("#reward-assignment")');
 await js('let a=document.querySelector("#reward-assignment");a.value="ankou";a.dispatchEvent(new Event("change",{bubbles:true}));');
 const row='document.querySelector("[data-reward-guide=dark-ankou]")?.closest("tr")';
 await wait(row+'?.innerText.includes("Calculated DPS · extra phase downtime excluded")');assert.ok(await js(row+'.querySelector("[data-metric=kills]").textContent')!=='Unknown');assert.equal(await js(row+'.querySelector(".notice.error")===null'),true);
 const capture=async name=>{await js(row+'.scrollIntoView({block:"center"})');await js('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))');await new Promise(r=>setTimeout(r,300));fs.writeFileSync(path.join(__dirname,name+'.png'),(await window.webContents.capturePage()).toPNG());};
 await capture('calculated');
 await js('let r='+row+';r.querySelector("details").open=true;r.querySelector("[data-reward-method]").click();');
 await wait('document.querySelector("#method-variant")?.value==="dark-ankou"');await wait('document.querySelector(".notice[aria-label]")?.textContent.includes("Calculated")');
 await js('let rate=document.querySelector("[data-method-field=rate]");rate.value="100";rate.dispatchEvent(new Event("input",{bubbles:true}));let timing=document.querySelector("[data-method-field=timing]");timing.value="kills-hour";timing.dispatchEvent(new Event("change",{bubbles:true}));');
 await wait('document.body.textContent.includes("Measured timing retained")');await js('document.querySelector("[data-route=variants]").click()');
 await wait(row+'?.innerText.includes("Manual rate · Measured kills/hour")');assert.equal(await js(row+'.querySelector("[data-metric=kills]").textContent'),'100');
 const saved=await js('JSON.parse(localStorage.getItem("slayer-target-planner-v2")).profiles.find(p=>p.id==="encounter-dps-ui").methods["ankou::dark-ankou"]');assert.equal(saved.timing,'kills-hour');assert.equal(saved.rate,100);assert.deepEqual(errors,[]);
 await capture('measured');
 for(const width of [320,390]){
  window.setContentSize(width,900);
  await wait('Math.abs(window.innerWidth-'+width+')<2');
  assert.equal(await js('document.querySelector(".sidebar [aria-current]").getBoundingClientRect().right<=innerWidth && document.querySelector("#planner-more").offsetWidth>0'),true);
  for(const sort of ['xp','kills','gold','profit']){
   await js('(()=>{const control=document.querySelector("#reward-sort");control.value="'+sort+'";control.dispatchEvent(new Event("change",{bubbles:true}));})()');
   const layout=await js('(()=>{const cell=document.querySelector(".variant-primary"),table=cell.closest(".variant-table");return [cell.dataset.metric,cell.clientWidth>0,cell.scrollWidth<=cell.clientWidth,table.scrollWidth<=table.clientWidth,document.documentElement.scrollWidth<=innerWidth]})()');
   assert.deepEqual(layout,[sort,true,true,true,true]);
  }
 }
 window.setContentSize(1500,1100);
 await js(row+'.querySelector("[data-reward-guide]").click()');
 await wait('document.querySelector(".active-timing")?.innerText.includes("Manual rate · Measured kills/hour")');
 await js('document.querySelector(".active-timing [data-issue-route=methods]").click()');
 await wait('document.querySelector("#method-variant")?.value==="dark-ankou"');
 await js('document.querySelector("[data-settings-section=settings-combat]").click()');
 await wait('document.activeElement?.id==="settings-combat" && document.activeElement.getBoundingClientRect().top < 80');
 await js('document.querySelector("[data-route=data]").click()');
 assert.equal(await js('document.querySelector("#data-assumptions").getBoundingClientRect().top < document.querySelector("#mortimer-modifiers").getBoundingClientRect().top'),true);
 await js('document.querySelector("[data-route=plan]").click()');
 await wait('document.querySelector(".active-timing")?.textContent.includes("Manual rate · Measured kills/hour")');
 await js('document.querySelector("[data-hunt-picker]").click();let field=document.querySelector(".creature-dialog input");field.value="Kraken";field.dispatchEvent(new Event("input",{bubbles:true}));for(const key of ["ArrowDown","Enter"])field.dispatchEvent(new KeyboardEvent("keydown",{key,bubbles:true}));');
 await wait('document.activeElement?.dataset.huntPicker==="0" && document.activeElement.textContent.includes("Kraken")');
 await js('document.querySelector(".hunt-preparation [data-current-hunt]").click()');
 await wait('document.querySelector("#reward-assignment")?.value==="cave kraken"');
 assert.deepEqual(errors,[]);
 await js('document.querySelector(".sidebar [data-route=guide]").click()');
 await wait('document.querySelector("#panel-guide-owned-gear")?.offsetHeight>0');
 const choose=async id=>{
   await js('document.querySelector(".page-sections [data-section-view='+id+']").click()');
   await wait('document.querySelector("#panel-'+id+'")?.offsetHeight>0');
   assert.equal(await js('document.querySelectorAll("[data-section-panel]:not([hidden])").length'),1);
   assert.equal(await js('document.querySelector(".page-sections [aria-pressed=true]").dataset.sectionView'),id);
 };
 await choose('guide-locations');
 await js('document.querySelector("[data-settings-section=panel-travel]").click()');
 await wait('document.querySelector("#travel-options")?.offsetHeight>0');
 await js('(()=>{const q=document.querySelector("#travel-filter");q.value="no match 123";q.dispatchEvent(new Event("input",{bubbles:true}))})()');
 assert.equal(await js('document.querySelectorAll(".travel-choice:not([hidden])").length'),0);
 await choose('combat');
 await js('document.querySelector(".sidebar [data-route=bank]").click()');
 await choose('add');await choose('imports');await choose('stock');
 await js('document.querySelector(".sidebar [data-route=account]").click()');
 await choose('unlocks');
 await js('(()=>{const q=document.querySelector("#unlock-access-search");q.value="Basilocked";q.dispatchEvent(new Event("input",{bubbles:true}))})()');
 assert.equal(await js('document.querySelector("#panel-unlocks:not([hidden]) [data-key=basilocked]").offsetWidth>0'),true);
 await choose('extensions');
 assert.equal(await js('document.querySelector("#extension-access-search").value'),'');
 await js('document.querySelector(".sidebar [data-route=tasks]").click()');
 await wait('document.querySelector(".task-list tbody tr")');
 assert.equal(await js('document.querySelectorAll(".task-list tbody tr").length'),12);
 await js('document.querySelector(".task-pages button:enabled").click()');
 assert.match(await js('document.querySelector("#task-results").textContent'),/Page 2/);
 await js('document.querySelector(".sidebar [data-route=settings]").click()');
 assert.equal(await js('document.querySelector(".page-sections [aria-pressed=true]").dataset.sectionView'),'display');
 assert.deepEqual(errors,[]);
 console.log('ENCOUNTER_DPS_UI_PASSED '+__dirname);app.exit(0);
}).catch(error=>{console.error(error.stack);app.exit(1)});setTimeout(()=>app.exit(2),60000);
`);
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const result=spawnSync(path.resolve('node_modules/electron/dist/electron.exe'),[path.join(root,'runner.cjs')],{env,encoding:'utf8',windowsHide:true,timeout:65000});
 assert.equal(result.status,0,result.stderr||result.stdout||String(result.error));assert.match(result.stdout,/ENCOUNTER_DPS_UI_PASSED/);
});
