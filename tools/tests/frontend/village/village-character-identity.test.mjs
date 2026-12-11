import test from "node:test";
import assert from "node:assert/strict";
import {createVillageSession} from "../../../../app/chain/village-session.mjs";
import {WORLD_V013_REALM} from "../../../../app/chain/gno-rpc.mjs";
const account="g1ecely4gjy0yl6s9kt409ll330q9hk2lj9ls3ec",other="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v";
const female={owner:account,gender:"female",username:"Kiwkiw"};
test("Village character read survives unrelated market failure",async()=>{
 let owner=account,online=true,reads=0;
 const api={resume:async()=>{if(!online)throw Error("RPC status failed");return {realm:WORLD_V013_REALM,account:owner};},walletIdentity:()=>({state:"connected",account:owner}),recovery:()=>null,readVillage:async()=>{throw Error("Market unavailable");}};
 const reader={character:async a=>{reads++;return a===account?female:{owner:a,gender:"male",username:"Other"};},barters:async()=>({rows:[]})};
 const session=createVillageSession(api,reader);
 await assert.rejects(session.resume(),/Market unavailable/);
 assert.deepEqual(session.state().character,female);assert.equal(session.state().data,null);
 online=false;await assert.rejects(session.resume(),/RPC status failed/);assert.deepEqual(session.state().character,female);
 owner=other;await assert.rejects(session.resume(),/RPC status failed/);assert.equal(session.state().character.owner,other);assert.equal(session.state().character.gender,"male");assert.equal(reads,2);
});
