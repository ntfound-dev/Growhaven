import {readConversionV012,assertFreshConversion} from "./market-v012-reader.mjs";
import {WORLD_V015_REALM,MARKET_V015_REALM,candidateReleaseReady} from "./onboarding-v015.mjs";
import {createRpc,GNO_CHAIN_ID,GROW_REALM,MARKET_V01_REALM,WORLD_V01_REALM,MARKET_V012_REALM,WORLD_V012_REALM,MARKET_V012_ACTOR,MARKET_V013_REALM,WORLD_V013_REALM,MARKET_V013_ACTOR,normalizeHash,validAddress} from "./gno-rpc.mjs";
import {createAdena} from "./adena.mjs";
import {chainScope,scopeKey,networkReceipt} from "./contract.mjs";
import {pendingJournal} from "./pending-journal.mjs";
import {parseGrowAmount,GROW_MAX} from "./grow-contract.mjs";
import {marketCall,marketCommand,marketPayment,parseMarketString,parseMarketActor,validateMarketQuote} from "./market-v01-contract.mjs";
import {preflightGrowV013} from "./grow-market-preflight-v013.mjs";
// Candidate only: no production enable flag until both immutable source
// manifests, actor address and public signed execution are verified.
export const MARKET_V01_LIVE=false;
export function createMarketV01Adapter({rpc=createRpc(),wallet=createAdena(undefined,{callBuilder:marketCall,preferExisting:true,injectionWaitMs:2000}),storage=globalThis.sessionStorage,enabled=MARKET_V01_LIVE,verifiedActor=null,marketRealm=MARKET_V01_REALM,readiness=async()=>null,now=()=>Math.floor(Date.now()/1000)}={}){
 const journal=pendingJournal(storage);let scope=null,busy=false;
 const v012=marketRealm===MARKET_V012_REALM;
 const v013=marketRealm===MARKET_V013_REALM;
 const v015=marketRealm===MARKET_V015_REALM;
 const worldRealm=v015?WORLD_V015_REALM:v013?WORLD_V013_REALM:v012?WORLD_V012_REALM:WORLD_V01_REALM;
 const available=enabled===true&&validAddress(verifiedActor)&&(v013?verifiedActor===MARKET_V013_ACTOR:v012?verifiedActor===MARKET_V012_ACTOR:v015?true:marketRealm===MARKET_V01_REALM);
 const query=(fn,arg)=>rpc.queryRealm(marketRealm,fn,arg);
 function check(s){if(!available||!scope||!s||scopeKey(s)!==scopeKey(scope))throw Error("V0.1 market unavailable");return scope;}
 async function task(fn){if(busy)throw Error("Market request in progress");busy=true;try{return await fn();}finally{busy=false;}}
 async function live(s){
  const current=check(s);
  if(v015&&!candidateReleaseReady(await readiness()))throw Error("Verified V015 release required");
  const network=await rpc.status();
  if(network.chainId!==GNO_CHAIN_ID)throw Error("Wrong market network");
  if(typeof wallet.account==="function"&&await wallet.account()!==current.account)throw Error("Wallet account changed; reconnect");
  if(current.account===verifiedActor)throw Error("Market actor cannot trade");
  const actor= parseMarketActor(await query("MarketActor"));
  if(actor!==verifiedActor)throw Error("Market actor mismatch");
  check(s);return current;
 }
 async function funds(s){
  const current=await live(s);
  const [balance,allowance]=await Promise.all([
   rpc.queryRealm(GROW_REALM,"BalanceOf",current.account).then(v=>parseGrowAmount(v,GROW_MAX)),
   rpc.queryRealm(GROW_REALM,"Allowance",[current.account,verifiedActor]).then(v=>parseGrowAmount(v,GROW_MAX))
  ]);
  check(s);return {balance,allowance};
 }
 async function submitManual(s,realm,c){
  const current=check(s);
  marketCall(current.account,realm,c);
  let started=false;
  const begin=()=>{if(started)throw Error("Duplicate request");journal.begin(current);started=true;};
  if(wallet.supportsBeforeRequest!==true)begin();
  const hash=normalizeHash(await wallet.submit(current.account,realm,c,{beforeRequest:begin}));
  journal.save(current,hash);return networkReceipt(current,hash,"pending");
 }
 async function freshQuote(c,current){
  const a=c.args;
  switch(c.action){
  case "ConvertCoinV01":if(v015)return assertFreshConversion(c,await readConversionV012(current.account,rpc,marketRealm,Number(a[0])),marketRealm);return c;
  case "BuyCommodity":return validateMarketQuote(c,await query("Listing",Number(a[0])),now(),marketRealm);
  case "BuyNFT":return validateMarketQuote(c,await query("NFTListing",Number(a[0])),now(),marketRealm);
  case "AcceptGrowOrder":return validateMarketQuote(c,await query("GrowOrder",Number(a[0])),now(),marketRealm);
  case "BuyGrowCafeMeal":return validateMarketQuote(c,await query("GrowServiceOffer",[a[0],a[1]]),now(),marketRealm);
  case "BuyGrowRepair":{
   const [quote,snapshot]=await Promise.all([query("GrowServiceOffer",[a[0],"repair"]),rpc.queryRealm(worldRealm,"GrowRepairSnapshot",[current.account,Number(a[1])])]);
   if(parseMarketString(snapshot)!==a[2])throw Error("Tool condition changed");
   return validateMarketQuote(c,quote,now(),marketRealm);
  }
  default:return c;
  }
 }
 async function bindAccount(account){if(!validAddress(account))throw Error("Invalid wallet account");const next=chainScope(GNO_CHAIN_ID,marketRealm,account);journal.read(next);scope=next;try{await live(next);return next;}catch(e){scope=null;throw e;}}
 return {
  available,
  resume:expected=>task(async()=>{if(!available||typeof wallet.account!=="function")throw Error("Market wallet unavailable");scope=null;if(v015&&!candidateReleaseReady(await readiness()))throw Error("Verified V015 release required");const account=await wallet.account();if(account!==expected)throw Error("Wallet account changed; reconnect in game");return bindAccount(account);}),
  connect:()=>task(async()=>{if(!available)throw Error("V0.1 deployment not verified");scope=null;
   if(v015&&!candidateReleaseReady(await readiness()))throw Error("Verified V015 release required");
   const account=await wallet.connect();if(!validAddress(account))throw Error("Invalid wallet account");
   const next=chainScope(GNO_CHAIN_ID,marketRealm,account);journal.read(next);scope=next;
   try{await live(next);return next;}catch(e){scope=null;throw e;}
  }),
  funds,
  recovery:s=>journal.read(check(s)),
  acknowledgeUnknown(s,confirmed){const current=check(s);if(confirmed!==true||busy||journal.read(current)?.state!=="request")throw Error("Review wallet history first");journal.clear(current);},
  approve:(s,command,confirmed)=>task(async()=>{
   const current=check(s);if(confirmed!==true||journal.read(current))throw Error("Explicit approval required");
   if(v015)await live(s);
   const c=marketCommand(command,marketRealm),required=marketPayment(c,marketRealm);if(!required)throw Error("No payment required");
   await freshQuote(c,current);if(v013||v015)await preflightGrowV013(rpc,current.account,c,worldRealm);const f=await funds(s);if(f.balance<required)throw Error("Insufficient GROW");
   if(f.allowance!==0n)throw Error("Revoke existing allowance before approving again");
   return submitManual(s,GROW_REALM,{action:"ApproveMarket",args:[verifiedActor,String(required)]});
  }),
  revoke:(s,confirmed)=>task(async()=>{
   const current=check(s);if(confirmed!==true||journal.read(current))throw Error("Explicit approval required");
   await funds(s);return submitManual(s,GROW_REALM,{action:"ApproveMarket",args:[verifiedActor,"0"]});
  }),
  submit:(s,command,confirmed)=>task(async()=>{
   const current=check(s);if(confirmed!==true||journal.read(current))throw Error("Explicit manual approval required");
   const c=marketCommand(command,marketRealm);await live(s);await freshQuote(c,current);if(v013||v015)await preflightGrowV013(rpc,current.account,c,worldRealm);
   const required=marketPayment(c,marketRealm);
   if(required){const f=await funds(s);if(f.allowance!==required||f.balance<required)throw Error("Exact confirmed allowance required");}
   return submitManual(s,marketRealm,c);
  }),
  receipt:(s,hash)=>task(async()=>{
   const current=check(s);hash=normalizeHash(hash);const record=journal.read(current);
   if(record?.state!=="hash"||record.hash!==hash)throw Error("Unknown market transaction");
   const r=await rpc.transaction(hash);if(normalizeHash(r.hash)!==hash)throw Error("Wrong market receipt");
   const result=networkReceipt(current,hash,r.status,r.height);
   if(r.status!=="pending"){if(!Number.isSafeInteger(r.height)||r.height<1)throw Error("Missing committed height");journal.clear(current);}
   return result;
  })
 };
}

// Explicit verified testnet realm; still requires manual wallet approval for every write.
export function createMarketV012Adapter(options={}){return createMarketV01Adapter({...options,marketRealm:MARKET_V012_REALM,verifiedActor:MARKET_V012_ACTOR,enabled:true});}

export function createMarketV013Adapter(options={}){return createMarketV01Adapter({...options,marketRealm:MARKET_V013_REALM,verifiedActor:MARKET_V013_ACTOR,enabled:true});}

// Candidate factory requires explicit verified actor AND readiness on every operation.
export function createMarketV015Adapter(options={}){return createMarketV01Adapter({...options,marketRealm:MARKET_V015_REALM,enabled:options.enabled===true});}
