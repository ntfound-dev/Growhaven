// Purpose-built grounds; reuses the scene's material cache and collision helpers.
export function buildEstateDecor({estate,group,box,cyl,roof,rect,obstacles,plane,stoneMat,pathMat,sign,flowers,bench,lamp,crate,barrel,fenceLine,paved}){
 const chef=estate.role==="Chef";
 // Reserve a clear, visible expansion court, not fake owned production slots.
 const r=estate.reserve;paved.push({ax:r.x,az:r.z-r.d/2,bx:r.x,bz:r.z+r.d/2,w:r.w});plane(r.x,r.z,r.w,r.d,.013,pathMat);
 for(const side of [-1,1])fenceLine(r.x+side*r.w/2,r.z-r.d/2,r.x+side*r.w/2,r.z+r.d/2);
 fenceLine(r.x-r.w/2,r.z+r.d/2,r.x+r.w/2,r.z+r.d/2);
 sign("Expansion grounds",r.x,r.z+r.d/2,2.6,{timber:true,width:3.8});
 if(chef){
  // Orchard-style herb courtyard; no harvest or fabricated inventory.
  for(const a of [-17,-12])for(const b of [11,16]){flowers(a,b,0,2.8);flowers(a,b+1.4,0,2.8);}
  bench(-17,6);lamp(-16,8);bench(5,12);lamp(5,15);
  for(const a of [8,18])flowers(a,-5,0,2.4);
 }else{
  // Outdoor material yard, with broad access and visibly different silhouette.
  for(const a of [-19,-16])for(const b of [9,12]){crate(a,b,1.2);barrel(a+.95,b);}
  const yard=group(-17,17);
  for(let i=0;i<3;i++)for(let j=0;j<3-i;j++){const log=cyl(yard,j*.48-i*.12,.28+i*.42,0,.25,.25,3,0x987149,9);log.rotation.x=Math.PI/2;}
  obstacles.push(rect(-17,17,2.1,3.2));lamp(-10,9);bench(-17,-4);
 }
}
