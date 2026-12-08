import {rect,blocked} from "./rooms.mjs";
// World Full only. Same 50 x 50 walkable boundary as Starter Farm.
export const RANCH_SPAWN=Object.freeze({x:0,z:20.5});
export const COW_PENS=Object.freeze([-9,0,9].map((x,i)=>Object.freeze({id:"cow-"+(i+1),x,z:-12,w:6.8,d:12,kind:"cow"})));
export const CHICKEN_RUN=Object.freeze({id:"chicken",x:-12,z:12,w:12,d:9,kind:"hen"});
export const APIARY=Object.freeze({id:"apiary",x:12,z:12,w:12,d:9,kind:"honey"});
export const RANCH_DISTRICTS=Object.freeze([...COW_PENS,CHICKEN_RUN,APIARY]);
export const RANCH_APPROACHES=Object.freeze(RANCH_DISTRICTS.map(s=>Object.freeze({type:s.kind==="honey"?"apiary":"barn",kind:s.kind,x:s.x,z:s.z+(s.kind==="cow"?s.d/2+1.25:-s.d/2-1.25)})));
export const RANCH_ROADS=Object.freeze([
 {id:"ranch-cattle-aisle",x:0,z:-4.75,w:25,d:2.2},
 {id:"ranch-cattle-link",x:0,z:-1.9,w:2.2,d:5.7},
 {id:"ranch-chickens",x:-12,z:3.7,w:2.2,d:6.4},
 {id:"ranch-apiary",x:12,z:3.7,w:2.2,d:6.4},
 {id:"ranch-south-cross",x:0,z:6.25,w:26,d:2.2}
].map(Object.freeze));
export const ranchRoads=roads=>[...roads.filter(r=>["main","farmhouse","warehouse","village-lane"].includes(r.id)),...RANCH_ROADS];
export function ranchColliders(){return RANCH_DISTRICTS.map(s=>rect(s.x,s.z,s.w,s.d));}
export const ranchLandscapeRects=(roads,houses)=>[...ranchColliders(),...ranchRoads(roads).map(v=>rect(v.x,v.z,v.w,v.d)),...houses.map(h=>rect(h.x,h.z,7.4,6.8))];
export function ranchLandscapeClear(x,z,roads,houses,r=.35){return !blocked(x,z,ranchLandscapeRects(roads,houses),r);}
export function ranchAnimalCounts(portfolio,preview=false){
 if(preview)return {cow:3,hen:3};
 const animals=portfolio?.claimed===true?portfolio.assets.filter(a=>a.collection==="GH_ASSET"):[];
 return {cow:Math.min(3,animals.filter(a=>a.kind==="cow").length),hen:Math.min(3,animals.filter(a=>a.kind==="hen").length)};
}
