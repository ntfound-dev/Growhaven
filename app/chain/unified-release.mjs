// Staged ABI for the unified candidate. Production routes and wallet signing
// remain unchanged until exact deployed source and migration are approved.
import {validAddress,WORLD_V013_REALM,GROW_REALM} from "./gno-rpc.mjs";
import {parseMarketString} from "./market-v01-contract.mjs";
export const UNIFIED_WORLD_REALM=WORLD_V013_REALM.replace(/_3$/,"_5_5");
export const UNIFIED_MARKET_REALM=UNIFIED_WORLD_REALM;
export const verifiedUnifiedRelease=null;
const bad=()=>{throw Error("Invalid unified release response");};
function unsigned(v,max=9223372036854775807n){
 if(typeof v!=="string"||!/^(0|[1-9][0-9]{0,18})$/.test(v)||BigInt(v)>max)bad();
 return v;
}
function fields(raw,n){
 const p=parseMarketString(raw).split("|");if(p.length!==n||p.shift()!=="v1")bad();return p;
}
function bool(v){if(v!=="true"&&v!=="false")bad();return v==="true";}
export function unifiedReleaseReady(proof){
 return proof?.world===UNIFIED_WORLD_REALM&&proof.market===UNIFIED_WORLD_REALM&&proof.token===GROW_REALM&&proof.chain==="onyx-1"&&proof.status==="live"&&proof.sourceVerified===true&&proof.marketInitialized===true&&proof.migrationApproved===true&&proof.signingApproved===true&&validAddress(proof.actor)&&/^[a-f0-9]{40}$/.test(proof.sourceCommit??"");
}
// Only the build-owned constant may enable production. Query parameters,
// browser storage and call-site readiness objects are not consulted.
export const unifiedProductionReady=()=>unifiedReleaseReady(verifiedUnifiedRelease);
export function parseDailyReward(raw,expectedDay){
 const [day,status,amount]=fields(raw,4);unsigned(day);unsigned(amount,3n);
 if(day==="0"||String(expectedDay)!==day||!["missing","pending","closable","ready","paid","settled"].includes(status)||(!["ready","paid"].includes(status)&&amount!=="0"))bad();
 return {day,status,amount:Number(amount),claimable:status==="ready"||status==="closable",individualReceipt:status==="paid"};
}
export function parseDailyRequest(raw){
 if(parseMarketString(raw)==="unclaimed")return {claimed:false};
 const [day,item,quantity,sale,reward,produced,traded,ready,claimed]=fields(raw,10);
 unsigned(day);unsigned(sale,1000000000n);unsigned(reward,3n);
 if(day==="0"||quantity!=="1"||reward!=="3"||!/^[A-Za-z][A-Za-z0-9]{0,31}$/.test(item))bad();
 const result={day,item,quantity:1,sale:Number(sale),maximumReward:Number(reward),produced:bool(produced),traded:bool(traded),ready:bool(ready),claimed:bool(claimed)};
 if(result.ready&&(!result.produced||!result.traded||result.claimed))bad();
 return result;
}
export function parseStakeState(raw){
 const [principal,started,unlock,eligible,withdrawable]=fields(raw,6);
 unsigned(principal,10000000000n);unsigned(started);unsigned(unlock);
 const e=bool(eligible),w=bool(withdrawable);
 if(principal==="0"?(started!=="0"||unlock!=="0"||e||w):(BigInt(principal)<10000000n||started==="0"||BigInt(unlock)-BigInt(started)!==604800n||w&&!e))bad();
 return {principal,started,unlock,eligible:e,withdrawable:w};
}
export function parseUnifiedCustody(raw){
 const [conversion,orders,staked,balance,surplus]=fields(raw,6);for(const n of [conversion,orders,staked,balance,surplus])unsigned(n);
 if(BigInt(conversion)+BigInt(orders)+BigInt(staked)+BigInt(surplus)!==BigInt(balance))bad();
 return {conversion,orders,staked,balance,surplus};
}
// Read adapter stays scoped to the unified realm. A transport error is not
// a missing character or zero balance. No silent fallback to V013.
export function createUnifiedReader(queryRealm){
 if(typeof queryRealm!=="function")bad();
 const read=(method,args)=>queryRealm(UNIFIED_WORLD_REALM,method,args);
 const owner=a=>{if(!validAddress(a))bad();return a;};
 const day=d=>{const value=unsigned(String(d));if(value==="0")bad();return value;};
 return Object.freeze({
  dailyRequest:async a=>parseDailyRequest(await read("DailyNPCRequest",owner(a))),
  dailyReward:async(a,d)=>parseDailyReward(await read("DailyRewardState",[owner(a),day(d)]),d),
  stake:async a=>parseStakeState(await read("GrowStakeState",owner(a))),
  custody:async()=>parseUnifiedCustody(await read("GrowStakeCustody"))
 });
}
