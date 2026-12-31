import type {Catalogue,Master,Plan,Profile} from '../domain/types';
import {blockSlots} from '../rules/eligibility';
import {assignmentName} from './creature-art';
import {escapeHtml as esc} from './html';

export function taskBlocks(p:Profile,m:Master,plan:Pick<Plan,'blocks'>|undefined,actual:boolean):string[]{
 return actual?p.blocks[m.group]||[]:p.proposed[m.group]||plan?.blocks||[];
}
export function renderBlockUsage(data:Catalogue,p:Profile,m:Master,plan:Pick<Plan,'blocks'>|undefined,stopped=''):string{
 const slots=blockSlots(m,p).slots;
 return '<div class="block-usage">'+[true,false].map(actual=>{
  const ids=taskBlocks(p,m,plan,actual),label=actual?'Actual':'Proposed';
  if(!actual&&!plan&&!p.proposed[m.group])return `<span>Proposed · ${esc(stopped||'Calculating…')}</span>`;
  const count=ids.length+' of '+slots+' slots used';
  return `<details><summary>${label} · ${count}</summary><div class="chips">${ids.map(id=>`<button data-find-block="${esc(id)}">${assignmentName(data,id)}</button>`).join('')||'No blocks'}</div></details>`;
 }).join('')+'</div>';
}
// The attempted tick is already rolled back. A replacement is one explicit,
// undoable change, even when the other entries are hidden by a search.
export function replaceBlock(data:Catalogue,ids:string[],target:string,actual:boolean):Promise<string|null>{
 const dialog=document.createElement('dialog');
 const name=(id:string)=>esc(data.assignments.find(a=>a.id===id)?.name||id);
 dialog.setAttribute('aria-labelledby','replace-block-title');
 dialog.innerHTML=`<form method="dialog"><h2 id="replace-block-title">All ${ids.length} ${actual?'actual':'proposed'} slots are full</h2>
 <p>${name(target)} hasn’t been added. Choose a block to replace or keep your list unchanged.</p>
 <label>Remove this block<select required><option value="">Choose a task…</option>${ids.map(id=>`<option value="${esc(id)}">${name(id)}</option>`).join('')}</select></label>
 <p class="small muted">${actual?'Only record a replacement you already made in game.':'This only edits the proposed list.'}</p>
 <div class="tools"><button formnovalidate value="cancel">Cancel</button><button class="primary" value="replace">Replace with ${name(target)}</button></div></form>`;
 document.body.append(dialog);dialog.showModal();
 return new Promise(resolve=>dialog.addEventListener('close',()=>{
   const value=dialog.querySelector('select')!.value;
   dialog.remove();resolve(dialog.returnValue==='replace'&&ids.includes(value)?value:null);
 },{once:true}));
}
