import {farmCommand} from "./contract.mjs";
// A fresh read is required before any action; a submitted hash locks further writes.
export function createFarmSession(adapter) {
 let scope=null,snapshot=null,pending=null,busy=false;
 const state=()=>({scope,snapshot,pending,busy});
 async function task(fn) {
   if(busy)throw Error("Another request is in progress");
   busy=true;
   try{return await fn();}finally{busy=false;}
 }
 async function refreshNow() {
   if(!scope)throw Error("Connect wallet first");
   snapshot=null;
   snapshot=await adapter.readFarm(scope);
   return snapshot;
 }
 return {
   state,
   connect:()=>task(async()=>{
     if(pending)throw Error("Check pending transaction first");
     scope=null;snapshot=null;scope=await adapter.connect();
     return refreshNow();
   }),
   resume:(account)=>task(async()=>{
     if(pending)throw Error("Check pending transaction first");
     scope=null;snapshot=null;scope=await adapter.resume(account);
     return refreshNow();
   }),
   refresh:()=>task(async()=>{
     if(pending)throw Error("Check pending transaction first");
     return refreshNow();
   }),
   submit:(action,plot)=>task(async()=>{
     if(!scope||!snapshot||pending)throw Error("Connect and refresh chain state first");
     const command=farmCommand(action,plot);
     if((action==="claim")===snapshot.claimed)throw Error("Action unavailable for farm state");
     const receipt=await adapter.submit(scope,command);
     if(receipt.status!=="pending")throw Error("Unexpected wallet receipt");
     pending=receipt;snapshot=null;return receipt;
   }),
   check:()=>task(async()=>{
     if(!scope||!pending)throw Error("No pending transaction");
     const receipt=await adapter.getTransaction(scope,pending.hash);
     if(receipt.status==="pending")return receipt;
     pending=null;
     try {await refreshNow();}catch{return {...receipt,refreshFailed:true};}
     return receipt;
   })
 };
}
