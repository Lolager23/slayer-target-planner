/** These two exact diagnostics describe specials, not unsupported normal hits.
 * All other unsupported-effect messages remain fatal to a normal DPS estimate. */
export function specialOnlyIssue(issue:{type:string;message?:string},weapon?:string,shield?:string):boolean{
 return issue.type.endsWith('_unsupported_spec')||
  weapon==="Zorya's tome"&&issue.type==='equipment_slot_weapon_unsupported_effect'&&issue.message==="The bonus follow up attacks from Zorya's tome's special attack are not implemented."||
  shield==='Rondache'&&issue.type==='equipment_slot_shield_unsupported_effect'&&issue.message==="The Rondache's special attack is not yet implemented.";
}
