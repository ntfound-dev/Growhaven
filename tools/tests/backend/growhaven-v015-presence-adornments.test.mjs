import test from "node:test";
import assert from "node:assert/strict";
import {presenceAppearance,presenceAdornments,validPresenceAppearance} from "../../../app/player/presence-appearance.mjs";
import {presenceCommand,parsePresence} from "../../../server/village-presence.mjs";
test("V015 appearance can carry only bounded cosmetic silhouettes, never founder badge or ownership",()=>{
 const a=presenceAppearance(0,{}, {hair:"founderHair",accessory:"founderCape"});
 assert.deepEqual(a,[0,0,13,15,14,1,5]);
 assert.deepEqual(presenceAdornments(a),{hair:"founderHair",accessory:"founderCape"});
 const c=presenceCommand({world:"v015",op:"update",token:"a".repeat(64),x:0,z:0,appearance:a});
 assert.deepEqual(parsePresence(["ok","b".repeat(64),c.at(-1)]).visitors[0].appearance,a);
 assert.deepEqual(presenceAdornments(presenceAppearance(0,{}, {accessory:"founderBadge",owner:"wallet"})),{});
 assert.deepEqual(presenceAdornments([0,0,13,15,14]),{});
 for(const invalid of [[0,0,13,15,14,2,0],[0,0,13,15,14,0,6],[0,0,13,15,14,0]])assert.equal(validPresenceAppearance(invalid),false);
});
