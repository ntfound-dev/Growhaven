import {isModernSceneRealm} from "./scene-realm.mjs";
import {WORLD_FULL_REALM,validAddress,isFullWorldRealm,WORLD_V012_REALM,WORLD_V013_REALM} from "./gno-rpc.mjs";
export const collections=Object.freeze(["Asset","Property","Tool","Vehicle"]);
const roles=["land","Farmer","Rancher","Chef","Craftsman"];
function kind(c){if(!collections.includes(c))throw Error("Unknown collection");return c;}
function n(v,min=1,max=1000000000){if(typeof v==="string"&&/^(0|[1-9]\d*)$/.test(v))v=Number(v);if(!Number.isSafeInteger(v)||v<min||v>max)throw Error("Invalid NFT number");return v;}
function fields(raw){const m=/^\("([^"\\]*)" string\)$/.exec(raw.trim());if(!m)throw Error("Invalid market response");if(m[1]==="missing")return null;const p=m[1].split("|");if(p.shift()!=="v1")throw Error("Unsupported market schema");return p;}
function listing(owner,nonce,price,deadline){if(!validAddress(owner))throw Error("Invalid seller");nonce=n(nonce,0);price=n(price,0,100000);deadline=n(deadline,0,Number.MAX_SAFE_INTEGER);if((price===0)!==(deadline===0)||price>0&&nonce===0)throw Error("Invalid listing state");return {owner,nonce,price,deadline};}
const v013Properties=["starterLand","starterRanch","starterCafe","starterWorkshop","coopExpansion","barnExpansion","apiaryLand","beehive","fence"];
function subtype(c,value,realm){if(c==="Asset"&&!(isModernSceneRealm(realm)?["hen","cow","beeColony"]:["hen","cow"]).includes(value)||c==="Property"&&!(isModernSceneRealm(realm)?[...roles,...v013Properties]:roles).includes(value))throw Error("Invalid asset kind");return value;}
export function parseMarketPage(collection,start,limit,raw,realm=WORLD_FULL_REALM){
 kind(collection);start=n(start);limit=n(limit,1,25);const p=fields(raw);if(!p||!p.length||p.length>limit+1)throw Error("Invalid market page");
 const next=n(p.shift(),0);if(next!==0&&next!==start+limit)throw Error("Invalid cursor");
 let previous=start-1;
 const rows=p.map(row=>{const a=row.split(",");if(a.length!==6)throw Error("Invalid row");const id=n(a[0],start,Math.min(1000000000,start+limit-1));if(id<=previous)throw Error("Unordered market page");previous=id;
 const property=collection==="Asset"||collection==="Property";
 const extra=property?{kind:subtype(collection,a[1],realm)}:{uses:n(a[2],1,10)};
 const l=listing(a[property?2:1],a[3],a[4],a[5]);if(!l.price)throw Error("Closed listing in active page");
 return {collection,id,...extra,...l};});
 return {next,rows};
}
export function parseListing(collection,id,raw,realm=WORLD_FULL_REALM){
 kind(collection);id=n(id);const a=fields(raw);if(!a)return null;
 if(collection==="Asset"){if(a.length!==5||!["NONE","OPEN","COMPLETED","CANCELLED","EXPIRED"].includes(a[1]))throw Error("Invalid animal listing");const l=listing(a[2],a[0],a[3],a[4]);if((a[1]==="OPEN")!==(l.price>0))throw Error("Invalid animal listing status");
 return {collection,id,...l};}
 if(a.length!==5)throw Error("Invalid listing");
 if(collection==="Property")return {collection,id,kind:subtype(collection,a[0],realm),...listing(a[1],a[2],a[3],a[4])};
 return {collection,id,uses:n(a[1],1,10),...listing(a[0],a[2],a[3],a[4])};
}
export function nftCall(account,realm,command){
 if(!validAddress(account)||!isFullWorldRealm(realm)||!Array.isArray(command?.args))throw Error("Invalid NFT scope");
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

export const isNftListingAction=action=>/^(List|Cancel|Expire|BuyListed)(Asset|Property|Tool|Vehicle)(Listing)?$/.test(action);
export async function validateNftListing(account,command,query,realm=WORLD_FULL_REALM){
 const fixed=nftCall(account,WORLD_FULL_REALM,command).messages[0].value;
 const m=/^(BuyListed|List|Cancel|Expire)(Asset|Property|Tool|Vehicle)(Listing)?$/.exec(fixed.func);
 if(!m)throw Error("Invalid listing action");
 const [id,arg,price]=fixed.args.map(Number),fresh=parseListing(m[2],id,await query(m[2]+"Listing",id),realm);
 if(!fresh)throw Error("NFT no longer exists");
 if(m[1]==="BuyListed"){
  if(!validAddress(command.expectedOwner)||fresh.owner!==command.expectedOwner||fresh.owner===account||fresh.nonce!==arg||fresh.price!==price||!price)throw Error("Listing changed; review new quote");
 }else if(m[1]==="List"){if(fresh.owner!==account||fresh.price!==0)throw Error("Asset not available to list");}
 else if(fresh.nonce!==arg||fresh.price===0||m[1]==="Cancel"&&fresh.owner!==account)throw Error("Listing changed");
}
