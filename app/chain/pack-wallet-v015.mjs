import {checkedAutoSignMinutes} from "./session-duration.mjs";
import {v015SessionActionAllowed} from "./gameplay-session.mjs";
import {gameplayV015Call,preflightV015NftListing} from "./gameplay-v015.mjs";
// Manual-only candidate checkout. The default configuration is disabled.
// A release must supply independently verified World actor and readiness proof.
import {createAdena} from "./adena.mjs";
import {createRpc,validAddress,GNO_CHAIN_ID,GROW_REALM,normalizeHash} from "./gno-rpc.mjs";
import {chainScope,networkReceipt} from "./contract.mjs";
import {pendingJournal} from "./pending-journal.mjs";
import {parseGrowAmount,GROW_MAX} from "./grow-contract.mjs";
import {createCandidateReader,decodeCandidateString} from "./reader-v015.mjs";
import {WORLD_V015_REALM,candidateReleaseReady,candidateWorldCall} from "./onboarding-v015.mjs";
import {verifyPackReceipt,PACK_TREASURY} from "./pack-checkout-v015.mjs";
export function createCandidatePackWallet({rpc=createRpc(),verifiedWorldActor=null,readiness=async()=>null,storage=globalThis.sessionStorage,wallet:injected,gameplayFactory=null}={}){
 let scope=null,busy=false,authorized=null,gameplaySession=null,sessionProfession=null;
 const sessionStatus=()=>({available:typeof gameplayFactory==="function",...gameplaySession?.status()});
 const reader=createCandidateReader({rpc,verifiedWorldActor,readiness});
 const journal=pendingJournal(storage);
 const wallet=injected??createAdena(undefined,{preferExisting:true,injectionWaitMs:2400,callBuilder(account,realm,command){
  if(!authorized||authorized.account!==account||authorized.realm!==realm||authorized.command!==command)throw Error("No reviewed package transaction");
  const {action,args}=command;
  return {messages:[{type:"/vm.m_call",value:{caller:account,send:"",pkg_path:realm,func:action,args}}]};
 }});
 async function checkRelease(){
  if(!validAddress(verifiedWorldActor)||verifiedWorldActor===PACK_TREASURY||!candidateReleaseReady(await readiness()))throw Error("Verified V0.1.5 release required");
  const n=await rpc.status();if(n.chainId!==GNO_CHAIN_ID)throw Error("Wrong network");
 }
 async function live(){
  await checkRelease();
  if(!scope||await wallet.account()!==scope.account)throw Error("Wallet account changed; reconnect");
  return scope;
 }
 const task=async fn=>{if(busy)throw Error("Another wallet request is in progress");busy=true;try{return await fn();}finally{busy=false;}};
 async function submit(current,realm,command){
  if(gameplaySession?.status().unresolved)throw Error("Review the gameplay session first");
  if(journal.read(current))throw Error("Resolve pending transaction first");
  let started=false;
  const beforeRequest=()=>{if(started)throw Error("Duplicate request");journal.begin(current);started=true;};
  authorized={account:current.account,realm,command};
  try{
   if(wallet.supportsBeforeRequest!==true)beforeRequest();
   const hash=normalizeHash(await wallet.submit(current.account,realm,command,{beforeRequest}));
   journal.save(current,hash);
   return networkReceipt(current,hash,"pending");
  }finally{authorized=null;}
 }
 async function sessionAdmin(kind,confirmed,minutes=10){
  if(kind==="enable")minutes=checkedAutoSignMinutes(minutes);
  const c=await live();
  if(confirmed!==true||journal.read(c)||typeof gameplayFactory!=="function")throw Error("Session unavailable or transaction pending");
  if(kind==="enable"){
   const proof=await readiness();
   if(proof?.sessionPolicyVerified!==true)throw Error("Verified V015 session release required");
   const {profession}=await reader.profile(c.account);
   if(profession.state!=="CLAIMED"||!profession.claimed)throw Error("Claim your profession first");
   if(!gameplaySession)gameplaySession=await gameplayFactory({realm:WORLD_V015_REALM,candidateReadiness:readiness,readProfession:async owner=>(await reader.profile(owner)).profession});
   sessionProfession=profession;
  }else if(!gameplaySession)throw Error("No session to end");
  const hooks={expectedMaster:c.account,beforeApproval:()=>journal.begin(c),onHash:hash=>journal.save(c,hash)};
  try{
   const result=await (kind==="enable"?gameplaySession.enable({...hooks,confirmed:true,minutes,budgetUgnot:500000n}):gameplaySession.end(hooks));
   const state=gameplaySession.status();
   if(result?.hash||result?.verifiedGrant===true&&state.active===true||result?.verifiedEnded===true&&!state.address&&!state.unresolved){if(journal.read(c))journal.clear(c);}
   if(kind==="end"&&!state.address)sessionProfession=null;
   return result;
  }catch(e){if(e?.definitiveSessionFailure===true&&journal.read(c))journal.clear(c);throw e;}
 }
 async function allowance(owner){return parseGrowAmount(await rpc.queryRealm(GROW_REALM,"Allowance",[owner,verifiedWorldActor]),GROW_MAX);}
 return {
  connect:()=>task(async()=>{if(gameplaySession?.status().address)throw Error("End the current gameplay session before reconnecting");scope=null;await checkRelease();const account=await wallet.connect();if(!validAddress(account)||account===verifiedWorldActor||account===PACK_TREASURY)throw Error("Invalid pack buyer");scope=chainScope(GNO_CHAIN_ID,WORLD_V015_REALM,account);journal.read(scope);return scope;}),
  resume:expected=>task(async()=>{if(gameplaySession?.status().address)throw Error("End the current gameplay session before reconnecting");scope=null;await checkRelease();const account=await wallet.account();if((expected!==undefined&&account!==expected)||!validAddress(account)||account===verifiedWorldActor||account===PACK_TREASURY)throw Error("Wallet account changed; reconnect");scope=chainScope(GNO_CHAIN_ID,WORLD_V015_REALM,account);journal.read(scope);return scope;}),
  worldAction:(action,args,confirmed)=>task(async()=>{
   const c=await live();
   if(confirmed!==true||journal.read(c))throw Error("Explicit manual approval required");
   const tx=candidateWorldCall({account:c.account,action,args,readiness:await readiness()});
   const profile=await reader.profile(c.account),p=profile.profession,items=profile.wardrobe.items;
   if(action==="StartProfession"&&p.state!=="AVAILABLE")throw Error("Profession already selected or character missing");
   if(action==="ClaimProfessionStarter"&&p.state!=="SELECTED")throw Error("Starter unavailable");
   if(action==="CosmeticEquip"&&!items.some(x=>x.id===args[0]&&!x.equipped))throw Error("Cosmetic not available");
   if(action==="CosmeticUnequip"&&!items.some(x=>x.equipped&&["hair","head","top","bottom","feet","accessory"][args[0]]===x.slot))throw Error("Slot already default");
   if(action==="CosmeticRestoreDefault"&&!items.some(x=>x.equipped))throw Error("Outfit already default");
   if(action==="CosmeticTransfer")throw Error("Use verified NFT trade flow");
   const value=tx.messages[0].value;
   return submit(c,WORLD_V015_REALM,{action:value.func,args:value.args});
  }),
  scope:()=>scope,
  sessionStatus,
  isDelegated:command=>gameplaySession?.status().active===true&&v015SessionActionAllowed(sessionProfession,command),
  enableGameplay:(confirmed,minutes)=>task(()=>sessionAdmin("enable",confirmed,minutes)),
  endGameplay:confirmed=>task(()=>sessionAdmin("end",confirmed)),
  gameplay:(command,confirmed)=>task(async()=>{
   const c=await live();
   if(confirmed!==true||journal.read(c))throw Error("Explicit manual approval required");
   const {profession}=await reader.profile(c.account);
   const tx=gameplayV015Call({account:c.account,profession,command,readiness:await readiness()});
   const value=tx.messages[0].value;
   if(gameplaySession?.status().unresolved)throw Error("Review the gameplay session first");
   if(gameplaySession?.status().active&&v015SessionActionAllowed(profession,command)){
    const result=await gameplaySession.submit(command,{expectedMaster:c.account,beforeBroadcast:hash=>{journal.begin(c);journal.save(c,hash);}});
    return networkReceipt(c,normalizeHash(result.hash),"pending");
   }
   await preflightV015NftListing(rpc,c.account,command);
   if(await wallet.account()!==c.account)throw Error("Wallet account changed; reconnect");
   return submit(c,WORLD_V015_REALM,{action:value.func,args:value.args});
  }),
  quote:id=>task(async()=>reader.quote((await live()).account,id)),
  approve:(id,confirmed,reviewedAmount)=>task(async()=>{const c=await live();if(confirmed!==true||journal.read(c))throw Error("Explicit approval required");const q=await reader.quote(c.account,id);if(typeof reviewedAmount!=="bigint"||reviewedAmount!==q.amount)throw Error("Package price changed; review again");if(q.status!=="review-approval")throw Error("Exact quote and zero allowance required");return submit(c,GROW_REALM,{action:"Approve",args:[verifiedWorldActor,String(q.amount)]});}),
  revoke:confirmed=>task(async()=>{const c=await live();if(confirmed!==true||journal.read(c))throw Error("Explicit approval required");if(await allowance(c.account)===0n)throw Error("No allowance to revoke");return submit(c,GROW_REALM,{action:"Approve",args:[verifiedWorldActor,"0"]});}),
  purchase:(id,confirmed,reviewedAmount)=>task(async()=>{const c=await live();if(confirmed!==true||journal.read(c))throw Error("Explicit payment approval required");const q=await reader.quote(c.account,id);if(typeof reviewedAmount!=="bigint"||reviewedAmount!==q.amount)throw Error("Package price changed; review again");if(q.status!=="review-payment")throw Error("Exact confirmed allowance required");return submit(c,WORLD_V015_REALM,{action:"BuyGrowPack",args:[q.pack.id,"1",String(q.amount)]});}),
  pending:()=>scope?journal.read(scope):null,
  receipt:()=>task(async()=>{const c=await live(),p=journal.read(c);if(p?.state!=="hash")throw Error("Review wallet history first");const r=await rpc.transaction(p.hash);if(normalizeHash(r.hash)!==p.hash)throw Error("Wrong receipt");const result=networkReceipt(c,p.hash,r.status,r.height);if(r.status!=="pending"){if(!Number.isSafeInteger(r.height)||r.height<1)throw Error("Missing committed height");if(gameplaySession?.status().pendingHash===p.hash)gameplaySession.settle(result);journal.clear(c);}return result;}),
  // A confirmed transaction alone is not proof of pack delivery.
  verifyDelivery:(id,amount,result)=>task(async()=>{const c=await live();if(result?.scope?.account!==c.account||result?.scope?.realm!==c.realm||result?.scope?.chainId!==c.chainId||result?.status!=="confirmed")throw Error("Confirmed scoped receipt required");const chain=await rpc.transaction(normalizeHash(result.hash));if(chain.status!=="confirmed")throw Error("Transaction not confirmed");const [receipt,remaining]=await Promise.all([rpc.queryRealm(WORLD_V015_REALM,"GrowPackReceipt",[c.account,id]).then(decodeCandidateString),allowance(c.account)]);return verifyPackReceipt({id,amount,receipt,allowance:remaining,transactionConfirmed:true});}),
  acknowledgeUnknown:confirmed=>task(async()=>{const c=await live();if(confirmed!==true||journal.read(c)?.state!=="request")throw Error("Review Adena history first");journal.clear(c);})
 };
}
