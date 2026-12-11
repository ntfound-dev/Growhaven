import test from "node:test";import assert from "node:assert/strict";
import {localHour,skyClock,weatherAt,WEATHER_SLOT_MS} from "../../../app/world/sky-clock.mjs";
import {ridgeHeight} from "../../../app/world/sky-panorama.mjs";
test("local clock distinguishes sunrise, day, dusk and night",()=>{
 assert.equal(localHour(new Date(2026,0,1,6,30)),6.5);
 for(const [h,phase] of [[0,"night"],[5.5,"sunrise"],[12,"day"],[18,"sunset"],[22,"night"]])assert.equal(skyClock(h).phase,phase);
 assert.ok(skyClock(12).sunDirection[1]>0);assert.ok(skyClock(0).moonDirection[1]>0);assert.equal(skyClock(0).night,1);assert.equal(skyClock(12).night,0);
 assert.ok(skyClock(12).ambient>skyClock(0).ambient);assert.deepEqual(skyClock(24),skyClock(0));
});
test("generated rain has stable cross-area time slots and gradual transitions",()=>{
 const kinds=new Set();for(let slot=1;slot<=200;slot++){
  const t=slot*WEATHER_SLOT_MS+60000,a=weatherAt(t);kinds.add(a.kind);assert.deepEqual(a,weatherAt(t+1000));assert.ok(a.strength>=0&&a.strength<=1);
  assert.equal(weatherAt(slot*WEATHER_SLOT_MS).strength,0);assert.equal(weatherAt((slot+1)*WEATHER_SLOT_MS).strength,0);
 }
 assert.deepEqual([...kinds].sort(),["clear","heavyRain","rain"]);
});
test("continuous ridge bands preserve a coastal opening and distinct heights",()=>{
 for(let layer=0;layer<3;layer++){assert.equal(ridgeHeight(0,layer),0);assert.ok(ridgeHeight(Math.PI,layer)>0);assert.ok(Math.abs(ridgeHeight(.9,layer)-ridgeHeight(.9+2*Math.PI,layer))<1e-8);}
 assert.notEqual(ridgeHeight(Math.PI,0),ridgeHeight(Math.PI,2));
});

import {nightLampStrength,roadsideLampSites,markNightEmitter} from "../../../app/world/night-lighting.mjs";
test("night lamps fade on at dusk and off after dawn",()=>{
 assert.equal(nightLampStrength(12),0);assert.equal(nightLampStrength(0),1);assert.equal(nightLampStrength(22),1);assert.ok(nightLampStrength(18)>0&&nightLampStrength(18)<1);assert.ok(nightLampStrength(6)>0&&nightLampStrength(6)<1);assert.equal(nightLampStrength(7),0);
});
test("road lanterns stay outside pavement, spaced and clear of reserved sites",()=>{
 const road={id:"main",x:0,z:0,w:30,d:2.6},clear=(x,z,r)=>Math.abs(x)>2+r;
 const sites=roadsideLampSites([road],clear);assert.ok(sites.length>=3);
 for(const p of sites){assert.ok(Math.abs(p.z)>road.d/2+.52);assert.ok(clear(p.x,p.z,.52));}
 for(let i=0;i<sites.length;i++)for(let j=i+1;j<sites.length;j++)assert.ok(Math.hypot(sites[i].x-sites[j].x,sites[i].z-sites[j].z)>=7*.76);
});
test("light emitter never mutates a shared material",()=>{const material={emissiveIntensity:0,clone:()=>({emissive:{setHex(){}},emissiveIntensity:0})},mesh={material,userData:{}};markNightEmitter(mesh,"street");assert.notEqual(mesh.material,material);assert.equal(mesh.userData.nightEmitter,"street");});
