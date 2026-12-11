import {rect,blocked,PLAYER_RADIUS} from "./rooms.mjs";
import {waterCapacity} from "../professions/farmer/gear.mjs";
export const POND={x:-14,z:10,rx:4.2,rz:2.8};
export const REFILL={x:-9.05,z:10};
export const WATER_CAPACITY=6;
export const waterAmount=s=>Number.isSafeInteger(s.water)&&s.water>=0&&s.water<=waterCapacity(s)?s.water:0;
export function fillWater(state){return {...state,water:waterCapacity(state)}}
export function pondPoint(t,scale=1){const k=1+.065*Math.sin(3*t+.4)+.04*Math.cos(5*t-1.1);return {x:Math.cos(t)*POND.rx*k*scale,z:Math.sin(t)*POND.rz*k*scale}}
export const shorePoints=Array.from({length:64},(_,i)=>pondPoint(i*Math.PI/32));
// Conservative narrow collision strips based on the same outline as the water mesh.
export function pondColliders(){
 const points=shorePoints,rs=[];
 const lo=Math.min(...points.map(p=>p.z)),hi=Math.max(...points.map(p=>p.z)),n=28;
 for(let k=0;k<n;k++){
  const z0=lo+(hi-lo)*k/n,z1=lo+(hi-lo)*(k+1)/n,xs=[];
  for(let j=0;j<points.length;j++){
   const a=points[j],b=points[(j+1)%points.length];
   if(a.z>=z0&&a.z<=z1)xs.push(a.x);
   for(const z of [z0,z1])if((a.z<z&&b.z>z)||(b.z<z&&a.z>z))xs.push(a.x+(b.x-a.x)*(z-a.z)/(b.z-a.z));
  }
  if(xs.length){const l=Math.min(...xs),r=Math.max(...xs);rs.push(rect(POND.x+(l+r)/2,POND.z+(z0+z1)/2,r-l+.015,z1-z0+.015))}
 }
 return rs;
}
export function canRefillAt(x,z){return Math.hypot(x-REFILL.x,z-REFILL.z)<=1.45&&!blocked(x,z,pondColliders(),PLAYER_RADIUS)}
export function fishPose(i,t){
 const a=t*(.37+i*.035)+i*2.39996,rx=1.75+(i%3)*.38,rz=.75+(i%2)*.60;
 return {x:Math.cos(a)*rx,z:Math.sin(a)*rz,y:.068+.008*Math.sin(a*3),yaw:Math.atan2(-Math.sin(a)*rx,Math.cos(a)*rz)};
}
