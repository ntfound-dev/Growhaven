import test from "node:test";
import assert from "node:assert/strict";
import {parseItemStock,parseWarehouseState,readSupplementalStock,supplementalStockKeys} from "../../../app/chain/inventory-v013.mjs";
import {parseListing} from "../../../app/chain/nft-contract.mjs";
import {worldCall} from "../../../app/chain/world-contract.mjs";
import {worldBag} from "../../../app/chain/world-farm.mjs";
import {WORLD_V013_REALM,WORLD_FULL_REALM} from "../../../app/chain/gno-rpc.mjs";
const owner="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec",raw=s=>"("+JSON.stringify(s)+" string)";
test("V013 property listing supports beehive and fences without changing legacy",()=>{
 for(const kind of ["beehive","fence","coopExpansion"]){const v=raw("v1|"+kind+"|"+owner+"|0|0|0");assert.equal(parseListing("Property",1,v,WORLD_V013_REALM).kind,kind);assert.throws(()=>parseListing("Property",1,v,WORLD_FULL_REALM));}
});
test("supplemental stock keeps missing reads unknown and validates reserved warehouse capacity",async()=>{
 assert.deepEqual(parseItemStock(raw("v1|2|3|0")),{available:2,escrow:3,installed:0});assert.throws(()=>parseItemStock(raw("v1|-2|0|0")));
 assert.deepEqual(parseWarehouseState(raw("v1|48|30|8|4")),{capacity:48,available:30,incoming:8,escrow:4});assert.throws(()=>parseWarehouseState(raw("v1|48|40|8|4")));
 const result=await readSupplementalStock(async(method,arg)=>{if(method==="WarehouseState")return raw("v1|48|30|8|4");assert.equal(arg[0],owner);if(arg[1]==="sugarSyrup")throw Error("network");return raw("v1|2|0|0");},owner);
 assert.equal(result.complete,false);assert.equal(Object.hasOwn(result.stock,"sugarSyrup"),false);assert.equal(Object.keys(result.stock).length,supplementalStockKeys.length-1);
 const bag=worldBag({inventory:{claimed:true,coins:10,locked:0,seeds:0,cornSeeds:0,wheat:0,corn:0,eggs:0,milk:0,fertilizer:0},business:{stock:result.stock,used:42,capacity:48}});assert.equal(bag.items.hay,2);assert.equal(bag.items.henManure,2);
 for(const k of ["hay","honey","sugarSyrup","pancake","henTrough"])assert.deepEqual(worldCall(owner,WORLD_V013_REALM,{action:"DiscardStock",args:[k,1]}).messages[0].value.args,[k,"1"]);
 assert.throws(()=>worldCall(owner,WORLD_V013_REALM,{action:"DiscardStock",args:["wateringCan",1]}));
});
