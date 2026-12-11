// Bounded public read-only acceptance; no mnemonic, wallet, approval or broadcast.
import assert from "node:assert/strict";
import {createRpc,GNO_RPC,WORLD_V013_REALM,MARKET_V013_REALM,MARKET_V013_ACTOR,validAddress} from "../../../app/chain/gno-rpc.mjs";
import {createWorldReader} from "../../../app/chain/world-reader.mjs";
import {v013NpcBuy,v013NpcSell,v013CoinGoods,expectedV013NpcQuote} from "../../../app/chain/coin-catalog-v013.mjs";
import {parseMarketActor,parseMarketString} from "../../../app/chain/market-v01-contract.mjs";
import {readMarketPageV013,readConversionV013} from "../../../app/chain/market-v012-reader.mjs";
import {parseWarehouseState,readSupplementalStock} from "../../../app/chain/inventory-v013.mjs";
import {readRanchProduction} from "../../../app/chain/ranch-production-v013.mjs";
import {readNftPortfolio} from "../../../app/chain/nft-portfolio.mjs";
const rpc=createRpc(),reader=createWorldReader(rpc,WORLD_V013_REALM),q=(m,a)=>rpc.queryRealm(WORLD_V013_REALM,m,a);
const start=await rpc.status();
for(const [hash,height] of [["bYdBWaqkIER8bpZtNFpUJPZqr2+Cv7wUel+YQUz2k1I=",1749522],["CkiNY4vBw+h6aJyMYrSQ1MvLOl0XP036/EJRXNnp0Ls=",1749697]]){
 const receipt=await rpc.transaction(hash);assert.equal(receipt.status,"confirmed");assert.equal(receipt.height,height);
}
assert.equal(parseMarketActor(await rpc.queryRealm(MARKET_V013_REALM,"MarketActor")),MARKET_V013_ACTOR);
console.log("PASS V013 committed World / Market receipts and verified actor");
const items=[...new Set([...Object.keys(v013NpcBuy),...Object.keys(v013NpcSell),"fertilizer","honey","hay","fence"])];
for(let i=0;i<items.length;i+=4)await Promise.all(items.slice(i,i+4).map(async item=>{const quote=await reader.npcQuote(item);assert.deepEqual(quote,expectedV013NpcQuote(item),"Live NPC price "+item);}));
console.log("PASS NPC live quote coverage:",items.length);
for(const item of ["honey","hay","pancake","henTrough","ironIngot","grass","sugarSyrup"]){assert.ok(v013CoinGoods.includes(item));assert.equal(await q("GrowOrderTermsValid",[item,1,false]),"(true bool)",item);}
assert.equal(await q("GrowOrderTermsValid",["wateringCan",1,false]),"(false bool)");
console.log("PASS representative live fungible trade terms");
for(const mode of ["goods","nft","orders"]){const p=await readMarketPageV013(mode,1,rpc);console.log("PASS live GROW page",mode,"rows",p.rows.length,"next",p.next);}
const village=await reader.village();const barters=await reader.barters();
console.log("PASS live village readers",JSON.stringify({farms:village.farms,orders:village.orderCount,assets:village.assetCount,barters:barters.count}));
// This one read has a fixed literal expression and a hard limit. Do not scan player accounts.
async function firstFarms(){
 const expr=WORLD_V013_REALM+".FarmPage(1,4)",url=new URL(GNO_RPC+"/abci_query");
 url.searchParams.set("path",JSON.stringify("vm/qeval"));url.searchParams.set("data","0x"+Buffer.from(expr).toString("hex"));
 const res=await fetch(url,{signal:AbortSignal.timeout(15000)});assert.ok(res.ok);const body=await res.json(),b=body.result?.response?.ResponseBase;
 assert.ok(!body.error&&b&&b.Error===null&&typeof b.Data==="string","FarmPage unavailable");
 const [version,next,...owners]=parseMarketString(Buffer.from(b.Data,"base64").toString()).split("|");
 assert.equal(version,"v1");assert.match(next,/^\d+$/);assert.ok(owners.length<=4&&owners.every(validAddress)&&new Set(owners).size===owners.length);
 return owners;
}
let checked=0,ranchers=0;
for(const owner of await firstFarms()){
 const p=await reader.profile(owner);assert.ok(p.inventory.claimed&&p.business,"Claimed farm profile required");
 const supplemental=await readSupplementalStock(q,owner);assert.equal(supplemental.complete,true,"Incomplete supplemental live stock");
 assert.ok(supplemental.warehouse);parseWarehouseState(await q("WarehouseState",owner));
 assert.ok((await readNftPortfolio(owner,{realm:WORLD_V013_REALM,rpc})).claimed);
 const conversion=await readConversionV013(owner,rpc);if(BigInt(conversion.reserve)===0n)assert.equal(conversion.command,null);
 if(p.inventory.role==="Rancher"){await readRanchProduction({realm:WORLD_V013_REALM,account:owner},rpc);ranchers++;}
 checked++;
}
console.log("Claimed player samples:",checked,"rancher samples:",ranchers);
if(!checked)console.log("LIMIT: no claimed players in the bounded sample; claimed inventory / NFT / conversion paths not proven.");
if(!ranchers)console.log("LIMIT: no Rancher in the bounded sample; live Rancher production parser not proven.");
console.log("PASS read-only checks; start height",start.height,"end height",(await rpc.status()).height,"no blockchain writes.");
