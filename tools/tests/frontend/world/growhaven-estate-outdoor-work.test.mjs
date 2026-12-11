import test from "node:test";
import assert from "node:assert/strict";
import {estateLandscape,outdoorWorkPoints,outdoorWorkCommand,fixtureClear} from "../../../../app/world/estate-landscape.mjs";
import {professionScene} from "../../../../app/world/profession-estates.mjs";
test("outdoor activity requires an actually placed fixture and matching role",()=>{
 for(const [role,action] of [["Chef","GatherKitchenWater"],["Craftsman","GatherWood"]]){
  const layout=professionScene(true,true,role.toLowerCase()),points=outdoorWorkPoints(role,estateLandscape(role).filter(f=>fixtureClear(f,layout.roads,[])));
  assert.equal(points.length,1);assert.deepEqual(outdoorWorkCommand(points[0],role),{action,args:[]});assert.equal(outdoorWorkCommand(points[0],role==="Chef"?"Craftsman":"Chef"),null);
  assert.deepEqual(outdoorWorkPoints(role,[]),[]);
 }
});
