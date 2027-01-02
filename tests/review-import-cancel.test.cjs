const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {buildSync,transformSync}=require('esbuild');
const source=fs.readFileSync('src/ui/app.ts','utf8');
function section(first,last){
 const start=source.indexOf(first),end=source.indexOf(last,start+1);
 assert.ok(start>=0&&end>start,first);return source.slice(start,end);
}
// Exercise the app handlers and live renderers without booting storage or CPU workers.
const flow=transformSync([
 section('class AppState{','installSelectionSurfaces();'),
 section('async function action(','async function lookupHiscores('),
 section('function changeInput(','async function readImport('),
 section('async function readBankFiles(','function renderCombatCoverage('),
 section('function resetExportDiscovery(','function startTutorial('),
 section('function taskEditorPlan(','let methodVariant='),
 section('function stoppedPlanNotice(','function planDetails('),
 section('function renderCombatCoverage(','function renderMethodCombat('),
 section('function renderStatus(','function renderContent('),
 'Object.setPrototypeOf(state,AppState.prototype);'
].join('\n'),{loader:'ts',target:'es2022'}).code;
const ui={exports:{}};
const modules=['../core','setup-preparation','plan-refresh','../analysis/observed-goal','../guide/model','creature-guide','export-picker','block-editor','hunt-tools','live-hunt','master-comparison','reward-views','calculation-status','timing-source','account-import','bank'];
const code=buildSync({stdin:{contents:modules.map(name=>"export * from './"+name+"'").join('\n'),resolveDir:'src/ui'},bundle:true,write:false,format:'cjs',platform:'node',define:{LOCATION_REVIEW_DETAILS:'false'}}).outputFiles[0].text;
new Function('module','exports',code)(ui,ui.exports);
const c=ui.exports,data=c.catalogue,noop=()=>'';
function fixture(route='account'){
 const profile=c.maxedProfile(data);profile.bank=c.emptyBank();profile.bank.manual[4151]=3;
 const state={route,activeId:profile.id,profiles:[profile],plans:[],updatingMasters:[],gearPlanOverrides:new Map(),gearPendingVariants:new Set(),
  busy:{},workers:new Map(),history:{},taskMaster:'duradel',taskPage:0,taskSearch:'Dust',taskFilter:'',selected:'vannaka',huntPanel:'lookup',
  questRequest:0,bankRequest:0,exportRequest:0,bankView:{kind:'auto',previews:[],query:'',group:false},exportDiscovery:{folders:[]},exportSearched:new Set(),
  changed(){},sequence:0,planRefresh:new c.PlanRefresh(),combatCache:new c.CombatCacheStore()};
 state.preparation=new c.SetupPreparation('',state.combatCache,noop);
 const field={value:''},copy={},button={dataset:{}},status={querySelector:key=>key==='[data-calculation-status]'?copy:button};
 const view={html:'',errors:[],stopped:[],requests:[],copy,button},listeners={};
 const context={...c,state,data,view,p:()=>state.profile,window:{},lastOrigin:null,calculationCache:{},guideState:{},gearSignature:noop,WORKER_SOURCE:'',
  CalculationWorker:class{postMessage(request){view.requests.push(request);}},methodPreview:{cancel:noop},onboardingAction:noop,
  document:{addEventListener:(key,fn)=>listeners[key]=fn,getElementById:()=>null,querySelector:()=>({closest:()=>({remove(){view.html='';}})})},
  $:id=>id==='status'?status:field,showSection:noop,renderMessage:noop,reportActionError:e=>view.errors.push(String(e)),clearTimeout:id=>view.stopped.push(id),
  changeGuide:noop,captureAction:noop,head:noop,esc:String,options:noop,select:noop,input:noop,bool:noop,renderSetupResume:noop,renderHuntPicker:noop,renderHuntPreparation:noop,
  creatureOptions:noop,creatureForm:noop,renderTargetExtensions:noop,renderMasterSetup:noop,recommendedPlan:noop,time:String,
  renderContent(){
   field.value=state.questDraft||'';
   if(route==='tasks')view.html=context.renderTasks();
   if(route==='plan')view.html=context.renderPlan();
   if(route==='account')view.html=c.renderQuestImport(profile,state.questPreview,true,field.value);
   if(route==='bank')view.html=c.renderBank(profile,state.bankView);
  }};
 vm.runInNewContext(flow,context);
 context.paste=value=>{field.value=value;listeners.input({target:{id:'quest-json',value}});};
 context.start=channel=>{state.busy[channel]={};state.workers.set(channel,{terminate:()=>view.stopped.push(channel)});};
 return context;
}
const quests=name=>JSON.stringify({quests:[{name,state:'FINISHED'}]});
const bank=n=>JSON.stringify({items:[{id:4151,quantity:n,name:'Abyssal whip'}]});
const file=(value,name='bank.json')=>({name,size:100,text:async()=>value});
const input=(...files)=>({files,value:'selected'});
test('editing reviewed quest JSON removes Apply and requires a new review even if the old button fires',async()=>{
 const h=fixture(),before=JSON.stringify(h.p());
 h.paste(quests('Dragon Slayer I'));await h.action('preview-quests');assert.match(h.view.html,/apply-quests/);
 h.state.preserveQuestOverrides=false;h.paste(quests('Priest in Peril'));await h.action('apply-quests');
 assert.equal(h.state.questPreview,null);assert.doesNotMatch(h.view.html,/apply-quests/);assert.equal(JSON.stringify(h.p()),before);
 await h.action('preview-quests');await h.action('apply-quests');
 assert.equal(h.p().questImport.states['Priest in Peril'],2);assert.equal(h.p().questImport.states['Dragon Slayer I'],undefined);
});
test('failed quest files and later typing invalidate previous previews and pending file reads',async()=>{
 const h=fixture(),pending=Promise.withResolvers();
 await h.readQuestFile(input(file(quests('Dragon Slayer I'))));
 await assert.rejects(h.readQuestFile(input(file('{invalid'))));assert.equal(h.state.questPreview,null);
 const read=h.readQuestFile(input(file(pending.promise)));h.paste(quests('Priest in Peril'));
 pending.resolve(quests('Dragon Slayer I'));await read;
 assert.equal(h.state.questDraft,quests('Priest in Peril'));assert.equal(h.state.questPreview,null);
});
test('same-name bank replacements clear reviews before reading or validation, picker cancellation keeps them',async()=>{
 const h=fixture('bank'),before=JSON.stringify(h.p());
 for(const bad of [input(file('{invalid')),input({...file(bank(4)),size:5000001}),input(...Array(7).fill(file(bank(4)))),input(file(bank(4)),file(bank(5)))]){
  await h.readBankFiles(input(file(bank(8))));await h.readBankFiles(input());assert.match(h.view.html,/Apply reviewed import/);
  const read=h.readBankFiles(bad);assert.doesNotMatch(h.view.html,/Apply reviewed import/);await assert.rejects(read,/saved bank is unchanged/);
  await assert.rejects(h.bankAction('apply'),/Review the import/);assert.equal(JSON.stringify(h.p()),before);
 }
});
test('wizard clears reviews on selection before a file handle resolves, handles failures and preserves a cancelled picker',async()=>{
 const h=fixture('setup'),pending=Promise.withResolvers();
 await h.reviewExportFiles([file(bank(8))]);const review=h.state.exportPreview;assert.ok(review);
 h.browserExportPicker=new c.BrowserExportPicker({showOpenFilePicker:async()=>{throw Object.assign(Error(),{name:'AbortError'});}});
 await h.chooseBrowserExports('files');assert.equal(h.state.exportPreview,review);
 h.browserExportPicker=new c.BrowserExportPicker({showOpenFilePicker:async()=>[{name:'bank.json',getFile:()=>pending.promise}]});
 const pick=h.chooseBrowserExports('files');await new Promise(resolve=>setImmediate(resolve));assert.equal(h.state.exportPreview,null);
 pending.reject(Error('unreadable'));await pick;assert.equal(h.state.exportDiscovery.busy,false);assert.match(h.view.errors[0],/unreadable/);
 await h.reviewExportFiles([file(bank(8))]);await h.reviewExportFiles([file('{bad')]);assert.equal(h.state.exportPreview,null);
});
test('late reads cannot replace newer reviews or report errors after switching away and back',async()=>{
 const h=fixture(),a=Promise.withResolvers(),b=Promise.withResolvers(),q=Promise.withResolvers(),w=Promise.withResolvers();
 const stale=h.readBankFiles(input(file(a.promise)));await h.readBankFiles(input(file(bank(2))));a.resolve(bank(8));await stale;
 assert.equal(h.state.bankView.previews[0].snapshot.items[4151],2);
 const old=[h.readBankFiles(input(file(b.promise))),h.readQuestFile(input(file(q.promise))),h.reviewExportFiles([file(w.promise)])];
 const select=value=>h.changeInput({target:{id:'profile-select',value,dataset:{},validity:{valid:true},hasAttribute:()=>false}});
 select('other');select(h.state.profiles[0].id);
 b.reject(Error('old bank'));q.resolve(quests('Dragon Slayer I'));w.reject(Error('old wizard'));await Promise.all(old);
 assert.equal(h.state.bankView.previews.length,0);assert.equal(h.state.questPreview,null);assert.equal(h.state.exportPreview,null);assert.deepEqual(h.view.errors,[]);
});
test('desktop wizard cancellation keeps the last review but a failed replacement removes it',async()=>{
 const h=fixture('setup');await h.reviewExportFiles([file(bank(8))]);const review=h.state.exportPreview;assert.ok(review);
 h.window.slayerDesktop={characterExports:async()=>null};await h.findAccountExports('choose');assert.equal(h.state.exportPreview,review);
 h.window.slayerDesktop.characterExports=async()=>({files:[{name:'bank.json',text:'{bad'}]});
 await h.findAccountExports('choose');assert.equal(h.state.exportPreview,null);assert.equal(h.state.exportDiscovery.busy,false);
});
test('cancelling XP in Tasks clears the busy proposal and zero matches, and Resume reuses completed masters',async()=>{
 const h=fixture('tasks');h.p().huntMode='xp';const before=JSON.stringify(h.p());
 h.start('plans');h.start('compare');h.renderContent();assert.match(h.view.html,/Waiting for a master plan/);
 await h.action('cancel');assert.match(h.view.html,/Proposed · Cancelled/);assert.match(h.view.html,/resume-xp/);
 assert.doesNotMatch(h.view.html,/Calculating|Waiting|0 matching/);assert.equal(h.view.button.textContent,'Recalculate');
 assert.equal(h.state.workers.size,0);assert.equal(Object.keys(h.state.busy).length,0);assert.equal(JSON.stringify(h.p()),before);
 h.state.taskSearch='';h.renderContent();assert.doesNotMatch(h.view.html,/Waiting|0 matching/);
 const xp=h.renderPlan();assert.match(xp,/resume-xp/);assert.doesNotMatch(xp,/Waiting|Comparing masters/);
 h.state.xpPlans=[{master:{id:'nieve'}}];await h.action('resume-xp');
 assert.equal(h.view.requests[0].completedXp[0].master.id,'nieve');assert.equal(h.state.planStop,'');assert.match(h.view.html,/Waiting for a master plan/);
});
test('cancelling a target refresh stops its timer and clears lookup, comparison and compact waiting states',async()=>{
 const h=fixture('plan');h.start('plans');h.start('combat');h.state.combatRefreshTimer=17;h.state.updatingMasters=['vannaka'];
 await h.action('cancel');assert.deepEqual(h.view.stopped,[17,'plans','combat']);assert.equal(h.state.combatRefreshTimer,undefined);
 for(const [huntPanel,compact] of [['lookup',false],['comparison',false],['forecast',true]]){
  Object.assign(h.state,{huntPanel,compact});h.renderContent();assert.match(h.view.html,/data-action="recalculate"/);
  assert.doesNotMatch(h.view.html,/Updating|Comparing masters|Calculating|Waiting|aria-busy="true"/);
 }
});
test('a full set of provisional rows stays visibly provisional when combat is cancelled',async()=>{
 const h=fixture('compare');h.state.plans=data.masters.map(master=>({master}));h.start('combat');
 h.state.preparation.status='Preparing XP';await h.action('cancel');
 assert.equal(h.state.preparation.status,'');
 assert.match(h.view.copy.textContent,/Cancelled.*provisional/);assert.equal(h.view.button.dataset.action,'recalculate');
 assert.equal(h.state.plans.length,data.masters.length);
});
test('returning to cancelled XP gear and variant views shows retry without relaunching the same searches',async()=>{
 const h=fixture('tasks'),s=h.state,content={dataset:{}};h.p().huntMode='xp';
 Object.assign(s,{gearKey:'',variantAssignment:'basilisks',variantMaster:'duradel',variantStyle:'auto',display:{}});
 s.variantKey=JSON.stringify([h.p(),s.variantAssignment,s.variantMaster,s.variantStyle]);
 h.start('gear');h.start('variants');h.start('plans');await h.action('cancel');
 Object.assign(h,{guideState:c.guideState,renderedRoute:'tasks',resetDepartedAccountFilter:noop,travelScope:noop,
  travelAcceptance:{capture:noop,pending:noop,finishRender:noop},preservePage:()=>noop,methodPreview:{deactivate:noop},
  gearInspector:{refresh:noop},trips:{restore:noop},actionNotice:{refresh:noop},window:{matchMedia:()=>({matches:true})},
  renderAccount:noop,renderData:noop,renderMethods:noop,renderCompare:noop,mountSections:noop,enhanceCreaturePickers:noop,
  enhanceSelectionSurfaces:noop,$:()=>content});
 vm.runInNewContext(transformSync(section('function renderContent(','function travelScope('),{loader:'ts'}).code,h);
 for(const route of ['guide','variants']){
  s.route=route;h.renderContent();assert.match(content.innerHTML,/stopped.*data-action="recalculate"/);
  assert.doesNotMatch(content.innerHTML,/aria-busy="true"|Calculating equipment/);
 }
 assert.deepEqual(h.view.requests,[]);
});
