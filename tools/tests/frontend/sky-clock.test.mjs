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

import {nightLampStrength,roadsideLampSites,markNightEmitter,lampStrength} from "../../../app/world/night-lighting.mjs";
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

import {LANDSCAPES,landscapeProfile,landscapeTreeVariant} from "../../../app/world/landscape-profile.mjs";
test("each profession has its own panorama without changing the shared clock",()=>{
 assert.equal(landscapeProfile("starter"),LANDSCAPES.farmer);assert.equal(landscapeProfile("Rancher"),LANDSCAPES.rancher);assert.equal(landscapeProfile("Chef"),LANDSCAPES.chef);assert.equal(landscapeProfile("Craftsman"),LANDSCAPES.craftsman);
 const roles=Object.values(LANDSCAPES);assert.equal(new Set(roles.map(p=>JSON.stringify(p.palette))).size,5);assert.equal(new Set(roles.map(p=>ridgeHeight(Math.PI,1,p))).size,5);
 assert.ok(LANDSCAPES.craftsman.heights[2]>LANDSCAPES.rancher.heights[2]);assert.equal(LANDSCAPES.chef.water.kind,"sea");assert.equal(LANDSCAPES.rancher.water.kind,"lake");assert.equal(LANDSCAPES.farmer.water,null);assert.equal(LANDSCAPES.craftsman.water,null);
 for(const p of roles){assert.ok(landscapeTreeVariant(p,-1)>=0&&landscapeTreeVariant(p,-1)<=3);if(p.water)assert.equal(ridgeHeight(p.water.angle,1,p),0);}
});

test("portal lamps never turn off and moonlight keeps the world readable",()=>{for(const hour of [0,6,12,18,23])assert.equal(lampStrength("portal",hour),1);assert.equal(lampStrength("plot",12),0);assert.equal(lampStrength("plot",23),1);assert.ok(skyClock(0).ambient>=1);assert.ok(skyClock(0).moonDirection[1]>.25);assert.ok(skyClock(0).moonDirection[1]<.5);});

import {clampCameraPitch,orbitHeight,skyLookLift} from "../../../app/ui/camera-gestures.mjs";
test("moon faces the default northern panorama at midnight and the outdoor camera can look up",()=>{
 const moon=skyClock(0).moonDirection;assert.ok(moon[2]<-.9);assert.ok(Math.abs(moon[0])<.01);
 for(const h of [19,20,22,0,2,4,5]){const d=skyClock(h).moonDirection;assert.ok(d[2]<0);assert.ok(Math.abs(Math.hypot(...d)-1)<1e-9);}
 assert.equal(clampCameraPitch(-1),-.42);
 for(const [distance,height,baseAim,offset,fov] of [[8.8,6.2,1,1,54],[9.8,7.6,1,1,65],[15,15,0,2.4,49],[12,12.5,0,2.4,49]]){
  const low=orbitHeight(distance,height,-1);assert.ok(Math.atan2(low.height,low.distance)>=.24-1e-9);
  const lift=skyLookLift(low.distance,-1),aim=Math.atan2(baseAim+lift-low.height,low.distance+offset);
  assert.ok(aim+fov*Math.PI/360>Math.asin(moon[1]));
  assert.equal(skyLookLift(low.distance,0),0);assert.equal(skyLookLift(low.distance,.4),0);assert.equal(skyLookLift(low.distance,-1,true),0);
 }
 const inside=orbitHeight(6,6.8,-1,true);assert.ok(Math.atan2(inside.height,inside.distance)>.24);
});
