import type {Profile,Variant} from '../domain/types';
import {GUIDE,defaultGuideState,rankLocations,type GuideForm,type LocationPlan} from '../guide/model';
import {additionalCombatForm,isWildernessCombat} from './calculate';

// The retained Ent and Skeleton location tables list these Wilderness levels.
// The Zombie task lists both areas, and Zombie (Wilderness) lists levels 18 and
// 24 without linking a level to each spawn. Use 18 as a labelled estimate.
const extraForms:Record<string,[number,number][]>={ent:[[6594,101]],skeleton:[[70,22],[77,25],[82,45]],zombie:[[42,18],[49,24]]};
export function wildernessRecord(id:string){
 const record=GUIDE.records[id];
 if(!record||!extraForms[id])return record;
 const forms=extraForms[id].map(([id,level])=>additionalCombatForm(record,id,level));
 const locations=id==='zombie'?['Graveyard of Shadows','Ruins (east)'].map(name=>({
  name,page:name,region:'Wilderness',levels:'18, 24',creature:record.name,caveat:'',taskOnly:false,limited:false
 })):record.locations;
 return {...record,forms,locations};
}

/** A risky approach alone does not qualify a room for Wilderness combat. */
export interface WildernessChoice {form?:GuideForm;location?:LocationPlan;reason?:string;invalid?:boolean}
export function wildernessChoice(p:Profile,v:Variant,requested:string):WildernessChoice{
 const record=wildernessRecord(v.id);
 if(!record)return {};
 const allowed=v.masterLocations?.krystilia;
 const state={...defaultGuideState(),variantId:v.id,onTask:true,location:requested};
 const matches=(location:LocationPlan)=>isWildernessCombat(record,location)&&
   (!allowed||allowed.includes(location.name))&&(!requested||requested===location.name);
 // Prefer a chamber-specific stat form over a generic form of the same level.
 const preferred=p.creatureForms?.[v.id];
 const forms=[...record.forms].sort((a,b)=>Number(b.id===preferred)-Number(a.id===preferred)||Number(b.id===record.defaultForm)-Number(a.id===record.defaultForm));
 let choice:WildernessChoice|undefined;
 for(const form of forms){
  // The guide normally narrows by label (e.g. Chaos druid tower). Search every
  // room at this level for a Wilderness assignment, even if the label differs.
  const locations=rankLocations(record,{...form,label:''},state,p).filter(l=>matches(l)&&l.available);
  for(const location of locations){
   if(form.id===preferred||form.label===location.name)return {form,location};
   choice??={form,location};
  }
 }
 if(choice)return choice;
 return {invalid:true,reason:'Krystilia requires '+v.name+' in the Wilderness. '+(requested?'The selected location ('+requested+') is unavailable or outside the Wilderness.':'No accessible Wilderness location with matching creature stats was found.')};
}
