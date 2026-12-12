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

import {SOCIAL_PROVIDERS} from "../../../server/social-providers.mjs";
import {beginSocialLink,finishSocialLink,LINK_TTL_SECONDS} from "../../../server/social-link-flow.mjs";
test("all four providers share one character binding without exposing private identifiers",()=>{
 assert.deepEqual(SOCIAL_PROVIDERS,["google","telegram","discord","x"]);
 const keys=SOCIAL_PROVIDERS.map(provider=>socialBindingCommand({...args,identity:{...identity,provider}})[3]);
 assert.equal(new Set(keys).size,4);
});
test("social link uses one-time state, server-side PKCE and verified session scope",async()=>{
 const stateStore=new Map(),writes=[];
 const store=async command=>{
  if(command[0]==="SET"){assert.equal(command[4],LINK_TTL_SECONDS);assert.equal(command[5],"NX");stateStore.set(command[1],command[2]);return "OK";}
  if(command[2]===1){const raw=stateStore.get(command[3]);if(!raw)return null;const v=JSON.parse(raw);if(v.session!==command[4]||v.provider!==command[5])return null;stateStore.delete(command[3]);return raw;}
  writes.push(command);return "linked";
 };
 const session={id:"a".repeat(43),character};
 const config={provider:"x",session,secret,environment:"test",store};
 const start=await beginSocialLink(config);assert.match(start.state,/^[A-Za-z0-9_-]{43}$/);assert.equal(start.codeChallengeMethod,"S256");assert.equal(Object.hasOwn(start,"verifier"),false);
 const verifyProvider=async value=>{assert.equal(value.provider,"x");assert.equal(value.nonce,start.nonce);assert.equal(value.verifier.length,43);return {provider:"x",subject:"verified-provider-user"};};
 const callback={...config,state:start.state,code:"test-code",verifyProvider};
 await assert.rejects(finishSocialLink({...callback,session:{...session,id:"b".repeat(43)}}));
 await assert.rejects(finishSocialLink({...callback,provider:"discord"}));
 assert.equal((await finishSocialLink(callback)).linked,true);
 await assert.rejects(finishSocialLink(callback));
 assert.equal(writes.length,1);assert.ok(!JSON.stringify(writes).includes("verified-provider-user"));
 await assert.rejects(beginSocialLink({...config,session:null}));
 const other=await beginSocialLink(config);
 await assert.rejects(finishSocialLink({...callback,state:other.state,verifyProvider:async()=>({provider:"google",subject:"wrong"})}));
 assert.equal(writes.length,1);
});
