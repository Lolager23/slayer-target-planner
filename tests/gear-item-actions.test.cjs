const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process'),{buildSync}=require('esbuild');

test('real renderer gear icons open slot comparisons while only item text follows Wiki links',{skip:process.platform!=='win32'},()=>{
 const scratch=path.resolve('.desktop-build/gear-action-tests');fs.mkdirSync(scratch,{recursive:true});const root=fs.mkdtempSync(path.join(scratch,'case-'));
 const browser=buildSync({stdin:{contents:`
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
'GEAR_ICON_ACTIONS_PASSED';`,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'iife',platform:'browser'}).outputFiles[0].text;
 const file=path.join(root,'verify.cjs');fs.writeFileSync(file,`
const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');
app.setName('Slayer Gear Action Fixture');app.setPath('userData',path.join(__dirname,'data'));app.disableHardwareAcceleration();
app.whenReady().then(async()=>{const window=new BrowserWindow({show:false,webPreferences:{sandbox:true,contextIsolation:true}});window.webContents.setWindowOpenHandler(()=>({action:'deny'}));await window.loadURL('data:text/html,<html><body></body></html>');const source=fs.readFileSync(path.join(__dirname,'browser.js'),'utf8');const result=await window.webContents.executeJavaScript('(()=>{try{'+source+';return \"GEAR_ICON_ACTIONS_PASSED\"}catch(error){return String(error.stack)}})()',true);if(result!=='GEAR_ICON_ACTIONS_PASSED')throw Error(result);console.log(result);app.exit(0)}).catch(error=>{console.error(error.stack);app.exit(1)});
`);fs.writeFileSync(path.join(root,'browser.js'),browser);
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const result=spawnSync(path.resolve('node_modules/electron/dist/electron.exe'),[file],{env,encoding:'utf8',windowsHide:true,timeout:20000});
 assert.equal(result.status,0,result.stderr||String(result.error));assert.match(result.stdout,/GEAR_ICON_ACTIONS_PASSED/);
});
