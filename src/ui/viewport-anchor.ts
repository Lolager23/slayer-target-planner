interface Anchor {selector:string;index:number;top:number}

function selectorFor(element:HTMLElement):string|undefined{
 if(element.id)return '#'+CSS.escape(element.id);
 for(const key of ['data-view-anchor','data-location-name']){
  const value=element.getAttribute(key);if(value!==null)return '['+key+'="'+CSS.escape(value)+'"]';
 }
}

/** Capture a visible reading landmark before a background redraw. Return the
 * document-height delta so normal navigation can retain its own scroll policy. */
export function readingAnchor(active:HTMLElement|null,fieldSelector:string|null,index:number):()=>number{
 if(!window.innerHeight||window.scrollY<8)return ()=>0;
 const candidates=[...(active&&fieldSelector&&(!active.closest||active.closest('#content'))?[active]:[]),...document.querySelectorAll<HTMLElement>('[data-view-anchor],#content section[id],#content [data-location-name]')];
 let anchor:Anchor|undefined;
 for(const element of candidates){
  if(typeof element.getBoundingClientRect!=='function')continue;
  const rect=element.getBoundingClientRect();if(rect.bottom<=0||rect.top>=window.innerHeight)continue;
  const selector=element===active?fieldSelector||undefined:selectorFor(element);if(!selector)continue;
  const next={selector,index:element===active?index:[...document.querySelectorAll(selector)].indexOf(element),top:rect.top+window.scrollY};
  if(element===active){anchor=next;break;}
  const previous=anchor?anchor.top-window.scrollY:undefined;
  if(previous===undefined||(rect.top>=0?previous<0||rect.top<previous:previous<0&&rect.top>previous))anchor=next;
 }
 return ()=>{
  if(!anchor)return 0;
  const next=document.querySelectorAll<HTMLElement>(anchor.selector)[anchor.index];
  return next?next.getBoundingClientRect().top+window.scrollY-anchor.top:0;
 };
}
