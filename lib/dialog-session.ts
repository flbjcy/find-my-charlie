// Async work may finish after its dialog has closed and opened again.
export function createDialogSession(){
 let generation=0;
 return {
  begin:()=>++generation,
  invalidate:()=>{generation++},
  current:()=>generation,
  isCurrent:(value:number)=>value===generation,
 };
}

// File-picker cancellation bubbles; it is not a dismissal of its parent dialog.
export function isDialogEvent(event:{target:unknown;currentTarget:unknown}){
 return event.target===event.currentTarget;
}
