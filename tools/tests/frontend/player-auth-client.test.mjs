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
