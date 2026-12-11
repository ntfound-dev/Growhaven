import {createRpc,validAddress,validRealm,GNO_CHAIN_ID,normalizeHash} from "./gno-rpc.mjs";
import {createAdena} from "./adena.mjs";
import {chainScope,scopeKey,networkReceipt} from "./contract.mjs";
import {economyCall,parseInventory,parseProduction,parseOrderCount,parseOrder} from "./economy-contract.mjs";
import {pendingJournal} from "./pending-journal.mjs";
// Only enable after independent receipt, live metadata and source verification.
// This never falls back to valley v1, browser storage or a URL-supplied realm.
export const ECONOMY_REALM=null;
export function createEconomyAdapter({realm=ECONOMY_REALM,rpc=createRpc(),wallet=createAdena(undefined,{callBuilder:economyCall}),storage=globalThis.sessionStorage}={}){
 const available=validRealm(realm)&&realm.endsWith("/economy");
 let scope=null,busy=false;
 const journal=pendingJournal(storage);
 let recovery=null;
 function check(expected){
   if(!available||!scope||!expected||scopeKey(scope)!==scopeKey(expected))throw Error("Economy session unavailable");
   return scope;
 }
 return {available,
  async connect(){
   if(!available)throw Error("Economy realm is not yet verified");
   if(busy||recovery)throw Error("Resolve current transaction first");
   scope=null;
   const account=await wallet.connect();
   if(!validAddress(account))throw Error("Invalid Adena account");
   await rpc.status();
   const next=chainScope(GNO_CHAIN_ID,realm,account);
   recovery=journal.read(next);scope=next;return scope;
  },
  recovery(expected){check(expected);return recovery;},
  acknowledgeUnknown(expected){
   const s=check(expected);if(busy||recovery?.state!=="request")throw Error("No unresolved wallet request");
   journal.clear(s);recovery=null;
  },
  async read(expected,before){
   const s=check(expected);const network=await rpc.status();
   const [inventory,production,count]=await Promise.all([
    rpc.queryRealm(realm,"Inventory",s.account).then(parseInventory),
    rpc.queryRealm(realm,"Production",s.account).then(parseProduction),
    rpc.queryRealm(realm,"OrderCount").then(parseOrderCount)
   ]);
   if(inventory.claimed!==!!production)throw Error("Inconsistent reads; refresh");
   const end=before===undefined?count:before;
   if(!Number.isSafeInteger(end)||end<0||end>count)throw Error("Invalid order page");
   const ids=Array.from({length:Math.min(end,10)},(_,i)=>end-i);
   const orders=await Promise.all(ids.map(id=>rpc.queryRealm(realm,"Order",id).then(v=>parseOrder(v,id))));
   if(orders.some(x=>x===null))throw Error("Order missing; refresh");
   return {inventory,production,count,orders,before:end,nextBefore:Math.max(0,end-10),height:network.height};
  },
  async submit(expected,command){
   const s=check(expected);if(busy||recovery||journal.read(s))throw Error("Resolve current transaction first");
   economyCall(s.account,realm,command);
   busy=true;
   try{
    await rpc.status();
    journal.begin(s);recovery={state:"request"};
    const hash=normalizeHash(await wallet.submit(s.account,realm,command));
    recovery={state:"hash",hash};
    journal.save(s,hash);return networkReceipt(s,hash,"pending");
   }finally{busy=false;}
  },
  async receipt(expected,hash){
   const s=check(expected);hash=normalizeHash(hash);
   if(recovery?.state!=="hash"||recovery.hash!==hash)throw Error("Unknown session transaction");
   const tx=await rpc.transaction(hash);
   if(normalizeHash(tx.hash)!==hash)throw Error("Wrong receipt");
   const result=networkReceipt(s,hash,tx.status,tx.height);
   if(result.status!=="pending"){journal.clear(s);recovery=null;}
   return result;
  }
 };
}
