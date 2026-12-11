import test from "node:test";
import assert from "node:assert/strict";
import {sessionAdminRecovery} from "../../../../app/chain/gameplay-session.mjs";
test("late revocation receipt clears local grant, late grant receipt cannot reactivate discarded signer",()=>{
 assert.equal(sessionAdminRecovery("enable","confirmed"),"review");
 assert.equal(sessionAdminRecovery("enable","failed"),"clear");
 assert.equal(sessionAdminRecovery("end","confirmed"),"clear");
 assert.equal(sessionAdminRecovery("end","failed"),"review");
 assert.throws(()=>sessionAdminRecovery("end","pending"));
 assert.throws(()=>sessionAdminRecovery("work","confirmed"));
});
