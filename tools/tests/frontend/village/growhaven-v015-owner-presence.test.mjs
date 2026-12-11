import test from "node:test";
import assert from "node:assert/strict";
import {estatePresenceOwner} from "../../../../app/world/owner-estate-presence.mjs";
import {WORLD_V015_REALM} from "../../../../app/chain/onboarding-v015.mjs";
test("owner estate presence uses only the candidate wallet scope",()=>{
 const scope={realm:WORLD_V015_REALM,chainId:"onyx-1",account:"g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v"};
 assert.equal(estatePresenceOwner(scope),scope.account);
 for(const bad of [null,{...scope,realm:"legacy"},{...scope,chainId:"wrong"},{...scope,account:"invalid"}])assert.equal(estatePresenceOwner(bad),null);
});
