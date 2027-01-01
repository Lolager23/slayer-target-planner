// Offline instant-buy snapshot for equipment budgets and supply presets.
import {readFileSync,writeFileSync} from 'node:fs';
const read=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url),'utf8'));
const latest=read('reward-sources/latest'),names=read('item-names');
const known=read('equipment-requirements').requirements;
const prices=Object.fromEntries(Object.entries(latest.payload.data)
 .filter(([id,x])=>(id in names||id in known||[2,2434,385,23685,2444].includes(Number(id)))&&x.high>0)
 .map(([id,x])=>[id,x.high]));
writeFileSync(new URL('../data/planning-prices.json',import.meta.url),JSON.stringify({date:latest.captured.slice(0,10),prices})+'\n');
