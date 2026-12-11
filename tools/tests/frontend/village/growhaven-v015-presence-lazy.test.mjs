import test from "node:test";
import assert from "node:assert/strict";
import {createPresence} from "../../../../app/village/village-presence.mjs";
test("appearance sampling runs only for actual opted-in candidate updates",async()=>{
 let reads=0;const writes=[],p=createPresence({world:"v015",makeToken:()=>"a".repeat(64),send:async b=>{writes.push(b);return {state:"ok",visitors:[]};}});
 const sample=()=>{reads++;return [0,0,13,15,14];};
 await p.tick(0,0,0,sample);assert.equal(reads,0);
 p.start();await p.tick(0,0,0,sample);assert.equal(reads,1);
 await p.tick(0,0,16,sample);assert.equal(reads,1);
 await p.tick(0,0,5000,sample);assert.equal(reads,2);
 assert.deepEqual(writes[0].appearance,[0,0,13,15,14]);p.stop();
});
