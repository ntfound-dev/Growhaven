// World-space AABB collision. The player is a disk; axes resolve separately for wall sliding.
export function rect(x,z,w,d){return {minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2}}
export function blocked(x,z,rects,r=.30){
 return rects.some(b=>{const qx=Math.max(b.minX,Math.min(x,b.maxX)),qz=Math.max(b.minZ,Math.min(z,b.maxZ));return (x-qx)**2+(z-qz)**2<r*r});
}
export function moveWithCollision(x,z,dx,dz,rects,r=.30){
 const steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.12));let hitX=false,hitZ=false;
 for(let i=0;i<steps;i++){
  const xx=Math.max(-21,Math.min(21,x+dx/steps)),zz=Math.max(-21,Math.min(21,z+dz/steps));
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
