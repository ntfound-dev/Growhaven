import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=p=>readFileSync(new URL("../../../../app/"+p,import.meta.url),"utf8");
test("entry distinguishes wallet, network, profile and rendering; slow reads expose reload",()=>{
 const entry=source("pages/play-entry.mjs"),wallet=source("chain/world-wallet.mjs");
 assert.match(entry,/Connecting to Onyx/);
 assert.match(entry,/Loading your farm/);
 assert.match(entry,/setTimeout\(\(\)=>\{slow=true;showStage\(\);\},12000\)/);
 assert.match(entry,/clearTimeout\(watchdog\)/);
 assert.match(wallet,/onEntryStage\("network"\);await rpc.status/);
 assert.match(wallet,/onEntryStage\("profile"\);const p=await reader.profile/);
});
test("guide reuses the verified business profile rather than making an extra sequential RPC read",()=>{
 const reader=source("chain/world-reader.mjs");
 assert.match(reader,/const milestones=business\?\.progress\?\.tutorial/);
 assert.doesNotMatch(reader,/const tutorial=.*await.*query\("TutorialState"/);
});

// The render function owns the whole entry board; test actual control state transitions.
test("loading, approval and recovery never show duplicate primary actions",()=>{
 const sourceText=source("pages/play-entry.mjs");
 const code=sourceText.slice(sourceText.indexOf("function showEntry("),sourceText.indexOf("function showWalletError("));
 const nodes=Object.fromEntries(["entry-screen","entry-title","entry-message","entry-recovery","entry-wallet-note","entry-connect","entry-reload"].map(id=>[id,{dataset:{}}]));
 const show=new Function("el",code+"\nreturn showEntry;")(id=>nodes[id]);
 show("wallet","Connect your wallet","Open Adena",{button:"Connect wallet",walletNote:true});
 assert.equal(nodes["entry-recovery"].hidden,false);assert.equal(nodes["entry-connect"].disabled,false);assert.equal(nodes["entry-reload"].hidden,true);
 for(const state of ["approval","loading"]){show(state,"Connecting","Please wait",{reload:true});assert.equal(nodes["entry-recovery"].hidden,true);assert.equal(nodes["entry-wallet-note"].hidden,true);assert.equal(nodes["entry-connect"].disabled,true);assert.equal(nodes["entry-reload"].hidden,false);}
 show("wallet","Onyx unavailable","Retry",{button:"Retry network",reload:true});assert.equal(nodes["entry-recovery"].hidden,false);assert.equal(nodes["entry-reload"].hidden,true);assert.equal(nodes["entry-wallet-note"].hidden,true);assert.equal(nodes["entry-connect"].textContent,"Retry network");
 show("loading","Loading your farm","Preparing");assert.equal(nodes["entry-recovery"].hidden,true);assert.equal(nodes["entry-reload"].hidden,true);
});
