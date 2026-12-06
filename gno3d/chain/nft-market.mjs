import {createRpc,WORLD_FULL_REALM,GNO_CHAIN_ID,validAddress,normalizeHash} from "./gno-rpc.mjs";
import {createAdena} from "./adena.mjs";
import {chainScope,scopeKey,networkReceipt} from "./contract.mjs";
import {pendingJournal} from "./pending-journal.mjs";
import {WORLD_FULL_NFT_LIVE} from "./nft-portfolio.mjs";
import {createWorldReader} from "./world-reader.mjs";
import {landOffer} from "../land-market.mjs";
export const collections=Object.freeze(["Asset","Property","Tool","Vehicle"]);
const roles=["land","Farmer","Rancher","Chef","Craftsman"];
function kind(c){if(!collections.includes(c))throw Error("Unknown collection");return c;}
function n(v,min=1,max=1000000000){if(typeof v==="string"&&/^(0|[1-9]\d*)$/.test(v))v=Number(v);if(!Number.isSafeInteger(v)||v<min||v>max)throw Error("Invalid NFT number");return v;}
function fields(raw){const m=/^\("([^"\\]*)" string\)$/.exec(raw.trim());if(!m)throw Error("Invalid market response");if(m[1]==="missing")return null;const p=m[1].split("|");if(p.shift()!=="v1")throw Error("Unsupported market schema");return p;}
function listing(owner,nonce,price,deadline){if(!validAddress(owner))throw Error("Invalid seller");nonce=n(nonce,0);price=n(price,0,100000);deadline=n(deadline,0,Number.MAX_SAFE_INTEGER);if((price===0)!==(deadline===0)||price>0&&nonce===0)throw Error("Invalid listing state");return {owner,nonce,price,deadline};}
function subtype(c,value){if(c==="Asset"&&!["hen","cow"].includes(value)||c==="Property"&&!roles.includes(value))throw Error("Invalid asset kind");return value;}
export function parseMarketPage(collection,start,limit,raw){
 kind(collection);start=n(start);limit=n(limit,1,25);const p=fields(raw);if(!p||!p.length||p.length>limit+1)throw Error("Invalid market page");
 const next=n(p.shift(),0);if(next!==0&&next!==start+limit)throw Error("Invalid cursor");
 let previous=start-1;
 const rows=p.map(row=>{const a=row.split(",");if(a.length!==6)throw Error("Invalid row");const id=n(a[0],start,Math.min(1000000000,start+limit-1));if(id<=previous)throw Error("Unordered market page");previous=id;
 const property=collection==="Asset"||collection==="Property";
 const extra=property?{kind:subtype(collection,a[1])}:{uses:n(a[2],1,10)};
 const l=listing(a[property?2:1],a[3],a[4],a[5]);if(!l.price)throw Error("Closed listing in active page");
 return {collection,id,...extra,...l};});
 return {next,rows};
}
export function parseListing(collection,id,raw){
 kind(collection);id=n(id);const a=fields(raw);if(!a)return null;
 if(collection==="Asset"){if(a.length!==5||!["NONE","OPEN","COMPLETED","CANCELLED","EXPIRED"].includes(a[1]))throw Error("Invalid animal listing");const l=listing(a[2],a[0],a[3],a[4]);if((a[1]==="OPEN")!==(l.price>0))throw Error("Invalid animal listing status");
 return {collection,id,...l};}
 if(a.length!==5)throw Error("Invalid listing");
 if(collection==="Property")return {collection,id,kind:subtype(collection,a[0]),...listing(a[1],a[2],a[3],a[4])};
 return {collection,id,uses:n(a[1],1,10),...listing(a[0],a[2],a[3],a[4])};
}
export function nftCall(account,realm,command){
 if(!validAddress(account)||realm!==WORLD_FULL_REALM||!Array.isArray(command?.args))throw Error("Invalid NFT scope");
 const {action,args}=command;let values;
 const match=/^(List|Cancel|Expire|BuyListed)(Asset|Property|Tool|Vehicle)(Listing)?$/.exec(action);
 if(match){
 const [,op,c,suffix]=match;
 if((op==="Cancel"||op==="Expire")!==Boolean(suffix))throw Error("Invalid market action");
 if(args.length!==(op==="List"||op==="BuyListed"?3:2))throw Error("Invalid market arguments");
 values=[n(args[0]),n(args[1],1,op==="List"?100000:1000000000)];
 if(op==="List")values.push(n(args[2],60,604800));else if(op==="BuyListed")values.push(n(args[2],1,100000));
 }else if(["CraftVehicle","RepairVehicle","EquipTool","RepairTool","ExpandLand","BuyHen","BuyCow"].includes(action)){if(args.length)throw Error("Unexpected arguments");values=[];}
 else if(action==="UpgradeFacility"){if(args.length!==1||!roles.slice(1).includes(args[0]))throw Error("Invalid profession");values=args;}
 else if(action==="SelectCosmetic"){if(args.length!==1||!["default","harvest_badge","garden_theme","farm_banner","festival_decor"].includes(args[0]))throw Error("Invalid cosmetic");values=args;}
 else throw Error("Unsupported NFT action");
 return {messages:[{type:"/vm.m_call",value:{caller:account,send:"",pkg_path:realm,func:action,args:values.map(String)}}]};
}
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
   const m=/^(BuyListed|List|Cancel|Expire)(Asset|Property|Tool|Vehicle)(Listing)?$/.exec(fixed.action);
   if(m){
    const [id,arg,price]=fixed.args.map(Number),fresh=parseListing(m[2],id,await query(m[2]+"Listing",id));
    if(!fresh)throw Error("NFT no longer exists");
    if(m[1]==="BuyListed"){
     if(!validAddress(command.expectedOwner)||fresh.owner!==command.expectedOwner||fresh.owner===current.account||fresh.nonce!==arg||fresh.price!==price||!price)throw Error("Listing changed; review new quote");
    }else if(m[1]==="List"){if(fresh.owner!==current.account||fresh.price!==0)throw Error("Asset not available to list");}
    else if(fresh.nonce!==arg||fresh.price===0||m[1]==="Cancel"&&fresh.owner!==current.account)throw Error("Listing changed");
   }
   check(s);const begin=()=>journal.begin(current);if(wallet.supportsBeforeRequest!==true)begin();const hash=normalizeHash(await wallet.submit(current.account,WORLD_FULL_REALM,fixed,{beforeRequest:begin}));journal.save(current,hash);return networkReceipt(current,hash,"pending");
  }),
  receipt:(s,hash)=>task(async()=>{const current=check(s);hash=normalizeHash(hash);const r=journal.read(current);if(r?.state!=="hash"||r.hash!==hash)throw Error("Unknown NFT transaction");const tx=await rpc.transaction(hash);if(normalizeHash(tx.hash)!==hash)throw Error("Receipt mismatch");const receipt=networkReceipt(current,hash,tx.status,tx.height);if(receipt.status!=="pending"){if(!Number.isSafeInteger(receipt.height)||receipt.height<1)throw Error("Missing committed height");journal.clear(current);}return receipt;})
 };
}
