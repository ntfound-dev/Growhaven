import {playerRealm} from "../../../server/player-realms.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {createPlayerAuthHandler} from "../../../api/player-auth.mjs";
import {playerCookie,playerCookieId,PLAYER_COOKIE} from "../../../server/player-session-cookie.mjs";
import {playerAuthRateCommand} from "../../../server/player-auth-rate.mjs";
const origin="https://growhaven.example",id="a".repeat(43),previous="b".repeat(43);
const env={PLAYER_AUTH_ENABLED:"true",PLAYER_AUTH_ORIGIN:origin,PLAYER_AUTH_RATE_SECRET:"fixture-secret-not-for-production-123",VERCEL_ENV:"preview"};
const character={playerId:7,username:"FarmerSeven",wallet:"g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v",realm:playerRealm("v013")};
const calls=[];
const auth={beginPlayerAuth:async args=>{calls.push(["begin",args.wallet]);return {nonce:"test"};},finishPlayerAuth:async args=>{calls.push(["finish",args.nonce]);return {id,character};},readPlayerSession:async args=>args.id===id?{id,character}:null,revokePlayerSession:async args=>calls.push(["revoke",args.id])};
function handler(patch={}){return createPlayerAuthHandler({env,auth,makeStore:()=>async()=>1,getSource:()=>"192.0.2.1",...patch});}
async function invoke(h,body,headers={},method="POST"){let code,value;const out={};await h({method,headers:{host:"growhaven.example",origin,"content-type":"application/json",...headers},body},{setHeader(k,v){out[k]=v;},status(n){code=n;return this;},json(v){value=v;return v;}});return {code,value,headers:out};}
test("cookie is host-only secure HttpOnly and duplicate names fail closed",()=>{
 const cookie=playerCookie(id);assert.match(cookie,/^__Host-growhaven-player=/);assert.match(cookie,/HttpOnly; Secure; SameSite=Lax/);assert.match(cookie,/Max-Age=3600/);assert.ok(!cookie.includes("Domain="));
 assert.equal(playerCookieId("other=x; "+PLAYER_COOKIE+"="+id),id);assert.equal(playerCookieId(PLAYER_COOKIE+"="+id+"; "+PLAYER_COOKIE+"="+previous),null);assert.match(playerCookie(),/Max-Age=0/);
});
test("auth endpoint defaults off, checks origin and payload before store",async()=>{
 let storeCalls=0;const makeStore=()=>{storeCalls++;return async()=>1;};
 assert.equal((await invoke(handler({env:{...env,PLAYER_AUTH_ENABLED:"false"},makeStore}),{op:"status"})).code,503);
 const h=handler({makeStore});
 assert.equal((await invoke(h,{op:"status"})).code,400);
 assert.equal((await invoke(h,{op:"status"},{origin:"https://evil.example"})).code,403);
 assert.equal((await invoke(h,{op:"status",playerId:99})).code,400);
 assert.equal((await invoke(h,{op:"finish",proof:"x".repeat(5000)})).code,413);
 assert.equal((await invoke(h,{op:"status"},{"content-type":"text/plain"})).code,415);
 assert.equal(storeCalls,0);
 assert.equal((await invoke(handler({makeStore:()=>async()=>0}),{op:"status",wallet:character.wallet,world:"v013"})).code,429);
});
test("session token stays in cookie; rotation and logout revoke server sessions",async()=>{
 calls.length=0;const h=handler();
 const result=await invoke(h,{op:"finish",nonce:"fixture",proof:{}},{cookie:PLAYER_COOKIE+"="+previous});
 assert.equal(result.code,200);assert.deepEqual(result.value,{character:{playerId:7,username:"FarmerSeven"}});assert.ok(!JSON.stringify(result.value).includes(id));assert.match(result.headers["Set-Cookie"],new RegExp(id));
 assert.deepEqual(calls,[["finish","fixture"],["revoke",previous]]);
 assert.deepEqual((await invoke(h,{op:"status",wallet:character.wallet,world:"v013"},{cookie:PLAYER_COOKIE+"="+id})).value,result.value);
 const logout=await invoke(h,{op:"logout"},{cookie:PLAYER_COOKIE+"="+id});assert.equal(logout.code,200);assert.match(logout.headers["Set-Cookie"],/Max-Age=0/);assert.deepEqual(calls.at(-1),["revoke",id]);
 const cmd=playerAuthRateCommand({environment:"preview",ip:"192.0.2.1",secret:env.PLAYER_AUTH_RATE_SECRET});assert.ok(!JSON.stringify(cmd).includes("192.0.2.1"));
});

test("status is scoped to the currently connected wallet and supported realm",async()=>{
 const h=handler(),headers={cookie:PLAYER_COOKIE+"="+id};
 assert.deepEqual((await invoke(h,{op:"status",wallet:character.wallet,world:"v013"},headers)).value,{character:{playerId:7,username:"FarmerSeven"}});
 assert.deepEqual((await invoke(h,{op:"status",wallet:"g1"+"q".repeat(38),world:"v013"},headers)).value,{character:null});
 assert.equal((await invoke(h,{op:"status",wallet:character.wallet,world:"v015"},headers)).code,400);
 assert.equal((await invoke(h,{op:"status"},headers)).code,400);
});

test("temporary verification failure is distinct from invalid proof",async()=>{
 const invokeFailure=code=>invoke(handler({auth:{...auth,finishPlayerAuth:async()=>{throw Object.assign(Error("internal detail"),{code});}}}),{op:"finish",nonce:"fixture",proof:{}});
 const transient=await invokeFailure("PROFILE_UNAVAILABLE");assert.equal(transient.code,503);assert.ok(!JSON.stringify(transient.value).includes("internal detail"));
 const invalid=await invokeFailure("PROOF_INVALID");assert.equal(invalid.code,400);assert.ok(!JSON.stringify(invalid.value).includes("internal detail"));
});
