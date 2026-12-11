import {WORLD_V015_REALM,candidateReleaseReady} from "./onboarding-v015.mjs";
import {gameplayV015Call,gameplayV015Allowed} from "./gameplay-v015.mjs";
import {GNO_CHAIN_ID,GNO_RPC,WORLD_FULL_REALM,validAddress,normalizeHash,createRpc,WORLD_V012_REALM,WORLD_V013_REALM,isStarterWorldRealm} from "./gno-rpc.mjs";
import {worldCall} from "./world-contract.mjs";
import {craftsmanV01ActionAllowed,craftsmanV01Call} from "./craftsman-v01-contract.mjs";
import {farmerV01ActionAllowed,farmerV01Call} from "./farmer-v01-contract.mjs";
import {rancherV01ActionAllowed,rancherV01Call} from "./rancher-v01-contract.mjs";
import {chefV01ActionAllowed,chefV01Call} from "./chef-v01-contract.mjs";

// Candidate browser transport. No external scripts, storage, master key or
// implicit consent. Import the official SDK from a reviewed same-origin bundle.
// Only the explicitly selected Onyx test mode may load this transport.
const actions=new Set(["Plant","Water","Harvest","PlantBatch","WaterBatch","HarvestBatch","PlantCorn","PlantVegetables","PlantNamedCrop","WaterFarmerCrop","FertilizeCorn","FertilizeVegetables","HarvestCorn","HarvestVegetables","PlantFarmerBatch","WaterFarmerBatch","FertilizeFarmerBatch","HarvestFarmerBatch","RefillWater"]);
export const sessionActionAllowed=action=>actions.has(action);
// App-level production allowlist. The on-chain grant is realm-wide, not function-wide.
const v012Production=new Set(["FertilizeWheat","FertilizeWheatBatch","HarvestWheatWithStraw","PlantLandCrop","PlantLandCropBatch","SprayCrop","TreatCrop","FeedLivestock","WaterLivestock","CleanLivestock","TreatLivestock","CollectHen","CollectCow","CollectAnimalManure","FeedBeeColony","CollectHoney","CollectBeeswax","FillLivestockWater","FillApiaryWater","StartRanchFeed","CollectRanchFeed","StartCompost","CollectCompost","GatherKitchenWater","StartRecipe","StartRecipeBatch","FinishMeal","FinishMealBatch","GatherWood","StartCraft","StartCraftBatch","FinishCraft","FinishCraftBatch","FinishFarmTool"]);
export const v012SessionActionAllowed=action=>sessionActionAllowed(action)||v012Production.has(action);
export const v013SessionActionAllowed=action=>v012SessionActionAllowed(action)||action==="CollectManure";
export const worldSessionActionAllowed=(realm,action)=>realm===WORLD_V013_REALM?v013SessionActionAllowed(action):isStarterWorldRealm(realm)?v012SessionActionAllowed(action):realm===WORLD_FULL_REALM&&sessionActionAllowed(action);
// V015 delegated operations must satisfy both production-only and permanent role policies.
export function v015SessionActionAllowed(profession,command){
 return v013SessionActionAllowed(command?.action)&&gameplayV015Allowed(profession,command);
}
const b64=bytes=>btoa(String.fromCharCode(...bytes));
const integer=(v,name)=>{if(typeof v!=="string"||!/^(0|[1-9][0-9]*)$/.test(v))throw Error("Invalid "+name);return v;};
const amount=v=>{if(v==="")return 0n;if(typeof v!=="string"||!/^([1-9][0-9]*|0)ugnot$/.test(v))throw Error("Invalid session budget");return BigInt(v.slice(0,-5));};
const pubKeyType="/tm.PubKeySecp256k1";
// Explicit candidate namespace, not a deployed or approved release claim.
export const CANDIDATE_GAMEPLAY_REALM=WORLD_FULL_REALM.replace(/world_full$/,"growhaven_v0_1");
function sessionRealm(realm){
 if(realm!==WORLD_FULL_REALM&&realm!==CANDIDATE_GAMEPLAY_REALM&&realm!==WORLD_V015_REALM&&!isStarterWorldRealm(realm))throw Error("Invalid gameplay session realm");
 return realm;
}
const candidateValidators=new Map([
 ["Farmer",[farmerV01ActionAllowed,farmerV01Call]],
 ["Rancher",[rancherV01ActionAllowed,rancherV01Call]],
 ["Chef",[chefV01ActionAllowed,chefV01Call]],
 ["Craftsman",[craftsmanV01ActionAllowed,craftsmanV01Call]]
]);
function candidatePolicy(role){
 const policy=candidateValidators.get(role);
 if(!policy)throw Error("Explicit candidate profession required");
 return policy;
}
export function gameplayGrant(master,publicKey,expiresAt,budget,realm=WORLD_FULL_REALM){
 realm=sessionRealm(realm);
 if(!validAddress(master)||!publicKey||publicKey.type_url!==pubKeyType||!(publicKey.value instanceof Uint8Array)||publicKey.value.length!==35||publicKey.value[0]!==10||publicKey.value[1]!==33||![2,3].includes(publicKey.value[2]))throw Error("Invalid session public key");
 if(!Number.isSafeInteger(expiresAt)||expiresAt<=0||typeof budget!=="bigint"||budget<1n||budget>2000000n)throw Error("Invalid gameplay grant");
 return {messages:[{type:"/auth.m_create_session",value:{creator:master,session_key:publicKey,expires_at:String(expiresAt),allow_paths:["vm/exec:"+realm],spend_limit:budget+"ugnot",spend_period:"0"}}]};
}
export function verifyGameplayGrant(record,expected,now){
 if(!record||record.address!==expected.address||record.master_address!==expected.master||record.public_key?.["@type"]!==pubKeyType||record.public_key?.value!==expected.publicKey||record.expires_at!==expected.expiresAt||record.expires_at<=now||(record.spend_period!==undefined&&record.spend_period!==0)||!Array.isArray(record.allow_paths)||record.allow_paths.length!==1||record.allow_paths[0]!=="vm/exec:"+sessionRealm(expected.realm??WORLD_FULL_REALM)||amount(record.spend_limit)!==expected.budget)throw Error("On-chain session does not match the approved grant");
 const used=amount(record.spend_used??"");if(used>expected.budget)throw Error("Invalid session spend");
 return {accountNumber:integer(record.account_number,"session account number"),sequence:integer(record.sequence,"session sequence"),remaining:expected.budget-used};
}
// A simulation gas ceiling is not a fee authorization. Bound it by consensus
// and a local resource cap; actual signed fees retain the per-action/lifetime caps.
const gameplayGasCap=200000000n;
export function gameplaySimulationLimit(maxGas){
 if(typeof maxGas!=="string"||!/^(?:-1|[1-9][0-9]*)$/.test(maxGas))throw Error("Cannot verify Onyx block gas limit");
 const limit=BigInt(maxGas);
 return limit===-1n||limit>gameplayGasCap?gameplayGasCap:limit;
}
export function gameplayFee(used,price,remaining,limit=gameplayGasCap){
 if(typeof limit!=="bigint"||limit<=0n||limit>gameplayGasCap)throw Error("Invalid gameplay gas limit");
 if(typeof used!=="bigint"||used<=0n||typeof remaining!=="bigint")throw Error("Invalid gas estimate");
 const wanted=(used*130n+99n)/100n+20000n;
 if(wanted>limit)throw Error("Gameplay gas limit exceeded; no transaction was sent.");
 if(price!==null&&(!Number.isSafeInteger(price?.amount)||price.amount<=0||!Number.isSafeInteger(price.gas)||price.gas<=0||price.denom!=="ugnot"))throw Error("Invalid Onyx gas price");
 const minimum=price===null?1n:(wanted*BigInt(price.amount)+BigInt(price.gas)-1n)/BigInt(price.gas);
 const fee=minimum>0n?minimum:1n;
 if(fee>200000n||fee>remaining)throw Error("Gameplay gas budget exhausted");
 return {gas_wanted:wanted,gas_fee:fee+"ugnot"};
}
// Only a structured, explicit CheckTx fee rejection proves that this fresh grant
// was not accepted. Missing callbacks and generic failures remain unresolved.
export function sessionApprovalError(result){
 const detail=[result?.data?.error,result?.data?.error?.message,result?.message].filter(value=>typeof value==="string").join(" ");
 const fee=/InsufficientFeeError/i.test(detail);
 const rejected=result?.status==="failure"&&result?.type==="TRANSACTION_FAILED"&&/broadcast_tx_sync failed:\s*\/std\.InsufficientFeeError\b/i.test(detail);
 const error=Error(fee?"Network fee rejected (InsufficientFeeError). The Adena approval fee is separate from the 0.5 GNOT session limit. Check the network fee in Adena; retry only after this request is resolved.":"Session approval not confirmed. Check Adena Activity and Manage Sessions before retrying.");
 if(rejected)error.definitiveSessionFailure=true;
 return error;
}
export function sessionFeeRate(price){
 if(!Number.isSafeInteger(price?.amount)||price.amount<=0||!Number.isSafeInteger(price?.gas)||price.gas<=0||price.denom!=="ugnot")return "";
 return ` Current Onyx minimum: ${price.amount} ugnot per ${price.gas} gas (block rate, not an activation quote).`;
}
// Adena's session-admin UI uses a 2M gas fallback and a 1000ugnot fee floor.
 // Dapp DoContract reads numeric gasWanted/gasFee from its request, not the session budget.
export function sessionAdminFee(price,used=null){
 if(!Number.isSafeInteger(price?.amount)||price.amount<=0||!Number.isSafeInteger(price?.gas)||price.gas<=0||price.denom!=="ugnot")throw Error("Cannot verify Onyx gas price; no wallet request was sent.");
 if(used!==null&&(typeof used!=="bigint"||used<=0n||used>10000000n))throw Error("Invalid session gas estimate");
 const wanted=used===null?2000000n:(used*120n+99n)/100n;
 if(wanted>10000000n)throw Error("Session gas limit exceeded");
 const minimum=(wanted*BigInt(price.amount)+BigInt(price.gas)-1n)/BigInt(price.gas);
 const fee=minimum<1000n?1000n:minimum;
 if(fee>200000n)throw Error("Session approval fee exceeds 0.2 GNOT safety ceiling. No wallet request was sent.");
 return {gasWanted:Number(wanted),gasFee:Number(fee)};
}
async function boundedRequest(request,ms,message){
 let timer;try{return await Promise.race([Promise.resolve().then(request),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(message)),ms);})]);}finally{clearTimeout(timer);}
}
// A known committed admin receipt is different from an ordinary work receipt.
export function sessionAdminRecovery(kind,status){
 if(!["enable","end"].includes(kind)||!["confirmed","failed"].includes(status))throw Error("Invalid session recovery outcome");
 return (kind==="enable"&&status==="failed")||(kind==="end"&&status==="confirmed")?"clear":"review";
}
export function createGameplaySession({sdk,adena,rpc=createRpc(),cryptoApi=globalThis.crypto,now=()=>Math.floor(Date.now()/1000),approvalTimeout=90000,accountTimeout=20000,networkTimeout=15000,grantPollMs=1500,realm=WORLD_FULL_REALM,candidateRole=null,candidateReadiness=async()=>null,readProfession=null}){
 realm=sessionRealm(realm);
 const v015=realm===WORLD_V015_REALM;
 const [allowed,buildCall]=v015?[v013SessionActionAllowed,null]:isStarterWorldRealm(realm)||realm===WORLD_FULL_REALM?[action=>worldSessionActionAllowed(realm,action),worldCall]:candidatePolicy(candidateRole);
 async function checkedProfession(master){
  const readiness=await candidateReadiness();
  // The chain's grant is realm-wide, not per-function. An explicit release
  // audit must verify delegated behavior before enabling this transport.
  if(!candidateReleaseReady(readiness)||readiness.sessionPolicyVerified!==true||typeof readProfession!=="function")throw Error("Verified V015 session release required");
  const profession=await readProfession(master);
  if(profession?.state!=="CLAIMED"||profession.claimed!==true||!candidateValidators.has(profession.role))throw Error("Claim your permanent profession first");
  return {profession,readiness};
 }
 // SDK must be bundled locally and verified before production use.
 let session=null,signer=null,provider=null,busy=false,unresolved=false,pendingHash=null,pendingAdmin=null,stage="";
 const clear=()=>{session=null;signer=null;provider=null;pendingHash=null;pendingAdmin=null;unresolved=false;};
 async function locked(fn){if(busy)throw Error("Gameplay session request in progress");busy=true;try{return await fn();}finally{busy=false;stage="";}}
 async function account(){const a=await boundedRequest(()=>adena.GetAccount(),accountTimeout,"Adena account read timed out. Open Adena and check your account.");if(a?.status!=="success"||a.code!==0||a.data?.chainId!==GNO_CHAIN_ID||!validAddress(a.data.address))throw Error("Connect Adena to Onyx first");return a.data.address;}
 async function verifyNetwork(p){const s=await boundedRequest(()=>p.getStatus(),networkTimeout,"Onyx status check timed out. Check your connection.");if(s.node_info?.network!==GNO_CHAIN_ID||s.sync_info?.catching_up!==false)throw Error("Wrong or unsynced Onyx network");return s;}
 async function adminRequest(p,request){
  stage="Calculating Onyx session fee…";
  const price=await boundedRequest(()=>p.getGasPrice(),networkTimeout,"Onyx gas price unavailable; no wallet request was sent.");
  // Use Adena's documented-in-source fallback rather than a made-up simulation signature.
  return {...request,...sessionAdminFee(price),networkInfo:{chainId:GNO_CHAIN_ID,rpcUrl:GNO_RPC}};
 }
 async function readGrant(){
  if(!session||!signer||!provider||now()>=session.expiresAt)throw Error("Gameplay session expired or inactive");
  const [network,raw,master]=await Promise.all([verifyNetwork(provider),boundedRequest(()=>provider.getSession(session.master,session.address),networkTimeout,"Onyx session verification timed out. Review Adena Manage Sessions."),account()]);
  const verified=verifyGameplayGrant(raw,session,now());
  if(master!==session.master)throw Error("Wallet account changed");
  if(now()>=session.expiresAt)throw Error("Gameplay session expired");
  return {...verified,network};
 }
 // Poll the exact generated grant while the wallet callback is outstanding.
 // An unsuccessful probe has no side effect, and a late callback cannot mutate state.
 async function waitForApproval(grant,verify=readGrant,proofResult={verifiedGrant:true},timeoutMessage="Adena did not return a session result. Review Activity and Manage Sessions; do not approve again yet."){
  let timer,deadline,reading=false,stopped=false;
  const proof=new Promise(resolve=>{
   timer=setInterval(async()=>{
    if(stopped||reading)return;
    reading=true;
    try{await verify();if(!stopped)resolve(proofResult);}
    catch{/* Not yet committed, unavailable RPC, or mismatched grant: keep waiting. */}
    finally{reading=false;}
   },grantPollMs);
  });
  try{
   const wallet=Promise.resolve().then(()=>adena.DoContract(grant,true)).then(result=>({result}));
   const timeout=new Promise((_,reject)=>{deadline=setTimeout(()=>reject(Error(timeoutMessage)),approvalTimeout);});
   return await Promise.race([wallet,proof,timeout]);
  }finally{stopped=true;clearInterval(timer);clearTimeout(deadline);}
 }
 function status(){return {active:!!session&&!!signer&&!unresolved&&now()<session.expiresAt,busy,unresolved,expiresAt:session?.expiresAt??null,durationSeconds:session?.durationSeconds??null,address:session?.address??null,pendingHash,stage};}
 async function enable({confirmed=false,minutes=10,budgetUgnot=500000n,expectedMaster,beforeApproval=()=>{},onHash=()=>{}}={}){
  return locked(async()=>{
   if(confirmed!==true||!Number.isInteger(minutes)||minutes<1||minutes>60||typeof budgetUgnot!=="bigint"||budgetUgnot<1n||budgetUgnot>2000000n)throw Error("Explicit bounded session consent is required");
   if(session||unresolved)throw Error("End or review the previous session first");
   if(!sdk?.GnoWallet||!sdk?.GnoJSONRPCProvider||!sdk?.secp256k1PubKeyToAny||!adena?.DoContract)throw Error("Session SDK or Adena unavailable");
   stage="Checking Adena account…";const master=await account();if(master!==expectedMaster)throw Error("Wallet account changed");
   if(v015)await checkedProfession(master);
   stage="Connecting to Onyx…";provider=await boundedRequest(()=>sdk.GnoJSONRPCProvider.create(GNO_RPC),networkTimeout,"Onyx connection timed out before wallet approval.");await verifyNetwork(provider);
   stage="Preparing gameplay key…";signer=await boundedRequest(()=>sdk.GnoWallet.createRandom({addressPrefix:"g"}),networkTimeout,"Gameplay key preparation timed out.");signer.connect(provider);
   const [key,address]=await boundedRequest(()=>Promise.all([signer.getSigner().getPublicKey(),signer.getAddress()]),networkTimeout,"Gameplay key read timed out.");const expiresAt=now()+minutes*60;
   if(!validAddress(address)||address===master)throw Error("Invalid delegated account");
   const wrapped=sdk.secp256k1PubKeyToAny(key),grant=await adminRequest(provider,gameplayGrant(master,wrapped,expiresAt,budgetUgnot,realm));
   if(await account()!==master)throw Error("Wallet account changed before approval");
   session={master,address,publicKey:b64(key),wrapped,expiresAt,durationSeconds:minutes*60,budget:budgetUgnot,realm};
   // Unknown approval outcomes must not trigger another grant.
   unresolved=true;
   try{
    beforeApproval();
    stage="Approve in Adena, then close its result screen.";
    // Keep the result visible on mobile: false also disables notification and auto-closes the result.
    const approval=await waitForApproval(grant);
    if(approval.verifiedGrant){unresolved=false;return {verifiedGrant:true,...status()};}
    const result=approval.result;
    if(result?.status!=="success"||result.code!==0)throw sessionApprovalError(result);
    const hash=normalizeHash(result.data?.hash??result.data?.txhash??result.data?.txHash??result.data?.transactionHash);pendingHash=hash;pendingAdmin="enable";onHash(hash);
    stage="Confirming on Onyx…";const receipt=await waitReceipt(hash);if(receipt.status==="failed"){const error=Error("Session creation failed on-chain. Check the transaction and network fee before retrying.");error.definitiveSessionFailure=true;throw error;}if(receipt.status!=="confirmed")throw Error("Session authorization receipt not confirmed");stage="Verifying session permissions…";await readGrant();pendingHash=null;pendingAdmin=null;unresolved=false;return {hash,...status()};
   }catch(e){
    if(e?.definitiveSessionFailure===true){
     // Diagnose the wallet fee without setting it, resending, or requiring another approval.
     if(e.message.includes("InsufficientFeeError")&&provider?.getGasPrice){
      try{const rate=await boundedRequest(()=>provider.getGasPrice(),4000,"Gas price unavailable");e.message+=sessionFeeRate(rate);}catch{/* Keep the original rejection if the read fails. */}
     }
     clear();
     }else{
     // An exact on-chain grant proves authorization even if the popup callback is lost.
     // Never infer success from a missing receipt, or resubmit the grant.
     stage="Checking authorization on Onyx…";
     try{await readGrant();pendingHash=null;pendingAdmin=null;unresolved=false;return {verifiedGrant:true,...status()};}catch{/* Keep unresolved; no signing or retry. */}
     signer=null;provider=null;
    }
    throw e;
   }
  });
 }
 async function submit(command,{expectedMaster,beforeBroadcast}={}){
  return locked(async()=>{
   if(unresolved||!allowed(command?.action))throw Error("Gameplay action requires manual wallet approval");
   if(!session||session.master!==expectedMaster||typeof beforeBroadcast!=="function")throw Error("Session scope or recovery journal unavailable");
   const grant=await readGrant();
   let call;
   if(v015){
    const {profession,readiness}=await checkedProfession(session.master);
    if(!v015SessionActionAllowed(profession,command))throw Error("Gameplay action requires manual wallet approval");
    call=gameplayV015Call({account:session.master,profession,command,readiness});
   }else call=buildCall(session.master,realm,command);
   const msg=call.messages[0];
   if(msg.type!=="/vm.m_call"||msg.value.pkg_path!==realm||msg.value.caller!==session.master||msg.value.send!=="")throw Error("Invalid gameplay transaction scope");
   const messages=[{type_url:msg.type,value:sdk.MsgCall.encode({...msg.value,max_deposit:""}).finish()}];
   // Match the native Gno CLI strategy: a high consensus-bounded simulation
   // meter with a blank signature; never broadcast or sign this probe.
   const height=Number(grant.network.sync_info.latest_block_height);
   if(!Number.isSafeInteger(height)||height<1)throw Error("Invalid Onyx block height");
   const [consensus,price]=await boundedRequest(()=>Promise.all([provider.getConsensusParams(height),provider.getGasPrice()]),networkTimeout,"Onyx gas configuration unavailable; no transaction was sent.");
   const limit=gameplaySimulationLimit(consensus?.consensus_params?.Block?.MaxGas);
   const probe={messages,fee:{gas_wanted:limit,gas_fee:"1ugnot"},memo:"",signatures:[{pub_key:session.wrapped,signature:new Uint8Array(),session_addr:session.address}]};
   let estimate;
   try{estimate=await boundedRequest(()=>provider.simulateTx(probe),30000,"Gameplay simulation timed out; no transaction was sent.");}
   catch(e){if(/out.?of.?gas/i.test(String(e?.message)))throw Error("Gameplay exceeds the simulation gas limit ("+limit+" gas). No transaction was sent.");throw e;}
   const current=await readGrant();
   if(current.sequence!==grant.sequence||current.accountNumber!==grant.accountNumber)throw Error("Session sequence changed; retry before signing");
   const fee=gameplayFee(estimate.gas_used,price,current.remaining,limit);
   const tx={messages,fee,memo:"",signatures:[]};
   const signed=await signer.signTransaction(tx,sdk.decodeTxMessages,{accountNumber:current.accountNumber,sequence:current.sequence});
   if(signed.signatures?.length!==1||!signed.signatures[0].signature?.length)throw Error("Missing delegated signature");
   signed.signatures[0].session_addr=session.address;
   // Compute the deterministic hash before dispatch; a lost response can
   // be reconciled without sending the transaction a second time.
   const bytes=sdk.Tx.encode(signed).finish();
   const hash=b64(new Uint8Array(await cryptoApi.subtle.digest("SHA-256",bytes)));
   const normalized=normalizeHash(hash);beforeBroadcast(normalized);
   pendingHash=normalized;unresolved=true;
   try{
    const result=await signer.sendTransaction(signed,sdk.TransactionEndpoint.BROADCAST_TX_COMMIT);
    if(normalizeHash(result?.hash)!==pendingHash)throw Error("Unexpected session transaction hash");
   }catch{/* No retry or manual-sign fallback once signed bytes may have left. */}
   return {hash:pendingHash};
  });
 }
 async function waitReceipt(hash){return boundedRequest(async()=>{let r=await rpc.transaction(hash);for(let i=0;i<6&&r.status==="pending";i++){await new Promise(resolve=>setTimeout(resolve,1200));r=await rpc.transaction(hash);}if(normalizeHash(r.hash)!==hash)throw Error("Wrong session receipt");return r;},45000,"Onyx confirmation timed out. Check the recorded transaction; do not resend.");}
 function settle(r){
  if(!pendingHash||normalizeHash(r.hash)!==pendingHash)throw Error("Wrong session receipt");
  if(r.status!=="confirmed"&&r.status!=="failed")return r;
  if(pendingAdmin){
   if(!Number.isSafeInteger(r.height)||r.height<1)throw Error("Missing committed session height");
   const outcome=sessionAdminRecovery(pendingAdmin,r.status);
   if(outcome==="clear"){clear();return r;}
   // A recovered grant must never restore a discarded private signer.
   signer=null;provider=null;unresolved=true;
  }else unresolved=false;
  pendingHash=null;pendingAdmin=null;return r;
 }
 async function check(){
  return locked(async()=>{
   if(!pendingHash||!unresolved)throw Error("No delegated transaction to check");
   const r=await rpc.transaction(pendingHash);
   if(normalizeHash(r.hash)!==pendingHash)throw Error("Wrong session receipt");
   if(r.status!=="confirmed"&&r.status!=="failed")return r;
   // Re-read the authorization and budget before enabling another write.
   // A revoked/expired grant remains blocked; never auto-fallback.
   return settle(r);
  });
 }
 // A successful, height-pinned account session list is authoritative for
 // whether this exact key still exists. RPC errors and malformed rows are not absence.
 async function sessionList(p,master){
  const s=await verifyNetwork(p),height=Number(s.sync_info.latest_block_height);
  if(!Number.isSafeInteger(height)||height<1)throw Error("Invalid Onyx block height");
  const rows=await boundedRequest(()=>p.getSessions(master,height),networkTimeout,"Onyx session list unavailable");
  if(!Array.isArray(rows)||rows.some(row=>!validAddress(row?.address)||row.master_address!==master))throw Error("Invalid Onyx session list");
  return {height,rows};
 }
 async function end({expectedMaster,beforeApproval=()=>{},onHash=()=>{}}={}){
  return locked(async()=>{
   if(!session){clear();return;}
   if(pendingHash)throw Error("Check the delegated transaction before ending the session");
   // Destroy local signer first even if wallet refuses revocation.
   const record=session;signer=null;provider=null;unresolved=true;
   if(expectedMaster!==record.master||await account()!==record.master)throw Error("Return to the original Adena account to revoke");
   const p=await boundedRequest(()=>sdk.GnoJSONRPCProvider.create(GNO_RPC),networkTimeout,"Onyx connection timed out before revocation.");await verifyNetwork(p);
   const revoke=await adminRequest(p,{messages:[{type:"/auth.m_revoke_session",value:{creator:record.master,session_key:record.wrapped}}]});
   if(await account()!==record.master)throw Error("Wallet account changed before revocation");
   // The normal receipt path remains usable even when the list query is unavailable.
   stage="Checking session on Onyx…";
   let initial;
   try{const snapshot=await sessionList(p,record.master);if(snapshot.rows.some(row=>row.address===record.address))initial=snapshot;}catch{/* Cannot use absence proof without prior membership. */}
   const verifyEnded=async()=>{
    if(!initial)throw Error("Prior session membership not verified");
    const current=await sessionList(p,record.master);
    if(current.height<=initial.height||current.rows.some(row=>row.address===record.address))throw Error("Session removal not confirmed");
    // Expiry alone is not proof of a committed revoke.
    if(now()>=record.expiresAt)throw Error("Session expired; review the revocation receipt");
   };
   beforeApproval();stage="Approve revocation in Adena, then close its result screen.";
   try{
    const approval=await waitForApproval(revoke,verifyEnded,{verifiedEnded:true},"Adena did not return a revocation result. Check Manage Sessions before retrying.");
    if(approval.verifiedEnded){clear();return {verifiedEnded:true};}
    const result=approval.result;
    if(result?.status!=="success"||result.code!==0)throw sessionApprovalError(result);
    const hash=normalizeHash(result.data?.hash??result.data?.txhash??result.data?.txHash??result.data?.transactionHash);pendingHash=hash;pendingAdmin="end";onHash(hash);
    stage="Confirming revocation on Onyx…";
    const receipt=await waitReceipt(hash);
    if(receipt.status==="failed"){const error=Error("Revocation failed on-chain. The session grant may still exist; revoke in Adena.");error.definitiveSessionFailure=true;throw error;}
    if(receipt.status!=="confirmed")throw Error("Revocation receipt not confirmed; review Adena Manage Sessions");
    clear();return {hash};
   }catch(e){
    if(e?.definitiveSessionFailure===true){pendingHash=null;pendingAdmin=null;}
    else{
     stage="Checking session removal on Onyx…";
     try{await verifyEnded();clear();return {verifiedEnded:true};}catch{/* Uncertain outcome remains locked, without resubmission. */}
    }
    throw e;
   }
  });
 }
 // Local stop discards signer references but retains the public grant for revoke.
 // Page reload loses the key; revoke remaining grants in Adena Manage Sessions.
 return {status,enable,submit,check,settle,end,forgetLocal:()=>{if(busy)throw Error("Request in progress");signer=null;provider=null;}};
}
