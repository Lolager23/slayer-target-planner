const test=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs'),g=require('../.desktop-build/guide.cjs');
function ui(file){const m={exports:{}},source=buildSync({entryPoints:['src/ui/'+file+'.ts'],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text;new Function('module','exports',source)(m,m.exports);return m.exports;}
const {bankRows,bankSuggestions}=ui('bank-items'),{bankPage,bankViewAction,renderBankEquipment}=ui('bank-equipment');
const view=()=>({query:'',group:false,kind:'auto',previews:[],levels:null,account:null});
const item=name=>{const value=c.itemForLabel(name);assert.ok(value,name);return value;};
function profile(names=[]){const p=c.maxedProfile(c.catalogue);p.assumeAllGear=false;p.bank=c.emptyBank();for(const name of names)p.bank.manual[item(name).id]=1;return p;}
function largeBank(){const p=profile();for(const [n,i] of c.availableItems({...p,assumeAllGear:true}).slice(0,250).entries())p.bank.manual[i.id]=n+1;return p;}

test('bank table sorts the full filtered dataset before pagination and reaches every row',()=>{
 const p=largeBank(),state=view();bankViewAction(state,'size','10');let page=bankPage(p,state);assert.ok(page.count>80);assert.equal(page.rows.length,10);
 const seen=[];for(let n=0;n<page.pages;n++){bankViewAction(state,'page',String(n));seen.push(...bankPage(p,state).rows.map(row=>row.item.id));}
 assert.equal(seen.length,page.count);assert.equal(new Set(seen).size,page.count);
 bankViewAction(state,'sort','quantity');const ascending=bankPage(p,state);bankViewAction(state,'sort','quantity');const descending=bankPage(p,state);
 assert.ok(ascending.rows[0].quantity<descending.rows[0].quantity);assert.equal(state.page,0);assert.ok(descending.rows.every((row,n,rows)=>!n||rows[n-1].quantity>=row.quantity));
});

test('filters reset pagination, page size is bounded and sorting never edits a character',()=>{
 const p=largeBank(),before=JSON.stringify(p),state=view();bankViewAction(state,'sort','name');assert.equal(state.descending,true);bankViewAction(state,'page','900');const end=bankPage(p,state);assert.equal(end.page,end.pages-1);
 assert.equal(bankViewAction(state,'size','0'),false);assert.equal(bankViewAction(state,'size','100'),true);assert.ok(bankPage(p,state).rows.length<=100);
 bankViewAction(state,'slot','weapon');assert.ok(bankPage(p,state).rows.every(row=>row.item.slot==='weapon'));
 bankViewAction(state,'filter','no such gear');const empty=bankPage(p,state);assert.equal(empty.count,0);assert.equal(empty.page,0);assert.equal(empty.pages,1);
 for(const key of ['name','slot','manual','requirements'])bankViewAction(state,'sort',key);assert.equal(JSON.stringify(p),before);
});

test('bank and add picker omit non-combat, historical and unusable gear but keep protection and ammo',()=>{
 const p=profile(['Black partyhat','Lumberjack top','Abyssal whip','Facemask','Atlatl dart','Cooking gauntlets','Barrows gloves']);p.bank.manual[4223]=1;p.bank.manual[11908]=1;
 const names=bankRows(p).rows.map(row=>row.item.name);for(const name of ['Black partyhat','Lumberjack top'])assert.ok(!names.includes(name));
 for(const name of ['Abyssal whip','Facemask','Atlatl dart','Barrows gloves','Cooking gauntlets'])assert.ok(names.includes(name),name);
 assert.equal(bankSuggestions(p,'partyhat').length,0);assert.equal(bankSuggestions(p,'historical').length,0);assert.equal(bankSuggestions(p,'Cooking gauntlets').length,1);
 assert.ok(!c.availableItems(p).some(i=>/historical|partyhat|Lumberjack/.test(i.name)));assert.equal(p.bank.manual[4223],1);
});

test('an unavailable upgrade cannot hide useful gear and stat trade-offs remain visible',()=>{
 const p=profile(['Adamant platebody','Rune platebody']);p.levels.defence=30;
 assert.ok(bankRows(p).rows.some(row=>row.item.name==='Adamant platebody'));p.levels.defence=40;
 assert.ok(!bankRows(p).rows.some(row=>row.item.name==='Adamant platebody'));
 const zero=item('Adamant platebody').id;c.setManualQuantity(p.bank,zero,0);assert.ok(bankRows(p).rows.some(row=>row.item.id===zero&&row.quantity===0));
});

test('charge aliases share one search result and aggregate counts without repairing broken gear',()=>{
 const p=profile();p.bank.snapshots.bank=c.parseBankImport(JSON.stringify({kind:'bank',items:[{id:1706,quantity:2},{id:1712,quantity:3},{id:4868,quantity:1},{id:4870,quantity:2},{id:4872,quantity:1},{id:11908,quantity:1}]})).snapshot;
 const results=bankSuggestions(p,'Amulet of glory');assert.equal(results.filter(i=>i.name==='Amulet of glory').length,1);
 const rows=bankRows(p).rows;assert.equal(rows.find(r=>r.item.name==='Amulet of glory').quantity,5);assert.equal(rows.find(r=>r.item.name==="Ahrim's robetop").quantity,3);
 assert.ok(!rows.some(r=>r.item.id===4872||r.item.id===11908));assert.ok(c.availableItems(p).some(i=>i.id===1704));
 assert.equal(bankSuggestions(p,'1712')[0].id,1704);
});

test('group charge quantities, zero overrides and clearing use the same canonical identity',()=>{
 const p=profile();p.bank.snapshots.group_storage={items:{1706:2,1712:3},label:'group',account:null,at:null};p.bank.groupManual[1712]=4;
 assert.equal(c.groupQuantities(p.bank)[1704],4);c.setManualQuantity(p.bank,1706,0,true);assert.deepEqual(p.bank.groupManual,{'1704':0});
 assert.equal(bankRows(p,true).rows.find(r=>r.item.id===1704).quantity,0);c.setManualQuantity(p.bank,1712,undefined,true);assert.equal(c.groupQuantities(p.bank)[1704],5);
 const before=JSON.stringify(p.bank);assert.throws(()=>c.setManualQuantity(p.bank,1704,2147483648));assert.equal(JSON.stringify(p.bank),before);
});

test('full and partially charged tridents share a row and old saved partial-charge choices remain usable',()=>{
 const p=profile();p.bank.snapshots.bank=c.parseBankImport(JSON.stringify({kind:'bank',items:[{id:11905,quantity:1},{id:11907,quantity:2},{id:11908,quantity:1}]})).snapshot;
 const tridents=bankSuggestions(p,'Trident of the Seas').filter(i=>i.name==='Trident of the Seas');assert.equal(tridents.length,1);
 assert.equal(bankRows(p).rows.find(row=>row.item.name==='Trident of the Seas').quantity,3);
 p.gearOverrides={hellhound:{magic:{weapon:11907}}};const before=JSON.stringify(p),record=g.GUIDE.records.hellhound,state={...g.defaultGuideState(),variantId:'hellhound',formId:record.defaultForm,approach:'magic-tank'},form=g.guideForm(record,state);
 const result=c.bestOwnedGear(p,record,form,state);assert.ok(result.supported,result.reason);assert.equal(result.loadout.weapon,c.equipmentItem(11907).id);assert.equal(JSON.stringify(p),before);
});

test('charge states with different combat stats are preserved rather than silently upgraded',()=>{
 const p=profile();p.bank.manual[11284]=1;const rows=bankRows(p).rows;assert.equal(rows.length,1);assert.equal(rows[0].item.id,11284);
 assert.equal(c.availableItems(p)[0].defensive.stab,20);assert.equal(bankSuggestions(p,'Dragonfire shield').length,2);
});

test('irrelevant items do not invalidate combat identity and an intentional downgrade still calculates',()=>{
 const p=profile(['Abyssal whip','Adamant platebody','Rune platebody']),identity=c.combatIdentity(p);p.bank.manual[item('Black partyhat').id]=1;p.bank.manual[4223]=1;assert.equal(c.combatIdentity(p),identity);
 const record=g.GUIDE.records.hellhound,state={...g.defaultGuideState(),variantId:'hellhound',formId:record.defaultForm,approach:'melee-tank'},form=g.guideForm(record,state);
 assert.equal(c.bestOwnedGear(p,record,form,state).loadout.body,item('Rune platebody').id);
 p.gearOverrides={hellhound:{melee:{body:item('Adamant platebody').id}}};assert.equal(c.bestOwnedGear(p,record,form,state).loadout.body,item('Adamant platebody').id);
 p.gearOverrides.hellhound.melee.weapon=4223;assert.equal(c.bestOwnedGear(p,record,form,state).loadout.weapon,item('Abyssal whip').id);
});

test('single page banks keep sorting and row size while hiding both pagers',()=>{
 for(const p of [profile(),profile(['Abyssal whip'])]){
  const html=renderBankEquipment(p,view());
  assert.doesNotMatch(html,/data-bank-page=|bank-pagination/);
  assert.match(html,/bank-page-size/);assert.match(html,/bank-sort-quantity/);
 }
 const state={...view(),pageSize:10,filter:'Abyssal whip'};
 assert.doesNotMatch(renderBankEquipment(largeBank(),state),/data-bank-page=/);
});

test('bank markup has accessible sorting, page controls, icon buttons and a bounded scrolling picker',()=>{
 const p=largeBank(),state={...view(),query:'rune'};const html=renderBankEquipment(p,state);
 assert.match(html,/data-bank-sort="quantity"/);assert.match(html,/aria-sort="ascending"/);assert.match(html,/id="bank-page-size"/);assert.match(html,/data-bank-page=/);
 assert.match(html,/id="bank-search-results"/);assert.match(html,/<button[^>]*data-bank-add="\d+"[^>]*><span class="owned-item-icon"/);for(const match of html.matchAll(/<button data-bank-add[^>]*>([\s\S]*?)<\/button>/g))assert.doesNotMatch(match[1],/<a\b/);
});
