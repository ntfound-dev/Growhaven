// Build a watertight union of axis-aligned road rectangles. Grid cells never
// overlap; all UVs use world coordinates, so junctions have no seams or z-fighting.
import {ROADS} from "./layout.mjs";
const round=n=>Math.round(n*1e6)/1e6;
export const roadBounds=r=>({x0:round(r.x-r.w/2),x1:round(r.x+r.w/2),z0:round(r.z-r.d/2),z1:round(r.z+r.d/2)});
export function roadCells(roads=ROADS){
 const bounds=roads.map(roadBounds),xs=[...new Set(bounds.flatMap(b=>[b.x0,b.x1]))].sort((a,b)=>a-b),zs=[...new Set(bounds.flatMap(b=>[b.z0,b.z1]))].sort((a,b)=>a-b),cells=[];
 for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){
  const x0=xs[i],x1=xs[i+1],z0=zs[j],z1=zs[j+1],x=(x0+x1)/2,z=(z0+z1)/2;
  if(bounds.some(b=>x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1))cells.push({x0,x1,z0,z1});
 }
 return cells;
}
export function roadMeshData(roads=ROADS){
 const positions=[],uvs=[],indices=[];
 for(const c of roadCells(roads)){
  const k=positions.length/3;
  for(const [x,z] of [[c.x0,c.z0],[c.x0,c.z1],[c.x1,c.z1],[c.x1,c.z0]]){positions.push(x,.028,z);uvs.push(x/6,-z/6)}
  indices.push(k,k+1,k+2,k,k+2,k+3);
 }
 return {positions,uvs,indices};
}
export function onRoad(x,z,roads=ROADS){return roads.some(r=>{const b=roadBounds(r);return x>=b.x0&&x<=b.x1&&z>=b.z0&&z<=b.z1})}
export function roadsConnected(roads=ROADS){
 if(!roads.length)return true;
 const b=roads.map(roadBounds),seen=new Set([0]),queue=[0];
 while(queue.length){const i=queue.shift();for(let j=0;j<b.length;j++){if(seen.has(j))continue;const a=b[i],c=b[j];if(Math.min(a.x1,c.x1)-Math.max(a.x0,c.x0)>0&&Math.min(a.z1,c.z1)-Math.max(a.z0,c.z0)>0){seen.add(j);queue.push(j)}}}
 return seen.size===roads.length;
}
