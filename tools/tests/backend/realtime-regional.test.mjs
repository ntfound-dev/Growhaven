import test from "node:test";
import assert from "node:assert/strict";
import {localRegion,regionalPresenceNamespace,regionalEventNamespace} from "../../../server/realtime/regional-scope.mjs";
import {issueRoomTicket,verifyRoomTicket} from "../../../server/village-room.mjs";
test("trusted local regions isolate namespace and room ticket; production cannot use the local partition",()=>{
 const base="growhaven:presence:preview:v013",a=regionalPresenceNamespace(base,"apac"),b=regionalPresenceNamespace(base,"europe");
 assert.notEqual(a,b);assert.equal(regionalPresenceNamespace(base,null),base);
 assert.notEqual(regionalEventNamespace("apac"),regionalEventNamespace("europe"));
 assert.throws(()=>localRegion("client-chosen"));assert.throws(()=>regionalPresenceNamespace("growhaven:presence:production:v013","apac"));
 const args={secret:"test-room-secret-123456789012345",token:"a".repeat(64),count:64,room:1};
 const ticket=issueRoomTicket({...args,namespace:a});assert.equal(verifyRoomTicket(ticket,{...args,namespace:a}),1);assert.throws(()=>verifyRoomTicket(ticket,{...args,namespace:b}));
});
