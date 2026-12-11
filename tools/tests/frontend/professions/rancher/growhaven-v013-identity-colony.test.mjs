import test from "node:test";
import assert from "node:assert/strict";
import {renameCharacterError,characterV012Call} from "../../../../../app/chain/character-v012.mjs";
import {readColonySplit,colonySplitEligible} from "../../../../../app/chain/colony-split-v013.mjs";
import {WORLD_V013_REALM,WORLD_V012_REALM} from "../../../../../app/chain/gno-rpc.mjs";
import {worldCall} from "../../../../../app/chain/world-contract.mjs";
import {v012SessionActionAllowed} from "../../../../../app/chain/gameplay-session.mjs";
const owner="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec",raw=s=>"("+JSON.stringify(s)+" string)";
test("rename preserves stable identity and enforces local cooldown and name constraints",()=>{
 const p={username:"GreenFarm",id:1,renameAvailableAt:100};
 assert.equal(renameCharacterError(p,"NewFarm",100),null);assert.ok(renameCharacterError(p,"NewFarm",99));assert.ok(renameCharacterError(p,"greenfarm",100));assert.ok(renameCharacterError(p,"Admin",100));
 assert.equal(characterV012Call(owner,WORLD_V013_REALM,{action:"RenameCharacter",args:["NewFarm"]}).messages[0].value.func,"RenameCharacter");assert.equal(v012SessionActionAllowed("RenameCharacter"),false);
});
test("split candidate uses actual healthy parent and owned unlisted empty hive",async()=>{
 const c={ready:0,wax:false,sick:false,health:80,strength:80,population:1600,hunger:35,thirst:35};
 assert.equal(colonySplitEligible(c),true);assert.equal(colonySplitEligible({...c,population:1599}),false);assert.equal(colonySplitEligible({...c,ready:5}),false);
 const slots=[{hive:10,colony:1,status:c},{hive:11,colony:0},{hive:12,colony:0}],assets=[{id:1,kind:"beeColony",price:0,ready:0}],scope={account:owner,realm:WORLD_V013_REALM};
 const rpc={queryRealm:async(realm,method,arg)=>{assert.equal(realm,WORLD_V013_REALM);if(method==="RanchEstateCapacity"){assert.equal(arg,owner);return raw("v1|coopExpansion,1,0,3|barnExpansion,1,0,3|apiaryLand,1,3,3");}return raw("v1|beehive|"+owner+(arg===11?"|0|0|0":"|1|5|1000"));}};
 assert.deepEqual(await readColonySplit(scope,slots,assets,10,rpc),{parents:[1],hives:[11]});
 assert.deepEqual(await readColonySplit(scope,slots,assets,9,rpc),{parents:[],hives:[]});
 assert.deepEqual(worldCall(owner,WORLD_V013_REALM,{action:"SplitColony",args:[1,11]}).messages[0].value.args,["1","11"]);
 assert.throws(()=>worldCall(owner,WORLD_V012_REALM,{action:"SplitColony",args:[1,11]}));assert.equal(v012SessionActionAllowed("SplitColony"),false);
});
