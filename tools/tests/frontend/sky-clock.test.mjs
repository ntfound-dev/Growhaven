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
