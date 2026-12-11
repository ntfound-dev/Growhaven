import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync,readdirSync} from "node:fs";
// Exact deployed commit 838a0faf11c501a499c09c9579aab663830e4df0.
// Only change this gate with a reviewed state-preserving release procedure.
const dir=new URL("../../../contracts/gno/legacy/realm-v3/",import.meta.url);
const deployed=Object.freeze({
  "assets.gno": "aec6f6a6aeae51462e43841edba1a1576a4b46b6",
  "farm.gno": "2f343d81f40f0847b4229dbb0a46adc514700b72",
  "leaderboard.gno": "13d36b29bdc721bdd866cda5ee35513bb0af53e9",
  "market.gno": "48ef0dbac8c5b1626ea06b25f8fddcf46df5bd15",
  "needs.gno": "704f8dfd227c498fbcffd325c2d42bfce61b7a8a",
  "profession.gno": "25379b28184995a04f404bdc04424741cfddb136",
  "valley.gno": "6f9205ee237b19c27dc3faeeadaaf3b424d4a8a5",
  "gnomod.toml": "0c3227221bf639bd3e03b21ebf20f430a5af4371"
});
test("World production source stays identical to deployed baseline",()=>{
 const names=readdirSync(dir).filter(n=>n==="gnomod.toml"||(n.endsWith(".gno")&&!n.endsWith("_test.gno"))).sort();
 assert.deepEqual(names,Object.keys(deployed).sort());
 for(const name of names){
  const bytes=readFileSync(new URL(name,dir));
  const blob=createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
  assert.equal(blob,deployed[name],name+" differs from the deployed baseline; do not silently change World");
 }
});
