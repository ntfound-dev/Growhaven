import {WORLD_V015_REALM,MARKET_V015_REALM} from "./onboarding-v015.mjs";
import {MARKET_V012_REALM,WORLD_V012_REALM,MARKET_V012_ACTOR,MARKET_V013_REALM,WORLD_V013_REALM,MARKET_V013_ACTOR,createRpc,validAddress} from "./gno-rpc.mjs";
import {marketCommand,parseMarketActor} from "./market-v01-contract.mjs";
import {parseInventory} from "./economy-contract.mjs";
const scopes=Object.freeze({[MARKET_V012_REALM]:Object.freeze({world:WORLD_V012_REALM,actor:MARKET_V012_ACTOR}),[MARKET_V013_REALM]:Object.freeze({world:WORLD_V013_REALM,actor:MARKET_V013_ACTOR})});
const scopeFor=realm=>{const scope=realm===MARKET_V015_REALM?{world:WORLD_V015_REALM}:scopes[realm];if(!scope)throw Error("Unsupported Market realm");return scope;};
const invalid=()=>{throw Error("Invalid GROW market read");};
export function readString(raw){const m=/^\(("(?:[^"\\]|\\.)*") string\)$/.exec(String(raw).trim());if(!m)invalid();const s=JSON.parse(m[1]);if(typeof s!=="string")invalid();return s;}
const integer=(s,max=1000000000)=>{if(!/^(0|[1-9]\d*)$/.test(s)||!Number.isSafeInteger(Number(s))||Number(s)>max)invalid();return Number(s);};
const modes={goods:["Listings","BuyCommodity","CancelCommodity",8],nft:["NFTListings","BuyNFT","CancelNFT",9],orders:["GrowOrders","AcceptGrowOrder","CancelGrowOrder",10]};
export function parseMarketPageV012(raw,mode,marketRealm){const spec=modes[mode];if(!spec)invalid();const [header,...lines]=readString(raw).split("\n");const h=header.split("|");if(h.length!==2||h[0]!=="v1"||lines.length>25)invalid();const next=integer(h[1]),seen=new Set();const rows=lines.map(line=>{const p=line.split("|");if(p.length!==spec[3]||p[0]!=="v1"||p[2]!=="OPEN"||!validAddress(p[3])||mode==="orders"&&p[4]!=="")invalid();const id=integer(p[1]);if(id<1||seen.has(id))invalid();seen.add(id);const args=mode==="orders"?[id,p[3],...p.slice(5)]:[id,...p.slice(3)];const command=marketCommand({action:spec[1],args},marketRealm);return {id,owner:p[3],command,cancel:{action:spec[2],args:[id]},label:mode==="nft"?p[4]+" #"+p[5]:p[mode==="orders"?5:4]+" × "+p[mode==="orders"?6:5],amount:mode==="orders"?p[7]:p.at(-2)};});return {next,rows};}
export function formatMicro(v){const n=BigInt(v);return (n/1000000n).toString()+"."+(n%1000000n).toString().padStart(6,"0").replace(/0+$/,"").padEnd(1,"0");}
export async function readConversionV012(account,rpc=createRpc(),marketRealm=MARKET_V012_REALM,coins=1000){
 const {world}=scopeFor(marketRealm);
 if(!validAddress(account)||!Number.isSafeInteger(coins)||coins<1000||coins>10000||coins%1000)invalid();const [pool,wallet,inventory,tutorial]=await Promise.all([rpc.queryRealm(marketRealm,"ConversionPoolState"),rpc.queryRealm(marketRealm,"ConversionWalletState",account),rpc.queryRealm(world,"Inventory",account),rpc.queryRealm(world,"TutorialState",account)]);
 const p=readString(pool).split("|"),w=readString(wallet).split("|");if(p.length!==6||w.length!==6||p[0]!=="v1"||w[0]!=="v1"||p[1]!==w[1]||[...p.slice(1),...w.slice(1)].some(x=>!/^\d+$/.test(x))||w[4]!=="1000"||w[5]!=="100000")invalid();
 const inv=parseInventory(inventory,world===WORLD_V015_REALM?WORLD_V013_REALM:world),eligible=inv.claimed&&!!inv.role&&/^v1\|true\|true\|(?:true|false)$/.test(readString(tutorial));
 const cap=[BigInt(p[2]),BigInt(p[3]),BigInt(w[3]),BigInt(inv.coins??0)*100n].reduce((a,b)=>a<b?a:b);
 const amount=BigInt(coins)*100n;
 return {reserve:p[2],coins:inv.coins??0,eligible,quoteCoins:coins,quoteMicroGrow:String(amount),command:eligible&&cap>=amount?marketCommand({action:"ConvertCoinV01",args:[coins,String(amount),p[1],w[2]]},marketRealm):null};
}
export function assertFreshConversion(command,fresh,marketRealm){
 const c=marketCommand(command,marketRealm);
 if(c.action!=="ConvertCoinV01"||!fresh?.command||JSON.stringify(c.args)!==JSON.stringify(fresh.command.args))throw Error("Conversion quote changed or unavailable. Refresh the pool.");
 return c;
}
export async function readMarketPageV012(mode,start=1,rpc=createRpc(),marketRealm=MARKET_V012_REALM,verifiedActor=null){
 const actor=marketRealm===MARKET_V015_REALM?verifiedActor:scopeFor(marketRealm).actor;
 if(!validAddress(actor))throw Error("Verified Market actor required");
 if(!modes[mode]||!Number.isSafeInteger(start)||start<1)invalid();await rpc.status();if(parseMarketActor(await rpc.queryRealm(marketRealm,"MarketActor"))!==actor)invalid();
 return parseMarketPageV012(await rpc.queryRealm(marketRealm,modes[mode][0],[start,25]),mode,marketRealm);
}

export function activeOrderActions(raw,account,now=Math.floor(Date.now()/1000)){
 if(!validAddress(account)||!Number.isSafeInteger(now))invalid();
 const p=readString(raw).split("|");if(p.length!==10||p[0]!=="v1"||!validAddress(p[3])||!["OPEN","ACCEPTED"].includes(p[2])||p[2]==="OPEN"&&p[4]!==""||p[2]==="ACCEPTED"&&(!validAddress(p[4])||p[3]===p[4]))invalid();
 if(account!==p[3]&&account!==p[4])invalid();
 const id=integer(p[1]);if(id<1)invalid();
 marketCommand({action:"AcceptGrowOrder",args:[id,p[3],...p.slice(5)]});
 const actions=BigInt(p[8])<=BigInt(now)?["ExpireGrowOrder"]:p[2]==="OPEN"?["CancelGrowOrder"]:account===p[4]?["DeliverGrowOrder","ReleaseGrowOrder"]:[];
 return {id,label:p[5]+" × "+p[6],amount:p[7],status:p[2],actions:actions.map(action=>({action,args:[id]}))};
}
export async function readActiveOrders(account,rpc=createRpc(),marketRealm=MARKET_V012_REALM){
 scopeFor(marketRealm);
 if(!validAddress(account))invalid();const p=readString(await rpc.queryRealm(marketRealm,"ActiveGrowOrders",account)).split("|");if(p.length!==3||p[0]!=="v1")invalid();
 const groups=p.slice(1).map(s=>s?s.split(",").map(v=>integer(v)):[]);if(groups[0].length>10||groups[1].length>3)invalid();const ids=groups.flat();if(ids.some(i=>i<1)||new Set(ids).size!==ids.length)invalid();
 return Promise.all(ids.map(async id=>{const result=activeOrderActions(await rpc.queryRealm(marketRealm,"GrowOrder",id),account);if(result.id!==id)invalid();return result;}));
}
export async function serviceQuote(account,provider,item,{dine=false,toolId=0,rpc=createRpc(),marketRealm=MARKET_V012_REALM}={}){
 const {world}=scopeFor(marketRealm);
 if(!validAddress(account)||!validAddress(provider)||provider===account||!/^[A-Za-z][A-Za-z0-9]{0,31}$/.test(item))invalid();
 const p=readString(await rpc.queryRealm(marketRealm,"GrowServiceOffer",[provider,item])).split("|");
 if(p.length!==4||p[0]!=="v1"||p.slice(1).some(x=>!/^\d+$/.test(x))||BigInt(p[1])===0n||BigInt(p[2])<=BigInt(Math.floor(Date.now()/1000)))throw Error("Service not available");
 if(item==="repair"){if(!Number.isSafeInteger(toolId)||toolId<1)invalid();const snap=readString(await rpc.queryRealm(world,"GrowRepairSnapshot",[account,toolId]));return marketCommand({action:"BuyGrowRepair",args:[provider,toolId,snap,...p.slice(1)]});}
 return marketCommand({action:"BuyGrowCafeMeal",args:[provider,item,dine,...p.slice(1)]});
}

export const readConversionV013=(account,rpc=createRpc())=>readConversionV012(account,rpc,MARKET_V013_REALM);
export const readMarketPageV013=(mode,start=1,rpc=createRpc())=>readMarketPageV012(mode,start,rpc,MARKET_V013_REALM);
