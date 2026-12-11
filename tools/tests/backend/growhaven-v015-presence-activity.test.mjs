import test from "node:test";
import assert from "node:assert/strict";
import {presenceAppearance,validPresenceAppearance,presenceActivity,presencePose,visualActivity,presenceAdornments} from "../../../app/player/presence-appearance.mjs";
import {presenceCommand,parsePresence} from "../../../server/village-presence.mjs";
test("anonymous activity codes are bounded and preserve prior cosmetic wire formats",()=>{
 const a=presenceAppearance(0,{}, {hair:"founderHair"},visualActivity("milk"));
 assert.equal(a.length,8);assert.equal(presenceActivity(a),"milk");assert.deepEqual(presenceAdornments(a),{hair:"founderHair"});
 const c=presenceCommand({world:"v015",op:"update",token:"a".repeat(64),x:0,z:0,appearance:a});
 assert.equal(presenceActivity(parsePresence(["ok","b".repeat(64),c.at(-1)]).visitors[0].appearance),"milk");
 assert.equal(presenceActivity(a.slice(0,7)),"idle");assert.equal(validPresenceAppearance([...a.slice(0,7),999]),false);
 assert.equal(visualActivity("TransferNFT"),"idle");assert.equal(visualActivity("forge"),"craft");
 assert.ok(presencePose("milk",100,false).tilt>0);assert.equal(presencePose("milk",100,true).tilt,0);
});
