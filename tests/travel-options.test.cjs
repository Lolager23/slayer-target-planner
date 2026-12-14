const test=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs'),d=c.catalogue;
function ui(file){const code=buildSync({entryPoints:[file],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text,m={exports:{}};new Function('module','exports',code)(m,m.exports);return m.exports;}
const {renderTravelSettings}=ui('src/ui/travel.ts'),{renderCharacterSetup}=ui('src/ui/character-setup.ts');
const {locationTravel}=ui('src/guide/travel.ts');
const {travelIdentity}=ui('src/state/travel.ts');
const teleport=id=>c.TELEPORTS.find(t=>t.id===id);
const bank=items=>c.parseBankImport(JSON.stringify({kind:'bank',items:items.map(([id,quantity])=>({id,quantity}))}));
const fresh=()=>c.newCharacter(d,'Travel QA');

test('DLP unlock is assumed at the Sailing threshold, without a separate confirmation',()=>{
 const p=fresh();p.quests['Fairytale II - Cure a Queen']=2;const dlp=teleport('fairy-dlp');
 const {HARD_AREAS}=ui('src/rules/hard-areas.ts');assert.equal(dlp.skillGrant.min,HARD_AREAS.find(r=>r.name==='Grimstone').skills.sailing);
 for(const sailing of [undefined,null,86]){p.levels.sailing=sailing;assert.equal(c.teleportState(p,dlp).enabled,false);}
 const before=travelIdentity(p);
 for(const sailing of [87,88,99]){p.levels.sailing=sailing;const state=c.teleportState(p,dlp);assert.equal(state.enabled,true);assert.equal(state.automatic,true);assert.match(state.reason,/assumed from 87 sailing/);}
 assert.notEqual(travelIdentity(p),before);assert.equal(p.travel,undefined,'derivation does not write a manual or learned unlock');
 assert.ok(locationTravel('Grimstone Dungeon',p,[]).find(r=>r.name==='Fairy ring DLP').available);
});

test('a level import automatically resolves DLP and removes its unanswered setup card',()=>{
 const p=fresh();p.quests['Fairytale II - Cure a Queen']=2;p.setup.step=5;
 assert.match(renderCharacterSetup(d,p,null),/data-teleport-toggle="fairy-dlp"/);
 const stats=Object.fromEntries(['attack','strength','defence','hitpoints','ranged','magic','prayer'].map(skill=>[skill,{real_level:80}]));stats.sailing={real_level:87};
 const preview=c.parseAccountExports(d,[{name:'character.json',text:JSON.stringify({account_name:'DLP QA',stats})}]);
 const q=c.applyAccountExports(d,p,preview,'2026-12-04T12:00:00Z');assert.equal(q.levels.sailing,87);assert.equal(c.teleportState(q,teleport('fairy-dlp')).enabled,true);
 assert.doesNotMatch(renderCharacterSetup(d,q,null),/data-teleport-toggle="fairy-dlp"/);assert.match(renderTravelSettings(q,true),/data-teleport-toggle="fairy-dlp"/);
});

test('DLP derivation respects explicit No and still requires the fairy-ring network',()=>{
 const p=fresh();p.levels.sailing=87;p.quests['Fairytale II - Cure a Queen']=2;
 c.setTeleport(p,'fairy-dlp',false);assert.equal(c.teleportState(p,teleport('fairy-dlp')).enabled,false);assert.equal(locationTravel('Grimstone Dungeon',p,[]).find(r=>r.name==='Fairy ring DLP').available,false);
 const copy=c.importProfiles(d,c.exportProfiles([p],p.id)).profiles[0];assert.equal(copy.travel.overrides['fairy-dlp'],false);
 delete copy.travel.overrides['fairy-dlp'];assert.equal(c.teleportState(copy,teleport('fairy-dlp')).enabled,true);
 copy.quests['Fairytale II - Cure a Queen']=0;assert.equal(c.teleportState(copy,teleport('fairy-dlp')).blocked,true);assert.equal(locationTravel('Grimstone Dungeon',copy,[]).find(r=>r.name==='Fairy ring DLP').available,false);
});

test('BJQ is not a selectable OSRS teleport or a recommended route, even with legacy flags',()=>{
 const p=c.maxedProfile(d);p.travel={overrides:{'fairy-bjq':true},learned:['fairy-bjq']};
 assert.equal(teleport('fairy-bjq'),undefined);assert.throws(()=>c.setTeleport(p,'fairy-bjq',true),/Unknown teleport/);
 assert.doesNotMatch(renderTravelSettings(p,true),/BJQ|fairy-bjq/);p.setup={version:2,step:5,complete:false,imports:[],tutorial:'pending'};assert.doesNotMatch(renderCharacterSetup(d,p,null,true),/BJQ|fairy-bjq/);
 for(const record of Object.values(g.GUIDE.records)){
  const s={...g.defaultGuideState(),variantId:record.id,formId:record.defaultForm};
  for(const location of g.rankLocations(record,g.guideForm(record,s),s,p))assert.doesNotMatch(JSON.stringify([location.travel,location.fastRoute,location.travelOptions?.map(r=>[r.name,r.steps,r.methods])]),/\bBJQ\b|fairy-bjq/,record.name+' / '+location.name);
 }
});

test('Ancient Cavern uses the Outpost and whirlpool, preserving its actual entrance gate',()=>{
 const p=c.maxedProfile(d);p.id='cavern-travel';p.travel={overrides:{games:false},learned:[]};
 let routes=locationTravel('Ancient Cavern',p,[]);assert.equal(routes[0].name,'Baxtorian Falls whirlpool');assert.ok(routes[0].available);assert.match(routes[0].steps.join(' '),/whirlpool.*Barbarian Training/);
 c.setTeleport(p,'games',true);routes=locationTravel('Ancient Cavern',p,[]);assert.match(routes[0].name,/Games necklace.*Barbarian Outpost/);assert.ok(routes[0].available);assert.match(routes[0].steps.join(' '),/south.*whirlpool/);
 p.quests['Dragon Slayer II']=0;p.quests['Barbarian Training']=0;p.levels.firemaking=34;assert.ok(locationTravel('Ancient Cavern',p,[]).every(r=>!r.available));
});

test('CIS uses the general fairy-ring network without a second paid unlock',()=>{
 const p=fresh();p.quests['Fairytale II - Cure a Queen']=2;p.travel={overrides:{'fairy-cis':false},learned:[]};
 assert.equal(teleport('fairy-cis'),undefined);assert.doesNotMatch(renderTravelSettings(p,true),/fairy-cis|paying to activate/);
 const route=locationTravel('Dark Altar',p,[]).find(r=>r.name==='Fairy ring CIS');assert.ok(route.available);assert.deepEqual(route.methods,['fairy-rings']);
});

test('retired fairy choices migrate without losing valid travel settings or other character data',()=>{
 const p=fresh();p.points=123;p.bank=c.emptyBank();p.bank.manual['4151']=2;p.travel={overrides:{'fairy-bjq':true,'fairy-cis':false,games:false,'slayer-eternal':true},learned:['fairy-bjq','fairy-cis','slayer-eternal']};
 const before=JSON.stringify(p),copy=c.importProfiles(d,c.exportProfiles([p],p.id)).profiles[0];assert.equal(JSON.stringify(p),before);assert.deepEqual(copy.travel,{overrides:{games:false,'slayer-eternal':true},learned:['slayer-eternal']});assert.equal(copy.points,123);assert.deepEqual(copy.bank,p.bank);assert.deepEqual(copy.setup,p.setup);
 assert.deepEqual(c.importProfiles(d,c.exportProfiles([copy],copy.id)).profiles[0],copy);
 p.travel.overrides['not-a-real-teleport']=true;assert.throws(()=>c.validateProfile(d,p),/Invalid travel/);delete p.travel.overrides['not-a-real-teleport'];p.travel.overrides['fairy-bjq']='yes';assert.throws(()=>c.validateProfile(d,p),/Invalid travel/);
});

test('bank import preserves only allowlisted travel evidence separately from equipment and excludes placeholders',()=>{
 const parsed=c.parseBankImport(JSON.stringify({kind:'bank',items:[{id:19564,quantity:1},{id:6099,quantity:2},{id:4151,quantity:1},{id:995,quantity:999},{id:23946,quantity:0},{id:13249,quantity:5,placeholder:true}]}));
 assert.deepEqual(parsed.snapshot.items,{4151:1});assert.deepEqual(parsed.snapshot.travelItems,{19564:1,6099:2});assert.equal(parsed.snapshot.travelItems[995],undefined);
 const p=c.applyBankSnapshots(fresh(),[parsed],null,null,false),copy=c.importProfiles(d,c.exportProfiles([p],p.id)).profiles[0];assert.deepEqual(copy.bank,p.bank);
 assert.throws(()=>c.validateBank({...p.bank,snapshots:{bank:{...parsed.snapshot,travelItems:{995:1}}}}),/teleport/);
});
test('quest rewards grant reclaimable teleports while charged crystals require both the destination and stock',()=>{
 const p=fresh();p.quests['Monkey Madness II']=2;p.quests['Song of the Elves']=2;
 assert.ok(c.teleportState(p,teleport('seed-pod')).enabled);assert.equal(c.teleportState(p,teleport('crystal')).enabled,false);assert.equal(c.teleportState(p,teleport('eternal-crystal')).enabled,false);
 const q=c.applyBankSnapshots(p,[bank([[6103,1]])],null,null,false);assert.ok(c.teleportState(q,teleport('crystal')).enabled);assert.equal(c.teleportState(q,teleport('eternal-crystal')).enabled,false);
 q.quests['Song of the Elves']=0;assert.ok(c.teleportState(q,teleport('crystal')).blocked);assert.throws(()=>c.setTeleport(q,'crystal',true),/Song of the Elves/);q.quests['Song of the Elves']=1;assert.ok(c.teleportState(q,teleport('crystal')).blocked);q.quests['Fairytale II - Cure a Queen']=1;assert.equal(c.teleportState(q,teleport('fairy-rings')).blocked,false);
});
test('unlimited confirmations disappear, consumables stay visible and manual No overrides bank detection',()=>{
 const p=fresh();p.quests['Monkey Madness II']=2;let html=renderTravelSettings(p);
 assert.doesNotMatch(html,/data-teleport-toggle="seed-pod"/);assert.match(renderTravelSettings(p,true),/data-teleport-toggle="seed-pod"/);
 const q=c.applyBankSnapshots(p,[bank([[13249,10]])],null,null,false);assert.ok(c.teleportState(q,teleport('key-master')).enabled);assert.match(renderTravelSettings(q),/data-teleport-toggle="key-master"/);
 c.setTeleport(q,'key-master',false);assert.equal(c.teleportState(q,teleport('key-master')).enabled,false);delete q.travel.overrides['key-master'];assert.ok(c.teleportState(q,teleport('key-master')).enabled);
 c.setTeleport(q,'slayer-eternal',true);assert.doesNotMatch(renderTravelSettings(q),/data-teleport-toggle="slayer-eternal"/);
});
test('permanent imported evidence persists while consumed stock is replaced on the next import',()=>{
 const p=c.applyBankSnapshots(fresh(),[bank([[21268,1],[13249,10]])],null,null,false);assert.ok(c.teleportState(p,teleport('slayer-eternal')).enabled);
 const q=c.applyBankSnapshots(p,[bank([])],null,null,false);assert.ok(c.teleportState(q,teleport('slayer-eternal')).enabled);assert.equal(c.teleportState(q,teleport('key-master')).enabled,false);
 assert.ok(c.teleportState(c.importProfiles(d,c.exportProfiles([q],q.id)).profiles[0],teleport('slayer-eternal')).enabled);
});
test('group travel stock is optional and another account cannot overwrite personal travel evidence',()=>{
 const p=fresh(),preview=c.parseBankImport(JSON.stringify({kind:'group_storage',items:[{id:13249,quantity:2}]}));
 let q=c.applyBankSnapshots(p,[preview],null,null,false);assert.equal(c.teleportState(q,teleport('key-master')).enabled,false);q.bank.includeGroup=true;assert.ok(c.teleportState(q,teleport('key-master')).enabled);
 q.bank.account='One';assert.throws(()=>c.applyBankSnapshots(q,[{...bank([[13249,1]]),snapshot:{...bank([]).snapshot,account:'Two'}}],null,null,false),/different accounts/);
});
test('new travel quests survive quest imports and automatic detection respects manual quest overrides',()=>{
 const p=fresh(),preview=c.parseQuestImport(d,JSON.stringify({quests:[{name:'Tree Gnome Village',state:'FINISHED'},{name:'Monkey Madness II',state:'FINISHED'}]}));
 const q=c.applyQuestImport(d,p,preview,true,'2026-11-22');assert.ok(c.teleportState(q,teleport('spirit-trees')).enabled);assert.ok(c.teleportState(q,teleport('seed-pod')).enabled);
 q.quests['Monkey Madness II']=0;assert.equal(c.teleportState(q,teleport('seed-pod')).enabled,false);
});
test('location routes rank usable teleports first and preserve individual destination requirements',()=>{
 const p=fresh();p.quests['Song of the Elves']=2;let routes=locationTravel('Iorwerth Dungeon',p,['Walk to the entrance']);assert.equal(routes[0].name,'Ordinary approach');
 c.setTeleport(p,'eternal-crystal',true);routes=locationTravel('Iorwerth Dungeon',p,[]);assert.match(routes[0].name,/Eternal crystal/);assert.ok(routes[0].available);
 p.quests['Architectural Alliance']=0;
 const heart=()=>locationTravel('Catacombs of Kourend',p,[]).find(r=>r.name==='Xeric’s Heart');
 assert.equal(heart().available,false);c.setTeleport(p,'xeric',true);assert.ok(heart().available);
 c.setTeleport(p,'xeric',false);c.setTeleport(p,'mounted-xeric',true);assert.equal(heart().available,false);
 assert.ok(locationTravel('Catacombs of Kourend',p,[]).find(r=>r.methods.includes('mounted-xeric')).available);
 assert.doesNotMatch(renderTravelSettings(p,true),/Architectural Alliance|data-teleport-toggle="xeric-heart"/);
 p.quests['Song of the Elves']=0;assert.equal(locationTravel('Iorwerth Dungeon',p,[]).find(r=>/Eternal crystal/.test(r.name)).available,false);
});
test('Xeric’s Heart follows the charged talisman and forgets spent charges',()=>{
 const load=(p,id)=>c.applyBankSnapshots(p,[bank([[id,1]])],null,null,false);
 const charged=load(fresh(),13393),inert=load(charged,13392);
 assert.equal(c.teleportState(charged,teleport('xeric-heart')).enabled,true);
 assert.equal(c.teleportState(inert,teleport('xeric-heart')).enabled,false);
 assert.equal(locationTravel('Catacombs of Kourend',inert,[]).find(r=>r.methods.includes('xeric')).available,false);
});
test('A Taste of Hope grants the permanent medallion, while Darkmeyer needs Sins of the Father too',()=>{
 const preview=c.parseQuestImport(d,JSON.stringify({quests:[{name:'A Taste of Hope',state:'FINISHED'},{name:'Sins of the Father',state:'NOT_STARTED'}]}));
 const p=c.applyQuestImport(d,fresh(),preview,true,'2026-12-14'),medallion=teleport('drakan');
 const route=()=>locationTravel('Darkmeyer',p,[]).find(r=>r.methods.includes('drakan'));
 assert.equal(medallion.kind,'permanent');assert.equal(c.teleportState(p,medallion).enabled,true);
 const old=c.clone(p);delete old.questImport.states['A Taste of Hope'];
 const migrated=c.importProfiles(d,c.exportProfiles([old],old.id)).profiles[0];
 assert.equal(c.teleportState(migrated,medallion).enabled,true);assert.equal(c.questState(migrated,'Sins of the Father'),0);
 assert.equal(route().available,false);p.quests['Sins of the Father']=2;assert.equal(route().available,true);
 p.quests['A Taste of Hope']=1;assert.equal(route().available,false);
 assert.ok(c.teleportState(c.applyBankSnapshots(p,[bank([[22400,1]])],null,null,false),medallion).blocked);
});
test('uncharged lyres no longer grant routes and old stock loads without the invalid travel evidence',()=>{
 const p=fresh();p.quests['The Fremennik Trials']=2;
 const route=q=>locationTravel('Fremennik Slayer Dungeon',q,[]).find(r=>r.methods.includes('lyre'));
 const uncharged=c.applyBankSnapshots(p,[bank([[3690,1]])],null,null,false);
 assert.equal(route(uncharged).available,false);assert.equal(c.travelStock(uncharged)[3690],undefined);
 uncharged.bank.snapshots.bank.travelItems={3690:1,13249:2};
 const saved=c.importProfiles(d,c.exportProfiles([uncharged],uncharged.id)).profiles[0];
 assert.deepEqual(saved.bank.snapshots.bank.travelItems,{13249:2});assert.equal(route(saved).available,false);
 assert.equal(route(c.applyBankSnapshots(saved,[bank([[3691,1]])],null,null,false)).available,true);
});
test('group-only unlimited teleports never become a permanent personal unlock',()=>{
 const p=fresh();p.bank=c.emptyBank();p.bank.includeGroup=true;
 const group=items=>c.parseBankImport(JSON.stringify({kind:'group_storage',items}));
 const q=c.applyBankSnapshots(p,[group([{id:19707,quantity:1}])],null,null,false);
 const available=player=>c.teleportState(player,teleport('glory')).enabled;
 assert.equal(available(q),true);
 const saved=c.importProfiles(d,c.exportProfiles([q],q.id)).profiles[0];
 saved.bank.includeGroup=false;assert.equal(available(saved),false);
 saved.bank.includeGroup=true;assert.equal(available(saved),true);
 assert.equal(available(c.applyBankSnapshots(saved,[group([])],null,null,false)),false);
});
test('eternal glory survives gear grouping, reload and later empty stock while ordinary glory needs charges',()=>{
 for(const [id,enabled]of [[1704,false],[1712,true],[19707,true]]){
  const p=c.applyBankSnapshots(fresh(),[bank([[id,1]])],null,null,false);
  const route=q=>locationTravel('Kalphite Cave',q,[]).find(r=>r.methods.includes('glory'));
  assert.equal(route(p).available,enabled);
  if(enabled)assert.equal(p.bank.snapshots.bank.travelItems[id],1);
  const saved=c.importProfiles(d,c.exportProfiles([p],p.id)).profiles[0];
  const refreshed=c.applyBankSnapshots(saved,[bank([])],null,null,false);
  assert.equal(route(refreshed).available,id===19707);
  c.setTeleport(refreshed,'glory',false);assert.equal(route(refreshed).available,false);
 }
});
test('Kalphite cards show multiple practical routes and only PvP locations carry red PvP labels',()=>{
 const p=c.maxedProfile(d),record=g.GUIDE.records['kalphite-worker'],state={...g.defaultGuideState(),variantId:record.id,assignmentId:'kalphite',formId:record.defaultForm},form=g.guideForm(record,state);
 const routes=g.rankLocations(record,form,state,p);const cave=routes.find(r=>/Kalphite Cave/.test(r.name));assert.ok(cave.travelOptions.some(r=>/Desert amulet/.test(r.name)));assert.equal(cave.cannon,true);assert.ok(cave.travelOptions.filter(r=>!r.methods.length).every(r=>r.source.endsWith('/Kalphite_Cave')));
 // Render with the same module instance so the chosen creature is retained.
 const page=ui('src/ui/creature-guide.ts');Object.assign(page.guideState,state);const html=page.renderCreatureGuide(d,p);
 assert.match(html,/Best ways to get here/);assert.doesNotMatch(html,/Non-Wilderness listing|No Wilderness PvP|PvP status unconfirmed/);assert.doesNotMatch(html,/class="badge pvp-warning"/);
 Object.assign(page.guideState,{variantId:'revenant-cyclops',assignmentId:'revenants',formId:g.GUIDE.records['revenant-cyclops'].defaultForm});assert.match(page.renderCreatureGuide(d,p),/class="badge pvp-warning"/);
});
test('the seven-step wizard places travel after access and hides known unmet area or teleport gates',()=>{
 const p=fresh();p.setup.step=4;p.quests['Song of the Elves']=0;p.quests['Sins of the Father']=0;p.quests['Monkey Madness II']=0;
 let html=renderCharacterSetup(d,p,null,true);assert.doesNotMatch(html,/data-key="location:Prifddinas"|data-key="location:Darkmeyer"/);
 p.setup.step=5;html=renderCharacterSetup(d,p,null);assert.match(html,/<h2>Travel options<\/h2>/);assert.doesNotMatch(html,/data-teleport-toggle="seed-pod"|data-teleport-toggle="crystal"/);assert.match(html,/Step 6 of 7/);
 assert.ok(!c.setupUnanswered(d,p).areas.includes('location:Prifddinas'));p.setup.step=6;assert.match(renderCharacterSetup(d,p,null),/Finish &amp;|Finish & start first hunt/);
});
test('hard quest and skill facts own access; restricted mode can deny but never grant a locked gate',()=>{
 const {accessFactFilter}=ui('src/rules/access.ts');assert.equal(accessFactFilter('location:Prifddinas'),'Song of the Elves');assert.equal(accessFactFilter('location:Charred Dungeon'),'');
 const p=fresh();p.access['location:Prifddinas']=1;p.quests['Song of the Elves']=0;assert.equal(c.resolveAccess('location:Prifddinas',p).value,0);
 p.quests['Song of the Elves']=2;p.access['location:Prifddinas']=0;assert.equal(c.resolveAccess('location:Prifddinas',p).value,1);
 p.restrictBasicAccess=true;assert.equal(c.resolveAccess('location:Prifddinas',p).value,0);c.setLocationAccess(p,'location:Prifddinas',true);assert.equal(c.resolveAccess('location:Prifddinas',p).value,1);
 p.quests['Song of the Elves']=0;assert.throws(()=>c.setLocationAccess(p,'location:Prifddinas',true),/quest or skill/);
 p.levels.sailing=59;p.access['location:Charred Dungeon']=1;assert.equal(c.resolveAccess('location:Charred Dungeon',p).value,0);p.levels.sailing=60;assert.equal(c.resolveAccess('location:Charred Dungeon',p).value,1);
 p.levels.agility=99;p.quests['Troll Stronghold']=0;assert.throws(()=>c.setLocationAccess(p,'location:Troll Stronghold (location)',true),/quest or skill/);assert.equal(accessFactFilter('location:Troll Stronghold (location)',p),'Troll Stronghold');p.quests['Troll Stronghold']=1;c.setLocationAccess(p,'location:Troll Stronghold (location)',true);assert.equal(c.resolveAccess('location:Troll Stronghold (location)',p).value,1);
});
test('old six-step setup progress migrates without losing character or account state',()=>{
 const p=fresh();p.setup={version:1,step:5,complete:false,imports:[],tutorial:'pending'};const q=c.validateProfile(d,p);assert.equal(q.setup.version,2);assert.equal(q.setup.step,5);
 p.setup.complete=true;assert.equal(c.validateProfile(d,p).setup.step,6);assert.deepEqual(c.validateProfile(d,p).bank,p.bank);
});
