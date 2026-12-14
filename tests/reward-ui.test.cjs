const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{spawnSync}=require('node:child_process');
const c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs');
test('actual app navigates between variant comparison and XP hunts and reprices edits without a gear recalculation',{skip:process.platform!=='win32',timeout:90000},()=>{
 const scratch=path.resolve('.desktop-build/reward-ui-tests');fs.mkdirSync(scratch,{recursive:true});const root=fs.mkdtempSync(path.join(scratch,'case-'));
 const p=c.maxedProfile(c.catalogue);p.id='xp-ui-fixture';p.name='XP UI fixture';delete p.maxedPresetVersion;p.assumeAllGear=false;p.bank=c.emptyBank();p.combat.enabled=false;p.blockLimit=0;p.applySetup=false;p.goal.targets=[{assignmentId:'hellhounds',variantId:'hellhound',priority:1}];p.setup={version:2,step:6,complete:true,imports:[],tutorial:'skipped'};
 for(const name of ['Abyssal whip','Staff of fire','Mirror shield','Facemask'])p.bank.manual[c.itemForLabel(name).id]=1;
 const baseline=c.clone(p);baseline.id='xp-baseline';baseline.name='Slayer 66';baseline.huntMode='xp';baseline.levels.slayer=66;
 const seed='localStorage.clear();localStorage.setItem('+JSON.stringify(c.STORAGE)+','+JSON.stringify(c.exportProfiles([p,baseline],p.id))+');localStorage.setItem("slayer-welcome-v1","complete");localStorage.setItem("slayer-creature-guide-v1",'+JSON.stringify(JSON.stringify({...g.defaultGuideState(),variantId:'hellhound',formId:g.GUIDE.records.hellhound.defaultForm}))+');const NativeWorker=window.Worker;window.workerCount=0;window.Worker=class extends NativeWorker{constructor(...args){super(...args);window.workerCount++}};';
 fs.writeFileSync(path.join(root,'seed.js'),seed);fs.copyFileSync(path.resolve('dist/app-icon.png'),path.join(root,'app-icon.png'));
 fs.writeFileSync(path.join(root,'app.html'),'<html><head><link rel="stylesheet" href="'+pathToFileURL(path.resolve('dist/style.css')).href+'"><script src="seed.js"></script><script defer src="'+pathToFileURL(path.resolve('dist/planner.js')).href+'"></script></head><body><div id="app"></div></body></html>');
 fs.writeFileSync(path.join(root,'run.cjs'),`
 const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');
 app.setName('Slayer Rewards UI Fixture');app.setPath('userData',path.join(__dirname,'data'));app.disableHardwareAcceleration();
 app.whenReady().then(async()=>{const window=new BrowserWindow({show:false,width:1500,height:1100,webPreferences:{sandbox:true,contextIsolation:true}});window.webContents.setWindowOpenHandler(()=>({action:'deny'}));const errors=[];window.webContents.on('console-message',event=>{if(event.level==='error'){errors.push(event.message);console.error(event.message)}});await window.loadFile(path.join(__dirname,'app.html'));
 const js=code=>window.webContents.executeJavaScript('(()=>eval('+JSON.stringify(code)+'))()',true).catch(error=>{throw Error('Failed '+code+' / '+error)}),wait=async code=>{const end=Date.now()+60000;while(Date.now()<end){if(await js(code))return;await new Promise(r=>setTimeout(r,100));}throw Error('Timed out: '+code+' / '+await js('document.body.innerText.slice(0,3000)'))};
 await wait('!!document.querySelector("[data-route=variants]")');await js('document.querySelector("[data-route=variants]").click()');await wait('!!document.querySelector("#reward-assignment")');await js('let a=document.querySelector("#reward-assignment");a.value="hellhounds";a.dispatchEvent(new Event("change",{bubbles:true}))');await wait('!!document.querySelector("[data-reward-field=lootGpPerKill]")');await wait('!document.querySelector("#status").textContent.includes("Provisional")');
 const before=await js('window.workerCount');
 await js('let i=document.querySelector("#reward-lootGpPerKill-hellhound");i.closest("details").open=true;i.focus();i.value="5000";i.dispatchEvent(new Event("input",{bubbles:true}));let j=document.querySelector("#reward-suppliesGpPerKill-hellhound");j.value="100";j.dispatchEvent(new Event("input",{bubbles:true}));');
 if(await js('window.workerCount')!==before)throw Error('Economy edits restarted a calculation worker');
 if(!await js('JSON.parse(localStorage.getItem("slayer-target-planner-v2")).profiles.find(p=>p.id==="xp-ui-fixture").economy.hellhound.lootGpPerKill===5000'))throw Error('Economy override was not saved');
 await js('document.querySelector("[data-route=plan]").click();let h=document.querySelector("[data-setting=huntMode]");h.value="xp";h.dispatchEvent(new Event("change",{bubbles:true}));');
 await wait('document.querySelector("h1")?.textContent==="Maximise Slayer XP"');await wait('!!document.querySelector("[data-xp-master]")');await wait('document.querySelectorAll("[data-xp-master]").length===${c.catalogue.masters.length}');await wait('!document.querySelector("#status").textContent.includes("Provisional")');
 if(!await js('document.body.textContent.includes("Slayer XP / h")&&document.body.textContent.includes("Save these blocks as a proposal")'))throw Error('XP results or task policy missing');
 const activeRates=await js('document.querySelector("#panel-xp-masters tbody").textContent');
 await js('document.querySelector(".sidebar [data-route=compare]").click();let base=document.querySelector("#compare-profile");base.value="xp-baseline";base.dispatchEvent(new Event("change",{bubbles:true}));document.querySelector("[data-action=compare-profiles]").click()');
 await wait('!!document.querySelector("#content tbody")');
 if(!await js('Array.from(document.querySelectorAll("#content tbody tr")).some(r=>r.cells[3].textContent!=="—"&&r.cells[3].textContent!=="0")'))throw Error('XP comparison reused active results');
 await js('document.querySelector(".sidebar [data-route=plan]").click()');
 if(await js('document.querySelector("#panel-xp-masters tbody").textContent')!==activeRates)throw Error('XP comparison replaced active results');
 await js('document.querySelector("[data-xp-master]").click()');
 await wait('document.querySelector("#panel-xp-tasks").offsetHeight>0');
 const workers=await js('window.workerCount');
 await js('document.querySelector("[data-live-offers]").click()');
 await wait('document.querySelector("#mortimer-task-2")?.offsetHeight>0');
 for(const [i,task,modifier,value] of [[0,'aquanites','xp','50'],[1,'crawling hands','quantity','-15'],[2,'dark beasts','points','20']]){
  for(const [field,v] of [['task',task],['kind',modifier],['value',value]]){
   await js('let e=document.querySelector("#mortimer-'+field+'-'+i+'");e.value='+JSON.stringify(v)+';e.dispatchEvent(new Event("change",{bubbles:true}))');
  }
 }
 if(!await js('!!document.querySelector(".mortimer-result")&&document.querySelector("#mortimer-live table").textContent.includes("13,500")'))throw Error('Missing live modifier calculation');
 if(await js('window.workerCount')!==workers)throw Error('Live choices restarted a worker');
 await js('document.querySelector("[data-clear-offers]").click()');
 if(await js('!!document.querySelector(".mortimer-result")'))throw Error('Old recommendation survived clearing');
 fs.writeFileSync(path.join(__dirname,'xp.png'),(await window.webContents.capturePage()).toPNG());
 await js('let h=document.querySelector("[data-setting=huntMode]");h.value="target";h.dispatchEvent(new Event("change",{bubbles:true}));');await wait('Array.from(document.querySelectorAll("select")).some(x=>x.dataset.setting==="goal.kind")');
 if(!await js('JSON.parse(localStorage.getItem("slayer-target-planner-v2")).profiles.find(p=>p.id==="xp-ui-fixture").goal.targets[0].variantId==="hellhound"'))throw Error('XP mode changed the target hunt');
 console.log('REWARD_APP_UI_PASSED');app.exit(0);
 }).catch(error=>{console.error(error.stack);app.exit(1)});
 `);
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const result=spawnSync(path.resolve('node_modules/electron/dist/electron.exe'),[path.join(root,'run.cjs')],{env,encoding:'utf8',windowsHide:true,timeout:80000});
 assert.equal(result.status,0,result.stderr||result.stdout||String(result.error));assert.match(result.stdout,/REWARD_APP_UI_PASSED/);
});
