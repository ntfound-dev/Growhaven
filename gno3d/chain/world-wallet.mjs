import {WORLD_REALM,WORLD_FULL_REALM,isWorldRealm,GNO_CHAIN_ID,createRpc,validAddress,normalizeHash} from "./gno-rpc.mjs";
import {createAdena} from "./adena.mjs";
import {chainScope,scopeKey,networkReceipt,farmCommand} from "./contract.mjs";
import {worldCall} from "./world-contract.mjs";
import {createWorldReader} from "./world-reader.mjs";
import {pendingJournal} from "./pending-journal.mjs";
// Source and receipt proof passed at commit 9225146 (run 46922314479).
// Each session fixes a single verified realm. No native transfer or auto retry.
export function createWorldWallet({realm=WORLD_REALM,rpc=createRpc(),wallet=createAdena(undefined,{callBuilder:worldCall}),storage=globalThis.sessionStorage,reader=createWorldReader(rpc,realm)}={}){
 if(!isWorldRealm(realm)||(reader.realm!==undefined&&reader.realm!==realm))throw Error("Invalid World reader scope");
 const journal=pendingJournal(storage);let scope=null,busy=false;
 function check(expected){if(!scope||!expected||scopeKey(expected)!==scopeKey(scope))throw Error("World wallet session changed");return scope;}
 async function open(resume=false){
  if(busy)throw Error("Wallet request in progress");
  busy=true;scope=null;
  try{const account=await (resume?wallet.account():wallet.connect());if(!validAddress(account))throw Error("Invalid wallet account");await rpc.status();const s=chainScope(GNO_CHAIN_ID,realm,account);journal.read(s);scope=s;return s;}
  finally{busy=false;}
 }
 function recovery(s){return journal.read(check(s));}
 return {
  available:true,connect:()=>open(),resume:()=>open(true),recovery,
  async read(s,before,assetBefore){
   const current=check(s);
   const [p,v]=await Promise.all([reader.profile(current.account),reader.village({orderBefore:before,assetBefore})]);
   check(s);return {...p,...v,count:v.orderCount,nextBefore:v.nextOrder};
  },
  async profile(s){const current=check(s);const p=await reader.profile(current.account);check(s);return p;},
  async submit(s,command){
   const current=check(s);if(busy||journal.read(current))throw Error("Resolve current transaction first");
   worldCall(current.account,realm,command);
   busy=true;
   try{await rpc.status();journal.begin(current);const hash=normalizeHash(await wallet.submit(current.account,realm,command));journal.save(current,hash);return networkReceipt(current,hash,"pending");}
   finally{busy=false;}
  },
  async receipt(s,hash){
   const current=check(s);hash=normalizeHash(hash);
   if(busy)throw Error("Wallet request in progress");
   const record=journal.read(current);if(record?.state!=="hash"||record.hash!==hash)throw Error("Unknown World transaction");
   busy=true;
   try{const tx=await rpc.transaction(hash);if(normalizeHash(tx.hash)!==hash)throw Error("Wrong receipt");
    const result=networkReceipt(current,hash,tx.status,tx.height);
    if(result.status!=="pending")journal.clear(current);
    return result;
   }finally{busy=false;}
  },
  acknowledgeUnknown(s){const current=check(s);if(busy||journal.read(current)?.state!=="request")throw Error("No unresolved wallet request");journal.clear(current);}
 };
}
const farmNames=Object.freeze({claim:"Claim",plant:"Plant",water:"Water",harvest:"Harvest",buySeed:"BuySeed",sellWheat:"SellWheat"});
// Compatible with the original 3D farm controller. Both pages share the scoped journal.
export function createWorldSceneSession(api=createWorldWallet()){
 let scope=null,profile=null,displayProfile=null,busy=false,displayRead=null;
 const pending=()=>scope?api.recovery(scope):null;
 const state=()=>({scope,snapshot:profile?.snapshot??null,profile,displayProfile:scope?.realm===WORLD_FULL_REALM?displayProfile:null,pending:pending(),busy});
 async function task(fn){if(busy)throw Error("Another request is in progress");busy=true;try{return await fn();}finally{busy=false;}}
 async function refresh(){profile=null;if(pending())throw Error("Resolve pending transaction in World actions first");profile=await api.profile(scope);displayProfile=profile;return profile.snapshot;}
 return {
  state,
  connect:()=>task(async()=>{scope=null;profile=null;displayProfile=null;scope=await api.connect();if(!pending())return refresh();}),
  resume:()=>task(async()=>{scope=null;profile=null;displayProfile=null;scope=await api.resume();if(!pending())return refresh();}),
  submitCommand:(command)=>task(async()=>{
   if(!scope||!profile?.snapshot.claimed||pending())throw Error("Refresh a claimed World farm first");
   if(command?.action==="Claim")throw Error("Use the claim action");
   try{return await api.submit(scope,command);}finally{if(pending())profile=null;}
  }),
  refresh:()=>task(refresh),
  refreshPendingView:async()=>{
   const current=scope,record=pending();
   if(current?.realm!==WORLD_FULL_REALM||!record)throw Error("No pending Full transaction");
   if(displayRead)return displayRead;
   // Concurrent read only: a missing wallet callback must not prevent a chain read.
   const read=(async()=>{const p=await api.profile(current);const latest=scope===current?pending():null;
    if(latest&&latest.state===record.state&&latest.hash===record.hash)displayProfile=p;
    return p.snapshot;
   })();
   displayRead=read;try{return await read;}finally{if(displayRead===read)displayRead=null;}
  },
  reviewUnknown:(confirmed)=>task(async()=>{if(confirmed!==true||!scope||pending()?.state!=="request")throw Error("Confirm wallet history first");api.acknowledgeUnknown(scope);return refresh();}),
  submit:(action,plot)=>task(async()=>{
   const c=farmCommand(action,plot);if(!scope||!profile||pending())throw Error("Refresh World state first");
   if((action==="claim")===profile.snapshot.claimed)throw Error("Action unavailable");
   try{return await api.submit(scope,{action:farmNames[c.action],args:c.plot===undefined?[]:[c.plot]});}
   finally{if(pending())profile=null;}
  }),
  check:()=>task(async()=>{
   const record=pending();if(!record)throw Error("No pending transaction");
   if(record.state==="request")throw Error("Open World actions and review Adena history. Do not resend.");
   const r=await api.receipt(scope,record.hash);
   if(r.status!=="pending"){try{await refresh();}catch{return {...r,refreshFailed:true};}}
   return r;
  })
 };
}
