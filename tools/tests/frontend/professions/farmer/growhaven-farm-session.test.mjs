import test from "node:test";
import assert from "node:assert/strict";
import {createFarmSession} from "../../../../../app/chain/farm-session.mjs";
import {DEPLOYED_REALM,createGnoAdapter} from "../../../../../app/chain/gno.mjs";
import {readFileSync} from "node:fs";
test("production uses only verified Onyx realm",()=>{
 assert.equal(DEPLOYED_REALM,"gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/valley");
 assert.equal(createGnoAdapter().available,true);
});
test("pending hash locks writes; committed results refresh only authoritative state",async()=>{
 let snapshot={claimed:false},status="pending",writes=0;
 const scope={chainId:"onyx-1",realm:DEPLOYED_REALM,account:"account"};
 const session=createFarmSession({connect:async()=>scope,readFarm:async()=>snapshot,submit:async()=>{writes++;return {scope,hash:"hash",status:"pending"}},getTransaction:async()=>({scope,hash:"hash",status,height:10})});
 await session.connect();
 await assert.rejects(session.submit("plant",0));
 await session.submit("claim");
 assert.equal(session.state().snapshot,null);
 await assert.rejects(session.submit("claim"));
 await assert.rejects(session.refresh());
 assert.equal((await session.check()).status,"pending");
 status="confirmed";snapshot={claimed:true,coins:20,seeds:6,wheat:0};
 assert.equal((await session.check()).status,"confirmed");
 assert.equal(session.state().snapshot.coins,20);
 assert.equal(writes,1);
});
test("on-chain panel never changes local farm save",()=>{
 const script=readFileSync(new URL("../../../fixtures/retired-frontend/professions/farmer/chain-farm.mjs",import.meta.url),"utf8");
 assert.doesNotMatch(script,/localStorage|growhaven-3d-v1/);
});
