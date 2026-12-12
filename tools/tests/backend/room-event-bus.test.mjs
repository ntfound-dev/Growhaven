import test from "node:test";
import assert from "node:assert/strict";
import {createRoomEventBus,validRoomEvent} from "../../../server/realtime/room-event-bus.mjs";
const room="v013:0",event={type:"peer-update",world:"v013",room:0,visitor:{id:"a".repeat(64),x:0,z:0,chat:[Date.now(),"Hello",[7,"FarmerSeven"]]}};
test("room event rejects extra credentials, report evidence and mismatched scope",()=>{
 assert.equal(validRoomEvent(room,event),true);
 for(const patch of [{cookie:"private"},{visitor:{...event.visitor,reportEvidence:"private"}},{visitor:{...event.visitor,wallet:"private"}},{world:"legacy"},{room:1}])assert.equal(validRoomEvent(room,{...event,...patch}),false);
});
test("subscription retries after temporary Redis failure; skips poison and expired records",async()=>{
 let attempts=0,reads=0,errors=0;const delivered=[];
 const now=Date.now(),record=JSON.stringify({node:"b".repeat(32),event});
 const store=async cmd=>{
  if(cmd[0]==="XREVRANGE"){attempts++;if(attempts===1)throw Error("offline");return [];}
  if(cmd[0]==="XRANGE"){reads++;if(reads>1)return [];return [[(now-30000)+"-0",["event",record]],[now+"-0",["wrong","broken"]],[now+"-1",["event",record]]];}
  throw Error("Unexpected command");
 };
 const bus=createRoomEventBus({store,interval:100,onError:()=>errors++});
 try{await bus.subscribe(room,e=>delivered.push(e));const deadline=Date.now()+3000;while(!delivered.length&&Date.now()<deadline)await new Promise(r=>setTimeout(r,20));assert.ok(attempts>=2);assert.ok(errors>=2);assert.deepEqual(delivered,[event]);}
 finally{bus.close();}
});
