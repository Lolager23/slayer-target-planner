import type {Setup} from './combat/planner-queue';
import {scopeAccessChecks} from './rules/access';
import {combatSummary,preparePlannerCombat,type CombatCounts} from './combat/planner-queue';
import {optimiseXpMaster} from './analysis/xp-hunts';
import {compareAssignment} from './analysis/assignment-comparison';
import {scopeLocationRankings} from './guide/model';
import {workerPublisher} from './worker-messages';
import {deferCombatTiming} from './combat/timing';
import {evaluateProposal,plannerSearchLimit,withPlanReview,type ProposalChoices} from './analysis/plan-review';
import {gearAffectedMasters} from './combat/gear-selection';
import {calculateGuideCombat} from './combat/guide';
import {calculateMethodPreview} from './combat/method-preview';
import type {GuideState} from './guide/types';
import type {CombatResult,EquipmentSlot} from './combat/types';
import {compareOwnedSlot,prepareGearComparison} from './combat/comparisons';
import {compareWeapons} from './combat/gear-queue';
import {preparePriorityCombat,prioritisedMasters} from './combat/priority';
import {scopeCombatIdentities,combatCacheIdentity,type CombatCacheSnapshot} from './combat/cache';
import {bestOwnedGear,clearCombatCache,observeDeferredGear,observeCombatCache,restoreCombatCache} from './combat/optimise';
import {catalogue,evaluate,optimise,simulate,searchHunt,prepareRows} from './core';
import {withExtensionComparisons} from './analysis/extensions';
import type {Profile} from './domain/types';
let gearPriority:number[]=[];
self.onmessage=async(event:MessageEvent)=>{
  if(event.data.kind==='gear-priority'){gearPriority=event.data.ids;return;}
  const publish=workerPublisher(message=>self.postMessage(message));
  const choices:ProposalChoices|undefined=event.data.kind==='plans'&&!event.data.profile.applySetup
    ?{...(!event.data.provisionalCombat&&event.data.proposalChoices)}:undefined;
  const reviewed=(plan:ReturnType<typeof evaluate>,p:Profile)=>withPlanReview(catalogue,withExtensionComparisons(catalogue,plan,p),p,plannerSearchLimit(plan.master.id),choices);
  const {id,kind,profile,masterId,blocks,guide,guideFirst,combat,slot,combatCache,assignmentId,variantId,variantIds,provisionalCombat}=event.data as {id:number;kind:string;profile:Profile;masterId?:string;blocks?:string[];guide?:GuideState;guideFirst?:boolean;combat?:CombatResult;slot?:EquipmentSlot;combatCache?:CombatCacheSnapshot;assignmentId?:string;variantId?:string;variantIds?:string[];provisionalCombat?:boolean};
  try{
    // A parked worker retains code and static data only. The caller owns
    // cache invalidation and supplies the exact snapshot for this job.
    clearCombatCache();
    scopeLocationRankings(true);
    scopeAccessChecks(true);
    scopeCombatIdentities(true);
    restoreCombatCache(profile,combatCache);
    deferCombatTiming(provisionalCombat===true);
    const identity=combatCacheIdentity(profile),newKeys=new Set<string>(),reusedKeys=new Set<string>();let calculated=0;
    if(kind==='combat-batch'){
      for(const {record,form,state,location,priority} of event.data.batch as Setup[]){
        const start=Date.now();
        observeCombatCache((_,key,result)=>publish({id,kind:'combat-cache',key,result,elapsedMs:Date.now()-start}));
        bestOwnedGear(profile,record,form,state,location,priority);
      }
      publish({id,kind});return;
    }
    const received=(key:string,result:CombatResult)=>{calculated++;newKeys.add(key);publish({id,kind:'combat-cache',key,result});};
    observeCombatCache((signature,key,result)=>{
      if(signature===identity)received(key,result);
    },(signature,key)=>{
      if(signature===identity&&!newKeys.has(key))reusedKeys.add(key);
    });
    const prepareDps=(masters:typeof catalogue.masters,start:number,masterSteps:number)=>{
      const extraSteps=start-newKeys.size;
      const progress=(counts:CombatCounts,current:string)=>{
        const searches=counts.remaining+counts.computed;
        publish({id,kind:'progress',done:extraSteps+counts.computed,total:Math.max(1,extraSteps+searches+masterSteps),
          current:combatSummary(counts)+' / '+current,combatCounts:counts});
      };
      return preparePlannerCombat(catalogue,profile,masters,kind==='xp-plans',progress,newKeys,reusedKeys,received);
    };
    if(kind==='xp-plans'){
      // A cancelled comparison may already have completed several masters.
      // AppState discards these snapshots on every change to the inputs.
      const plans:ReturnType<typeof optimiseXpMaster>[]=[...(event.data.completedXp||[])];
      const remaining=catalogue.masters.filter(master=>!plans.some(plan=>plan.master.id===master.id));
      const work=prepareDps(remaining,plans.length,remaining.length),counts=work instanceof Promise?await work:work;
      for(const master of remaining){
        const index=plans.length;
        plans.push(optimiseXpMaster(catalogue,master,profile,(fraction,current)=>publish({id,kind:'progress',done:counts.computed+index+fraction,total:counts.computed+catalogue.masters.length,current:master.name+' / '+current})));
        publish({id,kind:'xp-plan-ready',plan:plans.at(-1)});
      }
      publish({id,kind,plans,combatCounts:counts,combatCalculated:calculated});
    }else if(kind==='assignment-comparison'){
      const result=compareAssignment(catalogue,profile,assignmentId!,masterId,event.data.style||'auto',(done,total,current)=>publish({id,kind:'progress',done,total,current}));publish({id,kind,result});
    }else if(kind==='combat-warmup'){
      const offset=preparePriorityCombat(catalogue,profile,guide,guideFirst===true,(done,total,current)=>publish({id,kind:'progress',done,total,current}),result=>publish({id,kind:'priority-gear',result}));
      const work=prepareDps(prioritisedMasters(catalogue,profile),offset,0),counts=work instanceof Promise?await work:work;
      publish({id,kind,combatCalculated:calculated,combatCounts:counts});
    }else if(kind==='method-timing'){
      const name=catalogue.variants.find(v=>v.id===variantId)?.name||'selected method';
      publish({id,kind:'progress',done:0,total:1,current:'Calculating '+name+' / selected completion method'});
      const result=calculateMethodPreview(catalogue,profile,assignmentId!,variantId!);
      publish({id,kind:'progress',done:1,total:1,current:name+' / method ready'});
      publish({id,kind,result});
    }else if(kind==='gear-detail'&&slot==='weapon'&&event.data.interactive){
      const job=prepareGearComparison(profile,guide!,combat!,slot,{rebuildWeapons:true});
      const result=await compareWeapons(job,()=>gearPriority,(rows,done,total,name)=>{
        publish({id,kind:'gear-item',rows,done,total,current:name});
      });
      publish({id,kind,result});
    }else if(kind==='gear-detail'){
      publish({id,kind,result:compareOwnedSlot(profile,guide!,combat!,slot!,{rebuildWeapons:true,progress:(done,total,current)=>publish({id,kind:'progress',done,total,current:'Comparing gear / '+current})})});
    }else if(kind==='gear'){
      const result=calculateGuideCombat(profile,guide!, (done,current)=>publish({id,kind:'progress',done,total:5,current}));
      publish({id,kind:'gear',result});
    }else if(kind==='gear-selection'){
      const ids=new Set((variantIds?.length?variantIds:[variantId!]).flatMap(variant=>gearAffectedMasters(catalogue,profile,variant).map(master=>master.id)));
      const masters=catalogue.masters.filter(master=>ids.has(master.id));
      const result=calculateGuideCombat(profile,guide!,(done,current)=>publish({id,kind:'progress',done,total:5+masters.length,current}));
      publish({id,kind:'priority-gear',result});
      const plans=[];
      for(const [index,master]of masters.entries()){
        const plan=optimise(catalogue,master,profile,plannerSearchLimit(master.id),(fraction,current)=>publish({id,kind:'progress',done:5+index+fraction,total:5+masters.length,current:master.name+' / '+current}));
        plans.push(reviewed(plan,profile));
        publish({id,kind:'plan-ready',plan:plans[plans.length-1]});
      }
      publish({id,kind,plans,combatCalculated:calculated});
    }else if(kind==='plans'){
      const refresh:string[]|undefined=event.data.refreshMasterIds;
      const dependencies:[string,string[],string[]][]=[];
      const priority=provisionalCombat||refresh?0:preparePriorityCombat(catalogue,profile,guide,guideFirst===true,(done,total,current)=>publish({id,kind:'progress',done,total,current}),result=>publish({id,kind:'priority-gear',result}));
      const masters=prioritisedMasters(catalogue,profile).filter(master=>!refresh||refresh.includes(master.id));
      const prioritySearches=newKeys.size;
      const work=provisionalCombat?undefined:prepareDps(masters,priority,masters.length),counts=work instanceof Promise?await work:work;
      const plans=[],offset=priority-prioritySearches+(counts?.computed??0),total=offset+masters.length;
      for(const [index,master]of masters.entries()){
        // Observe actual timing lookups, including replacement masters and location outcomes.
        const keys=new Set<string>(),missing=new Set<string>();
        if(provisionalCombat)observeDeferredGear((key,hit)=>{keys.add(key);if(!hit)missing.add(key);});
        publish({id,kind:'progress',done:offset+index,total,current:master.name+' / preparing methods'});
        const choice=!profile.useRecordedBlocks&&choices?.[master.id];
        const plan=choice?evaluateProposal(catalogue,master,profile,choice):optimise(catalogue,master,profile,plannerSearchLimit(master.id),(fraction,current)=>publish({id,kind:'progress',done:offset+index+.9*fraction,total,current:master.name+' / '+current.replace(/^Gear \/ /,'Task timing / ')}));
        publish({id,kind:'progress',done:offset+index+.9,total,current:master.name+' / Comparing task extensions'});
        plans.push(reviewed(plan,profile));
        publish({id,kind:'plan-ready',plan:plans[plans.length-1]});
        if(provisionalCombat)dependencies.push([master.id,[...keys],[...missing]]);
        publish({id,kind:'progress',done:offset+plans.length,total,current:master.name+' / finished'});
      }
      publish({id,kind:'plans',plans,proposalChoices:choices,dependencies:provisionalCombat?dependencies:undefined,combatCounts:counts,combatCalculated:calculated,combatRestored:combatCache?.identity===identity?combatCache.entries.length:0});
    }else if(kind==='hunt'){const master=catalogue.masters.find(m=>m.id===masterId)!;publish({id,kind:'progress',done:0,total:1,current:'Preparing full-hunt search / '+master.name});const found=searchHunt(catalogue,master,profile,(done,total)=>publish({id,kind:'progress',done,total,current:'Searching full-hunt block candidates'}));found.plan=reviewed(found.plan,profile);publish({id,kind:'hunt',...found,masterId});
    }else if(kind==='strategies'){
      const master=catalogue.masters.find(m=>m.id===masterId)!;
      const strategies=['none','sustainable','funded','boost-turael','boost-mazchna','reset-turael'] as const,results=[];
      for(const strategy of strategies){
        try{const scenario={...profile,strategy};const index=results.length;publish({id,kind:'progress',done:index,total:strategies.length,current:'Preparing strategy / '+strategy});const plan=optimise(catalogue,master,scenario,50,(fraction,current)=>publish({id,kind:'progress',done:index+.25*fraction,total:strategies.length,current:strategy+' / '+current}));results.push({strategy,result:simulate(catalogue,plan,scenario,done=>publish({id,kind:'progress',done:index+.25+.75*done/scenario.simulation.trials,total:strategies.length,current:'Simulating / '+strategy}))});}
        catch(error){results.push({strategy,error:error instanceof Error?error.message:String(error)});}
        publish({id,kind:'progress',done:results.length,total:strategies.length,current:'Strategy / '+strategy});
      }
      publish({id,kind:'strategies',results});
    }else{
      const master=catalogue.masters.find(m=>m.id===masterId)!;
      const preparing=(fraction:number,current:string)=>publish({id,kind:'progress',done:.2*fraction*profile.simulation.trials,total:profile.simulation.trials,current:master.name+' / '+current});
      const plan=blocks?evaluate(catalogue,master,profile,blocks,'Evaluated configuration',false,prepareRows(catalogue,master,profile,(done,total,current)=>preparing(done/Math.max(1,total),'Gear / '+current))):optimise(catalogue,master,profile,plannerSearchLimit(master.id),preparing);
      const result=simulate(catalogue,plan,profile,done=>publish({id,kind:'progress',done:.2*profile.simulation.trials+.8*done,total:profile.simulation.trials,current:'Simulating hunt trials'}));
      publish({id,kind:'simulation',result,masterId});
    }
  }catch(error){publish({id,kind:'error',message:error instanceof Error?error.message:String(error)});}
  finally{scopeCombatIdentities(false);scopeAccessChecks(false);observeDeferredGear();scopeLocationRankings(false);observeCombatCache(undefined);deferCombatTiming(false);}
};
