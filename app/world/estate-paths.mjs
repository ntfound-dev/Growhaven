import {alignPavingUV,createVillagePaving} from "../village/village-paving.mjs";

// Cut the orthogonal road network at its exact edges. Interior edges cancel,
// leaving continuous outlines, including the grass islands between paths.
export function estatePathGeometry(T,roads,inset=0){
 const grid=n=>Math.round(n*1000)/1000;
 // Keep a single lane width on both sides of every crossroad. The
 // wider entry stops at the centreline so its cap cannot poke through.
 const tiles=roads.map(({ax,az,bx,bz,w},index)=>{
  const r=w/2-inset;
  return [Math.min(ax,bx)-r,Math.max(ax,bx)+r,-Math.max(az,bz)-r,-Math.min(az,bz)+(index===0?0:r)].map(grid);
 });
 const axis=i=>[...new Set(tiles.flatMap(t=>[t[i],t[i+1]]))].sort((a,b)=>a-b);
 const xs=axis(0),ys=axis(2),stride=xs.length,edges=new Map();
 function edge(a,b){
  if(edges.get(b)?.delete(a)){
   if(!edges.get(b).size)edges.delete(b);
  }else{
   if(!edges.has(a))edges.set(a,new Set());
   edges.get(a).add(b);
  }
 }
 for(let j=0;j<ys.length-1;j++)for(let i=0;i<xs.length-1;i++){
  if(!tiles.some(([l,r,b,t])=>l<=xs[i]&&r>=xs[i+1]&&b<=ys[j]&&t>=ys[j+1]))continue;
  const a=j*stride+i;
  edge(a,a+stride);edge(a+stride,a+stride+1);edge(a+stride+1,a+1);edge(a+1,a);
 }
 const path=new T.ShapePath();
 while(edges.size){
  const start=edges.keys().next().value,loop=[];
  let id=start;
  do{
   loop.push(new T.Vector2(xs[id%stride],ys[Math.floor(id/stride)]));
   const next=edges.get(id),to=next.values().next().value;
   next.delete(to);if(!next.size)edges.delete(id);id=to;
  }while(id!==start);
  const corners=loop.filter((p,i)=>p.x!==loop[(i+1)%loop.length].x?
   p.x===loop.at(i-1).x:p.y===loop.at(i-1).y);
  corners.forEach((p,i)=>{
   const prev=corners.at(i-1),next=corners[(i+1)%corners.length];
   const a=p.distanceTo(prev),b=p.distanceTo(next);
   const turn=p.clone().sub(prev).cross(next.clone().sub(p));
   const radius=Math.min(turn>0?.9+inset:.85-inset,a*.49,b*.49);
   const from=p.clone().lerp(prev,radius/a),to=p.clone().lerp(next,radius/b);
   if(i===0)path.moveTo(from.x,from.y);else path.lineTo(from.x,from.y);
   path.quadraticCurveTo(p.x,p.y,to.x,to.y);
  });
  path.currentPath.closePath();
 }
 return new T.ShapeGeometry(path.toShapes(),5);
}

export function mountEstatePaths(T,scene,renderer,roads){
 const stone=createVillagePaving(T,renderer);
 const trim=new T.MeshStandardMaterial({color:0x96734b,roughness:1});
 function layer(inset,y,material){
  const m=new T.Mesh(estatePathGeometry(T,roads,inset),material);
  m.rotation.x=-Math.PI/2;m.position.y=y;m.receiveShadow=true;
  scene.add(m);alignPavingUV(T,m);
 }
 layer(0,.006,trim);
 layer(.085,.009,stone);
}
