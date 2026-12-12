import test from "node:test";
import assert from "node:assert/strict";
import {presenceRedisConfig,createPresenceStore} from "../../../server/village-presence.mjs";
const marketplace={KV_REST_API_URL:"https://example.invalid",KV_REST_API_TOKEN:"market-token",KV_REST_API_READ_ONLY_TOKEN:"readonly"};
test("Marketplace and standalone Redis credentials remain paired",()=>{
 assert.deepEqual(presenceRedisConfig(marketplace),{url:marketplace.KV_REST_API_URL,token:marketplace.KV_REST_API_TOKEN});
 assert.deepEqual(presenceRedisConfig({...marketplace,UPSTASH_REDIS_REST_URL:"https://standalone.invalid",UPSTASH_REDIS_REST_TOKEN:"standalone"}),{url:"https://standalone.invalid",token:"standalone"});
 assert.equal(presenceRedisConfig({KV_REST_API_READ_ONLY_TOKEN:"readonly"}),null);
 assert.throws(()=>presenceRedisConfig({...marketplace,UPSTASH_REDIS_REST_URL:"https://standalone.invalid"}),/Incomplete/);
 assert.throws(()=>presenceRedisConfig({KV_REST_API_URL:marketplace.KV_REST_API_URL,KV_REST_API_READ_ONLY_TOKEN:"readonly"}),/Incomplete/);
});
test("Marketplace store uses write token only on the server",async()=>{
 const store=createPresenceStore(marketplace,async(url,options)=>{
  assert.equal(url,"https://example.invalid");assert.equal(options.headers.Authorization,"Bearer market-token");assert.deepEqual(JSON.parse(options.body),["PING"]);
  return {ok:true,json:async()=>({result:"PONG"})};
 });
 assert.equal(await store(["PING"]),"PONG");assert.equal(createPresenceStore({}),null);
});

test("Redis REST error classification never leaks upstream error text",async()=>{
 const store=createPresenceStore(marketplace,async()=>({ok:false,status:400,json:async()=>({error:"ERR Lua cjson private sample"})}));
 await assert.rejects(store(["EVAL","fixture",0]),e=>e.message==="Presence store unavailable"&&e.redisCode==="lua-json"&&!JSON.stringify(e).includes("private sample"));
});
