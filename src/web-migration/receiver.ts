import {catalogue} from '../core';
import {exportProfiles} from '../state/profiles';
import {THEMES} from '../ui/themes';
import {NEW_ORIGIN,OLD_ORIGIN,THEME_KEY,DISPLAY_KEY,trustedMessage,validateLegacyData,type LegacyData} from './protocol';
import {legacyCharacters,transferCharacters,mergeTransfer,saveTransfer,type CharacterSet,type TransferCharacter} from './merge';
const status=document.getElementById('migration-status')!,review=document.getElementById('migration-review')!,connect=document.getElementById('migration-connect') as HTMLButtonElement,save=document.getElementById('migration-save') as HTMLButtonElement,backup=document.getElementById('migration-backup') as HTMLButtonElement;
let popup:Window|null=null,nonce='',timeout:ReturnType<typeof setTimeout>|undefined,source:CharacterSet|undefined,choices:TransferCharacter[]=[],snapshot:LegacyData|undefined,received=false;
function message(text:string,error=false):void{status.textContent=text;status.className=error?'notice error':'notice';}
function selected():TransferCharacter[]{return choices.filter((_,index)=>(document.getElementById('character-'+index) as HTMLInputElement)?.checked);}
function preview():void{
 try{const picked=selected();if(!picked.length){save.disabled=true;message('Select at least one character to transfer.');return;}
  const result=mergeTransfer(catalogue,localStorage.getItem('slayer-target-planner-v2'),picked,source!.activeId);
  save.disabled=false;save.textContent=result.added?'Save '+result.added+' character'+(result.added===1?'':'s'):'Keep existing transferred characters';
  message(result.added+' to add · '+result.skipped+' already transferred. Existing characters will be kept.');
 }catch(error){save.disabled=true;message(String(error instanceof Error?error.message:error),true);}
}
function preferences(data:LegacyData):void{
 // Keep new-site preferences if already chosen; transfer only known safe values.
 if(!localStorage.getItem(THEME_KEY)&&THEMES.some(([id])=>id===data.theme))localStorage.setItem(THEME_KEY,data.theme!);
 if(!localStorage.getItem(DISPLAY_KEY)&&data.display){
  const raw=JSON.parse(data.display),keys=['quickSetup','gearExamples','packingList','guideCharts','compareProfiles','dataSources','animations','showCompletedAccess'];
  const clean=Object.fromEntries(keys.filter(key=>typeof raw?.[key]==='boolean').map(key=>[key,raw[key]]));localStorage.setItem(DISPLAY_KEY,JSON.stringify(clean));
 }
}
connect.addEventListener('click',()=>{
 clearTimeout(timeout);popup?.close();received=false;source=undefined;choices=[];review.replaceChildren();save.hidden=true;backup.hidden=true;
 nonce=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
 popup=window.open(OLD_ORIGIN+'/transfer#'+nonce,'_blank','popup,width=620,height=520');
 if(!popup){message('The transfer window was blocked. Allow this popup and try again, or import a character JSON using the planner’s Import button.',true);return;}
 message('Reading saved characters from the old website…');
 timeout=setTimeout(()=>{popup?.close();popup=null;nonce='';message('The old website did not respond. Try again, or use an exported character JSON. Your saved data is unchanged.',true);},20000);
});
window.addEventListener('message',async event=>{
 if(!trustedMessage(event,OLD_ORIGIN,popup,nonce))return;
 if(event.data.type==='slayer-legacy-ready'){popup!.postMessage({type:'slayer-legacy-request',nonce},OLD_ORIGIN);return;}
 if(event.data.type!=='slayer-legacy-data'||received)return;
 received=true;clearTimeout(timeout);popup?.close();popup=null;
 try{
  snapshot=validateLegacyData(event.data.data);backup.hidden=!(snapshot.characters||snapshot.legacy);source=legacyCharacters(catalogue,snapshot);
  const request=nonce,prepared=await transferCharacters(source);if(nonce!==request)return;choices=prepared;
  for(const [index,{profile}] of choices.entries()){
   const label=document.createElement('label');label.className='character-choice';const input=document.createElement('input');input.type='checkbox';input.id='character-'+index;input.checked=true;
   const span=document.createElement('span');span.textContent=source.profiles[index].name;label.append(input,span);review.append(label);input.addEventListener('change',preview);
  }
  save.hidden=false;preview();window.focus();
 }catch(error){message(String(error instanceof Error?error.message:error),true);}
});
save.addEventListener('click',()=>{
 if(!source||save.disabled)return;
 try{
  const result=saveTransfer(localStorage,catalogue,selected(),source.activeId);let extra='';
  try{localStorage.setItem('slayer-welcome-v1','chosen');preferences(snapshot!);}catch{extra=' Some display preferences could not be copied.';}
  save.hidden=true;review.replaceChildren();message(result.added+' characters saved. '+result.skipped+' already transferred. Open the planner to continue.'+extra);
 }catch(error){message('Could not save the transfer. '+String(error instanceof Error?error.message:error)+' Your old data is unchanged.',true);}
});
backup.addEventListener('click',()=>{
 const text=snapshot?.characters||snapshot?.legacy||(source?exportProfiles(source.profiles,source.activeId):null);if(!text)return;
 const url=URL.createObjectURL(new Blob([text],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download='slayer-previous-website-characters.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
window.addEventListener('pagehide',()=>{clearTimeout(timeout);popup?.close();});
if(location.origin!==NEW_ORIGIN){connect.disabled=true;message('Character transfer is available only on the official current website.',true);}
