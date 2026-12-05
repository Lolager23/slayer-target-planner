/** Requirement links should land on the fact itself, beyond the import forms. */
export function accountRequirementControl(root:ParentNode,filter:string):HTMLElement|null{
  if(!filter)return null;
  const normal=(value:string)=>value.trim().toLowerCase();
  const elements=[...root.querySelectorAll<HTMLElement>('[data-fact][data-key],[data-fact-toggle][data-key],[data-setting]')];
  return elements.find(element=>
    normal(element.dataset.key||'')===normal(filter)||normal(element.dataset.setting||'')===normal('levels.'+filter)
  )||elements.find(element=>normal(element.querySelector?.('strong')?.textContent||'')===normal(filter))||null;
}
