import type {AccountExportPreview} from '../state/account-exports';
import {escapeHtml as esc} from './html';

/** Container-specific details should be reviewable without repeating the same
 * replacement/account warning as nine paragraphs above the Import button. */
export function renderImportNotes(preview:AccountExportPreview):string{
 const warnings=preview.containers.flatMap(container=>container.warnings);
 const unnamed=preview.containers.filter(c=>!c.snapshot.account).map(c=>c.kind+'.json');
 const general=preview.notes.filter(note=>!warnings.some(w=>note===w||note.endsWith(': '+w))&&!(unnamed.length&&note==='No account name supplied. Verify every file came from the same character folder.'));
 const containers=preview.containers.map(c=>`<details class="import-container-notes"><summary>${esc(c.kind+'.json')} · ${Object.keys(c.snapshot.items).length} gear ${Object.keys(c.snapshot.items).length===1?'entry':'entries'} · ${Object.keys(c.snapshot.travelItems||{}).length} teleport ${Object.keys(c.snapshot.travelItems||{}).length===1?'type':'types'}</summary><ul>${[...new Set(c.warnings)].map(w=>`<li>${esc(w)}</li>`).join('')||'<li>No container warnings.</li>'}</ul></details>`).join('');
 return `${containers?`<div class="import-container-group" aria-label="Gear snapshot notes">${containers}</div>`:''}${unnamed.length?`<p class="notice small">Account name absent in ${unnamed.map(esc).join(', ')}. Confirm these files came from the matching character folder.</p>`:''}${general.map(note=>`<p class="small">${esc(note)}</p>`).join('')}`;
}
