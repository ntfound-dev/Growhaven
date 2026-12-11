import test from "node:test";
import assert from "node:assert/strict";
import {readOwnVisitPermissionV015} from "../../../../app/chain/estate-visit-v015.mjs";
import {WORLD_V015_REALM} from "../../../../app/chain/onboarding-v015.mjs";
const scope={realm:WORLD_V015_REALM,chainId:"onyx-1",account:"g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v"};
test("visit permission reads only the connected V015 owner and rejects unknown results",async()=>{
 for(const value of ["(true bool)","(false bool)","unavailable"]){
  let calls=0;
  const rpc={status:async()=>({chainId:"onyx-1",height:10}),queryRealm:async(realm,method,owner)=>{calls++;assert.deepEqual([realm,method,owner],[WORLD_V015_REALM,"CanVisit",scope.account]);return value;}};
  if(value==="unavailable")await assert.rejects(readOwnVisitPermissionV015(scope,rpc),/Invalid visit permission/);
  else assert.equal(await readOwnVisitPermissionV015(scope,rpc),value==="(true bool)");
  await assert.rejects(readOwnVisitPermissionV015({...scope,realm:"legacy"},rpc));
  assert.equal(calls,1);
 }
});
