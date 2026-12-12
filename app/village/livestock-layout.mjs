import {rect} from "../world/rooms.mjs";

// Public livestock trading hall. Local +Z faces the west approach from town.
// Coordinates are scene units; station coordinates are scaled only at the boundary.
export const LIVESTOCK_HALL=Object.freeze({
 x:18,z:12,yaw:-Math.PI/2,width:9.4,depth:5.4,roofOverhang:.35,approachDistance:4.1,courtRadius:7,
 counters:Object.freeze([{x:-2.9,label:"Animals & Bees"},{x:0,label:"Player Market"},{x:2.9,label:"Ranch & Land"}].map(Object.freeze))
});
export function livestockStation(base,scale){const {x,z,yaw}=LIVESTOCK_HALL;return Object.freeze({...base,x:x/scale,z:z/scale,yaw,livestockYard:true});}
export function livestockPoint(station,scale,x,z){
 const c=Math.cos(station.yaw),s=Math.sin(station.yaw);
 return {x:station.x*scale+c*x+s*z,z:station.z*scale-s*x+c*z};
}
export function livestockApproach(station,scale){return livestockPoint(station,scale,0,LIVESTOCK_HALL.approachDistance);}
export function livestockDistance(station,scale,x,z){
 const dx=x-station.x*scale,dz=z-station.z*scale,c=Math.cos(station.yaw),s=Math.sin(station.yaw);
 const localX=c*dx-s*dz,localZ=s*dx+c*dz;
 return Math.hypot(Math.max(0,Math.abs(localX)-(LIVESTOCK_HALL.width/2-.6)),localZ-LIVESTOCK_HALL.approachDistance);
}
export function livestockCourtLayout(station,scale){return {...livestockPoint(station,scale,0,.7),r:LIVESTOCK_HALL.courtRadius};}
export function livestockBounds(station,scale){
 const {width,depth}=LIVESTOCK_HALL,c=Math.abs(Math.cos(station.yaw)),s=Math.abs(Math.sin(station.yaw));
 return rect(station.x*scale,station.z*scale,c*width+s*depth,s*width+c*depth);
}
