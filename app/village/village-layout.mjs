import {marketApproach} from "./market-layout.mjs?rev=general-market-v2";
import {livestockApproach,livestockCourtLayout} from "./livestock-layout.mjs?rev=trade-hall-west";
// Scene positions and interaction radii share the same data. No economic state here.
export const VILLAGE_PORTAL=Object.freeze({x:0,z:13.4});
export const FULL_VILLAGE_PORTAL=Object.freeze({x:0,z:24.65});
export const villagePortal=full=>full?FULL_VILLAGE_PORTAL:VILLAGE_PORTAL;
export const STATIONS=Object.freeze([
 {id:"market",name:"Market",x:-6,z:-4,color:0x9a6140,action:"trade-section"},
 {id:"quests",name:"Quest Board",x:0,z:-7,color:0xb58a4d,action:"orders-section"},
 {id:"ranks",name:"Leaderboard",x:6,z:-4,color:0x527e70,action:"ranks-section"},
 {id:"well",name:"Village Café",x:-6,z:5,color:0x688ba2,action:"needs-section"},
 {id:"assets",name:"Livestock exchange",x:6,z:5,color:0xa66e53,action:"assets-section"},
 {id:"farm",name:"Your private farm",x:0,z:9,color:0x557647,action:null},
 {id:"ranch",name:"Ranch Gate",x:-10.2,z:0,color:0x966438,action:null}
].map(Object.freeze));
export const CITY_ROOMS=Object.freeze([
 {id:"workshop",name:"Craftsman Workshop",x:7.5,z:-.25,color:0x596c79,room:true,action:null}
].map(Object.freeze));
const CAFE_ROOM=Object.freeze({...STATIONS.find(s=>s.id==="well"),room:true,color:0xa87554});
export const canonicalVillageStation=id=>["kitchen","warehouse"].includes(id)?"well":id;
// Move the Civic Hall northeast of the enlarged workshop in World Full only.
const FULL_CIVIC=Object.freeze({...STATIONS.find(s=>s.id==="ranks"),x:8.3,z:-7.2});
// Give the livestock storefront its own southeast district, away from Workshop.
const FULL_LIVESTOCK=Object.freeze({...STATIONS.find(s=>s.id==="assets"),x:7,z:7.5});
// Move Market Hall north only, preserving its east/west alignment and all other buildings.
const FULL_MARKET=Object.freeze({...STATIONS.find(s=>s.id==="market"),z:-6.4});
export const villageStations=full=>full?[...STATIONS.map(s=>s.id==="well"?CAFE_ROOM:s.id==="market"?FULL_MARKET:s.id==="ranks"?FULL_CIVIC:s.id==="assets"?FULL_LIVESTOCK:s),...CITY_ROOMS]:STATIONS;
export function cityRoom(s,scale=2.4){const cafe=s.id==="well";return {x:s.x*scale,z:s.z*scale,w:cafe?12:10.6,d:cafe?11.2:9.2,front:cafe?5.6:4.6,doorW:3.2,progress:1};}
export function cityWorkPoint(s,scale=2.4){const h=cityRoom(s,scale);return {x:h.x,z:h.z-.25};}
export function insideCityWorkArea(s,x,z,scale=2.4){if(!s.room)return false;const h=cityRoom(s,scale),p=cityWorkPoint(s,scale);return Math.abs(x-h.x)<h.w/2-.4&&Math.abs(z-h.z)<h.d/2-.4&&(s.id==="well"||s.id==="workshop"||Math.hypot(x-p.x,z-p.z)<1.3);}
export function nearPortal(x,z,full=false){const portal=villagePortal(full);return Math.hypot(x-portal.x,z-portal.z)<=2.1;}
export function nearestStation(x,z,radius=2.5){
 let best=null,d=radius;
 for(const s of STATIONS){const n=Math.hypot(x-s.x,z-s.z);if(n<=d){d=n;best=s;}}
 return best;
}
export function villageDestination(id,full=false){
 const s=STATIONS.find(x=>x.id===(full?canonicalVillageStation(id):id));if(!s)throw Error("Unknown village station");
 if(s.id==="ranch")return "./play.html?mode="+(full?"world-full":"world")+"&workspace=rancher";
 return s.action?"./world-play.html"+(full?"?realm=full":"")+"#"+(full&&id==="assets"?"full-market-links":s.action):"./play.html?mode="+(full?"world-full":"world");
}

const FRONT=Object.freeze({market:3.5,quests:2.4,ranks:3.5,well:3.4,assets:3.5,farm:1.5});
export function stationApproach(s,scale=2.4){
 if(s.marketHall)return marketApproach(s,scale);
 if(s.livestockYard)return livestockApproach(s,scale);
 if(s.id==="ranch")return {x:s.x*scale+1.6,z:s.z*scale};
 return {x:s.x*scale,z:s.z*scale+(s.room?cityRoom(s,scale).front+.6:FRONT[s.id])};
}
export function nearbyFacility(x,z,scale=2.4,full=false){
 if(full){const indoor=CITY_ROOMS.find(s=>insideCityWorkArea(s,x,z,scale));if(indoor)return indoor;if(insideCityWorkArea(CAFE_ROOM,x,z,scale))return CAFE_ROOM;}
 let best=null,bestDistance=Infinity;
 for(const s of villageStations(full)){
  if(full&&s.room)continue;
  const p=stationApproach(s,scale);
  // Kiosk frontage is wide enough to interact at either end of the counter.
  const half=s.id==="market"||s.id==="assets"||s.id==="ranks"?2.9:s.id==="quests"?1.9:s.id==="well"?2.1:1.2;
  const distance=s.id==="ranch"?Math.hypot(x-p.x,z-p.z):Math.hypot(Math.max(0,Math.abs(x-p.x)-half),z-p.z);
  if(distance<=2.65&&distance<bestDistance){best=s;bestDistance=distance;}
 }
 return best;
}

// Cafe sub-areas share one station and the same signed contract actions.
export function cafeZone(x,z,scale=2.4){const h=cityRoom(CAFE_ROOM,scale),dx=x-h.x,dz=z-h.z;if(dx<-1.25&&dz<-1.0)return "cook";if(dx>1.5&&dz<-2.6)return "drinks";if(dx>1.5)return "stock";return "food";}

// Dining furniture and terrace geometry use the same measured scene units.
export const CAFE_DINING=Object.freeze({x:-2.60,rows:Object.freeze([2.35,4.35]),divider:Object.freeze({x:-3.65,z:.40,w:3.30,d:.32})});
export const CAFE_TERRACE=Object.freeze({centerZ:3.2,width:11.6,depth:4.5,tableX:Object.freeze([-3.8,3.8]),tableZ:3.25});

// Circular cafe court shifted toward the terrace to leave a paved outer margin.
export function cafeCourt(s,scale=2.4){const h=cityRoom(s,scale);return {x:h.x,z:h.z+2.8,r:11};}
export function villageRoads(full,scale=2.4){
 const stations=villageStations(full),point=id=>{const s=stations.find(s=>s.id===id);return {x:s.x*scale,z:s.z*scale};},roads=[];
 const add=(a,b,w)=>roads.push({ax:a.x,az:a.z,bx:b.x,bz:b.z,w});
 for(const s of stations){if(s.id==="ranch"){add({x:0,z:0},{x:-11*scale-.5,z:0},4);continue;}if(full&&s.id==="well")continue;if(full&&s.id==="workshop"){const h=cityRoom(s,scale);add({x:0,z:0},{x:h.x-7.1,z:h.z+2.0},3.8);continue;}add({x:0,z:0},point(s.id),s.id==="farm"?6:4.5);}
 for(const [a,b] of [["market","quests"],["quests","ranks"],["ranks","assets"],["assets","farm"],["farm","well"],["well","market"]]){
  if(full&&a==="well")continue;
  // Route between Civic Hall and livestock around the west side of the workshop, never through its walls.
  if(full&&a==="ranks"&&b==="assets"){const h=cityRoom(stations.find(s=>s.id==="workshop"),scale),west=h.x-h.w/2-2.2,north=h.z-h.d/2-3.0,south=h.z+h.front+4.5;const A=point(a),B=point(b);add(A,{x:west,z:north},3.2);add({x:west,z:north},{x:west,z:south},3.2);add({x:west,z:south},B,3.2);continue;}
  if(full&&b==="well"){const h=cityRoom(stations.find(s=>s.id==="well"),scale);add(point("farm"),{x:h.x+8.3,z:h.z+h.front+CAFE_TERRACE.centerZ},3.2);continue;}
  add(point(a),point(b),3.2);
 }
 return roads;
}

// A closer, bounded tracking camera for the shared Chef workplace.
export function cafeCamera(h,x,z,aspect,fov=49,working=false){
 const fit=Math.max(19,(h.w+2)/(2*Math.tan(fov*Math.PI/360)*Math.max(.32,aspect)));
 const distance=fit*(working?.78:.84);
 const clamp=(n,limit)=>Math.max(-limit,Math.min(limit,n));
 const cx=h.x+clamp((x-h.x)*.48,2.1),cz=h.z+.2+clamp((z-h.z)*.42,1.8);
 return {x:cx,z:cz,y:distance*.82,offsetZ:distance*.57};
}

// Distinct rectangular apron: room, outdoor benches and perimeter walking clearance.
export function workshopCourt(s,scale=2.4){const h=cityRoom(s,scale);return {x:h.x,z:h.z+1.25,w:15.4,d:14.3};}

// Extra paving toward the customer-facing counter, still inside the village fence.
export function livestockCourt(s,scale=2.4){return s.livestockYard?livestockCourtLayout(s,scale):{x:s.x*scale,z:s.z*scale+.7,r:6.5};}

// Shared world/minimap geometry: coordinates are in scene units unless marked otherwise.
export const PLAZA_RADIUS=9.3;
export const villageFountain=full=>({x:0,z:full?0:-2.8,r:2.65});
export const villageMapCoordinate=(world,scale=2.4)=>50+world/scale/11*43;
export function villageMapStations(full,scale=2.4){
 const names={market:"Market",quests:"Quests",ranks:"Civic Hall",well:"Café",workshop:"Workshop",assets:"Livestock",farm:"Farm",ranch:"Ranch"};
 const sizes={market:[6.4,4.3],quests:[4.1,2.0],ranks:[5.9,4.3],well:[3.24,3.24],assets:[6,4.3],farm:[4.2,1.5],ranch:[1.5,4.2]};
 return villageStations(full).map(s=>{
  const h=s.room?cityRoom(s,scale):null,[w,d]=h?[h.w+.6,h.d+.6]:sizes[s.id];
  return {id:s.id,label:names[s.id],x:villageMapCoordinate(s.x*scale,scale),y:villageMapCoordinate(s.z*scale,scale),w:w/scale/11*43,d:d/scale/11*43,color:"#"+s.color.toString(16).padStart(6,"0"),room:!!s.room};
 });
}
