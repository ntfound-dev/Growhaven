import {MARKET_V015_REALM} from "./onboarding-v015.mjs";
import {validAddress,GROW_REALM,MARKET_V01_REALM,MARKET_V012_REALM,MARKET_V012_ACTOR,isMarketRealm} from "./gno-rpc.mjs";
const MAX=1000000000000n,I64=9223372036854775807n;
const bad=()=>{throw Error("Invalid V0.1 market terms");};
const amount=(v,min=1n,max=MAX)=>{if(typeof v!=="string"||!/^(0|[1-9][0-9]{0,18})$/.test(v))bad();const n=BigInt(v);if(n<min||n>max)bad();return v;};
const integer=(v,min,max)=>{if(typeof v==="string"&&/^(0|[1-9][0-9]{0,15})$/.test(v))v=Number(v);if(!Number.isSafeInteger(v)||v<min||v>max)bad();return String(v);};
const id=v=>integer(v,1,1000000000),qty=v=>integer(v,1,100),ttl=v=>integer(v,60,604800);
const addr=v=>{if(!validAddress(v))bad();return v;};
const item=v=>{if(typeof v!=="string"||!/^[A-Za-z][A-Za-z0-9]{0,31}$/.test(v))bad();return v;};
const snapshot=v=>{if(typeof v!=="string"||!/^[A-Za-z][A-Za-z0-9]{0,31}(?:,(?:0|[1-9][0-9]{0,9})){1,3}$/.test(v))bad();return v;};
const collection=v=>{if(!["GH_ASSET","GH_TOOL","GH_PROPERTY","GH_VEHICLE"].includes(v))bad();return v;};
const cosmeticCollection=v=>v==="GH_COS"?v:collection(v);
const bool=v=>{if(v!==true&&v!==false&&v!=="true"&&v!=="false")bad();return String(v);};
const deadline=v=>amount(v,1n,I64),revision=v=>amount(v,1n,I64);
const offerPrice=v=>amount(v,0n);
const offerTTL=v=>String(v)==="0"?"0":ttl(v);
const offer=(p,t)=>{p=offerPrice(p);t=offerTTL(t);if((p==="0")!==(t==="0"))bad();return [p,t];};
const schemas=Object.freeze({
 ListCommodity:[item,qty,amount,ttl],BuyCommodity:[id,addr,item,qty,amount,deadline],
 ListNFT:[collection,id,amount,ttl],BuyNFT:[id,addr,collection,id,snapshot,amount,deadline],
 CancelCommodity:[id],ExpireCommodity:[id],CancelNFT:[id],ExpireNFT:[id],
 SetGrowCafeMenu:[item,offerPrice,offerTTL],SetGrowRepairOffer:[offerPrice,offerTTL],
 BuyGrowCafeMeal:[addr,item,bool,amount,deadline,revision],BuyGrowRepair:[addr,id,snapshot,amount,deadline,revision],
 CreateGrowOrder:[item,qty,amount,ttl,bool],AcceptGrowOrder:[id,addr,item,qty,amount,deadline,bool],
 ReleaseGrowOrder:[id],DeliverGrowOrder:[id],CancelGrowOrder:[id],ExpireGrowOrder:[id],
 FundConversion:[v=>amount(v,1n,100000000n)],
 ConvertCoinV01:[v=>integer(v,1000,10000),v=>amount(v,100000n,1000000n),v=>amount(v,0n,I64),v=>amount(v,0n,1000000n)]
});
const payable=Object.freeze({BuyCommodity:4,BuyNFT:5,BuyGrowCafeMeal:3,BuyGrowRepair:3,CreateGrowOrder:2,FundConversion:0});
export function marketCommand(command,realm){
 const {action,args}=command??{};
 if(!Object.hasOwn(schemas,action)||!Array.isArray(args)||args.length!==schemas[action].length)bad();
 // Unary validators only: Array.map's index must never become a monetary bound.
 const values=schemas[action].map((fn,i)=>(realm===MARKET_V015_REALM&&fn===collection?cosmeticCollection:fn)(args[i]));
 if(action==="SetGrowCafeMenu")offer(values[1],values[2]);
 if(action==="SetGrowRepairOffer")offer(values[0],values[1]);
 if(action==="ConvertCoinV01"&&(Number(values[0])%1000||BigInt(values[1])!==BigInt(values[0])*100n))bad();
 return Object.freeze({action,args:Object.freeze(values)});
}
export function marketPayment(command,realm){
 const c=marketCommand(command,realm);return Object.hasOwn(payable,c.action)?BigInt(c.args[payable[c.action]]):0n;
}
export function marketCall(account,realm,command){
 addr(account);
 let c;
 if(command?.action==="ApproveMarket"){
  if(realm!==GROW_REALM||!Array.isArray(command.args)||command.args.length!==2)bad();
  c={action:"Approve",args:[addr(command.args[0]),amount(command.args[1],0n)]};
  if(c.args[0]===account)bad();
 }else{
  if(!isMarketRealm(realm)&&realm!==MARKET_V015_REALM)bad();c=marketCommand(command,realm);
  const index={BuyCommodity:1,BuyNFT:1,BuyGrowCafeMeal:0,BuyGrowRepair:0,AcceptGrowOrder:1}[c.action];
  if(index!==undefined&&c.args[index]===account)bad();
 }
 return {messages:[{type:"/vm.m_call",value:{caller:account,send:"",pkg_path:realm,func:c.action,args:[...c.args]}}]};
}
export function parseMarketString(raw){
 const m=/^\("([^"\\\r\n]*)" string\)$/.exec(String(raw).trim());
 if(!m)bad();return m[1];
}
export function parseMarketActor(raw){return addr(parseMarketString(raw));}
export function validateMarketQuote(command,raw,now,realm){
 const c=marketCommand(command,realm),a=c.args,p=parseMarketString(raw).split("|");
 if(!Number.isSafeInteger(now)||now<0||p[0]!=="v1")bad();
 let ok=false;
 switch(c.action){
 case "BuyCommodity":ok=p.length===8&&p[1]===a[0]&&p[2]==="OPEN"&&p.slice(3).join("|")===a.slice(1).join("|");break;
 case "BuyNFT":ok=p.length===9&&p[1]===a[0]&&p[2]==="OPEN"&&p.slice(3).join("|")===a.slice(1).join("|");break;
 case "AcceptGrowOrder":ok=p.length===10&&p[1]===a[0]&&p[2]==="OPEN"&&p[4]===""&&[p[3],...p.slice(5)].join("|")===a.slice(1).join("|");break;
 case "BuyGrowCafeMeal":case "BuyGrowRepair":ok=p.length===4&&p.slice(1).join("|")===a.slice(3).join("|");break;
 default:bad();
 }
 const until=c.action==="AcceptGrowOrder"?a[5]:c.action==="BuyGrowCafeMeal"||c.action==="BuyGrowRepair"?a[4]:a.at(-1);
 if(!ok||BigInt(until)<=BigInt(now))throw Error("Market quote changed or expired; review again");
 return c;
}
