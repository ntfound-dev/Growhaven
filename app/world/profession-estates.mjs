import {marketStation,marketRoom} from "../village/market-layout.mjs?rev=general-market-v2";
import {livestockStation,livestockDistance,livestockBounds} from "../village/livestock-layout.mjs?rev=trade-hall-west";
import {civicHallRoom} from "./civic-hall.mjs";
import {releaseVillage} from "../chain/release-route.mjs";
// Pure layout, routing and access rules; no renderer or wallet dependencies.
import {WORLD_LIMIT,insideRoom} from "./rooms.mjs";
import {villageStations,cityRoom,stationApproach,nearbyFacility,villageRoads,villageMapStations,villageFountain,cafeZone} from "../village/village-layout.mjs?rev=trade-hall-west";
export const ESTATE_SCALE=2.4,ESTATE_EDGE=WORLD_LIMIT;
const gate=(id,name,x,z,color,yaw=0)=>Object.freeze({id,name,x:x/ESTATE_SCALE,z:z/ESTATE_SCALE,color,portal:true,yaw});
export const PUBLIC_GATE_EDGE=11*ESTATE_SCALE;
export const publicProfessionGates=Object.freeze([gate("well","Chef Gate",-(PUBLIC_GATE_EDGE-.6),12,0xa87554,Math.PI/2),gate("workshop","Craftsman Gate",PUBLIC_GATE_EDGE-.6,0,0x596c79,-Math.PI/2),gate("ranch","Ranch Gate",-(PUBLIC_GATE_EDGE-.6),0,0x966438,Math.PI/2)]);
export function gateApproach(s,distance=1.7){const yaw=s.yaw??0;return {x:s.x*ESTATE_SCALE+Math.sin(yaw)*distance,z:s.z*ESTATE_SCALE+Math.cos(yaw)*distance};}
export function gatePost(s,offset){const yaw=s.yaw??0;return {x:s.x*ESTATE_SCALE+Math.cos(yaw)*offset,z:s.z*ESTATE_SCALE-Math.sin(yaw)*offset};}
const facility=(id,name,x,z,color)=>Object.freeze({id,name,x:x/ESTATE_SCALE,z:z/ESTATE_SCALE,color,room:true});
const homeStation=(x,z)=>Object.freeze({id:"home",name:"Home",x:x/ESTATE_SCALE,z:z/ESTATE_SCALE,color:0x9c694c,room:true,home:true});
export function estateHomeRoom(station){if(!station?.home)throw Error("Invalid home");return {x:station.x*ESTATE_SCALE,z:station.z*ESTATE_SCALE,w:7,d:6,front:3,doorW:1.6,progress:1};}
const roomFor=s=>s.home?estateHomeRoom(s):cityRoom(s,ESTATE_SCALE);
const road=(ax,az,bx,bz,w=3)=>Object.freeze({ax,az,bx,bz,w});
// Shared width keeps straight alignments through estate crossroads.
export const ESTATE_LANE_WIDTH=2.6;
const lane=(ax,az,bx,bz)=>road(ax,az,bx,bz,ESTATE_LANE_WIDTH);
const defs=Object.freeze({
 chef:Object.freeze({role:"Chef",title:"Culinary Estate",facility:"well",stations:Object.freeze([facility("well","Culinary Kitchen & Café",-8,-8,0xa87554),homeStation(13,-12),gate("farm","Village Gate",0,22.5,0x996941)]),roads:Object.freeze([road(0,25,0,8,4),lane(0,8,-8,8),lane(-8,8,-8,-1.8),lane(0,8,13,8),lane(13,8,13,-8.4),lane(0,8,0,-18),lane(-8,8,-8,16.5),lane(-8,16.5,-12.2,16.5)]),home:Object.freeze({x:13,z:-12}),reserve:Object.freeze({x:13,z:15,w:10,d:8}),spawn:Object.freeze({x:0,z:17})}),
 craftsman:Object.freeze({role:"Craftsman",title:"Workshop Estate",facility:"workshop",stations:Object.freeze([facility("workshop","Craftsman Workshop",7,-10,0x596c79),homeStation(-13,-10),gate("farm","Village Gate",0,22.5,0x996941)]),roads:Object.freeze([road(0,25,0,6,4),lane(0,6,7,6),lane(7,6,7,-4.8),lane(0,6,-13,6),lane(-13,6,-13,-6.4),lane(-13,6,-13,16),lane(7,6,16,6),lane(16,6,16,-5)]),home:Object.freeze({x:-13,z:-10}),reserve:Object.freeze({x:13,z:15,w:10,d:8}),spawn:Object.freeze({x:0,z:17})})
});
export function estateDefinition(id){return Object.hasOwn(defs,id)?defs[id]:null;}
export function estateURL(id,release="v012"){if(!estateDefinition(id))throw Error("Unknown profession estate");return releaseVillage(release,id);}
export function estateCanProduce(profile,id){const d=estateDefinition(id);return !!(d&&profile?.snapshot?.claimed&&profile?.inventory?.role===d.role&&profile?.starter?.state==="CLAIMED"&&profile.starter.role===d.role&&Number.isSafeInteger(profile.propertyId)&&profile.propertyId>0);}
export function professionScene(full,v012,id){
 const estate=v012?estateDefinition(id):null;
 const publicGates=v012&&!estate;
 if(!estate&&!publicGates)return {estate:null,stations:villageStations(full),roads:villageRoads(full),map:villageMapStations(full),fountain:villageFountain(full),edge:11*ESTATE_SCALE,near:(x,z)=>nearbyFacility(x,z,ESTATE_SCALE,full),approach:s=>stationApproach(s,ESTATE_SCALE),zone:(x,z)=>cafeZone(x,z,ESTATE_SCALE)};
 const stations=estate?estate.stations:villageStations(true).map(s=>publicProfessionGates.find(g=>g.id===s.id)??(s.id==="market"?marketStation(s,ESTATE_SCALE):["quests","ranks"].includes(s.id)?Object.freeze({...s,name:s.id==="ranks"?"Civic Hall":s.name,x:s.id==="ranks"?7:0,z:-8.5}):s.id==="assets"?livestockStation(s,ESTATE_SCALE):s));
 const approach=s=>s.portal?gateApproach(s, s.yaw?1.7:1.5):s.home?{x:s.x*ESTATE_SCALE,z:s.z*ESTATE_SCALE+3.6}:stationApproach(s,ESTATE_SCALE);
 const near=(x,z)=>{
  if(publicGates){const market=stations.find(s=>s.id==="market");if(insideRoom(marketRoom(market,ESTATE_SCALE),x,z))return market;const civic=stations.find(s=>s.id==="ranks");if(insideRoom(civicHallRoom(civic,ESTATE_SCALE),x,z))return civic;}
  for(const s of stations)if(s.room&&insideRoom(roomFor(s),x,z))return s;
  let best=null,dist=2.65;
  for(const s of stations){if(s.room)continue;const p=approach(s),half=!estate&&["market","ranks","assets"].includes(s.id)?2.7:!estate&&s.id==="quests"?1.8:0,d=s.livestockYard?livestockDistance(s,ESTATE_SCALE,x,z):Math.hypot(Math.max(0,Math.abs(x-p.x)-half),z-p.z);if(d<=dist){best=s;dist=d;}}return best;
 };
 const point=id=>approach(stations.find(s=>s.id===id));
 const roads=estate?estate.roads:(()=>{
  const market=point("market"),civic=point("ranks"),quest=point("quests"),farm=point("farm"),assets=point("assets");
  const list=[road(0,0,0,quest.z,4),road(market.x,market.z,civic.x,market.z,3.6),road(civic.x,market.z,civic.x,civic.z,3.6),road(0,0,0,farm.z,6),road(0,assets.z,assets.x,assets.z,3.6),road(10.5,0,10.5,assets.z,3.6)];
  for(const s of publicProfessionGates){
   const p=approach(s),end={x:Math.sign(s.x)*PUBLIC_GATE_EDGE,z:s.z*ESTATE_SCALE};
   const bend=s.id==="well"?{x:-12,z:p.z}:{x:0,z:0};
   if(s.id==="well")list.push(road(0,0,bend.x,bend.z,3.6));
   list.push(road(bend.x,bend.z,p.x,p.z,3.6),road(p.x,p.z,end.x,end.z,3.6));
  }
  return list;
 })();
 const map=estate?stations.map(s=>{const h=s.room?roomFor(s):{w:4.2,d:1.5};return {id:s.id,label:s.id==="farm"?"Village":s.id==="home"?"Home":s.id==="well"?"Kitchen":"Workshop",x:50+s.x*ESTATE_SCALE/ESTATE_EDGE*43,y:50+s.z*ESTATE_SCALE/ESTATE_EDGE*43,w:h.w/ESTATE_EDGE*43,d:h.d/ESTATE_EDGE*43,color:"#"+s.color.toString(16).padStart(6,"0"),room:!!s.room};}):villageMapStations(true).map(m=>{const s=stations.find(s=>s.id===m.id);return {...m,x:50+s.x/11*43,y:50+s.z/11*43,...(s.portal?{room:false,portal:true,label:s.name,w:3,d:7}:s.marketHall?{w:marketRoom(s,ESTATE_SCALE).w/ESTATE_EDGE*43,d:marketRoom(s,ESTATE_SCALE).d/ESTATE_EDGE*43,label:"Market Hall"}:s.id==="ranks"?{w:6.2/(11*ESTATE_SCALE)*43,d:4.8/(11*ESTATE_SCALE)*43,label:"Civic Hall"}:s.livestockYard?(()=>{const b=livestockBounds(s,ESTATE_SCALE);return {w:(b.maxX-b.minX)/ESTATE_EDGE*43,d:(b.maxZ-b.minZ)/ESTATE_EDGE*43};})():{} )};});
 const zone=(x,z)=>{if(!estate)return publicGates?"food":cafeZone(x,z,ESTATE_SCALE);const h=cityRoom(stations[0]),dx=x-h.x,dz=z-h.z;return dx<-1.25&&dz<-1?"cook":dx>1.5&&dz<-2.6?"drinks":dx>1.5?"stock":"food";};
 return {estate,stations,roads,map,fountain:estate?null:villageFountain(true),edge:estate?ESTATE_EDGE:11*ESTATE_SCALE,near,approach,zone};
}

// Seating pockets occupy the north-west and north-east plaza quadrants, not the radial streets.
export function publicPlazaDecor(){return [-1,1].flatMap(side=>[
 {kind:"bench",x:side*3.9,z:-4.9,rotation:0,w:1.75,d:.65},
 {kind:"bench",x:side*5.9,z:-4.9,rotation:0,w:1.75,d:.65},
 {kind:"flowers",x:side*4.9,z:-5.9,rotation:0,length:3.9,w:3.95,d:.7},
 {kind:"lamp",x:side*4.9,z:-6.85,w:.58,d:.58}
]);}
export function plazaDecorRoadOverlaps(decor,roads,clearance=.6){
 return decor.filter(f=>roads.some(r=>{const dx=r.bx-r.ax,dz=r.bz-r.az,len=Math.hypot(dx,dz);if(!len)return false;const ux=dx/len,uz=dz/len,along=(f.x-r.ax)*ux+(f.z-r.az)*uz,across=Math.abs((f.x-r.ax)*uz-(f.z-r.az)*ux);const alongHalf=(Math.abs(ux)*f.w+Math.abs(uz)*f.d)/2,acrossHalf=(Math.abs(uz)*f.w+Math.abs(ux)*f.d)/2;return along+alongHalf+clearance>=-.8&&along-alongHalf-clearance<=len+.8&&across-acrossHalf-clearance<=r.w/2;}));
}
