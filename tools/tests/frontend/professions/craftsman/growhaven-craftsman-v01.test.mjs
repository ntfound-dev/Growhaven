import test from "node:test";
import assert from "node:assert/strict";
import {craftsmanV01Call,craftsmanV01ActionAllowed} from "../../../../../app/chain/craftsman-v01-contract.mjs";
import {WORLD_FULL_REALM,WORLD_REALM} from "../../../../../app/chain/gno-rpc.mjs";
const account=WORLD_FULL_REALM.split("/")[2],realm=WORLD_FULL_REALM.replace(/world_full$/,"growhavenv01");
const call=(action,args)=>craftsmanV01Call(account,realm,{action,args}).messages[0].value;
test("Craftsman candidate builds only bounded own gameplay calls",()=>{
 assert.deepEqual(call("StartCraft",[0,"hoe"]),{caller:account,send:"",pkg_path:realm,func:"StartCraft",args:["0","hoe"]});
 assert.deepEqual(call("StartCraftBatch",["plank",7]).args,["plank","7"]);
 assert.deepEqual(call("FinishFarmTool",[1]).args,["1"]);
 assert.deepEqual(call("InstallWorkshopItem",["henTrough"]).args,["henTrough"]);
 assert.deepEqual(call("PlaceDecorationAt",["fence",11]).args,["fence","11"]);
 for(const [action,args] of [["StartCraftBatch",["hoe",3]],["StartCraftBatch",["plank",15]],["StartCraft",[6,"hoe"]],["StartCraft",[0,"stone"]],["FinishFarmTool",[-1]],["RemoveWorkshopItem",["wood"]],["PlaceDecorationAt",["furniture",6]],["GatherWood",[1]]])assert.throws(()=>call(action,args));
 for(const action of ["BuyNPC","SellNPC","TransferTool","ListTool","BuyListedTool","RepairFarmTool","BuyWorkshopRepair","SetWorkshopRepairPrice","CreateWorkshopOrder","AcceptOrder","DeliverOrder","ConvertCoin","UpgradeFacility"]){assert.equal(craftsmanV01ActionAllowed(action),false);assert.throws(()=>call(action,[]));}
 for(const old of [WORLD_REALM,WORLD_FULL_REALM])assert.throws(()=>craftsmanV01Call(account,old,{action:"GatherWood",args:[]}));
});
