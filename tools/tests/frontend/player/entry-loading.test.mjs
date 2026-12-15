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
