import {mountAutoSignPresentation} from '../../../app/ui/auto-sign-ui.mjs';

// Bridge for the existing Auto-sign dialog's presentation. This is not
// mounted in stellar.html until provisioning and the fee transport are reviewed.
// The caller supplies the existing dialog with Stellar-specific content,
// a verified lifecycle, fee approval and an explicit release gate.
export function mountStellarAutoSignPanel(dialog,{lifecycle,consent,start,end,check,message,
 confirm,maxFeeStroops,maxOperations,sponsorReady=false,playerFeeReady=()=>false,clock=()=>Date.now()}={}){
 if(!dialog||!lifecycle||!consent||!start||!end||!check||!message||typeof confirm!=='function'||
    typeof maxFeeStroops!=='bigint'||maxFeeStroops<=0n||!Number.isInteger(maxOperations)||maxOperations<1||maxOperations>60)
   throw Error('Auto-sign panel dependencies missing');
 const view=mountAutoSignPresentation(dialog,consent,{durations:[20,30,60],defaultMinutes:20});
 let state=null,busy=false,disposed=false,durationSeconds=0,notice='',revision=0;
 const options={confirm,maxFeeStroops};
 const pending=()=>lifecycle.pending();
 const ready=()=>sponsorReady||playerFeeReady()===true;
 function invalidate(reason='Session needs verification. Check your wallet and on-chain grant.'){
   revision++;lifecycle.stop();state=null;consent.checked=false;notice=reason;render();
 }
 function render(){
   if(disposed)return;
   const p=pending();
   if(state?.phase==='active'&&state.expires*1000<=clock()){
     lifecycle.stop();state={rule:state.rule,phase:'requires-revoke'};notice='Session expired. End the on-chain grant before starting another session.';
   }
   const active=state?.phase==='active'&&!p;
   const unresolved=!!p||!state;
   const grant=state?.rule!=null;
   view.update({active,address:grant?'grant':null,expiresAt:active?state.expires:undefined,
    durationSeconds,unresolved},busy||unresolved||!ready());
   start.hidden=grant||!!p;start.disabled=busy||unresolved||!ready()||!consent.checked||grant;
   end.hidden=!grant||!!p;end.disabled=busy||unresolved||!grant;
   check.hidden=!p&&!!state;check.disabled=busy;
   message.textContent=notice||(p?'Check the pending wallet transaction.':
     !state?'Check your on-chain session.':
     grant&&!active?'Session key unavailable or expired. End the session on-chain.':
     active?'Session active · '+state.remaining+' recovery actions remaining.':
     !ready()?'Auto-sign is not available yet. Use manual wallet approval.':
     'Only Rest, Sleep and Drink are eligible for auto-sign.');
 }
 async function refreshState(){const token=revision,next=await lifecycle.inspect();if(disposed||token!==revision)return false;state=next;return true;}
 async function run(fn){
   if(disposed||busy)return;
   const token=revision;busy=true;notice='';render();
   try{await fn(token);}
   catch{if(!disposed&&token===revision)invalidate('Could not verify the session. Check your wallet and connection.');}
   finally{busy=false;render();}
 }
 const onConsent=()=>render();
 consent.addEventListener('change',onConsent);
 start.onclick=()=>run(async token=>{
   if(!ready()||!state||state.rule!==null||pending()||!consent.checked)return;
   const minutes=view.minutes();
   if(!await refreshState()||token!==revision||!state||state.rule!==null||pending()||!consent.checked||view.minutes()!==minutes)return;
   durationSeconds=minutes*60;
   state=null;await lifecycle.start(minutes,maxOperations,options);
   if(disposed||token!==revision)return;
   consent.checked=false;notice='Check the pending grant transaction.';
 });
 end.onclick=()=>run(async token=>{
   if(!state||state.rule===null||pending())return;
   state=null;
   const result=await lifecycle.end(options);
   if(disposed||token!==revision)return;
   if(result.status==='NO_ACTIVE_GRANT')await refreshState();
   else notice='Signing stopped. Check the on-chain revocation.';
 });
 check.onclick=()=>run(async token=>{
   if(pending()){
     const result=await lifecycle.receipt();
     if(disposed||token!==revision)return;
     if(result.status==='pending'){notice='Transaction is still pending.';return;}
   }
   await refreshState();
 });
 render();
 return Object.freeze({
   refresh:()=>run(refreshState),
   // Caller may tick presentation without querying the chain every second.
   tick:render,
   invalidate,
   dispose(){disposed=true;revision++;lifecycle.stop();consent.removeEventListener('change',onConsent);
    start.onclick=end.onclick=check.onclick=null;}
 });
}
