/** Keep the cancel button mounted between progress messages so an update cannot
 * swallow a click between pointer-down and pointer-up. Full text is hoverable. */
export function updateCalculationStatus(root:HTMLElement,message:string,busy:boolean,stopped=false):void{
 if(!root.querySelector('[data-calculation-status]'))root.innerHTML='<span data-calculation-status></span><button type="button" data-calculation-control></button>';
 const copy=root.querySelector<HTMLElement>('[data-calculation-status]')!,button=root.querySelector<HTMLButtonElement>('[data-calculation-control]')!;
 copy.textContent=message;copy.title=message;
 button.dataset.action=busy?'cancel':'recalculate';button.textContent=busy?'Cancel calculations':stopped?'Recalculate':'Check calculations';
}
