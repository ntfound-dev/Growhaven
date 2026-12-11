import test from "node:test";
import assert from "node:assert/strict";
import {parseCafeState,parseCafeMenu,parseCafeQueue,parseCafeDemand,parseInstallations,canQueueCafe,canServeCafe} from "../../../../app/chain/estate-services-v013.mjs";
import {worldCall} from "../../../../app/chain/world-contract.mjs";
import {WORLD_V013_REALM} from "../../../../app/chain/gno-rpc.mjs";
import {v012SessionActionAllowed} from "../../../../app/chain/gameplay-session.mjs";
const raw=s=>"("+JSON.stringify(s)+" string)",owner="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec";
test("cafe queue eligibility uses authoritative stock, quote and demand",()=>{const cafe={state:parseCafeState(raw("v1|true|5|100|2|0|0|100")),menu:parseCafeMenu(raw("v1|bread,5,2,10")),queue:parseCafeQueue(raw("v1|6|1|100|0,1,,bread,5,110,700,false")),demand:parseCafeDemand(raw("v1|6|60|240|120"))};assert.equal(canQueueCafe(cafe,cafe.menu[0],120),false);assert.equal(canServeCafe(cafe,cafe.queue.tickets[0],109),false);assert.equal(canServeCafe(cafe,cafe.queue.tickets[0],120),true);assert.equal(canServeCafe({...cafe,demand:{...cafe.demand,remaining:0}},cafe.queue.tickets[0],120),false);assert.equal(parseInstallations(raw("v1|false,12|true,18|true,8")).cafeTable.capacity,8);});
test("cafe and repair management stays manual and scoped",()=>{for(const [action,args] of [["SetCafeOpen",[true]],["SetCafeMenu",["bread",0]],["QueueCafeNPC",["bread",5]],["SetWorkshopRepairPrice",[10]],["ServeCafeTicket",[1]],["CancelCafeTicket",[1]],["InstallWorkshopItem",["cafeTable"]],["UpgradeFacility",["Chef"]]]){const tx=worldCall(owner,WORLD_V013_REALM,{action,args}).messages[0].value;assert.equal(tx.pkg_path,WORLD_V013_REALM);assert.equal(tx.func,action);assert.equal(v012SessionActionAllowed(action),false);}assert.throws(()=>worldCall(owner,WORLD_V013_REALM,{action:"SetCafeMenu",args:["bread",101]}));assert.throws(()=>worldCall(owner,WORLD_V013_REALM,{action:"QueueCafeNPC",args:["bread",0]}));});

import {parseWorkshopRepairQuote,repairQuoteCommand} from "../../../../app/chain/estate-services-v013.mjs";
test("V013 Coin services use exact manual payloads and reject invalid terms",()=>{
 const other="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v";
 const q=parseWorkshopRepairQuote(raw("v1|"+other+"|5|7|2|45|50"),other,5);
 for(const command of [{action:"BuyCafeMeal",args:[other,"bread",7]},{action:"DineAtCafe",args:[other,"bread",7]},repairQuoteCommand(q),{action:"CreateWorkshopOrder",args:["henTrough",3,10,60]}]){
 const call=worldCall(owner,WORLD_V013_REALM,command).messages[0].value;
 assert.equal(call.func,command.action);assert.equal(call.pkg_path,WORLD_V013_REALM);assert.deepEqual(call.args,command.args.map(String));assert.equal(v012SessionActionAllowed(command.action),false);
 }
 assert.equal(parseWorkshopRepairQuote(raw("unavailable"),other,5),null);
 assert.throws(()=>parseWorkshopRepairQuote(raw("v1|"+other+"|5|7|2|50|50"),other,5));
 for(const command of [{action:"BuyCafeMeal",args:[owner,"bread",7]},{action:"DineAtCafe",args:[other,"bread",0]},{action:"CreateWorkshopOrder",args:["hoe",1,10,60]},{action:"CreateWorkshopOrder",args:["henTrough",4,10,60]}])assert.throws(()=>worldCall(owner,WORLD_V013_REALM,command));
});

import {draftCommand} from "../../../../app/village/trade-board.mjs";
import {parseOrder,orderAction} from "../../../../app/chain/economy-contract.mjs";
import {readCoinCafe,readCoinRepair} from "../../../../app/market/coin-services-v013-ui.mjs";
test("workshop drafts reserve only valid fungible outputs in V013",()=>{
 const inv={claimed:true,coins:20,role:"Rancher"},d={workshop:true,item:"henTrough",quantity:3,reward:10,ttl:3600},b={capacity:20,used:10};
 assert.deepEqual(draftCommand("orders",d,inv,b,WORLD_V013_REALM).command,{action:"CreateWorkshopOrder",args:["henTrough",3,10,3600]});
 assert.ok(draftCommand("orders",d,inv,b).error);assert.ok(draftCommand("orders",{...d,quantity:4},inv,b,WORLD_V013_REALM).error);
 const other="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v",o={...parseOrder(raw("v1|1|OPEN|"+other+"||henTrough|3|10|1000"),1,WORLD_V013_REALM),workshop:true};
 assert.equal(orderAction(o,inv,owner,100),null);assert.equal(orderAction(o,{...inv,role:"Craftsman"},owner,100),"AcceptOrder");
 assert.equal(orderAction({...o,workshop:null},{...inv,role:"Craftsman"},owner,100),null);
});
test("Coin buyer reads use exact provider, owned NFT and realm",async()=>{
 const other="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v",scope={account:owner,realm:WORLD_V013_REALM};
 const rpc={queryRealm:async(realm,method,arg)=>{assert.equal(realm,WORLD_V013_REALM);assert.deepEqual(arg,method==="WorkshopRepairQuote"?[other,5]:other);return {CafeState:raw("v1|true|5|100|2|0|0|100"),CafeMenu:raw("v1|bread,5,2,10"),CafeQueue:raw("v1|2|0|100"),WorkshopRepairQuote:raw("v1|"+other+"|5|7|2|45|50")}[method];}};
 assert.equal((await readCoinCafe(scope,other,rpc)).menu[0].price,5);
 const read=async(account,options)=>{assert.equal(account,owner);assert.equal(options.realm,WORLD_V013_REALM);return {claimed:true,assets:[{collection:"GH_TOOL",id:5}]};};
 assert.equal((await readCoinRepair(scope,other,5,rpc,read)).price,7);
 await assert.rejects(readCoinRepair(scope,other,6,rpc,read));await assert.rejects(readCoinCafe(scope,owner,rpc));
});

import {resolveServicePlayer,parseUsernameOwner} from "../../../../app/chain/player-directory-v013.mjs";
test("player service directory verifies exact username, role, property claim and realm",async()=>{
 const other="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v",scope={account:owner,realm:WORLD_V013_REALM};
 let role="Chef",starter="CLAIMED",name="GreenFarm";
 const rpc={queryRealm:async(realm,method,arg)=>{assert.equal(realm,WORLD_V013_REALM);if(method==="UsernameOwner"){assert.equal(arg.toLowerCase(),"greenfarm");return '("'+other+'" address)';}assert.equal(arg,other);return {CharacterProfile:raw("v1|2|"+other+"|"+name+"|male|1|100|2592100"),Inventory:raw("v2|"+role+"|20,0,0,0,0,0,0,0,0"),StarterPackState:raw("v1|"+starter+"|"+role)}[method];}};
 const p=await resolveServicePlayer(scope,"gReEnFaRm","Chef",rpc);assert.equal(p.owner,other);assert.equal(p.username,"GreenFarm");
 assert.equal((await resolveServicePlayer(scope,other,"Chef",rpc)).id,2);
 await assert.rejects(resolveServicePlayer(scope,"GreenFarm","Craftsman",rpc));await assert.rejects(resolveServicePlayer(scope,owner,"Chef",rpc));
 name="RenamedFarm";await assert.rejects(resolveServicePlayer(scope,"GreenFarm","Chef",rpc));name="GreenFarm";starter="AVAILABLE";await assert.rejects(resolveServicePlayer(scope,"GreenFarm","Chef",rpc));
 assert.throws(()=>parseUsernameOwner('("" address)'));assert.throws(()=>parseUsernameOwner(other+" "+other));
});
