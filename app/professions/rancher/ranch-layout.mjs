import {rect,blocked} from "../../world/rooms.mjs";
// World Full only. Same 50 x 50 walkable boundary as Starter Farm.
export const RANCH_SPAWN=Object.freeze({x:0,z:20.5});
// One long communal shed, six aligned stalls and a walkable front aisle.
export const CATTLE_BARN=Object.freeze({id:"cattle",x:0,z:-12,w:22,d:12,kind:"cow",gate:3.2,rearGate:3.2,serviceGate:2.8,serviceZ:-16.4});
export const COW_STALLS=Object.freeze([-8.75,-5.25,-1.75,1.75,5.25,8.75].map((x,i)=>Object.freeze({id:"stall-"+(i+1),x,z:-12.3,w:3.3,d:5.5})));
export const CATTLE_ROOF=Object.freeze({x:0,z:-13.65,w:23,d:9.8});
export const STALL_FEED=Object.freeze({x:-.72,z:2.25,w:1.32,d:.7,surface:.64});
export const STALL_WATER=Object.freeze({x:.72,z:2.25,w:1.32,d:.7,surface:.55});
export function ranchTrough(slot,action){const s=COW_STALLS[slot],v=action==="feed"?STALL_FEED:action==="water"?STALL_WATER:null;return s&&v?{x:s.x+v.x,y:v.surface,z:s.z+v.z}:null;}
export const CATTLE_GATES=Object.freeze([
 Object.freeze({id:"front",x:CATTLE_BARN.x,z:CATTLE_BARN.z+CATTLE_BARN.d/2,width:CATTLE_BARN.gate,side:1}),
 Object.freeze({id:"rear",x:CATTLE_BARN.x,z:CATTLE_BARN.z-CATTLE_BARN.d/2,width:CATTLE_BARN.rearGate,side:-1})
]);
// Open timber leaves and posts share geometry with the collision map.
export function cattleGateParts(g){return [-1,1].flatMap(dir=>{const x=g.x+dir*g.width/2;return [{x,z:g.z,w:.24,d:.24,post:true},{x,z:g.z+g.side*.67,w:.14,d:1.34,post:false}];});}
export const cattleLeafLength=g=>g.width/2-.035;
export const cattleLeafAngle=(g,dir,progress)=>g.slide?0:dir*g.side*progress*Math.PI/2;
export const gateLeafX=(g,dir,progress)=>g.x+dir*(g.width/2+(g.slide?(cattleLeafLength(g)+.14)*progress:0));
export function cattleLeafRects(g,progress){
 const list=[],length=cattleLeafLength(g);
 if(g.slide)return [-1,1].map(dir=>rect(gateLeafX(g,dir,progress)-dir*length/2,g.z,length,.16));
 for(const dir of [-1,1]){const a=cattleLeafAngle(g,dir,progress),hx=gateLeafX(g,dir,progress);
  for(let i=0;i<12;i++){const t=(i+.5)*length/12,x=hx-dir*t*Math.cos(a),z=g.z+dir*t*Math.sin(a);list.push(rect(x,z,.19+Math.abs(Math.cos(a))*length/12,.19+Math.abs(Math.sin(a))*length/12));}
 }
 return list;
}
export function cattleDoorColliders(g,progress){
 const posts=cattleGateParts(g).filter(p=>p.post).map(p=>rect(p.x,p.z,p.w,p.d));
 return [...posts,...cattleLeafRects(g,progress),...(progress<.97?[rect(g.x,g.z,g.width,.18)]:[])];
}
export function cattleGateSweepClear(g,x,z,r=.44){
 for(let i=0;i<=24;i++)if(blocked(x,z,cattleLeafRects(g,i/24),r+(g.slide?0:.02)))return false;
 return true;
}
export function cattleRearWallSegments(){const b=CATTLE_BARN,w=(b.w-b.rearGate)/2;return [-1,1].map(dir=>({x:b.x+dir*(b.rearGate+w)/2,z:b.z-b.d/2+.18,w,d:.14}));}
export const COW_PENS=Object.freeze([CATTLE_BARN]);
export const CATTLE_CARE=Object.freeze({type:"barn",kind:"cow",x:0,z:-8.5});
export const CHICKEN_CARE=Object.freeze({type:"barn",kind:"hen",x:-12,z:10.4});
export const CHICKEN_RUN=Object.freeze({id:"chicken",x:-12,z:12,w:12,d:9,kind:"hen",gate:2.8});
export const CHICKEN_GATE=Object.freeze({id:"chicken",x:-12,z:7.5,width:2.8,side:-1,slide:true});
export const APIARY_GATE=Object.freeze({id:"apiary",x:12,z:7.5,width:2.8,side:-1,slide:true});
export const RANCH_GATES=Object.freeze([...CATTLE_GATES,CHICKEN_GATE,APIARY_GATE]);
export const HEN_HOUSE=Object.freeze({x:-12,z:14.65,w:9.8,d:2.8});
export const HEN_FEED=Object.freeze({x:-15.4,z:10.8,w:1.8,d:.8,y:.25});
export const HEN_WATER=Object.freeze({x:-8.6,z:10.8,w:1.8,d:.8,y:.23});
export const HEN_NESTS=Object.freeze([-15.1,-12,-8.9].map((x,slot)=>Object.freeze({x,z:13.65,y:.54,slot})));
export const HEN_STATIONS=Object.freeze([
 Object.freeze({type:"barn",kind:"hen",zone:"feed",x:HEN_FEED.x,z:9.55}),
 Object.freeze({type:"barn",kind:"hen",zone:"water",x:HEN_WATER.x,z:9.55}),
 ...HEN_NESTS.map(n=>Object.freeze({type:"barn",kind:"hen",zone:"eggs",slot:n.slot,x:n.x,z:12.45}))
]);
export const HEN_MANURE_POINTS=Object.freeze(HEN_NESTS.map(n=>Object.freeze({type:"barn",kind:"hen",zone:"litter",slot:n.slot,x:n.x+.7,z:11.65})));
export function henWorkTarget(point,action){if(action==="clean"&&point.zone==="litter")return {...point,y:.09};return action==="feed"||action==="treat"?HEN_FEED:action==="water"?HEN_WATER:action==="eggs"?HEN_NESTS[point.slot??1]:null;}
export const APIARY=Object.freeze({id:"apiary",x:12,z:12,w:12,d:9,kind:"honey",gate:2.8});
export const BEE_HIVES=Object.freeze([10.2,13.8].flatMap(z=>[8.4,12,15.6].map(x=>({x,z,w:1.25,d:.96}))).map((v,slot)=>Object.freeze({...v,slot})));
export const BEE_WATER=Object.freeze({x:17,z:8.8,w:1.15,d:.75});
export const BEE_STATIONS=Object.freeze(BEE_HIVES.map(h=>Object.freeze({type:"apiary",kind:"honey",slot:h.slot,x:h.x,z:h.z+1.45})));
export const BEE_FLOWERS=Object.freeze([6.65,17.35].flatMap(x=>[10.1,11.8,13.7,15.4].map(z=>Object.freeze({x,z}))));
export const BEE_WATER_STATION=Object.freeze({type:"apiary",kind:"honey",zone:"water",slot:-1,x:15.65,z:8.8});
export function beeFeeder(slot){const h=BEE_HIVES[slot];return h?{x:h.x,y:.82,z:h.z+.60}:null;}
export function beeWorkTarget(slot,action){if(action==="beeWater")return {...BEE_WATER,y:.28};if(action==="beeFeed")return beeFeeder(slot);const h=BEE_HIVES[slot];return h?{x:h.x,y:1.15,z:h.z}:null;}
export const RANCH_DISTRICTS=Object.freeze([...COW_PENS,CHICKEN_RUN,APIARY]);
export const RANCH_APPROACHES=Object.freeze(RANCH_DISTRICTS.map(s=>Object.freeze({type:s.kind==="honey"?"apiary":"barn",kind:s.kind,x:s.x,z:s.z+(s.kind==="cow"?s.d/2+1.25:-s.d/2-1.25)})));
export const COW_CARE_POINTS=Object.freeze(COW_STALLS.map((s,i)=>Object.freeze({type:"barn",kind:"cow",slot:i,x:s.x,z:CATTLE_CARE.z})));
export const COW_SERVICE_POINTS=Object.freeze(COW_STALLS.map((s,i)=>Object.freeze({type:"barn",kind:"cow",slot:i,zone:"rear",x:s.x,z:-15.65})));
// Production fittings face the existing cross-path, outside the animal pens.
export const RANCH_PROCESS_STATIONS=Object.freeze([
 Object.freeze({type:"barn",kind:"cow",zone:"feedMill",label:"Feed mill",x:-5.5,z:5.15,fixtureX:-5.5,fixtureZ:3.65,w:2.2,d:1.4}),
 Object.freeze({type:"barn",kind:"cow",zone:"compost",label:"Compost station",x:5.5,z:5.15,fixtureX:5.5,fixtureZ:3.65,w:2.2,d:1.4})
]);
export const ranchProcessColliders=()=>RANCH_PROCESS_STATIONS.map(s=>rect(s.fixtureX,s.fixtureZ,s.w,s.d));
export const RANCH_CARE_POINTS=Object.freeze([...COW_CARE_POINTS,...COW_SERVICE_POINTS,CHICKEN_CARE,...HEN_STATIONS]);
export function cowWorkTarget(slot,action){const s=COW_STALLS[slot];if(!s)return null;if(action==="milk")return {x:s.x+.32,y:.44,z:s.z-1.46};if(action==="clean")return {x:s.x+.75,y:.12,z:-15.05};return null;}
export const RANCH_ROADS=Object.freeze([
 {id:"ranch-cattle-aisle",x:0,z:-4.75,w:25,d:2.2},
 {id:"ranch-cattle-link",x:0,z:-1.9,w:2.2,d:5.7},
 {id:"ranch-service-side",x:12.65,z:-12.85,w:2.1,d:17.2},
 {id:"ranch-front-door",x:0,z:-6,w:3.2,d:3.2},
 {id:"ranch-rear-door",x:0,z:-18.75,w:3.2,d:4.8},
 {id:"ranch-rear-connector",x:6.325,z:-20.7,w:14.75,d:2.1},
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
  const z=s.z+side*s.d/2,width=s.kind==="cow"?(side===1?s.gate:s.rearGate):(side===-1?s.gate:0);
  if(width){const len=(s.w-width)/2;for(const dir of [-1,1])add(s.x+dir*(width+len)/2,z,len,.16);}
  else add(s.x,z,s.w,.16);
 }
 return edges;
}
// Animal bays are fenced off from the public service aisle. The front gate is open.
export const cattleStallBlocks=()=>COW_STALLS.map(s=>rect(s.x,s.z+.40,s.w,s.d-.80));
export const chickenFixtures=()=>[HEN_HOUSE,HEN_FEED,HEN_WATER].map(s=>rect(s.x,s.z,s.w,s.d));
export function ranchColliders(gateProgress={front:1,rear:1,chicken:1,apiary:1}){
 return [...RANCH_DISTRICTS.flatMap(s=>ranchFenceSegments(s).map(e=>rect(e.x,e.z,e.w,e.d))),...RANCH_GATES.flatMap(g=>cattleDoorColliders(g,gateProgress[g.id]??0)),...cattleRearWallSegments().map(e=>rect(e.x,e.z,e.w,e.d)),...cattleStallBlocks(),...chickenFixtures(),...BEE_HIVES.map(h=>rect(h.x,h.z,h.w,h.d)),rect(BEE_WATER.x,BEE_WATER.z,BEE_WATER.w,BEE_WATER.d)];
}
export function ranchInteraction(x,z,includeGates=false,live=false){
 const points=[...RANCH_CARE_POINTS,...(live?[...HEN_MANURE_POINTS,...RANCH_PROCESS_STATIONS]:[]),...BEE_STATIONS,BEE_WATER_STATION,...(includeGates?RANCH_GATES.map(g=>({type:"ranch-gate",id:g.id,x:g.x,z:g.z})):[])];
 const candidates=points.map(p=>({p,d:Math.hypot(x-p.x,z-p.z)})).filter(v=>v.d<(v.p.type==="ranch-gate"?2.35:v.p.kind==="cow"?1.9:v.p===CHICKEN_CARE?1.15:1.55));
 // Prioritize the coop gate on both sides of its threshold, without stealing
 // the feed/water/nest interactions deeper inside the enclosure.
 const gate=candidates.find(v=>v.p.type==="ranch-gate"&&["chicken","apiary"].includes(v.p.id)&&v.d<=2.1);
 return gate?.p??candidates.sort((a,b)=>a.d-b.d)[0]?.p??null;
}
export const ranchLandscapeRects=(roads,houses)=>[...RANCH_DISTRICTS.map(s=>rect(s.x,s.z,s.w,s.d)),...ranchProcessColliders(),...ranchRoads(roads).map(v=>rect(v.x,v.z,v.w,v.d)),...houses.map(h=>rect(h.x,h.z,7.4,6.8))];
export function ranchLandscapeClear(x,z,roads,houses,r=.35){return !blocked(x,z,ranchLandscapeRects(roads,houses),r);}
export function ranchAnimalCounts(portfolio,preview=false){
 if(preview)return {cow:COW_STALLS.length,hen:3};
 const animals=portfolio?.claimed===true?portfolio.assets.filter(a=>a.collection==="GH_ASSET"):[];
 return {cow:Math.min(3,animals.filter(a=>a.kind==="cow").length),hen:Math.min(3,animals.filter(a=>a.kind==="hen").length)};
}
