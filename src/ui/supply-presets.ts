import {buyPrices,priceDate} from '../combat/wilderness-budget';
import {timingSetup} from '../combat/timing';
import {cannonEffect} from '../combat/cannon';
import type {Method,Profile,Variant} from '../domain/types';
import {escapeHtml as esc} from './html';

export const supplyPresets=[
 {name:'Food · 12 sharks',gp:12*buyPrices[385]},
 {name:'Prayer · 4 prayer potions (4)',gp:4*buyPrices[2434]},
 {name:'Ranged · 3 ranging potions (4) + 4 prayer potions (4)',gp:3*buyPrices[2444]+4*buyPrices[2434]},
 {name:'Melee · 3 divine super combats (4) + 4 prayer potions (4)',gp:3*buyPrices[23685]+4*buyPrices[2434]}
];
export function supplyButtons(vid:string){
 return '<details data-disclosure="supplies-'+esc(vid)+'"><summary>Hourly supply presets</summary><p>Example quantities at '+priceDate+' buy prices. Choose one to replace the hourly cost below. Edit it for your trips. Per-kill costs and cannonballs stay separate. Combat boosts are set in Settings.</p><div class="tools">'+supplyPresets.map((x,i)=>'<button data-supply="'+i+'" data-supply-variant="'+esc(vid)+'">'+x.name+' · '+x.gp.toLocaleString()+' GP</button>').join('')+'</div></details>';
}
export function cannonPanel(p:Profile,v:Variant,m:Method,key:string){
 const room=timingSetup(p,v,m).location,active=cannonEffect(m,room);
 const control=(label:string,field:string,value:number,max:number,step:string)=>'<label>'+label+'<input type="number" data-method="'+esc(key)+'" data-method-field="'+field+'" min="0" max="'+max+'" step="'+step+'" value="'+value+'"></label>';
 const label=room?.name||'No confirmed room';
 return '<details class="cannon" data-disclosure="cannon-'+esc(key)+'"><summary>Steel cannon · '+esc(label)+' · '+(active?'enabled':m.cannonRoom?'inactive':'off')+'</summary>'+
 (room?.cannon===true?'<button data-qol="cannon-on">'+(active?'Reset to':'Try')+' 900 balls / h at 6 useful damage each</button>':'<p>Requires confirmed cannon placement and a susceptible target. Choose an eligible room in the guide and apply a style.</p>')+
 (m.cannonRoom?'<button data-qol="cannon-off">Remove cannon</button>':'')+
 (m.cannonRoom===room?.name&&m.cannonRoom&&room?.cannon?'<div class="formgrid">'+control('Steel cannonballs / hour','cannonBalls',m.cannonBalls??0,6000,'1')+control('Average useful damage / shot','cannonDamage',m.cannonDamage??0,30,'any')+'</div>':'')+
 (active?'<p><strong>'+active.dps.toFixed(2)+' estimated extra DPS · '+active.cost.toLocaleString()+' GP / hour</strong> at '+priceDate+' buy prices. Variant profit subtracts a full hour of ammunition. Enter other supplies separately.</p>':'')+
 '<p class="small">Example only. Use observed shots and damage against task creatures, including zeroes for misses and wasted shots. Positioning, reloads and other players affect results. Only automatic DPS timing in this room gains damage. Measured or manual timing stays unchanged. Include any cannon damage in those rates. <a href="https://oldschool.runescape.wiki/w/Dwarf_multicannon" target="_blank" rel="noopener noreferrer">Cannon mechanics</a></p></details>';
}
