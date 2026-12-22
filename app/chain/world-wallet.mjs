import {checkedAutoSignMinutes} from "./session-duration.mjs";
import {lastKnownState} from "./last-known-state.mjs";
import {isFullSceneRealm} from "./scene-realm.mjs";
import {WORLD_REALM,WORLD_FULL_REALM,isWorldRealm,GNO_CHAIN_ID,createRpc,validAddress,normalizeHash,isFullWorldRealm,WORLD_V012_REALM,isStarterWorldRealm} from "./gno-rpc.mjs";
import {createAdena} from "./adena.mjs";
import {chainScope,scopeKey,networkReceipt,farmCommand} from "./contract.mjs";
import {worldCall} from "./world-contract.mjs";
import {isNftListingAction,validateNftListing} from "./nft-contract.mjs";
import {createWorldReader} from "./world-reader.mjs";
import {pendingJournal} from "./pending-journal.mjs";
import {worldSessionActionAllowed} from "./gameplay-session.mjs";
import {requestMemo,waitForWalletHash} from "./receipt-recovery.mjs";
// Source and receipt proof passed at commit 9225146 (run 46922314479).
// Each session fixes a single verified realm. No native transfer or auto retry.
export function createWorldWallet({realm=WORLD_REALM,rpc=createRpc(),wallet=createAdena(undefined,{callBuilder:worldCall,preferExisting:isFullWorldRealm(realm),injectionWaitMs:isFullWorldRealm(realm)?2000:0}),storage=globalThis.sessionStorage,reader=createWorldReader(rpc,realm),gameplayFactory=null,onEntryStage=()=>{}}={}){
 if(!isWorldRealm(realm)||(reader.realm!==undefined&&reader.realm!==realm))throw Error("Invalid World reader scope");
 const journal=pendingJournal(storage);let scope=null,busy=false,gameplay=null,identity={state:"unknown",account:null};
 const sessionStatus=()=>({available:isFullWorldRealm(realm)&&!!gameplayFactory,...gameplay?.status()});
 const isDelegated=command=>!!gameplay?.status().active&&worldSessionActionAllowed(realm,command?.action);
 async function sessionAdmin(s,kind,confirmed,minutes=10){
  if(kind==="enable")minutes=checkedAutoSignMinutes(minutes);
  const current=check(s);if(!isFullWorldRealm(realm)||!gameplayFactory||busy||journal.read(current))throw Error("Session unavailable or transaction pending");
  if(confirmed!==true)throw Error("Explicit session consent required");busy=true;
  try{await rpc.status();if(!gameplay)gameplay=await gameplayFactory();
   const hooks={expectedMaster:current.account,beforeApproval:()=>journal.begin(current),onHash:hash=>journal.save(current,hash)};
   const result=await (kind==="enable"?gameplay.enable({...hooks,confirmed:true,minutes,budgetUgnot:500000n}):gameplay.end(hooks));
   const state=gameplay.status();
   if(result?.hash||(kind==="enable"&&result?.verifiedGrant===true&&state.active===true)||(kind==="end"&&result?.verifiedEnded===true&&state.active===false&&!state.address&&!state.unresolved))journal.clear(current);return result;
  }catch(error){if(error?.definitiveSessionFailure===true)journal.clear(current);throw error;}finally{busy=false;}
 }
 function check(expected){if(!scope||!expected||scopeKey(expected)!==scopeKey(scope))throw Error("World wallet session changed");return scope;}
 async function open(resume=false){
  if(busy)throw Error("Wallet request in progress");
  busy=true;scope=null;identity={state:"checking",account:null};
  try{let account;try{account=await (resume?wallet.account():wallet.connect());if(!validAddress(account))throw Error("Invalid wallet account");}catch(e){identity={state:e.walletType==="NOT_CONNECTED"?"disconnected":e.walletType==="WALLET_LOCKED"?"locked":"unknown",account:null};throw e;}identity={state:"connected",account};onEntryStage("network");await rpc.status();const s=chainScope(GNO_CHAIN_ID,realm,account);journal.read(s);scope=s;return s;}
  finally{busy=false;}
 }
 function recovery(s){return journal.read(check(s));}
 return {
  available:true,walletIdentity:()=>({...identity}),identityScope:()=>identity.state==="connected"?chainScope(GNO_CHAIN_ID,realm,identity.account):null,connect:()=>open(),resume:()=>open(true),recovery,sessionStatus,isDelegated,
  enableGameplay:(s,confirmed,minutes)=>sessionAdmin(s,"enable",confirmed,minutes),endGameplay:(s,confirmed)=>sessionAdmin(s,"end",confirmed),
  async read(s,before,assetBefore){
   const current=check(s);
   const [p,v]=await Promise.all([reader.profile(current.account),reader.village({orderBefore:before,assetBefore})]);
   check(s);return {...p,...v,count:v.orderCount,nextBefore:v.nextOrder};
  },
  async readVillage(s,before,assetBefore,previousBoard=null){
   const current=check(s);
   const [p,v]=await Promise.all([typeof reader.marketProfile==="function"?reader.marketProfile(current.account):reader.profile(current.account),previousBoard?Promise.resolve(previousBoard):reader.village({orderBefore:before,assetBefore})]);
   check(s);return {...v,...p,count:v.orderCount,nextBefore:v.nextOrder};
  },
  async profile(s){const current=check(s);onEntryStage("profile");const p=await reader.profile(current.account);check(s);return p;},
  async quickProfile(s,previous){const current=check(s);const p=typeof reader.quickProfile==="function"?await reader.quickProfile(current.account,previous):await reader.profile(current.account);check(s);return p;},
  async submit(s,command){
   const current=check(s);if(busy||journal.read(current))throw Error("Resolve current transaction first");
   const tx=worldCall(current.account,realm,command);
   busy=true;
   try{
    if(isFullWorldRealm(realm)&&isNftListingAction(command.action))await validateNftListing(current.account,command,(method,id)=>rpc.queryRealm(realm,method,id),realm);
    if(gameplay?.status().unresolved)throw Error("Review or end the gameplay session before another transaction");
    if(isDelegated(command)){await rpc.status();const result=await gameplay.submit(command,{expectedMaster:current.account,beforeBroadcast:hash=>{journal.begin(current);journal.save(current,hash);}});return networkReceipt(current,normalizeHash(result.hash),"pending");}
    const network=await rpc.status();
    const recover=isFullWorldRealm(realm)&&typeof rpc.scanFarmRequest==="function"&&Number.isSafeInteger(network.height)&&!!globalThis.crypto?.getRandomValues;
    const memo=recover?requestMemo():undefined;let cursor=network.height;
    let started=false;
    // Preflight errors (account read, format, network) must not create an unresolved write.
    // Legacy injected test/adapter wallets retain conservative journaling.
    const begin=()=>{if(started)throw Error("Duplicate wallet request");journal.begin(current,recover?{memo,height:cursor,command:{action:command.action,args:command.args}}:undefined);started=true;};
    if(wallet.supportsBeforeRequest!==true)begin();
    const request=wallet.submit(current.account,realm,command,{memo,beforeRequest:begin});
    const found=recover?await waitForWalletHash(request,async()=>{if(!started)return null;const r=await rpc.scanFarmRequest({memo,message:tx.messages[0],afterHeight:cursor});cursor=r.height;if(!r.hash)journal.advance(current,cursor);return r.hash;}):await request;
    const hash=normalizeHash(found);journal.save(current,hash);return networkReceipt(current,hash,"pending");}
   finally{busy=false;}
  },
  // Recovery only reads already committed blocks; never creates a second write.
  async recoverRequest(s){
   const current=check(s);if(busy)throw Error("Wallet request in progress");
   const p=journal.read(current);if(p?.state!=="request"||!p.correlation||typeof rpc.scanFarmRequest!=="function")return false;
   busy=true;
   try{const c=p.correlation,tx=worldCall(current.account,realm,c.command);
    const found=await rpc.scanFarmRequest({memo:c.memo,message:tx.messages[0],afterHeight:c.height,limit:8});
    if(found.hash){journal.save(current,found.hash);return true;}
    journal.advance(current,found.height);return false;
   }finally{busy=false;}
  },
  async receipt(s,hash){
   const current=check(s);hash=normalizeHash(hash);
   if(busy)throw Error("Wallet request in progress");
   const record=journal.read(current);if(record?.state!=="hash"||record.hash!==hash)throw Error("Unknown World transaction");
   busy=true;
   try{const tx=await rpc.transaction(hash);if(normalizeHash(tx.hash)!==hash)throw Error("Wrong receipt");
    const result=networkReceipt(current,hash,tx.status,tx.height);
    if(result.status!=="pending"){if(gameplay?.status().pendingHash===hash)gameplay.settle(result);journal.clear(current);}
    return result;
   }finally{busy=false;}
  },
  acknowledgeUnknown(s){const current=check(s);if(busy||journal.read(current)?.state!=="request")throw Error("No unresolved wallet request");journal.clear(current);}
 };
}
const farmNames=Object.freeze({claim:"Claim",plant:"Plant",water:"Water",harvest:"Harvest",buySeed:"BuySeed",sellWheat:"SellWheat"});
// Compatible with the original 3D farm controller. Both pages share the scoped journal.
export function createWorldSceneSession(api=createWorldWallet()){
 let scope=null,profile=null,displayProfile=null,busy=false,displayRead=null,revision=0,detailRead=null;
 const cache=lastKnownState();
 const identityScope=()=>scope??api.identityScope?.()??null;
 const restore=()=>{const s=identityScope();if(s)displayProfile=cache.read(s,"profile")?.value??displayProfile;};
 const remember=next=>{if(scope){cache.save(scope,"profile",next);if(next.character)cache.save(scope,"character",next.character);}};
 const pending=()=>scope?api.recovery(scope):null;
 const state=()=>({scope,appearanceScope:identityScope(),snapshot:profile?.snapshot??null,profile,displayProfile:isFullSceneRealm(identityScope()?.realm)?displayProfile:null,stale:!profile&&!!displayProfile,pending:pending(),busy,gameplay:api.sessionStatus?.()??{available:false}});
 async function task(fn){if(busy)throw Error("Another request is in progress");busy=true;revision++;try{return await fn();}finally{busy=false;}}
 async function refresh(quick=false,minHeight=0){const previous=displayProfile;profile=null;if(pending())throw Error("Resolve pending transaction in World actions first");const next=quick&&isFullSceneRealm(scope?.realm)&&typeof api.quickProfile==="function"?await api.quickProfile(scope,previous):await api.profile(scope);if(minHeight&&(!Number.isSafeInteger(next.height)||next.height<minHeight))throw Error("Farm RPC has not reached the confirmed block");profile=next;displayProfile=next;remember(next);return profile.snapshot;}
 return {
  state,...(api.weather?{weather:api.weather,field:api.field}:{}),...(api.wardrobe?{wardrobe:api.wardrobe}:{}),...(api.stellarSession?{stellarSession:api.stellarSession}:{}),
  refreshDetails:async()=>{
   const current=scope,base=profile,version=revision;
   if(!current||busy||pending()||!base?.detailsPending)return false;
   if(detailRead)return detailRead;
   const read=(async()=>{const next=await api.profile(current);if(scope!==current||revision!==version||busy||pending()||profile!==base||next.height<base.height)return false;profile=next;displayProfile=next;remember(next);return true;})();
   detailRead=read;try{return await read;}finally{if(detailRead===read)detailRead=null;}
  },
  isDelegated:command=>api.isDelegated?.(command)===true,
  enableGameplay:(confirmed,minutes)=>task(async()=>{if(!scope||!profile?.snapshot.claimed||pending())throw Error("Claim and sync your farm first");return api.enableGameplay(scope,confirmed,minutes);}),
  endGameplay:confirmed=>task(async()=>{if(!scope||pending())throw Error("Resolve the transaction first");return api.endGameplay(scope,confirmed);}),
  connect:()=>task(async()=>{scope=null;profile=null;displayProfile=null;try{scope=await api.connect();}catch(e){restore();throw e;}restore();if(!pending())return refresh();}),
  resume:()=>task(async()=>{scope=null;profile=null;displayProfile=null;try{scope=await api.resume();}catch(e){restore();throw e;}restore();if(!pending())return refresh();}),
  submitCommand:(command)=>task(async()=>{
   if(!scope||!profile?.snapshot.claimed||pending())throw Error("Refresh a claimed World farm first");
   if(command?.action==="Claim")throw Error("Use the claim action");
   try{return await api.submit(scope,command);}finally{if(pending())profile=null;}
  }),
  refresh:()=>task(refresh),
  refreshPendingView:async()=>{
   const current=scope,record=pending();
   if(!isFullSceneRealm(current?.realm)||!record)throw Error("No pending Full transaction");
   if(displayRead)return displayRead;
   // Concurrent read only: a missing wallet callback must not prevent a chain read.
   const version=revision;const read=(async()=>{const p=typeof api.quickProfile==="function"?await api.quickProfile(current,displayProfile):await api.profile(current);const latest=scope===current&&revision===version?pending():null;
    if(latest&&latest.state===record.state&&latest.hash===record.hash){displayProfile=p;remember(p);}
    return p.snapshot;
   })();
   displayRead=read;try{return await read;}finally{if(displayRead===read)displayRead=null;}
  },
  reviewUnknown:(confirmed)=>task(async()=>{if(confirmed!==true||!scope||pending()?.state!=="request")throw Error("Confirm wallet history first");await api.acknowledgeUnknown(scope);return refresh();}),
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
   if(r.status!=="pending"){try{await refresh(true,isFullSceneRealm(scope?.realm)?r.height??0:0);}catch{return {...r,refreshFailed:true};}}
   return r;
  })
 };
}
