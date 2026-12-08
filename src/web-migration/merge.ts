import type {Catalogue,Profile} from '../domain/types';
import {importProfiles,migrateV1,exportProfiles,MAX_CUSTOM_PROFILES,MAXED_PROFILE_ID,STORAGE} from '../state/profiles';
import {withDefaultMaxedProfile} from '../state/maxed-profile';
import {MAX_TRANSFER,type LegacyData} from './protocol';
export interface CharacterSet {profiles:Profile[];activeId:string}
export interface TransferCharacter {originalId:string;profile:Profile}
function canonical(value:unknown):string{
 if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
 if(value&&typeof value==='object')return '{'+Object.entries(value).sort(([a],[b])=>a<b?-1:a>b?1:0).map(([key,item])=>JSON.stringify(key)+':'+canonical(item)).join(',')+'}';
 return JSON.stringify(value);
}
export function legacyCharacters(data:Catalogue,snapshot:LegacyData):CharacterSet{
 if(snapshot.characters)return importProfiles(data,snapshot.characters);
 if(snapshot.legacy){const profile=migrateV1(data,JSON.parse(snapshot.legacy));return {profiles:[profile],activeId:profile.id};}
 throw Error('No saved characters were found on the old address in this browser. Try the browser/profile you used there, or import an exported character JSON.');
}
export async function transferCharacters(source:CharacterSet):Promise<TransferCharacter[]>{
 return Promise.all(source.profiles.map(async profile=>{
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical(profile)));
  const id='previous-site-'+Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
  const suffix=' (previous website)';
  return {originalId:profile.id,profile:{...profile,id,name:profile.name.slice(0,100-suffix.length)+suffix}};
 }));
}
export function mergeTransfer(data:Catalogue,currentText:string|null,choices:TransferCharacter[],sourceActiveId:string):{saved:CharacterSet;added:number;skipped:number;text:string}{
 const current=currentText?importProfiles(data,currentText):withDefaultMaxedProfile(data);
 const ids=new Set(current.profiles.map(p=>p.id)),added=choices.filter(({profile})=>!ids.has(profile.id));
 const profiles=[...current.profiles,...added.map(({profile})=>profile)];
 if(profiles.filter(p=>p.id!==MAXED_PROFILE_ID).length>MAX_CUSTOM_PROFILES)throw Error('Transfer would exceed 50 custom characters. Select fewer characters, or export and remove unused characters from the new site first.');
 const activeId=added.find(p=>p.originalId===sourceActiveId)?.profile.id||added[0]?.profile.id||current.activeId;
 const text=exportProfiles(profiles,activeId);if(text.length>MAX_TRANSFER)throw Error('Combined characters exceed the 2 MB storage limit. Select fewer characters to transfer.');
 const saved=importProfiles(data,text);return {saved,added:added.length,skipped:choices.length-added.length,text};
}
export function saveTransfer(storage:Pick<Storage,'getItem'|'setItem'>,data:Catalogue,choices:TransferCharacter[],sourceActiveId:string):ReturnType<typeof mergeTransfer>{
 // Re-read at commit time so a character saved in another tab is preserved.
 const merged=mergeTransfer(data,storage.getItem(STORAGE),choices,sourceActiveId);
 storage.setItem(STORAGE,merged.text);return merged;
}
