// Measured decorative zones, independent of Three.js.
import {overlapsPavement} from "./assets/environment.mjs";
import {blocked} from "./rooms.mjs";
const fixture=(kind,x,z,r,args=[])=>({kind,x,z,r,args});
export function estateLandscape(role){
 if(role==="Chef")return [
  ...[-19,-14].flatMap(x=>[11,14,17].map(z=>fixture("flowers",x,z,1.55,[0,2.6]))),
  fixture("bench",-18,7,1.1),fixture("lamp",-20,8,.35),
  fixture("bench",6,15,1.1),fixture("lamp",5,18,.35),
  fixture("flowers",18,-5,1.35,[0,2.2]),fixture("flowers",18,-2,1.35,[0,2.2]),
  fixture("bench",8,-4.5,1.1),fixture("lamp",4.2,-2.5,.35),
  fixture("flowers",-16,-18,1.45,[0,2.4]),fixture("flowers",-8,-19,1.45,[0,2.4])
 ];
 if(role==="Craftsman")return [
  ...[-20,-16].flatMap(x=>[10,13].flatMap(z=>[fixture("crate",x,z,.72,[1.2]),fixture("barrel",x+1.45,z,.5)])),
  fixture("timber",-18,18,1.9),fixture("lamp",-10,9,.35),
  fixture("bench",-19,-4,1.1),fixture("lamp",1,-8,.35),
  fixture("crate",16,-17,.72,[1.2]),fixture("barrel",18,-17,.5)
 ];
 return [];
}
export function fixtureClear(f,paved,obstacles,edge=25){
 return Math.abs(f.x)+f.r+.5<edge&&Math.abs(f.z)+f.r+.5<edge&&!overlapsPavement(paved,f.x,f.z,f.r+.25)&&!blocked(f.x,f.z,obstacles,f.r+.3);
}
