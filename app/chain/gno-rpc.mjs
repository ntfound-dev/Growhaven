import {WORLD_V015_REALM,MARKET_V015_REALM} from "./onboarding-v015.mjs";
import {matchesFarmMemo} from "./receipt-recovery.mjs";
export const WORLD_REALM = "gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world";
export const WORLD_FULL_REALM = "gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world_full";
export const isStarterWorldRealm = realm => realm === WORLD_V012_REALM || realm === WORLD_V013_REALM;
export const isFullWorldRealm = realm => realm === WORLD_FULL_REALM || isStarterWorldRealm(realm);
export const isWorldRealm = realm => realm === WORLD_REALM || isFullWorldRealm(realm);
export const WORLD_V01_REALM = WORLD_FULL_REALM.replace(/world_full$/, "growhaven_v0_1");
export const MARKET_V01_REALM = WORLD_FULL_REALM.replace(/world_full$/, "growhaven_market_v0_1");
export const WORLD_V012_REALM = "gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/growhaven_v0_1_2";
export const MARKET_V012_REALM = "gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/growhaven_market_v0_1_2";
export const MARKET_V012_ACTOR = "g19x8fltu98lhec3psy7g45lypfsww9jw55qun73";
export const WORLD_V013_REALM = WORLD_V012_REALM.replace(/_2$/, "_3");
export const MARKET_V013_REALM = MARKET_V012_REALM.replace(/_2$/, "_3");
export const MARKET_V013_ACTOR = "g1yk8hgwgtrqr5pnvp3hx3cdtf2ae74f7pte0n0l";
export const isMarketRealm = realm => [MARKET_V01_REALM, MARKET_V012_REALM, MARKET_V013_REALM].includes(realm);
export const GROW_REALM = "gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/grow";
// Read-only candidate namespaces. They are not production signing scopes.
export const UNIFIED_READ_REALM=WORLD_V013_REALM.replace(/_3$/,"_5_5");
export const TOKENOMICS_READ_REALM=GROW_REALM+"_v0_1_5_5";
export const GNO_CHAIN_ID = "onyx-1";
export const GNO_RPC = "https://rpc.onyx.testnets.gno.land:443";
export function validAddress(value) {
  return typeof value==="string" && /^g1[02-9ac-hj-np-z]{38}$/.test(value);
}
export function validRealm(value) {
  return typeof value==="string" && /^gno\.land\/r\/(?:[a-z][a-z0-9_]*|g1[02-9ac-hj-np-z]{38})\/[a-z][a-z0-9_]*(?:\/[a-z][a-z0-9_]*)*$/.test(value);
}
export function normalizeHash(value) {
  if(typeof value!=="string")throw Error("Invalid transaction hash");
  if(/^(?:0x)?[a-fA-F0-9]{64}$/.test(value)) {
    const hex=value.replace(/^0x/,"");
    return btoa(String.fromCharCode(...hex.match(/../g).map(x=>parseInt(x,16))));
  }
  if(!/^[A-Za-z0-9+/]{43}=$/.test(value)||atob(value).length!==32)throw Error("Invalid transaction hash");
  return value;
}
const decode=value=>new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(atob(value),c=>c.charCodeAt(0)));
export function parseSnapshot(text) {
  const match=/^\("([^"\\]*)" string\)$/.exec(text.trim());
  if(!match)throw Error("Unexpected snapshot result");
  const value=match[1];
  if(value==="unclaimed")return {claimed:false};
  const parts=value.split("|");
  if(parts.length!==8||parts[0]!=="v1")throw Error("Unsupported snapshot");
  function integer(s,max=Number.MAX_SAFE_INTEGER) {
    if(!/^\d+$/.test(s))throw Error("Invalid snapshot integer");
    const n=Number(s);
    if(!Number.isSafeInteger(n)||n>max)throw Error("Invalid snapshot integer");
    return n;
  }
  const balances=parts[1].split(",");
  if(balances.length!==3)throw Error("Invalid balances");
  const [coins,seeds,wheat]=balances.map(s=>integer(s,1000000000));
  const plots=parts.slice(2).map(s=>{
    const [ready,watered,...rest]=s.split(",");
    if(rest.length||!["true","false"].includes(watered))throw Error("Invalid plot");
    const n=integer(ready);
    if(n===0&&watered==="true")throw Error("Invalid empty plot");
    return {ready:n,watered:watered==="true"};
  });
  return {claimed:true,coins,seeds,wheat,plots};
}
// One recovery budget and one status request per browser tab. No writes
// are retried; a failed read never becomes an empty or verified snapshot.
export function createRpcRecovery({clock=Date.now,setTimer=setTimeout,clearTimer=clearTimeout,delays=[1000,3000,8000,15000],cooldown=30000,onState=()=>{}}={}){
 let state="reconnecting",timer=null,attempt=0,pending=null,failedUntil=0,needsCheck=false;
 function change(next){if(state!==next){state=next;onState(next);}}
 function connected(){
  if(timer!==null)clearTimer(timer);
  timer=null;attempt=0;failedUntil=0;needsCheck=false;change("connected");
 }
 function failed(check){
  needsCheck=true;
  if(timer!==null||pending)return;
  if(attempt>=delays.length){
   failedUntil=clock()+cooldown;change("unavailable");return;
  }
  change("reconnecting");
  timer=setTimer(async()=>{
   timer=null;
   try{await status(check,true);}catch{/* Remain disconnected. */}
  },delays[attempt++]);
 }
 function status(check,automatic=false){
  if(pending)return pending;
  if(!automatic&&(timer!==null||clock()<failedUntil))return Promise.reject(Error("Gno RPC unavailable; retry after connection recovers"));
  pending=Promise.resolve().then(check).then(result=>{connected();return result;},error=>{needsCheck=true;throw error;}).finally(()=>{
   pending=null;
   if(needsCheck)failed(check);
  });
  return pending;
 }
 return {status,failed,needsCheck:()=>needsCheck,state:()=>state};
}
const listeners=new Set();
const recovery=createRpcRecovery({onState:state=>{for(const listener of listeners){try{listener(state);}catch{/* Presentation cannot break RPC. */}}}});
export const rpcConnectionState=()=>recovery.state();
export function subscribeRpcConnection(listener){listeners.add(listener);listener(recovery.state());return ()=>listeners.delete(listener);}
export function createRpc(fetcher=globalThis.fetch) {
  const shared=typeof window!=="undefined"&&fetcher===globalThis.fetch;
  async function request(method,params={}) {
    if(shared&&method!=="status"&&recovery.needsCheck())await status();
    const url=new URL(GNO_RPC+"/"+method);
    for(const [key,value] of Object.entries(params))url.searchParams.set(key,value);
    let body;
    try{
      const response=await fetcher(url,{cache:"no-store",signal:AbortSignal.timeout(15000)});
      if(!response.ok)throw Error("Gno RPC HTTP "+response.status);
      body=await response.json();
    }catch(error){if(shared&&method!=="status")recovery.failed(checkStatus);const failure=Error("Onyx RPC "+method+" request failed: "+String(error?.message??error),{cause:error});failure.code="RPC_READ_FAILED";failure.rpcMethod=method;throw failure;}
    if(body.error) {
      const err=Error(String(body.error.message??"Gno RPC error"));
      err.notFound=method==="tx"&&body.error.code===-32603&&/Could not find tx result/.test(JSON.stringify(body.error));
      throw err;
    }
    if(!body.result)throw Error("Missing RPC result");
    return body.result;
  }
  async function checkStatus() {
    const result=await request("status");
    if(result.node_info?.network!==GNO_CHAIN_ID||result.sync_info?.catching_up!==false)throw Error("Wrong or unsynced Gno network");
    const height=Number(result.sync_info.latest_block_height);
    if(!Number.isSafeInteger(height)||height<1)throw Error("Invalid block height");
    return {chainId:GNO_CHAIN_ID,height};
  }
  function status(){return shared?recovery.status(checkStatus):checkStatus();}
  async function readFarm(realm,account) {
    if(!validRealm(realm)||!validAddress(account))throw Error("Invalid Gno realm or account");
    await status();
    return parseSnapshot(await queryRealm(realm,"Snapshot",account));
  }
  async function queryRealm(realm,method,arg) {
    if(!validRealm(realm))throw Error("Invalid Gno realm");
    // Read compatibility only: never register a candidate as a signing realm.
    const readRealm=realm===WORLD_V015_REALM?WORLD_V013_REALM:realm===MARKET_V015_REALM?MARKET_V013_REALM:realm;
    let args;
    if(["Snapshot","Inventory","Production"].includes(method)&&validAddress(arg))args=JSON.stringify(arg);
    else if(method==="OrderCount"&&arg===undefined)args="";
    else if(realm===WORLD_V015_REALM&&method==="CanVisit"&&validAddress(arg))args=JSON.stringify(arg);
    else if(method==="Order"&&Number.isSafeInteger(arg)&&arg>=1&&arg<=1000000000)args=String(arg);
    else if(isStarterWorldRealm(readRealm)&&["CharacterProfile","StarterPackState","StarterPropertyID","TutorialState","PropertyPortfolio","Needs","Profession","KitchenInventory","WorkshopInventory","LandCropState","FarmerExtraInventory","FarmEquipmentState","RanchEquipmentState","ChefEquipmentState","CraftsmanEquipmentState","LivestockWaterState","ApiaryState"].includes(method)&&validAddress(arg))args=JSON.stringify(arg);
    else if(readRealm===WORLD_V013_REALM&&method==="CafeDemand"&&arg===undefined)args="";
    else if(readRealm===WORLD_V013_REALM&&method==="WorkshopOrder"&&Number.isSafeInteger(arg)&&arg>=1&&arg<=1000000000)args=String(arg);
    else if(readRealm===WORLD_V013_REALM&&method==="GrowNFTQuote"&&Array.isArray(arg)&&arg.length===3&&validAddress(arg[0])&&(["GH_ASSET","GH_TOOL","GH_PROPERTY","GH_VEHICLE"].includes(arg[1])||realm===WORLD_V015_REALM&&arg[1]==="GH_COS")&&Number.isSafeInteger(arg[2])&&arg[2]>=1&&arg[2]<=1000000000)args=JSON.stringify(arg[0])+","+JSON.stringify(arg[1])+","+arg[2];
    else if(readRealm===WORLD_V013_REALM&&method==="GrowCommodityAvailable"&&Array.isArray(arg)&&arg.length===3&&validAddress(arg[0])&&typeof arg[1]==="string"&&/^[A-Za-z][A-Za-z0-9]{0,31}$/.test(arg[1])&&Number.isSafeInteger(arg[2])&&arg[2]>=1&&arg[2]<=100)args=JSON.stringify(arg[0])+","+JSON.stringify(arg[1])+","+arg[2];
    else if(readRealm===WORLD_V013_REALM&&method==="GrowOrderTermsValid"&&Array.isArray(arg)&&arg.length===3&&typeof arg[0]==="string"&&/^[A-Za-z][A-Za-z0-9]{0,31}$/.test(arg[0])&&Number.isSafeInteger(arg[1])&&arg[1]>=1&&arg[1]<=100&&typeof arg[2]==="boolean")args=JSON.stringify(arg[0])+","+arg[1]+","+arg[2];
    else if(readRealm===WORLD_V013_REALM&&method==="GrowOrderSellerEligible"&&Array.isArray(arg)&&arg.length===2&&validAddress(arg[0])&&typeof arg[1]==="boolean")args=JSON.stringify(arg[0])+","+arg[1];
    else if(readRealm===WORLD_V013_REALM&&method==="GrowCafeEligible"&&Array.isArray(arg)&&arg.length===2&&validAddress(arg[0])&&typeof arg[1]==="string"&&/^[A-Za-z][A-Za-z0-9]{0,31}$/.test(arg[1]))args=JSON.stringify(arg[0])+","+JSON.stringify(arg[1]);
    else if(readRealm===WORLD_V013_REALM&&method==="GrowRepairEligible"&&validAddress(arg))args=JSON.stringify(arg);
    else if(readRealm===WORLD_V013_REALM&&method==="NPCQuote"&&typeof arg==="string"&&/^[A-Za-z][A-Za-z0-9]{0,31}$/.test(arg))args=JSON.stringify(arg);
    else if(readRealm===WORLD_V013_REALM&&method==="ItemStock"&&Array.isArray(arg)&&arg.length===2&&validAddress(arg[0])&&["sugarSyrup","animalMedicine","honey","beeswax","henManure","cowManure","hay","poultryFeed","cattleFeed"].includes(arg[1]))args=JSON.stringify(arg[0])+","+JSON.stringify(arg[1]);
    else if(readRealm===WORLD_V013_REALM&&method==="WorkshopRepairQuote"&&Array.isArray(arg)&&arg.length===2&&validAddress(arg[0])&&Number.isSafeInteger(arg[1])&&arg[1]>=1&&arg[1]<=1000000000)args=JSON.stringify(arg[0])+","+JSON.stringify(String(arg[1]));
    else if(readRealm===WORLD_V013_REALM&&["AnimalGrowthState","QueenState"].includes(method)&&Number.isSafeInteger(arg)&&arg>=1&&arg<=1000000000)args=String(arg);
    else if(isStarterWorldRealm(readRealm)&&["LivestockStatus","ColonyStatus","ColonyCareState"].includes(method)&&Number.isSafeInteger(arg)&&arg>=1&&arg<=1000000000)args=String(arg);
    else if(isStarterWorldRealm(readRealm)&&method==="UsernameAvailable"&&typeof arg==="string"&&/^[A-Za-z0-9_]{3,20}$/.test(arg))args=JSON.stringify(arg);
    else if(readRealm===WORLD_V013_REALM&&method==="UsernameOwner"&&typeof arg==="string"&&/^[A-Za-z0-9_]{3,20}$/.test(arg))args=JSON.stringify(arg);
    else if(isStarterWorldRealm(readRealm)&&method==="StarterPackTerms"&&["Farmer","Rancher","Chef","Craftsman"].includes(arg))args=JSON.stringify(arg);
    else if(readRealm===WORLD_V013_REALM&&["ReferralProfile","ReferralRewards","ProfessionalEquipmentState","FencePortfolio","BreedingState","RanchEstateCapacity","CafeState","CafeMenu","CafeQueue","WorkshopInstallationState","RanchFeedState","CompostState","WarehouseState"].includes(method)&&validAddress(arg))args=JSON.stringify(arg);
    else if(readRealm===WORLD_V013_REALM&&method==="ReferralHistory"&&Array.isArray(arg)&&arg.length===3&&validAddress(arg[0])&&Number.isSafeInteger(arg[1])&&arg[1]>=0&&arg[1]<=1000000000&&Number.isSafeInteger(arg[2])&&arg[2]>=1&&arg[2]<=25)args=JSON.stringify(arg[0])+","+arg[1]+","+arg[2];
    else if(isWorldRealm(readRealm)&&["Needs","Scores","Profession"].includes(method)&&validAddress(arg))args=JSON.stringify(arg);
    else if(isWorldRealm(readRealm)&&["FarmCount","AssetCount"].includes(method)&&arg===undefined)args="";
    else if(isWorldRealm(readRealm)&&method==="Asset"&&Number.isSafeInteger(arg)&&arg>=1&&arg<=1000000000)args=String(arg);
    else if(readRealm===WORLD_V013_REALM&&method==="RankedLeaderboard"&&["Farmer","Rancher","Chef","Craftsman","Community","Wealth","Weekly Earnings","Weekly Referral","All-time Referral"].includes(arg))args=JSON.stringify(arg);
    else if(readRealm===WORLD_V013_REALM&&method==="RankedPlayer"&&Array.isArray(arg)&&arg.length===2&&validAddress(arg[0])&&["Farmer","Rancher","Chef","Craftsman","Community","Wealth","Weekly Earnings","Weekly Referral","All-time Referral"].includes(arg[1]))args=arg.map(v=>JSON.stringify(v)).join(",");
    else if(isWorldRealm(readRealm)&&method==="Leaderboard"&&["Farmer","Rancher","Community"].includes(arg))args=JSON.stringify(arg);
    else if(isFullWorldRealm(readRealm)&&["NPCQuota","FarmOverview","Happiness","CropJobs","DailyTask","QuestState","TutorialState","Achievements","DecorationState","BusinessCashFlow","CoinConversionState","CropInventory","BusinessState","BusinessTerms","LandState","ExtendedInventory","ExtendedProduction","IrrigationState","AssetPortfolio","EquippedTool","PropertyPortfolio","VehicleState","CosmeticState"].includes(method)&&validAddress(arg))args=JSON.stringify(arg);
    else if(isStarterWorldRealm(readRealm)&&["WeatherState","FarmerExtraCatalog"].includes(method)&&arg===undefined)args="";
    else if(isStarterWorldRealm(readRealm)&&method==="FieldCareState"&&Array.isArray(arg)&&arg.length===3&&validAddress(arg[0])&&["land","wheat","commercial"].includes(arg[1])&&Number.isSafeInteger(arg[2])&&arg[2]>=0&&arg[2]<(arg[1]==="commercial"?6:24))args=JSON.stringify(arg[0])+","+JSON.stringify(arg[1])+","+arg[2];
    else if(isFullWorldRealm(readRealm)&&method==="FacilityState"&&Array.isArray(arg)&&arg.length===2&&validAddress(arg[0])&&["Farmer","Rancher","Chef","Craftsman"].includes(arg[1]))args=arg.map(v=>JSON.stringify(v)).join(",");
    else if(isFullWorldRealm(readRealm)&&["WorldRules","BarterCount","SeasonalQuest","CoinSupply"].includes(method)&&arg===undefined)args="";
    else if(isFullWorldRealm(readRealm)&&method==="Barter"&&Number.isSafeInteger(arg)&&arg>=1&&arg<=1000000000)args=String(arg);
    else if(isFullWorldRealm(readRealm)&&["AssetMarketPage","ToolMarketPage","PropertyMarketPage","VehicleMarketPage"].includes(method)&&Array.isArray(arg)&&arg.length===2&&Number.isSafeInteger(arg[0])&&arg[0]>=1&&arg[0]<=1000000000&&Number.isSafeInteger(arg[1])&&arg[1]>=1&&arg[1]<=25)args=arg.join(",");
    else if(isFullWorldRealm(readRealm)&&["AssetListing","ToolListing","PropertyListing","VehicleListing"].includes(method)&&Number.isSafeInteger(arg)&&arg>=1&&arg<=1000000000)args=method==="AssetListing"?String(arg):JSON.stringify(String(arg));
    else if(isMarketRealm(readRealm)&&["MarketActor","ListingCount","NFTListingCount","GrowOrderCount","ConversionPoolState","GrowCustodyState"].includes(method)&&arg===undefined)args="";
    else if(isMarketRealm(readRealm)&&["Listing","NFTListing","GrowOrder"].includes(method)&&Number.isSafeInteger(arg)&&arg>=1&&arg<=1000000000)args=String(arg);
    else if(isMarketRealm(readRealm)&&["Listings","NFTListings","GrowOrders"].includes(method)&&Array.isArray(arg)&&arg.length===2&&Number.isSafeInteger(arg[0])&&arg[0]>=1&&arg[0]<=1000000000&&Number.isSafeInteger(arg[1])&&arg[1]>=1&&arg[1]<=25)args=arg.join(",");
    else if(isMarketRealm(readRealm)&&["GrowTradeCashFlow","ConversionWalletState","ActiveGrowOrders","ActiveListings"].includes(method)&&validAddress(arg))args=JSON.stringify(arg);
    else if(isMarketRealm(readRealm)&&method==="GrowServiceOffer"&&Array.isArray(arg)&&arg.length===2&&validAddress(arg[0])&&typeof arg[1]==="string"&&/^[A-Za-z][A-Za-z0-9]{0,31}$/.test(arg[1]))args=arg.map(v=>JSON.stringify(v)).join(",");
    else if((realm===WORLD_V01_REALM||isStarterWorldRealm(readRealm))&&method==="GrowRepairSnapshot"&&Array.isArray(arg)&&arg.length===2&&validAddress(arg[0])&&Number.isSafeInteger(arg[1])&&arg[1]>=1&&arg[1]<=1000000000)args=JSON.stringify(arg[0])+","+arg[1];
    // Candidate reads only. V015 is deliberately excluded from production
    // isWorldRealm/isMarketRealm and delegated-signing scope.
    else if(realm===WORLD_V015_REALM&&["GrowPackCatalog","GrowPackTreasury"].includes(method)&&arg===undefined)args="";
    else if(realm===WORLD_V015_REALM&&["ProfessionStartState","CosmeticPortfolio","CharacterNFTID","ProductivePackClaim"].includes(method)&&validAddress(arg))args=JSON.stringify(arg);
    else if(realm===WORLD_V015_REALM&&method==="GrowPackTerms"&&typeof arg==="string"&&/^[a-z][a-z-]{0,31}$/.test(arg))args=JSON.stringify(arg);
    else if(realm===WORLD_V015_REALM&&["GrowPackPreview","GrowPackReceipt"].includes(method)&&Array.isArray(arg)&&arg.length===2&&validAddress(arg[0])&&typeof arg[1]==="string"&&/^[a-z][a-z-]{0,31}$/.test(arg[1]))args=arg.map(v=>JSON.stringify(v)).join(",");
    else if(realm===WORLD_V015_REALM&&["CosmeticMetadataJSON","CharacterNFTMetadataJSON"].includes(method)&&Number.isSafeInteger(arg)&&arg>=1&&arg<=1000000000)args=JSON.stringify(String(arg));
    else if(realm===UNIFIED_READ_REALM&&["GrowStakeState","GrowStakeBonusState","LampState","DailyNPCRequest","ConversionWalletState"].includes(method)&&validAddress(arg))args=JSON.stringify(arg);
    else if(realm===UNIFIED_READ_REALM&&["GrowStakeCustody","GrowStakeBonusByProfession","UnifiedConversionEnabled","ConversionPoolState","CoinSupply","GrowPackCatalog","GrowPackCatalogVersion","LampTotalSupply"].includes(method)&&arg===undefined)args="";
    else if(realm===UNIFIED_READ_REALM&&method==="DailyRewardState"&&Array.isArray(arg)&&arg.length===2&&validAddress(arg[0])&&typeof arg[1]==="string"&&/^[1-9][0-9]{0,18}$/.test(arg[1])&&BigInt(arg[1])<=9223372036854775807n)args=JSON.stringify(arg[0])+","+arg[1];
    else if(realm===TOKENOMICS_READ_REALM&&["RewardLifetimeState","TotalSupply","AirdropCount"].includes(method)&&arg===undefined)args="";
    else if(realm===TOKENOMICS_READ_REALM&&method==="SeasonPolicyState"&&Number.isInteger(arg)&&arg>=1&&arg<=60)args=String(arg);
    else if(realm===TOKENOMICS_READ_REALM&&method==="AirdropCategory"&&Number.isInteger(arg)&&arg>=0&&arg<5)args=String(arg);
    else if(realm===TOKENOMICS_READ_REALM&&["AirdropGrant","InvestorGrantState"].includes(method)&&Array.isArray(arg)&&arg.length===2&&Number.isInteger(arg[0])&&arg[0]>=1&&arg[0]<=(method==="AirdropGrant"?256:5)&&validAddress(arg[1]))args=arg[0]+","+JSON.stringify(arg[1]);
    else if(realm===GROW_REALM&&method==="Allowance"&&Array.isArray(arg)&&arg.length===2&&arg.every(validAddress))args=arg.map(v=>JSON.stringify(v)).join(",");
    else if(realm===GROW_REALM&&["LaunchAt","TotalSupply","PresaleState","PresaleDecision","PresaleRefunded","PresaleCustodyState"].includes(method)&&arg===undefined)args="";
    else if(realm===GROW_REALM&&["BalanceOf","PresaleRefundable"].includes(method)&&validAddress(arg))args=JSON.stringify(arg);
    else if(realm===GROW_REALM&&method==="ConversionSeason"&&Number.isSafeInteger(arg)&&arg>=1&&arg<=60)args=String(arg);
    else if(realm===GROW_REALM&&method==="ConversionQuote"&&Array.isArray(arg)&&arg.length===2&&Number.isSafeInteger(arg[0])&&arg[0]>=1&&arg[0]<=60&&validAddress(arg[1]))args=arg[0]+","+JSON.stringify(arg[1]);
    else if(realm===GROW_REALM&&method==="SaleGrant"&&validAddress(arg))args='"public_presale",'+JSON.stringify(arg);
    else if(realm===GROW_REALM&&method==="PresaleQuote"&&typeof arg==="string"&&/^[1-9][0-9]{0,7}$/.test(arg)&&BigInt(arg)<=20000000n)args=arg;
    else throw Error("Unsupported realm read");
    const expr=realm+"."+method+"("+args+")";
    const data="0x"+Array.from(new TextEncoder().encode(expr),b=>b.toString(16).padStart(2,"0")).join("");
    const result=await request("abci_query",{path:JSON.stringify("vm/qeval"),data});
    const base=result.response?.ResponseBase;
    if(!base||base.Error!==null||typeof base.Data!=="string")throw Error("Realm snapshot query failed");
    return decode(base.Data);
  }
  async function transaction(hash) {
    hash=normalizeHash(hash);
    await status();
    let result;
    try { result=await request("tx",{hash}); }
    catch(e) { if(e.notFound)return {hash,status:"pending"};throw e; }
    const height=Number(result.height);
    if(normalizeHash(result.hash)!==hash||!Number.isSafeInteger(height)||height<1)throw Error("Invalid committed transaction");
    const base=result.tx_result?.ResponseBase;
    if(!base||!Object.hasOwn(base,"Error"))throw Error("Unrecognized transaction result");
    return {hash,height,status:base.Error===null?"confirmed":"failed"};
  }
  // Inspect a small batch of committed blocks after the request start.
  // The unique signed memo and exact call identify the original request.
  async function scanFarmRequest({memo,message,afterHeight,limit=4}){
    if(!Number.isSafeInteger(afterHeight)||afterHeight<1||!Number.isInteger(limit)||limit<1||limit>8)throw Error("Invalid recovery cursor");
    const {height}=await status();const end=Math.min(height,afterHeight+limit);
    for(let h=afterHeight+1;h<=end;h++){
      const r=await request("block",{height:String(h)});
      if(Number(r.block?.header?.height)!==h||r.block?.header?.chain_id!==GNO_CHAIN_ID)throw Error("Wrong recovery block");
      const txs=r.block?.data?.txs??[];
      if(!Array.isArray(txs))throw Error("Invalid block transactions");
      for(const raw of txs){
        if(typeof raw!=="string"||raw.length>350000)continue;
        let bytes;try{bytes=Uint8Array.from(atob(raw),x=>x.charCodeAt(0));}catch{continue;}
        if(!matchesFarmMemo(bytes,memo,message))continue;
        const digest=new Uint8Array(await globalThis.crypto.subtle.digest("SHA-256",bytes));
        return {hash:normalizeHash(btoa(String.fromCharCode(...digest))),height:h};
      }
    }
    return {hash:null,height:Math.max(afterHeight,end)};
  }
  return {status,readFarm,queryRealm,transaction,scanFarmRequest};
}
