// Small live auth smoke: one disposable identity, no actual Adena approval,
// blockchain transaction, valid session, real player data or credential.
import assert from "node:assert/strict";
import {walletFixture} from "../../fixtures/player-wallet.mjs";
const origin="https://growhaven-pi.vercel.app",a=walletFixture(),b=walletFixture(),world="v013";
let stage="initial status";
async function post(body,expected,requestOrigin=origin){
 const response=await fetch(origin+"/api/player-auth",{method:"POST",redirect:"error",headers:{origin:requestOrigin,"content-type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)});
 let value;try{value=await response.json();}catch{throw Error("Non-JSON HTTP "+response.status);}
 if(response.status!==expected)throw Error("Expected HTTP "+expected+", received "+response.status);
 assert.equal(response.headers.has("set-cookie"),false,"Unexpected session cookie");
 assert.match(response.headers.get("cache-control")??"",/no-store/);
 console.log("PASS "+stage+" (HTTP "+response.status+")");
 return value;
}
try{
 const scope={op:"status",wallet:a.wallet,world};
 assert.deepEqual(await post(scope,200),{character:null});
 stage="cross-origin denial";await post(scope,403,"https://invalid.example");
 stage="unsupported realm denial";await post({...scope,world:"v015"},400);
 stage="challenge creation";const c=await post({op:"begin",wallet:a.wallet,world},200);
 assert.equal(c.signer,a.wallet);assert.equal(c.world,world);assert.equal(c.purpose,"growhaven/auth/SignIn");
 assert.match(c.nonce,/^[A-Za-z0-9_-]{43}$/);
 assert.equal(c.data,"Sign in to Growhaven (v013). No transaction or wallet permission is granted. Nonce: "+c.nonce);
 stage="wrong signer denial";await post({op:"finish",nonce:c.nonce,proof:b.proof({wallet:b.wallet,origin,data:c.data})},400);
 stage="no unauthorized session";assert.deepEqual(await post(scope,200),{character:null});
 console.log("PASS live player-auth challenge, origin and realm validation; no session or blockchain write. Unused nonce expires automatically.");
}catch(error){console.error("FAIL production player auth ("+stage+"): "+String(error.message).split("\n")[0]);process.exitCode=1;}
