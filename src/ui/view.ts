import {readingAnchor} from './viewport-anchor';

const fieldAttributes=[
  'data-qol','data-action','data-task','data-record-action','data-master','data-live-index','data-setting','data-target','data-target-field',
  'data-method','data-method-field','data-offer','data-offer-field',
  'data-picker-for','data-block','data-master-id','data-assignment','data-forecast-mode','data-forecast-scope',
  'data-bank-sort','data-bank-page','data-section-view',
  'data-teleport-toggle','data-teleport-auto',
];
const rememberedOpen=new Set<string>();

/** Route changes have their own scroll history; worker refreshes retain editors.
 * Shell and content renders may nest, so the outer restore owns the transition. */
export class ViewNavigation {
  private scope='';
  private positions=new Map<string,number>();
  private disclosures=new Map<string,Set<string>>();
  preserve(scope:string,reset=false,anchor=false):()=>void{
    if(scope===this.scope)return preserveView(anchor);
    if(this.scope){
      this.positions.set(this.scope,window.scrollY);
      preserveView(); // Capture disclosures without restoring the old screen.
      this.disclosures.set(this.scope,new Set(rememberedOpen));
    }
    this.scope=scope;
    rememberedOpen.clear();
    for(const title of this.disclosures.get(scope)??[])rememberedOpen.add(title);
    const top=reset?0:this.positions.get(scope)??0;
    return ()=>{
      document.querySelectorAll('details').forEach(detail=>{
        if(rememberedOpen.has(detail.dataset?.disclosure||detail.querySelector('summary')?.textContent||''))detail.open=true;
      });
      window.scrollTo({top,behavior:'instant'});
      const heading=document.querySelector<HTMLElement>('#content h1');
      if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
    };
  }
}

function fieldSelector(active:HTMLElement|null):string|null{
  if(!active)return null;
  if(active.id)return '#'+CSS.escape(active.id);
  return fieldAttributes.filter(key=>active.hasAttribute(key))
    .map(key=>'['+key+'="'+CSS.escape(active.getAttribute(key)!)+'"]')
    .join('')||null;
}

export function preserveView(anchor=false):()=>void{
  // Worker recalculation temporarily removes the selected plan. Retain its
  // disclosures while absent, and honour explicit closes while they exist.
  document.querySelectorAll('details').forEach(e=>{
    const title=e.dataset?.disclosure||e.querySelector('summary')?.textContent;
    if(title){if(e.open)rememberedOpen.add(title);else rememberedOpen.delete(title);}
  });
  const opened=[...rememberedOpen];
  const active=document.activeElement as HTMLInputElement|null;
  const selector=fieldSelector(active);
  // The same setting can appear in both Quick setup and the main account form.
  const index=selector?Array.from(document.querySelectorAll(selector)).indexOf(active!):-1;
  const y=window.scrollY,delta=anchor?readingAnchor(active,selector,index):()=>0;
  return ()=>{
    for(const title of opened)rememberedOpen.add(title);
    document.querySelectorAll('details').forEach(e=>{
      if(opened.includes(e.dataset?.disclosure||e.querySelector('summary')?.textContent||''))e.open=true;
    });
    if(selector){
      let next=document.querySelectorAll(selector)[index]as HTMLElement|undefined;
      // Number inputs have no selectionStart API. Keep their native editor,
      // including the caret and unfinished decimal/exponent, across renders.
      if(next&&active&&(active.type==='number'||(anchor&&['task-search','hunt-task-search'].includes(active.id)))&&next!==active){next.replaceWith(active);next=active;}
      next?.focus({preventScroll:true});
    }
    window.scrollTo({top:Math.max(0,y+delta()),behavior:anchor?'instant':'auto'});
  };
}
