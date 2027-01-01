const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {buildSync,transformSync}=require('esbuild'),c=require('../.desktop-build/core.cjs'),d=c.catalogue;
function ui(file){const m={exports:{}};new Function('module','exports',buildSync({entryPoints:['src/ui/'+file+'.ts'],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text)(m,m.exports);return m.exports;}
const {rewardCards}=ui('fact-cards'),{unlockTags}=ui('unlock-tags'),filters=ui('account-filter');
const count=html=>(html.match(/data-fact-toggle="unlocks"/g)||[]).length;

function harness(){
 const source=fs.readFileSync('src/ui/app.ts','utf8');
 const section=(start,end)=>{const i=source.indexOf(start),j=source.indexOf(end,i+1);assert.ok(i>=0&&j>i,start);return source.slice(i,j);};
 const code=transformSync([section('function renderContent(','function travelScope('),section('function renderAccount(','function accessKeys('),section("document.addEventListener('click'",'function changeInput('),section("document.addEventListener('input'",'async function readQuestFile('),'globalThis.renderTestContent=renderContent;'].join('\n'),{loader:'ts',target:'es2022'}).code;
 const profile=c.newCharacter(d,'Account filters'),content={innerHTML:'',dataset:{}},listeners={},controls=new Map(),calls={focus:[],selection:[]};
 const control=id=>{if(!controls.has(id))controls.set(id,{focus:()=>calls.focus.push(id),setSelectionRange:(start,end)=>calls.selection.push([id,start,end])});return controls.get(id);};
 const state={route:'plan',accessSearch:'',activeId:profile.id,display:{showCompletedAccess:false},gearKey:'same',gearResults:null,restrictedAreaQuery:'',questPreview:null,preserveQuestOverrides:true,questDraft:'',taskMaster:'nieve'};
 const context={...ui('page-sections'),mountSections(){},state,data:d,p:()=>profile,renderedRoute:'',lastOrigin:null,content,...require('../.desktop-build/guide.cjs'),guideState:{variantId:'basilisk-knight',location:''},gearSignature:()=> 'same',resetDepartedAccountFilter:filters.resetDepartedAccountFilter,renderAccountFilter:filters.renderAccountFilter,
  travelAcceptance:{capture(){},pending:()=>new Map(),finishRender(){}},travelScope:()=>'',TELEPORTS:[],preservePage:()=>()=>{},methodPreview:{deactivate(){}},gearInspector:{refresh(){}},trips:{restore(){}},actionNotice:{refresh(){}},
  enhanceCreaturePickers(){},enhanceSelectionSurfaces(){},renderPlan:()=>'',renderTasks:()=>'',renderMethods:()=>'',renderCompare:()=>'',renderData:()=>'',renderCreatureGuide:()=>'',
  head:(_eyebrow,title)=>'<h1>'+title+'</h1>',esc:ui('html').escapeHtml,renderQuestImport:()=>'',renderQuestPoints:()=>'',input:()=>'',bool:()=>'',blockSlots:()=>({slots:0}),renderDiaryCards:ui('diary-cards').renderDiaryCards,visibleQuestNames:()=>[],relevantQuests:()=>[],renderSpecialAccess:()=>'',accessKeys:()=>[],
  renderElementalUnlocks:ui('elemental-unlocks').renderElementalUnlocks,renderAreaAccess:ui('account-import').renderAreaAccess,renderExtensionRewards:ui('extension-rewards').renderExtensionRewards,rewardCards,questLabel:()=>'',resolveAccess:c.resolveAccess,locationPoolKeys:()=>[],
  setDiary:ui('../state/diaries').setDiary,update:fn=>{fn(profile);context.renderTestContent();},
  captureAction:()=>null,focusCorrection:()=>{},accountRequirementControl:()=>control('requirement'),CSS:{escape:value=>value},window:{matchMedia:()=>({matches:true})},
  document:{addEventListener:(name,listener)=>listeners[name]=listener,getElementById:id=>id==='app'?{}:control(id),querySelector:selector=>selector==='.toolbar-saved[open]'?null:control('requirement')},$:id=>id==='content'?content:control(id)};
 vm.createContext(context);vm.runInContext(code,context);context.renderShell=()=>context.renderTestContent();context.renderTestContent();
 const click=dataset=>listeners.click({target:{closest:()=>({dataset,hasAttribute:key=>key==='data-live-offers'&&dataset.liveOffers!==undefined})}});
 return {state,profile,content,calls,render:context.renderTestContent,click,input:(id,value,start,end=start)=>listeners.input({target:{id,value,type:'search',dataset:{accountSearch:''},selectionStart:start,selectionEnd:end}})};
}

test('explicit diary choices survive reload and reimport until the player restores automatic detection',()=>{
 const h=harness(),p=h.profile;
 const refresh=complete=>{
  const preview=c.parseAccountExports(d,[{name:'diaries.json',text:JSON.stringify({diaries:{'Western Provinces':{elite:{complete}}}})}]);
  const saved=c.importProfiles(d,c.exportProfiles([p],p.id)).profiles[0];
  Object.assign(p,c.applyAccountExports(d,saved,preview,'2026-12-14T00:00:00Z'));h.render();
 };
 h.click({route:'account'});refresh(false);
 h.click({diaryToggle:'western'});h.click({diaryToggle:'western'});refresh(true);
 assert.equal(p.diaries.western,0);assert.match(h.content.innerHTML,/Latest import says Yes/);
 assert.match(h.content.innerHTML,/data-diary-auto="western"/);
 h.click({diaryAuto:'western'});assert.equal(p.diaries.western,1);
 refresh(false);assert.equal(p.diaries.western,0);
 delete p.diarySources;refresh(true);assert.equal(p.diaries.western,0,'an old unmarked answer may have been manual');
 h.click({diaryAuto:'western'});assert.equal(p.diaries.western,1);
 p.diarySources.western.imported=2;assert.throws(()=>c.validateProfile(d,p),/diary source/);
});
test('planner Basilocked correction stays visible through edits, then leaving and returning restores all unlocks',()=>{
 const h=harness(),before=c.clone(h.profile);
 h.click({issueRoute:'account',issueFilter:'Basilocked',issueUnlock:'basilocked'});
 assert.equal(h.state.accessSearch,'Basilocked');assert.equal(count(h.content.innerHTML),1);
 for(const id of ['access-search','quest-access-search','unlock-access-search','extension-access-search'])assert.match(h.content.innerHTML,new RegExp('id="'+id+'" data-account-search type="search" value="Basilocked"'));
 assert.match(h.content.innerHTML,/This filter applies to areas, quests, task unlocks and extensions/);
 h.render();assert.equal(h.state.accessSearch,'Basilocked','same-page renders keep the correction');
 h.click({route:'guide'});assert.equal(h.state.accessSearch,'');h.click({route:'account'});
 assert.equal(count(h.content.innerHTML),13);assert.match(h.content.innerHTML,/data-key="watch-the-birdie"/);assert.deepEqual(h.profile,before);
});
test('all visible filter boxes edit the same query, preserve selection and clear without changing account facts',()=>{
 const h=harness();h.click({route:'account'});const before=c.clone(h.profile);
 h.input('unlock-access-search','Steve',2,4);assert.equal(h.state.accessSearch,'Steve');assert.ok(count(h.content.innerHTML)>1);assert.match(h.content.innerHTML,/data-key="basilocked"/);
 assert.deepEqual(h.calls.selection.at(-1),['unlock-access-search',2,4]);
 assert.equal((h.content.innerHTML.match(/data-account-search type="search" value="Steve"/g)||[]).length,4);
 h.click({clearAccountFilter:'unlock-access-search'});assert.equal(count(h.content.innerHTML),13);assert.equal(h.calls.focus.at(-1),'unlock-access-search');assert.equal(h.state.accessSearch,'');assert.deepEqual(h.profile,before);
 h.input('access-search','Basilocked',9);assert.equal(count(h.content.innerHTML),1);
 h.click({route:'plan'});h.click({route:'account'});assert.equal(count(h.content.innerHTML),13);
});
test('Basilocked names its creature and exactly its three affected masters, including replacement names',()=>{
 const tags=unlockTags(d,'basilocked');
 assert.deepEqual(tags.filter(t=>t.kind==='creature').map(t=>t.label),['Basilisks']);
 assert.deepEqual(tags.filter(t=>t.kind==='master').map(t=>t.label),['Nieve / Steve','Konar quo Maten','Duradel / Kuradal']);
 const p=c.newCharacter(d,'Tags');for(const query of ['Steve','Kuradal','basilisk'])assert.match(rewardCards(d,p,query),/data-key="basilocked"/);
 const html=rewardCards(d,p,'basilocked');assert.equal((html.match(/class="reward-tag reward-tag--master"/g)||[]).length,3);assert.match(html,/reward-tag--creature/);assert.doesNotMatch(html,/Krystilia|Vannaka/);
});
test('every supported reward has tags, including multiple creatures, removal rewards and weighting rewards',()=>{
 for(const key of Object.keys(d.unlocks)){const tags=unlockTags(d,key);assert.ok(tags.some(t=>t.kind==='creature'),key);assert.ok(tags.some(t=>t.kind==='master'),key);assert.equal(new Set(tags.map(t=>t.kind+':'+t.label)).size,tags.length);}
 const wild=unlockTags(d,'wildy-more');assert.equal(wild.filter(t=>t.kind==='creature').length,4);assert.deepEqual(wild.filter(t=>t.kind==='master').map(t=>t.label),['Krystilia']);
 assert.deepEqual(unlockTags(d,'stop-the-wyvern').filter(t=>t.kind==='creature').map(t=>t.label),['Fossil island wyverns']);
 assert.deepEqual(unlockTags(d,'heavy-frost').filter(t=>t.kind==='master').map(t=>t.label),['Nieve / Steve','Duradel / Kuradal']);
});
test('tag derivation handles alternative requirements and weighting without granting ownership',()=>{
 const master={...d.masters[0],name:'<Test master>',tasks:[{...d.masters[0].tasks[0],id:'basilisks',requirements:[{kind:'any',label:'Alternate',items:[{kind:'unlock',key:'future',min:0,label:'Future'}]}],unlockWeight:{key:'other',weight:8}}]};
 const data={...d,masters:[master],unlocks:{future:'Future',other:'Other'}},p=c.newCharacter(d,'Future');
 for(const key of ['future','other'])assert.equal(unlockTags(data,key).filter(t=>t.kind==='master').length,1);
 const html=rewardCards(data,p,'Test master');assert.equal(count(html),2);assert.match(html,/&lt;Test master&gt;/);assert.doesNotMatch(html,/<Test master>/);assert.equal(p.unlocks.future,undefined);
});
test('filter controls escape untrusted query text and keep clear controls adjacent to their inputs',()=>{
 const html=filters.renderAccountFilter('<img src=x onerror=alert(1)>','unlock-access-search');assert.match(html,/&lt;img/);assert.doesNotMatch(html,/<img/);assert.match(html,/data-clear-account-filter="unlock-access-search"/);
 for(const value of ['','   '])assert.doesNotMatch(filters.renderAccountFilter(value,'access-search'),/data-clear-account-filter|Clear filter/);
});
