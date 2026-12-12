// Real Chromium WebSocket transport against the built frontend modules and disposable Redis.
// A minimal same-origin test harness avoids unrelated wallet/3D fixture complexity.
import assert from "node:assert/strict";
import {chromium} from "playwright";
import {openLocalRedis} from "../../fixtures/local-redis-client.mjs";
import {createLocalPresenceGateway} from "../../../../server/realtime/local-gateway.mjs";
import {regionalPresenceNamespace} from "../../../../server/realtime/regional-scope.mjs";
import {presenceNamespace,roomKeys} from "../../../../server/village-presence.mjs";
const redis=await openLocalRedis(),store=redis.command,keys=roomKeys(regionalPresenceNamespace(presenceNamespace("preview","v013"),"apac"),0);
let now=Date.now(),browser;
const gateway=createLocalPresenceGateway({store,roomCount:1,region:"apac",clock:()=>now,frontendOrigin:"http://127.0.0.1:4173"});
const base="http://127.0.0.1:4173";
try{
 await store(["DEL",...keys]);await gateway.listen(4175);
 browser=await chromium.launch({headless:true});
 const ctx=await browser.newContext();
 await ctx.route(base+"/app/realtime-fixture",route=>route.fulfill({contentType:"text/html",body:"<!doctype html><title>Realtime transport test</title>"}));
 async function peer(){
  const page=await ctx.newPage();await page.goto(base+"/app/realtime-fixture");
  await page.evaluate(async()=>{
   const {createLocalRealtimeTransport}=await import("/app/village/local-realtime-transport.mjs");
   const {createPresence}=await import("/app/village/village-presence.mjs");
   const view={visitors:[],status:"",chat:null};
   let socket;const transport=createLocalRealtimeTransport({socketFactory:url=>{socket=new WebSocket(url);return socket;}});
   const presence=createPresence({world:"v013",transport,onVisitors:v=>view.visitors=v,onStatus:v=>view.status=v,onChat:v=>view.chat=v});
   globalThis.fixture={presence,view,disconnect:()=>new Promise(resolve=>{socket.addEventListener("close",resolve,{once:true});socket.close();})};presence.start();await presence.tick(0,0,0);
  });
  assert.match(await page.evaluate(()=>fixture.view.status),/Shared village|Village 1/);
  return page;
 }
 const a=await peer(),b=await peer();
 await a.waitForFunction(()=>fixture.view.visitors.length===1);
 assert.equal(await b.evaluate(()=>fixture.view.visitors.length),1);
 now+=5000;
 await a.evaluate(async()=>{if(!fixture.presence.say("Hello Chromium"))throw Error("Chat not queued");await fixture.presence.tick(2,3,5000);});
 await b.waitForFunction(()=>fixture.view.visitors.some(v=>v.chat?.[1]==="Hello Chromium"&&v.x===2&&v.z===3));
 await b.evaluate(()=>{if(!fixture.presence.blockChat(fixture.view.visitors[0].id))throw Error("Block failed");});
 assert.equal(await b.evaluate(()=>fixture.view.visitors[0].chat===undefined),true);
 await a.evaluate(()=>fixture.disconnect());now+=5000;
 await a.evaluate(()=>fixture.presence.tick(3,4,10000));await b.waitForFunction(()=>fixture.view.visitors.some(v=>v.x===3&&v.z===4));
 await a.evaluate(()=>fixture.presence.stop());await b.waitForFunction(()=>fixture.view.visitors.length===0);
 await b.evaluate(()=>fixture.presence.stop());
 console.log("Real Chromium: join, pushed position/chat, local block and leave passed.");
}finally{try{await browser?.close();await gateway.close();await store(["DEL",...keys]);}finally{redis.close();}}
