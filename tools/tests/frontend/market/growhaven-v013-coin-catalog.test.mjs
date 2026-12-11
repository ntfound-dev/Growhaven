import test from "node:test";
import assert from "node:assert/strict";
import {v013CoinGoods,v013NpcBuy,v013NpcSell,parseNpcQuote,assertNpcPrice,expectedV013NpcQuote} from "../../../../app/chain/coin-catalog-v013.mjs";
import {worldEconomyCall,parseOrder,parseBarter} from "../../../../app/chain/economy-contract.mjs";
import {draftCommand,newTradeDraft} from "../../../../app/village/trade-board.mjs";
import {WORLD_V013_REALM,WORLD_V012_REALM} from "../../../../app/chain/gno-rpc.mjs";
const a="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec",raw=s=>"("+JSON.stringify(s)+" string)";
test("NPC catalog follows immutable V013 terms, not the legacy price table",()=>{
 assert.equal(v013NpcBuy.carrot,7);assert.equal(v013NpcSell.carrot,5);assert.equal(v013NpcBuy.bellPepperSeed,6);assert.equal(v013NpcBuy.fertilizer,undefined);assert.equal(v013NpcSell.honey,undefined);
 assert.equal(v013NpcBuy.sugarSyrup,3);assert.equal(v013NpcBuy.grassSeed,4);assert.equal(v013NpcBuy.grass,undefined);assert.equal(v013NpcSell.fence,undefined);
 assert.equal(assertNpcPrice("carrot",true,parseNpcQuote(raw("v1|7|5")),7),7);assert.throws(()=>assertNpcPrice("carrot",true,parseNpcQuote(raw("v1|5|3")),7));
 assert.throws(()=>worldEconomyCall(a,WORLD_V013_REALM,{action:"BuySupply",args:["fertilizer",1]}));
 assert.deepEqual(worldEconomyCall(a,WORLD_V013_REALM,{action:"BuySupply",args:["animalMedicine",2]}).messages[0].value.args,["animalMedicine","2"]);
});
test("expanded V013 player commodities use requests and barter but never NFT tools",()=>{
 for(const item of ["hay","honey","pancake","ironIngot","henTrough","sugarSyrup","grass","fiber","henManure"]){assert.ok(v013CoinGoods.includes(item));const c={action:"CreateOrder",args:[item,2,10,3600]};assert.deepEqual(worldEconomyCall(a,WORLD_V013_REALM,c).messages[0].value.args,[item,"2","10","3600"]);assert.equal(parseOrder(raw("v1|1|OPEN|"+a+"||"+item+"|2|10|3600"),1,WORLD_V013_REALM).item,item);}
 for(const item of ["fence","wateringCan","beeColony","grassSeed"]){assert.ok(!v013CoinGoods.includes(item));assert.throws(()=>worldEconomyCall(a,WORLD_V013_REALM,{action:"CreateOrder",args:[item,1,1,3600]}));}
 assert.throws(()=>worldEconomyCall(a,WORLD_V012_REALM,{action:"CreateOrder",args:["honey",1,2,3600]}));
 const inv={claimed:true,coins:20,honey:3},d=newTradeDraft("barter",inv,WORLD_V013_REALM);assert.equal(d.give,"honey");
 const checked=draftCommand("barter",{...d,want:"pancake"},inv,{capacity:48,used:3},WORLD_V013_REALM);assert.equal(checked.command.action,"CreateBarter");assert.deepEqual(checked.command.args,["honey","pancake",1,1,3600]);
 assert.equal(parseBarter(raw("v1|1|OPEN|"+a+"|honey|1|pancake|1|3600"),1,WORLD_V013_REALM).want,"pancake");
});

test("legacy raw fence quote never authorizes an NFT sale",()=>{assert.deepEqual(expectedV013NpcQuote("fence"),{buy:0,sell:4});assert.equal(v013NpcSell.fence,undefined);assert.ok(!v013CoinGoods.includes("fence"));assert.throws(()=>assertNpcPrice("fence",false,parseNpcQuote(raw("v1|0|4")),4));});
