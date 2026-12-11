import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {deploymentPath,inspectNetwork,inspectWallet} from "../../../../app/chain/readiness.mjs";
import {createAdena} from "../../../../app/chain/adena.mjs";
const address="g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5";
test("deployment namespace derives only from the public wallet address",()=>{
 assert.equal(deploymentPath(address),"gno.land/r/"+address+"/valley");
 for(const s of ["", "gno.land/r/growhaven/valley",address+"/bad"])assert.throws(()=>deploymentPath(s));
});
test("network readiness rejects wrong network and invalid height",async()=>{
 assert.deepEqual(await inspectNetwork({status:async()=>({chainId:"onyx-1",height:10})}),{chainId:"onyx-1",height:10});
 for(const status of [{chainId:"gnoland-1",height:10},{chainId:"onyx-1",height:0}])await assert.rejects(inspectNetwork({status:async()=>status}));
});
test("wallet readiness is read-only and rejects changed accounts",async()=>{
 let writes=0;
 const wallet=createAdena({AddEstablish:async()=>({status:"success",code:0}),GetAccount:async()=>({status:"success",code:0,data:{address,chainId:"onyx-1",coins:"1000ugnot"}}),DoContract:async()=>{writes++;throw Error("must not sign")}});
 const result=await inspectWallet(wallet);
 assert.equal(result.realm,deploymentPath(address));
 assert.equal(result.coins,"1000ugnot");assert.equal(writes,0);
 await assert.rejects(inspectWallet({connect:async()=>address,accountInfo:async()=>({address:"changed",chainId:"onyx-1"})}),/changed/);
});
test("network diagnostic is separate from local gameplay and contains no write controls",()=>{
 const html=readFileSync(new URL("../../fixtures/retired-frontend/network.html",import.meta.url),"utf8");
 assert.match(html,/Connect Adena/);assert.match(html,/Live realm/);assert.match(html,/On-chain farm/);
 const code=readFileSync(new URL("../../fixtures/retired-frontend/pages/network.mjs",import.meta.url),"utf8");
 assert.doesNotMatch(code,/localStorage|\.submit\(|DoContract/);
});
