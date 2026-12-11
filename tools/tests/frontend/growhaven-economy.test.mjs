import test from "node:test";
import assert from "node:assert/strict";
import {economyCall,parseInventory,parseProduction,parseOrderCount,parseOrder,orderAction} from "../../../app/chain/economy-contract.mjs";
import {createEconomyAdapter,ECONOMY_REALM} from "../../../app/chain/economy.mjs";
const account="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v",other="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec",realm="gno.land/r/"+account+"/economy";
function memory(){const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};}
const typed=v=>'("'+v+'" string)';
const inv=typed("v2|Farmer|27,0,6,0,1,0,0,0,1"),production=typed("v1|0,false,0|0,false,0|0,false,0"),hash="bDqtN3TDId6Kkqum4Isi5TB94U3E69E0KhqE7WOcC84=";
test("economy parsers reject invalid balances, order IDs and state",()=>{
 assert.equal(parseInventory(inv).fertilizer,1);assert.deepEqual(parseInventory(typed("unclaimed")),{claimed:false});
 assert.throws(()=>parseInventory(typed("v2|Farmer|1000000000,1,6,0,1,0,0,0,1")));
 assert.equal(parseProduction(production).length,3);assert.throws(()=>parseProduction(typed("v1|0,true,0|0,false,0|0,false,0")));
 assert.equal(parseOrderCount("(12 int)"),12);
 const value=typed("v1|1|OPEN|"+other+"||corn|3|12|600");
 const order=parseOrder(value,1);assert.equal(orderAction(order,parseInventory(inv),account,100),"AcceptOrder");
 assert.equal(orderAction(order,parseInventory(inv),other,100),"CancelOrder");assert.equal(orderAction(order,parseInventory(inv),account,600),"ExpireOrder");assert.throws(()=>parseOrder(value,2));
});
test("signing payload is typed, bounded and native-send free",()=>{
 const call=economyCall(account,realm,{action:"CreateOrder",args:["corn",3,12,600]});
 assert.deepEqual(call.messages[0].value.args,["corn","3","12","600"]);assert.equal(call.messages[0].value.send,"");
 assert.throws(()=>economyCall(account,realm,{action:"CreateOrder",args:["corn",-1,12,600]}));
 assert.throws(()=>economyCall(account,realm,{action:"Transfer",args:[]}));
 assert.throws(()=>economyCall(account,realm.replace("economy","valley"),{action:"Claim",args:[]}));
});
test("default configuration is locked until verified realm is supplied",async()=>{
 assert.equal(ECONOMY_REALM,null);const api=createEconomyAdapter();assert.equal(api.available,false);await assert.rejects(api.connect(),/not yet verified/);
});
test("adapter reads bounded pages and prevents second pending submission",async()=>{
 let status="pending",writes=0;
 const wallet={connect:async()=>account,submit:async()=>{writes++;return hash}};
 const rpc={status:async()=>({height:15}),queryRealm:async(r,m,a)=>{assert.equal(r,realm);return m==="Inventory"?inv:m==="Production"?production:m==="OrderCount"?"(12 int)":typed("v1|"+a+"|OPEN|"+other+"||corn|3|12|600")},transaction:async()=>({hash,status,...(status==="confirmed"?{height:16}:{})})};
 const api=createEconomyAdapter({realm,wallet,rpc,storage:memory()}),scope=await api.connect();
 const data=await api.read(scope);assert.equal(data.orders.length,10);assert.equal(data.nextBefore,2);
 assert.equal((await api.read(scope,2)).orders.length,2);
 await api.submit(scope,{action:"PlantCorn",args:[0]});await assert.rejects(api.submit(scope,{action:"PlantCorn",args:[1]}),/Resolve/);
 assert.equal((await api.receipt(scope,hash)).status,"pending");status="confirmed";assert.equal((await api.receipt(scope,hash)).status,"confirmed");assert.equal(writes,1);
});

test("reload recovers a scoped hash and does not resend",async()=>{
 const storage=memory();let writes=0;
 const wallet={connect:async()=>account,submit:async()=>{writes++;return hash}};
 const rpc={status:async()=>({height:15}),transaction:async()=>({hash,status:"confirmed",height:16})};
 const first=createEconomyAdapter({realm,wallet,rpc,storage}),scope=await first.connect();
 await first.submit(scope,{action:"Claim",args:[]});
 const restored=createEconomyAdapter({realm,wallet,rpc,storage}),s=await restored.connect();
 assert.deepEqual(restored.recovery(s),{state:"hash",hash});
 await assert.rejects(restored.submit(s,{action:"Claim",args:[]}),/Resolve/);
 await restored.receipt(s,hash);assert.equal(restored.recovery(s),null);assert.equal(writes,1);
});
test("unknown wallet result fails closed; explicit review required",async()=>{
 const storage=memory();let writes=0;
 const wallet={connect:async()=>account,submit:async()=>{writes++;throw Error("wallet interrupted")}};
 const rpc={status:async()=>({height:15})};
 const api=createEconomyAdapter({realm,wallet,rpc,storage}),s=await api.connect();
 await assert.rejects(api.submit(s,{action:"Claim",args:[]}),/interrupted/);
 const restored=createEconomyAdapter({realm,wallet,rpc,storage}),r=await restored.connect();
 assert.deepEqual(restored.recovery(r),{state:"request"});
 await assert.rejects(restored.submit(r,{action:"Claim",args:[]}),/Resolve/);
 restored.acknowledgeUnknown(r);assert.equal(restored.recovery(r),null);assert.equal(writes,1);
 const blocked=createEconomyAdapter({realm,wallet,rpc,storage:{getItem:()=>null,setItem:()=>{throw Error("storage unavailable")}}}),b=await blocked.connect();
 await assert.rejects(blocked.submit(b,{action:"Claim",args:[]}),/storage unavailable/);assert.equal(writes,1);
});
