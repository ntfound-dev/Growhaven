import test from "node:test";
import assert from "node:assert/strict";
import {presenceCommand,parsePresence} from "../../../server/village-presence.mjs";
import {createPresence} from "../../../app/village/village-presence.mjs";
import {presenceAppearance,validPresenceAppearance} from "../../../app/player/presence-appearance.mjs";
const token="a".repeat(64),id="b".repeat(64),appearance=[2,0,13,15,14];
test("V015 anonymous appearance is bounded, backward compatible and never carries ownership",()=>{
 assert.deepEqual(presenceAppearance(Math.PI/2,{}),appearance);
 const c=presenceCommand({world:"v015",op:"update",token,x:1,z:2,appearance,wallet:"not stored"});
 assert.deepEqual(JSON.parse(c.at(-1)),[1,2,appearance]);
 assert.deepEqual(parsePresence(["ok",id,c.at(-1)]).visitors,[{id,x:1,z:2,appearance}]);
 assert.deepEqual(parsePresence(["ok",id,"[1,2]"]).visitors,[{id,x:1,z:2}]);
 for(const a of [[8,0,13,15,14],[2,999,13,15,14],{wallet:"g1"},[2,0,13,15,14,1]]){
  assert.equal(validPresenceAppearance(a),false);
  assert.throws(()=>presenceCommand({world:"v015",op:"update",token,x:0,z:0,appearance:a}));
 }
 assert.throws(()=>presenceCommand({world:"v013",op:"update",token,x:0,z:0,appearance}));
});
test("V015 presence sends appearance only after opting in",async()=>{
 const writes=[],p=createPresence({world:"v015",makeToken:()=>token,send:async body=>{writes.push(body);return {state:"ok",visitors:[]};}});
 await p.tick(0,0,0,appearance);assert.equal(writes.length,0);
 p.start();await p.tick(0,0,0,appearance);assert.deepEqual(writes[0].appearance,appearance);
 await p.tick(0,0,1000,appearance);assert.equal(writes.length,1);
 p.stop();await Promise.resolve();assert.equal(writes[1].op,"leave");assert.equal(writes[1].appearance,undefined);
});
