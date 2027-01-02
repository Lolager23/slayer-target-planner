import {SetupPreparation} from './setup-preparation';
import {TripChecklist} from './trip-checklist';
import {summary,diagnosticsPanel,diagnosticsText} from './diagnostics';
import {creatureForm,bossControls} from './creature-form';
import {filterTravel} from './travel';
import {mountSections,panel,revealSection,sectionNav,showSection} from './page-sections';
import {configuredMethod} from '../combat/priority';
import {huntModePicker,renderXpHunt,renderAssignmentComparison} from './reward-views';
import {editOffer,renderMortimerChooser,type OfferDraft} from './mortimer-chooser';
import type {XpPlan} from '../analysis/xp-hunts';
import type {AssignmentComparison} from '../analysis/assignment-comparison';
import {renderHuntPicker,openHuntPicker,setHuntCreature} from './hunt-picker';
import {version as APP_VERSION} from '../../package.json';
import {DesktopUpdates,renderUpdateBanner,renderUpdateSettings,type UpdateBridge} from './updates';
import {renderBrowserSettings} from './browser-settings';
import {renderAccountFilter,resetDepartedAccountFilter} from './account-filter';
import {BrowserExportPicker,type ExportPickerHost} from './export-picker';
import {PlanRefresh} from './plan-refresh';
import {CalculationWorker,directMaxedPlan} from './calculation-worker';
import {calculationCache} from '../state/calculation-cache';
import {setTeleport,TELEPORTS,teleportState,travelIdentity} from '../state/travel';
import {requestCharacterDeletion} from './character-delete';
import {persistCharacterRemoval} from '../state/character-removal';
import {enhanceSelectionSurfaces,installSelectionSurfaces} from './selection-surfaces';
import {selectCreatureSpell,selectCreatureGear,resetCreatureGear,gearAffectedMasters,gearUndoRecord,undoGearSelection,type GearUndo,type GearSelection} from '../combat/gear-selection';
import type {CombatResult} from '../combat/types';
import type {Family} from '../guide/types';
import {MethodPreview} from './method-preview';
import {renderMethodCombatStatus} from './method-combat';
import {renderTargetTiming} from './timing-source';
import {renderSimulationTotals,exampleWorkloadText} from './simulation-totals';
import {locationPoolKeys,locationAccess,setLocationAccess,clearLocationAccess} from '../rules/location-pool';
import {renderExtensionRewards} from './extension-rewards';
import {ActionNotice,focusCorrection,type NoticeLevel} from './action-notice';
import {captureAction,feedbackFix,type ActionOrigin,type FeedbackFix} from './action-feedback';
import {renderKonarLocations} from './konar-locations';
import {groupExportFolders} from '../state/export-folders';
import type {ExportDiscoveryView} from './export-discovery';
import {renderElementalUnlocks} from './elemental-unlocks';
import {renderCharacterSetup,requestCharacter,requestFirstLaunch} from './character-setup';
import {renderFirstHunt} from './first-hunt';
import {newCharacter,acceptSetupDefaults} from '../state/onboarding';
import {parseAccountExports,applyAccountExports,type AccountExportPreview} from '../state/account-exports';
import {practiceCharacter,practicePlans,applyPracticeHunt} from '../state/first-hunt';
import {rewardCards} from './fact-cards';
import {renderDiaryCards} from './diary-cards';
import {setDiary} from '../state/diaries';
import {resetAccessChecklist,visibleQuestNames,renderSpecialAccess} from './account-import';
import {resolveAccess} from '../rules/access';
import {GUIDE_KEY,GUIDE,formForRoom,guideForm,guideMethodInputs} from '../guide';
import type {GuideCombat} from '../combat/guide';
import {GearInspector} from './gear-inspector';
import {combatSummary,type CombatCounts} from '../combat/planner-queue';
import {CombatCacheStore,combatIdentity,combatCacheIdentity} from '../combat/cache';
import type {GuideState} from '../guide/types';
import {renderBank,gearBankSearch,type BankView} from './bank';
import {bankViewAction} from './bank-equipment';
import {setManualQuantity,groupQuantities} from '../state/bank';
import {loadDisplay,saveDisplay,applyDisplay,renderSettings,type DisplaySettings} from './settings';
import {emptyBank,defaultCombat,ownedQuantities,applyBankSnapshots,parseBankImport,parseCharacterLevels,type BankPreview} from '../state/bank';
import type {BankKind} from '../combat/types';
import {canonicalInventoryId} from '../combat/item-ids';
import {offerTimeLabel,renderBoostEstimate} from './strategy-summary';
import {creatureIcon,creatureName,assignmentName,creatureOptions} from './creature-art';
import {enhanceCreaturePickers} from './creature-picker';
import {interfaceIcon} from './interface-icons';
import {renderCreatureGuide,changeGuide,chooseGuideLocation,prepareHuntGuide,guideState} from './creature-guide';
import {refreshResults} from './background-refresh';
import {firstOffer} from './first-offer';
import {cannonPanel,supplyPresets} from './supply-presets';
import {timingSetup} from '../combat/timing';
import {compareBlocks} from './live-hunt';
import {type HuntPanel,renderHuntUtilities,renderHuntNav,renderLookup,renderForecast,renderTaskHistory,renderTimingSuggestion} from './hunt-tools';
import {renderMasterComparison} from './master-comparison';
import {saveHuntDialog,applyHunt,deleteHuntDialog,reviewBlocks,recordTaskDialog,applyTimingDialog,type HuntContext} from './hunt-actions';
import {History} from '../state/history';
import {renderQuestImport,renderAreaAccess,questLabel} from './account-import';
import {renderSelectedHunt} from './selected-hunt';
import {renderSetupResume} from './setup-readiness';
import {renderCompactHunt} from './compact-hunt';
import {recordedOfferPlan} from './offered-task';
import {OfferRolls} from './offer-roll';
import {setCharacterLevel} from '../state/combat-level';
import {renderBlockUsage,taskBlocks,replaceBlock} from './block-editor';
import {renderMasterSetup} from './master-setup';
import {updateCalculationStatus} from './calculation-status';
import {BackgroundRefresh,isFormEditing} from './background-refresh';
import {ViewNavigation} from './view';
import {accountRequirementControl} from './requirement-focus';
import {alreadyOffered} from '../analysis/observed-goal';
import {characterNotes} from '../state/maxed-profile';
import {huntGoalLabel,renderHuntPreparation} from './hunt-summary';
import {selectBlockBasis,blockBasisLabel} from './simulation-start';
import {renderQuestPoints,questPointSummary} from './quest-points';
import {numberField as input} from './account-fields';
import {TravelAcceptance} from './travel-acceptance';
import {setTaskExtension} from '../state/task-extensions';
import {renderTargetExtensions,renderExtensionAdvice} from './task-extensions';
import {requiredTargetUnlocks} from '../analysis/target-unlocks';
import {canShowAvailableMaster,renderTargetUnlockWarning,renderUnlockHuntNotice} from './master-availability';
import {canRankPlan,recommendedPlan} from './planner-ranking';
import {targetRateDescription} from './target-rate';
import {renderSkipPolicy} from './skip-policy';
import {renderPlanIssues,renderUnavailableHunt} from './plan-issues';
import {renderMortimerRules,renderMortimerSummary} from './mortimer-rules';
import {loadShowUnavailable,saveShowUnavailable} from './visibility';
import {requestRate,measuredRateLabel} from './rate-dialog';
import {THEMES,loadTheme,themeId,applyTheme,saveTheme} from './themes';
import {catalogue as data,MORTIMER_VERSION,VARIANT_VERSION,withDefaultMaxedProfile,knownAccessKeys,customProfileCount,MAX_CUSTOM_PROFILES,MAXED_PROFILE_ID,newProfile,defaultMethod,clone,migrateV1,importProfiles,rebaseProfiles,exportProfiles,validateProfile,STORAGE,blockSlots,AREA_RULES,relevantQuests,questState,parseQuestImport,applyQuestImport,type QuestPreview} from '../core';
import type {Profile,Plan,Simulation,Method,Requirement} from '../domain/types';
declare const WORKER_SOURCE:string;
declare global {interface Window {slayerDesktop?:Partial<UpdateBridge>&{characterExports?:(mode:'auto'|'choose')=>Promise<{source:'automatic'|'selected';folder:string;files:{name:string;text:string}[]}|null>;hiscores:(name:string)=>Promise<string>;compact?:(enabled:boolean,pin:boolean)=>Promise<void>}}}
const offerRolls=new OfferRolls();
const $=(id:string)=>document.getElementById(id)!;
const esc=(v:unknown)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const pct=(v:number|null)=>v===null?'—':(v*100).toFixed(2)+'%';
const num=(v:number|null,d=2)=>v===null?'Unavailable':v.toFixed(d);
const time=(h:number|null)=>{if(h===null||!Number.isFinite(h))return 'Unavailable';const n=Math.round(h*60);return n<60?n+' min':Math.floor(n/60)+'h '+n%60+'m';};
const options=(values:[string,string][],value:unknown)=>values.map(([key,label])=>`<option value="${esc(key)}" ${String(value)===key?'selected':''}>${esc(label)}</option>`).join('');
const select=(path:string,label:string,values:[string,string][],value:unknown,kind?:'assignment'|'variant')=>`<label>${esc(label)}<select data-setting="${esc(path)}" ${kind?'data-creature-picker':''}>${kind?creatureOptions(data,kind,values,value):options(values,value)}</select></label>`;
const bool=(path:string,label:string,value:boolean)=>`<label class="check toggle-card"><input type="checkbox" data-setting="${esc(path)}" ${value?'checked':''}>${esc(label)}</label>`;
const gearSignature=(profile:Profile,guide:GuideState)=>JSON.stringify([profile.id,combatIdentity(profile),travelIdentity(profile),profile.gearOverrides?.[guide.variantId],profile.spellOverrides?.[guide.variantId],guideMethodInputs(profile,guide),guide]);
const routes:[string,string][]=[['plan','Hunt planner'],['guide','Creature guide'],['variants','Compare variants'],['bank','Bank & gear'],['settings','Settings'],['account','Account & access'],['tasks','Tasks & blocks'],['methods','Combat methods'],['compare','Compare characters'],['data','Data & sources']];
const browserExportPicker=new BrowserExportPicker(window as unknown as ExportPickerHost);
class AppState{
  comparisonOffers:string[]=[]; offerScope='';
  huntPanel:HuntPanel='comparison';
  updatingMasters:string[]=[];
  planStop:''|'Paused'|'Cancelled'|'Interrupted'='';gearStopped=false;
  exportDiscovery:ExportDiscoveryView={busy:false,message:'',folders:[]};exportFolders:Record<string,File[]>={};exportSearched=new Set<string>();
  importedProfile?:Profile; suggestStart=false;
  firstLaunch=false;exportPreview:AccountExportPreview|null=null;exportRequest=0;
  tutorialStep=0;tutorialProfile:Profile|undefined;tutorialPlans:Plan[]=[];tutorialMaster='duradel';tutorialStrategy:Profile['strategy']='sustainable';guideBeforeTutorial:GuideState|undefined;

  gearPlanOverrides=new Map<string,Plan|undefined>();gearPendingVariants=new Set<string>();
  combatCache=new CombatCacheStore(5000);reusedCombat=false;restoredCalculations=false;
  lastReason='Startup';
  combatCounts?:CombatCounts;
  planRefresh=new PlanRefresh();
  preparation=new SetupPreparation(WORKER_SOURCE,this.combatCache,()=>renderStatus());
  combatWorkIdentity='';combatCompleteIdentity='';combatRefreshTimer:ReturnType<typeof setTimeout>|undefined;
  liveOffer:OfferDraft={profileId:'',rolls:[]};
  xpPlans:XpPlan[]|undefined;xpMaster='';variantResult:AssignmentComparison|undefined;variantKey='';variantAssignment='basilisks';variantMaster='duradel';variantStyle='auto';variantSort='xp';
  gearResults:GuideCombat|undefined;gearKey='';gearUndo?:GearUndo;
  display=loadDisplay();bankView:BankView={query:'',previews:[],levels:null,account:null,kind:'auto',group:false};bankPreviewProfile='';bankRequest=0;
  history=new History<{profiles:Profile[];activeId:string}>();compact=false;pin=false;huntSearch='';selectedPresetId='';
  showUnavailable=loadShowUnavailable();questRequest=0;questDraft='';questPreview:QuestPreview|null=null;preserveQuestOverrides=true;theme=loadTheme();profiles:Profile[]=[];activeId='';route=({'#creature-guide':'guide','#bank':'bank','#settings':'settings'} as Record<string,string>)[window.location.hash]||'plan';plans:Plan[]=[];selected='';simulation:Simulation|null=null;comparison:Plan[]=[];xpComparison:XpPlan[]=[];comparisonId='';taskMaster='nieve';taskSearch='';taskFilter='';taskPage=0;methodAssignment='basilisks';setupMaster='nieve';accessSearch='';restrictedAreaQuery='';travelQuery='';message='';saveError='';busy:Record<string,{done:number;total:number;current?:string}>={};workers=new Map<string,CalculationWorker>();sequence=0;simulations=new Map<string,Simulation>();
  get profile():Profile{return this.profiles.find(p=>p.id===this.activeId)!;}
  strategyResults:{strategy:string;result?:Simulation;error?:string}[]=[];
  constructor(){
    applyTheme(this.theme);
    try{
      const raw=localStorage.getItem(STORAGE);this.firstLaunch=localStorage.getItem('slayer-welcome-v1')==='pending'||(!raw&&!localStorage.getItem('slayer-target-planner-v1')&&!localStorage.getItem('slayer-welcome-v1'));if(this.firstLaunch)localStorage.setItem('slayer-welcome-v1','pending');
      if(raw){const saved=importProfiles(data,raw);this.profiles=saved.profiles;this.activeId=saved.activeId;}
      else{
        const legacy=localStorage.getItem('slayer-target-planner-v1');
        if(legacy){if(!localStorage.getItem(STORAGE+'-v1-backup'))localStorage.setItem(STORAGE+'-v1-backup',legacy);this.profiles=[migrateV1(data,JSON.parse(legacy))];}
      }
    }catch(error){this.saveError='Saved character could not be loaded; original storage is untouched. '+String(error);}
    const originalProfiles=this.profiles;
    const defaults=withDefaultMaxedProfile(data,this.profiles,this.activeId);
    this.profiles=defaults.profiles;this.activeId=defaults.activeId;
    if(originalProfiles!==this.profiles)this.persist();
    this.history.record({profiles:this.profiles,activeId:this.activeId});
    if(this.profile.setup&&!this.profile.setup.complete){this.route='setup';this.planStop='Paused';}
  }
  persist():void{try{if(!this.saveError)localStorage.setItem(STORAGE,exportProfiles(this.profiles,this.activeId));}catch{this.saveError='Storage unavailable. Export your character to keep changes.';}}
  cancel(channel?:string):void{if(!channel)this.preparation.cancel();for(const [key,w]of this.workers)if(!channel||key===channel){w.terminate();this.workers.delete(key);delete this.busy[key];}}
  stopPlans(reason:'Cancelled'|'Interrupted'):void{
    this.planRefresh.clear();this.planStop=reason;this.updatingMasters=[];
    if(this.combatRefreshTimer){clearTimeout(this.combatRefreshTimer);this.combatRefreshTimer=undefined;}
    if(this.profile.huntMode==='xp')this.xpPlans??=[];
    // A gear edit invalidated these masters before their replacement rows arrived.
    this.plans=this.plans.filter(plan=>!this.gearPlanOverrides.has(plan.master.id)||this.gearPlanOverrides.get(plan.master.id)!==undefined);
  }
  stopCalculations():void{
    const count=this.profile.huntMode==='xp'?this.xpPlans?.length??0:this.plans.length;
    if(count<data.masters.length||this.busy.plans||this.busy.combat||this.busy['gear-selection']||this.combatRefreshTimer)this.stopPlans('Cancelled');
    if(!this.gearResults)this.gearStopped=true;
    this.cancel();
  }
  warmCombat(afterLookup=false):void{
    const profile=this.profile,identity=combatIdentity(profile);
    const inSetup=this.route==='setup'||this.route==='tutorial';
    if(inSetup&&this.combatCompleteIdentity===identity)this.preparation.schedule(profile);
    else this.preparation.cancel();
    // XP compares all eligible variants itself. Avoid a simultaneous target queue.
    if(profile.huntMode==='xp'&&this.route!=='setup'&&this.route!=='tutorial'){this.cancel('combat');return;}
    if(!profile.combat?.enabled||!profile.bank&&!profile.assumeAllGear)return;
    if(this.combatCompleteIdentity===identity||this.workers.has('combat')&&this.combatWorkIdentity===identity)return;
    // Normal planning checks for a complete saved answer first. Imports can start
    // immediately while the character wizard or tutorial is still on screen.
    if(!afterLookup&&this.route!=='setup'&&this.route!=='tutorial')return;
    this.cancel('combat');this.combatWorkIdentity=identity;this.run('combat','combat-warmup',profile);
  }
  refreshCombatPlans():void{
    if(!this.planRefresh.size||this.planStop||this.profile.huntMode==='xp'||this.route==='setup'||this.route==='tutorial'||this.workers.has('plans'))return;
    const finished=!this.workers.has('combat');
    const refresh=()=>{
      this.combatRefreshTimer=undefined;
      if(this.planStop||this.profile.huntMode==='xp'||this.route==='setup'||this.route==='tutorial'||this.workers.has('plans'))return;
      const identity=combatCacheIdentity(this.profile);
      const ids=this.planRefresh.ready(key=>this.combatCache.has(identity,key),!this.workers.has('combat'));
      if(ids.length){this.run('plans','plans',this.profile,undefined,undefined,undefined,ids);renderStatus();}
    };
    if(finished)refresh();
    else if(!this.combatRefreshTimer)this.combatRefreshTimer=setTimeout(refresh,1500);
  }
  saveCompletedPlans(id:number):void{
    const {completed,choices}=this.planRefresh;
    if(!this.planStop&&!this.planRefresh.size&&!this.busy.plans&&!this.busy['gear-selection']&&completed.size===data.masters.length)
      void calculationCache.save({id,kind:'plans',profile:clone(this.profile)},[{id,kind:'plans',plans:[...completed.values()],proposalChoices:choices}]);
  }
  run(channel:string,kind:'plans'|'simulation'|'strategies'|'hunt'|'gear'|'gear-selection'|'combat-warmup'|'xp-plans'|'assignment-comparison',profile:Profile,masterId?:string,guide?:GuideState,origin?:ActionOrigin,refreshMasterIds?:string[]):void{
    if(kind==='plans'&&profile.huntMode==='xp')kind='xp-plans';
    const requestedPlan=this.plans.find(plan=>plan.master.id===masterId);
    this.cancel(channel);const requestedGuide=guide||guideState,requestedGuideKey=gearSignature(profile,requestedGuide),identity=combatIdentity(profile),cacheIdentity=combatCacheIdentity(profile);const id=++this.sequence,worker=new CalculationWorker(WORKER_SOURCE);
    worker.combatSource={store:this.combatCache,identity:cacheIdentity,keys:refreshMasterIds?this.planRefresh.keys(refreshMasterIds):undefined,variantId:kind==='gear'?requestedGuide.variantId:undefined};
    if(channel==='plans'){
      this.planStop='';
      if(!refreshMasterIds)this.planRefresh.clear(true);
      if(kind==='plans')worker.beforeStart=request=>{
        if(!refreshMasterIds&&!directMaxedPlan(profile,cacheIdentity)&&Object.keys(this.planRefresh.choices).length!==data.masters.length)this.warmCombat(true);
        request.provisionalCombat=this.workers.has('combat');
        if(!request.provisionalCombat&&!refreshMasterIds&&!profile.applySetup)request.proposalChoices=this.planRefresh.choices;
      };
    }
    if(channel==='gear'||channel==='gear-selection')this.gearStopped=false;
    this.workers.set(channel,worker);this.busy[channel]={done:0,total:kind==='plans'||kind==='xp-plans'?refreshMasterIds?.length??data.masters.length:kind==='gear'?5:kind==='strategies'?6:profile.simulation.trials,current:calculationCache.available?'Checking saved calculations':this.combatCache.size(cacheIdentity)?(kind==='plans'?'Updating hunt odds / reusing completed combat results':'Reusing completed combat results'):'Starting calculation'};
    const failed=(message:string)=>{
      if(this.workers.get(channel)!==worker)return;
      this.cancel(channel);
      if(channel==='plans'||channel==='combat'||channel==='gear-selection')this.stopPlans('Interrupted');
      if(!this.gearResults&&['plans','combat','gear','gear-selection'].includes(channel))this.gearStopped=true;
      renderBackground();reportActionError(message,origin||null,requestedPlan);renderStatus();
    };
    worker.onmessage=event=>{
      if(this.workers.get(channel)!==worker||event.data.id!==id)return;
      const result=event.data;
      if(result.kind==='combat-cache'){this.combatCache.put(cacheIdentity,result.key,result.result);if(channel==='combat')this.refreshCombatPlans();return;}
      if(result.fromCache)this.restoredCalculations=true;
      if(result.combatCounts&&!result.fromCache){
        const activePlan=channel==='plans'&&!this.workers.has('combat');
        if(channel==='combat'||activePlan&&(!this.combatCounts||this.combatCounts.remaining||result.combatCounts.computed))this.combatCounts=result.combatCounts;
      }
      if(result.kind==='progress'){this.busy[channel]={done:result.done,total:result.total,current:result.current||'Calculating'};renderStatus();return;}
      if(result.kind==='xp-plan-ready'){if(channel==='compare')return;this.xpPlans=[...(this.xpPlans||[]).filter(plan=>plan.master.id!==result.plan.master.id),result.plan];if(this.route==='plan'||this.route==='tasks'&&this.taskMaster===result.plan.master.id)renderBackground();return;}
      if(result.kind==='priority-gear'){if(this.gearKey===requestedGuideKey){this.gearResults=result.result;if(this.route==='guide')renderBackground();}return;}
      if(result.kind==='plan-ready'){
        if(channel==='plans'||channel==='gear-selection'){
          if(channel==='plans'&&this.gearPlanOverrides.has(result.plan.master.id))return;
          if(channel==='gear-selection')this.gearPlanOverrides.set(result.plan.master.id,result.plan);
          this.plans=[...this.plans.filter(p=>p.master.id!==result.plan.master.id),result.plan].sort((a:Plan,b:Plan)=>a.objectiveValue-b.objectiveValue||a.master.name.localeCompare(b.master.name));
          if(!this.selected&&canRankPlan(result.plan,profile))this.selected=this.setupMaster=result.plan.master.id;
          if(this.route==='plan'||this.route==='tasks'&&this.taskMaster===result.plan.master.id)renderBackground();
        }
        return;
      }
      if(result.kind==='error'){failed(result.message);return;}
      this.cancel(channel);
      if(channel==='combat'){
        this.combatCompleteIdentity=identity;
        if(this.route==='setup'||this.route==='tutorial')this.preparation.schedule(this.profile);
        if(this.combatRefreshTimer){clearTimeout(this.combatRefreshTimer);this.combatRefreshTimer=undefined;}
        this.refreshCombatPlans();
        renderStatus();return;
      }
      if(result.kind==='xp-plans'){if(channel==='compare')this.xpComparison=result.plans;else this.xpPlans=result.plans;renderBackground();renderStatus();return;}
      if(result.kind==='assignment-comparison'){this.variantResult=result.result;renderBackground();renderStatus();return;}
      if(channel==='diagnostic'){renderStatus();return;}
      if(channel==='spell-preview'){
        if(this.route!=='guide'||JSON.stringify(guideState)!==JSON.stringify(requestedGuide)){renderStatus();return;}
        const choice=result.result.styles.magic;
        if(!choice.supported&&profile.spellOverrides?.[requestedGuide.variantId]){
          renderContent();renderStatus();
          reportActionError('Spell not applied. '+choice.reason+' Your previous setup is unchanged.',origin);return;
        }
        const copy=clone(this.profile),vid=requestedGuide.variantId;
        selectCreatureSpell(data,copy,requestedGuide,profile.spellOverrides?.[vid]||'',choice.armourPriority);
        this.profiles[this.profiles.findIndex(q=>q.id===this.activeId)]=validateProfile(data,copy);
        this.gearChanged(vid);return;
      }
      if(channel==='gear')this.gearResults=result.result;
      else if(channel==='plans'){
        this.updatingMasters=[];this.reusedCombat=result.fromCache||result.combatRestored>0;
        for(const plan of result.plans)if(!this.gearPlanOverrides.has(plan.master.id))this.planRefresh.completed.set(plan.master.id,plan);
        if(!this.gearPlanOverrides.size)Object.assign(this.planRefresh.choices,result.proposalChoices);
        this.planRefresh.accept(result.plans.map((plan:Plan)=>plan.master.id),result.dependencies);
        this.planRefresh.accept([...this.gearPlanOverrides.keys()]);
        const incoming:Plan[]=refreshMasterIds?[...this.plans.filter(plan=>!refreshMasterIds.includes(plan.master.id)),...result.plans]:result.plans;
        this.plans=[...incoming.filter((plan:Plan)=>!this.gearPlanOverrides.has(plan.master.id)),...[...this.gearPlanOverrides.values()].filter((plan):plan is Plan=>!!plan)].sort((a:Plan,b:Plan)=>a.objectiveValue-b.objectiveValue||a.master.name.localeCompare(b.master.name));
        if(result.dependencies||refreshMasterIds||this.gearPlanOverrides.size)this.saveCompletedPlans(id);
        this.refreshCombatPlans();
        if(!this.plans.some(p=>p.master.id===this.selected&&(this.showUnavailable||canShowAvailableMaster(data,p,profile))))this.selected=this.setupMaster=this.plans.find(plan=>canRankPlan(plan,profile))?.master.id||this.plans.find(plan=>canShowAvailableMaster(data,plan,profile))?.master.id||this.plans.find(plan=>plan.rows.some(r=>r.isTarget))?.master.id||this.plans[0]?.master.id||'';
      }else if(channel==='gear-selection'){
        for(const plan of result.plans)this.planRefresh.completed.set(plan.master.id,plan);
        this.gearPendingVariants.clear();this.reusedCombat=true;
        this.planRefresh.accept([...this.gearPlanOverrides.keys()]);this.saveCompletedPlans(id);
      }else if(channel==='compare')this.comparison=result.plans;
      else if(channel==='strategies'){
        this.strategyResults=result.results;
        const failures=this.strategyResults.filter(r=>r.error);
        if(failures.length){this.message=failures[0].error!;displayedMessage='';renderMessage(failures.length===this.strategyResults.length?'error':'warning',origin||null,requestedPlan);}
      }
      else {if(result.plan){this.plans=this.plans.map(p=>p.master.id===result.masterId?result.plan:p);}this.simulations.set(result.masterId,result.result);this.simulation=this.simulations.get(this.selected)||null;}
      if(channel==='plans'&&this.route==='guide'&&!this.gearResults&&!this.workers.has('gear'))this.run('gear','gear',this.profile,undefined,guideState);
      if(channel==='plans'&&!this.planRefresh.size)void this.restoreSelectedResults();
      renderBackground();renderStatus();
    };
    worker.onerror=()=>failed('Calculation worker failed. Try calculating again.');
    worker.postMessage({id,kind,completedXp:kind==='xp-plans'&&channel==='plans'?this.xpPlans:undefined,assignmentId:kind==='assignment-comparison'?this.variantAssignment:undefined,style:kind==='assignment-comparison'?this.variantStyle:undefined,profile:clone(profile),refreshMasterIds,provisionalCombat:channel!=='plans'&&!['combat-warmup','gear','gear-selection','xp-plans','assignment-comparison'].includes(kind)&&this.workers.has('combat'),guide:kind==='plans'&&(this.gearResults||this.workers.has('gear'))&&this.gearKey===requestedGuideKey?undefined:clone(requestedGuide),guideFirst:this.route==='guide',masterId,variantId:requestedGuide.variantId,variantIds:[...this.gearPendingVariants],blocks:kind==='simulation'?this.plans.find(plan=>plan.master.id===masterId)?.blocks:undefined});
  }
  async restoreSelectedResults():Promise<void>{
    const profile=this.profile,masterId=this.selected,plan=this.plans.find(p=>p.master.id===masterId);if(!plan)return;
    const [simulation,strategies]=await Promise.all([
      calculationCache.load({id:0,kind:'simulation',profile,masterId,blocks:plan.blocks}),
      calculationCache.load({id:0,kind:'strategies',profile,masterId}),
    ]);
    if(this.profile!==profile||this.selected!==masterId)return;
    if(simulation&&!this.workers.has('sim')){this.simulation=simulation.at(-1)!.result;this.simulations.set(masterId,this.simulation!);}
    if(strategies&&!this.workers.has('strategies'))this.strategyResults=strategies.at(-1)!.results;
    if(simulation||strategies){renderBackground();renderStatus();}
  }
  gearChanged(variantId:string):void{
    this.preparation.cancel();
    this.planRefresh.choices={};
    this.cancel('spell-preview');methodPreview.deactivate();this.gearPendingVariants.add(variantId);
    for(const master of gearAffectedMasters(data,this.profile,variantId)){this.gearPlanOverrides.set(master.id,undefined);this.simulations.delete(master.id);}
    this.cancel('gear');this.cancel('strategies');this.cancel('compare');this.cancel('sim');this.cancel('hunt');
    this.simulation=null;this.strategyResults=[];this.cancel('compare');this.comparison=[];this.xpComparison=[];gearInspector.invalidate();
    this.gearKey=gearSignature(this.profile,guideState);this.gearResults=undefined;
    this.history.record({profiles:this.profiles,activeId:this.activeId});this.persist();
    if(this.profile.huntMode==='xp'){this.xpPlans=undefined;this.gearPendingVariants.clear();this.run('gear','gear',this.profile,undefined,guideState);this.run('plans','xp-plans',this.profile);}else this.run('gear-selection','gear-selection',this.profile,undefined,guideState);renderContent();renderStatus();
  }
  changed(record=true,key=''):void{
    this.planStop=this.route==='setup'||this.route==='tutorial'?'Paused':'';this.gearStopped=false;
    // A preset is a load action, not an ongoing link to the editable hunt.
    if(this.selectedPresetId){
      const saved=this.profile.huntPresets?.find(h=>h.id===this.selectedPresetId);
      if(!saved||JSON.stringify(saved.goal)!==JSON.stringify(this.profile.goal))this.selectedPresetId='';
    }
    if(record)this.lastReason=key?'Edited settings':'Character or plan changed';
    // Only a direct switch between the two cost-free block views can carry
    // a completed search forward. A funded proposal is a different objective.
    const reuse=key===this.activeId+':blockBasis'&&!this.profile.applySetup&&!this.planStop&&!this.planRefresh.size&&!this.busy.plans&&!this.busy.combat&&!this.busy['gear-selection'];
    this.planRefresh.clear(reuse);this.gearPlanOverrides.clear();this.gearPendingVariants.clear();this.restoredCalculations=false;this.combatCounts=undefined;
    methodPreview.deactivate();
    if(this.route==='setup'&&!this.profile.setup)this.route='account';
    if(record)this.history.record({profiles:this.profiles,activeId:this.activeId},key===this.activeId+':blockBasis'?'':key);
    const nextGearKey=gearSignature(this.profile,guideState),gearChanged=this.gearKey!==nextGearKey;
    for(const channel of [...this.workers.keys()])if(channel==='combat'?this.combatWorkIdentity!==combatIdentity(this.profile):channel!=='gear'||gearChanged)this.cancel(channel);
    if(gearChanged){gearInspector.invalidate();this.gearKey=nextGearKey;this.gearResults=undefined;}
    this.xpPlans=undefined;this.variantResult=undefined;this.variantKey='';
    this.simulation=null;this.strategyResults=[];this.simulations.clear();this.comparison=[];this.xpComparison=[];
    // Keep the previous master names visible without retaining actionable stale results.
    this.updatingMasters=this.selected&&this.profile.huntMode!=='xp'?this.plans.filter(plan=>this.showUnavailable||canShowAvailableMaster(data,plan,this.profile)).map(plan=>plan.master.id):[];
    this.plans=[];this.persist();renderShell();this.warmCombat();if(this.route!=='setup'&&this.route!=='tutorial')this.run('plans','plans',this.profile);renderStatus();
  }
}
installSelectionSurfaces();
const state=new AppState();
const trips=new TripChecklist();
const travelAcceptance=new TravelAcceptance(()=>renderContent(),()=>state.display.animations&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',()=>{if(document.getElementById('travel-options'))renderContent();});
const desktopUpdates=new DesktopUpdates(window.slayerDesktop?.updates&&window.slayerDesktop.onUpdateState?window.slayerDesktop as UpdateBridge:undefined,()=>{
 const banner=document.getElementById('desktop-updates');if(banner)banner.innerHTML=renderUpdateBanner(desktopUpdates.state);
 if(state.route==='settings'&&document.getElementById('content'))renderContent();
});
const p=()=>state.profile;
const gearInspector=new GearInspector(WORKER_SOURCE,()=>({profile:p(),guide:guideState,results:state.gearResults,key:state.gearKey,store:state.combatCache}),applyGearSelection);
function applyGearSelection(choice:GearSelection,context:{key:string;guide:GuideState},result:CombatResult):void{
  if(state.route==='tutorial'){reportActionError('Finish the tutorial before changing character gear.',lastOrigin||null);return;}
  if(context.key!==state.gearKey)return;
  try{
    const copy=clone(p());selectCreatureGear(data,copy,context.guide,result,choice);
    const valid=validateProfile(data,copy);
    state.gearUndo=gearUndoRecord(data,p(),valid,context.guide.variantId,choice.family);
    state.profiles[state.profiles.findIndex(q=>q.id===state.activeId)]=valid;state.gearChanged(context.guide.variantId);
    document.querySelector<HTMLElement>('[data-undo-gear]')?.focus();
  }
  catch(error){reportActionError(error,lastOrigin||null);}
}
const backgroundRefresh=new BackgroundRefresh(()=>renderContent(true),()=>isFormEditing(document.activeElement));
function renderBackground():void{backgroundRefresh.request();}
document.addEventListener('pointerdown',()=>backgroundRefresh.hold(),true);
document.addEventListener('pointerup',()=>backgroundRefresh.release(),true);
document.addEventListener('pointercancel',()=>backgroundRefresh.release(),true);
window.addEventListener('blur',()=>backgroundRefresh.release());
document.addEventListener('focusout',()=>backgroundRefresh.resume());
document.addEventListener('keyup',()=>backgroundRefresh.resume());
const methodPreview=new MethodPreview(WORKER_SOURCE,()=>{if(state.route==='methods'||state.route==='guide')renderBackground();},state.combatCache);
let lastOrigin:ActionOrigin|undefined,displayedMessage='';
const actionNotice=new ActionNotice(()=>({route:state.route,characterId:state.activeId}),openFeedbackFix,()=>{state.message='';displayedMessage='';});
let renderedRoute='';
const viewNavigation=new ViewNavigation();
function preservePage(anchor=false):()=>void{return viewNavigation.preserve(state.activeId+':'+state.route+(state.route==='setup'?':'+p().setup?.step:''),state.route==='setup',anchor);}
function fieldValue(path:string):unknown{return path.split('.').reduce((v:any,k)=>v?.[k],p());}
function renderShell():void{
  travelAcceptance.capture();
  applyDisplay(state.display);
  const restore=preservePage();
  document.body.classList.toggle('compact-hunt',state.compact);document.body.classList.toggle('tutorial-mode',state.route==='tutorial');
  document.body.classList.toggle('field-guide',state.route==='guide');
  $('app').innerHTML=`<header class="topbar"><div class="brand"><img src="app-icon.png?v=2.1.1" alt=""><div>SLAYER<small>TARGET PLANNER</small></div></div><div class="header-tools"><button class="settings-button" data-route="settings">${interfaceIcon('settings')}<span>Settings</span></button><div class="topmeta">${window.slayerDesktop?'Offline-capable hunt planning':'Calculations on this device'}<br>Data ${esc(data.version)}</div></div></header><div class="layout"><aside class="sidebar"><div class="profilehead"><label class="profile-label">CHARACTER<select id="profile-select">${options(state.profiles.map(p=>[p.id,p.name]),state.activeId)}</select></label><div class="tools"><button data-action="new-profile">New</button></div></div><details class="character-tools"><summary>Manage character</summary><div class="tools profile-actions"><button data-action="duplicate-profile">Duplicate</button><button data-action="rename-profile">Rename</button><button data-action="export-profile">Export</button><button data-action="import-profile">Import</button><button class="character-delete" data-action="delete-profile" aria-label="Delete character" title="${p().id===MAXED_PROFILE_ID?'The built-in Maxed character cannot be deleted.':state.route==='tutorial'?'Leave the practice tutorial before deleting a character.':'Delete this saved character'}" ${p().id===MAXED_PROFILE_ID||state.route==='tutorial'?'disabled':''}>Delete</button><button data-qol="undo" ${state.history.canUndo?'':'disabled'}>Undo</button><button data-qol="redo" ${state.history.canRedo?'':'disabled'}>Redo</button></div></details><nav aria-label="Planner views"><button type="button" id="planner-more" aria-expanded="false">More</button>${routes.filter(([id])=>!(id==='compare'&&!state.display.compareProfiles)&&!(id==='data'&&!state.display.dataSources)).map(([id,label])=>`<button data-route="${id}" class="${state.route===id?'active':''}" ${state.route===id?'aria-current="page"':''}>${interfaceIcon(id)}<span>${label}</span></button>`).join('')}</nav><div class="quick"><details open><summary>Quick setup</summary><div class="formgrid compact">${input('levels.slayer','Slayer',p().levels.slayer,1,99)}${input('levels.combat','Combat',p().levels.combat,3,126)}${renderQuestPoints(p(),true)}${input('globalDps','Default DPS',p().globalDps,.1,10000,'.1')}${input('points','Current points',p().points,0,1e9)}${input('reserve','Reserve',p().reserve,0,1e9)}</div></details>${bool('assumeUnknown','Assume unknown requirements satisfied (conditional scenario)',p().assumeUnknown)}<p class="small muted">${p().id===MAXED_PROFILE_ID?'Maxed skills, quests, diaries and area access; '+(p().assumeAllGear?'all gear assumed available':'recorded gear only')+'. Slayer-point rewards start off; enable purchased creature unlocks in Account & access.':'Blank account facts stay unknown. Game eligibility and personal preferences are separate.'}</p></div><div class="save">${state.saveError?'Session only — export a backup':'Saved on this device'}</div></aside><main><div id="message" role="status"></div><div id="status" class="statusline"></div><div id="desktop-updates">${renderUpdateBanner(desktopUpdates.state)}</div><div id="content"></div><footer>Slayer Target Planner ${APP_VERSION} · ${esc(data.attribution)}<br>Characters stay local. Optional hiscores lookup sends only the entered RuneScape name.</footer></main></div><input id="file-import" type="file" accept=".json,application/json" hidden><input id="quest-file-import" type="file" accept=".json,application/json" hidden><input id="account-folder-import" type="file" webkitdirectory multiple hidden><input id="account-file-import" type="file" accept=".json,application/json" multiple hidden><input id="bank-file-import" type="file" accept=".json,application/json" multiple hidden>`;
  renderMessage();renderStatus();renderContent();restore();
}
function renderMessage(level:NoticeLevel='info',origin:ActionOrigin|null=lastOrigin||null,plan=state.plans.find(r=>r.master.id===state.selected)):void{
  $('message').innerHTML=state.saveError?`<div class="notice error">${esc(state.saveError)} <button data-action="export-profile">Export character backup</button></div>`:'';
  if(!state.message){actionNotice.close(false);displayedMessage='';return;}
  if(state.message===displayedMessage)return;
  displayedMessage=state.message;
  if(level==='info'&&/session only|storage.*unavailable|applied for this session/i.test(state.message))level='warning';
  actionNotice.show({message:state.message,level,fix:level==='info'?undefined:feedbackFix(data,p(),state.message,origin||undefined,plan)},origin||undefined);
}
function reportActionError(error:unknown,origin:ActionOrigin|null=lastOrigin||null,plan?:Plan):void{
  state.message=error instanceof Error?error.message:String(error);displayedMessage='';renderMessage('error',origin,plan);
}
function openFeedbackFix(fix:FeedbackFix):void{
  state.route=fix.route;
  if(fix.route==='plan'&&(/^(current\.|previous|cape|simulation\.)/.test(fix.setting||'')||fix.selector?.includes('offer')))state.huntPanel='forecast';
  if(fix.route==='methods'){state.methodAssignment=fix.assignmentId||state.methodAssignment;methodVariant=fix.variantId||'';}
  if(fix.route==='account')state.accessSearch=fix.filter||'';
  if(fix.route==='settings')state.restrictedAreaQuery=fix.filter||'';
  if(fix.route==='tasks'){resetTaskView();state.taskMaster=fix.masterId||state.taskMaster;}
  renderShell();
  const selector=fix.setting?'[data-setting="'+CSS.escape(fix.setting)+'"]':fix.selector||(fix.route==='methods'&&fix.field?'[data-method-field="'+CSS.escape(fix.field)+'"]':undefined);
  let focus:HTMLElement|null=null;
  if(selector){const candidates=[...document.querySelectorAll<HTMLElement>(selector)];focus=(fix.index!==undefined?candidates[fix.index]:candidates.find(e=>$('content').contains(e)))||candidates[0]||null;}
  if(!focus&&fix.route==='account')focus=accountRequirementControl($('content'),fix.filter||fix.setting?.replace(/^quests\./,'')||'');
  if(!focus&&fix.route==='plan'&&fix.assignmentId){const i=p().goal.targets.findIndex(t=>t.assignmentId===fix.assignmentId);focus=document.querySelector('[data-target="'+i+'"][data-target-field="variantId"]');}
  if(!focus&&fix.route==='settings')focus=document.getElementById('settings-location-pool');
  if(focus)focusCorrection(focus);else{$('content').setAttribute('tabindex','-1');focusCorrection($('content'));}
}

function diagnostics(){
 const fallback=state.plans.reduce((n,plan)=>n+plan.rows.filter(r=>!r.method.calculated&&r.method.timing==='dps'&&!r.method.manualCombat).length,0);
 return summary(state.combatCounts,[...state.workers.keys()],state.combatCache.size(combatCacheIdentity(p())),fallback,state.lastReason,state.restoredCalculations);
}
function renderStatus():void{
  const diag=document.getElementById('diagnostic-counts');if(diag)diag.textContent=diagnosticsText(diagnostics());
  const background=state.busy.combat?.current||state.preparation.status;
  if(state.route==='setup'){ $('status').textContent=background||'Character setup';return;}
  if(state.route==='tutorial'){ $('status').textContent=background?'Practice scenario / '+background:'Practice scenario';return;}
  const busy=Object.keys(state.busy).length>0;
  if(state.planStop&&!busy){
    const count=p().huntMode==='xp'?state.xpPlans?.length??0:state.plans.length;
    updateCalculationStatus($('status'),state.planStop+' · '+count+' of '+data.masters.length+' masters checked · Results are provisional',false,true);
    return;
  }
  const message=busy?'Provisional results · '+Object.entries(state.busy).map(([key,value])=>`${key==='gear-selection'?'Creature gear & affected masters':key}: ${Math.min(100,Math.floor(value.done/Math.max(1,value.total)*100))}% - ${value.current||'Calculating'}`).join(' · '):`${p().huntMode==='xp'&&state.xpPlans&&state.xpPlans.length<data.masters.length?'Partial XP results · '+state.xpPlans.length+' of '+data.masters.length+' checked':(p().huntMode==='xp'?(state.xpPlans?.length??0):state.plans.length)+' master plans'}${state.restoredCalculations?' · Saved calculations restored':state.reusedCombat&&!state.combatCounts?' · Reused combat results':''} · ${p().assumeUnknown?'Conditional assumptions enabled':'Confirmed facts required'}`;
  const summary=!busy&&state.combatCounts&&!state.combatCounts.remaining?' · '+combatSummary(state.combatCounts):'';
  updateCalculationStatus($('status'),message+summary+(calculationCache.warning?' · '+calculationCache.warning:''),busy);
}
function renderContent(background=false):void{
  if(renderedRoute!==state.route)state.travelQuery='';
  resetDepartedAccountFilter(state,renderedRoute);
  if(renderedRoute!==state.route&&renderedRoute==='tasks')resetTaskView();
  if(state.bankView?.gearReturn&&(state.route!=='bank'||state.bankView.gearReturn.profileId!==state.activeId))delete state.bankView.gearReturn;
  travelAcceptance.capture();
  const acceptedTravel=travelAcceptance.pending(travelScope(),id=>!state.display.showCompletedAccess&&!!TELEPORTS.find(t=>t.id===id&&teleportState(p(),t).enabled));
  const restore=preservePage(background);
  if(state.route!=='methods'&&state.route!=='guide')methodPreview.deactivate();
  if(state.route==='guide'){
    const r=GUIDE.records[guideState.variantId],pick=p().creatureForms?.[r.id];
    if(r.forms.some(f=>f.id===pick))guideState.formId=pick!;
    else if(renderedRoute!=='guide'||!pick)guideState.formId=r.defaultForm;
    guideState.formId=formForRoom(r,guideForm(r,guideState),guideState.location).id;
    const key=gearSignature(p(),guideState);
    if(key!==state.gearKey){gearInspector.invalidate();state.gearKey=key;state.gearResults=undefined;state.run('gear','gear',p(),undefined,guideState);renderStatus();}
    else if(p().huntMode==='xp'&&!state.gearStopped&&!state.gearResults&&!state.workers.has('gear')){
      // XP workers do not publish a priority guide, including on retry.
      state.run('gear','gear',p(),undefined,guideState);renderStatus();
    }
  }
  if(state.route==='variants'){
    const key=JSON.stringify([p(),state.variantAssignment,state.variantMaster,state.variantStyle]);
    if(key!==state.variantKey){state.variantKey=key;state.variantResult=undefined;state.run('variants','assignment-comparison',p(),state.variantMaster);renderStatus();}
  }
  const renderers:Record<string,()=>string>={setup:()=>renderCharacterSetup(data,p(),state.exportPreview,state.display.showCompletedAccess,state.exportDiscovery,!!window.slayerDesktop?.characterExports,acceptedTravel,state.setupMaster),tutorial:()=>renderFirstHunt(data,state.tutorialProfile!,state.tutorialPlans,state.tutorialStep,state.tutorialProfile!.strategy,state.tutorialMaster),plan:renderPlan,variants:()=>renderAssignmentComparison(data,p(),state.variantAssignment,state.variantMaster,state.variantStyle,state.variantResult,state.variantSort,!state.busy.variants),guide:()=>renderCreatureGuide(data,p(),state.gearResults,false,state.gearUndo,methodPreview,state.display,state.gearStopped),bank:()=>renderBank(p(),state.bankView,!!window.slayerDesktop?.characterExports),settings:()=>renderSettings(p(),state.display,state.theme,locationPoolKeys(data,p()),state.restrictedAreaQuery,acceptedTravel,renderBrowserSettings(!!window.slayerDesktop)+renderUpdateSettings(desktopUpdates.state),diagnosticsPanel(diagnosticsText(diagnostics()),data.variants,guideState.variantId)),account:renderAccount,tasks:renderTasks,methods:renderMethods,compare:renderCompare,data:renderData};
  const content=$('content'),routeChanged=renderedRoute!==state.route;renderedRoute=state.route;
  const receipt=state.importedProfile===p()&&state.history.canUndo?'<div class="import-receipt notice" role="status">Imported into <strong>'+esc(p().name)+'</strong> · '+(p().assumeAllGear?'All gear assumed':'Owned gear')+' <button data-qol="undo">Undo import</button></div>':'';
  const markup=receipt+renderers[state.route]();
  if(background&&!routeChanged)refreshResults(content,markup);else content.innerHTML=markup;content.dataset.view=state.route;mountSections($('app'),state.activeId+':'+state.route);
  if(state.route==='guide'||state.route==='tutorial')trips.restore(content,state.route+':'+state.activeId);
  gearInspector.refresh(!routeChanged);
  if(state.travelQuery){
    const travel=content.querySelector<HTMLInputElement>('#travel-filter');
    if(travel)filterTravel(travel,state.travelQuery);else state.travelQuery='';
  }
  enhanceCreaturePickers(document.getElementById('app')!);enhanceSelectionSurfaces(document.getElementById('app')!);restore();travelAcceptance.finishRender();actionNotice.refresh();
  if(state.route==='setup'&&p().setup?.step===1&&window.slayerDesktop?.characterExports&&!state.exportSearched.has(state.activeId)){state.exportSearched.add(state.activeId);queueMicrotask(()=>findAccountExports('auto'));}
  if(routeChanged&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)content.animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:220,easing:'ease-out'});
}
function travelScope():string{return state.activeId+':'+(state.route==='setup'?'setup-'+p().setup?.step:state.route);}
function updateTravel(id:string,mutate:(q:Profile)=>void):void{
 const teleport=TELEPORTS.find(t=>t.id===id);if(!teleport){reportActionError('Unknown teleport.');return;}
 if(teleport.kind==='permanent'&&!teleportState(p(),teleport).enabled&&!state.display.showCompletedAccess)travelAcceptance.accept(travelScope(),id);
 if(!update(mutate)){travelAcceptance.cancel(id);renderContent();return;}
 if(!teleportState(p(),teleport).enabled)travelAcceptance.cancel(id);
}
function head(eyebrow:string,title:string,description:string):string{return `<div class="pagehead"><div><div class="eyebrow">${esc(eyebrow)}</div><h1>${esc(title)}</h1><p>${esc(description)}</p></div></div>`;}
function stoppedPlanNotice():string{
  if(!state.planStop)return '';
  const retry=p().huntMode==='xp'?'<button data-action="resume-xp">Resume comparison</button>':'<button data-action="recalculate">Recalculate</button>';
  return `<p class="notice" role="status">${state.planStop} · Any results shown are provisional. ${retry}</p>`;
}
function liveOffers(plan:Plan):string{
 const choices=state.comparisonOffers;
 if(!choices.length)return (state.huntSearch.trim()?'<button class="clear-lookup" data-qol="clear-offers">Clear</button>':'')+renderLookup(data,plan,p(),state.huntSearch,offerRolls,false);
 const rows=[...plan.rows].sort((a,b)=>a.name.localeCompare(b.name));
 return '<p class="small">Compare alternatives from the same master using current blocks. Each starts from the same balance. For Mortimer modifiers use the live XP chooser.</p><div class="live-columns">'+choices.map((id,index)=>{
   const row=rows.find(r=>r.id===id);
   return '<div><label>Offer '+(index+1)+'<select id="live-offer-'+index+'" data-live-index="'+index+'">'+options([['','Choose a task'],...rows.filter(r=>r.id===id||!choices.includes(r.id)).map(r=>[r.id,r.name] as [string,string])],id)+'</select></label>'+
    (row?renderLookup(data,plan,p(),row.name,offerRolls,true,id):'')+'</div>';
 }).join('')+'</div>';
}
function renderPlan():string{
  const paused=!!state.planStop;
  if(p().huntMode==='xp')return renderXpHunt(data,p(),state.xpPlans,state.xpMaster,paused||!state.busy.plans&&state.xpPlans!==undefined,state.liveOffer);
  const visiblePlans=state.plans.filter(r=>state.showUnavailable||canShowAvailableMaster(data,r,p()));
  const current=visiblePlans.find(r=>r.master.id===state.selected),best=recommendedPlan(state.plans,p());
  const scope=state.activeId+':'+state.selected;
  if(state.offerScope!==scope||state.compact){state.comparisonOffers=[];if(state.offerScope!==scope)state.huntSearch='';state.offerScope=scope;}
  const nav=renderHuntNav(data,p(),visiblePlans,state.selected,state.compact,state.history.canUndo,state.history.canRedo,state.selectedPresetId,!!window.slayerDesktop,state.pin,state.plans.length===data.masters.length,state.huntPanel,paused,state.huntSearch,!!state.comparisonOffers.length)+(state.compact?stoppedPlanNotice():'');
  const pendingRows=paused?'':data.masters.filter(m=>state.updatingMasters.includes(m.id)&&!state.plans.some(plan=>plan.master.id===m.id))
    .map(m=>`<tr class="master-updating"><td>${esc(m.name)}</td><td colspan="7">Updating…</td></tr>`).join('');
  const offered=alreadyOffered(p(),state.plans);
  const needsUnlock=current?.chance===null&&requiredTargetUnlocks(data,current,p()).length>0;
  if(state.compact&&current&&(needsUnlock||current.reason&&!current.simulationOnly&&!current.reason.startsWith('Cape repeat policies')))return nav+renderSelectedHunt(data,p(),current,undefined,false,time,best,offered);
  if(state.compact)return nav+(current?renderCompactHunt(data,p(),current,state.huntSearch,state.simulations.get(current.master.id),offerRolls,time):paused?'':state.plans.length===data.masters.length?'<p>No available masters. Open the full planner to review requirements.</p>':'<p>Calculating the selected hunt…</p>');
  const locked=current&&current.reason&&!current.simulationOnly&&!current.reason.startsWith('Cape repeat policies');
  const panel=state.huntPanel;
  let html=`<div class="hunt-title"><h1>Hunt planner</h1>${huntModePicker(p(),true)}${renderHuntUtilities(p(),state.selectedPresetId)}</div>`;
  html+='<div class="decision-strip">'+nav+'<div id="hunt-task-results" aria-live="polite">'+(current?liveOffers(current):'')+'</div></div>'+stoppedPlanNotice();
  if(state.suggestStart&&state.huntPanel==='comparison')html+=firstOffer(data,p(),state.plans)?.html||'';
  html+=renderSetupResume(p())+`<section class="hunt-config" aria-label="Hunt setup">
    <div class="hunt-subject">${renderHuntPicker(data,p())}${renderHuntPreparation(data,p())}</div>
    <div class="hunt-filters">${select('goal.kind','Finish when…',[['offer','Task offered'],['kills','Kill count reached'],['drop','Item drops']],p().goal.kind)}${select('objective','Rank by',[['time','Shortest wait'],['kills-hour','Most target kills / h'],['chance','Best chance per offer'],['points','Fewest points in session']],p().objective)}${select('strategy','Strategy',[['none','Complete tasks without skipping'],['sustainable','Sustainable skips (long-run)'],['funded','Spend available points'],['boost-turael','Turael milestone boosting'],['boost-mazchna','Mazchna milestone boosting'],['reset-turael','Turael resets (streak changes)']],p().strategy)}</div>`;
  if(p().goal.kind==='kills')html+=`<div class="formgrid">${input('goal.quantity','Target kills needed',p().goal.quantity,1,1e7)}</div>`;
  if(p().goal.kind==='drop'){
    const drops=data.variants.filter(v=>p().goal.targets.some(t=>t.variantId===v.id)).flatMap(v=>v.drops);
    html+=`<div class="formgrid">${select('goal.dropId','Sourced drop',[['','Choose a drop'],...drops.map(d=>[d.id,d.name] as [string,string])],p().goal.dropId)}${input('goal.customDropRate','Optional custom per-kill probability (0–1)',p().goal.customDropRate,0,1,'any')}</div><p class="goalhint">Direct drops only. Custom rates are assumptions; superior spawn/drop tables are not included.</p>`;
  }
  html+=`<div class="hunt-adjustments">
   <details class="extra-targets"><summary>Targets &amp; extensions</summary>
    ${p().goal.targets.map((t,i)=>`<div class="targetrow"><label>Assignment<select data-creature-picker data-target="${i}" data-target-field="assignmentId">${creatureOptions(data,'assignment',data.assignments.map(a=>[a.id,a.name]),t.assignmentId)}</select></label><label>Desired monster variant<select data-creature-picker data-target="${i}" data-target-field="variantId">${creatureOptions(data,'variant',data.variants.filter(v=>v.assignmentIds.includes(t.assignmentId)).map(v=>[v.id,v.name]),t.variantId)}</select></label>${creatureForm(p(),t.variantId,t.assignmentId,state.selected==='krystilia')}${p().goal.targets.length>1?`<label>Priority<input data-target="${i}" data-target-field="priority" type="number" min="1" max="100" value="${t.priority}"></label><button data-remove-target="${i}">Remove</button>`:''}</div>`).join('')}<div class="tools"><button data-action="add-target">Add acceptable target</button></div>${renderTargetExtensions(data,p())}
   </details>
   <details><summary>Points, streaks &amp; session</summary><div class="formgrid">${input('points','Starting points',p().points)}${input('reserve','Minimum point reserve',p().reserve)}${input('streaks.normal','Normal streak',p().streaks.normal)}${input('streaks.mortimer','Mortimer streak',p().streaks.mortimer)}${input('streaks.wilderness','Wilderness streak',p().streaks.wilderness)}${input('mortimerTasks','Mortimer tasks completed',p().mortimerTasks)}${p().strategy.startsWith('boost-')?select('milestone','Boost milestone',[10,50,100,250,1000].map(n=>[String(n),String(n)]),p().milestone):''}${input('simulation.sessionHours','Session / point-objective time limit (hours)',p().simulation.sessionHours,.01,10000,'any')}${input('skipSeconds','Seconds per skip / reset',p().skipSeconds,0,10000)}${input('requestMinutes','Minutes per task request',p().requestMinutes,0,10000,'.1')}</div>${p().useRecordedBlocks?'':bool('applySetup','Pay for new blocks before the hunt',p().applySetup)}<p class="small muted">Funded simulation never spends future rewards. Long-run sustainability is a separate model.</p></details>
   ${renderCombatCoverage(current)}
  </div></section>`;
  if(p().useRecordedBlocks)html+='<div class="notice">Using current blocks. <button data-show-proposal>Compare proposed blocks (assume paid)</button></div>';
  if(!needsUnlock)html+=renderMasterSetup(data,p(),state.setupMaster,false,false);
  html+='<div class="hunt-pane">'+(current&&!needsUnlock?compareBlocks(current,p()):'');
  if(panel==='comparison'){
    if(!paused&&state.plans.length&&!visiblePlans.length)html+=renderUnavailableHunt(data,state.plans,p());
    else if(!best&&state.plans.length===data.masters.length&&visiblePlans.some(plan=>requiredTargetUnlocks(data,plan,p()).length))html+=renderUnlockHuntNotice();
    else if(!best&&state.plans.length===data.masters.length&&p().objective==='kills-hour')html+='<p class="notice">No kill rate available. Review the master requirements or change the ranking.</p>';
    html+=renderMasterComparison({data,profile:p(),visible:visiblePlans,total:state.plans.length,selected:state.selected,best,paused,
     unavailable:state.plans.length-state.plans.filter(plan=>canShowAvailableMaster(data,plan,p())).length,showUnavailable:state.showUnavailable,pendingRows,time});
  }else if(!current){
    if(!paused)html+=state.plans.length===data.masters.length?renderUnavailableHunt(data,state.plans,p()):'<p class="notice plan-pending">Updating the selected hunt…</p>';
  }else if(locked||panel==='forecast'){
    html+=renderSelectedHunt(data,p(),current,state.simulations.get(current.master.id),!!state.busy.sim,time,best,offered);
    if(!locked||offered)html+=simulationPanel(current,offered);
    else if(current.reason?.startsWith('Insufficient points'))html+='<section class="card">'+currentAssignmentControls()+'</section>';
  }else html+=planDetails(current);
  html+='</div>';
  return html;
}

function renderResetEstimate(plan:Plan):string{
  const r=plan.reset;if(!r)return '';
  return `<div class="notice"><h3>Turael reset estimate</h3><p>${(r.rate*100).toFixed(1)}% of main-master requests are reset. Each reset includes ${(p().skipSeconds/60).toFixed(1)} minutes to change the task plus ${r.replacementMinutes.toFixed(1)} expected minutes for the Turael request and replacement action. Each main-master request adds ${p().requestMinutes.toFixed(1)} minutes.</p><p>Direct target chance at ${esc(plan.master.name)}: ${pct(r.directChance)}. Turael target chance: ${pct(r.fillerChance)}. The table’s chance averages both request types; time ends when a compatible target is offered. Incompatible Konar locations follow the reset rule.</p><p class="small muted">Uses your recorded actual Turael blocks (${r.fillerBlocks.length}), not a free automatic proposal. Set actual Turael blocks and fast replacement methods to match your route. Streak rewards and finite point balances require simulation.</p><button data-issue-route="tasks" data-issue-master="turael">Review Turael blocks and methods</button></div>`;
}

function planDetails(plan:Plan):string{
  const impacts=plan.review?.impacts||[];
  const blockDetails=plan.blocks.length?`<details><summary>Why these blocks?</summary><p class="small muted">Each delta removes one block from this proposal. Deltas are not additive.</p><div class="tablewrap"><table><thead><tr><th>Block</th><th>Chance gain</th><th>Hours saved</th><th>New cost</th></tr></thead><tbody>${impacts.map(i=>`<tr><td>${assignmentName(data,i.id)}</td><td>${pct(i.chanceDelta)}</td><td>${num(i.hoursSaved)}</td><td>${i.cost}</td></tr>`).join('')}</tbody></table></div></details>`:'';
  const unknownDetails=plan.unknown.length?`<details><summary>Unconfirmed requirements and modelling assumptions (${plan.unknown.length})</summary><ul class="issues">${plan.unknown.map(s=>`<li>${esc(s)}</li>`).join('')}</ul></details>`:'';
  return `<section class="card" id="selected-plan" tabindex="-1" aria-labelledby="selected-plan-title"><div class="eyebrow">SELECTED STRATEGY</div><h2 id="selected-plan-title">${esc(plan.master.name)}</h2>${plan.reason?`<div class="notice error">${esc(plan.reason)}</div>`:''}${renderPlanIssues(data,plan,p(),!!plan.reason)}${renderTargetUnlockWarning(data,plan,p())}<div class="split"><div><h3>${p().useRecordedBlocks?'Current blocks':'Proposed blocks'}</h3><div class="chips">${plan.blocks.map(id=>`<span class="chip">${assignmentName(data,id)}</span>`).join('')||'None'}</div>${p().useRecordedBlocks?'<button data-show-proposal>Compare proposed blocks</button>':'<div class="tools block-actions"><button data-action="use-proposal">Keep this list for future calculations</button><button data-action="clear-proposal">Return to automatic blocks</button><button data-action="apply-proposal">Review & record actual list</button></div>'}<p class="small muted">New blocks cost ${plan.setupCost} points. Removing a block is not treated as a refund.</p></div><div>${renderSkipPolicy(data,plan,p())}</div></div>${renderExtensionAdvice(data,plan,p())}<details><summary>Point budget &amp; strategy details</summary>${plan.master.id==='mortimer'?renderMortimerSummary(p()):''}${renderResetEstimate(plan)}${renderBoostEstimate(data,plan)}${renderKonarLocations(data,plan,p())}<p class="small muted">${esc(plan.quality)}</p>${renderForecast(plan,p(),state.simulations.get(plan.master.id)||null,alreadyOffered(p(),state.plans))}</details>${blockDetails}${unknownDetails}${renderTaskHistory(data,p())}</section>`;
}
const modifierChoices:[string,string][]=[['none','Choose modifier'],['points','Points'],['quantity','Quantity'],['clue','Clue'],['superior','Superior'],['xp','XP']];
function taskChoices(masterId:string):[string,string][]{
 const master=data.masters.find(m=>m.id===masterId);
 return data.assignments.filter(a=>master?.tasks.some(t=>t.id===a.id)).map(a=>[a.id,a.name]);
}
function compatibility(path:string,label:string,value?:boolean){
 return select(path,label,[['','Unknown / not applicable'],['yes','Yes'],['no','No']],value===undefined?'':value?'yes':'no');
}
function currentAssignmentControls():string{
 const profile=p(),c=profile.current;
 const masters=data.masters.map(m=>[m.id,m.name] as [string,string]);
 const fields=[select('current.kind','Starting situation',[['new','Requesting a new offer'],['task','Already assigned a task'],['offer','Pending offer']],c.kind)];
 if(c.kind!=='new')fields.push(select('current.masterId',c.kind==='task'?'Current task master':'Offering master',masters,c.masterId));
 if(c.kind==='task'){
  fields.push(select('current.assignmentId','Current assignment',taskChoices(c.masterId),c.assignmentId,'assignment'),
   input('current.remaining','Assignment count remaining',c.remaining,0,10000));
  if((c.masterId==='konar'||c.targetCompatible===false)&&profile.goal.targets.some(t=>t.assignmentId===c.assignmentId))
   fields.push(compatibility('current.targetCompatible','Current Konar task supports the target variant?',c.targetCompatible));
  if(c.masterId==='mortimer'){
   fields.push(select('current.modifier','Current task modifier',modifierChoices,c.modifier||'none'));
   if(c.modifier==='points')fields.push(input('current.modifierPoints','Actual current-task point modifier',c.modifierPoints??0,0,10000));
  }
 }
 fields.push(bool('cape','Always accept cape repeats when offered (10%, requires 99 Slayer)',profile.cape));
 if(profile.cape&&c.kind==='new'){
  fields.push(select('previousMasterId','Actual previous task master for cape',[['','Choose previous master'],...masters],profile.previousMasterId||''));
  if(profile.previousMasterId)fields.push(select('previousTask','Previous assignment for cape',[['','Choose previous assignment'],...taskChoices(profile.previousMasterId)],profile.previousTask,'assignment'));
  if((profile.previousMasterId==='konar'||profile.previousTargetCompatible===false)&&profile.goal.targets.some(t=>t.assignmentId===profile.previousTask))
   fields.push(compatibility('previousTargetCompatible','Previous Konar task supports the target variant?',profile.previousTargetCompatible));
 }
 return '<details><summary>Current assignment and cape state</summary><div class="formgrid">'+fields.join('')+'</div>'+pendingOfferEditor()+'</details>';
}
function simulationPanel(plan:Plan,offered=false):string{
  const result=state.simulation;
  let html=`<details class="card forecast-options" id="hunt-simulation"><summary>Full simulation &amp; strategy comparison</summary><p>Uses the points, streak and blocks shown above.</p><div class="formgrid">${input('simulation.trials','Trials',p().simulation.trials,100,20000)}${input('simulation.horizonOffers','Maximum offers per trial',p().simulation.horizonOffers,10,10000)}${input('simulation.seed','Reproducible seed',p().simulation.seed,0,4294967295)}${input('simulation.sessionHours','Session hours',p().simulation.sessionHours,.01,10000,'any')}</div><div class="tools" style="margin-top:18px"><button data-action="simulate" ${state.busy.sim?'disabled':''}>Simulate ${esc(plan.master.name)}</button><button class="secondary" data-action="search-hunt">${p().objective==='kills-hour'?'Optimise target rate & simulate':'Search blocks for full hunt goal'}</button><button class="secondary" data-action="simulate-strategies">Compare strategies for this master</button>${result?'<button class="secondary" data-action="export-simulation">Export simulation</button>':''}</div>${currentAssignmentControls()}`;
  if(result){
    html+=`<p class="small">${offered?'No new blocks needed':blockBasisLabel(p())} · ${esc(huntGoalLabel(data,p()))}</p><div class="metrics"><div class="metric"><small>Mean goal time</small><strong>${time(result.meanHours)}</strong></div><div class="metric"><small>Median</small><strong>${time(result.medianHours)}</strong></div><div class="metric"><small>90th percentile</small><strong>${time(result.p90Hours)}</strong></div><div class="metric"><small>Success within session</small><strong>${pct(result.sessionChance)}</strong><span>95% interval ${pct(result.sessionInterval[0])}–${pct(result.sessionInterval[1])}</span></div></div><p class="small muted">${result.successes}/${result.trials} trials reached the goal. ${result.unresolved} unfinished. Skip funding exhausted in ${pct(result.exhaustionChance)} of trials. Average earned ${num(result.meanEarned)}; spent ${num(result.meanSpent)}; balance ${num(result.meanRemaining)}.</p>${renderSimulationTotals(result)}${successChart(result)}<details><summary>Curve data</summary><table><thead><tr><th>Hours</th><th>Success chance</th><th>95% interval</th></tr></thead><tbody>${result.curve.map(x=>`<tr><td>${x.hours.toFixed(2)}</td><td>${pct(x.chance)}</td><td>${pct(x.low)}–${pct(x.high)}</td></tr>`).join('')}</tbody></table></details><ul class="small muted">${result.notes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul><details><summary>Example trial action and points trace</summary><p class="small muted">${esc(exampleWorkloadText(result))}</p><pre>${esc(result.trace.join('\n'))}</pre></details>`;
  }
  return html+'</details>'+renderStrategyResults();
}
function pendingOfferEditor():string{
 const c=p().current;
 if(c.kind!=='offer')return '';
 const values=c.options||[],mortimer=c.masterId==='mortimer';
 const cards=values.map((o,i)=>{
  const field=(name:string)=>'data-offer="'+i+'" data-offer-field="'+name+'"';
  const choices=taskChoices(c.masterId);
  if(!choices.some(([id])=>id===o.assignmentId))choices.unshift([o.assignmentId,'Unavailable here · choose assignment']);
  const fields=['<label>Assignment<select data-creature-picker '+field('assignmentId')+'>'+creatureOptions(data,'assignment',choices,o.assignmentId)+'</select></label>'];
  if(mortimer){
   fields.push('<label>Modifier<select '+field('modifier')+'>'+options(modifierChoices,o.modifier)+'</select></label>');
   if(o.modifier==='points')fields.push('<label>Point value<input type="number" min="0" max="10000" '+field('points')+' value="'+o.points+'"></label>');
   if(o.modifier==='quantity')fields.push('<label>Quantity adjustment<input type="number" min="-1000" max="1000" '+field('quantity')+' value="'+o.quantity+'"></label>');
  }
  if((c.masterId==='konar'||!o.target)&&p().goal.targets.some(t=>t.assignmentId===o.assignmentId))
   fields.push('<label class="check"><input type="checkbox" '+field('target')+(o.target?' checked':'')+'>Compatible target location</label>');
  return '<div class="card formgrid">'+fields.join('')+'<button data-action="remove-offer-'+i+'">Remove option</button></div>';
 });
 return '<h3>Actual pending offer</h3><p>Enter the options you received from this master.</p>'+cards.join('')+'<button data-action="add-offer" '+(values.length>=3?'disabled':'')+'>Add actual offer option</button>';
}
function successChart(result:Simulation):string{
  const max=result.curve.at(-1)?.hours||1;
  const points=result.curve.map(p=>`${50+p.hours/max*600},${230-p.chance*200}`).join(' ');
  return `<svg class="chart" role="img" aria-label="Cumulative chance of reaching the hunt goal over time" viewBox="0 0 700 280"><path d="M50 20V230H660" fill="none" stroke="var(--line)"/><text x="10" y="32">100%</text><text x="22" y="233">0%</text><text x="45" y="260">0 h</text><text x="590" y="260">${max.toFixed(1)} h</text><polyline points="${points}" fill="none" stroke="var(--gold)" stroke-width="3"/></svg>`;
}
function renderStrategyResults():string{
  if(!state.strategyResults.length)return '';
  return `<section class="card"><h2>Whole-strategy comparison</h2><p class="small muted">Each strategy starts with the same profile, balances, streaks and goal. Each uses its own suggested block list; setup costs are included only when enabled. Workload totals are averages per hunt, including unfinished trials; skipped tasks include paid skips and resets.</p><div class="tablewrap"><table><thead><tr><th>Strategy</th><th>Median</th><th>90th percentile</th><th>Session success</th><th>Mean spent</th><th>Mean assigned kills</th><th>Tasks completed</th><th>Tasks skipped</th></tr></thead><tbody>${state.strategyResults.map(r=>`<tr><td>${esc(({none:'Complete every task',funded:'Spend available points',sustainable:'Sustainable skips','boost-turael':'Turael milestone boosting','boost-mazchna':'Mazchna milestone boosting','reset-turael':'Turael resets'} as Record<string,string>)[r.strategy]||r.strategy)}${r.error?`<small>${esc(r.error)}</small>`:''}</td><td>${r.result?time(r.result.medianHours):'Unavailable'}</td><td>${r.result?time(r.result.p90Hours):'—'}</td><td>${r.result?pct(r.result.sessionChance):'—'}</td><td>${r.result?num(r.result.meanSpent):'—'}</td><td>${r.result?num(r.result.meanWorkload.assignedKills,1):'—'}</td><td>${r.result?num(r.result.meanWorkload.tasksCompleted,1):'—'}</td><td>${r.result?num(r.result.meanWorkload.tasksSkipped,1):'—'}</td></tr>`).join('')}</tbody></table></div></section>`;
}
function renderAccount():string{
  const query=state.accessSearch.toLowerCase();
  const special=renderSpecialAccess(data,p(),accessKeys(),query,state.display.showCompletedAccess);
  const quests=visibleQuestNames(p(),relevantQuests(data),state.display.showCompletedAccess);
  const questField=(key:string)=>`<label${questState(p(),key)===null?' class="unknown-field"':''}>${esc(key)}<select aria-label="Quest state for ${esc(key)}" data-fact="quests" data-key="${esc(key)}">${options([['','Auto: '+questLabel(p().questImport?.states[key]??null)],['0','Not started'],['1','In progress'],['2','Completed']],p().quests[key]??'')}</select><small class="muted">${p().quests[key]!=null?'Manual override':p().questImport?.states[key]!==undefined?'Imported quest state':'Not supplied'}</small></label>`;
  return `<h1>Account & access</h1>
  ${sectionNav('Account & access',[['levels','Levels & diaries'],['areas','Areas'],['quests','Quests'],['unlocks','Unlocks'],['extensions','Extensions'],['import','Import & setup']])}
  ${panel('levels',`<section class="card"><h2>${esc(p().name)}</h2><div class="formgrid">${['slayer','combat','attack','strength','defence','hitpoints','ranged','magic','prayer','agility','firemaking','hunter','sailing','mining','woodcutting','crafting','thieving','fishing','farming'].map(k=>input('levels.'+k,k[0].toUpperCase()+k.slice(1),p().levels[k],k==='combat'?3:1,k==='combat'?126:99)).join('')}${renderQuestPoints(p(),true)}${input('blockLimit','Optional hypothetical block-slot override',p().blockLimit,0,7)}${input('mortimerTasks','Completed Mortimer tasks',p().mortimerTasks,0,1e9)}</div>${bool('assumeUnknown','Assume unknown requirements satisfied for this scenario',p().assumeUnknown)}<details><summary>Block slots by master</summary><p> ${data.masters.map(m=>`${m.name}: ${blockSlots(m,p()).slots}`).join(' · ')}</p></details><h3>Achievement diaries</h3><div class="formgrid">${renderDiaryCards(p(),state.display.showCompletedAccess)}</div></section>`)}
  ${panel('areas',`${renderAreaAccess(p(),p().restrictBasicAccess?locationPoolKeys(data,p()):accessKeys(),query,state.display.showCompletedAccess,false,false,renderAccountFilter(state.accessSearch,'access-search'))}${special?`<section class="card"><h2 class="group-title">Manual creature restrictions</h2><div class="formgrid">${special}</div></section>`:''}`)}
  ${panel('quests',`<section class="card"><h2>Quest stages</h2>${renderAccountFilter(state.accessSearch,'quest-access-search')}<div class="formgrid">${quests.filter(q=>q.toLowerCase().includes(query)).map(questField).join('')||'<p>No matching quests. Check your filter or show completed checks in Settings.</p>'}</div></section>`)}
  ${panel('unlocks',`<section class="card"><h2>Purchased task unlocks</h2>${renderAccountFilter(state.accessSearch,'unlock-access-search')}${rewardCards(data,p(),query)}</section>${renderElementalUnlocks(p(),state.display.showCompletedAccess,query)}`)}
  ${panel('extensions',`<section class="card">${renderExtensionRewards(data,p(),query,renderAccountFilter(state.accessSearch,'extension-access-search'))}</section>`)}
  ${panel('import',`<section class="card"><h2>Character setup</h2><p>Import levels, gear, quests and supported diaries together, or fill the remaining facts.</p><button data-action="resume-setup">Open Character Setup Wizard</button></section>${renderQuestImport(p(),state.questPreview,state.preserveQuestOverrides,state.questDraft)}<section class="card"><div class="inline-form"><label>Optional public hiscores lookup<input id="rsn" type="text" maxlength="12" placeholder="RuneScape name"></label><button data-action="hiscores">Import levels</button></div><p class="small muted">Only public levels are imported. Quests, diaries and purchases remain as you entered them. If the browser blocks lookup, use the Windows app or enter levels in Levels & diaries.</p></section>`)}`;
}
function accessKeys():string[]{
  return knownAccessKeys(data);
}
function taskEditorPlan(id:string):Plan|XpPlan|undefined{
  return (p().huntMode==='xp'?state.xpPlans:state.plans)?.find(plan=>plan.master.id===id);
}
function resetTaskView():void{state.taskSearch='';state.taskPage=0;state.taskFilter='';}
function renderTasks():string{
  const m=data.masters.find(m=>m.id===state.taskMaster)!,plan=taskEditorPlan(m.id);
  // XP plans can split one blockable assignment into several location rows.
  const matches=plan?.rows.filter(r=>(r.name+' '+r.variant.name+' '+r.reason).toLowerCase().includes(state.taskSearch.toLowerCase()))||[];
  const actual=p().blocks[m.group]||[],proposed=p().proposed[m.group]||plan?.blocks||[];
  const filtered=matches.filter((row,i)=>matches.findIndex(r=>r.id===row.id)===i).filter(row=>{
    switch(state.taskFilter){
      case 'eligible':return !row.reason;
      case 'actual':return actual.includes(row.id);
      case 'proposed':return proposed.includes(row.id);
      case 'changed':return actual.includes(row.id)!==proposed.includes(row.id);
      case 'preference':return !!p().preferences[row.id];
      default:return true;
    }
  });
  const size=12,total=filtered.length,pages=Math.ceil(total/size),page=Math.max(0,Math.min(state.taskPage,pages-1));
  const rows=filtered.slice(page*size,(page+1)*size);
  const pager=pages>1?`<div class="tools task-pages"><button data-task-page="${page-1}" ${page?'':'disabled'}>Previous</button>Page ${page+1} of ${pages}<button data-task-page="${page+1}" ${page+1<pages?'':'disabled'}>Next</button></div>`:'';
  return head('YOUR IN-GAME LISTS','Tasks & blocks','Record your in-game blocks and compare them with the proposed list.')+`<div class="card"><div class="formgrid"><label>Master<select id="task-master">${options(data.masters.map(m=>[m.id,m.name]),m.id)}</select></label><label>Find a task<input id="task-search" type="search" value="${esc(state.taskSearch)}" placeholder="Task, variant or reason"></label><label>Show<select id="task-filter">${options([['','All tasks'],['eligible','Eligible'],['actual','Actual blocks'],['proposed','Proposed blocks'],['changed','Block changes'],['preference','Custom preferences']],state.taskFilter)}</select></label></div><p class="small muted">Block group: ${esc(m.group)} · ${blockSlots(m,p()).slots} slots · ${m.blockCost} points per new block. Turael/Aya and Spria share the beginner list.</p>${renderBlockUsage(data,p(),m,plan,state.planStop)}${plan?.reason&&!plan.rows.length?'<p class="notice">'+esc(plan.reason)+'</p>':''}
  ${stoppedPlanNotice()}<div id="task-results" tabindex="-1" class="section-toolbar">${plan?`<strong>${total} matching task${total===1?'':'s'}</strong>`:''}${pager}<button data-action="clear-group-proposal">Use automatic proposal for this group</button></div>
  ${total?`<div class="tablewrap task-list"><table><thead><tr><th>Assignment / method</th><th>Eligible weight</th><th>Actual block</th><th>Proposed block</th><th>Preference</th><th>Minutes</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${assignmentName(data,r.id,r.name)}<small>${creatureName(r.variant.id,r.variant.name)}${r.reason?' · '+esc(r.reason):''}${r.methodReason&&r.methodReason!==r.reason?' · '+esc(r.methodReason):''}</small></td><td data-label="Eligible weight">${r.reason?'—':r.weight}</td><td data-label="Actual block"><input aria-label="Actual block ${esc(r.name)}" type="checkbox" data-block="actual" data-master-id="${m.id}" data-assignment="${esc(r.id)}" ${(p().blocks[m.group]||[]).includes(r.id)?'checked':''}></td><td data-label="Proposed block"><input aria-label="Proposed block ${esc(r.name)}" type="checkbox" data-block="proposed" data-master-id="${m.id}" data-assignment="${esc(r.id)}" ${(p().proposed[m.group]||plan?.blocks||[]).includes(r.id)?'checked':''}></td><td data-label="Preference"><select aria-label="Preference for ${esc(r.name)}" data-preference="${esc(r.id)}">${options([['','Automatic'],['keep','Always keep'],['skip','Prefer skipping'],['protect','Protect from blocks/skips'],['avoid','Avoid (skip; keep in pool)']],p().preferences[r.id]||'')}</select></td><td data-label="Minutes">${r.minutes.toFixed(1)}</td></tr>`).join('')}</tbody></table></div>${pager}`:plan?'<p>No matching tasks. Try another filter or master.</p>':state.planStop?'':'<p role="status">Waiting for a master plan…</p>'}</div>`;
}
let methodVariant='';
function methodKey(aid:string,vid:string):string{return aid+'::'+vid;}
function editedMethod():{key:string;method:Method;aid:string;vid:string}{
  const aid=state.methodAssignment,a=data.assignments.find(a=>a.id===aid)!;
  const vid=a.variantIds.includes(methodVariant)?methodVariant:(p().methods[aid]?.variantId||a.variantIds[0]);
  const key=methodKey(aid,vid),method=configuredMethod(data,p(),aid,vid);return {key,method,aid,vid};
}
function renderMethods():string{
  const {key,method:m,aid,vid}=editedMethod(),v=data.variants.find(v=>v.id===vid)!,a=data.assignments.find(a=>a.id===aid)!;
  const mf=(field:string,label:string,value:unknown,min=0,max=1e6,step='any')=>`<label>${esc(label)}<input type="number" data-method="${esc(key)}" data-method-field="${field}" min="${min}" max="${max}" step="${step}" value="${value??''}"></label>`;
  const ms=(field:string,label:string,values:[string,string][],value:unknown)=>`<label>${esc(label)}<select data-method="${esc(key)}" data-method-field="${field}">${options(values,value)}</select></label>`;
  return head('MONSTER-SPECIFIC ESTIMATES','Combat methods','Set timing for one assignment and variant. Measured rates take priority over calculated DPS.')+`<section class="card"><div class="formgrid"><label>Assignment<select data-creature-picker id="method-assignment">${creatureOptions(data,'assignment',data.assignments.map(a=>[a.id,a.name]),aid)}</select></label><label>Monster variant<select data-creature-picker id="method-variant">${creatureOptions(data,'variant',a.variantIds.map(id=>[id,data.variants.find(v=>v.id===id)!.name]),vid)}</select></label></div><h2 class="group-title">${creatureName(v.id,v.name)}</h2>${renderTimingSuggestion(p(),aid,vid)}
  ${creatureForm(p(),vid,aid)}${renderMethodCombat(v,m,aid)}${bossControls(m,key)}${cannonPanel(p(),v,m,key)}<div class="formgrid"><label>Preferred owned-gear style<select data-method="${esc(key)}" data-method-field="combatStyle">${options([['auto','Fastest available'],['melee','Melee'],['ranged','Ranged'],['magic','Magic']],m.combatStyle||'auto')}</select></label><label>Armour fallback priority<select data-method="${esc(key)}" data-method-field="combatDefence">${options([['','Recommended protection plan'],['tank','Defence first'],['prayer','Prayer bonus first']],m.combatDefence||'')}</select></label><label>Stacked targets (1–9)<input type="number" min="1" max="9" placeholder="Automatic" data-method="${esc(key)}" data-method-field="stackSize" value="${m.stackSize??''}"></label></div><div class="formgrid"><label class="check"><input type="checkbox" data-method="${esc(key)}" data-method-field="manualCombat" ${m.manualCombat?'checked':''}>Override calculated DPS</label>${ms('timing','Timing source',[['dps','HP / effective DPS + delay'],['kills-hour','Measured kills per hour'],['task-minutes','Measured combat minutes per whole task']],m.timing)}${mf('rate',measuredRateLabel(m.timing),m.rate,0)}${mf('dps',(p().combat?.enabled||m.useSelectedGear)&&m.timing==='dps'&&!m.manualCombat?'Manual fallback DPS':'Effective DPS',m.dps,.1,10000)}${mf('delay','Between-kill delay (seconds)',m.delay,0)}${mf('travel','Travel / banking per task (minutes)',m.travel,0)}${ms('bracelet','Bracelet',[['none','None'],['slaughter','Slaughter'],['expeditious','Expeditious']],m.bracelet)}</div><label class="check"><input type="checkbox" data-method="${esc(key)}" data-method-field="extended" ${m.extended?'checked':''}>Use this assignment’s extended quantity</label>
  <details ${m.location||m.locationChance!=null?'open':''}><summary>Konar location overrides</summary><div class="formgrid">${mf('locationChance','Optional Konar-compatible location chance (0–1)',m.locationChance,0,1)}<label>Specific compatible Konar location (optional)<input type="text" data-method="${esc(key)}" data-method-field="location" value="${esc(m.location)}" placeholder="Exact location name"></label></div><p class="small muted">Konar’s location roll is separate from task weight. Unknown compatibility is a conditional assumption. A custom probability is labelled as an estimate.</p></details>
  <details ${Object.keys(p().methodPresets).length?'open':''}><summary>Save or load a preset</summary><div class="inline-form"><label>Preset name<input id="preset-name" type="text" maxlength="100" placeholder="e.g. Ranged Basilisk Knights"></label><button data-action="save-preset">Save method preset</button></div><div class="tools">${Object.keys(p().methodPresets).map(name=>`<button data-load-preset="${esc(name)}">${esc(name)}</button>`).join('')}</div></details>
  <details><summary>Requirements and source</summary><p>${GUIDE.records[vid]?.forms.find(f=>f.id===p().creatureForms?.[vid])?.hitpoints??v.hp} HP · ${esc(v.status)} · <a href="${esc(v.source.url)}" target="_blank" rel="noopener">Wiki source</a></p>${v.masterLocations?`<p class="small muted">${Object.entries(v.masterLocations).map(([id,locations])=>esc(data.masters.find(master=>master.id===id)?.name||id)+': '+locations.map(esc).join(' or ')).join(' · ')}</p>`:''}<p class="small muted">Eligibility: ${v.requirements.map(r=>`${r.label} ${r.min}`).join(' · ')||'Assignment rules apply'}. DPS multipliers and time estimates are planning inputs.</p></details></section>`;
}
function renderCompare():string{
  const base=state.profiles.find(p=>p.id===state.comparisonId);
  const xp=p().huntMode==='xp',otherMode=base&&xp!==(base.huntMode==='xp');
  const saved=state.profiles.length>1;
  const results=xp?state.xpComparison.length:state.comparison.length;
  return `<h1>Compare characters</h1>
  <section class="card"><h2>${esc(p().name)} · ${xp?'Slayer XP / h':'Time to target offer'}</h2>
  <p>${saved?'Compare each character’s own gear, blocks and methods.':'Save a copy of your current setup, then change its gear or blocks to compare the results.'}</p>
  <div class="inline-form">${saved?`<label>Compare with<select id="compare-profile">${options([['','Choose a saved character'],...state.profiles.filter(q=>q.id!==p().id).map(q=>[q.id,q.name] as [string,string])],state.comparisonId)}</select></label><button data-action="compare-profiles" ${!base||otherMode||state.busy.compare?'disabled':''}>Compare</button>`:''}
  <button data-action="snapshot-profile">Save current setup as a baseline</button></div>
  ${otherMode?'<p class="notice">Choose two characters in the same hunt mode. You can change mode in the Hunt planner.</p>':''}
  ${state.busy.compare?'<p role="status">Comparing master plans…</p>':''}</section>
  ${results&&base&&!otherMode?`<div class="tablewrap"><table><thead><tr><th>Master</th><th>${esc(p().name)}</th><th>${esc(base.name)}</th><th>${xp?'XP / h':'Offer time'} difference</th></tr></thead>
  <tbody>${data.masters.map(m=>{
    if(xp){
      const a=state.xpPlans?.find(r=>r.master.id===m.id)?.slayerXpPerHour,b=state.xpComparison.find(r=>r.master.id===m.id)?.slayerXpPerHour;
      const format=(v?:number|null)=>v==null?'—':Math.round(v).toLocaleString('en-GB');
      return `<tr><td>${esc(m.name)}</td><td>${format(a)}</td><td>${format(b)}</td><td>${a!=null&&b!=null?format(Math.round(a)-Math.round(b)):'—'}</td></tr>`;
    }
    const a=state.plans.find(r=>r.master.id===m.id),b=state.comparison.find(r=>r.master.id===m.id);return `<tr><td>${esc(m.name)}</td><td>${time(a?.hours??null)}<small>${pct(a?.chance??null)}</small></td><td>${time(b?.hours??null)}<small>${pct(b?.chance??null)}</small></td><td>${a?.hours!==null&&a?.hours!==undefined&&b?.hours!==null&&b?.hours!==undefined?((a.hours-b.hours)*60).toFixed(1)+' min':'—'}</td></tr>`;}).join('')}</tbody></table></div>
  <p class="small muted">Difference is ${esc(p().name)} minus ${esc(base.name)}. ${xp?'Higher XP per hour is better.':'Lower offer times are better. Percentages show the chance per roll.'}</p>
  ${xp?'':`<p class="notice">${JSON.stringify(p().goal)!==JSON.stringify(base?.goal)?'These characters use different stopping events. Their times are not equivalent rankings.':'Comparison uses long-run offer estimates. Simulate each character for full funded or drop goals.'}</p>`}`:''}`;
}
function renderData():string{
  const count=data.masters.reduce((s,m)=>s+m.tasks.length,0);
  return `<h1>Data & sources</h1>
  <section class="card" id="data-assumptions"><h2>How to read these estimates</h2>
  <p>Offer estimates depend on the unlocks and locations you confirm. Automatic DPS covers bosses and switches but excludes extra phase downtime. A measured rate or manual DPS in Combat methods takes priority.</p>
  <p>Loot estimates use partial drop tables and a price snapshot. Net profit depends on the supply costs you enter.</p>
  <div class="metrics"><div class="metric"><small>Master entries</small><strong>${count}</strong></div><div class="metric"><small>Assignments</small><strong>${data.assignments.length}</strong></div><div class="metric"><small>Variants</small><strong>${data.variants.length}</strong></div></div><p>Data version ${esc(data.version)} · Captured ${esc(data.captured)}</p><p class="small muted">${esc(data.attribution)}</p>
  <details><summary>Known data limitations</summary><ul>${data.audit.map(a=>`<li>${esc(a.master+' / '+a.assignment+': '+a.issue)}</li>`).join('')||'<li>All current master rows were extracted from captured source tables.</li>'}<li>Generic timing multipliers originate in the workbook; HP-only verification does not establish a complete combat DPS model.</li><li>Alternative mappings come from master tables; unreviewed access and repeatable methods require explicit confirmation. Only listed monster variants are selectable. Other alternatives require a data update.</li><li>Mortimer has one guaranteed modifier per offered task, uniform unlocked types and equally likely five-step values under the confirmed planning rules. The dedicated range table identifies its sources.</li><li>Konar location access and target compatibility must be confirmed or supplied as a custom probability.</li><li>Historical workbook fixtures remain tests of the old import, not current game correctness.</li></ul></details></section>
  <details class="card" id="data-character"><summary>Character notes and backups</summary><ul>${characterNotes(p()).map(n=>`<li>${esc(n)}</li>`).join('')}</ul><div class="tools"><button data-action="export-profile">Export all characters</button><button data-action="export-v1-backup">Export original v1 backup</button></div></details>
  <details class="card"><summary>Mortimer modifiers</summary>${renderMortimerRules(p())}</details>
  <details class="card" id="data-revisions"><summary>Captured source revisions</summary><div class="data-list"><table><thead><tr><th>Page</th><th>Revision</th></tr></thead><tbody>${data.sources.filter(s=>s.revision).map(s=>`<tr><td><a href="${esc(s.url)}?oldid=${s.revision}" target="_blank" rel="noopener">${esc(s.title)}</a></td><td>${s.revision}</td></tr>`).join('')}</tbody></table></div></details>`;
}
function download(name:string,text:string,mime='application/json'):void{
  const url=URL.createObjectURL(new Blob([text],{type:mime})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
/** These edits affect only a forecast. Keep its editor and master results
 * available while the player fills the newly applicable fields. */
function updateForecast(mutate:(profile:Profile)=>void,key=''):boolean{
 return update(mutate,key,true);
}
function update(mutate:(profile:Profile)=>void,key='',forecastOnly=false):boolean{
 try{
  const copy=clone(p());mutate(copy);
  const valid=validateProfile(data,copy);
  state.profiles[state.profiles.findIndex(p=>p.id===state.activeId)]=valid;
  state.message='';
  const editKey=key?state.activeId+':'+key:'';
  if(forecastOnly||state.route==='setup'){
   state.history.record({profiles:state.profiles,activeId:state.activeId},editKey);
   state.persist();
   if(forecastOnly){
    state.cancel('sim');state.cancel('strategies');state.simulation=null;
    // A full-hunt search temporarily replaces an analytical row. Trial edits
    // invalidate that winner too, without discarding ordinary master plans.
    if(key.startsWith('simulation.')&&!state.busy.plans&&!state.busy['gear-selection']){
      state.plans=state.plans.map(plan=>state.planRefresh.completed.get(plan.master.id)??plan);
    }
    state.simulations.clear();state.strategyResults=[];
    renderContent();renderStatus();
   }else renderShell();
  }else state.changed(true,editKey);
  return true;
 }catch(error){reportActionError(error);return false;}
}
async function requestName(title:string,value:string):Promise<string|null>{
  const dialog=document.createElement('dialog');dialog.innerHTML=`<form method="dialog"><h2>${esc(title)}</h2><label>Name<input id="dialog-name" maxlength="100" required value="${esc(value)}"></label><div class="tools" style="margin-top:20px"><button value="save">Save</button><button value="cancel" formnovalidate>Cancel</button></div></form>`;
  document.body.append(dialog);dialog.showModal();const field=dialog.querySelector('input')!;field.focus();field.select();
  return new Promise(resolve=>dialog.addEventListener('close',()=>{const name=dialog.returnValue==='save'?field.value.trim():null;dialog.remove();resolve(name||null);},{once:true}));
}
function addProfile(profile:Profile):void{
  if(customProfileCount(state.profiles)>=MAX_CUSTOM_PROFILES)throw Error('Maximum of 50 custom characters. Export characters before creating more.');
  state.profiles.push(validateProfile(data,profile));resetImportReviews();state.activeId=profile.id;state.changed();
}
async function deleteActiveCharacter():Promise<void>{
  const target=p();
  if(target.id===MAXED_PROFILE_ID)throw Error('The built-in Maxed character cannot be deleted.');
  if(state.route==='tutorial')throw Error('Leave the practice tutorial before deleting a character.');
  if(state.saveError)throw Error('Saved characters cannot be safely updated. Export a backup and resolve the storage error first.');
  if(!await requestCharacterDeletion(target))return;
  if(state.activeId!==target.id)throw Error('The active character changed. Select the intended character and try again.');
  const next=persistCharacterRemoval({profiles:state.profiles,activeId:state.activeId},target.id,localStorage);
  trips.forget('guide:'+target.id);trips.forget('tutorial:'+target.id);
  state.cancel();await calculationCache.removeCharacter(target.id);
  state.history.record({profiles:state.profiles,activeId:state.activeId});
  resetImportReviews();state.exportSearched.delete(target.id);
  state.bankView={query:'',previews:[],levels:null,account:null,kind:'auto',group:false};
  state.profiles=next.profiles;state.activeId=next.activeId;state.selected='';state.comparisonId='';
  if(state.route==='setup')state.route='account';
  state.message='Deleted '+target.name+'. Use Undo to restore the character during this session.';displayedMessage='';state.changed();
}
async function action(name:string,origin?:ActionOrigin):Promise<void>{
  if(await onboardingAction(name))return;
  if(name==='retry-method-combat'){methodPreview.retry();renderContent();return;}
  if(name==='cancel-method-combat'){methodPreview.cancel();renderContent();return;}
  if(name==='use-calculated-method'){const {key,method}=editedMethod();update(q=>{q.combat={...(q.combat??defaultCombat()),enabled:true};q.methods[key]={...method,timing:'dps',manualCombat:false};});return;}
  const selected=state.plans.find(r=>r.master.id===state.selected);
  if(selected&&['simulate','search-hunt','simulate-strategies'].includes(name)&&p().points===null)throw Error('Enter current points before simulating legal funded actions.');
  if(name==='review-location-pool'){state.route='account';state.accessSearch='';renderShell();focusCorrection($('area-access'));return;}
  if(name==='mortimer-rules'){state.route='data';renderShell();scrollSection('mortimer-modifiers');return;}
  if(name==='add-offer')updateForecast(q=>(q.current.options||=[]).push({assignmentId:q.current.assignmentId||q.goal.targets[0].assignmentId,modifier:'none',points:0,quantity:0,target:true}));
  if(name.startsWith('remove-offer-'))updateForecast(q=>q.current.options?.splice(Number(name.split('-').at(-1)),1));
  if(name==='choose-quests')($('quest-file-import')as HTMLInputElement).click();
  if(name==='preview-quests'){
    resetQuestReview(($('quest-json')as HTMLTextAreaElement).value);
    try{state.questPreview=parseQuestImport(data,state.questDraft);state.preserveQuestOverrides=true;}finally{renderContent();}
  }
  if(name==='apply-quests'&&state.questPreview){
    const draft=($('quest-json')as HTMLTextAreaElement).value;
    if(draft!==state.questDraft){resetQuestReview(draft);renderContent();throw Error('Review the edited quest text before applying it.');}
    const valid=applyQuestImport(data,p(),state.questPreview,state.preserveQuestOverrides,new Date().toISOString());
    state.profiles[state.profiles.findIndex(q=>q.id===state.activeId)]=valid;state.importedProfile=valid;resetQuestReview();state.message='Quest import applied. Area access has been recalculated; manual area overrides were preserved.';state.changed();
  }
  if(name==='cancel-quests'){resetQuestReview(state.questDraft);renderContent();}
  if(name==='quest-points-auto')update(q=>q.questPoints=null);
  if(name==='clear-imported-quests')update(q=>delete q.questImport);
  if(name==='dismiss'){state.message='';renderMessage();}
  if((name==='recalculate'||name==='resume-xp')&&state.planStop){state.message='';renderMessage();}
  if(name==='recalculate'){
    if(state.route==='guide'||state.route==='methods')methodPreview.retry();
    state.changed(false);return;
  }
  if(name==='conditional-preview'){const setup=state.route==='setup';state.selected=state.setupMaster;if(update(q=>q.assumeUnknown=true)&&setup){state.route='plan';state.changed(false);}return;}
  if(name==='resume-xp'&&p().huntMode==='xp'&&!state.busy.plans){
    state.run('plans','xp-plans',p());renderContent();renderStatus();return;
  }
  if(name==='cancel'){
    methodPreview.cancel();state.stopCalculations();
    if(['plan','tasks','compare','variants','methods','guide'].includes(state.route))renderContent();
    state.message='Calculations cancelled. Current saved character is unchanged.';renderMessage();renderStatus();return;
  }
  if(name==='delete-profile'){await deleteActiveCharacter();return;}
  if(name==='new-profile'){await createCharacter();return;}
  if(name==='duplicate-profile'||name==='snapshot-profile'){
    const name=await requestName('Duplicate character',p().name+' copy');if(name){const copy=clone(p());copy.id=newProfile(data).id;copy.name=name;addProfile(copy);}
  }
  if(name==='rename-profile'){const name=await requestName('Rename character',p().name);if(name)update(q=>q.name=name);}
  if(name==='export-profile')download('slayer-characters-v2.json',exportProfiles(state.profiles,state.activeId));
  if(name==='import-profile')($('file-import')as HTMLInputElement).click();
  if(name==='export-v1-backup'){
    const text=localStorage.getItem(STORAGE+'-v1-backup')||localStorage.getItem('slayer-target-planner-v1');
    if(!text)throw Error('No original v1 settings were found in this browser.');download('slayer-original-v1-backup.json',text);
  }
  if(name==='add-target')update(q=>{
    const a=data.assignments.find(a=>!q.goal.targets.some(t=>t.assignmentId===a.id));if(a)q.goal.targets.push({assignmentId:a.id,variantId:a.variantIds[0],priority:1});
  });
  if(name==='diagnostic-export'){download('calculation-diagnostics.json',JSON.stringify(diagnostics(),null,2));return;}
  if(name==='diagnostic-clear'||name==='diagnostic-one'){
    const profile=p(),vid=name==='diagnostic-one'?($('diagnostic-creature') as HTMLSelectElement).value:undefined;
    const identity=combatCacheIdentity(profile);
    state.cancel();methodPreview.clear();gearInspector.invalidate();
    state.combatCache.invalidate(identity,vid);
    await calculationCache.removeCharacter(profile.id,vid);
    if(p()!==profile)return;
    state.lastReason=vid?'Manual creature refresh':'Manual cache clear';
    state.gearResults=undefined;state.gearKey='';state.combatCompleteIdentity='';
    state.changed(false);
    if(vid){
      const record=GUIDE.records[vid];
      if(record)state.run('diagnostic','gear',profile,undefined,{...guideState,variantId:vid,formId:profile.creatureForms?.[vid]||record.defaultForm,location:'',stackSize:undefined,onTask:true,approach:'auto'});
    }
    return;
  }
  if(name==='simulate'){if(!selected)throw Error('Select a master first.');state.simulation=null;state.run('sim','simulation',p(),selected.master.id,undefined,origin);renderContent();renderStatus();}
  if(name==='search-hunt'){if(!selected)throw Error('Select a master first.');state.run('sim','hunt',p(),selected.master.id,undefined,origin);renderStatus();}
  if(name==='simulate-strategies'){if(!selected)throw Error('Select a master first.');state.strategyResults=[];state.run('strategies','strategies',p(),selected.master.id,undefined,origin);renderStatus();}
  if(name==='export-simulation')download('slayer-hunt-simulation.json',JSON.stringify({dataVersion:data.version,mortimerRulesVersion:MORTIMER_VERSION,variantRulesVersion:VARIANT_VERSION,profile:clone(p()),masterId:state.selected,result:state.simulation},null,2));
  if(name==='use-proposal'&&selected)update(q=>q.proposed[selected.master.group]=[...selected.blocks]);
  if(name==='clear-proposal'&&selected)update(q=>delete q.proposed[selected.master.group]);
  if(name==='apply-proposal'&&selected)await reviewBlocks(huntContext());
  if(name==='clear-group-proposal'){const m=data.masters.find(m=>m.id===state.taskMaster)!;update(q=>delete q.proposed[m.group]);}
  if(name==='save-preset'){
    const {method}=editedMethod(),name=($('preset-name')as HTMLInputElement).value.trim();if(!name)throw Error('Enter a preset name.');update(q=>q.methodPresets[name]=clone(method));
  }
  if(name==='compare-profiles'){const base=state.profiles.find(p=>p.id===state.comparisonId);if(base){state.run('compare','plans',base);renderContent();renderStatus();}}
  if(name==='export-results'){
    const cell=(v:unknown)=>'"'+String(v??'').replace(/^[=+@-]/,s=>typeof v==='string'?"'"+s:s).replace(/"/g,'""')+'"';
    const rows=[['Data version','Profile','Master','Offer chance','Average offer hours','Target creatures killed per hour','Target rate basis','Extension comparisons','New block cost','Conditional facts','Search status'],...state.plans.map(r=>[data.version,p().name,r.master.name,r.chance,r.hours,r.targetKillsPerHour,targetRateDescription(r,p()),JSON.stringify(r.extensions||[]),r.setupCost,r.unknown.join('; '),r.quality])];
    download('slayer-comparison.csv','\uFEFF'+rows.map(r=>r.map(cell).join(',')).join('\r\n'),'text/csv;charset=utf-8');
  }
  if(name==='hiscores')await lookupHiscores();
}
async function lookupHiscores():Promise<void>{
  const name=($('rsn')as HTMLInputElement).value.trim();if(!/^[A-Za-z0-9 _-]{1,12}$/.test(name))throw Error('Enter a valid 1–12 character RuneScape name.');
  state.message='Looking up public levels…';renderMessage();
  let text:string;
  if(window.slayerDesktop)text=await window.slayerDesktop.hiscores(name);
  else {const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);try{const response=await fetch('https://secure.runescape.com/m=hiscore_oldschool/index_lite.json?player='+encodeURIComponent(name),{signal:controller.signal,credentials:'omit'});if(!response.ok)throw Error('Player not found or service unavailable.');text=await response.text();}catch{throw Error('Public hiscores could not be reached from this browser. Use the Windows app or enter your levels manually. Existing settings are unchanged.');}finally{clearTimeout(timer);}}
  if(text.length>100000)throw Error('Unexpected hiscores response size.');const payload=JSON.parse(text);
  if(!Array.isArray(payload.skills))throw Error('Unexpected hiscores response.');
  const imported:Record<string,number>={};for(const s of payload.skills){if(typeof s.name==='string'&&['attack','strength','defence','hitpoints','ranged','prayer','magic','agility','slayer','sailing','mining','woodcutting','crafting','thieving','fishing','farming'].includes(s.name.toLowerCase())&&Number.isInteger(s.level)&&s.level>=1&&s.level<=99)imported[s.name.toLowerCase()]=s.level;}
  if(!Object.keys(imported).length)throw Error('No valid levels were returned.');
  if(['attack','strength','defence','hitpoints','prayer','ranged','magic'].every(k=>imported[k]))imported.combat=Math.floor(.25*(imported.defence+imported.hitpoints+Math.floor(imported.prayer/2))+.325*Math.max(imported.attack+imported.strength,Math.floor(imported.ranged*1.5),Math.floor(imported.magic*1.5)));
  update(q=>Object.assign(q.levels,imported));state.message='Public levels imported. Quest stages, diaries and unlocks were preserved.';renderMessage();
}
function setSetting(q:Profile,path:string,value:unknown):void{
  if(path==='applySetup')delete q.useRecordedBlocks;
  if(path==='huntMode'){state.huntPanel='comparison';q.huntMode=value as 'target'|'xp';if(value==='xp'&&!['none','sustainable','funded'].includes(q.strategy))q.strategy='sustainable';return;}
  if(path.startsWith('levels.')){setCharacterLevel(q,path.slice(7),value as number|null);return;}
  if(path==='previousMasterId'){
    if(value)q.previousMasterId=String(value);else delete q.previousMasterId;
    if(!taskChoices(String(value)).some(([id])=>id===q.previousTask))q.previousTask='';
    delete q.previousTargetCompatible;return;
  }
  if(path==='previousTask')delete q.previousTargetCompatible;
  if(path==='current.assignmentId')delete q.current.targetCompatible;
  if(path==='current.masterId'&&value!==q.current.masterId){
    delete q.current.targetCompatible;
    delete q.current.modifier;delete q.current.modifierPoints;
    for(const option of q.current.options||[]){
      option.modifier='none';option.points=0;option.quantity=0;option.target=true;
    }
  }
  if(path==='previousTargetCompatible'){if(value==='')delete q.previousTargetCompatible;else q.previousTargetCompatible=value==='yes';return;}
  if(path==='current.targetCompatible'){if(value==='')delete q.current.targetCompatible;else q.current.targetCompatible=value==='yes';return;}
  if(path.startsWith('combat.'))q.combat??=defaultCombat();
  if(path==='combat.wildernessBudget'&&!value){delete q.combat!.wildernessBudget;return;}
  if(path.startsWith('combat.ammunitionMinimums.'))q.combat!.ammunitionMinimums??={};
  const parts=path.split('.');let object:any=q;for(const part of parts.slice(0,-1))object=object[part];object[parts.at(-1)!]=value;
  if(path==='current.masterId'||path==='current.kind'&&value!=='new'){const master=data.masters.find(m=>m.id===q.current.masterId)||data.masters.find(m=>m.id===state.selected)||data.masters[0];q.current.masterId=master.id;if(!master.tasks.some(t=>t.id===q.current.assignmentId))q.current.assignmentId=master.tasks[0].id;}
}

function scrollSection(id:string):void{
  const target=document.getElementById(id);if(!target)return;
  revealSection(target);
  for(let item:HTMLElement|null=target;item;item=item.parentElement)if(item instanceof HTMLDetailsElement)item.open=true;
  target.focus({preventScroll:true});const nav=document.querySelector('.decision-strip,.hunt-nav');
  const offset=nav&&getComputedStyle(nav).position==='sticky'?nav.getBoundingClientRect().height:0;
  window.scrollTo({top:window.scrollY+target.getBoundingClientRect().top-offset-16,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
function selectMaster(id:string,panel:HuntPanel='lookup',jump=true):void{
  state.suggestStart=false;state.selected=state.setupMaster=id;state.simulation=state.simulations.get(id)||null;
  state.huntPanel=panel;state.strategyResults=[];renderContent();void state.restoreSelectedResults();
  if(jump)scrollSection(document.getElementById('forecast-requirement')?'forecast-requirement':'selected-plan');
}
function restoreHistory(redo=false):void{
  const saved=redo?state.history.redo():state.history.undo();if(!saved)return;
  resetImportReviews();state.selectedPresetId='';
  state.profiles=saved.profiles;state.activeId=saved.activeId;state.message=redo?'Change redone.':'Change undone.';state.changed(false);
}
function huntContext():HuntContext{return {data,profile:p,selectedMaster:state.selected,plan:()=>state.plans.find(r=>r.master.id===state.selected),commit:profile=>update(q=>Object.assign(q,profile)),select:id=>{state.selected=id;}};}
async function huntAction(name:string,button:HTMLButtonElement):Promise<void>{
  if(name==='undo'){restoreHistory();return;}if(name==='redo'){restoreHistory(true);return;}
  if(name==='lookup'||name==='forecast'||name==='comparison'){
    const pinned=button.closest('.hunt-switcher')?.getBoundingClientRect().top;
    state.huntPanel=name;state.comparisonOffers=[];state.huntSearch='';renderContent();
    const active=document.querySelector<HTMLButtonElement>('.hunt-switcher [data-qol="'+name+'"]');
    if(pinned!==undefined&&pinned<=12)document.querySelector('.hunt-pane')?.scrollIntoView({block:'start',behavior:'instant'});
    active?.focus({preventScroll:true});
    return;
  }
  if(name==='compact'||name==='pin'){
    if(name==='compact')state.compact=!state.compact;else state.pin=!state.pin;
    await window.slayerDesktop?.compact?.(state.compact,state.pin);renderShell();if(state.compact)scrollSection('selected-plan');else window.scrollTo({top:0});return;
  }
  if(name==='conservative'||name==='auto-stack'){
    changeGuide({id:'guide-stack',value:name==='conservative'?'1':''} as HTMLSelectElement,state.route!=='tutorial');renderContent();return;
  }
  if(name==='cannon-on'||name==='cannon-off'){
    const {key,method,vid}=editedMethod(),room=timingSetup(p(),data.variants.find(v=>v.id===vid)!,method).location;
    if(name==='cannon-on'&&!room?.cannon)throw Error('Select a confirmed cannon room first.');
    update(q=>{const m={...method};if(name==='cannon-on'){m.cannonRoom=room!.name;m.cannonBalls=900;m.cannonDamage=6;}
     else{delete m.cannonRoom;delete m.cannonBalls;delete m.cannonDamage;}q.methods[key]=m;});return;
  }
  if(name==='dismiss-start'){state.suggestStart=false;renderContent();return;}
  if(name==='start-eligible'){
    const choice=firstOffer(data,p(),state.plans);
    if(!choice?.master||choice.key!==button.dataset.choice)throw Error('The eligible task changed. Check the current suggestion.');
    state.suggestStart=false;state.selected=state.setupMaster=choice.master;state.huntPanel='comparison';
    update(q=>{q.goal={...q.goal,kind:'offer',targets:[choice.target],customDropRate:null,dropId:''};q.strategy='sustainable';q.useRecordedBlocks=true;q.applySetup=false;});return;
  }
  if(name==='clear-offers'){
    state.huntSearch='';state.comparisonOffers=[];renderContent();document.getElementById('hunt-task-search')?.focus({preventScroll:true});return;
  }
  if(name==='compare-live'){
    const match=state.plans.find(r=>r.master.id===state.selected)?.rows.find(r=>r.name.toLowerCase()===state.huntSearch.trim().toLowerCase());
    state.comparisonOffers=state.comparisonOffers.length?[]:[match?.id||'','',''];
    renderContent();return;
  }
  const ctx=huntContext();
  if(name==='quick-complete')await recordTaskDialog(ctx,button.dataset.task!,'complete',true);
  if(name==='save-hunt')await saveHuntDialog(ctx);
  if(name==='delete-hunt')await deleteHuntDialog(ctx,state.selectedPresetId);
  if(name==='record-task')await recordTaskDialog(ctx,button.dataset.task!,button.dataset.recordAction as 'complete'|'skip');
  if(name==='apply-timing')await applyTimingDialog(ctx,button.dataset.assignment!,button.dataset.variant!);
}
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!document.querySelector('dialog[open]')){
    const saved=document.querySelector<HTMLDetailsElement>('.toolbar-saved[open]');
    if(saved){saved.open=false;saved.querySelector('summary')?.focus();return;}
  }
  if(state.route==='guide'||state.route==='tutorial'||!(event.ctrlKey||event.metaKey)||event.altKey||document.querySelector('dialog[open]'))return;
  const target=event.target as HTMLElement;
  if(target.closest('input,textarea,select,[contenteditable="true"]'))return;
  if(event.key.toLowerCase()==='z'){event.preventDefault();restoreHistory(event.shiftKey);}
  if(event.key.toLowerCase()==='y'){event.preventDefault();restoreHistory(true);}
});

document.addEventListener('click',event=>{
  const saved=document.querySelector<HTMLDetailsElement>('.toolbar-saved[open]');
  if(saved&&!saved.contains(event.target as Node))saved.open=false;
  const button=(event.target as HTMLElement).closest('button');if(!button)return;
  if(button.dataset.supply!==undefined){
    const input=$('reward-suppliesGpPerHour-'+button.dataset.supplyVariant) as HTMLInputElement;
    input.value=String(supplyPresets[Number(button.dataset.supply)].gp);
    input.dispatchEvent(new Event('input',{bubbles:true}));return;
  }
  if(button.dataset.sectionView){
    const id=button.dataset.sectionView,content=$('content');
    const shortcut=!button.closest('.page-sections'),alreadyActive=button.getAttribute('aria-pressed')==='true';
    showSection($('app'),id);
    if(state.route==='account'&&state.accessSearch&&!alreadyActive){
      state.accessSearch='';renderContent();
      content.querySelector<HTMLButtonElement>('.page-sections [aria-pressed="true"]')?.focus({preventScroll:true});
    }
    if(shortcut)scrollSection('panel-'+id);
    return;
  }
  if(button.dataset.taskPage){
    state.taskPage=Number(button.dataset.taskPage);renderContent();focusCorrection($('task-results'),'start');return;
  }
  if(button.dataset.xpMaster){
    state.xpMaster=button.dataset.xpMaster;renderContent();
    scrollSection('panel-xp-tasks');
    return;
  }
  if(button.hasAttribute('data-clear-offers')){state.liveOffer.rolls=[];refreshLiveOffers('mortimer-task-0');return;}
  if(button.dataset.xpSave){const plan=state.xpPlans?.find(x=>x.master.id===button.dataset.xpSave);if(plan)update(q=>{q.proposed[plan.master.group]=[...plan.blocks];});return;}
  if(button.id==='planner-more'){
    button.setAttribute('aria-expanded',String(button.getAttribute('aria-expanded')!=='true'));return;
  }
  if(button.dataset.compareAssignment){
    const assignment=button.dataset.compareAssignment,masters=data.masters.filter(m=>m.tasks.some(t=>t.id===assignment));
    const currentHunt=button.dataset.currentHunt!==undefined;
    const preferred=currentHunt?state.selected:button.dataset.compareMaster;
    const master=masters.find(m=>m.id===preferred)??masters[0];
    if(!master){reportActionError('No master offers this assignment.');return;}
    state.variantAssignment=assignment;state.variantMaster=master.id;
    if(currentHunt)state.variantStyle='auto';
    state.route='variants';renderShell();
    if(currentHunt)focusCorrection($('reward-assignment'));
    return;
  }
  if(button.dataset.rewardGuide){changeGuide({id:'guide-assignment',value:state.variantAssignment} as HTMLSelectElement);changeGuide({id:'guide-variant',value:button.dataset.rewardGuide} as HTMLSelectElement);state.route='guide';renderShell();return;}
  if(button.dataset.rewardMethod){state.methodAssignment=state.variantAssignment;methodVariant=button.dataset.rewardMethod;state.route='methods';renderShell();return;}
  const origin=captureAction(button,state.route,state.activeId);lastOrigin=origin;
  if(button.dataset.clearAccountFilter){state.accessSearch='';renderContent();$(button.dataset.clearAccountFilter).focus();return;}
  if(button.dataset.gearFind!==undefined&&state.route==='guide'){
    gearInspector.invalidate();
    state.bankView=gearBankSearch(state.bankView,p(),GUIDE.records[guideState.variantId],button.dataset.gearFind);
    state.route='bank';renderShell();focusCorrection($('bank-query'));return;
  }
  if(button.dataset.gearReturn&&state.route==='bank'&&state.bankView.gearReturn?.profileId===state.activeId&&button.dataset.gearReturn===guideState.variantId){
    state.route='guide';renderShell();
    if(!state.gearResults&&!state.workers.has('gear'))state.run('gear','gear',p(),undefined,guideState);
    focusCorrection($('guide-owned-gear'),'start');return;
  }
  if(button.dataset.undoGear&&state.route==='guide'){
    const undo=state.gearUndo;
    if(!undo||undo.variantId!==guideState.variantId||button.dataset.undoGear!==undo.variantId)return;
    try{
      const copy=clone(p());undoGearSelection(copy,undo);
      state.profiles[state.profiles.findIndex(q=>q.id===state.activeId)]=validateProfile(data,copy);
      state.gearUndo=undefined;state.gearChanged(undo.variantId);
      focusCorrection($('guide-owned-gear'),'start');
    }catch(error){reportActionError(error,origin);}
    return;
  }
  if(button.dataset.resetGear){
    if(state.route==='tutorial')return;
    const variant=button.dataset.resetVariant!;resetCreatureGear(p(),variant,button.dataset.resetGear as Family);state.gearChanged(variant);return;
  }
  if(button.dataset.useStyle){
    if(state.route==='tutorial'){state.message='Finish the tutorial and open your own guide to apply an owned-gear style.';renderMessage();return;}
    const variant=data.variants.find(v=>v.id===button.dataset.useVariant)!;const assignment=variant.assignmentIds.find(id=>p().goal.targets.some(t=>t.assignmentId===id&&t.variantId===variant.id))||variant.assignmentIds[0];
    update(q=>{const key=assignment+'::'+variant.id;q.methods[key]={...defaultMethod(data,q,assignment),...q.methods[key],variantId:variant.id,combatStyle:button.dataset.useStyle as Method['combatStyle'],combatDefence:button.dataset.useDefence as Method['combatDefence'],stackSize:guideState.stackSize,location:button.dataset.useLocation||guideState.location};
      if(q.creatureForms?.[variant.id]&&guideState.variantId===variant.id)q.creatureForms[variant.id]=guideState.formId;
    });return;
  }
  if(button.dataset.updateAction){desktopUpdates.action(button.dataset.updateAction as 'check'|'restart').catch(error=>reportActionError(error,origin));return;}
  if(button.dataset.rollOffer||button.dataset.nextOffer){
    const selected=state.plans.find(r=>r.master.id===state.selected),plan=selected?recordedOfferPlan(selected,p()):undefined,row=plan?.rows.find(r=>r.id===(button.dataset.rollOffer||button.dataset.nextOffer));
    try{if(!plan||!row)throw Error('Wait for this master’s task policy to finish.');
      if(button.dataset.nextOffer)offerRolls.next(p(),plan,row);
      else {if(plan.reason||row.reason)throw Error(plan.reason||row.reason!);if(p().points===null)throw Error('Enter current points before deciding whether to skip this offer.');offerRolls.roll(p(),plan,row);}
      renderContent();
    }catch(error){reportActionError(error,origin);}return;
  }
  if(button.dataset.bankAction){bankAction(button.dataset.bankAction).catch(error=>reportActionError(error,origin));return;}
  if(button.dataset.bankSort){bankViewAction(state.bankView,'sort',button.dataset.bankSort);renderContent();return;}
  if(button.dataset.bankPage!==undefined){bankViewAction(state.bankView,'page',button.dataset.bankPage);renderContent();return;}
  if(button.dataset.bankAdd){addOwnedItem(Number(button.dataset.bankAdd));return;}
  if(button.dataset.bankClear){update(q=>{q.bank??=emptyBank();setManualQuantity(q.bank,Number(button.dataset.bankClear),undefined,state.bankView.group);});return;}
  if(button.dataset.huntPicker!==undefined){openHuntPicker(button as HTMLButtonElement);return;}
  if(button.dataset.guideLocation){const name=button.dataset.guideLocation;chooseGuideLocation(name,state.route!=='tutorial',state.route==='tutorial'?state.tutorialProfile!:p());renderContent();const control=[...document.querySelectorAll<HTMLElement>('[data-guide-location]')].find(e=>e.dataset.guideLocation===name);if(control)focusCorrection(control);return;}
  if(button.dataset.simulationSetting){openFeedbackFix({route:'plan',setting:button.dataset.simulationSetting,label:'Review simulation starting conditions'});return;}
  if(button.dataset.issueRoute){
    state.route=button.dataset.issueRoute;
    if(state.route==='methods'){state.methodAssignment=button.dataset.issueAssignment||state.methodAssignment;methodVariant=button.dataset.issueVariant||'';}
    if(state.route==='account')state.accessSearch=button.dataset.issueFilter||'';
    if(state.route==='settings')state.restrictedAreaQuery=button.dataset.issueFilter||'';
    if(state.route==='tasks'){resetTaskView();state.taskMaster=button.dataset.issueMaster||state.selected||state.taskMaster;}
    const aid=button.dataset.issueAssignment,field=button.dataset.issueField;
    renderShell();
    let focus:HTMLElement|null=null;
    if(state.route==='account'&&button.dataset.issueUnlock)focus=document.querySelector('[data-fact-toggle="unlocks"][data-key="'+CSS.escape(button.dataset.issueUnlock)+'"]');
    if(!focus&&state.route==='account')focus=(field?$('content').querySelector<HTMLElement>('[data-setting="'+CSS.escape(field)+'"]'):null)||accountRequirementControl($('content'),button.dataset.issueFilter||'');
    if(state.route==='methods'&&field)focus=document.querySelector('[data-method-field="'+CSS.escape(field)+'"]');
    if(state.route==='settings')focus=document.getElementById(button.dataset.issueSection==='ammunition'?'settings-ammunition':'settings-location-pool');
    if(state.route==='plan'&&aid){const i=p().goal.targets.findIndex(t=>t.assignmentId===aid);focus=document.querySelector('[data-target="'+i+'"][data-target-field="variantId"]');}
    if(focus)focusCorrection(focus);else focusCorrection($('content'));return;
  }
  if(button.dataset.answerKind){const kind=button.dataset.answerKind as 'quests'|'access'|'unlocks';update(q=>q[kind][button.dataset.answerKey!]=Number(button.dataset.answerValue));return;}
  if(button.dataset.setupStep!==undefined){update(q=>q.setup!.step=Number(button.dataset.setupStep));return;}
  if(button.dataset.tutorialMaster){state.tutorialMaster=button.dataset.tutorialMaster;renderContent();return;}
  if(button.dataset.tutorialStrategy){state.tutorialStrategy=button.dataset.tutorialStrategy as Profile['strategy'];state.tutorialProfile!.strategy=state.tutorialStrategy;state.tutorialPlans=practicePlans(data,state.tutorialProfile!);renderContent();return;}
  if(button.dataset.teleportToggle){const id=button.dataset.teleportToggle;updateTravel(id,q=>{const t=TELEPORTS.find(t=>t.id===id)!;setTeleport(q,id,!teleportState(q,t).enabled);});return;}
  if(button.dataset.teleportAuto){const id=button.dataset.teleportAuto;updateTravel(id,q=>{if(q.travel)delete q.travel.overrides[id];});return;}
  if(button.dataset.extensionToggle){update(q=>setTaskExtension(q,button.dataset.extensionToggle!,button.dataset.extensionEnabled==='true'));return;}
  if(button.dataset.locationParent){state.restrictedAreaQuery='';state.accessSearch='';renderContent();const target=document.querySelector<HTMLElement>('[data-fact-toggle="access"][data-key="'+CSS.escape(button.dataset.locationParent)+'"]');if(target)focusCorrection(target);return;}
  if(button.dataset.creatureAccessAuto){update(q=>{delete q.access[button.dataset.creatureAccessAuto!];});return;}
  if(button.dataset.factToggle){const kind=button.dataset.factToggle as 'access'|'unlocks',key=button.dataset.key!;update(q=>{if(kind==='access'&&key.startsWith('location:'))setLocationAccess(q,key,(q.restrictBasicAccess?locationAccess(key,q):resolveAccess(key,q)).value!==1);else q[kind][key]=(kind==='access'?resolveAccess(key,q).value:q.unlocks[key])===1?0:1;});return;}
  if(button.dataset.diaryToggle||button.dataset.diaryAuto){
    const key=(button.dataset.diaryToggle||button.dataset.diaryAuto) as keyof Profile['diaries'];
    update(q=>setDiary(q,key,button.dataset.diaryAuto?null:q.diaries[key]===1?0:1));return;
  }
  if(button.dataset.booleanToggle){const key=button.dataset.booleanToggle;update(q=>setSetting(q,key,!fieldValue(key)));return;}
  if(button.dataset.accessAuto){update(q=>clearLocationAccess(q,button.dataset.accessAuto!));return;}
  if(button.dataset.route){const deferred=state.route==='setup';if(state.route==='tutorial')endTutorial('skipped');state.route=button.dataset.route;renderShell();if(deferred)state.changed(false);
    const destination=button.dataset.settingsSection||button.dataset.destination;
    if(destination)focusCorrection($(destination),'start');
    return;}
  if(button.dataset.prepareHunt){
    if(prepareHuntGuide(p(),button.dataset.prepareHunt,button.dataset.prepareAssignment)){state.route='guide';renderShell();focusCorrection($('guide-owned-gear'),'start');}return;
  }
  if(button.dataset.forecastDetails){scrollSection('hunt-simulation');return;}
  if(button.dataset.findBlock){
    resetTaskView();
    state.taskSearch=data.assignments.find(a=>a.id===button.dataset.findBlock)?.name||'';
    renderContent();focusCorrection($('task-search'));return;
  }
  if(button.dataset.useEligible){
    const next=state.plans.find(plan=>plan.master.id===button.dataset.useEligible);
    if(next&&!next.reason&&next.chance!==null){
      state.selected=state.setupMaster=next.master.id;
      state.simulation=state.simulations.get(state.selected)||null;state.strategyResults=[];
      renderContent();void state.restoreSelectedResults();
      const summary=document.querySelector<HTMLElement>('.selected-hunt-summary');
      if(summary)focusCorrection(summary,'start');else scrollSection('selected-plan');
    }
    return;
  }
  if(button.hasAttribute('data-current-blocks')){update(q=>selectBlockBasis(q,'recorded'),'blockBasis');return;}
  if(button.hasAttribute('data-show-proposal')){update(q=>selectBlockBasis(q,'assumed'),'blockBasis');return;}
  if(button.dataset.forecastMaster){
    const masterId=button.dataset.forecastMaster;if(state.busy.sim)return;
    state.selected=masterId;state.simulation=null;state.simulations.delete(masterId);state.strategyResults=[];
    state.run('sim','simulation',p(),masterId,undefined,origin);renderContent();renderStatus();return;
  }
  if(button.dataset.guideJump){
    const section=document.getElementById(button.dataset.guideJump);
    if(section instanceof HTMLDetailsElement)section.open=true;
    if(section)focusCorrection(section,'start');return;
  }
  if(button.dataset.master){selectMaster(button.dataset.master);return;}
  if(button.dataset.qol){huntAction(button.dataset.qol,button).catch(error=>reportActionError(error,origin));return;}
  if(button.dataset.removeTarget!==undefined){update(q=>q.goal.targets.splice(Number(button.dataset.removeTarget),1));return;}
  if(button.dataset.loadPreset){try{const preset=p().methodPresets[button.dataset.loadPreset],a=data.assignments.find(a=>a.id===state.methodAssignment)!;if(!a.variantIds.includes(preset.variantId))throw Error('This preset is for a different assignment variant.');methodVariant=preset.variantId;update(q=>q.methods[methodKey(a.id,preset.variantId)]=clone(preset));}catch(error){reportActionError(error);}return;}
  if(button.dataset.action)action(button.dataset.action,origin).catch(error=>reportActionError(error,origin));
});
function refreshLiveOffers(focusId:string):void{
  const panel=document.getElementById('mortimer-live');if(!panel)return;
  panel.innerHTML=renderMortimerChooser(p(),state.xpPlans?.find(x=>x.master.id==='mortimer'),state.liveOffer);
  document.getElementById(focusId)?.focus({preventScroll:true});
}
function changeInput(event:Event):void{
  const element=event.target as HTMLInputElement|HTMLSelectElement;
  if(!element.hidden)lastOrigin=captureAction(element,state.route,state.activeId);
  const origin=lastOrigin;
  if(!element.validity.valid){reportActionError(element.validationMessage,origin);return;}
  if(element.dataset.liveSlot!==undefined){
    editOffer(state.liveOffer,p(),Number(element.dataset.liveSlot),element.dataset.liveField!,element.value);
    refreshLiveOffers(element.id);return;
  }
  if(element.id==='reward-sort'){state.variantSort=element.value;renderContent();return;}
  if(['reward-assignment','reward-master','reward-style'].includes(element.id)){
    if(element.id==='reward-assignment'){state.variantAssignment=element.value;if(!data.masters.some(m=>m.id===state.variantMaster&&m.tasks.some(t=>t.id===element.value)))state.variantMaster=data.masters.find(m=>m.tasks.some(t=>t.id===element.value))!.id;}
    if(element.id==='reward-master')state.variantMaster=element.value;
    if(element.id==='reward-style')state.variantStyle=element.value;
    renderContent();return;
  }
  if(element.dataset.rewardVariant){
    try{const copy=clone(p()),id=element.dataset.rewardVariant,field=element.dataset.rewardField!;copy.economy??={};copy.economy[id]??={};if(element.value==='')delete (copy.economy[id] as Record<string,number>)[field];else (copy.economy[id] as Record<string,number>)[field]=Number(element.value);
      state.profiles[state.profiles.findIndex(q=>q.id===state.activeId)]=validateProfile(data,copy);state.history.record({profiles:state.profiles,activeId:state.activeId},'economy.'+id+'.'+field);state.persist();state.variantKey=JSON.stringify([p(),state.variantAssignment,state.variantMaster,state.variantStyle]);renderContent();
    }catch(error){reportActionError(error,origin);}return;
  }
  if(element.hasAttribute('data-creature-spell')){
    try{
      if(state.route==='tutorial')throw Error('Finish the tutorial before changing character spells.');
      const copy=clone(p());selectCreatureSpell(data,copy,guideState,element.value,state.gearResults?.styles.magic.armourPriority);
      state.run('spell-preview','gear',copy,undefined,clone(guideState),origin);renderStatus();
    }catch(error){reportActionError(error,origin);}
    return;
  }
  if(element.id==='account-folder-import'){readAccountFolder(element as HTMLInputElement).catch(error=>exportError(error,origin));return;}
  if(element.id==='export-folder-choice'){if(element.value&&state.exportFolders[element.value])void reviewExportFiles(state.exportFolders[element.value],element.value).catch(error=>exportError(error,origin));return;}
  if(element.id==='account-file-import'){readAccountExports(element as HTMLInputElement).catch(error=>exportError(error,origin));return;}
  if(element.id==='bank-file-import'){readBankFiles(element as HTMLInputElement).catch(error=>reportActionError(error,origin));return;}
  if(element.id==='automatic-app-updates'){desktopUpdates.action('enabled',(element as HTMLInputElement).checked).catch(error=>reportActionError(error,origin));return;}
  if(element.dataset.display){const key=element.dataset.display as keyof DisplaySettings;state.display[key]=(element as HTMLInputElement).checked;try{saveDisplay(state.display);}catch{state.message='Display choices applied for this session only.';}renderShell();return;}
  if(element.id==='bank-slot'){bankViewAction(state.bankView,'slot',element.value);renderContent();return;}
  if(element.id==='bank-page-size'){bankViewAction(state.bankView,'size',element.value);renderContent();return;}
  if(element.id==='bank-import-kind'){state.bankView.kind=element.value;resetBankReview();renderContent();return;}
  if(element.id==='bank-manual-group'){state.bankView.group=element.value==='group';state.bankView.page=0;renderContent();return;}
  if(element.hasAttribute('data-bank-include-group')){update(q=>{q.bank??=emptyBank();q.bank.includeGroup=(element as HTMLInputElement).checked;});return;}
  if(element.dataset.bankQuantity){if(element.value==='')return;const id=element.dataset.bankQuantity;update(q=>{q.bank??=emptyBank();setManualQuantity(q.bank,Number(id),Number(element.value),state.bankView.group);},'bank-quantity:'+id);return;}
  const formTarget=element.dataset.creatureForm||(element.id==='guide-form'&&state.route==='guide'?guideState.variantId:'');
  if(formTarget){
    state.cancel('combat');
    if(element.id==='guide-form')changeGuide(element);
    update(q=>{q.creatureForms??={};if(element.value)q.creatureForms[formTarget]=element.value;else delete q.creatureForms[formTarget];state.combatCompleteIdentity='';});
    return;
  }
  if(changeGuide(element,state.route!=='tutorial')){renderContent();return;}
  const basis=element.id==='comparison-blocks'?element.value:element.dataset.forecastMode;
  if(basis==='buy'||basis==='assumed'||basis==='recorded'){update(q=>selectBlockBasis(q,basis),'blockBasis');return;}
  if(element.dataset.liveIndex!==undefined){state.comparisonOffers[Number(element.dataset.liveIndex)]=element.value;renderContent();return;}
  if(element.id==='hunt-master'){selectMaster(element.value,state.huntPanel==='comparison'?'lookup':state.huntPanel,false);return;}
  if(element.id==='hunt-preset'){state.selectedPresetId=element.value;if(element.value){try{
    const saved=element.closest('details');if(saved)saved.open=false;
    state.huntPanel='comparison';state.huntSearch='';applyHunt(huntContext(),element.value);
  }catch(error){state.selectedPresetId='';renderContent();reportActionError(error);}}else renderContent();return;}
  if(element.id==='show-unavailable'){
    state.showUnavailable=(element as HTMLInputElement).checked;
    if(!state.showUnavailable&&!canShowAvailableMaster(data,state.plans.find(r=>r.master.id===state.selected),p())){
      state.selected=state.setupMaster=state.plans.find(r=>canRankPlan(r,p()))?.master.id||state.plans.find(r=>canShowAvailableMaster(data,r,p()))?.master.id||'';
      state.simulation=state.simulations.get(state.selected)||null;state.strategyResults=[];
    }
    if(!saveShowUnavailable(state.showUnavailable)){state.message='Display preference applied for this session; browser storage is unavailable.';renderMessage();}
    renderContent();return;
  }
  if(element.id==='theme-select'){state.theme=themeId(element.value);applyTheme(state.theme);if(!saveTheme(state.theme)){state.message='Theme applied for this session. Browser storage is unavailable.';renderMessage();}return;}
  if(element.id==='preserve-quest-overrides'){state.preserveQuestOverrides=(element as HTMLInputElement).checked;renderContent();return;}
  if(element.id==='quest-file-import'){readQuestFile(element as HTMLInputElement).catch(error=>reportActionError(error,origin));return;}
  if(element.id==='show-travel-completed'){state.display.showCompletedAccess=(element as HTMLInputElement).checked;saveDisplay(state.display);renderContent();return;}
  if(element.id==='setup-master'){state.setupMaster=element.value;renderContent();return;}
  if(element.id==='profile-select'){state.travelQuery='';resetTaskView();resetImportReviews();if(state.route==='tutorial')endTutorial('skipped');if(state.route==='setup')state.route='account';state.suggestStart=false;state.activeId=element.value;state.selected='';state.huntPanel='comparison';state.changed();return;}
  if(element.id==='task-filter'){state.taskFilter=element.value;state.taskPage=0;renderContent();return;}
  if(element.id==='task-master'){resetTaskView();state.taskMaster=element.value;renderContent();return;}
  if(element.id==='method-assignment'){state.methodAssignment=element.value;methodVariant='';renderContent();return;}
  if(element.id==='method-variant'){methodVariant=element.value;renderContent();return;}
  if(element.id==='compare-profile'){state.comparisonId=element.value;state.cancel('compare');state.comparison=[];state.xpComparison=[];renderContent();return;}
  if(element.id==='file-import'){readImport(element as HTMLInputElement).catch(error=>reportActionError(error,origin));return;}
  if(element.dataset.offer!==undefined){updateForecast(q=>{const o=q.current.options![Number(element.dataset.offer)]as any,key=element.dataset.offerField!;o[key]=element.type==='checkbox'?(element as HTMLInputElement).checked:element.type==='number'?Number(element.value):element.value;});return;}
  if(element.dataset.target!==undefined){
    const index=Number(element.dataset.target),field=element.dataset.targetField!;
    if(field!=='priority'){state.huntPanel='comparison';state.huntSearch='';}
    update(q=>{const t=q.goal.targets[index];if(field==='creature'){setHuntCreature(data,q,index,element.value);}else if(field==='assignmentId'){const a=data.assignments.find(a=>a.id===element.value)!;t.assignmentId=a.id;t.variantId=a.variantIds[0];}else if(field==='variantId')t.variantId=element.value;else t.priority=Number(element.value);});return;
  }
  if(element.dataset.fact){const kind=element.dataset.fact as 'quests'|'unlocks'|'access';update(q=>q[kind][element.dataset.key!]=element.value===''?null:Number(element.value));return;}
  if(element.dataset.preference){update(q=>{if(!element.value)delete q.preferences[element.dataset.preference!];else q.preferences[element.dataset.preference!]=element.value as Profile['preferences'][string];});return;}
  if(element.dataset.block){
    const m=data.masters.find(m=>m.id===element.dataset.masterId)!,id=element.dataset.assignment!;
    const box=element as HTMLInputElement,actual=element.dataset.block==='actual',profile=p();
    const items=taskBlocks(profile,m,taskEditorPlan(m.id),actual);
    const add=box.checked,slots=blockSlots(m,profile).slots;
    const target=profile.huntMode!=='xp'&&profile.goal.targets.some(t=>t.assignmentId===id);
    box.checked=items.includes(id);
    const commit=(remove?:string)=>update(q=>{
      const next=items.filter(key=>key!==remove&&key!==id);
      if(add)next.push(id);

      if(add&&target)throw Error('A target cannot be blocked. Remove it from the target set first.');
      if(add&&next.length>slots)throw Error('Block list exceeds available slots.');
      (actual?q.blocks:q.proposed)[m.group]=next;
    });
    if(add&&items.length===slots&&slots>0&&!target){
      void replaceBlock(data,items,id,actual).then(remove=>{if(remove&&profile===p())commit(remove);});
    }else commit();
    return;
  }
  if(element.dataset.method){
    const {method,aid}=editedMethod(),field=element.dataset.methodField!;
    if(field==='extended'){update(q=>setTaskExtension(q,aid,(element as HTMLInputElement).checked));return;}
    if(field==='timing'&&(element.value==='kills-hour'||element.value==='task-minutes')&&method.rate<=0){const timing=element.value;requestRate(timing).then(rate=>{if(rate!==null)update(q=>q.methods[element.dataset.method!]={...method,timing,rate});else renderContent();});return;}
    update(q=>{const m=clone(q.methods[element.dataset.method!]||method)as any;if((field==='stackSize'||field==='combatDefence'||field.startsWith('boss')||field.startsWith('cannon'))&&element.value===''){delete m[field];q.methods[element.dataset.method!]=m;return;}m[field]=element.type==='checkbox'?(element as HTMLInputElement).checked:element.type==='number'?(element.value===''?null:Number(element.value)):element.value;q.methods[element.dataset.method!]=m;},element.type==='number'?element.dataset.method+':'+field:'');return;
  }
  if(element.dataset.setting){
    const key=element.dataset.setting,current=fieldValue(key);let value:unknown=element.value;
    if(element.type==='checkbox')value=(element as HTMLInputElement).checked;
    else if(element.type==='number'||typeof current==='number'||key.startsWith('diaries.'))value=element.value===''?null:Number(element.value);
    const trialOnly=['simulation.trials','simulation.seed','simulation.horizonOffers'].includes(key)||key==='simulation.sessionHours'&&p().objective!=='points';
    const commit=trialOnly||key.startsWith('current.')||key.startsWith('previous')?updateForecast:update;
    commit(q=>setSetting(q,key,value),element.type==='number'?key:'');
  }
}
document.addEventListener('change',event=>{
  // Numbers are already handled by input. Rebuilding again on blur can remove
  // the button or disclosure the user is clicking before its click arrives.
  if((event.target as HTMLInputElement).type!=='number')changeInput(event);
});
document.addEventListener('input',event=>{
  const element=event.target as HTMLInputElement;
  if(element.id==='bank-add-quantity'){state.bankView.addQuantity=element.value;return;}
  if(element.id==='bank-filter'){bankViewAction(state.bankView,'filter',element.value);const cursor=element.selectionStart;renderContent();const next=$('bank-filter') as HTMLInputElement;next.focus();next.setSelectionRange(cursor,cursor);return;}
  if(element.id==='bank-query'){state.bankView.query=element.value;const cursor=element.selectionStart;renderContent();const next=$('bank-query') as HTMLInputElement;next.focus();next.setSelectionRange(cursor,cursor);return;}
  if(element.id==='quest-json'){
    resetQuestReview(element.value);
    // Leave the live editor, selection and undo stack intact while typing.
    document.querySelector('[data-action="apply-quests"]')?.closest('.notice')?.remove();
    return;
  }
  if(element.id==='hunt-task-search'){state.suggestStart=false;document.querySelector('.starter')?.remove();if(state.comparisonOffers.length){state.comparisonOffers=[];const toggle=document.querySelector('[data-qol="compare-live"]');if(toggle)toggle.textContent='Compare offers';}state.huntSearch=element.value;const plan=state.plans.find(r=>r.master.id===state.selected);if(plan)$('hunt-task-results').innerHTML=state.compact?renderLookup(data,plan,p(),state.huntSearch,offerRolls,true):liveOffers(plan);return;}
  if(element.type==='number')changeInput(event);
  if(element.id==='travel-filter'){state.travelQuery=element.value;filterTravel(element as HTMLInputElement,state.travelQuery);return;}
  if(element.id==='task-search'){state.taskPage=0;state.taskSearch=element.value;const cursor=element.selectionStart;renderContent();const next=$('task-search')as HTMLInputElement;next.focus();next.setSelectionRange(cursor,cursor);}
  if(element.id==='restricted-area-search'){state.restrictedAreaQuery=element.value;const cursor=element.selectionStart;renderContent();const next=$('restricted-area-search')as HTMLInputElement;next.focus();next.setSelectionRange(cursor,cursor);return;}
  if(element.dataset.accountSearch!==undefined){state.accessSearch=element.value;const start=element.selectionStart,end=element.selectionEnd;renderContent();const next=$(element.id)as HTMLInputElement;next.focus();next.setSelectionRange(start,end);}
});
function resetQuestReview(draft=''):void{
  state.questRequest++;state.questPreview=null;state.questDraft=draft;
}
function resetBankReview():void{
  state.bankRequest++;state.bankPreviewProfile='';
  state.bankView.previews=[];state.bankView.levels=null;state.bankView.account=null;
}
function resetImportReviews():void{
  resetQuestReview();resetBankReview();resetExportDiscovery();
}
async function readQuestFile(input:HTMLInputElement):Promise<void>{
  const file=input.files?.[0];if(!file)return;
  input.value='';resetQuestReview();renderContent();
  const request=state.questRequest,profileId=state.activeId;
  const current=()=>request===state.questRequest&&profileId===state.activeId;
  try{
    if(file.size>2_000_000)throw Error('Quest file exceeds 2 MB.');
    const text=await file.text();if(!current())return;
    state.questPreview=parseQuestImport(data,text);state.preserveQuestOverrides=true;
  }catch(error){if(current())throw error;return;}
  renderContent();
}
async function readImport(input:HTMLInputElement):Promise<void>{
  const file=input.files?.[0];if(!file)return;if(file.size>2_000_000)throw Error('Profile file exceeds 2 MB.');
  const text=await file.text();let imported;
  try{imported=importProfiles(data,text);}catch(error){
    if(!String(error).includes('explicitly rebase'))throw error;
    const payload=JSON.parse(text),versions=[...new Set(payload.profiles.map((q:any)=>q.dataVersion+(q.areaDataVersion?' / areas '+q.areaDataVersion:'')))];
    const answer=await requestName(`Review data change: ${versions.join(', ')} to ${data.version}. Existing IDs and methods will be validated. Type REBASE to import copies.`, '');
    if(answer!=='REBASE')return;imported=rebaseProfiles(data,text);
  }
  if(customProfileCount(state.profiles)+imported.profiles.length>MAX_CUSTOM_PROFILES)throw Error('Import would exceed 50 custom characters.');
  for(const q of imported.profiles){if(state.profiles.some(p=>p.id===q.id)){q.id=newProfile(data).id;q.name=(q.name+' (imported)').slice(0,100);}state.profiles.push(q);}
  resetImportReviews();state.activeId=imported.profiles[0].id;state.message='Imported characters as copies. Existing characters were preserved.';state.changed();
}

function addOwnedItem(id:number):void{
 id=canonicalInventoryId(id);
 const input=$('bank-add-quantity') as HTMLInputElement;lastOrigin=captureAction(input,state.route,state.activeId);if(!input.validity.valid){reportActionError(input.validationMessage);return;}
 const quantity=Number(input.value);if(!Number.isSafeInteger(quantity)||quantity<1){reportActionError('Enter a whole positive quantity.');return;}
 update(q=>{q.bank??=emptyBank();const bank=q.bank,group=state.bankView.group;
  q.combat??={...defaultCombat(),enabled:true};
  const current=group?(groupQuantities(bank)[id]||0):(ownedQuantities({...bank,includeGroup:false})[id]||0);
  setManualQuantity(bank,id,current+quantity,group);
 });
}
async function readBankFiles(input:HTMLInputElement):Promise<void>{
 const files=Array.from(input.files||[]);if(!files.length)return;
 input.value='';resetBankReview();renderContent();
 const profileId=state.activeId,request=state.bankRequest,kind=state.bankView.kind;
 const current=()=>request===state.bankRequest&&state.activeId===profileId;
 const previews:BankPreview[]=[];let levels:Record<string,number>|null=null,account:string|null=null;
 try{
  if(files.length>6)throw Error('Choose at most six export files.');
  for(const file of files){
   if(file.size>5_000_000)throw Error('Export file exceeds 5 MB.');
   const text=await file.text();if(!current())return;
   if(file.name.toLowerCase()==='character.json'){if(levels)throw Error('Choose one character file.');const parsed=parseCharacterLevels(text);levels=parsed.levels;account=parsed.account;}
   else {const preview=parseBankImport(text,kind==='auto'?undefined:kind as BankKind,file.name);if(previews.some(p=>p.kind===preview.kind))throw Error('Choose one file per container.');previews.push(preview);}
  }
 }catch(error){
  if(!current())return;
  throw Error('Could not review the selected files. Your saved bank is unchanged. '+(error instanceof Error?error.message:String(error)));
 }
 state.bankView.previews=previews;state.bankView.levels=levels;state.bankView.account=account;state.bankPreviewProfile=profileId;renderContent();if(state.route==='bank')showSection($('app'),'imports');
}
async function bankAction(name:string):Promise<void>{
 if(name==='choose'){($('bank-file-import') as HTMLInputElement).value='';$('bank-file-import').click();return;}
 if(name==='recalculate'){state.changed(false);}
 if(name==='cancel'){resetBankReview();renderContent();return;}
 if(name==='apply'){
  if(state.bankPreviewProfile!==state.activeId||!state.bankView.previews.length&&!state.bankView.levels)throw Error('Review the import again for this character.');
  const timing=($('bank-enable-timing') as HTMLInputElement).checked;
  const levels=state.bankView.levels,previews=state.bankView.previews;
  const applied=update(q=>Object.assign(q,applyBankSnapshots(q,previews,levels,state.bankView.account,timing),{negativeUnknowns:true,assumeUnknown:false}));
  if(applied){state.importedProfile=p();resetBankReview();renderContent();}
 }
}
function renderCombatCoverage(plan:Plan|undefined):string{
 const warning=plan?.rows.some(row=>row.method.calculated?.equipmentWarnings?.length);
 return `<details class="hunt-timing"><summary>Combat timing${warning?' <span class="timing-alert">Equipment warning</span>':''}</summary>${renderTimingDetails(plan)}</details>`;
}
function renderTimingDetails(plan:Plan|undefined):string{
 if(!plan&&state.planStop)return stoppedPlanNotice();
 const targets=renderTargetTiming(data,p(),plan,!!state.planStop);
 if(!p().combat?.enabled&&!Object.values(p().methods).some(method=>method.useSelectedGear)&&!plan?.rows.some(row=>row.method.useSelectedGear))return targets;
 if(!plan)return targets+'<section class="notice combat-coverage" aria-busy="true"><strong>Combat timing: preparing completion methods</strong><p class="small muted">Background DPS runs separately. Unfinished automatic methods use provisional 5 DPS; hunt results update as methods become ready.</p><p class="small muted">Completion-method details are preparing.</p></section>';
 const calculated=plan.rows.filter(row=>row.method.calculated),fallback=plan.rows.filter(row=>!row.method.calculated),equipmentWarnings=calculated.filter(row=>row.method.calculated?.equipmentWarnings?.length);
 return `<section class="notice combat-coverage">${targets}<strong>Combat timing: ${calculated.length} methods from ${p().assumeAllGear?'assumed gear':'owned gear'} · ${fallback.length} configured methods</strong><p class="small muted">${state.busy.combat?'Background DPS is running. Unfinished automatic methods use provisional 5 DPS; tables refresh as results arrive. ':''}Automatic DPS includes bosses and style switches. Measured rates and manual DPS overrides take priority.</p>${equipmentWarnings.length?`<div class="notice error" role="status"><strong>Creature equipment overridden</strong><ul>${equipmentWarnings.map(row=>`<li>${row.method.calculated!.equipmentWarnings!.map(esc).join(' ')} <button data-issue-route="methods" data-issue-assignment="${esc(row.id)}" data-issue-variant="${esc(row.variant.id)}">Review method and gear</button></li>`).join('')}</ul></div>`:''}${fallback.length?`<details><summary>Review configured timing fallbacks</summary><ul>${fallback.map(row=>`<li>${assignmentName(data,row.id,row.name)} / ${creatureName(row.variant.id,row.variant.name)}: ${esc(row.method.combatNote||'Measured or manual method.')} <button data-issue-route="methods" data-issue-assignment="${esc(row.id)}" data-issue-variant="${esc(row.variant.id)}">Review method</button></li>`).join('')}</ul></details>`:''}</section>`;
}
function renderMethodCombat(v:typeof data.variants[number],method:Method,assignment:string):string{
 return renderMethodCombatStatus(p(),method,methodPreview.get(p(),assignment,v,method));
}

state.gearKey=gearSignature(p(),guideState);renderShell();state.warmCombat();if(state.firstLaunch)void welcome();else if(p().setup?.complete&&p().setup?.tutorial==='pending')startTutorial();else if(state.route!=='setup'){state.run('plans','plans',p());renderStatus();}

async function createCharacter():Promise<void>{
 const result=await requestCharacter();if(!result)return;if(state.route==='tutorial')endTutorial('skipped');
 state.exportRequest++;state.exportPreview=null;state.route=result.wizard?'setup':'account';addProfile(newCharacter(data,result.name,result.wizard));
 try{localStorage.setItem('slayer-welcome-v1','chosen');}catch{/* Existing storage warning covers persistence. */}
}
async function welcome():Promise<void>{
 const choice=await requestFirstLaunch();if(choice==='create')await createCharacter();
 else if(choice==='maxed'){try{localStorage.setItem('slayer-welcome-v1','chosen');}catch{/* Session remains usable. */}startTutorial();}
}
function resetExportDiscovery():void{
 state.exportRequest++;state.exportPreview=null;state.exportFolders={};state.exportDiscovery={busy:false,message:'',folders:[]};
}
function exportError(error:unknown,origin=lastOrigin):void{
 state.exportPreview=null;
 state.exportDiscovery.busy=false;state.exportDiscovery.message=error instanceof Error?error.message:String(error);renderContent();reportActionError(error,origin);
}
async function findAccountExports(mode:'auto'|'choose'):Promise<void>{
 const origin=lastOrigin;
 const desktop=window.slayerDesktop?.characterExports;if(!desktop)return;
 const previous=state.exportPreview;
 const characterId=state.activeId,request=++state.exportRequest;state.exportSearched.add(characterId);state.exportPreview=null;state.exportFolders={};state.exportDiscovery={busy:true,message:mode==='auto'?'Searching RuneLite exports; select a character folder if the picker opens…':'Choose your RuneLite character folder…',folders:[]};renderContent();
 try{
  const found=await desktop(mode);
  if(characterId!==state.activeId||request!==state.exportRequest)return;
  if(!found){state.exportPreview=previous;state.exportDiscovery={busy:false,message:previous?'No new folder selected. The previous review is still shown.':'No folder selected. Choose a character folder or try searching again.',folders:[]};renderContent();return;}
  state.exportPreview=parseAccountExports(data,found.files);state.exportDiscovery={busy:false,message:(found.source==='automatic'?'Automatically found ':'Selected ')+found.folder+'. Review the exports below before importing.',folders:[]};renderContent();
 }catch(error){if(characterId===state.activeId&&request===state.exportRequest)exportError(error,origin);}
}
async function reviewExportFiles(files:File[],folder=''):Promise<void>{
 const origin=lastOrigin;
 const characterId=state.activeId,request=++state.exportRequest;state.exportPreview=null;
 try{
  if(!files.length||files.length>10||files.reduce((n,f)=>n+f.size,0)>20_000_000)throw Error('Choose 1–10 export files totalling at most 20 MB.');
  if(files.some(file=>file.size>5_000_000))throw Error('Each export must be at most 5 MB.');
  state.exportDiscovery.busy=true;state.exportDiscovery.message='Reading selected exports…';renderContent();
  const exports=await Promise.all(files.map(async file=>({name:file.name,text:await file.text()})));
  if(characterId!==state.activeId||request!==state.exportRequest)return;
  state.exportPreview=parseAccountExports(data,exports);state.exportFolders={};state.exportDiscovery={busy:false,message:folder?'Selected '+folder+'. Review the exports below.':'Selected export files are ready for review.',folders:[]};renderContent();
 }catch(error){if(characterId===state.activeId&&request===state.exportRequest)exportError(error,origin);}
}
async function readAccountExports(input:HTMLInputElement):Promise<void>{
 const files=[...(input.files||[])];input.value='';if(files.length)await reviewExportFiles(files);
}
async function readAccountFolder(input:HTMLInputElement):Promise<void>{
 const files=[...(input.files||[])];input.value='';if(!files.length)return;resetExportDiscovery();
 const groups=groupExportFolders(files.map(file=>({name:file.name,relativePath:file.webkitRelativePath})));
 await reviewExportFolders(Object.fromEntries(Object.entries(groups).map(([folder,indexes])=>[folder,indexes.map(i=>files[i])])));
}
async function reviewExportFolders(groups:Record<string,File[]>):Promise<void>{
 state.exportFolders=groups;const folders=Object.keys(groups).sort();
 if(!folders.length){exportError('No character export files found. Choose the character subfolder containing character.json or bank.json.');return;}
 if(folders.length===1){await reviewExportFiles(state.exportFolders[folders[0]],folders[0]);return;}
 state.exportRequest++;state.exportPreview=null;state.exportDiscovery={busy:false,message:'Several exported characters found. Select one below; other characters’ file contents are not read.',folders};renderContent();
}

async function chooseBrowserExports(kind:'folder'|'files'):Promise<void>{
 const origin=lastOrigin,characterId=state.activeId,request=++state.exportRequest;
 const onSelection=()=>{
  if(characterId!==state.activeId||request!==state.exportRequest)return;
  state.exportPreview=null;state.exportFolders={};state.exportDiscovery={busy:true,message:'Reading selected exports…',folders:[]};renderContent();
 };
 let selected:Record<string,File[]>|File[]|null;
 try{
  selected=kind==='folder'?await browserExportPicker.folder(()=>($('account-folder-import')as HTMLInputElement).click(),onSelection):await browserExportPicker.files(()=>($('account-file-import')as HTMLInputElement).click(),onSelection);
 }catch(error){if(characterId===state.activeId&&request===state.exportRequest)exportError(error,origin);return;}
 if(!selected||characterId!==state.activeId||request!==state.exportRequest)return;
 if(kind==='folder'){resetExportDiscovery();await reviewExportFolders(selected as Record<string,File[]>);}
 else await reviewExportFiles(selected as File[]);
}

function startTutorial():void{
 for(const channel of [...state.workers.keys()])if(channel!=='combat')state.cancel(channel);state.route='tutorial';state.warmCombat();state.guideBeforeTutorial=clone(guideState);state.tutorialProfile=practiceCharacter(data);state.tutorialStrategy=state.tutorialProfile.strategy;state.tutorialPlans=practicePlans(data,state.tutorialProfile);state.tutorialStep=0;state.tutorialMaster='duradel';state.message='';renderShell();
}
function endTutorial(status:'complete'|'skipped'):void{
 if(state.guideBeforeTutorial){Object.assign(guideState,state.guideBeforeTutorial);try{localStorage.setItem(GUIDE_KEY,JSON.stringify(guideState));}catch{/* Display persistence is optional. */}state.guideBeforeTutorial=undefined;}
 if(p().setup){p().setup!.tutorial=status;state.persist();}state.tutorialProfile=undefined;state.route='plan';state.changed(false);
}
async function onboardingAction(name:string):Promise<boolean>{
 if(name==='refresh-access-checks'){resetAccessChecklist();renderContent();return true;}
 if(name==='resume-setup'){resetExportDiscovery();state.exportSearched.delete(state.activeId);state.exportRequest++;state.exportPreview=null;for(const channel of [...state.workers.keys()])if(channel!=='combat')state.cancel(channel);state.route='setup';update(q=>{q.setup??={version:2,step:0,complete:false,imports:[],tutorial:'pending'};q.setup.complete=false;});return true;}
 if(name==='pause-setup'){state.route='account';state.changed(false);return true;}
 if(name==='find-account-exports'){if(state.route!=='setup'){resetExportDiscovery();state.exportSearched.delete(state.activeId);state.route='setup';update(q=>{q.setup??={version:2,step:1,complete:false,imports:[],tutorial:'pending'};q.setup.step=1;q.setup.complete=false;});if(!window.slayerDesktop?.characterExports)void chooseBrowserExports('folder').catch(error=>exportError(error));}else void findAccountExports('auto');return true;}
 if(name==='choose-account-folder'){if(window.slayerDesktop?.characterExports)void findAccountExports('choose');else void chooseBrowserExports('folder').catch(error=>exportError(error));return true;}
 if(name==='choose-account-exports'){if(window.slayerDesktop)($('account-file-import')as HTMLInputElement).click();else void chooseBrowserExports('files').catch(error=>exportError(error));return true;}
 if(name==='cancel-account-exports'){resetExportDiscovery();state.exportDiscovery.message='Review cancelled. Choose a folder or search again.';renderContent();return true;}
 if(name==='apply-account-exports'&&state.exportPreview){
  const preview=state.exportPreview;
  const applied=update(q=>{Object.assign(q,applyAccountExports(data,q,preview,new Date().toISOString()));if(q.setup)q.setup.imports=[...new Set([...q.setup.imports,...preview.files])];});
  if(applied){
   state.importedProfile=p();
   const message='Character exports imported. Manual overrides and owned-item edits were preserved.';
   state.exportPreview=null;state.exportDiscovery={busy:false,message:message+(state.route==='setup'?' Select Continue to review the remaining account facts.':''),folders:[]};
   state.message=state.route==='setup'?'':message;renderContent();renderMessage();
  }
  return true;
 }
 if(name==='setup-next'||name==='setup-back'){update(q=>{if(name==='setup-next'){if(q.setup!.step===2)acceptSetupDefaults(data,q,'combat');if(q.setup!.step===3)acceptSetupDefaults(data,q,'rewards');}q.setup!.step=Math.max(0,Math.min(6,q.setup!.step+(name==='setup-next'?1:-1)));});return true;}
 if(name==='finish-setup'){if(update(q=>{q.setup!.complete=true;q.setup!.tutorial='pending';}))startTutorial();return true;}
 if(name==='start-tutorial'){startTutorial();return true;}
 if(name==='skip-tutorial'||name==='finish-tutorial'||name==='apply-tutorial-hunt'){
  if(name==='apply-tutorial-hunt'){state.selected='';state.huntPanel='comparison';const copy=clone(p());applyPracticeHunt(copy);state.profiles[state.profiles.findIndex(q=>q.id===state.activeId)]=validateProfile(data,copy);}
  state.suggestStart=name!=='apply-tutorial-hunt';
  endTutorial(name==='skip-tutorial'?'skipped':'complete');return true;
 }
 if(name==='tutorial-next'||name==='tutorial-back'){
  state.tutorialStep=Math.max(0,Math.min(7,state.tutorialStep+(name==='tutorial-next'?1:-1)));
  const strategy=state.tutorialStep>=4?'funded':state.tutorialStrategy;
  if(state.tutorialStep>=4||state.tutorialProfile!.strategy!==strategy){state.tutorialProfile!.strategy=strategy;if(state.tutorialStep>=4)state.tutorialMaster='duradel';state.tutorialPlans=practicePlans(data,state.tutorialProfile!);}
  if(state.tutorialStep===7){Object.assign(guideState,{variantId:'basilisk-knight',assignmentId:'basilisks',formId:GUIDE.records['basilisk-knight'].defaultForm,approach:'auto',priority:'balanced',onTask:true,fastTravel:false,location:'',stackSize:undefined});}
  renderContent();window.scrollTo({top:0});return true;
 }
 return false;
}
