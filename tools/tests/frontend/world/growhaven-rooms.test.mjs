import test from "node:test";
import assert from "node:assert/strict";
import {rect,blocked,moveWithCollision,insideRoom,doorCanClose,doorStep,doorPassable,cameraHit} from "../../../../app/world/rooms.mjs";
const h={x:0,z:0,w:6.2,d:5.6,front:2.8,doorW:1.65};
const walls=[rect(0,-2.8,6.2,.22),rect(-3.1,0,.22,5.6),rect(3.1,0,.22,5.6),rect(-1.9625,2.8,2.275,.22),rect(1.9625,2.8,2.275,.22)];
test("closed door blocks entrance and exit, including large movement steps",()=>{const all=[...walls,rect(0,2.8,1.65,.22)];const inTry=moveWithCollision(0,4,0,-3,all);assert.ok(inTry.z>3.1);assert.equal(insideRoom(h,inTry.x,inTry.z),false);const outTry=moveWithCollision(0,1,0,3,all);assert.ok(outTry.z<2.5);assert.equal(insideRoom(h,outTry.x,outTry.z),true)});
test("fully open door permits walking through in both directions",()=>{const all=[...walls,rect(-.825,1.975,.18,1.65)];const entered=moveWithCollision(0,4,0,-3,all);assert.ok(insideRoom(h,entered.x,entered.z));const exited=moveWithCollision(entered.x,entered.z,0,3,all);assert.ok(!insideRoom(h,exited.x,exited.z));assert.ok(exited.z>3.5)});
test("side walls and furniture block clipping while free axis slides",()=>{const all=[...walls,rect(1.8,0,1,1)];assert.equal(blocked(1.8,0,all),true);const p=moveWithCollision(2,1,2,1,all);assert.ok(p.x<2.7);assert.ok(p.z>1.8)});
test("door must finish opening and cannot close on player in swept area",()=>{assert.equal(doorPassable(doorStep(0,true,.2)),false);assert.equal(doorPassable(doorStep(.5,true,.2)),true);assert.equal(doorPassable(doorStep(1,false,.1)),false);assert.equal(doorCanClose(h,0,2.8),false);assert.equal(doorCanClose(h,0,1.8),false);assert.equal(doorCanClose(h,0,4),true);assert.equal(doorCanClose(h,0,-1),true)});
test("camera cutaway activates only for obstructed low segment",()=>{assert.equal(cameraHit(h,0,4,0,-6,6),true);assert.equal(cameraHit(h,5,5,9,9,6),false)});

test("shared collision supports different estate extents without changing farm bounds",()=>{assert.equal(moveWithCollision(0,24,0,10,[]).z,25);assert.equal(moveWithCollision(0,24,0,10,[],.44,{x:19,z:31}).z,31);assert.equal(moveWithCollision(18,0,10,0,[],.44,{x:19,z:31}).x,19);});
