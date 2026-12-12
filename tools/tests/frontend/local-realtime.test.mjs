import test from "node:test";
import assert from "node:assert/strict";
import {localRealtimeRequested,createLocalRealtimeTransport} from "../../../app/village/local-realtime-transport.mjs";
import {createPresence} from "../../../app/village/village-presence.mjs";
test("experimental WebSocket cannot be selected from production or estate routes",()=>{
 const query="/app/village.html?realm=v013&realtime=local";
 assert.equal(localRealtimeRequested("http://127.0.0.1:4173"+query),true);
 for(const url of ["https://growhaven-pi.vercel.app"+query,"http://127.0.0.1:4175"+query,"http://127.0.0.1:4173"+query+"&estate=farmer","http://127.0.0.1:4173/app/?realtime=local"])assert.equal(localRealtimeRequested(url),false);
});
test("local transport handles request and push independently and refuses verified messages",async()=>{
 class Fake extends EventTarget{readyState=0;send(raw){this.body=JSON.parse(raw);queueMicrotask(()=>this.dispatchEvent(new MessageEvent("message",{data:JSON.stringify({status:200,body:{state:"ok",visitors:[],room:0,roomCount:1}})})));}close(){this.readyState=3;this.dispatchEvent(new Event("close"));}}
 const ws=new Fake(),events=[],t=createLocalRealtimeTransport({socketFactory:url=>{assert.equal(url,"ws://127.0.0.1:4175/presence");queueMicrotask(()=>{ws.readyState=1;ws.dispatchEvent(new Event("open"));});return ws;}});t.onEvent(e=>events.push(e));
 const body={op:"update",world:"v013",token:"a".repeat(64),x:0,z:0};
 assert.equal((await t.send(body)).state,"ok");ws.dispatchEvent(new MessageEvent("message",{data:'{"type":"peer-left","room":0,"world":"v013","id":"sample"}'}));assert.equal(events.length,1);
 await assert.rejects(t.send({...body,identityWallet:"wallet"}));t.close();
});
test("presence consumes only valid room events and keeps anonymous chat safety",async()=>{
 let callback,visitors=[];const transport={onEvent(fn){callback=fn;},async send(){return {state:"ok",visitors:[],room:0,roomCount:1};},close(){}};
 const presence=createPresence({transport,world:"v013",makeToken:()=>"a".repeat(64),onVisitors:list=>{visitors=list;}});presence.start();await presence.tick(0,0,0);
 const id="b".repeat(64),event={type:"peer-update",world:"v013",room:0,visitor:{id,x:1,z:2,chat:[1000,"Hi"]}};
 callback({...event,room:1});assert.equal(visitors.length,0);
 callback(event);assert.equal(visitors[0].chat[1],"Hi");assert.equal(presence.blockChat(id),true);assert.equal(visitors[0].chat,undefined);
 callback({type:"peer-left",world:"v013",room:0,id});assert.equal(visitors.length,0);presence.stop();
});

test("closing a connecting socket settles its request and cannot close the replacement later",async()=>{
 class Fake extends EventTarget{readyState=0;send(){queueMicrotask(()=>this.dispatchEvent(new MessageEvent("message",{data:'{"status":200,"body":{"state":"ok"}}'})));}close(){this.readyState=3;}}
 const sockets=[],transport=createLocalRealtimeTransport({timeout:60,socketFactory:()=>{const ws=new Fake();sockets.push(ws);return ws;}});
 const a={op:"update",world:"v013",token:"a".repeat(64),x:0,z:0},b={...a,token:"b".repeat(64)};
 const first=transport.send(a);const rejected=assert.rejects(first,/closed/);transport.close();await rejected;
 const second=transport.send(b);sockets[1].readyState=1;sockets[1].dispatchEvent(new Event("open"));await second;
 await transport.send({...a,op:"leave"});assert.equal(sockets[1].readyState,1);
 await new Promise(resolve=>setTimeout(resolve,80));assert.equal(sockets[1].readyState,1);await transport.send(b);transport.close();
});

test("verified push preserves server-stamped player ID and username for local blocking",async()=>{
 let eventHandler,visitors=[];const transport={onEvent(fn){eventHandler=fn;},async send(){return {state:"ok",visitors:[],room:0,roomCount:1};},close(){}};
 const p=createPresence({world:"v013",transport,makeToken:()=>"a".repeat(64),onVisitors:v=>{visitors=v;}});p.start();await p.tick(0,0,0);
 eventHandler({type:"peer-update",world:"v013",room:0,visitor:{id:"c".repeat(64),x:0,z:0,chat:[1000,"Verified",[7,"RealPlayer"]]}});
 assert.deepEqual(visitors[0].chat,[1000,"Verified",[7,"RealPlayer"]]);assert.equal(p.blockChat("c".repeat(64)),true);
 eventHandler({type:"peer-update",world:"v013",room:0,visitor:{id:"d".repeat(64),x:1,z:1,chat:[2000,"Again",[7,"RealPlayer"]]}});
 assert.equal(visitors.find(v=>v.id==="d".repeat(64)).chat,undefined);p.stop();
});

test("report selection pins exact message and never substitutes a newer chat from the same sender",async()=>{
 const {chatMessageKey}=await import("../../../app/village/chat-selection.mjs");
 let push,visitors=[],requests=[];const transport={onEvent(fn){push=fn;},close(){},async send(body){requests.push(body);if(body.op==="report")return {status:"reported"};return {state:"ok",room:0,roomCount:1,visitors:[]};}};
 const p=createPresence({world:"v013",transport,makeToken:()=>"a".repeat(64),onVisitors:v=>{visitors=v;}});p.start();await p.tick(0,0,0);
 const id="b".repeat(64),evidence="abc."+"c".repeat(64);
 const event={type:"peer-update",world:"v013",room:0,visitor:{id,x:1,z:1,chat:[1000,"First"],reportEvidence:evidence}};
 push(event);const original=chatMessageKey(visitors[0]);
 push({...event,visitor:{...event.visitor,chat:[2000,"Second"],reportEvidence:"def."+"d".repeat(64)}});
 await assert.rejects(p.reportChat(original,"spam"));assert.equal(requests.filter(v=>v.op==="report").length,0);
 assert.equal(p.blockChat(id,original),false);
 const key=chatMessageKey(visitors[0]);assert.equal(await p.reportChat(key,"spam"),"reported");assert.equal(requests.at(-1).evidence,"def."+"d".repeat(64));p.stop();
});
test("socket report does not overlap heartbeat and stopping during report closes transport",async()=>{
 const {chatMessageKey}=await import("../../../app/village/chat-selection.mjs");
 let push,visitors=[],finish,closed=0,updates=0;
 const transport={onEvent(fn){push=fn;},close(){closed++;},async send(body){if(body.op==="report")return new Promise(resolve=>{finish=resolve;});updates++;return {state:"ok",room:0,roomCount:1,visitors:[]};}};
 const p=createPresence({world:"v013",transport,makeToken:()=>"a".repeat(64),onVisitors:v=>{visitors=v;}});p.start();await p.tick(0,0,0);
 push({type:"peer-update",world:"v013",room:0,visitor:{id:"b".repeat(64),x:0,z:0,chat:[1000,"Message"],reportEvidence:"abc."+"c".repeat(64)}});
 const pending=p.reportChat(chatMessageKey(visitors[0]),"spam");await p.tick(0,0,5000);assert.equal(updates,1);p.stop();assert.equal(closed,1);finish({status:"reported"});await pending;
});

test("local recovery retains assignment, never replays chat and has bounded retries",async()=>{
 const requests=[],states=[],ticket="0."+"a".repeat(64);let failures=0,closed=0;
 const t={onEvent(){},close(){closed++;},async send(body){requests.push(body);if(body.op==="leave")return {state:"left"};if(failures>0){failures--;throw Object.assign(Error("offline"),{retryable:true});}return {state:"ok",room:0,roomCount:2,roomTicket:ticket,visitors:[]};}};
 const p=createPresence({world:"v013",transport:t,makeToken:()=>"a".repeat(64),onStatus:s=>states.push(s)});
 p.start();await p.tick(0,0,0);p.say("Once");failures=1;await p.tick(1,1,5000);
 assert.match(states.at(-1),/Reconnecting.*Chat delivery uncertain/);assert.equal(p.active(),true);assert.equal(p.say("Not yet"),false);
 await p.tick(2,2,9999);assert.equal(requests.length,2);await p.tick(2,2,10000);
 assert.equal(requests.at(-1).roomTicket,ticket);assert.equal(requests.at(-1).token,requests[0].token);assert.equal(requests.at(-1).chat,undefined);assert.equal(p.say("After recovery"),true);
 failures=4;await p.tick(0,0,15000);await p.tick(0,0,20000);await p.tick(0,0,30000);await p.tick(0,0,50000);
 assert.equal(p.active(),false);assert.match(states.at(-1),/Solo mode/);assert.ok(closed>=4);assert.equal(requests.filter(v=>v.chat==="Once").length,1);
});
test("initial join and non-retryable policy rejection do not reconnect automatically",async()=>{
 for(const initial of [true,false]){
  let calls=0;const t={onEvent(){},close(){},async send(){calls++;if(initial||calls>1)throw Error("Denied");return {state:"ok",room:0,roomCount:1,visitors:[]};}};
  const p=createPresence({world:"v013",transport:t,makeToken:()=>"a".repeat(64)});p.start();await p.tick(0,0,0);await p.tick(0,0,5000);assert.equal(p.active(),false);
 }
});
