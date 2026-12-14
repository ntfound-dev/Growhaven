import test from "node:test";
import assert from "node:assert/strict";
import {farmResources,professionResources,estateHudResources,estateHudState} from "../../../../app/world/profession-resources.mjs";
const inv={coins:56,eggs:3,milk:4,wheat:5,corn:2};
const stock={vegetables:1,breakfast:2,bread:3,soup:4,wood:7,tool:2,parts:3,fence:4,furniture:5};
const view=rows=>rows.map(({label,value})=>[label,value]);
test("profession HUD reads one shared balance and distinct relevant inventory",()=>{
 assert.deepEqual(view(farmResources("starter",{claimed:true,coins:56},{seeds:17,crops:12})),[["Coin","56"],["Seeds","17"],["Crops","12"]]);
 assert.deepEqual(view(farmResources("rancher",{claimed:true,coins:56},{items:inv})),[["Coin","56"],["Eggs","3"],["Milk","4"]]);
 assert.deepEqual(view(professionResources("Chef",true,inv,stock)),[["Coin","56"],["Ingredients","15"],["Meals","9"]]);
 assert.deepEqual(view(professionResources("Craftsman",true,inv,stock)),[["Coin","56"],["Wood","7"],["Goods","14"]]);
});
test("unavailable or unclaimed data is not fabricated",()=>{
 assert.deepEqual(view(professionResources("Rancher",false,inv,stock)),[["Coin","—"],["Eggs","—"],["Milk","—"]]);
 assert.deepEqual(view(professionResources("Chef",true,{coins:0},{})),[["Coin","0"],["Ingredients","—"],["Meals","—"]]);
 assert.deepEqual(professionResources("village",true,inv,stock),[]);
});

test("V012 recipe outputs count without including NFT ownership or drinks in meals",()=>{const stock={tomatoSoup:3,coffeeDrink:2,plank:4,hoe:1};assert.equal(professionResources("Chef",true,inv,stock)[2].value,"3");assert.equal(professionResources("Craftsman",true,inv,stock)[2].value,"4");});

 test("estate HUD follows the player's own profession rather than the visited location",()=>{
  assert.deepEqual(view(estateHudResources({inventory:{claimed:true,role:"Rancher",coins:56,eggs:3,milk:4},business:{stock:{eggs:99}}},"Chef")),[["Coin","56"],["Eggs","3"],["Milk","4"]]);
  assert.deepEqual(view(estateHudResources({inventory:{claimed:true,role:"Farmer",coins:5,seeds:7,wheat:8}},"Chef")),[["Coin","5"],["Seeds","7"],["Crops","8"]]);
  assert.deepEqual(view(estateHudResources(null,"Chef")),[["Coin","—"],["Ingredients","—"],["Meals","—"]]);
 });

test("connected visitors retain their own verified role while RPC data is unavailable",()=>{
 const saved={account:"player-a",inventory:{claimed:true,role:"Rancher",coins:56,eggs:3,milk:4}};
 const state={scope:{account:"player-a"},data:null,lastKnownProfile:saved};
 const hud=estateHudState(state,"Chef");
 assert.equal(hud.role,"Rancher");assert.equal(hud.stale,true);
 assert.deepEqual(view(hud.metrics),[["Coin","—"],["Eggs","—"],["Milk","—"]]);
 assert.deepEqual(view(estateHudState({...state,data:saved},"Chef").metrics),[["Coin","56"],["Eggs","3"],["Milk","4"]]);
 const foreign=estateHudState({...state,scope:{account:"player-b"},data:saved},"Chef");
 assert.equal(foreign.role,null);assert.deepEqual(view(foreign.metrics),[["Coin","—"],["Items","—"],["Products","—"]]);
 const pending=estateHudState({...state,pending:true,displayData:saved},"Chef");
 assert.equal(pending.role,"Rancher");assert.equal(pending.metrics[1].value,"3");
});
