import test from "node:test";
import assert from "node:assert/strict";
import {createSocialAccountsHandler} from "../../../api/social-accounts.mjs";
import {createSocialCallbackHandler} from "../../../api/social-callback.mjs";
import {SOCIAL_REALM} from "../../../server/social-identity.mjs";
const wallet="g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v",id="a".repeat(43),origin="https://growhaven.example";
const env={PLAYER_AUTH_ENABLED:"true",SOCIAL_LINK_ENABLED:"true",PLAYER_AUTH_ORIGIN:origin,PLAYER_AUTH_RATE_SECRET:"test-auth-secret-12345678901234567890",SOCIAL_IDENTITY_SECRET:"test-social-secret-123456789012345678",SOCIAL_DISCORD_CLIENT_ID:"fixture-client",SOCIAL_DISCORD_CLIENT_SECRET:"fixture-secret",VERCEL_ENV:"preview"};
const session={id,character:{realm:SOCIAL_REALM,wallet,playerId:7,username:"FarmerSeven"}};
function fixture(){
 const map=new Map();
 const store=async c=>{
  if(c[0]==="SET"){map.set(c[1],c[2]);return "OK";}
  if(c[0]==="EVAL"&&c[2]===1&&c[1].includes("value.session")){const raw=map.get(c[3]);if(!raw)return null;const v=JSON.parse(raw);if(v.session!==c[4]||v.provider!==c[5])return null;map.delete(c[3]);return raw;}
  if(c[0]==="EVAL"&&c[2]===1){const s=map.get(c[3]);if(!s)return "unlinked";if(map.get(c[4]+s)!==c[5])return "index-inconsistent";if(c[6]==="unlink"){map.delete(c[3]);map.delete(c[4]+s);return "unlinked";}return "linked";}
  if(c[0]==="EVAL"&&c[2]===2){if(map.has(c[3])||map.has(c[4]))return "subject-in-use";map.set(c[3],c[5]);map.set(c[4],c[6]);return "linked";}
  throw Error("Unexpected command");
 };
 return {map,deps:{sessionStore:()=>async()=>1,identityStore:()=>store,getSource:()=>"192.0.2.1",readSession:async args=>args.id===id?session:null}};
}
async function invoke(handler,{body,url="/api/social-accounts",method="POST",headers={}}={}){
 let status,value;const out={};await handler({method,url,body,headers:{host:"growhaven.example",origin,"content-type":"application/json",cookie:"__Host-growhaven-player="+id,...headers}},{setHeader(k,v){out[k]=v;},status(n){status=n;return this;},json(v){value=v;return v;},end(){}});
 return {status,value,headers:out};
}
test("social HTTP flow: correct wallet, one-time callback, status and unlink",async()=>{
 const {deps,map}=fixture(),accounts=createSocialAccountsHandler({env,deps});
 const call=(op,extra={})=>invoke(accounts,{body:{op,wallet,...extra}});
 assert.equal((await call("status")).status,200);
 assert.equal((await call("link",{provider:"discord",wallet:"wrong"})).status,403);
 assert.equal((await call("link",{provider:"google"})).status,503);
 const started=await call("link",{provider:"discord"});assert.equal(started.status,200);
 const url=new URL(started.value.url),state=url.searchParams.get("state");let verified=0;
 const cb=createSocialCallbackHandler({env,deps,verifyProvider:async data=>{verified++;assert.equal(data.provider,"discord");return {provider:"discord",subject:"12345"};}});
 const request={method:"GET",url:"/api/social-callback?provider=discord&state="+state+"&code=test-code"};
 const result=await invoke(cb,request);assert.equal(result.status,303);assert.match(result.headers.Location,/social=linked/);
 assert.match((await invoke(cb,request)).headers.Location,/social=failed/);assert.equal(verified,1);
 assert.equal((await call("status")).value.providers.find(p=>p.provider==="discord").linked,true);
 assert.equal((await call("unlink",{provider:"discord"})).value.linked,false);assert.equal(map.size,0);
});
test("social HTTP fails closed with disabled config, wrong origin or forged callback",async()=>{
 const {deps}=fixture(),h=createSocialAccountsHandler({env,deps});
 assert.equal((await invoke(h,{body:{op:"status",wallet},headers:{origin:"https://evil.example"}})).status,403);
 assert.equal((await invoke(h,{body:{op:"status",wallet,playerId:99}})).status,400);
 const disabled=await invoke(createSocialAccountsHandler({env:{...env,SOCIAL_LINK_ENABLED:"false"},deps}),{body:{op:"status",wallet}});assert.equal(disabled.status,503);assert.equal(disabled.value.error,"Account linking is not open yet");
 const cb=createSocialCallbackHandler({env,deps,verifyProvider:async()=>{throw Error("must not verify");}});
 assert.match((await invoke(cb,{method:"GET",url:"/api/social-callback?provider=discord&provider=x&state="+id+"&code=x"})).headers.Location,/social=failed/);
});
