import test from "node:test";
import assert from "node:assert/strict";
import {validateV015SceneProfile} from "../../../../app/chain/world-reader.mjs";

test("V015 scene profile uses confirmed permanent profession for every role",()=>{
 for(const role of ["Farmer","Rancher","Chef","Craftsman"]){
  const profession={state:"CLAIMED",role,claimed:true};
  const profile={snapshot:{claimed:true},inventory:{claimed:true,role},business:{primary:role,secondary:""},starter:{state:"CLAIMED",role},propertyId:1,character:{}};
  assert.equal(validateV015SceneProfile(profile,profession).profession,profession);
  assert.throws(()=>validateV015SceneProfile({...profile,inventory:{claimed:true,role:"Other"}},profession),/mismatch/);
  assert.throws(()=>validateV015SceneProfile({...profile,business:{primary:role,secondary:"Chef"}},profession),/mismatch/);
  assert.throws(()=>validateV015SceneProfile({...profile,propertyId:0},profession),/mismatch/);
  assert.throws(()=>validateV015SceneProfile(profile,{state:"SELECTED",role,claimed:false}),/starter state/);
 }
});
test("unclaimed candidate remains unclaimed",()=>{
 const p={snapshot:{claimed:false},inventory:{claimed:false}};
 const profession={state:"SELECTED",role:"Farmer",claimed:false};
 assert.deepEqual(validateV015SceneProfile(p,profession),{...p,profession});
});
