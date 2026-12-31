import {CHARACTER_EXPORT_FILES} from '../state/export-folders';

export const EXPORT_PICKER_ID='slayer-runelite-exports';
interface ExportFileHandle {kind:'file';name:string;getFile():Promise<File>}
interface ExportDirectoryHandle {kind:'directory';name:string;getFileHandle(name:string):Promise<ExportFileHandle>;values():AsyncIterable<ExportFileHandle|ExportDirectoryHandle>}
interface PickerOptions {id:string;startIn?:ExportDirectoryHandle}
export interface ExportPickerHost {
 isSecureContext?:boolean;
 location?:{protocol:string};
 showDirectoryPicker?:(options:PickerOptions&{mode:'read'})=>Promise<ExportDirectoryHandle>;
 showOpenFilePicker?:(options:PickerOptions&{multiple:true;types:{description:string;accept:Record<string,string[]>}[]})=>Promise<ExportFileHandle[]>;
}
const cancelled=(error:unknown)=>error instanceof Object&&'name'in error&&error.name==='AbortError';
const absent=(error:unknown)=>error instanceof Object&&'name'in error&&['NotFoundError','TypeMismatchError'].includes(String(error.name));

async function characterFiles(directory:ExportDirectoryHandle):Promise<File[]>{
 const files:File[]=[];
 for(const name of CHARACTER_EXPORT_FILES){
  try{files.push(await(await directory.getFileHandle(name)).getFile());}
  catch(error){if(!absent(error))throw error;}
 }
 return files;
}

/** Inspect only named export files in the chosen folder and its direct children.
 * File contents are read later, after any character choice and import review. */
export async function browserExportFolders(directory:ExportDirectoryHandle):Promise<Record<string,File[]>>{
 const own=await characterFiles(directory);if(own.length)return Object.fromEntries([[directory.name,own]]);
 const groups=new Map<string,File[]>();let entries=0;
 for await(const child of directory.values()){
  if(++entries>500)throw Error('Too many folders. Choose the specific RuneLite character folder.');
  if(child.kind!=='directory')continue;
  const files=await characterFiles(child);if(files.length)groups.set(directory.name+'/'+child.name,files);
 }
 return Object.fromEntries(groups);
}

export class BrowserExportPicker {
 private directory?:ExportDirectoryHandle;
 constructor(private host:ExportPickerHost){}
 private options():PickerOptions{return {id:EXPORT_PICKER_ID,...(this.directory?{startIn:this.directory}:{})};}
 async folder(fallback:()=>void,onSelection?:()=>void):Promise<Record<string,File[]>|null>{
  if(!this.host.showDirectoryPicker||this.host.isSecureContext===false||this.host.location?.protocol==='file:'){fallback();return null;}
  let directory:ExportDirectoryHandle;
  try{directory=await this.host.showDirectoryPicker({...this.options(),mode:'read'});}
  catch(error){if(cancelled(error))return null;throw error;}
  onSelection?.();
  const groups=await browserExportFolders(directory);
  if(Object.keys(groups).length)this.directory=directory;
  return groups;
 }
 async files(fallback:()=>void,onSelection?:()=>void):Promise<File[]|null>{
  if(!this.host.showOpenFilePicker||this.host.isSecureContext===false||this.host.location?.protocol==='file:'){fallback();return null;}
  let handles:ExportFileHandle[];
  try{handles=await this.host.showOpenFilePicker({...this.options(),multiple:true,types:[{description:'Character Export JSON',accept:{'application/json':['.json']}}]});}
  catch(error){if(cancelled(error))return null;throw error;}
  if(!handles.length)return null;
  onSelection?.();
  if(handles.length>10)throw Error('Choose at most 10 export files.');
  if(handles.some(handle=>![...CHARACTER_EXPORT_FILES,'group_storage.json'].includes(handle.name.toLowerCase())))throw Error('Choose the named Character Export JSON files.');
  return Promise.all(handles.map(handle=>handle.getFile()));
 }
}
