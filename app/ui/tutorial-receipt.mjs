// Presentation-only receipt tracker. No persistence, signing or RPC calls.
const scopeMatches=(a,b)=>!!a?.account&&a.account===b?.account&&a.realm===b?.realm&&a.chainId===b?.chainId;
export function tutorialReceiptTracker(notify){
 let pending=null;
 return {
  remember(command,scope,submission,metadata){
   pending=scope?.account&&typeof submission?.hash==="string"&&submission.hash?{command,scope:{...scope},hash:submission.hash,metadata}:null;
  },
  settle(receipt,scope){
   if(!pending||receipt?.hash!==pending.hash||!scopeMatches(pending.scope,scope)||!scopeMatches(pending.scope,receipt.scope))return false;
   if(receipt.status==="pending")return false;
   const item=pending;pending=null;
   if(receipt.status!=="confirmed")return false;
   // A tutorial failure cannot change a confirmed gameplay transaction.
   try{notify(item.command,receipt,item.scope,item.metadata);}catch(error){console.warn("Tutorial presentation:",error);}
   return true;
  }
 };
}
