import {blocked} from "../world/rooms.mjs";

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// The same paved shapes and collision rectangles used by the rendered world.
export function onVillagePavement(p,paving,margin=.15){
 return paving.some(r=>{
  if(r.r!==undefined)return Math.hypot(p.x-r.x,p.z-r.z)<=r.r-margin;
  const dx=r.bx-r.ax,dz=r.bz-r.az,len=Math.hypot(dx,dz);
  if(!len)return false;
  const x=p.x-r.ax,z=p.z-r.az;
  const along=(x*dx+z*dz)/len,across=Math.abs(x*dz-z*dx)/len;
  return along>=margin-.4&&along<=len+.4-margin&&across<=r.w/2-margin;
 });
}
export function createVillageRouter({paving,obstacles,edge,step=.5}){
 const limit=Math.floor((edge-.4)/step),width=2*limit+1,size=width*width;
 const point=i=>({x:(i%width-limit)*step,z:(Math.floor(i/width)-limit)*step});
 const walkable=p=>Math.abs(p.x)<=edge-.38&&Math.abs(p.z)<=edge-.38&&onVillagePavement(p,paving,.28)&&!blocked(p.x,p.z,obstacles,.46);
 const segment=(a,b,road=true)=>{
  const n=Math.max(1,Math.ceil(distance(a,b)/.08));
  for(let i=0;i<=n;i++){const t=i/n,p={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};
   // A valid player position can be inside the routing safety margin.
   // Join the clear road using the actual movement radius; retain the
   // wider safety margin for every planned road segment.
   if(road?!walkable(p):Math.abs(p.x)>edge-.38||Math.abs(p.z)>edge-.38||blocked(p.x,p.z,obstacles,.38))return false;
  }
  return true;
 };
 // Build the static mask once, only when navigation is first used.
 const mask=new Uint8Array(size),nodes=[];
 for(let i=0;i<size;i++){if(walkable(point(i))){mask[i]=1;nodes.push(i);}}
 function snap(p,max,road){
  let best=-1,d=max;
  for(const i of nodes){const q=point(i),n=distance(p,q);if(n>=d||!segment(p,q,road))continue;best=i;d=n;}
  return best;
 }
 const offsets=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]];
 const neighbors=new Map();
 function links(i){
  if(neighbors.has(i))return neighbors.get(i);
  const x=i%width,z=Math.floor(i/width),a=point(i),out=[];
  for(const [dx,dz] of offsets){
   const xx=x+dx,zz=z+dz,j=zz*width+xx;
   if(xx<0||xx>=width||zz<0||zz>=width||!mask[j])continue;
   if(dx&&dz&&(!mask[z*width+xx]||!mask[zz*width+x]))continue;
   if(segment(a,point(j)))out.push([j,Math.hypot(dx,dz)*step]);
  }
  neighbors.set(i,out);return out;
 }
 return {route(start,destination){
  const onRoad=walkable(start),endOnRoad=walkable(destination);
  const source=snap(start,onRoad?step*2:6,onRoad),goal=snap(destination,endOnRoad?step*2:2.7,endOnRoad);
  if(source<0||goal<0)return null;
  const target=point(goal),cost=new Float64Array(size),parent=new Int32Array(size),closed=new Uint8Array(size);
  cost.fill(Infinity);parent.fill(-1);cost[source]=0;
  const open=[source];
  while(open.length){
   let best=0,score=Infinity;
   for(let k=0;k<open.length;k++){const i=open[k],f=cost[i]+distance(point(i),target);if(f<score){score=f;best=k;}}
   const i=open[best];open[best]=open[open.length-1];open.pop();
   if(closed[i])continue;
   if(i===goal)break;
   closed[i]=1;
   for(const [j,w] of links(i)){const n=cost[i]+w;if(closed[j]||n>=cost[j])continue;cost[j]=n;parent[j]=i;open.push(j);}
  }
  if(!Number.isFinite(cost[goal]))return null;
  const raw=[];for(let i=goal;i>=0;i=parent[i]){raw.push(point(i));if(i===source)break;}
  raw.reverse();if(onRoad)raw.unshift(start);if(endOnRoad)raw.push(destination);
  // Remove grid stair-steps only if the complete segment stays on clear paving.
  const path=[raw[0]];
  for(let i=0;i<raw.length-1;){let j=raw.length-1;while(j>i+1&&!segment(raw[i],raw[j]))j--;if(distance(path[path.length-1],raw[j])>1e-8)path.push(raw[j]);i=j;}
  const length=path.slice(1).reduce((sum,p,i)=>sum+distance(path[i],p),0);
  return {path,length,joinRoad:!onRoad};
 }};
}
