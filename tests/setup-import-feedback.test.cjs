const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{buildSync,transformSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),data=c.catalogue;
function moduleAt(file){const m={exports:{}},code=buildSync({entryPoints:[file],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text;new Function('module','exports',code)(m,m.exports);return m.exports;}
const {renderCharacterSetup}=moduleAt('src/ui/character-setup.ts'),{feedbackFix}=moduleAt('src/ui/action-feedback.ts');
const app=fs.readFileSync('src/ui/app.ts','utf8');
function section(start,end){const offset=app.indexOf(start);assert.ok(offset>=0,start);const next=end?app.indexOf(end,offset):-1;return app.slice(offset,next<0?undefined:next);}
const flow=transformSync([
 section('function renderMessage(','function reportActionError('),section('function reportActionError(','function openFeedbackFix('),section('function update(','async function requestName('),section('async function onboardingAction('),
 'globalThis.runAction=onboardingAction;globalThis.renderFeedback=renderMessage;'
].join('\n'),{loader:'ts',target:'es2022'}).code;
function harness(){
 const profile=c.newCharacter(data,'Wizard');profile.id='wizard-fixture';profile.setup.step=1;profile.bank=c.emptyBank();profile.bank.manual['4151']=0;
 const stats=Object.fromEntries(['attack','strength','defence','hitpoints','ranged','magic','prayer'].map(skill=>[skill,{real_level:80}]));
 const preview=c.parseAccountExports(data,[{name:'character.json',text:JSON.stringify({account_name:'Test Player',stats})},{name:'bank.json',text:JSON.stringify({account_name:'Test Player',kind:'bank',items:[{id:4151,quantity:1}]})}]);
 const calls={shown:[],closed:[],html:''},state={profiles:[profile],activeId:profile.id,route:'setup',message:'Old import error',plans:[],selected:'',exportPreview:preview,exportDiscovery:{busy:false,message:'Ready for review',folders:[]},history:{record(){}},persist(){}};
 const context={state,data,lastOrigin:{route:'setup',characterId:profile.id,action:'apply-account-exports',selector:'[data-action="apply-account-exports"]',index:0,rect:{left:1,top:1,bottom:2}},displayedMessage:'',p:()=>state.profiles[0],clone:c.clone,validateProfile:c.validateProfile,applyAccountExports:c.applyAccountExports,acceptSetupDefaults:c.acceptSetupDefaults,feedbackFix,$:()=>({innerHTML:''}),esc:s=>s,actionNotice:{show:content=>calls.shown.push(content),close:notify=>calls.closed.push(notify)}};
 context.renderContent=()=>{calls.html=renderCharacterSetup(data,context.p(),state.exportPreview,false,state.exportDiscovery,false);};
 context.renderShell=()=>{context.renderFeedback();context.renderContent();};state.changed=()=>context.renderShell();
 context.Date=class extends Date{constructor(value='2026-12-04T12:00:00Z'){super(value);}static now(){return Date.parse('2026-12-04T12:00:00Z');}};
 vm.runInNewContext(flow,context);return {state,calls,context,preview};
}
test('successful wizard import remains inline on its current step and preserves manual gear choices',async()=>{
 const h=harness();assert.equal(await h.context.runAction('apply-account-exports'),true);
 const p=h.context.p();assert.equal(h.state.route,'setup');assert.equal(p.setup.step,1);assert.equal(p.levels.attack,80);assert.equal(p.bank.manual['4151'],0);assert.deepEqual([...p.setup.imports],['character.json','bank.json']);
 assert.equal(h.state.message,'');assert.equal(h.state.exportPreview,null);assert.equal(h.calls.shown.length,0);assert.ok(h.calls.closed.length);assert.match(h.state.exportDiscovery.message,/preserved.*Select Continue/);assert.match(h.calls.html,/role="status"[^>]*>Character exports imported/);assert.doesNotMatch(h.calls.html,/Nothing selected yet|Review point reserve/);
});
test('Continue reaches remaining account facts after import without navigating to the hunt planner',async()=>{
 const h=harness();await h.context.runAction('apply-account-exports');await h.context.runAction('setup-next');
 assert.equal(h.state.route,'setup');assert.equal(h.context.p().setup.step,2);assert.match(h.calls.html,/Fill the remaining account facts/);assert.equal(h.calls.shown.length,0);
});
test('failed import retains the review and wizard progress and shows a genuine local correction',async()=>{
 const h=harness();h.context.p().bank.account='Other Player';h.context.renderContent();const before=JSON.stringify(h.context.p());await h.context.runAction('apply-account-exports');
 assert.equal(JSON.stringify(h.context.p()),before);assert.equal(h.state.exportPreview,h.preview);assert.equal(h.state.route,'setup');assert.equal(h.context.p().setup.step,1);assert.equal(h.calls.shown.length,1);assert.equal(h.calls.shown[0].level,'error');assert.equal(h.calls.shown[0].fix.route,'setup');assert.match(h.calls.shown[0].message,/another character/);
 const fix=h.calls.shown[0].fix;assert.equal(fix.selector,'[data-action="choose-account-folder"]');
 assert.ok(h.calls.html.includes(fix.selector.slice(1,-1)));
});
test('wizard file errors focus an available import control even when the error says export',()=>{
 const h=harness();
 assert.equal(feedbackFix(data,h.context.p(),'Invalid export').selector,'[data-action="choose-account-folder"]');
 assert.equal(feedbackFix(data,h.context.p(),'Invalid export',{route:'bank',action:'find-account-exports'}).route,'setup');
 for(const [action,destination]of [['choose-account-exports','choose-account-exports'],['choose-account-folder','choose-account-folder'],['find-account-exports','choose-account-folder']]){
  const fix=feedbackFix(data,h.context.p(),'The selected exports belong to different accounts.',{route:'setup',action});
  assert.equal(fix.route,'setup');assert.equal(fix.selector,'[data-action="'+destination+'"]');
 }
});
test('ordinary success notices have no correction link while actionable errors retain theirs',()=>{
 const h=harness();h.state.message='Public levels imported. Quest stages, diaries and unlocks were preserved.';h.context.renderFeedback();assert.equal(h.calls.shown.at(-1).level,'info');assert.equal(h.calls.shown.at(-1).fix,undefined);
 h.context.displayedMessage='';h.state.message='Enter current points before continuing.';h.context.renderFeedback('error');assert.equal(h.calls.shown.at(-1).fix.setting,'points');assert.equal(h.calls.shown.at(-1).fix.route,'setup');
});
