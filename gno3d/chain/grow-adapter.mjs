import {createRpc,GNO_CHAIN_ID,GROW_REALM,validAddress,normalizeHash} from "./gno-rpc.mjs";
import {createAdena} from "./adena.mjs";
import {chainScope,scopeKey,networkReceipt} from "./contract.mjs";
import {pendingJournal} from "./pending-journal.mjs";
import {growCall,GROW_MAX,parseGrowAmount,parsePresaleState,parsePresaleDecision,parseSaleGrant,validatePresaleQuote} from "./grow-contract.mjs";
// No verified live deployment yet. Production must keep this false until
// exact source, deployment receipt, and public wallet execution are reviewed.
export const GROW_LIVE=false;
export function createGrowAdapter({rpc=createRpc(),wallet=createAdena(undefined,{callBuilder:growCall}),storage=globalThis.sessionStorage,enabled=GROW_LIVE}={}){
 const journal=pendingJournal(storage);let scope=null,busy=false;
 const query=(method,arg)=>rpc.queryRealm(GROW_REALM,method,arg);
 function check(s){if(!enabled||!scope||!s||scopeKey(s)!==scopeKey(scope))throw Error("GROW session unavailable");return scope;}
 async function task(fn){if(busy)throw Error("GROW request in progress");busy=true;try{return await fn();}finally{busy=false;}}
 async function read(s){
  const current=check(s);const network=await rpc.status();
  if(network.chainId!==GNO_CHAIN_ID)throw Error("Wrong GROW network");
  const [supply,balance,presale,decision,grant,refundable]=await Promise.all([
   query("TotalSupply").then(v=>parseGrowAmount(v,GROW_MAX)),
   query("BalanceOf",current.account).then(v=>parseGrowAmount(v,GROW_MAX)),
   query("PresaleState").then(parsePresaleState),
   query("PresaleDecision").then(parsePresaleDecision),
   query("SaleGrant",current.account).then(parseSaleGrant),
   query("PresaleRefundable",current.account).then(parseGrowAmount)
  ]);
  check(s);
  if(supply!==GROW_MAX||balance>supply||(!grant&&refundable>0n)||(decision!=="canceled"&&refundable>0n))throw Error("Inconsistent GROW state; refresh");
  return {supply,balance,presale,decision,grant,refundable,height:network.height};
 }
 async function quote(s,whole){
  const state=await read(s);
  if(state.decision!=="pending"||state.grant||!state.presale.price)throw Error("Presale unavailable");
  if(typeof whole!=="string"||!(/^[1-9][0-9]{0,7}$/).test(whole)||BigInt(whole)>state.presale.limit)throw Error("Invalid purchase quantity");
  return validatePresaleQuote(state.presale,whole,parseGrowAmount(await query("PresaleQuote",whole)));
 }
 return {
  available:enabled,
  connect:()=>task(async()=>{
   if(!enabled)throw Error("GROW deployment not verified");
   scope=null;const account=await wallet.connect();if(!validAddress(account))throw Error("Invalid wallet account");
   const network=await rpc.status();if(network.chainId!==GNO_CHAIN_ID)throw Error("Wrong GROW network");
   const next=chainScope(GNO_CHAIN_ID,GROW_REALM,account);journal.read(next);scope=next;return next;
  }),
  read,quote,
  recovery(s){return journal.read(check(s));},
  acknowledgeUnknown(s){const current=check(s);if(busy||journal.read(current)?.state!=="request")throw Error("No unresolved wallet request");journal.clear(current);},
  submit:(s,command)=>task(async()=>{
   const current=check(s);if(journal.read(current))throw Error("Resolve current transaction first");
   const payload=growCall(current.account,GROW_REALM,command).messages[0].value;
   const fixed=Object.freeze({action:payload.func,args:Object.freeze([...payload.args])});
   if(fixed.action==="BuyPresale"){
    const fresh=await quote(current,fixed.args[0]);if(fresh!==fixed.args[1])throw Error("Presale quote changed; review before signing");
   }else{
    const state=await read(current);
    if(fixed.action==="RefundPresale"&&(state.decision!=="canceled"||!state.refundable))throw Error("No refundable payment");
    if(fixed.action==="ClaimSale"&&(state.decision!=="finalized"||!state.grant?.available))throw Error("No claimable GROW");
   }
   check(s);journal.begin(current);
   const hash=normalizeHash(await wallet.submit(current.account,GROW_REALM,fixed));journal.save(current,hash);
   return networkReceipt(current,hash,"pending");
  }),
  receipt:(s,hash)=>task(async()=>{
   const current=check(s);hash=normalizeHash(hash);
   const record=journal.read(current);if(record?.state!=="hash"||record.hash!==hash)throw Error("Unknown GROW transaction");
   const tx=await rpc.transaction(hash);if(normalizeHash(tx.hash)!==hash)throw Error("Wrong receipt");
   const result=networkReceipt(current,hash,tx.status,tx.height);
   if(result.status!=="pending"){if(!Number.isSafeInteger(result.height)||result.height<1)throw Error("Missing committed height");journal.clear(current);}
   return result;
  })
 };
}
