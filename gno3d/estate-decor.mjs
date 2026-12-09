// Decoration uses measured footprints and shared scene builders; no game state.
import {estateLandscape,fixtureClear} from "./estate-landscape.mjs";
export function buildEstateDecor({estate,group,cyl,rect,obstacles,plane,pathMat,sign,flowers,bench,lamp,crate,barrel,fenceLine,paved}){
 const r=estate.reserve;
 // Future expansion space, not an owned NFT or usable slot.
 paved.push({ax:r.x,az:r.z-r.d/2+.8,bx:r.x,bz:r.z+r.d/2-.8,w:r.w});
 plane(r.x,r.z,r.w,r.d,.013,pathMat);
 for(const side of [-1,1])fenceLine(r.x+side*r.w/2,r.z-r.d/2,r.x+side*r.w/2,r.z+r.d/2);
 fenceLine(r.x-r.w/2,r.z+r.d/2,r.x+r.w/2,r.z+r.d/2);
 sign("Expansion grounds",r.x,r.z+r.d/2,2.6,{timber:true,width:3.8});
 const timber=(x,z)=>{
  const yard=group(x,z);
  for(let i=0;i<3;i++)for(let j=0;j<3-i;j++){const log=cyl(yard,j*.48-i*.12,.28+i*.42,0,.25,.25,3,0x987149,9);log.rotation.x=Math.PI/2;}
  obstacles.push(rect(x,z,2.1,3.2));
 };
 const draw={flowers,bench,lamp,crate,barrel,timber},placed=[];
 for(const item of estateLandscape(estate.role)){
  if(!fixtureClear(item,paved,obstacles))continue;
  draw[item.kind](item.x,item.z,...item.args);placed.push(item);
 }
 return placed;
}
