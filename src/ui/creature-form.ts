import type {Profile} from '../domain/types';
import {GUIDE,formForRoom,defaultGuideState,rankLocations} from '../guide/model';
import {escapeHtml as esc} from './html';
import {bossFields,encounterDefaults} from '../combat/boss-time';
import type {Method} from '../domain/types';
import {wildernessRecord} from '../combat/wilderness';

export function creatureForm(p:Profile,id:string,aid:string,wild=false){
 const r=wild?wildernessRecord(id):GUIDE.records[id];
 if(!r)return '';
 const selected=p.creatureForms?.[id]||'',loc=p.methods[aid+'::'+id]?.location;
 if(r.forms.length<2&&!selected)return '';
 const forms=r.forms.filter(f=>!loc||formForRoom(r,f,loc)===f&&rankLocations(r,f,{...defaultGuideState(),variantId:id,onTask:true},p).some(l=>l.name===loc&&l.available));
 const options=forms.map(f=>'<option value="'+esc(f.id)+'" '+(f.id===selected?'selected':'')+'>'+esc(f.label)+' · '+(f.combat&&!f.label.toLowerCase().includes('level '+f.combat)?'level '+f.combat+' · ':'')+(f.hitpoints??'?')+' HP</option>');
 if(selected&&!forms.some(f=>f.id===selected))options.unshift('<option value="" selected>Automatic here · saved form unavailable</option>');
 return '<label>Level / form<select data-creature-form="'+esc(id)+'"><option value="">Automatic by location</option>'+options.join('')+'</select></label>';
}
export function bossControls(m:Method,key:string){
 const defaults=encounterDefaults(m.variantId);
 if(!defaults.length)return '';
 const labels=['Respawn (s)','Movement / phases (s)','Loot (s)','Return from bank (s)','Kills per trip'];
 return '<details><summary>Boss timing estimates</summary><p>Automatic DPS only. Respawn uses recorded ticks (Kraken midpoint). Other defaults are estimates. Loot overlaps respawn except at Araxxor. The higher of this wait and your between-kill delay applies. Banking is averaged per kill. Use task travel for the initial trip only. Clear a field to restore its default.</p><div class="formgrid">'+bossFields.map((field,i)=>'<label>'+labels[i]+'<input type="number" min="'+(i===4?1:0)+'" max="3600" step="'+(i===4?1:'any')+'" data-method="'+esc(key)+'" data-method-field="'+field+'" value="'+(m[field]??'')+'" placeholder="'+Number(defaults[i].toFixed(2))+'"></label>').join('')+'</div></details>';
}
