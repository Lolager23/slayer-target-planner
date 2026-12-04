// Read-only external calculator comparison. Cache responses and pace requests;
// do not treat its default-settings numbers as matched-input reference values.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {setTimeout as pause} from 'node:timers/promises';
const root='.desktop-build/verification/weapon-ranking-audit',cache=root+'/runetools';await mkdir(cache,{recursive:true});
const manifest=JSON.parse(await readFile(root+'/manifest.json','utf8'));
const guide=JSON.parse(await readFile('data/creature-guide.json','utf8'));
const aliases={'kree-arra':'kreearra','k-ril-tsutsaroth':'kril-tsutsaroth'};
const plain=s=>s.replace(/<!--[\s\S]*?-->/g,'').replace(/<[^>]+>/g,' ').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(+n)).replace(/&#x([\da-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16))).replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&apos;',"'").replace(/\s+/g,' ').trim();
const nameKey=s=>s.toLowerCase().replace(/\(monster\)/g,'').replace(/[^a-z0-9]/g,'');
let cursor=0,done=0;const results=[];
await Promise.all(Array.from({length:2},async()=>{for(;;){const n=cursor++;if(n>=manifest.ids.length)return;
 const id=manifest.ids[n],name=guide.records[id].name,url='https://runetools.com/bis/'+(aliases[id]||id),file=cache+'/'+id+'.html';
 try{
  let html;try{html=await readFile(file,'utf8');}catch{
   if(process.argv.includes('--cached-only'))throw Error('No cached target page was available.');
   const response=await fetch(url,{signal:AbortSignal.timeout(25000)});if(!response.ok)throw Error('HTTP '+response.status);
   html=await response.text();await writeFile(file,html);await pause(300);
  }
  const heading=plain(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]||'');
  const matched=nameKey(heading).includes(nameKey(name));
  const styles={};
  for(const row of html.matchAll(/<tr\b[^>]*id="(melee|ranged|magic)-(\d+)"[^>]*>([\s\S]*?)<\/tr>/g)){
   if(+row[2]>3)continue;
   const weaponCell=row[3].match(/<td\b[^>]*class="[^"]*\bt-w\b[^"]*"[^>]*>([\s\S]*?)<\/td>/)?.[1]||'';
   const weapon=plain(weaponCell.match(/<a\b[^>]*>([\s\S]*?)<\/a>/)?.[1]||'');
   const dps=Number(plain(row[3].match(/<td\b[^>]*class="[^"]*\bt-dps\b[^"]*"[^>]*>([\s\S]*?)<\/td>/)?.[1]||''));
   const attack=plain(weaponCell.match(/<span\b[^>]*class="[^"]*\btop-st\b[^"]*"[^>]*>([\s\S]*?)<\/span>/)?.[1]||'');
   if(weapon&&dps>0)(styles[row[1]]??=[]).push({rank:+row[2],weapon,dps,...(attack?{attack}: {})});
  }
  results[n]={id,name,url,heading,matched,styles,capturedOn:'2026-12-04',context:'External calculator default settings: 99 levels, best potion/prayer; task/boost/encounter defaults may differ. Not a matched-input numerical reference.'};
 }catch(error){results[n]={id,name,url,error:String(error),matched:false};}
 if(++done%30===0)console.log(done+'/'+manifest.ids.length);
}}));
await writeFile(root+'/external-calculator.json',JSON.stringify(results,null,2));
const sourceFile='docs/reference/weapon-recommendation-sources.json';
const sources=JSON.parse(await readFile(sourceFile,'utf8'));
sources.entries=sources.entries.filter(e=>e.publisher!=='RuneTools external calculator');
for(const row of results.filter(r=>r.matched))for(const [family,ranking]of Object.entries(row.styles)){
 sources.entries.push({id:row.id,family,kind:'calculator',publisher:'RuneTools external calculator',url:row.url,published:null,capturedOn:row.capturedOn,context:row.context,scope:'Computed default setup, not an authored strategy guide or matched-input numerical reference',recommendations:ranking.map(r=>r.weapon),externalRanking:ranking,note:'Target title was checked against this creature. Source default form, potions, prayer and task state can differ; candidate names are re-evaluated through the planner separately.'});
}
await writeFile(sourceFile,JSON.stringify(sources,null,2)+'\n');
console.log(JSON.stringify({attempted:results.length,matched:results.filter(r=>r.matched).length,withRankings:results.filter(r=>r.matched&&Object.keys(r.styles).length).length,errors:results.filter(r=>r.error).length}));
