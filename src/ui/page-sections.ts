// Sections belong to the current page visit. Keep the selection through a calculation
// refresh, but start afresh on navigation or a character switch.
export function sectionNav(name:string,entries:[string,string][]):string{
 return `<div class="page-sections" role="group" aria-label="${name}">${entries.map(([id,label],i)=>
  `<button type="button" data-section-view="${id}" ${id.startsWith('guide-')?`data-guide-jump="${id}"`:id==='xp-live'?'data-live-offers':''} aria-controls="panel-${id}" aria-pressed="${i===0}">${label}</button>`).join('')}</div>`;
}

export function panel(id:string,body:string):string{
 return `<div data-section-panel="${id}" id="panel-${id}" tabindex="-1">${body}</div>`;
}

export function showSection(root:HTMLElement,id?:string):void{
 const buttons=[...root.querySelectorAll<HTMLButtonElement>('.page-sections [data-section-view]')];
 if(!buttons.length)return;
 const available=buttons.filter(button=>!button.hidden);
 const active=available.find(button=>button.dataset.sectionView===id)??available[0];
 root.dataset.section=active?.dataset.sectionView??'';
 for(const button of buttons)button.setAttribute('aria-pressed',String(button===active));
 for(const area of root.querySelectorAll<HTMLElement>('[data-section-panel]')){
  area.hidden=area.dataset.sectionPanel!==active?.dataset.sectionView;
 }
}

export function mountSections(root:HTMLElement,scope:string):void{
 const nav=root.querySelector<HTMLElement>('.page-sections');
 if(!nav){delete root.dataset.sectionScope;return;}
 // The previous selection is stored on the stable app node, never on the character.
 const selected=root.dataset.sectionScope===scope?root.dataset.section:undefined;
 root.dataset.sectionScope=scope;
 delete root.dataset.section;
 showSection(root,selected);
}

export function revealSection(element:HTMLElement):void{
 const area=element.closest?.<HTMLElement>('[data-section-panel]');
 const root=area?.closest<HTMLElement>('[data-section-scope]');
 if(root&&area?.hidden)showSection(root,area.dataset.sectionPanel);
}
