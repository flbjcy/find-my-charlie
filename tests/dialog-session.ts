import assert from 'node:assert/strict';
import {createDialogSession,isDialogEvent} from '../lib/dialog-session';

const dialog={},fileInput={};
assert.equal(isDialogEvent({target:fileInput,currentTarget:dialog}),false,'File-picker cancel must not dismiss the report');
assert.equal(isDialogEvent({target:dialog,currentTarget:dialog}),true,'Escape on the dialog must dismiss it');

// A delayed photo check, submission, or queued opening must not affect a later form.
for(const operation of ['photo check','report submission','feedback submission','queued opening']){
 const session=createDialogSession();
 const first=session.begin();
 let finish!:()=>void;
 let applied=false;
 const pending=new Promise<void>(resolve=>{finish=resolve}).then(()=>{
  if(session.isCurrent(first))applied=true;
 });
 session.invalidate();
 const reopened=session.begin();
 finish();
 await pending;
 assert.equal(applied,false,operation+' from a closed form was discarded');
 assert.equal(session.isCurrent(reopened),true,'Current form remains valid');
}
console.log('Passed: file cancel isolation and delayed results across dialog sessions.');
