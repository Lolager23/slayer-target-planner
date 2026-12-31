import type {Method} from '../domain/types';

// Respawn ticks from the retained NPC infoboxes under data/sources.
// Other times and kills per trip are editable planning estimates.
export const bossTime:Record<string,[number,number,number,number,number]>={
 'cerberus':[15,5,3,60,8],
 'alchemical-hydra':[43,12,4,75,10],
 'thermonuclear-smoke-devil':[15,1,3,50,20],
 'kraken':[12,4,3,45,30],
 'araxxor':[15,8,5,60,6],
 'kalphite-queen':[50,9,4,75,2],
 'abyssal-sire':[1,35,4,65,5]
};
export const bossFields=['bossRespawn','bossMechanics','bossLoot','bossBank','bossTrip'] as const;
export function encounterDefaults(id:string){
 const row=bossTime[id];
 return row?[row[0]*.6,...row.slice(1)]:[];
}
export function bossOverhead(id:string,m:Method){
 if(!bossTime[id])return 0;
 const defaults=encounterDefaults(id);
 const [wait,mechanics,loot,bank,trip]=bossFields.map((k,i)=>m[k]??defaults[i]);
 // Corpse interaction starts Araxxor's respawn. Other looting overlaps the wait.
 return Math.max(0,(id==='araxxor'?wait+loot:Math.max(wait,loot))-m.delay)+mechanics+bank/trip;
}
