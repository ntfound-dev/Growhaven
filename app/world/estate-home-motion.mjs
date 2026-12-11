// Local presentation only. Coordinates follow estate-home furniture.
import {planCafeWalk} from "../professions/chef/cafe-interactions.mjs";
export const HOME_FURNITURE=Object.freeze({bed:Object.freeze({x:-1.9,z:-1.25}),table:Object.freeze({x:1.72,z:.7}),seatHeight:.50});
export function homeInteractionPoints(h){
 const {bed,table,seatHeight}=HOME_FURNITURE;
 return [
  {id:"home-bed",facility:"home",kind:"bed",label:"Bed",x:h.x-.65,z:h.z+bed.z,bedX:h.x+bed.x,bedZ:h.z-.55,bedY:.85,yaw:0},
  ...[-1,1].map(side=>({id:"home-chair-"+side,facility:"home",kind:"sit",label:"Chair",x:h.x+.65,z:h.z+table.z+side*.98,seatX:h.x+table.x,seatZ:h.z+table.z+side*.98,seatY:seatHeight,yaw:side===1?Math.PI:0}))
 ];
}
export function nearestHomePoint(points,x,z,walkable){return points.filter(p=>Math.hypot(p.x-x,p.z-z)<1.45&&walkable(p.x,p.z)).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0]??null;}
export function homeRecoveryMotion(command,points,start,h,walkable){
 if(command.action!=="Recover")return null;
 const a=command.args?.[0];if(!["sleep","rest","basicMeal","water"].includes(a))return null;
 if(a==="water"||a==="basicMeal")return {target:{facility:"home",kind:a==="water"?"drink":"eat",label:a==="water"?"Drinking":"Eating"},route:[]};
 const choices=points.filter(p=>a==="sleep"?p.kind==="bed":p.kind==="sit").sort((p,q)=>Math.hypot(p.x-start.x,p.z-start.z)-Math.hypot(q.x-start.x,q.z-start.z));
 for(const point of choices){const route=planCafeWalk(start,point,h,walkable);if(route)return {route,target:{...point,kind:a==="sleep"?"home-sleep":"home-rest",label:a==="sleep"?"Sleeping":"Resting"}};}
 return null;
}
export const isHomeFurnitureMotion=kind=>["sit","home-rest","home-sleep"].includes(kind);
export const homeMotionDuration=kind=>kind==="home-sleep"?5000:kind==="home-rest"?2800:null;
export function homePose(m,elapsed,reduced){
 const sleep=m.kind==="home-sleep",a=reduced?1:Math.min(1,Math.max(0,elapsed/600),sleep?Math.max(0,(homeMotionDuration(m.kind)-elapsed)/550):1),k=a*a*(3-2*a);
 return {x:m.fromX+((sleep?m.bedX:m.seatX)-m.fromX)*k,z:m.fromZ+((sleep?m.bedZ:m.seatZ)-m.fromZ)*k,bodyY:sleep?m.bedY*k:(m.seatY-.64)*k,bodyX:sleep?-Math.PI/2*k:0};
}
