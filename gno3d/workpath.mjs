import {moveWithCollision,PLAYER_RADIUS} from "./rooms.mjs";
const WORK_SPEED=1.15,APPROACH_SPEED=2.35;
// Submitted work is presentation, not a blockchain clock. Preserve normal
// movement at low FPS while bounding per-frame travel and avoiding a tab-resume jump.
export function chainVisualDelta(seconds){return Number.isFinite(seconds)?Math.max(0,Math.min(seconds,.25)):0;}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const length=points=>points.slice(1).reduce((sum,p,i)=>sum+dist(points[i],p),0);
function at(points,d){
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],l=dist(a,b);if(d<=l&&l>0){const t=Math.max(0,d/l);return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}}d-=l}
 return {...points[points.length-1]};
}
export function makeWorkRoute(plot,x,z,reverseOverride){
 const corners=[{x:plot.x-.8,z:plot.z+1.13},{x:plot.x-.8,z:plot.z-1.13},{x:plot.x+.8,z:plot.z-1.13},{x:plot.x+.8,z:plot.z+1.13}];
 const start={x,z},reverse=reverseOverride??(dist(start,corners[3])<dist(start,corners[0])),points=reverse?corners.reverse():corners;
 const approach=[start,points[0]];
 const distance=length(points);
 return {points,approach,reverse,distance,duration:distance/WORK_SPEED,approachDuration:length(approach)/APPROACH_SPEED};
}
export function routePoint(route,approachElapsed,elapsed){
 if(approachElapsed<route.approachDuration)return at(route.approach,approachElapsed*APPROACH_SPEED);
 return at(route.points,Math.min(route.distance,elapsed*WORK_SPEED));
}
export function routeClear(route,colliders){
 const all=[...route.approach,...route.points.slice(1)];
 for(let i=1;i<all.length;i++){const a=all[i-1],b=all[i],p=moveWithCollision(a.x,a.z,b.x-a.x,b.z-a.z,colliders,PLAYER_RADIUS);if(Math.hypot(p.x-b.x,p.z-b.z)>.035)return false}
 return true;
}
// The first aisle treats two crop columns, the second treats the remaining two.
export function cropOrder(reverse=false){
 const a=[];const first=reverse?[2,3]:[0,1],second=reverse?[0,1]:[2,3];
 for(let r=3;r>=0;r--)for(const c of first)a.push(r*4+c);
 for(let r=0;r<4;r++)for(const c of second)a.push(r*4+c);
 return a;
}
export function workedCount(work){
 if(!work?.route||work.approachElapsed<work.route.approachDuration-.00001)return 0;
 const d=work.elapsed*WORK_SPEED;
 // Four pairs in each aisle, no crops disappear during the connecting turn.
 if(d<2.26)return Math.min(8,Math.floor((d+.20)/.61)*2);
 if(d<3.86)return 8;
 return Math.min(16,8+Math.floor((d-3.86+.35)/.60)*2);
}
export function carriedWheat(wheat,work){return wheat+(work?.action==="harvest"?2*workedCount(work)/16:0)}

// Network visuals reuse the same physically walkable route; no transaction logic here.
export function chainWorkRoute(plot,x,z,colliders){const first=makeWorkRoute(plot,x,z);if(routeClear(first,colliders))return first;const other=makeWorkRoute(plot,x,z,!first.reverse);return routeClear(other,colliders)?other:null;}

// Sample a landing point around the worker's current step in world coordinates.
export function scatterAtStep(position, random) {
 return {
  x: position.x + (random() - 0.5) * 0.8,
  y: 0.18,
  z: position.z + (random() - 0.5) * 0.8
 };
}
