import type {Catalogue,Profile} from '../domain/types';
import {CORE_SETUP_SKILLS,SETUP_SKILLS,SETUP_STEPS,setupUnanswered,setupMissingPoints} from '../state/onboarding';
import {masterQuestions} from './master-setup';
import {escapeHtml as esc} from './html';

export function renderSetupReadiness(data:Catalogue,p:Profile,masterId:string):string{
 const missing=setupUnanswered(data,p),core=CORE_SETUP_SKILLS.filter(key=>p.levels[key]==null),points=setupMissingPoints(p);
 const optional=missing.skills.filter(key=>!CORE_SETUP_SKILLS.includes(key as typeof CORE_SETUP_SKILLS[number]));
 const master=data.masters.find(m=>m.id===masterId)!,questions=masterQuestions(data,p,masterId);
 return `<h2>Start your first hunt</h2><p>Start with your combat skills, Slayer level and point balance. Refine other skills and access when they matter to your chosen hunt.</p><div class="metrics"><div class="metric"><small>Missing core skill levels</small><strong>${core.length}</strong></div><div class="metric"><small>Combat level</small><strong>${p.levels.combat??'Unknown'}</strong></div><div class="metric"><small>${esc(master.name)} · unanswered checks</small><strong>${questions.length}</strong></div></div>${points.length?`<p class="notice">Still needed: ${points.map(esc).join('; ')}.</p>`:'<p>Quest-point allowance is available; current Slayer points are recorded separately (not imported).</p>'}${core.length?`<p>Missing core levels: ${core.map(esc).join(', ')}.</p>`:''}<p>Remaining checks are explained in the planner. You can finish now; a conditional preview is available if you want to explore with unknown requirements assumed met.</p><details class="optional-completeness"><summary>Optional account refinements</summary><p>${optional.length} additional skill levels, ${missing.quests.length} quest states and ${missing.areas.length} entrance confirmations across all masters are unanswered. These are not all needed for every hunt. The setup uses ${SETUP_SKILLS.length} skill fields in total; specific creatures or routes may need the additional levels.</p></details><p>Next: a skippable Basilisk Knight practice hunt. Its gear, points and unlocks stay separate from your character.</p>`;
}

export function renderSetupResume(p:Profile):string{
 if(!p.setup||p.setup.complete)return '';
 return `<section class="notice setup-resume" aria-label="Paused character setup"><strong>Character setup is paused at ${esc(SETUP_STEPS[p.setup.step])} (${p.setup.step+1}/${SETUP_STEPS.length}).</strong><p>Your character is saved. Return here to finish setup and reach the practice tutorial.</p><button data-action="resume-setup">Continue character setup</button></section>`;
}
