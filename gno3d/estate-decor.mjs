// Purpose-built grounds; reuses the scene's material cache and collision helpers.
export function buildEstateDecor({estate,group,box,cyl,roof,rect,obstacles,plane,stoneMat,pathMat,sign,flowers,bench,lamp,crate,barrel,fenceLine,paved}){
 const chef=estate.role==="Chef",wood=0x805a3a,cream=0xe7d8b7,roofColor=chef?0x9c694c:0x60717b;
 // The cottage is a landmark for now. The working home remains accessible from the farm.
 const {x,z}=estate.home,g=group(x,z);
 box(g,0,1.5,0,7,3,6,cream);roof(g,7.7,6.6,3,roofColor);
 box(g,0,1.05,3.04,1.3,2.1,.12,wood);
 for(const a of [-2.3,2.3]){box(g,a,1.75,3.08,1.35,1.12,.13,wood);box(g,a,1.75,3.16,1.12,.88,.06,0x8cb0ae);box(g,a,1.75,3.2,.06,.88,.05,cream);}
 box(g,0,.12,3.5,3.2,.24,1.1,0xb5a084);obstacles.push(rect(x,z,7.4,6.4));
 sign("Homestead",x,z+3.5,4.7,{timber:true,width:3.5});
 // Reserve a clear, visible expansion court, not fake owned production slots.
 const r=estate.reserve;paved.push({ax:r.x,az:r.z-r.d/2,bx:r.x,bz:r.z+r.d/2,w:r.w});plane(r.x,r.z,r.w,r.d,.013,pathMat);
 for(const side of [-1,1])fenceLine(r.x+side*r.w/2,r.z-r.d/2,r.x+side*r.w/2,r.z+r.d/2);
 fenceLine(r.x-r.w/2,r.z+r.d/2,r.x+r.w/2,r.z+r.d/2);
 sign("Expansion grounds",r.x,r.z+r.d/2,2.6,{timber:true,width:3.8});
 if(chef){
  // Orchard-style herb courtyard; no harvest or fabricated inventory.
  for(const a of [-17,-12])for(const b of [11,16]){flowers(a,b,0,2.8);flowers(a,b+1.4,0,2.8);}
  bench(-17,6);lamp(-16,8);bench(5,12);lamp(5,15);
  for(const a of [8,17])flowers(a,-5,0,2.4);
 }else{
  // Outdoor material yard, with broad access and visibly different silhouette.
  for(const a of [-19,-16])for(const b of [9,12]){crate(a,b,1.2);barrel(a+.95,b);}
  const yard=group(-17,17);
  for(let i=0;i<3;i++)for(let j=0;j<3-i;j++){const log=cyl(yard,j*.48-i*.12,.28+i*.42,0,.25,.25,3,0x987149,9);log.rotation.x=Math.PI/2;}
  obstacles.push(rect(-17,17,2.1,3.2));lamp(-10,9);bench(-17,-4);
 }
}
