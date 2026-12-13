import test from "node:test";
import assert from "node:assert/strict";
import {verifyPlayerIdentity,playerIdentityStatus} from "../../../app/chain/player-auth-client.mjs";
const walletAddress="g1"+"q".repeat(38),nonce="n".repeat(43),world="v013",purpose="growhaven/auth/SignIn";
const challenge={signer:walletAddress,nonce,world,purpose,data:"Sign in to Growhaven (v013). No transaction or wallet permission is granted. Nonce: "+nonce};
const response=value=>({ok:true,json:async()=>value});
test("malformed wallet challenge never invokes Adena",async()=>{
 let prompts=0;const wallet={SignArbitrary:async()=>{prompts++;}};
 for(const patch of [{data:"send funds"},{nonce:"bad"},{world:"v015"},{signer:"different"},{purpose:"other"}]){
  await assert.rejects(verifyPlayerIdentity(walletAddress,{wallet,fetcher:async()=>response({...challenge,...patch})}));
 }
 assert.equal(prompts,0);
});
test("valid challenge prompts once and status is wallet and realm scoped",async()=>{
 const requests=[],wallet={SignArbitrary:async args=>{assert.deepEqual(args,{signer:walletAddress,data:challenge.data,purpose});return {status:"success",code:0,data:{signed:{},signature:{}}};}};
 const fetcher=async(_url,opts)=>{const body=JSON.parse(opts.body);requests.push(body);return response(body.op==="begin"?challenge:{character:{playerId:7,username:"FarmerSeven"}});};
 assert.equal((await verifyPlayerIdentity(walletAddress,{wallet,fetcher})).playerId,7);
 assert.equal((await playerIdentityStatus(walletAddress,{world,fetcher})).playerId,7);
 assert.deepEqual(requests.at(-1),{op:"status",wallet:walletAddress,world});
});

test("unresolved Adena response times out without a finish request or a second prompt",async()=>{
 const ops=[],phases=[];let prompts=0,complete;
 const wallet={SignArbitrary:()=>{prompts++;return new Promise(resolve=>{complete=resolve;});}};
 const fetcher=async(_url,opts)=>{ops.push(JSON.parse(opts.body).op);return response(challenge);};
 await assert.rejects(verifyPlayerIdentity(walletAddress,{wallet,fetcher,timeoutMs:15,onPhase:p=>phases.push(p)}),{code:"SIGN_TIMEOUT"});
 complete({status:"success",code:0,data:{signed:{},signature:{}}});await new Promise(resolve=>setImmediate(resolve));
 assert.equal(prompts,1);assert.deepEqual(ops,["begin"]);assert.deepEqual(phases,["preparing","signing"]);
});
test("a returned signature advances to server confirmation exactly once",async()=>{
 const ops=[],phases=[];const wallet={SignArbitrary:async()=>({status:"success",code:0,data:{signed:{},signature:{}}})};
 const fetcher=async(_url,opts)=>{const op=JSON.parse(opts.body).op;ops.push(op);if(op==="finish")throw Error("connection lost");return response(challenge);};
 await assert.rejects(verifyPlayerIdentity(walletAddress,{wallet,fetcher,onPhase:p=>phases.push(p)}),{code:"CONFIRM_FAILED"});
 assert.deepEqual(ops,["begin","finish"]);assert.deepEqual(phases,["preparing","signing","confirming"]);
});

test("legacy Adena proof is rejected before sending it to the server",async()=>{
 const ops=[],wallet={SignArbitrary:async()=>({status:"success",code:0,data:{signed:{msgs:[{type:"sign/MsgSignData",value:{signer:walletAddress,data:btoa(challenge.data)}}]},signature:{}}})};
 await assert.rejects(verifyPlayerIdentity(walletAddress,{wallet,fetcher:async(_url,opts)=>{ops.push(JSON.parse(opts.body).op);return response(challenge);}}),{code:"WALLET_UPDATE_REQUIRED"});
 assert.deepEqual(ops,["begin"]);
});
