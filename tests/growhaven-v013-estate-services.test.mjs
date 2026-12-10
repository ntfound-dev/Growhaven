import test from "node:test";
import assert from "node:assert/strict";
import {parseCafeState,parseCafeMenu,parseCafeQueue,parseCafeDemand,parseInstallations,canQueueCafe,canServeCafe} from "../gno3d/chain/estate-services-v013.mjs";
import {worldCall} from "../gno3d/chain/world-contract.mjs";
import {WORLD_V013_REALM} from "../gno3d/chain/gno-rpc.mjs";
import {v012SessionActionAllowed} from "../gno3d/chain/gameplay-session.mjs";
const raw=s=>"("+JSON.stringify(s)+" string)",owner="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec";
test("cafe queue eligibility uses authoritative stock, quote and demand",()=>{const cafe={state:parseCafeState(raw("v1|true|5|100|2|0|0|100")),menu:parseCafeMenu(raw("v1|bread,5,2,10")),queue:parseCafeQueue(raw("v1|6|1|100|0,1,,bread,5,110,700,false")),demand:parseCafeDemand(raw("v1|6|60|240|120"))};assert.equal(canQueueCafe(cafe,cafe.menu[0],120),false);assert.equal(canServeCafe(cafe,cafe.queue.tickets[0],109),false);assert.equal(canServeCafe(cafe,cafe.queue.tickets[0],120),true);assert.equal(canServeCafe({...cafe,demand:{...cafe.demand,remaining:0}},cafe.queue.tickets[0],120),false);assert.equal(parseInstallations(raw("v1|false,12|true,18|true,8")).cafeTable.capacity,8);});
test("cafe and repair management stays manual and scoped",()=>{for(const [action,args] of [["SetCafeOpen",[true]],["SetCafeMenu",["bread",0]],["QueueCafeNPC",["bread",5]],["SetWorkshopRepairPrice",[10]],["ServeCafeTicket",[1]],["CancelCafeTicket",[1]],["InstallWorkshopItem",["cafeTable"]],["UpgradeFacility",["Chef"]]]){const tx=worldCall(owner,WORLD_V013_REALM,{action,args}).messages[0].value;assert.equal(tx.pkg_path,WORLD_V013_REALM);assert.equal(tx.func,action);assert.equal(v012SessionActionAllowed(action),false);}assert.throws(()=>worldCall(owner,WORLD_V013_REALM,{action:"SetCafeMenu",args:["bread",101]}));assert.throws(()=>worldCall(owner,WORLD_V013_REALM,{action:"QueueCafeNPC",args:["bread",0]}));});

import {parseWorkshopRepairQuote,repairQuoteCommand} from "../gno3d/chain/estate-services-v013.mjs";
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
