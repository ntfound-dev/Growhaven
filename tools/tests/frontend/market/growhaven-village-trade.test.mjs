import test from "node:test";import assert from "node:assert/strict";import {createVillageSession,stationCommands} from "../../../../app/village/village-trade.mjs";
const a="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v",b="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec",inv={claimed:true,corn:5};
test("station actions respect owner, order status, expiry and ready time",()=>{
 const order={id:1,buyer:b,seller:"",status:"OPEN",deadline:100,item:"corn",quantity:3};
 assert.deepEqual(stationCommands("quests",order,inv,a,99),[{action:"AcceptOrder",args:[1]}]);
 assert.equal(stationCommands("quests",order,inv,b,99)[0].action,"CancelOrder");
 assert.equal(stationCommands("quests",order,inv,a,100)[0].action,"ExpireOrder");
 assert.equal(stationCommands("quests",{...order,status:"ACCEPTED",seller:a},inv,a,99)[0].action,"DeliverOrder");
 assert.deepEqual(stationCommands("assets",{id:3,owner:b,kind:"hen",ready:0},inv,a,99),[]);
 assert.deepEqual(stationCommands("assets",{id:3,owner:a,kind:"hen",ready:101},inv,a,100),[]);
 assert.equal(stationCommands("assets",{id:3,owner:a,kind:"hen",ready:100},inv,a,100)[0].action,"CollectHen");
});
test("village session locks writes and reloads authoritative data only after final receipt",async()=>{
 let pending=null,readCount=0,writes=0;
 const api={connect:async()=>({account:a}),recovery:()=>pending,read:async()=>({inventory:inv,n:++readCount}),submit:async()=>{writes++;pending={state:"hash",hash:"abc"};return {hash:"abc",status:"pending"};},receipt:async()=>{pending=null;return {status:"confirmed",height:10};}};
 const s=createVillageSession(api);await s.connect();assert.equal(s.state().data.n,1);await s.submit({action:"Recover",args:["rest"]});assert.equal(s.state().data,null);await assert.rejects(s.submit({action:"Recover",args:["rest"]}));assert.equal(writes,1);await s.check();assert.equal(s.state().data.n,2);
});

test("Full village barter reads use the explicit reader and remain scoped to the wallet session",async()=>{const api={connect:async()=>({account:a,realm:"full"}),recovery:()=>null,read:async()=>({inventory:inv})};const calls=[];const reader={barters:async before=>{calls.push(before);return {rows:[],next:before?0:4};}};const s=createVillageSession(api,reader);await s.connect();assert.equal(s.state().data.barters.next,4);await s.olderBarters();assert.deepEqual(calls,[undefined,4]);assert.equal(s.state().data.barters.next,0);});


test("Village resumes existing Adena authorization without establishing again and preserves recovery",async()=>{
 let connects=0,resumes=0,reads=0,pending=null;
 const api={connect:async()=>{connects++;return {account:a};},resume:async()=>{resumes++;return {account:a};},recovery:()=>pending,read:async()=>{reads++;return {inventory:inv};}};
 const s=createVillageSession(api);await s.resume();assert.equal(connects,0);assert.equal(resumes,1);assert.equal(reads,1);assert.equal(s.state().scope.account,a);
 pending={state:"request"};const restored=createVillageSession(api);await restored.resume();assert.equal(reads,1);assert.equal(restored.state().pending.state,"request");assert.equal(restored.state().data,null);
});

import {newTradeDraft,draftCommand} from "../../../../app/village/trade-board.mjs";
test("trade composer builds only existing valid escrow calls",()=>{
 const inv={claimed:true,coins:11,wheat:3,corn:1},business={used:14,capacity:48};
 const d=newTradeDraft("orders",inv);
 assert.deepEqual(draftCommand("orders",{...d,item:"corn",quantity:2,reward:5,ttl:21600},inv,business).command,{action:"CreateOrder",args:["corn",2,5,21600]});
 assert.match(draftCommand("orders",{...d,reward:12},inv,business).error,/Coin/);
 assert.match(draftCommand("orders",{...d,quantity:35},inv,business).error,/space/);
 assert.deepEqual(draftCommand("barter",{...d,give:"wheat",want:"corn",giveQty:2,wantQty:1},inv,business).command,{action:"CreateBarter",args:["wheat","corn",2,1,3600]});
 assert.match(draftCommand("barter",{...d,give:"wheat",want:"wheat"},inv,business).error,/different/);
 assert.match(draftCommand("barter",{...d,give:"wheat",want:"corn",giveQty:4},inv,business).error,/goods/);
});

test("Village preserves last verified display during pending trade and uses lightweight stock refresh",async()=>{
 let pending=null,reads=0,finish;
 const scope={account:a};const api={resume:async()=>scope,recovery:()=>pending,readVillage:async(s,o,b,previous)=>{reads++;if(reads===2)assert.ok(previous);return {inventory:{...inv,coins:reads===1?20:16},height:11,orders:[],orderCount:0};},submit:async()=>{pending={state:"request"};return new Promise(resolve=>{finish=()=>{pending={state:"hash",hash:"abc"};resolve({hash:"abc"});};});},receipt:async()=>{pending=null;return {status:"confirmed",height:11};}};
 let boardReads=0;const s=createVillageSession(api,{barters:async()=>{boardReads++;return {rows:[],next:0};}});await s.resume();const write=s.submit({action:"BuySupply",args:["seed",1]});assert.equal(s.state().displayData.inventory.coins,20);assert.equal(s.state().busy,true);finish();await write;assert.equal(s.state().data,null);assert.equal(s.state().displayData.inventory.coins,20);await s.check();assert.equal(s.state().data.inventory.coins,16);assert.equal(boardReads,1);
});

test("Village read-only recovery leaves unresolved journal locked until a hash is known",async()=>{
 let p={state:"request",correlation:{memo:"GH:"+"a".repeat(32)}},writes=0;
 const s=createVillageSession({resume:async()=>({account:a}),recovery:()=>p,recoverRequest:async()=>{p={state:"hash",hash:"abc"};return true;},receipt:async()=>{p=null;return {status:"confirmed"};},read:async()=>({inventory:inv}),submit:async()=>{writes++;}});
 await s.resume();await assert.rejects(s.submit({action:"Recover",args:["rest"]}));await s.recover();assert.equal(s.state().pending.state,"hash");await s.check();assert.equal(s.state().data.inventory.claimed,true);assert.equal(writes,0);
});

test("Unresolved trade allows read-only inventory preview without unlocking a write",async()=>{
 const p={state:"request"};let writes=0;const api={resume:async()=>({account:a}),recovery:()=>p,read:async()=>({inventory:{...inv,coins:11}}),submit:async()=>{writes++;}};
 const s=createVillageSession(api);await s.resume();await s.preview();assert.equal(s.state().displayData.inventory.coins,11);assert.equal(s.state().data,null);await assert.rejects(s.submit({action:"Recover",args:["rest"]}));assert.equal(writes,0);
});

import {parseNPCQuota,npcQuotaLeft,npcTradeMax,npcQuotaError} from "../../../../app/chain/npc-market.mjs";
import {WORLD_FULL_REALM} from "../../../../app/chain/gno-rpc.mjs";
test("NPC buy and sell limits are separate, shared across all items, and fail closed at reset",()=>{
 const q=parseNPCQuota('("v1|8|2|86400" string)');
 assert.deepEqual(q,{buy:8,sell:2,reset:86400});
 assert.equal(npcTradeMax({quota:q,buying:false,price:11,stock:20,now:100}),2);
 assert.equal(npcTradeMax({quota:q,buying:true,price:4,coins:100,capacity:48,used:46,now:100}),2);
 assert.equal(npcTradeMax({quota:{...q,sell:0},buying:false,price:7,stock:11,now:100}),0);
 assert.equal(npcQuotaLeft(q,false,86400),null);
 assert.match(npcQuotaError(q,false,3,100),/Only 2/);
 assert.match(npcQuotaError({...q,sell:0},false,1,100),/sale limit reached/);
 assert.throws(()=>parseNPCQuota('("v1|13|0|86400" string)'));
});
test("Full market checks fresh quota before opening wallet, even with stale stock",async()=>{
 let writes=0,quota={buy:12,sell:0,reset:(Math.floor(Date.now()/86400000)+1)*86400};
 const scope={account:a,realm:WORLD_FULL_REALM};
 const api={connect:async()=>scope,recovery:()=>null,readVillage:async()=>({inventory:inv,npcQuota:{...quota,sell:12}}),submit:async()=>{writes++;return {hash:"abc"};}};
 const s=createVillageSession(api,{barters:async()=>({rows:[],next:0}),npcQuota:async()=>quota});
 await s.connect();await assert.rejects(s.submit({action:"SellProduce",args:["corn",1]}),/sale limit reached/);
 assert.equal(writes,0);assert.equal(s.state().data.npcQuota.sell,0);
 quota={...quota,sell:2};await assert.rejects(s.submit({action:"SellProduce",args:["pumpkin",3]}),/Only 2/);
 await s.submit({action:"SellProduce",args:["corn",1]});assert.equal(writes,1);
});

import {marketTabs} from "../../../../app/village/village-trade.mjs";
import {conversionSeasonAt,parseConversionQuote,parseConversionSeason,parseGrowInt,conversionCommand} from "../../../../app/chain/coin-conversion.mjs";
import {worldCall} from "../../../../app/chain/world-contract.mjs";
test("Market and Quest Board expose distinct tabs",()=>{
 assert.deepEqual(marketTabs("market").map(x=>x[0]),["buy","sell","convert"]);assert.deepEqual(marketTabs("market",true).map(x=>x[0]),["buy","sell"]);
 assert.deepEqual(marketTabs("quests").map(x=>x[0]),["orders","barter"]);
});
test("Convert accepts only a live approved exact seasonal quote",()=>{
 const launch=1000,now=launch+30*86400+10;
 assert.equal(parseGrowInt("(0 int64)"),0);assert.equal(conversionSeasonAt(0,now),0);
 const quote=parseConversionQuote('("v1|2000|2000000|false" string)');
 const policy=parseConversionSeason('("v1|10000000|1000|2000000|0|true" string)');
 const state={launch,season:1,policy,quote,eligible:true,coins:2000};
 const cmd=conversionCommand(state,now);assert.deepEqual(cmd,{action:"ConvertCoin",args:[1,2000,2000000]});
 assert.deepEqual(worldCall(a,WORLD_FULL_REALM,cmd).messages[0].value.args,["1","2000","2000000"]);
 assert.equal(conversionCommand({...state,coins:1999},now),null);
 assert.equal(conversionCommand({...state,quote:{...quote,settled:true}},now),null);
 assert.equal(conversionCommand({...state,policy:{...policy,open:false}},now),null);
 assert.equal(conversionCommand({...state,quote:null},now),null);
});

test("Livestock land checkout rejects stale or unaffordable offers before wallet submission",async()=>{
 const scope={account:a,realm:WORLD_FULL_REALM};let writes=0,coins=14,owned=6;
 const api={connect:async()=>scope,recovery:()=>null,readVillage:async()=>({inventory:{...inv,claimed:true}}),submit:async()=>{writes++;return {hash:"abc"};}};
 const s=createVillageSession(api,{barters:async()=>({rows:[],next:0}),landProfile:async()=>({inventory:{claimed:true,coins},business:{land:Array(owned).fill({}),rules:{maxLand:12,landCost:60}}})});
 await s.connect();assert.equal((await s.readLand()).missing,46);
 const cmd={action:"ExpandLand",args:[],expectedCost:60,expectedOwned:6};await assert.rejects(s.submit(cmd),/Land offer changed/);assert.equal(writes,0);
 coins=60;owned=7;await assert.rejects(s.submit(cmd),/Land offer changed/);assert.equal(writes,0);
 owned=6;await s.submit(cmd);assert.equal(writes,1);
});

import {validateNftListing} from "../../../../app/chain/nft-contract.mjs";
test("Village NFT listing uses exact owner nonce and quote before manual signing",async()=>{
 const {worldCall}=await import("../../../../app/chain/world-contract.mjs");
 const cmd={action:"ListProperty",args:[1,60,3600]};
 assert.equal(worldCall(a,WORLD_FULL_REALM,cmd).messages[0].value.func,"ListProperty");
 await validateNftListing(a,cmd,async()=> '("v1|land|'+a+'|0|0|0" string)');
 await assert.rejects(validateNftListing(a,cmd,async()=> '("v1|land|'+a+'|1|60|1800000000" string)'),/not available/);
});
