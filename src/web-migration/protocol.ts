export const OLD_ORIGIN='https://slayer-target-planner.pages.dev';
export const NEW_ORIGIN='https://slayer-target-planner-web.pages.dev';
export const CHARACTER_KEY='slayer-target-planner-v2';
export const MAX_TRANSFER=2_000_000;
export const THEME_KEY='slayer-target-planner-theme';
export const DISPLAY_KEY='slayer-display-settings-v1';
export interface LegacyData {characters:string|null;legacy:string|null;theme:string|null;display:string|null;error?:string}
export interface TransferMessage {type:'slayer-legacy-ready'|'slayer-legacy-request'|'slayer-legacy-data';nonce:string;data?:LegacyData}
export const validNonce=(value:unknown):value is string=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
export function trustedMessage(event:Pick<MessageEvent,'origin'|'source'|'data'>,origin:string,source:MessageEventSource|null,nonce:string):event is MessageEvent<TransferMessage>{
 const message=event.data;
 return !!source&&event.source===source&&event.origin===origin&&validNonce(nonce)&&message!==null&&typeof message==='object'&&message.nonce===nonce&&['slayer-legacy-ready','slayer-legacy-request','slayer-legacy-data'].includes(message.type);
}
export function readLegacyData(storage:Pick<Storage,'getItem'>):LegacyData{
 const characters=storage.getItem(CHARACTER_KEY),legacy=characters?null:storage.getItem('slayer-target-planner-v1');
 for(const text of [characters,legacy])if(text!==null&&text.length>MAX_TRANSFER)throw Error('Saved characters exceed the 2 MB transfer limit. Use a character export instead.');
 const theme=storage.getItem(THEME_KEY),display=storage.getItem(DISPLAY_KEY);
 return {characters,legacy,theme:theme&&theme.length<=30?theme:null,display:display&&display.length<=2000?display:null};
}
export function validateLegacyData(value:unknown):LegacyData{
 if(!value||typeof value!=='object')throw Error('Invalid transfer message.');
 const data=value as LegacyData;
 for(const key of ['characters','legacy','theme','display'] as const){const item=data[key];if(item!==null&&(typeof item!=='string'||item.length>(key==='theme'?30:key==='display'?2000:MAX_TRANSFER)))throw Error('Invalid transferred '+key+'.');}
 if(data.error!==undefined){if(typeof data.error!=='string'||data.error.length>300)throw Error('Invalid transfer error.');throw Error(data.error);}
 return data;
}
