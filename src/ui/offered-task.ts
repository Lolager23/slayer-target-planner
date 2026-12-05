import type {Plan,Profile} from '../domain/types';

/** The worker already evaluates recorded blocks for the proposal comparison.
 * Reuse that result; typing an offered task must never run planning on the UI. */
export function recordedOfferPlan(plan:Plan,p:Profile):Plan|undefined{
 const actual=p.blocks[plan.master.group]||[],reviewed=plan.review?.offered;
 if(reviewed&&actual.length===reviewed.blocks.length&&actual.every(id=>reviewed.blocks.includes(id)))return reviewed;
 if(actual.length===plan.blocks.length&&actual.every(id=>plan.blocks.includes(id))&&!p.applySetup)return plan;
}
