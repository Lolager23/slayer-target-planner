import {escapeHtml as esc} from './html';

/** Missing account facts need attention; blank optional planning overrides do not. */
export function numberField(path:string,label:string,value:unknown,min=0,max=1e9,step='1'):string{
 const accountFact=/^(levels\.|streaks\.)|^(points|reserve|mortimerTasks)$/.test(path);
 return `<label${accountFact?' class="account-number"':''}>${esc(label)}<input data-setting="${esc(path)}" type="number" min="${min}" max="${max}" step="${step}" value="${value??''}"${accountFact?' placeholder="Unknown"':''}></label>`;
}
