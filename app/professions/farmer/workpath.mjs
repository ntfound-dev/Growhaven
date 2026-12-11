import {moveWithCollision,PLAYER_RADIUS} from "../../world/rooms.mjs";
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


// Distinct low-poly work gestures. Angles are radians; the avatar faces +Z.
export function farmWorkPose(action,seconds){
 const wave=Math.sin(seconds*Math.PI*3.4),pulse=.5+.5*Math.sin(seconds*Math.PI*2.6);
 switch(action){
 case "plant": return {lean:.39+.20*pulse,lower:-.11-.055*pulse,rightX:-.25-.42*pulse,rightZ:-.12,rightElbow:-.40-.65*(1-pulse),leftX:-.46,leftZ:.10,leftElbow:-.85,knee:.24+.15*pulse,canX:0,toolZ:0};
 case "water": return {lean:.15+.035*wave,lower:-.035,rightX:-.70,rightZ:-.12+.08*wave,rightElbow:-.45,leftX:-.31,leftZ:.13,leftElbow:-.65,knee:.10,canX:1.35+.10*wave,toolZ:0};
 case "harvest": return {lean:.38+.22*pulse,lower:-.10-.07*pulse,rightX:-.44-.38*pulse,rightZ:-.20-.22*wave,rightElbow:-.20-.42*(1-pulse),leftX:-.42-.28*pulse,leftZ:.10,leftElbow:-.48-.40*pulse,knee:.28+.15*pulse,canX:0,toolZ:.25*wave};
 case "spray": return {lean:.14,lower:-.035,rightX:-.86,rightZ:-.24+.12*wave,rightElbow:-.32,leftX:-.40,leftZ:.12,leftElbow:-.55,knee:.08,canX:.55+.10*wave,toolZ:0};
 case "treat": return {lean:.30+.08*pulse,lower:-.08,rightX:-.48-.38*pulse,rightZ:-.18,rightElbow:-.55,leftX:-.36,leftZ:.10,leftElbow:-.62,knee:.20,canX:0,toolZ:0};
 case "fertilize": return {lean:.27+.08*pulse,lower:-.07,rightX:-.58-.42*pulse,rightZ:-.28-.16*wave,rightElbow:-.38,leftX:-.50,leftZ:.08,leftElbow:-.48,knee:.15,canX:0,toolZ:0};
 default:return {lean:0,lower:0,rightX:0,rightZ:0,rightElbow:0,leftX:0,leftZ:0,leftElbow:0,knee:0,canX:0,toolZ:0};
 }
}

// Select real crop positions along the two aisles; no scattering at the feet.
export function fieldWorkTargets(plot,route,elapsed){
 const d=Math.max(0,elapsed)*WORK_SPEED;
 if(d>=2.26&&d<3.86)return [];
 const second=d>=3.86,local=second?d-3.86:d;
 const row=Math.min(3,Math.max(0,Math.round(local/ .7533333333)));
 const order=cropOrder(route.reverse),offset=(second?8:0)+row*2;
 return order.slice(offset,offset+2).map(index=>{
  const p=plot.crops[index];return {index,x:plot.x+p.x,z:plot.z+p.z};
 });
}
