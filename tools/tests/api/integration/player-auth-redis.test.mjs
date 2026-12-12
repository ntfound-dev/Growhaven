// Real API handler, real Redis and secp256k1 proof; only the chain profile is a fixture.
import test from "node:test";
import assert from "node:assert/strict";
import {createHash,randomBytes} from "node:crypto";
import {openLocalRedis} from "../../fixtures/local-redis-client.mjs";
import {walletFixture} from "../../fixtures/player-wallet.mjs";
import {createPlayerAuthHandler} from "../../../../api/player-auth.mjs";
import {beginPlayerAuth,finishPlayerAuth,readPlayerSession,revokePlayerSession} from "../../../../server/player-auth.mjs";
import {playerRealm} from "../../../../server/player-realms.mjs";
import {PLAYER_COOKIE,playerCookieId} from "../../../../server/player-session-cookie.mjs";
test("real Redis HTTP auth lifecycle rejects replay and wrong account and revokes rotated sessions",async()=>{
 const redis=await openLocalRedis(),keys=new Set(),origin="https://auth-fixture.example",host=new URL(origin).host,environment="preview";
 const store=async command=>{if(command[0]==="SET")keys.add(command[1]);if(command[0]==="EVAL"){for(const k of command.slice(3,3+Number(command[2])))keys.add(k);}return redis.command(command);};
 const a=walletFixture(),b=walletFixture(),secret=randomBytes(32).toString("hex");
 const env={PLAYER_AUTH_ENABLED:"true",PLAYER_AUTH_ORIGIN:origin,PLAYER_AUTH_RATE_SECRET:secret,VERCEL_ENV:environment};
 const auth={beginPlayerAuth,finishPlayerAuth:args=>finishPlayerAuth({...args,readCharacter:async(wallet,realm)=>{assert.equal(wallet,a.wallet);assert.equal(realm,playerRealm("v013"));return {wallet,realm,playerId:7,username:"FarmerSeven"};}}),readPlayerSession,revokePlayerSession};
 const handler=createPlayerAuthHandler({env,auth,makeStore:()=>store,getSource:()=>"192.0.2.79"});
 async function call(body,cookie,requestOrigin=origin){
  let status,value;const headers={};await handler({method:"POST",headers:{host,origin:requestOrigin,"content-type":"application/json",...(cookie?{cookie}:{})},body},{setHeader(k,v){headers[k]=v;},status(n){status=n;return this;},json(v){value=v;return v;}});
  return {status,value,headers};
 }
 const statusBody={op:"status",world:"v013",wallet:a.wallet};
 const character={playerId:7,username:"FarmerSeven"};
 const begin=async()=>{const r=await call({op:"begin",wallet:a.wallet,world:"v013"});assert.equal(r.status,200);return r.value;};
 const finish=c=>({op:"finish",nonce:c.nonce,proof:a.proof({wallet:a.wallet,origin,data:c.data})});
 try{
  assert.deepEqual((await call(statusBody)).value,{character:null});
  const c=await begin(),body=finish(c);
  assert.equal((await call({...body,proof:b.proof({wallet:b.wallet,origin,data:c.data})})).status,400);
  assert.equal((await call(body,null,"https://wrong.example")).status,403);
  const outcomes=await Promise.all([call(body),call(body)]);
  assert.deepEqual(outcomes.map(r=>r.status).sort(),[200,400]);
  const login=outcomes.find(r=>r.status===200);assert.deepEqual(login.value,{character});
  const cookie=login.headers["Set-Cookie"].split(";")[0],id=playerCookieId(cookie);
  assert.ok(id);assert.match(login.headers["Set-Cookie"],/HttpOnly; Secure; SameSite=Lax/);
  assert.ok(!JSON.stringify(login.value).includes(id));
  const key="growhaven:player-auth:"+environment+":session:"+createHash("sha256").update(id).digest("hex");
  const ttl=await store(["TTL",key]);assert.ok(ttl>0&&ttl<=3600);
  assert.deepEqual((await call(statusBody,cookie)).value,{character});
  assert.deepEqual((await call({...statusBody,wallet:b.wallet},cookie)).value,{character:null});
  assert.equal((await call({...statusBody,world:"v015"},cookie)).status,400);
  assert.equal((await call(body,cookie)).status,400);
  const next=await call(finish(await begin()),cookie);assert.equal(next.status,200);
  const fresh=next.headers["Set-Cookie"].split(";")[0];assert.notEqual(fresh,cookie);
  assert.deepEqual((await call(statusBody,cookie)).value,{character:null});
  assert.deepEqual((await call(statusBody,fresh)).value,{character});
  const ended=await call({op:"logout"},fresh);assert.equal(ended.status,200);assert.match(ended.headers["Set-Cookie"],/Max-Age=0/);
  assert.deepEqual((await call(statusBody,fresh)).value,{character:null});
 }finally{try{if(keys.size)await redis.command(["DEL",...keys]);}finally{redis.close();}}
});
