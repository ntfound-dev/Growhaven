import {V012_FIELD_SLOTS} from "../professions/farmer/build.mjs";
import {farmHouses,farmRoads} from "./layout.mjs";
import {COW_STALLS,CHICKEN_RUN,BEE_HIVES,RANCH_DISTRICTS,RANCH_SPAWN,ranchRoads,ranchFenceSegments,HEN_HOUSE,HEN_FEED,HEN_WATER,BEE_WATER} from "../professions/rancher/ranch-layout.mjs";
import {professionScene,estateHomeRoom} from "./profession-estates.mjs";
import {cityRoom,cafeCourt,workshopCourt} from "../village/village-layout.mjs";
import {WORLD_LIMIT,rect,blocked} from "./rooms.mjs";

// Read-only geometry uses the same coordinates as the playable estates.
// Asset display positions are presentation slots, not proof of assignment.
export function visitLayout(role){
 const houses=farmHouses(true).map(h=>({...h,w:6.2,d:5.6,kind:h.variant?"warehouse":"home"}));
 const roads=farmRoads(true);
 if(role==="Farmer")return {edge:WORLD_LIMIT,spawn:{x:0,z:23},roads,buildings:houses,districts:[]};
 if(role==="Rancher")return {edge:WORLD_LIMIT,spawn:RANCH_SPAWN,roads:ranchRoads(roads),buildings:houses,districts:RANCH_DISTRICTS,fences:RANCH_DISTRICTS.flatMap(ranchFenceSegments),fixtures:[{...HEN_HOUSE,kind:"henHouse"},{...HEN_FEED,kind:"feed"},{...HEN_WATER,kind:"water"},{...BEE_WATER,kind:"water"}]};
 if(role!=="Chef"&&role!=="Craftsman")throw Error("Unknown estate layout");
 const layout=professionScene(true,true,role.toLowerCase());
 const station=layout.stations.find(s=>s.id===layout.estate.facility),court=role==="Chef"?cafeCourt(station):workshopCourt(station),home=layout.estate.home;
 const paved=[...layout.roads,{x:layout.fountain.x,z:layout.fountain.z,r:4.5},{ax:home.x,az:home.z-3,bx:home.x,bz:home.z+3,w:7.6},role==="Chef"?court:{ax:court.x,az:court.z-court.d/2+.8,bx:court.x,bz:court.z+court.d/2-.8,w:court.w}];
 return {estate:layout.estate,paved,fountain:layout.fountain,edge:layout.edge,spawn:layout.estate.spawn,roads:layout.roads.map(r=>({x:(r.ax+r.bx)/2,z:(r.az+r.bz)/2,w:Math.hypot(r.bx-r.ax,r.bz-r.az),d:r.w,yaw:-Math.atan2(r.bz-r.az,r.bx-r.ax)})),buildings:layout.stations.filter(s=>s.room).map(s=>({... (s.home?estateHomeRoom(s):cityRoom(s)),kind:s.home?"home":role.toLowerCase()})),districts:[]};
}
export function visitPositions(view){
 if(view.role==="Farmer")return view.visual.plots.flatMap((entry,i)=>{
  const p=V012_FIELD_SLOTS[entry.slot??i];return p?[{entry,...p}]:[];
 });
 if(view.role==="Rancher"){
  const counts={cow:0,hen:0,beeColony:0};
  return view.visual.animals.flatMap(entry=>{
   if(!Object.hasOwn(counts,entry.kind))return [];
   const i=counts[entry.kind]++,kind=entry.kind;
   // Overflow assets remain in the directory rather than inventing expansion land.
   const p=kind==="cow"?COW_STALLS[i]:kind==="beeColony"?BEE_HIVES[i]:i<6?{x:CHICKEN_RUN.x+(i%3-1)*2.5,z:CHICKEN_RUN.z-1+Math.floor(i/3)*2}:null;
   return p?[{entry,x:p.x,z:p.z}]:[];
  });
 }
 const building=visitLayout(view.role).buildings.find(b=>b.kind===view.role.toLowerCase());
 return view.visual.jobs.filter(j=>j.item&&j.ready>0).map((entry,i)=>({entry,x:building.x+(i%4-1.5)*2.3,z:building.z-2+Math.floor(i/4)*2}));
}
export function visitObstacles(layout){
 return [...(layout.fences??[]).map(f=>rect(f.x,f.z,f.w,f.d)),...(layout.fixtures??[]).map(f=>rect(f.x,f.z,f.w,f.d)),...layout.buildings.flatMap(b=>{
  if(b.kind==="chef"||b.kind==="craftsman")return [rect(b.x,b.z-b.d/2,b.w,.2),rect(b.x-b.w/2,b.z,.2,b.d),rect(b.x+b.w/2,b.z,.2,b.d)];
  return [rect(b.x,b.z,b.w,b.d)];
 })];
}
export function visitCollision(position,next,obstacles){
 const x=blocked(next.x,position.z,obstacles,.35)?position.x:next.x;
 const z=blocked(x,next.z,obstacles,.35)?position.z:next.z;
 return {x,z};
}
