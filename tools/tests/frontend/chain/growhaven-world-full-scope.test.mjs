import test from "node:test";
import assert from "node:assert/strict";
import {WORLD_REALM,WORLD_FULL_REALM} from "../../../../app/chain/gno-rpc.mjs";
import {worldCall,parseAsset,parseHappiness} from "../../../../app/chain/world-contract.mjs";
import {parseInventory} from "../../../../app/chain/economy-contract.mjs";
import {createWorldReader} from "../../../../app/chain/world-reader.mjs";
import {createWorldWallet} from "../../../../app/chain/world-wallet.mjs";
const account="g1"+"a".repeat(38);
test("Full calls cannot escape the chosen realm or legacy allowlist",()=>{
 for(const action of ["ExpandLand","UpgradeWarehouse","EatMeal","BuyCow"]){
  const command={action,args:[]};
  assert.throws(()=>worldCall(account,WORLD_REALM,command));
  assert.equal(worldCall(account,WORLD_FULL_REALM,command).messages[0].value.pkg_path,WORLD_FULL_REALM);
 }
 assert.throws(()=>worldCall(account,WORLD_FULL_REALM,{action:"Mint",args:[]}));
 assert.throws(()=>worldCall(account,WORLD_FULL_REALM,{action:"Leisure",args:["invalid"]}));
 assert.equal(worldCall(account,WORLD_FULL_REALM,{action:"SelectProfession",args:["Chef"]}).messages[0].value.args[0],"Chef");
 assert.throws(()=>worldCall(account,WORLD_REALM,{action:"SelectProfession",args:["Chef"]}));
});
test("Full parsers accept four roles, cows and bounded happiness",()=>{
 const v='("v2|Chef|1,0,0,0,0,0,0,0,0" string)';
 assert.equal(parseInventory(v,WORLD_FULL_REALM).role,"Chef");
 assert.throws(()=>parseInventory(v));
 const cow='("v1|1|cow|'+account+'|0" string)';
 assert.equal(parseAsset(cow,1,WORLD_FULL_REALM).kind,"cow");
 assert.throws(()=>parseAsset(cow,1));
 assert.deepEqual(parseHappiness('("v1|80|15" string)'),{happiness:80,nextLeisure:15});
 assert.throws(()=>parseHappiness('("v1|101|15" string)'));
});
test("Full profile uses only the explicit realm and wallet rejects a mismatched reader",async()=>{
 const methods=[];
 const rpc={status:async()=>({height:123}),queryRealm:async(realm,method)=>{assert.equal(realm,WORLD_FULL_REALM);methods.push(method);return '("unclaimed" string)';}};
 const reader=createWorldReader(rpc,WORLD_FULL_REALM);
 const result=await reader.profile(account);
 assert.equal(result.snapshot.claimed,false);
 assert.ok(methods.includes("Happiness"));
 assert.throws(()=>createWorldWallet({realm:WORLD_REALM,reader,storage:{}}));
});

import {parseBusiness,parseFacility,parseLand,parseMealJobs,parseRules,parseTerms,parseIrrigation} from "../../../../app/chain/world-business.mjs";
test("Full business reads validate contract wire formats",()=>{
 const str=s=>'("'+s+'" string)';
 const b=parseBusiness(str("v1|Chef|Craftsman|48,12,4,1,0,0"));
 assert.equal(b.capacity,48);assert.equal(b.stock.wood,4);
 assert.throws(()=>parseBusiness(str("v1|Chef|Chef|48,12,4,1,0,0")));
 assert.throws(()=>parseBusiness(str("v1|Chef||48,49,4,1,0,0")));
 assert.deepEqual(parseFacility(str("v1|2|0,|100,tool"),"Craftsman"),[{ready:0,item:""},{ready:100,item:"tool"}]);
 assert.throws(()=>parseFacility(str("v1|2|0,"),"Craftsman"));
 assert.equal(parseLand(str("v1|7"+"|0,false".repeat(7))).length,7);
 assert.throws(()=>parseLand(str("v1|7"+"|0,false".repeat(6))));
 assert.equal(parseRules(str("v1|60,12|40,48,240|50,6|86400")).facilityCost,50);
 assert.equal(parseTerms(str("v1|80|3|2|0|false")).fee,2);
 assert.deepEqual(parseIrrigation(str("v1|2|6")),{water:2,capacity:6});
 assert.equal(parseMealJobs(str("v1|0,false,bread,100"+"|0,false,,0".repeat(5)))[0].item,"bread");
});
test("Full production and expansion payloads are scoped and typed",()=>{
 const valid=[["StartRecipe",[5,"soup"]],["StartCraft",[1,"furniture"]],["FinishMeal",[0]],["EatFood",["bread"]],["Plant",[11]],["RefillWater",[]],["Feed",[5]]];
 for(const [action,args] of valid){const value=worldCall(account,WORLD_FULL_REALM,{action,args}).messages[0].value;assert.equal(value.pkg_path,WORLD_FULL_REALM);assert.deepEqual(value.args,args.map(String));assert.throws(()=>worldCall(account,WORLD_REALM,{action,args}));}
 for(const [action,args] of [["StartRecipe",[0,"tool"]],["StartCraft",[6,"tool"]],["Plant",[12]],["EatFood",["corn"]]])assert.throws(()=>worldCall(account,WORLD_FULL_REALM,{action,args}));
});

import {parseBarter,barterAction,fullGoods} from "../../../../app/chain/economy-contract.mjs";
import {parseCropStock} from "../../../../app/chain/world-business.mjs";
test("Full barter and profession commodities are typed and legacy-isolated",()=>{
 const command={action:"CreateBarter",args:["bread","wood",2,3,3600]};
 assert.deepEqual(worldCall(account,WORLD_FULL_REALM,command).messages[0].value.args,["bread","wood","2","3","3600"]);
 assert.throws(()=>worldCall(account,WORLD_REALM,command));
 assert.throws(()=>worldCall(account,WORLD_FULL_REALM,{action:"CreateBarter",args:["bread","bread",2,3,3600]}));
 assert.ok(fullGoods.includes("tomato"));assert.ok(!fullGoods.includes("tomatoSeed"));
 const row=parseBarter('("v1|1|OPEN|'+account+'|bread|2|wood|3|100" string)',1);
 assert.equal(barterAction(row,{claimed:true},account,50),"CancelBarter");
 assert.equal(barterAction(row,{claimed:true,wood:3},"g1"+"c".repeat(38),50),"AcceptBarter");
 assert.equal(barterAction(row,{claimed:true,wood:2},"g1"+"c".repeat(38),50),null);
 assert.equal(barterAction(row,{claimed:true},account,100),"ExpireBarter");
 assert.equal(worldCall(account,WORLD_FULL_REALM,{action:"CreateOrder",args:["furniture",1,10,60]}).messages[0].value.args[0],"furniture");
});
test("Named crop stock follows the canonical wire order",()=>{
 const raw='("v1|tomato,1,2|cabbage,0,0|carrot,0,0|lettuce,0,0|bellPepper,0,0|pumpkin,0,0" string)';
 assert.equal(parseCropStock(raw).tomato,2);assert.equal(parseCropStock(raw).tomatoSeed,1);
 assert.throws(()=>parseCropStock(raw.replace("tomato,","wheat,")));
});

import {parseCropJobs,parseDecoration,parseProgress} from "../../../../app/chain/world-business.mjs";
test("Full production, progression, and batch commands validate exact limits",()=>{const typed=s=>'(" a" string)'.replace(" a",s);assert.equal(parseCropJobs(typed("v1|tomato,100,true,false"))[0].item,"tomato");assert.equal(parseDecoration(typed("v1|100000000000|000000")).fence[0],true);assert.equal(parseProgress(typed("v1|2|2|3|false"),typed("v1|100|10|10|false|false|false"),typed("v1|true|true|true"),typed("v1|first-harvest"),typed("v1|1|wheat|3|6|100|200")).daily.work,2);for(const [action,args] of [["PlantNamedCrop",[5,"tomato"]],["PlantBatch",[2051]],["PlantFarmerBatch",["corn",7]],["CompleteQuest",["daily"]],["SetVisitPermission",[true]],["PlaceDecorationAt",["fence",11]]]){assert.equal(worldCall(account,WORLD_FULL_REALM,{action,args}).messages[0].value.func,action);assert.throws(()=>worldCall(account,WORLD_REALM,{action,args}));}assert.throws(()=>worldCall(account,WORLD_FULL_REALM,{action:"PlantBatch",args:[15]}));});

import {parseCashFlow,parseSupply} from "../../../../app/chain/world-business.mjs";
test("Coin supply rejects inconsistent counters",()=>{assert.deepEqual(parseSupply('("v1|20|5|15" string)'),{issued:20,spent:5,circulating:15});assert.throws(()=>parseSupply('("v1|20|5|16" string)'));});

import {overviewQueries} from "../../../../app/chain/world-business.mjs";
test("FarmOverview maps contract fields without additional per-field RPC calls",async()=>{let external=0;const q=overviewQueries('("v1;business=v1|Farmer||48,8,0,0,0,0;farmer=v1|1|0,false" string)',async()=>{external++;return "external";});assert.equal(await q("BusinessState",account),'("v1|Farmer||48,8,0,0,0,0" string)');assert.equal(await q("FacilityState",[account,"Farmer"]),'("v1|1|0,false" string)');assert.equal(external,0);await assert.rejects(q("LandState",account),/Missing farm overview field/);assert.equal(await q("WorldRules"),"external");assert.equal(external,1);assert.throws(()=>overviewQueries('("v1;business=a;business=b" string)',()=>{}));});
