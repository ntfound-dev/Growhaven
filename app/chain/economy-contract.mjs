import {validAddress,validRealm,WORLD_REALM,WORLD_FULL_REALM,isWorldRealm,isFullWorldRealm,WORLD_V012_REALM,WORLD_V013_REALM} from "./gno-rpc.mjs";
import {workshopOrderItems} from "./estate-services-v013.mjs";
import {v013CoinGoods,v013NpcBuy,v013NpcSell} from "./coin-catalog-v013.mjs";
const max=1000000000;
export const goods=Object.freeze(["wheat","corn","eggs","milk","fertilizer"]);
export const namedGoods=Object.freeze(["tomato","cabbage","carrot","lettuce","bellPepper","pumpkin"]);
export const fullGoods=Object.freeze([...goods,"vegetables","wood","breakfast","bread","soup","tool","parts","fence","furniture",...namedGoods]);
export const fullSupplies=Object.freeze(["seed","vegetableSeed","cornSeed","corn","fertilizer","wheat","eggs","milk","vegetables",...namedGoods,...namedGoods.map(x=>x+"Seed")]);
export const coinGoodsFor=realm=>realm===WORLD_V013_REALM?v013CoinGoods:isFullWorldRealm(realm)?fullGoods:goods;
export const fullRoles=Object.freeze(["Farmer","Rancher","Chef","Craftsman"]);
const names=["coins","locked","seeds","wheat","cornSeeds","corn","eggs","milk","fertilizer"];
function integer(v,min=0,limit=max){
 if(typeof v==="string"&&/^\d+$/.test(v))v=Number(v);
 if(!Number.isSafeInteger(v)||v<min||v>limit)throw Error("Invalid economy integer");
 return v;
}
function gnoString(text){
 const m=/^\("([^"\\]*)" string\)$/.exec(text.trim());
 if(!m)throw Error("Invalid economy read");
 return m[1];
}
function oneOf(v,options){if(!options.includes(v))throw Error("Unsupported economy value");return v;}
export function parseInventory(text,realm=WORLD_REALM){
 const value=gnoString(text);
 if(value==="unclaimed")return {claimed:false};
 const p=value.split("|");if(p.length!==3||p[0]!=="v2")throw Error("Unsupported inventory");
 const role=oneOf(p[1],isFullWorldRealm(realm)?["",...fullRoles]:["","Farmer","Rancher"]);
 const values=p[2].split(",");if(values.length!==names.length)throw Error("Invalid inventory");
 const result={claimed:true,role,...Object.fromEntries(names.map((k,i)=>[k,integer(values[i])]))};
 if(result.coins+result.locked>max)throw Error("Invalid Coin total");
 return result;
}
export function parseProduction(text){
 const value=gnoString(text);
 if(value==="unclaimed")return null;
 const p=value.split("|");if(p.length!==4||p[0]!=="v1")throw Error("Invalid production");
 return p.slice(1).map(row=>{
   const fields=row.split(",");if(fields.length!==3)throw Error("Invalid production slot");
   const ready=integer(fields[0],0,Number.MAX_SAFE_INTEGER),fertilized=oneOf(fields[1],["true","false"])==="true",animalReady=integer(fields[2],0,Number.MAX_SAFE_INTEGER);
   if(!ready&&fertilized)throw Error("Invalid empty crop slot");
   return {ready,fertilized,animalReady};
 });
}
export function parseOrderCount(text){const m=/^\((\d+) int\)$/.exec(text.trim());if(!m)throw Error("Invalid order count");return integer(m[1]);}
export function parseOrder(text,expected,realm=WORLD_REALM){
 const value=gnoString(text);
 if(value==="missing")return null;
 const p=value.split("|");if(p.length!==9||p[0]!=="v1")throw Error("Invalid order");
 const id=integer(p[1],1);if(id!==expected)throw Error("Wrong order ID");
 const status=oneOf(p[2],["OPEN","ACCEPTED","COMPLETED","CANCELLED","EXPIRED"]);
 const buyer=p[3],seller=p[4];
 if(!validAddress(buyer)||(seller&&!validAddress(seller))||buyer===seller||(["ACCEPTED","COMPLETED"].includes(status)&&!seller)||(["OPEN","CANCELLED"].includes(status)&&seller))throw Error("Invalid order participants");
 return {id,status,buyer,seller,item:oneOf(p[5],realm===WORLD_V013_REALM?[...v013CoinGoods,"fence"]:coinGoodsFor(realm)),quantity:integer(p[6],1,100),reward:integer(p[7],1,100000),deadline:integer(p[8],1,Number.MAX_SAFE_INTEGER)};
}
export function economyCall(account,realm,command){
 if(!validAddress(account)||!validRealm(realm)||!realm.endsWith("/economy"))throw Error("Invalid economy scope");
 return buildEconomyCall(account,realm,command);
}
export function worldEconomyCall(account,realm,command){
 if(!validAddress(account)||!isWorldRealm(realm))throw Error("Invalid World scope");
 return buildEconomyCall(account,realm,command);
}
function buildEconomyCall(account,realm,command){
 const {action,args}=command??{};
 if(!Array.isArray(args))throw Error("Invalid command");
 const full=isFullWorldRealm(realm);
 let values;
 switch(action){
 case "Claim": if(args.length!==0)throw Error("Unexpected arguments");values=[];break;
 case "SelectProfession":if(args.length!==1)throw Error("Invalid role");values=[oneOf(args[0],full?fullRoles:["Farmer","Rancher"])];break;
 case "PlantCorn":case "FertilizeCorn":case "HarvestCorn":case "Feed":case "Collect":
  if(args.length!==1)throw Error("Invalid slot");values=[integer(args[0],0,full?5:2)];break;
 case "BuySupply":case "SellProduce":
  if(args.length!==2)throw Error("Invalid trade");values=[oneOf(args[0],realm===WORLD_V013_REALM?Object.keys(action==="BuySupply"?v013NpcBuy:v013NpcSell):action==="BuySupply"?(full?fullSupplies:["cornSeed","corn","fertilizer"]):(full?fullGoods:goods)),integer(args[1],1,12)];break;
 case "CreateOrder":
  if(args.length!==4)throw Error("Invalid order");values=[oneOf(args[0],coinGoodsFor(realm)),integer(args[1],1,100),integer(args[2],1,100000),integer(args[3],60,604800)];break;
 case "CreateBarter":
  if(!full||args.length!==5||args[0]===args[1])throw Error("Invalid barter terms");values=[oneOf(args[0],coinGoodsFor(realm)),oneOf(args[1],coinGoodsFor(realm)),integer(args[2],1,100),integer(args[3],1,100),integer(args[4],60,604800)];break;
 case "AcceptBarter":case "CancelBarter":case "ExpireBarter":case "ReleaseAcceptance":
  if(!full||args.length!==1)throw Error("Invalid Full market action");values=[integer(args[0],1)];break;
 case "AcceptOrder":case "DeliverOrder":case "CancelOrder":case "ExpireOrder":
  if(args.length!==1)throw Error("Invalid order ID");values=[integer(args[0],1)];break;
 default:throw Error("Unsupported economy action");
 }
 return {messages:[{type:"/vm.m_call",value:{caller:account,send:"",pkg_path:realm,func:action,args:values.map(String)}}]};
}
export function orderAction(order,inventory,account,now){
 if(!inventory?.claimed||!order)return null;
 if(["OPEN","ACCEPTED"].includes(order.status)&&now>=order.deadline)return "ExpireOrder";
 if(order.status==="OPEN")return order.buyer===account?"CancelOrder":order.workshop===null||order.workshop&&inventory.role!=="Craftsman"?null:"AcceptOrder";
 if(order.status==="ACCEPTED"&&order.seller===account&&inventory[order.item]>=order.quantity&&order.workshop!==null&&(!order.workshop||inventory.role==="Craftsman"))return "DeliverOrder";
 return null;
}

export function parseBarter(text,expected,realm=WORLD_FULL_REALM){
 const value=gnoString(text);if(value==="missing")return null;
 const p=value.split("|");if(p.length!==9||p[0]!=="v1")throw Error("Invalid barter");
 const id=integer(p[1],1);if(id!==expected||!validAddress(p[3])||p[4]===p[6])throw Error("Invalid barter participants or goods");
 return {id,status:oneOf(p[2],["OPEN","COMPLETED","CANCELLED","EXPIRED"]),maker:p[3],give:oneOf(p[4],realm===WORLD_V013_REALM?[...v013CoinGoods,"fence"]:fullGoods),giveQty:integer(p[5],1,100),want:oneOf(p[6],realm===WORLD_V013_REALM?[...v013CoinGoods,"fence"]:fullGoods),wantQty:integer(p[7],1,100),deadline:integer(p[8],1,Number.MAX_SAFE_INTEGER)};
}
export function barterAction(barter,inventory,account,now){
 if(!inventory?.claimed||barter?.status!=="OPEN")return null;
 if(now>=barter.deadline)return "ExpireBarter";
 if(barter.maker===account)return "CancelBarter";
 return inventory[barter.want]>=barter.wantQty?"AcceptBarter":null;
}
