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
