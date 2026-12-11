import {createRpc,WORLD_FULL_REALM,GNO_CHAIN_ID,validAddress,normalizeHash} from "./gno-rpc.mjs";
import {createAdena} from "./adena.mjs";
import {chainScope,scopeKey,networkReceipt} from "./contract.mjs";
import {pendingJournal} from "./pending-journal.mjs";
import {WORLD_FULL_NFT_LIVE} from "./nft-portfolio.mjs";
import {createWorldReader} from "./world-reader.mjs";
import {landOffer} from "../professions/farmer/land-market.mjs";
import {collections,parseMarketPage,parseListing,nftCall,validateNftListing,isNftListingAction} from "./nft-contract.mjs";
export {collections,parseMarketPage,parseListing,nftCall} from "./nft-contract.mjs";
const kind=c=>{if(!collections.includes(c))throw Error("Unknown collection");return c;};
function n(v,min=1,max=1000000000){if(typeof v==="string"&&/^(0|[1-9]\d*)$/.test(v))v=Number(v);if(!Number.isSafeInteger(v)||v<min||v>max)throw Error("Invalid NFT number");return v;}
export function createNftMarket({rpc=createRpc(),wallet=createAdena(undefined,{callBuilder:nftCall,preferExisting:true,injectionWaitMs:2400}),storage=globalThis.sessionStorage,enabled=WORLD_FULL_NFT_LIVE}={}){
 const journal=pendingJournal(storage);let scope=null,busy=false;
 function gate(){if(!enabled)throw Error("World Full NFT deployment not verified");}
 async function network(){gate();const net=await rpc.status();if(net.chainId!==GNO_CHAIN_ID||!Number.isSafeInteger(net.height)||net.height<1)throw Error("Wrong network");return net;}
 function check(s){gate();if(!scope||!s||scopeKey(s)!==scopeKey(scope))throw Error("Invalid NFT session");return scope;}
 async function task(fn){if(busy)throw Error("NFT operation pending");busy=true;try{return await fn();}finally{busy=false;}}
 const query=(method,arg)=>rpc.queryRealm(WORLD_FULL_REALM,method,arg);
 const reader=createWorldReader(rpc,WORLD_FULL_REALM);
 return {available:enabled,
  landOffer:async s=>{const current=check(s);await network();return landOffer(await reader.profile(current.account));},
  page:async(c,start=1,limit=25)=>{gate();kind(c);start=n(start);limit=n(limit,1,25);await network();return parseMarketPage(c,start,limit,await query(c+"MarketPage",[start,limit]));},
  connect:()=>task(async()=>{await network();scope=null;const account=await wallet.connect();if(!validAddress(account))throw Error("Invalid account");const next=chainScope(GNO_CHAIN_ID,WORLD_FULL_REALM,account);journal.read(next);scope=next;return next;}),
  resume:()=>task(async()=>{await network();scope=null;const account=await wallet.account();if(!validAddress(account))throw Error("Invalid account");const next=chainScope(GNO_CHAIN_ID,WORLD_FULL_REALM,account);journal.read(next);scope=next;return next;}),
  listing:async(c,id)=>{gate();kind(c);id=n(id);return parseListing(c,id,await query(c+"Listing",id));},
  recovery:s=>journal.read(check(s)),
  acknowledgeUnknown:s=>{const current=check(s);if(busy||journal.read(current)?.state!=="request")throw Error("No unknown request");journal.clear(current);},
  submit:(s,command)=>task(async()=>{
   const current=check(s);if(journal.read(current))throw Error("Resolve current transaction first");
   const payload=nftCall(current.account,WORLD_FULL_REALM,command).messages[0].value;
   const fixed=Object.freeze({action:payload.func,args:Object.freeze([...payload.args])});
   await network();
   if(fixed.action==="ExpandLand"){const offer=landOffer(await reader.profile(current.account));if(!offer?.enabled||offer.cost!==command.expectedCost||offer.owned!==command.expectedOwned)throw Error("Land offer changed or unavailable");}
   if(isNftListingAction(fixed.action))await validateNftListing(current.account,command,query);
   check(s);const begin=()=>journal.begin(current);if(wallet.supportsBeforeRequest!==true)begin();const hash=normalizeHash(await wallet.submit(current.account,WORLD_FULL_REALM,fixed,{beforeRequest:begin}));journal.save(current,hash);return networkReceipt(current,hash,"pending");
  }),
  receipt:(s,hash)=>task(async()=>{const current=check(s);hash=normalizeHash(hash);const r=journal.read(current);if(r?.state!=="hash"||r.hash!==hash)throw Error("Unknown NFT transaction");const tx=await rpc.transaction(hash);if(normalizeHash(tx.hash)!==hash)throw Error("Receipt mismatch");const receipt=networkReceipt(current,hash,tx.status,tx.height);if(receipt.status!=="pending"){if(!Number.isSafeInteger(receipt.height)||receipt.height<1)throw Error("Missing committed height");journal.clear(current);}return receipt;})
 };
}
