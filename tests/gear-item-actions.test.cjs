const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process'),{buildSync}=require('esbuild');

function verifyBrowser(contents,marker){
 const scratch=path.resolve('.desktop-build/gear-action-tests');fs.mkdirSync(scratch,{recursive:true});const root=fs.mkdtempSync(path.join(scratch,'case-'));
 const browser=buildSync({stdin:{contents,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'iife',platform:'browser'}).outputFiles[0].text;
 const file=path.join(root,'verify.cjs');fs.writeFileSync(file,`
const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),marker=${JSON.stringify(marker)};
app.setName('Slayer Gear Action Fixture');app.setPath('userData',path.join(__dirname,'data'));app.disableHardwareAcceleration();
app.whenReady().then(async()=>{const window=new BrowserWindow({show:false,webPreferences:{sandbox:true,contextIsolation:true}});window.webContents.setWindowOpenHandler(()=>({action:'deny'}));await window.loadURL('data:text/html,<html><body></body></html>');const source=fs.readFileSync(path.join(__dirname,'browser.js'),'utf8');const result=await window.webContents.executeJavaScript('(async()=>{try{'+source+';return typeof globalThis.fixtureCheck==="function"?await globalThis.fixtureCheck():'+JSON.stringify(marker)+'}catch(error){return String(error.stack)}})()',true);if(result!==marker)throw Error(result);console.log(marker);app.exit(0)}).catch(error=>{console.error(error.stack);app.exit(1)});
`);fs.writeFileSync(path.join(root,'browser.js'),browser);
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const result=spawnSync(path.resolve('node_modules/electron/dist/electron.exe'),[file],{env,encoding:'utf8',windowsHide:true,timeout:20000});
 assert.equal(result.status,0,result.stderr||String(result.error));assert.ok(result.stdout.includes(marker));
}

test('real renderer gear icons open slot comparisons while only item text follows Wiki links',{skip:process.platform!=='win32'},()=>verifyBrowser(`
import {ownedItemLink} from './src/ui/owned-items';
import {itemText} from './src/ui/item-links';
import {GearInspector} from './src/ui/gear-inspector';
import {calculationCache} from './src/state/calculation-cache';
Object.defineProperty(calculationCache,'available',{get:()=>false});
import {installSelectionSurfaces,enhanceSelectionSurfaces} from './src/ui/selection-surfaces';
const item={id:4151,name:'Abyssal whip'},slot=(id,content,tier='')=>'<div id="'+id+'" class="guide-slot" data-gear-slot="weapon" data-gear-family="melee" '+(tier?'data-gear-tier="'+tier+'"':'')+'><strong>'+content+'</strong><button data-gear-info aria-label="Compare weapon">ⓘ</button></div>';
document.body.innerHTML=slot('owned',ownedItemLink(item))+slot('example',itemText(item.name),'mid');
const requests=[];let wikiClicks=0;window.Worker=class {postMessage(value){requests.push(value)}terminate(){}};
const result={supported:true,family:'melee',loadout:{weapon:4151}},context={key:'fixture',profile:{id:'fixture'},guide:{variantId:'hellhound'},results:{mid:result,styles:{melee:result}}};
new GearInspector('fixture',()=>context);installSelectionSurfaces();enhanceSelectionSurfaces(document);
window.addEventListener('click',event=>{if(event.target.closest('a')){wikiClicks++;event.preventDefault()}});
const check=(condition,message)=>{if(!condition)throw Error(message)};
for(const [index,id] of ['owned','example'].entries()){
 const box=document.getElementById(id),icon=box.querySelector('.owned-item-icon,.item-icon'),link=box.querySelector('a'),panel=document.getElementById('gear-comparison');
 check(!icon.closest('a'),'Icon remains inside Wiki link');check(link.href.endsWith('/Abyssal_whip'),'Incorrect Wiki destination');
 link.click();check(!panel.matches(':popover-open'),'Wiki text opened the comparison');check(requests.length===index,'Wiki text started comparison work');
 icon.click();check(panel.matches(':popover-open'),'Icon failed to open comparison');check(requests.length===index+1,'Icon did not start exactly one comparison');check(requests.at(-1).slot==='weapon','Wrong slot compared');check(wikiClicks===index+1,'Icon followed Wiki link');
 document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));check(!panel.matches(':popover-open'),'Escape failed to close comparison');
}
'GEAR_ICON_ACTIONS_PASSED';`,'GEAR_ICON_ACTIONS_PASSED'));

test('real renderer requires an unchecked opt-in for override rows and resets it on reopening',{skip:process.platform!=='win32'},()=>verifyBrowser(`
import {GearInspector} from './src/ui/gear-inspector';
import {itemForLabel} from './src/combat/equipment';
import {calculationCache} from './src/state/calculation-cache';
import {installSelectionSurfaces} from './src/ui/selection-surfaces';
Object.defineProperty(calculationCache,'available',{get:()=>false});
const safe=itemForLabel('Mirror shield'),override=itemForLabel('Dragon defender'),outclassed=itemForLabel('Rune kiteshield');
const row=(item,selected=false,requiresEquipmentOverride=false)=>({id:item.id,name:item.name,selected,requiresEquipmentOverride,owned:true,dps:5,aggregateDps:5,delta:0,prayer:0,defence:20,defensive:{},reason:'fixture',equipmentWarnings:requiresEquipmentOverride?['Missing required mirror shield protection.']:[]});
const comparison={slot:'shield',selectedId:safe.id,reason:'fixture',context:'fixture',notes:'fixture',rows:[row(safe,true),row(override,false,true)],outclassed:[row(outclassed,false,true)]};
let calculations=0;const picked=[];window.Worker=class{postMessage(request){calculations++;queueMicrotask(()=>this.onmessage({data:{id:request.id,kind:'gear-detail',result:comparison}}))}terminate(){}};
document.body.innerHTML='<div data-gear-slot="shield" data-gear-family="melee"><button data-gear-info>Compare</button></div>';
const result={supported:true,family:'melee',loadout:{shield:safe.id}},profile={id:'fixture'},context={key:'fixture',profile,guide:{variantId:'basilisk-knight'},results:{styles:{melee:result}}};
new GearInspector('fixture',()=>context,choice=>picked.push(choice));installSelectionSurfaces();
globalThis.fixtureCheck=async()=>{
 const check=(condition,message)=>{if(!condition)throw Error(message)},open=()=>document.querySelector('[data-gear-info]').click(),pick=id=>document.querySelector('[data-gear-pick="'+id+'"]');
 open();await Promise.resolve();const panel=document.getElementById('gear-comparison'),before=JSON.stringify(profile);
 check(!panel.querySelector('[data-gear-overrides]').checked,'Override checkbox defaults on');check(!pick(override.id)&&!pick(outclassed.id),'Overrides revealed before opt-in');check(!panel.querySelector('.outclassed-gear'),'Outclassed disclosure leaked override rows');
 const forged=document.createElement('button');forged.dataset.gearPick=String(override.id);panel.append(forged);forged.click();check(picked.length===0,'Disabled override was selectable');forged.remove();
 panel.querySelector('[data-gear-defences]').click();panel.querySelector('[data-gear-overrides]').click();
 check(panel.querySelector('[data-gear-overrides]').checked,'Opt-in did not remain checked');check(panel.querySelector('[data-gear-defences]').checked,'Defence choice was lost');check(document.activeElement===panel.querySelector('[data-gear-overrides]'),'Checkbox focus was lost');
 check(pick(override.id)&&pick(outclassed.id),'Opt-in did not reveal both override lists');check(panel.textContent.includes('Missing required mirror shield'),'Warning disappeared');
 const warning=document.getElementById(pick(override.id).getAttribute('aria-describedby')),table=warning.closest('table'),headers=table.querySelectorAll('th').length;
 check(warning.parentElement.classList.contains('gear-warning-row'),'Warning remains inside equipment cell');check(warning.colSpan===headers,'Warning does not span expanded columns');check(warning.parentElement.previousElementSibling.contains(pick(override.id)),'Warning separated from its equipment');
 const warningId=warning.parentElement.id,toggle=()=>panel.querySelector('[data-gear-warning="'+warningId+'"]');
 check(warning.parentElement.hidden,'Warning is expanded before clicking');check(toggle().textContent==='!'&&toggle().getAttribute('aria-expanded')==='false','Missing collapsed warning icon');check(toggle().getAttribute('aria-controls')===warningId,'Warning icon controls another row');
 toggle().querySelector('span').click();check(!warning.parentElement.hidden&&toggle().getAttribute('aria-expanded')==='true','Icon did not expand its warning');check(picked.length===0&&calculations===1,'Expanding warning selected gear or recalculated');check(panel.matches(':popover-open'),'Expanding warning closed comparison');
 const otherWarning=document.getElementById(pick(outclassed.id).getAttribute('aria-describedby'));check(otherWarning.parentElement.hidden,'Expanding a warning opened another item warning');
 panel.querySelector('[data-gear-defences]').click();const resized=document.getElementById(pick(override.id).getAttribute('aria-describedby'));check(resized.colSpan===headers-5,'Warning colspan did not follow hidden defensive columns');check(!resized.parentElement.hidden&&toggle().getAttribute('aria-expanded')==='true','Defence toggle lost expanded warning');
 toggle().click();check(resized.parentElement.hidden&&toggle().getAttribute('aria-expanded')==='false','Warning did not collapse on a second click');check(picked.length===0,'Collapsing warning selected gear');
 panel.querySelector('[data-gear-defences]').click();pick(override.id).click();check(picked.length===1&&picked[0].id===override.id,'Enabled override selection failed');
 panel.querySelector('[data-gear-overrides]').click();check(!pick(override.id)&&!pick(outclassed.id),'Unchecking did not hide overrides');check(panel.querySelector('[data-gear-defences]').checked,'Defences reset after hiding');check(calculations===1,'Toggling started new calculations');check(JSON.stringify(profile)===before,'Toggling changed character data');
 panel.querySelector('[data-gear-overrides]').click();toggle().click();check(!document.getElementById(warningId).hidden,'Warning did not expand after revealing overrides again');
 panel.querySelector('[data-gear-close]').click();open();check(!panel.querySelector('[data-gear-overrides]').checked&&!pick(override.id),'Cached reopening retained opt-in');panel.querySelector('[data-gear-overrides]').click();check(document.getElementById(warningId).hidden,'Cached reopening retained expanded warning');check(calculations===1,'Cached reopening recalculated');return 'GEAR_OVERRIDE_TOGGLE_PASSED';
};`,'GEAR_OVERRIDE_TOGGLE_PASSED'));
