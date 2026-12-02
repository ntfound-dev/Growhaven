import {scopeKey} from "./contract.mjs";
import {normalizeHash} from "./gno-rpc.mjs";
// Tab-local recovery hint only. Never use this as evidence of balances or execution.
// Storage must work before a wallet write. No credentials are stored.
export function pendingJournal(storage){
 const key=s=>"growhaven-economy-pending-v1:"+scopeKey(s);
 return {
  read(scope){
   const raw=storage.getItem(key(scope));
   if(raw===null)return null;
   try{
    const value=JSON.parse(raw);
    if(value?.state==="request")return {state:"request"};
    if(value?.state==="hash")return {state:"hash",hash:normalizeHash(value.hash)};
   }catch{}
   throw Error("Invalid transaction recovery record. Review Adena history before continuing.");
  },
  begin(scope){
   if(this.read(scope))throw Error("Resolve current transaction first");
   storage.setItem(key(scope),JSON.stringify({state:"request"}));
  },
  save(scope,hash){
   if(!this.read(scope))throw Error("No pending request");
   storage.setItem(key(scope),JSON.stringify({state:"hash",hash:normalizeHash(hash)}));
  },
  clear(scope){storage.removeItem(key(scope));}
 };
}
