import test from "node:test";import assert from "node:assert/strict";import {execFileSync} from "node:child_process";
import {createMarketIndex} from "../../../../server/world-market-index.mjs";
const a="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v",b="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec";
const ns="growhaven:ci:market-index";
const redis=async cmd=>{const raw=execFileSync("redis-cli",["--json",...cmd.map(String)],{encoding:"utf8"});if(raw.startsWith("error:"))throw Error(raw.trim());return JSON.parse(raw);};
test("persistent market checkpoint, owner/item views, refresh, restart and competing workers on real Redis",async()=>{
 let now=100000,fail=false;
 const row=(id,status="OPEN",seller="")=>({id,status,buyer:a,seller,item:"corn",quantity:1,reward:2,deadline:1000});
 const orders=Array.from({length:30},(_,i)=>row(i+1));
 const barter={id:1,status:"OPEN",maker:b,taker:"",give:"milk",giveQty:2,want:"corn",wantQty:1,deadline:1000};
 const reader={read:async q=>{if(fail)throw Error("RPC offline");const list=q.kind==="orders"?orders:[barter];const rows=list.slice(q.start-1,q.start-1+q.limit);return {next:q.start-1+q.limit<list.length?q.start+q.limit:0,rows:structuredClone(rows)};}};
 const keys=["orders","barters"].flatMap(kind=>["meta","rows","open","due","owners","items"].map(k=>ns+":{"+kind+"}:"+k));
 await redis(["DEL",...keys]);
 try{
  let index=createMarketIndex({redis,reader,namespace:ns,clock:()=>now});
  const first=await index.sync("orders");assert.equal(first.cursor,26);assert.equal(first.created,25);
  index=createMarketIndex({redis,reader,namespace:ns,clock:()=>now});
  assert.equal((await index.sync("orders")).cursor,31);
  assert.equal((await index.sync("barters")).cursor,2);
  assert.equal((await index.list({kind:"orders",owner:a})).rows.length,25);
  assert.equal((await index.list({kind:"orders",item:"corn",after:25})).rows.length,5);
  assert.equal((await index.list({kind:"barters",item:"milk"})).rows.length,1);
  assert.equal((await index.list({kind:"barters",item:"corn"})).rows.length,1);
  orders[0]=row(1,"ACCEPTED",b);orders[1]=row(2,"COMPLETED",b);
  now+=31000;const v=await index.sync("orders");assert.equal(v.refreshed,4);assert.equal(v.created,0);
  assert.equal((await index.list({kind:"orders",owner:b})).rows.length,2);
  assert.equal((await index.list({kind:"orders",item:"corn"})).rows[0].id,3);
  orders[0]=row(1);now+=31000;
  // Refresh rotates through remaining IDs before returning to older ones.
  for(let i=0;i<10;i++)await index.sync("orders");
  assert.equal((await index.list({kind:"orders",owner:b})).rows.length,1);
  const before=await index.checkpoint("orders");fail=true;await assert.rejects(index.sync("orders"),/offline/);assert.deepEqual(await index.checkpoint("orders"),before);fail=false;
  orders.push(row(31));
  const results=await Promise.all([index.sync("orders"),index.sync("orders")]);assert.equal(results.filter(x=>x.applied).length,1);
  assert.equal((await index.checkpoint("orders")).cursor,32);
  now=1000001;assert.equal((await index.list({kind:"orders"})).rows.length,0);
  assert.equal((await index.list({kind:"orders",owner:b})).rows.length,1);
 }finally{await redis(["DEL",...keys]);}
});


test("index rejects malformed input and corrupt Redis storage before writing any row",async()=>{
 const namespace=ns+":corrupt",root=namespace+":{orders}:",keys=["meta","rows","open","due","owners","items"].map(k=>root+k);
 let now=100000;
 const row=id=>({id,status:"OPEN",buyer:a,seller:"",item:"corn",quantity:1,reward:2,deadline:1000});
 let rows=[row(1),row(2)];
 const reader={read:async q=>({next:0,rows:structuredClone(rows.slice(q.start-1,q.start-1+q.limit))})};
 const index=createMarketIndex({redis,reader,namespace,clock:()=>now});
 await redis(["DEL",...keys]);
 try{
  rows[1].reward="2";await assert.rejects(index.sync("orders"),/types/);assert.equal(await redis(["HLEN",root+"rows"]),0);assert.equal((await index.checkpoint("orders")).cursor,1);
  rows[1]=row(2);await redis(["SET",root+"items","wrong type"]);
  await assert.rejects(index.sync("orders"),/Corrupt index/);assert.equal(await redis(["HLEN",root+"rows"]),0);assert.equal((await index.checkpoint("orders")).cursor,1);
  await redis(["DEL",root+"items"]);assert.equal((await index.sync("orders")).cursor,3);
  const before=await index.checkpoint("orders");const first=await redis(["HGET",root+"rows","1"]);
  await redis(["HSET",root+"rows","2","invalid-json"]);now+=31000;
  rows[0].status="COMPLETED";rows[0].seller=b;
  await assert.rejects(index.sync("orders"),/Corrupt index/);assert.deepEqual(await index.checkpoint("orders"),before);assert.equal(await redis(["HGET",root+"rows","1"]),first);
  await assert.rejects(index.list({kind:"orders"}));
 }finally{await redis(["DEL",...keys]);}
});
