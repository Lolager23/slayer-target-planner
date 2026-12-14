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

test('weapon search prioritises the requested item and keeps a focused preview stable while results arrive',{skip:process.platform!=='win32'},()=>verifyBrowser(`
import {GearInspector} from './src/ui/gear-inspector';
import {calculationCache} from './src/state/calculation-cache';
import {catalogue,maxedProfile,emptyBank,itemForLabel,bestOwnedGear,compareOwnedSlot} from './src/core';
import {GUIDE,defaultGuideState,guideForm,selectedLocation} from './src/guide/model';
Object.defineProperty(calculationCache,'available',{get:()=>false});
const p=maxedProfile(catalogue);p.assumeAllGear=false;p.bank=emptyBank();
for(const name of ['Dragon scimitar','Mirror shield','Ursine chainmace'])p.bank.manual[itemForLabel(name).id]=1;
const guide={...defaultGuideState(),approach:'melee-tank'},record=GUIDE.records[guide.variantId],form=guideForm(record,guide);
const result=bestOwnedGear(p,record,form,guide,selectedLocation(record,form,guide,p));
const requests=[];let worker,picked=0;
window.Worker=class{constructor(){worker=this}postMessage(request){requests.push(request)}terminate(){}};
document.body.innerHTML='<div data-gear-slot="weapon" data-gear-family="melee"><button data-gear-info>Compare</button></div>';
new GearInspector('fixture',()=>({key:'same',profile:p,guide,results:{styles:{melee:result}}}),()=>picked++);
const check=(ok,message)=>{if(!ok)throw Error(message)};
document.querySelector('[data-gear-info]').click();
const field=document.querySelector('[data-gear-search]'),id=itemForLabel('Ursine chainmace').id;
check(field===document.activeElement&&document.body.textContent.includes('DPS pending'),'Search or pending names unavailable');
field.value='ursine';field.dispatchEvent(new Event('input',{bubbles:true}));
check(requests.length===2&&requests[1].kind==='gear-priority'&&requests[1].ids[0]===id,'Search did not prioritise the item');
const preview=document.querySelector('[data-gear-preview]');preview.focus();
const comparison=compareOwnedSlot(p,guide,result,'weapon',{rebuildWeapons:true});
const rows=[...comparison.rows,...comparison.outclassed].filter(row=>row.id===id);
const publish=data=>worker.onmessage({data:{id:requests[0].id,...data}});
publish({kind:'gear-item',rows,done:1,total:2,current:'Ursine chainmace'});
check(document.activeElement===preview&&preview.textContent.includes(rows[0].dps.toFixed(3)),'Focused weapon was replaced');
preview.click();const pick=document.querySelector('[data-gear-pick]');
check(pick.textContent.includes('switch to Melee')&&!picked,'Preview did not explain the style change');
pick.focus();publish({kind:'gear-detail',result:comparison});
check(document.activeElement===pick&&field.value==='Ursine chainmace','Completion replaced focused choice or search');
pick.click();check(picked===1,'Expected exactly one explicit selection');
document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
check(document.activeElement===document.querySelector('[data-gear-info]'),'Escape lost keyboard focus');
`,'WEAPON_SEARCH_FOCUS_PASSED'));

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
 panel.querySelector('[data-gear-attacks]').click();panel.querySelector('[data-gear-defences]').click();panel.querySelector('[data-gear-overrides]').click();
 check(panel.querySelector('[data-gear-overrides]').checked,'Opt-in did not remain checked');check(panel.querySelector('[data-gear-defences]').checked,'Defence choice was lost');check(document.activeElement===panel.querySelector('[data-gear-overrides]'),'Checkbox focus was lost');
 check(pick(override.id)&&pick(outclassed.id),'Opt-in did not reveal both override lists');check(panel.textContent.includes('Missing required mirror shield'),'Warning disappeared');
 const warning=document.getElementById(pick(override.id).getAttribute('aria-describedby')),table=warning.closest('table'),headers=table.querySelectorAll('th').length;
 check(warning.parentElement.classList.contains('gear-warning-row'),'Warning remains inside equipment cell');check(warning.colSpan===headers,'Warning does not span expanded columns');check(warning.parentElement.previousElementSibling.contains(pick(override.id)),'Warning separated from its equipment');
 const warningId=warning.parentElement.id,toggle=()=>panel.querySelector('[data-gear-warning="'+warningId+'"]');
 check(warning.parentElement.hidden,'Warning is expanded before clicking');check(toggle().textContent==='!'&&toggle().getAttribute('aria-expanded')==='false','Missing collapsed warning icon');check(toggle().getAttribute('aria-controls')===warningId,'Warning icon controls another row');
 toggle().querySelector('span').click();check(!warning.parentElement.hidden&&toggle().getAttribute('aria-expanded')==='true','Icon did not expand its warning');check(picked.length===0&&calculations===1,'Expanding warning selected gear or recalculated');check(panel.matches(':popover-open'),'Expanding warning closed comparison');
 panel.querySelector('[data-gear-sort="dps"]').click();check(!document.getElementById(warningId).hidden&&toggle().getAttribute('aria-expanded')==='true','Sorting lost the expanded warning');check(picked.length===0&&calculations===1,'Warning sort selected gear or recalculated');
 const otherWarning=document.getElementById(pick(outclassed.id).getAttribute('aria-describedby'));check(otherWarning.parentElement.hidden,'Expanding a warning opened another item warning');
 panel.querySelector('[data-gear-defences]').click();const resized=document.getElementById(pick(override.id).getAttribute('aria-describedby'));check(resized.colSpan===headers-5,'Warning colspan did not follow hidden defensive columns');check(!resized.parentElement.hidden&&toggle().getAttribute('aria-expanded')==='true','Defence toggle lost expanded warning');
 toggle().click();check(resized.parentElement.hidden&&toggle().getAttribute('aria-expanded')==='false','Warning did not collapse on a second click');check(picked.length===0,'Collapsing warning selected gear');
 panel.querySelector('[data-gear-defences]').click();pick(override.id).click();check(picked.length===1&&picked[0].id===override.id,'Enabled override selection failed');
 panel.querySelector('[data-gear-overrides]').click();check(!pick(override.id)&&!pick(outclassed.id),'Unchecking did not hide overrides');check(panel.querySelector('[data-gear-defences]').checked,'Defences reset after hiding');check(calculations===1,'Toggling started new calculations');check(JSON.stringify(profile)===before,'Toggling changed character data');
 panel.querySelector('[data-gear-overrides]').click();toggle().click();check(!document.getElementById(warningId).hidden,'Warning did not expand after revealing overrides again');
 panel.querySelector('[data-gear-close]').click();open();check(!panel.querySelector('[data-gear-overrides]').checked&&!pick(override.id),'Cached reopening retained opt-in');panel.querySelector('[data-gear-overrides]').click();check(document.getElementById(warningId).hidden,'Cached reopening retained expanded warning');check(calculations===1,'Cached reopening recalculated');return 'GEAR_OVERRIDE_TOGGLE_PASSED';
};`,'GEAR_OVERRIDE_TOGGLE_PASSED'));


test('real renderer sorts comparison headers without recalculating, retains disclosures and resets recommendation order',{skip:process.platform!=='win32'},()=>verifyBrowser(`
import {GearInspector} from './src/ui/gear-inspector';
import {itemForLabel} from './src/combat/equipment';
import {calculationCache} from './src/state/calculation-cache';
Object.defineProperty(calculationCache,'available',{get:()=>false});
const items=['Mirror shield','Dragon defender',"Mage's book"].map(itemForLabel),values=[2,10,9];
const row=(item,index)=>({id:item.id,name:item.name,selected:index===0,owned:true,dps:values[index],aggregateDps:values[index],delta:values[index]-2,prayer:item.bonuses.prayer,defence:0,defensive:item.defensive,reason:'fixture',equipmentWarnings:index===1?['Defender warning']:[]});
const comparison={slot:'shield',selectedId:items[0].id,reason:'fixture',context:'fixture',notes:'fixture',rows:items.map(row),outclassed:[row(items[0],0)]};
let calculations=0,picked=0;window.Worker=class{postMessage(request){calculations++;queueMicrotask(()=>this.onmessage({data:{id:request.id,kind:'gear-detail',result:comparison}}))}terminate(){}};
document.body.innerHTML='<div data-gear-slot="shield" data-gear-family="melee"><button data-gear-info>Compare</button></div>';
const result={supported:true,family:'melee',loadout:{shield:items[0].id}},context={key:'fixture',profile:{id:'fixture'},guide:{variantId:'hellhound'},results:{styles:{melee:result}}};new GearInspector('fixture',()=>context,()=>picked++);
globalThis.fixtureCheck=async()=>{
 const check=(condition,message)=>{if(!condition)throw Error(message)},open=()=>document.querySelector('[data-gear-info]').click();open();await Promise.resolve();
 const panel=document.getElementById('gear-comparison'),sort=key=>panel.querySelector('[data-gear-sort="'+key+'"]'),order=()=>[...panel.querySelector('.gear-comparison-scroll').querySelectorAll('[data-gear-pick]')].map(button=>Number(button.dataset.gearPick));
 check(!panel.querySelector('[data-gear-attacks]').checked,'Attack details default on');panel.querySelector('[data-gear-attacks]').click();check(panel.querySelector('[data-gear-attacks]').checked,'Attack toggle lost');
 panel.querySelector('.outclassed-gear').open=true;sort('attack:magic').click();check(order()[0]===items[2].id,'Magic accuracy descending sort failed');check(sort('attack:magic').parentElement.getAttribute('aria-sort')==='descending','Descending state missing');check(document.activeElement===sort('attack:magic'),'Header focus lost');
 sort('attack:magic').click();check(order()[0]===items[1].id,'Magic accuracy ascending sort failed');check(sort('attack:magic').parentElement.getAttribute('aria-sort')==='ascending','Ascending state missing');
 sort('dps').click();check(order().join(',')===[items[1].id,items[2].id,items[0].id].join(','),'Numeric DPS sort pinned selected row or sorted lexically');
 const warning=panel.querySelector('.gear-warning-row');check(warning.previousElementSibling.querySelector('[data-gear-pick]').dataset.gearPick===String(items[1].id),'Warning detached from item');
 panel.querySelector('[data-gear-defences]').click();check(panel.querySelector('[data-gear-attacks]').checked,'Attacks lost on defence toggle');check(sort('dps').parentElement.getAttribute('aria-sort')==='descending','Sort lost on toggle');check(panel.querySelector('.outclassed-gear').open,'Disclosure lost on rerender');
 panel.querySelector('[data-gear-sort-reset]').click();check(order()[0]===items[0].id,'Reset failed to restore recommended order');check(!panel.querySelector('[data-gear-sort-reset]'),'Reset did not clear sort');check(calculations===1&&picked===0,'Display controls selected gear or reran calculations');
 panel.querySelector('[data-gear-close]').click();open();check(order()[0]===items[0].id,'Cached reopening changed default order');check(!panel.querySelector('[data-gear-attacks]').checked,'Cached reopening retained attack toggle');check(calculations===1,'Cached reopening recalculated');return 'GEAR_SORTING_PASSED';
};`,'GEAR_SORTING_PASSED'));

test('magic spell selector keeps exact lower tiers and native selection does not activate the style card',{skip:process.platform!=='win32'},()=>verifyBrowser(`
import {renderOwnedGear} from './src/ui/combat-gear';
import {catalogue,maxedProfile,emptyBank,defaultCombat,itemForLabel,selectCreatureSpell,bestOwnedGear} from './src/core';
import {GUIDE,defaultGuideState,guideForm,selectedLocation} from './src/guide/model';
import {installSelectionSurfaces,enhanceSelectionSurfaces} from './src/ui/selection-surfaces';
const p=maxedProfile(catalogue);p.assumeAllGear=false;p.bank=emptyBank();p.combat=defaultCombat();p.bank.manual[itemForLabel('Staff of fire').id]=1;
const record=GUIDE.records.hellhound,state={...defaultGuideState(),variantId:record.id,formId:record.defaultForm,approach:'magic-tank'},form=guideForm(record,state),location=selectedLocation(record,form,state,p);
const check=(ok,text)=>{if(!ok)throw Error(text)};
document.body.innerHTML=renderOwnedGear(p,record,form,state,location);installSelectionSurfaces();enhanceSelectionSurfaces(document);
let activations=0;document.addEventListener('click',event=>{if(event.target.closest('[data-use-style]'))activations++});
const select=document.querySelector('[data-creature-spell]');check(select,'Missing native selector');check(document.querySelectorAll('[data-creature-spell]').length===1,'Selector duplicated across combat styles');
check(select.closest('article').querySelector('h3').textContent==='Magic','Wrong gear panel');check([...select.options].some(o=>o.value==='Fire Strike'),'Lower spell tier was pruned');
select.click();check(activations===0,'Opening spell picker selected the style');
document.addEventListener('change',event=>{if(event.target===select)selectCreatureSpell(catalogue,p,state,select.value)});
select.value='Fire Strike';select.dispatchEvent(new Event('change',{bubbles:true}));
const result=bestOwnedGear(p,record,form,state,location);check(result.supported&&result.spell==='Fire Strike','Native choice did not reach DPS calculation');
document.body.innerHTML=renderOwnedGear(p,record,form,state,location);check(document.querySelector('[data-creature-spell]').value==='Fire Strike','Rerender lost choice');
p.levels.magic=1;document.body.innerHTML=renderOwnedGear(p,record,form,state,location);const missing=document.querySelector('[data-creature-spell]');check(missing.selectedOptions[0].disabled,'Unavailable choice silently replaced');check(missing.textContent.includes('currently unavailable'),'Unavailable choice has no label');
`,'CREATURE_SPELL_SELECTOR_PASSED'));

test('settings exposes a decimal prayer preference and comparisons label its score separately from damage',{skip:process.platform!=='win32'},()=>verifyBrowser(`
import {renderSettings} from './src/ui/settings';
import {renderGearComparison} from './src/ui/gear-inspector';
import {maxedProfile,catalogue,validateCombat,emptyBank,defaultCombat,itemForLabel,bestOwnedGear,compareOwnedSlot} from './src/core';
import {GUIDE,defaultGuideState,guideForm,selectedLocation} from './src/guide/model';
const check=(ok,text)=>{if(!ok)throw Error(text)};
const p=maxedProfile(catalogue);p.assumeAllGear=false;p.bank=emptyBank();p.combat={...defaultCombat(),enabled:true};
for(const name of ['Abyssal whip','Fighter torso','Proselyte hauberk'])p.bank.manual[itemForLabel(name).id]=1;
document.body.innerHTML=renderSettings(p,{},'forest');const input=document.querySelector('[data-setting="combat.prayerDpsValue"]');
check(input&&input.value==='0','Missing zero-default setting');input.value='0.05';check(input.checkValidity(),'Decimal value failed browser validation');p.combat=validateCombat({...p.combat,prayerDpsValue:Number(input.value)});input.value='0.005';check(input.checkValidity(),'Finer decimal value rejected');
input.value='-0.01';check(!input.checkValidity(),'Negative value accepted');input.value='100.01';check(!input.checkValidity(),'Out-of-range value accepted');
check(document.querySelector('#prayer-preference-help').textContent.includes('0.4 DPS'),'Threshold example missing');
const record=GUIDE.records.hellhound,state={...defaultGuideState(),variantId:record.id,formId:record.defaultForm,approach:'melee-tank'},form=guideForm(record,state),location=selectedLocation(record,form,state,p),result=bestOwnedGear(p,record,form,state,location),comparison=compareOwnedSlot(p,state,result,'body');
check(result.loadout.body===itemForLabel('Proselyte hauberk').id,'Prayer setting did not reach recommendation');
document.body.innerHTML=renderGearComparison(comparison,true);check(document.querySelector('[data-gear-sort="preferenceScore"]'),'Missing sortable preference score');check(document.querySelector('[data-gear-sort="dps"]'),'Actual DPS header replaced');check(document.body.textContent.includes('not extra damage'),'Score not distinguished from DPS');
`,'PRAYER_PREFERENCE_UI_PASSED'));
