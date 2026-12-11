import test from "node:test";import assert from "node:assert/strict";
import {pageRequest,parseMarketPage,createMarketReader,WORLD_FULL_REALM} from "../../../server/world-market-reader.mjs";
const a="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v",b="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec";
const wrap=v=>'("'+v+'" string)';
test("bounded full realm market pages preserve sparse cursors and reject spoofed rows",()=>{
 const q={kind:"orders",start:1,limit:25,filter:"lettuce"};
 assert.equal(pageRequest(q).expression,WORLD_FULL_REALM+'.MarketOrders(1,25,"lettuce")');
 assert.deepEqual(parseMarketPage(wrap("v1|26"),q),{next:26,rows:[]});
 const page=parseMarketPage(wrap("v1|26|3,OPEN,"+a+",,lettuce,2,7,999"),q);assert.equal(page.rows[0].quantity,2);
 for(const bad of [wrap("v1|25"),wrap("v1|0|26,OPEN,"+a+",,lettuce,2,7,999"),wrap("v1|0|3,OPEN,"+a+",,corn,2,7,999"),wrap("v1|0|3,ACCEPTED,"+a+","+b+",lettuce,2,7,999"),wrap("invalid")])assert.throws(()=>parseMarketPage(bad,q));
 assert.throws(()=>pageRequest({...q,limit:26}));assert.throws(()=>pageRequest({...q,filter:'lettuce");panic("x")'}));assert.throws(()=>pageRequest({...q,owner:a}));
 const history={kind:"barters",owner:b};
 assert.equal(parseMarketPage(wrap("v1|0|2,COMPLETED,"+a+","+b+",corn,2,eggs,1,999"),history).rows[0].taker,b);
 assert.throws(()=>parseMarketPage(wrap("v1|0|2,OPEN,"+a+",,corn,2,eggs,1,999"),history));
});
test("market gateway coalesces simultaneous reads, expires cache and bounds distinct pages",async()=>{
 let now=100,reads=0,status=0,fail=false;
 const fetcher=async url=>{
  const u=new URL(url);if(u.pathname.endsWith("/status")){status++;return {ok:true,json:async()=>({result:{node_info:{network:"onyx-1"},sync_info:{catching_up:false}}})};}
  reads++;assert.equal(u.searchParams.get("path"),'"vm/qeval"');assert.match(Buffer.from(u.searchParams.get("data").slice(2),"hex").toString(),/\.MarketOrders\(/);
  if(fail)throw Error("offline");
  return {ok:true,json:async()=>({result:{response:{ResponseBase:{Error:null,Data:Buffer.from(wrap("v1|0")).toString("base64")}}}})};
 };
 const reader=createMarketReader({fetcher,clock:()=>now,ttl:10,maxEntries:2,maxPending:2}),q={kind:"orders",start:1};
 const [first,second]=await Promise.all([reader.read(q),reader.read(q)]);assert.deepEqual(first,second);first.rows.push("tampered");assert.equal((await reader.read(q)).rows.length,0);assert.equal(reads,1);assert.equal(status,1);
 await reader.read({...q,start:26});await reader.read({...q,start:51});await reader.read(q);assert.equal(reads,4);
 now+=11;fail=true;await assert.rejects(reader.read(q),/offline/);fail=false;await reader.read(q);assert.equal(reads,6);assert.equal(status,2);
 const x=reader.read({...q,start:76}),y=reader.read({...q,start:101});await assert.rejects(reader.read({...q,start:126}),/busy/);await Promise.all([x,y]);
});


test("ledger pages allow terminal rows but require contiguous IDs",()=>{
 const q={kind:"orders",start:1,limit:2,ledger:true};
 assert.equal(pageRequest(q).expression,WORLD_FULL_REALM+".OrderLedgerPage(1,2)");
 assert.equal(parseMarketPage(wrap("v1|0|1,COMPLETED,"+a+","+b+",corn,2,7,999"),q).rows[0].status,"COMPLETED");
 assert.throws(()=>parseMarketPage(wrap("v1|0|2,OPEN,"+a+",,corn,2,7,999"),q));
 assert.throws(()=>parseMarketPage(wrap("v1|3|1,OPEN,"+a+",,corn,2,7,999"),q));
 assert.throws(()=>pageRequest({...q,owner:a}));
});
