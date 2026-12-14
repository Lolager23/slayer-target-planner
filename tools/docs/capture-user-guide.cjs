// Run with the project's pinned Electron after npm run build. Only synthetic
// exports and disposable userData are used; no installed app/account is opened.
const {app,BrowserWindow,ipcMain}=require('electron');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),c=require(path.join(root,'.desktop-build/core.cjs')),g=require(path.join(root,'.desktop-build/guide.cjs'));
const output=path.join(root,'docs/images'),scratch=path.join(root,'.desktop-build/docs-guide',String(Date.now()));
fs.mkdirSync(scratch,{recursive:true});fs.mkdirSync(output,{recursive:true});
// A Windows GUI launch can outlive the shell that owned stdout and stderr.
function report(message){
 fs.appendFileSync(path.join(scratch,'capture.log'),message+'\n');
 if(process.stdout.isTTY)console.log(message);
}
app.setPath('userData',path.join(scratch,'user-data'));app.disableHardwareAcceleration();app.on('window-all-closed',()=>{});
const d=c.catalogue,stamp={account_name:'Example',session_id:'documentation-demo',exported_at:'2026-12-07T12:00:00Z'};
const names=['Abyssal whip','Dragon scimitar','Slayer helmet (i)','Mirror shield',"Karil's leathertop","Karil's leatherskirt","Torag's platebody","Torag's platelegs",'Proselyte hauberk','Proselyte cuisse','Rune crossbow','Runite bolts','Trident of the seas',"Ahrim's robetop","Ahrim's robeskirt",'Amulet of fury','Barrows gloves','Dragon boots','Fire cape'];
const items=names.map(name=>{const item=c.itemForLabel(name);assert.ok(item,name);return {id:item.id,quantity:name==='Runite bolts'?2000:1};});
const file=(name,value)=>({name,text:JSON.stringify({...stamp,...value})});
const files=[
 file('character.json',{stats:Object.fromEntries('attack strength defence hitpoints ranged magic prayer slayer agility firemaking sailing mining woodcutting crafting thieving fishing farming'.split(' ').map(skill=>[skill,{real_level:skill==='prayer'?77:85,boosted_level:99}]))}),
 file('bank.json',{kind:'bank',items:[...items,{id:995,quantity:1000000}]}),
 file('inventory.json',{kind:'inventory',items:[]}),file('equipment.json',{kind:'equipment',items:[]}),
 file('quests.json',{quests:[{name:'The Fremennik Trials',state:'FINISHED'},{name:'The Fremennik Isles',state:'FINISHED'},{name:'The Fremennik Exiles',state:'FINISHED'}]}),
 file('diaries.json',{diaries:{'Lumbridge & Draynor':{elite:{complete:false}},'Kourend & Kebos':{elite:{complete:false}},'Western Provinces':{elite:{complete:false}}}})
];
ipcMain.handle('character-exports',()=>({source:'automatic',folder:'Example',files}));
ipcMain.handle('app-update',()=>({version:'4.4.0',phase:'up-to-date',enabled:false,message:'Documentation demo; no update downloads'}));
ipcMain.handle('compact-mode',()=>{});
let win;const errors=[],screens=[];
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const js=code=>win.webContents.executeJavaScript(code);
async function until(code){for(let n=0;n<600;n++){if(await js(code))return;await wait(50);}throw Error('Timed out: '+code);}
function window(){const next=new BrowserWindow({show:false,width:1400,height:1100,webPreferences:{offscreen:true,backgroundThrottling:false,sandbox:true,contextIsolation:true,nodeIntegration:false,preload:path.join(root,'desktop/preload.cjs')}});next.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message)});return next;}
async function open(profile,hash=''){
 if(!win){win=window();await win.loadFile(path.join(root,'dist/index.html'));}
 const seed=profile?`localStorage.clear();localStorage.setItem(${JSON.stringify(c.STORAGE)},${JSON.stringify(c.exportProfiles([profile],profile.id))});localStorage.setItem('slayer-welcome-v1','complete');localStorage.setItem(${JSON.stringify(g.GUIDE_KEY)},${JSON.stringify(JSON.stringify({...g.defaultGuideState(),variantId:'basilisk-knight',assignmentId:'basilisks',approach:'melee-tank'}))});`:'localStorage.clear();';
 await js(seed);const old=win;win=window();old.destroy();await win.loadFile(path.join(root,'dist/index.html'),{hash});
 await until("!!document.querySelector('#content h1')");
}
async function click(selector){await js(`document.querySelector(${JSON.stringify(selector)}).click()`);await wait(150);}
async function scroll(selector){await js(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'start',behavior:'instant'});scrollBy({top:-120,behavior:'instant'})`);await wait(750);}
async function input(selector,value){await js(`{const input=document.querySelector(${JSON.stringify(selector)});input.value=${JSON.stringify(value)};input.dispatchEvent(new Event('input',{bubbles:true}));}`);await wait(200);}
async function capture(name,callouts){
 await wait(800);
 const result=await js(`(${function(list){
  document.querySelector('#documentation-callouts')?.remove();
  const layer=document.createElement('div');layer.id='documentation-callouts';
  Object.assign(layer.style,{position:'fixed',inset:'0',pointerEvents:'none',zIndex:'2147483647',fontFamily:'Arial,sans-serif'});
  const dialog=document.querySelector('dialog[open]');
  const badge=document.createElement('div');badge.textContent=dialog?'DEMO':'DEMO CHARACTER · ANNOTATED GUIDE';
  Object.assign(badge.style,{position:'absolute',right:'14px',bottom:'12px',padding:'7px 11px',background:'#101b16',color:'#ffe39a',border:'1px solid #e2ba64',borderRadius:'7px',fontSize:'13px'});layer.append(badge);
  if(dialog){const rect=dialog.getBoundingClientRect();Object.assign(badge.style,{right:'auto',bottom:'auto',left:rect.right-95+'px',top:rect.top+17+'px'});}
  for(const [index,entry]of list.entries()){
   const element=document.querySelector(entry.selector);if(!element)return {error:'Missing annotation target: '+entry.selector};
   const rect=element.getBoundingClientRect();if(rect.width===0||rect.height===0||rect.bottom<0||rect.top>innerHeight)return {error:'Annotation target outside screenshot: '+entry.selector};
   const box=document.createElement('div');Object.assign(box.style,{position:'absolute',left:rect.left-4+'px',top:rect.top-4+'px',width:rect.width+8+'px',height:rect.height+8+'px',border:'3px solid #ffd166',borderRadius:'9px',boxSizing:'border-box',boxShadow:'0 0 0 1px #152018'});layer.append(box);
   const label=document.createElement('div');label.textContent=(index+1)+'  '+entry.text;
   Object.assign(label.style,{position:'absolute',left:Math.max(8,Math.min(innerWidth-365,rect.left+(entry.dx||0)))+'px',top:Math.max(6,Math.min(innerHeight-50,(entry.below?rect.bottom+8:rect.top-37)+(entry.dy||0)))+'px',padding:'7px 10px',background:'#ffd166',color:'#101b16',fontSize:'17px',fontWeight:'700',border:'1px solid #0c1711',borderRadius:'6px',whiteSpace:'nowrap',boxShadow:'0 3px 10px #0008'});layer.append(label);
  }
  (dialog||document.body).append(layer);
 }.toString()})(${JSON.stringify(callouts)})`);
 if(result?.error)throw Error(result.error);
 const rectangle=name==='first-launch'?await js("(()=>{const r=document.querySelector('.welcome-dialog').getBoundingClientRect();return {x:Math.floor(r.x-24),y:Math.floor(r.y-24),width:Math.ceil(r.width+48),height:Math.ceil(r.height+48)}})()"):name==='hunt-planner'?undefined:{x:280,y:0,width:1120,height:win.getContentSize()[1]};
 await wait(120);fs.writeFileSync(path.join(output,name+'.png'),(await win.webContents.capturePage(rectangle)).toPNG());
 screens.push({file:name+'.png',callouts:callouts.map(c=>c.text)});await js("document.querySelector('#documentation-callouts').remove()");report('Captured '+name);
}
function scenario(){
 const p=c.practiceCharacter(d);p.id='docs-example';p.name='Example';p.assumeAllGear=false;p.combat={...c.defaultCombat(),enabled:false};p.bank=c.emptyBank();for(const item of items)p.bank.manual[item.id]=item.quantity;
 p.strategy='sustainable';p.blockLimit=0;p.simulation.trials=500;p.questPoints=300;return c.validateProfile(d,p);
}
app.whenReady().then(async()=>{
 await open(null);await until("!!document.querySelector('.welcome-dialog[open]')");
 await capture('first-launch',[{selector:'.welcome-dialog [value="create"]',text:'Your character',dx:55,dy:48},{selector:'.welcome-dialog [value="maxed"]',text:'Maxed example',dx:55,dy:48}]);
 const fresh=c.newCharacter(d,'Example');fresh.setup.step=1;await open(fresh);await until("!!document.querySelector('[data-action=apply-account-exports]')");
 await scroll('.export-discovery');
 await capture('import-review',[{selector:'.export-discovery .tools',text:'Find or choose your exports',dx:620,dy:37},{selector:'#content section.notice h3',text:'Check the character and files',dx:410,dy:36},{selector:'[data-action=apply-account-exports]',text:'Apply after reviewing',dx:415,dy:37}]);
 await click('[data-action=apply-account-exports]');await click('[data-setup-step="2"]');await scroll('.setup-page');
 await capture('account-facts',[{selector:'#content [data-setting="points"]',text:'Enter Slayer points',dy:-25},{selector:'#content [data-setting="reserve"]',text:'Set your reserve',below:true},{selector:'#content [data-setting="streaks.normal"]',text:'Check the task streak',dy:-25}]);
 const p=scenario();await open(p);await until("document.querySelector('#status')?.textContent.includes('10 master plans')&&!!document.querySelector('#master-comparison [data-master=duradel]')");await wait(500);
 await js('scrollTo(0,0)');await capture('hunt-planner',[{selector:'.target-emblem',text:'Choose an assignment and creature',dx:250,dy:51},{selector:'[data-setting="goal.kind"]',text:'Choose the stopping event'},{selector:'[data-setting="strategy"]',text:'Choose a task strategy'},{selector:'[data-setting="objective"]',text:'Choose what to rank',below:true}]);
 win.setSize(1400,1280);await click('[data-master="duradel"]');await until("document.querySelector('#selected-plan-title')?.textContent.includes('Duradel')");await input('#hunt-task-search','Waterfiends');await scroll('#hunt-task-search');
 await capture('task-decisions',[{selector:'#hunt-task-search',text:'Look up the task you rolled'},{selector:'#hunt-task-results',text:'Follow the affordable action',below:true},{selector:'.skip-policy h3',text:'Full and partial skips are separate',dy:-6}]);
 await click('[data-qol="forecast"]');await click('#hunt-simulation > summary');await click('[data-action="simulate"]');await until("!!document.querySelector('#hunt-simulation svg')||document.querySelector('#hunt-simulation')?.textContent.includes('Completed trials')");await scroll('#hunt-simulation');
 await capture('simulation',[{selector:'#hunt-simulation .metrics',text:'Read success and time together'},{selector:'#hunt-simulation h3',text:'Tasks and kills per hunt',dx:500,dy:34}]);
 await open(p,'creature-guide');win.setSize(1400,1400);await until("!!document.querySelector('[data-gear-family=melee][data-gear-slot=shield]')");await scroll('.owned-style-grid');
 await capture('creature-gear',[{selector:'[data-gear-family=melee][data-gear-slot=shield]',text:'Required protection is retained'},{selector:'[data-use-style=melee]',text:'Apply this style to task timing',below:true},{selector:'[data-gear-family=ranged][data-gear-slot=weapon]',text:'Click the icon to compare swaps',below:true}]);
 await open(p,'bank');await until("!!document.querySelector('#bank-page-size')");await scroll('.bank-owned');
 await capture('bank-gear',[{selector:'#bank-page-size',text:'Choose visible rows',dx:-125,dy:35},{selector:'#bank-slot',text:'Filter by gear slot',below:true},{selector:'[data-bank-sort=quantity]',text:'Click a heading to sort'},{selector:'[data-bank-quantity]',text:'Manual quantity is an owned total',below:true}]);
 assert.deepEqual(errors,[]);const manifest={application:JSON.parse(fs.readFileSync(path.join(root,'package.json'))).version,syntheticDataOnly:true,screens};fs.writeFileSync(path.join(output,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');report('Documentation captures passed. No real character data was read.');app.exit(0);
}).catch(error=>{report(error.stack||String(error));app.exit(1)});
