import test from "node:test";
import assert from "node:assert/strict";
import {WORLD_V013_REALM,WORLD_V012_REALM} from "../../../app/chain/gno-rpc.mjs";
import {parseNftPortfolio,readNftPortfolio} from "../../../app/chain/nft-portfolio.mjs";
import {readLiveRanch} from "../../../app/professions/rancher/live-ranch.mjs";
const raw=s=>"("+JSON.stringify(s)+" string)";
const owner="g1gem8kv0ju5x78vyjed7ug90ya26hava5wsry86";
const values=["v1|1,hen,0,0,0,0|2,cow,0,0,0,0|3,beeColony,0,0,0,0","none","v1|1,starterLand,0|2,land,1|3,fence,0|4,fence,0|5,fence,12|6,beehive,0|7,coopExpansion,2|8,referral_banner,0","none","v1|default|default|referral_banner"].map(raw);
test("V013 portfolio supports all property kinds including stored and installed fence",()=>{
 const p=parseNftPortfolio(values,{realm:WORLD_V013_REALM});assert.equal(p.assets.length,11);
 assert.equal(p.assets.find(a=>a.id===5&&a.collection==="GH_PROPERTY").slot,11);
 assert.equal(p.assets.find(a=>a.kind==="referral_banner").transferable,false);
 assert.equal(p.assets.find(a=>a.kind==="land").slot,1);
 assert.throws(()=>parseNftPortfolio(values,{realm:WORLD_V012_REALM}));
});
test("V013 portfolio reads all typed equipment in exact realm",async()=>{
 const data={AssetPortfolio:values[0],EquippedTool:values[1],PropertyPortfolio:values[2],VehicleState:values[3],CosmeticState:values[4],ProfessionalEquipmentState:raw("v1|10,true|11,false"),FarmEquipmentState:raw("v2|10,hoe,50,50,false"),RanchEquipmentState:raw("v2"),ChefEquipmentState:raw("v2|11,chefKnife,50,50,false"),CraftsmanEquipmentState:raw("v2")};
 const rpc={status:async()=>({chainId:"onyx-1",height:1}),queryRealm:async(realm,fn)=>{assert.equal(realm,WORLD_V013_REALM);assert.ok(fn in data);return data[fn];}};
 const p=await readNftPortfolio(owner,{realm:WORLD_V013_REALM,rpc});const tools=p.assets.filter(a=>a.collection==="GH_TOOL");assert.equal(tools.length,2);assert.equal(tools[0].equipped,true);assert.equal(tools[0].transferable,false);assert.equal(tools[1].equipped,false);
});
test("V013 apiary reads on verified realm only",async()=>{
 const rpc={queryRealm:async(realm,fn)=>{assert.equal(realm,WORLD_V013_REALM);assert.equal(fn,"ApiaryState");return raw("v1|0|0|0|1,0");}};
 const r=await readLiveRanch({realm:WORLD_V013_REALM,account:owner},"apiary",rpc);assert.deepEqual(r.slots,[{hive:1,colony:0}]);
});
