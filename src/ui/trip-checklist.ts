/** Session-only trip state. Keep the active kit through page changes without
 * writing checkboxes into character exports or calculation inputs. */
export class TripChecklist {
 private trips=new Map<string,{room:string;packed:Set<string>}>();

 restore(root:ParentNode,owner:string):void{
  const kit=root.querySelector<HTMLElement>('[data-trip-room]');
  if(!kit)return;
  const room=kit.dataset.tripRoom!;
  let trip=this.trips.get(owner);
  if(!trip||trip.room!==room){
   trip={room,packed:new Set()};
   this.trips.set(owner,trip);
  }
  const items=Array.from(kit.querySelectorAll<HTMLInputElement>('[data-trip-item]'));
  const present=new Set(items.map(item=>item.dataset.tripItem!));
  const packed=trip.packed;
  for(const name of packed)if(!present.has(name))packed.delete(name);
  const reset=kit.querySelector<HTMLButtonElement>('[data-reset-trip]')!;
  const sync=()=>{
   for(const item of items)item.checked=packed.has(item.dataset.tripItem!);
   reset.disabled=!packed.size;
  };
  for(const item of items)item.onchange=()=>{
   const name=item.dataset.tripItem!;
   if(item.checked)packed.add(name);else packed.delete(name);
   sync();
  };
  reset.onclick=()=>{packed.clear();sync()};
  sync();
 }
 forget(owner:string):void{this.trips.delete(owner);}
}
