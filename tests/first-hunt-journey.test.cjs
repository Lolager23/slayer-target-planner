const test=require('node:test'),assert=require('node:assert/strict');
const {buildSync}=require('esbuild');
const core=require('../.desktop-build/core.cjs'),data=core.catalogue;
const ui={exports:{}};
const source=buildSync({stdin:{contents:[
 'export * from "./src/ui/first-hunt"',
 'export * from "./src/ui/creature-guide"',
 'export * from "./src/ui/hunt-picker"',
 'export * from "./src/ui/timing-source"',
 'export * from "./src/ui/reward-views"'
].join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text;
new Function('module','exports','localStorage',source)(ui,ui.exports,{getItem:()=>null,setItem:()=>assert.fail('Practice should not write to the guide')});
const {renderFirstHunt,guideState,renderCreatureGuide,renderHuntPicker,renderAssignmentComparison,renderTargetTiming,timingSource}=ui.exports;

test('the selected practice master leads to an actionable skip frequency and a wait in hours',()=>{
 const p=core.practiceCharacter(data),plans=core.practicePlans(data,p);
 const step=i=>renderFirstHunt(data,p,plans,i,p.strategy,'konar');
 assert.match(step(2),/Konar[^<]*<\/strong> selected\. Continue to see/);
 const konar=plans.find(plan=>plan.master.id==='konar');
 // The partial assignment changes when default completion methods change.
 const partial=konar.rows.flatMap(r=>r.locationOutcomes?.map(o=>o.row)||[]).find(row=>row.skip>0&&row.skip<1);
 assert.ok(partial?.method.location,'Konar should have a partial skip at a specific location');
 assert.equal(step(5).match(/<li data-task="([^"]+)"/)?.[1],'waterfiends');
 const html=step(3);
 assert.ok(html.includes('Skip <strong>'+(partial.skip*100).toFixed(1)+'%</strong> of '+partial.name+' offers at '+partial.method.location+'.'));
 assert.match(html,/\d+ h \d+ min average wait/);
 assert.match(html,/Complete the rest/);
});
test('lesson eight keeps preparation and return links in practice, including travel requirements',()=>{
 const p=core.practiceCharacter(data),before=structuredClone(p);
 Object.assign(guideState,{variantId:'basilisk-knight',assignmentId:'basilisks',location:''});
 const html=renderFirstHunt(data,p,core.practicePlans(data,p),7,'funded','duradel');
 assert.match(html,/Practice points 470/);
 assert.match(html,/data-guide-jump="guide-owned-gear">Inspect practice gear/);
 assert.match(html,/data-guide-jump="tutorial-guide-start">Return to lesson 8/);
 assert.doesNotMatch(html,/data-(?:route|issue-route|compare-assignment|prepare-hunt|use-style)=/);
 assert.deepEqual(p,before);
 const live=renderCreatureGuide(data,p);
 assert.match(live,/data-route="bank"/);
 assert.match(live,/data-compare-assignment="basilisks"/);
 assert.doesNotMatch(live,/Return to lesson 8/);
});
test('the hunt emblem can receive focus again through the same key as its native selector',()=>{
 const p=core.practiceCharacter(data);
 p.goal.targets.push({assignmentId:'cave kraken',variantId:'kraken',priority:1});
 const html=renderHuntPicker(data,p);
 for(const i of [0,1]){
  assert.ok(html.includes('data-hunt-picker="'+i+'" data-picker-for="hunt-emblem:'+i+'"'));
  assert.ok(html.includes('data-picker-source="hunt-emblem:'+i+'"'));
 }
});
test('variant ordering puts the selected complete metric alongside the name while keeping costs editable',()=>{
 const p=core.practiceCharacter(data),aid='cave kraken';
 p.assumeAllGear=false;p.bank=core.emptyBank();
 p.economy={kraken:{lootGpPerKill:9800,suppliesGpPerKill:0,suppliesGpPerHour:0},'cave-kraken':{lootGpPerKill:1200,suppliesGpPerKill:0,suppliesGpPerHour:0}};
 const result=core.compareAssignment(data,p,aid,'duradel');
 const before=structuredClone(p);
 for(const [sort,key] of Object.entries({xp:'slayerXpPerHour',gold:'grossGpPerHour',profit:'netGpPerHour',kills:'killsPerHour'})){
  const html=renderAssignmentComparison(data,p,aid,'duradel','auto',result,sort);
  const top=[...result.rows].sort((a,b)=>b[key]-a[key])[0];
  assert.ok(Number.isFinite(top[key]),key);
  assert.ok(html.includes('data-current-hunt>Compare current hunt · Basilisk Knight'));
  assert.ok(html.indexOf('Loot values are partial')<html.indexOf('<table'));
  assert.ok(html.indexOf('How timing, Slayer XP')>html.indexOf('</table>'));
  const first=html.slice(html.indexOf('<tbody>'),html.indexOf('</tr>',html.indexOf('<tbody>')));
  assert.ok(first.includes('data-variant="'+top.variantId+'"'));
  assert.ok(first.includes('class="variant-rank">#1'));
  assert.ok(first.split('</td>')[1].includes('data-metric="'+sort+'"'));
  assert.ok(first.split('</td>')[1].includes(Math.round(top[key]).toLocaleString('en-GB')));
  assert.ok(first.indexOf('<details>')<first.indexOf('data-reward-field="suppliesGpPerKill"'));
 }
 assert.deepEqual(p,before);
});
test('the guide, hunt and comparison distinguish actual automatic, manual and provisional timing for one encounter',()=>{
 const p=core.maxedProfile(data),aid='ankou',vid='dark-ankou';
 p.assumeAllGear=false;p.bank=core.emptyBank();p.bank.manual[core.itemForLabel('Abyssal whip').id]=1;
 p.goal.targets=[{assignmentId:aid,variantId:vid,priority:1}];
 Object.assign(guideState,{variantId:vid,assignmentId:aid,location:''});
 const base={...core.defaultMethod(data,p,aid),variantId:vid};
 for(const [settings,label] of [[{},'Calculated DPS · extra phase downtime excluded'],[{timing:'kills-hour',rate:100},'Manual rate · Measured kills/hour'],[{manualCombat:true,dps:8},'Manual DPS']]){
  p.methods[aid+'::'+vid]={...base,...settings};
  const result=core.compareAssignment(data,p,aid,'duradel');
  const method=core.calculateMethodPreview(data,p,aid,vid);
  const preview={get:()=>({resolved:method})};
  const row={id:aid,variant:{id:vid},method};
  assert.ok(renderCreatureGuide(data,p,undefined,false,undefined,preview).includes(label));
  assert.ok(renderTargetTiming(data,p,{rows:[row]}).includes(label));
  const table=renderAssignmentComparison(data,p,aid,'duradel','auto',result);
  assert.ok(table.split('data-variant="'+vid+'"')[1].split('</tr>')[0].includes(label));
 }
 assert.match(timingSource(p,{...base,combatNote:'Provisional 5 DPS while owned-gear calculations run'}),/^Provisional/);
 assert.match(timingSource(p,{...base,combatNote:'No usable gear'}),/^Configured DPS/);
});
