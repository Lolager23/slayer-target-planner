import type {Catalogue,Plan,Profile} from '../domain/types';
import {copyCandidateRows,evaluate,optimise} from './planner';
import {blockImpacts} from './explanations';
import {blockPreview} from './hunt-tools';

export const plannerSearchLimit=(masterId:string)=>masterId==='mortimer'?60:250;

export type ProposalChoices=Record<string,Pick<Plan,'blocks'|'quality'|'searchEvaluations'>>;
/** Use the same winning blocks when switching the display basis. Re-evaluate
 * the winning rows to retain the right setup and review details in each view. */
export function evaluateProposal(data:Catalogue,master:Plan['master'],p:Profile,choice:ProposalChoices[string],rows?:Plan['rows']):Plan{
 const plan=evaluate(data,master,p,[...choice.blocks],choice.quality,false,rows);
 return {...plan,searchEvaluations:choice.searchEvaluations};
}

/** Run alongside planning in the CPU worker, never while drawing the page. */
export function withPlanReview(data:Catalogue,plan:Plan,p:Profile,limit=700,choices?:ProposalChoices):Plan{
 const prepared=copyCandidateRows(plan.rows);
 for(const row of prepared){
  row.probability=0;row.skip=0;row.blocked=false;
  for(const outcome of row.locationOutcomes||[]){outcome.row.probability=0;outcome.row.skip=0;outcome.row.blocked=false;}
 }
 const impacts=blockImpacts(data,plan,p,prepared);
 const {added,removed,cost,minutesSaved,chanceGain,before,after:blockResult}=blockPreview(data,plan,p,prepared);
 // Keep both sides on the same prepared combat rows, independent of funding.
 const scenario={...p,useRecordedBlocks:false,applySetup:false},choice=choices?.[plan.master.id];
 const proposal=p.useRecordedBlocks
  ?choice?evaluateProposal(data,plan.master,scenario,choice,prepared):optimise(data,plan.master,scenario,limit,undefined,prepared)
  :blockResult;
 if(choices&&!p.applySetup){
  const {blocks,quality,searchEvaluations}=p.useRecordedBlocks?proposal:plan;
  choices[plan.master.id]={blocks,quality,searchEvaluations};
 }
 const {hours,chance,targetKillsPerHour,slayerXpPerHour,blocks,reason}=proposal;
 return {...plan,review:{proposed:{hours,chance,targetKillsPerHour,slayerXpPerHour,blocks,reason},offered:before,impacts,blocks:{added,removed,cost,minutesSaved,chanceGain}}};
}
