import test from "node:test";
import assert from "node:assert/strict";
import {WORLD_REALM,WORLD_FULL_REALM} from "../gno3d/chain/gno-rpc.mjs";
import {worldCall,parseAsset,parseHappiness} from "../gno3d/chain/world-contract.mjs";
import {parseInventory} from "../gno3d/chain/economy-contract.mjs";
import {createWorldReader} from "../gno3d/chain/world-reader.mjs";
import {createWorldWallet} from "../gno3d/chain/world-wallet.mjs";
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
