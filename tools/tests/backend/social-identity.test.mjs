import test from "node:test";
import assert from "node:assert/strict";
import {SOCIAL_REALM,socialBindingCommand,bindVerifiedSocial} from "../../../server/social-identity.mjs";
const secret="test-secret-for-social-binding-only-123456789";
const character={realm:SOCIAL_REALM,playerId:1,wallet:"g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v"};
const identity={provider:"google",subject:"provider-private-subject-123",email:"private@example.test",accessToken:"do-not-store"};
const args={identity,character,secret,environment:"test"};
test("social binding emits only keyed provider and player digests",()=>{
 const c=socialBindingCommand(args),wire=JSON.stringify(c);
 for(const raw of [identity.subject,identity.email,identity.accessToken,character.wallet,secret])assert.ok(!wire.includes(raw));
 assert.equal(c[2],2);assert.match(c[5],/^[0-9a-f]{64}$/);assert.match(c[6],/^[0-9a-f]{64}$/);
 assert.deepEqual(socialBindingCommand(args),c);
 const other=socialBindingCommand({...args,character:{...character,playerId:2}});
 assert.equal(other[3],c[3]);assert.notEqual(other[4],c[4]);
 assert.notEqual(socialBindingCommand({...args,environment:"preview"})[3],c[3]);
 assert.notEqual(socialBindingCommand({...args,identity:{...identity,provider:"discord"}})[3],c[3]);
});
test("unverified configuration and malformed provider data fail closed",()=>{
 for(const change of [{secret:"short"},{identity:{provider:"unknown",subject:"x"}},{character:{...character,realm:"wrong"}},{character:{...character,playerId:0}},{character:{...character,wallet:"bad"}}])assert.throws(()=>socialBindingCommand({...args,...change}));
});
test("store conflicts and failures never report success",async()=>{
 for(const status of ["linked","already-linked","subject-in-use","player-in-use","index-inconsistent"]){
  const result=await bindVerifiedSocial({...args,store:async()=>status});
  assert.equal(result.linked,["linked","already-linked"].includes(status));
 }
 await assert.rejects(bindVerifiedSocial({...args,store:async()=>{throw Error("offline");}}));
 await assert.rejects(bindVerifiedSocial({...args,store:async()=>"unexpected"}));
});
