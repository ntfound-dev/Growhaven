import test from "node:test";
import assert from "node:assert/strict";
import {HOME_SEAT,SEAT_RIG,seatPose,advanceSeat} from "../../../../app/player/home-pose.mjs";
test("seated hips meet seat; horizontal thigh and vertical shin",()=>{const p=seatPose(1);assert.ok(Math.abs(SEAT_RIG.hip+p.bodyY-HOME_SEAT.top)<1e-9);assert.equal(p.hipX,-Math.PI/2);assert.equal(p.hipX+p.kneeX,0);assert.equal(seatPose(0).kneeX,0);});
test("seat remains occupied while request is outstanding and releases after visible hold",()=>{let p={entering:0,leaving:0,hold:4,settled:false};for(let i=0;i<30;i++)Object.assign(p,advanceSeat(p,.05));assert.equal(p.amount,1);assert.equal(p.hold,4);p.settled=true;for(let i=0;i<100;i++)Object.assign(p,advanceSeat(p,.05));assert.equal(p.done,true);assert.equal(p.amount,0);});
