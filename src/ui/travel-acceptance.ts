export type AcceptedTravel=ReadonlyMap<string,number>;
const FADE_MS=5000;

/** Short-lived presentation state; account changes are saved immediately. */
export class TravelAcceptance {
 private owner='';
 private accepted=new Map<string,{started:number;timer:ReturnType<typeof setTimeout>}>();
 private positions=new Map<string,{left:number;top:number}>();
 private focused?:string;
 constructor(private refresh:()=>void,private motion:()=>boolean){}
 accept(owner:string,id:string):void{
  this.enter(owner);if(!this.motion())return;this.cancel(id);
  this.accepted.set(id,{started:performance.now(),timer:setTimeout(()=>{this.accepted.delete(id);this.refresh();},FADE_MS)});
 }
 pending(owner:string,keep:(id:string)=>boolean):AcceptedTravel{
  this.enter(owner);if(!this.motion()){this.clear();return new Map();}
  const result=new Map<string,number>(),now=performance.now();
  for(const [id,item]of this.accepted){if(!keep(id)||now-item.started>=FADE_MS)this.cancel(id);else result.set(id,now-item.started);}
  return result;
 }
 cancel(id:string):void{const item=this.accepted.get(id);if(item)clearTimeout(item.timer);this.accepted.delete(id);}
 capture():void{
  const cards=document.querySelectorAll<HTMLElement>('[data-travel-id]');
  if(cards.length){
   this.positions=new Map([...cards].map(card=>{const rect=card.getBoundingClientRect();return [card.dataset.travelId!,{left:rect.left+window.scrollX,top:rect.top+window.scrollY}];}));
   this.focused=(document.activeElement?.closest('[data-travel-id]')as HTMLElement|null)?.dataset.travelId;
  }
 }
 finishRender():void{
  const cards=[...document.querySelectorAll<HTMLElement>('[data-travel-id]')];
  if(this.motion())for(const card of cards){
   const old=this.positions.get(card.dataset.travelId!);if(!old)continue;
   const next=card.getBoundingClientRect(),x=old.left-next.left-window.scrollX,y=old.top-next.top-window.scrollY;
   if(Math.abs(x)>.5||Math.abs(y)>.5)card.animate([{transform:`translate(${x}px,${y}px)`},{transform:'none'}],{duration:360,easing:'cubic-bezier(.2,.7,.2,1)'});
  }
  if(this.focused&&!cards.some(card=>card.dataset.travelId===this.focused)&&document.activeElement===document.body){
   const order=[...this.positions.keys()],next=order.slice(order.indexOf(this.focused)+1).map(id=>cards.find(card=>card.dataset.travelId===id)).find(Boolean)||cards[0];
   (next?.querySelector<HTMLElement>('button:not(:disabled)')||document.querySelector<HTMLElement>('#show-travel-completed'))?.focus({preventScroll:true});
  }
  this.focused=undefined;
  this.positions.clear();
 }
 private enter(owner:string):void{if(owner!==this.owner){this.clear();this.positions.clear();this.focused=undefined;this.owner=owner;}}
 private clear():void{for(const id of this.accepted.keys())this.cancel(id);}
}
