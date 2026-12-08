import {rect,blocked} from "./rooms.mjs";
// World Full only. Same 50 x 50 walkable boundary as Starter Farm.
export const RANCH_SPAWN=Object.freeze({x:0,z:20.5});
// One long communal shed, six aligned stalls and a walkable front aisle.
export const CATTLE_BARN=Object.freeze({id:"cattle",x:0,z:-12,w:22,d:12,kind:"cow",gate:3.2,serviceGate:2.8,serviceZ:-16.4});
export const COW_STALLS=Object.freeze([-8.75,-5.25,-1.75,1.75,5.25,8.75].map((x,i)=>Object.freeze({id:"stall-"+(i+1),x,z:-12.3,w:3.3,d:5.5})));
export const CATTLE_ROOF=Object.freeze({x:0,z:-13.65,w:23,d:9.8});
export const STALL_FEED=Object.freeze({x:-.72,z:2.25,w:1.32,d:.7,surface:.64});
export const STALL_WATER=Object.freeze({x:.72,z:2.25,w:1.32,d:.7,surface:.55});
export function ranchTrough(slot,action){const s=COW_STALLS[slot],v=action==="feed"?STALL_FEED:action==="water"?STALL_WATER:null;return s&&v?{x:s.x+v.x,y:v.surface,z:s.z+v.z}:null;}
export const COW_PENS=Object.freeze([CATTLE_BARN]);
export const CATTLE_CARE=Object.freeze({type:"barn",kind:"cow",x:0,z:-8.5});
export const CHICKEN_CARE=Object.freeze({type:"barn",kind:"hen",x:-12,z:9.2});
export const CHICKEN_RUN=Object.freeze({id:"chicken",x:-12,z:12,w:12,d:9,kind:"hen",gate:2.8});
export const APIARY=Object.freeze({id:"apiary",x:12,z:12,w:12,d:9,kind:"honey"});
export const RANCH_DISTRICTS=Object.freeze([...COW_PENS,CHICKEN_RUN,APIARY]);
export const RANCH_APPROACHES=Object.freeze(RANCH_DISTRICTS.map(s=>Object.freeze({type:s.kind==="honey"?"apiary":"barn",kind:s.kind,x:s.x,z:s.z+(s.kind==="cow"?s.d/2+1.25:-s.d/2-1.25)})));
export const COW_CARE_POINTS=Object.freeze(COW_STALLS.map((s,i)=>Object.freeze({type:"barn",kind:"cow",slot:i,x:s.x,z:CATTLE_CARE.z})));
export const COW_SERVICE_POINTS=Object.freeze(COW_STALLS.map((s,i)=>Object.freeze({type:"barn",kind:"cow",slot:i,zone:"rear",x:s.x,z:-15.65})));
export const RANCH_CARE_POINTS=Object.freeze([...COW_CARE_POINTS,...COW_SERVICE_POINTS,CHICKEN_CARE]);
export function cowWorkTarget(slot,action){const s=COW_STALLS[slot];if(!s)return null;if(action==="milk")return {x:s.x+.32,y:.44,z:s.z-1.46};if(action==="clean")return {x:s.x+.75,y:.12,z:-15.05};return null;}
export const RANCH_ROADS=Object.freeze([
 {id:"ranch-cattle-aisle",x:0,z:-4.75,w:25,d:2.2},
 {id:"ranch-cattle-link",x:0,z:-1.9,w:2.2,d:5.7},
 {id:"ranch-service-side",x:12.65,z:-10.55,w:2.1,d:12.6},
 {id:"ranch-service-entry",x:11.9,z:-16.4,w:3.1,d:2.1},
 {id:"ranch-service-rear",x:0,z:-16.4,w:22,d:2.1},
 {id:"ranch-chickens",x:-12,z:3.7,w:2.2,d:6.4},
 {id:"ranch-apiary",x:12,z:3.7,w:2.2,d:6.4},
 {id:"ranch-south-cross",x:0,z:6.25,w:26,d:2.2}
].map(Object.freeze));
export const ranchRoads=roads=>[...roads.filter(r=>["main","farmhouse","warehouse","village-lane"].includes(r.id)),...RANCH_ROADS];
// The rendered rails and collision share these segments, including open gates.
export function ranchFenceSegments(s){
 const edges=[],add=(x,z,w,d)=>edges.push({x,z,w,d});
 for(const side of [-1,1]){
  if(side===1&&s.serviceGate){const lo=s.z-s.d/2,hi=s.z+s.d/2,glo=s.serviceZ-s.serviceGate/2,ghi=s.serviceZ+s.serviceGate/2;add(s.x+s.w/2,(lo+glo)/2,.16,glo-lo);add(s.x+s.w/2,(ghi+hi)/2,.16,hi-ghi);}
  else add(s.x+side*s.w/2,s.z,.16,s.d);
  const z=s.z+side*s.d/2,entrance=s.gate&&side===(s.kind==="cow"?1:-1);
  if(entrance){const len=(s.w-s.gate)/2;for(const dir of [-1,1])add(s.x+dir*(s.gate+len)/2,z,len,.16);}
  else add(s.x,z,s.w,.16);
 }
 return edges;
}
// Animal bays are fenced off from the public service aisle. The front gate is open.
export const cattleStallBlocks=()=>COW_STALLS.map(s=>rect(s.x,s.z+.40,s.w,s.d-.80));
export const chickenFixtures=()=>[rect(CHICKEN_RUN.x,CHICKEN_RUN.z-.6,2,.7),...[-3,3].map(x=>rect(CHICKEN_RUN.x+x,CHICKEN_RUN.z+2.35,3.9,3))];
export function ranchColliders(){
 return [...RANCH_DISTRICTS.flatMap(s=>ranchFenceSegments(s).map(e=>rect(e.x,e.z,e.w,e.d))),...cattleStallBlocks(),...chickenFixtures(),rect(APIARY.x,APIARY.z,APIARY.w,APIARY.d)];
}
export function ranchInteraction(x,z){
 const points=[...RANCH_CARE_POINTS,RANCH_APPROACHES.find(p=>p.kind==="honey")];
 return points.map(p=>({p,d:Math.hypot(x-p.x,z-p.z)})).filter(v=>v.d<(v.p.kind==="cow"?1.9:1.55)).sort((a,b)=>a.d-b.d)[0]?.p??null;
}
export const ranchLandscapeRects=(roads,houses)=>[...RANCH_DISTRICTS.map(s=>rect(s.x,s.z,s.w,s.d)),...ranchRoads(roads).map(v=>rect(v.x,v.z,v.w,v.d)),...houses.map(h=>rect(h.x,h.z,7.4,6.8))];
export function ranchLandscapeClear(x,z,roads,houses,r=.35){return !blocked(x,z,ranchLandscapeRects(roads,houses),r);}
export function ranchAnimalCounts(portfolio,preview=false){
 if(preview)return {cow:COW_STALLS.length,hen:3};
 const animals=portfolio?.claimed===true?portfolio.assets.filter(a=>a.collection==="GH_ASSET"):[];
 return {cow:Math.min(3,animals.filter(a=>a.kind==="cow").length),hen:Math.min(3,animals.filter(a=>a.kind==="hen").length)};
}
