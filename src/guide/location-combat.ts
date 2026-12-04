import rules from '../../data/location-combat-rules.json';
import details from '../../data/location-combat-reviews.json';
import type {Source} from '../domain/types';

export type CombatAreaMode='multi'|'single'|'singles-plus'|'mixed'|'special'|'unknown';
export interface LocationCombatReview {mode:CombatAreaMode;note:string;sources:Source[]}
declare const LOCATION_REVIEW_DETAILS:boolean;
const records=rules.records as Record<string,Record<string,CombatAreaMode>>;
const reviews=typeof LOCATION_REVIEW_DETAILS==='undefined'||LOCATION_REVIEW_DETAILS?details:undefined;
const normal=(name:string)=>name.replaceAll('_',' ').replace(/[’‘]/g,"'").toLowerCase().replace(/\s+/g,' ').trim();
export const LOCATION_COMBAT_VERSION=rules.version;

export function locationCombat(creature:string,name:string):LocationCombatReview|undefined{
 const key=normal(name),mode=records[creature]?.[key];
 if(!mode||mode==='unknown')return;
 const fact=(reviews?.records as Record<string,Record<string,{note:string;sources:string[]}>>|undefined)?.[creature]?.[key];
 return {mode,note:fact?.note||'',sources:(fact?.sources||[]).map(key=>(reviews!.sources as Record<string,Source>)[key])};
}

export function multiCombatValue(review:LocationCombatReview):boolean|null{
 return review.mode==='multi'?true:review.mode==='single'||review.mode==='singles-plus'?false:null;
}

export function combatAreaLabel(review:LocationCombatReview|undefined,multi:boolean|null):string{
 return review?.mode==='mixed'?'mixed rooms':review?.mode==='special'?'special rules':review?.mode==='singles-plus'?'no · singles-plus':multi===null?'unconfirmed':multi?'yes':'no';
}
