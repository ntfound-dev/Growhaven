// World-space AABB collision. The player is a disk; axes resolve separately for wall sliding.
export function rect(x,z,w,d){return {minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2}}
export function blocked(x,z,rects,r=.30){
 return rects.some(b=>{const qx=Math.max(b.minX,Math.min(x,b.maxX)),qz=Math.max(b.minZ,Math.min(z,b.maxZ));return (x-qx)**2+(z-qz)**2<r*r});
}
export const WORLD_LIMIT=25;
export function moveWithCollision(x,z,dx,dz,rects,r=.30){
 const steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.12));let hitX=false,hitZ=false;
 for(let i=0;i<steps;i++){
  const xx=Math.max(-WORLD_LIMIT,Math.min(WORLD_LIMIT,x+dx/steps)),zz=Math.max(-WORLD_LIMIT,Math.min(WORLD_LIMIT,z+dz/steps));
  if(!blocked(xx,z,rects,r))x=xx;else hitX=true;
  if(!blocked(x,zz,rects,r))z=zz;else hitZ=true;
 }
 return {x,z,hitX,hitZ};
}
export function insideRoom(h,x,z){return Math.abs(x-h.x)<h.w/2-.08&&Math.abs(z-h.z)<h.d/2-.08}
export function doorCanClose(h,x,z){
 // Keep the player out of the threshold and swept area of an inward-opening leaf.
 const px=x-h.x,pz=z-(h.z+h.front);
 return !(Math.abs(px)<h.doorW/2+.40&&pz>-h.doorW-.40&&pz<.40);
}
export function doorStep(p,open,dt){return open?Math.min(1,p+dt*2.5):Math.max(0,p-dt*2.5)}
export function doorPassable(p){return p>=.97}
export function cameraHit(h,px,pz,cx,cz,cy){
 const b=rect(h.x,h.z,h.w+.5,h.d+.5);let lo=0,hi=1;
 for(const [p,d,min,max] of [[px,cx-px,b.minX,b.maxX],[pz,cz-pz,b.minZ,b.maxZ]]){
  if(Math.abs(d)<1e-9){if(p<min||p>max)return false;continue}
  const a=(min-p)/d,k=(max-p)/d;lo=Math.max(lo,Math.min(a,k));hi=Math.min(hi,Math.max(a,k));if(lo>hi)return false;
 }
 return hi>=0&&lo<=1&&1+(cy-1)*Math.max(0,lo)<4.55;
}

export const PLAYER_RADIUS=.44;
export function roomWalls(h){
 const {x,z,w,d,front,doorW}=h,fw=(w-doorW)/2,cx=doorW/2+fw/2;
 return [rect(x,z-d/2,w+.22,.22),rect(x-w/2,z,.22,d+.22),rect(x+w/2,z,.22,d+.22),rect(x-cx,z+front,fw,.22),rect(x+cx,z+front,fw,.22)];
}
export function doorColliders(h){
 if(!doorPassable(h.progress))return [rect(h.x,h.z+h.front,h.doorW,.22)];
 return [rect(h.x-h.doorW/2,h.z+h.front-h.doorW/2,.18,h.doorW)];
}
// A second guard on the exact room perimeter, independent of mesh visibility.
export function canCrossRoom(h,x,z,nx,nz,r=PLAYER_RADIUS){
 const inBounds=(xx,zz)=>Math.abs(xx-h.x)<h.w/2&&Math.abs(zz-h.z)<h.d/2;
 if(inBounds(x,z)===inBounds(nx,nz))return true;
 const front=h.z+h.front,dz=nz-z;
 if(Math.abs(dz)<1e-9||!doorPassable(h.progress))return false;
 const t=(front-z)/dz;
 if(t<0||t>1)return false;
 const crossX=x+(nx-x)*t;
 return Math.abs(crossX-h.x)<=h.doorW/2-r;
}
