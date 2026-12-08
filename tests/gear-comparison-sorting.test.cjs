const test=require('node:test'),assert=require('node:assert/strict'),{buildSync}=require('esbuild');
const c=require('../.desktop-build/core.cjs');
function ui(file){const module={exports:{}};new Function('module','exports',buildSync({entryPoints:[file],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text)(module,module.exports);return module.exports;}
const table=ui('src/ui/gear-comparison-table.ts'),{renderGearComparison}=ui('src/ui/gear-inspector.ts');
const item=name=>{const i=c.itemForLabel(name);assert.ok(i,name);return i;};
function row(name,extra={}){const i=item(name);return {id:i.id,name:i.name,selected:false,owned:true,dps:5,aggregateDps:5,delta:0,prayer:i.bonuses.prayer,defence:0,defensive:i.defensive,reason:'fixture',...extra};}
function fixture(){return {slot:'shield',selectedId:item('Mirror shield').id,reason:'fixture',context:'fixture',notes:'fixture',rows:[row('Mirror shield',{selected:true,dps:2}),row('Dragon defender',{dps:10}),row('Mage\'s book',{dps:9})],outclassed:[]};}
test('default recommendation order is preserved until a header is selected; numeric sort includes the equipped row',()=>{
 const f=fixture(),original=JSON.stringify(f);
 assert.deepEqual(table.sortGearRows(f,f.rows),f.rows);assert.notEqual(table.sortGearRows(f,f.rows),f.rows);
 assert.deepEqual(table.sortGearRows(f,f.rows,{key:'dps',direction:'descending'}).map(r=>r.dps),[10,9,2]);
 assert.deepEqual(table.sortGearRows(f,f.rows,{key:'dps',direction:'ascending'}).map(r=>r.dps),[2,9,10]);assert.equal(JSON.stringify(f),original);
});
test('negative, missing and equal values sort predictably in both directions',()=>{
 const f=fixture();f.rows=[row('Mirror shield',{delta:-2}),row('Dragon defender',{delta:null,dps:null}),row('Mage\'s book',{delta:0}),row('Rune kiteshield',{delta:-2})];
 for(const [direction,expected]of [['ascending',[-2,-2,0,null]],['descending',[0,-2,-2,null]]]){
  const rows=table.sortGearRows(f,f.rows,{key:'delta',direction});assert.deepEqual(rows.map(r=>r.delta),expected);assert.ok(rows.findIndex(r=>r.id===item('Mirror shield').id)<rows.findIndex(r=>r.id===item('Rune kiteshield').id));
 }
});
test('attack bonuses come from the selected item, adding ammunition only for weapon pairings',()=>{
 const f=fixture();for(const r of f.rows)for(const key of ['stab','slash','crush','magic','ranged'])assert.equal(table.gearAttackBonus(f,r,key),item(r.name).offensive[key]);
 const weapon=item('Dark bow'),ammo=item('Seeking amethyst arrow'),r=row(weapon.name,{ammoId:ammo.id});
 assert.equal(table.gearAttackBonus({...f,slot:'weapon'},r,'ranged'),weapon.offensive.ranged+ammo.offensive.ranged);
 assert.equal(table.gearAttackBonus({...f,slot:'shield'},r,'ranged'),weapon.offensive.ranged);
});
test('sort supports accuracy, strength, magic damage, prayer, defence, stack DPS and names',()=>{
 const f=fixture();
 for(const key of ['attack:stab','bonus:str','bonus:magic_str','prayer','defence:magic']){
  const result=table.sortGearRows(f,f.rows,{key,direction:'descending'});const value=r=>key==='prayer'?r.prayer:key.startsWith('attack:')?item(r.name).offensive[key.slice(7)]:key.startsWith('defence:')?r.defensive[key.slice(8)]:item(r.name).bonuses[key.slice(6)];
  assert.ok(result.every((r,index)=>!index||value(result[index-1])>=value(r)),key);
 }
 f.rows[0].aggregateDps=12;f.rows[1].aggregateDps=30;f.rows[2].aggregateDps=9;assert.deepEqual(table.sortGearRows(f,f.rows,{key:'aggregateDps',direction:'descending'}).map(r=>r.aggregateDps),[30,12,9]);
 const names=table.sortGearRows(f,f.rows,{key:'name',direction:'ascending'}).map(r=>r.name);assert.deepEqual(names,[...names].sort((a,b)=>a.localeCompare(b)));
});
test('header directions toggle, numeric columns start descending, item names start ascending and unknown keys are ignored',()=>{
 const first=table.nextGearSort(undefined,'dps');assert.deepEqual(first,{key:'dps',direction:'descending'});
 const second=table.nextGearSort(first,'dps');assert.deepEqual(second,{key:'dps',direction:'ascending'});assert.deepEqual(table.nextGearSort(second,'dps'),first);
 assert.deepEqual(table.nextGearSort(second,'name'),{key:'name',direction:'ascending'});assert.equal(table.nextGearSort(first,'__proto__'),first);
});
test('headers expose native sort buttons, distinct attack and defence names, selected direction and reset',()=>{
 const html=renderGearComparison(fixture(),true,{showAttacks:true,showDefences:true,sort:{key:'attack:magic',direction:'descending'}});
 assert.match(html,/Show individual attack bonuses/);assert.match(html,/<input type="checkbox" data-gear-attacks checked>/);
 for(const type of ['stab','slash','crush','magic','ranged'])assert.ok(html.includes('data-gear-sort="attack:'+type+'"'));
 assert.match(html,/class="gear-attack-column" aria-sort="descending"><button data-gear-sort="attack:magic" aria-label="Sort by Magic attack bonus"/);
 assert.match(html,/aria-label="Sort by Magic defence bonus"/);assert.match(html,/data-gear-sort-reset/);assert.match(html,/Shown setup/);
});
test('warnings follow their item during sorting and span only visible columns',()=>{
 const f=fixture();f.rows[1].equipmentWarnings=['Specific protection warning'];const display={showAttacks:true,showDefences:true,sort:{key:'dps',direction:'descending'}};
 const html=table.gearTable(f,f.rows,true,false,display);assert.ok(html.indexOf('data-gear-pick="'+item('Dragon defender').id+'"')<html.indexOf('Specific protection warning'));assert.ok(html.indexOf('Specific protection warning')<html.indexOf('data-gear-pick="'+item("Mage's book").id+'"'));
 const headers=(html.match(/<th[ >]/g)||[]).length,colspan=Number(html.match(/colspan="(\d+)"/)[1]);assert.equal(colspan,headers);
 const hidden=table.gearTable(f,f.rows,true,false,{sort:display.sort});assert.equal(Number(hidden.match(/colspan="(\d+)"/)[1]),headers-10);
});
test('strict-upgrade and required-equipment filters remain in force while sorting both lists',()=>{
 const f=fixture();f.rows[1].requiresEquipmentOverride=true;f.outclassed=[row('Rune kiteshield',{dps:1}),row('Adamant kiteshield',{dps:3})];
 const hidden=renderGearComparison(f,true,{sort:{key:'dps',direction:'descending'}});assert.ok(!hidden.includes('data-gear-pick="'+item('Dragon defender').id+'"'));
 const shown=renderGearComparison(f,true,{showEquipmentOverrides:true,sort:{key:'dps',direction:'descending'}});assert.ok(shown.includes('data-gear-pick="'+item('Dragon defender').id+'"'));assert.ok(shown.indexOf('Adamant_kiteshield')<shown.indexOf('Rune_kiteshield'));assert.match(shown,/outclassed-gear/);
});
