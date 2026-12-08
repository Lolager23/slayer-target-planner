import {NEW_ORIGIN,OLD_ORIGIN,readLegacyData,trustedMessage,validNonce} from './protocol';
const status=document.getElementById('transfer-status')!;
const nonce=location.hash.slice(1),opener=window.opener as Window|null;
let sent=false;
if(location.origin!==OLD_ORIGIN||!validNonce(nonce)||!opener){
 status.textContent='Start the transfer from the latest website. Your saved data is unchanged.';
}else{
 const ready=()=>opener.postMessage({type:'slayer-legacy-ready',nonce},NEW_ORIGIN);
 const timer=setInterval(ready,500);setTimeout(()=>clearInterval(timer),15000);
 window.addEventListener('message',event=>{
  if(sent||!trustedMessage(event,NEW_ORIGIN,opener,nonce)||event.data.type!=='slayer-legacy-request')return;
  sent=true;clearInterval(timer);
  try{opener.postMessage({type:'slayer-legacy-data',nonce,data:readLegacyData(localStorage)},NEW_ORIGIN);status.textContent='Characters sent for review in the latest website. Your old saved data is unchanged.';}
  catch{opener.postMessage({type:'slayer-legacy-data',nonce,data:{characters:null,legacy:null,theme:null,display:null,error:'Cannot read saved characters from this browser. Site storage may be blocked.'}},NEW_ORIGIN);status.textContent='Cannot read saved characters. Check this browser’s site storage permissions.';}
 });
 ready();
}
