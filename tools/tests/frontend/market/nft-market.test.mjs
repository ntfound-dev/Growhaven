import test from "node:test";import assert from "node:assert/strict";
import {parseMarketPage,parseListing,nftCall,createNftMarket} from "../../../../app/chain/nft-market.mjs";
import {WORLD_FULL_REALM,GNO_CHAIN_ID} from "../../../../app/chain/gno-rpc.mjs";
const a="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v",b="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec",t=s=>'("'+s+'" string)',hash="a".repeat(64);
test("all four market schemas and sparse cursor",()=>{
 for(const [c,row] of [["Asset","1,hen,"+a+",2,7,600"],["Property","1,Chef,"+a+",2,7,600"],["Tool","1,"+a+",9,2,7,600"],["Vehicle","1,"+a+",9,2,7,600"]]){
  const p=parseMarketPage(c,1,25,t("v1|26|"+row));assert.equal(p.rows[0].owner,a);assert.equal(p.rows[0].price,7);assert.equal(p.next,26);
  assert.throws(()=>parseMarketPage(c,1,25,t("v1|26|"+row+"|"+row)));
 }
 assert.deepEqual(parseMarketPage("Tool",26,25,t("v1|51")),{next:51,rows:[]});
 assert.throws(()=>parseMarketPage("Asset",1,25,t("v1|2")));
 assert.equal(parseListing("Asset",1,t("v1|2|OPEN|"+a+"|7|600")).price,7);
 assert.equal(parseListing("Tool",1,t("v1|"+a+"|9|2|7|600")).uses,9);
 assert.equal(parseListing("Property",1,t("v1|Chef|"+a+"|2|7|600")).kind,"Chef");
});
test("strict NFT payload no transfer of native currency",()=>{const v=nftCall(b,WORLD_FULL_REALM,{action:"BuyListedVehicle",args:[1,2,7]}).messages[0].value;assert.deepEqual(v.args,["1","2","7"]);assert.equal(v.send,"");for(const c of [{action:"BuyListedVehicle",args:[1,2,0]},{action:"ListTool",args:[1,7,59]},{action:"CancelTool",args:[1,2]},{action:"Initialize",args:[]}])assert.throws(()=>nftCall(b,WORLD_FULL_REALM,c));});
test("gated market, stale quote, receipt and journal",async()=>{
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};let signed=0;
 const rpc={status:async()=>({chainId:GNO_CHAIN_ID,height:1}),queryRealm:async(r,m,arg)=>{assert.equal(r,WORLD_FULL_REALM);assert.equal(m,"VehicleListing");assert.equal(arg,1);return t("v1|"+a+"|9|2|7|600");},transaction:async h=>({hash:h,status:"confirmed",height:2})};
 const wallet={connect:async()=>b,submit:async()=>{signed++;return hash;}};
 await assert.rejects(createNftMarket({rpc,wallet,storage,enabled:false}).connect(),/not verified/);
 const market=createNftMarket({rpc,wallet,storage,enabled:true}),scope=await market.connect();
 await assert.rejects(market.submit(scope,{action:"BuyListedVehicle",args:[1,2,8],expectedOwner:a}),/changed/);assert.equal(signed,0);
 const r=await market.submit(scope,{action:"BuyListedVehicle",args:[1,2,7],expectedOwner:a});assert.equal(r.status,"pending");await assert.rejects(market.submit(scope,{action:"RepairTool",args:[]}),/Resolve/);
 assert.equal((await market.receipt(scope,r.hash)).status,"confirmed");assert.equal(market.recovery(scope),null);assert.equal(signed,1);
});

test("market resumes authorized account and reads listing without opening wallet approval",async()=>{
 const storage={getItem:()=>null,setItem:()=>{},removeItem:()=>{}};
 let reads=0,popups=0;
 const rpc={status:async()=>({chainId:GNO_CHAIN_ID,height:1}),queryRealm:async(r,m,id)=>{assert.equal(m,"VehicleListing");assert.equal(id,1);return t("v1|"+a+"|9|2|7|600");}};
 const wallet={account:async()=>{reads++;return b;},connect:async()=>{popups++;return b;}};
 const market=createNftMarket({rpc,wallet,storage,enabled:true});assert.equal((await market.resume()).account,b);assert.equal(reads,1);assert.equal(popups,0);assert.equal((await market.listing("Vehicle",1)).nonce,2);
});
