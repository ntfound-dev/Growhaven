import test from "node:test";
import assert from "node:assert/strict";
import {WORLD_REALM,createRpc} from "../../../../app/chain/gno-rpc.mjs";
import {parseNeeds,parseScores,parseLeaderboard,parseAsset,worldCall} from "../../../../app/chain/world-contract.mjs";
import {createWorldReader} from "../../../../app/chain/world-reader.mjs";
const account="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v",other="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec";
const typed=v=>'("'+v+'" string)';
test("World typed state rejects malformed and out-of-range values",()=>{
 assert.deepEqual(parseNeeds(typed("v1|100,0,40")),{energy:100,satiety:0,hydration:40});
 assert.equal(parseNeeds(typed("unclaimed")),null);
 assert.throws(()=>parseNeeds(typed("v1|101,0,0")));
 assert.deepEqual(parseScores(typed("v1|1|3,2,1")),{week:1,points:[3,2,1]});
 assert.throws(()=>parseScores(typed("v1|1|10001,2,1")));
 const board=parseLeaderboard(typed("v1|1|"+account+",10|"+other+",9"),"Farmer");
 assert.equal(board.rows.length,2);
 assert.throws(()=>parseLeaderboard(typed("v1|1|"+account+",1|"+other+",2"),"Farmer"));
 assert.throws(()=>parseLeaderboard(typed("v1|1|"+account+",2|"+account+",1"),"Farmer"));
 assert.deepEqual(parseAsset(typed("v1|1|hen|"+account+"|0"),1),{id:1,kind:"hen",owner:account,ready:0});
 assert.throws(()=>parseAsset(typed("v1|1|hen|"+account+"|0"),2));
});
test("World commands target only the existing realm, with zero native transfer",()=>{
 const call=worldCall(account,WORLD_REALM,{action:"TransferAsset",args:[1,other]}).messages[0].value;
 assert.deepEqual(call,{caller:account,send:"",pkg_path:WORLD_REALM,func:"TransferAsset",args:["1",other]});
 assert.equal(worldCall(account,WORLD_REALM,{action:"CreateOrder",args:["corn",3,12,60]}).messages[0].value.func,"CreateOrder");
 for(const command of [{action:"Mint",args:[]},{action:"Recover",args:["magic"]},{action:"Plant",args:[6]},{action:"TransferAsset",args:[1,account]},{action:"BuyHen",args:[1]}])assert.throws(()=>worldCall(account,WORLD_REALM,command));
 assert.throws(()=>worldCall(account,WORLD_REALM.replace("/world","/valley"),{action:"Claim",args:[]}));
});
test("RPC World queries allow only known read methods and bounded typed arguments",async()=>{
 let queries=0;
 const rpc=createRpc(async url=>{queries++;assert.equal(url.pathname,"/abci_query");return {ok:true,json:async()=>({result:{response:{ResponseBase:{Error:null,Data:btoa(typed("v1|0"))}}}})};});
 await rpc.queryRealm(WORLD_REALM,"Leaderboard","Farmer");
 await rpc.queryRealm(WORLD_REALM,"Needs",account);
 await rpc.queryRealm(WORLD_REALM,"Asset",1);
 await assert.rejects(rpc.queryRealm(WORLD_REALM,"Leaderboard","Farmer);Claim("),/Unsupported/);
 await assert.rejects(rpc.queryRealm(WORLD_REALM,"Asset",-1),/Unsupported/);
 await assert.rejects(rpc.queryRealm(WORLD_REALM.replace("/world","/valley"),"Needs",account),/Unsupported/);
 assert.equal(queries,3);
});
function fakeRpc({unclaimed=false,bad=false}={}){
 return {status:async()=>({height:1574173}),queryRealm:async(r,m,a)=>{
  assert.equal(r,WORLD_REALM);
  switch(m){
   case "Snapshot":return typed(unclaimed?"unclaimed":"v1|20,6,0"+ "|0,false".repeat(6));
   case "Inventory":return typed(unclaimed?"unclaimed":"v2|Farmer|"+(bad?"21":"20")+",0,6,0,2,0,0,0,0");
   case "Production":return typed(unclaimed?"unclaimed":"v1"+"|0,false,0".repeat(3));
   case "Needs":return typed(unclaimed?"unclaimed":"v1|100,100,100");
   case "Scores":return typed(unclaimed?"unclaimed":"v1|1|0,0,0");
   case "FarmCount":return "(2 int)";case "OrderCount":return "(12 int)";case "AssetCount":return "(11 int)";
   case "Leaderboard":return typed("v1|1");
   case "Order":return typed("v1|"+a+"|OPEN|"+other+"||corn|3|12|600");
   case "Asset":return typed("v1|"+a+"|hen|"+account+"|0");
   default:throw Error("Unexpected read");
  }
 }};
}
test("World reads distinguish unclaimed from inconsistent chain reads",async()=>{
 const p=await createWorldReader(fakeRpc()).profile(account);assert.equal(p.inventory.coins,20);assert.equal(p.needs.energy,100);
 const u=await createWorldReader(fakeRpc({unclaimed:true})).profile(account);assert.equal(u.inventory.claimed,false);assert.equal(u.needs,null);
 await assert.rejects(createWorldReader(fakeRpc({bad:true})).profile(account),/changed during reads/);
});
test("World public board and asset pages use real contract schemas and bounded pagination",async()=>{
 const reader=createWorldReader(fakeRpc());
 const data=await reader.village();assert.equal(data.orders.length,10);assert.equal(data.assets.length,10);assert.equal(data.nextOrder,2);assert.equal(data.nextAsset,1);
 const older=await reader.village({orderBefore:2,assetBefore:1});assert.equal(older.orders.length,2);assert.equal(older.assets[0].id,1);assert.equal(older.nextAsset,0);
 await assert.rejects(reader.village({orderBefore:13}),/Invalid World page/);
});
