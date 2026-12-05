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
    if(value?.state==="request"){
     if(value.correlation===undefined)return {state:"request"};
     const c=value.correlation;
     if(!c||!/^GH:[0-9a-f]{32}$/.test(c.memo)||!Number.isSafeInteger(c.height)||c.height<1||typeof c.command?.action!=="string"||!Array.isArray(c.command.args))throw Error("Invalid recovery correlation");
     return {state:"request",correlation:c};
    }
    if(value?.state==="hash")return {state:"hash",hash:normalizeHash(value.hash)};
   }catch{}
   throw Error("Invalid transaction recovery record. Review Adena history before continuing.");
  },
  begin(scope,correlation){
   if(this.read(scope))throw Error("Resolve current transaction first");
   storage.setItem(key(scope),JSON.stringify({state:"request",...(correlation?{correlation}:{})}));
  },
  advance(scope,height){const old=this.read(scope);if(old?.state!=="request"||!old.correlation||!Number.isSafeInteger(height)||height<old.correlation.height)throw Error("Invalid recovery cursor");storage.setItem(key(scope),JSON.stringify({state:"request",correlation:{...old.correlation,height}}));},
  save(scope,hash){
   if(!this.read(scope))throw Error("No pending request");
   storage.setItem(key(scope),JSON.stringify({state:"hash",hash:normalizeHash(hash)}));
  },
  clear(scope){storage.removeItem(key(scope));}
 };
}
