/** Worker results can arrive while a native select menu is open. Keep the form
 * mounted until focus leaves it, and coalesce results between interactions. */
export function isFormEditing(active:Element|null):boolean{
 if(!active)return false;
 // A checked value is already committed. Numeric inputs update on input, and
 // preserveView keeps their native editor (including incomplete decimals).
 if(active.matches?.('input[type=checkbox],input[type=radio],input[type=range],input[type=number][data-setting],input[type=number][data-method],input[type=number][data-target],#task-search,#hunt-task-search'))return false;
 if(active.closest('input,textarea,[contenteditable="true"],[role="combobox"][aria-expanded="true"]'))return true;
 const select=active.closest('select');
 // Modern Chromium exposes native menu state. Older browsers conservatively
 // retain a focused select until blur rather than dismiss its open menu.
 return !!select&&(!CSS.supports('selector(select:open)')||select.matches(':open'));
}
export class BackgroundRefresh {
 private pending=false;private pressed=false;private timer:ReturnType<typeof setTimeout>|undefined;
 constructor(private render:()=>void,private editing:()=>boolean,private schedule=(fn:()=>void,delay:number)=>setTimeout(fn,delay),private cancel=(timer:ReturnType<typeof setTimeout>)=>clearTimeout(timer)){}
 request():void{this.pending=true;if(this.timer===undefined)this.resume();}
 hold():void{this.pressed=true;}
 release():void{this.pressed=false;this.resume();}
 resume():void{
  if(this.timer!==undefined)this.cancel(this.timer);
  this.timer=this.schedule(()=>{this.timer=undefined;if(this.pending&&!this.pressed&&!this.editing()){this.pending=false;this.render();}},400);
 }
}

// Reuse stable, delegated controls. Never retain changed action parameters
// or a picker trigger whose native select was rebuilt.
function retainControls(root:HTMLElement,fragment:DocumentFragment){
 const selector='button:not(.creature-trigger),select:not([data-creature-picker]),input,textarea,summary';
 const retained=new Map<string,HTMLElement[]>();
 root.querySelectorAll<HTMLElement>(selector).forEach(node=>{
  if(node.closest('.decision-strip'))return;
  const key=node.outerHTML,group=retained.get(key)??[];
  group.push(node);retained.set(key,group);
 });
 fragment.querySelectorAll<HTMLElement>(selector).forEach(next=>{
  if(next.closest('.decision-strip'))return;
  const old=retained.get(next.outerHTML)?.shift();
  if(old)next.replaceWith(old);
 });
}

function updateControls(current:Element,incoming:Element){
 // Keep the search editor connected even while other masters finish.
 for(const [index,child] of Array.from(incoming.children).entries()){
  const existing=current.children[index];
  if(existing?.isEqualNode(child))continue;
  if(existing?.classList.contains('live-fields')&&child.classList.contains('live-fields')){
   const input=existing.querySelector('input'),fresh=child.querySelector('input');
   if(input&&fresh&&input.value===fresh.value){
    input.disabled=fresh.disabled;
    for(const [i,part]of Array.from(child.children).entries()){
     if(i&&!existing.children[i]?.isEqualNode(part))existing.children[i]?.replaceWith(part.cloneNode(true));
    }
    continue;
   }
  }
  existing?.replaceWith(child.cloneNode(true));
 }
}

export function refreshResults(content:HTMLElement,markup:string){
 const template=document.createElement('template');template.innerHTML=markup;
 retainControls(content,template.content);
 const live=content.querySelector<HTMLElement>(':scope > .decision-strip');
 const incoming=template.content.querySelector<HTMLElement>('.decision-strip');
 const oldNav=live?.querySelector('.hunt-nav'),nav=incoming?.querySelector('.hunt-nav');
 const oldResults=live?.querySelector<HTMLElement>('#hunt-task-results'),results=incoming?.querySelector<HTMLElement>('#hunt-task-results');
 if(!live||!incoming||!oldNav||!nav||!oldResults||!results){content.replaceChildren(template.content);return;}
 updateControls(oldNav,nav);
 if(!oldResults.isEqualNode(results)){
  const top=oldResults.scrollTop;
  oldResults.replaceChildren(...Array.from(results.childNodes));oldResults.scrollTop=top;
 }
 // Replace the surrounding results without removing the pinned controls.
 while(live.previousSibling)live.previousSibling.remove();
 while(live.nextSibling)live.nextSibling.remove();
 while(incoming.previousSibling)live.before(incoming.parentNode!.firstChild!);
 while(incoming.nextSibling)live.after(incoming.parentNode!.lastChild!);
}
