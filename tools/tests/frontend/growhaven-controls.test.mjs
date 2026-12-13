import test from "node:test";
import assert from "node:assert/strict";
import {createRenderBudget,stick,approach,angleDelta,worldInput} from "../../../app/ui/controls.mjs";
test("analog dead zone, proportional response and circular cap",()=>{assert.deepEqual(stick(2,0,40),{x:0,y:0});assert.equal(stick(20,0,40).x,(.5-.12)/.88);const v=stick(100,100,40);assert.ok(Math.abs(Math.hypot(v.x,v.y)-1)<1e-9)});
test("camera relative input and no diagonal overspeed",()=>{assert.deepEqual(worldInput(0,-1,0),{x:0,z:-1});const v=worldInput(0,-1,Math.PI/2);assert.ok(Math.abs(v.x+1)<1e-9);assert.ok(Math.abs(Math.hypot(...Object.values(worldInput(1,1,0)))-1)<1e-9)});
test("frame independent easing and shortest facing rotation",()=>{assert.ok(Math.abs(approach(approach(0,1,12,.05),1,12,.05)-approach(0,1,12,.1))<1e-9);assert.ok(Math.abs(angleDelta(3.1,-3.1))<.1)});

test("Auto quality handles sustained slow frames, recovers and respects manual settings",()=>{
 let ratio,limited;
 const renderer={domElement:{dataset:{}},setPixelRatio:r=>{ratio=r;}};
 const budget=createRenderBudget(renderer);
 budget.bindQuality((mode,active=false)=>{limited=active;});
 let t=100;
 const tick=ms=>budget.frame(t+=ms);
 tick(16);tick(500);tick(16);
 assert.equal(limited,false);
 for(let i=0;i<5;i++)tick(300);
 assert.equal(limited,true);assert.equal(ratio,.8);
 for(let i=0;i<180;i++)tick(16);
 assert.equal(limited,false);
 budget.setQuality("high");
 for(let i=0;i<10;i++)tick(400);
 assert.equal(limited,false);assert.equal(ratio,1);
});
