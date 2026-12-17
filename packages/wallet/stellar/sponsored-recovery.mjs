// Isolated recovery client. Only the same-origin lab API and an explicitly
// provisioned C-account may use this path. No manual-wallet fallback or retry.
const fail=m=>{throw Error(m);};
const hex=b=>Array.from(b,v=>v.toString(16).padStart(2,'0')).join('');
const digest=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
export function createSponsoredRecovery({sdk,lifecycle,account,request,storage,locks}={}){
 if(!sdk?.StrKey.isValidContract(account)||typeof lifecycle?.signRecovery!=='function'||
    typeof request!=='function'||!storage||typeof locks?.request!=='function')fail('Recovery dependencies unavailable');
 const key='growhaven:stellar:testnet:sponsor:'+account;
 function pending(){
   const raw=storage.getItem(key);if(!raw)return null;
   const p=JSON.parse(raw);if(!digest(p.request_id)||!['Rest','Sleep','Drink'].includes(p.action)||
      (p.hash!==undefined&&!digest(p.hash)))fail('Invalid recovery journal');
   return p;
 }
 const run=fn=>locks.request(key,{mode:'exclusive',ifAvailable:true},lock=>{
   if(!lock)fail('Another recovery request in progress');return fn();
 });
 return Object.freeze({
   pending,
   recover:action=>run(async()=>{
     if(!['Rest','Sleep','Drink'].includes(action))fail('Unsupported sponsored action');
     if(pending()||lifecycle.pending())fail('Resolve previous transaction first');
     if(lifecycle.status().phase!=='active')fail('Session unavailable');
     const prepared=await request('prepare',{action});
     if(typeof prepared?.authorization!=='string'||prepared.authorization.length>16384)fail('Invalid authorization');
     const entry=sdk.xdr.SorobanAuthorizationEntry.fromXdr(prepared.authorization,'base64');
     const signed=await lifecycle.signRecovery(entry,action);
     if(lifecycle.status().phase!=='active'||lifecycle.pending())fail('Session stopped');
     const request_id=hex(sdk.hash(signed.toXdr()));
     // Persist only the digest, never authorization XDR, token or secret.
     const row={request_id,action};storage.setItem(key,JSON.stringify(row));
     const result=await request('submit',{authorization:signed.toXdr('base64')});
     if(result?.request_id!==request_id||!digest(result.hash))fail('Uncertain submission; check receipt');
     storage.setItem(key,JSON.stringify({...row,hash:result.hash}));
     return result;
   }),
   receipt:({cancelUnsubmitted=false}={})=>run(async()=>{
     const p=pending();if(!p)fail('No pending recovery');
     if(typeof cancelUnsubmitted!=='boolean'||cancelUnsubmitted&&p.hash)fail('Cannot cancel a recorded submission');
     const result=await request('receipt',{request_id:p.request_id,...cancelUnsubmitted?{cancel_unsubmitted:true}:{}});
     if(result?.request_id!==p.request_id||!['UNKNOWN','NOT_FOUND','PENDING','SUCCESS','FAILED','EXPIRED','CANCELLED'].includes(result.status))fail('Unexpected receipt');
     if(result.status==='CANCELLED'){
       if(p.hash||result.hash!==undefined)fail('Unexpected cancellation of recorded transaction');
     }else if(result.status!=='UNKNOWN'&&(!digest(result.hash)||(p.hash&&result.hash!==p.hash)))fail('Receipt hash mismatch');
     if(['SUCCESS','FAILED','EXPIRED','CANCELLED'].includes(result.status))storage.removeItem(key);
     return result;
   })
 });
}
