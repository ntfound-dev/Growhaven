// Staged ABI for the unified candidate. Production routes and wallet signing
// remain unchanged until exact deployed source and migration are approved.
import {validAddress,UNIFIED_READ_REALM,TOKENOMICS_READ_REALM,GROW_REALM} from "./gno-rpc.mjs";
import {parseGrowPackCatalog} from "./onboarding-v015.mjs";
import {parseMarketString} from "./market-v01-contract.mjs";
export const UNIFIED_WORLD_REALM=UNIFIED_READ_REALM;
export const TOKENOMICS_CANDIDATE_REALM=TOKENOMICS_READ_REALM;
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
 if(principal==="0"?(started!=="0"||unlock!=="0"||e||w):(BigInt(principal)<10000000n||started==="0"||BigInt(unlock)-BigInt(started)!==604800n||w&&e))bad();
 return {principal,started,unlock,eligible:e,withdrawable:w};
}
export function parseUnifiedCustody(raw){
 const [conversion,orders,staked,balance,surplus]=fields(raw,6);for(const n of [conversion,orders,staked,balance,surplus])unsigned(n);
 if(BigInt(conversion)+BigInt(orders)+BigInt(staked)+BigInt(surplus)!==BigInt(balance))bad();
 return {conversion,orders,staked,balance,surplus};
}
const roles=["Farmer","Rancher","Chef","Craftsman"];
const growMax=100000000000000n;
function grow(v){return unsigned(v,growMax);}
function chainValue(raw,type){
 const m=/^\(([^ ]+) (bool|int)\)$/.exec(String(raw).trim());
 if(!m||m[2]!==type)bad();return m[1];
}
export function parseStakeBonus(raw){
 if(parseMarketString(raw)==="unclaimed")return null;
 const [day,paid,active,withdrawable]=fields(raw,5);
 unsigned(day);unsigned(paid);
 const e=bool(active),w=bool(withdrawable);
 if(e&&w||day==="0"&&paid!=="0")bad();
 return {day,paid,eligible:e,withdrawable:w};
}
export function parseStakeByProfession(raw){
 const amounts=fields(raw,5);return Object.fromEntries(roles.map((r,i)=>[r,unsigned(amounts[i])]));
}
export function parseLampState(raw){
 if(parseMarketString(raw)==="missing")return null;
 const [id,role,area,slot,active]=fields(raw,6);
 unsigned(id,1000000000n);
 const installed=slot!=="-1",enabled=bool(active);
 const areas={Farmer:["plot"],Rancher:["coop","barn","apiary"],Chef:["kitchen"],Craftsman:["workshop"]};
 if(id==="0"||!roles.includes(role)||(!installed&&(area!==""||enabled)))bad();
 if(installed){unsigned(slot,23n);if(!areas[role].includes(area))bad();}
 return {id,role,area:installed?area:null,slot:installed?Number(slot):null,active:enabled};
}
export function parseCoinSupply(raw){
 const [issued,spent,circulating]=fields(raw,4);for(const n of [issued,spent,circulating])unsigned(n);
 if(BigInt(issued)-BigInt(spent)!==BigInt(circulating))bad();
 return {issued,spent,circulating};
}
export function parseClosedConversion(raw){
 return bool(chainValue(raw,"bool"));
}
export function parseRewardLifetime(raw){
 const [pool,committed,assigned,paid,outstanding]=fields(raw,6);
 for(const n of [pool,committed,assigned,paid,outstanding])grow(n);
 if(BigInt(pool)!==40000000000000n||BigInt(committed)>BigInt(pool)||BigInt(assigned)>BigInt(committed)||BigInt(paid)>BigInt(assigned)||BigInt(assigned)-BigInt(paid)!==BigInt(outstanding))bad();
 return {pool,committed,assigned,paid,outstanding};
}
export function parseSeasonPolicy(raw){
 const status=parseMarketString(raw);
 if(status==="missing"||status==="unconfigured")return {status};
 const [version,hard,cap,conversion,wallet,committedAt,digest]=fields(raw,8);
 unsigned(version);unsigned(committedAt);for(const n of [hard,cap,conversion,wallet])grow(n);
 if(version==="0"||committedAt==="0"||!/^[a-f0-9]{64}$/.test(digest)||/^0+$/.test(digest)||BigInt(cap)>BigInt(hard)||BigInt(conversion)>BigInt(hard)/10n||BigInt(conversion)>BigInt(cap)||BigInt(wallet)>500000000n||BigInt(wallet)>BigInt(cap)||cap!=="0"&&wallet==="0")bad();
 return {status:"committed",version,hard,cap,conversion,wallet,committedAt,digest};
}
export function parseAirdropCategory(raw){
 const [cap,reserved,paid]=fields(raw,4);for(const n of [cap,reserved,paid])grow(n);
 if(BigInt(paid)>BigInt(reserved)||BigInt(reserved)>BigInt(cap))bad();
 return {cap,reserved,paid};
}
export function parseAirdropGrant(raw){
 if(parseMarketString(raw)==="missing")return null;
 const [amount,claimed]=fields(raw,3);grow(amount);if(amount==="0")bad();return {amount,claimed:bool(claimed)};
}
export function parseInvestorGrant(raw){
 if(parseMarketString(raw)==="missing")return null;
 const [amount,start,cliff,duration,released,available]=fields(raw,7);
 for(const n of [amount,released,available])grow(n);
 unsigned(start);unsigned(cliff);unsigned(duration);
 if(amount==="0"||start==="0"||cliff!=="31104000"||duration!=="93312000"||BigInt(released)+BigInt(available)>BigInt(amount))bad();
 return {amount,start,cliff,duration,released,available};
}
// Version is a separate on-chain query, not the v1 wire format. No checkout.
export function parseUnifiedCatalog(raw,versionRaw){
 const version=chainValue(versionRaw,"int");
 if(version!=="2")bad();
 const match=/^\(("(?:[^"\\]|\\.)*") string\)$/.exec(String(raw).trim());
 if(!match)bad();
 const p=parseGrowPackCatalog(JSON.parse(match[1]));
 for(const pack of p.packs){
  const lamps=pack.nfts.filter(n=>n.kind==="lamp");
  if(pack.category==="productive"?lamps.length!==1||lamps[0].quantity!==1:lamps.length!==0)bad();
 }
 return {...p,version:2,checkoutEnabled:false};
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
  custody:async()=>parseUnifiedCustody(await read("GrowStakeCustody")),
  stakeBonus:async a=>parseStakeBonus(await read("GrowStakeBonusState",owner(a))),
  stakeByProfession:async()=>parseStakeByProfession(await read("GrowStakeBonusByProfession")),
  lamp:async a=>parseLampState(await read("LampState",owner(a))),
  coinSupply:async()=>parseCoinSupply(await read("CoinSupply")),
  conversionEnabled:async()=>parseClosedConversion(await read("UnifiedConversionEnabled")),
  catalog:async()=>{const [raw,version]=await Promise.all([read("GrowPackCatalog"),read("GrowPackCatalogVersion")]);return parseUnifiedCatalog(raw,version);}

 });
}

// A separate unsigned candidate identity; never substitute historical GROW.
// Only explicit reads, no implicit claims, no fallback, no financial signing.
export function createTokenomicsReader(queryRealm){
 if(typeof queryRealm!=="function")bad();
 const read=(method,arg)=>queryRealm(TOKENOMICS_CANDIDATE_REALM,method,arg);
 const index=(n,min,max)=>{if(!Number.isInteger(n)||n<min||n>max)bad();return n;};
 const owner=a=>{if(!validAddress(a))bad();return a;};
 return Object.freeze({
  rewardLifetime:async()=>parseRewardLifetime(await read("RewardLifetimeState")),
  season:async n=>parseSeasonPolicy(await read("SeasonPolicyState",index(n,1,60))),
  airdropCategory:async n=>parseAirdropCategory(await read("AirdropCategory",index(n,0,4))),
  airdrop:async(n,a)=>parseAirdropGrant(await read("AirdropGrant",[index(n,1,256),owner(a)])),
  investor:async(n,a)=>parseInvestorGrant(await read("InvestorGrantState",[index(n,1,5),owner(a)]))
 });
}
