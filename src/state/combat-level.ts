import type {Profile} from '../domain/types';
export function derivedCombatLevel(levels:Profile['levels']):number|null{
 const keys=['attack','strength','defence','hitpoints','ranged','magic','prayer'];
 if(keys.some(key=>levels[key]==null))return null;
 const {attack,strength,defence,hitpoints,ranged,magic,prayer}=levels as Record<string,number>;
 return Math.floor(.25*(defence+hitpoints+Math.floor(prayer/2))+.325*Math.max(attack+strength,Math.floor(ranged*1.5),Math.floor(magic*1.5)));
}
export function setCharacterLevel(p:Profile,key:string,value:number|null):void{
 const automatic=p.autoCombatLevel??p.levels.combat==null;
 p.levels[key]=value;
 if(key==='combat')p.autoCombatLevel=value===null;
 else p.autoCombatLevel=automatic;
 if(p.autoCombatLevel)p.levels.combat=derivedCombatLevel(p.levels);
}
