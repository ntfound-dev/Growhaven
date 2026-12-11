import {blocked} from "../world/rooms.mjs";

// Separate village bounds from the smaller farm movement limit.
export function moveVillage(x,z,dx,dz,obstacles,EDGE){
 const steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.12));
 for(let i=0;i<steps;i++){const xx=Math.max(-EDGE,Math.min(EDGE,x+dx/steps)),zz=Math.max(-EDGE,Math.min(EDGE,z+dz/steps));if(!blocked(xx,z,obstacles,.38))x=xx;if(!blocked(x,zz,obstacles,.38))z=zz;}
 return {x,z};
}
